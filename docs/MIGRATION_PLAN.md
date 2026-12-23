# MIGRATION_PLAN

## Choix d'Electron

Le moteur est en Node.js. Electron l'exécute sans réécriture. Tauri ou .NET imposeraient soit une réécriture, soit
l'embarquement de Node en plus. Le poids (environ 100 Mo compressés) est le prix accepté.

Vérifié sur le binaire Electron 45.8.2 (Node 24.24, Chromium 156) avant d'écrire la migration :

| Hypothèse | Résultat |
|---|---|
| Processus principal en modules ESM | oui |
| Moteur isolé dans un `utilityProcess` | oui |
| `node:sqlite` disponible, sans module natif à compiler | oui, SQLite 3.54.1, FTS5 inclus |
| Interface sous bac à sable, sans Node, avec protocole `genesis://` | oui |

## Séparation des processus

```
Processus principal (desktop/main.js)
  fenêtre, zone de notification, coffre des clés, navigation bloquée, IPC validé
      │ MessagePort                         │ contextBridge (canaux en liste blanche)
      ▼                                     ▼
Moteur (utilityProcess)                Interface (bac à sable)
  orchestrateur, missions, SQLite,       ui/ — aucune clé, aucun accès disque,
  sources scientifiques, fournisseurs IA  aucun code distant
```

Aucun port réseau n'est ouvert par l'application de bureau.

## Lots et conditions de passage

| Lot | Contenu | Condition de passage |
|---|---|---|
| 0 | audit, sauvegarde | documents, référence Windows mesurée |
| 1 | application Windows à fonctions équivalentes | `.exe` compilé et lancé sur Windows, 69 tests d'origine verts |
| 2 | SQLite, import | totaux identiques avant et après, import idempotent, retour arrière testé |
| 3 | civilisations, missions, budgets | reprise après arrêt brutal, plafond de dépense jamais franchi |
| 4 | classement, preuves, langues, sources | comparaison mesurée avec l'ancien score |
| 5 | mémoire, ontologie | chaque relation porte source, date, statut |
| 6 et 7 | design, 15 vues | captures de l'application réelle, trois langues |
| 8 | tests complets | rapports |
| 9 | distribution | installation silencieuse et lancement sans Node |

## Retour arrière

- Code : branches `claude/scientific-carousel-bot-mqgc1a` et `backup/baseline-c108b30`, non modifiées.
- Données : l'import lit les fichiers JSON sans les modifier. Une copie de la base est faite avant chaque changement
  de schéma.
