'use strict';
/* Étape D1 — rencontres pendant l'expédition (jsdom, horloge virtuelle par page).
   Chaque « fermeture / réouverture » est une VRAIE nouvelle page (nouveau JSDOM) chargée avec le texte de la sauvegarde.
   Vérifie : le tirage (pur, par biome, plafonné, sans Math.random), le format enregistré (xped.en / xped.ne, 13 sauvegardes abîmées, ancienne sauvegarde de l'étape C),
   l'arrêt immédiat en direct (journal, rien ne s'écoule), le combat qui démarre AUSSITÔT, sans bouton (fenêtre, panneau et écran d'export fermés d'abord ; jeu fermé : à la fermeture du rapport, ou tout de suite s'il n'y en a pas ; le bouton « COMBAT ! » n'est qu'un filet de sécurité), la victoire (butin et « faite » dans la MÊME écriture,
   reprise à la bonne case), la défaite (village, PV/2, +600 s, découvertes gardées), le jeu fermé (le rattrapage s'arrête à la 1re rencontre et l'attend : même état qu'en direct, rapport),
   l'équivalence « direct = fermé puis rouvert » avec des combats, l'arrêt demandé, le budget de cases, et de vrais combats du bot (victoire, défaite).
   Les suites d'avant D1 tournent SANS rencontre (option enc du banc) ; celle-ci active les rencontres page par page.
   Usage : node tests/encounter.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame,mulberry32}=require('./harness.js'),path=require('path'),fs=require('fs');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[],games=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const T=f=>{try{f()}catch(e){ko++;fails.push('exception : '+String(e&&e.message).slice(0,120));console.log('  ✘ exception dans le scénario → '+String(e&&e.stack||e).slice(0,400))}};
/* Réglages de rencontres : ALL = une à CHAQUE case inconnue entrée (2 au plus) ; MID = une chance sur deux (3 au plus) ; ALL99 = sans plafond. */
const ALL={p:{c:1,f:1,m:1},max:2,mx:{m:2}},MID={p:{c:.5,f:.5,m:.5},max:3,mx:{m:2}},ALL99={p:{c:1,f:1,m:1},max:99,mx:{m:2}};
const G=(seed=1,save,enc=ALL)=>{const g=loadGame(root,{seed,save,enc});g.enc=enc;games.push(g);return g};
const J=(g,code)=>JSON.parse(g.ev('JSON.stringify('+code+')'));
const dom=g=>g.w.document,el=(g,id)=>dom(g).getElementById(id);
const K='morvane_save_v2',sto=g=>JSON.parse(g.w.localStorage.getItem(K));
const CALM="wxAt=function(){return null}",VT=1.7e12,TG=[14,3];
const lvl=(g,L)=>g.ev(`(function(){while(P.lv<${L})gain(xpNeed(P.lv)-P.xp);P.xp=0;P.hp=P.hpm})()`);
const start=(seed=1,enc=ALL,L=0)=>{const g=G(seed,undefined,enc);g.ev("csStart('g')");g.ev('zclose()');g.ev(`var __now=${VT};Date.now=()=>__now;instant=false;`+CALM);if(L)lvl(g,L);return g};
const tick=g=>g.ev('__now=trav.t0+trav.dur;tickTravel()');                 /* termine la case en cours (heure posée en valeur absolue) */
const part=(g,f)=>g.ev(`__now=Math.max(__now,trav.t0+Math.round(trav.dur*${f}));tickTravel()`);
const pos=g=>g.ev("px+','+py");
const chip=(g,n)=>el(g,'znd').querySelector(`[data-n="${n}"]`).click();
const launch=g=>[...el(g,'zno').children].find(b=>/Explorer/.test(b.textContent)).click();
const begin=(g,n=10,tg=TG,sd=424242)=>{g.ev(`askTravel(${tg[0]},${tg[1]})`);let k=0;while(g.ev('!!trav')&&k++<80)tick(g);chip(g,n);launch(g);g.ev('xped.sd='+sd)};
const runOut=g=>{let k=0;while(g.ev('!!trav')&&k++<500)tick(g);return k};
const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);   /* l'ordre des clés d'un objet enregistré n'est pas une différence */
const snap=g=>canon({pos:pos(g),t:g.ev('t'),hp:g.ev('P.hp'),xp:g.ev('P.xp'),inv:g.ev('inv.length'),seen:g.ev('[...seen].sort()'),xped:g.ev('xped'),trav:g.ev('!!trav')});
const hash=a=>{let x=5381;for(const ch of a.map(String).sort().join('|'))x=((x<<5)+x+ch.charCodeAt(0))>>>0;return x};
const spy=g=>{const w=[],prev=g.w.Storage.prototype.setItem;g.w.Storage.prototype.setItem=function(k,v){if(k===K)w.push(v);return prev.call(this,k,v)};return w};
/* Expédition lancée et jouée jusqu'à la 1re rencontre (ou la fin) : trav = null et xped.en renseigné si une rencontre attend. */
const pending=(seed=1,enc=ALL,L=0,sd=424242,n=5)=>{const g=start(seed,enc,L);begin(g,n,TG,sd);let k=0;while(g.ev('!!trav')&&k++<40)tick(g);return g};
const engage=g=>{if(g.ev('zopen()'))[...el(g,'zno').children][0].click();if(!g.ev('C'))throw new Error('le combat ne démarre pas tout seul')};   /* jeu fermé : le joueur ferme le rapport (son bouton lance le combat) ; sinon le combat est déjà lancé ; jamais de bouton ⚔️ */
const finish=(g,res)=>{g.ev(res+'()');g.advance(2000);el(g,'cont').click()};   /* fin de combat par le VRAI win() / lose() du jeu, puis « Continuer » */
const settle=g=>{engage(g);finish(g,'win')};                                  /* rencontre gagnée */
/* Fermer puis rouvrir : sauvegarde (sauf o.raw : on relit la dernière écriture, comme une fermeture en plein combat, saveGame étant bloqué pendant un combat), VRAIE nouvelle page, heure = fermeture + absence, « Continuer ». */
const reopen=(g,away,o={})=>{if(!o.raw)g.ev('saveGame(1)');const raw=o.raw||g.w.localStorage.getItem(K),at=g.ev('__now'),h=G(o.seed||7,raw,o.enc===undefined?g.enc:o.enc);let n=0;
  h.ev(`var __now=${at+away};Date.now=()=>__now;instant=false;`+CALM);
  const prev=h.w.Storage.prototype.setItem;h.w.Storage.prototype.setItem=function(k,v){if(k===K)n++;return prev.call(this,k,v)};
  h.writes=()=>n;h.raw=raw;h.at=at+away;el(h,'ld').click();return h};

