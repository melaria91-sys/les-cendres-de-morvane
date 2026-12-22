/* Données : emplacements d'équipement et objets (dropés par les monstres). s = bonus de stats ; r = rareté (index de RAR : 0 Commun … 4 Légendaire) ; src = monstre qui le lâche ; ch = chance.
   Étape H : un objet a une IDENTITÉ par emplacement (casque : Vitalité / Armure · plastron : Armure / Vitalité · bottes : Esquive / Dextérité · gants : Précision / Force-Dextérité · cape : Critique / Esquive · ceinture : Puissance physique / Vitalité),
   et un BUDGET de points (BW × bonus, plage BUD[rareté]) : une rareté plus haute = budget plus grand, jamais « meilleur partout » (la Couronne n'a plus d'armure : elle est offensive). Rareté et zone vont ensemble (village : Commun, champs : Peu commun,
   forêt / montagne : Rare et Épique). Un objet fabriqué a des bonus fixes (aucun tirage au hasard). tests/equip.test.js contrôle clés, budget et plafonds. */
const SLOTS=[['head','Casque','⛑️'],['cape','Cape','🧥'],['chest','Plastron','🦺'],['belt','Ceinture','🥋'],['hands','Gants','🧤'],['feet','Bottes','🥾']];
const STAT={f:'Force',d:'Dextérité',a:'Armure',hp:'Vitalité',pmb:'PM',pp:'Puissance physique',crit:'Coup critique',critd:'Dégâts critiques',prec:'Précision',esq:'Esquive'};
/* Bonus affichés en % (les autres sont des points). hp = PV maximum (1 point de Vitalité = 1 PV) ; a en demi-points (affiché /2, voir game/player.js). */
const PCT={pp:1,crit:1,critd:1,prec:1,esq:1};
/* Budget : valeur en points de chaque bonus (BW) et plage autorisée par rareté (BUD[r] = [min, max]), pour construire des objets comparables ; contrôlé par tests/equip.test.js. */
const BW={f:3,d:3,a:3,hp:.25,pmb:6,pp:1,crit:.6,critd:.15,prec:.8,esq:.8},BUD=[[3,8],[5,11],[8,14],[11,18],[24,32]];
const CONS={'Pain rassis':20,'Ragoût du voyageur':40,'Pain de survivant':30,'Préparation médicinale simple':35,'Baume de cendre':45,'Galette du semeur':35,'Potée du gardien':42,'Infusion de morilles':40,'Pain noir':45,'Onguent du veilleur':50};   /* PV rendus. Les trois premiers du Cultivateur : cuisine (data/recettes.js), volontairement proches du ragoût (40). Étape I3 : plats des deux spécialisations, jamais au-delà de 2,5 × un pain rassis (50) ;
   la voie du Gardien en rend 2 portions par préparation, celle du Veilleur 1 plat plus puissant mais plus coûteux en ingrédients corrompus */
