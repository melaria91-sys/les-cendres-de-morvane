'use strict';
/* Phase 8 — exploration interactive, lieux à découvrir, voyages actifs (jsdom, sans rendu graphique réel).
   Vérifie : la détection sur la case courante + les 4 cases cardinales (jamais les diagonales), le panneau compact et repliable (aucune grande fenêtre),
   zéro / un / plusieurs lieux, la découverte volontaire à usage unique (pas de récompense en double), les conditions d'accès conservées (quête requise),
   les PNJ et donjons, le voyage qui continue pendant qu'on explore (trav jamais modifié), la sauvegarde (champ pknow facultatif, anciens fichiers) et l'exploration d'origine.
   Figé aussi : à une même arrivée, le journal garde les dégâts de météo ET l'avis de zone / de lieu repéré ([3]) ; coûts en temps de jeu : Explorer, consulter et découvrir = 0 s, Fouiller = 300 s ([10]).
   Usage : node tests/discovery.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const G=(seed=1,save)=>loadGame(root,{seed,save});
const J=(g,code)=>JSON.parse(g.ev('JSON.stringify('+code+')'));
console.log('Racine testée :',root);

/* Partie neuve, joueur posé au centre d'une zone dégagée (9 × 5 cases praticables, hors village, sans aucun lieu) : les lieux de test y sont posés à la main. */
function start(seed){
  const g=G(seed);g.ev("csStart('g')");g.ev('zclose&&zclose()');
  const c=J(g,`(function(){for(let r=0;r<24;r++)for(let y=2;y<N-2;y++)for(let x=4;x<N-4;x++){if(Math.hypot(x-12,y-12)>r)continue;let ok=1;for(let dy=-2;dy<=2&&ok;dy++)for(let dx=-4;dx<=4;dx++){const X=x+dx,Y=y+dy,k=X+','+Y;if(!pass(X,Y)||map[Y][X]=='v'||poi.has(k)||npcAt.has(k)||dgAt.has(k)){ok=0;break}}if(ok)return[x,y]}return null})()`);
  g.ev(`px=${c[0]};py=${c[1]};vx=px;vy=py;lastB=map[py][px];reveal();hud()`);
  const dom=g.w.document;
  return{g,x:c[0],y:c[1],q:s=>dom.querySelector(s),qa:s=>[...dom.querySelectorAll(s)],
    put:(dx,dy,t)=>{g.ev(`poi.set((px+(${dx}))+','+(py+(${dy})),'${t}')`);return (c[0]+dx)+','+(c[1]+dy)},
    near:()=>J(g,`placesNear().map(p=>[p.k,p.dir,p.t,p.known,p.todo])`),
    open:()=>g.ev('zopen()')}}

console.log('\n[1] Détection : case courante + 4 cases cardinales, jamais les diagonales');
{const s=start(11),{g,x,y}=s;
 const dirs={'0,-1':'au nord','0,1':'au sud','-1,0':'à l’ouest','1,0':'à l’est','0,0':'ici'};
 let bad=[];
 for(const[d,w]of Object.entries(dirs)){const[dx,dy]=d.split(',').map(Number);g.ev('poi.clear()');const k=s.put(dx,dy,'ruines');const n=s.near();if(n.length!==1||n[0][0]!==k||n[0][1]!==w)bad.push(d+' → '+JSON.stringify(n))}
 check('un lieu en haut, en bas, à gauche, à droite et sous le joueur est détecté, avec sa direction',bad.length===0,bad.join(' ; '));
 bad=[];
 for(const[dx,dy]of[[1,1],[1,-1],[-1,1],[-1,-1]]){g.ev('poi.clear()');s.put(dx,dy,'ruines');if(s.near().length)bad.push('diagonale '+dx+','+dy)}
 check('les quatre diagonales ne sont jamais prises en compte',bad.length===0,bad.join(' ; '));
 bad=[];
 for(const[dx,dy]of[[2,0],[-2,0],[0,2],[0,-2],[3,0],[2,1]]){g.ev('poi.clear()');s.put(dx,dy,'ruines');if(s.near().length)bad.push('distance '+dx+','+dy)}
 check('à deux cases ou plus, un lieu n’est pas à portée',bad.length===0,bad.join(' ; '));
 g.ev('poi.clear()');s.put(1,0,'ruines');s.put(-1,0,'cairn');s.put(0,1,'ermite');s.put(1,1,'grotte');
 const n=s.near();
 check('plusieurs lieux : seuls les trois cardinaux sont listés (le quatrième est en diagonale)',n.length===3&&!n.some(a=>a[0]==(x+1)+','+(y+1)),JSON.stringify(n));
 const e=J(g,`(function(){const o=[];for(const[x,y]of[[0,0],[N-1,0],[0,N-1],[N-1,N-1],[0,7],[N-1,7]]){px=x;py=y;try{placesNear();dscRender(1)}catch(e){o.push(x+','+y+' '+e.message)}}return o})()`);
 check('au bord de l’île, les cases hors carte sont ignorées sans erreur',e.length===0&&g.errs.length===0,e.join(' ; ')+String(g.errs[0]||''));
 g.ev(`px=${x};py=${y}`);g.ev('poi.clear()');s.put(1,0,'ruines');g.ev('pdone.add((px+1)+","+py)');
 check('un point d’intérêt déjà exploré n’est plus un lieu à découvrir',s.near().length===0);}

