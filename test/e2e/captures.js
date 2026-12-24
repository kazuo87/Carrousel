/**
 * Captures de docs/captures : moteur réel, politique stricte, modèle local et sources simulés.
 * Usage : node test/e2e/captures.js dossier
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { startDevServer } from "./dev-server.js";

const { chromium } = createRequire(import.meta.url)("playwright");
const out = path.resolve(process.argv[2] ?? "captures");
fs.mkdirSync(out, { recursive: true });
const VIEWS = "genesis universe carrousel radar evidence clinical molecules missions agents memory council costs health settings visual".split(" ");
const EVERYWHERE = ["genesis", "carrousel", "radar", "evidence"];

const s = await startDevServer({ cycles: 4, zero: true, coverWidth: 640 });
const { g } = s.world;
const first = g.archive.articles({ status: "review", limit: 1 }).articles[0];
if (first) g.archive.decide(first.id, "publish");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const shot = async (view, lang, appearance, name) => {
  await page.goto(`${s.url}/#/${view}`);
  await page.waitForFunction(() => document.querySelector("#main")?.childElementCount);
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(out, `${name}.jpg`), type: "jpeg", quality: 80 });
};
for (const [lang, appearance] of [
  ["fr", "dark"],
  ["en", "dark"],
  ["ar", "dark"],
  ["fr", "light"],
]) {
  g.settings.update({ interfaceLanguage: lang, appearance });
  await page.goto(`${s.url}/#/genesis`);
  await page.reload();
  await page.waitForTimeout(600);
  for (const v of lang === "fr" && appearance === "dark" ? VIEWS : EVERYWHERE)
    await shot(v, lang, appearance, `${v}-${lang}${appearance === "light" ? "-clair" : ""}`);
}
await browser.close();
await s.close();
process.exit(0);
