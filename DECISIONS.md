DECISIONS.md

Décisions officielles — Les Cendres de Morvane

Ce document conserve les décisions validées par le directeur du projet.

Une décision validée ne doit pas être modifiée silencieusement. Toute évolution doit être proposée et approuvée.

1. Technologies et développement

DEC-001 — Technologie du jeu

* Décision : conserver HTML5, CSS et JavaScript.
* Statut : validée.
* Conséquence : aucune migration vers Godot ou un autre moteur sans accord explicite.

DEC-002 — Développement progressif

* Décision : améliorer le projet existant sans repartir de zéro.
* Statut : validée.
* Conséquence : privilégier les modifications ciblées et la conservation des systèmes fonctionnels.

2. Vision du jeu

DEC-003 — Priorité au solo

* Décision : développer d’abord une expérience solo complète et cohérente.
* Statut : validée.
* Conséquence : le multijoueur reste une perspective à long terme.

DEC-004 — Durée des sessions

* Décision : concevoir le jeu pour des sessions d’environ 15 à 30 minutes.
* Statut : validée.
* Conséquence : proposer des objectifs accessibles et une progression régulière.

DEC-005 — Univers narratif

* Décision : privilégier le mystère, l’exploration et la découverte progressive de l’histoire du monde.
* Statut : validée.
* Conséquence : les petites quêtes doivent progressivement révéler une histoire plus vaste.

3. Direction artistique

DEC-006 — Identité visuelle

* Décision : adopter une direction dark fantasy médiévale.
* Inspirations : Dofus Retro, Donjons & Dragons, World of Warcraft et Le Seigneur des Anneaux.
* Statut : validée.

DEC-007 — Interface

* Décision : privilégier une interface immersive inspirée des grimoires et parchemins anciens.
* Statut : validée.
* Conséquence : rechercher une interface élégante, lisible et ergonomique, particulièrement sur iPhone.

DEC-017 — Rendus par défaut : grimoire et atlas

* Décision : le nouveau grimoire (interface en onglets) et le nouvel atlas (carte d’exploration) sont les rendus visuels retenus pour la suite du projet et sont activés par défaut. L’ancien rendu reste accessible uniquement comme repli de diagnostic (`?rendu=ancien`) et dans les tests de non-régression.
* Statut : validée (décision de l’utilisateur, consignée ici lors de la phase B).
* Conséquence : ne pas supprimer les fonctions de dessin historiques tant qu’elles servent à des couches non couvertes par l’atlas (eau, effets) ou au repli de diagnostic. Le choix de rendu n’entre jamais dans la sauvegarde.

4. Exploration

DEC-008 — Découverte progressive

* Décision : conserver le principe de découverte progressive de la carte et du brouillard d’exploration.
* Statut : validée.
* Conséquence : les zones inconnues doivent rester à découvrir.

DEC-009 — Ergonomie des interactions

* Décision : rendre les interactions avec les lieux intuitives et contextuelles.
* Statut : validée.
* Conséquence : éviter de multiplier les menus génériques et les actions peu compréhensibles.

5. Combat

DEC-010 — Système tactique

* Décision : conserver les fondations du combat tactique au tour par tour.
* Statut : validée.
* Conséquence : toute évolution graphique doit préserver les règles existantes, sauf validation spécifique.

DEC-011 — Nouveau rendu de combat

* Décision : étudier une nouvelle présentation du combat en vue du dessus.
* Statut : orientation validée ; implémentée dans le code (voir DEC-018).
* Conséquence : privilégier une transition progressive et conserver une solution de secours.
* Mise à jour du statut (2026-12-08, phase B) : le statut précédent était « orientation validée, implémentation à confirmer ».

DEC-018 — Combat en vue du dessus par défaut

* Décision : le combat s’affiche par défaut en vue du dessus (plateau de 8 × 8 cases, jetons), sans modifier les règles de combat. Le rendu isométrique historique est conservé comme repli de diagnostic.
* Statut : orientation validée par l’utilisateur ; validation de l’implémentation sur iPhone réel en attente (voir ROADMAP.md).
* Conséquence : réalise l’orientation de DEC-011. DEC-010 reste applicable : les règles de combat restent inchangées, y compris pour toute évolution graphique future. Le nouveau rendu est actif quand la zone « combat » de `core/rendu.js` est activée (par défaut).

6. Métiers et artisanat

DEC-012 — Importance des métiers

* Décision : faire des métiers un élément important de la progression.
* Statut : validée.
* Conséquence : les ressources et fabrications doivent avoir une utilité réelle dans le développement du personnage.

DEC-013 — Boucle de gameplay

* Décision : construire une boucle reliant exploration, récolte, combat, butin, artisanat et amélioration de l’équipement.
* Statut : validée.

7. Compatibilité

DEC-014 — Priorité mobile

* Décision : privilégier l’expérience sur iPhone et Safari mobile.
* Statut : validée.
* Conséquence : les tests doivent intégrer les contraintes tactiles et les différentes tailles d’écran.

8. Règles de gouvernance

DEC-015 — Validation des changements

* Décision : aucune modification importante de direction ou d’architecture sans validation de l’utilisateur.
* Statut : validée.

DEC-016 — Préservation des données

* Décision : protéger les sauvegardes et la progression du joueur.
* Statut : validée.
* Conséquence : toute modification du système de sauvegarde nécessite un audit et des tests spécifiques.

9. Historique des décisions

Toute nouvelle décision doit être ajoutée avec :

* Un identifiant unique.
* Une description claire.
* Son statut.
* Ses conséquences sur le projet.

Les décisions remplacées doivent rester dans l’historique avec une indication de leur remplacement.

Modifications de ce document :

* 2026-12-08 (phase B) : statut de DEC-011 mis à jour ; DEC-017 et DEC-018 ajoutées pour consigner les rendus par défaut. Aucune décision n’a été remplacée ni abandonnée. Ces modifications ont été approuvées par l’utilisateur le 2026-12-09 (DEC-018 avec un statut précisant que la validation de l’implémentation sur iPhone réel est en attente).

Règle fondamentale : une décision validée ne peut pas être considérée comme abandonnée sans accord explicite de l’utilisateur.