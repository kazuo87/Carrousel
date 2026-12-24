/**
 * Type d'étude et niveau de preuve, déduits des types de publication, des termes MeSH et du texte.
 * L'échelle distingue recherche clinique et préclinique : une étude animale n'est pas « mauvaise », elle répond à
 * une autre question. Le classement en tient compte.
 */
import { wordsToDigits } from "./numbers.js";

export const STUDY_TYPES = {
  meta: { class: "synthesis", level: 5 },
  systematic: { class: "synthesis", level: 5 },
  rct: { class: "clinical", level: 4 },
  trial: { class: "clinical", level: 3 },
  regulatory: { class: "clinical", level: 3 },
  observational: { class: "clinical", level: 2 },
  case: { class: "clinical", level: 1 },
  vivo: { class: "preclinical", level: 2 },
  vitro: { class: "preclinical", level: 1 },
  silico: { class: "preclinical", level: 1 },
  review: { class: "synthesis", level: 2 },
  /** Protocole publié avant l'essai : rien n'a encore été observé. */
  protocol: { class: "other", level: 1 },
  other: { class: "other", level: 1 },
};

const has = (list, re) => list.some((x) => re.test(x));

export function classifyStudy(record) {
  const types = record.publicationTypes ?? [];
  const mesh = record.meshTerms ?? [];
  const text = `${record.title ?? ""} ${record.abstract ?? ""}`;
  const basis = [];
  const pick = (type, why) => {
    basis.push(why);
    return { type, ...STUDY_TYPES[type], basis };
  };

  if (has(types, /protocol/i)) return pick("protocol", "pubtype");
  if (
    /\b(?:study|trial|review) protocol\b|\bprotocol (?:for|of) an?\b|\bstatistical analysis plan\b|\brationale and (?:study )?design\b/i.test(
      record.title ?? "",
    )
  )
    return pick("protocol", "title");
  if (has(types, /^meta-analysis$/i)) return pick("meta", "pubtype");
  if (has(types, /systematic review/i)) return pick("systematic", "pubtype");
  if (has(types, /randomized controlled trial|equivalence trial|pragmatic clinical trial/i)) return pick("rct", "pubtype");
  if (has(types, /clinical trial/i)) return pick("trial", "pubtype");
  if (has(types, /observational study/i)) return pick("observational", "pubtype");
  if (has(types, /case reports/i)) return pick("case", "pubtype");

  // Notices récentes, pas encore indexées : lecture prudente du titre et du résumé.
  const animal =
    has(mesh, /^(animals|mice|rats|rabbits|swine|dogs|macaca|zebrafish|disease models, animal)/i) ||
    /\b(mice|mouse|rats?|murine|rabbits?|zebrafish|minipigs?|cynomolgus|non-?human primates?|xenograft|in vivo (?:model|efficacy)|animal models?)\b/i.test(
      text,
    );
  const human =
    /\b(\d[\d,]*|adult|enrolled|eligible|elderly|pediatric|paediatric)\s+(?:\w+\s+){0,3}(patients|participants|adults|children|women|men|individuals|volunteers|subjects)\b/i.test(
      text,
    ) ||
    (has(mesh, /^humans$/i) && /\b(patients|participants)\b/i.test(text));
  if (/\bmeta-analys[ie]s\b/i.test(record.title ?? "")) return pick("meta", "title");
  if (/\bsystematic(?:ally)? review/i.test(record.title ?? "")) return pick("systematic", "title");
  // « randomly allocated to semaglutide or placebo » : l'analyse secondaire d'un essai randomisé n'écrit pas toujours « randomized ».
  if (
    human &&
    /\brandomi[sz](?:ed|ation)\b|\brandomly (?:allocated|assigned|selected to receive)\b/i.test(text) &&
    /\b(placebo|double-blind|open-label|controlled|allocated|assigned|assignment)\b/i.test(text)
  )
    return pick("rct", "text");
  if (human && /\bphase\s*(?:1|2|3|4|i{1,3}|iv)[ab]?\b/i.test(text)) return pick("trial", "text");
  if (/\b(narrative review|this review|we review|we summari[sz]e|scoping review)\b/i.test(text) || has(types, /^review$/i))
    return pick("review", has(types, /^review$/i) ? "pubtype" : "text");
  if (animal && !/\b(patients|participants) (?:were|with)\b/i.test(text)) return pick("vivo", "text");
  if (
    human &&
    /\b(cohort|retrospective|registry|case-control|cross-sectional|real-world|observational|claims database|electronic health records)\b/i.test(text)
  )
    return pick("observational", "text");
  if (animal) return pick("vivo", "text");
  if (/\b(in vitro|cell lines?|hela|hek293|assays?|ic50|ec50|mic of|binding affinity|cryo-em|crystal structure)\b/i.test(text)) return pick("vitro", "text");
  if (/\b(molecular docking|molecular dynamics|in silico|machine learning|deep learning|computational)\b/i.test(text)) return pick("silico", "text");
  if (/\b(approval|approved by the (?:fda|ema)|marketing authori[sz]ation)\b/i.test(record.title ?? "")) return pick("regulatory", "title");
  // Rien ne dit le type : on ne l'invente pas. Le niveau de preuve reste celui, prudent, d'une étude chez l'homme.
  return human ? { ...pick("other", "default"), class: "clinical", level: STUDY_TYPES.observational.level } : pick("other", "default");
}

