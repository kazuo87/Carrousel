/** API de Genesis, indépendante du transport. Les routes sont déclarées dans src/api/routes.js. */
import os from "node:os";
import { matchRoute } from "../api/routes.js";
import { publicErrorMessage } from "../api/redact.js";
import { TOPICS } from "../topics.js";
import { MODELS } from "./ai/pricing.js";
import { LOCAL_MODELS, RUNTIME } from "./local/catalog.js";
import { SOURCES } from "./sources/http.js";
import { TOOLS } from "./civilizations.js";
import { loadCorpus } from "./strategies.js";

const ok = (body) => ({ status: 200, body });
const bad = (error, extra = {}) => ({ status: 400, body: { error, ...extra } });
const missing = { status: 404, body: { error: "introuvable" } };
const outcome = (r) => (r.ok ? ok(r) : { status: r.error === "introuvable" || r.errors?.[0] === "introuvable" ? 404 : 409, body: r });
/** Le plus grand modèle validé par le banc d'essai que l'ordinateur peut porter sans gêner le reste. */
const recommend = (r) => (!r || r.tier === "medium" || r.tier === "large" ? "gemma-4-e4b" : r.tier === "small" ? "gemma-4-e2b" : null);
const int = (v, fallback, min, max) => {
  const n = Number(v);
  return v !== null && v !== "" && Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export function createGenesisRouter(g) {
  // Le contrôle complet relit toute la base : une fois par heure suffit.
  let checked = { at: 0, result: null };
  const integrity = () => {
    if (Date.now() - checked.at > 3_600_000) checked = { at: Date.now(), result: g.db.integrity() };
    return checked.result;
  };

  const localState = () => ({
    ...g.local.status(),
    enabled: g.settings.get("localEnabled"),
    selected: g.settings.get("localModel"),
    runtime: { ...(({ name, tag, licence, home }) => ({ name, tag, licence, home }))(RUNTIME), present: Boolean(g.install.executable) },
    models: g.install.list(),
    freeMb: g.install.freeMb(),
    recommended: recommend(g.kv("resources")),
    last: g.lastInstall ?? null,
  });

  const routes = {
    "GET /healthz": () => ok({ ok: true }),

    "GET /api/genesis/state": () =>
      ok({
        now: g.now().toISOString(),
        settings: g.settings.all(),
        counts: g.archive.counts(),
        missions: g.engine.counts(),
        quota: g.archive.quota(),
        treasury: (({ limits, spent, remaining, day }) => ({ limits, spent, remaining, day }))(g.treasury.summary(1)),
        resources: g.kv("resources") ?? null,
        policy: g.governor.strict ? "ZERO_API_STRICT" : "CAPPED_CLOUD",
        local: {
          ...g.local.status(),
          enabled: g.settings.get("localEnabled"),
          installing: g.install.job?.id ?? null,
          waiting: g.db.get("SELECT error FROM missions WHERE state = 'PAUSED' AND reason = 'resources' LIMIT 1")?.error ?? null,
        },
        ai: { status: g.ai.status(), provider: g.ai.provider.id, model: g.settings.get("modelWriting") },
        scheduler: g.scheduler?.status() ?? null,
        civilizations: g.registry.list({ day: g.archive.today() }),
        topics: TOPICS.map((t) => ({ id: t.id, label: t.label, hue: t.hue, theme: t.theme, enabled: !g.settings.get("disabledTopics").includes(t.id) })),
        strategy: (({ version, params, metrics }) => ({ version, params, metrics }))(g.strategies.active()),
        recovered: g.recovered,
        imported: g.legacy,
      }),
    "GET /api/genesis/events": (q) =>
      ok({ events: g.bus.recent({ after: int(q.get("after"), 0, 0, 1e12), civilizationId: q.get("civilization"), limit: int(q.get("limit"), 80, 1, 400) }) }),

    "GET /api/missions": (q) =>
      ok(
        g.engine.list({
          state: q.get("state") || undefined,
          civilizationId: q.get("civilization") || undefined,
          cycleId: q.get("cycle") || undefined,
          limit: int(q.get("limit"), 60, 1, 300),
          offset: int(q.get("offset"), 0, 0, 1e7),
        }),
      ),
    "GET /api/missions/:id": (_q, { id }) => {
      const m = g.engine.get(id);
      return m ? ok(m) : missing;
    },
    "POST /api/missions/:id/cancel": (_q, { id }) => outcome(g.engine.cancel(id)),
    "POST /api/missions/:id/pause": (_q, { id }) => outcome(g.engine.pause(id)),
    "POST /api/missions/:id/resume": (_q, { id }) => outcome(g.engine.resume(id)),
    "POST /api/cycles/:id/cancel": (_q, { id }) => ok(g.engine.cancelCycle(id)),
    "POST /api/run": () => ok(g.tick()),

    "POST /api/civilizations": (_q, _p, body) => outcome(g.registry.create(body ?? {})),
    "PATCH /api/civilizations/:id": (_q, { id }, body) => {
      const r = g.registry.update(id, body ?? {});
      if (r.ok) g.engine.wake();
      return outcome(r);
    },
    "DELETE /api/civilizations/:id": (_q, { id }) => outcome(g.registry.remove(id)),
    "POST /api/civilizations/:id/scan": (_q, { id }) => outcome(g.scan(id)),

    "GET /api/articles": (q) => {
      const status = q.get("status") || "published";
      if (!["published", "review", "withdrawn", "retracted", "visible", "all"].includes(status)) return bad("status");
      return ok(
        g.archive.articles({
          topic: q.get("topic") || undefined,
          status,
          q: q.get("q") || undefined,
          limit: int(q.get("limit"), 30, 1, 100),
          offset: int(q.get("offset"), 0, 0, 1e6),
        }),
      );
    },
    "GET /api/articles/:id": (_q, { id }) => {
      const a = g.archive.article(id);
      return a ? ok({ ...a, dossier: g.kv(`dossier:${a.source?.pmid}`) }) : missing;
    },
    "POST /api/articles/:id/rewrite": (_q, { id }) => outcome(g.rewrite(id)),
    "POST /api/articles/:id/decision": (_q, { id }, body) => {
      const r = g.db.tx(() => {
        const done = g.archive.decide(id, body?.action);
        if (done.ok) {
          const topic = g.db.get("SELECT topic_id t, pmid FROM articles WHERE id = ?", id);
          g.archive.decision({
            civilizationId: "council",
            agentId: "user",
            kind: "human-review",
            subject: topic.pmid ?? id,
            topicId: topic.t,
            outcome: done.status,
          });
          g.bus.emit(done.status === "published" ? "article.published" : "article.withdrawn", {
            civilizationId: "council",
            payload: { articleId: id, topicId: topic.t },
          });
        }
        return done;
      });
      return outcome(r);
    },
    "POST /api/articles/:id/feedback": (_q, { id }, body) => {
      if (!["useful", "irrelevant", "error"].includes(body?.kind)) return bad("kind");
      if (!g.db.get("SELECT 1 ok FROM articles WHERE id = ?", id)) return missing;
      g.db.run(
        "INSERT INTO feedback (article_id, kind, note, at) VALUES (?, ?, ?, ?)",
        id,
        body.kind,
        String(body.note ?? "").slice(0, 1000) || null,
        g.now().toISOString(),
      );
      g.bus.emit("feedback.received", { civilizationId: "mnemosyne", payload: { kind: body.kind, articleId: id } });
      return ok({ ok: true });
    },

    "GET /api/radar": (q) => ok({ publications: g.archive.radar({ days: int(q.get("days"), 14, 1, 365), limit: int(q.get("limit"), 160, 1, 400) }) }),
    "GET /api/publications/:id": (_q, { id }) => {
      const p = g.archive.publication(id);
      if (!p) return missing;
      const { record, ...row } = p;
      return ok({
        ...row,
        abstract: record.abstract,
        abstractSections: record.abstractSections,
        authors: record.authors,
        publicationTypes: record.publicationTypes,
        meshTerms: record.meshTerms,
        url: record.url,
        article: g.db.get("SELECT id, status FROM articles WHERE pmid = ?", id) ?? null,
        dossier: g.kv(`dossier:${id}`),
        decisions: g.db
          .all("SELECT kind, outcome, score, reasons, at, topic_id topicId FROM decisions WHERE subject = ? ORDER BY id DESC LIMIT 20", id)
          .map((d) => ({ ...d, reasons: JSON.parse(d.reasons) })),
      });
    },
    "POST /api/publications/:id/commission": (_q, { id }, body) => outcome(g.commission(id, body?.topicId)),

    "GET /api/clinical": (q) => {
      const rows = g.db.all(
        "SELECT k.value, p.pmid, p.title, p.published_on publishedOn, p.retraction, a.id articleId FROM kv k JOIN publications p ON k.key = 'dossier:' || p.pmid LEFT JOIN articles a ON a.pmid = p.pmid ORDER BY p.discovered_at DESC LIMIT ?",
        int(q.get("limit"), 80, 1, 200),
      );
      return ok({ dossiers: rows.map(({ value, ...r }) => ({ ...r, ...JSON.parse(value) })) });
    },

    "GET /api/atlas/entities": (q) =>
      ok(
        g.atlas.search({
          type: q.get("type") || undefined,
          q: q.get("q") || undefined,
          limit: int(q.get("limit"), 60, 1, 200),
          offset: int(q.get("offset"), 0, 0, 1e6),
        }),
      ),
    "GET /api/atlas/entities/:id": (_q, { id }) => {
      const e = g.atlas.entity(id);
      return e ? ok(e) : missing;
    },
    "GET /api/atlas/graph": (q) =>
      ok(g.atlas.graph({ focus: q.get("focus") || undefined, perspective: q.get("perspective") || undefined, limit: int(q.get("limit"), 110, 5, 250) })),

    "GET /api/decisions": (q) =>
      ok({
        decisions: g.archive.decisions({
          civilizationId: q.get("civilization") || undefined,
          kind: q.get("kind") || undefined,
          limit: int(q.get("limit"), 60, 1, 200),
          offset: int(q.get("offset"), 0, 0, 1e6),
        }),
      }),
    "GET /api/memory": () =>
      ok({
        timeline: g.archive.timeline(),
        strategies: g.strategies.list(),
        feedback: g.db.all("SELECT kind, count(*) n FROM feedback GROUP BY kind"),
        counts: g.archive.counts(),
        corpus: (({ version, note, sets }) => ({ version, note, sets: sets.length, records: sets.reduce((n, s) => n + s.records.length, 0) }))(loadCorpus()),
      }),
    "POST /api/strategies/evaluate": () => ok(g.engine.create({ type: "mnemosyne.evaluate", dedupeKey: "evaluate" })),
    "POST /api/strategies/:id/activate": (_q, { id }) => outcome(g.strategies.activate(Number(id))),

    "GET /api/treasury": () => ok({ ...g.treasury.summary(), calls: g.treasury.calls(40), prices: MODELS }),
    "GET /api/health": () =>
      ok({
        database: {
          version: g.db.version,
          integrity: integrity(),
          bytes: g.db.get("SELECT page_count * page_size n FROM pragma_page_count(), pragma_page_size()").n,
        },
        sources: Object.entries(SOURCES).map(([id, s]) => {
          const h = g.db.get("SELECT * FROM source_health WHERE source = ?", id);
          return {
            id,
            label: s.label,
            home: s.home,
            ok: h?.ok ?? 0,
            failed: h?.failed ?? 0,
            lastOkAt: h?.last_ok_at ?? null,
            lastErrorAt: h?.last_error_at ?? null,
            lastError: publicErrorMessage(h?.last_error),
            avgMs: h?.avg_ms ? Math.round(h.avg_ms) : null,
          };
        }),
        ai: {
          status: g.ai.status(),
          provider: g.ai.provider.id,
          circuitOpenUntil: g.ai.openUntil > g.now().getTime() ? new Date(g.ai.openUntil).toISOString() : null,
        },
        engine: { running: [...g.engine.running.keys()], counts: g.engine.counts(), recovered: g.recovered },
        scheduler: g.scheduler?.status() ?? null,
        process: {
          node: process.versions.node,
          memoryMb: Math.round(process.memoryUsage().rss / 1048576),
          heapMb: Math.round(process.memoryUsage().heapUsed / 1048576),
          uptimeS: Math.round(process.uptime()),
          cpuUserMs: Math.round(process.cpuUsage().user / 1000),
          cores: os.cpus().length,
        },
        tools: TOOLS,
      }),

    /* Interface classique, conservée comme solution de repli. */
    "GET /api/topics": () => ok(TOPICS.map((t) => ({ id: t.id, label: t.label.fr, labels: t.label, theme: t.theme, hue: t.hue }))),
    "GET /api/status": () =>
      ok({
        now: g.now().toISOString(),
        intervalMinutes: g.settings.get("intervalMinutes"),
        language: g.settings.get("interfaceLanguage"),
        languages: g.settings.get("languages"),
        articleCount: g.archive.counts().articles,
        seenCount: g.archive.counts().seen,
        quota: g.archive.quota(),
        scheduler: g.scheduler?.status() ?? null,
        state: { runs: g.scheduler?.status().runs ?? 0, lastRunAt: null, lastSuccessAt: null, lastError: null, lastResult: null },
        generators: { article: g.ai.usable ? `claude:${g.settings.get("modelWriting")}` : "extractive", image: g.settings.get("imageProvider") },
      }),

    "GET /api/economy": (q) => {
      const { total, byAgent, byTask, byModel } = g.ledger.summary(int(q.get("days"), 30, 1, 400));
      return ok({
        governor: g.governor.summary(),
        limits: g.governor.limits(),
        total,
        byAgent,
        byTask,
        byModel,
        production: g.archive.production(),
        funnel: g.archive.funnel(),
        resources: g.kv("resources") ?? null,
        localHours: g.localHours(),
      });
    },
    "GET /api/local": () => ok(localState()),
    // Le téléchargement dure plusieurs minutes : la réponse part tout de suite, l'état se lit ensuite.
    "POST /api/local/:id/install": (_q, { id }) => {
      if (!LOCAL_MODELS[id]) return missing;
      const job = g.installLocal(id);
      return job.ok ? ok({ ...job, ...localState() }) : { status: 409, body: job };
    },
    "POST /api/local/cancel": () => ok({ ...g.install.cancel(), ...localState() }),
    "DELETE /api/local/:id": async (_q, { id }) => {
      if (!LOCAL_MODELS[id]) return missing;
      await g.local.stop();
      const r = g.install.remove(id);
      return r.ok ? ok({ ...r, ...localState() }) : { status: 409, body: r };
    },
    "POST /api/resources/scan": () => ok(g.engine.create({ type: "council.resources", dedupeKey: "resources" })),
    "GET /api/experiments": () => ok({ experiments: g.evolution.list() }),
    "GET /api/settings": () => ok({ settings: g.settings.all(), models: MODELS }),
    "PATCH /api/settings": (_q, _p, body) => {
      const r = g.settings.update(body, g.now());
      return r.ok ? ok({ ...r, settings: g.settings.all() }) : { status: 422, body: r };
    },
  };

  return async ({ method, pathname, searchParams, body }) => {
    const match = matchRoute(method, pathname);
    const handler = match && routes[`${method} ${match.pattern}`];
    return handler ? handler(searchParams ?? new URLSearchParams(), match.params, body) : null;
  };
}
