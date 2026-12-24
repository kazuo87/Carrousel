/**
 * Types de mission. Chacun déclare son agent, son délai, son budget, ses conditions de validation, puis :
 *   run(ctx)            travail, sans effet durable (réseau, calcul, IA)
 *   commit(ctx, r)      écritures, dans la transaction qui clôt la mission
 *   next(ctx, r)        missions suivantes, créées dans la même transaction
 *   onFailed(ctx, msg)  repli quand les tentatives sont épuisées
 */
import { buildQuery } from "../topics.js";
import { eutilsDate } from "../pubmed.js";
import { generateExtractiveArticle, splitSentences } from "../generate/extractive.js";
import { PauseSignal, PermanentError } from "./missions.js";
import {
  CANONICAL_SCHEMA,
  CANONICAL_SYSTEM,
  CLAIM_KINDS,
  REVIEW_SCHEMA,
  REVIEW_SYSTEM,
  recordBlock,
  reviewPrompt,
  toContent,
  writingPrompt,
  writingSchema,
  writingSystem,
} from "./ai/prompts.js";
import { buildSimilarity, rankAll } from "./science/ranking.js";
import { classifyStudy, findComparisons, retractionStatus, sampleSize } from "./science/study.js";
import { coverDrug } from "./science/names.js";
import { entityId, extractEntities } from "./science/entities.js";
import { revisionNotes, verifyArticle, verifyClaims } from "./science/evidence.js";
import { themeFor } from "./visual/studio.js";

const WINDOWS = [14, 60, 365];
const PAGE = 40;
const DAY = 86_400_000;
const MOLECULAR = new Set(["drug", "peptide", "protein", "target", "disease"]);

/** Recherche PubMed par fenêtres disjointes, des plus récentes aux plus anciennes, jusqu'à réunir assez d'inédits. */
async function harvest(ctx, topic, { want = 25, windows = WINDOWS, isKnown }) {
  const now = ctx.now().getTime();
  const trace = [];
  const fresh = [];
  let newest = 0;
  for (const days of windows) {
    for (let page = 0; page < 5 && fresh.length < want; page++) {
      const { ids, count } = await ctx.use("pubmed.search", buildQuery(topic), {
        retmax: PAGE,
        retstart: page * PAGE,
        mindate: eutilsDate(new Date(now - days * DAY)),
        maxdate: eutilsDate(new Date(now - newest * DAY)),
      });
      const unknown = ids.filter((id) => !isKnown(id) && !fresh.includes(id));
      fresh.push(...unknown);
      trace.push({ days, page: page + 1, returned: ids.length, total: count, fresh: unknown.length });
      if (ids.length < PAGE || (page + 1) * PAGE >= count) break;
    }
    newest = days;
    if (fresh.length >= want) break;
  }
  const wanted = fresh.slice(0, want);
  const records = wanted.length ? await ctx.use("pubmed.fetch", wanted) : [];
  return { wanted, records, trace };
}

const nextTopic = ({ inputs }) => (inputs.single ? [] : [{ type: "council.plan", inputs: { tried: [...(inputs.tried ?? []), inputs.topicId] } }]);
const studyInputs = (ctx, extra = {}) => ({ topicId: ctx.inputs.topicId, pmid: ctx.inputs.pmid, ...extra });

