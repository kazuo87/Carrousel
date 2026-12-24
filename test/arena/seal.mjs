/**
 * Les journaux de compilation sont publics et les résumés appartiennent à leurs éditeurs : ce qui les contient est
 * chiffré avant affichage. La clé privée n'est ni dans le dépôt ni sur le serveur d'essai.
 */
import { constants, createCipheriv, createDecipheriv, privateDecrypt, publicEncrypt, randomBytes } from "node:crypto";
import fs from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

export function seal(label, value) {
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(gzipSync(JSON.stringify(value))), cipher.final()]);
  const pem = fs.readFileSync(new URL("./public.pem", import.meta.url));
  const head = publicEncrypt({ key: pem, padding: constants.RSA_PKCS1_OAEP_PADDING }, Buffer.concat([key, iv, cipher.getAuthTag()]));
  const text = Buffer.concat([head, body]).toString("base64");
  const parts = text.match(/.{1,8000}/g);
  parts.forEach((p, i) => console.log(`SCELLE ${label} ${i + 1}/${parts.length} ${p}`));
}

/** node test/arena/seal.mjs clé.pem journal.log → une ligne JSON par bloc : {label, value} */
if (process.argv[1]?.endsWith("seal.mjs") && process.argv.length > 3) {
  const pem = fs.readFileSync(process.argv[2]);
  const blocks = new Map();
  for (const m of fs.readFileSync(process.argv[3], "utf8").matchAll(/SCELLE (\S+) (\d+)\/(\d+) ([A-Za-z0-9+/=]+)/g)) {
    const b = blocks.get(m[1]) ?? [];
    b[Number(m[2]) - 1] = m[4];
    blocks.set(m[1], b);
  }
  for (const [label, parts] of blocks) {
    const data = Buffer.from(parts.join(""), "base64");
    const size = 384;
    const head = privateDecrypt({ key: pem, padding: constants.RSA_PKCS1_OAEP_PADDING }, data.subarray(0, size));
    const d = createDecipheriv("aes-256-gcm", head.subarray(0, 32), head.subarray(32, 44));
    d.setAuthTag(head.subarray(44));
    console.log(JSON.stringify({ label, value: JSON.parse(gunzipSync(Buffer.concat([d.update(data.subarray(size)), d.final()]))) }));
  }
}
