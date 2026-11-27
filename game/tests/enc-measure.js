'use strict';
/* Mesure des rencontres d'expédition (étape D1) : sert à FIXER EXP.enc.p (probabilité d'une rencontre par case inconnue entrée). Hors `npm test` (≈ 6 min à 80 essais par case).
   Pour chaque héros de référence (classe × niveau, équipement attendu du chapitre 1, PV pleins) et chaque biome, le bot affronte DEUX rencontres de suite, tirées par le VRAI tirage du jeu (exEnc, règles livrées de EXP.enc),
   démarrées par le VRAI exFight(), SANS soin entre les deux : victoire à la 1re rencontre, PV perdus, victoire aux deux. On en déduit, pour une expédition de n cases inconnues et une probabilité p par case
   (plafond de 2 rencontres) : P(au moins une rencontre), rencontres attendues, P(défaite).
   Critères fixés AVANT la mesure : (R) au moins 40 % de chances d'une rencontre sur 5 cases inconnues (sinon la rencontre n'existe pas pour le joueur) ; (S) au plus 2 % de défaite par expédition de 5 cases inconnues, héros de référence à PV pleins.
   Héros de référence : champs niv. 1 à 5 ; forêt et montagne niv. 3 à 5 (le chapitre 1 y envoie le joueur à partir du niveau 3).
   Usage : node tests/enc-measure.js [racine du projet] [essais par case, 80 par défaut]   (NODE_PATH vers jsdom si besoin)
   Chaque case terminée est ajoutée à ROWS (défaut /tmp/enc-measure-rows.jsonl) : on peut la lancer par tranches (CELLS=c1,c2,c3 = biome + niveau) puis `node tests/enc-measure.js --report` pour les tableaux. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const A=process.argv.slice(2).filter(a=>!a.startsWith('--')),REPORT=process.argv.includes('--report');
const root=path.resolve(A[0]||path.join(__dirname,'..')),N=+A[1]||80,ROWS=process.env.ROWS||'/tmp/enc-measure-rows.jsonl',ONLY=(process.env.CELLS||'').split(',').filter(Boolean);
const bot=fs.readFileSync(path.join(__dirname,'bot.js'),'utf8');
/* équipement « attendu » du chapitre 1 selon le niveau du héros : le même que tests/balance.js */
const GEARBY={1:[],2:['tablier_auberge'],3:['tablier_auberge','gilet_maire','ceinture_plumes'],4:['battant_cloche','gilet_maire','bottes_rongees'],5:['battant_cloche','gilet_maire','bottes_rongees','gants_fer','capuchon_hesper']};
function hero(g,cls,L){g.ev(`csStart('${cls}')`);g.ev(`(function(){while(P.lv<${L}){gain(xpNeed(P.lv)-P.xp)}P.xp=0;})()`);
  for(const id of GEARBY[L])g.ev(`(function(){const it=IT('${id}');if(!P.eq[it.slot]){inv.push(row(it));equip(inv.length-1)}})()`);g.ev('P.hp=P.hpm;inv.length=Math.min(inv.length,20)')}
function cell(cls,L,b,seed){const g=loadGame(root,{seed,enc:true});g.w.__adv=g.advance;g.ev(bot,'bot.js');
  g.ev("(function(){const _g=gain;gain=function(x){globalThis.__pre=P.hp;return _g(x)}})()");
  g.ev("(function(){const S=EXP.enc;EXP.enc={p:{c:1,f:1,m:1},max:99,mx:S.mx}})()");     /* une rencontre à chaque tirage ; la composition reste celle livrée */
  let w1=0,w12=0,lost=0,n1=0,sizes=0;
  for(let i=0;i<N;i++){hero(g,cls,L);g.ev(`xped={sd:${seed+i*7919},ne:0,en:null}`);let won=0;
    for(let j=0;j<2;j++){g.ev(`xped.en=exEnc('${b}',${j});exFight()`);g.advance(3000);if(!j)sizes+=g.ev('C.en.length');
      const r=g.ev("botFight(ms=>__adv(ms))");g.ev("if(C){C=null;$('cb').style.display='none'}");
      if(!j){n1++;if(r.w){w1++;lost+=(r.hp0-g.ev('globalThis.__pre'))/r.hpm0*100}}
      if(!r.w)break;won++}
    if(won===2)w12++;g.ev('xped=null')}
  return{cls,L,b,win1:w1/n1*100,loss:w1?lost/w1:0,win12:w12/n1*100,size:sizes/n1}}
