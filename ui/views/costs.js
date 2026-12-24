import { h, button, empty } from "../lib/dom.js";
import { get, desktop } from "../lib/api.js";
import { t, has, pick } from "../lib/i18n.js";
import { num, usd, dateTime, bytes, seconds } from "../lib/format.js";
import { app } from "../lib/app.js";
import { agentOf, bars, civName, columns, figure, head, mark, table } from "../lib/parts.js";

const gauge = (label, spent, cap) =>
  h(
    "section",
    {},
    h("h2", {}, label),
    h("div", { class: "fig" }, h("b", {}, usd(spent)), h("span", {}, t("costs.cap", { cap: usd(cap) }))),
    h(
      "div",
      { class: `meter ${spent >= cap ? "full" : ""}`, role: "meter", "aria-valuemin": 0, "aria-valuemax": cap, "aria-valuenow": spent, "aria-label": label },
      h("i", { style: { width: `${cap ? Math.min(100, (spent / cap) * 100) : 0}%` } }),
    ),
  );
const purpose = (p) => (has(`purpose.${p}`) ? t(`purpose.${p}`) : p);

const minutes = (ms) => (ms === null || ms === undefined ? "—" : ms < 1000 ? `${num(ms)} ms` : seconds(ms / 1000));
const KNOWN = ["source", "install", "local", "paid", "unapproved", "insecure"];

/** Tableau économique : ce qui est confirmé, estimé et inconnu reste séparé. */
function economy(e) {
  const { governor: g, funnel: f, total } = e;
  const zero = g.policy === "ZERO_API_STRICT";
  const energy = total.energyMeasuredWh ?? total.energyEstimatedWh;
  const agents = e.byAgent.filter((x) => x.durationMs > 0).slice(0, 10);
  const steps = [
    ["collected", f.collected],
    ["rejected", f.rejected],
    ["duplicates", f.duplicates],
    ["candidates", f.candidates],
    ["written", f.written],
    ["readyCount", f.ready],
    ["doubtful", f.doubtful],
    ["published", f.published],
  ];
  return [
    zero
      ? h("p", { class: "note", style: { "max-width": "640px", "margin-bottom": "30px" } }, h("b", {}, mark("ok", t("zero.on"))), h("br"), t("zero.lede"))
      : null,
    h(
      "div",
      { class: "figs" },
      figure(usd(total.apiUsd), h("span", {}, t("zero.apiCost"), h("br"), t("zero.confirmed", { n: num(g.paidCalls) }))),
      figure(
        `${num(e.localHours, 1)} h`,
        h("span", {}, t("zero.compute"), h("br"), t("zero.hours", { h: num(e.localHours, 1), max: num(app.state.settings.localMaxHoursPerDay, 1) })),
      ),
      figure(
        energy === null ? "—" : `${num(energy, energy < 10 ? 1 : 0)} Wh`,
        h(
          "span",
          {},
          t("zero.energy"),
          h("br"),
          t(total.energyMeasuredWh ? "resources.power" : energy === null ? "zero.energyUnknown" : "zero.energyEstimated"),
        ),
      ),
      figure(f.minutesPerArticle ? seconds(f.minutesPerArticle * 60) : "—", h("span", {}, t("zero.time"), h("br"), t("zero.timeNote"))),
    ),
    h(
      "div",
      { class: "split" },
      h("section", {}, h("h2", {}, t("zero.funnel")), bars(steps.map(([k, value]) => ({ label: t(`zero.${k}`), value })))),
      h(
        "section",
        {},
        h("h2", {}, t("zero.models")),
        e.byModel.length
          ? table(
              [
                t("costs.model"),
                { text: t("zero.runs"), n: true },
                { text: t("zero.duration"), n: true },
                { text: t("costs.tokensOut"), n: true },
                { text: t("zero.memory"), n: true },
              ],
              e.byModel.map((m) => ({
                cells: [h("bdi", {}, m.id), num(m.operations), minutes(m.durationMs), num(m.outputTokens), m.ramMb ? bytes(m.ramMb * 1048576) : "—"],
              })),
            )
          : h("p", { class: "soft" }, t("zero.noModels")),
      ),
    ),
    h(
      "div",
      { class: "split" },
      h(
        "section",
        {},
        h("h2", {}, t("zero.agents")),
        table(
          [
            t("zero.agent"),
            { text: t("zero.runs"), n: true },
            { text: t("zero.duration"), n: true },
            { text: t("zero.failures"), n: true },
            { text: t("costs.amount"), n: true },
          ],
          agents.map((x) => ({
            cells: [
              h("span", {}, pick(agentOf(x.id)?.name) || x.id, " ", h("span", { class: "soft small" }, civName(x.id.split(".")[0]))),
              num(x.operations),
              minutes(x.durationMs),
              num(x.unsuccessful),
              usd(x.apiUsd),
            ],
          })),
        ),
      ),
      h(
        "section",
        {},
        h("h2", {}, t("zero.network")),
        h("p", { class: "soft" }, t("zero.networkNote")),
        table(
          [t("zero.host"), "", { text: t("costs.requests"), n: true }],
          g.egress.map((x) => ({
            cells: [
              h(
                "span",
                {},
                h("bdi", {}, x.host),
                h("br"),
                h("span", { class: "soft small" }, KNOWN.includes(x.purpose) ? t(`zero.purpose.${x.purpose}`) : x.purpose),
              ),
              mark(x.allowed ? "ok" : "bad", t(x.allowed ? "zero.allowed" : "zero.refused")),
              num(x.calls),
            ],
          })),
        ),
      ),
    ),
    h(
      "div",
      { class: "row", style: { "margin-bottom": "30px" } },
      button(
        t("zero.export"),
        async () => {
          const r = await desktop().exportLedger();
          if (r.error !== "cancelled") app.notify(r.ok ? t("zero.exported", { n: num(r.operations) }) : t("common.failed", { reason: r.error }));
        },
        { "data-key": "export" },
      ),
      h("span", { class: "soft small" }, t("zero.revenue")),
    ),
  ];
}

