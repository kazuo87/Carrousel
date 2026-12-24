import { NULL_RESULT } from "./evidence.js";

/**
 * Fiche factuelle trilingue, composée par règles à partir du dossier de preuves. C'est le mode sans modèle : aucune
 * phrase du résumé n'y est présentée comme une rédaction, et chaque valeur vient d'un champ vérifiable.
 */
const T = {
  study: {
    meta: ["Méta-analyse", "Meta-analysis", "تحليل تلوي"],
    systematic: ["Revue systématique", "Systematic review", "مراجعة منهجية"],
    rct: ["Essai contrôlé randomisé", "Randomised controlled trial", "تجربة معشّاة مضبوطة"],
    trial: ["Essai clinique", "Clinical trial", "تجربة سريرية"],
    regulatory: ["Décision réglementaire", "Regulatory decision", "قرار تنظيمي"],
    observational: ["Étude observationnelle", "Observational study", "دراسة رصدية"],
    case: ["Cas clinique", "Case report", "تقرير حالة"],
    vivo: ["Étude préclinique chez l'animal", "Preclinical animal study", "دراسة قبل سريرية على الحيوان"],
    vitro: ["Étude préclinique in vitro", "Preclinical in vitro study", "دراسة قبل سريرية في المختبر"],
    silico: ["Modélisation informatique", "Computational study", "نمذجة حاسوبية"],
    review: ["Revue de littérature", "Literature review", "مراجعة أدبيات"],
    protocol: ["Protocole d'étude", "Study protocol", "بروتوكول دراسة"],
    other: ["Étude", "Study", "دراسة"],
  },
  phase: ["de phase {x}", "phase {x}", "من المرحلة {x}"],
  double: ["en double aveugle", "double-blind", "مزدوجة التعمية"],
  single: ["en simple aveugle", "single-blind", "أحادية التعمية"],
  open: ["en ouvert", "open-label", "مفتوحة التسمية"],
  multicentre: ["multicentrique", "multicentre", "متعددة المراكز"],
  n: ["{x} participants", "{x} participants", "{x} مشاركًا"],
  control: {
    placebo: ["placebo", "placebo", "الدواء الوهمي"],
    chemotherapy: ["chimiothérapie", "chemotherapy", "العلاج الكيميائي"],
    standard: ["traitement standard", "standard care", "العلاج القياسي"],
    reference: ["produit de référence", "reference product", "المنتج المرجعي"],
    vehicle: ["véhicule", "vehicle", "المادة الحاملة"],
    control: ["groupe témoin", "control group", "المجموعة الضابطة"],
  },
  biosimilar: ["biosimilaire", "biosimilar", "المماثل الحيوي"],
  versus: ["contre", "versus", "مقابل"],
  measure: {
    HR: ["Rapport de risque instantané", "Hazard ratio", "نسبة الخطر"],
    OR: ["Rapport de cotes", "Odds ratio", "نسبة الأرجحية"],
    RR: ["Risque relatif", "Risk ratio", "الخطر النسبي"],
    IRR: ["Rapport des taux d'incidence", "Incidence rate ratio", "نسبة معدلات الحدوث"],
    MD: ["Différence moyenne", "Mean difference", "متوسط الفرق"],
    SMD: ["Différence moyenne standardisée", "Standardised mean difference", "متوسط الفرق المعياري"],
  },
  ci: ["IC à {l} % : {a} à {b}", "{l}% CI: {a} to {b}", "فترة ثقة {l}%: من {a} إلى {b}"],
  heading: {
    design: ["L'étude", "The study", "الدراسة"],
    results: ["Résultats chiffrés", "Reported figures", "النتائج الرقمية"],
    limits: ["Les limites", "Limitations", "الحدود"],
    funding: ["Financement et liens d'intérêts", "Funding and interests", "التمويل والمصالح"],
  },
  endpoint: [
    "Critère principal, dans les termes des auteurs : « {x} ».",
    "Primary endpoint, in the authors' words: “{x}”.",
    "المعيار الرئيسي بعبارة المؤلفين: «{x}».",
  ],
  population: ["Population, dans les termes des auteurs : « {x} ».", "Population, in the authors' words: “{x}”.", "الفئة المدروسة بعبارة المؤلفين: «{x}»."],
  duration: ["Durée indiquée : {x}.", "Reported duration: {x}.", "المدة المذكورة: {x}."],
  registered: ["Enregistrement : {x}.", "Registration: {x}.", "رقم التسجيل: {x}."],
  nullResult: [
    "Les auteurs rapportent aussi une absence de différence ou un critère non atteint : preuve {x}.",
    "The authors also report no difference or an endpoint not met: evidence {x}.",
    "يذكر المؤلفون أيضًا عدم وجود فرق أو عدم بلوغ معيار: الدليل {x}.",
  ],
  noResults: [
    "Le résumé ne donne aucune comparaison chiffrée exploitable par règles.",
    "The abstract gives no numerical comparison that rules can extract.",
    "لا يقدّم الملخص مقارنة رقمية يمكن استخراجها آليًا.",
  ],
  see: ["Phrase d'origine : preuve {x}.", "Original sentence: evidence {x}.", "الجملة الأصلية: الدليل {x}."],
  funded: ["Financement déclaré : {x}.", "Declared funding: {x}.", "التمويل المعلن: {x}."],
  notDeclared: [
    "Le financement et les liens d'intérêts ne figurent pas dans la notice.",
    "Funding and interests are not stated in the record.",
    "لم يُذكر التمويل ولا تضارب المصالح في السجل.",
  ],
  label: [
    "Fiche factuelle composée par règles, sans modèle d'IA.",
    "Fact sheet composed by rules, without an AI model.",
    "بطاقة وقائع أُعدّت بقواعد محددة دون نموذج ذكاء اصطناعي.",
  ],
  image: ["Composition graphique : {x}", "Graphic composition: {x}", "تكوين بياني: {x}"],
  limit: {
    "abstract-only": [
      "Cette lecture repose sur le résumé seul, pas sur le texte intégral.",
      "This reading relies on the abstract only, not the full text.",
      "تستند هذه القراءة إلى الملخص وحده لا إلى النص الكامل.",
    ],
    preclinical: [
      "Les résultats sont précliniques : ils ne disent rien de l'effet chez l'être humain.",
      "The results are preclinical: they say nothing about the effect in humans.",
      "النتائج قبل سريرية ولا تدل على الأثر لدى الإنسان.",
    ],
    observational: [
      "L'étude est observationnelle : elle décrit une association, pas une relation de cause à effet.",
      "The study is observational: it describes an association, not cause and effect.",
      "الدراسة رصدية: تصف ارتباطًا لا علاقة سببية.",
    ],
    review: [
      "Il s'agit d'une revue de littérature, pas de données nouvelles.",
      "This is a literature review, not new data.",
      "هذه مراجعة أدبيات وليست بيانات جديدة.",
    ],
    case: [
      "Un cas isolé ne permet aucune conclusion de fréquence.",
      "A single case allows no conclusion about frequency.",
      "لا تسمح حالة منفردة باستنتاج معدل الحدوث.",
    ],
    "small-sample": ["L'effectif est faible.", "The sample is small.", "حجم العينة صغير."],
    "open-label": [
      "L'essai est en ouvert : patients et soignants connaissaient le traitement.",
      "The trial is open-label: patients and staff knew the treatment.",
      "التجربة مفتوحة التسمية: كان المرضى والطاقم على علم بالعلاج.",
    ],
    "no-control": ["Le résumé ne mentionne pas de répartition au hasard.", "The abstract does not mention randomisation.", "لا يذكر الملخص توزيعًا عشوائيًا."],
    interim: ["Il s'agit d'une analyse intermédiaire.", "This is an interim analysis.", "هذا تحليل مرحلي."],
    "post-hoc": [
      "Une partie des analyses est secondaire ou exploratoire.",
      "Some analyses are secondary or exploratory.",
      "بعض التحليلات ثانوية أو استكشافية.",
    ],
    preprint: [
      "Ce travail est une prépublication, non encore évaluée par des pairs.",
      "This work is a preprint, not yet peer reviewed.",
      "هذا العمل نسخة أولية لم تخضع بعد لمراجعة الأقران.",
    ],
  },
};
const LANGS = ["fr", "en", "ar"];
const pickFor = (lang) => {
  const i = LANGS.indexOf(lang);
  return (row, params = {}) => row[i].replace(/\{(\w)\}/g, (_, k) => params[k] ?? "");
};

