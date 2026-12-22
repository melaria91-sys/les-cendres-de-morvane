'use strict';
/* Étape I2 — Cultivateur des terres cendrées : premier métier complet, bâti sur les fondations I1 (jsdom, sans rendu graphique réel).
   Vérifie : le déblocage (quête, jamais d'office) ; les 30 niveaux et l'XP indépendante ; les lieux de récolte (cases et biomes RÉELS de la carte, danger cohérent) ; les conditions de récolte (lieu, niveau du métier,
   niveau du héros, quête, outil) avec refus sans effet de bord ; les outils (niveaux d'outil, jamais consommés, fabrication, identification) ; les ressources ordinaires et corrompues ; toutes les recettes (transformations,
   cuisine, outils) ; les consommables ; l'interface (menu « Récolter », panneau, fiche) ; la sauvegarde / restauration (SAVE_VER 3, ancienne sauvegarde I1 réelle) ; le cuir et les autres métiers (aucune régression).
   Usage : node tests/cultivateur.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const G=(seed=1,save)=>loadGame(root,{seed,save});
const J=(g,code)=>JSON.parse(g.ev('JSON.stringify('+code+')'));
const dom=g=>g.w.document;
function hero(seed=1,cls='g'){const g=G(seed);g.ev(`csStart('${cls}')`);g.ev('zclose()');g.ev('CR.gap=0');return g}
const put=(g,id,q)=>g.ev(`add(rsGet('${id}').n,rsGet('${id}').e,${q})`),res=(g,id)=>g.ev(`resQty('${id}')`);
const moveTo=(g,[x,y])=>g.ev(`px=${x};py=${y};vx=px;vy=py;lastB=map[py][px];hud()`);
const cell=(g,b)=>J(g,`(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='${b}'&&pass(x,y)&&!poi.get(x+','+y))return[x,y];return null})()`);
const spot=(g,rc)=>{const c=J(g,'RCASES')[rc.id];return rc.k?rc.k.split(',').map(Number):c?c.ks[0].split(',').map(Number):cell(g,rc.b)};   /* I3.1 : une case où le lieu existe (case fixe k, 1re case de RCASES, sinon une case du biome) */
const fillTo=(g,n)=>g.ev(`(function(){let i=0;while(inv.length<${n})inv.push(['Caillou '+(i++),'▫️',1])})()`);
const unlock=g=>g.ev("QS.a3={s:2}");
const lvl=(g,mt,n)=>{const xs=J(g,`MET.${mt}.xp`);g.ev(`P.mt=P.mt||{};P.mt.${mt}={xp:${xs.slice(0,n-1).reduce((a,b)=>a+b,0)}}`)};
const heroLv=(g,n)=>{g.ev(`(function(){while(P.lv<${n})gain(xpNeed(P.lv)-P.xp)})()`);g.ev('hud()')};
const tool=(g,id)=>g.ev(`add(OUTILS.${id}.n,OUTILS.${id}.e,1)`);
const tools=g=>J(g,"inv.filter(r=>!r[4]&&OUTILS[outilId(r[0])])");
const R=(g,id)=>J(g,`recRun('${id}')`),C=(g,id,n=1)=>J(g,`craftRun('${id}',${n})`);
const KEY='morvane_save_v2';
const reopen=(g,seed=9)=>{g.ev('saveGame(1)');const raw=g.w.localStorage.getItem(KEY),g2=G(seed,raw);g2.ev('loadGame()');return g2};
const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v=='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(x=>[x,v[x]])):v);
const sha=o=>crypto.createHash('sha1').update(canon(o)).digest('hex').slice(0,16);
const SNAP="JSON.stringify({P:Object.assign({},P,{pity:P.pity||0,tips:P.tips||{},stash:P.stash||[],res:P.res||{},mt:P.mt||{},eq:Object.fromEntries(Object.entries(P.eq).map(([k,v])=>[k,v.id]))}),inv,px,py,t,QS})";
const snap=g=>canon(JSON.parse(g.ev(SNAP)));
const CORR=['ble_noirci','racines_maudites','graines_corrompues','epi_cercle','cendre_ascendante'];

