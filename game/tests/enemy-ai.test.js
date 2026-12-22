'use strict';
/* IA de déplacement des ennemis (phase « IA des ennemis ») — jsdom, sans rendu graphique réel.
   Vérifie sur le VRAI code du jeu (combat.js + enemy-ai.js) : PM cohérents avec les données, corps à corps éloigné qui avance,
   tireurs qui se placent à portée maximale sans foncer au contact, attaque immédiate, aucune case valable (fin de tour propre),
   respect des obstacles / cases occupées / PM, absence de boucle infinie, statuts (racines, ralentissement, étourdissement),
   combats complets (4 biomes, donjon, boss) et compatibilité avec les sauvegardes existantes (fixtures/).
   Les scénarios de comportement n'appellent que le jeu lui-même (endT, positions) : ils tournent aussi sur l'ancienne version, ce qui prouve
   qu'ils détectent les anciens défauts (ennemi figé derrière des alliés, héros inatteignable mais à portée, détour absurde autour d'un mur).
   Usage : node tests/enemy-ai.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame,mulberry32}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const BOT=fs.readFileSync(path.join(__dirname,'bot.js'),'utf8');
console.log('Racine testée :',root);

/* ---------- aides ---------- */
const key=(x,y)=>x+','+y,xy=s=>s.split(',').map(Number),man=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
/* Partie neuve : héros de niveau lv (PV pleins) ; l'attaque et le début de tour ennemi sont observés (journal __atk, instantanés __snap). */
function newGame(seed,cls='a',lv=8){
  const g=loadGame(root,{seed});
  g.ev(`csStart('${cls}')`);
  g.ev(`(function(){while(P.lv<${lv}){gain((typeof xpNeed=='function'?xpNeed(P.lv):P.lv*50)-P.xp)}P.xp=0;P.hp=P.hpm})()`);
  g.ev(`globalThis.__atk=[];globalThis.__snap=[];
(function(){const a=eAtk;eAtk=function(e,done){globalThis.__atk.push({n:e.n,x:e.x,y:e.y,d:dm(e,C.pl),los:lineClear(e.x,e.y,C.pl.x,C.pl.y)});return a(e,done)}})();
(function(){const t=eTurn;eTurn=function(i){globalThis.__snap.push({i,u:[C.pl,...C.en].map(u=>({x:u.x,y:u.y,hp:u.hp,st:JSON.stringify(u.st||[]),skillAt:u.skillAt,role:u.role}))});return t(i)}})()`);
  return g}
/* Scène de combat : mons = noms (ou définitions de monstre en JSON), hero = [x,y], pos = positions des ennemis, obs = obstacles. Aucun obstacle aléatoire. */
function setup(g,{mons,hero=[1,6],pos,obs=[],lv=7}){
  g.ev("if(typeof C!=='undefined'&&C){C=null;$('cb').style.display='none'}");
  const expr=mons.map(m=>`[${typeof m=='string'?`dgMon(${JSON.stringify(m)})`:JSON.stringify(m)},${lv}]`).join(',');
  g.ev(`startCombat('c',{en:[${expr}],obn:0,nm:'Test',lb:'c'})`);g.advance(3000);
  g.ev(`(function(){C.ob.clear();${obs.map(([x,y])=>`C.ob.set('${x},${y}',0)`).join(';')};C.pl.x=C.pl.vx=${hero[0]};C.pl.y=C.pl.vy=${hero[1]};${pos.map((p,i)=>`C.en[${i}].x=C.en[${i}].vx=${p[0]};C.en[${i}].y=C.en[${i}].vy=${p[1]}`).join(';')};C.busy=0;C.ep=0;P.hp=P.hpm;__atk.length=0;__snap.length=0})()`);
  return{hero,obs:new Set(obs.map(o=>key(...o)))}}
/* Joue une phase ennemie complète en temps virtuel ; renvoie les trajets (cases successives de chaque ennemi), les attaques, et done = la phase s'est terminée. */
function phase(g,maxMs=90000){
  const n=g.ev("C.en.length"),trail=Array.from({length:n},(_,i)=>[g.ev(`C.en[${i}].x+','+C.en[${i}].y`)]),viol=[];
  g.ev("__atk.length=0;__snap.length=0;endT()");
  let ms=0,done=false;
  for(;ms<maxMs;ms+=50){g.advance(50);
    const s=g.ev("C?{ep:C.ep,over:!!C.over,h:[C.pl.x,C.pl.y],ob:[...C.ob.keys()],p:C.en.map(e=>[e.x,e.y]),al:C.en.map(e=>e.hp>0)}:{ep:0,over:1,p:[],ob:[],al:[]}");
    s.p.forEach((q,i)=>{const c=q[0]+','+q[1];if(trail[i]&&trail[i][trail[i].length-1]!==c)trail[i].push(c);
      if(!s.al[i])return;   /* unité morte : sa case est libre */
      if(q[0]<0||q[1]<0||q[0]>7||q[1]>7)viol.push(`#${i} hors grille ${c}`);
      else if(s.ob.includes(c))viol.push(`#${i} sur un obstacle ${c}`);
      else if(q[0]===s.h[0]&&q[1]===s.h[1])viol.push(`#${i} sur la case du héros ${c}`);
      else if(s.p.some((r,j)=>j!==i&&s.al[j]&&r[0]===q[0]&&r[1]===q[1]))viol.push(`#${i} sur la case d'un allié ${c}`)});
    if(!s.ep||s.over){done=true;break}}
  return{trail,atk:g.ev("__atk.slice()"),snap:g.ev("__snap.slice()"),done,ms,viol,heroOk:g.ev("P.hp>0")}}
