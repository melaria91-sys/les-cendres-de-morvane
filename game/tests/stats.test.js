'use strict';
/* Tests des caractéristiques : séparation base / équipement, PV, sauvegarde / rechargement, anciennes sauvegardes, données d'objets modifiées.
   Usage : node tests/stats.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
function check(name,cond,detail){if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}}
const G=(seed=1,save)=>loadGame(root,{seed,save});
const J=x=>JSON.stringify(x);
const snap=g=>g.ev("({lv:P.lv,hp:P.hp,hpm:P.hpm,f:P.f,d:P.d,a:P.a,pmb:P.pmb})");
const S=o=>o.lv+'|'+Math.round(o.hp)+'/'+o.hpm+' f'+o.f+' d'+o.d+' a'+o.a+' pm'+o.pmb;
const stat=o=>[o.hpm,o.f,o.d,o.a,o.pmb].join(',');
function levelTo(g,lv){g.ev(`(function(){while(P.lv<${lv}){gain((typeof xpNeed=='function'?xpNeed(P.lv):P.lv*50)-P.xp)}P.xp=0;P.hp=P.hpm})()`)}
function hero(cls,lv,seed){const g=G(seed);g.ev(`csStart('${cls}')`);levelTo(g,lv);return g}
const eqIt=(g,id)=>g.ev(`(function(){const it=IT('${id}');inv.push(row(it));equip(inv.length-1)})()`);
const unIt=(g,slot)=>g.ev(`unequip('${slot}')`);
const SLOT={ceinture_plumes:'belt',bottes_rongees:'feet',plastron_cuir:'chest',gants_fer:'hands',cape_loup:'cape',casque_tournesol:'head',gilet_maire:'chest',tablier_auberge:'belt',battant_cloche:'belt',capuchon_hesper:'head',gants_fermier:'hands'};
const IDS=Object.keys(SLOT);
/* somme des bonus d'un jeu d'objets, lue dans les DONNÉES courantes du jeu */
const sumEq=(g,ids)=>{const t={hp:0,f:0,d:0,a:0,pmb:0};for(const id of ids){const s=g.ev(`IT('${id}').s`);for(const k in s)t[k]+=s[k]}return t};
const baseOf=(g,cls,lv)=>g.ev(`typeof baseStats=='function'?baseStats('${cls}',${lv}):null`);
function expected(g,cls,lv,ids){let b=baseOf(g,cls,lv);if(!b){const c=g.ev(`CL['${cls}']`);b={hpm:c.hp+10*(lv-1),f:c.f+lv-1,d:c.d+lv-1,a:c.a+lv-1,pmb:0}}const e=sumEq(g,ids);return{hpm:b.hpm+e.hp,f:b.f+e.f,d:b.d+e.d,a:b.a+e.a,pmb:(b.pmb||0)+e.pmb}}
const eqOf=ids=>{const m={};for(const id of ids)m[SLOT[id]]=id;return Object.values(m)};

console.log('Racine testée :',root);
console.log('\n[1] Caractéristiques = base(classe, niveau) + équipement, quel que soit l\'ordre des opérations');
for(const cls of['g','a'])for(const lv of[1,3,5]){const g=hero(cls,lv,3),ids=eqOf(['tablier_auberge','gilet_maire','bottes_rongees','gants_fer','capuchon_hesper']);ids.forEach(i=>eqIt(g,i));const s=snap(g),e=expected(g,cls,lv,ids);
  check(`${cls} niv ${lv} équipé : valeurs finales attendues`,stat(s)==stat(e),'obtenu '+S(s)+' / attendu '+stat(e));
  ids.forEach(i=>unIt(g,SLOT[i]));const s2=snap(g),b=expected(g,cls,lv,[]);check(`${cls} niv ${lv} : tout retirer ramène aux valeurs de base`,stat(s2)==stat(b),'obtenu '+S(s2)+' / attendu '+stat(b))}
{const g1=hero('g',1,3),g2=hero('g',1,3);const ids=['tablier_auberge','gilet_maire','bottes_rongees'];ids.forEach(i=>eqIt(g1,i));levelTo(g1,4);levelTo(g2,4);ids.forEach(i=>eqIt(g2,i));
  check('équiper puis monter de niveau = monter de niveau puis équiper',stat(snap(g1))==stat(snap(g2)),S(snap(g1))+' vs '+S(snap(g2)));}
{const g=hero('g',2,4);eqIt(g,'plastron_cuir');eqIt(g,'gilet_maire');unIt(g,'chest');const s=snap(g),e=expected(g,'g',2,[]);check('remplacer un objet puis le retirer ne laisse aucun bonus',stat(s)==stat(e),S(s)+' vs '+stat(e))}

