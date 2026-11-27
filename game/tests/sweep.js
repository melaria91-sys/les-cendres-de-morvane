'use strict';
/* Balayage de variantes d'équilibrage sans toucher aux fichiers : chaque variante est un morceau de JavaScript appliqué aux données après chargement
   (ex. "CL.g.g.hp=12;SP.g[0].d=[6,9]"). Mêmes graines pour toutes les variantes (comparaison à bruit réduit).
   Usage : node tests/sweep.js <racine> <N> '<json {nom: code}>' [--gear] */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]),N=+process.argv[3]||40,V=JSON.parse(process.argv[4]||'{"base":""}'),GEAR=process.argv.includes('--gear');
const bot=fs.readFileSync(path.join(__dirname,'bot.js'),'utf8');
const GEARBY={1:[],2:['tablier_auberge'],3:['tablier_auberge','gilet_maire','ceinture_plumes'],4:['battant_cloche','gilet_maire','bottes_rongees'],5:['battant_cloche','gilet_maire','bottes_rongees','gants_fer','capuchon_hesper']};
const CELLS=process.env.CELLS?process.env.CELLS.split(',').map(x=>{const m=x.match(/^(\d)([vc])(\d)$/);return[+m[1],m[2],+m[3]]}):[[1,'v',2],[1,'v',3],[3,'v',2],[3,'v',3],[5,'v',2],[5,'v',3],[5,'c',2],[5,'c',3]];
function hero(g,cls,L,gear){g.ev(`csStart('${cls}')`);g.ev(`(function(){while(P.lv<${L}){gain((typeof xpNeed=='function'?xpNeed(P.lv):P.lv*50)-P.xp)}P.xp=0;})()`);for(const id of gear)g.ev(`(function(){const it=IT('${id}');if(!P.eq[it.slot]){inv.push(row(it));equip(inv.length-1)}})()`);g.ev('P.hp=P.hpm;inv.length=Math.min(inv.length,20)')}
function cell(patch,cls,L,b,n,seed){const g=loadGame(root,{seed});g.w.__adv=g.advance;g.ev(bot,'bot.js');if(patch)g.ev(patch,'variante');
  g.ev("(function(){const _g=gain;gain=function(x){globalThis.__pre=P.hp;return _g(x)}})()");
  let w=0,lost=0,turns=0,cnt=0;
  for(let i=0;i<N;i++){hero(g,cls,L,GEAR?GEARBY[L]||[]:[]);g.ev(`startCombat('${b}',{n:${n}})`);g.advance(3000);const r=g.ev("botFight(ms=>__adv(ms))");
    if(r.w){w++;lost+=(r.hp0-g.ev('globalThis.__pre'))/r.hpm0*100}turns+=r.turns;cnt++;g.ev("if(C){C=null;$('cb').style.display='none'}")}
  return{win:w/cnt*100,loss:w?lost/w:0,turns:turns/cnt}}
const names=Object.keys(V);const out={};
for(const nm of names){out[nm]=CELLS.map(([L,b,n],k)=>({g:cell(V[nm],'g',L,b,n,7000+k*31),a:cell(V[nm],'a',L,b,n,7000+k*31)}))}
const f=x=>String(Math.round(x)).padStart(3);
console.log(`N=${N}/case${GEAR?' avec équipement':' sans équipement'} — format : PV perdus % (victoire %) · tours   [g = Guerrier, a = Archer]`);
console.log('variante'.padEnd(10)+CELLS.map(([L,b,n])=>`${b}${L}n${n}`.padStart(17)).join(''));
for(const nm of names){console.log(nm.padEnd(10)+out[nm].map(c=>`${f(c.g.loss)}(${f(c.g.win)}) ${(c.g.turns).toFixed(0).padStart(2)}`.padStart(17)).join('')+'   Guerrier');
  console.log(''.padEnd(10)+out[nm].map(c=>`${f(c.a.loss)}(${f(c.a.win)}) ${(c.a.turns).toFixed(0).padStart(2)}`.padStart(17)).join('')+'   Archer')}
fs.writeFileSync(process.env.OUT||'/tmp/sweep-out.json',JSON.stringify(out));
