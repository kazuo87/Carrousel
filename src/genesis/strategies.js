/**
 * Apprentissage encadré. Une nouvelle pondération est cherchée à partir des retours, mesurée sur un corpus de test
 * figé, puis proposée. Elle n'entre en service que si elle fait mieux et que l'utilisateur l'accepte.
 */
import fs from "node:fs";
import { json } from "../db/database.js";
import { TOPICS } from "../topics.js";
import { CRITERIA, DEFAULT_THRESHOLDS, DEFAULT_WEIGHTS, rankAll } from "./science/ranking.js";

const CORPUS = new URL("./science/ranking-corpus.json", import.meta.url);
let corpusCache = null;
export function loadCorpus() {
  corpusCache ??= JSON.parse(fs.readFileSync(CORPUS, "utf8"));
  return corpusCache;
}

/** Mesures de classement. `labels` : pertinence annotée 0 à 3, un article est jugé bon à partir de 2. */
export function measure(orderedLabels, allLabels, k = 5) {
  const good = allLabels.filter((l) => l >= 2).length;
  const top = orderedLabels.slice(0, k);
  const dcg = (list) => list.reduce((n, l, i) => n + (2 ** l - 1) / Math.log2(i + 2), 0);
  const ideal = dcg([...allLabels].sort((a, b) => b - a).slice(0, k));
  return {
    precision: orderedLabels.length ? orderedLabels.filter((l) => l >= 2).length / orderedLabels.length : 0,
    recall: good ? orderedLabels.filter((l) => l >= 2).length / good : 1,
    precisionAt5: top.filter((l) => l >= 2).length / Math.min(k, Math.max(1, good)),
    ndcgAt5: ideal ? dcg(top) / ideal : 1,
  };
}

/** Évalue une fonction de classement sur le corpus : `rank(records, topic) → notices retenues, dans l'ordre`. */
export function evaluate(rank, corpus = loadCorpus()) {
  const rows = [];
  const covered = [];
  let redundant = 0;
  let kept = 0;
  for (const set of corpus.sets) {
    const topic = TOPICS.find((t) => t.id === set.topic);
    const label = new Map(set.records.map((r) => [r.pmid, r.label]));
    const group = new Map(set.records.map((r) => [r.pmid, r.duplicateOf ?? r.pmid]));
    const chosen = rank(set.records, topic, Date.parse(corpus.now));
    rows.push(
      measure(
        chosen.map((r) => label.get(r.pmid)),
        set.records.map((r) => r.label),
      ),
    );
    if (chosen.slice(0, 5).some((r) => label.get(r.pmid) >= 2)) covered.push(set.topic);
    const top = chosen.slice(0, 5).map((r) => group.get(r.pmid));
    redundant += top.length - new Set(top).size;
    kept += top.length;
  }
  const mean = (key) => Math.round((rows.reduce((n, r) => n + r[key], 0) / rows.length) * 1000) / 1000;
  return {
    precision: mean("precision"),
    recall: mean("recall"),
    precisionAt5: mean("precisionAt5"),
    ndcgAt5: mean("ndcgAt5"),
    redundancyAt5: kept ? Math.round((redundant / kept) * 1000) / 1000 : 0,
    topicCoverage: covered.length / corpus.sets.length,
    sets: rows.length,
  };
}

export const rankWith = (params) => (records, topic, now) =>
  rankAll(records, topic, { ...params, now })
    .filter((r) => r.accepted)
    .map((r) => r.record);

export class Strategies {
  constructor({ db, bus, now = () => new Date() }) {
    Object.assign(this, { db, bus, now });
  }

  seed() {
    if (this.db.get("SELECT 1 ok FROM strategies WHERE kind = 'ranking'")) return;
    const at = this.now().toISOString();
    const params = { weights: DEFAULT_WEIGHTS, thresholds: DEFAULT_THRESHOLDS };
    this.db.run(
      "INSERT INTO strategies (kind, version, params, status, rationale, metrics, created_by, created_at, activated_at) VALUES ('ranking', 1, ?, 'active', 'initiale', ?, 'fondation', ?, ?)",
      json.text(params),
      json.text(evaluate(rankWith(params))),
      at,
      at,
    );
  }

  active(kind = "ranking") {
    const row = this.db.get("SELECT * FROM strategies WHERE kind = ? AND status = 'active'", kind);
    return row ? { ...row, params: json.parse(row.params), metrics: json.parse(row.metrics) } : null;
  }

