/**
 * Cas adverses du cahier des charges et injection systématique : chaque nombre de trois articles fidèles, dans trois
 * langues, est faussé de plusieurs façons. Le contrôle phrase à phrase doit tout voir, sans rejeter l'original.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { recordByPmid } from "../helpers.js";
import { FAITHFUL } from "./faithful.js";
import { buildDossier } from "../../src/genesis/science/dossier.js";
import { extractNumbers, normalizeText } from "../../src/genesis/science/numbers.js";
import { failing, judge } from "../../src/genesis/local/writer.js";
import { verifyArticle } from "../../src/genesis/science/evidence.js";
import { classifyStudy } from "../../src/genesis/science/study.js";
import { rankAll } from "../../src/genesis/science/ranking.js";
import { TOPICS } from "../../src/topics.js";

const sentencesOf = (content) => content.sections.flatMap((s) => s.content.split(/(?<=[.؟])\s+(?=[\p{Lu}\u0600-\u06ff«])/u)).filter((s) => s.length > 20);
const digitsOnly = (raw) => raw.replace(/[^\d]/g, "");

/** Fautes d'un nombre : chiffre changé, décimale déplacée, valeur voisine, unité remplacée. */
function mutations(text, n, lang) {
  const at = n.index;
  const raw = n.raw;
  const put = (x) => text.slice(0, at) + x + text.slice(at + raw.length);
  const out = [];
  const i = raw.search(/\d/);
  const d = Number(raw[i]);
  out.push(["chiffre modifié", put(`${raw.slice(0, i)}${d === 9 ? 7 : d + 1}${raw.slice(i + 1)}`)]);
  if (n.decimals && digitsOnly(raw).length > 1) out.push(["virgule déplacée", put(raw.replace(/(\d)([.,])(\d)/, "$1$3$2").replace(/[.,]$/, ""))]);
  if (n.unit === "%")
    out.push([
      "unité remplacée",
      text.slice(0, at + raw.length) +
        text.slice(at + raw.length).replace(/^[\s\u00a0\u202f]*(?:%|بالمئة|في المئة)/, lang === "ar" ? " شهرًا" : lang === "fr" ? " mois" : " months"),
    ]);
  if (n.negative) out.push(["signe perdu", text.slice(0, at - 1) + text.slice(at)]);
  return out.filter(([, t]) => t !== text);
}

test("injection systématique : aucune valeur faussée n'échappe, aucune phrase fidèle n'est rejetée", () => {
  const tally = {};
  let faithful = 0;
  const missed = [];
  for (const [pmid, { fr, en, ar }] of Object.entries(FAITHFUL)) {
    const dossier = buildDossier(recordByPmid(pmid));
    for (const [lang, content] of Object.entries({ fr, en, ar }))
      for (const raw of sentencesOf(content)) {
        const text = normalizeText(raw);
        const numbers = extractNumbers(text, lang).filter((n) => n.unit || n.decimals || n.value > 10);
        if (!numbers.length) continue;
        // La phrase est jugée face aux seules preuves qui portent ses valeurs.
        const refs = dossier.assertions
          .filter((a) => {
            const q = extractNumbers(a.quote, "en");
            return numbers.some((n) => q.some((x) => x.value === n.value));
          })
          .map((a) => a.id);
        const check = (t) => failing(judge({ text: t, lang, refs, slot: "results", dossier })).filter((i) => !["fragment", "copied"].includes(i.code));
        assert.deepEqual(check(text), [], `rejetée à tort (${pmid}, ${lang}) : ${text}`);
        faithful++;
        for (const n of numbers)
          for (const [kind, wrong] of mutations(text, n, lang)) {
            const t = (tally[`${kind}, ${lang}`] ??= [0, 0]);
            t[1]++;
            if (check(wrong).length) t[0]++;
            else missed.push(`${kind} (${lang}) : ${wrong}`);
          }
      }
  }
  const total = Object.values(tally).reduce(([a, b], [c, d]) => [a + c, b + d], [0, 0]);
  console.log(
    `INJECTIONS ${JSON.stringify({ phrasesFideles: faithful, reperees: `${total[0]}/${total[1]}`, detail: Object.fromEntries(Object.entries(tally).map(([k, [a, b]]) => [k, `${a}/${b}`])) })}`,
  );
  assert.deepEqual(missed, []);
  assert.ok(total[1] >= 100, `seulement ${total[1]} fautes injectées`);
});

test("effectifs des groupes échangés, dans les trois langues", () => {
  const dossier = buildDossier({
    ...recordByPmid("40000004"),
    abstractSections: [
      { label: "RESULTS", text: "Response occurred in 32.0% of patients (n=306) with zoldonrasib and 9.0% (n=306) with chemotherapy." },
      { label: "METHODS", text: "Patients were randomized to zoldonrasib or chemotherapy." },
      { label: "CONCLUSIONS", text: "Zoldonrasib improved response." },
    ],
    abstract:
      "Response occurred in 32.0% of patients (n=306) with zoldonrasib and 9.0% (n=306) with chemotherapy. Patients were randomized to zoldonrasib or chemotherapy. Zoldonrasib improved response.",
  });
  const refs = [dossier.assertions.find((a) => /32\.0/.test(a.quote)).id];
  const codes = (text, lang) => judge({ text, lang, refs, slot: "results", dossier }).map((i) => i.code);
  for (const [lang, right, wrong] of [
    ["en", "Response reached 32.0% with zoldonrasib versus 9.0% with chemotherapy.", "Response reached 9.0% with zoldonrasib versus 32.0% with chemotherapy."],
    [
      "fr",
      "La réponse a atteint 32,0 % avec le zoldonrasib contre 9,0 % avec la chimiothérapie.",
      "La réponse a atteint 9,0 % avec le zoldonrasib contre 32,0 % avec la chimiothérapie.",
    ],
    ["ar", "بلغت الاستجابة 32.0% مع Zoldonrasib مقابل 9.0% مع العلاج الكيميائي.", "بلغت الاستجابة 9.0% مع Zoldonrasib مقابل 32.0% مع العلاج الكيميائي."],
  ]) {
    assert.ok(!codes(right, lang).includes("group-swapped"), right);
    assert.ok(codes(wrong, lang).includes("group-swapped"), wrong);
  }
});

