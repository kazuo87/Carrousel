# Validation scientifique

## Ce que Genesis garantit, et ce qu'il ne garantit pas

Genesis vérifie qu'un article **dit ce que dit son résumé**. Il ne vérifie pas que l'étude est juste, et il ne lit pas le texte intégral. Chaque article l'indique.

## Classement

| Critère | Poids | Ce qui est regardé |
|---|---|---|
| Pertinence | 25 % | mots du sujet dans le titre, l'indexation, le résumé ; réduite si aucun médicament ni cible n'est nommé, ou si l'étude porte sur l'environnement ou l'élevage |
| Force de la preuve | 25 % | type d'étude, avec une échelle propre au préclinique |
| Nouveauté | 20 % | date d'indexation, annonce de nouveauté, distance à l'archive |
| Impact clinique | 15 % | phase, critères majeurs, portée réglementaire, poids de la maladie |
| Méthode | 10 % | effectif, randomisation, aveugle, statistiques, enregistrement |
| Originalité | 5 % | entités absentes de l'atlas |

Chaque note garde ses raisons, consultables dans le radar, y compris pour les publications écartées. Sont exclus d'office : publications rétractées, errata, protocoles sans résultat, actes de congrès, notices sans résumé.

### Comparaison avec l'ancien moteur, sur de vraies publications

Cinq lots, 250 notices réelles, 281 annotations à l'aveugle. Sur le dernier lot, jamais vu et mesuré une seule fois : 0,825 de bons choix dans les cinq premiers contre 0,675 pour l'ancien moteur, nDCG 0,826 contre 0,714. Deux lots tirés au sort avaient d'abord montré un Genesis moins bon ; le détail, les intervalles et les défauts trouvés sont dans [BENCHMARK_REPORT](BENCHMARK_REPORT.md).

L'annotation a été faite par l'IA qui a écrit le classement, sur le titre, la revue et le type de publication. Elle ne remplace pas l'avis de spécialistes. Les notes sont dans `src/genesis/science/annotations.json` ; `node test/arena/ranking.mjs` refait la comparaison.

L'application s'en sert aussi : la méthode de classement ne peut évoluer qu'en faisant mieux sur les lots d'essai sans rien perdre sur les lots réservés, et vous seul l'adoptez.

## D'une étude à un article, sans rien inventer

1. **Dossier de preuves**, par règles : type d'étude, phase, population, effectif, groupes, critère principal, résultats avec leurs unités et intervalles, sécurité, limites, financement, liens d'intérêts. Chaque élément est relié à sa phrase. Ce que le résumé ne dit pas reste `null` et s'affiche « non indiqué ».
2. **Article maître** en anglais, langue de la source. Chaque phrase déclare les preuves dont elle vient.
3. **Versions française et arabe**, phrase par phrase, avec une terminologie imposée.
4. Chaque phrase, dans chaque langue, est comparée à ses seules preuves. Fautive, elle est réécrite une fois avec le motif du refus. Encore fautive, elle est retirée des trois langues.
5. L'arabe est retraduit à l'aveugle vers l'anglais ; un mot médical perdu fait retraduire la phrase, puis la signale si le doute reste.
6. L'article entier est contrôlé, puis un second modèle compare le sens.
7. Trop de phrases perdues, modèle absent ou en échec : une **fiche factuelle** composée par règles, annoncée comme telle.

Tout part en relecture. Le modèle qui écrit ne valide jamais son propre travail.

### Ce qui est contrôlé phrase par phrase

Nombre absent, arrondi, unité changée ou perdue, signe inversé, effectif confondu avec une durée, valeur attribuée à l'autre groupe, groupe ajouté, résultat nul changé en effet ou l'inverse, sens inversé, causalité tirée d'une étude observationnelle, médicament absent ou mal nommé, terme scientifique changé (médiane, agoniste, espèce animale, insu…), nombre écrit en lettres, phrase restée en anglais, alphabets mêlés, reprise mot à mot du résumé.

Ajoutés après relecture de vrais articles : borne perdue (« au moins 10 »), qualificatif perdu (« lié au traitement », « par cohorte », suffixe d'un biosimilaire), classe de médicament ou type d'étude absents de la source, superlatif ajouté, chiffres d'un critère attribués à deux, « significatif » sans test statistique.

**Ces contrôles ne suffisent pas.** Sur 54 articles relus, une erreur de sens importante reste dans 24 % des versions anglaises, 33 % des françaises et 59 % des arabes : voir [BENCHMARK_REPORT](BENCHMARK_REPORT.md). Aucun article ne doit être publié sans être lu.

## Contrôle de l'article entier

Par règles, sans IA :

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

Depuis, une injection systématique fausse chaque nombre de ces articles, phrase par phrase : 168 fautes repérées sur 168, aucune des 39 phrases fidèles rejetée (`test/genesis/adversarial.test.js`). L'échantillon reste petit et écrit par la même personne que les règles.

Limites : un mot précis mal choisi, sans chiffre ni terme surveillé, peut passer. C'est la raison de la relecture humaine.

## Dates et identifiants

Quatre dates restent distinctes : publication, indexation dans PubMed, découverte par Genesis, dernière mise à jour. Une date incomplète reste incomplète. PMID, DOI, PMCID, NCT, CID et numéros UniProt sont conservés avec leur provenance.

## Atlas

« Attestée » : la relation vient de l'indexation, d'un registre ou d'une base. « Proposée » : elle est déduite d'une cooccurrence ou d'un nom, et reste une piste. La présence d'un médicament et d'une maladie dans la même étude n'est jamais présentée comme une efficacité.
