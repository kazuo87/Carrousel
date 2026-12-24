/**
 * Chaîne de production sans facture d'API :
 *   dossier de preuves → rédaction locale (ou fiche factuelle) → versions → contrôle par règles → contrôle sémantique
 *   → illustration → file de revue.
 * Chaque étape est une mission : une coupure ne fait refaire que l'étape interrompue.
 */
import { PermanentError } from "./missions.js";
import { buildDossier, DOSSIER_VERSION } from "./science/dossier.js";
import { factSheet } from "./science/factsheet.js";
import { namesDrug } from "./science/names.js";
import { tierOf } from "./resources.js";
import { classifyStudy } from "./science/study.js";
import { verifyArticle } from "./science/evidence.js";
import { semanticCheck } from "./science/semantic.js";
import { assembleContent, complete, translateRows, writeMaster } from "./local/compose.js";

const carry = (ctx, extra = {}) => ({ topicId: ctx.inputs.topicId, pmid: ctx.inputs.pmid, dossier: ctx.inputs.dossier, ...extra });
const sheet = (ctx, why, blockedBy = undefined) => [{ type: "scriptoria.sheet", inputs: carry(ctx, { why, ...(blockedBy?.length ? { blockedBy } : {}) }) }];
const report = (ctx, log) => {
  for (const l of log)
    ctx.decide({
      kind: "sentence",
      subject: ctx.inputs.pmid,
      topicId: ctx.inputs.topicId,
      outcome: l.stage === "dropped" ? "dropped" : "rewritten",
      reasons: l,
    });
};
/** Une génération locale peut être longue sur un ordinateur modeste : le délai suit le réglage de l'utilisateur. */
const localDeadline = (settings) => settings.get("localMaxMinutes") * 60_000;
const generator = (ctx) => (request) => ctx.use("local.generate", request);

/** Dossier enregistré, ou reconstruit si la notice a changé depuis. */
export function dossierOf(ctx) {
  const id = ctx.inputs.dossier;
  if (!id) throw new PermanentError("dossier absent");
  return ctx.resultOf(id).dossier;
}

