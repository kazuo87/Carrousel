/** Chef d'orchestre : routage, navigation, recherche, inspecteur, événements du moteur. */
import { h, fill, button, empty } from "./lib/dom.js";
import { get, send } from "./lib/api.js";
import { t, setLang, has } from "./lib/i18n.js";
import { setZone } from "./lib/format.js";
import { app } from "./lib/app.js";
import { Stage } from "./lib/stage.js";
import { civ, installTips, openEntity, portrait, topicName, version } from "./lib/parts.js";
import genesis from "./views/genesis.js";
import council from "./views/council.js";
import radar from "./views/radar.js";
import carrousel from "./views/carrousel.js";
import molecules from "./views/molecules.js";
import clinical from "./views/clinical.js";
import evidence from "./views/evidence.js";
import visual from "./views/visual.js";
import universe from "./views/universe.js";
import agents from "./views/agents.js";
import missions from "./views/missions.js";
import memory from "./views/memory.js";
import costs from "./views/costs.js";
import health from "./views/health.js";
import settings from "./views/settings.js";

const VIEWS = { genesis, council, radar, carrousel, molecules, clinical, evidence, visual, universe, agents, missions, memory, costs, health, settings };
const FIELD = {
  council: "council",
  radar: "discovery",
  carrousel: "scriptoria",
  molecules: "molecularis",
  clinical: "clinica",
  evidence: "veritas",
  visual: "visualis",
  universe: "mnemosyne",
  memory: "mnemosyne",
};
const RAIL = [
  ["genesis"],
  ["council", "radar", "carrousel", "molecules", "clinical", "evidence", "visual", "universe"],
  ["agents", "missions", "memory", "costs", "health", "settings"],
];
const $ = (id) => document.getElementById(id);
const main = $("main");
let turn = 0;
let timer = null;
let every = null;
let returnFocus = null;

/* ------------------------------------------------- Routage ------------------------------------------------- */
function parse() {
  const [name, query] = location.hash.replace(/^#\/?/, "").split("?");
  return { view: VIEWS[name] ? name : "genesis", params: Object.fromEntries(new URLSearchParams(query)) };
}
app.go = (view, params = {}) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  const next = `#/${view}${q.size ? `?${q}` : ""}`;
  if (location.hash === next) app.refresh();
  else location.hash = next;
};

async function render({ enter }) {
  const mine = ++turn;
  const { view } = app;
  let nodes;
  try {
    nodes = await VIEWS[view].render();
  } catch (err) {
    console.warn(`vue ${view} : ${err.message}`);
    nodes = [
      empty(
        t("common.error", { message: err.message }),
        button(t("common.retry"), () => app.refresh(), { class: "main" }),
      ),
    ];
  }
  if (mine !== turn) return; // une autre vue a été demandée entre-temps
  main.classList.toggle("enter", enter);
  fill(main, nodes);
  if (enter) {
    main.scrollTop = 0;
    app.stage.setScroll(0);
  }
}

async function route() {
  if (!app.state) return; // le démarrage appelle route() dès que le moteur a répondu
  const { view, params } = parse();
  const changed = view !== app.view || !main.childElementCount;
  if (changed) VIEWS[app.view]?.leave?.();
  Object.assign(app, { view, params });
  document.body.dataset.field = FIELD[view] ?? "genesis";
  document.title = `${t(`nav.${view}`)} · CARROUSEL GENESIS`;
  app.stage.show(view, FIELD[view] ?? null);
  drawRail();
  if (changed) app.inspect(null);
  clearInterval(every);
  if (VIEWS[view].every) every = setInterval(() => app.refresh(), VIEWS[view].every);
  await render({ enter: changed });
  if (changed && document.activeElement?.closest("#rail")) main.focus({ preventScroll: true });
}

/** Relit l'état puis redessine : une vue ne montre jamais des chiffres plus anciens que son dernier rafraîchissement. */
app.refresh = async () => {
  clearTimeout(timer);
  timer = null;
  await app.reload().catch(() => {});
  if (!app.state) return; // page quittée avant la première réponse du moteur
  if (!document.hidden) await render({ enter: false });
};
const later = (ms) => {
  timer ??= setTimeout(app.refresh, ms);
};

