/* Données : biomes, textes d'ambiance, centres des zones de la carte. */
const B={v:{n:'Village',c:'#5e3d2a',e:'🏚️'},m:{n:'Montagne',c:'#44444f',e:'⛰️'},f:{n:'Forêt',c:'#1c3322',e:'🌲'},c:{n:'Champs',c:'#5e5a26',e:'🌾'}};
const AMB={v:['Les volets se ferment sur ton passage.','Une cloche sonne au loin, un seul coup.'],m:['Le vent hurle entre les crêtes.','Des os blanchis jonchent la pente.'],f:['Les arbres se referment derrière toi.','Quelque chose t\'observe depuis les branches.'],c:['Le blé est gris, couvert de cendre.','Un épouvantail penche, le regard vide.']};
const cen=[['v',3,3,1.7],['f',7,9,4],['f',10,21,7],['f',23,24,6],['f',18,14,4.5],['m',25,6,7],['m',28,18,4.5],['m',14,4,4.5]],START=[3,3];
const D={v:'Cendrebourg : quelques toits, des volets clos. Une lumière vacille à l\'auberge.',f:'La forêt de Morvane : des troncs noueux se referment sur le sentier. Le silence est trop parfait.',m:'Les Pics de Cendre : le vent siffle entre les roches, des ossements blanchis jalonnent la piste.',c:'Des champs grisâtres couverts de cendre. Un épouvantail penche la tête vers toi.'};
const CN=['Cendrebourg','Bois des Murmures','Forêt de Morvane','Forêt des Corbeaux','Bois des Loups','Pics de Cendre','Crocs du Nord','Mont Désolé'];
B.w={n:'Eau',c:'#1f4160',e:'🌊'};
