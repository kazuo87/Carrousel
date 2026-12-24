/**
 * Contrôle du contexte. Un nombre juste au mauvais endroit est une erreur : chaque phrase est comparée aux seules
 * citations qu'elle invoque, pour ses valeurs, ses groupes, son sens et son degré de certitude.
 */
import { extractNumbers, normalizeText, NumberIndex } from "./numbers.js";
import { drugKey } from "./entities.js";

const CONTROL = {
  en: /\b(?:placebo|control(?:s| group| arm)?|comparator|comparison group|chemotherapy|standard(?: of)? care|usual care|reference (?:products?|groups?|biologics?|formulations?|insulins?|\w+(?:mab|cept|stim))|originator|vehicle|untreated)\b/gi,
  fr: /(?:\bplacebo\b|\bgroupe (?:témoin|contrôle|de comparaison|de référence)\b|\btémoins?\b|\bcomparateur\b|\bchimiothérapie\b|\bsoins (?:courants|standards?|habituels)\b|\btraitement (?:standard|habituel|de référence|de comparaison)\b|\b(?:produit|médicament) de référence\b|\bvéhicule\b|\bnon traités?\b)/giu,
  ar: /(?:الوهمي|وهمي|الغفل|مجموعة المقارنة|علاج المقارنة|المجموعة الضابطة|مجموعة التحكم|الضابطة|العلاج الكيميائي|الرعاية (?:المعتادة|القياسية|المعيارية)|العلاج (?:المعتاد|القياسي|المعياري)|المنتج المرجعي|الدواء المرجعي|المرجعي)/gu,
};

const BIOSIMILAR = /\bbio-?similar\w*|\bswitch(?:ed|ing)? (?:group|arm)\b|\bbiosimilaires?\b|(?:ال)?مماثل(?:ات)? (?:ال)?حيوي(?:ة)?|البديل الحيوي/giu;
/** Un mot de comparaison sépare deux groupes : un nom placé avant lui n'appartient pas au nombre placé après. */
const BARRIER = {
  en: /\b(?:versus|vs\.?|compared (?:with|to)|than|and|against|while|whereas|but)\b/i,
  fr: /(?:\bcontre\b|\bversus\b|\bvs\b|\bpar rapport\b|\bcompar\w+|\bque\b|\bet\b|\btandis\b|\balors\b|\bmais\b)/iu,
  ar: /(?:مقابل|مقارنة|بالمقارنة|بينما|في حين|(?:^|\s)و)/u,
};

/** Où chaque groupe est nommé dans un texte. */
function mentions(text, lang, arms) {
  const out = [];
  const keys = arms.flatMap((a) => a.names.map((n) => [a.id, drugKey(n)]));
  const add = (id, m) => {
    const to = m.index + m[0].length;
    if (!out.some((o) => m.index < o.to && to > o.from)) out.push({ id, from: m.index, to });
  };
  // « reference adalimumab » désigne le groupe témoin, pas le traitement étudié : le témoin est lu d'abord.
  if (arms.some((a) => a.control)) for (const m of text.matchAll(CONTROL[lang] ?? CONTROL.en)) add("control", m);
  if (arms.some((a) => a.biosimilar)) for (const m of text.matchAll(BIOSIMILAR)) add("intervention", m);
  for (const m of text.matchAll(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9-]{3,}/g)) {
    const k = drugKey(m[0]);
    const hit = keys.find(([, key]) => k === key || (key.length >= 6 && k.startsWith(key)));
    if (hit) add(hit[0], m);
  }
  return out.sort((a, b) => a.from - b.from);
}

