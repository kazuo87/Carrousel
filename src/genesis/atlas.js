/**
 * Atlas des connaissances : entités et relations typées. Chaque relation garde sa source, sa date, son origine et
 * un statut. « verified » : attestée par une base ou l'indexation. « proposed » : déduite, à lire comme une piste.
 */
import { json } from "../db/database.js";

export const ENTITY_TYPES = ["drug", "peptide", "protein", "target", "disease", "trial", "publication", "researcher", "institution", "company", "approval"];
export const PERSPECTIVES = {
  mechanism: ["drug", "peptide", "protein", "target", "disease"],
  evidence: ["publication", "trial", "drug", "peptide", "disease"],
  actors: ["researcher", "institution", "company", "trial", "publication"],
  all: ENTITY_TYPES,
};
const EVIDENCE_LEVEL = {
  meta: 5,
  systematic: 5,
  rct: 4,
  trial: 3,
  regulatory: 3,
  observational: 2,
  vivo: 2,
  review: 2,
  case: 1,
  vitro: 1,
  silico: 1,
  other: 1,
};

export class Atlas {
  constructor({ db, bus, now = () => new Date() }) {
    Object.assign(this, { db, bus, now });
  }

  /** Ajoute entités et relations. Une entité vérifiée ne redevient jamais proposée. @returns {{created: string[], relations: number}} */
  ingest({ entities = [], relations = [] }, { source }) {
    const at = this.now().toISOString();
    const created = [];
    let count = 0;
    for (const e of entities) {
      const prev = this.db.get("SELECT external_ids x, attributes a, status s FROM entities WHERE id = ?", e.id);
      const ids = Object.fromEntries(Object.entries(e.externalIds ?? {}).filter(([, v]) => v));
      const { occurrences, ...attributes } = e.attributes ?? {};
      if (!prev) {
        this.db.run(
          "INSERT INTO entities (id, type, label, external_ids, attributes, status, source, first_seen_at, last_seen_at, mentions) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)",
          e.id,
          e.type,
          e.label,
          json.text(ids),
          json.text(attributes),
          e.status,
          source,
          at,
          at,
        );
        created.push(e.id);
      } else {
        this.db.run(
          "UPDATE entities SET external_ids = ?, attributes = ?, status = ?, last_seen_at = ?, mentions = mentions + 1 WHERE id = ?",
          json.text({ ...json.parse(prev.x, {}), ...ids }),
          json.text({ ...json.parse(prev.a, {}), ...attributes }),
          prev.s === "verified" ? "verified" : e.status,
          at,
          e.id,
        );
      }
    }
    for (const r of relations) {
      if (!this.db.get("SELECT 1 ok FROM entities WHERE id = ?", r.from) || !this.db.get("SELECT 1 ok FROM entities WHERE id = ?", r.to)) continue;
      const done = this.db.run(
        `INSERT INTO relations (from_id, type, to_id, status, origin, source, source_date, evidence, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(from_id, type, to_id, source) DO UPDATE SET status = CASE WHEN status = 'verified' THEN status ELSE excluded.status END`,
        r.from,
        r.type,
        r.to,
        r.status,
        r.origin ?? "bot",
        r.source ?? source,
        r.sourceDate || null,
        r.evidence ?? null,
        at,
      );
      count += Number(done.changes);
    }
    return { created, relations: count };
  }

  enrich(id, { attributes = {}, externalIds = {}, status }) {
    const prev = this.db.get("SELECT external_ids x, attributes a, status s FROM entities WHERE id = ?", id);
    if (!prev) return false;
    this.db.run(
      "UPDATE entities SET external_ids = ?, attributes = ?, status = ? WHERE id = ?",
      json.text({ ...json.parse(prev.x, {}), ...externalIds }),
      json.text({ ...json.parse(prev.a, {}), ...attributes }),
      status ?? prev.s,
      id,
    );
    return true;
  }

  static view(r) {
    return {
      id: r.id,
      type: r.type,
      label: r.label,
      status: r.status,
      source: r.source,
      externalIds: json.parse(r.external_ids, {}),
      attributes: json.parse(r.attributes, {}),
      firstSeenAt: r.first_seen_at,
      lastSeenAt: r.last_seen_at,
      mentions: r.mentions,
    };
  }

  raw(id) {
    const r = this.db.get("SELECT * FROM entities WHERE id = ?", id);
    return r ? Atlas.view(r) : null;
  }

  /** Première molécule de la liste dont PubChem donne la structure, en trois dimensions de préférence. */
  compoundFor(names) {
    for (const name of names) {
      const row = this.db.get("SELECT * FROM entities WHERE type IN ('drug','peptide') AND lower(label) = lower(?) LIMIT 1", name);
      const a = row && Atlas.view(row).attributes;
      const structure = a?.structure3d ?? a?.structure;
      if (structure) return { name: row.label, cid: a.compound?.cid ?? null, structure };
    }
    return null;
  }

  search({ type, q, limit = 60, offset = 0 } = {}) {
    const where = [];
    const params = [];
    const types = type
      ? String(type)
          .split(",")
          .filter((t) => ENTITY_TYPES.includes(t))
      : [];
    if (types.length) {
      where.push(`type IN (${types.map(() => "?").join()})`);
      params.push(...types);
    }
    if (q) {
      where.push("label LIKE ? ESCAPE '\\'");
      params.push(`%${String(q).replace(/[\\%_]/g, "\\$&")}%`);
    }
    const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    return {
      total: this.db.get(`SELECT count(*) n FROM entities ${clause}`, ...params).n,
      entities: this.db
        .all(`SELECT * FROM entities ${clause} ORDER BY mentions DESC, last_seen_at DESC, label LIMIT ? OFFSET ?`, ...params, limit, offset)
        .map((r) => {
          const v = Atlas.view(r);
          const { structure, structure3d, ...attributes } = v.attributes;
          return { ...v, attributes, hasStructure: Boolean(structure) };
        }),
      byType: Object.fromEntries(this.db.all("SELECT type, count(*) n FROM entities GROUP BY type").map((r) => [r.type, r.n])),
    };
  }

