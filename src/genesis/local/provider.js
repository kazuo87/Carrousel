/**
 * Fournisseurs locaux : texte structuré et vecteurs. Même contrat que les fournisseurs distants, coût d'API nul par
 * construction puisque rien ne quitte l'ordinateur.
 */
import { LlamaServer, LocalError } from "./runtime.js";

/** Consommation d'un cœur actif, hypothèse affichée comme telle : jamais présentée comme une mesure. */
export const ASSUMED_WATTS_PER_CORE = 9;

export class LocalProvider {
  id = "local";
  billing = "none";

  /** @param {{install: import("./installer.js").Installer, settings: object, governor: object, log?: Function}} deps */
  constructor({ install, settings, governor, log = () => {} }) {
    Object.assign(this, { install, settings, governor, log });
    this.servers = new Map();
  }

  get model() {
    return this.install.installed(this.settings.get("localModel"));
  }
  get ready() {
    return Boolean(this.install.executable && this.model);
  }
  get embeddingModel() {
    return this.install.installed("qwen3-embedding-0.6b");
  }

  server(model) {
    const threads = this.settings.get("localThreads");
    const gpu = this.settings.get("localGpu");
    const key = `${model.id}|${threads}|${gpu}`;
    let s = this.servers.get(model.id);
    if (s && s.key !== key) {
      s.stop();
      s = null;
    }
    if (!s) {
      s = new LlamaServer({
        executable: this.install.executable,
        model,
        threads,
        gpu,
        contextSize: model.kind === "embedding" ? 2048 : 6144,
        log: this.log,
        fetchImpl: this.governor?.fetch ?? globalThis.fetch,
      });
      s.key = key;
      this.servers.set(model.id, s);
    }
    return s;
  }

  /** Un seul gros modèle en mémoire à la fois : l'autre est déchargé avant. */
  async only(model) {
    for (const [id, s] of this.servers) if (id !== model.id && s.running) await s.exclusive(() => s.stop());
  }

  /**
   * @returns {Promise<{data: any, model: string, digest: string, usage: object, usd: 0, measures: object}>}
   */
  async generate({ system, prompt, schema, maxTokens, temperature = 0.25, seed = 7, signal, model = this.model }) {
    if (!model || !this.install.executable) throw new LocalError("model-missing", "aucun modèle local installé");
    const server = this.server(model);
    return server.exclusive(async () => {
      await this.only(model);
      const started = Date.now();
      const before = server.running ? await server.usage() : { cpuMs: 0 };
      const r = await server.post(
        "/v1/chat/completions",
        {
          messages: [
            { role: "system", content: system },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_schema", json_schema: { name: "reponse", strict: true, schema } },
          max_tokens: maxTokens,
          temperature,
          seed,
          top_p: 0.9,
          cache_prompt: true,
          stream: false,
          chat_template_kwargs: { enable_thinking: false },
        },
        signal,
      );
      const choice = r.choices?.[0];
      const after = await server.usage();
      const usage = {
        input_tokens: r.usage?.prompt_tokens ?? 0,
        output_tokens: r.usage?.completion_tokens ?? 0,
        cache_read_input_tokens: r.usage?.prompt_tokens_details?.cached_tokens ?? 0,
      };
      const cpuMs = after.cpuMs !== null && before.cpuMs !== null ? Math.max(0, after.cpuMs - before.cpuMs) : null;
      const measures = {
        durationMs: Date.now() - started,
        cpuMs,
        ramMb: after.ramMb,
        device: server.device,
        tokensPerSecond: r.timings?.predicted_per_second ?? null,
        promptPerSecond: r.timings?.prompt_per_second ?? null,
        energyWh: cpuMs === null ? null : (cpuMs / 3_600_000) * ASSUMED_WATTS_PER_CORE,
        energyStatus: cpuMs === null ? "unknown" : "estimated",
      };
      const base = { model: model.id, digest: model.sha256, usage, usd: 0, measures };
      if (choice?.finish_reason === "length") throw Object.assign(new LocalError("truncated", `réponse tronquée à ${maxTokens} jetons`), base);
      try {
        return { data: JSON.parse(choice.message.content), ...base };
      } catch {
        throw Object.assign(new LocalError("schema", "réponse locale illisible"), base);
      }
    });
  }

  /** Vecteurs normalisés. */
  async embed(texts, signal) {
    const model = this.embeddingModel;
    if (!model) throw new LocalError("model-missing", "modèle de vecteurs absent");
    const server = this.server(model);
    return server.exclusive(async () => {
      const r = await server.post("/v1/embeddings", { input: texts, encoding_format: "float" }, signal);
      return r.data
        .sort((a, b) => a.index - b.index)
        .map(({ embedding }) => {
          const n = Math.hypot(...embedding) || 1;
          return embedding.map((x) => x / n);
        });
    });
  }

  status() {
    const s = this.model && this.servers.get(this.model.id);
    return { ready: this.ready, model: this.model?.id ?? null, running: Boolean(s?.running), device: s?.device ?? null };
  }

  async stop() {
    await Promise.all([...this.servers.values()].map((s) => s.stop()));
  }
}

export const cosine = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0);
