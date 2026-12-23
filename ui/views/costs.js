import { h, empty } from "../lib/dom.js";
import { get } from "../lib/api.js";
import { t, has } from "../lib/i18n.js";
import { num, usd, dateTime } from "../lib/format.js";
import { civName, columns, figure, head, mark, table } from "../lib/parts.js";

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

export default {
  on: /^treasury\./,
  async render() {
    const c = await get("/api/treasury");
    const used = c.calls.length > 0;
    return [
      head(t("nav.costs"), t("costs.lede")),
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
  },
};