const last=a=>a[a.length-1];
const stepsOK=t=>t.every((c,i)=>!i||man(xy(c),xy(t[i-1]))==1);   /* chaque déplacement = une case orthogonale */
/* Référence indépendante du jeu : distance (en pas) de chaque case libre à la case de tir la plus proche. */
function distFrom(src,obs,block){const m=new Map(),q=[];for(const s of src){m.set(key(...s),0);q.push(s)}
  for(let i=0;i<q.length;i++){const[x,y]=q[i],d=m.get(key(x,y));for(const[a,b]of DIRS){const nx=x+a,ny=y+b,k=key(nx,ny);if(nx<0||ny<0||nx>7||ny>7||m.has(k)||obs.has(k)||block.has(k))continue;m.set(k,d+1);q.push([nx,ny])}}return m}
function fireCells(H,po,obs,occ){const o=[];for(let x=0;x<8;x++)for(let y=0;y<8;y++){const d=man([x,y],H);if(d>=1&&d<=po&&!obs.has(key(x,y))&&!occ.has(key(x,y))&&clearLOS([x,y],H,obs))o.push([x,y])}return o}
function clearLOS(a,b,obs){let[x,y]=a,[x1,y1]=b,dx=Math.abs(x1-x),dy=Math.abs(y1-y),sx=x<x1?1:-1,sy=y<y1?1:-1,err=dx-dy;for(;;){if(!(x===a[0]&&y===a[1])&&!(x===x1&&y===y1)&&obs.has(key(x,y)))return false;if(x===x1&&y===y1)return true;const ox=x,oy=y,e2=err*2;if(e2>-dy){err-=dy;x+=sx}if(e2<dx){err+=dx;y+=sy}if(x!==ox&&y!==oy&&obs.has(key(x,oy))&&obs.has(key(ox,y)))return false}}
const heroHp=g=>g.ev("P.hp");
/* Un groupe qui lève une exception compte comme un échec et n'empêche pas les groupes suivants de s'exécuter. */
const group=(title,fn)=>{console.log('\n'+title);try{fn()}catch(e){ko++;fails.push(title+' (exception)');console.log('  ✘ exception : '+String(e&&e.message||e).split('\n')[0])}};

/* ===================================================================== */
group('[1] PM des ennemis : cohérents avec les données',()=>{const g=newGame(1);
 const EXP={'Corbeau':4,'Rat':4,'Vagabond':3,'Gros rat':3,'Tournesol':0,'Vigne sauvage':2,'Araignée':4,'Sanglier':3,'Feu follet':3,'Golem de pierre':2,'Nain rebelle':3,'Ours des neiges':3,'Épouvantail':3,"L'Épouvantail des Cendres":2};
 const mons=g.ev("[...Object.values(MON).flat(),...Object.values(DMON)].map(m=>[m[0],(m[6]||{}).pm,(m[6]||{}).kt||0])");
 const unknown=mons.filter(([n])=>!(n in EXP)).map(m=>m[0]);
 if(unknown.length)console.log('  ℹ monstres sans valeur dans le tableau EXP de ce test (ajoutez-les) : '+unknown.join(', '));
 let bad=[];
 for(const[n,pmData]of mons){for(const lv of[1,5,10,20]){const pm=g.ev(`mstat(dgMon(${JSON.stringify(n)}),${lv}).pm`),want=pmData==null?3:pmData;
   if(pm!==want||!Number.isInteger(pm)||pm<0)bad.push(`${n} niv ${lv} : ${pm} au lieu de ${want}`)}}
 check(`les ${mons.length} monstres : PM = valeur des données (3 par défaut), entier >= 0, identique à tous les niveaux`,bad.length===0,bad.join(' ; '));
 bad=mons.filter(([n])=>n in EXP).filter(([n])=>g.ev(`mstat(dgMon(${JSON.stringify(n)}),6).pm`)!==EXP[n]).map(m=>m[0]);
 check('tableau de référence : Corbeau 4, Rat 4, Vagabond 3, Gros rat 3, Vigne 2, Araignée 4, Sanglier 3, Feu follet 3, Golem 2, Nain 3, Ours 3, Épouvantail 3, boss 2',bad.length===0,bad.join(', '));
 check('Tournesol : 0 PM = immobile PAR CONCEPTION (données, fiche « Immobile », doc) — seul monstre dans ce cas',JSON.stringify(mons.filter(m=>m[1]===0).map(m=>m[0]))===JSON.stringify(['Tournesol']),JSON.stringify(mons.filter(m=>m[1]===0).map(m=>m[0])));
 check('ePmBase : absent → 3, 0 → 0, 2 → 2, « 2 » → 2, 2,7 → 2, négatif → 0, illisible → 3',
   JSON.stringify(g.ev("[ePmBase({}),ePmBase({pm:0}),ePmBase({pm:2}),ePmBase({pm:'2'}),ePmBase({pm:2.7}),ePmBase({pm:-1}),ePmBase({pm:NaN}),ePmBase({pm:'abc'}),ePmBase(undefined)]"))==='[3,0,2,2,2,0,3,3,3]');
 /* PM réels d'un tour (eStart) : statuts déduits, enragé +1 */
 setup(g,{mons:['Gros rat','Gros rat','Gros rat','Gros rat','Gros rat'],pos:[[4,0],[5,0],[6,0],[7,0],[7,1]]});
 const pmT=(i,pre)=>g.ev(`(function(){const e=C.en[${i}];${pre};return eStart(e).pm})()`);
 check('PM réels : normal 3',pmT(0,'')===3);
 check('PM réels : ralenti (−1) → 2',pmT(1,"stAdd(e,'slow',1,1)")===2);
 check('PM réels : enraciné → 0',pmT(2,"stAdd(e,'root',1,1)")===0);
 check('PM réels : étourdi → 0',pmT(3,"stAdd(e,'stun',1,1)")===0);
 check('PM réels : Gros rat enragé (PV < 50 %) → 4',pmT(4,'e.hp=Math.floor(e.hpm*.4)')===4);
 check('rôles déduits des données : Tournesol tourelle ; Vigne, Feu follet, boss à distance ; les autres au corps à corps',
   JSON.stringify(g.ev("(function(){const o={};[...Object.values(MON).flat(),...Object.values(DMON)].forEach(m=>{o[m[0]]=eRole(mstat(m,5))});return o})()"))===JSON.stringify({'Corbeau':'melee','Rat':'melee','Vagabond':'melee','Gros rat':'melee','Tournesol':'tourelle','Vigne sauvage':'distance','Araignée':'melee','Sanglier':'melee','Feu follet':'distance','Golem de pierre':'melee','Nain rebelle':'melee','Ours des neiges':'melee','Épouvantail':'melee',"L'Épouvantail des Cendres":'distance'}));
 const roles=g.ev("[...Object.values(MON).flat().map(m=>m[6].role),mstat(dgMon(\"L'Épouvantail des Cendres\"),10).role]");
 check('données ennemies couvrent les six identités tactiques', ['fighter','shooter','support','summoner','corrupter','protector'].every(r=>roles.includes(r)),JSON.stringify(roles));
});

