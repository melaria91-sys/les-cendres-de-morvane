/* Carte de Cendrebourg : onglet « Village » du grimoire, rendu « ui » seulement (css/rendu-village.css).
   AUCUNE règle de jeu ici : ce module AFFICHE le plan et REDIRIGE les touchers vers des interactions qui existent déjà.
   V2 : le plan est un <canvas> dessiné UNE fois avec les outils de l'Atlas (world/atlas-village.js, déterministe : pas de Math.random) + un calque SVG transparent qui porte
   les zones tactiles, les étiquettes, les marques de quête et les textes (police du grimoire). L'onglet n'existe que dans Cendrebourg (villageTabOk) et jamais en combat.
     Auberge → repos complet + parler à Maëlle · Atelier → page du métier (crWorkOpen) · Place → Aldric et ses conseils · Panneau → commandes
     Herboriste / Clocher → soins rapides et dialogue de Hesper / dialogue de Brun, une fois rencontrés (QM) · Friches → récoltes de la case (recMenu / hvEntries), si le métier est ouvert et si la case en propose.
   L'emplacement de la prêtresse reste réservé : aucun service pour l'instant.
   Rien n'est sauvegardé par ce module : tout vient de l'état existant (QM, position, trav, C). Données : src/data/village.js. */
let villageBmp=null,villageBmpS=0,villageBmpStage=-1,villageRet='';   // plan dessiné (fabriqué une fois par échelle et étape de récit) · PNJ dont le « Retour » doit ramener à la carte
/* Ces quatre-là sont des FONCTIONS DÉCLARÉES (et non des const) : grShell() (ui/grimoire.js) interroge villageTabOk dès le chargement. Une déclaration de fonction est « hissée » :
   elle existe déjà quand tout le code est assemblé dans un seul fichier (dist/morvane.html), alors qu'une const y serait encore inaccessible (erreur « before initialization »). */
function villageOn(){return RENDU.on('ui')}
function villageHere(){return !!P&&map[py][px]=='v'}      // le héros est-il dans le village ?
function villageGo(){return villageHere()&&!trav&&!C}     // peut-il entrer dans un lieu maintenant ?
function villageTabOk(){return villageOn()&&!C&&villageHere()}   // l'onglet Village existe-t-il en ce moment ? (V2 : seulement dans Cendrebourg, jamais pendant un combat)
const villageRec=()=>villageHere()&&RECOLTES.some(r=>r.b=='v'&&rcCase(r,px+','+py)&&metOpen(r.mt));   // une récolte est-elle ouverte sur la case du héros (métier débloqué ; RCASES : toutes les cases du village n'en ont pas) ?
const villageSt=l=>l.k=='deco'?'deco':l.k=='res'?'res':l.k=='pnj'&&!QM.has(l.np)?'deco':l.k=='rec'&&!villageRec()?'deco':'act';   // marchand et panneau visibles dès le début ; l'accès au marchand dépend de l'état économique
const villageMark=l=>{if(!l.np||!QM.has(l.np))return'';if(l.a=='gens'){const m=qMarkAll();return m.includes('✅')?'✔':m.includes('❗')?'!':''}return qMc(l.np)};   // marqueur de quête (mêmes règles que ❗ / ✅)
const villageNote=()=>!villageHere()?'Tu es loin de Cendrebourg : reviens au village pour entrer dans ses lieux.':trav?'Tu es en route : arrête ta marche pour entrer dans un lieu.':'Touche un lieu pour y entrer.';