const REF=[...[1,2,3,4,5].map(L=>[L,'c']),...[3,4,5].flatMap(L=>[[L,'f'],[L,'m']])];
const f=(x,d=0)=>x.toFixed(d).padStart(4),line=r=>`${r.cls}  ${r.L}   ${r.b}     |  ${r.size.toFixed(1)}    |      ${f(r.win1)}        |    ${f(r.loss)}     |        ${f(r.win12)}`;
if(!REPORT){let k=0;
  if(ONLY.length)console.log('cl niv biome | ennemis | 1re : victoire% | PV perdus % | 2 de suite : victoire%');
  for(const [L,b] of REF)for(const cls of['g','a']){k++;if(ONLY.length&&!ONLY.includes(b+L))continue;
    const r=cell(cls,L,b,20000+k*131);fs.appendFileSync(ROWS,JSON.stringify({N,...r})+'\n');console.log(line(r))}}
if(REPORT||!ONLY.length){
  const all={};for(const l of fs.readFileSync(ROWS,'utf8').trim().split('\n'))if(l){const r=JSON.parse(l);all[r.cls+r.L+r.b]=r}   /* la dernière mesure de chaque case */
  const rows=Object.values(all).sort((a,b)=>a.b<b.b?-1:a.b>b.b?1:a.L-b.L||(a.cls<b.cls?-1:1));
  console.log(`Racine : ${root} — essais par case : ${[...new Set(rows.map(r=>r.N))].join(',')} ; PV pleins, 2 rencontres de suite sans soin ; ${rows.length}/${REF.length*2} cases\ncl niv biome | ennemis | 1re : victoire% | PV perdus % | 2 de suite : victoire%`);
  for(const r of rows)console.log(line(r));
  /* P(défaite) d'une expédition de n cases inconnues : 0 rencontre → 0 ; 1 → 1 − win1 ; 2 ou plus (plafond 2) → 1 − win12 */
  const probs=(n,p)=>{const p0=Math.pow(1-p,n),p1=n*p*Math.pow(1-p,n-1);return{p1,p2:Math.max(0,1-p0-p1)}};
  const dead=(r,n,p)=>{const q=probs(n,p);return q.p1*(1-r.win1/100)+q.p2*(1-r.win12/100)};
  const P=[.06,.08,.10,.12,.15,.20],pmin=1-Math.pow(.6,1/5);
  console.log(`\nCritère (R) : au moins 40 % d'une rencontre sur 5 cases inconnues → p ≥ ${pmin.toFixed(3)}`);
  console.log('Critère (S) : P(défaite) ≤ 2 % pour 5 cases inconnues. P(défaite, 5 cases) % par probabilité p, pire héros de référence de chaque biome :');
  console.log('   p   | P(≥1 rencontre, 5 cases) | champs  forêt  montagne');
  for(const p of P){const w={};for(const b of['c','f','m'])w[b]=Math.max(...rows.filter(r=>r.b===b).map(r=>dead(r,5,p)*100));
    console.log(` ${p.toFixed(2)} |         ${f((1-Math.pow(1-p,5))*100)} %          |  ${w.c.toFixed(1).padStart(5)}  ${w.f.toFixed(1).padStart(5)}  ${w.m.toFixed(1).padStart(7)}`)}
  console.log('\nDétail P(défaite, 5 cases) % pour p = 0,10 : '+rows.map(r=>`${r.cls}${r.L}${r.b} ${(dead(r,5,.10)*100).toFixed(1)}`).join(' · '))}
