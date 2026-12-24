/** Modèle local simulé : compose des phrases exactes à partir des preuves reçues, ou suit un scénario d'échec. */
import { LocalError } from "../../src/genesis/local/runtime.js";
import { extractNumbers } from "../../src/genesis/science/numbers.js";

const unit = { fr: (s) => s, ar: (s) => s };

export class FakeLocal {
  id = "local";
  billing = "none";
  calls = [];
  constructor({ ready = true, embeddings = null, corrupt = null, breakLanguage = null, failure = null } = {}) {
    Object.assign(this, { ready, embeddings, corrupt, breakLanguage, failure });
    this.model = ready ? { id: "essai-local", sha256: "0".repeat(64) } : null;
    this.embeddingModel = embeddings ? { id: "essai-vecteurs", sha256: "1".repeat(64) } : null;
  }
  status() {
    return { ready: this.ready, model: this.model?.id ?? null, running: true, device: "cpu" };
  }
  async stop() {}
  async generate({ system, prompt, schema }) {
    this.calls.push({ system, prompt });
    if (this.failure) throw new LocalError(this.failure, "panne simulée");
    const data = !schema.properties.title ? this.repairOrTranslate({ system, prompt, schema }) : this.master(prompt);
    return {
      data,
      model: this.model.id,
      digest: this.model.sha256,
      usage: { input_tokens: 900, output_tokens: 300 },
      usd: 0,
      measures: { durationMs: 12, cpuMs: 10, ramMb: 900, energyWh: 0.001, energyStatus: "estimated" },
    };
  }
  master(prompt) {
    const evidence = [...prompt.matchAll(/^\[(A\d+)\] \((\w+)\) (.+)$/gm)].map(([, id, kind, text]) => ({ id, kind, text }));
    const of = (...kinds) => evidence.filter((e) => kinds.includes(e.kind));
    const say = (e) => ({ text: paraphrase(e.text), refs: [e.id] });
    const list = (items, fallback) => (items.length ? items : [fallback]).slice(0, 2).map(say);
    const out = {
      title: "A comparison of two treatments in a defined population",
      dek: "This study was run to compare two treatments in the same population.",
      context: list(of("context"), evidence[0]),
      methods: list(of("methods"), evidence[1]),
      results: list(of("results", "safety"), evidence[2]),
      meaning: list(of("conclusion", "meaning"), evidence.at(-1)),
    };
    if (this.corrupt?.lang === "en") out[this.corrupt.slot][this.corrupt.index].text = this.corrupt.text;
    return out;
  }
  repairOrTranslate({ system, prompt, schema }) {
    const [field, { minItems: n }] = Object.entries(schema.properties)[0];
    const numbered = [...prompt.matchAll(/^\d+\. (.+)$/gm)].slice(-n).map((m) => m[1]);
    if (!/translate/i.test(system))
      return {
        t: numbered.map(() =>
          this.corrupt?.stubborn
            ? { text: this.corrupt.text, refs: ["A1"] }
            : { text: "The authors compared two groups of patients with the same follow-up.", refs: ["A1"] },
        ),
      };
    const lang = /Arabic/.test(system) ? "ar" : "fr";
    if (lang === this.breakLanguage) return { [field]: numbered.map(() => "This sentence was not translated at all.") };
    return { [field]: numbered.map((s) => translate(s.replace(/ \(Problem to avoid:.*$/, ""), lang)) };
  }
  async embed(texts) {
    // « ok » : tout proche de tout. « faibles » : les phrases rédigées s'écartent des preuves.
    return texts.map((t, i) => (this.embeddings === "faibles" && i % 2 ? [0, 1] : [1, 0]));
  }
}

/** Réécriture suffisante pour ne pas être une copie : on garde les nombres et les groupes, pas les tournures. */
function paraphrase(text) {
  const words = text.split(" ");
  const out = [];
  words.forEach((w, i) => {
    out.push(w);
    if (i % 9 === 8 && i < words.length - 2 && !/\d/.test(words[i] + words[i + 1])) out.push("indeed");
  });
  return out.join(" ");
}

const SIGNIFICANT = (s) => extractNumbers(s, "en").filter((n) => n.unit || n.decimals || n.value > 10);
function translate(s, lang) {
  // Phrase neutre portant les mêmes valeurs, unités et molécules que l'original.
  const names = [
    ...new Set(
      s.match(
        /\b(?:tacrolimus|tirzepatide|olomorasib|trastuzumab|teclistamab|finerenone|zilebesiran|cefiderocol|semaglutide|nivolumab|dapagliflozin|sotorasib|adalimumab|rituximab|evolocumab|inclisiran|lecanemab|ceftazidime|bedaquiline|donanemab)\b/gi,
      ) ?? [],
    ),
  ];
  const numbers = SIGNIFICANT(s).map((n) => s.slice(n.index, n.index + n.raw.length));
  const tail = [...names, ...numbers].join(lang === "ar" ? "، " : " ; ");
  return unit[lang](
    lang === "fr"
      ? `Dans cette étude, les auteurs rapportent les éléments suivants pour les patients : ${tail || "aucune valeur"}.`
      : `يذكر المؤلفون في هذه الدراسة العناصر التالية لدى المرضى: ${tail || "دون قيمة"}.`,
  );
}
