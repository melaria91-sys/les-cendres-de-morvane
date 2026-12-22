ARCHITECTURE.md

Architecture technique — Les Cendres de Morvane

1. Objectif du document

Ce document décrit l'organisation technique réelle du jeu Les Cendres de Morvane. Il sert de référence pour comprendre les systèmes existants, leurs dépendances et les précautions à prendre avant toute modification.

Dernière vérification : phase B (2026-12-07 et 2026-12-08), à partir du code de la branche `main` complété des fichiers de test de la phase A. Chaque fait ci-dessous a été relu dans le code, dans les en-têtes des fichiers ou dans les tests. Ce qui n'a pas pu être vérifié est regroupé dans la section 10. Si le code et ce document divergent, le code fait foi : il faut alors corriger ce document.

2. Technologies

* HTML5, CSS et JavaScript : scripts classiques, sans module ni outil de compilation. Dessin sur canvas 2D, son avec Web Audio.
* Cible prioritaire : iPhone et Safari mobile.
* Le jeu n'a aucune dépendance. Seule ressource distante référencée par `index.html` : la police « Cinzel » (Google Fonts).
* Tests : Node.js `^22.22.2 || ^24.15.0 || >=26.0.0` et jsdom 30, seule dépendance du projet (`devDependencies`). Contrôles dans un vrai navigateur : scripts Python avec Playwright, facultatifs.
* Outils : Python 3 (`tools/bundle.py`, `tools/make_sprites.py`, `tools/spritekit.py`).
* Développement : Claude.ai et Visual Studio Code. Le dépôt GitHub est la référence du code.

Aucune migration vers un autre moteur n'est prévue (DEC-001).

3. Organisation du code

3.1 Arborescence

