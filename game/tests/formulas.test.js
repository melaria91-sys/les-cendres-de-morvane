'use strict';
/* Tests des formules : courbe d'XP, gains par niveau, armure, bonus de Force / Dextérité, dégâts affichés vs réels, cohérence des données.
   Usage : node tests/formulas.test.js [racine]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame}=require('./harness.js'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const G=(seed=1)=>loadGame(root,{seed});
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;

console.log('Racine testée :',root);
console.log('\n[1] Courbe d\'expérience');
{const g=G();const need=g.ev("Array.from({length:14},(_,i)=>xpNeed(i+1))");
  console.log('    XP pour passer du niveau 1…14 au suivant :',[...need].join(' · '));
  check('XP requise strictement positive et jamais décroissante',[...need].every((v,i)=>v>0&&(i==0||v>=need[i-1])));
  check('le niveau 1 se franchit en peu de combats (≤ 100 XP)',need[0]<=100,String(need[0]));
  check('au-delà de la table, la courbe d\'origine 50 × niveau est conservée',need[13]==700&&need[11]==600,need.slice(10).join(','));
  for(const cls of['g','a']){g.ev(`csStart('${cls}')`);const tot=g.ev("(function(){let s=0;for(let l=1;l<=4;l++)s+=xpNeed(l);return s})()");
    g.ev(`gain(${tot}+10)`);const r=g.ev("({lv:P.lv,xp:P.xp,hp:P.hp,hpm:P.hpm})");
    check(`${cls} : un gros gain d'XP franchit plusieurs niveaux d'un coup (niveau 5, XP restante 10)`,r.lv==5&&r.xp==10,JSON.stringify(r));
    check(`${cls} : PV pleins après une montée de niveau`,r.hp==r.hpm)}
  const sheet=[];for(const cls of['g','a']){const g2=G();g2.ev(`csStart('${cls}')`);for(let L=1;L<=5;L++){if(L>1)g2.ev("gain(xpNeed(P.lv)-P.xp)");sheet.push(cls+' niv '+L+' : '+g2.ev("JSON.stringify({pv:P.hpm,f:P.f,d:P.d,armure:P.a/2,PM:pmOf()})"))}}
  console.log('    '+sheet.join('\n    '));
  const t=g.ev("[lvGainTxt('g'),lvGainTxt('a')]");console.log('    texte de montée de niveau :',t[0],'|',t[1]);
  check('le texte de niveau ne cite que les caractéristiques qui progressent (Guerrier : Force, pas Dextérité)',/Force/.test(t[0])&&!/Dextérité/.test(t[0])&&/Dextérité/.test(t[1])&&!/Force/.test(t[1]))}

console.log('\n[2] Armure : chaque point retire 0,5 dégât, sans effet de palier, plafonnée');
{const g=G();g.ev("csStart('g')");const cap=g.ev('ARM.cap');
  let mono=true,prev=1e9,worst=0,floorOk=true;const rows=[];
  for(const raw of[4,8,12])for(let a=0;a<=24;a++){g.ev(`P.a=${a}`);const m=mean(Array.from({length:6000},()=>g.ev(`dmgIn(${raw})`)));const f=Math.floor(a/2),pf=a/2-f,E1=k=>Math.max(1,raw*(1-cap),raw-k),exp=(1-pf)*E1(f)+pf*E1(f+1);worst=Math.max(worst,Math.abs(m-exp));if(a==0)prev=1e9;if(m>prev+.12)mono=false;prev=m;if(a%6==0&&raw==8)rows.push(`armure ${a/2} → ${m.toFixed(2)}`)}
  console.log('    coup brut 8 : '+rows.join(' · '));
  check('dégât moyen reçu conforme à la formule : max(1, coup × (1 − plafond), coup − armure/2), demi-point tiré au sort (écart max '+worst.toFixed(2)+')',worst<.12,worst.toFixed(3));
  check('plus d\'armure ne fait jamais subir plus de dégâts',mono);
  check('un point d\'armure de plus retire 0,5 dégât en moyenne, y compris à armure paire (pas de palier)',(()=>{g.ev('P.a=2');const m2=mean(Array.from({length:8000},()=>g.ev('dmgIn(20)'))),m3=(g.ev('P.a=3'),mean(Array.from({length:8000},()=>g.ev('dmgIn(20)')))),m4=(g.ev('P.a=4'),mean(Array.from({length:8000},()=>g.ev('dmgIn(20)'))));return Math.abs((m2-m3)-.5)<.1&&Math.abs((m3-m4)-.5)<.1})());
  check('l\'armure ne bloque jamais plus de '+Math.round(cap*100)+' % d\'un coup',(()=>{g.ev('P.a=200');const m=mean(Array.from({length:6000},()=>g.ev('dmgIn(10)')));return Math.abs(m-10*(1-cap))<.15})());
  check('minimum 1 dégât par coup',(()=>{g.ev('P.a=200');return Array.from({length:500},()=>g.ev('dmgIn(1)')).every(v=>v>=1)})())}

console.log('\n[3] Force / Dextérité : caractéristique de dégâts propre à chaque classe, effet lisse');
/* Étape H : ces mesures portent sur les dégâts bruts, pas sur le jet de toucher (testé dans equip.test.js) : P.prec=100 garantit la touche. */
for(const[cls,main,other]of[['g','f','d'],['a','d','f']]){const g=G();g.ev(`csStart('${cls}')`);g.ev("startCombat('v',{n:1})");g.advance(3000);g.ev("P.prec=100");
  g.ev("C.en[0].ar=0;C.en[0].hp=C.en[0].hpm=1e9;C.en[0].dr=0;");const sp=g.ev("SP[P.cls][0]");
  const avg=()=>mean(Array.from({length:3000},()=>{g.ev("C.en[0].hp=1e9");return g.ev("hitE(SP[P.cls][0],C.en[0],1,0)")}));
  const base=g.ev(`P.${main}`),m0=avg();
  g.ev(`P.${main}+=3`);const m1=avg();g.ev(`P.${main}-=3;P.${other}+=9`);const m2=avg();g.ev(`P.${other}-=9`);
  const d=sp.d;const exp0=(d[0]+d[1])/2+(base-5)/3*(sp.pa/3);
  check(`${cls} : dégâts moyens du 1er sort = base + (${main} − 5)/3 par tranche de 3 PA (obtenu ${m0.toFixed(2)}, attendu ${exp0.toFixed(2)})`,Math.abs(m0-exp0)<.25);
  check(`${cls} : +3 en ${main} ajoute 1 dégât (${(m1-m0).toFixed(2)}) — chaque point compte, sans palier`,Math.abs((m1-m0)-1)<.25);
  check(`${cls} : la caractéristique de l'autre classe (${other}) ne change pas les dégâts`,Math.abs(m2-m0)<.25);
  const r=g.ev("dmgR(SP[P.cls][0])"),seen=Array.from({length:2500},()=>{g.ev("C.en[0].hp=1e9");return g.ev("hitE(SP[P.cls][0],C.en[0],1,0)")});
  check(`${cls} : les dégâts réels restent dans la fourchette affichée sur la carte du sort (${r[0]}–${r[1]}, observé ${Math.min(...seen)}–${Math.max(...seen)})`,Math.min(...seen)>=r[0]&&Math.max(...seen)<=r[1])}

