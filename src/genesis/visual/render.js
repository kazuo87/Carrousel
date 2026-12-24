/**
 * Lancer de rayons sur processeur, sans carte graphique ni bibliothèque : sphères et bâtonnets, lumière douce,
 * occlusion ambiante analytique (sans grain), profondeur de champ. Même graine, même image.
 */

const { sqrt, max, min, abs, exp, PI } = Math;

/**
 * @typedef {{kind: 0|1, a: number[], b?: number[], r: number, color: number[], gloss?: number, glow?: number}} Shape
 *   kind 0 : sphère de centre a. kind 1 : bâtonnet arrondi de a à b.
 * @param {{shapes: Shape[], camera: {eye: number[], at: number[], fov: number, focus?: number, aperture?: number}, background: {top: number[], bottom: number[], glow: number[], at: number[]}, light: number[], floor?: number|null}} scene
 * @param {{width: number, height: number, samples?: number, signal?: AbortSignal}} options
 */
export async function render(scene, { width, height, samples = 2, signal } = {}) {
  const { shapes, camera } = scene;
  const n = shapes.length;
  // Données à plat : la boucle intérieure ne crée aucun objet.
  const S = new Float64Array(n * 8);
  const C = new Float64Array(n * 5);
  shapes.forEach((s, i) => {
    const b = s.kind ? s.b : s.a;
    S.set([s.a[0], s.a[1], s.a[2], b[0] - s.a[0], b[1] - s.a[1], b[2] - s.a[2], s.r, s.kind], i * 8);
    C.set([...s.color, s.gloss ?? 0.35, s.glow ?? 0], i * 5);
  });
  const forward = norm(sub(camera.at, camera.eye));
  const right = norm(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const zoom = 1 / Math.tan((camera.fov * PI) / 360);
  const aspect = width / height;
  const L = norm(scene.light);
  const rim = norm([-L[0] * 0.8, 0.35, -abs(L[2]) - 0.4]);
  const bounds = tiles(shapes, camera, { forward, right, up, zoom, aspect }, width, height);
  const color = new Float32Array(width * height * 3);
  const depth = new Float32Array(width * height);
  const offsets =
    samples === 1
      ? [[0.5, 0.5]]
      : samples === 2
        ? [
            [0.25, 0.25],
            [0.75, 0.75],
            [0.75, 0.25],
            [0.25, 0.75],
          ]
        : grid(samples);
  const eye = camera.eye;
  let slice = performance.now();

  for (let py = 0; py < height; py++) {
    if (performance.now() - slice > 25) {
      // Le moteur reste disponible pour les autres missions pendant le rendu.
      await new Promise((r) => setImmediate(r));
      signal?.throwIfAborted();
      slice = performance.now();
    }
    for (let px = 0; px < width; px++) {
      const list = bounds.at(px, py);
      let R = 0,
        G = 0,
        B = 0,
        Z = 1e4;
      const p = py * width + px;
      const shots = list.length ? offsets : [[0.5, 0.5]];
      for (const [ox, oy] of shots) {
        const u = ((2 * (px + ox)) / width - 1) * aspect;
        const v = 1 - (2 * (py + oy)) / height;
        let dx = forward[0] * zoom + right[0] * u + up[0] * v;
        let dy = forward[1] * zoom + right[1] * u + up[1] * v;
        let dz = forward[2] * zoom + right[2] * u + up[2] * v;
        const il = 1 / sqrt(dx * dx + dy * dy + dz * dz);
        dx *= il;
        dy *= il;
        dz *= il;
        let t = 1e9;
        let hit = -1;
        for (let k = 0; k < list.length; k++) {
          const d = intersect(S, list[k] * 8, eye[0], eye[1], eye[2], dx, dy, dz);
          if (d < t) {
            t = d;
            hit = list[k];
          }
        }
        const bg = backdrop(scene.background, (px + ox) / width, (py + oy) / height);
        if (hit < 0) {
          R += bg[0];
          G += bg[1];
          B += bg[2];
          continue;
        }
        const x = eye[0] + dx * t,
          y = eye[1] + dy * t,
          z = eye[2] + dz * t;
        const o = hit * 8;
        // Point de l'axe le plus proche : donne la normale des sphères comme des bâtonnets.
        const bx = S[o + 3],
          by = S[o + 4],
          bz = S[o + 5];
        const bb = bx * bx + by * by + bz * bz;
        const h = bb ? max(0, min(1, ((x - S[o]) * bx + (y - S[o + 1]) * by + (z - S[o + 2]) * bz) / bb)) : 0;
        const ir = 1 / S[o + 6];
        const nx = (x - S[o] - bx * h) * ir,
          ny = (y - S[o + 1] - by * h) * ir,
          nz = (z - S[o + 2] - bz * h) * ir;
        let ao = 1;
        let shade = 1;
        for (let k = 0; k < n; k++) {
          if (k === hit) continue;
          const q = k * 8;
          const ax = S[q + 3],
            ay = S[q + 4],
            az = S[q + 5];
          const aa = ax * ax + ay * ay + az * az;
          const m = aa ? max(0, min(1, ((x - S[q]) * ax + (y - S[q + 1]) * ay + (z - S[q + 2]) * az) / aa)) : 0;
          const cx = S[q] + ax * m - x,
            cy = S[q + 1] + ay * m - y,
            cz = S[q + 2] + az * m - z;
          const rr = S[q + 6];
          const d2 = cx * cx + cy * cy + cz * cz;
          const reach = rr * 7;
          if (d2 < reach * reach) {
            const d = sqrt(d2) + 1e-6;
            const facing = (nx * cx + ny * cy + nz * cz) / d;
            const e = (rr * rr) / d2;
            ao *= 1 - max(0, min(1, facing * 0.5 + 0.5)) * min(0.92, e) * 0.8;
          }
          // Ombre douce : distance de l'occulteur au rayon vers la lumière.
          const along = cx * L[0] + cy * L[1] + cz * L[2];
          if (along > 0) {
            const off = sqrt(max(0, d2 - along * along));
            const blur = rr + along * 0.22;
            if (off < blur) {
              const s = max(0, min(1, (off - rr + along * 0.22) / (along * 0.44 + 1e-6)));
              shade = min(shade, s * s * (3 - 2 * s));
            }
          }
        }
        const c = hit * 5;
        const ndl = nx * L[0] + ny * L[1] + nz * L[2];
        const diffuse = max(0, ndl * 0.85 + 0.15) * shade;
        const sky = 0.5 + 0.5 * ny;
        const ndv = -(nx * dx + ny * dy + nz * dz);
        const fres = (1 - max(0, ndv)) ** 4;
        const hx = L[0] - dx,
          hy = L[1] - dy,
          hz = L[2] - dz;
        const hn = max(0, (nx * hx + ny * hy + nz * hz) / sqrt(hx * hx + hy * hy + hz * hz));
        const gloss = C[c + 3];
        const spec = (hn ** 90 * 1.3 + hn ** 18 * 0.16) * gloss * shade;
        const back = max(0, nx * rim[0] + ny * rim[1] + nz * rim[2]) ** 2 * 0.55 * ao;
        // Lumière diffuse teintée par les couleurs du fond : l'objet appartient à sa scène.
        const g = scene.background;
        for (let ch = 0; ch < 3; ch++) {
          const base = C[c + ch];
          const ambient = (g.top[ch] * 1.9 + 0.12) * sky + (g.glow[ch] * 0.75 + 0.05) * (1 - sky);
          let val =
            base * (diffuse * scene.sun[ch] + ambient * ao * 1.25) +
            base * C[c + 4] +
            (spec + fres * 0.42 * ao * gloss * 1.5) * scene.sun[ch] * 0.75 +
            back * g.glow[ch] * 1.5;
          // Sous la surface : les bords restent colorés au lieu de tourner au gris.
          val += base * base * 0.16 * (1 - max(0, ndv)) * ao;
          const fog = 1 - exp(-max(0, t - scene.fog.from) * scene.fog.density);
          val = val * (1 - fog) + bg[ch] * fog;
          if (ch === 0) R += val;
          else if (ch === 1) G += val;
          else B += val;
        }
        // Profondeur du premier plan : un bord mêlé au fond appartient à l'objet.
        if (t < Z) Z = t;
      }
      const w = 1 / shots.length;
      color[p * 3] = R * w;
      color[p * 3 + 1] = G * w;
      color[p * 3 + 2] = B * w;
      depth[p] = Z;
    }
  }
  if (camera.aperture) await lens(color, depth, width, height, camera, signal);
  return tone(color, width, height, scene.seed ?? 1);
}

/** Distance d'intersection, 1e9 si le rayon passe à côté. */
function intersect(S, o, ex, ey, ez, dx, dy, dz) {
  const ox = ex - S[o],
    oy = ey - S[o + 1],
    oz = ez - S[o + 2];
  const r = S[o + 6];
  if (!S[o + 7]) {
    const b = ox * dx + oy * dy + oz * dz;
    const h = b * b - (ox * ox + oy * oy + oz * oz - r * r);
    if (h < 0) return 1e9;
    const t = -b - sqrt(h);
    return t > 1e-3 ? t : 1e9;
  }
  const bx = S[o + 3],
    by = S[o + 4],
    bz = S[o + 5];
  const baba = bx * bx + by * by + bz * bz;
  const bard = bx * dx + by * dy + bz * dz;
  const baoa = bx * ox + by * oy + bz * oz;
  const rdoa = dx * ox + dy * oy + dz * oz;
  const oaoa = ox * ox + oy * oy + oz * oz;
  const a = baba - bard * bard;
  let b = baba * rdoa - baoa * bard;
  let c = baba * oaoa - baoa * baoa - r * r * baba;
  let h = b * b - a * c;
  if (h < 0) return 1e9;
  const t = (-b - sqrt(h)) / a;
  const y = baoa + t * bard;
  if (y > 0 && y < baba) return t > 1e-3 ? t : 1e9;
  const [qx, qy, qz] = y <= 0 ? [ox, oy, oz] : [ox - bx, oy - by, oz - bz];
  b = dx * qx + dy * qy + dz * qz;
  c = qx * qx + qy * qy + qz * qz - r * r;
  h = b * b - c;
  const s = -b - sqrt(max(0, h));
  return h > 0 && s > 1e-3 ? s : 1e9;
}

/** Liste des formes par carreau d'écran : un point ne teste que celles qui peuvent le couvrir. */
function tiles(shapes, camera, { forward, right, up, zoom, aspect }, width, height, size = 32) {
  const cols = Math.ceil(width / size);
  const rows = Math.ceil(height / size);
  const cells = Array.from({ length: cols * rows }, () => []);
  shapes.forEach((s, i) => {
    let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
    for (const p of s.kind ? [s.a, s.b] : [s.a]) {
      const d = sub(p, camera.eye);
      const z = dot(d, forward);
      if (z - s.r < 0.05) return void cells.forEach((c) => c.push(i));
      const x = ((dot(d, right) / z) * zoom) / aspect;
      const y = (dot(d, up) / z) * zoom;
      const r = ((s.r * 1.25) / (z - s.r)) * zoom;
      x0 = min(x0, x - r / aspect);
      x1 = max(x1, x + r / aspect);
      y0 = min(y0, y - r);
      y1 = max(y1, y + r);
    }
    const [c0, c1] = [Math.floor((((x0 + 1) / 2) * width) / size), Math.floor((((x1 + 1) / 2) * width) / size)];
    const [r0, r1] = [Math.floor((((1 - y1) / 2) * height) / size), Math.floor((((1 - y0) / 2) * height) / size)];
    for (let r = max(0, r0); r <= min(rows - 1, r1); r++) for (let c = max(0, c0); c <= min(cols - 1, c1); c++) cells[r * cols + c].push(i);
  });
  return { at: (x, y) => cells[Math.floor(y / size) * cols + Math.floor(x / size)] };
}

function backdrop(b, u, v) {
  const d = sqrt(((u - b.at[0]) * 1.5) ** 2 + (v - b.at[1]) ** 2);
  const g = exp(-d * d * 3.2);
  const k = v * v * (3 - 2 * v);
  const edge = 1 - 0.42 * min(1, ((u - 0.5) ** 2 * 1.7 + (v - 0.5) ** 2 * 1.7) * 1.6);
  return [0, 1, 2].map((i) => (b.top[i] * (1 - k) + b.bottom[i] * k + b.glow[i] * g) * edge);
}

/** Profondeur de champ : flou en disque, proportionnel à l'écart au plan de netteté. */
async function lens(color, depth, width, height, camera, signal) {
  const src = color.slice();
  const radius = (z) => (z > 9e3 ? 0 : min(13, abs(1 / camera.focus - 1 / z) * camera.focus * camera.aperture * (width / 1600)));
  const taps = Array.from({ length: 48 }, (_, i) => {
    const a = i * 2.399963;
    const r = sqrt((i + 0.5) / 48);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  let slice = performance.now();
  // Rayon maximal du voisinage : un objet net garde ses bords, un objet flou déborde sur le fond.
  const step = 8;
  const [cols, rows] = [Math.ceil(width / step), Math.ceil(height / step)];
  const block = new Float32Array(cols * rows);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = ((y / step) | 0) * cols + ((x / step) | 0);
      const r = radius(depth[y * width + x]);
      if (r > block[i]) block[i] = r;
    }
  const spread = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      let m = 0;
      for (let j = max(0, y - 2); j <= min(rows - 1, y + 2); j++) for (let i = max(0, x - 2); i <= min(cols - 1, x + 2); i++) m = max(m, block[j * cols + i]);
      spread[y * cols + x] = m;
    }
  for (let y = 0; y < height; y++) {
    if (performance.now() - slice > 25) {
      await new Promise((r) => setImmediate(r));
      signal?.throwIfAborted();
      slice = performance.now();
    }
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const own = radius(depth[p]);
      const reach = max(own, spread[((y / step) | 0) * cols + ((x / step) | 0)]);
      if (reach < 0.8) continue;
      let r = src[p * 3],
        g = src[p * 3 + 1],
        b = src[p * 3 + 2],
        w = 1;
      for (const [tx, ty] of taps) {
        const xx = Math.round(x + tx * reach),
          yy = Math.round(y + ty * reach);
        if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
        const q = yy * width + xx;
        const far = sqrt(tx * tx + ty * ty) * reach;
        const theirs = radius(depth[q]);
        // Un voisin contribue s'il est lui-même assez flou pour atteindre ce point, ou s'il est derrière un point flou.
        const k = max(0, min(1, max(theirs, depth[q] >= depth[p] ? own : 0) - far + 1));
        const o = 1 - k;
        r += src[q * 3] * k + src[p * 3] * o;
        g += src[q * 3 + 1] * k + src[p * 3 + 1] * o;
        b += src[q * 3 + 2] * k + src[p * 3 + 2] * o;
        w += 1;
      }
      color[p * 3] = r / w;
      color[p * 3 + 1] = g / w;
      color[p * 3 + 2] = b / w;
    }
  }
}

/** Courbe de film, puis un grain très léger qui évite les bandes dans les dégradés. */
function tone(color, width, height, seed) {
  const data = new Uint8Array(width * height * 3);
  let s = seed >>> 0 || 1;
  for (let i = 0; i < color.length; i += 3) {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    const grain = (((s >>> 0) % 1000) / 1000 - 0.5) * 2.2;
    for (let c = 0; c < 3; c++) {
      const x = max(0, color[i + c]) * 0.92;
      const y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
      data[i + c] = max(0, min(255, 255 * min(1, y) ** (1 / 2.2) + grain));
    }
  }
  return { width, height, data };
}

const grid = (k) => Array.from({ length: k * k }, (_, i) => [((i % k) + 0.5) / k, (Math.floor(i / k) + 0.5) / k]);
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