/* ---------- panneau : canvas (dessin) + calque SVG (touchers, étiquettes, textes) ---------- */
function villagePanel(){
 const go=villageGo();let s='';
 VILLE.L.forEach(l=>{const st=villageSt(l);if(st=='deco')return;
  const m=villageMark(l),label=l.id=='clocher'&&QM.has('brun')?(QS.m4&&QS.m4.s==2?'Tour du mage':'Clocher restauré'):l.n,w=Math.round(label.length*6.1+22),ty=Math.round(l.y+l.h/2-5),hx=l.x-l.w/2,hy=l.y-l.h/2;
  s+=`<g class="vb ${st}" role="button" tabindex="0" data-a="vb" data-b="${l.id}" aria-label="${label}${st=='res'?', emplacement réservé':''}"><rect class="vb-hit" x="${hx}" y="${hy}" width="${l.w}" height="${Math.round(l.h+14)}" rx="7" fill="transparent"/>`+
   `<rect class="vb-tag" x="${Math.round(l.x-w/2)}" y="${ty}" width="${w}" height="20" rx="5"/><text class="vb-txt" x="${l.x}" y="${ty+14.2}" text-anchor="middle" font-size="13.2" font-family="Georgia,serif">${label}</text>`+
   (m?`<g class="vb-mk ${m=='✔'?'ok':'new'}"><circle cx="${Math.round(l.x+l.w/2-4)}" cy="${Math.round(l.y-l.h/2+4)}" r="8"/><text x="${Math.round(l.x+l.w/2-4)}" y="${Math.round(l.y-l.h/2+8)}" text-anchor="middle" font-size="12">${m=='✔'?'✓':'!'}</text></g>`:'')+`</g>`});
 const tx=VILLE.T.map(o=>`<text class="${o.c}" x="${o.x}" y="${o.y}"${o.c=='vil-title'?' text-anchor="middle" letter-spacing="2.4"':''}${o.c=='vil-n'?' text-anchor="middle"':''} font-size="${o.s}" font-family="Georgia,serif"${o.rot?` transform="rotate(${o.rot} ${o.x} ${o.y})"`:''} aria-hidden="true">${o.t}</text>`).join('');
 return`<h2>Le village</h2><div class="vil-wrap"><canvas class="vil-cv" aria-hidden="true"></canvas><svg class="vil${go?'':' off'}" viewBox="0 0 ${VILLE.w} ${VILLE.h}" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Plan de Cendrebourg">${tx}${s}</svg></div>`+
  `<p class="vil-note" aria-live="polite">${villageNote()}</p>`}
/* dessin du plan dans le <canvas> du panneau : fabriqué une fois (feuille hors écran) à l'échelle de l'écran, puis simplement recopié à chaque ouverture ; appelée par panel() après grShell() (la page est alors affichée et mesurable) */
function villagePaint(){const cv=document.querySelector('#shp canvas.vil-cv');if(!cv)return;
 const w=cv.clientWidth||VILLE.w,S=Math.min(2.5,Math.max(1.5,Math.ceil(dd()*w/VILLE.w*4)/4)),stage=QM.has('brun')?(QS.m4&&QS.m4.s==2?2:1):0;
 if(!villageBmp||villageBmpS!==S||villageBmpStage!==stage){const b=document.createElement('canvas');b.width=Math.round(VILLE.w*S);b.height=Math.round(VILLE.h*S);atlVillageDraw(b.getContext('2d'),S);villageBmp=b;villageBmpS=S;villageBmpStage=stage}
 cv.width=villageBmp.width;cv.height=villageBmp.height;cv.getContext('2d').drawImage(villageBmp,0,0)}
addEventListener('resize',()=>{if(tab=='vil')villagePaint()});   // rotation / redimensionnement : la feuille est refaite à la nouvelle échelle (sinon le plan resterait flou au changement de taille)

/* ---------- interactions : on redirige vers ce qui existe ---------- */
function villageEnter(){if(C||!P||!villageHere())return;tab='vil';selIt=null;$('sh').scrollTop=0;panel()}   // « Entrer dans le village » (bouton de l'Atlas) ou onglet Village
function villageSay(t){const e=$('shp').querySelector('.vil-note');if(!e)return;e.textContent=t;e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit')}   // message passager (le texte d'état revient au prochain dessin)
const villageBack=(b,h)=>(quests(),zshow(regionName(px,py),h,[['Retour au village',zclose]]));   // fin de fenêtre quand on vient de la carte
function villageSquare(){zshow('🏘️ Place du village',"<p>Aldric, le maire, se tient près de la fontaine. Parle-lui de ses quêtes ou des services du village.</p>",[['🗣️ Parler à Aldric'+qMark('aldric'),()=>{villageRet='aldric';qTalk('aldric')}],['Retour au village',zclose]])}
function villageInn(){zshow('🍺 Auberge',"<p>Maëlle t'accueille à l'intérieur de l'auberge. Parle-lui pour discuter ou demander une chambre.</p>",[['🗣️ Parler à Maëlle'+qMark('maelle'),()=>{QM.add('maelle');villageRet='maelle';qTalk('maelle')}],['Retour au village',zclose]])}
function villageGather(){const rm=recMenu();if(!rm.length)return villageSay("Rien à récolter ici pour l'instant.");   // récoltes des friches de Cendrebourg : mêmes entrées que le menu d'origine du village (hvEntries), « Retour » vers cette liste
 let h='<p>Des friches où poussent encore herbes, racines et plantes. Que veux-tu récolter ?</p>';[...new Set(rm.map(x=>x.rc.mt))].forEach(mt=>{if(MET[mt].tp)h+=tipP(MET[mt].ti||'metier_'+mt,MET[mt].tp)});
 zshow('🌱 Friches de Cendrebourg',h,hvEntries(rm,villageGather).concat([['Retour au village',zclose]]))}
