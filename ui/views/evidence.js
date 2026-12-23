/** Laboratoire des preuves : affirmation à gauche, phrase exacte de la source à droite. */
import { h, button, empty } from "../lib/dom.js";
import { get } from "../lib/api.js";
import { t } from "../lib/i18n.js";
import { num, dateTime } from "../lib/format.js";
import { app } from "../lib/app.js";
import { head, mark, openPublication, verdictMark, version } from "../lib/parts.js";

const plain = (s) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[“”«»]/g, '"')
    .replace(/[’‘]/g, "'")
    .replace(/[−–—]/g, "-");
/** Place les citations dans le texte d'origine. Les espaces du résumé peuvent différer de ceux de la citation. */
function annotate(text, claims) {
  const flat = [];
  let out = "";
  // Les étiquettes de section (« RESULTS: ») ne font pas partie des phrases citées.
  const labels = [...text.matchAll(/(?:^|\n)[A-Z][A-Z &/,-]{3,40}: /g)].map((m) => [m.index + (m[0][0] === "\n" ? 1 : 0), m.index + m[0].length]);
  for (let i = 0; i < text.length; i++) {
    if (labels.some(([a, b]) => i >= a && i < b)) continue;
    const c = /\s/.test(text[i]) ? " " : plain(text[i]);
    if (c === " " && out.endsWith(" ")) continue;
    for (const x of c) {
      out += x;
      flat.push(i);
    }
  }
  const spans = claims
    .flatMap((c, i) => {
      const q = plain(c.quote ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^["'.… ]+|["'.… ]+$/g, "");
      const at = q.length > 11 ? out.indexOf(q) : -1;
      return at < 0 ? [] : [{ i, from: flat[at], to: (flat[at + q.length - 1] ?? text.length - 1) + 1 }];
    })
    .sort((a, b) => a.from - b.from || b.to - a.to);
  const nodes = [];
  let at = 0;
  for (const s of spans) {
    if (s.from < at) {
      nodes
        .filter((n) => n.dataset)
        .at(-1)
        ?.setAttribute("data-also", s.i);
      continue;
    }
    nodes.push(text.slice(at, s.from), h("mark", { "data-claim": s.i }, text.slice(s.from, s.to)));
    at = s.to;
  }
  return [...nodes, text.slice(at)];
}

export default {
  on: /^(article\.|veritas\.)/,
  async render() {
    const { articles } = await get("/api/articles", { status: "all", limit: 60 });
    const checked = articles.filter((a) => a.origin !== "import");
    if (!checked.length) return [head(t("nav.evidence"), t("evidence.lede")), empty(t("evidence.empty"))];
    const a = await get(`/api/articles/${app.params.id ?? checked[0].id}`);
    const v = version(a);
    const source = h(
      "div",
      { class: "src", lang: "en" },
      annotate(a.publication?.abstract ?? "", a.claims).reduce(
        (ps, n) => {
          if (typeof n !== "string") {
            ps.at(-1).append(n);
            return ps;
          }
          n.split("\n").forEach((x, i) => {
            if (i) ps.push(h("p"));
            ps.at(-1).append(x);
          });
          return ps;
        },
        [h("p")],
      ),
    );
    const show = (i, btn) => {
      source.querySelectorAll("mark").forEach((m) => m.classList.toggle("on", m.dataset.claim === String(i) || m.dataset.also === String(i)));
      btn
        .closest("ul")
        .querySelectorAll("button")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      source.querySelector("mark.on")?.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    const SEV = { critical: "bad", major: "hold", minor: "" };
    const issues = a.verification?.issues ?? [];
    return [
      head(t("nav.evidence"), t("evidence.lede")),
      h(
        "div",
        { class: "row", style: { "margin-bottom": "24px" } },
        h(
          "label",
          { style: { flex: "1 1 420px", "max-width": "760px" } },
          h("span", { class: "soft" }, t("evidence.choose")),
          h(
            "select",
            { "data-key": "article", onchange: (e) => app.go("evidence", { id: e.target.value }) },
            checked.map((x) => h("option", { value: x.id, selected: x.id === a.id }, `${version(x).title} (${dateTime(x.createdAt)})`)),
          ),
        ),
      ),
      h("h2", { lang: v.lang, style: { "max-width": "34ch", "font-size": "28px", "margin-bottom": "10px" } }, v.title),
      h(
        "div",
        { class: "row", style: { "margin-bottom": "28px" } },
        verdictMark(a.verdict),
        Object.values(a.verification?.stats?.numbers ?? {}).length
          ? h("span", { class: "soft" }, t("evidence.checked", { n: num(Object.values(a.verification.stats.numbers).reduce((n, x) => n + x.checked, 0)) }))
          : null,
        button(t("carrousel.source"), () => openPublication(a.source.pmid), { class: "quiet" }),
        a.status !== "review" ? button(t("radar.open"), () => app.go("carrousel", { id: a.id }), { class: "quiet" }) : null,
      ),
      h(
        "div",
        { class: "proof" },
        h(
          "section",
          {},
          h("h2", {}, t("evidence.claims")),
          a.claims.length
            ? [
                h("p", { class: "soft" }, t("evidence.select")),
                h(
                  "ul",
                  { class: "list" },
                  a.claims.map((c, i) =>
                    h(
                      "li",
                      {},
                      h(
                        "button",
                        { type: "button", class: "item", "aria-pressed": "false", "data-key": `claim-${i}`, onclick: (e) => show(i, e.currentTarget) },
                        h("span", { class: "soft" }, t(`kind.${c.kind}`)),
                        h("span", { lang: "en", dir: "ltr", style: { "text-align": "start", "grid-column": 1 } }, c.statement),
                        h("span", { class: "end" }, mark(c.support === "supported" ? "ok" : "bad", "")),
                      ),
                    ),
                  ),
                ),
              ]
            : empty(t("evidence.none")),
        ),
        h("section", {}, h("h2", {}, t("evidence.sourceText")), source),
      ),
      h(
        "section",
        {},
        h("h2", {}, t("evidence.issues")),
        issues.length
          ? h(
              "ul",
              { class: "list" },
              issues.map((i) =>
                h(
                  "li",
                  { style: { padding: "11px 0" } },
                  mark(SEV[i.severity], `${t(`severity.${i.severity}`)}${i.lang && i.lang !== "all" ? `, ${t(`lang.${i.lang}`)}` : ""}`),
                  h("p", {}, `${t(`issue.${i.code}`)}${i.value ? ` : ${i.value}` : ""}`),
                  i.excerpt || i.statement ? h("p", { class: "soft small", dir: "auto" }, i.excerpt ? `« ${i.excerpt} »` : "", i.statement ?? "") : null,
                ),
              ),
            )
          : h("p", {}, mark("ok", t("evidence.noIssues"))),
      ),
    ];
  },
};
