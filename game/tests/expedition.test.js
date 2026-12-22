'use strict';
/* Étape B (expédition dans le brouillard) — jsdom, horloge virtuelle, météo neutralisée sauf mention.
   Vérifie : aucune fuite du terrain inconnu (planificateur et message d'eau), marche vers la lisière sans rien révéler, fenêtre d'expédition (puces mises à jour en place), coût d'une case inconnue (120 s au registre, 4 s / 2 s
   sur une case découverte), révélation progressive (une case à la fois, disque de rayon 2, rien à l'avance), horloge de jeu fluide et jamais en arrière, interruption en fin de case, case inconnue infranchissable,
   garde-fous (carte, combat, vent, pause pendant un combat), sauvegarde (aucune case d'expédition en vol enregistrée, anciens voyages coupés à la lisière), mode test ⚡, torche et anneau (rendu sans erreur,
   mouvement réduit) et un essai de charge reproductible (expéditions aléatoires : temps, position, fin).
   Usage : node tests/expedition.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame,mulberry32}=require('./harness.js'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[],games=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const T=f=>{try{f()}catch(e){ko++;fails.push('exception : '+String(e&&e.message).slice(0,120));console.log('  ✘ exception dans le scénario → '+String(e&&e.stack||e).slice(0,300))}};   /* un scénario qui lève une exception compte pour un échec */
const G=(seed=1,save,extra)=>{const g=loadGame(root,{seed,save,...extra});games.push(g);return g};
const J=(g,code)=>JSON.parse(g.ev('JSON.stringify('+code+')'));
const dom=g=>g.w.document,el=(g,id)=>dom(g).getElementById(id);
const K='morvane_save_v2',sto=g=>JSON.parse(g.w.localStorage.getItem(K));
const NEUTRE="instant=false;var __now=1.7e12;Date.now=()=>__now;wxAt=function(){return null};P.hp=P.hpm=99999";
const start=(seed=1,extra)=>{const g=G(seed,undefined,extra);g.ev("csStart('g')");g.ev('zclose()');g.ev(NEUTRE);return g};
const tick=g=>g.ev('__now=trav.t0+trav.dur;tickTravel()');                  /* termine la case en cours (étape C : chaque case commence exactement où la précédente finit, l'heure se pose donc en valeur absolue) */
const finish=g=>{let k=0;while(g.ev('!!trav')&&k++<200)tick(g);return k};
const pos=g=>g.ev("px+','+py");
const sheetOpen=g=>g.ev('zopen()')&&/Expédition/.test(el(g,'znt').textContent);
const prepOpen=g=>g.ev('zopen()')&&/Préparer le trajet/.test(el(g,'znt').textContent);
const approach=g=>[...el(g,'zno').children].find(b=>/Aller à la lisière/.test(b.textContent)).click();
const chip=(g,n)=>el(g,'znd').querySelector(`[data-n="${n}"]`).click();
const launch=g=>[...el(g,'zno').children].find(b=>/Explorer/.test(b.textContent)).click();
/* amène le héros à la lisière (5,3) en touchant une case inconnue à l'est, puis choisit n et lance */
const toEdge=(g,x=10,y=3)=>{g.ev(`askTravel(${x},${y})`);if(prepOpen(g))approach(g);finish(g)};
const expedition=(g,n,x=10,y=3)=>{toEdge(g,x,y);chip(g,n);launch(g)};
console.log('Racine testée :',root);

console.log('\n[1] Aucune fuite du terrain inconnu');
T(()=>{const g=start(1);
 const base=J(g,'pathTo(10,3,2)');
 g.ev("var __map0=JSON.stringify(map);var __unk=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!seen.has(x+','+y))__unk.push([x,y])");
 g.ev("var __rest=()=>JSON.parse(__map0).forEach((r,y)=>r.forEach((c,x)=>map[y][x]=c))");
 g.ev("__unk.forEach(([x,y])=>map[y][x]='w')");const eau=J(g,'pathTo(10,3,2)'),reel=J(g,'pathTo(10,3)');   /* tout l'inconnu devient de l'eau */
 g.ev("__rest();__unk.forEach(([x,y])=>map[y][x]='c')");const terre=J(g,'pathTo(10,3,2)');                    /* tout l'inconnu devient de la terre */
 g.ev("__rest()");
 check('le planificateur du brouillard donne le même trajet que le terrain caché soit de l’eau ou de la terre (il ne lit pas les cases inconnues)',JSON.stringify(base)===JSON.stringify(eau)&&JSON.stringify(base)===JSON.stringify(terre)&&base.length>=5,JSON.stringify([base.length,eau.length,terre.length]));
 check('…alors que le trajet sur le terrain réel, lui, changerait (le test sait détecter une fuite)',reel===null||JSON.stringify(reel)!==JSON.stringify(base),JSON.stringify(reel));
 const w=J(g,"(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='w'&&!seen.has(x+','+y)&&pathTo(x,y,2))return[x,y];return null})()");
 g.ev('log(\'\')');g.ev(`askTravel(${w[0]},${w[1]})`);
 check('toucher une case d’eau inconnue ne répond pas « eau » : le joueur ne sait pas encore ce qu’il y a',!/eau/i.test(el(g,'lg').textContent)&&(prepOpen(g)||g.ev('!!trav')||sheetOpen(g)),el(g,'lg').textContent);
 g.ev('trav=null;xpend=null;zn.style.display="none";$("tv").style.display="none"');
 g.ev(`seen.add('${w[0]},${w[1]}')`);g.ev('log(\'\')');g.ev(`askTravel(${w[0]},${w[1]})`);
 check('…alors qu’une case d’eau DÉCOUVERTE répond toujours « Tu ne peux pas marcher sur l’eau »',/eau/i.test(el(g,'lg').textContent)&&g.ev('!trav'),el(g,'lg').textContent)});

