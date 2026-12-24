import { h, button } from "../lib/dom.js";
import { get, send, desktop } from "../lib/api.js";
import { t, pick, LANGS } from "../lib/i18n.js";
import { num, bytes } from "../lib/format.js";
import { app } from "../lib/app.js";
import { head, mark, tabs } from "../lib/parts.js";

const save = async (patch) => {
  const r = await send("PATCH", "/api/settings", patch);
  app.notify(t(r.ok ? "settings.saved" : "settings.invalid"));
  app.refresh();
  return r.ok;
};
const block = (title, note, ...kids) => h("section", {}, h("h2", {}, title), note ? h("p", { class: "soft" }, note) : null, h("div", { class: "form" }, kids));
const toggle = (label, checked, onchange, key) =>
  h(
    "label",
    { class: "switch" },
    h("span", {}, label),
    h("input", { type: "checkbox", checked, "data-key": key, onchange: (e) => onchange(e.target.checked) }),
  );
const flag = (s, key) => toggle(t(`settings.${key}`), s[key], (v) => save({ [key]: v }), key);
const number = (s, key, props) =>
  h(
    "label",
    {},
    h("span", {}, t(`settings.${key}`)),
    h("input", { type: "number", value: s[key], "data-key": key, onchange: (e) => save({ [key]: Number(e.target.value) }), ...props }),
  );
const choice = (label, key, value, options, onpick) =>
  h(
    "label",
    {},
    h("span", {}, label),
    h(
      "select",
      { "data-key": key, onchange: (e) => onpick(e.target.value) },
      options.map(([v, text]) => h("option", { value: v, selected: v === value }, text)),
    ),
  );

function keyField(name, status) {
  const input = h("input", { type: "password", autocomplete: "off", spellcheck: "false", dir: "ltr", id: `key-${name}`, "data-key": `key-${name}` });
  const put = async (value) => {
    const r = await desktop().setSecret(name, value);
    input.value = "";
    app.notify(r.ok ? t("settings.saved") : t(r.error === "format" ? "settings.keyFormat" : "settings.keyNoVault"));
    setTimeout(() => app.refresh(), 300);
  };
  const label = { anthropic: "settings.keyAnthropic", openai: "settings.keyOpenai", ncbi: "settings.keyNcbi" }[name];
  const state = { set: "settings.keySet", absent: "settings.keyAbsent", unreadable: "settings.keyUnreadable" }[status];
  return h(
    "div",
    {},
    h("label", { for: `key-${name}` }, h("span", {}, `${t(label)} : `, h("b", {}, t(state)))),
    h(
      "div",
      { class: "row", style: { "flex-wrap": "nowrap" } },
      input,
      button(t("settings.keySave"), () => input.value.trim() && put(input.value)),
      status !== "absent" ? button(t("settings.keyErase"), () => put(""), { class: "quiet" }) : null,
    ),
  );
}

