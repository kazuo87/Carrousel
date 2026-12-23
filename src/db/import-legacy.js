/**
 * Import des fichiers JSON de la version précédente (articles.json, seen.json, state.json, images/).
 *  - lecture seule : les fichiers d'origine ne sont ni modifiés ni supprimés ;
 *  - idempotent : une même source n'est importée qu'une fois, un nouvel import ne crée aucun doublon ;
 *  - contrôlé : les totaux source et destination sont comparés dans la transaction, tout écart annule l'import.
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { titleFingerprint } from "../relevance.js";
import { migrateArticle } from "../store.js";
import { dayKeyFor } from "../pipeline.js";
import { json } from "./database.js";

const FILES = ["articles.json", "seen.json", "state.json"];

export function readLegacy(dir) {
  const raw = {};
  const problems = [];
  for (const name of FILES) {
    const file = path.join(dir, name);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    try {
      raw[name] = { text, data: JSON.parse(text) };
    } catch (err) {
      problems.push(`${name} illisible : ${err.message}`);
    }
  }
  if (!Object.keys(raw).length) return { found: false, problems };
  const fingerprint = createHash("sha256")
    .update(FILES.map((n) => raw[n]?.text ?? "").join("\0"))
    .digest("hex");
  const articles = Array.isArray(raw["articles.json"]?.data) ? raw["articles.json"].data.filter((a) => a?.id).map(migrateArticle) : [];
  return { found: true, dir, fingerprint, articles, seen: raw["seen.json"]?.data ?? {}, state: raw["state.json"]?.data ?? {}, problems };
}

export function importLegacy(database, legacy, { imagesDir, timeZone, now = () => new Date() }) {
  if (!legacy.found) return { status: "absent" };
  const previous = database.get("SELECT totals FROM imports WHERE fingerprint = ?", legacy.fingerprint);
  if (previous) return { status: "déjà importé", totals: json.parse(previous.totals) };
  const at = now().toISOString();
  const unique = new Map(legacy.articles.map((a) => [a.id, a]));

  const totals = database.tx(() => {
    const count = (sql) => database.get(sql).n;
    const before = count("SELECT count(*) n FROM articles");
    let inserted = 0;
    let already = 0;
    let images = 0;
    for (const a of unique.values()) {
      const src = a.source ?? {};
      const day = dayKeyFor(Date.parse(a.createdAt) || Date.now(), timeZone);
      const done = database.run(
        `INSERT INTO articles (id, pmid, doi, title_key, topic_id, created_at, day_key, status, generator, origin, score, verdict, image_file, body)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'published', ?, 'import', ?, 'non vérifié', ?, ?) ON CONFLICT(id) DO NOTHING`,
        a.id,
        src.pmid ?? null,
        src.doi?.toLowerCase() || null,
        src.title ? titleFingerprint(src.title) : null,
        a.topic?.id ?? "inconnu",
        a.createdAt ?? at,
        day,
        a.generator ?? null,
        a.relevance?.score ?? null,
        a.image?.file ?? null,
        json.text(a),
      );
      if (!done.changes) {
        already += 1;
        continue;
      }
      inserted += 1;
      database.run("INSERT INTO articles_fts (id, title, body) VALUES (?, ?, ?)", a.id, searchTitle(a), searchBody(a));
      database.run(
        "INSERT OR IGNORE INTO publication_ledger (day_key, topic_id, article_id, at) VALUES (?, ?, ?, ?)",
        day,
        a.topic?.id ?? "inconnu",
        a.id,
        a.createdAt ?? at,
      );
      for (const [kind, value] of [
        ["pmid", src.pmid],
        ["doi", src.doi?.toLowerCase()],
        ["title", src.title && titleFingerprint(src.title)],
      ]) {
        if (value) database.run("INSERT OR IGNORE INTO seen (kind, value, first_seen_at) VALUES (?, ?, ?)", kind, String(value), a.createdAt ?? at);
      }
      const file = a.image?.file;
      const from = file && path.join(legacy.dir, "images", file);
      if (from && fs.existsSync(from)) {
        fs.mkdirSync(imagesDir, { recursive: true });
        const to = path.join(imagesDir, file);
        if (path.resolve(from) !== path.resolve(to)) fs.copyFileSync(from, to);
        images += 1;
      }
    }
    const wanted = { pmid: legacy.seen.pmids ?? [], doi: (legacy.seen.dois ?? []).map((d) => String(d).toLowerCase()), title: legacy.seen.titles ?? [] };
    for (const [kind, values] of Object.entries(wanted)) {
      for (const v of values) database.run("INSERT OR IGNORE INTO seen (kind, value, first_seen_at) VALUES (?, ?, ?)", kind, String(v), at);
    }
    let rejected = 0;
    for (const [topic, ids] of Object.entries(legacy.seen.rejected ?? {})) {
      for (const id of ids) {
        database.run("INSERT OR IGNORE INTO rejections (topic_id, pmid, at) VALUES (?, ?, ?)", topic, String(id), at);
        rejected += 1;
      }
    }
    if (Number.isInteger(legacy.state.topicCursor)) {
      database.run("INSERT OR IGNORE INTO kv (key, value) VALUES ('topicCursor', ?)", json.text(legacy.state.topicCursor));
    }

    // Contrôle des totaux : chaque élément de la source doit se retrouver dans la base.
    const after = count("SELECT count(*) n FROM articles");
    const missing = [...unique.keys()].filter((id) => !database.get("SELECT 1 ok FROM articles WHERE id = ?", id));
    const missingSeen = Object.entries(wanted).flatMap(([kind, values]) =>
      values.filter((v) => !database.get("SELECT 1 ok FROM seen WHERE kind = ? AND value = ?", kind, String(v))),
    );
    if (after !== before + inserted || missing.length || missingSeen.length) {
      throw new Error(`contrôle des totaux en échec : ${missing.length} article(s) et ${missingSeen.length} identifiant(s) absents`);
    }
    const t = {
      source: {
        articles: unique.size,
        duplicates: legacy.articles.length - unique.size,
        seen: Object.values(wanted).reduce((n, v) => n + new Set(v).size, 0),
        rejected,
      },
      imported: { articles: inserted, already, images },
      problems: legacy.problems,
    };
    database.run("INSERT INTO imports (at, source, fingerprint, totals) VALUES (?, 'carrousel-json', ?, ?)", at, legacy.fingerprint, json.text(t));
    return t;
  });
  return { status: "importé", totals };
}

export function searchTitle(a) {
  return [...new Set([a.title, a.source?.title, ...Object.values(a.content ?? {}).map((c) => c.title)])].filter(Boolean).join(" · ");
}

export function searchBody(a) {
  const versions = Object.keys(a.content ?? {}).length ? Object.values(a.content) : [a];
  return versions
    .flatMap((c) => [c.dek, c.summary, ...(c.sections ?? []).map((s) => s.content), ...(c.keyPoints ?? []), ...(c.tags ?? [])])
    .concat(a.source?.meshTerms ?? [], a.source?.keywords ?? [])
    .filter(Boolean)
    .join("\n");
}
