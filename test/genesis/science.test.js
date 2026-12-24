import { test } from "node:test";
import assert from "node:assert/strict";
import { extractNumbers, NumberIndex, normalizeText } from "../../src/genesis/science/numbers.js";
import { classifyStudy, findComparisons, retractionStatus, sampleSize } from "../../src/genesis/science/study.js";
import { extractEntities, drugKey } from "../../src/genesis/science/entities.js";
import { verifyArticle, verifyClaims } from "../../src/genesis/science/evidence.js";
import { rankAll, rankRecord, buildSimilarity } from "../../src/genesis/science/ranking.js";
import { TOPICS } from "../../src/topics.js";
import { recordByPmid, records, NOW } from "../helpers.js";

const topic = (id) => TOPICS.find((t) => t.id === id);
const nums = (t, l) => extractNumbers(t, l).map((n) => [n.value, n.unit]);

test("nombres : français, anglais, arabe, exposants, intervalles", () => {
  assert.deepEqual(nums("84,1 % et 83,6 % de 1 526 patients sur 52 semaines", "fr"), [
    [84.1, "%"],
    [83.6, "%"],
    [1526, null],
    [52, "week"],
  ]);
  assert.deepEqual(nums("84.1% and 83.6% of 1,526 patients over 52 weeks", "en"), [
    [84.1, "%"],
    [83.6, "%"],
    [1526, null],
    [52, "week"],
  ]);
  assert.deepEqual(nums("٨٤٫١٪ من 1,526 مريضًا خلال ٥٢ أسبوعًا", "ar"), [
    [84.1, "%"],
    [1526, null],
    [52, "week"],
  ]);
  assert.deepEqual(
    nums("10⁶ CFU/mL", "en").map((n) => n[0]),
    [1_000_000],
  );
  assert.ok(Math.abs(nums("IC50 = 3 × 10⁻⁹ M", "en")[0][0] - 3e-9) < 1e-20);
  assert.deepEqual(nums("5–10 mg", "en"), [
    [5, "mg"],
    [10, "mg"],
  ]);
  assert.equal(normalizeText("٣٫٥"), "3.5");
});

test("nombres : les noms de molécules et d'échelles ne sont pas des mesures", () => {
  assert.deepEqual(nums("GLP-1, DAS28-CRP, HbA1c, IL-6, SP-114, NCT01234567", "en"), []);
});

test("index de nombres : exact, arrondi, unité fausse, absent", () => {
  const ix = new NumberIndex(["84.1% of 1,526 patients in two groups over 52 weeks, 10⁶ CFU"]);
  assert.equal(ix.lookup({ value: 84.1, decimals: 1, unit: "%" }), "exact");
  assert.equal(ix.lookup({ value: 84, decimals: 0, unit: "%" }), "rounded");
  assert.equal(ix.lookup({ value: 52, decimals: 0, unit: "month" }), "unit");
  assert.equal(ix.lookup({ value: 2, decimals: 0, unit: null }), "exact");
  assert.equal(ix.lookup({ value: 106, decimals: 0, unit: null }), "absent");
});

test("type d'étude, rétractation, échantillon", () => {
  assert.equal(classifyStudy(recordByPmid("40000001")).type, "rct");
  assert.equal(classifyStudy(recordByPmid("40000002")).class, "preclinical");
  assert.equal(retractionStatus({ corrections: [{ type: "RetractionIn" }] }), "retracted");
  assert.equal(retractionStatus({ publicationTypes: ["Retracted Publication"] }), "retracted");
  assert.equal(retractionStatus({ corrections: [{ type: "ExpressionOfConcernIn" }] }), "concern");
  assert.equal(retractionStatus({ corrections: [{ type: "CommentIn" }] }), "none");
  assert.equal(sampleSize(recordByPmid("40000001").abstract).value, 526);
  assert.equal(sampleSize(recordByPmid("40000004").abstract).value, 612);
});

