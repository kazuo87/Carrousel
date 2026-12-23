/**
 * Routes JSON de l'application classique, indépendantes du transport : le serveur HTTP et
 * l'application de bureau appellent la même fonction.
 */
import { publicErrorMessage } from "./redact.js";

/** Représentation publique d'un article (sans chemin de fichier local). */
export function publicArticle(article) {
  const { image, ...rest } = article;
  return { ...rest, image: image ? { url: image.url, alt: image.alt, alts: image.alts ?? null, provider: image.provider } : null };
}

/**
 * @returns {(req: {method: string, pathname: string, searchParams: URLSearchParams}) => Promise<{status: number, body: any}|null>}
 *   null quand la route n'appartient pas à l'API JSON.
 */
export function createClassicRouter({ config, store, scheduler, runNow, topics, meta, getQuota = null }) {
  return async function handle({ method, pathname, searchParams }) {
    const get = method === "GET" || method === "HEAD";
    if (get && pathname === "/healthz") return { status: 200, body: { ok: true } };

    if (get && pathname === "/api/articles") {
      const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 30, 1), 200);
      const offset = Math.max(Number(searchParams.get("offset")) || 0, 0);
      const topic = searchParams.get("topic") || undefined;
      const articles = store.listArticles({ limit, offset, topic }).map(publicArticle);
      const total = topic ? store.articles.filter((a) => a.topic?.id === topic).length : store.articles.length;
      return { status: 200, body: { articles, total, limit, offset } };
    }
    const articleMatch = get && pathname.match(/^\/api\/articles\/([A-Za-z0-9._-]+)$/);
    if (articleMatch) {
      const article = store.getArticle(articleMatch[1]);
      return article ? { status: 200, body: publicArticle(article) } : { status: 404, body: { error: "article introuvable" } };
    }
    if (get && pathname === "/api/topics") {
      return {
        status: 200,
        body: topics.map((t) => ({ id: t.id, label: t.label[config.articleLanguage] ?? t.id, labels: t.label, theme: t.theme, hue: t.hue })),
      };
    }
    if (get && pathname === "/api/status") {
      const { lastError, lastResult } = store.state;
      return {
        status: 200,
        body: {
          now: new Date().toISOString(),
          intervalMinutes: config.intervalMinutes,
          language: config.articleLanguage,
          languages: config.languages,
          articleCount: store.articles.length,
          seenCount: store.seen.pmids.size,
          quota: getQuota ? getQuota() : null,
          scheduler: scheduler ? scheduler.status() : null,
          state: {
            runs: store.state.runs,
            lastRunAt: store.state.lastRunAt,
            lastSuccessAt: store.state.lastSuccessAt,
            lastError: lastError ? { at: lastError.at, topic: lastError.topic ?? null, message: publicErrorMessage(lastError.message) } : null,
            lastResult: lastResult?.status === "error" ? { status: "error", message: publicErrorMessage(lastResult.message) } : lastResult ?? null,
          },
          generators: { ...meta, article: publicErrorMessage(meta.article) },
        },
      };
    }
    // L'autorisation de cette route est vérifiée par le transport (jeton HTTP ou canal IPC).
    if (method === "POST" && pathname === "/api/run") {
      if (!runNow) return { status: 503, body: { error: "génération désactivée sur ce serveur" } };
      const result = await runNow();
      if (result?.status === "busy") return { status: 409, body: { status: "busy", error: "un tour est déjà en cours" } };
      if (result?.status === "error") return { status: 500, body: { status: "error", message: publicErrorMessage(result.error?.message) } };
      return {
        status: 200,
        body: { status: result?.status ?? "done", reason: result?.reason, article: result?.article ? publicArticle(result.article) : undefined },
      };
    }
    return null;
  };
}
