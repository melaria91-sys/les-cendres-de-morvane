/* Carte de Cendrebourg (chantier C, V1 puis V2) : onglet « Village » du grimoire, rendu « ui » seulement (css/rendu-village.css).
   AUCUNE règle de jeu ici : ce module AFFICHE le plan et REDIRIGE les touchers vers des interactions qui existent déjà.
   V2 : le plan est un <canvas> dessiné UNE fois avec les outils de l'Atlas (world/atlas-village.js, déterministe : pas de Math.random) + un calque SVG transparent qui porte
   les zones tactiles, les étiquettes, les marques de quête et les textes (police du grimoire). L'onglet n'existe que dans Cendrebourg (villageTabOk) et jamais en combat.
     Auberge → repos complet (innRest, zone.js) + parler à Maëlle (qTalk) · Atelier → page du métier (crWorkOpen) · Place du village → liste des villageois (qTown)
     Herboriste / Clocher → parler à Hesper / Brun (qTalk), une fois rencontrés (QM) · Friches (les pâtures) → récoltes de la case (menu d'origine : recMenu / hvEntries), si le métier est ouvert et si la case en propose.
   La guérisseuse n'a qu'un emplacement réservé : aucun service pour l'instant.
   Rien n'est sauvegardé par ce module : tout vient de l'état existant (QM, position, trav, C). Données : src/data/village.js. */
let villageBmp=null,villageBmpS=0,villageRet='';   // plan dessiné (fabriqué une fois par échelle) · PNJ dont le « Retour » doit ramener à la carte
/* Ces quatre-là sont des FONCTIONS DÉCLARÉES (et non des const) : grShell() (ui/grimoire.js) interroge villageTabOk dès le chargement. Une déclaration de fonction est « hissée » :
   elle existe déjà quand tout le code est assemblé dans un seul fichier (dist/morvane.html), alors qu'une const y serait encore inaccessible (erreur « before initialization »). */
function villageOn(){return RENDU.on('ui')}
function villageHere(){return !!P&&map[py][px]=='v'}      // le héros est-il dans le village ?
function villageGo(){return villageHere()&&!trav&&!C}     // peut-il entrer dans un lieu maintenant ?
function villageTabOk(){return villageOn()&&!C&&villageHere()}   // l'onglet Village existe-t-il en ce moment ? (V2 : seulement dans Cendrebourg, jamais pendant un combat)
const villageRec=()=>villageHere()&&RECOLTES.some(r=>r.b=='v'&&rcCase(r,px+','+py)&&metOpen(r.mt));   // une récolte est-elle ouverte sur la case du héros (métier débloqué ; RCASES : toutes les cases du village n'en ont pas) ?
const villageSt=l=>l.k=='deco'?'deco':l.k=='res'?'res':l.k=='pnj'&&!QM.has(l.np)?'deco':l.k=='rec'&&!villageRec()?'deco':'act';   // act = touchable · res = réservé · deco = décor
const villageMark=l=>{if(!l.np||!QM.has(l.np))return'';if(l.a=='gens'){const m=qMarkAll();return m.includes('✅')?'✔':m.includes('❗')?'!':''}return qMc(l.np)};   // marqueur de quête (mêmes règles que ❗ / ✅)
const villageNote=()=>!villageHere()?'Tu es loin de Cendrebourg : reviens au village pour entrer dans ses lieux.':trav?'Tu es en route : arrête ta marche pour entrer dans un lieu.':'Touche un lieu pour y entrer.';

/* ---------- panneau : canvas (dessin) + calque SVG (touchers, étiquettes, textes) ---------- */
function villagePanel(){
 const go=villageGo();let s='';
 VILLE.L.forEach(l=>{const st=villageSt(l);if(st=='deco')return;
  const m=villageMark(l),w=Math.round(l.n.length*6.1+22),ty=Math.round(l.y+l.h/2-5),hx=l.x-l.w/2,hy=l.y-l.h/2;
  s+=`<g class="vb ${st}" role="button" tabindex="0" data-a="vb" data-b="${l.id}" aria-label="${l.n}${st=='res'?', emplacement réservé':''}"><rect class="vb-hit" x="${hx}" y="${hy}" width="${l.w}" height="${Math.round(l.h+14)}" rx="7" fill="transparent"/>`+
   `<rect class="vb-tag" x="${Math.round(l.x-w/2)}" y="${ty}" width="${w}" height="20" rx="5"/><text class="vb-txt" x="${l.x}" y="${ty+14.2}" text-anchor="middle" font-size="13.2" font-family="Georgia,serif">${l.n}</text>`+
   (m?`<g class="vb-mk ${m=='✔'?'ok':'new'}"><circle cx="${Math.round(l.x+l.w/2-4)}" cy="${Math.round(l.y-l.h/2+4)}" r="8"/><text x="${Math.round(l.x+l.w/2-4)}" y="${Math.round(l.y-l.h/2+8)}" text-anchor="middle" font-size="12">${m=='✔'?'✓':'!'}</text></g>`:'')+`</g>`});
 const tx=VILLE.T.map(o=>`<text class="${o.c}" x="${o.x}" y="${o.y}"${o.c=='vil-title'?' text-anchor="middle" letter-spacing="2.4"':''}${o.c=='vil-n'?' text-anchor="middle"':''} font-size="${o.s}" font-family="Georgia,serif"${o.rot?` transform="rotate(${o.rot} ${o.x} ${o.y})"`:''} aria-hidden="true">${o.t}</text>`).join('');
 return`<h2>Le village</h2><div class="vil-wrap"><canvas class="vil-cv" aria-hidden="true"></canvas><svg class="vil${go?'':' off'}" viewBox="0 0 ${VILLE.w} ${VILLE.h}" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Plan de Cendrebourg">${tx}${s}</svg></div>`+
  `<p class="vil-note" aria-live="polite">${villageNote()}</p>`}
