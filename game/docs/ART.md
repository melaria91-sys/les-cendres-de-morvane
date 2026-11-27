# Direction artistique et sprites (phase 5)

Ce document est la référence graphique : audit de départ, style retenu, ressources, méthode pour en ajouter. Le code qui pose les images est volontairement mince (`src/core/art.js`) : ce n'est pas un second moteur, ce sont des aides appelées par le rendu existant, avec **repli sur le dessin d'origine** si une image manque.

## 1. Audit (état avant la phase 5)
- Rendu 100 % Canvas 2D : carte d'exploration (`world/render.js`, cache `bake`, arbres animés à chaque image) et combat isométrique (`combat/combat-render.js`, tri en profondeur unités + décors).
- **Aucune image dans le jeu** : `assets/sprites/` était vide. Le héros et les monstres étaient des **emojis** (le Guerrier : 🛡️, l'Archer : 🏹), dessinés dans un petit cache avec contour noir ; seuls l'Épouvantail et le Feu follet avaient un dessin procédural.
- Échelles : carte 11×11 cases (≈ 33 px la case sur téléphone), combat 8×8 isométrique (case ≈ 46 px de large, `sz` = 0,95 × case × taille de l'unité `s`). Résolution écran plafonnée à ×2 en combat.
- Zones de toucher et collisions : indépendantes du dessin (cases de la grille ; `unitAt` / `heroAt` = disques autour de la case).
- Animations existantes réutilisées telles quelles : respiration (`bob`), saut de marche, fente d'attaque, recul, flash blanc, apparition, mort.

## 2. Direction artistique : « aplats facettés, contour d'encre »
- **Style** : illustration 2D à aplats, même logique que les rochers et les arbres déjà dessinés (facette claire à gauche, sombre à droite) : chaque pièce a un liseré de lumière froide en haut à gauche, une bande d'ombre violacée en bas à droite, un fin trait de séparation ; l'ensemble reçoit un **contour d'encre épais** (≈ 2,4 % de la largeur) et un léger dégradé de valeur (plus clair en haut). Pas de pixel art, pas de réalisme, pas d'icône moderne : tout est dessiné dans la même grammaire.
- **Ambiance** : survivants usés, cuir, drap passé, un peu d'acier terni ; créatures de cendre (paille, braise, suie). Mélancolique et inquiétante, pas gore.
- **Lisibilité sur téléphone** : silhouette d'abord (chaque ennemi a une forme propre : oiseau aux ailes déchirées, rat bas et voûté, capuche pointue au couteau, fleur à visage, liane à gueule, croix de paille), un **regard ou un point chaud** par créature (yeux pâles, braise, œil jaune), contour sombre qui détache la forme sur les décors sombres.
- **Palette** (« cendre ») : encre `#130d16`, suie `#2a2332`, terre `#403127`, cuir `#5d3d25`, drap `#6d6757`, acier `#858a94`, os `#d8d0b8`, rouille `#8a4a2a` ; accents : cramoisi du Guerrier `#7e2f2f`, mousse de l'Archer `#44563f`, or du héros `#d9b46a` (couleur de son anneau d'unité), braise `#ff8a30` (épouvantails, fissure du menhir), vert-de-gris `#4a8070`. Chaque ennemi garde l'accent de son anneau `au` (violet corbeau, brun rat, rouge gros rat…).
- **Orientation** : héros dessinés vers la droite, ennemis vers la gauche (le héros est en bas à gauche de la grille). Le moteur retourne l'image pour faire face à l'adversaire le plus proche (avec marge pour ne pas vibrer).
- **Échelle** : PNG de 84 à 276 px selon l'unité (jusqu'à ≈ 3× la taille affichée, pour rester net à ×2/×3). Taille affichée : voir § 7 (humanoïde ≈ 1,05 case de combat de haut, rat ≈ 0,4). Ancrage = milieu des pieds posé sur le centre de la case.
- **Contraintes techniques** : PNG locaux (`assets/sprites/`), palette réduite à 128 couleurs (≈ 71 Ko pour les 17 images, ≈ 1,5 Mo décodés), embarqués en `data:` URI (`src/data/sprites-pack.js`) pour que `index.html` en `file://` et `dist/morvane.html` n'aient aucun fichier à aller chercher ; aucune URL distante, aucune dépendance ; réduction par moitiés successives avant affichage (net sur iOS) ; pas de `ctx.filter`.

