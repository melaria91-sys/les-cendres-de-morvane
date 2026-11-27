'use strict';
/* Donjon « Souterrains du Moulin » (niveau conseillé 8) : 4 salles puis le boss, PV conservés d'une salle à l'autre, autels de repos (+30 % PV) comme dans le jeu.
   Usage : node tests/dungeon.js [racine] [N] — héros équipé de l'équipement de fin de chaîne du village + cape d'Odo. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..')),N=+process.argv[3]||30;
const bot=fs.readFileSync(path.join(__dirname,'bot.js'),'utf8');
const GEAR=['battant_cloche','gilet_maire','bottes_rongees','gants_fer','capuchon_hesper','cape_loup'];
function attempt(g,cls,L){g.ev(`csStart('${cls}')`);g.ev(`(function(){while(P.lv<${L}){gain((typeof xpNeed=='function'?xpNeed(P.lv):P.lv*50)-P.xp)}P.xp=0})()`);
  for(const id of GEAR)g.ev(`(function(){const it=IT('${id}');inv.push(row(it));equip(inv.length-1)})()`);g.ev('P.hp=P.hpm;inv.length=Math.min(inv.length,20)');
  const nr=g.ev("DJ.moulin.rooms.length");let cleared=0,hpBoss=null,bossTurns=0,bossLoss=0;
  for(let i=0;i<=nr;i++){const boss=i==nr;const hp0=g.ev('P.hp');
    g.ev(`(function(){const d=DJ.moulin,r=${boss?'d.boss':'d.rooms['+i+']'};startCombat('d',{en:r.en.map(([nm,lv])=>[dgMon(nm),lv]),dj:{id:'moulin',room:${i}},nm:r.n,lb:'c',obn:${boss?3:7},boss:${boss}})})()`);g.advance(3000);
    const r=g.ev("botFight(ms=>__adv(ms))");g.ev("if(C){C=null;$('cb').style.display='none'}");
    if(boss){hpBoss=hp0;bossTurns=r.turns}if(!r.w)return{cleared,died:i,hpBoss,bossTurns};cleared++;
    if(!boss&&g.ev(`!!DJ.moulin.rooms[${i}].rest`))g.ev('P.hp+=Math.min(Math.round(P.hpm*.3),P.hpm-P.hp)')}
  return{cleared,died:-1,hpBoss,bossTurns}}
const RES={};
console.log('Racine :',root,'— donjon du Moulin (4 salles + boss niv. 10), équipement de fin de chaîne, N =',N);
for(const cls of['g','a'])for(const L of(process.env.LV||'6,7,8,9').split(',').map(Number)){const g=loadGame(root,{seed:(+process.env.SEED||0)+500+L});g.w.__adv=g.advance;g.ev(bot,'bot.js');
  const R=[];for(let i=0;i<N;i++)R.push(attempt(g,cls,L));
  const ok=R.filter(r=>r.died<0).length,rooms=R.reduce((s,r)=>s+r.cleared,0)/N,deaths={};R.filter(r=>r.died>=0).forEach(r=>deaths[r.died]=(deaths[r.died]||0)+1);
  const hb=R.filter(r=>r.hpBoss!=null),hpb=hb.length?hb.reduce((s,r)=>s+r.hpBoss,0)/hb.length:0;
  RES[cls+L]=ok/N*100;
  console.log(`${cls=='g'?'Guerrier':'Archer  '} niv ${L} : donjon réussi ${(ok/N*100).toFixed(0).padStart(3)} % | salles vaincues en moyenne ${rooms.toFixed(1)}/5 | PV à l'entrée du boss ${hpb.toFixed(0)} | échecs par salle ${JSON.stringify(deaths)}`)}
/* Critères : au niveau conseillé (8) le donjon est faisable (≥ 90 % de réussite) ; deux niveaux en dessous (6) il n'est pas gagné d'avance (≤ 80 %). */
const fails=[],chk=(ok,msg)=>{console.log((ok?'  ✔ ':'  ✘ ')+msg);if(!ok)fails.push(msg)};
console.log('\nCritères');
for(const cls of['g','a']){const nm=cls=='g'?'Guerrier':'Archer';if(RES[cls+8]!=null)chk(RES[cls+8]>=90,`${nm} : niveau 8 (conseillé) réussi à ${RES[cls+8].toFixed(0)} % (≥ 90 %)`);if(RES[cls+6]!=null)chk(RES[cls+6]<=80,`${nm} : niveau 6 (deux niveaux sous le conseillé) réussi à ${RES[cls+6].toFixed(0)} % (≤ 80 %)`)}
console.log(fails.length?`\n✘ ${fails.length} critère(s) en échec`:'\n✔ critères du donjon satisfaits');process.exit(fails.length?1:0);
