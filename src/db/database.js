/**
 * Base SQLite embarquée (node:sqlite, aucun module natif à compiler). Schéma versionné : chaque migration est
 * appliquée dans une transaction, après copie de la base.
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, backup } from "node:sqlite";
import { MIGRATIONS } from "./migrations.js";

export class Database {
  constructor(file) {
    this.file = file;
    if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;");
    this.statements = new Map();
    this.depth = 0;
  }

  static async open(file, { migrations = MIGRATIONS } = {}) {
    const database = new Database(file);
    try {
      await database.migrate(migrations);
    } catch (err) {
      database.close(); // sinon Windows garde le fichier verrouillé
      throw err;
    }
    return database;
  }

  prepare(sql) {
    let st = this.statements.get(sql);
    if (!st) {
      st = this.db.prepare(sql);
      this.statements.set(sql, st);
    }
    return st;
  }

  all(sql, ...params) {
    return this.prepare(sql).all(...params);
  }
  get(sql, ...params) {
    return this.prepare(sql).get(...params);
  }
  run(sql, ...params) {
    return this.prepare(sql).run(...params);
  }

  /** Transaction ; un appel imbriqué utilise un point de sauvegarde. */
  tx(fn) {
    const name = `sp${this.depth}`;
    this.db.exec(this.depth ? `SAVEPOINT ${name}` : "BEGIN IMMEDIATE");
    this.depth += 1;
    try {
      const result = fn();
      this.depth -= 1;
      this.db.exec(this.depth ? `RELEASE ${name}` : "COMMIT");
      return result;
    } catch (err) {
      this.depth -= 1;
      this.db.exec(this.depth ? `ROLLBACK TO ${name}; RELEASE ${name}` : "ROLLBACK");
      throw err;
    }
  }

  get version() {
    return this.db.prepare("PRAGMA user_version").get().user_version;
  }

  async migrate(migrations = MIGRATIONS) {
    const target = migrations.at(-1).version;
    const from = this.version;
    if (from > target) throw new Error(`base de données créée par une version plus récente (schéma ${from}, attendu ${target} au plus)`);
    if (from === target) return { from, to: target, backup: null };
    let copy = null;
    if (from > 0 && this.file !== ":memory:") {
      copy = `${this.file}.v${from}.sauvegarde`;
      if (!fs.existsSync(copy)) await backup(this.db, copy);
    }
    for (const m of migrations) {
      if (m.version <= from) continue;
      this.tx(() => {
        this.db.exec(m.up);
        this.db.exec(`PRAGMA user_version = ${m.version}`);
      });
    }
    this.statements.clear();
    return { from, to: target, backup: copy };
  }

  /**
   * Copie cohérente de la base, même pendant l'écriture. La fonction backup() de Node copie dans un autre fil et échoue
   * (« not an error ») si une transaction passe au même instant ; VACUUM INTO s'exécute entre deux transactions.
   * Une sauvegarde existante n'est remplacée qu'une fois la nouvelle complète et relue.
   */
  async backupTo(file) {
    const partial = `${file}.en-cours`;
    fs.rmSync(partial, { force: true });
    try {
      this.db.prepare("VACUUM INTO ?").run(partial);
      const copy = new DatabaseSync(partial, { readOnly: true });
      const state = copy.prepare("PRAGMA quick_check").get().quick_check;
      copy.close();
      if (state !== "ok") throw new Error(`copie illisible : ${state}`);
      fs.renameSync(partial, file);
    } finally {
      fs.rmSync(partial, { force: true });
    }
    return file;
  }

  integrity() {
    return this.db.prepare("PRAGMA integrity_check").get().integrity_check;
  }

  close() {
    this.statements.clear();
    this.db.close();
  }
}

export const json = {
  parse(text, fallback = null) {
    if (text === null || text === undefined) return fallback;
    try {
      return JSON.parse(text);
    } catch {
      return fallback;
    }
  },
  text: (value) => JSON.stringify(value ?? null),
};
