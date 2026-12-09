PROJECT_CONTEXT.md

Les Cendres de Morvane

1. Présentation du projet

Les Cendres de Morvane est un RPG mobile fantasy médiéval développé en HTML5, CSS et JavaScript, avec Claude.ai (Projects) et Visual Studio Code. Le dépôt GitHub est la référence du code.

Le jeu est conçu en priorité pour une utilisation sur iPhone et Safari.

Le projet est développé progressivement. Il est essentiel de préserver le travail existant et d’éviter toute réécriture complète non justifiée.

2. Rôle des intervenants

* Utilisateur : directeur du projet, décide des orientations et valide les évolutions.
* Claude : développeur principal, chargé d’analyser, modifier et tester le code.
* ChatGPT : architecte technique, conseiller en game design, auditeur indépendant et contrôleur qualité.

Les décisions importantes doivent être documentées afin que tous les intervenants partagent la même compréhension du projet.

3. Direction artistique

Univers :

* Dark fantasy médiéval.
* Ambiance mystérieuse, ancienne et immersive.
* Inspirations : Donjons & Dragons, Dofus Retro, World of Warcraft et Le Seigneur des Anneaux.
* Interface inspirée des grimoires, parchemins et anciens livres.

La direction artistique doit rester cohérente entre les différents écrans.

Éviter les interfaces brouillonnes, les fenêtres trop imposantes et les éléments visuels excessivement décoratifs.

4. Vision du gameplay

Le jeu est actuellement solo. Le multijoueur est envisagé à long terme, mais ne doit pas être développé prématurément.

Les systèmes visés (tous existent au moins à l’état de base, sauf le dernier ; voir la section 6) :

* Exploration et découverte du monde.
* Combats tactiques au tour par tour.
* Progression du personnage.
* Inventaire et équipement.
* Métiers, récolte et artisanat.
* Quêtes et narration.
* Échanges entre joueurs à long terme.

La boucle de gameplay recherchée :
Explorer → récolter → combattre → récupérer du butin → rentrer au village → fabriquer ou améliorer son équipement → repartir explorer.

Les sessions de jeu doivent pouvoir durer environ 15 à 30 minutes.

5. Principes techniques impératifs

* Conserver la technologie HTML5 / CSS / JavaScript.
* Ne pas migrer vers Godot ou un autre moteur sans décision explicite.
* Préserver les systèmes fonctionnels.
* Éviter les réécritures globales.
* Privilégier les évolutions progressives et isolées.
* Maintenir la compatibilité mobile, notamment iPhone Safari.
* Tester les modifications et signaler clairement les limites des tests.
* Ne jamais prétendre qu’un test a été réalisé s’il ne l’a pas été.

Toute modification importante doit prévoir :

1. Un audit de l’existant.
2. Un plan d’intervention.
3. Une implémentation limitée au périmètre validé.
4. Des tests de non-régression.
5. Un rapport de résultats.

6. État connu du projet

État vérifié lors de la phase B (2026-12-07 et 2026-12-08) dans le code de la branche `main` complétée des fichiers de test de la phase A. Le détail technique est dans ARCHITECTURE.md et l’avancement dans ROADMAP.md.

Rendus par défaut :

* Le nouveau grimoire (interface en sept onglets), le nouvel atlas (carte d’exploration) et le combat en vue du dessus sont les rendus par défaut.
* L’ancien rendu ne subsiste que comme repli de diagnostic (`?rendu=ancien`) et dans les tests de non-régression.
* Le combat en vue du dessus s’appuie sur les règles existantes, sans les modifier : plateau de 8 × 8 cases, points d’action et de mouvement, sorts.

Systèmes du jeu en place (code présent et couvert par les tests automatiques) :

* Exploration : carte de l’île, déplacement en temps réel, brouillard de découverte, découverte de lieux, expéditions dans le brouillard, météo.
* Combat tactique au tour par tour : deux classes (Guerrier, Archer), 7 sorts par classe, statuts, IA de déplacement des ennemis, donjon.
* Personnage, caractéristiques, équipement, inventaire (sac de 20 lignes et réserve de ressources), quêtes et tutoriel.
* Métiers : travailleur du cuir et Cultivateur (outils, récolte automatique, spécialisations), atelier du village.
* Sauvegardes : locale avec copies de sécurité, export / import en texte, copie en ligne facultative.

Tests :

* `npm test` lance 25 suites automatiques (jsdom). Toutes ont réussi (lancement du 2026-12-07 ; aucun fichier du jeu modifié depuis).
* La phase A (validée) a corrigé deux tests qui ne fermaient pas le combat entre deux essais (équipement, sprites), ajouté une suite sur les essentiels du combat en vue du dessus et branché dans `npm test` cette suite et celle des conversions plateau ↔ écran.
* Non couverts par `npm test` : rendu graphique réel, tactile et performances sur iPhone.

Pas encore vérifié ou pas encore fait :

* Validation par l’utilisateur, sur iPhone réel, du combat en vue du dessus par défaut.
* Autres métiers, nouvelles zones, échanges entre joueurs : voir ROADMAP.md.

7. Méthode de travail

Avant toute modification :

* Identifier précisément les fichiers concernés.
* Comprendre les dépendances avec les systèmes existants.
* Vérifier les éventuelles régressions.
* Ne pas modifier les éléments hors périmètre.

Le développement avance par phases, une à la fois : la phase suivante ne commence qu’après la validation explicite de l’utilisateur.

Après chaque étape :

* Fournir un compte rendu compréhensible.
* Lister les fichiers modifiés.
* Présenter les tests exécutés et leurs résultats.
* Signaler les points non testés.
* Fournir une archive ZIP complète lorsque cela est nécessaire.

L’utilisateur est débutant en développement : les explications et manipulations doivent être progressives, concrètes et accessibles.

8. Règle fondamentale

La priorité est de construire un jeu cohérent, stable, agréable à jouer et évolutif.

Ne pas sacrifier la stabilité du projet à une amélioration visuelle ou technique.

En cas de doute sur l’architecture ou sur l’état réel du code, demander une vérification plutôt que supposer.