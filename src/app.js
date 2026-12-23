/** Assemblage des composants (injection des dépendances) à partir de la configuration. */
import { buildConfig, loadDotEnv } from "./config.js";
import { setLogLevel, createLogger } from "./logger.js";
import { getTopics } from "./topics.js";
import { PubMedClient } from "./pubmed.js";
import { Store } from "./store.js";
import { ArticleGenerator } from "./generate/article.js";
import { createImageProvider } from "./generate/image.js";
import { Pipeline } from "./pipeline.js";
import { Scheduler } from "./scheduler.js";
import { createServer } from "./server.js";

const log = createLogger("app");

/**
 * @param {object} [options]
 * @param {boolean} [options.withScheduler]
 * @param {Record<string,string>} [options.env]  Configuration explicite (application de bureau) : ni `.env` ni
 *   environnement du système ne sont alors lus.
 * @param {string} [options.anthropicApiKey]
 */
export async function createApp({ withScheduler = true, env = null, anthropicApiKey = "" } = {}) {
  if (!env) loadDotEnv();
  const config = buildConfig(env ?? process.env);
  if (env) {
    // Bureau : jamais de clé implicite venue de l'environnement Windows, la dépense doit être consentie.
    config.claude.apiKey = anthropicApiKey;
    if (!anthropicApiKey) config.claude.enabled = false;
  }
  setLogLevel(config.logLevel);
  const topics = getTopics(config.topics);
  const store = await new Store({ dataDir: config.dataDir, imagesDir: config.imagesDir, maxArticles: config.maxArticles }).init();
  const pubmed = new PubMedClient({ ...config.pubmed });
  const articleGenerator = new ArticleGenerator({ claude: config.claude, languages: config.languages });
  const imageProvider = createImageProvider(config, { language: config.articleLanguage });
  const pipeline = new Pipeline({ config, store, pubmed, articleGenerator, imageProvider, topics });
  const scheduler = withScheduler
    ? new Scheduler({ intervalMs: config.intervalMinutes * 60_000, task: () => pipeline.runOnce(), runOnStart: config.runOnStart })
    : null;
  const meta = {
    get article() {
      return articleGenerator.usesClaude ? `claude:${config.claude.model}` : `extractive (${articleGenerator.disabledReason})`;
    },
    /** Vrai quand Claude est réellement utilisable (identifiants fournis ou première réponse reçue). */
    get articleConfirmed() {
      return articleGenerator.usesClaude && articleGenerator.confirmed;
    },
    /** Raison de l'absence de Claude : disabled | no-credentials | rejected | null. */
    get articleReason() {
      return articleGenerator.disabledCode;
    },
    image: config.image.provider === "openai" ? `openai:${config.image.openaiModel}` : "svg",
    pubmed: config.pubmed.baseUrl,
    topics: topics.map((t) => t.id),
    languages: config.languages,
  };
  // Sans planificateur (mode « serve »), les déclenchements manuels ne doivent pas se chevaucher.
  let manualRun = null;
  const runNow = () => {
    if (scheduler) return scheduler.tick();
    if (manualRun) return Promise.resolve({ status: "busy" });
    manualRun = pipeline.runOnce().finally(() => { manualRun = null; });
    return manualRun;
  };
  const server = createServer({ config, store, scheduler, runNow, topics, meta, getQuota: () => pipeline.quota() });
  log.info(`Générateur d'articles : ${meta.article} · images : ${meta.image} · langues : ${config.languages.join(", ")} · sujets : ${meta.topics.join(", ")}`);
  if (!config.pubmed.email) log.warn("NCBI_EMAIL non défini : recommandé par NCBI pour identifier l'outil");
  log.info(
    config.maxPerTopicPerDay > 0
      ? `Quota : ${config.maxPerTopicPerDay} article(s) par sujet et par jour (journée ${config.timeZone})`
      : "Quota journalier désactivé (MAX_PER_TOPIC_PER_DAY=0)",
  );
  if (!config.adminToken && !["127.0.0.1", "localhost", "::1"].includes(config.host)) {
    log.warn("ADMIN_TOKEN non défini : POST /api/run n'est accepté que depuis une connexion locale directe");
  }
  return { config, topics, store, pubmed, articleGenerator, imageProvider, pipeline, scheduler, server, meta };
}

export function listen(app) {
  const { server, config } = app;
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(config.port, config.host, () => {
      log.info(`Carrousel disponible sur http://${config.host === "0.0.0.0" ? "localhost" : config.host}:${config.port}/`);
      resolve(server);
    });
  });
}

/** Journalise les erreurs non rattrapées : une promesse oubliée ne doit pas tuer le bot en silence. */
export function installProcessGuards() {
  process.on("unhandledRejection", (reason) => {
    log.error(`Promesse rejetée sans gestionnaire : ${reason instanceof Error ? reason.stack ?? reason.message : String(reason)}`);
  });
  process.on("uncaughtException", (err) => {
    log.error(`Exception non rattrapée, arrêt du processus : ${err.stack ?? err.message}`);
    process.exit(1);
  });
}

export function installShutdown(app) {
  let closing = false;
  const close = (signal) => {
    if (closing) return;
    closing = true;
    log.info(`Signal ${signal} reçu : arrêt en cours`);
    const pending = app.scheduler ? app.scheduler.stop() : Promise.resolve();
    app.server.close();
    pending.then(() => process.exit(0));
    setTimeout(() => process.exit(0), 10000).unref();
  };
  process.on("SIGINT", () => close("SIGINT"));
  process.on("SIGTERM", () => close("SIGTERM"));
}
