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
    const ar = await translateRows(fr.rows, "ar", dossier, generate);
    const final = ar.rows;
    const logs = [...master.log, ...fr.log, ...ar.log];
    Object.assign(row, {
      written: master.written,
      kept: final.length,
      complete: complete(final),
      first: logs.filter((l) => l.stage === "first").length,
      dropped: logs.filter((l) => l.stage === "dropped").length,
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
function count(list) {
  const o = {};
  for (const x of list) o[x] = (o[x] ?? 0) + 1;
  return o;
}
function sum(k) {
  return rows.reduce((n, r) => n + (r[k] ?? 0), 0);
}
process.exit(0);
