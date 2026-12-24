/**
 * Gouverneur des coûts. Décision par règles, jamais par un modèle.
 *
 * En politique ZERO_API_STRICT, un appel facturable doit franchir quatre verrous indépendants, tous fermés :
 *   1. authorize()  tout fournisseur dont la facturation n'est pas « none » est refusé, « unknown » compris ;
 *   2. limits()     les plafonds d'API valent 0, et 0 veut dire zéro ;
 *   3. fetch        seuls les hôtes des sources publiques approuvées et la boucle locale sont joignables ;
 *   4. les clés payantes ne sont pas chargées dans le moteur (voir Genesis.setSecrets et desktop/main.js).
 */
import { PermanentError } from "./missions.js";
import { note } from "./meter.js";

export const POLICIES = ["ZERO_API_STRICT", "CAPPED_CLOUD"];

/** Sources publiques, gratuites et documentées. */
export const PUBLIC_HOSTS = new Set([
  "eutils.ncbi.nlm.nih.gov",
  "clinicaltrials.gov",
  "www.ebi.ac.uk",
  "api.crossref.org",
  "pubchem.ncbi.nlm.nih.gov",
  "rest.uniprot.org",
  "search.rcsb.org",
  "api.fda.gov",
]);
const PAID_HOSTS = { "api.anthropic.com": "anthropic", "api.openai.com": "openai" };
/** Téléchargement d'un modèle, uniquement pendant une installation demandée par l'utilisateur. */
const INSTALL_HOSTS = /^(github\.com|release-assets\.githubusercontent\.com|huggingface\.co|[a-z0-9.-]+\.hf\.co|cdn-lfs[a-z0-9.-]*\.huggingface\.co)$/;
const LOOPBACK = /^(127\.0\.0\.1|\[::1\]|localhost)$/;

export class CostVeto extends PermanentError {
  constructor(code, detail) {
    super(`refusé par la politique de coût : ${detail}`);
    this.name = "CostVeto";
    this.code = code;
  }
}

export class CostGovernor {
  constructor({ db, settings, bus, now = () => new Date(), fetchImpl = globalThis.fetch }) {
    Object.assign(this, { db, settings, bus, now });
    this.rawFetch = fetchImpl;
    /** Installation en cours : seule période où les hôtes de téléchargement sont ouverts. */
    this.installing = false;
    this.fetch = (input, init) => this.guarded(input, init);
  }

  get strict() {
    // Toute valeur inattendue vaut « strict » : une base abîmée n'ouvre pas la dépense.
    return this.settings.get("costPolicy") !== "CAPPED_CLOUD";
  }

  limits() {
    return this.strict ? { daily: 0, monthly: 0 } : { daily: this.settings.get("dailyBudgetUsd"), monthly: this.settings.get("monthlyBudgetUsd") };
  }

  veto(code, detail, payload = {}) {
    const at = this.now().toISOString();
    this.db.run(
      "INSERT INTO decisions (at, civilization_id, agent_id, kind, subject, outcome, reasons) VALUES (?, 'council', 'council.economist', 'cost-veto', ?, 'vetoed', ?)",
      at,
      String(payload.provider ?? payload.host ?? "-"),
      JSON.stringify({ code, detail, ...payload }),
    );
    this.bus.emit("treasury.veto", { civilizationId: "council", payload: { code, ...payload } });
    return new CostVeto(code, detail);
  }

  /** @param {{provider: string, billing: "none"|"metered"|"unknown"}} request */
  authorize({ provider, billing, task }) {
    if (billing === "none") return;
    if (this.strict)
      throw this.veto(
        billing === "metered" ? "paid-provider" : "unknown-billing",
        `${provider} (${billing === "metered" ? "facturé" : "facturation inconnue"})`,
        { provider, billing, task },
      );
  }

  /** Classe une adresse : ce qui n'est pas explicitement approuvé est refusé. */
  classify(url) {
    if (LOOPBACK.test(url.hostname)) return { allowed: true, purpose: "local" };
    if (url.protocol !== "https:") return { allowed: false, purpose: "insecure" };
    if (PUBLIC_HOSTS.has(url.hostname)) return { allowed: true, purpose: "source" };
    if (PAID_HOSTS[url.hostname]) return { allowed: !this.strict, purpose: "paid" };
    if (INSTALL_HOSTS.test(url.hostname)) return { allowed: this.installing, purpose: "install" };
    return { allowed: false, purpose: "unapproved" };
  }

  /** Seule sortie réseau du moteur. Les redirections sont suivies à la main : chaque étape est contrôlée. */
  async guarded(input, init = {}) {
    let url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
    const follow = init.redirect !== "error" && init.redirect !== "manual";
    for (let hop = 0; hop < 6; hop++) {
      const { allowed, purpose } = this.classify(url);
      this.count(url.hostname, purpose, allowed);
      if (!allowed) throw this.veto("network", `hôte ${url.hostname}`, { host: url.hostname, purpose });
      const res = await this.rawFetch(hop === 0 && !(input instanceof Request) ? String(input) : url.href, {
        ...init,
        redirect: init.redirect === "error" ? "error" : "manual",
      });
      if (!follow || ![301, 302, 303, 307, 308].includes(res.status)) return res;
      const next = res.headers.get("location");
      if (!next) return res;
      const target = new URL(next, url);
      // Les en-têtes d'autorisation ne suivent jamais vers un autre hôte.
      if (target.hostname !== url.hostname && init.headers) init = { ...init, headers: withoutCredentials(init.headers) };
      url = target;
      input = url.href;
    }
    throw new Error("trop de redirections");
  }

  count(host, purpose, allowed) {
    const at = this.now();
    this.db.run(
      `INSERT INTO egress (day, host, purpose, allowed, calls, last_at) VALUES (?, ?, ?, ?, 1, ?)
       ON CONFLICT(day, host, purpose, allowed) DO UPDATE SET calls = calls + 1, last_at = excluded.last_at`,
      at.toISOString().slice(0, 10),
      host,
      purpose,
      allowed ? 1 : 0,
      at.toISOString(),
    );
    if (allowed && purpose !== "local") note("network", host);
  }

  summary() {
    return {
      policy: this.strict ? "ZERO_API_STRICT" : "CAPPED_CLOUD",
      egress: this.db
        .all("SELECT host, purpose, allowed, sum(calls) calls, max(last_at) lastAt FROM egress GROUP BY host, purpose, allowed ORDER BY allowed, calls DESC")
        .map((r) => ({ ...r, allowed: Boolean(r.allowed) })),
      vetoes: this.db.get("SELECT count(*) n FROM decisions WHERE kind = 'cost-veto'").n,
      paidCalls: this.db.get("SELECT coalesce(sum(calls), 0) n FROM egress WHERE purpose = 'paid' AND allowed = 1").n,
    };
  }
}

function withoutCredentials(headers) {
  const h = new Headers(headers);
  for (const name of ["authorization", "x-api-key", "cookie", "api-key"]) h.delete(name);
  return h;
}