/** Statut éditorial d'après les liens et types PubMed. */
export function retractionStatus(record) {
  const links = record.corrections ?? [];
  if (
    (record.publicationTypes ?? []).some((t) => /^retracted publication$/i.test(t)) ||
    links.some((c) => /^(RetractionIn|PartialRetractionIn)$/i.test(c.type)) ||
    /^\s*(retracted|withdrawn)\b[:\s]/i.test(record.title ?? "")
  )
    return "retracted";
  if (links.some((c) => /^ExpressionOfConcernIn$/i.test(c.type))) return "concern";
  if (links.some((c) => /^(ErratumIn|CorrectedandRepublishedIn)$/i.test(c.type))) return "corrected";
  return "none";
}

/** Taille d'échantillon annoncée, quand le résumé la donne explicitement. */
export function sampleSize(text) {
  // « Fifty-nine adults received… » : un effectif placé en tête de phrase s'écrit en lettres.
  const t = wordsToDigits(String(text ?? ""));
  const patterns = [
    /\b(?:total of|enrolled|randomi[sz]ed|randomly assigned|included|recruited|assigned|treated|analy[sz]ed)\s+(?:a total of\s+)?(\d{1,3}(?:,\d{3})+|\d{2,6})\s+(?:\w+[\s-]){0,4}?(?:patients|participants|adults|children|women|men|individuals|volunteers|subjects|infants|people)\b/i,
    /\b(\d{1,3}(?:,\d{3})+|\d{2,6})\s+(?:\w+[\s-]){0,4}?(?:patients|participants|adults|children|women|men|individuals|volunteers|subjects|infants|people)\b[^.;]{0,160}?\b(?:were (?:randomi[sz]ed|randomly assigned|enrolled|included|assigned|recruited|analy[sz]ed|treated)|underwent|received|completed)\b/i,
    /\bN\s*=\s*(\d{1,3}(?:,\d{3})+|\d{2,6})\b/,
  ];
  for (const re of patterns)
    for (const m of t.matchAll(new RegExp(re.source, `${re.flags.replace("g", "")}g`)))
      // « 29 of these participants had received… » décrit un sous-groupe, pas l'étude.
      if (!/^\d[\d,]*\s+of\s+(?:these|the|those|them|whom)\b/i.test(m[0].slice(m[0].indexOf(m[1]))))
        return { value: Number(m[1].replace(/,/g, "")), quote: m[0] };
  return null;
}

/** Comparaisons chiffrées de même unité, citées mot pour mot : matière des graphiques « données vérifiées ». */
export function findComparisons(text, limit = 4) {
  const out = [];
  const unit = "(%|percentage points?|months?|weeks?|days?|years?|kg|mg\\/dL|mmol\\/L|mm ?Hg)";
  const num = "([-−]?\\d+(?:\\.\\d+)?)";
  const patterns = [
    new RegExp(
      `${num}\\s?${unit}(?:[^.;%\\d]|\\.(?=\\d)){0,60}?\\b(?:versus|vs\\.?|compared with|compared to|than)\\s(?:[^.;\\d]){0,40}?${num}\\s?${unit}?`,
      "gi",
    ),
    new RegExp(`${num}\\s?${unit}?\\s+and\\s+${num}\\s?${unit}(?=[^.;]{0,80}\\brespectively\\b)`, "gi"),
    // « 14.2% of patients in the A group and 19.8% in the placebo group » : les deux groupes doivent être nommés.
    new RegExp(
      `${num}\\s?${unit}(?=[^.;%\\d]{0,90}\\b(?:group|arm|placebo|controls?|recipients)\\b)[^.;%\\d]{0,110}?\\band\\s(?:[^.;%\\d]){0,30}?${num}\\s?${unit}(?=[^.;%\\d]{0,80}\\b(?:group|arm|placebo|controls?|comparator|recipients)\\b)`,
      "gi",
    ),
  ];
  for (const re of patterns) {
    for (const m of String(text ?? "").matchAll(re)) {
      const [a, ua, b, ub] = [m[1], m[2], m[3], m[4]];
      const u = ub ?? ua;
      // Hors « respectively » : les deux grandeurs doivent porter la même unité, sinon la phrase compare autre chose.
      if (re !== patterns[1] && !(ua && ub)) continue;
      if (!u || (ua && ub && ua.toLowerCase().replace(/s$/, "") !== ub.toLowerCase().replace(/s$/, ""))) continue;
      // Phrase entière, sans l'étiquette de section qui la précède.
      const start = Math.max(text.lastIndexOf(". ", m.index), text.lastIndexOf("\n", m.index)) + 1;
      const after = text.slice(m.index + m[0].length).search(/\.(?:\s|$)/);
      const quote = text
        .slice(start, after < 0 ? undefined : m.index + m[0].length + after + 1)
        .trim()
        .replace(/^[A-Z][A-Z &/,-]{3,40}: /, "");
      const values = [Number(a.replace("−", "-")), Number(b.replace("−", "-"))];
      if (out.some((o) => o.quote === quote && o.values.join() === values.join())) continue;
      out.push({ values, unit: u.toLowerCase(), quote });
      if (out.length >= limit) return out;
    }
  }
  return out;
}
