# Bancs d'essai

Mesures du 24 décembre 2026. Aucune clé, aucun service payant. Machine : `windows-latest` de GitHub, 2 cœurs, 4 fils, 16 Go, **sans carte graphique**. Sa vitesse varie d'une exécution à l'autre. Tout se refait avec `test/arena/`.

**Qui a noté.** Les annotations sont les miennes : je suis l'IA qui a écrit ce code, pas un spécialiste. J'ai annoté sans connaître les résultats des moteurs. Une relecture par une personne du métier reste nécessaire.

**Claude : non testé.** Le comparer aurait coûté de l'argent, ce que la consigne interdit.

## 1. Classement des publications

Corpus : **250 notices PubMed réelles, 281 annotations**, huit sujets, cinq lots de périodes différentes. Seuls les numéros PMID et les notes sont dans le dépôt.

### Mesure finale, lot 5, jamais vu, aucun réglage ensuite

Les deux moteurs ont classé les mêmes 40 notices récentes de chaque sujet (36 pour les biosimilaires). Leurs cinq premiers choix ont été mêlés puis annotés sans savoir qui avait choisi quoi.

| Mesure | Ancien moteur | **Genesis** |
|---|---|---|
| Bons choix dans les 5 premiers | 0,675 (0,53 à 0,83) | **0,825** (0,68 à 0,95) |
| Qualité de l'ordre, nDCG@5 | 0,714 (0,61 à 0,83) | **0,826** (0,73 à 0,92) |
| Études « à publier », sur 40 | 11 | **17** |
| Choix « à écarter », sur 40 | 3 | 2 |
| Note du premier choix, sur 3 | 2,50 | 2,25 |

Intervalles à 95 % par rééchantillonnage des sujets. Écart de nDCG : +0,11, intervalle −0,01 à +0,22. **L'exigence « au moins aussi bien que l'ancien » est tenue ; la supériorité est probable, pas démontrée**, faute de sujets assez nombreux.

### Ce que les lots tirés au sort ont révélé

Sept notices par sujet, prises au hasard et non parmi les favorites : un essai plus dur, où rejeter une bonne étude coûte cher.

| Lot | Moteur | nDCG@5 | Bonnes études retenues | Études à écarter, écartées |
|---|---|---|---|---|
| 3, première mesure | ancien | 0,82 | 20 sur 21 | 5 sur 19 |
| | Genesis | **0,58** | 17 sur 21 | 17 sur 19 |
| 4, première mesure | ancien | 0,79 | 22 sur 23 | 1 sur 17 |
| | Genesis | **0,73** | 17 sur 23 | 11 sur 17 |
| 4, après correction | Genesis | 0,85 | 20 sur 23 | 11 sur 17 |

Genesis y était **moins bon** que l'ancien. Causes trouvées et corrigées : un anticorps non reconnu à son nom (« risankizumab »), des formes galéniques, des molécules désignées par un code (« ALG-055009 »). La dernière ligne n'est pas une preuve, puisque le lot 4 a servi à corriger : c'est pourquoi un cinquième lot a été annoté.

## 2. Modèles locaux

Huit dossiers réels de réglage, un par sujet : essais, cohorte, revues, études chez l'animal et en laboratoire. Même code que l'application.

| Modèle | Fichier | Mémoire constatée | Articles complets | Complets et vérifiés | Sort |
|---|---|---|---|---|---|
| Qwen 3.5 2B | 1,2 Go | 2,2 Go | 1 sur 3 (essais préliminaires) | non retenu pour la suite | écarté : arabe inexploitable, « souris » traduit « rat » |
| Qwen 3.5 4B | 2,6 Go | 5,1 Go | 5 sur 8 | non retenu pour la suite | écarté : mots arabes mêlés de lettres latines |
| Gemma 4 E2B | 2,4 Go | 2,9 Go | 8 sur 8 | 8 sur 8 | proposé aux ordinateurs modestes |
| **Gemma 4 E4B** | 4,3 Go | 5,4 Go | 8 sur 8 | **7 sur 8** | **recommandé** |

« Vérifié » veut dire : passé par tous les contrôles automatiques. Le huitième article de Gemma 4 E4B a été bloqué, parce que le modèle écrivait mal le nom du donépézil. L'orthographe est depuis rétablie par une règle, ce que ces chiffres ne mesurent pas.

Gemma 4 E4B est recommandé pour la qualité de sa langue, à ma lecture, et non parce qu'il aurait un meilleur score ici.

Les trois premiers essais ont servi à durcir les contrôles, les chiffres ne sont donc pas tous obtenus avec la même version du code.

### Fautes réelles relevées, devenues des contrôles

| Faute d'un modèle, sur une vraie étude | Contrôle ajouté |
|---|---|
| « agonistes du GLP-1 » traduit en arabe par « antagonistes » | terme strict, imposé puis vérifié |
| 526 patients devenus 52 en français et 72 en arabe, 59 devenus 95, écrits en lettres | nombres toujours en chiffres |
| « idées suicidaires » devenu « délires suicidaires » | terme strict |
| « gain d'au moins 15 lettres » devenu « une lettre ou plus » | petits nombres en lettres vérifiés |
| médiane traduite par moyenne | terme strict |
| « donezépile », « الدوميبتين » pour le donépézil | nom du médicament vérifié, écriture internationale rétablie |
| phrase restée en anglais, ou recopiée du résumé | langue et copie mesurées |

<!-- RESERVE -->

## 3. Contrôles automatiques

| Essai | Résultat |
|---|---|
| Fautes de nombres injectées dans trois articles fidèles, en trois langues : chiffre, virgule, signe, unité | **168 sur 168 repérées** |
| Phrases fidèles rejetées à tort | 0 sur 39 |
| Neuf familles de fautes, article entier | 27 sur 27 |
| Groupes échangés, protocole, rétractation, faux DOI ou NCT, chiffres arabes, consigne cachée, générique, biosimilaire, CAR-T | tous repérés |

Ces fautes ont été fabriquées par la personne qui a écrit les contrôles. Elles prouvent que le contrôle fait ce qu'il annonce, pas qu'il voit tout.

### Contrôle du sens

Qwen 3 Embedding 0.6B compare chaque phrase à sa preuve, puis chaque traduction à la phrase d'origine. Essai : la bonne preuve face à toutes les autres preuves **de la même étude**.

<!-- SENS -->

Il ne voit pas une négation ajoutée ni un mot précis mal traduit : les règles s'en chargent.
