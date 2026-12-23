/**
 * Configuration centralisée, lue depuis les variables d'environnement.
 * Un fichier .env (optionnel) est chargé au démarrage s'il existe.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(here, "..");

/** Langues prises en charge (interface, sujets, rédaction). */
export const SUPPORTED_LANGUAGES = ["fr", "en", "ar"];

/** Charge un fichier .env minimaliste (KEY=value, # commentaires) sans écraser l'environnement existant. */
export function loadDotEnv(file = path.join(ROOT_DIR, ".env")) {
  if (!fs.existsSync(file)) return;
  const text = fs.readFileSync(file, "utf8");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    // Une valeur vide (ligne « CLE= » de .env.example) ne définit rien : une ligne ajoutée plus bas,
    // par exemple avec `echo "CLE=valeur" >> .env`, prend alors effet.
    if (value === "") continue;
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function num(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new Error(`Variable ${name} invalide: "${raw}" n'est pas un nombre`);
  return n;
}

function bool(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  return ["1", "true", "yes", "on"].includes(raw.toLowerCase());
}

function str(name, fallback) {
  const raw = process.env[name];
  return raw === undefined || raw === "" ? fallback : raw;
}

function list(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

/** Construit l'objet de configuration (appelé une fois au démarrage, ou dans les tests). */
export function buildConfig(env = process.env) {
  const saved = process.env;
  process.env = env;
  try {
    const dataDir = path.resolve(ROOT_DIR, str("DATA_DIR", "data"));
    const cfg = {
      // Planification
      intervalMinutes: num("INTERVAL_MINUTES", 6),
      runOnStart: bool("RUN_ON_START", true),

      // Serveur HTTP
      port: num("PORT", 3000),
      // Écoute locale par défaut. HOST=0.0.0.0 ouvre l'accès au réseau (Docker, autre appareil).
      host: str("HOST", "127.0.0.1"),
      adminToken: str("ADMIN_TOKEN", ""),

      // Contenu : langues générées (la première est la langue principale / par défaut de l'interface)
      languages: [...new Set(list("LANGUAGES", ["fr", "en", "ar"]))],
      articleLanguage: str("ARTICLE_LANGUAGE", ""),
      topics: list("TOPICS", []), // vide = tous les sujets
      maxArticles: num("MAX_ARTICLES", 500),
      // Quota journalier par sujet (0 = illimité) et fuseau horaire servant à définir la journée.
      maxPerTopicPerDay: num("MAX_PER_TOPIC_PER_DAY", 5),
      timeZone: str("TIMEZONE", Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"),
      dataDir,
      imagesDir: path.join(dataDir, "images"),

      // PubMed / NCBI E-utilities
      pubmed: {
        baseUrl: str("PUBMED_BASE_URL", "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"),
        apiKey: str("NCBI_API_KEY", ""),
        email: str("NCBI_EMAIL", ""),
        tool: str("NCBI_TOOL", "carrousel-sci-bot"),
        retmax: num("PUBMED_RETMAX", 40),
        // Fenêtres de recherche successives (jours) : on élargit si rien de nouveau.
        windowsDays: list("PUBMED_WINDOWS_DAYS", ["14", "60", "365"]).map(Number),
        timeoutMs: num("PUBMED_TIMEOUT_MS", 20000),
        minRelevance: num("MIN_RELEVANCE", 4),
      },

      // Génération d'article (Claude)
      claude: {
        enabled: bool("CLAUDE_ENABLED", true),
        // Renseignée par l'application de bureau (coffre chiffré). En ligne de commande, le SDK lit l'environnement.
        apiKey: "",
        model: str("CLAUDE_MODEL", "claude-opus-5-5"),
        effort: str("CLAUDE_EFFORT", "medium"),
        // Le raisonnement adaptatif consomme aussi des jetons de sortie : laisser de la marge.
        maxTokens: num("CLAUDE_MAX_TOKENS", 16000),
        fallbacks: str("CLAUDE_FALLBACKS", "default"), // "default" | "off"
        // La réponse est diffusée en continu : timeoutMs borne l'attente du premier octet (et chaque
        // nouvelle tentative), hardTimeoutMs borne la requête entière. Le total doit rester inférieur
        // à l'intervalle de génération.
        timeoutMs: num("CLAUDE_TIMEOUT_MS", 120000),
        maxRetries: num("CLAUDE_MAX_RETRIES", 1),
        hardTimeoutMs: num("CLAUDE_HARD_TIMEOUT_MS", 300000),
      },

      // Génération d'image
      image: {
        provider: str("IMAGE_PROVIDER", "svg"), // "svg" | "openai"
        openaiApiKey: str("OPENAI_API_KEY", ""),
        openaiModel: str("OPENAI_IMAGE_MODEL", "gpt-image-2.6-sunburst"),
        openaiSize: str("OPENAI_IMAGE_SIZE", "1536x1024"),
        openaiBaseUrl: str("OPENAI_BASE_URL", "https://api.openai.com/v1"),
        timeoutMs: num("IMAGE_TIMEOUT_MS", 120000),
      },

      logLevel: str("LOG_LEVEL", "info"),
    };
    if (cfg.intervalMinutes <= 0) throw new Error("INTERVAL_MINUTES doit être > 0");
    const unsupported = cfg.languages.filter((l) => !SUPPORTED_LANGUAGES.includes(l));
    if (!cfg.languages.length || unsupported.length) {
      throw new Error(`LANGUAGES doit contenir des codes parmi ${SUPPORTED_LANGUAGES.join(", ")} (reçu : ${unsupported.join(", ") || "vide"})`);
    }
    if (!cfg.articleLanguage) cfg.articleLanguage = cfg.languages[0];
    if (cfg.maxPerTopicPerDay < 0) throw new Error("MAX_PER_TOPIC_PER_DAY doit être ≥ 0 (0 = illimité)");
    try {
      new Intl.DateTimeFormat("en-CA", { timeZone: cfg.timeZone });
    } catch {
      throw new Error(`TIMEZONE invalide : ${cfg.timeZone} (attendu un identifiant IANA, ex. Europe/Paris)`);
    }
    if (!cfg.languages.includes(cfg.articleLanguage)) {
      throw new Error(`ARTICLE_LANGUAGE (${cfg.articleLanguage}) doit faire partie de LANGUAGES (${cfg.languages.join(", ")})`);
    }
    if (!["svg", "openai"].includes(cfg.image.provider)) throw new Error("IMAGE_PROVIDER doit valoir svg ou openai");
    if (!["low", "medium", "high", "xhigh", "max"].includes(cfg.claude.effort)) {
      throw new Error("CLAUDE_EFFORT doit valoir low, medium, high, xhigh ou max");
    }
    if (!["default", "off"].includes(cfg.claude.fallbacks)) throw new Error("CLAUDE_FALLBACKS doit valoir default ou off");
    // La requête Claude ne doit jamais dépasser l'intervalle de génération : on la borne à 90 % de celui-ci.
    const intervalMs = cfg.intervalMinutes * 60_000;
    if (cfg.claude.hardTimeoutMs >= intervalMs) cfg.claude.hardTimeoutMs = Math.max(5_000, Math.floor(intervalMs * 0.9));
    if (cfg.pubmed.windowsDays.some((d) => !(d > 0))) throw new Error("PUBMED_WINDOWS_DAYS doit contenir des nombres de jours positifs");
    return cfg;
  } finally {
    process.env = saved;
  }
}
