/** Assemblage de Genesis : base, civilisations, moteur de missions, sources, IA, planification. */
import fs from "node:fs";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { Database, json } from "../db/database.js";
import { importLegacy, readLegacy } from "../db/import-legacy.js";
import { PubMedClient } from "../pubmed.js";
import { Scheduler } from "../scheduler.js";
import { OpenAiImageProvider, SvgImageProvider } from "../generate/image.js";
import { AiGateway } from "./ai/gateway.js";
import { AnthropicProvider } from "./ai/anthropic.js";
import { Archive } from "./archive.js";
import { Atlas } from "./atlas.js";
import { EventBus } from "./bus.js";
import { Evolution, annotated } from "./evolution.js";
import { CivilizationRegistry } from "./civilizations.js";
import { MISSION_TYPES } from "./handlers.js";
import { ZERO_TYPES } from "./handlers-zero.js";
import { CostGovernor } from "./governor.js";
import { Ledger } from "./ledger.js";
import { Installer } from "./local/installer.js";
import { checkProvider } from "./providers.js";
import { LocalProvider } from "./local/provider.js";
import { current } from "./meter.js";
import { MissionEngine, PauseSignal, PermanentError } from "./missions.js";
import { scanResources } from "./resources.js";
import { Settings } from "./settings.js";
import { createClients } from "./sources/clients.js";
import { SourceHttp } from "./sources/http.js";
import { Strategies } from "./strategies.js";
import { Treasury } from "./treasury.js";
import { Studio } from "./visual/studio.js";

const OPENAI_IMAGE_MODEL = "gpt-image-2.6-sunburst";
const NETWORK_TOOLS = {
  "clinicaltrials.read": "clinicaltrials",
  "europepmc.read": "europepmc",
  "crossref.read": "crossref",
  "pubchem.read": "pubchem",
  "uniprot.read": "uniprot",
  "pdb.read": "pdb",
  "openfda.read": "openfda",
};

export class Genesis {
  /**
   * @param {object} options
   * @param {string} options.dataDir
   * @param {{anthropic?: string, openai?: string, ncbi?: string}} [options.secrets]
   * @param {object} [options.settings]  Réglages imposés (essais)
   * @param {object} [options.bases]     Adresses de remplacement des sources (essais)
   * @param {string} [options.runtimeDir] Moteur d'inférence livré avec l'application
   * @param {object} [options.local]     Fournisseur local de remplacement (essais)
   */
  static async open({
    dataDir,
    secrets = {},
    settings = {},
    bases = {},
    provider = null,
    local = null,
    runtimeDir = null,
    scan = scanResources,
    coverWidth = 1280,
    fetchImpl = globalThis.fetch,
    now = () => new Date(),
    gapScale = 1,
    file,
    importFrom = dataDir,
  }) {
    const g = new Genesis();
    g.now = now;
    g.dataDir = dataDir;
    g.imagesDir = path.join(dataDir, "images");
    fs.mkdirSync(g.imagesDir, { recursive: true });
    g.db = await Database.open(file ?? path.join(dataDir, "genesis.db"));
    g.bus = new EventBus(g.db, { now });
    g.settings = new Settings(g.db, settings);
    g.governor = new CostGovernor({ db: g.db, settings: g.settings, bus: g.bus, now, fetchImpl });
    g.ledger = new Ledger({ db: g.db, settings: g.settings, governor: g.governor, now });
    // Toutes les sorties réseau passent par le gouverneur, y compris celles des bibliothèques.
    fetchImpl = g.governor.fetch;
    g.scanResources = scan;
    g.coverWidth = coverWidth;
    g.registry = new CivilizationRegistry({ db: g.db, bus: g.bus, now });
    g.registry.seed();
    g.archive = new Archive({ db: g.db, settings: g.settings, registry: g.registry, now });
    g.atlas = new Atlas({ db: g.db, bus: g.bus, now });
    g.strategies = new Strategies({ db: g.db, bus: g.bus, now });
    g.strategies.seed();
    g.evolution = new Evolution({ db: g.db, strategies: g.strategies, now });
    g.treasury = new Treasury({ db: g.db, settings: g.settings, bus: g.bus, governor: g.governor, now });
    g.http = new SourceHttp({ db: g.db, bus: g.bus, fetchImpl, bases, now, gapScale });
    g.clients = createClients(g.http);
    g.ai = new AiGateway({
      db: g.db,
      treasury: g.treasury,
      settings: g.settings,
      bus: g.bus,
      provider: provider ?? new AnthropicProvider({ fetchImpl }),
      governor: g.governor,
      now,
    });
    g.install = new Installer({ dir: path.join(dataDir, "ia-locale"), governor: g.governor, bundled: runtimeDir });
    g.local = local ?? new LocalProvider({ install: g.install, settings: g.settings, governor: g.governor, log: (m) => console.log(m) });
    for (const kind of ["text", "translation", "embedding"]) checkProvider(kind, g.local);
    g.pubmedOptions = { baseUrl: bases.pubmed ?? "https://eutils.ncbi.nlm.nih.gov/entrez/eutils", tool: "carrousel-genesis", timeoutMs: 20_000, fetchImpl };
    g.gapScale = gapScale;
    g.secrets = {};
    g.setSecrets(secrets);
    g.types = new Map([...MISSION_TYPES, ...ZERO_TYPES].map((t) => [t.type, t]));
    g.engine = new MissionEngine({ db: g.db, bus: g.bus, settings: g.settings, types: g.types, contextFor: (...a) => g.contextFor(...a), now });
    g.engine.onAttempt = (a) => g.recordAttempt(a);
    g.adoptOldChain();
    g.recovered = { calls: g.treasury.recover(), missions: g.engine.recover() };
    g.legacy = importFrom ? g.importFolder(importFrom) : { status: "absent" };
    g.settings.onChange((changed) => g.onSettings(changed));
    return g;
  }