console.log('\n[2] Zéro, un ou plusieurs lieux : l’action « Explorer » ne s’ouvre jamais en grande fenêtre');
{const s=start(12),{g}=s;
 check('au départ de la partie, la pastille de découverte est cachée et le bouton Explorer sans pastille',s.q('#dsc').hidden===true&&!s.q('#se').classList.contains('has'));
 g.ev("$('se').onclick()");
 check('zéro lieu : message discret dans le journal, aucune grande fenêtre',/Aucun lieu/.test(s.q('#lg').textContent)&&!s.open()&&getComputedDisplay(s,'#zn')!=='flex');
 check('zéro lieu : le panneau compact propose quand même « Explorer les alentours » (exploration d’origine)',/Aucun lieu/.test(s.q('#dsb').textContent)&&!!s.q('#dsb [data-a=se]')&&s.qa('#dsb [data-a=pk]').length===0);
 g.ev('dscToggle()');
 s.put(0,-1,'ruines');g.ev('dscRender(1)');
 check('un lieu : la pastille apparaît repliée (« Lieu inconnu · À découvrir »), la fiche reste fermée',s.q('#dsc').hidden===false&&s.q('#dsb').hidden===true&&/Lieu inconnu/.test(s.q('#dst').textContent)&&/À découvrir/.test(s.q('#dss').textContent),s.q('#dst').textContent+' / '+s.q('#dss').textContent);
 check('un lieu : le bouton Explorer porte la pastille « 1 »',s.q('#se').dataset.n==='1'&&s.q('#se').classList.contains('has'));
 g.ev("$('se').onclick()");
 check('un lieu : « Explorer » le propose directement avec un seul bouton Découvrir (sélection en un toucher)',s.qa('#dsb [data-a=pk]').length===1&&!s.open());
 s.put(1,0,'cairn');s.put(0,1,'ermite');g.ev("$('se').onclick()");
 const btns=s.qa('#dsb [data-a=pk]');
 check('plusieurs lieux : une petite liste, un bouton Découvrir par lieu',btns.length===3&&s.q('#dsb').textContent.match(/Lieu inconnu/g).length===3&&!s.open(),String(btns.length));
 check('chaque lieu de la liste dit où il se trouve (nord, est, sud)',['au nord','à l’est','au sud'].every(w=>s.q('#dsb').textContent.includes(w)));
 g.ev("$('dsh').click()");
 check('la pastille se replie et se déplie (menu repliable) : #dsb masqué / affiché, aria-expanded à jour',s.q('#dsb').hidden===true&&s.q('#dsh').getAttribute('aria-expanded')==='false');
 g.ev("$('dsh').click()");
 check('…et se déplie de nouveau',s.q('#dsb').hidden===false&&s.q('#dsh').getAttribute('aria-expanded')==='true');
 check('aucune erreur JS pendant ces affichages',g.errs.length===0,String(g.errs[0]));}
function getComputedDisplay(s,sel){return s.g.w.getComputedStyle(s.q(sel)).display}

console.log('\n[3] Notification : jamais de fenêtre, jamais en boucle');
{const s=start(13),{g,x,y}=s;
 g.ev('var __logs=[];var __log0=log;log=function(m){__logs.push(String(m));return __log0(m)}');
 const k=s.put(0,-1,'ruines');
 const m1=g.ev('dscArrive(false)');
 check('un lieu inconnu repéré donne un avis d’une ligne et déclenche la pulsation de la pastille',/lieu inconnu/i.test(m1)&&g.ev('dsx.pulse')===1,m1);
 g.ev('dscRender()');
 check('la pastille pulse (classe « new ») puis la demande est consommée',s.q('#dsc').classList.contains('new')&&g.ev('dsx.pulse')===0);
 let again=0;for(let i=0;i<5;i++)if(g.ev('dscArrive(false)'))again++;
 check('rester près du même lieu : aucune nouvelle notification (5 passages, 0 avis)',again===0&&g.ev('dsx.pulse')===0);
 g.ev("px+=1;vx=px");const m2=g.ev('dscArrive(false)');g.ev("px-=1;vx=px");const m3=g.ev('dscArrive(false)');
 check('s’éloigner puis revenir ne répète pas l’avis (comportement cohérent)',m2===''&&m3==='',m2+' | '+m3);
 check('la pastille reste affichée tant que le lieu est à portée (état, pas notification)',s.q('#dsc').hidden===false);
 g.ev(`pdone.add('${k}')`);g.ev('dscRender(1)');
 check('lieu déjà découvert : plus de pastille, plus d’avis',s.q('#dsc').hidden===true&&g.ev('dscArrive(false)')==='');
 g.ev('poi.clear()');g.ev('dsx=dsxNew();instant=true');
 const k2=s.put(1,-1,'cairn');
 g.ev(`go([[${x+1},${y}],[${x+2},${y}],[${x+1},${y}],[${x+2},${y}],[${x+1},${y}]])`);
 const logs=J(g,'__logs').filter(l=>/lieu inconnu/i.test(l));
 check('en marchant 5 cases autour d’un lieu (voyage réel via arrive), un seul avis',logs.length===1,JSON.stringify(logs));
 check('aucune fenêtre ouverte à aucun moment de ce trajet',!s.open());
 const z=g.ev('dscArrive(true)');
 check('changement de zone : simple avis (niveaux des créatures), aucune fenêtre',/créatures de niveau/.test(z)&&!s.open(),z);
 g.ev('P.lv=1');const zd=g.ev("(function(){const o=map[py][px];return dscArrive(true)})()");
 check('l’avis de zone prévient quand la zone est dangereuse pour le niveau',typeof zd==='string'&&zd.length>0);}

