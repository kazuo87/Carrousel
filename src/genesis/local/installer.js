/**
 * Installation d'un modèle : seulement à la demande, taille et licence annoncées, reprise après coupure, empreinte
 * SHA-256 vérifiée avant usage. Un fichier non conforme est effacé, jamais exécuté.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { LOCAL_MODELS, RUNTIME } from "./catalog.js";

const MARGIN_MB = 1_500;

export class Installer {
  constructor({ dir, governor, bundled = null, onProgress = () => {} }) {
    Object.assign(this, { dir, governor, bundled, onProgress });
    this.models = path.join(dir, "modeles");
    this.runtimeDir = path.join(dir, "llama.cpp", RUNTIME.tag);
    this.job = null;
  }

  /** Moteur livré avec l'application, sinon celui installé dans les données. */
  get executable() {
    const name = process.platform === "win32" ? "llama-server.exe" : "llama-server";
    for (const root of [this.bundled, this.runtimeDir].filter(Boolean)) {
      const found = find(root, name);
      if (found) return found;
    }
    return null;
  }

  /** Modèle présent et vérifié. La vérification complète est faite une fois, puis taille et date suffisent. */
  installed(id) {
    const m = LOCAL_MODELS[id];
    if (!m) return null;
    const file = path.join(this.models, m.file);
    try {
      const s = fs.statSync(file);
      const mark = JSON.parse(fs.readFileSync(`${file}.verifie.json`, "utf8"));
      return mark.sha256 === m.sha256 && mark.size === s.size && mark.mtimeMs === s.mtimeMs ? { ...m, id, path: file } : null;
    } catch {
      return null;
    }
  }

  list() {
    // Un modèle écarté n'apparaît que s'il est déjà présent, pour pouvoir être supprimé.
    return Object.entries(LOCAL_MODELS)
      .filter(([id, m]) => m.offered !== false || this.installed(id))
      .map(([id, m]) => ({
        id,
        label: m.label,
        kind: m.kind,
        size: m.size,
        licence: m.licence,
        origin: m.origin,
        ramMb: m.ramMb,
        quantization: m.quantization,
        sha256: m.sha256,
        installed: Boolean(this.installed(id)),
        job: this.job?.id === id ? { received: this.job.received, size: m.size } : null,
      }));
  }

  freeMb() {
    fs.mkdirSync(this.dir, { recursive: true });
    const s = fs.statfsSync(this.dir);
    return Math.round((s.bavail * s.bsize) / 1048576);
  }

  async install(id) {
    const m = LOCAL_MODELS[id];
    if (!m) return { ok: false, error: "unknown" };
    if (this.job) return { ok: false, error: "busy" };
    if (this.installed(id) && this.executable) return { ok: true, already: true };
    const need = Math.round(m.size / 1048576) + MARGIN_MB;
    if (this.freeMb() < need) return { ok: false, error: "disk", needMb: need, freeMb: this.freeMb() };
    const controller = new AbortController();
    this.job = { id, received: 0, controller };
    this.governor.installing = true;
    try {
      if (!this.executable) await this.installRuntime(controller.signal);
      if (!this.installed(id))
        await this.fetchFile(m, path.join(this.models, m.file), controller.signal, (n) => {
          this.job.received = n;
          this.onProgress({ id, received: n, size: m.size });
        });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: controller.signal.aborted ? "cancelled" : err.code === "checksum" ? "checksum" : "download", message: err.message };
    } finally {
      this.governor.installing = false;
      this.job = null;
    }
  }

  cancel() {
    this.job?.controller.abort();
    return { ok: Boolean(this.job) };
  }

  remove(id) {
    const m = LOCAL_MODELS[id];
    if (!m || this.job?.id === id) return { ok: false };
    for (const f of [m.file, `${m.file}.verifie.json`, `${m.file}.partiel`]) fs.rmSync(path.join(this.models, f), { force: true });
    return { ok: true };
  }

  /** Fichier déjà téléchargé par l'utilisateur : reconnu par son empreinte, quel que soit son nom. */
  async adopt(file) {
    const size = fs.statSync(file).size;
    const [id, m] = Object.entries(LOCAL_MODELS).find(([, x]) => x.size === size) ?? [];
    if (!m || (await sha256(file)) !== m.sha256) return { ok: false, error: "unknown-file" };
    const target = path.join(this.models, m.file);
    fs.mkdirSync(this.models, { recursive: true });
    if (path.resolve(file) !== path.resolve(target)) fs.copyFileSync(file, target);
    this.mark(target, m.sha256);
    return { ok: true, id };
  }

  mark(file, hash) {
    const s = fs.statSync(file);
    fs.writeFileSync(`${file}.verifie.json`, JSON.stringify({ sha256: hash, size: s.size, mtimeMs: s.mtimeMs, at: new Date().toISOString() }));
  }

  async installRuntime(signal) {
    const spec = RUNTIME.files[`${process.platform}-${process.arch}`];
    if (!spec) throw new Error(`aucun moteur local pour ${process.platform} ${process.arch}`);
    const archive = path.join(this.runtimeDir, path.basename(spec.url));
    await this.fetchFile(spec, archive, signal, () => {});
    // tar est fourni par Windows depuis la version 1803 et lit aussi les archives ZIP.
    await new Promise((resolve, reject) => execFile("tar", ["-xf", archive, "-C", this.runtimeDir], { windowsHide: true }, (e) => (e ? reject(e) : resolve())));
    fs.rmSync(archive, { force: true });
    fs.rmSync(`${archive}.verifie.json`, { force: true });
    if (!this.executable) throw new Error("archive du moteur local incomplète");
  }

  async fetchFile(spec, target, signal, progress) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const part = `${target}.partiel`;
    let have = fs.existsSync(part) ? fs.statSync(part).size : 0;
    if (have > spec.size) {
      fs.rmSync(part);
      have = 0;
    }
    if (have < spec.size) {
      const res = await this.governor.fetch(spec.url, { signal, headers: have ? { Range: `bytes=${have}-` } : {} });
      if (have && res.status !== 206) have = 0;
      if (!res.ok) throw new Error(`téléchargement refusé (${res.status})`);
      const out = fs.createWriteStream(part, { flags: have ? "a" : "w" });
      let last = 0;
      try {
        for await (const chunk of res.body) {
          if (!out.write(chunk)) await new Promise((r) => out.once("drain", r));
          have += chunk.length;
          if (Date.now() - last > 500) {
            last = Date.now();
            progress(have);
          }
        }
      } finally {
        await new Promise((r) => out.end(r));
      }
    }
    progress(have);
    if ((await sha256(part)) !== spec.sha256) {
      fs.rmSync(part, { force: true });
      throw Object.assign(new Error("empreinte SHA-256 différente de celle attendue : fichier effacé"), { code: "checksum" });
    }
    fs.renameSync(part, target);
    this.mark(target, spec.sha256);
  }
}

export function sha256(file) {
  return new Promise((resolve, reject) => {
    const h = createHash("sha256");
    fs.createReadStream(file, { highWaterMark: 4_194_304 })
      .on("data", (d) => h.update(d))
      .on("end", () => resolve(h.digest("hex")))
      .on("error", reject);
  });
}

function find(dir, name, depth = 3) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return null;
  }
  if (entries.some((e) => e.isFile() && e.name === name)) return path.join(dir, name);
  if (depth)
    for (const e of entries)
      if (e.isDirectory()) {
        const f = find(path.join(dir, e.name), name, depth - 1);
        if (f) return f;
      }
  return null;
}
