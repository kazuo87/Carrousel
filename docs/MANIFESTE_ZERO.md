# Manifeste : composants, licences, empreintes

## Livré avec l'application

| Composant | Version | Licence | Rôle |
|---|---|---|---|
| llama.cpp (`llama-server`, Vulkan et processeur) | b13680 | MIT | moteur d'IA local |
| LLVM OpenMP (`libomp.dll`) | avec b13680 | Apache-2.0 avec exceptions LLVM | calcul parallèle |
| Electron | 45.8.2 | MIT | fenêtre et processus |
| fast-xml-parser, zod | 5.12.1, 4.6.7 | MIT | lecture de PubMed, validation |
| @anthropic-ai/sdk | 0.133.0 | MIT | inactif en politique « zéro dépense » |
| Polices Instrument Sans, IBM Plex Arabic, Newsreader, Noto Naskh | | OFL 1.1 | interface |

Archive officielle du moteur d'IA : `llama-b13680-bin-win-vulkan-x64.zip`, 31 161 370 octets, SHA-256 `0e855df67a036ebfe473a6bbaec2b3a898534bcc32eb3bb3ce6fd0c638d39ee3`, vérifiée à chaque compilation. Seul le serveur est gardé : ni client, ni outil d'exécution à distance.

## Téléchargé seulement à votre demande

**Aucun modèle n'est dans l'installeur.**

| Modèle | Origine | Licence | Taille | SHA-256 |
|---|---|---|---|---|
| Gemma 4 E4B, Q4_0 | google/gemma-4-E4B-it, converti par ggml-org | Apache-2.0 | 4 590 807 392 | `a555b900214b477d8880e7832e0b8925e139b0159640036b09fe472b6f2097f2` |
| Gemma 4 E2B, QAT Q4 | google/gemma-4-E2B-it, converti par unsloth | Apache-2.0 | 2 620 370 976 | `e531007218dfab990486a5de7676a6932d6ea8dea233d1f698d7c21cf8a16889` |
| Qwen 3 Embedding 0.6B, Q8_0 | dépôt officiel Qwen | Apache-2.0 | 639 150 592 | `06507c7b42688469c4e7298b0a1e16deff06caf291cf0a5b278c308249c3e439` |

Adresses fixées à une révision précise de Hugging Face (`src/genesis/local/catalog.js`). Écartés : Qwen 3.5 2B et 4B (arabe insuffisant), Tiny Aya (licence non commerciale), EmbeddingGemma (licence du fichier non précisée).

## Sources scientifiques

| Source | Ce qui est lu |
|---|---|
| PubMed (NCBI) | notices et résumés, 3 requêtes par seconde au plus, 10 avec une clé gratuite |
| Europe PMC, Crossref | statut éditorial, rétractations, accès libre |
| ClinicalTrials.gov, openFDA | registre des essais, autorisations |
| PubChem, UniProt, RCSB PDB | structures, protéines |

Le texte intégral n'est pas utilisé : chaque article porte la mention « Résumé uniquement ». Les résumés appartiennent à leurs éditeurs ; ils ne sont ni dans le dépôt ni dans les exécutables. Les journaux publics d'essai qui en contiennent sont chiffrés.
