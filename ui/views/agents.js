import { h, button } from "../lib/dom.js";
import { get } from "../lib/api.js";
import { t, pick, plural } from "../lib/i18n.js";
import { num, ago, dateTime } from "../lib/format.js";
import { app } from "../lib/app.js";
import { civName, head, mark, missionName, openMission, portrait, stateMark } from "../lib/parts.js";

async function openAgent(a, c) {
  const { missions } = await get("/api/missions", { civilization: c.id, limit: 120 });
  const own = missions.filter((m) => m.agentId === a.id).slice(0, 12);
  app.inspect(pick(a.name), [
    h("p", { class: "soft" }, `${t(`agents.${a.kind}`)}, ${civName(c.id)}`),
    h("p", { style: { "margin-top": "10px" } }, pick(a.role)),
    h(
      "section",
      {},
      h("h3", {}, t("agents.tools")),
      h(
        "div",
        { class: "tags" },
        a.tools.map((x) => h("span", {}, t(`tool.${x}`))),
      ),
    ),
    h(
      "section",
      {},
      h("h3", {}, t("agents.missions")),
      h(
        "ul",
        { class: "list" },
        own.map((m) =>
          h(
            "li",
            {},
            h(
              "button",
              { type: "button", class: "item", onclick: () => openMission(m.id) },
              h("b", {}, missionName(m.type)),
              h("span", { class: "soft" }, dateTime(m.createdAt)),
              h("span", { class: "end small" }, stateMark(m.state)),
            ),
          ),
        ),
      ),
    ),
  ]);
}

export default {
  on: /^mission\.(running|completed|failed)/,
  render() {
    return [
      head(t("nav.agents"), t("agents.lede")),
      h(
        "ul",
        { class: "agents" },
        app.state.civilizations.map((c) =>
          h(
            "li",
            {},
            portrait(c.id, 84),
            h(
              "div",
              {},
              h("h2", {}, civName(c.id)),
              h("p", { class: "soft" }, pick(c.mission)),
              h(
                "div",
                { class: "crew" },
                c.agents.map((a) =>
                  h(
                    "button",
                    { type: "button", class: `agent ${a.kind === "agent" ? "ai" : ""}`, "data-key": a.id, onclick: () => openAgent(a, c) },
                    h("b", {}, pick(a.name), h("small", {}, t(`agents.${a.kind}`))),
                    h("p", {}, pick(a.role)),
                    h(
                      "span",
                      { class: "small" },
                      a.stats.running
                        ? mark("run", t("activity.working"))
                        : a.stats.total
                          ? `${plural("agents.done", a.stats.completed, num(a.stats.completed))}, ${ago(a.stats.lastAt)}`
                          : t("agents.none"),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ];
  },
};