/* dessin du plan dans le <canvas> du panneau : fabriqué une fois (feuille hors écran) à l'échelle de l'écran, puis simplement recopié à chaque ouverture ; appelée par panel() après grShell() (la page est alors affichée et mesurable) */
function villagePaint(){const cv=document.querySelector('#shp canvas.vil-cv');if(!cv)return;
 const w=cv.clientWidth||VILLE.w,S=Math.min(2.5,Math.max(1.5,Math.ceil(dd()*w/VILLE.w*4)/4));
 if(!villageBmp||villageBmpS!==S){const b=document.createElement('canvas');b.width=Math.round(VILLE.w*S);b.height=Math.round(VILLE.h*S);atlVillageDraw(b.getContext('2d'),S);villageBmp=b;villageBmpS=S}
 cv.width=villageBmp.width;cv.height=villageBmp.height;cv.getContext('2d').drawImage(villageBmp,0,0)}
addEventListener('resize',()=>{if(tab=='vil')villagePaint()});   // rotation / redimensionnement : la feuille est refaite à la nouvelle échelle (sinon le plan resterait flou au changement de taille)

/* ---------- interactions : on redirige vers ce qui existe ---------- */
function villageEnter(){if(C||!P||!villageHere())return;tab='vil';selIt=null;$('sh').scrollTop=0;panel()}   // « Entrer dans le village » (bouton de l'Atlas) ou onglet Village
function villageSay(t){const e=$('shp').querySelector('.vil-note');if(!e)return;e.textContent=t;e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit')}   // message passager (le texte d'état revient au prochain dessin)
const villageBack=(b,h)=>(quests(),zshow(regionName(px,py),h,[['Retour au village',zclose]]));   // fin de fenêtre quand on vient de la carte
function villageInn(){const o=[['🍺 Dormir à l\'auberge (repos complet)',()=>innRest('v',villageBack)]];
 if(QM.has('maelle'))o.push(['🗣️ Parler à '+QN.maelle.n+qMark('maelle'),()=>{villageRet='maelle';qTalk('maelle')}]);
 o.push(['Retour au village',zclose]);zshow('🍺 Auberge',"<p>Une lumière vacille à l'auberge. Un lit propre t'y attend.</p>",o)}
function villageGather(){const rm=recMenu();if(!rm.length)return villageSay("Rien à récolter ici pour l'instant.");   // récoltes des friches de Cendrebourg : mêmes entrées que le menu d'origine du village (hvEntries), « Retour » vers cette liste
 let h='<p>Des friches où poussent encore herbes, racines et plantes. Que veux-tu récolter ?</p>';[...new Set(rm.map(x=>x.rc.mt))].forEach(mt=>{if(MET[mt].tp)h+=tipP(MET[mt].ti||'metier_'+mt,MET[mt].tp)});
 zshow('🌱 Friches de Cendrebourg',h,hvEntries(rm,villageGather).concat([['Retour au village',zclose]]))}
function villageWork(){const e=ateliersIci();if(e.length==1)return crWorkOpen(e[0].mt);
 zshow('🔨 Atelier du village','<p>'+ATELIERS.find(a=>a.id=='village').t+'</p>',e.map(x=>[x.a.e+' '+x.a.n+' : '+MET[x.mt].n,()=>{zclose();crWorkOpen(x.mt)}]).concat([['Retour au village',zclose]]))}
function villageTap(id){
 if(C||!P||zopen())return;
 const l=VILLE.L.find(x=>x.id==id);if(!l)return;
 if(l.k=='res')return villageSay("Cet emplacement est réservé : la guérisseuse n'est pas encore installée à Cendrebourg.");
 if(villageSt(l)!='act')return;
 if(!villageGo())return villageSay(villageNote());
 if(l.a=='auberge')villageInn();else if(l.a=='atelier')villageWork();else if(l.a=='gens'){villageRet='*';qTown()}else if(l.a=='recolte')villageGather();else{villageRet=l.np;qTalk(l.np)}}
$('sh').addEventListener('keydown',e=>{if(e.key!='Enter'&&e.key!=' ')return;const b=e.target.closest&&e.target.closest('g[data-a="vb"]');if(b){e.preventDefault();villageTap(b.getAttribute('data-b'))}});   // clavier (essais sur ordinateur)