export const ZERO_TYPES = [
  {
    type: "council.audit",
    civilization: "council",
    agent: "council.economist",
    role: "chief-economist",
    priority: 2,
    deadlineMs: 20_000,
    objective: () => "Arrêter les comptes : coûts confirmés, estimés, inconnus",
    async run(ctx) {
      return ctx.economy();
    },
    commit: (ctx, r) => ctx.decide({ kind: "economy", subject: r.day, outcome: r.apiUsd === 0 ? "zero-confirmed" : "spent", reasons: r }),
  },
  {
    type: "council.resources",
    civilization: "council",
    agent: "council.surveyor",
    role: "resource-scan",
    priority: 3,
    deadlineMs: 120_000,
    maxAttempts: 2,
    objective: () => "Relever les ressources de l'ordinateur",
    async run(ctx) {
      return ctx.use("resources.scan");
    },
    commit: (ctx, r) => {
      // Relevé écourté sur un ordinateur occupé : le matériel, lui, n'a pas changé depuis le dernier relevé complet.
      const last = r.complete === false ? ctx.kv("resources") : null;
      if (last) {
        if (!r.gpu.length) r.gpu = last.gpu;
        r.cpu.cores ??= last.cpu.cores;
        r.unknown = r.unknown.filter((x) => !(x === "gpu" && r.gpu.length) && !(x === "cpu.cores" && r.cpu.cores));
        r.tier = tierOf(r);
      }
      ctx.kv("resources", r);
      ctx.emit("resources.scanned", { tier: r.tier, freeMb: r.ram.freeMb });
    },
  },
  {
    type: "veritas.dossier",
    civilization: "veritas",
    agent: "veritas.controller",
    role: "scientific-guardian",
    priority: 6,
    deadlineMs: 15_000,
    objective: (i) => `Constituer le dossier de preuves de PMID ${i.pmid}`,
    async run(ctx) {
      return { dossier: buildDossier(ctx.record()) };
    },
    validate: [{ name: "has-evidence", check: (r) => r.dossier.assertions.length >= 3 }],
    commit(ctx, { dossier }) {
      ctx.db.run(
        "INSERT OR REPLACE INTO dossiers (pmid, source_hash, version, created_at, body) VALUES (?, ?, ?, ?, ?)",
        ctx.inputs.pmid,
        dossier.source.hash,
        DOSSIER_VERSION,
        ctx.now().toISOString(),
        JSON.stringify(dossier),
      );
      if (dossier.injection.suspected)
        ctx.decide({
          kind: "injection",
          subject: ctx.inputs.pmid,
          topicId: ctx.inputs.topicId,
          outcome: "suspected",
          reasons: { removed: dossier.injection.removed },
        });
    },
    next(ctx, { dossier }) {
      const inputs = { topicId: ctx.inputs.topicId, pmid: ctx.inputs.pmid, dossier: ctx.mission.id };
      // Peu de preuves : une fiche exacte vaut mieux qu'un article étiré.
      const usable = ctx.local.ready && dossier.assertions.length >= 4 && !dossier.injection.suspected;
      return usable
        ? [{ type: "scriptoria.master", inputs, deadlineMs: localDeadline(ctx.settings) }]
        : [
            {
              type: "scriptoria.sheet",
              inputs: { ...inputs, why: ctx.local.ready ? (dossier.injection.suspected ? "injection" : "thin-evidence") : "no-model" },
            },
          ];
    },
  },
  {
    type: "scriptoria.master",
    local: true,
    civilization: "scriptoria",
    agent: "scriptoria.writer",
    role: "local-factory",
    priority: 6,
    deadlineMs: 720_000,
    maxAttempts: 2,
    objective: (i) => `Rédiger l'article maître de PMID ${i.pmid} à partir de ses preuves`,
    async run(ctx) {
      return writeMaster(dossierOf(ctx), generator(ctx), { seed: 7 + ctx.mission.attempts });
    },
    commit: (ctx, r) => report(ctx, r.log),
    next(ctx, r) {
      if (!complete(r.rows.map((x) => ({ ...x, text: x.en })))) return sheet(ctx, "incomplete-master");
      const languages = ctx.settings.get("languages").filter((l) => l !== "en");
      return languages.length
        ? [
            {
              type: "scriptoria.translate",
              inputs: carry(ctx, { from: ctx.mission.id, lang: languages[0], rest: languages.slice(1) }),
              deadlineMs: localDeadline(ctx.settings),
            },
          ]
        : [{ type: "veritas.fidelity", inputs: carry(ctx, { from: ctx.mission.id }) }];
    },
    onFailed: (ctx) => sheet(ctx, "generation-failed"),
  },
  {
    type: "scriptoria.translate",
    local: true,
    civilization: "scriptoria",
    agent: "scriptoria.translator",
    role: "local-factory",
    priority: 6,
    deadlineMs: 720_000,
    maxAttempts: 2,
    objective: (i) => `Version ${i.lang} de PMID ${i.pmid}, phrase par phrase`,
    async run(ctx) {
      const { rows, model, digest } = ctx.resultOf(ctx.inputs.from);
      return {
        ...(await translateRows(rows, ctx.inputs.lang, dossierOf(ctx), generator(ctx), {
          seed: 7 + ctx.mission.attempts,
          // L'arabe est la langue où le modèle se trompe le plus de mots.
          backCheck: ctx.inputs.lang === "ar" && ctx.settings.get("backCheck"),
        })),
        model,
        digest,
      };
    },
    commit: (ctx, r) => report(ctx, r.log),
    next(ctx, r) {
      if (!complete(r.rows)) return sheet(ctx, `incomplete-${ctx.inputs.lang}`);
      const [lang, ...rest] = ctx.inputs.rest ?? [];
      return lang
        ? [{ type: "scriptoria.translate", inputs: carry(ctx, { from: ctx.mission.id, lang, rest }), deadlineMs: localDeadline(ctx.settings) }]
        : [{ type: "veritas.fidelity", inputs: carry(ctx, { from: ctx.mission.id }) }];
    },
    onFailed: (ctx) => sheet(ctx, "translation-failed"),
  },
  {
    type: "scriptoria.sheet",
    civilization: "scriptoria",
    agent: "scriptoria.extractor",
    role: "local-factory",
    priority: 6,
    deadlineMs: 15_000,
    objective: (i) => `Composer la fiche factuelle de PMID ${i.pmid}`,
    async run(ctx) {
      const dossier = dossierOf(ctx);
      const content = Object.fromEntries(ctx.settings.get("languages").map((l) => [l, factSheet(dossier, ctx.topic(), l)]));
      return { mode: "sheet", why: ctx.inputs.why, blockedBy: ctx.inputs.blockedBy ?? null, generator: "regles", content, rows: [] };
    },
    next: (ctx) => [{ type: "veritas.fidelity", inputs: carry(ctx, { draft: ctx.mission.id }) }],
  },
  {
    type: "veritas.fidelity",
    civilization: "veritas",
    agent: "veritas.controller",
    role: "scientific-guardian",
    priority: 6,
    deadlineMs: 30_000,
    objective: (i) => `Comparer les trois langues de PMID ${i.pmid} à la source`,
    async run(ctx) {
      const pub = ctx.archive.publication(ctx.inputs.pmid);
      const dossier = dossierOf(ctx);
      let draft;
      if (ctx.inputs.draft) draft = ctx.resultOf(ctx.inputs.draft);
      else {
        const { rows, model, digest } = ctx.resultOf(ctx.inputs.from);
        const languages = ctx.settings.get("languages");
        const content = Object.fromEntries(
          languages.map((l) => [
            l,
            assembleContent(
              rows.map((r) => ({ ...r, text: r[l] })),
              l,
              dossier,
            ),
          ]),
        );
        draft = { mode: "local", generator: `local:${model}`, digest, content, rows };
      }
      const check = verifyArticle({
        record: pub.record,
        canonical: {},
        content: draft.content,
        study: classifyStudy(pub.record),
        claims: [],
        // Seul un médicament du titre doit être nommé ; les autres sont contrôlés phrase par phrase.
        drugs: draft.mode === "local" ? dossier.drugs.filter((d) => namesDrug(pub.record.title, d)).slice(0, 2) : [],
        retraction: pub.retraction,
      });
      return {
        ...draft,
        verdict: draft.mode === "sheet" && check.verdict !== "blocked" ? "factsheet" : check.verdict,
        issues: check.issues,
        stats: check.stats,
      };
    },
    commit: (ctx, r) => {
      ctx.decide({
        kind: "verification",
        subject: ctx.inputs.pmid,
        topicId: ctx.inputs.topicId,
        outcome: r.verdict,
        reasons: { issues: r.issues, stats: r.stats, mode: r.mode, why: r.why },
      });
      ctx.emit("veritas.verdict", { verdict: r.verdict, pmid: ctx.inputs.pmid, issues: r.issues.length });
    },
    next(ctx, r) {
      const inputs = carry(ctx, { draft: ctx.mission.id });
      // Une rédaction locale refusée laisse place à la fiche exacte ; une fiche refusée va en revue avec ses motifs.
      if (r.verdict === "blocked" && r.mode === "local" && !r.issues.some((i) => i.code === "retracted"))
        return sheet(
          ctx,
          "verification-blocked",
          r.issues.filter((i) => i.severity !== "minor").map(({ code, lang, value }) => ({ code, lang, value })),
        );
      return r.mode === "local" && ctx.local.embeddings && ctx.settings.get("semanticCheck")
        ? [{ type: "veritas.semantic", inputs, deadlineMs: localDeadline(ctx.settings) }]
        : [{ type: "visualis.illustrate", inputs }];
    },
  },
  {
    type: "veritas.semantic",
    local: true,
    civilization: "veritas",
    agent: "veritas.linguist",
    role: "scientific-guardian",
    priority: 6,
    deadlineMs: 300_000,
    maxAttempts: 2,
    objective: (i) => `Confronter le sens des phrases à leurs preuves, PMID ${i.pmid}`,
    async run(ctx) {
      const { rows } = ctx.resultOf(ctx.inputs.draft);
      const { scores, weak } = await semanticCheck({
        rows,
        languages: ctx.settings.get("languages"),
        dossier: dossierOf(ctx),
        embed: (texts) => ctx.use("local.embed", texts),
      });
      const mean = scores.reduce((n, s) => n + s.evidence, 0) / (scores.length || 1);
      return { checked: scores.length, mean: Math.round(mean * 1000) / 1000, weak: weak.slice(0, 12) };
    },
    commit: (ctx, r) =>
      ctx.decide({
        kind: "semantic",
        subject: ctx.inputs.pmid,
        topicId: ctx.inputs.topicId,
        outcome: r.weak.length ? "doubt" : "consistent",
        score: r.mean,
        reasons: r,
      }),
    next: (ctx) => [{ type: "visualis.illustrate", inputs: { ...ctx.inputs, semantic: ctx.mission.id } }],
    // Contrôle impossible : l'article part en revue avec cette mention, il n'est pas réputé contrôlé.
    onFailed: (ctx) => [{ type: "visualis.illustrate", inputs: { ...ctx.inputs, semantic: "unavailable" } }],
  },
];
