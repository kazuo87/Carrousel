/** Atelier d'images local : compose, calcule et enregistre une couverture. Aucun service distant, aucun modèle. */
import { createHash } from "node:crypto";
import fsp from "node:fs/promises";
import path from "node:path";
import { encodeJpeg } from "./jpeg.js";
import { render } from "./render.js";
import { compose } from "./scenes.js";

export const STUDIO_VERSION = 1;

/** Ce que montre l'image, pour qui ne la voit pas. */
const SUBJECT = {
  antibody: ["des anticorps", "antibodies", "أجسام مضادة"],
  peptide: ["une chaîne peptidique enroulée en hélice", "a peptide chain coiled into a helix", "سلسلة ببتيدية ملتفة"],
  helix: ["une double hélice", "a double helix", "لولب مزدوج"],
  capsule: ["des gélules", "capsules", "كبسولات دوائية"],
  molecule: ["des gélules", "capsules", "كبسولات دوائية"],
  cells: ["des bactéries parmi des cellules", "bacteria among cells", "بكتيريا بين خلايا"],
  trial: ["deux groupes de participants stylisés", "two groups of stylised participants", "مجموعتان من مشاركين مجرّدين"],
};
function describe(lang, nature, theme, compound) {
  const i = ["fr", "en", "ar"].indexOf(lang);
  if (nature === "structure")
    return [
      `Structure de ${compound.name} en boules et bâtonnets, d'après PubChem.`,
      `Ball-and-stick structure of ${compound.name}, from PubChem.`,
      `بنية ${compound.name} بنموذج الكرات والعصي، عن PubChem.`,
    ][i];
  const s = (SUBJECT[theme] ?? SUBJECT.capsule)[i];
  return [`Image conceptuelle : ${s}.`, `Conceptual image: ${s}.`, `صورة مفاهيمية: ${s}.`][i];
}

/** Le sujet réel l'emporte sur le thème de la rubrique : un anticorps n'est pas illustré par des gélules. */
export function themeFor(drugs, topic) {
  const [name = ""] = drugs;
  if (/mab(?:\b|-)|cept\b/i.test(name)) return "antibody";
  if (/(?:tide|relin|actide)\b/i.test(name)) return "peptide";
  if (/(?:siran|rsen|gene|cel)\b/i.test(name)) return "helix";
  return topic.theme;
}

export class Studio {
  id = "atelier";
  billing = "none";

  constructor({ imagesDir, width = 1280 }) {
    Object.assign(this, { imagesDir, width, height: Math.round((width * 9) / 16) });
  }

  /**
   * @param {{id: string, seed: string, topic: {theme: string, hue: number}, compound?: {cid: number, name: string, structure: object}|null, signal?: AbortSignal}} request
   */
  async paint({ id, seed, topic, compound = null, signal }) {
    const started = performance.now();
    const { scene, nature } = compose({ seed, theme: topic.theme, hue: topic.hue, structure: compound?.structure ?? null });
    const image = await render(scene, { width: this.width, height: this.height, samples: 2, signal });
    const data = encodeJpeg(image, 88);
    const file = `${id}.jpg`;
    // Écriture puis renommage : l'interface ne lit jamais une image à moitié écrite.
    await fsp.writeFile(path.join(this.imagesDir, `${file}.tmp`), data);
    await fsp.rename(path.join(this.imagesDir, `${file}.tmp`), path.join(this.imagesDir, file));
    return {
      file,
      url: `/images/${file}`,
      provider: "atelier",
      version: STUDIO_VERSION,
      nature,
      subject: nature === "structure" ? { name: compound.name, cid: compound.cid } : null,
      sha256: createHash("sha256").update(data).digest("hex"),
      renderMs: Math.round(performance.now() - started),
      prompt: null,
      alts: Object.fromEntries(["fr", "en", "ar"].map((l) => [l, describe(l, nature, topic.theme, compound)])),
    };
  }
}
