import { h } from "../lib/dom.js";
import { get, desktop } from "../lib/api.js";
import { t } from "../lib/i18n.js";
import { num, ago, bytes, time, seconds } from "../lib/format.js";
import { facts, head, link, mark, table } from "../lib/parts.js";

export default {
  on: /^(source\.|ai\.|council\.new-day)/,
  every: 15_000,
  async render() {
    const [s, d] = await Promise.all([get("/api/health"), desktop().status()]);
    const state = (x) =>
      !x.ok && !x.failed
        ? mark("", t("health.unused"))
        : (x.lastErrorAt ?? "") > (x.lastOkAt ?? "")
          ? mark("bad", t("health.down"))
          : mark("ok", t("health.ok"));
    const up = s.process.uptimeS;
    return [
      head(t("nav.health"), t("health.lede")),
      h(
        "section",
        {},
        h("h2", {}, t("health.sources")),
        table(
          [t("health.source"), t("missions.state"), t("health.lastOk"), { text: t("health.speed"), n: true }, t("health.lastError")],
          s.sources.map((x) => ({
            cells: [
              link(x.home, x.label),
              state(x),
              x.lastOkAt ? ago(x.lastOkAt) : t("common.never"),
              x.avgMs ? `${num(x.avgMs)} ms` : "—",
              x.lastErrorAt ? h("span", {}, ago(x.lastErrorAt), h("br"), h("span", { class: "soft small" }, x.lastError)) : t("common.none"),
            ],
          })),
        ),
      ),
      h(
        "div",
        { class: "cols" },
        h(
          "section",
          {},
          h("h2", {}, t("health.ai")),
          h(
            "p",
            {},
            s.ai.circuitOpenUntil
              ? mark("bad", t("ai.circuit", { time: time(s.ai.circuitOpenUntil) }))
              : mark({ ready: "ok", disabled: "", "no-credentials": "" }[s.ai.status] ?? "bad", t(`ai.${s.ai.status}`)),
          ),
        ),
        h(
          "section",
          {},
          h("h2", {}, t("health.engine")),
          facts([
            [t("health.uptime"), up < 5400 ? seconds(up) : `${num(up / 3600, 1)} h`],
            [t("health.memory"), bytes(s.process.memoryMb * 1048576)],
            [t("health.cycles"), num(s.scheduler?.runs)],
            [t("health.recovered"), num(s.engine.recovered.missions)],
          ]),
        ),
        h(
          "section",
          {},
          h("h2", {}, t("health.database")),
          h(
            "p",
            { style: { "margin-bottom": "10px" } },
            mark(s.database.integrity === "ok" ? "ok" : "bad", t(s.database.integrity === "ok" ? "health.integrity" : "health.integrityBad")),
          ),
          facts([
            [t("health.size"), bytes(s.database.bytes)],
            [t("health.schema"), num(s.database.version)],
          ]),
        ),
        h(
          "section",
          {},
          h("h2", {}, t("health.versions")),
          facts([
            ["Genesis", d.version],
            ["Electron", d.electron],
            ["Chromium", d.chrome],
            ["Node.js", d.node],
            ["", d.platform],
          ]),
        ),
      ),
    ];
  },
};