test("comparaisons : citées mot pour mot, jamais entre unités différentes", () => {
  const abstract = recordByPmid("40000004").abstract;
  const found = findComparisons(abstract);
  assert.deepEqual(
    found.map((c) => c.values),
    [
      [11.8, 7.9],
      [32, 9],
    ],
  );
  for (const c of found) assert.ok(abstract.includes(c.quote));
  assert.deepEqual(findComparisons(recordByPmid("40000002").abstract), []);
});

test("entités : indexation vérifiée, dénomination seule proposée", () => {
  const { entities, relations } = extractEntities({
    ...recordByPmid("40000001"),
    meshHeadings: [
      { name: "Adalimumab", id: "D1", qualifiers: ["therapeutic use"] },
      { name: "Arthritis, Rheumatoid", id: "D2", qualifiers: ["drug therapy"] },
      { name: "Humans", id: "D3", qualifiers: [] },
    ],
  });
  const get = (id) => entities.find((e) => e.id === id);
  assert.equal(get("drug:adalimumab").status, "verified");
  assert.equal(get("disease:arthritis-rheumatoid").status, "verified");
  assert.equal(get("drug:humans"), undefined);
  assert.equal(relations.find((r) => r.type === "studied-in").status, "proposed", "une cooccurrence n'est pas une efficacité démontrée");
  assert.ok(relations.every((r) => r.source && r.status));
  assert.equal(extractEntities(recordByPmid("40000004")).entities.find((e) => e.id === "drug:zoldonrasib").status, "proposed");
  assert.equal(drugKey("sémaglutide"), drugKey("semaglutide"));
  assert.equal(drugKey("metformine"), drugKey("Metformin"));
});

const record = recordByPmid("40000001");
const claims = [
  {
    kind: "result",
    statement: "ACR20 response was maintained in 84.1% and 83.6% of patients.",
    quote: "ACR20 response at week 52 was maintained in 84.1% and 83.6% of patients, respectively.",
  },
];
const version = (o = {}) => ({ title: "Adalimumab", dek: "", summary: "", sections: [], keyPoints: [], ...o });
const verify = (content, extra = {}) => verifyArticle({ record, study: classifyStudy(record), claims: verifyClaims(claims, record), content, ...extra });
const codes = (r) => r.issues.map((i) => i.code);

test("preuves : une affirmation fidèle est soutenue, une citation inventée ou un chiffre modifié non", () => {
  assert.equal(verifyClaims(claims, record)[0].support, "supported");
  assert.equal(verifyClaims([{ ...claims[0], quote: "ACR20 response improved in all patients." }], record)[0].support, "unsupported");
  assert.equal(verifyClaims([{ ...claims[0], statement: "ACR20 response was maintained in 94.1% of patients." }], record)[0].support, "contradicted");
});

test("preuves : article fidèle dans trois langues", () => {
  const r = verify(
    {
      fr: version({ summary: "Chez 526 adultes, la réponse ACR20 à 52 semaines était de 84,1 % contre 83,6 % avec l'adalimumab." }),
      en: version({ summary: "In 526 adults, ACR20 response at 52 weeks was 84.1% versus 83.6% with adalimumab." }),
      ar: version({ summary: "لدى 526 بالغًا، بلغت استجابة ACR20 بعد 52 أسبوعًا 84.1% مقابل 83.6% مع adalimumab." }),
    },
    { drugs: ["Adalimumab"] },
  );
  assert.equal(r.verdict, "verified", JSON.stringify(r.issues));
});

test("preuves : chiffre inventé, unité fausse, identifiant inventé, médicament oublié", () => {
  assert.deepEqual(
    [
      verify({ fr: version({ summary: "Réponse chez 91 % des patients." }) }).verdict,
      codes(verify({ fr: version({ summary: "Réponse chez 91 % des patients." }) })),
    ],
    ["blocked", ["number-absent"]],
  );
  assert.deepEqual(codes(verify({ en: version({ summary: "over 52 months" }) })), ["unit-mismatch"]);
  assert.deepEqual(codes(verify({ en: version({ summary: "Trial NCT99999999" }) })), ["identifier-absent"]);
  assert.deepEqual(codes(verify({ fr: version({ title: "Étude" }) }, { drugs: ["Adalimumab"] })), ["drug-missing"]);
});

