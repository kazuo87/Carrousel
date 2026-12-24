# Changements

## 2.1.0, GENESIS ZERO

### Nouveau
- Politique « zéro dépense d'API », activée d'origine : quatre verrous, registre de chaque opération, export JSON et CSV.
- Rédaction sur l'ordinateur en français, anglais et arabe, avec un modèle local installé en un clic, licence et empreinte vérifiées.
- Dossier de preuves : chaque phrase d'un article est reliée à la phrase exacte du résumé, dans les trois langues.
- Contrôles ajoutés : groupes échangés, sens inversé, signe, portée, terminologie, médicament mal transcrit, nombre en lettres, copie, phrase restée en anglais.
- Contrôle du sens par un second modèle, distinct du rédacteur.
- Relecture de l'arabe par retraduction à l'aveugle ; phrases douteuses montrées en tête, avec le mot à vérifier.
- Une fiche composée avant l'installation d'un modèle peut être rédigée ensuite.
- Fiche factuelle trilingue quand aucun modèle n'est disponible.
- File de relecture : rien n'est publié sans votre accord.
- Tableau économique, relevé du matériel, essais de la méthode de classement, thème clair.
- Schéma de l'étude et graphique des rapports de risque, tracés à partir du résumé.

### Modifié
- Couvertures en 3D calculées sur l'ordinateur, à partir de la vraie molécule quand PubChem la donne. Les anciennes montraient des courbes et des séquences inventées.
- Le classement reconnaît la famille d'un médicament à son nom.
- Un plafond de 0 signifie zéro, partout.

### Corrigé
- Des missions peu prioritaires, dont la surveillance des rétractations, pouvaient attendre sans fin.
- Le type d'une étude n'est plus supposé : s'il n'est pas indiqué, il est « non établi ».
- L'inventaire du matériel garde ce qu'il a déjà mesuré quand l'ordinateur est occupé.
- Une couverture ne montre plus la molécule d'un comparateur.
- Une étude retenue par deux sujets pouvait être rédigée deux fois sur un ordinateur lent, et la seconde version perdue.
- La sauvegarde pouvait échouer si le moteur écrivait au même instant (défaut présent en 2.0). Elle est relue avant de remplacer la précédente.

### Limite connue
- Les articles sont des brouillons : une erreur de sens importante reste dans 24 % des versions anglaises, 33 % des françaises et 59 % des arabes (54 articles relus). Lisez avant de publier.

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
