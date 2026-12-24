/** Réglages du moteur : valeurs par défaut, validation, persistance. Aucune clé API ici. */
import { json } from "../db/database.js";
import { SUPPORTED_LANGUAGES } from "../config.js";
import { MODELS } from "./ai/pricing.js";
import { LOCAL_MODELS } from "./local/catalog.js";
import { POLICIES } from "./governor.js";

const int = (min, max) => (v) => Number.isInteger(v) && v >= min && v <= max;
const num = (min, max) => (v) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const oneOf =
  (...list) =>
  (v) =>
    list.includes(v);
const bool = (v) => typeof v === "boolean";

const SCHEMA = {
  timeZone: [
    "Africa/Tunis",
    (v) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: v });
        return typeof v === "string" && v.length > 0;
      } catch {
        return false;
      }
    },
  ],
  intervalMinutes: [6, num(0.05, 1440)],
  autoRun: [true, bool],
  /** ZERO_API_STRICT : aucun appel facturable possible. Toute autre valeur doit être choisie par l'utilisateur. */
  costPolicy: ["ZERO_API_STRICT", oneOf(...POLICIES)],
  /** Recette scientifique : les articles prêts attendent une décision humaine. */
  autoPublish: [false, bool],
  /** Rédaction, distincte de la publication : 30 par sujet permettent un article par cycle de six minutes. */
  productionPerTopicPerDay: [30, int(0, 240)],
  maxReviewBacklog: [120, int(1, 2000)],
  localModel: ["gemma-4-e4b", (v) => LOCAL_MODELS[v]?.kind === "text" && LOCAL_MODELS[v].offered !== false],
  localEnabled: [true, bool],
  /** Temps de calcul local par jour. 0 veut dire zéro. */
  localMaxHoursPerDay: [24, num(0, 24)],
  localThreads: [0, int(0, 64)],
  localGpu: [true, bool],
  localMaxMinutes: [12, int(1, 60)],
  pauseOnBattery: [true, bool],
  semanticCheck: [true, bool],
  backCheck: [true, bool],
  appearance: ["dark", oneOf("dark", "light", "system")],
  maxPerTopicPerDay: [5, int(0, 50)],
  disabledTopics: [[], (v) => Array.isArray(v) && v.every((x) => typeof x === "string" && x.length < 60)],
  languages: [["fr", "en", "ar"], (v) => Array.isArray(v) && v.length > 0 && v.every((l) => SUPPORTED_LANGUAGES.includes(l)) && new Set(v).size === v.length],
  interfaceLanguage: ["fr", oneOf(...SUPPORTED_LANGUAGES)],
  ncbiEmail: ["", (v) => typeof v === "string" && (v === "" || /^[^\s@]{1,64}@[^\s@]{1,180}\.[^\s@]{2,}$/.test(v))],
  aiEnabled: [true, bool],
  modelCanonical: ["claude-opus-5-5", (v) => v in MODELS],
  modelWriting: ["claude-opus-5-5", (v) => v in MODELS],
  modelReview: ["claude-opus-5-5", (v) => v in MODELS],
  effort: ["medium", oneOf("low", "medium", "high", "xhigh", "max")],
  aiReview: [false, bool],
  dailyBudgetUsd: [5, num(0, 1000)],
  monthlyBudgetUsd: [100, num(0, 20000)],
  concurrency: [2, int(1, 6)],
  onlineEnrichment: [true, bool],
  imageProvider: ["svg", oneOf("svg", "openai")],
  // Le tarif d'une image externe n'est pas renvoyé par le service : estimation comptée à chaque demande.
  imageCostUsd: [0.1, num(0, 5)],
  reducedMotion: [false, bool],
};
export const DEFAULT_SETTINGS = Object.fromEntries(Object.entries(SCHEMA).map(([k, [v]]) => [k, v]));

export class Settings {
  constructor(db, overrides = {}) {
    this.db = db;
    this.overrides = overrides;
    this.listeners = new Set();
    const stored = Object.fromEntries(db.all("SELECT key, value FROM settings").map((r) => [r.key, json.parse(r.value)]));
    this.values = { ...DEFAULT_SETTINGS };
    for (const [k, v] of Object.entries({ ...stored, ...overrides })) if (SCHEMA[k]?.[1](v)) this.values[k] = v;
  }

  get(key) {
    return this.values[key];
  }
  all() {
    return structuredClone(this.values);
  }

  /** Modifie un ensemble de réglages, tout ou rien. @returns {{ok: boolean, invalid: string[], changed: string[]}} */
  update(patch, now = new Date()) {
    const entries = Object.entries(patch ?? {});
    const invalid = entries.filter(([k, v]) => !SCHEMA[k] || !SCHEMA[k][1](v)).map(([k]) => k);
    if (invalid.length || !entries.length) return { ok: false, invalid, changed: [] };
    const changed = entries.filter(([k, v]) => JSON.stringify(this.values[k]) !== JSON.stringify(v)).map(([k]) => k);
    this.db.tx(() => {
      for (const k of changed)
        this.db.run(
          "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
          k,
          json.text(patch[k]),
          now.toISOString(),
        );
    });
    for (const k of changed) this.values[k] = structuredClone(patch[k]);
    if (changed.length) for (const fn of this.listeners) fn(changed);
    return { ok: true, invalid: [], changed };
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}