  list() {
    return this.db
      .all("SELECT * FROM strategies ORDER BY kind, version DESC")
      .map((r) => ({
        id: r.id,
        kind: r.kind,
        version: r.version,
        status: r.status,
        params: json.parse(r.params),
        metrics: json.parse(r.metrics),
        rationale: r.rationale,
        createdBy: r.created_by,
        createdAt: r.created_at,
        activatedAt: r.activated_at,
      }));
  }

  /** Retours utilisateur rapprochés des notes par critère au moment du classement. */
  signals() {
    return this.db
      .all(
        `SELECT f.kind, d.reasons FROM feedback f JOIN articles a ON a.id = f.article_id JOIN decisions d ON d.kind = 'ranking' AND d.subject = a.pmid AND d.outcome = 'accepted'
       WHERE f.kind IN ('useful','irrelevant') GROUP BY f.id`,
      )
      .map((r) => ({ good: r.kind === "useful", criteria: json.parse(r.reasons, {}).criteria }))
      .filter((s) => s.criteria);
  }

  /** Cherche une pondération qui sépare mieux les articles jugés utiles des autres, sans s'éloigner de plus de 10 points. Calcul seul, rien n'est écrit. */
  compute({ minSignals = 8 } = {}) {
    const current = this.active();
    const signals = this.signals();
    const good = signals.filter((s) => s.good);
    const bad = signals.filter((s) => !s.good);
    if (signals.length < minSignals || !good.length || !bad.length) return { status: "insufficient", signals: signals.length, needed: minSignals };
    const mean = (list, c) => list.reduce((n, s) => n + (s.criteria[c]?.score ?? 0), 0) / list.length;
    const raw = Object.fromEntries(
      CRITERIA.map((c) => {
        const base = current.params.weights[c];
        const shift = Math.max(-0.1, Math.min(0.1, (mean(good, c) - mean(bad, c)) * 0.25));
        return [c, Math.max(0.02, base + shift)];
      }),
    );
    const sum = Object.values(raw).reduce((a, b) => a + b, 0);
    const weights = Object.fromEntries(CRITERIA.map((c) => [c, Math.round((raw[c] / sum) * 1000) / 1000]));
    if (CRITERIA.every((c) => Math.abs(weights[c] - current.params.weights[c]) < 0.005)) return { status: "unchanged", signals: signals.length };
    const params = { weights, thresholds: current.params.thresholds };
    const metrics = evaluate(rankWith(params));
    const baseline = evaluate(rankWith(current.params));
    const better = metrics.ndcgAt5 >= baseline.ndcgAt5 - 0.005 && metrics.precisionAt5 >= baseline.precisionAt5 && metrics.recall >= baseline.recall - 0.02;
    return { status: better ? "candidate" : "rejected", params, metrics, baseline, signals: signals.length };
  }

  /** Enregistre une proposition évaluée. Elle reste inactive. */
  save({ status, params, metrics, baseline, signals }) {
    const version = this.db.get("SELECT max(version) v FROM strategies WHERE kind = 'ranking'").v + 1;
    const { lastInsertRowid } = this.db.run(
      "INSERT INTO strategies (kind, version, params, status, rationale, metrics, created_by, created_at) VALUES ('ranking', ?, ?, ?, ?, ?, 'mnemosyne.assessor', ?)",
      version,
      json.text(params),
      status,
      json.text({ signals, baseline }),
      json.text(metrics),
      this.now().toISOString(),
    );
    return { id: Number(lastInsertRowid), version };
  }

  /** Activation ou retour arrière, toujours à la demande de l'utilisateur, jamais pour une stratégie rejetée. */
  activate(id) {
    const row = this.db.get("SELECT kind, status, version FROM strategies WHERE id = ?", id);
    if (!row || !["candidate", "archived"].includes(row.status)) return { ok: false, error: row ? "état incompatible" : "introuvable" };
    this.db.tx(() => {
      this.db.run("UPDATE strategies SET status = 'archived' WHERE kind = ? AND status = 'active'", row.kind);
      this.db.run("UPDATE strategies SET status = 'active', activated_at = ? WHERE id = ?", this.now().toISOString(), id);
      this.bus?.emit("strategy.activated", { civilizationId: "mnemosyne", payload: { version: row.version } });
    });
    return { ok: true };
  }
}
