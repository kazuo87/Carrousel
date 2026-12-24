# Essais

## GENESIS ZERO

| Suite | Où | Résultat |
|---|---|---|
| Moteur, `npm test` | Windows et Linux, à chaque envoi | 205 sur 205 |
| Interface, quinze vues, trois langues, quatre largeurs, clair et sombre | Chromium | réussie |
| Même interface | **Microsoft Edge, Windows** | réussie |
| Exécutables : portable, fichier unique, installeur, désinstallation | Windows | voir le rapport final |
| Vrai modèle, vraies sources, exécutable distribué | Windows | voir le rapport final |

Les 135 essais de la version 2.0 sont tous conservés. Ils tournent dans le mode « nuage plafonné », publication automatique active, car c'est ce qu'ils décrivent. Une seule ligne a changé : une méthode renommée. Les essais ajoutés portent sur la politique stricte.

**Mise à jour depuis la version 2.0**, essayée une fois avec le vrai code de cette version : une base de six articles s'ouvre sans perte, réglages compris, et une copie `genesis.db.v1.sauvegarde` est gardée. Les articles déjà publiés le restent ; les nouveaux attendent votre relecture.

### Politique « zéro dépense »

| Essai | Résultat |
|---|---|
| Faux fournisseur facturable branché, avec clé et plafond de 100 $ | refusé avant tout appel |
| Fournisseur à la facturation inconnue ou mal déclarée | refusé |
| Clés payantes transmises au moteur | non retenues |
| Hôtes d'Anthropic, d'OpenAI, inconnus, imitations, adresse non chiffrée | refusés, aucun octet parti |
| Redirection d'une source publique vers un service payant | non suivie |
| Jeton lors d'une redirection autorisée | ne suit pas |
| Clé Anthropic enregistrée dans l'application Windows, politique stricte | reste au coffre, aucun appel sortant |
| Collecte PubMed | non gênée |

### Pannes

| Panne | Résultat |
|---|---|
| Disque plein pendant le rendu | article conservé, sans couverture |
| Disque trop petit pour un modèle | refusé avant le téléchargement |
| Téléchargement coupé, fichier altéré | reprise ; fichier effacé |
| Réseau coupé | l'article déjà collecté est rédigé, rien n'est inventé |
| Moteur d'IA absent, planté, bloqué, réponse illisible ou tronquée | nouvel essai, puis fiche factuelle |
| Carte graphique en défaut | reprise sur le processeur |
| Batterie, mémoire, temps de calcul épuisé | attente puis reprise, sans tentative perdue |
| Horloge reculée, veille, changement de jour | ni doublon, ni quota contourné |
| Arrêt brutal | reprise à l'étape interrompue |
| Rédaction plus longue qu'un cycle, même étude retenue par deux sujets | une seule rédaction (défaut trouvé par le défi de dix cycles, corrigé) |
| Sauvegarde pendant que le moteur écrit | 15 échecs sur 21 avant correction, 0 sur 360 après ; la copie est relue avant de remplacer l'ancienne |
| Étude rétractée | article retiré, réponses du modèle effacées du cache |

## Version 2.0

### Résultats

| Suite | Où | Résultat |
|---|---|---|
| Moteur, `npm test` | Windows et Linux, à chaque envoi | 135 sur 135 |
| dont tests d'origine | | 69 sur 69 |
| Interface, `test/e2e/ui.js` | Chromium, Linux | 12 contrôles sur 12 |
| Recette de l'exécutable, sources simulées | Windows, portable, sans Node | réussie |
| Recette de l'exécutable, vraies sources | Windows | réussie |
| Exécutable en un seul fichier | Windows | réussi |
| Installation silencieuse, lancement, désinstallation | Windows | réussis |
| Classement sur de vraies notices, à l'aveugle | PubMed, 3 lots | voir `SCIENTIFIC_VALIDATION.md` |

Exécution de référence des exécutables : [51397954743](https://github.com/kazuo87/Carrousel/actions/runs/51397954743). Chaque envoi sur la branche refait l'ensemble.

## Ce que demandait la validation finale

| Point | Preuve | Nature |
|---|---|---|
| Installation sous Windows | `build/test-installer.ps1` | réel |
| Fonctionnement sans Node préinstallé | `PATH` réduit à Windows | réel |
| Démarrage du moteur | recette | réel |
| Recherche PubMed contrôlée | 72 publications lues, 3 articles | réel, limité |
| Génération trilingue | rédacteur simulé ; extraits sur vraies notices | **simulé pour l'IA** |
| Quotas par sujet, 40 par jour | `engine.test.js`, 48 cycles, cycles simultanés compris | simulé |
| Passage de minuit à Tunis | `engine.test.js`, 22 h 59 puis 23 h 01 UTC | horloge simulée |
| Redémarrage | recette, avant et après | réel |
| Arrêt brutal | processus tué, base relue ; reprise d'une mission en cours | réel et simulé |
| Reprise après erreur réseau | panne de PubMed, pannes des six bases annexes | simulé |
| Clé API invalide | refusée par Anthropic, 0 $ | réel |
| Plafonds budgétaires | jamais dépassés avec quatre missions en parallèle | simulé |
| Doublons | PMID, DOI, titre, même étude | simulé et réel |
| Migration des anciens articles | totaux, second import, annulation, fichier abîmé | fichiers d'essai |
| Coopération des civilisations | huit civilisations actives par cycle | réel |
| Annulation de mission | requête interrompue, dépense comptée | simulé |
| Vérification scientifique | 27 erreurs injectées sur 27 repérées, en trois langues | simulé |
| Navigation, 15 vues | trois langues, quatre largeurs | réel |
| Arabe de droite à gauche | recette et contrôle de l'interface | réel |
| Animations | 65 images/s, mouvement réduit, repos | réel |
| Mémoire et processeur | voir `PERFORMANCE_REPORT.md` | réel |
| Absence de fuite de secrets | recherche de la clé dans tous les fichiers écrits | réel |

« Simulé » : moteur réel, mais sources ou fournisseur IA remplacés par des doubles d'essai.

## Défauts trouvés par les essais

| Défaut | Trouvé par |
|---|---|
| En arabe, 300 mg devenu 300 g passait le contrôle | injection d'erreurs |
| En arabe, un nombre précédé de « و » n'était pas contrôlé | injection d'erreurs |
| Un protocole d'étude publié comme un essai | vraies sources |
| Base verrouillée sous Windows si son ouverture échoue | Windows |
| Chiffres de l'accueil figés après un rafraîchissement manuel | contrôle de l'interface |
| Radar bloqué 3,9 secondes | mesure de volume |
| Scène réveillée toutes les 30 secondes | mesure du processeur |
| Essais jumeaux d'un même programme pris pour des doublons | essai de quota |
| Textes superposés dans une petite fenêtre | contrôle de l'interface |
| DOI affiché à l'envers dans les pages en arabe | relecture des captures |

Tous sont corrigés, chacun avec un essai qui empêche son retour.

## Non essayé

- **Rédaction par Claude en conditions réelles.** Aucune clé dans l'environnement de développement. Le fournisseur est essayé avec des réponses simulées au format de l'API, et une vraie requête a bien été refusée pour clé invalide.
- Images OpenAI, mise en veille réelle d'un ordinateur, fonctionnement sur plusieurs jours, lecteur d'écran, Windows 10.
- Import des articles du téléphone.
