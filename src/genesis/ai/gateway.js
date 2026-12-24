/**
 * Passerelle IA : unique point de passage vers un fournisseur. Réserve le budget, met en cache, coupe le circuit
 * après des échecs répétés et consigne chaque appel, réussi ou non.
 *
 * Un fournisseur est un objet { id, models, ready, setKey(key), generate({ model, system, prompt, schema, maxTokens,
 * effort, signal }) → { data, model, usage, usd } } qui lève une AiError. En ajouter un ne touche pas au moteur.
 */
import { createHash } from "node:crypto";
import { json } from "../../db/database.js";
import { PauseSignal, PermanentError } from "../missions.js";
import { AiError } from "./anthropic.js";
import { estimateMax } from "./pricing.js";

const CACHE_DAYS = 14;
const BREAKER_LIMIT = 3;
const BREAKER_MS = 10 * 60_000;

export class AiGateway {
  constructor({ db, treasury, settings, bus, provider, governor = null, now = () => new Date() }) {
    Object.assign(this, { db, treasury, settings, bus, provider, governor, now });
    this.failures = 0;
    this.openUntil = 0;
    /** null | "rejected" | "billing" : problème de compte, à résoudre par l'utilisateur. */
    this.accountIssue = null;
  }

  setKey(key) {
    this.provider.setKey(key);
    this.accountIssue = null;
    this.failures = 0;
    this.openUntil = 0;
  }

  /** @returns {"zero-policy"|"ready"|"disabled"|"no-credentials"|"rejected"|"billing"} */
  status() {
    if (this.governor?.strict) return "zero-policy";
    if (!this.settings.get("aiEnabled")) return "disabled";
    if (!this.provider.ready) return "no-credentials";
    return this.accountIssue ?? "ready";
  }

  get usable() {
    return this.status() === "ready";
  }

  async call({ mission, purpose, model, system, prompt, schema, maxTokens, effort = this.settings.get("effort"), signal }) {
    // Premier verrou : la politique décide avant toute autre considération, clé présente ou non.
    this.governor?.authorize({ provider: this.provider.id, billing: this.provider.billing ?? "unknown", task: purpose });
    const status = this.status();
    if (status !== "ready") throw new PauseSignal("credentials", `IA indisponible : ${status}`);
    const key = createHash("sha256")
      .update(JSON.stringify([this.provider.id, model, effort, system, prompt, schema]))
      .digest("hex");
    const at = this.now();
    const cached = this.db.get("SELECT value FROM cache WHERE key = ? AND expires_at > ?", key, at.toISOString());
    if (cached) return { ...json.parse(cached.value), usd: 0, cached: true };
    if (at.getTime() < this.openUntil)
      throw Object.assign(new AiError("circuit", "service IA instable, reprise différée"), { retryAfterMs: this.openUntil - at.getTime() });

    const reserved = estimateMax(model, { characters: system.length + prompt.length + JSON.stringify(schema).length, maxTokens });
    const id = this.treasury.reserve({
      provider: this.provider.id,
      model,
      purpose,
      civilizationId: mission.civilizationId,
      missionId: mission.id,
      missionBudget: mission.budgetUsd,
      usd: reserved,
    });
    const started = Date.now();
    try {
      const r = await this.provider.generate({ model, system, prompt, schema, maxTokens, effort, signal });
      this.treasury.settle(id, { status: "ok", usd: r.usd, usage: r.usage, model: r.model, durationMs: Date.now() - started });
      this.failures = 0;
      const value = { data: r.data, model: r.model };
      this.db.run(
        "INSERT OR REPLACE INTO cache (key, namespace, value, created_at, expires_at) VALUES (?, 'ai', ?, ?, ?)",
        key,
        json.text(value),
        at.toISOString(),
        new Date(at.getTime() + CACHE_DAYS * 86_400_000).toISOString(),
      );
      return { ...value, usd: r.usd, cached: false };
    } catch (raw) {
      const err = raw instanceof AiError ? raw : new AiError("unknown", raw?.message ?? String(raw), { usd: null });
      // Montant inconnu : on compte le majorant réservé, jamais zéro.
      this.treasury.settle(id, {
        status: err.kind,
        usd: err.usd ?? reserved,
        usage: err.usage ?? {},
        model: err.model,
        durationMs: Date.now() - started,
        error: err.message,
        estimated: err.usd === null,
      });
      if (err.kind === "auth" || err.kind === "billing") {
        this.accountIssue = err.kind === "auth" ? "rejected" : "billing";
        this.bus.emit("ai.account", { civilizationId: "council", payload: { status: this.accountIssue } });
        throw new PauseSignal("credentials", err.message);
      }
      if (["network", "server", "rate-limit", "unknown"].includes(err.kind)) {
        this.failures += 1;
        if (this.failures >= BREAKER_LIMIT) {
          this.openUntil = this.now().getTime() + BREAKER_MS;
          this.failures = 0;
          this.bus.emit("ai.circuit-open", { civilizationId: "council", payload: { minutes: BREAKER_MS / 60_000 } });
        }
      }
      if (err.kind === "refusal" || err.kind === "request") throw new PermanentError(err.message);
      throw err;
    }
  }
}
