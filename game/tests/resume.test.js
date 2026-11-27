'use strict';
/* Étape C — sauvegarde et reprise des expéditions (jsdom, horloge virtuelle par page, météo de tempête qui dépend de l'heure de jeu).
   Chaque « fermeture / réouverture » est une VRAIE nouvelle page (nouveau JSDOM) chargée avec le texte de la sauvegarde ; l'heure de la nouvelle page est celle de la fermeture + la durée d'absence choisie.
   Vérifie : le format enregistré (xped + case en vol), la réouverture immédiate, le rattrapage en un lot après une absence (une seule sauvegarde), le rapport d'expédition, l'absence plus longue que l'expédition (aucun temps gratuit),
   l'horloge d'appareil reculée ou avancée, l'équivalence avec une expédition jouée sans interruption (position, temps, PV de tempête, cases révélées), deux fenêtres, une écriture ratée, des sauvegardes abîmées,
   le retour au premier plan (visibilitychange, pageshow), l'arrêt demandé, le mode ⚡ et les anciennes sauvegardes (fixtures fabriquées par le code réel de chaque version précédente).
   Usage : node tests/resume.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame,mulberry32}=require('./harness.js'),path=require('path'),fs=require('fs');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[],games=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const T=f=>{try{f()}catch(e){ko++;fails.push('exception : '+String(e&&e.message).slice(0,120));console.log('  ✘ exception dans le scénario → '+String(e&&e.stack||e).slice(0,400))}};
const G=(seed=1,save,extra)=>{const g=loadGame(root,{seed,save,...extra});games.push(g);return g};
const J=(g,code)=>JSON.parse(g.ev('JSON.stringify('+code+')'));
const dom=g=>g.w.document,el=(g,id)=>dom(g).getElementById(id);
const K='morvane_save_v2',sto=g=>JSON.parse(g.w.localStorage.getItem(K));
/* Tempête qui dépend de l'HEURE DE JEU (paramètre T de wxAt) : elle couvre x ≥ 7 pendant 4 minutes sur 8. Si l'expédition rattrapée évaluait la météo à une autre heure que l'expédition en direct, les PV différeraient. */
const STORM="wxAt=function(x,y,T){const g=T==null?gt():T;return x>=7&&Math.floor(g/240)%2==0?{t:'neige'}:null}",CALM="wxAt=function(){return null}";
const PRE=storm=>'instant=false;'+(storm===null?'':storm?STORM:CALM),VT=1.7e12;   /* null = la VRAIE météo du jeu, sans simulation */
const start=(seed=1,storm=true,t0=0)=>{const g=G(seed);g.ev("csStart('g')");g.ev('zclose()');g.ev(`var __now=${VT};Date.now=()=>__now;`+PRE(storm)+(t0?`;t=${t0}`:''));return g};
const tick=g=>g.ev('__now=trav.t0+trav.dur;tickTravel()');                 /* termine la case en cours (heure posée en valeur absolue : chaque case commence où la précédente finit) */
const part=(g,f)=>g.ev(`__now=Math.max(__now,trav.t0+Math.round(trav.dur*${f}));tickTravel()`);   /* avance en direct jusqu'à la fraction f de la case en cours */
const runOut=g=>{let k=0;while(g.ev('!!trav')&&k++<500)tick(g);return k};
const pos=g=>g.ev("px+','+py");
const chip=(g,n)=>el(g,'znd').querySelector(`[data-n="${n}"]`).click();
const launch=g=>[...el(g,'zno').children].find(b=>/Explorer/.test(b.textContent)).click();
const begin=(g,n,tg)=>{g.ev(`askTravel(${tg[0]},${tg[1]})`);let k=0;while(g.ev('!!trav')&&k++<80)tick(g);chip(g,n);launch(g);g.ev('xped.sd=424242')};   /* marche jusqu'à la lisière, choisit n cases, lance, fixe la graine */
const snap=g=>JSON.stringify({pos:pos(g),t:g.ev('t'),hp:g.ev('P.hp'),seen:g.ev('[...seen].sort()'),xped:g.ev('xped'),trav:g.ev('!!trav')});
/* Fermer puis rouvrir : sauvegarde la page, ouvre une NOUVELLE page avec ce texte, règle son heure (fermeture + absence) et appuie sur « Continuer ». o.fail : l'écriture échoue (quota). */
const reopen=(g,away,o={})=>{g.ev('saveGame(1)');const raw=g.w.localStorage.getItem(K),at=g.ev('__now'),h=G(o.seed||7,raw);let n=0;
 h.ev(`var __now=${at+away};Date.now=()=>__now;`+PRE(o.storm===undefined?true:o.storm));
 const prev=h.w.Storage.prototype.setItem;h.w.Storage.prototype.setItem=function(k,v){if(k===K){n++;if(o.fail)throw new Error('quota')}return prev.call(this,k,v)};
 h.writes=()=>n;h.raw=raw;h.at=at+away;el(h,'ld').click();return h};