console.log('\n[2] PV : aucun gain par équipement / retrait répétés');
{const g=hero('g',3,5),before=snap(g);g.ev("P.hp=P.hpm");const ids=['ceinture_plumes','gilet_maire','capuchon_hesper'];ids.forEach(i=>eqIt(g,i));
  /* PV entre le maximum sans objets et le maximum avec objets */
  const b0=expected(g,'g',3,[]).hpm;g.ev(`P.hp=${b0}+1`);const hp0=g.ev('P.hp');
  for(let k=0;k<3;k++){ids.forEach(i=>unIt(g,SLOT[i]));ids.forEach(i=>eqIt(g,i))}
  const hp1=g.ev('P.hp');check(`PV après 3 cycles retirer / rééquiper tous les objets (avant ${hp0}, après ${hp1})`,hp1<=hp0,'gain de '+(hp1-hp0)+' PV')}
{let worst=0,bad=null;const rnd=(a=>()=>(a=(a*1664525+1013904223)>>>0)/4294967296)(77);
  for(let n=0;n<60;n++){const g=hero(rnd()<.5?'g':'a',1+Math.floor(rnd()*5),100+n);g.ev(`P.hp=Math.max(1,Math.round(P.hpm*${(.3+rnd()*.7).toFixed(2)}))`);
    for(let s=0;s<25;s++){const hp=g.ev('P.hp'),id=IDS[Math.floor(rnd()*IDS.length)],eqd=g.ev(`!!P.eq['${SLOT[id]}']`);
      if(rnd()<.5||!eqd)eqIt(g,id);else unIt(g,SLOT[id]);
      if(rnd()<.2)g.ev(`P.hp=Math.min(P.hpm,P.hp+${Math.floor(rnd()*6)})`);
      const hp2=g.ev('P.hp');if(g.ev('P.hp')>hp&&!g.ev('0')){}
      /* le seul gain admis est celui qu'on vient d'injecter volontairement (0 à 5) */
      const inj=0;worst=Math.max(worst,hp2-hp)}
  }
  /* version stricte : séquences sans soin volontaire */
  let maxGain=0;for(let n=0;n<60;n++){const g=hero(rnd()<.5?'g':'a',1+Math.floor(rnd()*5),300+n);g.ev(`P.hp=Math.max(1,Math.round(P.hpm*${(.3+rnd()*.7).toFixed(2)}))`);
    for(let s=0;s<25;s++){const hp=g.ev('P.hp'),id=IDS[Math.floor(rnd()*IDS.length)],eqd=g.ev(`!!P.eq['${SLOT[id]}']`);if(rnd()<.5||!eqd)eqIt(g,id);else unIt(g,SLOT[id]);maxGain=Math.max(maxGain,g.ev('P.hp')-hp)}}
  check('séquences aléatoires d\'équipement : les PV actuels n\'augmentent jamais',maxGain<=0,'gain maximal observé : '+maxGain+' PV')}
{const g=hero('a',2,9);eqIt(g,'tablier_auberge');g.ev('P.hp=P.hpm');const m=g.ev('P.hpm'),hp=g.ev('P.hp');check('PV actuels jamais supérieurs au maximum',hp<=m,hp+'/'+m)}

