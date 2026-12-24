/** Archive : publications, candidats, articles, quotas, décisions. Seul module qui lit et écrit ces tables. */
import { json } from "../db/database.js";
import { searchBody, searchTitle } from "../db/import-legacy.js";
import { dayKeyFor } from "../pipeline.js";
import { titleFingerprint } from "../relevance.js";
import { TOPICS } from "../topics.js";
import { classifyStudy, retractionStatus } from "./science/study.js";

export class Archive {
  constructor({ db, settings, registry, now = () => new Date() }) {
    Object.assign(this, { db, settings, registry, now });
  }

  today() {
    return dayKeyFor(this.now().getTime(), this.settings.get("timeZone"));
  }

  /* ---------------------------------------------- Sujets ---------------------------------------------- */

  topics() {
    const off = new Set(this.settings.get("disabledTopics"));
    return TOPICS.filter((t) => !off.has(t.id));
  }

  /** Sujet éditorial, ou sujet propre à une civilisation ajoutée par l'utilisateur. */
  topic(id) {
    const known = TOPICS.find((t) => t.id === id);
    if (known) return known;
    const row = this.db.get("SELECT name, identity, config FROM civilizations WHERE id = ? AND founding = 0", id);
    if (!row) return null;
    const c = json.parse(row.config, {});
    return {
      id,
      label: { fr: row.name, en: row.name, ar: row.name },
      query: `(${c.query})`,
      keywords: c.keywords ?? [],
      theme: "molecule",
      hue: json.parse(row.identity, {}).hue ?? 120,
      custom: true,
    };
  }

  /* --------------------------------------------- Publications --------------------------------------------- */

  savePublication(record) {
    const at = this.now().toISOString();
    const study = classifyStudy(record);
    this.db.run(
      `INSERT INTO publications (pmid, doi, pmcid, title, title_key, journal, published_on, indexed_on, discovered_at, updated_at, study_type, evidence_class, retraction, provenance, record)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PubMed', ?)
       ON CONFLICT(pmid) DO UPDATE SET doi = excluded.doi, pmcid = excluded.pmcid, title = excluded.title, title_key = excluded.title_key, updated_at = excluded.updated_at, study_type = excluded.study_type,
       evidence_class = excluded.evidence_class, retraction = CASE WHEN retraction = 'retracted' THEN retraction ELSE excluded.retraction END, record = excluded.record`,
      record.pmid,
      record.doi?.toLowerCase() || null,
      record.pmcid || null,
      record.title,
      titleFingerprint(record.title),
      record.journal || record.journalAbbrev || null,
      record.pubDate || null,
      record.entrezDate || null,
      at,
      at,
      study.type,
      study.class,
      retractionStatus(record),
      json.text(record),
    );
  }

  publication(pmid) {
    const row = this.db.get("SELECT * FROM publications WHERE pmid = ?", pmid);
    return row ? { ...row, record: json.parse(row.record) } : null;
  }

  setRetraction(pmid, status) {
    // Rien de ce qui a été rédigé à partir d'une étude rétractée ne doit resservir.
    if (status === "retracted") this.db.run("DELETE FROM cache WHERE namespace = 'generation' AND key LIKE ?", `ia:${pmid}:%`);
    this.db.run("UPDATE publications SET retraction = ?, retraction_checked_at = ? WHERE pmid = ?", status, this.now().toISOString(), pmid);
  }

  isSeen(pmid) {
    return Boolean(this.db.get("SELECT 1 ok FROM seen WHERE kind = 'pmid' AND value = ?", String(pmid)));
  }

  /** Publication déjà traitée sous un autre identifiant : même DOI ou même titre. */
  isKnown(record) {
    return (
      this.isSeen(record.pmid) ||
      Boolean(record.doi && this.db.get("SELECT 1 ok FROM seen WHERE kind = 'doi' AND value = ?", record.doi.toLowerCase())) ||
      Boolean(this.db.get("SELECT 1 ok FROM seen WHERE kind = 'title' AND value = ?", titleFingerprint(record.title)))
    );
  }

