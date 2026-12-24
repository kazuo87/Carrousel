/**
 * Recette du produit distribué : l'exécutable est lancé tel quel et piloté comme par une personne.
 * Usage : node test/e2e/genesis.js <dossier> [--clean-path] [--live]
 *   --live : vraies sources scientifiques, quelques requêtes seulement, sans clé ni adresse personnelle.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { launchApp } from "./launch.js";
import { startMockSources } from "./mock-sources.js";

const out = path.resolve(process.argv[2] ?? "dist/recette");
const live = process.argv.includes("--live");
const cleanPath = process.argv.includes("--clean-path");
const dataDir = path.join(out, "données é عربي");
fs.rmSync(dataDir, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const VIEWS = [
  "genesis",
  "council",
  "radar",
  "carrousel",
  "molecules",
  "clinical",
  "evidence",
  "visual",
  "universe",
  "agents",
  "missions",
  "memory",
  "costs",
  "health",
  "settings",
];
const FAKE_KEY = `sk-ant-api03-${"EssaiCleInvalide".repeat(4)}`;
const mock = live ? null : await startMockSources();
const env = { ...(mock?.env ?? {}), GENESIS_ENV_INTERVAL_MINUTES: live ? "0.4" : "0.05" };
const report = { exe: process.env.GENESIS_EXE ?? "développement", live, cleanPath, startedAt: new Date().toISOString(), steps: [], measures: {} };
const step = (name, detail) => {
  report.steps.push({ name, detail });
  console.log(`OK  ${name}${detail ? ` : ${detail}` : ""}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const api = (app, p) => app.page.evaluate((x) => fetch(x).then((r) => r.json()), p);
const go = async (app, v) => {
  await app.page.evaluate((x) => {
    location.hash = `#/${x}`;
  }, v);
  await app.page.waitForFunction((x) => location.hash.startsWith(`#/${x}`) && document.querySelector("#main").childElementCount > 0, v.split("?")[0]);
  await sleep(700);
};

/** Mémoire et temps processeur de tous les processus de l'application. */
function usage(pid) {
  if (process.platform === "win32") {
    const name = path.basename(process.env.GENESIS_EXE ?? "electron.exe", ".exe");
    const text = execFileSync(
      "powershell",
      [
        "-NoProfile",
        "-Command",
        `$p = Get-Process ${name}; "$(($p | Measure-Object WorkingSet64 -Sum).Sum) $(($p | Measure-Object CPU -Sum).Sum) $($p.Count)"`,
      ],
      { encoding: "utf8" },
    )
      .trim()
      .replace(/,/g, ".")
      .split(" ");
    return { memoryMb: Math.round(Number(text[0]) / 1048576), cpuS: Number(text[1]), processes: Number(text[2]) };
  }
  const rows = execFileSync("ps", ["-eo", "pid,ppid,rss,cputimes"], { encoding: "utf8" })
    .trim()
    .split("\n")
    .slice(1)
    .map((l) => l.trim().split(/\s+/).map(Number));
  const ids = new Set([pid]);
  for (let i = 0; i < 6; i++) for (const [p, pp] of rows) if (ids.has(pp)) ids.add(p);
  const own = rows.filter(([p]) => ids.has(p));
  return { memoryMb: Math.round(own.reduce((n, r) => n + r[2], 0) / 1024), cpuS: own.reduce((n, r) => n + r[3], 0), processes: own.length };
}

