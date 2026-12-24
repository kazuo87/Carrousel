/**
 * Lecture des nombres et des unités dans un texte français, anglais ou arabe, pour comparer une version rédigée
 * à sa source. Aucune IA : mêmes entrées, mêmes résultats.
 */
const SUP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+" };
const SUP_CLASS = "⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺";
const SPACE = "[ \\u00a0\\u202f\\u2009]";

/** Chiffres arabo-indiens, séparateurs et signes arabes ramenés à une écriture commune. */
export function normalizeText(text) {
  return wordsToDigits(String(text ?? "").normalize("NFC"))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\u066b/g, ".")
    .replace(/\u066c/g, "")
    .replace(/\u066a/g, "%")
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/·(?=\d)/g, ".");
}

const SMALL = Object.fromEntries(
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen"
    .split(" ")
    .map((w, i) => [w, i]),
);
const TENS = Object.fromEntries("twenty thirty forty fifty sixty seventy eighty ninety".split(" ").map((w, i) => [w, (i + 2) * 10]));
const WORD = `(?:${[...Object.keys(SMALL), ...Object.keys(TENS), "hundred", "thousand"].join("|")})`;
const DIGIT = "(?:zero|one|two|three|four|five|six|seven|eight|nine)";
/** « 47 point four » et « forty-seven point four » : la décimale dictée en toutes lettres. */
const POINT = new RegExp(`\\b(\\d+|${WORD}(?:(?:[ -])${WORD})*) point (${DIGIT}(?: ${DIGIT})*)\\b`, "gi");
const SPELLED = new RegExp(`\\b${WORD}(?:(?:[ -]| and )${WORD})*\\b`, "gi");

/**
 * « Five hundred twenty-six patients » → « 526 patients ». Un effectif écrit en toutes lettres échapperait à tous les
 * contrôles, et c'est là que les petits modèles se trompent. Jusqu'à dix, le mot reste : « two groups ».
 */
export function wordsToDigits(text) {
  return text
    .replace(
      POINT,
      (_, whole, decimals) =>
        `${/^\d/.test(whole) ? whole : spell(whole)}.${decimals
          .toLowerCase()
          .split(" ")
          .map((w) => SMALL[w])
          .join("")}`,
    )
    .replace(SPELLED, (m) => {
      const n = spell(m);
      return n > 10 ? String(n) : m;
    });
}
function spell(m) {
  let total = 0;
  let part = 0;
  for (const w of m.toLowerCase().split(/[ -]/)) {
    if (w === "and") continue;
    if (w === "hundred") part = (part || 1) * 100;
    else if (w === "thousand") {
      total += (part || 1) * 1000;
      part = 0;
    } else part += SMALL[w] ?? TENS[w];
  }
  return total + part;
}

/** Nombre de plus de dix écrit en lettres, en français ou en arabe : invérifiable, donc refusé. */
const IN_WORDS = {
  fr: /(?<![\p{L}])(?:onze|douze|treize|quatorze|quinze|seize|vingts?|trente|quarante|cinquante|soixante|septante|nonante|(?<!pour )cents?|mille)(?![\p{L}])/iu,
  ar: /(?<![\p{L}])[وب]?(?:عشرون|عشرين|ثلاثون|ثلاثين|أربعون|أربعين|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين|مئة|مائة|مئتان|مئتين|مائتان|مائتين|\p{L}{3,6}(?:مئة|مائة)|ألف|ألفًا|آلاف)(?![\p{L}])/u,
};
export const spelledNumber = (text, lang) =>
  String(text ?? "")
    .replace(/(?:ب|في )ال(?:مئة|مائة)/g, "%")
    .match(IN_WORDS[lang] ?? /$^/)?.[0] ?? null;

