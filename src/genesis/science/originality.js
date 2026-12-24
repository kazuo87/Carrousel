/** Mesure de copie : une synthèse originale ne reprend pas les phrases du résumé. */
const words = (t) =>
  String(t ?? "")
    .toLowerCase()
    .normalize("NFKC")
    .match(/[\p{L}\p{N}.%-]+/gu) ?? [];

/** @returns {{longest: number, share: number}} plus longue suite de mots communs, part des suites de six mots communes */
export function copied(text, source) {
  const a = words(text);
  const b = words(source);
  const at = new Map();
  b.forEach((w, i) => (at.get(w) ?? at.set(w, []).get(w)).push(i));
  let longest = 0;
  let previous = new Map();
  for (const w of a) {
    const row = new Map();
    for (const j of at.get(w) ?? []) {
      const n = (previous.get(j - 1) ?? 0) + 1;
      row.set(j, n);
      if (n > longest) longest = n;
    }
    previous = row;
  }
  const grams = (list) => new Set(list.slice(0, Math.max(0, list.length - 5)).map((_, i) => list.slice(i, i + 6).join(" ")));
  const ga = grams(a);
  const gb = grams(b);
  const common = [...ga].filter((g) => gb.has(g)).length;
  return { longest, share: ga.size ? common / ga.size : 0 };
}

/** Au-delà, la phrase est une reprise, pas une reformulation. */
export const COPY_LIMIT = 14;
