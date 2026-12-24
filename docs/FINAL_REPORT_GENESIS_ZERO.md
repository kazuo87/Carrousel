# GENESIS ZERO : rapport final

**L'application Windows tourne, rédige en trois langues avec un modèle installé sur l'ordinateur, et ne dépense rien.** Essayée sur l'exécutable compilé avec de vraies publications : 0 appel payant, 0 $.

**Ses articles sont des brouillons, pas des articles prêts à publier.** J'en ai relu 54, phrase par phrase : aucun chiffre inventé, aucun effet inversé, aucune citation fausse, mais une erreur de sens importante dans 24 % des versions anglaises, 33 % des françaises et 59 % des arabes. Les contrôles automatiques ne les voient pas toutes. La publication automatique est donc désactivée, et déconseillée.

Le seuil « aucune erreur critique » de la consigne est tenu si l'on parle de chiffres, de sens de l'effet et de citations. Il **ne l'est pas** si l'on compte les erreurs de sens ci-dessus.

## Ce qui fonctionne

| Exigence | État | Preuve |
|---|---|---|
| 0 $ d'API, texte et images | **oui**, par construction et par mesure | quatre verrous testés ; 0 appel payant sur l'exécutable avec vrai modèle et vraies sources |
| Rédaction locale FR, EN, AR | **oui, avec relecture obligatoire** | Gemma 4 E4B sur études réelles jamais vues ; erreurs de sens relevées, surtout en arabe |
| Aucune publication sans accord | **oui** | désactivée d'origine ; file « À relire » |
| Collecte toutes les 6 minutes | **oui** | continue même si la rédaction ou la relecture prend du retard |
| Huit civilisations, architecture, données conservées | **oui** | les 135 essais d'origine passent, dans le mode « nuage plafonné » qu'ils décrivent, avec un appel renommé dans l'un d'eux ; une vraie base 2.0 s'ouvre sans perte, après copie |
| Classement au moins égal à l'ancien | **oui**, sur un lot neuf | 0,83 contre 0,68 |
| Missions sans famine | **oui**, corrigé | essai dédié ; les huit civilisations travaillent dans l'exécutable |
| Mode dégradé honnête | **oui** | fiche factuelle annoncée comme telle |
| Windows : installeur, portable, fichier unique | **oui**, non signés | recette complète à chaque envoi, installation et désinstallation comprises |
| Sauvegarde fiable | **oui**, corrigée | 360 réussites sur 360 pendant que le moteur écrit ; 15 échecs sur 21 avant |

## Zero Cost Challenge

Sur l'application compilée, dans une machine Windows louée par GitHub (2 cœurs, 4 fils, 16 Go, sans carte graphique), avec les vrais modèles et les vraies publications. L'application télécharge et vérifie elle-même ses modèles.

| | Deux heures | Avec pannes |
|---|---|---|
| Cycles de six minutes | 20 | 10 |
| Articles écrits par le modèle local | 20 | 10 |
| Prêts à relire | 17 | 8 |
| Retenus pour un doute sur le sens | 3 | 2 |
| Doublons | 0 | 0 |
| Publiés sans accord | 0 | 0 |
| Appels payants, dépense d'API | 0, 0 $ | 0, 0 $ |
| Phrases réécrites, retirées | 34, 20 | 15, 13 |
| Pannes provoquées | aucune | moteur d'IA tué en pleine rédaction ; application tuée puis relancée |
| Reprise | sans objet | oui, dans les deux cas |

Un article demande environ quatre minutes : article maître 82 s, français 59 s, arabe 61 s, contrôle du sens 11 s, couverture 5 s. Énergie **estimée** : 22 Wh pour les vingt articles, soit environ 1,1 Wh chacun. 

Ces deux défis ont tourné sur la version `0067845`, antérieure aux dernières corrections.

### Sur la version livrée

Code `db4faa9`, retraduction de l'arabe active, dix cycles, mêmes pannes :

| | |
|---|---|
| Articles | 9 : 6 prêts à relire, 3 retenus pour un doute |
| Cycle sans article | 1, voulu : trois rédactions étaient déjà en file, l'application a seulement collecté |
| Reprise après arrêt du moteur d'IA, puis de l'application | oui, dans les deux cas |
| Doublons, publications sans accord, échecs d'enregistrement | 0, 0, 0 |
| Appels payants, dépense d'API | 0, 0 $ |
| Durée d'un article | environ 7 minutes sur cette machine : rédaction 134 s, français 89 s, arabe 101 s et retraduction 69 s, contrôle du sens 17 s, couverture 9 s |
| Énergie estimée | 17,9 Wh, soit environ 2 Wh par article |