* Racine du dépôt : documentation (`README.md`, `PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `DECISIONS.md`, `CHANGELOG.md`) et dossier `game/`.
* `game/index.html` : page, police Google Fonts et liste ordonnée des 56 scripts.
* `game/package.json` et `game/package-lock.json` : scripts npm (`start`, `test`) et jsdom 30. `game/.gitignore` : `node_modules/`, `dist/`, `.DS_Store`.
* `game/css/` : `style.css` (base), `rendu-ui.css` et `rendu-grimoire.css` (nouveau rendu).
* `game/src/` : `core/`, `data/`, `world/`, `combat/`, `game/`, `ui/`, `audio/` et `main.js`.
* `game/assets/` : `fonts/`, `sprites/`, `ui/`, `audio/`.
* `game/tests/` : suites `*.test.js`, outils (`run-all.js`, `harness.js`, `bot.js`…), `fixtures/` (anciennes sauvegardes), `reference/` (témoins), contrôles navigateur `*-check.py`.
* `game/tools/` : `bundle.py`, `make_sprites.py`, `spritekit.py`.
* `game/docs/` : `SAUVEGARDES.md`, `ART.md`, `PROGRESSION.md`, captures `phase3/` et `phase3-1/`, archives historiques `archive/`.

3.2 Ordre de chargement

Les 56 scripts de `index.html` se partagent la portée globale : un fichier lit les constantes et fonctions déclarées par les précédents. L'ordre compte. Un nouveau fichier doit être ajouté à `index.html` à la bonne place (`tools/bundle.py` lit la même liste).

1. `core/utils.js`, `core/rendu.js`
2. `data/` : classes, biomes, world, weather, look, loot, monsters, spells, equipment, metiers, recettes, quests, dungeon, sprites-pack, sprites
3. `core/state.js`, `core/art.js`
4. `world/map.js`, `world/weather.js`, `audio/audio.js`
5. `game/` : player, equipment, metiers, quests, dungeon
6. `ui/` : hud, layout, panels, grimoire, metiers-ui, worldmap
7. `world/` : decor, terrain, atlas, render, exploration, zone, discovery, expedition
8. `combat/` : grid, status, combat-ui, combat, enemy-ai, combat-scene, combat-render, combat-top
9. `ui/class-select.js`
10. `game/save-io.js`, `game/save-cloud.js`, `ui/save-ui.js`, `game/save.js` (les trois premiers n'appellent les fonctions de `save.js` qu'à l'exécution)
11. `ui/touch.js`, `main.js`

3.3 Conventions

* Variables globales principales : `P` (héros et progression, contenu de la sauvegarde), `C` (combat en cours, vide hors combat), `tab` (panneau du grimoire affiché ; `null` = Atlas), `QS` / `QM` / `QV` (quêtes, PNJ rencontrés, lieux visités), `DS` (progression des donjons).
* Préfixes de fonctions : `td…` (combat vu du dessus), `gr…` (grimoire), `cr…` (interface des métiers), `met…` / `rec…` / `hv…` (moteur des métiers), `sv…` (sauvegarde), `sx…` (export / import), `cld…` (copie en ligne), `ex…` (expédition).
* Le contenu du jeu est dans `src/data/` : ajouter un monstre, un objet, une recette ou un métier se fait en général dans les données. `metCheck()` (console du navigateur) contrôle la cohérence des données de métiers : une liste vide signifie que tout est cohérent.
* `src/data/sprites-pack.js` est GÉNÉRÉ par `tools/make_sprites.py` : ne pas le modifier à la main.

3.4 Carte des modules

* `core/` : `utils.js` (accès DOM, constante de taille, bruit pseudo-aléatoire), `rendu.js` (réglage des rendus), `state.js` (état global : joueur, position, temps, combat en cours, canvas), `art.js` (chargement, cache et dessin des sprites).
* `data/` : `classes.js` (Guerrier, Archer), `biomes.js`, `world.js` (temps de marche, points d'intérêt, événements), `weather.js`, `look.js` (identité visuelle de l'île), `loot.js` (ressources par biome, raretés), `monsters.js`, `spells.js` (7 sorts par classe), `equipment.js`, `metiers.js` (métiers, matières, ateliers, outils, lieux de récolte), `recettes.js`, `quests.js` (PNJ et quêtes), `dungeon.js`, `sprites.js` (données de pose), `sprites-pack.js` (généré).
* `world/` : `map.js` (génération de l'île et des points d'intérêt), `weather.js` (tempêtes déterministes), `decor.js`, `terrain.js`, `atlas.js` (carte dessinée, nouveau rendu), `render.js` (monde en cache, caméra, brume, lumière, nuit), `exploration.js` (déplacement en temps réel), `zone.js` (fenêtre de zone, feu de camp, village), `discovery.js` (découverte des lieux), `expedition.js` (expédition dans le brouillard).
* `combat/` : `grid.js` (aides, chemins, `tdOn()`), `status.js` (statuts), `combat-ui.js` (interface et saisie tactile), `combat.js` (démarrage, sorts, tour des ennemis, victoire / défaite), `enemy-ai.js` (IA de déplacement), `combat-scene.js` et `combat-render.js` (rendu isométrique historique et effets), `combat-top.js` (rendu en vue du dessus).
* `game/` : `player.js` (XP, niveaux, sac, conseils), `equipment.js`, `metiers.js` (moteur des métiers et de l'artisanat), `quests.js`, `dungeon.js`, `save.js`, `save-io.js`, `save-cloud.js`.
* `ui/` : `hud.js`, `layout.js`, `panels.js` (panneaux et barre de navigation), `grimoire.js`, `metiers-ui.js`, `worldmap.js` (carte du monde), `class-select.js`, `save-ui.js`, `touch.js` (garde-fou tactile).
* `audio/audio.js` : ambiance et bruitages. `main.js` : boucle de jeu (`requestAnimationFrame`) et démarrage.

4. Systèmes fonctionnels du jeu

Rendu graphique

* Trois zones réglables dans `core/rendu.js` : `atlas` (carte d'exploration), `combat` et `ui` (interface et grimoire). Les trois sont activées par défaut : le nouvel atlas, le grimoire et le combat en vue du dessus sont les rendus normaux.
* Priorité du réglage : 1) adresse `?rendu=…` ou `#rendu-…` (diagnostic ponctuel) ; 2) mémoire locale `morvane_rendu` ; 3) réglage par défaut. Valeurs : `nouveau`, `ancien`, ou une liste de zones (par exemple `atlas,ui`).
* Console du navigateur : `RENDU.state()`, `RENDU.set('combat', false)` (mémorisé sur l'appareil), `RENDU.reset()`.
* Le choix n'entre jamais dans la sauvegarde. L'ancien rendu reste un repli de diagnostic, pas un choix proposé en jeu. Les fonctions historiques de dessin restent nécessaires à certaines couches (eau, effets, rendu isométrique du combat).

Exploration

* `world/map.js` génère l'île (biomes par bruit de valeur) et place les points d'intérêt. `world/exploration.js` : toucher une case lance un trajet optimal (chemins plus rapides, eau contournée) qui avance en temps réel ; un mode de voyage instantané (⚡) existe (clé locale `morvane_instant`, hors sauvegarde).
* Brouillard et découverte : `world/discovery.js` (lieux posés sur une case exacte, panneau compact, récompense unique) et `world/expedition.js` (expédition dans le brouillard, rencontres, reprise après fermeture grâce au champ `xped` de la sauvegarde).
* Rendu : `world/render.js` (monde mis en cache, caméra, brume), `world/terrain.js`, `world/decor.js`, `world/atlas.js` (nouvel atlas), `ui/worldmap.js` (carte du monde). Météo : `world/weather.js`.

Combat

* Règles : `combat/combat.js` (`startCombat`, sorts, tour des ennemis, `win()` / `lose()`), `combat/status.js`, `combat/enemy-ai.js`, données `data/spells.js` et `data/monsters.js`. Plateau de 8 × 8 cases, points d'action (PA) et de mouvement (PM), 7 sorts par classe, statuts. `startCombat` ne fait rien tant qu'un combat (`C`) existe.
* Les spécialisations de héros sont additives : `data/specialisations.js` décrit les quatre voies et leurs capacités, `game/specialisations.js` vérifie les niveaux, les achats à 10 écus et les capacités apprises, et `ui/specialisations.js` fournit l'interface du mage. Les règles de combat restent dans `combat/combat.js`; les capacités apprises sont ajoutées à la liste existante sans remplacer les sorts historiques.
* Deux rendus pour les mêmes règles. Vue du dessus (par défaut) : `combat/combat-top.js` ne contient aucune règle de jeu ; il lit l'état `C`, dessine le plateau, les jetons et les décors, et n'écrit dans les unités que des repères d'affichage. Il est actif quand `C.td` est vrai, c'est-à-dire quand le réglage `combat` est activé et que `tdDraw` existe (`tdOn()` dans `combat/grid.js`).
* Raccords : `cdraw()` (`combat-render.js`) délègue à `tdDraw` quand `C.td` est vrai ; `cfit()` (`combat-ui.js`) appelle `tdFit()` ; la saisie tactile passe par `tdCell`, `tdUnitAt` et `tdHeroAt`. Les effets (impacts, projectiles, textes flottants) restent ceux de `combat-render.js`.
* Repli : avec le réglage `combat` désactivé (`?rendu=ancien`, ou `?rendu=atlas,ui`), le rendu isométrique historique (`combat-scene.js` + `combat-render.js`) travaille seul, comme avant.
* Le combat se déroule dans l'onglet « Combat » du grimoire : `grFightOpen()` (`ui/grimoire.js`) est appelé au démarrage du combat et `grFightClose()` quand le combat se termine.

Personnage, progression et inventaire

* `data/classes.js` (Guerrier, Archer), `game/player.js` (XP, niveaux, sac de 20 lignes), `game/equipment.js` et `data/equipment.js` (emplacements, objets, raretés). Caractéristiques = base + équipement.
* Spécialisations héroïques : `P.spec` contient l'identifiant unique choisi au niveau 5; `P.learned` contient les capacités achetées. Ces champs sont facultatifs, normalisés dans `normSave`, validés contre la classe et sans changement de `SAVE_VER` (reste à 3).
* Le sac (20 lignes) contient les objets, équipements, outils et consommables ; les ressources s'empilent dans la réserve `P.res`, sans limite d'emplacements. Un butin en attente existe aussi.
* Quêtes : `game/quests.js` et `data/quests.js`. Donjons : `game/dungeon.js` et `data/dungeon.js`.

Métiers et artisanat

* Deux métiers, entièrement décrits par des données (`data/metiers.js`, `data/recettes.js`) : le travailleur du cuir et le Cultivateur. Moteur : `game/metiers.js` ; interface : `ui/metiers-ui.js` (marque-page « Métiers » du Journal).
* Matières brutes et transformées, recettes déverrouillées par niveau, atelier du village (types cuir, établi, cuisine), outils (trois faucilles), lieux de récolte placés sur des cases précises, récolte automatique depuis le menu du lieu, spécialisations du Cultivateur et ressources corrompues. Détail des champs : en-tête de `data/metiers.js`.
* États sauvegardés : `P.res` (réserve de ressources) et `P.mt[id]` (expérience, spécialisation, état propre au métier).

Interface (grimoire)

* Actif avec la zone `ui`. Sept onglets, dans cet ordre : Atlas (`tab` = `null` : carte d'exploration), Carte (`map`, carte du monde), Combat (`fight`, visible seulement pendant un combat), Sorts (`sp`), Héros (`st`), Sac (`inv`), Journal. Le Journal porte trois marque-pages : Quêtes (`qu`), Métiers (`cr`), Sauvegarde (`sv`).
* `ui/grimoire.js` ne contient aucune règle de jeu : il choisit quel panneau existant de `ui/panels.js` s'affiche. Les mêmes boutons de navigation servent aux deux rendus ; les feuilles `css/rendu-*.css` ne s'appliquent que lorsque la zone `ui` est activée.

5. Sauvegarde

La sauvegarde est un système critique. Toute modification de ce système demande un audit préalable et des tests spécifiques (DEC-016). Référence détaillée : `game/docs/SAUVEGARDES.md`.

Principe : une seule porte d'entrée et de sortie de l'état du joueur : `svPack` (état → texte), `svParse` / `normSave` (texte → état) et `sGet` / `sPut` (stockage local). Les trois niveaux ci-dessous passent tous par elle.

Niveau 1 : sauvegarde locale automatique (`game/save.js`, `localStorage`)

* `morvane_save_v2` : partie en cours. `morvane_save_v2_copie` : copie de sécurité (état du début de session, renouvelée toutes les 10 minutes). `morvane_save_v2_secours` et `morvane_save_v2_secours2` : les deux dernières parties mises de côté par une « nouvelle partie ». `morvane_save_v2_illisible` : copie brute d'une sauvegarde illisible. `morvane_save_v2_tmp` : temporaire (échange de copies).
* Schéma : `SAVE_VER` = 3. Champs facultatifs : `ver`, `rev` (numéro d'écriture), `ts` (date), `sid` (identifiant de la partie), `trav` (voyage en cours), `xped` (expédition en cours). Un champ absent d'une ancienne sauvegarde prend sa valeur par défaut dans `normSave` : tout nouveau champ de `P` ou de l'état doit y avoir une valeur par défaut.
* Écriture : à chaque mise à jour du HUD, à chaque fenêtre affichée, au départ et à l'arrêt d'un voyage, à la victoire (`saveGame(1)`), et quand la page passe en arrière-plan ou se ferme (`visibilitychange`, `pagehide`). Jamais pendant un combat, sauf `saveGame(1)`.
* Règles : ne jamais écrire ce qui ne pourrait pas être relu (validation avant écriture), ni par-dessus une sauvegarde plus récente ou écrite par une version plus récente du jeu ; relire et comparer chaque écriture ; ne jamais prendre une erreur de lecture pour une première ouverture ; ne rien effacer automatiquement (une sauvegarde remplacée est d'abord copiée à part).

Niveau 2 : export et import en texte (`game/save-io.js`, `ui/save-ui.js`)

* Fenêtre « 💾 Sauvegarde » (marque-page Sauvegarde du Journal). Format : `MORVANE-SAVE-1:<octets>:<crc32>:<base64>`. Le crc détecte un texte coupé ou abîmé ; ce n'est pas une protection contre la triche. Un JSON brut est aussi accepté à l'import.
* `sxCheck` vérifie un texte sans rien modifier ; `sxApply` remplace la partie en cours seulement après l'avoir mise à l'abri. Clé locale `morvane_export` : date du dernier export.

Niveau 3 : copie en ligne facultative (`game/save-cloud.js`)

* S'appuie sur la capacité `db` des artefacts Claude publiés. Désactivée par défaut (clé locale `morvane_cloud`) ; le joueur l'active après un test d'écriture et de relecture. Elle s'ajoute à la sauvegarde locale et ne la remplace jamais.
* Jamais de chargement automatique ; un envoi au plus toutes les 30 secondes et seulement si le contenu a changé ; une copie plus avancée de la même partie suspend l'envoi jusqu'au choix du joueur.
* Aucune garantie sur iPhone : seul le bouton « Activer (test inclus) » le vérifie sur l'appareil.

Précautions pour toute modification de sauvegarde :

* La conservation des anciennes données (fixtures de `tests/fixtures/`).
* La compatibilité des versions de sauvegarde.
* La prévention des pertes de progression.
* Les erreurs de stockage.
* Les interruptions et fermetures de l'application.

6. Tests, construction et commandes

Commandes (depuis `game/`) : `npm ci` (installation, une fois), `npm test` (25 suites, plusieurs minutes), `node tests/run-all.js --only=<nom>` (une suite), `node tests/run-all.js --sim` (ajoute les simulations d'équilibrage), `python3 tools/bundle.py` (crée `dist/morvane.html` et `dist/bundle.js`, dossier ignoré par git), `npm start` (`npx serve .`).

* `npm test` exécute `tests/run-all.js` : 25 suites qui chargent les vrais scripts de `index.html` dans jsdom, sans rendu graphique, avec horloge virtuelle et hasard déterministe. Elles couvrent notamment les caractéristiques et l'équipement, la carte, la découverte et l'expédition, les sauvegardes et l'export / import, les métiers, l'IA des ennemis, les conversions plateau ↔ écran du combat vu du dessus, les essentiels du combat, l'interrupteur de rendu et 46 combats rejoués à l'identique. Description complète : `game/tests/README.md`.
* Les scripts `tests/*-check.py` (Chromium émulé, Playwright) et les simulations d'équilibrage ne font pas partie de `npm test`.
* Un fichier de test ne doit pas dépendre d'un combat laissé ouvert par un autre : `startCombat` est sans effet tant que `C` existe, d'où la fermeture explicite du combat entre deux essais dans les tests concernés.

7. Compatibilité mobile

La compatibilité iPhone Safari est prioritaire. `ui/touch.js` est un garde-fou tactile ; les contrôles de zones tactiles, de débordements et d'orientation sont des scripts Playwright (`tests/mobile-check.py` et autres) en Chromium émulé.

Les tests doivent notamment couvrir :

* Orientation portrait et paysage.
* Résolutions mobiles.
* Interaction tactile.
* Défilement et menus.
* Affichage sans débordement.
* Reprise après interruption.
* Sauvegarde et chargement.

Les tests Chromium seuls ne suffisent pas à garantir la compatibilité réelle avec un iPhone.

8. Règles de modification

Avant de modifier un système :

1. Identifier les fichiers concernés.
2. Identifier les modules qui dépendent de ces fichiers.
3. Comprendre les données échangées entre les systèmes.
4. Identifier les risques de régression.
5. Proposer un plan d'intervention limité.

Après modification :

1. Exécuter les tests pertinents.
2. Exécuter les tests de non-régression.
3. Vérifier les erreurs JavaScript.
4. Vérifier la compatibilité mobile autant que possible.
5. Documenter les changements.

9. Cartographie technique

| Élément | État (phase B, 2026-12-07/08) |
|---|---|
| Arborescence complète | Établie (section 3.1) |
| Point d'entrée du jeu | `game/index.html` (liste des scripts) puis `game/src/main.js` (boucle de jeu et démarrage) |
| Systèmes JavaScript | Cartographiés (sections 3.4 et 4) |
| Dépendances entre systèmes | Ordre de chargement et variables globales documentés (3.2, 3.3) ; graphe d'appels détaillé non établi |
| Gestion des données | Données de jeu dans `game/src/data/` ; état du joueur `P`, sauvegardé par `game/src/game/save.js` |
| Sauvegarde | Documentée (section 5) et testée automatiquement (`save.test.js`, `save-io.test.js`) ; essais sur iPhone réel non vérifiés ici |
| Tests automatisés | 25 suites inventoriées dans `game/tests/run-all.js` (section 6) |
| Construction et publication | `python3 tools/bundle.py` vérifié ; publication en artefact non vérifiée ici |

10. Limites et points non vérifiés

* Rendu graphique, tactile et performances sur iPhone réel : non couverts par `npm test` et non vérifiés lors de la phase B. Les contrôles `tests/*-check.py` (Chromium émulé) n'ont pas été relancés.
* `npm start` et l'ouverture directe de `index.html` dans un navigateur n'ont pas été relancés lors de la phase B.
* Les en-têtes des fichiers autres que `combat-top.js`, `grimoire.js` et `data/metiers.js` n'ont pas tous été relus : celui de `world/atlas.js` mentionne encore « ZONE PILOTE » et celui de `world/expedition.js` renvoie à `docs/HANDOFF.md`, désormais dans `docs/archive/`.
* Les documents de `game/docs/archive/` sont des archives historiques.

11. Règle fondamentale

L'architecture existante est la référence.

Ne jamais remplacer un système fonctionnel par une nouvelle implémentation sans justification, audit et validation explicite.

En cas d'incertitude, inspecter le code avant d'agir.