/** Groupe auquel chaque valeur se rapporte, ou null quand la phrase ne le dit pas clairement. */
export function valueGroups(input, lang, arms) {
  if (arms.length < 2) return [];
  const text = normalizeText(input);
  const values = extractNumbers(text, lang).filter((n) => n.unit || n.decimals);
  const marks = mentions(text, lang, arms);
  const barrier = BARRIER[lang] ?? BARRIER.en;
  return values.map((v, i) => {
    const start = v.index;
    const end = v.index + v.raw.length;
    const next = values[i + 1]?.index ?? text.length;
    const prev = i ? values[i - 1].index + values[i - 1].raw.length : 0;
    const stop = text.slice(end, next).search(/[;.](?:\s|$)/);
    const limit = stop < 0 ? next : end + stop;
    const after = marks.find((m) => m.from >= end && m.from < limit && m.from - end < 90 && !barrier.test(text.slice(end, m.from)));
    const before = [...marks].reverse().find((m) => m.to <= start && m.from >= prev && start - m.to < 60 && !barrier.test(text.slice(m.to, start)));
    const da = after ? after.from - end : Infinity;
    const db = before ? start - before.to : Infinity;
    let group = null;
    if (after && before && after.id !== before.id) group = da < db * 0.75 ? after.id : db < da * 0.75 ? before.id : null;
    else group = (after ?? before)?.id ?? null;
    return { value: v.value, unit: v.unit, group };
  });
}

