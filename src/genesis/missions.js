/**
 * Moteur de missions persistant.
 *
 *   QUEUED → RUNNING → VALIDATING → COMPLETED
 *                │          ├→ REJECTED   (le résultat ne respecte pas ses conditions de validation)
 *                ├→ RETRYING → QUEUED     (échec temporaire, attente croissante)
 *                ├→ PAUSED   → QUEUED     (plafond, clé absente, demande de l'utilisateur)
 *                ├→ FAILED                (tentatives épuisées)
 *                └→ CANCELLED
 *
 * Le résultat, l'état final, les missions suivantes et les événements sont écrits dans une seule transaction :
 * après un arrêt brutal, une étape est soit faite une fois, soit à refaire, jamais à moitié.
 */
import { randomUUID } from "node:crypto";
import { json } from "../db/database.js";
import { BudgetError } from "./treasury.js";
import { publicErrorMessage } from "../api/redact.js";
import { newMeter, run as metered } from "./meter.js";

export const TRANSITIONS = {
  QUEUED: ["RUNNING", "PAUSED", "CANCELLED"],
  RUNNING: ["VALIDATING", "RETRYING", "PAUSED", "FAILED", "CANCELLED", "QUEUED"],
  VALIDATING: ["COMPLETED", "REJECTED", "RETRYING", "FAILED", "CANCELLED"],
  RETRYING: ["QUEUED", "PAUSED", "CANCELLED"],
  PAUSED: ["QUEUED", "CANCELLED"],
  COMPLETED: [],
  REJECTED: [],
  FAILED: [],
  CANCELLED: [],
};
export const TERMINAL = ["COMPLETED", "REJECTED", "FAILED", "CANCELLED"];
export const ACTIVE = ["QUEUED", "RUNNING", "VALIDATING", "RETRYING", "PAUSED"];
const BACKOFF_S = [15, 60, 300, 900];

/** Échec qu'une nouvelle tentative ne corrigera pas. */
export class PermanentError extends Error {
  constructor(message) {
    super(message);
    this.name = "PermanentError";
  }
}
/** La mission attend une condition extérieure (clé, plafond) sans consommer de tentative. */
export class PauseSignal extends Error {
  constructor(reason, message = reason) {
    super(message);
    this.name = "PauseSignal";
    this.reason = reason;
  }
}

export class MissionEngine {
  /**
   * @param {object} deps
   * @param {Map<string, object>} deps.types  Types de mission (voir handlers/)
   * @param {(mission: object, type: object) => object} deps.contextFor  Contexte d'exécution : outils, trésor…
   */
  constructor({ db, bus, settings, types, contextFor, now = () => new Date() }) {
    Object.assign(this, { db, bus, settings, types, contextFor, now });
    this.running = new Map();
    this.stopped = true;
  }

  /* ---------------------------------------------- Création ---------------------------------------------- */

  /** Crée une mission. Une mission active portant la même clé est renvoyée telle quelle : pas de double exécution. */
  create({
    type,
    inputs = {},
    deadlineMs,
    cycleId = null,
    parent = null,
    objective,
    priority,
    dedupeKey = null,
    budgetUsd,
    notBefore = null,
    civilizationId,
    agentId,
  }) {
    const def = this.types.get(type);
    if (!def) throw new Error(`type de mission inconnu : ${type}`);
    const civilization = civilizationId ?? def.civilization;
    return this.db.tx(() => {
      if (dedupeKey) {
        const existing = this.db.get(`SELECT id FROM missions WHERE dedupe_key = ? AND state IN (${ACTIVE.map(() => "?").join()})`, dedupeKey, ...ACTIVE);
        if (existing) return { id: existing.id, created: false };
      }
      const at = this.now().toISOString();
      const id = `m-${at.slice(2, 10).replace(/-/g, "")}-${randomUUID().slice(0, 8)}`;
      this.db.run(
        `INSERT INTO missions (id, cycle_id, parent_id, type, civilization_id, agent_id, objective, inputs, sources, validation, budget_usd, deadline_ms,
         priority, state, max_attempts, dedupe_key, not_before, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'QUEUED', ?, ?, ?, ?, ?)`,
        id,
        cycleId,
        parent?.id ?? null,
        type,
        civilization,
        agentId ?? def.agent,
        objective ?? def.objective?.(inputs) ?? type,
        json.text(inputs),
        json.text(def.sources ?? []),
        json.text((def.validate ?? []).map((v) => v.name)),
        budgetUsd ?? def.budgetUsd ?? 0,
        deadlineMs ?? def.deadlineMs ?? 60_000,
        priority ?? def.priority ?? 5,
        def.maxAttempts ?? 3,
        dedupeKey,
        notBefore,
        at,
        at,
      );
      this.log(id, "created", parent ? { parent: parent.id } : {});
      this.bus.emit("mission.created", {
        civilizationId: parent?.civilizationId ?? civilization,
        targetId: civilization,
        missionId: id,
        payload: { type, topicId: inputs.topicId ?? null },
      });
      this.wake();
      return { id, created: true };
    });
  }

