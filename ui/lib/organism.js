/**
 * Diatomées procédurales : la forme d'une civilisation. Chaque valve est calculée à partir de sa symétrie, puis
 * peinte une seule fois hors écran. La couleur vient de l'angle et du rayon, comme les interférences sur la silice.
 */
const TAU = Math.PI * 2;

function random(seed) {
  let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Contour de la valve : rayon relatif (0 à 1) selon l'angle. */
const OUTLINES = {
  radial: () => 1,
  lattice: (a, n) => {
    const s = TAU / n;
    const m = (((a % s) + s) % s) - s / 2;
    return Math.min(1, 0.885 / Math.pow(Math.cos(m), 0.86));
  },
  petal: (a, n) => 0.66 + 0.34 * Math.pow(Math.abs(Math.cos((a * n) / 2)), 0.75),
  ring: () => 1,
  spiral: (a, n) => {
    const t = ((((a * n) / TAU) % 1) + 1) % 1;
    return 0.84 + 0.16 * Math.pow(t, 1.6);
  },
  fan: (a, n) => 0.78 + 0.22 * Math.pow(Math.abs(Math.sin((a * n) / 2)), 0.5),
  web: () => 0.8,
  crown: (a, n) => 0.9 + 0.1 * Math.pow(Math.max(0, Math.cos(a * n)), 3),
};

/** Teinte d'interférence autour de la couleur propre à la civilisation. */
const film = (hue, r, a, light, alpha = 1, spread = 70) =>
  `oklch(${light} ${0.13 + 0.05 * r} ${hue + spread * Math.sin(r * 5.2 + Math.sin(a * 2) * 0.55) * 0.9} / ${alpha})`;

function areola(g, x, y, r, color, core) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  if (core) {
    g.fillStyle = core;
    g.beginPath();
    g.arc(x - r * 0.25, y - r * 0.28, r * 0.42, 0, TAU);
    g.fill();
  }
}

