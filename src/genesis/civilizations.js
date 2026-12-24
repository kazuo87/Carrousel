/** Civilisations fondatrices et registre extensible. Une civilisation regroupe des bots, des agents, des outils et un budget. */
import { json } from "../db/database.js";

/** Outils existants. Un agent ne peut utiliser que ceux de sa liste, elle-même limitée à celle de sa civilisation. */
export const TOOLS = {
  "pubmed.search": { access: "network" },
  "pubmed.fetch": { access: "network" },
  "clinicaltrials.read": { access: "network" },
  "europepmc.read": { access: "network" },
  "crossref.read": { access: "network" },
  "pubchem.read": { access: "network" },
  "uniprot.read": { access: "network" },
  "pdb.read": { access: "network" },
  "openfda.read": { access: "network" },
  "ai.generate": { access: "paid" },
  "image.generate": { access: "paid" },
  "image.engrave": { access: "local" },
  "image.paint": { access: "local" },
  "archive.read": { access: "local" },
  "archive.write": { access: "local" },
  "article.publish": { access: "sensitive" },
  "atlas.write": { access: "local" },
  "strategy.propose": { access: "local" },
  "local.generate": { access: "local" },
  "local.embed": { access: "local" },
  "resources.scan": { access: "local" },
};

const t = (fr, en, ar) => ({ fr, en, ar });
const bot = (id, name, role, missions, tools) => ({ id, kind: "bot", name, role, missions, tools });
const agent = (id, name, role, missions, tools) => ({ id, kind: "agent", name, role, missions, tools });

