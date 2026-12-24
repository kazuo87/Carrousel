/**
 * Trésor : aucune requête payante ne part sans réservation de son coût maximal. Les plafonds (jour, mois,
 * civilisation, mission) portent sur dépensé + réservé, tentatives échouées comprises : ils ne peuvent pas être
 * dépassés, même avec plusieurs missions en parallèle.
 */
import { dayKeyFor } from "../pipeline.js";

export class BudgetError extends Error {
  constructor(scope, detail) {
    super(`plafond atteint : ${scope}`);
    this.name = "BudgetError";
    this.scope = scope;
    this.detail = detail;
  }
}

const SPENT = "coalesce(sum(CASE status WHEN 'reserved' THEN reserved_usd ELSE cost_usd END), 0)";

export class Treasury {
  constructor({ db, settings, bus, governor = null, now = () => new Date() }) {
    Object.assign(this, { db, settings, bus, governor, now });
  }

  keys(at = this.now()) {
    const day = dayKeyFor(at.getTime(), this.settings.get("timeZone"));
    return { day, month: day.slice(0, 7) };
  }

  /** Plafonds en vigueur. En politique stricte ils valent zéro, quels que soient les réglages. */
  limits() {
    return this.governor?.limits() ?? { daily: this.settings.get("dailyBudgetUsd"), monthly: this.settings.get("monthlyBudgetUsd") };
  }

  /** Réservations laissées par un arrêt brutal : la requête a pu être facturée, on retient le majorant. */
  recover() {
    return this.db.run("UPDATE ai_calls SET status = 'interrupted', cost_usd = reserved_usd, estimated = 1 WHERE status = 'reserved'").changes;
  }

  spent({ day, month, civilizationId, missionId } = {}) {
    if (missionId) return this.db.get(`SELECT ${SPENT} usd FROM ai_calls WHERE mission_id = ?`, missionId).usd;
    if (civilizationId) return this.db.get(`SELECT ${SPENT} usd FROM ai_calls WHERE day_key = ? AND civilization_id = ?`, day, civilizationId).usd;
    if (month) return this.db.get(`SELECT ${SPENT} usd FROM ai_calls WHERE month_key = ?`, month).usd;
    return this.db.get(`SELECT ${SPENT} usd FROM ai_calls WHERE day_key = ?`, day).usd;
  }

  /** @returns {{scope: string, limit: number, spent: number}|null} premier plafond que ce montant franchirait */
  blocker({ usd, civilizationId, missionId, missionBudget }) {
    const { day, month } = this.keys();
    const civ = this.db.get("SELECT daily_budget_usd b FROM civilizations WHERE id = ?", civilizationId)?.b;
    const checks = [
      ["day", this.limits().daily, () => this.spent({ day })],
      ["month", this.limits().monthly, () => this.spent({ month })],
      ["civilization", civ, () => this.spent({ day, civilizationId })],
      ["mission", missionBudget, () => (missionId ? this.spent({ missionId }) : 0)],
    ];
    for (const [scope, limit, read] of checks) {
      if (limit === null || limit === undefined) continue;
      const spent = read();
      if (spent + usd > limit + 1e-9) return { scope, limit, spent, requested: usd };
    }
    return null;
  }

  reserve({ provider, model, purpose, civilizationId, missionId, missionBudget, usd }) {
    return this.db.tx(() => {
      const stop = this.blocker({ usd, civilizationId, missionId, missionBudget });
      if (stop) throw new BudgetError(stop.scope, stop);
      const { day, month } = this.keys();
      return Number(
        this.db.run(
          "INSERT INTO ai_calls (at, day_key, month_key, provider, model, purpose, civilization_id, mission_id, status, reserved_usd) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'reserved', ?)",
          this.now().toISOString(),
          day,
          month,
          provider,
          model,
          purpose,
          civilizationId,
          missionId ?? null,
          usd,
        ).lastInsertRowid,
      );
    });
  }

  settle(id, { status, usd, usage = {}, model, durationMs, error = null, estimated = false }) {
    this.db.run(
      `UPDATE ai_calls SET status = ?, cost_usd = ?, input_tokens = ?, output_tokens = ?, cache_read_tokens = ?, cache_write_tokens = ?,
       model = coalesce(?, model), duration_ms = ?, error = ?, estimated = ? WHERE id = ?`,
      status,
      usd,
      usage.input_tokens ?? 0,
      usage.output_tokens ?? 0,
      usage.cache_read_input_tokens ?? 0,
      usage.cache_creation_input_tokens ?? 0,
      model ?? null,
      Math.round(durationMs ?? 0),
      error,
      estimated ? 1 : 0,
      id,
    );
    const row = this.db.get("SELECT civilization_id c, mission_id m, purpose p FROM ai_calls WHERE id = ?", id);
    if (row?.m) this.db.run("UPDATE missions SET cost_usd = (SELECT coalesce(sum(cost_usd), 0) FROM ai_calls WHERE mission_id = ?) WHERE id = ?", row.m, row.m);
    this.bus?.emit("treasury.spent", { civilizationId: row?.c, missionId: row?.m, payload: { usd, purpose: row?.p, status } });
  }

  summary(days = 30) {
    const { day, month } = this.keys();
    const limits = this.limits();
    const today = this.spent({ day });
    const thisMonth = this.spent({ month });
    return {
      day,
      month,
      limits,
      spent: { today, month: thisMonth },
      remaining: { today: Math.max(0, Math.min(limits.daily - today, limits.monthly - thisMonth)), month: Math.max(0, limits.monthly - thisMonth) },
      byDay: this.db
        .all(
          "SELECT day_key day, round(sum(cost_usd), 6) usd, count(*) calls, sum(input_tokens) input, sum(output_tokens) output FROM ai_calls GROUP BY day_key ORDER BY day_key DESC LIMIT ?",
          days,
        )
        .reverse(),
      byCivilization: this.db.all(
        "SELECT civilization_id id, round(sum(cost_usd), 6) usd, count(*) calls FROM ai_calls WHERE month_key = ? GROUP BY civilization_id ORDER BY usd DESC",
        month,
      ),
      byPurpose: this.db.all(
        "SELECT purpose, model, round(sum(cost_usd), 6) usd, count(*) calls, sum(input_tokens) input, sum(output_tokens) output, sum(cache_read_tokens) cached, sum(status NOT IN ('ok','reserved')) failed FROM ai_calls WHERE month_key = ? GROUP BY purpose, model ORDER BY usd DESC",
        month,
      ),
      failed: this.db.get("SELECT count(*) calls, coalesce(sum(cost_usd), 0) usd FROM ai_calls WHERE month_key = ? AND status NOT IN ('ok','reserved')", month),
      perArticle: this.db.get(
        "SELECT coalesce(sum(cost_usd), 0) / nullif((SELECT count(*) FROM articles WHERE origin = 'genesis' AND generator LIKE 'claude%' AND substr(day_key, 1, 7) = ?), 0) usd FROM ai_calls WHERE month_key = ?",
        month,
        month,
      ).usd,
    };
  }

  calls(limit = 50) {
    return this.db.all("SELECT * FROM ai_calls ORDER BY id DESC LIMIT ?", limit);
  }
}
