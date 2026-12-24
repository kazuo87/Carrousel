/**
 * Processus principal de CARROUSEL GENESIS : fenêtre, zone de notification, coffre des clés, protocole local
 * genesis:// et relais validé vers le moteur. Aucune logique scientifique ici, aucun port réseau ouvert.
 */
import { app, BrowserWindow, dialog, Menu, Tray, ipcMain, nativeImage, powerMonitor, protocol, safeStorage, session, shell, utilityProcess } from "electron";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveUserData } from "./paths.js";
import { Vault, SECRET_NAMES } from "./vault.js";
import { EngineClient } from "./engine-client.js";
import { matchRoute } from "../src/api/routes.js";
import { redactSecrets } from "../src/api/redact.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..");
const ORIGIN = "genesis://app";
const PRODUCT = "CARROUSEL GENESIS";
const EXTERNAL_HOSTS = new Set([
  "pubmed.ncbi.nlm.nih.gov",
  "pmc.ncbi.nlm.nih.gov",
  "www.ncbi.nlm.nih.gov",
  "pubchem.ncbi.nlm.nih.gov",
  "doi.org",
  "clinicaltrials.gov",
  "europepmc.org",
  "www.crossref.org",
  "open.fda.gov",
  "www.uniprot.org",
  "www.rcsb.org",
  "console.anthropic.com",
  "platform.claude.com",
]);
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
].join("; ");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
};