/** Unités reconnues, ramenées à un code commun aux trois langues. */
const UNITS = [
  ["%", "%|percent(?:age points?)?|per cent|pour ?cent|points? de pourcentage|بالمئة|بالمائة|في المئة|في المائة|نقطة مئوية"],
  ["mg/kg", "mg\\/kg|mg kg⁻¹|(?:ملغ|ملغم|مجم|ملجم)\\/(?:كغ|كلغ|كجم)"],
  ["mg/dL", "mg\\/dl"],
  ["mmol/mol", "mmol\\/mol"],
  ["mmol/L", "mmol\\/l"],
  ["kg/m²", "kg\\/m²"],
  ["ng/mL", "ng\\/ml"],
  ["µg/mL", "[µμ]g\\/ml"],
  ["mg/mL", "mg\\/ml"],
  ["µg/kg", "[µμ]g\\/kg"],
  ["µg", "[µμ]g|mcg|micrograms?|microgrammes?|مكغ|مكجم|م[اي]?يكرو ?[غج]رام"],
  ["mg", "mg|milligrams?|milligrammes?|ملغ|ملغم|مجم|ملجم|م[ي]?ل[لي]? ?ي? ?[غج]رام(?:ًا|ا|ات)?"],
  ["kg", "kg|kilograms?|kilogrammes?|كغ|كغم|كلغ|كجم|كيلو ?[غج]رام(?:ًا|ا|ات)?"],
  ["ng", "ng|nanograms?|nanogrammes?|نانو ?[غج]رام"],
  ["g", "g|grams?|grammes?|غ|غم|جم|[غج]رام(?:ًا|ا|ات)?"],
  ["mL", "ml|milliliters?|millilitres?|مل|مي?لل?ي? ?لتر"],
  ["L", "l|liters?|litres?|لتر"],
  ["nM", "nm|nanomolaires?|نانومولار"],
  ["µM", "[µμ]m"],
  ["pM", "pm"],
  ["mm", "mm"],
  ["nm", "nanom[eè]tres?|nanometers?"],
  ["hour", "h|hours?|hrs?|heures?|ساعة|ساعات"],
  ["day", "d|days?|jours?|j|يوم|يومًا|يوما|أيام"],
  ["week", "wk|wks|weeks?|semaines?|sem|أسبوع|أسبوعًا|أسبوعا|أسابيع"],
  ["month", "mo|months?|mois|شهر|شهرًا|شهرا|أشهر|شهور"],
  ["year", "yr|yrs|years?|ans?|années?|سنة|سنوات|عام|عامًا|عاما|أعوام"],
];
const UNIT_RES = UNITS.map(([code, src]) => [code, new RegExp(`^${SPACE}?[-–]?(?:${src})(?![\\p{L}\\p{N}])`, "iu")]);

/** Repères temporels placés avant le nombre : « week 26 », « à la semaine 26 », « الأسبوع 26 ». */
const LEADING = [
  ["week", /(?:weeks?|semaines?|الأسبوع|أسبوع)\s*$/iu],
  ["month", /(?:months?|mois|الشهر|شهر)\s*$/iu],
  ["day", /(?:days?|jours?|اليوم|يوم)\s*$/iu],
  ["year", /(?:years?|années?|العام|السنة|سنة)\s*$/iu],
];

const WORDS = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
  half: 50,
  third: 3,
  quarter: 4,
  once: 1,
  twice: 2,
  single: 1,
  double: 2,
  triple: 3,
};

function parseNumeral(raw, lang) {
  let t = raw.replace(new RegExp(SPACE, "g"), "");
  if (lang === "fr") {
    t = t.replace(/,/g, ".");
    return { value: Number(t), decimals: (t.split(".")[1] ?? "").length };
  }
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(t)) t = t.replace(/,/g, "");
  else t = t.replace(/,/g, ".");
  return { value: Number(t), decimals: (t.split(".")[1] ?? "").length };
}

/**
 * @returns {Array<{raw: string, value: number, decimals: number, unit: string|null, index: number}>}
 *   Les numéros faisant partie d'un nom (GLP-1, DAS28, NCT0123…) sont ignorés.
 */