## 3. Ressources (`assets/sprites/`, générées par `tools/make_sprites.py`)
| Catégorie | Fichiers | Où c'est utilisé |
|---|---|---|
| Héros | `hero_g`, `hero_a` | combat (unité), carte (jeton) |
| Portraits | `portrait_g`, `portrait_a` | avatar du HUD et de la fiche de combat |
| Ennemis chapitre 1 | `corbeau`, `rat`, `vagabond`, `gros_rat`, `tournesol`, `vigne`, `epouvantail`, `epouvantail_boss` | combat, pastilles de tour, fiche d'ennemi |
| Décors | `tree_dead_a`, `tree_dead_b` | arbres morts de la carte (forêt) ; `tree_dead_a` aussi en combat (forêt) |
| | `menhir` (pierre du cercle, fissure de braise) | combat, forêt |
| | `cloche` (cloche de Cendrebourg brisée, une seule par arène), `ruine` (arche) | combat, village |

**Pas encore faits** (repli emoji / procédural, à traiter ensuite avec le même outil) : Araignée, Sanglier, Feu follet (dessin procédural conservé), Golem de pierre, Nain rebelle, Ours des neiges ; sprites de PNJ ; objets interactifs et ressources récoltables ; décors de montagne ; équipement visible sur le héros ; images d'animation (battements d'ailes, marche).

## 4. Méthode
- **Redessiner / ajouter** : une fonction `@sprite('nom', largeur, hauteur)` dans `tools/make_sprites.py` (boîte à outils : `tools/spritekit.py`), puis `python3 tools/make_sprites.py` (écrit les PNG **et** le pack). Aperçu : `--preview planche.png`.
- **Remplacer par un PNG dessiné à la main** : déposer `assets/sprites/<nom>.png` (mêmes proportions de préférence, fond transparent), puis `python3 tools/make_sprites.py --pack-only`.
- **Poser** : une ligne dans `ART` (taille `h`, ancrage `ax`/`ay`, orientation `fc`, options `k`, `sw`, `fl`, `fire`) et une ligne dans `ARTU` (nom du monstre → sprite) dans `src/data/sprites.js`. Rien d'autre : aucune statistique, aucune zone de toucher, aucune collision n'en dépend.
- **Sauvegardes** : aucun champ ajouté à `P` ; rien à migrer dans `normSave`.
- Régénérer le pack avant `python3 tools/bundle.py` si un PNG change (le test `sprites.test.js` le vérifie octet par octet).