protocol.registerSchemesAsPrivileged([{ scheme: "genesis", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
app.setName(PRODUCT);
app.setAppUserModelId("org.carrousel.genesis");
app.enableSandbox();

const location = resolveUserData({
  env: process.env,
  exePath: app.getPath("exe"),
  defaultDir: path.join(app.getPath("appData"), PRODUCT),
  isPackaged: app.isPackaged,
});
fs.mkdirSync(location.dir, { recursive: true });
app.setPath("userData", path.join(location.dir, "profil"));
const engineDir = path.join(location.dir, "moteur");
const UI_DIR = path.join(ROOT, process.env.GENESIS_UI === "classic" || !fs.existsSync(path.join(ROOT, "ui", "index.html")) ? "public" : "ui");

let window = null;
let tray = null;
let vault = null;
let engine = null;
let quitting = false;
/** Politique de coût annoncée par le moteur. Stricte par défaut : les clés payantes restent dans le coffre. */
let strictPolicy = true;

/* ------------------------------------------------ Journal ------------------------------------------------ */
const logFile = path.join(location.dir, "journal.log");
try {
  if (fs.existsSync(logFile) && fs.statSync(logFile).size > 5_000_000) fs.renameSync(logFile, `${logFile}.1`);
} catch {
  /* un journal verrouillé n'empêche pas le démarrage */
}
const logStream = fs.createWriteStream(logFile, { flags: "a" });
logStream.on("error", () => {});
function log(message) {
  const line = redactSecrets(message);
  logStream.write(`${line}\n`);
  if (!app.isPackaged || process.env.GENESIS_LOG_STDOUT) console.log(line);
}

/* ---------------------------------------------- Préférences ---------------------------------------------- */
const prefsFile = path.join(location.dir, "bureau.json");
const PREFERENCES = { runInBackground: false, launchAtLogin: false };
let prefs = { ...PREFERENCES };
try {
  prefs = { ...prefs, ...JSON.parse(fs.readFileSync(prefsFile, "utf8")) };
} catch {
  /* premier lancement */
}
const savePrefs = () => fsp.writeFile(prefsFile, JSON.stringify(prefs, null, 2));

/* ------------------------------------------- Protocole genesis:// ------------------------------------------ */
const respond = (status, body, headers = {}) =>
  new Response(body, { status, headers: { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", ...headers } });

async function serveFile(root, relative, headers = {}) {
  const file = path.resolve(root, relative);
  if (file !== root && !file.startsWith(root + path.sep)) return respond(403, "interdit");
  try {
    const data = await fsp.readFile(file);
    return respond(200, data, { "Content-Type": MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream", ...headers });
  } catch {
    return respond(404, "introuvable");
  }
}

async function handleProtocol(request) {
  const url = new URL(request.url);
  if (url.host !== "app") return respond(404, "introuvable");
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return respond(400, "adresse invalide");
  }
  if (pathname.includes("\0") || pathname.includes("\\") || pathname.includes("..")) return respond(400, "adresse invalide");
  if (pathname.startsWith("/api/")) {
    // Lecture seulement : toute écriture passe par le canal IPC validé.
    if (request.method !== "GET" || !matchRoute("GET", pathname)) return respond(405, "non autorisé");
    const { status, body } = await engine.request("GET", pathname, url.searchParams.toString());
    return respond(status, JSON.stringify(body), { "Content-Type": MIME[".json"], "Cache-Control": "no-store" });
  }
  if (pathname.startsWith("/images/")) {
    const name = pathname.slice("/images/".length);
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/.test(name)) return respond(400, "nom invalide");
    return serveFile(path.join(engineDir, "images"), name, { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" });
  }
  return serveFile(UI_DIR, pathname === "/" ? "index.html" : pathname.slice(1), { "Content-Security-Policy": CSP, "Cache-Control": "no-cache" });
}

/* --------------------------------------------------- IPC --------------------------------------------------- */
function trusted(event) {
  try {
    const url = new URL(event.senderFrame.url);
    return url.protocol === "genesis:" && url.host === "app" && event.senderFrame === window?.webContents.mainFrame;
  } catch {
    return false;
  }
}

function handle(channel, fn) {
  ipcMain.handle(channel, async (event, payload) => {
    if (!trusted(event)) throw new Error("origine refusée");
    return fn(payload ?? {});
  });
}

function registerIpc() {
  handle("genesis:request", async ({ method, path: target, body }) => {
    if (typeof method !== "string" || typeof target !== "string" || target.length > 2_000) return { status: 400, body: { error: "requête invalide" } };
    const [pathname, query = ""] = target.split("?");
    if (!matchRoute(method, pathname)) return { status: 404, body: { error: "route inconnue" } };
    if (body !== undefined && JSON.stringify(body).length > 200_000) return { status: 413, body: { error: "contenu trop volumineux" } };
    return engine.request(method, pathname, query, body);
  });
  handle("genesis:desktop-status", () => ({
    version: app.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: `${process.platform} ${process.arch}`,
    packaged: app.isPackaged,
    storageMode: location.mode,
    engine: engine.state,
    preferences: prefs,
    vault: vault.status(),
  }));
  handle("genesis:set-secret", async ({ name, value }) => {
    if (!SECRET_NAMES.includes(name) || typeof value !== "string" || value.length > 400) return { ok: false, error: "format" };
    const result = await vault.set(name, value);
    if (result.ok) engine.send({ type: "secrets", secrets: engineSecrets() });
    return { ...result, vault: vault.status() };
  });
  handle("genesis:set-preference", async ({ name, value }) => {
    if (!(name in PREFERENCES) || typeof value !== "boolean") return { ok: false };
    prefs[name] = value;
    await savePrefs();
    if (name === "launchAtLogin" && app.isPackaged) app.setLoginItemSettings({ openAtLogin: value, args: ["--hidden"] });
    if (name === "runInBackground") value ? createTray() : destroyTray();
    return { ok: true, preferences: prefs };
  });
  handle("genesis:open-data-folder", async () => ({ ok: (await shell.openPath(location.dir)) === "" }));
  // Les chemins viennent de la boîte de dialogue du système, jamais de l'interface.
  handle("genesis:import-folder", async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(window, { properties: ["openDirectory"] });
    return canceled ? { ok: false, error: "cancelled" } : engine.command("import", { dir: filePaths[0] });
  });
  handle("genesis:backup", async () => {
    const day = new Date().toISOString().slice(0, 10);
    const { canceled, filePath } = await dialog.showSaveDialog(window, {
      defaultPath: `carrousel-genesis-${day}.db`,
      filters: [{ name: "SQLite", extensions: ["db"] }],
    });
    return canceled || !filePath ? { ok: false, error: "cancelled" } : engine.command("backup", { file: filePath });
  });
  handle("genesis:export-ledger", async () => {
    const day = new Date().toISOString().slice(0, 10);
    const { canceled, filePath } = await dialog.showSaveDialog(window, {
      defaultPath: `ZERO_COST_LEDGER-${day}.json`,
      filters: [
        { name: "JSON", extensions: ["json"] },
        { name: "CSV", extensions: ["csv"] },
      ],
    });
    return canceled || !filePath ? { ok: false, error: "cancelled" } : engine.command("exportLedger", { file: filePath });
  });
  handle("genesis:adopt-model", async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(window, { properties: ["openFile"], filters: [{ name: "GGUF", extensions: ["gguf"] }] });
    return canceled ? { ok: false, error: "cancelled" } : engine.command("adoptModel", { file: filePaths[0] });
  });
}

/* ------------------------------------------- Fenêtre et notification ------------------------------------------ */
const icon = () => nativeImage.createFromPath(path.join(ROOT, "build", "icon.png"));

function openExternal(target) {
  try {
    const url = new URL(target);
    if (url.protocol === "https:" && EXTERNAL_HOSTS.has(url.host)) shell.openExternal(url.href);
  } catch {
    /* adresse invalide ignorée */
  }
}

function createWindow({ show = true } = {}) {
  window = new BrowserWindow({
    title: PRODUCT,
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 620,
    show: false,
    icon: icon(),
    backgroundColor: "#12304a",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(here, "preload.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      webviewTag: false,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });
  if (show) window.once("ready-to-show", () => window.show());
  window.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith(`${ORIGIN}/`)) {
      event.preventDefault();
      openExternal(url);
    }
  });
  window.webContents.on("render-process-gone", (_e, details) => {
    log(`interface interrompue (${details.reason})`);
    if (!quitting && details.reason !== "clean-exit") window?.reload();
  });
  window.on("close", (event) => {
    if (!quitting && prefs.runInBackground) {
      event.preventDefault();
      window.hide();
    }
  });
  window.on("closed", () => {
    window = null;
  });
  window.loadURL(`${ORIGIN}/`);
}

function showWindow() {
  if (!window) return createWindow();
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
}

function createTray() {
  if (tray) return;
  tray = new Tray(icon().resize({ width: 16, height: 16 }));
  tray.setToolTip(PRODUCT);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Ouvrir / Open / فتح", click: showWindow },
      { type: "separator" },
      { label: "Quitter / Quit / إنهاء", click: () => app.quit() },
    ]),
  );
  tray.on("double-click", showWindow);
}

function destroyTray() {
  tray?.destroy();
  tray = null;
}

/* ----------------------------------------------- Cycle de vie ----------------------------------------------- */
if (!app.requestSingleInstanceLock()) {
  app.exit(0);
} else {
  app.on("second-instance", showWindow);
  app.on("web-contents-created", (_e, contents) => contents.on("will-attach-webview", (e) => e.preventDefault()));

  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    protocol.handle("genesis", handleProtocol);
    session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    // L'interface n'a aucune raison de joindre le réseau : toute requête hors genesis:// est coupée.
    session.defaultSession.webRequest.onBeforeRequest({ urls: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*", "ftp://*/*"] }, (_d, cb) =>
      cb({ cancel: true }),
    );

    vault = await new Vault({ dir: location.dir, safeStorage }).load();
    engine = new EngineClient({
      log,
      fork: () => utilityProcess.fork(path.join(here, "engine-process.js"), [], { serviceName: "Genesis Engine", stdio: "pipe" }),
      getInit: () => ({ dataDir: engineDir, runtimeDir: app.isPackaged ? path.join(process.resourcesPath, "llama") : path.join(ROOT, "vendor", "llama"), secrets: engineSecrets(), env: testOverrides(), appVersion: app.getVersion() }),
    });
    engine.on("event", (event) => {
      if (event.type === "policy") {
        strictPolicy = event.strict;
        engine.send({ type: "secrets", secrets: engineSecrets() });
      }
      window?.webContents.send("genesis:event", event);
    });
    engine.on("state", (state) => window?.webContents.send("genesis:engine-state", state));
    registerIpc();

    log(`${new Date().toISOString()} [INFO] [bureau] ${PRODUCT} ${app.getVersion()}, stockage ${location.mode}`);
    await engine.start();
    createWindow({ show: !process.argv.includes("--hidden") });
    if (prefs.runInBackground) createTray();
    powerMonitor.on("resume", () => engine.send({ type: "power", event: "resume" }));
    for (const e of ["on-battery", "on-ac"]) powerMonitor.on(e, () => engine.send({ type: "power", event: e }));
    if (powerMonitor.isOnBatteryPower()) engine.send({ type: "power", event: "on-battery" });
    powerMonitor.on("suspend", () => engine.send({ type: "power", event: "suspend" }));
  });

  app.on("activate", showWindow);
  app.on("window-all-closed", () => {
    if (!prefs.runInBackground) app.quit();
  });
  app.on("before-quit", (event) => {
    if (quitting || !engine) return;
    event.preventDefault();
    quitting = true;
    engine.stop().finally(() => {
      destroyTray();
      app.quit();
    });
  });
}

/** Politique stricte tant que le moteur n'a pas dit le contraire : il ne reçoit alors que la clé gratuite de NCBI. */
function engineSecrets() {
  return strictPolicy ? { ncbi: vault.values.ncbi } : vault.values;
}

/** Réglages acceptés depuis l'environnement pour les essais : cadence, sources simulées sur la boucle locale. */
function testOverrides() {
  const out = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.startsWith("GENESIS_ENV_")) continue;
    const name = key.slice("GENESIS_ENV_".length);
    if (name.endsWith("_URL") && !/^http:\/\/127\.0\.0\.1:\d+(\/|$)/.test(value)) continue;
    out[name] = value;
  }
  return out;
}