/* Arrivée en zone dangereuse sous une tempête : le journal garde les dégâts (avec leur cause) ET l'avertissement de zone (avant : les dégâts écrasaient l'avis).
   Vrai trajet via go() → arrive(). Neige forcée (aucune déviation, mêmes dégâts 3–6 que l'orage) ; zone forcée : niveau 8 à 10 pour un héros de niveau 1. */
{const arrivee=(zone,storm,lieu)=>{const s=start(14),{g,x,y}=s;
   g.ev('var __logs=[];var __log0=log;log=function(m){__logs.push(String(m));return __log0(m)}');
   g.ev(`P.lv=1;instant=true;var __bz=map[py][px+1];ZL[__bz]=[8,10];lastB=${zone?"'zz'":'__bz'};wxAt=${storm?"function(){return{t:'neige',d:0,c:{}}}":'function(){return null}'}`);
   if(lieu)s.put(1,-1,'ruines');
   const hp0=g.ev('P.hp');g.ev(`go([[${x+1},${y}]])`);const logs=J(g,'__logs');
   return{msg:g.ev("$('lg').textContent"),last:logs[logs.length-1],dhp:hp0-g.ev('P.hp'),at:g.ev("px+','+py"),dest:(x+1)+','+y,ouvert:s.open(),errs:g.errs.length}};
 const both=arrivee(true,true),dmg=(both.msg.match(/Tempête de neige : \u2212(\d+) PV/)||[])[1];
 check('zone dangereuse + tempête à la même arrivée : le journal garde les dégâts ET leur cause',!!dmg,both.msg);
 check('…et l’avertissement de zone dangereuse (niveaux 8 à 10, « ⚠️ Bien trop dangereux pour toi ! »)',/créatures de niveau 8 à 10\. ⚠️ Bien trop dangereux pour toi !/.test(both.msg),both.msg);
 check('…dans une seule ligne de journal : les dégâts d’abord, puis l’avis de zone',both.last===both.msg&&both.msg.indexOf('Tempête de neige')>=0&&both.msg.indexOf('Tempête de neige')<both.msg.indexOf('⚠️'),both.msg);
 check('…les dégâts affichés sont exactement les PV perdus (3 à 6) : ni les dégâts ni la météo ne changent',+dmg===both.dhp&&both.dhp>=3&&both.dhp<=6,'affiché '+dmg+', perdu '+both.dhp);
 check('…arrivée à destination, aucune fenêtre ouverte, aucune erreur JS',both.at===both.dest&&!both.ouvert&&both.errs===0,both.at+' / '+both.dest);
 const dOnly=arrivee(false,true);
 check('tempête sans changement de zone : le journal ne contient que les dégâts (inchangé)',/^\S+ Tempête de neige : \u2212\d+ PV$/.test(dOnly.msg),dOnly.msg);
 const zOnly=arrivee(true,false);
 check('zone dangereuse sans tempête : le journal ne contient que l’avis de zone (inchangé)',/⚠️ Bien trop dangereux pour toi !/.test(zOnly.msg)&&!/PV/.test(zOnly.msg)&&zOnly.dhp===0,zOnly.msg);
 const calm=arrivee(false,false);
 check('ni l’un ni l’autre : la phrase d’ambiance habituelle (inchangé)',/ \u2014 /.test(calm.msg)&&!/⚠️|PV/.test(calm.msg)&&calm.dhp===0,calm.msg);
 const lieu=arrivee(false,true,true);
 check('tempête + lieu repéré à l’arrivée : les dégâts et l’avis du lieu sont tous deux conservés',/Tempête de neige : \u2212\d+ PV · .*lieu inconnu/.test(lieu.msg),lieu.msg);}

