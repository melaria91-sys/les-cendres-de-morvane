'use strict';
/* Phase 9 — artisanat : métier du travailleur du cuir (jsdom, sans rendu graphique réel).
   Vérifie : les données (métiers, matières brutes et transformées, recettes, ateliers, objets fabriqués) et leur cohérence (metCheck) ; le butin de peaux (seulement certains ennemis, configurable,
   jamais en double ; depuis l'étape I1 les matières vont dans la réserve P.res : un sac plein ne les met plus en attente) ; la transformation peaux → cuir ; la consommation exacte ; l'impossibilité de fabriquer sans les matières, le niveau ou l'atelier ;
   l'obtention et l'équipement des objets ; niveaux, expérience, déblocage et plafond du métier ; l'absence de duplication (double activation) ; le sac plein (aucune perte : seul un objet fabriqué demande une ligne libre) ; la persistance
   et les anciennes sauvegardes ; l'interface (panneau, raisons d'indisponibilité) ; l'extensibilité (un 2e métier ajouté par les seules données) ; la progression simulée ; les règles de temps de la phase 8.
   Usage : node tests/craft.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const G=(seed=1,save)=>loadGame(root,{seed,save});
const J=(g,code)=>JSON.parse(g.ev('JSON.stringify('+code+')'));
/* Partie neuve au village (fenêtre d'ouverture fermée). CR.gap = 0 : le garde-fou de double activation est testé à part ([8], [13]). */
function hero(seed=1,cls='g'){const g=G(seed);g.ev(`csStart('${cls}')`);g.ev('zclose()');g.ev('CR.gap=0');return g}
const put=(g,id,q)=>g.ev(`add(MAT['${id}'].n,MAT['${id}'].e,${q})`),have=(g,id)=>g.ev(`matBag('${id}')`);
const fillTo=(g,n)=>g.ev(`(function(){let i=0;while(inv.length<${n})inv.push(['Caillou '+(i++),'▫️',1])})()`);
const lvl=g=>g.ev("metLv('cuir')"),xp=g=>g.ev("metXp('cuir')"),dom=g=>g.w.document;
const cell=(g,b)=>J(g,`(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='${b}'&&pass(x,y))return[x,y];return null})()`);
const moveTo=(g,[x,y])=>g.ev(`px=${x};py=${y};vx=px;vy=py;lastB=map[py][px];hud()`);
/* Combat réel gagné avec un hasard contrôlé : les ressources de test tombent, les objets et quêtes aléatoires non. */
function win(g,b,types){g.ev(`startCombat('${b}',{types:${JSON.stringify(types)}})`);g.ev("(function(){const r={loot:{...LOOT_CHANCE},mat:{}};for(const id in MAT)if(MAT[id].src){r.mat[id]={};for(const n in MAT[id].src){r.mat[id][n]=MAT[id].src[n][0];MAT[id].src[n][0]=1}}globalThis.__craftDropRates=r;Object.keys(LOOT_CHANCE).forEach(k=>LOOT_CHANCE[k]=1)})()");g.ev('Math.random=()=>.5');g.ev('win()');g.ev("(function(){Object.assign(LOOT_CHANCE,__craftDropRates.loot);for(const id in __craftDropRates.mat)for(const n in __craftDropRates.mat[id])MAT[id].src[n][0]=__craftDropRates.mat[id][n];delete globalThis.__craftDropRates})()");g.advance(2000);return dom(g).getElementById('crc').textContent}
const done=g=>{g.ev("$('cont').click()");g.reseed(77)};
const CUM=g=>J(g,'MET.cuir.xp').reduce((a,v)=>(a.push(a[a.length-1]+v),a),[0]);
console.log('Racine testée :',root);

console.log('\n[1] Données : cohérence, matières, objets fabriqués');
{const g=hero(1),errs=J(g,'metCheck()');
 check('metCheck() : métiers, matières, recettes, ateliers et objets sont cohérents',errs.length===0,errs.join(' ; '));
 const cat=c=>J(g,`Object.keys(MAT).filter(k=>MAT[k].c=='${c}')`);
 check('ressources brutes : peau brute, peau épaisse (nouvelles), herbe sombre et minerai de fer (déjà dans le jeu) ; celles du Cultivateur (I2) viennent après',cat('brute').slice(0,4).join()==='peau_brute,peau_epaisse,herbe_sombre,minerai_fer',cat('brute').join());
 check('ressources transformées : cuir, cuir épais (puis celles du Cultivateur)',cat('transformee').slice(0,2).join()==='cuir,cuir_epais',cat('transformee').join());
 check('herbe sombre et minerai de fer reprennent LOOT : nom et emoji non dupliqués',g.ev("MAT.herbe_sombre.ext&&MAT.herbe_sombre.n==LOOT.f[0]&&MAT.herbe_sombre.e==LOOT.f[1]&&MAT.minerai_fer.ext&&MAT.minerai_fer.n==LOOT.m[0]&&MAT.minerai_fer.e==LOOT.m[1]"));
 const src=J(g,"Object.keys(MAT).flatMap(k=>Object.keys(MAT[k].src||{}).map(m=>k+':'+m)).sort()");
 check('seuls 4 ennemis donnent des peaux : Rat, Gros rat (peau brute) ; Sanglier, Ours des neiges (peau épaisse)',src.join()==='peau_brute:Gros rat,peau_brute:Rat,peau_epaisse:Ours des neiges,peau_epaisse:Sanglier',src.join());
 const crafted=J(g,"RECETTES.filter(r=>r.k=='fab'&&r.i).map(r=>IT(r.i))"),ids=new Set(crafted.map(i=>i.id)),SL=crafted.map(i=>i.slot).sort().join();
 check('6 objets fabriqués, un par emplacement',crafted.length===6&&SL==='belt,cape,chest,feet,hands,head',SL);
 check('aucun objet fabriqué ne se lâche en combat (ni src ni ch)',crafted.every(i=>!i.src&&i.ch==null));
 check('chaque objet fabriqué donne des PV et de l\'armure (utile aux deux classes, comme les objets du chapitre 1)',crafted.every(i=>i.s.hp>0&&i.s.a>0));
 const rest=J(g,'ITEMS').filter(i=>!ids.has(i.id)&&i.id!=='couronne'),beaten=crafted.filter(x=>!rest.filter(z=>z.slot===x.slot).some(z=>Object.keys(z.s).some(k=>z.s[k]>(x.s[k]||0))));
 check('aucun objet fabriqué ne surpasse tous les butins de son emplacement (une alternative, pas un remplacement)',beaten.length===0,beaten.map(i=>i.id).join());
 const used=J(g,"Object.keys(MAT).map(k=>[k,RECETTES.filter(r=>r.in.some(([m])=>m==k)).length,/métiers à venir|futures récoltes/.test(MAT[k].t||'')])");
 check('aucune matière inutile : chacune sert à au moins une recette (sauf les ingrédients rares qui annoncent leur usage futur dans leur texte, étape I2)',used.every(([,n,f])=>n>=1||f),JSON.stringify(used));
 check('une matière sert à plusieurs recettes (herbe sombre : transformation et fabrication)',used.find(([k])=>k==='herbe_sombre')[1]>=2);
 check('une recette consomme plusieurs types de matières (manteau du pisteur : 3)',g.ev("rcOf('cape_pisteur').in.length")===3);
 check('chaque objet fabriqué est produit par exactement une recette',crafted.every(i=>g.ev(`RECETTES.filter(r=>r.i=='${i.id}').length`)===1));
 check('l\'atelier du village fournit le type « cuir » (provisoire : aucune forge ni tannerie n\'existe dans le jeu)',g.ev("ATELIERS.length===1&&ATELIERS[0].id=='village'&&ATELIERS[0].types.includes('cuir')&&ATYPE.cuir=='atelier de cuir'"));
 const bad=J(g,"(function(){const N=new Set(Object.values(MAT).filter(m=>!m.ext).map(m=>m.n)),I=new Set(RECETTES.map(r=>r.i).filter(Boolean));return QU.filter(q=>{const o=q.o,w=q.w||{};return(o.l||[]).some(l=>N.has(l[0]))||N.has(o.n)||(w.r||[]).some(r=>N.has(r[0]))||(w.i||[]).some(i=>I.has(i))}).map(q=>q.id)})()");
 check('l\'artisanat n\'est exigé par aucune quête (ni matière ni objet fabriqué dans leurs objectifs ou récompenses)',bad.length===0,bad.join());
 check('aucune erreur JS au chargement',g.errs.length===0,g.errs[0])}

