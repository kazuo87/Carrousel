# CARROUSEL GENESIS

Application Windows de veille scientifique pharmaceutique. Huit « civilisations » de bots et d'agents IA lisent PubMed, classent les publications, vérifient les preuves, rédigent en français, anglais et arabe, illustrent et mémorisent.

![Accueil](docs/captures/genesis-fr.jpg)

## Installer

Téléchargez `CARROUSEL_GENESIS_Setup.exe` ou `CARROUSEL_GENESIS_Portable.zip`. Ni Node.js ni droits d'administrateur ne sont nécessaires. L'application n'est pas signée : Windows affichera un avertissement. Voir [INSTALLATION](docs/INSTALLATION.md).

Sans clé Anthropic, Genesis publie des extraits fidèles, gratuitement. Avec une clé, il rédige les articles sous des plafonds de dépense que vous fixez.

## Ce qu'il fait

- Un cycle toutes les 6 minutes, 8 sujets, 5 articles au plus par sujet et par jour.
- Chaque affirmation est liée à la phrase exacte du résumé. Un nombre ou une unité absents de la source bloquent la publication.
- Les rétractations sont cherchées dans PubMed, Europe PMC et Crossref, avant et après publication.
- Atlas des molécules, cibles, maladies et essais, chaque relation avec sa source et son statut.
- Vous pouvez fonder vos propres civilisations de veille.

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

[Architecture](docs/ARCHITECTURE_FINAL.md) · [Rapport final](docs/FINAL_REPORT.md) · [Validation scientifique](docs/SCIENTIFIC_VALIDATION.md) · [Sécurité](docs/SECURITY_REPORT.md) · [Performances](docs/PERFORMANCE_REPORT.md) · [Essais](docs/TEST_REPORT.md) · [Migration](docs/MIGRATION_REPORT.md) · [Système graphique](docs/DESIGN_SYSTEM.md) · [Inspirations](docs/INSPIRATION_MATRIX.md) · [Changements](CHANGELOG.md) · [Version serveur](docs/VERSION_SERVEUR.md)
