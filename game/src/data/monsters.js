/* Données : niveaux de zone et monstres.
   ZL[biome] = [niveau min, niveau max] des créatures de la zone (niveau tiré dans la fourchette, plafonné à niveau du héros + 2).
   MON[biome] = [nom, emoji, PV niv. 1, portée, dégâts min niv. 1, dégâts max niv. 1, options].
   options : pm = cases par tour (entier >= 0, 3 par défaut ; 0 = immobile : une « tourelle » que l'IA ne déplace jamais, ex. Tournesol, voulu), kt = 1 : « garde ses distances » (tireur agile : recule à portée maximale avant de tirer ;
   absent de tous les monstres actuels, voir combat/enemy-ai.js), c = coût en PA d'une attaque (3), s = taille du sprite, fl = vole, k = projectile (seed, vine, orb),
   dr = dessin spécial (wisp), au = couleur, t = description, ar = armure de base (réduit chaque coup reçu, croît avec le niveau), grp = famille (meute),
   fx = effets à chaque coup [[statut, valeur, tours, chance]] (statuts : voir STX dans combat/status.js), sp = comportement (run, pack, rage, charge, blink, warcry, slam), ab = texte de la capacité.
   Stats au niveau N (mstat, combat.js) : PV × (1 + MS.hp × (N-1)) × MS.hx, dégâts × (1 + MS.dmg × (N-1)) × MS.dx.
   Écart de niveau : au-delà de MS.slack niveaux au-dessus du héros, la créature est renforcée (g = écart - slack) : PV × (1 + MS.gh × g), dégâts × (1 + MS.gd × g).
   Le nom du monstre sert aussi de clé de butin (ITEMS.src). */
const ZL={v:[1,5],c:[5,10],f:[10,15],m:[15,20]};
const MS={hp:.025,dmg:.10,slack:2,gh:.20,gd:.15,hx:1.15,dx:.8};
const MON={
v:[['Corbeau','🐦‍⬛',14,1,4,8,{role:'shooter',pm:4,fl:1,au:'#8a78b0',sp:'run',fx:[['slow',1,1,1]],ab:'Picore (−1 PM) puis s\'enfuit hors de portée.',t:'Un charognard au plumage de suie, vif et mauvais.'}],
['Rat','🐀',14,1,4,8,{role:'fighter',pm:4,au:'#b08060',grp:'rat',sp:'pack',fx:[['psn',2,3,.4]],ab:'Morsure pestiférée (poison). Meute : +1 dégât par rat allié.',t:'Maigre et affamé, il mord tout ce qui bouge.'}],
['Vagabond','🥷',24,1,5,9,{role:'corrupter',au:'#9a9a80',fx:[['daze',2,1,.35]],ab:'Coup bas : 35 % de te faire perdre 2 PA.',t:'Un rôdeur en haillons, couteau au poing.'}]],
c:[['Gros rat','🐀',22,1,5,9,{role:'fighter',s:1.3,au:'#c8605a',grp:'rat',sp:'rage',fx:[['psn',2,3,.3]],ab:'Enragé sous 50 % de PV : +40 % de dégâts et +1 PM. Poison.',t:'Gonflé par les grains cendreux, il a perdu toute peur.'}],
['Tournesol','🌻',28,3,5,9,{role:'shooter',pm:0,k:'seed',au:'#e8b830',fx:[['weak',25,2,.5]],ab:'Immobile. Ses graines t\'éblouissent : −25 % de dégâts au prochain tour.',t:'Enraciné, il crache des graines brûlantes jusqu\'à trois cases.'}],
['Vigne sauvage','🍇',26,2,4,8,{role:'corrupter',pm:2,k:'vine',au:'#78aa50',fx:[['root',1,1,.6]],ab:'Ses lianes (60 %) t\'enracinent : aucun déplacement au prochain tour.',t:'Ses lianes fouettent à deux cases. Elle avance lentement.'}]],
f:[['Araignée','🕷️',22,1,5,9,{role:'corrupter',pm:4,au:'#a050a0',fx:[['psn',3,4,.55],['slow',1,1,.3]],ab:'Venin puissant (4 tours) et toile qui ralentit.',t:'Rapide, elle surgit des toiles tendues entre les troncs.'}],
['Sanglier','🐗',28,1,6,10,{role:'fighter',au:'#b06a40',sp:'charge',ab:'Charge en ligne (3-5 cases) : +50 % de dégâts et te repousse.',t:'Massif et furieux, il charge tête baissée.'}],
['Feu follet','🔥',16,3,5,9,{role:'shooter',fl:1,k:'orb',dr:'wisp',au:'#6ae8d8',sp:'blink',fx:[['brn',3,3,.5]],ab:'Brûle (3 tours). Après chaque tir, il réapparaît ailleurs.',t:'Une lueur bleue qui attire les voyageurs et les brûle de loin.'}]],
m:[['Golem de pierre','🗿',40,1,11,17,{role:'protector',skill:'guard',pm:2,c:6,s:1.3,au:'#9a9ab4',ar:1.5,sp:'slam',fx:[['daze',3,1,.4]],ab:'Armure de pierre. Protège un allié proche, puis écrase au contact.',t:'Lent et colossal : un seul coup par tour, mais dévastateur.'}],
['Nain rebelle','🧔',24,1,5,9,{role:'support',skill:'mend',au:'#d09450',ar:.8,sp:'warcry',ab:'Soigne un allié blessé ; sinon, son cri renforce les dégâts du groupe.',t:'Un mineur révolté qui soutient les siens.'}],
['Ours des neiges','🐻‍❄️',30,1,6,10,{role:'fighter',s:1.2,au:'#c4dcf0',fx:[['slow',1,1,.5],['daze',1,1,.5]],ab:'Givre : 50 % de te ralentir, 50 % de te faire perdre 1 PA.',t:'Blanc comme la tempête, il ne lâche jamais sa proie.'}]]};
