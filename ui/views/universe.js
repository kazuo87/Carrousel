import { h, button, empty } from "../lib/dom.js";
import { get } from "../lib/api.js";
import { t } from "../lib/i18n.js";
import { app } from "../lib/app.js";
import { FAMILIES, head, openEntity, tabs } from "../lib/parts.js";
import { Graph, drawShape } from "../lib/graph.js";

let graph = null;
const swatch = (f) => {
  const c = h("canvas", { width: 36, height: 36, style: { width: "18px", height: "18px" }, "aria-hidden": "true" });
  const g = c.getContext("2d");
  g.translate(18, 18);
  drawShape(g, f, 12);
  g.fillStyle = getComputedStyle(document.body).getPropertyValue(FAMILIES[f][0]);
  g.fill();
  return c;
};

export default {
  async render() {
    graph?.destroy();
    graph = null;
    const { focus, perspective = "mechanism" } = app.params;
    const data = await get("/api/atlas/graph", { focus, perspective: focus ? "all" : perspective });
    if (!data.nodes.length) return [head(t("nav.universe"), t("universe.lede")), empty(t("universe.empty"))];
    const canvas = h("canvas", { id: "graph", tabindex: 0, role: "application", "aria-label": t("universe.help") });
    requestAnimationFrame(() => {
      graph = new Graph(canvas, data, { reduced: app.stage.reduced, onopen: (id) => openEntity(id) });
    });
    const families = Object.keys(FAMILIES).filter((f) => graphHas(data, f));
    return [
      h(
        "div",
        { class: "universe" },
        canvas,
        head(t("nav.universe"), t("universe.lede")),
        h(
          "div",
          { class: "tools" },
          focus
            ? button(t("universe.reset"), () => app.go("universe", {}))
            : tabs(
                t("universe.perspective"),
                ["mechanism", "evidence", "actors", "all"].map((p) => [p, t(`universe.${p}`)]),
                perspective,
                (p) => app.go("universe", { perspective: p }),
              ),
        ),
        h(
          "div",
          { class: "legend" },
          families.map((f) => h("span", {}, swatch(f), t(`family.${f}`))),
        ),
      ),
    ];
  },
  leave() {
    graph?.destroy();
    graph = null;
  },
};
const TYPES = {
  molecule: ["drug", "peptide"],
  protein: ["target", "protein"],
  disease: ["disease"],
  evidence: ["publication", "trial", "approval"],
  actor: ["researcher", "institution", "company"],
};
const graphHas = (d, f) => d.nodes.some((n) => TYPES[f].includes(n.type));