export const MISSION_TYPES = [
  {
    type: "council.plan",
    civilization: "council",
    agent: "council.chancellor",
    priority: 7,
    deadlineMs: 10_000,
    objective: () => "Choisir le sujet du prochain article",
    async run(ctx) {
      const tried = new Set(ctx.inputs.tried ?? []);
      const topics = ctx.archive.topics();
      if (!topics.length) return { topicId: null, reason: "no-topic" };
      const start = (ctx.kv("topicCursor") ?? 0) % topics.length;
      const order = topics.map((_, i) => topics[(start + i) % topics.length]);
      const full = [];
      const pressure = ctx.archive.pressure({ writer: !ctx.zero || ctx.local.ready });
      for (const t of order) {
        if (tried.has(t.id)) continue;
        const { used, cap, open } = ctx.archive.capacity(t.id, ctx.mission.cycleId);
        if (!open) {
          full.push(t.id);
          continue;
        }
        return pressure ? { topicId: t.id, collectOnly: true, reason: pressure, used, cap, full } : { topicId: t.id, used, cap, full };
      }
      // Plus de place pour rédiger : la collecte continue, les candidats attendent dans la réserve.
      if (!tried.size) return { topicId: order[0].id, collectOnly: true, reason: "quota", full };
      return { topicId: null, reason: full.length + tried.size >= topics.length && full.length ? "quota" : "nothing-new", full };
    },
    commit(ctx, r) {
      if (r.topicId) {
        const topics = ctx.archive.topics();
        ctx.kv("topicCursor", (topics.findIndex((t) => t.id === r.topicId) + 1) % topics.length);
      }
      ctx.decide({
        kind: "planning",
        subject: r.topicId ?? "-",
        topicId: r.topicId,
        outcome: r.topicId && !r.collectOnly ? "selected" : r.reason,
        reasons: { used: r.used, cap: r.cap, full: r.full, collectOnly: Boolean(r.collectOnly) },
      });
    },
    next: (ctx, r) =>
      r.topicId
        ? [
            {
              type: "discovery.harvest",
              inputs: { topicId: r.topicId, tried: ctx.inputs.tried ?? [], ...(r.collectOnly ? { collectOnly: true } : {}) },
              dedupeKey: `harvest:${r.topicId}`,
            },
          ]
        : [],
  },
  {
    type: "discovery.harvest",
    civilization: "discovery",
    agent: "discovery.harvester",
    priority: 6,
    deadlineMs: 120_000,
    sources: ["pubmed"],
    maxAttempts: 3,
    objective: (i) => `Réunir des notices inédites : ${i.topicId}`,
    async run(ctx) {
      const { topicId } = ctx.inputs;
      const { wanted, records, trace } = await harvest(ctx, ctx.topic(), {
        isKnown: (id) =>
          ctx.archive.isSeen(id) ||
          ctx.archive.isRejected(topicId, id) ||
          Boolean(ctx.db.get("SELECT 1 ok FROM candidates WHERE topic_id = ? AND pmid = ?", topicId, id)),
      });
      ctx.stash.records = records;
      return { pmids: records.map((r) => r.pmid), missing: wanted.filter((id) => !records.some((r) => r.pmid === id)), trace };
    },
    commit(ctx, r) {
      for (const rec of ctx.stash.records) ctx.archive.savePublication(rec);
      for (const id of r.missing) ctx.archive.markSeen({ pmid: id }); // chapitre ou notice retirée
      ctx.emit("discovery.harvested", { count: r.pmids.length, topicId: ctx.inputs.topicId });
    },
    next: (ctx, r) => [{ type: "discovery.rank", inputs: { ...ctx.inputs, pmids: r.pmids } }],
    onFailed: (ctx) => [{ type: "discovery.rank", inputs: { ...ctx.inputs, pmids: [] } }],
  },
  {
    type: "discovery.rank",
    civilization: "discovery",
    agent: "discovery.ranker",
    priority: 6,
    deadlineMs: 45_000,
    objective: (i) => `Classer les notices : ${i.topicId}`,
    async run(ctx) {
      const { topicId, pmids } = ctx.inputs;
      const pool = ctx.archive
        .candidates(topicId)
        .map((c) => c.pmid)
        .filter((id) => !pmids.includes(id));
      const records = [...pmids, ...pool]
        .map((id) => ctx.archive.publication(id)?.record)
        .filter((r) => r && !ctx.archive.isKnown(r) && !ctx.archive.beingWritten(r.pmid));
      const params = ctx.strategies.active()?.params ?? {};
      ctx.stash.ranked = rankAll(records, ctx.topic(), {
        ...params,
        now: ctx.now().getTime(),
        similarity: buildSimilarity(ctx.recentArticles()),
        knownEntities: ctx.atlas.knownIds(),
      });
      ctx.stash.fresh = new Set(pmids);
      const accepted = ctx.stash.ranked.filter((r) => r.accepted);
      return {
        accepted: accepted.slice(0, 8).map((r) => ({ pmid: r.record.pmid, total: r.total })),
        acceptedCount: accepted.length,
        rejected: Object.fromEntries(
          Map.groupBy(
            ctx.stash.ranked.filter((r) => !r.accepted),
            (r) => r.exclusion,
          )
            .entries()
            .map(([k, v]) => [k, v.length]),
        ),
        fromPool: pool.length,
      };
    },
    validate: [{ name: "scores-in-range", check: (_r, ctx) => ctx.stash.ranked.every((x) => x.total >= 0 && x.total <= 1) }],
    commit(ctx) {
      for (const r of ctx.stash.ranked) {
        const { record, ...detail } = r;
        if (ctx.stash.fresh.has(record.pmid))
          ctx.decide({
            kind: "ranking",
            subject: record.pmid,
            topicId: ctx.inputs.topicId,
            outcome: r.accepted ? "accepted" : r.exclusion,
            score: r.total,
            reasons: detail,
          });
        if (r.accepted) ctx.archive.saveCandidate(ctx.inputs.topicId, record.pmid, r);
        else if (r.permanent) {
          ctx.archive.markSeen(record);
          ctx.archive.dropCandidate(record.pmid);
        } else ctx.archive.reject(ctx.inputs.topicId, record.pmid, r.total, { exclusion: r.exclusion });
      }
    },
    next: (ctx, r) =>
      ctx.inputs.collectOnly
        ? []
        : r.accepted.length
          ? [{ type: "veritas.screen", inputs: { topicId: ctx.inputs.topicId, tried: ctx.inputs.tried, shortlist: r.accepted.map((a) => a.pmid) } }]
          : nextTopic(ctx),
  },
  {
    type: "veritas.screen",
    civilization: "veritas",
    agent: "veritas.customs",
    priority: 6,
    deadlineMs: 90_000,
    sources: ["europepmc", "crossref"],
    objective: (i) => `Contrôler le statut éditorial de ${i.shortlist.length} notice(s)`,
    async run(ctx) {
      const checks = [];
      for (const pmid of ctx.inputs.shortlist) {
        const pub = ctx.archive.publication(pmid);
        if (!pub) continue;
        if (ctx.archive.beingWritten(pmid) || (!ctx.inputs.commissioned && ctx.archive.isKnown(pub.record))) {
          checks.push({ pmid, status: "already-used", sources: [] });
          continue;
        }
        const { status, sources, access } = await editorialStatus(ctx, pub.record);
        checks.push({ pmid, status, sources, access });
        if (status !== "retracted") return { pmid, checks };
      }
      return { pmid: null, checks };
    },
    commit(ctx, r) {
      for (const c of r.checks) {
        if (c.status !== "already-used") ctx.archive.setRetraction(c.pmid, c.status);
        ctx.decide({
          kind: "screening",
          subject: c.pmid,
          topicId: ctx.inputs.topicId,
          outcome: c.status === "none" ? "cleared" : c.status,
          reasons: { sources: c.sources, access: c.access },
        });
        if (c.status === "retracted") {
          ctx.archive.markSeen({ pmid: c.pmid });
          ctx.archive.dropCandidate(c.pmid);
        }
      }
    },
    next(ctx, r) {
      if (!r.pmid) return nextTopic(ctx);
      const inputs = { topicId: ctx.inputs.topicId, pmid: r.pmid };
      return [
        // Politique stricte : chaîne locale. La chaîne historique reste disponible quand le nuage est autorisé.
        { type: ctx.zero ? "veritas.dossier" : "scriptoria.canonical", inputs, dedupeKey: `write:${r.pmid}` },
        { type: "molecularis.extract", inputs, dedupeKey: `extract:${r.pmid}` },
        { type: "clinica.examine", inputs, dedupeKey: `examine:${r.pmid}` },
      ];
    },
  },
  {
    type: "molecularis.extract",
    civilization: "molecularis",
    agent: "molecularis.lexicographer",
    priority: 5,
    deadlineMs: 20_000,
    objective: (i) => `Reconnaître les entités de PMID ${i.pmid}`,
    async run(ctx) {
      const found = extractEntities(ctx.record());
      const keep = new Set(found.entities.filter((e) => MOLECULAR.has(e.type) || e.type === "publication").map((e) => e.id));
      ctx.stash.found = {
        entities: found.entities.filter((e) => keep.has(e.id)),
        relations: found.relations.filter((r) => keep.has(r.from) && keep.has(r.to)),
      };
      return {
        entities: ctx.stash.found.entities.filter((e) => e.type !== "publication").map((e) => ({ id: e.id, status: e.status })),
        relations: ctx.stash.found.relations.length,
      };
    },
    commit: (ctx) => {
      ctx.atlas.ingest(ctx.stash.found, { source: `PMID:${ctx.inputs.pmid}` });
    },
    next: (ctx, r) =>
      ctx.settings.get("onlineEnrichment")
        ? r.entities
            .filter((e) => /^(drug|peptide|target):/.test(e.id) && !ctx.atlas.raw(e.id)?.attributes.checkedAt)
            .slice(0, 4)
            .map((e) => ({ type: "molecularis.enrich", inputs: { entityId: e.id, pmid: ctx.inputs.pmid }, dedupeKey: `enrich:${e.id}` }))
        : [],
  },
  {
    type: "molecularis.enrich",
    civilization: "molecularis",
    agent: "molecularis.crystallographer",
    priority: 3,
    deadlineMs: 90_000,
    maxAttempts: 2,
    sources: ["pubchem", "uniprot", "pdb"],
    objective: (i) => `Identifier ${i.entityId.split(":")[1]} dans les bases moléculaires`,
    async run(ctx) {
      const e = ctx.atlas.raw(ctx.inputs.entityId);
      if (!e) throw new PermanentError("entité inconnue");
      if (e.type === "target") {
        const p = e.attributes.gene ? await ctx.use("uniprot.read", "protein", e.attributes.gene) : null;
        const s = p ? await ctx.use("pdb.read", "structures", p.accession).catch(() => null) : null;
        return { found: Boolean(p), database: "UniProt", attributes: p ? { protein: p, structures: s } : {}, externalIds: p ? { uniprot: p.accession } : {} };
      }
      const c = await ctx.use("pubchem.read", "compound", e.label.toLowerCase());
      return {
        found: Boolean(c),
        database: "PubChem",
        attributes: c ? { compound: { ...c, structure: undefined, structure3d: undefined }, structure: c.structure, structure3d: c.structure3d } : {},
        externalIds: c ? { pubchem: String(c.cid) } : {},
      };
    },
    commit(ctx, r) {
      ctx.atlas.enrich(ctx.inputs.entityId, {
        attributes: { ...r.attributes, checkedAt: ctx.now().toISOString(), checkedIn: r.database },
        externalIds: r.externalIds,
        status: r.found ? "verified" : undefined,
      });
      ctx.decide({
        kind: "identification",
        subject: ctx.inputs.entityId,
        outcome: r.found ? "identified" : "not-found",
        reasons: { database: r.database, ...r.externalIds },
      });
    },
  },
  {
    type: "clinica.examine",
    civilization: "clinica",
    agent: "clinica.registrar",
    priority: 4,
    deadlineMs: 120_000,
    maxAttempts: 2,
    sources: ["clinicaltrials", "openfda"],
    objective: (i) => `Confronter PMID ${i.pmid} aux registres`,
    async run(ctx) {
      const record = ctx.record();
      const study = classifyStudy(record);
      const { entities } = extractEntities(record);
      const online = ctx.settings.get("onlineEnrichment");
      const notes = [];
      const trials = [];
      for (const e of entities.filter((x) => x.type === "trial").slice(0, 3)) {
        const d = online
          ? await ctx.use("clinicaltrials.read", "trial", e.label).catch(() => {
              notes.push({ code: "registry-unavailable", nct: e.label });
              return null;
            })
          : null;
        trials.push(d ?? { nct: e.label, unread: true });
      }
      const sample = sampleSize(record.abstract);
      for (const t of trials)
        if (t.enrollment && sample && t.enrollmentType === "ACTUAL" && Math.abs(t.enrollment - sample.value) / Math.max(t.enrollment, sample.value) > 0.15)
          notes.push({ code: "enrollment-differs", nct: t.nct, registry: t.enrollment, abstract: sample.value });
      const approvals = [];
      if (online && study.class !== "preclinical") {
        for (const d of entities.filter((x) => ["drug", "peptide"].includes(x.type)).slice(0, 2)) {
          const a = await ctx.use("openfda.read", "approvals", d.label.toLowerCase()).catch(() => null);
          if (a) approvals.push({ entityId: d.id, label: d.label, dossiers: a });
        }
      }
      return {
        study: { type: study.type, class: study.class, level: study.level, basis: study.basis },
        sample,
        comparisons: findComparisons(record.abstract),
        trials,
        approvals,
        notes,
      };
    },
    commit(ctx, r) {
      const graph = { entities: [], relations: [] };
      for (const t of r.trials.filter((x) => !x.unread)) {
        const id = entityId("trial", t.nct);
        const source = `ClinicalTrials.gov:${t.nct}`;
        graph.entities.push({ id, type: "trial", label: t.nct, status: "verified", attributes: t, externalIds: { nct: t.nct } });
        if (t.sponsor) {
          const org = entityId(t.sponsorClass === "INDUSTRY" ? "company" : "institution", t.sponsor);
          graph.entities.push({ id: org, type: org.split(":")[0], label: t.sponsor, status: "verified", attributes: {}, externalIds: {} });
          graph.relations.push({ from: org, type: "sponsors", to: id, status: "verified", source, sourceDate: t.updated });
        }
        for (const i of t.interventions.filter((x) => ["DRUG", "BIOLOGICAL"].includes(x.type))) {
          const known = ["drug", "peptide"].map((k) => entityId(k, i.name)).find((x) => ctx.atlas.raw(x));
          if (known) graph.relations.push({ from: id, type: "tests", to: known, status: "verified", source, sourceDate: t.updated });
        }
      }
      for (const a of r.approvals)
        for (const d of a.dossiers.filter((x) => x.approvedOn)) {
          const id = entityId("approval", d.application);
          graph.entities.push({
            id,
            type: "approval",
            label: `${d.application} (FDA)`,
            status: "verified",
            attributes: { ...d, authority: "FDA" },
            externalIds: { fda: d.application },
          });
          graph.relations.push({
            from: a.entityId,
            type: "approved-by",
            to: id,
            status: "verified",
            source: `openFDA:${d.application}`,
            sourceDate: d.approvedOn,
          });
        }
      // L'essai doit exister avant ses liens, même si MOLECULARIS n'a pas encore rendu les siens.
      ctx.atlas.ingest(graph, { source: `PMID:${ctx.inputs.pmid}` });
      ctx.kv(`dossier:${ctx.inputs.pmid}`, r);
      for (const n of r.notes) ctx.decide({ kind: "registry", subject: ctx.inputs.pmid, outcome: n.code, reasons: n });
    },
  },
  {
    type: "scriptoria.canonical",
    civilization: "scriptoria",
    agent: "scriptoria.canonist",
    fallbackAgent: "scriptoria.extractor",
    priority: 6,
    deadlineMs: 200_000,
    budgetUsd: 0.5,
    maxAttempts: 3,
    objective: (i) => `Réduire PMID ${i.pmid} à des affirmations citées`,
    async run(ctx) {
      const record = ctx.record();
      if (ctx.inputs.mode === "bot" || !ctx.ai.usable) {
        ctx.actAs("scriptoria.extractor");
        return { mode: "bot", canonical: extractiveCanonical(record) };
      }
      const { data, model } = await ctx.use("ai.generate", {
        purpose: "canonical",
        model: ctx.settings.get("modelCanonical"),
        system: CANONICAL_SYSTEM,
        prompt: recordBlock(record),
        schema: CANONICAL_SCHEMA,
        maxTokens: 8_000,
        effort: "low",
      });
      return {
        mode: "ai",
        model,
        canonical: {
          ...data,
          claims: (data.claims ?? [])
            .filter((c) => c?.statement && c?.quote)
            .slice(0, 16)
            .map((c) => ({ ...c, kind: CLAIM_KINDS.includes(c.kind) ? c.kind : "result" })),
        },
      };
    },
    validate: [{ name: "three-claims", check: (r) => r.canonical.claims.length >= 3 || r.mode === "bot" }],
    next: (ctx) => [{ type: "veritas.claims", inputs: studyInputs(ctx, { from: ctx.mission.id }) }],
    onRejected: (ctx) => ctx.create({ type: "scriptoria.canonical", inputs: studyInputs(ctx, { mode: "bot" }) }),
    onFailed: (ctx) => (ctx.inputs.mode === "bot" ? [] : [{ type: "scriptoria.canonical", inputs: studyInputs(ctx, { mode: "bot" }) }]),
  },
  {
    type: "veritas.claims",
    civilization: "veritas",
    agent: "veritas.controller",
    priority: 6,
    deadlineMs: 15_000,
    objective: (i) => `Vérifier chaque citation de PMID ${i.pmid}`,
    async run(ctx) {
      const { canonical, mode } = ctx.resultOf(ctx.inputs.from);
      const claims = verifyClaims(canonical.claims, ctx.record());
      const kept = claims.filter((c) => c.support === "supported");
      return {
        mode,
        claims,
        kept: kept.length,
        dropped: claims.length - kept.length,
        canonical: { ...canonical, claims: kept.map(({ kind, statement, quote }) => ({ kind, statement, quote })) },
      };
    },
    commit: (ctx, r) => {
      for (const c of r.claims.filter((x) => x.support !== "supported"))
        ctx.decide({
          kind: "claim",
          subject: ctx.inputs.pmid,
          topicId: ctx.inputs.topicId,
          outcome: c.support,
          reasons: { statement: c.statement, values: c.details },
        });
    },
    // Trop d'affirmations sans citation exacte : la représentation n'est pas fiable, on repart du texte lui-même.
    next: (ctx, r) =>
      r.mode === "ai" && r.kept < Math.max(3, r.claims.length * 0.6)
        ? [{ type: "scriptoria.canonical", inputs: studyInputs(ctx, { mode: "bot" }) }]
        : [{ type: "scriptoria.write", inputs: studyInputs(ctx, { from: ctx.mission.id, mode: r.mode }) }],
  },
  {
    type: "scriptoria.write",
    civilization: "scriptoria",
    agent: "scriptoria.writer",
    fallbackAgent: "scriptoria.extractor",
    priority: 6,
    deadlineMs: 330_000,
    budgetUsd: 1.2,
    maxAttempts: 3,
    objective: (i) => (i.revision ? `Reprendre la rédaction de PMID ${i.pmid}` : `Rédiger PMID ${i.pmid} en plusieurs langues`),
    async run(ctx) {
      const record = ctx.record();
      const languages = ctx.settings.get("languages");
      const { canonical } = ctx.resultOf(ctx.inputs.from);
      if (ctx.inputs.mode === "bot" || !ctx.ai.usable) {
        ctx.actAs("scriptoria.extractor");
        const g = generateExtractiveArticle(record, ctx.topic(), { languages });
        return { mode: "bot", generator: "extractive", bodyLanguage: "en", content: g.content, imagePrompt: g.imagePrompt };
      }
      const { data, model } = await ctx.use("ai.generate", {
        purpose: ctx.inputs.revision ? "revision" : "writing",
        model: ctx.settings.get("modelWriting"),
        system: writingSystem(languages),
        prompt: writingPrompt({ record, canonical, topic: ctx.topic(), languages, revision: ctx.inputs.revision }),
        schema: writingSchema(languages),
        maxTokens: 20_000,
      });
      const content = toContent(data.versions, languages);
      if (!content) throw new Error("une version linguistique est incomplète");
      return { mode: "ai", generator: `claude:${model}`, bodyLanguage: null, content, imagePrompt: canonical.image_prompt };
    },
    validate: [{ name: "all-languages", check: (r, ctx) => ctx.settings.get("languages").every((l) => r.content[l]?.title) }],
    next: (ctx) => [
      { type: "veritas.verify", inputs: studyInputs(ctx, { from: ctx.inputs.from, draft: ctx.mission.id, revised: Boolean(ctx.inputs.revision) }) },
    ],
    onFailed: (ctx) => (ctx.inputs.mode === "bot" ? [] : [{ type: "scriptoria.write", inputs: { ...ctx.inputs, mode: "bot", revision: undefined } }]),
  },
  {
    type: "veritas.verify",
    civilization: "veritas",
    agent: "veritas.controller",
    priority: 6,
    deadlineMs: 30_000,
    objective: (i) => `Comparer l'article à sa source, PMID ${i.pmid}`,
    async run(ctx) {
      const pub = ctx.archive.publication(ctx.inputs.pmid);
      const draft = ctx.resultOf(ctx.inputs.draft);
      const { canonical, claims } = ctx.resultOf(ctx.inputs.from);
      if (draft.mode === "bot")
        return {
          verdict: pub.retraction === "retracted" ? "blocked" : "extract",
          issues: pub.retraction === "retracted" ? [{ severity: "critical", code: "retracted" }] : [],
          stats: {},
        };
      return verifyArticle({
        record: pub.record,
        canonical,
        content: draft.content,
        study: classifyStudy(pub.record),
        claims: claims.filter((c) => c.support === "supported"),
        drugs: canonical.drugs ?? [],
        retraction: pub.retraction,
      });
    },
    commit: (ctx, r) => {
      ctx.decide({
        kind: "verification",
        subject: ctx.inputs.pmid,
        topicId: ctx.inputs.topicId,
        outcome: r.verdict,
        reasons: { issues: r.issues, stats: r.stats },
      });
      ctx.emit("veritas.verdict", { verdict: r.verdict, pmid: ctx.inputs.pmid, issues: r.issues.length });
    },
    next(ctx, r) {
      const carry = studyInputs(ctx, { from: ctx.inputs.from, draft: ctx.inputs.draft, verification: ctx.mission.id });
      if (r.verdict === "blocked" && !ctx.inputs.revised && !r.issues.some((i) => i.code === "retracted"))
        return [{ type: "scriptoria.write", inputs: studyInputs(ctx, { from: ctx.inputs.from, mode: "ai", revision: revisionNotes(r.issues) }) }];
      if (r.verdict !== "extract" && r.verdict !== "blocked" && ctx.settings.get("aiReview") && ctx.ai.usable)
        return [{ type: "veritas.review", inputs: carry }];
      return [{ type: "visualis.illustrate", inputs: carry }];
    },
  },
  {
    type: "veritas.review",
    civilization: "veritas",
    agent: "veritas.contradictor",
    priority: 6,
    deadlineMs: 200_000,
    budgetUsd: 0.5,
    maxAttempts: 2,
    objective: (i) => `Chercher ce que l'article dit de trop, PMID ${i.pmid}`,
    async run(ctx) {
      const draft = ctx.resultOf(ctx.inputs.draft);
      const { data } = await ctx.use("ai.generate", {
        purpose: "review",
        model: ctx.settings.get("modelReview"),
        system: REVIEW_SYSTEM,
        prompt: reviewPrompt({ record: ctx.record(), content: draft.content }),
        schema: REVIEW_SCHEMA,
        maxTokens: 6_000,
        effort: "medium",
      });
      // Un reproche n'est retenu que si le passage cité existe vraiment dans l'article.
      const text = JSON.stringify(draft.content);
      const issues = (data.issues ?? [])
        .filter((i) => i.excerpt && text.includes(JSON.stringify(i.excerpt).slice(1, -1)))
        .map((i) => ({ severity: i.severity, code: "ai-review", lang: i.lang, excerpt: i.excerpt, statement: i.problem }));
      return { issues, discarded: (data.issues ?? []).length - issues.length };
    },
    commit: (ctx, r) => {
      ctx.decide({
        kind: "verification",
        subject: ctx.inputs.pmid,
        topicId: ctx.inputs.topicId,
        outcome: r.issues.some((i) => i.severity === "critical") ? "blocked" : "reviewed",
        reasons: r,
      });
    },
    next: (ctx) => [{ type: "visualis.illustrate", inputs: { ...ctx.inputs, review: ctx.mission.id } }],
    onFailed: (ctx) => [{ type: "visualis.illustrate", inputs: ctx.inputs }],
  },
  {
    type: "visualis.illustrate",
    civilization: "visualis",
    agent: "visualis.engraver",
    priority: 5,
    deadlineMs: 150_000,
    maxAttempts: 2,
    objective: (i) => `Illustrer PMID ${i.pmid}`,
    async run(ctx) {
      const draft = ctx.resultOf(ctx.inputs.draft);
      const lang = ctx.settings.get("interfaceLanguage");
      const main = draft.content[lang] ?? Object.values(draft.content)[0];
      const external = ctx.settings.get("imageProvider") === "openai" && ctx.images.external && !ctx.inputs.engrave;
      const record = ctx.record();
      const topic = ctx.topic();
      const alts = Object.fromEntries(Object.entries(draft.content).map(([l, c]) => [l, c.imageAlt]));
      if (external) {
        ctx.actAs("visualis.illustrator");
        const image = await ctx.use("image.generate", {
          id: `pmid-${ctx.inputs.pmid}`,
          record,
          topic,
          article: { imagePrompt: draft.imagePrompt, imageAlt: main.imageAlt },
        });
        return { image: { ...image, nature: "conceptual" }, alts };
      }
      // La molécule étudiée, nommée dans le titre, si PubChem en donne la structure ; sinon une évocation du domaine, annoncée comme telle.
      const drugs = extractEntities(record)
        .entities.filter((e) => ["drug", "peptide"].includes(e.type))
        .map((e) => e.label);
      const subject = coverDrug(record.title, drugs);
      const image = await ctx.use("image.paint", {
        id: `pmid-${ctx.inputs.pmid}`,
        seed: ctx.inputs.pmid,
        topic: { theme: themeFor(subject ? [subject] : drugs, topic), hue: topic.hue },
        compound: subject ? ctx.atlas.compoundFor([subject]) : null,
      });
      return { image, alts: image.alts };
    },
    validate: [{ name: "image-labelled", check: (r) => ["conceptual", "structure"].includes(r.image.nature) && Boolean(r.image.file) }],
    next: (ctx) => [{ type: "council.publish", inputs: { ...ctx.inputs, illustration: ctx.mission.id }, dedupeKey: `publish:${ctx.inputs.pmid}` }],
    // Disque plein ou rendu impossible : le texte vérifié ne se perd pas, il sort sans couverture.
    onFailed: (ctx) => [{ type: "council.publish", inputs: { ...ctx.inputs, illustration: null }, dedupeKey: `publish:${ctx.inputs.pmid}` }],
  },
  {
    type: "council.publish",
    civilization: "council",
    agent: "council.editor",
    priority: 8,
    deadlineMs: 15_000,
    objective: (i) => `Statuer sur la publication de PMID ${i.pmid}`,
    async run(ctx) {
      // Deux rédactions de la même étude se sont croisées : la première enregistrée reste, la seconde s'arrête là.
      if (ctx.archive.article(`pmid-${ctx.inputs.pmid}`)) return { articleId: `pmid-${ctx.inputs.pmid}`, status: "duplicate" };
      const { topicId, pmid } = ctx.inputs;
      const verification = ctx.resultOf(ctx.inputs.verification ?? ctx.inputs.draft);
      const review = ctx.inputs.review ? ctx.resultOf(ctx.inputs.review) : null;
      const issues = [...verification.issues, ...(review?.issues ?? [])];
      const verdict = issues.some((i) => i.severity === "critical") ? "blocked" : verification.verdict;
      const semantic = ctx.inputs.semantic && ctx.inputs.semantic !== "unavailable" ? ctx.resultOf(ctx.inputs.semantic) : null;
      const dossier = ctx.inputs.dossier ? ctx.resultOf(ctx.inputs.dossier).dossier : null;
      // Mots médicaux que la retraduction n'a pas retrouvés, puis phrases éloignées de leur preuve.
      const doubts = (ctx.inputs.draft ? (ctx.resultOf(ctx.inputs.draft).rows ?? []) : []).flatMap((r) =>
        (r.doubt ?? []).map((d) => ({ lang: d.lang, text: r[d.lang], words: d.words })),
      );
      const weak = [...doubts, ...(semantic?.weak ?? [])];
      const gate =
        verdict === "blocked"
          ? "blocked"
          : dossier?.injection.suspected
            ? "injection"
            : weak.length
              ? "semantic"
              : ctx.inputs.semantic === "unavailable"
                ? "unchecked"
                : verdict === "factsheet"
                  ? "factsheet"
                  : "ready";
      // Sans autorisation de publier, un article prêt attend une décision humaine comme les autres.
      const status = ctx.settings.get("autoPublish") && ["ready", "factsheet"].includes(gate) ? "published" : "review";
      if (status === "published" && ctx.archive.publishedToday(topicId) >= ctx.settings.get("maxPerTopicPerDay"))
        throw new PauseSignal("quota", "quota du jour atteint pour ce sujet");
      ctx.stash.article = assemble(ctx, {
        verdict,
        issues,
        stats: { ...verification.stats, ...(semantic ? { semantic: { checked: semantic.checked, mean: semantic.mean, weak: semantic.weak.length } } : {}) },
        dossier,
        weak,
      });
      return { articleId: `pmid-${pmid}`, status, verdict, gate, issues: issues.length };
    },
    validate: [
      { name: "source-identified", check: (r, ctx) => r.status === "duplicate" || Boolean(ctx.stash.article.source.pmid && ctx.stash.article.source.url) },
    ],
    commit(ctx, r) {
      if (r.status === "duplicate") {
        ctx.decide({ kind: "publication", subject: ctx.inputs.pmid, topicId: ctx.inputs.topicId, outcome: "duplicate", reasons: { articleId: r.articleId } });
        return;
      }
      if (r.status === "published" && ctx.archive.publishedToday(ctx.inputs.topicId) >= ctx.settings.get("maxPerTopicPerDay"))
        throw new PauseSignal("quota", "quota du jour atteint pour ce sujet");
      const claims = ctx.inputs.from
        ? ctx.resultOf(ctx.inputs.from).claims
        : claimsOf(ctx.resultOf(ctx.inputs.draft), ctx.resultOf(ctx.inputs.dossier).dossier);
      ctx.archive.saveArticle(ctx.stash.article, { status: r.status, verdict: r.verdict, score: ctx.stash.article.ranking?.total, claims, gate: r.gate });
      ctx.decide({
        kind: "publication",
        subject: ctx.inputs.pmid,
        topicId: ctx.inputs.topicId,
        outcome: r.status,
        score: ctx.stash.article.ranking?.total ?? null,
        reasons: { verdict: r.verdict, gate: r.gate, issues: r.issues },
      });
      ctx.emit(r.status === "published" ? "article.published" : "article.review", {
        articleId: r.articleId,
        topicId: ctx.inputs.topicId,
        title: ctx.stash.article.title,
        verdict: r.verdict,
        gate: r.gate,
      });
    },
    next: (ctx, r) => (r.status === "duplicate" ? [] : [{ type: "mnemosyne.index", inputs: studyInputs(ctx) }]),
  },
  {
    type: "mnemosyne.index",
    civilization: "mnemosyne",
    agent: "mnemosyne.archivist",
    priority: 3,
    deadlineMs: 20_000,
    objective: (i) => `Relier PMID ${i.pmid} à l'atlas`,
    async run(ctx) {
      ctx.stash.found = extractEntities(ctx.record());
      return { entities: ctx.stash.found.entities.length, relations: ctx.stash.found.relations.length };
    },
    commit(ctx, r) {
      const done = ctx.atlas.ingest(ctx.stash.found, { source: `PMID:${ctx.inputs.pmid}` });
      ctx.emit("mnemosyne.linked", { entities: done.created.length, relations: r.relations, pmid: ctx.inputs.pmid });
    },
  },
  {
    type: "mnemosyne.evaluate",
    civilization: "mnemosyne",
    agent: "mnemosyne.assessor",
    priority: 2,
    deadlineMs: 60_000,
    maxAttempts: 1,
    objective: () => "Évaluer la méthode de classement sur le corpus de test",
    async run(ctx) {
      return ctx.use("strategy.propose");
    },
    commit(ctx, r) {
      ctx.evolution.save(r);
      const saved = r.params ? ctx.strategies.save(r) : null;
      ctx.decide({
        kind: "strategy",
        subject: saved ? `ranking-v${saved.version}` : "ranking",
        outcome: r.status,
        reasons: { generation: r.generation, realNotices: r.realNotices, trials: r.trials.length, rules: r.rulesVersion, metrics: r.metrics ?? null },
      });
    },
  },
  {
    type: "veritas.watch",
    civilization: "veritas",
    agent: "veritas.watchman",
    priority: 4,
    deadlineMs: 90_000,
    sources: ["pubmed"],
    objective: () => "Rechercher des rétractations parmi les articles publiés",
    async run(ctx) {
      const due = ctx.db
        .all(
          "SELECT a.pmid FROM articles a LEFT JOIN publications p ON p.pmid = a.pmid WHERE a.status = 'published' AND a.pmid IS NOT NULL ORDER BY p.retraction_checked_at IS NOT NULL, p.retraction_checked_at LIMIT 40",
        )
        .map((r) => r.pmid);
      ctx.stash.records = due.length ? await ctx.use("pubmed.fetch", due) : [];
      return { checked: due.length, changed: ctx.stash.records.map((r) => ({ pmid: r.pmid, status: retractionStatus(r) })).filter((r) => r.status !== "none") };
    },
    commit(ctx, r) {
      for (const rec of ctx.stash.records) {
        ctx.archive.savePublication(rec);
        ctx.archive.setRetraction(rec.pmid, retractionStatus(rec));
      }
      for (const c of r.changed.filter((x) => x.status === "retracted")) {
        const row = ctx.db.get("SELECT id FROM articles WHERE pmid = ? AND status = 'published'", c.pmid);
        if (!row) continue;
        ctx.db.run("UPDATE articles SET status = 'retracted' WHERE id = ?", row.id);
        ctx.decide({ kind: "retraction", subject: c.pmid, outcome: "retracted", reasons: { articleId: row.id } });
        ctx.emit("article.retracted", { articleId: row.id, pmid: c.pmid });
      }
    },
  },
  {
    type: "watch.scan",
    civilization: "discovery",
    agent: "discovery.harvester",
    priority: 3,
    deadlineMs: 120_000,
    sources: ["pubmed"],
    objective: (i) => `Veille : ${i.name ?? i.topicId}`,
    async run(ctx) {
      const { topicId } = ctx.inputs;
      const { wanted, records, trace } = await harvest(ctx, ctx.topic(), {
        windows: [30, 180],
        isKnown: (id) => ctx.archive.isRejected(topicId, id) || Boolean(ctx.db.get("SELECT 1 ok FROM candidates WHERE topic_id = ? AND pmid = ?", topicId, id)),
      });
      ctx.stash.ranked = rankAll(records, ctx.topic(), {
        ...(ctx.strategies.active()?.params ?? {}),
        now: ctx.now().getTime(),
        similarity: buildSimilarity(ctx.recentArticles()),
        knownEntities: ctx.atlas.knownIds(),
      });
      return { read: records.length, requested: wanted.length, retained: ctx.stash.ranked.filter((r) => r.accepted).length, trace };
    },
    commit(ctx, r) {
      for (const x of ctx.stash.ranked) {
        const { record, ...detail } = x;
        ctx.archive.savePublication(record);
        ctx.decide({
          kind: "ranking",
          subject: record.pmid,
          topicId: ctx.inputs.topicId,
          outcome: x.accepted ? "accepted" : x.exclusion,
          score: x.total,
          reasons: detail,
        });
        if (x.accepted) {
          ctx.archive.saveCandidate(ctx.inputs.topicId, record.pmid, x);
          ctx.atlas.ingest(extractEntities(record), { source: `PMID:${record.pmid}` });
        } else ctx.archive.reject(ctx.inputs.topicId, record.pmid, x.total, { exclusion: x.exclusion });
      }
      ctx.kv(`scan:${ctx.inputs.topicId}`, ctx.now().toISOString());
      ctx.emit("watch.found", { retained: r.retained, read: r.read });
    },
  },
];