console.log('\n[2] Marche vers la lisière : rien n’est révélé, la fenêtre s’ouvre à la frontière');
T(()=>{const g=start(2),s0=g.ev('seen.size');g.ev('askTravel(10,3)');
 check('avant tout déplacement, la préparation distingue position, cap, risques connus, budget et retour sans révéler le terrain caché',prepOpen(g)&&/Position :/.test(el(g,'znd').textContent)&&/case inconnue — cap est/.test(el(g,'znd').textContent)&&/Forêt|Champs de cendre/.test(el(g,'znd').textContent)&&/Retour :/.test(el(g,'znd').textContent)&&/Défaite :/.test(el(g,'znd').textContent)&&g.ev('!trav')&&g.ev('xpend')===null,el(g,'znd').textContent);
 approach(g);
 check('confirmer l’approche enregistre la destination puis lance la marche vers la lisière',g.ev('!!trav')&&g.ev('!trav.ex')&&g.ev('!!xpend')&&/lisière/.test(el(g,'lg').textContent),el(g,'lg').textContent);
 let steady=true,k=0;while(g.ev('!!trav')&&k++<20){tick(g);if(g.ev('seen.size')!==s0)steady=false}
 check('marcher sur des cases découvertes ne révèle aucune case (seen inchangé), même à l’arrivée à la lisière',steady&&g.ev('seen.size')===s0);
 check('à la lisière : la marche est finie, la fenêtre « Expédition » est ouverte, cap à l’est',g.ev('trav')===null&&sheetOpen(g)&&/Cap : est/.test(el(g,'znd').textContent)&&pos(g)==='5,3',pos(g)+' | '+el(g,'znd').textContent.slice(0,60));
 check('…la cible n’est plus « en attente » et aucune expédition n’a commencé',g.ev('xpend')===null&&g.ev('xped')===null);
 const t0=g.ev('t');[...el(g,'zno').children].find(b=>b.textContent==='Annuler').click();
 check('« Annuler » ferme la fenêtre sans rien lancer ni coûter de temps',g.ev('zopen()')===false&&g.ev('xped')===null&&g.ev('trav')===null&&g.ev('t')===t0&&g.ev('seen.size')===s0);
 const h=start(3);h.ev('px=5;py=3;vx=5;vy=3;lastB=map[3][5]');h.ev('askTravel(9,3)');
 check('déjà à la lisière : toucher l’inconnu ouvre la fenêtre tout de suite (aucune marche)',sheetOpen(h)&&h.ev('trav')===null);
 const r=start(4);r.ev('askTravel(10,3)');r.ev("document.getElementById('tvc').click()");
 check('« Annuler » pendant la marche vers la lisière : arrêt immédiat, et la fenêtre ne s’ouvrira pas à la place',r.ev('trav')===null&&r.ev('xpend')===null&&r.ev('zopen()')===false&&el(r,'tv').style.display==='none')});

console.log('\n[3] Fenêtre d’expédition : puces 1·3·5·10, coût annoncé, mise à jour en place');
T(()=>{const g=start(5);toEdge(g);
 const bt=[...el(g,'znd').querySelectorAll('[data-n]')],on=()=>[...el(g,'znd').querySelectorAll('[data-n]')].filter(b=>b.classList.contains('on')).map(b=>b.dataset.n).join();
 check('quatre puces : 1, 3, 5, 10 (cibles tactiles) ; 3 est choisi au départ',bt.map(b=>b.dataset.n).join()==='1,3,5,10'&&on()==='3'&&el(g,'znd').querySelector('[data-n="3"]').getAttribute('aria-pressed')==='true');
 check('le coût annoncé : 3 cases inconnues · 6 min de temps de jeu',/3 cases inconnues/.test(el(g,'exl').textContent)&&/6 min/.test(el(g,'exl').textContent),el(g,'exl').textContent);
 const kids=[...el(g,'zno').children];chip(g,10);
 check('puce 10 : 10 cases inconnues · 20 min, seule cette puce est active',/10 cases inconnues/.test(el(g,'exl').textContent)&&/20 min/.test(el(g,'exl').textContent)&&on()==='10');
 chip(g,1);
 check('puce 1 : singulier (1 case inconnue · 2 min)',/\b1 case inconnue\b/.test(el(g,'exl').textContent)&&/2 min/.test(el(g,'exl').textContent)&&on()==='1',el(g,'exl').textContent);
 check('les puces et les boutons sont mis à jour en place (pas reconstruits : le garde-fou tactile n’avale pas les touchers rapides)',[...el(g,'zno').children].every((b,i)=>b===kids[i])&&[...el(g,'znd').querySelectorAll('[data-n]')].every((b,i)=>b===bt[i]));
 chip(g,5);launch(g);
 check('« Explorer » lance une expédition avec le nombre choisi, la fenêtre se ferme, la barre de voyage est affichée à jour',g.ev('xped.n')===5&&g.ev('zopen()')===false&&el(g,'tv').style.display==='flex'&&/Expédition 1\/5/.test(el(g,'tvt').textContent)&&el(g,'tvc').textContent==='Arrêter',el(g,'tvt').textContent)});