  /**
   * Étude dont la rédaction est en cours, tous sujets confondus. Sur un ordinateur lent, elle dure plus d'un cycle : sans
   * ce contrôle, un second sujet choisissait la même étude et la rédigeait pour rien.
   */
  beingWritten(pmid) {
    return Boolean(
      this.db.get(
        `SELECT 1 ok FROM missions WHERE state IN ('QUEUED','RUNNING','VALIDATING','RETRYING','PAUSED')
         AND type IN ('veritas.dossier','veritas.fidelity','veritas.semantic','veritas.claims','veritas.verify','veritas.review','visualis.illustrate','council.publish')
           AND json_extract(inputs, '$.pmid') = ?1
         OR state IN ('QUEUED','RUNNING','VALIDATING','RETRYING','PAUSED') AND type LIKE 'scriptoria.%' AND json_extract(inputs, '$.pmid') = ?1 LIMIT 1`,
        String(pmid),
      ),
    );
  }

  markSeen(record) {
    const at = this.now().toISOString();
    for (const [kind, value] of [
      ["pmid", record.pmid],
      ["doi", record.doi?.toLowerCase()],
      ["title", record.title && titleFingerprint(record.title)],
    ]) {
      if (value) this.db.run("INSERT OR IGNORE INTO seen (kind, value, first_seen_at) VALUES (?, ?, ?)", kind, String(value), at);
    }
  }

  isRejected(topicId, pmid) {
    return Boolean(this.db.get("SELECT 1 ok FROM rejections WHERE topic_id = ? AND pmid = ?", topicId, String(pmid)));
  }

  reject(topicId, pmid, score, reasons) {
    this.db.run(
      "INSERT OR REPLACE INTO rejections (topic_id, pmid, score, reasons, at) VALUES (?, ?, ?, ?, ?)",
      topicId,
      String(pmid),
      score,
      json.text(reasons),
      this.now().toISOString(),
    );
    this.db.run("DELETE FROM candidates WHERE topic_id = ? AND pmid = ?", topicId, String(pmid));
  }

  saveCandidate(topicId, pmid, ranked) {
    const { record, ...detail } = ranked;
    this.db.run(
      "INSERT OR REPLACE INTO candidates (topic_id, pmid, score, detail, at) VALUES (?, ?, ?, ?, ?)",
      topicId,
      String(pmid),
      ranked.total,
      json.text(detail),
      this.now().toISOString(),
    );
  }

  candidates(topicId, { limit = 40, maxAgeDays = 30 } = {}) {
    const since = new Date(this.now().getTime() - maxAgeDays * 86_400_000).toISOString();
    return this.db
      .all("SELECT c.pmid, c.score, c.detail, c.at FROM candidates c WHERE c.topic_id = ? AND c.at > ? ORDER BY c.score DESC LIMIT ?", topicId, since, limit)
      .map((r) => ({ ...r, detail: json.parse(r.detail) }));
  }

  dropCandidate(pmid) {
    this.db.run("DELETE FROM candidates WHERE pmid = ?", String(pmid));
  }

  /** Radar : découvertes récentes, retenues ou non, avec le détail de leur note. */
  radar({ days = 14, limit = 160 } = {}) {
    const since = new Date(this.now().getTime() - days * 86_400_000).toISOString();
    return this.db
      .all(
        `SELECT p.pmid, p.title, p.journal, p.published_on publishedOn, p.indexed_on indexedOn, p.discovered_at discoveredAt, p.study_type studyType, p.evidence_class evidenceClass, p.retraction,
       d.topic_id topicId, d.outcome, d.score, d.reasons, a.id articleId, a.status articleStatus
       FROM decisions d JOIN publications p ON p.pmid = d.subject LEFT JOIN articles a ON a.pmid = p.pmid
       WHERE d.kind = 'ranking' AND d.at > ? AND d.id IN (SELECT max(id) FROM decisions WHERE kind = 'ranking' GROUP BY subject) ORDER BY d.score DESC, d.id DESC LIMIT ?`,
        since,
        limit,
      )
      .map((r) => ({ ...r, reasons: json.parse(r.reasons, {}) }));
  }

