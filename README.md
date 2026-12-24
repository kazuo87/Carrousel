# CARROUSEL GENESIS

Application Windows de veille scientifique pharmaceutique. Huit « civilisations » de bots et d'agents IA lisent PubMed, classent les publications, vérifient les preuves, rédigent en français, anglais et arabe, illustrent et mémorisent.

![Accueil](docs/captures/genesis-fr.jpg)

## Installer

Téléchargez `CARROUSEL_GENESIS_Setup.exe` ou `CARROUSEL_GENESIS_Portable.zip`. Ni Node.js ni droits d'administrateur ne sont nécessaires. L'application n'est pas signée : Windows affichera un avertissement. Voir [INSTALLATION](docs/INSTALLATION.md).

**Aucune dépense d'API.** Genesis rédige sur votre ordinateur, avec un modèle gratuit que vous installez depuis les réglages. Sans modèle, il compose des fiches factuelles. Tout appel payant est refusé, sauf si vous changez vous-même de politique. Voir la [recette Windows](docs/WINDOWS_RECIPE.md).

## Ce qu'il fait

- Un cycle toutes les 6 minutes, 8 sujets. Les articles attendent votre relecture ; 5 publications au plus par sujet et par jour.
- Chaque affirmation est liée à la phrase exacte du résumé. Un nombre, un groupe ou un sens infidèle fait réécrire puis retirer la phrase.
- Les rétractations sont cherchées dans PubMed, Europe PMC et Crossref, avant et après publication.
- Atlas des molécules, cibles, maladies et essais, chaque relation avec sa source et son statut.
- Vous pouvez fonder vos propres civilisations de veille.

**Les articles sont des brouillons à relire.** Sur 54 relus, aucun chiffre inventé, mais une erreur de sens importante dans 24 % des versions anglaises, 33 % des françaises et 59 % des arabes. Voir [BENCHMARK_REPORT](docs/BENCHMARK_REPORT.md).

Genesis lit les résumés, pas le texte intégral. Il informe, il ne donne pas d'avis médical.

## Développer

```bash
npm install
npm test                      # essais du moteur
node test/e2e/ui.js           # contrôle de l'interface (Chromium)
npm run desktop               # application en développement
npx electron-builder --win    # exécutables, sous Windows
node test/e2e/dev-server.js   # interface dans un navigateur, sources simulées
```

## Documents

[Rapport GENESIS ZERO](docs/FINAL_REPORT_GENESIS_ZERO.md) · [Bancs d'essai](docs/BENCHMARK_REPORT.md) · [Recette Windows](docs/WINDOWS_RECIPE.md) · [Manifeste](docs/MANIFESTE_ZERO.md) · [Architecture](docs/ARCHITECTURE_FINAL.md) · [Rapport final](docs/FINAL_REPORT.md) · [Validation scientifique](docs/SCIENTIFIC_VALIDATION.md) · [Sécurité](docs/SECURITY_REPORT.md) · [Performances](docs/PERFORMANCE_REPORT.md) · [Essais](docs/TEST_REPORT.md) · [Migration](docs/MIGRATION_REPORT.md) · [Système graphique](docs/DESIGN_SYSTEM.md) · [Inspirations](docs/INSPIRATION_MATRIX.md) · [Changements](CHANGELOG.md) · [Version serveur](docs/VERSION_SERVEUR.md)
