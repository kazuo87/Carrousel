/** Moteur d'IA local, installation des modèles et contrats, sans vrai modèle. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tmpDir } from "../helpers.js";
import { LlamaServer } from "../../src/genesis/local/runtime.js";
import { Installer } from "../../src/genesis/local/installer.js";
import { LOCAL_MODELS } from "../../src/genesis/local/catalog.js";
import { LocalProvider } from "../../src/genesis/local/provider.js";
import { checkProvider } from "../../src/genesis/providers.js";
import { Studio } from "../../src/genesis/visual/studio.js";
import { AnthropicProvider } from "../../src/genesis/ai/anthropic.js";

const FAKE = fileURLToPath(new URL("./fake-llama.mjs", import.meta.url));
async function server(name, options = {}) {
  const t = await tmpDir("llama-");
  const file = path.join(t.dir, name);
  fs.writeFileSync(file, "x");
  const s = new LlamaServer({ executable: process.execPath, launcher: [FAKE], model: { path: file, id: name, sha256: "", kind: "text" }, ...options });
  return { s, close: async () => (await s.stop(), t.cleanup()) };
}
const ask = (s, signal) => s.exclusive(() => s.post("/v1/chat/completions", { messages: [] }, signal)).then((r) => JSON.parse(r.choices[0].message.content));

test("moteur local : démarré à la demande, boucle locale, jeton hors de la ligne de commande, arrêté au repos", async () => {
  const { s, close } = await server("normal", { gpu: false, idleMs: 150 });
  assert.equal(s.running, false, "rien n'est chargé avant la première demande");
  const [a, b] = await Promise.all([ask(s), ask(s)]);
  assert.deepEqual([a.n, b.n], [1, 2], "une demande à la fois, un seul processus");
  assert.deepEqual([a.host, a.offline, a.secret], ["127.0.0.1", true, false]);
  const refused = await fetch(`${s.url}/v1/chat/completions`, { method: "POST", body: "{}" });
  assert.equal(refused.status, 401, "sans jeton, le modèle ne répond pas");
  for (let i = 0; i < 40 && s.running; i++) await new Promise((r) => setTimeout(r, 50));
  assert.equal(s.running, false, "la mémoire est rendue au repos");
  assert.equal((await ask(s)).n, 1, "il redémarre à la demande suivante");
  await close();
});

test("moteur local : carte graphique en défaut, on repasse sur le processeur ; modèle illisible, erreur nette", async () => {
  const gpu = await server("carte-saturee", { gpu: true });
  assert.equal((await ask(gpu.s)).ngl, "0");
  await gpu.close();
  const broken = await server("plante", { gpu: false });
  await assert.rejects(ask(broken.s), (e) => e.kind === "runtime-crashed" && /failed to load/.test(e.message));
  await broken.close();
  const slow = await server("lent", { gpu: false });
  await assert.rejects(ask(slow.s, AbortSignal.timeout(900)), (e) => e.kind === "aborted");
  await slow.close();
});

test("fournisseur local : coût nul, mesures, troncature et réponse illisible signalées", async () => {
  const t = await tmpDir("fournisseur-");
  const make = (name) => {
    const file = path.join(t.dir, name);
    fs.writeFileSync(file, "x");
    const model = { id: name, path: file, sha256: "abc", kind: "text" };
    const p = new LocalProvider({
      install: { executable: process.execPath, installed: () => model },
      settings: { get: (k) => ({ localThreads: 1, localGpu: false })[k] },
    });
    const base = p.server.bind(p);
    p.server = (m) => Object.assign(base(m), { launcher: [FAKE] });
    return p;
  };
  const good = make("normal");
  const r = await good.generate({ system: "", prompt: "", schema: {}, maxTokens: 10 });
  assert.deepEqual([r.usd, r.digest, r.usage.output_tokens, r.measures.tokensPerSecond], [0, "abc", 5, 42]);
  assert.ok(["estimated", "unknown"].includes(r.measures.energyStatus), "une énergie calculée n'est jamais dite mesurée");
  const [v] = await good.embed(["abcd"]);
  assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-9);
  await good.stop();
  for (const [name, kind] of [
    ["tronque", "truncated"],
    ["illisible", "schema"],
  ]) {
    const p = make(name);
    await assert.rejects(p.generate({ system: "", prompt: "", schema: {}, maxTokens: 10 }), (e) => e.kind === kind && e.usage.output_tokens === 5);
    await p.stop();
  }
  await t.cleanup();
});

test("installation : reprise après coupure, empreinte vérifiée, fichier altéré effacé, disque plein refusé", async () => {
  const t = await tmpDir("installation-");
  const data = randomBytes(300_000);
  const sha256 = createHash("sha256").update(data).digest("hex");
  const ranges = [];
  const web = http.createServer((req, res) => {
    const from = Number(req.headers.range?.match(/bytes=(\d+)-/)?.[1] ?? 0);
    ranges.push(from);
    res.writeHead(from ? 206 : 200);
    // Première tentative : la connexion est coupée au milieu.
    if (ranges.length === 1) return res.write(data.subarray(0, 100_000), () => setTimeout(() => res.destroy(), 30));
    res.end(data.subarray(from));
  });
  await new Promise((r) => web.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${web.address().port}/modele.gguf`;
  const governor = { fetch, installing: false };
  const install = new Installer({ dir: t.dir, governor });
  const target = path.join(install.models, "m.gguf");
  const get = (spec) => install.fetchFile({ url, size: data.length, ...spec }, target, undefined, () => {});
  await assert.rejects(get({ sha256 }));
  const partial = fs.statSync(`${target}.partiel`).size;
  assert.ok(partial > 0 && partial < data.length);
  await get({ sha256 });
  assert.equal(ranges[1], partial, "le téléchargement reprend où il s'est arrêté");
  assert.deepEqual(fs.readFileSync(target), data);
  fs.rmSync(target);
  await assert.rejects(get({ sha256: "0".repeat(64) }), (e) => e.code === "checksum");
  assert.equal(fs.existsSync(target) || fs.existsSync(`${target}.partiel`), false, "rien d'altéré ne reste sur le disque");
  install.freeMb = () => 100;
  assert.equal((await install.install("gemma-4-e4b")).error, "disk");
  assert.equal(governor.installing, false);
  // Un fichier étranger n'est pas accepté comme modèle, un modèle modifié après coup n'est plus reconnu.
  fs.writeFileSync(target, data);
  assert.equal((await install.adopt(target)).ok, false);
  web.closeAllConnections();
  web.close();
  await t.cleanup();
});

test("catalogue : licences libres, empreintes complètes, adresses figées, modèles écartés non proposés", async () => {
  const t = await tmpDir("catalogue-");
  for (const [id, m] of Object.entries(LOCAL_MODELS)) {
    assert.match(m.sha256, /^[0-9a-f]{64}$/, id);
    assert.equal(m.licence, "Apache-2.0", id);
    assert.match(m.url, /^https:\/\/huggingface\.co\/[\w.-]+\/[\w.-]+\/resolve\/[0-9a-f]{40}\//, `${id} : révision figée`);
  }
  const ids = new Installer({ dir: t.dir, governor: {} }).list().map((m) => m.id);
  assert.deepEqual(ids.sort(), ["gemma-4-e2b", "gemma-4-e4b", "qwen3-embedding-0.6b"]);
  await t.cleanup();
});

test("contrats : un fournisseur incomplet ou muet sur sa facturation est refusé", () => {
  const local = new LocalProvider({ install: {}, settings: {} });
  for (const kind of ["text", "translation", "embedding"]) checkProvider(kind, local);
  checkProvider("visual", new Studio({ imagesDir: "." }));
  checkProvider("text", new AnthropicProvider());
  assert.throws(() => checkProvider("text", { id: "x", generate() {} }), /billing/);
  assert.throws(() => checkProvider("visual", { id: "x", billing: "none" }), /paint/);
  assert.throws(() => checkProvider("text", { id: "x", billing: "gratuit", generate() {} }), /billing/);
});

test("mesures réelles : mémoire et processeur du moteur, inventaire de l'ordinateur, même avec un PATH réduit", async () => {
  const { s, close } = await server("normal", { gpu: false });
  await ask(s);
  const path0 = process.env.PATH;
  if (process.platform === "win32") process.env.PATH = `${process.env.SystemRoot}\\System32;${process.env.SystemRoot}`;
  try {
    const u = await s.usage();
    assert.ok(u.ramMb > 5, `mémoire non lue : ${JSON.stringify(u)}`);
    assert.ok(Number.isFinite(u.cpuMs), `temps processeur non lu : ${JSON.stringify(u)}`);
    const { scanResources } = await import("../../src/genesis/resources.js");
    const r = await scanResources({ dataDir: "." });
    assert.ok(r.ram.totalMb > 500 && r.cpu.threads > 0 && r.disk.freeMb > 0 && r.tier);
    assert.ok(Array.isArray(r.unknown), "ce que la machine ne dit pas est listé, jamais inventé");
    if (process.platform === "win32") {
      assert.ok(r.complete, "relevé écourté");
      assert.ok(r.cpu.cores > 0, JSON.stringify(r));
      assert.match(r.os, /Windows/);
    }
    console.log(`MACHINE ${JSON.stringify({ ...r, moteur: u })}`);
  } finally {
    process.env.PATH = path0;
    await close();
  }
});

test("inventaire écourté : ce qui a été mesuré est gardé, le reste est inconnu", async () => {
  const { readWindows, tierOf } = await import("../../src/genesis/resources.js");
  const base = () => ({
    os: "Windows_NT",
    cpu: { name: "x", cores: null, threads: 8, mhz: null, load: null },
    ram: { totalMb: 7900 },
    gpu: [],
    disk: null,
    energy: { watts: null },
  });
  const lines = [
    '{"v":[{"Name":"NVIDIA GeForce RTX 3060","DriverVersion":"31","Bytes":"12884901888"}],"k":"vram"}',
    '{"k":"power","v":"GUID : 381b (Utilisation normale)"}',
    '{"k":"cpu","v":{"value":[{"Name":"Intel i7","NumberOfCores":6,"MaxClockSpeed":2600}],"Count":1}}',
    '{"k":"os","v":{"Caption":"Microsoft Windows 11","Vers',
  ];
  const r = base();
  readWindows(lines.join("\r\n"), r);
  assert.deepEqual(
    [r.gpu[0].name, r.gpu[0].vramMb, r.cpu.cores, r.powerPlan, r.os],
    ["NVIDIA GeForce RTX 3060", 12288, 6, "Utilisation normale", "Windows_NT"],
  );
  // PowerShell muet : la mémoire connue sans lui suffit à conseiller un modèle adapté.
  const none = base();
  readWindows("", none);
  assert.equal(none.cpu.cores, null);
  assert.equal(tierOf(none), "small");
});