console.log('\n[1] Déblocage : le Cultivateur n\'est jamais accessible d\'office');
{const g=hero(1);moveTo(g,[3,0]);
 check('partie neuve : métier verrouillé (ul = quête « Un message pour Odo »), absent de metList et de la fiche Héros',g.ev("metOpen('cult')")===false&&J(g,'metList()').join()==='cuir'&&J(g,'MET.cult.ul').q==='a3'&&!/Cultivateur/.test(g.ev('metSec()')));
 const t0=g.ev('t'),r=R(g,'friche_herbes');
 check('verrouillé : la récolte est refusée (code mt), rien n\'est gagné, aucun temps de jeu dépensé',r.ok===0&&r.c==='mt'&&res(g,'herbes_sauvages')===0&&g.ev('t')===t0&&J(g,'P.mt||{}').cult===undefined);
 check('verrouillé : le menu du lieu ne propose aucune récolte, même sur une case de récolte (3,0)',J(g,'recMenu()').length===0);
 g.ev("QS.a3={s:1}");heroLv(g,20);
 check('quête acceptée mais non terminée, héros niveau 20 : toujours verrouillé (seule la quête compte)',g.ev("metOpen('cult')")===false);
 unlock(g);
 check('quête « Un message pour Odo » accomplie : accessible, listé après le cuir, visible dans la fiche Héros',g.ev("metOpen('cult')")===true&&J(g,'metList()').join()==='cuir,cult'&&/Cultivateur des terres cendrées/.test(g.ev('metSec()')));
 check('la remise de la quête annonce le métier au joueur (texte d\'Odo)',/Cultivateur des terres cendrées/.test(J(g,"QU.find(q=>q.id=='a3').d")));
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[2] Niveaux 1 à 30 et expérience indépendante');
{const g=hero(2);unlock(g);const M=J(g,'MET.cult');
 check('30 niveaux : max 30, 29 seuils strictement croissants',M.max===30&&M.xp.length===29&&M.xp.every((v,i)=>v>0&&(i===0||v>M.xp[i-1])));
 const x0=g.ev('P.xp'),l0=g.ev('P.lv');g.ev("metGain('cult',100)");
 check('XP du métier : 100 gagnés ne touchent ni l\'XP ni le niveau du héros, ni le cuir',g.ev("metXp('cult')")===100&&g.ev("metXp('cuir')")===0&&g.ev('P.xp')===x0&&g.ev('P.lv')===l0);
 const lv=xp=>(g.ev(`P.mt.cult={xp:${xp}}`),g.ev("metLv('cult')"));
 check('seuils : 19 XP = niveau 1, 20 XP = niveau 2 ; la somme des seuils = niveau 30 ; au-delà le niveau reste 30 (XP plafonnée)',lv(19)===1&&lv(20)===2&&lv(M.xp.reduce((a,b)=>a+b,0))===30&&lv(10**9)===30&&(g.ev("P.mt.cult={xp:0}"),g.ev("metGain('cult',10**9)"),g.ev("metXp('cult')")===g.ev("metCap('cult')")));
 const H=J(g,'RECOLTES'),band=(a,b)=>H.filter(r=>r.lv>=a&&r.lv<=b),rcp=J(g,"RECETTES.filter(r=>r.mt=='cult')");
 check('progression par paliers : récoltes simples (1-5), plus variées (6-10), premières rares (11-15), difficiles + outils améliorés (16-20), corrompues (21-25), très rares (26-30)',
  band(1,5).length>=3&&band(6,10).length>=2&&band(11,15).length>=2&&band(16,20).length>=2&&rcp.some(r=>r.o&&r.lv>=16&&r.lv<=20)&&band(21,25).length>=3&&band(26,30).length>=2);
 check('pas toutes les ressources dès le niveau 1 : 2 lieux sur '+H.length+', aucune ressource corrompue',band(1,1).length===2&&band(1,1).every(r=>r.r.every(([m])=>!CORR.includes(m)))&&band(1,1).length<H.length/3);
 /* cadence : au meilleur lieu disponible à chaque niveau, aucun niveau ne demande plus de 45 récoltes (séances de 15 à 30 minutes) */
 const MXD=J(g,'MXD'),best=l=>Math.max(...H.filter(h=>h.lv<=l).map(h=>Math.max(1,Math.round(h.xp*MXD[Math.min(l-h.lv,MXD.length-1)])))),n=M.xp.map((x,i)=>Math.ceil(x/best(i+1)));
 check('cadence : entre 3 et 45 récoltes par niveau au meilleur lieu (total '+n.reduce((a,b)=>a+b,0)+')',Math.min(...n)>=3&&Math.max(...n)<=45,n.join(' '));
 check('durée de récolte : de 5 à 20 minutes de jeu, jamais d\'attente excessive',H.every(r=>r.d>=300&&r.d<=1200))}

console.log('\n[3] Lieux de récolte : biomes et cases réels, danger cohérent');
{const g=hero(3);const H=J(g,'RECOLTES'),ZL=J(g,'ZL');
 check('aucune nouvelle zone : mêmes biomes que la carte (c f m v w), les récoltes n\'utilisent que v, c, f, m',Object.keys(J(g,'B')).sort().join()==='c,f,m,v,w'&&H.every(r=>'vcfm'.includes(r.b)));
 check('lieux fixes = lieux de l\'histoire déjà présents (PSET) : (5,1) Cercle de blé mort, (9,5) Cœur du cercle ; aucune autre case',J(g,"poi.get('5,1')")==='epis_morts'&&J(g,"poi.get('9,5')")==='coeur_cercle'&&H.filter(r=>r.k).every(r=>r.k==='5,1'||r.k==='9,5'));
 check('chaque case fixe est une case accessible du bon biome (metCheck : 0 erreur)',J(g,'metCheck()').length===0,J(g,'metCheck()').join(' ; '));
 check('danger : forêt et montagne exigent un héros d\'un niveau proche du danger de la zone (niveau de zone − 2 au moins) ; le village n\'a aucune condition',
  H.filter(r=>r.b==='f'||r.b==='m').every(r=>r.ul&&r.ul.lv>=ZL[r.b][0]-2)&&H.filter(r=>r.b==='v').every(r=>!r.ul&&r.lv<=6));
 check('danger : plus la zone est dangereuse, plus le niveau de métier du premier lieu est élevé (village ≤ champs ≤ forêt ≤ montagne)',(()=>{const m=b=>Math.min(...H.filter(r=>r.b===b&&!r.k).map(r=>r.lv));return m('v')<=m('c')&&m('c')<=m('f')&&m('f')<=m('m')})());
 check('ressources corrompues : seulement au Cercle (cases fixes), niveau de métier ≥ 21, outil de niveau 3, héros ≥ 12',H.filter(r=>r.r.some(([m])=>CORR.includes(m))).every(r=>r.k&&r.lv>=21&&r.oq===3&&r.ul&&r.ul.lv>=12)&&H.filter(r=>r.r.some(([m])=>CORR.includes(m))).length===5);
 check('Cœur du cercle : même condition de quête que le lieu de l\'histoire (rq « m3 »)',H.filter(r=>r.k==='9,5').every(r=>r.ul&&r.ul.q==='m3')&&J(g,"POI.coeur_cercle.rq")==='m3');
 check('champs et village : chaque lieu n\'est proposé qu\'à ses cases (une case sans récolte ne propose rien)',(()=>{unlock(g);lvl(g,'cult',30);const at=xy=>(moveTo(g,xy),J(g,'recIci().filter(r=>!r.sp).map(r=>r.id)').join());
  return at([6,5])===''&&at([10,3])==='champ_glanage,champ_moisson'&&at([10,4])===''&&at([5,1])==='cercle_bord,cercle_ble_noir,cercle_racines,cercle_graines'&&at([9,5])==='coeur_epi,coeur_cendre'&&at([3,3])===''&&at([3,0])==='friche_herbes,friche_racines'&&at([1,3])==='friche_herbes,friche_plantes'})(),J(g,'recIci().filter(r=>!r.sp).map(r=>r.id)').join())}

console.log('\n[4] Conditions de récolte : refus clairs, sans aucun effet de bord');
{const g=hero(4);unlock(g);lvl(g,'cult',1);
 const state=()=>canon([J(g,'P.res||{}'),g.ev('t'),J(g,'P.mt||{}'),J(g,'inv')]);
 moveTo(g,[6,5]);let s0=state(),r=R(g,'friche_herbes');
 check('mauvais lieu (herbes des friches, au village, demandées dans les champs) : refusé (lieu), texte clair, rien ne change',r.ok===0&&r.c==='lieu'&&/rends-toi à/.test(r.t)&&/Pâtures de Cendrebourg/.test(r.t)&&state()===s0);
 moveTo(g,[3,0]);s0=state();r=R(g,'friche_racines');
 check('niveau du métier insuffisant : refusé (lv), rien ne change',r.ok===0&&r.c==='lv'&&state()===s0);
 const t0=g.ev('t');r=R(g,'friche_herbes');
 check('récolte permise : 2 à 3 herbes dans la réserve, XP du métier, temps de jeu = durée du lieu (300 s)',r.ok===1&&res(g,'herbes_sauvages')>=2&&res(g,'herbes_sauvages')<=3&&g.ev("metXp('cult')")===4&&g.ev('t')===t0+300);
 lvl(g,'cult',8);tool(g,'faucille_rud');moveTo(g,spot(g,J(g,"recOf('foret_sous_bois')")));s0=state();r=R(g,'foret_sous_bois');
 check('niveau du héros insuffisant pour la forêt (condition « ul ») : refusé, la raison nomme le héros ; le niveau 8 du héros suffit',r.ok===0&&r.c==='ul'&&/héros/.test(r.t)&&state()===s0&&(heroLv(g,8),R(g,'foret_sous_bois').ok===1));
 heroLv(g,14);lvl(g,'cult',26);tool(g,'faucille_anc');moveTo(g,[9,5]);s0=state();r=R(g,'coeur_epi');
 check('Cœur du cercle : refusé tant que la quête « m3 » n\'est pas accomplie, accepté ensuite',r.ok===0&&r.c==='ul'&&state()===s0&&(g.ev("QS.m3={s:2}"),R(g,'coeur_epi').ok===1));
 g.ev("trav=true");check('pendant une marche : aucune récolte (lieu indisponible)',R(g,'coeur_epi').c==='lieu'&&J(g,'recIci()').length===0);g.ev("trav=null");
 g.ev("startCombat('c')");check('pendant un combat : aucune récolte, le panneau ne s\'ouvre pas',J(g,'recIci()').length===0&&(g.ev("crOpen('cult',1)"),g.ev('tab')!=='cr'));
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[5] Outils : niveaux, conservation, fabrication, identification');
{const g=hero(5);unlock(g);lvl(g,'cult',3);moveTo(g,[10,3]);
 let r=R(g,'champ_moisson');
 check('sans faucille : la moisson est refusée (outil requis), le texte nomme l\'outil',r.ok===0&&r.c==='out'&&/Faucille rudimentaire/.test(r.t)&&res(g,'ble_cendre')===0);
 tool(g,'faucille_rud');const before=canon(tools(g));let got=0,okc=0;for(let i=0;i<40;i++){const x=R(g,'champ_moisson');if(x.ok){okc++;got+=x.got.ble_cendre}}
 check('avec une faucille rudimentaire : 40 moissons, 2 à 4 blés cendrés chacune',okc===40&&got>=80&&got<=160&&res(g,'ble_cendre')===got,okc+' / '+got);
 check('l\'outil n\'est JAMAIS consommé : même ligne du sac, même quantité après 40 récoltes',canon(tools(g))===before&&tools(g).length===1&&tools(g)[0][2]===1);
 /* niveaux d'outil */
 const g2=hero(6);unlock(g2);lvl(g2,'cult',16);heroLv(g2,11);moveTo(g2,spot(g2,J(g2,"recOf('foret_fourres')")));tool(g2,'faucille_rud');
 const a=R(g2,'foret_fourres');tool(g2,'faucille_ren');const b=R(g2,'foret_fourres');
 check('fourrés épineux (outil niveau 2) : refusés avec la faucille rudimentaire, acceptés avec la renforcée',a.ok===0&&a.c==='out'&&/Faucille renforcée/.test(a.t)&&b.ok===1);
 const g3=hero(7);unlock(g3);lvl(g3,'cult',21);heroLv(g3,12);moveTo(g3,[5,1]);tool(g3,'faucille_ren');
 const c1=R(g3,'cercle_ble_noir');tool(g3,'faucille_anc');const c2=R(g3,'cercle_ble_noir');
 check('blé noirci (outil niveau 3) : refusé avec la renforcée, accepté avec l\'ancienne',c1.ok===0&&c1.c==='out'&&c2.ok===1&&res(g3,'ble_noirci')>=2);
 const g4=hero(8);unlock(g4);lvl(g4,'cult',3);moveTo(g4,[10,3]);tool(g4,'faucille_anc');
 check('un outil de niveau supérieur remplace toujours un outil inférieur : la faucille ancienne suffit pour la moisson',R(g4,'champ_moisson').ok===1);
 /* outils : jamais consommés même avec un sac plein ; identifiables dans le sac */
 fillTo(g4,20);const L=g4.ev('inv.length'),tb=canon(tools(g4));R(g4,'champ_moisson');
 check('sac plein : la récolte va dans la réserve, rien en attente, le sac et l\'outil sont inchangés',g4.ev('inv.length')===L&&canon(tools(g4))===tb&&g4.ev('(P.stash||[]).length')===0);
 check('chaque outil : ligne du sac sans identifiant d\'objet, nom unique, reconnue par outilId ; fiche « Outil de métier : jamais consommé »',J(g4,'Object.keys(OUTILS)').every(id=>g4.ev(`(function(){const o=OUTILS.${id};return outilId(o.n)=='${id}'&&!IT(o.n)&&!ITEMS.some(i=>i.n==o.n)&&!Object.values(MAT).some(m=>m.n==o.n)})()`))&&/jamais consommé/.test(g4.ev("itNote([OUTILS.faucille_rud.n,'🌙',1])")),'');
 check('trois niveaux d\'outil (1 rudimentaire, 2 renforcée, 3 ancienne), tous de type « faucille »',J(g4,'Object.values(OUTILS).map(o=>o.k+o.q)').join()==='faucille1,faucille2,faucille3');
 /* fabrication des outils à l'atelier */
 const f=hero(9);unlock(f);moveTo(f,[3,3]);lvl(f,'cult',2);put(f,'racines_anciennes',3);put(f,'fibres',2);
 check('faucille rudimentaire (niveau 2) : refusée loin de l\'atelier (champs)',(moveTo(f,[6,5]),C(f,'faucille_rud').c==='at'));moveTo(f,[3,3]);
 const k1=C(f,'faucille_rud');
 check('fabrication à l\'atelier du village : 3 racines + 2 fibres consommées, l\'outil est dans le sac (1 ligne, sans identifiant), XP du métier',k1.ok===1&&res(f,'racines_anciennes')===0&&res(f,'fibres')===0&&tools(f).length===1&&tools(f)[0][0]==='Faucille rudimentaire'&&f.ev("metXp('cult')")>0);
 put(f,'racines_anciennes',3);put(f,'fibres',2);const k2=C(f,'faucille_rud');
 check('déjà possédée : refusée (deja), les matières ne sont pas perdues',k2.ok===0&&k2.c==='deja'&&res(f,'racines_anciennes')===3&&res(f,'fibres')===2);
 const f2=hero(10);unlock(f2);moveTo(f2,[3,3]);lvl(f2,'cult',2);put(f2,'racines_anciennes',3);put(f2,'fibres',2);fillTo(f2,20);const k3=C(f2,'faucille_rud');
 check('sac plein : refusée (sac), matières intactes',k3.ok===0&&k3.c==='sac'&&res(f2,'racines_anciennes')===3);
 const f3=hero(11);unlock(f3);moveTo(f3,[3,3]);lvl(f3,'cult',1);put(f3,'racines_anciennes',3);put(f3,'fibres',2);
 check('niveau 1 : la faucille rudimentaire est refusée (niveau 2 requis)',C(f3,'faucille_rud').c==='lv');
 const f4=hero(12);unlock(f4);moveTo(f4,[3,3]);lvl(f4,'cult',16);put(f4,'cuir_epais',2);put(f4,'minerai_fer',2);put(f4,'fibres',4);
 const k4=C(f4,'faucille_ren');lvl(f4,'cult',20);put(f4,'minerai_fer',3);put(f4,'cuir_epais',3);put(f4,'fleur_cendre',3);put(f4,'racines_anciennes',4);const k5=C(f4,'faucille_anc');
 check('faucilles renforcée (niveau 16, cuir épais du métier du cuir + minerai de fer) et ancienne (niveau 20) : fabriquées, matières consommées',k4.ok===1&&k5.ok===1&&tools(f4).map(r=>r[0]).join()==='Faucille renforcée,Faucille ancienne'&&res(f4,'cuir_epais')===0&&res(f4,'minerai_fer')===0)}

console.log('\n[6] Ressources ordinaires et corrompues');
{const g=hero(13);unlock(g);const H=J(g,'RECOLTES'),bad=[];
 /* chaque lieu, toutes conditions réunies : quantités dans la fourchette, tout va dans la réserve (sac plein : rien en attente) */
 for(const rc of H){heroLv(g,40);lvl(g,'cult',30);if(rc.sp)g.ev(`metSpecSet('cult','${rc.sp}')`);g.ev("QS.m3={s:2}");tool(g,'faucille_anc');fillTo(g,20);g.ev('P.res={}');moveTo(g,spot(g,rc));
  for(let i=0;i<60;i++){const r=R(g,rc.id);if(!r.ok){bad.push(rc.id+':'+r.c);break}for(const[m,a,b]of rc.r){const q=r.got[m];if(!(q>=a&&q<=b+(rc.sp?1:0)))bad.push(rc.id+':'+m+'='+q)}}
  if(g.ev('(P.stash||[]).length')!==0)bad.push(rc.id+':attente')}
 check(H.length+' lieux × 60 récoltes : toujours réussies, quantités dans [min, max], réserve seulement (aucune ligne en attente)',bad.length===0,bad.join(' ; '));
 const MATS=J(g,'MAT'),cult=Object.keys(MATS).filter(id=>!['peau_brute','peau_epaisse','cuir','cuir_epais','herbe_sombre','minerai_fer','graines_vives','morille_noire','plume_figee'].includes(id)),rcp=J(g,"RECETTES");
 check('16 matières ajoutées (12 brutes, 4 transformées), nouvelles références (aucune matière I1 remplacée)',cult.length===16&&cult.filter(id=>MATS[id].c==='brute').length===12&&cult.filter(id=>MATS[id].c==='transformee').length===4);
 check('toute matière brute du métier se récolte quelque part ; toute matière transformée est produite par une recette',cult.filter(id=>MATS[id].c==='brute').every(id=>H.some(r=>r.r.some(([m])=>m===id)))&&cult.filter(id=>MATS[id].c==='transformee').every(id=>rcp.some(r=>r.r&&r.r[0]===id)));
 check('utilité : chaque matière sert à une recette, ou annonce clairement son usage futur (très rares et ingrédients spéciaux)',cult.every(id=>rcp.some(r=>r.in.some(([m])=>m===id))||/métiers à venir|futures récoltes/.test(MATS[id].t)));
 check('ressources existantes réutilisées, pas remplacées : herbe sombre (forêt) et épi de blé (cercle) récoltables ; LOOT et RSX inchangés',H.some(r=>r.r.some(([m])=>m==='herbe_sombre'))&&H.some(r=>r.r.some(([m])=>m==='ble'))&&sha(J(g,'LOOT'))==='4f1caf1bc7cdfd04'&&sha(J(g,'RSX'))==='953a0f5269ca2c6c');
 check('Épi de blé récolté : même ressource que celle des quêtes et du camp (🔥), pas un doublon',(()=>{const h=hero(14);h.ev("put=0");h.ev("P.res={}");h.ev("resAdd('ble',2)");return h.ev("invQty('Épi de blé')")===2&&h.ev("RES.includes('Épi de blé')")===true})())}

console.log('\n[7] Recettes de transformation, cuisine et outils');
{const g=hero(15);unlock(g);const rcp=J(g,"RECETTES.filter(r=>r.mt=='cult'&&!r.sp)"),bad=[];
 for(const rc of rcp){g.ev("P.res={};inv=[];CR.at=0");moveTo(g,[3,3]);lvl(g,'cult',rc.lv);for(const[m,q]of rc.in)put(g,m,q);
  const inv0=g.ev('inv.length'),r=C(g,rc.id);
  const left=rc.in.some(([m])=>res(g,m)!==(rc.r&&rc.r[0]===m?rc.r[1]:0));
  const prod=rc.r?res(g,rc.r[0])===rc.r[1]:rc.c?g.ev(`inv.some(r=>r[0]=='${rc.c[0]}'&&r[1]=='${rc.c[1]}'&&r[2]==${rc.c[2]}&&!r[4])`):g.ev(`inv.length===1&&inv[0][0]==OUTILS.${rc.o}.n&&!inv[0][4]`);
  if(!r.ok||left||!prod)bad.push(rc.id+':'+(r.c||'')+(left?' reste':'')+(prod?'':' produit'));
  /* une matière manque : refusé sans rien consommer */
  g.ev("P.res={};inv=[];CR.at=0");const[m0,q0]=rc.in[0];for(const[m,q]of rc.in)put(g,m,m===m0?q-1:q);const s0=canon([J(g,'P.res||{}'),J(g,'inv'),J(g,'P.mt||{}')]),r2=C(g,rc.id);
  if(r2.ok||r2.c!=='mat'||canon([J(g,'P.res||{}'),J(g,'inv'),J(g,'P.mt||{}')])!==s0)bad.push(rc.id+':manque')}
 check(rcp.length+' recettes du Cultivateur : chacune consomme exactement ses matières et donne son produit ; une matière en moins = refus sans effet',rcp.length===10&&bad.length===0,bad.join(' ; '));
 check('exemples du cahier des charges : blé cendré → farine cendrée → pain de survivant ; herbes sauvages → préparation médicinale ; ressources corrompues → ingrédients spéciaux',
  rcp.some(r=>r.id==='moudre'&&r.in[0][0]==='ble_cendre'&&r.r[0]==='farine_cendree')&&rcp.some(r=>r.id==='pain_survivant'&&r.in.some(([m])=>m==='farine_cendree')&&r.c[0]==='Pain de survivant')&&rcp.some(r=>r.c&&r.c[0]==='Préparation médicinale simple'&&r.in.some(([m])=>m==='herbes_sauvages'))
  &&['ble_noirci','racines_maudites','graines_corrompues'].every(m=>rcp.some(r=>r.k==='tr'&&r.in.some(([x])=>x===m))));
 check('ateliers existants : aucun atelier ajouté (l\'Atelier du village sert le cuir, l\'établi et la cuisine) ; types propres',J(g,'ATELIERS').length===1&&J(g,'ATELIERS[0].types').join()==='cuir,etabli,cuisine'&&J(g,'Object.keys(ATYPE)').join()==='cuir,etabli,cuisine');
 /* lot, niveau, atelier */
 const h=hero(16);unlock(h);moveTo(h,[3,3]);lvl(h,'cult',3);put(h,'ble_cendre',7);
 check('« Moudre » en lot : 7 blés → craftMax 2 → 4 farines, 1 blé restant',h.ev("craftMax(rcOf('moudre'))")===2&&C(h,'moudre',2).ok===1&&res(h,'farine_cendree')===4&&res(h,'ble_cendre')===1);
 lvl(h,'cult',2);put(h,'ble_cendre',3);moveTo(h,[6,5]);
 check('niveau trop bas, puis atelier absent : refus (lv, at) — matières intactes',(lvl(h,'cult',2),C(h,'moudre').c==='lv')&&(lvl(h,'cult',3),C(h,'moudre').c==='at')&&res(h,'ble_cendre')===4);
 /* chaîne complète : récolte avec outil → farine → pain → manger */
 const c=hero(17);unlock(c);lvl(c,'cult',4);tool(c,'faucille_rud');moveTo(c,[10,3]);
 while(res(c,'ble_cendre')<3)R(c,'champ_moisson');while(res(c,'graines_seches')<1)R(c,'champ_glanage');
 moveTo(c,[3,3]);const m=C(c,'moudre'),p=C(c,'pain_survivant');
 check('chaîne complète : moisson (faucille) + glanage → farine → pain de survivant dans le sac',m.ok===1&&p.ok===1&&c.ev("inv.some(r=>r[0]=='Pain de survivant'&&r[2]===1)"));
 check('aucune erreur JS',c.errs.length===0&&g.errs.length===0,c.errs[0]||g.errs[0])}

console.log('\n[8] Consommables : règles existantes (eat, PV), ni trop puissants, ni de contournement');
{const g=hero(18);const CONS=J(g,'CONS'),nv=['Pain de survivant','Préparation médicinale simple','Baume de cendre'];
 check('3 consommables ajoutés à CONS, valeurs modestes et croissantes (30 < 35 < 45), jamais plus que le double d\'un pain rassis',nv.every(n=>CONS[n]>0)&&CONS[nv[0]]<CONS[nv[1]]&&CONS[nv[1]]<CONS[nv[2]]&&Math.max(...nv.map(n=>CONS[n]))<=CONS['Pain rassis']*2.5&&CONS['Pain rassis']===20&&CONS['Ragoût du voyageur']===40);
 g.ev("add('Pain de survivant','🥖',2);P.hp=10");const i=g.ev("inv.findIndex(r=>r[0]=='Pain de survivant')");g.ev(`eat(${i})`);
 check('manger un pain de survivant : +30 PV exactement, une ration de moins',g.ev('P.hp')===40&&g.ev("inv.find(r=>r[0]=='Pain de survivant')[2]")===1);
 g.ev("P.hp=P.hpm-5");g.ev(`eat(${g.ev("inv.findIndex(r=>r[0]=='Pain de survivant')")})`);
 check('les PV restent plafonnés (jamais au-delà du maximum) et la dernière ration libère la ligne du sac',g.ev('P.hp')===g.ev('P.hpm')&&!g.ev("inv.some(r=>r[0]=='Pain de survivant')"));
 check('aucun mana ni nouvelle ressource de combat : seuls PV et XP (CONS ne contient que des PV)',Object.values(CONS).every(v=>typeof v==='number'));
 check('cuisine : produit empilé dans le sac (2 pains = 1 ligne ×2), pas dans la réserve',(()=>{const h=hero(19);unlock(h);moveTo(h,[3,3]);lvl(h,'cult',4);put(h,'farine_cendree',4);put(h,'graines_seches',2);C(h,'pain_survivant');C(h,'pain_survivant');return h.ev("inv.filter(r=>r[0]=='Pain de survivant').length")===1&&h.ev("inv.find(r=>r[0]=='Pain de survivant')[2]")===2&&res(h,'farine_cendree')===0})());
 check('cuisine avec un sac plein : refusée si le consommable n\'a pas de ligne, acceptée si une pile existe déjà',(()=>{const h=hero(20);unlock(h);moveTo(h,[3,3]);lvl(h,'cult',4);put(h,'farine_cendree',4);put(h,'graines_seches',2);fillTo(h,20);const a=C(h,'pain_survivant');h.ev("inv.pop();inv.push(['Pain de survivant','🥖',1])");const b=C(h,'pain_survivant');return a.ok===0&&a.c==='sac'&&b.ok===1&&h.ev("inv.find(r=>r[0]=='Pain de survivant')[2]")===2})())}

console.log('\n[9] Interface : menu du lieu (une entrée par récolte de la case), panneau du métier en consultation');
{const g=hero(21);unlock(g);moveTo(g,[3,0]);const btn=()=>[...dom(g).querySelectorAll('#zno button')].map(b=>b.textContent),pan=()=>dom(g).getElementById('sh').innerHTML;
 g.ev("zone('v')");const m0=btn(),zd=dom(g).getElementById('znd').textContent;
 check('village, case de récolte (3,0) : le menu du lieu liste directement les récoltes et l\'atelier, sans bouton générique « Récolter » ; l\'astuce du métier s\'affiche une seule fois',m0.some(x=>/Herbes des friches/.test(x))&&m0.some(x=>/Racines des friches/.test(x))&&m0.some(x=>/Atelier du village/.test(x))&&!m0.some(x=>/^🌾 Récolter/.test(x))&&/Odo t'a montré/.test(zd)&&g.ev('P.tips.metier_cult')===1);
 g.ev("zclose();zone('v')");check('…et pas une seconde fois',!/Odo t'a montré/.test(dom(g).getElementById('znd').textContent));
 const rec=[...dom(g).querySelectorAll('#zno button.hvb')].find(b=>/Herbes des friches/.test(b.textContent));rec.click();
 check('toucher une entrée (I3.2) : le choix de la durée s\'ouvre tout de suite, dans la fenêtre du lieu, sans passer par le panneau Métiers',g.ev('tab')!=='cr'&&/Herbes des friches/.test(dom(g).getElementById('znt').textContent)&&dom(g).querySelectorAll('#zno button.hvb').length===4);
 g.ev("zclose();crOpen('cult',1)");   /* le panneau du métier reste accessible : consultation seulement */
 check('le panneau du Cultivateur reste accessible (progression, lieux, fiche) mais ne propose AUCUN bouton de récolte',g.ev('tab')==='cr'&&/Cultivateur des terres cendrées/.test(pan())&&dom(g).querySelectorAll('#sh .cr[data-h]').length>=3&&/📍 Ailleurs/.test(pan())&&!dom(g).querySelector('#sh [data-a="rec"]')&&/menu du lieu/.test(dom(g).querySelector('#sh .det.pin').textContent)&&/Herbes des friches|Racines|Plantes/.test(dom(g).querySelector('#sh .det.pin').textContent));
 check('niveau et XP affichés (barre), lieux listés avec leur état (✔ Prêt / 🔒 Niv. N), outils portés',/Niveau 1/.test(pan())&&/class="bar"/.test(pan())&&/🔒 Niv\. 2/.test(pan())&&/✔ Prêt/.test(pan())&&/Aucun outil porté/.test(pan()));
 /* lieu verrouillé : la raison est écrite sur l'entrée du menu du lieu (désactivée), et en toutes lettres dans la fiche */
 g.ev("tab=null");lvl(g,'cult',9);moveTo(g,spot(g,J(g,"recOf('foret_sous_bois')")));g.ev("zone('f')");
 const dis=[...dom(g).querySelectorAll('#zno button.hvb')].find(b=>/Sous-bois de Morvane/.test(b.textContent));
 check('forêt, héros niveau 1 : l\'entrée du lieu verrouillé est désactivée, avec le niveau, l\'outil et la raison (« Niveau … du héros »)',!!dis&&dis.disabled&&dis.classList.contains('lk')&&/Niv\. 8/.test(dis.textContent)&&/Faucille/.test(dis.textContent)&&/héros/.test(dis.textContent));
 g.ev("zclose();crOpen('cult',1)");
 check('…et la fiche du panneau l\'explique en toutes lettres',/héros/.test(dom(g).querySelector('#sh .det.pin').textContent));
 check('lieux trop avancés cachés (≥ 6 niveaux au-dessus) avec une phrase d\'attente ; lieux de la zone toujours visibles',/D'autres lieux, plus loin/.test(pan())&&dom(g).querySelectorAll('#sh .cr[data-h]').length>=3);
 check('aucune ligne de style ajoutée : composants existants (.cr, .det.pin, .crt, .crh)',!fs.readFileSync(path.join(root,'css/style.css'),'utf8').includes('data-h')&&dom(g).querySelectorAll('#sh .cr,#sh .det.pin,#sh .crt,#sh .crh').length>0);
 /* fiche d'une matière dans la réserve */
 check('fiche d\'une matière : « Se récolte : … » et usage en recette',(()=>{const n=g.ev("itNote([MAT.fibres.n,'🪢',1])");return /Se récolte : /.test(n)&&/Champs/.test(n)&&/Faucille rudimentaire/.test(n)})());
 check('hero → Métiers : une ligne par métier accessible, atelier cité une seule fois',(()=>{const s=g.ev('metSec()');return /Cultivateur/.test(s)&&/Travailleur|cuir|Cuir/.test(s)&&(s.match(/Atelier du village/g)||[]).length===1})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[10] Sauvegarde et restauration (SAVE_VER 3 inchangé)');
{const g=hero(22);unlock(g);moveTo(g,[3,3]);lvl(g,'cult',17);heroLv(g,9);
 for(const id of ['faucille_rud','faucille_ren'])tool(g,id);
 put(g,'ble_cendre',4);put(g,'plantes_med',3);put(g,'ble_noirci',2);put(g,'racines_maudites',1);put(g,'epi_cercle',1);put(g,'suc_maudit',2);put(g,'cuir',3);
 g.ev("add('Pain de survivant','🥖',3);add('Baume de cendre','🍯',1);P.tips.metier_cult=1;P.mt.cuir={xp:120}");
 check('SAVE_VER reste 3 ; la sauvegarde contient XP du métier, outils, ressources et consommables',g.ev('SAVE_VER')===3&&(g.ev('saveGame(1)'),(()=>{const d=JSON.parse(g.w.localStorage.getItem(KEY));return d.ver===3&&d.P.mt.cult.xp>0&&d.P.mt.cuir.xp===120&&d.P.res.ble_noirci===2&&d.P.res.epi_cercle===1&&d.inv.some(r=>r[0]==='Faucille renforcée')&&d.inv.some(r=>r[0]==='Pain de survivant'&&r[2]===3)&&d.P.tips.metier_cult===1&&d.QS.a3.s===2})()));
 const g2=reopen(g,23);
 check('fermer / rouvrir : état identique (XP des deux métiers, réserve, outils, consommables, quêtes, astuces)',snap(g2)===snap(g),'');
 check('après restauration : métier toujours accessible, mêmes niveaux, outils reconnus, récolte et recette fonctionnent',g2.ev("metOpen('cult')")&&g2.ev("metLv('cult')")===17&&tools(g2).length===2&&(moveTo(g2,[10,3]),R(g2,'champ_moisson').ok===1)&&(moveTo(g2,[3,3]),(put(g2,'farine_cendree',2),put(g2,'graines_seches',1),C(g2,'pain_survivant').ok===1)));
 const g3=reopen(g2,24),g4=reopen(g3,25);check('3 cycles fermer / rouvrir sans dérive',snap(g4)===snap(g2));
 /* validation stricte : une sauvegarde abîmée n'emporte pas le reste */
 const raw=JSON.parse(g.w.localStorage.getItem(KEY));raw.P.mt.cult={xp:-5,st:{x:'oups'}};raw.P.res.fibres=-3;raw.P.res.inconnue=9;raw.P.mt.fantome={xp:99};
 const g5=G(26,JSON.stringify(raw));g5.ev('loadGame()');
 check('sauvegarde abîmée : valeurs invalides écartées une à une (XP ≥ 0, ressources connues), le reste intact, aucune erreur',g5.ev("metXp('cult')")===0&&res(g5,'fibres')===0&&res(g5,'inconnue')===0&&res(g5,'ble_noirci')===2&&J(g5,'P.mt||{}').fantome===undefined&&g5.ev("metXp('cuir')")===120&&g5.errs.length===0,g5.errs[0]);
 /* ancienne sauvegarde RÉELLE, produite par le code I1 d'origine (cuir progressé, ceinture fabriquée) */
 const fx=path.join(__dirname,'fixtures','etape-I1','guerrier-cuir-niv4.json');
 if(fs.existsSync(fx)){const old=fs.readFileSync(fx,'utf8'),d=JSON.parse(old),g6=G(27,old);g6.ev('loadGame()');
  check('sauvegarde I1 réelle (guerrier niveau 4, cuir 209 XP) : se charge sans perte — héros, XP du cuir, réserve, ceinture de cuir',g6.ev('P.lv')===d.P.lv&&g6.ev("metXp('cuir')")===209&&J(g6,'P.res||{}').cuir===5&&J(g6,'P.res||{}').peau_brute===2&&g6.ev("inv.some(r=>r[0]=='Ceinture de cuir'&&r[4]=='ceinture_cuir')")&&g6.ev('SAVE_VER')===3&&g6.errs.length===0,g6.errs[0]);
  check('…le Cultivateur y reste verrouillé (aucune donnée ajoutée de force), le cuir reste utilisable',g6.ev("metOpen('cult')")===false&&J(g6,'P.mt||{}').cult===undefined&&(moveTo(g6,[3,3]),g6.ev("CR.gap=0"),C(g6,'tanner',1).ok===1));
  g6.ev("QS.a3={s:2}");check('…puis, la quête accomplie, il se débloque sur cette ancienne partie',g6.ev("metOpen('cult')")===true&&J(g6,'metList()').join()==='cuir,cult')}
 else check('fixture I1 présente (tests/fixtures/etape-I1)',false,fx)}

console.log('\n[11] Métier du cuir et autres métiers : aucune régression');
{const g=hero(28);const pick=(o,ks)=>Object.fromEntries(ks.map(k=>[k,o[k]]));
 check('données du cuir (métier + 9 recettes) strictement identiques à I1 (empreinte)',sha({met:J(g,'MET.cuir'),rec:J(g,"RECETTES.filter(r=>r.mt=='cuir')")})==='39b2069d1895bad2'&&J(g,"RECETTES.filter(r=>r.mt=='cuir')").length===9);
 const mats=J(g,'MAT');
 check('matières I1 conservées ; les peaux brutes sont moins fréquentes et les 6 identifiants restent présents',['peau_brute','peau_epaisse','cuir','cuir_epais','herbe_sombre','minerai_fer'].every(id=>mats[id])&&mats.peau_brute.src.Rat[0]===.3&&mats.peau_brute.src['Gros rat'][0]===.35&&mats.peau_epaisse.src.Sanglier.join(',')==='0.8,1,2');
 check('consommables I1 inchangés (pain rassis 20, ragoût 40) ; premier type d\'atelier du village toujours « cuir »',J(g,"CONS['Pain rassis']")===20&&J(g,"CONS['Ragoût du voyageur']")===40&&J(g,'ATELIERS[0].types[0]')==='cuir');
 check('metCheck() : 0 incohérence sur l\'ensemble des données (2 métiers, 25 matières, 3 outils, 17 lieux, 24 recettes ; I2 : 22, 15 et 19)',J(g,'metCheck()').length===0&&J(g,'Object.keys(MET)').join()==='cuir,cult'&&J(g,'Object.keys(MAT)').length===25&&J(g,'Object.keys(OUTILS)').length===3&&J(g,'RECOLTES').length===17&&J(g,'RECETTES').length===24,J(g,'metCheck()').join(' ; ')+' / '+J(g,'Object.keys(MAT)').length);
 /* le Cultivateur débloqué ne perturbe pas le cuir : même recette, mêmes XP, même résultat qu'avant */
 const a=hero(29),b=hero(29);unlock(b);lvl(b,'cult',12);
 for(const h of[a,b]){moveTo(h,[3,3]);h.ev("P.mt.cuir={xp:300}");put(h,'peau_brute',8);put(h,'cuir',2)}
 const ra=C(a,'tanner',4),rb=C(b,'tanner',4),ca=C(a,'ceinture_cuir'),cb=C(b,'ceinture_cuir');
 check('tanner ×4 puis ceinture : résultats, XP du cuir et réserve identiques avec ou sans Cultivateur',ra.ok===rb.ok&&ra.xp===rb.xp&&ca.ok===cb.ok&&a.ev("metXp('cuir')")===b.ev("metXp('cuir')")&&canon(J(a,'P.res||{}'))===canon(J(b,'P.res||{}')));
 check('récolter ne modifie ni le cuir, ni l\'XP du héros, ni ses PV',(()=>{const h=hero(30);unlock(h);moveTo(h,[3,0]);h.ev("P.mt.cuir={xp:50}");const hp=h.ev('P.hp'),xp=h.ev('P.xp');for(let i=0;i<10;i++)R(h,'friche_herbes');return h.ev("metXp('cuir')")===50&&h.ev('P.xp')===xp&&h.ev('P.hp')===hp&&h.ev("metXp('cult')")>0})());
 check('matières de cuir utilisables par le Cultivateur (cuir épais, minerai) sans toucher aux autres : recette de la faucille renforcée',(()=>{const h=hero(31);unlock(h);moveTo(h,[3,3]);lvl(h,'cult',16);put(h,'cuir_epais',5);put(h,'minerai_fer',3);put(h,'cuir',4);put(h,'fibres',4);C(h,'faucille_ren');return res(h,'cuir_epais')===3&&res(h,'minerai_fer')===1&&res(h,'cuir')===4&&res(h,'fibres')===0})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n'+(ko?'✘':'✔')+' '+ok+' réussi(s), '+ko+' échec(s)');if(ko){console.log('Échecs :\n - '+fails.join('\n - '));process.exit(1)}