export const FOUNDING = [
  {
    id: "discovery",
    name: "DISCOVERY",
    identity: { symmetry: 12, form: "radial", hue: 38, material: "ambre" },
    mission: t("Collecter, découvrir et classer les publications", "Collect, discover and rank publications", "جمع المنشورات واكتشافها وترتيبها"),
    relations: ["veritas", "council"],
    agents: [
      bot(
        "harvester",
        t("Moissonneur", "Harvester", "الحاصد"),
        t("Interroge PubMed par fenêtres de dates", "Queries PubMed by date window", "يستعلم من PubMed حسب الفترات"),
        ["discovery.harvest"],
        ["pubmed.search", "pubmed.fetch", "archive.read", "archive.write"],
      ),
      bot(
        "ranker",
        t("Classeur", "Ranker", "المصنّف"),
        t("Note chaque notice sur six critères", "Scores each record on six criteria", "يقيّم كل سجل وفق ستة معايير"),
        ["discovery.rank"],
        ["archive.read", "archive.write"],
      ),
    ],
  },
  {
    id: "molecularis",
    name: "MOLECULARIS",
    identity: { symmetry: 6, form: "lattice", hue: 168, material: "opale" },
    mission: t(
      "Identifier molécules, peptides, protéines et cibles",
      "Identify molecules, peptides, proteins and targets",
      "تحديد الجزيئات والببتيدات والبروتينات والأهداف",
    ),
    relations: ["mnemosyne", "clinica"],
    agents: [
      bot(
        "lexicographer",
        t("Lexicographe", "Lexicographer", "المعجمي"),
        t("Reconnaît substances, cibles et maladies", "Recognises substances, targets and diseases", "يتعرّف على المواد والأهداف والأمراض"),
        ["molecularis.extract"],
        ["archive.read", "atlas.write"],
      ),
      bot(
        "crystallographer",
        t("Cristallographe", "Crystallographer", "عالم البلورات"),
        t("Lit PubChem, UniProt et la Protein Data Bank", "Reads PubChem, UniProt and the Protein Data Bank", "يقرأ PubChem وUniProt وبنك بيانات البروتين"),
        ["molecularis.enrich"],
        ["pubchem.read", "uniprot.read", "pdb.read", "atlas.write"],
      ),
    ],
  },
  {
    id: "clinica",
    name: "CLINICA",
    identity: { symmetry: 5, form: "petal", hue: 8, material: "corail" },
    mission: t(
      "Suivre essais, nouveaux médicaments, biosimilaires et pharmacovigilance",
      "Follow trials, new drugs, biosimilars and pharmacovigilance",
      "متابعة التجارب والأدوية الجديدة والمماثلات الحيوية واليقظة الدوائية",
    ),
    relations: ["veritas", "mnemosyne"],
    agents: [
      bot(
        "registrar",
        t("Greffier", "Registrar", "أمين السجل"),
        t(
          "Confronte l'étude au registre des essais et aux autorisations",
          "Checks the study against trial registries and approvals",
          "يقارن الدراسة بسجل التجارب والتراخيص",
        ),
        ["clinica.examine"],
        ["clinicaltrials.read", "openfda.read", "archive.read", "atlas.write"],
      ),
    ],
  },
  {
    id: "veritas",
    name: "VERITAS",
    identity: { symmetry: 8, form: "ring", hue: 210, material: "glace" },
    mission: t(
      "Vérifier les preuves et bloquer ce qui n'est pas soutenu",
      "Verify evidence and block what is not supported",
      "التحقق من الأدلة وحجب ما لا تدعمه المصادر",
    ),
    relations: ["scriptoria", "council"],
    agents: [
      bot(
        "customs",
        t("Douanier", "Customs officer", "ضابط التفتيش"),
        t("Écarte rétractations et doublons", "Turns away retractions and duplicates", "يستبعد المنشورات المسحوبة والمكررة"),
        ["veritas.screen"],
        ["europepmc.read", "crossref.read", "archive.read", "archive.write"],
      ),
      bot(
        "controller",
        t("Contrôleur", "Controller", "المدقق"),
        t(
          "Compare chaque affirmation, nombre et unité à la source",
          "Compares every claim, number and unit with the source",
          "يقارن كل ادعاء ورقم ووحدة بالمصدر",
        ),
        ["veritas.claims", "veritas.verify", "veritas.dossier", "veritas.fidelity"],
        ["archive.read"],
      ),
      bot(
        "watchman",
        t("Veilleur", "Watchman", "الحارس"),
        t("Recontrôle les articles déjà publiés", "Rechecks articles already published", "يعيد فحص المقالات المنشورة"),
        ["veritas.watch"],
        ["pubmed.fetch", "archive.read", "archive.write"],
      ),
      agent(
        "contradictor",
        t("Contradicteur", "Contradictor", "المعارض"),
        t("Cherche ce que l'article dit de trop (option)", "Looks for what the article overstates (optional)", "يبحث عمّا يبالغ فيه المقال (اختياري)"),
        ["veritas.review"],
        ["ai.generate", "archive.read"],
      ),
      agent(
        "linguist",
        t("Linguiste", "Linguist", "اللغوي"),
        t(
          "Mesure, avec un modèle distinct du rédacteur, si chaque phrase dit la même chose que sa preuve",
          "Measures, with a model other than the writer's, whether each sentence says what its evidence says",
          "يقيس بنموذج مستقل عن المحرر مدى تطابق كل جملة مع دليلها",
        ),
        ["veritas.semantic"],
        ["local.embed", "archive.read"],
      ),
    ],
  },
  {
    id: "scriptoria",
    name: "SCRIPTORIA",
    identity: { symmetry: 7, form: "spiral", hue: 46, material: "ivoire" },
    mission: t(
      "Rédiger et traduire à partir d'une représentation vérifiée",
      "Write and translate from a verified representation",
      "التحرير والترجمة انطلاقًا من تمثيل متحقَّق منه",
    ),
    relations: ["veritas", "visualis"],
    agents: [
      agent(
        "canonist",
        t("Canoniste", "Canonist", "المقنّن"),
        t("Réduit l'étude à des affirmations citées", "Reduces the study to quoted claims", "يختزل الدراسة إلى ادعاءات موثّقة"),
        ["scriptoria.canonical"],
        ["ai.generate", "archive.read"],
      ),
      agent(
        "writer",
        t("Rédacteur", "Writer", "المحرر"),
        t("Écrit les versions française, anglaise et arabe", "Writes the French, English and Arabic versions", "يكتب النسخ الفرنسية والإنجليزية والعربية"),
        ["scriptoria.write", "scriptoria.master"],
        ["ai.generate", "local.generate", "archive.read"],
      ),
      agent(
        "translator",
        t("Traducteur", "Translator", "المترجم"),
        t(
          "Traduit phrase par phrase avec le modèle local, sans perdre un nombre",
          "Translates sentence by sentence with the local model, losing no number",
          "يترجم جملة جملة بالنموذج المحلي دون فقدان أي رقم",
        ),
        ["scriptoria.translate"],
        ["local.generate", "archive.read"],
      ),
      bot(
        "extractor",
        t("Copiste", "Copyist", "الناسخ"),
        t(
          "Compose un extrait fidèle quand l'IA est absente",
          "Composes a faithful extract when AI is unavailable",
          "يُعدّ مقتطفًا أمينًا عند غياب الذكاء الاصطناعي",
        ),
        ["scriptoria.canonical", "scriptoria.write", "scriptoria.sheet"],
        ["archive.read"],
      ),
    ],
  },
  {
    id: "visualis",
    name: "VISUALIS",
    identity: { symmetry: 9, form: "fan", hue: 285, material: "améthyste" },
    mission: t("Illustrer sans jamais imiter une preuve", "Illustrate without ever imitating evidence", "الرسم دون محاكاة الدليل"),
    relations: ["council", "molecularis"],
    agents: [
      bot(
        "engraver",
        t("Graveur", "Engraver", "النقّاش"),
        t(
          "Compose les couvertures sur l'ordinateur, à partir de la vraie molécule quand elle est connue",
          "Renders covers on this computer, from the real molecule when it is known",
          "يُعدّ الأغلفة على الحاسوب انطلاقًا من الجزيء الحقيقي عندما يكون معروفًا",
        ),
        ["visualis.illustrate"],
        ["image.paint", "image.engrave", "archive.read"],
      ),
      agent(
        "illustrator",
        t("Illustrateur", "Illustrator", "الرسام"),
        t("Commande une image à un service externe (option)", "Commissions an image from an external service (optional)", "يطلب صورة من خدمة خارجية (اختياري)"),
        ["visualis.illustrate"],
        ["image.generate", "image.engrave", "archive.read"],
      ),
    ],
  },
  {
    id: "mnemosyne",
    name: "MNEMOSYNE",
    identity: { symmetry: 10, form: "web", hue: 84, material: "mousse" },
    mission: t("Relier, mémoriser et évaluer les méthodes", "Connect, remember and evaluate methods", "الربط والحفظ وتقييم الأساليب"),
    relations: ["discovery", "council"],
    agents: [
      bot(
        "archivist",
        t("Archiviste", "Archivist", "المؤرشف"),
        t("Tient l'ontologie et ses sources", "Maintains the ontology and its sources", "يصون الأنطولوجيا ومصادرها"),
        ["mnemosyne.index"],
        ["archive.read", "atlas.write"],
      ),
      bot(
        "assessor",
        t("Évaluateur", "Assessor", "المقيّم"),
        t("Teste une nouvelle pondération avant toute activation", "Tests a new weighting before any activation", "يختبر أي ترجيح جديد قبل تفعيله"),
        ["mnemosyne.evaluate"],
        ["pubmed.fetch", "archive.read", "strategy.propose"],
      ),
    ],
  },
  {
    id: "council",
    name: "COUNCIL",
    identity: { symmetry: 8, form: "crown", hue: 24, material: "bronze" },
    mission: t(
      "Orchestrer, autoriser, tenir les quotas et la dépense",
      "Orchestrate, authorise, hold quotas and spending",
      "التنسيق والترخيص وضبط الحصص والإنفاق",
    ),
    relations: ["discovery", "scriptoria", "veritas"],
    agents: [
      bot(
        "chancellor",
        t("Chancelier", "Chancellor", "المستشار"),
        t("Choisit le sujet du cycle selon quota et rotation", "Picks the cycle's topic by quota and rotation", "يختار موضوع الدورة حسب الحصة والتناوب"),
        ["council.plan"],
        ["archive.read"],
      ),
      bot(
        "editor",
        t("Rédacteur en chef", "Editor-in-chief", "رئيس التحرير"),
        t("Publie, ou renvoie en revue humaine", "Publishes, or sends to human review", "ينشر أو يحيل إلى المراجعة البشرية"),
        ["council.publish"],
        ["archive.read", "article.publish"],
      ),
      bot(
        "economist",
        t("Économe", "Economist", "المقتصد"),
        t(
          "Refuse toute dépense non autorisée et arrête les comptes",
          "Refuses any unauthorised spending and closes the books",
          "يرفض أي إنفاق غير مرخص ويقفل الحسابات",
        ),
        ["council.audit"],
        ["archive.read"],
      ),
      bot(
        "surveyor",
        t("Intendant", "Surveyor", "أمين الموارد"),
        t("Relève la mémoire, le disque et la charge de l'ordinateur", "Reads the computer's memory, disk and load", "يرصد ذاكرة الحاسوب وقرصه وحمله"),
        ["council.resources"],
        ["resources.scan"],
      ),
    ],
  },
];

