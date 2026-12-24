/**
 * Accès aux sources scientifiques : débit limité par hôte, cache, coupe-circuit, santé consignée. Une source en
 * panne n'arrête jamais la chaîne : l'enrichissement qu'elle apportait est simplement absent et signalé.
 */
import { json } from "../../db/database.js";
import { note } from "../meter.js";

// Nom générique du logiciel : ni compte, ni dépôt, ni adresse.
const AGENT = "carrousel-genesis/2.0";
export const SOURCES = {
  pubmed: { label: "PubMed / NCBI", home: "https://pubmed.ncbi.nlm.nih.gov", gapMs: 350 },
  clinicaltrials: { label: "ClinicalTrials.gov", home: "https://clinicaltrials.gov", base: "https://clinicaltrials.gov/api/v2", gapMs: 1300 },
  europepmc: { label: "Europe PMC", home: "https://europepmc.org", base: "https://www.ebi.ac.uk/europepmc/webservices/rest", gapMs: 250 },
  crossref: { label: "Crossref", home: "https://www.crossref.org", base: "https://api.crossref.org", gapMs: 250 },
  pubchem: { label: "PubChem", home: "https://pubchem.ncbi.nlm.nih.gov", base: "https://pubchem.ncbi.nlm.nih.gov/rest/pug", gapMs: 260 },
  uniprot: { label: "UniProt", home: "https://www.uniprot.org", base: "https://rest.uniprot.org", gapMs: 250 },
  pdb: { label: "Protein Data Bank", home: "https://www.rcsb.org", base: "https://search.rcsb.org", gapMs: 250 },
  openfda: { label: "openFDA", home: "https://open.fda.gov", base: "https://api.fda.gov", gapMs: 300 },
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class SourceHttp {
  constructor({ db, bus, fetchImpl = globalThis.fetch, bases = {}, now = () => new Date(), timeoutMs = 15_000, gapScale = 1 }) {
    Object.assign(this, { db, bus, fetchImpl, bases, now, timeoutMs, gapScale });
    this.last = new Map();
    this.breaker = new Map();
  }

  /** @returns {Promise<any|null>} null quand la source répond « introuvable ». */
  async getJson(source, path, { ttlDays = 7, signal } = {}) {
    const def = SOURCES[source];
    const key = `${source}:${path}`;
    const at = this.now();
    const hit = this.db.get("SELECT value FROM cache WHERE key = ? AND expires_at > ?", key, at.toISOString());
    if (hit) {
      note("cache");
      return json.parse(hit.value);
    }
    const state = this.breaker.get(source) ?? { failures: 0, until: 0 };
    if (at.getTime() < state.until) throw new Error(`${def.label} suspendu après des échecs répétés`);
    // Réserver son créneau avant d'attendre : deux missions parallèles ne partent pas en même temps.
    const slot = Math.max(Date.now(), (this.last.get(source) ?? 0) + def.gapMs * this.gapScale);
    this.last.set(source, slot);
    if (slot > Date.now()) await sleep(slot - Date.now());
    const started = Date.now();
    try {
      const signals = [AbortSignal.timeout(this.timeoutMs), ...(signal ? [signal] : [])];
      const res = await this.fetchImpl(`${this.bases[source] ?? def.base}${path}`, {
        headers: { Accept: "application/json", "User-Agent": AGENT },
        redirect: "error",
        signal: AbortSignal.any(signals),
      });
      if (res.status === 404 || (source === "pubchem" && res.status === 400)) {
        this.record(source, true, Date.now() - started);
        this.store(key, source, null, Math.min(ttlDays, 2));
        return null;
      }
      if (!res.ok) throw new Error(`${def.label} a répondu ${res.status}`);
      const text = await res.text();
      if (text.length > 3_000_000) throw new Error(`${def.label} : réponse trop volumineuse`);
      const data = JSON.parse(text);
      this.breaker.delete(source);
      this.record(source, true, Date.now() - started);
      this.store(key, source, data, ttlDays);
      return data;
    } catch (err) {
      if (signal?.aborted) throw err;
      state.failures += 1;
      if (state.failures >= 4) {
        state.until = this.now().getTime() + 15 * 60_000;
        state.failures = 0;
      }
      this.breaker.set(source, state);
      this.record(source, false, Date.now() - started, err.message);
      throw err;
    }
  }

  store(key, source, data, ttlDays) {
    const at = this.now();
    this.db.run(
      "INSERT OR REPLACE INTO cache (key, namespace, value, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
      key,
      source,
      json.text(data),
      at.toISOString(),
      new Date(at.getTime() + ttlDays * 86_400_000).toISOString(),
    );
  }

  record(source, ok, ms, error = null) {
    const at = this.now().toISOString();
    this.db.run(
      `INSERT INTO source_health (source, ok, failed, last_ok_at, last_error_at, last_error, avg_ms) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(source) DO UPDATE SET ok = ok + excluded.ok, failed = failed + excluded.failed, last_ok_at = coalesce(excluded.last_ok_at, last_ok_at),
       last_error_at = coalesce(excluded.last_error_at, last_error_at), last_error = coalesce(excluded.last_error, last_error), avg_ms = coalesce(avg_ms * 0.8 + excluded.avg_ms * 0.2, excluded.avg_ms)`,
      source,
      ok ? 1 : 0,
      ok ? 0 : 1,
      ok ? at : null,
      ok ? null : at,
      error,
      ms,
    );
    if (!ok) this.bus?.emit("source.failed", { civilizationId: "discovery", payload: { source } });
  }
}
