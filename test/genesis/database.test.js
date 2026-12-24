import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { Database } from "../../src/db/database.js";
import { MIGRATIONS } from "../../src/db/migrations.js";
import { importLegacy, readLegacy } from "../../src/db/import-legacy.js";
import { tmpDir } from "../helpers.js";
import { closeAll, openWorld } from "./world.js";

after(closeAll);

const legacyArticle = (n, extra = {}) => ({
  id: `pmid-${n}`,
  createdAt: `2026-10-0${1 + (n % 3)}T23:30:00.000Z`,
  language: "fr",
  topic: { id: "peptides", label: "Peptides" },
  title: `Titre ${n}`,
  summary: "Résumé n° " + n,
  sections: [{ heading: "A", content: "Contenu" }],
  keyPoints: ["Un"],
  tags: [],
  image: { file: `pmid-${n}.svg`, url: `/images/pmid-${n}.svg`, alt: "", provider: "svg" },
  generator: "extractive",
  source: { pmid: String(n), doi: `10.1/${n}`, title: `Source title ${n}` },
  ...extra,
});

async function legacyFolder(articles = [legacyArticle(1), legacyArticle(2), legacyArticle(3)]) {
  const t = await tmpDir("genesis-import-");
  fs.mkdirSync(t.images, { recursive: true });
  for (const a of articles) fs.writeFileSync(path.join(t.images, a.image.file), `<svg id="${a.id}"/>`);
  fs.writeFileSync(path.join(t.dir, "articles.json"), JSON.stringify(articles));
  fs.writeFileSync(
    path.join(t.dir, "seen.json"),
    JSON.stringify({ pmids: ["1", "2", "3", "77"], dois: ["10.1/1", "10.9/ABC"], titles: ["source title 1"], rejected: { peptides: ["500", "501"] } }),
  );
  fs.writeFileSync(path.join(t.dir, "state.json"), JSON.stringify({ topicCursor: 4 }));
  return t;
}
const hash = (dir) =>
  ["articles.json", "seen.json", "state.json", "images/pmid-1.svg"]
    .map((f) =>
      createHash("sha256")
        .update(fs.readFileSync(path.join(dir, f)))
        .digest("hex"),
    )
    .join();

test("migrations : copie de sauvegarde avant changement, retour arrière intact si une étape échoue", async () => {
  const t = await tmpDir();
  const file = path.join(t.dir, "g.db");
  const db = await Database.open(file);
  db.run("INSERT INTO kv (key, value) VALUES ('a', '1')");
  const next = { version: MIGRATIONS.at(-1).version + 1, name: "essai", up: "CREATE TABLE essai (x); INSERT INTO inexistante VALUES (1);" };
  await assert.rejects(db.migrate([...MIGRATIONS, next]));
  assert.equal(db.version, MIGRATIONS.at(-1).version);
  assert.equal(db.get("SELECT count(*) n FROM sqlite_master WHERE name = 'essai'").n, 0, "aucune trace de l'étape ratée");
  const copy = `${file}.v${MIGRATIONS.at(-1).version}.sauvegarde`;
  assert.ok(fs.existsSync(copy));
  db.close();
  const restored = await Database.open(copy);
  assert.equal(restored.get("SELECT value FROM kv WHERE key = 'a'").value, "1");
  assert.equal(restored.integrity(), "ok");
  restored.close();
  await t.cleanup();
});

test("une base plus récente que l'application est refusée, pas modifiée", async () => {
  const t = await tmpDir();
  const file = path.join(t.dir, "g.db");
  const db = await Database.open(file);
  db.db.exec("PRAGMA user_version = 99");
  db.close();
  await assert.rejects(Database.open(file), /plus récente/);
  await t.cleanup();
});

test("import : tout est repris, les fichiers d'origine ne bougent pas, un second import n'ajoute rien", async () => {
  const src = await legacyFolder();
  const before = hash(src.dir);
  const w = await openWorld({ importFrom: src.dir });
  assert.equal(w.g.legacy.status, "importé");
  assert.deepEqual(w.g.legacy.totals.imported, { articles: 3, already: 0, images: 3 });
  assert.equal(w.g.archive.articles().total, 3);
  assert.ok(w.g.archive.isSeen("77"), "identifiant déjà traité conservé");
  assert.ok(w.g.archive.isRejected("peptides", "500"));
  assert.equal(w.g.kv("topicCursor"), 4);
  assert.ok(fs.existsSync(path.join(w.dir, "images", "pmid-2.svg")));
  assert.equal(w.g.archive.article("pmid-1").title, "Titre 1");
  assert.equal(w.g.importFolder(src.dir).status, "déjà importé");
  assert.equal(w.g.archive.articles().total, 3);
  assert.equal(hash(src.dir), before);
  await w.close();
  await src.cleanup();
});