console.log('\n[4] Cohérence des données');
{const g=G();
  check('chaque classe déclare sa caractéristique de dégâts (f ou d) et une croissance par niveau',g.ev("Object.values(CL).every(c=>(c.dm=='f'||c.dm=='d')&&c.g&&c.g.hp>0)"));
  check('à tous les niveaux 1-5, le Guerrier a plus de PV et d\'armure que l\'Archer (identité : résistance)',g.ev("[1,2,3,4,5].every(l=>baseStats('g',l).hpm>baseStats('a',l).hpm&&baseStats('g',l).a>baseStats('a',l).a)"));
  check('chaque objet du chapitre 1 apporte au moins un bonus utile aux deux classes (PV, armure, PM ou caractéristique secondaire)',g.ev("['tablier_auberge','gilet_maire','plastron_cuir','ceinture_plumes','battant_cloche','capuchon_hesper','cape_loup','gants_fer','gants_fermier','bottes_rongees'].every(id=>{const s=IT(id).s;return(s.hp||0)+(s.a||0)+(s.pmb||0)+(s.pp||0)+(s.crit||0)+(s.critd||0)+(s.prec||0)+(s.esq||0)>0})"));
  check('Guerrier : la Charge (rejoindre les ennemis à distance) est disponible dès le niveau 5, entrée des champs',g.ev("SP.g.find(s=>s.n=='Charge').lv==5"));
  check('toutes les récompenses d\'objets de quête existent',g.ev("QU.every(q=>(q.w.i||[]).every(id=>!!IT(id)))"));
  check('chaque sort de niveau ≤ 5 est utilisable (coût ≤ 6 PA)',g.ev("Object.values(SP).every(l=>l.filter(s=>(s.lv||1)<=5).every(s=>s.pa>=1&&s.pa<=6))"))}

