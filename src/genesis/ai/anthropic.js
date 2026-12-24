/** Fournisseur IA Anthropic : sortie structurée, diffusion en continu, repli serveur sur refus, erreurs typées. */
import Anthropic from "@anthropic-ai/sdk";
import { MODELS, costOf } from "./pricing.js";

/** Erreur du fournisseur. `usd` : ce qui a été facturé malgré l'échec, null si inconnu. */
export class AiError extends Error {
  constructor(kind, message, { usd = 0, usage = null, retryAfterMs = null, model = null } = {}) {
    super(message);
    this.name = "AiError";
    Object.assign(this, { kind, usd, usage, retryAfterMs, model });
  }
}

export class AnthropicProvider {
  id = "anthropic";
  billing = "metered";
  models = MODELS;

  constructor({ client = null, timeoutMs = 120_000, fetchImpl = undefined } = {}) {
    this.fetchImpl = fetchImpl;
    this.injected = client;
    this.timeoutMs = timeoutMs;
    this.client = client;
    this.fallbacks = true;
  }

  setKey(apiKey) {
    if (this.injected) return;
    // Une seule tentative par requête : le moteur de missions gère les reprises et compte chaque dépense.
    this.client = apiKey ? new Anthropic({ apiKey, timeout: this.timeoutMs, maxRetries: 0, ...(this.fetchImpl ? { fetch: this.fetchImpl } : {}) }) : null;
    this.fallbacks = true;
  }

  get ready() {
    return Boolean(this.client);
  }

  /** @returns {Promise<{data: object, model: string, usage: object, usd: number}>} */
  async generate({ model, system, prompt, schema, maxTokens, effort, signal }) {
    const params = {
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: prompt }],
      output_config: { effort, format: { type: "json_schema", schema } },
    };
    if (this.fallbacks && !MODELS[model]?.noServerFallback) {
      params.betas = ["server-side-fallback-2026-07-01"];
      params.fallbacks = "default";
    }
    let response;
    try {
      response = await this.client.beta.messages.stream(params, { signal }).finalMessage();
    } catch (err) {
      if (params.fallbacks && err instanceof Anthropic.BadRequestError && /fallback|beta/i.test(err.message)) {
        this.fallbacks = false;
        return this.generate({ model, system, prompt, schema, maxTokens, effort, signal });
      }
      throw toAiError(err, signal);
    }
    const usage = response.usage ?? {};
    const usd = costOf(response.model ?? model, usage);
    const billed = { usd, usage, model: response.model ?? model };
    if (response.stop_reason === "refusal") throw new AiError("refusal", `refus du modèle (${response.stop_details?.category ?? "sans catégorie"})`, billed);
    if (response.stop_reason === "max_tokens") throw new AiError("truncated", `réponse tronquée à ${maxTokens} jetons`, billed);
    if (response.stop_reason === "schema_enforcement_failed") throw new AiError("schema", "réponse non conforme au schéma", billed);
    const text = (response.content ?? [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    try {
      return { data: JSON.parse(text), ...billed };
    } catch {
      throw new AiError("schema", "réponse JSON illisible", billed);
    }
  }
}

function toAiError(err, signal) {
  if (err instanceof AiError) return err;
  // Interruption en cours de génération : la facturation est possible et son montant inconnu.
  if (signal?.aborted || err instanceof Anthropic.APIUserAbortError) return new AiError("aborted", "requête interrompue", { usd: null });
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) return new AiError("auth", "clé Anthropic refusée");
  if (err instanceof Anthropic.RateLimitError)
    return new AiError("rate-limit", "limite de débit atteinte", { retryAfterMs: Math.min(600, Number(err.headers?.get?.("retry-after")) || 60) * 1000 });
  if (err instanceof Anthropic.BadRequestError)
    return new AiError(/credit balance|billing/i.test(err.message) ? "billing" : "request", err.message.slice(0, 300));
  if (err instanceof Anthropic.APIConnectionTimeoutError) return new AiError("network", "délai dépassé", { usd: null });
  if (err instanceof Anthropic.APIConnectionError) return new AiError("network", "Anthropic injoignable");
  if (err instanceof Anthropic.APIError) return new AiError("server", `erreur du service (${err.status ?? "?"})`);
  return new AiError("unknown", err?.message ?? String(err), { usd: null });
}
