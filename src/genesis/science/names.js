/** Noms de médicaments : lesquels sont vraiment étudiés, et sont-ils bien nommés dans chaque langue. */
import { drugKey } from "./entities.js";

/** Rubriques d'indexation et excipients : ce ne sont pas des médicaments étudiés. */
const CATEGORY =
  /\b(?:agents?|preparations?|carriers?|vaccines?|polymers?|copolymers?|gels?|oils?|acids?|lipids?|phospholipids?|stimulants?|inhibitors?|antagonists?|agonists?|peptides|proteins?|antibodies|oligonucleotides?|nanoparticles?|drugs?|products?|extracts?|excipients?|solutions?|liposomes?|micelles?|antibiotics?|antivirals?|biologics?|biosimilars?|hormones?|steroids?|contrast media|placebos?|cytokines?|nucleotides?|analogs?|combinations?|tablets?|capsules?|powders?|suspensions?|emulsions?|hydrogels?|films?|implants?|microspheres?|pellets?|granules?|creams?|ointments?|suppositor(?:y|ies)|syrups?|injections?|infusions?|dosage forms?|hallucinogens?|analgesics?|an[a]?esthetics?|sedatives?|hypnotics?|diuretics?|vasodilators?|bronchodilators?|immunosuppressants?|radiopharmaceuticals?|prodrugs?|placebo effect|water|saline|glucose|oxygen|crystals?|emulsifying|surfactants?|solvents?|delayed-action|ligands?|chelat\w+|adjuvants?|anions?|cations?|isotopes?|metals?|minerals?|vitamins?|dietary supplements?|anti-?[a-z]{4,}s)\b|,/i;

/** Garde les noms écrits dans le titre ou le résumé, du plus au moins central. */
export function studiedDrugs(labels, { title, abstract }) {
  const has = (text, label) => text.toLowerCase().includes(label.toLowerCase());
  const real = labels.filter((l) => !CATEGORY.test(l) && has(`${title} ${abstract}`, l));
  return [...real.filter((l) => has(title, l)), ...real.filter((l) => !has(title, l))];
}

const COMPARED =
  /(?:\b(?:versus|vs\.?|against|over|compared (?:with|to)|alternative to|switch(?:ing|ed)? from)|\b(?:after|following|despite|failure of|failing|resistan(?:ce|t) to|refractory to|response to|intoleran(?:ce|t) (?:of|to)|treated with|receiving|background))\s+(?:[\w-]+\s+)?$/i;
const BACKGROUND = /^[- ](?:refractory|resistan|na[iï]ve|intoleran|experienced|pre-?treated|treated|induced|associated|exposed|inadequate|failure)/i;
/**
 * Le médicament que la couverture peut montrer : le premier du titre qui soit étudié. Un comparateur ou un traitement
 * de fond n'est jamais choisi, même s'il est le seul dont on connaisse la structure.
 */
export function coverDrug(title, labels) {
  const at = (l) => title.toLowerCase().indexOf(l.toLowerCase());
  const found = labels.filter((l) => at(l) >= 0).sort((a, b) => at(a) - at(b) || b.length - a.length);
  return (
    found.find((l) => {
      const before = title.slice(0, at(l));
      // « biosimilar versus reference adalimumab » : c'est la même molécule des deux côtés.
      return (/\breference\s+$/i.test(before) || !COMPARED.test(before)) && !BACKGROUND.test(title.slice(at(l) + l.length));
    }) ?? null
  );
}

const fold = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** Le nom est-il présent, dans l'orthographe de la langue ? « Insulin degludec » vaut « insuline dégludec ». */
export function namesDrug(text, drug) {
  const keys = (fold(text).match(/[A-Za-z][A-Za-z0-9-]{2,}/g) ?? []).map(drugKey);
  // « insuline » a un nom arabe courant : l'exiger en lettres latines serait absurde.
  if (/نسولين/u.test(text)) keys.push(drugKey("insulin"));
  const parts = fold(drug)
    .split(/[\s/]+/)
    .filter((w) => w.length > 3);
  return (parts.length ? parts : [drug]).every((w) => {
    const k = drugKey(w);
    return keys.some((x) => x === k || (k.length >= 5 && (x.startsWith(k) || (k.startsWith(x) && x.length >= k.length - 1))));
  });
}