const CUSTOM_TOOLS = ["pubmed.search", "pubmed.fetch", "archive.read", "archive.write", "atlas.write"];

export class CivilizationRegistry {
  constructor({ db, bus, now = () => new Date() }) {
    Object.assign(this, { db, bus, now });
  }

  /** Installe ou met à jour les fondatrices. L'état et le budget choisis par l'utilisateur sont conservés. */
  seed() {
    const at = this.now().toISOString();
    this.db.tx(() =>
      FOUNDING.forEach((c, position) => {
        const tools = [...new Set(c.agents.flatMap((a) => a.tools))];
        this.db.run(
          `INSERT INTO civilizations (id, name, mission, identity, governance, relations, founding, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name, mission = excluded.mission, identity = excluded.identity, governance = excluded.governance, relations = excluded.relations, position = excluded.position`,
          c.id,
          c.name,
          json.text(c.mission),
          json.text(c.identity),
          json.text({ tools }),
          json.text(c.relations),
          position,
          at,
          at,
        );
        for (const a of c.agents) this.saveAgent(c.id, a, at);
      }),
    );
  }

  saveAgent(civilizationId, a, at) {
    this.db.run(
      `INSERT INTO agents (id, civilization_id, kind, name, role, mission_types, tools, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET kind = excluded.kind, name = excluded.name, role = excluded.role, mission_types = excluded.mission_types, tools = excluded.tools`,
      `${civilizationId}.${a.id}`,
      civilizationId,
      a.kind,
      json.text(a.name),
      json.text(a.role),
      json.text(a.missions),
      json.text(a.tools),
      at,
    );
  }

