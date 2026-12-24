/** Enchaînement de la rédaction locale, indépendant du moteur de missions : le banc d'essai exécute le même code. */
import { detachLatin, latinize, namesDrug, restoreNames } from "../science/names.js";
import { plainSymbols, temperSignificance } from "../science/nuance.js";
import { copied } from "../science/originality.js";
import { drift } from "../science/backcheck.js";
import {
  assembleContent,
  backRequest,
  cleanSentence,
  complete,
  dedupe,
  failing,
  flatten,
  judge,
  masterRequest,
  repairRequest,
  translationRequest,
} from "./writer.js";

/** Article maître : génération, contrôle, une seule réécriture des phrases fautives. */
export async function writeMaster(dossier, generate, options = {}) {
  const log = [];
  const r = await generate({ ...masterRequest(dossier), ...options, task: "master" });
  const quotesOf = (s) => [...dossier.assertions.filter((a) => s.refs.includes(a.id)).map((a) => a.quote), dossier.source.title];
  /** Corrections sûres, faites par le code : symboles, coquilles de noms, « significatif » sans test statistique. */
  const tidy = (s) => ({ ...s, text: temperSignificance(restoreNames(s.text, dossier.drugs), quotesOf(s)) });
  let rows = dedupe(flatten(r.data, dossier).map(tidy)).map((s) => ({ ...s, issues: failing(judge({ ...s, lang: "en", dossier })) }));
  // Un titre qui répète une phrase de contexte ne dit pas ce que l'étude a testé.
  const title = rows.find((s) => s.slot === "title");
  if (title && rows.some((s) => s.slot === "context" && copied(title.text, s.text).share > 0.7))
    title.issues.push({ severity: "major", code: "title-general" });
  const bad = rows.filter((s) => s.issues.length);
  if (bad.length) {
    bad.forEach((s) => log.push({ lang: "en", slot: s.slot, stage: "first", text: s.text, issues: s.issues }));
    const fixed = await generate({ ...repairRequest(bad, dossier, "en"), ...options, task: "repair" });
    bad.forEach((s, i) => {
      const next = fixed.data.t?.[i];
      if (!next?.text) return;
      const candidate = tidy({
        slot: s.slot,
        text: cleanSentence(next.text),
        refs: ["title", "dek"].includes(s.slot) ? s.refs : (next.refs ?? s.refs),
      });
      Object.assign(s, candidate, { issues: failing(judge({ ...candidate, lang: "en", dossier })) });
    });
  }
  const dropped = rows.filter((s) => s.issues.length);
  dropped.forEach((s) => log.push({ lang: "en", slot: s.slot, stage: "dropped", text: s.text, issues: s.issues }));
  rows = dedupe(rows.filter((s) => !s.issues.length)).map(({ slot, text, refs }) => ({ slot, refs, en: text }));
  return { rows, log, written: rows.length + dropped.length, model: r.model, digest: r.digest };
}

/** La réponse ne contient qu'une liste, sous le nom de la langue. */
const list = (r) => Object.values(r.data ?? {}).find(Array.isArray) ?? [];

/** Version d'une langue. Une phrase qui échoue deux fois est retirée partout : les langues restent parallèles. */
export async function translateRows(rows, lang, dossier, generate, { backCheck = false, ...options } = {}) {
  const log = [];
  const check = (s) => failing(judge({ text: s[lang], lang, refs: s.refs, slot: s.slot, dossier, master: s.en }));
  const r = await generate({
    ...translationRequest(
      rows.map((s) => s.en),
      lang,
      dossier.drugs,
    ),
    ...options,
    task: `translate-${lang}`,
  });
  const clean = (text, master) => {
    let t = plainSymbols(text).replace(/\s+/g, " ").trim();
    // Ponctuation finale : comme dans la phrase d'origine.
    if (t && /[.]$/.test(master) && !/[.!?…؟]$/.test(t)) t += ".";
    if (!/[.]$/.test(master)) t = t.replace(/\.$/, "");
    const named = dossier.drugs.filter((d) => namesDrug(master, d));
    return restoreNames(lang === "ar" ? detachLatin(latinize(t, named)) : t, named, dossier.drugs);
  };
  const out = rows.map((s, i) => ({ ...s, [lang]: clean(list(r)[i], s.en) }));
  const bad = out.map((s) => ({ s, issues: check(s) })).filter((x) => x.issues.length);
  if (bad.length) {
    bad.forEach(({ s, issues }) => log.push({ lang, slot: s.slot, stage: "first", text: s[lang], issues }));
    const fixed = await generate({
      ...repairRequest(
        bad.map(({ s, issues }) => ({ master: s.en, text: s[lang], issues })),
        dossier,
        lang,
      ),
      ...options,
      task: `repair-${lang}`,
    });
    bad.forEach(({ s }, i) => {
      const t = clean(list(fixed)[i], s.en);
      if (t) s[lang] = t;
    });
  }
  const kept = [];
  for (const s of out) {
    const issues = check(s);
    if (issues.length) log.push({ lang, slot: s.slot, stage: "dropped", text: s[lang], issues });
    else kept.push(s);
  }
  if (backCheck && kept.length) await proofread(kept, lang, { dossier, generate, options, check, clean, log });
  return { rows: kept, log, written: rows.length };
}

/**
 * Relecture par retraduction à l'aveugle. Une phrase où un mot médical a disparu est retraduite une fois, avec le mot en
 * cause ; la version où le moins de mots manquent est gardée. S'il en manque encore, la phrase est signalée au lecteur.
 */
async function proofread(rows, lang, { dossier, generate, options, check, clean, log }) {
  const lostIn = async (items, texts, task) => {
    const r = await generate({ ...backRequest(texts, lang), ...options, task });
    return items.map((s, i) => drift(s.en, String(list(r)[i] ?? "")).lost);
  };
  const first = await lostIn(
    rows,
    rows.map((s) => s[lang]),
    `back-${lang}`,
  );
  const doubtful = rows.map((s, i) => ({ s, lost: first[i] })).filter((x) => x.lost.length);
  if (!doubtful.length) return;
  const issues = (lost) => [{ severity: "major", code: "word-lost", value: lost.join(", ") }];
  doubtful.forEach(({ s, lost }) => log.push({ lang, slot: s.slot, stage: "first", text: s[lang], issues: issues(lost) }));
  const fixed = await generate({
    ...repairRequest(
      doubtful.map(({ s, lost }) => ({ master: s.en, text: s[lang], issues: issues(lost) })),
      dossier,
      lang,
    ),
    ...options,
    task: `repair-${lang}`,
  });
  const candidates = doubtful.map(({ s }, i) => clean(list(fixed)[i], s.en));
  const second = await lostIn(
    doubtful.map((x) => x.s),
    candidates.map((t, i) => t || doubtful[i].s[lang]),
    `back-${lang}`,
  );
  doubtful.forEach(({ s, lost }, i) => {
    const better = candidates[i] && second[i].length < lost.length && !check({ ...s, [lang]: candidates[i] }).length;
    if (better) s[lang] = candidates[i];
    const still = better ? second[i] : lost;
    if (still.length) s.doubt = [...(s.doubt ?? []), { lang, words: still }];
  });
}

export { assembleContent, complete };