const ITEMS=[
/* Commun : butin du village et premiers objets de quête / d'artisanat. */
{id:'ceinture_plumes',n:'Ceinture de plumes noires',e:'🥋',slot:'belt',r:0,s:{d:1,pp:2,hp:4},src:'Corbeau',ch:.35},
{id:'bottes_rongees',n:'Bottes rongées',e:'🥾',slot:'feet',r:0,s:{a:1,esq:2},src:'Rat',ch:.35},
{id:'plastron_cuir',n:'Plastron de cuir tanné',e:'🦺',slot:'chest',r:0,s:{a:2,hp:8},src:'Vagabond',ch:.25},
{id:'gants_fer',n:'Gantelets de fer rouillé',e:'🧤',slot:'hands',r:0,s:{f:1,prec:3},src:'Vagabond',ch:.2},
{id:'tablier_auberge',n:"Tablier d'aubergiste",e:'🥋',slot:'belt',r:0,s:{a:1,hp:6,pp:2}},
/* Peu commun : champs (butin et quêtes du village). */
{id:'cape_loup',n:'Cape de peaux de rats',e:'🧥',slot:'cape',r:1,s:{d:1,crit:3,esq:2},src:'Gros rat',ch:.3},
{id:'casque_tournesol',n:'Couronne de tournesol',e:'⛑️',slot:'head',r:1,s:{d:1,a:1,hp:10},src:'Tournesol',ch:.3},
{id:'ceinture_chaines',n:'Ceinture de lianes',e:'🥋',slot:'belt',r:1,s:{f:1,pp:3,hp:6,esq:2},src:'Vigne sauvage',ch:.3},
{id:'gants_fermier',n:'Gants du fermier',e:'🧤',slot:'hands',r:1,s:{f:1,d:1,hp:6,prec:2}},
{id:'gilet_maire',n:'Gilet du maire',e:'🦺',slot:'chest',r:1,s:{a:1,hp:14,esq:3}},
{id:'capuchon_hesper',n:"Capuchon d'Hesper",e:'⛑️',slot:'head',r:1,s:{d:1,hp:10,prec:2}},
/* Rare : forêt et montagne. */
{id:'gants_soie',n:'Gants de soie noire',e:'🧤',slot:'hands',r:2,s:{d:2,prec:4,crit:2},src:'Araignée',ch:.3},
{id:'casque_os',n:'Heaume de nain',e:'⛑️',slot:'head',r:2,s:{a:2,hp:16},src:'Nain rebelle',ch:.3},
/* Épique : forêt, montagne, boss et quêtes avancées. */
{id:'bottes_plumes',n:'Bottes de sanglier',e:'🥾',slot:'feet',r:3,s:{d:1,esq:4,pmb:1},src:'Sanglier',ch:.25},
{id:'cape_lueurs',n:'Cape de lueurs',e:'🧥',slot:'cape',r:3,s:{d:2,crit:6,critd:15},src:'Feu follet',ch:.2},
{id:'plastron_pierre',n:'Plastron de pierre',e:'🦺',slot:'chest',r:3,s:{a:3,hp:12},src:'Golem de pierre',ch:.2},
{id:'cape_ours',n:"Cape de fourrure d'ours",e:'🧥',slot:'cape',r:3,s:{a:2,hp:16,crit:3},src:'Ours des neiges',ch:.2},
{id:'racine_gardien',n:'Talisman du Nœud',e:'🌿',slot:'belt',r:3,s:{a:1,hp:12,pp:3,esq:3}},
{id:'cape_corbeau',n:'Cape du Nid cendreux',e:'🧥',slot:'cape',r:3,s:{d:1,crit:6,critd:20,prec:4}},
{id:'plume_mere',n:'Broche de la Mère cendreuse',e:'🪶',slot:'cape',r:3,s:{d:1,crit:5,critd:5,prec:3,esq:3}},
{id:'basalte_veilleur',n:'Garde-bras du veilleur',e:'🪨',slot:'hands',r:3,s:{f:1,a:2,hp:8,prec:2}},
{id:'cristal_ancien',n:'Sceau du Souffle Blanc',e:'❄️',slot:'belt',r:3,s:{d:1,a:1,hp:10,pp:3,esq:2}},
{id:'chapeau_epouvantail',n:"Chapeau de l'Épouvantail",e:'🎩',slot:'head',r:3,s:{d:2,a:1,hp:8,prec:4,crit:3}},
{id:'cape_paille',n:'Cape de paille ardente',e:'🧥',slot:'cape',r:3,s:{f:1,a:1,hp:10,crit:4,critd:15}},
{id:'battant_cloche',n:'Battant de la cloche muette',e:'🔔',slot:'belt',r:3,s:{f:1,d:1,a:1,hp:10,pp:5}},
/* Légendaire : offensive, sans armure (un choix, pas une pièce « meilleure partout »). */
{id:'couronne',n:'Couronne des Cendres',e:'⛑️',slot:'head',r:4,s:{f:2,d:2,hp:10,pp:6,crit:6,critd:25,prec:3},ch:0},
/* Objets fabriqués (artisanat du cuir, data/recettes.js) : ni `src` ni `ch`, donc jamais lâchés en combat, seulement fabriqués. Cuir = armure légère : PV, armure et un peu d'Esquive,
   pour les deux classes ; volontairement un cran sous les meilleurs butins de chaque emplacement : une alternative fiable, pas une pièce qui les rend inutiles. */
{id:'ceinture_cuir',n:'Ceinture de cuir',e:'🥋',slot:'belt',r:0,s:{a:1,hp:6,esq:1}},
{id:'gants_cuir',n:'Gants de cuir souple',e:'🧤',slot:'hands',r:0,s:{d:1,a:1,hp:3,prec:1}},
{id:'bottes_cuir',n:'Bottes de cuir',e:'🥾',slot:'feet',r:0,s:{a:1,hp:4,esq:3}},
{id:'capuchon_cuir',n:'Capuchon de cuir',e:'🧢',slot:'head',r:1,s:{a:1,hp:10,esq:2}},
{id:'cuirasse_cuir',n:'Cuirasse de cuir épais',e:'🦺',slot:'chest',r:2,s:{a:3,hp:9,pp:1,esq:2}},
{id:'cape_pisteur',n:'Manteau du pisteur',e:'🧥',slot:'cape',r:3,s:{d:1,a:1,hp:10,esq:4}},
/* Équipement peu commun du marchand : alternatives de progression, en dessous des récompenses de quête du même emplacement. */
{id:'cape_marcheur',n:'Cape de marcheur',e:'🧥',slot:'cape',r:1,s:{d:1,esq:3,hp:3}},
{id:'gilet_matelasse',n:'Gilet matelassé',e:'🦺',slot:'chest',r:1,s:{a:2,hp:6,esq:1}}];