console.log('\n[4] Coût et révélation progressive : une case à la fois, rien à l’avance');
T(()=>{const g=start(6);expedition(g,5);const t0=g.ev('t'),s0=g.ev('seen.size'),rec=[];let steady=true,k=0;
 while(g.ev('!!trav')&&k++<60){const L=J(g,'({u:trav.u,g:trav.g,dur:trav.dur,x:trav.x,y:trav.y})'),tb=g.ev('t'),sn=J(g,'[...seen]'),sz=sn.length;
  g.ev('__now=trav.t0+Math.round(trav.dur*.5);tickTravel()');if(g.ev('seen.size')!==sz||!g.ev('!!trav'))steady=false;   /* à mi-case : rien de révélé, la case n’est pas encore atteinte */
  g.ev('__now=trav.t0+Math.round(trav.dur*.99);tickTravel()');if(g.ev('seen.size')!==sz||g.ev('t')!==tb)steady=false;   /* juste avant l’arrivée : toujours rien */
  g.ev('__now=trav.t0+trav.dur;tickTravel()');
  const nw=J(g,'[...seen]').filter(c=>!sn.includes(c)),P_=J(g,'[px,py]');rec.push({...L,dt:g.ev('t')-tb,nw,at:P_,arr:P_[0]===L.x&&P_[1]===L.y})}
 const unk=rec.filter(r=>r.u),kn=rec.filter(r=>!r.u);
 check('chaque case inconnue coûte exactement 120 s de jeu, dure 8 s à l’écran et est créditée à l’arrivée seulement',unk.length>=1&&unk.every(r=>r.g===120&&r.dt===120&&r.dur===8000),JSON.stringify(unk.map(r=>[r.g,r.dt,r.dur])));
 check('chaque case déjà découverte coûte sa durée de marche (4 s, 2 s sur chemin), jamais 120 s',kn.length>=1&&kn.every(r=>(r.dt===4||r.dt===2)&&r.g===null),JSON.stringify(kn.map(r=>r.dt)));
 check('rien n’est révélé avant l’arrivée (ni à mi-case, ni juste avant) : la découverte avance case par case',steady);
 check('à chaque case inconnue atteinte : un disque de rayon 2 est révélé, et rien au-delà',unk.every(r=>r.nw.length>0&&r.nw.every(c=>{const[a,b]=c.split(',').map(Number);return Math.hypot(a-r.at[0],b-r.at[1])<=2.3+1e-9})&&J(g,`(function(){const o=[];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const a=${r.at[0]}+dx,b=${r.at[1]}+dy;if(a>=0&&b>=0&&a<N&&b<N&&Math.hypot(dx,dy)<=2.3&&!seen.has(a+','+b))o.push([a,b])}return o})()`).length===0));
 check('une case déjà découverte ne révèle rien (seule une case inconnue entrée découvre)',kn.every(r=>r.nw.length===0));
 check('le temps de jeu total = 120 s × cases inconnues + durée des cases découvertes',g.ev('t')-t0===unk.length*120+kn.reduce((a,r)=>a+r.dt,0),'Δt='+(g.ev('t')-t0));
 check('fin : plus d’expédition ni de voyage, barre masquée, bouton remis à « Annuler », jamais plus de 5 cases inconnues',g.ev('xped')===null&&g.ev('trav')===null&&el(g,'tv').style.display==='none'&&el(g,'tvc').textContent==='Annuler'&&unk.length<=5);
 const m=el(g,'lg').textContent,nk=+(/(\d+) cases? inconnues? explorées?/.exec(m)||[])[1],nr=+(/(\d+) cases? révélées?/.exec(m)||[])[1];
 check('le bilan du journal donne les vrais chiffres (cases inconnues, cases révélées, temps de jeu)',nk===unk.length&&nr===g.ev('seen.size')-s0&&/de temps de jeu/.test(m),m)});

