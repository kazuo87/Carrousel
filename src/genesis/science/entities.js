/**
 * Reconnaissance déterministe d'entités : substances et maladies d'après l'indexation PubMed (ChemicalList, MeSH et
 * qualificatifs), puis d'après la dénomination commune internationale pour les notices pas encore indexées.
 */
const slug = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const entityId = (type, name) => `${type}:${slug(name)}`;

// Segments de la DCI (OMS). Une correspondance donne une entité « proposée », jamais « vérifiée ».
const INN =
  /\b(cef[a-z]{4,}|[a-z]{3,}(?:mab|tinib|ciclib|parib|rasib|degib|lisib|zomib|ciclovir|asvir|buvir|tegravir|navir|gliptin|gliflozin|glutide|natide|zepatide|relin|statin|sartan|prazole|xaban|gatran|cillin|floxacin|cycline|conazole|fungin|penem|oxetine|triptan|gepant|setron|lukast|dronate|siran|nersen|cept|somatropin|citinib|fenib|metinib|vastin|limus|bactam|parin|tide|renone|zolid|m[iy]cin|kacin|olol|dipine|glitazone|coxib|profen|platin|rubicin|taxel|citabine|relbine|blastine|cristine|trexate|fosfamide|mustine|fibrate|tropium|azepam|zolam|caine|kinra|poetin|grastim|teplase|leucel|parvovec|repvec|ersen|meran|bart|tug|mig|vaptan|orexant))\b/gi;
const INN_STOP =
  /^(peptide|polypeptide|oligopeptide|nucleotide|oligonucleotide|dinucleotide|glycopeptide|lipopeptide|neuropeptide|accept|concept|except|intercept|percept|precept|incept|inhibitide|heparin|carbapenem|thiopenem|aminoglucosidase|glucosidase|endoglucosidase|bromodeoxycytidine)$/i;
const PEPTIDE =
  /(glutide|natide|zepatide|relin|reotide|teriparatide|insulin|glucagon|calcitonin|oxytocin|somatropin|ziconotide|linaclotide|bremelanotide|icatibant|octreotide|lanreotide|\btide$)/i;
const DISEASE_QUALIFIERS = /^(drug therapy|prevention & control|mortality|epidemiology|diagnosis|therapy|complications|etiology|pathology)$/i;
const DRUG_QUALIFIERS = /^(therapeutic use|administration & dosage|pharmacology|adverse effects|pharmacokinetics|chemistry|chemical synthesis)$/i;
const GENERIC =
  /^(humans?|animals?|mice|rats?|male|female|adult|aged|middle aged|child|adolescent|treatment outcome|double-blind method|proteins?|peptides?|antibodies, monoclonal(, humanized)?|water|placebos?|biomarkers?|antineoplastic agents.*|anti-.* agents|.* inhibitors|.* agonists|.* antagonists|.* agents|biosimilar pharmaceuticals|pharmaceutical preparations|pharmaceuticals|.*combined chemotherapy protocols|.*drug therapy, combination|drug combinations|.*drugs?|vaccines|dosage forms|nanoparticles|liposomes|polymers|biological products|recombinant .*|ligands|solvents|excipients)$/i;

