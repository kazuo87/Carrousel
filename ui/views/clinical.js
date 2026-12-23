import { h, empty } from "../lib/dom.js";
import { get } from "../lib/api.js";
import { t, plural } from "../lib/i18n.js";
import { num, date } from "../lib/format.js";
import { app } from "../lib/app.js";
import { bars, head, link, mark, openPublication, pairChart, studyName, table } from "../lib/parts.js";

const ORDER = ["meta", "systematic", "rct", "trial", "regulatory", "observational", "case", "review", "vivo", "vitro", "silico", "other"];

export default {
  on: /^mission\.completed/,
  async render() {
    const { dossiers } = await get("/api/clinical");
    if (!dossiers.length) return [head(t("nav.clinical"), t("clinical.lede")), empty(t("clinical.empty"))];
    const count = Map.groupBy(dossiers, (d) => d.study.type);
    const trials = dossiers.flatMap((d) => d.trials.map((x) => ({ ...x, d })));
    const approvals = new Map(
      dossiers.flatMap((d) => d.approvals.flatMap((a) => a.dossiers.map((x) => [`${a.label}${x.application}`, { drug: a.label, entityId: a.entityId, ...x }]))),
    );
    const pairs = dossiers.flatMap((d) => d.comparisons.slice(0, 1).map((c) => ({ ...c, d }))).slice(0, 6);
    return [
      head(t("nav.clinical"), t("clinical.lede")),
      h(
        "div",
        { class: "split" },
        h(
          "section",
          {},
          h("h2", {}, t("clinical.comparisons")),
          h("p", { class: "soft" }, t("clinical.comparisonsNote")),
          pairs.map((p) =>
            h(
              "div",
              {},
              pairChart(p),
              h(
                "p",
                { class: "small", style: { margin: "-16px 0 28px" } },
                h(
                  "a",
                  {
                    href: "#",
                    onclick: (e) => {
                      e.preventDefault();
                      openPublication(p.d.pmid);
                    },
                    lang: "en",
                    dir: "ltr",
                  },
                  p.d.title,
                ),
              ),
            ),
          ),
        ),
        h(
          "section",
          {},
          h("h2", {}, t("clinical.pyramid")),
          bars(
            ORDER.filter((x) => count.has(x)).map((x) => ({ label: studyName(x), value: count.get(x).length })),
            (n) => plural("clinical.studies", n, num(n)),
          ),
        ),
      ),
      h(
        "section",
        {},
        h("h2", {}, t("clinical.trials")),
        trials.length
          ? h(
              "div",
              { class: "cols" },
              trials
                .slice(0, 12)
                .map((x) =>
                  h(
                    "div",
                    { class: "trial" },
                    h("h3", {}, link(`https://clinicaltrials.gov/study/${x.nct}`, x.nct)),
                    x.unread
                      ? h("p", {}, mark("hold", t("clinical.unread")))
                      : [
                          h("p", { class: "soft", lang: "en", dir: "ltr", style: { "text-align": "start" } }, x.title),
                          h(
                            "p",
                            { class: "small" },
                            [x.phases?.join(", ").replaceAll("PHASE", "Phase "), x.status?.replaceAll("_", " ").toLowerCase(), x.sponsor]
                              .filter(Boolean)
                              .join(" · "),
                          ),
                          h(
                            "div",
                            { class: "vs" },
                            h(
                              "p",
                              {},
                              h("b", {}, num(x.d.sample?.value)),
                              h("span", { class: "soft small" }, `${t("clinical.abstract")}, ${t("carrousel.sample").toLowerCase()}`),
                            ),
                            h(
                              "p",
                              {},
                              h("b", {}, num(x.enrollment)),
                              h("span", { class: "soft small" }, `${t("clinical.registry")}, ${t("carrousel.sample").toLowerCase()}`),
                            ),
                          ),
                          x.d.notes.some((n) => n.code === "enrollment-differs" && n.nct === x.nct)
                            ? h("p", { class: "small", style: { "margin-top": "8px" } }, mark("hold", t("clinical.differs")))
                            : null,
                        ],
                  ),
                ),
            )
          : empty(t("clinical.trialsNone")),
      ),
      approvals.size
        ? h(
            "section",
            {},
            h("h2", {}, t("clinical.approvals")),
            h("p", { class: "soft" }, t("clinical.approvalsNote")),
            table(
              [t("entity.drug"), t("council.name"), t("clinical.sponsor"), t("carrousel.publishedOn")],
              [...approvals.values()]
                .sort((a, b) => (b.approvedOn ?? "").localeCompare(a.approvedOn ?? ""))
                .slice(0, 30)
                .map((a) => ({ id: a.entityId, cells: [a.drug, a.brands.join(", ") || "—", a.sponsor ?? "—", date(a.approvedOn)] })),
              (r) => app.go("universe", { focus: r.id }),
            ),
          )
        : null,
    ];
  },
};
