# Arène

Essais reproductibles des modèles locaux et du classement, sur de vraies notices PubMed, sans clé ni service payant.

| Fichier | Rôle |
| --- | --- |
| `bench.mjs` | Exécute la chaîne de rédaction de production avec un vrai modèle (`--fixtures`, `--set essai`, `--set reserve`, `--set controle`, `--semantic`) |
| `ranking.mjs` | Compare l'ancien classement, Genesis et l'ordre chronologique sur les notices annotées |
| `notices.mjs` | Tire au sort de nouvelles notices à annoter |
| `dossiers.json` | Dossiers retenus : `essai` pour régler, `reserve` pour la première mesure, `controle` pour la mesure après correction, `finale` pour le code livré |
| `seal.mjs`, `public.pem` | Chiffrement des résumés dans les journaux publics |
| `probe.mjs` | Relevé des tailles et empreintes officielles des modèles |

Les résumés appartiennent à leurs éditeurs : le dépôt ne garde que les PMID et les notes, jamais les textes.