console.log('\n[2] Butin de peaux après un combat');
{const g=hero(2),names=J(g,"[...new Set([...Object.values(MON).flat(),...Object.values(DMON)].map(m=>m[0]))]"),got={};
 for(const n of names){const r=J(g,`(function(){const r={},q=[];Math.random=()=>0;matDrop(${JSON.stringify(n)},r,q);return Object.values(r).map(o=>o.n+' ×'+o.q)})()`);if(r.length)got[n]=r.join()}
 check(`avec un tirage toujours gagnant, ${Object.keys(got).length} ennemis sur ${names.length} donnent une peau : Rat, Gros rat, Sanglier, Ours des neiges (les autres, rien)`,
  JSON.stringify(Object.keys(got).sort())===JSON.stringify(['Gros rat','Ours des neiges','Rat','Sanglier'])&&got['Rat']==='Peau brute ×1'&&got['Gros rat']==='Peau brute ×1'&&got['Sanglier']==='Peau épaisse ×1'&&got['Ours des neiges']==='Peau épaisse ×1',JSON.stringify(got));
 check('un ennemi sans peau ne consomme aucun tirage de hasard (Corbeau, Vagabond, Épouvantail…)',g.ev("(function(){Math.random=()=>{throw new Error('tirage')};try{['Corbeau','Vagabond','Tournesol','Araignée','Golem de pierre',\"L'Épouvantail des Cendres\"].forEach(n=>matDrop(n,{},[]));return true}catch(e){return false}})()"));
 const q=(mon,seq)=>J(g,`(function(){const s=${JSON.stringify(seq)};Math.random=()=>s.shift();const r={};matDrop(${JSON.stringify(mon)},r,[]);return{r:Object.values(r).map(o=>o.q),left:s.length}})()`);
 let a=q('Rat',[.1,.99]);check('Rat : toujours 1 peau (quantité min = max = 1)',a.r[0]===1&&a.left===0,JSON.stringify(a));
 a=q('Gros rat',[.1,0]);check('Gros rat : 1 peau au minimum',a.r[0]===1,JSON.stringify(a));
 a=q('Gros rat',[.1,.99]);check('Gros rat : 2 peaux au maximum',a.r[0]===2,JSON.stringify(a));
 a=q('Rat',[.95]);check('chance ratée : aucune peau, un seul tirage consommé',a.r.length===0&&a.left===0,JSON.stringify(a));
 g.ev("MAT.peau_brute.src.Rat=[1,3,3]");a=q('Rat',[.5,.5]);
 check('chances et quantités = des données : modifier MAT.peau_brute.src change le butin sans toucher au code',a.r[0]===3,JSON.stringify(a))}
{const g=hero(21),txt=win(g,'v',[1,1]);
 check('victoire sur 2 rats (combat réel) : 2 peaux brutes dans le sac',have(g,'peau_brute')===2,String(have(g,'peau_brute')));
 check('l\'écran de résultats annonce « 🟤 Peau brute ×2 »',/🟤 Peau brute ×2/.test(txt),txt.slice(0,160));
 check('conseil affiché une seule fois, à la première peau (atelier du village)',/Atelier du village/.test(txt)&&g.ev('P.tips.metier')===1);
 g.ev('win()');g.advance(100);
 check('win() rappelé sur le même combat : aucun doublon (toujours 2 peaux)',have(g,'peau_brute')===2,String(have(g,'peau_brute')));
 check('récupérer des peaux ne donne aucune expérience de métier',xp(g)===0&&lvl(g)===1);
 done(g);
 const t2=win(g,'v',[1]);check('2e combat : 1 peau de plus (3), le conseil ne revient pas',have(g,'peau_brute')===3&&!/Atelier du village/.test(t2),String(have(g,'peau_brute')));done(g);
 win(g,'v',[0,2]);check('Corbeau + Vagabond : aucune peau (toujours 3)',have(g,'peau_brute')===3);done(g);
 win(g,'f',[1]);check('Sanglier (forêt) : peau épaisse',have(g,'peau_epaisse')>=1,String(have(g,'peau_epaisse')));done(g);
 win(g,'m',[2]);check('Ours des neiges (montagne) : peau épaisse en plus',have(g,'peau_epaisse')>=2,String(have(g,'peau_epaisse')));
 check('aucune erreur JS pendant les combats',g.errs.length===0,g.errs[0])}
{const g=hero(22);fillTo(g,20);const txt=win(g,'v',[1,1]);
 check('sac plein (20 lignes) : les 2 peaux vont dans la réserve (jamais en attente 📦, jamais perdues) et le sac ne change pas',have(g,'peau_brute')===2&&g.ev('stashN()')===0&&g.ev('inv.length')===20,'réserve '+have(g,'peau_brute'));
 check('l\'écran de résultats annonce le butin, sans « en attente »',/Peau brute ×2/.test(txt)&&!/en attente/.test(txt),txt.slice(0,200));
 check('la pomme du butin de biome va aussi dans la réserve (sac plein : aucune attente)',g.ev("resQty('pomme')")===2&&g.ev('stashN()')===0)}
{const g=hero(23);put(g,'peau_brute',1);fillTo(g,20);win(g,'v',[1,1]);
 check('sac plein, peau déjà en réserve : la quantité grossit (1 → 3), rien en attente',have(g,'peau_brute')===3&&g.ev('stashN()')===0,String(have(g,'peau_brute')))}

console.log('\n[3] Transformation : peaux brutes → cuir');
{const g=hero(31);put(g,'peau_brute',5);const r=J(g,"craftRun('tanner',1)");
 check('« Tanner les peaux » réussit avec 5 peaux brutes',r.ok===1,JSON.stringify(r).slice(0,200));
 check('consommation exacte : 2 peaux brutes en moins (5 → 3), 1 cuir en plus',have(g,'peau_brute')===3&&have(g,'cuir')===1,have(g,'peau_brute')+'/'+have(g,'cuir'));
 check('+6 XP de métier (niveau 1, recette de niveau 1)',xp(g)===6&&lvl(g)===1,String(xp(g)));
 check('le résultat annonce le produit, les matières consommées et l\'XP',/Cuir ×1/.test(r.t)&&/−2 🟤 Peau brute/.test(r.t)&&/\+6 XP/.test(r.t),r.t);
 check('maximum de « Tout traiter » avec 3 peaux : 1 (2 peaux par cuir)',g.ev("craftMax(rcOf('tanner'))")===1);
 put(g,'peau_brute',5);check('maximum avec 8 peaux : 4',g.ev("craftMax(rcOf('tanner'))")===4);
 const b=J(g,"craftRun('tanner',4)");
 check('lot ×4 : 8 peaux → 4 cuirs (5 en tout) en une seule opération, +24 XP',b.ok===1&&have(g,'peau_brute')===0&&have(g,'cuir')===5&&xp(g)===30,JSON.stringify([have(g,'peau_brute'),have(g,'cuir'),xp(g)]));
 check('niveau 2 atteint pendant le lot : recette débloquée annoncée',b.lv0===1&&b.lv1===2&&b.news.map(x=>x.id).join()==='gants_cuir'&&/niveau 2/.test(b.t),b.t);
 check('« Tannage soigné » (niveau 3) encore verrouillé au niveau 2',g.ev("craftCheck(rcOf('tanner_soigne'),1).some(c=>c.c=='lv')"));
 g.ev("metGain('cuir',10)");put(g,'peau_brute',3);const s=J(g,"craftRun('tanner_soigne',1)");
 check('Tannage soigné (niveau 3) : 3 peaux → 2 cuirs (meilleur rendement que 2 → 1)',s.ok===1&&have(g,'peau_brute')===0&&have(g,'cuir')===7,JSON.stringify([s.ok,have(g,'peau_brute'),have(g,'cuir')]));
 check('plusieurs matières : « Tanner les peaux épaisses » consomme 2 peaux épaisses ET 1 herbe sombre (5 → niveau 5 requis)',(()=>{g.ev("P.mt={cuir:{xp:"+CUM(g)[4]+"}}");put(g,'peau_epaisse',3);put(g,'herbe_sombre',2);const e=J(g,"craftRun('tanner_epais',1)");return e.ok===1&&have(g,'peau_epaisse')===1&&have(g,'herbe_sombre')===1&&have(g,'cuir_epais')===1})())}

