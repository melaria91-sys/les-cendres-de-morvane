
'use strict';
/* Sonde « avant / après » indépendante de la version : mesure sur le vrai code (1) les dégâts reçus selon l'armure (eAtk, coup brut 8)
   et (2) le bonus de dégâts selon la caractéristique de la classe (bonusOf). Fonctionne sur l'ancienne et la nouvelle version.
   Usage : node tests/probe.js [racine] */
const {loadGame}=require('./harness.js'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const g=loadGame(root,{seed:77});g.ev("csStart('g')");g.ev("startCombat('v',{n:1})");g.advance(3000);
const probe=(a,N)=>{let tot=0;for(let i=0;i<N;i++){g.ev(`(function(){const e=C.en[0];e.d=[8,8];e.po=1;e.bh='';e.cg=0;e.fx=[];e.st=[];C.pl.st=[];P.a=${a};P.hp=P.hpm;eAtk(e,()=>{})})()`);g.advance(300);tot+=g.ev('P.hpm-P.hp')}return tot/N};
console.log('Racine :',root);
console.log('Dégâts moyens reçus pour un coup brut de 8, selon l\'armure interne (demi-points) :');
console.log('  '+[6,7,8,9,10,11,12].map(a=>`${a}→${probe(a,200).toFixed(2)}`).join('  '));
for(const[cls,key,vals]of[['g','f',[8,9,10,11,12,13]],['a','d',[9,10,11,12,13,14]]]){const h=loadGame(root,{seed:5});h.ev(`csStart('${cls}')`);
  console.log(`Bonus de dégâts du 1er sort (3 PA) selon ${key==='f'?'la Force':'la Dextérité'} (${cls==='g'?'Guerrier':'Archer'}) :`);
  console.log('  '+vals.map(v=>`${key}=${v}→+${h.ev(`P.${key}=${v};bonusOf(SP[P.cls][0])`).toFixed(2)}`).join('  '))}