const TARGETS = [
  ["GLP-1R", /\b(?:GLP-?1|glucagon-like peptide[- ]1)\s*(?:receptors?|RAs?|R)\b/i, "GLP1R"],
  ["GIPR", /\bGIP(?:\s*receptor|R)\b/i, "GIPR"],
  ["PD-1", /\bPD-1\b/i, "PDCD1"],
  ["PD-L1", /\bPD-L1\b/i, "CD274"],
  ["HER2", /\bHER-?2\b/i, "ERBB2"],
  ["EGFR", /\bEGFR\b/, "EGFR"],
  ["KRAS", /\bKRAS\b/i, "KRAS"],
  ["VEGF-A", /\bVEGF(?:-?A)?\b/, "VEGFA"],
  ["TNF-α", /\bTNF(?:-?(?:α|alpha))?\b/i, "TNF"],
  ["CD20", /\bCD20\b/, "MS4A1"],
  ["CD19", /\bCD19\b/, "CD19"],
  ["BCMA", /\bBCMA\b/, "TNFRSF17"],
  ["CD3", /\bCD3\b/, "CD3E"],
  ["IL-6", /\bIL-6\b/i, "IL6"],
  ["IL-17A", /\bIL-17A?\b/i, "IL17A"],
  ["IL-23", /\bIL-23\b/i, "IL23A"],
  ["PCSK9", /\bPCSK9\b/i, "PCSK9"],
  ["BRAF", /\bBRAF\b/, "BRAF"],
  ["ALK", /\bALK\b/, "ALK"],
  ["BTK", /\bBTK\b/, "BTK"],
  ["JAK1", /\bJAK1\b/, "JAK1"],
  ["JAK2", /\bJAK2\b/, "JAK2"],
  ["CDK4", /\bCDK4(?:\/6)?\b/, "CDK4"],
  ["DPP-4", /\bDPP-?4\b/i, "DPP4"],
  ["SGLT2", /\bSGLT-?2\b/i, "SLC5A2"],
  ["CFTR", /\bCFTR\b/, "CFTR"],
  ["TTR", /\b(?:TTR|transthyretin)\b/i, "TTR"],
  ["FcRn", /\bFcRn\b/i, "FCGRT"],
  ["TROP2", /\bTROP-?2\b/i, "TACSTD2"],
  ["Nectin-4", /\bnectin-?4\b/i, "NECTIN4"],
  ["CGRP", /\bCGRP\b/i, "CALCA"],
  ["Amyloid-β", /\bamyloid[- ](?:β|beta)\b/i, "APP"],
  ["Neprilysin", /\bneprilysin\b/i, "MME"],
];

const TITLECASE = (s) => (/[A-Z]{2}|\d/.test(s) ? s : s.charAt(0).toUpperCase() + s.slice(1).toLowerCase());

