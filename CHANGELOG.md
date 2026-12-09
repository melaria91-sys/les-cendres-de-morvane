CHANGELOG.md

Historique des modifications — Les Cendres de Morvane

Ce document conserve l’historique des évolutions du projet.

Chaque modification significative doit être ajoutée dans l’ordre chronologique inverse : la plus récente en premier.

Ne jamais inventer une modification, une date ou un résultat de test.

Format des entrées

Chaque entrée doit préciser :

* Date.
* Phase ou version.
* Nature des modifications.
* Fichiers concernés.
* Tests exécutés.
* Résultats.
* Éventuels problèmes connus.

Historique

2026-12-08 — Phase B : mise à jour de la documentation

Nature : mise en conformité de la documentation avec l’état réel du code (branche `main` complétée des fichiers de test de la phase A) et correction de trois commentaires d’en-tête obsolètes. Aucun changement de mécanique, de graphisme, de test ni de sauvegarde.

Fichiers modifiés (10) :

* Racine : README.md, PROJECT_CONTEXT.md, ARCHITECTURE.md, ROADMAP.md, DECISIONS.md, CHANGELOG.md.
* game/README.md.
* Commentaires d’en-tête uniquement : game/src/combat/combat-top.js (rendu par défaut, repli), game/src/ui/grimoire.js (sept onglets, Atlas sans panneau, onglet Combat), game/src/data/metiers.js (trois types d’atelier, trois faucilles, `q` des outils, usage de `ble`).

Contenu des changements :

* ARCHITECTURE.md : réécrit à partir du code (arborescence, ordre de chargement des 56 scripts, carte des modules, rendus par défaut et réglage `RENDU`, combat en vue du dessus et repli isométrique, sept onglets du grimoire, trois niveaux de sauvegarde et clés de stockage, commandes de test et de construction, limites).
* ROADMAP.md : état par chantier avec statuts normalisés ; la phase B passe à « À valider ». La phase 4.1 n’est plus « non commencée ».
* PROJECT_CONTEXT.md : section « État connu » remplacée ; règle de travail par phases ajoutée.
* DECISIONS.md : statut de DEC-011 mis à jour (ancien statut conservé) ; DEC-017 et DEC-018 ajoutées. Aucune décision supprimée.
* README.md et game/README.md : commandes d’installation, de lancement et de test ; structure ; rendus par défaut ; grimoire ; plus d’affirmation que le rendu du combat « reste inchangé ».

Vérifications :

* Commentaires : pour les trois fichiers, le code situé hors de l’en-tête est identique à l’original (comparaison faite) ; la syntaxe de chacun est valide (`node --check`).
* Tests : les 25 suites de `npm test` ont réussi (lancement du 2026-12-07, après la correction des en-têtes ; aucun fichier du jeu modifié depuis), soit 1 847 vérifications, sans échec. Elles ont été lancées une par une (`node tests/run-all.js --only=<suite>.test.js`) parce que le lancement complet dépasse la limite de 5 minutes de l’environnement d’essai ; durée cumulée d’environ 5 min 20 s. Un lancement complet préalable (état avant modification) avait réussi ses 20 premières suites avant d’être interrompu par cette limite, avec les mêmes résultats.
* Commande de construction `python3 tools/bundle.py` : exécutée avec succès (56 scripts, syntaxe de `dist/bundle.js` valide).
* Non vérifié : rendu graphique réel, tactile et iPhone ; scripts `tests/*-check.py` (Playwright) ; `npm start` ; lancement de `index.html` dans un navigateur.

Problèmes connus (non traités, hors périmètre) : lignes périmées dans `game/tests/README.md`, en-têtes périmés de `game/src/world/atlas.js` et `game/src/world/expedition.js`, `ETAT_PROJET.md` du Project à rafraîchir (voir ROADMAP.md, section 4).

Validation de l’utilisateur : en attente.

2026-12-07 — Phase A : sécuriser les tests (validée par l’utilisateur)

Nature : tests uniquement ; aucun changement du code du jeu.

Fichiers concernés (game/tests/) :

* equip.test.js : dans l’essai [9], le combat précédent est fermé comme le ferait le joueur avant l’essai suivant, avec un garde-fou qui échoue si aucun nouveau combat ne démarre (`startCombat` ne fait rien tant qu’un combat existe).
* sprites.test.js : ajout de `closeFight()` et vérification qu’un nouveau combat démarre pour chaque arène.
* combat.test.js (nouveau) : 22 vérifications sur les essentiels du combat en vue du dessus (sélection d’une case au toucher, victoire, défaite, écran de résultat, retour à l’exploration).
* run-all.js : ajout de `combat-top.test.js` (existant mais jamais lancé par `npm test`) et de `combat.test.js` ; `npm test` passe de 23 à 25 suites.
* README.md (des tests) : mis à jour.

Tests exécutés et résultats : voir le rapport de la phase A, non reproduit ici. Contrôle fait en phase B : les 25 suites passent.

2026-11-27 — Mise en place de la documentation GitHub

Nature : création de la base documentaire commune.

Documents créés :

* PROJECT_CONTEXT.md
* ARCHITECTURE.md
* ROADMAP.md
* DECISIONS.md
* CHANGELOG.md

Objectif :
Centraliser la vision, l’architecture, les priorités et les décisions du projet afin de faciliter le travail entre Claude et ChatGPT.

Code du jeu modifié : non.

Tests du jeu : non concernés.

Phases précédentes

L’historique daté des phases antérieures n’est pas reconstitué ici. Leurs numérotations successives ne sont pas réconciliées dans le dépôt : phases 3, 4, 5, 7, 8 et 9, phase corrective A des sauvegardes, étapes A à E de l’expédition, étape H de l’équipement, étapes I1 à I3.2 des métiers. La « phase 4 » de la carte et la « phase 4 » du combat sont deux numérotations différentes.

Leurs traces se trouvent dans :

* `game/tests/README.md` : une rubrique par phase ou étape, avec les vérifications associées.
* `game/docs/SAUVEGARDES.md`, `game/docs/ART.md` (phase 5, sprites) et `game/docs/PROGRESSION.md` (phase 3, niveaux 1 à 5).
* `game/docs/phase3/` et `game/docs/phase3-1/` : captures de la refonte graphique.
* `game/docs/archive/` : documents historiques.

Ne pas reconstituer artificiellement les modifications passées.

Règle de mise à jour

Après chaque phase de développement validée :

1. Ajouter une nouvelle entrée.
2. Lister les fichiers modifiés.
3. Indiquer les tests réellement exécutés.
4. Documenter les problèmes restant à résoudre.
5. Mettre à jour la ROADMAP si nécessaire.

Le CHANGELOG doit rester factuel et vérifiable.