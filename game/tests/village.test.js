'use strict';
/* Plan de Cendrebourg (chantier C, V1) — jsdom, sans rendu : bouton d'Atlas « Entrer dans le village », onglet Village à la place de l'onglet Combat hors combat,
   lieux qui ouvrent les interactions EXISTANTES (auberge, atelier, villageois, PNJ), emplacement réservé, maisons décoratives, garde-fous (loin du village, en marche, combat),
   fenêtres d'origine du village intactes, sauvegarde inchangée, dessin déterministe et bien formé.
   Usage : node tests/village.test.js [racine] */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
console.log('Racine testée :',root);
const src=f=>fs.readFileSync(path.join(root,f),'utf8');
const q=(g,s)=>g.w.document.querySelector(s),qa=(g,s)=>[...g.w.document.querySelectorAll(s)];
const mk=(o={})=>{const g=loadGame(root,Object.assign({seed:3},o));g.ev("csStart('g')");g.ev('zclose()');return g};   /* partie neuve, fenêtre d'accueil refermée */
const loadSave=(txt,seed=8)=>{const g=loadGame(root,{seed,save:txt});g.w.document.getElementById('ld').click();g.ev('zclose()');return g};
const click=(g,el)=>el.dispatchEvent(new g.w.MouseEvent('click',{bubbles:true,cancelable:true}));
const tap=(g,id)=>{const e=q(g,`#shp [data-b="${id}"] .vb-hit`)||q(g,`#shp [data-b="${id}"]`);if(!e)return false;click(g,e);return true};   /* toucher un lieu du plan */
const zb=(g,re)=>qa(g,'#zno button').find(b=>re.test(b.textContent));       /* bouton d'une fenêtre de zone */
const zbs=g=>qa(g,'#zno button').map(b=>b.textContent.trim());
const zt=g=>g.ev("zopen()?$('znt').textContent:''");
const enter=g=>{q(g,'#re').click()};
const snap=g=>g.ev("JSON.stringify([t,P.hp,P.mp,inv.length,[...QM].sort(),px,py])");
const sv=g=>JSON.parse(g.w.localStorage.getItem('morvane_save_v2')),strip=d=>{const c=JSON.parse(JSON.stringify(d));delete c.ts;delete c.sid;delete c.rev;return c}   /* rev = compteur de révision : il avance à chaque sauvegarde d'une MÊME partie */;
const keys=g=>{const s=g.w.localStorage,r=[];for(let i=0;i<s.length;i++)r.push(s.key(i));return r.sort()};
const away=g=>g.ev("(()=>{for(let x=5;x<N;x++)if(map[3][x]=='c'){px=x;py=3;hud();return 1}return 0})()");   /* hors du village, sur un champ */
const fakeTrav=g=>g.ev("trav={x:px+1,y:py,t0:Date.now(),dur:1000,tot:1000,done:0,dest:[px+1,py],q:[],re:false}");
const errs=[];