/* ================= [1] Tirage ================= */
console.log('\n[1] Tirage d’une rencontre : pur, par biome, plafonné');
T(()=>{const g=G(3,undefined,true);g.ev("csStart('g')");g.ev('zclose()');const E=J(g,'EXP.enc');
  check('données livrées (EXP.enc) : seuls champs, forêt et montagne ont des rencontres (≤ 30 %), 2 par expédition au plus, 2 ennemis au plus en montagne',Object.keys(E.p).sort().join()==='c,f,m'&&['c','f','m'].every(b=>E.p[b]>0&&E.p[b]<=.3)&&E.max===2&&E.mx.m===2,JSON.stringify(E));
  g.ev('P.lv=7;xped={sd:424242,ne:0}');
  const fr=J(g,`(function(){const r={};for(const b of ['v','w','c','f','m']){let n=0;for(let i=0;i<6000;i++)if(exEnc(b,i))n++;r[b]=n/6000}return r})()`);
  check('fréquence sur 6000 tirages = probabilité du biome (± 0,02) ; village et eau : jamais',fr.v===0&&fr.w===0&&['c','f','m'].every(b=>Math.abs(fr[b]-E.p[b])<.02),JSON.stringify(fr));
  const D=`(function(){const r=[];for(let i=0;i<200;i++)for(const b of ['c','f','m'])r.push(exEnc(b,i));return r})()`;
  g.ev('Math.random=function(){throw new Error("Math.random utilisé par le tirage")}');   /* le tirage jette si Math.random est touché */
  const a=J(g,D),h=G(99,undefined,true);h.ev("csStart('g')");h.ev('zclose()');h.ev('P.lv=7;xped={sd:424242,ne:0}');const b=J(h,D);
  check('le tirage ne dépend ni de Math.random ni de la page : deux pages (autres graines) donnent exactement les mêmes rencontres',JSON.stringify(a)===JSON.stringify(b)&&a.filter(Boolean).length>20,String(a.filter(Boolean).length));
  h.ev('xped.sd=555');check('une autre graine d’expédition donne d’autres rencontres',JSON.stringify(J(h,D))!==JSON.stringify(b))});
