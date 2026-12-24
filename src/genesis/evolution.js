/**
 * Boucle évolutive supervisée : hypothèse → confrontation → essai borné → validation sur des données réservées →
 * proposition ou rejet → mémoire. La décision suit des règles écrites et versionnées, jamais l'avis d'un modèle.
 *
 * Limites volontaires : seule la pondération du classement peut varier. Politique de coût, plafonds, seuils
 * scientifiques et règles de sécurité sont hors de portée. L'adoption reste une décision de l'utilisateur.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import { json } from "../db/database.js";
import { CRITERIA, DEFAULT_WEIGHTS } from "./science/ranking.js";
import { evaluate, loadCorpus, rankWith } from "./strategies.js";

export const RULES = Object.freeze({
  version: 1,
  /** Gain minimal sur les données d'essai pour mériter l'examen des données réservées. */
  minGain: 0.005,
  /** Sur les données réservées, aucune mesure ne doit reculer au-delà de ces marges. */
  tolerance: Object.freeze({ ndcgAt5: 0, precisionAt5: 0, recall: 0.02, redundancyAt5: 0, topicCoverage: 0 }),
  /** Écart maximal à la pondération fondatrice, par critère. */
  maxDrift: 0.1,
  minWeight: 0.02,
  /** Essais par exécution, et examens des données réservées : au-delà, on finirait par les apprendre. */
  maxTrials: 8,
  maxHoldout: 2,
});

/** Partage par sujets entiers : aucun sujet n'est vu des deux côtés. */
export function split(corpus = loadCorpus()) {
  return {
    development: { ...corpus, sets: corpus.sets.filter((_, i) => i % 2 === 0) },
    holdout: { ...corpus, sets: corpus.sets.filter((_, i) => i % 2 === 1) },
  };
}

const ANNOTATIONS = new URL("./science/annotations.json", import.meta.url);
/** Notices réelles annotées à l'aveugle : le dépôt n'en garde que le numéro et la note, le texte est relu chez PubMed. */
export function annotated() {
  const { lots } = JSON.parse(fs.readFileSync(ANNOTATIONS, "utf8"));
  return { lots, pmids: [...new Set(lots.flatMap((l) => Object.values(l.annotations).flatMap(Object.keys)))] };
}
/**
 * Corpus vivant : les deux premiers lots servent aux essais, les suivants, d'une autre période, restent réservés.
 * @param {object[]} records notices relues chez PubMed
 */
export function withReal(base, records) {
  const byId = new Map(records.map((r) => [r.pmid, r]));
  const sets = annotated().lots.map((lot) =>
    Object.entries(lot.annotations).flatMap(([topic, labels]) => {
      const list = Object.entries(labels).flatMap(([pmid, label]) => (byId.has(pmid) ? [{ ...byId.get(pmid), label }] : []));
      const newest = Math.max(...list.map((r) => Date.parse(r.entrezDate) || 0));
      return list.length >= 3 && newest > 0 ? [{ topic, real: true, now: new Date(newest + 86_400_000).toISOString(), records: list }] : [];
    }),
  );
  return {
    development: { ...base.development, sets: [...base.development.sets, ...sets.slice(0, 2).flat()] },
    holdout: { ...base.holdout, sets: [...base.holdout.sets, ...sets.slice(2).flat()] },
  };
}

const normalized = (raw) => {
  const sum = Object.values(raw).reduce((a, b) => a + b, 0);
  return Object.fromEntries(CRITERIA.map((c) => [c, Math.round((raw[c] / sum) * 1000) / 1000]));
};
const fingerprint = (candidate) =>
  createHash("sha256")
    .update(JSON.stringify(CRITERIA.map((c) => candidate.weights?.[c])))
    .digest("hex")
    .slice(0, 16);

/** Confrontation : ce qui rend une hypothèse irrecevable avant tout calcul. */
export function confront(candidate, tested = new Set()) {
  const reasons = [];
  for (const key of Object.keys(candidate)) if (key !== "weights") reasons.push({ code: "protected-parameter", value: key });
  const weights = candidate.weights ?? {};
  for (const key of Object.keys(weights)) if (!CRITERIA.includes(key)) reasons.push({ code: "unknown-criterion", value: key });
  for (const c of CRITERIA) {
    const w = weights[c];
    if (!Number.isFinite(w) || w < RULES.minWeight) reasons.push({ code: "weight-too-low", value: c });
    else if (Math.abs(w - DEFAULT_WEIGHTS[c]) > RULES.maxDrift + 1e-9) reasons.push({ code: "too-far", value: c });
  }
  if (!reasons.length && tested.has(fingerprint(candidate))) reasons.push({ code: "already-tested" });
  return reasons;
}

/** Règle de promotion : mêmes entrées, même décision. */
export function decide({ development, holdout, baselineDevelopment, baselineHoldout }) {
  const reasons = [];
  if (development.ndcgAt5 < baselineDevelopment.ndcgAt5 + RULES.minGain)
    reasons.push({ code: "no-gain", value: round(development.ndcgAt5 - baselineDevelopment.ndcgAt5) });
  if (development.precisionAt5 < baselineDevelopment.precisionAt5)
    reasons.push({ code: "less-precise", value: round(development.precisionAt5 - baselineDevelopment.precisionAt5) });
  if (reasons.length) return { status: "rejected", stage: "development", reasons };
  if (!holdout) return { status: "deferred", stage: "holdout", reasons: [{ code: "holdout-budget" }] };
  for (const [key, margin] of Object.entries(RULES.tolerance)) {
    const loss = key === "redundancyAt5" ? holdout[key] - baselineHoldout[key] : baselineHoldout[key] - holdout[key];
    if (loss > margin + 1e-9) reasons.push({ code: "holdout-regression", value: key });
  }
  return { status: reasons.length ? "rejected" : "candidate", stage: "holdout", reasons };
}

