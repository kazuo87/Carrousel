# BASELINE_TESTS — référence avant migration

Commit `c108b30`, commande `npm test`, tests hors ligne.

| Environnement | Node | Tests | Réussis | Échecs | Durée |
|---|---|---|---|---|---|
| Linux (session de développement) | 22.24 | 69 | 69 | 0 | 37,5 s |
| `ubuntu-latest` (CI) | 22 | 69 | 69 | 0 | 38 s environ |
| `windows-latest` (CI, exécution 51379648268) | 22 | 69 | 67 | 2 | 37,6 s |

Les deux échecs Windows sont dans `test/config.test.js` : le test attend `/data/images` et `/tmp/x`, Windows renvoie
`D:\tmp\x`. Le moteur n'est pas en cause.

La durée vient d'un seul test, qui attend réellement 30 secondes pour vérifier le plafond de `Retry-After`.

| Fichier de test | Couverture |
|---|---|
| `pubmed.test.js` | analyse XML, paramètres E-utilities, nouvelles tentatives |
| `relevance.test.js` | score, nouveauté, classement |
| `pipeline.test.js` | tour complet, quota, rotation, reprise, planificateur |
| `store.test.js` | persistance, fichiers corrompus, migration des anciens articles |
| `article.test.js`, `extractive.test.js` | rédaction, refus, troncature, repli |
| `server.test.js` | routes, traversée de chemin, jeton, flux d'événements |
| `config.test.js`, `svg.test.js` | configuration, illustrations |

Non couvert : interface en navigateur automatisé, exécution réelle contre NCBI et Anthropic, dépense.
