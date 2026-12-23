/**
 * Corpus de test du classement : notices SYNTHÉTIQUES, annotées selon une grille éditoriale écrite avant toute
 * mesure (3 = à publier, 2 = bon candidat, 1 = marginal, 0 = à écarter). Il sert à comparer des méthodes entre
 * elles, pas à estimer leur précision sur PubMed.
 */
import fs from "node:fs";

const NOW = "2026-10-10T12:00:00Z";
const T = {
  pharmaceutique: {
    drug: "tacrolimus",
    term: "oral bioavailability",
    kw: ["drug delivery", "pharmacokinetics", "formulation"],
    disease: "kidney transplantation",
    noise: "Pharmacokinetics lectures in undergraduate curricula: a student satisfaction survey",
  },
  peptides: {
    drug: "tirzepatide",
    term: "GLP-1 receptor agonist peptide",
    kw: ["peptide", "GLP-1", "incretin"],
    disease: "type 2 diabetes",
    noise: "Peptide fractions from fermented soybean meal and growth performance in weaned piglets",
  },
  "nouveaux-medicaments": {
    drug: "olomorasib",
    term: "first-in-class candidate",
    kw: ["phase 3", "efficacy", "new drug"],
    disease: "lung cancer",
    noise: "Novel safety candidate features for autonomous vehicles: a simulation trial",
  },
  biosimilaires: {
    drug: "trastuzumab",
    term: "biosimilar to the reference product",
    kw: ["biosimilar", "immunogenicity", "switching"],
    disease: "HER2-positive breast cancer",
    noise: "Biosimilar logos and brand perception among pharmacy customers: a marketing survey",
  },
  biologiques: {
    drug: "teclistamab",
    term: "bispecific monoclonal antibody",
    kw: ["bispecific", "monoclonal antibody", "immunotherapy"],
    disease: "multiple myeloma",
    noise: "Antibody storage racks and laboratory ergonomics: a workplace assessment",
  },
  "essais-cliniques": {
    drug: "finerenone",
    term: "randomized placebo-controlled",
    kw: ["randomized", "double-blind", "placebo"],
    disease: "heart failure",
    noise: "Phase transitions in randomized spin models: numerical treatment",
  },
  "therapie-genique-arn": {
    drug: "zilebesiran",
    term: "siRNA therapeutic",
    kw: ["siRNA", "gene therapy", "lipid nanoparticle"],
    disease: "hypertension",
    noise: "CRISPR editing of tomato fruit color under greenhouse conditions",
  },
  antimicrobiens: {
    drug: "cefiderocol",
    term: "novel antibiotic against carbapenem-resistant bacteria",
    kw: ["antibiotic", "resistance", "carbapenem"],
    disease: "bloodstream infection",
    noise: "Antibiotic residues in river sediments downstream of a paper mill",
  },
};

