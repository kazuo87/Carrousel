/** Adaptateurs des sources complémentaires. Chacun renvoie une forme stable, indépendante de la réponse brute. */
const enc = encodeURIComponent;
const ELEMENTS = {
  1: "H",
  5: "B",
  6: "C",
  7: "N",
  8: "O",
  9: "F",
  11: "Na",
  12: "Mg",
  14: "Si",
  15: "P",
  16: "S",
  17: "Cl",
  19: "K",
  20: "Ca",
  26: "Fe",
  30: "Zn",
  34: "Se",
  35: "Br",
  53: "I",
  78: "Pt",
};

export function createClients(http) {
  return {
    /** Registre d'un essai : statut, phase, effectif, résultats publiés. */
    async trial(nct, options) {
      if (!/^NCT\d{8}$/.test(nct)) return null;
      const d = await http.getJson("clinicaltrials", `/studies/${nct}?format=json`, { ttlDays: 3, ...options });
      const p = d?.protocolSection;
      if (!p) return null;
      return {
        nct,
        title: p.identificationModule?.briefTitle ?? nct,
        status: p.statusModule?.overallStatus ?? null,
        phases: p.designModule?.phases ?? [],
        enrollment: p.designModule?.enrollmentInfo?.count ?? null,
        enrollmentType: p.designModule?.enrollmentInfo?.type ?? null,
        studyType: p.designModule?.studyType ?? null,
        start: p.statusModule?.startDateStruct?.date ?? null,
        completion: p.statusModule?.primaryCompletionDateStruct?.date ?? null,
        sponsor: p.sponsorCollaboratorsModule?.leadSponsor?.name ?? null,
        sponsorClass: p.sponsorCollaboratorsModule?.leadSponsor?.class ?? null,
        conditions: p.conditionsModule?.conditions ?? [],
        interventions: (p.armsInterventionsModule?.interventions ?? []).map((i) => ({ type: i.type, name: i.name })),
        hasResults: Boolean(d.hasResults),
        updated: p.statusModule?.lastUpdatePostDateStruct?.date ?? null,
        url: `https://clinicaltrials.gov/study/${nct}`,
      };
    },

    /** Accès au texte intégral et citations. */
    async europePmc(pmid, options) {
      const d = await http.getJson("europepmc", `/search?query=${enc(`EXT_ID:${pmid} AND SRC:MED`)}&format=json&resultType=core&pageSize=1`, {
        ttlDays: 2,
        ...options,
      });
      const r = d?.resultList?.result?.[0];
      if (!r) return null;
      const links = r.commentCorrectionList?.commentCorrection ?? [];
      return {
        openAccess: r.isOpenAccess === "Y",
        pmcid: r.pmcid ?? null,
        citedBy: Number(r.citedByCount) || 0,
        retracted: links.some((c) => /^retraction in$/i.test(c.type ?? "")) || (r.pubTypeList?.pubType ?? []).some((t) => /retracted publication/i.test(t)),
      };
    },

    /** Mises à jour éditoriales déposées par l'éditeur (rétractation, correction). */
    async crossref(doi, options) {
      if (!doi) return null;
      const d = await http.getJson("crossref", `/works/${enc(doi)}`, { ttlDays: 2, ...options });
      const m = d?.message;
      if (!m) return null;
      const updates = (m["updated-by"] ?? []).map((u) => ({ type: u.type, doi: u.DOI, date: u.updated?.["date-time"] ?? null }));
      return {
        retracted: updates.some((u) => /retraction|withdrawal|removal/i.test(u.type ?? "")),
        concern: updates.some((u) => /expression_of_concern/i.test(u.type ?? "")),
        updates,
        references: m["references-count"] ?? null,
        publisher: m.publisher ?? null,
        license: m.license?.[0]?.URL ?? null,
      };
    },

    /** Molécule : propriétés et structure 2D (atomes et liaisons) issues de PubChem. */
    async compound(name, options) {
      const p = await http.getJson(
        "pubchem",
        `/compound/name/${enc(name)}/property/MolecularFormula,MolecularWeight,IUPACName,InChIKey,XLogP,TPSA,HBondDonorCount,HBondAcceptorCount/JSON`,
        { ttlDays: 60, ...options },
      );
      const props = p?.PropertyTable?.Properties?.[0];
      if (!props?.CID) return null;
      const out = {
        cid: props.CID,
        formula: props.MolecularFormula ?? null,
        weight: Number(props.MolecularWeight) || null,
        iupac: props.IUPACName ?? null,
        inchikey: props.InChIKey ?? null,
        xlogp: props.XLogP ?? null,
        tpsa: props.TPSA ?? null,
        donors: props.HBondDonorCount ?? null,
        acceptors: props.HBondAcceptorCount ?? null,
        structure: null,
        url: `https://pubchem.ncbi.nlm.nih.gov/compound/${props.CID}`,
      };
      const rec = await http.getJson("pubchem", `/compound/cid/${props.CID}/record/JSON?record_type=2d`, { ttlDays: 60, ...options }).catch(() => null);
      out.structure = readStructure(rec);
      // Conformation calculée par PubChem ; absente pour les très grosses molécules et les sels.
      out.structure3d = readStructure(
        await http.getJson("pubchem", `/compound/cid/${props.CID}/record/JSON?record_type=3d`, { ttlDays: 60, ...options }).catch(() => null),
      );
      return out;
    },

    /** Protéine humaine correspondant à un gène, entrée relue de UniProt. */
    async protein(gene, options) {
      const q = `(gene_exact:${gene}) AND (organism_id:9606) AND (reviewed:true)`;
      const d = await http.getJson(
        "uniprot",
        `/uniprotkb/search?query=${enc(q)}&format=json&size=1&fields=accession,protein_name,gene_names,length,mass,cc_function`,
        { ttlDays: 60, ...options },
      );
      const r = d?.results?.[0];
      if (!r) return null;
      const fn = (r.comments ?? []).find((c) => c.commentType === "FUNCTION")?.texts?.[0]?.value ?? null;
      return {
        accession: r.primaryAccession,
        name: r.proteinDescription?.recommendedName?.fullName?.value ?? null,
        gene,
        length: r.sequence?.length ?? null,
        mass: r.sequence?.molWeight ?? null,
        function: fn?.slice(0, 600) ?? null,
        url: `https://www.uniprot.org/uniprotkb/${r.primaryAccession}`,
      };
    },

    /** Structures expérimentales déposées pour une protéine. */
    async structures(accession, options) {
      const query = {
        query: {
          type: "terminal",
          service: "text",
          parameters: {
            attribute: "rcsb_polymer_entity_container_identifiers.reference_sequence_identifiers.database_accession",
            operator: "exact_match",
            value: accession,
          },
        },
        return_type: "entry",
        request_options: { paginate: { start: 0, rows: 5 } },
      };
      const d = await http.getJson("pdb", `/rcsbsearch/v2/query?json=${enc(JSON.stringify(query))}`, { ttlDays: 30, ...options });
      return { count: d?.total_count ?? 0, entries: (d?.result_set ?? []).map((r) => r.identifier) };
    },

    /** Dossiers d'autorisation américains portant sur une substance. */
    async approvals(name, options) {
      const d = await http.getJson("openfda", `/drug/drugsfda.json?search=openfda.generic_name:%22${enc(name)}%22&limit=5`, { ttlDays: 14, ...options });
      const results = d?.results ?? [];
      if (!results.length) return null;
      return results.map((r) => {
        const first = (r.submissions ?? [])
          .filter((s) => s.submission_status === "AP")
          .sort((a, b) => a.submission_status_date.localeCompare(b.submission_status_date))[0];
        return {
          application: r.application_number,
          sponsor: r.sponsor_name ?? null,
          brands: [...new Set((r.products ?? []).map((p) => p.brand_name))].slice(0, 4),
          approvedOn: first ? first.submission_status_date.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3") : null,
        };
      });
    },
  };
}

