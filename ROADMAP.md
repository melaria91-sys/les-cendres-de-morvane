ROADMAP.md

Feuille de route — Les Cendres de Morvane

1. Objectif

Ce document centralise les phases de développement, leur état d’avancement et les prochaines priorités.

Il doit être mis à jour après chaque phase validée.

Une phase ne peut être considérée comme terminée que si son résultat a été vérifié et validé.

2. Principes de suivi

Statuts possibles :

* À définir
* À faire
* En cours
* En attente
* À tester
* À valider
* Terminé
* Abandonné

Ne jamais passer une phase à « Terminé » sur la seule base d’une intention ou d’un plan. « Terminé » suppose la validation de l’utilisateur : un élément implanté et réussi aux tests automatiques, mais pas encore validé, est « À valider ».

3. État connu (vérifié lors de la phase B, 2026-12-07/08)

« Implanté » signifie : code présent et tests automatiques réussis (les 25 suites de `npm test`). « À valider » ne signifie pas qu’un élément est défaillant : la validation de l’utilisateur n’est simplement pas consignée dans le dépôt.

| Chantier | Statut | Détail |
|---|---|---|
| Phase A — Sécuriser les tests | Terminé | Fichiers de test livrés le 2026-12-07 ; validée par l’utilisateur (confirmée au lancement de la phase B). Deux tests corrigés (équipement, sprites), une suite ajoutée (essentiels du combat) et deux suites branchées dans `npm test`, qui passe de 23 à 25 suites. |
| Phase B — Mise à jour de la documentation | À valider | Documents racine, `game/README.md` et trois en-têtes de fichiers mis à jour du 2026-12-07 au 2026-12-08. |
| Atlas (phases 3.2 et 3.3) | Terminé | Phase 3.2 validée par l’utilisateur, y compris sur iPhone 11 (Safari). Phase 3.3 (carte dessinée sur toute la carte, rendu par défaut) validée par l’utilisateur ; essai sur iPhone non consigné. |
| Grimoire | À valider | Implanté : sept onglets, rendu par défaut. |
| Combat en vue du dessus (phase 4) | À valider | Phase 4.0 (audit et conception) réalisée. Rendu implanté et par défaut, règles inchangées. À confirmer : essai sur iPhone réel. |
| Sauvegardes | À valider | Implantées : locale avec copies de sécurité, export / import en texte, copie en ligne facultative. Essais sur iPhone réel : à confirmer. |
| Exploration et découverte | À valider | Implantées : déplacement en temps réel, brouillard, découverte de lieux, expéditions, tutoriel. |
| Métiers et artisanat | À valider | Implantés : travailleur du cuir et Cultivateur. |
| Combat : règles, classes, donjon | À valider | Implantés : Guerrier et Archer, 7 sorts par classe, IA des ennemis, donjon. |

Historique

Phases précédentes

* Plusieurs phases de développement initial ont été réalisées.
* Une refonte graphique a été menée : grimoire (phases 2 et 3.2) et atlas (phases 3.2 et 3.3). La phase 3.3 était la dernière version de référence avant la phase 4.
* Des travaux sur les métiers et l’artisanat ont été réalisés (phase 9, puis étapes I1 à I3.2).

Les détails et validations exacts sont à confirmer à partir des rapports et archives du projet.

Phase 4.0 — Audit et conception du combat

Statut : réalisée.

Objectifs :

* Auditer le système de combat existant.
* Concevoir une nouvelle présentation visuelle du combat.
* Préserver les règles existantes.
* Prévoir une activation progressive du nouveau rendu.
* Conserver l’ancien rendu comme solution de secours.

État à l’issue de l’audit : combat existant sur une grille 8 × 8, nouvelle présentation envisagée en vue du dessus, maquettes de conception produites, aucun changement du jeu lui-même.

Suite : le rendu en vue du dessus a ensuite été implanté (`game/src/combat/combat-top.js`), activé par défaut et couvert par les tests automatiques. L’ancien rendu est conservé comme repli de diagnostic.

4. Priorités de développement

Priorité 1 — Stabilisation et sauvegarde

Objectifs :

* Fiabiliser la sauvegarde de progression.
* Vérifier la restauration après fermeture complète.
* Préserver les données des anciennes versions.
* Éviter toute perte de progression.

Statut : À valider. Système implanté et testé automatiquement ; essais sur iPhone réel à confirmer (essais manuels décrits dans `game/docs/SAUVEGARDES.md`).

Priorité 2 — Exploration

Objectifs :

* Rendre les déplacements fluides et intuitifs.
* Conserver la découverte progressive de la carte.
* Améliorer les interactions avec les lieux.
* Réduire les temps d’attente inutiles.
* Maintenir une bonne ergonomie mobile.

Statut : À valider. Implantée et testée automatiquement ; ergonomie sur iPhone à confirmer.