console.log('\n[5] Budget : n cases inconnues explorées, puis arrêt ; on peut enchaîner');
T(()=>{const g=start(7);expedition(g,1,10,3);finish(g);
 check('avec 1 case : le héros s’arrête sur la première case inconnue, expédition terminée',pos(g)==='6,3'&&g.ev('xped')===null&&/Expédition terminée/.test(el(g,'lg').textContent)&&/1 case inconnue explorée/.test(el(g,'lg').textContent),pos(g)+' | '+el(g,'lg').textContent);
 g.ev('askTravel(10,3)');
 check('retoucher la même cible : marche sur les cases désormais découvertes, puis la fenêtre se rouvre à la nouvelle lisière',g.ev('!!trav')&&g.ev('!trav.ex')&&(finish(g),sheetOpen(g)),pos(g));
 chip(g,10);launch(g);finish(g);
 check('…et l’expédition suivante va jusqu’à la cible (ou son budget) sans s’arrêter en route',/Tu atteins ta destination|Expédition terminée/.test(el(g,'lg').textContent)&&g.ev('xped')===null)});

T(()=>{const run=(sd,n,x,y)=>{const g=start(sd);toEdge(g,x,y);chip(g,n);launch(g);let q=0,bad=0;while(g.ev('!!trav')&&q++<300){tick(g);if(!g.ev('pass(px,py)'))bad++}return{g,bad,e:J(g,'xpEnd'),q}};
 const A=run(7,10,9,3);
 check('destination INCONNUE atteinte avant la fin du budget : l’expédition ne s’arrête pas, elle continue dans le même cap jusqu’aux 10 cases demandées (fin « budget »)',A.e&&A.e.why==='n'&&A.e.k===10&&A.g.ev('xped')===null&&/10 cases inconnues explorées/.test(el(A.g,'lg').textContent),JSON.stringify(A.e));
 check('…elle a dépassé la cible touchée (9,3) en gardant le cap (est), sans jamais marcher sur une case infranchissable',A.g.ev('px')>9&&A.bad===0,pos(A.g)+' bad '+A.bad);
 const B=run(9,10,8,8);
 check('cap en diagonale (cible inconnue au sud-est) : mêmes garanties, elle va au bout des 10 cases',B.e&&B.e.why==='n'&&B.e.k===10&&B.bad===0&&B.g.ev('px')>=8&&B.g.ev('py')>=8,JSON.stringify(B.e)+' '+pos(B.g));
 const C3=run(11,3,9,3);
 check('budget de 3 cases : 3 cases inconnues exactement, 3 × 120 s de temps de jeu inconnu + la marche (4 s par case découverte)',C3.e&&C3.e.why==='n'&&C3.e.k===3&&C3.e.dt>=360&&C3.e.dt<360+C3.q*4+1,JSON.stringify(C3.e))});

console.log('\n[6] Horloge de jeu : fluide, jamais en arrière, sans saut à l’arrivée');
T(()=>{const g=start(8);expedition(g,3);const c0=g.ev('gameNow()'),t0=g.ev('t'),vals=[];
 for(const f of[0,.25,.5,.75,.99]){g.ev(`__now=trav.t0+Math.round(trav.dur*${f});tickTravel()`);vals.push(g.ev('gameNow()')-21600-t0)}
 check('pendant une case inconnue l’horloge avance en douceur de 0 à 120 s (0, 30, 60, 90, 119 s)',vals.every((v,i)=>i==0||v>=vals[i-1])&&Math.abs(vals[2]-60)<.5&&vals[4]>118&&vals[4]<120,vals.map(v=>v.toFixed(1)).join(' · '));
 g.ev('__now=trav.t0+trav.dur;');const avant=g.ev('gameNow()');g.ev('tickTravel()');const apres=g.ev('gameNow()');
 check('à l’arrivée : pas de saut (l’horloge d’avant et d’après sont égales) et t a gagné exactement 120 s',Math.abs(apres-avant)<1e-6&&g.ev('t')===t0+120,avant+' → '+apres);
 check('la météo et l’horloge partagent la même heure de jeu (gt() = gameNow())',g.ev('gt()===gameNow()')&&/Jour 1 · 0[6-9]:/.test(g.ev("clock(),$('ck').textContent")));
 let prev=g.ev('gameNow()'),back=0,k=0;while(g.ev('!!trav')&&k++<100){const f=[.3,.6,1][k%3];g.ev(`__now=trav.t0+Math.round(trav.dur*${f})+1;tickTravel()`);const c=g.ev('gameNow()');if(c<prev-1e-9)back++;prev=c}
 check('tout au long de l’expédition l’horloge ne recule jamais',back===0&&g.ev('xped')===null,'reculs : '+back)});