let app;
try {
  const t0 = Date.now();
  app = await launchApp({ dataDir, env, cleanPath });
  await app.page.waitForSelector(".genesis h1", { timeout: 25_000 });
  report.measures.startupMs = Date.now() - t0;
  step("démarrage", `accueil affiché en ${report.measures.startupMs} ms`);

  // Articles réels du moteur, avec leur parcours complet.
  const wanted = live ? 3 : 4;
  const limit = Date.now() + (live ? 240_000 : 120_000);
  let state;
  do {
    await sleep(1000);
    state = await api(app, "/api/genesis/state");
    // Les huit civilisations travaillent à des priorités différentes : on leur laisse le temps d'intervenir toutes.
  } while ((state.counts.review < wanted || state.civilizations.some((c) => c.founding && !c.stats.completed)) && Date.now() < limit);
  assert.ok(state.counts.review >= 1, `aucun article : ${JSON.stringify(state.missions)}`);
  // Réglages d'origine : politique stricte, aucun modèle installé, rien de publié sans accord.
  assert.equal(state.policy, "ZERO_API_STRICT");
  assert.equal(state.counts.articles, 0, "aucune publication automatique");
  for (const id of ["council", "discovery", "molecularis", "clinica", "veritas", "scriptoria", "visualis", "mnemosyne"])
    assert.ok(state.civilizations.find((c) => c.id === id).stats.completed > 0, `${id} n'a rien accompli`);
  report.articles = (await api(app, "/api/articles?limit=20&status=all")).articles.map((a) => ({
    mode: a.mode,
    gate: a.gate,
    image: a.image?.nature,
    id: a.id,
    title: a.source.title,
    journal: a.source.journal,
    topic: a.topic.id,
    study: a.study.type,
    verdict: a.verdict,
  }));
  step(
    live ? "recherche PubMed réelle" : "cycle complet",
    `${state.counts.review} article(s) à relire, ${state.counts.publications} publications lues, ${state.counts.relations} relations, huit civilisations actives`,
  );
  let machine = null;
  for (let i = 0; i < 100 && !machine; i++) {
    machine = (await api(app, "/api/economy")).resources;
    if (!machine) await sleep(1000);
  }
  assert.ok(machine?.ram.totalMb > 0 && machine.tier, "inventaire de l'ordinateur absent");
  report.machine = machine;
  step(
    "inventaire de l'ordinateur",
    `${machine.os}, ${machine.cpu.cores ?? "?"} cœurs, ${machine.ram.totalMb} Mo, complet : ${machine.complete ?? "—"}, inconnus : ${machine.unknown}`,
  );
  const health = await api(app, "/api/health");
  report.sources = health.sources.map(({ label, ok, failed, avgMs, lastError }) => ({ label, ok, failed, avgMs, lastError }));
  assert.equal(health.database.integrity, "ok");
  for (const x of report.articles) console.log(`    ${x.topic} | ${x.study} | ${x.verdict} | PMID ${x.id.slice(5)} | ${x.title} (${x.journal})`);
  for (const x of report.sources)
    console.log(`    ${x.label} : ${x.ok} réponse(s), ${x.failed} échec(s), ${x.avgMs ?? "—"} ms${x.lastError ? `, ${x.lastError}` : ""}`);
  const radar = (await api(app, "/api/radar?days=365&limit=400")).publications;
  const outcomes = Object.entries(Object.groupBy(radar, (x) => x.outcome)).map(([k, v]) => `${k} ${v.length}`);
  const atlas = await api(app, "/api/atlas/entities?limit=200");
  console.log(
    `    décisions : ${outcomes.join(", ")} ; atlas : ${atlas.entities
      .filter((x) => x.type !== "publication" && x.type !== "researcher")
      .map((x) => `${x.label} (${x.type}, ${x.status})`)
      .join(", ")}`,
  );

  // Quinze vues, trois langues.
  await go(app, "settings");
  await app.page.evaluate(() => window.genesis.request("PATCH", "/api/settings", { autoRun: false }));
  for (const lang of ["fr", "en", "ar"]) {
    await go(app, "settings");
    await app.page.click(`.tabs button:nth-child(${["fr", "en", "ar"].indexOf(lang) + 1})`);
    await app.page.waitForFunction((l) => document.documentElement.lang === l, lang);
    for (const v of VIEWS) {
      await go(app, v);
      const r = await app.page.evaluate(() => ({
        over: document.querySelector("#main").scrollWidth - document.querySelector("#main").clientWidth,
        h1: document.querySelector("h1")?.textContent,
        dir: document.documentElement.dir,
      }));
      assert.ok(r.h1 && r.over <= 1, `${v} (${lang}) : titre « ${r.h1} », débordement ${r.over}`);
      assert.equal(r.dir, lang === "ar" ? "rtl" : "ltr");
      if (lang === "fr" || ["genesis", "carrousel", "radar", "evidence"].includes(v)) await app.page.screenshot({ path: path.join(out, `${v}-${lang}.png`) });
    }
  }
  assert.equal((await api(app, "/api/settings")).settings.interfaceLanguage, "ar");
  step("quinze vues en français, anglais et arabe", "sans débordement, langue enregistrée");

  // Isolation et coffre.
  const isolation = await app.page.evaluate(async () => ({
    node: [typeof require, typeof process, typeof module].join(),
    bridge: Object.keys(window.genesis).sort().join(),
    traversal: (await fetch("/images/..%2f..%2fvault.json").catch(() => ({ status: 0 }))).status,
    unknown: (await window.genesis.request("POST", "/api/secret")).status,
    outside: await fetch("https://example.com/").then(
      () => "joint",
      () => "coupé",
    ),
    inline: await new Promise((r) => {
      const s = document.createElement("script");
      s.textContent = "window.__inline = 1";
      document.head.append(s);
      setTimeout(() => r(window.__inline ?? "bloqué"), 50);
    }),
  }));
  assert.equal(isolation.node, "undefined,undefined,undefined");
  assert.ok([400, 404].includes(isolation.traversal));
  assert.equal(isolation.unknown, 404);
  assert.equal(isolation.outside, "coupé");
  assert.equal(isolation.inline, "bloqué");
  step("isolation", "ni Node, ni réseau, ni script injecté depuis l'interface");
  app.errors.splice(0); // les refus ci-dessus sont signalés par la console, c'est attendu

  // GENESIS ZERO sur l'exécutable distribué : 0 $ confirmé, sorties réseau comptées, moteur d'IA présent, décision humaine.
  const economy = await api(app, "/api/economy");
  assert.equal(economy.total.apiUsd, 0);
  assert.equal(economy.governor.paidCalls, 0);
  assert.ok(
    economy.governor.egress.every((x) => ["source", "local"].includes(x.purpose)),
    "sortie inattendue",
  );
  const local = await api(app, "/api/local");
  if (process.env.GENESIS_EXE) assert.equal(local.runtime.present, true, "moteur d'IA local livré avec l'application");
  report.economy = { total: economy.total, governor: economy.governor, funnel: economy.funnel, resources: economy.resources, runtime: local.runtime };
  await go(app, "carrousel?status=review");
  await app.page.click('[data-key="publish"]');
  await sleep(900);
  assert.equal((await api(app, "/api/genesis/state")).counts.articles, 1, "article publié à la main");
  step(
    "politique zéro dépense",
    `0 $ confirmé, ${economy.governor.egress.length} destinations, moteur local ${local.runtime.present ? "présent" : "absent"}, un article publié à la main`,
  );

  const bad = await app.page.evaluate(() => window.genesis.desktop.setSecret("anthropic", "pas une clé"));
  assert.equal(bad.ok, false);
  const put = await app.page.evaluate((k) => window.genesis.desktop.setSecret("anthropic", k), FAKE_KEY);
  report.vault = put;
  if (put.ok) {
    assert.equal(JSON.stringify(await app.page.evaluate(() => window.genesis.desktop.status())).includes("EssaiCle"), false);
    // En politique stricte, la clé reste au coffre : le moteur ne la reçoit pas et aucun hôte payant n'est contacté.
    await app.page.evaluate(() => window.genesis.request("POST", "/api/run"));
    await sleep(3000);
    assert.equal((await api(app, "/api/health")).ai.status, "zero-policy");
    assert.equal(
      (await api(app, "/api/economy")).governor.egress.some((x) => x.purpose === "paid"),
      false,
    );
    step("clé payante en politique stricte", "gardée au coffre, aucun appel sortant");
    // L'utilisateur quitte la politique stricte. Une clé bien formée mais invalide : Anthropic la refuse, rien n'est dépensé.
    await app.page.evaluate(() => window.genesis.request("PATCH", "/api/settings", { costPolicy: "CAPPED_CLOUD" }));
    await sleep(500);
    await app.page.evaluate(() => window.genesis.request("POST", "/api/run"));
    let ai;
    const end = Date.now() + 40_000;
    do {
      await sleep(1000);
      ai = (await api(app, "/api/health")).ai.status;
    } while (ai === "ready" && Date.now() < end);
    const spent = (await api(app, "/api/treasury")).spent.today;
    report.invalidKey = { status: ai, spent };
    if (ai === "rejected") {
      assert.equal(spent, 0);
      step("clé invalide", "refusée par Anthropic, 0 $ dépensé, missions en pause");
    } else step("clé invalide", `service Anthropic non joint (${ai}), dépense comptée ${spent} $`);
    await go(app, "health");
    await app.page.screenshot({ path: path.join(out, "cle-refusee.png") });
    assert.ok((await app.page.evaluate(() => window.genesis.desktop.setSecret("anthropic", ""))).ok);
    await app.page.evaluate(() => window.genesis.request("PATCH", "/api/settings", { costPolicy: "ZERO_API_STRICT" }));
  } else step("coffre", `chiffrement du système indisponible sur cette machine : la clé n'est pas enregistrée (${put.error})`);

  // Fluidité et consommation.
  await go(app, "genesis");
  report.measures.fps = await app.page.evaluate(async () => {
    const { app: a } = await import("/lib/app.js");
    for (let i = 0; i < 40; i++) a.stage.flight("discovery", "veritas");
    let n = 0;
    const t = performance.now();
    while (performance.now() - t < 1500) {
      await new Promise(requestAnimationFrame);
      n++;
    }
    return Math.round(n / 1.5);
  });
  await sleep(24_000); // la scène s'endort après vingt secondes sans geste ni événement
  const a = usage(app.child.pid);
  const t = Date.now();
  await sleep(8000);
  const b = usage(app.child.pid);
  Object.assign(report.measures, {
    memoryMb: b.memoryMb,
    processes: b.processes,
    idleCpuPercentOfOneCore: Math.round(((b.cpuS - a.cpuS) / ((Date.now() - t) / 1000)) * 1000) / 10,
  });
  step(
    "mesures",
    `${report.measures.fps} images/s en animation, ${b.memoryMb} Mo pour ${b.processes} processus, ${report.measures.idleCpuPercentOfOneCore} % d'un cœur au repos`,
  );
  assert.deepEqual(app.errors, [], "console de l'interface");

  // Arrêt propre, relance sans perte.
  const before = (await api(app, "/api/articles?limit=100&status=all")).articles.map((x) => x.id);
  const closed = await app.close();
  assert.ok(closed.clean, "arrêt propre");
  app = await launchApp({ dataDir, env, cleanPath });
  await app.page.waitForSelector(".genesis h1", { timeout: 25_000 });
  const after = (await api(app, "/api/articles?limit=100&status=all")).articles.map((x) => x.id);
  assert.ok(before.every((x) => after.includes(x)) && new Set(after).size === after.length);
  assert.equal(await app.page.evaluate(() => document.documentElement.lang), "ar", "langue conservée");
  step("arrêt et relance", `${after.length} article(s) retrouvés, aucun doublon, langue conservée`);

  // Arrêt brutal : le moteur retrouve une base saine.
  app.child.kill("SIGKILL");
  await sleep(1500);
  app = await launchApp({ dataDir, env, cleanPath });
  await app.page.waitForSelector(".genesis h1", { timeout: 25_000 });
  const again = await api(app, "/api/health");
  assert.equal(again.database.integrity, "ok");
  step("arrêt brutal", `base intègre, ${again.engine.recovered.missions} mission(s) reprise(s)`);
  await app.close();

  // Aucun secret dans ce qui est écrit sur le disque.
  const leaks = [];
  const walk = (d) =>
    fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
      const f = path.join(d, e.name);
      if (e.isDirectory()) return walk(f);
      try {
        if (fs.readFileSync(f).includes("EssaiCleInvalide")) leaks.push(path.relative(dataDir, f));
      } catch {
        /* fichier verrouillé */
      }
    });
  walk(dataDir);
  assert.deepEqual(leaks, []);
  step("aucune clé en clair sur le disque");
  report.ok = true;
} catch (err) {
  report.ok = false;
  report.error = err.stack;
  console.error(err);
  console.error(app?.output?.().slice(-2500));
  await app?.page?.screenshot({ path: path.join(out, "echec.png") }).catch(() => {});
  process.exitCode = 1;
} finally {
  await mock?.close();
  fs.writeFileSync(path.join(out, "rapport.json"), JSON.stringify(report, null, 2));
}
process.exit();
