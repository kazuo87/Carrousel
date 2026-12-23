/** Articles fidèles écrits à la main dans les trois langues, en style de rédaction, pour trois résumés de la fixture. */
const art = (title, summary, sections, keyPoints) => ({
  title,
  dek: "",
  summary,
  sections: sections.map(([heading, content]) => ({ heading, content })),
  keyPoints,
});
export const FAITHFUL = {
  40000001: {
    drugs: ["adalimumab"],
    fr: art(
      "Adalimumab : passer au biosimilaire ABP 501 ne change ni l'efficacité ni la tolérance",
      "Dans la polyarthrite rhumatoïde, un essai chez 526 adultes montre qu'un seul changement vers le biosimilaire ABP 501 est équivalent à la poursuite du produit de référence sur 52 semaines.",
      [
        [
          "Pourquoi cette question",
          "Les biosimilaires de l'adalimumab promettent des économies, mais les conséquences d'un changement restaient mal documentées dans certaines populations.",
        ],
        [
          "Ce qui a été fait",
          "Les participants, stables depuis au moins six mois, ont reçu au hasard le produit de référence ou l'ABP 501, à 40 mg toutes les deux semaines. Le critère principal était l'évolution du DAS28-CRP à la semaine 26, avec une marge d'équivalence de ±0,6.",
        ],
        [
          "Ce qui a été observé",
          "La différence entre les groupes était de −0,02 (IC à 90 % : −0,15 à 0,11), dans la marge prévue. La réponse ACR20 s'est maintenue chez 84,1 % et 83,6 % des patients. Des anticorps anti-médicament sont apparus chez 7,9 % contre 8,3 %.",
        ],
        ["Ce qu'il faut en retenir", "Aucun nouveau signal de sécurité n'est apparu. Cet article s'appuie sur le résumé seul."],
      ],
      ["526 adultes suivis pendant 52 semaines.", "Événements indésirables : 61,2 % contre 60,5 %.", "Équivalence démontrée à la semaine 26."],
    ),
    en: art(
      "Adalimumab: switching to biosimilar ABP 501 changes neither efficacy nor safety",
      "In rheumatoid arthritis, a trial in 526 adults shows that a single switch to the biosimilar ABP 501 is equivalent to staying on the reference product over 52 weeks.",
      [
        ["Why it matters", "Biosimilars of adalimumab promise savings, but the consequences of switching were poorly documented in some populations."],
        [
          "What was done",
          "Participants, stable for at least six months, were randomly assigned to the reference product or ABP 501 at 40 mg every two weeks. The primary endpoint was the change in DAS28-CRP at week 26, with an equivalence margin of ±0.6.",
        ],
        [
          "What was found",
          "The difference between groups was -0.02 (90% CI, -0.15 to 0.11), within the margin. ACR20 response was maintained in 84.1% and 83.6% of patients. Anti-drug antibodies developed in 7.9% versus 8.3%.",
        ],
        ["What to remember", "No new safety signal emerged. This article relies on the abstract only."],
      ],
      ["526 adults followed for 52 weeks.", "Adverse events: 61.2% versus 60.5%.", "Equivalence shown at week 26."],
    ),
    ar: art(
      "أداليموماب (adalimumab): الانتقال إلى المماثل الحيوي ABP 501 لا يغيّر الفعالية ولا السلامة",
      "في التهاب المفاصل الروماتويدي، تُظهر تجربة شملت 526 بالغًا أن انتقالًا واحدًا إلى المماثل الحيوي ABP 501 يكافئ الاستمرار على المنتج المرجعي خلال 52 أسبوعًا.",
      [
        ["لماذا يهم ذلك", "تَعِد المماثلات الحيوية لعقار adalimumab بتوفير في التكاليف، غير أن نتائج الانتقال لم تكن موثّقة جيدًا لدى بعض الفئات."],
        [
          "ما الذي أُجري",
          "وُزّع المشاركون عشوائيًا، بعد استقرار حالتهم ستة أشهر على الأقل، على المنتج المرجعي أو ABP 501 بجرعة 40 ملغ كل أسبوعين. وكان المعيار الرئيسي تغيّر DAS28-CRP في الأسبوع 26، بهامش تكافؤ قدره ±0.6.",
        ],
        [
          "ما الذي لوحظ",
          "بلغ الفرق بين المجموعتين −0.02 (فترة ثقة 90%: من −0.15 إلى 0.11)، أي ضمن الهامش المحدد. واستمرت استجابة ACR20 لدى 84.1% و83.6% من المرضى. وظهرت أجسام مضادة للدواء لدى 7.9% مقابل 8.3%.",
        ],
        ["ما ينبغي تذكّره", "لم تظهر أي إشارة سلامة جديدة. يستند هذا المقال إلى الملخص وحده."],
      ],
      ["526 بالغًا جرت متابعتهم خلال 52 أسبوعًا.", "الأحداث الضارة: 61.2% مقابل 60.5%.", "ثبت التكافؤ في الأسبوع 26."],
    ),
  },
  40000002: {
    drugs: ["semaglutide"],
    fr: art(
      "SP-114, un peptide cyclique qui agit une semaine chez la souris diabétique",
      "Un peptide agoniste du récepteur du GLP-1, SP-114, a réduit la glycémie jusqu'à 7 jours après une seule dose chez des souris. Ces résultats sont précliniques.",
      [
        ["Le problème", "Les agonistes du GLP-1 demandent souvent une injection par semaine et sont dégradés par des enzymes."],
        [
          "L'approche",
          "Les auteurs ont conçu un peptide cyclique agrafé qui se lie au récepteur avec une affinité de 2,1 nM et résiste in vitro à la néprilysine et à la DPP-4.",
        ],
        [
          "Les résultats",
          "Chez des souris db/db, l'HbA1c a baissé de 1,4 point après 4 semaines, contre 1,1 point avec le sémaglutide à dose équimolaire. La demi-vie plasmatique atteignait 96 heures.",
        ],
        ["Les limites", "Aucune toxicité hépatique n'a été relevée. L'efficacité et la sécurité chez l'être humain ne sont pas établies."],
      ],
      ["Étude chez la souris, pas chez l'être humain.", "Demi-vie de 96 heures.", "HbA1c : −1,4 point contre −1,1 point."],
    ),
    en: art(
      "SP-114, a cyclic peptide that acts for a week in diabetic mice",
      "A peptide agonist of the GLP-1 receptor, SP-114, lowered blood glucose for up to 7 days after a single dose in mice. These results are preclinical.",
      [
        ["The problem", "GLP-1 agonists often need a weekly injection and are degraded by enzymes."],
        [
          "The approach",
          "The authors designed a stapled cyclic peptide that binds the receptor with an affinity of 2.1 nM and resists neprilysin and DPP-4 in vitro.",
        ],
        [
          "The results",
          "In db/db mice, HbA1c fell by 1.4 percentage points after 4 weeks, compared with 1.1 points for semaglutide at an equimolar dose. Plasma half-life reached 96 hours.",
        ],
        ["The limits", "No hepatic toxicity was seen. Efficacy and safety in humans are not established."],
      ],
      ["A study in mice, not in humans.", "Half-life of 96 hours.", "HbA1c: -1.4 points versus -1.1 points."],
    ),
    ar: art(
      "SP-114: ببتيد حلقي يعمل أسبوعًا لدى فئران مصابة بالسكري",
      "خفّض ببتيد ناهض لمستقبل GLP-1، وهو SP-114، سكر الدم مدة تصل إلى 7 أيام بعد جرعة واحدة لدى الفئران. هذه نتائج قبل سريرية.",
      [
        ["المشكلة", "تحتاج ناهضات GLP-1 غالبًا إلى حقنة أسبوعية وتفكّكها الإنزيمات."],
        ["النهج", "صمّم المؤلفون ببتيدًا حلقيًا مدبّسًا يرتبط بالمستقبل بألفة قدرها 2.1 nM ويقاوم neprilysin وDPP-4 في المختبر."],
        [
          "النتائج",
          "لدى فئران db/db، انخفض HbA1c بمقدار 1.4 نقطة مئوية بعد 4 أسابيع، مقابل 1.1 نقطة مع semaglutide بجرعة مكافئة. وبلغ عمر النصف في البلازما 96 ساعة.",
        ],
        ["الحدود", "لم تُلاحظ أي سمية كبدية. ولم تثبت الفعالية والسلامة لدى الإنسان."],
      ],
      ["دراسة على الفئران لا على البشر.", "عمر النصف 96 ساعة.", "HbA1c: −1.4 نقطة مقابل −1.1 نقطة."],
    ),
  },
  40000004: {
    drugs: ["zoldonrasib"],
    fr: art(
      "Zoldonrasib prolonge la survie dans un cancer du pancréas déjà traité",
      "Chez 612 patients porteurs de la mutation KRAS G12D, la survie globale médiane a atteint 11,8 mois sous zoldonrasib, contre 7,9 mois sous chimiothérapie.",
      [
        ["Le contexte", "La mutation KRAS G12D est présente dans environ 40 % des adénocarcinomes du pancréas."],
        [
          "L'essai",
          "Les patients, dont la maladie avait progressé après une première chimiothérapie, ont reçu au hasard zoldonrasib, 300 mg deux fois par jour, ou une chimiothérapie au choix de l'investigateur.",
        ],
        [
          "Les résultats",
          "Le rapport de risque de décès était de 0,68 (IC à 95 % : 0,56 à 0,83 ; P<0,001). Le taux de réponse objective était de 32 % contre 9 %.",
        ],
        [
          "La tolérance",
          "Des événements de grade 3 ou plus sont survenus chez 41 % des patients sous zoldonrasib et 58 % sous chimiothérapie. Diarrhée et éruption cutanée étaient les plus fréquentes.",
        ],
      ],
      ["Survie globale : 11,8 mois contre 7,9 mois.", "Réponse objective : 32 % contre 9 %.", "Essai de phase 3 chez 612 patients."],
    ),
    en: art(
      "Zoldonrasib prolongs survival in previously treated pancreatic cancer",
      "In 612 patients with the KRAS G12D mutation, median overall survival reached 11.8 months with zoldonrasib, against 7.9 months with chemotherapy.",
      [
        ["Background", "The KRAS G12D mutation is present in roughly 40% of pancreatic adenocarcinomas."],
        [
          "The trial",
          "Patients whose disease had progressed on first-line chemotherapy were randomly assigned to zoldonrasib, 300 mg twice daily, or the investigator's choice of chemotherapy.",
        ],
        ["The results", "The hazard ratio for death was 0.68 (95% CI, 0.56 to 0.83; P<0.001). The objective response rate was 32% versus 9%."],
        ["Safety", "Grade 3 or higher events occurred in 41% of patients on zoldonrasib and 58% on chemotherapy. Diarrhoea and rash were the most common."],
      ],
      ["Overall survival: 11.8 months versus 7.9 months.", "Objective response: 32% versus 9%.", "Phase 3 trial in 612 patients."],
    ),
    ar: art(
      "Zoldonrasib يطيل البقاء في سرطان البنكرياس المعالَج سابقًا",
      "لدى 612 مريضًا يحملون طفرة KRAS G12D، بلغ وسيط البقاء الكلي 11.8 شهرًا مع zoldonrasib مقابل 7.9 أشهر مع العلاج الكيميائي.",
      [
        ["السياق", "توجد طفرة KRAS G12D في نحو 40% من سرطانات البنكرياس الغدية."],
        [
          "التجربة",
          "وُزّع المرضى الذين تقدّم مرضهم بعد العلاج الكيميائي الأول عشوائيًا على zoldonrasib بجرعة 300 ملغ مرتين يوميًا أو علاج كيميائي يختاره الباحث.",
        ],
        ["النتائج", "بلغت نسبة خطر الوفاة 0.68 (فترة ثقة 95%: من 0.56 إلى 0.83؛ P<0.001). وكان معدل الاستجابة الموضوعية 32% مقابل 9%."],
        ["السلامة", "حدثت آثار من الدرجة 3 أو أعلى لدى 41% من المرضى مع zoldonrasib و58% مع العلاج الكيميائي. وكان الإسهال والطفح الجلدي الأكثر شيوعًا."],
      ],
      ["البقاء الكلي: 11.8 شهرًا مقابل 7.9 أشهر.", "الاستجابة الموضوعية: 32% مقابل 9%.", "تجربة من المرحلة 3 شملت 612 مريضًا."],
    ),
  },
};