console.log('\n[7] Interrompre : la case en cours se termine, puis arrêt (l’horloge ne recule pas)');
T(()=>{const g=start(9);expedition(g,5);const t0=g.ev('t');g.ev('__now=trav.t0+Math.round(trav.dur*.3);tickTravel()');const c1=g.ev('gameNow()');
 el(g,'tvc').click();g.ev('tickTravel()');const c2=g.ev('gameNow()');
 check('« Arrêter » ne coupe pas la case : elle continue, l’arrêt est annoncé, l’horloge ne recule pas',g.ev('!!trav')&&g.ev('xped.stop')===1&&/Arrêt après cette case/.test(el(g,'tvt').textContent)&&c2>=c1-1e-9,el(g,'tvt').textContent);
 el(g,'tvc').click();
 check('un second toucher ne change rien (pas de double arrêt)',g.ev('!!trav')&&g.ev('xped.stop')===1);
 tick(g);
 check('la case en cours est terminée et créditée (120 s), le héros s’y trouve, puis plus aucun voyage',g.ev('t')===t0+120&&pos(g)==='6,3'&&g.ev('trav')===null&&g.ev('xped')===null&&el(g,'tv').style.display==='none',pos(g)+' t+'+(g.ev('t')-t0));
 check('le bilan dit « interrompue » et compte 1 case inconnue',/Expédition interrompue/.test(el(g,'lg').textContent)&&/1 case inconnue explorée/.test(el(g,'lg').textContent),el(g,'lg').textContent);
 const h=start(10);expedition(h,5);tick(h);h.ev('trav.u'); // case suivante : déjà découverte
 el(h,'tvc').click();tick(h);
 check('l’arrêt demandé pendant une case découverte vaut aussi : la case se termine puis arrêt',h.ev('xped')===null&&h.ev('trav')===null&&/Expédition interrompue/.test(el(h,'lg').textContent))});

console.log('\n[8] Case inconnue infranchissable : elle seule est révélée, jamais traversée, la route est recalculée');
T(()=>{const g=start(11);toEdge(g,9,3);g.ev("map[3][6]='w'");const s0=g.ev('seen.size');chip(g,3);launch(g);
 check('l’obstacle devant est révélé (lui seul : une case de plus), sans coût de temps ni de case',g.ev("seen.has('6,3')")&&g.ev('seen.size')===s0+1&&g.ev('t')===J(g,'xped.t0')&&/obstacle/i.test(el(g,'lg').textContent),g.ev('seen.size')+' vs '+s0);
 check('la route est recalculée : la première case suivante n’est pas l’obstacle',g.ev('trav!==null')&&!(g.ev('trav.x')===6&&g.ev('trav.y')===3),g.ev('trav&&trav.x+","+trav.y'));
 let bad=0,k=0;while(g.ev('!!trav')&&k++<80){tick(g);if(!g.ev('pass(px,py)'))bad++}
 check('le héros ne se retrouve jamais sur une case infranchissable pendant toute l’expédition',bad===0&&g.ev('xped')===null);
 const h=start(12);toEdge(h,6,3);h.ev("map[3][6]='w'");chip(h,3);launch(h);
 check('cible = case d’eau inconnue : elle est révélée (sans coût), le héros n’y entre pas et l’expédition ne s’arrête PAS : elle repart vers une autre case inconnue (cap)',h.ev("seen.has('6,3')")&&h.ev('xped')!==null&&h.ev('trav')!==null&&pos(h)==='5,3'&&!(h.ev('trav.x')===6&&h.ev('trav.y')===3)&&h.ev('xped.tg.join()')!=='6,3'&&h.ev('t')===J(h,'xped.t0'),el(h,'lg').textContent);
 let on=0,q=0;while(h.ev('!!trav')&&q++<200){tick(h);if(pos(h)==='6,3')on++}const xe=J(h,'xpEnd');
 check('…puis elle va au bout des 3 cases choisies (fin « budget »), sans jamais entrer dans l’eau',on===0&&xe&&xe.why==='n'&&xe.k===3&&h.ev('xped')===null,JSON.stringify(xe))});
T(()=>{const g=start(13);toEdge(g,9,3);g.ev("(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!seen.has(x+','+y))map[y][x]='w'})()");   /* tout l'inconnu est de l'eau */
 chip(g,3);launch(g);const t0=J(g,'xped.t0');let q=0,bad=0;while(g.ev('!!trav')&&q++<800){tick(g);if(!g.ev('pass(px,py)'))bad++}const xe=J(g,'xpEnd');
 check('seul arrêt inévitable : tout l’inconnu accessible est de l’eau → le héros fait le tour du connu (jamais dans l’eau), puis s’arrête avec un message clair',xe&&xe.why==='bloque'&&g.ev('xped')===null&&!g.ev('trav')&&bad===0&&/ne peux plus avancer/.test(el(g,'lg').textContent),JSON.stringify(xe)+' | '+el(g,'lg').textContent);
 check('…sans avoir entré aucune case inconnue (0 case, aucun coût de 120 s : seulement les 4 s par case marchée), toute la lisière est révélée',xe&&xe.k===0&&g.ev('t')-t0<q*4+1&&g.ev("(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(seen.has(x+','+y)&&pass(x,y))for(const[a,b]of A4)if(pass(x+a,y+b)&&!seen.has((x+a)+','+(y+b)))return false;return true})()"),JSON.stringify(xe)+' · Δt '+(g.ev('t')-t0))});