  /* ----------------------------------------------- Quotas ----------------------------------------------- */

  publishedToday(topicId, day = this.today()) {
    return this.db.get("SELECT count(*) n FROM publication_ledger WHERE day_key = ? AND topic_id = ?", day, topicId).n;
  }

  /** Cycles en cours et articles en attente de revue : ils occupent une place tant qu'ils ne sont pas tranchés. */
  committedToday(topicId, exceptCycle = null) {
    const review = this.db.get("SELECT count(*) n FROM articles WHERE topic_id = ? AND status = 'review' AND day_key = ?", topicId, this.today()).n;
    return this.activeCycles(topicId, exceptCycle) + review;
  }

  activeCycles(topicId, exceptCycle = null) {
    return this.db.get(
      `SELECT count(DISTINCT cycle_id) n FROM missions WHERE state IN ('QUEUED','RUNNING','VALIDATING','RETRYING','PAUSED') AND cycle_id IS NOT ? AND json_extract(inputs, '$.topicId') = ?
       AND type IN ('discovery.harvest','discovery.rank','veritas.screen','scriptoria.canonical','veritas.claims','scriptoria.write','veritas.verify','veritas.dossier','scriptoria.master','scriptoria.translate','scriptoria.sheet','veritas.fidelity','veritas.semantic','visualis.illustrate','council.publish') AND json_extract(inputs, '$.collectOnly') IS NULL`,
      exceptCycle,
      topicId,
    ).n;
  }

  /** Capacité de rédaction d'un sujet, indépendante de la publication. */
  capacity(topicId, exceptCycle = null) {
    const day = this.today();
    if (this.settings.get("autoPublish")) {
      const cap = this.settings.get("maxPerTopicPerDay");
      const used = this.publishedToday(topicId) + this.committedToday(topicId, exceptCycle);
      return { used, cap, open: used < cap, reason: "quota" };
    }
    const cap = this.settings.get("productionPerTopicPerDay");
    const written = this.db.get("SELECT count(*) n FROM articles WHERE topic_id = ? AND day_key = ? AND origin = 'genesis'", topicId, day).n;
    const used = written + this.activeCycles(topicId, exceptCycle);
    return { used, cap, open: used < cap, reason: "quota" };
  }

  /** Contre-pression : inutile de rédiger ce que personne ne pourra relire, ou plus vite que le modèle ne l'écrit. */
  pressure({ writer = true } = {}) {
    const waiting = (clause) => this.db.get(`SELECT count(*) n FROM articles WHERE status = 'review' AND ${clause}`).n;
    const max = this.settings.get("maxReviewBacklog");
    if (!this.settings.get("autoPublish")) {
      // Les fiches composées avant l'installation d'un modèle ne doivent pas l'empêcher ensuite de travailler.
      if (writer ? waiting("mode IS NOT 'sheet'") >= max : waiting("mode = 'sheet'") >= Math.min(max, 40)) return "backlog";
    }
    const writing = this.db.get(
      "SELECT count(*) n FROM missions WHERE type IN ('scriptoria.master','scriptoria.translate') AND state IN ('QUEUED','RUNNING','RETRYING','PAUSED')",
    ).n;
    return writing >= 3 ? "busy" : null;
  }

