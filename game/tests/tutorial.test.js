'use strict';
/* Étape E — tutoriel et finition mobile (jsdom, horloge virtuelle).
   Vérifie : le départ d'une nouvelle partie (village entier + champs voisins, lieux du chapitre 1 dans la brume), la scène d'introduction (parchemin d'Aldric dessiné au canevas : positions réelles,
   rien hors du dessin, jamais Math.random, dessin identique à chaque fois), le bouton « 📍 Lieux », le conseil de la 1re fenêtre d'expédition (une seule fois, enregistré), les anciennes parties
   (tips.intro / tips.exp : aucun conseil rejoué), l'objectif guide (« Parle à Aldric » avant la 1re quête ; ligne « brume » quand le lieu marqué n'est joignable que par l'inconnu).
   Usage : node tests/tutorial.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame}=require('./harness.js'),path=require('path'),fs=require('fs');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[],games=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const T=f=>{try{f()}catch(e){ko++;fails.push('exception : '+String(e&&e.message).slice(0,120));console.log('  ✘ exception dans le scénario → '+String(e&&e.stack||e).slice(0,300))}};
const G=(seed=1,save)=>{const g=loadGame(root,{seed,save});games.push(g);return g};
const J=(g,code)=>JSON.parse(g.ev('JSON.stringify('+code+')'));
const el=(g,id)=>g.w.document.getElementById(id);
const K='morvane_save_v2',sto=g=>JSON.parse(g.w.localStorage.getItem(K));
const NEUTRE="instant=false;var __now=1.7e12;Date.now=()=>__now;wxAt=function(){return null};P.hp=P.hpm=99999";
const fresh=(seed=1)=>{const g=G(seed);g.ev("csStart('g')");return g};                          /* nouvelle partie, scène d'introduction affichée */
const start=(seed=1)=>{const g=fresh(seed);g.ev('zclose()');g.ev(NEUTRE);return g};            /* introduction fermée, horloge virtuelle */
const tick=g=>g.ev('__now=trav.t0+trav.dur;tickTravel()');
const finish=g=>{let k=0;while(g.ev('!!trav')&&k++<200)tick(g);return k};
const toEdge=(g,x=10,y=3)=>{g.ev(`askTravel(${x},${y})`);const b=[...el(g,'zno').children].find(x=>/Aller à la lisière/.test(x.textContent));if(b)b.click();finish(g)};                          /* prépare l'approche, puis rejoint la lisière */
const sheetOpen=g=>g.ev('zopen()')&&/Expédition/.test(el(g,'znt').textContent);
const btn=(g,re)=>[...el(g,'zno').children].find(b=>re.test(b.textContent));
const reopen=g=>{g.ev('saveGame(1)');const h=G(7,g.w.localStorage.getItem(K));h.ev('loadGame()');h.ev(NEUTRE);return h};
/* Enregistreur de canevas : toutes les opérations de dessin du parchemin (#csm), dans l'ordre. À installer AVANT csStart. */
const rec=g=>{const log=[],prev=g.w.HTMLCanvasElement.prototype.getContext;g.w.HTMLCanvasElement.prototype.getContext=function(...a){if(this.id!=='csm')return prev.apply(this,a);
 return this.__rec||(this.__rec=new Proxy({},{get(t,k){if(k in t)return t[k];if(/^create(Linear|Radial)Gradient$/.test(String(k)))return()=>({addColorStop(){}});return(...x)=>{log.push([String(k),...x])}},set(t,k,v){t[k]=v;log.push(['=',String(k),v]);return true}}))};return log};
const randCount=g=>{let n=0;const r=g.w.Math.random;g.w.Math.random=function(){n++;return r.apply(this,arguments)};return()=>n};
console.log('Racine testée :',root);

