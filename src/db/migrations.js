/**
 * Schéma de Genesis. Une migration publiée n'est jamais modifiée : toute évolution s'ajoute à la fin.
 * Les dates sont des chaînes ISO 8601 en UTC, les journées (day_key) sont calculées dans le fuseau choisi.
 */
export const MIGRATIONS = [
  {
    version: 1,
    name: "fondation",
    up: `
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);

-- Science ----------------------------------------------------------------------------------------------------
CREATE TABLE publications (
  pmid TEXT PRIMARY KEY, doi TEXT, pmcid TEXT, title TEXT NOT NULL, title_key TEXT NOT NULL, journal TEXT,
  published_on TEXT, indexed_on TEXT, discovered_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  study_type TEXT, evidence_class TEXT, retraction TEXT NOT NULL DEFAULT 'none', retraction_checked_at TEXT,
  provenance TEXT NOT NULL, record TEXT NOT NULL
);
CREATE INDEX publications_doi ON publications(doi);
CREATE INDEX publications_title ON publications(title_key);
CREATE INDEX publications_discovered ON publications(discovered_at);

CREATE TABLE articles (
  id TEXT PRIMARY KEY, pmid TEXT, doi TEXT, title_key TEXT, topic_id TEXT NOT NULL, created_at TEXT NOT NULL,
  day_key TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'published', generator TEXT, origin TEXT NOT NULL DEFAULT 'genesis',
  score REAL, verdict TEXT, image_file TEXT, body TEXT NOT NULL
);
CREATE INDEX articles_created ON articles(created_at DESC);
CREATE INDEX articles_pmid ON articles(pmid);
CREATE INDEX articles_topic ON articles(topic_id, created_at DESC);
CREATE INDEX articles_status ON articles(status, created_at DESC);
CREATE VIRTUAL TABLE articles_fts USING fts5(id UNINDEXED, title, body, tokenize = "unicode61 remove_diacritics 2");

-- Le quota lit ce registre, pas la table des articles : supprimer un article ne libère pas de place.
CREATE TABLE publication_ledger (
  id INTEGER PRIMARY KEY, day_key TEXT NOT NULL, topic_id TEXT NOT NULL, article_id TEXT NOT NULL UNIQUE, at TEXT NOT NULL
);
CREATE INDEX ledger_day ON publication_ledger(day_key, topic_id);

CREATE TABLE seen (kind TEXT NOT NULL, value TEXT NOT NULL, first_seen_at TEXT, PRIMARY KEY (kind, value)) WITHOUT ROWID;
CREATE TABLE rejections (
  topic_id TEXT NOT NULL, pmid TEXT NOT NULL, score REAL, reasons TEXT, at TEXT, PRIMARY KEY (topic_id, pmid)
) WITHOUT ROWID;

-- Notices retenues mais pas encore traitées : le prochain cycle les reprend sans interroger PubMed de nouveau.
CREATE TABLE candidates (
  topic_id TEXT NOT NULL, pmid TEXT NOT NULL REFERENCES publications(pmid) ON DELETE CASCADE, score REAL NOT NULL, detail TEXT NOT NULL,
  at TEXT NOT NULL, PRIMARY KEY (topic_id, pmid)
) WITHOUT ROWID;

CREATE TABLE claims (
  id INTEGER PRIMARY KEY, article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE, position INTEGER NOT NULL,
  kind TEXT NOT NULL, statement TEXT NOT NULL, quote TEXT, support TEXT NOT NULL, source TEXT NOT NULL, details TEXT
);
CREATE INDEX claims_article ON claims(article_id, position);

-- Civilisations ----------------------------------------------------------------------------------------------
CREATE TABLE civilizations (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, mission TEXT NOT NULL, identity TEXT NOT NULL, governance TEXT NOT NULL,
  relations TEXT NOT NULL DEFAULT '[]', config TEXT NOT NULL DEFAULT '{}', status TEXT NOT NULL DEFAULT 'active', founding INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0, daily_budget_usd REAL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE agents (
  id TEXT PRIMARY KEY, civilization_id TEXT NOT NULL REFERENCES civilizations(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('bot','agent')), name TEXT NOT NULL, role TEXT NOT NULL,
  mission_types TEXT NOT NULL, tools TEXT NOT NULL, config TEXT NOT NULL DEFAULT '{}', config_version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL
);
CREATE INDEX agents_civ ON agents(civilization_id);

CREATE TABLE missions (
  id TEXT PRIMARY KEY, cycle_id TEXT, parent_id TEXT, type TEXT NOT NULL, civilization_id TEXT NOT NULL, agent_id TEXT NOT NULL,
  objective TEXT NOT NULL, inputs TEXT NOT NULL, sources TEXT NOT NULL DEFAULT '[]', validation TEXT NOT NULL DEFAULT '[]',
  budget_usd REAL NOT NULL DEFAULT 0, deadline_ms INTEGER NOT NULL, priority INTEGER NOT NULL DEFAULT 5,
  state TEXT NOT NULL, reason TEXT, result TEXT, error TEXT, attempts INTEGER NOT NULL DEFAULT 0, max_attempts INTEGER NOT NULL DEFAULT 3,
  not_before TEXT, lease_until TEXT, dedupe_key TEXT, cost_usd REAL NOT NULL DEFAULT 0, cancel_requested INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, started_at TEXT, finished_at TEXT
);
CREATE UNIQUE INDEX missions_dedupe ON missions(dedupe_key) WHERE dedupe_key IS NOT NULL AND state NOT IN ('COMPLETED','FAILED','REJECTED','CANCELLED');
CREATE INDEX missions_queue ON missions(state, priority DESC, created_at);
CREATE INDEX missions_civ ON missions(civilization_id, created_at DESC);
CREATE INDEX missions_cycle ON missions(cycle_id);
CREATE INDEX missions_created ON missions(created_at DESC);
CREATE TABLE mission_attempts (
  mission_id TEXT NOT NULL REFERENCES missions(id) ON DELETE CASCADE, attempt INTEGER NOT NULL, started_at TEXT NOT NULL,
  finished_at TEXT, outcome TEXT, error TEXT, cost_usd REAL NOT NULL DEFAULT 0, PRIMARY KEY (mission_id, attempt)
) WITHOUT ROWID;
CREATE TABLE mission_log (
  id INTEGER PRIMARY KEY, mission_id TEXT NOT NULL REFERENCES missions(id) ON DELETE CASCADE, at TEXT NOT NULL, action TEXT NOT NULL, detail TEXT
);
CREATE INDEX mission_log_mission ON mission_log(mission_id, id);

CREATE TABLE events (
  id INTEGER PRIMARY KEY, at TEXT NOT NULL, type TEXT NOT NULL, civilization_id TEXT, target_id TEXT, mission_id TEXT, payload TEXT NOT NULL
);
CREATE INDEX events_civ ON events(civilization_id, id DESC);

CREATE TABLE decisions (
  id INTEGER PRIMARY KEY, at TEXT NOT NULL, civilization_id TEXT NOT NULL, agent_id TEXT, mission_id TEXT, kind TEXT NOT NULL,
  subject TEXT NOT NULL, topic_id TEXT, outcome TEXT NOT NULL, score REAL, reasons TEXT NOT NULL
);
CREATE INDEX decisions_civ ON decisions(civilization_id, id DESC);
CREATE INDEX decisions_sujet ON decisions(kind, subject, id);
CREATE INDEX decisions_subject ON decisions(subject);

-- Dépenses ---------------------------------------------------------------------------------------------------
CREATE TABLE ai_calls (
  id INTEGER PRIMARY KEY, at TEXT NOT NULL, day_key TEXT NOT NULL, month_key TEXT NOT NULL, provider TEXT NOT NULL, model TEXT NOT NULL,
  purpose TEXT NOT NULL, civilization_id TEXT NOT NULL, mission_id TEXT, status TEXT NOT NULL,
  input_tokens INTEGER NOT NULL DEFAULT 0, output_tokens INTEGER NOT NULL DEFAULT 0, cache_read_tokens INTEGER NOT NULL DEFAULT 0,
  cache_write_tokens INTEGER NOT NULL DEFAULT 0, reserved_usd REAL NOT NULL DEFAULT 0, cost_usd REAL NOT NULL DEFAULT 0, estimated INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER, error TEXT
);
CREATE INDEX ai_calls_day ON ai_calls(day_key);
CREATE INDEX ai_calls_month ON ai_calls(month_key);
CREATE INDEX ai_calls_mission ON ai_calls(mission_id);
CREATE TABLE cache (key TEXT PRIMARY KEY, namespace TEXT NOT NULL, value TEXT NOT NULL, created_at TEXT NOT NULL, expires_at TEXT) WITHOUT ROWID;

-- Connaissances ----------------------------------------------------------------------------------------------
CREATE TABLE entities (
  id TEXT PRIMARY KEY, type TEXT NOT NULL, label TEXT NOT NULL, external_ids TEXT NOT NULL DEFAULT '{}', attributes TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL, source TEXT NOT NULL, first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, mentions INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX entities_type ON entities(type, mentions DESC);
CREATE TABLE relations (
  id INTEGER PRIMARY KEY, from_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE, type TEXT NOT NULL,
  to_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE, status TEXT NOT NULL, origin TEXT NOT NULL,
  source TEXT NOT NULL, source_date TEXT, evidence TEXT, at TEXT NOT NULL, UNIQUE (from_id, type, to_id, source)
);
CREATE INDEX relations_from ON relations(from_id);
CREATE INDEX relations_to ON relations(to_id);

-- Apprentissage ----------------------------------------------------------------------------------------------
CREATE TABLE strategies (
  id INTEGER PRIMARY KEY, kind TEXT NOT NULL, version INTEGER NOT NULL, params TEXT NOT NULL, status TEXT NOT NULL,
  rationale TEXT, metrics TEXT, created_by TEXT NOT NULL, created_at TEXT NOT NULL, activated_at TEXT, UNIQUE (kind, version)
);
CREATE TABLE feedback (id INTEGER PRIMARY KEY, article_id TEXT NOT NULL, kind TEXT NOT NULL, note TEXT, at TEXT NOT NULL);
CREATE TABLE source_health (
  source TEXT PRIMARY KEY, ok INTEGER NOT NULL DEFAULT 0, failed INTEGER NOT NULL DEFAULT 0, last_ok_at TEXT, last_error_at TEXT,
  last_error TEXT, avg_ms REAL
);
CREATE TABLE imports (
  id INTEGER PRIMARY KEY, at TEXT NOT NULL, source TEXT NOT NULL, fingerprint TEXT NOT NULL UNIQUE, totals TEXT NOT NULL
);
`,
  },
  {
    version: 2,
    name: "genesis-zero",
    up: `
-- Registre des opérations : une ligne par tentative de mission ou par génération locale.
CREATE TABLE operations (
  id INTEGER PRIMARY KEY, at TEXT NOT NULL, cycle_id TEXT, mission_id TEXT, civilization_id TEXT, agent_id TEXT, role TEXT NOT NULL, task TEXT NOT NULL,
  source TEXT, source_version TEXT, provider TEXT NOT NULL, model TEXT, model_digest TEXT, input_tokens INTEGER, output_tokens INTEGER, cached_tokens INTEGER,
  cpu_ms INTEGER, gpu_ms INTEGER, ram_mb INTEGER, vram_mb INTEGER, duration_ms INTEGER NOT NULL DEFAULT 0, network_calls INTEGER NOT NULL DEFAULT 0, cache_hit INTEGER NOT NULL DEFAULT 0,
  api_cost_usd REAL NOT NULL DEFAULT 0, api_cost_status TEXT NOT NULL CHECK (api_cost_status IN ('confirmed','estimated','unknown')),
  energy_wh REAL, energy_status TEXT NOT NULL CHECK (energy_status IN ('measured','estimated','unknown')), outcome TEXT NOT NULL, reason TEXT
);
CREATE INDEX operations_at ON operations(at);
CREATE INDEX operations_mission ON operations(mission_id);

-- Trafic sortant du moteur, par jour et par hôte, refus compris.
CREATE TABLE egress (day TEXT NOT NULL, host TEXT NOT NULL, purpose TEXT NOT NULL, allowed INTEGER NOT NULL, calls INTEGER NOT NULL, last_at TEXT NOT NULL, PRIMARY KEY (day, host, purpose, allowed)) WITHOUT ROWID;

-- Dossiers de preuves, versionnés par l'empreinte du texte source.
CREATE TABLE dossiers (pmid TEXT NOT NULL REFERENCES publications(pmid) ON DELETE CASCADE, source_hash TEXT NOT NULL, version INTEGER NOT NULL, created_at TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY (pmid, source_hash, version)) WITHOUT ROWID;

-- Boucle évolutive : chaque hypothèse garde ses mesures et sa décision, échecs compris.
CREATE TABLE experiments (
  id INTEGER PRIMARY KEY, kind TEXT NOT NULL, generation INTEGER NOT NULL DEFAULT 1, parent_id INTEGER, hypothesis TEXT NOT NULL, candidate TEXT NOT NULL, status TEXT NOT NULL,
  baseline TEXT, development TEXT, holdout TEXT, rules_version INTEGER NOT NULL, reasons TEXT, duration_ms INTEGER, created_at TEXT NOT NULL, decided_at TEXT
);
CREATE INDEX experiments_kind ON experiments(kind, id DESC);

-- Résultat des contrôles avant mise en service : 'ready', 'blocked', 'semantic', 'injection', 'factsheet'.
ALTER TABLE articles ADD COLUMN gate TEXT;
ALTER TABLE articles ADD COLUMN mode TEXT;
`,
  },
];
