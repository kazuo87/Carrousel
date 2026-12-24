/** Encodeur JPEG de base (ITU T.81, 4:4:4, tables de Huffman normalisées). Aucune dépendance native à installer. */
const ZIGZAG = [
  0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22,
  15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63,
];
const LUMA = [
  16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103,
  77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99,
];
const CHROMA = [
  17,
  18,
  24,
  47,
  99,
  99,
  99,
  99,
  18,
  21,
  26,
  66,
  99,
  99,
  99,
  99,
  24,
  26,
  56,
  99,
  99,
  99,
  99,
  99,
  47,
  66,
  99,
  99,
  99,
  99,
  99,
  99,
  ...Array(32).fill(99),
];
const DC_L = [
  [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
];
const DC_C = [
  [0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
];
const hex = (s) => s.match(/../g).map((x) => parseInt(x, 16));
const AC_L = [
  [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d],
  hex(
    "01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa",
  ),
];
const AC_C = [
  [0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 0x77],
  hex(
    "0001020311040521310612415107617113223281081442 91a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa".replace(
      " ",
      "",
    ),
  ),
];
function codes([counts, values]) {
  const out = [];
  let code = 0;
  let k = 0;
  counts.forEach((n, i) => {
    for (let j = 0; j < n; j++) out[values[k++]] = [code++, i + 1];
    code <<= 1;
  });
  return out;
}
const COS = Array.from({ length: 8 }, (_, u) =>
  Float32Array.from({ length: 8 }, (_, x) => Math.cos(((2 * x + 1) * u * Math.PI) / 16) * (u ? 0.5 : Math.SQRT1_2 / 2)),
);

/** @param {{width: number, height: number, data: Uint8Array}} image  RGB, trois octets par point */
export function encodeJpeg({ width, height, data }, quality = 88) {
  const scale = quality < 50 ? 5000 / quality : 200 - quality * 2;
  const table = (t) => t.map((v) => Math.max(1, Math.min(255, Math.floor((v * scale + 50) / 100))));
  const quant = [table(LUMA), table(CHROMA)];
  let buf = Buffer.alloc(Math.max(65_536, (width * height) >> 1));
  let len = 0;
  const byte = (b) => {
    if (len === buf.length) buf = Buffer.concat([buf, Buffer.alloc(buf.length)]);
    buf[len++] = b;
  };
  const word = (w) => (byte(w >> 8), byte(w & 255));
  const segment = (marker, bytes) => (word(marker), word(bytes.length + 2), bytes.forEach(byte));

  word(0xffd8);
  segment(0xffe0, [0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  quant.forEach((q, i) => segment(0xffdb, [i, ...ZIGZAG.map((z) => q[z])]));
  segment(0xffc0, [8, height >> 8, height & 255, width >> 8, width & 255, 3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1]);
  for (const [id, t] of [
    [0x00, DC_L],
    [0x10, AC_L],
    [0x01, DC_C],
    [0x11, AC_C],
  ])
    segment(0xffc4, [id, ...t[0], ...t[1]]);
  segment(0xffda, [3, 1, 0x00, 2, 0x11, 3, 0x11, 0, 63, 0]);

  let acc = 0;
  let bits = 0;
  const put = ([code, size]) => {
    for (let i = size - 1; i >= 0; i--) {
      acc = (acc << 1) | ((code >> i) & 1);
      if (++bits === 8) {
        byte(acc);
        if (acc === 255) byte(0);
        acc = bits = 0;
      }
    }
  };
  const value = (v) => {
    const size = 32 - Math.clz32(Math.abs(v));
    return [v < 0 ? v + (1 << size) - 1 : v, size];
  };
  const [dcL, acL, dcC, acC] = [DC_L, AC_L, DC_C, AC_C].map(codes);
  const last = [0, 0, 0];
  const block = new Float32Array(64);
  const tmp = new Float32Array(64);
  const encode = (c, q, dc, ac) => {
    for (let y = 0; y < 8; y++)
      for (let u = 0; u < 8; u++) {
        let s = 0;
        for (let x = 0; x < 8; x++) s += block[y * 8 + x] * COS[u][x];
        tmp[y * 8 + u] = s;
      }
    const z = new Int32Array(64);
    for (let k = 0; k < 64; k++) {
      const i = ZIGZAG[k];
      const u = i & 7;
      const v = i >> 3;
      let s = 0;
      for (let y = 0; y < 8; y++) s += tmp[y * 8 + u] * COS[v][y];
      z[k] = Math.round(s / q[i]);
    }
    const diff = z[0] - last[c];
    last[c] = z[0];
    const d = value(diff);
    put(dc[d[1]]);
    if (d[1]) put(d);
    let end = 63;
    while (end > 0 && !z[end]) end--;
    let run = 0;
    for (let k = 1; k <= end; k++) {
      if (!z[k]) {
        run++;
        continue;
      }
      for (; run > 15; run -= 16) put(ac[0xf0]);
      const a = value(z[k]);
      put(ac[(run << 4) | a[1]]);
      put(a);
      run = 0;
    }
    if (end < 63) put(ac[0]);
  };
  const ycc = [new Float32Array(64), new Float32Array(64), new Float32Array(64)];
  for (let by = 0; by < height; by += 8)
    for (let bx = 0; bx < width; bx += 8) {
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          const p = (Math.min(height - 1, by + y) * width + Math.min(width - 1, bx + x)) * 3;
          const [r, g, b] = [data[p], data[p + 1], data[p + 2]];
          const i = y * 8 + x;
          ycc[0][i] = 0.299 * r + 0.587 * g + 0.114 * b - 128;
          ycc[1][i] = -0.168736 * r - 0.331264 * g + 0.5 * b;
          ycc[2][i] = 0.5 * r - 0.418688 * g - 0.081312 * b;
        }
      ycc.forEach((plane, c) => {
        block.set(plane);
        encode(c, quant[c ? 1 : 0], c ? dcC : dcL, c ? acC : acL);
      });
    }
  if (bits) put([(1 << (8 - bits)) - 1, 8 - bits]);
  word(0xffd9);
  return buf.subarray(0, len);
}