/** Statut éditorial recoupé : PubMed d'abord, puis Europe PMC et Crossref quand ils répondent. */
async function editorialStatus(ctx, record) {
  const sources = [{ source: "PubMed", status: retractionStatus(record) }];
  let access = null;
  if (ctx.settings.get("onlineEnrichment")) {
    const epmc = await ctx.use("europepmc.read", "europePmc", record.pmid).catch(() => undefined);
    sources.push({ source: "Europe PMC", status: epmc === undefined ? "unavailable" : epmc?.retracted ? "retracted" : "none" });
    if (epmc) access = { openAccess: epmc.openAccess, pmcid: epmc.pmcid, citedBy: epmc.citedBy };
    if (record.doi) {
      const cr = await ctx.use("crossref.read", "crossref", record.doi).catch(() => undefined);
      sources.push({ source: "Crossref", status: cr === undefined ? "unavailable" : cr?.retracted ? "retracted" : cr?.concern ? "concern" : "none" });
    }
  }
  const status = ["retracted", "concern", "corrected"].find((s) => sources.some((x) => x.status === s)) ?? "none";
  return { status, sources, access };
}

/** Représentation sans IA : les phrases porteuses du résumé, citées telles quelles. */
export function extractiveCanonical(record) {
  const kindOf = (label) =>
    /method|design|participants|patients/i.test(label)
      ? "method"
      : /result|finding/i.test(label)
        ? "result"
        : /conclu|interpretation/i.test(label)
          ? "conclusion"
          : /safety/i.test(label)
            ? "safety"
            : "context";
  const labelled = (record.abstractSections ?? []).filter((s) => s.label);
  const sentences = (
    labelled.length ? labelled : [{ label: "", text: (record.abstractSections ?? []).map((s) => s.text).join(" ") || record.abstract }]
  ).flatMap((s) =>
    splitSentences(s.text).map((text) => ({
      kind: s.label ? kindOf(s.label) : /conclu|suggest|support/i.test(text) ? "conclusion" : /\d/.test(text) ? "result" : "context",
      text,
    })),
  );
  const chosen = sentences.filter((s) => s.kind !== "context" || /\d/.test(s.text)).slice(0, 10);
  const claims = (chosen.length ? chosen : sentences.slice(0, 5)).map((s) => ({ kind: s.kind, statement: s.text, quote: s.text }));
  const n = sampleSize(record.abstract);
  return {
    question: record.title,
    population: null,
    sample_size: n?.value ?? null,
    conclusion: [...sentences].reverse().find((s) => s.kind === "conclusion")?.text ?? null,
    limitations: [],
    drugs: [],
    claims,
  };
}

