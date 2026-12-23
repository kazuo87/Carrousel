/** Point d'entrée du moteur scientifique dans son propre processus (utilityProcess d'Electron). */
import { startEngine } from "./engine-host.js";

const port = process.parentPort;
let engine = null;

function fatal(err) {
  port.postMessage({ type: "fatal", message: err instanceof Error ? err.message : String(err) });
}

process.on("uncaughtException", (err) => {
  fatal(err);
  setTimeout(() => process.exit(1), 50);
});
process.on("unhandledRejection", (reason) => console.error("promesse rejetée :", reason instanceof Error ? reason.message : reason));

port.on("message", async ({ data: m }) => {
  try {
    if (m.type === "init") {
      engine = await startEngine({ ...m, onEvent: (event) => port.postMessage({ type: "event", event }) });
      port.postMessage({ type: "ready" });
    } else if (m.type === "request") {
      let result;
      try {
        result = engine
          ? await engine.handle({ method: m.method, pathname: m.pathname, searchParams: new URLSearchParams(m.query), body: m.body })
          : { status: 503, body: { error: "moteur en cours de démarrage" } };
      } catch (err) {
        console.error(`requête ${m.method} ${m.pathname} : ${err.message}`);
        result = { status: 500, body: { error: "erreur interne" } };
      }
      port.postMessage({ type: "response", id: m.id, status: result?.status ?? 404, body: result?.body ?? { error: "introuvable" } });
    } else if (m.type === "command") {
      const run = engine?.commands?.[m.name];
      const body = run
        ? await Promise.resolve()
            .then(() => run(m.args))
            .catch((err) => ({ ok: false, error: err.message }))
        : { ok: false, error: "indisponible" };
      port.postMessage({ type: "response", id: m.id, status: 200, body });
    } else if (m.type === "secrets") {
      await engine?.setSecrets?.(m.secrets);
    } else if (m.type === "power") {
      engine?.onPower?.(m.event);
    } else if (m.type === "shutdown") {
      await engine?.stop?.();
      process.exit(0);
    }
  } catch (err) {
    fatal(err);
    if (m.type === "init") setTimeout(() => process.exit(1), 50);
  }
});
