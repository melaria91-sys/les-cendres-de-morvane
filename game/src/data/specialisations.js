/* Voies héroïques. Les sorts sont des données de combat ; leurs effets restent traités par combat.js. */
const HERO_SPECS={
 archer_glace:{id:'archer_glace',cls:'a',n:'Maître des glaces',i:'❄️',t:'Contrôle des déplacements et préparation du terrain.',adv:'Entrave les ennemis et façonne les lignes de combat.',con:'Dégâts directs modestes.',lv:5,abilities:[
  {id:'frost_arrow',n:'Flèche de givre',i:'❄️',lv:5,pa:3,a:2,b:6,d:[5,8],target:'enemy',status:'slow',v:1,turns:1,element:'ice',t:'Inflige des dégâts et retire 1 PM pendant 1 tour.'},
  {id:'glacial_bind',n:'Entrave glaciale',i:'⛓️',lv:8,pa:4,a:2,b:5,d:[3,5],target:'enemy',status:'root',v:1,turns:1,element:'ice',t:'Inflige peu de dégâts et immobilise 1 tour.'},
  {id:'ice_patch',n:'Plaque gelée',i:'🧊',lv:11,pa:3,a:2,b:5,d:[0,0],target:'empty',place:'ice',turns:2,element:'ice',t:'Pose une case glissante. La première unité qui y entre perd 1 PM.'},
  {id:'ice_wall',n:'Mur de glace',i:'🧊',lv:14,pa:4,a:1,b:3,d:[0,0],target:'empty',place:'wall',turns:2,cd:3,element:'ice',t:'Bloque une case vide pendant 2 tours.'},
  {id:'snow_storm',n:'Tempête de neige',i:'🌨️',lv:17,pa:5,a:2,b:5,d:[3,5],target:'cell',area:1,status:'slow',v:1,turns:1,element:'ice',t:'Zone de rayon 1 : dégâts légers et −1 PM pendant 1 tour.'},
  {id:'crystal_prison',n:'Prison de cristal',i:'💎',lv:20,pa:6,a:2,b:5,d:[8,12],target:'enemy',status:'freeze',v:1,turns:1,cd:4,element:'ice',t:'Inflige des dégâts et gèle la cible 1 tour.'}
 ]},
 archer_feu:{id:'archer_feu',cls:'a',n:'Maître des flammes',i:'🔥',t:'Pression à distance, brûlure et contrôle de zones.',adv:'Dégâts persistants et zones dangereuses.',con:'Peu de protection et de contrôle direct.',lv:5,abilities:[
  {id:'fire_arrow',n:'Flèche incendiaire',i:'🏹',lv:5,pa:3,a:2,b:6,d:[6,9],target:'enemy',status:'brn',v:2,turns:2,element:'fire',t:'Inflige des dégâts et brûle 2 tours (2 dégâts par tour).'},
  {id:'fire_burst',n:'Explosion ardente',i:'💥',lv:8,pa:5,a:2,b:5,d:[5,8],target:'cell',area:1,status:'brn',v:1,turns:1,element:'fire',t:'Explosion de rayon 1 ; brûle 1 tour.'},
  {id:'burning_embers',n:'Braises piégées',i:'♨️',lv:11,pa:3,a:2,b:5,d:[0,0],target:'empty',place:'trap',trapDamage:4,status:'brn',v:2,turns:1,life:3,cd:3,element:'fire',t:'Piège : au premier passage, 4 dégâts et brûlure 1 tour. Dure 3 tours.'},
  {id:'explosive_arrow',n:'Flèche dispersante',i:'🧨',lv:14,pa:4,a:3,b:6,d:[5,7],target:'enemy',push:1,place:'embers',fieldDamage:2,life:1,element:'fire',t:'Inflige des dégâts, repousse d’une case et embrase la case quittée.'},
  {id:'fire_skin',n:'Peau de feu',i:'🔥',lv:17,pa:4,a:0,b:0,d:[0,0],target:'self',k:'self',status:'fireskin',v:3,turns:2,element:'fire',t:'Pendant 2 tours, riposte une fois par tour à un attaquant adjacent.'},
  {id:'meteor_rain',n:'Pluie de météores',i:'☄️',lv:20,pa:6,a:3,b:6,d:[8,12],target:'cell',area:1,status:'brn',v:2,turns:2,cd:4,element:'fire',t:'Zone de rayon 1 : dégâts et brûlure pendant 2 tours.'}
 ]},
 guerrier_lumiere:{id:'guerrier_lumiere',cls:'g',n:'Guerrier de la lumière',i:'☀️',t:'Protection, soins et soutien au contact.',adv:'Protège et soigne tout en restant au front.',con:'Moins de dégâts directs que le Maître des armes.',lv:5,abilities:[
  {id:'holy_strike',n:'Frappe radieuse',i:'⚔️',lv:5,pa:3,a:1,b:1,d:[7,10],target:'enemy',element:'holy',t:'Frappe sacrée ; bonus contre une cible brûlée.'},
  {id:'restoring_light',n:'Lumière réparatrice',i:'✨',lv:8,pa:4,a:0,b:0,d:[0,0],target:'self',k:'heal',heal:.2,use:1,element:'holy',t:'Rend 20 % des PV max, une fois par combat.'},
  {id:'light_shield',n:'Égide partagée',i:'🛡️',lv:11,pa:3,a:0,b:1,d:[0,0],target:'self',k:'self',shield:10,turns:2,element:'holy',t:'Accorde un bouclier de 10 points pendant 2 tours.'},
  {id:'dazzle',n:'Éclat aveuglant',i:'💡',lv:14,pa:4,a:1,b:1,d:[2,4],target:'cell',area:1,status:'weak',v:15,turns:1,element:'holy',t:'Zone de rayon 1 ; réduit de 15 % les dégâts infligés pendant 1 tour.'},
  {id:'celestial_judgment',n:'Poussée sacrée',i:'☀️',lv:17,pa:4,a:1,b:1,d:[5,7],target:'enemy',push:1,element:'holy',t:'Inflige des dégâts et repousse d’une case si elle est libre.'},
  {id:'sanctuary',n:'Sanctuaire',i:'🏵️',lv:20,pa:6,a:1,b:1,d:[0,0],target:'cell',area:1,place:'sanctuary',shield:5,turns:2,cd:4,element:'holy',t:'Zone de soutien pendant 2 tours ; confère 5 points de bouclier aux alliés présents.'}
 ]},
 guerrier_armes:{id:'guerrier_armes',cls:'g',n:'Maître des armes',i:'⚔️',t:'Mêlée offensive, brise-garde et déplacement rapproché.',adv:'Forte pression au contact et attaques de zone.',con:'Peu de portée et une défense limitée.',lv:5,abilities:[
  {id:'brutal_strike',n:'Frappe brutale',i:'🪓',lv:5,pa:4,a:1,b:1,d:[11,15],target:'enemy',element:'steel',t:'Coup puissant au corps à corps.'},
  {id:'guard_break',n:'Brise-garde',i:'🔨',lv:8,pa:3,a:1,b:1,d:[6,9],target:'enemy',status:'armorDown',v:2,turns:2,element:'steel',t:'Inflige des dégâts et réduit l’armure de 2 pendant 2 tours.'},
  {id:'chain_strike',n:'Crochet',i:'⛓️',lv:11,pa:3,a:1,b:2,d:[4,6],target:'enemy',pull:1,element:'steel',t:'Attire la cible d’une case si la case est libre.'},
  {id:'warcry',n:'Cri de guerre',i:'📣',lv:14,pa:3,a:0,b:0,d:[0,0],target:'self',k:'self',status:'warcry',v:15,turns:2,element:'steel',t:'Augmente de 15 % les dégâts infligés pendant 2 tours.'},
  {id:'whirlwind',n:'Tourbillon',i:'🌀',lv:17,pa:5,a:0,b:1,d:[7,10],target:'selfarea',k:'selfarea',area:1,element:'steel',t:'Frappe les ennemis adjacents.'},
  {id:'berserker_rage',n:'Exécution',i:'😡',lv:20,pa:6,a:1,b:1,d:[14,19],target:'enemy',cd:3,execute:.3,element:'steel',t:'Dégâts élevés ; +30 % si la cible a moins de 25 % de ses PV.'}
 ]},
 mage_runes:{id:'mage_runes',cls:'m',n:'Arcaniste des runes',i:'🔮',t:'Contrôle spatial, préparation et invocation.',adv:'Contrôle les déplacements et prépare des zones.',con:'Dégâts directs modestes et fragile au contact.',lv:5,abilities:[
  {id:'rune_mark',n:'Marque runique',i:'🔮',lv:5,pa:3,a:2,b:4,d:[3,5],target:'enemy',status:'mark',v:2,turns:1,element:'arcane',t:'La prochaine attaque alliée contre la cible gagne 2 dégâts.'},
  {id:'arcane_shift',n:'Déplacement arcanique',i:'✨',lv:8,pa:4,a:2,b:4,d:[2,4],target:'enemy',pull:1,element:'arcane',t:'Inflige des dégâts puis attire la cible d’une case si la case est libre.'},
  {id:'binding_glyph',n:'Glyphe entravant',i:'⌘',lv:11,pa:3,a:2,b:4,d:[0,0],target:'empty',place:'glyph',area:1,status:'slow',v:2,turns:1,life:2,element:'arcane',t:'Zone de rayon 1 pendant 2 tours ; ralentit de 2 PM la première unité qui y entre.'},
  {id:'spectral_guardian',n:'Gardien spectral',i:'👁️',lv:14,pa:5,a:1,b:3,d:[0,0],target:'empty',summon:{hp:1,turns:2,blocks:1},element:'arcane',t:'Invoque un gardien à 1 PV pendant 2 tours ; il bloque une case.'},
  {id:'rune_ward',n:'Sceau de protection',i:'🛡️',lv:17,pa:4,a:0,b:1,d:[0,0],target:'self',k:'self',shield:8,turns:2,element:'arcane',t:'Réduit les prochains dégâts de 8 pendant 2 tours.'},
  {id:'confinement_circle',n:'Cercle de confinement',i:'⭕',lv:20,pa:6,a:2,b:4,d:[0,0],target:'cell',area:1,status:'slow',v:2,turns:2,cd:4,element:'arcane',t:'Zone de rayon 1 ; ralentit de 2 PM pendant 2 tours.'}
 ]},
 mage_ashes:{id:'mage_ashes',cls:'m',n:'Tisseur de cendres',i:'🌑',t:'Poison, affaiblissement et zones persistantes.',adv:'Prépare des zones et affaiblit les ennemis.',con:'Dégâts immédiats plus faibles que ceux de l’Archer de feu.',lv:5,abilities:[
  {id:'ash_needle',n:'Aiguille de cendre',i:'☠️',lv:5,pa:3,a:2,b:5,d:[4,6],target:'enemy',status:'psn',v:1,turns:2,element:'poison',t:'Inflige des dégâts et empoisonne 2 tours (1 dégât par tour).'},
  {id:'corrosive_mist',n:'Brume corrosive',i:'🌫️',lv:8,pa:4,a:2,b:4,d:[2,2],target:'cell',area:1,status:'armorDown',v:1,turns:2,element:'poison',t:'Zone de rayon 1 ; réduit l’armure de 1 pendant 2 tours.'},
  {id:'cinder_rift',n:'Fissure ardente',i:'🔥',lv:11,pa:4,a:1,b:4,d:[2,2],target:'empty',line:3,place:'embers',fieldDamage:2,status:'brn',v:1,turns:1,life:2,element:'fire',t:'Trace une ligne brûlante de 3 cases pendant 2 tours.'},
  {id:'shadow_exchange',n:'Échange d’ombre',i:'🌑',lv:14,pa:4,a:1,b:4,d:[0,0],target:'enemy',swap:1,element:'arcane',t:'Échange ta position avec celle de la cible si les deux cases sont libres.'},
  {id:'ember_servant',n:'Serviteur de braise',i:'🔥',lv:17,pa:5,a:1,b:3,d:[0,0],target:'empty',summon:{hp:8,turns:2,damage:3,range:1},element:'fire',t:'Invoque un serviteur à 8 PV pendant 2 tours ; il frappe au contact.'},
  {id:'veiled_furnace',n:'Fournaise voilée',i:'♨️',lv:20,pa:6,a:2,b:5,d:[3,3],target:'cell',area:1,place:'firezone',fieldDamage:3,status:'brn',v:1,turns:1,life:2,cd:4,element:'fire',t:'Zone de rayon 1 pendant 2 tours ; inflige 3 dégâts au début du tour ennemi.'}
 ]}
};
const heroSpecList=cls=>Object.values(HERO_SPECS).filter(s=>s.cls==(cls||P&&P.cls));
const heroSpecById=id=>HERO_SPECS[id]||null;