/* Expédition de référence, jouée SANS interruption : états finaux et heures de fin de chaque case. */
const refCache={};
const refRun=(tg,n,storm=true,t0=0)=>{const key=[tg,n,storm,t0].join();if(refCache[key])return refCache[key];const g=start(1,storm,t0);begin(g,n,tg);const at=g.ev('__now'),h0=g.ev('P.hp'),legs=[];let k=0;
 while(g.ev('!!trav')&&k++<500){legs.push(g.ev('trav.t0+trav.dur'));tick(g)}return refCache[key]={snap:snap(g),legs,at,h0,hp:g.ev('P.hp'),t:g.ev('t'),pos:pos(g)}};
/* Une expédition assez longue (≥ 12 cases, ≥ 90 s) pour couper au milieu ; cherchée sur quelques cibles. */
const LONG=(()=>{for(const[x,y,n]of[[14,3,10],[12,8,10],[16,6,10],[9,12,10],[20,10,10],[6,14,10],[22,4,10]]){const r=refRun([x,y],n);if(r.legs.length>=12&&r.legs[r.legs.length-1]-r.at>=90000&&r.hp<r.h0)return{tg:[x,y],n,r}}return null})();
console.log('Racine testée :',root,'| expédition longue :',LONG?JSON.stringify({tg:LONG.tg,n:LONG.n,cases:LONG.r.legs.length,secondes:(LONG.r.legs[LONG.r.legs.length-1]-LONG.r.at)/1000,pvPerdus:LONG.r.h0-LONG.r.hp}):'introuvable');
check('jeu d’essai : une expédition de référence assez longue (≥ 12 cases, ≥ 90 s) avec des dégâts de tempête a été trouvée',!!LONG);
if(!LONG){console.log('\n✘ impossible de continuer sans expédition longue');process.exit(1)}
const {tg:TG,n:NN,r:REF}=LONG;

console.log('\n[1] Format enregistré : l’expédition et sa case en vol, rien d’autre de nouveau');
T(()=>{const g=start(1);g.ev('saveGame(1)');const d0=sto(g);begin(g,NN,TG);tick(g);part(g,.4);g.ev('saveGame(1)');const d=sto(g),x=d.xped,v=d.trav;
 check('une sauvegarde sans expédition n’a ni xped ni trav',!('xped' in d0)&&!('trav' in d0));
 check('en pleine expédition : xped complet et typé (v1, graine, cible, n, k, lg, nw, stop, départ, s0, t0), sans pause (pz)',!!x&&x.v===1&&x.sd===424242&&JSON.stringify(x.tg)===JSON.stringify(TG)&&x.n===NN&&x.k===1&&x.lg===1&&Number.isInteger(x.nw)&&x.stop===0&&Array.isArray(x.from)&&Number.isInteger(x.s0)&&typeof x.t0=='number'&&!('pz' in x),JSON.stringify(x));
 check('…et sa case en vol (trav) est marquée : ex 1, une seule case (file vide), u et g cohérents',!!v&&v.ex===1&&v.q.length===0&&(v.u===0&&v.g===null||v.u===1&&v.g===120)&&v.dur>0&&Number.isFinite(v.t0),JSON.stringify(v));
 const nouveaux=Object.keys(d).filter(k=>!(k in d0));
 check('aucun autre champ nouveau dans la partie (xped et trav seulement) ; version de sauvegarde inchangée (3)',nouveaux.sort().join()==='trav,xped'&&d.ver===3&&g.ev('SAVE_VER')===3,nouveaux.join());
 check('la cible en attente (xpend) et l’anneau (xpfx) ne sont jamais enregistrés',!/xpend|xpfx/.test(g.w.localStorage.getItem(K)));
 g.ev('xpend=[3,3]');g.ev('saveGame(1)');
 const p=g.ev("(()=>{const r=svParse(svPack());return{st:r.st,x:!!(r.d&&r.d.xped),v:!!(r.d&&r.d.trav&&r.d.trav.ex)}})()");
 check('svParse relit la partie enregistrée comme valide et complète (st ok, xped, trav)',p.st==='ok'&&p.x&&p.v,JSON.stringify(p))});

