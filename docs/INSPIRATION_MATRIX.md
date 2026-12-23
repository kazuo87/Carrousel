# INSPIRATION_MATRIX — étude individuelle des références

102 références, consultées le 23/12/2026 par recherche web.

**Limite à connaître.** Les sites n'étaient pas accessibles depuis la session de développement : ils n'ont pas été vus. Les identités visuelles, palettes et animations ne sont rapportées que lorsqu'une source écrite les décrit. Les autres champs portent « non établi ». Aucun algorithme propriétaire n'est présenté comme connu ou reproduit.

Confiance : **élevé** = plusieurs sources officielles ou publications, **moyen** = sources partielles, **faible** = indices secondaires.

## Synthèse

| Famille | Références | Élevé | Moyen | Faible |
|---|---|---|---|---|
| Neurotechnologies | 17 | 7 | 8 | 2 |
| Intelligence biologique et pharmaceutique | 12 | 3 | 9 | 0 |
| Intelligence scientifique autonome | 8 | 1 | 6 | 1 |
| Fusion nucléaire | 5 | 2 | 3 | 0 |
| Robotique et intelligence autonome | 5 | 2 | 3 | 0 |
| Informatique quantique | 5 | 3 | 2 | 0 |
| Industrie spatiale | 5 | 2 | 3 | 0 |
| Exploration et intelligence environnementale | 5 | 1 | 4 | 0 |
| Intelligence opérationnelle et UX | 4 | 1 | 2 | 1 |
| Technologies créatives et graphiques | 24 | 16 | 8 | 0 |
| Standards et bibliothèques | 12 | 10 | 2 | 0 |

## Décisions prises pour Genesis

| Sujet | Décision | Origine |
|---|---|---|
| Ontologie | objets, liens et actions typés, écriture par transaction validée et horodatée, index de lecture séparé | Palantir Foundry (documentation publique) |
| Orchestration | un orchestrateur, des agents au périmètre étroit, des contrôles avant diffusion | IQVIA |
| Fiches | chaque note accompagnée de son argumentaire, historique daté, désaccord consultable | Transfermarkt |
| Graphe | perspectives métier sur un même graphe, style calculé par règles | Neo4j Bloom |
| Rendu | Canvas 2D, SVG et CSS. Disposition par forces écrite pour le projet | principes publiés par D3 |
| Animations | API Web Animations et boucle unique qui respecte la préférence de mouvement réduit | principes GSAP, sans la bibliothèque |

