# GENESIS ZERO : état de départ

Relevé du 24 décembre 2026, avant toute modification. Point de retour : commit `0c42219`, arbre `6c2e90a8`, branche `genesis/windows-migration`, intacte. La version téléphone `c108b30` n'a pas été touchée.

## Ce qui a été vérifié

| Élément | Constat au départ |
|---|---|
| Tests | 135 sur 135 (Linux et Windows), aucun ignoré |
| Exécutable Windows | portable, fichier unique et installeur testés, exécution 51400300733 |
| Dépenses possibles | Anthropic (rédaction) et OpenAI (images), sous plafond, inactives sans clé |
| Sorties réseau | huit sources publiques, plus ces deux services ; aucune autre |
| Rédaction sans clé | extrait anglais découpé par règles, titres en trois langues |

Dix cycles sans IA, sources simulées, Linux : 518 ms, 769 ms de processeur, 115 Mo, 151 missions, 10 articles, 99 requêtes réseau, 0 appel d'IA. Énergie : `unknown`, aucun compteur sur ce serveur.

## Matériel

**L'ordinateur de l'utilisateur n'a pas pu être relevé** : aucun n'était relié à la session. Le relevé est donc dans l'application (« Santé du système », « Cet ordinateur ») : processeur, mémoire, carte graphique avec sa vraie mémoire vidéo, disque, batterie, température, consommation. Une valeur que Windows ne donne pas est affichée « non communiquée ».

Machine d'essai (GitHub Actions, `windows-latest`), qui sert à toutes les mesures :

| | |
|---|---|
| Système | Windows Server 2025, 64 bits |
| Processeur | AMD EPYC, 2 cœurs, 4 fils |
| Mémoire | 16 Go |
| Carte graphique | aucune (affichage Hyper-V) |
| Énergie | compteurs présents mais sans mesure exploitable : `unknown` |

Un ordinateur personnel récent fera en général aussi bien ou mieux ; avec une carte graphique, nettement mieux. Ce point reste à mesurer.

## Matrice des modules

| Module | Décision |
|---|---|
| Moteur de missions, bus, base SQLite | conservés ; une mission peut réserver le modèle local, chaque tentative est inscrite au registre |
| Huit civilisations | conservées ; quatre agents ajoutés (Traducteur, Linguiste, Économe, Intendant), aucun processus permanent de plus |
| Classement | conservé ; reconnaît la famille du médicament |
| Vérification des nombres et des unités | conservée ; complétée par les groupes, le sens, la terminologie, la portée |
| Rédaction Anthropic, images OpenAI | conservées, isolées, inactives par défaut |
| Rédaction locale, dossier de preuves, fiche factuelle | nouveaux |
| Gouverneur de coûts, registre des opérations | nouveaux |
| Couvertures | remplacées : les anciennes montraient des courbes et des séquences inventées |
| Quinze vues | conservées ; quatre étendues, thème clair ajouté |

## Flux et modes de panne

Collecte → classement → contrôle éditorial → dossier de preuves → article maître → français → arabe → contrôle par règles → contrôle du sens → couverture → file de relecture. Chaque flèche est une mission enregistrée : une coupure ne fait refaire que l'étape interrompue.

| Panne | Conséquence |
|---|---|
| Aucun modèle, ou modèle en échec deux fois | fiche factuelle, annoncée comme telle |
| Mémoire insuffisante, batterie, temps de calcul épuisé | la rédaction attend, la collecte continue |
| Réseau ou source en panne | nouvelles tentatives espacées, puis sujet suivant |
| File de relecture pleine | collecte seule |
| Phrase infidèle | réécrite une fois, sinon retirée des trois langues |
