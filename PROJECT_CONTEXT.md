PROJECT_CONTEXT.md

Les Cendres de Morvane

1. Présentation du projet

Les Cendres de Morvane est un RPG mobile fantasy médiéval développé en HTML5, CSS et JavaScript, principalement avec Claude.ai Projects et Artifacts.

Le jeu est conçu en priorité pour une utilisation sur iPhone et Safari.

Le projet est développé progressivement. Il est essentiel de préserver le travail existant et d’éviter toute réécriture complète non justifiée.

2. Rôle des intervenants

* Utilisateur : directeur du projet, décide des orientations et valide les évolutions.
* Claude : développeur chargé d’analyser, modifier et tester le code.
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

Les systèmes envisagés :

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

Le projet a déjà connu plusieurs phases de développement et une refonte graphique.

La phase 3.3 constitue la dernière version de référence identifiée dans les échanges précédents.

La phase 4.0 a fait l’objet d’un audit et de travaux de conception autour d’une évolution du rendu des combats.

État connu lors du dernier audit :

* Combat existant sur une grille 8 × 8.
* Proposition d’un nouveau rendu de combat en vue du dessus.
* Conservation souhaitée des règles de combat existantes.
* Nouveau rendu envisagé derrière un feature flag.
* Ancien rendu à conserver comme solution de secours.
* Phase 4.1 non commencée selon le dernier rapport connu.

Ces éléments doivent être vérifiés dans les fichiers réels avant toute intervention.

7. Méthode de travail

Avant toute modification :

* Identifier précisément les fichiers concernés.
* Comprendre les dépendances avec les systèmes existants.
* Vérifier les éventuelles régressions.
* Ne pas modifier les éléments hors périmètre.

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