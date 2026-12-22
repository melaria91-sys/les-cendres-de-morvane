'use strict';
/* Étape I1 — fondations du système de métiers (jsdom, sans rendu graphique réel).
   Vérifie : la RÉSERVE (ressources cumulées par quantité, hors des 20 lignes du sac) et ses interactions (butin, quêtes, troc / cuisine, fabrication) ; la migration des anciennes sauvegardes (aucune perte) ;
   le métier du cuir et toutes les recettes existantes (inchangés) ; un 2e métier ajouté par les seules données (déblocage, astuce, atelier, spécialisations, état) ; le moteur de récolte (avec et sans outil,
   niveau refusé, outil jamais consommé) ; la sauvegarde / restauration des nouvelles données et leur validation stricte ; l'interface (réserve du sac, menu d'atelier piloté par les données).
   Usage : node tests/foundations.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const G=(seed=1,save)=>loadGame(root,{seed,save});
const J=(g,code)=>JSON.parse(g.ev('JSON.stringify('+code+')'));
const dom=g=>g.w.document;
function hero(seed=1,cls='g'){const g=G(seed);g.ev(`csStart('${cls}')`);g.ev('zclose()');g.ev('CR.gap=0');return g}
const put=(g,id,q)=>g.ev(`add(rsGet('${id}').n,rsGet('${id}').e,${q})`),res=(g,id)=>g.ev(`resQty('${id}')`);
const fillTo=(g,n)=>g.ev(`(function(){let i=0;while(inv.length<${n})inv.push(['Caillou '+(i++),'▫️',1])})()`);
const cell=(g,b)=>J(g,`(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='${b}'&&pass(x,y))return[x,y];return null})()`);
const moveTo=(g,[x,y])=>g.ev(`px=${x};py=${y};vx=px;vy=py;lastB=map[py][px];hud()`);
/* Combat réel gagné avec un hasard contrôlé : ressources de test assurées, butins d'équipement et quêtes aléatoires évités. */
function win(g,b,types){g.ev(`startCombat('${b}',{types:${JSON.stringify(types)}})`);g.ev("(function(){const r={loot:{...LOOT_CHANCE},mat:{}};for(const id in MAT)if(MAT[id].src){r.mat[id]={};for(const n in MAT[id].src){r.mat[id][n]=MAT[id].src[n][0];MAT[id].src[n][0]=1}}globalThis.__foundationDropRates=r;Object.keys(LOOT_CHANCE).forEach(k=>LOOT_CHANCE[k]=1)})()");g.ev('Math.random=()=>.5');g.ev('win()');g.ev("(function(){Object.assign(LOOT_CHANCE,__foundationDropRates.loot);for(const id in __foundationDropRates.mat)for(const n in __foundationDropRates.mat[id])MAT[id].src[n][0]=__foundationDropRates.mat[id][n];delete globalThis.__foundationDropRates})()");g.advance(2000);return dom(g).getElementById('crc').textContent}
const done=g=>{g.ev("$('cont').click()");g.reseed(77)};
const up=(g,n)=>{g.ev(`(function(){while(P.lv<${n})gain(xpNeed(P.lv)-P.xp)})()`);g.ev('hud()')};
const KEY='morvane_save_v2';
const reopen=(g,seed=9,pre)=>{g.ev('saveGame(1)');const raw=g.w.localStorage.getItem(KEY),g2=G(seed,raw);if(pre)pre(g2);g2.ev('loadGame()');return g2};
/* instantané complet de l'état (mêmes règles que tests/save.test.js : les champs absents d'une partie neuve valent leur défaut au chargement) */
const SNAP="JSON.stringify({P:Object.assign({},P,{pity:P.pity||0,tips:P.tips||{},stash:P.stash||[],res:P.res||{},eq:Object.fromEntries(Object.entries(P.eq).map(([k,v])=>[k,v.id]))}),inv,px,py,t,seen:[...seen].sort(),vis,gath,done,stk,QS,QM:[...QM].sort(),DS})";
const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v=='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(x=>[x,v[x]])):v);
const snap=g=>canon(JSON.parse(g.ev(SNAP)));
/* quantité totale par NOM (sac + butin en attente + réserve) : sert à prouver qu'une migration ne perd rien */
const TOT="(function(){const o={};const a=(n,q)=>{o[n]=(o[n]||0)+q};inv.forEach(r=>a(r[0],r[2]));(P.stash||[]).forEach(r=>a(r[0],r[2]));Object.keys(P.res||{}).forEach(id=>a(rsGet(id).n,P.res[id]));return o})()";
/* 2e métier, ajouté par les seules données (aucune ligne de moteur) : déblocage au niveau 3 du héros, astuce, phrase d'aide, 2 spécialisations, une matière lâchée par le Rat, un atelier au village */
const addHerbo=g=>g.ev(`(function(){
MET.herbo={n:'Herboriste',e:'🌱',max:3,xp:[10,20],t:'essai',ul:{lv:3},tp:'💡 Astuce de l\\'herboriste.',h:'Aide de l\\'herboriste.',sp:[{id:'soin',n:'Soigneur',e:'💚',lv:2,t:'essai'},{id:'poison',n:'Empoisonneur',e:'☠️',lv:2,t:'essai'}]};
MAT.fleur={n:'Fleur cendrée',e:'🌸',c:'brute',t:'essai',src:{'Rat':[1,1,1]}};
MAT.onguent={n:'Onguent',e:'🧴',c:'transformee',t:'essai'};
ATYPE.herbo='table d\\'herboriste';
ATELIERS.push({id:'serre',n:'Serre de Cendrebourg',e:'🏡',b:'v',types:['herbo'],t:'essai'});
RECETTES.push({id:'faire_onguent',n:'Faire un onguent',mt:'herbo',k:'tr',lv:1,at:'herbo',in:[['fleur',2]],r:['onguent',1],xp:5});
RECETTES.push({id:'onguent_soin',n:'Onguent de soin',mt:'herbo',k:'tr',lv:2,at:'herbo',sp:'soin',in:[['onguent',1]],r:['fleur',1],xp:5});
})()`);
/* outil et lieux de récolte d'essai (aucun n'existe dans le jeu ; déclarés sur tout leur biome : all:1 de RCASES) */
const addRecolte=g=>g.ev(`(function(){
OUTILS.faucille={n:'Faucille rouillée',e:'🌾',k:'faucille',t:'Une faucille ébréchée mais utilisable.'};
RECOLTES.push({id:'champ_ble',n:'Champ de blé',e:'🌾',b:'c',mt:'herbo',lv:1,o:'faucille',d:600,r:[['ble',2,2],['fleur',1,1]],xp:6,t:'essai'});
RECOLTES.push({id:'bosquet',n:'Bosquet',e:'🌳',b:'f',mt:'herbo',lv:2,d:300,r:[['herbe_sombre',1,3]],xp:4,t:'essai'});
RCASES.champ_ble={w:'Champs',all:1};RCASES.bosquet={w:'Forêt',all:1};   /* étape I3.2 : un lieu sans case n'existe nulle part ; ces lieux d'essai sont déclarés présents sur tout leur biome (all:1) */
})()`);
console.log('Racine testée :',root);