test("preuves : étude animale non signalée, résultat nul masqué, rétractation", () => {
  const mice = recordByPmid("40000002");
  const base = { record: mice, study: classifyStudy(mice), claims: [] };
  assert.equal(verifyArticle({ ...base, content: { fr: version({ summary: "Un peptide améliore la glycémie des patients." }) } }).verdict, "blocked");
  assert.equal(verifyArticle({ ...base, content: { fr: version({ summary: "Chez la souris, un peptide améliore la glycémie." }) } }).verdict, "verified");
  const nul = { ...record, abstract: `${record.abstract} The drug did not improve survival.` };
  assert.ok(
    codes(verifyArticle({ record: nul, study: null, claims: [], content: { fr: version({ summary: "Le traitement améliore la survie." }) } })).includes(
      "null-result-hidden",
    ),
  );
  assert.equal(verify({ fr: version() }, { retraction: "retracted" }).verdict, "blocked");
});

test("preuves : les langues qui ne disent pas la même chose sont signalées", () => {
  const r = verify({ fr: version({ summary: "526 adultes, 52 semaines, 84,1 %, 83,6 %, 61,2 %, 60,5 %" }), en: version({ summary: "526 adults" }) });
  assert.ok(r.issues.some((i) => i.code === "language-gap" && i.lang === "en" && i.severity === "major"));
});

test("classement : raisons par critère, hors sujet et erratum écartés", () => {
  const ranked = rankAll(records(), topic("biosimilaires"), { now: NOW });
  assert.equal(ranked[0].record.pmid, "40000001");
  assert.ok(ranked[0].accepted && ranked[0].total > 0.6, `note ${ranked[0].total}`);
  for (const c of Object.values(ranked[0].criteria)) assert.ok(c.score >= 0 && c.score <= 1 && Array.isArray(c.reasons));
  assert.equal(ranked.find((r) => r.record.pmid === "40000003").exclusion, "erratum");
  assert.equal(ranked.find((r) => r.record.pmid === "40000002").exclusion, "off-topic");
});

test("classement : une étude préclinique pertinente reste admissible", () => {
  const r = rankRecord(recordByPmid("40000002"), topic("peptides"), { now: NOW });
  assert.ok(r.accepted, JSON.stringify(r));
  assert.equal(r.study.class, "preclinical");
});

test("classement : un quasi-doublon de l'archive est refusé", () => {
  const known = recordByPmid("40000001");
  const similarity = buildSimilarity([
    { id: "pmid-1", title: known.title, abstract: known.abstract },
    ...records()
      .slice(1)
      .map((r) => ({ id: `pmid-${r.pmid}`, title: r.title, abstract: r.abstract })),
  ]);
  const r = rankRecord({ ...known, pmid: "9" }, topic("biosimilaires"), { now: NOW, similarity });
  assert.equal(r.exclusion, "duplicate");
});

test("comparaison entre deux groupes nommés : reconnue, et pas quand le second groupe manque", async () => {
  const { findComparisons } = await import("../../src/genesis/science/study.js");
  const text =
    "The primary endpoint occurred in 14.2% of patients in the finerenone group and 19.8% in the placebo group (hazard ratio 0.70; 95% CI, 0.57 to 0.86).";
  const [c] = findComparisons(text);
  assert.deepEqual([c.values, c.unit], [[14.2, 19.8], "%"]);
  assert.equal(c.quote, text);
  assert.deepEqual(findComparisons("Fever occurred in 12% of the treated group and 30% of samples were frozen."), []);
  assert.deepEqual(findComparisons("In the group, 12% improved and 4 weeks later the placebo group stopped."), []);
});

