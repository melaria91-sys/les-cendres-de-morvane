/* Données : plan de Cendrebourg (chantier C, V1 puis V2). PURE DONNÉE : aucune règle de jeu ici, rien n'est sauvegardé.
   Lu par src/ui/village.js (onglet « Village » du grimoire, rendu « ui » seulement) et par src/world/atlas-village.js (dessin, avec les outils de l'Atlas).
   Repères du village de la carte d'exploration : 13 cases, départ en 3,3 ; l'auberge est la seule maison éclairée (LOOK.aub) ; le clocher fissuré est au sud-est de l'auberge (LOOK.tower).
   Natures d'un lieu (k) :
     act  = ouvre une interaction du village qui EXISTE déjà (voir villageTap dans ui/village.js)
     pnj  = comme « act », mais seulement une fois le PNJ rencontré (QM) ; avant, la maison reste un simple décor (aucune étiquette, aucun toucher)
     rec  = comme « act », mais seulement quand une récolte est ouverte SUR LA CASE où se tient le héros (métier débloqué, RCASES) : les friches (menu de récolte d'origine, hvEntries)
     res  = emplacement réservé à un futur service : rien ne s'ouvre en V1 / V2
     deco = décor : jamais touchable
   a = action (auberge · atelier · gens · pnj · recolte) · np = PNJ lié (clé de QN) · n = nom affiché
   x,y = centre · w,h = taille (la zone tactile ET l'emprise du dessin ; au moins 56 unités pour un lieu touchable, soit ≥ 44 px sur un petit iPhone)
   t = type de dessin (atlas-village.js) · r = couleur du toit d'une maison décorative (indice de ATL_ROOF)
   T = textes du plan (cartouche, nord, légendes) : écrits par le calque SVG de ui/village.js, avec la police du grimoire. */
const VILLE={w:360,h:420,L:[
 {id:'place',n:'Place du village',k:'act',a:'gens',np:'aldric',x:180,y:214,w:108,h:90,t:'place'},
 {id:'auberge',n:'Auberge',k:'act',a:'auberge',np:'maelle',x:278,y:184,w:92,h:80,t:'auberge'},
 {id:'atelier',n:'Atelier',k:'act',a:'atelier',x:82,y:192,w:92,h:78,t:'atelier'},
 {id:'herbo',n:'Herboriste',k:'pnj',a:'pnj',np:'hesper',x:84,y:104,w:88,h:68,t:'chaumiere'},
 {id:'clocher',n:'Clocher',k:'pnj',a:'pnj',np:'brun',x:282,y:308,w:92,h:92,t:'clocher'},
 {id:'patures',n:'Friches',k:'rec',a:'recolte',x:284,y:96,w:92,h:58,t:'patures'},
 {id:'guerisseuse',n:'Guérisseuse',k:'res',x:88,y:314,w:84,h:66,t:'reserve'},
 {id:'d1',k:'deco',x:50,y:270,w:40,h:36,t:'maison',r:1},
 {id:'d2',k:'deco',x:218,y:354,w:48,h:44,t:'maison',r:2},
 {id:'d3',k:'deco',x:216,y:132,w:40,h:40,t:'maison',r:0},
 {id:'d4',k:'deco',x:146,y:352,w:48,h:40,t:'ruine',r:1}
],T:[
 {t:'CENDREBOURG',x:180,y:33,c:'vil-title',s:17},
 {t:'N',x:38,y:45,c:'vil-n',s:9},
 {t:'Champs de cendre',x:338,y:250,c:'vil-cap',s:9.5,rot:90},
 {t:'Chemin du sud',x:196,y:394,c:'vil-cap',s:9.5}
]};
