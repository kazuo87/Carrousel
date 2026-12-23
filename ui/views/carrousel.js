/** Carrousel : lecture sur champ clair. L'article suit toujours la langue de l'interface. */
import { h, button, empty } from "../lib/dom.js";
import { get, send } from "../lib/api.js";
import { t, pick, plural } from "../lib/i18n.js";
import { num, date, dateTime } from "../lib/format.js";
import { app } from "../lib/app.js";
import { facts, head, link, pairChart, studyName, topicName, verdictMark, version } from "../lib/parts.js";

function article(a) {
  const v = version(a);
  const src = a.source ?? {};
  const rtl = v.lang === "ar" ? "rtl" : "ltr";
  // Extrait sans IA : seul le corps cite l'anglais, titres et repères restent dans la langue choisie.
  const quoted = a.bodyLanguage && a.bodyLanguage !== v.lang;
  const body = quoted ? { lang: a.bodyLanguage, dir: "ltr", class: "orig" } : {};
  const feedback = async (kind) => {
    await send("POST", `/api/articles/${a.id}/feedback`, { kind });
    app.notify(t("carrousel.thanks"));
  };
  return h(
    "article",
    { class: "art" },
    h(
      "header",
      {},
      a.image
        ? h(
            "figure",
            {},
            h("img", { src: a.image.url, alt: a.image.alts?.[v.lang] ?? a.image.alt ?? "" }),
            h("figcaption", {}, `${t("visual.conceptual")}. ${t("visual.conceptualNote")}`),
          )
        : h("div"),
      h(
        "div",
        { lang: v.lang, dir: rtl },
        h("p", { class: "soft", lang: document.documentElement.lang }, topicName(a.topic?.id)),
        h("h1", {}, v.title),
        v.dek ? h("p", { class: "dek" }, v.dek) : null,
        h("p", { class: "soft small" }, [dateTime(a.createdAt), src.journalAbbrev || src.journal].filter(Boolean).join(" · ")),
      ),
    ),
    h(
      "div",
      {},
      a.status === "retracted" ? h("p", { class: "note bad" }, t("carrousel.retracted")) : null,
      !v.exact ? h("p", { class: "note" }, t("carrousel.noLang", { lang: t(`lang.${v.lang}`) })) : null,
      quoted ? h("p", { class: "note" }, t("carrousel.extract")) : null,
      a.origin === "import" ? h("p", { class: "note" }, t("carrousel.imported")) : null,
      h(
        "div",
        { class: "prose", lang: v.lang, dir: rtl },
        h("p", { class: "lead", ...body }, v.summary),
        (v.sections ?? []).map((s) => [
          h("h2", {}, s.heading),
          String(s.content)
            .split(/\n+/)
            .map((p) => h("p", body, p)),
        ]),
      ),
      a.figures?.length
        ? h(
            "section",
            { style: { "margin-top": "36px" } },
            h("h2", {}, t("clinical.comparisons")),
            h("p", { class: "soft" }, t("visual.dataNote")),
            a.figures.slice(0, 2).map(pairChart),
          )
        : null,
      h(
        "div",
        { class: "row", style: { "margin-top": "36px" } },
        button(t("carrousel.useful"), () => feedback("useful")),
        button(t("carrousel.irrelevant"), () => feedback("irrelevant")),
        button(t("carrousel.mistake"), () => feedback("error"), { class: "quiet" }),
      ),
      h("p", { class: "soft small", style: { "margin-top": "16px" } }, t("carrousel.caution")),
    ),
    h(
      "aside",
      {},
      v.keyPoints?.length
        ? h(
            "div",
            {},
            h("h3", {}, t("carrousel.key")),
            h(
              "ul",
              { lang: v.lang, dir: rtl },
              v.keyPoints.map((k) => h("li", body, k)),
            ),
          )
        : null,
      h(
        "div",
        {},
        h("h3", { style: { "margin-bottom": "8px" } }, t("carrousel.source")),
        h("p", { lang: "en", dir: "ltr", style: { "text-align": "start", "margin-bottom": "12px" } }, src.title),
        facts([
          [t("carrousel.journal"), src.journalAbbrev || src.journal],
          [t("carrousel.authors"), src.authors?.length ? `${src.authors.slice(0, 3).join(", ")}${src.authors.length > 3 ? " et al." : ""}` : null],
          [t("carrousel.study"), a.study && studyName(a.study.type)],
          [t("carrousel.sample"), a.study?.sample && num(a.study.sample)],
          [t("carrousel.publishedOn"), date(src.pubDate)],
          [t("carrousel.indexedOn"), date(src.entrezDate)],
          ["PMID", src.pmid && link(`https://pubmed.ncbi.nlm.nih.gov/${src.pmid}/`, src.pmid)],
          ["DOI", src.doi && link(`https://doi.org/${src.doi}`, src.doi)],
        ]),
      ),
      a.verdict && a.origin !== "import"
        ? h(
            "div",
            {},
            h("p", {}, verdictMark(a.verdict)),
            h(
              "p",
              { class: "soft small", style: { margin: "6px 0 12px" } },
              `${a.generator?.startsWith("claude:") ? `${t("carrousel.writtenBy", { model: a.generator.slice(7) })}. ` : ""}${t("carrousel.abstractOnly")}`,
            ),
            button(t("carrousel.proof"), () => app.go("evidence", { id: a.id })),
          )
        : null,
      v.tags?.length
        ? h(
            "div",
            { class: "tags", lang: v.lang },
            v.tags.map((x) => h("span", {}, x)),
          )
        : null,
    ),
  );
}