  log(id, action, detail = {}) {
    this.db.run("INSERT INTO mission_log (mission_id, at, action, detail) VALUES (?, ?, ?, ?)", id, this.now().toISOString(), action, json.text(detail));
  }

  /** Changement d'état contrôlé : toute transition absente de la table est refusée. */
  transition(id, to, { reason = null, fields = {} } = {}) {
    const row = this.db.get("SELECT state, civilization_id c, type FROM missions WHERE id = ?", id);
    if (!row) throw new Error(`mission inconnue : ${id}`);
    if (!TRANSITIONS[row.state].includes(to)) throw new Error(`transition refusée : ${row.state} → ${to}`);
    const at = this.now().toISOString();
    const set = { state: to, reason, updated_at: at, ...(TERMINAL.includes(to) ? { finished_at: at, lease_until: null } : {}), ...fields };
    const keys = Object.keys(set);
    this.db.run(`UPDATE missions SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`, ...keys.map((k) => set[k]), id);
    this.log(id, to, reason ? { reason } : {});
    this.bus.emit(`mission.${to.toLowerCase()}`, { civilizationId: row.c, missionId: id, payload: { type: row.type, from: row.state, reason } });
    return row.state;
  }

  /* ----------------------------------------------- Boucle ----------------------------------------------- */

  /** Reprise : les missions interrompues par un arrêt brutal sont remises en file, dans la limite des tentatives. */
  recover() {
    return this.db.tx(() => {
      const orphans = this.db.all("SELECT id, state, attempts, max_attempts FROM missions WHERE state IN ('RUNNING','VALIDATING')");
      for (const m of orphans) {
        this.db.run(
          "UPDATE mission_attempts SET finished_at = ?, outcome = 'interrupted' WHERE mission_id = ? AND finished_at IS NULL",
          this.now().toISOString(),
          m.id,
        );
        if (m.attempts >= m.max_attempts) this.transition(m.id, "FAILED", { reason: "interrupted" });
        else this.transition(m.id, "RETRYING", { reason: "interrupted", fields: { not_before: null } });
      }
      return orphans.length;
    });
  }

  start() {
    if (!this.stopped) return;
    this.stopped = false;
    this.wake();
  }

  wake() {
    if (this.stopped || this.pumping) return;
    this.pumping = true;
    setImmediate(() => {
      this.pumping = false;
      this.pump();
    });
  }

  pump() {
    if (this.stopped) return;
    clearTimeout(this.timer);
    const at = this.now().toISOString();
    for (const m of this.db.all("SELECT id FROM missions WHERE state = 'RETRYING' AND (not_before IS NULL OR not_before <= ?)", at))
      this.transition(m.id, "QUEUED", { reason: "retry" });
    for (const m of this.db.all("SELECT id FROM missions WHERE state = 'PAUSED' AND reason = 'budget' AND not_before <= ?", at))
      this.transition(m.id, "QUEUED", { reason: "budget-renewed" });
    while (this.running.size < this.settings.get("concurrency")) {
      const next = this.claim(at);
      if (!next) break;
      const done = this.execute(next)
        .catch((err) => console.error(`mission ${next.id} : ${err.stack}`))
        .finally(() => {
          this.running.delete(next.id);
          this.wake();
        });
      this.running.get(next.id).done = done;
    }
    const soonest = this.db.get("SELECT min(not_before) t FROM missions WHERE state IN ('RETRYING','QUEUED') AND not_before > ?", at)?.t;
    const wait = soonest ? Math.min(30_000, Math.max(50, Date.parse(soonest) - this.now().getTime())) : 30_000;
    this.timer = setTimeout(() => this.pump(), wait);
  }