  /** Fiche : identité, relations sourcées, historique du niveau de preuve. */
  entity(id) {
    const e = this.raw(id);
    if (!e) return null;
    const rows = this.db.all(
      `SELECT r.*, o.label other_label, o.type other_type, r.from_id = ? outgoing, CASE WHEN r.from_id = ? THEN r.to_id ELSE r.from_id END other_id
       FROM relations r JOIN entities o ON o.id = CASE WHEN r.from_id = ? THEN r.to_id ELSE r.from_id END WHERE r.from_id = ? OR r.to_id = ? ORDER BY r.source_date DESC, r.id DESC LIMIT 400`,
      id,
      id,
      id,
      id,
      id,
    );
    const history = this.db
      .all(
        `SELECT DISTINCT p.pmid, p.title, p.published_on publishedOn, p.study_type studyType, p.evidence_class evidenceClass, p.retraction, a.id articleId
       FROM relations r JOIN publications p ON r.from_id = 'publication:' || p.pmid LEFT JOIN articles a ON a.pmid = p.pmid AND a.status = 'published' WHERE r.to_id = ? AND p.published_on IS NOT NULL ORDER BY p.published_on`,
        id,
      )
      .map((h) => ({ ...h, level: EVIDENCE_LEVEL[h.studyType] ?? 1 }));
    return {
      ...e,
      history,
      relations: rows.map((r) => ({
        type: r.type,
        outgoing: Boolean(r.outgoing),
        other: { id: r.other_id, label: r.other_label, type: r.other_type },
        status: r.status,
        origin: r.origin,
        source: r.source,
        sourceDate: r.source_date,
        evidence: r.evidence,
      })),
    };
  }

  /** Sous-graphe pour l'affichage : autour d'une entité, ou les plus reliées d'une perspective. */
  graph({ focus, perspective = "mechanism", limit = 120 } = {}) {
    const types = PERSPECTIVES[perspective] ?? PERSPECTIVES.all;
    const marks = types.map(() => "?").join();
    let ids;
    if (focus && this.raw(focus)) {
      ids = new Set([focus]);
      let frontier = [focus];
      for (let depth = 0; depth < 2 && ids.size < limit; depth++) {
        const next = [];
        for (const f of frontier) {
          for (const r of this.db.all(
            "SELECT CASE WHEN r.from_id = ? THEN r.to_id ELSE r.from_id END id FROM relations r JOIN entities e ON e.id = CASE WHEN r.from_id = ? THEN r.to_id ELSE r.from_id END WHERE r.from_id = ? OR r.to_id = ? ORDER BY e.mentions DESC LIMIT 24",
            f,
            f,
            f,
            f,
          )) {
            if (ids.size >= limit) break;
            if (!ids.has(r.id)) {
              ids.add(r.id);
              next.push(r.id);
            }
          }
        }
        frontier = next;
      }
    } else {
      ids = new Set(
        this.db
          .all(
            `SELECT e.id, count(r.id) degree FROM entities e LEFT JOIN relations r ON (r.from_id = e.id OR r.to_id = e.id) WHERE e.type IN (${marks}) GROUP BY e.id ORDER BY degree DESC, e.mentions DESC LIMIT ?`,
            ...types,
            limit,
          )
          .map((r) => r.id),
      );
    }
    const nodes = [...ids]
      .map((id) => this.raw(id))
      .filter((n) => n && (types.includes(n.type) || n.id === focus))
      .map(({ id, type, label, status, mentions }) => ({ id, type, label, status, mentions }));
    const kept = new Set(nodes.map((n) => n.id));
    const edges = new Map();
    for (const id of kept) {
      for (const r of this.db.all("SELECT from_id, type, to_id, status, source FROM relations WHERE from_id = ?", id)) {
        if (!kept.has(r.to_id)) continue;
        const key = `${r.from_id}|${r.type}|${r.to_id}`;
        const e = edges.get(key) ?? { from: r.from_id, to: r.to_id, type: r.type, status: r.status, sources: 0 };
        e.sources += 1;
        if (r.status === "verified") e.status = "verified";
        edges.set(key, e);
      }
    }
    // Perspective « mécanisme » : deux entités citées par la même publication sont reliées par elle.
    if (perspective === "mechanism") {
      const list = [...kept];
      const pairs = list.length
        ? this.db.all(
            `SELECT a.to_id x, b.to_id y, count(DISTINCT a.from_id) n FROM relations a JOIN relations b ON a.from_id = b.from_id AND a.to_id < b.to_id
         WHERE a.type = 'mentions' AND b.type = 'mentions' AND a.to_id IN (SELECT value FROM json_each(?)) AND b.to_id IN (SELECT value FROM json_each(?)) GROUP BY x, y`,
            json.text(list),
            json.text(list),
          )
        : [];
      for (const p of pairs)
        if (!edges.has(`${p.x}|studied-in|${p.y}`) && !edges.has(`${p.y}|studied-in|${p.x}`))
          edges.set(`${p.x}|cited|${p.y}`, { from: p.x, to: p.y, type: "cited-together", status: "proposed", sources: p.n });
    }
    return { focus: focus ?? null, perspective, nodes, edges: [...edges.values()], truncated: ids.size >= limit };
  }

  knownIds() {
    return new Set(this.db.all("SELECT id FROM entities WHERE type IN ('drug','peptide','target','disease')").map((r) => r.id));
  }
}
