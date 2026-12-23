# Installer, sauvegarder, revenir en arrière

## Installer

**Version installée.** Lancez `CARROUSEL_GENESIS_Setup.exe`. Aucun droit d'administrateur ni Node.js n'est nécessaire. L'application n'étant pas signée, Windows peut afficher « Windows a protégé votre ordinateur » : « Informations complémentaires », puis « Exécuter quand même ».

**Version portable.** Décompressez `CARROUSEL_GENESIS_Portable.zip` où vous voulez, puis ouvrez `CARROUSEL_GENESIS.exe`. Ses données restent dans le dossier `GenesisData`, à côté.

**Vérifier un fichier**, dans PowerShell : `Get-FileHash .\CARROUSEL_GENESIS_Setup.exe`, à comparer avec `SHA256SUMS.txt`.

## Premier lancement

Genesis travaille tout de suite, sans clé, avec des extraits fidèles des résumés. Pour des articles rédigés en trois langues, enregistrez une clé Anthropic dans « Réglages ». Les plafonds sont de 5 $ par jour et 100 $ par mois ; vous pouvez les baisser avant de saisir la clé.

## Reprendre les articles du téléphone

1. Dans Termux : `cp -r ~/Carrousel/Carrousel/data ~/storage/shared/Download/carrousel-data` (après `termux-setup-storage`).
2. Copiez le dossier `carrousel-data` sur l'ordinateur.
3. « Réglages », « Reprendre un ancien dossier Carrousel… », choisissez ce dossier.

Le dossier est lu, jamais modifié. Le reprendre deux fois n'ajoute rien.

## Où sont les données

| Version | Dossier |
|---|---|
| Installée | `%APPDATA%\CARROUSEL GENESIS` |
| Portable | `GenesisData`, à côté de l'exécutable |

`moteur\genesis.db` contient les articles, les missions et l'atlas, `moteur\images` les illustrations, `vault.json` les clés chiffrées. Désinstaller ne supprime pas ce dossier.

## Sauvegarder et restaurer

« Réglages », « Sauvegarder la base… » fait une copie cohérente pendant le fonctionnement. Pour restaurer : fermez l'application, remplacez `moteur\genesis.db` par la copie, supprimez `genesis.db-wal` et `genesis.db-shm` s'ils existent, relancez. Avant chaque changement de format, Genesis copie aussi la base à côté d'elle (`genesis.db.v1.sauvegarde`).

## Revenir à la version d'origine

La version du téléphone n'a pas changé : branche `claude/scientific-carousel-bot-mqgc1a`, copie `backup/baseline-c108b30`. Pour l'interface classique dans l'application Windows, lancez l'exécutable avec la variable `GENESIS_UI=classic`.