  /* --------------------------------------------- Configuration --------------------------------------------- */

  /** Quatrième verrou : en politique stricte, une clé payante transmise par erreur n'est pas retenue. */
  setSecrets({ anthropic, openai, ncbi } = {}) {
    if (this.governor.strict) anthropic = openai = undefined;
    if (anthropic !== this.secrets.anthropic) this.ai.setKey(anthropic || null);
    this.secrets = { anthropic, openai, ncbi };
    this.buildClients();
    // Les missions suspendues faute de clé repartent.
    if (this.engine) this.engine.release(["credentials"]);
  }

  buildClients() {
    this.pubmed = new PubMedClient({ ...this.pubmedOptions, apiKey: this.secrets.ncbi || "", email: this.settings.get("ncbiEmail") });
    this.pubmed.minGapMs *= this.gapScale;
    this.images = {
      studio: checkProvider("visual", new Studio({ imagesDir: this.imagesDir, width: this.coverWidth })),
      svg: new SvgImageProvider({ imagesDir: this.imagesDir }),
      external: this.secrets.openai
        ? new OpenAiImageProvider({ fetchImpl: this.governor.fetch, imagesDir: this.imagesDir, apiKey: this.secrets.openai, model: OPENAI_IMAGE_MODEL })
        : null,
    };
  }

  onSettings(changed) {
    const any = (...keys) => keys.some((k) => changed.includes(k));
    if (any("ncbiEmail")) this.buildClients();
    if (any("dailyBudgetUsd", "monthlyBudgetUsd")) this.engine.release(["budget"]);
    if (any("maxPerTopicPerDay", "timeZone")) this.engine.release(["quota"]);
    if (any("aiEnabled")) this.engine.release(["credentials"]);
    if (any("costPolicy") && this.governor.strict) this.setSecrets({ ncbi: this.secrets.ncbi });
    if (any("localEnabled", "localModel", "localMaxHoursPerDay", "pauseOnBattery")) this.engine.release(["resources"]);
    if (any("intervalMinutes", "autoRun") && this.scheduler) this.schedule();
    this.engine.wake();
    this.bus.emit("settings.changed", { civilizationId: "council", payload: { keys: changed } });
  }

