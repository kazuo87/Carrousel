/** Éléments partagés par les vues : listes, graphiques simples, fiches de l'inspecteur. */
import { h, append, button } from "./dom.js";
import { get, send } from "./api.js";
import { t, has, pick, plural } from "./i18n.js";
import { num, pct, usd, time, dateTime, date, ago, bytes } from "./format.js";
import { paintOrganism } from "./organism.js";
import { app } from "./app.js";

export const civ = (id) => app.state?.civilizations.find((c) => c.id === id);
export const civName = (id) => {
  const n = civ(id)?.name ?? id ?? "—";
  return app.state?.civilizations.find((c) => c.id === id)?.founding === false ? n : n[0] + n.slice(1).toLowerCase();
};
export const topicName = (id) => pick(app.state?.topics.find((x) => x.id === id)?.label) || (civ(id) ? civName(id) : (id ?? "—"));
export const missionName = (type) => (has(`mission.${type}`) ? t(`mission.${type}`) : type);
export const outcomeName = (o) => (has(`outcome.${o}`) ? t(`outcome.${o}`) : o);
export const studyName = (type) => t(`study.${type ?? "other"}`);
export const agentOf = (id) => app.state?.civilizations.flatMap((c) => c.agents).find((a) => a.id === id);

const STATE = {
  COMPLETED: "ok",
  RUNNING: "run",
  VALIDATING: "run",
  PAUSED: "hold",
  RETRYING: "hold",
  FAILED: "bad",
  REJECTED: "bad",
  QUEUED: "",
  CANCELLED: "",
};
export const stateMark = (s) => h("span", { class: `mark ${STATE[s] ?? ""}` }, t(`state.${s}`));
export const mark = (kind, text) => h("span", { class: `mark ${kind}` }, text);
const VERDICT = { verified: "ok", extract: "ok", factsheet: "ok", published: "ok", reservations: "hold", blocked: "bad" };
export const verdictMark = (v) => mark(VERDICT[v] ?? "", outcomeName(v));

/** Où en est un article qui attend une décision. */
/** « wait:memory:3100:4340 » → « mémoire libre insuffisante : 3,0 Go, il en faut 4,2 Go ». */
export function waitText(error) {
  const [prefix, code, a, b] = String(error ?? "").split(":");
  if (prefix !== "wait" || !has(`wait.${code}`)) return error;
  const show = (x) => (code === "memory" ? bytes(Number(x) * 1048576) : x);
  return t(`wait.${code}`, { a: show(a), b: show(b) });
}
export const gateMark = (gate) => mark({ ready: "ok", factsheet: "ok", blocked: "bad", injection: "bad" }[gate] ?? "hold", t(`gate.${gate ?? "blocked"}`));
export const imageCaption = (image) =>
  image.nature === "structure" && image.subject
    ? t("visual.structureCover", { name: image.subject.name, cid: image.subject.cid })
    : `${t("visual.conceptual")}. ${t("visual.conceptualNote")}`;

/** Portrait d'une civilisation, peint une fois par taille. */
const portraits = new Map();
export function portrait(id, size) {
  const c = civ(id);
  const canvas = h("canvas", { "aria-hidden": "true", width: size * 2, height: size * 2 });
  if (!c) return canvas;
  const key = `${JSON.stringify(c.identity)}|${size}`;
  if (!portraits.has(key)) portraits.set(key, paintOrganism(c.identity, size * 2 * 1.16));
  const src = portraits.get(key);
  if (c.identity.form === "web") {
    // Forme ajourée : sans fond sombre, elle disparaît en champ clair.
    const disc = canvas.getContext("2d");
    disc.fillStyle = `oklch(0.3 0.05 ${c.identity.hue})`;
    disc.beginPath();
    disc.arc(size, size, size * 0.72, 0, 7);
    disc.fill();
  }
  canvas.getContext("2d").drawImage(src, (size * 2 - src.width) / 2, (size * 2 - src.height) / 2);
  return canvas;
}

export const head = (title, lede) => h("div", { class: "head" }, h("h1", {}, title), lede && h("p", {}, lede));
export const figure = (value, label) => h("div", { class: "fig" }, h("b", {}, value), h("span", {}, label));
export const facts = (rows) =>
  h(
    "dl",
    { class: "facts" },
    rows.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => [h("dt", {}, k), h("dd", {}, v)]),
  );
