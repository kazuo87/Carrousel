import { h, button, empty } from "../lib/dom.js";
import { get } from "../lib/api.js";
import { t } from "../lib/i18n.js";
import { num, date } from "../lib/format.js";
import { app } from "../lib/app.js";
import { compoundFacts, head, link, molecule, openEntity, openPublication, studyName, table } from "../lib/parts.js";

/** Deux molécules côte à côte : propriétés mesurées, meilleure preuve lue, cibles et maladies de chacune. */
function comparison(a, b) {
  const c = (e, k, digits = 1) => {
    const v = e.attributes.compound?.[k];
    return v === null || v === undefined ? "—" : typeof v === "number" ? num(v, digits) : h("bdi", {}, v);
  };
  const best = (e) => {
    const p = [...e.history].sort((x, y) => y.level - x.level)[0];
    return p ? `${studyName(p.studyType)}, ${date(p.publishedOn)}` : "—";
  };
  const linked = (e, types) => [...new Set(e.relations.filter((r) => types.includes(r.other.type)).map((r) => r.other.label))].join(", ") || "—";
  const row = (label, f) => ({ cells: [h("span", { class: "soft" }, label), f(a), f(b)] });
  return h(
    "section",
    {},
    h("h2", {}, t("molecules.compare")),
    table(
      ["", a.label, b.label],
      [
        row(t("visual.structure"), (e) => (e.attributes.structure ? h("div", { style: { width: "190px" } }, molecule(e.attributes.structure)) : "—")),
        row(t("molecules.formula"), (e) => c(e, "formula")),
        row(t("molecules.weight"), (e) => (e.attributes.compound?.weight ? `${c(e, "weight")} g/mol` : "—")),
        row(t("molecules.xlogp"), (e) => c(e, "xlogp")),
        row(t("molecules.tpsa"), (e) => c(e, "tpsa")),
        row(t("molecules.mentions"), (e) => num(e.history.length)),
        row(t("molecules.best"), best),
        row(t("family.disease"), (e) => linked(e, ["disease"])),
        row(t("clinical.approvals"), (e) => linked(e, ["approval"])),
      ],
    ),
  );
}

export default {
  on: /^(mission\.completed|mnemosyne)/,
  async render() {
    const [subs, targets] = await Promise.all([
      get("/api/atlas/entities", { type: "drug,peptide", limit: 120 }),
      get("/api/atlas/entities", { type: "target,protein", limit: 60 }),
    ]);
    if (!subs.total && !targets.total) return [head(t("nav.molecules"), t("molecules.lede")), empty(t("molecules.empty"))];
    const ordered = [...subs.entities].sort((a, b) => Number(b.hasStructure) - Number(a.hasStructure) || b.mentions - a.mentions);
    const chosen = ordered.find((e) => e.id === app.params.id) ?? ordered[0];
    const full = await Promise.all(
      ordered.slice(0, 60).map((e) => (e.hasStructure || e.id === chosen?.id ? get(`/api/atlas/entities/${encodeURIComponent(e.id)}`) : e)),
    );
    const e = full.find((x) => x.id === chosen?.id);
    const other =
      app.params.vs && app.params.vs !== chosen?.id ? await get(`/api/atlas/entities/${encodeURIComponent(app.params.vs)}`).catch(() => null) : null;
    return [
      head(t("nav.molecules"), t("molecules.lede")),
      e
        ? h(
            "section",
            { class: "mols" },
            h(
              "div",
              {},
              e.attributes.structure
                ? molecule(e.attributes.structure, { className: "bigmol" })
                : h("p", { class: "note" }, t(e.attributes.checkedAt ? "molecules.noStructure" : "molecules.pending")),
            ),
            h(
              "div",
              {},
              h("h2", { style: { "font-size": "32px", "margin-bottom": "6px" } }, e.label),
              h("p", { class: "soft", style: { "margin-bottom": "18px" } }, t(`entity.${e.type}`)),
              e.attributes.compound ? compoundFacts(e.attributes.compound) : null,
              h(
                "div",
                { class: "row", style: { margin: "18px 0" } },
                button(t("molecules.inUniverse"), () => app.go("universe", { focus: e.id })),
                e.attributes.compound ? link(e.attributes.compound.url, "PubChem") : null,
                h(
                  "select",
                  {
                    "aria-label": t("molecules.compare"),
                    "data-key": "vs",
                    style: { width: "auto" },
                    onchange: (x) => app.go("molecules", { id: e.id, vs: x.target.value }),
                  },
                  h("option", { value: "" }, `${t("molecules.compare")}…`),
                  ordered.filter((x) => x.id !== e.id).map((x) => h("option", { value: x.id, selected: x.id === other?.id }, x.label)),
                ),
              ),
              h("h3", {}, t("molecules.mentions")),
              h(
                "ul",
                { class: "list", style: { "margin-top": "8px" } },
                (e.history ?? [])
                  .slice(-5)
                  .reverse()
                  .map((p) =>
                    h(
                      "li",
                      {},
                      h(
                        "button",
                        { type: "button", class: "item", onclick: () => openPublication(p.pmid) },
                        h("span", { lang: "en", dir: "ltr", style: { "text-align": "start" } }, p.title),
                      ),
                    ),
                  ),
              ),
            ),
          )
        : null,
      e && other ? comparison(e, other) : null,
      h(
        "section",
        {},
        h("h2", {}, t("molecules.substances")),
        h(
          "div",
          { class: "grid" },
          full.map((x) =>
            h(
              "button",
              {
                type: "button",
                class: "tile",
                "data-key": x.id,
                "aria-pressed": String(x.id === chosen?.id),
                onclick: () => app.go("molecules", { id: x.id }),
              },
              x.attributes.structure ? molecule(x.attributes.structure) : null,
              h("b", {}, x.label),
              h("span", { class: "soft small" }, x.attributes.compound?.formula ? h("bdi", {}, x.attributes.compound.formula) : t(`entity.${x.type}`)),
            ),
          ),
        ),
      ),
      targets.total
        ? h(
            "section",
            {},
            h("h2", {}, t("molecules.targets")),
            h(
              "div",
              { class: "grid" },
              targets.entities.map((x) =>
                h(
                  "button",
                  { type: "button", class: "tile", onclick: () => openEntity(x.id) },
                  h("b", {}, x.label),
                  h(
                    "span",
                    { class: "soft small" },
                    x.attributes.protein ? `${num(x.attributes.protein.length)} aa, UniProt ${x.attributes.protein.accession}` : t(`entity.${x.type}`),
                  ),
                ),
              ),
            ),
          )
        : null,
    ];
  },
};
