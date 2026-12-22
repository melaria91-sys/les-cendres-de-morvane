/* Donjons et créatures propres aux donjons.
   DJ[id] = {n, nm, e, b, l, sc, t, rooms:[{n,e,t,en,rest,rw,obn}], boss, rw, rw2}.
   Les niveaux restent dans les tranches de leur région ; la géométrie des rencontres est réglée par salle. */
const DMON={
'Épouvantail':['Épouvantail','🎃',26,1,5,9,{pm:3,s:1.2,dr:'scare',au:'#e8803a',ar:.8,fx:[['brn',3,3,.4]],ab:'Brûle (3 tours) : chaque coup embrase un peu plus la paille.',t:'Un mannequin de paille et de sacs, animé par la cendre.'}],
"L'Épouvantail des Cendres":["L'Épouvantail des Cendres",'🎃',85,2,6,10,{pm:2,s:1.75,dr:'scare',au:'#ff8a30',ar:1,bs:1,sp:'boss',fx:[['brn',3,3,.5]],ab:'Appelle des corbeaux. Sous 50 % de PV : Brasier (zone de 3 cases, annoncé un tour avant : éloigne-toi !).',t:'Un géant de paille et de braise, cloué sur sa croix, qui règne sur le moulin.'}],
'Racine animée':['Racine animée','🌿',34,2,5,8,{role:'corrupter',pm:2,k:'vine',au:'#668b42',fx:[['root',1,1,.45]],ab:'À deux cases, tente de t’immobiliser dans les racines.',t:'Une racine épaisse qui se retire sous la terre.'}],
'Veilleur de sève':['Veilleur de sève','🪲',38,1,6,9,{role:'protector',skill:'guard',pm:2,ar:1,au:'#5b9868',ab:'Protège une créature voisine.',t:'Un insecte cuirassé protège le nœud de la colonie.'}],
'Gardien du Nœud':['Gardien du Nœud','🌳',112,1,7,11,{role:'protector',skill:'guard',pm:2,s:1.8,ar:1,au:'#765d3d',bs:1,ab:'Protège les créatures proches ; ses racines entravent au contact.',t:'Le cœur noueux a poussé autour d’une ancienne borne du Val.'}],
'Corbeau cendreux':['Corbeau cendreux','🐦‍⬛',28,3,6,9,{role:'shooter',pm:4,fl:1,k:'seed',kt:1,au:'#756b88',fx:[['slow',1,1,.35]],ab:'Garde ses distances et ralentit parfois sa cible.',t:'Il pique depuis les branches sans quitter le couvert.'}],
'Chasseur des bois':['Chasseur des bois','🏹',42,3,6,10,{role:'shooter',pm:3,k:'seed',kt:1,au:'#796443',ab:'Recherche une ligne de tir et recule si on l’approche.',t:'Un voyageur disparu, guidé par les appels du nid.'}],
'Mère aux Yeux de Cendre':['Mère aux Yeux de Cendre','🪶',128,3,7,12,{role:'shooter',pm:3,s:1.7,fl:1,k:'orb',kt:1,au:'#80718e',sp:'blink',bs:1,fx:[['daze',1,1,.3]],ab:'Garde ses distances, attaque de loin puis se déplace brusquement.',t:'Un corbeau immense dont le regard est devenu mat comme la cendre.'}],
'Mineur altéré':['Mineur altéré','⛏️',42,1,6,10,{role:'fighter',pm:2,au:'#927b61',sp:'charge',ab:'Avance lentement et frappe au contact.',t:'Un ancien mineur qui défend encore sa galerie.'}],
'Golem fissuré':['Golem fissuré','🪨',62,1,7,11,{role:'protector',skill:'guard',pm:1,ar:2,au:'#87899b',sp:'slam',ab:'Protège un allié proche et frappe lourdement au contact.',t:'La poussière noire entre dans les fissures de la roche.'}],
'Contremaître de Basalte':['Contremaître de Basalte','🪨',152,1,8,13,{role:'protector',skill:'guard',pm:2,s:1.8,ar:2,au:'#6e7184',bs:1,fx:[['daze',1,1,.35]],ab:'Protège ses alliés, puis écrase au contact.',t:'Le dernier contremaître, figé dans son armure de basalte.'}],
'Bête des cols':['Bête des cols','🐐',48,1,7,11,{role:'fighter',pm:3,au:'#a89d8e',sp:'charge',ab:'Charge en ligne et repousse sa cible.',t:'Une bête des hauteurs rendue agressive par le froid.'}],
'Esprit de givre':['Esprit de givre','❄️',36,3,6,10,{role:'corrupter',pm:3,fl:1,k:'orb',dr:'wisp',au:'#8bd7df',fx:[['slow',1,2,.5]],ab:'Attaque de loin et ralentit pendant deux tours.',t:'Une lueur pâle née dans les cavernes froides.'}],
'Ancien du Givre':['Ancien du Givre','🧊',142,2,8,12,{role:'corrupter',pm:2,s:1.8,ar:1,au:'#86c8d4',bs:1,fx:[['slow',1,2,.5]],ab:'Ralentit le héros et l’oblige à choisir ses déplacements.',t:'Une silhouette prise dans la glace depuis les premières cendres.'}]
};
const DJ={
moulin:{n:'Souterrains du Moulin',nm:'Moulin de la Cendre',e:'🏚️',b:'c',l:9,sc:'d',t:"Les ailes du moulin tournent sans vent. Sous la meule, un escalier s'enfonce dans le noir.",
rooms:[
{n:'Le grenier',e:'🌾',t:"Des sacs éventrés, des grains partout. Des dizaines d'yeux brillent dans l'ombre.",en:[['Gros rat',7],['Gros rat',7],['Rat',7]],rw:{r:[['Épi de blé','🌾',2]]}},
{n:'La serre aux graines',e:'🌻',t:"Des tournesols géants se tournent vers toi sans qu'aucune lumière n'entre.",en:[['Tournesol',8],['Tournesol',8],['Vigne sauvage',8]],rest:1},
{n:'La cave aux racines',e:'🍇',t:"Des racines parcourent les murs comme des veines. Quelque chose bouge dans le sol.",en:[['Vigne sauvage',9],['Gros rat',9],['Gros rat',9]],rw:{r:[['Herbe sombre','🌿',2]]}},
{n:'La salle des épouvantails',e:'🎃',t:"Des épouvantails alignés contre le mur. Les corbeaux se taisent. Puis les têtes se tournent vers toi.",en:[['Épouvantail',9],['Épouvantail',9],['Corbeau',9]],rest:1}],
boss:{n:'La meule noire',e:'👑',t:"Au centre, sous la meule fendue, une silhouette en croix brûle sans se consumer.",en:[["L'Épouvantail des Cendres",11]]},
rw:{x:260,r:[['Épi de blé','🌾',5]],i:['chapeau_epouvantail','cape_paille']},rw2:{x:120,r:[['Épi de blé','🌾',3]],i:['chapeau_epouvantail','cape_paille'],ch:.2}},
racines:{n:'Sanctuaire des Racines',nm:'Sanctuaire des Racines',e:'🌳',b:'f',l:12,sc:'d',t:'Sous les arbres de la Forêt de Morvane, une borne ancienne est presque avalée par un réseau de racines.',rooms:[
{n:'Le seuil moussu',e:'🌱',t:'Des racines rampent sous la mousse et saisissent les bottes.',en:[['Racine animée',11],['Racine animée',11],['Araignée',11]],obn:5},
{n:'La galerie des veines',e:'🕸️',t:'Les racines forment des couloirs étroits où les araignées attendent.',en:[['Araignée',12],['Racine animée',12],['Racine animée',12]],obn:8},
{n:'La clairière captive',e:'🍃',t:'Les insectes cuirassés protègent les racines les plus anciennes.',en:[['Veilleur de sève',12],['Racine animée',12],['Araignée',12]],rest:1,obn:4},
{n:'La borne enfouie',e:'🪨',t:'La borne du Val apparaît au centre d’un enchevêtrement vivant.',en:[['Veilleur de sève',13],['Racine animée',13],['Racine animée',13]],obn:6}],
boss:{n:'Le Cœur noueux',e:'🌳',t:'Le Gardien s’est formé autour de la borne. Sa sève noire palpite au rythme de la cloche muette.',en:[['Gardien du Nœud',14],['Veilleur de sève',12],['Racine animée',12]]},rw:{x:340,r:[['Herbe sombre','🌿',4]],i:['ceinture_chaines','racine_gardien']},rw2:{x:150,r:[['Herbe sombre','🌿',2]],i:['racine_gardien'],ch:.2}},
nid:{n:'Nid des Corbeaux',nm:'Nid des Corbeaux',e:'🪶',b:'f',l:14,sc:'d',t:'Dans la Forêt des Corbeaux, des appels réguliers conduisent à un nid bâti sur les ruines d’un ancien poste de guet.',rooms:[
{n:'Le sentier des plumes',e:'🪶',t:'Les oiseaux guettent le sentier et se dispersent dès qu’on approche.',en:[['Corbeau cendreux',13],['Corbeau cendreux',13],['Araignée',13]],obn:4},
{n:'Les passerelles rompues',e:'🪵',t:'Les planches en hauteur ouvrent des lignes de tir au-dessus des débris.',en:[['Chasseur des bois',14],['Corbeau cendreux',14],['Corbeau cendreux',14]],obn:9},
{n:'Les nids bas',e:'🥚',t:'Les chasseurs défendent les nids pendant que les corbeaux harcèlent à distance.',en:[['Chasseur des bois',14],['Corbeau cendreux',14],['Chasseur des bois',14]],rest:1,obn:5},
{n:'Le vieux observatoire',e:'🔭',t:'Le dernier poste de guet est devenu un perchoir. Les tirs viennent de chaque ouverture.',en:[['Chasseur des bois',15],['Corbeau cendreux',15],['Corbeau cendreux',15]],obn:8}],
boss:{n:'La Mère aux Yeux de Cendre',e:'🪶',t:'L’oiseau colossal protège le nid et défend le poste de guet avec un corbeau cendreux.',en:[['Mère aux Yeux de Cendre',16],['Corbeau cendreux',14]]},rw:{x:390,r:[['Herbe sombre','🌿',4]],i:['cape_corbeau','plume_mere']},rw2:{x:170,r:[['Herbe sombre','🌿',2]],i:['plume_mere'],ch:.2}},
mine:{n:'Mine des Veilleurs',nm:'Mine des Veilleurs',e:'⛏️',b:'m',l:16,sc:'d',t:'Sous les Pics de Cendre, une mine condamnée porte encore les marques des mineurs de Torg.',rooms:[
{n:'La galerie fendue',e:'🪨',t:'Les parois éclatées rendent le passage difficile et les mineurs altérés défendent l’entrée.',en:[['Mineur altéré',15],['Mineur altéré',15],['Nain rebelle',15]],obn:9},
{n:'Le dépôt d’outils',e:'⛏️',t:'Des outils abandonnés forment des couverts au milieu de la galerie.',en:[['Mineur altéré',16],['Golem fissuré',16],['Nain rebelle',16]],obn:8},
{n:'Le filon instable',e:'💎',t:'La roche se détache par plaques autour du filon noir.',en:[['Golem fissuré',16],['Mineur altéré',16],['Golem de pierre',16]],rest:1,obn:5},
{n:'La salle de levage',e:'⚙️',t:'Les treuils bloqués séparent les mineurs des golems qui gardent la descente.',en:[['Golem fissuré',17],['Nain rebelle',17],['Mineur altéré',17]],obn:9}],
boss:{n:'La chambre de basalte',e:'🪨',t:'Le contremaître attend près du dernier treuil, protégé par un golem fissuré.',en:[['Contremaître de Basalte',18],['Golem fissuré',16]]},rw:{x:440,r:[['Minerai de fer','🪨',5]],i:['plastron_pierre','basalte_veilleur']},rw2:{x:190,r:[['Minerai de fer','🪨',2]],i:['basalte_veilleur'],ch:.2}},
givre:{n:'Cavernes du Souffle Blanc',nm:'Cavernes du Souffle Blanc',e:'❄️',b:'m',l:19,sc:'d',t:'Au Mont Désolé, un courant d’air glacé sort d’une caverne que les anciennes cartes ne mentionnent pas.',rooms:[
{n:'La bouche gelée',e:'❄️',t:'Le sol glacé ralentit les pas et les esprits attendent à l’entrée.',en:[['Esprit de givre',18],['Esprit de givre',18],['Ours des neiges',18]],obn:5},
{n:'La corniche du vent',e:'🌬️',t:'La corniche est étroite ; les bêtes des cols chargent le long des parois.',en:[['Bête des cols',19],['Esprit de givre',19],['Bête des cols',19]],obn:8},
{n:'Le lac souterrain',e:'🧊',t:'La glace craque autour du lac. Les esprits ralentissent ceux qui restent dans les passages.',en:[['Esprit de givre',19],['Esprit de givre',19],['Ours des neiges',19]],rest:1,obn:4},
{n:'La chambre du souffle',e:'🌫️',t:'Le vent traverse la salle en rafales et pousse les créatures vers les passages.',en:[['Bête des cols',20],['Esprit de givre',20],['Ours des neiges',20]],obn:7}],
boss:{n:'L’Ancien du Givre',e:'🧊',t:'Une silhouette sous la glace se lève lorsque le battant de la cloche résonne au loin.',en:[['Ancien du Givre',21],['Esprit de givre',19],['Ours des neiges',19]]},rw:{x:500,r:[['Minerai de fer','🪨',5]],i:['cape_ours','cristal_ancien']},rw2:{x:220,r:[['Minerai de fer','🪨',2]],i:['cristal_ancien'],ch:.2}}
};