T(()=>{const g=start(15);toEdge(g,9,3);
 g.ev("var __map0=JSON.stringify(map),__unk=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!seen.has(x+','+y))__unk.push([x,y]);var __rest=()=>JSON.parse(__map0).forEach((r,y)=>r.forEach((c,x)=>{map[y][x]=c}))");
 const aim=()=>J(g,"(function(){xped={tg:[5,3],from:[3,3],pl:0};const r=exAim();return[r,xped.tg]})()");
 const a0=aim();g.ev("__unk.forEach(([x,y])=>{map[y][x]='w'})");const a1=aim();g.ev("__rest();__unk.forEach(([x,y])=>{map[y][x]='c'})");const a2=aim();g.ev('__rest()');
 check('cap : le choix de la nouvelle cible ne lit jamais le terrain caché (même cible que tout l’inconnu soit de l’eau, de la terre ou le vrai terrain)',a0[0]===true&&JSON.stringify(a0)===JSON.stringify(a1)&&JSON.stringify(a0)===JSON.stringify(a2),JSON.stringify([a0,a1,a2]))});

console.log('\n[9] Garde-fous : carte, combat, vent, pause pendant un combat');
T(()=>{const g=start(13);expedition(g,5);const k0=g.ev('xped.k');
 g.ev('log(\'\')');g.ev('askTravel(2,2)');
 check('pendant une expédition, toucher la carte ne lance rien : message clair, expédition intacte',/Expédition en cours/.test(el(g,'lg').textContent)&&g.ev('xped.k')===k0&&g.ev('xped.tg.join()')==='10,3');
 g.ev("document.getElementById('co').click()");
 check('le bouton ⚔️ est refusé pendant une expédition (aucune fenêtre, aucun combat)',g.ev('zopen()')===false&&g.ev('C')===null&&/Arrête ton expédition/.test(el(g,'lg').textContent));
 g.ev("document.getElementById('re').click()");
 check('on ne campe pas non plus en pleine expédition',g.ev('zopen()')===false&&/camper/.test(el(g,'lg').textContent));
 const t0=g.ev('trav.t0');g.ev('__now=trav.t0+2000;tickTravel()');g.ev('C={};tickTravel()');g.ev('__now+=50000;tickTravel();tickTravel()');
 check('pendant un combat la case d’expédition attend (pas d’arrivée, pas de temps gagné)',g.ev('!!trav')&&g.ev('t')===J(g,'xped.t0')&&pos(g)==='5,3');
 g.ev('C=null;tickTravel()');
 check('…et reprend là où elle en était (la pause n’est pas comptée dans la case)',g.ev('trav.t0')===t0+50000&&g.ev('!!trav')&&pos(g)==='5,3',g.ev('trav.t0')+' vs '+(t0+50000));
 const v=start(14);expedition(v,5);v.ev("wxAt=function(){return{t:'vent'}};Math.random=function(){return 0}");tick(v);
 check('pas de déviation du vent pendant une expédition (tempête de vent forcée) : la case suivante est exactement celle du planificateur',v.ev('trav.re')===false&&v.ev('JSON.stringify([trav.x,trav.y])===JSON.stringify(pathTo(xped.tg[0],xped.tg[1],2)[0])')&&!/déporté/.test(el(v,'lg').textContent),el(v,'lg').textContent);
 const w=start(15);w.ev("wxAt=function(){return{t:'vent'}};Math.random=function(){return 0}");w.ev('askTravel(10,3)');if(prepOpen(w))approach(w);
 check('en marche classique, une déviation du vent ne mène jamais sur une case inconnue',w.ev('!!trav')&&w.ev("seen.has(trav.x+','+trav.y)"),w.ev('trav&&trav.x+","+trav.y'))});