  claim(at) {
    // Le modèle local ne sert qu'une demande à la fois : une seconde mission attendrait en consommant son délai.
    const busy = [...this.running.values()].some((s) => s.local);
    const locals = busy ? [...this.types.values()].filter((t) => t.local).map((t) => t.type) : [];
    // Un rang gagné par cycle attendu, jusqu'au rang 6 : l'indexation ou la surveillance des rétractations finissent
    // toujours par passer, sans jamais devancer la collecte ni une commande de l'utilisateur.
    const cycle = this.settings.get("intervalMinutes") / 1440;
    return this.db.tx(() => {
      const row = this.db.get(
        `SELECT m.* FROM missions m JOIN civilizations c ON c.id = m.civilization_id WHERE m.state = 'QUEUED' AND c.status = 'active'
         AND (m.not_before IS NULL OR m.not_before <= ?) ${locals.length ? `AND m.type NOT IN (${locals.map(() => "?").join()})` : ""} 
         ORDER BY max(m.priority, min(6, m.priority + (julianday(?) - julianday(coalesce(m.not_before, m.created_at))) / ?)) DESC, m.created_at, m.rowid LIMIT 1`,
        at,
        ...locals,
        at,
        cycle,
      );
      if (!row) return null;
      const attempt = row.attempts + 1;
      this.transition(row.id, "RUNNING", {
        fields: {
          attempts: attempt,
          started_at: row.started_at ?? at,
          lease_until: new Date(Date.parse(at) + row.deadline_ms).toISOString(),
          not_before: null,
        },
      });
      this.db.run("INSERT INTO mission_attempts (mission_id, attempt, started_at) VALUES (?, ?, ?)", row.id, attempt, at);
      const mission = this.hydrate({ ...row, attempts: attempt, state: "RUNNING" });
      this.running.set(mission.id, { controller: new AbortController(), local: Boolean(this.types.get(mission.type)?.local) });
      return mission;
    });
  }