/** Nombre dans l'usage de la langue, sans jamais changer sa valeur ni ses décimales. */
export function number(n, lang) {
  const [int, dec] = String(n).split(".");
  const sign = int.startsWith("-") ? "−" : "";
  const digits = int.replace("-", "");
  const grouped = digits.length >= 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, lang === "fr" ? "\u202f" : ",") : digits;
  return `${sign}${grouped}${dec ? `${lang === "fr" ? "," : "."}${dec}` : ""}`;
}
const UNIT = {
  fr: { "%": "\u00a0%", months: " mois", month: " mois", weeks: " semaines", week: " semaines", days: " jours", day: " jours", years: " ans", year: " ans" },
  en: { "%": "%" },
  ar: { "%": "%", months: " شهرًا", month: " شهرًا", weeks: " أسبوعًا", week: " أسبوعًا", days: " يومًا", day: " يومًا", years: " سنة", year: " سنة" },
};
/** Accord arabe : 3 à 10 au pluriel, au-delà au singulier de spécification. */
const AR_UNIT = {
  day: ["يوم", "يومان", "أيام", "يومًا"],
  week: ["أسبوع", "أسبوعان", "أسابيع", "أسبوعًا"],
  month: ["شهر", "شهران", "أشهر", "شهرًا"],
  year: ["سنة", "سنتان", "سنوات", "سنة"],
};
export function arabicUnit(value, unit) {
  const forms = AR_UNIT[unit.replace(/s$/, "")];
  if (!forms) return null;
  const n = Math.floor(Math.abs(value));
  return forms[n === 1 ? 0 : n === 2 && Number.isInteger(value) ? 1 : n % 100 >= 3 && n % 100 <= 10 ? 2 : 3];
}
const FR_ONE = { weeks: " semaine", days: " jour", years: " an" };
export const quantity = (value, unit, lang) => {
  const many = `${unit.replace(/s$/, "")}s`;
  if (lang === "ar" && arabicUnit(value, unit)) return `${number(value, lang)} ${arabicUnit(value, unit)}`;
  if (lang === "fr" && Math.abs(value) < 2 && FR_ONE[many]) return `${number(value, lang)}${FR_ONE[many]}`;
  if (lang === "en" && Math.abs(value) === 1) return `${number(value, lang)} ${unit.replace(/s$/, "")}`;
  return plainQuantity(value, unit, lang);
};
const plainQuantity = (value, unit, lang) => `${number(value, lang)}${UNIT[lang][unit] ?? (unit === "%" ? "%" : ` ${unit}`)}`;

