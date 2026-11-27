/* Données : donjons (DJ) et monstres propres aux donjons (DMON, même format que MON : voir data/monsters.js).
   DJ[id] = {n nom, nm nom de l'entrée sur la carte, e emoji, b biome de l'entrée, l niveau conseillé, sc décor de combat ('d' = souterrain), t texte d'entrée,
   rooms : [{n, e, t, en : [[nom du monstre, niveau], …], rest : 1 (autel de repos une fois après la salle), rw : butin de la salle}], boss : {n, e, t, en},
   rw : récompense de la première victoire sur le boss, rw2 : récompense des suivantes}. Récompense : {x:XP, r:[[ressource,emoji,qté]], i:[id d'objets], ch:chance des objets}.
   Le monstre d'une salle est cherché dans DMON puis dans MON (dgMon). Comportement 'boss' : voir eTurn (combat.js). */
const DMON={
'Épouvantail':['Épouvantail','🎃',26,1,5,9,{pm:3,s:1.2,dr:'scare',au:'#e8803a',ar:.8,fx:[['brn',3,3,.4]],ab:'Brûle (3 tours) : chaque coup embrase un peu plus la paille.',t:'Un mannequin de paille et de sacs, animé par la cendre.'}],
"L'Épouvantail des Cendres":["L'Épouvantail des Cendres",'🎃',85,2,6,10,{pm:2,s:1.75,dr:'scare',au:'#ff8a30',ar:1,bs:1,sp:'boss',fx:[['brn',3,3,.5]],ab:'Appelle des corbeaux. Sous 50 % de PV : Brasier (zone de 3 cases, annoncé un tour avant : éloigne-toi !).',t:'Un géant de paille et de braise, cloué sur sa croix, qui règne sur le moulin.'}]};
const DJ={
moulin:{n:'Souterrains du Moulin',nm:'Moulin de la Cendre',e:'🏚️',b:'c',l:8,sc:'d',t:"Les ailes du moulin tournent sans vent. Sous la meule, un escalier s'enfonce dans le noir.",
rooms:[
{n:'Le grenier',e:'🌾',t:"Des sacs éventrés, des grains partout. Des dizaines d'yeux brillent dans l'ombre.",en:[['Gros rat',6],['Gros rat',6],['Rat',6]],rw:{r:[['Épi de blé','🌾',2]]}},
{n:'La serre aux graines',e:'🌻',t:"Des tournesols géants se tournent vers toi sans qu'aucune lumière n'entre.",en:[['Tournesol',7],['Tournesol',7],['Vigne sauvage',7]],rest:1},
{n:'La cave aux racines',e:'🍇',t:"Des racines parcourent les murs comme des veines. Quelque chose bouge dans le sol.",en:[['Vigne sauvage',8],['Gros rat',8],['Gros rat',8]],rw:{r:[['Herbe sombre','🌿',2]]}},
{n:'La salle des épouvantails',e:'🎃',t:"Des épouvantails alignés contre le mur. Les corbeaux se taisent. Puis les têtes se tournent vers toi.",en:[['Épouvantail',8],['Épouvantail',8],['Corbeau',8]],rest:1}],
boss:{n:'La meule noire',e:'👑',t:"Au centre, sous la meule fendue, une silhouette en croix brûle sans se consumer.",en:[["L'Épouvantail des Cendres",10]]},
rw:{x:260,r:[['Épi de blé','🌾',5]],i:['chapeau_epouvantail','cape_paille']},rw2:{x:120,r:[['Épi de blé','🌾',3]],i:['chapeau_epouvantail','cape_paille'],ch:.2}}};
