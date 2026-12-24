/** Couleurs de fond lues dans la scène elle-même, pour que l'essai de contraste porte sur ce qui est peint. */
import fs from "node:fs";
const text = fs.readFileSync(new URL("../../ui/lib/stage.js", import.meta.url), "utf8");
const read = (part) =>
  Object.fromEntries([...part.matchAll(/(\w+): \[("#[0-9a-f]{6}", "#[0-9a-f]{6}", "#[0-9a-f]{6}")\]/g)].map((m) => [m[1], JSON.parse(`[${m[2]}]`)]));
const [dark, light] = text.split("FIELDS_LIGHT = {");
export const FIELDS = read(dark);
export const FIELDS_LIGHT = { ...read(light), scriptoria: FIELDS.scriptoria };