  async execute(mission) {
    const type = this.types.get(mission.type);
    const slot = this.running.get(mission.id);
    const deadline = AbortSignal.timeout(mission.deadlineMs);
    const signal = AbortSignal.any([slot.controller.signal, deadline]);
    const meter = newMeter();
    const started = performance.now();
    // Le temps processeur du moteur n'est attribuable à une mission que si elle est seule.
    const cpu = this.running.size === 1 ? process.cpuUsage() : null;
    let acting = null;
    const finish = (outcome, error = null) => {
      this.db.run(
        "UPDATE mission_attempts SET finished_at = ?, outcome = ?, error = ?, cost_usd = (SELECT coalesce(sum(cost_usd), 0) FROM ai_calls WHERE mission_id = ? AND at >= started_at) WHERE mission_id = ? AND attempt = ?",
        this.now().toISOString(),
        outcome,
        error,
        mission.id,
        mission.id,
        mission.attempts,
      );
      const used = cpu && this.running.size === 1 ? process.cpuUsage(cpu) : null;
      this.onAttempt?.({
        mission,
        type,
        outcome,
        error,
        meter,
        agentId: acting?.agentId ?? mission.agentId,
        durationMs: performance.now() - started,
        cpuMs: used ? (used.user + used.system) / 1000 : null,
      });
    };
    try {
      if (!type) throw new PermanentError(`type de mission inconnu : ${mission.type}`);
      const ctx = this.contextFor(mission, type, signal);
      acting = ctx;
      const aborted = new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }));
      aborted.catch(() => {});
      const result = await Promise.race([metered(meter, () => type.run(ctx)), aborted]);
      signal.throwIfAborted();
      this.db.tx(() => {
        this.transition(mission.id, "VALIDATING");
        const failed = (type.validate ?? []).filter((v) => !v.check(result, ctx)).map((v) => v.name);
        if (failed.length) {
          this.transition(mission.id, "REJECTED", { reason: failed.join(", "), fields: { result: json.text(result) } });
          finish("rejected", failed.join(", "));
          type.onRejected?.(ctx, result, failed);
          return;
        }
        type.commit?.(ctx, result);
        this.transition(mission.id, "COMPLETED", { fields: { result: json.text(result), error: null, agent_id: ctx.agentId ?? mission.agentId } });
        finish("success");
        for (const next of type.next?.(ctx, result) ?? []) if (next) this.create({ cycleId: mission.cycleId, parent: mission, ...next });
      });
    } catch (err) {
      this.fail(mission, type, err, slot, deadline, finish);
    }
  }

  fail(mission, type, err, slot, deadline, finish) {
    const current = this.db.get("SELECT state FROM missions WHERE id = ?", mission.id)?.state;
    if (!current || TERMINAL.includes(current)) return;
    const intent = slot.controller.signal.aborted ? slot.controller.signal.reason : null;
    const message = publicErrorMessage(
      deadline.aborted && !intent ? `délai dépassé (${Math.round(mission.deadlineMs / 1000)} s)` : (err?.message ?? String(err)),
      400,
    );
    this.db.tx(() => {
      if (intent === "cancelled") {
        finish("cancelled");
        return this.transition(mission.id, "CANCELLED", { reason: "user" });
      }
      if (intent === "paused") {
        finish("paused");
        return this.transition(mission.id, "PAUSED", { reason: "user", fields: { attempts: mission.attempts - 1 } }) && this.dropAttempt(mission);
      }
      if (intent === "shutdown") {
        finish("postponed");
        this.transition(mission.id, "QUEUED", { reason: "shutdown", fields: { attempts: mission.attempts - 1, lease_until: null } });
        return this.dropAttempt(mission);
      }
      if (err instanceof BudgetError) {
        finish("paused", message);
        // Plafond de la mission elle-même : attendre ne changera rien.
        if (err.scope === "mission") return this.end(mission, type, message);
        this.transition(mission.id, "PAUSED", {
          reason: "budget",
          fields: { attempts: mission.attempts - 1, error: message, not_before: this.nextBudgetWindow(err.scope) },
        });
        this.bus.emit("treasury.blocked", { civilizationId: mission.civilizationId, missionId: mission.id, payload: { scope: err.scope } });
        return this.dropAttempt(mission);
      }
      if (err instanceof PauseSignal) {
        finish("paused", message);
        this.transition(mission.id, "PAUSED", { reason: err.reason, fields: { attempts: mission.attempts - 1, error: message } });
        return this.dropAttempt(mission);
      }
      finish("failed", message);
      if (err instanceof PermanentError || mission.attempts >= mission.maxAttempts) return this.end(mission, type, message);
      const delay = err?.retryAfterMs ?? BACKOFF_S[Math.min(mission.attempts - 1, BACKOFF_S.length - 1)] * 1000 * (type?.backoff ?? 1);
      this.transition(mission.id, "RETRYING", {
        reason: "error",
        fields: { error: message, lease_until: null, not_before: new Date(this.now().getTime() + delay).toISOString() },
      });
    });
  }

  end(mission, type, message) {
    this.transition(mission.id, "FAILED", { reason: "error", fields: { error: message } });
    // Une étape facultative en échec ne bloque pas la suite ; une étape essentielle peut prévoir un repli.
    for (const next of type?.onFailed?.(this.contextFor(mission, type, new AbortController().signal), message) ?? [])
      if (next) this.create({ cycleId: mission.cycleId, parent: mission, ...next });
  }

  dropAttempt(mission) {
    this.db.run("DELETE FROM mission_attempts WHERE mission_id = ? AND attempt = ?", mission.id, mission.attempts);
  }

  /** Début de la prochaine période de budget : on réessaie chaque heure, le trésor tranche. */
  nextBudgetWindow() {
    return new Date(this.now().getTime() + 3_600_000).toISOString();
  }

  /* --------------------------------------------- Commandes ---------------------------------------------- */

  cancel(id) {
    const m = this.db.get("SELECT state FROM missions WHERE id = ?", id);
    if (!m) return { ok: false, error: "introuvable" };
    if (TERMINAL.includes(m.state)) return { ok: false, error: "terminée" };
    const slot = this.running.get(id);
    if (slot) {
      this.db.run("UPDATE missions SET cancel_requested = 1 WHERE id = ?", id);
      this.log(id, "cancel-requested");
      slot.controller.abort("cancelled");
    } else this.transition(id, "CANCELLED", { reason: "user" });
    return { ok: true };
  }

  cancelCycle(cycleId) {
    const ids = this.db.all(`SELECT id FROM missions WHERE cycle_id = ? AND state IN (${ACTIVE.map(() => "?").join()})`, cycleId, ...ACTIVE).map((r) => r.id);
    return { ok: true, cancelled: ids.filter((id) => this.cancel(id).ok).length };
  }

  pause(id) {
    const m = this.db.get("SELECT state FROM missions WHERE id = ?", id);
    if (!m) return { ok: false, error: "introuvable" };
    const slot = this.running.get(id);
    if (slot) slot.controller.abort("paused");
    else if (["QUEUED", "RETRYING"].includes(m.state)) this.transition(id, "PAUSED", { reason: "user" });
    else return { ok: false, error: "état incompatible" };
    return { ok: true };
  }

  resume(id) {
    const m = this.db.get("SELECT state FROM missions WHERE id = ?", id);
    if (m?.state !== "PAUSED") return { ok: false, error: "état incompatible" };
    this.transition(id, "QUEUED", { reason: "user", fields: { not_before: null } });
    this.wake();
    return { ok: true };
  }

  /** Relance les missions en attente d'une condition qui vient de changer (clé saisie, plafond relevé). */
  release(reasons) {
    const rows = this.db.all(`SELECT id FROM missions WHERE state = 'PAUSED' AND reason IN (${reasons.map(() => "?").join()})`, ...reasons);
    for (const r of rows) this.transition(r.id, "QUEUED", { reason: "released", fields: { not_before: null } });
    if (rows.length) this.wake();
    return rows.length;
  }

  /** Arrêt propre : les missions en cours sont remises en file sans perdre de tentative. */
  async stop() {
    this.stopped = true;
    clearTimeout(this.timer);
    const pending = [...this.running.values()].map((s) => {
      s.controller.abort("shutdown");
      return s.done;
    });
    await Promise.allSettled(pending);
  }

  /** Attend que plus rien ne soit exécutable immédiatement (essais). */
  async idle({ timeoutMs = 20_000 } = {}) {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      const at = this.now().toISOString();
      const ready = this.db.get(
        "SELECT count(*) n FROM missions m JOIN civilizations c ON c.id = m.civilization_id WHERE c.status = 'active' AND ((m.state = 'QUEUED' AND (m.not_before IS NULL OR m.not_before <= ?)) OR m.state IN ('RUNNING','VALIDATING') OR (m.state = 'RETRYING' AND (m.not_before IS NULL OR m.not_before <= ?)))",
        at,
        at,
      ).n;
      if (!ready && !this.running.size) return true;
      this.wake();
      await new Promise((r) => setTimeout(r, 5));
    }
    return false;
  }

  /* ---------------------------------------------- Lecture ----------------------------------------------- */

  hydrate(r) {
    return {
      id: r.id,
      cycleId: r.cycle_id,
      parentId: r.parent_id,
      type: r.type,
      civilizationId: r.civilization_id,
      agentId: r.agent_id,
      objective: r.objective,
      inputs: json.parse(r.inputs, {}),
      sources: json.parse(r.sources, []),
      validation: json.parse(r.validation, []),
      budgetUsd: r.budget_usd,
      deadlineMs: r.deadline_ms,
      priority: r.priority,
      state: r.state,
      reason: r.reason,
      result: json.parse(r.result),
      error: r.error,
      attempts: r.attempts,
      maxAttempts: r.max_attempts,
      notBefore: r.not_before,
      costUsd: r.cost_usd,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      startedAt: r.started_at,
      finishedAt: r.finished_at,
    };
  }

  get(id) {
    const r = this.db.get("SELECT * FROM missions WHERE id = ?", id);
    if (!r) return null;
    return {
      ...this.hydrate(r),
      attemptsLog: this.db.all(
        "SELECT attempt, started_at startedAt, finished_at finishedAt, outcome, error, cost_usd costUsd FROM mission_attempts WHERE mission_id = ? ORDER BY attempt",
        id,
      ),
      log: this.db
        .all("SELECT at, action, detail FROM mission_log WHERE mission_id = ? ORDER BY id LIMIT 200", id)
        .map((l) => ({ ...l, detail: json.parse(l.detail, {}) })),
      cycle: r.cycle_id
        ? this.db.all(
            "SELECT id, type, civilization_id civilizationId, state, parent_id parentId FROM missions WHERE cycle_id = ? ORDER BY created_at, rowid",
            r.cycle_id,
          )
        : [],
    };
  }

  list({ state, civilizationId, cycleId, limit = 100, offset = 0 } = {}) {
    const where = [];
    const params = [];
    if (state === "active") {
      where.push(`state IN (${ACTIVE.map(() => "?").join()})`);
      params.push(...ACTIVE);
    } else if (state) {
      where.push("state = ?");
      params.push(state);
    }
    if (civilizationId) {
      where.push("civilization_id = ?");
      params.push(civilizationId);
    }
    if (cycleId) {
      where.push("cycle_id = ?");
      params.push(cycleId);
    }
    const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    return {
      total: this.db.get(`SELECT count(*) n FROM missions ${clause}`, ...params).n,
      missions: this.db.all(`SELECT * FROM missions ${clause} ORDER BY created_at DESC, rowid DESC LIMIT ? OFFSET ?`, ...params, limit, offset).map((r) => {
        const { result, ...m } = this.hydrate(r);
        return m;
      }),
    };
  }

  counts() {
    return Object.fromEntries(this.db.all("SELECT state, count(*) n FROM missions GROUP BY state").map((r) => [r.state, r.n]));
  }
}