console.log('\n[10] Sauvegarde : l’expédition et sa case en vol sont enregistrées ; anciens voyages coupés à la lisière');
T(()=>{const g=start(16);expedition(g,5);tick(g);g.ev('__now=trav.t0+Math.round(trav.dur*.4);tickTravel()');g.ev('saveGame(1)');const d=sto(g),tN=g.ev('t'),at=pos(g);
 check('en pleine expédition la sauvegarde contient l’expédition (xped) et sa case en vol (trav marquée ex), position et temps de la dernière case atteinte',!!d.xped&&d.xped.v===1&&d.xped.n===5&&!!d.trav&&d.trav.ex===1&&d.px+','+d.py===at&&d.t===tN&&d.seen.includes(at)&&!('pz' in d.xped),JSON.stringify(d.xped));
 const h=G(17,JSON.stringify(d));h.ev('var __now='+g.ev('__now')+';Date.now=()=>__now');el(h,'ld').click();
 check('fermer puis rouvrir aussitôt : l’expédition continue (même case en vol, même temps de jeu, barre affichée), aucune fenêtre, aucune erreur (le détail de la reprise : tests/resume.test.js)',h.ev('xped!==null')&&h.ev('!!trav&&trav.ex===1')&&pos(h)===at&&h.ev('t')===tN&&el(h,'tv').style.display==='flex'&&h.ev('zopen()')===false&&h.errs.length===0);
 check('le format de sauvegarde reste en version 3 (champs facultatifs ajoutés) ; la cible en attente (xpend) n’est jamais enregistrée',h.ev('SAVE_VER')===3&&!/xpend/.test(g.w.localStorage.getItem(K)));
 // ancien voyage de l'étape A qui traversait le brouillard
 const a=start(18);a.ev('askTravel(px+2,py)');a.ev('saveGame(1)');const e=sto(a);   /* (4,3) et (5,3) sont déjà découverts au départ ; (6,3) et plus loin sont inconnus */
 const mk=(f)=>{const x=JSON.parse(JSON.stringify(e));f(x);const r=G(19,JSON.stringify(x));el(r,'ld').click();return r};
 const cut=mk(x=>{x.trav.q=[[5,3],[6,3],[7,3]];x.trav.dest=[7,3];x.trav.tot=x.trav.dur*4});
 check('un voyage enregistré qui entrait dans le brouillard est coupé avant la première case inconnue (destination ramenée à la lisière)',cut.ev('trav!==null')&&JSON.stringify(cut.ev('trav.dest'))==='[5,3]'&&cut.ev('trav.q.length')===1&&cut.errs.length===0,JSON.stringify(cut.ev('trav&&{q:trav.q,dest:trav.dest,tot:trav.tot}')));
 const none=mk(x=>{x.trav.x=8;x.trav.y=3;x.trav.q=[[9,3]];x.trav.dest=[9,3];x.trav.tot=x.trav.dur*2});
 check('…et s’il entrait déjà dans l’inconnu, il est abandonné (le héros reste sur sa dernière case)',none.ev('trav')===null&&none.errs.length===0);
 check('(contrôle) un voyage entièrement découvert n’est pas modifié au chargement',a.ev('!!trav')&&(()=>{const r=G(20,JSON.stringify(e));el(r,'ld').click();return r.ev('trav.dur')===e.trav.dur&&r.ev('trav.tot')===e.trav.tot&&r.ev('trav.q.length')===e.trav.q.length})())});

console.log('\n[11] Mode test ⚡ : le brouillard se traverse comme avant');
T(()=>{const g=start(21),s0=g.ev('seen.size'),exp=g.ev('costOf(pathTo(10,3))*TRAVEL_S'),t0=g.ev('t');g.ev('instant=true');g.ev('askTravel(10,3)');
 check('⚡ : arrivée immédiate à la case touchée, aucune fenêtre, révélation à chaque arrivée (comme avant)',pos(g)==='10,3'&&g.ev('trav')===null&&g.ev('zopen()')===false&&g.ev('seen.size')>s0+10&&g.ev('xped')===null);
 check('…et le temps de jeu avance de la durée de marche (aucune case à 120 s en mode test)',Math.abs(g.ev('t')-t0-exp)<1e-6,'Δt='+(g.ev('t')-t0)+' attendu '+exp);
 const h=start(22);h.ev('askTravel(10,3)');if(prepOpen(h))approach(h);h.ev('$("tm").onclick()');   /* le bouton ⏱️/⚡ pendant une marche : elle se termine tout de suite */
 check('activer ⚡ en pleine marche vers la lisière la termine immédiatement',h.ev('trav')===null);
 const e=start(26);expedition(e,5);const te=e.ev('t');e.ev('$("tm").onclick()');
 check('activer ⚡ en pleine expédition la termine immédiatement, avec le même coût de temps (120 s par case inconnue)',e.ev('xped')===null&&e.ev('trav')===null&&(e.ev('t')-te)%2===0&&e.ev('t')-te>=120&&e.errs.length===0,'Δt='+(e.ev('t')-te))});

console.log('\n[12] Panneau, étiquettes et rendu (torche, anneau, mouvement réduit)');
T(()=>{const g=start(23);expedition(g,5);g.ev("tab='inv';panel()");
 check('panneau ouvert : l’en-tête affiche la case en cours (🔥 1/5), mise à jour en place',/🔥 1\/5/.test(el(g,'phtv').textContent),el(g,'phtv')&&el(g,'phtv').textContent);
 g.ev('var __td=0;var __o=torchDraw;torchDraw=function(){__td++;return __o.apply(this,arguments)}');
 g.ev('mdraw(1000)');
 check('pendant l’expédition la torche est dessinée à chaque image, sans erreur',g.ev('__td')===1&&g.errs.length===0,String(g.errs[0]));
 tick(g);
 check('à l’arrivée sur une case inconnue : un anneau de révélation est lancé, dessiné sans erreur, puis s’efface',g.ev('xpfx!==null')&&(g.ev('mdraw(performance.now()+300)'),g.ev('xpfx!==null'))&&(g.ev('mdraw(performance.now()+2000)'),g.ev('xpfx===null')));
 g.ev('var matchMedia=function(){return{matches:true}};xpfx={x:px,y:py,ts:performance.now()};__td=0');g.ev('mdraw(performance.now()+100)');
 check('mouvement réduit : l’anneau est effacé tout de suite (jamais dessiné), la torche reste dessinée (halo fixe) sans erreur',g.ev('xpfx===null')&&g.ev('__td')===(g.ev('!!(xped&&trav)')?1:0)&&g.errs.length===0,String(g.errs[0]));
 finish(g);g.ev('__td=0;mdraw(5000)');
 check('hors expédition : plus de torche, plus d’indicateur 🔥 dans l’en-tête du panneau',g.ev('__td')===0&&el(g,'phtv')===null)});