function trace(g, R, outline, n, scale = 1) {
  g.beginPath();
  for (let i = 0; i <= 360; i++) {
    const a = (i / 360) * TAU;
    const r = R * scale * outline(a, n);
    g[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
}

function hexMesh(g, R, step, inside, paint) {
  const h = (step * Math.sqrt(3)) / 2;
  for (let row = -Math.ceil(R / h); row <= R / h; row++)
    for (let col = -Math.ceil(R / step) - 1; col <= R / step + 1; col++) {
      const x = (col + (row & 1 ? 0.5 : 0)) * step;
      const y = row * h;
      const r = Math.hypot(x, y);
      const a = Math.atan2(y, x);
      if (inside(a, r / R)) paint(x, y, r / R, a);
    }
}

const VALVES = {
  /** Actinoptychus : secteurs alternés, bombés et creux. */
  radial(g, R, n, hue) {
    const sector = (a) => Math.floor(((((a / TAU) % 1) + 1) % 1) * n) % 2;
    hexMesh(
      g,
      R,
      R * 0.047,
      (a, r) => r < 0.95 && r > 0.17,
      (x, y, r, a) => {
        const s = sector(a);
        const edge = Math.abs(Math.sin((a * n) / 2));
        areola(
          g,
          x,
          y,
          R * (s ? 0.0195 : 0.0145),
          film(hue + (s ? 0 : 150), r, a, s ? 0.62 + 0.24 * edge : 0.46 + 0.14 * edge, s ? 0.95 : 0.8),
          s ? film(hue + 20, r, a, 0.95, 0.9, 20) : null,
        );
      },
    );
    for (let i = 0; i < n * 9; i++) {
      const a = (i / (n * 9)) * TAU;
      g.strokeStyle = film(hue, 1, a, 0.8, 0.55);
      g.lineWidth = R * 0.006;
      g.beginPath();
      g.moveTo(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95);
      g.lineTo(Math.cos(a) * R * 0.995, Math.sin(a) * R * 0.995);
      g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996;
      const r = Math.sqrt(i / 40) * R * 0.14;
      areola(g, Math.cos(a) * r, Math.sin(a) * r, R * 0.009, film(hue + 40, 0.2, a, 0.9));
    }
  },
  /** Triceratium : maille hexagonale jusqu'au bord, cornes aux sommets. */
  lattice(g, R, n, hue) {
    hexMesh(
      g,
      R,
      R * 0.083,
      (a, r) => r < OUTLINES.lattice(a, n) - 0.05,
      (x, y, r, a) => {
        const s = R * 0.041;
        g.fillStyle = film(hue, r, a, 0.34 + 0.28 * r, 0.75);
        g.beginPath();
        for (let k = 0; k < 6; k++) {
          const t = (k / 6) * TAU + Math.PI / 6;
          g[k ? "lineTo" : "moveTo"](x + Math.cos(t) * s, y + Math.sin(t) * s);
        }
        g.closePath();
        g.fill();
        g.strokeStyle = film(hue + 25, r, a, 0.86, 0.85, 40);
        g.lineWidth = R * 0.0075;
        g.stroke();
      },
    );
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const r = R * 0.87;
      areola(g, Math.cos(a) * r, Math.sin(a) * r, R * 0.055, film(hue + 60, 1, a, 0.6), film(hue, 1, a, 0.97));
    }
  },
  /** Étoile à lobes : stries concentriques qui suivent le contour. */
  petal(g, R, n, hue) {
    for (let k = 2; k < 22; k++) {
      const s = k / 22;
      const count = Math.round(24 + 150 * s);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU;
        const r = R * s * OUTLINES.petal(a, n);
        const lobe = Math.abs(Math.cos((a * n) / 2));
        areola(
          g,
          Math.cos(a) * r,
          Math.sin(a) * r,
          R * (0.006 + 0.011 * lobe),
          film(hue, s, a, 0.45 + 0.42 * lobe * s, 0.95),
          k % 3 === 0 ? film(hue + 30, s, a, 0.96, 0.7) : null,
        );
      }
    }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      g.strokeStyle = film(hue + 40, 0.6, a, 0.92, 0.8);
      g.lineWidth = R * 0.012;
      g.beginPath();
      g.moveTo(Math.cos(a) * R * 0.1, Math.sin(a) * R * 0.1);
      g.lineTo(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86);
      g.stroke();
    }
  },
  /** Arachnoidiscus : toile de côtes et d'anneaux. */
  ring(g, R, n, hue) {
    const ribs = n * 4;
    for (let k = 3; k < 17; k++) {
      const r = R * (k / 17);
      const per = Math.max(1, Math.round((k / 17) * 5));
      for (let i = 0; i < ribs * per; i++) {
        const a = ((i + 0.5) / (ribs * per)) * TAU;
        areola(g, Math.cos(a) * r, Math.sin(a) * r, R * 0.0165, film(hue, k / 17, a, 0.5 + 0.28 * (k % 2), 0.9), film(hue + 30, k / 17, a, 0.95, 0.55));
      }
    }
    for (let i = 0; i < ribs; i++) {
      const a = (i / ribs) * TAU;
      const main = i % 4 === 0;
      g.strokeStyle = film(hue + 15, 0.7, a, main ? 0.95 : 0.72, main ? 0.95 : 0.55);
      g.lineWidth = R * (main ? 0.014 : 0.006);
      g.beginPath();
      g.moveTo(Math.cos(a) * R * (main ? 0.12 : 0.34), Math.sin(a) * R * (main ? 0.12 : 0.34));
      g.lineTo(Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97);
      g.stroke();
    }
    g.lineWidth = R * 0.02;
    g.strokeStyle = film(hue, 1, 0, 0.82, 0.9);
    g.beginPath();
    g.arc(0, 0, R * 0.975, 0, TAU);
    g.stroke();
  },
  /** Spirale de Fermat : chaque aréole est la suite de la précédente. */
  spiral(g, R, n, hue) {
    const total = 900;
    for (let i = 8; i < total; i++) {
      const a = i * 2.399963;
      const s = Math.sqrt(i / total);
      const arm = (Math.sin(a * n - s * 9) + 1) / 2;
      areola(
        g,
        Math.cos(a) * R * 0.95 * s,
        Math.sin(a) * R * 0.95 * s,
        R * (0.006 + 0.013 * s * (0.5 + arm * 0.5)),
        film(hue, s, a, 0.5 + 0.4 * arm, 0.95),
        s > 0.3 && arm > 0.5 ? film(hue + 20, s, a, 0.97, 0.75) : null,
      );
    }
  },
  /** Éventails de Licmophora : lames striées. */
  fan(g, R, n, hue) {
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU;
      const long = i % 2 === 0;
      const L = R * (long ? 0.98 : 0.7);
      const w = (TAU / (n * 2)) * 0.43;
      g.save();
      g.rotate(a);
      g.beginPath();
      g.moveTo(R * 0.1, 0);
      g.quadraticCurveTo(L * 0.6, -Math.tan(w) * L * 0.95, L, 0);
      g.quadraticCurveTo(L * 0.6, Math.tan(w) * L * 0.95, R * 0.1, 0);
      g.closePath();
      g.fillStyle = film(hue + (long ? 0 : 70), 0.5, a, 0.36, 0.85);
      g.fill();
      g.strokeStyle = film(hue + 20, 0.8, a, 0.9, 0.9);
      g.lineWidth = R * 0.007;
      g.stroke();
      g.clip();
      for (let k = 0; k < 34; k++) {
        const x = R * 0.14 + (k / 34) * (L - R * 0.16);
        g.strokeStyle = film(hue + (long ? 0 : 60), k / 34, a, 0.7 + 0.2 * (k % 2), 0.65);
        g.lineWidth = R * 0.008;
        g.beginPath();
        g.moveTo(x, -R);
        g.lineTo(x, R);
        g.stroke();
      }
      g.restore();
    }
    areola(g, 0, 0, R * 0.1, film(hue, 0.4, 0, 0.55), film(hue + 30, 0.4, 0, 0.97));
  },
  /** Radiolaire : sphère ajourée et épines. */
  web(g, R, n, hue) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      g.fillStyle = film(hue + 20, 0.9, a, 0.88, 0.9);
      g.beginPath();
      g.moveTo(Math.cos(a - 0.045) * R * 0.72, Math.sin(a - 0.045) * R * 0.72);
      g.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      g.lineTo(Math.cos(a + 0.045) * R * 0.72, Math.sin(a + 0.045) * R * 0.72);
      g.fill();
    }
    for (const [turn, front] of [
      [0.5, false],
      [0, true],
    ])
      for (let i = 0; i < 230; i++) {
        const z = 1 - (2 * (i + 0.5)) / 230;
        const a = i * 2.399963 + turn;
        const s = Math.sqrt(1 - z * z);
        const x = Math.cos(a) * s;
        const y = Math.sin(a) * s;
        if (z > 0 !== front) continue;
        const d = Math.abs(z);
        g.strokeStyle = film(hue + (front ? 0 : 90), s, a, front ? 0.55 + 0.4 * d : 0.4, front ? 0.95 : 0.4);
        g.lineWidth = R * (front ? 0.011 : 0.006);
        g.beginPath();
        g.ellipse(x * R * 0.74, y * R * 0.74, R * 0.052, R * (0.012 + 0.042 * d), a, 0, TAU);
        g.stroke();
      }
  },
  /** Aulacodiscus : disque à processus marginaux. */
  crown(g, R, n, hue) {
    for (let k = 1; k < 24; k++) {
      const s = k / 25;
      const c = Math.round(6 + 128 * s);
      for (let i = 0; i < c; i++) {
        const a = (i / c) * TAU;
        const ray = Math.pow(Math.abs(Math.cos((a * n) / 2)), 6);
        areola(
          g,
          Math.cos(a) * R * s * 0.9,
          Math.sin(a) * R * s * 0.9,
          R * (0.0085 + 0.007 * ray),
          film(hue, s, a, 0.42 + 0.46 * ray, 0.95),
          ray > 0.6 ? film(hue + 25, s, a, 0.97, 0.8) : null,
        );
      }
    }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const x = Math.cos(a) * R * 0.86;
      const y = Math.sin(a) * R * 0.86;
      areola(g, x, y, R * 0.078, film(hue + 30, 1, a, 0.4, 0.95));
      g.strokeStyle = film(hue, 1, a, 0.93);
      g.lineWidth = R * 0.012;
      g.beginPath();
      g.arc(x, y, R * 0.078, 0, TAU);
      g.stroke();
      areola(g, x, y, R * 0.03, film(hue + 10, 1, a, 0.97));
    }
  },
};

