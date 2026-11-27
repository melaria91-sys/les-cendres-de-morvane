# Les Cendres de Morvane

RPG dark fantasy mobile (HTML5 canvas) : exploration d'une carte à brouillard de guerre, combat tactique sur grille isométrique (PA / PM / portée), loot à raretés, quêtes.

## Lancer
Ouvre `index.html` dans un navigateur, ou `npm start` (serveur local). Aucune dépendance.

## Structure
- `index.html` : page et ordre de chargement des scripts
- `css/` : styles
- `src/data/` : contenu du jeu (classes, monstres, sorts, loot, quêtes, biomes, métiers et recettes)
- `src/core/` : utilitaires et état global
- `src/world/` : carte, terrain, rendu et exploration
- `src/combat/` : grille, logique, interface et rendu du combat
- `src/game/` : règles joueur, quêtes et artisanat (métiers)
- `src/ui/` : HUD, panneaux, écran de classe, layout
- `src/audio/` : sons
- `assets/sprites/` : sprites PNG (héros, ennemis du chapitre 1, décors) générés par `tools/make_sprites.py` et embarqués par `src/data/sprites-pack.js` ; audio et polices : vides pour l'instant (voir `docs/ART.md`)
- `docs/` : architecture, feuille de route et HANDOFF.md (résumé pour reprendre le projet)
- `tools/` : bundle.py (génère le jeu en un seul fichier)

Voir `docs/ARCHITECTURE.md`.

## Tests

`npm ci` puis `npm test` (jsdom est une dépendance de développement, jamais chargée par le jeu ; Node ^22.22.2 || ^24.15.0 || >=26.0.0) — voir `tests/README.md`. Sauvegardes dans un vrai navigateur : `python3 tests/save-check.py`. Sauvegardes, export / import et copie en ligne : `docs/SAUVEGARDES.md` (à lire avant de publier une mise à jour : **toujours le même artefact**). Progression et équilibrage : `docs/PROGRESSION.md`.
