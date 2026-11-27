'use strict';
/* Fabrique des sauvegardes « anciennes » avec la version PRÉCÉDENTE du jeu (racine donnée en argument) : node tests/make-fixtures.js <ancienne racine>
   Les fichiers produits (tests/fixtures/*.json) sont versionnés : ils servent de témoins de migration pour les versions suivantes. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]),out=path.join(__dirname,'fixtures');fs.mkdirSync(out,{recursive:true});
function lv(g,n){g.ev(`(function(){while(P.lv<${n})gain(P.lv*50-P.xp)})()`)}
const eq=(g,id)=>g.ev(`(function(){const it=IT('${id}');inv.push(row(it));equip(inv.length-1)})()`);
const write=(n,g,mut)=>{g.ev('saveGame(1)');const d=JSON.parse(g.w.localStorage.getItem('morvane_save_v2'));if(mut)mut(d);fs.writeFileSync(path.join(out,n),JSON.stringify(d));console.log(n,JSON.stringify({lv:d.P.lv,xp:d.P.xp,hp:d.P.hp,hpm:d.P.hpm,f:d.P.f,d:d.P.d,a:d.P.a,eq:d.eq}))};
{const g=loadGame(root,{seed:1});g.ev("csStart('g')");lv(g,3);g.ev('P.xp=40');['gilet_maire','tablier_auberge','bottes_rongees'].forEach(i=>eq(g,i));g.ev("QS={a1:{s:2,p:0},m1:{s:1,p:0},e1:{s:1,p:0},a2:{s:1,p:2}};QM.add('maelle');inv.push(['Pomme','🍎',3,'#9ad','']);P.stash=[['Herbe médicinale','🌿',2,'#9ad']]");g.ev('P.hp=97');write('guerrier-niv3-equipe.json',g)}
{const g=loadGame(root,{seed:2});g.ev("csStart('a')");lv(g,5);g.ev('P.xp=120');['battant_cloche','gants_fer','capuchon_hesper','bottes_rongees','cape_loup','gilet_maire'].forEach(i=>eq(g,i));g.ev("QS={a1:{s:2,p:0},m1:{s:2,p:0},e1:{s:2,p:0},a2:{s:2,p:0},h1:{s:2,p:0},h2:{s:1,p:0}};QM.add('maelle');QM.add('hesper')");g.ev('P.hp=Math.round(P.hpm*.6)');write('archer-niv5-equipe.json',g)}
{const g=loadGame(root,{seed:3});g.ev("csStart('g')");write('guerrier-niv1-debutant.json',g)}
{const g=loadGame(root,{seed:4});g.ev("csStart('a')");lv(g,2);g.ev('P.xp=30;P.hp=70');eq(g,'plastron_cuir');
  /* très ancien format : champs récents absents (pmb, mp, mpm, pity, tips, stash, QM, QV, DS…) */
  write('archer-niv2-tres-ancien-format.json',g,d=>{for(const k of['pmb','mp','mpm','pity','tips','stash'])delete d.P[k];for(const k of['QM','QV','DS','camped','pdone','expl','srch','gath','stk'])delete d[k]})}