console.log('\n[4] Découverte volontaire, une seule récompense');
{const s=start(14),{g,x,y}=s;
 const k=s.put(0,-1,'ruines'),xp0=g.ev('P.xp'),inv0=g.ev('inv.length');
 g.ev('dscArrive(false)');
 check('passer à proximité ne valide rien : pas de récompense, point d’intérêt toujours à découvrir',g.ev(`pdone.has('${k}')`)===false&&g.ev('P.xp')===xp0);
 g.ev(`dscPick('${k}')`);
 check('« Découvrir » révèle le lieu (nom connu, texte, choix) sans rien donner encore',g.ev('dsx.view')==='poi'&&g.ev(`pknow.has('${k}')`)&&g.ev(`pdone.has('${k}')`)===false&&g.ev('P.xp')===xp0&&/Ruines oubliées/.test(s.q('#dst').textContent)&&s.qa('#dsb [data-a=op]').length===1,s.q('#dst').textContent);
 check('la fiche affiche le texte du lieu et un bouton « Passer ton chemin »',s.q('#dsb p').textContent.length>20&&/Passer ton chemin/.test(s.q('#dsb').textContent));
 g.ev('dscOpt(0)');
 const xp1=g.ev('P.xp');
 check('un choix donne la récompense du lieu (20 points d’expérience) et marque le lieu exploré',g.ev(`pdone.has('${k}')`)&&xp1===xp0+20,xp0+' → '+xp1);
 check('le résultat est montré clairement dans le panneau (« Lieu découvert », récompenses)',g.ev('dsx.view')==='res'&&/Lieu découvert/.test(s.q('#dss').textContent)&&/expérience|XP|\+/.test(s.q('#dsb').textContent),s.q('#dsb').textContent.slice(0,120));
 g.ev('dscOpt(0);dscOpt(0);dscPick("'+k+'")');
 check('un second appel ou un double toucher ne redonne rien (expérience et sac inchangés)',g.ev('P.xp')===xp1&&g.ev('pdone.size')===1);
 g.ev('dscBack()');
 check('« Fermer » referme tout : plus de pastille, découverte retenue',s.q('#dsc').hidden===true&&g.ev(`pdone.has('${k}')`));
 check('la découverte apparaît dans la fiche du héros (Lieux découverts)',(()=>{g.ev("tab='st';panel()");return /Lieux découverts/.test(s.q('#sh').textContent)})());
 g.ev("tab=null;panel()");
 /* lieu verrouillé par une quête : la condition d'accès d'origine est conservée */
 const s2=start(15),g2=s2.g;
 const kc=s2.put(0,1,'coeur_cercle'),xpa=g2.ev('P.xp');
 g2.ev(`dscPick('${kc}')`);g2.ev('dscOpt(0)');
 check('lieu soumis à une quête (cœur du cercle) : texte de refus, aucune récompense, rien n’est marqué exploré',g2.ev('dsx.view')==='poi'&&g2.ev(`pdone.has('${kc}')`)===false&&g2.ev('P.xp')===xpa&&s2.qa('#dsb [data-a=op]').length===0);
 g2.ev("QS.m3={s:2,p:0}");g2.ev('dscBack()');g2.ev('dscRender(1)');g2.ev(`dscPick('${kc}')`);g2.ev('dscOpt(0)');
 check('…et une fois la quête requise terminée, le lieu se découvre normalement (30 points d’expérience)',g2.ev(`pdone.has('${kc}')`)&&g2.ev('P.xp')===xpa+30,String(g2.ev('P.xp')));
 /* lieu dangereux : le combat imposé se lance, la pastille ne se replie pas dessus */
 const s3=start(16),g3=s3.g,kr=s3.put(-1,0,'repaire');
 g3.ev(`dscPick('${kr}')`);g3.ev('dscOpt(0)');
 check('lieu dangereux : le résultat impose « Combattre ! » et la pastille ne se replie pas dessus',g3.ev('dsx.res.fight')===true&&/Combattre/.test(s3.q('#dsb').textContent)&&s3.q('#dsh').disabled===true);
 g3.ev('dscToggle();dscScan()');
 check('…ni replier ni relancer une exploration tant que le combat n’est pas lancé',g3.ev('dsx.view')==='res'&&g3.ev('dsx.open')===1);
 g3.ev('dscFight()');
 check('« Combattre ! » lance le combat et libère l’interface',g3.ev('!!C')===true&&g3.ev('after')===null&&s3.q('#dsc').hidden===true);
 const s4=start(17),g4=s4.g,kc2=s4.put(0,-1,'repaire');
 g4.ev(`dscPick('${kc2}')`);g4.ev('dscOpt(1)');
 check('lieu dangereux, option « Contourner » : aucun combat imposé',g4.ev('after')===null&&g4.ev('dsx.res.fight')===false&&g4.ev('!!C')===false);
 check('aucune erreur JS',g.errs.length===0&&g2.errs.length===0&&g3.errs.length===0&&g4.errs.length===0,String(g.errs[0]||g2.errs[0]||g3.errs[0]||g4.errs[0]));}

