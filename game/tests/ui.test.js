'use strict';
/* Contrôles d'affichage (fiche du personnage, description d'objet, barre d'XP, résultats de combat) — jsdom, sans rendu graphique.
   Usage : node tests/ui.test.js [racine] */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const txt=h=>h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
console.log('Racine testée :',root);
for(const cls of['g','a']){const g=loadGame(root,{seed:5});g.ev(`csStart('${cls}')`);g.ev("tab='st';panel()");
  const sheet=txt(g.ev("document.getElementById('sh').innerHTML"));
  console.log('    fiche '+cls+' : '+sheet.slice(0,330));
  const main=cls=='g'?'Force':'Dextérité',off=cls=='g'?'Dextérité':'Force';
  check(`${cls} : la fiche marque la caractéristique de dégâts (${main} ★) et pas l'autre`,new RegExp(main+' ★').test(sheet)&&!new RegExp(off+' ★').test(sheet));
  check(`${cls} : armure affichée en dégâts retirés par coup (${cls=='g'?'3':'1,5'})`,new RegExp('Armure '+(cls=='g'?'3':'1,5')+'(?!\\d)').test(sheet),sheet.match(/Armure [^A-Z]*/)?.[0]);
  check(`${cls} : expérience affichée avec la courbe (0 / 100)`,/Expérience 0 \/ 100/.test(sheet));
  g.ev("inv.push(row(IT('gants_fer')))");g.ev("tab='inv';selIt={k:'i',v:inv.length-1};panel()");
  const det=txt(g.ev("document.getElementById('sh').innerHTML"));
  check(`${cls} : un objet de Force est signalé inutile à l'Archer, pas au Guerrier`,cls=='a'?/Force \(inutile pour ta classe\)/.test(det):!/inutile pour ta classe/.test(det),det.match(/Gants[^.]*\./)?.[0]);
  /* barre d'XP du HUD : fraction de la courbe */
  g.ev("tab=null;P.xp=50;hud()");const w=g.ev("(function(){const e=document.getElementById('xb');return e.firstChild.style.width+' '+e.lastChild.textContent})()");check(`${cls} : barre d'XP du HUD à 50 / 100 (obtenu : ${w})`,w=='50% XP 50/100')}
/* écran de résultats : un combat gagné avec montée de niveau affiche les gains de la classe */
{const g=loadGame(root,{seed:9});g.w.__adv=g.advance;g.ev(fs.readFileSync(path.join(__dirname,'bot.js'),'utf8'),'bot.js');g.ev("csStart('a')");g.ev("P.xp=95");g.ev("startCombat('v',{n:1})");g.advance(3000);g.ev("botFight(ms=>__adv(ms))");g.advance(3000);
  const h=txt(g.ev("document.getElementById('crc')?document.getElementById('crc').innerHTML:''"));console.log('    résultats : '+h.slice(0,200));
  check('l\'écran de victoire annonce le niveau 2 et les gains de l\'Archer (PV, Dextérité, Armure)',/Niveau 2/.test(h)&&/\+8 PV/.test(h)&&/\+1 Dextérité/.test(h)&&/\+0,5 Armure/.test(h)&&!/Force/.test(h),h.slice(0,200))}

