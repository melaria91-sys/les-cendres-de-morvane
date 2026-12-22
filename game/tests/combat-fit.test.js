'use strict';
/* Test du démarrage différé du fond de combat après une première mesure nulle. */
const {loadGame}=require('./harness.js'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,bad=0;const check=(name,v)=>{if(v){ok++;console.log('  ✔ '+name)}else{bad++;console.log('  ✘ '+name)}};
const g=loadGame(root,{seed:71});
g.ev("csStart('g');zclose&&zclose()");
let w=0,h=0,raf=[];
Object.defineProperty(g.w.document.getElementById('cvw'),'clientWidth',{configurable:true,get:()=>w});
Object.defineProperty(g.w.document.getElementById('cvw'),'clientHeight',{configurable:true,get:()=>h});
g.w.requestAnimationFrame=fn=>{raf.push(fn);return raf.length};
g.ev("startCombat('c',{types:[0,1]})");
check('mesure initiale nulle : le fond attend la mise en page',g.ev('C.bg==null')&&raf.length===1);
w=390;h=640;raf.shift()(16);
check('mesure disponible à la frame suivante : fond créé',g.ev('!!C.bg&&C.bg.width===390*CBT.d&&C.bg.height===640*CBT.d'));
check('rendu classique : le canvas conserve les dimensions CSS et DPR',g.ev('CBT.W===390&&CBT.H===640&&CBT.d>=1'));

/* Même scénario en rendu tactique, sans modifier les coordonnées ni les événements tactiles. */
const t=loadGame(root,{seed:72});t.ev("csStart('g');zclose&&zclose()");
w=0;h=0;raf=[];
Object.defineProperty(t.w.document.getElementById('cvw'),'clientWidth',{configurable:true,get:()=>w});
Object.defineProperty(t.w.document.getElementById('cvw'),'clientHeight',{configurable:true,get:()=>h});
t.w.requestAnimationFrame=fn=>{raf.push(fn);return raf.length};
t.ev("startCombat('f',{types:[0,1]})");
check('rendu tactique : mesure initiale nulle attend une frame',t.ev('C.td&&C.bg==null')&&raf.length===1);
w=414;h=736;raf.shift()(16);
check('rendu tactique : fond créé après mesure valide',t.ev('C.td&&!!C.bg&&CBT.W===414&&CBT.H===736&&TD.cs>0'));
check('aucune erreur JS dans les deux démarrages',g.errs.length===0&&t.errs.length===0);
console.log(bad?'ÉCHEC '+bad+'/'+(ok+bad):'OK '+ok+' vérifications');process.exit(bad?1:0);
