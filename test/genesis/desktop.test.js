import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { Vault } from "../../desktop/vault.js";
import { resolveUserData } from "../../desktop/paths.js";
import { ROUTES, matchRoute } from "../../src/api/routes.js";
import { redactSecrets } from "../../src/api/redact.js";
import { AnthropicProvider } from "../../src/genesis/ai/anthropic.js";
import { costOf, estimateMax } from "../../src/genesis/ai/pricing.js";
import { createGenesisRouter } from "../../src/genesis/router.js";
import { tmpDir } from "../helpers.js";
import { startEngine } from "../../desktop/engine-host.js";
import { Database } from "../../src/db/database.js";
import { openWorld } from "./world.js";

const KEY = `sk-ant-api03-${"x".repeat(60)}`;
/** Chiffrement réversible d'essai : le texte clair ne doit jamais toucher le disque. */
const safeStorage = (available = true) => ({
  isAsyncEncryptionAvailable: async () => available,
  encryptStringAsync: async (s) => Buffer.from(`#${[...s].reverse().join("")}`),
  decryptStringAsync: async (b) => {
    const s = String(b);
    if (!s.startsWith("#")) throw new Error("clé d'un autre compte");
    return { result: [...s.slice(1)].reverse().join("") };
  },
});

test("coffre : clé chiffrée sur le disque, relue par le moteur, jamais montrée à l'interface", async () => {
  const t = await tmpDir();
  const v = await new Vault({ dir: t.dir, safeStorage: safeStorage() }).load();
  assert.deepEqual(await v.set("anthropic", "bonjour"), { ok: false, error: "format" });
  assert.deepEqual(await v.set("inconnu", KEY), { ok: false, error: "unknown" });
  assert.equal((await v.set("anthropic", ` ${KEY} `)).ok, true);
  assert.equal(fs.readFileSync(path.join(t.dir, "vault.json"), "utf8").includes(KEY), false);
  assert.equal(JSON.stringify(v.status()).includes("sk-"), false);
  const again = await new Vault({ dir: t.dir, safeStorage: safeStorage() }).load();
  assert.equal(again.values.anthropic, KEY);
  assert.equal((await again.set("anthropic", "")).ok, true);
  assert.equal(again.status().secrets.anthropic, "absent");
  await t.cleanup();
});

test("coffre : sans chiffrement du système, la clé est refusée plutôt qu'écrite en clair", async () => {
  const t = await tmpDir();
  const v = await new Vault({ dir: t.dir, safeStorage: safeStorage(false) }).load();
  assert.deepEqual(await v.set("anthropic", KEY), { ok: false, error: "encryption-unavailable" });
  assert.equal(fs.existsSync(path.join(t.dir, "vault.json")), false);
  await t.cleanup();
});

test("coffre : fichier venu d'un autre compte signalé illisible", async () => {
  const t = await tmpDir();
  fs.writeFileSync(path.join(t.dir, "vault.json"), JSON.stringify({ secrets: { anthropic: Buffer.from("autre").toString("base64") } }));
  const v = await new Vault({ dir: t.dir, safeStorage: safeStorage() }).load();
  assert.equal(v.status().secrets.anthropic, "unreadable");
  await t.cleanup();
});

test("données : dossier utilisateur séparé, version portable seulement si elle le demande", async () => {
  const t = await tmpDir();
  const exe = path.join(t.dir, "CARROUSEL_GENESIS.exe");
  const base = { env: {}, exePath: exe, defaultDir: path.join(t.dir, "AppData"), isPackaged: true };
  assert.equal(resolveUserData(base).dir, path.join(t.dir, "AppData"));
  fs.writeFileSync(path.join(t.dir, "portable.txt"), "");
  assert.equal(resolveUserData(base).dir, path.join(t.dir, "GenesisData"));
  assert.equal(
    resolveUserData({ ...base, exePath: "/tmp/x/app.exe", env: { PORTABLE_EXECUTABLE_DIR: t.dir } }).dir,
    path.join(t.dir, "GenesisData"),
    "exécutable en un seul fichier",
  );
  await t.cleanup();
});