Priorité 3 — Métiers et artisanat

Objectifs :

* Développer des métiers utiles à la progression.
* Créer une boucle de récolte et de fabrication.
* Relier les ressources aux zones et aux ennemis.
* Développer des recettes évolutives.
* Donner une véritable importance à l’équipement fabriqué.

Statut : À valider pour le travailleur du cuir et le Cultivateur. Autres métiers : À faire (aucun autre métier n’existe dans `game/src/data/metiers.js`).

Priorité 4 — Refonte du combat

Phase 4.1 — Prototype du nouveau rendu

Objectifs et état dans le code :

* Créer le nouveau rendu sans supprimer l’ancien : fait.
* Conserver les règles de combat : fait (plateau de 8 × 8 cases, PA, PM, sorts inchangés).
* Utiliser un feature flag : fait, zone `combat` de `core/rendu.js`, activée par défaut.
* Vérifier les interactions tactiles : couvert par `combat.test.js` ; essai sur iPhone réel à confirmer.
* Tester sur différentes tailles d’écran : conversions plateau ↔ écran testées sur 6 tailles ; essai sur iPhone réel à confirmer.

Statut : À valider.

Phases suivantes (C et au-delà)

Statut : À définir. La feuille de route par phases issue de l’audit complet n’est pas reproduite ici : elle sera reportée dans ce document après la validation de la phase B, sur décision de l’utilisateur.

Points de documentation restants (repérés en phase B, hors périmètre, non traités) :

* `game/tests/README.md` contient des lignes périmées : description de `rendu.test.js` (« combat inchangé », « cinq chapitres », 18 vérifications), nombre de vérifications de `craft.test.js` (172 annoncées, 171 mesurées), renvoi à `docs/HANDOFF.md` désormais dans `docs/archive/`.
* Les en-têtes de `game/src/world/atlas.js` (« ZONE PILOTE ») et `game/src/world/expedition.js` (renvoi à `docs/HANDOFF.md`) sont périmés.
* `ETAT_PROJET.md` et `MORVANE_REFERENCE.md`, hors dépôt (Project Claude.ai), n’ont pas été revus : `ETAT_PROJET.md` décrit encore l’Atlas comme incomplet et le combat comme non implanté.

5. Vision à moyen et long terme

Fonctionnalités encore prévues (aucune n’est présentée comme terminée) :

* Enrichissement de l’exploration.
* Nouvelles zones et régions.
* Progression approfondie du personnage.
* Nouveaux ennemis et combats.
* Développement des métiers : autres métiers (le Mineur est cité dans `MORVANE_REFERENCE.md` ; seuls le travailleur du cuir et le Cultivateur existent) et ateliers supplémentaires (aujourd’hui, l’atelier du village fournit les trois types d’atelier).
* Enrichissement des équipements et recettes.
* Quêtes et narration (le contenu actuel couvre le chapitre 1).
* Équilibrage général.
* Préparation technique du multijoueur : à long terme, rien n’est développé. La sauvegarde passe par une porte d’entrée unique pour le permettre plus tard.

Le multijoueur ne doit pas détourner les efforts des fondations du jeu solo.

6. Règles de validation

À la fin de chaque phase, fournir :

1. Un résumé des objectifs réalisés.
2. La liste des fichiers modifiés.
3. Les tests exécutés.
4. Les résultats précis des tests.
5. Les éventuelles régressions.
6. Les limites et points restant à vérifier.
7. Une archive ZIP complète si nécessaire.

La validation finale appartient à l’utilisateur.

7. Journal des mises à jour

* 2026-12-08 — Phase B (documentation) : documents racine, `game/README.md` et trois en-têtes de fichiers mis à jour. Tests : 25 suites sur 25 réussies (lancées le 2026-12-07). Statut : À valider (attente de la validation de l’utilisateur).
* 2026-12-07 — Phase A (sécuriser les tests), fichiers livrés ce jour : deux tests corrigés, une suite ajoutée, `npm test` passé de 23 à 25 suites. Statut : Terminé. Validation de l’utilisateur : oui (confirmée au lancement de la phase B).
* Phases 3.2 et 3.3 (Atlas) : Terminé. Validation de l’utilisateur : oui (3.2 : essai sur iPhone 11 ; 3.3 : essai sur iPhone non consigné ; dates non consignées dans le dépôt).
* Phase 4.0 (audit et conception du combat) : conception réalisée (date non consignée dans le dépôt).

Chaque phase terminée doit être ajoutée ici avec :

* Date.
* Numéro de phase.
* Résumé des modifications.
* Résultat des tests.
* Validation de l’utilisateur.

Aucune information ne doit être inventée pour compléter l’historique.

8. Règle fondamentale

La feuille de route doit toujours refléter l’état réel du jeu.

Les priorités peuvent évoluer, mais toute modification doit être expliquée et validée par l’utilisateur.