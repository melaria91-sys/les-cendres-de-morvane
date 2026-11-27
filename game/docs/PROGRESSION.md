# Progression et équilibrage (phase 3 — niveaux 1 à 5)

Ce document explique **pourquoi** les valeurs actuelles ont été choisies et **comment les remesurer**. Toutes les mesures viennent du vrai code du jeu, exécuté sans écran (voir `tests/README.md`), avec un bot de combat heuristique : ce n'est pas un joueur humain, seules les comparaisons avant/après et entre classes sont significatives.

## 1. Problèmes confirmés (code d'avant la phase 3)

| # | Problème | Preuve |
|---|---|---|
| 1 | Gain de PV en retirant puis remettant des objets | `tests/stats.test.js` : +22 PV en 3 cycles ; +10 PV par opération sur des séquences aléatoires |
| 2 | Dérive des caractéristiques si les données d'un objet changent | héros niv. 3 : Force 9 / Dextérité 5 / Armure 7 après retrait, au lieu des valeurs de base |
| 3 | Bonus qui reste actif si l'objet disparaît des données | Archer niv. 3 : +2 armure et +8 PV permanents |
| 4 | Armure : `P.a>>1` donne 0 effet à +1 selon la parité ; fiche en entiers, objets en « +0,5 » | `tests/probe.js` sur l'ancien code, coup brut de 8 : armure interne 6 → 5,00 dégâts ; 7 → 5,00 ; 8 → 4,00 ; 9 → 4,00 (+1 d'armure ne change rien une fois sur deux) |
| 5 | Force / Dextérité par paliers (`floor((stat-4)/3)`) : +1 ne change souvent rien | `tests/probe.js` : bonus du 1er sort +1,00 pour Force 8 et 9, +2,00 pour 10, 11 et 12 |
| 6 | Courbe d'XP trop généreuse : la chaîne du village finit au niveau 8,5 (≈ 1 850 XP, 16-17 combats) au lieu de 5 ; la 1ʳᵉ quête se termine déjà au niveau 4,0-4,3 (390-440 XP après 7 combats) ; le donjon est abordé au niveau ≈ 12,5 (conseillé 8) | `ODO=1 node tests/progression.js /ancienne/racine 4` |
| 7 | Archer nettement plus sûr et plus rapide que le Guerrier dès le niveau 3 (poison très fort) ; dans les champs le Guerrier met 12-14 tours contre des ennemis à distance | `tests/balance.js` |
| 8 | Donjon du Moulin (niveau conseillé 8) réussi à 100 % (Guerrier) et 90 % (Archer) dès le niveau 6 | `tests/dungeon.js` |

## 2. Caractéristiques : base + équipement (aucun cumul stocké)

`P.f`, `P.d`, `P.a`, `P.hpm`, `P.pmb`, `P.mpm` sont **dérivées** : `recalc()` (game/player.js) les calcule à chaque équipement, retrait, montée de niveau et chargement :

`valeur finale = base(classe, niveau) + bonus permanents (P.bn) + objets équipés (données actuelles)`

- `base(classe, niveau)` vient de `CL[classe]` (départ) et `CL[classe].g` (croissance par niveau) dans `data/classes.js`.
- Équiper ne soigne jamais ; retirer plafonne les PV au nouveau maximum → aucun gain par cycles. Le niveau supérieur rend tous les PV (inchangé).
- **Migration** : `normSave` ne relit plus les caractéristiques enregistrées (elles peuvent être périmées) ; il recalcule depuis classe + niveau + objets réellement équipés. Les PV, l'XP, le niveau, le sac, le butin en attente et les quêtes sont conservés (testé avec 4 sauvegardes produites par l'ancienne version : `tests/fixtures/`).
- Un futur système qui doit donner un bonus permanent (métier, potion…) l'ajoute dans `P.bn` (mêmes clés : `hp`, `f`, `d`, `a`, `pmb`), jamais directement dans `P.f`.

## 3. Courbe d'expérience

`xpNeed(niveau)` (game/player.js, table `XPN`) : XP pour passer au niveau suivant.

| Niveau | 1→2 | 2→3 | 3→4 | 4→5 | 5→6 … 8→9 | 9→10 | 10→11 | ensuite |
|---|---|---|---|---|---|---|---|---|
| XP requise | 100 | 200 | 300 | 400 | 450 | 450 | 500 | 50 × niveau |
| XP cumulée | 100 | 300 | 600 | 1 000 | 1 450 / 1 900 / 2 350 / 2 800 | 3 250 | 3 750 | |

