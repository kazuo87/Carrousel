/**
 * Registre des opérations : qui a fait quoi, avec quelles ressources, et ce que l'on sait réellement du coût.
 * Trois états ne se confondent jamais : confirmé, estimé, inconnu.
 */

export class Ledger {
  constructor({ db, settings, governor, now = () => new Date() }) {
    Object.assign(this, { db, settings, governor, now });
  }

  /** Une ligne par tentative de mission, une ligne par génération locale. */
  record(op) {
    this.db.run(
      `INSERT INTO operations (at, cycle_id, mission_id, civilization_id, agent_id, role, task, source, source_version, provider, model, model_digest, input_tokens, output_tokens, cached_tokens,
        cpu_ms, gpu_ms, ram_mb, vram_mb, duration_ms, network_calls, cache_hit, api_cost_usd, api_cost_status, energy_wh, energy_status, outcome, reason)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      this.now().toISOString(),
      op.cycleId ?? null,
      op.missionId ?? null,
      op.civilizationId ?? null,
      op.agentId ?? null,
      op.role ?? "mission",
      op.task,
      op.source ?? null,
      op.sourceVersion ?? null,
      op.provider ?? "code",
      op.model ?? null,
      op.modelDigest ?? null,
      op.inputTokens ?? null,
      op.outputTokens ?? null,
      op.cachedTokens ?? null,
      round(op.cpuMs),
      round(op.gpuMs),
      round(op.ramMb),
      round(op.vramMb),
      round(op.durationMs) ?? 0,
      op.networkCalls ?? 0,
      op.cacheHit ? 1 : 0,
      op.apiCostUsd ?? 0,
      op.apiCostStatus ?? "confirmed",
      op.energyWh ?? null,
      op.energyStatus ?? "unknown",
      op.outcome,
      op.reason?.slice(0, 300) ?? null,
    );
  }

  /** Tableau économique. Aucune économie supposée n'est additionnée à un montant réel. */
  summary(days = 30) {
    const since = new Date(this.now().getTime() - days * 86_400_000).toISOString();
    const total = this.db.get(
      `SELECT count(*) operations, sum(duration_ms) durationMs, sum(cpu_ms) cpuMs, sum(input_tokens) inputTokens, sum(output_tokens) outputTokens, sum(network_calls) networkCalls, sum(cache_hit) cacheHits,
        coalesce(sum(api_cost_usd), 0) apiUsd, sum(api_cost_status = 'unknown') apiUnknown, sum(api_cost_status = 'estimated') apiEstimated,
        sum(CASE energy_status WHEN 'measured' THEN energy_wh END) energyMeasuredWh, sum(CASE energy_status WHEN 'estimated' THEN energy_wh END) energyEstimatedWh, sum(energy_status = 'unknown') energyUnknown
       FROM operations WHERE at > ?`,
      since,
    );
    const group = (column) =>
      this.db.all(
        `SELECT ${column} id, count(*) operations, sum(duration_ms) durationMs, sum(cpu_ms) cpuMs, sum(output_tokens) outputTokens, sum(outcome NOT IN ('success')) unsuccessful, coalesce(sum(api_cost_usd), 0) apiUsd,
          sum(CASE WHEN energy_status = 'estimated' THEN energy_wh END) energyEstimatedWh, max(ram_mb) ramMb FROM operations WHERE at > ? AND ${column} IS NOT NULL GROUP BY ${column} ORDER BY durationMs DESC LIMIT 40`,
        since,
      );
    return { days, total, byAgent: group("agent_id"), byTask: group("task"), byModel: group("model") };
  }

  /** Export sans secret ni contenu éditorial : seulement des mesures. */
  export() {
    const rows = this.db.all("SELECT * FROM operations ORDER BY id");
    const calls = this.db.all(
      "SELECT at, day_key, provider, model, purpose, civilization_id, mission_id, status, reserved_usd, cost_usd, input_tokens, output_tokens, estimated FROM ai_calls ORDER BY id",
    );
    return {
      format: "genesis-zero-cost-ledger/1",
      exportedAt: this.now().toISOString(),
      policy: this.governor.summary(),
      totals: this.summary(36_500).total,
      operations: rows,
      paidCalls: calls,
      note: "api_cost_status et energy_status valent confirmed, measured, estimated ou unknown. Un coût inconnu n'est pas un coût nul.",
    };
  }
}

export function toCsv(rows) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  // Une cellule commençant par = + - @ serait lue comme une formule par un tableur.
  const cell = (v) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    const safe = typeof v === "string" && /^[=+\-@\t]/.test(s) ? `'${s}` : s;
    return /[",\n;]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => cell(r[k])).join(","))].join("\n");
}

const round = (n) => (n === null || n === undefined || !Number.isFinite(n) ? null : Math.round(n));