  /** L'agent a-t-il droit à cet outil ? Règle vérifiée à chaque appel, côté moteur. */
  allows(agentId, tool) {
    if (!TOOLS[tool]) return false;
    const row = this.db.get(
      "SELECT a.tools at, a.status s, c.governance g FROM agents a JOIN civilizations c ON c.id = a.civilization_id WHERE a.id = ?",
      agentId,
    );
    return Boolean(row) && row.s === "active" && json.parse(row.at, []).includes(tool) && json.parse(row.g, {}).tools?.includes(tool);
  }

  /**
   * Crée une civilisation de veille : elle surveille PubMed sur la requête donnée, classe et mémorise ce qu'elle
   * trouve. Elle ne reçoit que des outils gratuits ; rédiger un article reste une commande passée au COUNCIL.
   */
  create({ name, mission, query, keywords, cadenceHours = 12, hue = 120 }) {
    const errors = [];
    const label = String(name ?? "").trim();
    const terms = [...new Set((Array.isArray(keywords) ? keywords : []).map((k) => String(k).trim().toLowerCase()).filter(Boolean))];
    const q = String(query ?? "").trim() || terms.map((k) => `"${k.replace(/"/g, "")}"[tiab]`).join(" OR ");
    if (label.length < 2 || label.length > 40) errors.push("name");
    if (!terms.length || terms.length > 20 || terms.some((k) => k.length < 3 || k.length > 60)) errors.push("keywords");
    if (q.length < 3 || q.length > 600) errors.push("query");
    if (!(cadenceHours >= 1 && cadenceHours <= 168)) errors.push("cadenceHours");
    if (!(hue >= 0 && hue < 360)) errors.push("hue");
    if (errors.length) return { ok: false, errors };
    const id = `civ-${
      label
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 24) || "veille"
    }-${Math.random().toString(36).slice(2, 6)}`;
    const at = this.now().toISOString();
    this.db.tx(() => {
      const position = this.db.get("SELECT max(position) + 1 p FROM civilizations").p;
      const text =
        String(mission ?? "")
          .trim()
          .slice(0, 200) || label;
      this.db.run(
        "INSERT INTO civilizations (id, name, mission, identity, governance, relations, config, founding, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)",
        id,
        label.toUpperCase(),
        json.text(t(text, text, text)),
        json.text({ symmetry: 3 + (position % 9), form: ["petal", "ring", "lattice", "fan"][position % 4], hue: Math.round(hue), material: "verre" }),
        json.text({ tools: CUSTOM_TOOLS }),
        json.text(["discovery", "mnemosyne"]),
        json.text({ query: q, keywords: terms, cadenceHours }),
        position,
        at,
        at,
      );
      this.saveAgent(
        id,
        bot(
          "scout",
          t("Éclaireur", "Scout", "الكشّاف"),
          t("Surveille PubMed sur une requête dédiée", "Watches PubMed on a dedicated query", "يراقب PubMed وفق استعلام مخصص"),
          ["watch.scan"],
          CUSTOM_TOOLS,
        ),
        at,
      );
      this.bus.emit("civilization.created", { civilizationId: id, payload: { name: label } });
    });
    return { ok: true, id };
  }

