# RISKS_AND_BLOCKERS

## GENESIS ZERO

### Ce qui n'a pas pu être fait

| Blocage | Conséquence | Ce qu'il faut |
|---|---|---|
| Aucun ordinateur relié | vitesse, carte graphique, chaleur et consommation chez l'utilisateur inconnues | installer l'application, elle relève la machine elle-même |
| Machines d'essai limitées à six heures | recettes de 24 heures et de 7 jours **non exécutées** | lancer `outils/recette-longue.ps1` |
| Aucune personne du métier | qualité notée par l'IA qui a écrit le code | faire relire quelques dizaines d'articles |
| Pas de certificat de signature | Windows affiche un avertissement au premier lancement | comparer l'empreinte SHA-256, ou acheter un certificat |
| Comparaison avec Claude interdite par la règle du 0 $ | affiché « non testé » | une décision et un budget |

### Risques

| Risque | Prévention | Reste |
|---|---|---|
| **Erreur de sens non détectée** (faits fusionnés, mot voisin mais faux) | terminologie imposée, second modèle, retraduction de l'arabe, relecture obligatoire | **élevé** : 24 % des articles en anglais, 33 % en français, 59 % en arabe, sur 54 relus |
| Modèle plus lent que la collecte | file d'attente, plafonds, pause annoncée | moins d'articles sur un ordinateur modeste |
| Résumé incomplet ou trompeur | mention « Résumé uniquement », limites affichées | le texte intégral n'est pas lu |
| Modèle retiré ou modifié par son éditeur | adresse figée, empreinte vérifiée | téléchargement impossible, jamais un autre fichier |
| Dépense accidentelle | quatre verrous indépendants, clés non transmises au moteur | aucun chemin connu tant que la politique stricte est active |
| Contrôles écrits et essayés par la même personne | fautes réelles des modèles ajoutées aux essais | angles morts possibles |

## Version 2.0

## Blocages constatés

| Blocage | Effet | Contournement retenu |
|---|---|---|
| Aucun PC Windows relié à la session de développement | pas d'essai sur la machine de l'utilisateur | compilation, installation et lancement sur un runner GitHub `windows-latest` |
| NCBI et les autres sources scientifiques bloqués par le réseau de la session | pas d'essai réel depuis la session | tests sur corpus enregistré, puis essai réel limité sur le runner Windows |
| Pas de clé Anthropic dans l'environnement | rédaction IA non essayée en réel | faux client fidèle au SDK. Essai réel à faire avec la clé de l'utilisateur |
| Sites des références de design inaccessibles | identités visuelles non vues | recherche web sourcée, champs marqués « non établi » |
| Pas de certificat de signature | exécutable non signé, avertissement SmartScreen | documenté, sommes SHA-256 fournies |

## Risques

| Risque | Prévention |
|---|---|
| Dépense non maîtrisée | réservation du coût maximal avant chaque appel, plafonds journalier et mensuel, arrêt automatique |
| Erreur scientifique publiée | vérification déterministe des chiffres, blocage et file de revue humaine |
| Perte des articles existants | import non destructif, contrôle des totaux |
| Double exécution après veille ou plantage | missions persistées, clé de déduplication, bail d'exécution |
| Fuite de clé | clé chiffrée par Windows, jamais transmise à l'interface ni écrite dans les journaux |
| Interface décorative | chaque animation est reliée à un événement réel du moteur |
| Refonte trop large | le lot 1 est validé avant toute évolution |

## Décisions laissées à l'utilisateur

- Révoquer la clé Anthropic apparue dans une capture.
- Acheter ou non un certificat de signature Windows.
- Ajuster les plafonds de dépense proposés par défaut.
