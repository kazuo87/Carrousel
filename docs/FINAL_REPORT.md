# Rapport final

CARROUSEL GENESIS fonctionne sous Windows : installé, portable ou en un seul fichier, sans Node.js. Sur de vraies sources, l'exécutable a lu 72 publications PubMed et publié 3 articles, avec les huit civilisations actives.

**La rédaction par Claude n'a pas été essayée en conditions réelles**, faute de clé dans l'environnement de développement. C'est le principal point à vérifier chez vous.

## Où en est chaque exigence

| Exigence | État |
|---|---|
| Base fonctionnelle préservée | oui, 69 tests d'origine sur 69 |
| Migration Windows vérifiée | oui, à chaque envoi |
| Civilisations opérationnelles | oui, missions réelles, états déduits de l'activité |
| Agents avec de vraies missions | oui pour les bots ; agents IA essayés avec un modèle simulé |
| Science vérifiable | oui, chaque affirmation liée à sa phrase source |
| Interface originale et performante | quinze vues, 65 images/s, aucun coût au repos |
| Exécutables compilés et lancés | oui, sous Windows |
| Limites documentées | ci-dessous |

## Mesures principales

| | Ancien moteur | Genesis |
|---|---|---|
| Bons choix parmi les 5 premiers, vraies notices, à l'aveugle | 0,78 | 0,88 |
| Note du premier choix, sur 3 | 2,00 | 2,75 |
| Erreurs injectées repérées, trois langues | sans objet | 27 sur 27 |
| Tests automatiques | 69 | 135 |

Je n'attribue pas de note globale sur dix : une partie de ce qui la justifierait n'est pas mesurée.

## Limites

1. **Rédaction IA** : ni la qualité, ni le coût réel, ni la part d'articles bloqués à tort ne sont connus.
2. **Coût** : 5 $ par jour par défaut. Je *suppose* de l'ordre de 0,20 à 0,40 $ par article avec Claude Opus 5.5, soit 12 à 25 articles par jour sous ce plafond, pas 40. Au-delà, les missions attendent le lendemain. « Contrôle des coûts » donne le chiffre réel dès le premier article.
3. **Exécutables non signés** : Windows affichera un avertissement.
4. **Résumés seulement** : le texte intégral n'est pas lu, même en accès ouvert.
5. **Classement** : annoté par une seule personne, qui l'a conçu.
6. **Entités** : reconnues par l'indexation PubMed et les noms officiels. Une notice toute récente, pas encore indexée, enrichit peu l'atlas.
7. **EMA** absente : pas d'interface publique documentée.
8. **Messages techniques** du moteur (causes d'échec) en français seulement.
9. **Inspirations** : 102 références étudiées par des sources publiées. Les sites eux-mêmes n'ont pas pu être ouverts depuis l'environnement de développement.

## Choix faits pour vous, modifiables

| Choix | Valeur | Où le changer |
|---|---|---|
| Plafonds | 5 $ par jour, 100 $ par mois | Réglages |
| Modèle | Claude Opus 5.5, déjà utilisé | Réglages |
| Seconde relecture par IA | désactivée, elle coûte plus cher | Réglages |
| Fonctionnement en arrière-plan, ouverture au démarrage | désactivés | Réglages |
| Adresse e-mail pour le NCBI | vide | Réglages |

## À faire de votre côté

1. Révoquer la clé Anthropic visible sur une ancienne capture, puis en créer une nouvelle.
2. Installer Genesis, enregistrer la clé, lire les trois premiers articles et leur dépense.
3. Reprendre les articles du téléphone, si vous le souhaitez (`INSTALLATION.md`).

## Fichiers livrés

`CARROUSEL_GENESIS_Setup.exe`, `CARROUSEL_GENESIS_Portable.zip`, `CARROUSEL_GENESIS.exe`, `CARROUSEL_GENESIS_Source.zip` et `SHA256SUMS.txt` sont produits ensemble par la compilation Windows, dans l'artefact `CARROUSEL_GENESIS` de la [page des compilations](https://github.com/kazuo87/Carrousel/actions/workflows/desktop.yml). GitHub les conserve 90 jours. Les captures sur de vraies publications sont dans l'artefact `recette`.
