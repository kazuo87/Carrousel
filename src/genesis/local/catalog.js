/**
 * Moteurs et modèles approuvés. Tailles et empreintes SHA-256 relevées auprès des dépôts officiels le 24/12/2026
 * (test/arena/probe.mjs). Un fichier dont l'empreinte diffère est refusé. Aucun modèle n'est livré avec l'application.
 */
const HF = (repo, revision, file) => `https://huggingface.co/${repo}/resolve/${revision}/${file}`;

export const RUNTIME = {
  name: "llama.cpp",
  tag: "b13680",
  licence: "MIT",
  home: "https://github.com/ggml-org/llama.cpp",
  files: {
    // Vulkan fonctionne avec les cartes NVIDIA, AMD et Intel, et se replie sur le processeur sans carte.
    "win32-x64": {
      url: "https://github.com/ggml-org/llama.cpp/releases/download/b13680/llama-b13680-bin-win-vulkan-x64.zip",
      size: 31161370,
      sha256: "0e855df67a036ebfe473a6bbaec2b3a898534bcc32eb3bb3ce6fd0c638d39ee3",
    },
    "linux-x64": {
      url: "https://github.com/ggml-org/llama.cpp/releases/download/b13680/llama-b13680-bin-ubuntu-x64.tar.gz",
      size: 24821098,
      sha256: "e6e9d3e5266ea46f11a746748d37e4e06b2e666ab5a9f2747cb0aeb36227ce85",
    },
  },
};

export const LOCAL_MODELS = {
  // Essayé et écarté par le banc d'essai (arabe insuffisant) : gardé pour comparaison, jamais proposé.
  "qwen3.5-2b": {
    offered: false,
    label: "Qwen 3.5 2B",
    kind: "text",
    file: "Qwen3.5-2B-Q4_K_M.gguf",
    url: HF("unsloth/Qwen3.5-2B-GGUF", "f6d5376be1edb4d416d56da11e5397a961aca8ae", "Qwen3.5-2B-Q4_K_M.gguf"),
    size: 1280835840,
    sha256: "aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223",
    licence: "Apache-2.0",
    origin: "Qwen/Qwen3.5-2B, quantifié par unsloth",
    ramMb: 2600,
    quantization: "Q4_K_M",
  },
  // Essayé et écarté par le banc d'essai (arabe insuffisant) : gardé pour comparaison, jamais proposé.
  "qwen3.5-4b": {
    offered: false,
    label: "Qwen 3.5 4B",
    kind: "text",
    file: "Qwen3.5-4B-Q4_K_M.gguf",
    url: HF("unsloth/Qwen3.5-4B-GGUF", "e87f176479d0855a907a41277aca2f8ee7a09523", "Qwen3.5-4B-Q4_K_M.gguf"),
    size: 2740937888,
    sha256: "00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4",
    licence: "Apache-2.0",
    origin: "Qwen/Qwen3.5-4B, quantifié par unsloth",
    ramMb: 4300,
    quantization: "Q4_K_M",
  },
  "gemma-4-e2b": {
    label: "Gemma 4 E2B",
    kind: "text",
    file: "gemma-4-E2B-it-qat-UD-Q4_K_XL.gguf",
    url: HF("unsloth/gemma-4-e2b-it-qat-GGUF", "66a399f68ddd113b06dff02fca9523e55465d11d", "gemma-4-E2B-it-qat-UD-Q4_K_XL.gguf"),
    size: 2620370976,
    sha256: "e531007218dfab990486a5de7676a6932d6ea8dea233d1f698d7c21cf8a16889",
    licence: "Apache-2.0",
    origin: "google/gemma-4-E2B-it (entraînement conscient de la quantification), converti par unsloth",
    ramMb: 3800,
    quantization: "QAT Q4",
  },
  "gemma-4-e4b": {
    label: "Gemma 4 E4B",
    kind: "text",
    file: "gemma-4-E4B-it-Q4_0.gguf",
    url: HF("ggml-org/gemma-4-e4b-it-GGUF", "8903cb408c7df39cde2ed15fac397e6d7be92951", "gemma-4-E4B-it-Q4_0.gguf"),
    size: 4590807392,
    sha256: "a555b900214b477d8880e7832e0b8925e139b0159640036b09fe472b6f2097f2",
    licence: "Apache-2.0",
    origin: "google/gemma-4-E4B-it, converti par ggml-org",
    ramMb: 6200,
    quantization: "Q4_0",
  },
  "qwen3-embedding-0.6b": {
    label: "Qwen 3 Embedding 0.6B",
    kind: "embedding",
    file: "Qwen3-Embedding-0.6B-Q8_0.gguf",
    url: HF("Qwen/Qwen3-Embedding-0.6B-GGUF", "370f27d7550e0def9b39c1f16d3fbaa13aa67728", "Qwen3-Embedding-0.6B-Q8_0.gguf"),
    size: 639150592,
    sha256: "06507c7b42688469c4e7298b0a1e16deff06caf291cf0a5b278c308249c3e439",
    licence: "Apache-2.0",
    origin: "Qwen/Qwen3-Embedding-0.6B-GGUF, dépôt officiel",
    ramMb: 1100,
    quantization: "Q8_0",
  },
};