/** Lien externe. Le texte est isolé : dans une page en arabe, un DOI garderait sinon ses deux moitiés inversées. */
export const link = (url, text) => h("a", { href: url, target: "_blank", rel: "noreferrer noopener" }, h("bdi", {}, text));

export function tabs(label, options, value, onpick) {
  const el = h(
    "div",
    { class: "tabs", role: "radiogroup", "aria-label": label },
    options.map(([id, text]) =>
      h(
        "button",
        {
          type: "button",
          role: "radio",
          "aria-checked": String(id === value),
          "data-key": `tab-${label}-${id}`,
          tabindex: id === value ? 0 : -1,
          onclick: () => onpick(id),
        },
        text,
      ),
    ),
  );
  el.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = options.findIndex(([id]) => id === value);
    const flip = document.documentElement.dir === "rtl" && e.key.startsWith("Arrow") && ["ArrowLeft", "ArrowRight"].includes(e.key) ? -1 : 1;
    onpick(options[(i + step * flip + options.length) % options.length][0]);
  });
  return el;
}

export function table(headers, rows, onrow) {
  return h(
    "div",
    { class: "wrap" },
    h(
      "table",
      {},
      h(
        "thead",
        {},
        h(
          "tr",
          {},
          headers.map((x) => h("th", { scope: "col", class: x.n ? "n" : null }, x.text ?? x)),
        ),
      ),
      h(
        "tbody",
        {},
        rows.map((r) => {
          const act = onrow && (() => onrow(r));
          return h(
            "tr",
            act ? { tabindex: 0, onclick: act, onkeydown: (e) => e.key === "Enter" && act() } : {},
            r.cells.map((c, i) => h("td", { class: headers[i]?.n ? "n" : null }, c)),
          );
        }),
      ),
    ),
  );
}

/** Barres horizontales, une seule grandeur, valeur écrite en clair. */
export function bars(rows, format = num) {
  const max = Math.max(...rows.map((r) => r.value), 0) || 1;
  return h(
    "div",
    { class: "bars" },
    rows.map((r) =>
      h(
        "div",
        {},
        h("span", {}, r.label),
        h("span", { class: "track", "aria-hidden": "true" }, h("i", { style: { width: `${(r.value / max) * 100}%` } })),
        h("span", {}, format(r.value)),
      ),
    ),
  );
}

