'use strict';
/* Interrupteur graphique : atlas + grimoire + combat vu du dessus par défaut ; repli ancien explicite ; classe rn-ui / html.pg — jsdom, sans rendu.
   Usage : node tests/rendu.test.js [racine] */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
console.log('Racine testée :',root);
const G=o=>loadGame(root,Object.assign({seed:3},o));
const on=g=>JSON.stringify(['atlas','combat','ui'].map(z=>g.ev(`RENDU.on('${z}')`)));
const src=g=>g.ev('RENDU.state().source');
const keys=g=>{const s=g.w.localStorage,r=[];for(let i=0;i<s.length;i++)r.push(s.key(i));return r.sort()};
const sv=g=>JSON.parse(g.w.localStorage.getItem('morvane_save_v2')),strip=d=>{const c=JSON.parse(JSON.stringify(d));delete c.ts;delete c.sid;return c};
const NEW='[true,true,true]',OLD='[false,false,false]',DEFAULT='[true,true,true]',OLD_COMBAT='[true,false,true]';
{const g=G({});check('par défaut : atlas + grimoire + combat vu du dessus, source « defaut »',on(g)===DEFAULT&&src(g)==='defaut'&&g.errs.length===0,g.errs[0])}
{const idx=fs.readFileSync(path.join(root,'index.html'),'utf8'),top=G({}),old=G({search:'?rendu=atlas,ui'});
 top.ev("csStart('g');startCombat('v',{n:1})");old.ev("csStart('g');startCombat('v',{n:1})");
 check('index : combat-top.js suit combat-render.js ; le combat par défaut démarre en vue du dessus',idx.indexOf('src/combat/combat-render.js')<idx.indexOf('src/combat/combat-top.js')&&idx.indexOf('src/combat/combat-top.js')<idx.indexOf('src/ui/class-select.js')&&top.ev("C.td===true&&typeof tdDraw==='function'")&&top.errs.length===0,top.errs[0]);
 check('repli ?rendu=atlas,ui : le combat démarre en isométrique et l’Atlas reste actif',old.ev("C.td===false&&RENDU.on('atlas')===true")&&old.errs.length===0,old.errs[0])}