  /** De la notice collectée à l'article publié, sur toute la base. */
  funnel() {
    const n = (sql, ...p) => this.db.get(sql, ...p).n ?? 0;
    const status = Object.fromEntries(this.db.all("SELECT status, count(*) n FROM articles GROUP BY status").map((r) => [r.status, r.n]));
    return {
      collected: n("SELECT count(*) n FROM publications"),
      candidates: n("SELECT count(*) n FROM candidates"),
      rejected: n("SELECT count(DISTINCT subject) n FROM decisions WHERE kind = 'ranking' AND outcome <> 'accepted'"),
      duplicates: n(
        "SELECT count(DISTINCT subject) n FROM decisions WHERE outcome IN ('duplicate','already-used') OR (kind = 'ranking' AND json_extract(reasons, '$.criteria.novelty.score') = 0)",
      ),
      written: Object.values(status).reduce((a, b) => a + b, 0),
      ready: n("SELECT count(*) n FROM articles WHERE status = 'review' AND gate IN ('ready','factsheet')"),
      doubtful: n("SELECT count(*) n FROM articles WHERE status = 'review' AND (gate IS NULL OR gate NOT IN ('ready','factsheet'))"),
      published: status.published ?? 0,
      withdrawn: status.withdrawn ?? 0,
      retracted: status.retracted ?? 0,
      vetoes: this.db.all("SELECT outcome, count(*) n FROM decisions WHERE kind = 'verification' GROUP BY outcome ORDER BY n DESC"),
      minutesPerArticle: this.db.get(
        "SELECT avg(ms) / 60000.0 v FROM (SELECT sum(o.duration_ms) ms FROM operations o JOIN articles a ON a.pmid = substr(o.source, 6) WHERE o.source LIKE 'PMID:%' GROUP BY a.id)",
      ).v,
    };
  }

  production() {
    const day = this.today();
    const n = (sql, ...p) => this.db.get(sql, ...p).n;
    return {
      perTopic: this.settings.get("productionPerTopicPerDay"),
      writtenToday: n("SELECT count(*) n FROM articles WHERE day_key = ? AND origin = 'genesis'", day),
      localToday: n("SELECT count(*) n FROM articles WHERE day_key = ? AND mode = 'local'", day),
      backlog: n("SELECT count(*) n FROM articles WHERE status = 'review'"),
      maxBacklog: this.settings.get("maxReviewBacklog"),
      autoPublish: this.settings.get("autoPublish"),
    };
  }

  quota() {
    const perTopicPerDay = this.settings.get("maxPerTopicPerDay");
    const date = this.today();
    const counts = Object.fromEntries(this.topics().map((t) => [t.id, this.publishedToday(t.id, date)]));
    return {
      perTopicPerDay,
      date,
      timeZone: this.settings.get("timeZone"),
      counts,
      publishedToday: Object.values(counts).reduce((a, b) => a + b, 0),
      maxToday: perTopicPerDay * this.topics().length,
      remainingToday: Object.values(counts).reduce((n, c) => n + Math.max(0, perTopicPerDay - c), 0),
      production: this.production(),
    };
  }

  /* ---------------------------------------------- Articles ---------------------------------------------- */

  saveArticle(article, { status, verdict, score, claims = [], gate = null }) {
    const at = this.now().toISOString();
    const day = this.today();
    const src = article.source;
    this.db.run(
      `INSERT INTO articles (id, pmid, doi, title_key, topic_id, created_at, day_key, status, generator, origin, score, verdict, image_file, body, gate, mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'genesis', ?, ?, ?, ?, ?, ?)`,
      article.id,
      src.pmid,
      src.doi?.toLowerCase() || null,
      titleFingerprint(src.title),
      article.topic.id,
      article.createdAt,
      day,
      status,
      article.generator,
      score ?? null,
      verdict,
      article.image?.file ?? null,
      json.text(article),
      gate,
      article.mode ?? null,
    );
    this.db.run("INSERT INTO articles_fts (id, title, body) VALUES (?, ?, ?)", article.id, searchTitle(article), searchBody(article));
    claims.forEach((c, i) =>
      this.db.run(
        "INSERT INTO claims (article_id, position, kind, statement, quote, support, source, details) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        article.id,
        i,
        c.kind,
        c.statement,
        c.quote ?? null,
        c.support,
        `PMID:${src.pmid}`,
        json.text(c.details ?? []),
      ),
    );
    this.markSeen(src);
    this.dropCandidate(src.pmid);
    if (status === "published")
      this.db.run("INSERT INTO publication_ledger (day_key, topic_id, article_id, at) VALUES (?, ?, ?, ?)", day, article.topic.id, article.id, at);
  }

