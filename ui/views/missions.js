/** Partition : une portée par civilisation, une note par mission, un trait par cycle. */
import { h, empty } from "../lib/dom.js";
import { get } from "../lib/api.js";
import { t } from "../lib/i18n.js";
import { num, time, dateTime, usd } from "../lib/format.js";
import { app } from "../lib/app.js";
import { civName, head, missionName, openMission, stateMark, table, tabs, topicName } from "../lib/parts.js";

const PER = 12;
function score(missions) {
  const cycles = [
    ...Map.groupBy(
      missions.filter((m) => m.cycleId),
      (m) => m.cycleId,
    ).values(),
  ]
    .slice(0, PER)
    .map((c) => [...c].reverse())
    .reverse();
  if (!cycles.length) return null;
  const civs = app.state.civilizations.filter((c) => c.founding || cycles.some((x) => x.some((m) => m.civilizationId === c.id)));
  const rtl = document.documentElement.dir === "rtl";
  const L = 128;
  const row = 64;
  const W = 1180;
  const H = civs.length * row + 34;
  const step = (W - L - 20) / Math.max(cycles.length, 4);
  const mx = (x) => (rtl ? W - x : x);
  const y = (id) => 14 + row * (civs.findIndex((c) => c.id === id) + 0.5);
  const line = (k) => (k - 2) * 8;
  const svg = h(
    "svg",
    { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": t("missions.lede") },
    civs.map((c) => [
      [0, 1, 2, 3, 4].map((k) => h("line", { class: "stave", x1: mx(L), x2: mx(W - 6), y1: y(c.id) + line(k), y2: y(c.id) + line(k) })),
      h("text", { class: "name", x: mx(0), y: y(c.id) + 5, "text-anchor": "start" }, civName(c.id)),
    ]),
    cycles.map((ms, i) => {
      const x0 = L + 14 + i * step;
      const gap = (step - 26) / Math.max(ms.length - 1, 12);
      const pts = ms.map((m, k) => [mx(x0 + k * gap), y(m.civilizationId) + line((k * 2) % 5)]);
      const flow = h("polyline", { class: "flow", points: pts.map((p) => p.map((n) => n.toFixed(1)).join()).join(" ") });
      return h(
        "g",
        { onpointerenter: () => flow.classList.add("on"), onpointerleave: () => flow.classList.remove("on") },
        h("rect", { x: Math.min(mx(x0 - 10), mx(x0 + step - 16)), y: 0, width: step - 6, height: H, fill: "transparent" }),
        flow,
        ms.map((m, k) =>
          h("ellipse", {
            class: `n ${["FAILED", "REJECTED"].includes(m.state) ? "fail" : m.state === "COMPLETED" ? "" : "wait"}`,
            cx: pts[k][0],
            cy: pts[k][1],
            rx: 5.4,
            ry: 4,
            transform: `rotate(-20 ${pts[k][0]} ${pts[k][1]})`,
            "data-tip": `${missionName(m.type)}, ${t(`state.${m.state}`)}`,
            onclick: () => openMission(m.id),
          }),
        ),
        h("text", { x: mx(x0), y: H - 4, "font-size": 13, "text-anchor": "start" }, time(ms[0].createdAt)),
      );
    }),
  );
  return h("section", { class: "score wrap" }, svg);
}

export default {
  on: /^mission\./,
  async render() {
    const filter = app.params.state ?? "active";
    const [recent, list] = await Promise.all([
      get("/api/missions", { limit: 260 }),
      get("/api/missions", { state: filter === "all" ? "" : filter, limit: 80 }),
    ]);
    const c = app.state.missions;
    const sum = (...k) => k.reduce((n, x) => n + (c[x] ?? 0), 0);
    const option = (id, label, n) => [id, `${label} (${num(n)})`];
    return [
      head(t("nav.missions"), t("missions.lede")),
      score(recent.missions),
      tabs(
        t("missions.state"),
        [
          option("active", t("missions.active"), sum("QUEUED", "RUNNING", "VALIDATING", "RETRYING", "PAUSED")),
          option("PAUSED", t("state.PAUSED"), sum("PAUSED")),
          option("FAILED", t("state.FAILED"), sum("FAILED")),
          option("COMPLETED", t("state.COMPLETED"), sum("COMPLETED")),
          option("all", t("missions.recent"), recent.total),
        ],
        filter,
        (x) => app.go("missions", { state: x }),
      ),
      list.missions.length
        ? table(
            [t("missions.mission"), t("missions.agent"), t("missions.topic"), t("missions.when"), { text: t("missions.cost"), n: true }, t("missions.state")],
            list.missions.map((m) => ({
              id: m.id,
              cells: [
                missionName(m.type),
                civName(m.civilizationId),
                m.inputs.topicId ? topicName(m.inputs.topicId) : "",
                dateTime(m.createdAt),
                m.costUsd ? usd(m.costUsd) : "",
                stateMark(m.state),
              ],
            })),
            (r) => openMission(r.id),
          )
        : empty(t("missions.none")),
    ];
  },
};