app.reload = async () => {
  app.state = await get("/api/genesis/state");
  setZone(app.state.settings.timeZone);
  document.body.classList.toggle("still", app.state.settings.reducedMotion);
  setTheme(app.state.settings.appearance);
  app.stage.setReduced(app.state.settings.reducedMotion);
  app.stage.setCivilizations(app.state.civilizations);
  drawRail();
};

const daylight = matchMedia("(prefers-color-scheme: light)");
function setTheme(choice) {
  const light = choice === "light" || (choice === "system" && daylight.matches);
  document.body.classList.toggle("light", light);
  app.stage.setLight(light);
}
daylight.addEventListener("change", () => app.state && setTheme(app.state.settings.appearance));

app.setLanguage = async (l) => {
  await send("PATCH", "/api/settings", { interfaceLanguage: l });
  setLang(l);
  app.stage.layout();
  drawShell();
  await app.reload();
  route();
};

/* ----------------------------------------------- Navigation ----------------------------------------------- */
function drawShell() {
  document.querySelector(".skip").textContent = t("nav.skip");
  $("rail").setAttribute("aria-label", t("nav.main"));
  $("search").setAttribute("aria-label", t("search.open"));
}
function drawRail() {
  if (!app.state) return;
  const item = (v) =>
    h(
      "a",
      { href: `#/${v}`, "aria-current": v === app.view ? "page" : null, "data-key": `nav-${v}`, title: t(`nav.${v}`) },
      FIELD[v] && RAIL[1].includes(v) ? portrait(FIELD[v], 30) : h("i"),
      h("span", {}, t(`nav.${v}`), v === "council" && app.state.counts.review ? h("b", { class: "count" }, app.state.counts.review) : null),
    );
  fill(
    $("rail"),
    h("span", { class: "word", dir: "ltr" }, "Carrousel"),
    h(
      "button",
      { type: "button", class: "seek", "data-key": "seek", onclick: openSearch },
      t("search.open"),
      h("span", { class: "small", dir: "ltr" }, "Ctrl K"),
    ),
    RAIL.map((g, i) => [i ? h("hr") : null, g.map(item)]),
  );
}

/* ------------------------------------------- Inspecteur et avis ------------------------------------------- */
app.inspect = (title, nodes) => {
  const box = $("inspector");
  if (!title) {
    box.hidden = true;
    document.body.classList.remove("inspecting");
    returnFocus?.focus?.({ preventScroll: true });
    returnFocus = null;
    return;
  }
  if (box.hidden) returnFocus = document.activeElement;
  box.hidden = false;
  document.body.classList.add("inspecting");
  box.setAttribute("aria-label", title);
  const shut = button("×", () => app.inspect(null), { class: "shut", "aria-label": t("common.close"), "data-key": "shut" });
  box.replaceChildren();
  box.append(shut, h("h2", { dir: "auto" }, title), ...nodes.flat(3).filter((n) => n !== null && n !== undefined && n !== false));
  box.scrollTop = 0;
  shut.focus({ preventScroll: true });
};
app.notify = (text, action) => {
  const el = h("div", {}, text, action ? [" ", action] : null);
  $("notice").append(el);
  while ($("notice").childElementCount > 3) $("notice").firstChild.remove();
  setTimeout(() => el.remove(), 6500);
};