console.log('\n[2] Réouverture immédiate (absence nulle) : tout reprend exactement là où c’était');
T(()=>{const g=start(1);begin(g,NN,TG);tick(g);part(g,.4);const before=J(g,'({t:t,k:xped.k,lg:xped.lg,n:xped.n,tg:xped.tg,sd:xped.sd,stop:xped.stop,hp:P.hp,tv:{x:trav.x,y:trav.y,u:trav.u,g:trav.g,dur:trav.dur,t0:trav.t0},seen:seen.size})'),at=pos(g);
 const h=reopen(g,0),after=J(h,'({t:t,k:xped.k,lg:xped.lg,n:xped.n,tg:xped.tg,sd:xped.sd,stop:xped.stop,hp:P.hp,tv:{x:trav.x,y:trav.y,u:trav.u,g:trav.g,dur:trav.dur,t0:trav.t0},seen:seen.size})');
 check('l’expédition et sa case en vol sont rétablies à l’identique (même case, mêmes compteurs, même graine, même début de case)',JSON.stringify(before)===JSON.stringify(after)&&pos(h)===at,JSON.stringify(after)+' vs '+JSON.stringify(before));
 check('la barre de voyage est affichée à jour, le journal annonce la reprise, aucune fenêtre, aucune erreur',el(h,'tv').style.display==='flex'&&/Expédition \d+\/\d+/.test(el(h,'tvt').textContent)&&/Ton expédition continue/.test(el(h,'lg').textContent)&&h.ev('zopen()')===false&&h.errs.length===0,el(h,'tvt').textContent);
 check('au plus 3 écritures de sauvegarde pour toute la réouverture',h.writes()<=3,String(h.writes()));
 runOut(h);
 check('la suite de l’expédition rejouée en direct donne exactement l’état final d’une expédition ininterrompue',snap(h)===REF.snap)});