console.log('\n[13] Essai de charge reproductible : expéditions aléatoires, invariants à chaque case');
T(()=>{const g=start(24),rnd=mulberry32(4242),R=n=>Math.floor(rnd()*n);let sheets=0,unk=0,steps=0;const bad=new Set();
 const run=()=>{let k=0,tp=g.ev('t');while(g.ev('!!trav')&&k++<300){const u=g.ev('trav.u'),pt=g.ev('t');tick(g);steps++;const t1=g.ev('t');
   if(t1<tp)bad.add('le temps recule');if(u){unk++;if(t1-pt!==120)bad.add('case inconnue ≠ 120 s : '+(t1-pt))}
   if(!g.ev('pass(px,py)'))bad.add('héros sur case infranchissable');if(!g.ev('seen.has(px+","+py)'))bad.add('héros sur case inconnue');tp=t1}
  if(k>=300)bad.add('boucle sans fin')};
 for(let i=0;i<350;i++){if(g.ev('zopen()'))g.ev('zn.style.display="none"');g.ev(`askTravel(${R(32)},${R(32)})`);if(prepOpen(g))approach(g);run();
  if(sheetOpen(g)){sheets++;chip(g,[1,3,5,10][R(4)]);launch(g);if(R(4)==0&&g.ev('!!trav')){g.ev('__now=trav.t0+Math.round(trav.dur*.3);tickTravel()');el(g,'tvc').click()}run();if(g.ev('xped')!==null)bad.add('expédition jamais terminée')}}
 check('350 touchers aléatoires ('+sheets+' expéditions, '+unk+' cases inconnues, '+steps+' cases) : temps jamais en arrière, 120 s par case inconnue, héros toujours sur une case valide et découverte, toutes les expéditions se terminent',sheets>=15&&unk>=20&&bad.size===0,[...bad].join(' | ')+' (expéditions '+sheets+', inconnues '+unk+')')});

console.log('\n[14] Îlot découvert isolé (lieu marqué par une quête) : marche connue, expédition dans l’intervalle, marche connue');
T(()=>{const g=start(25);g.ev('revealAt(9,2,1)');const pocket=J(g,"[...seen].filter(c=>Math.hypot(c.split(',')[0]-9,c.split(',')[1]-2)<1.5)");
 check('jeu d’essai : un îlot de 5 cases découvertes autour de (9,2), séparé du reste du terrain connu',pocket.length===5&&g.ev("seen.has('9,2')")&&!g.ev("seen.has('7,2')"),pocket.join(' '));
 const s0=g.ev('seen.size');g.ev('askTravel(9,2)');
 check('un lieu connu inaccessible par le terrain connu est présenté avant tout déplacement',prepOpen(g)&&/destination connue/.test(el(g,'znd').textContent)&&g.ev('!trav'));
 approach(g);
 check('confirmer démarre la marche connue vers la lisière et conserve le lieu comme cible',g.ev('!!trav')&&g.ev('!trav.ex')&&g.ev('!!xpend')&&g.ev('zopen()')===false);
 finish(g);
 check('à la lisière : la fenêtre d’expédition s’ouvre, cap vers le lieu',sheetOpen(g)&&/Cap : /.test(el(g,'znd').textContent),el(g,'znd').textContent.slice(0,80));
 chip(g,10);launch(g);const t0=g.ev('t');let unkLegs=0,bad=0,k=0;
 while(g.ev('!!trav')&&k++<80){if(g.ev('trav.u'))unkLegs++;tick(g);if(!g.ev('pass(px,py)'))bad++}
 check('l’expédition rejoint le lieu (case découverte) : arrivée annoncée, aucune expédition restante',pos(g)==='9,2'&&g.ev('xped')===null&&/Tu atteins ta destination/.test(el(g,'lg').textContent)&&bad===0,pos(g)+' | '+el(g,'lg').textContent);
 check('seules les cases inconnues de l’intervalle ont coûté 120 s : il y en a peu, et l’îlot se parcourt à la vitesse normale',unkLegs>=1&&unkLegs<=5&&g.ev('t')-t0<unkLegs*120+60,'inconnues '+unkLegs+', Δt '+(g.ev('t')-t0))});

check('aucune erreur JS dans l’ensemble des scénarios',games.every(g=>g.errs.length===0),String(games.map(g=>g.errs[0]).filter(Boolean)[0]));
console.log(`\n${ko?'✘':'✔'} ${ok} réussi(s), ${ko} échec(s)`);if(ko){console.log('Échecs :\n - '+fails.join('\n - '));process.exit(1)}
