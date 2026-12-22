/* Combat : IA de DÉPLACEMENT des ennemis (appelée par eTurn dans combat.js).
   Principe : le comportement se déduit des DONNÉES du monstre (data/monsters.js : pm et portée), jamais de son nom.
   Un nouveau monstre est donc géré sans toucher à ce fichier.
   Rôles (eRole) :
   - 'tourelle' : PM de base = 0 (ex. Tournesol). Ne bouge jamais ; attaque si le héros est à portée.
   - 'distance' : portée > 1. Cherche une case d'où tirer, de préférence à PORTÉE MAXIMALE (jamais collé au héros s'il peut l'éviter),
                  puis reste là où il peut déjà tirer. Option de données kt:1 (« garde ses distances ») : en plus, il RECULE avant de tirer quand
                  le héros s'approche, pour revenir à portée maximale (il ne perd aucune attaque : reculer coûte des PM, pas des PA).
                  kt est ABSENT de tous les monstres actuels, volontairement : la Vigne enracine le héros, donc une Vigne qui recule rendrait le Guerrier
                  presque impuissant (la Charge du niveau 5 a été conçue pour qu'il l'atteigne). À réserver à de futurs tireurs agiles (archer, mage).
   - 'melee'    : portée 1. Rejoint la case libre adjacente au héros la plus proche.
   Règles communes : jamais d'obstacle ni de case occupée (héros, alliés), jamais plus de cases que de PM, un seul plan par tour.
   Sans case de tir atteignable ce tour : l'ennemi se rapproche au mieux (en contournant les alliés ; s'il n'y a aucun chemin libre,
   il se range derrière eux) ; s'il ne peut pas se rapprocher du tout, il reste sur place et son tour se termine normalement.
   Le jeu n'a PAS de ligne de vue : une case de tir est une case à distance de Manhattan 1..portée du héros, murs ou pas. */

/* PM de base d'un monstre depuis ses options de données : 3 par défaut, 0 = immobile ; toujours un entier >= 0 (une valeur absente
   ou illisible donne 3, une valeur négative donne 0), pour que les PM affichés, calculés et utilisés par l'IA restent cohérents. */
function ePmBase(o){const v=o&&o.pm!=null?Math.floor(+o.pm):3;return Number.isFinite(v)?Math.max(0,v):3}

/* Rôle d'un ennemi (voir plus haut). Se base sur ses PM de base : un ennemi simplement enraciné ou étourdi ce tour reste un 'melee' ou un 'distance'. */
const eRole=e=>!(e.pm>0)?'tourelle':e.po>1?'distance':'melee';

/* Préférence de distance au héros pour choisir une case de tir : 0 = idéal. Un tireur préfère la portée maximale ; le contact est très mal vu.
   Un combattant au corps à corps n'a qu'une distance possible (1) : 0. */
const ePref=(e,d)=>eRole(e)=='distance'?(d<2?-(e.po+1):d-e.po):0;

/* Cases d'où e peut toucher le héros : [x, y, distance]. all=true : compte aussi les cases tenues par un allié (utile pour se ranger derrière eux). */
function eFire(e,all){const H=C.pl,r=Math.max(1,e.po|0),o=[];
  for(let x=Math.max(0,H.x-r);x<=Math.min(G-1,H.x+r);x++)for(let y=Math.max(0,H.y-r);y<=Math.min(G-1,H.y+r);y++){
    const d=Math.abs(x-H.x)+Math.abs(y-H.y);
    if(d<1||d>r||(all?C.ob.has(x+','+y):occ(x,y,e))||!lineClear(x,y,H.x,H.y))continue;
    o.push([x,y,d])}
  return o}

/* Distance (en pas) de chaque case à la case de tir la plus proche, par propagation depuis les cases de tir.
   lax=true : les alliés ne bloquent pas la propagation (ils bougeront ou mourront) ; le héros et les obstacles bloquent toujours. */
function eField(e,src,lax){const m=new Map(),q=[];
  for(const[x,y]of src){m.set(x+','+y,0);q.push([x,y])}
  for(let i=0;i<q.length;i++){const[x,y]=q[i],d=m.get(x+','+y);
    for(const[a,b]of A4){const nx=x+a,ny=y+b,k=nx+','+ny;
      if(m.has(k)||nx<0||ny<0||nx>=G||ny>=G||C.ob.has(k)||(nx==C.pl.x&&ny==C.pl.y))continue;
      if(!lax&&occ(nx,ny,e))continue;
      m.set(k,d+1);q.push([nx,ny])}}
  return m}

/* Plan de déplacement de e pour ce tour avec pm PM (PM réels : ralentissement, racines et étourdissement déjà déduits).
   Renvoie la liste des cases à parcourir, dans l'ordre (longueur <= pm) ; liste vide = rester sur place. Ne modifie aucun état. */
function ePlan(e,pm){
  if(!C||C.over||!(pm>0)||eRole(e)=='tourelle')return[];
  const reach=bfs(e,pm),here=e.x+','+e.y,fire=eFire(e,false);
  /* 0) Il peut déjà tirer d'où il est : il y reste (un tireur qui recule, option kt, passe par l'étape 1). */
  if(!(e.kt&&eRole(e)=='distance')&&fire.some(f=>f[0]==e.x&&f[1]==e.y))return[];
  /* 1) Une case de tir est atteignable ce tour : prendre la meilleure (distance préférée d'abord, puis la moins coûteuse en PM). */
  let best=null,bs=-1e9;
  for(const[x,y,d]of fire){const c=reach.get(x+','+y);if(c==null)continue;const s=ePref(e,d)*100-c;if(s>bs){bs=s;best=[x,y]}}
  if(best)return best[0]==e.x&&best[1]==e.y?[]:bpath(e,best[0],best[1]);
  /* 2) Sinon se rapprocher au mieux de la case de tir la plus proche : d'abord en contournant les alliés, puis en se rangeant derrière eux. */
  for(const lax of[false,true]){
    const f=eField(e,eFire(e,lax),lax),cur=f.get(here);let bc=null,bk=null;
    for(const[k,c]of reach){
      if(k==here)continue;const v=f.get(k);if(v==null||(cur!=null&&v>=cur))continue;
      const[x,y]=k.split(',').map(Number),key=[v,Math.abs(x-C.pl.x)+Math.abs(y-C.pl.y),c];
      if(!bk||key[0]<bk[0]||(key[0]==bk[0]&&(key[1]<bk[1]||(key[1]==bk[1]&&key[2]<bk[2])))){bk=key;bc=[x,y]}}
    if(bc)return bpath(e,bc[0],bc[1])}
  return[]}
