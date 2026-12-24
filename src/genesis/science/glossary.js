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
  E(/\bremission\b/i, "rémission", /rémission/iu, "هدأة", /هدأة|هدوء|خمود|هجوع|سكون/u, true),
  E(/\brelaps\w*\b/i, "rechute, récurrent", /rechut|récidiv|récurr|poussée/iu, "انتكاس، ناكس", /انتكاس|نكس|ناكس|متكرر|هجم|راجع/u, true),
  E(/\bin vivo\b/i, "in vivo", /in vivo|vivant/iu, "في الجسم الحي (in vivo)", /الجسم|الحي|in vivo/iu, true),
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
  E(/\bbaseline\b/i, "valeur initiale", /./u, "القيمة الأساسية", /./u),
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
  // Ajouts du 24 décembre 2026 : fautes relevées en relisant les dossiers réservés, puis termes voisins du même risque.
  E(
    /(?<!clinically )\bsignificantly\b|(?<!clinically )\bsignificant\b(?= (?:[\w-]+ ){0,3}(?:differen|reduc|increas|improv|decreas|associat|effect|chang|correlat|interact|relation|enrich|declin|gain|greater|lower|higher))/i,
    "significatif, significativement",
    /signific/iu,
    "ذو دلالة إحصائية، بدلالة إحصائية",
    /دلالة|دال|إحصائي|معنوي/u,
    true,
  ),
  E(/\bnon-?squamous\b/i, "non épidermoïde", /non[- ](?:épidermoïde|squameu)/iu, "غير حرشفي", /غير (?:ال)?حرشفي/u, true),
  E(/(?<!non-?)\bsquamous\b/i, "épidermoïde", /épidermoïde|squameu|malpighien/iu, "حرشفي", /حرشفي/u, true),
  E(/\bmelanoma\b/i, "mélanome", /mélanome/iu, "الميلانوما", /ميلانوم|ملانوم|ميلاني/u, true),
  E(/\blymphoma\b/i, "lymphome", /lymphome/iu, "اللمفوما", /لمفوم|ليمفوم/u, true),
  E(/\bleuk(?:a)?emia\b/i, "leucémie", /leucémie/iu, "ابيضاض الدم", /ابيضاض|لوكيميا|سرطان الدم/u, true),
  E(/\bmyeloma\b/i, "myélome", /myélome/iu, "الورم النقوي", /نقوي|نقيي|النخاع|مايلوم/u, true),
  E(/\bindications?\b/i, "indication", /indication/iu, "دواعي الاستعمال", /دواعي|استطباب|داعي/u, true),
  E(/\bsafety profile\b/i, "profil de sécurité", /sécurité|tolérance/iu, "ملف المأمونية", /مأمونية|سلامة|أمان/u, true),
  E(/\bsafety signals?\b/i, "signal de sécurité", /./u, "إشارات تتعلق بالمأمونية", /مأمونية|سلامة|أمان/u, true),
  E(/\b(?:ocular|intraocular) hypertension\b/i, "hypertension oculaire", /ocul/iu, "ارتفاع ضغط العين", /عين|مقلة/u, true),
  E(/\bhypotensi\w+/i, "hypotension", /hypotens/iu, "انخفاض ضغط الدم", /انخفاض|هبوط|نقص/u, true),
  E(/\bhypogly\w+/i, "hypoglycémie", /hypoglyc/iu, "نقص سكر الدم", /نقص|انخفاض|هبوط/u, true),
  E(/\bhypergly\w+/i, "hyperglycémie", /hyperglyc/iu, "فرط سكر الدم", /فرط|ارتفاع/u, true),
  E(/\bhyperparathyroid\w*/i, "hyperparathyroïdie", /hyperparathyro/iu, "فرط نشاط جارات الدرقية", /جارات|جار الدرقية|دريقات/u, true),
  E(
    /\bparathyroid\b/i,
    "parathyroïdien (hormone parathyroïdienne)",
    /parathyro/iu,
    "جارات الدرقية (هرمون جارات الدرقية)",
    /جارات|جار الدرقية|دريقات|الدريقية|PTH/u,
    true,
  ),
  E(/\bhypoparathyroid\w*/i, "hypoparathyroïdie", /hypoparathyro/iu, "قصور جارات الدرقية", /جارات|جار الدرقية|دريقات/u, true),
  E(
    /\bhypo(?:calc|kal|natr|phosph|magnes|albumin)\w+/i,
    "hypo- (taux bas : hypocalcémie, hypokaliémie…)",
    /hypo/iu,
    "نقص (المادة) في الدم",
    /نقص|انخفاض/u,
    true,
  ),
  E(
    /\bhyper(?:calc|kal|natr|phosph|magnes|lipid|cholesterol|triglycerid|uric)\w+/i,
    "hyper- (taux élevé)",
    /hyper/iu,
    "فرط (المادة) في الدم",
    /فرط|ارتفاع/u,
    true,
  ),
  E(/\bgadolinium\b/i, "gadolinium", /gadolinium/iu, "الغادولينيوم", /[غجق]ادولين/u, true),
  E(/\bincretins?\b/i, "incrétine", /incrétin/iu, "الإنكريتين", /[إا]نكر[يـ]?تين/u, true),
  E(/\bisolates?\b/i, "isolat", /isolat|souche/iu, "العزلات", /عزلات|عزلة|معزول/u, true),
  E(
    /\b(?:short reads?|read counts?|sequencing reads?|reads per million)\b/i,
    "lectures de séquençage",
    /lecture/iu,
    "القراءات (قراءات التسلسل)",
    /قراءات|قراءة/u,
    true,
  ),
  E(/\bzeta potential\b/i, "potentiel zêta", /z[êe]ta/iu, "جهد زيتا", /زيتا/u, true),
  E(/\bgelation\b/i, "gélification", /gélification/iu, "التهلّم (gelation)", /تهل|هلام|gelation/iu),
  E(/\bmulti-?drug[- ]resistan\w+/i, "multirésistant", /multi/iu, "مقاوم لأدوية متعددة", /متعدد/u, true),
  E(/\bbispecific\b/i, "bispécifique", /\bbispécifique/iu, "ثنائي النوعية", /ثنائي(?:ة)? (?:ال)?(?:نوعية|تخصص|خصوصية|نوعي)/u, true),
  E(/\bgeometric mean\b/i, "moyenne géométrique", /moyennes? géométriques?/iu, "المتوسط الهندسي", /متوسط(?:ات)? (?:ال)?هندسي/u, true),
  E(/\bmeningococcal\b/i, "à méningocoque", /méningoco/iu, "المكورات السحائية", /مكورات/u, true),
  E(/\bconsolidation\b/i, "consolidation", /consolidation/iu, "التعزيز (consolidation)", /تعزيز|ترسيخ|تثبيت|تصلّ?ب|تكثّ?ف|consolidation/iu, true),
  E(/\bsleep quality\b/i, "qualité du sommeil", /qualité/iu, "جودة النوم", /جودة|نوعية/u, true),
  E(/\bquality of life\b/i, "qualité de vie", /qualité de (?:la )?vie/iu, "جودة الحياة", /جودة|نوعية/u, true),
  E(/\bhistolog\w+/i, "histologie, histologique", /histolog|anatomopatho/iu, "النمط النسيجي (نسيجي)", /نسيج|أنسجة/u),
  E(/\bstroke\b/i, "accident vasculaire cérébral (AVC)", /AVC|accidents? vasculaires?|infarctus cérébr/iu, "السكتة الدماغية", /سكت/u, true),
  E(/\bmyocardial infarction\b/i, "infarctus du myocarde", /infarctus/iu, "احتشاء عضلة القلب", /احتشاء/u, true),
  E(/\batrial fibrillation\b/i, "fibrillation atriale", /fibrillation/iu, "الرجفان الأذيني", /رجفان/u, true),
  E(/\bsepsis\b/i, "sepsis", /sepsis|septi/iu, "الإنتان", /[إا]نتان|تعفن|خمج/u, true),
  E(/\btuberculosis\b/i, "tuberculose", /tuberculose/iu, "السل", /سل(?!\p{L})|درن/u, true),
  E(/\bneutropenia\b/i, "neutropénie", /neutropénie/iu, "قلة العدلات", /عدلات/u, true),
  E(/\bthrombocytopenia\b/i, "thrombopénie", /thrombop|thrombocytop/iu, "قلة الصفيحات", /صفيحات|صفائح/u, true),
  E(/\ban(?:a)?emia\b/i, "anémie", /anémie/iu, "فقر الدم", /فقر|أنيميا/u, true),
  E(/\bneurotoxicity\b/i, "neurotoxicité", /neurotox/iu, "السمية العصبية", /عصبي/u, true),
  E(/\brefractory\b/i, "réfractaire", /réfractaire|résistant/iu, "معنّد على العلاج", /معنّ?د|مقاوم|مستعص/u, true),
  E(/\brecurrent\b/i, "récidivant, récurrent", /récidiv|récurren|rechut/iu, "ناكس (متكرر)", /ناكس|نكس|متكرر|راجع|عائد/u, true),
  E(/\bvaccin\w+/i, "vaccin", /vaccin/iu, "لقاح", /لقاح|تطعيم|تلقيح/u, true),
  E(/\bconditioning\b/i, "conditionnement", /conditionnement/iu, "التهيئة (conditioning)", /تهيئة|تحضير|تكييف/u, true),
  E(/\binhibitors?\b/i, "inhibiteur", /inhibiteur|\bi[A-Z]/iu, "مثبط", /مثبّ?ط|مضاد|مانع/u, true),
  E(/\boriginator\b/i, "produit de référence", /référence|princeps|origin(?:e|al)/iu, "المنتج المرجعي الأصلي", /مرجعي|أصلي|الأصل/u, true),
  E(/\bregimens?\b/i, "schéma thérapeutique", /schéma|protocole|traitement|posolog/iu, "نظام علاجي", /نظام|نظم|أنظمة|بروتوكول|خطة/u, true),
  E(
    /\bupper (?:limit |bound )?(?:of the )?9[05]% (?:CI|confidence)/i,
    "borne supérieure de l'IC à 95 %",
    /borne|limite/iu,
    "الحد الأعلى لفاصل الثقة",
    /الحد/u,
    true,
  ),
  E(
    /\blower (?:limit |bound )?(?:of the )?9[05]% (?:CI|confidence)/i,
    "borne inférieure de l'IC à 95 %",
    /borne|limite/iu,
    "الحد الأدنى لفاصل الثقة",
    /الحد/u,
    true,
  ),
  E(
    /\bculture positivity\b/i,
    "positivité de la culture",
    /cultures? positives?|positivité (?:de|des) (?:la )?cultures?|en culture/iu,
    "إيجابية المزرعة",
    /مزرعة|زراعة|مزارع/u,
    true,
  ),
  E(/\breal-world\b/i, "en vie réelle", /réel/iu, "في الممارسة الفعلية", /واقع|فعلي|حقيقي/u, true),
  E(/\bincremental\b/i, "supplémentaire (incrémental)", /./u, "إضافي", /./u),
  E(
    /\bMRAs?\b|\bmineralocorticoid receptor antagonists?\b/,
    "antagonistes des récepteurs des minéralocorticoïdes (ARM)",
    /minéralocortic|\bARM\b|\bMRAs?\b/u,
    "مضادات مستقبلات القشرانيات المعدنية (MRA)",
    /MRA|المعدني|ألدوستيرون/u,
    true,
  ),
  E(
    /\bHFmrEF\b/,
    "HFmrEF (fraction d'éjection légèrement réduite)",
    /HFmrEF|légèrement (?:réduite|diminuée|altérée)|ICFEmr|ICFElr/u,
    "HFmrEF",
    /HFmrEF|قليل|طفيف/u,
    true,
  ),
  E(/\bHFpEF\b/, "HFpEF (fraction d'éjection préservée)", /HFpEF|préservée|conservée|ICFEp/u, "HFpEF", /HFpEF|محفوظ|الحفاظ/u, true),
  E(/\bnotabl[ey]\b/i, "notable", /./u, "ملحوظ", /./u),
  E(/\bmarkedly\b/i, "nettement", /./u, "بشكل ملحوظ", /./u),
  E(/\btrend(?:s|ed|ing)?\b/i, "tendance", /./u, "اتجاه", /./u),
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
  // En français, ICFEr veut dire « réduite » et ARA « antagoniste de l'angiotensine » : deux faux amis de HFmrEF et de MRA.
  ["HFrEF", { en: /\bHFrEF\b|(?<!mildly )reduced ejection/i, fr: /\bICFEr\b/u, ar: /(?!)/u }],
  ["ARB", { en: /angiotensin|\bARBs?\b|\bARA\b/i, fr: /\bARA(?:[ -]?II)?\b/u, ar: /(?!)/u }],
  ["diet", { en: /\bdiet|\bfood|nutrition|\bscheme|\bplan\b/i, fr: /\brégimes?\b/iu, ar: /حمية/u }],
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