console.log('\n[5] Récompenses d\'XP du chapitre 1 (sans combat) face à la courbe');
{const g=G();const r=g.ev(`(function(){const v=QU.filter(q=>QN[q.np].l=='v'&&q.lv<=5),qx=v.reduce((s,q)=>s+(q.w.x||0),0);const sites=['epis_morts','pas_cendre','corbeaux_fixes','sac_voyageur','stele_val','coeur_cercle'];
    const px=sites.reduce((s,t)=>s+POI[t].o[0][1].filter(a=>a.startsWith('xp:')).reduce((u,a)=>u+ +a.split(':')[1],0),0);const cum=l=>{let s=0;for(let i=1;i<l;i++)s+=xpNeed(i);return s};
    return{n:v.length,qx,px,cum:[1,2,3,4,5,6,7].map(cum)}})()`);
  console.log(`    ${r.n} quêtes du village : ${r.qx} XP · 6 lieux fixes : ${r.px} XP · seuils cumulés niveaux 1→7 : ${[...r.cum].join(', ')}`);
  check('quêtes + lieux seuls (sans aucun combat) amènent presque au niveau 5 (≥ 95 % du seuil) : pas de combats répétés à faire pour avancer',r.qx+r.px>=.95*r.cum[4],`${r.qx+r.px} / ${r.cum[4]}`);
  check('mais ils ne suffisent pas à dépasser le niveau 6 (les combats comptent aussi)',r.qx+r.px<r.cum[5]);}


console.log('\n[6] Courbe d\'XP face aux anciennes sauvegardes');
{const g=G();check('xpNeed(niveau) ≥ ancien seuil (50 × niveau) pour les niveaux 1 à 60 : une ancienne sauvegarde n\'a jamais plus d\'XP que le nouveau seuil',g.ev("Array.from({length:60},(_,i)=>i+1).every(l=>xpNeed(l)>=l*50)"));
  check('xpNeed est croissante jusqu\'au niveau 60',g.ev("Array.from({length:59},(_,i)=>i+2).every(l=>xpNeed(l)>=xpNeed(l-1))"))}

console.log('\n[7] Dégâts réels = dégâts annoncés (cartes de sorts) : tous les sorts de dégâts disponibles, niveaux 1 à 5');
for(const cls of['g','a'])for(let L=1;L<=5;L++){const g=G(40+L);g.ev(`csStart('${cls}')`);g.ev(`(function(){while(P.lv<${L})gain(xpNeed(P.lv)-P.xp);P.xp=0})()`);g.ev("startCombat('v',{n:1})");g.advance(3000);g.ev("P.prec=100");
  const sp=g.ev("SP[P.cls].map((s,i)=>({i,n:s.n,lv:s.lv||1,k:s.k||'dmg',pen:!!s.pen,d1:s.d[1]}))"),det=[];let good=true;
  for(const s of sp){if(s.lv>L||s.k!='dmg'||!(s.d1>0))continue;
    const run=(ar,N)=>Array.from(g.ev(`(function(){const u=C.en[0],r=[];u.ar=${ar};for(let i=0;i<${N};i++){u.hp=1e9;u.hpm=1e9;u.st=[];r.push(hitE(SP[P.cls][${s.i}],u,1,0))}return r})()`));
    const ann=g.ev(`dmgR(SP[P.cls][${s.i}])`),b=g.ev(`bonusOf(SP[P.cls][${s.i}])`),d=g.ev(`SP[P.cls][${s.i}].d`);
    const o=run(0,1500),m0=mean(o),exp=(d[0]+d[1])/2+b,ma=mean(run(3,1500));
    const okRange=Math.min(...o)>=ann[0]&&Math.max(...o)<=ann[1]&&Math.abs(m0-exp)<.3,okArm=s.pen?Math.abs(ma-m0)<.3:Math.abs((m0-ma)-3)<.3;
    if(!(okRange&&okArm))good=false;
    det.push(`${s.n} annoncé ${ann[0]}–${ann[1]} · observé ${Math.min(...o)}–${Math.max(...o)} · moy ${m0.toFixed(1)}/${exp.toFixed(1)} · vs armure 3 : ${ma.toFixed(1)}${s.pen?' (ignore)':''}`)}
  check(`${cls} niv ${L} : ${det.join(' | ')}`,good)}
{for(const cls of['g','a']){const g=G(90);g.ev(`csStart('${cls}')`);g.ev("(function(){while(P.lv<3)gain(xpNeed(P.lv)-P.xp);P.xp=0})()");g.ev("startCombat('v',{n:1})");g.advance(3000);g.ev("P.prec=100");
    const run=full=>mean(Array.from(g.ev(`(function(){const u=C.en[0],r=[];u.ar=0;for(let i=0;i<8000;i++){u.hp=1e9;u.hpm=1e9;u.st=[];r.push(hitE(SP[P.cls][0],u,1,${full}))}return r})()`)));
    const ratio=run(1)/run(0);check(`${cls} : coups critiques (12 %, ×1,5) → dégâts moyens ×${ratio.toFixed(3)} (attendu ≈ 1,06)`,ratio>1.03&&ratio<1.09)}}