check('?rendu=nouveau : les trois zones, source « adresse »',(g=>on(g)===NEW&&src(g)==='adresse')(G({search:'?rendu=nouveau'})));
check('?rendu=combat : seulement le combat',on(G({search:'?rendu=combat'}))==='[false,true,false]');
check('?rendu=atlas,ui et ?rendu=atlas%2Cui : deux zones',on(G({search:'?rendu=atlas,ui'}))==='[true,false,true]'&&on(G({search:'?rendu=atlas%2Cui'}))==='[true,false,true]');
check('valeur inconnue (?rendu=zzz, ?rendu=) : ignorée, nouveau défaut',on(G({search:'?rendu=zzz'}))===DEFAULT&&on(G({search:'?rendu='}))===DEFAULT);
check('adresse #rendu-ui et #rendu-atlas-combat (forme compatible avec un lien d’artefact)',on(G({search:'#rendu-ui'}))==='[false,false,true]'&&on(G({search:'#rendu-atlas-combat'}))==='[true,true,false]');
check('mémoire locale seule (morvane_rendu = combat,ui) : ces deux zones, source « memoire »',(g=>on(g)==='[false,true,true]'&&src(g)==='memoire')(G({ls:{morvane_rendu:'combat,ui'}})));
check('priorité : l’adresse l’emporte sur la mémoire locale',on(G({search:'?rendu=atlas',ls:{morvane_rendu:'combat'}}))==='[true,false,false]');
check('?rendu=ancien force l’ancien rendu même si la mémoire locale demande le nouveau (retour d’urgence)',on(G({search:'?rendu=ancien',ls:{morvane_rendu:'nouveau'}}))===OLD);
{const g=G({}),K=()=>g.w.localStorage.getItem('morvane_rendu');
 g.ev("RENDU.set('combat',true)");const a=on(g)===NEW&&K()==='atlas,combat,ui';
 g.ev("RENDU.set('atlas',true)");const b=on(g)===NEW&&K()==='atlas,combat,ui';
 g.ev("RENDU.set('combat',false)");const c=on(g)===OLD_COMBAT&&K()==='atlas,ui';
 g.ev("RENDU.set('tout',true)");const d=on(g)===NEW;
 g.ev("RENDU.reset()");const e=on(g)===DEFAULT&&K()===null&&src(g)==='defaut';
 check('set / reset : mémorisation par zone depuis le nouveau défaut, « tout », retour au défaut et clé effacée',a&&b&&c&&d&&e,[a,b,c,d,e].join())}
{const g=G({});check('zone inconnue : set() refuse, on() renvoie false, rien n’est mémorisé',g.ev("RENDU.set('zzz',true)")===false&&g.ev("RENDU.on('zzz')")===false&&g.w.localStorage.getItem('morvane_rendu')===null)}
{const g=G({pre:w=>{const gi=w.Storage.prototype.getItem,si=w.Storage.prototype.setItem;w.Storage.prototype.getItem=function(k){if(k==='morvane_rendu')throw new Error('panne');return gi.call(this,k)};w.Storage.prototype.setItem=function(k,v){if(k==='morvane_rendu')throw new Error('panne');return si.call(this,k,v)}}});
 let thrown=false;try{g.ev("RENDU.set('ui',true)")}catch(e){thrown=true}
 check('stockage indisponible : le nouveau défaut reste actif, sans exception',!thrown&&on(g)===DEFAULT&&g.errs.length===0,g.errs[0])}
{const mk=(o,f)=>{const g=G(o);g.ev("csStart('g')");if(f)f(g);g.ev('saveGame(1)');return g};
 const a=mk({}),b=mk({search:'?rendu=nouveau'},g=>g.ev("RENDU.set('tout',true)")),sa=JSON.stringify(strip(sv(a))),sb=JSON.stringify(strip(sv(b)));
 check('la sauvegarde est identique (hors horodatage et identifiant de session) avec ou sans le nouveau rendu',sa===sb,sa===sb?'':'différence de contenu');
 check('aucune trace du choix de rendu dans la sauvegarde (clé « morvane_save_v2 » ni copies de secours)',!/rendu/i.test(b.w.localStorage.getItem('morvane_save_v2'))&&keys(b).filter(k=>k!=='morvane_rendu').every(k=>!/rendu/i.test(b.w.localStorage.getItem(k)||'')));
 const extra=keys(b).filter(k=>!keys(a).includes(k));check('seule la clé distincte « morvane_rendu » s’ajoute au stockage',extra.join()==='morvane_rendu'&&keys(a).every(k=>keys(b).includes(k)),extra.join())}
{const FX=path.join(__dirname,'fixtures','guerrier-niv3-equipe.json'),txt=fs.readFileSync(FX,'utf8'),d=JSON.parse(txt),g=G({ls:{morvane_rendu:'ui'},save:txt});
 g.w.document.getElementById('ld').click();
 check('charger une sauvegarde ne touche pas au choix de rendu (niveau '+d.P.lv+' retrouvé, zone « ui » conservée)',g.ev('P.lv')===d.P.lv&&on(g)==='[false,false,true]'&&g.w.localStorage.getItem('morvane_rendu')==='ui'&&g.errs.length===0,g.errs[0]);
 g.ev('saveGame(1)');check('…et la sauvegarde réécrite ne contient toujours rien sur le rendu',!/rendu/i.test(g.w.localStorage.getItem('morvane_save_v2')))}
{const r=fs.readdirSync(path.join(root,'src'),{recursive:true}).filter(f=>f.endsWith('.js')).filter(f=>/(^|\n)\s*(const|let|var)\s+RENDU\b/.test(fs.readFileSync(path.join(root,'src',f),'utf8')));
 check('un seul fichier définit RENDU : src/core/rendu.js',r.length===1&&r[0].replace(/\\/g,'/')==='core/rendu.js',r.join())}