console.log('\n[1] Réserve : ressources cumulées par quantité, hors des lignes du sac');
{const g=hero(1),n0=g.ev('inv.length');
 check('la limite du sac n\'a pas changé : 20 lignes',g.ev('BAG')===20);
 check('add() range une ressource de métier dans la réserve et renvoie 1 (jamais « en attente »)',g.ev("add('Peau brute','🟤',3)")===1&&res(g,'peau_brute')===3);
 check('…une ressource de biome (blé, pomme) aussi : elle a son identifiant dans RSX',g.ev("add('Épi de blé','🌾',2)")===1&&res(g,'ble')===2&&g.ev("rsId('Pomme ridée')")==='pomme');
 check('…aucune ligne du sac n\'est utilisée',g.ev('inv.length')===n0&&g.ev("inv.every(r=>!rsId(r[0]))"));
 g.ev("add('Peau brute','🟤',2)");check('les quantités s\'ajoutent (3 + 2 = 5) ; invQty (quêtes) lit la réserve',res(g,'peau_brute')===5&&g.ev("invQty('Peau brute')")===5);
 fillTo(g,20);check('sac plein (20 lignes) : une ressource s\'ajoute quand même ; un objet, lui, attend en 📦',g.ev("add('Cuir','🟠',4)")===1&&res(g,'cuir')===4&&g.ev("add('Objet de trop','▫️',1)")===2&&g.ev('stashN()')===1&&g.ev('inv.length')===20);
 check('canAdd : toujours vrai pour une ressource (même sac plein), faux pour un nouvel objet',g.ev("canAdd('Peau brute')&&!canAdd('Autre objet')"));
 check('resTake ne descend jamais sous zéro et renvoie ce qui a vraiment été pris',g.ev("resTake('cuir',10)")===4&&res(g,'cuir')===0&&g.ev("!('cuir' in P.res)")&&g.ev("resTake('cuir',1)")===0);
 check('refus : quantité négative, NaN, décimale < 1, ressource inconnue, noms piégés (constructor, __proto__)',g.ev("[resAdd('cuir',-3),resAdd('cuir',NaN),resAdd('cuir',0.5),resAdd('inconnue',2),resAdd('constructor',1),resAdd('__proto__',1)].every(v=>v===0)")&&res(g,'cuir')===0&&g.ev("Object.keys(P.res).every(k=>rsGet(k))"));
 check('plafond RES_CAP : jamais de quantité absurde',g.ev("resAdd('cuir',1e9)")===g.ev('RES_CAP')&&g.ev("resAdd('cuir',5)")===g.ev('RES_CAP'));
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[2] Migration : ressources d\'une ancienne sauvegarde, aucune perte');
{const fx=path.join(__dirname,'fixtures','guerrier-niv3-equipe.json'),o=JSON.parse(fs.readFileSync(fx,'utf8'));
 const old=JSON.parse(JSON.stringify(o));
 old.inv.push(['Peau brute','🟤',3],['Herbe sombre','🌿',2],['Cuir','🟠',1],['Épi de blé','🌾',4],['Minerai de fer','🪨',1],['Peau brute','🟤',2],['Ceinture de cuir','🥋',1,'#9aa','ceinture_cuir'],['Plume sans reflet','🪶',2]);
 old.P.stash=[...(old.P.stash||[]),['Cuir','🟠',5],['Pomme ridée','🍎',2]];
 const nonRes=old.inv.filter(r=>!['Peau brute','Herbe sombre','Cuir','Épi de blé','Minerai de fer'].includes(r[0])).map(r=>r[0]),
  stashKeep=old.P.stash.filter(r=>!['Cuir','Pomme ridée'].includes(r[0])).map(r=>r[0]);
 const before={};[...old.inv,...old.P.stash].forEach(r=>{before[r[0]]=(before[r[0]]||0)+r[2]});
 const g=G(3,JSON.stringify(old));g.ev('loadGame()');
 const R=J(g,'P.res'),names=J(g,'inv.map(r=>r[0])'),st=J(g,'(P.stash||[]).map(r=>r[0])');
 check('ressources du sac et du butin en attente → réserve (lignes en double fusionnées : 3 + 2 peaux = 5 ; 1 + 5 cuirs = 6)',R.peau_brute===5&&R.herbe_sombre===2&&R.cuir===6&&R.ble===4&&R.minerai_fer===1&&R.pomme===2,JSON.stringify(R));
 check('aucune ligne de ressource ne reste dans le sac ni dans le butin en attente',J(g,"inv.concat(P.stash||[]).every(r=>!rsId(r[0]))"));
 check('les autres lignes restent dans le même ordre (objets, consommables, objet de quête, équipement de départ)',names.join('|')===nonRes.join('|')&&st.join('|')===stashKeep.join('|'),names.join('|'));
 check('l\'objet fabriqué garde son identifiant, sa couleur de rareté mise à jour et sa quantité',g.ev("inv.some(r=>r[4]=='ceinture_cuir'&&r[2]===1&&r[3]==RAR[IT('ceinture_cuir').r][1])"));
 const after=J(g,TOT);check('aucune perte : la quantité de chaque nom (sac + attente + réserve) est identique avant / après',JSON.stringify(Object.keys(before).sort().map(k=>[k,before[k]]))===JSON.stringify(Object.keys(after).sort().map(k=>[k,after[k]])),JSON.stringify(after));
 check('équipement porté, niveau, XP et position identiques',g.ev("P.lv")===o.P.lv&&g.ev("Object.keys(P.eq).sort().join()")===Object.keys(o.eq||{}).sort().join()&&g.ev('px')===o.px&&g.ev('py')===o.py);
 const g2=reopen(g);check('la partie réécrite est au nouveau format (ver 3, P.res, plus de ressource en ligne) et se recharge à l\'identique',snap(g2)===snap(g)&&JSON.parse(g.w.localStorage.getItem(KEY)).ver===3&&g.ev('SAVE_VER')===3&&!JSON.parse(g.w.localStorage.getItem(KEY)).inv.some(r=>r[0]==='Peau brute'));
 const dir=path.join(__dirname,'fixtures'),all=[];(function w(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f);if(fs.statSync(p).isDirectory())w(p);else if(/\.json$/.test(f))all.push(p)}})(dir);
 const bad=[];for(const f of all){const raw=fs.readFileSync(f,'utf8');let d;try{d=JSON.parse(raw)}catch(e){continue}if(!d||!d.P)continue;const h=G(4,raw);h.ev('loadGame()');
  const keep=(d.inv||[]).filter(r=>Array.isArray(r)&&!['Peau brute','Peau épaisse','Cuir','Cuir épais','Herbe sombre','Minerai de fer','Épi de blé','Pomme ridée'].includes(r[0])).map(r=>r[0]).join('|');
  if(h.errs.length||h.ev('inv.map(r=>r[0]).join("|")')!==keep||h.ev('P.res&&typeof P.res=="object"')!==true)bad.push(path.relative(dir,f))}
 check(all.length+' sauvegardes de référence (tous formats) : chargées sans erreur, aucun objet perdu, réserve présente',all.length>=8&&bad.length===0,bad.join(', '))}

