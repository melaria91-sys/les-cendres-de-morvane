# Les Cendres de Morvane

RPG dark fantasy pour mobile, en HTML5 / CSS / JavaScript (canvas), conçu en priorité pour iPhone (Safari). Le héros explore une île dont la carte se révèle peu à peu dans le brouillard, affronte des monstres dans des combats tactiques au tour par tour (plateau de 8 × 8 cases vu du dessus), récupère du butin, accomplit des quêtes et fabrique son équipement grâce à des métiers. Jeu solo, entièrement local au navigateur (une copie en ligne facultative des sauvegardes existe, désactivée par défaut), sans moteur de jeu externe.

Tout le jeu se trouve dans le dossier `game/`.

## Démarrage rapide

Commandes à lancer depuis le dossier `game/` :

| Je veux… | Commande |
|---|---|
| Installer l'outil de test (une seule fois) | `npm ci` |
| Jouer | ouvrir `index.html` dans un navigateur, ou `npm start` |
| Lancer tous les tests | `npm test` (plusieurs minutes) |
| Lancer un seul test | `node tests/run-all.js --only=save` |
| Construire le jeu en un seul fichier | `python3 tools/bundle.py` (crée `dist/morvane.html`) |

Prérequis : Node.js `^22.22.2 || ^24.15.0 || >=26.0.0` pour les tests (jsdom 30, seule dépendance, réservée aux tests) et Python 3 pour l'outil de construction. Le jeu lui-même ne demande rien à installer ; `index.html` charge seulement la police « Cinzel » depuis Google Fonts. Détails : `game/README.md`.

## Où trouver quoi

| Document | Contenu |
|---|---|
| `PROJECT_CONTEXT.md` | vision du projet, rôles, direction artistique, principes de travail, état actuel |
| `ARCHITECTURE.md` | organisation du code, ordre de chargement, rendus, combat, grimoire, sauvegardes, tests, construction |
| `ROADMAP.md` | état d'avancement par chantier et prochaines étapes |
| `DECISIONS.md` | décisions validées par le directeur du projet |
| `CHANGELOG.md` | historique des modifications, du plus récent au plus ancien |
| `game/README.md` | mode d'emploi du dossier `game/` (structure, commandes, rendu, tests) |
| `game/tests/README.md` | description détaillée des tests automatiques et des contrôles navigateur |
| `game/docs/SAUVEGARDES.md` | référence détaillée des sauvegardes (local, export, copie en ligne) |
| `game/docs/ART.md`, `game/docs/PROGRESSION.md` | références détaillées : sprites et direction artistique ; progression et équilibrage |
| `game/docs/archive/` | documents historiques, à ne pas utiliser comme consignes actuelles |

## État actuel (vérifié lors de la phase B, 2026-12-07/08)

- Le nouveau grimoire, le nouvel atlas et le combat en vue du dessus sont les rendus par défaut. L'ancien rendu ne subsiste que comme repli de diagnostic (`?rendu=ancien`).
- Les 25 suites de `npm test` passent. Les contrôles dans un navigateur réel (Playwright) et les essais sur iPhone ne font pas partie de `npm test` : voir la section « Limites » de `ARCHITECTURE.md`.
- Le détail de ce qui est terminé et de ce qui reste prévu est dans `ROADMAP.md`.

Le dépôt GitHub est la référence du code. Toute évolution se fait par petites étapes, sans réécriture globale, et les décisions importantes sont consignées dans `DECISIONS.md`.