/* ===================================================================== */
group('[2] Ennemi au corps à corps éloigné : il se rapproche, dans la limite de ses PM',()=>{const g=newGame(2);
 for(const[n,pm]of[['Gros rat',3],['Vagabond',3],['Araignée',4],['Golem de pierre',2],['Ours des neiges',3],['Rat',4]]){
  setup(g,{mons:[n],hero:[1,6],pos:[[6,1]]});const r=phase(g),t=r.trail[0];
  check(`${n} (PM ${pm}) à 10 cases : avance de ${pm} cases en ligne droite vers le héros, n'attaque pas`,r.done&&t.length-1===pm&&stepsOK(t)&&man(xy(last(t)),[1,6])===10-pm&&r.atk.length===0,t.join(' → '))}
 /* assez de PM pour atteindre le héros : il s'arrête au contact et attaque autant de fois qu'il a de PA */
 setup(g,{mons:['Gros rat'],hero:[1,6],pos:[[1,2]]});let r=phase(g);
 check('Gros rat à 4 cases (3 PM) : se place à 1 case du héros puis attaque deux fois (6 PA, 3 par coup)',r.done&&man(xy(last(r.trail[0])),[1,6])===1&&r.atk.length===2&&r.atk.every(a=>a.d===1),JSON.stringify(r.atk));
 /* mur à contourner : progression optimale le long du chemin le plus court (référence indépendante) */
 const wall=[[3,3],[3,4],[3,5],[3,6],[3,7]];
 for(const[n,from]of[['Gros rat',[6,6]],['Ours des neiges',[5,7]],['Araignée',[7,5]]]){
  const{hero,obs}=setup(g,{mons:[n],hero:[1,6],pos:[from],obs:wall});r=phase(g);const t=r.trail[0];
  const fc=fireCells(hero,1,obs,new Set()),D=distFrom(fc,obs,new Set([key(...hero)])),pm=g.ev("C.en[0].pm"),L0=D.get(key(...from)),L1=D.get(last(t));
  check(`${n} derrière un mur : contourne par le chemin le plus court (reste ${Math.max(0,L0-pm)} case(s) sur ${L0})`,r.done&&stepsOK(t)&&t.length-1<=pm&&L1===Math.max(0,L0-pm)&&!t.some(c=>obs.has(c)),`reste ${L1}, attendu ${Math.max(0,L0-pm)} ; ${t.join(' → ')}`)}
});

