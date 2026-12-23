/**
 * Contrôle des preuves, entièrement déterministe : chaque affirmation doit citer la source mot pour mot, chaque
 * nombre et chaque unité d'une version rédigée doit exister dans la source, et les trois langues doivent dire la
 * même chose. L'IA rédige, ce module décide si le texte est publiable.
 */
import { extractNumbers, normalizeText, NumberIndex } from "./numbers.js";
import { drugKey } from "./entities.js";

const squash = (s) =>
  normalizeText(s)
    .toLowerCase()
    .replace(/[“”«»"]/g, '"')
    .replace(/[’‘]/g, "'")
    .replace(/[−–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
const allText = (c) =>
  [c.title, c.dek, c.summary, ...(c.sections ?? []).flatMap((s) => [s.heading, s.content]), ...(c.keyPoints ?? [])].filter(Boolean).join("\n");

const PRECLINICAL = {
  fr: /précliniq|souris|\brats?\b|animal|in vitro|cellul|modèle|murin/i,
  en: /preclinical|\bmice\b|\bmouse\b|\brats?\b|animal|in vitro|\bcells?\b|murine/i,
  ar: /قبل السرير|ما قبل السرير|فئران|الفئران|جرذان|حيوان|في المختبر|خلايا|in vitro/i,
};
const NEGATION = {
  fr: /\b(?:ne|n'|pas|aucun|aucune|sans|non|ni|absence|échou|insuffisan)/i,
  en: /\b(?:not|no|none|without|neither|fail|lack|absence|nonsignificant|non-significant)\b/i,
  ar: /(?:^|\s)(?:لم|لا|لن|ليس|ليست|دون|بدون|عدم|غير|أي)\s/u,
};
const OVERCLAIM = {
  fr: /\b(?:prouve(?:nt)? définitivement|guérit|guérison assurée|révolutionn|miracle|sans aucun risque|100 ?% efficace)/i,
  en: /\b(?:definitively proves?|cures|miracle|revolutioni[sz]|risk-free|100% effective)\b/i,
  ar: /(?:يشفي تمام|معجزة|ثوري|بدون أي مخاطر|يثبت بشكل قاطع)/u,
};
const ADVICE = {
  fr: /\b(?:vous devriez|vous devez|demandez à votre médecin|arrêtez votre|prenez)\b/i,
  en: /\b(?:you should|you must|ask your doctor|stop taking|take this)\b/i,
  ar: /(?:يجب عليك|ينبغي لك|اسأل طبيبك|توقف عن تناول)/u,
};
const NULL_RESULT =
  /\b(?:did not (?:significantly )?(?:improve|reduce|differ|meet|increase|prolong)|no (?:significant|statistically significant) (?:difference|improvement|effect|benefit)|failed to|was not (?:superior|non-?inferior|significant)|not significantly different)\b/i;

/** Affirmations de la représentation canonique confrontées au texte source. */
export function verifyClaims(claims, record) {
  const source = squash(`${record.title}. ${record.abstractSections?.map((s) => s.text).join(" ") || record.abstract}`);
  const raw = squash(record.abstract);
  return claims.map((c, i) => {
    const quote = squash(c.quote ?? "").replace(/^["'\s.…]+|["'\s.…]+$/g, "");
    const found = quote.length >= 12 && (source.includes(quote) || raw.includes(quote));
    const quoted = new NumberIndex([c.quote ?? ""]);
    const orphans = extractNumbers(c.statement, "en").filter((n) => ["absent", "unit"].includes(quoted.lookup(n)) && !(n.value <= 10 && !n.unit));
    const support = !found ? "unsupported" : orphans.length ? "contradicted" : "supported";
    return { position: i, kind: c.kind, statement: c.statement, quote: c.quote ?? "", support, details: orphans.map((n) => n.raw) };
  });
}

/**
 * Contrôle complet d'un article rédigé.
 * @returns {{verdict: "verified"|"reservations"|"blocked", issues: object[], stats: object}}
 */
export function verifyArticle({ record, canonical, content, study, claims, drugs = [], retraction = "none" }) {
  const issues = [];
  const add = (severity, code, lang = null, detail = {}) => issues.push({ severity, code, lang, ...detail });
  const source = new NumberIndex([record.title, record.abstract, record.pubDate ?? "", ...(canonical?.extraSources ?? [])]);
  const stats = { numbers: {}, claims: { total: claims.length, supported: claims.filter((c) => c.support === "supported").length } };

  if (retraction === "retracted") add("critical", "retracted");
  if (retraction === "concern") add("major", "expression-of-concern");

  for (const c of claims) {
    if (c.support === "contradicted") add("critical", "claim-contradicted", null, { statement: c.statement, values: c.details });
    if (c.support === "unsupported")
      add(["result", "conclusion", "safety"].includes(c.kind) ? "critical" : "major", "claim-unsupported", null, { statement: c.statement });
  }

  const values = {};
  for (const [lang, c] of Object.entries(content)) {
    const text = allText(c);
    const found = extractNumbers(text, lang);
    let checked = 0;
    let rounded = 0;
    for (const n of found) {
      const trivial = !n.unit && n.decimals === 0 && n.value <= 10;
      const status = source.lookup(n);
      const excerpt = normalizeText(text)
        .slice(Math.max(0, n.index - 45), n.index + n.raw.length + 30)
        .replace(/\s+/g, " ")
        .trim();
      checked += 1;
      if (status === "rounded") {
        rounded += 1;
        add("minor", "number-rounded", lang, { value: n.raw, excerpt });
      } else if (status === "bare") add("major", "unit-missing", lang, { value: n.raw, excerpt });
      else if (status === "unit") add("critical", "unit-mismatch", lang, { value: `${n.raw} ${n.unit}`, excerpt });
      else if (status === "absent" && !trivial) add("critical", "number-absent", lang, { value: n.unit ? `${n.raw} ${n.unit}` : n.raw, excerpt });
    }
    stats.numbers[lang] = { checked, rounded };
    values[lang] = new Set(found.filter((n) => n.unit || n.decimals || n.value > 10).map((n) => n.value));

    const re = (map) => map[lang];
    if (study?.class === "preclinical" && re(PRECLINICAL) && !re(PRECLINICAL).test(text)) add("critical", "preclinical-undisclosed", lang);
    if (re(OVERCLAIM)?.test(text)) add("major", "overclaim", lang, { excerpt: text.match(re(OVERCLAIM))[0] });
    if (re(ADVICE)?.test(text)) add("major", "medical-advice", lang, { excerpt: text.match(re(ADVICE))[0] });
    if (NULL_RESULT.test(record.abstract) && re(NEGATION) && !re(NEGATION).test(text)) add("critical", "null-result-hidden", lang);

    const keys = new Set((text.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9-]{3,}/g) ?? []).map(drugKey));
    for (const d of drugs) {
      const k = drugKey(d);
      if (![...keys].some((x) => x === k || (k.length >= 6 && (x.startsWith(k) || x.startsWith(k.slice(0, -1))))))
        add("major", "drug-missing", lang, { value: d });
    }
    const ids = text.match(/\bNCT\d{8}\b|\b10\.\d{4,9}\/\S+/g) ?? [];
    for (const id of ids)
      if (!`${record.abstract} ${record.doi} ${(record.dataBanks ?? []).map((b) => b.id).join(" ")}`.includes(id.replace(/[.,;)]+$/, "")))
        add("critical", "identifier-absent", lang, { value: id });
  }

  const langs = Object.keys(content);
  if (langs.length > 1) {
    const union = new Set(langs.flatMap((l) => [...values[l]]));
    const close = (set, v) => [...set].some((x) => Math.abs(x - v) <= Math.max(0.5 * (Number.isInteger(x) || Number.isInteger(v) ? 1 : 0), Math.abs(v) * 1e-9));
    for (const lang of langs) {
      const missing = [...union].filter((v) => !close(values[lang], v));
      stats.numbers[lang].missing = missing.length;
      if (missing.length) add(missing.length > Math.max(2, union.size * 0.34) ? "major" : "minor", "language-gap", lang, { values: missing.slice(0, 6) });
    }
    const shape = new Set(langs.map((l) => `${content[l].sections?.length ?? 0}/${content[l].keyPoints?.length ?? 0}`));
    if (shape.size > 1) add("minor", "language-structure");
  }

  const count = (s) => issues.filter((i) => i.severity === s).length;
  const verdict = count("critical") ? "blocked" : count("major") > 1 ? "blocked" : count("major") || count("minor") > 3 ? "reservations" : "verified";
  stats.issues = { critical: count("critical"), major: count("major"), minor: count("minor") };
  return { verdict, issues, stats };
}

/** Consignes de correction transmises au rédacteur pour une unique reprise. */
export function revisionNotes(issues) {
  return issues
    .filter((i) => i.severity !== "minor")
    .slice(0, 12)
    .map(
      (i) =>
        `- [${i.lang ?? "all languages"}] ${i.code}${i.value ? `: ${i.value}` : ""}${i.excerpt ? ` in « ${i.excerpt} »` : ""}${i.statement ? `: ${i.statement}` : ""}${i.values ? ` (${i.values.join(", ")})` : ""}`,
    )
    .join("\n");
}