/**
 * Peint une valve dans une toile hors écran.
 * @param {{form: string, symmetry: number, hue: number}} identity
 * @param {number} size  côté en pixels
 */
export function paintOrganism({ form, symmetry, hue }, size) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.round(size);
  const g = canvas.getContext("2d");
  const R = size * 0.4;
  const outline = OUTLINES[form] ?? OUTLINES.radial;
  g.translate(size / 2, size / 2);
  // Lumière diffusée autour de la silice, propre à l'éclairage en champ noir.
  const halo = g.createRadialGradient(0, 0, R * 0.5, 0, 0, size / 2);
  halo.addColorStop(0, `oklch(0.6 0.14 ${hue} / .26)`);
  halo.addColorStop(0.5, `oklch(0.5 0.12 ${hue + 30} / .12)`);
  halo.addColorStop(1, "transparent");
  g.fillStyle = halo;
  g.fillRect(-size / 2, -size / 2, size, size);
  trace(g, R, outline, symmetry);
  const glass = g.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.05, 0, 0, R);
  glass.addColorStop(0, `oklch(0.42 0.09 ${hue + 40} / .85)`);
  glass.addColorStop(0.65, `oklch(0.24 0.07 ${hue} / .85)`);
  glass.addColorStop(1, `oklch(0.36 0.1 ${hue - 20} / .9)`);
  if (form !== "web" && form !== "fan") {
    g.fillStyle = glass;
    g.fill();
  }
  (VALVES[form] ?? VALVES.radial)(g, R, symmetry, hue);
  if (form !== "web" && form !== "fan") {
    trace(g, R, outline, symmetry);
    g.lineWidth = R * 0.016;
    g.strokeStyle = `oklch(0.93 0.07 ${hue + 15} / .95)`;
    g.stroke();
    // Arête éclairée, en haut à gauche.
    const rim = g.createLinearGradient(-R, -R, R, R);
    rim.addColorStop(0, "rgb(255 255 255 / .75)");
    rim.addColorStop(0.45, "rgb(255 255 255 / 0)");
    g.strokeStyle = rim;
    g.lineWidth = R * 0.03;
    g.stroke();
  }
  return canvas;
}

/** Particules de l'eau de la lame, dessinées une fois. */
export function paintDust(width, height, seed = "lame", density = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  const rnd = random(seed);
  for (let i = 0; i < ((width * height) / 9000) * density; i++) {
    const r = 0.4 + rnd() ** 4 * 2.6;
    g.fillStyle = `oklch(0.9 0.05 ${rnd() * 360} / ${0.05 + rnd() * 0.28})`;
    g.beginPath();
    g.arc(rnd() * width, rnd() * height, r, 0, TAU);
    g.fill();
  }
  return canvas;
}
