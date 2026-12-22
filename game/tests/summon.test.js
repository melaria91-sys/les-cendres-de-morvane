'use strict';
/* Invocations alliées : déplacement tactique, cible, durée et fin de combat. */
const {loadGame}=require('./harness.js'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));let ok=0,bad=0;
const check=(n,v,d='')=>{if(v){ok++;console.log('  ✔ '+n)}else{bad++;console.log('  ✘ '+n+(d?' → '+d:''))}};
const make=seed=>{const g=loadGame(root,{seed});g.ev("csStart('m');zclose&&zclose();startCombat('c',{types:[0]})");return g};
const setup=(g,ally,en,obs='[]')=>g.ev(`C.ally=${JSON.stringify(ally)};C.en=[${en}];C.ob=new Map(${obs});C.wall=new Map();C.pl.x=0;C.pl.y=7;`);
const ally=(x,y,life=3,range=1)=>({ally:1,n:'Invocation',e:'✦',x,y,vx:x,vy:y,hp:10,hpm:10,damage:20,range,life,st:[]});
const foe=(x,y,hp=50,n='Cible',mn=false)=>`({n:${JSON.stringify(n)},e:'👹',x:${x},y:${y},vx:${x},vy:${y},hp:${hp},hpm:${hp},lv:1,d:[1,1],po:1,pm:1,ar:0,st:[],mn:${mn}})`;
{
 const g=make(81);setup(g,[ally(2,2)],[foe(3,2)]);g.ev('heroStart()');
 check('ennemi déjà à portée : une attaque sans déplacement',g.ev('C.en[0].hp===30&&C.ally[0]&&C.ally[0].x===2&&C.ally[0].life===2'),g.ev('JSON.stringify({en:C.en,ally:C.ally,rd:C.rd})'));
}
{
 const g=make(82);setup(g,[ally(0,0)],[foe(5,0)]);g.ev('heroStart()');
 check('hors portée : déplacement sur case accessible puis attaque dans le même tour',g.ev('C.ally[0]&&C.ally[0].x===4&&C.ally[0].y===0&&C.en[0].hp===30&&C.ally[0].life===2'),g.ev('JSON.stringify({en:C.en,ally:C.ally,rd:C.rd})'));
}
{
 const g=make(83);setup(g,[ally(0,0)],[foe(4,0)],"[['2,0']]");g.ev('heroStart()');
 check('obstacle : le chemin contourne la case bloquée sans la traverser et rejoint la portée',g.ev("C.ally[0].x+','+C.ally[0].y!=='2,0'&&C.en[0].hp===30"));
}
{
 const g=make(84);setup(g,[ally(0,0,2,1)],[foe(2,0,10,'Proche'),foe(4,0,50,'Lointain')]);g.ev('heroStart()');
 check('une attaque par tour : l’invocation choisit le plus proche puis conserve sa durée restante',g.ev('C.en[0].hp<=0&&C.en[1].hp===50&&C.ally.length===1&&C.ally[0].life===1'));
 g.ev('C.ally=[Object.assign('+JSON.stringify(ally(0,1,3,1))+',{damage:20})];C.en[0].hp=0;heroStart()');
 check('cible morte : acquisition automatique de la prochaine cible vivante',g.ev('C.en[1].hp===30'));
}
{
 const g=make(85);setup(g,[ally(0,0,1,1)],[foe(7,7,50)] ,"[['1,0'],['0,1']]");g.ev('heroStart()');
 check('aucun chemin disponible : ne traverse pas les obstacles et expire normalement',g.ev('C.ally.length===0&&C.en[0].hp===50'));
}
{
 const g=make(86);setup(g,[ally(1,1)],[foe(2,1,10,'Dernier')]);g.ev('heroStart()');
 check('mort du dernier ennemi principal : chk signale la victoire, invocation exclue du compte',g.ev('C.en[0].hp<=0&&chk()===1'));
}
{
 const g=make(87);setup(g,[ally(1,1)],[foe(2,1,10,'Minion',true)]);g.ev('heroStart()');
 check('invocation ennemie seule : nettoyage et condition de victoire restent cohérents',g.ev('chk()===1&&C.en[0].hp<=0'));
}
console.log(bad?'ÉCHEC '+bad+'/'+(ok+bad):'OK '+ok+' vérifications');process.exit(bad?1:0);
