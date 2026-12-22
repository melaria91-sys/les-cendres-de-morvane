'use strict';
/* Étape A (expédition) — déplacement rapide (jsdom, horloge virtuelle, météo neutralisée sauf mention).
   Vérifie : cadence (4 s par case, 2 s sur chemin, ?fast réglable), départ immédiat sans fenêtre, trajet de plusieurs cases (temps de jeu crédité case par case),
   interruption, relecture d'un ancien voyage enregistré avec des cases de 60 s, panneau ouvert non redessiné pour rien, alerte de tempête dans la barre de voyage, textes de quête.
   Depuis l'étape B, une marche ne parcourt que des cases découvertes : ces scénarios déclarent d'abord le terrain exploré (__rv) ; le brouillard, l'expédition et ses coûts sont dans tests/expedition.test.js.
   Usage : node tests/travel.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame}=require('./harness.js'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[],games=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const G=(seed=1,save,extra)=>{const g=loadGame(root,{seed,save,...extra});games.push(g);return g};
const J=(g,code)=>JSON.parse(g.ev('JSON.stringify('+code+')'));
const dom=g=>g.w.document,el=(g,id)=>dom(g).getElementById(id);
const K='morvane_save_v2',sto=g=>JSON.parse(g.w.localStorage.getItem(K));
/* partie neuve + horloge virtuelle + météo neutralisée (ni dégâts ni déviation : seul le temps est mesuré) */
const NEUTRE="instant=false;var __now=1.7e12;Date.now=()=>__now;wxAt=function(){return null}";
const start=(seed=1,extra)=>{const g=G(seed,undefined,extra);g.ev("csStart('g')");g.ev('zclose()');g.ev(NEUTRE);return g};
const T=f=>{try{f()}catch(e){ko++;fails.push('exception : '+String(e&&e.message).slice(0,120));console.log('  ✘ exception dans le scénario → '+String(e&&e.message).slice(0,160))}};   /* chaque scénario est protégé : une exception est un échec, la suite continue */
const step=g=>g.ev('__now+=trav.dur+5;tickTravel()');   /* termine la case en cours */
const finish=g=>{let k=0;while(g.ev('!!trav')&&k++<80)step(g);return k};
console.log('Racine testée :',root);

console.log('\n[1] Cadence : 4 s par case, 2 s sur un chemin');
T(()=>{const g=start(1);
 check('une case dure 4 s ; l’ancienne durée (60 s) n’est gardée que pour relire les anciennes sauvegardes',g.ev('TRAVEL_S')===4&&g.ev('TRAVEL_OLD_S')===60,g.ev('TRAVEL_S')+' / '+g.ev('TRAVEL_OLD_S'));
 const rd=J(g,"(function(){const[sx,sy]=START;for(const[dx,dy]of A4){const u=sx+dx,v=sy+dy;if(RD.has(u+','+v))return[u,v]}return null})()");
 const off=J(g,"(function(){const[sx,sy]=START;for(const[dx,dy]of A4){const u=sx+dx,v=sy+dy;if(pass(u,v)&&!RD.has(u+','+v))return[u,v]}return null})()");
 check('jeu d’essai : le village a une case de chemin voisine et une case hors chemin',!!rd&&!!off);
 g.ev(`go([[${rd[0]},${rd[1]}]])`);const dr=g.ev('trav.dur');g.ev('trav=null');
 g.ev(`go([[${off[0]},${off[1]}]])`);const dn=g.ev('trav.dur');g.ev('trav=null');
 check('une case de chemin dure la moitié (2 s), une case hors chemin 4 s',dr===2000&&dn===4000,dr+' / '+dn);
 const n=g.ev('(pathTo(px+4,py)||[]).length'),exp=g.ev('costOf(pathTo(px+4,py))*TRAVEL_S*1000');g.ev('go(pathTo(px+4,py))');
 check('la durée totale du trajet = somme des cases × 4 s (chemins comptés demi)',n>=3&&g.ev('trav.tot')===exp,n+' cases, '+g.ev('trav.tot')+' vs '+exp)})