console.log('\n[3] Sauvegarde et rechargement d\'un héros équipé');
for(const cls of['g','a']){const g=hero(cls,4,11);['tablier_auberge','gilet_maire','bottes_rongees','gants_fer','capuchon_hesper'].forEach(i=>eqIt(g,i));g.ev('P.hp=Math.round(P.hpm*.7)');const a=snap(g);g.ev('saveGame(1)');g.ev('loadGame()');const b=snap(g);
  check(`${cls} : rechargement dans la même page (${S(a)})`,J(a)==J(b),S(b));
  const raw=g.w.localStorage.getItem('morvane_save_v2');const g2=G(2,raw);g2.ev('loadGame()');const c=snap(g2);check(`${cls} : démarrage à froid avec la sauvegarde`,J(a)==J(c),S(c));
  g2.ev('saveGame(1)');g2.ev('loadGame()');g2.ev('saveGame(1)');g2.ev('loadGame()');check(`${cls} : 3 cycles sauvegarde / chargement sans dérive`,J(snap(g2))==J(a),S(snap(g2)));
  ['tablier_auberge','gilet_maire','bottes_rongees','gants_fer','capuchon_hesper'].forEach(i=>unIt(g2,SLOT[i]));check(`${cls} : après rechargement, tout retirer ramène à la base`,stat(snap(g2))==stat(expected(g2,cls,4,[])),S(snap(g2)))}

console.log('\n[4] Données d\'objets modifiées entre deux versions (sauvegarde créée AVANT la modification)');
{const g=hero('g',3,21);['plastron_cuir','ceinture_plumes'].forEach(i=>eqIt(g,i));g.ev('saveGame(1)');const raw=g.w.localStorage.getItem('morvane_save_v2');
  const g2=G(5,raw);g2.ev("(function(){const it=IT('plastron_cuir');it.s={a:3,hp:12,f:1};const b=IT('ceinture_plumes');b.s={d:2,hp:3}})()");g2.ev('loadGame()');
  const s=snap(g2),e=expected(g2,'g',3,['plastron_cuir','ceinture_plumes']);check('valeurs cohérentes avec les NOUVELLES données de l\'objet',stat(s)==stat(e),'obtenu '+S(s)+' / attendu '+stat(e));
  ['chest','belt'].forEach(k=>unIt(g2,k));check('retirer les objets modifiés ramène exactement à la base',stat(snap(g2))==stat(expected(g2,'g',3,[])),S(snap(g2)));}
{const g=hero('a',3,22);['gilet_maire','capuchon_hesper'].forEach(i=>eqIt(g,i));g.ev('saveGame(1)');const raw=g.w.localStorage.getItem('morvane_save_v2');
  const g2=G(6,raw);g2.ev("ITEMS.splice(ITEMS.findIndex(i=>i.id=='gilet_maire'),1)");g2.ev('loadGame()');
  const s=snap(g2),e=expected(g2,'a',3,['capuchon_hesper']);check('objet supprimé des données : son bonus ne reste pas actif',stat(s)==stat(e),'obtenu '+S(s)+' / attendu '+stat(e));}

console.log('\n[5] Anciennes sauvegardes (fixtures créées par la version précédente du jeu)');
const FX=path.join(__dirname,'fixtures');
for(const f of fs.existsSync(FX)?fs.readdirSync(FX).filter(x=>x.endsWith('.json')):[]){const raw=fs.readFileSync(path.join(FX,f),'utf8'),d=JSON.parse(raw);const g=G(8,raw);g.ev('loadGame()');
  const ok1=g.ev("!!P&&Number.isFinite(P.hp)&&Number.isFinite(P.hpm)&&Number.isFinite(P.f)&&Number.isFinite(P.d)&&Number.isFinite(P.a)&&Number.isFinite(P.pmb)&&P.hp>=1&&P.hp<=P.hpm");
  check(f+' : chargement valide (aucune valeur absente ou aberrante)',ok1,ok1?'':S(snap(g)));
  const ids=g.ev("Object.values(P.eq).filter(Boolean).map(i=>i.id)");check(f+' : '+ids.length+' objet(s) équipé(s) conservé(s)',ids.length==Object.keys(d.eq||{}).length,ids.join(','));
  check(f+' : valeurs finales = base + équipement',stat(snap(g))==stat(expected(g,d.P.cls,d.P.lv,ids)),S(snap(g))+' / attendu '+stat(expected(g,d.P.cls,d.P.lv,ids)));
  check(f+' : sac, butin en attente et quêtes conservés',g.ev('inv.length')==(d.inv||[]).length&&g.ev('(P.stash||[]).length')==((d.P.stash||[]).length)&&g.ev('Object.keys(QS).length')==Object.keys(d.QS||{}).length);
  const lv0=d.P.lv,xp0=d.P.xp;check(f+' : niveau et XP conservés',g.ev('P.lv')==lv0&&g.ev('P.xp')==xp0,g.ev('P.lv')+'/'+g.ev('P.xp')+' vs '+lv0+'/'+xp0)}


