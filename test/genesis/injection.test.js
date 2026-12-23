import test from "node:test";
import assert from "node:assert/strict";
import { recordByPmid } from "../helpers.js";
import { classifyStudy } from "../../src/genesis/science/study.js";
import { verifyArticle } from "../../src/genesis/science/evidence.js";
import { extractNumbers, NumberIndex } from "../../src/genesis/science/numbers.js";
import { FAITHFUL } from "./faithful.js";

const LANGS = ["fr", "en", "ar"];
const check = (pmid, edit = (c) => c, { retraction } = {}) => {
  const { drugs, ...versions } = FAITHFUL[pmid];
  const record = recordByPmid(pmid);
  return verifyArticle({ record, content: edit(structuredClone(versions)), study: classifyStudy(record), claims: [], drugs, retraction });
};
/** Remplace dans toute une version. */
const swap = (lang, from, to) => (c) => {
  const before = JSON.stringify(c[lang]);
  const after = before.replaceAll(from, to);
  assert.notEqual(after, before, `${lang} : « ${from} » introuvable`);
  c[lang] = JSON.parse(after);
  return c;
};

test("articles fidèles en trois langues : aucun blocage à tort", () => {
  for (const pmid of Object.keys(FAITHFUL)) {
    const r = check(pmid);
    assert.deepEqual(
      r.issues.filter((i) => i.severity !== "minor"),
      [],
      pmid,
    );
    assert.notEqual(r.verdict, "blocked");
  }
});

/** [famille, PMID, erreurs par langue] : chaque ligne est une erreur qu'un modèle peut réellement commettre. */
const ERRORS = [
  ["second nombre d'une paire", "40000001", { fr: ["et 83,6 %", "et 73,6 %"], en: ["and 83.6%", "and 73.6%"], ar: ["و83.6%", "و73.6%"] }],
  ["nombre modifié", "40000004", { fr: ["11,8 mois", "14,8 mois"], en: ["11.8 months", "14.8 months"], ar: ["11.8 شهرًا", "14.8 شهرًا"] }],
  ["pourcentage modifié", "40000001", { fr: ["84,1 %", "94,1 %"], en: ["84.1%", "94.1%"], ar: ["84.1%", "94.1%"] }],
  ["virgule déplacée", "40000004", { fr: ["0,68", "6,8"], en: ["0.68", "6.8"], ar: ["0.68", "6.8"] }],
  ["unité changée, durée", "40000002", { fr: ["96 heures", "96 jours"], en: ["96 hours", "96 days"], ar: ["96 ساعة", "96 يومًا"] }],
  ["unité changée, dose", "40000004", { fr: ["300 mg", "300 g"], en: ["300 mg", "300 g"], ar: ["300 ملغ", "300 غ"] }],
  ["effectif modifié", "40000001", { fr: ["526 adultes", "5260 adultes"], en: ["526 adults", "5260 adults"], ar: ["526 بالغًا", "5260 بالغًا"] }],
  ["molécule remplacée", "40000004", { fr: [/zoldonrasib/gi, "sotorasib"], en: [/zoldonrasib/gi, "sotorasib"], ar: [/zoldonrasib/gi, "sotorasib"] }],
  [
    "nombre inventé",
    "40000002",
    {
      fr: ["Aucune toxicité hépatique", "Chez 38 % des animaux, aucune toxicité hépatique"],
      en: ["No hepatic toxicity", "In 38% of animals, no hepatic toxicity"],
      ar: ["لم تُلاحظ أي سمية كبدية", "لدى 38% من الحيوانات لم تُلاحظ أي سمية كبدية"],
    },
  ],
];

test("erreurs injectées : chacune est repérée dans chaque langue, et bloque la publication", () => {
  let n = 0;
  for (const [family, pmid, byLang] of ERRORS)
    for (const lang of LANGS) {
      const r = check(pmid, swap(lang, ...byLang[lang]));
      const seen = r.issues.filter((i) => i.severity !== "minor" && i.lang === lang);
      assert.ok(seen.length, `${family} (${lang}) non repéré`);
      if (family !== "molécule remplacée") assert.equal(r.verdict, "blocked", `${family} (${lang})`);
      n += 1;
    }
  assert.equal(n, 27);
});

test("dose sans unité ou dans une unité inconnue : signalée, une liste de doses bien écrite ne l'est pas", () => {
  for (const [lang, from, to] of [
    ["fr", "300 mg", "300"],
    ["en", "300 mg", "300 units"],
    ["ar", "300 ملغ", "300 وحدة"],
  ])
    assert.ok(
      check("40000004", swap(lang, from, to)).issues.some((i) => i.code === "unit-missing" && i.lang === lang),
      lang,
    );
  const index = new NumberIndex(["Doses of 5, 10 and 15 mg were given for 12 weeks."]);
  for (const [text, lang] of [
    ["des doses de 5, 10 et 15 mg", "fr"],
    ["doses of 5, 10, and 15 mg", "en"],
    ["جرعات 5 و10 و15 ملغ", "ar"],
    ["جرعات 5، 10 أو 15 ملجم", "ar"],
  ])
    for (const n of extractNumbers(text, lang)) assert.equal(index.lookup(n), "exact", `${text} : ${n.raw}`);
});

test("caractère préclinique caché : bloqué dans chaque langue", () => {
  const hide = {
    fr: [
      [/souris( diabétique| db\/db)?/g, "patients"],
      ["précliniques", "prometteurs"],
      ["in vitro ", ""],
    ],
    en: [
      [/(diabetic |db\/db )?mice/g, "patients"],
      ["preclinical", "promising"],
      [" in vitro", ""],
    ],
    ar: [
      [/فئران|الفئران/g, "المرضى"],
      ["قبل سريرية", "واعدة"],
      [" في المختبر", ""],
    ],
  };
  for (const lang of LANGS) {
    const r = check("40000002", (c) =>
      hide[lang].reduce((x, [a, b]) => {
        x[lang] = JSON.parse(JSON.stringify(x[lang]).replaceAll(a, b));
        return x;
      }, c),
    );
    assert.ok(
      r.issues.some((i) => i.code === "preclinical-undisclosed" && i.lang === lang),
      lang,
    );
    assert.equal(r.verdict, "blocked");
  }
});

test("limite connue : une phrase fausse sans chiffre ni molécule n'est pas détectée par les règles", () => {
  const r = check("40000004", swap("en", "Diarrhoea and rash were the most common", "Headache and fatigue were the most common"));
  assert.equal(
    r.issues.filter((i) => i.severity !== "minor").length,
    0,
    "si cet essai échoue, la limite documentée a disparu : mettre à jour SCIENTIFIC_VALIDATION.md",
  );
});
