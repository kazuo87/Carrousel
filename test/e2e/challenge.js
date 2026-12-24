/**
 * Défi « zéro coût » : l'exécutable distribué, un vrai modèle installé par l'application elle-même, de vraies sources,
 * la cadence réelle de six minutes, des pannes provoquées. Tout ce qui sort de la machine est observé de l'extérieur.
 *   node test/e2e/challenge.js <dossier> [--cycles 10] [--minutes 6] [--faults]
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import dns from "node:dns/promises";
import fs from "node:fs";
import path from "node:path";
import { launchApp } from "./launch.js";
import { seal } from "../arena/seal.mjs";

const arg = (name, fallback) => (process.argv.includes(name) ? Number(process.argv[process.argv.indexOf(name) + 1]) : fallback);
const out = path.resolve(process.argv[2] ?? "dist/defi");
const [cycles, minutes] = [arg("--cycles", 10), arg("--minutes", 6)];
const dataDir = path.join(out, "donnees");
fs.rmSync(dataDir, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const MODELS = ["gemma-4-e4b", "qwen3-embedding-0.6b"];
const env = { GENESIS_ENV_AUTO_RUN: "false" };
const report = {
  exe: process.env.GENESIS_EXE ?? "développement",
  platform: `${process.platform} ${process.arch}`,
  cycles,
  minutes,
  startedAt: new Date().toISOString(),
  faults: [],
  samples: [],
  remotes: {},
  dns: {},
};
const say = (name, data) => console.log(`DEFI ${name} ${JSON.stringify(data)}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let app;
const request = (method, p, body) => app.page.evaluate(([m, x, b]) => window.genesis.request(m, x, b), [method, p, body]).then((r) => r.body);
const get = (p) => request("GET", p);

/** Vue de Windows, pas de l'application : processus, mémoire et connexions établies vers l'extérieur. */
function outside() {
  if (process.platform !== "win32") return null;
  const name = path.basename(process.env.GENESIS_EXE, ".exe");
  try {
    const text = execFileSync(
      "powershell",
      [
        "-NoProfile",
        "-Command",
        `$p = @(Get-Process ${name},llama-server -ErrorAction SilentlyContinue); $ids = $p.Id; $c = @(Get-NetTCPConnection -ErrorAction SilentlyContinue | Where-Object { $ids -contains $_.OwningProcess -and $_.RemoteAddress -notmatch '^(127\\.|::1|0\\.0\\.0\\.0|::$)' } | ForEach-Object { "$($_.RemoteAddress):$($_.RemotePort)" }); [pscustomobject]@{ memoryMb = [math]::Round(($p | Measure-Object WorkingSet64 -Sum).Sum/1MB); cpuS = [math]::Round(($p | Measure-Object CPU -Sum).Sum, 1); processes = $p.Count; llama = @($p | Where-Object Name -eq 'llama-server').Count; remotes = $c; dns = @(Get-DnsClientCache -ErrorAction SilentlyContinue | Where-Object { $_.Data -match '^[0-9a-f.:]+$' } | ForEach-Object { "$($_.Data) $($_.Entry)" }) } | ConvertTo-Json -Compress`,
      ],
      { encoding: "utf8" },
    );
    const d = JSON.parse(text);
    for (const r of [d.remotes].flat().filter(Boolean)) report.remotes[r] = (report.remotes[r] ?? 0) + 1;
    for (const x of [d.dns].flat().filter(Boolean)) report.dns[x.split(" ")[0]] = x.split(" ")[1];
    return { ...d, remotes: undefined, dns: undefined };
  } catch (err) {
    return { error: err.message.slice(0, 120) };
  }
}

async function install(id) {
  const t = Date.now();
  const r = await request("POST", `/api/local/${id}/install`);
  assert.ok(r.ok, JSON.stringify(r));
  for (;;) {
    await sleep(2000);
    const l = await get("/api/local");
    const m = l.models.find((x) => x.id === id);
    if (m.installed) return say("installation", { id, secondes: Math.round((Date.now() - t) / 1000), sha256: m.sha256 });
    if (!m.job && l.last && !l.last.ok) throw new Error(`installation : ${JSON.stringify(l.last)}`);
    if (Date.now() - t > 15 * 60_000) throw new Error("installation trop longue");
  }
}

