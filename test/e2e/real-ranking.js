/**
 * Classement sur de vraies notices : les 40 plus récentes de chaque sujet, notées par l'ancien et le nouveau moteur.
 * Seize requêtes au total, sans clé ni adresse. N'affiche que des références bibliographiques, jamais les résumés.
 *   node test/e2e/real-ranking.js
 */
import { PubMedClient, eutilsDate } from "../../src/pubmed.js";
import { TOPICS, buildQuery } from "../../src/topics.js";
import { rankCandidates } from "../../src/relevance.js";
import { rankAll } from "../../src/genesis/science/ranking.js";

const client = new PubMedClient({ baseUrl: "https://eutils.ncbi.nlm.nih.gov/entrez/eutils", tool: "carrousel-genesis" });
const now = Date.now();
const seen = { pmids: new Set(), dois: new Set(), titles: new Set() };
for (const topic of TOPICS) {
  const { ids, count } = await client.search(buildQuery(topic), {
    retmax: 40,
    mindate: eutilsDate(new Date(now - 14 * 86_400_000)),
    maxdate: eutilsDate(new Date(now)),
  });
  const records = await client.fetchArticles(ids);
  const old = rankCandidates(records, topic, seen, { minScore: 4, now }).accepted.map((r) => r.record.pmid);
  const ranked = rankAll(records, topic, { now });
  console.log(
    `@@ ${topic.id} | ${count} notices en 14 jours, ${records.length} lues, ancien ${old.length} retenues, genesis ${ranked.filter((r) => r.accepted).length}`,
  );
  ranked.forEach((r, i) => {
    const c = Object.values(r.criteria)
      .map((x) => Math.round(x.score * 100))
      .join("/");
    const place = old.indexOf(r.record.pmid);
    console.log(
      `@ ${r.record.pmid} | G${r.accepted ? i + 1 : "-"} A${place < 0 ? "-" : place + 1} | ${Math.round(r.total * 100)} (${c}) | ${r.study.type}${r.exclusion ? ` ${r.exclusion}` : ""} | ${r.record.title} | ${r.record.journalAbbrev || r.record.journal} | ${r.record.publicationTypes.filter((t) => t !== "Journal Article").join(", ")}`,
    );
  });
}
