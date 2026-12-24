import { h, button } from "../lib/dom.js";
import { get, send, desktop } from "../lib/api.js";
import { t } from "../lib/i18n.js";
import { num, ago, bytes, time, seconds } from "../lib/format.js";
import { app } from "../lib/app.js";
import { facts, head, link, mark, table, waitText } from "../lib/parts.js";

const mb = (n) => bytes(n * 1048576);
/** Ce que l'ordinateur dit de lui-même. Ce qu'il tait est écrit, pas deviné. */
function computer(r) {
  const none = h("span", { class: "soft" }, t("resources.unknown"));
  const gpu = r?.gpu.filter((g) => !g.virtual) ?? [];
  return h(
    "section",
    {},
    h("h2", {}, t("resources.title")),
    r
      ? facts([
          [
            t("resources.cpu"),
            h(
              "span",
              {},
              h("bdi", {}, r.cpu.name),
              h("br"),
              h("span", { class: "soft small" }, t("resources.cores", { cores: r.cpu.cores ?? "?", threads: r.cpu.threads })),
            ),
          ],
          [t("resources.ram"), t("resources.ofFree", { free: mb(r.ram.freeMb), total: mb(r.ram.totalMb) })],
          [
            t("resources.gpu"),
            gpu.length
              ? h(
                  "span",
                  {},
                  gpu.map((g) => h("p", {}, h("bdi", {}, g.name), g.vramMb ? `, ${mb(g.vramMb)}` : "")),
                )
              : none,
          ],
          [t("resources.disk"), r.disk ? t("resources.ofFree", { free: mb(r.disk.freeMb), total: mb(r.disk.totalMb) }) : none],
          [t("resources.battery"), r.battery ? `${num(r.battery.charge)} %` : null],
          [t("resources.temperature"), r.temperatureC ? `${num(r.temperatureC, 1)} °C` : none],
          [t("resources.power"), r.energy.watts ? `${num(r.energy.watts, 1)} W` : none],
        ])
      : h("p", { class: "soft" }, t("resources.none")),
    h(
      "div",
      { style: { "margin-top": "16px" } },
      button(
        t("resources.scan"),
        async () => {
          await send("POST", "/api/resources/scan");
          app.notify(t("common.done"));
        },
        { "data-key": "scan" },
      ),
    ),
  );
}

export default {
  on: /^(source\.|ai\.|council\.new-day|resources\.|local\.)/,
  every: 15_000,
  async render() {
    const [s, d, { resources: r }] = await Promise.all([get("/api/health"), desktop().status(), get("/api/economy", { days: 1 })]);
    const l = app.state.local;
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
      computer(r),
      h(
        "div",
        { class: "cols" },
        h(
          "section",
          {},
          h("h2", {}, t("local.title")),
          h(
            "p",
            { style: { "margin-bottom": "22px" } },
            !l.enabled
              ? mark("", t("local.off"))
              : l.ready
                ? mark(l.running ? "run" : "ok", t(l.running ? "local.running" : "local.ready", { model: l.model }))
                : mark("hold", t("local.absent")),
            l.waiting ? h("p", { class: "small", style: { "margin-top": "8px" } }, mark("hold", waitText(l.waiting))) : null,
          ),
          h("h2", { style: { "margin-bottom": "14px" } }, t("health.ai")),
          h(
            "p",
            {},
            s.ai.circuitOpenUntil
              ? mark("bad", t("ai.circuit", { time: time(s.ai.circuitOpenUntil) }))
              : mark({ ready: "ok", disabled: "", "no-credentials": "", "zero-policy": "" }[s.ai.status] ?? "bad", t(`ai.${s.ai.status}`)),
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