test("cas relevés sur de vraies notices : protocole, actes de congrès, hors pharmacie, termes génériques", async () => {
  const { rankRecord } = await import("../../src/genesis/science/ranking.js");
  const { extractEntities } = await import("../../src/genesis/science/entities.js");
  const { classifyStudy } = await import("../../src/genesis/science/study.js");
  const { TOPICS } = await import("../../src/topics.js");
  const base = {
    pmid: "1",
    language: "eng",
    entrezDate: "2026-12-20",
    publicationTypes: ["Journal Article"],
    meshTerms: [],
    meshHeadings: [],
    chemicals: [],
    dataBanks: [],
    keywords: [],
    abstractSections: [],
  };
  const filler = " The groups were compared with standard statistics and the measurements were repeated under the same conditions.".repeat(5);
  const protocol = {
    ...base,
    title: "Concurrent chemoradiotherapy in breast cancer (CONCERT): Study Protocol for a Phase III Trial",
    publicationTypes: ["Clinical Trial Protocol"],
    abstract: `We will randomize 1000 patients.${filler}`,
  };
  assert.equal(classifyStudy(protocol).type, "protocol");
  const now = Date.parse("2026-12-23");
  const topic = (id) => TOPICS.find((t) => t.id === id);
  assert.equal(rankRecord(protocol, topic("nouveaux-medicaments"), { now }).exclusion, "protocol");
  assert.equal(
    rankRecord(
      {
        ...base,
        title: "Proceedings of the 2025 Viral Clearance Symposium",
        publicationTypes: ["Conference Proceedings"],
        abstract: `Cell and gene therapy.${filler}`,
      },
      topic("therapie-genique-arn"),
      { now },
    ).exclusion,
    "not-a-study",
  );
  const ceramic = rankRecord(
    {
      ...base,
      title: "Effects of nanoparticle reinforcement on dental ceramics",
      abstract: `Nanoparticle fillers and nanoparticle content changed hardness.${filler}`,
    },
    topic("pharmaceutique"),
    { now },
  );
  assert.ok(ceramic.criteria.relevance.reasons.some((r) => r.code === "no-substance"));
  const rct = { ...base, publicationTypes: ["Randomized Controlled Trial"] };
  const device = rankRecord(
    {
      ...rct,
      title: "Jailed balloon versus jailed wire during coronary intervention: a randomized trial",
      abstract: `Patients were randomized to a stent technique.${filler}`,
    },
    topic("essais-cliniques"),
    { now },
  );
  const drug = rankRecord(
    { ...rct, title: "Neticonazole cream in tinea pedis: a randomized trial", abstract: `Patients were randomized to neticonazole.${filler}` },
    topic("essais-cliniques"),
    { now },
  );
  assert.ok(drug.total > device.total + 0.08, `${drug.total} contre ${device.total}`);
  assert.ok(
    rankRecord(
      { ...base, title: "Ofloxacin residues alter resistance genes in clams", abstract: `Antibiotic resistance genes and ofloxacin.${filler}` },
      topic("antimicrobiens"),
      { now },
    ).criteria.relevance.reasons.some((r) => r.code === "not-care"),
  );
  const generic = extractEntities({
    ...base,
    title: "T",
    abstract: "A",
    meshHeadings: ["Pharmaceutical Preparations", "Antineoplastic Combined Chemotherapy Protocols"].map((name) => ({
      name,
      id: "D1",
      major: false,
      qualifiers: ["therapeutic use"],
    })),
  });
  assert.deepEqual(
    generic.entities.map((e) => e.type),
    ["publication"],
  );
  for (const text of ["treated with GLP-1 RAs", "a GLP-1 receptor agonist", "GLP-1RAs", "glucagon-like peptide-1 receptor agonists"])
    assert.ok(
      extractEntities({ ...base, title: "T", abstract: text }).entities.some((e) => e.label === "GLP-1R"),
      text,
    );
});

