/**
 * Nouveau lot de notices réelles à annoter, sans dire ce qu'en pensent les classements : tirage au sort parmi tous les
 * résultats de chaque sujet, et non parmi les favoris. Vérifie aussi les dossiers choisis pour la rédaction.
 *   node test/arena/notices.mjs [de] [à] [par sujet]
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import { PubMedClient, eutilsDate } from "../../src/pubmed.js";
import { TOPICS, buildQuery } from "../../src/topics.js";
import { buildDossier } from "../../src/genesis/science/dossier.js";
import { seal } from "./seal.mjs";

const [from, to, each] = [Number(process.argv[2] ?? 120), Number(process.argv[3] ?? 90), Number(process.argv[4] ?? 7)];
const client = new PubMedClient({ baseUrl: "https://eutils.ncbi.nlm.nih.gov/entrez/eutils", tool: "carrousel-genesis" });
const day = (n) => new Date(Date.now() - n * 86_400_000);
const hash = (s) => createHash("sha256").update(s).digest("hex");
const list = [];
for (const topic of TOPICS) {
  const { ids } = await client.search(buildQuery(topic), { retmax: 60, mindate: eutilsDate(day(from)), maxdate: eutilsDate(day(to)) });
  const records = await client.fetchArticles(ids.sort((a, b) => hash(a).localeCompare(hash(b))).slice(0, each));
  for (const r of records)
    list.push({
      topic: topic.id,
      pmid: r.pmid,
      title: r.title,
      journal: r.journalAbbrev || r.journal,
      types: r.publicationTypes,
      abstract: r.abstract,
      entrezDate: r.entrezDate,
    });
}
console.log(`${list.length} notices tirées au sort`);
seal("notices", list);

const { essai, reserve } = JSON.parse(fs.readFileSync(new URL("./dossiers.json", import.meta.url), "utf8"));
const wanted = [...essai, ...reserve];
const records = await client.fetchArticles(wanted.map((d) => d.pmid));
for (const r of records) {
  const d = buildDossier(r);
  console.log(
    `DOSSIER ${r.pmid} ${wanted.find((w) => w.pmid === r.pmid).topic} ${d.study.type} preuves=${d.assertions.length} resultats=${d.results.length} medicaments=${d.drugs.length} n=${d.population.n ?? "?"} bras=${d.arms.length} injection=${d.injection.suspected}`,
  );
}
seal(
  "dossiers",
  records.map((r) => ({ pmid: r.pmid, title: r.title, abstract: r.abstract, dossier: buildDossier(r) })),
);
