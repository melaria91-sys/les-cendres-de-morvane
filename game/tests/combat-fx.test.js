'use strict';
/* Animations ciblées des champs et coordonnées du rendu tactique. */
const {loadGame}=require('./harness.js'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));let ok=0,bad=0;
const check=(n,v)=>{if(v){ok++;console.log('  ✔ '+n)}else{bad++;console.log('  ✘ '+n)}};
const g=loadGame(root,{seed:91});g.ev("csStart('m');zclose&&zclose();startCombat('c',{types:[0]})");
const r=g.ev(`(()=>{P.spec='mage_runes';C.td=true;TD={cs:40,x0:20,y0:30,bw:320,fw:8,tok:new Map(),fire:[],pp:[],spl:null};tw=th=40;const target={x:3,y:4,vx:3,vy:4};const ids=['binding_glyph','confinement_circle','cinder_rift','berserker_rage'];const out={};ids.forEach(id=>{C.fx=[];fxAbility({id,target:'cell',element:id=='cinder_rift'?'fire':'arcane'},C.pl,target);out[id]=C.fx.map(f=>({k:f.k,x:f.x,y:f.y,col:f.col}))});return JSON.stringify(out)})()`),o=JSON.parse(r);
check('glyphe, cercle et fissure créent chacun une animation dédiée',o.binding_glyph.some(f=>f.k==='freeze')&&o.confinement_circle.some(f=>f.k==='sanctuary')&&o.cinder_rift.some(f=>f.k==='embers'));
check('exécution du guerrier crée une aura dédiée',o.berserker_rage.some(f=>f.k==='aura'));
check('animations de cellule centrées sur le centre logique de la cible',Object.values(o).every(L=>L.every(f=>f.x===20+(3.5*40)&&f.y===30+(4.5*40))));
check('aucune erreur JS',g.errs.length===0);
console.log(bad?'ÉCHEC '+bad+'/'+(ok+bad):'OK '+ok+' vérifications');process.exit(bad?1:0);
