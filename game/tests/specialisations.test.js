'use strict';
/* Étape I3 — Spécialisations du Cultivateur (Gardien des semences / Veilleur de la corruption) et ressources corrompues (jsdom, sans rendu graphique réel).
   Vérifie : les données (propriété « cor », identifiants et contenu I2 inchangés, plafonds des bonus) ; le déblocage au niveau prévu ; le choix exclusif et définitif ; sa sauvegarde / restauration (SAVE_VER 3) ;
   les effets RÉELS sur les récoltes (quantités, XP, trouvailles : mesurés sur des centaines de récoltes) ; la différence ordinaires / corrompues dans les interfaces ; les nouvelles recettes ; les anciennes recettes
   (sans voie, avec chaque voie) ; le métier du cuir ; les anciennes sauvegardes ; l'inventaire et la réserve ; l'interface de choix ; l'équilibrage.
   Usage : node tests/specialisations.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const G=(seed=1,save)=>loadGame(root,{seed,save});
const J=(g,code)=>JSON.parse(g.ev('JSON.stringify('+code+')'));
const dom=g=>g.w.document,KEY='morvane_save_v2';
const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v=='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(x=>[x,v[x]])):v);
const sha=o=>crypto.createHash('sha1').update(canon(o)).digest('hex').slice(0,16);
const SNAP="JSON.stringify({P:Object.assign({},P,{pity:P.pity||0,tips:P.tips||{},stash:P.stash||[],res:P.res||{},mt:P.mt||{},eq:Object.fromEntries(Object.entries(P.eq).map(([k,v])=>[k,v.id]))}),inv,px,py,t,QS})";
const snap=g=>canon(JSON.parse(g.ev(SNAP)));
/* un héros neuf ; le Cultivateur est débloqué (quête a3) sauf demande contraire */
function hero(seed=1,{lock}={}){const g=G(seed);g.ev("csStart('g')");g.ev('zclose()');g.ev('CR.gap=0');if(!lock)g.ev("QS.a3={s:2}");return g}
const put=(g,id,q)=>g.ev(`resAdd('${id}',${q})`),res=(g,id)=>g.ev(`resQty('${id}')`);
const moveTo=(g,[x,y])=>g.ev(`px=${x};py=${y};vx=px;vy=py;lastB=map[py][px];hud()`);
const cell=(g,b)=>J(g,`(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='${b}'&&pass(x,y)&&!poi.get(x+','+y))return[x,y];return null})()`);
const fillTo=(g,n)=>g.ev(`(function(){let i=0;while(inv.length<${n})inv.push(['Caillou '+(i++),'▫️',1])})()`);
/* niveau d'un métier (XP au seuil exact) ; la voie choisie est conservée */
const lvl=(g,n,mt='cult')=>{const xs=J(g,`MET.${mt}.xp`);g.ev(`P.mt=P.mt||{};P.mt.${mt}=Object.assign(P.mt.${mt}||{},{xp:${xs.slice(0,n-1).reduce((a,b)=>a+b,0)}})`)};
const heroLv=(g,n)=>{g.ev(`(function(){while(P.lv<${n})gain(xpNeed(P.lv)-P.xp)})()`);g.ev('hud()')};
const tool=(g,id)=>g.ev(`add(OUTILS.${id}.n,OUTILS.${id}.e,1)`);
const spec=(g,id)=>J(g,`metSpecSet('cult','${id}')`);
const C=(g,id,n=1)=>J(g,`craftRun('${id}',${n})`);
/* héros prêt à récolter partout : niveau 40, Cultivateur au niveau lv, voie sp (facultative), faucille ancienne */
function farmer(seed,lv,sp){const g=hero(seed);heroLv(g,40);lvl(g,lv);if(sp&&!spec(g,sp).ok)throw new Error('voie refusée : '+sp);g.ev("QS.m3={s:2}");tool(g,'faucille_anc');return g}
/* n récoltes du lieu id (au bon endroit) : renvoie [{got, bo, fd, xp, t}] */
const spot=(g,rc)=>{const c=J(g,'RCASES')[rc.id];return rc.k?rc.k.split(',').map(Number):c?c.ks[0].split(',').map(Number):cell(g,rc.b)};   /* I3.1 : une case où le lieu existe */
const many=(g,id,n)=>{const rc=J(g,`recOf('${id}')`);moveTo(g,spot(g,rc));
 return J(g,`(function(){const o=[];for(let i=0;i<${n};i++){const r=recRun('${id}');o.push(r.ok?{got:r.got,bo:r.bo,fd:r.fd,xp:r.xp,t:r.t}:{c:r.c,t:r.t})}return o})()`)};
const qs=(a,m)=>a.map(r=>r.got[m]||0),mean=a=>a.reduce((s,x)=>s+x,0)/a.length,mn=a=>Math.min(...a),mx=a=>Math.max(...a);
const N=2000;
const V_ID=['ble_noirci','racines_maudites','graines_corrompues','epi_cercle','cendre_ascendante','farine_noircie','suc_maudit','morille_noire','plume_figee'];
const I3_MAT=['graines_vives','morille_noire','plume_figee'],I3_CONS=['Galette du semeur','Potée du gardien','Infusion de morilles','Pain noir','Onguent du veilleur'];

