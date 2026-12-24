/**
 * Terminologie imposée. Chaque entrée donne le terme attendu en français et en arabe, et ce qui est accepté à la
 * relecture. Les entrées « strictes » changent le sens scientifique si elles sont mal rendues : une médiane n'est pas
 * une moyenne, une souris n'est pas un rat.
 */
const E = (en, fr, frOk, ar, arOk, strict = false) => ({ en, fr, frOk, ar, arOk, strict });

export const GLOSSARY = [
  E(/\bmedian\b/i, "médiane", /\bmédian/iu, "وسيط (الوسيط)", /وسيط|وسطي|الناصف/u, true),
  E(
    /\bhazard ratio\b/i,
    "rapport de risque instantané (HR)",
    /risque instantané|hazard ratio|\bHR\b|rapport des? risques?/iu,
    "نسبة الخطر (HR)",
    /نسبة (?:ال)?(?:خطر|خطورة|مخاطر|مخاطرة)|\bHR\b/u,
    true,
  ),
  E(
    /\bodds ratio\b/i,
    "rapport de cotes (OR)",
    /rapport de cotes|odds ratio|\bOR\b/u,
    "نسبة الأرجحية (OR)",
    /نسبة (?:ال)?(?:أرجحية|احتمالات|الاحتمالات)|\bOR\b/u,
    true,
  ),
  E(/\b(?:mouse|mice|murine)\b/i, "souris", /\bsouris|murin/iu, "فئران", /فئران|فأر|الفأر/u, true),
  E(/\brats?\b/i, "rat", /\brats?\b/iu, "جرذان", /جرذ|جرذان/u, true),
  E(/\b(?:monkeys?|macaques?|primates?)\b/i, "singe, macaque", /singe|macaque|primate/iu, "قرود المكاك", /قرد|قرود|قردة|مكاك|رئيسيات/u, true),
  E(/\bnon-?inferior/i, "non-infériorité", /non[- ]inféri/iu, "عدم الدونية", /عدم (?:ال)?دونية|غير أدنى|لا يقل|ليس أدنى|غير دونية/u, true),
  E(/\bagonists?\b|\bGLP-1 ?RAs?\b/i, "agoniste", /agoniste|GLP-1 ?RAs?\b/iu, "ناهض (ناهضات)", /ناهض|منبّه|منبه|محفّز|محفز|GLP-1 ?RAs?\b/u, true),
  E(/\bantagonists?\b/i, "antagoniste", /antagoniste/iu, "مناهض (مناهضات)", /مضاد|مناهض|حاصر|مثبط/u, true),
  E(/\bsuicid\w+ ideation|suicidal thoughts\b/i, "idées suicidaires", /(?:idées?|idéations?|pensées?) suicidaires?/iu, "أفكار انتحارية", /أفكار|تفكير/u, true),
  E(/\bsham\b/i, "traitement simulé", /simul|factice|fictif/iu, "علاج صوري", /صوري|وهمي|كاذب/u, true),
  E(/\brelative risk|risk ratio\b/i, "risque relatif (RR)", /risque relatif|rapport de risques?|\bRR\b/iu, "الخطر النسبي (RR)", /نسبي|نسبة|\bRR\b/u),
  E(/\bbinge[- ]eating\b/i, "hyperphagie boulimique", /hyperphagie|boulimi/iu, "نهم الطعام", /نهم|شره/u),
  E(/\bvisual acuity\b/i, "acuité visuelle", /acuité/iu, "حدة البصر", /حدة/u),
  E(/\bremission\b/i, "rémission", /rémission/iu, "هدأة", /هدأة|هدوء|خمود|هجوع/u),
  E(/\brelapse\w*\b/i, "rechute", /rechut|récidiv/iu, "انتكاس", /انتكاس|نكس/u),
  E(/\bin vitro\b/i, "in vitro", /in vitro|en laboratoire|culture/iu, "في المختبر (in vitro)", /المختبر|مختبر|in vitro/iu, true),
  E(/\bplacebo\b/i, "placebo", /placebo/iu, "دواء وهمي", /وهمي|الغفل|بلاسيبو/u, true),
  E(
    /\bbiosimilars?\b/i,
    "biosimilaire",
    /biosimilaire/iu,
    "مماثل حيوي",
    /مماثل(?:ات|ة)? (?:ال)?حيوي|(?:ال)?بيولوجي(?:ة)? (?:ال)?مماثل|حيوي(?:ة)? مماثل|البدائل الحيوية|بديل حيوي/u,
    true,
  ),
  E(/\bpercentage points?\b/i, "points de pourcentage", /points? de pourcentage|points?/iu, "نقطة مئوية", /نقاط? مئوي|نقطة مئوية/u),
  E(/\brandomi[sz]ed\b/i, "randomisé", /randomis|tirage au sort|au hasard/iu, "موزّعون عشوائيًا، تجربة معشّاة", /عشوائي|معشّا|معشا/u),
  E(/\bdouble-?blind/i, "en double aveugle", /double aveugle|double insu/iu, "مزدوج التعمية", /تعمية/u),
  E(/\boverall survival\b/i, "survie globale", /survie globale/iu, "البقاء الإجمالي على قيد الحياة", /البقاء|النجاة/u),
  E(/\bprogression-free survival\b/i, "survie sans progression", /survie sans progression/iu, "البقاء دون تقدّم المرض", /البقاء/u),
  E(/\badverse events?\b/i, "événements indésirables", /ind[ée]sirables?/iu, "أحداث ضائرة", /ضائر|ضارة|ضار|جانبي/u),
  E(/\bhalf-?life\b/i, "demi-vie", /demi-vie/iu, "عمر النصف", /عمر النصف|نصف العمر/u),
  E(/\bconfidence interval\b/i, "intervalle de confiance", /intervalle de confiance|\bIC\b/u, "فترة الثقة", /ثقة/u),
  E(/\bprimary (?:end ?point|outcome)\b/i, "critère principal", /critère/iu, "نقطة النهاية الأولية", /النهاية|الأولي|الرئيسي/u),
  E(/\bresponse rate\b/i, "taux de réponse", /taux de réponse/iu, "معدل الاستجابة", /الاستجابة|استجابة/u),
  E(/\bbaseline\b/i, "début de l'étude", /./u, "بداية الدراسة", /./u),
  E(/\bopen-label\b/i, "en ouvert", /./u, "مفتوحة التسمية", /./u),
  E(/\b(?:un)?blind(?:ed|ing)\b(?!-)/i, "en aveugle", /aveugle|insu\b/iu, "تعمية (معمّاة)", /تعمية|معمّ|معمى|معماة/u, true),
  E(/\bcravings?\b/i, "envie irrépressible (craving)", /./u, "التوق الشديد", /./u),
  E(/\babstinen\w+/i, "abstinence", /./u, "الامتناع", /./u),
  E(/\btolerab\w+|well[- ]tolerated\b/i, "bien toléré, tolérance", /./u, "جيد التحمّل، التحمّل", /./u),
  E(/\bsafety\b/i, "sécurité d'emploi", /./u, "المأمونية", /./u),
  E(/\befficacy\b/i, "efficacité", /./u, "الفعالية", /./u),
  E(/\bretrospective\b/i, "rétrospective", /./u, "بأثر رجعي", /./u),
  E(/\bprospective\b/i, "prospective", /./u, "استباقية", /./u),
  E(/\bmetastatic\b/i, "métastatique", /./u, "نقيلي", /./u),
  E(/\bmutations?\b/i, "mutation", /./u, "طفرة", /./u),
  E(/\bsustained[- ]release\b/i, "libération prolongée", /./u, "تحرّر مديد", /./u),
  E(/\bnanoparticles?\b/i, "nanoparticules", /./u, "جسيمات نانوية", /./u),
  E(/\bbioequivalen\w+/i, "bioéquivalence", /bio-?équivalen/iu, "تكافؤ حيوي", /تكافؤ/u),
  E(/\bpharmacokinetics?\b/i, "pharmacocinétique", /./u, "الحرائك الدوائية", /./u),
  E(/\bpharmacodynamics?\b/i, "pharmacodynamie", /./u, "الديناميكا الدوائية", /./u),
  E(/\bantisense\b/i, "antisens", /antisens/iu, "مضاد للتعبير", /./u),
  E(/\bsuprachoroidal\b/i, "suprachoroïdien", /./u, "فوق المشيمية", /المشيمي/u, true),
  E(/\bmacular edema\b/i, "œdème maculaire", /./u, "وذمة البقعة", /./u),
  E(/\bpropensity score\b/i, "score de propension", /./u, "درجة الميل", /./u),
  E(/\bantibody[- ]drug conjugates?\b|\bADCs?\b/i, "conjugués anticorps-médicament (ADC)", /conjugué|ADC/u, "مقترنات الأجسام المضادة بالأدوية (ADC)", /./u),
  E(/\bcheckpoint inhibitors?\b/i, "inhibiteurs de points de contrôle immunitaires", /./u, "مثبطات نقاط التفتيش المناعية", /./u),
  E(/\badjuvant\b/i, "adjuvant", /./u, "مساعد", /./u),
  E(/\bdose-?response\b/i, "dose-réponse", /./u, "الجرعة والاستجابة", /./u),
  E(/\bimmunogenicity\b/i, "immunogénicité", /immunog[ée]n/iu, "الاستمناع", /مناع|استمناع/u),
  E(/\bbiologics?\b/i, "biothérapie", /./u, "دواء بيولوجي", /./u),
  E(/\bmeta-analysis\b/i, "méta-analyse", /méta-?analyse/iu, "تحليل تلوي", /تلوي|تجميعي|ميتا/u),
  E(/\bcohort\b/i, "cohorte", /cohorte/iu, "مجموعة أترابية", /./u),
  E(/\bclearance\b/i, "clairance", /./u, "تصفية", /./u),
  E(/\bstapled peptides?\b/i, "peptide agrafé", /./u, "ببتيد مدبّس", /./u),
];
const EXCLUSIVE = [
  ["mouse", { en: /\b(?:mouse|mice|murine)\b/i, fr: /\bsouris\b/iu, ar: /فئران|الفأر/u }],
  ["rat", { en: /\brats?\b/i, fr: /\brats?\b/iu, ar: /جرذ/u }],
  ["mean", { en: /\b(?:mean|average)\b/i, fr: /\bmoyenne?s?\b/iu, ar: /متوسط|المتوسط/u }],
  ["median", { en: /\bmedian\b/i, fr: /\bmédian/iu, ar: /وسيط/u }],
  [
    "antagonist",
    {
      en: /\bantagonist|\banti-|\bantibod|\bblock|\binhibit|\bantimicrob|\bantibiot|\bantivir|\bantifung|\bantagoni|\bagainst|\badverse/i,
      fr: /\bantagoniste/iu,
      ar: /(?:مضاد|مناهض|حاصر)(?:ات)? (?:ال)?مستقبل/u,
    },
  ],
  ["antigène", { en: /\bantigen|\bneoantigen/i, fr: /\bantigènes?/iu, ar: /مستضد/u }],
  ["placebo", { en: /\bplacebo\b/i, fr: /\bplacebo\b/iu, ar: /وهمي/u }],
  ["hazard", { en: /\bhazard ratio\b/i, fr: /risque instantané|hazard ratio/iu, ar: /نسبة (?:ال)?(?:خطر|خطورة)/u }],
  ["odds", { en: /\bodds ratio\b/i, fr: /rapport de cotes|odds ratio/iu, ar: /الأرجحية/u }],
];