console.log('\n[4] Impossible sans les matériaux nécessaires');
{const g=hero(41);put(g,'peau_brute',1);const S=()=>JSON.stringify(J(g,'({inv,res:P.res,mt:P.mt,stash:P.stash||[]})')),s0=S(),r=J(g,"craftRun('tanner',1)");
 check('1 peau brute seulement : « Tanner » refusé (matériaux manquants, avec les quantités)',r.ok===0&&r.c==='mat'&&/Matériaux manquants/.test(r.t)&&/1\/2/.test(r.t),JSON.stringify(r));
 check('échec : rien n\'est consommé ni gagné (sac, XP, butin en attente identiques)',S()===s0);
 const f=J(g,"craftRun('ceinture_cuir',1)");check('sans cuir : la ceinture est refusée',f.ok===0&&f.c==='mat'&&S()===s0);
 put(g,'cuir',1);const f2=J(g,"craftRun('ceinture_cuir',1)");check('1 cuir sur 2 requis : refusé, le cuir reste dans le sac',f2.ok===0&&have(g,'cuir')===1&&xp(g)===0);
 check('recette inconnue : refusée proprement',J(g,"craftRun('nimportequoi',1)").c==='inconnue');
 put(g,'peau_brute',5);const n0=have(g,'peau_brute');J(g,"craftRun('tanner',-3)");
 check('quantité demandée absurde (−3) : une seule opération, jamais de stock négatif',n0-have(g,'peau_brute')===2&&g.ev("inv.every(r=>r[2]>0)"));
 check('manteau du pisteur : refusé tant qu\'il manque UN type de matière (cuir épais, fer, herbe)',(()=>{g.ev("P.mt={cuir:{xp:"+CUM(g)[8]+"}}");put(g,'cuir_epais',4);put(g,'herbe_sombre',2);const c=J(g,"craftCheck(rcOf('cape_pisteur'),1)"),r2=J(g,"craftRun('cape_pisteur',1)");return c.some(x=>x.c==='mat')&&/Minerai de fer 0\/2/.test(c[0].t)&&r2.ok===0&&have(g,'cuir_epais')===4})())}

console.log('\n[5] Objets fabriqués : obtention, équipement, statistiques, fiche');
{const g=hero(51);put(g,'cuir',2);const hp0=g.ev('P.hpm'),a0=g.ev('P.a'),php=g.ev('P.hp'),r=J(g,"craftRun('ceinture_cuir',1)");
 check('« Ceinture de cuir » : 2 cuirs consommés, l\'objet est dans le sac (1 exemplaire, id et couleur de rareté)',r.ok===1&&have(g,'cuir')===0&&g.ev("inv.filter(r=>r[4]=='ceinture_cuir'&&r[2]===1&&r[3]==RAR[0][1]).length")===1,JSON.stringify(r).slice(0,120));
 check('+20 XP de métier, niveau 2',xp(g)===20&&lvl(g)===2,String(xp(g)));
 g.ev("equip(inv.findIndex(r=>r[4]=='ceinture_cuir'))");
 check('équipée : +6 PV max et +1 d\'armure interne (affichée +0,5) via recalc',g.ev('P.hpm')-hp0===6&&g.ev('P.a')-a0===1&&g.ev("P.eq.belt.id")==='ceinture_cuir',g.ev('P.hpm')+'/'+g.ev('P.a'));
 check('équiper ne soigne pas : PV actuels inchangés',g.ev('P.hp')===php);
 g.ev("unequip('belt')");
 check('retirée : valeurs d\'origine, l\'objet revient dans le sac',g.ev('P.hpm')===hp0&&g.ev('P.a')===a0&&g.ev("inv.some(r=>r[4]=='ceinture_cuir')"));
 g.ev("tab='inv';selIt={k:'i',v:inv.findIndex(r=>r[4]=='ceinture_cuir')};panel()");const c=dom(g).querySelector('#sh .det.pin'),T=c?c.textContent:'';
 check('fiche de l\'objet dans le sac : nom, rareté, bonus affichés (+0,5 Armure, +6 Vitalité, +1 % Esquive), verdict, bouton Équiper',/Ceinture de cuir/.test(T)&&/Commun/.test(T)&&/\+0,5 Armure/.test(T)&&/\+6 Vitalité/.test(T)&&/\+1 % Esquive/.test(T)&&/Emplacement libre/.test(T)&&/Équiper/.test(T),T);
 for(const cls of['g','a']){const h=hero(52,cls);['ceinture_cuir','gants_cuir','bottes_cuir','capuchon_cuir','cuirasse_cuir','cape_pisteur'].forEach(i=>h.ev(`inv.push(row(IT('${i}')));equip(inv.length-1)`));
  const e=J(h,"(function(){const b=baseStats(P.cls,P.lv);return{hpm:P.hpm-b.hpm,a:P.a-b.a,f:P.f-b.f,d:P.d-b.d}})()");
  check(`classe ${cls} : les 6 pièces portées ensemble donnent ${e.hpm} PV, ${e.a/2} d'armure affichée, +${e.f} Force, +${e.d} Dextérité (somme des données, aucun bonus caché)`,e.hpm===6+3+4+10+9+10&&e.a===1+1+1+1+3+1&&e.f===0&&e.d===2,JSON.stringify(e))}}

console.log('\n[6] Niveaux et expérience du métier');
{const g=hero(61),cum=CUM(g);let bad=[];
 for(let L=1;L<=10;L++)for(const x of(L<10?[cum[L-1],cum[L]-1]:[cum[9],cum[9]+500])){g.ev(`P.mt={cuir:{xp:${x}}}`);if(lvl(g)!==L)bad.push(x+' → '+lvl(g)+' (attendu '+L+')')}
 check('chaque seuil de la courbe donne le bon niveau (XP cumulée : '+cum.join(' / ')+')',bad.length===0,bad.join(' ; '));
 g.ev("P.mt={cuir:{xp:20}}");const pr=J(g,"metProg('cuir')");
 check('XP 20 : niveau 2, 5 XP dans le niveau, 25 pour le suivant (affichage « 5 / 25 »)',pr.lv===2&&pr.into===5&&pr.need===25&&!pr.max,JSON.stringify(pr));
 g.ev("P.mt={}");g.ev("metGain('cuir',99999)");
 check('plafond : XP bornée au niveau 10, maximum signalé',xp(g)===cum[9]&&lvl(g)===10&&g.ev("metProg('cuir').max")===1,xp(g)+' / '+lvl(g));
 g.ev("metGain('cuir',50)");check('au niveau maximal, plus aucune XP accumulée',xp(g)===cum[9]);
 const dec=[1,2,3,4,5,6,8,10].map(L=>g.ev(`rcXp(rcOf('tanner'),${L})`));
 check('XP d\'une recette de niveau 1 selon le niveau du métier : décroissante, jamais nulle ('+dec.join(', ')+') : la recette simple n\'est pas la meilleure voie',dec.every((v,i)=>v>=1&&(i==0||v<=dec[i-1]))&&dec[0]===6&&dec[dec.length-1]<dec[0],dec.join());
 check('une recette avancée rapporte plus qu\'une simple au même niveau (niveau 9 : cape vs transformation de niveau 1)',g.ev("rcXp(rcOf('cape_pisteur'),9)>rcXp(rcOf('tanner'),9)*10"));
 const h=hero(62);h.ev("while(P.lv<10)gain(xpNeed(P.lv)-P.xp)");
 check('personnage niveau '+h.ev('P.lv')+' mais métier niveau 1 : niveaux indépendants, l\'XP du héros ne touche pas le métier',h.ev('P.lv')>=10&&lvl(h)===1&&xp(h)===0);
 const k=hero(63);k.ev("P.mt={cuir:{xp:80}}");check('métier niveau 4 avec un personnage niveau 1',k.ev('P.lv')===1&&lvl(k)===4);
 const a=hero(64),b=hero(64);b.ev("P.mt={cuir:{xp:635}};recalc()");const st=x=>JSON.stringify(x.ev("[P.hpm,P.f,P.d,P.a,P.pmb,P.mpm]"));
 check('aucun bonus de statistique arbitraire : métier niveau 10 = mêmes caractéristiques que niveau 1',st(a)===st(b),st(a)+' / '+st(b))}

