/** Relevé des moteurs et modèles candidats : licence, taille, empreinte SHA-256 publiées par leurs dépôts officiels. */
const REPOS = [
  "google/gemma-4-E2B-it",
  "google/gemma-4-E4B-it",
  "ggml-org/gemma-4-E2B-it-GGUF",
  "ggml-org/gemma-4-e4b-it-GGUF",
  "unsloth/gemma-4-e2b-it-qat-GGUF",
  "unsloth/gemma-4-E2B-it-GGUF",
  "Qwen/Qwen3.5-2B",
  "Qwen/Qwen3.5-4B",
  "Qwen/Qwen3.5-2B-GGUF",
  "unsloth/Qwen3.5-2B-GGUF",
  "unsloth/Qwen3.5-4B-GGUF",
  "ggml-org/Qwen3.5-2B-GGUF",
  "bartowski/Qwen_Qwen3.5-4B-GGUF",
  "Qwen/Qwen3-Embedding-0.6B-GGUF",
  "ggml-org/embeddinggemma-300M-GGUF",
  "CohereLabs/tiny-aya-global",
  "MoritzLaurer/multilingual-MiniLMv2-L6-mnli-xnli",
];
const rel = await fetch("https://api.github.com/repos/ggml-org/llama.cpp/releases?per_page=1", {
  headers: process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {},
}).then((r) => r.json());
for (const r of rel)
  for (const a of r.assets)
    if (/win-(cpu|vulkan)-x64|ubuntu-x64|cpu-x64/.test(a.name)) console.log("LLAMA", r.tag_name, r.published_at, a.name, a.size, a.digest);
for (const repo of REPOS) {
  const res = await fetch(`https://huggingface.co/api/models/${repo}?blobs=true`);
  if (!res.ok) {
    console.log("REPO", repo, res.status);
    continue;
  }
  const m = await res.json();
  console.log(
    "REPO",
    repo,
    "| licence",
    m.cardData?.license ?? m.tags?.find((t) => t.startsWith("license:")),
    "| accès",
    m.gated,
    "| révision",
    m.sha,
    "| téléchargements",
    m.downloads,
    "| base",
    JSON.stringify(m.cardData?.base_model),
  );
  for (const s of m.siblings ?? [])
    if (/\.gguf$/i.test(s.rfilename) && /(Q4_K_M|Q4_0|Q5_K_M|Q8_0|qat|UD-Q4_K_XL|q4)/i.test(s.rfilename) && !/mmproj|BF16/i.test(s.rfilename))
      console.log("  FICHIER", s.rfilename, s.size, s.lfs?.sha256);
}
