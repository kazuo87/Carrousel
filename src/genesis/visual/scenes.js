/**
 * Compositions des couvertures. Deux natures, jamais confondues :
 *   « structure »  : la vraie molécule, atomes et liaisons de PubChem ;
 *   « conceptual » : une évocation du domaine. Ni courbe, ni valeur, ni séquence, ni texte : rien qui ressemble à une donnée.
 */
import { cross, norm, sub } from "./render.js";

export function random(seed) {
  let a = 0;
  for (const c of String(seed)) a = (Math.imul(a, 31) + c.charCodeAt(0)) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Couleur en lumière linéaire, à partir d'une teinte. */
export function hsl(h, s, l) {
  const f = (n) => {
    const k = (n + (((h % 360) + 360) % 360) / 30) % 12;
    const v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return [f(0), f(8), f(4)];
}
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const ball = (a, r, color, extra = {}) => ({ kind: 0, a, r, color, ...extra });
const rod = (a, b, r, color, extra = {}) => ({ kind: 1, a, b, r, color, ...extra });

function stage(hue, rnd, { warm = 0.12, glowAt = [0.62, 0.38] } = {}) {
  const h = hue + (rnd() - 0.5) * 18;
  return {
    background: {
      top: hsl(h + 8, 0.36, 0.17),
      bottom: hsl(h + 26, 0.42, 0.06),
      glow: hsl(h - 14, 0.4, 0.26),
      at: [glowAt[0] + (rnd() - 0.5) * 0.16, glowAt[1] + (rnd() - 0.5) * 0.12],
    },
    sun: [1.42 + warm, 1.36, 1.3 - warm],
    light: [-0.55 - rnd() * 0.25, 0.95, 0.62],
    fog: { from: 13, density: 0.035 },
    hue: h,
  };
}

/** Repère centré et ramené à une taille donnée, puis orienté. */
function pose(points, size, turn) {
  const c = [0, 1, 2].map((i) => points.reduce((n, p) => n + p[i], 0) / points.length);
  const span = Math.max(...points.map((p) => Math.hypot(...sub(p, c)))) || 1;
  const [a, b, g] = turn;
  const rot = ([x, y, z]) => {
    let t = [x * Math.cos(g) - y * Math.sin(g), x * Math.sin(g) + y * Math.cos(g), z];
    t = [t[0] * Math.cos(a) + t[2] * Math.sin(a), t[1], -t[0] * Math.sin(a) + t[2] * Math.cos(a)];
    return [t[0], t[1] * Math.cos(b) - t[2] * Math.sin(b), t[1] * Math.sin(b) + t[2] * Math.cos(b)];
  };
  return points.map((p) => rot(sub(p, c).map((v) => (v * size) / span)));
}

/** Couleurs usuelles des éléments, assourdies pour l'impression. */
const ELEMENT = {
  C: [215, 0.1, 0.36],
  N: [218, 0.72, 0.52],
  O: [4, 0.72, 0.5],
  S: [46, 0.8, 0.5],
  P: [28, 0.8, 0.5],
  F: [160, 0.5, 0.5],
  Cl: [140, 0.5, 0.42],
  Br: [14, 0.6, 0.34],
  I: [275, 0.4, 0.4],
  H: [210, 0.08, 0.78],
  B: [20, 0.4, 0.6],
  Si: [40, 0.15, 0.55],
  Na: [260, 0.4, 0.5],
};
const RADIUS = { H: 0.2, C: 0.34, N: 0.34, O: 0.34, F: 0.3, S: 0.42, P: 0.42, Cl: 0.4, Br: 0.44, I: 0.5 };

function structure({ atoms, bonds }, rnd, hue) {
  const s = stage(hue, rnd);
  const flat = atoms.every((a) => !a[3]);
  const raw = atoms.map((a) => [a[1], a[2], a[3] ?? 0]);
  const wide = (k) => Math.max(...raw.map((p) => p[k])) - Math.min(...raw.map((p) => p[k]));
  const upright = wide(1) > wide(0) ? Math.PI / 2 : 0;
  const size = 3.55;
  const pts = pose(raw, size, flat ? [0.35 + rnd() * 0.25, -0.62 - rnd() * 0.2, upright + (rnd() - 0.5) * 0.3] : [rnd() * 6.28, (rnd() - 0.5) * 0.9, upright]);
  const span =
    Math.max(
      ...raw.map((p) =>
        Math.hypot(
          ...sub(
            p,
            [0, 1, 2].map((i) => raw.reduce((n, q) => n + q[i], 0) / raw.length),
          ),
        ),
      ),
    ) || 1;
  const k = size / span;
  const tint = (el) => (ELEMENT[el] ? hsl(...ELEMENT[el]) : hsl(300, 0.2, 0.5));
  const shapes = atoms.map(([el], i) => ball(pts[i], (RADIUS[el] ?? 0.38) * k * 1.12, tint(el), { gloss: 0.55 }));
  const eye = [0, 0, 11];
  for (const [i, j, order] of bonds) {
    const [a, b] = [pts[i], pts[j]];
    const side = norm(cross(sub(b, a), sub(eye, a)));
    const lines = order === 2 ? [-0.13, 0.13] : order === 3 ? [-0.18, 0, 0.18] : [0];
    const middle = add(a, sub(b, a), 0.5);
    const r = (order > 1 ? 0.075 : 0.115) * k;
    // Chaque moitié prend la couleur de son atome, comme dans les modèles moléculaires.
    for (const o of lines) {
      const d = side.map((v) => v * o * k);
      shapes.push(rod(add(a, d), add(middle, d), r, tint(atoms[i][0]), { gloss: 0.4 }), rod(add(middle, d), add(b, d), r, tint(atoms[j][0]), { gloss: 0.4 }));
    }
  }
  return { ...s, shapes: shapes, camera: { eye, at: [0, 0, 0], fov: 37, focus: 10.2, aperture: 34 } };
}

function dust(rnd, count, color, { near = 5, far = -7, size = [0.03, 0.13] } = {}) {
  return Array.from({ length: count }, () =>
    ball([(rnd() - 0.5) * 17, (rnd() - 0.5) * 9.5, far + rnd() * (near - far)], size[0] + rnd() * (size[1] - size[0]), color(rnd), { gloss: 0.5 }),
  );
}

/** Anticorps : douze domaines globulaires disposés comme dans une IgG, chaînes lourdes et légères distinguées. */
function antibody(rnd, hue) {
  const s = stage(hue, rnd, { glowAt: [0.5, 0.42] });
  const heavy = hsl(s.hue + 6, 0.44, 0.54);
  const light = hsl(s.hue + 172, 0.28, 0.58);
  const shapes = [];
  const domain = (c, axis, r, color) => {
    const side = norm(cross(axis, [0.3, 0.2, 1]));
    const third = cross(axis, side);
    for (let i = 0; i < 26; i++) {
      const y = 1 - (2 * (i + 0.5)) / 26;
      const q = Math.sqrt(1 - y * y);
      const a = i * 2.399963 + rnd() * 0.35;
      const d = [0, 1, 2].map((j) => axis[j] * y * 1.28 + side[j] * Math.cos(a) * q + third[j] * Math.sin(a) * q * 0.86);
      shapes.push(
        ball(
          add(c, d, r * 0.62),
          r * (0.42 + rnd() * 0.14),
          color.map((v) => v * (0.88 + rnd() * 0.24)),
          { gloss: 0.25 },
        ),
      );
    }
    shapes.push(ball(c, r * 0.72, color, { gloss: 0.2 }));
  };
  const build = (o, scale, turn) => {
    const from = shapes.length;
    const at = (p) => p;
    for (const m of [-1, 1]) {
      const arm = norm([m * 0.86, 0.62, m * 0.12]);
      const off = norm(cross(arm, [0, 0, 1]));
      for (const [k, dist] of [1.05, 2.12].entries()) {
        const base = add([m * 0.32, 0.25, 0], arm, dist);
        domain(
          at(add(base, off, -0.4 * m)),
          arm,
          0.52,
          heavy.map((v) => v * (k ? 1.12 : 1)),
        );
        domain(
          at(add(base, off, 0.42 * m)),
          arm,
          0.5,
          light.map((v) => v * (k ? 1.12 : 1)),
        );
      }
      const down = norm([m * -0.1, -1, 0]);
      domain(at([m * 0.62, -0.95, m * 0.14]), down, 0.53, heavy);
      domain(
        at([m * 0.52, -2.02, m * -0.12]),
        down,
        0.55,
        heavy.map((v) => v * 0.94),
      );
      shapes.push(rod([m * 0.16, 0.42, 0], [m * 0.42, -0.42, m * 0.1], 0.13, heavy), rod([m * 0.16, 0.42, 0], add([m * 0.32, 0.25, 0], arm, 0.7), 0.13, heavy));
    }
    const [a, b, g] = turn;
    for (const x of shapes.slice(from))
      for (const key of ["a", "b"])
        if (x[key])
          x[key] = add(
            o,
            spin(x[key], a, b, g).map((v) => v * scale),
          );
    for (const x of shapes.slice(from)) x.r *= scale;
  };
  build([-1.5 + rnd() * 0.5, -0.1, 0.4], 1.12, [(rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.35, (rnd() - 0.5) * 0.5]);
  build([4.3, 1.5 - rnd() * 0.8, -4.4], 0.86, [rnd() * 2, 0.3, 0.5 + rnd() * 0.7]);
  build([-6, -2.4 + rnd(), -7.5], 0.9, [rnd() * 2, -0.3, -0.8 + rnd() * 0.6]);
  shapes.push(...dust(rnd, 26, (q) => hsl(s.hue + 172 + q() * 30, 0.4, 0.55)));
  return { ...s, shapes, camera: { eye: [0, 0.3, 11.5], at: [0, 0, 0], fov: 38, focus: 11, aperture: 40 } };
}
const spin = ([x, y, z], a, b, g) => {
  let t = [x * Math.cos(g) - y * Math.sin(g), x * Math.sin(g) + y * Math.cos(g), z];
  t = [t[0] * Math.cos(a) + t[2] * Math.sin(a), t[1], -t[0] * Math.sin(a) + t[2] * Math.cos(a)];
  return [t[0], t[1] * Math.cos(b) - t[2] * Math.sin(b), t[1] * Math.sin(b) + t[2] * Math.cos(b)];
};

/** Peptide : hélice alpha droite, 3,6 résidus par tour. Aucun acide aminé n'est nommé. */
function peptide(rnd, hue) {
  const s = stage(hue, rnd);
  const shapes = [];
  const strand = (o, turn, count, scale, tones) => {
    let prev = null;
    for (let i = 0; i < count * 6; i++) {
      const res = i / 6;
      const a = (res / 3.6) * 2 * Math.PI;
      const p = add(
        o,
        spin([(res - count / 2) * 0.42, Math.cos(a) * 0.86, Math.sin(a) * 0.86], ...turn).map((v) => v * scale),
      );
      const k = res / count;
      const color = tones[0].map((v, j) => v * (1 - k) + tones[1][j] * k);
      if (prev) shapes.push(rod(prev, p, 0.17 * scale, color, { gloss: 0.6 }));
      if (i % 6 === 0) {
        const out = add(
          o,
          spin([(res - count / 2) * 0.42, Math.cos(a) * (1.4 + rnd() * 0.35), Math.sin(a) * (1.4 + rnd() * 0.35)], ...turn).map((v) => v * scale),
        );
        const c = hsl(s.hue + 150 + rnd() * 60, 0.36, 0.6);
        shapes.push(rod(p, out, 0.085 * scale, c), ball(out, (0.2 + rnd() * 0.13) * scale, c, { gloss: 0.55 }));
      }
      prev = p;
    }
  };
  const tones = [hsl(s.hue - 8, 0.48, 0.54), hsl(s.hue + 42, 0.44, 0.62)];
  strand([-0.2, 0, 0.6], [(rnd() - 0.5) * 0.9, 0.2, 0.32 + (rnd() - 0.5) * 0.3], 19, 1.02, tones);
  strand([3.8, 2.5, -5.5], [0.7, 0.4, -0.7], 13, 0.95, tones);
  strand([-6, -2.8, -6.5], [-0.6, 0.2, 0.9], 12, 0.9, tones);
  shapes.push(...dust(rnd, 30, (q) => hsl(s.hue + 150 + q() * 60, 0.4, 0.55)));
  return { ...s, shapes, camera: { eye: [0, 0.4, 11], at: [0, 0, 0], fov: 38, focus: 10.4, aperture: 42 } };
}

/** Double hélice droite : dix paires et demie par tour, petit et grand sillon. */
function helix(rnd, hue) {
  const s = stage(hue, rnd);
  const shapes = [];
  const duplex = (o, turn, pairs, scale) => {
    const [one, two] = [hsl(s.hue, 0.46, 0.56), hsl(s.hue + 190, 0.3, 0.58)];
    const at = (i, phase) => {
      const a = (i / 10.5) * 2 * Math.PI + phase;
      return add(
        o,
        spin([(i - pairs / 2) * 0.34, Math.cos(a), Math.sin(a)], ...turn).map((v) => v * scale),
      );
    };
    for (let i = 0; i < pairs; i++) {
      const [p, q] = [at(i, 0), at(i, 2.35)];
      const tone = hsl(s.hue + (i % 2 ? 30 : 215), 0.3, 0.66);
      shapes.push(
        rod(add(p, sub(q, p), 0.1), add(p, sub(q, p), 0.485), 0.1 * scale, tone),
        rod(
          add(p, sub(q, p), 0.515),
          add(p, sub(q, p), 0.9),
          0.1 * scale,
          tone.map((v) => v * 0.72),
        ),
      );
      shapes.push(ball(p, 0.225 * scale, one, { gloss: 0.55 }), ball(q, 0.225 * scale, two, { gloss: 0.55 }));
      if (i) shapes.push(rod(at(i - 1, 0), p, 0.12 * scale, one), rod(at(i - 1, 2.35), q, 0.12 * scale, two));
    }
  };
  duplex([-0.2, 0, 0.4], [(rnd() - 0.5) * 0.7, rnd() * 3, 0.42 + (rnd() - 0.5) * 0.25], 30, 1.25);
  duplex([4.2, -3, -7], [0.5, rnd() * 3, 1.1], 24, 1);
  shapes.push(...dust(rnd, 28, (q) => hsl(s.hue + 190 + q() * 40, 0.4, 0.55)));
  return { ...s, shapes, camera: { eye: [0, 0.2, 11], at: [0, 0, 0], fov: 38, focus: 10.6, aperture: 42 } };
}

/** Gélules et microgranules posés sur un plan, lumière de studio. */
function capsule(rnd, hue) {
  const s = stage(hue, rnd, { glowAt: [0.55, 0.3] });
  const shapes = [];
  const placed = [];
  const pairs = [
    [hsl(s.hue + 4, 0.55, 0.48), hsl(40, 0.3, 0.86)],
    [hsl(s.hue + 185, 0.45, 0.5), hsl(40, 0.25, 0.88)],
    [hsl(s.hue + 30, 0.5, 0.56), hsl(s.hue + 10, 0.35, 0.3)],
  ];
  for (let tries = 0; placed.length < 11 && tries < 900; tries++) {
    const p = [(rnd() - 0.5) * 11.5, 0.62, 2.6 - rnd() * 8.5];
    if (placed.some((q) => Math.hypot(p[0] - q[0], p[2] - q[2]) < 2.35)) continue;
    placed.push(p);
    const a = rnd() * Math.PI;
    const d = [Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72];
    const [c1, c2] = pairs[Math.floor(rnd() * pairs.length)];
    shapes.push(rod(add(p, d, -1), add(p, d, 0.12), 0.6, c1, { gloss: 1 }), rod(add(p, d, 0.05), add(p, d, 1), 0.565, c2, { gloss: 1 }));
  }
  for (let i = 0; i < 70; i++) {
    const p = [(rnd() - 0.5) * 13, 0.16, 4 - rnd() * 10];
    if (!placed.some((q) => Math.hypot(p[0] - q[0], p[2] - q[2]) < 1.5))
      shapes.push(
        ball([p[0], 0.13 + rnd() * 0.05, p[2]], 0.14 + rnd() * 0.05, rnd() < 0.5 ? hsl(s.hue + 185, 0.45, 0.55) : hsl(40, 0.3, 0.85), { gloss: 0.7 }),
      );
  }
  // Le plan : une sphère immense, pour recevoir les ombres.
  shapes.push(
    ball(
      [0, -4000, 0],
      4000,
      s.background.glow.map((v) => v * 0.62),
      { gloss: 0.12 },
    ),
  );
  return { ...s, fog: { from: 9.5, density: 0.12 }, shapes, camera: { eye: [0, 5.6, 9.2], at: [0, 0.25, -0.6], fov: 40, focus: 9.6, aperture: 36 } };
}

/** Bactéries en bâtonnets parmi des cellules. */
function cells(rnd, hue) {
  const s = stage(hue, rnd);
  const shapes = [];
  const big = [];
  for (let tries = 0; big.length < 5 && tries < 200; tries++) {
    const r = 1.15 + rnd() * 0.75;
    const p = [(rnd() - 0.5) * 12, (rnd() - 0.5) * 6, -1 - rnd() * 6];
    if (big.some((q) => Math.hypot(...sub(p, q.p)) < q.r + r + 0.4)) continue;
    big.push({ p, r });
    const c = hsl(s.hue + (rnd() - 0.5) * 30, 0.32, 0.5);
    shapes.push(ball(p, r, c, { gloss: 0.3 }));
    // Récepteurs de surface : répartition régulière, sans signification chiffrée.
    for (let i = 0; i < 70; i++) {
      const y = 1 - (2 * (i + 0.5)) / 70;
      const q = Math.sqrt(1 - y * y);
      const d = [Math.cos(i * 2.4) * q, y, Math.sin(i * 2.4) * q];
      if (d[2] > -0.35) shapes.push(ball(add(p, d, r * 1.03), r * 0.085, hsl(s.hue + 150, 0.32, 0.6), { gloss: 0.4 }));
    }
  }
  for (let i = 0; i < 13; i++) {
    const p = [(rnd() - 0.5) * 11, (rnd() - 0.5) * 6, 2.6 - rnd() * 7];
    if (big.some((q) => Math.hypot(...sub(p, q.p)) < q.r + 0.9)) continue;
    const d = norm([rnd() - 0.5, rnd() - 0.5, (rnd() - 0.5) * 0.6]);
    shapes.push(rod(add(p, d, -0.55), add(p, d, 0.55), 0.3, hsl(28 + rnd() * 16, 0.62, 0.55), { gloss: 0.6 }));
  }
  shapes.push(...dust(rnd, 40, () => hsl(s.hue + 175, 0.5, 0.62), { size: [0.05, 0.12] }));
  return { ...s, shapes, camera: { eye: [0, 0, 11], at: [0, 0, 0], fov: 38, focus: 10.6, aperture: 42 } };
}

/** Essai clinique : une assemblée répartie en deux groupes de même taille. Aucune courbe, aucun effectif réel. */
function trial(rnd, hue) {
  const s = stage(hue, rnd, { glowAt: [0.5, 0.25] });
  const shapes = [];
  const tones = [hsl(s.hue + 2, 0.5, 0.56), hsl(s.hue + 180, 0.3, 0.6)];
  const person = (x, z, color) => {
    const h = 0.9 + rnd() * 0.22;
    shapes.push(
      rod([x, 0.3, z], [x, 0.78 * h, z], 0.3, color, { gloss: 0.3 }),
      ball(
        [x, 1.44 * h, z],
        0.25,
        color.map((v) => v * 1.1),
        { gloss: 0.4 },
      ),
    );
  };
  for (const [g, m] of [-1, 1].entries())
    for (let row = 0; row < 7; row++)
      for (let col = 0; col < 6; col++)
        person(
          m * (1.05 + col * 1.02 + (row % 2) * 0.34) + (rnd() - 0.5) * 0.22,
          3 - row * 1.3 + (rnd() - 0.5) * 0.3,
          tones[g].map((v) => v * (0.85 + rnd() * 0.3)),
        );
  shapes.push(
    ball(
      [0, -4000, 0],
      4000,
      s.background.glow.map((v) => v * 0.62),
      { gloss: 0.12 },
    ),
  );
  return {
    ...s,
    fog: { from: 9.5, density: 0.11 },
    shapes,
    camera: { eye: [(rnd() - 0.5) * 3.4, 4.5, 9.8], at: [0, 0.45, -0.6], fov: 40, focus: 9.2, aperture: 40 },
  };
}

const CONCEPTS = { peptide, antibody, helix, capsule, molecule: capsule, cells, trial };

/**
 * @param {{seed: string, theme: string, hue: number, structure?: {atoms: any[], bonds: any[]}|null}} input
 * @returns {{scene: object, nature: "structure"|"conceptual"}}
 */
export function compose({ seed, theme, hue, structure: real = null }) {
  const rnd = random(`${theme}:${seed}`);
  const usable = real?.atoms?.length >= 6 && real.atoms.length <= 170 && real.bonds?.length;
  const scene = usable ? structure(real, rnd, hue) : (CONCEPTS[theme] ?? capsule)(rnd, hue);
  scene.seed = Math.floor(rnd() * 2 ** 31);
  return { scene, nature: usable ? "structure" : "conceptual" };
}
