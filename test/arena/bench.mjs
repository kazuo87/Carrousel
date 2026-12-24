/**
 * Banc d'essai de la rédaction locale : le code de production, un vrai modèle, de vraies notices.
 *   node test/arena/bench.mjs <modèle> [--fixtures | --set essai|reserve] [--shard i/n] [--limit n] [--texts]
 * Aucune clé, aucun service payant : le gouverneur strict refuse tout hôte qui n'est pas une source ou un téléchargement approuvé.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Database } from "../../src/db/database.js";
import { EventBus } from "../../src/genesis/bus.js";
import { CostGovernor } from "../../src/genesis/governor.js";
import { Installer } from "../../src/genesis/local/installer.js";
import { LocalProvider } from "../../src/genesis/local/provider.js";
import { assembleContent, complete, translateRows, writeMaster } from "../../src/genesis/local/compose.js";
import { backRequest } from "../../src/genesis/local/writer.js";
import { scanResources } from "../../src/genesis/resources.js";
import { buildDossier } from "../../src/genesis/science/dossier.js";
import { namesDrug } from "../../src/genesis/science/names.js";
import { classifyStudy } from "../../src/genesis/science/study.js";
import { verifyArticle } from "../../src/genesis/science/evidence.js";
import { copied } from "../../src/genesis/science/originality.js";
import { PubMedClient } from "../../src/pubmed.js";
import { seal } from "./seal.mjs";

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? true);
};
const modelId = process.argv[2];
const dir = process.env.ARENA_DIR ?? path.join(os.tmpdir(), "genesis-arena");
const settings = { costPolicy: "ZERO_API_STRICT", localModel: modelId, localThreads: Number(process.env.ARENA_THREADS ?? 0), localGpu: true };
const db = await Database.open(":memory:");
const governor = new CostGovernor({ db, settings: { get: (k) => settings[k] }, bus: new EventBus(db) });
const install = new Installer({ dir, governor, onProgress: () => {} });
console.log("MACHINE", JSON.stringify(await scanResources({ dataDir: dir })));
let t = Date.now();
const done = await install.install(modelId);
console.log("INSTALLATION", modelId, JSON.stringify(done), `${Math.round((Date.now() - t) / 1000)} s`, install.executable);
if (!done.ok) process.exit(1);
const provider = new LocalProvider({ install, settings: { get: (k) => settings[k] }, governor, log: (m) => console.log("  ", m) });

let records;
if (process.argv.includes("--fixtures")) {
  const { parsePubmedXml } = await import("../../src/pubmed.js");
  records = parsePubmedXml(fs.readFileSync(new URL("../fixtures/efetch-sample.xml", import.meta.url), "utf8")).filter((r) => !/^Erratum/.test(r.title));
} else {
  let pmids = JSON.parse(fs.readFileSync(new URL("./dossiers.json", import.meta.url), "utf8"))[arg("--set")].map((d) => d.pmid);
  const [i, n] = String(arg("--shard") ?? "0/1")
    .split("/")
    .map(Number);
  pmids = pmids.filter((_, k) => k % n === i).slice(0, Number(arg("--limit") ?? 999));
  const client = new PubMedClient({ baseUrl: "https://eutils.ncbi.nlm.nih.gov/entrez/eutils", tool: "carrousel-genesis", fetchImpl: governor.fetch });
  records = await client.fetchArticles(pmids);
}

const rows = [];
const sealed = [];
for (const record of records) {
  const dossier = buildDossier(record);
  const calls = [];
  const generate = async ({ task, ...request }) => {
    const r = await provider.generate(request).catch((err) => {
      calls.push({ task, error: err.kind ?? err.message, ms: err.measures?.durationMs, out: err.usage?.output_tokens });
      throw err;
    });
    calls.push({
      task,
      ms: r.measures.durationMs,
      in: r.usage.input_tokens,
      out: r.usage.output_tokens,
      tps: r.measures.tokensPerSecond,
      ram: r.measures.ramMb,
      cpu: r.measures.cpuMs,
    });
    return r;
  };
  const row = { pmid: record.pmid, study: dossier.study.type, assertions: dossier.assertions.length };
  t = Date.now();
  try {
    const master = await writeMaster(dossier, generate);
    const fr = await translateRows(master.rows, "fr", dossier, generate);
    const ar = await translateRows(fr.rows, "ar", dossier, generate, { backCheck: process.argv.includes("--back-check") });
    const final = ar.rows;
    if (process.argv.includes("--back")) {
      const r = await generate({
        ...backRequest(
          final.map((x) => x.ar),
          "ar",
        ),
        task: "back-ar",
      });
      final.forEach((x, i) => (x.back = Object.values(r.data)[0][i]));
    }
    const logs = [...master.log, ...fr.log, ...ar.log];
    Object.assign(row, {
      written: master.written,
      kept: final.length,
      complete: complete(final),
      first: logs.filter((l) => l.stage === "first").length,
      dropped: logs.filter((l) => l.stage === "dropped").length,
      doubts: final.flatMap((x) => x.doubt ?? []).length,
      codes: count(logs.flatMap((l) => l.issues.map((i) => `${l.lang}:${i.code}`))),
    });
    if (row.complete) {
      const content = Object.fromEntries(
        ["fr", "en", "ar"].map((l) => [
          l,
          assembleContent(
            final.map((s) => ({ ...s, text: s[l] })),
            l,
            dossier,
          ),
        ]),
      );
      const v = verifyArticle({
        record,
        canonical: {},
        content,
        study: classifyStudy(record),
        claims: [],
        drugs: dossier.drugs.filter((d) => namesDrug(record.title, d)).slice(0, 2),
        retraction: "none",
      });
      row.verdict = v.verdict;
      row.issues = v.issues.map((i) => `${i.lang ?? ""}:${i.code}${i.value ? `=${i.value}` : ""}`);
      const c = copied(final.map((s) => s.en).join(" "), record.abstract);
      row.copy = [c.longest, Math.round(c.share * 100) / 100];
    }
    sealed.push({ pmid: record.pmid, title: record.title, study: dossier.study, assertions: dossier.assertions, arms: dossier.arms, rows: final, logs });
    if (process.argv.includes("--texts"))
      for (const s of final) console.log(`TEXTE ${record.pmid} ${s.slot} [${s.refs.length > 4 ? "*" : s.refs}]\n   EN ${s.en}\n   FR ${s.fr}\n   AR ${s.ar}`);
    if (process.argv.includes("--texts"))
      for (const l of logs)
        console.log(`REFUS ${record.pmid} ${l.stage} ${l.lang} ${l.slot} ${l.issues.map((i) => `${i.code}${i.value ? `=${i.value}` : ""}`)} | ${l.text}`);
  } catch (err) {
    row.error = `${err.kind ?? ""} ${err.message}`.slice(0, 200);
  }
  row.seconds = Math.round((Date.now() - t) / 100) / 10;
  row.out = calls.reduce((n, c) => n + (c.out ?? 0), 0);
  row.tps = Math.round((calls.find((c) => c.tps)?.tps ?? 0) * 10) / 10;
  row.ram = Math.round(Math.max(0, ...calls.map((c) => c.ram ?? 0)));
  row.calls = calls.map((c) => `${c.task}:${Math.round((c.ms ?? 0) / 1000)}s/${c.out ?? 0}${c.error ? `!${c.error}` : ""}`).join(" ");
  rows.push(row);
  console.log("LIGNE", JSON.stringify(row));
}
if (process.argv.includes("--semantic")) await semantic(sealed);
await provider.stop();
if (!process.argv.includes("--fixtures")) seal(`${modelId}-${String(arg("--shard") ?? "0/1").replace("/", "-")}`, sealed);
const ok = rows.filter((r) => r.complete);
const times = rows.map((r) => r.seconds).sort((a, b) => a - b);
console.log(
  "BILAN",
  JSON.stringify({
    model: modelId,
    notices: rows.length,
    complets: ok.length,
    verdicts: count(rows.map((r) => r.verdict ?? (r.error ? "erreur" : "incomplet"))),
    phrasesEcrites: sum("written"),
    phrasesGardees: sum("kept"),
    p50: times[Math.floor(times.length / 2)],
    p95: times[Math.min(times.length - 1, Math.ceil(times.length * 0.95) - 1)],
    jetonsParSeconde: rows[0]?.tps,
    ramMo: Math.max(...rows.map((r) => r.ram)),
    sorties: governor.summary(),
  }),
);
/**
 * Le contrôle du sens distingue-t-il une phrase appuyée sur sa preuve d'une phrase appuyée sur une autre preuve de la
 * même étude ? C'est le cas difficile : même sujet, même vocabulaire.
 */