let watching = null;
/** Modèles approuvés : taille, licence et mémoire annoncées avant tout téléchargement. */
function localModels(l, s) {
  const total = app.state.resources?.ram.totalMb;
  const say = (r) => {
    if (r && r.ok === false && r.error !== "cancelled") app.notify(t(`local.error.${r.error}`));
    app.refresh();
  };
  // Pendant un téléchargement seulement : la page relit l'avancement, puis s'arrête.
  clearTimeout(watching);
  if (l.models.some((m) => m.job)) watching = setTimeout(() => app.view === "settings" && app.refresh(), 1500);
  else if (l.last && !l.last.ok && l.last.at !== localModels.seen) {
    localModels.seen = l.last.at;
    app.notify(t(`local.error.${l.last.error}`));
  }
  return h(
    "div",
    { class: "models" },
    [...l.models]
      .sort((a, b) => (b.id === l.recommended) - (a.id === l.recommended) || (b.kind === "embedding") - (a.kind === "embedding") || b.size - a.size)
      .map((m) =>
        h(
          "div",
          { class: "model" },
          h(
            "div",
            {},
            h("b", {}, m.label),
            h("span", { class: "soft" }, ` ${t(`local.role.${m.kind}`)}`),
            m.id === l.recommended
              ? h("span", { class: "tags", style: { display: "inline-flex", "margin-inline-start": "8px" } }, h("span", {}, t("local.recommended")))
              : null,
          ),
          h("p", { class: "soft small" }, t("local.size", { size: bytes(m.size), ram: bytes(m.ramMb * 1048576), licence: m.licence })),
          total && m.ramMb > total * 0.8 ? h("p", { class: "small" }, mark("hold", t("local.tooBig"))) : null,
          m.job
            ? [
                h(
                  "div",
                  { class: "meter", role: "meter", "aria-valuemin": 0, "aria-valuemax": m.size, "aria-valuenow": m.job.received, "aria-label": m.label },
                  h("i", { style: { width: `${(m.job.received / m.size) * 100}%` } }),
                ),
                h(
                  "div",
                  { class: "row" },
                  h("span", { class: "small" }, t("local.progress", { done: bytes(m.job.received), total: bytes(m.size) })),
                  button(t("local.cancel"), async () => say(await send("POST", "/api/local/cancel")), { class: "quiet" }),
                ),
              ]
            : h(
                "div",
                { class: "row" },
                m.installed
                  ? [
                      m.kind === "text" && m.id === s.localModel
                        ? mark("ok", t("local.used"))
                        : m.kind === "embedding"
                          ? mark("ok", t("local.installed"))
                          : button(t("local.use"), () => save({ localModel: m.id })),
                      button(t("local.remove"), async () => say(await send("DELETE", `/api/local/${m.id}`)), { class: "quiet" }),
                    ]
                  : button(
                      t("local.install"),
                      async () => {
                        if (m.kind === "text") await send("PATCH", "/api/settings", { localModel: m.id });
                        say(await send("POST", `/api/local/${m.id}/install`));
                      },
                      { class: m.id === l.recommended ? "main" : "", "data-key": `install-${m.id}` },
                    ),
              ),
        ),
      ),
    h(
      "div",
      { class: "row" },
      button(
        t("local.adopt"),
        async () => {
          const r = await desktop().adoptModel();
          if (r.error === "cancelled") return;
          app.notify(t(r.ok ? "local.adopted" : "local.error.unknown-file"));
          app.refresh();
        },
        { class: "quiet" },
      ),
      h("span", { class: "soft small" }, t("local.free", { size: bytes(l.freeMb * 1048576) })),
    ),
  );
}