console.log('\n[2] Toucher une case : départ immédiat, aucune fenêtre');
T(()=>{const g=start(2),p=g.ev("(function(){const p=pathTo(px+2,py);return p.length+' case'+(p.length>1?'s':'')+', '+fmt(Math.round(costOf(p)*TRAVEL_S))})()");
 g.ev('askTravel(px+2,py)');
 check('toucher une case découverte lance le trajet tout de suite (barre de voyage affichée)',g.ev('!!trav')&&el(g,'tv').style.display==='flex');
 check('…sans ouvrir aucune fenêtre (plus de « Voyager / Partir / Annuler »)',g.ev('zopen()')===false&&el(g,'zn').style.display!=='flex');
 const lg=el(g,'lg').textContent;
 check('le journal annonce le nombre de cases et la durée',lg.includes('En route')&&lg.includes(p),lg+'  (attendu : '+p+')');
 const f=start(3),u=J(f,"(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(pass(x,y)&&!seen.has(x+','+y)&&pathTo(x,y))return[x,y];return null})()");
 f.ev(`askTravel(${u[0]},${u[1]})`);
 check('toucher une case inconnue : la marche part vers la lisière du brouillard, sans fenêtre pendant le trajet (étape B)',f.ev('!!trav')&&f.ev('zopen()')===false&&f.ev('!!xpend')&&!f.ev('!!xped'),JSON.stringify(u))})

console.log('\n[3] Trajet de plusieurs cases : une case à la fois, temps de jeu crédité case par case, aucune fenêtre');
T(()=>{const g=start(4);g.ev('__rv(pathTo(px+4,py))');const t0=g.ev('t'),exp=g.ev('costOf(pathTo(px+4,py))*TRAVEL_S'),s0=g.ev('seen.size');
 g.ev('askTravel(px+4,py)');const dest=g.ev('trav.dest.join()'),pos=[g.ev("px+','+py")],win=[];let k=0;
 while(g.ev('!!trav')&&k++<40){step(g);pos.push(g.ev("px+','+py"));win.push(g.ev('zopen()'))}
 const adj=pos.every((p,i)=>i==0||(Math.abs(p.split(',')[0]-pos[i-1].split(',')[0])+Math.abs(p.split(',')[1]-pos[i-1].split(',')[1]))===1);
 check('chaque arrivée avance d’une seule case, jusqu’à la destination',adj&&pos.length>=4&&pos[pos.length-1]===dest,pos.join(' > '));
 check('aucune fenêtre ne s’ouvre pendant tout le trajet',win.every(w=>w===false));
 check('à l’arrivée : barre de voyage masquée, temps de jeu crédité = durée du trajet (rien de plus, rien de moins)',g.ev('trav')===null&&el(g,'tv').style.display==='none'&&Math.abs(g.ev('t')-t0-exp)<1e-6,'Δt='+(g.ev('t')-t0)+' attendu '+exp);
 check('marcher sur des cases découvertes ne révèle rien de plus (seule une case inconnue entrée en expédition découvre)',g.ev('seen.size')===s0,s0+' → '+g.ev('seen.size'))})

console.log('\n[4] Interrompre le déplacement');
T(()=>{const g=start(5);g.ev('__rv(pathTo(px+4,py))');g.ev('askTravel(px+4,py)');step(g);const ici=g.ev("px+','+py"),t1=g.ev('t');
 g.ev("document.getElementById('tvc').click()");
 check('« Annuler » arrête le héros sur la dernière case atteinte, sans fenêtre, barre masquée',g.ev('trav')===null&&g.ev("px+','+py")===ici&&g.ev('zopen()')===false&&el(g,'tv').style.display==='none');
 check('…le temps de jeu ne compte que la case atteinte (le temps de la case entamée n’est pas crédité)',g.ev('t')===t1&&t1>0,g.ev('t')+' vs '+t1);
 const d=sto(g);
 check('…et c’est enregistré aussitôt : plus de voyage dans la sauvegarde, bonne position',!('trav' in d)&&d.px+','+d.py===ici);
 g.ev('askTravel(px,py+1)');
 check('on peut repartir tout de suite ailleurs',g.ev('!!trav')||g.ev('zopen()')===false)})