/** Structure 2D PubChem réduite à ce que l'interface dessine : [élément, x, y] et [atome, atome, ordre]. */
export function readStructure(record) {
  const c = record?.PC_Compounds?.[0];
  const conf = c?.coords?.[0]?.conformers?.[0];
  if (!c?.atoms?.element || !conf?.x) return null;
  const position = new Map(c.coords[0].aid.map((aid, i) => [aid, [conf.x[i], conf.y[i], conf.z?.[i]]]));
  const bonds = (c.bonds?.aid1 ?? []).map((a, i) => [a, c.bonds.aid2[i], c.bonds.order?.[i] ?? 1]);
  // Hydrogènes portés par un carbone : implicites, comme dans toute formule développée.
  const element = new Map(c.atoms.aid.map((aid, i) => [aid, c.atoms.element[i]]));
  const neighbours = new Map();
  for (const [a, b] of bonds) {
    neighbours.set(a, b);
    neighbours.set(b, a);
  }
  const keep = c.atoms.aid.filter((aid) => !(element.get(aid) === 1 && element.get(neighbours.get(aid)) === 6));
  if (keep.length > 260 || !keep.length) return null;
  const index = new Map(keep.map((aid, i) => [aid, i]));
  return {
    atoms: keep.map((aid) => {
      const p = position.get(aid) ?? [0, 0];
      return [ELEMENTS[element.get(aid)] ?? "?", ...p.filter((v) => v !== undefined).map((v) => Math.round(v * 100) / 100)];
    }),
    bonds: bonds.filter(([a, b]) => index.has(a) && index.has(b)).map(([a, b, o]) => [index.get(a), index.get(b), o]),
  };
}
