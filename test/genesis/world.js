/** Monde d'essai : PubMed et bases annexes simulés, fournisseur IA simulé, horloge réglable. Aucun accès réseau. */
import path from "node:path";
import { Genesis } from "../../src/genesis/genesis.js";
import { AiError } from "../../src/genesis/ai/anthropic.js";
import { MODELS } from "../../src/genesis/ai/pricing.js";
import { loadCorpus } from "../../src/genesis/strategies.js";
import { TOPICS, buildQuery } from "../../src/topics.js";
import { tmpDir } from "../helpers.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ymd = (d) => { const [y, m, day] = d.split("-"); return `<Year>${y}</Year><Month>${m}</Month><Day>${day}</Day>`; };

export function toXml(r) {
  return `<PubmedArticle><MedlineCitation><PMID Version="1">${r.pmid}</PMID><Article><Journal><JournalIssue><PubDate>${ymd(r.pubDate)}</PubDate></JournalIssue><Title>${esc(r.journal)}</Title></Journal>
<ArticleTitle>${esc(r.title)}.</ArticleTitle>${r.doi ? `<ELocationID EIdType="doi" ValidYN="Y">${r.doi}</ELocationID>` : ""}
<Abstract>${r.abstractSections.map((s) => `<AbstractText${s.label ? ` Label="${s.label}"` : ""}>${esc(s.text)}</AbstractText>`).join("")}</Abstract>
<Language>eng</Language><PublicationTypeList>${r.publicationTypes.map((t) => `<PublicationType>${t}</PublicationType>`).join("")}</PublicationTypeList></Article>
<CommentsCorrectionsList>${(r.corrections ?? []).map((c) => `<CommentsCorrections RefType="${c.type}"><RefSource>J Test</RefSource><PMID>${c.pmid}</PMID></CommentsCorrections>`).join("")}</CommentsCorrectionsList>
<KeywordList>${r.keywords.map((k) => `<Keyword>${k}</Keyword>`).join("")}</KeywordList></MedlineCitation>
<PubmedData><History><PubMedPubDate PubStatus="entrez">${ymd(r.entrezDate)}</PubMedPubDate></History><ArticleIdList><ArticleId IdType="pubmed">${r.pmid}</ArticleId>${r.doi ? `<ArticleId IdType="doi">${r.doi}</ArticleId>` : ""}</ArticleIdList></PubmedData></PubmedArticle>`;
}