console.log('\n[5] Noms connus, PNJ et donjons');
{const s=start(18),{g}=s;
 g.ev('px=5;py=2;vx=5;vy=2;reveal()');
 let n=s.near();
 check('lieu fixe d’une quête non encore acceptée : nom inconnu',n.length===1&&n[0][0]==='5,1'&&n[0][3]===false,JSON.stringify(n));
 g.ev('QS.m1={s:1,p:0};dscRender(1)');
 check('…et nom connu une fois la quête acceptée (la pastille affiche « Cercle de blé mort »)',s.near()[0][3]===true&&/Cercle de blé mort/.test(s.q('#dst').textContent),s.q('#dst').textContent);
 g.ev('px=14;py=9;vx=14;vy=9;pknow.clear();QS={};dscRender(1)');
 g.ev("poi.set('14,10','ruines')");
 check('rumeur : le nom d’un lieu entendu en rumeur est retenu (pknow) et sauvegardé',(()=>{g.ev("pknow.add('14,10');dscRender(1)");return/Ruines oubliées/.test(s.q('#dst').textContent)})());
 /* suivi de quête existant : un lieu découvert par le panneau compte comme avant pour l'objectif d'indices */
 const sq=start(30),gq=sq.g;
 gq.ev("px=5;py=2;vx=5;vy=2;reveal();QS.m1={s:1,p:0};dscRender(1)");
 const pre=gq.ev("qReady(QU.find(q=>q.id=='m1'))");
 gq.ev("dscPick('5,1')");gq.ev('dscOpt(0)');
 check('quête « Cercle de blé mort » : l’objectif d’indices est rempli par la découverte faite dans le panneau, la quête est annoncée prête',pre===false&&gq.ev("qReady(QU.find(q=>q.id=='m1'))")===true&&/Quête prête/.test(sq.q('#lg').textContent),sq.q('#lg').textContent);
 /* PNJ */
 const s2=start(19),g2=s2.g;
 g2.ev("npcAt.set((px+1)+','+py,'torg')");const kn=(s2.x+1)+','+s2.y;
 const pn=J(g2,`(function(){const p=placeAt('${kn}');return[p.t,p.known,p.todo,p.dir]})()`);
 check('PNJ des zones sauvages : lieu inconnu à découvrir, à l’est',pn[0]==='npc'&&pn[1]===false&&pn[2]&&placesNearDir(g2)==='à l’est',JSON.stringify(pn));
 g2.ev(`dscPick('${kn}')`);
 check('« Découvrir » un PNJ : rencontré (QV, QM), fiche avec « Parler », aucune fenêtre',g2.ev(`QV.has('${kn}')`)&&g2.ev("QM.has('torg')")&&!s2.open()&&s2.qa('#dsb [data-a=tk]').length===1);
 g2.ev(`dscTalk('${kn}')`);
 check('« Parler » ouvre le dialogue du PNJ (choix du joueur) et replie le panneau',s2.open()===true&&g2.ev('dsx.open')===0);
 const ret=s2.qa('#zno button').find(b=>/Retour/.test(b.textContent));
 if(ret)ret.click();
 check('« Retour » du dialogue ramène à la carte (pas à la fenêtre d’une autre case)',!!ret&&s2.open()===false);
 /* donjon */
 const s3=start(20),g3=s3.g;
 g3.ev("dgAt.set((px-1)+','+py,'moulin')");const kd=(s3.x-1)+','+s3.y;
 g3.ev(`dscPick('${kd}')`);
 check('donjon : « Découvrir » montre l’entrée (nom, niveau conseillé) avec un bouton pour entrer, sans fenêtre',g3.ev('dsx.view')==='dj'&&/Niveau conseillé/.test(s3.q('#dsb').textContent)&&s3.qa('#dsb [data-a=en]').length===1&&!s3.open());
 g3.ev(`dscEnter('${kd}')`);
 check('« Entrer » ouvre l’écran du donjon (existant)',s3.open()===true);
 check('aucune erreur JS',g.errs.length===0&&g2.errs.length===0&&g3.errs.length===0,String(g.errs[0]||g2.errs[0]||g3.errs[0]));}
function placesNearDir(g){return g.ev('placesNear()[0].dir')}

console.log('\n[6] Voyage actif : il continue pendant qu’on explore, rien ne le réinitialise ni ne le prolonge');
{const s=start(21),{g,x,y}=s;
 g.ev('instant=false;var __now=1.7e12;Date.now=()=>__now');
 const kN=s.put(0,-1,'ruines');
 g.ev('go(__rv(pathTo(px+4,py)))');
 const t0=J(g,'({t0:trav.t0,tot:trav.tot,done:trav.done,dest:trav.dest,dur:trav.dur,n:trav.q.length})');
 g.ev('var __tr=trav');
 check('un voyage réel est en cours (plusieurs cases), barre de voyage affichée',t0.n>=2&&s.q('#tv').style.display==='flex',JSON.stringify(t0));
 check('pendant le voyage, la pastille se place au-dessus de la barre (classe trv)',s.q('#mp').classList.contains('trv'));
 g.ev("$('se').onclick()");
 check('Explorer pendant le trajet : le lieu proche est listé, aucune fenêtre',s.qa('#dsb [data-a=pk]').length===1&&!s.open());
 g.ev(`dscPick('${kN}')`);g.ev('dscOpt(0)');
 const t1=J(g,'({same:trav===__tr,t0:trav.t0,tot:trav.tot,done:trav.done,dest:trav.dest,dur:trav.dur})');
 check('découvrir un lieu pendant le trajet ne touche pas au voyage (même objet, même départ, même durée totale, même destination)',t1.same&&t1.t0===t0.t0&&t1.tot===t0.tot&&t1.done===t0.done&&JSON.stringify(t1.dest)===JSON.stringify(t0.dest)&&t1.dur===t0.dur,JSON.stringify(t1));
 check('…et la récompense est bien donnée (une fois) pendant que le joueur reste en route',g.ev(`pdone.has('${kN}')`)&&g.ev('!!trav'));
 g.ev("tab='inv';panel()");
 const l1=s.q('#phtv')&&s.q('#phtv').textContent;
 g.ev('__now+=Math.max(1000,Math.round(trav.dur*.4));tickTravel()');   /* au moins 1 s (le temps restant s'affiche à la seconde) sans finir la case en cours, qu'elle dure 4 s ou 2 s (chemin) */
 const l2=s.q('#phtv')&&s.q('#phtv').textContent;
 check('un panneau ouvert (Sac) affiche le temps de voyage restant, et il diminue',!!l1&&/🚶/.test(l1)&&!!l2&&l1!==l2,l1+' → '+l2);
 g.ev("tab=null;panel()");
 check('la barre de voyage indique toujours le temps restant',/^Arrivée dans /.test(s.q('#tvt').textContent),s.q('#tvt').textContent);
 g.ev('__now+=trav.dur+5;tickTravel()');
 const t2=J(g,'({px,py,go:!!trav,dest:trav.dest,tot:trav.tot,rt:rtRes})');
 check('arrivée sur la case suivante : le trajet continue, même destination, même durée totale, rien en attente',t2.px===x+1&&t2.go&&JSON.stringify(t2.dest)===JSON.stringify(t0.dest)&&t2.tot===t0.tot&&t2.rt===null,JSON.stringify(t2));
 g.ev("var __kk=(px+1)+','+py;poi.set(__kk,'cairn')");
 g.ev('__now+=trav.dur+5;tickTravel()');
 check('arriver sur une case qui porte un lieu ne coupe pas le trajet et n’ouvre aucune fenêtre',g.ev('!!trav')&&!s.open()&&g.ev('rtRes')===null);
 let guard=0;while(g.ev('!!trav')&&guard++<40)g.ev('__now+=trav.dur+5;tickTravel()');
 check('le voyage va jusqu’à destination, sans arrêt intermédiaire',g.ev('px')===t0.dest[0]&&g.ev('py')===t0.dest[1]&&g.ev('!!trav')===false&&s.q('#tv').style.display==='none'&&!s.q('#mp').classList.contains('trv'));
 check('aucune fenêtre ouverte à l’arrivée à destination',!s.open());
 /* annulation */
 g.ev('go(__rv(pathTo(px-3,py)))');g.ev("$('tvc').onclick()");
 check('annuler le voyage replace la pastille (plus de trv) et laisse le joueur sur sa case',g.ev('!!trav')===false&&!s.q('#mp').classList.contains('trv'));
 check('aucune erreur JS',g.errs.length===0,String(g.errs[0]));}