export class Evolution {
  constructor({ db, strategies, now = () => new Date() }) {
    Object.assign(this, { db, strategies, now });
  }

  /** Hypothèses de cette génération : d'abord ce que disent les retours, puis une exploration réglée. */
  hypotheses(generation) {
    const current = this.strategies.active().params.weights;
    const out = [];
    const learned = this.strategies.fromSignals();
    if (learned.weights) out.push({ hypothesis: { origin: "feedback", signals: learned.signals }, candidate: { weights: learned.weights } });
    for (let i = 0; out.length < RULES.maxTrials && i < CRITERIA.length * 2; i++) {
      const step = i + generation - 1;
      const criterion = CRITERIA[step % CRITERIA.length];
      const delta = (Math.floor(step / CRITERIA.length) % 2 ? -1 : 1) * (generation % 2 ? 0.04 : 0.07);
      out.push({
        hypothesis: { origin: "exploration", criterion, delta },
        candidate: { weights: normalized({ ...current, [criterion]: Math.max(RULES.minWeight, current[criterion] + delta) }) },
      });
    }
    return { learned, list: out.slice(0, RULES.maxTrials) };
  }

  /** Calcul seul : rien n'est écrit, la mission enregistre le résultat. */
  run({ corpus = loadCorpus(), records = [] } = {}) {
    const generation = (this.db.get("SELECT max(generation) g FROM experiments WHERE kind = 'ranking'").g ?? 0) + 1;
    const tested = new Set(
      this.db.all("SELECT candidate FROM experiments WHERE kind = 'ranking' AND status <> 'deferred'").map((r) => fingerprint(json.parse(r.candidate, {}))),
    );
    const { development, holdout } = records.length ? withReal(split(corpus), records) : split(corpus);
    const everything = { ...corpus, sets: [...development.sets, ...holdout.sets] };
    const active = this.strategies.active().params;
    const thresholds = active.thresholds;
    const baseline = { development: evaluate(rankWith(active), development), holdout: null };
    const { learned, list } = this.hypotheses(generation);
    let examined = 0;
    const trials = list.map(({ hypothesis, candidate }) => {
      const started = performance.now();
      const refused = confront(candidate, tested);
      if (refused.length) return { hypothesis, candidate, status: "refused", stage: "confrontation", reasons: refused, durationMs: 0 };
      tested.add(fingerprint(candidate));
      const params = { weights: candidate.weights, thresholds };
      const dev = evaluate(rankWith(params), development);
      let verdict = decide({ development: dev, holdout: null, baselineDevelopment: baseline.development });
      let held = null;
      if (verdict.status === "deferred" && examined < RULES.maxHoldout) {
        examined += 1;
        baseline.holdout ??= evaluate(rankWith(active), holdout);
        held = evaluate(rankWith(params), holdout);
        verdict = decide({ development: dev, holdout: held, baselineDevelopment: baseline.development, baselineHoldout: baseline.holdout });
      }
      return { hypothesis, candidate, ...verdict, development: dev, holdout: held, durationMs: performance.now() - started };
    });
    const best = trials
      .filter((t) => t.status === "candidate")
      .sort((a, b) => b.holdout.ndcgAt5 - a.holdout.ndcgAt5 || b.development.ndcgAt5 - a.development.ndcgAt5)[0];
    const base = { generation, rulesVersion: RULES.version, baseline, trials, signals: learned.signals, realNotices: records.length };
    if (!best) return { status: "unchanged", ...base };
    const params = { weights: best.candidate.weights, thresholds };
    return { status: "candidate", ...base, params, metrics: evaluate(rankWith(params), everything), previous: evaluate(rankWith(active), everything) };
  }

  save(r) {
    const at = this.now().toISOString();
    const parent = this.strategies.active()?.id ?? null;
    for (const t of r.trials)
      this.db.run(
        `INSERT INTO experiments (kind, generation, parent_id, hypothesis, candidate, status, baseline, development, holdout, rules_version, reasons, duration_ms, created_at, decided_at)
         VALUES ('ranking', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        r.generation,
        parent,
        json.text(t.hypothesis),
        json.text(t.candidate),
        t.status,
        json.text(r.baseline),
        json.text(t.development ?? null),
        json.text(t.holdout ?? null),
        r.rulesVersion,
        json.text(t.reasons),
        Math.round(t.durationMs),
        at,
        at,
      );
  }

  list(limit = 60) {
    return this.db.all("SELECT * FROM experiments ORDER BY id DESC LIMIT ?", limit).map((r) => ({
      id: r.id,
      kind: r.kind,
      generation: r.generation,
      hypothesis: json.parse(r.hypothesis),
      candidate: json.parse(r.candidate),
      status: r.status,
      baseline: json.parse(r.baseline),
      development: json.parse(r.development),
      holdout: json.parse(r.holdout),
      rulesVersion: r.rules_version,
      reasons: json.parse(r.reasons, []),
      at: r.created_at,
    }));
  }
}
const round = (n) => Math.round(n * 1000) / 1000;
