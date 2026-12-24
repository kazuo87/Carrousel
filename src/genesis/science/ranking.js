/**
 * Classement scientifique explicable. Six critères notés de 0 à 1, pondérés par une stratégie versionnée.
 * Chaque note porte ses raisons, sous forme de codes traduits par l'interface.
 */
import { titleFingerprint } from "../../relevance.js";
import { classifyStudy, retractionStatus, sampleSize } from "./study.js";
import { extractEntities } from "./entities.js";

export const CRITERIA = ["relevance", "evidence", "novelty", "impact", "method", "originality"];
export const DEFAULT_WEIGHTS = { relevance: 0.25, evidence: 0.25, novelty: 0.2, impact: 0.15, method: 0.1, originality: 0.05 };
/** Seuils d'admission : note globale et pertinence thématique minimales. */
export const DEFAULT_THRESHOLDS = { total: 0.42, relevance: 0.25 };

const clamp = (n) => Math.max(0, Math.min(1, n));
const EXCLUDED_TITLE = /\b(erratum|corrigendum|retraction|retracted|correction to|comment on|author(?:'s)? reply|reply to|withdrawn)\b/i;
const STOP = new Set(
  "the and for with from that this were was are has have been which their than into after before between among using used use study studies results patients treatment effect effects analysis data clinical trial based compared group groups significant significantly may can our also all more most both other these those such who will not".split(
    " ",
  ),
);

export function tokens(text) {
  return (
    String(text ?? "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .match(/[a-z][a-z0-9-]{2,}/g)
      ?.filter((t) => !STOP.has(t)) ?? []
  );
}

const termRegex = new Map();
function termCount(text, keyword) {
  let re = termRegex.get(keyword);
  if (!re) termRegex.set(keyword, (re = new RegExp(`\\b${keyword.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "g")));
  return (text.match(re) ?? []).length;
}

// Un sujet pharmaceutique suppose un produit ou son usage : « nanoparticle » dans une céramique dentaire n'en est pas un.
const PHARMA =
  /\b(drugs?|pharmac\w+|biopharm\w+|dos(?:e|es|ing|age)|formulations?|(?:drug|gene|rna|targeted) delivery|inhibitors?|(?:ant)?agonists?|antibod(?:y|ies)|antibiotics?|antimicrobials?|antifungals?|antivirals?|vaccines?|peptides?|therapeutics?|mrna|sirna|antisense|gene therapy|car-?t|biosimilars?|biologics?|chemotherapy|immunotherapy|insulins?|placebo)\b/gi;
// Résidus dans l'environnement, élevage, cultures : un antibiotique y est nommé, mais il ne s'agit pas de soin.
const NOT_CARE =
  /\b(marine|aquatic|aquaculture|seawater|wastewater|sewage|sludge|sediments?|soils?|rivers?|groundwater|ecotox\w*|microplastics?|livestock|poultry|broilers?|chickens?|pigs?|piglets?|swine|cattle|cows?|dairy|fish|shrimps?|clams?|mussels?|crops?|rice|wheat|maize|plant (?:growth|pathogens?)|food packaging)\b/i;
/**
 * Part de la pertinence conservée. Le carrousel parle de produits de santé : un essai de chirurgie bien conduit y a
 * moins sa place qu'un essai de médicament.
 */
function pharmaceutical(record) {
  if (NOT_CARE.test(record.title)) return { share: 0.35, code: "not-care" };
  const found = extractEntities(record).entities;
  if (found.some((e) => ["drug", "peptide"].includes(e.type))) return { share: 1 };
  if ((record.title.match(PHARMA) ?? []).length || found.some((e) => e.type === "target")) return { share: 0.9 };
  return { share: (record.abstract.match(PHARMA) ?? []).length >= 3 ? 0.4 : 0.2, code: "no-substance" };
}

/**
 * La famille d'un médicament se lit dans son nom international : « risankizumab » est un anticorps même si le titre ne
 * le dit pas. Sans cela, un essai de phase 3 d'un biologique passait pour hors sujet.
 */
const FAMILY = {
  // La science galénique se reconnaît à la forme et au mode de libération, rarement aux mots « drug delivery ».
  pharmaceutique:
    /\b(?:hydrogels?|liquid crystals?|long-acting|(?:sustained|controlled|extended|modified)[- ]release|(?:drug|targeted|transdermal|intranasal|ocular) delivery|nanocarriers?|nanoparticles?|liposom\w+|micelles?|tablets?|injectables?|microspheres?|microneedles?|depots?|transdermal|in[- ]situ gels?|prodrugs?|excipients?|bioequivalence|pharmacokinetics?)\b/gi,
  biologiques:
    /\b[a-z]{3,}(?:mab|cept|kinra)\b|\b(?:anti-)?(?:tnf|il-?\d+\w*|interleukin-?\d*|integrin|pd-?l?1|cd\d+|b-cell|t-cell|her2|vegf|egfr|fcrn|bcma)[- ](?:antagonists?|inhibitors?|blockers?|targeted|directed|blockade)\b|\bbispecifics?\b/gi,
  peptides: /\b[a-z]{3,}(?:tide|relin|pressin|glucagon)\b|\bglp-1(?: receptor)?\b/gi,
  "therapie-genique-arn": /\b[a-z]{3,}(?:siran|rsen|parvovec|leucel|temcel)\b/gi,
  antimicrobiens:
    /\b[a-z]{3,}(?:cillin|mycin|micin|floxacin|cycline|penem|vancin|bactam|bactam-\w+|conazole|fungin|navir|tegravir|buvir|ciclovir)\b|\bcef[a-z]{4,}\b/gi,
};
/** Suffixe à quatre lettres d'un biosimilaire (« adalimumab-adaz ») : retenu seulement si le résumé parle de biosimilaire. */
const BIOSIMILAR_NAME = /\b[a-z]{2,}(?:mab|cept|stim|ada|bev|tra|rit|inf|glargine|aspart)?-[a-z]{4}\b(?! \w+ing\b)/gi;
function family(topic, title, abstract, original) {
  const re = FAMILY[topic.id];
  // Molécule encore sans nom, désignée par son code (« ALG-055009 ») : c'est par définition de la recherche pharmaceutique.
  const coded = ["pharmaceutique", "nouveaux-medicaments"].includes(topic.id)
    ? (original.match(/\b[A-Z]{2,5}-?\d{4,7}\b/g) ?? []).filter((x) => !/^(?:NCT|PMID|ISRCTN|COVID|SARS)/.test(x))
    : [];
  if (topic.id === "biosimilaires" && /\bbiosimilar/i.test(abstract))
    return {
      title: title.match(BIOSIMILAR_NAME)?.filter((x) => /(?:mab|cept|stim|^ada|^bev|^tra|^rit|^inf|glargine|aspart)-/i.test(x)) ?? [],
      count: abstract.match(/\bbiosimilar/gi).length,
    };
  const found = re ? [...new Set(title.match(re) ?? [])] : [];
  const count = re ? (abstract.match(re) ?? []).length : 0;
  // Une forme galénique ne prouve pas qu'il s'agit d'un médicament : « nanoparticle » existe aussi en céramique dentaire.
  return {
    title: [...found, ...coded],
    count: count + (coded.length ? 3 : 0),
    names: topic.id === "pharmaceutique" ? coded.length > 0 : found.length + coded.length > 0,
  };
}

function relevance(record, topic, study) {
  const reasons = [];
  const title = record.title.toLowerCase();
  const abstract = record.abstract.toLowerCase();
  const index = [...(record.meshTerms ?? []), ...(record.keywords ?? []), ...(record.chemicals ?? []).map((c) => c.name)].join(" | ").toLowerCase();
  const inTitle = topic.keywords.filter((k) => termCount(title, k));
  const inIndex = topic.keywords.filter((k) => termCount(index, k));
  const inAbstract = topic.keywords.filter((k) => termCount(abstract, k));
  const kin = family(topic, title, abstract, record.title);
  for (const name of kin.title) if (!inTitle.includes(name)) inTitle.push(name);
  // Un essai randomisé d'un produit de santé appartient au sujet « essais cliniques », que le mot figure ou non au titre.
  if (topic.id === "essais-cliniques" && study?.type === "rct") inTitle.push("randomised");
  if (inTitle.length) reasons.push({ code: "keywords-title", terms: inTitle.slice(0, 4) });
  if (inIndex.length) reasons.push({ code: "keywords-index", terms: inIndex.slice(0, 4) });
  if (!inTitle.length && !inIndex.length && inAbstract.length) reasons.push({ code: "keywords-abstract", terms: inAbstract.slice(0, 4) });
  // Densité : un terme isolé dans un long résumé ne fait pas un article sur le sujet.
  const occurrences = topic.keywords.reduce((n, k) => n + Math.min(termCount(abstract, k), 3), 0) + Math.min(kin.count, 4);
  const substance = pharmaceutical(record);
  // Un nom de famille médicamenteuse au titre établit à lui seul qu'il s'agit d'un produit de santé.
  const { share, code } = (kin.names ?? kin.title.length) && substance.code !== "not-care" ? { share: 1 } : substance;
  if (code) reasons.push({ code });
  return {
    score: clamp(share * (0.4 * Math.min(1, inTitle.length / 2) + 0.3 * Math.min(1, inIndex.length / 2) + 0.3 * Math.min(1, occurrences / 6))),
    reasons,
  };
}

function evidence(study) {
  // Échelle propre à chaque classe : une bonne étude préclinique reste publiable, sous son vrai nom.
  const score =
    { clinical: [0, 0.3, 0.55, 0.75, 0.95], preclinical: [0, 0.35, 0.55], synthesis: [0, 0, 0.45, 0.6, 0.8, 1], other: [0, 0.25] }[study.class][study.level] ??
    0.25;
  return { score, reasons: [{ code: "study-type", type: study.type, basis: study.basis[0] }] };
}

function novelty(record, context) {
  const reasons = [];
  let score = 0.35;
  const days = record.entrezDate
    ? (context.now - Date.parse(record.entrezDate.length === 10 ? record.entrezDate : `${record.entrezDate}-01`.slice(0, 10))) / 86_400_000
    : null;
  if (days !== null && Number.isFinite(days)) {
    score += 0.35 * clamp(1 - days / 90);
    if (days <= 14) reasons.push({ code: "recent", days: Math.max(0, Math.round(days)) });
  }
  const text = `${record.title} ${record.abstract}`;
  if (/\b(first-in-class|first-in-human|first (?:report|demonstration|evidence)|novel|newly (?:approved|identified)|unprecedented)\b/i.test(text)) {
    score += 0.15;
    reasons.push({ code: "novel-claim" });
  }
  if (/\b(first-in-class|first-in-human)\b/i.test(record.title)) score += 0.15;
  const similar = context.similarity(record);
  if (similar.score >= 0.35) {
    score -= 0.6 * similar.score;
    reasons.push({ code: "similar-archive", id: similar.id, percent: Math.round(similar.score * 100) });
  }
  return { score: clamp(score), reasons };
}

function impact(record, study) {
  const reasons = [];
  const text = `${record.title} ${record.abstract}`;
  let score = { clinical: 0.3, synthesis: 0.35, preclinical: 0.12, other: 0.05 }[study.class];
  const add = (points, code) => {
    score += points;
    reasons.push({ code });
  };
  if (/\b(phase\s*(?:3|iii|4|iv))\b/i.test(text) || (record.publicationTypes ?? []).some((t) => /phase (iii|iv)/i.test(t))) add(0.25, "late-phase");
  if (/\b(overall survival|mortality|death|hospitali[sz]ation|cardiovascular events|remission|cure rate|relapse)\b/i.test(text)) add(0.2, "hard-endpoint");
  if (/\b(approv(?:al|ed)|marketing authori[sz]ation|guideline|standard of care)\b/i.test(text)) add(0.1, "regulatory");
  if (/\b(cancer|carcinoma|diabetes|obesity|heart failure|alzheimer|tuberculosis|malaria|hiv|sepsis|resistan(?:ce|t)|rare disease|orphan)\b/i.test(text))
    add(0.15, "disease-burden");
  return { score: clamp(score), reasons };
}

function method(record, study) {
  const reasons = [];
  const text = `${record.title} ${record.abstract}`;
  let score = 0.15;
  const add = (points, code, extra = {}) => {
    score += points;
    reasons.push({ code, ...extra });
  };
  const n = sampleSize(record.abstract);
  if (n) {
    const s = Math.min(1, Math.log10(Math.max(n.value, 10)) / 3.5);
    score += 0.25 * s;
    if (n.value >= 100) reasons.push({ code: "sample", n: n.value });
  }
  if (/\brandomi[sz]ed|randomly assigned\b/i.test(text)) add(0.15, "randomised");
  if (/\bdouble-blind|double-masked\b/i.test(text)) add(0.12, "blinded");
  if (/\bmulticent(?:er|re)\b/i.test(text) || (record.publicationTypes ?? []).includes("Multicenter Study")) add(0.08, "multicentre");
  if (/\b(?:95|90|99)\s?%\s?(?:CI|confidence)|\bp\s?[<=]\s?0?\.\d/i.test(text)) add(0.12, "statistics");
  if ((record.dataBanks ?? []).some((b) => /^NCT/.test(b.id)) || /\b(NCT\d{8}|PROSPERO|ISRCTN|EudraCT)\b/.test(text)) add(0.1, "registered");
  if ((record.abstractSections ?? []).filter((s) => s.label).length >= 3) add(0.05, "structured");
  if (study.class === "preclinical" && /\b(dose-dependent|control group|vehicle|replicate|in vivo and in vitro)\b/i.test(text)) add(0.15, "controls");
  return { score: clamp(score), reasons };
}

function originality(record, context) {
  const { entities } = extractEntities(record);
  const known = context.knownEntities ?? new Set();
  const named = entities.filter((e) => ["drug", "peptide", "target", "disease"].includes(e.type));
  const fresh = named.filter((e) => !known.has(e.id));
  const reasons = fresh.length && known.size ? [{ code: "new-entities", terms: fresh.slice(0, 3).map((e) => e.label) }] : [];
  return { score: named.length ? clamp(0.25 + 0.75 * (fresh.length / named.length)) : 0.2, reasons };
}

/** Comparaison à l'archive : similarité cosinus sur les termes, pondérés par leur rareté dès qu'il y a assez de textes. */
export function buildSimilarity(archive, { rarity = true } = {}) {
  const docs = archive.map((a) => ({ id: a.id, source: a, tf: count(tokens(`${a.title} ${a.title} ${a.abstract ?? ""}`)) }));
  const df = new Map();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const idf = (t) => (rarity && docs.length >= 8 ? Math.log((docs.length + 1) / ((df.get(t) ?? 0) + 0.5)) : 1);
  const vector = (tf) => {
    let norm = 0;
    const v = new Map();
    for (const [t, c] of tf) {
      const w = (1 + Math.log(c)) * idf(t);
      v.set(t, w);
      norm += w * w;
    }
    return { v, norm: Math.sqrt(norm) || 1 };
  };
  const vectors = docs.map((d) => ({ id: d.id, source: d.source, ...vector(d.tf) }));
  return (record) => {
    if (!vectors.length) return { score: 0, id: null };
    const q = vector(count(tokens(`${record.title} ${record.title} ${record.abstract}`)));
    let best = { score: 0, id: null, source: null };
    for (const d of vectors) {
      if (d.id === `pmid-${record.pmid}`) continue;
      let dot = 0;
      for (const [t, w] of q.v) {
        const o = d.v.get(t);
        if (o) dot += w * o;
      }
      const score = dot / (q.norm * d.norm);
      if (score > best.score) best = { score, id: d.id, source: d.source };
    }
    return best;
  };
}

function count(list) {
  const m = new Map();
  for (const t of list) m.set(t, (m.get(t) ?? 0) + 1);
  return m;
}

/**
 * Note une notice pour un sujet.
 * @returns {{total: number, accepted: boolean, exclusion: string|null, study: object, criteria: Record<string, {score: number, weight: number, reasons: object[]}>}}
 */
export function rankRecord(
  record,
  topic,
  { weights = DEFAULT_WEIGHTS, thresholds = DEFAULT_THRESHOLDS, now = Date.now(), similarity = () => ({ score: 0, id: null }), knownEntities = new Set() } = {},
) {
  const study = classifyStudy(record);
  const retraction = retractionStatus(record);
  let exclusion = null;
  if (retraction === "retracted") exclusion = "retracted";
  else if (EXCLUDED_TITLE.test(record.title)) exclusion = "erratum";
  else if (study.type === "protocol") exclusion = "protocol";
  else if (
    (record.publicationTypes ?? []).some((t) =>
      /^(conference proceedings|congress|editorial|letter|comment|news|interview|biography|published erratum|retraction notice)$/i.test(t),
    )
  )
    exclusion = "not-a-study";
  else if (!record.abstract || record.abstract.length < 400) exclusion = "no-abstract";
  else if (record.language && record.language !== "eng") exclusion = "language";
  if (exclusion) return { total: 0, accepted: false, permanent: true, exclusion, study, criteria: {} };

  const context = { now, similarity, knownEntities };
  const parts = {
    relevance: relevance(record, topic, study),
    evidence: evidence(study),
    novelty: novelty(record, context),
    impact: impact(record, study),
    method: method(record, study),
    originality: originality(record, context),
  };
  const sum = CRITERIA.reduce((n, c) => n + (weights[c] ?? 0), 0) || 1;
  const criteria = Object.fromEntries(
    CRITERIA.map((c) => [c, { score: round(parts[c].score), weight: round((weights[c] ?? 0) / sum), reasons: parts[c].reasons }]),
  );
  const total = round(CRITERIA.reduce((n, c) => n + parts[c].score * (weights[c] ?? 0), 0) / sum);
  if (parts.relevance.score < thresholds.relevance) exclusion = "off-topic";
  else if (total < thresholds.total) exclusion = "below-threshold";
  if (!exclusion && isSameStudy(record, context.similarity(record))) exclusion = "duplicate";
  return { total, accepted: !exclusion, permanent: false, exclusion, study, criteria };
}

const round = (n) => Math.round(n * 1000) / 1000;

/**
 * Deux textes presque identiques racontent la même étude, sauf s'ils portent sur d'autres molécules ou un autre
 * effectif : les essais jumeaux d'un même programme partagent leur rédaction, pas leurs résultats.
 */
export function isSameStudy(record, near) {
  if (near.score < 0.8 || !near.source) return false;
  const drugs = (r) =>
    new Set(
      extractEntities({ title: r.title, abstract: r.abstract ?? "" })
        .entities.filter((e) => ["drug", "peptide"].includes(e.type))
        .map((e) => e.id),
    );
  const a = drugs(record);
  const b = drugs(near.source);
  if (a.size && b.size && ![...a].some((x) => b.has(x))) return false;
  const na = sampleSize(record.abstract)?.value;
  const nb = sampleSize(near.source.abstract ?? "")?.value;
  return !(na && nb && na !== nb);
}

/** Classe des notices, une seule fois par titre. Dans un même lot, seule la mieux notée d'une même étude est admise. */
export function rankAll(records, topic, options = {}) {
  const titles = new Set();
  const order = (a, b) => Number(b.accepted) - Number(a.accepted) || b.total - a.total || (b.record.entrezDate ?? "").localeCompare(a.record.entrezDate ?? "");
  const ranked = records
    .filter((r) => {
      const k = titleFingerprint(r.title);
      if (titles.has(k)) return false;
      titles.add(k);
      return true;
    })
    .map((record) => ({ record, ...rankRecord(record, topic, options) }))
    .sort(order);
  const kept = [];
  for (const r of ranked) {
    if (!r.accepted) break;
    const near = buildSimilarity(
      kept.map((k) => ({ id: `pmid-${k.pmid}`, title: k.title, abstract: k.abstract })),
      { rarity: false },
    )(r.record);
    if (!isSameStudy(r.record, near)) {
      kept.push(r.record);
      continue;
    }
    Object.assign(r, { accepted: false, exclusion: "duplicate" });
    r.criteria.novelty.reasons.push({ code: "same-study", id: near.id, percent: Math.round(near.score * 100) });
  }
  return ranked.sort(order);
}
