/** Liste blanche des routes de l'API. Le processus principal refuse tout ce qui n'y figure pas. */
export const ROUTES = [
  ["GET", "/healthz"],
  ["GET", "/api/genesis/state"],
  ["GET", "/api/genesis/events"],
  ["GET", "/api/missions"],
  ["GET", "/api/missions/:id"],
  ["POST", "/api/missions/:id/cancel"],
  ["POST", "/api/missions/:id/pause"],
  ["POST", "/api/missions/:id/resume"],
  ["POST", "/api/cycles/:id/cancel"],
  ["POST", "/api/run"],
  ["POST", "/api/civilizations"],
  ["PATCH", "/api/civilizations/:id"],
  ["DELETE", "/api/civilizations/:id"],
  ["POST", "/api/civilizations/:id/scan"],
  ["GET", "/api/articles"],
  ["GET", "/api/articles/:id"],
  ["POST", "/api/articles/:id/decision"],
  ["POST", "/api/articles/:id/rewrite"],
  ["POST", "/api/articles/:id/feedback"],
  ["GET", "/api/radar"],
  ["GET", "/api/publications/:id"],
  ["POST", "/api/publications/:id/commission"],
  ["GET", "/api/clinical"],
  ["GET", "/api/atlas/entities"],
  ["GET", "/api/atlas/entities/:id"],
  ["GET", "/api/atlas/graph"],
  ["GET", "/api/decisions"],
  ["GET", "/api/memory"],
  ["POST", "/api/strategies/evaluate"],
  ["POST", "/api/strategies/:id/activate"],
  ["GET", "/api/treasury"],
  ["GET", "/api/economy"],
  ["GET", "/api/local"],
  ["POST", "/api/local/cancel"],
  ["POST", "/api/local/:id/install"],
  ["DELETE", "/api/local/:id"],
  ["POST", "/api/resources/scan"],
  ["GET", "/api/experiments"],
  ["GET", "/api/health"],
  ["GET", "/api/settings"],
  ["PATCH", "/api/settings"],
  // Interface classique
  ["GET", "/api/topics"],
  ["GET", "/api/status"],
];

const compiled = ROUTES.map(([method, pattern]) => ({
  method,
  pattern,
  keys: [...pattern.matchAll(/:([a-zA-Z]+)/g)].map((m) => m[1]),
  re: new RegExp(`^${pattern.replace(/:[a-zA-Z]+/g, "([\\p{L}\\p{N}._:-]{1,160})")}$`, "u"),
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