for(let L=3;L<=5;L++){const g=G(60+L);g.ev("csStart('g')");g.ev(`(function(){while(P.lv<${L})gain(xpNeed(P.lv)-P.xp);P.xp=0})()`);g.ev("startCombat('v',{n:1})");g.advance(3000);g.ev("P.prec=100");g.ev("C.pl.pa=6;C.busy=0;cast(SP.g[2],null)");
  const sh=g.ev("stV(C.pl,'shield')");check(`g niv ${L} · Garde de fer : bouclier réel ${sh} = 8 + 1,2 × niveau annoncé (${Math.round(8+1.2*L)})`,sh==Math.round(8+1.2*L))}
for(let L=3;L<=5;L++){const g=G(70+L);g.ev("csStart('a')");g.ev(`(function(){while(P.lv<${L})gain(xpNeed(P.lv)-P.xp);P.xp=0})()`);g.ev("startCombat('v',{n:1})");g.advance(3000);g.ev("P.prec=100");
  const r=g.ev("(function(){const u=C.en[0];u.st=[];u.hp=u.hpm=1e9;hitE(SP.a[2],u,1,1);const p=u.st.find(s=>s.k=='psn');return{v:p&&p.v,t:p&&p.t}})()"),exp=Math.max(1,Math.round(2+.2*L));
  check(`a niv ${L} · Flèche empoisonnée : poison réel ${r.v}/tour pendant ${r.t} tours = 2 + 0,2 × niveau annoncé (${exp}/tour, 3 tours)`,r.v==exp&&r.t==3)}
{const g=G(80);g.ev("csStart('g')");g.ev("startCombat('v',{n:1})");g.advance(3000);g.ev("P.prec=100");const r=g.ev("(function(){const u=C.en[0];u.st=[];u.hp=u.hpm=1e9;hitE(SP.g[1],u,1,1);return stV(u,'slow')})()");check('g · Fracas : la cible perd bien 1 PM (ralentissement annoncé)',r==1)}

console.log('\n[8] Armure mesurée sur le vrai code d\'attaque ennemie (eAtk, coup brut 8) : chaque point retire 0,5 dégât, sans palier');
/* Étape H : P.esq=-100 dans la sonde garantit que l'ennemi touche : on mesure l'armure, pas l'Esquive. */
{const g=G(77);g.ev("csStart('g')");g.ev("startCombat('v',{n:1})");g.advance(3000);g.ev("P.prec=100");
  const probe=(a,N)=>{let tot=0;for(let i=0;i<N;i++){g.ev(`(function(){const e=C.en[0];e.d=[8,8];e.po=1;e.bh='';e.cg=0;e.fx=[];e.st=[];C.pl.st=[];P.a=${a};P.esq=-100;P.hp=P.hpm;eAtk(e,()=>{})})()`);g.advance(300);tot+=g.ev('P.hpm-P.hp')}return tot/N};
  const rows=[6,7,8,9,10].map(a=>[a,probe(a,300)]);console.log('    armure (demi-points) → dégâts moyens : '+rows.map(([a,m])=>`${a} → ${m.toFixed(2)}`).join(' · '));
  check('un demi-point d\'armure de plus retire ≈ 0,5 dégât à chaque palier (écart 0,5 ± 0,2), y compris de 6 à 7 et de 8 à 9',rows.every(([a,m],i)=>!i||Math.abs((rows[i-1][1]-m)-.5)<.2));
  check('dégâts moyens = coup brut − armure/2 (écart < 0,25)',rows.every(([a,m])=>Math.abs(m-(8-a/2))<.25))}
console.log('\n'+(ko?`✘ ${ko} échec(s) sur ${ok+ko} :\n  - ${fails.join('\n  - ')}`:`✔ ${ok} tests réussis`));
process.exit(ko?1:0);
