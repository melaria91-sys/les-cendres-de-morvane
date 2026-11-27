'use strict';
/* Références de la refonte graphique (phase 0) — jsdom, sans rendu. Usage : node tests/reference.test.js [racine]      |   --write : régénère les témoins (volontairement seulement)
   Prouve que le rendu ne touche à aucune règle : mêmes graines + même bot (tests/bot.js) → mêmes déplacements, PA, PM, portées, dégâts, tours et résultats ;
   les données du jeu ne changent pas pendant les combats ; les sauvegardes témoins se chargent et se réécrivent à l'identique ; le choix de rendu n'y entre pas.
   Témoins : tests/reference/combat-reference.json et saves-index.json ; sauvegardes : tests/reference/saves/*.json. Le scénario, la graine ou le bot ne doivent pas changer sans régénérer les témoins. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(process.argv.find((a,i)=>i>1&&!a.startsWith('--'))||path.join(__dirname,'..')),WRITE=process.argv.includes('--write');
const FX=path.join(__dirname,'fixtures'),P0=path.join(__dirname,'reference'),SAVD=path.join(P0,'saves'),CMB=path.join(P0,'combat-reference.json'),IDX=path.join(P0,'saves-index.json'); /* tout est dans reference/ : tutorial.test.js lit chaque .json de fixtures/ comme une sauvegarde de la version du tutoriel, nos témoins n'y ont pas leur place */
const BOT=fs.readFileSync(path.join(__dirname,'bot.js'),'utf8');
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const sha=s=>crypto.createHash('sha1').update(s).digest('hex').slice(0,12);
const firstDiff=(a,b,p='')=>{if(JSON.stringify(a)===JSON.stringify(b))return null;
 if(Array.isArray(a)&&Array.isArray(b)){for(let i=0;i<Math.max(a.length,b.length);i++){const d=firstDiff(a[i],b[i],p+'['+i+']');if(d)return d}}
 else if(a&&b&&typeof a=='object'&&typeof b=='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const d=firstDiff(a[k],b[k],p+'.'+k);if(d)return d}}
 return p+' : '+JSON.stringify(a)+' ≠ '+JSON.stringify(b)};
/* ---------- scénarios de combat (même construction que balance.js et dungeon.js) ---------- */
const GEARBY={1:[],2:['tablier_auberge'],3:['tablier_auberge','gilet_maire','ceinture_plumes'],4:['battant_cloche','gilet_maire','bottes_rongees'],5:['battant_cloche','gilet_maire','bottes_rongees','gants_fer','capuchon_hesper']};
const DJGEAR=['battant_cloche','gilet_maire','bottes_rongees','gants_fer','capuchon_hesper','cape_loup'];
const SC=[];let sd=9100;
for(const cls of['g','a'])for(const[lv,b,n,gear]of[[1,'v',1,0],[2,'v',2,1],[3,'v',3,1],[5,'c',2,1],[5,'f',2,1],[5,'m',2,1],[5,'c',3,0]])SC.push({id:cls+lv+'-'+b+n+(gear||lv==1?'':'-sans-equip'),cls,lv,b,n,gear,seed:sd++,fights:3});
SC.push({id:'g8-donjon-salle1',cls:'g',lv:8,dj:0,seed:sd++,fights:2},{id:'a8-donjon-boss',cls:'a',lv:8,dj:'boss',seed:sd++,fights:2});
const DRIVER=`
function refSnap(){return{h:[C.pl.x,C.pl.y,C.pl.pa,C.pl.pm,P.hp],e:C.en.map(function(e){return[e.n,e.lv,e.x,e.y,e.hp,e.pm,e.po]})}}
function refFight(adv,maxTurns){
  var ev=[],_cast=cast,_mv=botMoveTo,_hs=heroStart,_et=endT,pl=C.pl;
  var ini={h:[pl.x,pl.y,pl.pa,pl.pm,P.hp,P.hpm],e:C.en.map(function(e){return[e.n,e.lv,e.x,e.y,e.hp,e.pm,e.po,e.ar,(e.d||[]).join('-'),e.c,e.bh||'']}),ob:Array.from(C.ob.entries()).map(function(a){return a[0]+':'+a[1]}).sort(),reach:Array.from(bfs(pl,pl.pm)).map(function(a){return a[0]+'='+a[1]}).sort().join(';')};
  cast=function(s,u){var p=C.pl;ev.push(['C',s.n,s.k||'dmg',u?u.n:null,u?u.x:null,u?u.y:null,u?dm(p,u):null,inRng(s,u||{x:p.x,y:p.y}),(s.k=='aoe'?C.en.filter(function(e){return e.hp>0&&dm(p,e)<=(s.r||1)}).length:null),p.pa,p.pm,p.x,p.y]);return _cast.apply(this,arguments)};
  botMoveTo=function(x,y){var p=C.pl,m=bfs(p,p.pm);ev.push(['M',p.x,p.y,x,y,m.get(x+','+y),p.pm]);return _mv.apply(this,arguments)};
  heroStart=function(){var r=_hs.apply(this,arguments);if(C&&C.pl)ev.push(['T',C.rd,refSnap()]);return r};
  endT=function(){if(C&&C.pl)ev.push(['E',C.rd,C.pl.pa,C.pl.pm,P.hp]);return _et.apply(this,arguments)};
  var res;try{ev.push(['T',C.rd,refSnap()]);res=botFight(adv,maxTurns)}finally{cast=_cast;botMoveTo=_mv;heroStart=_hs;endT=_et}
  var fl=(C&&C.fl?C.fl:[]).map(function(f){return[f.u===(C&&C.pl)?'H':(f.u&&f.u.n)||'?',String(f.x)]});
  var log=Array.prototype.map.call(document.querySelectorAll('#cl div'),function(d){return d.textContent});
  return{init:ini,ev:ev,res:res,fl:fl,log:log,after:{lv:P.lv,xp:P.xp,hp:P.hp,inv:inv.length}}}`;
const DNAMES=['B','CL','ZL','MON','SP','SLOTS','STAT','PCT','CONS','ITEMS','LOOT','RAR','POI','MET','MAT','OUTILS','RECOLTES','ATELIERS','RECETTES','QN','QU','LOOK','WX','DMON','DJ'];
const digest=g=>sha(g.ev('JSON.stringify({'+DNAMES.map(n=>n+':typeof '+n+"=='undefined'?null:"+n).join(',')+'})'));
function hero(g,sc){g.ev(`csStart('${sc.cls}')`);g.ev(`(function(){while(P.lv<${sc.lv}){gain((typeof xpNeed=='function'?xpNeed(P.lv):P.lv*50)-P.xp)}P.xp=0;})()`);
 for(const id of(sc.dj!=null?DJGEAR:sc.gear?GEARBY[sc.lv]||[]:[]))g.ev(`(function(){const it=IT('${id}');if(!P.eq[it.slot]){inv.push(row(it));equip(inv.length-1)}})()`);g.ev('P.hp=P.hpm;inv.length=Math.min(inv.length,20)')}
function start(g,sc){if(sc.dj==null)return g.ev(`startCombat('${sc.b}',{n:${sc.n}})`);const boss=sc.dj==='boss';
 g.ev("(function(){var d=DJ.moulin,r="+(boss?'d.boss':'d.rooms['+sc.dj+']')+";startCombat('d',{en:r.en.map(function(a){return[dgMon(a[0]),a[1]]}),dj:{id:'moulin',room:"+(boss?'d.rooms.length':sc.dj)+"},nm:r.n,lb:'c',obn:"+(boss?3:7)+",boss:"+boss+"})})()")}
function runSc(sc){const g=loadGame(root,{seed:sc.seed});g.w.__adv=g.advance;g.ev(BOT,'bot.js');g.ev(DRIVER,'reference-driver');const d0=digest(g),fights=[];
 for(let i=0;i<sc.fights;i++){hero(g,sc);start(g,sc);g.advance(3000);const t=g.ev('refFight(function(ms){return __adv(ms)},60)'),c=JSON.parse(JSON.stringify(t));c.init.reach=[c.init.reach.split(';').length,sha(c.init.reach)];fights.push(c);g.ev("if(C){C=null;$('cb').style.display='none'}")}
 return{fights,d0,d1:digest(g),errs:g.errs.slice()}}
/* ---------- portées et déplacements (fonctions du jeu sur plateau vide) ---------- */
function probe(){const g=loadGame(root,{seed:7}),out={},POS=[[1,6],[3,3],[4,4],[7,0],[0,7]];
 for(const cls of['g','a']){g.ev(`csStart('${cls}')`);g.ev("startCombat('v',{n:1,obn:0})");
  const r=JSON.parse(g.ev(`JSON.stringify((function(){var o={},pl=C.pl,POS=${JSON.stringify(POS)};C.en.length=0;C.ob.clear();
   o.reach=POS.map(function(p){pl.x=p[0];pl.y=p[1];return[1,2,3,4,5,6].map(function(pm){return Array.from(bfs(pl,pm)).map(function(a){return a[0]+'='+a[1]}).sort().join(';')})});
   o.rng=SP[P.cls].map(function(s){return{n:s.n,a:s.a,b:s.b,r:s.r||null,k:s.k||'dmg',pa:s.pa,cells:POS.map(function(p){pl.x=p[0];pl.y=p[1];var c=[];for(var i=0;i<8;i++)for(var j=0;j<8;j++)if(inRng(s,{x:i,y:j}))c.push(i+','+j);return c.join(';')})}});
   C.ob.set('3,3',0);C.ob.set('4,3',0);C.ob.set('3,4',0);pl.x=1;pl.y=6;
   o.paths=[[6,1],[7,7],[3,2],[0,0],[1,6]].map(function(t){return JSON.stringify(bpath(pl,t[0],t[1]))});
   o.ms=[];Object.keys(MON).forEach(function(b){MON[b].forEach(function(m){[1,5,9].forEach(function(l){var e=mstat(m,l);o.ms.push([b,e.n,l,e.hp,e.pm,e.po,e.ar,(e.d||[]).join('-'),e.c,e.bh||''])})})});
   o.pm=[1,3,5,8].map(function(l){var s=P.lv;P.lv=l;var v=pmOf();P.lv=s;return[l,v]});return o})())`));
  out[cls]={reach:r.reach.map(row=>row.map(s=>[s?s.split(';').length:0,sha(s)])),rng:r.rng.map(s=>({n:s.n,a:s.a,b:s.b,r:s.r,k:s.k,pa:s.pa,cells:s.cells.map(c=>[c?c.split(';').length:0,sha(c)]),centre:s.cells[1]})),paths:r.paths,ms:r.ms,pm:r.pm}}
 out.pos=POS;return out}
/* ---------- chaque sort lancé isolément (portée, PA, dégâts, effets, déplacements) : couvre aussi ceux que le bot n'utilise pas ---------- */
function spells(){const g=loadGame(root,{seed:77}),out={};g.w.__adv=g.advance;
 for(const cls of['g','a']){const n=g.ev(`csStart('${cls}');SP['${cls}'].length`);
  for(let i=0;i<n;i++){g.ev(`csStart('${cls}')`);g.ev("(function(){while(P.lv<12){gain(xpNeed(P.lv)-P.xp)}P.xp=0;P.hp=Math.round(P.hpm*.5)})()");g.ev("startCombat('v',{n:3,obn:0})");g.advance(3000);
   const SNAP="{h:[C.pl.x,C.pl.y,C.pl.pa,C.pl.pm,P.hp,C.pl.st?JSON.stringify(C.pl.st):''],e:C.en.map(function(e){return[e.x,e.y,e.hp,e.st?JSON.stringify(e.st):'']}),cd:JSON.stringify(C.cd),us:JSON.stringify(C.us)}";
   const st=JSON.parse(g.ev("JSON.stringify((function(){var pl=C.pl,s=SP[P.cls]["+i+"],pos=[[4,4],[3,6],[5,5]];pl.x=3;pl.y=4;pl.vx=3;pl.vy=4;pl.pa=9;pl.pm=3;C.en.forEach(function(e,j){e.x=pos[j][0];e.y=pos[j][1];e.vx=e.x;e.vy=e.y;e.hp=500;e.hpm=500});var k=s.k||'dmg',t=(k=='aoe'||k=='self')?null:(C.en.filter(function(e){return inRng(s,e)})[0]||null),ok=(k=='aoe'||k=='self'||!!t),b="+SNAP+";if(ok)cast(s,t);return{n:s.n,k:k,pa:s.pa,a:s.a,b:s.b,r:s.r||null,tgt:t?[t.x,t.y]:null,cast:ok,before:b}})())"));
   g.advance(2500);
   const af=JSON.parse(g.ev("JSON.stringify(Object.assign("+SNAP+",{fl:C.fl.map(function(f){return[f.u===C.pl?'H':f.u.n,String(f.x)]}),log:Array.prototype.map.call(document.querySelectorAll('#cl div'),function(d){return d.textContent})}))"));
   out[cls+':'+st.n]=Object.assign(st,{after:af});g.ev("if(C){C=null;$('cb').style.display='none'}")}}
 return out}
/* ---------- sauvegardes témoins ---------- */
const SUMM="JSON.stringify({cls:P.cls,n:P.n,lv:P.lv,xp:P.xp,hp:P.hp,hpm:P.hpm,eq:Object.entries(P.eq).map(function(a){return[a[0],a[1]&&a[1].id||null]}),inv:inv,res:P.res||{},mt:P.mt||{},mtlv:{cuir:metLv('cuir'),cult:metLv('cult')},QS:QS,QM:Array.from(QM).sort(),seen:seen.size,stats:statsOf(P),pm:pmOf()})";
const summ=g=>JSON.parse(g.ev(SUMM));
const OLD=['archer-niv2-tres-ancien-format.json','archer-niv5-equipe.json','guerrier-niv1-debutant.json','guerrier-niv3-equipe.json','etape-I1/guerrier-cuir-niv4.json'];
const NEWS=['debut-guerrier','debut-archer','progression-guerrier','progression-archer'];
const loadSave=(txt,seed=8)=>{const g=loadGame(root,{seed,save:txt});g.w.document.getElementById('ld').click();return g};
const strip=t=>{const d=JSON.parse(t);delete d.ts;delete d.sid;delete d.rev;return JSON.stringify(d)};
function build(id){const cls=id.endsWith('guerrier')?'g':'a',prog=id.startsWith('progression'),g=loadGame(root,{seed:{'debut-guerrier':11,'debut-archer':12,'progression-guerrier':13,'progression-archer':14}[id]});
 g.ev(`csStart('${cls}')`);g.ev('zclose()');
 if(prog){const lv=cls=='g'?7:6;g.ev(`(function(){while(P.lv<${lv})gain(xpNeed(P.lv)-P.xp);P.xp=Math.floor(xpNeed(P.lv)/2);})()`);
  for(const i of['battant_cloche','gilet_maire','bottes_rongees','gants_fer','capuchon_hesper','cape_loup','ceinture_plumes'])g.ev(`(function(){const it=IT('${i}');if(it&&!P.eq[it.slot]){inv.push(row(it));equip(inv.length-1)}})()`);
  g.ev("inv.push(['Pain rassis','🍞',3],['Pomme ridée','🍎',4]);inv.push(row(IT('plastron_cuir')));P.hp=Math.round(P.hpm*.72)");
  g.ev("(function(){var m=Object.keys(MAT);P.res={};m.slice(0,5).forEach(function(k,i){P.res[k]=2+i})})()");
  g.ev(cls=='g'?"P.mt={cuir:{xp:110},cult:{xp:60}}":"P.mt={cuir:{xp:40},cult:{xp:150}}");
  g.ev(cls=='g'?"QS={a1:{s:2,p:0},m1:{s:2,p:0},e1:{s:2,p:0},a2:{s:1,p:2},m2:{s:1,p:0},s1:{s:1,p:1}};QM.add('maelle');QM.add('aldric')":"QS={a1:{s:2,p:0},a2:{s:2,p:0},e1:{s:2,p:0},h1:{s:1,p:1},m1:{s:1,p:0}};QM.add('maelle')");
  g.ev("__rv([[START[0],START[1]],[START[0]+1,START[1]],[START[0]+2,START[1]+1],[START[0]+3,START[1]+1]])");g.ev('hud()')}
 g.ev('saveGame(1)');const g2=loadSave(g.w.localStorage.getItem('morvane_save_v2'),9);g2.ev('saveGame(1)');return g2.w.localStorage.getItem('morvane_save_v2')} /* forme canonique : le jeu normalise certains champs à la première relecture (P.pity, consommables vers la réserve) */
/* ---------- exécution ---------- */
const stored=!WRITE&&fs.existsSync(CMB)?JSON.parse(fs.readFileSync(CMB,'utf8')):null,sidx=!WRITE&&fs.existsSync(IDX)?JSON.parse(fs.readFileSync(IDX,'utf8')):null;
console.log('Racine testée :',root,WRITE?'  (MODE ÉCRITURE des témoins)':'');
if(!WRITE){check('témoins présents (tests/fixtures/phase0) : combats et index des sauvegardes',!!stored&&!!sidx,'lancer : node tests/reference.test.js --write');if(!stored||!sidx){console.log('\n✘ témoins absents');process.exit(1)}}
const R={fights:{},dataSha1:null},table=[];
for(const sc of SC){const t0=Date.now(),r=runSc(sc);R.fights[sc.id]=r.fights;R.dataSha1=R.dataSha1||r.d0;
 const w=r.fights.filter(f=>f.res.w).length,turns=r.fights.map(f=>f.res.turns).join('/'),evn=r.fights.reduce((s,f)=>s+f.ev.length,0);
 table.push(`${sc.id.padEnd(22)} victoires ${w}/${sc.fights} | tours ${turns.padEnd(8)} | PV finaux ${r.fights.map(f=>f.res.hp1).join('/').padEnd(10)} | ${String(evn).padStart(3)} événements | ${((Date.now()-t0)/1000).toFixed(1)} s`);
 if(!WRITE){const d=firstDiff(r.fights,stored.fights[sc.id]);check(`combat ${sc.id} (${sc.fights} combats) : déplacements, PA, PM, portées, dégâts, tours et résultats identiques à la référence`,!d,d);
  check(`combat ${sc.id} : données du jeu inchangées par les combats (empreinte avant = après = référence)`,r.d0===r.d1&&r.d0===stored.dataSha1&&!r.errs.length,r.errs[0]||r.d0+' / '+r.d1+' / '+stored.dataSha1)}}
console.log('\n'+table.join('\n')+'\n');
const PR=probe(),SPL=spells();
if(!WRITE){const d0=firstDiff(SPL,stored.spells);check('chaque sort lancé isolément ('+Object.keys(SPL).length+' sorts, Guerrier et Archer, zones d’effet, soins, boucliers, charge, sprint) : PA, portée, dégâts, effets, positions et journal identiques à la référence',!d0,d0);const d=firstDiff(PR,stored.probe);check('portées (inRng, 2 classes × tous les sorts × 5 positions), cases atteignables (bfs, 1 à 6 PM × 5 positions), chemins (bpath) et statistiques ennemies (mstat) identiques à la référence',!d,d)}
/* sauvegardes */
const SV={};
if(WRITE){fs.mkdirSync(SAVD,{recursive:true});for(const id of NEWS){const txt=build(id);fs.writeFileSync(path.join(SAVD,id+'.json'),txt);SV[id]=txt}}
const idxOut={};
for(const f of[...OLD.map(x=>path.join(FX,x)),...NEWS.map(id=>path.join(SAVD,id+'.json'))]){const key=path.relative(__dirname,f).replace(/\\/g,'/'),txt=fs.readFileSync(f,'utf8'),g=loadSave(txt),s=summ(g);idxOut[key]=s;
 if(!WRITE){check(`sauvegarde « ${key} » : chargée sans erreur, contenu retrouvé (niveau ${s.lv}, ${s.inv.length} lignes de sac, ${Object.keys(s.QS).length} quêtes, métiers ${JSON.stringify(s.mtlv)})`,!g.errs.length&&!firstDiff(s,sidx[key]),g.errs[0]||firstDiff(s,sidx[key]));
  if(NEWS.some(id=>key.endsWith('/'+id+'.json'))){g.ev('saveGame(1)');const re=g.w.localStorage.getItem('morvane_save_v2'),d=firstDiff(JSON.parse(strip(re)),JSON.parse(strip(txt)));check(`sauvegarde « ${key} » : réécrite à l’identique (hors horodatage, session et révision) et sans trace du choix de rendu`,!d&&!/rendu/i.test(re),d)}}}
if(WRITE){const J=o=>JSON.stringify(o);
 fs.mkdirSync(P0,{recursive:true});
 fs.writeFileSync(CMB,'{"version":1,"note":"Référence de combat de la phase 0 (refonte graphique) : voir tests/reference.test.js",\n"scenarios":'+J(SC)+',\n"dataSha1":'+J(R.dataSha1)+',\n"probe":'+J(PR)+',\n"spells":'+J(SPL)+',\n"fights":{\n'+Object.keys(R.fights).map(k=>J(k)+':'+J(R.fights[k])).join(',\n')+'\n}}\n');
 fs.writeFileSync(IDX,'{\n'+Object.keys(idxOut).map(k=>J(k)+':'+J(idxOut[k])).join(',\n')+'\n}\n');
 console.log('Témoins écrits :',path.relative(root,CMB),`(${(fs.statSync(CMB).size/1024).toFixed(0)} Ko),`,path.relative(root,IDX),'et',NEWS.length,'sauvegardes dans',path.relative(root,SAVD));process.exit(0)}
check('scénarios de référence inchangés (même liste, mêmes graines)',!firstDiff(SC,stored.scenarios),firstDiff(SC,stored.scenarios));
console.log('\n'+(ko?`✘ ${ko} échec(s) sur ${ok+ko} :\n  - ${fails.join('\n  - ')}`:`✔ ${ok} réussi(s), 0 échec(s)`));
process.exit(ko?1:0);
