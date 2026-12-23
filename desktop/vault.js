/**
 * Coffre des clés API. Les valeurs sont chiffrées par le système (DPAPI sous Windows) avant écriture et ne
 * sortent du processus principal que vers le moteur. L'interface ne reçoit qu'un état : présente ou absente.
 */
import fsp from "node:fs/promises";
import path from "node:path";

export const SECRET_NAMES = ["anthropic", "openai", "ncbi"];
const FORMAT = {
  anthropic: /^sk-ant-[A-Za-z0-9_-]{20,300}$/,
  openai: /^sk-[A-Za-z0-9_-]{20,300}$/,
  ncbi: /^[A-Za-z0-9]{20,64}$/,
};

export class Vault {
  constructor({ dir, safeStorage }) {
    this.file = path.join(dir, "vault.json");
    this.safeStorage = safeStorage;
    this.cipher = {};
    this.values = {};
    this.unreadable = [];
  }

  async load() {
    this.available = await this.safeStorage.isAsyncEncryptionAvailable().catch(() => false);
    try {
      this.cipher = JSON.parse(await fsp.readFile(this.file, "utf8")).secrets ?? {};
    } catch {
      this.cipher = {};
    }
    for (const name of SECRET_NAMES) {
      if (!this.cipher[name] || !this.available) continue;
      try {
        const { result } = await this.safeStorage.decryptStringAsync(Buffer.from(this.cipher[name], "base64"));
        this.values[name] = result;
      } catch {
        // Fichier copié depuis un autre compte ou une autre machine : la clé doit être saisie de nouveau.
        this.unreadable.push(name);
      }
    }
    return this;
  }

  /** Enregistre (ou efface, si vide) une clé. @returns {Promise<{ok: boolean, error?: string}>} */
  async set(name, value) {
    if (!SECRET_NAMES.includes(name)) return { ok: false, error: "unknown" };
    const clean = String(value ?? "").trim();
    if (!clean) {
      delete this.cipher[name];
      delete this.values[name];
    } else {
      if (!FORMAT[name].test(clean)) return { ok: false, error: "format" };
      if (!this.available) return { ok: false, error: "encryption-unavailable" };
      this.cipher[name] = (await this.safeStorage.encryptStringAsync(clean)).toString("base64");
      this.values[name] = clean;
    }
    this.unreadable = this.unreadable.filter((n) => n !== name);
    const tmp = `${this.file}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify({ version: 1, secrets: this.cipher }, null, 2), { mode: 0o600 });
    await fsp.rename(tmp, this.file);
    return { ok: true };
  }

  /** État montrable à l'interface : jamais la valeur, ni un fragment. */
  status() {
    return {
      encryption: Boolean(this.available),
      secrets: Object.fromEntries(SECRET_NAMES.map((n) => [n, this.values[n] ? "set" : this.unreadable.includes(n) ? "unreadable" : "absent"])),
    };
  }
}
