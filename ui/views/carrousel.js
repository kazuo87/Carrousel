/** Carrousel : lecture sur champ clair. L'article suit toujours la langue de l'interface. */
import { h, button, empty } from "../lib/dom.js";
import { get, send } from "../lib/api.js";
import { t, pick, plural } from "../lib/i18n.js";
import { num, date, dateTime } from "../lib/format.js";
import { app } from "../lib/app.js";
import {
  effectChart,
  facts,
  gateMark,
  head,
  imageCaption,
  link,
  mark,
  outcomeName,
  pairChart,
  studyDiagram,
  studyName,
  tabs,
  topicName,
  verdictMark,
  version,
} from "../lib/parts.js";

function article(a) {
  const v = version(a);
  const src = a.source ?? {};
  const rtl = v.lang === "ar" ? "rtl" : "ltr";
  // Extrait sans IA : seul le corps cite l'anglais, titres et repères restent dans la langue choisie.
  const quoted = a.bodyLanguage && a.bodyLanguage !== v.lang;
  const body = quoted ? { lang: a.bodyLanguage, dir: "ltr", class: "orig" } : {};
  const decide = async (action) => {
    const r = await send("POST", `/api/articles/${a.id}/decision`, { action });
    app.notify(r.ok ? t("common.done") : t("common.failed", { reason: outcomeName(r.error) }));
    app.go("carrousel", { status: "review" });
  };
  const weak = a.weak;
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
        ? h("figure", {}, h("img", { src: a.image.url, alt: a.image.alts?.[v.lang] ?? a.image.alt ?? "" }), h("figcaption", {}, imageCaption(a.image)))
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
      a.status === "review"
        ? h(
            "div",
            { class: "note review" },
            h("p", {}, gateMark(a.gate)),
            h("p", { class: "small" }, t("review.banner")),
            h(
              "div",
              { class: "row", style: { "margin-top": "12px" } },
              button(t("council.publish"), () => decide("publish"), { class: "main", "data-key": "publish" }),
              button(t("council.withdraw"), () => decide("withdraw"), { "data-key": "withdraw" }),
              a.mode === "sheet" && app.state.local.ready
                ? button(
                    t("carrousel.rewrite"),
                    async () => {
                      const r = await send("POST", `/api/articles/${a.id}/rewrite`);
                      app.notify(r.ok ? t("carrousel.rewriting") : t("common.failed", { reason: outcomeName(r.error) }));
                      app.go("carrousel", { status: "review" });
                    },
                    { "data-key": "rewrite" },
                  )
                : null,
            ),
          )
        : null,
      a.mode === "sheet"
        ? h("p", { class: "note" }, `${t("carrousel.sheet")} ${a.evidence?.why === "no-model" ? t("carrousel.sheetWhy.no-model") : ""}`)
        : null,
      weak?.length
        ? h(
            "div",
            { class: "note" },
            h("h3", {}, t("review.weak")),
            h(
              "ul",
              {},
              weak
                .slice(0, 4)
                .map((w) =>
                  h(
                    "li",
                    { lang: w.lang, dir: "auto" },
                    w.text,
                    w.words ? h("p", { class: "soft small", lang: "en", dir: "ltr" }, t("review.words", { w: w.words.join(", ") })) : null,
                  ),
                ),
            ),
          )
        : null,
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
      studyDiagram(a),
      a.evidence?.results?.some((r) => r.kind === "effect")
        ? (() => {
            const chart = effectChart(a.evidence.results);
            return chart ? h("section", { style: { "margin-top": "36px" } }, h("h2", {}, t("diagram.effects")), chart) : null;
          })()
        : null,
      a.figures?.length
        ? h(
            "section",
            { style: { "margin-top": "36px" } },
            h("h2", {}, t("clinical.comparisons")),
            h("p", { class: "soft" }, t("visual.dataNote")),
            a.figures.slice(0, 3).map((f) => pairChart(f, a.evidence?.arms)),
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
            h("p", { style: { "margin-top": "6px" } }, mark("", t("carrousel.abstractBadge"))),
            h(
              "p",
              { class: "soft small", style: { margin: "6px 0 12px" } },
              `${a.generator?.startsWith("claude:") ? `${t("carrousel.writtenBy", { model: a.generator.slice(7) })}. ` : a.generator?.startsWith("local:") ? `${t("carrousel.localBy", { model: a.generator.slice(6) })}. ` : ""}${t("carrousel.abstractOnly")}`,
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
    const { articles: published, review } = app.state.counts;
    // Tant que rien n'est publié, la file à relire est ce qu'il y a de plus utile à montrer.
    const status = app.params.status ?? (!id && !published && review ? "review" : "published");
    const { articles, total } = await get("/api/articles", { topic, q, status, limit: 40 });
    const first = id ?? articles[0]?.id;
    const current = first ? await get(`/api/articles/${first}`).catch(() => articles[0]) : null;
    const go = (x) => app.go("carrousel", { topic, q, status: app.params.status, id: x });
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
      tabs(
        t("nav.carrousel"),
        [
          ["published", `${t("review.published")} (${num(published)})`],
          ["review", `${t("review.tab")} (${num(review)})`],
        ],
        status,
        (s) => app.go("carrousel", { topic, status: s }),
      ),
      h(
        "div",
        { class: "row", style: { "margin-bottom": "18px" } },
        h(
          "select",
          {
            "aria-label": t("carrousel.filter"),
            "data-key": "topic",
            style: { width: "auto", "max-width": "280px" },
            onchange: (e) => app.go("carrousel", { topic: e.target.value, q, status: app.params.status }),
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
          onchange: (e) => app.go("carrousel", { topic, q: e.target.value, status: app.params.status }),
        }),
        h("span", { class: "soft" }, plural("carrousel.count", total, num(total))),
        h("span", { style: { "margin-inline-start": "auto" } }),
        button(t("common.previous"), () => go(articles[i - 1].id), { disabled: i <= 0, "data-key": "prev" }),
        button(t("common.next"), () => go(articles[i + 1].id), { disabled: i < 0 || i >= articles.length - 1, "data-key": "next" }),
      ),
      articles.length ? strip : null,
      current
        ? article(current)
        : empty(status === "review" ? t("review.none") : present.size || published + review ? t("carrousel.empty") : t("genesis.firstrun")),
    ];
  },
  keys(e) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const ahead = (e.key === "ArrowRight") !== (document.documentElement.dir === "rtl");
      document.querySelector(`[data-key="${ahead ? "next" : "prev"}"]`)?.click();
    }
  },
};
