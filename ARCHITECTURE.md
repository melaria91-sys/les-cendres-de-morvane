ARCHITECTURE.md

Architecture technique — Les Cendres de Morvane

1. Objectif du document

Ce document décrit l’organisation technique du jeu Les Cendres de Morvane.

Il sert de référence pour comprendre les systèmes existants, leurs dépendances et les précautions à prendre avant toute modification.

IMPORTANT : les informations non encore vérifiées dans le code sont explicitement signalées comme inconnues. Ce document ne doit jamais être considéré comme une preuve de l’existence d’un système.

2. Technologies

Technologies connues :

* HTML5
* CSS
* JavaScript
* Environnement de développement Claude.ai Projects et Artifacts.
* Cible prioritaire : iPhone et Safari mobile.

Aucune migration vers un autre moteur n’est prévue.

3. Organisation du code

L’organisation exacte des dossiers et fichiers doit être établie à partir de la dernière version réelle du projet.

Claude doit maintenir un inventaire comprenant :

* Les fichiers HTML et leur rôle.
* Les feuilles de style CSS.
* Les modules JavaScript.
* Les fichiers de données.
* Les ressources graphiques et audio.
* Les tests automatisés.
* Les scripts de construction et de publication.

Ne jamais inventer un fichier ou un module absent du dépôt.

4. Systèmes fonctionnels du jeu

Les systèmes suivants font partie du périmètre connu du projet. Leur organisation interne et leurs dépendances doivent être vérifiées dans le code.

Exploration

* Carte du monde.
* Déplacement du personnage.
* Découverte progressive des zones.
* Brouillard de découverte.
* Interactions avec les lieux.

Combat

* Combat tactique au tour par tour.
* Grille de combat existante de 8 × 8 selon le dernier audit connu.
* Points d’action (PA).
* Points de mouvement (PM).
* Sorts, ennemis et tours de combat.

Personnage et progression

* Personnage jouable.
* Caractéristiques et statistiques.
* Expérience et progression.
* Équipement.

Inventaire

* Gestion des objets.
* Ressources.
* Butin.
* Équipement.

Métiers et artisanat

* Métiers.
* Récolte.
* Ressources brutes et transformées.
* Recettes.
* Fabrication et amélioration d’équipement.

Interface

* Interface mobile.
* Navigation entre les écrans.
* Grimoire et chapitres.
* Sac et fiche du personnage.
* Menus contextuels.

La liste doit être complétée et corrigée après audit du code.

5. Sauvegarde

La sauvegarde est un système critique.

Les anciennes analyses ont identifié l’utilisation de localStorage et plusieurs mécanismes de sauvegarde.

L’architecture réellement utilisée doit être vérifiée dans la version actuelle du code.

Toute modification de sauvegarde doit prendre en compte :

* La conservation des anciennes données.
* La compatibilité des versions de sauvegarde.
* La prévention des pertes de progression.
* Les erreurs de stockage.
* Les interruptions et fermetures de l’application.

Aucune modification de ce système sans audit préalable.

6. Compatibilité mobile

La compatibilité iPhone Safari est prioritaire.

Les tests doivent notamment couvrir :

* Orientation portrait et paysage.
* Résolutions mobiles.
* Interaction tactile.
* Défilement et menus.
* Affichage sans débordement.
* Reprise après interruption.
* Sauvegarde et chargement.

Les tests Chromium seuls ne suffisent pas à garantir la compatibilité réelle avec un iPhone.

7. Règles de modification

Avant de modifier un système :

1. Identifier les fichiers concernés.
2. Identifier les modules qui dépendent de ces fichiers.
3. Comprendre les données échangées entre les systèmes.
4. Identifier les risques de régression.
5. Proposer un plan d’intervention limité.

Après modification :

1. Exécuter les tests pertinents.
2. Exécuter les tests de non-régression.
3. Vérifier les erreurs JavaScript.
4. Vérifier la compatibilité mobile autant que possible.
5. Documenter les changements.

8. Cartographie technique à compléter

Cette section doit être renseignée après analyse de la dernière version réelle du code.

Élément	État
Arborescence complète	À auditer
Point d’entrée du jeu	À identifier
Systèmes JavaScript	À identifier
Dépendances entre systèmes	À identifier
Gestion des données	À auditer
Sauvegarde	À auditer
Tests automatisés	À inventorier
Construction et publication	À inventorier

9. Règle fondamentale

L’architecture existante est la référence.

Ne jamais remplacer un système fonctionnel par une nouvelle implémentation sans justification, audit et validation explicite.

En cas d’incertitude, inspecter le code avant d’agir.