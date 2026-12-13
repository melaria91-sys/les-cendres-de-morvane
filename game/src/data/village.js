/* Données : plan de Cendrebourg (chantier C, V1). PURE DONNÉE : aucune règle de jeu ici, rien n'est sauvegardé.
   Lu par src/ui/village.js (onglet « Village » du grimoire, rendu « ui » seulement).
   Repères du village de la carte d'exploration : 13 cases, départ en 3,3 ; l'auberge est la seule maison éclairée (LOOK.aub) ; le clocher fissuré est au sud-est de l'auberge (LOOK.tower).
   Natures d'un lieu (k) :
     act  = ouvre une interaction du village qui EXISTE déjà (voir villageTap dans ui/village.js)
     pnj  = comme « act », mais seulement une fois le PNJ rencontré (QM) ; avant, la maison reste un simple décor (dessin t0)
     res  = emplacement réservé à un futur service : rien ne s'ouvre en V1
     deco = décor : jamais touchable
   a = action (auberge · atelier · gens · pnj) · np = PNJ lié (clé de QN) · n = nom affiché
   x,y = centre · w,h = taille (le dessin ET la zone tactile ; au moins 44 px une fois mis à l'échelle de l'écran)
   t = dessin · t0 = dessin avant la rencontre du PNJ · c = couleurs (mur, toit) d'une maison décorative */
const VILLE={w:360,h:340,L:[
 {id:'place',n:'Place du village',k:'act',a:'gens',np:'aldric',x:178,y:198,w:96,h:84,t:'place'},
 {id:'auberge',n:'Auberge',k:'act',a:'auberge',np:'maelle',x:286,y:166,w:94,h:78,t:'auberge'},
 {id:'atelier',n:'Atelier',k:'act',a:'atelier',x:62,y:196,w:90,h:74,t:'atelier'},
 {id:'herbo',n:'Herboriste',k:'pnj',a:'pnj',np:'hesper',x:106,y:104,w:72,h:62,t:'chaumiere',t0:'maison',c:[0,2]},
 {id:'clocher',n:'Clocher',k:'pnj',a:'pnj',np:'brun',x:292,y:272,w:92,h:92,t:'clocher',t0:'clocher'},
 {id:'guerisseuse',n:'Guérisseuse',k:'res',x:70,y:284,w:84,h:66,t:'reserve'},
 {id:'d1',k:'deco',x:34,y:122,w:46,h:46,t:'maison',c:[1,1]},
 {id:'d2',k:'deco',x:216,y:292,w:54,h:50,t:'maison',c:[2,0]},
 {id:'d3',k:'deco',x:216,y:104,w:50,h:46,t:'maison',c:[0,1]},
 {id:'d4',k:'deco',x:140,y:288,w:50,h:44,t:'ruine',c:[1,2]}
]};
