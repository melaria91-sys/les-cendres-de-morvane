# Les Cendres de Morvane : dossier `game/`

RPG dark fantasy mobile (HTML5 canvas) : exploration d'une carte à brouillard de découverte, combat tactique au tour par tour sur un plateau de 8 × 8 cases vu du dessus, butin, quêtes, métiers et artisanat. Deux classes jouables : Guerrier et Archer. Vue d'ensemble du projet : `../README.md`.

## Installer, lancer, tester

Toutes les commandes se lancent depuis ce dossier (`game/`).

| Je veux… | Commande |
|---|---|
| Installer l'outil de test (une fois) | `npm ci` (Node `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0`, installe jsdom 30 d'après `package-lock.json`) |
| Jouer | ouvrir `index.html` dans un navigateur, ou `npm start` (lance `npx serve .`) |
| Lancer toutes les suites de tests | `npm test` (= `node tests/run-all.js`, 25 suites, plusieurs minutes) |
| Lancer une seule suite | `node tests/run-all.js --only=atlas` (ou un autre nom de fichier de test) |
| Ajouter les simulations d'équilibrage | `node tests/run-all.js --sim` (plus long) |
| Construire le jeu en un seul fichier | `python3 tools/bundle.py` : crée `dist/morvane.html` et `dist/bundle.js` (dossier `dist/` ignoré par git) |
| Régénérer les sprites | `python3 tools/make_sprites.py` : réécrit `assets/sprites/*.png` et `src/data/sprites-pack.js` (options dans l'en-tête de l'outil) |

Si aucun fichier de test ne correspond au filtre `--only=`, le lanceur échoue au lieu d'annoncer un succès. `node_modules` n'est pas livré : sans `npm ci`, `npm test` s'arrête avec la cause exacte. Les contrôles dans un navigateur réel (scripts Python `tests/*-check.py`) ne font pas partie de `npm test` : voir `tests/README.md`.

## Structure

- `index.html` : page, police Google Fonts et ordre de chargement des 56 scripts (scripts classiques, sans module : l'ordre compte).
- `css/` : `style.css` (base) et les feuilles du nouveau rendu, `rendu-ui.css` et `rendu-grimoire.css`.
- `src/core/` : utilitaires, configuration du rendu (`rendu.js`), état global (`state.js`), sprites (`art.js`).
- `src/data/` : contenu du jeu (classes, biomes, monde, météo, identité visuelle, butin, monstres, sorts, équipement, métiers, recettes, quêtes, donjons, sprites).
- `src/world/` : génération de la carte, météo, décors, terrain, atlas, rendu de la carte, exploration, zones, découverte des lieux, expéditions.
- `src/combat/` : grille et chemins, statuts, interface, règles, IA des ennemis, rendu en vue du dessus (`combat-top.js`) et rendu isométrique historique (`combat-scene.js`, `combat-render.js`).
- `src/game/` : règles du joueur, équipement, métiers et artisanat, quêtes, donjons, sauvegardes (locale, export / import, copie en ligne).
- `src/ui/` : HUD, panneaux, grimoire, métiers, carte du monde, choix de classe, fenêtre de sauvegarde, garde-fou tactile.
- `src/audio/` : ambiance sonore et bruitages (Web Audio). `src/main.js` : boucle de jeu et démarrage.
- `assets/` : sprites, polices, images d'interface et audio. `tests/` : tests automatisés et références. `tools/` : construction et génération.
- `docs/` : documents détaillés (voir « Documentation »).

## Rendu graphique

Le grimoire (interface en onglets), l'atlas (carte d'exploration) et le combat en vue du dessus sont les rendus normaux : les trois zones de `src/core/rendu.js` (`atlas`, `combat`, `ui`) sont activées par défaut. Le mode historique reste accessible uniquement pour le diagnostic, avec `?rendu=ancien` dans l'adresse (ou une seule zone, par exemple `?rendu=atlas,ui` pour retrouver l'ancien combat), et dans les tests de non-régression. Dans la console du navigateur, `RENDU.state()` affiche le réglage actif, `RENDU.set('combat', false)` le change et le mémorise sur l'appareil, `RENDU.reset()` revient au réglage par défaut. Le choix n'entre jamais dans la sauvegarde.

Ne pas supprimer les fonctions de dessin historiques avant d'avoir vérifié qu'elles ne sont plus utilisées : l'eau, certains effets et le rendu isométrique du combat (repli) en dépendent encore.

## Grimoire

Sept onglets, dans cet ordre : **Atlas** (carte d'exploration) · **Carte** (carte du monde, toucher une case pour y voyager) · **Combat** (le combat en cours, onglet visible seulement pendant un combat) · **Sorts** (livre de sorts) · **Héros** (caractéristiques et équipement) · **Sac** (inventaire de 20 lignes, réserve de ressources, butin en attente) · **Journal**, qui contient trois marque-pages : **Quêtes**, **Métiers** et **Sauvegarde**. Le code est dans `src/ui/grimoire.js` et `src/ui/panels.js`.

## Sauvegardes

Sauvegarde automatique dans `localStorage` (clé `morvane_save_v2`, schéma `SAVE_VER` = 3) avec copies de sécurité, export / import en texte (fenêtre « 💾 Sauvegarde » du Journal) et copie en ligne facultative, désactivée par défaut. Référence détaillée : `docs/SAUVEGARDES.md`. Toute modification de ce système demande un audit et des tests spécifiques.

## Documentation

- Documents de référence du projet : à la racine du dépôt (`../PROJECT_CONTEXT.md`, `../ARCHITECTURE.md`, `../ROADMAP.md`, `../DECISIONS.md`, `../CHANGELOG.md`).
- Documents détaillés par sujet, toujours utilisés : `docs/SAUVEGARDES.md` (sauvegardes), `docs/ART.md` (sprites et direction artistique, phase 5), `docs/PROGRESSION.md` (progression et équilibrage, niveaux 1 à 5), `tests/README.md` (tests).
- `docs/phase3/` et `docs/phase3-1/` : captures d'écran des phases 3 et 3.1 de la refonte graphique.
- `docs/archive/` : documents historiques (`ARCHITECTURE.md`, `HANDOFF.md`). Ils servent d'archives et ne doivent pas être considérés comme les consignes actuelles sans vérification.