console.log('\n[1] Données : propriété « cor », contenu I2 intact, plafonds des bonus');
{const g=hero(1);const M=J(g,'MET.cult'),MAT=J(g,'MAT'),sp=M.sp;
 check('metCheck() : 0 incohérence (spécialisations, effets, ressources corrompues, lieux et recettes réservés)',J(g,'metCheck()').length===0,J(g,'metCheck()').join(' ; '));
 check('deux voies exclusives : Gardien des semences et Veilleur de la corruption, identifiants distincts',sp.length===2&&sp[0].id==='gardien'&&sp[1].id==='veilleur'&&sp[0].n==='Gardien des semences'&&sp[1].n==='Veilleur de la corruption');
 check('niveau du choix = niveau prévu dans les données existantes (15), identique pour les deux voies',sp.every(s=>s.lv===15));
 check('bonus raisonnables : chaque chance ≤ 50 % (qo, qc, xo, fd), l\'orientation de chaque voie est distincte (le Gardien n\'a pas qc, le Veilleur n\'a ni qo ni xo)',
  sp.every(s=>Object.entries(s.fx).every(([k,v])=>k=='fd'?v.every(z=>z[1]>0&&z[1]<=.5):v>0&&v<=.5))&&sp[0].fx.qo>0&&sp[0].fx.qc===undefined&&sp[1].fx.qc>0&&sp[1].fx.qo===undefined&&sp[1].fx.xo===undefined);
 check('propriété commune « cor » : exactement 9 ressources corrompues (les 7 corrompues de l\'étape I2 + 2 nouvelles), toutes les autres sont ordinaires',
  Object.keys(MAT).filter(k=>MAT[k].cor).sort().join()===V_ID.slice().sort().join()&&Object.keys(MAT).filter(k=>MAT[k].cor!==undefined).every(k=>MAT[k].cor===1));
 check('isCor / rcCor : vrai pour une ressource corrompue, faux pour les ordinaires (blé cendré, semence purifiée, ressources de LOOT), faux pour une ressource inconnue',
  g.ev("isCor('ble_noirci')")===true&&g.ev("isCor('morille_noire')")===true&&g.ev("isCor('ble_cendre')")===false&&g.ev("isCor('semence_purifiee')")===false&&g.ev("isCor('herbe_sombre')")===false&&g.ev("isCor('ble')")===false&&g.ev("isCor('nimporte')")===false);
 check('une ressource ordinaire de LOOT / RSX n\'est jamais corrompue ; aucune ressource du cuir n\'est corrompue',Object.values(J(g,'RSX')).every(r=>!r.cor)&&['peau_brute','peau_epaisse','cuir','cuir_epais','herbe_sombre','minerai_fer'].every(k=>!MAT[k].cor));
 const old=Object.keys(MAT).filter(k=>!I3_MAT.includes(k));
 check('identifiants existants INCHANGÉS : les 22 matières de l\'étape I2 sont là, avec le même nom, le même emoji, la même catégorie (empreinte de l\'original)',old.length===22&&sha(Object.fromEntries(old.map(k=>[k,[MAT[k].n,MAT[k].e,MAT[k].c]])))==='b3472408a6f1a857');
 check('3 nouvelles matières, nouveaux identifiants (graines_vives ordinaire ; morille_noire et plume_figee corrompues)',I3_MAT.every(k=>MAT[k])&&!MAT.graines_vives.cor&&MAT.morille_noire.cor===1&&MAT.plume_figee.cor===1&&Object.keys(MAT).length===25);
 const rcs=J(g,'RECETTES'),hv=J(g,'RECOLTES'),cons=J(g,'CONS');
 check('contenu I2 intact bit à bit : 19 recettes, 15 lieux de récolte et les 8 plats d\'avant (empreintes de l\'original) ; seuls s\'y ajoutent 5 recettes, 2 lieux et 5 plats',
  sha(rcs.filter(r=>!r.sp).map(r=>[r.id,r.mt,r.lv,r.in,r.r||r.i||r.o||r.c,r.xp,r.at]))==='8d64ee871201d5a8'&&sha(hv.filter(r=>!r.sp))==='a6c6eb54c5bf0687'&&sha(Object.fromEntries(Object.entries(cons).filter(([k])=>!I3_CONS.includes(k))))==='c6b385fb5c5c308e'&&rcs.filter(r=>r.sp).length===5&&hv.filter(r=>r.sp).length===2);
 check('lieux et recettes réservés : chacun exige une voie qui existe ; Gardien : 2 recettes ; Veilleur : 3 recettes + 2 lieux sur le Cercle de blé mort (case fixe déjà utilisée, aucune zone ajoutée)',
  rcs.filter(r=>r.sp=='gardien').length===2&&rcs.filter(r=>r.sp=='veilleur').length===3&&hv.filter(r=>r.sp=='veilleur').length===2&&hv.filter(r=>r.sp).every(r=>r.k==='5,1'&&r.b==='c')&&hv.filter(r=>r.k).every(r=>r.k==='5,1'||r.k==='9,5'));
 check('les deux lieux du Veilleur mêlent ressource corrompue ET ordinaire (une zone n\'est pas « toute corrompue »)',hv.filter(r=>r.sp).every(r=>r.r.some(([m])=>MAT[m].cor)&&r.r.some(([m])=>!MAT[m].cor))&&g.ev("rcCor(recOf('cercle_lisiere'))")===true&&g.ev("rcCor(recOf('champ_moisson'))")===false);
 check('metCheck refuse un effet déraisonnable, une clé inconnue, une ressource ordinaire de LOOT déclarée corrompue',(()=>{g.ev("MET.cult.sp[0].fx.qo=.9");const a=J(g,'metCheck()');g.ev("MET.cult.sp[0].fx.qo=.25;MET.cult.sp[0].fx.zz=1");const b=J(g,'metCheck()');g.ev("delete MET.cult.sp[0].fx.zz;MAT.herbe_sombre.cor=1");const c=J(g,'metCheck()');g.ev("delete MAT.herbe_sombre.cor");
  return a.some(x=>/qo/.test(x))&&b.some(x=>/zz/.test(x))&&c.some(x=>/LOOT/.test(x))&&J(g,'metCheck()').length===0})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[2] Déblocage au niveau prévu');
{const g0=hero(2,{lock:1});
 check('Cultivateur verrouillé (quête non accomplie) : aucune voie ne peut être choisie',spec(g0,'gardien').c==='inconnue'&&g0.ev("metSpec('cult')")===null);
 const g=hero(3);let s0=snap(g);
 check('niveau 1 : les deux voies sont refusées (code lv), rien ne change',spec(g,'gardien').c==='lv'&&spec(g,'veilleur').c==='lv'&&snap(g)===s0);
 lvl(g,14);s0=snap(g);
 check('niveau 14 : refusé (« Niveau 15 du métier requis (tu es niveau 14) »), rien ne change',(()=>{const r=spec(g,'veilleur');return r.ok===0&&r.c==='lv'&&/15/.test(r.t)&&/14/.test(r.t)})()&&snap(g)===s0);
 lvl(g,15);
 check('niveau 15 : le choix est accepté, immédiatement enregistré',spec(g,'gardien').ok===1&&g.ev("metSpec('cult').id")==='gardien'&&J(g,'P.mt.cult').sp==='gardien');
 const h=hero(4);lvl(h,30);
 check('niveau 30 : le choix reste possible (il n\'est pas perdu en passant le niveau 15)',spec(h,'veilleur').ok===1&&h.ev("metSpec('cult').id")==='veilleur');
 /* interface avant / après le niveau 15 */
 const u=hero(5);moveTo(u,[3,3]);lvl(u,14);u.ev("crOpen('cult')");let d=dom(u).getElementById('sh');
 check('niveau 14 : le panneau montre « Deux voies t\'attendent » (verrouillé), aucun bouton de choix actif',/Deux voies t.attendent/.test(d.innerHTML)&&!/Choisir ta voie/.test(d.innerHTML)&&(d.querySelector('[data-a="spO"]').click(),dom(u).querySelectorAll('#sh [data-a="spP"]').length===0&&dom(u).querySelectorAll('#sh .spc button:disabled').length===2));
 check('niveau 14 : la fiche Héros n\'affiche pas le signe ⚜️ ; niveau 15 : elle l\'affiche (choix possible)',!/⚜️/.test(u.ev('metSec()'))&&(lvl(u,15),/⚜️/.test(u.ev('metSec()'))));
 u.ev("crOpen('cult')");d=dom(u).getElementById('sh');
 check('niveau 15 : « ⚜️ Choisir ta voie » ; les deux cartes proposent « Suivre cette voie » (boutons actifs)',/Choisir ta voie/.test(d.innerHTML)&&(d.querySelector('[data-a="spO"]').click(),dom(u).querySelectorAll('#sh [data-a="spP"]').length===2&&dom(u).querySelectorAll('#sh .spc button:disabled').length===0));
 /* annonce au passage du niveau 15 */
 const a=hero(6);heroLv(a,12);const xs=J(a,'MET.cult.xp');a.ev(`P.mt.cult={xp:${xs.slice(0,13).reduce((x,y)=>x+y,0)+xs[13]-1}}`);moveTo(a,cell(a,'v'));const r=J(a,"recRun('friche_herbes')");
 check('en atteignant le niveau 15, le résultat de la récolte annonce la spécialisation ; plus aucune annonce ensuite',r.ok===1&&a.ev("metLv('cult')")===15&&/spécialisation/.test(r.t)&&!/spécialisation/.test(J(a,"recRun('friche_herbes')").t));
 check('l\'annonce n\'apparaît ni après le choix, ni pour un métier sans voie, ni hors du niveau prévu',(()=>{const z=hero(7);lvl(z,15);spec(z,'gardien');return z.ev("spHint('cult',{lv0:14,lv1:15})")===''&&z.ev("spHint('cuir',{lv0:1,lv1:10})")===''&&a.ev("spHint('cult',{lv0:15,lv1:16})")===''&&hero(8).ev("spHint('cult',{lv0:14,lv1:15})")!==''})());
 check('aucune erreur JS',g.errs.length===0&&u.errs.length===0&&a.errs.length===0,g.errs[0]||u.errs[0]||a.errs[0])}

console.log('\n[3] Choix exclusif : une seule voie, jamais les deux');
{const A=hero(10);lvl(A,20);const B=hero(11);lvl(B,20);const Z=hero(12);lvl(Z,20);
 check('Gardien choisi : le Veilleur est refusé (code deja), la voie choisie ne change pas, rien d\'autre ne bouge',(()=>{spec(A,'gardien');const s0=snap(A),r=spec(A,'veilleur');return r.ok===0&&r.c==='deja'&&A.ev("metSpec('cult').id")==='gardien'&&snap(A)===s0})());
 check('Veilleur choisi : le Gardien est refusé (deja) ; rechoisir la même voie est aussi refusé (le choix est unique et définitif)',(()=>{spec(B,'veilleur');const r=spec(B,'gardien'),r2=spec(B,'veilleur');return r.c==='deja'&&r2.c==='deja'&&B.ev("metSpec('cult').id")==='veilleur'})());
 check('une seule voie est enregistrée dans la partie (chaîne unique), aucune trace de l\'autre',typeof J(A,'P.mt.cult').sp==='string'&&Object.keys(J(A,'P.mt.cult')).sort().join()==='sp,xp');
 check('aucune interface ni fonction de réinitialisation (non demandé) : aucun bouton ni commande pour revenir en arrière',!/spR|reset|Réinitialis/i.test(fs.readFileSync(path.join(root,'src/ui/metiers-ui.js'),'utf8'))&&g_noReset());
 function g_noReset(){return typeof A.w.metSpecReset==='undefined'}
 /* effets réservés à la voie choisie */
 const fa=J(A,"spFx('cult')"),fb=J(B,"spFx('cult')"),f0=J(Z,"spFx('cult')");
 check('effets : sans voie aucun ; Gardien = quantité ordinaire, XP des récoltes classiques, graines vives ; Veilleur = quantité corrompue, graines corrompues — jamais les deux à la fois',
  Object.keys(f0).length===0&&fa.qo>0&&fa.xo>0&&fa.qc===undefined&&fa.fd.length===1&&fa.fd[0][0]==='graines_vives'&&fb.qc>0&&fb.qo===undefined&&fb.xo===undefined&&fb.fd.length===1&&fb.fd[0][0]==='graines_corrompues');
 check('lieu du Veilleur : refusé au Gardien et sans voie (code sp, nom de la voie dans le texte), accepté au Veilleur ; aucun effet de bord au refus',(()=>{tool(A,'faucille_anc');tool(Z,'faucille_anc');heroLv(A,40);heroLv(Z,40);moveTo(A,[5,1]);moveTo(Z,[5,1]);const sa=snap(A),sz=snap(Z),ra=J(A,"recRun('cercle_lisiere')"),rz=J(Z,"recRun('cercle_lisiere')");
  tool(B,'faucille_anc');heroLv(B,40);moveTo(B,[5,1]);return ra.c==='sp'&&rz.c==='sp'&&/Veilleur/.test(ra.t)&&snap(A)===sa&&snap(Z)===sz&&J(B,"recRun('cercle_lisiere')").ok===1})());
 check('recettes réservées : refusées sans voie et à l\'autre voie (code sp, rien consommé) ; acceptées à la bonne voie',(()=>{moveTo(A,[3,3]);moveTo(B,[3,3]);moveTo(Z,[3,3]);let bad=[];
  for(const rc of J(A,"RECETTES.filter(r=>r.sp)")){for(const[g,who]of[[A,'gardien'],[B,'veilleur'],[Z,null]]){lvl(g,30);g.ev("P.res={};CR.at=0");for(const[m,q]of rc.in)put(g,m,q);const s0=snap(g),c=J(g,`craftCheck(rcOf('${rc.id}'),1)`);
   const want=rc.sp===who;if(want?c.length!==0:!(c.length&&c.some(x=>x.c==='sp')))bad.push(rc.id+'/'+who);if(!want&&(C(g,rc.id).c!=='sp'||snap(g)!==s0))bad.push(rc.id+'/'+who+':effet')}}return bad.length===0})());
 check('aucune erreur JS',A.errs.length+B.errs.length+Z.errs.length===0,A.errs[0]||B.errs[0]||Z.errs[0])}

console.log('\n[4] Sauvegarde et restauration du choix (SAVE_VER 3)');
{const g=hero(20);lvl(g,22);spec(g,'veilleur');put(g,'morille_noire',4);put(g,'graines_vives',2);g.ev("add('Pain noir','🍞',2)");g.ev('saveGame(1)');const raw=g.w.localStorage.getItem(KEY),d=JSON.parse(raw);
 check('SAVE_VER reste 3 ; la voie est écrite dans la sauvegarde (P.mt.cult.sp), avec l\'XP et les ressources, sans nouveau champ',g.ev('SAVE_VER')===3&&d.ver===3&&d.P.mt.cult.sp==='veilleur'&&d.P.mt.cult.xp>0&&d.P.res.morille_noire===4&&Object.keys(d.P.mt.cult).sort().join()==='sp,xp');
 const g2=G(21,raw);g2.ev('loadGame()');
 check('restauration : la voie, l\'XP, les ressources (corrompues et ordinaires) et les plats sont retrouvés ; les effets sont actifs',g2.ev("metSpec('cult').id")==='veilleur'&&g2.ev("metXp('cult')")===g.ev("metXp('cult')")&&res(g2,'morille_noire')===4&&res(g2,'graines_vives')===2&&g2.ev("inv.some(r=>r[0]=='Pain noir'&&r[2]==2)")&&J(g2,"spFx('cult')").qc>0);
 check('l\'état complet est identique après sauvegarde / rechargement (aucune perte, aucun ajout)',snap(g2)===snap(g),'');
 check('après restauration, la voie reste exclusive (l\'autre est refusée) et ses lieux réservés sont utilisables',g2.ev("metSpecSet('cult','gardien').c")==='deja'&&(heroLv(g2,40),tool(g2,'faucille_anc'),moveTo(g2,[5,1]),J(g2,"recRun('cercle_lisiere')").ok===1));
 /* choix fait par l'interface : sauvegardé sans appel explicite à saveGame */
 const u=hero(22);moveTo(u,[3,3]);lvl(u,16);u.ev("crOpen('cult')");dom(u).querySelector('#sh [data-a="spO"]').click();dom(u).querySelector('#sh [data-a="spP"][data-s="gardien"]').click();dom(u).querySelector('#sh [data-a="spC"]').click();
 check('choix fait dans l\'interface : enregistré automatiquement (la partie sauvegardée contient déjà la voie)',(()=>{const r=JSON.parse(u.w.localStorage.getItem(KEY));return r&&r.P.mt.cult&&r.P.mt.cult.sp==='gardien'})());
 check('voie inconnue ou abîmée dans une sauvegarde (ancien identifiant, nombre, texte vide) : écartée, XP gardée, partie chargée sans erreur',(()=>{const bad=['herboriste','moissonneur',42,'',null,{a:1}];let okAll=true;for(const sp of bad){const r=JSON.parse(raw);r.P.mt.cult.sp=sp;const h=G(23,JSON.stringify(r));h.ev('loadGame()');if(h.ev("metSpec('cult')")!==null||h.ev("metXp('cult')")!==g.ev("metXp('cult')")||h.errs.length)okAll=false}return okAll})());
 check('une voie écrite dans une sauvegarde est reprise telle quelle pour chacune des deux voies',['gardien','veilleur'].every(sp=>{const r=JSON.parse(raw);r.P.mt.cult.sp=sp;const h=G(24,JSON.stringify(r));h.ev('loadGame()');return h.ev("metSpec('cult').id")===sp}));
 check('aucune erreur JS',g.errs.length+g2.errs.length+u.errs.length===0,g.errs[0]||g2.errs[0]||u.errs[0])}

console.log('\n[5] Effets RÉELS sur les récoltes (mesurés sur '+N+' récoltes par cas)');
{/* a) Gardien : ressources ordinaires */
 const g0=farmer(30,30),gg=farmer(31,30,'gardien'),gv=farmer(32,30,'veilleur');
 const b0=many(g0,'friche_herbes',N),bg=many(gg,'friche_herbes',N),bv=many(gv,'friche_herbes',N);
 check('sans voie : herbes sauvages toujours entre 2 et 3 (fourchette d\'origine), moyenne ≈ 2,5',mn(qs(b0,'herbes_sauvages'))===2&&mx(qs(b0,'herbes_sauvages'))===3&&Math.abs(mean(qs(b0,'herbes_sauvages'))-2.5)<.06,mean(qs(b0,'herbes_sauvages')).toFixed(3));
 check('Gardien : +1 une fois sur 4 sur la ressource ordinaire (entre 2 et 4, moyenne ≈ 2,75 soit +10 %), jamais de bonus ailleurs que sur la quantité',mn(qs(bg,'herbes_sauvages'))===2&&mx(qs(bg,'herbes_sauvages'))===4&&Math.abs(mean(qs(bg,'herbes_sauvages'))-2.75)<.07&&bg.every(r=>Object.keys(r.got).every(k=>k=='herbes_sauvages'||k=='graines_vives')),mean(qs(bg,'herbes_sauvages')).toFixed(3));
 check('Veilleur : AUCUN bonus sur les ressources ordinaires (mêmes quantités que sans voie)',mn(qs(bv,'herbes_sauvages'))===2&&mx(qs(bv,'herbes_sauvages'))===3&&Math.abs(mean(qs(bv,'herbes_sauvages'))-2.5)<.06);
 const fg=bg.filter(r=>r.fd.length).length/N;
 check('Gardien : graines vives (rares) trouvées une fois sur ~7 récoltes classiques (15 %), exactement une à la fois, et comptées dans la réserve',fg>.12&&fg<.18&&bg.every(r=>r.fd.length<=1&&(!r.fd.length||(r.fd[0]==='graines_vives'&&r.got.graines_vives===1)))&&res(gg,'graines_vives')===bg.filter(r=>r.fd.length).length,fg.toFixed(3));
 check('sans voie ou Veilleur : jamais de graines vives (aucune trouvaille sans la voie)',b0.every(r=>!r.fd.length)&&bv.every(r=>!r.fd.length)&&res(g0,'graines_vives')===0&&res(gv,'graines_vives')===0);
 check('bonus visible dans le résultat : « ✨ Bonus de voie » quand une ressource a été ajoutée, « 🎁 Trouvaille » pour une graine vive ; rien de tel sans voie',bg.filter(r=>r.bo).every(r=>/✨ Bonus de voie \+\d/.test(r.t))&&bg.filter(r=>r.fd.length).every(r=>/🎁 Trouvaille : 🌻 Graines vives/.test(r.t))&&b0.every(r=>!/✨|🎁/.test(r.t))&&bg.some(r=>r.bo));
 /* b) Veilleur : ressources corrompues (Cercle) */
 const c0=many(g0,'cercle_ble_noir',N),cg=many(gg,'cercle_ble_noir',N),cv=many(gv,'cercle_ble_noir',N);
 check('Cercle (blé noirci) sans voie et pour le Gardien : quantités d\'origine, 2 à 3 (le Gardien n\'a aucun bonus sur les ressources corrompues)',mn(qs(c0,'ble_noirci'))===2&&mx(qs(c0,'ble_noirci'))===3&&mn(qs(cg,'ble_noirci'))===2&&mx(qs(cg,'ble_noirci'))===3&&Math.abs(mean(qs(cg,'ble_noirci'))-2.5)<.06);
 check('Veilleur : +1 environ 3 fois sur 10 sur la ressource corrompue (entre 2 et 4, moyenne ≈ 2,8)',mn(qs(cv,'ble_noirci'))===2&&mx(qs(cv,'ble_noirci'))===4&&Math.abs(mean(qs(cv,'ble_noirci'))-2.8)<.07,mean(qs(cv,'ble_noirci')).toFixed(3));
 const fv=cv.filter(r=>r.fd.length).length/N;
 check('Veilleur : graines corrompues (rares) trouvées en récoltant des ressources corrompues, environ 12 % ; jamais en récoltant des ressources ordinaires ; jamais pour les autres',fv>.09&&fv<.15&&cv.every(r=>!r.fd.length||r.fd[0]==='graines_corrompues')&&bv.every(r=>!r.fd.length)&&c0.every(r=>!r.fd.length)&&cg.every(r=>!r.fd.length),fv.toFixed(3));
 check('le Gardien n\'obtient aucune graine corrompue de plus, et la rareté des ressources les plus rares est préservée (aucune trouvaille sur l\'épi du cercle sans la voie)',res(gg,'graines_corrompues')===0&&many(g0,'coeur_epi',300).every(r=>r.got.epi_cercle===1&&!r.fd.length));
 /* c) lieux réservés et ligne par ligne */
 const l0=many(gv,'cercle_lisiere',N),lp=many(gv,'cercle_plumes',N);
 check('lieu mixte du Veilleur (morille noire corrompue + plantes médicinales ordinaires) : bonus sur la ligne corrompue seulement (1 à 3, moyenne ≈ 1,8), la ligne ordinaire reste exactement 1',mn(qs(l0,'morille_noire'))===1&&mx(qs(l0,'morille_noire'))===3&&Math.abs(mean(qs(l0,'morille_noire'))-1.8)<.05&&qs(l0,'plantes_med').every(q=>q===1),mean(qs(l0,'morille_noire')).toFixed(3));
 check('lieu mixte (plume figée corrompue + herbes sauvages ordinaires) : herbes toujours 1 à 2, plume 1 à 3',mn(qs(lp,'plume_figee'))===1&&mx(qs(lp,'plume_figee'))===3&&mn(qs(lp,'herbes_sauvages'))===1&&mx(qs(lp,'herbes_sauvages'))===2&&Math.abs(mean(qs(lp,'herbes_sauvages'))-1.5)<.06);
 /* d) XP exacte */
 const xa=farmer(33,20,'gardien'),xv=farmer(34,20,'veilleur'),x0=farmer(35,20);
 const rx=[x0,xa,xv].map(g=>many(g,'mont_alpage',1)[0].xp);
 check('XP d\'une récolte classique (Alpages, niveau 20) : 36 sans voie et pour le Veilleur ; 43 pour le Gardien (+20 %)',rx.join()==='36,43,36',rx.join());
 check('l\'XP annoncée est bien celle gagnée par le métier (XP avant / après)',(()=>{const g=farmer(36,20,'gardien');moveTo(g,spot(g,J(g,"recOf('mont_alpage')")));const a=g.ev("metXp('cult')"),r=J(g,"recRun('mont_alpage')");return g.ev("metXp('cult')")-a===r.xp&&r.xp===43})());
 const ca=farmer(37,21,'gardien'),cb=farmer(38,21,'veilleur'),cc=farmer(39,21);
 check('XP d\'une récolte corrompue (Cercle, niveau 21) : 58 pour tout le monde (le bonus d\'XP du Gardien ne vaut que pour les récoltes classiques)',[cc,ca,cb].map(g=>many(g,'cercle_ble_noir',1)[0].xp).join()==='58,58,58');
 check('la fiche du lieu affiche l\'XP avec le bonus de voie (✨) ; sans voie, l\'XP d\'origine',(()=>{moveTo(xa,cell(xa,'m'));xa.ev("selRc='mont_alpage'");xa.ev("tab='cr'");const h=xa.ev("hvCard(recOf('mont_alpage'),'')"),h0=x0.ev("hvCard(recOf('mont_alpage'),'')");return /\+43 XP/.test(h)&&/✨/.test(h)&&/\+36 XP/.test(h0)&&!/✨/.test(h0)})());
 /* e) effet immédiat et hasard d'avant intact sans voie */
 const im=hero(40);heroLv(im,40);lvl(im,25);tool(im,'faucille_anc');moveTo(im,[5,1]);const xp0=J(im,"recXp(recOf('cercle_ble_noir'))"),before=J(im,"recXp(recOf('mont_alpage'))");
 spec(im,'gardien');
 check('effets IMMÉDIATEMENT actifs après le choix (sans rechargement) : l\'XP d\'une récolte classique augmente aussitôt, pas celle d\'une récolte corrompue',J(im,"recXp(recOf('mont_alpage'))")>before&&J(im,"recXp(recOf('cercle_ble_noir'))")===xp0);
 check('sans voie, une récolte consomme exactement un tirage de hasard par ressource (comme avant l\'étape I3) ; avec une voie, davantage',(()=>{const cnt=(g,id)=>g.ev(`(function(){let n=0;const o=Math.random;Math.random=function(){n++;return o()};recRun('${id}');Math.random=o;return n})()`);
  const a=hero(41);heroLv(a,40);lvl(a,5);moveTo(a,[10,3]);const n0=cnt(a,'champ_glanage');const b=farmer(42,30,'gardien');moveTo(b,[10,3]);return n0===2&&cnt(b,'champ_glanage')>2})());
 check('aucune erreur JS',[g0,gg,gv,xa,xv,x0,ca,cb,cc,im].every(g=>g.errs.length===0),[g0,gg,gv,xa,xv,x0,ca,cb,cc,im].map(g=>g.errs[0]).find(Boolean))}

console.log('\n[6] Ressources ordinaires et corrompues : différences dans les interfaces');
{const g=hero(50);heroLv(g,40);lvl(g,30);spec(g,'gardien');put(g,'ble_noirci',3);put(g,'ble_cendre',3);put(g,'morille_noire',1);moveTo(g,[3,3]);
 const rb=g.ev('resBox()'),span=id=>(rb.match(new RegExp('<span data-rs="'+id+'"[^>]*>[^<]*</span>'))||[''])[0];
 check('Réserve : une ressource corrompue porte la classe « cor » et la marque ☠️ ; une ressource ordinaire n\'a ni l\'une ni l\'autre',/class="cor"/.test(span('ble_noirci'))&&/☠️/.test(span('ble_noirci'))&&/class="cor"/.test(span('morille_noire'))&&!/cor/.test(span('ble_cendre'))&&!/☠️/.test(span('ble_cendre')));
 g.ev("selIt={k:'r',v:'ble_noirci'}");
 check('Réserve : la sélection garde la classe « sel » ET « cor » ensemble',/class="cor sel"/.test(g.ev('resBox()')));
 check('fiche d\'une matière : « Ressource corrompue » pour les corrompues, rien pour les ordinaires ; les textes d\'origine sont conservés',/Ressource corrompue/.test(g.ev("itNote(['Blé noirci','🥀',1])"))&&!/corrompue/.test(g.ev("itNote(['Blé cendré','🌾',1])"))&&/Matière première/.test(g.ev("itNote(['Blé noirci','🥀',1])"))&&/Ressource corrompue/.test(g.ev("itNote(['Farine noircie','⚫',1])")));
 check('fiche des graines vives : dit où les trouver (trouvaille de la voie du Gardien) ; fiche de la farine noircie : sert au Pain noir',/Se trouve en récoltant \(voie : 🌱 Gardien des semences\)/.test(g.ev("itNote(['Graines vives','🌻',1])"))&&/Pain noir/.test(g.ev("itNote(['Farine noircie','⚫',1])"))&&!/réservé aux métiers à venir/.test(g.ev("itNote(['Farine noircie','⚫',1])")));
 check('lieux de récolte : ☠️ à côté des ressources corrompues seulement (ligne mixte : seule la morille est marquée)',(()=>{const h=g.ev("hvRow(recOf('cercle_lisiere'))"),o=g.ev("hvRow(recOf('friche_herbes'))");return /Morille noire ☠️/.test(h)&&!/Plantes médicinales ☠️/.test(h)&&!/☠️/.test(o)})());
 check('recettes : ☠️ sur les ingrédients corrompus (liste et fiche), aucune marque sur les recettes ordinaires',(()=>{const h=g.ev("crRow(rcOf('pain_noir'))"),c=g.ev("crCard(rcOf('pain_noir'),'')"),o=g.ev("crRow(rcOf('moudre'))"),oc=g.ev("crCard(rcOf('moudre'),'')");return /Farine noircie ☠️/.test(h)&&/Farine noircie ☠️/.test(c)&&/Morille noire ☠️/.test(c)&&!/☠️/.test(o)&&!/☠️/.test(oc)})());
 check('la farine noircie, produit d\'une transformation, est marquée corrompue aussi (fiche de la recette qui la produit)',/Farine noircie ☠️ ×2/.test(g.ev("crCard(rcOf('farine_noircie'),'')")));
 check('le CSS définit la classe « cor » des pastilles de la réserve et les cartes de voie',(()=>{const css=fs.readFileSync(path.join(root,'css/style.css'),'utf8');return /\.lt\.rs span\.cor\{/.test(css)&&/\.spc\.cor\{/.test(css)&&/\.spc\{/.test(css)})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[7] Nouvelles recettes des deux voies');
{const NEW=[['galette_semeur','gardien','Galette du semeur',2,35],['potee_gardien','gardien','Potée du gardien',2,42],['infusion_morilles','veilleur','Infusion de morilles',1,40],['pain_noir','veilleur','Pain noir',1,45],['onguent_veilleur','veilleur','Onguent du veilleur',1,50]];
 const g=hero(60),rcs=J(g,'RECETTES'),cons=J(g,'CONS');
 check('5 nouvelles recettes de cuisine valides (rcValid, atelier « cuisine », PV dans CONS, niveau du métier ≥ 15)',NEW.every(([id,sp,n,q,pv])=>{const r=rcs.find(x=>x.id===id);return r&&r.mt==='cult'&&r.k==='cu'&&r.at==='cuisine'&&r.sp===sp&&r.lv>=15&&r.c[0]===n&&r.c[2]===q&&cons[n]===pv&&g.ev(`rcValid(rcOf('${id}'))`)}));
 check('plats modestes : aucun ne dépasse 2,5 × un pain rassis (50 PV) ; le Gardien rend 2 portions par préparation, le Veilleur 1 plat plus puissant mais plus coûteux',NEW.every(([,,n,,pv])=>pv<=cons['Pain rassis']*2.5&&pv>=cons['Pain de survivant'])&&NEW.filter(x=>x[1]==='gardien').every(x=>x[3]===2)&&NEW.filter(x=>x[1]==='veilleur').every(x=>x[3]===1));
 const bad=[];
 for(const[id,sp,name,q,pv]of NEW){const rc=rcs.find(r=>r.id===id);
  const h=hero(61);heroLv(h,40);lvl(h,rc.lv);spec(h,sp);moveTo(h,[3,3]);h.ev("P.res={};inv=[];CR.at=0");for(const[m,k]of rc.in)put(h,m,k);const x0=h.ev("metXp('cult')"),r=C(h,id);
  const left=rc.in.some(([m])=>res(h,m)!==0),prod=h.ev(`inv.some(r=>r[0]=='${name}'&&r[2]==${q}&&!r[4])`);
  if(!r.ok||left||!prod||r.xp!==h.ev(`rcXp(rcOf('${id}'),${rc.lv})`)||h.ev("metXp('cult')")<=x0)bad.push(id+':fabrication');
  const ix=h.ev(`inv.findIndex(r=>r[0]=='${name}')`);h.ev('P.hp=1');h.ev(`eat(${ix})`);if(h.ev('P.hp')!==Math.min(h.ev('P.hpm'),1+pv)||h.ev(`inv.filter(r=>r[0]=='${name}').reduce((s,r)=>s+r[2],0)`)!==q-1)bad.push(id+':manger');
  /* matière en moins : refus sans effet */
  const m=hero(62);heroLv(m,40);lvl(m,rc.lv);spec(m,sp);moveTo(m,[3,3]);m.ev("P.res={};inv=[];CR.at=0");rc.in.forEach(([mm,k],i)=>put(m,mm,i?k:k-1));const s0=snap(m),r2=C(m,id);if(r2.ok||r2.c!=='mat'||snap(m)!==s0)bad.push(id+':manque');
  /* sans la voie : refus (sp) ; avec la voie mais sous le niveau de la recette : refus (lv) */
  const n0=hero(63);heroLv(n0,40);lvl(n0,30);moveTo(n0,[3,3]);n0.ev("P.res={};CR.at=0");for(const[mm,k]of rc.in)put(n0,mm,k);const sn=snap(n0),r3=C(n0,id);if(r3.ok||r3.c!=='sp'||snap(n0)!==sn)bad.push(id+':sans voie');
  if(rc.lv>15){const lo=hero(64);heroLv(lo,40);lvl(lo,rc.lv);spec(lo,sp);lvl(lo,rc.lv-1);moveTo(lo,[3,3]);lo.ev("P.res={};CR.at=0");for(const[mm,k]of rc.in)put(lo,mm,k);const sl=snap(lo),r4=C(lo,id);if(r4.ok||r4.c!=='lv'||snap(lo)!==sl)bad.push(id+':niveau')}
  if(h.errs.length||m.errs.length)bad.push(id+':erreur JS')}
 check('chacune des 5 recettes : fabriquée avec sa voie (matières exactes consommées, portions et XP justes, PV rendus exacts) ; refusée sans la voie (sp), sous son niveau (lv) ou sans matière (mat), sans aucun effet de bord',bad.length===0,bad.join(' ; '));
 check('la quantité de matières par lot fonctionne pour une recette de voie (2 préparations d\'un coup = 4 portions pour le Gardien)',(()=>{const h=hero(65);heroLv(h,40);lvl(h,15);spec(h,'gardien');moveTo(h,[3,3]);h.ev("P.res={};inv=[];CR.at=0");put(h,'farine_cendree',4);put(h,'graines_vives',2);const r=C(h,'galette_semeur',2);return r.ok===1&&res(h,'farine_cendree')===0&&res(h,'graines_vives')===0&&h.ev("inv.find(r=>r[0]=='Galette du semeur')[2]")===4})());
 check('chaîne complète du Veilleur : blé noirci → farine noircie (recette I2) → pain noir, avec une morille récoltée sur le lieu réservé',(()=>{const h=farmer(66,22,'veilleur');const rc=many(h,'cercle_lisiere',20);const mor=res(h,'morille_noire');moveTo(h,[3,3]);put(h,'ble_noirci',3);h.ev("CR.at=0");const a=C(h,'farine_noircie'),b=(h.ev("CR.at=0"),C(h,'pain_noir'));return mor>=20&&a.ok===1&&b.ok===1&&h.ev("inv.some(r=>r[0]=='Pain noir')")&&res(h,'farine_noircie')===0})());
 check('chaîne complète du Gardien : graine vive trouvée en récoltant → farine (recette I2) → galette du semeur',(()=>{const h=farmer(67,17,'gardien');let found=0;for(let i=0;i<4&&!found;i++){many(h,'champ_glanage',200);found=res(h,'graines_vives')}if(!found)return false;moveTo(h,[3,3]);h.ev("CR.at=0");put(h,'ble_cendre',3);const a=C(h,'moudre');h.ev("CR.at=0");const b=C(h,'galette_semeur');return a.ok===1&&b.ok===1&&h.ev("inv.some(r=>r[0]=='Galette du semeur'&&r[2]==2)")})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[8] Anciennes recettes : toutes fonctionnent encore, sans voie et avec chaque voie');
{const olds=J(hero(70),"RECETTES.filter(r=>!r.sp)"),bad=[];
 for(const sp of[null,'gardien','veilleur']){const g=hero(71);heroLv(g,40);lvl(g,30);if(sp)spec(g,sp);moveTo(g,[3,3]);
  for(const rc of olds){g.ev("P.res={};inv=[];CR.at=0");lvl(g,rc.lv,rc.mt);for(const[m,q]of rc.in)put(g,m,q);const r=C(g,rc.id);
   const left=rc.in.some(([m])=>res(g,m)!==(rc.r&&rc.r[0]===m?rc.r[1]:0)),prod=rc.r?res(g,rc.r[0])===rc.r[1]:rc.c?g.ev(`inv.some(r=>r[0]=='${rc.c[0]}'&&r[1]=='${rc.c[1]}'&&r[2]==${rc.c[2]}&&!r[4])`):rc.o?g.ev(`inv.length===1&&inv[0][0]==OUTILS.${rc.o}.n&&!inv[0][4]`):g.ev(`inv.length===1&&inv[0][4]=='${rc.i}'`);
   if(!r.ok||left||!prod)bad.push((sp||'sans')+':'+rc.id+':'+(r.c||''))}
  if(sp&&J(g,"P.mt.cult").sp!==sp)bad.push(sp+':voie perdue');if(g.errs.length)bad.push(sp+':erreur JS')}
 check(olds.length+' anciennes recettes (10 du Cultivateur de l\'étape I2 + 9 du cuir) × 3 cas (sans voie, Gardien, Veilleur) : chacune consomme ses matières et donne son produit',olds.length===19&&bad.length===0,bad.join(' ; '));
 check('les anciens plats (pain de survivant, préparation médicinale, baume) rendent toujours les mêmes PV ; les faucilles se fabriquent toujours à l\'établi',(()=>{const c=J(hero(72),'CONS');return c['Pain de survivant']===30&&c['Préparation médicinale simple']===35&&c['Baume de cendre']===45&&c['Pain rassis']===20&&c['Ragoût du voyageur']===40})())}

console.log('\n[9] Compatibilité avec le travail du cuir');
{const g=farmer(80,20,'veilleur');moveTo(g,[3,3]);g.ev("P.res={};inv=[];CR.at=0");const cx0=g.ev("metXp('cuir')");
 check('le cuir n\'a aucune spécialisation ni effet de voie (spFx vide), même avec une voie du Cultivateur choisie',g.ev("metSpecs('cuir').length")===0&&Object.keys(J(g,"spFx('cuir')")).length===0&&g.ev("metSpec('cuir')")===null);
 put(g,'peau_brute',6);put(g,'peau_epaisse',2);put(g,'herbe_sombre',2);lvl(g,5,'cuir');
 const t1=C(g,'tanner'),xpc=g.ev("metXp('cuir')");g.ev("CR.at=0");const t2=C(g,'tanner_epais');
 check('métier du cuir avec une voie du Cultivateur : tanner et tanner les peaux épaisses fonctionnent ; l\'XP va au cuir seulement (le Cultivateur et sa voie ne bougent pas)',t1.ok===1&&t2.ok===1&&res(g,'cuir')===1&&res(g,'cuir_epais')===1&&xpc>cx0&&J(g,'P.mt.cult').sp==='veilleur'&&Object.keys(J(g,'P.mt.cuir')).join()==='xp');
 check('chaîne entre métiers : le cuir épais du métier du cuir sert toujours à la faucille renforcée du Cultivateur, avec une voie choisie',(()=>{put(g,'cuir_epais',1);put(g,'minerai_fer',2);put(g,'fibres',4);lvl(g,16);g.ev("CR.at=0;inv=[]");const r=C(g,'faucille_ren');return r.ok===1&&g.ev("inv.some(x=>x[0]==OUTILS.faucille_ren.n)")&&res(g,'cuir_epais')===0})());
 check('choisir une voie ne touche ni le cuir, ni l\'inventaire, ni l\'équipement',(()=>{const h=hero(81);heroLv(h,40);lvl(h,18);h.ev("P.mt.cuir={xp:120}");put(h,'cuir',3);h.ev("add('Ceinture de cuir','🥋',1)");const a=[J(h,'inv'),J(h,'P.res'),J(h,'P.eq'),J(h,'P.mt.cuir')];spec(h,'gardien');return canon(a)===canon([J(h,'inv'),J(h,'P.res'),J(h,'P.eq'),J(h,'P.mt.cuir')])})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[10] Anciennes sauvegardes');
{const fxs=[['etape-I1/guerrier-cuir-niv4.json'],['guerrier-niv1-debutant.json'],['guerrier-niv3-equipe.json'],['archer-niv5-equipe.json'],['archer-niv2-tres-ancien-format.json'],['versions/save-origine-voyage.json'],['versions/save-etape-A-voyage.json'],['versions/save-etape-B-expedition.json']],bad=[];let n=0;
 for(const[f]of fxs){const p=path.join(__dirname,'fixtures',f);if(!fs.existsSync(p)){bad.push('absent:'+f);continue}n++;const raw=fs.readFileSync(p,'utf8'),h=G(90,raw);h.ev('loadGame()');
  if(h.errs.length||h.ev("metSpec('cult')")!==null||Object.keys(J(h,"spFx('cult')")).length)bad.push(f+':chargement');
  h.ev("QS.a3={s:2}");if(!h.ev("metOpen('cult')"))bad.push(f+':déblocage');
  heroLv(h,40);lvl(h,20);tool(h,'faucille_anc');moveTo(h,cell(h,'v'));const r=J(h,"recRun('friche_herbes')"),walk=!r.ok&&r.c==='lieu'&&/Arrête ta marche/.test(r.t);if(!walk&&(!r.ok||r.bo!==0||r.fd.length||r.got.herbes_sauvages<2||r.got.herbes_sauvages>3))bad.push(f+':récolte');
  if(spec(h,'gardien').ok!==1||J(h,'P.mt.cult').sp!=='gardien')bad.push(f+':choix')}
 check(n+' anciennes sauvegardes réelles (guerrier / archer, formats anciens, étape I1) : chargées sans erreur, aucune voie, Cultivateur récoltable sans bonus (ou « Arrête ta marche » pour les parties prises en plein voyage, comme avant), choix de voie possible ensuite',n===fxs.length&&bad.length===0,bad.join(' ; '));
 const fi=path.join(__dirname,'fixtures','etape-I1','guerrier-cuir-niv4.json'),d=JSON.parse(fs.readFileSync(fi,'utf8')),h=G(91,JSON.stringify(d));h.ev('loadGame()');
 check('sauvegarde I1 réelle : héros, XP du cuir (209), réserve et ceinture de cuir intacts, SAVE_VER 3',h.ev('P.lv')===d.P.lv&&h.ev("metXp('cuir')")===209&&J(h,'P.res').cuir===5&&h.ev("inv.some(r=>r[0]=='Ceinture de cuir')")&&h.ev('SAVE_VER')===3);
 /* partie « I2 » : produite par le code actuel avant tout choix de voie (même format : aucun champ nouveau) */
 const g=hero(92);heroLv(g,40);lvl(g,18);tool(g,'faucille_ren');moveTo(g,cell(g,'v'));for(let i=0;i<6;i++)J(g,"recRun('friche_herbes')");put(g,'ble_noirci',2);g.ev("add('Pain de survivant','🥖',3)");g.ev('saveGame(1)');const raw=g.w.localStorage.getItem(KEY),d2=JSON.parse(raw);
 const g2=G(93,raw);g2.ev('loadGame()');
 check('partie du Cultivateur d\'avant le choix : format inchangé (pas de champ « sp »), rechargée à l\'identique, voie encore à choisir ; XP, outils, plats et ressources corrompues retrouvés',d2.ver===3&&d2.P.mt.cult.sp===undefined&&snap(g2)===snap(g)&&g2.ev("metSpec('cult')")===null&&res(g2,'ble_noirci')===2&&g2.ev("inv.some(r=>r[0]=='Pain de survivant'&&r[2]==3)")&&g2.ev("inv.some(r=>r[0]==OUTILS.faucille_ren.n)"));
 check('…puis la voie se choisit sur cette ancienne partie (niveau 18 ≥ 15), se sauvegarde et se restaure',(()=>{spec(g2,'veilleur');g2.ev('saveGame(1)');const g3=G(94,g2.w.localStorage.getItem(KEY));g3.ev('loadGame()');return g3.ev("metSpec('cult').id")==='veilleur'&&g3.ev("metXp('cult')")===g.ev("metXp('cult')")&&g3.ev('SAVE_VER')===3})());
 check('aucune erreur JS',g.errs.length+g2.errs.length+h.errs.length===0,g.errs[0]||g2.errs[0]||h.errs[0])}

console.log('\n[11] Inventaire et réserve : aucune régression');
{const g=farmer(100,30,'gardien');fillTo(g,20);g.ev('P.res={}');const inv0=canon(J(g,'inv'));
 const r=many(g,'friche_herbes',300);
 check('sac plein (20 lignes) + voie : les récoltes réussissent toutes (réserve), bonus et trouvailles compris, rien en attente, le sac n\'est pas touché',r.every(x=>!x.c)&&canon(J(g,'inv'))===inv0&&g.ev('(P.stash||[]).length')===0&&res(g,'herbes_sauvages')===qs(r,'herbes_sauvages').reduce((a,b)=>a+b,0)&&res(g,'graines_vives')===r.filter(x=>x.fd.length).length);
 check('la réserve cumule exactement ce que les récoltes annoncent (aucune ressource perdue ni créée), le plafond par ressource est respecté',(()=>{const h=farmer(101,30,'veilleur');const a=many(h,'cercle_ble_noir',200);return res(h,'ble_noirci')===qs(a,'ble_noirci').reduce((x,y)=>x+y,0)&&res(h,'graines_corrompues')===a.filter(x=>x.fd.length).length&&Object.values(J(h,'P.res')).every(q=>q<=9999)})());
 check('sac plein : une recette de voie dont le plat est nouveau est refusée (code sac), rien n\'est consommé — règle d\'avant inchangée ; avec une ligne libre, elle passe',(()=>{moveTo(g,[3,3]);g.ev("P.res={};CR.at=0");put(g,'farine_cendree',2);put(g,'graines_vives',1);const s0=snap(g),a=C(g,'galette_semeur'),s1=snap(g);g.ev("inv.pop();CR.at=0");const b=C(g,'galette_semeur');return a.ok===0&&a.c==='sac'&&s1===s0&&b.ok===1})());
 check('choisir une voie ne touche pas à l\'inventaire, à la réserve, au héros ni à la quête (seule P.mt.cult.sp apparaît)',(()=>{const h=hero(102);heroLv(h,40);lvl(h,17);put(h,'ble_cendre',5);h.ev("add('Pain rassis','🍞',2)");const a=JSON.parse(h.ev(SNAP));spec(h,'veilleur');const b=JSON.parse(h.ev(SNAP));const sp=b.P.mt.cult.sp;delete b.P.mt.cult.sp;return sp==='veilleur'&&canon(a)===canon(b)})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[12] Interface de choix et de consultation (parchemin, iPhone)');
{const g=hero(110);heroLv(g,40);moveTo(g,[3,3]);lvl(g,15);g.ev("crOpen('cult')");const $=s=>dom(g).querySelector(s),$$=s=>dom(g).querySelectorAll(s),txt=()=>$('#sh').textContent;
 $('#sh [data-a="spO"]').click();
 check('présentation avant le choix : les deux voies côte à côte (une carte chacune) avec identité, avantages chiffrés, lieux et recettes réservés, « pour qui ? »',$$('#sh .spc').length===2&&/Gardien des semences/.test(txt())&&/Veilleur de la corruption/.test(txt())&&/25 % de chances d'obtenir \+1 sur chaque ressource ordinaire/.test(txt())&&/\+20 % d'XP de métier sur les récoltes classiques/.test(txt())&&/30 % de chances d'obtenir \+1 sur chaque ressource corrompue/.test(txt())&&/15 % de chances de trouver 🌻 Graines vives/.test(txt())&&/12 % de chances de trouver 🌑 Graines corrompues/.test(txt())&&/Lisière noircie du cercle/.test(txt())&&/Galette du semeur/.test(txt())&&/Onguent du veilleur/.test(txt())&&/pour durer/.test(txt())&&/pour oser/.test(txt()));
 check('le caractère exclusif et définitif est annoncé avant le choix ; les deux cartes sont distinctes (or / violet « cor »)',/Il est définitif/.test(txt())&&/reste fermée/.test(txt())&&$$('#sh .spc.cor').length===1&&$('#sh .spc:not(.cor) h3').textContent.includes('Gardien'));
 check('les chiffres affichés viennent des données : changer fx change le texte (aucune valeur écrite en dur dans l\'interface)',(()=>{g.ev("MET.cult.sp[0].fx.qo=.4");const h=g.ev("spLines('cult',MET.cult.sp[0]).join('|')");g.ev("MET.cult.sp[0].fx.qo=.25");return /40 % de chances/.test(h)})());
 $('#sh [data-a="spP"][data-s="gardien"]').click();
 check('« Suivre cette voie » n\'enregistre rien : une fiche collante demande confirmation (choix définitif, voie perdue nommée), avec « Confirmer » et « Retour »',g.ev("metSpec('cult')")===null&&/Choix définitif/.test(txt())&&/renonces à 🕯️ Veilleur de la corruption pour toujours/.test(txt())&&!!$('#sh .det.pin [data-a="spC"]')&&!!$('#sh .det.pin [data-a="spX"]'));
 $('#sh [data-a="spX"]').click();
 check('« Retour » annule : aucune voie choisie, plus de fiche de confirmation',g.ev("metSpec('cult')")===null&&!$('#sh [data-a="spC"]')&&g.ev("spCf")==='');
 $('#sh [data-a="spP"][data-s="veilleur"]').click();$('#sh [data-a="spC"]').click();
 check('confirmation : la voie est choisie, le résultat est annoncé dans le panneau et le journal, les effets sont déjà actifs',g.ev("metSpec('cult').id")==='veilleur'&&/Spécialisation choisie : 🕯️ Veilleur de la corruption/.test(txt())&&/dès maintenant/.test(txt())&&/Spécialisation choisie/.test(g.ev("document.getElementById('lg').textContent"))&&J(g,"spFx('cult')").qc>0);
 check('consultation : le panneau montre la voie (ligne compacte « Ta voie »), dépliable en carte complète avec « Ta voie : ses effets sont actifs » ; l\'autre voie est « fermée »',(()=>{const a=/Veilleur de la corruption/.test(txt())&&/Ta voie/.test(txt())&&$$('#sh .spc').length===0;$('#sh [data-a="spO"]').click();return a&&$$('#sh .spc.on').length===1&&/Ta voie : ses effets sont actifs/.test(txt())&&/Voie fermée : 🌱 Gardien des semences/.test(txt())&&/choix est définitif/.test(txt())&&!$('#sh [data-a="spP"]')})());
 check('la fiche Héros affiche l\'emoji de la voie sur la ligne du métier ; ⚜️ a disparu',/🕯️/.test(g.ev('metSec()'))&&!/⚜️/.test(g.ev('metSec()')));
 check('lieu réservé à la voie contraire : ligne « 🔒 Voie » et raison nommée dans la fiche ; lieu de la bonne voie : prêt',(()=>{const h=hero(111);heroLv(h,40);lvl(h,19);spec(h,'gardien');tool(h,'faucille_anc');moveTo(h,[5,1]);const row=h.ev("hvRow(recOf('cercle_lisiere'))"),card=h.ev("hvCard(recOf('cercle_lisiere'),'')");const k=hero(112);heroLv(k,40);lvl(k,19);spec(k,'veilleur');tool(k,'faucille_anc');moveTo(k,[5,1]);return /🔒 Voie 🕯️/.test(row)&&/Spécialisation requise : 🕯️ Veilleur de la corruption/.test(card)&&/✔ Prêt/.test(k.ev("hvRow(recOf('cercle_lisiere'))"))})());
 check('recette réservée : la fiche dit « Spécialisation requise » ET la voie, comme pour les autres raisons',(()=>{const h=hero(113);heroLv(h,40);lvl(h,22);moveTo(h,[3,3]);return /Spécialisation requise : 🌱 Gardien des semences/.test(h.ev("crCard(rcOf('galette_semeur'),'')"))})());
 check('récolter avec bonus : le Veilleur lance sa récolte depuis le menu du lieu (Cercle 5,1) ; le message de récolte porte « ✨ Bonus de voie » ou « 🎁 Trouvaille »',(()=>{const h=farmer(114,22,'veilleur');moveTo(h,[5,1]);h.ev("zone('c')");const e=[...dom(h).querySelectorAll('#zno button.hvb')].find(b=>/Lisière noircie/.test(b.textContent));if(!e||e.disabled)return false;e.click();[...dom(h).querySelectorAll('#zno button')].find(b=>/2 minutes/.test(b.textContent)).click();const lancee=h.ev('!!hv&&hv.rc.id')==='cercle_lisiere';h.ev("hvStop('stop')");let seen=false;for(let i=0;i<80&&!seen;i++)seen=/✨ Bonus de voie|🎁 Trouvaille/.test(J(h,"recRun('cercle_lisiere')").t||'');return lancee&&seen})());
 check('cibles tactiles : boutons des cartes de voie ≥ 48 px, rangées repliées ≥ 48 px, boutons de confirmation 44 px comme les autres fiches ; cartes lisibles (texte ≥ 12 px)',(()=>{const css=fs.readFileSync(path.join(root,'css/style.css'),'utf8'),b=(css.match(/\.spc button\{[^}]*\}/)||[''])[0];return /min-height:48px/.test(b)&&/\.mrow\{[^}]*min-height:48px/.test(css)&&/\.spc li\{[^}]*font-size:13px/.test(css)&&/\.spc \.spw\{[^}]*font-size:12px/.test(css)&&/max-height:520px\)\{\.spc/.test(css)})());
 check('le panneau d\'un métier sans voie (cuir) est inchangé : aucune section « Spécialisation »',(()=>{const h=hero(115);moveTo(h,[3,3]);h.ev("crOpen('cuir')");return !/Spécialisation/.test(dom(h).getElementById('sh').textContent)&&!dom(h).querySelector('#sh .spc')})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[13] Équilibrage : un choix stratégique, pas un simple bonus de puissance');
{const g=hero(120);const sp=J(g,'MET.cult.sp'),H=J(g,'RECOLTES'),MAT=Object.assign({},J(g,'RSX'),J(g,'MAT')),MXD=J(g,'MXD');
 const ev=(rc,s)=>{const f=s?sp.find(x=>x.id===s).fx:{};let u=0;for(const[m,a,b]of rc.r){u+=(a+b)/2+(MAT[m].cor?f.qc||0:f.qo||0)}return u};
 const base=rc=>rc.r.reduce((s,[,a,b])=>s+(a+b)/2,0);
 const lines=H.flatMap(rc=>rc.r.map(([m,a,b])=>({m,a,b,cor:!!MAT[m].cor})));
 check('bonus de quantité modestes : jamais plus de +35 % sur une ligne (+1 avec une chance de 25 % ou 30 %) ; en moyenne +10 à +25 % selon la ressource',lines.every(l=>{const f=sp.find(s=>l.cor?s.fx.qc:s.fx.qo).fx,p=l.cor?f.qc:f.qo;return p/((l.a+l.b)/2)<=.35})&&sp[0].fx.qo<=.3&&sp[1].fx.qc<=.3);
 check('chaque voie ne sert que sa nature de ressource : sur les lieux ordinaires le Gardien gagne, le Veilleur non ; sur les lieux corrompus l\'inverse — aucune voie ne domine partout',(()=>{const ord=H.filter(r=>!r.sp&&!r.r.some(([m])=>MAT[m].cor)),cor=H.filter(r=>r.r.every(([m])=>MAT[m].cor)&&!r.sp);return ord.length>8&&cor.length>=3&&ord.every(r=>ev(r,'gardien')>ev(r,'veilleur')&&ev(r,'veilleur')===base(r))&&cor.every(r=>ev(r,'veilleur')>ev(r,'gardien')&&ev(r,'gardien')===base(r))})());
 /* XP au meilleur lieu à chaque niveau de 15 à 30 (outil disponible selon le niveau : faucille rudimentaire / renforcée à 16 / ancienne à 20) */
 const xpAt=(L,s)=>{const tq=L>=20?3:L>=16?2:1,xo=s?sp.find(x=>x.id===s).fx.xo:0;let b=0;for(const h of H){if((h.lv||1)>L||(h.sp&&h.sp!==s)||(h.o&&(h.oq||1)>tq))continue;const x=Math.max(1,Math.round(h.xp*MXD[Math.min(Math.max(0,L-h.lv),MXD.length-1)])),y=xo&&!h.r.some(([m])=>MAT[m].cor)?x+Math.max(1,Math.round(x*xo)):x;b=Math.max(b,y)}return b};
 const ratios=[];for(let L=15;L<=30;L++)ratios.push(xpAt(L,'veilleur')/xpAt(L,'gardien'));
 check('progression : à chaque niveau de 15 à 30, l\'XP au meilleur lieu du Veilleur vaut entre 75 % et 135 % de celle du Gardien (ni l\'un ni l\'autre ne progresse nettement plus vite) : '+Math.min(...ratios).toFixed(2)+' à '+Math.max(...ratios).toFixed(2),ratios.every(r=>r>=.75&&r<=1.35)&&sp.length===2);
 check('le bonus d\'XP du Gardien ne dépasse jamais 20 % et l\'XP sans voie d\'un niveau n\'est jamais dépassée de plus de 25 % au meilleur lieu',(()=>{for(let L=15;L<=30;L++){const a=xpAt(L,null),b=xpAt(L,'gardien');if(b>a*1.25+1||b<a)return false}return true})());
 const NEW=J(g,"RECETTES.filter(r=>r.sp)"),CONS=J(g,'CONS'),tot=r=>CONS[r.c[0]]*r.c[2],per=r=>CONS[r.c[0]];
 const G2=NEW.filter(r=>r.sp==='gardien'),V3=NEW.filter(r=>r.sp==='veilleur');
 check('plats : le Veilleur obtient le plat le plus puissant (par portion), le Gardien le plus de PV au total par préparation (2 portions) — deux logiques, aucune ne l\'emporte sur tout',Math.max(...V3.map(per))>Math.max(...G2.map(per))&&Math.max(...G2.map(tot))>Math.max(...V3.map(tot))&&Math.max(...NEW.map(per))<=50);
 check('les plats corrompus coûtent plus cher en ingrédients rares : un plat du Veilleur demande au moins 3 ingrédients dont un corrompu (ceux du Gardien : ordinaires + 1 graine vive)',V3.every(r=>r.in.length>=2&&r.in.reduce((s,[,q])=>s+q,0)>=3&&r.in.some(([m])=>MAT[m].cor))&&G2.every(r=>r.in.every(([m])=>!MAT[m].cor)&&r.in.some(([m])=>m==='graines_vives')));
 check('aucune ressource corrompue n\'est « systématiquement meilleure » : la farine noircie coûte plus d\'ingrédients que le pain de survivant pour des PV voisins (45 contre 30)',(()=>{const pn=NEW.find(r=>r.id==='pain_noir'),ps=J(g,"rcOf('pain_survivant')");return CONS['Pain noir']<=CONS['Pain de survivant']*1.5&&pn.in.reduce((s,[,q])=>s+q,0)>=ps.in.reduce((s,[,q])=>s+q,0)})());
 check('l\'économie des ressources rares est préservée : la trouvaille d\'une voie reste ≤ 15 % et n\'ajoute jamais plus d\'1 ressource par récolte ; l\'épi du cercle et la cendre ascendante ne sont ni récoltés ni trouvés plus tôt',sp.every(s=>s.fx.fd.every(([,p])=>p<=.15))&&!sp.some(s=>s.fx.fd.some(([m])=>m==='epi_cercle'||m==='cendre_ascendante'))&&H.filter(r=>r.sp).every(r=>!r.r.some(([m])=>m==='epi_cercle'||m==='cendre_ascendante')));
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log(`\n${ko?'✘':'✔'} ${ok} réussi(s), ${ko} échec(s)`);
if(ko){console.log('Échecs :');fails.forEach(f=>console.log(' - '+f))}
process.exit(ko?1:0);