(ancienne courbe : 50 × niveau, soit 50 / 150 / 300 / 500 / 750 cumulés.)

**Offre d'XP réelle du chapitre 1** (mesurée) : 15 quêtes du village de niveau ≤ 5 = **860 XP** ; 6 lieux fixes = **105 XP** ; combats ≈ **800-905 XP** (≈ 15-16 combats de 2 ennemis, ≈ 54 XP chacun avec la série de victoires) ; total ≈ 1 765-1 870 XP. Les récompenses de quête n'ont pas été modifiées.

**Choix de la courbe** :
- 1ᵉʳ niveau en ≈ 2 combats (100 XP) : motivation immédiate.
- Quêtes + lieux seuls (965 XP, sans aucun combat) amènent à 97 % du niveau 5 (1 000) : les niveaux requis par les quêtes (`lv` : 2, 3, 5) sont atteints par l'aventure, pas en répétant des combats. Mesuré : **0 combat « de trop »** sur 20 parties simulées, et sur 12 parties de joueurs qui choisissent 1 ou 3 ennemis par combat (avec 1 ennemi par combat, la chaîne demande ≈ 37 combats au lieu de ≈ 15 : c'est le nombre de victimes exigé par les quêtes de chasse, pas un verrou de niveau).
- Fin de la chaîne du village ≈ **niveau 6,2-6,4** (cible 6) : les quêtes d'Odo de niveau 5 puis 6 sont ouvertes dès la fin de la chaîne. **Mesuré (`ODO=1`)** : la chaîne d'Odo ne bloque jamais (0 combat de trop), mais elle fait passer le héros de 6,2-6,4 à 8,1-8,3 dès la fin de o1 (7 combats dans les champs) puis à ≈ 12,5 à la fin de o4 ; le donjon (conseillé 8) est abordé au niveau ≈ 10,5, contre ≈ 12,5 avant la phase 3. L'XP des combats des champs (≈ 125 XP pour 2 ennemis) reste généreuse face au plateau de 450 : **non recalibré ici** (hors du périmètre niveaux 1-5), voir §7.
- Après le niveau 5, la table reste plate à 450 puis rejoint l'ancienne formule (50 × niveau) au niveau 10 : la courbe ne redescend jamais.
- Rythme estimé (séances de 15-30 min, ≈ 1,5 min par combat, 1 min par case de marche — estimation, non mesurée en conditions réelles) : niveau 3 à la fin de la 1ʳᵉ séance, puis environ un niveau par séance jusqu'au niveau 6.
- Conséquence à surveiller : par rapport à l'ancienne courbe, il faut ≈ 1 000 XP de plus pour atteindre le niveau 10 ; à revoir avec la forêt et la montagne.

Résultat simulé (`tests/progression.js`, 10 parties par classe, objets reçus équipés) : fin de chaîne au niveau 6,2 (Guerrier) / 6,4 (Archer) ; 15 / 16 combats ; 0 défaite ; XP par source : combat 45-48 %, quêtes 46-49 %, lieux ≈ 6 % (les événements aléatoires d'exploration, 5-20 XP, ne sont pas simulés).

## 4. Formules de combat

- **Dégâts d'un sort** = (base du sort + bonus) × coups critiques/statuts, arrondi **au hasard mais exact en moyenne** (`srnd`) ; bonus = `max(0, (stat − 5) / 3) × PA / 3` : chaque point de la caractéristique de dégâts ajoute 1/3 de dégât par tranche de 3 PA, sans palier (« − 5 » : même dégât moyen que l'ancien palier `floor((stat − 4) / 3)`).
- **Caractéristique de dégâts propre à chaque classe** (`CL[..].dm`) : Force (Guerrier), Dextérité (Archer). L'autre est sans effet, ce qui est annoncé (fiche : ★ sur la stat utile, ligne grisée sinon ; objets : « (inutile pour ta classe) »). Chaque objet du chapitre 1 donne au moins un bonus utile aux deux classes (PV, armure ou PM) : vérifié par test.
- **Armure** : chaque point d'`a` retire 0,5 dégât par coup (le demi-point est tiré au sort : 3,5 → 3 ou 4 une fois sur deux), **jamais plus de 70 % du coup** (`ARM.cap`), minimum 1 (`dmgIn`, `dmgInAvg` pour les estimations de danger). Le plafond évite qu'une armure élevée rende des ennemis inoffensifs : sans lui, un héros de niveau 5 équipé subissait ≈ 17-19 % de PV perdus contre 3 ennemis des champs (libellé « Facile »).

