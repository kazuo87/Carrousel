# Rapport de migration

| | |
|---|---|
| Dépôt | kazuo87/Carrousel |
| Point de départ | branche `claude/scientific-carousel-bot-mqgc1a`, commit `c108b30` |
| Copie de sécurité | branche `backup/baseline-c108b30` |
| Branche de travail | `genesis/windows-migration` |
| Branche du téléphone | inchangée |

## Ce qui a été conservé

| Fonction d'origine | Dans Genesis |
|---|---|
| Collecte PubMed automatique | même client, étendu (MeSH, essais, corrections, exposants) |
| Un cycle toutes les 6 minutes | même planificateur, réglable |
| Huit sujets | identiques, activables un par un |
| 5 articles par sujet et par jour, 40 au total | identiques, tenus par un registre qui survit aux suppressions |
| Fuseau de Tunis | par défaut, réglable |
| Français, anglais, arabe de droite à gauche | menus et articles, langue enregistrée |
| Rédaction Anthropic | conservée, précédée d'une représentation vérifiée |
| Mode extractif | conservé, signalé dans chaque article |
| Illustrations SVG | mêmes, étiquetées comme conceptuelles |
| Tests | les 69 d'origine passent toujours, deux d'entre eux adaptés aux chemins Windows |
| Serveur, Docker, Termux | `npm start`, inchangé |
| Interface d'origine | lancée avec `GENESIS_UI=classic` |

## Passage des fichiers JSON à SQLite

- Les fichiers d'origine sont lus, jamais modifiés ; leur empreinte est comparée avant et après dans les essais.
- Articles, images, identifiants déjà vus, notices rejetées, rotation des sujets et quota du jour sont repris.
- Les totaux sont comparés dans la transaction. Un écart annule tout.
- Reprendre deux fois le même dossier n'ajoute rien.
- Un article repris porte la mention « non passé par le contrôle des preuves ».

**Non fait** : l'import des articles qui se trouvent sur votre téléphone. Je n'y ai pas accès. La procédure est dans `INSTALLATION.md`.

## Retour arrière

- Vers la version d'origine : sa branche et ses données n'ont pas bougé.
- Vers un format de base antérieur : copie `genesis.db.v<n>.sauvegarde` faite avant chaque changement.
- Une base créée par une version plus récente est refusée sans être touchée.

## Étapes

| Lot | Contenu | Commit |
|---|---|---|
| 0 | audit, sauvegarde, plan | `460e899` |
| 1 | application Windows équivalente | `98a23b7` |
| 2 à 5 | SQLite, civilisations, science, atlas | `46a2edc`, `12226c1` |
| 6 et 7 | système graphique, quinze vues | `7c3efc2` |
| 8 et 9 | essais, recette, documents | commits suivants |