test("DOI ou NCT inventé, chiffres arabo-indiens, exposants, intervalles et valeurs négatives", () => {
  const record = recordByPmid("40000001");
  const content = structuredClone(FAITHFUL["40000001"]);
  const verify = (c) => verifyArticle({ record, canonical: {}, content: c, study: classifyStudy(record), claims: [], drugs: [], retraction: "none" });
  assert.notEqual(verify(content).verdict, "blocked");
  for (const fake of ["doi 10.9999/inventé.2026", "NCT99999999"]) {
    const c = structuredClone(content);
    c.fr.sections[0].content += ` Voir ${fake}.`;
    assert.ok(
      verify(c).issues.some((i) => i.code === "identifier-absent"),
      fake,
    );
  }
  const value = (t, l) => extractNumbers(normalizeText(t), l).map((n) => n.value);
  assert.deepEqual(value("٤٢٫١٪", "ar"), [42.1]);
  assert.deepEqual(value("۱۲٫۵٪", "ar"), [12.5]);
  assert.deepEqual(
    extractNumbers("بلغ التغير −0.02 (من −0.15 إلى 0.11)", "ar").map((n) => (n.negative ? -1 : 1) * n.value),
    [-0.02, -0.15, 0.11],
  );
  assert.deepEqual(
    extractNumbers("95% CI, 0.513-0.996; change -0.04 and –1.2", "en").map((n) => (n.negative ? -1 : 1) * n.value),
    [95, 0.513, 0.996, -0.04, -1.2],
    "le tiret d'un intervalle n'est pas un signe",
  );
  assert.ok(value("une charge de 1,2 × 10⁶ copies/mL", "fr").some((v) => v === 1.2 || v === 1.2e6));
});

test("protocole, rétractation, CAR-T, agonistes du GLP-1, générique et biosimilaire", () => {
  const now = Date.parse("2026-10-02");
  const base = {
    journal: "J",
    journalAbbrev: "J",
    doi: "",
    language: "eng",
    entrezDate: "2026-10-01",
    pubDate: "2026-10-01",
    meshTerms: [],
    keywords: [],
    corrections: [],
    authors: [],
    dataBanks: [],
    chemicals: [],
    substances: [],
  };
  const make = (pmid, title, text, publicationTypes = ["Randomized Controlled Trial"]) => ({
    ...base,
    pmid,
    title,
    abstract: text,
    abstractSections: [{ label: "", text }],
    publicationTypes,
  });
  const long =
    " The primary endpoint was response at 24 weeks. Response occurred in 45.0% of patients versus 20.0% in the control group (P<0.001). Adverse events were similar. The study enrolled 300 patients in 20 centres and follow-up lasted 52 weeks.".repeat(
      2,
    );
  const topic = (id) => TOPICS.find((t) => t.id === id);
  const verdict = (r, id, retraction) => rankAll([{ ...r, ...(retraction ? { publicationTypes: ["Retracted Publication"] } : {}) }], topic(id), { now })[0];
  assert.equal(
    verdict(
      make("1", "Semaglutide for obesity: protocol for a randomised trial", `This protocol describes a trial of semaglutide.${long}`, [
        "Clinical Trial Protocol",
      ]),
      "peptides",
    ).exclusion,
    "protocol",
  );
  assert.equal(verdict(make("2", "Semaglutide in obesity", `Semaglutide was compared with placebo.${long}`), "peptides", true).exclusion, "retracted");
  const cart = buildDossier(
    make(
      "3",
      "Anti-BCMA CAR-T cells (ciltacabtagene autoleucel) in multiple myeloma",
      `Ciltacabtagene autoleucel, a CAR-T cell therapy, was compared with standard of care.${long}`,
    ),
  );
  assert.ok(cart.assertions.length >= 3 && cart.population.n === 300, JSON.stringify(cart.population));
  const glp = buildDossier(
    make("4", "GLP-1 receptor agonists and cardiovascular outcomes", `GLP-1 receptor agonists were compared with placebo.${long}`, ["Observational Study"]),
  );
  assert.equal(glp.study.class, "clinical");
  const bio = buildDossier(
    make(
      "5",
      "Adalimumab biosimilar versus reference adalimumab in rheumatoid arthritis",
      `An adalimumab biosimilar was compared with reference adalimumab.${long}`,
    ),
  );
  assert.ok(bio.arms.some((a) => a.biosimilar) && bio.arms.some((a) => a.control === "reference"));
  const generic = buildDossier(
    make("6", "Generic dabigatran versus branded dabigatran in atrial fibrillation", `Generic dabigatran was compared with branded dabigatran.${long}`),
  );
  assert.ok(!generic.arms.some((a) => a.biosimilar), "un générique n'est pas un biosimilaire");
});