Registre complet, opération par opération : [zero/ZERO_COST_LEDGER.csv](zero/ZERO_COST_LEDGER.csv) et `.json`.

Ce défi a servi : une première exécution avait perdu un article, parce que deux sujets avaient retenu la même étude pendant sa rédaction. Le défaut est corrigé et a son essai.

## Coût réel

| | |
|---|---|
| Dépense d'API constatée | **0 $, confirmée** par le registre et par les connexions vues de Windows |
| Coût local | temps de calcul mesuré ; énergie **estimée** à 9 W par cœur actif, jamais mesurée |
| Non mesuré | électricité réelle, usure, votre temps de relecture |
| Dépensé pour ce travail | 0 $ : machines d'essai gratuites du dépôt public |

Aucune économie n'est affichée comme un gain, et Genesis n'a aucune recette.

## Ce qui est simulé, ce qui n'est pas testé

- **Votre ordinateur** : aucun n'était relié. Vitesse, carte graphique et température chez vous sont inconnues. L'application les relève et choisit le modèle conseillé.
- **24 heures et 7 jours : NON EXÉCUTÉS.** L'observateur est fourni, voir [WINDOWS_RECIPE](WINDOWS_RECIPE.md).
- **Vérification indépendante des articles : aucune.** Toutes les notes de qualité sont les miennes, et je suis l'IA qui a écrit le code.
- **Claude** : non testé, pour ne rien dépenser.
- **Texte intégral** : non utilisé. Chaque article porte « Résumé uniquement ».
- **Images génératives** : non faites, faute de connaître votre carte graphique. Les couvertures sont calculées en 3D.
- Les pannes de disque, d'horloge et de réseau sont testées sur un moteur réel avec des sources simulées.

## Lots

| Lot | Livré |
|---|---|
| 0, audit | [GENESIS_ZERO_BASELINE](GENESIS_ZERO_BASELINE.md), point de retour `0c42219` |
| 1, coûts | gouverneur, registre exportable, relevé du matériel |
| 2, IA locale | llama.cpp embarqué, installation vérifiée, rédaction par étapes reprises après coupure |
| 3, science | dossier de preuves, contrôle phrase par phrase, terminologie, second modèle, retraduction de l'arabe |
| 4, mémoire | hypothèses, essais, réserve, échecs conservés, adoption par vous ; cache invalidé par la source |
| 5, images | rendu 3D, vraies molécules, schémas et graphiques |
| 6, arène | 250 notices, 62 dossiers distincts, 54 articles relus : [BENCHMARK_REPORT](BENCHMARK_REPORT.md) |
| 7, interface | tableau économique, relecture, thème clair ; testée sous Edge |
| 8, recette | défi sur l'exécutable, [WINDOWS_RECIPE](WINDOWS_RECIPE.md), [MANIFESTE](MANIFESTE_ZERO.md) |

## Risques qui restent

| Risque | Parade |
|---|---|
| **Erreur de sens que les contrôles ne voient pas** : un article sur quatre en anglais, un sur trois en français, plus d'un sur deux en arabe | relisez face au résumé d'origine, visible dans « Laboratoire des preuves » ; ne publiez pas l'arabe sans une personne qui le lit |
| Ordinateur lent : moins d'un article par cycle | la file attend, sans perte ; choisissez Gemma 4 E2B |
| Exécutables non signés | empreintes SHA-256 fournies |
| Annotations d'une seule source | faites noter quelques dizaines d'articles par une personne du métier |

## Différences avec le rapport précédent

- « Sans clé, extraits fidèles » : remplacé par des fiches factuelles, puis de vrais articles avec un modèle local.
- « La rédaction n'a pas été essayée en conditions réelles » : elle l'est désormais, avec un modèle local.
- Le classement annoncé à 0,88 valait pour un lot. Sur des lots tirés au sort, il était d'abord inférieur à l'ancien moteur ; il a été corrigé et remesuré.
- Les couvertures montraient des données inventées : retirées.

## De votre côté

1. Installez, puis téléchargez Gemma 4 E4B et Qwen 3 Embedding dans les réglages.
2. Relisez une dizaine d'articles avant d'autoriser quoi que ce soit.
3. Lancez la recette de 24 heures.
4. Révoquez l'ancienne clé Anthropic vue dans une capture, si ce n'est pas fait.