console.log('\n[7] Sauvegarde et reprise');
{const s=start(22),{g,x,y}=s;
 const k=s.put(1,0,'cairn');
 g.ev(`pknow.add('${k}')`);g.ev(`dscPick('${k}')`);g.ev('dscOpt(0)');
 g.ev('saveGame(1)');
 const raw=g.w.localStorage.getItem('morvane_save_v2'),d=JSON.parse(raw);
 check('la sauvegarde contient les lieux découverts (pdone) et les noms connus (pknow)',d.pdone.includes(k)&&Array.isArray(d.pknow)&&d.pknow.includes(k),JSON.stringify([d.pdone,d.pknow]));
 check('aucun voyage en cours : pas de champ trav dans le fichier (il n’existe que pendant un voyage, phase corrective A)',!('trav' in d)&&!('trav' in d.P));
 const g2=G(23,raw);g2.ev('loadGame()');
 check('rechargement : lieux découverts et noms connus restitués, panneau remis à zéro sans erreur',g2.ev(`pdone.has('${k}')&&pknow.has('${k}')`)&&g2.ev('dsx.noted.size')===0&&g2.errs.length===0,String(g2.errs[0]));
 const old=JSON.parse(raw);delete old.pknow;
 const g3=G(24,JSON.stringify(old));g3.ev('loadGame()');
 check('ancienne sauvegarde sans pknow : chargée avec un ensemble vide, sans erreur',g3.ev('pknow instanceof Set&&pknow.size')===0&&g3.errs.length===0,String(g3.errs[0]));
 const junk=JSON.parse(raw);junk.pknow=[1,null,{},'3,3'];
 const g4=G(25,JSON.stringify(junk));g4.ev('loadGame()');
 check('pknow corrompu : seules les clés texte sont gardées',g4.ev('[...pknow].join("|")')==='3,3'&&g4.errs.length===0);
 /* voyage en cours au moment de la sauvegarde : depuis la phase corrective A il est sauvegardé (champ trav) ; on est à la dernière case atteinte ET le voyage reprend (détails : tests/save.test.js) */
 const s5=start(26),g5=s5.g;
 g5.ev('instant=false;var __now=1.7e12;Date.now=()=>__now;go(__rv(pathTo(px+4,py)))');g5.ev('__now+=trav.dur+5;tickTravel()');
 const at=g5.ev("px+','+py"),dest=g5.ev('trav.dest.join()'),left=g5.ev('trav.q.length');g5.ev('saveGame(1)');
 const g6=G(27,g5.w.localStorage.getItem('morvane_save_v2'));g6.ev('loadGame()');
 check('voyage en cours : rechargement à la dernière case atteinte, voyage repris vers la même destination, aucune fenêtre',g6.ev("px+','+py")===at&&g6.ev('trav!==null&&trav.dest.join()')===dest&&g6.ev('trav.q.length')===left&&g6.ev('zopen()')===false&&g6.errs.length===0,at+' vs '+g6.ev("px+','+py")+' ; destination '+dest+' vs '+g6.ev('trav&&trav.dest.join()'));
 check('aucune erreur JS',g.errs.length===0&&g5.errs.length===0,String(g.errs[0]||g5.errs[0]));}