test("routes : liste blanche fermée, aucune route de secret, chaque route a son traitement", async () => {
  for (const [m, p] of [
    ["POST", "/api/secret"],
    ["GET", "/api/../vault.json"],
    ["DELETE", "/api/articles/x"],
    ["PATCH", "/api/missions/x"],
    ["GET", "/api/missions/a/b/c"],
    ["get", "/api/health"],
  ])
    assert.equal(matchRoute(m, p), null, `${m} ${p}`);
  assert.ok(!ROUTES.some(([, p]) => /secret|vault|import|backup/.test(p)));
  const w = await openWorld();
  const handle = createGenesisRouter(w.g);
  for (const [method, pattern] of ROUTES) {
    const r = await handle({ method, pathname: pattern.replace(/:\w+/g, "x"), searchParams: new URLSearchParams(), body: {} });
    assert.ok(r && r.status < 500, `${method} ${pattern} : ${r?.status}`);
  }
  await w.close();
});

test("réglages : valeurs hors bornes refusées en bloc, clé inconnue comprise", async () => {
  const w = await openWorld();
  for (const patch of [
    { dailyBudgetUsd: -1 },
    { dailyBudgetUsd: "5" },
    { maxPerTopicPerDay: 5.5 },
    { timeZone: "Mars/Olympus" },
    { languages: [] },
    { anthropicKey: KEY },
    { ncbiEmail: "x" },
    { intervalMinutes: 0 },
    {},
    null,
  ])
    assert.equal(w.g.settings.update(patch).ok, false, JSON.stringify(patch));
  assert.equal(w.g.settings.update({ dailyBudgetUsd: 3, timeZone: "Mars/Olympus" }).ok, false);
  assert.equal(w.g.settings.get("dailyBudgetUsd"), 5, "tout ou rien");
  await w.close();
});

test("aucune clé dans la base ni dans les journaux", async () => {
  const w = await openWorld({ secrets: { anthropic: KEY } });
  await w.cycle();
  const dir = w.dir;
  w.g.bus.flush();
  w.g.db.db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  for (const f of fs.readdirSync(dir).filter((x) => x.startsWith("genesis.db"))) assert.equal(fs.readFileSync(path.join(dir, f)).includes(KEY), false, f);
  assert.equal(redactSecrets(`erreur avec ${KEY} et sk-proj-${"a".repeat(40)}`).includes("xxxx"), false);
  await w.close();
});

/* ------------------------------------------- Fournisseur Anthropic ------------------------------------------- */
const reply = (extra) => ({
  model: "claude-opus-5-5",
  stop_reason: "end_turn",
  content: [{ type: "text", text: '{"a":1}' }],
  usage: { input_tokens: 1000, output_tokens: 500 },
  ...extra,
});
const fake = (...answers) => {
  const calls = [];
  return {
    calls,
    beta: {
      messages: {
        stream: (params) => {
          calls.push(params);
          const x = answers.shift();
          return {
            finalMessage: async () => {
              if (x instanceof Error) throw x;
              return x;
            },
          };
        },
      },
    },
  };
};
const ask = { model: "claude-opus-5-5", system: "s", prompt: "p", schema: {}, maxTokens: 100, effort: "low", signal: new AbortController().signal };
const apiError = (Type, status, message, headers) => new Type(status, { error: { message } }, message, new Headers(headers));

test("Anthropic : réponse lue et chiffrée au tarif, sans réglage refusé par l'API", async () => {
  const client = fake(reply());
  const r = await new AnthropicProvider({ client }).generate(ask);
  assert.deepEqual(r.data, { a: 1 });
  assert.ok(Math.abs(r.usd - (1000 * 4 + 500 * 20) / 1e6) < 1e-12);
  const p = client.calls[0];
  assert.equal(p.output_config.format.type, "json_schema");
  for (const banned of ["temperature", "top_p", "tool_choice", "thinking"]) assert.equal(banned in p, false, banned);
});