**Bibliothèques évaluées et non embarquées** : Three.js (MIT, environ 600 Ko minifiés, aucune vue ne l'exige), Apache ECharts (Apache-2.0, environ 900 Ko complet), GSAP (licence non libre), Blueprint (impose React), composants Neo4j (GPL). L'interface n'a donc aucune dépendance d'exécution. Playwright est utilisé pour les essais.

## Neurotechnologies

### Neuralink

Implant intracortical N1 posé par le robot R1. Premier produit : Telepathy, contrôle d'un curseur par la pensée pour des personnes paralysées. L'implant est expérimental, sans autorisation commerciale de la FDA selon les sources trouvées. Site : https://neuralink.com/. Confiance : **élevé**.

- **Identité visuelle.** Langage visuel conçu en 2020 par le studio Play, logo antérieur conservé. Référence : les manuels de science (Principles of Neural Science). Typographies : Tiempos (serif principale), Untitled Sans (secondaire), DIN (intertitres et boutons de navigation). Palette restreinte et sourde, avec de petites touches du spectre ; codes couleur : non établi. État actuel de l'identité : non établi.
- **Composition et navigation.** Selon la presse design : mise en page par blocs de couleur qui distinguent les parcours, titre accompagné d'une onde colorée stylisée sur fond gris, pages d'explication mêlant schémas scientifiques, photographies médicales et maquettes produit. Animations et interactions du site : non établi.
- **Représentation des données.** Illustrations scientifiques de type manuel dans le site et l'application. Performance exprimée par un nombre unique, en bits par seconde, sur la tâche de grille Webgrid, jouable publiquement sur le site. Valeurs publiées par l'entreprise : 4,6 puis 8,0 et 11,32 bits/s.
- **Architecture et principes publiés.** Musk et Neuralink, « An Integrated Brain-Machine Interface Platform With Thousands of Channels », JMIR 2019 : jusqu'à 3 072 électrodes sur 96 fils, détection de potentiels d'action en ligne à faible latence. Un billet de l'entreprise (2026) décrit un préentraînement auto-supervisé sur 50 000 heures de signaux ; architecture détaillée : non établi. Le débit atteint dérive des travaux sur les prothèses clavier (Nuyujukian et al., IEEE TBME 2015).
- **Transférable.** Rendre une science difficile lisible par les codes du manuel : planche annotée, serif de lecture, sans-serif d'interface. Donner un indicateur unique, reproductible et testable par l'utilisateur.
- **Limites.** Site non consulté directement : identité décrite par la presse design de 2021. Le nombre de fils varie selon les sources secondaires. Performances publiées par l'entreprise. Le document JMIR est un livre blanc.
- **Proposition pour Genesis.** Visualis produit des « planches annotées » : une illustration SVG par article, avec repères numérotés et légende tirée des champs réels de la notice (cible, molécule, population, critère). Étendre src/generate/svg-art.js avec une couche de repères et une légende HTML trilingue. Serif libre de droits pour la lecture, sans-serif pour les commandes. Dessins et polices propres à Genesis.
- **Validation.** Sur 50 articles de test, 100 % des légendes correspondent à un terme présent dans la notice source. Aucun chevauchement de repères à 1280 et 1920 px. Contraste d'au moins 4,5:1 pour tout texte. Rendu correct en arabe (RTL).
- **Sources.** [1](https://play.studio/work/neuralink), [2](https://www.designweek.co.uk/issues/4-10-january-2021/neuralink-elon-musk-identity/), [3](https://www.itsnicethat.com/news/play-neuralink-visual-identity-graphic-design-220121), [4](https://fontsinuse.com/uses/37643/neuralink), [5](https://www.jmir.org/2019/10/e16194), [6](https://neuralink.com/webgrid/)

### Synchron

Interface cerveau-ordinateur endovasculaire. Le Stentrode est introduit par la veine jugulaire et lit l'intention motrice depuis un vaisseau. Étude COMMAND : six patients, pas d'événement indésirable grave lié au dispositif touchant le cerveau ou les vaisseaux à 12 mois. Dispositif non approuvé à la vente. Site : https://synchron.com/. Confiance : **moyen**.

- **Identité visuelle.** Signature verbale « Still you. ». Discours centré sur l'autonomie de la personne (agency, freedom, flourishing). Typographie, couleurs, agence : non établi.
- **Composition et navigation.** Rubriques repérées par leurs adresses : Technology, Research, News, About, Careers, Join our study. Composition, interactions et animations : non établi. Côté produit : sélection et clic pilotés par l'intention motrice, intégration au protocole BCI HID d'Apple.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Étude SWITCH, JAMA Neurology 2023 (80(3):270-278) : largeur de bande moyenne de 233 Hz, stable chez quatre patients, au moins cinq types de mouvements tentés décodés hors ligne. Chiral, modèle de fondation annoncé en mars 2025 avec NVIDIA Holoscan, est une feuille de route ; résultats : non établi.
- **Transférable.** Piloter une application complète avec très peu de commandes fiables. Placer la personne, et non la machine, au centre du discours. Dire clairement qu'une activité est en pause et pourquoi.
- **Limites.** La presse rapporte en novembre 2026 une pause des essais du Stentrode de deuxième génération, liée à une performance du câble. Un titre d'actualité de synchron.com évoque au contraire des résultats positifs d'un essai pivot ; une recherche ciblée ne l'a pas confirmé. Identité graphique non documentée.
- **Proposition pour Genesis.** Mode « commandes minimales » dans Genesis : toute l'application utilisable avec cinq touches (suivant, précédent, ouvrir, retour, action). Ordre de focus logique, focus très visible, balayage automatique optionnel. Chaque civilisation affiche un état franc : active, en attente, en pause, arrêtée, avec cause et heure tirées du planificateur (quota atteint, clé refusée, réseau).
- **Validation.** Les 10 tâches principales sont réalisables sans souris, chacune en moins de 15 appuis. Aucun piège de focus. Dans les tests, 100 % des pauses affichent une cause issue d'un événement réel du planificateur.
- **Sources.** [1](https://synchron.com/), [2](https://synchron.com/technology), [3](https://synchron.com/about), [4](https://businesswire.com/news/home/20240930433219/en), [5](https://pubmed.ncbi.nlm.nih.gov/36622685/), [6](https://www.fiercebiotech.com/medtech/synchron-and-nvidia-set-sights-ai-model-trained-direct-brain-activity)

### Precision Neuroscience

Layer 7 Cortical Interface : film souple de 1 024 électrodes posé à la surface du cortex, sans pénétrer le tissu. Autorisation FDA 510(k) en avril 2025 pour une implantation de 30 jours au plus. Le système sans fil complet reste en développement. Site : https://www.precisionneuro.io/. Confiance : **élevé**.

- **Identité visuelle.** Étude de cas de l'agence Red Antler : rendus immersifs, photographies centrées sur les personnes, palette inspirée de la technologie, ton avancé mais chaleureux. Demande de marque d'octobre 2025 : mot « Precision » à droite d'une matrice de points formant un P. Typographie et codes couleur : non établi.
- **Composition et navigation.** Rubriques repérées : Our Technology, For Clinicians, Our Vision, News & Insights, Videos. Red Antler cite l'UX, le design visuel et l'ingénierie dans sa mission. Interactions et animations : non établi.
- **Représentation des données.** Vidéo publiée par MIT Technology Review : un point par électrode, rouge et orange pour les tensions hautes, bleu et violet pour les basses, ralentie 20 fois pendant qu'un patient récite des nombres.
- **Architecture et principes publiés.** « Minimally invasive implantation of scalable high-density cortical microelectrode arrays for multimodal neural decoding and stimulation », Nature Biomedical Engineering 2025 : conception, validation préclinique et premières poses chez l'humain, décodage sensoriel et moteur. Détail des décodeurs : non établi.
- **Transférable.** Une matrice dense de points où chaque point est une mesure réelle. Le ralenti explicite, qui rend lisible un phénomène trop rapide.
- **Limites.** L'étude de cas Red Antler nomme seulement « Precision » ; l'attribution est très probable, car elle décrit une interface cerveau-ordinateur. Site non consulté directement. L'échelle bleu-violet-rouge n'est pas idéale pour les daltoniens.
- **Proposition pour Genesis.** « Nappe de lecture » de Discovery : grille Canvas de 32 × 32 points. Chaque point est une notice PubMed réellement lue ; sa luminance traduit le score de src/relevance.js. Survol ou focus : PMID, titre, décomposition du score. Relecture d'un tour au ralenti, avec facteur affiché. Échelle de couleurs perceptuellement uniforme.
- **Validation.** 100 % des points renvoient à un PMID enregistré ; une grille sans donnée reste vide. Rendu à 60 images/s avec 1 024 points sur la machine cible. L'ordre des scores reste lisible en simulation de deutéranopie.
- **Sources.** [1](https://www.precisionneuro.io/), [2](https://www.precisionneuro.io/our-technology), [3](https://www.redantler.com/work/precision), [4](https://trademarks.justia.com/994/26/precision-99426734.html), [5](https://www.globenewswire.com/news-release/2025/04/17/3063418/0/en/Precision-Neuroscience-Receives-FDA-Clearance-for-High-Resolution-Cortical-Electrode-Array.html), [6](https://www.technologyreview.com/2024/08/09/1095969/video-what-happens-when-we-think/amp/)

### Paradromics

Connexus : interface intracorticale entièrement implantable à 421 microélectrodes par module. Étude clinique Connect-One sur la restauration de la parole, autorisée par la FDA (IDE). Premier implant de l'étude à University of Michigan Health. Site : https://paradromics.com/. Confiance : **élevé**.

- **Identité visuelle.** Identité de Lee Waters, Maven Creative (étude de cas de février 2026). Symbole : un cercle pour le neurone dans un cadre carré pour l'interface technologique. Dégradés lumineux. Typographie et codes couleur : non établi.
- **Composition et navigation.** Système annoncé : ondes cérébrales 3D, portails animés, dégradés. Deux outils Three.js sur mesure : un générateur de champ de neurones à partir d'images et un moteur de dégradés animés en forme d'ondes. Navigation du site : non établi.
- **Représentation des données.** Performance donnée en bits par seconde, toujours avec la latence : plus de 200 bits/s avec 56 ms, plus de 100 bits/s avec 11 ms.
- **Architecture et principes publiés.** « SONIC: A Benchmarking Paradigm for Brain-Computer Interfaces », bioRxiv, 10.1101/2025.09.30.679683. Principe : le système est un canal bruité ; on envoie des stimuli connus, on compare les stimuli prédits, on calcule l'information mutuelle. Essais précliniques chez le mouton.
- **Transférable.** Évaluer une chaîne entière avec des entrées connues, exprimer le résultat en information transmise et ne jamais séparer ce chiffre de la latence.
- **Limites.** Référentiel conçu par l'entreprise elle-même, sur des moutons. Elle précise que le score ne se généralise pas directement à d'autres usages. Prépublication. Les ondes de marque sont décoratives : ne pas les imiter dans Genesis.
- **Proposition pour Genesis.** Banc d'essai interne de Veritas : injecter un corpus synthétique étiqueté (sujet, type d'étude, niveau de preuve) dans la chaîne collecte-classement-vérification. Calculer la matrice de confusion, l'information mutuelle en bits par notice et la latence p50/p95. Afficher les deux chiffres ensemble dans la vue Council, avec la version du corpus.
- **Validation.** Tests unitaires de l'information mutuelle sur trois matrices de référence (parfaite, aléatoire, partielle), écart inférieur à 1e-6. Résultat reproductible à graine égale. L'interface refuse d'afficher le débit si la latence manque.
- **Sources.** [1](https://paradromics.com/connexus/), [2](https://www.mavencreative.com/work/paradromics), [3](https://contra.com/p/LXkMQMos-paradromics-brandy-identity), [4](https://www.paradromics.com/blog/bci-benchmarking), [5](https://sciety.org/articles/activity/10.1101/2025.09.30.679683), [6](https://paradromics.com/wp-content/uploads/2026/01/SfN2025_SONIC_Paradromics_FINAL-1-1.pdf)

### Blackrock Neurotech

Fabricant de l'Utah Array, aussi appelé NeuroPort, et de systèmes d'enregistrement neuronal. MoveAgain, dispositif à venir, a reçu une désignation Breakthrough de la FDA en 2021. Neuralace, puce souple à structure de dentelle de plus de 10 000 canaux, a été dévoilée en 2022. Site : https://blackrockneurotech.com/. Confiance : **élevé**.

- **Identité visuelle.** Site conçu par eDesign Interactive, avec l'idée d'un déplacement dans le cerveau et ses réseaux. Typographie et couleurs : non établi.
- **Composition et navigation.** Selon l'agence : animation d'accueil qui imite des motifs de neurones, fond WebGL piloté par le curseur, effets d'ondes cérébrales. L'accessibilité était un objectif déclaré. Chaque animation représentait 3 000 à 4 000 lignes de JavaScript. Navigation : non établi.
- **Représentation des données.** La suite logicielle Central propose un panneau de potentiels d'action (Spike Panel) et un raster. Chaque unité triée a sa couleur ; les couleurs par défaut sont modifiables pour les daltoniens depuis la version 7.7.0.
- **Architecture et principes publiés.** La documentation de Central nomme trois méthodes de tri en ligne : Hoops, K-means PCA et Manual PCA. Ce sont des méthodes documentées, sans détail d'implémentation.
- **Transférable.** Le raster : une ligne par source, un trait par événement, lecture immédiate des rythmes et des silences. La couleur réglable par l'utilisateur. Le rappel qu'un fond WebGL coûte cher en code et en ressources.
- **Limites.** Aucun lien avec BlackRock Investments. Dans Central, le changement de couleurs passe par le Registre Windows, un parcours à ne pas reproduire. État actuel de Neuralace : non établi. Descriptions du site fournies par l'agence.
- **Proposition pour Genesis.** « Raster des missions » : une ligne par agent, regroupée par civilisation ; un trait par événement réel reçu du flux SSE (collecte, rejet, preuve, rédaction, erreur). Canvas 2D, zoom temporel de 1 min à 24 h, clic vers le journal. Trois palettes, dont deux adaptées aux daltonismes, réglables dans les préférences de l'application.
- **Validation.** Le nombre de traits est égal au nombre d'événements journalisés sur la période testée. 10 000 événements affichés à 60 images/s, CPU moyen inférieur à 5 % au repos. Changement de palette sans redémarrage.
- **Sources.** [1](https://blackrockneurotech.com/faq/), [2](https://edesigninteractive.com/portfolio/blackrock-neurotech), [3](https://edesigninteractive.com/blog/web-launch-blackrock-neurotech), [4](https://support.blackrockneurotech.com/portal/en/kb/articles/central-color-blindness), [5](https://blackrockneurotech.com/products/software/), [6](https://blackrockneurotech.com/blackrock-neurotech-reveals-neuralace-10000-channel-next-gen-bci/)

### Science Corporation

Entreprise fondée par Max Hodak, ancien président de Neuralink. PRIMA, implant rétinien photovoltaïque, a obtenu l'approbation européenne en juillet 2026. Interface biohybride à neurones cultivés, encore au stade de recherche. Outils d'ingénierie neuronale : protocole Synapse et application Nexus. Site : https://science.xyz/. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Rubriques repérées : technologies, actualités, documentation, entreprise. Animation 3D du concept biohybride réalisée avec XVIVO, conçue sans script fixe pour servir plusieurs récits. Composition et interactions du site : non établi.
- **Représentation des données.** Dans Synapse, une chaîne de signal est un graphe orienté acyclique de nœuds : acquisition, traitement, enregistrement. Des « Taps » permettent d'observer le flux à l'entrée ou à la sortie de chaque nœud. Configuration en ligne de commande ou graphique dans Nexus.
- **Architecture et principes publiés.** Documentation publique de Synapse : plan de contrôle gRPC, flux séparé, états arrêté, initialisation, en marche, validation du graphe avant démarrage, dépôts GitHub publics. PRIMA : étude publiée dans le New England Journal of Medicine en 2025 (38 participants, 32 évalués à 12 mois).
- **Transférable.** Le graphe de traitement est à la fois la configuration exécutée et l'image montrée. On peut poser une sonde sur n'importe quel nœud. Commande et données sont séparées.
- **Limites.** Nom très générique : distinguer de la revue Science. Les sources divergent sur le transport des flux de Synapse (ZeroMQ ou UDP). L'étude PRIMA est à un seul bras, sans groupe témoin. Le biohybride n'est approuvé par aucun régulateur.
- **Proposition pour Genesis.** « Chaîne vivante » : décrire la chaîne de src/pipeline.js en JSON validé par Zod (nœuds typés, liens, budgets), refuser tout cycle, puis dessiner ce même objet en SVG. Un clic sur un nœud ouvre une sonde montrant les 20 dernières notices entrées, sorties et rejetées avec leur motif. États affichés : arrêté, initialisation, en marche, erreur. Code et protocole propres à Genesis.
- **Validation.** Pour chaque nœud, entrées = sorties + rejets + en cours, vérifié par test. Un graphe cyclique ou mal typé est refusé au démarrage. L'ouverture d'une sonde ajoute moins de 5 % au temps d'un tour.
- **Sources.** [1](https://science.xyz/), [2](https://science.xyz/technologies/synapse/), [3](https://science.xyz/docs/d/synapse/concepts), [4](https://github.com/sciencecorp/synapse-api), [5](https://science.xyz/technologies/biohybrid/), [6](https://xvivo.com/examples/science-biohybrid-animation/)

### INBRAIN Neuroelectronics

Entreprise de Barcelone, issue de l'ICN2, qui développe des interfaces neuronales en graphène. Première utilisation chez l'humain en septembre 2024 à Manchester. Recrutement de l'étude terminé en avril 2026 : dix patients recrutés, huit opérés. Site : https://inbrain-neuroelectronics.com/. Confiance : **moyen**.

- **Identité visuelle.** Crédit en pied de page du site : design Units, développement iGenève. Typographie, couleurs, logo : non établi.
- **Composition et navigation.** Rubriques repérées : accueil, INNERVIA, publications, équipe, science et technologie. Interactions et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** « Nanoporous graphene-based thin-film microelectrodes for in vivo high-resolution neural recording and stimulation », Nature Nanotechnology 2024, 10.1038/s41565-023-01570-5 : microélectrodes de 25 µm, faible impédance, enregistrement des potentiels de champ et de l'activité multi-unitaire chez le rongeur. La couche d'IA de l'entreprise est propriétaire : non établi.
- **Transférable.** Observer un même phénomène à plusieurs échelles, du champ global à l'unité. Lire et moduler avec la même interface, donc relier observation et action.
- **Limites.** Résultats cliniques complets non trouvés ; sécurité rapportée par l'entreprise et ses partenaires. Identité graphique non documentée au-delà du crédit de design.
- **Proposition pour Genesis.** Zoom sémantique du graphe de Mnemosyne en trois niveaux : classes thérapeutiques, puis médicaments et cibles, puis publications avec PMID et niveau de preuve. Chaque niveau charge ses données à la demande. Les agrégats affichent l'effectif réel ; un clic descend jusqu'à la preuve.
- **Validation.** Au plus 150 nœuds dessinés par niveau. Changement de niveau en moins de 200 ms sur 5 000 publications. Chaque agrégat est égal au nombre d'éléments du niveau inférieur. Toute relation mène à au moins un PMID.
- **Sources.** [1](https://inbrain-neuroelectronics.com/), [2](https://inbrain-neuroelectronics.com/publication/), [3](https://inbrain-neuroelectronics.com/team/265/), [4](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11026161/), [5](https://www.manchester.ac.uk/about/news/inbrain-neuroelectronics-announces-worlds-first-human-graphene-based-brain-computer-interface-procedure/), [6](https://www.businesswire.com/news/home/20260420000990/en/INBRAIN-Neuroelectronics-Completes-Enrolment-of-Worlds-First-in-Human-Study-of-Graphene-Neural-Interfaces-for-Brain-Decoding-Mapping)

### CorTec / Brain Interchange

CorTec GmbH, Fribourg-en-Brisgau. Brain Interchange est un implant sans pile, en boucle fermée, qui enregistre et stimule. Première implantation humaine en juillet 2025 à UW Medicine (Seattle), dans une étude sur la récupération après AVC. Dispositif expérimental. Site : https://cortec-neuro.com/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Rubriques repérées : BCI, Brain Interchange, CDMO, plateforme d'implant, actualités. Composition, interactions et animations : non établi.
- **Représentation des données.** Une interface graphique accompagne le système pour programmer la stimulation, lire l'état et recevoir les données. Son aspect : non établi.
- **Architecture et principes publiés.** OMNI-BIC, IEEE/EMBS NER 2023 : microservices gRPC à la place d'API liées à une DLL, pour réutiliser le code entre dispositifs. Cho et al., IEEE TNSRE 2024 (10.1109/TNSRE.2024.3459801) : stimulation déclenchée sur la phase du signal, testée sur banc et chez l'humain. L'entreprise annonce une latence de boucle de 25 ms au plus et des API C/C++, Python et MATLAB.
- **Transférable.** Un contrat d'interface stable qui rend les composants interchangeables. Une boucle mesurer-décider-agir avec latence bornée et état lisible.
- **Limites.** Identité visuelle non documentée. Ne pas confondre avec Cortechs.ai (imagerie cérébrale). Résultats cliniques très préliminaires, issus d'annonces.
- **Proposition pour Genesis.** Contrat commun à tous les agents Genesis : observer, décider, agir, annuler, rendre compte. Messages validés par Zod, échéance par étape, signal de vie périodique, exécution dans des processus utilitaires Electron séparés. Le superviseur Council arrête un agent muet et relance la mission depuis son dernier point d'enregistrement.
- **Validation.** Annulation effective en moins de 1 s dans 100 essais. L'arrêt brutal d'un agent n'interrompt aucune autre civilisation. Reprise sans doublon d'article. Un agent fictif conforme au contrat s'intègre sans modifier le superviseur.
- **Sources.** [1](https://cortec-neuro.com/), [2](https://cortec-neuro.com/bci/brain-interchange), [3](https://cortec-neuro.com/news/a-software-interface-for-developing-next-generation-neurotherapies), [4](https://www.authorea.com/users/687090/articles/680028-open-mind-neuromodulation-interface-for-the-cortec-brain-interchange-omni-bic-an-investigational-distributed-research-platform-for-next-generation-clinical-neuromodulation-research), [5](https://pubmed.ncbi.nlm.nih.gov/39264785/), [6](https://newsroom.uw.edu/news-releases/implant-may-help-brain-rewire-after-stroke)

### NeuroXess

NeuroXess (脑虎科技), Shanghai, créée en 2021. Interfaces souples posées à la surface du cortex, système implantable sans fil « Triple-F » et système d'exploitation XessOS. En juillet 2026, la presse chinoise annonce l'entrée du système dans la procédure spéciale d'examen des dispositifs innovants. Site : https://en.neuroxess.com/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Rubriques repérées : About, Clinical Trials, produits de recherche, News, Join Us ; versions chinoise et anglaise. Composition, interactions et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** « Real-time decoding of full-spectrum Chinese using brain-computer interface », Science Advances, novembre 2025 : grille ECoG souple de 256 canaux, décodeur à deux flux (syllabe et ton), combinaison en caractères candidats, puis modèle de langue. L'entreprise cite 71,2 % sur 394 syllabes et 65 ms par syllabe.
- **Transférable.** Séparer deux flux indépendants, puis les recombiner avec leurs probabilités avant l'étape de langue. L'incertitude reste visible jusqu'à la fin.
- **Limites.** Résultats sur une seule participante. Les sources divergent sur le fondateur principal : Peng Lei ou Tao Hu. Peng Lei a ensuite cofondé Gestala. Chiffres de janvier 2025 (142 syllabes, moins de 100 ms) distincts de ceux de l'article.
- **Proposition pour Genesis.** Scriptoria sépare un flux « faits » (nombres, unités, molécules, effectifs, p, intervalles) et un flux « langue » (formulation FR, EN, AR). Le flux faits est extrait de la notice puis verrouillé. Après rédaction, un contrôle compare les faits des trois versions entre elles et à la source. Tout écart bloque la publication et s'affiche dans Veritas.
- **Validation.** Sur 100 articles trilingues de test, aucune divergence de nombre, d'unité ou de molécule non signalée. 100 % des 30 erreurs injectées volontairement sont détectées. Chiffres arabes et latins traités comme équivalents.
- **Sources.** [1](https://en.neuroxess.com/), [2](https://en.neuroxess.com/about/), [3](https://en.neuroxess.com/news/worlds-first-neuroxesss/), [4](https://en.neuroxess.com/news/major-breakthrough/), [5](https://pubmed.ncbi.nlm.nih.gov/41191764/), [6](https://pitchhub.36kr.com/project/1817515212752772)

### Axoft

Entreprise de Cambridge (Massachusetts), créée en 2021. Implants cérébraux en Fleuron, un polymère annoncé jusqu'à 10 000 fois plus souple que le polyimide. Première étude humaine FINESSE au Panama. Levée de 55 M$ en avril 2026. Le matériau est aussi vendu pour la recherche. Site : https://axoft.us/. Confiance : **moyen**.

- **Identité visuelle.** Discours « bio-inspiré » : imiter la souplesse du cerveau. Typographie, couleurs, agence : non établi.
- **Composition et navigation.** Rubriques repérées : About, Solution, News, Publications. Composition, interactions et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Le Floch et al., « 3D spatiotemporally scalable in vivo neural probes based on fluorinated elastomers », Nature Nanotechnology 2024 : sondes souples à couches empilées, enregistrements chez la souris sur plusieurs mois. Traitement du signal de l'entreprise : non établi.
- **Transférable.** La stabilité dans le temps compte plus que le pic de performance. S'adapter au milieu plutôt que le contraindre : une interface ne doit pas perturber ce que l'utilisateur a déjà en tête.
- **Limites.** Mesures humaines de 20 minutes seulement, rapportées par l'entreprise et une prépublication. Identité graphique non documentée. Le transfert vers Genesis est une analogie de conception, pas une technique issue d'Axoft.
- **Proposition pour Genesis.** Disposition stable du graphe de Mnemosyne : quand un article arrive, les nœuds connus gardent leur place ; seuls les nouveaux cherchent la leur. Disposition par forces incrémentale, positions enregistrées avec le graphe, réorganisation complète uniquement à la demande et annulable. Transitions courtes et amorties.
- **Validation.** Après l'ajout de 20 nœuds à un graphe de 500, déplacement médian des nœuds existants inférieur à 8 px. Positions identiques après redémarrage. Animation supprimée si le système demande une réduction des mouvements.
- **Sources.** [1](https://axoft.us/), [2](https://axoft.us/solution), [3](https://axoft.us/publications), [4](https://yespress.io/axoft), [5](https://seas.harvard.edu/news/2024/01/long-lasting-neural-probe), [6](https://www.businesswire.com/news/home/20250422988411/en/Axoft-Successfully-Completes-First-Four-Cases-of-First-in-Human-Clinical-Study-of-its-Ultrasoft-High-Density-Brain-Computer-Interface)

### Motif Neurotech

Entreprise de Houston issue de Rice University. Le DOT est un stimulateur sans pile placé dans le crâne, au-dessus de la dure-mère, contre la dépression résistante. Alimentation sans fil par un couvre-chef. La FDA a autorisé le premier essai clinique (RESONATE) en 2026. Site : https://motifneuro.tech/. Confiance : **moyen**.

- **Identité visuelle.** Le nom porte l'idée : la thérapie « joue » des motifs de stimulation. Logo, typographie, couleurs, agence : non établi.
- **Composition et navigation.** Rubriques repérées : Problem, Technology, Research, Trials, Company, News, et un registre de participants séparé. Le parcours part du problème avant la technologie. Interactions et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** « Miniature battery-free epidural cortical stimulators », Science Advances, avril 2024 (10.1126/sciadv.adn0858) : dispositif d'environ 9 mm, alimentation magnétoélectrique, impulsions de 14,5 V, activation motrice aiguë chez l'humain et 30 jours chez le porc. Programmes thérapeutiques de l'entreprise : non établi.
- **Transférable.** Un motif temporel comme signature reconnaissable. Une session bornée, avec début, durée et fin. Un récit qui commence par le problème.
- **Limites.** Homonymes nombreux : agences « Motif », Motif Bio. Efficacité clinique non démontrée dans les sources. Dates et durées de pose variables (20 ou 30 minutes) selon les pages.
- **Proposition pour Genesis.** Signatures temporelles : chaque type de mission a un motif d'impulsions propre (nombre, espacement, durée) joué sur la civilisation concernée, uniquement à réception d'un événement réel. Table de motifs unique en JSON, partagée par le Canvas et la légende. Version statique équivalente : icône et texte.
- **Validation.** Nombre de motifs joués égal au nombre d'événements reçus, vérifié par test. Aucune animation sans événement pendant 10 minutes d'inactivité. Jamais plus de trois éclats par seconde. Motifs tous distincts deux à deux.
- **Sources.** [1](https://motifneuro.tech/), [2](https://motifneuro.tech/technology), [3](https://motifneuro.tech/problem), [4](https://motifneuro.tech/trials), [5](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11014439/), [6](https://www.businesswire.com/news/home/20260427361988/en/Motif-Neurotech-Receives-FDA-Approval-to-Begin-First-Clinical-Trial-of-its-Therapeutic-BCI-for-Treatment-Resistant-Depression)

### Merge Labs

Laboratoire de recherche sur les interfaces cerveau-ordinateur, cofondé notamment par Mikhail Shapiro, Tyson Aflalo, Sumner Norman, Alex Blania, Sandro Herbig et Sam Altman. Approche annoncée : molécules et ultrasons, sans implant dans le tissu cérébral. Tour d'amorçage de 252 M$ en janvier 2026, avec OpenAI. Stade de recherche précoce. Site : https://merge.io/. Confiance : **faible**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Pages repérées : blog et recrutement. Composition, interactions et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Méthodes de l'entreprise : non établi. Travaux publiés auparavant par des cofondateurs à Caltech : Norman et al., Neuron 2021 ; Griggs, Norman et al., « Decoding motor plans using a closed-loop ultrasonic brain-machine interface », Nature Neuroscience. Principe : l'imagerie ultrasonore fonctionnelle suit le flux sanguin, signal lent et étendu, et un décodeur en tire l'intention de mouvement chez le primate.
- **Transférable.** Un signal lent et global complète un signal rapide et local. Annoncer une mission longue sans masquer le stade de recherche.
- **Limites.** Homonymes fréquents : merge.dev (intégrations), merge.rocks (agence), Merge Development. Aucun produit ni aucune donnée publiés trouvés. Les travaux de Caltech ne décrivent pas la technologie de l'entreprise.
- **Proposition pour Genesis.** Deux échelles de temps dans la vue d'ensemble de Genesis. Couche rapide : les événements à la seconde. Couche lente : une carte d'activité des 8 civilisations par tranches de 15 minutes sur 24 heures, calculée depuis le journal. La couche lente s'affiche par défaut ; la rapide s'ouvre à la demande. Légende explicite de la fenêtre de calcul.
- **Validation.** Chaque tranche est recalculable depuis le journal, écart nul. Carte dessinée en moins de 50 ms pour 24 heures et 8 civilisations. Une période sans donnée est notée « sans mesure », et non zéro.
- **Sources.** [1](https://merge.io/blog), [2](https://openai.com/index/investing-in-merge-labs/), [3](https://www.tomshardware.com/peripherals/wearable-tech/sam-altman-raises-usd252-million-for-brain-computer-interface-venture-but-merge-labs-is-still-in-an-early-research-phase), [4](https://www.techcrunch.com/2026/01/15/openai-invests-in-sam-altmans-brain-computer-interface-startup-merge-labs/), [5](https://pmc.ncbi.nlm.nih.gov/articles/PMC8105283), [6](https://authors.library.caltech.edu/records/9jqh1-w6t02/preview/s41593-023-01500-7.pdf)

### Subsense

Jeune entreprise de Palo Alto qui développe NanoBCI : des nanoparticules administrées par le nez et un appareil portable. Stade préclinique déclaré. Fondateurs cités : Tetiana Aleksandrova et Artem Sokolov. Amorçage de 17 M$, puis total de 27 M$. Site : https://subsense-bci.com/. Confiance : **faible**.

- **Identité visuelle.** Nom de produit « NanoBCI ». Logo, typographie, couleurs : non établi.
- **Composition et navigation.** Pages repérées : accueil, Technology, About, News. La page Technology affiche la mention « Pre-clinical stage ». Composition, interactions et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Principe décrit par la presse et l'entreprise : particules plasmoniques lues en proche infrarouge pour mesurer, particules magnétoélectriques activées par champ magnétique pour stimuler. Publication de l'entreprise : non établi.
- **Transférable.** Deux canaux distincts, l'un pour lire, l'autre pour écrire. Le stade de maturité affiché sur la page même qui décrit la technologie.
- **Limites.** Aucune donnée évaluée par des pairs trouvée. Participation de Ray Kurzweil : informations contradictoires. Effectifs et financements variables selon les sources. Fonctionnement chez l'humain non démontré.
- **Proposition pour Genesis.** Séparer lecture et écriture dans tout Genesis. Droits : chaque agent déclare ses accès ; l'écriture dans la mémoire ou la publication exige un contrôle de Veritas. Image : deux familles de particules Canvas, forme et couleur différentes, une particule par message réel. Afficher sur chaque résumé d'article le stade de preuve : in vitro, animal, phase I à III.
- **Validation.** Toute écriture non autorisée est refusée et journalisée, vérifié par 20 tests. Nombre de particules égal au nombre de messages. Stade de preuve présent sur 100 % des articles, avec « non déterminé » si la notice ne permet pas de conclure.
- **Sources.** [1](https://subsense-bci.com/), [2](https://subsense-bci.com/technology/), [3](https://subsense-bci.com/about-us/), [4](https://www.medicaldesignandoutsourcing.com/subsense-brain-computer-interface-nanoparticle-inhalable/), [5](https://www.businesswire.com/news/home/20250218878648/en/Subsense-Emerges-from-Stealth-with-$17M-in-Seed-Funding-for-a-Non-Surgical-Brain-Computer-Interface), [6](https://pro.edgex.exchange/en-US/news/article/subsense-non-surgical-nanoparticle-brain-interface)

### Gestala

Gestala (格式塔科技), Chengdu et Shanghai, lancée le 1er janvier 2026 par Peng Lei (Phoenix Peng, ex-NeuroXess) et Tianqiao Chen. Interface non invasive par ultrasons. Première indication visée : la douleur chronique. Environ 570 M¥ levés en deux tours en 2026. Site : https://www.gestala.com/. Confiance : **moyen**.

- **Identité visuelle.** Devise du site : « Better Brain for Better Humanity ». Logo, typographie, couleurs : non établi.
- **Composition et navigation.** Pages repérées : accueil, science, équipe, actualités, en chinois et en anglais. Composition, interactions et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Principe annoncé : ultrasons focalisés pour moduler, variations du flux sanguin pour lire. Publication ou modèle de l'entreprise : non établi. Le principe général de l'imagerie ultrasonore fonctionnelle est publié par d'autres équipes.
- **Transférable.** L'ambition de couverture totale : ne pas se limiter à une zone et montrer ce qui n'est pas encore observé.
- **Limites.** Entreprise très récente. Selon la presse, la lecture de l'état cérébral à partir du flux sanguin n'est pas encore démontrée avec cette technique. Le sous-domaine lab.gestala.com porte sur d'autres sujets ; lien non établi. Le total levé varie selon les sources.
- **Proposition pour Genesis.** « Carte de couverture » de Discovery : grille des sujets croisés avec les branches MeSH et les types d'étude. Chaque case donne le nombre de notices lues, retenues et rejetées. Les cases jamais explorées sont hachurées et marquées « non exploré ». Council peut proposer une mission vers une zone vide, que l'utilisateur accepte ou refuse.
- **Validation.** Sommes de la carte égales aux totaux du stockage. Aucune valeur interpolée. Une case jamais interrogée n'affiche jamais zéro. Une mission lancée depuis une case vide met cette case à jour au tour suivant.
- **Sources.** [1](https://www.gestala.com/), [2](https://www.gestala.com/teams), [3](https://www.gestala.com/news/13), [4](https://techcrunch.com/2026/03/11/bci-startup-gestala-raises-21-million-for-non-invasive-ultrasound-brain-tech/), [5](https://m.thepaper.cn/detail/32342584), [6](https://news.pedaily.cn/202607/565818.shtml)

### MintNeuro

Mint Neurotechnologies Ltd, issue d'Imperial College London en 2022. Conçoit des puces modulaires pour implants neuronaux : mesure, stimulation, traitement embarqué, énergie et transmission sans fil. Partenaires : Amber Therapeutics (projet GOLD) et Motif Neurotech. Site : https://mintneuro.com/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Site avec accueil et billets de projet (GOLD, EXPLORE, épilepsie). Composition, interactions et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Navajas et al., avec Constandinou, « Minimum requirements for accurate and efficient real-time on-chip spike sorting », J Neurosci Methods 2014 : faisabilité d'une puce implantable qui trie les potentiels d'action sur place, en temps réel. Principe général du domaine : transmettre l'indice du potentiel plutôt que l'onde entière réduit le débit. Circuits de l'entreprise : non établi.
- **Transférable.** Des modules spécialisés, assemblés selon le besoin. Traiter au plus près de la donnée pour transmettre moins. Un budget de consommation par module.
- **Limites.** Identité graphique non documentée. Les publications citées sont académiques et ne décrivent pas les puces commerciales.
- **Proposition pour Genesis.** Prétraitement local avant tout appel payant : détection du plan d'étude, de l'effectif, des critères et des nombres clés de la notice, puis envoi au modèle des seules parties utiles. Chaque module d'agent déclare dans un manifeste son rôle, ses entrées et son budget de jetons. Une jauge par civilisation montre la consommation réelle et le plafond.
- **Validation.** Sur 100 notices, mesurer les jetons envoyés avant et après ; objectif de 30 % de moins, sans baisse du taux de faits corrects. Aucun appel possible au-delà du plafond, vérifié par test. Jauge égale à l'usage renvoyé par l'API.
- **Sources.** [1](https://mintneuro.com/), [2](https://mintneuro.com/mintneuro-amber-and-imperial-announce-the-gold-project), [3](https://mintneuro.com/mintneuro-launches-explore-to-extend-advanced-neural-implant-applications), [4](https://www.imperial.ac.uk/news/258194/1m-advance-mintneuros-transformative-semiconductor-tech/), [5](https://www.ingenia.org.uk/articles/next-generation-chips-could-shrink-neural-implants-reducing-need-for-surgery/), [6](https://pmc.ncbi.nlm.nih.gov/articles/PMC4151286)

### Neurable

Casques audio grand public avec capteurs EEG en tissu dans les coussinets : MW75 Neuro (avec Master & Dynamic), MW75 Neuro LT, puis Neurable One. L'application mesure la concentration et propose des pauses. Site : https://www.neurable.com/. Confiance : **élevé**.

- **Identité visuelle.** Matériel co-marqué avec Master & Dynamic. Logo, typographie, palette de marque : non établi.
- **Composition et navigation.** Application décrite dans la FAQ : sessions de concentration, page MyFocus en vue jour et semaine, chronologie en direct, suggestions de pause accompagnées d'une explication. Animations : non établi.
- **Représentation des données.** Chronologie minute par minute, score de 0 à 100. Barres grises : pause. Barres violettes au-dessus : périodes d'attention soutenue. Points rouges au-dessous : données bruitées. Barre absente : mesure rejetée car trop bruitée.
- **Architecture et principes publiés.** « EEG-Based Focus Estimation Using Neurable's Enten Headphones and Analytics Platform », bioRxiv 2021 : validation du casque par le rythme alpha yeux fermés, la réponse évoquée auditive et le P300, puis test de robustesse au bruit et suivi dans le temps. Modèle commercial : non établi.
- **Transférable.** Montrer la qualité de la mesure à côté de la mesure. Laisser un vide plutôt qu'inventer une valeur. Expliquer chaque recommandation.
- **Limites.** Les seuils publiés se chevauchent à 70 (moyen 31-70, haut 70-100). Les couleurs des niveaux varient selon les documents. Des testeurs jugent certaines suggestions de pause mal placées. FAQ rédigée pour le MW75 Neuro.
- **Proposition pour Genesis.** « Chronologie de qualité » de Veritas : une barre par tour du planificateur, hauteur égale au score de preuve. Vide si le tour a échoué ou si la donnée est rejetée, repère sous l'axe si la notice est incomplète, segment au-dessus pour une série sans erreur. Chaque repère porte une forme et un texte, pas seulement une couleur. Un clic donne la cause.
- **Validation.** Aucune barre pour un tour sans résultat, vérifié sur 50 échecs simulés. Bornes de niveaux sans chevauchement, testées à chaque limite. Tous les états reconnaissables en niveaux de gris. Chaque recommandation cite l'événement qui la déclenche.
- **Sources.** [1](https://www.neurable.com/faqs), [2](https://www.neurable.com/blog-posts/hear-your-focus-see-your-progress-neurable-launches-real-time-biofeedback), [3](https://www.neurable.com/ecommerce-products/mw75-neuro), [4](https://www.biorxiv.org/content/10.1101/2021.06.21.448991.full.pdf), [5](https://spectrum.ieee.org/eeg-headphones-neurable-one), [6](https://geardiary.com/2026/10/16/neurable-one-review/)

### Cognixion

Casques de réalité augmentée avec EEG non invasif, pour aider à communiquer. Cognixion ONE Axon-R est la version de recherche, non autorisée pour un usage clinique. Étude avec Apple Vision Pro annoncée en octobre 2025. Site : https://www.cognixion.com/. Confiance : **élevé**.

- **Identité visuelle.** Design du Cognixion ONE primé au Red Dot, studio crédité : STEL, avec l'objectif de réduire la fatigue lors d'un port prolongé. Logo, typographie, couleurs : non établi.
- **Composition et navigation.** Selon la presse : constructeur de phrases radial qui place d'abord les réponses rapides et les besoins courants, claviers QWERTY, ABC et Linotype, prédiction de mots et de phrases. Entrées multiples : tête, voix, EEG, contacteur. Affichage frontal qui montre la réponse aux interlocuteurs.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Principe publié : potentiels évoqués visuels stationnaires (SSVEP), où chaque choix clignote à une fréquence propre lue sur l'EEG occipital. Ravi, Lu, Pearce et Jiang, IEEE TNSRE 2022 (10.1109/tnsre.2022.3140772), ont comparé analyse canonique des corrélations et réseau convolutif sur un prototype Cognixion. Le réseau a fait mieux ; en SSVEP, il passe de 82 % à 60 % quand le fond visuel devient actif. Classifieur commercial : non établi.
- **Transférable.** Un menu radial court pour les actions fréquentes. La même action accessible par plusieurs entrées. Une suggestion de l'IA facultative : l'usage varie beaucoup d'une personne à l'autre (42 % contre 5 % d'acceptation dans un pilote de l'entreprise).
- **Limites.** Pilote de quatre participants, sans comparaison contrôlée. Nombre de canaux EEG différent selon les pages. Le clignotement propre au SSVEP est à exclure de Genesis (inconfort et risque photosensible).
- **Proposition pour Genesis.** « Roue de mission » : menu radial SVG de 6 actions au plus, ouvert sur une civilisation ou un article (vérifier, approfondir, comparer, traduire, relancer, annuler). Même menu à la souris, au clavier et au toucher, en miroir pour l'arabe. Une action peut être suggérée selon le contexte, sans jamais s'exécuter seule ; suggestion désactivable, taux d'acceptation mesuré localement.
- **Validation.** Chaque action accessible en 2 gestes à la souris et 3 touches au clavier au plus. Aucun clignotement. Libellés lus par un lecteur d'écran. Disposition inversée correcte en arabe. Aucune mission lancée sans validation de l'utilisateur, vérifié par test.
- **Sources.** [1](https://www.cognixion.com/), [2](https://www.cognixion.com/axon-r), [3](https://www.cognixion.com/blog/2025/10/21/cognixion-x-apple-vision-pro), [4](https://www.cognixion.com/blog/cognixion-apple-clinical-trial-2026-results), [5](https://techcrunch.com/2021/05/04/cognixions-brain-monitoring-headset-enables-fluid-communication-for-people-with-severe-disabilities), [6](https://www.tweaktown.com/news/76526/this-ar-headset-can-read-your-brain-and-speak-for-you/index.html)

## Intelligence biologique et pharmaceutique

### Isomorphic Labs

Entreprise de conception de médicaments par IA, coautrice d'AlphaFold 3 avec Google DeepMind. Elle présente en 2026 l'Isomorphic Labs Drug Design Engine (IsoDDE), un ensemble de modèles prédictifs et génératifs. Site : https://www.isomorphiclabs.com/. Confiance : **élevé**.

- **Identité visuelle.** Identité et site conçus par Pentagram (réalisation du site : On Associates). Police Söhne (Klim Type Foundry), choisie parce que ses courbes et ses proportions étroites font écho aux blocs de l'identité. Palette de base volontairement réduite, qui laisse la place aux dégradés. Idée de marque : « Seek to Find ». Valeurs exactes des couleurs : non établi.
- **Composition et navigation.** Selon Pentagram, toute l'identité repose sur une grille informationnelle dynamique. Des blocs 3D individuels forment des amas en mouvement. Un outil 3D temps réel sur mesure, créé avec Variable, exporte images et vidéos. Navigation et interactions du site : non établi.
- **Représentation des données.** Un article de l'entreprise montre des vidéos de molécules conçues pas à pas pendant une recherche autonome de 2 à 4 jours. Pour AlphaFold 3, structure prédite et structure réelle sont superposées avec des couleurs distinctes. Le serveur AlphaFold colore la structure par confiance locale (pLDDT) et fournit PAE et ipTM (source : EMBL-EBI).
- **Architecture et principes publiés.** AlphaFold 3 (Abramson et al., Nature 2024, 630, 493-500) : architecture à diffusion qui prédit la structure de complexes mêlant plusieurs types de molécules. Scores de confiance fournis avec chaque prédiction. IsoDDE est propriétaire et son rapport technique ne permet pas de le reproduire : non établi.
- **Transférable.** Une grille unique qui porte à la fois la mise en page et les données. Une confiance locale affichée sur l'objet lui-même, pas dans une note séparée. La superposition entre prédiction et référence.
- **Limites.** Site non vu. Les gains annoncés pour IsoDDE viennent de l'entreprise. L'identité visuelle est protégée : ne reprendre ni les blocs ni la composition de Pentagram.
- **Proposition pour Genesis.** Visualis et Veritas : colorer chaque phrase d'un article selon son niveau de preuve calculé (phrase appuyée par une citation exacte, appui partiel, sans appui). Une grille CSS commune à tous les écrans, avec jetons de taille et d'espacement. Forme graphique propre à Genesis, par exemple des strates, sans cubes.
- **Validation.** 100 % des phrases affichées portent un niveau de preuve relié à un PMID ou l'état « sans appui ». Accord d'au moins 90 % avec une annotation humaine de 200 phrases. Le niveau reste lisible sans la couleur (icône ou motif).
- **Sources.** [1](https://www.isomorphiclabs.com/), [2](https://www.isomorphiclabs.com/articles/the-isomorphic-labs-drug-design-engine-unlocks-a-new-frontier), [3](https://www.isomorphiclabs.com/articles/building-a-new-path-to-make-medicines-with-ai), [4](https://www.isomorphiclabs.com/articles/alphafold-3-predicts-the-structure-and-interactions-of-all-of-lifes-molecules), [5](https://www.pentagram.com/work/isomorphic-labs/story), [6](https://www.pentagram.com/work/isomorphic-labs)

### Xaira Therapeutics

Entreprise de découverte de médicaments par IA lancée en avril 2024, cofondée notamment par David Baker. Son offre regroupe X-Cell (cellule virtuelle), X-Design (conception moléculaire), X-Patient, X-Scientist (système multi-agents) et X-Automate (laboratoire automatisé). Site : https://www.xaira.com/. Confiance : **moyen**.

- **Identité visuelle.** Couleurs relevées par Brandfetch, agrégateur tiers au profil non revendiqué : bleu nuit #00306A, rose #FF6294, noir. À considérer comme non officielles. Typographie et logo : non établi.
- **Composition et navigation.** non établi
- **Représentation des données.** X-Atlas/Orion : environ 8 millions de cellules, perturbations de tous les gènes humains codants. X-Atlas/Pisces : 25,6 millions de transcriptomes unicellulaires perturbés dans sept contextes cellulaires. X-Scientist représente le travail par un graphe de tâches dynamique qui enregistre le plan et ses dépendances.
- **Architecture et principes publiés.** X-Cell (rapport technique de l'entreprise, 2026) : modèle de langage à diffusion qui remplace progressivement l'expression génique témoin par l'expression perturbée. RFdiffusion pour anticorps (Bennett et al., Nature 2025), technologie de l'université de Washington sous licence chez Xaira. X-Scientist (billet de l'entreprise) : un agent principal fixe la direction, des agents exécutants rendent compte après chaque étape, puis l'agent principal compare plusieurs analyses indépendantes et retient la mieux étayée.
- **Transférable.** Séparer la coordination et la vérification de l'exécution. Réviser le plan après chaque étape. Faire analyser la même question par plusieurs agents indépendants avant de choisir. Afficher le plan comme un graphe vivant.
- **Limites.** Résultats de X-Scientist déclarés par l'entreprise, sans évaluation indépendante trouvée. Homonyme : « XScientist » (arXiv 2607.12301) est un autre projet, sans lien établi. Interface non décrite dans les résultats.
- **Proposition pour Genesis.** Council : un graphe de mission acyclique stocké localement (nœud = tâche, arête = dépendance, états en attente, en cours, vérifié, rejeté). Pour chaque affirmation sensible, trois vérifications indépendantes, puis un arbitrage qui consigne sa raison. Le graphe SVG se met à jour seulement sur événement réel du moteur.
- **Validation.** 100 % des nœuds affichés correspondent à une tâche du journal. Sur un corpus synthétique de 100 affirmations dont 30 fausses, l'arbitrage à trois rejette davantage de fausses affirmations qu'un vérificateur unique, à budget de jetons mesuré. Une révision de plan est visible en moins de 500 ms.
- **Sources.** [1](https://www.xaira.com/), [2](https://www.xaira.com/platform), [3](https://www.xaira.com/news/x-scientist-recursive-self-improving-agentic-ai-platform), [4](https://www.xaira.com/news/x-automate-brings-physical-and-agentic-ai-to-labs), [5](https://www.cdn.xaira.com/papers/X_CELL_V1_0316_final.pdf), [6](https://www.businesswire.com/news/home/20260317710096/en)

### EvolutionaryScale

Laboratoire d'IA à l'origine d'ESM3, modèle de langage des protéines. En novembre 2025, son équipe rejoint Biohub (Chan Zuckerberg Initiative). La gamme ESM continue chez Biohub avec ESMC, ESMFold2 et ESM Atlas, publiés le 27 mai 2026. Site : https://www.evolutionaryscale.ai/blog/esm3. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Documentation Biohub : l'Atlas Explorer permet de parcourir et de chercher les représentants de groupes de protéines. La visionneuse de structures repose sur Mol* : rotation, zoom, passage ruban ou surface, affichage par chaîne, clic sur un résidu, remise à zéro de la caméra. Disposition de la carte : non établi.
- **Représentation des données.** L'ESM Atlas couvre environ 6,8 milliards de séquences et 1,1 milliard de structures prédites. Les protéines sont réunies en 7,7 millions de groupes selon des caractéristiques interprétables, et non selon l'identité de séquence. Chaque groupe a un représentant. Sous la structure figurent pTM, pLDDT moyen et part du groupe déjà annotée.
- **Architecture et principes publiés.** ESM3 (Science 2025, 387, 850) : transformeur génératif à plusieurs pistes qui raisonne sur séquence, structure et fonction. ESMC : un auto-encodeur parcimonieux publié décompose les représentations internes en environ 16 000 caractéristiques interprétables, chacune accompagnée d'une description.
- **Transférable.** Regrouper par caractéristiques explicables plutôt que par similarité brute. Montrer un représentant par groupe. Afficher la part de connu et d'inconnu. Garder une visionneuse aux commandes simples.
- **Limites.** La nature juridique de l'opération varie selon les sources (acquisition ou transfert d'équipe). Le site evolutionaryscale.ai peut ne plus refléter l'offre actuelle : l'API a migré vers biohub.ai. Identité visuelle non documentée.
- **Proposition pour Genesis.** Mnemosyne : une carte Canvas des articles regroupés par caractéristiques lisibles (cible, classe thérapeutique, type d'étude, termes MeSH). Chaque groupe affiche son article représentatif, ses trois caractéristiques dominantes et la part d'affirmations déjà vérifiées. Un clic ouvre le détail.
- **Validation.** Chaque groupe affiche au moins trois caractéristiques réellement présentes dans ses articles. Précision des 10 plus proches voisins d'au moins 0,70 sur 100 articles annotés. Déplacement et zoom à 50 images par seconde ou plus avec 5 000 points.
- **Sources.** [1](https://www.evolutionaryscale.ai/blog/esm3), [2](https://github.com/Biohub/esm), [3](https://mimuw.edu.pl/~lukaskoz/teaching/adp/lectures/lecture_AF3/ESM3_suplement.pdf), [4](https://www.gunder.com/en/news-insights/client-news/gunderson-client-evolutionaryscale-team-joins-biohub-in-strategic-transaction-with-chan-zuckerberg-initiative), [5](https://app.mergerlinks.com/transactions/2025-11-06-evolutionaryscale), [6](https://rosettacommons.org/2026/06/09/biohub-releases-open-source-models-that-utilize-evolution-to-design-disease-target-binders/)

### Chai Discovery

Entreprise de conception d'anticorps et de prédiction de structures. Elle a publié Chai-1 (prédiction de structures, 2024) et Chai-2 (conception d'anticorps, 2025). Site : https://chaidiscovery.com/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Produit décrit comme une suite de conception assistée par ordinateur pour molécules. Selon des comptes rendus de podcast, un pinceau sert à peindre l'épitope sur la cible, puis une fonction comparée au remplissage selon le contenu génère des liants. L'équipe compare l'outil à Autodesk, SolidWorks ou Figma plutôt qu'à un clavardage.
- **Représentation des données.** Complexes protéiques en trois dimensions. Épitope désigné directement sur la structure. Autres représentations : non établi.
- **Architecture et principes publiés.** Chai-1 (bioRxiv 10.1101/2024.10.10.615955) : modèle de prédiction de structures, utilisable sans alignement multiple, qui accepte des contraintes expérimentales en entrée. Chai-2 (bioRxiv 2025.07.05.663018) : modèle génératif tout-atome évalué sur 52 cibles. Détails internes de Chai-2 : non établi.
- **Transférable.** La manipulation directe de l'objet étudié à la place d'une consigne en texte libre. Des contraintes connues, fournies par l'expert, qui améliorent la prédiction. Un outil de conception plutôt qu'une boîte de dialogue.
- **Limites.** La description de l'interface vient de sources secondaires. Homonymes à écarter : ChAI (chaîne d'approvisionnement) et CHAI Research (chai-research.com). Performances déclarées par l'entreprise.
- **Proposition pour Genesis.** Scriptoria et Molecularis : dans la vue d'un résumé PubMed, l'utilisateur surligne des passages au pinceau. Ces passages deviennent des contraintes de la mission (rédaction, vérification ou recherche d'articles proches). Fonctionne aussi au clavier et en lecture de droite à gauche pour l'arabe.
- **Validation.** 100 % des phrases rédigées sous contrainte citent au moins un passage surligné. La sélection fonctionne en FR, EN et AR sans décalage de caractère sur 50 cas de test. Toute l'action est faisable au clavier.
- **Sources.** [1](https://www.chaidiscovery.com/news), [2](https://chaidiscovery.com/news/introducing-chai-1), [3](https://sciety.org/articles/activity/10.1101/2024.10.10.615955), [4](https://raw.githubusercontent.com/chaidiscovery/chai-lab/main/README.md), [5](https://www.biorxiv.org/content/10.1101/2025.07.05.663018.full.pdf), [6](https://www.biorxiv.org/content/10.1101/2025.11.29.691346.full.pdf)

### Profluent

Entreprise de conception de protéines par modèles de langage. Elle a publié OpenCRISPR-1 (éditeur de gènes conçu par IA), ProGen3 (avril 2025) et E1 (novembre 2025). Site : https://www.profluent.bio/showcase/e1. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** Séquences de protéines et distances évolutives : OpenCRISPR-1 se situe à 403 mutations de SpCas9 et à environ 180 de son plus proche parent naturel. Le CRISPR-Cas Atlas, qui a servi à orienter les modèles, est ouvert.
- **Architecture et principes publiés.** Ruffolo et al. (Nature 2025, 645, 518-525) : conception d'éditeurs de gènes par modélisation de séquences CRISPR-Cas. E1 (bioRxiv 10.1101/2025.11.12.688125) : encodeurs de protéines à récupération augmentée, qui reçoivent des séquences homologues comme contexte à l'entraînement et à l'inférence. Tailles publiées : 150, 300 et 600 millions de paramètres.
- **Transférable.** Fournir au modèle un contexte récupéré et apparenté améliore la prédiction. Mesurer et afficher la distance entre une proposition et le connu. Comparer le modèle avec et sans contexte.
- **Limites.** Comparaisons de performance réalisées par les auteurs. Licence des poids d'E1 distincte de celle du code (Apache 2.0). Identité visuelle et interface non documentées dans les résultats.
- **Proposition pour Genesis.** Veritas : avant de juger une affirmation, récupérer les k articles les plus proches du corpus local et les fournir comme contexte. Afficher la « distance au connu » : nombre d'articles voisins, date du plus proche, accord ou désaccord. Une affirmation sans voisin est marquée « isolée ».
- **Validation.** Sur 150 affirmations annotées, le score F1 de vérification avec contexte récupéré dépasse d'au moins 5 points celui sans contexte. 100 % des affirmations isolées sont signalées. Le contexte utilisé est consultable en un clic.
- **Sources.** [1](https://www.profluent.bio/showcase/e1), [2](https://www.biorxiv.org/content/10.1101/2025.11.12.688125.full.pdf), [3](https://icml.cc/virtual/2026/72071), [4](https://raw.githubusercontent.com/Profluent-AI/E1/main/README.md), [5](https://ideas.repec.org/a/nat/nature/v645y2025i8080d10.1038_s41586-025-09298-z.html), [6](https://press.airstreet.com/p/profluent-opencrispr-1-nature-magazine)

### Iambic Therapeutics

Entreprise de découverte de petites molécules, fondée sous le nom Entos en 2019 et renommée en 2023. Sa plateforme associe Enchant (prédiction de propriétés), NeuralPLexer (structures protéine-ligand) et un laboratoire automatisé. Site : https://iambic.ai/platform. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** La page plateforme décrit une boucle hebdomadaire : nouvelles conceptions, tests de profil en parallèle, synthèse à l'échelle nanométrique, biologie à haut débit, données automatisées et réentraînement. Présentation visuelle de ces données : non établi.
- **Architecture et principes publiés.** NeuralPLexer (Qiao et al., Nature Machine Intelligence 2024, 6, 195-208) : modèle génératif multi-échelle qui part de la séquence et du graphe moléculaire. Il prédit d'abord des contacts à gros grain, puis échantillonne un ensemble de structures, avec ou sans ligand. Enchant : transformeur multimodal propriétaire décrit dans des livres blancs, détails non établis.
- **Transférable.** Traiter du grossier vers le fin. Donner un ensemble d'hypothèses plutôt qu'une réponse unique. Rendre visible une cadence régulière de cycle.
- **Limites.** Cadence et comparaisons avec AlphaFold 3 déclarées par l'entreprise. Aucun article évalué par les pairs trouvé pour Enchant. Identité visuelle non documentée.
- **Proposition pour Genesis.** Veritas en deux passes. Passe grossière et peu coûteuse : type d'étude, effectif, rétractation, langue, tirés des métadonnées PubMed. Passe fine réservée aux articles retenus : comparaison phrase par phrase avec le résumé. Si les preuves divergent, afficher les deux lectures avec leurs sources.
- **Validation.** La passe grossière traite 500 notices en moins de 2 secondes sans appel payant. Elle écarte au plus 5 % des articles jugés pertinents par un humain. La consommation de jetons baisse d'au moins 40 % par rapport à une passe fine systématique.
- **Sources.** [1](https://iambic.ai/platform), [2](https://doi.org/10.1038/s42256-024-00792-z), [3](https://arxiv.org/abs/2209.15171), [4](https://github.com/zrqiao/NeuralPLexer), [5](https://www.businesswire.com/news/home/20241029837875/en), [6](https://www.businesswire.com/news/home/20250505092297/en)

### Latent Labs

Entreprise fondée par Simon Kohl, ancien coresponsable de la conception de protéines chez DeepMind. Elle propose les modèles Latent-X (liants, anticorps) sur une plateforme web sans code et l'agent Latent-Y. Site : https://www.latentlabs.com/. Confiance : **élevé**.

- **Identité visuelle.** Un film de lancement a été réalisé par Gramafilm (design et motion design). Palette, typographie et logo : non établi.
- **Composition et navigation.** Documentation de la plateforme : les résidus cibles se choisissent dans la vue séquence ou par clic sur la structure. Les conceptions se trient selon un score « In-silico filter ». Une étiquette « Pass » marque celles qui remplissent les critères. La vue « Fold » superpose structure générée et structure prédite.
- **Représentation des données.** Structures 3D colorées par pLDDT, confiance par résidu. Superposition de deux structures. Classement par métriques calculées. La documentation annonce un taux de réussite de calcul attendu, variable de 1 à 30 % selon la cible.
- **Architecture et principes publiés.** Latent-X (arXiv 2507.19375) : génération conjointe de la séquence et de la structure tout-atome du liant avec sa cible. Latent-X2 (arXiv 2512.20263) : anticorps. Latent-Y (arXiv 2603.29727) : agent qui enchaîne revue de littérature, analyse de cible, choix d'épitope, conception, validation par calcul et sélection. Code de Latent-Y non publié.
- **Transférable.** Une étiquette binaire simple, complétée par le détail des critères. La superposition entre proposition et contrôle indépendant. L'annonce honnête d'un taux de réussite attendu. Un agent dont les étapes sont nommées.
- **Limites.** Résultats publiés par l'entreprise. Interface décrite par la documentation, non vue. Homonyme à écarter : « Latent Lab » du MIT Media Lab.
- **Proposition pour Genesis.** Veritas : chaque article reçoit une étiquette « Conforme » ou « À revoir », avec la liste des critères passés ou échoués. Vue « Superposer » : phrase rédigée à gauche, extrait source à droite, écarts surlignés. Avant une mission, afficher le taux de réussite observé sur les missions passées du même sujet.
- **Validation.** Aucune étiquette sans la liste de ses critères. La vue de superposition retrouve l'extrait source exact pour 100 % des phrases marquées conformes. L'écart entre taux annoncé et taux observé reste sous 10 points après 50 missions.
- **Sources.** [1](https://www.latentlabs.com/), [2](https://www.latentlabs.com/latent-x/), [3](https://docs.latentlabs.com/docs/getting-started), [4](https://docs.latentlabs.com/docs/troubleshooting), [5](https://arxiv.org/abs/2507.19375v1), [6](https://arxiv.org/html/2512.20263v1)

### Basecamp Research

Entreprise londonienne fondée en 2019. Elle collecte des données génomiques de biodiversité (BaseData), les relie dans un graphe (BaseGraph) et entraîne les modèles EDEN. Site : https://www.basecamp-research.com/about. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Des outils EDEN sont accessibles par conversation, au moyen d'un connecteur pour Claude. En interne, Neo4j Bloom sert à explorer le graphe visuellement. Site et animations : non établi.
- **Représentation des données.** Graphe de connaissances sous Neo4j : plus de 5 milliards de relations selon l'éditeur. Les séquences y sont associées à des données d'environnement et de chimie. Chaque donnée est reliée à son origine géographique, ce qui sert au partage des bénéfices.
- **Architecture et principes publiés.** EDEN (prépublication bioRxiv, DOI 10.64898/2026.01.12.699009) : famille de modèles de fondation métagénomiques, d'architecture proche de Llama 3, de 100 millions à 28 milliards de paramètres. Schéma interne de BaseGraph : non établi.
- **Transférable.** La provenance portée par chaque donnée du graphe, jusqu'à l'origine. Les droits d'usage enregistrés avec la donnée dès la collecte. Un graphe consultable par des non-spécialistes.
- **Limites.** Taille de BaseData variable selon les pages de l'entreprise. EDEN n'est pas évalué par les pairs au moment des sources. Homonyme à écarter : Basecamp, le logiciel de gestion de projet.
- **Proposition pour Genesis.** Mnemosyne : graphe local médicament, cible, essai, article. Chaque arête stocke PMID, phrase source, date d'extraction, version du modèle et statut de vérification. Un clic sur une arête ouvre la phrase. Les conditions d'accès de la source (résumé seul, texte libre) sont conservées avec le nœud.
- **Validation.** 100 % des arêtes ont un PMID et une phrase source retrouvée mot pour mot dans la notice stockée. La suppression d'un article retire ou invalide toutes ses arêtes orphelines. Une requête à deux sauts répond en moins de 200 ms sur 50 000 arêtes.
- **Sources.** [1](https://www.basecamp-research.com/about), [2](https://www.basecamp-research.com/ai-models), [3](https://neo4j.com/customer-stories/basecamp-research/), [4](https://neo4j.com/case-studies/basecamp-research/), [5](https://www.hpcwire.com/bigdatawire/2025/02/18/graphing-biodiversity-to-improve-drug-discovery/), [6](https://storage.prod.researchhub.com/uploads/papers/2026/02/10/2026.01.12.699009v2.full.pdf)

### Cradle

Éditeur d'un logiciel d'ingénierie des protéines destiné aux équipes qui ont leur propre laboratoire. Un laboratoire à Amsterdam sert aux évaluations internes. Site : https://www.cradle.bio/. Confiance : **moyen**.

- **Identité visuelle.** Couleurs relevées par Brandfetch, agrégateur tiers au profil non revendiqué : bleu #2D66F8, blanc, noir bleuté #030712. À considérer comme non officielles. Typographie : non établi.
- **Composition et navigation.** Le site décrit un cycle : apprendre, générer, examiner, importer. L'interface réunit vues 3D et informations de séquence, sans code. L'utilisateur choisit une stratégie, fixe des contraintes et délimite les zones modifiables. Des statuts suivent chaque tour. Une API existe. Animations : non établi.
- **Représentation des données.** Métriques par propriété, mises à jour à l'arrivée des mesures. Avant tout essai, évaluation d'une plaque de candidats : taux de réussite attendu et distribution des scores par objectif. Une étude de cas présente les tours sous forme de fronts de Pareto.
- **Architecture et principes publiés.** Livre blanc CRADLE-1 (prépublication annoncée en mars 2026) : modèles de langage de protéines préentraînés, adaptés au voisinage évolutif, puis affinés par optimisation de préférences groupée et par prédicteurs de régression. Boucle avec mesures de laboratoire.
- **Transférable.** Un cycle nommé et visible par tours. Des objectifs multiples montrés sur un front de Pareto plutôt que fondus en un score. Une estimation du résultat avant la dépense. La publication d'un échec documenté.
- **Limites.** La page bioRxiv de CRADLE-1 n'a pas été trouvée. Gains de vitesse fondés sur des estimations de l'entreprise ou de partenaires. Interface décrite, non vue.
- **Proposition pour Genesis.** Discovery : graphique SVG de Pareto des articles candidats, avec niveau de preuve et nouveauté en axes, pertinence en taille. Le front est calculé à partir du classement explicable. Avant lancement, Council affiche le coût prévu en jetons et le nombre d'articles attendus. Les missions échouées restent consultables avec leur cause.
- **Validation.** Aucun article dominé n'est affiché sur le front (vérifié par test unitaire). L'erreur médiane entre coût prévu et coût réel reste sous 20 % sur 30 missions. 100 % des échecs ont une cause enregistrée.
- **Sources.** [1](https://www.cradle.bio/), [2](https://www.cradle.bio/platform), [3](https://www.cradle.bio/solutions/industrial), [4](https://www.cradle.bio/modality/enzyme), [5](https://cradle.bio/whitepaper), [6](https://www.cradle.bio/blog/haloalkane-dehalogenase-thermostability)

### Nabla Bio

Entreprise de conception d'anticorps par IA, issue de Harvard et installée à Cambridge (Massachusetts). Son système s'appelle JAM (Joint Atomic Modeling), suivi de JAM-2. Site : https://www.nabla.bio/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** Les rapports présentent l'affinité, la spécificité, la développabilité et la fonction des anticorps, par épitope et par cible. Forme des graphiques et interface : non établi.
- **Architecture et principes publiés.** JAM (bioRxiv 2025.01.21.633066) : conception d'anticorps à partir de la séquence ou de la structure de la cible, avec épitope fixé au départ. Suite (bioRxiv 2025.05.28.656709) : davantage de calcul à l'inférence, le système itérant sur ses propres sorties. JAM-2 : rapport technique public. Détails internes : non établi.
- **Transférable.** Préciser la cible exacte de la question avant de générer. Consacrer un budget de calcul réglable à l'itération. Évaluer plusieurs qualités en même temps, pas seulement la première.
- **Limites.** Rapports de l'entreprise, sans évaluation indépendante trouvée. L'entreprise reconnaît que les premiers anticorps JAM n'étaient ni entièrement humains ni optimisés. Aucune information visuelle dans les résultats.
- **Proposition pour Genesis.** Council : une fiche de mission structurée, obligatoire avant tout appel payant (population, intervention, comparateur, critère, période). Un réglage « profondeur » fixe le nombre maximal de passes de correction. Chaque passe est conservée avec son gain mesuré ; l'arrêt est automatique quand le gain devient nul.
- **Validation.** Aucune mission ne démarre sans fiche complète. Le plafond de passes et de budget n'est jamais dépassé sur 100 missions simulées. Une courbe qualité contre passes est produite sur un corpus fixe et montre où le gain s'arrête.
- **Sources.** [1](https://www.nabla.bio/), [2](https://www.nabla.bio/platform), [3](https://www.nabla.bio/news/denovo), [4](https://www.nabla.bio/news/de-novo-design-of-epitope-specific-antibodies-against-soluble-and-multipass-membrane-proteins), [5](https://www.biorxiv.org/content/10.1101/2025.01.21.633066.full.pdf), [6](https://www.biorxiv.org/content/10.1101/2025.05.28.656709.full.pdf)

### Terray Therapeutics

Entreprise de découverte de petites molécules, fondée en 2018 à Pasadena. Sa plateforme, appelée tNova en 2024, est présentée depuis novembre 2025 sous le nom EMMI (Experimentation Meets Machine Intelligence). Site : https://www.terraytx.com. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** Molécules synthétisées sur billes, identifiées par code-barres ADN, puis mesurées sur micropuces. Les images sont converties en affinités. L'entreprise annonce plus de 25 milliards de mesures. Présentation à l'écran : non établi.
- **Architecture et principes publiés.** COATI (Kaufman et al., J. Chem. Inf. Model. 2024, 64, 1145-1157) : encodeur-décodeur multimodal contrastif sur texte et représentations 3D des molécules. TerraBind (arXiv 2602.07735) : prédiction d'affinité à partir de représentations structurales grossières, sans générer de coordonnées. EMMI Select, selon l'entreprise : la confiance de chaque prédiction entre dans le choix des molécules à tester.
- **Transférable.** Utiliser l'incertitude comme donnée d'entrée du choix, et non comme simple avertissement. Supprimer une étape coûteuse quand elle n'est pas nécessaire au résultat. Une boucle générer, prédire, choisir, tester, réentraîner.
- **Limites.** Gains annoncés issus d'évaluations internes. Le passage de tNova à EMMI est déduit de la chronologie des communiqués, sans annonce explicite trouvée. Homonyme : EMMI désigne aussi l'European Money Markets Institute.
- **Proposition pour Genesis.** Discovery : choisir les prochains sujets avec la règle publiée UCB1 (Auer, Cesa-Bianchi et Fischer, Machine Learning 2002). Un sujet peu exploré ou incertain reçoit une part du quota ; un sujet fiable garde la sienne. L'écran montre pour chaque choix la valeur estimée, l'incertitude et la raison en une phrase.
- **Validation.** Sur un historique rejoué de 500 cycles, la règle trouve au moins 10 % d'articles pertinents de plus qu'une rotation fixe, à quota égal. Tous les sujets sont visités au moins une fois par période définie. Chaque choix est reproductible à graine fixée.
- **Sources.** [1](https://www.terraytx.com), [2](https://www.terraytx.com/emmi-platform), [3](https://www.terraytx.com/platform), [4](https://terraytx.com/insights/introducing-emmi-where-experimentation-meets-machine-intelligence), [5](https://chemrxiv.org/engage/chemrxiv/article-details/64e8137fdd1a73847f73f7aa), [6](https://researchr.org/publication/KaufmanWUPMWP24)

### Formation Bio

Entreprise pharmaceutique centrée sur le développement clinique assisté par IA, appelée TrialSpark jusqu'au 5 décembre 2023. Outils publics connus : Muse (recrutement, avec OpenAI et Sanofi), Delphi (prédiction d'essais) et ARK (orchestration interne). Site : https://www.formation.bio/technology. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** Delphi : chaque facteur reçoit une estimation et un intervalle de confiance, et le résultat final est une probabilité avec bornes. L'entreprise suit l'évolution des scores à l'arrivée de nouveaux résultats. Elle a structuré 260 000 essais en plus de 6,5 millions de composants (critères, bras, doses, éligibilité).
- **Architecture et principes publiés.** Billet public sur Delphi : agents par domaine en parallèle (biologie de la cible, validation, profil de l'actif, précédents cliniques, génétique humaine), puis un orchestrateur note des facteurs selon deux axes. Les prédictions sont stockées dans des enregistrements immuables et horodatés avant les résultats d'essai. Autre billet : exécution durable pour l'analyse d'indications. Aucun article évalué par les pairs trouvé.
- **Transférable.** Un agent par domaine de preuve. Une incertitude affichée à chaque niveau. Des prédictions scellées avant la réponse, donc vérifiables plus tard. Un schéma d'essai clinique inspiré de la base AACT. Une exécution qui reprend après une panne.
- **Limites.** Aucun chiffre global de calibration publié dans les résultats. Homonyme à écarter : Form Bio. Studio et charte de la marque : non identifiés.
- **Proposition pour Genesis.** Clinica : extraire de chaque essai population, intervention, comparateur, critères et doses dans un schéma fixe. Pour les questions encore ouvertes, enregistrer une estimation avec intervalle dans un journal en ajout seul, chaîné par empreinte SHA-256. À la publication du résultat, afficher l'écart et mettre à jour un diagramme de fiabilité.
- **Validation.** Toute modification du journal est détectée par la chaîne d'empreintes (test d'altération). Après un arrêt brutal, la mission reprend à la dernière étape validée sans double appel payant. Score de Brier calculé et affiché dès 30 questions résolues.
- **Sources.** [1](https://www.formation.bio/technology), [2](https://www.formation.bio/blog/delphi-clinical-trial-prediction-model), [3](https://www.formation.bio/blog/structuring-clinical-trial-data-at-scale), [4](https://www.formation.bio/blog/building-durable-ai-workflows-for-indication-landscaping), [5](https://www.formation.bio/blog/category/tech), [6](https://www.formation.bio/blog/ark-mcp-gateway)

## Intelligence scientifique autonome

### Lila Sciences

Entreprise de Cambridge (Massachusetts), fondée en 2023 par Flagship Pioneering. Elle associe modèles d'IA et laboratoires automatisés (« AI Science Factories ») en sciences de la vie, chimie et matériaux. Site : https://www.lila.ai/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Selon un portrait publié par l'entreprise, l'interface actuelle ressemble à celle d'un agent conversationnel. L'agent montre les expériences qu'il propose et leurs raisons. Autres éléments : non établi.
- **Représentation des données.** L'entreprise décrit la « roue de la science » : idée, plan d'expérience, réalisation, analyse, nouvelle idée. Elle publie des compteurs d'expériences par projet, par exemple 2 942 catalyseurs proposés, synthétisés et testés en trois mois. Forme graphique : non établi.
- **Architecture et principes publiés.** La page publications recense une plateforme en boucle fermée guidée par IA et supervisée par des humains pour la découverte de catalyseurs (arXiv, 2026), et MOSAIC, modèle multimodal reliant structure moléculaire et spectres (NeurIPS 2026). Modèle de raisonnement Lila Iris : propriétaire, non établi.
- **Transférable.** Un cycle scientifique complet, nommé et répété. L'humain fixe question, objectifs et bornes. L'agent expose la raison de chaque proposition. Des compteurs concrets plutôt que des promesses.
- **Limites.** Résultats surtout déclarés par l'entreprise. Une analyse tierce signale que le raisonnement écrit du modèle ne reflète pas toujours le calcul réel. Interface non vue.
- **Proposition pour Genesis.** Council : une roue SVG à cinq segments (question, plan, collecte, vérification, nouvelle question). Un segment ne s'allume que si une tâche réelle y est en cours. Le centre montre les compteurs du cycle : articles lus, affirmations vérifiées, rejets, coût. Chaque proposition d'agent porte sa raison et ses sources.
- **Validation.** Le segment allumé correspond à l'état du moteur dans 100 % des 200 transitions d'un test enregistré. Aucun mouvement quand le moteur est à l'arrêt. Les compteurs sont égaux aux totaux du journal, sans écart.
- **Sources.** [1](https://www.lila.ai/), [2](https://www.lila.ai/tech), [3](https://www.lila.ai/publications), [4](https://www.lila.ai/news/how-an-ai-run-lab-cracked-open-green-hydrogens-catalyst-problem), [5](https://www.lila.ai/news/building-the-ai-nanoscientist), [6](https://www.lila.ai/news/a-new-synthesis-for-the-field-of-open-endedness)

### Periodic Labs

Entreprise fondée en 2025 par Liam Fedus et Ekin Dogus Cubuk. Elle construit des modèles et des laboratoires autonomes pour les sciences physiques, avec les supraconducteurs à haute température comme objectif affiché. Site : https://periodic.com/. Confiance : **faible**.

- **Identité visuelle.** Slogan : « From bits to atoms ». Couleurs relevées par Brandfetch, agrégateur tiers au profil non revendiqué : #F7F2ED (rosé très clair) et #884520 (brun). À considérer comme non officielles. Typographie : non établi.
- **Composition et navigation.** non établi
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Principe déclaré : l'expérience réelle sert de signal d'apprentissage aux agents. La page d'actualités annonce Periodic Neon, modèle affiné sur des résultats de laboratoire pour analyser la diffraction de rayons X ; détails non établis. Travaux publiés antérieurs de Cubuk chez Google DeepMind : GNoME (Merchant et al., Nature 2023, 624, 80-85), réseaux de graphes réentraînés par tours d'apprentissage actif et contrôlés par calculs DFT.
- **Transférable.** Un contrôle extérieur au modèle comme juge du résultat. Des tours successifs dont le taux de réussite est mesuré. Garder les échecs comme données utiles.
- **Limites.** Aucune publication scientifique de l'entreprise trouvée. GNoME n'est pas un produit de Periodic Labs. Site peu documenté dans les résultats. Comparaisons de Periodic Neon non vérifiées.
- **Proposition pour Genesis.** Discovery et Veritas : le verdict de vérification devient le signal qui ajuste les poids du classement explicable. L'ajustement se fait par tours, avec une régression logistique simple et des poids bornés. L'utilisateur voit le taux de réussite par tour et peut revenir aux poids précédents.
- **Validation.** Sur un corpus figé de 1 000 notices annotées, la précision des 20 premiers augmente entre le premier et le cinquième tour. Aucun poids ne sort de ses bornes. Le retour arrière restaure exactement l'ancien classement.
- **Sources.** [1](https://periodic.com/), [2](https://periodic.com/news), [3](https://research.contrary.com/company/periodic-labs), [4](https://techcrunch.com/2025/10/20/top-openai-google-brain-researchers-set-off-a-300m-vc-frenzy-for-their-startup-periodic-labs), [5](https://latent.space/p/periodic), [6](https://spectrum.ieee.org/high-temperature-superconductor-ai-research)

### CuspAI

Entreprise de Cambridge (Royaume-Uni), cofondée par Chad Edwards et Max Welling. Elle se présente comme un moteur de recherche de matériaux. Sa plateforme est nommée MIRA dans la presse. Elle a lancé en juillet 2026 l'AI Materials Foundry, un réseau de plus de 45 membres. Site : https://cusp.ai/. Confiance : **moyen**.

- **Identité visuelle.** Une identité de marque pour Cusp.ai figure au portfolio de Studio Chong. Palette, typographie et logo : non établi. Rien ne confirme que cette identité soit encore en usage.
- **Composition et navigation.** non établi
- **Représentation des données.** L'entreprise communique sous forme d'entonnoir : environ 300 000 milliards de structures explorées, ramenées à 20 candidats prioritaires en six mois environ, pour Kemira. Présentation à l'écran : non établi.
- **Architecture et principes publiés.** kUPS : boîte à outils de simulation publiée en logiciel libre (JAX, licence Apache 2.0), avec Monte-Carlo, dynamique moléculaire et potentiels appris. MaGe : famille de modèles génératifs présentée sur le blog, sans article trouvé. Enchaînement décrit par la presse : génération, simulation, plan de synthèse, essais. Détails de MIRA : non établi.
- **Transférable.** Une question exprimée par propriétés recherchées plutôt que par mots-clés. Un entonnoir chiffré, de l'espace total aux candidats retenus. Des briques de calcul libres et réutilisables.
- **Limites.** Chiffres déclarés par l'entreprise. Le nom MIRA n'apparaît pas dans les pages cusp.ai renvoyées. Le titre de Max Welling varie selon les sources. Le lien avec les réseaux métallo-organiques n'est pas confirmé par les résultats.
- **Proposition pour Genesis.** Discovery : une recherche par propriétés (classe, cible, phase d'essai, type d'étude, période) traduite en requête PubMed visible et modifiable. Un entonnoir SVG en direct montre notices trouvées, dédoublonnées, classées, vérifiées et publiées. Chaque étage est cliquable et donne la raison des exclusions.
- **Validation.** À chaque étage, entrées = sorties + exclusions motivées, vérifié par test automatique. La requête générée est toujours affichée avant exécution. Les chiffres de l'entonnoir sont identiques à ceux du journal.
- **Sources.** [1](https://cusp.ai/), [2](https://cusp.ai/blog/the-ai-materials-foundry-gets-to-work/), [3](https://cusp.ai/blog/launching-our-ai-materials-foundry-and-450-million-series-b/), [4](https://cusp.ai/blog/introducing-mage-our-family-of-generative-models-for-materials-design-at-scale/), [5](https://cusp-ai-oss.github.io/kUPS/), [6](https://pypi.org/project/kups/)

### Orbital Industries (auparavant Orbital Materials)

Changement de nom confirmé par Fortune et The Next Web (mai 2026). Entreprise fondée en 2022 et dirigée par Jonathan Godwin. Elle conçoit des matériaux par IA et vend des équipements pour centres de données : systèmes modulaires et fluides de refroidissement. Site : https://www.orbitalindustries.com/ai-research. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Orb-v3 (Rhodes et al., arXiv 2504.06231, licence Apache 2.0) : potentiels interatomiques universels. La publication décline le modèle en variantes nommées : forces directes ou conservatives, nombre de voisins limité ou non, jeu d'entraînement. OrbMol étend la famille aux molécules. CurieOS, produit annoncé sur le site : détails non établis.
- **Transférable.** Des variantes au nom explicite, qui rendent visible le compromis entre vitesse et rigueur. Un modèle ouvert et réutilisable. Un choix par défaut recommandé et motivé.
- **Limites.** Au Royaume-Uni, des demandes de marque publiées en mai et juillet 2026 restent au nom d'Orbital Materials, Inc. : statut juridique non établi. Nombreux homonymes « Orbital » (cybersécurité, paiement, infrastructure). Identité visuelle non documentée.
- **Proposition pour Genesis.** Veritas : deux profils de vérification nommés. « Rapide » contrôle métadonnées et citations exactes. « Rigoureux » ajoute la comparaison sémantique et une seconde lecture. Le nom du profil, sa durée et son coût figurent sur chaque article. Le profil rigoureux est imposé aux affirmations de dose ou de sécurité.
- **Validation.** Durée, coût et taux d'erreur des deux profils mesurés sur le même corpus de 200 affirmations et publiés dans l'application. 100 % des affirmations de dose ou de sécurité passent par le profil rigoureux. Le profil utilisé est inscrit dans chaque article exporté.
- **Sources.** [1](https://www.orbitalindustries.com/ai-research), [2](https://www.orbitalindustries.com/news/blog/introducing-orb), [3](https://fortune.com/2026/05/28/exclusive-orbital-industries-raises-50-million-series-b-funding-round-ai-to-discover-exotic-new-materials/), [4](https://thenextweb.com/news/orbital-industries-50m-series-b-data-center-cooling), [5](https://www.ipo.gov.uk/t-tmj/tm-journals/2026-029/UK00004411350.html), [6](https://arxiv.org/abs/2504.06231)

### Entalpic

Entreprise parisienne fondée en 2024 par Mathieu Galtier, Alexandre Duval et Victor Schmidt. Elle découvre des matériaux et des procédés chimiques par IA, avec un accent récent sur le dépôt de couches atomiques pour semi-conducteurs. Elle mène LeMaterial avec Hugging Face. Site : https://entalpic.ai/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Pour LeMaterial, projet ouvert : un explorateur de matériaux et un explorateur de diagrammes de phases sur Hugging Face, bâtis sur Dash et des composants de Materials Project. Un tableau de classement public accompagne LeMat-GenBench. Site entalpic.ai : non établi.
- **Représentation des données.** LeMat-Bulk unifie, nettoie et normalise trois bases (Materials Project, Alexandria, OQMD). Les matériaux se parcourent dans un tableau et sur des diagrammes de phases. LeMat-GenBench compare des modèles sur plusieurs axes à la fois : stabilité, nouveauté, diversité.
- **Architecture et principes publiés.** Crystal-GFN (arXiv 2310.04925) : échantillonnage séquentiel du groupe d'espace, de la composition et des paramètres de maille. LeMat-GenBench (arXiv 2512.04562) : plus de stabilité s'accompagne en moyenne de moins de nouveauté et de diversité, aucun modèle ne domine partout. FAENet (Duval, Schmidt et al., ICML 2023) : travail de deux fondateurs, antérieur à l'entreprise. Plateforme interne : décrite dans des livres blancs, détails non établis.
- **Transférable.** Harmoniser les sources avant tout calcul. Évaluer sur plusieurs axes, sans score unique. Publier le banc d'essai avec les données. Montrer les compromis.
- **Limites.** Taille de LeMat-Bulk variable selon les sources (6,7 millions d'entrées annoncées, 5,3 millions de lignes PBE). Aucune information sur la charte visuelle. Lien contractuel entre Crystal-GFN et l'entreprise non établi.
- **Proposition pour Genesis.** Mnemosyne : normaliser médicaments, cibles et maladies vers des identifiants stables (MeSH, numéro de substance PubMed), avec table de synonymes FR, EN et AR. Banc d'essai interne des articles produits sur quatre axes séparés : exactitude, couverture, nouveauté, lisibilité. Affichage en petits multiples SVG, sans moyenne globale.
- **Validation.** Au moins 95 % des synonymes d'une liste de 300 noms rejoignent le bon identifiant. Taux de doublons sous 1 % après normalisation. Le banc d'essai se relance hors ligne et donne deux fois le même résultat.
- **Sources.** [1](https://entalpic.ai/), [2](https://entalpic.ai/publications/), [3](https://entalpic.ai/wp-content/uploads/2025/10/Entalpic_Scientific_White_Paper.pdf), [4](https://huggingface.co/blog/lematerial), [5](https://huggingface.co/spaces/LeMaterial/materials_explorer/blob/main/app.py), [6](https://arxiv.org/abs/2511.05178v1)

### Adaptyv Bio

Laboratoire automatisé suisse accessible à distance. Il teste des protéines soumises par des humains ou des agents d'IA et renvoie des mesures (liaison, expression, thermostabilité, activité). Il anime des concours de conception et la base ouverte Proteinbase, lancée en octobre 2025. Site : https://www.adaptyvbio.com/. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Dépôt par portail web, API, serveur MCP ou intégration Benchling. Chaque expérience suit des états nommés : brouillon, devis, matériel, production, analyse, revue, terminé. Des résultats partiels peuvent être livrés pendant l'analyse. Composition graphique : non établi.
- **Représentation des données.** Résultats d'affinité avec KD, kon, koff, qualité d'ajustement, intervalles de confiance et mesures par réplicat. Le paquet téléchargeable contient les sensorgrammes bruts et les courbes ajustées. Proteinbase relie séquence, structure, méthode de conception et mesure, résultats négatifs compris.
- **Architecture et principes publiés.** Architecture de service documentée : API REST, états d'expérience, notifications par webhook signées en HMAC-SHA256, champ indiquant des résultats absents, partiels ou complets. Aucun algorithme de conception revendiqué dans les pages renvoyées.
- **Transférable.** Un cycle de vie explicite et public. Des événements signés plutôt qu'un sondage permanent. Les données brutes livrées avec l'interprétation. La publication des résultats négatifs. Une évaluation extérieure des modèles.
- **Limites.** Délais et prix variables selon les pages. Noms d'états différents entre documentation et spécification OpenAPI. Interface de Proteinbase non décrite dans les résultats.
- **Proposition pour Genesis.** Moteur de Genesis : une machine à états unique pour chaque mission (brouillon, budget validé, collecte, analyse, revue, terminée, annulée). Chaque transition émet un événement local horodaté. Les animations des huit civilisations ne s'abonnent qu'à ces événements. Les affirmations rejetées restent publiées dans un registre « résultats négatifs ».
- **Validation.** Aucune transition interdite acceptée sur 1 000 séquences aléatoires. 100 % des animations d'état tracées à un identifiant d'événement. Le registre négatif contient toutes les affirmations rejetées, avec motif et source.
- **Sources.** [1](https://www.adaptyvbio.com/), [2](https://docs.adaptyvbio.com/), [3](https://docs.adaptyvbio.com/api-reference/experiments/get-experiment), [4](https://docs.adaptyvbio.com/api-reference/results/get-result), [5](https://docs.adaptyvbio.com/docs/experiment-setup/data-deliverables), [6](https://docs.adaptyvbio.com/api-reference/api-introduction)

### PhysicsX

Entreprise londonienne d'IA pour l'ingénierie. Elle propose des modèles physiques préentraînés et une plateforme pour les entraîner, les valider et les déployer. Ai.rplane est une démonstration publique bâtie sur le modèle LGM-Aero (décembre 2024). Site : https://www.physicsx.ai/. Confiance : **moyen**.

- **Identité visuelle.** Une offre d'emploi décrit un système de marque interne qui couvre typographie, couleur, mise en page, icônes, images, mouvement et 3D. Un portfolio de designer mentionne des jetons de design sémantiques et des thèmes. Valeurs concrètes : non établi.
- **Composition et navigation.** Ai.rplane, selon la presse : l'utilisateur règle charge, poussée, vitesse et envergure, puis la forme et les résultats se mettent à jour en temps réel. Le bouton « Generate design » donne un aperçu d'une zone de l'espace latent. La déformation manuelle est bloquée hors du domaine acceptable. Import et export STL.
- **Représentation des données.** Géométrie 3D d'aéronef avec grandeurs prédites : performance aérodynamique, stabilité, contraintes. La plateforme annonce une quantification de l'incertitude. Encodage visuel : non établi.
- **Architecture et principes publiés.** Aucune publication scientifique trouvée. L'entreprise décrit un préentraînement sur de grandes collections de maillages et de simulations CFD et FEA, puis un affinage avec quelques dizaines de simulations. Architecture interne : non établi. Agents décrits avec accès minimal et décision finale laissée à l'ingénieur.
- **Transférable.** L'exploration directe par curseurs avec réponse immédiate. Des garde-fous visibles aux limites du domaine valide. Des agents aux droits réduits, sous contrôle humain. Des jetons de design sémantiques.
- **Limites.** Performances déclarées par l'entreprise. Interface de la plateforme principale non décrite. Le portfolio cité est une source personnelle.
- **Proposition pour Genesis.** Discovery : un atelier de classement avec curseurs pour récence, niveau de preuve, pertinence et diversité. La liste se réordonne aussitôt, en calcul local, avec la contribution de chaque critère par article. Hors d'une plage testée, le curseur prévient que le classement n'est plus validé. Aucun réglage ne s'applique au planificateur sans confirmation.
- **Validation.** Réordonner 1 000 articles en moins de 100 ms sur la machine de référence. La somme des contributions affichées est égale au score, à l'arrondi près. Un réglage non confirmé ne modifie jamais le planificateur (test automatisé).
- **Sources.** [1](https://www.physicsx.ai/), [2](https://www.physicsx.ai/platform), [3](https://www.physicsx.ai/newsroom/welcome-to-airplane), [4](https://www.digitalengineering247.com/article/free-to-use-aerospace-targetted-ai-model-opens-new-doors-for-plane-optimization), [5](https://aviationweek.com/aerospace/emerging-technologies/physics-based-ai-promises-accelerate-aerospace-design-optimization), [6](https://news.siemens.com/en-us/siemens-physicsx/)

### Polaron

Entreprise londonienne issue de l'Imperial College en 2023, fondée par Isaac Squires, Steve Kench et Sam Cooper. Elle analyse et conçoit la microstructure des matériaux à partir d'images de microscopie, notamment pour les batteries. Site : https://www.polaron.ai/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Outil sans code. Un document de l'entreprise décrit trois gestes : annoter quelques zones pour entraîner la segmentation, un clic pour reconstruire un volume 3D, un autre pour lancer l'analyse. Mise en page et animations : non établi.
- **Représentation des données.** Image de microscopie segmentée au pixel (grains, pores, fissures, phases). Volume 3D reconstruit depuis des images 2D. Mesures dérivées : fractions volumiques, distributions de taille, tortuosité, diffusivité.
- **Architecture et principes publiés.** SliceGAN (Kench et Cooper, Nature Machine Intelligence 2021, 3, 299-305) : réseau antagoniste qui produit un volume 3D à partir d'une image 2D représentative. Son usage exact dans le produit : non établi. Un billet présente la « cohérence », mesure de similarité sémantique qui signale les images éloignées du jeu annoté.
- **Transférable.** Transformer une image en mesures, avec la zone source toujours visible. Prévenir quand une entrée sort du domaine connu, avant l'erreur. Obtenir un résultat utile après quelques annotations. Permettre l'exécution sur la machine du client.
- **Limites.** Reproductibilité entre opérateurs affirmée par l'entreprise, sans étude indépendante trouvée. Le mot « polaron » désigne aussi une quasi-particule en physique. Charte visuelle non documentée.
- **Proposition pour Genesis.** Veritas : un indice de familiarité pour chaque nouvel article, calculé en local par similarité TF-IDF avec le jeu de référence annoté. Sous un seuil, l'article porte le bandeau « hors domaine connu » et passe en revue humaine. Vue de segmentation du résumé : objectif, méthode, résultat et limite surlignés, avec mesures extraites.
- **Validation.** Sur 100 articles hors domaine et 100 articles du domaine, l'aire sous la courbe ROC de l'indice atteint au moins 0,85. Aucun article hors domaine n'est publié sans revue. Le découpage du résumé s'accorde à 85 % ou plus avec une annotation humaine.
- **Sources.** [1](https://www.polaron.ai/), [2](https://www.polaron.ai/platform), [3](https://www.polaron.ai/newsroom/trust-in-microstructure-quantification), [4](https://www.polaron.ai/newsroom/quantifying-and-optimising-solid-state-battery-electrodes), [5](https://www.polaron.ai/newsroom/battery-cell-design-insights), [6](https://www.imperial.ac.uk/news/250657/ai-spinout-polaron-accelerate-design-advanced/)

## Fusion nucléaire

### Commonwealth Fusion Systems

Entreprise de fusion issue du MIT. Elle construit SPARC, un tokamak de démonstration à aimants supraconducteurs à haute température (18 aimants toroïdaux), puis prépare ARC, sa centrale. Site : https://cfs.energy. Confiance : **élevé**.

- **Identité visuelle.** Identité et site conçus par l'agence Upstatement. L'identité dérive de la disposition des aimants du tokamak : logo radial fait de formes blanches évoquant des rayons de soleil, base graphique épurée inspirée des dessins de brevets. Typographie et codes couleur : non établi.
- **Composition et navigation.** non établi
- **Représentation des données.** Jumeau numérique de SPARC annoncé au CES 2026 avec NVIDIA et Siemens : une réplique virtuelle fonctionne à côté de la machine et sert à comparer résultats expérimentaux et simulations.
- **Architecture et principes publiés.** Architecture annoncée : données d'ingénierie, de fabrication et d'exploitation issues de Siemens Xcelerator, combinées à des modèles physiques classiques, des modèles d'IA et NVIDIA Omniverse. Aucun algorithme publié n'a été identifié dans les résultats.
- **Transférable.** Faire dériver le signe graphique de la structure réelle du système. Afficher l'attendu à côté de l'observé.
- **Limites.** Site non vu : l'identité est décrite d'après l'agence. Les capacités du jumeau sont des annonces des partenaires. SPARC n'était pas encore en service dans les sources de 2026.
- **Proposition pour Genesis.** Sceau radial SVG original à 8 segments, un par civilisation, au trait technique. Chaque segment est tracé à partir de deux valeurs du bus d'événements : débit attendu (contour) et débit observé (remplissage). Un clic ouvre l'écart détaillé. Aucun segment ne bouge sans événement.
- **Validation.** Rejeu d'un journal de 1 000 événements : l'état affiché de chaque segment égale l'état calculé dans 100 % des cas, avec un retard d'affichage inférieur à 500 ms.
- **Sources.** [1](https://upstatement.com/case-study/commonwealth-fusion-systems), [2](https://datacenterdynamics.com/en/news/cfs-partners-with-nvidia-siemens-to-build-ai-digital-twin-for-sparc-fusion-reactor/), [3](https://www.ans.org/news/2026-01-08/article-7659/cfs-working-with-nvidia-siemens-on-sparc-digital-twin/), [4](https://blogs.sw.siemens.com/news/advancing-commercial-fusion/), [5](https://blog.cfs.energy/?p=464)

### Thea Energy

Entreprise de fusion qui remplace les aimants 3D complexes du stellarator par des bobines planes pilotées par logiciel. Projets : Eos (machine) et Helios (centrale, 12 grandes bobines et 324 petites bobines de mise en forme). Site : https://thea.energy. Confiance : **moyen**.

- **Identité visuelle.** Le site référence des variantes noire, blanche et claire du logo, et des règles de marque existent. Typographie, palette et agence : non établi.
- **Composition et navigation.** non établi
- **Représentation des données.** Dans l'article Canis, le champ mesuré est comparé au champ prédit, avec un écart de moins de 1 % en boucle fermée. Représentation sur le site : non établi.
- **Architecture et principes publiés.** Principes publiés : sélection de bobines par régression parcimonieuse (« Planar Coil Optimization for the Eos Stellarator using Sparse Regression », arXiv 2502.07702) ; contrôle en boucle fermée d'un réseau 3×3 (« Canis », arXiv 2503.18960) ; contrôle multi-cadence du plasma (« Overview of the Helios Design », arXiv 2512.08027).
- **Transférable.** Beaucoup d'éléments simples, réglables un par un, plutôt qu'un seul composant complexe. La parcimonie rend le résultat lisible.
- **Limites.** Site non vu : aucune description de l'interface. Les performances viennent de l'entreprise. Une partie des articles est en prépublication.
- **Proposition pour Genesis.** Classement parcimonieux dans Discovery : régression à pénalité L1 entraînée sur les choix de l'utilisateur, limitée à 8 critères non nuls (type d'étude, récence, cible, etc.). Chaque critère a un curseur et une barre de contribution signée. Le classement se recalcule localement.
- **Validation.** Au plus 8 critères actifs. La somme des contributions égale le score à 1e-6 près. Reclassement de 500 articles en moins de 100 ms.
- **Sources.** [1](https://thea.energy/eos/), [2](https://arxiv.org/pdf/2502.07702), [3](https://arxiv.org/pdf/2503.18960), [4](https://arxiv.org/html/2512.08027v3), [5](https://brandfetch.com/thea.energy), [6](https://thea.energy/press-release/thea-energy-demonstrates-performance-and-controllability-of-small-and-simple-magnets-for-fusion-energy/)

### Proxima Fusion

Entreprise munichoise issue de l'Institut Max-Planck de physique des plasmas. Elle conçoit des stellarators quasi-isodynamiques à aimants supraconducteurs : démonstrateur Alpha, centrale Stellaris. Site : https://proximafusion.com. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Rubriques visibles dans les URL : technologie, à propos, carrières, actualités. Composition, interactions et animations : non établi.
- **Représentation des données.** Jeu de données ouvert ConStellaration : environ 158 000 frontières de plasma, avec équilibres et métriques. Trois bancs d'essai progressifs et un espace public de type classement.
- **Architecture et principes publiés.** Publié : « ConStellaration » (arXiv 2506.19583, NeurIPS 2025) avec code de référence, scripts d'évaluation et solutions de base ; « Stellaris » (Fusion Engineering and Design, vol. 214, 114868, 2025) ; VMEC++, solveur d'équilibre sous licence MIT, cœur C++ et API Python. StarFinder est un cadre interne : contenu non détaillé ici.
- **Transférable.** Publier ensemble données, script d'évaluation et solution de base. Rendre toute amélioration comparable.
- **Limites.** Site non vu : identité visuelle inconnue. Les bancs d'essai portent sur la physique, seule la méthode est transposable.
- **Proposition pour Genesis.** Banc d'essai interne versionné dans Genesis : corpus PubMed gelé et annoté, script unique, deux bases de référence (tri par date, BM25). Le Council affiche un tableau de classement des versions d'agents, avec empreinte du corpus et date.
- **Validation.** Deux exécutions donnent des scores identiques. Une version d'agent n'est promue que si son nDCG@10 ne baisse pas de plus de 0,01 par rapport à la version en place.
- **Sources.** [1](https://proximafusion.com/), [2](https://www.proximafusion.com/technology), [3](https://arxiv.org/html/2506.19583v2), [4](https://neurips.cc/virtual/2025/poster/121685), [5](https://publikationen.bibliothek.kit.edu/1000179851), [6](https://www.proximafusion.com/press-news/introducing-vmecpp-open-source-software-for-fusion-research)

### Type One Energy

Entreprise de fusion à stellarator. Infinity One est la plateforme de vérification prévue sur le site Bull Run de la TVA. Infinity Two est la centrale prévue ensuite. Site : https://typeoneenergy.com/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Rubriques visibles dans les URL : technologie, blog, annonces. Composition, interactions et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Base physique d'Infinity Two publiée dans un numéro spécial du Journal of Plasma Physics (2025) : un éditorial et six articles évalués par les pairs, découpés par sous-système (plasma, aimants, divertor, couverture). Article central : Hegna et al., « The Infinity Two Fusion Pilot Plant Baseline Plasma Physics Design ».
- **Transférable.** Vérifier l'ingénierie sur une plateforme dédiée avant la production. Documenter chaque sous-système séparément.
- **Limites.** Site non vu : design inconnu. La puissance annoncée d'Infinity Two varie selon les communiqués (350 ou 400 MWe). À ne pas confondre avec T1 Energy, entreprise solaire remontée par les recherches.
- **Proposition pour Genesis.** Mise en service par paliers pour chaque agent : palier 1 sur corpus enregistré, palier 2 sur tirage réel plafonné, palier 3 en production. Chaque palier a une fiche de conception courte et des critères d'entrée. L'interface affiche le palier de chaque agent par un repère à trois crans.
- **Validation.** Aucun agent n'atteint le palier 3 sans rapport de test signé d'une empreinte. Un test automatisé tente de forcer le passage et doit échouer dans 100 % des cas.
- **Sources.** [1](https://typeoneenergy.com/), [2](https://typeoneenergy.com/our-technology/), [3](https://cambridge.org/core/journals/journal-of-plasma-physics/collections/physics-basis-of-the-infinity-two-fusion-power-plant), [4](https://www.cambridge.org/core/journals/journal-of-plasma-physics/article/infinity-two-fusion-pilot-plant-baseline-plasma-physics-design/EFAA8FF6D37C95272E9F53AEFFE087A7), [5](https://typeoneenergy.com/insights-announcements/type-one-energy-initial-licensing-application-bull-run/)

### Pacific Fusion

Entreprise de fusion inertielle par impulsions électriques. Son système assemble des modules identiques à générateur de Marx adapté en impédance (IMG), une chambre et de petites cibles. Objectif annoncé : gain net d'installation en 2030. Site : https://www.pacificfusion.com. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Rubriques visibles dans les URL : technologie, ressources, actualités, et un portail distinct pour les utilisateurs scientifiques. Composition, interactions et animations : non établi.
- **Représentation des données.** L'entreprise publie des comptes de tirs : plus de 3 000 sur le prototype Sirius avec le LLNL, plus de 1 000 tirs de qualification sur un module à l'échelle d'environ un tiers. Elle compare données expérimentales et simulation.
- **Architecture et principes publiés.** Principes publiés : « Affordable, manageable, practical, and scalable (AMPS) high-yield and high-gain inertial fusion » (arXiv 2504.10680). Outils de simulation fondés sur FLASH, comparés à six cas de référence selon l'entreprise.
- **Transférable.** Modules identiques répétés. Chaque essai est numéroté, comparé à une prédiction et conservé.
- **Limites.** Site non vu : design inconnu. Les chiffres viennent surtout de l'entreprise et de son partenaire.
- **Proposition pour Genesis.** Journal de tirs : chaque mission d'agent reçoit un numéro, ses paramètres, une prédiction (durée, coût, nombre d'articles) et le résultat observé. Une bande SVG affiche les 200 dernières missions ; la hauteur du trait est l'écart entre prédit et observé.
- **Validation.** 100 % des missions ont un numéro, une prédiction et un résultat enregistrés avant affichage. Le compteur affiché égale le nombre de lignes du journal.
- **Sources.** [1](https://www.pacificfusion.com/technology/pulser-fusion), [2](https://www.pacificfusion.com/resources/the-invention-of-sirius-and-what-we-ve-learned-from-3-000-shots-at-lawrence-livermore-national-laboratory), [3](https://www.pacificfusion.com/resources/validating-the-next-building-block-toward-affordable-fusion-power), [4](https://pacificfusion.com/updates/validating-the-path-to-fusion-ignition), [5](https://arxiv.org/html/2504.10680v1), [6](https://www.ans.org/news/2026-07-20/article-8217/llnl-and-pacific-fusion-achieve-3000shot-milestone-with-sirius-pulsedpower-prototype/)

## Robotique et intelligence autonome

### Physical Intelligence

Entreprise de modèles fondamentaux pour robots, stylisée Pi ou π. Elle publie les modèles π0, π0-FAST et π0.5 et le dépôt ouvert openpi. Site : https://www.pi.website/. Confiance : **élevé**.

- **Identité visuelle.** Nom stylisé Pi ou π. Typographie, couleurs et agence : non établi.
- **Composition et navigation.** La page d'accueil liste les travaux de recherche, chacun avec un résumé et une date. Interactions et animations : non établi.
- **Représentation des données.** L'article sur l'exécution en temps réel compare la performance selon le délai d'inférence : la méthode proposée reste stable jusqu'à +200 ms selon les auteurs.
- **Architecture et principes publiés.** Publié : π0, modèle vision-langage-action à flow matching avec un expert d'action, contrôle jusqu'à 50 Hz (arXiv 2410.24164) ; « Real-Time Execution of Action Chunking Flow Policies » (arXiv 2506.07339), qui calcule le bloc d'actions suivant pendant l'exécution du bloc courant et vise leur continuité.
- **Transférable.** Exécuter un bloc pendant que le suivant se prépare. Raccorder les deux sans rupture malgré la latence.
- **Limites.** Site non vu : design inconnu. La méthode concerne des bras robotisés ; seul le principe de continuité est repris.
- **Proposition pour Genesis.** Moteur d'animation tolérant à la latence : chaque flux du Canvas joue un segment déjà confirmé par des événements. À l'arrivée de nouveaux événements, le segment suivant part de la position et de la vitesse courantes. Sans événement, le flux ralentit puis s'arrête et affiche « en attente ».
- **Validation.** Avec des événements retardés de 200 ms : 55 images/s au minimum, aucun saut de position supérieur à 2 px entre deux images, arrêt visible en moins de 2 s sans événement.
- **Sources.** [1](https://www.pi.website/), [2](https://pi.website/research/real_time_chunking), [3](https://arxiv.org/html/2506.07339v2), [4](https://arxiv.org/html/2410.24164), [5](https://github.com/Physical-Intelligence/openpi), [6](https://en.wikipedia.org/wiki/Physical_Intelligence_Inc.)

### Skild AI

Entreprise de robotique qui développe le Skild Brain, un modèle unique présenté comme utilisable sur quadrupèdes, humanoïdes, bras de table et manipulateurs mobiles. Site : https://www.skild.ai/. Confiance : **moyen**.

- **Identité visuelle.** Des offres d'emploi montrent une marque construite en interne avec un directeur de création. Aucune identité publiée ni agence trouvée. Typographie et couleurs : non établi.
- **Composition et navigation.** non établi
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Aucun article scientifique identifié. Le blog décrit une hiérarchie : une politique de haut niveau alimente un contrôleur rapide de bas niveau ; pré-entraînement en simulation et sur vidéos, puis ajustement sur données réelles.
- **Transférable.** Un même contrat de commande pour des corps différents. Continuer à fonctionner quand un membre manque.
- **Limites.** Site non vu : identité visuelle en cours de construction selon les offres d'emploi. Les capacités d'adaptation sont déclarées par l'entreprise et ses partenaires.
- **Proposition pour Genesis.** Contrat de mission unique pour les 8 civilisations : même format d'objectif, d'état et de résultat, avec un adaptateur par civilisation. Si une source ou une clé tombe, l'adaptateur passe en mode dégradé annoncé et les autres continuent.
- **Validation.** Test de panne : couper un adaptateur à la fois. Les 7 autres terminent 100 % de leurs missions indépendantes et la panne est affichée en moins de 5 s.
- **Sources.** [1](https://www.skild.ai/), [2](https://www.skild.ai/blogs/building-the-general-purpose-robotic-brain), [3](https://www.skild.ai/blogs/one-policy-all-scenarios), [4](https://jobs.menlovc.com/companies/skild-ai-2-f6421003-ec91-4d3f-808a-fbe87250aaab/jobs/79844555-senior-designer-brand-identity-contract), [5](https://www.therobotreport.com/skild-ai-raises-1-4b-building-omni-bodied-robot-skild-brain/)

### FieldAI

Entreprise d'Irvine fondée en 2023. Ses Field Foundation Models donnent une autonomie à des robots variés dans des lieux non structurés, sans carte ni GPS. Site : https://www.fieldai.com/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Rubriques visibles dans les URL : technologie, solutions par secteur, équipe, actualités. Composition, interactions et animations : non établi.
- **Représentation des données.** Selon des analyses tierces, le système maintient une distribution de probabilité des états possibles de l'environnement, et non une carte unique. Interface opérateur : non établi.
- **Architecture et principes publiés.** Principe publié avant l'entreprise par l'équipe de son PDG Ali Agha au JPL : « NeBula » (arXiv 2103.11470), raisonnement et décision dans l'espace des croyances, avec planification consciente du risque. Les modèles actuels de FieldAI sont propriétaires : aucun détail affirmé ici.
- **Transférable.** Annoncer sa confiance avant d'agir. Laisser l'utilisateur fixer un seuil de risque.
- **Limites.** Site non vu : interface de mission inconnue. Aucun lien technique direct entre NeBula et les produits actuels n'est affirmé.
- **Proposition pour Genesis.** État de croyance dans Veritas : chaque affirmation porte trois probabilités (soutenue, contredite, preuves insuffisantes), mises à jour à chaque nouvelle source. Un curseur de seuil de risque commande la publication. Sous le seuil, l'agent s'abstient et indique la preuve manquante.
- **Validation.** Sur 300 affirmations annotées : erreur de calibration (ECE) au plus égale à 0,10. Aucune affirmation publiée sous le seuil choisi.
- **Sources.** [1](https://www.fieldai.com/), [2](https://www.fieldai.com/technology), [3](https://arxiv.org/abs/2103.11470v4), [4](https://spectrum.ieee.org/amp/autonomy-unstructured-field-ai-2667869321), [5](https://research.contrary.com/report/fieldai), [6](https://techcrunch.com/2025/08/20/fieldai-raises-405m-to-build-universal-robot-brains)

### Generalist AI

Entreprise de modèles fondamentaux pour la robotique : GEN-0 (novembre 2025), GEN-1 (avril 2026) et suites. Entraînement annoncé sur des centaines de milliers d'heures de manipulation réelle. Site : https://generalistai.com. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Le site a un blog de recherche avec des billets datés par modèle. Composition, interactions et animations : non établi.
- **Représentation des données.** Le billet GEN-0 décrit un explorateur interne : les étiquettes de langage sont projetées en t-SNE ; une requête en texte mène à la région la plus proche et montre un échantillon de vidéos. Il ne couvre que moins de 1 % des données.
- **Architecture et principes publiés.** Aucun article scientifique identifié. Le blog décrit des lois d'échelle et un « Harmonic Reasoning » (penser et agir en même temps). Architecture propriétaire : aucun détail affirmé ici.
- **Transférable.** Explorer un grand corpus par une carte interrogeable en texte, avec des exemples réels à chaque région.
- **Limites.** Site non vu : l'explorateur est interne et non public. Lois d'échelle et taux de réussite sont déclarés par l'entreprise.
- **Proposition pour Genesis.** Carte sémantique du corpus dans Mnemosyne : vecteurs calculés localement, projection 2D précalculée, rendu WebGL en points. Une requête FR, EN ou AR centre la région la plus proche et affiche 5 articles réels. Une note rappelle que la distance à l'écran est approximative.
- **Validation.** 10 000 points affichés à 50 images/s au minimum. Les 5 articles affichés sont les 5 plus proches dans l'espace d'origine, vérifiés par calcul exact sur 50 requêtes.
- **Sources.** [1](https://generalistai.com/blog/nov-04-2025-GEN-0), [2](https://generalistai.com/blog/apr-02-2026-GEN-1), [3](https://generalistai.com/blog), [4](https://www.humanoidsdaily.com/news/generalist-ai-unveils-gen-0-claims-scaling-laws-for-robotics-backed-by-270-000-hours-of-real-world-data)

### Figure AI

Entreprise de robots humanoïdes : Figure 01, 02 et 03. Ses modèles Helix et Helix 02 pilotent le robot à partir de la vision et du langage. Site : https://www.figure.ai/. Confiance : **élevé**.

- **Identité visuelle.** Marque conçue par Red Antler autour de l'idée « Industrial Enlightenment » : système épuré, technologique et optimiste. Un blog tiers peu fiable décrit un symbole de quatre carrés reliés évoquant un F. Police et palette confirmées : non établi.
- **Composition et navigation.** Film de lancement de Territory Studio : des lignes d'énergie figurent le mouvement humain, mêlées au processus de développement mécanique. Rubriques visibles dans les URL : Figure, Helix, actualités, entreprise. Interactions du site : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Publié par l'entreprise sur son site : Helix sépare un système 2 lent (modèle vision-langage, 7 à 9 Hz) et un système 1 rapide (contrôle à 200 Hz). Helix 02 ajoute un réseau de contrôle du corps entier à 1 kHz. Pas d'article évalué par les pairs identifié.
- **Transférable.** Découpler une boucle lente de raisonnement et une boucle rapide d'exécution. Chacune évolue séparément.
- **Limites.** Site non vu : identité décrite d'après les agences. Les performances sont celles de l'entreprise.
- **Proposition pour Genesis.** Deux boucles séparées dans Electron : les agents (réseau, modèle de langage) tournent dans un processus utilitaire lent ; le rendu tourne dans la fenêtre à la cadence de l'écran. Les deux échangent seulement un petit état d'intention versionné. Une panne lente ne fige jamais l'écran.
- **Validation.** Pendant 10 appels simultanés au modèle de langage : aucune tâche de plus de 50 ms sur le fil d'interface et réponse à un clic en moins de 100 ms (95e centile).
- **Sources.** [1](https://figure.ai/news/helix), [2](https://www.figure.ai/news/helix-02), [3](https://www.figure.ai/news/introducing-figure-03), [4](https://www.redantler.com/work/figure), [5](https://territorystudio.com/project/figure/), [6](https://www.designyourway.net/blog/figure-ai-logo/)

## Informatique quantique

### PsiQuantum

Entreprise d'informatique quantique photonique. Elle a présenté la puce Omega en 2025, fabriquée chez GlobalFoundries, et le logiciel Construct pour concevoir des algorithmes tolérants aux fautes. Site : https://www.psiquantum.com. Confiance : **élevé**.

- **Identité visuelle.** Des offres d'emploi décrivent un poste interne chargé de l'identité visuelle et d'un système de design. Typographie et palette : non établi.
- **Composition et navigation.** Construct regroupe Circuit Designer (éditeur visuel de circuits), Workbench (bibliothèque Python) et Resource Analyzer. Site vitrine : non établi.
- **Représentation des données.** Resource Analyzer propose un graphe d'appels interactif, un graphe en flammes proportionnel au coût total, une carte d'intensité de couleur pour les points chauds, plusieurs métriques et des filtres.
- **Architecture et principes publiés.** Publié : « Fusion-based quantum computation » (Nature Communications, vol. 14, 912, 2023) : petits états ressources intriqués et mesures de fusion. Plateforme Omega décrite dans Nature (doi 10.1038/s41586-025-08820-7). Outils ouverts : QREF (format) et Bartiq (estimation de ressources).
- **Transférable.** Montrer le coût par hiérarchie d'appels et faire ressortir les points chauds.
- **Limites.** Site non vu : Construct est décrit d'après sa documentation. Son accès est présenté tantôt comme ouvert, tantôt comme restreint.
- **Proposition pour Genesis.** Analyseur de coût dans le Council : graphe en flammes SVG mission, agent, appel. La largeur vaut le coût en jetons, en euros ou en secondes, au choix. Les points chauds sont signalés par une étiquette en plus de la couleur. Un clic ouvre l'appel d'origine.
- **Validation.** La somme des feuilles égale l'usage renvoyé par l'API à moins de 1 % près. Le poste le plus coûteux est trouvé en moins de 10 s par 4 testeurs sur 5.
- **Sources.** [1](https://docs.construct.psiquantum.com/resource-analyzer/index.html), [2](https://www.psiquantum.com/news-import/inside-construct), [3](https://construct.psiquantum.com/), [4](https://www.nature.com/articles/s41467-023-36493-1), [5](https://psiquantum.com/omega), [6](https://builtin.com/job/visual-designer/3458840)

### QuEra Computing

Entreprise d'ordinateurs quantiques à atomes neutres. Sa machine Aquila est accessible par Amazon Braket. Elle publie l'outil ouvert Bloqade. Site : https://www.quera.com/. Confiance : **élevé**.

- **Identité visuelle.** Kit média officiel (version indexée il y a plus d'un an) : logo noir sur blanc et blanc sur noir, icône grise à quatre carrés. Couleurs principales #670EFF et #FF5900 ; neutres #110830, #1A2340, #FFFFFF ; complémentaires #EF2F55 et #FFCD37. Police : non établi.
- **Composition et navigation.** non établi
- **Représentation des données.** Bloqade affiche des images fixes ou des animations d'un programme : atomes en points, trajets en flèches, passage du pointillé au trait plein à l'activation d'un piège. Une proposition de code publique décrit un débogueur montrant l'occupation des sites et le détail d'un trajet au survol.
- **Architecture et principes publiés.** Bloqade est une pile logicielle ouverte avec langages dédiés et compilateur. La version Julia est sous licence Apache 2.0. Le même programme sert au calcul, à l'émulation et à l'affichage.
- **Transférable.** Une grammaire visuelle minimale et stable. L'animation est générée depuis le programme réel, et avance pas à pas.
- **Limites.** Site non vu : la palette vient du kit média et peut avoir changé ; Brandfetch en liste une autre. Homonymes à écarter : quera.io et quera.org.
- **Proposition pour Genesis.** Lecteur de missions en Canvas : articles en points, transferts en flèches, pointillé pour prévu et trait plein pour effectué. Il lit le journal d'événements, en direct ou en rejeu, avec avance pas à pas et export d'une image SVG. Palette propre à Genesis, sans reprise de celle de QuEra.
- **Validation.** Pour un même journal et un même instant, l'image en direct et l'image en rejeu ont la même empreinte. Aucun point ne se déplace sans événement associé.
- **Sources.** [1](https://www.quera.com/), [2](https://www.quera.com/media-kit), [3](https://www.quera.com/blog-posts/programming-neutral-atoms-inside-bloqades-new-software-stack), [4](https://github.com/QuEraComputing/bloqade-lanes/pull/982), [5](https://github.com/QuEraComputing/Bloqade.jl), [6](https://www.quera.com/bloqade)

### Atom Computing

Entreprise d'ordinateurs quantiques à atomes neutres piégés optiquement. Elle travaille avec Microsoft sur des qubits logiques et sur la machine Magne (50 qubits logiques prévus). Site : https://atom-computing.com/. Confiance : **moyen**.

- **Identité visuelle.** Guide de marque de 2021 : logo bicolore préféré, version noire et version blanche inversée. Le guide a des sections palette, typographie et éléments graphiques, mais leur contenu n'est pas apparu dans les résultats.
- **Composition et navigation.** Rubriques visibles dans les URL : technologie, à propos, actualités et ressources, ressources médias. Interactions et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Principe présenté par Microsoft : un qubit logique est réparti sur plusieurs qubits physiques (28 logiques à partir de 112 physiques dans une démonstration), avec détection et correction des pertes. Atom Computing diffuse aussi un document technique de 2026 sur le code torique.
- **Transférable.** La fiabilité vient de la redondance et de contrôles croisés, pas d'un élément parfait. Une perte est détectée et remplacée.
- **Limites.** Site non vu : palette et police non obtenues. État réel de Magne fin 2026 non confirmé. Les chiffres varient selon les sources (28 ou 20 qubits logiques pour un même test).
- **Proposition pour Genesis.** Extraction redondante dans Clinica : trois passes indépendantes relèvent effectif, dose et critère principal d'un essai. Un contrôle compare les passes, repère une valeur absente ou divergente et relance seulement ce champ. L'interface montre trois points par valeur, pleins si concordants.
- **Validation.** Injection de 10 % de valeurs fausses ou absentes sur 200 champs : au moins 95 % sont détectées, avec moins de 5 % de fausses alertes.
- **Sources.** [1](https://atom-computing.com/), [2](https://atom-computing.com/wp-content/uploads/2021/09/ATOM_BRAND_GUIDELINES_Website.pdf), [3](https://atom-computing.com/news-resources/media-resources/), [4](https://atom-computing.com/wp-content/uploads/2026/06/AtomComputing_QuantumErrorCorrectionwithToricCode.pdf), [5](https://azure.microsoft.com/en-us/blog/quantum/2024/11/19/microsoft-and-atom-computing-offer-a-commercial-quantum-machine-with-the-largest-number-of-entangled-logical-qubits-on-record/), [6](https://spectrum.ieee.org/neutral-atom-quantum-computing)

### Diraq

Entreprise dirigée par son fondateur Andrew Dzurak. Elle conçoit des processeurs quantiques à qubits de spin dans des transistors silicium modifiés, fabriqués en fonderie standard. Site : https://www.diraq.com/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Rubriques visibles dans les URL : technologie, articles de recherche, analyses, actualités. Composition, interactions et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Publié avec imec : « Industry-compatible silicon spin-qubit unit cells exceeding 99% fidelity » (Nature, 2025, doi 10.1038/s41586-025-09531-9). Les résultats portent sur des dispositifs tirés au hasard, et non sur les meilleurs exemplaires. Aucun algorithme logiciel identifié.
- **Transférable.** Évaluer sur un tirage aléatoire et publier toutes les opérations, pas seulement le meilleur cas.
- **Limites.** Site non vu : design inconnu. Les chiffres viennent des communiqués et de la prépublication ; l'article Nature n'a pas été ouvert.
- **Proposition pour Genesis.** Contrôle qualité par tirage aléatoire : chaque semaine, 30 articles produits sont tirés avec une graine enregistrée et relus selon une grille fixe. Le rapport montre toute la distribution en nuage de points, y compris les échecs, et jamais une sélection de réussites.
- **Validation.** Le tirage est reproductible avec la graine. Le rapport affiche le taux de conformité avec un intervalle de confiance à 95 % et un effectif d'au moins 30.
- **Sources.** [1](https://www.diraq.com/), [2](https://www.diraq.com/technology), [3](https://www.diraq.com/research-papers), [4](https://www.unsw.edu.au/newsroom/news/2025/09/quantum-computer-chips-clear-major-manufacturing-hurdle), [5](https://thequantuminsider.com/2025/09/25/imec-and-diraq-report-in-nature-that-industrial-silicon-qubits-reach-fidelity-needed-for-error-correction/), [6](https://arxiv.org/html/2410.15590v2)

### Alice & Bob

Entreprise fondée en 2020, basée à Paris et à Boston. Elle construit un ordinateur quantique à qubits de chat et a lancé la bibliothèque ouverte Dynamiqs. Site : https://alice-bob.com/. Confiance : **élevé**.

- **Identité visuelle.** Chat noir dans un cercle doré, redessiné en 2020 par Natasha Bourguet. Le cercle évoque le cryostat, le jaune ses pièces dorées. Mascotte nommée Sigma. Mot-symbole plus affirmé depuis avril 2026. Graphisme inspiré de la bande dessinée, en rupture avec le bleu du secteur. Police et codes couleur : non établi.
- **Composition et navigation.** non établi
- **Représentation des données.** Dynamiqs trace ses résultats avec Matplotlib et un style graphique propre à la bibliothèque. Représentation sur le site : non établi.
- **Architecture et principes publiés.** Publié : « LDPC-cat codes for low-overhead quantum computing in 2D » (arXiv 2401.09541) et « Elevator Codes » (arXiv 2601.10786). Principe : le matériel réduit fortement un type d'erreur, un code classique corrige surtout l'autre. Dynamiqs : simulation différentiable sur GPU, fondée sur JAX.
- **Transférable.** Un signe a une raison technique racontable. Traiter différemment deux types d'erreur au lieu de les corriger pareil.
- **Limites.** Site non vu : identité décrite d'après le blog et la presse. Gains des Elevator Codes en prépublication. Auteur du mot-symbole de 2026 non trouvé.
- **Proposition pour Genesis.** Correction asymétrique dans Veritas et Scriptoria : l'affirmation sans source est rendue impossible par le format (chaque phrase exige un PMID et un extrait). Les omissions sont ensuite cherchées par passes répétées. En parallèle, chaque civilisation reçoit un signe SVG original avec une justification écrite d'une phrase.
- **Validation.** Aucune phrase factuelle exportée sans PMID et extrait. Le taux d'omission est mesuré avant et après les passes, sur 50 articles annotés, et baisse d'au moins 30 %.
- **Sources.** [1](https://alice-bob.com/), [2](https://alice-bob.com/blog/a-logo-that-grew-up/), [3](https://alice-bob.com/blog/meet-sigma/), [4](https://alice-bob.com/newsroom/alice-bob-unveils-refined-brand-identity-as-quantum-computing-moves-towards-early-commercialization/), [5](https://www.marketingweek.com/quantum-computing-brand-science/), [6](https://arxiv.org/html/2401.09541v2)

## Industrie spatiale

### Varda Space Industries

Entreprise qui transforme des matériaux, dont des médicaments, en microgravité puis les ramène sur Terre dans des capsules de la série W. La mission W-1 a produit la forme III du ritonavir. Site : https://www.varda.com. Confiance : **élevé**.

- **Identité visuelle.** Des offres d'emploi décrivent une direction de marque interne, avec renfort d'agences et d'indépendants. Palette et typographie fiables : non établi.
- **Composition et navigation.** Une page par mission (W-1, W-2, W-3, etc.) avec dates de lancement et de rentrée, plus une page plateforme et un centre média. Interactions et animations : non établi.
- **Représentation des données.** L'étude sur le ritonavir compare un échantillon de vol à quatre flacons témoins : amorphe, forme I, forme II et forme III.
- **Architecture et principes publiés.** Pas d'algorithme identifié. Étude diffusée par l'entreprise : « Return of the Ritonavir: A Study on the Stability of Pharmaceuticals Processed in Orbit and Returned to Earth ». Son évaluation par les pairs n'est pas confirmée.
- **Transférable.** Une fiche identique par mission. Des témoins explicites. La forme solide d'un médicament traitée comme une donnée à part entière.
- **Limites.** Site non vu : seules les URL et les extraits sont connus. La palette de Brandfetch vient d'un profil non revendiqué et n'est pas retenue. Dates parfois divergentes d'une page à l'autre.
- **Proposition pour Genesis.** Nœud « forme solide » dans Molecularis : molécule, formes connues (amorphe, polymorphes, sels), conditions d'obtention, niveau de preuve et PMID. Une fiche SVG compare les formes côte à côte. Le ritonavir sert de cas de référence.
- **Validation.** Sur 20 résumés annotés : précision d'au moins 0,90 pour le couple molécule et forme. Pour le ritonavir, la forme amorphe et les formes I, II et III sont retrouvées, chacune avec une source.
- **Sources.** [1](https://www.varda.com/platform), [2](https://www.varda.com/mission/w-1), [3](https://www.varda.com/mission/w-3), [4](https://www.varda.com/papers/1711063046-return-of-the-ritonavir-a-study-on-the-stability-of-pharmaceuticals-processed-in-orbit-and-returned-to-earth.pdf), [5](https://jobs.generalcatalyst.com/companies/varda-space-industries-2/jobs/100035653-brand-creative-lead), [6](https://brandfetch.com/varda.com)

### Vast

Entreprise de Long Beach qui développe des stations spatiales habitées. Haven-1 est sa première station : environ 45 m³, quatre personnes, missions de 10 jours. Site : https://www.vastspace.com. Confiance : **moyen**.

- **Identité visuelle.** Refonte de 2024 par l'agence Manual, inspirée du modernisme de la NASA des années 1970. Mot-symbole aux angles arrondis et aux terminaisons carrées, symbole séparé, deux styles typographiques aux rôles distincts. Une source secondaire cite la police Owners Medium, une palette simplifiée et des chiffres gras dessinés sur mesure.
- **Composition et navigation.** Une source secondaire décrit une grille de réticules en croix, inspirée des repères des photos lunaires de la NASA. Navigation et animations du site : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** non établi
- **Transférable.** Une grille de repères visible sert de système de mesure. Des chiffres soignés donnent de l'autorité aux indicateurs. Précision et chaleur coexistent.
- **Limites.** Site non vu : grille, police et chiffres reposent sur un seul article secondaire. Date de lancement de Haven-1 contradictoire : mai 2026 ou 2027 selon la page.
- **Proposition pour Genesis.** Grille de réticules originale en SVG, au pas de 8 px, qui porte une vraie fonction : chaque croix marque une coordonnée utile (heure, civilisation) dans les vues temporelles. Chiffres tabulaires pour tous les indicateurs. La grille s'inverse en arabe.
- **Validation.** 100 % des blocs alignés à 1 px près sur la grille, en FR, EN et AR. Contraste d'au moins 4,5:1 pour le texte. Aucun décalage de largeur quand un chiffre change.
- **Sources.** [1](https://www.vastspace.com), [2](https://www.vastspace.com/haven-1), [3](https://manualcreative.com/work/vast), [4](https://vast-public.s3.us-east-1.amazonaws.com/December+2025/251209_Vast_Mini_BrandGuidelines.pdf), [5](https://logos-world.net/vast-unveils-new-logo-and-brand-identity/), [6](https://visuelle.co.uk/vast/)

### Stoke Space

Entreprise de lanceurs qui développe Nova, une fusée à deux étages entièrement réutilisable. Elle vend aussi Boltline, sa plateforme d'ingénierie matérielle, appelée Fusion jusqu'en août 2025. Site : https://www.stokespace.com. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** Boltline relie nomenclature d'ingénierie, stocks, assemblages et essais. Un profil tiers décrit deux nomenclatures : celle prévue (eBOM) et celle réellement montée (aBOM). Tableaux de bord : non établi.
- **Architecture et principes publiés.** Pas d'algorithme publié identifié. La page produit indique que la configuration est enregistrée à la conception, à la fabrication et pendant les essais, et que des désignations logiques relient le modèle au matériel installé.
- **Transférable.** Comparer en permanence le prévu et le réellement construit. Garder l'historique complet de chaque pièce.
- **Limites.** Site non vu : design inconnu. La description de Boltline mêle page produit, blog et profils tiers. Premier vol de Nova non vérifié.
- **Proposition pour Genesis.** Nomenclature d'article dans Scriptoria : liste prévue (sources requises, sections, langues, vérifications) et liste réelle (PMID utilisés, version de consigne, modèle, date, empreinte). Une vue en deux colonnes signale chaque écart avant publication.
- **Validation.** 100 % des paragraphes publiés remontent à leurs PMID, à la version de consigne et au modèle. Tout écart entre prévu et réel est affiché et bloque l'export tant qu'il n'est pas accepté.
- **Sources.** [1](https://www.stokespace.com), [2](https://www.stokespace.com/nova-block-2), [3](https://boltline.com/product/), [4](https://boltline.com/use-cases/), [5](https://www.businesswire.com/news/home/20250814655809/en/Stoke-Space-Rebrands-Hardware-Engineering-Platform-as-Boltline-Reports-2x-Revenue-in-First-Half-of-Fiscal-Year), [6](https://startup-seeker.com/company/boltline~com)

### Impulse Space

Entreprise de transport en orbite. Mira assure la livraison finale de charges utiles jusqu'à 300 kg. Helios est un étage à forte énergie pour les longs trajets, dont l'orbite géostationnaire en moins d'un jour. Site : https://www.impulsespace.com. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** La navigation liste Helios, Mira, GEO Rideshare et Careers. Interactions et animations : non établi.
- **Représentation des données.** La page Mira donne la capacité de manœuvre selon la masse : 550 m/s pour 300 kg, 650 m/s pour 200 kg, 850 m/s pour 100 kg.
- **Architecture et principes publiés.** non établi
- **Transférable.** Séparer le long trajet et la livraison finale. Présenter une capacité comme un compromis chiffré, lisible en trois lignes.
- **Limites.** Site non vu : design inconnu. Plusieurs projets de design nommés « Impulse » concernent d'autres entreprises et sont écartés. Les chiffres de Mira varient selon les pages (500 à 550 m/s, 850 à 900 m/s).
- **Proposition pour Genesis.** Budget de manœuvre avant lancement d'une mission : trois lignes chiffrées (100, 200 ou 300 résumés) avec coût, durée et profondeur de vérification. Discovery fait la collecte en lots ; Scriptoria fait la livraison finale par langue. Le budget restant s'affiche en permanence.
- **Validation.** Sur 20 missions réelles limitées, l'erreur entre coût estimé et coût facturé reste inférieure à 10 % en médiane. Aucune mission ne démarre au-delà du plafond.
- **Sources.** [1](https://www.impulsespace.com/mira), [2](https://www.impulsespace.com/helios), [3](https://www.impulsespace.com/updates/impulse-space-announces-availability-of-new-geo-rideshare-program-and-design-upgrade-for-mira-vehicle), [4](https://en.wikipedia.org/wiki/Impulse_Space)

### True Anomaly

Entreprise de sécurité spatiale. Elle construit le vaisseau Jackal et le logiciel Mosaic, qui planifie les missions, commande les vaisseaux et fusionne des données de capteurs. Site : https://www.trueanomaly.space/. Confiance : **élevé**.

- **Identité visuelle.** Identité de Kontrapunkt (2024). Logo tiré de la lettre grecque nu, qui note l'anomalie vraie : un triangle fusionné avec une orbite elliptique. Police TWK Everett. Schémas de couleurs par produit ; codes précis non établis.
- **Composition et navigation.** Kontrapunkt a livré un site, des rendus 3D, des principes de mouvement et un générateur de motifs. Mosaic y est figuré par un motif généré ondulant sur fond clair. Navigation détaillée : non établi.
- **Représentation des données.** Mosaic fusionne des capteurs au sol et en orbite dans une image opérationnelle commune, mise à jour en continu, depuis une interface unique selon l'entreprise.
- **Architecture et principes publiés.** Pas d'algorithme publié identifié. L'entreprise décrit une architecture modulaire et indépendante des fournisseurs : l'opérateur fixe l'objectif, le logiciel gère l'exécution.
- **Transférable.** Un symbole tiré d'une notion exacte du métier. Une seule image commune de la situation. L'humain fixe l'objectif, l'agent exécute.
- **Limites.** Site non vu : interface de Mosaic non décrite en détail. Contexte militaire : seuls les principes d'interface sont repris, sans vocabulaire ni imagerie de défense.
- **Proposition pour Genesis.** Vue commune du Council : un écran unique avec les 8 civilisations, les missions, les blocages et le budget. L'utilisateur saisit un objectif, les agents proposent un plan, il valide ou annule. Un fond en champ ondulant Canvas prend son amplitude du nombre réel de missions actives.
- **Validation.** Une mission bloquée est repérée en moins de 10 s par 4 testeurs sur 5. Annulation effective en moins de 2 s. À zéro mission active, l'amplitude du fond est nulle.
- **Sources.** [1](https://www.trueanomaly.space/), [2](https://www.trueanomaly.space/mosaic), [3](https://kontrapunkt.com/work/true-anomaly), [4](https://www.printmag.com/branding-identity-design/true-anomaly-launches-space-tech-brand-identity-by-kontrapunkt/), [5](https://worldbranddesign.com/true-anomaly-defining-a-category-thats-out-of-this-world/), [6](https://www.trueanomaly.space/newsroom/mission-x-3-mission-complete)

## Exploration et intelligence environnementale

### Koloma

Entreprise de Denver fondée en 2021, qui explore l'hydrogène naturel souterrain à partir de données de sous-sol, de levés, de forages d'essai et d'un laboratoire à Columbus. Site : https://www.koloma.com. Confiance : **élevé**.

- **Identité visuelle.** Marque et site réalisés par New Target : système de logos, livre de marque et règles adaptées à six filiales, chacune gardant son identité tout en restant reliée à la maison mère. Couleurs et typographie : non établi.
- **Composition et navigation.** Refonte de Koloma.com par New Target : contenus élargis, navigation simplifiée, gestion de contenu pour rédacteurs. Pages pédagogiques sur l'hydrogène naturel. Animations : non établi.
- **Représentation des données.** 21 illustrations scientifiques sur mesure : formation de l'hydrogène, levés géophysiques, sécurité et méthode d'exploration. L'exploration est expliquée en six étapes, de plus de 5 000 miles carrés à un terrain de 5 acres au plus.
- **Architecture et principes publiés.** Pas d'algorithme publié identifié. L'entreprise cite des algorithmes propriétaires : aucun détail affirmé ici.
- **Transférable.** Expliquer une méthode par un entonnoir d'échelles. Illustrer chaque étape. Donner des règles communes à des sous-marques distinctes.
- **Limites.** Site non vu : identité décrite par l'agence. Aucune découverte commerciale annoncée selon un entretien de Forbes repris dans les résultats.
- **Proposition pour Genesis.** Entonnoir d'exploration dans Discovery : requête large, dédoublonnage, tri, lecture du résumé, vérification, article retenu. Chaque étage affiche son effectif réel et les motifs d'exclusion, avec une illustration SVG originale. Une charte commune fixe ce que les 8 civilisations partagent et ce qui les distingue.
- **Validation.** À chaque étage, entrées = retenus + exclus, sans écart. 100 % des exclusions ont un motif enregistré et consultable.
- **Sources.** [1](https://www.koloma.com/what-we-do/exploration-operations/), [2](https://www.koloma.com/natural-hydrogen/the-science-behind-natural-hydrogen/), [3](https://www.newtarget.com/portfolio/projects/koloma/), [4](https://www.koloma.com/what-we-do/lab/), [5](https://www.koloma.com/forbes-interviews-koloma-ceo-pete-johnson-on-natural-hydrogen-in-the-philippines/), [6](https://app.dealroom.co/companies/koloma)

### Mantel

Entreprise issue du MIT, fondée en 2022 (Mantel Capture). Elle capte le CO2 à haute température avec des sels de borate fondus et récupère la chaleur sous forme de vapeur. Site : https://mantelcapture.com/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Rubriques visibles dans les URL : projets, secteurs, actualités, carrières. Le site diffuse aussi des livres blancs en PDF. Composition, interactions et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Pas d'algorithme identifié. Procédé décrit par le MIT et l'entreprise : le sel absorbe le CO2, est régénéré par chauffage puis recircule ; la chaleur libérée produit de la vapeur. Travaux d'origine : thèse de Cameron Halliday au MIT.
- **Transférable.** Boucle fermée où l'énergie dépensée est récupérée. Le même milieu sert à chaque cycle.
- **Limites.** Site non vu : design inconnu. Les chiffres (3 % d'énergie nette, coût visé sous 50 dollars la tonne) viennent de l'entreprise. Homonymes d'agences sans rapport écartés.
- **Proposition pour Genesis.** Boucle de réemploi dans Mnemosyne : résumés, extractions et traductions sont mis en cache par empreinte (texte, consigne, modèle). Un schéma SVG en circuit fermé montre ce qui est neuf et ce qui est réutilisé, avec les jetons économisés. Toute donnée réutilisée garde sa date d'origine.
- **Validation.** Rejeu de 7 jours de veille : au moins 30 % de jetons en moins par rapport à une exécution sans cache, avec des sorties identiques pour les entrées inchangées.
- **Sources.** [1](https://mantelcapture.com/), [2](https://mantelcapture.com/projects/), [3](https://mantelcapture.com/wp-content/uploads/2026/05/Whitepaper-How-does-Mantels-carbon-capture-technology-work-v3.pdf), [4](https://news.mit.edu/2025/mantel-develops-new-take-carbon-capture-1119), [5](https://dspace.mit.edu/handle/1721.1/144706)

### Terradot

Entreprise de retrait de carbone par altération accélérée de roches broyées sur des terres agricoles, surtout au Brésil. Elle mesure, déclare et vérifie le CO2 retiré. Site : https://terradot.earth/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Rubriques visibles dans les URL : science, technologie, produit, équipe, actualités. Composition, interactions et animations : non établi.
- **Représentation des données.** Le site cite plus de 75 000 échantillons de sol au Brésil et aux États-Unis, un modèle de prédiction (TerraNova) et un modèle de procédé qui simule la chimie ion par ion. Forme graphique : non établi.
- **Architecture et principes publiés.** Publié avec Microsoft : « From Weather to Enhanced Weathering » (arXiv 2610.28973, NeurIPS 2026). Le modèle adapte Aurora ; l'évaluation laisse un champ entier de côté. Il retrouve plus de 60 % des champs à fort retrait avec deux échantillons par champ. Sans échantillon, la prédiction de la moyenne reste hors de portée selon les auteurs.
- **Transférable.** Un modèle réduit le nombre de contrôles sans les supprimer. L'évaluation se fait sur des lieux jamais vus. Les limites sont publiées.
- **Limites.** Site non vu : design inconnu. Protocole de vérification détaillé non trouvé. La réduction d'échantillons varie selon les versions de l'article.
- **Proposition pour Genesis.** Contrôle humain échantillonné dans Veritas : un modèle léger classe les affirmations par risque d'erreur et propose à l'utilisateur les plus utiles à relire. L'écran distingue toujours « vérifié par humain » et « estimé ». L'évaluation laisse un domaine thérapeutique entier de côté.
- **Validation.** Sur 500 affirmations annotées d'un domaine jamais vu : relire 20 % des affirmations retrouve au moins 60 % des erreurs, contre environ 20 % au hasard.
- **Sources.** [1](https://terradot.earth/), [2](https://terradot.earth/technology), [3](https://terradot.earth/science), [4](https://arxiv.org/pdf/2610.28973), [5](https://slideslive.com/39087533), [6](https://news.microsoft.com/source/features/ai/how-a-new-ai-model-could-help-crushed-rock-fight-climate-change/)

### Terra AI

Entreprise californienne issue de Stanford, fondée en 2023 (aussi écrite TerraAI). Elle modélise le sous-sol avec son incertitude pour les mines, la géothermie et le stockage de carbone. Série A de 20 millions de dollars menée par Khosla Ventures en 2026. Site : https://terraai.earth/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** La page d'accueil a une section « How it Works: Model Geology with Uncertainty » et des études de cas ; pages à propos et équipe. Interactions et animations : non établi.
- **Représentation des données.** Un ensemble de nombreux modèles 3D plausibles du sous-sol, compatibles avec les données, plutôt qu'une seule carte. Forme graphique à l'écran : non établi.
- **Architecture et principes publiés.** Principe publié par le cofondateur John Mern avec Jef Caers : « The Intelligent Prospector v1.0 » (Geoscientific Model Development, vol. 16, 2023). L'acquisition de données est un processus de décision partiellement observable, résolu par planification de Monte-Carlo. L'article ne décrit pas la plateforme commerciale, qui est propriétaire.
- **Transférable.** Garder plusieurs hypothèses en parallèle. Choisir la prochaine mesure selon l'information attendue.
- **Limites.** Site non vu : design inconnu. Siège divergent selon les bases (Redwood City ou Los Angeles). Noms proches à ne pas confondre : Terra One, Big Terra, Terramera. Gains annoncés non vérifiés.
- **Proposition pour Genesis.** Prochaine meilleure requête dans Discovery : le système garde plusieurs hypothèses pondérées (par exemple trois mécanismes possibles d'un médicament) et estime ce que chaque requête PubMed possible apporterait. Il propose la plus informative, avec son motif. Les hypothèses restent visibles, en faisceau, sans gagnant forcé.
- **Validation.** Sur un corpus gelé de 10 sujets, atteindre 90 % des articles pertinents demande au moins 20 % de requêtes en moins qu'un ordre fixe.
- **Sources.** [1](https://terraai.earth/), [2](https://www.terraai.earth/about/), [3](https://www.terraai.earth/team/), [4](https://gmd.copernicus.org/articles/16/289/2023/), [5](https://tomkat.stanford.edu/innovation-transfer/terra-ai), [6](https://www.newswire.ca/news-releases/terra-ai-raises-20m-to-accelerate-mineral-and-reservoir-exploration-to-meet-global-critical-mineral-and-energy-demands-866020821.html)

### Earth AI

Entreprise d'exploration minière fondée par Roman Teslyuk, active en Australie et aux États-Unis. Elle prédit des cibles, les vérifie sur le terrain, fore avec ses machines et analyse dans son laboratoire. Site : https://earth-ai.com/. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Rubriques visibles dans les URL : technologie et journal. Composition, interactions et animations : non établi.
- **Représentation des données.** Une carte des découvertes en Australie a été publiée dans TechCrunch. Interface de la plateforme : non établi.
- **Architecture et principes publiés.** Aucun article scientifique identifié. L'entreprise dit entraîner ses modèles sur l'historique d'exploration australien, succès et échecs compris, et chercher les systèmes hydrothermaux plutôt que le métal. Algorithme propriétaire : aucun détail affirmé ici.
- **Transférable.** Apprendre aussi des échecs. Raccourcir la boucle entre prédiction et vérification. Chercher un halo large avant la cible précise.
- **Limites.** Site non vu : design inconnu. Homonyme majeur : Google Earth AI, sans lien établi. Taux de réussite de 75 % déclaré par l'entreprise et non vérifié ; sa page technologie affiche d'autres taux.
- **Proposition pour Genesis.** Boucle de retour entre Veritas et Discovery : chaque verdict, positif ou négatif, alimente le classement. Un registre des échecs reste consultable. Autour d'une molécule, Discovery explore d'abord un halo (cibles liées, essais, co-citations) avant l'article précis.
- **Validation.** Un verdict modifie le classement en moins de 24 h. Après 200 verdicts, la précision des 10 premiers résultats progresse d'au moins 10 % sur un corpus de test séparé.
- **Sources.** [1](https://earth-ai.com/), [2](https://earth-ai.com/technology), [3](https://earth-ai.com/journal/we-built-our-own-lab), [4](https://techcrunch.com/2025/03/25/earth-ais-algorithms-found-critical-minerals-in-places-everyone-else-ignored/), [5](https://techcrunch.com/2026/04/29/earth-ai-is-vertically-integrating-the-search-for-critical-minerals/), [6](https://science.utah.edu/cmes/race-to-mine-minerals/)

## Intelligence opérationnelle et UX

### Palantir (Foundry Ontology, Blueprint)

Éditeur de Foundry. L'Ontology y relie les données à des concepts réels : objets, liens, actions. Blueprint est son kit d'interface React open source. Site : https://www.palantir.com. Confiance : **élevé**.

- **Identité visuelle.** Blueprint publie ses variables de couleur dans le paquet @blueprintjs/colors. Palette de marque et typographie de Palantir : non établi.
- **Composition et navigation.** Blueprint vise les interfaces desktop denses en données. Il n'est pas conçu d'abord pour le mobile. Il fournit des icônes SVG et un composant tableau interactif de type tableur. Animations : non établi.
- **Représentation des données.** Les lignes deviennent des objets. Les colonnes deviennent des propriétés. Les liens modélisent les relations. Palantir décrit les objets et liens comme les noms de l'entreprise, et les actions comme ses verbes.
- **Architecture et principes publiés.** Documentation publique : l'Object Set Service sert les lectures ; Funnel indexe les données sources et les modifications des utilisateurs. Une Action est une transaction unique qui modifie un ou plusieurs objets selon une logique définie. Algorithmes internes : non établi.
- **Transférable.** Modèle objets, propriétés, liens, actions. Écriture uniquement par transactions typées. Séparation entre service de lecture et service d'indexation. Densité assumée pour un écran de bureau.
- **Limites.** Licence Blueprint : Apache-2.0 selon npm ; les anciennes versions portaient une BSD-3 modifiée. Poids : non établi. Blueprint impose React, incompatible avec la pile sans framework de Genesis. Seul le modèle conceptuel de l'Ontology est repris.
- **Proposition pour Genesis.** Registre d'objets typés dans Mnemosyne : Médicament, Cible, Essai, Article, Affirmation. Liens typés avec PMID source. Toute écriture passe par une Action validée par un schéma zod (déjà présent dans le projet), horodatée et signée par l'agent auteur. L'interface lit un index séparé, reconstructible depuis le journal.
- **Validation.** 100 % des écritures du graphe figurent au journal d'actions. Le rejeu complet du journal redonne un état de même empreinte SHA-256.
- **Sources.** [1](https://palantir.com/docs/foundry/ontology/overview/), [2](https://palantir.com/docs/foundry/ontology/core-concepts/), [3](https://palantir.com/docs/foundry/architecture-center/ontology-system/), [4](https://palantir.com/docs/foundry/object-backend/overview/), [5](https://classic.yarnpkg.com/en/package/@blueprintjs/core), [6](https://gitee.com/mirrors_palantir/blueprint)

### IQVIA

Groupe de données, d'analyse et de recherche clinique pour les sciences de la vie, issu de QuintilesIMS et renommé en 2017. Il propose IQVIA Visual Analytics et, depuis juin 2025, des agents IA construits avec NVIDIA. Site : https://www.iqvia.com. Confiance : **moyen**.

- **Identité visuelle.** Logo à cinq bandes horizontales de longueurs inégales, en plusieurs bleus, avec du violet aux intersections, selon des sources tierces. Typographie : non établi. Valeurs officielles de couleur : non établi.
- **Composition et navigation.** Visual Analytics propose des modèles préconfigurés issus d'une bibliothèque de tableaux de bord, consultables en ligne et interactifs. Navigation et animations : non établi.
- **Représentation des données.** Indicateurs clés, récit et enseignements réunis dans une même vue, selon la page produit.
- **Architecture et principes publiés.** Architecture annoncée : un agent orchestrateur supervise des sous-agents spécialisés. Cas cités : identification de cibles, revue de littérature, revue de données cliniques, démarrage d'essais. Briques citées : NVIDIA NIM, NeMo Customizer et NeMo Guardrails. Algorithmes : non établi.
- **Transférable.** Structure indicateur, récit, enseignement. Orchestrateur et sous-agents aux périmètres étroits. Garde-fous placés avant la diffusion. Modèles de tableaux de bord prêts à l'emploi.
- **Limites.** Les gains annoncés (revue de données de sept à deux semaines) viennent d'IQVIA et de NVIDIA, sans vérification indépendante. Aucun système de design public trouvé. Produits commerciaux, code non réutilisable.
- **Proposition pour Genesis.** Council joue l'orchestrateur : il crée une mission par sujet, l'attribue à Discovery, Clinica puis Veritas, et consigne chaque délégation. Chaque sujet reçoit une fiche en trois blocs : indicateurs (articles retenus, niveau de preuve, quota), récit court, points à surveiller avec PMID.
- **Validation.** Chaque mission affiche son agent, son entrée, sa sortie et sa durée. Aucun point à surveiller ne s'affiche sans au moins un PMID résolu.
- **Sources.** [1](https://www.iqvia.com/locations/nordics/solutions/pharma/sales-data/iqvia-visual-analytics), [2](https://www.iqvia.com/newsroom/2025/06/iqvia-launches-new-ai-agents-for-life-sciences-and-healthcare), [3](https://blogs.nvidia.com/blog/iqvia-ai-agents-clinical-research), [4](https://www.transformmagazine.net/articles/2018/transformtuesday-30-january/), [5](https://1000logos.net/iqvia-logo/)

### Revolut

Application de services financiers. Étudiée ici pour son expérience mobile et la lisibilité de ses chiffres. Site : https://www.revolut.com. Confiance : **faible**.

- **Identité visuelle.** Aeonik Pro est attestée par Fonts In Use pour les communications de la marque. Identité rafraîchie en 2020 avec logotype conservé et couleur de marque changée, selon une source tierce. Des relevés non officiels décrivent un quasi-noir et des neutres, avec une couleur rare. Palette officielle : non établi.
- **Composition et navigation.** Des relevés non officiels du site décrivent des boutons en pilule et des bandes sombres et claires alternées. Navigation de l'application, widgets et animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** non établi
- **Transférable.** Base neutre et accent rare, à titre de principe général. Hiérarchie typographique forte autour d'un chiffre principal. Ces points ne viennent pas d'une source officielle.
- **Limites.** Aucune source officielle de design trouvée. Les pages de type « DESIGN.md » sont extraites du site par des tiers et l'une d'elles avertit qu'elle peut être inexacte. Aeonik est une police de fonderie : ne pas l'embarquer sans licence.
- **Proposition pour Genesis.** Panneau « Compte du jour » : un seul grand chiffre (articles publiés sur 5 par sujet), puis le budget API consommé et restant, puis l'historique des dépenses par agent. Fond neutre, un accent par civilisation, police système.
- **Validation.** Le quota restant et le budget restant se lisent en moins de 3 secondes par 5 testeurs sur 5. L'écart entre budget affiché et journal d'appels est nul.
- **Sources.** [1](https://www.fontsinuse.com/uses/61484/revolut), [2](https://www.marketing-interactive.com/fintech-company-revolut-overhauls-look-in-global-brand-refresh), [3](https://madegooddesigns.com/revolut-brand-guidelines/), [4](https://www.webdesignhot.com/design.md/revolut/), [5](https://design.hagicode.com/designs/revolut/)

### Transfermarkt

Site de données sur le football : scores, transferts, calendriers et valeurs de joueurs. Axel Springer en a acquis 51 % en 2008. Site : https://www.transfermarkt.com. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** La valeur a une page dédiée par joueur avec un graphique d'historique, selon un guide tiers. Le reste de la navigation : non établi.
- **Représentation des données.** Valeur estimée par joueur, avec historique dans le temps. Les mises à jour sont périodiques et non quotidiennes, selon des sources tierces.
- **Architecture et principes publiés.** Les membres proposent une valeur motivée, les autres la discutent, des membres expérimentés arrêtent l'estimation. Travaux publiés : Peeters (2018) relève un pouvoir prédictif attribué à la sagesse des foules ; Coates et Parshakov (2022, European Journal of Operational Research) montrent un biais systématique ; Müller, Simons et Weinmann (2017) proposent une estimation par les données.
- **Transférable.** Une estimation toujours accompagnée de son argumentaire. Une courbe d'historique sur la fiche de l'entité. Une discussion contradictoire avant décision. Un avertissement clair sur ce que la valeur ne mesure pas.
- **Limites.** Le consensus peut être biaisé, comme le montrent les études. Les sites tiers d'extraction ne sont pas un modèle d'accès : conditions d'usage non vérifiées. Pages non vues.
- **Proposition pour Genesis.** Fiche médicament avec courbe du niveau de preuve dans le temps. Chaque point est un événement réel : nouvel essai, méta-analyse, rétractation. Veritas propose une note motivée, Clinica peut la contester, Council tranche. L'argumentaire et le désaccord restent consultables.
- **Validation.** Chaque point de courbe ouvre une justification avec PMID. 100 % des changements de note conservent la valeur précédente, l'auteur et le motif.
- **Sources.** [1](https://ideas.repec.org/a/eee/ejores/v301y2022i2p523-534.html), [2](https://econpapers.repec.org/RePEc:eee:ejores:v:301:y:2022:i:2:p:523-534), [3](https://hcapps.holycross.edu/hcs/RePEc/fek/Session08.2-Coates.pdf), [4](https://digital.ub.uni-paderborn.de/hs/download/pdf/6070799), [5](https://en.wikipedia.com/wiki/Transfermarkt), [6](https://www.inkl.com/news/top-football-clubs-relying-on-transfer-valuations-made-by-volunteers)

## Technologies créatives et graphiques

### Rive

Éditeur d'animations vectorielles interactives et moteurs d'exécution open source pour le web, le mobile et les jeux. Site : https://rive.app. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Les animations sont organisées en états reliés par des transitions. Des écouteurs réagissent au pointeur ou à un changement de donnée. Des actions modifient des propriétés.
- **Représentation des données.** Liaison de données par « view models » : l'application change une valeur, la machine à états affiche l'état correspondant. Les anciennes entrées de machine à états sont dépréciées au profit de ce mécanisme.
- **Architecture et principes publiés.** Moteur C++ compilé en WebAssembly pour le web, avec variantes canvas et WebGL2. Principe publié dans la documentation : machine à états finis évaluée à chaque changement de propriété liée.
- **Transférable.** Séparer le graphe d'états de l'image. Piloter l'animation par une donnée et non par un minuteur. Prévoir une variante légère sans texte ni audio.
- **Limites.** Licence des moteurs : MIT. Poids du WASM selon Rive (brut / brotli) : canvas-lite 707 / 222 Ko, canvas 1728 / 567 Ko, webgl2 2179 / 648 Ko. Conditions de l'éditeur : non établi. Fichiers .riv produits par un outil externe.
- **Proposition pour Genesis.** Machine à états maison en JavaScript, une par civilisation : repos, mission reçue, travail, vérification, succès, échec, annulée. Les transitions viennent uniquement du flux SSE /api/events existant. Le rendu SVG ou Canvas lit l'état ; il ne le décide jamais.
- **Validation.** Aucune transition visuelle sans identifiant d'événement serveur, vérifié par test. Serveur arrêté : toutes les civilisations passent à « repos » ou « hors ligne » en moins de 5 secondes.
- **Sources.** [1](https://rive.app/docs/runtimes/runtime-sizes.md), [2](https://rive.app/runtimes), [3](https://github.com/rive-app/rive-wasm), [4](https://rive.app/docs/editor/state-machine/overview), [5](https://rive.app/docs/editor/state-machine/listeners), [6](https://rive.app/docs/editor/state-machine/inputs.md)

### Spline

Outil de design 3D en ligne avec publication web et moteur JavaScript @splinetool/runtime. Site : https://spline.design. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Chaque objet possède des états. Un événement (démarrage, survol, touche, défilement, distance, changement d'état, réponse d'API) déclenche une transition entre états.
- **Représentation des données.** Variables de type nombre, texte ou booléen, modifiables depuis le code ou alimentées par une réponse d'API.
- **Architecture et principes publiés.** Le moteur charge une scène .splinecode dans un canvas. Le code retrouve un objet par nom ou identifiant, émet un événement ou change une variable. Algorithmes de rendu : non établi.
- **Transférable.** États nommés par objet. Variables externes typées. Interface de pilotage courte : charger, trouver, émettre, régler une variable.
- **Limites.** Licence du paquet @splinetool/runtime : non établi (mention « © Spline, Inc. » seulement). Poids : non établi. Conditions modifiées en septembre 2026, à relire avant tout usage. À ne pas confondre avec Spine, d'Esoteric Software.
- **Proposition pour Genesis.** Ne pas embarquer le moteur. Reprendre l'interface : chaque civilisation expose setState, setVariable et emit. Les variables sont réelles : missions en file, taux de rejet, latence. La même interface pilote le rendu SVG et le rendu WebGL.
- **Validation.** Les 8 civilisations passent la même suite de tests d'interface. Le rendu SVG et le rendu WebGL affichent le même état pour 100 % d'un jeu d'événements enregistré.
- **Sources.** [1](https://docs.spline.design/interaction-states-events-and-actions/events-interactivity.md), [2](https://docs.spline.design/interaction-states-events-and-actions/real-time-api.md), [3](https://docs.spline.design/exporting-your-scene/web/code-api-for-web.md), [4](https://www.npmjs.com/package/@splinetool/runtime), [5](https://unpkg.com/@splinetool/runtime@1.10.39/README.md), [6](https://spline.design/terms)

### Epic Games

Éditeur de jeux et du moteur Unreal Engine. Site : https://www.epicgames.com. Confiance : **élevé**.

- **Identité visuelle.** Un ancien guide de marque Unreal impose le logo sans changement de forme ni de couleur. Palette et typographie actuelles : non établi.
- **Composition et navigation.** non établi
- **Représentation des données.** Nanite représente la géométrie en grappes de triangles hiérarchisées. Le niveau de détail est choisi par grappe selon la taille à l'écran.
- **Architecture et principes publiés.** Publié : Karis, « Nanite: A Deep Dive », cours Advances in Real-Time Rendering, SIGGRAPH 2021. Les grappes sont regroupées, simplifiées à frontière fixe puis redécoupées, ce qui évite les fissures. Lumen : illumination globale dynamique avec collecte finale fondée sur un cache de radiance, présenté à SIGGRAPH 2021.
- **Transférable.** Niveau de détail continu selon la taille à l'écran. Coût de rendu lié aux pixels et non au volume de données. Transitions sans rupture visible.
- **Limites.** Unreal Engine : redevance de 5 % au-delà de 1 million de dollars de revenus bruts par jeu ; hors jeu, 1 850 dollars par poste et par an au-delà de 1 million de revenus annuels. Moteur disproportionné pour une application Electron. Poids : non établi.
- **Proposition pour Genesis.** Niveau de détail sémantique du graphe de connaissances. Loin : une masse par civilisation. Moyen : groupes de cibles et de classes. Proche : médicaments, essais, étiquettes. Le niveau dépend du diamètre à l'écran, avec hystérésis pour éviter le clignotement.
- **Validation.** Moins de 1 500 éléments dessinés à tout zoom pour un graphe de 20 000 nœuds. Au moins 50 images par seconde sur une machine à GPU intégré.
- **Sources.** [1](https://advances.realtimerendering.com/s2021/Karis_Nanite_SIGGRAPH_Advances_2021_final.pdf), [2](https://cs418.cs.illinois.edu/website/text/nanite.html), [3](https://www.unrealengine.com/en-US/tech-blog/unreal-engine-5-goes-all-in-on-dynamic-global-illumination-with-lumen), [4](https://www.unrealengine.com/license), [5](https://www.unrealengine.com/en-US/faq?active), [6](https://docs.unrealengine.com/udk/Main/TrademarksAndLogos.html)

### NVIDIA

Fabricant de processeurs graphiques et éditeur de logiciels. Référence retenue pour Omniverse et OpenUSD. Site : https://www.nvidia.com. Confiance : **moyen**.

- **Identité visuelle.** Vert #76B900 et police NVIDIA Sans, selon la page de marque d'un laboratoire NVIDIA Research. La police n'est pas diffusée publiquement, selon une source tierce.
- **Composition et navigation.** non établi
- **Représentation des données.** OpenUSD sert de couche commune : il assemble flux de capteurs, géométrie CAO, matériaux et physique de simulation dans une même scène.
- **Architecture et principes publiés.** Omniverse s'appuie sur OpenUSD, avec importateurs, exportateurs et convertisseurs. Les spécifications SimReady normalisent la préparation des jumeaux numériques. Détail des algorithmes : non établi ici.
- **Transférable.** Une description de scène unique partagée par plusieurs producteurs. Des contributions séparées puis assemblées. Une étape de validation des ressources avant usage.
- **Limites.** Logo et ressources de marque interdits sans accord écrit : ne pas reprendre le vert ni la police comme signature. Omniverse est inadapté à une application de bureau légère. Poids et licence : non établi.
- **Proposition pour Genesis.** Graphe composé en couches. Chaque civilisation écrit dans sa propre couche ; Mnemosyne assemble la vue finale. Une couche peut être masquée ou rejetée sans toucher aux autres. L'interface montre quelle couche a fourni chaque lien.
- **Validation.** Retirer la couche d'une civilisation restaure exactement l'état antérieur, vérifié par empreinte. Chaque lien visible indique sa couche d'origine.
- **Sources.** [1](https://developer.nvidia.com/openusd.md), [2](https://docs.nvidia.com/omniverse/), [3](https://blogs.nvidia.com/blog/openusd-digital-twins-industrial-physical-ai), [4](https://research.nvidia.com/labs/sil/brand/main.html), [5](https://nvidia.com/en-us/about-nvidia/legal-info/logo-brand-usage)

### Microsoft

Éditeur de Windows et du système de design Fluent 2. Site : https://fluent2.microsoft.design. Confiance : **élevé**.

- **Identité visuelle.** Segoe UI est la police principale de Fluent. Le système emploie par défaut les polices natives de chaque plateforme. Jetons de couleur en deux couches : valeurs globales puis alias porteurs de sens. Thèmes clair, sombre, contraste élevé et de marque.
- **Composition et navigation.** Le mouvement doit être rapide et fluide sans faire attendre. La documentation Windows cite des durées de 83 et 167 ms, une courbe d'entrée cubic-bezier(0, 0, 0, 1) et une courbe de sortie cubic-bezier(1, 0, 1, 1).
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Jetons de design hiérarchisés, reliés au thème du système d'exploitation.
- **Transférable.** Jetons à deux niveaux. Police système. Prise en charge du contraste élevé. Durées courtes et courbes distinctes pour l'entrée et la sortie. Cohérence avec Windows, plateforme cible.
- **Limites.** Licence du code Fluent UI : MIT. Polices et icônes sous un accord distinct : ne pas les redistribuer. Poids de Fluent UI : non établi. Fluent UI React exige React.
- **Proposition pour Genesis.** Feuille de jetons CSS en deux couches : palette brute, puis rôles (fond, texte, preuve forte, alerte, civilisation-1 à 8). Police : Segoe UI, déjà en repli dans styles.css. Durées de 83 et 167 ms pour l'interface. Prise en charge de forced-colors et du thème Windows.
- **Validation.** Aucune couleur brute hors du fichier de jetons, vérifié par script. Thèmes clair, sombre et contraste élevé validés par captures. Contraste du texte d'au moins 4,5:1.
- **Sources.** [1](https://fluent2.microsoft.design/design-tokens), [2](https://fluent2.microsoft.design/typography), [3](https://fluent2.microsoft.design/motion), [4](https://learn.microsoft.com/en-us/windows/apps/design/motion/timing-and-easing), [5](https://unpkg.com/@fluentui/react@8.125.7/README.md)

### Figma

Outil de design collaboratif dans le navigateur. Site : https://www.figma.com. Confiance : **élevé**.

- **Identité visuelle.** Police sur mesure Figma Sans, dessinée avec Grilli Type en 2024. Famille variable : Text, Display, Condensed, Mono. Palette : non établi.
- **Composition et navigation.** Canevas infini en temps réel. Le pari précoce sur WebGL a fondé sa fluidité, selon Figma. Animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Rendu écrit en C++ et compilé en WebAssembly avec Emscripten, puis portage vers WebGPU. Synchronisation publiée par Evan Wallace (2019) : pas un CRDT unique, mais plusieurs structures inspirées des CRDT, avec un serveur.
- **Transférable.** Canevas infini comme espace de travail. Résolution des conflits propriété par propriété avec serveur arbitre. Tailles optiques différentes pour petits et grands textes.
- **Limites.** Produit propriétaire ; Figma Sans n'est pas une police libre établie. Le choix WebAssembly et C++ est disproportionné ici. Licence et poids : sans objet, aucune bibliothèque à embarquer.
- **Proposition pour Genesis.** Vue « univers » en canevas infini : déplacement, zoom centré sur le pointeur, recadrage sur une civilisation. Écritures concurrentes des agents arbitrées par le serveur, propriété par propriété, avec numéro de version. Une écriture sur version périmée est refusée et rejouée.
- **Validation.** 1 000 écritures concurrentes simulées : aucune perte silencieuse, état final identique sur 100 exécutions. Le point sous le pointeur dérive de moins de 1 pixel pendant le zoom.
- **Sources.** [1](https://www.figma.com/blog/figma-rendering-powered-by-webgpu/), [2](https://madebyevan.com/figma/how-figmas-multiplayer-technology-works/), [3](https://www.figma.com/blog/building-a-professional-design-tool-on-the-web/), [4](https://figma.com/blog/the-story-of-creating-figma-sans/)

### Neo4j

Éditeur d'une base de données de graphes et des outils de visualisation Bloom et NVL. Site : https://neo4j.com. Confiance : **élevé**.

- **Identité visuelle.** Identité rafraîchie : couleurs, police et formes nouvelles, portées par le système de design Needle v2, avec jetons de couleur remplacés. Valeurs exactes et nom de police : non établi.
- **Composition et navigation.** Bloom offre une recherche par phrases, une légende pour styler catégories et relations, et une scène où l'on interagit avec les nœuds.
- **Représentation des données.** Nœuds et relations catégorisés par étiquette. Une « perspective » est une vue métier du graphe : catégories, propriétés visibles, relations visibles, styles et phrases de recherche. Les styles peuvent suivre des règles.
- **Architecture et principes publiés.** NVL est une classe JavaScript sans framework : conteneur, nœuds, relations, options, rappels. Disposition par forces, épinglage de nœuds, rendu WebGL ou Canvas. Neo4j annonce Canvas pour moins d'environ 1 000 nœuds et WebGL au-delà.
- **Transférable.** Perspectives métier sur un même graphe. Style par règle et non par nœud. Phrases de recherche prédéfinies en langage courant. Deux rendus selon la taille.
- **Limites.** Neo4j Community : GPL v3 ; Enterprise : commerciale. Paquet @neo4j-ndl/react : GPL-3.0. Licence et poids de NVL : non établi. Aucun de ces composants n'est retenu, pour éviter la contagion GPL.
- **Proposition pour Genesis.** Trois perspectives sur le graphe de Mnemosyne : « Mécanisme » (médicament, cible, voie), « Preuve » (article, essai, niveau), « Production » (agent, mission, article). Phrases types en FR, EN et AR, par exemple « essais de phase 3 sur [cible] ». Style calculé par règles déclarées en JSON.
- **Validation.** Changer de perspective ne modifie aucune donnée. Chaque phrase type renvoie le même résultat dans les trois langues. Réponse en moins de 200 ms sur 5 000 nœuds.
- **Sources.** [1](https://neo4j.com/docs/bloom-user-guide/current/bloom-perspectives/), [2](https://neo4j.com/docs/bloom-user-guide/current/bloom-visual-tour/bloom-overview/), [3](https://neo4j.com/docs/nvl/current/base-library/), [4](https://neo4j.com/docs/api/nvl/current/classes/_neo4j_nvl_base.NVL.html), [5](https://neo4j.com/blog/developer/needle-v2-rebrand/), [6](https://cdn.jsdelivr.net/npm/@neo4j-ndl/react@4.9.42/package.json)

### PlayCanvas

Moteur 3D temps réel pour le web, avec éditeur en ligne et outil SuperSplat pour les nuages de gaussiennes. Site : https://playcanvas.com. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Le moteur préfère WebGPU et se replie sur WebGL2. Il gère les deux variantes de shaders. Il est distribué en modules ES élagables. SuperSplat ajoute un niveau de détail diffusé en continu.
- **Transférable.** Détection de capacité puis repli automatique. Import des seuls modules utiles. Chargement progressif par niveau de détail.
- **Limites.** Licence : MIT. Poids actuel : non établi. Ordre de grandeur ancien, selon un message de forum : 1 469 Ko minifiés pour la version 1.65. Un utilisateur signale des contextes WebGL non libérés après destruction. Trop lourd pour des vues surtout 2D.
- **Proposition pour Genesis.** Ne pas embarquer le moteur. Reprendre la chaîne de repli : WebGL2, puis Canvas 2D, puis SVG statique. Le choix est fait au démarrage, affiché dans les réglages et modifiable. Aucune information n'existe seulement dans le rendu le plus riche.
- **Validation.** Avec le GPU désactivé (--disable-gpu), toutes les données restent lisibles et tous les tests de parcours passent. Le mode actif est visible dans les réglages.
- **Sources.** [1](https://cdn.jsdelivr.net/npm/playcanvas@2.24.2/README.md), [2](https://playcanvas.com/products/engine), [3](https://blog.playcanvas.com/new-in-supersplat-webgpu-and-streaming-bring-huge-performance-wins), [4](https://forum.playcanvas.com/t/solved-playcanvas-js-rebuild-lighter-version/32031), [5](https://forum.playcanvas.com/t/too-many-active-webgl-contexts/13030)

### Plotly

Éditeur de plotly.js, bibliothèque de graphiques scientifiques, et de Dash. Site : https://plotly.com. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** Large gamme de tracés : nuage de points, barres, boîtes, violons, contours, cartes de chaleur, 3D, cartes, finance. Certains tracés, comme scattergl, forment un lot séparé.
- **Architecture et principes publiés.** Distribution en lots partiels par famille de tracés : basic, cartesian, geo, gl3d, gl2d, map, finance.
- **Transférable.** Découper les graphiques en lots chargés à la demande. Formes statistiques utiles en pharmacologie : boîtes, violons, intervalles.
- **Limites.** Licence du code : MIT ; documentation : Creative Commons. Poids selon les README : lot complet 4.3.1 de 4,82 Mo minifiés et 1,49 Mo gzip ; lot basic 1.58.4, plus ancien, de 937 Ko minifiés et 308 Ko gzip. Excessif pour quelques graphiques.
- **Proposition pour Genesis.** Module de tracés maison en SVG pour Visualis : forêt (effet et intervalle de confiance), barres, frise d'essais. Chaque tracé est un module chargé à l'ouverture de la vue. Les nombres viennent de l'enregistrement vérifié par Veritas, jamais du texte rédigé.
- **Validation.** Code graphique total sous 40 Ko minifiés. Chaque valeur tracée est égale à la valeur stockée, contrôlée par test. Aucun tracé si l'intervalle ou l'effectif manque.
- **Sources.** [1](https://unpkg.com/plotly.js@4.3.1/dist/README.md), [2](https://unpkg.com/plotly.js@4.0.0/dist/README.md), [3](https://app.unpkg.com/plotly.js@1.58.4/files/dist/README.md), [4](https://unpkg.com/plotly.js@4.3.1/README.md), [5](https://sources.debian.org/src/plotly/5.4.1%2Bdfsg-1/debian/copyright)

### Unity

Moteur de jeu et d'applications 3D temps réel, avec export web. Site : https://unity.com. Confiance : **élevé**.

- **Identité visuelle.** Logo et cube redessinés en octobre 2021. L'éditeur emploie la police Inter sur toutes les plateformes. Palette : non établi.
- **Composition et navigation.** UI Toolkit positionne les éléments avec Yoga, moteur qui applique une partie de Flexbox.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** UI Toolkit conserve l'interface en mémoire sous forme d'arbre visuel et gère le rendu à partir de cet arbre. La structure est écrite en UXML et le style en USS, proches de HTML et CSS. L'export web repose sur WebAssembly.
- **Transférable.** Arbre conservé avec mise à jour ciblée. Séparation structure et style. Débogueur d'interface intégré.
- **Limites.** Unity Personal : moins de 200 000 dollars de revenus et fonds sur douze mois. Export web vide : de 10,7 Mo par défaut à 2 Mo environ après réglages, selon un relevé tiers. Un utilisateur signale environ 200 Mo de mémoire pour un projet vide. Rejeté pour Genesis.
- **Proposition pour Genesis.** Rester en HTML et Canvas. Ajouter un panneau de diagnostic interne : liste des éléments visuels actifs, événement source, coût par image, mémoire. Ce panneau sert aux tests de performance et au support.
- **Validation.** Mémoire de la page sous 250 Mo après 8 heures. Aucune croissance de plus de 5 % entre la deuxième et la huitième heure. Un clic sur un élément animé affiche son événement source.
- **Sources.** [1](https://docs.unity3d.com/Manual/ui-systems/introduction-ui-toolkit.html), [2](https://docs.unity3d.com/Manual/best-practice-guides/ui-toolkit-for-advanced-unity-developers/layouts.html), [3](https://unityeditordesignsystem.unity.com/foundations/typography), [4](https://www.cgchannel.com/2021/10/unity-gets-a-new-logo), [5](https://support.unity.com/hc/en-us/articles/28114350573460), [6](https://gist.github.com/aras-p/740c2d4f9977ce92b7de72b1394dd365)

### LottieFiles

Plateforme d'animations Lottie et auteur du format dotLottie et des lecteurs associés. Site : https://lottiefiles.com. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Les animations dotLottie peuvent embarquer des machines à états, définies dans l'éditeur ou dans le manifeste du fichier.
- **Représentation des données.** Lottie décrit une animation vectorielle en JSON. La spécification 1.0 a été publiée en septembre 2024 par la Lottie Animation Community, hébergée par la Linux Foundation, avec un schéma JSON.
- **Architecture et principes publiés.** Le lecteur dotlottie-web repose sur un cœur Rust compilé en WebAssembly et sur ThorVG, avec rendu logiciel, WebGL2 ou WebGPU dans un canvas.
- **Transférable.** Animation décrite par des données validables par schéma. Fichier unique et portable. États déclarés dans le manifeste.
- **Limites.** Licence de dotlottie-web : MIT. Poids indicatif d'un agrégateur : 320 Ko minifiés et 35 Ko gzip, version et prise en compte du WASM non précisées. Variantes lottie-web-light : 160 à 196 Ko minifiés, 44 à 51 Ko gzip, MIT. Licence de chaque animation téléchargée à vérifier.
- **Proposition pour Genesis.** Décrire les animations des civilisations dans un petit JSON maison : états, courbes, durées, propriétés liées. Un schéma zod le valide au démarrage. Un lecteur maison en SVG l'exécute. Aucune animation tierce n'est téléchargée.
- **Validation.** Un fichier d'animation invalide est refusé avec message clair et repli statique. Lecteur sous 10 Ko minifiés. Aucune requête réseau pour les animations.
- **Sources.** [1](https://unpkg.com/@lottiefiles/dotlottie-web@0.81.0/README.md), [2](https://lottiefiles.com/dotlottie), [3](https://depscope.dev/pkg/npm/@lottiefiles/dotlottie-web), [4](https://linuxfoundation.org/press/lottie-animation-community-announces-lottie-v1.0-specification), [5](https://lottie.github.io), [6](https://mcp.depscope.dev/pkg/npm/lottie-web-light)

### Framer

Constructeur de sites sans code. La bibliothèque d'animation Framer Motion, née dans son orbite, s'appelle désormais Motion et vit dans l'organisation motiondivision. Site : https://www.framer.com. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Canevas libre avec grilles, piles et position absolue. Les points de rupture s'affichent côte à côte. Composants réutilisables, effets d'interaction et de défilement.
- **Représentation des données.** CMS intégré avec collections et pages dynamiques.
- **Architecture et principes publiés.** Motion propose un chargement réduit (LazyMotion) et une fonction animate minimale. Algorithmes de Framer : non établi.
- **Transférable.** Comparer les tailles d'écran côte à côte. Charger les fonctions d'animation par paliers. Distinguer la version minimale de la version complète.
- **Limites.** Licence de Motion : MIT. Poids selon sa documentation, variable selon les pages : mini 2,3 à 3,3 Ko, hybride 17 Ko, composant complet environ 34 Ko. Framer est un service commercial. Framer (site) et Motion (bibliothèque) sont deux entités à ne pas confondre.
- **Proposition pour Genesis.** Page interne « planche » affichant la même vue en 1366, 1920 et 2560 pixels, en LTR et RTL, thèmes clair et sombre. Transitions de liste par la technique FLIP avec l'API Web Animations native, sans dépendance.
- **Validation.** La planche couvre 100 % des vues principales. Aucun débordement horizontal aux trois largeurs et dans les trois langues. Transitions de liste sans changement de mise en page mesuré pendant l'animation.
- **Sources.** [1](https://www.framer.com/website-builder), [2](https://www.framer.com/ja/solutions/responsive-website-builder/), [3](https://framer.com/archive/design-layout), [4](https://github.com/motiondivision/motion), [5](https://motion.dev/docs/react-reduce-bundle-size), [6](https://motion.dev/)

### Highsoft

Éditeur de Highcharts, bibliothèque commerciale de graphiques web. Site : https://www.highcharts.com. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Module d'accessibilité inclus dans chaque licence. Module de sonification distinct, qui rend un graphique audible.
- **Représentation des données.** Graphiques SVG par défaut. Le module Boost remplace une partie du rendu par WebGL pour les grands volumes.
- **Architecture et principes publiés.** Boost se replie en partie sur le canvas 2D si WebGL manque. Il désactive certaines fonctions, dont l'animation. Paquets sur mesure possibles.
- **Transférable.** Accessibilité incluse d'office et non en option. Équivalent non visuel de chaque graphique. Rendu accéléré réservé aux grands volumes, avec perte de fonctions assumée.
- **Limites.** Licence commerciale payante pour toute entreprise ; gratuité limitée aux usages personnels et non commerciaux, version Creative Commons NC selon une source tierce. Poids : objectif affiché de moins de 100 Ko gzip pour le cœur. Rejeté : licence incompatible avec une distribution libre.
- **Proposition pour Genesis.** Chaque graphique de Genesis fournit un résumé textuel, un tableau de données déroulant et un parcours au clavier. Ces éléments sont produits par le même module que le tracé, dans les trois langues.
- **Validation.** Aucune erreur axe-core de niveau critique sur les vues à graphiques. 100 % des graphiques ont un tableau identique aux valeurs tracées. Tout point est atteignable au clavier.
- **Sources.** [1](https://highcharts.com/docs/accessibility/accessibility-module-feature-overview), [2](https://www.highcharts.com/docs/sonification/getting-started), [3](https://highcharts.com/docs/advanced-chart-features/boost-module), [4](https://cdn.jsdelivr.net/npm/highcharts@13.1.1/README.md), [5](https://shop.highcharts.com/license-eula), [6](https://www.highcharts.com/education/)

### yWorks

Éditeur de yFiles, bibliothèque commerciale de diagrammes et de dispositions automatiques de graphes. Site : https://www.yworks.com. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Exemples de diagrammes interactifs, isométriques et en « metaballs ». Navigation et animations du site : non établi.
- **Représentation des données.** Dispositions hiérarchique, organique, orthogonale, circulaire, radiale, en arbre et série-parallèle, avec routage des arêtes.
- **Architecture et principes publiés.** Disposition hiérarchique dite aussi de Sugiyama, selon yWorks : nœuds répartis en couches suivant le sens du flux. Disposition organique fondée sur les forces. Mode incrémental : les nouveaux éléments s'insèrent sans bouleverser l'existant.
- **Transférable.** Choisir la disposition selon la question : couches pour un flux, forces pour des communautés. Garder la carte mentale par disposition incrémentale. Adapter le rendu au niveau de détail.
- **Limites.** Licence commerciale par développeur, projet ou site, avec domaines déclarés ; licence académique non commerciale. Poids et prix : non établi. Rejeté pour coût et contrainte de licence.
- **Proposition pour Genesis.** Deux dispositions maison. Flux de production : couches fixes de Discovery à Council, ordre interne réduisant les croisements par barycentre. Connaissances : forces. À l'arrivée d'un article, les nœuds existants restent épinglés et seuls les nouveaux bougent.
- **Validation.** Après ajout de 10 nœuds à un graphe de 500, le déplacement médian des anciens nœuds reste sous 10 pixels. Le flux de production ne montre aucune arête à contresens hors reprise.
- **Sources.** [1](https://docs.yworks.com/yfiles-html/dguide/layout/hierarchical_layout.html), [2](https://docs.yworks.com/yfiles-html/dguide/layout/organic_layout.html), [3](https://www.yworks.com/pages/incremental-diagram-layout), [4](https://www.yworks.com/pages/automatic-graph-drawing), [5](https://www.yworks.com/products/yfiles-for-html/license-types), [6](https://www.yworks.com/blog/svg-canvas-webgl)

### Adobe

Éditeur de logiciels de création. Référence retenue pour le système de design Spectrum 2 et sa mise en œuvre React Spectrum. Site : https://www.adobe.com. Confiance : **élevé**.

- **Identité visuelle.** Police Adobe Clean Spectrum, dérivée d'Adobe Clean et réservée aux produits Adobe. Couleurs reconstruites à partir des couleurs de marque. Valeurs exactes : non établi.
- **Composition et navigation.** Spectrum 2 couvre icônes, typographie, couleur, accessibilité, langage et interaction. Animations : non établi.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Jetons de design publiés. React Aria fournit des composants sans style, testés avec de nombreux lecteurs d'écran, avec plus de 30 langues prises en charge selon le README.
- **Transférable.** Séparer comportement accessible et apparence. Prévoir l'internationalisation dans le composant lui-même. Ajuster les métriques de police au centrage vertical.
- **Limites.** Licence de React Spectrum : Apache-2.0. Poids : non établi. Polices Adobe Clean interdites hors produits Adobe. Prise en charge du RTL : non vérifiée dans les résultats. Dépendance à React.
- **Proposition pour Genesis.** Chaque composant de Genesis porte trois contrats testés : clavier, lecteur d'écran, langue. Les nombres et dates passent par Intl en FR, EN et AR. Les textes vivent dans des catalogues dont les clés sont comparées automatiquement.
- **Validation.** Zéro clé manquante entre les trois catalogues. Tous les parcours se font au clavier seul. Captures AR sans texte coupé ni superposé sur toutes les vues.
- **Sources.** [1](https://adobe.design/stories/design-for-scale/introducing-spectrum-2), [2](https://spectrum.adobe.com/page/typography), [3](https://spectrum.adobe.com/page/design-tokens), [4](https://react-spectrum.adobe.com/beta/s2/release-notes.html), [5](https://github.com/adobe/react-spectrum), [6](https://npmjs.com/package/@adobe/react-spectrum)

### Autodesk

Éditeur de logiciels de conception, de bâtiment et d'animation. Référence retenue pour sa charte et son Viewer SDK. Site : https://www.autodesk.com. Confiance : **élevé**.

- **Identité visuelle.** Police Artifakt, exclusive à Autodesk, en deux familles : Legend et Element. Arial en repli. Couleurs : noir, blanc et « Hello Yellow » ; ardoises en second ; trois teintes tertiaires au plus par visuel. Contraste visé : WCAG AA, soit 4,5:1 pour le petit texte et 3:1 pour le grand.
- **Composition et navigation.** La charte décrit un système de mise en page. Navigation et animations : non établi.
- **Représentation des données.** Le Viewer affiche des modèles 2D et 3D dans le navigateur.
- **Architecture et principes publiés.** Viewer SDK : bibliothèque JavaScript fondée sur WebGL. Le format SVF2 permet un chargement incrémental. La version 8 emploie OPFS comme cache et exige les WebSockets.
- **Transférable.** Chargement incrémental des grands modèles. Limite stricte du nombre de couleurs par visuel. Seuils de contraste écrits dans la charte.
- **Limites.** Artifakt n'est pas réutilisable. Les fichiers SVF2 ne se téléchargent pas pour un usage hors ligne. Licence et poids du Viewer : non établi. Lien avec Three.js : non établi.
- **Proposition pour Genesis.** Vue moléculaire à chargement progressif pour Molecularis : silhouette, puis squelette, puis détails. Les données viennent de fichiers locaux déjà vérifiés. Règle de composition : trois couleurs d'accent au plus par visuel, contrôlées par script.
- **Validation.** Silhouette visible en moins de 300 ms et modèle complet en moins de 2 s sur la machine de référence. Aucun visuel ne dépasse trois teintes d'accent. La vue fonctionne hors ligne.
- **Sources.** [1](https://brand.autodesk.com/brand-system/typography/), [2](https://brand.autodesk.com/brand-system/color/), [3](https://brand.autodesk.com/visual-system/layout-system/), [4](https://aps.autodesk.com/en/docs/viewer/v7/developers_guide/overview/), [5](https://aps.autodesk.com/en/docs/model-derivative/v2/developers_guide/basics/preperation), [6](https://aps.autodesk.com/en/docs/viewer/v8/change_history/changelog_v7/)

### SideFX

Éditeur de Houdini, logiciel 3D procédural à base de nœuds. Site : https://www.sidefx.com. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Éditeur de réseau où l'on relie des nœuds. L'interface peut afficher les liens de dépendance entre paramètres et une liste de dépendances par nœud.
- **Représentation des données.** La géométrie circule de nœud en nœud avec ses attributs. Un nœud peut ne modifier que des attributs sans dupliquer toute l'entrée.
- **Architecture et principes publiés.** Documentation publique du HDK : le calcul (« cooking ») suit un graphe de dépendances. Les nœuds les plus éloignés sont calculés en premier. Un nœud réutilise son cache tant que son entrée n'a pas changé.
- **Transférable.** Pipeline sous forme de graphe à cache. Recalcul limité à l'aval d'un changement. Dépendances visibles dans l'interface.
- **Limites.** Apprentice est gratuit et réservé à l'apprentissage ; Indie vise les artistes sous 100 000 dollars de revenus. Poids : non établi. Aucun composant à embarquer.
- **Proposition pour Genesis.** Le pipeline de Genesis devient un graphe de nœuds à empreinte : collecte, classement, vérification, rédaction FR, traductions EN et AR, visuel. Un nœud ne s'exécute que si l'empreinte de ses entrées change. L'écran montre ce qui a été recalculé et ce qui vient du cache.
- **Validation.** Modifier la seule illustration ne déclenche aucun appel au modèle de rédaction. Relancer un article inchangé produit zéro appel API payant.
- **Sources.** [1](https://www.sidefx.com/docs/hdk/_h_d_k__op_basics__overview__cooking.html), [2](https://www.sidefx.com/docs/hdk/_h_d_k__data_flow__s_o_p.html), [3](https://www.sidefx.com/docs/houdini/network/dependencies.html), [4](https://www.sidefx.com/docs/houdini/network/), [5](https://www.sidefx.com/faq/indie-new/), [6](https://www.sidefx.com/faq/apprentice/)

### Meshy

Service de génération de modèles 3D par IA, fondé en 2021 à San José par Ethan Hu, créateur de Taichi. Site : https://www.meshy.ai. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** Sorties en GLB, FBX, OBJ, STL, USDZ et 3MF, avec textures PBR.
- **Architecture et principes publiés.** API de texte vers 3D, d'image vers 3D, de texture et de conversion. Aucune publication décrivant les modèles n'a été trouvée : non établi.
- **Transférable.** GLB comme format d'échange unique pour le web. Étape de conversion et de simplification séparée de la génération.
- **Limites.** Offre gratuite : ressources sous CC BY 4.0, attribution obligatoire ; offre payante : propriété des ressources. Les versions du modèle changent vite. Une forme générée n'a aucune valeur structurale : interdite pour représenter une molécule réelle. Service en ligne.
- **Proposition pour Genesis.** Pas d'appel à l'exécution. Si un décor 3D est voulu, le produire une fois, le simplifier, le convertir en GLB et le livrer avec sa mention de licence. Les molécules viennent uniquement de coordonnées sourcées, jamais d'un générateur.
- **Validation.** Chaque ressource livrée a une fiche origine, licence, date. Total des ressources 3D sous 5 Mo. Zéro molécule sans identifiant de base de données publique.
- **Sources.** [1](https://docs.meshy.ai/en), [2](https://docs.meshy.ai/llms.txt), [3](https://meshy.ai/pricing), [4](https://docs.meshy.ai/faq), [5](https://3dprintingindustry.com/news/interview-when-ai-generated-geometry-meets-the-limits-of-3d-printing-248780/), [6](https://help.scenario.com/articles/5709143930-meshy-the-essentials)

### Runway

Entreprise d'IA générative pour la vidéo. Modèles Gen-4 et Gen-4.5, puis famille de modèles de monde GWM-1 annoncée le 11 décembre 2025. Site : https://runwayml.com. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Publié : Esser et al., « Structure and Content-Guided Video Synthesis with Diffusion Models », ICCV 2023 (arXiv 2302.03011). La structure est représentée par des estimations de profondeur et séparée du contenu ; l'entraînement mêle images et vidéos. Pour les modèles récents : non établi.
- **Transférable.** Séparer explicitement la structure du contenu et du style. Contrôler la cohérence dans le temps.
- **Limites.** Service en ligne ; une API existe. Une vidéo générée n'est pas une preuve scientifique et peut induire en erreur. Autres entités nommées Runway possibles : l'identité est ici confirmée par l'article et le site de recherche.
- **Proposition pour Genesis.** Aucune vidéo générée dans Genesis. Reprendre la séparation dans svg-art.js : la structure (cible, voie, phase d'essai) vient des données vérifiées ; le style vient du sujet et de la graine PMID. Changer de style ne change jamais la structure.
- **Validation.** Deux styles appliqués au même article donnent la même liste d'éléments de structure. Même PMID et même style : SVG identique octet par octet.
- **Sources.** [1](https://arxiv.org/abs/2302.03011v1), [2](https://openaccess.thecvf.com/content/ICCV2023/html/Esser_Structure_and_Content-Guided_Video_Synthesis_with_Diffusion_Models_ICCV_2023_paper.html), [3](https://docs.dev.runwayml.com/), [4](https://runwayml.com/research/introducing-runway-gwm-1), [5](https://techcrunch.com/2025/12/11/runway-releases-its-first-world-model-adds-native-audio-to-latest-video-model)

### Inworld AI

Entreprise d'IA conversationnelle, connue pour les personnages de jeu. Elle documente aujourd'hui un moteur d'agents (Runtime) et des services de voix. Site : https://inworld.ai. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** Pipeline décrit comme un graphe de nœuds reliés par des arêtes qui règlent la circulation des données.
- **Architecture et principes publiés.** Nœuds fournis : conversation par modèle distant, synthèse vocale, reconnaissance vocale. Nœuds personnalisés par extension d'une classe. Composants partagés entre nœuds. SDK Node.js, Unity et Unreal.
- **Transférable.** Graphe d'agents explicite plutôt qu'enchaînement caché. Nœuds typés et testables seuls. Configuration partagée entre nœuds.
- **Limites.** Positionnement en évolution : un entretien de 2025 parle du passage d'un moteur de personnages à un cadre logiciel. Offre actuelle exacte à confirmer. Service en ligne. Licence et poids des SDK : non établi.
- **Proposition pour Genesis.** Registre de nœuds d'agents avec contrat d'entrée et de sortie en zod, coût maximal et délai maximal. Le graphe exécuté est dessiné à l'écran à partir du registre. Un nœud peut être rejoué seul avec une entrée enregistrée.
- **Validation.** Le graphe affiché est identique au graphe exécuté, vérifié par comparaison automatique. Chaque nœud a au moins un test sur entrée enregistrée. Tout dépassement de délai annule le nœud en moins de 1 s.
- **Sources.** [1](https://docs.inworld.ai/node/core-concepts/graphs), [2](https://docs.inworld.ai/node/core-concepts/overview), [3](https://docs.inworld.ai/node/runtime-reference/overview), [4](https://wccftech.com/inworld-ai-gdc-2025-qa-aaa-games-want-to-be-secret-but-theres-going-to-be-large-titles-announced/amp/), [5](https://research.contrary.com/report/inworld-ai)

### Convai

Plateforme de personnages conversationnels pour mondes 3D, fondée en 2022 à San José par Purnendu Mukherjee. Site : https://convai.com. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Les personnages perçoivent leur environnement, conversent et exécutent des actions. Le « Narrative Design » organise le dialogue en sections reliées par des déclencheurs.
- **Représentation des données.** Une banque de connaissances alimente les réponses du personnage.
- **Architecture et principes publiés.** Conversation par modèle de langue combinée à des arbres de comportement pour l'attitude par défaut, selon le blog développeurs de NVIDIA. Extensions Unity et Unreal. Partenariat avec NVIDIA ACE.
- **Transférable.** Comportement par défaut déterministe, modèle de langue seulement quand il apporte quelque chose. Déroulé en sections et déclencheurs. Réponses ancrées dans une base documentaire.
- **Limites.** Des utilisateurs signalent une banque de connaissances peu fiable. Prix, licence et poids : non établi. Un avatar bavard peut masquer l'absence de travail réel.
- **Proposition pour Genesis.** Aucun avatar parlant. Chaque mission suit des sections : demande, collecte, contradiction, décision, archive. Un déclencheur est un événement serveur. Le journal d'une civilisation n'affiche que des phrases issues de gabarits remplis par des faits.
- **Validation.** Chaque phrase du journal renvoie à un événement ou un PMID. Avec le modèle de langue coupé, les missions restent lisibles et le mode sans IA est signalé.
- **Sources.** [1](https://docs.convai.com/api-docs/plugins-and-integrations/convai-unreal-engine-plugin/features/narrative-design/how-narrative-design-works), [2](https://docs.convai.com/api-docs/plugins-and-integrations/convai-unreal-engine-plugin/overview/what-is-the-convai-unreal-engine-plugin), [3](https://developer.nvidia.com/blog/spotlight-convai-reinvents-non-playable-character-interactions/), [4](https://linkedin.com/company/convaitech), [5](https://www.nasdaq.com/articles/convai-uses-ai-to-make-computer-generated-characters-more-human), [6](https://forum.convai.com/t/knowledge-bank-works-in-web-playground-but-character-has-no-access-to-it-in-unreal-engine/6377)

### Maxon

Éditeur de Cinema 4D et de Redshift. Référence retenue pour MoGraph, sa boîte à outils d'animation graphique. Site : https://www.maxon.net. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Un objet Cloner répète des éléments. Des effecteurs en modifient position, taille, angle et couleur. Des champs règlent où l'effet agit.
- **Représentation des données.** Dispositions du Cloner : linéaire, radiale, grille, nid d'abeilles. Depuis la version 2026.1, une distribution avancée fondée sur des nœuds s'ajoute.
- **Architecture et principes publiés.** Principe documenté : une règle de répétition, des modificateurs séparés, des champs spatiaux d'atténuation. Implémentation interne : non établi.
- **Transférable.** Animer une population par quelques règles et non élément par élément. Séparer disposition, effet et zone d'effet.
- **Limites.** Logiciel commercial par abonnement ; les prix trouvés viennent d'agrégateurs contradictoires. Poids : sans objet, aucun composant à embarquer.
- **Proposition pour Genesis.** Moteur de population pour les agents : disposition radiale ou nid d'abeilles par civilisation, effecteurs liés à des mesures. Un champ circulaire part de l'agent qui termine une mission et éclaire ses voisins concernés. Le nombre d'agents dessinés est le nombre réel.
- **Validation.** Le nombre d'agents affichés égale le nombre d'agents enregistrés. 500 agents animés à 60 images par seconde en Canvas 2D sur la machine de référence. Une même graine redonne la même disposition.
- **Sources.** [1](https://help.maxon.net/c4d/en-us/Content/html/OMOGRAPH_CLONER.html), [2](https://help.maxon.net/c4d/2027/en-us/Content/html/OMOGRAPH_CLONER-ID_OBJECTPROPERTIES.html), [3](https://help.maxon.net/c4d/2025/en-us/Content/html/OEPLAIN-ID_MG_BASEEFFECTOR_GROUPPARAMETER.html), [4](https://www.motionmedia.com/mm-blog/a-guide-to-cinema-4d-pricing/)

### Tableau

Éditeur de logiciels d'analyse visuelle, issu du projet de recherche Polaris de Stanford. Site : https://www.tableau.com. Confiance : **élevé**.

- **Identité visuelle.** Tableau 10 (2016) : palettes entièrement redessinées sous la direction de Maureen Stone et police conçue pour les données avec Tobias Frere-Jones, lisible en petite taille. Valeurs exactes : non établi.
- **Composition et navigation.** L'interface Polaris étend le tableau croisé dynamique. Show Me propose un graphique à partir des champs choisis.
- **Représentation des données.** Une algèbre de tables décrit une large famille de vues : forme, taille, orientation, couleur et texture. Petits multiples.
- **Architecture et principes publiés.** Publié : Stolte, Tang et Hanrahan, « Polaris », IEEE TVCG, 2002, base de VizQL. Mackinlay, Hanrahan et Stolte, « Show Me: Automatic Presentation for Visual Analysis », IEEE TVCG, 2007 : choix automatique du type de marque et construction de petits multiples.
- **Transférable.** Choisir le graphique d'après le type des données. Soigner les réglages par défaut, car peu d'utilisateurs les changent. Petits multiples pour comparer.
- **Limites.** Logiciel commercial. Licence des palettes et de la police : non établi. Aucun composant à embarquer.
- **Proposition pour Genesis.** Fonction chooseChart dans Visualis : reçoit les types des champs et rend une forme parmi six. Effet avec intervalle : forêt. Dates d'essais : frise. Comptages : barres. Cas non couvert : tableau. Le motif du choix est affiché.
- **Validation.** Table de décision couverte à 100 % par des tests. Aucun graphique produit à partir de moins de deux valeurs. Palette à 8 teintes distinctes en vision normale et en deutéranopie simulée.
- **Sources.** [1](https://graphics.stanford.edu/papers/polaris_extended/), [2](https://cacm.acm.org/research/technical-perspective-the-polaris-tableau-system), [3](https://www.tableau.com/research/publications/show-me-automatic-presentation-visual-analysis), [4](https://www.tableau.com/blog/colors-upgrade-tableau-10-56782), [5](https://www.tableau.com/about/blog/2016/8/tableau-10-includes-beautiful-new-font-57570), [6](https://tableau.com/research/people/maureen-stone)

### Esri

Éditeur du système cartographique ArcGIS et du système de design Calcite. Site : https://www.esri.com. Confiance : **élevé**.

- **Identité visuelle.** Police Avenir Next, avec Avenir, Helvetica Neue et sans-serif en repli. Bleu d'interface #007ac2 dans calcite-colors. Couleurs fortes rares, centrées sur le bleu. Modes clair et sombre conformes au contraste WCAG AA selon Esri.
- **Composition et navigation.** Les groupes de points se dissolvent en zoomant grâce à un seuil d'échelle. Autres points : non établi.
- **Représentation des données.** Regroupement de points denses en grappes définies à l'écran. Chaque grappe résume les attributs par une moyenne. Découpage en cases disponible depuis la version 4.24.
- **Architecture et principes publiés.** Smart Mapping calcule des statistiques sur les données, puis choisit un rendu et une palette adaptés au fond.
- **Transférable.** Agrégation selon l'échelle, avec résumé lisible. Choix du rendu à partir des statistiques réelles. Couleurs fortes réservées au sens.
- **Limites.** Calcite n'est pas open source au sens courant : tous droits réservés, accord-cadre Esri et compte ArcGIS requis. Licence et poids du SDK JavaScript : non établi. Rejeté comme dépendance.
- **Proposition pour Genesis.** Quand deux nœuds du graphe se touchent à l'écran, les fusionner en grappe avec effectif, niveau de preuve médian et part d'articles récents. Un clic zoome jusqu'à dissolution. La médiane est affichée avec l'effectif pour éviter une fausse précision.
- **Validation.** La somme des effectifs des grappes égale le nombre de nœuds à tout zoom. Aucune étiquette ne se chevauche à l'écran. Calcul des grappes en moins de 16 ms pour 5 000 nœuds.
- **Sources.** [1](https://developers.arcgis.com/calcite-design-system/foundations/typography), [2](https://www.npmjs.com/package/@esri/calcite-colors), [3](https://www.esri.com/about/newsroom/arcuser/calcite), [4](https://developers.arcgis.com/javascript/latest/visualization/high-density-data/clustering), [5](https://developers.arcgis.com/javascript/latest/visualization/data-driven-styles/smart-mapping/), [6](https://developers.arcgis.com/calcite-design-system/resources/licensing/)

## Standards et bibliothèques

### HTML

Langage de structure du web, maintenu comme standard évolutif par le WHATWG. Site : https://html.spec.whatwg.org. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** L'élément dialog reçoit le focus à l'ouverture modale et porte le rôle « dialog ». L'attribut popover n'apporte aucun rôle : il faut l'ajouter. L'attribut dir règle le sens du texte ; bdi isole un texte de sens inconnu.
- **Représentation des données.** Éléments sémantiques, tableaux, listes et attributs de données.
- **Architecture et principes publiés.** Standard public : analyse, arbre du document et API. L'élément dialog est disponible dans les navigateurs depuis mars 2022 selon MDN.
- **Transférable.** Composants natifs avant tout composant maison. Sens d'écriture porté par le document. Isolation des noms latins dans un texte arabe.
- **Limites.** Licence de la spécification : Creative Commons BY, version exacte non vérifiée. Poids : nul, fourni par Chromium dans Electron. Le contenu injecté reste un risque : ne jamais insérer de HTML venu d'une source externe.
- **Proposition pour Genesis.** Lecteur d'article en dialog natif. Menus et bulles en popover avec rôle explicite. Noms de molécules, doses et PMID entourés de bdi dans la version arabe. Tout texte externe passe par textContent.
- **Validation.** Le focus revient au déclencheur à la fermeture dans 100 % des cas. Un résumé contenant une balise script s'affiche comme texte. Les doses se lisent dans le bon ordre en arabe, contrôlé sur 20 exemples.
- **Sources.** [1](https://html.spec.whatwg.org/dev/popover.html), [2](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/dialog), [3](https://developer.mozilla.org/docs/Web/HTML/Global_attributes/dir), [4](https://w3.org/International/questions/qa-html-dir), [5](https://web.dev/articles/baseline-in-action-dialog-popover), [6](https://blog.whatwg.org/2017/12)

### CSS

Langage de présentation du web, normalisé par le W3C en modules. Site : https://www.w3.org/Style/CSS/. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Les animations de transform et d'opacity évitent la mise en page et la peinture. La requête prefers-reduced-motion signale une préférence pour moins de mouvement. Elle est largement disponible depuis janvier 2020.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** Les propriétés logiques suivent le sens d'écriture : margin-inline-start vaut la gauche en latin et la droite en arabe. Le module était encore un brouillon de travail en décembre 2025.
- **Transférable.** Une seule règle pour LTR et RTL. Animation limitée aux propriétés du compositeur. Respect du choix de mouvement réduit.
- **Limites.** Licence des textes W3C : Document License ; code des spécifications sous Software License. Poids : nul. Trop de calques composités consomme de la mémoire, selon web.dev.
- **Proposition pour Genesis.** Remplacer les règles dédoublées [dir="rtl"] de public/styles.css par des propriétés logiques (inset-inline, padding-inline). Animer seulement transform et opacity. En mouvement réduit, remplacer le déplacement par un changement d'état fixe portant la même information.
- **Validation.** Le nombre de règles [dir="rtl"] passe de 12 lignes à moins de cinq. Zéro animation de left, top, width ou height, vérifié par script. En mouvement réduit, chaque état reste identifiable sur capture.
- **Sources.** [1](https://www.w3.org/TR/2025/WD-css-logical-1-20251204), [2](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_Logical_Properties/Margins_borders_padding), [3](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count), [4](https://web.dev/articles/animations-overview.md), [5](https://web-platform-dx.github.io/web-features-explorer/features/prefers-reduced-motion), [6](https://w3.org/copyright/document-license/)

### SVG

Format vectoriel du web, normalisé par le W3C. Site : https://www.w3.org/TR/SVG2/. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Éléments présents dans le document, donc stylables, animables et interactifs.
- **Représentation des données.** Formes, chemins, textes et groupes, avec title et desc pour l'accessibilité.
- **Architecture et principes publiés.** SVG 2 : Candidate Recommendation mise à jour en octobre 2026. Performance publiée : Horak, Kister et Dachselt (poster, 2018) observent une baisse à partir de 400 nœuds, soit environ 8 000 éléments graphiques, et un résultat proche entre SVG et Canvas. L'article deck.gl situe le confort autour de mille éléments DOM.
- **Transférable.** Format par défaut pour diagrammes et illustrations. Bascule vers Canvas ou WebGL selon le nombre d'éléments. Nom accessible explicite.
- **Limites.** La prise en charge de title et desc varie selon les lecteurs d'écran ; role="img" et aria-labelledby améliorent le résultat. Le seuil exact dépend de la machine. Licence du texte : W3C. Poids : nul.
- **Proposition pour Genesis.** Conserver svg-art.js et l'étendre par Visualis. Chaque SVG porte role="img", title et desc dans la langue affichée. Règle : SVG sous 800 éléments, Canvas au-delà, WebGL au-delà de 10 000.
- **Validation.** 100 % des SVG ont un nom accessible non vide dans les trois langues. Le seuil de bascule est confirmé par une mesure sur la machine de référence. Même graine : même fichier.
- **Sources.** [1](https://w3.org/news/2026/updated-candidate-recommendation-scalable-vector-graphics-svg-2), [2](https://w3.org/TR/SVG2), [3](https://www.w3.org/WAI/standards-guidelines/act/rules/explicit-SVG-image-non-empty-accessible-name-7d6734/), [4](https://data.europa.eu/apps/data-visualisation-guide/accessible-svg-and-aria), [5](https://mt.inf.tu-dresden.de/cnt/uploads/Horak-2018-Graph-Performance-Poster.pdf), [6](https://arxiv.org/pdf/1910.08865)

### Apache ECharts

Bibliothèque de graphiques web de la fondation Apache. Les auteurs de l'article fondateur viennent de Baidu et de l'université du Zhejiang. Site : https://echarts.apache.org. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Interactions intégrées riches, selon l'article fondateur. Détail : non établi.
- **Représentation des données.** Motifs de remplissage (« decal ») en plus de la couleur depuis la version 5. Le composant aria doit être importé explicitement.
- **Architecture et principes publiés.** Publié : Li et al., « ECharts: A declarative framework for rapid construction of web-based visualization », Visual Informatics, 2018. Graphique décrit par un objet d'options. Rendu Canvas ou SVG à choisir à l'import.
- **Transférable.** Description déclarative du graphique. Motif en plus de la couleur pour distinguer les séries. Choix explicite du moteur de rendu.
- **Limites.** Licence : Apache-2.0. Poids indicatif de sources tierces : environ 900 Ko minifiés complet, 200 Ko avec import sélectif, 300 à 380 Ko gzip complet. Lourd pour les besoins actuels.
- **Proposition pour Genesis.** Ne pas embarquer. Reprendre l'objet d'options déclaratif pour les tracés maison, validé par zod. Ajouter des motifs SVG aux niveaux de preuve : plein pour élevé, hachures pour moyen, points pour faible.
- **Validation.** Les trois niveaux de preuve se distinguent sur une capture en niveaux de gris par 5 testeurs sur 5. Un objet d'options invalide est refusé avant tout rendu.
- **Sources.** [1](https://echarts.apache.org/handbook/en/basics/import), [2](https://echarts.apache.org/handbook/en/best-practices/aria), [3](https://doaj.org/article/59e80f103c10468e98e6a50101789330), [4](https://www.github.com/apache/echarts/blob/master/package.json), [5](https://hugocxl.github.io/react-echarts/docs/bundle-size), [6](https://chartts.pages.dev/compare/echarts)

### D3.js

Bibliothèque JavaScript modulaire de visualisation, de bas niveau. Site : https://d3js.org. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Transitions et interactions construites par transformation directe du document.
- **Représentation des données.** Associe des données à des éléments du document. Aucun type de graphique imposé.
- **Architecture et principes publiés.** Publié : Bostock, Ogievetsky et Heer, « D3: Data-Driven Documents », IEEE TVCG, 2011. Le module d3-force intègre par Verlet en vitesse. La répulsion emploie un arbre quaternaire et l'approximation de Barnes-Hut, en O(n log n), avec theta de 0,9 par défaut.
- **Transférable.** Module d3-force utilisable seul. Algorithme documenté et réglable. Séparation du calcul et du rendu.
- **Limites.** Licence : ISC. Poids complet indicatif : 273 Ko minifiés, 90 Ko gzip. Poids de d3-force seul : non établi. Bibliothèque de bas niveau : l'accessibilité reste à écrire.
- **Proposition pour Genesis.** Seule dépendance graphique à considérer : d3-force, sans le reste de D3. Exécution dans un Web Worker, positions transmises en Float32Array. Arrêt du calcul une fois la disposition stable. Rendu par le module Canvas de Genesis.
- **Validation.** 2 000 nœuds et 5 000 liens stabilisés en moins de 3 s. Aucune tâche de plus de 50 ms sur le fil principal pendant le calcul. Mêmes données et même graine : mêmes positions.
- **Sources.** [1](https://d3js.org/d3-force/simulation), [2](https://d3js.org/d3-force/many-body), [3](https://idl.uw.edu/papers/d3), [4](https://www.npmjs.com:443/package/d3), [5](https://depscope.dev/pkg/npm/d3)

### Observable

Entreprise et outils de visualisation : cahiers réactifs, Observable Framework et bibliothèque Observable Plot. Site : https://observablehq.com. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Les cellules se recalculent selon leurs dépendances et non selon leur ordre dans la page.
- **Représentation des données.** Plot compose des marques qui partagent des échelles. Les facettes répètent un graphique par catégorie.
- **Architecture et principes publiés.** Observable Runtime : flux de données réactif. Exécution en ordre topologique d'après les références entre variables, comme dans un tableur, selon la documentation de Framework.
- **Transférable.** Recalcul automatique des vues dérivées. Dépendances déclarées. Échelles partagées entre graphiques comparables.
- **Limites.** Licence de Plot et de Framework : ISC. Plot dépend de D3. Poids : non établi. Ne pas confondre avec les « observables » de RxJS.
- **Proposition pour Genesis.** Petit magasin réactif maison dans l'interface : sources (événements SSE), valeurs dérivées (taux de rejet, quota), vues. Un cycle de dépendances est refusé au démarrage. Les vues d'une même page partagent leurs échelles.
- **Validation.** Un événement ne recalcule que les vues qui en dépendent, compté par test. Magasin sous 3 Ko minifiés. Tout cycle provoque une erreur explicite au démarrage.
- **Sources.** [1](https://github.com/observablehq), [2](https://framework-d9f.pages.dev/javascript/reactivity), [3](https://awesome.ecosyste.ms/projects/github.com%2Fobservablehq%2Fruntime), [4](https://observablehq.com/plot/features/marks), [5](https://observablehq.com/plot/features/facets), [6](https://npmjs.com/package/@observablehq/plot)

### Three.js

Bibliothèque JavaScript 3D pour le web. Site : https://threejs.org. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** Scène, maillages, matériaux et caméras.
- **Architecture et principes publiés.** Rendu WebGL 2 par défaut depuis la version 118. InstancedMesh dessine de nombreux objets de même géométrie et matériau en peu d'appels. Un moteur WebGPU existe ; son repli n'a pas été vérifié.
- **Transférable.** Instanciation pour les populations d'objets identiques : atomes, agents. Regroupement des appels de dessin.
- **Limites.** Licence : MIT. Poids ancien (0.130.1) : 609 Ko minifiés, 147 Ko gzip ; en hausse depuis. L'élagage est jugé faible sur les forums. Le gain d'instanciation est nul si le processeur n'est pas le facteur limitant.
- **Proposition pour Genesis.** Dépendance optionnelle, chargée seulement à l'ouverture de la vue moléculaire 3D. Atomes en InstancedMesh, un par élément chimique, coordonnées issues d'une base publique. L'univers des civilisations reste sans Three.js.
- **Validation.** Three.js absent des ressources chargées au démarrage. Protéine de 5 000 atomes affichée en moins de 10 appels de dessin et à 60 images par seconde. Mémoire rendue à la fermeture de la vue.
- **Sources.** [1](https://threejs.org/docs/pages/InstancedMesh.html), [2](https://github.com/mrdoob/three.js/), [3](https://Www.wikipedia.org/wiki/Threejs), [4](https://discourse.threejs.org/t/bundle-size-reduction/38602), [5](https://discourse.threejs.org/t/tree-shaking-three-js/1349?page=3), [6](https://discourse.threejs.org/t/the-drawcall-once-advantage-of-instancedmesh-does-not-seem-to-be-reflected/18278)

### WebGL

Interface de rendu 3D et 2D accélérée du navigateur, normalisée par Khronos. Site : https://www.khronos.org/webgl/. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** Tampons, textures et programmes ; aucun objet de haut niveau.
- **Architecture et principes publiés.** Un contexte peut être perdu. Sans écouteur appelant preventDefault, il n'est pas restauré. Après restauration, textures et tampons doivent être recréés. L'extension WEBGL_lose_context simule la perte.
- **Transférable.** Un seul contexte partagé par toutes les vues. Reprise testée après perte. Données conservées hors du GPU.
- **Limites.** Les navigateurs limitent les contextes actifs, à 16 selon WebKit et plusieurs signalements, et suppriment le plus ancien. Texte difficile à rendre. Aucune accessibilité native. Licence de la spécification : non établi. Poids : nul.
- **Proposition pour Genesis.** Un canvas WebGL2 unique en fond, partagé par les 8 civilisations via des zones de découpe. Module « glHost » : création, perte, restauration, libération. Texte et commandes restent en HTML au-dessus. Pause quand la fenêtre est masquée.
- **Validation.** Au plus un contexte pour l'univers et un pour la vue moléculaire. Perte simulée : retour à l'image en moins de 1 s, sans donnée perdue. Processeur sous 1 % fenêtre masquée.
- **Sources.** [1](https://wikis.khronos.org/webgl/HandlingContextLost), [2](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextlost_event), [3](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextrestored_event), [4](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_lose_context), [5](https://developer.mozilla.org/docs/Web/API/WebGL_API/WebGL_best_practices), [6](https://webkit.googlesource.com/WebKit/+/70e10861eb2fbd9d0862fd8702874c25ae5d8bfd%5E%21)

### shaders

Programmes exécutés par le processeur graphique, écrits en GLSL ES pour WebGL. Référence générique : l'étude porte sur les techniques de fragment shaders publiées. Site : https://thebookofshaders.com. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Bruit fractal animé, champs de distance, mélanges de formes.
- **Représentation des données.** Des valeurs transmises au programme (uniforms) règlent l'image.
- **Architecture et principes publiés.** Publié : McEwan, Sheets, Gustavson et Richardson, « Efficient computational noise in GLSL » (arXiv 1204.1461). Bruit fractal : somme d'un nombre fini d'octaves. Champs de distance : articles d'Inigo Quilez et bibliothèque hg_sdf.
- **Transférable.** Petit nombre de paramètres lisibles. Octaves limitées par la taille du pixel. Formes calculées sans texture à télécharger.
- **Limites.** Licences à vérifier fichier par fichier : webgl-noise MIT, hg_sdf MIT, certains codes de Quilez MIT. Licence de The Book of Shaders : non établi. Poids : non établi. Risque d'effet décoratif sans information, de chauffe et de clignotement.
- **Proposition pour Genesis.** Un seul fragment shader de fond, écrit pour Genesis, à quatre uniforms réels : charge de missions, taux de rejet, fraîcheur des données, erreur. Trois octaves au plus. Légende permanente. Variante fixe en mouvement réduit et sur batterie.
- **Validation.** Sans événement, l'image est fixe : deux captures à 10 s d'écart sont identiques. Coût GPU sous 4 ms par image en 1920 x 1080 sur GPU intégré. Aucun éclair au-delà de 3 par seconde.
- **Sources.** [1](https://thebookofshaders.com/13/), [2](https://thebookofshaders.com/11/), [3](https://arxiv.org/pdf/1204.1461), [4](https://uithub.com/stegu/webgl-noise), [5](https://iquilezles.org/articles/raymarchingdf), [6](https://in4k.github.io/html_articles/hg_sdf.html)

### GSAP

Bibliothèque d'animation JavaScript de GreenSock, désormais détenue par Webflow. Site : https://gsap.com. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** La fonction gsap.matchMedia() adapte ou retire les animations selon une requête, dont prefers-reduced-motion. Disponible depuis la version 3.11.
- **Représentation des données.** non établi
- **Architecture et principes publiés.** non établi
- **Transférable.** Animations déclarées par condition d'affichage. Réversibilité complète au changement de préférence. Contenu lisible même si aucune animation ne s'exécute.
- **Limites.** Licence « standard no charge », et non open source : gratuite, y compris les anciens modules payants, mais interdite dans un outil d'animation sans code concurrent de Webflow. Webflow peut révoquer l'accès en cas de non-respect. Poids indicatif d'un agrégateur : 69 Ko minifiés, 27 Ko gzip.
- **Proposition pour Genesis.** Ne pas embarquer : la licence n'est pas libre et le besoin est couvert par l'API Web Animations. Module « motion.js » maison : toute animation est créée par une fonction unique qui lit la préférence de mouvement et un réglage interne, puis peut tout annuler.
- **Validation.** Le changement de préférence prend effet en moins de 500 ms sans rechargement. Aucune animation créée hors du module, vérifié par script. Aucune animation orpheline après 1 000 événements.
- **Sources.** [1](https://gsap.com/community/standard-license/), [2](https://webflow.com/blog/gsap-becomes-free), [3](https://gsap.com/docs/v3/GSAP/gsap.matchMedia()), [4](https://www.gsap.com/resources/a11y/), [5](https://depscope.dev/pkg/npm/gsap), [6](https://mcp.depscope.dev/pkg/npm/gsap)

### ImageGen (génération d'images par API)

Terme générique : génération d'images par API. Étudié ici avec l'API Images d'OpenAI, déjà prise en charge par le projet, et Google Imagen. Site : https://developers.openai.com/api/docs/guides/image-generation/index.html. Confiance : **moyen**.

- **Identité visuelle.** non établi
- **Composition et navigation.** non établi
- **Représentation des données.** Images PNG, JPEG ou WebP. Fond transparent possible selon le modèle, avec sortie PNG ou WebP.
- **Architecture et principes publiés.** OpenAI joint des métadonnées C2PA et un filigrane SynthID aux images produites par son API. Une API de vérification de provenance existe. Architecture des modèles : non établi.
- **Transférable.** Marquage de provenance conservé et affiché. Modèle configurable. Repli local en cas d'échec.
- **Limites.** Selon la page officielle du modèle, gpt-image-1 a été arrêté le 23 octobre 2026. C'est pourtant le défaut du projet (src/config.js, src/generate/image.js). Les pages d'OpenAI citent des remplaçants différents : gpt-image-2.5 ou 2.6 (sunburst, flare). Imagen n'est plus disponible dans l'API Gemini. Nature et Springer Nature refusent en général les images d'IA générative dans leurs publications. Service payant. Licence et poids : non établi, aucune bibliothèque à embarquer. Nom ambigu.
- **Proposition pour Genesis.** Garder le SVG procédural par défaut. Fournisseur payant désactivé par défaut, modèle fixé en configuration et contrôlé au démarrage, plafond de dépense. Étiquette « illustration générée par IA » en FR, EN et AR, avec modèle et date. Interdit pour toute donnée, structure ou résultat.
- **Validation.** Modèle retiré : message explicite dans l'interface et repli SVG, sans perte d'article. 100 % des images générées portent l'étiquette et l'enregistrement du modèle. Dépense jamais supérieure au plafond.
- **Sources.** [1](https://developers.openai.com/api/docs/models/gpt-image-1), [2](https://developers.openai.com/api/docs/deprecations), [3](https://developers.openai.com/api/reference/python/resources/images/methods/generate), [4](https://developers.openai.com/api/docs/guides/content-provenance), [5](https://help.openai.com/en/articles/8912793), [6](https://firebase.google.com/docs/ai-logic/imagen-models-migration)

### Playwright

Outil de test de navigateurs de Microsoft, avec prise en charge d'Electron. Site : https://playwright.dev. Confiance : **élevé**.

- **Identité visuelle.** non établi
- **Composition et navigation.** Pilote l'application comme un utilisateur : fenêtres, clics, clavier, captures.
- **Représentation des données.** Captures comparées à des images de référence, avec seuils en pixels ou en proportion.
- **Architecture et principes publiés.** La fonction _electron.launch démarre une application Electron. La comparaison attend deux captures identiques de suite. Les animations CSS et Web sont neutralisées par défaut. La comparaison de pixels repose sur pixelmatch.
- **Transférable.** Tests sur l'application réelle et non sur une maquette. Captures produites par l'application, utilisables comme preuves. Seuils d'écart explicites.
- **Limites.** Licence : Apache-2.0. Poids : non établi ; outil de développement seulement, absent de l'installeur. Les captures varient selon le système et les polices : références à produire sous Windows. Les animations Canvas et WebGL ne sont pas couvertes par la neutralisation documentée.
- **Proposition pour Genesis.** Suite de bout en bout sur l'exécutable Windows, avec serveur PubMed simulé déjà présent dans test/. Parcours : démarrage, mission complète, passage AR et RTL, annulation, perte réseau, redémarrage. Horloge et graine fixées. Captures archivées comme preuves de recette.
- **Validation.** Tous les parcours passent sur l'exécutable empaqueté, et non sur le mode développement seul. Moins de 1 % d'échecs aléatoires sur 100 exécutions. Écart de capture sous 0,5 % des pixels.
- **Sources.** [1](https://playwright.dev/docs/api/class-electron), [2](https://electronjs.org/docs/latest/tutorial/automated-testing), [3](https://playwright.dev/docs/api/class-snapshotassertions), [4](https://camoa.github.io/dev-guides/testing/visual-regression/pixelmatch/pixelmatch-inside-playwright/), [5](https://registry.npmjs.org/@playwright/test/latest), [6](https://npmjs.com/playwright)