T(()=>{const g=G(5,undefined,ALL);g.ev("csStart('g')");g.ev('zclose()');
  const cap=J(g,`(function(){const r={};for(const ne of [1,2]){xped={sd:3,ne};let n=0;for(let i=0;i<100;i++)if(exEnc('c',i))n++;r[ne]=n}return r})()`);
  check('plafond par expédition : à 2 rencontres déjà tirées plus aucune ; à 1 la suivante reste possible',cap[2]===0&&cap[1]===100,JSON.stringify(cap));
  const o=J(g,`(function(){const out={};for(const lv of [1,2,3,5,12,20])for(const b of ['c','f','m']){P.lv=lv;xped={sd:9,ne:0};const ns=new Set(),ls=[],ix=new Set();let miss=0;for(let i=0;i<300;i++){const e=exEnc(b,i);if(!e){miss++;continue}ns.add(e.m.length);e.m.forEach(([x,l])=>{ix.add(x);ls.push(l)})}out[lv+b]={b,ns:[...ns].sort(),lmin:Math.min(...ls),lmax:Math.max(...ls),ix:ix.size,pool:MON[b].length,zl:ZL[b],miss,lv}}return out})()`);
  const rows=Object.values(o),nOk=r=>r.ns.every(n=>n>=1&&n<=3)&&(r.lv<=2?r.ns.every(n=>n<=2):r.ns.every(n=>n>=2))&&(r.b!=='m'||r.ns.every(n=>n<=2));
  check('nombre d’ennemis : comme startCombat (1-2 aux niv. 1-2, 2-3 ensuite), jamais plus de 2 en montagne',rows.every(nOk)&&rows.every(r=>r.miss===0),JSON.stringify(rows.filter(r=>!nOk(r))[0]));
  check('niveau : tirage de zone plafonné à niveau du héros + 2, SANS plancher de zone (héros niv. 1 en forêt : niv. 3 au plus, pas 10)',rows.every(r=>r.lmin>=Math.min(r.zl[0],r.lv+2)&&r.lmax<=r.lv+2&&r.lmax<=r.zl[1])&&o['1f'].lmax<=3&&o['12m'].lmax===14&&o['20m'].lmin>=15&&o['20m'].lmax===20&&o['20f'].lmin>=10&&o['20f'].lmax===15,JSON.stringify([o['1f'],o['12m'],o['20m']]));
  check('toutes les lignes de monstres du biome sortent (le tirage couvre tout le groupe)',rows.every(r=>r.ix===r.pool),JSON.stringify(rows.filter(r=>r.ix!==r.pool)[0]))});

/* ================= [2] Format enregistré ================= */
console.log('\n[2] Format enregistré, sauvegardes abîmées, ancienne sauvegarde de l’étape C');
T(()=>{const g=pending(1,ALL,0,424242,5),en=J(g,'xped.en'),s=sto(g);
  check('en direct : la rencontre est enregistrée (biome, ennemis [ligne, niveau]) avec le compteur ; aucune case en vol enregistrée ; SAVE_VER inchangé (3)',s.ver===3&&JSON.stringify(s.xped.en)===JSON.stringify(en)&&s.xped.ne===1&&!s.trav&&en.m.length>=1&&en.m.every(m=>Number.isInteger(m[0])&&m[1]>=1),JSON.stringify(s.xped));
  const h=reopen(g,5000);
  check('réouverture : même rencontre (mêmes monstres et niveaux, compteur, aucune case en vol) ; le combat démarre aussitôt, sans rapport ni bouton',JSON.stringify(h.ev('xped.en'))===JSON.stringify(en)&&h.ev('xped.ne')===1&&!h.ev('trav')&&!!h.ev('C')&&h.ev('C.xr')===1&&!h.ev('zopen()')&&JSON.stringify(h.ev('C.en.map(e=>[e.n,e.lv])'))===JSON.stringify(h.ev('xped.en.m.map(([i,l])=>[MON[xped.en.b][i][0],l])')));
  const base=sto(g),px0=base.px+','+base.py;
  const bad={'biome inconnu':s=>{s.xped.en.b='x'},'biome « constructor » (clé héritée)':s=>{s.xped.en.b='constructor'},'aucun ennemi':s=>{s.xped.en.m=[]},'4 ennemis':s=>{s.xped.en.m=[[0,3],[0,3],[0,3],[0,3]]},
    'niveau 0':s=>{s.xped.en.m[0][1]=0},'niveau 100':s=>{s.xped.en.m[0][1]=100},'ligne hors du groupe':s=>{s.xped.en.m[0][0]=999},'ligne décimale':s=>{s.xped.en.m[0][0]=1.5},
    'compteur négatif':s=>{s.xped.ne=-1},'compteur en texte':s=>{s.xped.ne='2'},'destination-lieu hors 0 / 1':s=>{s.xped.pl=2},'destination-lieu en texte':s=>{s.xped.pl='1'},'rencontre en texte':s=>{s.xped.en='abc'},
    'rencontre ET case en vol':s=>{s.trav={x:base.px+1,y:base.py,q:[],t0:base.ts,dur:8000,tot:8000,done:0,dest:[14,3],re:0,ex:1,u:1,g:120}},
    'rencontre d’un autre biome que la case du héros':s=>{s.xped.en.b=base.xped.en.b==='f'?'m':'f'}};
  const off=[];for(const [nm,fn] of Object.entries(bad)){const s=JSON.parse(JSON.stringify(base));fn(s);const x=G(5,JSON.stringify(s));el(x,'ld').click();
    if(!(x.ev('xped')===null&&x.ev('trav')===null&&pos(x)===px0&&x.ev('t')===base.t&&x.ev('seen.size')===base.seen.length&&x.errs.length===0&&el(x,'co').textContent.includes('Combat')&&!el(x,'co').textContent.includes('COMBAT')))off.push(nm)}
  check('15 sauvegardes abîmées (rencontre, compteur ou destination-lieu illisibles, incohérents) : expédition abandonnée, position, temps et découvertes gardés, aucune erreur, bouton normal',off.length===0,off.join(' | '))});