console.log('\n[1] Départ d’une nouvelle partie : tout le village et les champs voisins, le reste dans la brume');
T(()=>{const g=fresh(1);
 const r=J(g,`(function(){const v=[],ring=[],disk=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(map[y][x]=='v'){v.push([x,y]);for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const a=x+i,b=y+j;if(a>=0&&b>=0&&a<N&&b<N)ring.push([a,b])}}if(Math.hypot(x-START[0],y-START[1])<=2.3)disk.push([x,y])}
  const has=c=>seen.has(c[0]+','+c[1]);return{n:seen.size,v:v.length,vOk:v.every(has),ringOk:ring.every(has),diskOk:disk.every(has),sites:PSET.map(has),pos:[px,py]}})()`);
 check('toutes les cases du village (13) sont découvertes, y compris la pointe nord',r.v===13&&r.vOk);
 check('chaque case de champs qui touche le village (8 voisins) est découverte',r.ringOk);
 check('le disque de rayon 2 autour du départ reste découvert (comme avant l’étape E)',r.diskOk);
 check('34 cases découvertes au départ (21 avant l’étape E) : ni plus, ni moins',r.n===34,String(r.n));
 check('les 6 lieux du chapitre 1 sont tous dans la brume au départ',r.sites.length===6&&r.sites.every(s=>!s),JSON.stringify(r.sites));
 check('le héros commence à la case de départ',r.pos[0]===3&&r.pos[1]===3);
 check('la partie porte le marqueur tips.intro, et rien d’autre (aucun conseil déjà « lu »)',JSON.stringify(g.ev('P.tips'))==='{"intro":1}',JSON.stringify(g.ev('P.tips')));
 g.ev('saveGame(1)');check('…enregistré avec la sauvegarde',sto(g).P.tips.intro===1)});
T(()=>{const h=start(3);h.ev("seen.clear();reveal()");check('reveal() (rayon 2) n’a pas changé : 21 cases, pour les cartes existantes et le mode ⚡',h.ev('seen.size')===21,String(h.ev('seen.size')))});

