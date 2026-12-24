/**
 * Contrats des fournisseurs. Le moteur ne connaît que ces formes : un modèle, un traducteur ou un atelier d'images se
 * remplace sans toucher aux missions. La facturation fait partie du contrat : un fournisseur qui ne la déclare pas est refusé.
 *
 *   TextProvider, TranslationProvider  generate({system, prompt, schema, maxTokens, signal}) → {data, model, digest, usage, usd, measures}
 *   EmbeddingProvider                  embed(texts, signal) → vecteurs normalisés, un par texte
 *   VisualProvider                     paint({id, seed, topic, compound, signal}) → {file, url, nature, alts, sha256}
 */
const CONTRACTS = { text: ["generate"], translation: ["generate"], embedding: ["embed"], visual: ["paint"] };
export const BILLING = ["none", "metered"];

/** Lève une erreur précise si l'objet ne remplit pas le contrat. */
export function checkProvider(kind, provider) {
  const missing = [];
  if (!provider?.id) missing.push("id");
  if (!BILLING.includes(provider?.billing)) missing.push("billing");
  for (const method of CONTRACTS[kind] ?? ["type connu"]) if (typeof provider?.[method] !== "function") missing.push(method);
  if (missing.length) throw new TypeError(`fournisseur ${kind} incomplet : ${missing.join(", ")}`);
  return provider;
}