/** @returns {{entities: object[], relations: object[]}} */
export function extractEntities(record) {
  const entities = new Map();
  const relations = [];
  const source = `PMID:${record.pmid}`;
  const add = (type, label, status, attributes = {}, externalIds = {}) => {
    const id = entityId(type, label);
    const prev = entities.get(id);
    if (prev) {
      if (status === "verified") prev.status = "verified";
      Object.assign(prev.attributes, attributes);
      Object.assign(prev.externalIds, externalIds);
    } else entities.set(id, { id, type, label, status, attributes, externalIds });
    return id;
  };
  const link = (from, type, to, status, evidence) => {
    if (from !== to) relations.push({ from, type, to, status, origin: "bot", source, sourceDate: record.pubDate ?? "", evidence });
  };

  const pub = `publication:${record.pmid}`;
  entities.set(pub, {
    id: pub,
    type: "publication",
    label: record.title,
    status: "verified",
    attributes: { journal: record.journal, publishedOn: record.pubDate },
    externalIds: { pmid: record.pmid, doi: record.doi || undefined, pmcid: record.pmcid || undefined },
  });

  const drugs = [];
  const diseases = [];
  for (const h of record.meshHeadings ?? []) {
    if (GENERIC.test(h.name)) continue;
    if (h.qualifiers.some((q) => DRUG_QUALIFIERS.test(q)))
      drugs.push(add(PEPTIDE.test(h.name) ? "peptide" : "drug", TITLECASE(h.name), "verified", {}, { mesh: h.id }));
    else if (h.qualifiers.some((q) => DISEASE_QUALIFIERS.test(q))) diseases.push(add("disease", h.name, "verified", {}, { mesh: h.id }));
  }
  for (const c of record.chemicals ?? []) {
    if (GENERIC.test(c.name)) continue;
    const name = c.name.replace(/^(\w+)\s*\[.*\]$/, "$1");
    if (/receptor|kinase|\bprotein\b|interleukin|antigen|hemoglobin|polymerase|synthase|transferase|factor/i.test(name))
      add("protein", name, "verified", {}, { mesh: c.id });
    else
      drugs.push(
        add(
          PEPTIDE.test(name) ? "peptide" : "drug",
          TITLECASE(name),
          "verified",
          {},
          { mesh: c.id, ...(c.registry && c.registry !== "0" ? { unii: c.registry } : {}) },
        ),
      );
  }
  const text = `${record.title}. ${record.abstract}`;
  const inn = new Map();
  for (const m of text.matchAll(INN)) if (!INN_STOP.test(m[1])) inn.set(m[1].toLowerCase(), (inn.get(m[1].toLowerCase()) ?? 0) + 1);
  for (const [name, count] of inn) {
    const type = PEPTIDE.test(name) ? "peptide" : "drug";
    const existing = [...entities.values()].find((e) => ["drug", "peptide"].includes(e.type) && e.label.toLowerCase() === name);
    if (existing) {
      existing.attributes.occurrences = count;
      continue;
    }
    // Citée une seule fois hors du titre : comparateur ou contexte, non retenue comme sujet de l'étude.
    if (count < 2 && !record.title.toLowerCase().includes(name)) continue;
    drugs.push(add(type, TITLECASE(name), "proposed", { occurrences: count }));
  }
  for (const [label, re, gene] of TARGETS) if (re.test(text)) link(pub, "mentions", add("target", label, "verified", { gene }), "verified", text.match(re)[0]);

  for (const b of record.dataBanks ?? [])
    if (/^NCT\d{8}$/.test(b.id)) link(pub, "reports", add("trial", b.id, "verified", {}, { nct: b.id }), "verified", "DataBankList");
  for (const nct of new Set(text.match(/\bNCT\d{8}\b/g) ?? []))
    if (!/^NCT0{8}$/.test(nct)) link(pub, "reports", add("trial", nct, "verified", {}, { nct }), "verified", nct);

  for (const a of (record.authorDetails ?? [])
    .filter((x) => !x.collective)
    .slice(0, 1)
    .concat(
      (record.authorDetails ?? [])
        .filter((x) => !x.collective)
        .slice(1)
        .slice(-1),
    )) {
    const person = `researcher:${a.orcid || slug(a.name)}`;
    entities.set(person, {
      id: person,
      type: "researcher",
      label: a.name,
      status: a.orcid ? "verified" : "proposed",
      attributes: {},
      externalIds: a.orcid ? { orcid: a.orcid } : {},
    });
    link(person, "authored", pub, "verified", "AuthorList");
    const org = institution(a.affiliations[0]);
    if (org) link(person, "affiliated", add("institution", org, "proposed"), "proposed", a.affiliations[0].slice(0, 200));
  }

  const uniqueDrugs = [...new Set(drugs)];
  const uniqueDiseases = [...new Set(diseases)];
  for (const d of uniqueDrugs) link(pub, "mentions", d, entities.get(d).status, "indexation");
  for (const d of uniqueDiseases) link(pub, "mentions", d, "verified", "MeSH");
  // Cooccurrence dans une même étude : piste de lecture, pas une efficacité démontrée.
  for (const d of uniqueDrugs.slice(0, 4)) for (const p of uniqueDiseases.slice(0, 3)) link(d, "studied-in", p, "proposed", record.title.slice(0, 200));

  return { entities: [...entities.values()], relations };
}

function institution(affiliation) {
  if (!affiliation) return null;
  const part = affiliation
    .split(/[,;]/)
    .map((s) => s.trim())
    .find(
      (s) =>
        /\b(universit|hospital|institut|college|clinic|centre|center|school|inc\b|ltd\b|gmbh|pharma|therapeutics|laborator|academy|h[oô]pital|cnrs|inserm)/i.test(
          s,
        ) && !/^(department|division|section|unit)\b/i.test(s),
    );
  return part && part.length <= 90 ? part.replace(/\.$/, "") : null;
}

/** Forme comparable d'un nom de médicament entre français, anglais et transcription latine en arabe. */
export function drugKey(name) {
  return slug(name).replace(/-/g, "").replace(/e$/, "").replace(/ph/g, "f").replace(/y/g, "i");
}
