/** Liste blanche des routes de l'API. Le processus principal refuse tout ce qui n'y figure pas. */
export const ROUTES = [
  ["GET", "/healthz"],
  ["GET", "/api/articles"],
  ["GET", "/api/articles/:id"],
  ["GET", "/api/topics"],
  ["GET", "/api/status"],
  ["POST", "/api/run"],
];

const compiled = ROUTES.map(([method, pattern]) => ({
  method,
  pattern,
  keys: [...pattern.matchAll(/:([a-zA-Z]+)/g)].map((m) => m[1]),
  re: new RegExp(`^${pattern.replace(/:[a-zA-Z]+/g, "([A-Za-z0-9._:-]{1,160})")}$`),
}));

/** @returns {{pattern: string, params: Record<string,string>}|null} */
export function matchRoute(method, pathname) {
  for (const r of compiled) {
    if (r.method !== method) continue;
    const m = pathname.match(r.re);
    if (m) return { pattern: r.pattern, params: Object.fromEntries(r.keys.map((k, i) => [k, m[i + 1]])) };
  }
  return null;
}
