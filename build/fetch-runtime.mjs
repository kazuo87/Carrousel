/**
 * Prépare le moteur d'inférence livré avec l'application : archive officielle de llama.cpp, empreinte SHA-256
 * vérifiée, réduite aux fichiers utiles. Exécuté à la compilation, jamais sur l'ordinateur de l'utilisateur.
 *   node build/fetch-runtime.mjs [win32-x64|linux-x64]
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RUNTIME } from "../src/genesis/local/catalog.js";

const target = process.argv[2] ?? `${process.platform}-${process.arch}`;
const spec = RUNTIME.files[target];
if (!spec) throw new Error(`cible inconnue : ${target}`);
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "vendor", "llama");
const work = `${out}.tmp`;
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work, { recursive: true });

const res = await fetch(spec.url);
if (!res.ok) throw new Error(`téléchargement refusé : ${res.status}`);
const data = Buffer.from(await res.arrayBuffer());
const hash = createHash("sha256").update(data).digest("hex");
if (hash !== spec.sha256) throw new Error(`empreinte inattendue : ${hash}`);
const archive = path.join(work, path.basename(spec.url));
fs.writeFileSync(archive, data);
// tar lit aussi les ZIP sous Windows ; ailleurs, unzip.
if (archive.endsWith(".zip") && process.platform !== "win32") execFileSync("unzip", ["-q", archive, "-d", work]);
else execFileSync("tar", ["-xf", path.basename(archive)], { cwd: work });
fs.rmSync(archive);

// Seul le serveur est livré : ni client de discussion, ni outil de conversion, ni exécution à distance (rpc, connect).
const KEEP =
  /^(llama-server(\.exe|-impl\.dll)?|libllama-server-impl\.so.*|(lib)?(llama|llama-common|mtmd|ggml|ggml-base|ggml-vulkan|ggml-cpu(-[a-z0-9]+)?)\.(dll|so.*)|libomp\.dll|LICENSE.*)$/;
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
let bytes = 0;
for (const file of fs.readdirSync(work, { recursive: true, withFileTypes: true })) {
  if (file.isDirectory() || !KEEP.test(file.name)) continue;
  const from = path.join(file.parentPath, file.name);
  fs.cpSync(from, path.join(out, file.name), { verbatimSymlinks: true });
  bytes += fs.lstatSync(from).size;
}
fs.rmSync(work, { recursive: true, force: true });
fs.copyFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "licences", "llama.cpp.txt"), path.join(out, "LICENSE-llama.cpp"));
fs.writeFileSync(
  path.join(out, "PROVENANCE.json"),
  JSON.stringify({ name: RUNTIME.name, tag: RUNTIME.tag, licence: RUNTIME.licence, home: RUNTIME.home, url: spec.url, sha256: spec.sha256 }, null, 2),
);
if (!fs.readdirSync(out).some((f) => /^llama-server(\.exe)?$/.test(f))) throw new Error("llama-server absent de l'archive");
console.log(`llama.cpp ${RUNTIME.tag} (${target}) : ${fs.readdirSync(out).length} fichiers, ${Math.round(bytes / 1048576)} Mo`);