console.log('\n[2] Scène d’introduction : dialogue d’Aldric et parchemin dessiné au canevas');
T(()=>{const g=G(1),log=rec(g);g.ev("csStart('g')");
 const txt=el(g,'znd').textContent,cv=el(g,'csm');
 check('le dialogue garde son titre, affiche Aldric sans bouton et propose uniquement l’exploration',/Cendrebourg/.test(el(g,'znt').textContent)&&/parler à Aldric/.test(txt)&&[...el(g,'zno').children].map(b=>b.textContent).join('|')==='Explorer les environs du village');
 const introCss=fs.readFileSync(path.join(root,'css','style.css'),'utf8');
 check('le dialogue d’introduction active le parchemin avec une encre noire',el(g,'znc').classList.contains('intro-dialog')&&el(g,'znd').querySelector('.intro-note')&&!btn(g,/Aldric/)&&/#znc\.intro-dialog\{[^}]*background:linear-gradient/.test(introCss)&&/#znc\.intro-dialog #znd\{color:#2c1f13\}/.test(introCss));
 check('le texte présente Aldric, son parchemin, la brume et l’expédition',/Aldric/.test(txt)&&/parchemin/.test(txt)&&/brume/.test(txt)&&/expédition/.test(txt));
 check('le canevas #csm existe (640×420, rôle « img », texte alternatif qui parle de la brume)',!!cv&&cv.width===640&&cv.height===420&&cv.getAttribute('role')==='img'&&/brume/.test(cv.getAttribute('aria-label')||''));
 const a=log.slice(),pset=J(g,'PSET.map(p=>[p[0],p[1]])'),seenN=g.ev('seen.size');
 check('le dessin a bien été fait à l’ouverture de la scène (échelle ×2, découpe du bord, brume, cadre)',a.some(e=>e[0]==='scale'&&e[1]===2&&e[2]===2)&&a.filter(e=>e[0]==='clip').length>=2&&a.some(e=>e[0]==='strokeRect'),String(a.length));
 const clair=a.filter(e=>e[0]==='fillRect'&&e[3]===17&&e[4]===17).length,maisons=a.filter(e=>e[0]==='fillRect'&&e[3]===8&&e[4]===6).length;
 check('la brume est effacée sous chacune des '+seenN+' cases connues, et le village a ses 12 maisons (13 cases moins celle du héros)',clair===seenN&&maisons===12,clair+' / '+maisons);
 const txts=a.filter(e=>e[0]==='fillText'),marks=txts.filter(e=>e[1]==='?'&&e[2]<215).map(e=>[e[2],e[3]]),label=txts.find(e=>e[1]==='Cendrebourg');
 check('un « ? » par lieu du chapitre 1 (6), plus le nom du village, le titre, la boussole et la légende',marks.length===6&&!!label&&['Le Val','N','connu','brume','lieu cité','toi'].every(s=>txts.some(e=>e[1]===s)),marks.length+' « ? »');
 const fit=(vals,ref)=>{const i0=ref.indexOf(Math.min(...ref)),i1=ref.indexOf(Math.max(...ref)),s=(vals[i1]-vals[i0])/(ref[i1]-ref[i0]);return{s,err:Math.max(...ref.map((r,i)=>Math.abs(vals[i]-(vals[i0]+s*(r-ref[i0])))))}};
 const fx=fit(marks.map(m=>m[0]),pset.map(p=>p[0])),fy=fit(marks.map(m=>m[1]),pset.map(p=>p[1]));
 check('les « ? » respectent la vraie géographie : nord en haut, même échelle en largeur et en hauteur (direction fidèle), écart de dessin ≤ 4 px',fx.s>12&&fx.s<24&&Math.abs(fx.s-fy.s)<2&&fx.err<=4&&fy.err<=4,JSON.stringify([fx,fy]));
 check('aucun texte ne sort du parchemin (6 à 314 px sur 6 à 204)',a.filter(e=>e[0]==='fillText'||e[0]==='strokeText').every(e=>e[2]>=6&&e[2]<=314&&e[3]>=6&&e[3]<=204));
 check('aucun « ? » ne recouvre le nom du village',label&&marks.every(m=>!(Math.abs(m[0]-label[2])<46&&Math.abs(m[1]-label[3])<10)),JSON.stringify([label,marks]));
 const r=randCount(g);log.length=0;g.ev("csMap(document.getElementById('csm'))");const b=log.slice();
 check('le dessin n’appelle jamais Math.random (le hasard des combats et du butin ne bouge pas)',r()===0,String(r()));
 check('le dessin est identique à chaque fois (graine fixe)',JSON.stringify(a)===JSON.stringify(b)&&b.length>100,a.length+' / '+b.length);
 g.ev("csMap(null);csMap({});csMap({getContext:()=>null})");check('sans canevas utilisable, le dessin s’arrête sans erreur',g.errs.length===0,String(g.errs[0]));
 btn(g,/Explorer les environs du village/).click();check('« Explorer les environs du village » ferme la scène',g.ev('zopen()')===false);
 g.ev("zshow('Fenêtre ordinaire','<p>Texte</p>',[])");
 const regularCss=fs.readFileSync(path.join(root,'css','rendu-grimoire.css'),'utf8');
 check('une fenêtre ordinaire reprend le parchemin et l’encre sombre sans classe spéciale',!el(g,'znc').classList.contains('intro-dialog')&&/html\.rn-ui #znc:not\(\.intro-dialog\)\{color:#2c1f13;background:linear-gradient/.test(regularCss)&&/#znc:not\(\.intro-dialog\) #zno button\{color:#2c1f13/.test(regularCss))});
T(()=>{const g=start(4),h=reopen(g);check('la scène d’introduction n’est jouée qu’à la nouvelle partie : rouvrir une partie ne l’affiche pas',h.ev('zopen()')===false&&!el(h,'csm'))});

console.log('\n[3] Le bouton du bas s’appelle « 📍 Lieux » ; « Explorer » désigne l’expédition');
T(()=>{const g=start(1);
 check('bouton « 📍 Lieux » (plus « 🔍 Explorer »)',el(g,'se').textContent==='📍 Lieux',el(g,'se').textContent);
 check('libellé vocal : « Lieux » sans lieu à portée',el(g,'se').getAttribute('aria-label')==='Lieux',el(g,'se').getAttribute('aria-label'));
 check('« Lieux » ouvre toujours la liste des lieux à portée, sans coût de temps',(()=>{const t0=g.ev('t');g.ev("$('se').click()");return g.ev('t')===t0&&g.errs.length===0})());
 toEdge(g);
 check('le bouton de la fenêtre d’expédition, lui, s’appelle « 🔥 Explorer »',sheetOpen(g)&&!!btn(g,/🔥 Explorer/));
 const sources=[fs.readFileSync(path.join(root,'index.html'),'utf8')];const walk=d=>fs.readdirSync(d,{withFileTypes:true}).forEach(f=>f.isDirectory()?walk(path.join(d,f.name)):/\.js$/.test(f.name)&&sources.push(fs.readFileSync(path.join(d,f.name),'utf8')));walk(path.join(root,'src'));
 check('plus aucun texte du jeu ne nomme le bouton « 🔍 Explorer » (« 🔍 Explorer encore » et « 🔍 Alentours » désignent l’exploration des alentours)',!sources.some(s=>/🔍 Explorer(?! encore)/.test(s)));
 const h=start(2);h.ev("qTalk('aldric')");btn(h,/Accepter/).click();
 check('le conseil de la 1re quête cite « 📍 Lieux » et plus « 🔍 Explorer »',/📍 Lieux/.test(el(h,'znd').textContent)&&!/🔍 Explorer/.test(el(h,'znd').textContent),el(h,'znd').textContent.slice(-160))});

console.log('\n[4] Conseil de la 1re fenêtre d’expédition : une seule fois, enregistré');
T(()=>{const g=start(2);toEdge(g);
 check('la 1re fenêtre d’expédition affiche le conseil (brume, rencontre aussitôt, « Arrêter »)',sheetOpen(g)&&/La brume cache des dangers/.test(el(g,'znd').textContent)&&/rencontre/.test(el(g,'znd').textContent)&&/Arrêter/.test(el(g,'znd').textContent),el(g,'znd').textContent.slice(-220));
 check('la fenêtre garde ses puces, son cap et ses deux boutons (le conseil s’ajoute, rien ne disparaît)',el(g,'znd').querySelectorAll('[data-n]').length===4&&/Cap :/.test(el(g,'znd').textContent)&&!!btn(g,/🔥 Explorer/)&&!!btn(g,/Annuler/));
 check('le conseil est noté comme lu (P.tips.exp), dès l’affichage',g.ev('P.tips.exp')===1);
 btn(g,/Annuler/).click();toEdge(g);
 check('2e ouverture : la fenêtre est la même, SANS le conseil',sheetOpen(g)&&!/La brume cache des dangers/.test(el(g,'znd').textContent)&&el(g,'znd').querySelectorAll('[data-n]').length===4);
 btn(g,/Annuler/).click();const h=reopen(g);toEdge(h);
 check('après fermeture et réouverture du jeu, le conseil n’est pas rejoué',sheetOpen(h)&&!/La brume cache des dangers/.test(el(h,'znd').textContent)&&h.ev('P.tips.exp')===1)});
T(()=>{const g=start(3);g.ev("qTalk('aldric')");btn(g,/Accepter/).click();g.ev('zclose()');const h=reopen(g);
 check('une partie du tutoriel qui a déjà une quête mais jamais d’expédition voit le conseil (pas de « partie ancienne » par erreur)',h.ev('P.tips.exp')===undefined&&h.ev('P.tips.intro')===1&&h.ev('P.tips.start')===1);
 toEdge(h);check('…à sa 1re fenêtre d’expédition',sheetOpen(h)&&/La brume cache des dangers/.test(el(h,'znd').textContent))});

console.log('\n[5] Anciennes parties : aucun conseil rejoué, aucune partie abîmée');
const base=(()=>{const g=start(5);g.ev('saveGame(1)');return sto(g)})();
const disque=(()=>{const s=new Set;for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)if(Math.hypot(x,y)<=2.3)s.add((3+x)+','+(3+y));return[...s]})();
const ancienne=(mod)=>{const d=JSON.parse(JSON.stringify(base));d.P.tips={};d.seen=disque.slice();d.QS={};d.xped=null;mod&&mod(d);return JSON.stringify(d)};
const charge=raw=>{const g=G(8,raw),d=JSON.parse(raw);g.ev('var __now='+(+d.ts||1.7e12)+';Date.now=()=>__now');g.ev('loadGame()');return g};   /* heure posée à celle de l'enregistrement : aucun rattrapage d'expédition involontaire */
T(()=>{const a=charge(ancienne());
 check('ancienne partie intacte (21 cases, aucune quête, rien d’écrit pour le tutoriel) : marquée tips.intro, et le conseil d’expédition lui sera montré',a.ev('P.tips.intro')===1&&a.ev('P.tips.exp')===undefined&&a.ev('seen.size')===21,JSON.stringify(a.ev('P.tips')));
 const b=charge(ancienne(d=>{d.QS={a1:{s:1,p:0}};d.P.tips={start:1}}));
 check('ancienne partie avec une quête : conseil d’expédition déjà « lu » (pas de tutoriel rejoué), les autres conseils conservés',b.ev('P.tips.exp')===1&&b.ev('P.tips.start')===1&&b.ev('P.tips.intro')===1,JSON.stringify(b.ev('P.tips')));
 const c=charge(ancienne(d=>{d.seen=disque.concat(['6,3','7,3'])}));
 check('ancienne partie qui a exploré (plus de 21 cases découvertes) : conseil déjà « lu »',c.ev('P.tips.exp')===1);
 const f=charge(ancienne(d=>{d.QS={a1:{s:1,p:0}};d.P.tips={eq:1,metier:1,dsc:1}}));
 check('les conseils existants (eq, metier, dsc) sont conservés tels quels, rien d’autre n’est ajouté que intro et exp',JSON.stringify(Object.keys(f.ev('P.tips')).sort())===JSON.stringify(['dsc','eq','exp','intro','metier']),JSON.stringify(f.ev('P.tips')));
 f.ev('saveGame(1)');const f2=charge(f.w.localStorage.getItem(K));
 check('enregistrer puis recharger ne change plus rien (la migration ne se rejoue pas)',JSON.stringify(f2.ev('P.tips'))===JSON.stringify(f.ev('P.tips')))});
T(()=>{let bad=[];for(const v of [[1,2],'texte',7,null,true]){const g=charge(ancienne(d=>{d.P.tips=v}));if(g.ev('typeof P.tips')!=='object'||g.ev('P.tips.intro')!==1||g.errs.length)bad.push(JSON.stringify(v))}
 check('une valeur « tips » abîmée (liste, texte, nombre, null, booléen) ne casse pas le chargement',bad.length===0,bad.join(' '))});
T(()=>{const FX=path.join(__dirname,'fixtures'),files=[];const walk=d=>fs.readdirSync(d,{withFileTypes:true}).forEach(f=>f.isDirectory()?walk(path.join(d,f.name)):/\.json$/.test(f.name)&&files.push(path.join(d,f.name)));walk(FX);
 let n=0;const bad=[];for(const f of files){const raw=fs.readFileSync(f,'utf8'),d=JSON.parse(raw),g=charge(raw),prog=!!d.xped||Object.keys(d.QS||{}).length>0||(d.seen||[]).length>21;n++;
  if(g.ev('!!P')!==true||g.ev('P.tips.intro')!==1||(g.ev('P.tips.exp')===1)!==prog||g.errs.length)bad.push(path.basename(f)+' '+JSON.stringify(g.ev('P.tips')))}
 check('les '+n+' sauvegardes de tests/fixtures (de l’origine à l’étape C) se chargent, portent tips.intro, et ne reçoivent « exp » que si elles ont déjà avancé',n>=9&&bad.length===0,bad.join(' | '));
 const deb=charge(fs.readFileSync(path.join(FX,'guerrier-niv1-debutant.json'),'utf8')),eq=charge(fs.readFileSync(path.join(FX,'archer-niv5-equipe.json'),'utf8'));
 check('exemples nommés : le guerrier débutant (rien joué) verra le conseil ; l’archer de niveau 5 (6 quêtes) ne le reverra pas',deb.ev('P.tips.exp')===undefined&&eq.ev('P.tips.exp')===1);
 const xc=charge(fs.readFileSync(path.join(FX,'etape-C','save-etape-C-expedition.json'),'utf8'));
 check('la sauvegarde d’une expédition en cours (étape C) : conseil déjà « lu », expédition toujours là',xc.ev('P.tips.exp')===1&&xc.ev('!!xped')===true)});

console.log('\n[6] Objectif guide : « Parle à Aldric » avant la 1re quête');
T(()=>{const g=start(4),ob=()=>({h:el(g,'obj').hidden,g:el(g,'obj').dataset.g,t:el(g,'obj').textContent,c:el(g,'obj').className});
 let o=ob();
 check('nouvelle partie : le bouton d’objectif est visible et guide vers Aldric (place du village)',o.h===false&&o.g==='a'&&/Parle à Aldric/.test(o.t)&&/place du village/.test(o.t),JSON.stringify(o));
 el(g,'obj').click();
 check('au village, toucher le bouton ouvre le dialogue d’Aldric (pas le journal)',g.ev('zopen()')&&/Aldric/.test(el(g,'znt').textContent)&&g.ev('tab')===null&&!!btn(g,/Accepter/));
 g.ev('zclose()');g.ev("px=8;py=3;hud()");o=ob();
 check('loin du village, le texte dit de retourner à Cendrebourg',o.g==='a'&&/retourne au village/.test(o.t),o.t);
 el(g,'obj').click();
 check('…et toucher le bouton ouvre alors le journal des quêtes, comme avant (pas de dialogue lointain)',g.ev('tab')==='qu'&&g.ev('zopen()')===false);
 g.ev("tab=null;panel();px=3;py=3;hud()");el(g,'obj').click();btn(g,/Accepter/).click();g.ev('zclose()');o=ob();
 check('1re quête acceptée : le guide d’Aldric disparaît, la quête prend la place',o.g===undefined&&o.h===false&&/Les rats de la cave/.test(o.t)&&!/Parle à Aldric/.test(o.t),JSON.stringify(o))});
T(()=>{const a=charge(ancienne(d=>{d.QS={a1:{s:2,p:0}};d.P.tips={start:1}}));
 check('ancienne partie ayant déjà accepté une quête, sans quête en cours : aucun guide « Aldric » (bouton masqué)',el(a,'obj').hidden===true&&el(a,'obj').dataset.g===undefined,el(a,'obj').textContent);
 const p=charge(ancienne());
 check('ancienne partie encore vierge (aucune quête acceptée) : le guide est utile, il s’affiche',el(p,'obj').hidden===false&&el(p,'obj').dataset.g==='a')});

console.log('\n[7] Objectif guide : la ligne « brume » quand le lieu marqué n’est joignable que par l’inconnu');
T(()=>{const g=start(5),sm=()=>{const s=el(g,'obj').querySelector('small');return s?s.textContent:null};
 g.ev("P.tips.start=1;QS.a1={s:2,p:0};QS.m1={s:2,p:0};QS.m2={s:1,p:0};hud()");
 check('lieux de la quête pas encore marqués sur la carte : aucune ligne (on ne guide pas vers ce que le joueur ne connaît pas)',el(g,'obj').hidden===false&&sm()===null);
 g.ev("['pas_cendre','corbeaux_fixes'].forEach(t=>{const p=sitePos[t];qSee(p[0],p[1],1)});hud()");
 check('un des lieux marqués se rejoint par des cases découvertes (pas_cendre) : aucune ligne « brume »',sm()===null,String(sm()));
 g.ev("pdone.add('6,5');hud()");
 check('seul reste un lieu isolé dans l’inconnu (corbeaux) : la ligne explique la brume et le bouton « Explorer »',/brume/.test(sm()||'')&&/Explorer/.test(sm()||''),String(sm()));
 const s0=J(g,"({t:t,n:seen.size,px:px,py:py,qs:JSON.stringify(QS),hp:P.hp,tr:!!trav,xp:!!xped,pd:pdone.size})");g.ev('objHud()');g.ev('objHud()');
 check('l’affichage est en lecture seule : ni temps, ni carte, ni quête, ni position ne bougent',JSON.stringify(J(g,"({t:t,n:seen.size,px:px,py:py,qs:JSON.stringify(QS),hp:P.hp,tr:!!trav,xp:!!xped,pd:pdone.size})"))===JSON.stringify(s0));
 toEdge(g,9,2);
 check('à la lisière (fenêtre d’expédition ouverte), la ligne est toujours là',sheetOpen(g)&&sm()!==null);
 btn(g,/Explorer/).click();g.ev('hud()');
 check('pendant l’expédition, la ligne est masquée (le joueur est déjà dans la brume)',g.ev('!!xped')&&sm()===null);
 g.ev("xped=null;trav=null;$('tv').style.display='none'");g.ev("['6,2','7,2'].forEach(k=>seen.add(k));hud()");
 check('dès qu’un chemin de cases découvertes mène au lieu, la ligne disparaît',sm()===null,String(sm()));
 g.ev("pdone.add('9,2');hud()");
 check('quête prête à rendre : jamais de ligne « brume »',el(g,'obj').className==='ok'&&sm()===null)});
T(()=>{const g=start(6),sm=()=>{const s=el(g,'obj').querySelector('small');return s?s.textContent:null};
 g.ev("P.tips.start=1;QS.a1={s:2,p:0};QS.m1={s:2,p:0};QS.a2={s:2,p:0};QS.m2={s:2,p:0};QS.m3={s:2,p:0};QS.m4={s:2,p:0};QS.a3={s:1,p:0};{const p=npcPos.odo;qSee(p[0],p[1],2)}hud()");
 check('quête « Un message pour Odo » (PNJ lointain marqué à l’acceptation, dans l’inconnu) : la ligne « brume » s’affiche aussi',/brume/.test(sm()||''),String(sm()));
 g.ev("QS.a3={s:2,p:0};QS.a1={s:1,p:0};hud()");
 check('une quête sans lieu marqué (« Les rats de la cave ») : aucune ligne',sm()===null)});

console.log('\n[8] Finition mobile : cibles tactiles et feuille de style');
T(()=>{const css=fs.readFileSync(path.join(root,'css/style.css'),'utf8');
 check('le bouton d’objectif (guide Aldric, ligne brume) garde 44 px de haut au minimum',/#obj\{[^}]*min-height:44px/.test(css));
 check('les boutons des fenêtres (dont la scène d’introduction) font 46 px, les puces d’expédition 48 px',/#zno button\{[^}]*height:46px/.test(css)&&/\.exc button\{[^}]*height:48px/.test(css));
 check('le parchemin s’adapte à la largeur de la fenêtre (width 100 %, hauteur automatique) et la ligne « brume » est stylée',/\.csm\{[^}]*width:100%[^}]*height:auto/.test(css)&&/#obj small\{/.test(css))});

check('aucune erreur JS dans l’ensemble des scénarios',games.every(g=>g.errs.length===0),String(games.map(g=>g.errs[0]).filter(Boolean)[0]));
console.log(`\n${ko?'✘':'✔'} ${ok} réussi(s), ${ko} échec(s)`);if(ko){console.log('Échecs :\n - '+fails.join('\n - '));process.exit(1)}