  /** Retire une fiche en attente pour laisser place à une rédaction. Une fiche publiée ne bouge pas. */
  dropSheet(id) {
    const row = this.db.get("SELECT pmid, topic_id FROM articles WHERE id = ? AND status = 'review' AND mode = 'sheet'", id);
    if (!row) return null;
    this.db.run("DELETE FROM claims WHERE article_id = ?", id);
    this.db.run("DELETE FROM articles_fts WHERE id = ?", id);
    this.db.run("DELETE FROM articles WHERE id = ?", id);
    return row;
  }

  /** Décision humaine sur un article en revue. */
  decide(id, action) {
    const row = this.db.get("SELECT status, topic_id FROM articles WHERE id = ?", id);
    if (!row) return { ok: false, error: "introuvable" };
    if (action === "publish") {
      if (!["review", "withdrawn"].includes(row.status)) return { ok: false, error: "état incompatible" };
      const cap = this.settings.get("maxPerTopicPerDay");
      const counted = this.db.get("SELECT 1 ok FROM publication_ledger WHERE article_id = ?", id);
      if (!counted && this.publishedToday(row.topic_id) >= cap) return { ok: false, error: "quota" };
      this.db.run("UPDATE articles SET status = 'published' WHERE id = ?", id);
      this.db.run(
        "INSERT OR IGNORE INTO publication_ledger (day_key, topic_id, article_id, at) VALUES (?, ?, ?, ?)",
        this.today(),
        row.topic_id,
        id,
        this.now().toISOString(),
      );
      return { ok: true, status: "published" };
    }
    if (action === "withdraw") {
      if (!["review", "published"].includes(row.status)) return { ok: false, error: "état incompatible" };
      this.db.run("UPDATE articles SET status = 'withdrawn' WHERE id = ?", id);
      return { ok: true, status: "withdrawn" };
    }
    return { ok: false, error: "action inconnue" };
  }

  static view(row) {
    const { image, ...body } = json.parse(row.body, {});
    return {
      ...body,
      status: row.status,
      gate: row.gate ?? null,
      verdict: row.verdict,
      origin: row.origin,
      score: row.score,
      image: image
        ? {
            url: image.url,
            alt: image.alt,
            alts: image.alts ?? null,
            provider: image.provider,
            nature: image.nature ?? "conceptual",
            subject: image.subject ?? null,
          }
        : null,
    };
  }

  article(id) {
    const row = this.db.get("SELECT * FROM articles WHERE id = ?", id);
    if (!row) return null;
    const pub = row.pmid ? this.publication(row.pmid) : null;
    return {
      ...Archive.view(row),
      claims: this.db
        .all("SELECT kind, statement, quote, support, source, details FROM claims WHERE article_id = ? ORDER BY position", id)
        .map((c) => ({ ...c, details: json.parse(c.details, []) })),
      publication: pub
        ? {
            publishedOn: pub.published_on,
            indexedOn: pub.indexed_on,
            discoveredAt: pub.discovered_at,
            updatedAt: pub.updated_at,
            studyType: pub.study_type,
            evidenceClass: pub.evidence_class,
            retraction: pub.retraction,
            retractionCheckedAt: pub.retraction_checked_at,
            provenance: pub.provenance,
            abstract: pub.record?.abstract,
          }
        : null,
      ranking: json.parse(
        this.db.get("SELECT reasons FROM decisions WHERE kind = 'ranking' AND subject = ? ORDER BY id DESC LIMIT 1", row.pmid ?? "")?.reasons,
      ),
      feedback: this.db.all("SELECT kind, note, at FROM feedback WHERE article_id = ? ORDER BY id DESC", id),
    };
  }

