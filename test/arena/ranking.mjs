/**
 * Classement sur de vraies notices annotées à l'aveugle : ancien moteur, Genesis, ordre chronologique. Aucune IA.
 * Deux lots ont déjà servi (réglage, puis mesure) ; le troisième, tiré au sort, est la réserve.
 */
import fs from "node:fs";
import { PubMedClient } from "../../src/pubmed.js";
import { TOPICS } from "../../src/topics.js";
import { rankCandidates } from "../../src/relevance.js";
import { rankAll } from "../../src/genesis/science/ranking.js";

const { lots } = JSON.parse(fs.readFileSync(new URL("../../src/genesis/science/annotations.json", import.meta.url), "utf8"));
const client = new PubMedClient({ baseUrl: "https://eutils.ncbi.nlm.nih.gov/entrez/eutils", tool: "carrousel-genesis" });
const ids = [...new Set(lots.flatMap((l) => Object.values(l.annotations).flatMap(Object.keys)))];
const records = new Map();
for (let i = 0; i < ids.length; i += 60) for (const r of await client.fetchArticles(ids.slice(i, i + 60))) records.set(r.pmid, r);
console.log(
  `NOTICES ${ids.length} demandées, ${records.size} relues, ${lots.reduce((n, l) => n + Object.values(l.annotations).reduce((k, a) => k + Object.keys(a).length, 0), 0)} annotations`,
);

const seen = { pmids: new Set(), dois: new Set(), titles: new Set() };
const dcg = (list) => list.reduce((n, l, i) => n + (2 ** l - 1) / Math.log2(i + 2), 0);
const ENGINES = {
  chronologique: (list) => [...list].sort((a, b) => b.pmid.localeCompare(a.pmid)).map((r) => r.pmid),
  ancien: (list, topic, now) => rankCandidates(list, topic, seen, { minScore: 4, now }).accepted.map((r) => r.record.pmid),
  genesis: (list, topic, now) =>
    rankAll(list, topic, { now })
      .filter((r) => r.accepted)
      .map((r) => r.record.pmid),
};
/** Intervalle à 95 % par rééchantillonnage des sujets, graine fixe. */
function interval(values) {
  let s = 1;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const means = Array.from({ length: 4000 }, () => values.reduce((n) => n + values[Math.floor(rnd() * values.length)], 0) / values.length).sort(
    (a, b) => a - b,
  );
  return [means[100], means[3900]].map((x) => Math.round(x * 1000) / 1000);
}
const mean = (v) => Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 1000) / 1000;
for (const [n, lot] of lots.entries())
  for (const [engine, rank] of Object.entries(ENGINES)) {
    const p5 = [],
      ndcg = [],
      first = [];
    let good = 0,
      kept = 0,
      keptGood = 0,
      bad = 0,
      badRefused = 0;
    for (const topic of TOPICS) {
      const labels = lot.annotations[topic.id] ?? {};
      const list = Object.keys(labels)
        .map((id) => records.get(id))
        .filter(Boolean);
      if (!list.length) continue;
      // Le jour le plus récent du lot tient lieu d'aujourd'hui.
      const now = Math.max(...list.map((r) => Date.parse(r.entrezDate || r.pubDate) || 0)) + 86_400_000;
      const order = rank(list, topic, now).map((id) => labels[id]);
      const all = Object.values(labels);
      const target = Math.min(5, all.filter((l) => l >= 2).length);
      if (target) p5.push(order.slice(0, 5).filter((l) => l >= 2).length / target);
      const ideal = dcg([...all].sort((a, b) => b - a).slice(0, 5));
      if (ideal) ndcg.push(dcg(order.slice(0, 5)) / ideal);
      if (order.length) first.push(order[0]);
      good += all.filter((l) => l >= 2).length;
      bad += all.filter((l) => l === 0).length;
      kept += order.length;
      keptGood += order.filter((l) => l >= 2).length;
      badRefused += all.filter((l) => l === 0).length - order.filter((l) => l === 0).length;
    }
    console.log(
      `CLASSEMENT ${JSON.stringify({ lot: n + 1, periode: lot.periode, moteur: engine, p5: mean(p5), p5ic: interval(p5), ndcg5: mean(ndcg), ndcg5ic: interval(ndcg), premierChoix: mean(first), retenus: `${keptGood}/${kept}`, bonsTrouves: `${keptGood}/${good}`, mauvaisEcartes: `${badRefused}/${bad}` })}`,
    );
  }
