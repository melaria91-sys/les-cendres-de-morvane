# Les Cendres de Morvane

RPG dark fantasy mobile (HTML5 canvas) : exploration d'une carte à brouillard de guerre, combat tactique, loot, quêtes, métiers et artisanat.

## Lancer
Ouvre `index.html` dans un navigateur, ou lance `npm start` depuis ce dossier.

## Structure
- `index.html` : page et ordre de chargement des scripts
- `css/` : styles de base et feuilles du nouveau rendu (interface grimoire et atlas)
- `src/data/` : contenu du jeu (classes, monstres, sorts, loot, quêtes, biomes, métiers et recettes)
- `src/core/` : utilitaires, état global et configuration du rendu
- `src/world/` : carte, terrain, atlas et exploration
- `src/combat/` : grille, logique, interface et rendu du combat
- `src/game/` : règles joueur, quêtes, sauvegarde et artisanat
- `src/ui/` : HUD, panneaux, grimoire et interface
- `assets/` : sprites, polices et ressources graphiques
- `tests/` : tests automatisés et références
- `tools/` : outils de construction et de génération

## Documentation
Les documents de référence actuels du projet sont à la racine du dépôt : `PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `DECISIONS.md` et `CHANGELOG.md`.

Les documents détaillés des anciennes phases sont conservés dans `docs/archive/`. Ils servent d'archives historiques et ne doivent pas être considérés comme les consignes actuelles sans vérification.

## Rendu graphique
Le nouveau grimoire et le nouvel atlas sont les rendus visuels retenus pour la suite du projet. Sur cette branche, l'atlas et le grimoire sont activés par défaut. Le rendu de combat reste inchangé. Le mode historique demeure accessible uniquement par un paramètre de diagnostic (`?rendu=ancien`) et dans les tests de non-régression. Ne pas supprimer les fonctions de dessin historiques avant d'avoir vérifié qu'elles ne sont plus utilisées par les zones non couvertes par l'atlas (notamment l'eau et certains effets de carte).

## Tests
`npm ci` puis `npm test` depuis ce dossier. Le lanceur permet de cibler une suite avec `node tests/run-all.js --only=atlas` (ou un autre nom de fichier de test). Si aucun fichier ne correspond au filtre, le lanceur doit échouer au lieu d'annoncer un succès.