T(()=>{const raw=fs.readFileSync(path.join(root,'tests/fixtures/etape-C/save-etape-C-expedition.json'),'utf8'),d=JSON.parse(raw);
  const run=enc=>{const h=G(13,raw,enc);h.ev(`var __now=${d.ts+3000};Date.now=()=>__now;instant=false;`+CALM);el(h,'ld').click();return h};
  const h0=run(null);
  check('ancienne sauvegarde de l’étape C (expédition en vol, sans les champs de D1) : se charge, ne = 0, aucune rencontre, case en vol conservée',h0.ev('xped.ne')===0&&h0.ev('xped.en')===null&&h0.ev('!!trav')&&h0.errs.length===0);
  /* Référence rejouée par le code ORIGINAL de l'étape C (zip avant D1) : arrivée en 14,3, 390 s de temps de jeu, 120 PV, 66 cases vues, 6 cases jouées. Depuis la correction « cap » (une destination inconnue n'est qu'un cap : plus d'arrêt à l'arrivée), la sauvegarde se rejoue identique JUSQU'À cette arrivée ; l'expédition continue ensuite jusqu'au bout de son budget. */
  let q0=0;while(h0.ev('!!trav')&&pos(h0)!=='14,3'&&q0++<500)tick(h0);const f0=h0.ev('[...seen]');
  check('sans rencontre, D1 rejoue cette sauvegarde exactement comme l’étape C jusqu’à l’arrivée en 14,3 (t = 390 ; 120 PV ; 66 cases vues ; 3 cases inconnues explorées)',pos(h0)==='14,3'&&h0.ev('t')===390&&h0.ev('P.hp')===120&&f0.length===66&&hash(f0)===834478959&&h0.ev('xped.k')===3,snap(h0).slice(0,160));
  runOut(h0);const e0=J(h0,'xpEnd');
  check('…puis la destination n’étant qu’un cap, l’expédition continue (l’étape C s’arrêtait là) jusqu’au bout des 10 cases de son budget',!!e0&&e0.why==='n'&&e0.k===10&&h0.ev('xped')===null&&h0.errs.length===0,JSON.stringify(e0));
  const h1=run(ALL);tick(h1);
  check('la même sauvegarde avec rencontres : la case en vol aboutit sur une rencontre (xped.en, ne = 1), le combat démarre aussitôt en 9,3',h1.ev('!!xped.en')&&!!h1.ev('C')&&h1.ev('xped.ne')===1&&!h1.ev('trav')&&pos(h1)==='9,3')});

