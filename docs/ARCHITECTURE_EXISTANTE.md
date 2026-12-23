# ARCHITECTURE_EXISTANTE

```
index.js ─ app.js ─┬─ Scheduler (grille fixe, sans chevauchement)
                   │        │ toutes les 6 min
                   │        ▼
                   ├─ Pipeline.runOnce()
                   │     quota → sujet suivant → PubMed (esearch, efetch) → score → Claude ou extractif → SVG
                   │        │
                   ├─ Store (articles.json, seen.json, state.json, images/)
                   │        │ onArticle
                   └─ Server HTTP ── /api/* ── SSE /api/events ── public/ (carrousel)
```

Un seul processus, un seul tour à la fois, une fonction séquentielle de bout en bout.

| Propriété | État |
|---|---|
| Couplage | faible : dépendances injectées par constructeur, modules testables isolément |
| Reprise après interruption | le tour en cours est perdu, les articles publiés sont conservés |
| Trace des décisions | raisons du score gardées pour l'article publié seulement |
| Coopération entre composants | appels de fonctions, pas de missions ni d'événements métier |
| Coût | non mesuré |

Points d'extension réutilisés par la migration : `PubMedClient`, `TOPICS`, `scoreRecord`, `ArticleGenerator`,
`renderScientificSvg`, `Scheduler`, format d'article (`content.fr/en/ar`).