const SUBSTANCES = ["semaglutide", "nivolumab", "dapagliflozin", "sotorasib", "adalimumab", "rituximab", "evolocumab", "inclisiran", "lecanemab", "ceftazidime", "bedaquiline", "donanemab"];
/** Assez de notices distinctes pour dépasser les quotas : chaque sujet reçoit des variantes portant sur d'autres molécules. */
export function manyRecords(perTopic = 12, { today = null } = {}) {
  const out = new Map();
  // Décalage des dates : le corpus est figé au 10 octobre 2026, l'application compilée vit à la date réelle.
  const shift = today ? today.getTime() - Date.parse(loadCorpus().now) : 0;
  const move = (d) => new Date(Date.parse(d) + shift).toISOString().slice(0, 10);
  loadCorpus().sets.forEach((set, t) => {
    const base = set.records.filter((r) => ["rct3", "cohort"].includes(r.kind));
    const drug = { pharmaceutique: "tacrolimus", peptides: "tirzepatide", "nouveaux-medicaments": "olomorasib", biosimilaires: "trastuzumab", biologiques: "teclistamab", "essais-cliniques": "finerenone", "therapie-genique-arn": "zilebesiran", antimicrobiens: "cefiderocol" }[set.topic];
    out.set(set.topic, Array.from({ length: perTopic }, (_, i) => {
      const r = base[i % base.length];
      const name = SUBSTANCES[(i + t) % SUBSTANCES.length];
      const swap = (s) => s.replaceAll(drug, name).replaceAll(drug[0].toUpperCase() + drug.slice(1), name[0].toUpperCase() + name.slice(1)).replace("1204", String(1100 + i * 7)).replace("15230", String(15000 + i * 11));
      const extra = { label: "", text: `Substudy ${name} code ${name}${i} examined ${["renal", "hepatic", "cardiac", "pulmonary", "vascular", "neural"][i % 6]} biomarkers, ${name}-specific antibodies and ${name} exposure in region ${i + 1}.` };
      return { ...r, pmid: String(91_000_000 + t * 1000 + i), doi: `10.5555/t${t}.${i}`, pubDate: move(r.pubDate), entrezDate: move(r.entrezDate), title: swap(r.title), abstractSections: [...r.abstractSections.map((s) => ({ ...s, text: swap(s.text) })), extra], keywords: r.keywords.length ? r.keywords : ["drug"] };
    }));
  });
  return out;
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** Réseau simulé : `failures` contient les hôtes en panne. */
export function fakeNetwork({ records = manyRecords(), failures = new Set(), retractedDoi = new Set() } = {}) {
  const byPmid = new Map([...records.values()].flat().map((r) => [r.pmid, r]));
  const calls = [];
  const fetchImpl = async (input) => {
    const url = new URL(String(input));
    calls.push(url);
    if ([...failures].some((h) => url.host.includes(h))) throw new TypeError("fetch failed");
    if (url.pathname.endsWith("/esearch.fcgi")) {
      const term = url.searchParams.get("term");
      const topic = TOPICS.find((t) => buildQuery(t) === term)?.id;
      const all = (topic ? records.get(topic) : [...byPmid.values()].filter((r) => /semaglutide/i.test(r.title))) ?? [];
      const from = url.searchParams.get("mindate")?.replaceAll("/", "-") ?? "0";
      const to = url.searchParams.get("maxdate")?.replaceAll("/", "-") ?? "9";
      const ids = all.filter((r) => r.entrezDate >= from && r.entrezDate <= to).map((r) => r.pmid);
      const start = Number(url.searchParams.get("retstart")) || 0;
      return json({ esearchresult: { count: String(ids.length), idlist: ids.slice(start, start + Number(url.searchParams.get("retmax"))) } });
    }
    if (url.pathname.endsWith("/efetch.fcgi")) return new Response(`<?xml version="1.0"?><PubmedArticleSet>${url.searchParams.get("id").split(",").map((id) => byPmid.get(id)).filter(Boolean).map(toXml).join("")}</PubmedArticleSet>`, { headers: { "Content-Type": "text/xml" } });
    if (url.host.includes("clinicaltrials")) return json({ protocolSection: { identificationModule: { briefTitle: "Essai de démonstration" }, statusModule: { overallStatus: "COMPLETED", lastUpdatePostDateStruct: { date: "2026-08-01" } }, designModule: { phases: ["PHASE3"], enrollmentInfo: { count: 2400, type: "ACTUAL" } }, sponsorCollaboratorsModule: { leadSponsor: { name: "Example Pharma", class: "INDUSTRY" } } }, hasResults: true });
    if (url.host.includes("ebi.ac.uk")) return json({ resultList: { result: [{ isOpenAccess: "Y", pmcid: "PMC1", citedByCount: 3 }] } });
    if (url.host.includes("crossref")) { const doi = decodeURIComponent(url.pathname.split("/works/")[1]); return json({ message: { "updated-by": retractedDoi.has(doi) ? [{ type: "retraction", DOI: "10.5555/r" }] : [] } }); }
    if (url.host.includes("pubchem") && url.pathname.includes("/property/")) return json({ PropertyTable: { Properties: [{ CID: 42, MolecularFormula: "C2H6O", MolecularWeight: "46.07", InChIKey: "KEY" }] } });
    if (url.host.includes("pubchem")) return json({ PC_Compounds: [{ atoms: { aid: [1, 2, 3, 4], element: [6, 6, 8, 1] }, bonds: { aid1: [1, 2, 1], aid2: [2, 3, 4], order: [1, 1, 1] }, coords: [{ aid: [1, 2, 3, 4], conformers: [{ x: [0, 1, 2, -1], y: [0, 0.5, 0, 0] }] }] }] });
    if (url.host.includes("uniprot")) return json({ results: [] });
    if (url.host.includes("fda")) return json({ results: [{ application_number: "NDA000001", sponsor_name: "Example", products: [{ brand_name: "DEMO" }], submissions: [{ submission_status: "AP", submission_status_date: "20200102" }] }] });
    return json({}, 404);
  };
  return { fetchImpl, calls, byPmid, records };
}

/** Fournisseur IA simulé : rédige à partir de l'extrait réel du dossier, ou suit un scénario d'échec. */
export class FakeProvider {
  id = "simulé";
  models = MODELS;
  ready = false;
  requests = [];
  /** @param {(request: object, n: number) => any} [script] renvoie un objet pour remplacer la réponse, ou lève une erreur */
  constructor(script = null, { usd = 0.03 } = {}) { this.script = script; this.usd = usd; }
  setKey(key) { this.ready = Boolean(key); }
  async generate(request) {
    this.requests.push(request);
    const scripted = await this.script?.(request, this.requests.length);
    return { data: scripted ?? answer(request), model: request.model, usage: { input_tokens: 1000, output_tokens: 1000 }, usd: this.usd };
  }
}
export { AiError };

export function answer({ prompt, schema }) {
  const abstract = prompt.split("Abstract:\n")[1].split("\n</record>")[0];
  const sentences = abstract.replace(/^[A-Z ]+: /gm, "").split(/(?<=[a-z)]\.)\s+/);
  if (schema.properties.claims) {
    return { question: "Does it work?", population: "patients", sample_size: 100, intervention: "drug", comparator: "placebo", duration: "52 weeks", primary_outcome: "outcome", conclusion: sentences.at(-2), limitations: ["abstract only"], drugs: [], image_prompt: "abstract molecules", claims: sentences.slice(0, 6).map((s, i) => ({ kind: ["context", "method", "result"][i % 3], statement: s, quote: s })) };
  }
  if (schema.properties.issues) return { issues: [] };
  const text = { fr: "Selon le résumé, non sans réserve", en: "According to the abstract, not without caveats", ar: "وفقًا للملخص، لا يخلو الأمر من تحفظات" };
  const n = abstract.match(/\d+\.\d% /)?.[0].trim() ?? "";
  const one = (l) => ({ title: `${text[l]} : résultats`, dek: text[l], summary: `${text[l]} ${n}.`, sections: [1, 2, 3, 4].map((i) => ({ heading: `${text[l].split(" ")[0]} ${"i".repeat(i)}`, content: `${text[l]} ${n}.` })), key_points: [`${text[l]} ${n}.`, text[l], text[l]], tags: ["test"], image_alt: "illustration" });
  return { versions: Object.fromEntries(Object.keys(schema.properties.versions.properties).map((l) => [l, one(l)])) };
}