/* ===================================================================== */
group('[3] Ennemi à distance : se place à portée MAXIMALE, ne fonce pas au contact',()=>{const g=newGame(3);
 /* Vigne (portée 2, PM 2) à 4 cases : 2 pas suffisent, elle tire à 2 cases (pas au contact) */
 setup(g,{mons:['Vigne sauvage'],hero:[1,6],pos:[[1,2]]});let r=phase(g);
 check('Vigne (portée 2) à 4 cases : avance de 2 cases et tire à 2 cases du héros, jamais au contact',r.done&&r.trail[0].length===3&&r.atk.length===2&&r.atk.every(a=>a.d===2),JSON.stringify(r.atk));
 /* Feu follet (portée 3, PM 3) à 5 cases : il lui faut 2 pas pour la portée maximale (3), il n'en fait pas 3 */
 setup(g,{mons:['Feu follet'],hero:[1,6],pos:[[1,1]]});r=phase(g);
 check('Feu follet (portée 3, PM 3) à 5 cases : 2 pas seulement (portée maximale), tire à 3 cases malgré son 3e PM',r.done&&r.atk.length>=1&&r.atk[0].d===3&&r.trail[0].length-1>=2,JSON.stringify(r.atk[0])+' '+r.trail[0].join('>'));
 setup(g,{mons:["L'Épouvantail des Cendres"],hero:[1,6],pos:[[1,2]],lv:10});r=phase(g);
 check('Boss (portée 2, PM 2) à 4 cases : avance de 2 cases et tire à 2 cases',r.done&&r.trail[0].length===3&&r.atk.length>=1&&r.atk[0].d===2,JSON.stringify(r.atk[0]));
 /* trop loin pour tirer ce tour : il avance de tous ses PM vers la case de tir la plus proche */
 setup(g,{mons:['Vigne sauvage'],hero:[1,6],pos:[[6,1]]});r=phase(g);
 check('Vigne à 10 cases : avance de ses 2 PM, sans tirer',r.done&&r.trail[0].length===3&&r.atk.length===0&&man(xy(last(r.trail[0])),[1,6])===8);
 /* Comportement par défaut (aucun monstre actuel n'a kt) : s'il est déjà en position de tir, un tireur ne recule pas */
 setup(g,{mons:['Vigne sauvage'],hero:[3,3],pos:[[3,2]]});r=phase(g);
 check('Vigne déjà au contact (comportement par défaut) : reste en place et attaque (le recul est une option de données, kt)',r.done&&r.trail[0].length===1&&r.atk.length===2&&r.atk.every(a=>a.d===1));
 /* Option kt:1 : un tireur agile recule à portée maximale AVANT de tirer et ne perd aucune attaque */
 const ARCH=['Archer test','🏹',20,3,3,5,{pm:3,kt:1}];
 setup(g,{mons:[ARCH],hero:[3,3],pos:[[3,2]]});r=phase(g);
 check('option kt:1 : héros au contact → recule à 3 cases (portée maximale) puis tire 2 fois (aucune attaque perdue)',r.done&&r.trail[0].length-1===2&&r.atk.length===2&&r.atk.every(a=>a.d===3)&&stepsOK(r.trail[0]),JSON.stringify(r.atk)+' '+r.trail[0].join('>'));
 setup(g,{mons:[ARCH],hero:[6,0],pos:[[7,0]],obs:[[7,1],[6,1]]});r=phase(g);
 check('option kt:1 mais acculé (aucune case de recul) : reste en place et attaque au contact',r.done&&r.trail[0].length===1&&r.atk.length===2&&r.atk.every(a=>a.d===1));
 setup(g,{mons:[ARCH],hero:[1,6],pos:[[1,3]]});r=phase(g);
 check('option kt:1 déjà à portée maximale (3 cases) : zéro déplacement, deux tirs',r.done&&r.trail[0].length===1&&r.atk.length===2&&r.atk.every(a=>a.d===3),r.trail[0].join('>')+' '+JSON.stringify(r.atk));
});

/* ===================================================================== */
group('[4] Attaque immédiate possible, et Tournesol (immobile)',()=>{const g=newGame(4);
 for(const[n,hero,pos]of[['Gros rat',[3,3],[3,4]],['Golem de pierre',[3,3],[4,3]],['Araignée',[3,3],[3,2]]]){
  setup(g,{mons:[n],hero,pos:[pos]});const hp0=heroHp(g),c=g.ev("C.en[0].c"),r=phase(g);
  check(`${n} au contact : ne bouge pas, attaque ${Math.floor(6/c)} fois (6 PA, ${c} par coup), le héros perd des PV`,r.done&&r.trail[0].length===1&&r.atk.length===Math.floor(6/c)&&heroHp(g)<hp0);}
 setup(g,{mons:['Tournesol'],hero:[3,3],pos:[[3,6]]});let hp0=heroHp(g),r=phase(g);
 check('Tournesol à 3 cases (sa portée) : ne bouge jamais, tire 2 fois',r.done&&r.trail[0].length===1&&r.atk.length===2&&r.atk.every(a=>a.d===3)&&heroHp(g)<hp0);
 setup(g,{mons:['Tournesol'],hero:[3,3],pos:[[3,7]]});hp0=heroHp(g);r=phase(g);
 check('Tournesol à 4 cases (hors de portée) : ne bouge pas, ne tire pas, la phase se termine',r.done&&r.trail[0].length===1&&r.atk.length===0&&heroHp(g)===hp0);
 setup(g,{mons:['Tournesol'],hero:[1,6],pos:[[7,0]]});r=phase(g);
 check('Tournesol à 12 cases : aucun déplacement, aucune attaque',r.done&&r.trail[0].length===1&&r.atk.length===0);
 setup(g,{mons:['Gros rat','Vigne sauvage','Tournesol'],hero:[1,6],pos:[[1,3],[5,1],[7,7]]});r=phase(g);
 check('combat mixte des champs : le Tournesol reste immobile pendant que les deux autres avancent',r.done&&r.trail[2].length===1&&r.trail[0].length>1&&r.trail[1].length>1);
});

