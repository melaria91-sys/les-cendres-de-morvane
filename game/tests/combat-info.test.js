'use strict';
/* LisibilitÃ© des valeurs de combat, fiche de cible et nombres flottants. */
const {loadGame}=require('./harness.js'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));let ok=0,bad=0;
const check=(n,v)=>{if(v){ok++;console.log('  âœ” '+n)}else{bad++;console.log('  âœ˜ '+n)}};
const g=loadGame(root,{seed:92});g.ev("csStart('m');zclose&&zclose();startCombat('c',{types:[0]})");
g.ev(`C.ins={n:'Ennemi',e:'ðŸ‘¹',hp:17.6,hpm:32.4,lv:2,d:[4.4,8.6],ar:2.7,po:1,pm:2,st:[{k:'shield',v:3.8,t:2},{k:'psn',v:1.6,t:1}]};C.sel=null;C.over=false;cinfo()`);
const html=g.ev("document.getElementById('cin').innerHTML");
check('fiche ennemi affiche des PV, dégâts et armure entiers',/PV 18\/32/.test(html)&&/Dégâts 4–9/.test(html)&&/Armure 3/.test(html));
check('fiche de sélection détaille états positifs et négatifs avec valeur et durée',/state good/.test(html)&&/Bouclier · 4 · 2 tours/.test(html)&&/state bad/.test(html)&&/Poison · 2 · 1 tour/.test(html));
g.ev("document.getElementById('cl').innerHTML='';cl('Dégâts 12.6, reçus 3.2')");
check('journal convertit les nombres affichés en entiers',g.ev("document.getElementById('cl').textContent")==='Dégâts 13, reçus 3');
const render=g.ev(`(()=>{const out=[];C.fl=[{u:{vx:1,vy:1},x:'Esquive',c:'#fff',o:{},t:1000},{u:{vx:1,vy:1},x:12.6,c:'#fff',o:{},t:1000}];const z={save(){},restore(){},translate(){},scale(){},strokeText(v){out.push(String(v))},fillText(){}};tw=40;th=40;C.td=false;cftx(z,1000);return out.join('|')})()`);
check('nombres flottants arrondis sans casser les textes non numériques',render.includes('Esquive')&&render.includes('13')&&!render.includes('NaN'));
check('aucune erreur JS',g.errs.length===0);
console.log(bad?'Ã‰CHEC '+bad+'/'+(ok+bad):'OK '+ok+' vÃ©rifications');process.exit(bad?1:0);