/* ================= [3] En direct ================= */
console.log('\n[3] Rencontre en direct : arrêt immédiat, rien ne s’écoule, le combat démarre aussitôt (sans bouton)');
const sameMonsters=g=>JSON.stringify(g.ev('C.en.map(e=>[e.n,e.lv])'))===JSON.stringify(g.ev('xped.en.m.map(([i,l])=>[MON[xped.en.b][i][0],l])'));
T(()=>{const g=start(1,ALL);begin(g,5);const t0=g.ev('t'),legs=[],w=spy(g);let k=0;while(g.ev('!!trav')&&k++<40){legs.push(g.ev('trav.u?1:0'));tick(g)}
  const en=J(g,'xped.en'),s0=snap(g),nw=w.length,last=nw?JSON.parse(w[nw-1]):null;
  check('une rencontre arrête l’expédition sur-le-champ : xped.en renseigné, aucune case en vol, 1re case inconnue entrée (k = 1, ne = 1)',!!en&&!g.ev('trav')&&g.ev('xped.k')===1&&g.ev('xped.ne')===1&&g.ev('xped.lg')===legs.length);
  check('la case inconnue entrée est déjà au registre (120 s) et rien d’autre : t = '+(t0+120),g.ev('t')===t0+120);
  check('le combat démarre AUSSITÔT, sans rien toucher : mêmes monstres, mêmes niveaux, drapeau d’expédition ; la rencontre reste en attente tant qu’il dure',!!g.ev('C')&&sameMonsters(g)&&g.ev('C.xr')===1&&g.ev('!!xped.en'));
  check('aucune fenêtre ; une ligne de journal « Une rencontre te barre la route ! » sans consigne de bouton',!g.ev('zopen()')&&/Une rencontre te barre la route !/.test(el(g,'lg').textContent)&&!/touche/i.test(el(g,'lg').textContent),el(g,'lg').textContent);
  check('la rencontre est enregistrée AVANT le combat (dernière écriture : xped.en, aucune case en vol) : fermer en plein combat redonne la même rencontre',!!last&&JSON.stringify(last.xped&&last.xped.en)===JSON.stringify(en)&&!last.trav,String(nw));
  check('filet de sécurité : le bouton ⚔️ du bas (« COMBAT ! », mis en évidence) et la barre de voyage restent prêts sous le combat',el(g,'co').textContent.includes('COMBAT')&&el(g,'co').classList.contains('enc')&&el(g,'tv').style.display==='flex'&&el(g,'tvc').style.display==='none'&&/rencontre/i.test(el(g,'tvt').textContent));
  g.ev('__now+=3600e3;tickTravel();exResume(3600e3)');g.advance(60000);
  check('une heure plus tard : strictement rien n’a changé (aucun temps gratuit, aucun temps perdu, le même combat est toujours en cours)',snap(g)===s0&&!!g.ev('C')&&!g.ev('zopen()'));
  g.ev('askTravel(14,3)');const arret=g.ev('(exStop(),xped.stop)');
  check('pendant le combat : aucune marche ne démarre, l’expédition ne peut pas être arrêtée',!g.ev('trav')&&arret===0&&snap(g)===s0);
  g.advance(20000);g.ev('hud()');
  check('aucune sauvegarde pendant le combat (fermer en plein combat = retour à la rencontre en attente)',w.length===nw)});
T(()=>{const g=pending(1,ALL,0,424242,5);
  g.ev("C=null;$('cb').style.display='none'");   /* un combat qui n'aurait pas pu démarrer (cas imprévu) : la rencontre attend toujours */
  g.ev('askTravel(14,3)');
  check('filet de sécurité : si le combat n’a pas démarré, la rencontre attend, la carte refuse de partir ailleurs et le bouton « COMBAT ! » est là',!g.ev('C')&&g.ev('!!xped.en')&&!g.ev('trav')&&/COMBAT/.test(el(g,'lg').textContent)&&el(g,'co').textContent.includes('COMBAT'));
  el(g,'co').click();
  check('…le toucher relance alors exactement la même rencontre',!!g.ev('C')&&g.ev('C.xr')===1&&sameMonsters(g))});

/* ================= [3b] Fenêtres et panneaux ================= */
console.log('\n[3b] Combat instantané : la fenêtre, le panneau et l’écran d’export ouverts sont fermés d’abord');
T(()=>{const g=start(1,ALL);begin(g,5);
  g.ev("zshow('Alentours','<p>fenêtre ouverte par le joueur</p>',[['Fermer',zclose]]);after=function(){globalThis.__apres=1};tab='inv';panel();sio()");
  check('jeu d’essai : une fenêtre (avec un « après » en attente), le panneau Sac et l’écran d’export sont ouverts pendant l’expédition',g.ev('zopen()')&&g.ev("tab==='inv'")&&!el(g,'sio').hidden&&g.ev('typeof after')==='function'&&el(g,'sh').style.display==='block');
  let k=0;while(g.ev('!!trav')&&k++<40)tick(g);
  check('la rencontre ferme tout : fenêtre (son « après » ne se lance pas), panneau (retour au chapitre Atlas quand le Grimoire est actif), écran d’export ; le combat est au premier plan',!!g.ev('C')&&!g.ev('zopen()')&&g.ev('tab')===null&&(g.ev("RENDU.on('ui')")?el(g,'sh').style.display==='block'&&el(g,'sh').dataset.t==='atl':el(g,'sh').style.display==='none')&&el(g,'sio').hidden&&g.ev('after')===null&&g.ev('typeof __apres')==='undefined'&&sameMonsters(g),g.ev('zopen()')+' '+g.ev('tab')+' '+el(g,'sio').hidden);
  const cell=pos(g),k1=g.ev('xped.k');finish(g,'win');g.advance(2000);el(g,'cont').click();
  check('après la victoire l’expédition reprend toute seule (case suivante en vol, même case, même compteur), sans fenêtre à fermer',!g.ev('C')&&g.ev('!!trav')&&pos(g)===cell&&g.ev('xped.k')===k1&&!g.ev('zopen()')&&g.ev('xped.en')===null)});