/* ===================================================================== */
group('[5] Soutien et protection : actions limitées, bouclier absorbant',()=>{const g=newGame(45,'g',8);
 setup(g,{mons:['Nain rebelle','Gros rat'],hero:[1,6],pos:[[6,0],[5,0]]});
 let r=g.ev("(function(){const h=C.en[1].hp;C.en[1].hp=Math.floor(h*.4);const b=C.en[1].hp,used=eSkill(C.en[0]),after=C.en[1].hp,again=eSkill(C.en[0]);return{used,b,after,hpm:C.en[1].hpm,again,at:C.en[0].skillAt}})()");
 check('soutien : soigne un allié blessé sans dépasser ses PV max et respecte son temps de recharge',r.used===1&&r.after>r.b&&r.after<=r.hpm&&r.again===0&&r.at>1,JSON.stringify(r));
 setup(g,{mons:['Golem de pierre','Gros rat'],hero:[1,6],pos:[[6,0],[5,0]]});
 r=g.ev("(function(){const t=C.en[1];t.hp=Math.floor(t.hpm*.4);const used=eSkill(C.en[0]),sh=stV(t,'shield'),hp=t.hp;P.pp=0;P.crit=0;const s={d:[1,1],pa:3,pen:1,use:1},raw=srnd(1+bonusOf(s)),hit=hitE(s,t,1,1);return{used,sh,hp,after:t.hp,hit,raw,left:stV(t,'shield'),again:eSkill(C.en[0])}})()");
 check('protecteur : accorde 8 points de bouclier, qui absorbent les dégâts avant la perte de PV',r.used===1&&r.sh===8&&r.hit===0&&r.after===r.hp&&r.left===8-r.raw,JSON.stringify(r));
});

/* ===================================================================== */
group('[6] Aucune case valable : fin de tour propre, sans erreur',()=>{const g=newGame(5);
 setup(g,{mons:['Gros rat'],hero:[1,6],pos:[[7,0]],obs:[[6,0],[7,1]]});let r=phase(g);
 check('ennemi muré par des obstacles : ne bouge pas, la phase se termine et le héros reprend la main',r.done&&r.trail[0].length===1&&g.ev("C.ep===0&&C.busy===0")&&g.errs.length===0);
 setup(g,{mons:['Gros rat','Gros rat'],hero:[1,6],pos:[[7,0],[6,0]],obs:[[7,1],[6,1],[5,0]]});r=phase(g);
 check('ennemi muré par un obstacle et un allié : ne bouge pas, son tour se termine',r.done&&r.trail[1].length===1&&g.errs.length===0);
 /* héros enfermé dans un coin muré, hors d'atteinte à pied */
 setup(g,{mons:['Gros rat'],hero:[0,0],pos:[[5,5]],obs:[[1,0],[0,1]]});r=phase(g);
 check('corps à corps, héros muré (aucune case adjacente libre) : l\'ennemi ne bouge pas et le tour se termine',r.done&&r.trail[0].length===1&&g.errs.length===0);
 /* Une cible enfermée derrière deux obstacles ne peut pas être touchée à travers les murs, même si sa distance est dans la portée. */
 {const{hero,obs}=setup(g,{mons:['Vigne sauvage'],hero:[0,0],pos:[[5,5]],obs:[[1,0],[0,1]]});r=phase(g);const t=r.trail[0],
   D=distFrom(fireCells(hero,2,obs,new Set()),obs,new Set([key(...hero)])),L0=D.get('5,5'),L1=D.get(last(t));
  check('tireur : deux obstacles qui enferment la cible bloquent aussi les tirs diagonaux qui frôleraient leur coin',r.done&&r.atk.length===0&&t.length<=3&&g.ev("lineClear(5,5,0,0)===false"),`attaques ${r.atk.length} ; ${t.join('>')}`);}
 /* ANCIEN DÉFAUT : ennemis figés quand les alliés occupent toutes les cases autour du héros */
 setup(g,{mons:['Gros rat','Gros rat','Gros rat'],hero:[0,0],pos:[[1,0],[0,1],[5,5]]});r=phase(g);
 check('héros dans un coin, cases voisines prises par deux alliés : le 3e ennemi se range derrière eux (l\'ancienne IA restait figée)',r.done&&r.trail[2].length-1===3&&man(xy(last(r.trail[2])),[0,0])===7&&stepsOK(r.trail[2]),r.trail[2].join('>'));
 setup(g,{mons:['Gros rat','Gros rat','Gros rat'],hero:[0,0],pos:[[1,0],[0,1],[1,1]]});r=phase(g);
 check('ennemi déjà collé derrière ses alliés (aucune case plus proche) : reste en place, tour terminé',r.done&&r.trail[2].length===1&&g.errs.length===0);
 /* Le tireur contourne les obstacles et ne déclenche pas d'attaque à travers un mur. */
 {const{hero,obs}=setup(g,{mons:['Vigne sauvage','Gros rat','Gros rat'],hero:[0,2],pos:[[3,1],[2,3],[3,3]],obs:[[1,1],[1,2],[3,0],[4,3]]});r=phase(g);const t=r.trail[0];
  check('tireur près d\'un mur : se repositionne et ne tire pas à travers les cases bloquantes',r.done&&t.length>1&&r.atk.every(a=>a.n!=='Vigne sauvage'||a.los),t.join('>')+' ; '+JSON.stringify(r.atk));}
 setup(g,{mons:['Vigne sauvage'],hero:[1,3],pos:[[1,1]],obs:[[1,2]]});r=phase(g);
 check('ligne de vue directe bloquée : la Vigne contourne et chaque attaque enregistrée a une ligne dégagée',r.done&&g.ev('lineClear(1,1,1,3)===false')&&r.atk.length>0&&r.atk.every(a=>a.los),r.trail[0].join('>')+' ; '+JSON.stringify(r.atk));
});