console.log('\n[3] Interactions : butin, quêtes, troc / cuisine, fabrication');
{const g=hero(31);fillTo(g,20);win(g,'v',[1,1]);
 check('butin de combat avec un sac plein : peaux et pomme dans la réserve, rien en attente, sac inchangé',res(g,'peau_brute')===2&&res(g,'pomme')===2&&g.ev('stashN()')===0&&g.ev('inv.length')===20);
 done(g);
 g.ev("QU.push({id:'tq1',np:'aldric',n:'Essai',lv:1,o:{k:'bring',l:[['Herbe sombre','🌿',2]]},a:'',c:'',d:'',w:{x:1,r:[['Épi de blé','🌾',3]]}});QS.tq1={s:1,p:0}");
 put(g,'herbe_sombre',5);const n0=g.ev('inv.length');
 check('quête « apporter » : les ressources de la réserve comptent (qReady) et 2 sur 5 sont réservées',g.ev("qReady(QU.find(q=>q.id=='tq1'))")&&g.ev("qRsv('Herbe sombre')")===2);
 g.ev("qDone(QU.find(q=>q.id=='tq1'))");
 check('rendre la quête : 2 herbes prélevées dans la réserve (5 → 3), 3 épis reçus dans la réserve (sac plein : aucune attente)',res(g,'herbe_sombre')===3&&res(g,'ble')===3&&g.ev('inv.length')===n0&&g.ev('stashN()')===0&&g.ev("QS.tq1.s")===2);
 g.ev("QU.push({id:'tq2',np:'aldric',n:'Essai 2',lv:1,o:{k:'bring',l:[['Herbe sombre','🌿',3]]},a:'',c:'',d:'',w:{x:1}});QS.tq2={s:1,p:0}");put(g,'pomme',1);
 check('troc / cuisine : les 3 herbes réservées par une quête ne sont pas dépensables (6 ressources libres sur 9) ; trop demander ne prélève rien',g.ev("spendCap()['Herbe sombre']||0")===0&&g.ev("resTot()")===9&&g.ev("spend(7)")===0&&g.ev("resTot()")===9&&/réservées à tes quêtes/.test(g.ev("noRes(7)")));
 check('…les 6 ressources libres le sont, prélevées dans la réserve : la quête garde ses herbes',g.ev("spend(6)")===1&&g.ev("resTot()")===3&&res(g,'herbe_sombre')===3&&res(g,'ble')===0&&res(g,'pomme')===0);
 g.ev("QS.tq2.s=2");check('quête terminée : ses ressources redeviennent dépensables',g.ev("spend(3)")===1&&g.ev("resTot()")===0);
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}
{const g=hero(32);put(g,'cuir',2);g.ev("inv.push(row(IT('ceinture_cuir')))");const i=g.ev("inv.length-1");put(g,'minerai_fer',1);
 g.ev(`equip(${i})`);check('équiper un objet avec une réserve remplie : la réserve est intacte et l\'objet porté',g.ev("P.eq.belt&&P.eq.belt.id")==='ceinture_cuir'&&res(g,'cuir')===2&&res(g,'minerai_fer')===1);
 check('les ressources ne peuvent pas être jetées par erreur : dropRow n\'a plus de ligne à viser, la réserve reste',(g.ev("dropRow(99)"),res(g,'cuir')===2))}