/* ---------- 1. données et sources ---------- */
{const g=mk(),V=g.ev('JSON.parse(JSON.stringify(VILLE))'),ids=V.L.map(l=>l.id);
 check('dimensions : plan agrandi à 420 × 500, proche du format Atlas et adapté au panneau mobile',V.w===420&&V.h===500&&src('css/rendu-village.css').includes('padding-top:119.0476%'));
 check('géométrie : auberge, tableau et atelier ont des zones de toucher séparées',(()=>{const a=V.L.filter(l=>l.k!='deco');return a.every((l,i)=>a.slice(i+1).every(r=>l.x+l.w/2<=r.x-r.w/2||r.x+r.w/2<=l.x-l.w/2||l.y+(l.h+14)/2<=r.y-(r.h+14)/2||r.y+(r.h+14)/2<=l.y-(l.h+14)/2))&&(()=>{const q=V.L.find(l=>l.id=='commandes'),inn=V.L.find(l=>l.id=='auberge');return Math.abs(q.x-inn.x)>100&&q.y>inn.y})()})());
 check('données : identifiants uniques, natures valides (act / pnj / res / rec / deco), actions connues',new Set(ids).size===ids.length&&V.L.every(l=>['act','pnj','res','rec','deco'].includes(l.k))&&V.L.filter(l=>l.k=='act'||l.k=='pnj'||l.k=='rec').every(l=>['auberge','atelier','gens','pnj','marchand','commandes','recolte'].includes(l.a)),JSON.stringify(V.L.map(l=>[l.id,l.k,l.a])));
 check('données : chaque PNJ lié existe dans le jeu (QN) et habite le village',V.L.filter(l=>l.np).length>=4&&V.L.filter(l=>l.np).every(l=>g.ev(`!!QN['${l.np}']&&QN['${l.np}'].l=='v'`)));
 check('données : tous les lieux tiennent dans le cadre du plan',V.L.every(l=>l.x-l.w/2>=0&&l.x+l.w/2<=V.w&&l.y-l.h/2>=0&&l.y+l.h/2<=V.h));
 check('données : zones tactiles ≥ 56 unités (≥ 44 px sur un petit iPhone) pour tout lieu touchable',V.L.filter(l=>l.k!='deco').every(l=>l.w>=56&&l.h>=56));
 check('données : les maisons sans fonction (deco) n\'ont ni action ni PNJ ; les lieux fonctionnels ont une action',V.L.filter(l=>l.k=='deco').length>=3&&V.L.filter(l=>l.k=='deco').every(l=>!l.a&&!l.np)&&V.L.filter(l=>l.k=='act'||l.k=='pnj').every(l=>l.a));
 check('données : un emplacement est réservé à la future prêtresse (aucune action, aucun PNJ : pas de service en V1)',(()=>{const r=V.L.find(l=>l.id=='pretesse');return !!r&&r.k=='res'&&r.n=='Prêtresse'&&!r.a&&!r.np})());
 check('données : lieux fonctionnels = place, panneau, auberge, atelier, marchand, herboriste et clocher',JSON.stringify(V.L.filter(l=>l.k=='act'||l.k=='pnj').map(l=>l.id).sort())===JSON.stringify(['atelier','auberge','clocher','commandes','herbo','marchand','place']));
 check('aucun Math.random dans le plan (données ni interface) : dessin 100 % déterministe',!/Math\.random\s*\(/.test(src('src/data/village.js')+src('src/ui/village.js')));
 const idx=src('index.html'),i=s=>idx.indexOf(s);
 check('index : données du village avant l\'interface ; interface après panels / grimoire / worldmap, avant exploration.js, zone.js et main.js ; feuille de style chargée après celle du grimoire',i('src/data/village.js')>0&&i('src/data/village.js')<i('src/ui/village.js')&&['src/ui/panels.js','src/ui/grimoire.js','src/ui/worldmap.js'].every(f=>i(f)<i('src/ui/village.js'))&&['src/world/exploration.js','src/world/zone.js','src/main.js'].every(f=>i('src/ui/village.js')<i(f))&&i('css/rendu-grimoire.css')<i('css/rendu-village.css'));
 check('index : bouton d\'onglet Village juste après Combat, caché au départ',/<button data-t="fight" hidden>[^]*?<\/button><button data-t="vil" hidden>/.test(idx));
 const gr=src('css/rendu-grimoire.css'),vc=src('css/rendu-village.css'),off=(css,t,re)=>{const m=new RegExp(`data-t=${t}\\]\\{[^}]*?top:calc\\(var\\(--g-tt\\) \\+ (\\d+)px\\)`,'g');const r=[];let x;while((x=m.exec(css)))r.push(+x[1]);return r};
 check('CSS : l\'onglet Village a EXACTEMENT les décalages de l\'onglet Combat (portrait et paysage)',JSON.stringify(off(gr,'fight'))==='[160,152]'&&JSON.stringify(off(vc,'vil'))===JSON.stringify(off(gr,'fight')),JSON.stringify([off(gr,'fight'),off(vc,'vil')]));
 check('CSS : tout est sous html.rn-ui (l\'ancien rendu n\'est pas touché)',vc.split('\n').filter(l=>/^\s*html|^ html/.test(l)).every(l=>/html\.rn-ui/.test(l)));
 errs.push(...g.errs);
}

/* ---------- 2. dessin : bien formé, déterministe ---------- */
{const g1=mk({seed:3}),g2=mk({seed:77});enter(g1);enter(g2);
 const html=g1.ev("$('shp').innerHTML"),svg=(/<svg[^]*<\/svg>/.exec(html)||[''])[0],doc=new g1.w.DOMParser().parseFromString(svg,'image/svg+xml');
 check('plan : le SVG est un XML bien formé (aucune erreur d\'analyse)',svg.length>1000&&!doc.querySelector('parsererror'));
 check('plan : poids raisonnable pour un iPhone (< 90 Ko, < 900 nœuds)',svg.length<90000&&doc.querySelectorAll('*').length<900,svg.length+' o / '+doc.querySelectorAll('*').length+' nœuds');
 const svg2=(/<svg[^]*<\/svg>/.exec(g2.ev("$('shp').innerHTML"))||[''])[0];
 check('plan : dessin déterministe (deux parties de graines différentes donnent exactement le même plan)',svg===svg2);
 check('plan : tous les lieux touchables sont des boutons accessibles (role, tabindex, libellé)',qa(g1,'#shp .vb').length>=4&&qa(g1,'#shp .vb').every(e=>e.getAttribute('role')=='button'&&e.getAttribute('tabindex')=='0'&&e.getAttribute('aria-label')&&e.getAttribute('data-a')=='vb'));
 check('plan : l\'en-tête du panneau est celui de l\'onglet (Le village) et le plan est annoncé (aria-label)',/<h2>Le village<\/h2>/.test(html)&&/aria-label="Plan de Cendrebourg"/.test(html));
 const desc=q(g1,'#shp .vil-desc');
 check('plan : description courte sous la carte avec les habitants et leurs lieux',!!desc&&html.indexOf('vil-desc')>html.indexOf('vil-wrap')&&desc.textContent.length<180&&['Aldric','place','Maëlle','auberge','forgeron','atelier','Hesper','herboristerie','Brun','clocher'].every(s=>desc.textContent.includes(s)));
 check('plan : bouton « Quitter le village » retourne à l’Atlas',(()=>{const b=q(g1,'#shp .vil-exit');if(!b||b.textContent.trim()!='Quitter le village')return false;click(g1,b);return g1.ev('tab===null')&&g1.ev("$('sh').dataset.t==='atl'")})());
 errs.push(...g1.errs,...g2.errs);
}

/* ---------- 3. bouton « Entrer dans le village » (Atlas) ---------- */
{const g=mk();
 const re=g.ev("$('re').textContent");
 check('Atlas, au village : le bouton s\'appelle « Entrer dans le village » (plus d\'« Auberge »), avec la marque de quête',re.startsWith('Entrer dans le village')&&!/Auberge/.test(re)&&/[❗✅]/.test(re),re);
 check('Atlas, au village : le bouton passe sur deux lignes sans rien couper (classe vil)',g.ev("$('re').classList.contains('vil')"));
 enter(g);
 check('toucher « Entrer dans le village » : ouvre le plan (tab = vil), aucune fenêtre de zone, onglet Village actif',g.ev("tab==='vil'&&!zopen()")&&q(g,'nav [data-t="vil"]').classList.contains('on')&&g.ev("document.getElementById('sh').dataset.t==='vil'")&&g.ev("document.getElementById('sh').style.display==='block'"));
 check('le plan se ferme avec ✕ (retour à l\'Atlas)',(()=>{click(g,q(g,'#shp [data-a="cl"]'));return g.ev("tab===null")})());
 away(g);
 check('hors du village : le bouton redevient « 🔥 Camp » et ne touche pas au plan',g.ev("$('re').textContent")==='🔥 Camp'&&!g.ev("$('re').classList.contains('vil')"));
 q(g,'#re').click();
 check('hors du village : toucher le bouton garde l\'ancien comportement (fenêtre de camp, pas de plan)',g.ev("tab===null&&zopen()"));
 errs.push(...g.errs);
}
{const g=mk();fakeTrav(g);q(g,'#re').click();
 check('en marche : « Entrer dans le village » refuse avec un message clair et n\'ouvre rien',g.ev("tab===null&&!zopen()")&&/Arrête ta marche pour entrer dans le village/.test(g.ev("$('lg').textContent")),g.ev("$('lg').textContent"));
 g.ev('trav=null');errs.push(...g.errs)}
{const g=mk({search:'?rendu=ancien'});
 check('ancien rendu (?rendu=ancien) : le bouton garde « 🏠 Auberge » et ouvre la fenêtre d\'origine ; ni onglet Village, ni plan',g.ev("$('re').textContent").startsWith('🏠 Auberge')&&!g.ev("$('re').classList.contains('vil')")&&(()=>{q(g,'#re').click();return g.ev("zopen()&&tab===null")&&q(g,'nav [data-t="vil"]').hidden&&q(g,'nav [data-t="fight"]').hidden})());
 errs.push(...g.errs)}

/* ---------- 4. onglet Village à la place de l'onglet Combat ---------- */
{const g=mk(),N=g.ev('Object.values(GR_N)');
 check('au village et hors combat : onglet Village visible, onglet Combat caché ; sept onglets visibles comme avant',!q(g,'nav [data-t="vil"]').hidden&&q(g,'nav [data-t="fight"]').hidden&&qa(g,'nav button[data-t]').filter(b=>!b.hidden).length===7&&!q(g,'html').classList.contains('nav-no-village'),JSON.stringify({villHidden:q(g,'nav [data-t="vil"]').hidden,figHidden:q(g,'nav [data-t="fight"]').hidden,visible:qa(g,'nav button[data-t]').filter(b=>!b.hidden).length,noVillage:q(g,'html').classList.contains('nav-no-village')}));
 const outside=mk();away(outside);
 check('hors du village et hors combat : onglet Village masqué et marque-pages remontés pour combler sa place',q(outside,'nav [data-t="vil"]').hidden&&q(outside,'html').classList.contains('nav-no-village')&&src('css/rendu-grimoire.css').includes('nav-no-village nav button[data-t=sp]{top:calc(var(--g-tt) + 160px)')&&outside.ev('tab===null'));
 check('l\'onglet Village a son libellé et son aria-label comme les autres onglets (GR_N)',JSON.stringify(N)==='["Atlas","Carte","Combat","Village","Sorts","Héros","Sac","Journal"]'&&q(g,'nav [data-t="vil"]').getAttribute('aria-label')==='Village');
 q(g,'nav [data-t="vil"]').click();
 check('toucher l\'onglet Village : ouvre le plan ; le retoucher revient à l\'Atlas',g.ev("tab==='vil'")&&q(g,'#shp svg.vil')&&(()=>{q(g,'nav [data-t="vil"]').click();return g.ev('tab===null')})());
 g.ev("tab='vil';panel()");
 g.ev("startCombat('v',{n:1});globalThis.__c=C");
 check('PENDANT un combat : l\'onglet Combat est visible et ouvert, l\'onglet Village est caché',g.ev("C===__c&&tab==='fight'")&&!q(g,'nav [data-t="fight"]').hidden&&q(g,'nav [data-t="vil"]').hidden&&g.ev("$('cb').style.display!=='none'"));
 const pos=g.ev("px+','+py+','+t");
 g.ev("villageEnter();villageTap('auberge');villageTap('hub')");q(g,'#re').click();
 check('PENDANT un combat : le plan est inaccessible (aucun effet), le combat n\'est pas touché',g.ev("C===__c&&tab==='fight'&&!zopen()&&px+','+py+','+t")===pos&&g.errs.length===0);
 g.ev("C.lost=1;fin({w:0})");g.advance(1000);q(g,'#cont').click();
 check('combat terminé (Continuer) : retour à l\'Atlas, onglet Combat de nouveau caché, onglet Village de nouveau visible',g.ev("C===null&&tab===null")&&q(g,'nav [data-t="fight"]').hidden&&!q(g,'nav [data-t="vil"]').hidden);
 errs.push(...g.errs)}

/* ---------- 5. les lieux ouvrent les interactions EXISTANTES ---------- */
{const g=mk();enter(g);
 check('au départ : lieux touchables = place, panneau, auberge, atelier, marchand, prêtresse ; Hesper et Brun pas encore rencontrés',JSON.stringify(qa(g,'#shp .vb').map(e=>e.getAttribute('data-b')).sort())===JSON.stringify(['atelier','auberge','commandes','marchand','place','pretesse']));
 check('au départ : la Place porte la marque de quête d\'Aldric (comme ❗ sur le bouton d\'Atlas)',g.ev("villageMark(VILLE.L.find(l=>l.id=='place'))")==='!'&&!!q(g,'#shp [data-b="place"] .vb-mk.new'));
 g.ev('P.lv=3;panel()');
 check('panneau d’affichage : toucher le lieu dédié ouvre directement le tableau des commandes',tap(g,'commandes')&&/Tableau des commandes/.test(zt(g))&&!!q(g,'#zno .contract-option'));
 check('panneau d’affichage : textes de ressources et quantités en noir, sans recolorer le marchand',/\.contract-copy small\{[^}]*color:#000\}/.test(src('css/style.css'))&&/\.shop-copy small\{[^}]*color:#6b563d\}/.test(src('css/style.css')));
 check('retour du tableau depuis le plan : « Retour au village » ferme la fenêtre et conserve le plan V2',zbs(g).some(s=>/Retour au village/.test(s))&&(()=>{zb(g,/Retour au village/).click();return g.ev("!zopen()&&tab==='vil'")&&!!q(g,'#shp .vil-wrap')})());
 check('toucher la Place : une seule interaction Aldric, sans bouton distinct de conseils',tap(g,'place')&&/Place du village/.test(zt(g))&&zbs(g).filter(s=>/Aldric|maire/i.test(s)).length===1&&zbs(g).some(s=>/Parler à Aldric/.test(s))&&!zbs(g).some(s=>/conseil au maire/i.test(s))&&!q(g,'#sh .ph .x'));
 zb(g,/Parler à Aldric/).click();
 check('Aldric réunit quêtes et orientations en texte simple',/Aldric/.test(zt(g))&&/Maëlle/.test(g.ev("$('znd').textContent"))&&/auberge/i.test(g.ev("$('znd').textContent"))&&/atelier/i.test(g.ev("$('znd').textContent"))&&/Odo/.test(g.ev("$('znd').textContent"))&&/cultivateur/i.test(g.ev("$('znd').textContent"))&&!zbs(g).some(s=>/Maëlle|atelier|cultivateur|Tableau des commandes/i.test(s)));
 check('les rumeurs restent accessibles dans la conversation d’Aldric',zbs(g).some(s=>/Écouter les rumeurs/.test(s)));
 check('Aldric ne propose plus le tableau des commandes dans ses conseils',!/Tableau des commandes/.test(g.ev("$('znd').textContent"))&&!zbs(g).some(s=>/Tableau des commandes/.test(s)));
 zb(g,/^Retour$/).click();
 check('un « Retour » du dialogue d’Aldric ramène au plan, sans rouvrir les conseils',!g.ev("zopen()")&&g.ev("tab==='vil'")&&!!q(g,'#shp .vil-wrap'));
 g.ev('zclose()');errs.push(...g.errs)}
{const g=mk(),h=mk();enter(g);g.ev('P.hp=7;P.mp=1;P.ecu=10');h.ev('P.hp=7;P.mp=1;P.ecu=10');
 const t0=g.ev('t');
 check('auberge : Maëlle est présente et le repos ne peut pas contourner son dialogue',tap(g,'auberge')&&/Auberge/.test(zt(g))&&zbs(g).some(s=>/Parler à Maëlle/.test(s))&&!zbs(g).some(s=>/Dormir/.test(s)));
 zb(g,/Parler à Maëlle/).click();
 check('Maëlle : dialogue narratif conservé, prix normal de 4 écus visible avant le choix',/Maëlle/.test(zt(g))&&/ragoût manque/i.test(g.ev("$('znd').textContent"))&&/Une nuit coûte 4 écus/.test(g.ev("$('znd').textContent"))&&!!zb(g,/chambre.*4 écus/));
 zb(g,/chambre.*4 écus/).click();
 const A=g.ev('JSON.stringify([P.hp===P.hpm,P.mp===P.mpm,P.ecu,t-'+t0+'])');
 check('repos demandé à Maëlle : 4 écus débités, PV/PM restaurés, 8 h passées',A==='[true,true,6,28800]'&&!!zb(g,/Retour au village/)&&/Repos complet payé : 4 écus/.test(g.ev("$('znd').textContent")),A);
 zb(g,/Retour au village/).click();
 check('« Retour au village » ferme la fenêtre : le plan reste ouvert',g.ev("!zopen()&&tab==='vil'")&&!!q(g,'#shp svg.vil'));
 h.ev("zone('v')");
 check('menu de zone : un seul accès à Aldric, sans entrée séparée pour les conseils',zbs(h).filter(s=>/Aldric|maire/i.test(s)).length===1&&zbs(h).some(s=>/Parler à Aldric/.test(s))&&!zbs(h).some(s=>/Conseils d’Aldric/.test(s)));
 check('menu de zone : l’auberge mène d’abord à Maëlle, sans repos direct',!!zb(h,/Auberge.*Maëlle/)&&(()=>{zb(h,/Auberge.*Maëlle/).click();return h.ev("tab==='vil'")&&!!zb(h,/Parler à Maëlle/)&&!zb(h,/Dormir/)})());
 zb(h,/Parler à Maëlle/).click();
 check('repos depuis le menu de zone : même prix, récupération et durée que depuis la carte',/Une nuit coûte 4 écus/.test(h.ev("$('znd').textContent"))&&(()=>{zb(h,/chambre.*4 écus/).click();return h.ev('JSON.stringify([P.hp===P.hpm,P.mp===P.mpm,P.ecu,t-'+t0+'])')===A&&!!zb(h,/Retour au village/)&&/Tu dors dans un vrai lit/.test(h.ev("$('znd').textContent"))})());
 errs.push(...g.errs,...h.errs)}
{const g=mk();enter(g);g.ev("QM.add('maelle')");g.ev('panel()');tap(g,'auberge');
 check('Maëlle rencontrée : l\'auberge propose de lui parler (marque de quête incluse)',!!zb(g,/Parler à Maëlle/));
 zb(g,/Parler à Maëlle/).click();
 check('parler à Maëlle : le dialogue existant s\'ouvre (qTalk)',/Maëlle/.test(zt(g)));
 zb(g,/^Retour$/).click();
 check('« Retour » du dialogue ouvert depuis le plan : retour direct au plan (fenêtre fermée, onglet Village toujours ouvert)',g.ev("!zopen()&&tab==='vil'&&villageRet===''"));
 g.ev("tab=null;QM.add('maelle');qTalk('maelle')");zb(g,/^Retour$/).click();
 check('dialogue de Maëlle hors du plan : « Retour » revient au menu du village sans conseils séparés',g.ev('zopen()')&&zbs(g).some(s=>/Parler à Aldric/.test(s))&&!zbs(g).some(s=>/Conseils d’Aldric/.test(s)));
 g.ev('zclose()');errs.push(...g.errs)}
{const g=mk();enter(g);g.ev('P.recoveryPending=1;P.ecu=10;P.hp=P.hpm-20;P.mp=P.mpm-3');tap(g,'auberge');zb(g,/Parler à Maëlle/).click();
 check('après défaite : Maëlle annonce clairement la nuit offerte avant le choix',/prochaine nuit est offerte/.test(g.ev("$('znd').textContent"))&&!!zb(g,/nuit offerte après défaite/));
 zb(g,/nuit offerte après défaite/).click();
 check('nuit offerte : aucun écu débité, récupération complète et offre consommée',g.ev("P.ecu===10&&P.hp===P.hpm&&P.mp===P.mpm&&P.recoveryPending===0&&P.recoveryUsed===1")&&/Repos gratuit après défaite/.test(g.ev("$('znd').textContent")));
 g.ev('zclose();P.ecu=2;P.hp=P.hpm-10');tap(g,'auberge');zb(g,/Parler à Maëlle/).click();
 check('solde insuffisant : tarif et solde affichés, repos gratuit existant clairement annoncé',/Une nuit coûte 4 écus\. Tu en as 2/.test(g.ev("$('znd').textContent"))&&!!zb(g,/Dormir gratuitement \(tarif : 4 écus\)/));
 zb(g,/Dormir gratuitement/).click();
 check('solde insuffisant : comportement conservé, aucun débit et PV/PM restaurés',g.ev("P.ecu===2&&P.hp===P.hpm&&P.mp===P.mpm")&&/solde insuffisant/.test(g.ev("$('znd').textContent")));
 errs.push(...g.errs)}
{const g=mk();enter(g);
 check('toucher l\'Atelier : ouvre la page dédiée au métier, sans dialogue de zone ni marque-page Journal',tap(g,'atelier')&&g.ev("tab==='cr'&&crMode==='village'&&!zopen()")&&!q(g,'#sh .gm')&&!!q(g,'#sh .cr-talk')&&!!q(g,'#sh [data-a=crBack]'));
 g.ev("tab=null;panel();tab='vil';panel()");
 g.ev("globalThis.__ai=ateliersIci;const ks=Object.keys(MET);ateliersIci=()=>[{a:ATELIERS[0],mt:ks[0],n:2},{a:ATELIERS[0],mt:ks[1],n:2}]");
 check('plusieurs métiers possibles : une fenêtre propose chacun (comme la fenêtre d\'origine) + Retour au village',tap(g,'atelier')&&/Atelier du village/.test(zt(g))&&zbs(g).filter(s=>/🔨/.test(s)).length===2&&!!zb(g,/Retour au village/));
 g.ev("ateliersIci=__ai;zclose()");
 const h=mk();h.ev("zone('v')");
 check('fenêtre d\'origine du village : l\'Atelier s\'ouvre toujours depuis elle (non-régression)',(()=>{const b=zb(h,/Atelier du village/);if(!b)return false;b.click();return h.ev("tab==='cr'")})());
 errs.push(...g.errs,...h.errs)}
{const g=mk();enter(g);
 check('Hesper et Brun non rencontrés : leurs maisons ne sont pas touchables (simple décor)',!q(g,'#shp [data-b="herbo"]')&&!q(g,'#shp [data-b="clocher"]')&&!tap(g,'herbo'));
 g.ev("villageTap('herbo');villageTap('clocher')");
 check('… et les toucher par le code n\'ouvre rien',g.ev('!zopen()'));
 g.ev("QM.add('hesper');QM.add('brun');P.hp=P.hpm-30;panel()");
 check('une fois rencontrés : l\'herboriste et le clocher deviennent des lieux touchables (étiquette visible)',!!q(g,'#shp [data-b="herbo"] .vb-tag')&&!!q(g,'#shp [data-b="clocher"] .vb-tag'));
 check('toucher l\'herboriste : panneau de soins rapides, sans soin complet en doublon',tap(g,'herbo')&&/Hesper/.test(zt(g))&&zbs(g).some(s=>/Soins rapides/.test(s))&&!zbs(g).some(s=>/Soins complets/.test(s)));
 zb(g,/Soins rapides/).click();
 check('Hesper soigne rapidement depuis son herboristerie, contre 6 écus et sans dépasser les PV maximum',g.ev("P.ecu===9&&P.hp===P.hpm")&&/Soin rapide effectué/.test(g.ev("$('znd').textContent")),g.ev("JSON.stringify({hp:P.hp,hpm:P.hpm,ecu:P.ecu,body:$('znd').textContent})"));
 zb(g,/Parler à Hesper/).click();
 check('Hesper reste directement accessible dans son propre bâtiment',/Hesper/.test(zt(g))&&g.ev("villageRet==='hesper'"));
 zb(g,/^Retour$/).click();
 check('retour du dialogue de Hesper : revient au plan',g.ev("!zopen()&&tab==='vil'"));
 check('toucher le clocher : dialogue existant de Brun ; « Retour » ramène au plan',tap(g,'clocher')&&/Brun/.test(zt(g))&&(()=>{zb(g,/^Retour$/).click();return g.ev("!zopen()&&tab==='vil'")})());
 errs.push(...g.errs)}
{const g=mk();enter(g);const s0=snap(g);
 check('emplacement réservé (prêtresse) : le toucher affiche un message, n\'ouvre aucune fenêtre et ne change RIEN (aucun service en V1)',tap(g,'pretesse')&&g.ev('!zopen()&&tab===\'vil\'')&&/réservé/.test(q(g,'#shp .vil-note').textContent)&&/prêtresse/i.test(q(g,'#shp .vil-note').textContent)&&snap(g)===s0);
 g.ev("villageTap('d1');villageTap('d2');villageTap('d3');villageTap('d4');villageTap('inconnu')");
 check('maisons décoratives : aucun élément touchable, aucun effet (même par le code)',!['d1','d2','d3','d4'].some(i=>q(g,`#shp [data-b="${i}"]`))&&g.ev('!zopen()')&&snap(g)===s0);
 check('le bouton « Toutes les actions du village » est supprimé de la carte',!q(g,'#shp .vil-hub')&&!src('src/ui/village.js').includes('vilhub'));
 g.ev("QM.add('hesper');panel()");
 const e=q(g,'#shp [data-b="herbo"]');e.dispatchEvent(new g.w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
 check('clavier : Entrée sur un lieu l\'active (essais sur ordinateur)',/Hesper/.test(zt(g)));
 g.ev('zclose()');errs.push(...g.errs)}

/* ---------- 6. garde-fous : loin du village, en marche ---------- */
{const g=mk();away(g);const s0=snap(g);
 check('loin de Cendrebourg : l’onglet Village est masqué et aucun panneau du plan ne s’ouvre',q(g,'nav [data-t="vil"]').hidden&&g.ev("tab===null&&!document.querySelector('#shp svg.vil')"));
 g.ev("villageEnter();villageTap('auberge');villageTap('atelier');villageTap('place')");
 check('loin de Cendrebourg : ouvrir le plan ou toucher un lieu ne déclenche rien et ne change rien',g.ev("!zopen()&&tab===null")&&snap(g)===s0);
 errs.push(...g.errs)}
{const g=mk();enter(g);fakeTrav(g);g.ev('panel()');const s0=snap(g);
 check('en marche : le plan se grise (hors service) avec le message « arrête ta marche » ; aucun lieu ne s\'ouvre',!!q(g,'#shp svg.vil.off')&&/arrête ta marche/i.test(q(g,'#shp .vil-note').textContent)&&tap(g,'auberge')&&tap(g,'place')&&g.ev('!zopen()')&&snap(g)===s0);
 g.ev('trav=null;panel()');
 check('marche terminée : le plan redevient utilisable',!q(g,'#shp svg.vil.off')&&tap(g,'place')&&g.ev('zopen()'));
 g.ev('zclose()');errs.push(...g.errs)}

/* ---------- 7. sauvegarde et textes ---------- */
{const g=mk();g.ev('saveGame(1)');const before=strip(sv(g)),k0=keys(g);
 enter(g);tap(g,'pretesse');g.ev("villageTap('d1')");click(g,q(g,'#shp [data-a="cl"]'));g.ev('saveGame(1)');
 check('parcourir le plan sans rien déclencher ne change pas la sauvegarde (mêmes champs, mêmes clés de mémoire locale)',JSON.stringify(strip(sv(g)))===JSON.stringify(before)&&JSON.stringify(keys(g))===JSON.stringify(k0));
 const raw=g.w.localStorage.getItem('morvane_save_v2');
 check('aucune trace du plan dans la sauvegarde (ni champ, ni clé, ni état d\'interface)',!Object.keys(sv(g)).some(k=>/vil|ville/i.test(k))&&!/villageRet|villageSvg|rn-ui|"tab"/.test(raw)&&k0.every(k=>!/vil/i.test(k)));
 enter(g);g.ev('saveGame(1)');
 check('plan OUVERT au moment de la sauvegarde : le fichier est identique (aucun état d\'interface enregistré)',JSON.stringify(strip(sv(g)))===JSON.stringify(before));
 const g2=loadSave(g.w.localStorage.getItem('morvane_save_v2'));
 check('partie rechargée : le plan s\'ouvre et fonctionne (Place → Aldric), sans erreur',(()=>{enter(g2);return g2.ev("tab==='vil'")&&tap(g2,'place')&&/Place du village/.test(zt(g2))&&zbs(g2).some(s=>/Parler à Aldric/.test(s))})()&&g2.errs.length===0,g2.errs[0]);
 errs.push(...g.errs,...g2.errs)}
{const q_=src('src/game/quests.js'),g=mk();
 check('texte d\'aide des quêtes (un villageois peut maintenant te parler) : indique « Entrer dans le village → Place du village » et non plus « 🏠 Auberge → … »',!/🏠 Auberge/.test(q_)&&/Entrer dans le village → Place du village/.test(q_));
 check('données de métiers NON touchées par ce chantier (l\'empreinte du cuir de cultivateur.test.js reste la garde)',!/chantier C|Entrer dans le village/.test(src('src/data/metiers.js')));
 errs.push(...g.errs)}
check('aucune erreur JavaScript dans aucun scénario',errs.length===0,errs[0]);

console.log('\n'+(ko?`✘ ${ko} échec(s) sur ${ok+ko} :\n  - ${fails.join('\n  - ')}`:`✔ ${ok} réussi(s), 0 échec(s)`));
process.exit(ko?1:0);