console.log('\n[7] Déblocage des recettes');
{const g=hero(71),cum=CUM(g),expect={1:['tanner','ceinture_cuir'],2:['gants_cuir'],3:['tanner_soigne','bottes_cuir'],4:['capuchon_cuir'],5:['tanner_epais'],7:['cuirasse_cuir'],9:['cape_pisteur']};let bad=[];
 for(let L=1;L<=10;L++){g.ev(`P.mt={cuir:{xp:${cum[L-1]}}}`);const un=J(g,"RECETTES.filter(r=>r.mt=='cuir'&&!craftCheck(r,1).some(c=>c.c=='lv')).map(r=>r.id)").sort().join(),want=Object.entries(expect).filter(([l])=>+l<=L).flatMap(([,v])=>v).sort().join();if(un!==want)bad.push('niv '+L+' : '+un+' ≠ '+want)}
 check('à chaque niveau du métier (1 → 10), exactement les recettes prévues sont débloquées',bad.length===0,bad.join(' | '));
 g.ev("P.mt={}");put(g,'cuir',5);const r=J(g,"craftRun('gants_cuir',1)");
 check('recette verrouillée refusée même avec les cuirs et l\'atelier : raison claire, rien consommé',r.ok===0&&r.c==='lv'&&have(g,'cuir')===5&&/Niveau 2 du métier requis \(tu es niveau 1\)/.test(r.t),r.t);
 g.ev("metGain('cuir',15)");const r2=J(g,"craftRun('gants_cuir',1)");
 check('niveau 2 atteint : les gants se fabriquent (3 cuirs consommés, 2 restent)',r2.ok===1&&have(g,'cuir')===2&&g.ev("inv.some(r=>r[4]=='gants_cuir')"),JSON.stringify(r2).slice(0,100));
 check('niveau 10 = maîtrise : aucune recette au-delà du niveau 9',g.ev("Math.max(...RECETTES.filter(r=>r.mt=='cuir').map(r=>r.lv))")===9&&g.ev("MET.cuir.max")===10)}

console.log('\n[8] Double activation : aucune duplication');
{const g=hero(81);g.ev('CR.gap=600');put(g,'peau_brute',8);
 const r1=J(g,"craftRun('tanner',1)"),r2=J(g,"craftRun('tanner',1)");
 check('2 activations immédiates : une seule opération (8 → 6 peaux), la 2e est ignorée sans rien consommer',r1.ok===1&&r2.ok===0&&r2.c==='double'&&have(g,'peau_brute')===6&&have(g,'cuir')===1&&xp(g)===6,JSON.stringify([have(g,'peau_brute'),have(g,'cuir'),xp(g)]));
 check('3e et 4e activations dans le délai : toujours ignorées',J(g,"craftRun('tanner',1)").c==='double'&&J(g,"craftRun('tanner',3)").c==='double'&&have(g,'peau_brute')===6);
 g.ev('CR.at=Date.now()-601');const r3=J(g,"craftRun('tanner',1)");
 check('après le délai, une activation volontaire est prise en compte (6 → 4 peaux)',r3.ok===1&&have(g,'peau_brute')===4);
 g.ev('CR.at=Date.now()+3600000');const r4=J(g,"craftRun('tanner',1)");
 check('horloge de l\'appareil reculée d\'une heure : le garde-fou ne bloque pas (4 → 2 peaux)',r4.ok===1&&have(g,'peau_brute')===2,JSON.stringify(r4))}
{const g=hero(82);put(g,'peau_brute',2);const a=J(g,"craftRun('tanner',1)"),b=J(g,"craftRun('tanner',1)");
 check('matériaux pour UNE seule opération et double activation : 1 cuir, 0 peau, jamais de stock négatif',a.ok===1&&b.ok===0&&have(g,'peau_brute')===0&&have(g,'cuir')===1&&g.ev("inv.every(r=>r[2]>0)"),JSON.stringify([a.ok,b.ok,b.c]));
 put(g,'cuir',2);const c=J(g,"craftRun('ceinture_cuir',1)"),d=J(g,"craftRun('ceinture_cuir',1)");
 check('objet : double activation avec 3 cuirs = UNE seule ceinture fabriquée',c.ok===1&&d.ok===0&&g.ev("inv.filter(r=>r[4]=='ceinture_cuir').length")===1&&have(g,'cuir')===1)}

console.log('\n[9] Sac plein : aucune perte (étape I1 : les ressources n\'occupent plus le sac, seul un OBJET demande une ligne)');
{const g=hero(91);g.ev('inv.length=0');fillTo(g,19);put(g,'cuir',2);
 check('situation : 19 lignes, 2 cuirs en réserve (le cuir ne compte pas dans les lignes du sac)',g.ev('inv.length')===19&&have(g,'cuir')===2);
 const r=J(g,"craftRun('ceinture_cuir',1)");
 check('une ligne libre suffit : la ceinture se fabrique, les 2 cuirs sont consommés, le sac passe à 20 lignes',r.ok===1&&g.ev('inv.length')===20&&g.ev("inv.some(r=>r[4]=='ceinture_cuir')")&&have(g,'cuir')===0&&g.ev('stashN()')===0,JSON.stringify(r).slice(0,100))}
{const g=hero(92);g.ev('inv.length=0');fillTo(g,20);put(g,'cuir',3);const S=()=>JSON.stringify(J(g,'({inv,res:P.res,mt:P.mt,stash:P.stash||[]})')),s0=S(),r=J(g,"craftRun('ceinture_cuir',1)");
 check('sac plein (20 lignes) et assez de cuir : refusée « Sac plein », rien n\'est perdu',r.ok===0&&r.c==='sac'&&/Sac plein/.test(r.t),JSON.stringify(r));
 check('…sac, réserve (3 cuirs), XP et butin en attente strictement identiques',S()===s0&&have(g,'cuir')===3);
 check('…l\'objet n\'est pas mis en attente à la place (aucune création en 📦)',g.ev('stashN()')===0);
 g.ev("dropRow(0)");const r2=J(g,"craftRun('ceinture_cuir',1)");check('une ligne libérée (🗑️ Jeter) : la même fabrication réussit (1 cuir reste)',r2.ok===1&&have(g,'cuir')===1)}
{const g=hero(93);g.ev('inv.length=0');fillTo(g,20);put(g,'peau_brute',4);
 check('sac plein, 4 peaux : une transformation ne demande aucune place (le cuir va dans la réserve) : « Tout traiter » = 2',g.ev("craftMax(rcOf('tanner'))")===2);
 const r2=J(g,"craftRun('tanner',2)");check('…et le lot ×2 réussit : 0 peau, 2 cuirs, sac inchangé à 20 lignes',r2.ok===1&&have(g,'peau_brute')===0&&have(g,'cuir')===2&&g.ev('inv.length')===20)}
{const g=hero(94);put(g,'cuir',3);put(g,'peau_brute',2);g.ev("P.stash=[['Cuir','🟠',5]]");
 check('butin en attente 📦 : non utilisable avant récupération (5 cuirs en attente ne comptent pas)',have(g,'cuir')===3&&g.ev("matWait('cuir')")===5&&J(g,"craftRun('ceinture_cuir',1)").ok===1&&have(g,'cuir')===1&&g.ev("matWait('cuir')")===5)}

