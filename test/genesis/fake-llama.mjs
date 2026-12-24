/** Faux llama-server : même interface, aucun modèle. Le comportement vient du nom du fichier de modèle. */
import http from "node:http";
import path from "node:path";
const arg = (n) => process.argv[process.argv.indexOf(n) + 1];
const mode = path.basename(arg("-m"));
if (mode.startsWith("plante")) {
  console.error("error: failed to load model");
  process.exit(1);
}
if (mode.startsWith("carte") && arg("-ngl") !== "0") {
  console.error("error: vulkan device lost");
  process.exit(1);
}
let calls = 0;
http
  .createServer(async (req, res) => {
    const out = (status, body) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(body));
    };
    if (req.url === "/health") return out(200, { status: "ok" });
    if (req.headers.authorization !== `Bearer ${process.env.LLAMA_API_KEY}`) return out(401, { error: "jeton" });
    let text = "";
    for await (const c of req) text += c;
    const body = JSON.parse(text);
    calls++;
    if (mode.startsWith("lent")) await new Promise((r) => setTimeout(r, 60_000));
    if (req.url === "/v1/embeddings") return out(200, { data: body.input.map((t, index) => ({ index, embedding: [t.length, 3, 4] })).reverse() });
    const content = mode.startsWith("illisible")
      ? "{"
      : JSON.stringify({
          n: calls,
          ngl: arg("-ngl"),
          offline: process.argv.includes("--offline"),
          host: arg("--host"),
          secret: process.argv.some((a) => a === process.env.LLAMA_API_KEY),
        });
    out(200, {
      choices: [{ finish_reason: mode.startsWith("tronque") ? "length" : "stop", message: { content } }],
      usage: { prompt_tokens: 10, completion_tokens: 5 },
      timings: { predicted_per_second: 42 },
    });
  })
  .listen(Number(arg("--port")), "127.0.0.1");