console.log('\n[2] Démarrage réel avec une ancienne sauvegarde (bouton « Continuer »), barres PV / XP');
{const FX=path.join(__dirname,'fixtures'),homeScript=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script>\s*([\s\S]*?)<\/script>/);for(const f of fs.readdirSync(FX).filter(x=>x.endsWith('.json'))){const raw=fs.readFileSync(path.join(FX,f),'utf8'),d=JSON.parse(raw),g=loadGame(root,{seed:3,save:raw});
    if(homeScript)g.ev(homeScript[1],'home-inline');
    const vis=g.ev("document.getElementById('ld').style.display"),info=g.ev("document.getElementById('ldi').textContent");
    check(`${f} : Continuer est proposé sur l'accueil (« ${info} »)`,vis=='flex'&&info.includes('Niveau '+d.P.lv)&&!g.ev("!!document.querySelector('#cs #ld')"));
    g.ev("document.getElementById('ld').click()");
    const s=g.ev("({lv:P.lv,xp:P.xp,hp:P.hp,hpm:P.hpm,need:xpNeed(P.lv),hb:document.getElementById('hb').lastChild.textContent,hw:document.getElementById('hb').firstChild.style.width,xb:document.getElementById('xb').lastChild.textContent,xw:document.getElementById('xb').firstChild.style.width,cs:document.getElementById('cs').style.display})");
    check(`${f} : partie chargée, barres PV « ${s.hb} » et XP « ${s.xb} » cohérentes avec la courbe`,s.cs=='none'&&s.lv==d.P.lv&&s.xp==d.P.xp&&s.hb=='PV '+Math.round(s.hp)+'/'+s.hpm&&s.xb=='XP '+Math.round(s.xp)+'/'+s.need&&Math.abs(parseFloat(s.xw)-s.xp/s.need*100)<.01&&Math.abs(parseFloat(s.hw)-s.hp/s.hpm*100)<.01)}}
{let bad=[];for(let k=0;k<30;k++){const g=loadGame(root,{seed:100+k});g.ev(`csStart('${k%2?'a':'g'}')`);g.ev(`(function(){const n=${k%7};for(let i=0;i<n;i++)gain(xpNeed(P.lv)-P.xp);P.xp=Math.floor(xpNeed(P.lv)*${(k%5)/5+.03});hud()})()`);
    const s=g.ev("({xp:P.xp,need:xpNeed(P.lv),t:document.getElementById('xb').lastChild.textContent,w:document.getElementById('xb').firstChild.style.width})");if(s.t!='XP '+s.xp+'/'+s.need||Math.abs(parseFloat(s.w)-s.xp/s.need*100)>.01)bad.push(JSON.stringify(s))}
  check('barre d\'XP du HUD cohérente avec la courbe pour 30 états (niveaux 1 à 7, XP variées)',!bad.length,bad.slice(0,2).join(' '))}
{const g=loadGame(root,{seed:4});g.ev("csStart('a')");g.ev("C={}");
  g.ev("cres({w:1,x:10,out:[],qm:[],res:[],lv0:1,xp0:60,lv1:1,xp1:70,stk:1,ns:[]})");const w0=g.ev("document.getElementById('xpi').style.width");g.advance(2000);const w1=g.ev("document.getElementById('xpi').style.width");
  check(`écran de victoire sans niveau : la barre part de 60 % et finit à 70 % (obtenu ${w0} → ${w1})`,w0=='60%'&&w1=='70%');
  g.ev("cres({w:1,x:130,out:[],qm:[],res:[],lv0:1,xp0:95,lv1:2,xp1:25,stk:1,ns:[]})");const v0=g.ev("document.getElementById('xpi').style.width");g.advance(2500);const v1=g.ev("document.getElementById('xpi').style.width");
  check(`écran de victoire avec niveau : la barre part de 95 % de 100 XP et finit à 12,5 % des 200 XP du niveau 2 (obtenu ${v0} → ${v1})`,v0=='95%'&&v1=='12.5%')}
