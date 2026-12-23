/** Radar : angle = sujet, distance au centre = note. Tout point est une publication lue. */
import { h, empty } from "../lib/dom.js";
import { get } from "../lib/api.js";
import { t, pick, plural } from "../lib/i18n.js";
import { pct, date } from "../lib/format.js";
import { app } from "../lib/app.js";
import { head, openPublication, outcomeName, studyName, tabs, topicName } from "../lib/parts.js";

const R = 330;
const C = 400;
const spread = (id) => {
  let x = 0;
  for (const c of id) x = (x * 31 + c.charCodeAt(0)) % 9973;
  return x / 9973;
};

export default {
  on: /^(discovery\.|watch\.|article\.)/,
  async render() {
    const days = Number(app.params.days) || 14;
    const topics = [
      ...app.state.topics.filter((x) => x.enabled).map((x) => ({ id: x.id, name: pick(x.label) })),
      ...app.state.civilizations.filter((c) => !c.founding).map((c) => ({ id: c.id, name: c.name })),
    ];
    const all = (await get("/api/radar", { days, limit: 400 })).publications;
    const only = app.params.topic;
    const list = only ? all.filter((p) => p.topicId === only) : all;
    const threshold = app.state.strategy.params.thresholds.total;
    const slice = (Math.PI * 2) / topics.length;
    const pos = (p) => {
      const i = topics.findIndex((x) => x.id === p.topicId);
      if (i < 0) return null;
      const a = -Math.PI / 2 + (i + 0.12 + 0.76 * spread(p.pmid)) * slice;
      const r = R * (1 - Math.max(0, Math.min(0.97, p.score)));
      return [C + Math.cos(a) * r, C + Math.sin(a) * r];
    };
    const kind = (p) => (p.articleStatus === "published" ? "published" : p.outcome === "accepted" ? "accepted" : "rejected");
    const dot = (k) =>
      k === "published"
        ? [h("circle", { r: 10, fill: "none", stroke: "var(--accent)", "stroke-width": 2.2 }), h("circle", { r: 5.5, fill: "var(--accent)" })]
        : k === "accepted"
          ? h("circle", { r: 6.5, fill: "var(--ink)" })
          : h("circle", { r: 4.5, fill: "none", stroke: "var(--soft)", "stroke-width": 1.8 });
    const key = (k) => h("span", {}, h("svg", { width: 20, height: 20, viewBox: "-13 -13 26 26" }, dot(k)), t(`radar.${k}`));
    const chart = h(
      "svg",
      { viewBox: "-120 -40 1040 880", role: "img", "aria-label": t("nav.radar") },
      [0.2, 0.4, 0.6, 0.8].map((s) => [
        h("circle", { class: "ringline", cx: C, cy: C, r: R * (1 - s) }),
        h("text", { x: C + 5, y: C - R * (1 - s) - 4, "font-size": 18 }, pct(s)),
      ]),
      h("circle", { class: "ringline", cx: C, cy: C, r: R }),
      h("circle", { class: "ringline th", cx: C, cy: C, r: R * (1 - threshold) }),
      topics.map((x, i) => {
        const a = -Math.PI / 2 + i * slice;
        const m = a + slice / 2;
        const lx = C + Math.cos(m) * (R + 22);
        const words = x.name.split(" ");
        const half = Math.ceil(words.length / 2);
        const lines = x.name.length > 17 ? [words.slice(0, half).join(" "), words.slice(half).join(" ")] : [x.name];
        const side = Math.abs(Math.cos(m)) < 0.25 ? "middle" : Math.cos(m) > 0 !== (document.documentElement.dir === "rtl") ? "start" : "end";
        return [
          h("line", { class: "ringline", x1: C, y1: C, x2: C + Math.cos(a) * R, y2: C + Math.sin(a) * R }),
          h(
            "text",
            {
              x: lx,
              y: C + Math.sin(m) * (R + 22) + (Math.sin(m) < 0 ? -(lines.length - 1) * 23 : 14),
              "text-anchor": side,
              "font-size": 21,
              style: { fill: "var(--ink)" },
            },
            lines.map((l, k) => h("tspan", { x: lx, dy: k ? 24 : 0 }, l)),
          ),
        ];
      }),
      [...list].reverse().map((p) => {
        const at = pos(p);
        return (
          at &&
          h(
            "g",
            {
              class: "dot",
              transform: `translate(${at.map((n) => n.toFixed(1)).join(" ")})`,
              "data-tip": `${pct(p.score)} · ${p.title}`,
              onclick: () => openPublication(p.pmid),
            },
            h("circle", { r: 15, fill: "transparent" }),
            dot(kind(p)),
          )
        );
      }),
    );
    return [
      head(t("nav.radar"), t("radar.lede")),
      tabs(
        t("radar.days"),
        [
          [7, plural("radar.nDays", 7)],
          [14, plural("radar.nDays", 14)],
          [60, plural("radar.nDays", 60)],
          [365, plural("radar.nDays", 365)],
        ],
        days,
        (d) => app.go("radar", { ...app.params, days: d }),
      ),
      only ? h("p", { style: { "margin-bottom": "16px" } }, `${topicName(only)} `, h("a", { href: "#/radar" }, t("carrousel.allTopics"))) : null,
      list.length
        ? h(
            "div",
            { class: "radar" },
            h("div", {}, chart, h("div", { class: "legend" }, ["published", "accepted", "rejected"].map(key))),
            h(
              "section",
              {},
              h("h2", {}, t("radar.best")),
              h(
                "ul",
                { class: "list" },
                list
                  .slice(0, 14)
                  .map((p) =>
                    h(
                      "li",
                      {},
                      h(
                        "button",
                        { type: "button", class: "item", "data-key": `pub-${p.pmid}`, onclick: () => openPublication(p.pmid) },
                        h("b", { lang: "en", dir: "ltr", style: { "text-align": "start" } }, p.title),
                        h(
                          "span",
                          { class: "soft" },
                          `${studyName(p.studyType)}, ${kind(p) === "published" ? t("outcome.published") : outcomeName(p.outcome)}, ${date(p.publishedOn)}`,
                        ),
                        h("span", { class: "end" }, pct(p.score)),
                      ),
                    ),
                  ),
              ),
            ),
          )
        : empty(t("radar.empty")),
    ];
  },
};