console.log('\n[10] Atelier : village, hors village, en marche, en combat');
{const g=hero(101);put(g,'peau_brute',6);
 check('au village : l\'Atelier du village est disponible',g.ev("(atelierIci()||{}).id")==='village'&&g.ev("atelierOk('cuir')"));
 moveTo(g,cell(g,'c'));const S=()=>JSON.stringify(J(g,'({inv,res:P.res,mt:P.mt})')),s0=S(),r=J(g,"craftRun('tanner',1)");
 check('dans les champs : atelier indisponible, fabrication refusée avec la raison et l\'adresse de l\'atelier',g.ev('atelierIci()')===null&&r.ok===0&&r.c==='at'&&/Atelier indisponible ici/.test(r.t)&&/Atelier du village/.test(r.t),r.t);
 check('…rien n\'est consommé',S()===s0);
 moveTo(g,[3,3]);check('retour au village : la fabrication fonctionne',J(g,"craftRun('tanner',1)").ok===1&&have(g,'peau_brute')===4)}
{const g=hero(102);put(g,'peau_brute',4);g.ev('instant=false;var __now=1.7e12;Date.now=()=>__now');
 const d=g.ev("(function(){for(const d of[[1,0],[0,1],[2,0],[0,2],[3,0],[0,3],[-1,0],[0,-1]]){const p=pathTo(px+d[0],py+d[1]);if(p&&p.length){go(__rv(p));return trav?1:0}}return 0})()");
 const T0=JSON.stringify(J(g,'trav')),t0=g.ev('t'),r=J(g,"craftRun('tanner',1)");
 check('en marche (voyage réel en cours) : atelier indisponible, « Arrête ta marche »',d===1&&g.ev('atelierIci()')===null&&r.ok===0&&r.c==='at'&&/Arrête ta marche/.test(r.t),r.t);
 check('…le voyage n\'est ni modifié ni interrompu, le temps de jeu ne bouge pas',JSON.stringify(J(g,'trav'))===T0&&g.ev('t')===t0&&have(g,'peau_brute')===4)}
{const g=hero(103);put(g,'peau_brute',4);g.ev("startCombat('v',{types:[1]})");
 check('en combat : aucun atelier, aucune fabrication',g.ev('atelierIci()')===null&&J(g,"craftRun('tanner',1)").ok===0&&have(g,'peau_brute')===4)}

console.log('\n[11] Sauvegarde, rechargement et anciennes sauvegardes');
{const g=hero(111);put(g,'peau_brute',9);put(g,'cuir',3);J(g,"craftRun('ceinture_cuir',1)");g.ev('CR.at=0');J(g,"craftRun('tanner',2)");g.ev("equip(inv.findIndex(r=>r[4]=='ceinture_cuir'))");g.ev('saveGame(1)');
 const raw=g.w.localStorage.getItem('morvane_save_v2'),d=JSON.parse(raw),X=xp(g),L=lvl(g),B=have(g,'cuir'),HP=g.ev('P.hpm');
 check('la sauvegarde contient P.mt = {cuir:{xp}} (XP cumulée seulement, le niveau est déduit)',d.P.mt&&d.P.mt.cuir&&d.P.mt.cuir.xp===X&&d.P.mt.cuir.lv===undefined,JSON.stringify(d.P.mt));
 const g2=G(5,raw);g2.ev('loadGame()');
 check('rechargement : niveau et XP du métier identiques',xp(g2)===X&&lvl(g2)===L&&g2.ev("metProg('cuir').into")===g.ev("metProg('cuir').into"),xp(g2)+'/'+lvl(g2));
 check('rechargement : matières (peaux, cuirs) et objet équipé restitués ; caractéristiques recalculées',have(g2,'cuir')===B&&have(g2,'peau_brute')===g.ev("matBag('peau_brute')")&&g2.ev("P.eq.belt&&P.eq.belt.id")==='ceinture_cuir'&&g2.ev('P.hpm')===HP);
 g2.ev('CR.gap=0');put(g2,'peau_brute',2);check('rechargement : on peut continuer à fabriquer, l\'XP s\'ajoute à l\'existante',J(g2,"craftRun('tanner',1)").ok===1&&xp(g2)===X+rcxp(g2),String(xp(g2)));
 check('aucune erreur JS',g.errs.length===0&&g2.errs.length===0,g2.errs[0]||g.errs[0])}
function rcxp(g){return g.ev("rcXp(rcOf('tanner'),"+lvl(g)+")")}
{const g=hero(112);g.ev("tab='cr';crOpen('cuir')");put(g,'peau_brute',4);g.ev("hud()");dom(g).querySelector('.cr[data-r=tanner]').click();dom(g).querySelector('[data-a=fabn]').click();
 const d=JSON.parse(g.w.localStorage.getItem('morvane_save_v2'));
 check('sauvegarde automatique : après une fabrication faite dans le panneau, le stockage local contient déjà le nouvel état',d.P.mt&&d.P.mt.cuir&&d.P.mt.cuir.xp===12&&d.P.res&&d.P.res.cuir===2,JSON.stringify(d.P.mt))}
{const dir=path.join(__dirname,'fixtures'),fx=fs.readdirSync(dir).filter(f=>f.endsWith('.json'));let bad=[];
 for(const f of fx){const raw=fs.readFileSync(path.join(dir,f),'utf8'),o=JSON.parse(raw),g=G(7,raw);g.ev('loadGame()');g.ev('CR.gap=0');
  const p=J(g,'({lv:P.lv,xp:P.xp,mt:P.mt,n:inv.length,stash:(P.stash||[]).length,cls:P.cls})');
  if(!(p.mt&&typeof p.mt==='object'&&Object.keys(p.mt).length===0))bad.push(f+' : mt '+JSON.stringify(p.mt));
  if(p.lv!==o.P.lv||p.xp!==o.P.xp||p.cls!==o.P.cls)bad.push(f+' : joueur modifié');
  if(lvl(g)!==1||xp(g)!==0)bad.push(f+' : métier non initialisé');
  g.ev(`px=START[0];py=START[1]`);put(g,'peau_brute',2);const r=J(g,"craftRun('tanner',1)");if(!r.ok||have(g,'cuir')!==1)bad.push(f+' : fabrication impossible après chargement ('+(r.t||'')+')');
  if(g.errs.length)bad.push(f+' : erreur JS '+g.errs[0])}
 check(`${fx.length} anciennes sauvegardes de référence (dont un très ancien format) : chargées intactes, métier au niveau 1 sans XP, fabrication possible ensuite`,bad.length===0&&fx.length>=4,bad.join(' | '))}
{const raw=fs.readFileSync(path.join(__dirname,'fixtures','guerrier-niv3-equipe.json'),'utf8'),o=JSON.parse(raw),T=(mt)=>{const x={...o,P:{...o.P,mt}},g=G(8,JSON.stringify(x));g.ev('loadGame()');return g};
 check('P.mt abîmé (texte, négatif, NaN, tableau, métier inconnu) : nettoyé, jamais appliqué à moitié',[{cuir:{xp:'abc'}},{cuir:{xp:-5}},{cuir:{xp:null}},{cuir:7},[1,2],'x',{inconnu:{xp:50}}].every(m=>{const g=T(m);return xp(g)===0&&lvl(g)===1&&g.ev('Object.keys(P.mt).length')===0}));
 const g=T({cuir:{xp:1e9}});check('XP démesurée dans la sauvegarde : plafonnée au niveau 10',xp(g)===g.ev('metCap("cuir")')&&lvl(g)===10);
 const g2=T({cuir:{xp:47.9}});check('XP décimale : arrondie à l\'entier inférieur',xp(g2)===47)}