console.log('\n[5] Ancien voyage (cases de 60 s) : relu et repris à la vitesse actuelle');
T(()=>{const a=start(6);a.ev('askTravel(px+4,py)');a.ev('saveGame(1)');
 const d=sto(a),n0=d.trav.q.length+1;
 const ancien=JSON.parse(JSON.stringify(d));ancien.trav.dur=60000;ancien.trav.tot=n0*60000;ancien.trav.done=0;ancien.trav.t0=1.7e12-20000;
 const h=G(7,JSON.stringify(ancien));h.w.document.getElementById('ld').click();
 const tv=J(h,'trav');
 check('ancienne sauvegarde chargée : le voyage est repris (même destination, même chemin restant), sans erreur',!!tv&&JSON.stringify(tv.dest)===JSON.stringify(ancien.trav.dest)&&tv.q.length===ancien.trav.q.length&&h.errs.length===0,JSON.stringify(tv));
 check('…durées recalculées à la vitesse actuelle (case en cours et total), la case repart de zéro',h.ev('trav.dur')===h.ev('TRAVEL_S*1000*sc(px,py,trav.x,trav.y)')&&h.ev('trav.tot')===h.ev('costOf([[trav.x,trav.y],...trav.q])*TRAVEL_S*1000')&&h.ev('trav.done')===0);
 check('…le temps de jeu et la position enregistrés ne changent pas',h.ev('t')===ancien.t&&h.ev("px+','+py")===ancien.px+','+ancien.py);
 h.ev('var __now=Date.now();Date.now=()=>__now;wxAt=function(){return null}');finish(h);
 check('…et le voyage se termine en quelques secondes, à destination',h.ev('trav')===null&&h.ev("px+','+py")===ancien.trav.dest.join(','),h.ev("px+','+py"));
 const c=G(8,JSON.stringify(d));c.w.document.getElementById('ld').click();
 check('un voyage enregistré par la version actuelle n’est pas modifié au chargement (durée, total, début de case)',c.ev('trav.dur')===d.trav.dur&&c.ev('trav.tot')===d.trav.tot&&c.ev('trav.t0')===d.trav.t0&&c.ev('trav.done')===d.trav.done);
 const lim=(dur)=>{const x=JSON.parse(JSON.stringify(d));x.trav.dur=dur;x.trav.tot=n0*dur;x.trav.done=0;const g=G(9,JSON.stringify(x));g.w.document.getElementById('ld').click();return g.ev('trav!==null')&&g.errs.length===0};
 check('la limite des anciens voyages est 60 000 ms : 60 000 accepté, 60 001 abandonné sans erreur',lim(60000)===true&&lim(60001)===false)})

console.log('\n[6] Panneau ouvert pendant la marche : pas de redessin inutile');
T(()=>{const g=start(8);
 g.ev("tab='inv';panel()");const n1=dom(g).querySelector('#sh .sl');
 g.ev('hud();hud();hud()');
 check('Sac ouvert : hud() répété ne reconstruit pas le panneau (même nœud : un toucher ne se perd pas)',!!n1&&dom(g).querySelector('#sh .sl')===n1);
 g.ev("add('Pomme ridée','🍎',1);hud()");
 check('…mais un changement de contenu (un objet de plus) le redessine',dom(g).querySelector('#sh .sl')!==n1);
 g.ev("tab='map';panel()");const c1=el(g,'wm');g.ev('hud();hud()');
 check('Carte du monde ouverte : le canevas n’est pas recréé à chaque hud() (pas de clignotement)',!!c1&&el(g,'wm')===c1);
 g.ev("tab='inv';panel()");g.ev('__rv(pathTo(px+4,py))');g.ev('askTravel(px+4,py)');g.ev('panel()');
 const s1=dom(g).querySelector('#sh .sl'),l1=el(g,'phtv')&&el(g,'phtv').textContent;
 g.ev('__now+=Math.max(1000,Math.round(trav.dur*.6));tickTravel()');const l2=el(g,'phtv')&&el(g,'phtv').textContent;
 step(g);
 check('en marchant : le temps restant (🚶) se met à jour en place, le panneau n’est pas reconstruit à chaque case',!!l1&&!!l2&&l1!==l2&&dom(g).querySelector('#sh .sl')===s1,l1+' → '+l2);
 finish(g);
 check('le trajet fini : l’indication 🚶 disparaît du panneau',el(g,'phtv')===null);
 check('aucune erreur JS',g.errs.length===0,String(g.errs[0]))})

console.log('\n[7] Textes de quête : plus de promesse de minutes de marche');
T(()=>{const g=start(9),mauvais=J(g,"QU.filter(q=>/minutes? de marche|heures? de marche/i.test((q.a||'')+(q.c||'')+(q.d||''))).map(q=>q.id)");
 check('aucune quête ne parle encore de « minutes de marche »',mauvais.length===0,mauvais.join());
 const a3=J(g,"QU.find(q=>q.id=='a3').a");
 check('Aldric (a3) prévient toujours que la ferme est loin et conseille des vivres',/loin/.test(a3)&&/vivres/.test(a3),a3)})

