/**
 * Nuances qu'un petit modèle efface sans toucher aux chiffres. Chaque règle vient d'une faute réelle, relevée en relisant
 * les 22 dossiers réservés du 24 décembre 2026, que les contrôles précédents avaient laissée passer :
 *   « at least 10 pack-years » devenu « 10 pack-years », « no treatment-related adverse events » devenu « no adverse
 *   events », « substantially higher » devenu « significantly », un anti-LAG-3 devenu « PD-1/L1 inhibitor ».
 */
import { extractNumbers, normalizeText } from "./numbers.js";

const GREEK = {
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  kappa: "κ",
  lambda: "λ",
  mu: "μ",
  sigma: "σ",
  omega: "ω",
  tau: "τ",
  theta: "θ",
  zeta: "ζ",
  chi: "χ",
  eta: "η",
};
const SIGNS = {
  geq: "≥",
  ge: "≥",
  leq: "≤",
  le: "≤",
  pm: "±",
  times: "×",
  sim: "~",
  approx: "≈",
  cdot: "·",
  rightarrow: "→",
  degree: "°",
  circ: "°",
  percent: "%",
};
/* « \beta » écrit dans du JSON devient un retour arrière suivi de « eta » : la barre oblique a été lue comme un code. */
const EATEN = [
  [/\u0008eta/g, "β"],
  [/\t(?:imes)/g, "×"],
  [/\t(?:heta)/g, "θ"],
  [/\t(?:au)\b/g, "τ"],
  [/\f(?:rac)/g, ""],
  [/\r(?:ho)/g, "ρ"],
  [/\n(?:u)\b/g, "ν"],
];
/** Remplace les notations de formule par le signe lui-même : le texte est lu tel quel. */
export function plainSymbols(input) {
  let t = String(input ?? "");
  for (const [re, to] of EATEN) t = t.replace(re, to);
  // Une barre oblique perdue dans une formule : « $eta$ », « $geq$ ».
  t = t.replace(/\$\s*(eta)\s*\$/g, "β").replace(/\\(?:text|mathrm|mathbf|operatorname)\{([^{}]*)\}/g, "$1");
  t = t.replace(/\\([a-zA-Z]+)\s?/g, (m, name) => SIGNS[name] ?? GREEK[name] ?? GREEK[name.toLowerCase()]?.toUpperCase() ?? m);
  t = t.replace(/\\([%$&#_])/g, "$1");
  // « AU$184 … US$123 » n'est pas une formule : il faut un signe, une lettre grecque ou un exposant entre les deux.
  if (/\$[^$]*\$/.test(t))
    t = t.replace(/\$([^$]{0,60})\$/g, (whole, inner) =>
      !/[≥≤±×~≈·→°α-ωΑ-Ω^_{}]/u.test(inner)
        ? whole
        : inner
            .replace(/\^\{?([+\-−\d]+)\}?/g, (_m, x) => [...x].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c] ?? { "+": "⁺", "-": "⁻", "−": "⁻" }[c] ?? c).join(""))
            .replace(/_\{?(\w+)\}?/g, "$1")
            .replace(/[{}]/g, ""),
    );
  return t.replace(/\u0008|\f/g, "");
}

const TESTED = /significan|\bP\s?(?:[<>=≤≥]|value|for )|\bp-value|\bns\b/i;
/**
 * « Significatif » annonce un test statistique. Si la preuve n'en rapporte aucun, le mot est remplacé. Une négation
 * (« no significant difference ») n'annonce rien de plus que la source : elle reste.
 */
export function temperSignificance(text, quotes) {
  if (TESTED.test(quotes.join(" "))) return text;
  const keep = (word, other) => (/^[A-Z]/.test(word) ? other[0].toUpperCase() + other.slice(1) : other);
  return text
    .replace(/(?<!\b(?:no|not|non|without|statistically)[ -])\bsignificantly\b/gi, (w) => keep(w, "markedly"))
    .replace(/(?<!\b(?:no|not|non|without|any|statistically|clinically)[ -])\bsignificant\b/gi, (w) => keep(w, "notable"));
}

/* [avant le nombre, après le nombre] : « ou plus » qualifie le nombre qui le précède, pas le suivant. */
const LOW = {
  en: [
    /≥|>|at least|more than|greater than|above|\bover\b|exceed|minimum|no less than|no fewer than/i,
    /\bor (?:more|older|higher|greater|above|longer)|\band (?:older|above|over)|at least|minimum|^\+/i,
  ],
  fr: [
    /≥|>|au moins|plus de|supérieure?s? (?:ou égale?s? )?à|au[- ]dessus|dépass|excéd|minimum|minimale?|à partir de|\bdès\b/iu,
    /\b(?:ou|et) (?:plus|au[- ]delà|au[- ]dessus)|au moins|minimum|^\+/iu,
  ],
  ar: [
    /≥|>|على الأقل|أكثر من|أكبر من|أعلى من|فوق|يزيد|تزيد|تتجاوز|يتجاوز|تجاوز|لا يقل|لا تقل/u,
    /على الأقل|أو أكثر|فأكثر|فما فوق|وما فوق|أو أكبر|أو أعلى|كحد أدنى|^\+/u,
  ],
};
const HIGH = {
  en: [
    /≤|<|at most|less than|fewer than|lower than|below|under|up to|within|maximum|no more than/i,
    /\bor (?:less|fewer|lower|younger|below)|at most|maximum/i,
  ],
  fr: [
    /≤|<|au plus|moins de|inférieure?s? (?:ou égale?s? )?à|en dessous|\bsous\b|jusqu|maximum|maximale?|en \S* ?$|dans les/iu,
    /\b(?:ou|et) moins|au plus|maximum/iu,
  ],
  ar: [/≤|<|على الأكثر|أقل من|أدنى من|دون|تحت|حتى|لا يزيد|لا تزيد|لا يتجاوز|لا تتجاوز|خلال|غضون/u, /على الأكثر|أو أقل|فأقل|كحد أقصى/u],
};
const following = (text, n) =>
  text
    .slice(n.index + n.raw.length)
    .match(/^[\s-]*([a-z][a-z-]{2,})/i)?.[1]
    .toLowerCase() ?? "";
/** Borne attachée à un nombre dans la source : « ≥ 10 », « at least 12 weeks », « 40 years or older ». */
function boundOf(text, n) {
  const before = text.slice(Math.max(0, n.index - 24), n.index);
  const after = text.slice(n.index + n.raw.length, n.index + n.raw.length + 30);
  if (
    /(?:≥|(?<![<-])>|\bat least|\bmore than|\bgreater than(?: or equal to)?|\bno less than)\s*[−-]?$/i.test(before) ||
    /^[^.;,()]{0,14}\bor (?:more|older|higher|greater)\b/i.test(after)
  )
    return "low";
  if (/(?:≤|<|\bat most|\bless than|\bfewer than|\bno more than)\s*[−-]?$/i.test(before) || /^[^.;,()]{0,14}\bor (?:less|fewer|lower|younger)\b/i.test(after))
    return "high";
  return null;
}

const SUPERLATIVE = /\b(?:greatest|largest|biggest|highest|most (?:substantial|pronounced|effective|marked|powerful|potent|significant|important))\b/i;
const SIZE =
  /\b(?:greatest|largest|biggest|highest|maxim\w+|optimal|superior|outperform\w*|most (?!recent|common|frequent|robust|patients|of\b|participants|studies|trials)\w+)\b/i;

/* Mots de classe : dire « inhibiteur » d'un médicament est un fait, qui doit venir de la source. */
const CLASSES = [
  ["inhibitor", /\binhibitors?\b/i, /inhibit/i],
  ["blocker", /\bblockers?\b/i, /block/i],
  ["agonist", /(?<!ant)\bagonists?\b/i, /\bagonis|RAs?\b/i],
  ["antagonist", /\bantagonists?\b/i, /antagonis|\b(?:LA|M|E?T?)RAs?\b|\bLAMAs?\b/i],
  ["activator", /\bactivators?\b/i, /activat/i],
  ["vaccine", /\bvaccin\w+/i, /vaccin|immuni[sz]/i],
  ["antibody", /\bantibod\w+/i, /antibod|\bmabs?\b|\w{3,}mab\b|\bADCs?\b/i],
  ["observational", /\bobservational\b/i, /observational|cohort|registr(?:y|ies)|cross-sectional|case-control|retrospective|real-world/i],
  ["randomized", /\brandomi[sz]ed\b/i, /randomi[sz]|randomly/i],
  ["retrospective", /\bretrospective/i, /retrospective|medical records|health records|claims/i],
  ["prospective", /\bprospective/i, /prospective/i],
  ["double-blind", /\bdouble-?blind/i, /double-?blind|double-?mask/i],
  ["statin", /\bstatins?\b/i, /statin/i],
  ["steroid", /\b(?:cortico)?steroids?\b/i, /steroid|cortico|\w{3,}(?:sone|solone)\b/i],
  ["antibiotic", /\bantibiotics?\b/i, /antibiotic|antimicrob|antibacter/i],
];

const ADVERSE = "(?:adverse (?:events?|effects?|reactions?)|AEs|side effects|toxicit(?:y|ies)|safety (?:signals?|concerns?|issues?))";
const NONE_ADVERSE = new RegExp(`\\b(?:no|without(?: any)?|zero|free of) (?!new|further)((?:[\\w-]+,? (?:or |and )?){0,5}?)${ADVERSE}`, "i");
const QUALIFIER =
  /serious|severe|related|attributable|attributed|grade|unexpected|new\b|major|significant|leading|associated|caused|life-threatening|fatal|local|systemic|immune/i;

const SPELLED = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const flat = (s) =>
  normalizeText(s)
    .toLowerCase()
    .replace(/[₀-₉]/g, (c) => "₀₁₂₃₄₅₆₇₈₉".indexOf(c))
    .replace(/[\s\-–‐‑/]/g, "");
/** Le sigle est-il écrit dans la source, ou formé des initiales de mots qui s'y suivent ? */
function knownAcronym(token, source) {
  const s = flat(source);
  const t = flat(token).replace(/s$/, "");
  if (s.includes(t)) return true;
  const letters = token
    .replace(/[^A-Za-z]/g, "")
    .replace(/s$/, "")
    .toLowerCase();
  if (letters.length < 2) return true;
  const words = source.toLowerCase().match(/[a-z]+/g) ?? [];
  const small = new Set(["of", "the", "and", "in", "to", "for", "a", "with"]);
  const long = words.filter((w) => !small.has(w));
  for (const list of [words, long]) for (let i = 0; i + letters.length <= list.length; i++) if ([...letters].every((c, k) => list[i + k][0] === c)) return true;
  // « eGFR », « mRNA » : la première lettre peut venir d'un mot plus éloigné, ou deux lettres du même mot.
  const initials = long.map((w) => w[0]).join("");
  return (
    letters.length >= 3 &&
    (initials.includes(letters.slice(1)) ||
      long.some((w) => w.length > 6 && [...letters].reduce((at, c) => (at < 0 ? at : w.indexOf(c, at) + 1 || -1), 0) > 0 && w[0] === letters[0]))
  );
}
/**
 * « For A and B, −4.2 vs −2.6 and −4.5 vs −2.4, respectively » : écrire « for A and B, −4.2 vs −2.6 » donne à B les
 * chiffres de A.
 */
function mergedPair(plain, quotes) {
  if (/\b(?:respectively|both|each)\b/i.test(plain)) return null;
  for (const quote of quotes) {
    if (!/\brespectively\b/i.test(quote)) continue;
    const q = normalizeText(quote);
    const outside = q.replace(/\([^()]*\)/g, " ");
    const values = (t) =>
      new Set(
        extractNumbers(t, "en")
          .filter((n) => n.decimals || n.unit === "%")
          .map((n) => n.value),
      );
    const wanted = values(outside);
    const said = [...values(plain)].filter((v) => wanted.has(v));
    if (!said.length || said.length > wanted.size / 2) continue;
    for (const [pair, a, b] of outside.matchAll(/\b([A-Z][\w-]{1,}) and ([A-Z][\w-]{1,})\b/g))
      if (new RegExp(`\\b${esc(a)}\\b[^.;]{0,20}\\b(?:and|or)\\b[^.;]{0,12}\\b${esc(b)}\\b`).test(plain)) return pair;
  }
  return null;
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** « adalimumab-adaz » est un biosimilaire : écrire « adalimumab » parle d'un autre médicament. */
function lostSuffix(plain, reference) {
  const m = reference.match(
    /(?:\b\w+(?:mab|cept|stim|poetin|glargine|aspart|lispro)|\b[A-Z]{3})\)?-(?!like|free|type|dose|rich|naive|only|plus|week|year|days|high|low\b)([a-z]{4})\b/,
  );
  if (!m || !/\w+(?:mab|cept|stim|poetin|glargine|aspart|lispro)\b/i.test(plain)) return null;
  const brand = reference.match(/\b([A-Z][a-z]{4,})(?:®|™)/)?.[1];
  return plain.includes(`-${m[1]}`) || /biosimilar/i.test(plain) || (brand && plain.includes(brand)) ? null : `${m[0].replace(/[()]/g, "")}, a biosimilar`;
}

/** Sigles d'usage général, compris sans la source. */
const COMMON =
  /^(?:DNA|RNA|mRNA|FDA|EMA|WHO|US|USA|UK|EU|CI|HR|OR|RR|SD|SE|BMI|HIV|AIDS|PCR|MRI|CT|ECG|EEG|ICU|IV|II|III|I|IgA|IgG|IgM|IgE|T|B|LDL|HDL|LDL-C|HDL-C|HbA1c|COVID-19|SARS-CoV-2|pH|CD\d+\+?|UV|NMR|HPLC)$/;

/**
 * @param {{text: string, lang: string, quotes: string[], source?: string, master?: string|null}} input
 *   quotes : preuves citées ; source : titre et toutes les preuves ; master : phrase anglaise d'une traduction
 * @returns {Array<{severity: "critical"|"major", code: string, value?: string}>}
 */
export function checkNuance({ text, lang, quotes, source = quotes.join(" "), master = null }) {
  const issues = [];
  const reference = normalizeText(master ?? quotes.join(" "));
  const plain = normalizeText(text);
  const numbers = extractNumbers(reference, "en").map((n) => ({ ...n, bound: boundOf(reference, n) }));
  for (const n of extractNumbers(plain, lang)) {
    const all = numbers.filter((x) => x.value === n.value && !(x.unit && n.unit && x.unit !== n.unit));
    // « ≥10 pack-years across 10 sites » : le mot qui suit dit de quel 10 il s'agit.
    const word = lang === "en" ? following(plain, n) : "";
    const exact = word ? all.filter((x) => following(reference, x) === word) : [];
    const same = exact.length ? exact : all;
    if (!same.length || !same.every((x) => x.bound === same[0].bound) || !same[0].bound) continue;
    const end = n.index + n.raw.length;
    const [pre, post] = (same[0].bound === "low" ? LOW : HIGH)[lang];
    if (!pre.test(plain.slice(Math.max(0, n.index - 34), n.index)) && !post.test(plain.slice(end, end + 34)))
      issues.push({ severity: "critical", code: "bound-lost", value: `${same[0].bound === "low" ? "≥" : "≤"} ${n.raw}` });
  }
  if (lang !== "en") return issues;

  const said = plain.match(NONE_ADVERSE);
  if (said && !QUALIFIER.test(said[1])) {
    const after = plain.slice(said.index + said[0].length, said.index + said[0].length + 40);
    const from = reference.match(NONE_ADVERSE);
    if (from && QUALIFIER.test(`${from[1]} ${reference.slice(from.index + from[0].length, from.index + from[0].length + 40)}`) && !QUALIFIER.test(after))
      issues.push({ severity: "critical", code: "qualifier-lost", value: from[0] });
  }
  // « cohorts of three patients » n'est pas « three patients » : l'effectif vaut par groupe, pas pour l'étude.
  const each = reference.match(/\b(?:cohorts?|blocks?|groups?|sets?) of (\d+|two|three|four|five|six|seven|eight|nine|ten|twelve)\b[^.;,]{0,24}/i);
  if (
    each &&
    new RegExp(
      `\\b(?:${each[1]}|${SPELLED.indexOf(each[1].toLowerCase()) + 1 || each[1]})\\s+(?:[a-z-]+\\s+){0,2}(?:patients|participants|subjects|adults|volunteers|animals|mice|rats)\\b`,
      "i",
    ).test(plain) &&
    !/\b(?:cohorts?|groups?|blocks?|sets?|each|per)\b/i.test(plain)
  )
    issues.push({ severity: "critical", code: "qualifier-lost", value: each[0].trim() });
  // Ni « three cohorts » : trois patients par cohorte, le nombre de cohortes n'est pas dit.
  if (
    each &&
    new RegExp(`\\b(?:${each[1]}|${SPELLED.indexOf(each[1].toLowerCase()) + 1 || each[1]})\\s+(?:[a-z]+\\s+)?(?:cohorts|groups|blocks|sets)\\b`, "i").test(
      plain,
    )
  )
    issues.push({ severity: "critical", code: "qualifier-lost", value: each[0].trim() });
  const merged = mergedPair(plain, quotes);
  if (merged) issues.push({ severity: "critical", code: "pair-merged", value: merged });
  const suffix = lostSuffix(plain, reference);
  if (suffix) issues.push({ severity: "critical", code: "qualifier-lost", value: suffix });
  if (/\bstatistically significant/i.test(plain) && !TESTED.test(reference)) issues.push({ severity: "critical", code: "significance-added" });
  const top = plain.match(SUPERLATIVE);
  if (top && !SIZE.test(reference)) issues.push({ severity: "critical", code: "term-added", value: top[0] });
  const all = `${source} ${quotes.join(" ")}`;
  for (const [, word, ground] of CLASSES) {
    const m = plain.match(word);
    if (m && !ground.test(all)) issues.push({ severity: "critical", code: "term-added", value: m[0] });
  }
  for (const [token] of plain.matchAll(/(?<![\p{L}\d])(?=[\w/+-]*[A-Z\d][\w/+-]*[A-Z\d])[A-Za-z][A-Za-z\d]*(?:[-/][A-Za-z\d]+)*\+?(?![\p{L}\d])/gu)) {
    if (!/[A-Z].*[A-Z]|[A-Z].*\d|\d.*[A-Z]/.test(token) || COMMON.test(token) || knownAcronym(token, all)) continue;
    // « FDA-approved », « TACI-Fc » : chaque partie est connue.
    if (token.split(/[-/]/).every((p) => !/[A-Z].*[A-Z]|[A-Z].*\d|\d.*[A-Z]/.test(p) || COMMON.test(p) || knownAcronym(p, all))) continue;
    issues.push({ severity: "critical", code: "term-added", value: token });
  }
  return issues;
}