/* ===== Phase 7 : fiche d'objet avec comparaison, objectif de quête sur l'écran principal, en-tête de panneau, protections de double toucher ===== */
{const g=loadGame(root,{seed:7});g.ev("csStart('g')");g.ev("zclose()");const card=()=>txt(g.ev("(document.querySelector('#sh .det.pin')||{innerHTML:''}).innerHTML"));
  g.ev("P.eq.chest=IT('plastron_cuir');recalc();inv.push(row(IT('plastron_pierre')));tab='inv';selIt={k:'i',v:inv.length-1};panel()");let d=card();
  check('comparaison : verdict « Amélioration » et écarts chiffrés (+1,5 Armure ▲ +0,5 · +12 Vitalité ▲ +4)',/Amélioration/.test(d)&&/\+1,5 Armure ▲ \+0,5/.test(d)&&/\+12 Vitalité ▲ \+4/.test(d),d);
  check('comparaison : rappel de la pièce remplacée et de ses bonus',/Remplace : Plastron de cuir tanné \(\+1 Armure · \+8 Vitalité\)/.test(d),d);
  check('comparaison : la fiche est ancrée (.det.pin) et le panneau passe en mode « hasdet »',g.ev("document.getElementById('sh').classList.contains('hasdet')&&!!document.querySelector('#sh .det.pin .da button[data-a=eq]')&&!!document.querySelector('#sh .det.pin .da button[data-a=dr]')"));
  g.ev("P.eq.chest=IT('plastron_pierre');recalc();inv.push(row(IT('plastron_cuir')));selIt={k:'i',v:inv.length-1};panel()");d=card();
  check('comparaison : une pièce moins bonne est signalée « Moins bien » avec ▼',/Moins bien/.test(d)&&/▼ −0,5/.test(d)&&/▼ −4/.test(d),d);
  g.ev("P.eq={};recalc();inv.push(row(IT('casque_os')));selIt={k:'i',v:inv.length-1};panel()");d=card();
  check('comparaison : emplacement vide → « Emplacement libre », pas de ligne « Remplace »',/Emplacement libre/.test(d)&&!/Remplace/.test(d),d);
  g.ev("P.eq.head=IT('casque_os');recalc();inv.push(row(IT('chapeau_epouvantail')));selIt={k:'i',v:inv.length-1};panel()");d=card();
  check('comparaison : gain (Précision) et pertes (armure, Vitalité) → « Compromis » ; la Dextérité à effet réduit du Guerrier est signalée et ne pèse pas dans le verdict',/Compromis/.test(d)&&/\+4 % Précision ▲ \+4 %/.test(d)&&/\+0,5 Armure ▼ −0,5/.test(d)&&/\+8 Vitalité ▼ −8/.test(d)&&/Dextérité \(effet réduit\)/.test(d),d);
  g.ev("P.eq.head=IT('casque_os');recalc();inv.push(row(IT('casque_tournesol')));selIt={k:'i',v:inv.length-1};panel()");d=card();
  check('comparaison : seule la Dextérité (effet réduit) gagne, armure et Vitalité baissent → « Moins bien », pas « Compromis »',/Moins bien/.test(d)&&!/Compromis/.test(d),d);
  g.ev("P.eq.head=IT('casque_os');recalc()");
  g.ev("selIt={k:'e',v:'head'};panel()");d=card();
  check('fiche d\'un objet porté : bonus sans écart et bouton « Retirer »',/Heaume de nain/.test(d)&&/\+1 Armure/.test(d)&&!/▲|▼/.test(d)&&g.ev("!!document.querySelector('#sh .det.pin button[data-a=un]')"),d);
  g.ev("selIt=null;panel()");
  check('sans objet choisi : pas de fiche et le panneau quitte le mode « hasdet »',g.ev("!document.querySelector('#sh .det.pin')&&!document.getElementById('sh').classList.contains('hasdet')"));
  check('en-tête de panneau fixe : titre + bouton ✕ (aria-label) dans .ph, pour les 5 onglets',['inv','st','sp','qu','map'].every(t=>g.ev(`tab='${t}';selIt=null;panel();(function(){const h=document.querySelector('#sh .ph');return !!h&&!!h.querySelector('h2')&&!!h.querySelector('button.x[data-a=cl][aria-label=Fermer]')&&document.querySelectorAll('#sh h2').length>=1})()`)));
  check('le bouton ✕ ferme le panneau et ramène au chapitre Atlas : le livre reste ouvert sur la carte (rendu par défaut)',g.ev("tab='inv';panel();document.querySelector('#sh .ph .x').click();(function(){const s=document.getElementById('sh');return tab===null&&s.style.display==='block'&&s.dataset.t==='atl'&&document.documentElement.classList.contains('at')})()"));
  {const o=loadGame(root,{seed:7,search:'?rendu=ancien'});o.ev("csStart('g')");o.ev("zclose()");
   check('repli ?rendu=ancien : le bouton ✕ ferme le panneau et masque #sh (comportement historique conservé)',o.ev("tab='inv';panel();document.querySelector('#sh .ph .x').click();tab===null&&document.getElementById('sh').style.display==='none'"))}
  // « Jeter » : le 2e toucher immédiat ne confirme pas ; une confirmation posée a la durée voulue fonctionne
  g.ev("inv=[['Pain rassis','🍞',2],['Plume sans reflet','🪶',4]];tab='inv';selIt={k:'i',v:1};panel()");
  g.ev("document.querySelector('#sh [data-a=dr]').click()");const armed=g.ev("typeof selIt.c=='number'&&selIt.c>0&&/Confirmer/.test(document.querySelector('#sh [data-a=dr]').textContent)");
  g.ev("document.querySelector('#sh [data-a=dr]').click()");const kept=g.ev("inv.length");
  g.ev("selIt.c=Date.now()-1000;document.querySelector('#sh [data-a=dr]').click()");const gone=g.ev("inv.length");
  check('jeter : 1er toucher = demande de confirmation ; 2e toucher immédiat = ignoré (objet gardé) ; confirmation posée = objet jeté',armed&&kept==2&&gone==1,`armed=${armed} kept=${kept} gone=${gone}`);
  check('onglet : changer d\'onglet ramène le défilement en haut',g.ev("document.getElementById('sh').scrollTop=99;document.querySelector('nav [data-t=st]').click();document.getElementById('sh').scrollTop===0"));
}
{const g=loadGame(root,{seed:8});g.ev("csStart('g')");g.ev("zclose()");const ob=()=>({h:g.ev("document.getElementById('obj').hidden"),t:txt(g.ev("document.getElementById('obj').innerHTML")),c:g.ev("document.getElementById('obj').className")});
  check('objectif de quête : au départ d\'une nouvelle partie (étape E), le bouton guide vers Aldric (« Parle à Aldric »)',ob().h===false&&/Parle à Aldric/.test(ob().t),ob().t);
  g.ev("P.tips.start=1;hud()");   /* 1re quête déjà acceptée : le guide d'Aldric s'efface */
  check('objectif de quête : bouton masqué tant qu\'aucune quête n\'est en cours (une fois la 1re quête acceptée)',ob().h===true);
  g.ev("QS['a1']={s:1,p:0};hud()");let o=ob();
  check('objectif de quête : nom de la quête et objectif chiffré affichés',o.h===false&&/Les rats de la cave/.test(o.t)&&/Tuer : Rat ×3 \(0\/3\)/.test(o.t),o.t);
  g.ev("QS['a1'].p=3;hud()");o=ob();
  check('objectif de quête : quête prête → « À rendre à Aldric » (classe ok)',/À rendre à/.test(o.t)&&/Aldric/.test(o.t)&&o.c==='ok',o.t+' / '+o.c);
  g.ev("QS['m1']={s:1,p:0};hud()");o=ob();
  check('objectif de quête : « +1 » signale l\'autre quête en cours, la quête à rendre reste en tête',/\+1/.test(o.t)&&/Les rats de la cave/.test(o.t),o.t);
  g.ev("document.getElementById('obj').click()");
  check('toucher l\'objectif ouvre le journal des quêtes',g.ev("tab")==='qu'&&/Quêtes/.test(txt(g.ev("document.getElementById('sh').innerHTML"))));
  const homeScript=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script>\s*([\s\S]*?)<\/script>/);
  if(homeScript)g.ev(homeScript[1],'home-inline');
  check('accueil : icône à gauche sur les trois boutons et un seul libellé pour Nouvelle aventure',g.ev("(function(){const c=document.getElementById('ld'),n=document.getElementById('homeNewBtn'),o=document.getElementById('homeOptionsBtn');return [c,n,o].every(b=>b.children[0].classList.contains('home-menu-icon'))&&n.children.length===2&&n.children[1].classList.contains('home-menu-title')})()"));
  check('HUD : l\'heure reste sur la ligne du nom et les commandes Son/Déplacement sont dans Options',g.ev("!!document.querySelector('#hn #nm')&&!!document.querySelector('#hn #ck')&&!document.querySelector('#hd #mu')&&!document.querySelector('#hd #tm')&&!!document.querySelector('#homeOptionsPanel #mu')&&!!document.querySelector('#homeOptionsPanel #tm')"));
  g.ev("document.getElementById('homeOptionsBtn').click()");
  const optionsOpen=g.ev("!document.getElementById('homeOptionsPanel').hidden&&document.getElementById('homeOptionsBtn').getAttribute('aria-expanded')==='true'");
  const muteBefore=g.ev('mute'),instantBefore=g.ev('instant');
  g.ev("document.getElementById('mu').click();document.getElementById('tm').click()");
  const optionsWork=g.ev("mute!=="+muteBefore+"&&instant!=="+instantBefore+"&&document.getElementById('mu').getAttribute('aria-pressed')===String(!!mute)&&document.getElementById('tm').getAttribute('aria-pressed')===String(!!instant)&&localStorage.getItem('morvane_instant')===(instant?'1':'0')");
  g.ev("document.getElementById('homeOptionsBackBtn').click()");
  check('Options ouvre les deux commandes fonctionnelles et Retour referme le panneau',optionsOpen&&optionsWork&&g.ev("document.getElementById('homeOptionsPanel').hidden&&document.getElementById('homeOptionsBtn').getAttribute('aria-expanded')==='false'"));
}
{const g=loadGame(root,{seed:9});g.ev("csStart('g')");g.ev("zclose()");g.ev("C={}");
  g.ev("P.eq.chest=IT('plastron_cuir');recalc();cres({w:1,x:10,out:[{i:IT('plastron_pierre'),ok:1},{i:IT('casque_os'),ok:1},{i:IT('plastron_cuir'),ok:1}],qm:[],res:[],lv0:1,xp0:10,lv1:1,xp1:20,stk:1,ns:[]})");
  const r=txt(g.ev("document.getElementById('crc').innerHTML"));
  check('butin : « ▲ mieux » sur une pièce supérieure, « ✚ libre » sur un emplacement vide, rien sur une pièce identique',/Plastron de pierre · ▲ mieux/.test(r)&&/Heaume de nain · ✚ libre/.test(r)&&/Plastron de cuir tanné(?! ·)/.test(r),r);
  g.ev("selIt=null;tab='inv';inv=[row(IT('plastron_pierre')),row(IT('casque_os')),['Pain rassis','🍞',1]];panel()");
  check('sac : badge ▲ (amélioration) et ✚ (emplacement libre) sur les tuiles concernées, aucun sur un consommable',g.ev("document.querySelectorAll('#sh .it .bd.up').length")===1&&g.ev("document.querySelectorAll('#sh .it .bd.fr').length")===1&&g.ev("document.querySelectorAll('#sh .it[data-i=\"2\"] .bd').length")===0);
}
{const g=loadGame(root,{seed:12}),home=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script>\s*([\s\S]*?)<\/script>/);
  if(home)g.ev(home[1],'home-inline');
  g.ev("document.getElementById('homeNewBtn').click()");
  const opened=g.ev("document.getElementById('cs').style.display==='flex'&&document.getElementById('homePage').style.display==='none'&&!document.getElementById('ld').closest('#cs')");
  g.ev("document.getElementById('homeBackBtn').click()");
  const returned=g.ev("document.getElementById('homePage').style.display==='flex'&&document.getElementById('cs').style.display==='none'");
  g.ev("document.getElementById('homeNewBtn').click();document.querySelector('.cls[data-c=\"g\"]').click()");
  const warrior=g.ev("!document.getElementById('classDetails').hidden&&P==null&&/Force/.test(document.getElementById('classStats').textContent)&&/Armure3/.test(document.getElementById('classStats').textContent)&&/Frappe/.test(document.getElementById('classStats').textContent)&&/corps à corps/i.test(document.getElementById('classPerks').textContent)");
  g.ev("document.querySelector('.cls[data-c=\"a\"]').click()");
  const archer=g.ev("P==null&&/Dextérité9/.test(document.getElementById('classStats').textContent)&&/Armure1,5/.test(document.getElementById('classStats').textContent)&&/Tir/.test(document.getElementById('classStats').textContent)&&/Portée 2–6/.test(document.getElementById('classStats').textContent)&&/précision et son esquive/i.test(document.getElementById('classPerks').textContent)");
  g.ev("document.getElementById('classConfirmBtn').click()");
  check('choix de classe : Retour à l’accueil, fiches Guerrier/Archer et lancement seulement après confirmation',opened&&returned&&warrior&&archer&&g.ev("P.cls==='a'"),JSON.stringify({opened,returned,warrior,archer,P:g.ev('typeof P')}));
}
console.log('\n'+(ko?`✘ ${ko} échec(s) sur ${ok+ko} :\n  - ${fails.join('\n  - ')}`:`✔ ${ok} tests réussis`));
process.exit(ko?1:0);