/* ================= [4] Victoire ================= */
console.log('\n[4] Victoire : butin et « faite » dans la même écriture, reprise à la bonne case');
T(()=>{const g=pending(1,ALL,0,424242,5),cell=pos(g),k0=g.ev('xped.k'),xp0=g.ev('P.xp'),inv0=g.ev('inv.length');engage(g);const w=spy(g);g.ev('win()');
  const s=w.length?JSON.parse(w[0]):null;
  check('une seule écriture à la victoire, et elle porte le butin (XP, objets) ET la rencontre « faite » (xped.en = null, ne = 1, aucune case en vol)',w.length===1&&s.xped&&s.xped.en===null&&s.xped.ne===1&&!s.trav&&s.P.xp===g.ev('P.xp')&&s.P.xp>xp0&&s.inv.length===g.ev('inv.length')&&s.inv.length>=inv0,w.length+' écriture(s)');
  const xpW=g.ev('P.xp'),invW=g.ev('inv.length');
  const mid=reopen(g,7000,{raw:w[0]});
  check('fermer avant « Continuer » : la sauvegarde de victoire se relit sans doublon de butin, la rencontre reste faite, l’expédition reprend en replanifiant la case suivante',mid.ev('P.xp')===xpW&&mid.ev('inv.length')===invW&&mid.ev('xped.en')===null&&mid.ev('!!trav')&&mid.ev('trav.t0')===mid.at&&pos(mid)===cell&&!el(mid,'co').textContent.includes('COMBAT'));
  g.advance(2000);el(g,'cont').click();const tr=J(g,'trav');
  check('Continuer : l’expédition reprend exactement où elle s’était arrêtée (même case, même nombre de cases, case suivante adjacente qui démarre maintenant)',pos(g)===cell&&g.ev('xped.k')===k0&&!!tr&&tr.ex===1&&Math.abs(tr.x-g.ev('px'))+Math.abs(tr.y-g.ev('py'))===1&&tr.t0===g.ev('__now')&&/reprends/.test(el(g,'lg').textContent));
  check('interface remise à la normale : bouton « Combat », barre avec son bouton d’arrêt, plus de mise en évidence',el(g,'co').textContent.includes('Combat')&&!el(g,'co').textContent.includes('COMBAT')&&!el(g,'co').classList.contains('enc')&&el(g,'tvc').style.display===''&&el(g,'tv').style.display==='flex')});
T(()=>{const A=start(1,{p:{c:1,f:1,m:1},max:1,mx:{m:2}});begin(A,10);let k=0;while(A.ev('!!trav')&&k++<40)tick(A);settle(A);runOut(A);
  const B=start(1,null);begin(B,10);runOut(B);const sa=A.ev('[...seen]'),sb=B.ev('[...seen]');
  check('une rencontre gagnée ne change rien d’autre : l’expédition arrive au même endroit, au même temps de jeu, avec les mêmes cases vues qu’une expédition sans rencontre',pos(A)===pos(B)&&A.ev('t')===B.ev('t')&&hash(sa)===hash(sb)&&A.ev('xped')===null&&B.ev('xped')===null&&A.ev('P.xp')>B.ev('P.xp'),pos(A)+' / '+pos(B)+' · t '+A.ev('t')+' / '+B.ev('t'))});
T(()=>{const g=pending(1,ALL99,0,424242,10);let encs=0,guard=0;while(g.ev('!!xped')&&guard++<60){if(g.ev('!!xped.en')){encs++;settle(g)}else tick(g)}
  const k=g.ev('xpEnd&&xpEnd.k');
  check('une rencontre par case inconnue ENTRÉE et aucune sur les cases connues (sans plafond : autant de rencontres que de cases inconnues)',encs>=2&&encs===k,encs+' rencontres, '+k+' cases inconnues')});
T(()=>{const g=pending(1,ALL,0,424242,1);const k=g.ev('xped.k'),n=g.ev('xped.n');settle(g);
  check('budget épuisé sur la case de la rencontre : après la victoire l’expédition se termine (aucune case de plus), interface normale',k===1&&n===1&&g.ev('xped')===null&&!g.ev('trav')&&el(g,'tv').style.display==='none'&&el(g,'co').textContent.includes('Combat'));
  const h=start(1,ALL);begin(h,10);h.ev('exStop()');let q=0;while(h.ev('!!trav')&&q++<40)tick(h);const had=h.ev('!!xped.en');settle(h);
  check('arrêt demandé avant la rencontre : la rencontre a lieu (la case était déjà entrée), puis l’expédition s’arrête là',had&&h.ev('xped')===null&&!h.ev('trav'))});