export default {
  on: /^article\./,
  async render() {
    const { topic, q, id } = app.params;
    const { articles, total } = await get("/api/articles", { topic, q, limit: 40 });
    const current = id ? await get(`/api/articles/${id}`).catch(() => articles[0]) : articles[0];
    const go = (x) => app.go("carrousel", { topic, q, id: x });
    const i = articles.findIndex((a) => a.id === current?.id);
    const present = new Set(articles.map((a) => a.topic?.id));
    const strip = h(
      "div",
      { class: "strip", "data-scroll": "strip", role: "list" },
      articles.map((a) =>
        h(
          "button",
          { type: "button", "data-key": `art-${a.id}`, "aria-current": a.id === current?.id ? "true" : null, onclick: () => go(a.id) },
          a.image ? h("img", { src: a.image.url, alt: "", loading: "lazy" }) : null,
          h("span", { lang: version(a).lang }, version(a).title),
        ),
      ),
    );
    requestAnimationFrame(() => strip.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" }));
    return [
      head(t("nav.carrousel"), t("carrousel.lede")),
      h(
        "div",
        { class: "row", style: { "margin-bottom": "18px" } },
        h(
          "select",
          {
            "aria-label": t("carrousel.filter"),
            "data-key": "topic",
            style: { width: "auto", "max-width": "280px" },
            onchange: (e) => app.go("carrousel", { topic: e.target.value, q }),
          },
          h("option", { value: "" }, t("carrousel.allTopics")),
          app.state.topics.map((x) => h("option", { value: x.id, selected: x.id === topic }, pick(x.label))),
          app.state.civilizations.filter((c) => !c.founding).map((c) => h("option", { value: c.id, selected: c.id === topic }, c.name)),
        ),
        h("input", {
          type: "search",
          "data-key": "q",
          value: q ?? "",
          placeholder: t("carrousel.filter"),
          "aria-label": t("carrousel.filter"),
          style: { width: "260px" },
          onchange: (e) => app.go("carrousel", { topic, q: e.target.value }),
        }),
        h("span", { class: "soft" }, plural("carrousel.count", total, num(total))),
        h("span", { style: { "margin-inline-start": "auto" } }),
        button(t("common.previous"), () => go(articles[i - 1].id), { disabled: i <= 0, "data-key": "prev" }),
        button(t("common.next"), () => go(articles[i + 1].id), { disabled: i < 0 || i >= articles.length - 1, "data-key": "next" }),
      ),
      articles.length ? strip : null,
      current ? article(current) : empty(present.size ? t("carrousel.empty") : t("genesis.firstrun")),
    ];
  },
  keys(e) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const ahead = (e.key === "ArrowRight") !== (document.documentElement.dir === "rtl");
      document.querySelector(`[data-key="${ahead ? "next" : "prev"}"]`)?.click();
    }
  },
};