/* ===================================================================== */
group('[7] Statuts : racines, étourdissement, ralentissement',()=>{const g=newGame(6);
 const run=(pre)=>{setup(g,{mons:['Gros rat'],hero:[1,6],pos:[[6,1]]});g.ev(pre);return phase(g)};
 let r=run("stAdd(C.en[0],'root',1,1)");check('enraciné : ne bouge pas, ne tire pas, la phase se termine',r.done&&r.trail[0].length===1&&r.atk.length===0);
 r=run("stAdd(C.en[0],'stun',1,1)");check('étourdi : ne bouge pas, n\'attaque pas',r.done&&r.trail[0].length===1&&r.atk.length===0);
 r=run("stAdd(C.en[0],'slow',1,1)");check('ralenti (−1 PM) : avance de 2 cases au lieu de 3',r.done&&r.trail[0].length===3);
 r=run("stAdd(C.en[0],'slow',2,1)");check('ralenti de 2 PM : avance d\'une case',r.done&&r.trail[0].length===2);
 setup(g,{mons:['Gros rat'],hero:[3,3],pos:[[3,4]]});g.ev("stAdd(C.en[0],'root',1,1)");r=phase(g);
 check('enraciné mais au contact : il attaque quand même',r.done&&r.trail[0].length===1&&r.atk.length===2);
 setup(g,{mons:['Gros rat'],hero:[1,6],pos:[[6,1]]});g.ev("C.en[0].hp=Math.floor(C.en[0].hpm*.4)");r=phase(g);
 check('Gros rat enragé (PV < 50 %) : 4 PM, avance de 4 cases',r.done&&r.trail[0].length===5);
});

