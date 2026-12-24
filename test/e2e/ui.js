/**
 * Contrôle automatique de l'interface dans Chromium : quinze vues, trois langues, plusieurs largeurs.
 * Moteur réel, sources simulées. Usage : node test/e2e/ui.js [dossier de captures]
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { startDevServer } from "./dev-server.js";
import { FIELDS, FIELDS_LIGHT } from "./fields.js";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const out = process.argv[2] ? path.resolve(process.argv[2]) : null;
if (out) fs.mkdirSync(out, { recursive: true });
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
const checks = [];
const ok = (name, detail = "") => {
  checks.push({ name, detail });
  console.log(`OK  ${name}${detail ? ` : ${detail}` : ""}`);
};

/* ---------------------------------------------- Contraste (WCAG) ---------------------------------------------- */
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const executablePath = process.env.CHROMIUM ?? ["/opt/pw-browsers/chromium", "/usr/bin/google-chrome"].find((f) => fs.existsSync(f));
/**
 * Parties indépendantes, à lancer ensemble pour aller vite : UI_PART=fr|en|ar|tailles|usage|zero. Sans valeur : tout.
 */
const PART = process.env.UI_PART ?? (process.env.UI_QUICK ? "usage" : "");
const runs = (part) => !PART || PART === part;
const server = await startDevServer({ cycles: 10, coverWidth: 160 });
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) errors.push(`${m.text()} ${m.location().url}`);
  });
  const go = async (v) => {
    await page.goto(`${server.url}/#/${v}`);
    await page.waitForFunction(
      (x) => document.querySelector("#main")?.childElementCount && document.title && location.hash.startsWith(`#/${x}`),
      v.split("?")[0],
    );
    await page.waitForTimeout(260);
  };

  // 1. Toutes les vues, trois langues, deux tailles : aucune erreur, aucun débordement, aucun texte non traduit.
  for (const lang of ["fr", "en", "ar"].filter(runs)) {
    server.world.g.settings.update({ interfaceLanguage: lang });
    await go("genesis");
    await page.reload();
    await page.waitForTimeout(500);
    for (const v of VIEWS) {
      await go(v);
      const r = await page.evaluate(() => {
        const main = document.querySelector("#main");
        const raw = [...document.querySelectorAll("body *")]
          .filter(
            (e) =>
              !e.children.length &&
              /^(nav|state|reason|outcome|criterion|entity|relation|issue|study|mission|event|check|log|attempt|gate|zero|local|why|experiment|resources|review|diagram)\.[a-z-]+/.test(
                e.textContent,
              ),
          )
          .map((e) => e.textContent);
        const cut = [...main.querySelectorAll("button, h1, h2, h3, th, .label")]
          .filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== "visible")
          .map((e) => e.textContent.slice(0, 40));
        return {
          over: main.scrollWidth - main.clientWidth,
          raw,
          cut,
          dir: document.documentElement.dir,
          h1: document.querySelectorAll("h1").length,
          unnamed: [...document.querySelectorAll("button, a[href], input, select")].filter(
            (e) =>
              e.offsetParent &&
              !(e.textContent.trim() || e.getAttribute("aria-label") || e.labels?.length || e.title || e.querySelector('img[alt]:not([alt=""])')),
          ).length,
        };
      });
      assert.ok(r.over <= 1, `${v} (${lang}) déborde de ${r.over} px`);
      assert.deepEqual(r.raw, [], `${v} (${lang}) : clés brutes`);
      assert.deepEqual(r.cut, [], `${v} (${lang}) : textes rognés`);
      assert.equal(r.dir, lang === "ar" ? "rtl" : "ltr");
      assert.equal(r.unnamed, 0, `${v} (${lang}) : commandes sans nom`);
      if (out) await page.screenshot({ path: path.join(out, `${v}-${lang}.png`) });
    }
    assert.deepEqual(errors.splice(0), [], `console, ${lang}`);
  }
  if (["fr", "en", "ar"].some(runs)) ok(`quinze vues, ${PART || "trois langues"}`, "aucun débordement, aucune clé brute, toutes les commandes nommées");

  server.world.g.settings.update({ interfaceLanguage: "fr" });
  for (const [width, height] of runs("tailles")
    ? [
        [960, 620],
        [1920, 1080],
        [400, 800],
      ]
    : []) {
    await page.setViewportSize({ width, height });
    await go("genesis");
    await page.reload();
    await page.waitForTimeout(400);
    for (const v of VIEWS) {
      await go(v);
      const over = await page.evaluate(() => {
        const m = document.querySelector("#main");
        return m.scrollWidth - m.clientWidth;
      });
      assert.ok(over <= 1, `${v} à ${width} px déborde de ${over}`);
    }
    if (out) {
      await go("genesis");
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(out, `genesis-${width}.png`) });
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  if (runs("tailles")) ok("largeurs 400, 960 et 1920 px");

  if (runs("usage")) await usage();
  if (runs("zero")) await zeroPolicy();
  assert.deepEqual(errors, []);
  if (out) fs.writeFileSync(path.join(out, "interface.json"), JSON.stringify(checks, null, 2));

  async function usage() {
    // 2. Accueil : ni les noms, ni les textes, ni les organismes ne se recouvrent, jusqu'à la taille minimale de la fenêtre.
    for (const [width, height] of [
      [1440, 900],
      [960, 620],
      [1920, 1080],
      [1280, 720],
    ]) {
      await page.setViewportSize({ width, height });
      await go("genesis");
      await page.reload();
      await page.waitForTimeout(1300);
      const hits = await page.evaluate(async () => {
        const { app } = await import("/lib/app.js");
        const boxes = [...document.querySelectorAll(".genesis .label, .genesis .intro, .genesis .figs, .genesis .side")].map((e) => {
          const r = e.getBoundingClientRect();
          return { n: e.textContent.slice(0, 14), l: r.left, t: r.top, r: r.right, b: r.bottom };
        });
        const discs = [...app.stage.bodies.values()].map((b) => ({
          n: `disque ${b.id}`,
          l: b.x - b.r * 0.9,
          t: b.y - b.r * 0.9,
          r: b.x + b.r * 0.9,
          b: b.y + b.r * 0.9,
        }));
        const all = [...boxes, ...discs];
        const bad = [];
        all.forEach((p, i) =>
          all.slice(i + 1).forEach((q) => {
            if (p.l < q.r - 1 && p.r > q.l + 1 && p.t < q.b - 1 && p.b > q.t + 1) bad.push(`${p.n} / ${q.n}`);
          }),
        );
        return bad;
      });
      assert.deepEqual(hits, [], `accueil ${width} × ${height}`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    ok("accueil sans recouvrement", "quatre tailles de fenêtre");

    // 3. Contraste des encres sur les fonds réellement peints.
    let worst = [99, ""];
    for (const v of VIEWS) {
      await go(v);
      const c = await page.evaluate(() => {
        const s = getComputedStyle(document.body);
        return {
          field: document.body.dataset.field,
          ...Object.fromEntries(["--ink", "--soft", "--accent", "--on-accent", "--solid"].map((k) => [k, s.getPropertyValue(k).trim()])),
        };
      });
      const hex = (x) => (x.length === 4 ? `#${[...x.slice(1)].map((d) => d + d).join("")}` : x);
      for (const ink of ["--ink", "--soft"])
        for (const bg of [...FIELDS[c.field], c["--solid"]]) {
          const r = ratio(hex(c[ink]), bg);
          if (r < worst[0]) worst = [r, `${ink} sur ${c.field}`];
          assert.ok(r >= 4.5, `${ink} sur ${c.field} ${bg} : ${r.toFixed(2)}`);
        }
      const r = ratio(hex(c["--on-accent"]), hex(c["--accent"]));
      assert.ok(r >= 4.5, `bouton ${c.field} : ${r.toFixed(2)}`);
    }
    ok("contraste", `minimum ${worst[0].toFixed(2)}:1 (${worst[1]}), seuil 4,5:1`);

    // 4. Clavier : lien d'évitement, recherche, fiche, échappement, retour du focus.
    await go("radar");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.className), "skip");
    await page.keyboard.press("Control+k");
    const word = server.world.g.archive.articles({ limit: 1 }).articles[0].title.split(" ")[0];
    await page.keyboard.type(word.slice(0, 5), { delay: 5 });
    await page.waitForFunction((w) => document.querySelector("#search .item")?.textContent.includes(w), word);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => location.hash.startsWith("#/carrousel?id=") || !document.querySelector("#inspector").hidden);
    await go("radar");
    await page.focus(".radar .item");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#inspector:not([hidden]) .crit");
    await page.keyboard.press("Escape");
    assert.equal(
      await page.evaluate(() => document.querySelector("#inspector").hidden && document.activeElement.classList.contains("item")),
      true,
      "le focus revient à la ligne d'origine",
    );
    ok("clavier : évitement, recherche, fiche, échappement, retour du focus");

    // 5. Preuves : la citation surlignée est bien celle de l'affirmation.
    await go("evidence");
    const n = await page.locator(".proof .item").count();
    for (let i = 0; i < n; i++) {
      await page.click(`[data-key="claim-${i}"]`);
      const [claim, on] = await page.evaluate(
        (k) => [
          document.querySelector(`[data-key="claim-${k}"] [lang=en]`).textContent,
          [...document.querySelectorAll("mark.on")].map((m) => m.textContent).join(""),
        ],
        i,
      );
      const flat = (s) =>
        s
          .replace(/[A-Z]{4,}: |\s+/g, " ")
          .replace(/\s+/g, " ")
          .replace(/[. ]+$/, "")
          .trim();
      assert.equal(flat(on), flat(claim), `affirmation ${i}`);
    }
    ok("preuves", `${n} affirmations, chacune surligne sa phrase exacte`);

    await go("molecules");
    await page.selectOption('[data-key="vs"]', { index: 1 });
    await page.waitForFunction(() => [...document.querySelectorAll("#main h2")].some((e) => e.textContent === "Comparer"));
    assert.equal(await page.locator("#main table").first().locator("tbody tr").count(), 9);
    ok("comparaison de deux molécules");

    // 6. Un cycle réel anime l'accueil et met les chiffres à jour ; rien ne bouge sans événement.
    await go("genesis");
    await page.waitForTimeout(1800);
    const before = await page.textContent(".genesis .figs");
    await page.click('[data-key="run"]');
    await page.waitForFunction((x) => document.querySelector(".genesis .figs").textContent !== x, before, { timeout: 8000 });
    await page.waitForFunction(() => /article publié|New article/.test(document.querySelector("#notice").textContent));
    ok("cycle en direct", "chiffres et avis mis à jour par les événements du moteur");

    // 7. Texte hostile dans les données : affiché, jamais interprété.
    server.world.g.db.run(
      "UPDATE publications SET title = ? WHERE pmid = (SELECT pmid FROM publications LIMIT 1)",
      '<img src=x onerror="window.__x=1"><script>window.__x=1</script>',
    );
    server.world.g.db.run("UPDATE entities SET label = ? WHERE id = (SELECT id FROM entities WHERE type='drug' LIMIT 1)", '<img src=x onerror="window.__x=1">');
    for (const v of ["radar?days=365", "molecules", "memory", "universe"]) await go(v);
    assert.equal(await page.evaluate(() => window.__x), undefined);
    ok("texte hostile neutralisé");

    // Arabe : un identifiant se lit dans son ordre d'origine. On mesure la position des premiers et derniers caractères.
    server.world.g.settings.update({ interfaceLanguage: "ar" });
    await go("carrousel");
    await page.reload();
    await page.waitForSelector('a[href^="https://doi.org/"]');
    const inOrder = await page.evaluate(() =>
      [...document.querySelectorAll('a[href^="https://doi.org/"], a[href^="https://pubmed"]')].map((el) => {
        const node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode();
        const x = (i) => {
          const r = document.createRange();
          r.setStart(node, i);
          r.setEnd(node, i + 1);
          return r.getBoundingClientRect().left;
        };
        return x(0) < x(node.length - 1);
      }),
    );
    assert.ok(inOrder.length >= 2 && inOrder.every(Boolean), "identifiants inversés en arabe");
    server.world.g.settings.update({ interfaceLanguage: "fr" });
    await page.reload();
    ok("identifiants dans le bon ordre en arabe");

    // Repos : la relecture périodique de l'état ne doit pas réveiller la scène.
    await go("genesis");
    await page.reload();
    await page.waitForTimeout(1200);
    const drawn = await page.evaluate(async () => {
      const { app } = await import("/lib/app.js");
      app.stage.active = performance.now() - 60_000; // comme après une minute sans geste ni événement
      await new Promise((r) => setTimeout(r, 1500));
      let frames = 0;
      const draw = app.stage.draw.bind(app.stage);
      app.stage.draw = (dt) => {
        frames++;
        draw(dt);
      };
      await new Promise((r) => setTimeout(r, 1000));
      const idle = frames;
      await app.reload();
      await new Promise((r) => setTimeout(r, 2500));
      return [idle, frames];
    });
    assert.equal(drawn[0], 0, "aucune image dessinée au repos");
    assert.ok(drawn[1] < 40, `${drawn[1]} images après une relecture de l'état`);
    ok("scène endormie au repos", `0 image par seconde, ${drawn[1]} à la relecture de l'état`);

    // 8. Mouvement réduit : la scène ne tourne plus.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await go("genesis");
    await page.reload();
    await page.waitForTimeout(700);
    const a = await page.locator("#stage").screenshot();
    await page.waitForTimeout(500);
    const b = await page.locator("#stage").screenshot();
    assert.ok(a.equals(b), "la scène est immobile");
    ok("mouvement réduit respecté");
  }

  /** GENESIS ZERO : politique stricte, modèle local simulé, thème clair, file de relecture, tableau économique. */
  async function zeroPolicy() {
    const zero = await startDevServer({ cycles: 5, zero: true, coverWidth: 160 });
    const { g } = zero.world;
    const visit = async (v) => {
      await page.goto(`${zero.url}/#/${v}`);
      await page.waitForFunction((x) => document.querySelector("#main")?.childElementCount && location.hash.startsWith(`#/${x}`), v.split("?")[0]);
      await page.waitForTimeout(260);
    };
    let worst = [99, ""];
    for (const appearance of ["light", "dark"])
      for (const lang of appearance === "light" ? ["fr", "ar"] : ["en"]) {
        g.settings.update({ interfaceLanguage: lang, appearance });
        await visit("genesis");
        await page.reload();
        await page.waitForTimeout(500);
        for (const v of VIEWS) {
          await visit(v);
          const r = await page.evaluate(() => {
            const main = document.querySelector("#main");
            const s = getComputedStyle(document.body);
            return {
              over: main.scrollWidth - main.clientWidth,
              light: document.body.classList.contains("light"),
              field: document.body.dataset.field,
              text: main.textContent,
              css: Object.fromEntries(
                ["--ink", "--soft", "--accent", "--on-accent", "--solid", "--good", "--warn", "--bad"].map((k) => [k, s.getPropertyValue(k).trim()]),
              ),
            };
          });
          assert.ok(r.over <= 1, `${v} (${lang}, ${appearance}) déborde de ${r.over} px`);
          assert.equal(r.light, appearance === "light");
          assert.ok(!/undefined|NaN|\[object/.test(r.text), `${v} (${lang}) : valeur brute affichée`);
          const hex = (x) => (x.length === 4 ? `#${[...x.slice(1)].map((d) => d + d).join("")}` : x);
          const field = (appearance === "light" ? FIELDS_LIGHT : FIELDS)[r.field];
          for (const ink of ["--ink", "--soft"])
            for (const bg of [...field, r.css["--solid"]]) {
              const c = ratio(hex(r.css[ink]), bg);
              if (c < worst[0]) worst = [c, `${ink}, ${r.field}, ${appearance}`];
              assert.ok(c >= 4.5, `${ink} sur ${r.field} ${bg} (${appearance}) : ${c.toFixed(2)}`);
            }
          assert.ok(ratio(hex(r.css["--on-accent"]), hex(r.css["--accent"])) >= 4.5, `bouton ${r.field} (${appearance})`);
          if (out) await page.screenshot({ path: path.join(out, `zero-${v}-${appearance}-${lang}.png`) });
        }
        assert.deepEqual(errors.splice(0), [], `console, ${lang}, ${appearance}`);
      }
    ok("politique zéro : quinze vues, clair et sombre", `contraste minimum ${worst[0].toFixed(2)}:1 (${worst[1]})`);

    g.settings.update({ interfaceLanguage: "fr", appearance: "dark" });
    await visit("costs");
    await page.reload();
    await page.waitForFunction(() => /\$/.test(document.querySelector("#main").textContent));
    const costs = await page.textContent("#main");
    assert.match(costs, /0,00\s?\$/);
    assert.match(costs, /Aucune dépense d'API possible/);
    assert.match(costs, /confirmé : 0 appel payant sorti/);
    assert.ok(!/gagné|économisé/i.test(costs), "aucune économie présentée comme un gain");
    ok("tableau économique", "0 $ confirmé, énergie estimée annoncée comme telle");

    // Rien n'est publié tout seul ; la décision se prend dans le carrousel.
    assert.equal(g.archive.counts().articles, 0);
    await visit("carrousel");
    const waiting = g.archive.counts().review;
    await page.click('[data-key="publish"]');
    await page.waitForFunction((n) => document.querySelector("#main").textContent.includes(`À relire (${n})`), waiting - 1);
    assert.deepEqual([g.archive.counts().articles, g.archive.counts().review], [1, waiting - 1]);
    ok("relecture", "un article publié à la main, les autres attendent");

    await visit("settings");
    const settings = await page.textContent("#main");
    assert.ok(!/Clé Anthropic|Clé OpenAI/.test(settings), "aucune clé payante demandée en politique zéro");
    await page.waitForSelector('[data-key="install-gemma-4-e4b"].main');
    assert.match(settings, /licence Apache-2.0/);
    ok("réglages", "modèles avec taille, mémoire et licence, aucune clé payante demandée");
    assert.deepEqual(errors, []);
    await page.goto("about:blank"); // la page quitte le serveur avant qu'il ne s'arrête
    await zero.close();
    errors.splice(0);
  }
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
process.exit();
