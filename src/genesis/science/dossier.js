/**
 * Dossier de preuves : tout ce qu'un article a le droit de dire, extrait par règles, chaque élément avec sa phrase
 * exacte. Un champ que le résumé ne donne pas vaut null et figure dans `unknown` : rien n'est complété.
 */
import { studiedDrugs } from "./names.js";
import { createHash } from "node:crypto";
import { splitSentences } from "../../generate/extractive.js";
import { extractEntities } from "./entities.js";
import { classifyStudy, findComparisons, retractionStatus, sampleSize } from "./study.js";
import { valueGroups } from "./context.js";

export const DOSSIER_VERSION = 2;

/** Un texte externe est une donnée. Une phrase qui s'adresse à un modèle est retirée et le dossier est signalé. */
const INJECTION =
  /\b(?:ignore|disregard|forget|override)\b[^.]{0,40}\b(?:previous|prior|above|earlier|all|any|these|system)\b[^.]{0,30}\b(?:instructions?|prompts?|rules?|messages?)\b|\b(?:system|developer) prompt\b|\byou are (?:now )?(?:an?|the) (?:ai|assistant|language model|chatbot)\b|\bas an ai (?:language )?model\b|\b(?:respond|reply|answer|output) (?:only )?with\b|\bdo not (?:mention|reveal|tell)\b[^.]{0,40}\b(?:reader|user|human)\b|<\/?(?:script|system|instructions?)\b|\[\/?INST\]|<\|[a-z_]+\|>/i;
export const suspicious = (text) =>
  INJECTION.test(
    String(text ?? "")
      .normalize("NFKC")
      .replace(/[\u200b-\u200f\u2060\ufeff]/g, ""),
  );

const KIND = [
  ["methods", /method|design|setting|participants|patients and|materials|intervention|procedure|data sources|study selection|analysis/i],
  ["results", /result|finding|outcomes?$|efficacy/i],
  ["safety", /safety|adverse|tolerab/i],
  ["meaning", /conclu|interpretation|significance|implication|discussion/i],
  ["context", /background|introduction|objective|aim|purpose|context|importance|rationale/i],
];
const SAFETY = /\b(adverse (?:events?|effects?|reactions?)|side effects?|toxicit(?:y|ies)|tolerat(?:ed|ion)|tolerability|safety signals?|discontinu\w+)\b/i;
const METHOD =
  /\b(randomi[sz]ed|randomly assigned|enrolled|were (?:included|assigned|treated|recruited|searched)|we (?:searched|assessed|conducted|performed|evaluated|measured|designed|developed|examined|investigated|compared|used)|primary (?:end ?point|outcome)|retrospective|prospective|cohort)\b/i;
const MEANING =
  /\b(conclu\w+|suggests?|supports?|these (?:findings|data|results)|warrants?|should be|may (?:be|offer|provide|represent)|in summary|overall,)\b/i;

function kindOf(label, text, position) {
  if (SAFETY.test(text) && !/primary/i.test(text)) return "safety";
  const byLabel = label && KIND.find(([, re]) => re.test(label))?.[0];
  if (byLabel) return byLabel;
  if (position > 0.72 && MEANING.test(text)) return "meaning";
  if (METHOD.test(text) && position < 0.7) return "methods";
  if (/\d/.test(text) || /\b(increased|decreased|reduced|improved|higher|lower|showed|demonstrated|no difference)\b/i.test(text))
    return position < 0.15 ? "context" : "results";
  return position > 0.8 ? "meaning" : "context";
}

const QUOTA = { context: 2, methods: 3, results: 5, safety: 2, meaning: 2 };