console.log('\n[4] Métier du cuir et recettes existantes : inchangés');
{const g=hero(41),V=cell(g,'v');moveTo(g,[g.ev('START[0]'),g.ev('START[1]')]);g.ev("P.mt={cuir:{xp:"+J(g,'MET.cuir.xp').reduce((a,b)=>a+b,0)+"}}");
 check('métier du cuir : accessible d\'emblée (aucune condition), niveau maximal pour l\'essai',g.ev("metOpen('cuir')")&&g.ev("metLv('cuir')")===10&&J(g,'metList()').join()==='cuir');
 const rs=J(g,'RECETTES').filter(r=>r.mt=='cuir'),bad=[];   /* I2 : seules les recettes du cuir sont visées ici (celles du Cultivateur ont leur suite : cultivateur.test.js) */
 for(const rc of rs){g.ev("P.res={};inv=[];CR.at=0");for(const[m,q]of rc.in)g.ev(`resAdd('${m}',${q})`);
  const r=J(g,`craftRun('${rc.id}',1)`);
  const left=rc.in.some(([m])=>res(g,m)!==(rc.r&&rc.r[0]==m?rc.r[1]:0)),prod=rc.k=='fab'?g.ev(`inv.length===1&&inv[0][4]=='${rc.i}'`):res(g,rc.r[0])===rc.r[1];
  if(!r.ok||left||!prod)bad.push(rc.id+':'+(r.c||'')+(left?' reste':'')+(prod?'':' produit'))}
 check(rs.length+' recettes existantes (transformations et fabrications) : chacune consomme exactement ses matières de la réserve et donne son produit',rs.length>=8&&bad.length===0,bad.join(' ; '));
 g.ev("P.res={};inv=[];CR.at=0");put(g,'peau_brute',4);const r1=J(g,"craftRun('tanner',2)");
 check('« Tanner » ×2 : 4 peaux → 2 cuirs dans la réserve, XP du métier gagnée, aucun temps de jeu dépensé',r1.ok===1&&res(g,'peau_brute')===0&&res(g,'cuir')===2&&g.ev("metXp('cuir')")>g.ev("metCap('cuir')")-1);
 check('metCheck() : toutes les données (métiers, matières, ressources, outils, récoltes, recettes) sont cohérentes',J(g,'metCheck()').length===0,J(g,'metCheck()').join(' ; '));
 check('CR_TIP n\'existe plus : l\'astuce du cuir vit dans MET.cuir (tp, ti)',g.ev("typeof CR_TIP")==='undefined'&&/Atelier du village/.test(g.ev('MET.cuir.tp'))&&g.ev('MET.cuir.ti')==='metier')}

