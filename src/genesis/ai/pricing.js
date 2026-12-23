/**
 * Tarifs publics de l'API Anthropic, en dollars par million de jetons (relevé du 10/12/2026). Ils servent aux
 * plafonds et à l'historique ; la facture d'Anthropic fait foi. Écriture en cache : 1,25 fois l'entrée.
 */
export const MODELS = {
  "claude-opus-5-6": { label: "Claude Opus 5.6", input: 4, output: 20, cacheRead: 0.2, note: "retention-30-days" },
  "claude-opus-5-5": { label: "Claude Opus 5.5", input: 4, output: 20, cacheRead: 0.2 },
  "claude-sonnet-5-6": { label: "Claude Sonnet 5.6", input: 2, output: 10, cacheRead: 0.1, note: "retention-30-days" },
  "claude-sonnet-5-5": { label: "Claude Sonnet 5.5", input: 2, output: 10, cacheRead: 0.2 },
  "claude-haiku-5-5": { label: "Claude Haiku 5.5", input: 0.1, output: 0.5, cacheRead: 0.01, noServerFallback: true },
};
/** Modèle inconnu (repli choisi par le serveur) : tarif prudent, jamais zéro. */
const UNKNOWN = { input: 10, output: 50, cacheRead: 1 };

export const priceOf = (model) => MODELS[model] ?? UNKNOWN;

function costOne(model, u) {
  const p = priceOf(model);
  return (
    ((u.input_tokens ?? 0) * p.input +
      (u.output_tokens ?? 0) * p.output +
      (u.cache_read_input_tokens ?? 0) * p.cacheRead +
      (u.cache_creation_input_tokens ?? 0) * p.input * 1.25) /
    1e6
  );
}

/** Coût d'une réponse. Quand le serveur a rejoué la requête sur un autre modèle, chaque passage est compté. */
export function costOf(model, usage) {
  if (!usage) return 0;
  const passes = (usage.iterations ?? []).filter((i) => i && (i.input_tokens || i.output_tokens));
  return passes.length ? passes.reduce((n, i) => n + costOne(i.model ?? model, i), 0) : costOne(model, usage);
}

/** Majorant du coût d'une requête avant envoi : 3 caractères par jeton en entrée, sortie au maximum autorisé. */
export function estimateMax(model, { characters, maxTokens }) {
  const p = priceOf(model);
  return (Math.ceil(characters / 3) * p.input * 1.25 + maxTokens * p.output) / 1e6;
}
