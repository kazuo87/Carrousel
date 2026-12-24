import { h, empty } from "../lib/dom.js";
import { get } from "../lib/api.js";
import { t } from "../lib/i18n.js";
import { app } from "../lib/app.js";
import { head, imageCaption, link, molecule, openEntity, openPublication, pairChart, tabs, version } from "../lib/parts.js";

export default {
  on: /^article\./,
  async render() {
    const kind = app.params.kind ?? "conceptual";
    const note = { conceptual: "visual.conceptualNote", data: "visual.dataNote", structure: "visual.structureNote", original: "visual.originalNote" }[kind];
    let items = [];
    if (kind === "structure") {
      const { entities } = await get("/api/atlas/entities", { type: "drug,peptide", limit: 100 });
      const full = await Promise.all(
        entities
          .filter((e) => e.hasStructure)
          .slice(0, 30)
          .map((e) => get(`/api/atlas/entities/${encodeURIComponent(e.id)}`)),
      );
      items = full.map((e) =>
        h(
          "figure",
          {},
          h("div", { class: "frame" }, molecule(e.attributes.structure)),
          h(
            "figcaption",
            {},
            h(
              "b",
              {},
              h(
                "a",
                {
                  href: "#",
                  onclick: (x) => {
                    x.preventDefault();
                    openEntity(e.id);
                  },
                },
                e.label,
              ),
            ),
            h("span", { class: "soft" }, "PubChem CID ", h("bdi", {}, e.attributes.compound.cid)),
          ),
        ),
      );
    } else {
      const { articles } = await get("/api/articles", { status: "visible", limit: 60 });
      if (kind === "conceptual")
        items = articles
          .filter((a) => a.image)
          .map((a) =>
            h(
              "figure",
              {},
              h(
                "a",
                { href: `#/carrousel?id=${a.id}` },
                h("img", { src: a.image.url, alt: a.image.alts?.[document.documentElement.lang] ?? a.image.alt ?? "", loading: "lazy" }),
              ),
              h(
                "figcaption",
                {},
                h("b", { lang: version(a).lang }, version(a).title),
                h(
                  "span",
                  { class: "soft" },
                  `${a.image.nature === "structure" ? imageCaption(a.image) : t("visual.conceptual")}. ${t("visual.by", { provider: a.image.provider === "atelier" ? t("visual.atelier") : a.image.provider })}`,
                ),
              ),
            ),
          );
      if (kind === "data")
        items = articles.flatMap((a) =>
          (a.figures ?? []).slice(0, 1).map((f) =>
            h(
              "figure",
              {},
              h("div", { class: "frame", style: { "aspect-ratio": "auto" } }, pairChart(f)),
              h(
                "figcaption",
                {},
                h(
                  "a",
                  {
                    href: "#",
                    onclick: (e) => {
                      e.preventDefault();
                      openPublication(a.source.pmid);
                    },
                  },
                  `PMID ${a.source.pmid}`,
                ),
              ),
            ),
          ),
        );
      if (kind === "original")
        items = articles
          .filter((a) => a.source?.doi)
          .slice(0, 40)
          .map((a) =>
            h("p", { class: "trial" }, h("b", { lang: "en", dir: "ltr" }, a.source.title), h("br"), link(`https://doi.org/${a.source.doi}`, a.source.doi)),
          );
    }
    return [
      head(t("nav.visual"), t("visual.lede")),
      tabs(
        t("nav.visual"),
        ["conceptual", "data", "structure", "original"].map((k) => [k, t(`visual.${k}`)]),
        kind,
        (k) => app.go("visual", { kind: k }),
      ),
      h("p", { class: "soft", style: { margin: "-6px 0 24px", "max-width": "64ch" } }, t(note)),
      items.length ? h("div", { class: "gallery" }, items) : empty(t("visual.empty")),
    ];
  },
};
