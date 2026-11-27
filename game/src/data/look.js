/* Identité visuelle de l'île (données pures, lues par world/decor.js, world/terrain.js, world/render.js et ui/worldmap.js).
   Tout est dessiné dans le monde en cache (bake) : ajouter une sous-région ou un type de lieu = ajouter des données, sans coût par image.
   gp   : sol [sombre, clair] par biome (eau : [profond, peu profond]) ; rd : chemins [bord, cœur] ; tn : teinte d'ambiance [r,v,b,alpha] du biome du joueur.
   reg  : sous-régions, clé = indice du centre dans `cen` (data/biomes.js).
          Forêts : dead / ash = part d'arbres morts / cendrés, eyes = yeux dans l'ombre, mush = champignons luisants, crow = corbeaux sur les arbres morts.
          Montagnes : rock = décalage de teinte de la roche [r,v,b], snow = [clair, ombre], sharp = pics plus pointus, bones = ossements, cairn = cairns sur les routes, snowMin = voisins montagneux requis pour une calotte.
   sea / coast : mer autour de l'île (couleurs, sable par biome, empiètement de la mer dans les cases du bord, rayon des coins).
   mk   : couleur des marqueurs de lieux (calme / danger / indice) ; ash : la cendre s'épaissit vers le cœur du cercle (PSET) sur r cases.
   aub  : case de l'auberge, seule maison éclairée de Cendrebourg ; tower : case du clocher ; foot : piste de pas nus (cases, flottants) qui part du village vers l'est. */
const LOOK={
gp:{v:['#6a5236','#7d6140'],m:['#3f3f4b','#585866'],f:['#16291f','#233a2d'],c:['#5c5a33','#716d3e'],w:['#0f2a42','#2b6288']},
rd:{c:['#6f5b3a','#b09668'],f:['#4a3b27','#7a6544'],m:['#4c4a52','#948e82'],v:['#62523a','#b2a284']},
tn:{v:[90,50,20,.05],c:[90,70,20,.05],f:[0,40,50,.12],m:[40,60,110,.09]},
reg:{
1:{dead:.10,ash:.14,eyes:.05,mush:.40,tone:[6,12,8]},
2:{dead:.20,ash:.22,eyes:.04,mush:.20,tone:[-4,-6,-3]},
3:{dead:.42,ash:.28,eyes:.03,mush:.10,crow:.55,tone:[10,4,0]},
4:{dead:.12,ash:.10,eyes:.12,mush:.15,tone:[8,-2,-8]},
5:{rock:[0,0,0],snow:['#dedad6','#b4aeac'],bones:.04,cairn:.35},
6:{rock:[-8,-2,12],snow:['#eef3fb','#bfcbe2'],sharp:1.22,bones:.03,cairn:.30},
7:{rock:[-10,-9,-4],snow:['#d4d0ca','#a8a39d'],snowMin:3,bones:.09,cairn:.45}},
sea:{deep:'#0a2034',mid:'#10304b',shallow:'#2a6a8e',foam:'rgba(232,242,248,.85)',sand:{c:'#a69b78',f:'#554f42',m:'#3a3a46'}},
coast:{lo:.03,hi:.2,r:1.2},
mk:{calm:'240,200,90',danger:'222,84,64',clue:'178,158,240'},
ash:{r:17},
aub:[4,3],
tower:[4,4],
foot:[[4.7,3.7],[5.6,4.4],[6.5,5.2],[7.6,5.45],[8.4,5.55]]
};