test("dénominations communes : segments de l'OMS reconnus, mots courants laissés de côté", async () => {
  const { extractEntities } = await import("../../src/genesis/science/entities.js");
  const names = (text) =>
    extractEntities({ pmid: "1", title: text, abstract: "", pubDate: "" })
      .entities.filter((e) => ["drug", "peptide"].includes(e.type))
      .map((e) => e.label);
  for (const n of [
    "Cefiderocol",
    "Finerenone",
    "Linezolid",
    "Vancomycin",
    "Oxaliplatin",
    "Paclitaxel",
    "Gemcitabine",
    "Tisagenlecleucel",
    "Valoctocogene roxaparvovec",
    "Elasomeran",
    "Tofersen",
    "Bupivacaine",
    "Metoprolol",
    "Dapagliflozin",
  ])
    assert.equal(names(`${n} in adults`).length, 1, n);
  for (const w of ["cholesterol", "in April 2026", "carbapenem", "Stuttgart", "alpha-glucosidase", "concept", "peptide", "platelets"])
    assert.deepEqual(names(`Study of ${w} levels`), [], w);
});

test("famille du médicament : un biologique est reconnu par son nom, un mot ordinaire ne l'est pas", () => {
  const base = {
    pmid: "1",
    journal: "J",
    journalAbbrev: "J",
    doi: "",
    language: "eng",
    entrezDate: "2026-10-01",
    pubDate: "2026-10-01",
    publicationTypes: ["Randomized Controlled Trial"],
    meshTerms: [],
    keywords: [],
    corrections: [],
    authors: [],
    dataBanks: [],
    chemicals: [],
  };
  const body =
    "In this randomized trial, 300 patients received the study drug or placebo for 52 weeks. The primary endpoint was clinical remission. Remission occurred in 45.0% of patients versus 20.0% with placebo (P<0.001). Adverse events were similar between groups. ".repeat(
      2,
    );
  const rel = (title, topic) => {
    // Comme dans une vraie notice, le résumé renomme le produit étudié.
    const name = title.split(/ (?:in|for|and) /)[0];
    const abstract = `${name} was evaluated. ${body} Results favoured ${name}.`;
    return rankAll(
      [{ ...base, title, abstract, abstractSections: [{ label: "", text: abstract }] }],
      TOPICS.find((t) => t.id === topic),
      { now: Date.parse("2026-10-02") },
    )[0].criteria.relevance.score;
  };
  for (const [title, topic] of [
    ["Risankizumab in children with psoriasis", "biologiques"],
    ["TNF antagonists for ulcerative colitis", "biologiques"],
    ["Tirzepatide in adolescents with obesity", "peptides"],
    ["Inclisiran in familial hypercholesterolaemia", "therapie-genique-arn"],
    ["Sulbactam-durlobactam for resistant infections", "antimicrobiens"],
  ])
    assert.ok(rel(title, topic) >= 0.25, `${title} : ${rel(title, topic)}`);
  for (const [title, topic] of [
    ["Yoga for chronic back pain in adults", "biologiques"],
    ["Peptide-free diet and school performance", "therapie-genique-arn"],
  ])
    assert.ok(rel(title, topic) < 0.25, `${title} : ${rel(title, topic)}`);
});

test("effectif écrit en lettres, sous-groupe écarté", () => {
  assert.equal(
    sampleSize("Fifty-nine adults with AUD received a single dose. During the preceding phase, 29 of these participants had received psilocybin.").value,
    59,
  );
  assert.equal(sampleSize("In the prior phase, 29 of these participants received placebo. We enrolled 412 patients.").value, 412);
  assert.equal(sampleSize("Five hundred twenty-six adults were randomized.").value, 526);
});

test("type d'étude : jamais inventé ; l'analyse secondaire d'un essai randomisé reste un essai randomisé", async () => {
  const { classifyStudy } = await import("../../src/genesis/science/study.js");
  const select = classifyStudy({
    title: "Impact of Semaglutide on Cardiovascular Risk - Investigation of the Japanese Population in the SELECT Trial",
    abstract:
      "This exploratory subgroup analysis included 357 participants. Participants were randomly allocated to once-weekly semaglutide 2.4 mg or placebo.",
  });
  assert.equal(select.type, "rct");
  const vague = classifyStudy({ title: "Drug X in kidney disease", abstract: "We measured outcomes in 80 patients." });
  assert.deepEqual([vague.type, vague.class, vague.level], ["other", "clinical", 2]);
});
