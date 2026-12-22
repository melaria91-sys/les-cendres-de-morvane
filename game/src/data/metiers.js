/* Données : métiers, matières (ressources brutes et transformées) et ateliers. Les recettes sont dans data/recettes.js, le moteur dans game/metiers.js, l'interface dans ui/metiers-ui.js.

   MÉTIER — MET[id] = {n nom, e emoji, max niveau maximal, xp : XP à gagner pour passer du niveau 1 au 2, du 2 au 3, … (max − 1 valeurs), t texte}.
     Chaque métier a son propre niveau et sa propre expérience, indépendants du niveau du héros. Seule l'XP cumulée est sauvegardée (P.mt[id] = {xp}) : le niveau en est déduit, donc
     changer la courbe ci-dessous ne casse aucune sauvegarde. C'est ici, et seulement ici, que se règlent les niveaux.
   MXD : part de l'XP d'une recette selon l'écart « niveau du métier − niveau de la recette » (0, 1, 2, 3, 4, 5 et plus). Une recette devenue trop facile rapporte de moins en moins :
     les recettes simples ne restent pas la meilleure façon de progresser (minimum 1 XP).

   MATIÈRE — MAT[id] = {n nom, e emoji, c 'brute' (récoltée ou lâchée par un monstre) | 'transformee' (produite par une recette de transformation), t texte,
     src : butin de combat {'Nom du monstre' : [chance 0-1, quantité min, quantité max]} (tirage dans win(), combat/combat.js, via matDrop()),
     ext : 1 = ressource déjà définie dans data/loot.js (nom et emoji repris de LOOT : rien n'est dupliqué),
     cor : 1 = ressource CORROMPUE (étape I3). Propriété commune à tous les métiers, absente = ordinaire ; toute question « est-elle corrompue ? » passe par isCor(id) (game/metiers.js) : bonus de spécialisation, interfaces, métiers à venir.
           Elle se déclare ressource par ressource (jamais « toute une zone ») : pour une nouvelle ressource corrompue, un nouvel identifiant avec cor:1 suffit. Une ressource de LOOT (ext) n'est jamais corrompue (contrôlé par metCheck)}.
     Une matière peut servir à plusieurs recettes et plusieurs systèmes ; les inventaires la repèrent par son nom (comme toute ressource du sac).
     Pour qu'un monstre lâche une matière : ajouter son nom dans `src` de cette matière. Les quantités et les chances ne sont réglées qu'ici.

   ATELIER — ATELIERS = [{id, n nom, e emoji, b biome où il se trouve, k case précise 'x,y' (facultatif : atelier posé sur un lieu), types : types d'atelier qu'il fournit, t texte}].
     Une recette exige un TYPE d'atelier (at), pas un lieu : ATYPE[type] = nom du type. Aujourd'hui l'Atelier du village fournit le type 'cuir' : il n'existe aucune forge ni tannerie
     dans le jeu, c'est donc un choix provisoire. Pour ajouter plus tard une vraie tannerie : une nouvelle entrée (autre biome ou autre case) avec types:['cuir'] et, si on le veut,
     retirer 'cuir' de l'atelier du village. Aucune recette ne change.

   Champs FACULTATIFS d'un métier (étape I1 ; absents = comportement d'avant : le cuir n'en utilise que tp, ti et h) :
     ul : condition de déblocage {q : id d'une quête accomplie, lv : niveau du héros, mt : [id d'un autre métier, niveau]} (toutes les clés présentes doivent être vraies). Absente = métier accessible d'emblée.
          Un métier verrouillé n'apparaît pas dans la fiche Héros ; ses recettes et ses lieux de récolte sont refusés (code 'mt').
     tp : astuce montrée une seule fois, à la première matière du métier lâchée par un monstre (src) ; ti : son identifiant dans P.tips (par défaut 'metier_' + id ; le cuir garde 'metier' : les anciennes parties ne la revoient pas) ;
     h  : phrase d'aide en bas du panneau du métier ;
     sp : spécialisations [{id, n, e, lv niveau du métier requis, t identité de la voie, w « pour qui ? », fx effets}] : un seul choix par métier, définitif (P.mt[id].sp, metSpecSet). Une recette ou un lieu de récolte peut exiger l'une d'elles (champ sp).
          fx (étape I3, appliqué par recRun, game/metiers.js ; tout est facultatif, plafonné à 0,5 par metCheck) : qo = chance de +1 sur CHAQUE ressource ordinaire récoltée · qc = idem sur chaque ressource corrompue (cor) ·
          xo = bonus d'XP de métier (0,2 = +20 %) sur les récoltes sans ressource corrompue · fd = [[ressource, chance]] : trouvaille supplémentaire (+1) lors d'une récolte de même nature que la ressource (corrompue ou non).
          L'interface (ui/metiers-ui.js) écrit ces avantages à partir de fx : le texte ne peut pas différer de la règle.
     État propre au métier : P.mt[id].st = {clé : nombre} (metSt, metStSet dans game/metiers.js), sauvegardé avec l'XP. Rien d'autre n'est enregistré : le reste se déduit des données.

   RÉSERVE — les ressources (toutes les matières MAT + RSX) ne sont plus des lignes du sac : elles s'empilent par identifiant dans P.res = {id : quantité}, sans limite d'emplacements (game/player.js).
     Le sac garde ses 20 lignes pour les objets, équipements, outils et consommables. RSX = ressources de biome (data/loot.js) qui ne servent encore à aucun métier : {id : {n, e}}, nom et emoji repris de LOOT.

   OUTIL — OUTILS[id] = {n nom, e emoji, k type d'outil (ex. 'faucille'), t texte}. Un outil est un OBJET : une ligne du sac (nom = n), pas une ressource ; une récolte ne le consomme jamais.
     Un lieu de récolte l'exige par son type (o : 'faucille'). Aucun outil n'existe encore dans le jeu.

   LIEU DE RÉCOLTE — RECOLTES = [{id, n nom, e emoji, b biome, k case précise 'x,y' (facultatif), mt métier requis, lv niveau minimal du métier (1 par défaut), o type d'outil requis (facultatif),
     d durée en secondes de jeu, r : [[ressource, min, max], …] (identifiants de MAT ou de RSX), xp expérience de métier, ul condition de déblocage (facultative, même format que pour un métier), sp spécialisation requise (facultative), t texte}].
     PLACEMENT : un lieu avec « k » existe sur cette seule case fixe ; tout autre lieu existe UNIQUEMENT sur les cases listées dans RCASES (voir plus bas). Le biome « b » ne fait que garantir la cohérence (metCheck) : il ne rend jamais un lieu récoltable partout.
     Moteur : recIci / recCheck / recRun (game/metiers.js), récolte automatique hvStart / hvStep / hvStop (même fichier, étape I3.1) ; écrans : ui/metiers-ui.js (menu du lieu : une entrée par récolte présente sur la case).

   CASES DE RÉCOLTE (étapes I3.1 et I3.2) — RCASES[id d'un lieu de RECOLTES sans « k »] = {w nom du lieu pour l'interface, ks : ['x,y', …] cases du biome « b » où le lieu se trouve} (+ all:1 pour un lieu VOLONTAIREMENT présent sur tout son biome).
     Une case peut figurer dans plusieurs listes (plusieurs récoltes sur la même case) ou dans aucune (rien à récolter). Un lieu sans « k » absent de RCASES n'existe nulle part. metCheck vérifie que chaque case existe, est accessible et du bon biome.
     Niveau (lv), outil (o, oq), condition (ul) et voie (sp) restent sur le lieu de RECOLTES : ils s'appliquent sur chacune de ses cases.

   Ajouter un métier : une entrée dans MET, ses matières dans MAT, un type d'atelier dans ATYPE (+ un atelier qui le fournit), ses recettes dans data/recettes.js, et ses objets dans data/equipment.js.
   Aucune ligne de code. `metCheck()` (game/metiers.js) et `npm test` vérifient la cohérence. */