export function extractNumbers(input, lang = "en") {
  const text = normalizeText(input);
  const out = [];
  const grouped = lang === "fr" ? `\\d{1,3}(?:${SPACE}\\d{3})+(?!\\d)(?:[.,]\\d+)?` : `\\d{1,3}(?:,\\d{3})+(?!\\d)(?:\\.\\d+)?`;
  const re = new RegExp(`${grouped}|\\d+(?:[.,]\\d+)?`, "gu");
  for (const m of text.matchAll(re)) {
    const start = m.index;
    let end = start + m[0].length;
    const before = text.slice(Math.max(0, start - 2), start);
    // Partie d'un identifiant : lettre collée, ou lettre puis trait d'union (GLP-1, IL-6). « p=0.05 » reste un nombre.
    // En arabe, une conjonction ou une préposition se colle au nombre (« و83.6% ») : ce n'est pas un identifiant.
    if (/[\p{Script=Latin}\p{Script=Greek}_]$/u.test(before) || (/[\p{Script=Latin}\p{Script=Greek}][-–]$/u.test(before) && !/^\d+[.,]\d/.test(m[0]))) continue;
    if (/^\p{Lu}/u.test(text.slice(end, end + 1)) && !/^(?:[KMG]?[gLM]|°|C\b)/.test(text.slice(end, end + 2)) && /^\p{L}\d/u.test(text.slice(end, end + 2)))
      continue;
    let { value, decimals } = parseNumeral(m[0], lang);
    if (!Number.isFinite(value)) continue;
    let raw = m[0];
    const sup = text.slice(end).match(new RegExp(`^[${SUP_CLASS}]+`));
    if (sup && value === 10) {
      value = 10 ** Number([...sup[0]].map((c) => SUP[c]).join(""));
      raw += sup[0];
      end += sup[0].length;
      // « 3 × 10⁻⁹ » : une seule grandeur.
      const mantissa = text.slice(0, start).match(/(\d+(?:[.,]\d+)?)\s*[×x*]\s*$/u);
      if (mantissa && out.length) {
        const prev = out.pop();
        value = prev.value * value;
        decimals = prev.decimals;
        raw = `${prev.raw}×${raw}`;
      }
    }
    const tail = text.slice(end, end + 28);
    const lead = text.slice(Math.max(0, start - 14), start);
    const unit = UNIT_RES.find(([, u]) => u.test(tail))?.[0] ?? LEADING.find(([, u]) => u.test(lead))?.[0] ?? null;
    // Signe : un tiret collé au nombre et précédé d'un blanc, jamais celui d'un intervalle (« 0.51-0.99 »).
    const negative = /(?:^|[\s(\[=:;,«"'])[-−–]$/u.test(text.slice(0, start)) && !/\d\s?%?\s[-−–]$/u.test(text.slice(0, start));
    out.push({ raw, value, decimals, unit, index: start, ...(negative ? { negative } : {}) });
  }
  // « between 10 and 20 mg », « 5–10 mg », « 84.1% and 83.6% » : l'unité vaut pour les deux bornes.
  for (let i = out.length - 2; i >= 0; i--) {
    if (out[i].unit) continue;
    const between = text.slice(out[i].index + out[i].raw.length, out[i + 1].index);
    if (/^\s*[,،]?\s*(?:[-–—]|to|and|or|à|et|ou|إلى|و|أو|vs\.?|versus|مقابل|contre)\s*(?:de\s*)?$/iu.test(between)) out[i].unit = out[i + 1].unit;
    // « 5, 10 et 15 mg »
    else if (/^\s*[,،]\s*$/u.test(between) && out[i].value < 1900) out[i].unit = out[i + 1].unit;
  }
  return out;
}

/** Valeurs écrites en toutes lettres dans la source anglaise (« two groups », « twenty-four weeks »). */
export function wordNumbers(text) {
  const out = new Set();
  const tokens = String(text ?? "")
    .toLowerCase()
    .split(/[^a-z]+/);
  for (let i = 0; i < tokens.length; i++) {
    const v = WORDS[tokens[i]];
    if (v === undefined) continue;
    out.add(v);
    const w = WORDS[tokens[i + 1]];
    if (v >= 20 && v < 100 && w > 0 && w < 10) out.add(v + w);
  }
  return out;
}

const near = (a, b) => Math.abs(a - b) <= Math.max(1e-12, Math.abs(b) * 1e-9);

/** Unités de dose : les perdre en route change le sens d'une phrase. */
const DOSE = new Set(["mg/kg", "µg/kg", "mg", "µg", "g", "kg", "ng", "mL", "mg/mL", "µg/mL", "ng/mL"]);

/** Ensemble des grandeurs présentes dans la source, interrogeable par valeur et unité. */
export class NumberIndex {
  constructor(sources, lang = "en") {
    this.items = sources.flatMap((s) => extractNumbers(s, lang));
    this.words = new Set(sources.flatMap((s) => [...wordNumbers(s)]));
  }

  /** @returns {"exact"|"rounded"|"unit"|"bare"|"absent"} « bare » : dose dont l'unité manque ou n'est pas reconnue */
  lookup({ value, decimals, unit }) {
    const same = this.items.filter((n) => near(n.value, value));
    if (same.length) {
      const units = new Set(same.map((n) => n.unit).filter(Boolean));
      if (!unit && same.every((n) => DOSE.has(n.unit))) return "bare";
      return unit && units.size && !units.has(unit) && !same.some((n) => !n.unit) ? "unit" : "exact";
    }
    if (this.words.has(value)) return "exact";
    if (this.items.some((n) => n.decimals > decimals && near(Number(n.value.toFixed(decimals)), value))) return "rounded";
    return "absent";
  }
}