/* ----------------------------------------------- Recherche ----------------------------------------------- */
function openSearch() {
  const box = $("search");
  const hits = h("div", { class: "hits" });
  let wait = null;
  let seq = 0;
  const close = (fn) => () => {
    box.close();
    fn();
  };
  const row = (title, sub, fn, extra = {}) =>
    h("li", {}, h("button", { type: "button", class: "item", onclick: close(fn) }, h("b", extra, title), sub ? h("span", { class: "soft" }, sub) : null));
  const look = async (q) => {
    const mine = ++seq;
    const low = q.toLowerCase();
    const views = Object.keys(VIEWS).filter((v) => !q || t(`nav.${v}`).toLowerCase().includes(low));
    const [a, e] =
      q.length > 1
        ? await Promise.all([get("/api/articles", { q, limit: 6 }), get("/api/atlas/entities", { q, limit: 8 })])
        : [{ articles: [] }, { entities: [] }];
    if (mine !== seq) return;
    const group = (title, rows) => (rows.length ? [h("h3", {}, title), h("ul", {}, rows)] : null);
    fill(
      hits,
      group(
        t("search.articles"),
        a.articles.map((x) => row(version(x).title, topicName(x.topic?.id), () => app.go("carrousel", { id: x.id }))),
      ),
      group(
        t("search.entities"),
        e.entities.map((x) => row(x.label, t(`entity.${x.type}`), () => openEntity(x.id))),
      ),
      group(
        t("search.views"),
        views.map((v) => row(t(`nav.${v}`), null, () => app.go(v))),
      ),
      !a.articles.length && !e.entities.length && !views.length ? h("p", { class: "empty" }, t("search.none", { q })) : null,
    );
  };
  const input = h("input", {
    type: "search",
    id: "q",
    placeholder: t("search.placeholder"),
    "aria-label": t("search.placeholder"),
    oninput: () => {
      clearTimeout(wait);
      wait = setTimeout(() => look(input.value.trim()), 130);
    },
  });
  box.replaceChildren(input, hits);
  box.onkeydown = (e) => {
    if (!["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) return;
    const list = [...hits.querySelectorAll("button")];
    const i = list.indexOf(document.activeElement);
    if (e.key === "Enter") {
      if (i < 0) {
        e.preventDefault();
        list[0]?.click();
      }
      return;
    }
    e.preventDefault();
    const next = i + (e.key === "ArrowDown" ? 1 : -1);
    (next < 0 ? input : list[Math.min(next, list.length - 1)])?.focus();
  };
  box.showModal();
  look("");
}
$("search").addEventListener("click", (e) => {
  if (e.target === $("search")) $("search").close();
});

/* ------------------------------------------- Événements du moteur ------------------------------------------- */
function onEvent({ type, event }) {
  if (type !== "genesis") return;
  const e = event;
  if (e.type === "mission.created") app.stage.flight(e.civilizationId, e.targetId);
  if (e.type === "mission.completed") app.stage.ring(e.civilizationId);
  const c = civ(e.civilizationId);
  if (c && e.type === "mission.running") app.stage.bodies.get(c.id).activity = "working";
  if (e.type === "article.published") {
    app.stage.ring("council", true);
    app.notify(t("event.article.published"), h("a", { href: `#/carrousel?id=${e.payload.articleId}` }, t("radar.open")));
  } else if (e.type === "article.review") app.notify(t("event.article.review"), h("a", { href: "#/council" }, t("nav.council")));
  else if (has(`event.${e.type}`)) app.notify(t(`event.${e.type}`), e.type === "ai.account" ? h("a", { href: "#/settings" }, t("nav.settings")) : null);
  if (VIEWS[app.view].on?.test(e.type)) later(1100);
}

main.addEventListener("scroll", () => app.stage?.setScroll(main.scrollTop), { passive: true });
addEventListener("hashchange", route);
addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (!$("search").open) openSearch();
    return;
  }
  if (e.key === "Escape" && !$("search").open && !$("inspector").hidden) app.inspect(null);
  else if (!e.target.closest("input, select, textarea, [role=radiogroup], #graph, dialog")) VIEWS[app.view].keys?.(e);
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && app.state) later(50);
});

/* ------------------------------------------------ Démarrage ------------------------------------------------ */
async function boot() {
  app.stage = new Stage($("stage"));
  installTips();
  for (let attempt = 0; ; attempt++) {
    try {
      app.state = await get("/api/genesis/state");
      break;
    } catch (err) {
      if (attempt > 80) {
        fill(main, empty(t("common.error", { message: err.message })));
        return;
      }
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  setLang(app.state.settings.interfaceLanguage);
  drawShell();
  await app.reload();
  window.genesis.onEvent(onEvent);
  window.genesis.onEngineState((s) => {
    if (s === "crashed") app.notify(t("engine.crashed"));
    if (s === "running") later(300);
  });
  await route();
  setInterval(() => {
    if (!document.hidden) app.reload().catch(() => {});
  }, 30_000);
}
boot();