try {
  app = await launchApp({ dataDir, env, cleanPath: process.argv.includes("--clean-path") });
  await app.page.waitForSelector(".genesis h1", { timeout: 30_000 });
  await request("POST", "/api/resources/scan");
  for (const id of MODELS) await install(id);
  let beforeRun = await get("/api/economy");
  for (let i = 0; i < 40 && !beforeRun.resources; i++) {
    await sleep(2000);
    beforeRun = await get("/api/economy");
  }
  report.resources = beforeRun.resources;
  say("ordinateur", beforeRun.resources);
  assert.ok(beforeRun.resources?.tier, "inventaire de l'ordinateur absent");
  const begin = Date.now();
  const total = cycles * minutes * 60_000;
  let ran = 0;
  const fault = (at, name, fn) => ({ at, name, fn, done: false });
  // Pannes provoquées au milieu du parcours : le moteur doit reprendre seul.
  const faults = process.argv.includes("--faults")
    ? [
        fault(0.3, "moteur d'IA tué pendant la rédaction", () => execFileSync("taskkill", ["/F", "/IM", "llama-server.exe"], { stdio: "ignore" })),
        fault(0.55, "application tuée, puis relancée", async () => {
          app.child.kill("SIGKILL");
          await sleep(2500);
          app = await launchApp({ dataDir, env, cleanPath: process.argv.includes("--clean-path") });
          await app.page.waitForSelector(".genesis h1", { timeout: 30_000 });
        }),
      ]
    : [];
  let last = 0;
  while (Date.now() - begin < total + 60_000) {
    if (ran < cycles && Date.now() - begin >= ran * minutes * 60_000) {
      await request("POST", "/api/run");
      ran++;
    }
    for (const f of faults.filter((x) => !x.done && Date.now() - begin > x.at * total)) {
      // La panne du moteur n'a de sens que s'il travaille.
      if (f.name.startsWith("moteur") && !(await get("/api/genesis/state")).local.running) continue;
      f.done = true;
      let error = null;
      try {
        await f.fn();
      } catch (err) {
        error = err.message.slice(0, 200);
      }
      report.faults.push({ name: f.name, minute: Math.round((Date.now() - begin) / 6000) / 10, error });
      say("panne", report.faults.at(-1));
    }
    if (Date.now() - last > 60_000) {
      last = Date.now();
      const s = await get("/api/genesis/state");
      const o = outside();
      report.samples.push({
        minute: Math.round((Date.now() - begin) / 60_000),
        ...o,
        review: s.counts.review,
        publications: s.counts.publications,
        missions: s.missions,
      });
    }
    await sleep(4000);
  }
  // Laisser finir la rédaction en cours, sans nouveau cycle.
  for (let i = 0; i < 90; i++) {
    const m = await get("/api/genesis/state");
    if (!["QUEUED", "RUNNING", "VALIDATING"].some((k) => m.missions[k])) break;
    await sleep(4000);
  }
  const [economy, state, health] = [await get("/api/economy?days=30"), await get("/api/genesis/state"), await get("/api/health")];
  const { articles } = await get("/api/articles?status=all&limit=100");
  const decisions = (await get("/api/decisions?kind=sentence&limit=200")).decisions;
  const byPmid = new Set(articles.map((a) => a.source.pmid));
  const count = (list, k) => Object.fromEntries(Object.entries(Object.groupBy(list, (x) => String(x[k]))).map(([a, b]) => [a, b.length]));
  const mem = report.samples.map((x) => x.memoryMb).filter(Boolean);
  Object.assign(report, {
    finishedAt: new Date().toISOString(),
    ran,
    articles: articles.length,
    modes: count(articles, "mode"),
    gates: count(articles, "gate"),
    images: count(
      articles.map((a) => ({ n: a.image?.nature })),
      "n",
    ),
    why: articles.filter((a) => a.mode === "sheet").map((a) => a.evidence?.why),
    duplicates: articles.length - byPmid.size,
    published: state.counts.articles,
    sentences: count(decisions, "outcome"),
    economy: {
      total: economy.total,
      governor: economy.governor,
      funnel: economy.funnel,
      localHours: economy.localHours,
      byModel: economy.byModel,
      byTask: economy.byTask.slice(0, 12),
    },
    integrity: health.database.integrity,
    memoryMb: { max: Math.max(0, ...mem), median: mem.sort((a, b) => a - b)[Math.floor(mem.length / 2)] ?? null },
  });
  for (const a of articles)
    say("article", {
      pmid: a.source.pmid,
      sujet: a.topic.id,
      etude: a.study.type,
      mode: a.mode,
      sas: a.gate,
      image: a.image?.nature,
      sujetImage: a.image?.subject?.name,
      titre: a.content.fr.title,
      pourquoi: a.evidence?.why,
      refus: a.evidence?.blockedBy,
    });
  seal(
    "articles",
    await Promise.all(
      articles.slice(0, 40).map(async (x) => {
        const a = await get(`/api/articles/${x.id}`);
        return {
          pmid: a.source.pmid,
          title: a.source.title,
          mode: a.mode,
          gate: a.gate,
          weak: a.weak,
          content: a.content,
          claims: a.claims,
          evidence: a.evidence,
        };
      }),
    ),
  );
  if (articles.length) {
    await app.page.evaluate(() => {
      location.hash = "#/carrousel?status=review";
    });
    await sleep(1500);
    for (const lang of ["fr", "ar"]) {
      await request("PATCH", "/api/settings", { interfaceLanguage: lang });
      await app.page.reload();
      await sleep(1500);
      await app.page.screenshot({ path: path.join(out, `carrousel-${lang}.png`) });
    }
  }
  // Chaque adresse vue par Windows doit appartenir à une destination comptée par le gouverneur.
  const known = new Map();
  for (const { host, purpose } of economy.governor.egress.filter((x) => x.purpose !== "local"))
    for (const ip of [...(await dns.resolve4(host).catch(() => [])), ...(await dns.resolve6(host).catch(() => []))]) known.set(ip, `${host} (${purpose})`);
  report.remoteNames = Object.fromEntries(
    Object.entries(report.remotes).map(([r, n]) => [r, [known.get(r.replace(/:\d+$/, "")) ?? report.dns[r.replace(/:\d+$/, "")] ?? "nom non retrouvé", n]]),
  );
  assert.ok(!/anthropic|openai|azure|bedrock|mistral|cohere/i.test(JSON.stringify(report.remoteNames)), "service payant joint");
  assert.equal(economy.governor.paidCalls, 0);
  assert.equal(economy.total.apiUsd, 0);
  assert.equal(economy.total.apiUnknown, 0);
  assert.equal(report.duplicates, 0, "doublon");
  assert.equal(report.published, 0, "publication sans accord");
  assert.equal(report.integrity, "ok");
  assert.ok(
    economy.governor.egress.every((x) => ["source", "install", "local"].includes(x.purpose)),
    "destination inattendue",
  );
  assert.ok((report.modes.local ?? 0) >= 1, "aucun article du modèle local");
  assert.deepEqual(app.errors, []);
  report.ok = true;
  await app.close();
} catch (err) {
  report.ok = false;
  report.error = err.stack;
  console.error(err);
  process.exitCode = 1;
  await app?.close?.().catch(() => {});
}
// Registre complet, relu dans la base de l'application arrêtée.
try {
  const { Database } = await import("../../src/db/database.js");
  const { Settings } = await import("../../src/genesis/settings.js");
  const { EventBus } = await import("../../src/genesis/bus.js");
  const { CostGovernor } = await import("../../src/genesis/governor.js");
  const { Ledger, toCsv } = await import("../../src/genesis/ledger.js");
  const file = fs.readdirSync(dataDir, { recursive: true }).find((f) => String(f).endsWith("genesis.db"));
  const db = await Database.open(path.join(dataDir, String(file)));
  const settings = new Settings(db);
  const ledger = new Ledger({ db, settings, governor: new CostGovernor({ db, settings, bus: new EventBus(db) }) }).export();
  fs.writeFileSync(path.join(out, "ZERO_COST_LEDGER.json"), JSON.stringify(ledger, null, 1));
  fs.writeFileSync(path.join(out, "ZERO_COST_LEDGER.csv"), toCsv(ledger.operations));
  seal("registre", ledger);
  db.close();
} catch (err) {
  console.error("registre :", err.message);
}
fs.writeFileSync(path.join(out, "rapport.json"), JSON.stringify(report, null, 2));
say("bilan", { ...report, dns: undefined, samples: report.samples.length });
process.exit();