## 5. Points d'intégration (tous à repli)
| Fichier | Ce qui change |
|---|---|
| `src/core/art.js` (nouveau) | chargement, cache à l'échelle, `artUnit`, `artMapHero`, `artTree`, `artProp`, `artAv`, `artI` |
| `combat/combat-render.js` | `cunit` essaie le sprite avant l'emoji / `cwisp` / `cscare` ; barre de PV et textes flottants suivent la hauteur du sprite (`u.tp`) ; décors en images par-dessus `PRP` (fin de fichier) |
| `combat/combat-ui.js` | avatar du héros, pastilles `#ctr`, fiche d'ennemi ; zones de toucher **étendues** au corps du sprite (l'ancienne zone reste incluse) |
| `world/render.js`, `world/terrain.js` | héros debout sur la carte (jeton d'origine en repli) ; arbres morts en images avec balancement |
| `ui/hud.js`, `css/style.css` | avatar du HUD ; règles `.sa` |

## 6. Vérifications
`npm test` (dont `tests/sprites.test.js` : ressources, données, repli, rendu avec images simulées, non-régression des zones de toucher et de l'état, tailles affichées, ancrage, points d'impact) ; `python3 tests/sprites-check.py` (vrai Chromium : décodage des PNG, pixels réellement peints, deux classes, deux tailles d'écran, `dist/morvane.html` en `file://`) ; `python3 tools/bundle.py` puis `node --check dist/bundle.js`. **Non faits** : essai sur un vrai téléphone (iOS Safari en particulier), mesure de performances sur appareil.

## 7. Taille d'affichage (correction « sprites trop grands »)
Le premier jet posait les sprites trop grands : sur la carte le héros masquait le décor, en combat le héros et plusieurs ennemis débordaient de la grille. Quatre notions à ne pas confondre, **seule l'image est réglée** :

| Notion | Où | Touchée ? |
|---|---|---|
| Case | `tw`, `th` (combat), `k` = taille de l'écran / 11 (carte) | non |
| Unité | `sz = tw × 0,95 × s` (`s` : données des monstres ; sert aussi aux zones de toucher, donc non modifié) | non |
| Image | combat : `ART[id].h × ARTK.cb × k` ; carte : `ART[id].mh` (`src/data/sprites.js`) | **oui** |
| Ancrage, collision | `ax`/`ay` ; `unitAt`, `heroAt`, `pass`, déplacement | non |

Mesures sur iPhone 390 px (case de carte ≈ 33,5 px, case de combat ≈ 46,75 px ; « silhouette » = pixels visibles du PNG, sans marges transparentes) :

| | Avant | Après |
|---|---|---|
| Carte, Guerrier : image `mh` / silhouette (cases) | 1,30 / 1,23 | 0,95 / 0,90 |
| Carte, Archer : image `mh` / silhouette (cases) | 1,28 / 1,24 | 0,93 / 0,90 |
| Combat, échelle globale `ARTK.cb` | 1 | 0,78 (−22 %) |
| Combat, silhouette (largeurs de case) : héros | 1,35 | 1,05 |
| Vagabond · Tournesol · Vigne | 1,25 · 1,33 · 1,24 | 0,98 · 1,04 · 0,97 |
| Épouvantail · Corbeau · Gros rat · Rat | 1,17 · 0,99 · 0,86 · 0,55 | 0,91 · 0,78 · 0,67 · 0,43 |
| Boss (Épouvantail des Cendres) | 2,09 | 1,63 |

- **Pourquoi `ARTK.cb` et pas `h` ou `s`** : un seul réglage pour tous les sprites, y compris les futurs ; et la lueur et les flammes (tailles relatives à l'unité) restent proportionnées à l'image réduite. Changer `s` aurait aussi changé les zones de toucher.
- **Exception** : `k` sur la ligne `ART` du sprite (ex. `k:.9`). Aucune exception n'a été nécessaire : le Gros rat est le plus large (1,39 case) mais ne masque que peu de grille ; le boss reste 1,5 × le plus grand ennemi ordinaire.
- **Suivent l'échelle tout seuls** : barre de PV, chiffres flottants et aperçu des dégâts (ils se calent sur la hauteur dessinée `u.tp`), points d'impact des coups et départs de projectiles (`artS(u)` : même hauteur relative sur le corps qu'avant), zone de toucher étendue au corps du sprite.
- **Ne bougent pas** : ombre (0,6 case) et anneau (0,72 case), qui marquent la case et non le sprite ; saut de marche ; hauteur de vol du corbeau ; tailles des effets de sorts ; zones de toucher d'origine ; repli emoji / procédural (hors `ARTK`).
- **Revenir en arrière** : `ARTK.cb = 1` redonne exactement les tailles d'origine en combat (testé) ; `mh` 1,3 / 1,28 pour la carte.
- **Décors** (maisons, arbres, ruines, menhir, cloche, caisses) : comparés au héros réduit, proportions jugées correctes, **non modifiés**. À surveiller seulement : les ruines de combat (≈ 0,8 case) sont basses face au héros (1,05).
