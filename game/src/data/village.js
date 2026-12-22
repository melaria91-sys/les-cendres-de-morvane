/* Données : plan de Cendrebourg (chantier C, V1 puis V2). PURE DONNÉE : aucune règle de jeu ici, rien n'est sauvegardé.
   Lu par src/ui/village.js (onglet « Village » du grimoire, rendu « ui » seulement) et par src/world/atlas-village.js (dessin, avec les outils de l'Atlas).
   Repères du village de la carte d'exploration : 13 cases, départ en 3,3 ; l'auberge est la seule maison éclairée (LOOK.aub) ; le clocher fissuré est au sud-est de l'auberge (LOOK.tower).
   Natures d'un lieu (k) :
     act  = ouvre une interaction du village qui EXISTE déjà (voir villageTap dans ui/village.js)
     pnj  = comme « act », mais seulement une fois le PNJ rencontré (QM) ; avant, la maison reste un simple décor (aucune étiquette, aucun toucher)
     rec  = comme « act », mais seulement quand une récolte est ouverte SUR LA CASE où se tient le héros (métier débloqué, RCASES) : les friches (menu de récolte d'origine, hvEntries)
     res  = emplacement réservé à un futur service : rien ne s'ouvre en V1 / V2
     deco = décor : jamais touchable
   a = action (auberge · atelier · gens · pnj · recolte · commandes) · np = PNJ lié (clé de QN) · n = nom affiché
   x,y = centre · w,h = taille (la zone tactile ET l'emprise du dessin ; au moins 56 unités pour un lieu touchable, soit ≥ 44 px sur un petit iPhone)
   t = type de dessin (atlas-village.js) · r = couleur du toit d'une maison décorative (indice de ATL_ROOF)
   T = textes du plan (cartouche, nord, légendes) : écrits par le calque SVG de ui/village.js, avec la police du grimoire. */
const VILLE={w:420,h:500,L:[
 {id:'place',n:'Place du village',k:'act',a:'gens',np:'aldric',x:210,y:245,w:108,h:90,t:'place'},
 {id:'commandes',n:'Commandes',k:'act',a:'commandes',x:175,y:350,w:64,h:64,t:'panneau'},
 {id:'auberge',n:'Auberge',k:'act',a:'auberge',np:'maelle',x:330,y:205,w:96,h:84,t:'auberge'},
 {id:'atelier',n:'Atelier',k:'act',a:'atelier',x:72,y:350,w:96,h:82,t:'atelier'},
 {id:'herbo',n:'Herboriste',k:'pnj',a:'pnj',np:'hesper',x:88,y:112,w:90,h:70,t:'chaumiere'},
 {id:'marchand',n:'Marchand',k:'act',a:'marchand',x:208,y:108,w:92,h:72,t:'echoppe'},
 {id:'clocher',n:'Clocher',k:'pnj',a:'pnj',np:'brun',x:330,y:382,w:92,h:120,t:'clocher'},
 {id:'patures',n:'Friches',k:'rec',a:'recolte',x:330,y:108,w:94,h:62,t:'patures'},
 {id:'pretesse',n:'Prêtresse',k:'res',x:200,y:454,w:84,h:66,t:'reserve'},
 {id:'d1',k:'deco',x:45,y:260,w:40,h:36,t:'maison',r:1},
 {id:'d2',k:'deco',x:260,y:455,w:48,h:44,t:'maison',r:2},
 {id:'d3',k:'deco',x:145,y:180,w:40,h:40,t:'maison',r:0},
 {id:'d4',k:'deco',x:125,y:448,w:48,h:40,t:'ruine',r:1}
],T:[
 {t:'CENDREBOURG',x:210,y:34,c:'vil-title',s:18},
 {t:'N',x:38,y:45,c:'vil-n',s:9},
 {t:'Champs de cendre',x:405,y:270,c:'vil-cap',s:9.5,rot:90},
 {t:'Chemin du sud',x:210,y:484,c:'vil-cap',s:9.5}
]};
