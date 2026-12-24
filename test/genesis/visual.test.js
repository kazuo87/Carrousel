/** Atelier d'images : reproductible, honnête sur ce qu'il montre, sans service distant. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { compose } from "../../src/genesis/visual/scenes.js";
import { encodeJpeg } from "../../src/genesis/visual/jpeg.js";
import { Studio, themeFor } from "../../src/genesis/visual/studio.js";
import { readStructure } from "../../src/genesis/sources/clients.js";
import { tmpDir } from "../helpers.js";

const RING = {
  atoms: [
    ["C", 0, 1, 0.1],
    ["C", 0.9, 0.5, 0],
    ["N", 0.9, -0.5, 0],
    ["C", 0, -1, -0.1],
    ["C", -0.9, -0.5, 0],
    ["O", -0.9, 0.5, 0],
  ],
  bonds: [
    [0, 1, 2],
    [1, 2, 1],
    [2, 3, 2],
    [3, 4, 1],
    [4, 5, 1],
    [5, 0, 1],
  ],
};

test("couverture : même graine, même image ; vraie molécule et évocation ne sont jamais confondues", async () => {
  const t = await tmpDir("atelier-");
  const studio = new Studio({ imagesDir: t.dir, width: 96 });
  const ask = (o) => studio.paint({ id: "a", seed: "1", topic: { theme: "molecule", hue: 200 }, ...o });
  const one = await ask({});
  assert.equal(one.sha256, (await ask({})).sha256);
  assert.notEqual(one.sha256, (await ask({ seed: "2" })).sha256);
  assert.equal(one.nature, "conceptual");
  assert.match(one.alts.fr, /conceptuelle/);
  const real = await ask({ compound: { name: "Exemplaxib", cid: 7, structure: RING } });
  assert.deepEqual([real.nature, real.subject], ["structure", { name: "Exemplaxib", cid: 7 }]);
  assert.match(real.alts.en, /Exemplaxib, from PubChem/);
  const file = fs.readFileSync(path.join(t.dir, real.file));
  assert.deepEqual([file.readUInt16BE(0), file.readUInt16BE(file.length - 2)], [0xffd8, 0xffd9]);
  assert.deepEqual(fs.readdirSync(t.dir), ["a.jpg"], "aucun fichier temporaire oublié");
  await t.cleanup();
});

test("molécule rendue : autant d'atomes que la source, chaque liaison entre les bons atomes", () => {
  const { scene } = compose({ seed: "1", theme: "molecule", hue: 10, structure: RING });
  assert.equal(scene.shapes.filter((s) => s.kind === 0).length, RING.atoms.length);
  // Deux moitiés par trait, deux traits par liaison double.
  assert.equal(
    scene.shapes.filter((s) => s.kind === 1).length,
    RING.bonds.reduce((n, [, , o]) => n + o * 2, 0),
  );
});

test("aucune scène conceptuelle ne contient de texte, et une structure inexploitable n'est pas dessinée", () => {
  for (const theme of ["antibody", "peptide", "helix", "capsule", "molecule", "cells", "trial"]) {
    const { scene, nature } = compose({ seed: "x", theme, hue: 120 });
    assert.equal(nature, "conceptual");
    assert.ok(scene.shapes.length > 20 && scene.shapes.every((s) => [...s.a, s.r, ...s.color].every(Number.isFinite)), theme);
    assert.ok(!/text|label/i.test(JSON.stringify(Object.keys(scene))));
  }
  assert.equal(compose({ seed: "x", theme: "cells", hue: 1, structure: { atoms: RING.atoms.slice(0, 3), bonds: [] } }).nature, "conceptual");
});

test("le sujet réel l'emporte sur la rubrique", () => {
  const topic = { theme: "capsule" };
  assert.deepEqual(
    [["adalimumab"], ["semaglutide"], ["inclisiran"], ["dapagliflozin"], []].map((d) => themeFor(d, topic)),
    ["antibody", "peptide", "helix", "capsule", "capsule"],
  );
});

test("coordonnées PubChem en trois dimensions lues telles quelles", () => {
  const rec = {
    PC_Compounds: [
      {
        atoms: { aid: [1, 2], element: [8, 7] },
        bonds: { aid1: [1], aid2: [2], order: [1] },
        coords: [{ aid: [1, 2], conformers: [{ x: [0, 1.234], y: [0, 1], z: [0.5, -2] }] }],
      },
    ],
  };
  assert.deepEqual(readStructure(rec).atoms, [
    ["O", 0, 0, 0.5],
    ["N", 1.23, 1, -2],
  ]);
  delete rec.PC_Compounds[0].coords[0].conformers[0].z;
  assert.deepEqual(readStructure(rec).atoms[0], ["O", 0, 0]);
});

test("JPEG : un aplat se compresse en quelques centaines d'octets et garde ses dimensions", () => {
  const j = encodeJpeg({ width: 40, height: 24, data: new Uint8Array(40 * 24 * 3).fill(128) });
  const at = j.indexOf(Buffer.from([0xff, 0xc0]));
  assert.deepEqual([j.readUInt16BE(at + 5), j.readUInt16BE(at + 7)], [24, 40]);
  assert.ok(j.length < 1000);
});