console.log('\n[12] Règles de temps de la phase 8 (inchangées)');
{const g=hero(121);put(g,'peau_brute',4);const t0=g.ev('t'),px0=g.ev('px'),py0=g.ev('py');J(g,"craftRun('tanner',2)");
 check('fabriquer ne coûte aucun temps de jeu (t, position, voyage inchangés)',g.ev('t')===t0&&g.ev('px')===px0&&g.ev('py')===py0&&g.ev('trav')===null);
 g.ev("tab='cr';crOpen('cuir')");g.ev("dom=0");const t1=g.ev('t');g.ev("hud()");g.ev("selCr='tanner';panel()");
 check('ouvrir et consulter le panneau du métier : 0 s',g.ev('t')===t1);
 g.ev("$('se').click()");check('« 🔍 Explorer » : toujours 0 s',g.ev('t')===t1);
 g.ev("tab=null;panel();zclose&&zclose();explore(map[py][px])");check('« Fouiller » (explore) : toujours exactement 300 s',g.ev('t')-t1===300,String(g.ev('t')-t1));
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[13] Interface : accès, panneau compact, recettes, raisons d\'indisponibilité');
{const g=hero(131),d=dom(g),q=s=>d.querySelector(s),qa=s=>[...d.querySelectorAll(s)];g.ev("zone('v')");
 const btn=qa('#zno button').find(b=>/Atelier du village/.test(b.textContent));
 check('la fenêtre du village (🏠 Auberge) propose « 🔨 Atelier du village »',!!btn);
 btn.click();
 check('toucher l\'atelier ferme la fenêtre et ouvre le panneau du métier (pas de grande fenêtre)',g.ev('tab')==='cr'&&g.ev('zopen()')===false&&q('#sh').style.display==='block');
 let T=q('#sh').textContent;
 check('en-tête : nom du métier, niveau, XP actuelle et seuil du niveau suivant',/Travailleur du cuir/.test(T)&&/Niveau 1/.test(T)&&/XP 0 \/ 15/.test(T),T.slice(0,120));
 check('atelier annoncé : « Atelier du village : tu peux travailler ici »',/Atelier du village : tu peux travailler ici/.test(T));
 check('9 recettes : 3 transformations et 6 fabrications, avec leurs besoins (possédé / requis)',qa('.cr').length===9&&/Peau brute 0\/2/.test(T)&&/Cuir 0\/2/.test(T),String(qa('.cr').length));
 check('7 recettes verrouillées, chacune avec son niveau (🔒 Niv. N) ; 2 débloquées',qa('.cr.lk').length===7&&qa('.cr.lk em').every(e=>/🔒 Niv\. \d/.test(e.textContent))&&qa('.cr:not(.lk)').length===2);
 check('une recette verrouillée dit sa condition : « Niveau 5 du métier requis »',/Niveau 5 du métier requis/.test(q('.cr[data-r=tanner_epais]').textContent));
 check('l\'en-tête reste collant (.ph) avec ✕ ; la fiche de héros et le panneau partagent #sh',!!q('#sh .ph .x')&&q('#sh .ph h2').textContent.includes('Travailleur du cuir'));
 q('.cr[data-r=tanner]').click();
 let c=q('#sh .det.pin');T=c?c.textContent:'';
 check('toucher une recette ouvre une fiche collante : matériaux (0/2 en rouge), résultat, XP, bouton désactivé',!!c&&/Tanner les peaux/.test(T)&&/Peau brute 0\/2/.test(T)&&!!c.querySelector('.cm .dn')&&/\+6 XP/.test(T)&&c.querySelector('[data-a=fab]').disabled,T);
 check('raison lisible : « Matériaux manquants »',/Matériaux manquants/.test(T));
 put(g,'peau_brute',4);g.ev('hud()');c=q('#sh .det.pin');
 check('avec 4 peaux : bouton actif + « Tout traiter ×2 »',!c.querySelector('[data-a=fab]').disabled&&/Tout traiter ×2/.test(c.textContent)&&q('.cr[data-r=tanner] em').textContent==='✔ Prêt');
 q('[data-a=fabn]').click();T=q('#sh').textContent;
 check('« Tout traiter » : 4 peaux → 2 cuirs ; message de résultat, XP et niveau mis à jour (XP 12 / 15)',have(g,'cuir')===2&&have(g,'peau_brute')===0&&/Transformé : 🟠 Cuir ×2/.test(T)&&/XP 12 \/ 15/.test(T),T.slice(0,200));
 g.ev('hud()');check('le message de résultat ne s\'affiche qu\'une fois',!/Transformé : 🟠 Cuir/.test(q('#sh').textContent));
 q('.cr[data-r=ceinture_cuir]').click();q('[data-a=fab]').click();T=q('#sh').textContent;
 check('fabrication depuis le panneau : objet obtenu, montée de niveau annoncée avec les nouvelles recettes',g.ev("inv.some(r=>r[4]=='ceinture_cuir')")&&/Fabriqué : 🥋 Ceinture de cuir/.test(T)&&/niveau 2/.test(T)&&/Gants de cuir souple/.test(T),T.slice(0,260));
 const card=q('#sh .det.pin').textContent;
 check('la fiche d\'un objet compare à la pièce portée (réutilise itCmp) : « Emplacement libre » puis stats',/Emplacement libre|Amélioration|Moins bien|Compromis|Équivalent/.test(card)&&/Ceinture de cuir/.test(card));
 put(g,'peau_brute',4);moveTo(g,cell(g,'c'));q('.cr[data-r=tanner]').click();c=q('#sh .det.pin');T=q('#sh').textContent;
 check('hors du village : le bandeau dit où aller (« rends-toi à 🔨 Atelier du village ») et le bouton désactivé dit « Atelier indisponible ici »',/Atelier indisponible ici : rends-toi à 🔨 Atelier du village/.test(q('.crt').textContent)&&c.querySelector('[data-a=fab]').disabled&&c.querySelector('[data-a=fab]').textContent.trim()==='Atelier indisponible ici',q('.crt').textContent+' | '+c.textContent);
 check('…la ligne de la recette dit « À l\'atelier » (les matières sont réunies) : la consultation reste possible',q('.cr[data-r=tanner] em').textContent==='À l\'atelier');
 moveTo(g,[3,3]);g.ev("tab='st';selIt=null;panel()");const rows=qa('#sh .mrow');
 check('fiche du héros : section « Métiers » avec le niveau et l\'XP du métier (une ligne tactile)',rows.length===1&&/Travailleur du cuir/.test(rows[0].textContent)&&/Niv\. 2/.test(rows[0].textContent),rows.map(r=>r.textContent).join('|'));
 rows[0].click();check('toucher cette ligne ouvre la fiche informative du métier, sans recettes interactives',g.ev("tab==='cr'&&crMode==='info'")&&/Travailleur du cuir/.test(q('#sh .met-info').textContent)&&!q('#sh .cr[data-r]')&&!q('#sh [data-a=fab]'));
 q('#sh [data-a=cl]').click();check('✕ ferme le panneau : retour au chapitre Atlas, le livre reste ouvert sur la carte (rendu par défaut)',g.ev("(tab===null&&(RENDU.on('ui')?document.getElementById('sh').style.display==='block'&&document.getElementById('sh').dataset.t==='atl':document.getElementById('sh').style.display==='none'))"));
 g.ev("tab='inv';selIt={k:'r',v:'peau_brute'};panel()");T=q('#sh .det.pin').textContent;
 check('fiche d\'une peau dans la réserve (étape I1) : « Matière première » et les recettes qui l\'utilisent (plus de « Objet sans effet »)',/Matière première/.test(T)&&/Tanner les peaux/.test(T)&&/Tannage soigné/.test(T)&&!/Objet sans effet/.test(T),T);
 g.ev("add('Herbe sombre','🌿',1)");g.ev("selIt={k:'r',v:'herbe_sombre'};panel()");T=q('#sh .det.pin').textContent;
 check('herbe sombre : garde son texte d\'origine (quêtes, cuisine) et mentionne l\'artisanat',/quêtes et à la cuisine/.test(T)&&/Sert à l'artisanat/.test(T),T);
 check('aucune erreur JS dans l\'interface',g.errs.length===0,g.errs[0])}
{const g=hero(1312),d=dom(g),q=s=>d.querySelector(s);put(g,'peau_brute',2);put(g,'cuir',2);g.ev("crWorkOpen('cuir')");
 const rows=[...d.querySelectorAll('#sh .cr[data-r]')],ready=rows.filter(e=>!e.closest('details')),locked=[...d.querySelectorAll('#sh details.cr-locked .cr')];
 check('atelier du village : page dédiée, dialogue du forgeron, retour au plan et aucun marque-page Journal',g.ev("tab==='cr'&&crMode==='village'")&&!q('#sh .gm')&&/forgeron/i.test(q('#sh .cr-talk').textContent)&&!!q('#sh [data-a=crBack]'));
 check('atelier : seules les deux recettes réalisables apparaissent hors du menu verrouillé',ready.map(e=>e.dataset.r).join()==='tanner,ceinture_cuir'&&locked.length===7&&q('#sh details.cr-locked summary').textContent.includes('Verrouillées (7)')&&!q('#sh details.cr-locked').open);
 q('.cr[data-r=tanner]').click();q('#sh .det.pin [data-a=fab]').click();
 check('la recette réalisable reste fabriquable depuis la page dédiée',have(g,'peau_brute')===0&&have(g,'cuir')===3&&xp(g)===6&&g.errs.length===0);
 q('#sh [data-a=crBack]').click();
 check('retour à Cendrebourg : plan visible, bouton croix absent',g.ev("tab==='vil'")&&!!q('#shp .vil-wrap')&&!q('#sh .ph .x'));
 g.ev("grGo('cr')");
 check('Journal → Métiers : fiche informative seulement, aucune recette ni fabrication interactive',g.ev("tab==='cr'&&crMode==='info'")&&!!q('#sh .met-info')&&!q('#sh .cr[data-r]')&&!q('#sh [data-a=fab]'))}
{const g=hero(132);g.ev('CR.gap=600');put(g,'peau_brute',8);g.ev("crOpen('cuir')");const d=dom(g);d.querySelector('.cr[data-r=tanner]').click();
 d.querySelector('[data-a=fab]').click();d.querySelector('[data-a=fab]').click();d.querySelector('[data-a=fab]').click();
 check('3 touchers rapides sur « Traiter » (boutons redessinés entre-temps) : UNE seule opération (8 → 6 peaux, 1 cuir, 6 XP)',have(g,'peau_brute')===6&&have(g,'cuir')===1&&xp(g)===6,JSON.stringify([have(g,'peau_brute'),have(g,'cuir'),xp(g)]))}

{const g=hero(133),d=dom(g),q=s=>d.querySelector(s),lab=()=>q('#sh .det.pin [data-a=fab]');g.ev("crOpen('cuir')");
 q('.cr[data-r=cape_pisteur]').click();
 check('recette verrouillée : le bouton désactivé dit « 🔒 Niveau 9 requis » (raison collée à l\'action, une seule ligne)',lab().disabled&&lab().textContent.trim()==='🔒 Niveau 9 requis'&&!q('#sh .det.pin .bad'),lab().textContent);
 q('.cr[data-r=ceinture_cuir]').click();
 check('niveau suffisant mais pas de cuir : « Matériaux manquants » et pastille rouge « Cuir 0/2 »',lab().disabled&&lab().textContent.trim()==='Matériaux manquants'&&/Cuir 0\/2/.test(q('#sh .det.pin .dn').textContent));
 put(g,'cuir',2);g.ev('hud()');check('2 cuirs : « 🔨 Fabriquer » actif, pastille verte « Cuir 2/2 »',!lab().disabled&&lab().textContent.trim()==='🔨 Fabriquer'&&/Cuir 2\/2/.test(q('#sh .det.pin .up').textContent)&&!q('#sh .det.pin .dn'));
 g.ev('inv.length=0');fillTo(g,20);put(g,'cuir',3);g.ev('hud()');
 check('sac plein : le bouton dit « Sac plein » et une phrase explique comment s\'en sortir',lab().disabled&&lab().textContent.trim()==='Sac plein'&&/fais de la place/.test(q('#sh .det.pin .bad').textContent));
 g.ev("crOpen('cuir');selCr='tanner';panel()");put(g,'peau_brute',1);g.ev('hud()');
 check('matière en attente 📦 signalée sur la pastille (« +N 📦 ») sans être comptée',(g.ev("P.stash=[['Peau brute','🟤',4]];hud();1"),/\(\+4 📦\)/.test(q('#sh .det.pin .dn').textContent)))}

console.log('\n[14] Extensibilité : un 2e métier ajouté par les seules données');
{const g=hero(141);
 g.ev(`(function(){
  MET.herbo={n:'Herboriste',e:'🌱',max:3,xp:[10,20],t:'essai'};
  MAT.potion={n:'Potion verte',e:'🧪',c:'transformee',t:'essai'};
  ATYPE.labo='laboratoire';
  ATELIERS.push({id:'labo',n:'Laboratoire des champs',e:'⚗️',b:'c',types:['labo'],t:'essai'});
  RECETTES.push({id:'potion',mt:'herbo',k:'tr',n:'Brasser une potion',lv:1,at:'labo',in:[['herbe_sombre',2],['peau_brute',1]],r:['potion',1],xp:5},
   {id:'potion_q',mt:'herbo',k:'tr',n:'Potion du maire',lv:1,at:'labo',in:[['herbe_sombre',1]],r:['potion',1],xp:5,q:'a1'});
 })()`);
 const errs=J(g,'metCheck()');check('metCheck() valide aussi les données ajoutées (métier, matière, type d\'atelier, atelier, 2 recettes)',errs.length===0,errs.join(' ; '));
 put(g,'herbe_sombre',6);put(g,'peau_brute',4);
 check('au village, la potion est refusée (son atelier est ailleurs) ; ailleurs, « Tanner » l\'est (atelier du village)',J(g,"craftRun('potion',1)").c==='at'&&/laboratoire/.test(J(g,"craftRun('potion',1)").t));
 moveTo(g,cell(g,'c'));check('dans les champs : « Tanner » refusé (atelier du village), la potion est possible',J(g,"craftRun('tanner',1)").c==='at'&&J(g,"craftCheck(rcOf('potion'),1)").length===0);
 const r=J(g,"craftRun('potion',1)");
 check('recette multi-matières : 2 herbes sombres ET 1 peau brute consommées exactement (6 → 4, 4 → 3), 1 potion',r.ok===1&&have(g,'herbe_sombre')===4&&have(g,'peau_brute')===3&&have(g,'potion')===1,JSON.stringify([have(g,'herbe_sombre'),have(g,'peau_brute'),have(g,'potion')]));
 check('progression indépendante : Herboriste +5 XP, Travailleur du cuir inchangé (0)',g.ev("metXp('herbo')")===5&&xp(g)===0&&g.ev("metLv('herbo')")===1);
 g.ev('CR.at=0');J(g,"craftRun('potion',1)");check('l\'Herboriste monte à son rythme (niveau 2 à 10 XP) sans toucher au cuir',g.ev("metLv('herbo')")===2&&lvl(g)===1);
 check('la même peau brute sert à plusieurs recettes (Tanner, Tannage soigné, Brasser une potion)',g.ev("RECETTES.filter(r=>r.in.some(([m])=>m=='peau_brute')).length")===3);
 const qa=J(g,"craftCheck(rcOf('potion_q'),1)");g.ev("QS.a1={s:2,p:0}");
 check('condition de quête : refusée tant que « a1 » n\'est pas accomplie (raison donnée), possible ensuite',qa.some(c=>c.c==='qt')&&J(g,"craftCheck(rcOf('potion_q'),1)").length===0,JSON.stringify(qa));
 moveTo(g,[3,3]);g.ev("tab='st';selIt=null;panel()");const rows=[...dom(g).querySelectorAll('#sh .mrow')];
 check('fiche du héros : une ligne par métier (2), sans code d\'interface en plus',rows.length===2&&/Herboriste/.test(rows[1].textContent),rows.map(x=>x.textContent).join('|'));
 rows[1].click();check('le 2e métier ouvre la fiche informative, sans recette ni action de fabrication',g.ev("crMode==='info'")&&[...dom(g).querySelectorAll('#sh .met-info h3')].some(e=>/Herboriste/.test(e.textContent))&&!dom(g).querySelector('#sh .cr[data-r]')&&!dom(g).querySelector('#sh [data-a=fab]'));
 g.ev('saveGame(1)');const raw=g.w.localStorage.getItem('morvane_save_v2'),g2=G(9,raw);g2.ev(`(function(){MET.herbo={n:'Herboriste',e:'🌱',max:3,xp:[10,20],t:'essai'}})()`);g2.ev('loadGame()');
 check('sauvegarde : les deux métiers sont conservés (XP de l\'Herboriste restituée si le métier existe)',g2.ev("metXp('herbo')")===10&&g2.ev("metLv('herbo')")===2);
 const g3=G(9,raw);g3.ev('loadGame()');check('…et un métier qui n\'existe pas (ou plus) dans les données est écarté sans erreur',g3.ev("metXp('herbo')")===0&&g3.errs.length===0&&g3.ev('Object.keys(P.mt).every(k=>k in MET)'));
 const g4=hero(142),f=cell(g4,'f'),f2=J(g4,`(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='f'&&pass(x,y)&&(x!=${f[0]}||y!=${f[1]}))return[x,y]})()`);
 g4.ev(`ATELIERS.push({id:'cabane',n:'Cabane du tanneur',e:'🛖',b:'f',k:'${f[0]},${f[1]}',types:['cuir'],t:'essai'})`);
 moveTo(g4,f);const a1=g4.ev("(atelierIci()||{}).id");moveTo(g4,f2);const a2=g4.ev("atelierIci()");
 check('un atelier peut être posé sur une case précise : disponible sur cette case, pas ailleurs dans le même biome',a1==='cabane'&&a2===null,a1+' / '+a2)}

console.log('\n[15] Réserve des quêtes');
{const g=hero(151);g.ev("QU.push({id:'tq',np:'aldric',n:'Quête d\\'essai',lv:1,o:{k:'bring',l:[['Cuir','🟠',2]]},a:'',c:'',d:'',w:{x:1}});QS.tq={s:1,p:0}");put(g,'cuir',3);
 check('une quête active qui demande 2 cuirs en réserve 2 : seul 1 cuir est libre',g.ev("matFree('cuir')")===1&&g.ev("matBag('cuir')")===3);
 const r=J(g,"craftRun('ceinture_cuir',1)");check('fabriquer la ceinture (2 cuirs) est refusé : les cuirs réservés ne sont pas consommés',r.ok===0&&r.c==='mat'&&have(g,'cuir')===3,JSON.stringify(r));
 put(g,'cuir',1);const r2=J(g,"craftRun('ceinture_cuir',1)");check('avec 4 cuirs : la ceinture se fabrique et les 2 cuirs de la quête restent',r2.ok===1&&have(g,'cuir')===2)}

console.log('\n[16] Progression simulée (garde-fou d\'équilibrage : matières illimitées, joueur optimiste)');
{const g=hero(161),raw={},recipes=J(g,"RECETTES.filter(r=>r.mt=='cuir').map(r=>({id:r.id,k:r.k,lv:r.lv,in:r.in,r:r.r||null}))"),cat=J(g,"Object.fromEntries(Object.entries(MAT).map(([k,m])=>[k,m.c]))");
 let ops=0,first=null;const doneI=new Set(),L=()=>lvl(g),sum=r=>r.in.reduce((s,[,q])=>s+q,0);
 const run=(id,n=1)=>{const r=J(g,`craftRun('${id}',${n})`);if(!r.ok)throw new Error(id+' : '+r.c+' '+r.t);ops++;return r};
 const ensure=(m,q)=>{if(cat[m]==='brute'){const h=have(g,m);if(h<q){raw[m]=(raw[m]||0)+q-h;put(g,m,q-h)}return}
  while(have(g,m)<q){const c=recipes.filter(r=>r.k==='tr'&&r.r[0]===m&&r.lv<=L()).sort((a,b)=>sum(a)/a.r[1]-sum(b)/b.r[1]);if(!c.length)throw new Error('aucune transformation disponible pour '+m);for(const[mm,qq]of c[0].in)ensure(mm,qq);run(c[0].id)}};
 try{for(let step=0;step<300&&L()<10;step++){const todo=recipes.filter(r=>r.k==='fab'&&r.lv<=L()&&!doneI.has(r.id));
   if(todo.length){const r=todo[0];for(const[m,q]of r.in)ensure(m,q);g.ev('CR.at=0');run(r.id);doneI.add(r.id);if(!first)first={id:r.id,ops,raw:{...raw}};continue}
   const best=recipes.filter(r=>r.k==='tr'&&r.lv<=L()).sort((a,b)=>g.ev(`rcXp(rcOf('${b.id}'))`)/sum(b)-g.ev(`rcXp(rcOf('${a.id}'))`)/sum(a))[0];for(const[m,q]of best.in)ensure(m,q);run(best.id)}}catch(e){check('simulation sans blocage',false,e.message)}
 console.log('    ↳ niveau '+L()+' en '+ops+' opérations ; matières brutes consommées : '+JSON.stringify(raw)+' ; première fabrication : '+JSON.stringify(first));
 check('le métier atteint le niveau 10 en suivant les recettes, sans bloquer',L()===10,'niveau '+L());
 check('…en un nombre raisonnable d\'opérations (≤ 40 : aucune corvée de centaines de répétitions)',ops<=40,String(ops));
 check('…avec des quantités de matières brutes bornées (peaux brutes ≤ 34, peaux épaisses ≤ 24, herbes ≤ 16, minerai ≤ 4)',(raw.peau_brute||0)<=34&&(raw.peau_epaisse||0)<=24&&(raw.herbe_sombre||0)<=16&&(raw.minerai_fer||0)<=4,JSON.stringify(raw));
 check('première pièce rapidement accessible : la ceinture de cuir demande 4 peaux brutes seulement',first&&first.id==='ceinture_cuir'&&first.raw.peau_brute===4,JSON.stringify(first));
 check('les 6 pièces sont fabriquées au cours du parcours',doneI.size===6&&g.ev("['ceinture_cuir','gants_cuir','bottes_cuir','capuchon_cuir','cuirasse_cuir','cape_pisteur'].every(i=>inv.some(r=>r[4]==i))"));
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[17] Boucle complète par l\'interface : combattre → peaux → village → cuir → ceinture → équipement');
{const g=hero(171),d=dom(g),q=s=>d.querySelector(s),hp0=g.ev('P.hpm');
 for(let i=0;i<3;i++){win(g,'v',[1,1]);done(g)}
 check('3 combats contre 2 rats chacun (hasard fixé) : 6 peaux brutes dans le sac',have(g,'peau_brute')===6,String(have(g,'peau_brute')));
 g.ev("zone('v')");[...d.querySelectorAll('#zno button')].find(b=>/Atelier du village/.test(b.textContent)).click();
 q('.cr[data-r=tanner]').click();
 check('au village, l\'atelier propose « Tout traiter ×3 » pour 6 peaux',/Tout traiter ×3/.test(q('#sh .det.pin').textContent));
 q('[data-a=fabn]').click();
 check('6 peaux → 3 cuirs d\'un seul toucher, +18 XP de métier, niveau 2',have(g,'cuir')===3&&have(g,'peau_brute')===0&&xp(g)===18&&lvl(g)===2,JSON.stringify([have(g,'cuir'),xp(g),lvl(g)]));
 g.ev('CR.at=0');q('.cr[data-r=ceinture_cuir]').click();q('[data-a=fab]').click();
 check('la ceinture est fabriquée (2 cuirs consommés, 1 reste), XP 38 (23 / 25 vers le niveau 3)',g.ev("inv.some(r=>r[4]=='ceinture_cuir')")&&have(g,'cuir')===1&&xp(g)===38&&lvl(g)===2&&g.ev("metProg('cuir').into")===23,JSON.stringify([have(g,'cuir'),xp(g),lvl(g)]));
 const hpB=g.ev('P.hpm');g.ev(`tab='inv';selIt={k:'i',v:inv.findIndex(r=>r[4]=='ceinture_cuir')};panel()`);q('#sh [data-a=eq]').click();
 check('équipée depuis le Sac : +6 PV max (le héros avait gagné des niveaux en chemin), objet porté dans l\'emplacement ceinture',g.ev('P.hpm')-hpB===6&&g.ev('P.eq.belt.id')==='ceinture_cuir'&&hpB>hp0,hp0+' → '+hpB+' → '+g.ev('P.hpm'));
 const raw=JSON.parse(g.w.localStorage.getItem('morvane_save_v2'));
 check('et tout est déjà sauvegardé : XP du métier 38, ceinture équipée, 1 cuir restant',raw.P.mt.cuir.xp===38&&raw.eq.belt==='ceinture_cuir'&&raw.P.res&&raw.P.res.cuir===1,JSON.stringify([raw.P.mt,raw.eq]));
 check('aucune erreur JS sur toute la boucle',g.errs.length===0,g.errs[0])}

console.log(`\n${ko?'✘':'✔'} ${ok} réussi(s), ${ko} échec(s)`);if(ko){console.log('Échecs :\n - '+fails.join('\n - '));process.exit(1)}