  articles({ topic, status = "published", q, limit = 30, offset = 0 } = {}) {
    const where = [];
    const params = [];
    if (status === "visible") where.push("a.status IN ('published','review')");
    else if (status !== "all") {
      where.push("a.status = ?");
      params.push(status);
    }
    if (topic) {
      where.push("a.topic_id = ?");
      params.push(topic);
    }
    const query = q ? ftsQuery(q) : null;
    if (q && !query) return { total: 0, articles: [] };
    if (query) {
      where.push("a.id IN (SELECT id FROM articles_fts WHERE articles_fts MATCH ?)");
      params.push(query);
    }
    const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    return {
      total: this.db.get(`SELECT count(*) n FROM articles a ${clause}`, ...params).n,
      articles: this.db
        .all(`SELECT a.* FROM articles a ${clause} ORDER BY a.created_at DESC, a.rowid DESC LIMIT ? OFFSET ?`, ...params, limit, offset)
        .map(Archive.view),
    };
  }

  /* ---------------------------------------------- Décisions ---------------------------------------------- */

  decision({ civilizationId, agentId = null, missionId = null, kind, subject, topicId = null, outcome, score = null, reasons = {} }) {
    this.db.run(
      "INSERT INTO decisions (at, civilization_id, agent_id, mission_id, kind, subject, topic_id, outcome, score, reasons) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      this.now().toISOString(),
      civilizationId,
      agentId,
      missionId,
      kind,
      String(subject),
      topicId,
      outcome,
      score,
      json.text(reasons),
    );
  }

  decisions({ civilizationId, kind, limit = 60, offset = 0 } = {}) {
    const where = [];
    const params = [];
    if (civilizationId) {
      where.push("d.civilization_id = ?");
      params.push(civilizationId);
    }
    if (kind) {
      where.push("d.kind = ?");
      params.push(kind);
    }
    return this.db
      .all(
        `SELECT d.*, p.title FROM decisions d LEFT JOIN publications p ON p.pmid = d.subject ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY d.id DESC LIMIT ? OFFSET ?`,
        ...params,
        limit,
        offset,
      )
      .map((r) => ({
        id: r.id,
        at: r.at,
        civilizationId: r.civilization_id,
        agentId: r.agent_id,
        missionId: r.mission_id,
        kind: r.kind,
        subject: r.subject,
        title: r.title,
        topicId: r.topic_id,
        outcome: r.outcome,
        score: r.score,
        reasons: json.parse(r.reasons, {}),
      }));
  }

  /** Mémoire : volumes par jour, pour la chronologie. */
  timeline(days = 60) {
    const byDay = new Map();
    const add = (rows, key) => {
      for (const r of rows) byDay.set(r.day, { ...(byDay.get(r.day) ?? { day: r.day }), [key]: r.n });
    };
    add(
      this.db.all("SELECT day_key day, count(*) n FROM articles WHERE status = 'published' GROUP BY day_key ORDER BY day_key DESC LIMIT ?", days),
      "published",
    );
    add(this.db.all("SELECT substr(discovered_at, 1, 10) day, count(*) n FROM publications GROUP BY day ORDER BY day DESC LIMIT ?", days), "discovered");
    return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day)).slice(-days);
  }

  counts() {
    const n = (sql) => this.db.get(sql).n;
    return {
      articles: n("SELECT count(*) n FROM articles WHERE status = 'published'"),
      review: n("SELECT count(*) n FROM articles WHERE status = 'review'"),
      publications: n("SELECT count(*) n FROM publications"),
      decisions: n("SELECT count(*) n FROM decisions"),
      entities: n("SELECT count(*) n FROM entities"),
      relations: n("SELECT count(*) n FROM relations"),
      seen: n("SELECT count(*) n FROM seen WHERE kind = 'pmid'"),
    };
  }
}

/** Requête plein texte sûre : chaque mot est cité, le dernier accepte une suite. */
export function ftsQuery(text) {
  const words = String(text)
    .normalize("NFC")
    .match(/[\p{L}\p{N}]+/gu)
    ?.slice(0, 8);
  return words?.length ? words.map((w, i) => `"${w}"${i === words.length - 1 ? "*" : ""}`).join(" ") : null;
}