async function semantic(items) {
  console.log("INSTALLATION vecteurs", JSON.stringify(await install.install("qwen3-embedding-0.6b")));
  const dot = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0);
  const out = { evidence: { fr: [[], []], en: [[], []], ar: [[], []] }, cross: { fr: [[], []], ar: [[], []] } };
  const t0 = Date.now();
  let texts = 0;
  for (const a of items) {
    const rows = a.rows.filter((r) => !["title", "dek"].includes(r.slot) && r.refs.length <= 3);
    if (rows.length < 3) continue;
    const list = [...a.assertions.map((x) => x.quote), ...rows.flatMap((r) => [r.en, r.fr, r.ar])];
    texts += list.length;
    const v = await provider.embed(list);
    const at = new Map(a.assertions.map((x, i) => [x.id, v[i]]));
    const vec = (i, k) => v[a.assertions.length + i * 3 + k];
    rows.forEach((r, i) => {
      const others = a.assertions.filter((x) => !r.refs.includes(x.id)).map((x) => at.get(x.id));
      for (const [k, l] of ["en", "fr", "ar"].entries()) {
        out.evidence[l][0].push(Math.max(...r.refs.map((id) => dot(vec(i, k), at.get(id)))));
        for (const o of others) out.evidence[l][1].push(dot(vec(i, k), o));
        if (l === "en") continue;
        out.cross[l][0].push(dot(vec(i, k), vec(i, 0)));
        rows.forEach((_, j) => j !== i && out.cross[l][1].push(dot(vec(i, k), vec(j, 0))));
      }
    });
  }
  const q = (x, p) => {
    const s = [...x].sort((a, b) => a - b);
    return Math.round(s[Math.min(s.length - 1, Math.floor(p * s.length))] * 1000) / 1000;
  };
  const auc = ([p, n]) =>
    Math.round((p.reduce((s, x) => s + n.reduce((k, y) => k + (x > y ? 1 : x === y ? 0.5 : 0), 0), 0) / (p.length * n.length)) * 1000) / 1000;
  for (const [kind, langs] of Object.entries(out))
    for (const [l, pair] of Object.entries(langs))
      console.log(
        "SENS",
        JSON.stringify({
          kind,
          lang: l,
          justes: pair[0].length,
          fausses: pair[1].length,
          auc: auc(pair),
          justes_p1_p5_p50: [q(pair[0], 0.01), q(pair[0], 0.05), q(pair[0], 0.5)],
          fausses_p50_p95: [q(pair[1], 0.5), q(pair[1], 0.95)],
          seuils: Object.fromEntries(
            [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75].map((s) => [s, [pair[0].filter((x) => x < s).length, pair[1].filter((x) => x < s).length]]),
          ),
        }),
      );
  console.log("SENS", JSON.stringify({ textes: texts, secondes: Math.round((Date.now() - t0) / 1000) }));
}
function count(list) {
  const o = {};
  for (const x of list) o[x] = (o[x] ?? 0) + 1;
  return o;
}
function sum(k) {
  return rows.reduce((n, r) => n + (r[k] ?? 0), 0);
}
process.exit(0);