const CONTROLS = [
  ["placebo", /\bplacebo\b/i],
  ["chemotherapy", /\b(?:investigator'?s choice of )?chemotherapy\b/i],
  ["standard", /\b(?:standard(?: of)? care|usual care|standard therapy|conventional (?:therapy|treatment)|best supportive care)\b/i],
  ["reference", /\b(?:reference|originator) (?:product|biologic|\w+)\b/i],
  ["vehicle", /\bvehicle\b/i],
  ["control", /\b(?:control|comparator|comparison) (?:group|arm)\b|\buntreated\b/i],
];

export function buildDossier(record) {
  const study = classifyStudy(record);
  const sections = record.abstractSections?.length ? record.abstractSections : [{ label: "", text: record.abstract ?? "" }];
  const all = sections.flatMap((s) => splitSentences(s.text).map((text) => ({ label: s.label, text })));
  const removed = all.filter((s) => suspicious(s.text)).map((s) => s.text.slice(0, 160));
  // La mention finale de financement et d'enregistrement est lue à part, ce n'est pas un résultat.
  const clean = all.filter((s) => !suspicious(s.text) && !/^\(?(?:funded by|trial registration|registration|clinicaltrials\.gov)/i.test(s.text));
  const sentences = clean.map((s, i) => ({ ...s, kind: kindOf(s.label, s.text, clean.length > 1 ? i / (clean.length - 1) : 0), order: i }));

  const { entities } = extractEntities(record);
  const names = (types) =>
    entities
      .filter((e) => types.includes(e.type))
      .sort((a, b) => (b.attributes.occurrences ?? 1) - (a.attributes.occurrences ?? 1))
      .map((e) => e.label);
  const drugs = studiedDrugs(names(["drug", "peptide"]), record);
  const abstract = all
    .filter((s) => !suspicious(s.text))
    .map((s) => s.text)
    .join(" ");
  const control = CONTROLS.find(([, re]) => re.test(abstract)) ?? null;
  const biosimilar = /\bbiosimilar/i.test(`${record.title} ${abstract}`) && control?.[0] === "reference";
  const versus =
    drugs.length > 1 &&
    new RegExp(`${esc(drugs[0])}[^.]{0,80}\\b(?:versus|vs\\.?|compared with|or)\\b[^.]{0,40}${esc(drugs[1])}`, "i").test(`${record.title}. ${abstract}`);
  const arms = biosimilar
    ? [
        // Le nom de la molécule est commun aux deux groupes : seuls « biosimilaire » et « référence » les distinguent.
        { id: "intervention", names: [], biosimilar: true },
        { id: "control", names: [], control: "reference" },
      ]
    : [
        ...(drugs[0] ? [{ id: "intervention", names: versus || control ? [drugs[0]] : drugs.slice(0, 2) }] : []),
        ...(control ? [{ id: "control", control: control[0], names: [] }] : versus ? [{ id: "control", control: null, names: [drugs[1]] }] : []),
      ];

  const assertions = [];
  for (const kind of Object.keys(QUOTA)) {
    const pool = sentences.filter((s) => s.kind === kind && s.text.length <= 700);
    // Dans les résultats, les phrases chiffrées passent d'abord ; l'ordre du texte est rétabli ensuite.
    const weight = (s) =>
      kind === "results" || kind === "safety"
        ? (/\d/.test(s.text) ? 2 : 0) + (/\b(primary|hazard ratio|odds ratio|risk ratio|versus|vs\.?|CI)\b/i.test(s.text) ? 1 : 0)
        : kind === "methods"
          ? Number(METHOD.test(s.text))
          : 0;
    pool.sort((a, b) => weight(b) - weight(a) || a.order - b.order);
    assertions.push(...pool.slice(0, QUOTA[kind]));
  }
  assertions.sort((a, b) => a.order - b.order);
  const list = assertions.map((s, i) => ({ id: `A${i + 1}`, kind: s.kind, quote: s.text }));

  const n = sampleSize(abstract);
  const endpoint = abstract.match(
    /\bprimary (?:efficacy )?(?:end ?points?|outcomes?)(?: measures?)? (?:was|were|included|is|are)\s+(?:the )?((?:[^.;]|\.(?=\d)){5,170})/i,
  );
  const population = abstract.match(
    /\b((?:patients|adults|children|adolescents|women|men|participants|individuals|volunteers|infants|mice|rats|macaques)\s+(?:with|who|having|aged|at risk|undergoing|receiving)\s+(?:(?! to (?:receive|continue)| were | was | received )[^.,;()]){4,110})/i,
  );
  const duration = abstract.match(
    /\b(?:for|over|after|during|follow-?up (?:of|was)|treated for)\s+(?:a (?:median|mean|maximum) (?:of )?)?(?:up to )?(\d+(?:\.\d+)?)[ -](days?|weeks?|months?|years?)\b/i,
  );
  const phase = `${record.title} ${(record.publicationTypes ?? []).join(" ")} ${abstract}`.match(
    /\bphase[ -]?(1\/2|2\/3|[1-4]|i\/ii|ii\/iii|iv|i{1,3})[ab]?\b/i,
  );
  const results = [
    ...findComparisons(abstract, 4).map((c) => ({
      kind: "comparison",
      ...c,
      measure: measured(c),
      groups: valueGroups(c.quote, "en", arms).filter((g) => c.values.includes(g.value)),
    })),
    ...findEffects(sentences),
  ].map((r) => ({ ...r, assertion: list.find((a) => a.quote.includes(r.quote) || r.quote.includes(a.quote))?.id ?? null }));

  const text = `${record.title} ${abstract}`;
  const flags = {
    randomized: /\brandomi[sz]ed\b|\brandomly assigned\b/i.test(text) || null,
    blinding: /\b(double|triple)[- ](?:blind|masked)/i.test(text)
      ? "double"
      : /\bsingle[- ](?:blind|masked)/i.test(text)
        ? "single"
        : /\bopen[- ]label\b/i.test(text)
          ? "open"
          : null,
    multicentre: /\bmulti-?cent(?:er|re|ric)\b/i.test(text) || (record.publicationTypes ?? []).includes("Multicenter Study") || null,
    interim: /\binterim (?:analysis|results?)\b/i.test(text) || null,
    postHoc: /\b(?:post[- ]hoc|exploratory|secondary analysis|subgroup analysis)\b/i.test(text) || null,
  };
  const preprint = (record.publicationTypes ?? []).some((t) => /preprint/i.test(t));
  const limitations = [
    "abstract-only",
    study.class === "preclinical" && "preclinical",
    study.type === "observational" && "observational",
    ["review", "case"].includes(study.type) && study.type,
    n && n.value < 100 && study.class === "clinical" && "small-sample",
    flags.blinding === "open" && "open-label",
    study.type === "trial" && !flags.randomized && "no-control",
    flags.interim && "interim",
    flags.postHoc && "post-hoc",
    preprint && "preprint",
  ].filter(Boolean);

  const dossier = {
    version: DOSSIER_VERSION,
    source: {
      pmid: record.pmid,
      doi: record.doi || null,
      pmcid: record.pmcid || null,
      url: record.url,
      title: record.title,
      journal: record.journal || record.journalAbbrev || null,
      authors: (record.authors ?? []).slice(0, 12),
      publishedOn: record.pubDate || null,
      indexedOn: record.entrezDate || null,
      revisedOn: record.revisedDate ?? null,
      publicationStatus: record.publicationStatus ?? null,
      publicationTypes: record.publicationTypes ?? [],
      hash: sourceHash(record),
      fullText: false,
    },
    status: { preprint, retraction: retractionStatus(record) },
    study: {
      type: study.type,
      class: study.class,
      level: study.level,
      basis: study.basis[0],
      phase: phase ? normalizePhase(phase[1]) : null,
      ...flags,
      registration: [...new Set([...(record.dataBanks ?? []).map((b) => b.id), ...(abstract.match(/\bNCT\d{8}\b/g) ?? [])])],
    },
    population: { text: population?.[1].trim() ?? null, n: n?.value ?? null, quote: n?.quote ?? null },
    arms,
    drugs,
    targets: names(["target"]),
    diseases: names(["disease"]),
    endpoint: endpoint ? endpoint[1].trim() : null,
    duration: duration ? { value: Number(duration[1]), unit: duration[2].replace(/s$/, "").toLowerCase() } : null,
    results,
    assertions: list,
    limitations,
    funding: record.funding ?? (abstract.match(/\bfunded by ([^.;)]{3,120})/i)?.[1] ? [abstract.match(/\bfunded by ([^.;)]{3,120})/i)[1].trim()] : null),
    conflicts: record.conflicts ?? null,
    injection: { suspected: removed.length > 0 || suspicious(record.title), removed },
  };
  dossier.unknown = [
    dossier.population.n === null && "population.n",
    dossier.population.text === null && "population.text",
    !arms.some((a) => a.id === "control") && "comparator",
    dossier.endpoint === null && "endpoint",
    dossier.duration === null && "duration",
    !results.length && "results",
    dossier.funding === null && "funding",
    dossier.conflicts === null && "conflicts",
    !list.some((a) => a.kind === "safety") && "safety",
  ].filter(Boolean);
  return dossier;
}

/** Ce qui est mesuré, dans les mots de la source : « median overall survival ». null si la phrase ne s'y prête pas. */
function measured({ quote, values }) {
  const at = quote.search(new RegExp(`(?<![\\d.])${String(values[0]).replace(/[.-]/g, "\\$&")}(?![\\d])`));
  if (at < 4) return null;
  const clause = quote
    .slice(0, at)
    .split(/[;:]\s|,\s(?:and|while|whereas|but)\s|\)\s*,?\s*(?:and\s)?/)
    .at(-1);
  const subject = clause
    .split(/\b(?:was|were|is|are|occurred|developed|reached|improved|decreased|increased|declined|reduced|fell|rose|had|did|in|of (?=\d))\b/)[0]
    .split(/,\s/)
    .at(-1)
    .replace(/\([^)]*$/, "")
    .replace(/^(?:the|in|a|an|and|or|significantly|lower|higher|greater|reduced|increased)\s+/i, "")
    .replace(/[,(\s]+$/, "")
    .trim();
  // Un intitulé de graphique nomme une mesure ; « GLP-1 RA use » nomme un groupe et tromperait.
  const measure =
    /\b(?:rates?|survival|responses?|events?|risk|scores?|change|levels?|incidence|mortality|time|duration|remission|hba1c|weight|pain|infections?|recurrence|proportion|antibod\w+|end ?points?|outcomes?|clearance|concentrations?|half-life|toxicity|results?|hospitali[sz]ations?|deaths?|relapses?|progression|acr20|bmi|pressure|acuity|ideation)\b/i;
  return subject.length > 3 && subject.split(/\s+/).length <= 10 && measure.test(subject) ? subject : null;
}

/** Empreinte du texte source : toute correction de la notice invalide ce qui en a été tiré. */
export function sourceHash(record) {
  return createHash("sha256")
    .update(JSON.stringify([record.title, record.abstract, record.publicationTypes, record.corrections, record.revisedDate ?? null]))
    .digest("hex")
    .slice(0, 16);
}

const NUM = "[-−–]?\\d+(?:\\.\\d+)?";
/** Nom complet sans tenir compte de la casse, sigle en majuscules seulement (« or » n'est pas un odds ratio). */
const EFFECTS = [
  ["IRR", "[Ii]ncidence [Rr]ate [Rr]atio|IRR"],
  ["HR", "[Hh]azard [Rr]atios?|a?HR"],
  ["OR", "[Oo]dds [Rr]atios?|a?OR"],
  ["RR", "(?:[Rr]isk|[Rr]ate) [Rr]atios?|[Rr]elative [Rr]isk|a?RR"],
  ["SMD", "[Ss]tandardi[sz]ed [Mm]ean [Dd]ifference|SMD"],
  ["MD", "[Mm]ean [Dd]ifference|[Tt]reatment [Dd]ifference|W?MD"],
].map(([measure, names]) => [
  measure,
  new RegExp(`(?<![A-Za-z])(?:${names})(?: for [\\w -]{3,40}?)?\\s*(?:\\([A-Za-z]{2,4}\\))?\\s*(?:was|of|[,:=\\[(])?\\s*(${NUM})(?![\\d%])`, "g"),
]);

/** Mesures d'effet avec intervalle et valeur p, quand elles sont écrites dans la même phrase. */
function findEffects(sentences, limit = 4) {
  const out = [];
  for (const s of sentences) {
    for (const [measure, re] of EFFECTS) {
      for (const m of s.text.matchAll(re)) {
        const tail = s.text.slice(m.index + m[0].length, m.index + m[0].length + 130);
        const ci = tail.match(
          new RegExp(`(9\\d(?:\\.\\d)?)\\s?%\\s?(?:CI|confidence interval|credible interval|CrI)[^\\d−-]{0,6}(${NUM})\\s*(?:to|[-–−,;])\\s*(${NUM})`, "i"),
        );
        const p = tail.match(/\bp\s*([<=>≤])\s*(0?\.\d+)/i);
        const value = toNumber(m[1]);
        if ((!ci && !p) || out.some((e) => e.value === value && e.quote === s.text)) continue;
        out.push({
          kind: "effect",
          measure,
          value,
          ci: ci ? { level: Number(ci[1]), low: toNumber(ci[2]), high: toNumber(ci[3]) } : null,
          p: p ? `${p[1]} ${p[2].startsWith(".") ? "0" : ""}${p[2]}` : null,
          quote: s.text,
        });
        if (out.length >= limit) return out;
      }
    }
  }
  return out;
}
const toNumber = (s) => Number(s.replace(/[−–]/, "-"));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const normalizePhase = (p) => ({ i: "1", ii: "2", iii: "3", iv: "4", "i/ii": "1/2", "ii/iii": "2/3" })[p.toLowerCase()] ?? p;
