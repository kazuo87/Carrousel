import { h, button } from "../lib/dom.js";
import { get, send } from "../lib/api.js";
import { t, has } from "../lib/i18n.js";
import { num, pct, dateTime } from "../lib/format.js";
import { app } from "../lib/app.js";
import { bars, civName, columns, head, mark, openEntity, openPublication, outcomeName, table, tabs, topicName } from "../lib/parts.js";

export function decisionRow(d) {
  const isPub = /^\d+$/.test(d.subject);
  const isEntity = d.subject.includes(":");
  const inner = [
    h("b", {}, `${has(`decision.${d.kind}`) ? t(`decision.${d.kind}`) : d.kind} : ${outcomeName(d.outcome)}`),
    h(
      "span",
      { class: "soft", dir: "auto", style: { "text-align": "start" } },
      d.title ?? (isEntity ? d.subject.split(":")[1] : d.topicId ? topicName(d.topicId) : d.subject === "-" ? "" : d.subject),
    ),
    h("span", { class: "end soft small" }, dateTime(d.at)),
  ];
  return h(
    "li",
    {},
    isPub || isEntity
      ? h("button", { type: "button", class: "item", onclick: () => (isPub ? openPublication(d.subject) : openEntity(d.subject)) }, inner)
      : h("div", { class: "item", style: { cursor: "default" } }, inner),
  );
}
/** Hypothèses et verdicts, échecs compris. */
function trials(list) {
  const score = (x) => (x ? num(x.ndcgAt5, 3) : "—");
  return h(
    "section",
    {},
    h("h2", {}, t("memory.experiments")),
    h("p", { class: "soft" }, t("memory.experimentsNote")),
    list.length
      ? table(
          [t("memory.hypothesis"), { text: t("memory.trial"), n: true }, { text: t("memory.reserved"), n: true }, t("memory.decision")],
          list.slice(0, 12).map((x) => ({
            cells: [
              x.hypothesis.origin === "feedback"
                ? t("memory.fromFeedback", { n: num(x.hypothesis.signals) })
                : t("memory.shift", {
                    criterion: t(`criterion.${x.hypothesis.criterion}`),
                    delta: `${x.hypothesis.delta > 0 ? "+" : "−"}${num(Math.abs(x.hypothesis.delta) * 100)}`,
                  }),
              score(x.development),
              score(x.holdout),
              h(
                "span",
                {},
                mark({ candidate: "ok", rejected: "bad", refused: "bad" }[x.status] ?? "hold", t(`experiment.${x.status}`)),
                x.reasons.length ? h("span", { class: "soft small" }, ` ${x.reasons.map((r) => t(`why.${r.code}`)).join(", ")}`) : null,
              ),
            ],
          })),
        )
      : h("p", { class: "soft" }, t("memory.experimentsNone")),
  );
}
const METRICS = ["precisionAt5", "recall", "ndcgAt5", "redundancyAt5"];

export default {
  on: /^(article\.|strategy\.|feedback\.|archive\.|discovery\.)/,
  async render() {
    const kind = app.params.kind ?? "";
    const [m, { experiments }, { decisions }] = await Promise.all([
      get("/api/memory"),
      get("/api/experiments"),
      get("/api/decisions", { kind, limit: Number(app.params.limit) || 30 }),
    ]);
    const act = async (path) => {
      const r = await send("POST", path);
      app.notify(r.ok ? t("common.done") : t("common.failed", { reason: r.error }));
      setTimeout(() => app.refresh(), 500);
    };
    const kinds = [
      "",
      "ranking",
      "screening",
      "claim",
      "verification",
      "publication",
      "human-review",
      "strategy",
      "sentence",
      "semantic",
      "cost-veto",
      "economy",
    ];
    return [
      head(t("nav.memory"), t("memory.lede")),
      h(
        "div",
        { class: "cols" },
        h(
          "section",
          {},
          h("h2", {}, t("memory.timeline")),
          columns(
            m.timeline.map((d) => ({ day: d.day, value: d.discovered ?? 0 })),
            { label: t("memory.timeline") },
          ),
        ),
        h(
          "section",
          {},
          h("h2", {}, t("memory.published")),
          columns(
            m.timeline.map((d) => ({ day: d.day, value: d.published ?? 0 })),
            { label: t("memory.published") },
          ),
        ),
      ),
      h(
        "div",
        { class: "split" },
        h(
          "section",
          {},
          h("h2", {}, t("memory.method")),
          h("p", { class: "soft" }, t("memory.methodLede", { records: num(m.corpus.records) })),
          table(
            [t("memory.method"), ...METRICS.map((x) => ({ text: t(`metric.${x}`), n: true })), ""],
            m.strategies.map((s) => ({
              cells: [
                h(
                  "span",
                  {},
                  t("memory.version", { n: s.version }),
                  h("br"),
                  mark({ active: "ok", candidate: "hold", rejected: "bad", archived: "" }[s.status], t(`strategy.${s.status}`)),
                ),
                ...METRICS.map((x) => pct(s.metrics?.[x])),
                ["candidate", "archived"].includes(s.status) ? button(t("memory.activate"), () => act(`/api/strategies/${s.id}/activate`)) : "",
              ],
            })),
          ),
          h(
            "div",
            { style: { "margin-top": "16px" } },
            button(t("memory.evaluate"), () => act("/api/strategies/evaluate"), { "data-key": "evaluate" }),
          ),
        ),
        h(
          "section",
          {},
          h("h2", {}, t("memory.feedback")),
          m.feedback.length
            ? bars(
                m.feedback.map((f) => ({
                  label: t({ useful: "carrousel.useful", irrelevant: "carrousel.irrelevant", error: "carrousel.mistake" }[f.kind]),
                  value: f.n,
                })),
              )
            : h("p", { class: "soft" }, t("memory.feedbackNone")),
        ),
      ),
      trials(experiments),
      h(
        "section",
        {},
        h("h2", {}, t("memory.decisions")),
        tabs(
          t("memory.decisions"),
          kinds.map((k) => [k, k ? t(`decision.${k}`) : t("common.all")]),
          kind,
          (k) => app.go("memory", { kind: k }),
        ),
        h("ul", { class: "list" }, decisions.map(decisionRow)),
        decisions.length >= (Number(app.params.limit) || 30)
          ? h(
              "div",
              { style: { "margin-top": "16px" } },
              button(t("common.more"), () => app.go("memory", { kind, limit: (Number(app.params.limit) || 30) + 60 })),
            )
          : null,
      ),
    ];
  },
};
export { civName };
