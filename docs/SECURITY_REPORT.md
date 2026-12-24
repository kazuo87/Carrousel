# Sécurité

## Clés API

- Saisies dans les réglages, chiffrées par Windows (DPAPI, via `safeStorage`) avant toute écriture.
- Déchiffrées seulement dans le processus principal et transmises au moteur. L'interface reçoit « enregistrée », « absente » ou « illisible », jamais une valeur ni un fragment.
- Si le chiffrement du système est indisponible, la clé est refusée plutôt qu'écrite en clair.
- Jamais dans la base, les journaux, l'exécutable ou les archives. La recette cherche la clé d'essai dans tous les fichiers de données après usage.

## Isolation

| Mesure | Réglage |
|---|---|
| Interface | `contextIsolation`, `sandbox`, pas de Node, outils de développement coupés dans la version distribuée |
| Contenu | `default-src 'none'`, scripts et styles locaux seulement, aucun script en ligne |
| Réseau | toute requête de l'interface hors `genesis://` est coupée |
| Lectures | routes de la liste blanche, noms de fichiers vérifiés, chemins remontants refusés |
| Écritures | canal unique, origine de la fenêtre vérifiée, liste blanche, taille limitée |
| Liens externes | HTTPS, treize sites scientifiques ou de compte |
| Fichiers | dossiers et sauvegardes choisis par la boîte de dialogue du système, jamais par l'interface |
| Exécutable | fusibles Electron : pas de mode Node, pas d'inspecteur, archive vérifiée au chargement |

## Agents

- Un agent n'utilise que les outils de sa liste. Le contrôle est dans le moteur, pas dans la consigne.
- Aucun agent ne peut changer le code, ses droits, les réglages ou les plafonds : ces outils n'existent pas.
- Le texte d'un résumé est transmis comme donnée balisée. Même si une consigne cachée était suivie, l'article passerait par le contrôle des nombres, unités et citations.
- Une image générée est toujours étiquetée comme conceptuelle.

## Politique « zéro dépense »

Un appel facturable doit franchir quatre verrous indépendants, tous fermés par défaut :

1. tout fournisseur qui n'est pas déclaré gratuit est refusé, « facturation inconnue » comprise ;
2. les plafonds d'API valent zéro, et zéro veut dire zéro, quels que soient les montants des réglages ;
3. seules huit sources publiques et la boucle locale sont joignables ; les redirections sont contrôlées une à une et les jetons ne suivent jamais vers un autre hôte ;
4. les clés payantes restent dans le coffre : le moteur ne les reçoit pas.

Une valeur de réglage abîmée ou inconnue vaut « stricte ». Quitter cette politique demande un geste de l'utilisateur dans les réglages. Aucun agent n'en a le pouvoir.

Le moteur d'IA local n'écoute que sur `127.0.0.1`, derrière un jeton. Les modèles viennent d'adresses figées, avec empreinte vérifiée ; ces adresses ne sont ouvertes que pendant une installation demandée. Une consigne cachée dans un résumé est retirée du dossier, le modèle ne la voit pas et l'article part en relecture.

## Données envoyées à l'extérieur

| Destinataire | Contenu |
|---|---|
| NCBI | requêtes par sujet, identifiants d'articles ; adresse e-mail et clé seulement si vous les saisissez |
| ClinicalTrials.gov, Europe PMC, Crossref, PubChem, UniProt, PDB, openFDA | identifiants et noms de molécules |
| Hugging Face | téléchargement d'un modèle, seulement quand vous le demandez |
| Anthropic | rien en politique « zéro dépense » ; sinon, résumé public de l'étude et consignes, si une clé est enregistrée |
| OpenAI | description d'image, si vous activez ce choix |

L'application n'envoie aucune statistique d'usage et ne cherche pas de mise à jour.

## Limites connues

- **Exécutables non signés.** Windows SmartScreen affichera un avertissement. Une signature demande un certificat payant à votre nom. Comparez les empreintes avec `SHA256SUMS.txt`.
- DPAPI protège contre un autre compte ou une copie du disque, pas contre un logiciel malveillant exécuté sous votre compte.
- La base de données n'est pas chiffrée. Elle contient des publications publiques et vos réglages, dont l'adresse NCBI si vous l'avez saisie.
- `npm audit --omit=dev` : aucune vulnérabilité connue dans les dépendances livrées au moment du contrôle.

## À faire de votre côté

- **Révoquez la clé Anthropic visible sur une ancienne capture d'écran**, si ce n'est pas déjà fait, et créez-en une nouvelle.
- Votre adresse e-mail figure dans l'historique public de la branche utilisée par le téléphone. Elle n'est ni dans l'application, ni dans les archives livrées. La retirer demanderait de réécrire l'historique, ce que je n'ai pas fait sans votre accord.
