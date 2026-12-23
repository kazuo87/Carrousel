# Performances

## Exécutable Windows

Mesuré par la recette sur `windows-latest` (GitHub Actions, sans carte graphique), exécution 51397954743.

| Mesure | Version portable, sources simulées | Vraies sources |
|---|---|---|
| Accueil affiché | 2,0 s environ | 0,9 s, second lancement |
| Animation de l'accueil, 40 grains en vol | 65 images/s | 65 images/s |
| Processeur au repos | 0,4 % d'un cœur | 0,4 % d'un cœur |
| Mémoire, cinq processus | 479 Mo | 452 Mo |

La mémoire est la somme des cinq processus : la part qu'ils partagent est comptée plusieurs fois.

| Fichier | Taille |
|---|---|
| `CARROUSEL_GENESIS_Setup.exe` | 118 Mo |
| `CARROUSEL_GENESIS_Portable.zip` | 158 Mo |
| `CARROUSEL_GENESIS.exe` | 107 Mo |

L'exécutable en un seul fichier se décompresse à chaque lancement : le premier article y est apparu après 15 secondes environ, contre 2 secondes pour les autres versions.

## Moteur

Base de 1 000 articles, 4 000 publications, 34 000 relations, 48 Mo. Valeurs médianes, Linux.

| Opération | Durée |
|---|---|
| Lire 320 notices PubMed | 100 ms |
| Classer 320 notices | 17 ms |
| État complet de l'application | 6 ms |
| Recherche plein texte | 20 ms |
| Radar, 400 publications | 13 ms |
| Graphe, 110 entités | 80 à 170 ms |

## Problèmes trouvés et corrigés

- **Radar à 3,9 secondes** avec 4 000 publications, moteur bloqué pendant ce temps : deux index ajoutés, un essai empêche le retour du défaut.
- **Scène jamais vraiment endormie** : la relecture de l'état toutes les 30 secondes la réveillait pour 20 secondes. Elle ne dessine plus rien sans geste ni événement, et un essai le vérifie.
- **Contrôle d'intégrité** refait à chaque ouverture de « Santé du système » : une fois par heure désormais.

## Non mesuré

Ordinateur personnel avec carte graphique, écran 4K, fonctionnement continu pendant plusieurs jours, durée d'une rédaction par Claude.
