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

### Première mesure sur des dossiers neufs

24 dossiers étaient réservés. L'un figure deux fois et un autre avait servi au réglage : restent **22 études jamais vues**. Intervalles à 95 % entre parenthèses.

| | Gemma 4 E4B | Gemma 4 E2B |
|---|---|---|
| Articles complets | 22 sur 22 (85 à 100 %) | 21 sur 22 (78 à 99 %) |
| Passés par tous les contrôles automatiques | 21 sur 22 (78 à 99 %) | 20 sur 22 (72 à 97 %) |
| Durée médiane d'un article | 222 s | 117 s |
| Durée au 95e centile | 427 s | 198 s |
| Vitesse d'écriture | 8 jetons par seconde | 17 jetons par seconde |
| Mémoire au plus | 5,5 Go | 2,8 Go |
| Appels payants | 0 | 0 |

### Relecture : ce que les contrôles n'ont pas vu

J'ai relu les 22 articles de Gemma 4 E4B phrase par phrase, dans les trois langues, face aux preuves. Une « erreur importante » trompe le lecteur sur un fait ou un terme clé.

| | Dossiers avec au moins une erreur importante |
|---|---|
| Anglais | **6 sur 22** (13 à 48 %) |
| Français | **7 sur 22** (16 à 53 %) |
| Arabe | **15 sur 22** (47 à 84 %) |
| Nombre inventé, effet inversé, groupes échangés, citation inexistante | 0 sur 22 (0 à 15 %) |

« Passé par tous les contrôles » ne veut donc pas dire « juste ». Exemples :

- un anti-LAG-3 présenté comme un inhibiteur de PD-1/L1 ;
- « au moins 10 paquets-années » devenu « 10 » ;
- « aucun effet indésirable **lié au produit** » devenu « aucun effet indésirable » ;
- « significativement » écrit sans test statistique dans la source ;
- en arabe, « non épidermoïde » rendu par « non toxique », et « significativement » par « beaucoup ».

La liste complète, dossier par dossier, est dans [zero/relecture-reserve.json](zero/relecture-reserve.json).

### Corrections, puis nouveau lot

Chaque faute a donné une règle ou un terme imposé, et un essai permanent. Rejouées sur les 1 884 phrases déjà produites, les règles nouvelles repèrent les 4 fautes de sens connues en anglais **sans aucune fausse alerte**, et corrigent 11 « significatif » abusifs. Une faute reste sans parade : l'hypertension de l'œil rendue en arabe par l'hypertension artérielle.

<!-- CONTROLE -->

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

Mesure sur les 24 dossiers réservés, seuils fixés avant sur les dossiers de réglage :

| Comparaison | Phrases justes signalées à tort | Paires fausses repérées |
|---|---|---|
| Preuve et phrase anglaise | 0 sur 196 | 725 sur 1 738 |
| Preuve et phrase française | 2 sur 196 | 866 sur 1 738 |
| Preuve et phrase arabe | 1 sur 196 | 858 sur 1 738 |
| Anglais et français | 5 sur 196 | 1 429 sur 1 494 |
| Anglais et arabe | 0 sur 196 | 1 077 sur 1 494 |

Il retrouve bien une phrase traduite au mauvais endroit. Il manque la moitié des phrases appuyées sur une mauvaise preuve de la même étude. Il n'a signalé aucune des erreurs importantes de l'anglais, et une au plus en arabe : ce contrôle compare des sujets, pas des mots.

Il ne voit pas une négation ajoutée ni un mot précis mal traduit : les règles s'en chargent.
