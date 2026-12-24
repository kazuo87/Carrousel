/**
 * Retraduction à l'aveugle : la version arabe est retraduite en anglais par le modèle local, sans voir l'original, puis
 * comparée mot médical par mot médical à la phrase de départ. Une liste de termes ne prévoit pas tout ; ici, une faute
 * jamais rencontrée (« hyperthyroidism » pour « hyperparathyroidism ») ressort d'elle-même.
 * Le résultat oriente la relecture : il ne supprime aucune phrase.
 */
import { GLOSSARY } from "./glossary.js";
import { normalizeText } from "./numbers.js";

/* Racines de mots médicaux. Les verbes et adjectifs courants (« evaluated », « several ») ont trop de synonymes. */
const MEDICAL = new RegExp(
  [
    // Terminaisons : « oma » seul attraperait « automatic », « tensi » « extensive », « liver » « delivery ».
    "(?:itis|osis|a?emia|oma|omas|omata|pathy|plasm|genic|cytes?|ectomy|plasty|trophy|penia|uria|algia|zymes?|genes?|ceptors?|kinases?)$",
    "^(?:liver|renal|kidney|retin|dose|dosing|atrial|gene|cancer|blind|random|cohort|macul|allele|stroke|bleed|surviv|mortal|sepsis|septic|isolate)",
    "(?:hyper|hypo|normo)tensi|thyroid|dermat|vascul|cardi|nephr|hepat|neur[oa]|squam|histolog|cutane|biotic|microb|viral|virus|bacter|fung|peptid|protein|inhibit|agonis|antagon|conjug|antibod|antigen|vaccin|metasta|tumou?r|carcin|leuk|lymph|myel",
    "gluc|glyc|insulin|lipid|cholest|thromb|platelet|coagul|embol|infarct|infect|pneumon|asthma|fibros|cirrho|diabet|obes|arthr|psoria|lupus|sclero|dement|parkins|alzheim|epilep|seizur|depressi|psycho|anxi|suicid|remission|relaps|refractor|recurren|resistan|toxic",
    "h[ae]?emorrh|fractur|pregnan|placebo|median|retrospect|prospect|biosimilar|adjuvant|pharmaco|clearance|immun|inflam|cytokin|genom|genet|mutat|plasmid|gadolin|incretin|epigen|chromat|mesopor|nanopar|liposom|micell|hydrogel|transplant|dialys|ventric|pulmon|ocular|cornea|glaucom",
  ].join("|"),
  "i",
);
const SAME = [
  ["cohort", "group"],
  ["dialysis", "hemodialysis", "haemodialysis", "washing"],
  ["dose", "dosing", "dosage"],
  ["myeloid", "marrow"],
  ["bleeding", "hemorrhage", "haemorrhage"],
  ["isolate", "strain"],
  ["vaccine", "immunization", "immunisation"],
  ["relapse", "recurrence", "recurrent"],
  ["inhibit", "suppress", "block"],
  ["pregnancy", "gestation"],
  ["toxic", "poison"],
  ["placebo", "dummy"],
  ["hypertension", "pressure"],
  ["hypotension", "pressure"],
  ["gastric", "stomach"],
  ["renal", "kidney", "nephr"],
  ["hepatic", "liver"],
  ["cardiac", "heart", "cardio"],
  ["cutaneous", "skin", "dermal", "cutis"],
  ["pulmonary", "lung"],
  ["ocular", "eye", "ophthalm"],
  ["tumor", "tumour", "cancer", "neoplas", "carcinoma"],
  ["random", "randomized"],
  ["mortality", "death"],
  ["blind", "masked"],
  ["obese", "obesity", "overweight"],
  ["glucose", "sugar", "glyc"],
  ["virus", "viral"],
  ["resist"],
  ["inflam"],
  ["infection", "infectious", "infected"],
];
const words = (text) =>
  (
    normalizeText(text)
      .toLowerCase()
      .replace(/\bnon[- ]/g, "non")
      .match(/[a-z][a-z-]{3,}/g) ?? []
  )
    .flatMap((w) => (w.startsWith("non") ? [w] : w.split("-")))
    .filter((w) => w.length > 3);
/** Même mot, à une terminaison près. Un préfixe commun court ne suffit pas : hyperthyroid n'est pas hyperparathyroid. */
function alike(a, b) {
  const short = Math.min(a.length, b.length);
  let n = 0;
  while (n < short && a[n] === b[n]) n++;
  if (n >= Math.max(4, Math.ceil(0.7 * short))) return true;
  return SAME.some((g) => g.some((x) => a.startsWith(x.slice(0, 6))) && g.some((x) => b.startsWith(x.slice(0, 6))));
}

/**
 * @param {string} master  phrase anglaise d'origine
 * @param {string} back  retraduction
 * @returns {{lost: string[], added: string[]}} mots médicaux disparus, et apparus
 */
export function drift(master, back) {
  const a = [...new Set(words(master))];
  const b = [...new Set(words(back))];
  // Un terme imposé (« median », « hyperparathyroidism ») a déjà été vérifié dans la version arabe elle-même.
  const imposed = (w) => GLOSSARY.some((g) => g.strict && g.en.test(w));
  const missing = (from, to) => from.filter((w) => MEDICAL.test(w) && !to.some((x) => alike(w, x)));
  return { lost: missing(a, b).filter((w) => !imposed(w)), added: missing(b, a) };
}