/* ===================================================================== */
group('[8] Obstacles, cases occupées, PM, fin de tour : 300 scénarios aléatoires (graine fixe)',()=>{const g=newGame(7,'g',9),rnd=mulberry32(2024),ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
 const names=g.ev("[...Object.values(MON).flat().map(m=>m[0]),...Object.keys(DMON)]");
 const SPEC=new Set(['charge','blink','run']);   /* déplacements spéciaux (saut) : seule la validité de la case finale est vérifiée */
 const bad={fin:[],pas:[],case:[],pm:[],progres:[],heros:[]};let turns=0,moved=0,maxMs=0;
 for(let n=0;n<300;n++){
  const nEn=ri(1,3),mons=Array.from({length:nEn},()=>names[ri(0,names.length-1)]);
  const cells=[];for(let x=0;x<8;x++)for(let y=0;y<8;y++)cells.push([x,y]);
  for(let i=cells.length-1;i>0;i--){const j=ri(0,i);[cells[i],cells[j]]=[cells[j],cells[i]]}
  const pos=cells.splice(0,1+nEn),hero=pos.shift(),obs=cells.slice(0,ri(0,14));
  const{obs:os}=setup(g,{mons,hero,pos,obs,lv:7});
  const meta=g.ev("C.en.map(e=>({n:e.n,pm:e.pm,po:e.po,bh:e.bh||'',kt:!!e.kt}))"),r=phase(g);
  maxMs=Math.max(maxMs,r.ms);
  if(!r.done)bad.fin.push(`#${n} ${mons.join('+')}`);
  if(!r.heroOk){bad.heros.push(n);continue}   /* le héros est mort : la phase s'est arrêtée normalement, rien d'autre à vérifier */
  if(r.viol.length)bad.case.push(`#${n} ${mons.join('+')} : ${r.viol[0]}`);
  r.trail.forEach((t,i)=>{
    if(i>=nEn)return;const m=meta[i];
    if(!SPEC.has(m.bh)&&!stepsOK(t))bad.pas.push(`#${n} ${m.n} ${t.join('>')}`);
    if(!SPEC.has(m.bh)&&t.length-1>m.pm+(m.bh==='rage'?1:0))bad.pm.push(`#${n} ${m.n} ${t.length-1} pas pour ${m.pm} PM`);
    if(t.length>1)moved++;
  });
  /* progression optimale de chaque ennemi à son tour (état au début de son tour : les alliés déjà passés ont bougé) */
  for(let k=0;k<r.snap.length-1;k++){
    const a=r.snap[k].u,b=r.snap[k+1].u,i=r.snap[k].i;if(i>=nEn||a[i+1].hp<=0||a[i+1].skillAt!==b[i+1].skillAt)continue;const m=meta[i];if(SPEC.has(m.bh))continue;
    const from=[a[i+1].x,a[i+1].y],to=[b[i+1].x,b[i+1].y],H=[a[0].x,a[0].y],occ=new Set(a.filter((u,j)=>j&&j!==i+1&&u.hp>0).map(u=>key(u.x,u.y)));
    const st=JSON.parse(a[i+1].st||'[]'),pm=st.some(s=>s.k==='root'||s.k==='stun')?0:Math.max(0,m.pm-st.filter(s=>s.k==='slow').reduce((t,s)=>t+s.v,0));
    turns++;
    if(man(from,H)<=m.po){if(from[0]!==to[0]||from[1]!==to[1])bad.progres.push(`#${n} ${m.n} déjà à portée mais bouge`);continue}
    if(pm===0){if(from[0]!==to[0]||from[1]!==to[1])bad.progres.push(`#${n} ${m.n} 0 PM mais bouge`);continue}
    const D=distFrom(fireCells(H,m.po,os,occ),os,new Set([...occ,key(...H)])),L0=D.get(key(...from));
    if(L0==null)continue;                       /* aucun chemin libre vers une case de tir : cas « se ranger derrière les alliés », vérifié en [5] */
    const L1=D.get(key(...to));
    if(L1!==Math.max(0,L0-pm))bad.progres.push(`#${n} ${m.n} ${from}→${to} : reste ${L1}, attendu ${Math.max(0,L0-pm)} (PM ${pm})`);
  }
 }
 check('chaque phase ennemie se termine (aucune boucle infinie), temps virtuel max '+maxMs+' ms',bad.fin.length===0,bad.fin.slice(0,3).join(' ; '));
 check('à chaque instant observé : aucun ennemi sur un obstacle, hors de la grille, sur la case du héros ni sur la case d\'un allié',bad.case.length===0,bad.case.slice(0,3).join(' ; '));
 check('aucun déplacement qui ne soit pas d\'une case orthogonale à la fois',bad.pas.length===0,bad.pas.slice(0,3).join(' ; '));
 check('aucun ennemi ne dépasse ses PM (+1 si enragé)',bad.pm.length===0,bad.pm.slice(0,3).join(' ; '));
 check(`progression optimale vers la case de tir la plus proche, ou immobile si déjà à portée / 0 PM (${turns} tours d'ennemis vérifiés, ${moved} déplacements)`,bad.progres.length===0,bad.progres.slice(0,3).join(' ; '));
 check('aucune erreur JavaScript sur les 300 scénarios',g.errs.length===0,String(g.errs[0]));
 /* cas extrêmes */
 const maze=[];for(let x=1;x<7;x+=2)for(let y=0;y<7;y++)maze.push([x,(x/2|0)%2?y:y+1]);
 setup(g,{mons:[['Marcheur test','🚶',20,1,3,5,{pm:60}]],hero:[0,0],pos:[[7,7]],obs:maze});
 let r=phase(g);check('énorme réserve de PM (60) dans un labyrinthe en serpentin : la phase se termine, chaque pas est valide, il arrive au contact',r.done&&stepsOK(r.trail[0])&&r.trail[0].length-1<=60&&r.viol.length===0&&man(xy(last(r.trail[0])),[0,0])===1,r.trail[0].length+' cases ; '+r.viol[0]);
 setup(g,{mons:[['Frénétique','💢',20,1,1,2,{pm:3,c:1}]],hero:[3,3],pos:[[3,4]]});r=phase(g);
 check('attaques très bon marché (1 PA par coup) : 6 attaques exactement puis fin de tour',r.done&&r.atk.length===6);
});

/* ===================================================================== */
group('[9] Le plan de déplacement ne modifie rien',()=>{const g=newGame(8);
 setup(g,{mons:['Gros rat','Vigne sauvage','Tournesol'],hero:[2,5],pos:[[6,1],[5,2],[7,0]],obs:[[3,3],[4,4],[2,2]]});
 const S="JSON.stringify([C.pl.x,C.pl.y,P.hp,[...C.ob.keys()],C.en.map(e=>[e.x,e.y,e.hp,e.pm,JSON.stringify(e.st)]),C.rd,C.cd])";
 const a=g.ev(S),plans=[0,1,2].map(i=>g.ev(`JSON.stringify(ePlan(C.en[${i}],C.en[${i}].pm))`)),b=g.ev(S);
 check('ePlan : état du combat identique avant / après (positions, PV, obstacles, statuts, tour)',a===b);
 check('ePlan : Tournesol → [], autres → chemin d\'au plus PM cases, chaque case libre',plans[2]==='[]'&&[0,1].every(i=>{const p=JSON.parse(plans[i]);return p.length>0&&p.length<=g.ev(`C.en[${i}].pm`)}));
 check('ePlan avec 0 PM → []',g.ev("JSON.stringify(ePlan(C.en[0],0))")==='[]');
 check('ePlan hors combat (C absent) → [] sans erreur',(()=>{g.ev("var __c=C;C=null");const r=g.ev("JSON.stringify(ePlan({x:0,y:0,pm:3,po:1},3))");g.ev("C=__c");return r==='[]'})());
});