/* ================= [5] Défaite ================= */
console.log('\n[5] Défaite : règles de lose(), expédition annulée, découvertes gardées');
T(()=>{const g=pending(1,ALL,0,424242,5),t0=g.ev('t'),seen0=g.ev('[...seen]'),raw0=g.w.localStorage.getItem(K);engage(g);const hpm=g.ev('P.hpm');finish(g,'lose');
  const seen1=new Set(g.ev('[...seen]'));
  check('défaite : retour au village, PV / 2, +600 s de temps de jeu, expédition annulée, bouton et barre normaux',pos(g)===g.ev('START.join()')&&g.ev('P.hp')===Math.ceil(hpm/2)&&g.ev('t')===t0+600&&g.ev('xped')===null&&!g.ev('trav')&&el(g,'tv').style.display==='none'&&el(g,'co').textContent.includes('Combat')&&!el(g,'co').classList.contains('enc'));
  check('toutes les découvertes sont gardées après la défaite',seen0.every(c=>seen1.has(c)));
  const h=reopen(g,100);check('après la défaite, rouvrir : plus d’expédition ni de rencontre',h.ev('xped')===null&&!h.ev('trav'));
  const x=reopen(g,5000,{raw:raw0});
  check('fermer EN PLEIN combat (avant la fin) : on retrouve la rencontre intacte (rien n’avait été enregistré) et le même combat redémarre aussitôt',JSON.stringify(J(x,'xped.en'))===JSON.stringify(JSON.parse(raw0).xped.en)&&x.ev('t')===t0&&x.ev('P.hp')===JSON.parse(raw0).P.hp&&!!x.ev('C')&&!x.ev('zopen()')&&sameMonsters(x))});

/* ================= [6] Jeu fermé ================= */
console.log('\n[6] Jeu fermé : le rattrapage s’arrête à la 1re rencontre et l’attend');
T(()=>{let SD=0,nL=0;for(let sd=1;sd<80&&!SD;sd++){const g=start(1,MID);begin(g,10,TG,sd);let k=0;while(g.ev('!!trav')&&k++<40)tick(g);if(g.ev('xped&&xped.en&&xped.k')>=2){SD=sd;nL=k}}
  check('jeu d’essai : une graine dont la 1re rencontre survient à la 2e case inconnue au moins (le rattrapage traverse des cases avant de s’arrêter)',SD>0,String(SD));if(!SD)return;
  const R=start(1,MID);begin(R,10,TG,SD);let k=0;while(R.ev('!!trav')&&k++<40)tick(R);const ref=snap(R),enRef=J(R,'xped.en');
  const V=[[0,0,30e3],[1,.5,300e3],[nL-1,0,3600e3],[nL-1,.5,12*3600e3],[Math.max(0,nL-2),.3,60e3],[0,.9,86400e3]],bad=[],wr=[];let rep=0,last=null;
  for(const [cut,fr,away] of V){const g=start(1,MID);begin(g,10,TG,SD);for(let i=0;i<cut;i++)tick(g);if(fr)part(g,fr);const h=reopen(g,away);last=h;
    if(snap(h)!==ref)bad.push(cut+'/'+fr+'/'+away);wr.push(h.writes());if(h.ev('zopen()')&&!h.ev('C')&&/rencontre/i.test(el(h,'zn').textContent)&&/Au combat/.test(el(h,'zno').textContent))rep++}
  check('fermé puis rouvert (6 coupures, absences de 30 s à 24 h) : même état qu’en direct à la 1re rencontre (position, temps, PV, XP, cases vues, rencontre, compteur) ; aucune résolution automatique',bad.length===0,bad.join(' ; '));
  check('rattrapage d’une absence : pas de sauvegarde par case (3 écritures au plus pour toute la réouverture, comme avant D1), et rapport d’expédition qui annonce la rencontre (bouton « ⚔️ Au combat ! », aucun combat tant qu’il est ouvert)',wr.every(n=>n<=3)&&rep===V.length,wr.join()+' · rapports '+rep);
  const s1=snap(last),h2=reopen(last,7200e3);
  check('rouvrir de nouveau (rencontre enregistrée en attente) : même rencontre à l’identique, aucun temps gratuit, pas de rapport, et le combat démarre tout de suite',snap(h2)===s1&&JSON.stringify(h2.ev('xped.en'))===JSON.stringify(enRef)&&!h2.ev('zopen()')&&!!h2.ev('C')&&h2.ev('C.xr')===1&&sameMonsters(h2));
  const ouvert=last.ev('zopen()')&&!last.ev('C');[...el(last,'zno').children][0].click();
  check('fermer le rapport (« ⚔️ Au combat ! ») lance le combat à cet instant : rapport fermé, mêmes monstres et niveaux que la rencontre, rencontre en attente jusqu’à la victoire',ouvert&&!!last.ev('C')&&!last.ev('zopen()')&&last.ev('C.xr')===1&&sameMonsters(last)&&last.ev('!!xped.en'));
  const hid=start(1,MID);begin(hid,10,TG,SD);while(hid.ev('!!trav'))tick(hid);const s0=snap(hid);hid.ev('__now+=5400e3;exResume(5400e3)');
  check('retour au premier plan après 1 h 30 pendant le combat d’une rencontre : aucun changement',snap(hid)===s0)});