/* Phase 1 (zone « ui ») : classe rn-ui sur <html> selon RENDU ; html.pg = page Sac / Héros ouverte ; la feuille css/rendu-ui.css n'agit que sous html.rn-ui */
{const H=g=>g.w.document.documentElement.classList,R=g=>H(g).contains('rn-ui'),pg=(g,t)=>{g.ev(`tab=${t};panel()`);return H(g).contains('pg')};
 check('classe rn-ui sur <html> : présente par défaut, présente avec ?rendu=ui, #rendu-ui et ?rendu=nouveau, absente si seules atlas/combat sont demandées',R(G({}))&&R(G({search:'?rendu=ui'}))&&R(G({search:'#rendu-ui'}))&&R(G({search:'?rendu=nouveau'}))&&!R(G({search:'?rendu=atlas,combat'}))&&!R(G({search:'?rendu=ancien',ls:{morvane_rendu:'ui'}})));
 {const g=G({});g.ev("RENDU.set('ui',true)");const a=R(g);g.ev("RENDU.set('ui',false)");const b=!R(g);g.ev("RENDU.set('tout',true)");const c=R(g);g.ev('RENDU.reset()');const d=R(g);
  check('RENDU.set / reset : la classe rn-ui suit la zone « ui » immédiatement (retour au nouveau défaut sans recharger)',a&&b&&c&&d,[a,b,c,d].join())}
 {const g=G({search:'?rendu=ui'});g.ev("csStart('g')");const r=['null','\'inv\'','\'st\'','\'sp\'','\'qu\'','\'map\''].map(t=>pg(g,t)).join();
  check('html.pg avec ?rendu=ui (phase 2) : posée en permanence une fois la partie lancée (Atlas compris : le livre n\'est jamais fermé), jamais sur l\'écran de titre',r==='true,true,true,true,true,true'&&!H(G({search:'?rendu=ui'})).contains('pg'),r&&g.errs[0]);
  const o=G({search:'?rendu=ancien'});o.ev("csStart('g')");const ro=['null','\'inv\'','\'st\'','\'sp\'','\'qu\'','\'map\''].map(t=>pg(o,t)).join();
  check('html.pg dans l\'ancien rendu : inchangée (Sac et Héros seulement, comme en phase 1)',ro==='false,true,true,false,false,false',ro);
   const at=(g,t)=>{g.ev(`tab=${t};panel()`);return H(g).contains('at')},ra=['null','\'inv\'','\'st\'','\'sp\'','\'qu\'','\'map\''].map(t=>at(g,t)).join(),rb=['null','\'inv\'','\'st\''].map(t=>at(o,t)).join();
   check('html.at (chapitre Atlas) : posée seulement quand aucun panneau n\'est ouvert, en rendu « ui » ; jamais dans l\'ancien rendu ; #sh (la page) est affichée pour Atlas comme pour les autres chapitres',ra==='true,false,false,false,false,false'&&rb==='false,false,false'&&(g.ev('tab=null;panel()'),g.ev("document.getElementById('sh').style.display")==='block'&&g.ev("document.getElementById('sh').dataset.t")==='atl')&&(o.ev('tab=null;panel()'),o.ev("document.getElementById('sh').style.display")==='none'),ra+' / '+rb)}
 {const css=['rendu-ui.css','rendu-grimoire.css'].map(f=>fs.readFileSync(path.join(root,'css',f),'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g,'').replace(/@font-face\s*\{[^}]*\}/g,''),
  sel=[...css.matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim()).filter(x=>x&&!x.startsWith('@media')).flatMap(x=>x.split(',').map(y=>y.trim())),bad=sel.filter(x=>!x.startsWith('html.rn-ui'));
  check('css/rendu-ui.css et css/rendu-grimoire.css : les '+sel.length+' sélecteurs sont tous sous html.rn-ui (sans cette classe, rien ne change dans l\'ancien rendu)',sel.length>40&&bad.length===0,bad.slice(0,3).join(' | '));
  check('une seule navigation : aucune règle « livre fermé » (html.rn-ui:not(.pg)) — les six onglets restent ceux de la tranche du grimoire, jamais une barre en bas',!/:not\(\.pg\)/.test(css)&&/html\.rn-ui\.pg\.at /.test(css));
  check('index.html charge css/rendu-ui.css après css/style.css ; css/style.css ne mentionne pas rn-ui',/css\/style\.css"[^>]*>\s*<link[^>]*css\/rendu-ui\.css/.test(fs.readFileSync(path.join(root,'index.html'),'utf8'))&&!/rn-ui/.test(fs.readFileSync(path.join(root,'css','style.css'),'utf8')))}}
/* Phase 2 (grimoire) : chapitres = panneaux existants (mêmes contenus), marque-pages du Journal, ancien rendu intact */
{const q=(g,e)=>g.w.document.querySelector(e),qa=(g,e)=>[...g.w.document.querySelectorAll(e)],
 mk=s=>{const g=G({search:s});g.ev("csStart('g')");return g},old=mk('?rendu=ancien'),gr=mk('?rendu=ui'),idx=fs.readFileSync(path.join(root,'index.html'),'utf8'),
 open=(g,t)=>{if(t=='cr')g.ev('crOpen()');else g.ev(`tab='${t}';selIt=null;panel()`)},nogm=h=>h.replace(/<div class="gm"[\s\S]*?<\/div>/,'');
 check('index.html charge css/rendu-grimoire.css après css/rendu-ui.css, et src/ui/grimoire.js après src/ui/panels.js',/css\/rendu-ui\.css"[^>]*>\s*<link[^>]*css\/rendu-grimoire\.css/.test(idx)&&/src\/ui\/panels\.js"><\/script>\s*<script src="src\/ui\/grimoire\.js/.test(idx));
 check('six chapitres : Atlas, Carte, Combat, Héros, Sac, Journal (les 5 boutons de <nav> existants + Atlas, qui n\'est jamais un panneau)',JSON.stringify(gr.ev('Object.values(GR_N)'))==='["Atlas","Carte","Combat","Héros","Sac","Journal"]'&&qa(gr,'nav button').map(b=>b.dataset.t).sort().join()==='atl,inv,map,qu,sp,st');
 check('Atlas ≠ Carte : Atlas ferme le panneau et revient à la carte d\'exploration SANS fermer le livre (html.pg + html.at ; rien ne bouge, rien ne se réinitialise) ; Carte ouvre la vue générale (#wm) ; l\'onglet actif suit',(()=>{const st=()=>gr.ev('JSON.stringify([px,py,t,seen.size,!!trav])'),a0=st(),on=t=>q(gr,`nav [data-t="${t}"]`).classList.contains('on'),pg=()=>gr.w.document.documentElement.classList.contains('pg'),at=()=>gr.w.document.documentElement.classList.contains('at');
  const idle=gr.ev('tab')===null&&on('atl')&&pg()&&at();q(gr,'nav [data-t="map"]').click();const m=gr.ev('tab')==='map'&&!!q(gr,'#sh #wm')&&on('map')&&!on('atl')&&pg()&&!at();
  q(gr,'nav [data-t="atl"]').click();const a=gr.ev('tab')===null&&on('atl')&&!on('map')&&pg()&&at();q(gr,'nav [data-t="atl"]').click();const again=gr.ev('tab')===null&&on('atl');
  q(gr,'nav [data-t="inv"]').click();const iv=gr.ev('tab')==='inv'&&!on('atl');q(gr,'nav [data-t="atl"]').click();const i=iv&&gr.ev('tab')===null&&qa(gr,'nav button.on').map(b=>b.dataset.t).join()==='atl';
  return idle&&m&&a&&again&&i&&st()===a0&&gr.errs.length===0})(),gr.errs[0]);
 const same=['inv','st','sp','map','qu','cr'].map(t=>{open(old,t);open(gr,t);return nogm(q(old,'#sh').innerHTML)===nogm(q(gr,'#sh').innerHTML)&&q(old,'#sh').innerHTML===q(old,'#sh').innerHTML?'=':t});
 check('les panneaux affichés par le grimoire sont exactement ceux de l\'ancien rendu (Sac, Héros, Sorts, Carte, Quêtes, Métiers : même contenu, hors marque-pages)',same.every(x=>x==='='),same.join());
 check('ancien rendu : aucun marque-page, aucun libellé ajouté aux onglets, un second toucher sur l\'onglet ouvert le ferme (comportement d\'origine)',(()=>{open(old,'qu');const a=!q(old,'#sh .gm')&&old.ev('grSub()')==='';q(old,'nav [data-t="inv"]').click();q(old,'nav [data-t="inv"]').click();return a&&old.ev('tab')===null&&!qa(old,'nav button').some(b=>b.hasAttribute('aria-label'))})());
 check('grimoire : Journal = 3 marque-pages (Quêtes, Métiers, Sauvegarde) et rien de plus ; aucun marque-page sur les autres chapitres',(()=>{const r=['qu','cr','sv'].map(t=>{open(gr,t);const b=qa(gr,'#sh .gm button');return b.map(x=>x.textContent).join('|')+':'+b.filter(x=>x.classList.contains('on')).map(x=>x.dataset.s).join()+':'+q(gr,'nav [data-t="qu"]').classList.contains('on')});
  const none=['inv','st','sp','map'].every(t=>{open(gr,t);return!q(gr,'#sh .gm')});return none&&r.join()==='Quêtes|Métiers|Sauvegarde:qu:true,Quêtes|Métiers|Sauvegarde:cr:true,Quêtes|Métiers|Sauvegarde:sv:true'})());
 check('marque-pages : Quêtes → journal d\'origine, Métiers → crOpen() d\'origine, Sauvegarde → même bouton et même fenêtre d\'export / import qu\'avant',(()=>{open(gr,'qu');q(gr,'#sh [data-s="cr"]').click();const a=gr.ev('tab')==='cr';q(gr,'#sh [data-s="sv"]').click();const b=gr.ev('tab')==='sv'&&!!q(gr,'#sh [data-a="svio"]');q(gr,'#sh [data-a="svio"]').click();const c=q(gr,'#sio').hidden===false;q(gr,'#sh [data-s="qu"]').click();return a&&b&&c&&gr.ev('tab')==='qu'&&gr.errs.length===0})(),gr.errs[0]);
 check('grimoire : retoucher l\'onglet du chapitre ouvert ramène à Atlas (le livre reste ouvert), y compris le Journal depuis Métiers ; ✕ aussi ; changer de chapitre bascule l\'onglet actif',(()=>{q(gr,'nav [data-t="inv"]').click();const a0=gr.ev('tab')==='inv';q(gr,'nav [data-t="inv"]').click();const a=a0&&gr.ev('tab')===null;open(gr,'cr');q(gr,'nav [data-t="qu"]').click();const j=gr.ev('tab')===null;q(gr,'nav [data-t="inv"]').click();q(gr,'nav [data-t="st"]').click();const b=gr.ev('tab')==='st'&&q(gr,'nav [data-t="st"]').classList.contains('on')&&!q(gr,'nav [data-t="inv"]').classList.contains('on');q(gr,'#sh [data-a="cl"]').click();return a&&j&&b&&gr.ev('tab')===null&&gr.w.document.documentElement.classList.contains('pg')&&gr.w.document.documentElement.classList.contains('at')})());
 check('grimoire : les onglets portent le nom du chapitre pour les lecteurs d\'écran (aria-label), retiré au retour à l\'ancien rendu sans recharger',(()=>{const g=G({ls:{morvane_rendu:'ui'}}),N=g.ev('GR_N'),a=qa(g,'nav button').every(b=>b.getAttribute('aria-label')===N[b.dataset.t]);g.ev("RENDU.set('ui',false);grSync()");const b=qa(g,'nav button').every(x=>!x.hasAttribute('aria-label'))&&!g.w.document.documentElement.classList.contains('rn-ui');return a&&b})());
 { const sa=JSON.stringify(strip(sv((()=>{const g=mk('');['inv','st','sp','map','qu','cr'].forEach(t=>open(g,t));g.ev('saveGame(1)');return g})()))),gg=mk('?rendu=ui');['inv','st','sp','map','qu','cr','sv'].forEach(t=>open(gg,t));gg.ev('saveGame(1)');
  check('parcourir tous les chapitres du grimoire ne change rien à la sauvegarde (identique à l\'ancien rendu, aucune trace du choix graphique)',sa===JSON.stringify(strip(sv(gg)))&&!/rendu|grimoire|rn-ui/i.test(gg.w.localStorage.getItem('morvane_save_v2'))&&keys(gg).join()===keys(mk('')).join()+(keys(gg).includes('morvane_rendu')?',morvane_rendu':'')) }
}
console.log('\n'+(ko?`✘ ${ko} échec(s) sur ${ok+ko} :\n  - ${fails.join('\n  - ')}`:`✔ ${ok} réussi(s), 0 échec(s)`));
process.exit(ko?1:0);