const MET={
cuir:{n:'Travailleur du cuir',e:'🧵',max:10,xp:[15,25,40,55,70,80,95,115,140],t:'Dépouiller, tanner, coudre : ce que les bêtes laissent derrière elles peut encore te protéger.',
tp:'💡 Tes peaux se transforment en cuir : 🏠 Auberge → 🔨 Atelier du village (ou 🧙 Héros → Métiers).',ti:'metier',
h:'Peaux (butin des bêtes) → cuir → équipement. Les matériaux se lisent « possédé / requis ». Fabriquer ne coûte aucun temps de jeu.'},
cult:{n:'Cultivateur des terres cendrées',e:'🌾',max:30,xp:[20,25,35,50,70,95,130,165,205,255,310,370,440,510,590,675,765,865,970,1080,1200,1325,1455,1595,1740,1890,2050,2215,2385],
t:"Les champs sont morts, pas la terre : ce qui y pousse encore se cueille avec méfiance, et se partage avec parcimonie.",
ul:{q:'a3'},tp:"💡 Odo t'a montré comment tirer vivres et remèdes des terres cendrées : choisis une ressource dans le menu du lieu, sur les cases où elle pousse (🧙 Héros → Métiers : progression et recettes).",ti:'metier_cult',
h:"Lieu + niveau + outil → matières → farine, pain, remèdes. Un outil n'est jamais consommé. Plus le lieu est dangereux, plus la récolte est rare.",
sp:[{id:'gardien',n:'Gardien des semences',e:'🌱',lv:15,t:"La terre est morte, pas ses graines. Tu les gardes, tu les sèmes, tu nourris ceux qui restent.",w:"Récoltes classiques, vivres abondants, autonomie : la voie sûre, pour durer.",fx:{qo:.25,xo:.2,fd:[['graines_vives',.15]]}},
{id:'veilleur',n:'Veilleur de la corruption',e:'🕯️',lv:15,t:"Tu veilles là où le blé noircit. Ce que la corruption laisse derrière elle, tu sais le cueillir.",w:"Terres contaminées, ressources maudites, récoltes dangereuses : la voie risquée, pour oser.",fx:{qc:.3,fd:[['graines_corrompues',.12]]}}]}};
const MXD=[1,1,.7,.45,.25,.1];
const MAT={
peau_brute:{n:'Peau brute',e:'🟤',c:'brute',t:'Une dépouille grossière, encore tachée. À tanner avant tout usage.',src:{'Rat':[.3,1,1],'Gros rat':[.35,1,2]}},
peau_epaisse:{n:'Peau épaisse',e:'🟫',c:'brute',t:'Une peau massive, dure comme du bois. Elle demande une préparation soignée.',src:{'Sanglier':[.8,1,2],'Ours des neiges':[.8,1,2]}},
cuir:{n:'Cuir',e:'🟠',c:'transformee',t:'Une peau tannée : souple, solide, prête à être taillée.'},
cuir_epais:{n:'Cuir épais',e:'🟧',c:'transformee',t:'Un cuir lourd et serré, pour les pièces qui doivent encaisser.'},
herbe_sombre:{n:LOOT.f[0],e:LOOT.f[1],c:'brute',ext:1},
minerai_fer:{n:LOOT.m[0],e:LOOT.m[1],c:'brute',ext:1},
/* Cultivateur des terres cendrées : matières récoltées (aucune n'est lâchée par un monstre : pas de « src », elles viennent des lieux de RECOLTES) */
herbes_sauvages:{n:'Herbes sauvages',e:'🌱',c:'brute',t:'Des tiges rêches qui repoussent malgré la cendre. Rien de précieux, mais tout commence par là.'},
fibres:{n:'Fibres végétales',e:'🪢',c:'brute',t:'Des tiges sèches et filandreuses, bonnes à lier et à tresser.'},
graines_seches:{n:'Graines desséchées',e:'🌰',c:'brute',t:'Des graines racornies. Certaines germeraient encore, pense-t-on.'},
racines_anciennes:{n:'Racines anciennes',e:'🥔',c:'brute',t:'Des racines noueuses, dures comme du bois, plus vieilles que la cendre.'},
ble_cendre:{n:'Blé cendré',e:'🌾',c:'brute',t:'Du blé gris, poudré de cendre. Il se moud et se mange, à condition de ne pas trop y penser.'},
plantes_med:{n:'Plantes médicinales',e:'🍃',c:'brute',t:'Des plantes communes aux vertus modestes : calmer, panser, tenir un jour de plus.'},
fleur_cendre:{n:'Fleur de cendre',e:'🌸',c:'brute',t:'Une fleur pâle qui ne s\'ouvre que dans la cendre. Rare, et douce comme un remède.'},
ble_noirci:{n:'Blé noirci',e:'🥀',c:'brute',cor:1,t:'Un blé brûlé de l\'intérieur, sans flamme. Il est tiède. Il ne devrait pas l\'être.'},
racines_maudites:{n:'Racines maudites',e:'🍂',c:'brute',cor:1,t:'Des racines grises, tirées vers l\'est comme si quelque chose les appelait.'},
graines_corrompues:{n:'Graines corrompues',e:'🌑',c:'brute',cor:1,t:'Des graines noires et lourdes. Elles palpitent, très légèrement, au creux de la main.'},
epi_cercle:{n:'Épi du cercle',e:'🔔',c:'brute',cor:1,t:'Un épi qui pousse là où rien ne devrait pousser. Ingrédient très rare : réservé aux métiers à venir.'},
cendre_ascendante:{n:'Cendre ascendante',e:'🌫️',c:'brute',cor:1,t:'Une cendre qui monte au lieu de tomber. Ingrédient très rare : réservé aux métiers à venir.'},
farine_cendree:{n:'Farine cendrée',e:'🥣',c:'transformee',t:'Une farine grise, grossière, mais qui nourrit. De quoi faire du pain.'},
farine_noircie:{n:'Farine noircie',e:'⚫',c:'transformee',cor:1,t:'Une farine sombre et tiède. Ingrédient spécial : les métiers à venir s\'en serviront aussi.'},
suc_maudit:{n:'Suc de racine maudite',e:'🧪',c:'transformee',cor:1,t:'Un suc épais, amer et froid. Ingrédient spécial : les métiers à venir s\'en serviront aussi.'},
semence_purifiee:{n:'Semence purifiée',e:'💠',c:'transformee',t:'Une graine nettoyée de sa corruption. Ingrédient spécial : l\'espoir de futures récoltes.'},
/* Étape I3 : une ressource ordinaire rare (voie du Gardien) et deux ressources corrompues (voie du Veilleur, lieux réservés du Cercle). Identifiants nouveaux ; cor:1 = corrompue (isCor). */
graines_vives:{n:'Graines vives',e:'🌻',c:'brute',t:'Des graines pleines et lourdes, encore vivantes. Seul un Gardien des semences sait où les trouver.'},
morille_noire:{n:'Morille noire',e:'🍄',c:'brute',cor:1,t:'Une morille sombre qui sort de la cendre tiède du cercle. Elle sent le pain brûlé. Ne la mange pas crue.'},
plume_figee:{n:'Plume figée',e:'🪶',c:'brute',cor:1,t:'Une plume noire que le vent ne bouge pas. Elle est froide comme un os, et pèse plus qu\'elle ne devrait.'}};
const RSX={ble:{n:LOOT.c[0],e:LOOT.c[1],c:'brute',ext:1},pomme:{n:LOOT.v[0],e:LOOT.v[1],c:'brute',ext:1}};
const OUTILS={
faucille_rud:{n:'Faucille rudimentaire',e:'🌙',k:'faucille',q:1,t:'Un croissant de racine durcie au feu, lié de fibres. Ça coupe mal, mais ça coupe.'},
faucille_ren:{n:'Faucille renforcée',e:'🌙',k:'faucille',q:2,t:'Lame de fer, manche gainé de cuir épais : elle tranche les tiges les plus coriaces.'},
faucille_anc:{n:'Faucille ancienne',e:'🌙',k:'faucille',q:3,t:"Une lame très vieille, plus dure que le fer. La cendre n'y adhère pas."}};
/* Lieux de récolte du Cultivateur. Chaque lieu est un biome ou une case RÉELLE de la carte (contrôlé par metCheck) ; la difficulté suit la zone (ZL, data/monsters.js) :
   village (créatures 1-5) · champs (5-10) · forêt (10-15) · montagne (15-20) · Cercle de blé mort (5,1) et Cœur du cercle (9,5) : lieux fixes de l'histoire, déjà dans data/world.js (PSET).
   ul : niveau du héros (et quête) exigés par la dangerosité du lieu. o / oq : type d'outil et niveau d'outil minimal (OUTILS[..].q). d : secondes de jeu. */