  update(id, patch) {
    const row = this.db.get("SELECT * FROM civilizations WHERE id = ?", id);
    if (!row) return { ok: false, errors: ["introuvable"] };
    const set = {};
    if (patch.status !== undefined) {
      if (!["active", "suspended"].includes(patch.status)) return { ok: false, errors: ["status"] };
      set.status = patch.status;
    }
    if (patch.dailyBudgetUsd !== undefined) {
      if (patch.dailyBudgetUsd !== null && !(typeof patch.dailyBudgetUsd === "number" && patch.dailyBudgetUsd >= 0 && patch.dailyBudgetUsd <= 1000))
        return { ok: false, errors: ["dailyBudgetUsd"] };
      set.daily_budget_usd = patch.dailyBudgetUsd;
    }
    if (!Object.keys(set).length) return { ok: false, errors: ["vide"] };
    this.db.tx(() => {
      this.db.run(
        `UPDATE civilizations SET ${Object.keys(set)
          .map((k) => `${k} = ?`)
          .join(", ")}, updated_at = ? WHERE id = ?`,
        ...Object.values(set),
        this.now().toISOString(),
        id,
      );
      this.bus.emit("civilization.updated", { civilizationId: id, payload: patch });
    });
    return { ok: true };
  }

  /** Seules les civilisations ajoutées par l'utilisateur peuvent être supprimées. */
  remove(id) {
    const row = this.db.get("SELECT founding FROM civilizations WHERE id = ?", id);
    if (!row || row.founding) return { ok: false, errors: [row ? "fondatrice" : "introuvable"] };
    this.db.tx(() => {
      this.db.run("DELETE FROM missions WHERE civilization_id = ?", id);
      this.db.run("DELETE FROM candidates WHERE topic_id = ?", id);
      this.db.run("DELETE FROM civilizations WHERE id = ?", id);
      this.bus.emit("civilization.removed", { civilizationId: id });
    });
    return { ok: true };
  }