const LEXICON = {
  en: {
    none: /\b(?:no (?:statistically )?(?:significant )?(?:differences?|improvements?|effects?|benefits?|changes?|reductions?|increases?|associations?|evidence)|(?:did|does|do|was|were|is|are|had) not\b|not (?:significantly|statistically|superior|associated)|similar(?:ly)?|comparable|(?:bio-?)?equivalen(?:t|ce)|non-?inferior(?:ity)?|unchanged|failed to)/gi,
    up: /\b(?:increas\w*|rose|rais\w+|higher|greater|improv\w*|prolong\w*|longer|elevat\w*|enhanc\w*|superior\w*|more (?:frequent|common|often|likely|effective))\b/gi,
    down: /\b(?:decreas\w*|reduc\w*|lower\w*|fewer|fell|declin\w*|shorter|smaller|less|diminish\w*|worse\w*|inferior|suppress\w*)\b/gi,
  },
  fr: {
    none: /(?:\baucune? (?:différence|amélioration|effet|bénéfice|changement|réduction|augmentation|association|preuve|signal|nouveau)|\bpas de (?:différence|bénéfice|changement|signal|preuve)|\bn(?:'|’|e )(?:a|ont|est|était|diffère|diffèrent|améliore|réduit|modifie)[^.]{0,12}\bpas\b|\bnon significati\w+|\bsimilaires?|\bcomparables?|\béquivalen\w+|\bnon[- ]inféri\w+|\binchangée?s?|\bvoisine?s?)/giu,
    up: /(?:\baugment\w*|\baccr\w+|\bsupérieure?s?|\bplus (?:élevée?s?|longue?s?|grande?s?|fréquente?s?|importante?s?|efficaces?|souvent)|\bamélior\w*|\bprolong\w*|\ballong\w*|\bhausse|\bdavantage)/giu,
    down: /(?:\bdiminu\w*|\brédui\w*|\bréduction\w*|\bbaiss\w*|\binférieure?s?|(?<!\bau |\bdu |ou )\bmoins\b|\bplus (?:faibles?|courte?s?|bas(?:ses?)?)|\babaiss\w*|\brecul\w*|\bmoindre(?!s carrés))/giu,
  },
  ar: {
    none: /(?:لا (?:يوجد |توجد )?(?:فرق|فروق|اختلاف|دليل|تغير|تغيّر)|لم (?:يكن|تكن|يختلف|تختلف|يُلاحظ|تُلاحظ|يلاحظ|تلاحظ|يحسن|يحسّن|يتحسن|تظهر|يظهر)|دون فرق|غير (?:دال|دالة|معنوي|معنوية)|مماثل|متماثل|متقارب|متشابه|مكافئ|يكافئ|تكافؤ|لا يقل|غير أدنى)/gu,
    up: /(?:زاد|زيادة|يزيد|تزيد|ارتفع|ارتفاع|أعلى|أطول|تحسن|تحسّن|تحسين|حسّن|يحسّن|إطالة|أطال|يطيل|أكبر|أكثر|تفوق|تفوّق|متفوق)/gu,
    down: /(?:انخفض|انخفاض|خفض|خفّض|يخفض|يخفّض|تخفيض|قلّل|قلل|يقلل|يقلّل|تقليل|(?<!على ال)أقل|(?<!غير )أدنى|تراجع|أقصر|نقص|انحسار)/gu,
  },
};

/** Sens d'une phrase : hausse, baisse, absence d'effet. Les tournures négatives sont lues d'abord. */
export function polarity(input, lang) {
  const L = LEXICON[lang] ?? LEXICON.en;
  // « moindres carrés » nomme un calcul, « انخفاض درجة الحرارة » un traitement (l'hypothermie) : pas une baisse.
  let text = normalizeText(input).replace(
    /least[- ]squares?|moindres carrés|المربعات الصغرى|انخفاض (?:في )?درج(?:ة|ات) (?:ال)?حرارة|ضعف (?:ال)?انخفاض الحرارة/giu,
    " ",
  );
  const none = (text.match(L.none) ?? []).length > 0;
  text = text.replace(L.none, " ");
  return { none, up: (text.match(L.up) ?? []).length > 0, down: (text.match(L.down) ?? []).length > 0 };
}

const PEOPLE = {
  en: /^\s+(?:[a-z-]+\s+){0,2}(?:patients|adults|participants|people|children|women|men|subjects|volunteers|individuals)\b/i,
  fr: /^\s+(?:patiente?s|adultes|participante?s|personnes|enfants|femmes|hommes|sujets|volontaires)(?!\p{L})/iu,
  ar: /^\s+(?:مريض|مرضى|بالغ|مشارك|شخص|طفل|امرأة|رجل|متطوع)/u,
};

const CAUSAL = {
  en: /\b(?:caus(?:es?|ed)|prevent(?:s|ed)?|reduc(?:es|ed)|improv(?:es|ed)|protects?|cures?|leads? to|results? in|increas(?:es|ed))\b/i,
  fr: /(?:\bcaus(?:e|ent|é)\b|\bprévien\w+|\bprévenu|\brédui(?:t|sent)\b|\ba réduit\b|\bamélior(?:e|ent|é)\b|\bprotèg\w+|\bguéri\w+|\bentraîn\w+|\bprovoqu\w+|\baugment(?:e|ent)\b)/iu,
  ar: /(?:يسبب|يسبّب|تسبب|يمنع|تمنع|يقلل|يقلّل|تقلل|خفّض|يخفّض|يحسّن|تحسّن من|يحمي|يشفي|يؤدي إلى|تؤدي إلى)/u,
};
const LINKED = {
  en: /\b(?:associat\w+|link\w*|correlat\w+|related to|observ\w+|compared|versus)\b/i,
  fr: /(?:\bassoci\w+|\bliée?s?\b|\blien\b|\bcorrél\w+|\bobserv\w+|\bcompar\w+|\bcontre\b)/iu,
  ar: /(?:ارتبط|ارتباط|يرتبط|ترتبط|مرتبط|علاقة|لوحظ|مقارنة|مقابل)/u,
};

/**
 * @param {{text: string, lang: string, quotes: string[], dossier: object, extra?: string[]}} input
 *   extra : textes toujours admis (titre de l'étude)
 * @returns {Array<{severity: "critical"|"major"|"minor", code: string, value?: string}>}
 */
export function checkSentence({ text, lang, quotes, dossier, extra = [] }) {
  const issues = [];
  if (!quotes.length) return [{ severity: "critical", code: "no-reference" }];
  const index = new NumberIndex([...quotes, ...extra]);
  // Petit nombre écrit en lettres : « one or more letters » pour « ≥ 15 letters » a échappé aux chiffres pendant les essais.
  if (lang === "en")
    for (const m of text.matchAll(/\b(two|three|four|five|six|seven|eight|nine|ten)\b(?! of\b)|\bone or more\b/gi)) {
      const n = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }[m[0].toLowerCase().split(" ")[0]];
      const said = quotes
        .concat(extra)
        .some((q) =>
          new RegExp(
            n === 1
              ? "one or more|at least one|≥ ?1\\b"
              : `\\b${n}\\b|\\b${m[0]}\\b${n === 2 ? "|both|twice|versus|vs|compared|either|pairs?|dual|double" : ""}`,
            "i",
          ).test(q),
        );
      if (!said) issues.push({ severity: "critical", code: "number-absent", value: m[0] });
    }
  for (const n of extractNumbers(text, lang)) {
    const status = index.lookup(n);
    // « 06 » n'est pas un petit nombre anodin : c'est « 0,6 » qui a perdu sa virgule.
    const trivial = !n.unit && n.decimals === 0 && n.value <= 10 && !/^0\d/.test(n.raw);
    const value = n.unit ? `${n.raw} ${n.unit}` : n.raw;
    if (status === "unit") issues.push({ severity: "critical", code: "unit-mismatch", value });
    else if (status === "bare") issues.push({ severity: "major", code: "unit-missing", value });
    else if (status === "absent" && !trivial) issues.push({ severity: "critical", code: "number-absent", value });
    else if (status === "rounded") issues.push({ severity: "major", code: "number-rounded", value });
  }

  // « 52 adultes » quand la source ne connaît 52 que comme une durée : un effectif se lit parmi les nombres sans unité.
  const plain = normalizeText(text);
  for (const n of extractNumbers(plain, lang)) {
    if (n.unit || n.decimals || n.value <= 10 || !PEOPLE[lang].test(plain.slice(n.index + n.raw.length))) continue;
    const same = index.items.filter((x) => x.value === n.value);
    if (same.length && same.every((x) => x.unit)) issues.push({ severity: "critical", code: "unit-mismatch", value: n.raw });
  }

  // Bonne valeur, mauvais groupe : la faute la plus dangereuse d'un résumé d'essai.
  const said = valueGroups(text, lang, dossier.arms);
  // Une durée ou une dose vaut pour toute l'étude : seules comptent les valeurs que la source oppose entre groupes.
  const known = quotes.flatMap((q) => {
    const all = valueGroups(q, "en", dossier.arms).filter((k) => k.group);
    return all.filter((k) => all.some((o) => o.unit === k.unit && o.group !== k.group));
  });
  for (const s of said) {
    if (!s.group) continue;
    const same = known.filter((k) => k.value === s.value && k.group);
    if (same.length && !same.some((k) => k.group === s.group)) issues.push({ severity: "critical", code: "group-swapped", value: String(s.value) });
  }

  // Un traitement ou un groupe que la preuve citée ne mentionne pas élargit la portée du résultat.
  const cited = [...quotes, ...extra].join(" ");
  const present = new Set(mentions(cited, "en", dossier.arms).map((m) => m.id));
  if (dossier.arms.length >= 2 && !extra.length)
    for (const id of new Set(mentions(text, lang, dossier.arms).map((m) => m.id)))
      if (!present.has(id)) issues.push({ severity: "major", code: "group-added", value: dossier.arms.find((a) => a.id === id)?.names[0] ?? id });

  const q = quotes
    .map((x) => polarity(x, "en"))
    .reduce((a, b) => ({ none: a.none || b.none, up: a.up || b.up, down: a.down || b.down }), { none: false, up: false, down: false });
  const s = polarity(text, lang);
  // −0,02 devenu 0,02 inverse un résultat. « Une baisse de 1,4 » pour « −1.4 » reste juste : le mot porte le signe.
  for (const n of extractNumbers(text, lang)) {
    const same = index.items.filter((x) => x.value === n.value);
    if (!same.length) continue;
    const lost = !n.negative && same.every((x) => x.negative) && !s.down;
    const added = n.negative && same.every((x) => !x.negative) && !q.down;
    if (lost || added) issues.push({ severity: "critical", code: "sign-changed", value: n.raw });
  }
  if (q.none && !q.up && !q.down && !s.none && (s.up || s.down)) issues.push({ severity: "critical", code: "null-as-effect" });
  else if (!q.none && ((q.up && !q.down && s.down && !s.up) || (q.down && !q.up && s.up && !s.down)))
    issues.push({ severity: "critical", code: "direction-reversed" });
  else if (!q.none && (q.up || q.down) && s.none && !s.up && !s.down) issues.push({ severity: "critical", code: "effect-as-null" });

  const loose = dossier.study.type === "observational" || (dossier.study.type === "other" && dossier.study.class === "clinical");
  if (loose && CAUSAL[lang]?.test(text) && !LINKED[lang].test(text)) issues.push({ severity: "major", code: "causal-language" });
  return issues;
}