test("import : le quota du jour tient compte des articles importés, dans le fuseau configuré", async () => {
  // 23 h 30 UTC le 2 octobre : déjà le 3 octobre à Tunis.
  const src = await legacyFolder([legacyArticle(1)]);
  const w = await openWorld({ importFrom: src.dir, at: "2026-10-03T08:00:00Z" });
  assert.equal(w.g.archive.publishedToday("peptides"), 1);
  await w.close();
  await src.cleanup();
});

test("import : un écart de totaux annule tout", async () => {
  const src = await legacyFolder();
  const t = await tmpDir();
  const db = await Database.open(path.join(t.dir, "g.db"));
  db.db.exec("CREATE TRIGGER perte AFTER INSERT ON articles WHEN new.id = 'pmid-3' BEGIN DELETE FROM articles WHERE id = 'pmid-3'; END");
  assert.throws(() => importLegacy(db, readLegacy(src.dir), { imagesDir: path.join(t.dir, "images"), timeZone: "Africa/Tunis" }), /contrôle des totaux/);
  for (const table of ["articles", "seen", "imports", "publication_ledger"]) assert.equal(db.get(`SELECT count(*) n FROM ${table}`).n, 0, table);
  db.close();
  await t.cleanup();
  await src.cleanup();
});

test("import : un fichier illisible est signalé et n'empêche pas de reprendre les autres", async () => {
  const src = await legacyFolder();
  fs.writeFileSync(path.join(src.dir, "seen.json"), "{cassé");
  const legacy = readLegacy(src.dir);
  assert.equal(legacy.articles.length, 3);
  assert.match(legacy.problems[0], /seen\.json illisible/);
  await src.cleanup();
});

test("recherche plein texte : accents, arabe, préfixe, et aucune syntaxe interprétée", async () => {
  const src = await legacyFolder([
    legacyArticle(1, {
      title: "Résistance à la céfidérocol",
      content: { ar: { title: "مقاومة المضادات", summary: "ملخص", sections: [], keyPoints: [], tags: [] } },
    }),
    legacyArticle(2),
  ]);
  const w = await openWorld({ importFrom: src.dir });
  const find = (q) => w.g.archive.articles({ q }).articles.map((a) => a.id);
  assert.deepEqual(find("cefid"), ["pmid-1"]);
  assert.deepEqual(find("المضادات"), ["pmid-1"]);
  for (const q of ['" OR 1', "NEAR(", "title:*", "-", "'; DROP TABLE articles"]) assert.doesNotThrow(() => find(q), q);
  await w.close();
  await src.cleanup();
});

test("sauvegarde pendant que le moteur écrit : toujours réussie, complète et réutilisable", async () => {
  const w = await openWorld();
  await w.cycle();
  const { db } = w.g;
  const file = path.join(w.dir, "copie é.db");
  let writing = true;
  const writer = (async () => {
    while (writing) {
      db.tx(() => {
        for (let i = 0; i < 40; i++) db.run("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)", `essai:${i}`, "x".repeat(600));
      });
      await new Promise((r) => setImmediate(r));
    }
  })();
  for (let i = 0; i < 25; i++) assert.equal(await db.backupTo(file), file);
  writing = false;
  await writer;
  const copy = await Database.open(file);
  assert.equal(copy.integrity(), "ok");
  assert.equal(copy.version, db.version);
  for (const t of ["articles", "publications", "missions", "entities"])
    assert.equal(copy.get(`SELECT count(*) n FROM ${t}`).n, db.get(`SELECT count(*) n FROM ${t}`).n, t);
  const word = copy.get("SELECT id FROM articles LIMIT 1").id;
  assert.equal(copy.get("SELECT count(*) n FROM articles_fts WHERE id = ?", word).n, db.get("SELECT count(*) n FROM articles_fts WHERE id = ?", word).n);
  copy.close();
  // Copie impossible : la sauvegarde précédente reste intacte.
  const before = fs.statSync(file).size;
  await assert.rejects(db.backupTo(path.join(w.dir, "dossier absent", "x.db")));
  assert.equal(fs.statSync(file).size, before);
  assert.deepEqual(
    fs.readdirSync(w.dir).filter((f) => f.endsWith(".en-cours")),
    [],
  );
});