const S = (label, text) => ({ label, text });
const kinds = [
  {
    id: "rct3",
    label: 3,
    days: 3,
    types: ["Journal Article", "Randomized Controlled Trial", "Clinical Trial, Phase III"],
    make: (t) => [
      `${cap(t.drug)}, a ${t.term}, in ${t.disease}: a randomized, double-blind, phase 3 trial`,
      [
        S(
          "BACKGROUND",
          `Whether ${t.drug}, a ${t.term}, improves outcomes in ${t.disease} is uncertain. The ${t.kw[0]} approach has not been tested at scale.`,
        ),
        S(
          "METHODS",
          `In this multicenter, randomized, double-blind trial, 1204 patients with ${t.disease} were randomly assigned 1:1 to ${t.drug} or placebo for 52 weeks. The primary endpoint was hospitalization or death. ClinicalTrials.gov NCT05123456.`,
        ),
        S(
          "RESULTS",
          `The primary endpoint occurred in 14.2% of patients in the ${t.drug} group and 19.8% in the placebo group (hazard ratio 0.70; 95% CI, 0.57 to 0.86; P<0.001). Serious adverse events occurred in 11.0% and 12.3%.`,
        ),
        S("CONCLUSIONS", `${cap(t.drug)} reduced hospitalization or death in ${t.disease}. Findings on ${t.kw[1]} were consistent.`),
      ],
    ],
  },
  {
    id: "meta",
    label: 3,
    days: 12,
    types: ["Journal Article", "Meta-Analysis", "Systematic Review"],
    make: (t) => [
      `Efficacy and safety of ${t.drug} in ${t.disease}: systematic review and meta-analysis of the ${t.kw[0]} evidence`,
      [
        S("OBJECTIVE", `To quantify the benefit of ${t.drug}, a ${t.term}, across trials in ${t.disease}.`),
        S(
          "METHODS",
          `We searched four databases and included 18 randomized trials with 9870 participants; the protocol was registered in PROSPERO. Random-effects models were used.`,
        ),
        S(
          "RESULTS",
          `Mortality was lower with ${t.drug} (risk ratio 0.84; 95% CI, 0.75 to 0.94). Heterogeneity was low. Adverse events leading to discontinuation did not differ. ${cap(t.kw[1])} was reported in 11 trials.`,
        ),
        S("CONCLUSIONS", `Moderate-certainty evidence supports ${t.drug} in ${t.disease}.`),
      ],
    ],
  },
  {
    id: "phase2",
    label: 2,
    days: 6,
    types: ["Journal Article", "Clinical Trial, Phase II"],
    make: (t) => [
      `Phase 2 study of ${t.drug} (${t.kw[0]}) in previously treated ${t.disease}`,
      [
        S("PURPOSE", `We assessed ${t.drug}, a ${t.term}, in previously treated ${t.disease}.`),
        S("METHODS", `In this open-label phase 2 trial, 88 patients were enrolled and received ${t.drug} once weekly. The primary endpoint was response rate.`),
        S(
          "RESULTS",
          `The response rate was 41% (95% CI, 31 to 52). Median follow-up was 9 months. Grade 3 events occurred in 22% of patients. ${cap(t.kw[1])} data were favorable.`,
        ),
        S("CONCLUSION", `${cap(t.drug)} showed encouraging activity and warrants controlled evaluation in ${t.disease}.`),
      ],
    ],
  },
  {
    id: "vivo",
    label: 2,
    days: 4,
    types: ["Journal Article"],
    make: (t) => [
      `A first-in-class analogue of ${t.drug} with improved ${t.kw[0]} properties is active in mouse models of ${t.disease}`,
      [
        S(
          "",
          `Current ${t.term} options for ${t.disease} are limited by short duration of action. Here we report a first-in-class analogue of ${t.drug} designed to improve ${t.kw[0]} and ${t.kw[1]}. In mice, a single dose produced a dose-dependent effect lasting 9 days versus 3 days for ${t.drug} (P<0.01), with replicate experiments in a control group receiving vehicle. Exposure increased 4.2-fold and no hepatic toxicity was seen at 30 mg/kg. These preclinical data identify a new mechanism relevant to ${t.disease} and support further development, although efficacy in humans remains to be established.`,
        ),
      ],
    ],
  },
  {
    id: "cohort",
    label: 2,
    days: 9,
    types: ["Journal Article", "Observational Study"],
    make: (t) => [
      `Real-world outcomes with ${t.drug} in ${t.disease}: a nationwide cohort using the ${t.kw[0]} registry`,
      [
        S("BACKGROUND", `Trial populations differ from routine care. We examined ${t.drug}, a ${t.term}, in ${t.disease}.`),
        S(
          "METHODS",
          `This retrospective cohort included 15230 patients treated between 2019 and 2025. Propensity-score matching compared ${t.drug} with usual care.`,
        ),
        S(
          "RESULTS",
          `After 24 months, mortality was 6.1% versus 7.9% (hazard ratio 0.78; 95% CI, 0.69 to 0.88). ${cap(t.kw[1])} was documented in 38% of patients.`,
        ),
        S("CONCLUSIONS", `In routine practice ${t.drug} was associated with lower mortality; residual confounding cannot be excluded.`),
      ],
    ],
  },
  {
    id: "dup",
    label: 1,
    days: 2,
    dupOf: "rct3",
    types: ["Journal Article"],
    make: (t) => [
      `${cap(t.drug)}, a ${t.term}, in ${t.disease}: plain-language report of the randomized, double-blind, phase 3 trial`,
      [
        S(
          "BACKGROUND",
          `Whether ${t.drug}, a ${t.term}, improves outcomes in ${t.disease} is uncertain. The ${t.kw[0]} approach has not been tested at scale.`,
        ),
        S(
          "METHODS",
          `In this multicenter, randomized, double-blind trial, 1204 patients with ${t.disease} were randomly assigned 1:1 to ${t.drug} or placebo for 52 weeks. The primary endpoint was hospitalization or death.`,
        ),
        S(
          "RESULTS",
          `The primary endpoint occurred in 14.2% of patients in the ${t.drug} group and 19.8% in the placebo group (hazard ratio 0.70; 95% CI, 0.57 to 0.86; P<0.001).`,
        ),
        S("CONCLUSIONS", `${cap(t.drug)} reduced hospitalization or death in ${t.disease}.`),
      ],
    ],
  },
  {
    id: "review",
    label: 1,
    days: 5,
    types: ["Journal Article", "Review"],
    make: (t) => [
      `${cap(t.kw[0])}, ${t.kw[1]} and ${t.kw[2]}: current perspectives and future directions`,
      [
        S(
          "",
          `This review summarizes the ${t.kw[0]} field. We discuss ${t.kw[0]}, ${t.kw[1]} and ${t.kw[2]}, their history, and general challenges. ${cap(t.kw[0])} has attracted attention because of ${t.kw[1]}. We describe ${t.kw[2]} and the role of ${t.kw[0]} in several settings, outline manufacturing and access issues, and comment on terminology. No systematic search was performed and no quantitative synthesis is provided. Future directions include education, harmonization and broader discussion among stakeholders interested in ${t.kw[0]}.`,
        ),
      ],
    ],
  },
  {
    id: "case",
    label: 1,
    days: 7,
    types: ["Case Reports", "Journal Article"],
    make: (t) => [
      `Rash after ${t.drug} (${t.kw[0]}) in a 54-year-old woman: a case report`,
      [
        S(
          "",
          `We describe a 54-year-old woman with ${t.disease} who developed a rash 6 days after starting ${t.drug}, a ${t.term}. The drug was stopped and the lesions resolved within 10 days with topical treatment. Rechallenge was not performed. Laboratory tests were normal. Causality was judged possible. Clinicians using ${t.kw[0]} should be aware of this event. Similar cases have been published rarely, and no conclusion on frequency can be drawn from a single observation. Follow-up at 3 months was uneventful.`,
        ),
      ],
    ],
  },
  {
    id: "silico",
    label: 1,
    days: 20,
    types: ["Journal Article"],
    make: (t) => [
      `Molecular docking of ${t.kw[0]} derivatives against a putative ${t.disease} target`,
      [
        S(
          "",
          `Computational screening may help prioritize ${t.kw[0]} derivatives. Using molecular docking and molecular dynamics we ranked 240 virtual compounds related to ${t.drug}. Predicted binding energies ranged from -7.1 to -10.4 kcal/mol. Three compounds formed stable hydrogen bonds during a 100 ns simulation. No compound was synthesized or tested in vitro. The results are hypothetical and need experimental validation before any conclusion about ${t.disease} can be drawn. Parameters and input files are described for reproducibility of the ${t.kw[0]} workflow.`,
        ),
      ],
    ],
  },
  {
    id: "old",
    label: 1,
    days: 320,
    types: ["Journal Article"],
    make: (t) => [
      `Stability of ${t.drug} solutions during storage`,
      [
        S(
          "",
          `We measured the stability of ${t.drug} solutions stored at 4 and 25 degrees for up to 28 days. Samples were analyzed in triplicate by liquid chromatography. Concentrations remained above 95% of the initial value at 4 degrees for 28 days and at 25 degrees for 14 days. No change in color or pH was observed. These data may help hospital pharmacies organize the preparation of ${t.drug}. The ${t.kw[0]} was obtained from a single manufacturer, and other containers were not examined in this work.`,
        ),
      ],
    ],
  },
  {
    id: "noise",
    label: 0,
    days: 1,
    types: ["Journal Article"],
    make: (t) => [
      t.noise,
      [
        S(
          "",
          `${t.noise}. We collected data over two seasons and analyzed them with standard descriptive statistics. The words ${t.kw[0]}, ${t.kw[1]} and ${t.kw[2]} appear in this field with a different meaning. Respondents and samples were selected by convenience. Differences between groups were small and of limited practical importance. The work has no implication for the care of patients. Further surveys could include other regions and a larger number of sites, and the questionnaire could be shortened.`,
        ),
      ],
    ],
  },
  {
    id: "offrct",
    label: 0,
    days: 2,
    types: ["Journal Article", "Randomized Controlled Trial"],
    make: (_t) => [
      "Supervised tai chi for balance in older adults: a randomized trial",
      [
        S("BACKGROUND", "Falls are frequent in older adults and exercise may help."),
        S(
          "METHODS",
          "We randomly assigned 180 participants to supervised tai chi or usual activity for 24 weeks. Assessors were blinded. The primary endpoint was a balance score.",
        ),
        S(
          "RESULTS",
          "The balance score improved by 3.1 points versus 1.2 points (95% CI for the difference, 0.8 to 3.0). Falls were less frequent. Adherence was 82% and no serious adverse event was related to the sessions.",
        ),
        S("CONCLUSIONS", "Supervised tai chi improved balance in older adults living in the community, and the program was feasible in local centers."),
      ],
    ],
  },
];
function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

