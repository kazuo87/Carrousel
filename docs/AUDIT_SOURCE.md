# AUDIT_SOURCE — état de Carrousel avant la migration

Date : 23/12/2026. Commit audité : `c108b30`. Méthode : lecture intégrale du code, exécution de la suite de tests
sous Linux et Windows, scripts de vérification ciblés. Chaque constat marqué « exécuté » a été reproduit.

## Identification du dépôt

| Élément | Valeur |
|---|---|
| Dépôt | `https://github.com/kazuo87/Carrousel` (public) |
| Branche d'origine | `claude/scientific-carousel-bot-mqgc1a`, utilisée par le téléphone, laissée intacte |
| Commit de référence | `c108b30`, identique en local et à distance, aucune modification locale |
| Sauvegarde | branche distante `backup/baseline-c108b30` |
| Branche de migration | `genesis/windows-migration` |
| Commits cités (`c108b30`, `d4496ab`, `3d8e864`, `549c994`, `8359eee`) | tous présents dans l'historique |

## Cartographie

41 fichiers suivis, environ 5 000 lignes, JavaScript ESM sans étape de compilation.

| Zone | Fichiers | Rôle |
|---|---|---|
| Moteur | `src/pubmed.js`, `topics.js`, `relevance.js`, `pipeline.js`, `scheduler.js`, `store.js` | collecte, classement, tour de génération, cadence, persistance |
| Génération | `src/generate/article.js`, `extractive.js`, `image.js`, `svg-art.js` | rédaction Claude, repli sans IA, illustrations |
| Exposition | `src/server.js`, `app.js`, `index.js`, `cli.js`, `config.js` | HTTP, SSE, assemblage, configuration |
| Interface | `public/index.html`, `app.js`, `styles.css` | carrousel trilingue |
| Tests | `test/*.test.js`, une fixture XML, un faux serveur E-utilities | 69 tests hors ligne |

## Dépendances

| Paquet | Version auditée | Constat |
|---|---|---|
| `@anthropic-ai/sdk` | 0.133.0 | conservé. La 1.x change de version d'API : montée à traiter séparément, avec clé réelle |
| `fast-xml-parser` | 5.11.2 → 5.12.1 | avis GHSA-474x-hrwr-fgx4 et GHSA-7cfw-w2rf-f3jc, corrigé |
| `zod` | 4.6.5 → 4.6.7 | avis GHSA-mrhx-c7xc-m3w5 (sévérité haute), corrigé |

## Constats

Gravité : **S1** fausse la science, la dépense ou les données ; **S2** fonction dégradée ; **S3** mineur.

| N° | Gravité | Constat | Preuve | Traitement |
|---|---|---|---|---|
| 1 | S1 | Les exposants sont supprimés à la lecture : `10<sup>6</sup> CFU/mL` devient `106 CFU/mL`, `10<sup>-9</sup> M` devient `10-9 M`. Ce texte altéré est ensuite envoyé à l'IA. | exécuté | LOT 4 |
| 2 | S1 | Aucune vérification du texte généré : ni chiffres, ni unités, ni cohérence entre langues. La fidélité repose uniquement sur la consigne donnée au modèle. | lecture | LOT 4 |
| 3 | S1 | Le quota est déduit de `articles.json`. Supprimer ce fichier remet le quota du jour à zéro et relance la dépense. Cette suppression avait été conseillée à l'utilisateur pendant l'assistance sur téléphone. | exécuté | LOT 2 |
| 4 | S1 | Aucune comptabilité des jetons ni plafond de dépense. Seul le quota d'articles limite le coût. | lecture | LOT 3 |
| 5 | S1 | Rétractations : exclues à la recherche et sur le titre, mais les liens `RetractionIn` ne sont pas lus et les articles déjà publiés ne sont jamais recontrôlés. | lecture | LOT 4 |
| 6 | S2 | Une page HTTP sur `0.0.0.0` par défaut : lecture sans authentification depuis le réseau local, et alerte du pare-feu sous Windows. | lecture | LOT 1 |
| 7 | S2 | Les chemins absolus ne sont masqués que s'ils sont de type POSIX : `C:\Users\…` apparaît dans `/api/status`. | exécuté | LOT 1 |
| 8 | S2 | Données et `.env` sont rangés à côté du code. Une fois installé sous Windows, ce dossier est en lecture seule. | lecture | LOT 1 |
| 9 | S2 | Écriture JSON par renommage : sous Windows, `rename` échoue si un antivirus ou un lecteur tient le fichier. | lecture | LOT 2 |
| 10 | S2 | Les substances (`ChemicalList`), numéros d'essai (`DataBankList`) et liens d'erratum de PubMed ne sont pas lus. | exécuté | LOT 4 |
| 11 | S2 | Score non borné et peu explicable (33,5 contre 10) : pas de niveau de preuve, pas de comparaison à l'archive. | exécuté | LOT 4 |
| 12 | S2 | L'illustration est tirée du numéro PMID et du thème : elle ne représente pas l'étude. Elle doit être étiquetée comme conceptuelle. | lecture | LOT 6 |
| 13 | S3 | Deux tests supposent des chemins Linux. | exécuté sous Windows | LOT 1 |
| 14 | S3 | Une adresse e-mail personnelle figure dans `.env.example`, dans un dépôt public. Elle avait été ajoutée à la demande de l'utilisateur. | lecture | retirée de la branche de migration |

## Sécurité et consommation d'API

- Aucun secret dans l'historique Git du dépôt.
- Une clé Anthropic a été visible dans une capture envoyée pendant l'assistance. Elle doit être révoquée. Elle n'est
  reproduite dans aucun fichier.
- Points solides à conserver : politique de sécurité du contenu stricte, échappement systématique, refus des chemins
  remontants, repli automatique sans IA, délais maximaux sur les requêtes.

## Matrice des fonctionnalités

| Fonction | Décision | Motif |
|---|---|---|
| Client PubMed, fenêtres de dates, pagination, limitation de débit | conserver, étendre | éprouvé en conditions réelles sur téléphone |
| 8 thématiques, rotation | conserver | exigence explicite |
| Quota de 5 par sujet et par jour | adapter | registre indépendant des articles |
| Cadence de 6 minutes sur grille fixe | conserver, adapter | gérer la veille Windows |
| Score de pertinence | conserver comme référence, remplacer | comparaison mesurée avant bascule |
| Rédaction trilingue Claude | adapter | représentation canonique puis langues, coût mesuré |
| Repli extractif | conserver | clairement signalé |
| Illustrations SVG | conserver, étiqueter | statut « illustration conceptuelle » |
| Persistance JSON | remplacer par SQLite | import vérifié, fichiers d'origine gardés |
| Serveur HTTP et interface classique | conserver | usage Linux, Docker et téléphone |
| Interface de bureau | créer | objet de la migration |

## Dépendances à Linux ou Termux

Aucune dans le moteur. À adapter : `HOST=0.0.0.0`, signaux `SIGTERM`, chemins des tests, masquage des chemins,
emplacement des données.