function villageWork(){const e=ateliersIci();if(e.length==1)return crWorkOpen(e[0].mt);
 zshow('🔨 Atelier du village','<p>'+ATELIERS.find(a=>a.id=='village').t+'</p>',e.map(x=>[x.a.e+' '+x.a.n+' : '+MET[x.mt].n,()=>{zclose();crWorkOpen(x.mt)}]).concat([['Retour au village',zclose]]))}
function ecoMerchantPanel(section='home',notice='',previewId=''){
 ecoShopNorm();
 const o=[],priceTag=n=>`<span class="shop-price">🪙 ${n} écus</span>`,
  shopRow=(label,price,detail)=>`<span class="shop-copy"><b>${label}</b><small>${detail}</small></span>${priceTag(price)}`;
 let h=notice?`<p class="shop-notice" role="status">${notice}</p>`:'';
 if(section=='home'){
  h+='<p>Mes réserves sont limitées. Que veux-tu faire ?</p>';
  o.push(['🛒 Acheter',()=>ecoMerchantPanel('buy'),'shop-category'],['📦 Vendre',()=>ecoMerchantPanel('sell'),'shop-category'],['🚪 Partir',zclose,'shop-category']);
 }else if(section=='buy'){
  h+='<p>Choisis un objet à acheter. Le stock est limité.</p>';
  ECONOMIE.marchand.filter(ecoShopAvailable).forEach(s=>{
   const q=ecoShopStock(s.id);
   const it=s.it&&IT(s.it),detail=it?`${q?'Stock : '+q:'Épuisé'} · ${RAR[it.r][0]}`:q?'Stock : '+q:'Épuisé';
   o.push([shopRow(s.e+' '+s.n,s.p,detail),()=>{
    if(it)return ecoMerchantPanel('preview','',s.id);
    if(q<1)return ecoMerchantPanel('buy','Cet article est épuisé.');
    if(P.ecu<s.p)return ecoMerchantPanel('buy','Il te manque des écus pour cet achat.');
    if(!canAdd(s.n))return ecoMerchantPanel('buy','Ton sac est plein : libère une place avant cet achat.');
    if(ecoBuy(s.id))return ecoMerchantPanel('buy','Achat effectué.');
    ecoMerchantPanel('buy','La transaction n’a pas pu être sauvegardée.');
   },'shop-option']);
  });
  o.push(['↩ Retour aux catégories',()=>ecoMerchantPanel('home'),'shop-nav'],['🚪 Partir',zclose,'shop-category']);
 }else if(section=='preview'){
  const s=ECONOMIE.marchand.find(x=>x.id===previewId),it=s&&s.it&&IT(s.it);
  if(!s||!it)return ecoMerchantPanel('buy','Cet équipement n’est plus disponible.');
  const old=P.eq[it.slot],cmp=itCmp(it,old),verdict=VERD[cmp.v],slot=SLOTS.find(x=>x[0]===it.slot),q=ecoShopStock(s.id),owned=ecoShopOwned(it);
  let blocked=owned?'Tu possèdes déjà cet équipement.':!ecoShopAvailable(s)?'Cet équipement n’est pas encore débloqué.':q<1?'Cet article est épuisé.':P.ecu<s.p?'Il te manque des écus pour cet achat.':inv.length>=BAG?'Ton sac est plein : libère une place avant l’achat.':'';
  h+=`<section class="shop-preview"><h3>${it.e} ${it.n}</h3><p>${RAR[it.r][0]} · ${slot?slot[1]:it.slot} · 🪙 ${s.p} écus</p><p class="shop-verdict">${verdict[0]}</p><p>${old?'Actuellement porté : '+old.n+'.':'Cet emplacement est libre.'}</p><div class="cm">${cmp.ch}</div>${blocked?`<p class="shop-notice" role="status">${blocked}</p>`:''}</section>`;
  o.push([`✔ Confirmer l’achat · ${s.p} écus`,()=>{
   if(ecoBuy(s.id))return ecoMerchantPanel('buy','Achat effectué : '+it.n+' ajouté au sac.');
   ecoMerchantPanel('preview','L’achat n’a pas été effectué. Vérifie le stock, le solde et la place dans le sac.',s.id);
  },blocked?'shop-option lk':'shop-option'],['↩ Annuler',()=>ecoMerchantPanel('buy'),'shop-nav']);
 }else{
  h+='<p>Choisis un objet à vendre. Les objets réservés aux quêtes et ceux que tu portes ne sont pas repris.</p>';
  let count=0;
  Object.keys(ECONOMIE.resVente).forEach(id=>{
   const m=rsGet(id),q=resQty(id);if(!m||!q)return;
   const free=q-ecoReservedResource(id);if(free<1)return;
   count++;
   o.push([shopRow(m.e+' '+m.n,ECONOMIE.resVente[id],'Quantité : '+free+' · prix par unité'),()=>{
    if(ecoSellResource(id,1))return ecoMerchantPanel('sell','Vente effectuée : 1 '+m.n+'.');
    ecoMerchantPanel('sell','La ressource ne peut pas être vendue (elle est réservée ou la transaction a échoué).');
   },'shop-option']);
  });
  inv.forEach((row,i)=>{
   if(!ecoEquipmentSellable(row))return;
   const it=IT(row[4]),price=ecoEquipPrice(it)*Math.max(1,row[2]||1);count++;
   o.push([shopRow(row[1]+' '+row[0],price,'Vendre la pile entière · quantité : '+Math.max(1,row[2]||1)),()=>{
    if(ecoSellEquipment(i))return ecoMerchantPanel('sell','Vente effectuée : '+row[0]+'.');
    ecoMerchantPanel('sell','La transaction n’a pas pu être sauvegardée.');
   },'shop-option']);
  });
  if(!count)h+='<p class="shop-empty">Tu n’as aucun objet disponible à vendre.</p>';
  o.push(['↩ Retour aux catégories',()=>ecoMerchantPanel('home'),'shop-nav'],['🚪 Partir',zclose,'shop-category']);
 }
 zshow('🛒 Marchand',h,o);
}
function ecoHesperPanel(notice=''){
 const missing=Math.max(0,P.hpm-P.hp);
 const rapid=ECONOMIE.services.hesperRapide;
 const o=[
  ['🩹 Soins rapides · '+rapid+' écus'+(missing?' · '+missing+' PV manquants':' · PV complets'),()=>{
   if(!missing)return ecoHesperPanel('Tu n’as pas de blessure à soigner.');
   if(ecoHesperCare('rapide'))return ecoHesperPanel('Soin rapide effectué.');
   if(P.ecu<rapid)return ecoHesperPanel('Il te manque des écus pour payer ce soin.');
   ecoHesperPanel('Le soin n’a pas pu être sauvegardé. Réessaie.');
  }],
  ['🗣️ Parler à Hesper',()=>{villageRet='hesper';qTalk('hesper')}],
  ['Retour',zclose]
 ];
 zshow("🧙 Hesper",(notice?`<p class="shop-notice" role="status">${notice}</p>`:'')+"<p>Je peux panser tes blessures rapidement. Tes points de vie sont "+Math.round(P.hp)+" / "+P.hpm+".</p>",o);
}
function villageMageTower(){const awake=QS.m4&&QS.m4.s==2;zshow(awake?'🏰 Tour du mage':'🔔 Clocher restauré',awake?'<p>La cloche retrouvée a réveillé les runes de la tour. Une lumière bleue monte désormais jusqu’à la flèche. Brun garde l’entrée, et le mage t’attend sous la voûte.</p>':'<p>Brun a consolidé le vieux clocher et rouvert la porte. La chambre haute reste silencieuse ; le battant de la cloche semble lié à ce lieu.</p>',[['✨ Entrer dans la tour',()=>magePanel()],['🔔 Parler à Brun',()=>{villageRet='brun';qTalk('brun')}],['Retour au village',zclose]])}
function villageTap(id){
 if(C||!P||zopen())return;
 const l=VILLE.L.find(x=>x.id==id);if(!l)return;
 if(l.k=='res')return villageSay("Cet emplacement est réservé : la guérisseuse n'est pas encore installée à Cendrebourg.");
 if(villageSt(l)!='act')return;
 if(!villageGo())return villageSay(villageNote());
 if(l.a=='auberge')villageInn();else if(l.a=='atelier')villageWork();else if(l.a=='marchand'){if(!ecoMerchantUnlocked())return villageSay("Le marchand n'est pas encore installé à Cendrebourg.");ecoMerchantPanel()}else if(l.a=='commandes')ecoContractsPanel();else if(l.a=='pnj'&&l.np=='hesper')ecoHesperPanel();else if(l.id=='clocher'&&QM.has('brun'))villageMageTower();else if(l.a=='gens')villageSquare();else if(l.a=='recolte')villageGather();else{villageRet=l.np;qTalk(l.np)}}
$('sh').addEventListener('keydown',e=>{if(e.key!='Enter'&&e.key!=' ')return;const b=e.target.closest&&e.target.closest('g[data-a="vb"]');if(b){e.preventDefault();villageTap(b.getAttribute('data-b'))}});   // clavier (essais sur ordinateur)
