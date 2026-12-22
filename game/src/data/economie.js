/* Donnees economiques centralisees : prix, raretes revendables et stock du marchand. */
const ECONOMIE={
 ecuStart:15,
 services:{auberge:4,hesperRapide:6},
 resVente:{
  peau_brute:2,peau_epaisse:5,cuir:5,cuir_epais:12,
  herbes_sauvages:1,fibres:1,graines_seches:1,racines_anciennes:2,
  ble_cendre:2,plantes_med:3,fleur_cendre:7,herbe_sombre:5,
  minerai_fer:6,ble:2,pomme:1
 },
 equipVente:[6,10,18,30],
 recompenses:{
  a1:5,m1:6,a2:8,e1:5,e2:12,s1:8,s3:10,
  h1:10,s4:8,m2:10,a3:10,h2:18,o1:20
 },
 commandes:[
  {id:'pommes',n:'Livraison de pommes',idres:'pomme',emoji:'🍎',q:8,p:6},
  {id:'peaux',n:'Approvisionnement en peaux',idres:'peau_brute',emoji:'🟤',q:6,p:10},
  {id:'herbes',n:'Collecte de plantes medicinales',idres:'plantes_med',emoji:'🍃',q:4,p:12}
 ],
 marchand:[
  {id:'pain_rassis',n:'Pain rassis',e:'🍞',p:4,q:5},
  {id:'pain_survivant',n:'Pain de survivant',e:'🥖',p:7,q:3},
  {id:'prep_medicinale',n:'Preparation medicinale simple',e:'🍵',p:9,q:2},
  {id:'ragout_voyageur',n:'Ragoût du voyageur',e:'🍲',p:11,q:3},
  {id:'bottes_rongees',n:'Bottes rongées',e:'🥾',p:18,q:1,it:'bottes_rongees'},
  {id:'gants_fer',n:'Gantelets de fer rouillé',e:'🧤',p:24,q:1,it:'gants_fer',lv:4},
  {id:'cape_marcheur',n:'Cape de marcheur',e:'🧥',p:52,q:1,it:'cape_marcheur',lv:5},
  {id:'gilet_matelasse',n:'Gilet matelassé',e:'🦺',p:64,q:1,it:'gilet_matelasse',lv:7}
 ]
};
