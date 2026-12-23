# RISKS_AND_BLOCKERS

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