const cut = (s, words = 26) => {
  const w = s.split(/\s+/);
  return w.length > words ? `${w.slice(0, words).join(" ")}…` : s;
};
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

/** Une ligne exacte sur la nature de l'étude : « Essai contrôlé randomisé de phase 3, en double aveugle, 612 participants. » */
export function studyLine(d, lang) {
  const t = pickFor(lang);
  const head = [t(T.study[d.study.type] ?? T.study.other), d.study.phase ? t(T.phase, { x: d.study.phase }) : null];
  if (lang === "en" && head[1]) head.splice(0, 2, `${head[1][0].toUpperCase()}${head[1].slice(1)} ${lower(head[0])}`);
  const parts = [
    head.filter(Boolean).join(" "),
    d.study.blinding ? t(T[d.study.blinding]) : null,
    d.study.multicentre ? t(T.multicentre) : null,
    d.population.n ? t(T.n, { x: number(d.population.n, lang) }) : null,
  ].filter(Boolean);
  return `${parts.join(lang === "ar" ? "، " : ", ")}.`;
}

export function limitationNotes(d, lang) {
  const t = pickFor(lang);
  return {
    heading: t(T.heading.limits),
    sentences: d.limitations.filter((c) => T.limit[c]).map((c) => t(T.limit[c])),
    imageAlt: t(T.image, { x: d.drugs[0] ?? t(T.study[d.study.type] ?? T.study.other) }),
  };
}

function armName(arm, lang, t) {
  if (!arm) return null;
  if (arm.biosimilar) return t(T.biosimilar);
  if (arm.control) return t(T.control[arm.control]);
  return arm.names.join(" + ") || null;
}