/* ================= [7] Équivalence complète avec combats ================= */
console.log('\n[7] « Direct » = « fermé puis rouvert », avec des combats gagnés à chaque rencontre');
T(()=>{const fin=g=>canon({pos:pos(g),t:g.ev('t'),seen:g.ev('[...seen].sort()'),lv:g.ev('P.lv'),xped:g.ev('xped'),trav:g.ev('!!trav')});
  const live=sd=>{const g=start(1,MID,15);begin(g,10,TG,sd);const e=[];let q=0;while(g.ev('!!xped')&&q++<80){if(g.ev('!!xped.en')){e.push(J(g,'xped.en'));settle(g)}else tick(g)}return{e,f:fin(g)}};
  const shut=(sd,rnd)=>{let g=start(1,MID,15);begin(g,10,TG,sd);const e=[];let q=0,re=0;while(g.ev('!!xped')&&q++<120){if(re<6&&rnd()<.45){if(g.ev('!!trav'))part(g,rnd());g=reopen(g,Math.round(rnd()*4e5)+1000);re++;continue}
      if(g.ev('!!xped.en')){e.push(J(g,'xped.en'));settle(g)}else tick(g)}return{e,f:fin(g),re}};
  const diff=[];let tot=0,reo=0;for(const sd of [11,12,13,14,15,16]){const a=live(sd),b=shut(sd,mulberry32(sd*7+1));tot+=a.e.length;reo+=b.re;if(a.f!==b.f||JSON.stringify(a.e)!==JSON.stringify(b.e))diff.push(sd+' ('+a.e.length+' / '+b.e.length+' rencontres)')}
  check('6 expéditions : mêmes rencontres (monstres, niveaux), mêmes états finaux (position, temps de jeu, cases vues, niveau) en direct et avec des fermetures au hasard',diff.length===0,diff.join(' ; '));
  check('l’épreuve n’est pas vide : plusieurs rencontres jouées et plusieurs fermetures',tot>=5&&reo>=8,tot+' rencontres, '+reo+' fermetures')});

/* ================= [8] Vrais combats du bot ================= */
console.log('\n[8] De vrais combats (bot) de bout en bout');
const bot=fs.readFileSync(path.join(__dirname,'bot.js'),'utf8');
T(()=>{const g=pending(1,ALL,0,424242,3);g.w.__adv=g.advance;g.ev(bot,'bot.js');g.ev('P.hpm=4000;P.hp=4000');const w=spy(g);engage(g);g.advance(3000);const r=g.ev('botFight(ms=>__adv(ms))');g.advance(2000);const sv=w.length?JSON.parse(w[w.length-1]):null;el(g,'cont').click();
  check('combat réel gagné : butin et « faite » écrits ensemble, puis Continuer reprend l’expédition (case en vol, bouton normal)',!!r.w&&!!sv&&sv.xped&&sv.xped.en===null&&g.ev('xped.en')===null&&g.ev('!!trav')&&el(g,'co').textContent.includes('Combat'));
  const h=pending(1,ALL,0,424242,3);h.w.__adv=h.advance;h.ev(bot,'bot.js');h.ev('P.hp=1');const t0=h.ev('t');engage(h);h.advance(3000);const q=h.ev('botFight(ms=>__adv(ms))');h.advance(2000);el(h,'cont').click();
  check('combat réel perdu : village, PV / 2, +600 s, expédition annulée, bouton normal',!q.w&&pos(h)===h.ev('START.join()')&&h.ev('t')===t0+600&&h.ev('xped')===null&&!h.ev('trav')&&el(h,'co').textContent.includes('Combat'))});

/* ================= [9] Interface ================= */
console.log('\n[9] Interface');
T(()=>{const css=fs.readFileSync(path.join(root,'css/style.css'),'utf8');
  check('style du bouton « COMBAT ! » présent, avec mouvement réduit respecté',/#co\.enc\{[^}]*animation/.test(css)&&/prefers-reduced-motion:reduce\)\{#ac #co\.enc\{animation:none/.test(css))});

check('aucune erreur JS dans l’ensemble des scénarios',games.every(g=>g.errs.length===0),String(games.map(g=>g.errs[0]).filter(Boolean)[0]));
console.log(`\n${ko?'✘':'✔'} ${ok} réussi(s), ${ko} échec(s)`);if(ko){console.log('Échecs :\n - '+fails.join('\n - '));process.exit(1)}
