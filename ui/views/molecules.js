import { h, button, empty } from "../lib/dom.js";
import { get } from "../lib/api.js";
import { t } from "../lib/i18n.js";
import { num } from "../lib/format.js";
import { app } from "../lib/app.js";
import { compoundFacts, head, link, molecule, openEntity, openPublication } from "../lib/parts.js";

export default {
  on: /^(mission\.completed|mnemosyne)/,
  async render() {
    const [subs, targets] = await Promise.all([get("/api/atlas/entities", { type: "drug,peptide", limit: 120 }), get("/api/atlas/entities", { type: "target,protein", limit: 60 })]);
    if (!subs.total && !targets.total) return [head(t("nav.molecules"), t("molecules.lede")), empty(t("molecules.empty"))];
    const ordered = [...subs.entities].sort((a, b) => Number(b.hasStructure) - Number(a.hasStructure) || b.mentions - a.mentions);
    const chosen = ordered.find((e) => e.id === app.params.id) ?? ordered[0];
    const full = await Promise.all(ordered.slice(0, 60).map((e) => (e.hasStructure || e.id === chosen?.id ? get(`/api/atlas/entities/${encodeURIComponent(e.id)}`) : e)));
    const e = full.find((x) => x.id === chosen?.id);
    return [head(t("nav.molecules"), t("molecules.lede")),
      e ? h("section", { class: "mols" }, h("div", {}, e.attributes.structure ? molecule(e.attributes.structure, { className: "bigmol" }) : h("p", { class: "note" }, t(e.attributes.checkedAt ? "molecules.noStructure" : "molecules.pending"))),
        h("div", {}, h("h2", { style: { "font-size": "32px", "margin-bottom": "6px" } }, e.label), h("p", { class: "soft", style: { "margin-bottom": "18px" } }, t(`entity.${e.type}`)), e.attributes.compound ? compoundFacts(e.attributes.compound) : null,
          h("div", { class: "row", style: { margin: "18px 0" } }, button(t("molecules.inUniverse"), () => app.go("universe", { focus: e.id })), e.attributes.compound ? link(e.attributes.compound.url, "PubChem") : null),
          h("h3", {}, t("molecules.mentions")), h("ul", { class: "list", style: { "margin-top": "8px" } }, (e.history ?? []).slice(-5).reverse().map((p) => h("li", {}, h("button", { type: "button", class: "item", onclick: () => openPublication(p.pmid) }, h("span", { lang: "en", dir: "ltr", style: { "text-align": "start" } }, p.title))))))) : null,
      h("section", {}, h("h2", {}, t("molecules.substances")), h("div", { class: "grid" }, full.map((x) => h("button", { type: "button", class: "tile", "data-key": x.id, "aria-pressed": String(x.id === chosen?.id), onclick: () => app.go("molecules", { id: x.id }) }, x.attributes.structure ? molecule(x.attributes.structure) : null, h("b", {}, x.label), h("span", { class: "soft small" }, x.attributes.compound?.formula ? h("bdi", {}, x.attributes.compound.formula) : t(`entity.${x.type}`)))))),
      targets.total ? h("section", {}, h("h2", {}, t("molecules.targets")), h("div", { class: "grid" }, targets.entities.map((x) => h("button", { type: "button", class: "tile", onclick: () => openEntity(x.id) }, h("b", {}, x.label), h("span", { class: "soft small" }, x.attributes.protein ? `${num(x.attributes.protein.length)} aa, UniProt ${x.attributes.protein.accession}` : t(`entity.${x.type}`)))))) : null];
  },
};