function resultLine(r, d, lang, t) {
  if (r.kind === "effect") {
    const ci = r.ci ? t(T.ci, { l: number(r.ci.level, lang), a: number(r.ci.low, lang), b: number(r.ci.high, lang) }) : null;
    const p = r.p ? `p ${r.p.replace(/([\d.]+)/, (x) => (lang === "fr" ? x.replace(".", ",") : x))}` : null;
    const inside = [ci, p].filter(Boolean).join(lang === "ar" ? "؛ " : lang === "fr" ? " ; " : "; ");
    return `${t(T.measure[r.measure])}${lang === "fr" ? " : " : ": "}${number(r.value, lang)}${inside ? ` (${inside})` : ""}.`;
  }
  const side = (i) => {
    const group = r.groups?.find((g) => g.value === r.values[i])?.group;
    const name = group
      ? armName(
          d.arms.find((a) => a.id === group),
          lang,
          t,
        )
      : null;
    return `${quantity(r.values[i], r.unit, lang)}${name ? ` (${name})` : ""}`;
  };
  const label = r.measure ? t(["« {x} » : ", "“{x}”: ", "«{x}»: "], { x: r.measure }) : "";
  return `${label}${side(0)} ${t(T.versus)} ${side(1)}.`;
}

/** Titre court, sans reprendre celui de la publication. */
export function sheetTitle(d, topicLabel, lang) {
  const t = pickFor(lang);
  const [a, b] = [
    armName(
      d.arms.find((x) => x.id === "intervention"),
      lang,
      t,
    ),
    armName(
      d.arms.find((x) => x.id === "control"),
      lang,
      t,
    ),
  ];
  const molecule = d.drugs.slice(0, 2).join(" + ");
  const subject =
    a && b
      ? `${d.arms[0].biosimilar && molecule ? `${molecule}${lang === "ar" ? "، " : ", "}` : ""}${a} ${t(T.versus)} ${b}`
      : molecule || d.targets[0] || topicLabel;
  const study = lower(t(T.study[d.study.type] ?? T.study.other));
  return `${subject}${lang === "fr" ? " : " : ": "}${study}`;
}

/** @returns {object} contenu d'article, au format commun */
export function factSheet(d, topic, lang) {
  const t = pickFor(lang);
  const design = [studyLine(d, lang)];
  if (d.population.text) design.push(t(T.population, { x: cut(d.population.text, 20) }));
  if (d.endpoint) design.push(t(T.endpoint, { x: cut(d.endpoint, 24) }));
  if (d.duration) design.push(t(T.duration, { x: quantity(d.duration.value, `${d.duration.unit}s`, lang) }));
  if (d.study.registration.length) design.push(t(T.registered, { x: d.study.registration.join(", ") }));
  const lines = d.results.slice(0, 5).map((r) => ({ line: resultLine(r, d, lang, t), ref: r.assertion }));
  const results = lines.length ? lines.map((l) => `${l.line}${l.ref ? ` ${t(T.see, { x: l.ref })}` : ""}`).join("\n") : t(T.noResults);
  // Un résultat nul n'est jamais passé sous silence, même s'il ne se réduit pas à une paire de chiffres.
  const nulls = d.assertions.filter((a) => NULL_RESULT.test(a.quote)).map((a) => a.id);
  const { sentences, imageAlt } = limitationNotes(d, lang);
  const money = d.funding ? t(T.funded, { x: d.funding.slice(0, 4).join(" ; ") }) : t(T.notDeclared);
  return {
    title: sheetTitle(d, topic.label[lang] ?? topic.label.en, lang),
    dek: t(T.label),
    summary: studyLine(d, lang),
    sections: [
      { heading: t(T.heading.design), content: design.join("\n") },
      { heading: t(T.heading.results), content: nulls.length ? `${results}\n${t(T.nullResult, { x: nulls.slice(0, 3).join(", ") })}` : results },
      { heading: t(T.heading.limits), content: sentences.join(" ") },
      { heading: t(T.heading.funding), content: money },
    ],
    keyPoints: [...lines.slice(0, 3).map((l) => l.line), ...(lines.length < 2 ? [studyLine(d, lang)] : []), sentences[0]].slice(0, 4),
    tags: [...d.drugs, ...d.targets, ...d.diseases].slice(0, 6),
    imageAlt,
  };
}