/** Colonnes par jour, avec valeur au survol et tableau équivalent. */
export function columns(rows, { format = num, label }) {
  const W = 640;
  const H = 170;
  const base = H - 24;
  const max = Math.max(...rows.map((r) => r.value), 0) || 1;
  const step = W / Math.max(rows.length, 7);
  const bw = Math.min(26, step - 2);
  const rtl = document.documentElement.dir === "rtl";
  const x = (i) => (rtl ? W - (i + 0.5) * step : (i + 0.5) * step);
  const svg = h(
    "svg",
    { class: "chart", viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": label },
    h("line", { x1: 0, x2: W, y1: base, y2: base }),
    h("line", { x1: 0, x2: W, y1: 18, y2: 18 }),
    h("text", { x: document.documentElement.dir === "rtl" ? W : 0, y: 12, "font-size": 13 }, format(max)),
    rows.map((r, i) => {
      const height = Math.max(r.value ? 2 : 0, (r.value / max) * (base - 18));
      const rad = Math.min(4, height);
      return [
        height > 0 &&
          h("path", {
            class: "bar",
            d: `M${x(i) - bw / 2} ${base}v${-(height - rad)}q0 ${-rad} ${rad} ${-rad}h${bw - rad * 2}q${rad} 0 ${rad} ${rad}v${height - rad}z`,
          }),
        h("rect", { class: "hit", x: x(i) - step / 2, y: 0, width: step, height: H, "data-tip": `${date(r.day)} : ${format(r.value)}` }),
      ];
    }),
    (rows.length > 6 ? [0, rows.length - 1] : rows.length ? [0] : []).map((i) =>
      h("text", { x: x(i) + ((i === 0) === rtl ? bw / 2 : -bw / 2), y: H - 4, "font-size": 13, "text-anchor": i === 0 ? "start" : "end" }, date(rows[i].day)),
    ),
  );
  return h(
    "figure",
    {},
    svg,
    h(
      "details",
      {},
      h("summary", { class: "soft small" }, t("common.table")),
      table(
        [t("missions.when"), { text: label, n: true }],
        rows.map((r) => ({ cells: [date(r.day), format(r.value)] })),
      ),
    ),
  );
}

/** Info-bulle unique, alimentée par l'attribut data-tip. */
export function installTips() {
  let tip = null;
  const drop = () => {
    tip?.remove();
    tip = null;
  };
  document.addEventListener("pointermove", (e) => {
    const text = e.target.closest?.("[data-tip]")?.getAttribute("data-tip");
    if (!text) return drop();
    if (!tip) {
      tip = h("div", { class: "tip" });
      document.body.append(tip);
    }
    if (tip.textContent !== text) tip.textContent = text;
    const { width, height } = tip.getBoundingClientRect();
    tip.style.left = `${Math.min(innerWidth - width - 8, Math.max(8, e.clientX + 14))}px`;
    tip.style.top = `${e.clientY + 18 + height > innerHeight ? e.clientY - height - 12 : e.clientY + 18}px`;
  });
  document.addEventListener("pointerleave", drop);
  addEventListener("scroll", drop, true);
}

export function reasonText(r) {
  if (r.code === "recent") return r.days ? t("reason.recent", { when: plural("radar.nDays", r.days) }) : t("reason.today");
  const p = { ...r, terms: r.terms?.join(", "), type: r.type ? studyName(r.type) : undefined };
  return has(`reason.${r.code}`) ? t(`reason.${r.code}`, p) : r.code;
}
export function criteria(list) {
  return h(
    "div",
    { class: "crit" },
    Object.entries(list ?? {}).map(([id, c]) =>
      h(
        "div",
        {},
        h("div", { class: "top" }, h("span", {}, t(`criterion.${id}`)), h("span", { class: "soft" }, `${pct(c.score)} × ${pct(c.weight)}`)),
        h("div", { class: "bar", "aria-hidden": "true" }, h("i", { style: { width: `${c.score * 100}%` } })),
        c.reasons?.length
          ? h(
              "ul",
              {},
              c.reasons.map((r) => h("li", {}, reasonText(r))),
            )
          : null,
      ),
    ),
  );
}

/** Titre d'un article dans la langue de l'interface, avec repli déclaré. */
export function version(a) {
  const lang = document.documentElement.lang;
  const own = a.content?.[lang];
  return own ? { ...own, lang, exact: true } : { ...(a.content?.[a.language] ?? a), lang: a.language ?? "fr", exact: (a.language ?? "fr") === lang };
}

/* ----------------------------------------------- Fiches ----------------------------------------------- */
const part = (title, ...kids) => h("section", {}, h("h3", {}, title), kids);

export async function openPublication(pmid) {
  const p = await get(`/api/publications/${pmid}`);
  const rank = p.decisions.find((d) => d.kind === "ranking");
  const known = p.article;
  app.inspect(p.title, [
    h("p", { class: "soft" }, [p.journal, date(p.published_on)].filter(Boolean).join(", ")),
    h(
      "div",
      { class: "row" },
      known && known.status !== "review"
        ? button(t("radar.open"), () => app.go("carrousel", { id: known.id }), { class: "main" })
        : !known && p.retraction !== "retracted"
          ? button(
              t("radar.commission"),
              async (e) => {
                e.target.disabled = true;
                const r = await send("POST", `/api/publications/${pmid}/commission`, { topicId: rank?.topicId });
                app.notify(r.ok ? t("radar.commissioned") : t("common.failed", { reason: outcomeName(r.error) }));
              },
              { class: "main" },
            )
          : null,
      link(p.url ?? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, "PubMed"),
    ),
    part(t("carrousel.study"), h("p", {}, studyName(p.study_type)), p.retraction !== "none" ? h("p", { class: "note bad" }, outcomeName(p.retraction)) : null),
    rank
      ? part(
          `${t("radar.why")} : ${pct(rank.score)}`,
          h("p", { class: "soft", style: { "margin-bottom": "14px" } }, outcomeName(rank.outcome)),
          criteria(rank.reasons.criteria),
        )
      : null,
    part(
      t("evidence.sourceText"),
      h(
        "div",
        { class: "small", dir: "ltr", lang: "en" },
        (p.abstract ?? "").split("\n").map((x) => h("p", { style: { "margin-bottom": "8px" } }, x)),
      ),
    ),
    part(
      t("common.source"),
      facts([
        ["PMID", h("bdi", {}, pmid)],
        ["DOI", p.doi && h("bdi", {}, p.doi)],
        [t("carrousel.publishedOn"), date(p.published_on)],
        [t("carrousel.indexedOn"), date(p.indexed_on)],
        [t("carrousel.discoveredOn"), dateTime(p.discovered_at)],
      ]),
    ),
  ]);
}

const FAMILY = {
  drug: "molecule",
  peptide: "molecule",
  protein: "protein",
  target: "protein",
  disease: "disease",
  trial: "evidence",
  publication: "evidence",
  approval: "evidence",
  researcher: "actor",
  institution: "actor",
  company: "actor",
};
export const FAMILIES = {
  molecule: ["--s1", "hexagon"],
  protein: ["--s2", "triangle"],
  disease: ["--s3", "circle"],
  evidence: ["--s4", "square"],
  actor: ["--s5", "diamond"],
};
export const familyOf = (type) => FAMILY[type] ?? "evidence";

export async function openEntity(id) {
  const e = await get(`/api/atlas/entities/${encodeURIComponent(id)}`);
  const groups = Map.groupBy(e.relations, (r) => `${r.type}${r.outgoing ? "" : ".in"}`);
  const { compound, structure, protein, structures } = e.attributes;
  app.inspect(e.label, [
    h("p", { class: "soft" }, `${t(`entity.${e.type}`)}. ${t(`universe.${e.status === "verified" ? "verified" : "proposed"}`)}.`),
    structure ? h("div", { style: { margin: "14px 0" } }, molecule(structure)) : null,
    h(
      "div",
      { class: "row" },
      app.view !== "universe" || app.params.focus !== id ? button(t("universe.center"), () => app.go("universe", { focus: id })) : null,
      e.type === "publication" ? button(t("radar.why"), () => openPublication(id.split(":")[1])) : null,
      compound ? link(compound.url, "PubChem") : null,
      protein ? link(protein.url, "UniProt") : null,
      e.type === "trial" ? link(`https://clinicaltrials.gov/study/${e.label}`, "ClinicalTrials.gov") : null,
    ),
    compound ? part(t("molecules.formula"), compoundFacts(compound)) : null,
    protein
      ? part(
          t("molecules.function"),
          h("p", { class: "small", dir: "ltr", lang: "en" }, protein.function ?? "—"),
          facts([
            [t("molecules.length"), num(protein.length)],
            [t("molecules.structures"), num(structures?.count)],
          ]),
        )
      : null,
    e.history.length ? part(t("universe.history"), evidenceHistory(e.history)) : null,
    ...[...groups].map(([key, list]) =>
      part(
        t(has(`relation.${key}`) ? `relation.${key}` : "universe.relations"),
        h(
          "ul",
          { class: "list" },
          list
            .slice(0, 12)
            .map((r) =>
              h(
                "li",
                {},
                h(
                  "button",
                  { type: "button", class: "item", onclick: () => openEntity(r.other.id) },
                  h("b", {}, r.other.label),
                  h(
                    "span",
                    { class: "soft" },
                    `${t(`universe.${r.status === "verified" ? "verified" : "proposed"}`)}, `,
                    h("bdi", {}, r.source),
                    r.sourceDate ? `, ${date(r.sourceDate)}` : "",
                  ),
                ),
              ),
            ),
          list.length > 12 ? h("li", { class: "soft small" }, `+ ${list.length - 12}`) : null,
        ),
      ),
    ),
  ]);
}
export const compoundFacts = (c) =>
  facts([
    [t("molecules.formula"), h("bdi", {}, c.formula)],
    [t("molecules.weight"), c.weight && `${num(c.weight, 1)} g/mol`],
    [t("molecules.xlogp"), c.xlogp === null ? null : num(c.xlogp, 1)],
    [t("molecules.tpsa"), c.tpsa === null ? null : `${num(c.tpsa)} Å²`],
    [t("molecules.hbonds"), c.donors === null ? null : `${num(c.donors)} / ${num(c.acceptors)}`],
    ["PubChem CID", h("bdi", {}, c.cid)],
  ]);

function evidenceHistory(list) {
  return h(
    "ul",
    { class: "list" },
    [...list]
      .reverse()
      .slice(0, 10)
      .map((p) =>
        h(
          "li",
          {},
          h(
            "button",
            { type: "button", class: "item", onclick: () => openPublication(p.pmid) },
            h("b", {}, studyName(p.studyType)),
            h("span", { class: "soft" }, date(p.publishedOn)),
            h("span", { class: "end", "aria-hidden": "true" }, "●".repeat(p.level) + "○".repeat(5 - p.level)),
          ),
        ),
      ),
  );
}

/** Formule développée dessinée à partir des coordonnées publiées. */
const ATOM = { O: "#ff8d7a", N: "#8fb8ff", S: "#ffd45e", F: "#9be08a", Cl: "#9be08a", Br: "#e0a080", P: "#ffb35e", I: "#c9a0ff" };
export function molecule({ atoms, bonds }, { className = "" } = {}) {
  const xs = atoms.map((a) => a[1]);
  const ys = atoms.map((a) => a[2]);
  const pad = 0.9;
  const x0 = Math.min(...xs) - pad;
  const y1 = Math.max(...ys) + pad;
  const w = Math.max(3, Math.max(...xs) + pad - x0);
  const ht = Math.max(2.4, y1 - Math.min(...ys) + pad);
  const at = (i) => [atoms[i][1] - x0, y1 - atoms[i][2]];
  const seg = (a, b, o) => {
    const [x, y] = at(a);
    const [X, Y] = at(b);
    const L = Math.hypot(X - x, Y - y) || 1;
    const nx = (-(Y - y) / L) * o;
    const ny = ((X - x) / L) * o;
    const ca = atoms[a][0] === "C" ? 0 : 0.3;
    const cb = atoms[b][0] === "C" ? 0 : 0.3;
    const ux = (X - x) / L;
    const uy = (Y - y) / L;
    return h("line", { x1: x + ux * ca + nx, y1: y + uy * ca + ny, x2: X - ux * cb + nx, y2: Y - uy * cb + ny, "stroke-width": 0.075 });
  };
  return h(
    "svg",
    { viewBox: `0 0 ${w} ${ht}`, class: `atoms ${className}`, role: "img", "aria-label": t("visual.structure") },
    bonds.map(([a, b, o]) => (o === 2 ? [seg(a, b, 0.09), seg(a, b, -0.09)] : o === 3 ? [seg(a, b, 0), seg(a, b, 0.14), seg(a, b, -0.14)] : seg(a, b, 0))),
    atoms.map((a, i) => {
      if (a[0] === "C") return null;
      const [x, y] = at(i);
      return h("text", { x, y: y + 0.19, "text-anchor": "middle", "font-size": 0.55, style: { fill: ATOM[a[0]] ?? "var(--ink)" } }, a[0]);
    }),
  );
}

/** Deux valeurs de même unité, avec la phrase d'origine. */
const armLabel = (arm) => (!arm ? null : arm.biosimilar ? t("arm.biosimilar") : arm.control ? t(`arm.${arm.control}`) : arm.names.join(" + "));

/** Schéma de l'étude : population, répartition, groupes, critère. Chaque case vient d'un champ lu dans le résumé. */
export function studyDiagram(a) {
  const e = a.evidence;
  const arms = (e?.arms ?? []).filter((x) => armLabel(x));
  if (!e || arms.length < 2) return null;
  const animal = a.study?.class === "preclinical";
  const box = (title, ...body) => h("div", { class: "node" }, h("span", { class: "soft small" }, title), body);
  return h(
    "section",
    { class: "diagram", style: { "margin-top": "36px" } },
    h("h2", {}, t("diagram.title")),
    h("p", { class: "soft" }, t("diagram.note")),
    h(
      "div",
      { class: "flow" },
      box(
        t(animal ? "diagram.animal" : "diagram.population"),
        e.population?.n ? h("b", {}, num(e.population.n)) : null,
        e.population?.text ? h("p", { class: "small", lang: "en", dir: "ltr" }, e.population.text) : null,
      ),
      h("div", { class: "arrow", "aria-hidden": "true" }, h("span", { class: "small" }, t(e.randomized ? "diagram.random" : "diagram.compared"))),
      h(
        "div",
        { class: "arms" },
        arms.map((x, i) => h("div", { class: `node arm s${i + 1}` }, h("b", { dir: "auto" }, armLabel(x)))),
      ),
    ),
    facts([
      [t("diagram.endpoint"), e.endpoint && h("span", { lang: "en", dir: "ltr" }, e.endpoint)],
      [t("diagram.duration"), e.duration && plural(`unit.${e.duration.unit}`, e.duration.value, num(e.duration.value))],
      [t("carrousel.funding"), e.funding?.length ? h("span", { lang: "en" }, e.funding.slice(0, 3).join(" ; ")) : t("carrousel.unknown")],
    ]),
  );
}

/** Rapports et intervalles de confiance sur échelle logarithmique, avec la ligne « aucune différence ». */
export function effectChart(effects) {
  const rows = effects.filter((x) => x.kind === "effect" && ["HR", "OR", "RR", "IRR"].includes(x.measure) && x.value > 0 && x.ci?.low > 0).slice(0, 4);
  if (!rows.length) return null;
  const [lo, hi] = [Math.min(0.5, ...rows.map((r) => r.ci.low)) * 0.85, Math.max(2, ...rows.map((r) => r.ci.high)) * 1.15];
  const at = (v) => `${((Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * 100}%`;
  const val = (r) => `${num(r.value, 3)} [${num(r.ci.low, 3)} ; ${num(r.ci.high, 3)}]`;
  return h(
    "div",
    { class: "effects", dir: "ltr" },
    rows.map((r) =>
      h(
        "div",
        { class: "effect" },
        h("b", {}, r.measure),
        h(
          "div",
          { class: "axis", role: "img", "aria-label": `${r.measure} ${val(r)}` },
          h("i", { class: "one", style: { left: at(1) } }),
          h("i", { class: "ci", style: { left: at(r.ci.low), width: `calc(${at(r.ci.high)} - ${at(r.ci.low)})` } }),
          h("i", { class: "point", style: { left: at(r.value) } }),
        ),
        h("span", {}, val(r)),
      ),
    ),
    h("p", { class: "soft small", dir: "auto" }, `${t("diagram.ci", { n: num(rows[0].ci.level) })}. ${t("diagram.noEffect")}.`),
  );
}

export function pairChart({ values, unit, quote, groups, measure }, arms = []) {
  const name = (v) => armLabel(arms.find((x) => x.id === groups?.find((g) => g.value === v)?.group));
  const max = Math.max(...values.map(Math.abs)) || 1;
  return h(
    "div",
    { class: "pair" },
    measure ? h("p", { class: "small", lang: "en", dir: "ltr", style: { "margin-bottom": "8px", "font-weight": 600 } }, measure) : null,
    values.map((v) =>
      h(
        "div",
        { class: "v" },
        h("i", { style: { width: `${(Math.abs(v) / max) * 100}%` }, "aria-hidden": "true" }),
        h("span", {}, h("bdi", {}, `${num(v, 2)} ${unit}`), name(v) ? h("span", { class: "soft" }, ` ${name(v)}`) : null),
      ),
    ),
    h("blockquote", { lang: "en" }, quote),
  );
}

export async function openMission(id) {
  const m = await get(`/api/missions/${id}`);
  const act = async (path, body) => {
    const r = await send("POST", path, body);
    if (!r.ok) app.notify(t("common.failed", { reason: r.error }));
    setTimeout(() => openMission(id).catch(() => {}), 350);
  };
  const live = ["QUEUED", "RUNNING", "VALIDATING", "RETRYING", "PAUSED"].includes(m.state);
  app.inspect(missionName(m.type), [
    h("p", {}, stateMark(m.state)),
    m.state === "PAUSED" && has(`pause.${m.reason}`) ? h("p", { class: "note", style: { "margin-top": "12px" } }, t(`pause.${m.reason}`)) : null,
    m.error ? h("p", { class: "note", style: { "margin-top": "12px" } }, waitText(m.error)) : null,
    m.state === "RETRYING" && m.notBefore ? h("p", { class: "soft" }, t("missions.nextTry", { when: ago(m.notBefore) })) : null,
    live
      ? h(
          "div",
          { class: "row", style: { "margin-top": "14px" } },
          m.state === "PAUSED"
            ? button(t("missions.resume"), () => act(`/api/missions/${id}/resume`), { class: "main" })
            : button(t("missions.pause"), () => act(`/api/missions/${id}/pause`)),
          button(t("missions.cancel"), () => act(`/api/missions/${id}/cancel`)),
          m.cycle.filter((x) => !["COMPLETED", "FAILED", "REJECTED", "CANCELLED"].includes(x.state)).length > 1
            ? button(t("missions.cancelCycle"), () => act(`/api/cycles/${m.cycleId}/cancel`), { class: "quiet" })
            : null,
        )
      : null,
    part(
      t("missions.mission"),
      facts([
        [t("missions.agent"), `${pick(agentOf(m.agentId)?.name) || m.agentId}, ${civName(m.civilizationId)}`],
        [
          "PMID",
          m.inputs.pmid &&
            h(
              "button",
              { type: "button", class: "btn quiet", style: { padding: "0", "min-height": "0" }, onclick: () => openPublication(m.inputs.pmid) },
              h("bdi", {}, m.inputs.pmid),
            ),
        ],
        [t("missions.topic"), m.inputs.topicId && topicName(m.inputs.topicId)],
        [t("missions.priority"), `${m.priority} / 10`],
        [t("missions.deadline"), `${num(m.deadlineMs / 1000)} s`],
        [t("missions.budget"), m.budgetUsd ? usd(m.budgetUsd) : t("missions.free")],
        [t("missions.cost"), m.costUsd ? usd(m.costUsd) : null],
        [t("missions.attempts"), `${m.attempts} / ${m.maxAttempts}`],
      ]),
    ),
    m.validation.length
      ? part(
          t("missions.validation"),
          h(
            "ul",
            { class: "small" },
            m.validation.map((v) => h("li", {}, has(`check.${v}`) ? t(`check.${v}`) : v)),
          ),
        )
      : null,
    m.attemptsLog.some((a) => a.error)
      ? part(
          t("missions.attempts"),
          h(
            "ul",
            { class: "log" },
            m.attemptsLog.map((a) =>
              h("li", {}, h("span", { class: "soft" }, time(a.startedAt)), h("span", {}, a.error ?? (a.outcome ? t(`attempt.${a.outcome}`) : "…"))),
            ),
          ),
        )
      : null,
    part(
      t("missions.log"),
      h(
        "ol",
        { class: "log" },
        m.log.map((l) =>
          h(
            "li",
            {},
            h("span", { class: "soft" }, time(l.at)),
            h(
              "span",
              {},
              has(`state.${l.action}`)
                ? t(`state.${l.action}`)
                : l.detail.tool
                  ? t(`tool.${l.detail.tool}`)
                  : l.detail.agentId
                    ? pick(agentOf(l.detail.agentId)?.name)
                    : has(`log.${l.action}`)
                      ? t(`log.${l.action}`)
                      : l.action,
            ),
          ),
        ),
      ),
    ),
    m.result
      ? part(
          t("missions.result"),
          h(
            "details",
            {},
            h("summary", { class: "soft small" }, "JSON"),
            h("pre", { class: "json", dir: "ltr" }, JSON.stringify(m.result, null, 1).slice(0, 20_000)),
          ),
        )
      : null,
    m.cycle.length > 1
      ? part(
          t("missions.cycle"),
          h(
            "ul",
            { class: "list" },
            m.cycle.map((x) =>
              h(
                "li",
                {},
                h(
                  "button",
                  { type: "button", class: "item", "aria-current": String(x.id === id), onclick: () => openMission(x.id) },
                  h("b", {}, missionName(x.type)),
                  h("span", { class: "soft" }, civName(x.civilizationId)),
                  h("span", { class: "end small" }, stateMark(x.state)),
                ),
              ),
            ),
          ),
        )
      : null,
  ]);
}
export { h, append, button, plural };