const RECOLTES=[
{id:'friche_herbes',n:'Herbes des friches',e:'🌱',b:'v',mt:'cult',lv:1,d:300,r:[['herbes_sauvages',2,3]],xp:4,t:'Les pâtures de Cendrebourg ne nourrissent plus personne, mais les herbes y reviennent.'},
{id:'champ_glanage',n:'Glanage des champs',e:'🪢',b:'c',mt:'cult',lv:1,d:300,r:[['fibres',2,3],['graines_seches',1,2]],xp:5,t:'On glane à la main ce que la cendre a laissé : tiges sèches, graines racornies.'},
{id:'friche_racines',n:'Racines des friches',e:'🥔',b:'v',mt:'cult',lv:2,d:420,r:[['racines_anciennes',1,2]],xp:7,t:'Sous la cendre, des racines très anciennes. Il faut creuser, et ne pas se poser de questions.'},
{id:'champ_moisson',n:'Moisson du blé cendré',e:'🌾',b:'c',mt:'cult',lv:3,o:'faucille',oq:1,d:480,r:[['ble_cendre',2,4]],xp:10,t:'Le blé gris plie sous la cendre. Il faut une faucille pour le couper net.'},
{id:'friche_plantes',n:'Plantes des friches',e:'🍃',b:'v',mt:'cult',lv:6,d:540,r:[['plantes_med',1,3],['herbes_sauvages',1,2]],xp:16,t:'Des plantes qui soignent encore, pour qui sait les reconnaître.'},
{id:'foret_sous_bois',n:'Sous-bois de Morvane',e:'🌿',b:'f',mt:'cult',lv:8,o:'faucille',oq:1,d:600,r:[['herbe_sombre',1,2],['plantes_med',1,2],['racines_anciennes',1,2]],xp:22,ul:{lv:8},t:'Sous les troncs noueux, la terre est moins morte. Il faut trancher les ronces pour l\'atteindre.'},
{id:'foret_clairiere',n:'Fleurs des clairières',e:'🌸',b:'f',mt:'cult',lv:11,o:'faucille',oq:1,d:720,r:[['fleur_cendre',1,2]],xp:32,ul:{lv:9},t:'Dans les trouées de lumière pâle, une fleur rare s\'ouvre dans la cendre.'},
{id:'cercle_bord',n:'Bord du cercle de blé mort',e:'🌾',b:'c',k:'5,1',mt:'cult',lv:13,o:'faucille',oq:1,d:720,r:[['ble',1,1]],xp:36,ul:{lv:8},t:'Au bord du cercle, quelques épis vivent encore. Les cueillir demande de la patience.'},
{id:'foret_fourres',n:'Fourrés épineux',e:'🌲',b:'f',mt:'cult',lv:16,o:'faucille',oq:2,d:900,r:[['fleur_cendre',2,3],['plantes_med',2,3]],xp:48,ul:{lv:11},t:'Des épines serrées que seule une lame solide traverse. Au cœur, les plantes les plus riches.'},
{id:'mont_alpage',n:'Alpages dévastés',e:'⛰️',b:'m',mt:'cult',lv:18,o:'faucille',oq:2,d:900,r:[['plantes_med',2,3],['racines_anciennes',2,3]],xp:52,ul:{lv:13},t:'Des pâtures d\'altitude brûlées par le vent. Ce qui y survit est dur comme la pierre.'},
{id:'cercle_ble_noir',n:'Blé noirci du cercle',e:'🥀',b:'c',k:'5,1',mt:'cult',lv:21,o:'faucille',oq:3,d:900,r:[['ble_noirci',2,3]],xp:58,ul:{lv:12},t:'Au centre du cercle, le blé est noir, tiède et lisse. Seule une lame ancienne le tranche.'},
{id:'cercle_racines',n:'Racines du cercle',e:'🍂',b:'c',k:'5,1',mt:'cult',lv:23,o:'faucille',oq:3,d:900,r:[['racines_maudites',1,2]],xp:66,ul:{lv:12},t:'Sous la cendre du cercle, des racines grises tirent vers l\'est. On les arrache, elles résistent.'},
{id:'cercle_graines',n:'Graines du cercle',e:'🌑',b:'c',k:'5,1',mt:'cult',lv:25,o:'faucille',oq:3,d:1080,r:[['graines_corrompues',1,2]],xp:74,ul:{lv:13},t:'La terre nue du cercle cache des graines noires. Elles ne devraient pas exister.'},
{id:'coeur_epi',n:'Épi du cœur du cercle',e:'🔔',b:'c',k:'9,5',mt:'cult',lv:26,o:'faucille',oq:3,d:1200,r:[['epi_cercle',1,1]],xp:80,ul:{q:'m3',lv:14},t:'Au cœur du cercle, un seul épi pousse, au rythme d\'un battement lointain.'},
{id:'coeur_cendre',n:'Cendre du cœur du cercle',e:'🌫️',b:'c',k:'9,5',mt:'cult',lv:29,o:'faucille',oq:3,d:1200,r:[['cendre_ascendante',1,1]],xp:92,ul:{q:'m3',lv:14},t:'La cendre monte des fentes de la dalle. On la recueille avec une lame que rien ne ternit.'},
/* Étape I3 : lieux réservés au Veilleur de la corruption, sur le Cercle de blé mort (case fixe de l'histoire déjà utilisée). Le Cercle mêle ressources corrompues et ordinaires : chaque ressource déclare sa propre nature (cor). */
{id:'cercle_lisiere',n:'Lisière noircie du cercle',e:'🍄',b:'c',k:'5,1',mt:'cult',lv:15,o:'faucille',oq:1,d:720,r:[['morille_noire',1,2],['plantes_med',1,1]],xp:36,ul:{lv:10},sp:'veilleur',t:'Là où le blé noircit, des morilles sombres sortent de la cendre tiède. Tu sais lesquelles couper, et lesquelles laisser.'},
{id:'cercle_plumes',n:'Plumes figées du cercle',e:'🪶',b:'c',k:'5,1',mt:'cult',lv:19,o:'faucille',oq:2,d:900,r:[['plume_figee',1,2],['herbes_sauvages',1,2]],xp:54,ul:{lv:12},sp:'veilleur',t:'Des corbeaux immobiles veillent autour du cercle. Leurs plumes ne tombent pas : elles se détachent, froides et lourdes, quand on s\'approche.'}];
/* Étape I3.2 : TOUTE récolte sans « k » est placée sur des cases précises (RCASES) : une case qui n'est dans aucune liste ne propose rien. Cases réelles de la carte (32 × 32), vérifiées par metCheck().
   Village : le centre (dont la case de départ 3,3) reste vide, seules les lisières donnent quelque chose. Champs : autour des fermes abandonnées (10,3 · 11,9 · 6,12 · 18,27 · 7,30), le glanage et la moisson
   ne se trouvent pas sur les mêmes cases, et les cases voisines (10,4 · 11,10 · 6,13…) ne proposent rien. Forêt : le sous-bois près des ermitages et des camps, les fleurs seulement dans les clairières
   (10,9 · 15,17), les fourrés seulement autour des repaires (21,14 · 21,19 · 17,24) ; 10,10 cumule clairière et sous-bois. Montagne : les alpages seulement autour des cairns
   (14,4 · 30,5 · 27,7 · 24,12 · 29,20 · 26,21), le reste de la montagne ne propose rien. */
