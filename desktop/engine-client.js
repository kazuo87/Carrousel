/**
 * Lien entre le processus principal et le moteur (utilityProcess) : requêtes corrélées, événements,
 * redémarrage automatique avec délai croissant après un plantage.
 */
import { EventEmitter } from "node:events";

const REQUEST_TIMEOUT_MS = 30_000;
const BACKOFF_MS = [1_000, 5_000, 15_000, 60_000];

export class EngineClient extends EventEmitter {
  constructor({ fork, getInit, log = () => {} }) {
    super();
    this.fork = fork;
    this.getInit = getInit;
    this.log = log;
    this.pending = new Map();
    this.nextId = 1;
    this.crashes = 0;
    this.state = "stopped";
    this.stopping = false;
  }

  start() {
    this.stopping = false;
    this.state = "starting";
    this.child = this.fork();
    this.readyPromise = new Promise((resolve) => {
      this.resolveReady = resolve;
    });
    this.child.stdout?.on("data", (d) => this.log(String(d).trimEnd()));
    this.child.stderr?.on("data", (d) => this.log(String(d).trimEnd()));
    this.child.on("message", (m) => this.onMessage(m));
    this.child.once("exit", (code) => this.onExit(code));
    this.child.postMessage({ type: "init", ...this.getInit() });
    return this.readyPromise;
  }

  onMessage(m) {
    if (m.type === "ready") {
      this.state = "running";
      this.startedAt = Date.now();
      this.resolveReady({ ok: true });
      this.emit("state", this.state);
    } else if (m.type === "response") {
      const p = this.pending.get(m.id);
      if (!p) return;
      this.pending.delete(m.id);
      clearTimeout(p.timer);
      p.resolve({ status: m.status, body: m.body });
    } else if (m.type === "event") {
      this.emit("event", m.event);
    } else if (m.type === "fatal") {
      this.fatal = m.message;
      this.log(`moteur : ${m.message}`);
      this.resolveReady({ ok: false, error: m.message });
    }
  }

  onExit(code) {
    for (const p of this.pending.values()) {
      clearTimeout(p.timer);
      p.resolve({ status: 503, body: { error: "moteur interrompu" } });
    }
    this.pending.clear();
    this.child = null;
    if (this.stopping) {
      this.state = "stopped";
      this.emit("stopped");
      return;
    }
    if (this.startedAt && Date.now() - this.startedAt > 5 * 60_000) this.crashes = 0;
    const delay = BACKOFF_MS[Math.min(this.crashes, BACKOFF_MS.length - 1)];
    this.crashes += 1;
    this.state = "crashed";
    this.log(`moteur arrêté (code ${code}), redémarrage dans ${delay / 1000} s`);
    this.emit("state", this.state);
    this.resolveReady({ ok: false, error: this.fatal ?? `code ${code}` });
    this.restartTimer = setTimeout(() => this.start(), delay);
  }

  request(method, pathname, query = "", body = undefined) {
    return this.post({ type: "request", method, pathname, query, body }, REQUEST_TIMEOUT_MS);
  }

  /** Commande réservée au processus principal (import, sauvegarde) : aucune route ne l'expose à l'interface. */
  async command(name, args) {
    return (await this.post({ type: "command", name, args }, 10 * 60_000)).body;
  }

  post(message, timeoutMs) {
    if (!this.child || this.state !== "running") return Promise.resolve({ status: 503, body: { error: "moteur indisponible" } });
    const id = this.nextId++;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        resolve({ status: 504, body: { error: "délai dépassé" } });
      }, timeoutMs);
      this.pending.set(id, { resolve, timer });
      this.child.postMessage({ ...message, id });
    });
  }

  send(message) {
    this.child?.postMessage(message);
  }

  /** Arrêt propre : le moteur termine ou remet en file ses missions, puis s'arrête. */
  stop(timeoutMs = 8_000) {
    this.stopping = true;
    clearTimeout(this.restartTimer);
    if (!this.child) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = setTimeout(() => this.child?.kill(), timeoutMs);
      this.once("stopped", () => {
        clearTimeout(timer);
        resolve();
      });
      this.child.postMessage({ type: "shutdown" });
    });
  }
}