console.log('\n[8] Exploration d’origine conservée');
{const s=start(28),{g,x,y}=s;
 g.ev("$('se').onclick()");
 check('« Explorer les alentours » est proposé en dernière ligne du panneau, avec 3 essais par case',/3 essais/.test(s.q('#dsb').textContent));
 g.ev('dscSearch()');
 check('« Fouiller » ouvre l’exploration d’origine (fenêtre « Alentours »), compte un essai, replie le panneau',s.open()===true&&g.ev("expl[px+','+py]")===1&&/Alentours/.test(s.q('#znt').textContent)&&g.ev('dsx.open')===0,s.q('#znt').textContent);
 g.ev('zclose()');g.ev('dscSearch();zclose();dscSearch();zclose()');
 g.ev("$('se').onclick()");
 check('après 3 essais sur la case, la ligne indique « fouillé chaque recoin » et n’a plus de bouton',/chaque recoin/.test(s.q('#dsb').textContent)&&!s.q('#dsb [data-a=se]'));
 const e=g.ev("expl[px+','+py]");g.ev('dscSearch()');
 check('un quatrième essai ne consomme rien et n’ouvre rien',g.ev("expl[px+','+py]")===e&&!s.open());
 g.ev('dscToggle()');
 g.ev('askTravel(px,py)');
 check('toucher sa propre case hors du village ouvre toujours la fenêtre de zone',s.open()===true);
 g.ev('zclose()');g.ev("px=START[0];py=START[1];lastB='v';hud();askTravel(px,py)");
 check('toucher sa propre case à Cendrebourg ouvre le plan sans la fenêtre générique',g.ev("tab==='vil'")&&s.open()===false&&!!s.q('#shp .vil-wrap'));
 check('aucune erreur JS',g.errs.length===0,String(g.errs[0]));}

