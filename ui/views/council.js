import { h, button, empty } from "../lib/dom.js";
import { get, send } from "../lib/api.js";
import { t, pick } from "../lib/i18n.js";
import { num, usd, dateTime } from "../lib/format.js";
import { app } from "../lib/app.js";
import { civName, gateMark, head, mark, outcomeName, portrait, topicName, version } from "../lib/parts.js";
import { decisionRow } from "./memory.js";

const act = async (method, path, body) => {
  const r = await send(method, path, body);
  app.notify(r.ok ? t("common.done") : t("common.failed", { reason: outcomeName(r.error ?? r.errors?.join(", ") ?? r.status) }));
  app.refresh();
  return r;
};
const KIND = { working: "run", queued: "", blocked: "hold", idle: "ok", suspended: "bad" };

function civRow(c) {
  const remove = button(
    t("council.remove"),
    () => {
      if (remove.dataset.sure) return act("DELETE", `/api/civilizations/${c.id}`);
      remove.dataset.sure = "1";
      remove.textContent = t("council.removeSure");
    },
    { class: "quiet" },
  );
  const budget = h("input", {
    type: "number",
    min: 0,
    max: 1000,
    step: 0.5,
    value: c.dailyBudgetUsd ?? "",
    placeholder: t("council.noBudget"),
    "aria-label": `${t("council.budget")}, ${c.name}`,
    "data-key": `budget-${c.id}`,
    style: { width: "205px" },
    onchange: (e) => act("PATCH", `/api/civilizations/${c.id}`, { dailyBudgetUsd: e.target.value === "" ? null : Number(e.target.value) }),
  });
  return h(
    "li",
    {},
    portrait(c.id, 58),
    h(
      "div",
      {},
      h("h3", {}, civName(c.id)),
      h("p", { class: "soft small" }, pick(c.mission)),
      h("p", { class: "small" }, mark(KIND[c.activity], `${t(`activity.${c.activity}`)}${c.spentToday ? `, ${usd(c.spentToday)}` : ""}`)),
    ),
    h(
      "div",
      { class: "row", style: { "justify-content": "end" } },
      c.tools.some((x) => x.endsWith(".generate")) ? budget : null,
      !c.founding ? [button(t("council.scan"), () => act("POST", `/api/civilizations/${c.id}/scan`)), remove] : null,
      button(
        t(c.status === "active" ? "council.suspend" : "council.activate"),
        () => act("PATCH", `/api/civilizations/${c.id}`, { status: c.status === "active" ? "suspended" : "active" }),
        { "data-key": `toggle-${c.id}` },
      ),
    ),
  );
}

function foundForm() {
  const field = (id, props = {}) => h("label", {}, h("span", {}, t(`council.${id}`)), h("input", { name: id, id: `found-${id}`, ...props }));
  const error = h("p", { class: "small", role: "alert" });
  return h(
    "form",
    {
      class: "form",
      onsubmit: async (e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.target));
        const r = await send("POST", "/api/civilizations", {
          name: v.name,
          mission: v.mission,
          query: v.query,
          keywords: v.keywords
            .split(/[,،;]/)
            .map((x) => x.trim())
            .filter(Boolean),
          cadenceHours: Number(v.cadence),
          hue: Math.floor(Math.random() * 360),
        });
        if (!r.ok) {
          error.textContent = t("council.invalid", {
            fields: (r.errors ?? [])
              .map((x) => ({ name: t("council.name"), keywords: t("council.keywords"), query: t("council.query"), cadenceHours: t("council.cadence") })[x] ?? x)
              .join(" ; "),
          });
          return;
        }
        app.notify(t("common.done"));
        await send("POST", `/api/civilizations/${r.id}/scan`);
        app.refresh();
      },
    },
    field("name", { required: true, maxlength: 40 }),
    field("mission", { maxlength: 200 }),
    field("keywords", { required: true, dir: "ltr" }),
    field("query", { dir: "ltr" }),
    field("cadence", { type: "number", min: 1, max: 168, value: 12, required: true }),
    error,
    h("div", {}, h("button", { class: "btn main" }, t("council.create"))),
  );
}

export default {
  on: /^(article\.|civilization\.|council\.|mission\.(completed|paused|failed))/,
  async render() {
    const s = app.state;
    const [{ articles: review, total: waiting }, { decisions }] = await Promise.all([
      get("/api/articles", { status: "review", limit: 6 }),
      get("/api/decisions", { civilization: "council", limit: 8 }),
    ]);
    const cap = s.settings.maxPerTopicPerDay;
    return [
      head(t("nav.council"), t("council.lede")),
      h(
        "div",
        { class: "split" },
        h(
          "section",
          {},
          h("h2", {}, t("council.review")),
          review.length
            ? h(
                "ul",
                { class: "list" },
                review.map((a) =>
                  h(
                    "li",
                    { style: { padding: "14px 0" } },
                    h("h3", { lang: version(a).lang }, version(a).title),
                    h("p", { class: "soft small" }, `${topicName(a.topic.id)}, ${dateTime(a.createdAt)}`),
                    a.gate ? h("p", { class: "small", style: { "margin-top": "4px" } }, gateMark(a.gate)) : null,
                    h(
                      "ul",
                      { class: "small", style: { margin: "6px 0 10px" } },
                      a.verification.issues
                        .filter((i) => i.severity !== "minor")
                        .slice(0, 3)
                        .map((i) => h("li", {}, mark(i.severity === "critical" ? "bad" : "hold", `${t(`issue.${i.code}`)}${i.value ? ` (${i.value})` : ""}`))),
                    ),
                    h(
                      "div",
                      { class: "row" },
                      button(t("radar.open"), () => app.go("carrousel", { id: a.id, status: "review" })),
                      button(t("carrousel.proof"), () => app.go("evidence", { id: a.id })),
                      button(t("council.publish"), () => act("POST", `/api/articles/${a.id}/decision`, { action: "publish" })),
                      button(t("council.withdraw"), () => act("POST", `/api/articles/${a.id}/decision`, { action: "withdraw" }), { class: "quiet" }),
                    ),
                  ),
                ),
              )
            : empty(t("council.reviewNone")),
          waiting > review.length
            ? h(
                "div",
                { style: { "margin-top": "14px" } },
                button(t("review.more", { n: num(waiting) }), () => app.go("carrousel", { status: "review" })),
              )
            : null,
        ),
        h(
          "section",
          {},
          h("h2", {}, t("council.quotas")),
          h("p", { class: "soft small" }, t("council.quotaNote")),
          h(
            "ul",
            { class: "slots" },
            s.topics
              .filter((x) => x.enabled)
              .map((x) => {
                const n = s.quota.counts[x.id] ?? 0;
                return h(
                  "li",
                  {},
                  h("span", {}, pick(x.label)),
                  cap && cap <= 10
                    ? h(
                        "span",
                        { class: "dots", role: "img", "aria-label": `${n} / ${cap}` },
                        Array.from({ length: cap }, (_, i) => h("i", { class: i < n ? "on" : "" })),
                      )
                    : h("span", {}, cap ? `${num(n)} / ${num(cap)}` : num(n)),
                );
              }),
          ),
        ),
      ),
      h("section", {}, h("h2", {}, t("council.civs")), h("ul", { class: "list civs" }, s.civilizations.map(civRow))),
      h(
        "div",
        { class: "split" },
        h("section", {}, h("h2", {}, t("council.found")), h("p", { class: "soft" }, t("council.foundLede")), foundForm()),
        h("section", {}, h("h2", {}, t("council.decisions")), h("ul", { class: "list" }, decisions.map(decisionRow))),
      ),
    ];
  },
};