console.log('\n[6] Séquences aléatoires mêlant équipement, montées de niveau, dégâts, rechargements (même page et démarrage à froid)');
{const rnd=(a=>()=>(a=(a*1664525+1013904223)>>>0)/4294967296)(2026),SLOTS=['head','cape','chest','belt','hands','feet'],viol=[];let steps=0,cold=0,lvUps=0;
  for(let n=0;n<40;n++){const cls=rnd()<.5?'g':'a';let g=G(700+n);g.ev(`csStart('${cls}')`);let xpTot=0;
    for(let s=0;s<40;s++){g.ev('inv.length=Math.min(inv.length,12)');const bef=g.ev("({lv:P.lv,hp:P.hp,hpm:P.hpm})"),r=rnd();let kind;
      if(r<.30){eqIt(g,IDS[Math.floor(rnd()*IDS.length)]);kind='equip'}
      else if(r<.48){const sl=SLOTS[Math.floor(rnd()*6)];if(g.ev(`!!P.eq['${sl}']`))unIt(g,sl);kind='unequip'}
      else if(r<.63){const x=Math.floor(30+rnd()*350);g.ev(`gain(${x})`);xpTot+=x;kind='gain'}
      else if(r<.73){g.ev(`P.hp=Math.max(1,Math.round(P.hpm*${(.2+rnd()*.8).toFixed(2)}))`);kind='dégâts'}
      else if(r<.90){g.ev('saveGame(1)');g.ev('loadGame()');kind='reload'}
      else{g.ev('saveGame(1)');const raw=g.w.localStorage.getItem('morvane_save_v2');g=G(800+n*50+s,raw);g.ev('loadGame()');cold++;kind='cold'}
      steps++;
      const st=g.ev("({lv:P.lv,xp:P.xp,hp:P.hp,hpm:P.hpm,f:P.f,d:P.d,a:P.a,pmb:P.pmb,ids:Object.values(P.eq).filter(Boolean).map(i=>i.id),cum:(function(){let c=P.xp;for(let l=1;l<P.lv;l++)c+=(typeof xpNeed=='function'?xpNeed(l):l*50);return c})(),need:(typeof xpNeed=='function'?xpNeed(P.lv):P.lv*50)})");
      const e=expected(g,cls,st.lv,st.ids);
      if(stat(st)!=stat(e))viol.push(`${kind} : stats ${stat(st)} ≠ ${stat(e)}`);
      if(!(st.hp>=1&&st.hp<=st.hpm))viol.push(`${kind} : PV ${st.hp}/${st.hpm}`);
      if(st.lv>bef.lv)lvUps++;
      if(kind=='equip'||kind=='unequip'){if(st.hp>bef.hp)viol.push(`${kind} : PV ${bef.hp}→${st.hp}`)}
      if(kind=='reload'||kind=='cold'){if(st.hp!=bef.hp||st.lv!=bef.lv)viol.push(`${kind} : PV/niveau modifiés (${bef.hp}→${st.hp}, niv ${bef.lv}→${st.lv})`)}
      if(kind=='gain'&&st.lv>bef.lv&&st.hp!=st.hpm)viol.push('montée de niveau sans PV pleins');
      if(kind=='gain'&&st.lv==bef.lv&&st.hp!=bef.hp)viol.push('gain d\'XP sans montée de niveau qui change les PV');
      if(st.cum!=xpTot)viol.push(`${kind} : XP cumulée ${st.cum} ≠ ${xpTot} gagnée`);
      if(!(st.xp>=0&&st.xp<st.need))viol.push(`${kind} : XP restante ${st.xp} hors de [0, ${st.need}[`)}}
  check(`aucune violation sur ${steps} opérations (${cold} démarrages à froid, ${lvUps} montées de niveau) : stats = base + équipement, 1 ≤ PV ≤ max, PV jamais augmentés par équipement / retrait / rechargement, XP cumulée exacte`,!viol.length,viol.slice(0,4).join(' ; '))}
console.log('\n'+(ko?`✘ ${ko} échec(s) sur ${ok+ko} :\n  - ${fails.join('\n  - ')}`:`✔ ${ok} tests réussis`));
process.exit(ko?1:0);