const RCASES={
friche_herbes:{w:'Pâtures de Cendrebourg',ks:['3,0','2,1','1,3','4,4']},
friche_racines:{w:'Friches de Cendrebourg',ks:['3,0','4,3','3,5']},
friche_plantes:{w:'Jardins en friche de Cendrebourg',ks:['1,3','4,3']},
champ_glanage:{w:'Champs des fermes abandonnées',ks:['10,3','9,3','11,9','11,8','6,12','5,12','18,27','17,27','7,30','7,29']},
champ_moisson:{w:'Blés des fermes abandonnées',ks:['10,3','10,2','11,9','12,9','6,12','7,12','18,27','18,28','7,30','6,30']},
foret_sous_bois:{w:'Sous-bois de Morvane',ks:['4,10','5,9','5,10','9,10','10,10','9,16','11,16','7,20','9,20','11,23','10,24']},
foret_clairiere:{w:'Clairières de la forêt',ks:['10,8','9,9','10,9','10,10','15,16','14,17','15,17']},
foret_fourres:{w:'Fourrés près des repaires',ks:['21,13','20,14','21,14','22,14','21,15','21,18','20,19','21,19','22,19','21,20','17,24','16,24','18,24','17,25']},
mont_alpage:{w:'Alpages près des cairns',ks:['14,3','13,4','14,4','15,4','14,5','30,4','29,5','30,5','31,5','30,6','27,6','26,7','27,7','28,7','27,8','24,11','24,12','25,12','29,19','28,20','29,20','30,20','29,21','26,20','25,21','26,21','27,21']}};
const ATYPE={cuir:'atelier de cuir',etabli:'établi d\'outillage',cuisine:'four et une meule'};
const ATELIERS=[
{id:'village',n:'Atelier du village',e:'🔨',b:'v',types:['cuir','etabli','cuisine'],t:"Un établi poisseux, des cuves de tannin, des crochets rouillés. Au fond, une meule ébréchée et un four à pain encore tiède : le vieil atelier de Cendrebourg sert encore à qui sait s'en servir."}];