console.log('\n[9] Interface : emplacement, garde-fous tactiles, style');
{const s=start(29),{g}=s;
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),css=fs.readFileSync(path.join(root,'css/style.css'),'utf8');
 check('le panneau est dans la carte (#mp), avant la barre de voyage, et chargé après zone.js',/id="mp"[\s\S]*id="dsc"[\s\S]*id="tv"/.test(html)&&html.indexOf('world/discovery.js')>html.indexOf('world/zone.js'));
 check('le style place la pastille au-dessus de la barre de voyage et laisse passer les touchers hors de ses boutons',/#mp\.trv #dsc\{--b:72px\}/.test(css)&&/#dsc\{[^}]*pointer-events:none/.test(css)&&/#dsh\{pointer-events:auto/.test(css)&&/#dsb\{pointer-events:auto/.test(css));
 check('zones tactiles d’au moins 44 px (pastille, boutons de la liste et des choix)',/#dsh\{[^}]*min-height:44px/.test(css)&&/#dsb \.dr button\{[^}]*height:44px/.test(css)&&/#dsb \.do button\{min-height:44px/.test(css));
 check('la fiche défile dans la carte sans dépasser (max-height, overflow, overscroll) et respecte la barre de voyage',/max-height:calc\(100% - var\(--b\) - 58px\)/.test(css)&&/#dsb\{[^}]*overflow-y:auto/.test(css)&&/overscroll-behavior:contain/.test(css));
 check('l’animation de notification respecte « réduire les animations »',/prefers-reduced-motion:reduce\)\{#dsc\.new #dsh\{animation:none/.test(css));
 s.put(0,-1,'ruines');g.ev('dscRender(1);dscToggle()');
 g.ev('var __n=5e12;Date.now=()=>__n;tLock=0');g.ev("document.querySelector('#dsb [data-a=pk]').click()");
 check('un toucher dans le panneau arme le garde-fou anti double toucher (tLock = l’instant du toucher)',g.ev('tLock')===5e12,String(g.ev('tLock')));
 check('le panneau ne gêne pas le jeu : aucune fenêtre (#zn), aucun écran de résultat (#cres) ouverts',getComputedDisplay(s,'#zn')!=='flex'&&!g.ev('!!C'));
 g.ev('dsx.sel=null;dsx.view="";dsx.open=0;dscRender(1)');
 check('aucune erreur JS',g.errs.length===0,String(g.errs[0]));}

console.log('\n[10] Coûts en temps de jeu figés : Explorer, consulter et découvrir sont gratuits ; Fouiller coûte 300 s ; le voyage n’est ni prolongé ni réinitialisé');
{const FIG="instant=false;var __now=1.7e12;Date.now=()=>__now;wxAt=function(){return null}";   /* horloge virtuelle ; météo neutralisée (ni dégâts ni déviation) : seul le temps est mesuré */
 const avance=(g,ms)=>{let r=ms;while(r>0){const i=Math.min(r,5000);g.ev(`__now+=${i};tickTravel()`);r-=i}};   /* par pas de 5 s, comme la boucle d'images appelle tickTravel */
 const fini=g=>{let n=0;while(g.ev('!!trav')&&n++<100)avance(g,5000)};
 const FT='({t0:trav.t0,tot:trav.tot,done:trav.done,dest:trav.dest,dur:trav.dur})';
 /* référence : 4 cases, aucune interaction */
 const sr=start(41),gr=sr.g;gr.ev(FIG);const T0=gr.ev('t');
 gr.ev('var __p=__rv(pathTo(px+4,py));var __cost=costOf(__p);var __N0=__now;go(__p)');
 const att=gr.ev('__cost*TRAVEL_S'),D=gr.ev('trav.dur'),tot0=gr.ev('trav.tot'),ech=[];
 let n=0;while(gr.ev('!!trav')&&n++<100){avance(gr,5000);ech.push([gr.ev('__now-__N0'),gr.ev('gt()')])}
 const REF=gr.ev('t')-T0;
 check('trajet de 4 cases sans interaction : le temps de jeu avance exactement du coût du trajet',REF===att&&att>0&&att*1000===4*D&&gr.ev('px')===sr.x+4,'Δt='+REF+' s, coût='+att+' s');
 check('…l’horloge continue suit le temps réel écoulé, sans saut ni retour en arrière ('+ech.length+' relevés)',ech.length>0&&ech.every(([e,v],i)=>Math.abs(v-(21600+T0+Math.min(e,att*1000)/1000))<1e-6&&(i===0||v>=ech[i-1][1])),JSON.stringify(ech.slice(0,3)));
 /* à l'arrêt : aucune action du panneau ne fait avancer le temps ; seule « Fouiller » coûte 300 s (3 essais, le 4e n'est plus proposé) */
 const si=start(42),gi=si.g;gi.ev(FIG);const ki=si.put(0,-1,'ruines'),tt=()=>gi.ev('t');
 const mesure=f=>{const a=tt();f();return tt()-a};
 check('« 🔍 Explorer » (3 appuis) ne consomme aucun temps de jeu',mesure(()=>{for(let i=0;i<3;i++)gi.ev("$('se').onclick()")})===0);
 check('replier puis déplier le panneau ne consomme aucun temps',mesure(()=>{gi.ev('dscToggle()');gi.ev('dscToggle()')})===0);
 check('consulter la découverte (fiche du lieu) puis revenir ne consomme aucun temps',mesure(()=>{gi.ev(`dscPick('${ki}')`);gi.ev('dscBack()')})===0);
 const xp0=gi.ev('P.xp');
 check('découvrir un lieu puis choisir (récompense) ne consomme aucun temps',mesure(()=>{gi.ev(`dscPick('${ki}')`);gi.ev('dscOpt(0)')})===0&&gi.ev('P.xp')>xp0);
 const f3=[1,2,3].map(()=>{const d=mesure(()=>gi.ev('dscSearch()')),ouv=gi.ev('zopen()');gi.ev('zclose()');return[d,ouv]});
 check('« Fouiller » conserve son coût : exactement 300 s à chacun des 3 essais, fenêtre ouverte à chaque fois',f3.every(([d,o])=>d===300&&o===true),JSON.stringify(f3));
 check('4e essai : plus proposé, ni temps ni fenêtre',mesure(()=>gi.ev('dscSearch()'))===0&&!si.open());
 /* en voyage : mêmes règles, et le voyage n'est ni réinitialisé ni prolongé */
 const sv=start(41),gv=sv.g;gv.ev(FIG);const kv=sv.put(1,-1,'ruines'),V0=gv.ev('t');
 gv.ev('var __p=__rv(pathTo(px+4,py));go(__p)');
 const garde=f=>{const a=J(gv,FT),t1=gv.ev('t');gv.ev('var __tr=trav');f();return{d:gv.ev('t')-t1,same:gv.ev('trav===__tr')&&JSON.stringify(J(gv,FT))===JSON.stringify(a),tot:gv.ev('trav.tot')}};
 avance(gv,D/3);
 const e1=garde(()=>gv.ev("$('se').onclick()"));
 check('en voyage : « Explorer » ne consomme aucun temps et ne touche pas au voyage',e1.d===0&&e1.same,JSON.stringify(e1));
 avance(gv,D*2/3);avance(gv,D/4);                       /* case 1 atteinte : les ruines sont au nord ; on lit un moment */
 const e2=garde(()=>{gv.ev(`dscPick('${kv}')`);gv.ev('dscOpt(0)')});
 check('en voyage : découvrir puis choisir ne consomme aucun temps et ne touche pas au voyage',e2.d===0&&e2.same,JSON.stringify(e2));
 avance(gv,D*3/4);                                      /* case 2 atteinte */
 const e3=garde(()=>gv.ev('dscSearch()'));gv.ev('zclose()');
 check('en voyage : « Fouiller » coûte 300 s et ne touche pas au voyage (ni t0, ni durée, ni total)',e3.d===300&&e3.same,JSON.stringify(e3));
 fini(gv);
 check('à l’arrivée : temps de jeu = trajet de référence + 300 s (Fouiller), rien d’autre',gv.ev('t')-V0===REF+300&&gv.ev('px')===sv.x+4&&gv.ev('trav')===null,'Δt='+(gv.ev('t')-V0)+' s, attendu '+(REF+300));
 check('le total du voyage n’a jamais été prolongé',e1.tot===tot0&&e2.tot===tot0&&e3.tot===tot0,[e1.tot,e2.tot,e3.tot,tot0].join(' / '));
 /* mode test ⚡ */
 const sm=start(43),gm=sm.g;gm.ev(FIG);gm.ev('instant=true');const M0=gm.ev('t');gm.ev('go(__rv(pathTo(px+4,py)))');
 check('mode test ⚡ : même coût en temps de jeu que la marche réelle',gm.ev('t')-M0===REF&&gm.ev('trav')===null&&gm.ev('px')===sm.x+4,'Δt='+(gm.ev('t')-M0));
 check('aucune erreur JS dans ces scénarios',[gr,gi,gv,gm].every(g=>g.errs.length===0),String([gr,gi,gv,gm].map(g=>g.errs[0]).filter(Boolean)[0]));}
console.log(`\n${ko?'✘':'✔'} ${ok} réussi(s), ${ko} échec(s)`);if(ko){console.log('Échecs :\n - '+fails.join('\n - '));process.exit(1)}
