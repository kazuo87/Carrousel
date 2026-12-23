/** Accès au moteur. Lecture par le protocole local, écriture par le canal validé du processus principal. */
export async function get(path, params) {
  const query = params ? `?${new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""))}` : "";
  const res = await fetch(`${path}${query}`);
  const body = await res.json();
  if (!res.ok) throw Object.assign(new Error(body.error ?? `HTTP ${res.status}`), { status: res.status });
  return body;
}
export async function send(method, path, body) {
  const { status, body: data } = await window.genesis.request(method, path, body);
  return { ok: status >= 200 && status < 300, status, ...data };
}
export const desktop = () => window.genesis.desktop;