export default {
  on: /^local\./,
  async render() {
    const [{ settings: s, models }, d, local] = await Promise.all([get("/api/settings"), desktop().status(), get("/api/local")]);
    const zero = s.costPolicy !== "CAPPED_CLOUD";
    const modelOptions = Object.entries(models).map(([id, m]) => [
      id,
      `${m.label}, ${num(m.input, 2)} $ / ${num(m.output, 2)} $${m.note ? ` (${t("settings.retention")})` : ""}`,
    ]);
    const swap = (list, x, on) => (on ? [...list, x] : list.filter((y) => y !== x));
    const folder = async () => {
      const r = await desktop().importFolder();
      if (r.error === "cancelled") return;
      app.notify(
        !r.ok
          ? t("settings.importAbsent")
          : r.status === "importé"
            ? t("settings.imported", { n: num(r.totals.imported.articles), seen: num(r.totals.source.seen) })
            : t("settings.importAlready"),
      );
      app.refresh();
    };
    return [
      head(t("nav.settings"), t("settings.lede")),
      block(
        t("settings.language"),
        t("settings.languageNote"),
        tabs(
          t("settings.language"),
          [
            ["fr", "Français"],
            ["en", "English"],
            ["ar", "العربية"],
          ],
          s.interfaceLanguage,
          (l) => app.setLanguage(l),
        ),
      ),
      block(
        t("settings.appearance"),
        null,
        tabs(
          t("settings.appearance"),
          ["dark", "light", "system"].map((k) => [k, t(`settings.appearance.${k}`)]),
          s.appearance,
          (v) => save({ appearance: v }),
        ),
      ),
      h(
        "section",
        {},
        h("h2", {}, t("settings.localAi")),
        h("p", { class: "soft" }, t("local.note")),
        h(
          "div",
          { class: "split" },
          localModels(local, s),
          h(
            "div",
            { class: "form" },
            h(
              "div",
              {},
              ["localEnabled", "semanticCheck", "backCheck", "pauseOnBattery", "localGpu"].map((k) => flag(s, k)),
            ),
            number(s, "localMaxHoursPerDay", { min: 0, max: 24, step: 0.5 }),
            number(s, "localMaxMinutes", { min: 1, max: 60 }),
            number(s, "localThreads", { min: 0, max: 64 }),
          ),
        ),
      ),
      h(
        "div",
        { class: "flowcols" },
        block(
          t("settings.policy"),
          t("settings.policyNote"),
          choice(
            t("settings.costPolicy"),
            "costPolicy",
            s.costPolicy,
            [
              ["ZERO_API_STRICT", t("settings.policyZero")],
              ["CAPPED_CLOUD", t("settings.policyCapped")],
            ],
            (v) => save({ costPolicy: v }),
          ),
          zero ? null : [number(s, "dailyBudgetUsd", { min: 0, max: 1000, step: 0.5 }), number(s, "monthlyBudgetUsd", { min: 0, max: 20000, step: 1 })],
        ),
        block(
          t("settings.rhythm"),
          null,
          flag(s, "autoRun"),
          number(s, "intervalMinutes", { min: 1, max: 1440 }),
          number(s, "maxPerTopicPerDay", { min: 0, max: 50 }),
          number(s, "productionPerTopicPerDay", { min: 0, max: 240 }),
          number(s, "maxReviewBacklog", { min: 1, max: 2000 }),
          number(s, "concurrency", { min: 1, max: 6 }),
          flag(s, "autoPublish"),
          choice(
            t("settings.timeZone"),
            "timeZone",
            s.timeZone,
            [...new Set([s.timeZone, "Africa/Tunis", ...Intl.supportedValuesOf("timeZone")])].map((z) => [z, z.replaceAll("_", " ")]),
            (v) => save({ timeZone: v }),
          ),
        ),
        block(
          t("settings.keys"),
          t("settings.keysNote"),
          (zero ? ["ncbi"] : ["anthropic", "openai", "ncbi"]).map((n) => keyField(n, d.vault.secrets[n])),
        ),
        zero
          ? null
          : block(
              t("settings.ai"),
              null,
              flag(s, "aiEnabled"),
              flag(s, "aiReview"),
              choice(t("settings.modelWriting"), "modelWriting", s.modelWriting, modelOptions, (v) => save({ modelWriting: v })),
              choice(t("settings.modelCanonical"), "modelCanonical", s.modelCanonical, modelOptions, (v) => save({ modelCanonical: v })),
              choice(t("settings.modelReview"), "modelReview", s.modelReview, modelOptions, (v) => save({ modelReview: v })),
            ),
        block(
          t("settings.topics"),
          null,
          h(
            "div",
            {},
            app.state.topics.map((x) => toggle(pick(x.label), x.enabled, (on) => save({ disabledTopics: swap(s.disabledTopics, x.id, !on) }), `topic-${x.id}`)),
          ),
        ),
        h(
          "div",
          {},
          block(
            t("settings.languages"),
            null,
            h(
              "div",
              {},
              LANGS.map((l) =>
                toggle(
                  { fr: "Français", en: "English", ar: "العربية" }[l],
                  s.languages.includes(l),
                  (on) => save({ languages: LANGS.filter((x) => (x === l ? on : s.languages.includes(x))) }),
                  `lang-${l}`,
                ),
              ),
            ),
          ),
          block(
            t("settings.sources"),
            t("settings.ncbiEmailNote"),
            h(
              "label",
              {},
              h("span", {}, t("settings.ncbiEmail")),
              h("input", {
                type: "email",
                dir: "ltr",
                value: s.ncbiEmail,
                "data-key": "ncbiEmail",
                onchange: (e) => save({ ncbiEmail: e.target.value.trim() }),
              }),
            ),
            flag(s, "onlineEnrichment"),
            zero
              ? null
              : choice(
                  t("settings.imageProvider"),
                  "imageProvider",
                  s.imageProvider,
                  [
                    ["svg", t("settings.imageSvg")],
                    ["openai", t("settings.imageOpenai")],
                  ],
                  (v) => save({ imageProvider: v }),
                ),
          ),
        ),
        block(
          t("settings.computer"),
          null,
          h(
            "div",
            {},
            ["runInBackground", "launchAtLogin"].map((k) =>
              toggle(
                t(`settings.${k}`),
                d.preferences[k],
                async (v) => {
                  await desktop().setPreference(k, v);
                  app.notify(t("settings.saved"));
                },
                k,
              ),
            ),
            flag(s, "reducedMotion"),
          ),
        ),
        block(
          t("settings.data"),
          t("settings.importNote"),
          h(
            "div",
            { class: "row" },
            button(t("settings.import"), folder),
            button(t("settings.backup"), async () => {
              const r = await desktop().backup();
              if (r.error !== "cancelled") app.notify(r.ok ? t("common.done") : t("common.failed", { reason: r.error }));
            }),
            button(t("settings.openFolder"), () => desktop().openDataFolder()),
          ),
        ),
      ),
      h("p", { class: "soft small" }, t("settings.about", { version: d.version, platform: d.platform })),
    ];
  },
};
