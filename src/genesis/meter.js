/** Compteur par mission : appels réseau, cache et génération locale, même quand plusieurs missions se croisent. */
import { AsyncLocalStorage } from "node:async_hooks";

const store = new AsyncLocalStorage();
export const run = (meter, fn) => store.run(meter, fn);
export const newMeter = () => ({ network: 0, cacheHits: 0, localMs: 0, hosts: new Set() });
export const current = () => store.getStore();
export function note(kind, host) {
  const m = store.getStore();
  if (!m) return;
  if (kind === "network") {
    m.network += 1;
    if (host) m.hosts.add(host);
  } else m.cacheHits += 1;
}