/** Termes à imposer pour ces phrases, prêts pour la consigne de traduction. */
export function termsFor(sentences, lang) {
  const text = sentences.join("\n");
  return GLOSSARY.filter((g) => g.en.test(text)).map((g) => `${text.match(g.en)[0].toLowerCase()} = ${g[lang]}`);
}

/**
 * Compare les termes d'une phrase à sa référence anglaise (preuves pour l'article maître, phrase maître pour une traduction).
 * @returns {Array<{severity: "critical"|"major", code: string, value: string}>}
 */
export function checkTerms({ text, lang, reference, translation }) {
  const issues = [];
  if (translation)
    for (const g of GLOSSARY)
      if (g.strict && g.en.test(reference) && !g[`${lang}Ok`].test(text))
        issues.push({ severity: "critical", code: "term-lost", value: `${reference.match(g.en)[0].toLowerCase()} = ${g[lang]}` });
  for (const [, re] of EXCLUSIVE)
    if (re[lang].test(text) && !re.en.test(reference)) {
      // Un inhibiteur ou un bloqueur est légitimement rendu par « مضاد ».
      // متوسط sert aussi à dire « modéré » ou « intermédiaire » : on ne l'oppose qu'à une médiane.
      if (lang !== "en" && re.en.source.includes("mean") && !/\bmedian\b/i.test(reference)) continue;
      issues.push({ severity: "critical", code: "term-added", value: text.match(re[lang])[0] });
    }
  return issues;
}