/* ===================================================================== */
group('[10] Combats complets et compatibilité avec le reste du jeu',()=>{const g=newGame(9,'g',1);g.w.__adv=g.advance;g.ev(BOT,'bot.js');
 let fights=0,notOver=0,errs=0;const blocked=[],lv={v:2,c:6,f:11,m:16};
 for(const cls of['g','a'])for(const b of['v','c','f','m']){
  for(let i=0;i<3;i++){g.ev(`csStart('${cls}')`);g.ev(`(function(){while(P.lv<${lv[b]}){gain((typeof xpNeed=='function'?xpNeed(P.lv):P.lv*50)-P.xp)}P.xp=0;P.hp=P.hpm})()`);
   g.ev(`startCombat('${b}',{n:${2+i%2}})`);g.advance(3000);const res=g.ev("botFight(ms=>__adv(ms))");fights++;
   if(g.ev("!!(C&&!C.over)")&&res.turns<60){notOver++;blocked.push(`${cls}/${b}/${i}: tour ${res.turns}, état ${g.ev("JSON.stringify({p:[C.pl.x,C.pl.y,C.pl.pm,C.pl.pa,C.pl.st],e:C.en.filter(e=>e.hp>0).map(e=>[e.n,e.hp,e.hpm,e.x,e.y,e.po]),ob:[...C.ob.keys()],reach:[...bfs(C.pl,C.pl.pm).keys()].filter(k=>C.en.some(e=>e.hp>0&&lineClear(...k.split(',').map(Number),e.x,e.y))).length})")}`)}g.ev("if(C){C=null;$('cb').style.display='none'}")}}
 check(`${fights} combats complets (2 classes × 4 biomes) menés par le bot jusqu'au bout, sans combat resté bloqué`,notOver===0,blocked.join(' ; '));
 check('aucune erreur JavaScript pendant ces combats',g.errs.length===0,String(g.errs[0]));
 /* donjon : salle des tournesols + salle des épouvantails + boss (invoque des corbeaux) */
 let dj=0,djBad=0;
 for(const room of[[['Tournesol',7],['Tournesol',7],['Vigne sauvage',7]],[['Épouvantail',8],['Épouvantail',8],['Corbeau',8]],[["L'Épouvantail des Cendres",10]]]){
  for(const cls of['g','a']){g.ev(`csStart('${cls}')`);g.ev("(function(){while(P.lv<9){gain((typeof xpNeed=='function'?xpNeed(P.lv):P.lv*50)-P.xp)}P.xp=0;P.hp=P.hpm})()");
   g.ev(`startCombat('d',{en:[${room.map(([n,l])=>`[dgMon(${JSON.stringify(n)}),${l}]`).join(',')}],nm:'Test donjon',lb:'c',obn:${room.length==1?3:7},boss:${room.length==1?1:0}})`);g.advance(3000);
   const res=g.ev("botFight(ms=>__adv(ms),80)");dj++;if(g.ev("!!(C&&!C.over)")&&res.turns<80)djBad++;g.ev("if(C){C=null;$('cb').style.display='none'}")}}
 check(`${dj} combats de donjon (salle des tournesols, salle des épouvantails, boss) menés jusqu'au bout`,djBad===0&&g.errs.length===0,djBad+' bloqués ; '+g.errs[0]);
 /* sauvegardes : chaque fixture se charge, supporte un combat entier, puis un cycle sauvegarde / rechargement */
 const fx=path.join(__dirname,'fixtures'),files=fs.readdirSync(fx).filter(f=>f.endsWith('.json'));
 for(const f of files){
  const txt=fs.readFileSync(path.join(fx,f),'utf8'),h=loadGame(root,{seed:5,save:txt});h.ev('loadGame()');h.w.__adv=h.advance;h.ev(BOT,'bot.js');
  const k0=h.ev("JSON.stringify(Object.keys(P).sort())"),lv0=h.ev("P.lv"),cls=h.ev("P.cls");
  h.ev("startCombat('c',{n:2})");h.advance(3000);const res=h.ev("botFight(ms=>__adv(ms),60)");
  const k1=h.ev("JSON.stringify(Object.keys(P).sort())");
  check(`${f} : combat entier joué sans erreur, et le héros garde exactement les mêmes champs (aucun champ ajouté par l'IA)`,h.errs.length===0&&k0===k1&&h.ev("!!(C&&C.over)||!C"),String(h.errs[0])+' '+(k0===k1?'':'champs modifiés'));
  h.ev("if(C){C=null;$('cb').style.display='none'}");
  const saved=h.ev("saveGame(1)"),raw=h.w.localStorage.getItem('morvane_save_v2');
  const h2=loadGame(root,{seed:6,save:raw});h2.ev('loadGame()');
  check(`${f} : sauvegarde après combat puis rechargement → même classe, mêmes niveau, XP et PV max`,saved===1&&h2.errs.length===0&&h2.ev("P.cls")===cls&&h2.ev("P.lv")===h.ev("P.lv")&&h2.ev("P.xp")===h.ev("P.xp")&&h2.ev("P.hpm")===h.ev("P.hpm"),String(h2.errs[0]));
  check(`${f} : la sauvegarde ne contient aucune donnée de l'IA ennemie (walk, kt, plan)`,!/"walk"|"kt"|"plan"/.test(raw));
 }
});

console.log(`\n${ko?'✘':'✔'} ${ok} réussi(s), ${ko} échec(s)`);if(ko){console.log('Échecs :\n - '+fails.join('\n - '));process.exit(1)}