/* Charpente consonantique : les deux écritures sont ramenées aux mêmes familles de sons. */
const LATIN = [
  [/ph/g, "f"],
  [/th/g, "t"],
  [/ch|sh/g, "s"],
  [/x/g, "ks"],
  [/[bp]/g, "1"],
  [/[fv]/g, "2"],
  [/[kqcgjsz]/g, "3"],
  [/[dt]/g, "4"],
  [/l/g, "5"],
  [/m/g, "6"],
  [/n/g, "7"],
  [/r/g, "8"],
];
const ARABIC = {
  ب: 1,
  پ: 1,
  ف: 2,
  ڤ: 2,
  ك: 3,
  ق: 3,
  غ: 3,
  ج: 3,
  گ: 3,
  س: 3,
  ص: 3,
  ز: 3,
  ش: 3,
  خ: 3,
  ظ: 3,
  ت: 4,
  ط: 4,
  د: 4,
  ض: 4,
  ذ: 4,
  ث: 4,
  ل: 5,
  م: 6,
  ن: 7,
  ر: 8,
};
const squeeze = (s) => s.replace(/(\d)\1+/g, "$1");
const latin = (w) => squeeze(LATIN.reduce((s, [re, to]) => s.replace(re, to), fold(w).toLowerCase()).replace(/[^\d]/g, ""));
const arabic = (w) => squeeze([...w].map((c) => ARABIC[c] ?? "").join(""));
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** Lecture d'un mot arabe comme transcription de ce nom, avec ses particules soudées ; null s'il ne lui ressemble pas. */
function closest(word, drug) {
  // P ou K initial muet : « psilocybin » se transcrit sans son P.
  const want = latin(/^(?:ps|pt|kn|gn)/i.test(drug) ? drug.slice(1) : drug);
  if (want.length < 3) return null;
  // Conjonction, préposition et article peuvent être soudés au nom : on retient la lecture la plus proche.
  const readings = [["", "", word], ...PARTICLES.map((re) => word.match(re)?.slice(1)).filter(Boolean)];
  const best = readings
    .map(([and, prep, stem]) => ({ and, prep, d: distance(arabic(stem), want) }))
    .sort((a, b) => a.d - b.d || (b.and === "و") - (a.and === "و"))[0];
  return best.d > (want.length >= 6 ? 1 : 0) ? null : best;
}
const PARTICLES = [
  /^()()ال(.{4,})$/u,
  /^([وف])()(.{4,})$/u,
  /^([وف])()ال(.{4,})$/u,
  /^()([بلك])(.{4,})$/u,
  /^()([بك])ال(.{4,})$/u,
  /^()(ل)ل(.{4,})$/u,
  /^([وف])([بلك])(.{4,})$/u,
];

/**
 * Rend à un médicament transcrit en arabe son nom international. Une transcription qui ne correspond pas au nom
 * attendu reste telle quelle : elle sera refusée au contrôle, car c'est peut-être un autre médicament.
 */
export function latinize(text, drugs) {
  let out = text;
  for (const drug of drugs) {
    if (namesDrug(out, drug)) continue;
    const words = drug.split(/\s+/);
    if (words.length > 1) {
      // Nom composé : autant de mots arabes consécutifs, chacun correspondant au sien.
      const run = new RegExp(`(?<![\\p{L}])${words.map(() => "([\\u0621-\\u064a]{4,})").join("\\s+")}(?![\\p{L}])`, "gu");
      for (let m; (m = run.exec(out)); ) {
        const read = m.slice(1).map((w, i) => closest(w, words[i]));
        if (read.every(Boolean)) {
          const name = `${read[0].and}${read[0].prep ? `${read[0].prep}ـ` : ""}${drug}`;
          out = out.slice(0, m.index) + name + out.slice(m.index + m[0].length);
          run.lastIndex = m.index + name.length;
        } else run.lastIndex = m.index + m[1].length; // la suite peut commencer au mot suivant
      }
      continue;
    }
    out = out.replace(/(?<![\p{L}])[\u0621-\u064a\u067e\u06a4\u06af]{4,}(?![\p{L}])/gu, (word) => {
      const r = closest(word, drug);
      return r ? `${r.and}${r.prep ? `${r.prep}ـ` : ""}${drug}` : word;
    });
  }
  return out;
}

/**
 * Coquille dans un nom connu : « donezépil » pour « donepezil », « Acetronide » pour « acetonide ». Le mot fautif est
 * remplacé par le nom international. Il ne l'est jamais s'il désigne correctement un autre médicament du dossier.
 */
export function restoreNames(text, drugs, everyDrug = drugs) {
  let out = text;
  const parts = (d) =>
    fold(d)
      .split(/[\s/]+/)
      .filter((w) => w.length >= 7);
  const correct = new Set(everyDrug.flatMap(parts).map(drugKey));
  for (const drug of drugs) {
    if (namesDrug(out, drug)) continue;
    for (const part of parts(drug)) {
      if (namesDrug(out, part)) continue;
      const want = part.toLowerCase();
      out = out.replace(/(?<![\p{L}\d-])[A-Za-zÀ-ÿ]{6,}(?![\p{L}\d-])/gu, (word) => {
        const got = fold(word).toLowerCase().replace(/e$/, "");
        if (correct.has(drugKey(word)) || got[0] !== want[0]) return word;
        return distance(got, want.replace(/e$/, "")) <= (want.length >= 8 ? 2 : 1)
          ? /^\p{Lu}/u.test(word)
            ? part[0].toUpperCase() + want.slice(1)
            : want
          : word;
      });
    }
  }
  return out;
}

/** Article arabe soudé à un mot latin : « بالvancomycin » s'écrit « بـ vancomycin ». Faute d'orthographe, pas de sens. */
export function detachLatin(text) {
  return String(text)
    .replace(/(?<![\u0621-\u064a])([بك])ال(?=[A-Za-z]{3,})/gu, "$1ـ ")
    .replace(/(?<![\u0621-\u064a])لل(?=[A-Za-z]{3,})/gu, "لـ ")
    .replace(/(?<![\u0621-\u064a])([وف]?)ال(?=[A-Za-z]{3,})/gu, "$1");
}