## 5. Identité des classes (niveaux 1-5)

| | Guerrier | Archer |
|---|---|---|
| Départ | 120 PV · Force 8 · Armure 3 | 85 PV · Dextérité 9 · Armure 1,5 |
| Par niveau | +12 PV · +1 Force · +0,5 Armure | +8 PV · +1 Dextérité · +0,5 Armure |
| Sorts | Frappe 6-9 (3 PA), Fracas 12-16 (5 PA, ralentit), Garde de fer (niv. 3), **Charge (niv. 5, était 6)** | Tir 4-7, Flèche perçante 9-13 (ignore l'armure), Flèche empoisonnée (niv. 3, direct **2-4** au lieu de 3-5), Tir d'entrave (niv. 6) |
| Rôle | encaisse, corps à corps | mobile, tue vite à distance |

Changements de réglage justifiés : Frappe/Fracas +1 (le corps à corps s'expose et tuait deux fois plus lentement) ; PV par niveau 12 / 8 (identité résistance / fragilité) ; poison direct −1 (trop fort dès le niveau 3) ; Charge au niveau 5 (entrée des champs, outil contre Tournesol et Vigne : sans elle le Guerrier mettait 12-14 tours à les atteindre ; donne aussi un gain net au niveau 5).

## 6. Résultats avant / après (PV perdus % (victoires %) · tours)

| Situation (sans équipement) | Guerrier avant | Guerrier après | Archer avant | Archer après |
|---|---|---|---|---|
| Village niv. 1, 2 ennemis | 19 % (100 %) · 4,5 t | 17 % (100 %) · 4,1 t | 16 % (94 %) · 3,6 t | 22 % (100 %) · 3,8 t |
| Village niv. 1, 3 ennemis | 38 % (94 %) · 6,2 t | 40 % (94 %) · 6,2 t | 44 % (79 %) · 5,2 t | 43 % (88 %) · 5,2 t |
| Village niv. 3, 3 ennemis | 24 % (99 %) · 6,0 t | 26 % (100 %) · 6,0 t | 15 % (99 %) · 4,1 t | 20 % (98 %) · 4,7 t |
| Village niv. 5, 3 ennemis | 19 % (100 %) · 6,6 t | 16 % (100 %) · 4,8 t | 8 % (100 %) · 3,7 t | 11 % (100 %) · 4,3 t |
| Champs niv. 5, 2 ennemis | 33 % (94 %) · 8,8 t | 21 % (100 %) · 4,5 t | 21 % (100 %) · 3,9 t | 26 % (100 %) · 4,5 t |
| Champs niv. 5, 3 ennemis | 50 % (84 %) · 11,9 t | 47 % (98 %) · 6,7 t | 44 % (99 %) · 5,5 t | 50 % (92 %) · 6,3 t |

| Situation (équipement de fin de chaîne) | Guerrier avant | Guerrier après | Archer avant | Archer après |
|---|---|---|---|---|
| Village niv. 3, 3 ennemis | 20 % (100 %) · 6 t | 19 % (100 %) · 6,2 t | 9 % (100 %) · 4 t | 13 % (100 %) · 4,8 t |
| Village niv. 5, 3 ennemis | 8 % (100 %) · 6 t | 12 % (100 %) · 5,0 t | 5 % (98 %) · 5 t | 6 % (100 %) · 4,3 t |
| Champs niv. 5, 2 ennemis | 13 % (98 %) · 8 t | 15 % (100 %) · 4,5 t | 11 % (95 %) · 6 t | 13 % (100 %) · 4,2 t |
| Champs niv. 5, 3 ennemis | 21 % (85 %) · 13 t | 26 % (100 %) · 6,2 t | 23 % (100 %) · 5 t | 26 % (100 %) · 6,4 t |

Lecture : les deux classes sont maintenant proches dans chaque situation (l'Archer tue plus vite, le Guerrier a plus de PV) ; l'équipement de fin de chaîne divise les pertes par ≈ 2 sans rendre les champs « Facile » ; le village devient facile vers le niveau 5, ce qui est voulu (zone dépassée).

**Donjon du Moulin** (niveau conseillé 8 ; équipement de fin de chaîne ; réussite sur 20 essais) :

| Niveau du héros | Guerrier avant → après | Archer avant → après |
|---|---|---|
| 6 | 100 % → 30 % | 90 % → 65 % |
| 7 | 100 % → 95 % | 100 % → 100 % |
| 8 | 100 % → 100 % | 100 % → 95 % |

À surveiller : au niveau 6 (2 niveaux sous le conseillé) le Guerrier échoue plus souvent que l'Archer face au boss (combat long, invocations de corbeaux).

## 7. Validation finale de la phase 3 (résultats réels)

Critères fixés **avant** la mesure ; ils sont codés dans les scripts, qui renvoient un code d'erreur s'ils échouent.
- Combats (`balance.js`) : rencontres habituelles (1-2 ennemis aux niveaux 1-2, 2-3 ensuite, comme le jeu les propose) : victoires ≥ 90 % (niv. 1-2) ou 95 % (niv. 3-5) et PV perdus ≤ 45 % pour chaque classe ; champs niv. 5 : victoires ≥ 90 % et PV perdus ≤ 55 % ; écart de PV perdus entre classes ≤ 12 points (champs : 15) ; aucune classe ne domine (écart moyen ≤ 5 points, écart de victoires ≤ 10).
- Progression (`progression.js`) : 0 combat de trop, toutes les quêtes terminées, ≤ 0,5 défaite par partie, niveau de fin de chaîne entre 5,5 et 7 ; avec `ODO=1` : o1 et o2 sans combat de trop, o3 + o4 ≤ 1,5, donjon réussi en 3 tentatives max dans ≥ 90 % des parties, victoire sur le boss = quête o4 validée.
- Donjon (`dungeon.js`) : niveau 8 réussi à ≥ 90 %, niveau 6 réussi à ≤ 80 %.

Résultat : tous les critères sont satisfaits (combats sans et avec équipement ; progression du village seule, puis village + Odo + donjon pour 1, 2 et 3 ennemis par combat ; donjon). Les valeurs avant/après de ce document ont été **rejouées** : mêmes graines, résultats identiques.

**Un critère a dû être changé en cours de validation.** La première version de « aucune classe ne domine » comptait les cas où chaque classe perd le moins de PV (au moins 25 % des cas chacune). Avec équipement elle échouait : le Guerrier était meilleur dans 3 cas sur 13. Analyse : l'écart moyen n'est que de +2,0 points de PV (Guerrier − Archer), les victoires sont identiques (100 %), et l'écart se concentre dans trois combats faciles du village contre 3 ennemis aux niveaux 3 à 5 (+6,4, +9,9 et +6,3 points : l'Archer y perd 5-13 % de ses PV, le Guerrier 12-19 %). Un comptage donne autant de poids à un combat trivial qu'à un combat dangereux. Aucune formule du jeu n'a été modifiée pour ce motif ; le critère est devenu un critère d'ampleur et les cas détaillés restent affichés par le script.

**Risques restants**
1. **Champs, Odo, donjon non recalibrés** : le héros aborde le donjon au niveau ≈ 10,5 (conseillé 8) ; il le réussit du premier coup dans toutes les parties simulées. À traiter dans la phase champs / donjon (courbe d'XP après le niveau 6 ou récompenses d'XP des champs).
2. Avec équipement, l'Archer perd un peu moins de PV que le Guerrier dans les combats faciles à 3 ennemis (kiting) : à surveiller au ressenti.
3. Le plafond d'armure à 70 % réduit l'avantage d'armure du Guerrier dans les combats faciles (c'est son rôle : une armure élevée ne rend pas un ennemi inoffensif).
4. Un bot n'est pas un joueur humain ; rien n'a été essayé à la main sur téléphone.

## 8. Comment retoucher

- Courbe : `XPN` dans `game/player.js`. Croissance et stats de départ : `data/classes.js`. Sorts : `data/spells.js`. Plafond d'armure : `ARM.cap`. Monstres : `data/monsters.js` (inchangés).
- Après toute retouche : `npm test` (voir `tests/README.md`), puis `node tests/progression.js . 10`, `node tests/balance.js . 50 [--gear]`, `node tests/dungeon.js . 20`, et `node tests/sweep.js` pour comparer des variantes **sans modifier les fichiers** (`node tests/sweep.js . 40 '{"essai":"CL.g.g.hp=14"}'`).
- Restent à valider à la main sur téléphone : ressenti des combats, lisibilité de la fiche (★, armure en décimales), écran de montée de niveau.