console.log('\n[8] Tempête sur le trajet : alerte dans le journal et dans la barre de voyage');
T(()=>{const g=start(10);g.ev("wxAt=function(){return{t:'neige'}}");g.ev('__rv(pathTo(px+3,py))');g.ev('askTravel(px+3,py)');
 check('le journal nomme la tempête',/Tempête de neige/.test(el(g,'lg').textContent),el(g,'lg').textContent);
 g.ev('tickTravel()');const b=el(g,'tvt').textContent;
 check('la barre de voyage affiche ⚠️ et l’icône de la tempête, à côté du temps restant',/Arrivée dans/.test(b)&&b.includes('⚠️')&&b.includes('🌨️'),b);
 finish(g);g.ev('tickTravel()');
 check('trajet fini : plus d’alerte mémorisée',g.ev('trvWx')===''&&g.ev('trav')===null);
 const h=start(11);h.ev('__rv(pathTo(px+3,py))');h.ev('askTravel(px+3,py)');h.ev('tickTravel()');
 check('sans tempête : aucune alerte (ni dans la barre, ni dans le journal)',!el(h,'tvt').textContent.includes('⚠️')&&!/sur le trajet/.test(el(h,'lg').textContent))})

console.log('\n[9] Réglage d’essai ?fast');
T(()=>{const v=s=>G(1,undefined,s?{search:s}:{}).ev('TRAVEL_S'),r=[v(),v('?fast'),v('?fast=6'),v('?x=1&fast=2.5'),v('?notfast')];
 check('sans réglage : 4 s · ?fast : 1 s · ?fast=6 : 6 s · ?x=1&fast=2.5 : 2,5 s · « notfast » ne compte pas',JSON.stringify(r)==='[4,1,6,2.5,4]',JSON.stringify(r))})

console.log('\n[10] Mode test ⚡');
T(()=>{const g=start(12);g.ev('instant=true');const t0=g.ev('t'),exp=g.ev('costOf(pathTo(px+3,py))*TRAVEL_S');g.ev('askTravel(px+3,py)');
 check('⚡ : arrivée immédiate, aucune fenêtre, même coût en temps de jeu que la marche',g.ev('trav')===null&&g.ev('zopen()')===false&&Math.abs(g.ev('t')-t0-exp)<1e-6,'Δt='+(g.ev('t')-t0)+' attendu '+exp)})

console.log('\n[11] Feu de camp : récupération plafonnée et une fois par emplacement');
T(()=>{const g=start(13),pos=J(g,"(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]!='v'&&pass(x,y))return[x,y];return null})()");
 check('jeu d’essai : une case de camp valide hors du village existe',!!pos,JSON.stringify(pos));
 if(pos){
  g.ev(`px=${pos[0]};py=${pos[1]};P.hp=Math.floor(P.hpm*.2);camped.clear();camp();Math.random=()=>.75`);
  check('le feu annonce le plafond de PV et la récupération unique, sans réduction des PV',/une seule récupération/i.test(el(g,'znd').textContent)&&/50 %/.test(el(g,'znd').textContent)&&/ne réduit jamais/.test(el(g,'znd').textContent));
  const cap=g.ev('Math.floor(P.hpm/2)');
  el(g,'zno').querySelector('button').click();
  check('dormir au camp soigne jusqu’à 50 % au plus, sans dépasser le plafond',g.ev('P.hp===Math.floor(P.hpm/2)&&camped.has(px+\",\"+py)'),g.ev('P.hp+\" / \"+P.hpm'));
  g.ev('camped.clear();P.hp=Math.floor(P.hpm/2)+4;camp()');
  el(g,'zno').querySelector('button').click();
  check('dormir ne réduit jamais des PV déjà supérieurs à 50 %',g.ev('P.hp===Math.floor(P.hpm/2)+4'),g.ev('P.hp+\" / \"+P.hpm'));
  g.ev(`P.hp=${cap}-10;camped.clear();camp()`);
  [...el(g,'zno').querySelectorAll('button')].find(b=>/Veillée/.test(b.textContent)).click();
  check('la veillée applique le même plafond à son soin, sans dépasser 50 %',g.ev('P.hp===Math.floor(P.hpm/2)&&camped.has(px+\",\"+py)'),g.ev('P.hp+\" / \"+P.hpm'));
  g.ev('camp()');
  check('une seconde récupération sur le même emplacement est bloquée',/braises de ton feu sont froides/.test(el(g,'znd').textContent)&&![...el(g,'zno').querySelectorAll('button')].some(b=>/Dormir|Veillée/.test(b.textContent)));
 }
})

check('aucune erreur JS dans l’ensemble des scénarios',games.every(g=>g.errs.length===0),String(games.map(g=>g.errs[0]).filter(Boolean)[0]));
console.log(`\n${ko?'✘':'✔'} ${ok} réussi(s), ${ko} échec(s)`);if(ko){console.log('Échecs :\n - '+fails.join('\n - '));process.exit(1)}