let pmid = 90_000_000;
const sets = Object.entries(T).map(([topic, t]) => {
  const ids = {};
  const records = kinds.map((k) => {
    const [title, sections] = k.make(t);
    const id = String(++pmid);
    ids[k.id] = id;
    const date = new Date(Date.parse(NOW) - k.days * 86_400_000).toISOString().slice(0, 10);
    return {
      pmid: id,
      title,
      abstract: sections.map((s) => (s.label ? `${s.label}: ${s.text}` : s.text)).join("\n"),
      abstractSections: sections,
      language: "eng",
      publicationTypes: k.types,
      pubDate: date,
      entrezDate: date,
      journal: "Corpus synthétique",
      journalAbbrev: "",
      doi: "",
      authors: [],
      authorDetails: [],
      meshTerms: [],
      meshHeadings: [],
      chemicals: [],
      dataBanks: [],
      corrections: [],
      keywords: ["noise", "offrct"].includes(k.id) ? [] : t.kw.slice(0, 2),
      label: k.label,
      kind: k.id,
      duplicateOf: k.dupOf ? ids[k.dupOf] : undefined,
    };
  });
  return { topic, records };
});
fs.writeFileSync(
  new URL("../src/genesis/science/ranking-corpus.json", import.meta.url),
  JSON.stringify({
    version: 1,
    now: NOW,
    note: "Notices synthétiques annotées, pour comparer des méthodes entre elles.",
    grid: { 3: "à publier", 2: "bon candidat", 1: "marginal", 0: "à écarter" },
    sets,
  }),
);
