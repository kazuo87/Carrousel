/**
 * Contrôle sémantique par un modèle distinct du rédacteur : proximité entre chaque phrase, dans chaque langue, et la
 * preuve qu'elle invoque. Les règles voient les nombres et les groupes ; ceci voit une phrase qui parle d'autre chose.
 * Les seuils viennent du banc d'essai (docs/BENCHMARK_REPORT.md) ; ils ne s'ajustent jamais tout seuls.
 */
export const THRESHOLDS = Object.freeze({
  /** Phrase face à la preuve qu'elle invoque. Le français et l'arabe s'éloignent naturellement de l'anglais. */
  evidence: Object.freeze({ en: 0.5, fr: 0.4, ar: 0.4 }),
  /** Traduction face à la phrase maître : c'est le contrôle le plus sélectif. */
  crossLanguage: Object.freeze({ fr: 0.65, ar: 0.5 }),
});

const dot = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0);

/**
 * @param {Array<{slot: string, refs: string[], [lang: string]: any}>} rows
 * @param {(texts: string[]) => Promise<number[][]>} embed
 * @returns {Promise<{scores: object[], weak: object[]}>}
 */
export async function semanticCheck({ rows, languages, dossier, embed, thresholds = THRESHOLDS }) {
  const quotes = new Map(dossier.assertions.map((a) => [a.id, a.quote]));
  const texts = [...quotes.values()];
  const at = new Map([...quotes.keys()].map((id, i) => [id, i]));
  const items = rows.filter((r) => r.slot !== "title").flatMap((r) => languages.map((lang) => ({ row: r, lang, index: texts.push(r[lang]) - 1 })));
  const vectors = await embed(texts);
  const scores = items.map(({ row, lang, index }) => {
    const evidence = Math.max(...row.refs.filter((id) => at.has(id)).map((id) => dot(vectors[index], vectors[at.get(id)])));
    const master = items.find((x) => x.row === row && x.lang === "en");
    const cross = lang === "en" || !master ? null : dot(vectors[index], vectors[master.index]);
    return { slot: row.slot, lang, refs: row.refs, text: row[lang], evidence: round(evidence), cross: cross === null ? null : round(cross) };
  });
  return { scores, weak: scores.filter((s) => s.evidence < thresholds.evidence[s.lang] || (s.cross !== null && s.cross < thresholds.crossLanguage[s.lang])) };
}
const round = (n) => Math.round(n * 1000) / 1000;
