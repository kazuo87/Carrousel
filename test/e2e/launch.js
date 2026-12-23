/**
 * Lance l'application (exécutable empaqueté ou version de développement) et s'y connecte par le protocole de
 * débogage de Chromium. Les fusibles Electron de la version distribuée interdisent l'inspecteur Node : cette voie
 * teste donc exactement le binaire livré, sans variante d'essai.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import net from "node:net";
import path from "node:path";

const require = createRequire(import.meta.url);
export const ROOT = path.resolve(import.meta.dirname, "..", "..");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function freePort() {
  return new Promise((resolve) => {
    const s = net.createServer().listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

export async function launchApp({ dataDir, env = {}, exe = process.env.GENESIS_EXE, args = [], cleanPath = false }) {
  const { chromium } = require("playwright-core");
  const port = await freePort();
  const command = exe || require("electron");
  const base = cleanPath
    ? {
        SystemRoot: process.env.SystemRoot,
        SystemDrive: process.env.SystemDrive,
        TEMP: process.env.TEMP,
        TMP: process.env.TMP,
        APPDATA: process.env.APPDATA,
        LOCALAPPDATA: process.env.LOCALAPPDATA,
        USERPROFILE: process.env.USERPROFILE,
        PATH: `${process.env.SystemRoot}\\System32;${process.env.SystemRoot}`,
      }
    : { ...process.env };
  const childEnv = { ...base, ...(dataDir ? { GENESIS_DATA_DIR: dataDir } : {}), GENESIS_LOG_STDOUT: "1", ...env };
  delete childEnv.ELECTRON_RUN_AS_NODE;
  const child = spawn(command, [...(exe ? [] : [ROOT]), `--remote-debugging-port=${port}`, ...args], {
    env: childEnv,
    stdio: ["ignore", "pipe", "pipe"],
    detached: false,
  });
  let output = "";
  child.stdout.on("data", (d) => {
    output += d;
  });
  child.stderr.on("data", (d) => {
    output += d;
  });
  let exited = null;
  child.once("exit", (code) => {
    exited = code ?? -1;
  });

  const deadline = Date.now() + 45_000;
  let browser, page;
  while (Date.now() < deadline && exited === null && !page) {
    try {
      browser ??= await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
      page = browser
        .contexts()
        .flatMap((c) => c.pages())
        .find((p) => p.url().startsWith("genesis://"));
    } catch {
      /* l'application démarre */
    }
    if (!page) await sleep(250);
  }
  if (!page) {
    child.kill();
    throw new Error(`l'application n'a pas ouvert sa fenêtre (sortie ${exited})\n${output.slice(-3000)}`);
  }
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return {
    page,
    errors,
    child,
    output: () => output,
    async close() {
      await page.evaluate(() => window.close()).catch(() => {});
      const end = Date.now() + 12_000;
      while (exited === null && Date.now() < end) await sleep(100);
      const clean = exited !== null;
      if (!clean) child.kill();
      await browser.close().catch(() => {});
      return { code: exited, clean };
    },
  };
}
