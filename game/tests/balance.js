'use strict';
/* Matrice d'équilibrage : classe × niveau × nombre d'ennemis (zone village, + champs au niveau 5), avec ou sans équipement.
   Usage : node tests/balance.js [racine du projet] [combats par case] [--gear]   (NODE_PATH vers jsdom si besoin) */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..')),N=+process.argv[3]||200,GEAR=process.argv.includes('--gear'),SEEDOFF=+process.env.SEED||0;
const bot=fs.readFileSync(path.join(__dirname,'bot.js'),'utf8');
/* équipement « attendu » du chapitre 1 selon le niveau du héros (objets de quête réellement obtenus à ce stade, un par emplacement, le meilleur) */
const GEARBY={1:[],2:['tablier_auberge'],3:['tablier_auberge','gilet_maire','ceinture_plumes'],4:['battant_cloche','gilet_maire','bottes_rongees'],5:['battant_cloche','gilet_maire','bottes_rongees','gants_fer','capuchon_hesper']};
function hero(g,cls,L,gear){g.ev(`csStart('${cls}')`);g.ev(`(function(){while(P.lv<${L}){gain((typeof xpNeed=='function'?xpNeed(P.lv):P.lv*50)-P.xp)}P.xp=0;})()`);
  for(const id of gear)g.ev(`(function(){const it=IT('${id}');if(!P.eq[it.slot]){inv.push(row(it));equip(inv.length-1)}})()`);g.ev('P.hp=P.hpm;inv.length=Math.min(inv.length,20)')}
function cell(cls,L,b,n,seed){const g=loadGame(root,{seed});g.w.__adv=g.advance;g.ev(bot,'bot.js');
  g.ev("(function(){const _g=gain;gain=function(x){globalThis.__pre=P.hp;return _g(x)}})()");
  let w=0,lost=0,turns=0,dead=0,xp=0,minPct=0,cnt=0,over30=0;const lvs={};
  for(let i=0;i<N;i++){hero(g,cls,L,GEAR?GEARBY[L]||[]:[]);g.ev(`startCombat('${b}',{n:${n}})`);g.advance(3000);
    const lvl=g.ev("C.en.map(e=>e.lv).join(',')");const r=g.ev("botFight(ms=>__adv(ms))");
    const pre=r.w?g.ev('globalThis.__pre'):0,hpEnd=r.w?pre:0,hl=(r.hp0-hpEnd)/r.hpm0*100;
    if(r.w){w++;lost+=hl;xp+=r.xpGain;if(hl>30)over30++}else dead++;turns+=r.turns;cnt++;
    g.ev("if(C){C=null;$('cb').style.display='none'}");}
  return{win:w/cnt*100,lossPct:w?lost/w:0,turns:turns/cnt,xp:w?xp/w:0,over30:over30/cnt*100}}
const rows=[];let k=0;
for(const cls of['g','a'])for(let L=1;L<=5;L++)for(const n of[1,2,3]){const c=cell(cls,L,'v',n,SEEDOFF+1000+(k++)*17);rows.push({cls,L,b:'v',n,...c})}
for(const cls of['g','a'])for(const n of[1,2,3]){const c=cell(cls,5,'c',n,SEEDOFF+5000+(k++)*17);rows.push({cls,L:5,b:'c',n,...c})}
const f=(x,d=1)=>x.toFixed(d).padStart(5);
console.log(`Racine : ${root}${GEAR?'  (avec équipement attendu)':'  (sans équipement)'}  — ${N} combats par case, héros à PV pleins\ncl niv zone n | victoire% | PV perdus % (victoires) | >30% PV | tours | XP/combat`);
for(const r of rows)console.log(`${r.cls}  ${r.L}   ${r.b}    ${r.n} |  ${f(r.win)}    |   ${f(r.lossPct)}                |  ${f(r.over30)} | ${f(r.turns)} | ${f(r.xp,0)}`);
fs.writeFileSync(process.env.OUT||'/tmp/balance-out.json',JSON.stringify(rows));

