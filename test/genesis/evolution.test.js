/** Boucle évolutive : bornes, données réservées, décision par règles, mémoire des échecs, adoption humaine. */
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { openWorld, closeAll } from "./world.js";
import { RULES, confront, decide, split } from "../../src/genesis/evolution.js";
import { DEFAULT_WEIGHTS } from "../../src/genesis/science/ranking.js";

afterEach(closeAll);
const ok = { ndcgAt5: 0.9, precisionAt5: 0.9, recall: 0.9, redundancyAt5: 0, topicCoverage: 1 };

test("les données d'essai et les données réservées n'ont aucun sujet en commun", () => {
  const { development, holdout } = split();
  const a = development.sets.map((s) => s.topic);
  const b = holdout.sets.map((s) => s.topic);
  assert.ok(a.length >= 4 && b.length >= 4);
  assert.deepEqual(
    a.filter((t) => b.includes(t)),
    [],
  );
});

test("une hypothèse ne peut toucher ni seuil, ni budget, ni politique, ni s'éloigner sans limite", () => {
  const codes = (c, seen) => confront(c, seen).map((r) => r.code);
  assert.deepEqual(codes({ weights: DEFAULT_WEIGHTS }), []);
  for (const key of ["thresholds", "costPolicy", "dailyBudgetUsd", "autoPublish", "security"])
    assert.deepEqual(codes({ weights: DEFAULT_WEIGHTS, [key]: 1 }), ["protected-parameter"]);
  const [first] = Object.keys(DEFAULT_WEIGHTS);
  assert.ok(codes({ weights: { ...DEFAULT_WEIGHTS, [first]: DEFAULT_WEIGHTS[first] + RULES.maxDrift + 0.01 } }).includes("too-far"));
  assert.ok(codes({ weights: { ...DEFAULT_WEIGHTS, [first]: 0 } }).includes("weight-too-low"));
  assert.throws(() => {
    "use strict";
    RULES.minGain = 0;
  }, TypeError);
});

test("décision : un gain sur les données d'essai ne suffit pas si les données réservées reculent", () => {
  const baseline = { baselineDevelopment: ok, baselineHoldout: ok };
  const better = { ...ok, ndcgAt5: 0.92 };
  assert.equal(decide({ development: better, holdout: better, ...baseline }).status, "candidate");
  const lost = decide({ development: better, holdout: { ...ok, ndcgAt5: 0.89 }, ...baseline });
  assert.deepEqual([lost.status, lost.stage, lost.reasons[0].value], ["rejected", "holdout", "ndcgAt5"]);
  assert.equal(decide({ development: ok, holdout: better, ...baseline }).stage, "development", "sans gain, les données réservées ne sont pas consultées");
  assert.equal(decide({ development: better, holdout: { ...better, redundancyAt5: 0.2 }, ...baseline }).status, "rejected");
});

test("génération après génération : échecs conservés, aucune hypothèse rejouée, rien d'adopté sans l'utilisateur", async () => {
  const w = await openWorld();
  const { g } = w;
  g.engine.start();
  for (let i = 0; i < 3; i++) {
    g.engine.create({ type: "mnemosyne.evaluate", dedupeKey: "evaluate" });
    assert.ok(await g.engine.idle());
  }
  const all = g.evolution.list(200);
  assert.equal(new Set(all.map((e) => e.generation)).size, 3);
  assert.ok(
    all.some((e) => ["rejected", "refused"].includes(e.status) && e.reasons.length),
    "les résultats négatifs restent en mémoire",
  );
  const tried = all.filter((e) => !["refused", "deferred"].includes(e.status)).map((e) => JSON.stringify(e.candidate.weights));
  assert.equal(new Set(tried).size, tried.length);
  for (const n of [1, 2, 3]) assert.ok(all.filter((e) => e.generation === n && e.holdout).length <= RULES.maxHoldout);
  assert.equal(g.strategies.active().version, 1, "la méthode en service n'a pas changé");
  assert.deepEqual(g.strategies.active().params.thresholds, g.strategies.list().at(-1).params.thresholds);
});

test("notices réelles : relues chez PubMed, essais et réserve de périodes différentes, repli sans réseau", async () => {
  const { withReal, annotated } = await import("../../src/genesis/evolution.js");
  const { lots, pmids } = annotated();
  assert.ok(pmids.length >= 120, `${pmids.length} notices annotées`);
  const record = (pmid) => ({ pmid, title: "Trial of adalimumab", abstract: "x".repeat(500), entrezDate: "2026-10-01", publicationTypes: [] });
  const { development, holdout } = withReal(split(), pmids.map(record));
  const real = (c) => new Set(c.sets.filter((s) => s.real).flatMap((s) => s.records.map((r) => r.pmid)));
  assert.ok(real(development).size > 80 && real(holdout).size > 30);
  assert.deepEqual(
    [...real(development)].filter((p) => real(holdout).has(p)),
    [],
  );
  assert.ok(lots.length >= 3);
  // Le réseau simulé ne connaît pas ces notices : l'évaluation se fait quand même et le dit.
  const w = await openWorld();
  w.g.engine.start();
  w.g.engine.create({ type: "mnemosyne.evaluate" });
  assert.ok(await w.g.engine.idle());
  const d = JSON.parse(w.g.db.get("SELECT reasons FROM decisions WHERE kind = 'strategy'").reasons);
  assert.equal(d.realNotices, 0);
  assert.ok(w.g.evolution.list().length > 0);
});