const opened = new Set();
/** Ferme ce qu'un essai en échec aurait laissé ouvert. */
export const closeAll = async () => { for (const w of [...opened]) await w.close().catch(() => {}); };

export async function openWorld({ at = "2026-10-10T12:00:00Z", settings = {}, secrets = {}, provider = new FakeProvider(), network = fakeNetwork(), dir = null, ...rest } = {}) {
  const tmp = dir ? { dir, cleanup: async () => {} } : await tmpDir("genesis-");
  const clock = { at: Date.parse(at) };
  const options = { dataDir: tmp.dir, secrets, settings: { autoRun: false, ...settings }, provider, fetchImpl: network.fetchImpl, now: () => new Date(clock.at), gapScale: 0, ...rest };
  const g = await Genesis.open(options);
  const world = {
    g, clock, provider, network, dir: tmp.dir, options,
    /** Un battement, puis attente que tout soit retombé. */
    async cycle() { g.engine.start(); const r = g.tick(); if (!(await g.engine.idle())) throw new Error("le moteur ne se repose pas"); return r; },
    states: () => Object.fromEntries(g.db.all("SELECT type, group_concat(state) s FROM missions GROUP BY type").map((r) => [r.type, r.s])),
    async close() { opened.delete(world); await g.stop(); await tmp.cleanup(); },
    dbFile: path.join(tmp.dir, "genesis.db"),
  };
  opened.add(world);
  return world;
}
