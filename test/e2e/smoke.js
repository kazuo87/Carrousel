/**
 * Recette de base de l'application de bureau : démarrage, moteur, sources simulées, trois langues, isolation,
 * arrêt, redémarrage sans perte. Usage : node test/e2e/smoke.js <dossier de sortie> [--clean-path]
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { launchApp } from "./launch.js";
import { startMockSources } from "./mock-sources.js";

const out = path.resolve(process.argv[2] ?? "dist/smoke");
const cleanPath = process.argv.includes("--clean-path");
const dataDir = path.join(out, "données é عربي"); // espaces, accents et arabe dans le chemin
fs.rmSync(dataDir, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const mock = await startMockSources();
const env = { ...mock.env, GENESIS_ENV_INTERVAL_MINUTES: "0.05", GENESIS_ENV_AUTO_PUBLISH: "true", GENESIS_UI: "classic" };
const report = { exe: process.env.GENESIS_EXE ?? "développement", cleanPath, steps: [] };
const step = (name, detail) => {
  report.steps.push({ name, detail });
  console.log(`OK  ${name}${detail ? ` : ${detail}` : ""}`);
};

try {
  let t = Date.now();
  let app = await launchApp({ dataDir, env, cleanPath });
  await app.page.waitForSelector(".slide", { timeout: 60_000 });
  step("premier article affiché", `${Date.now() - t} ms après le lancement`);
  await app.page.waitForFunction(() => document.querySelectorAll(".slide").length >= 3, null, { timeout: 90_000 });
  for (const [lang, dir] of [
    ["fr", "ltr"],
    ["en", "ltr"],
    ["ar", "rtl"],
  ]) {
    await app.page.click(`#lang-switch button[data-lang="${lang}"]`);
    assert.equal(await app.page.evaluate(() => document.documentElement.dir), dir);
    await app.page.screenshot({ path: path.join(out, `classique-${lang}.png`) });
  }
  step("trois langues, arabe de droite à gauche");
  const status = await app.page.evaluate(() => window.genesis.desktop.status());
  assert.equal(status.engine, "running");
  report.desktop = status;
  step("moteur", `Electron ${status.electron}, Node ${status.node}, ${status.platform}, empaqueté : ${status.packaged}`);
  const isolation = await app.page.evaluate(() => ({ require: typeof require, process: typeof process, module: typeof module }));
  assert.deepEqual(isolation, { require: "undefined", process: "undefined", module: "undefined" });
  assert.deepEqual(app.errors, []);
  step("interface isolée, console sans erreur");
  const before = await app.page.evaluate(() => fetch("/api/articles?limit=50").then((r) => r.json()));
  const closed = await app.close();
  assert.ok(closed.clean, "arrêt propre");
  step("arrêt", `code ${closed.code}`);
  assert.deepEqual(fs.readdirSync(dataDir).includes("journal.log"), true);

  app = await launchApp({ dataDir, env, cleanPath });
  await app.page.waitForSelector(".slide", { timeout: 60_000 });
  const after = await app.page.evaluate(() => fetch("/api/articles?limit=50").then((r) => r.json()));
  const ids = after.articles.map((a) => a.id);
  assert.ok(
    before.articles.every((a) => ids.includes(a.id)),
    "articles conservés",
  );
  assert.equal(new Set(ids).size, ids.length, "aucun doublon");
  step("redémarrage", `${after.total} article(s) conservé(s), aucun doublon`);
  await app.close();
  report.ok = true;
} catch (err) {
  report.ok = false;
  report.error = err.stack;
  console.error(err);
  process.exitCode = 1;
} finally {
  await mock.close();
  fs.writeFileSync(path.join(out, "rapport.json"), JSON.stringify(report, null, 2));
}
process.exit();
