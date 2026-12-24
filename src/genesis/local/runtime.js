/**
 * Moteur d'inférence local : un seul processus llama-server, sur la boucle locale, protégé par un jeton tiré au
 * hasard, démarré à la première demande et arrêté après une période sans travail pour rendre la mémoire.
 */
import { execFile, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const TASKLIST = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tasklist.exe");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () =>
  new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

export class LocalError extends Error {
  constructor(kind, message) {
    super(message);
    this.name = "LocalError";
    this.kind = kind;
  }
}

export class LlamaServer {
  /** @param {{executable: string, model: {path: string, id: string, sha256: string, kind: string}, threads?: number, gpu?: boolean, contextSize?: number, idleMs?: number, log?: Function}} options */
  constructor({
    executable,
    model,
    threads = 0,
    gpu = true,
    contextSize = 6144,
    idleMs = 240_000,
    log = () => {},
    fetchImpl = globalThis.fetch,
    launcher = [],
  }) {
    Object.assign(this, { executable, model, gpu, contextSize, idleMs, log, fetchImpl, launcher });
    // La moitié des fils logiques : les cœurs physiques, sans étouffer le reste de l'ordinateur.
    this.threads = threads || Math.max(1, Math.floor(os.cpus().length / 2));
    this.queue = Promise.resolve();
    this.child = null;
    this.device = "cpu";
  }

  get running() {
    return Boolean(this.child);
  }

  async start(signal) {
    if (this.child && this.ready) return;
    if (!fs.existsSync(this.executable)) throw new LocalError("runtime-missing", "moteur local absent");
    if (!fs.existsSync(this.model.path)) throw new LocalError("model-missing", "modèle local absent");
    try {
      await this.launch(this.gpu, signal);
    } catch (err) {
      if (signal?.aborted || !this.gpu || err.kind === "aborted") throw err;
      // Carte saturée ou pilote en défaut : on repart sur le processeur, sans jamais appeler un service distant.
      this.log(`moteur local : échec avec la carte graphique (${err.message}), reprise sur le processeur`);
      this.gpu = false;
      await this.launch(false, signal);
    }
  }

  async launch(gpu, signal) {
    const port = await freePort();
    this.token = randomBytes(24).toString("hex");
    this.url = `http://127.0.0.1:${port}`;
    const args = [
      "-m",
      this.model.path,
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
      "-c",
      String(this.contextSize),
      "-t",
      String(this.threads),
      "-np",
      "1",
      "--offline",
      "--no-webui",
      "-ngl",
      gpu ? "99" : "0",
    ];
    if (this.model.kind === "embedding") args.push("--embedding", "--pooling", "last");
    else args.push("--jinja", "--reasoning-budget", "0");
    // Le jeton passe par l'environnement : une ligne de commande est lisible par les autres programmes.
    const child = spawn(this.executable, [...this.launcher, ...args], {
      env: { ...process.env, LLAMA_API_KEY: this.token, HF_HUB_OFFLINE: "1" },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    this.child = child;
    // Priorité basse : l'ordinateur reste fluide pour la personne qui s'en sert.
    try {
      os.setPriority(child.pid, os.constants.priority.PRIORITY_BELOW_NORMAL);
    } catch {
      /* refusé par le système : priorité normale */
    }
    this.ready = false;
    let output = "";
    const keep = (d) => {
      output = (output + d).slice(-6000);
      const m = String(d).match(/using device (\w+)[^(]*\(([^)]+)\)/i);
      if (m && !/cpu/i.test(m[1])) this.device = m[2];
    };
    child.stdout.on("data", keep);
    child.stderr.on("data", keep);
    const exited = new Promise((resolve) =>
      child.once("exit", (code) => {
        if (this.child === child) {
          this.child = null;
          this.ready = false;
        }
        resolve(code);
      }),
    );
    this.exited = exited;
    const spawnError = new Promise((resolve) => child.once("error", (e) => resolve(e)));
    const end = Date.now() + 180_000;
    for (;;) {
      if (signal?.aborted) {
        child.kill();
        throw new LocalError("aborted", "démarrage interrompu");
      }
      const state = await Promise.race([exited.then((code) => ({ code })), spawnError.then((error) => ({ error })), sleep(200).then(() => null)]);
      if (state) {
        this.child = null;
        throw new LocalError(
          "runtime-crashed",
          state.error?.message ??
            `le moteur local s'est arrêté (code ${state.code}) : ${output
              .split("\n")
              .filter((l) => /error|fail|unknown|invalid/i.test(l))
              .slice(-2)
              .join(" ")
              .slice(0, 240)}`,
        );
      }
      const ok = await this.fetchImpl(`${this.url}/health`, { signal: AbortSignal.timeout(2_000) }).then(
        (r) => r.ok,
        () => false,
      );
      if (ok) break;
      if (Date.now() > end) {
        child.kill();
        throw new LocalError("runtime-timeout", "le modèle local n'a pas fini de se charger");
      }
    }
    this.ready = true;
    this.startedAt = Date.now();
  }

  /** Une demande à la fois : le modèle n'est chargé qu'une fois et deux missions ne se disputent pas la mémoire. */
  exclusive(fn) {
    const turn = this.queue.then(fn, fn);
    this.queue = turn.catch(() => {});
    return turn;
  }

  async post(path, body, signal) {
    clearTimeout(this.idleTimer);
    try {
      await this.start(signal);
      let res;
      try {
        res = await this.fetchImpl(`${this.url}${path}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.token}` },
          body: JSON.stringify(body),
          signal,
        });
      } catch (err) {
        if (signal?.aborted) throw new LocalError("aborted", "génération interrompue");
        throw new LocalError("runtime-lost", `moteur local injoignable (${err.message})`);
      }
      const text = await res.text();
      if (!res.ok) throw new LocalError(res.status === 400 ? "request" : "runtime-error", `moteur local : ${res.status} ${text.slice(0, 200)}`);
      return JSON.parse(text);
    } finally {
      this.idleTimer = setTimeout(() => this.stop(), this.idleMs);
      this.idleTimer.unref?.();
    }
  }

  /** Mémoire et temps processeur du moteur, lus au système. null quand il ne les donne pas. */
  async usage() {
    const pid = this.child?.pid;
    if (!pid) return { ramMb: null, cpuMs: null };
    if (process.platform === "linux") {
      try {
        const stat = fs.readFileSync(`/proc/${pid}/stat`, "utf8").split(") ")[1].split(" ");
        const rss = fs.readFileSync(`/proc/${pid}/status`, "utf8").match(/VmRSS:\s+(\d+)/);
        return { ramMb: rss ? Number(rss[1]) / 1024 : null, cpuMs: (Number(stat[11]) + Number(stat[12])) * 10 };
      } catch {
        return { ramMb: null, cpuMs: null };
      }
    }
    if (process.platform !== "win32") return { ramMb: null, cpuMs: null };
    // tasklist répond en une fraction de seconde ; démarrer PowerShell à chaque phrase ralentissait la rédaction.
    const out = await new Promise((resolve) =>
      execFile(TASKLIST, ["/FI", `PID eq ${pid}`, "/FO", "CSV", "/NH", "/V"], { timeout: 15_000, windowsHide: true }, (e, so) => resolve(e ? "" : String(so))),
    );
    const cells = out.trim().replace(/^"|"$/g, "").split('","');
    // Mémoire en Ko, écrite selon la langue de Windows (« 2 345 678 Ko ») ; temps processeur en h:mm:ss.
    const ram = Number(cells[4]?.replace(/\D/g, ""));
    const time = cells[7]?.match(/(\d+):(\d\d):(\d\d)/);
    return { ramMb: ram > 0 ? ram / 1024 : null, cpuMs: time ? (Number(time[1]) * 3600 + Number(time[2]) * 60 + Number(time[3])) * 1000 : null };
  }

  async stop() {
    clearTimeout(this.idleTimer);
    const child = this.child;
    if (!child) return;
    this.child = null;
    this.ready = false;
    child.kill();
    await Promise.race([this.exited, sleep(4_000).then(() => child.kill("SIGKILL"))]);
  }
}
