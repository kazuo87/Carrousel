# Validation scientifique

## Ce que Genesis garantit, et ce qu'il ne garantit pas

Genesis vérifie qu'un article **dit ce que dit son résumé**. Il ne vérifie pas que l'étude est juste, et il ne lit pas le texte intégral. Chaque article l'indique.

## Classement

| Critère | Poids | Ce qui est regardé |
|---|---|---|
| Pertinence | 25 % | mots du sujet dans le titre, l'indexation, le résumé |
| Force de la preuve | 25 % | type d'étude, avec une échelle propre au préclinique |
| Nouveauté | 20 % | date d'indexation, annonce de nouveauté, distance à l'archive |
| Impact clinique | 15 % | phase, critères majeurs, portée réglementaire, poids de la maladie |
| Méthode | 10 % | effectif, randomisation, aveugle, statistiques, enregistrement |
| Originalité | 5 % | entités absentes de l'atlas |

Chaque note garde ses raisons, consultables dans le radar, y compris pour les publications écartées.

### Comparaison avec l'ancien moteur

| Mesure | Ancien | Genesis |
|---|---|---|
| Précision parmi les 5 premiers | 0,575 | 1,00 |
| Qualité de l'ordre (nDCG@5) | 0,770 | 1,00 |
| Précision de la sélection | 0,472 | 0,627 |
| Bons articles retrouvés | 1,00 | 1,00 |
| Doublons parmi les 5 premiers | 17,5 % | 0 % |
| Sujets couverts | 8 / 8 | 8 / 8 |

**À lire avec prudence.** Le corpus contient 96 notices synthétiques, écrites et annotées par la personne qui a conçu le classement. Un défaut (doublons d'une même étude) a été corrigé après une première mesure à 0,80 et 0,884 : les valeurs de 1,00 sont donc ajustées au corpus. Elles montrent que la méthode fait mieux que l'ancienne sur ces cas, pas qu'elle est parfaite sur PubMed. Une vraie mesure demanderait quelques centaines de notices réelles annotées par des spécialistes.

Le coût par article validé s'affiche dans « Contrôle des coûts ». Il n'a pas été mesuré en conditions réelles, faute de clé Anthropic dans l'environnement de développement.

## Contrôle des preuves

Entièrement par règles, sans IA :

1. chaque affirmation cite le résumé mot pour mot, sinon elle est écartée et consignée ;
2. chaque nombre d'un article existe dans la source, avec la même unité, dans les trois langues (virgule française, chiffres arabes, nombres en lettres) ;
3. un arrondi est signalé, un nombre absent ou une unité différente bloque ;
4. une étude chez l'animal ou en laboratoire doit être annoncée comme telle ;
5. un résultat négatif doit rester négatif ;
6. les molécules étudiées sont nommées, les identifiants existent ;
7. les trois versions portent les mêmes chiffres ;
8. les formulations excessives et les conseils aux patients sont relevés.

Un point bloquant entraîne une seule reprise, puis la revue humaine. Une rétractation, trouvée par PubMed, Europe PMC ou Crossref, écarte la notice. Les articles déjà publiés sont recontrôlés chaque jour et retirés du carrousel si leur étude est rétractée.

### Essai par injection d'erreurs

Trois articles fidèles, écrits à la main en français, anglais et arabe à partir de trois résumés, puis volontairement faussés (`test/genesis/injection.test.js`).

| Mesure | Résultat |
|---|---|
| Articles fidèles bloqués à tort | 0 sur 3, en trois langues |
| Erreurs repérées | 27 sur 27 : neuf familles dans chacune des trois langues |
| Caractère préclinique caché | 3 sur 3 |
| Dose sans unité ou dans une unité inconnue | 3 sur 3 |

Les neuf familles : nombre modifié, pourcentage modifié, virgule déplacée, unité de durée, unité de dose, effectif, molécule remplacée, nombre inventé, second nombre d'une paire.

Cet essai a révélé deux failles en arabe, corrigées depuis : l'abréviation du gramme n'était pas reconnue (300 mg devenu 300 g passait), et un nombre précédé de « و » échappait au contrôle.

L'échantillon est petit et écrit par la même personne que les règles. La part d'articles réels bloqués à tort n'est pas connue : elle demande une clé Anthropic et une relecture de quelques dizaines d'articles. Tout article bloqué reste consultable et publiable dans « Conseil ».

Limites : ces règles ne détectent pas une phrase fausse sans chiffre ni molécule. La relecture critique par un second passage IA, en option, cherche ce type d'erreur. Elle est désactivée par défaut car elle coûte plus cher.

## Dates et identifiants

Quatre dates restent distinctes : publication, indexation dans PubMed, découverte par Genesis, dernière mise à jour. Une date incomplète reste incomplète. PMID, DOI, PMCID, NCT, CID et numéros UniProt sont conservés avec leur provenance.

## Atlas

« Attestée » : la relation vient de l'indexation, d'un registre ou d'une base. « Proposée » : elle est déduite d'une cooccurrence ou d'un nom, et reste une piste. La présence d'un médicament et d'une maladie dans la même étude n'est jamais présentée comme une efficacité.
