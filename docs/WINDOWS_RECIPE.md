# Recette Windows

## Premier démarrage, en cinq étapes

1. Lancez `CARROUSEL_GENESIS_Setup.exe` (ou décompressez la version portable). L'application n'est pas signée : Windows affiche « Windows a protégé votre ordinateur », puis « Informations complémentaires » et « Exécuter quand même ». Vérifiez d'abord le fichier : `Get-FileHash .\CARROUSEL_GENESIS_Setup.exe`, à comparer avec `SHA256SUMS.txt`.
2. Genesis collecte et compose des **fiches factuelles** tout de suite, sans modèle ni clé.
3. « Réglages », « Rédaction sur cet ordinateur » : téléchargez **Gemma 4 E4B** (4,3 Go) et **Qwen 3 Embedding** (0,6 Go). La taille, la mémoire nécessaire et la licence sont affichées avant. L'empreinte SHA-256 est vérifiée ; un fichier abîmé est effacé.
4. Dès le cycle suivant, Genesis rédige. Les articles arrivent dans « Carrousel scientifique », onglet **À relire**.
5. Publiez ou écartez. Rien n'est publié sans vous.

Il faut environ 8 Go d'espace libre et 16 Go de mémoire pour Gemma 4 E4B. Avec 8 Go de mémoire, choisissez Gemma 4 E2B (2,4 Go), moins sûr en arabe.

## Ce que l'application ne fait pas toute seule

- Elle ne télécharge aucun modèle sans votre clic.
- Elle ne démarre pas avec Windows et ne s'installe pas comme service.
- Elle ne contacte aucun service payant : « Contrôle des coûts » montre chaque destination jointe.

## Suspendre et reprendre

| Besoin | Où |
|---|---|
| Arrêter la rédaction, garder la collecte | Réglages, « Rédiger avec le modèle local » |
| Tout arrêter | Réglages, « Cycles automatiques » |
| Limiter la durée de calcul | Réglages, « Heures de calcul par jour » ; 0 veut dire aucune |
| Rédiger seulement sur secteur | Réglages, « Attendre le secteur pour rédiger » (activé) |

## Recette longue : 24 heures, 7 jours

**NON EXÉCUTÉE** : elle demande votre ordinateur allumé. L'observateur est fourni, dans le dossier d'installation :

```powershell
cd "$env:LOCALAPPDATA\Programs\carrousel-genesis\resources\outils"
powershell -ExecutionPolicy RemoteSigned -File .\recette-longue.ps1 -Heures 24
powershell -ExecutionPolicy RemoteSigned -File .\recette-longue.ps1 -Heures 168
```

Une fois par minute, sans droit d'administrateur, il note la mémoire, le processeur, le disque, la batterie et les connexions sortantes de l'application et du modèle. Il signale les mises en veille. Résultats dans « Documents\Recette GENESIS ». Il ne modifie rien et n'envoie rien. Désactivez la mise en veille pendant l'essai si vous voulez mesurer une vraie continuité.

À la fin, exportez le registre depuis « Contrôle des coûts », « Exporter le registre » : il contient chaque opération, sa durée, son coût et son état (confirmé, estimé, inconnu).

**À vérifier dans les résultats**

| Point | Attendu |
|---|---|
| `servicesPayantsJoints` | vide |
| Coût d'API au registre | 0, confirmé |
| `mesuresApplicationArretee` | 0 |
| Mémoire | stable d'un jour à l'autre, sans hausse continue |
| Articles | aucun doublon ; au plus un par cycle |

## Sauvegarder, revenir en arrière

« Réglages », « Sauvegarder la base… ». Au premier lancement, la base de la version précédente est copiée à côté (`genesis.db.v1.sauvegarde`) avant d'être convertie.

Pour revenir à la version précédente : fermez l'application, remettez cette copie sous le nom `genesis.db`, supprimez `genesis.db-wal` et `genesis.db-shm`, réinstallez l'ancienne version. Les articles créés depuis ne seront plus visibles dans l'ancienne version.

Pour enlever les modèles : « Réglages », « Supprimer ». Ils sont dans `ia-locale\modeles`, dans le dossier des données.

## Dépannage

| Message | Cause et remède |
|---|---|
| « aucun modèle installé, fiches factuelles seulement » | installez un modèle dans Réglages |
| Mission « attend l'ordinateur » | mémoire libre insuffisante, batterie, ou temps de calcul épuisé ; reprise automatique |
| « Pas assez d'espace libre » | la taille du modèle plus 1,5 Go sont exigés |
| Téléchargement interrompu | relancez : il reprend où il s'est arrêté |
| Carte graphique en défaut | Genesis repasse seul sur le processeur ; vous pouvez aussi la désactiver dans Réglages |