  config(id) {
    return json.parse(this.db.get("SELECT config FROM civilizations WHERE id = ?", id)?.config, {});
  }

  /** Vue d'ensemble : identité et mesures réelles, calculées sur les missions. */
  list({ day } = {}) {
    const since = new Date(this.now().getTime() - 86_400_000).toISOString();
    const stats = new Map(
      this.db
        .all(
          `SELECT civilization_id id, count(*) total, sum(state = 'COMPLETED') completed, sum(state = 'FAILED') failed, sum(state = 'REJECTED') rejected,
       sum(state IN ('QUEUED','RETRYING')) waiting, sum(state IN ('RUNNING','VALIDATING')) running, sum(state = 'PAUSED') paused,
       sum(created_at > ?) last24h, avg(CASE WHEN state = 'COMPLETED' THEN (julianday(finished_at) - julianday(started_at)) * 86400 END) avgSeconds, max(updated_at) lastAt
       FROM missions GROUP BY civilization_id`,
          since,
        )
        .map((r) => [r.id, r]),
    );
    const spent = new Map(
      this.db.all("SELECT civilization_id id, sum(cost_usd) usd FROM ai_calls WHERE day_key = ? GROUP BY civilization_id", day ?? "").map((r) => [r.id, r.usd]),
    );
    const agents = Map.groupBy(this.db.all("SELECT * FROM agents ORDER BY rowid"), (a) => a.civilization_id);
    const work = new Map(
      this.db
        .all(
          "SELECT agent_id id, count(*) total, sum(state = 'COMPLETED') completed, sum(state IN ('RUNNING','VALIDATING')) running, max(updated_at) lastAt FROM missions GROUP BY agent_id",
        )
        .map((r) => [r.id, r]),
    );
    return this.db.all("SELECT * FROM civilizations ORDER BY position").map((c) => {
      const s = stats.get(c.id) ?? {};
      return {
        id: c.id,
        name: c.name,
        mission: json.parse(c.mission),
        identity: json.parse(c.identity),
        relations: json.parse(c.relations, []),
        config: json.parse(c.config, {}),
        status: c.status,
        founding: Boolean(c.founding),
        dailyBudgetUsd: c.daily_budget_usd,
        spentToday: spent.get(c.id) ?? 0,
        tools: json.parse(c.governance, {}).tools ?? [],
        // État déduit de l'activité, jamais simulé.
        activity: c.status === "suspended" ? "suspended" : s.running ? "working" : s.waiting ? "queued" : s.paused ? "blocked" : "idle",
        stats: {
          total: s.total ?? 0,
          completed: s.completed ?? 0,
          failed: s.failed ?? 0,
          rejected: s.rejected ?? 0,
          waiting: s.waiting ?? 0,
          running: s.running ?? 0,
          paused: s.paused ?? 0,
          last24h: s.last24h ?? 0,
          avgSeconds: s.avgSeconds ?? null,
          lastAt: s.lastAt ?? null,
        },
        agents: (agents.get(c.id) ?? []).map((a) => ({
          id: a.id,
          kind: a.kind,
          name: json.parse(a.name),
          role: json.parse(a.role),
          missions: json.parse(a.mission_types, []),
          tools: json.parse(a.tools, []),
          stats: { total: 0, completed: 0, running: 0, lastAt: null, ...(work.get(a.id) ?? {}) },
        })),
      };
    });
  }
}