/** Affirmations d'un article local : chaque phrase, ses trois langues et la preuve exacte. Pour une fiche : les preuves elles-mêmes. */
function claimsOf(draft, dossier) {
  const quote = (id) => dossier.assertions.find((a) => a.id === id)?.quote ?? "";
  if (draft.mode === "local")
    return draft.rows
      .filter((r) => !["title", "dek"].includes(r.slot))
      .map((r) => ({
        kind: { methods: "method", results: "result", meaning: "conclusion" }[r.slot] ?? "context",
        statement: r.en,
        quote: quote(r.refs[0]),
        support: "supported",
        details: { refs: r.refs, texts: Object.fromEntries(["fr", "en", "ar"].filter((l) => r[l]).map((l) => [l, r[l]])), quotes: r.refs.map(quote) },
      }));
  return dossier.assertions.map((a) => ({
    kind: { methods: "method", results: "result", meaning: "conclusion", safety: "safety" }[a.kind] ?? "context",
    statement: a.quote,
    quote: a.quote,
    support: "supported",
    details: { refs: [a.id] },
  }));
}

function assemble(ctx, { verdict, issues, stats, dossier = null, weak = [] }) {
  const { topicId, pmid } = ctx.inputs;
  const record = ctx.record();
  const topic = ctx.topic();
  const draft = ctx.resultOf(ctx.inputs.draft);
  const { image, alts } = ctx.inputs.illustration ? ctx.resultOf(ctx.inputs.illustration) : { image: null, alts: {} };
  const canonical = ctx.inputs.from ? ctx.resultOf(ctx.inputs.from).canonical : null;
  const primary = ctx.settings.get("interfaceLanguage") in draft.content ? ctx.settings.get("interfaceLanguage") : Object.keys(draft.content)[0];
  const content = Object.fromEntries(Object.entries(draft.content).map(([l, { imageAlt, ...c }]) => [l, c]));
  const ranking = ctx.db.get("SELECT reasons FROM decisions WHERE kind = 'ranking' AND subject = ? AND topic_id = ? ORDER BY id DESC LIMIT 1", pmid, topicId);
  const study = classifyStudy(record);
  return {
    id: `pmid-${pmid}`,
    createdAt: ctx.now().toISOString(),
    language: primary,
    languages: Object.keys(content),
    bodyLanguage: draft.bodyLanguage,
    topic: { id: topicId, label: topic.label[primary] ?? topic.id, labels: topic.label, theme: topic.theme, hue: topic.hue },
    ...content[primary],
    content,
    image: image ? { ...image, alt: alts[primary], alts } : null,
    generator: draft.generator,
    cycleId: ctx.mission.cycleId,
    study: {
      type: study.type,
      class: study.class,
      level: study.level,
      basis: study.basis[0],
      abstractOnly: true,
      sample: sampleSize(record.abstract)?.value ?? null,
    },
    canonical: draft.mode === "ai" ? canonical : null,
    mode: draft.mode,
    ...(weak.length ? { weak: weak.slice(0, 6).map(({ lang, text, words }) => ({ lang, text, ...(words ? { words } : {}) })) } : {}),
    ...(dossier
      ? {
          evidence: {
            phase: dossier.study.phase,
            randomized: dossier.study.randomized,
            arms: dossier.arms,
            duration: dossier.duration,
            population: dossier.population,
            endpoint: dossier.endpoint,
            results: dossier.results,
            limitations: dossier.limitations,
            funding: dossier.funding,
            conflicts: dossier.conflicts,
            unknown: dossier.unknown,
            sourceHash: dossier.source.hash,
            revisedOn: dossier.source.revisedOn,
            preprint: dossier.status.preprint,
            why: draft.why ?? null,
            blockedBy: draft.blockedBy ?? null,
          },
        }
      : {}),
    figures: dossier ? dossier.results.filter((r) => r.kind === "comparison") : findComparisons(record.abstract),
    verification: { verdict, issues, stats },
    ranking: ranking ? (({ total, criteria }) => ({ total, criteria }))(JSON.parse(ranking.reasons)) : null,
    source: {
      pmid,
      doi: record.doi,
      pmcid: record.pmcid,
      url: record.url,
      doiUrl: record.doi ? `https://doi.org/${record.doi}` : "",
      title: record.title,
      journal: record.journal,
      journalAbbrev: record.journalAbbrev,
      pubDate: record.pubDate,
      entrezDate: record.entrezDate,
      authors: record.authors,
      publicationTypes: record.publicationTypes,
      meshTerms: record.meshTerms,
      keywords: record.keywords,
    },
  };
}