test("Anthropic : chaque arrêt anormal est distingué et sa dépense comptée", async () => {
  for (const [stop, kind] of [
    ["refusal", "refusal"],
    ["max_tokens", "truncated"],
    ["schema_enforcement_failed", "schema"],
  ]) {
    await assert.rejects(new AnthropicProvider({ client: fake(reply({ stop_reason: stop })) }).generate(ask), (e) => e.kind === kind && e.usd > 0, stop);
  }
  await assert.rejects(
    new AnthropicProvider({ client: fake(reply({ content: [{ type: "text", text: "pas du json" }] })) }).generate(ask),
    (e) => e.kind === "schema" && e.usd > 0,
  );
});

test("Anthropic : erreurs typées, délai de reprise respecté, montant inconnu signalé", async () => {
  const kindOf = async (err) => {
    try {
      await new AnthropicProvider({ client: fake(err) }).generate(ask);
    } catch (e) {
      return [e.kind, e.usd, e.retryAfterMs];
    }
  };
  assert.deepEqual(await kindOf(apiError(Anthropic.AuthenticationError, 401, "invalid x-api-key")), ["auth", 0, null]);
  assert.deepEqual(await kindOf(apiError(Anthropic.RateLimitError, 429, "slow", { "retry-after": "30" })), ["rate-limit", 0, 30_000]);
  assert.deepEqual(await kindOf(apiError(Anthropic.BadRequestError, 400, "Your credit balance is too low")), ["billing", 0, null]);
  assert.deepEqual(await kindOf(apiError(Anthropic.InternalServerError, 529, "overloaded")), ["server", 0, null]);
  assert.deepEqual(await kindOf(new Anthropic.APIConnectionTimeoutError()), ["network", null, null]);
});

test("Anthropic : si le repli serveur n'est pas accepté, la requête repart sans lui", async () => {
  const client = fake(apiError(Anthropic.BadRequestError, 400, "unknown beta server-side-fallback"), reply());
  assert.deepEqual((await new AnthropicProvider({ client }).generate(ask)).data, { a: 1 });
  assert.equal("fallbacks" in client.calls[0], true);
  assert.equal("fallbacks" in client.calls[1], false);
});

test("tarifs : le majorant réservé couvre la dépense réelle, un modèle inconnu n'est jamais gratuit", () => {
  const max = estimateMax("claude-opus-5-5", { characters: 9000, maxTokens: 2000 });
  assert.ok(max >= costOf("claude-opus-5-5", { input_tokens: 2800, output_tokens: 2000 }));
  assert.ok(costOf("modele-inconnu", { input_tokens: 1000, output_tokens: 1000 }) > 0);
  assert.ok(
    costOf("claude-opus-5-5", {
      iterations: [
        { model: "claude-opus-5-5", input_tokens: 1000, output_tokens: 10 },
        { model: "claude-opus-4-8", input_tokens: 1000, output_tokens: 100 },
      ],
    }) > costOf("claude-opus-5-5", { input_tokens: 1000, output_tokens: 100 }),
  );
});

test("moteur du bureau : import d'un ancien dossier, second import sans effet, sauvegarde lisible", async () => {
  const t = await tmpDir("genesis-bureau-");
  const old = path.join(t.dir, "ancien", "data");
  fs.mkdirSync(old, { recursive: true });
  fs.writeFileSync(
    path.join(old, "articles.json"),
    JSON.stringify([
      {
        id: "pmid-7",
        createdAt: "2026-10-02T10:00:00Z",
        title: "Ancien",
        topic: { id: "peptides" },
        sections: [],
        keyPoints: [],
        source: { pmid: "7", title: "Old" },
      },
    ]),
  );
  const engine = await startEngine({ dataDir: path.join(t.dir, "moteur"), env: { AUTO_RUN: "false" }, onEvent: () => {} });
  assert.equal(engine.commands.import({ dir: t.dir }).ok, false, "dossier sans articles.json");
  const first = engine.commands.import({ dir: path.join(t.dir, "ancien") });
  assert.equal(first.totals.imported.articles, 1);
  assert.equal(engine.commands.import({ dir: old }).status, "déjà importé");
  const file = path.join(t.dir, "copie é.db");
  assert.equal((await engine.commands.backup({ file })).ok, true);
  await engine.stop();
  const copy = await Database.open(file);
  assert.equal(copy.integrity(), "ok");
  assert.equal(copy.get("SELECT count(*) n FROM articles").n, 1);
  copy.close();
  await t.cleanup();
});
