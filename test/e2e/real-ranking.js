/**
 * Classement sur de vraies notices, noté par l'ancien et le nouveau moteur, prêt pour une annotation à l'aveugle.
 * Première partie : les cinq premiers choix des deux moteurs, mêlés et triés par PMID, sans dire qui a choisi quoi.
 * Seconde partie, à lire après annotation : la place de chaque notice dans chaque moteur.
 * Seize requêtes, sans clé ni adresse. N'affiche que des références bibliographiques, jamais les résumés.
 *   node test/e2e/real-ranking.js [de] [à]     bornes en jours avant aujourd'hui, 60 et 30 par défaut
 */
import { PubMedClient, eutilsDate } from "../../src/pubmed.js";
import { TOPICS, buildQuery } from "../../src/topics.js";
import { rankCandidates } from "../../src/relevance.js";
import { rankAll } from "../../src/genesis/science/ranking.js";

const [from, to] = [Number(process.argv[2] ?? 60), Number(process.argv[3] ?? 30)];
const client = new PubMedClient({ baseUrl: "https://eutils.ncbi.nlm.nih.gov/entrez/eutils", tool: "carrousel-genesis" });
const day = (n) => new Date(Date.now() - n * 86_400_000);
const seen = { pmids: new Set(), dois: new Set(), titles: new Set() };
const key = [];
for (const topic of TOPICS) {
  const { ids, count } = await client.search(buildQuery(topic), { retmax: 40, mindate: eutilsDate(day(from)), maxdate: eutilsDate(day(to)) });
  const records = await client.fetchArticles(ids);
  // Le bot travaille au jour le jour : la notice est jugée comme si elle venait d'être indexée.
  const now = day(to).getTime();
  const old = rankCandidates(records, topic, seen, { minScore: 4, now }).accepted.map((r) => r.record.pmid);
  const next = rankAll(records, topic, { now }).filter((r) => r.accepted);
  const picks = [...new Set([...old.slice(0, 5), ...next.slice(0, 5).map((r) => r.record.pmid)])].sort();
  console.log(`@@ ${topic.id} | ${count} notices, ${records.length} lues`);
  for (const id of picks) {
    const r = records.find((x) => x.pmid === id);
    console.log(`@ ${id} | ${r.title} | ${r.journalAbbrev || r.journal} | ${r.publicationTypes.filter((t) => t !== "Journal Article").join(", ")}`);
  }
  key.push(
    `## ${topic.id} ancien ${old.slice(0, 5).join(",")} genesis ${next
      .slice(0, 5)
      .map((r) => r.record.pmid)
      .join(",")} retenues ${old.length}/${next.length}`,
  );
}
console.log(key.join("\n"));