/* Critères de viabilité, fixés avant la mesure. Rencontres habituelles : 1-2 ennemis aux niveaux 1-2, 2-3 ensuite (le jeu en propose autant). */
const get=(cls,L,b,n)=>rows.find(r=>r.cls==cls&&r.L==L&&r.b==b&&r.n==n),fails=[],chk=(ok,msg)=>{console.log((ok?'  ✔ ':'  ✘ ')+msg);if(!ok)fails.push(msg)};
const DEF=[];for(let L=1;L<=5;L++)for(const n of(L<=2?[1,2]:[2,3]))DEF.push([L,'v',n]);
console.log('\nCritères de viabilité'+(GEAR?' (avec équipement)':' (sans équipement)'));
for(const cls of['g','a']){const bad=DEF.filter(([L,b,n])=>{const r=get(cls,L,b,n);return r.win<(L<=2?90:95)||r.lossPct>45});
  chk(!bad.length,`${cls=='g'?'Guerrier':'Archer'} : victoires ≥ 90 % (niv. 1-2) ou 95 % (niv. 3-5) et PV perdus ≤ 45 % dans chaque rencontre habituelle`+(bad.length?' — hors critère : '+bad.map(x=>x.join('')).join(', '):''));
  const badF=[1,2,3].filter(n=>{const r=get(cls,5,'c',n);return r.win<90||r.lossPct>55});chk(!badF.length,`${cls=='g'?'Guerrier':'Archer'} : champs niv. 5 (1-3 ennemis) : victoires ≥ 90 % et PV perdus ≤ 55 %`+(badF.length?' — hors critère : n='+badF.join(','):''))}
const gaps=DEF.map(([L,b,n])=>Math.abs(get('g',L,b,n).lossPct-get('a',L,b,n).lossPct)),fg=[1,2,3].map(n=>Math.abs(get('g',5,'c',n).lossPct-get('a',5,'c',n).lossPct));
chk(Math.max(...gaps)<=12,`écart de PV perdus entre les deux classes ≤ 12 points dans chaque rencontre habituelle (max ${Math.max(...gaps).toFixed(1)})`);
chk(Math.max(...fg)<=15,`écart de PV perdus entre les deux classes ≤ 15 points dans les champs (max ${Math.max(...fg).toFixed(1)})`);
const all=DEF.concat([1,2,3].map(n=>[5,'c',n])),dl=all.map(([L,b,n])=>get('g',L,b,n).lossPct-get('a',L,b,n).lossPct),dw=all.map(([L,b,n])=>get('g',L,b,n).win-get('a',L,b,n).win),mg=dl.reduce((x,y)=>x+y,0)/dl.length,gBetter=dl.filter(x=>x<0).length;
/* Domination : critère d'AMPLEUR (écart moyen), pas de comptage — un comptage donne autant de poids à un combat trivial (5 % de PV perdus) qu'à un combat dangereux. Les cas détaillés restent affichés. */
chk(Math.abs(mg)<=5,`aucune classe ne domine : écart moyen de PV perdus Guerrier − Archer = ${mg>=0?'+':''}${mg.toFixed(1)} point(s) (≤ 5 en valeur absolue)`);
chk(Math.max(...dw.map(Math.abs))<=10,`écart de victoires entre classes ≤ 10 points dans chaque cas (max ${Math.max(...dw.map(Math.abs)).toFixed(0)})`);
console.log(`  (information : le Guerrier perd moins de PV dans ${gBetter}/${all.length} cas, l'Archer dans ${all.length-gBetter}/${all.length} ; écarts ≥ 5 points : `+(all.map((c,i)=>[c,dl[i]]).filter(([c,x])=>Math.abs(x)>=5).map(([c,x])=>`niv${c[0]}${c[1]}${c[2]} ${x>=0?'+':''}${x.toFixed(1)}`).join(', ')||'aucun')+')');
console.log('\n'+(fails.length?`✘ ${fails.length} critère(s) en échec`:'✔ tous les critères de viabilité sont satisfaits'));process.exit(fails.length?1:0);
