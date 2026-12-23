# Système graphique « Rheinberg »

## Idée

L'éclairage de Rheinberg, en microscopie, colore le fond et le spécimen avec deux filtres différents. Chaque civilisation est ici une diatomée calculée à partir de sa propre symétrie, éclairée sur un fond de couleur complémentaire. La lecture longue se fait en « champ clair ».

Rien n'est dessiné par une IA et aucune marque n'est imitée : les formes viennent des algues siliceuses et des radiolaires.

## Prototypes comparés

Trois directions ont été construites sur le même état réel du moteur (`docs/prototypes/`). Notes de 1 à 5, attribuées par la personne qui a conçu l'interface, donc subjectives.

| Critère | A, Rheinberg | B, Carte marine | C, Partition |
|---|---|---|---|
| Originalité | 5 | 3 | 4 |
| Qualité graphique | 5 | 4 | 3 |
| Cohérence avec le sujet | 5 | 3 | 3 |
| Lisibilité | 4 | 5 | 4 |
| Utilité | 4 | 3 | 5 |
| Fidélité aux données | 4 | 4 | 5 |
| Identité des civilisations | 5 | 2 | 1 |

**Retenu** : A pour l'ensemble, C comme vue « Contrôle des missions ». B distingue mal les civilisations entre elles.

## Civilisations

| Civilisation | Forme | Symétrie | Fond |
|---|---|---|---|
| DISCOVERY | secteurs alternés, *Actinoptychus* | 12 | vert canard |
| MOLECULARIS | maille hexagonale, *Triceratium* | 6 | prune |
| CLINICA | cinq lobes | 5 | sapin |
| VERITAS | toile de côtes et d'anneaux, *Arachnoidiscus* | 8 | bordeaux |
| SCRIPTORIA | spirale de Fermat | 7 | champ clair |
| VISUALIS | éventails, *Licmophora* | 9 | olive |
| MNEMOSYNE | radiolaire à épines | 10 | indigo |
| COUNCIL | disque à huit processus, *Aulacodiscus* | 8 | encre violette |

Une civilisation fondée par l'utilisateur reçoit une forme, une symétrie et une teinte.

## Ce que veut dire un mouvement

| Mouvement | Cause |
|---|---|
| Grain qui voyage | mission créée par une civilisation pour une autre |
| Onde fine | mission accomplie |
| Onde large depuis le COUNCIL | article publié |
| Rotation rapide | civilisation au travail |
| Organisme terni et immobile | civilisation suspendue |
| Taille | missions accomplies, échelle logarithmique |

La rotation lente au repos est décorative. La scène s'arrête après vingt secondes sans geste ni événement, et tout de suite si le mouvement réduit est demandé. « Rejouer l'activité récente » relit le journal des événements et l'affiche comme relecture.

## Typographie

| Usage | Latin | Arabe |
|---|---|---|
| Interface et titres | Instrument Sans | IBM Plex Sans Arabic |
| Lecture | Newsreader | Noto Naskh Arabic |

Toutes sous licence SIL OFL 1.1, livrées avec l'application (`ui/fonts/LICENCES.txt`). Chiffres occidentaux dans les trois langues, pour rester comparables à la source.

## Couleurs de données

Cinq familles au plus, dans un ordre fixe : `#338ced`, `#e76624`, `#00a888`, `#d28e05`, `#e24d8b`. L'ordre a été contrôlé pour les daltonismes courants sur chacun des huit fonds sombres. Dans l'univers des connaissances, chaque famille a aussi une forme. Un état s'écrit toujours en toutes lettres à côté de son signe.

## Règles

- Une image dit ce qu'elle est : illustration conceptuelle, graphique de données, structure moléculaire ou lien vers la figure originale.
- Un graphique porte ses valeurs en clair ou un tableau équivalent.
- Contraste d'au moins 4,5:1 pour les encres, mesuré sur les fonds peints.
- Tout se fait au clavier : `Ctrl K` pour chercher, `Échap` pour fermer une fiche, flèches dans le carrousel et le graphe.
- Pas de barre latérale de chiffres ni de tuiles bordées : chaque vue a une représentation propre à son travail.