console.log('\n[5] Un 2e métier ajouté par les seules données : déblocage, astuce, atelier, spécialisations, état');
{const g=hero(51);addHerbo(g);
 check('données cohérentes avec le 2e métier (metCheck vide)',J(g,'metCheck()').length===0,J(g,'metCheck()').join(' ; '));
 check('verrouillé au niveau 1 : absent de metList, de la fiche Héros et du menu d\'atelier ; recette refusée (code mt)',(()=>{const l=J(g,'metList()');g.ev("tab='st';selIt=null;panel()");const t=dom(g).getElementById('sh').textContent;g.ev("zone('v')");const b=[...dom(g).querySelectorAll('#zno button')].map(x=>x.textContent).join('|');const r=J(g,"craftRun('faire_onguent',1)");return l.join()==='cuir'&&!/Herboriste/.test(t)&&!/Serre/.test(b)&&/Atelier du village/.test(b)&&r.ok===0&&r.c==='mt'&&/débloqué/.test(r.t)})());
 check('astuce d\'un métier verrouillé : jamais montrée (seule celle du cuir, au 1er butin de peau)',(()=>{g.ev("Math.random=()=>0");const q=J(g,"(function(){const r={},q=[];matDrop('Rat',r,q);return q})()");return q.length===1&&/Atelier du village/.test(q[0])&&g.ev("P.tips.metier")===1&&g.ev("P.tips.metier_herbo")===undefined})());
 up(g,3);
 check('niveau 3 du héros atteint : le métier est accessible, listé dans la fiche Héros (une ligne tactile de plus)',g.ev("metOpen('herbo')")&&J(g,'metList()').join()==='cuir,herbo'&&(g.ev("tab='st';selIt=null;panel()"),dom(g).querySelectorAll('#sh .mrow').length===2));
 check('menu d\'atelier du village : « 🔨 Atelier du village » (cuir, libellé inchangé) et « 🏡 Serre de Cendrebourg » (herboriste)',(()=>{g.ev("zone('v')");const b=[...dom(g).querySelectorAll('#zno button')].map(x=>x.textContent);return b.includes('🔨 Atelier du village')&&b.includes('🏡 Serre de Cendrebourg')})());
 check('…le bouton de la serre ouvre le panneau de l\'herboriste avec SA phrase d\'aide (pas celle du cuir)',(()=>{[...dom(g).querySelectorAll('#zno button')].find(x=>/Serre/.test(x.textContent)).click();const t=dom(g).getElementById('sh').textContent;return g.ev('tab')==='cr'&&g.ev('crMt')==='herbo'&&/Herboriste/.test(t)&&/Aide de l'herboriste/.test(t)&&!/Peaux \(butin/.test(t)})());
 check('…et celui du cuir ouvre toujours le cuir',(()=>{g.ev("tab=null;zone('v')");[...dom(g).querySelectorAll('#zno button')].find(x=>x.textContent==='🔨 Atelier du village').click();return g.ev('crMt')==='cuir'&&/Peaux \(butin/.test(dom(g).getElementById('sh').textContent)})());
 check('astuce du 2e métier : montrée une seule fois (identifiant metier_herbo), celle du cuir (metier) ne revient pas',(()=>{g.ev("Math.random=()=>0");const a=J(g,"(function(){const r={},q=[];matDrop('Rat',r,q);return q})()"),b=J(g,"(function(){const r={},q=[];matDrop('Rat',r,q);return q})()");return a.length===1&&/herboriste/.test(a[0])&&b.length===0&&g.ev("P.tips.metier_herbo")===1})());
 g.reseed(77);g.ev("P.res={}");put(g,'fleur',2);const r=J(g,"craftRun('faire_onguent',1)");
 check('fabrication du 2e métier : 2 fleurs → 1 onguent (réserve), XP du seul métier concerné ; le cuir n\'a pas bougé',r.ok===1&&res(g,'fleur')===0&&res(g,'onguent')===1&&g.ev("metXp('herbo')")===5&&g.ev("metXp('cuir')")===0,JSON.stringify(r).slice(0,120));
 check('spécialisation : refusée sous le niveau requis (2), refusée si inconnue',J(g,"metSpecSet('herbo','soin')").c==='lv'&&J(g,"metSpecSet('herbo','x')").c==='inconnue'&&g.ev("metSpec('herbo')")===null);
 check('recette réservée à une spécialisation : refusée (code sp) avec le nom de la spécialisation',(()=>{g.ev("P.mt.herbo.xp=10");put(g,'onguent',0);const c=J(g,"craftCheck(rcOf('onguent_soin'),1)");return c.some(x=>x.c=='sp'&&/Soigneur/.test(x.t))})());
 check('choix de la spécialisation : accepté au niveau 2, un seul choix par métier, la recette devient possible',J(g,"metSpecSet('herbo','soin')").ok===1&&J(g,"metSpecSet('herbo','poison')").c==='deja'&&g.ev("metSpec('herbo').id")==='soin'&&!J(g,"craftCheck(rcOf('onguent_soin'),1)").some(x=>x.c=='sp'));
 check('état propre au métier : clés a-z0-9_ et nombres finis seulement, 16 clés au plus',g.ev("metStSet('herbo','compteur',3)")===1&&g.ev("metSt('herbo').compteur")===3&&g.ev("[metStSet('herbo','Mauvaise clé',1),metStSet('herbo','x',NaN),metStSet('herbo','x','a'),metStSet('herbo','x',1e12),metStSet('inconnu','x',1)].every(v=>v===0)")&&(()=>{for(let i=0;i<20;i++)g.ev(`metStSet('herbo','k${i}',${i})`);return g.ev("Object.keys(metSt('herbo')).length")===16&&g.ev("metStSet('herbo','compteur',9)")===1&&g.ev("metSt('herbo').compteur")===9})());
 check('conditions de déblocage : quête accomplie (q), niveau du héros (lv), niveau d\'un autre métier (mt), toutes exigées',(()=>{g.ev("QS.a1={s:1,p:0};P.lv=2");const a=g.ev("condOk({q:'a1'})")||g.ev("condOk({lv:3})")||g.ev("condOk({mt:['cuir',2]})");g.ev("QS.a1.s=2;P.lv=3;P.mt.cuir={xp:15}");return!a&&g.ev("condOk({q:'a1',lv:3,mt:['cuir',2]})")&&!g.ev("condOk({q:'a1',lv:4})")&&g.ev("condOk(undefined)")})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[6] Récolte : avec et sans outil, niveau refusé, outil jamais consommé');
{const g=hero(61);
 check('contenu de récolte : seul le Cultivateur (étape I2) en livre ; le cuir n\'a aucun lieu de récolte',g.ev("!RECOLTES.some(r=>r.mt=='cuir')&&RECOLTES.every(r=>r.mt=='cult')&&recIci().every(r=>r.mt=='cult')"));
 addHerbo(g);addRecolte(g);up(g,3);
 check('données de récolte cohérentes (metCheck vide)',J(g,'metCheck()').length===0,J(g,'metCheck()').join(' ; '));
 const C0=cell(g,'c'),F0=cell(g,'f');moveTo(g,cell(g,'v'));
 const S=()=>JSON.stringify(J(g,'({inv,res:P.res,mt:P.mt,t,tips:P.tips})'));
 let s0=S(),r=J(g,"recRun('champ_ble')");
 check('mauvais lieu (village) : refusée (code lieu), rien ne change',r.ok===0&&r.c==='lieu'&&/Lieu de récolte indisponible/.test(r.t)&&S()===s0,JSON.stringify(r));
 moveTo(g,C0);s0=S();r=J(g,"recRun('champ_ble')");
 check('sans l\'outil exigé : refusée (code out) avec le nom de l\'outil, rien ne change (ni ressources, ni XP, ni temps)',r.ok===0&&r.c==='out'&&/Faucille rouillée/.test(r.t)&&S()===s0,JSON.stringify(r));
 check('lieux d\'ici : le champ (et pas le bosquet de la forêt)',J(g,"recIci().filter(r=>r.mt=='herbo').map(r=>r.id)").join()==='champ_ble');
 put(g,'cuir',0);g.ev("add('Faucille rouillée','🌾',1)");const t0=g.ev('t'),inv0=JSON.stringify(J(g,'inv'));g.ev("Math.random=()=>0");r=J(g,"recRun('champ_ble')");
 check('avec l\'outil : récolte réussie — 2 blés et 1 fleur dans la réserve, +6 XP de métier',r.ok===1&&res(g,'ble')===2&&res(g,'fleur')===1&&r.xp===6&&g.ev("metXp('herbo')")===6,JSON.stringify(r).slice(0,150));
 check('…durée : 600 secondes de jeu écoulées',g.ev('t')===t0+600&&r.d===600);
 check('…l\'outil n\'est PAS consommé (sac strictement identique, 1 faucille)',JSON.stringify(J(g,'inv'))===inv0&&g.ev("inv.some(r=>r[0]=='Faucille rouillée'&&r[2]===1)"));
 g.ev("Math.random=()=>0");r=J(g,"recRun('champ_ble')");check('on peut récolter encore et encore avec le même outil (2e récolte : 4 blés)',r.ok===1&&res(g,'ble')===4&&g.ev("inv.some(r=>r[0]=='Faucille rouillée'&&r[2]===1)"));
 check('sac plein (20 lignes) : la récolte réussit quand même (réserve), rien en attente',(fillTo(g,20),J(g,"recRun('champ_ble')").ok===1&&res(g,'ble')===6&&g.ev('stashN()')===0&&g.ev('inv.length')===20));
 g.ev("inv=inv.filter(r=>r[0]!='Faucille rouillée')");check('l\'outil jeté / perdu : la récolte est refusée de nouveau',J(g,"recRun('champ_ble')").c==='out');
 moveTo(g,F0);g.ev("delete P.mt.herbo");s0=S();r=J(g,"recRun('bosquet')");
 check('niveau du métier insuffisant (1 < 2) : refusée (code lv) avec le niveau requis, rien ne change',r.ok===0&&r.c==='lv'&&/Niveau 2 du métier requis \(tu es niveau 1\)/.test(r.t)&&S()===s0,JSON.stringify(r));
 g.ev("P.mt.herbo={xp:10}");g.ev("Math.random=()=>.99");r=J(g,"recRun('bosquet')");
 check('niveau 2 atteint : récolte SANS outil réussie ; quantité tirée entre min et max (0,99 → 3 herbes)',r.ok===1&&res(g,'herbe_sombre')===3&&r.got.herbe_sombre===3);
 g.ev("Math.random=()=>0");r=J(g,"recRun('bosquet')");check('…et tirage bas → quantité minimale (1)',r.ok===1&&r.got.herbe_sombre===1&&res(g,'herbe_sombre')===4);
 g.ev("P.lv=1");s0=S();r=J(g,"recRun('bosquet')");check('métier verrouillé (héros niveau 1 < 3) : récolte refusée (code mt)',r.ok===0&&r.c==='mt'&&S()===s0);g.ev("P.lv=3");
 g.ev("RECOLTES.find(r=>r.id=='bosquet').ul={q:'tq_rec'};QU.push({id:'tq_rec',np:'aldric',n:'Essai',lv:1,o:{k:'visit',t:'aldric'},a:'',c:'',d:'',w:{}})");r=J(g,"recRun('bosquet')");
 check('condition de déblocage du lieu : refusée (code ul) tant que la quête n\'est pas accomplie, possible ensuite',r.c==='ul'&&(g.ev("QS.tq_rec={s:2,p:0}"),J(g,"recRun('bosquet')").ok===1));
 g.ev("RECOLTES.find(r=>r.id=='bosquet').sp='poison'");check('spécialisation exigée par le lieu : refusée (code sp), possible une fois choisie',J(g,"recRun('bosquet')").c==='sp'&&(g.ev("metSpecSet('herbo','poison')"),J(g,"recRun('bosquet')").ok===1));
 check('en marche ou en combat : aucune récolte (le lieu n\'est pas disponible)',g.ev("(function(){const o=trav;trav={};const a=recIci().length+recCheck(recOf('bosquet')).filter(x=>x.c=='lieu').length;trav=o;const k=C;C={};const b=recIci().length;C=k;return a===1&&b===0})()"));
 check('récolte inconnue : refusée proprement',J(g,"recRun('nexiste_pas')").c==='inconnue');
 check('metCheck() détecte une récolte mal définie (ressource, outil, biome, niveau, durée, doublon)',(()=>{g.ev("RECOLTES.push({id:'champ_ble',n:'x',e:'x',b:'z',mt:'herbo',lv:9,o:'marteau',d:-1,r:[['inconnue',1,1]],xp:1},{id:'vide',n:'x',e:'x',b:'c',mt:'herbo',r:[],d:1,xp:1})");const e=J(g,'metCheck()').join(' ; ');return/en double/.test(e)&&/biome inconnu/.test(e)&&/niveau hors/.test(e)&&/durée/.test(e)&&/ressource inconnue/.test(e)&&/aucun outil de type/.test(e)&&/« r » vide/.test(e)})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[7] Sauvegarde et restauration des nouvelles données (fermeture puis réouverture)');
{const g=hero(71);addHerbo(g);addRecolte(g);up(g,3);put(g,'peau_brute',7);put(g,'ble',3);put(g,'fleur',4);put(g,'onguent',1);g.ev("add('Faucille rouillée','🌾',1);P.mt.herbo={xp:10};metSpecSet('herbo','soin');metStSet('herbo','compteur',5);metStSet('herbo','autre',2)");
 g.ev("P.mt.cuir={xp:33}");g.ev("P.stash=[['Objet en attente','▫️',2]]");const raw0=JSON.parse(g.ev('(saveGame(1),localStorage.getItem("'+KEY+'"))'));
 check('le fichier de sauvegarde contient la réserve, la spécialisation et l\'état du métier (ver 3 inchangé)',raw0.ver===3&&raw0.P.res.peau_brute===7&&raw0.P.res.ble===3&&raw0.P.mt.herbo.sp==='soin'&&raw0.P.mt.herbo.st.compteur===5&&raw0.P.mt.cuir.xp===33,JSON.stringify([raw0.ver,raw0.P.res,raw0.P.mt]));
 check('l\'outil est sauvegardé avec le sac, les ressources n\'y sont pas',raw0.inv.some(r=>r[0]==='Faucille rouillée')&&!raw0.inv.some(r=>/Peau|Épi|Fleur/.test(r[0])));
 const g2=reopen(g,72,addHerbo);addRecolte(g2);
 check('après fermeture / réouverture : état IDENTIQUE (réserve, XP des deux métiers, spécialisation, état, outil, butin en attente)',snap(g2)===snap(g));
 check('…réserve, niveau, spécialisation et état lus directement',res(g2,'peau_brute')===7&&g2.ev("metXp('cuir')")===33&&g2.ev("metSpec('herbo').id")==='soin'&&g2.ev("metSt('herbo').autre")===2&&g2.ev("inv.some(r=>r[0]=='Faucille rouillée')"));
 const g3=reopen(g2,73,addHerbo);addRecolte(g3);check('3 cycles fermer / rouvrir sans dérive',snap(g3)===snap(g));
 moveTo(g3,cell(g3,'c'));g3.ev("Math.random=()=>0");check('la partie restaurée récolte avec l\'outil restauré',J(g3,"recRun('champ_ble')").ok===1&&res(g3,'ble')===5);
 const g4=G(74,g.w.localStorage.getItem(KEY));g4.ev('loadGame()');
 check('données absentes (métier et ressource du 2e métier non définis dans cette page) : écartées sans erreur ; le reste (peaux, cuir) est intact',g4.errs.length===0&&g4.ev("P.mt.herbo===undefined")&&res(g4,'peau_brute')===7&&res(g4,'ble')===3&&g4.ev("metXp('cuir')")===33&&g4.ev("!('fleur' in P.res)")&&g4.ev("!('onguent' in P.res)"));
 check('aucune erreur JS',g.errs.length+g2.errs.length+g3.errs.length===0,g.errs[0]||g2.errs[0]||g3.errs[0])}

console.log('\n[8] Validation stricte des nouveaux champs (sauvegardes abîmées)');
{const o=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','guerrier-niv3-equipe.json'),'utf8')),L=(P2,inv2)=>{const x={...o,P:{...o.P,...P2}};if(inv2)x.inv=inv2;const g=G(8,JSON.stringify(x));g.ev('loadGame()');return g};
 let g=L({res:{peau_brute:-3,cuir:'5',herbe_sombre:2.9,ble:null,pomme:1e12,minerai_fer:0,inconnue:4,constructor:3,'__proto__':{x:1},cuir_epais:Infinity,peau_epaisse:[2]}});
 check('P.res abîmé : seules les entrées valides survivent (2,9 → 2 ; 1e12 → plafond) ; négatif, texte, nul, zéro, inconnu, piégé, infini, tableau : écartés',J(g,'P.res')&&JSON.stringify(J(g,'P.res'))===JSON.stringify({herbe_sombre:2,pomme:9999}),JSON.stringify(J(g,'P.res')));
 check('P.res qui n\'est pas un objet (tableau, texte, nombre, null) : réserve vide, partie chargée',[[1,2],'x',7,null,true].every(v=>{const h=L({res:v});return h.errs.length===0&&JSON.stringify(J(h,'P.res'))==='{}'&&h.ev('P.lv')===o.P.lv}));
 const M=m=>JSON.stringify(J(L({mt:m}),'P.mt'));
 check('P.mt : XP, spécialisation et état validés ; une spécialisation inconnue et un état invalide sont écartés, l\'XP valide est gardée',M({cuir:{xp:30,sp:'x',st:{a:1,'Mauvaise clé':2,b:'x',c:NaN,d:1e10,e:true,f:[1]}}})===JSON.stringify({cuir:{xp:30,st:{a:1}}}));
 check('P.mt : XP négative / texte / nulle sans rien d\'autre : métier non gardé ; entrée qui n\'est pas un objet : écartée ; métier inconnu : écarté',M({cuir:{xp:-5},herbo:{xp:50}})==='{}'&&M({cuir:7})==='{}'&&M([1,2])==='{}'&&M('x')==='{}');
 check('P.mt : 16 clés d\'état au plus',(()=>{const st={};for(let i=0;i<30;i++)st['k'+i]=i;const r=JSON.parse(M({cuir:{xp:5,st}}));return Object.keys(r.cuir.st).length===16})());
 const h=L({},[['Peau brute','🟤',-2],['Cuir','🟠','x'],['Herbe sombre','🌿',2.5],'texte',null,['Pain rassis','🍞',1]]);
 check('lignes de sac abîmées : écartées comme avant ; une ressource à quantité décimale migre (2,5 → 2) ; les consommables restent',JSON.stringify(J(h,'inv.map(r=>r[0])'))==='["Pain rassis"]'&&res(h,'herbe_sombre')===2&&res(h,'peau_brute')===0&&res(h,'cuir')===0);
 check('aucune erreur JS',g.errs.length+h.errs.length===0,g.errs[0]||h.errs[0])}

console.log('\n[9] Interface : réserve du sac, fiches, 20 emplacements');
{const g=hero(91),d=dom(g);g.ev("P.res={};inv=[];");put(g,'peau_brute',4);put(g,'herbe_sombre',2);put(g,'ble',1);g.ev("inv.push(['Pain rassis','🍞',2])");g.ev("tab='inv';selIt=null;panel()");
 const sl=()=>d.querySelectorAll('#sh .sl:not(.eq) .it').length,chips=()=>[...d.querySelectorAll('#sh .lt.rs span')].map(x=>x.textContent);
 check('le sac affiche toujours 20 emplacements et son compteur ne compte que les objets (1/20)',sl()===20&&/Inventaire · 1\/20/.test(d.getElementById('sh').textContent));
 check('section « Réserve » : une pastille par ressource avec sa quantité',chips().length===3&&chips().some(c=>/Peau brute ×4/.test(c))&&chips().some(c=>/Herbe sombre ×2/.test(c))&&chips().some(c=>/Épi de blé ×1/.test(c)),chips().join('|'));
 d.querySelector('#sh .lt.rs span').click();const T=d.querySelector('#sh .det.pin').textContent;
 check('toucher une ressource en affiche la fiche (quantité, texte, recettes qui l\'utilisent, nom de l\'atelier tiré des données)',/Peau brute ×4/.test(T)&&/Matière première/.test(T)&&/Tanner les peaux/.test(T)&&/🔨 Atelier du village/.test(T),T);
 g.ev("selIt={k:'r',v:'ble'};panel()");check('…ressource de biome : texte d\'origine (quêtes, cuisine)',/quêtes et à la cuisine/.test(d.querySelector('#sh .det.pin').textContent));
 g.ev("P.res={};tab='inv';selIt=null;panel()");check('réserve vide : la section n\'est pas affichée',chips().length===0&&!/Réserve/.test(d.getElementById('sh').textContent));
 g.ev("OUTILS.faucille={n:'Faucille rouillée',e:'🌾',k:'faucille',t:'Une faucille ébréchée.'};add('Faucille rouillée','🌾',1);selIt={k:'i',v:inv.length-1};panel()");
 check('un outil est un objet du sac (1 ligne) avec sa propre fiche : « jamais consommé »',g.ev("inv.length")===2&&/Une faucille ébréchée\. Outil de métier : il n'est jamais consommé/.test(d.querySelector('#sh .det.pin').textContent));
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[10] Ateliers pilotés par les données (plus rien de codé en dur pour le cuir)');
{const g=hero(101),d=dom(g),btns=()=>[...d.querySelectorAll('#zno button')].map(x=>x.textContent);
 g.ev("zone('v')");check('au village : « 🔨 Atelier du village » comme avant, avant la ligne « Explorer »',btns().indexOf('🔨 Atelier du village')>=0&&btns().indexOf('🔨 Atelier du village')<btns().findIndex(x=>/Explorer/.test(x)));
 const F=cell(g,'f');moveTo(g,F);g.ev("zclose();zone('f')");check('en forêt : aucun atelier, donc aucune entrée d\'atelier',!btns().some(x=>/Atelier|Cabane/.test(x)));
 g.ev(`ATELIERS.push({id:'cabane',n:'Cabane du tanneur',e:'🛖',b:'f',k:'${F[0]},${F[1]}',types:['cuir'],t:'essai'})`);g.ev("zclose();zone('f')");
 check('un atelier ajouté par les seules données (forêt, case précise) apparaît dans le menu du lieu et ouvre le métier qu\'il sert',(()=>{const b=[...d.querySelectorAll('#zno button')].find(x=>x.textContent==='🛖 Cabane du tanneur');if(!b)return false;b.click();return g.ev('tab')==='cr'&&g.ev('crMt')==='cuir'})());
 check('atelier dont aucun métier accessible ne sert les recettes : aucune entrée',(()=>{g.ev("ATELIERS.push({id:'vide',n:'Atelier vide',e:'🧱',b:'c',types:['rien'],t:'essai'})");moveTo(g,cell(g,'c'));g.ev("tab=null;zclose();zone('c')");return!btns().some(x=>/Atelier vide/.test(x))})());
 check('atelierIci / atelierOk : un lieu avec deux ateliers fournit les types des deux',(()=>{g.ev("ATYPE.autre='autre';ATELIERS.push({id:'v2',n:'Seconde forge',e:'⚒️',b:'v',types:['autre'],t:'essai'})");moveTo(g,cell(g,'v'));return g.ev("atelierOk('cuir')&&atelierOk('autre')&&atelierIci().id==='village'")})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[11] Parcours complet par l\'interface (cuir, après migration) : combattre → réserve → atelier → équipement');
{const g=hero(111),d=dom(g);const t1=win(g,'v',[1,1]);done(g);win(g,'v',[1,1]);done(g);
 check('2 combats gagnés : 4 peaux dans la réserve, l\'astuce du cuir montrée une seule fois (P.tips.metier)',res(g,'peau_brute')===4&&g.ev('P.tips.metier')===1&&/Atelier du village/.test(t1),String(res(g,'peau_brute')));
 g.ev("zone('v')");[...d.querySelectorAll('#zno button')].find(x=>x.textContent==='🔨 Atelier du village').click();
 d.querySelector('.cr[data-r=tanner]').click();d.querySelector('[data-a=fabn]').click();
 check('« Tout traiter » depuis le panneau : 4 peaux → 2 cuirs dans la réserve, XP du métier, message de résultat',res(g,'peau_brute')===0&&res(g,'cuir')===2&&g.ev("metXp('cuir')")>0&&/Transformé/.test(d.getElementById('sh').textContent));
 d.querySelector('.cr[data-r=ceinture_cuir]').click();d.querySelector('[data-a=fab]').click();
 check('fabriquer la ceinture : 2 cuirs consommés, l\'objet est dans le sac (1 ligne), tout est déjà sauvegardé (P.res, P.mt)',g.ev("inv.some(r=>r[4]=='ceinture_cuir')")&&res(g,'cuir')===0&&(()=>{const r=JSON.parse(g.w.localStorage.getItem(KEY));return r.inv.some(x=>x[4]==='ceinture_cuir')&&r.P.mt.cuir.xp>0&&!(r.P.res&&r.P.res.cuir)})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n'+(ko?'✘':'✔')+' '+ok+' réussi(s), '+ko+' échec(s)');if(ko){console.log('Échecs :\n - '+fails.join('\n - '));process.exit(1)}
