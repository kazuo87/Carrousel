/** Message d'erreur présentable : sans chemin absolu (POSIX, Windows, UNC), ni clé, ni corps de réponse amont. */
export function publicErrorMessage(message, max = 200) {
  if (!message) return null;
  return redactSecrets(String(message))
    .replace(/\\\\[^\s"']+/g, "…")
    .replace(/\b[A-Za-z]:[\\/](?:[^\\/:*?"<>|\n]+[\\/])*[^\\/:*?"<>|\s]*/g, "…")
    .replace(/\/(?:[\w.@-]+\/)+[\w.@-]*/g, "…")
    .replace(/\s+/g, " ")
    .slice(0, max);
}

const SECRET_PATTERNS = [
  /sk-ant-[A-Za-z0-9_-]{8,}/g,
  /sk-[A-Za-z0-9_-]{16,}/g,
  /(api_key=)[^&\s"']+/gi,
  /(email=)[^&\s"']+/gi,
  /(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi,
];

/** Remplace toute valeur ressemblant à une clé ou un identifiant personnel d'URL avant journalisation. */
export function redactSecrets(text) {
  let out = String(text);
  for (const re of SECRET_PATTERNS) out = out.replace(re, (_m, prefix) => `${typeof prefix === "string" ? prefix : ""}[masqué]`);
  return out;
}
