/** Accueil : la lame vivante. Les organismes sont dans la toile, les noms sont de vrais liens. */
import { h, button } from "../lib/dom.js";
import { get, send } from "../lib/api.js";
import { t, plural } from "../lib/i18n.js";
import { num, usd, time } from "../lib/format.js";
import { app } from "../lib/app.js";
import { civName, figure, version, waitText } from "../lib/parts.js";

const HOME = {
  council: "council",
  discovery: "radar",
  molecularis: "molecules",
  clinica: "clinical",
  veritas: "evidence",
  scriptoria: "carrousel",
  visualis: "visual",
  mnemosyne: "universe",
};
let replaying = false;

async function replay(note) {
  if (replaying) return;
  replaying = true;
  const { events } = await get("/api/genesis/events", { limit: 400 });
  const list = events.reverse().filter((e) => e.type === "mission.created" || e.type === "article.published");
  for (const e of list) {
    if (app.view !== "genesis") break;
    note.textContent = t("genesis.replaying", { time: time(e.at) });
    if (e.type === "article.published") app.stage.ring("council", true);
    else app.stage.flight(e.civilizationId, e.targetId);
    await new Promise((r) => setTimeout(r, Math.min(160, 14_000 / list.length)));
  }
  replaying = false;
  note.textContent = "";
}

export default {
  on: /^(article\.|mission\.(completed|failed|paused)|council\.|civilization\.|treasury\.spent|settings)/,
  async render() {
    const s = app.state;
    const { articles } = await get("/api/articles", { status: "visible", limit: 1 });
    const labels = s.civilizations.map((c) =>
      h(
        "a",
        { class: "label", "data-civ": c.id, "data-key": `civ-${c.id}`, href: c.founding ? `#/${HOME[c.id]}` : `#/radar?topic=${c.id}` },
        civName(c.id),
        h("span", {}, c.activity === "idle" ? plural("civ.missions", c.stats.completed, num(c.stats.completed)) : t(`activity.${c.activity}`)),
      ),
    );
    const place = (positions) =>
      labels.forEach((el) => {
        const p = positions.get(el.dataset.civ);
        if (p) {
          el.style.left = `${p.x}px`;
          el.style.top = `${p.y + p.r * 1.06}px`;
        }
      });
    app.stage.onLayout = place;
    place(app.stage.homeLayout());
    const note = h("p", { class: "soft small", role: "status" });
    const next = s.scheduler?.nextRunAt;
    const latest = articles[0];
    const full = s.quota.maxToday && s.quota.publishedToday >= s.quota.maxToday;
    return [
      h(
        "div",
        { class: "genesis" },
        h("div", { class: "intro" }, h("h1", {}, "Genesis"), h("p", {}, t("genesis.lede"))),
        labels,
        h(
          "div",
          { class: "foot" },
          h(
            "div",
            { class: "figs" },
            s.settings.autoPublish || !s.counts.review
              ? figure(num(s.quota.publishedToday), [
                  plural("genesis.articles", s.quota.publishedToday),
                  " ",
                  s.quota.maxToday ? t("genesis.of", { max: num(s.quota.maxToday) }) : "",
                ])
              : figure(num(s.counts.review), h("a", { href: "#/carrousel?status=review" }, plural("genesis.review", s.counts.review))),
            figure(num(s.counts.publications), plural("genesis.read", s.counts.publications)),
            figure(num(s.counts.relations), plural("genesis.links", s.counts.relations)),
            figure(usd(s.treasury.spent.today), t("genesis.spent")),
          ),
          h(
            "div",
            { class: "side" },
            latest
              ? h("p", {}, h("span", { class: "soft small" }, t("genesis.latest")), h("a", { href: `#/carrousel?id=${latest.id}` }, version(latest).title))
              : h("p", {}, t("genesis.firstrun")),
            s.local.waiting ? h("p", { class: "small", style: { "margin-top": "8px" } }, waitText(s.local.waiting)) : null,
            // Première ouverture : la seule action qui change la qualité des articles.
            s.policy === "ZERO_API_STRICT" && !s.local.ready && !s.local.installing
              ? h("p", { style: { "margin-top": "8px" } }, h("a", { href: "#/settings" }, t("genesis.installModel")))
              : null,
            h(
              "p",
              { class: "soft small", style: { "margin-top": "8px" } },
              full ? t("genesis.quotaDone") : next ? t("genesis.next", { time: time(next) }) : t("genesis.paused"),
            ),
            note,
            h(
              "div",
              { class: "row" },
              s.counts.decisions ? button(t("genesis.replay"), () => replay(note), { class: "quiet", "data-key": "replay" }) : null,
              button(
                t("genesis.run"),
                async (e) => {
                  e.currentTarget.disabled = true;
                  await send("POST", "/api/run");
                  setTimeout(() => app.refresh(), 900);
                },
                { class: "main", "data-key": "run" },
              ),
            ),
          ),
        ),
      ),
    ];
  },
  leave() {
    app.stage.onLayout = null;
  },
};
