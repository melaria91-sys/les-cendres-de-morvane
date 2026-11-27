'use strict';
/* Difficulté par type d'ennemi (2 ennemis du même type) : repère les monstres trop faibles ou trop forts pour leur zone.
   Usage : node tests/enemies.js [racine] [N] */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..')),N=+process.argv[3]||40;
const bot=fs.readFileSync(path.join(__dirname,'bot.js'),'utf8');
function run(b,ty,cls,L,seed){const g=loadGame(root,{seed});g.w.__adv=g.advance;g.ev(bot,'bot.js');g.ev("(function(){const _g=gain;gain=function(x){globalThis.__pre=P.hp;return _g(x)}})()");
  let w=0,lost=0,tn=0,names='';
  for(let i=0;i<N;i++){g.ev(`csStart('${cls}')`);g.ev(`(function(){while(P.lv<${L}){gain((typeof xpNeed=='function'?xpNeed(P.lv):P.lv*50)-P.xp)}P.xp=0;P.hp=P.hpm})()`);g.ev(`startCombat('${b}',{types:[${ty},${ty}]})`);g.advance(3000);if(!i)names=g.ev("C.en.map(e=>e.n+' niv'+e.lv+' PV'+e.hpm+' dég '+e.d[0]+'-'+e.d[1]+' arm'+e.ar+' PA/coup '+Math.floor(6/e.c)+' PM'+e.pm+' port'+e.po).join(' | ')");
    const r=g.ev("botFight(ms=>__adv(ms))");if(r.w){w++;lost+=(r.hp0-g.ev('globalThis.__pre'))/r.hpm0*100}tn+=r.turns;g.ev("if(C){C=null;$('cb').style.display='none'}")}
  return{win:w/N*100,loss:w?lost/w:0,turns:tn/N,names}}
const probe=loadGame(root,{seed:1});
for(const[b,Ls]of[['v',[1,3,5]],['c',[5]]]){const names=probe.ev(`MON['${b}'].map(m=>m[0])`);
  for(let ty=0;ty<names.length;ty++)for(const L of Ls){const rg=run(b,ty,'g',L,100+ty*7+L),ra=run(b,ty,'a',L,100+ty*7+L);
    console.log(`${b} ${names[ty].padEnd(13)} héros niv ${L} | G ${rg.loss.toFixed(0).padStart(3)}% (${rg.win.toFixed(0)}%) ${rg.turns.toFixed(1)} t | A ${ra.loss.toFixed(0).padStart(3)}% (${ra.win.toFixed(0)}%) ${ra.turns.toFixed(1)} t | ${L==Ls[0]?rg.names.split(' | ')[0]:''}`)}}
