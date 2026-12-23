# Architecture

CARROUSEL GENESIS est une application de bureau Electron. Le moteur scientifique tourne dans son propre processus, l'interface dans un autre, sans accès au système. Aucun port réseau n'est ouvert.

```
Fenêtre (ui/)  ──genesis://app, lecture──▶  Processus principal (desktop/main.js)  ──messages──▶  Moteur (utilityProcess)
     ▲          ──canal validé, écriture─▶   coffre des clés, protocole, dialogues                 src/genesis/
     └────────────── événements ◀─────────────────────────────────────────────────────────────      │
                                                                                 SQLite, PubMed, bases annexes, Anthropic
```

## Où se trouve quoi

| Dossier | Rôle |
|---|---|
| `desktop/` | fenêtre, zone de notification, coffre, protocole local, relance du moteur |
| `src/genesis/genesis.js` | assemblage du moteur, rythme des cycles, droits et outils des agents |
| `src/genesis/missions.js` | moteur de missions persistant |
| `src/genesis/handlers.js` | les dix-huit types de mission, dans l'ordre de la chaîne |
| `src/genesis/civilizations.js` | huit fondatrices, leurs bots et agents, création de nouvelles civilisations |
| `src/genesis/treasury.js`, `ai/` | plafonds, tarifs, passerelle IA, fournisseur Anthropic, consignes |
| `src/genesis/science/` | nombres et unités, type d'étude, entités, classement, preuves |
| `src/genesis/sources/` | accès limité en débit, cache, santé, adaptateurs de sept bases |
| `src/genesis/archive.js`, `atlas.js`, `strategies.js` | articles et quotas, graphe de connaissances, méthode de classement |
| `src/db/` | SQLite, migrations, import des anciens fichiers |
| `src/api/routes.js` | liste blanche des routes, partagée par le processus principal et le moteur |
| `ui/` | interface, sans bibliothèque ni étape de compilation |
| `src/*.js`, `public/` | version précédente (serveur, Docker, Termux), toujours utilisable avec `npm start` |

## Un cycle

1. **COUNCIL** choisit un sujet : rotation, quota du jour, cycles déjà en cours.
2. **DISCOVERY** cherche des notices inédites par fenêtres de 14, 60 puis 365 jours, puis les classe avec les candidates en réserve.
3. **VERITAS** contrôle les rétractations dans PubMed, Europe PMC et Crossref.
4. En parallèle, sans bloquer la rédaction : **MOLECULARIS** (PubChem, UniProt, PDB) et **CLINICA** (ClinicalTrials.gov, openFDA).
5. **SCRIPTORIA** réduit l'étude à des affirmations citées ; VERITAS vérifie chaque citation ; SCRIPTORIA rédige les trois langues.
6. **VERITAS** compare nombres, unités, molécules et réserves. Un écart bloquant donne lieu à une seule reprise, puis à une revue humaine.
7. **VISUALIS** illustre, **COUNCIL** publie ou renvoie en revue, **MNEMOSYNE** relie l'article à l'atlas.

Sans clé Anthropic, les étapes 5 et 6 sont tenues par un bot qui compose un extrait fidèle. Le reste ne change pas.

## Bots et agents

Un **bot** suit des règles écrites et ne coûte rien. Un **agent** appelle un modèle, sous budget. Chaque appel d'outil passe par `ctx.use()`, qui vérifie la liste de l'agent et celle de sa civilisation. Aucun outil ne permet de modifier le code, les droits, les réglages ou les plafonds.

## Missions

`QUEUED → RUNNING → VALIDATING → COMPLETED`, avec `RETRYING`, `PAUSED`, `REJECTED`, `FAILED` et `CANCELLED`. Le résultat, l'état, les missions suivantes et les événements sont écrits dans une seule transaction. Après un arrêt brutal, une étape est donc faite une fois ou reste à refaire. Une clé absente ou un plafond atteint suspend la mission sans consommer de tentative.

Une requête payante interrompue par un arrêt peut avoir été facturée sans que sa réponse soit reçue. Genesis la compte à son coût maximal et la relance.

## Dépenses

Avant chaque requête, son coût maximal est réservé dans la même transaction que la vérification des plafonds : jour, mois, civilisation, mission. Les tentatives échouées et les reprises comptent.

## Mémoire et évolution

L'atlas conserve pour chaque relation sa source, sa date et son statut (attestée ou proposée). MNEMOSYNE peut proposer une nouvelle pondération du classement à partir des retours. Elle est mesurée sur un corpus figé et n'entre en service que sur décision de l'utilisateur, avec retour arrière.

Une civilisation ajoutée depuis le COUNCIL surveille PubMed sur ses mots-clés, classe et mémorise. Elle n'a que des outils gratuits.

## Choix techniques

- **SQLite de Node** : aucun module natif à compiler pour Windows.
- **Interface sans bibliothèque** : règles de contenu strictes, taille réduite, aucune dépendance à suivre. Voir `INSPIRATION_MATRIX.md` pour les bibliothèques écartées.
- **Autre fournisseur IA** : un objet `{ id, models, ready, setKey, generate }`. Le moteur n'en connaît pas plus.
- **EMA** : pas d'interface publique documentée au moment du développement, donc non intégrée.