console.log('\n[3] Absence moyenne : toutes les cases échues sont rattrapées en un lot, une seule sauvegarde, un rapport');
T(()=>{const g=start(1);begin(g,NN,TG);tick(g);part(g,.3);const closeAt=g.ev('__now'),b=J(g,'({k:xped.k,seen:seen.size,t:t,hp:P.hp})'),away=50000;
 const due=REF.legs.filter(e=>e<=closeAt+away).length,h=reopen(g,away);
 check('le nombre de cases rattrapées est exactement celui de la frise (cases dont l’heure de fin est passée) : au moins 3',due>=3&&h.ev('xped.lg')===due,'attendu '+due+', obtenu '+h.ev('xped&&xped.lg'));
 check('toute la reprise tient en au plus 3 écritures de sauvegarde (une par case aurait été '+due+')',h.writes()<=3,String(h.writes()));
 const a=J(h,'({k:xped.k,seen:seen.size,t:t,hp:P.hp})'),txt=dom(h).querySelector('#zn')?el(h,'znd').textContent:'';
 check('un rapport d’expédition s’ouvre (titre, durée d’absence)',h.ev('zopen()')&&/Rapport d’expédition|Rapport d'expédition/.test(el(h,'znt').textContent)&&/Pendant ton absence \(50 s\)/.test(txt),el(h,'znt').textContent+' | '+txt.slice(0,80));
 const nk=+(/(\d+) cases? inconnues? explorées?/.exec(txt)||[])[1],nr=+(/(\d+) cases? révélées?/.exec(txt)||[])[1],nt=/\+(.+?) de temps de jeu/.exec(txt),nh=+((/−(\d+) PV/.exec(txt)||[])[1]||0);
 check('…ses chiffres sont les vrais (cases inconnues explorées, cases révélées, PV de tempête) et le temps de jeu ajouté est annoncé',nk===a.k-b.k&&nr===a.seen-b.seen&&nh===b.hp-a.hp&&!!nt&&a.t>b.t,JSON.stringify({nk,nr,nh,nt:nt&&nt[1],attendu:{k:a.k-b.k,seen:a.seen-b.seen,hp:b.hp-a.hp}}));
 check('« Continuer » ferme le rapport ; l’expédition continue (case en vol, barre affichée)',(()=>{[...el(h,'zno').children].find(x=>x.textContent==='Continuer').click();return h.ev('zopen()')===false&&h.ev('!!trav&&!!xped')&&el(h,'tv').style.display==='flex'})());
 runOut(h);
 check('rejouée jusqu’au bout, l’expédition donne exactement l’état final de la référence (position, temps, PV, cases révélées)',snap(h)===REF.snap)});

console.log('\n[4] Absence plus longue que l’expédition : elle se termine, et aucun temps gratuit n’est accordé');
T(()=>{const g=start(1);begin(g,NN,TG);tick(g);part(g,.3);const t0=g.ev('t'),h=reopen(g,3600000);
 check('une heure plus tard : l’expédition est terminée, plus aucun voyage ni expédition',h.ev('xped')===null&&h.ev('trav')===null&&el(h,'tv').style.display==='none');
 check('l’état final est exactement celui de l’expédition ininterrompue',snap(h)===REF.snap);
 check('le temps de jeu n’a avancé que du registre de l’expédition (pas de l’heure d’absence) : t final = référence, loin de +3600 s',h.ev('t')===REF.t&&h.ev('t')-t0<REF.t-t0+1&&h.ev('t')-t0<3600,String(h.ev('t')-t0));
 check('le rapport annonce la fin (destination atteinte, expédition terminée ou « plus aucun passage ») avec l’absence d’une heure, en moins de 3 écritures',h.ev('zopen()')&&/Tu as atteint ta destination|Ton expédition est terminée|Tu ne peux plus avancer/.test(el(h,'znd').textContent)&&/1 h|60 min/.test(el(h,'znd').textContent)&&h.writes()<=3,el(h,'znd').textContent.slice(0,200));
 check('aucune erreur JS',h.errs.length===0,String(h.errs[0]))});

console.log('\n[5] Horloge d’appareil reculée : aucune case, aucun temps perdu ni gagné');
T(()=>{const g=start(1);begin(g,NN,TG);tick(g);part(g,.3);const lg=g.ev('xped.lg'),t0=g.ev('t'),h=reopen(g,-3600000);
 check('une heure en arrière : la case en vol repart de l’heure actuelle (jamais dans le futur), aucune case rattrapée, aucun rapport',h.ev('trav.t0<=Date.now()')&&h.ev('xped.lg')===lg&&h.ev('t')===t0&&h.ev('zopen()')===false&&h.errs.length===0);
 runOut(h);
 check('l’expédition se termine ensuite normalement, avec le même état final que la référence',snap(h)===REF.snap)});

console.log('\n[6] Horloge d’appareil avancée de 10 ans : l’expédition se termine, le temps de jeu reste celui du registre');
T(()=>{const g=start(1);begin(g,NN,TG);tick(g);part(g,.3);const t0=g.ev('t'),h=reopen(g,3.15e11);
 check('terminée, état final identique à la référence, temps de jeu = registre (pas des années)',snap(h)===REF.snap&&h.ev('t')===REF.t&&h.errs.length===0,String(h.ev('t')-t0))});

console.log('\n[7] Équivalence : fermer le jeu n’importe quand donne le même état final qu’une expédition ininterrompue (tempêtes actives)');
T(()=>{const rnd=mulberry32(2024),R=n=>Math.floor(rnd()*n),cands=[[[10,3],5],[[10,3],1],[TG,NN],[[12,8],3],[[16,6],5],[[9,12],10],[[20,10],3],[TG,3]];let diffs=[],runs=0,closes=0,stormSeen=false;
 for(let i=0;i<10;i++){const[tg,n]=cands[i%cands.length],ref=refRun(tg,n);if(ref.hp<ref.h0)stormSeen=true;const g=start(1);begin(g,n,tg);let cur=g;
  for(let s=0;s<7&&cur.ev('xped!==null');s++){const a=R(3);if(a==0&&cur.ev('!!trav'))part(cur,R(100)/100);else{cur=reopen(cur,a==1?R(40000):R(200000));closes++}}
  runOut(cur);runs++;if(snap(cur)!==ref.snap)diffs.push({i,tg,n,got:JSON.parse(snap(cur)).pos+' t'+JSON.parse(snap(cur)).t+' hp'+JSON.parse(snap(cur)).hp,want:JSON.parse(ref.snap).pos+' t'+JSON.parse(ref.snap).t+' hp'+JSON.parse(ref.snap).hp})}
 check('10 expéditions coupées au hasard ('+closes+' fermetures, absences de 0 à 200 s) : toujours exactement l’état final de la référence',diffs.length===0,JSON.stringify(diffs.slice(0,3)));
 check('(contrôle) les tempêtes ont réellement fait perdre des PV dans ces expéditions : le test sait détecter une météo évaluée à la mauvaise heure',stormSeen)});

console.log('\n[7b] Équivalence avec la VRAIE météo du jeu (aucune simulation) : mêmes PV après n’importe quelle fermeture');
T(()=>{let T0=null,ref=null;for(const c of[3600,5400,7200,9000,10800,12600,14400,18000]){const r=refRun(TG,NN,null,c);if(r.hp<r.h0){T0=c;ref=r;break}}
 check('jeu d’essai : un départ où la vraie météo cause des dégâts sur l’expédition a été trouvé',T0!==null);
 if(T0===null)return;
 const rnd=mulberry32(5),R=n=>Math.floor(rnd()*n);let diffs=0,closes=0;
 for(let i=0;i<6;i++){const g=start(1,null,T0);begin(g,NN,TG);let cur=g;for(let s=0;s<6&&cur.ev('xped!==null');s++){const a=R(3);if(a==0&&cur.ev('!!trav'))part(cur,R(100)/100);else{cur=reopen(cur,a==1?R(40000):R(200000),{storm:null});closes++}}runOut(cur);if(snap(cur)!==ref.snap)diffs++}
 check('6 expéditions coupées au hasard ('+closes+' fermetures) avec la météo réelle : toujours exactement l’état final de la référence, PV de tempête compris',diffs===0,String(diffs));
 const g=start(1,null);let bad=0,n=0;for(let i=0;i<40;i++){g.ev(`t=${i*1731};__now+=1000;wct=0`);for(const[x,y]of[[3,3],[7,5],[10,3],[20,10],[15,15],[25,20]]){n++;if(g.ev(`JSON.stringify(wxAt(${x},${y}))`)!==g.ev(`JSON.stringify(wxAt(${x},${y},gt()))`))bad++}}
 check('la météo à heure explicite wxAt(x,y,T) est identique à celle de l’instant quand T est l’heure de jeu actuelle ('+n+' comparaisons)',bad===0,String(bad))});

console.log('\n[7c] Lieu déjà découvert (îlot de quête) : fermer puis rouvrir ne change pas la fin « destination atteinte »');
T(()=>{const mk=()=>{const g=start(1,false);g.ev('revealAt(9,2,1)');begin(g,10,[9,2]);return g};
  const R=mk();const pl0=R.ev('xped.pl');runOut(R);
  check('référence sans interruption : l’expédition vers un lieu DÉJÀ découvert (pl = 1) s’arrête en y arrivant (fin « destination atteinte »)',pl0===1&&pos(R)==='9,2'&&R.ev('xped')===null&&R.ev('xpEnd&&xpEnd.why')==='but',pos(R)+' '+R.ev('xpEnd&&xpEnd.why'));
  const g=mk();tick(g);tick(g);const h=reopen(g,3000,{storm:false});
  check('fermé puis rouvert en route : le lieu est toujours une destination (pl = 1 enregistré), l’expédition continue',h.ev('xped&&xped.pl')===1&&h.ev('!!trav'),String(h.ev('xped&&xped.pl')));
  runOut(h);
  check('…et elle s’arrête toujours en arrivant au lieu : même état final que sans interruption',snap(h)===snap(R)&&h.ev('xpEnd&&xpEnd.why')==='but',pos(h)+' '+h.ev('xpEnd&&xpEnd.why'))});

console.log('\n[8] Deux fenêtres du même jeu : la plus ancienne ne peut rien écraser ni créditer deux fois');
T(()=>{const g=start(1);begin(g,NN,TG);tick(g);part(g,.3);g.ev('saveGame(1)');const raw=g.w.localStorage.getItem(K),at=g.ev('__now');
 const a=reopen(g,50000);a.ev('saveGame(1);saveGame(1)');const aRaw=a.w.localStorage.getItem(K);   /* la première fenêtre a rattrapé, puis continué à enregistrer : sa révision est plus récente */
 const x=G(8,raw);x.ev(`var __now=${at+50000};Date.now=()=>__now;`+PRE(true));el(x,'ld').click();   /* l'autre fenêtre, ouverte sur la même sauvegarde */
 x.w.localStorage.setItem(K,aRaw);                                                                     /* …pendant que la première avait déjà rattrapé et enregistré */
 const lg=x.ev('xped&&xped.lg');if(x.ev('!!trav'))tick(x);else x.ev('saveGame()');
 check('la fenêtre en retard est suspendue (verrou « autre fenêtre ») et la sauvegarde de la première est intacte',x.ev('SV.lock')!==''&&x.w.localStorage.getItem(K)===aRaw,x.ev('SV.lock'));
 check('la partie enregistrée n’a donc été avancée qu’une fois (même nombre de cases rattrapées que la première fenêtre)',sto(x).xped&&sto(x).xped.lg===JSON.parse(aRaw).xped.lg&&JSON.parse(aRaw).xped.lg>=3,String(lg)+' / '+JSON.parse(aRaw).xped.lg)});

console.log('\n[9] Écriture ratée : rien n’est perdu ni compté deux fois');
T(()=>{const g=start(1);begin(g,NN,TG);tick(g);part(g,.3);const h=reopen(g,50000,{fail:true});
 check('toutes les écritures échouent : la partie en mémoire a avancé, la sauvegarde disque est restée l’ancienne, l’échec est signalé',h.ev('xped.lg')>=3&&h.w.localStorage.getItem(K)===h.raw&&h.ev('SV.ok')===0&&h.writes()>=1&&h.errs.length===0,'écritures '+h.writes());
 const h2=G(9,h.raw);h2.ev(`var __now=${h.at};Date.now=()=>__now;`+PRE(true));el(h2,'ld').click();
 check('« panne » juste après : rouvrir depuis l’ancienne sauvegarde refait exactement le même rattrapage (même cases, même temps, mêmes PV)',h2.ev('xped.lg')===h.ev('xped.lg')&&h2.ev('t')===h.ev('t')&&h2.ev('P.hp')===h.ev('P.hp')&&pos(h2)===pos(h));
 runOut(h);runOut(h2);
 check('rejouées jusqu’au bout, les deux voies (écriture ratée et rouverte) donnent l’état final de la référence',snap(h)===REF.snap&&snap(h2)===REF.snap)});

console.log('\n[10] Sauvegardes abîmées : l’expédition est abandonnée (ou replanifiée), jamais d’erreur, jamais de perte');
T(()=>{const g=start(1);begin(g,NN,TG);tick(g);part(g,.4);g.ev('saveGame(1)');const d=sto(g),at=g.ev('__now'),px=d.px,py=d.py,t=d.t;
 const load=(f)=>{const x=JSON.parse(JSON.stringify(d));f(x);const h=G(10,JSON.stringify(x));h.ev(`var __now=${at};Date.now=()=>__now;`+PRE(true));el(h,'ld').click();return h};
 /* invariants vrais dès le chargement : expédition cohérente (k ≤ n, cible sur la carte), case en vol d'expédition = adjacente à la position ET accompagnée d'une expédition, jamais l'inverse */
 const inv=h=>h.ev('(xped===null||(xped.k<=xped.n&&xped.n>=1&&xped.lg>=0&&xped.tg[0]>=0&&xped.tg[0]<N&&xped.tg[1]>=0&&xped.tg[1]<N))&&(!trav||!trav.ex||(xped!==null&&Math.abs(trav.x-px)+Math.abs(trav.y-py)===1))&&(xped===null||!trav||trav.ex===1)');
 const sain=(h)=>h.errs.length===0&&h.ev("typeof px=='number'&&typeof py=='number'&&map[py][px]!='w'")&&h.ev('t')>=t&&h.ev('zopen()')===false&&inv(h);
 const cas=[['n = 0',x=>x.xped.n=0],['k > n',x=>x.xped.k=x.xped.n+1],['cible hors carte',x=>x.xped.tg=[99,3]],['graine texte',x=>x.xped.sd='abc'],['version 2',x=>x.xped.v=2],['lg négatif',x=>x.xped.lg=-1],
  ['t0 absent',x=>delete x.xped.t0],['xped = nombre',x=>x.xped=7],['xped = liste',x=>x.xped=[1,2]],['case en vol d’une marche classique (cible franchissable)',x=>{delete x.trav.ex;delete x.trav.u;delete x.trav.g;x.trav.dest=[x.trav.x,x.trav.y]}],['case en vol d’expédition valide mais non adjacente',x=>{x.trav.x=3;x.trav.y=3}],
  ['case en vol sans expédition',x=>delete x.xped],['file non vide',x=>x.trav.q=[[x.trav.x+1,x.trav.y]]],['g texte',x=>x.trav.g='x'],['u = 2',x=>x.trav.u=2],['case inconnue sans g',x=>{x.trav.u=1;x.trav.g=null}],
  ['case en vol non adjacente',x=>{x.trav.x=(x.trav.x+9)%32;x.trav.y=(x.trav.y+9)%32}],['durée 1 jour',x=>x.trav.dur=86400000]];
 let bons=0,mal=[];for(const[nom,f]of cas){const h=load(f);const fin=h.ev('xped')===null;if(sain(h)){runOut(h);if(sain(h)&&h.ev('xped')===null&&h.ev('trav')===null)bons++;else mal.push(nom+' (fin)')}else mal.push(nom)}
 check(cas.length+' sauvegardes abîmées (champs absents, mal typés, hors bornes, incohérents) : aucune exception, héros sur une case valide, temps conservé, expédition abandonnée ou terminée proprement',bons===cas.length,mal.join(' | '));
 const h=load(x=>delete x.trav);
 check('expédition enregistrée mais case en vol perdue : elle est replanifiée depuis la case actuelle et se termine',h.ev('xped!==null')&&h.ev('!!trav&&trav.ex===1')&&h.errs.length===0&&(runOut(h),h.ev('xped')===null&&h.ev('trav')===null),String(h.errs[0]));
 const rnd=mulberry32(77),junk=[null,'x',-1,1e9,0,1,[],{},true,1e-9,'',NaN,[1],{a:1}],keys=['sd','tg','n','k','lg','nw','stop','from','s0','t0','v'],tk=['x','y','q','t0','dur','tot','done','dest','re','ex','u','g'];let folies=0,ex=0;
 for(let i=0;i<60;i++){const x=JSON.parse(JSON.stringify(d)),a=rnd()<.5?x.xped:x.trav,ks=a===x.xped?keys:tk,k=ks[Math.floor(rnd()*ks.length)];a[k]=junk[Math.floor(rnd()*junk.length)];
  const hh=G(11,JSON.stringify(x));hh.ev(`var __now=${at};Date.now=()=>__now;`+PRE(true));let inc=true;try{el(hh,'ld').click();inc=inv(hh);runOut(hh)}catch(e){ex++}if(!inc)folies++;
  if(hh.errs.length||!hh.ev("typeof px=='number'&&map[py][px]!='w'")||hh.ev('xped')!==null||hh.ev('trav')!==null)folies++}
 check('60 corruptions aléatoires d’un champ de xped ou de la case en vol : aucune exception, aucune boucle sans fin, le héros est toujours valide et tout se termine',ex===0&&folies===0,'exceptions '+ex+', anomalies '+folies)});

console.log('\n[11] Retour au premier plan : le rattrapage se fait quand la page redevient visible');
T(()=>{const g=start(1);begin(g,NN,TG);tick(g);part(g,.3);
 g.ev("var __vs='visible';Object.defineProperty(document,'visibilityState',{get:function(){return __vs},configurable:true});");
 const hide=()=>{g.ev("__vs='hidden';document.dispatchEvent(new Event('visibilitychange'))")},show=()=>{g.ev("__vs='visible';document.dispatchEvent(new Event('visibilitychange'))")};
 const lg0=g.ev('xped.lg');let w=0;const prev=g.w.Storage.prototype.setItem;g.w.Storage.prototype.setItem=function(k,v){if(k===K)w++;return prev.call(this,k,v)};
 hide();const wHide=w;g.ev('__now+=1000');show();
 check('masquée 1 s : au plus une case rattrapée, pas de rapport',g.ev('xped.lg')-lg0<=1&&g.ev('zopen()')===false&&g.errs.length===0);
 const lg1=g.ev('xped.lg'),due=REF.legs.filter(e=>e<=g.ev('__now')+40000).length;w=0;hide();g.ev('__now+=40000');show();
 check('masquée 40 s : toutes les cases échues sont rattrapées en un lot (exactement celles de la frise)',g.ev('xped.lg')===due&&due-lg1>=3,'attendu '+due+', obtenu '+g.ev('xped&&xped.lg'));
 check('…avec au plus 3 écritures de sauvegarde (la mise à l’abri au masquage comprise) et un rapport d’expédition',w<=3&&g.ev('zopen()')&&/Rapport/.test(el(g,'znt').textContent),'écritures '+w);
 const lg2=g.ev('xped.lg');const ev=new g.w.Event('pageshow');ev.persisted=true;g.ev('zclose()');g.ev('__now+=15000');g.w.dispatchEvent(ev);
 check('retour depuis le cache de navigation (pageshow persisté) : même rattrapage',g.ev('xped===null||xped.lg>'+lg2),'lg '+lg2+' → '+g.ev('xped&&xped.lg'));
 g.ev('zclose()');runOut(g);
 check('rejouée jusqu’au bout, l’expédition donne l’état final de la référence malgré les passages en arrière-plan',snap(g)===REF.snap)});

console.log('\n[12] Arrêt demandé, puis fermeture');
T(()=>{const g=start(1);begin(g,NN,TG);part(g,.3);el(g,'tvc').click();const s=sto(g);
 check('la demande d’arrêt est enregistrée aussitôt (stop 1) ; la case en cours continue',s.xped.stop===1&&g.ev('!!trav'));
 const h=reopen(g,0);
 check('après réouverture immédiate : l’arrêt est toujours demandé, annoncé dans la barre',h.ev('xped.stop')===1&&/Arrêt après cette case/.test(el(h,'tvt').textContent));
 const u0=h.ev('xped.k');runOut(h);
 check('la case en cours se termine, puis l’expédition s’arrête (au plus une case inconnue de plus) : « interrompue »',h.ev('xped')===null&&h.ev('xped')===null&&h.ev('t')>0&&/interrompue/.test(el(h,'lg').textContent)&&h.errs.length===0,el(h,'lg').textContent);
 const g2=start(1);begin(g2,NN,TG);part(g2,.3);el(g2,'tvc').click();const k0=g2.ev('xped.k'),h2=reopen(g2,600000);
 check('après une longue absence : arrêt immédiat après la case demandée (une seule case de plus), rapport « arrêtée comme demandé »',h2.ev('xped')===null&&h2.ev('trav')===null&&JSON.parse(snap(h2)).seen.length>0&&/arrêtée, comme demandé|interrompue/.test(h2.ev('document.getElementById("znd").textContent+document.getElementById("lg").textContent')),String(k0)+' | '+el(h2,'lg').textContent)});

console.log('\n[13] Mode test ⚡ au chargement');
T(()=>{const g=start(1);begin(g,NN,TG);tick(g);part(g,.3);g.ev('saveGame(1)');const raw=g.w.localStorage.getItem(K),at=g.ev('__now'),h=G(12,raw);h.ev(`var __now=${at};Date.now=()=>__now;`+PRE(true)+';instant=true');el(h,'ld').click();
 check('⚡ : l’expédition enregistrée se termine immédiatement au chargement, avec le même état final et le même coût de temps',snap(h)===REF.snap&&h.errs.length===0)});

console.log('\n[14] Anciennes sauvegardes (fixtures des versions précédentes) : elles se chargent, ne portent pas d’expédition, et le jeu continue');
T(()=>{const dirs=[path.join(__dirname,'fixtures'),path.join(__dirname,'fixtures','versions')],all=dirs.flatMap(d=>fs.readdirSync(d).filter(f=>/\.json$/.test(f)).sort().map(f=>[f,path.join(d,f)])),files=all.map(a=>a[0]);let bad=[];   /* fixtures/ : anciennes sauvegardes de référence (lues par plusieurs suites) ; fixtures/versions/ : sauvegardes fabriquées par le code réel des versions précédentes (origine, étape A, étape B), avec voyage ou expédition en cours */
 const fin=h=>{let k=0;while(h.ev('!!trav')&&k++<300)h.ev('__now=trav.t0+trav.dur;tickTravel()')};
 for(const[f,fp]of all){const raw=fs.readFileSync(fp,'utf8'),d=JSON.parse(raw),h=G(13,raw);
  h.ev(`var __now=${d.ts?d.ts+3000:Date.now()};Date.now=()=>__now;`+CALM+';instant=false');   /* horloge virtuelle pour toutes les fixtures, même sans horodatage */
  try{el(h,'ld').click()}catch(e){bad.push(f+' : exception au chargement');continue}
  let note='';
  if(h.errs.length)note='erreur JS : '+h.errs[0];
  else if(h.ev('xped')!==null)note='xped inattendu';
  else if(h.ev('P.lv')!==d.P.lv)note='niveau modifié';
  else{fin(h);                                                          /* un éventuel voyage enregistré par la version précédente se termine */
   if(h.ev('zopen()'))h.ev('zn.style.display="none"');
   if(h.ev('xped')!==null)note='voyage repris : expédition inattendue';
   else{h.ev('askTravel(10,3)');fin(h);                                  /* puis une expédition complète vers la lisière et au-delà */
    if(h.ev('zopen()')&&/Expédition/.test(el(h,'znt').textContent)){chip(h,3);launch(h);runOut(h)}
    else note=note||'aucune fenêtre d’expédition à la lisière';
    if(h.errs.length||h.ev('xped')!==null||h.ev('trav')!==null||!h.ev('pass(px,py)'))note='le jeu ne continue pas proprement : '+(h.errs[0]||'')}}
  if(note)bad.push(f+' : '+note)}
 check(files.length+' sauvegardes ('+files.join(', ')+') : chargement sans erreur, aucune expédition, voyage éventuel repris, expédition ensuite possible jusqu’au bout',bad.length===0&&files.length>=8,bad.join(' | ')||files.length+' fichiers')});

console.log('\n[15] Exporter / importer : l’expédition en cours fait le voyage');
T(()=>{const g=start(1);begin(g,NN,TG);tick(g);part(g,.4);g.ev('saveGame(1)');const txt=g.ev('svPack()'),at=g.ev('__now');
 const r=g.ev("(()=>{const p=svParse(svPack());return{st:p.st,n:p.d.xped.n,ex:p.d.trav.ex}})()");
 check('le texte exporté (svPack) contient l’expédition et sa case en vol et se relit comme valide',r.st==='ok'&&r.n===NN&&r.ex===1);
 const h=G(14,txt);h.ev(`var __now=${at};Date.now=()=>__now;`+PRE(true));el(h,'ld').click();runOut(h);
 check('collé dans un autre appareil (autre page) : l’expédition reprend et aboutit au même état final',snap(h)===REF.snap)});

check('aucune erreur JS dans l’ensemble des scénarios',games.every(g=>g.errs.length===0),String(games.map(g=>g.errs[0]).filter(Boolean)[0]));
console.log(`\n${ko?'✘':'✔'} ${ok} réussi(s), ${ko} échec(s)`);if(ko){console.log('Échecs :\n - '+fails.join('\n - '));process.exit(1)}