export default {
  on: /^(treasury\.|article\.|local\.)/,
  async render() {
    const [c, e] = await Promise.all([get("/api/treasury"), get("/api/economy")]);
    const paid = c.calls.length > 0 || e.governor.policy !== "ZERO_API_STRICT";
    return [head(t("nav.costs"), t(paid && e.governor.policy !== "ZERO_API_STRICT" ? "costs.lede" : "zero.lede")), economy(e), paid ? spending(c) : null];
  },
};

/** Dépenses d'API : montré seulement si une politique payante a servi un jour. */
function spending(c) {
  const used = c.calls.length > 0;
  return [
    h("h2", { style: { "margin-bottom": "20px" } }, t("zero.paid")),
    h("div", { class: "cols" }, gauge(t("costs.today"), c.spent.today, c.limits.daily), gauge(t("costs.month"), c.spent.month, c.limits.monthly)),
    used
      ? [
          h(
            "div",
            { class: "figs" },
            figure(c.perArticle === null ? "—" : usd(c.perArticle), t("costs.perArticle")),
            figure(usd(c.failed.usd), t("costs.failed")),
          ),
          h(
            "div",
            { class: "split" },
            h(
              "section",
              {},
              h("h2", {}, t("costs.byDay")),
              columns(
                c.byDay.map((d) => ({ day: d.day, value: d.usd })),
                { label: t("costs.byDay"), format: usd },
              ),
            ),
            h(
              "section",
              {},
              h("h2", {}, t("costs.byPurpose")),
              table(
                [t("costs.purpose"), { text: t("costs.requests"), n: true }, { text: t("costs.amount"), n: true }],
                c.byPurpose.map((p) => ({
                  cells: [h("span", {}, purpose(p.purpose), h("br"), h("span", { class: "soft small" }, p.model)), num(p.calls), usd(p.usd)],
                })),
              ),
            ),
          ),
          h(
            "section",
            {},
            h("h2", {}, t("costs.calls")),
            table(
              [
                t("missions.when"),
                t("costs.purpose"),
                t("costs.model"),
                { text: t("costs.tokensIn"), n: true },
                { text: t("costs.tokensOut"), n: true },
                { text: t("costs.amount"), n: true },
                "",
              ],
              c.calls.map((x) => ({
                cells: [
                  dateTime(x.at),
                  `${purpose(x.purpose)}, ${civName(x.civilization_id)}`,
                  x.model,
                  num(x.input_tokens),
                  num(x.output_tokens),
                  usd(x.cost_usd ?? x.reserved_usd),
                  x.status === "ok" ? mark("ok", "") : mark("bad", x.estimated ? t("costs.estimated") : ""),
                ],
              })),
            ),
          ),
        ]
      : empty(t("costs.none")),
    h("p", { class: "soft small" }, t("costs.note")),
  ];
}
