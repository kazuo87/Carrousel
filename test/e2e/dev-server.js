/**
 * Interface Genesis dans un navigateur ordinaire, pour les essais visuels : moteur réel, sources simulées.
 * Usage : node test/e2e/dev-server.js [cycles] [--ia]    → http://127.0.0.1:8790
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createGenesisRouter } from "../../src/genesis/router.js";
import { FakeProvider, fakeNetwork, manyRecords, openWorld } from "../genesis/world.js";
import { FakeLocal } from "../genesis/fake-local.js";

const UI = path.resolve(import.meta.dirname, "../../ui");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
};
const SHIM = `const subs=[];new EventSource("/__events").onmessage=(e)=>subs.forEach((f)=>f(JSON.parse(e.data)));
window.genesis={request:async(method,path,body)=>{const r=await fetch("/__request",{method:"POST",body:JSON.stringify({method,path,body})});return r.json()},onEvent:(f)=>subs.push(f),onEngineState:()=>{},
desktop:{status:async()=>({version:"2.0.0",electron:"—",chrome:"—",node:"—",platform:"essai",packaged:false,storageMode:"essai",engine:"running",preferences:{runInBackground:false,launchAtLogin:false},vault:{encryption:true,secrets:{anthropic:"absent",openai:"absent",ncbi:"absent"}}}),setSecret:async()=>({ok:true}),setPreference:async()=>({ok:true}),openDataFolder:async()=>({ok:true}),importFolder:async()=>({ok:false,error:"cancelled"}),backup:async()=>({ok:false,error:"cancelled"}),exportLedger:async()=>({ok:true,operations:3}),adoptModel:async()=>({ok:false,error:"cancelled"})}};`;

export async function startDevServer({ cycles = 14, ai = true, port = 0, review = true, minutes = 17, zero = false, coverWidth = 320 } = {}) {
  const start = Date.now() - cycles * minutes * 60_000;
  const provider = new FakeProvider(null);
  const world = await openWorld({
    at: new Date(start).toISOString(),
    secrets: ai ? { anthropic: "essai" } : {},
    provider,
    coverWidth,
    // GENESIS ZERO : politique stricte et modèle local simulé, pour voir la file de relecture et le tableau économique.
    ...(zero ? { local: new FakeLocal({ embeddings: "ok" }), settings: { costPolicy: "ZERO_API_STRICT", autoPublish: false } } : {}),
    network: fakeNetwork({ records: manyRecords(12, { today: new Date() }) }),
  });
  for (let i = 0; i < cycles; i++) {
    provider.script =
      review && i === cycles - 2
        ? async (req) => {
            if (!req.schema.properties.versions) return null;
            const { answer } = await import("../genesis/world.js");
            const data = answer(req);
            data.versions.fr.summary += " Une baisse de 93,7 % a été observée.";
            return data;
          }
        : null;
    await world.cycle();
    world.clock.at = Math.min(Date.now(), world.clock.at + minutes * 60_000);
  }
  world.options.now = () => new Date();
  const tick = setInterval(() => {
    world.clock.at = Date.now();
  }, 200);
  const handle = createGenesisRouter(world.g);
  const streams = new Set();
  world.g.bus.on((event) => {
    for (const r of streams) r.write(`data: ${JSON.stringify({ type: "genesis", event })}\n\n`);
  });
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    const out = (status, body, type = "application/json") => {
      res.writeHead(status, { "Content-Type": type });
      res.end(body);
    };
    if (url.pathname === "/__events") {
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.write(":\n\n");
      streams.add(res);
      req.on("close", () => streams.delete(res));
      return;
    }
    if (url.pathname === "/__shim.js") return out(200, SHIM, MIME[".js"]);
    if (url.pathname === "/__request") {
      let text = "";
      for await (const c of req) text += c;
      const { method, path: target, body } = JSON.parse(text);
      const [pathname, q = ""] = target.split("?");
      const r = await handle({ method, pathname, searchParams: new URLSearchParams(q), body });
      return out(200, JSON.stringify(r ?? { status: 404, body: {} }));
    }
    if (url.pathname.startsWith("/api/")) {
      const r = await handle({ method: "GET", pathname: decodeURIComponent(url.pathname), searchParams: url.searchParams });
      return out(r?.status ?? 404, JSON.stringify(r?.body ?? {}));
    }
    const file = url.pathname.startsWith("/images/") ? path.join(world.dir, url.pathname) : path.join(UI, url.pathname === "/" ? "index.html" : url.pathname);
    fs.readFile(file, (err, data) => {
      if (err) return out(404, "");
      if (file.endsWith("index.html"))
        data = String(data).replace('<script type="module" src="/main.js">', '<script src="/__shim.js"></script><script type="module" src="/main.js">');
      out(200, data, MIME[path.extname(file)] ?? "application/octet-stream");
    });
  });
  await new Promise((r) => server.listen(port, "127.0.0.1", r));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    world,
    close: async () => {
      clearInterval(tick);
      server.closeAllConnections();
      server.close();
      await world.close();
    },
  };
}

if (process.argv[1] === import.meta.filename)
  startDevServer({ port: 8790, cycles: Number(process.argv[2]) || 14, ai: process.argv.includes("--ia"), zero: process.argv.includes("--zero") }).then((s) =>
    console.log(s.url),
  );