  importFolder(dir) {
    const legacy = readLegacy(dir);
    const result = importLegacy(this.db, legacy, { imagesDir: this.imagesDir, timeZone: this.settings.get("timeZone"), now: this.now });
    if (result.status === "importé") this.bus.emit("archive.imported", { civilizationId: "mnemosyne", payload: result.totals });
    return result;
  }

  /* ------------------------------------------- Contexte des missions ------------------------------------------- */

  kv(key, value) {
    if (value === undefined) return json.parse(this.db.get("SELECT value FROM kv WHERE key = ?", key)?.value);
    this.db.run("INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, json.text(value));
    return value;
  }

  contextFor(mission, type, signal) {
    let acting = mission.agentId;
    const { archive, atlas, settings, strategies, engine, registry } = this;
    const civilizationId = mission.civilizationId;
    const ctx = {
      mission,
      inputs: mission.inputs,
      signal,
      db: this.db,
      settings,
      archive,
      atlas,
      strategies,
      evolution: this.evolution,
      images: { external: Boolean(this.images.external) },
      /** Chaîne sans facture d'API : dossier, modèle local ou fiche factuelle. */
      zero: this.governor.strict,
      local: { ready: this.localReady, embeddings: Boolean(this.local.embeddingModel) },
      economy: () => this.economy(),
      realNotices: () => this.realNotices(ctx),
      ai: { usable: this.ai.usable },
      now: this.now,
      stash: {},
      kv: (k, v) => this.kv(k, v),
      get agentId() {
        return acting;
      },
      /** Un bot remplace un agent IA : ses propres droits s'appliquent, et c'est lui qui est inscrit au résultat. */
      actAs: (agentId) => {
        acting = agentId;
        engine.log(mission.id, "agent", { agentId });
      },
      use: async (tool, ...args) => {
        if (!registry.allows(acting, tool)) throw new PermanentError(`outil refusé à ${acting} : ${tool}`);
        engine.log(mission.id, "tool", { tool });
        return this.tool(tool, args, { mission, signal });
      },
      topic: () => {
        const t = archive.topic(mission.inputs.topicId);
        if (!t) throw new PermanentError(`sujet inconnu : ${mission.inputs.topicId}`);
        return t;
      },
      record: () => {
        const p = archive.publication(mission.inputs.pmid);
        if (!p) throw new PermanentError(`publication inconnue : ${mission.inputs.pmid}`);
        return p.record;
      },
      resultOf: (id) => {
        const r = json.parse(this.db.get("SELECT result FROM missions WHERE id = ? AND state = 'COMPLETED'", id)?.result);
        if (!r) throw new PermanentError(`résultat absent : ${id}`);
        return r;
      },
      recentArticles: () =>
        this.db
          .all(
            "SELECT a.id, a.pmid, json_extract(a.body, '$.source.title') title, json_extract(p.record, '$.abstract') abstract FROM articles a LEFT JOIN publications p ON p.pmid = a.pmid ORDER BY a.created_at DESC LIMIT 400",
          )
          .filter((r) => r.title),
      decide: (d) => archive.decision({ civilizationId, agentId: acting, missionId: mission.id, ...d }),
      emit: (name, payload) => this.bus.emit(name, { civilizationId, missionId: mission.id, payload }),
      create: (m) => engine.create({ cycleId: mission.cycleId, parent: mission, ...m }),
    };
    return ctx;
  }

  async tool(name, args, { mission, signal }) {
    if (name === "pubmed.search" || name === "pubmed.fetch") {
      const started = Date.now();
      try {
        const r = name === "pubmed.search" ? await this.pubmed.search(...args) : await this.pubmed.fetchArticles(...args);
        this.http.record("pubmed", true, Date.now() - started);
        return r;
      } catch (err) {
        this.http.record("pubmed", false, Date.now() - started, err.message);
        throw err;
      }
    }
    if (NETWORK_TOOLS[name]) {
      const [method, value] = args;
      return this.clients[method](value, { signal });
    }
    if (name === "ai.generate") return this.ai.call({ mission, signal, ...args[0] });
    if (name === "strategy.propose") return this.evolution.run(args[0]);
    if (name === "image.paint") return this.images.studio.paint({ ...args[0], signal });
    if (name === "image.engrave") return this.images.svg.generate(args[0]);
    if (name === "local.generate") return this.generateLocally(args[0], { mission, signal });
    if (name === "local.embed") return this.measured({ mission, task: "embed", model: this.local.embeddingModel }, () => this.local.embed(args[0], signal));
    if (name === "resources.scan") return this.scanResources({ dataDir: this.dataDir });
    if (name === "image.generate") {
      this.governor.authorize({ provider: "openai", billing: "metered", task: "image" });
      const usd = this.settings.get("imageCostUsd");
      const id = this.treasury.reserve({
        provider: "openai",
        model: OPENAI_IMAGE_MODEL,
        purpose: "image",
        civilizationId: mission.civilizationId,
        missionId: mission.id,
        usd,
      });
      const started = Date.now();
      const image = await this.images.external.generate(args[0]);
      const ok = image.provider.startsWith("openai");
      this.treasury.settle(id, { status: ok ? "ok" : "unavailable", usd: ok ? usd : 0, durationMs: Date.now() - started, estimated: ok });
      return image;
    }
    throw new PermanentError(`outil sans implémentation : ${name}`);
  }

  /* ------------------------------------------ Calcul local et comptes ------------------------------------------ */

  get localReady() {
    return Boolean(this.local.ready && this.settings.get("localEnabled") && this.settings.get("localMaxHoursPerDay") > 0);
  }

  /** Calcul local du jour, en heures. */
  localHours() {
    const since = `${this.now().toISOString().slice(0, 10)}T00:00:00.000Z`;
    return (this.db.get("SELECT coalesce(sum(duration_ms), 0) ms FROM operations WHERE provider = 'local' AND at >= ?", since).ms ?? 0) / 3_600_000;
  }

  /** Plafonds locaux : la mission attend, elle n'est ni perdue ni confiée à un service distant. */
  localGate() {
    // Un code et ses valeurs : l'interface l'écrit dans la langue de l'utilisateur.
    const wait = (code) => new PauseSignal("resources", `wait:${code}`);
    if (!this.settings.get("localEnabled")) throw wait("off");
    if (this.onBattery && this.settings.get("pauseOnBattery")) throw wait("battery");
    if (this.localHours() >= this.settings.get("localMaxHoursPerDay")) throw wait("hours");
    const temperature = this.kv("resources")?.temperatureC;
    if (temperature > 92) throw wait(`temperature:${Math.round(temperature)}`);
    const model = this.local.model;
    const free = os.freemem() / 1_048_576;
    // Les poids sont lus depuis le disque à la demande : 70 % de la mémoire annoncée suffisent pour démarrer.
    const need = Math.round((model?.ramMb ?? 0) * 0.7);
    if (need && !this.local.status().running && free < need) throw wait(`memory:${Math.round(free)}:${need}`);
  }

  async generateLocally({ task = "generate", ...request }, { mission, signal }) {
    this.governor.authorize({ provider: this.local.id, billing: this.local.billing ?? "unknown", task });
    // La clé porte tout ce qui change une réponse : preuves, consigne, langue, schéma, modèle, graine. Une source
    // modifiée ou un autre modèle donnent une autre clé ; une rétractation efface les réponses de la notice.
    const model = this.local.model;
    const key = `ia:${mission.inputs.pmid ?? "-"}:${createHash("sha256")
      .update(
        JSON.stringify([
          model?.sha256 ?? model?.id,
          request.system,
          request.prompt,
          request.schema,
          request.maxTokens,
          request.seed ?? null,
          request.temperature ?? null,
        ]),
      )
      .digest("hex")}`;
    const hit = json.parse(this.db.get("SELECT value FROM cache WHERE key = ? AND expires_at > ?", key, this.now().toISOString())?.value);
    if (hit) return this.measured({ mission, task, model }, async () => ({ ...hit, usage: {}, measures: { durationMs: 0, cpuMs: 0 }, cached: true }));
    this.localGate();
    const r = await this.measured({ mission, task, model }, () => this.local.generate({ ...request, signal }));
    this.db.run(
      "INSERT INTO cache (key, namespace, value, created_at, expires_at) VALUES (?, 'generation', ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, created_at = excluded.created_at, expires_at = excluded.expires_at",
      key,
      json.text({ data: r.data, model: r.model, digest: r.digest, usd: 0 }),
      this.now().toISOString(),
      new Date(this.now().getTime() + 60 * 86_400_000).toISOString(),
    );
    return r;
  }

  /** Une ligne au registre par calcul local, réussi ou non. */
  async measured({ mission, task, model }, run) {
    const started = Date.now();
    const write = (outcome, r = {}, reason = null) => {
      const meter = current();
      if (meter) meter.localMs += Date.now() - started;
      this.ledger.record({
        cycleId: mission.cycleId,
        missionId: mission.id,
        civilizationId: mission.civilizationId,
        agentId: mission.agentId,
        role: "local-factory",
        task,
        source: mission.inputs.pmid ? `PMID:${mission.inputs.pmid}` : null,
        provider: "local",
        model: r.model ?? model?.id,
        modelDigest: r.digest ?? model?.sha256,
        inputTokens: r.usage?.input_tokens,
        outputTokens: r.usage?.output_tokens,
        cachedTokens: r.usage?.cache_read_input_tokens,
        cpuMs: r.measures?.cpuMs,
        ramMb: r.measures?.ramMb,
        durationMs: r.measures?.durationMs ?? Date.now() - started,
        energyWh: r.measures?.energyWh,
        energyStatus: r.measures?.energyStatus ?? "unknown",
        cacheHit: Boolean(r.cached),
        outcome,
        reason,
      });
    };
    try {
      const r = await run();
      write("success", r);
      return r;
    } catch (err) {
      write("failed", err, err.message);
      throw err;
    }
  }

  /** Une ligne au registre par tentative de mission. Le coût d'API vient des appels réellement comptés. */
  recordAttempt({ mission, type, outcome, error, meter, agentId, durationMs, cpuMs }) {
    const paid = this.db.get(
      "SELECT coalesce(sum(cost_usd), 0) usd, coalesce(sum(estimated), 0) estimated, count(*) n FROM ai_calls WHERE mission_id = ?",
      mission.id,
    );
    this.ledger.record({
      cycleId: mission.cycleId,
      missionId: mission.id,
      civilizationId: mission.civilizationId,
      agentId,
      role: type?.role ?? "mission",
      task: mission.type,
      source: mission.inputs.pmid ? `PMID:${mission.inputs.pmid}` : null,
      provider: paid.n ? this.ai.provider.id : "code",
      // Le temps du modèle local a déjà sa propre ligne.
      durationMs: Math.max(0, durationMs - meter.localMs),
      cpuMs,
      networkCalls: meter.network,
      cacheHit: meter.cacheHits > 0,
      apiCostUsd: paid.usd,
      apiCostStatus: paid.estimated ? "estimated" : "confirmed",
      outcome,
      reason: error,
    });
  }

  /** Notices annotées, relues une fois chez PubMed puis gardées deux mois dans le cache. */
  async realNotices(ctx) {
    const key = "corpus:annote";
    const at = this.now();
    const { pmids } = annotated();
    const known = json.parse(this.db.get("SELECT value FROM cache WHERE key = ? AND expires_at > ?", key, at.toISOString())?.value, []);
    if (known.length >= pmids.length * 0.9) return known;
    const records = [];
    for (let i = 0; i < pmids.length; i += 60) records.push(...(await ctx.use("pubmed.fetch", pmids.slice(i, i + 60))));
    if (records.length)
      this.db.run(
        "INSERT INTO cache (key, namespace, value, created_at, expires_at) VALUES (?, 'corpus', ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, created_at = excluded.created_at, expires_at = excluded.expires_at",
        key,
        json.text(records),
        at.toISOString(),
        new Date(at.getTime() + 60 * 86_400_000).toISOString(),
      );
    return records;
  }

  /** Installation demandée par l'utilisateur. Une seule à la fois, en arrière-plan. */
  installLocal(id) {
    if (this.install.job) return { ok: false, error: "busy" };
    this.lastInstall = null;
    this.installation = this.install.install(id).then((r) => {
      this.lastInstall = { id, ...r, at: this.now().toISOString() };
      this.bus.emit(r.ok ? "local.installed" : "local.failed", { civilizationId: "council", payload: { id, error: r.error ?? null } });
      if (r.ok) this.engine.release(["resources"]);
      return r;
    });
    return { ok: true, started: id };
  }

  economy() {
    const { total } = this.ledger.summary(1);
    const { policy, paidCalls, vetoes } = this.governor.summary();
    return {
      day: this.archive.today(),
      policy,
      apiUsd: this.treasury.spent({ day: this.archive.today() }),
      paidCalls,
      vetoes,
      ...total,
      production: this.archive.production(),
    };
  }

  /** Passage à la politique stricte : les rédactions restées en file avec l'ancienne chaîne reprennent avec la nouvelle. */
  adoptOldChain() {
    if (!this.governor.strict) return;
    const old = this.db.all(
      `SELECT id, cycle_id, json_extract(inputs, '$.pmid') pmid, json_extract(inputs, '$.topicId') topic FROM missions
       WHERE state IN ('QUEUED','RETRYING','PAUSED') AND type IN ('scriptoria.canonical','veritas.claims','scriptoria.write','veritas.verify','veritas.review')`,
    );
    for (const m of old) {
      this.engine.transition(m.id, "CANCELLED", { reason: "policy" });
      if (m.pmid)
        this.engine.create({ type: "veritas.dossier", cycleId: m.cycle_id, inputs: { topicId: m.topic, pmid: m.pmid }, dedupeKey: `write:${m.pmid}` });
    }
  }

  /* ------------------------------------------------- Rythme ------------------------------------------------- */

  start() {
    this.engine.start();
    this.schedule();
    return this;
  }

  schedule() {
    this.scheduler?.stop();
    this.scheduler = null;
    if (!this.settings.get("autoRun")) return;
    this.scheduler = new Scheduler({ intervalMs: this.settings.get("intervalMinutes") * 60_000, task: async () => this.tick(), runOnStart: true });
    this.scheduler.start();
  }

  newCycle() {
    return `c-${this.now().toISOString().replace(/\D/g, "").slice(2, 14)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  /** Battement régulier : un cycle éditorial, puis l'entretien périodique. */
  tick() {
    const day = this.archive.today();
    if (this.kv("day") !== day) {
      this.kv("day", day);
      this.engine.release(["quota", "budget"]);
      this.bus.emit("council.new-day", { civilizationId: "council", payload: { day } });
    }
    this.engine.release(["resources"]);
    const plan = this.engine.create({ type: "council.plan", cycleId: this.newCycle(), dedupeKey: "plan" });
    const at = this.now().getTime();
    const due = (key, hours) => {
      if (at - (this.kv(key) ?? 0) < hours * 3_600_000) return false;
      this.kv(key, at);
      return true;
    };
    if (this.archive.counts().articles && due("last:watch", 24)) this.engine.create({ type: "veritas.watch", dedupeKey: "watch" });
    if (due("last:evaluate", 24 * 7)) this.engine.create({ type: "mnemosyne.evaluate", dedupeKey: "evaluate" });
    for (const c of this.db.all("SELECT id, name, config FROM civilizations WHERE founding = 0 AND status = 'active'")) {
      if (due(`last:scan:${c.id}`, json.parse(c.config, {}).cadenceHours ?? 12)) this.scan(c.id);
    }
    if (due("last:prune", 24)) this.prune();
    if (due("last:resources", 1)) this.engine.create({ type: "council.resources", dedupeKey: "resources" });
    if (due("last:audit", 24)) this.engine.create({ type: "council.audit", dedupeKey: "audit" });
    return { status: plan.created ? "created" : "busy", missionId: plan.id };
  }

  scan(id) {
    const c = this.db.get("SELECT name FROM civilizations WHERE id = ? AND founding = 0", id);
    if (!c) return { ok: false, error: "introuvable" };
    return {
      ok: true,
      ...this.engine.create({ type: "watch.scan", civilizationId: id, agentId: `${id}.scout`, inputs: { topicId: id, name: c.name }, dedupeKey: `scan:${id}` }),
    };
  }

  /** Commande d'un article précis par l'utilisateur, à partir du radar. */
  commission(pmid, topicId) {
    const pub = this.archive.publication(pmid);
    if (!pub) return { ok: false, error: "introuvable" };
    if (this.db.get("SELECT 1 ok FROM articles WHERE pmid = ?", pmid)) return { ok: false, error: "déjà rédigé" };
    if (pub.retraction === "retracted") return { ok: false, error: "rétractée" };
    const topic = this.archive.topic(
      topicId ?? this.db.get("SELECT topic_id t FROM decisions WHERE kind = 'ranking' AND subject = ? ORDER BY id DESC LIMIT 1", pmid)?.t,
    );
    if (!topic) return { ok: false, error: "sujet inconnu" };
    if (!this.archive.capacity(topic.id).open) return { ok: false, error: "quota" };
    return {
      ok: true,
      ...this.engine.create({
        type: "veritas.screen",
        cycleId: this.newCycle(),
        priority: 9,
        inputs: { topicId: topic.id, shortlist: [pmid], single: true, commissioned: true },
        dedupeKey: `screen:${pmid}`,
      }),
    };
  }

  /** Fiche en attente, reprise par le modèle local. S'il échoue, la même fiche revient. */
  rewrite(id) {
    if (!this.localReady) return { ok: false, error: "no-model" };
    return this.db.tx(() => {
      const sheet = this.archive.dropSheet(id);
      if (!sheet) return { ok: false, error: "introuvable" };
      return {
        ok: true,
        ...this.engine.create({
          type: "veritas.dossier",
          cycleId: this.newCycle(),
          priority: 9,
          inputs: { topicId: sheet.topic_id, pmid: sheet.pmid },
          dedupeKey: `write:${sheet.pmid}`,
        }),
      };
    });
  }

  prune() {
    const at = this.now();
    const old = new Date(at.getTime() - 90 * 86_400_000).toISOString();
    this.db.tx(() => {
      this.db.run("DELETE FROM cache WHERE expires_at < ?", at.toISOString());
      this.db.run("DELETE FROM missions WHERE state IN ('COMPLETED','CANCELLED','REJECTED','FAILED') AND finished_at < ?", old);
      this.db.run("DELETE FROM operations WHERE at < ?", new Date(at.getTime() - 400 * 86_400_000).toISOString());
      this.db.run("DELETE FROM candidates WHERE at < ?", new Date(at.getTime() - 45 * 86_400_000).toISOString());
    });
  }

  /** Après une veille prolongée : les sources sont réessayées sans attendre et un cycle part. */
  onPower(event) {
    if (event === "on-battery" || event === "on-ac") {
      this.onBattery = event === "on-battery";
      if (!this.onBattery) this.engine.release(["resources"]);
      return;
    }
    if (event !== "resume") return;
    this.http.breaker.clear();
    this.engine.wake();
    if (this.scheduler) this.schedule();
  }

  async stop() {
    this.scheduler?.stop();
    this.install.cancel();
    await this.engine.stop();
    await this.local.stop();
    this.bus.flush();
    this.db.close();
  }
}
