/* Données : sprites. Les PNG de assets/sprites/ (dessinés par tools/make_sprites.py, voir docs/ART.md) sont embarqués dans data/sprites-pack.js (ARTPK) ;
   ici, comment les poser. Aucune règle de jeu : changer ces valeurs ne modifie ni statistiques, ni zones de toucher, ni collisions.
   Quatre notions à ne pas confondre : la CASE (grille : tw en combat, k sur la carte, jamais touchée ici) ; l'UNITÉ (sz = tw × 0,95 × taille s du monstre : s sert aussi aux zones de toucher,
   on ne s'en sert donc pas pour changer un dessin) ; l'IMAGE (réglée ici) ; l'ANCRAGE (ax, ay : point de l'image posé sur le sol de la case, d'où une réduction qui laisse les pieds en place).
   ARTK.cb : échelle d'affichage GLOBALE des sprites de combat (héros et ennemis), 1 = taille d'origine du dessin, 0,78 depuis la correction « sprites trop grands » (−22 %). Un seul réglage pour tous ; les futurs monstres en profitent d'office.
   ART[id] (unités de combat et héros) :
     h  hauteur de l'IMAGE entière à l'échelle 1, en multiples de sz ; hauteur affichée = h × ARTK.cb × k ; la largeur suit les proportions du PNG (aucune déformation)
     k  (facultatif, 1 par défaut) exception propre à un sprite, en plus du réglage global ; la lueur et les flammes suivent
     ax, ay  point d'ancrage (fraction de l'image) posé sur le sol de la case : milieu des pieds, ligne des pieds
     fc  orientation d'origine du dessin : 1 = regarde à droite, -1 = à gauche (le moteur retourne l'image pour faire face à l'adversaire)
     mh  (héros) hauteur de l'IMAGE sur la carte d'exploration, en multiples de la taille d'une case (valeur directe, sans ARTK) ; la silhouette visible en fait 0,94 (Guerrier) ou 0,97 (Archer), soit ≈ 0,9 case
     sw  balancement (rad), fl  battement d'ailes (fraction de hauteur), fire  flammes animées [[x, y]…] (fractions de l'image)
   ARTU : nom du monstre → sprite (un monstre absent garde son emoji ou son dessin procédural : c'est le repli). ARTC : classe du joueur → sprite.
   ARTAV : classe → portrait (HUD, fiche de combat). ARTD : décors, hauteur h en multiples de s, ancrage ax/ay, ombre sh (largeur en s).
   Ajouter un sprite : un @sprite dans tools/make_sprites.py (ou un PNG dessiné à la main dans assets/sprites/ + python3 tools/make_sprites.py --pack-only),
   une ligne ART, une ligne ARTU. */
const ARTK={cb:.78};
const ART={
hero_g:{h:1.5,ax:.5,ay:.965,fc:1,mh:.95},
hero_a:{h:1.46,ax:.54,ay:.965,fc:1,mh:.93},
corbeau:{h:1.15,ax:.495,ay:.81,fc:-1,fl:.05},
rat:{h:.68,ax:.5,ay:.9,fc:-1},
gros_rat:{h:.8,ax:.5,ay:.9,fc:-1},
vagabond:{h:1.36,ax:.49,ay:.965,fc:-1},
tournesol:{h:1.55,ax:.52,ay:.955,fc:-1,sw:.035},
vigne:{h:1.45,ax:.515,ay:.955,fc:-1,sw:.04},
epouvantail:{h:1.32,ax:.4875,ay:.935,fc:-1,fire:[[.203,.514],[.772,.514],[.4875,.19]]},
epouvantail_boss:{h:1.35,ax:.496,ay:.945,fc:-1,fire:[[.193,.475],[.798,.475],[.404,.083],[.496,.06],[.587,.083]]}};
const ARTU={'Corbeau':'corbeau','Rat':'rat','Vagabond':'vagabond','Gros rat':'gros_rat','Tournesol':'tournesol','Vigne sauvage':'vigne','Épouvantail':'epouvantail',"L'Épouvantail des Cendres":'epouvantail_boss'};
const ARTC={g:'hero_g',a:'hero_a'},ARTAV={g:'portrait_g',a:'portrait_a'};
const ARTD={
tree_dead_a:{h:2.6,ax:.5,ay:.9,sh:.55},
tree_dead_b:{h:2.6,ax:.5,ay:.9,sh:.55},
menhir:{h:2,ax:.49,ay:.93,sh:.8},
cloche:{h:1.5,ax:.5,ay:.8,sh:.8},
ruine:{h:1.6,ax:.5,ay:.85,sh:1}};
