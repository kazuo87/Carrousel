# Changements

## 2.1.0, GENESIS ZERO

### Nouveau
- Politique « zéro dépense d'API », activée d'origine : quatre verrous, registre de chaque opération, export JSON et CSV.
- Rédaction sur l'ordinateur en français, anglais et arabe, avec un modèle local installé en un clic, licence et empreinte vérifiées.
- Dossier de preuves : chaque phrase d'un article est reliée à la phrase exacte du résumé, dans les trois langues.
- Contrôles ajoutés : groupes échangés, sens inversé, signe, portée, terminologie, médicament mal transcrit, nombre en lettres, copie, phrase restée en anglais.
- Contrôle du sens par un second modèle, distinct du rédacteur.
- Fiche factuelle trilingue quand aucun modèle n'est disponible.
- File de relecture : rien n'est publié sans votre accord.
- Tableau économique, relevé du matériel, essais de la méthode de classement, thème clair.
- Schéma de l'étude et graphique des rapports de risque, tracés à partir du résumé.

### Modifié
- Couvertures en 3D calculées sur l'ordinateur, à partir de la vraie molécule quand PubChem la donne. Les anciennes montraient des courbes et des séquences inventées.
- Le classement reconnaît la famille d'un médicament à son nom.
- Un plafond de 0 signifie zéro, partout.

## 2.0.0, CARROUSEL GENESIS

### Nouveau
- Application Windows : installeur, version portable, coffre des clés, fonctionnement en arrière-plan sur demande.
- Huit civilisations, dix-huit types de mission, reprise après arrêt brutal, annulation, pause.
- Plafonds de dépense par jour, mois, civilisation et mission, réservés avant chaque requête.
- Classement sur six critères expliqués ; antidoublon d'une même étude.
- Contrôle des preuves dans les trois langues ; revue humaine des articles bloqués.
- ClinicalTrials.gov, Europe PMC, Crossref, PubChem, UniProt, PDB, openFDA.
- Atlas des connaissances, comparaison de molécules, civilisations créées par l'utilisateur.
- Interface en quinze vues, recherche globale, français, anglais et arabe.
- Import des anciens articles, sauvegarde, migrations avec copie préalable.

### Corrigé
- Les exposants des résumés sont conservés : 10⁶ ne devient plus 106.
- Un article payé n'est plus jeté pour quelques caractères de trop.
- Effacer l'historique ne rend plus de places dans le quota du jour.
- Le modèle d'image par défaut retiré par OpenAI est remplacé.
- Deux vulnérabilités connues dans les dépendances.

### Modifié
- Le serveur écoute par défaut sur `127.0.0.1` ; `HOST=0.0.0.0` pour le réseau local. Docker garde l'ancien réglage.
- L'en-tête envoyé aux sources ne contient plus l'adresse du dépôt.

## 1.x

Bot Node.js trilingue, serveur web, Docker et Termux. Voir `docs/VERSION_SERVEUR.md`.
