
'use strict';
/* Simulation du chapitre 1 « Les Survivants du Val » avec le VRAI code du jeu : quêtes du village, six lieux de découverte, combats joués par le bot,
   puis (ODO=1) la chaîne d'Odo dans les champs et le donjon du Moulin. Le héros équipe les objets reçus (meilleur objet par emplacement).
   Mesure le niveau du héros à chaque étape, les sources d'XP, les combats « de trop » (quête verrouillée par un niveau pas encore atteint) et les défaites.
   Usage : node tests/progression.js [racine] [parties par classe]   — variables : NFIGHT=1|2|3 (ennemis par combat choisi), SEED=décalage, ODO=1
   Critères de réussite fixés avant la mesure (code de sortie 1 si l'un échoue) : voir la fin du fichier. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..')),RUNS=+process.argv[3]||12,NF=+process.env.NFIGHT||2,SEED=+process.env.SEED||0,ODO=!!process.env.ODO;
const bot=fs.readFileSync(path.join(__dirname,'bot.js'),'utf8');
function play(cls,seed){
  const g=loadGame(root,{seed});g.w.__adv=g.advance;g.ev(bot,'bot.js');if(process.env.PATCH)g.ev(process.env.PATCH,'variante');
  g.ev("(function(){const _g=gain;gain=function(x){globalThis.__src[globalThis.__cur]=(globalThis.__src[globalThis.__cur]||0)+x;return _g(x)}})()");
  g.ev("globalThis.__src={};globalThis.__cur='autre'");
  g.ev(`csStart('${cls}')`);g.ev('zclose&&zclose()');
  const st={fights:0,extra:0,deaths:0,rest:0,log:[],gate:[],open:{},dj:null};
  const set=s=>g.ev(`globalThis.__cur='${s}'`),NEED="(typeof xpNeed=='function'?xpNeed(l):l*50)";
  const lvl=()=>g.ev('P.lv'),xpT=()=>g.ev(`(function(){let s=P.xp;for(let l=1;l<P.lv;l++)s+=${NEED};return s})()`);
  const snap=w=>st.log.push({w,lv:lvl(),xp:xpT(),fights:st.fights,extra:st.extra});
  const equipBest=()=>g.ev(`(function(){const sc=it=>{const s=it.s||{};return(s.hp||0)/6+(s.a||0)+((s[CL?CL[P.cls].dm:(P.cls=='g'?'f':'d')])||0)*2+(s.pmb||0)*3};
    for(let i=inv.length-1;i>=0;i--){const o=inv[i],it=o&&o[4]&&IT(o[4]);if(!it)continue;const cur=P.eq[it.slot];if(!cur||sc(it)>sc(cur)+.01){equip(i);i=inv.length}}})()`);
  const heal=()=>{if(g.ev('P.hp')<g.ev('P.hpm')*.5){g.ev('P.hp=P.hpm');st.rest++}};
  function fight(why,b='v'){set('combat');heal();g.ev(`startCombat('${b}',{n:${NF}})`);g.advance(3000);const r=g.ev("botFight(ms=>__adv(ms))");
    if(!r.w){st.deaths++;g.ev("if(C){C=null;$('cb').style.display='none'}");g.ev('P.hp=P.hpm')}else g.ev("if(C&&C.over){const b=$('cont');b&&b.onclick&&b.onclick()}");
    g.ev("if(C){C=null;$('cb').style.display='none'}");st.fights++;if(why=='extra')st.extra++;equipBest()}
  const QUs=g.ev("QU.map(q=>q.id)");
  const info=id=>g.ev(`(function(){const q=QU.find(q=>q.id=='${id}');return{id:q.id,lv:q.lv,rq:q.rq||'',np:q.np,k:q.o.k,q:q.o.q||0,ok:qOk(q),st:qSt(q)||0,ready:qReady(q)}})()`);
  const village=QUs.filter(id=>g.ev(`QN[QU.find(q=>q.id=='${id}').np].l=='v'`)&&g.ev(`QU.find(q=>q.id=='${id}').lv<=5`));
  const visited=new Set();
  function poi(t){if(visited.has(t))return;visited.add(t);set('lieux');g.ev(`(function(){const k=sitePos['${t}'].join(',');pdone.add(k);seen.add(k);const o=POI['${t}'].o[0];run(o[1],'v')})()`)}
  let guard=0;
  while(guard++<400){
    village.map(info).filter(q=>q.st==0&&q.ok).forEach(q=>g.ev(`QS['${q.id}']={s:1,p:0};QM.add(QU.find(q=>q.id=='${q.id}').np)`));
    const act=village.map(info).filter(q=>q.st==1),left=village.map(info).filter(q=>q.st==0);
    if(!act.length&&!left.length)break;
    if(!act.length){st.gate.push({lv:lvl(),need:Math.min(...left.map(q=>q.lv)),quests:left.filter(q=>!q.ok).map(q=>q.id)});fight('extra');continue}
    for(const q of act){if(q.ready||q.k=='kill'||q.k=='fetch')continue;
      if(q.k=='clue'){const types=g.ev(`QU.find(q=>q.id=='${q.id}').o.l`);let have=g.ev(`qClue(QU.find(q=>q.id=='${q.id}').o)`);for(const t of types){if(have>=q.q)break;if(!visited.has(t)){poi(t);have++}}}
      else if(q.k=='scout'){set('exploration');for(let i=0;i<q.q;i++)g.ev("qEvent('scout','v')")}
      else if(q.k=='bring'){set('exploration');g.ev(`(function(){const q=QU.find(q=>q.id=='${q.id}');qNeeds(q).forEach(([n,e,c])=>{if(invQty(n)<c)add(n,e,c-invQty(n))})})()`)}}
    const hunting=()=>village.map(info).filter(q=>q.st==1&&!q.ready&&(q.k=='kill'||q.k=='fetch')).length;
    for(let n=0;hunting()&&n<80;n++)fight('quête');
    for(const q of village.map(info).filter(q=>q.st==1)){if(g.ev(`(function(){const q=QU.find(q=>q.id=='${q.id}');return q.o.k=='visit'||qReady(q)})()`)){set('quêtes');g.ev(`qDone(QU.find(q=>q.id=='${q.id}'))`);equipBest();snap(q.id)}}
  }
  st.endVillage={lv:lvl(),xp:xpT(),fights:st.fights};
  if(ODO){ /* chaîne d'Odo (champs) puis donjon du Moulin */
    for(const id of['o1','o2','o3','o4']){
      let n=0;while(!g.ev(`qOk(QU.find(q=>q.id=='${id}'))`)&&n++<60){st.gate.push({lv:lvl(),need:g.ev(`QU.find(q=>q.id=='${id}').lv`),quests:[id]});fight('extra','c')}
      st.open[id]={lv:lvl(),xp:xpT(),fights:st.fights,extra:st.extra};g.ev(`QS['${id}']={s:1,p:0};QM.add(QU.find(q=>q.id=='${id}').np)`);
      if(id!='o4'){for(n=0;!g.ev(`qReady(QU.find(q=>q.id=='${id}'))`)&&n<80;n++)fight('quête','c');set('quêtes');g.ev(`qDone(QU.find(q=>q.id=='${id}'))`);equipBest();snap(id)}
      else{ /* boss : donjon, jusqu'à 3 tentatives (repos complet entre deux) */
        const nr=g.ev("DJ.moulin.rooms.length");let tries=0,ok=0,died=[];
        while(tries<3&&!ok){tries++;g.ev('P.hp=P.hpm');let good=1;
          for(let i=0;i<=nr&&good;i++){const boss=i==nr;g.ev(`(function(){const d=DJ.moulin,r=${boss?'d.boss':'d.rooms['+i+']'};startCombat('d',{en:r.en.map(([nm,lv])=>[dgMon(nm),lv]),dj:{id:'moulin',room:${i}},nm:r.n,lb:'c',obn:${boss?3:7},boss:${boss}})})()`);g.advance(3000);
            set('combat');const r=g.ev("botFight(ms=>__adv(ms))");g.ev("if(C){C=null;$('cb').style.display='none'}");st.fights++;
            if(!r.w){good=0;died.push(i);g.ev('P.hp=P.hpm')}else if(!boss&&g.ev(`!!DJ.moulin.rooms[${i}].rest`))g.ev('P.hp+=Math.min(Math.round(P.hpm*.3),P.hpm-P.hp)')}
          ok=good}
        st.dj={lv:st.open.o4.lv,tries,ok,died,questReady:g.ev("qReady(QU.find(q=>q.id=='o4'))")};
        if(ok){set('quêtes');g.ev("qDone(QU.find(q=>q.id=='o4'))");snap('o4')}}
    }
  }
  return{cls,seed,lv:lvl(),xp:xpT(),src:JSON.parse(g.ev('JSON.stringify(globalThis.__src)')),st,left:village.map(info).filter(q=>q.st!=2).map(q=>q.id)}}
const CLS=(process.env.CLS||'ga').split(''),res=[];for(const cls of CLS)for(let i=0;i<RUNS;i++)res.push(play(cls,900+SEED+i*13));
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0,f1=x=>x.toFixed(1).replace('.',',');
console.log(`Racine : ${root} — chaîne du village (quêtes de niveau ≤ 5) + 6 lieux fixes${ODO?' + chaîne d\'Odo + donjon du Moulin':''}, bot, ${NF} ennemi(s) par combat choisi`);
const fails=[],chk=(ok,msg)=>{console.log((ok?'  ✔ ':'  ✘ ')+msg);if(!ok)fails.push(msg)};
for(const cls of CLS){const R=res.filter(r=>r.cls==cls),nm=cls=='g'?'Guerrier':'Archer';
  console.log(`\n== ${nm} (${R.length} parties) ==`);
  console.log('fin de la chaîne du village : niveau',f1(mean(R.map(r=>r.st.endVillage.lv))),`(min ${Math.min(...R.map(r=>r.st.endVillage.lv))}, max ${Math.max(...R.map(r=>r.st.endVillage.lv))}) · XP cumulée moy`,mean(R.map(r=>r.st.endVillage.xp)).toFixed(0),'· combats moy',f1(mean(R.map(r=>r.st.endVillage.fights))));
  const ev={};R.forEach(r=>r.st.log.forEach(l=>{(ev[l.w]=ev[l.w]||[]).push(l)}));
  console.log('après chaque quête rendue (niveau moyen · XP · combats) :\n'+Object.keys(ev).map(w=>`  ${w}: niv ${f1(mean(ev[w].map(x=>x.lv)))} · ${mean(ev[w].map(x=>x.xp)).toFixed(0)} XP · ${mean(ev[w].map(x=>x.fights)).toFixed(0)} cb`).join('\n'));
  console.log('XP par source (moy) :',['combat','quêtes','lieux','exploration','autre'].map(k=>k+' '+mean(R.map(r=>r.src[k]||0)).toFixed(0)).join(' · '));
  const vExtra=R.map(r=>r.st.gate.filter(x=>!/^o/.test(x.quests[0]||'')).length).reduce((a,b)=>a+b,0);
  chk(vExtra==0,`${nm} : aucun combat « de trop » dans le village (quête verrouillée par un niveau pas atteint) — total sur ${R.length} parties : ${vExtra}`);
  chk(R.every(r=>!r.left.length),`${nm} : toutes les quêtes du village terminées dans chaque partie`);
  chk(mean(R.map(r=>r.st.deaths))<=.5,`${nm} : défaites par partie ≤ 0,5 (obtenu ${f1(mean(R.map(r=>r.st.deaths)))})`);
  if(NF==2)chk(mean(R.map(r=>r.st.endVillage.lv))>=5.5&&mean(R.map(r=>r.st.endVillage.lv))<=7,`${nm} : niveau de fin de chaîne entre 5,5 et 7 (cible 6) : ${f1(mean(R.map(r=>r.st.endVillage.lv)))}`);
  if(ODO){const O=['o1','o2','o3','o4'];console.log('ouverture des quêtes d\'Odo (niveau moyen · combats de trop avant) : '+O.map(id=>`${id} niv ${f1(mean(R.map(r=>r.st.open[id].lv)))} · ${f1(mean(R.map(r=>r.st.open[id].extra-(id=='o1'?r.st.extra-r.st.gate.filter(x=>/^o/.test(x.quests[0]||'')).length:0))))}`).join(' | '));
    const ex=O.map(id=>mean(R.map(r=>r.st.gate.filter(x=>x.quests[0]==id).length)));console.log('combats « de trop » par partie avant o1/o2/o3/o4 :',ex.map(f1).join(' / '));
    const D=R.map(r=>r.st.dj);console.log(`donjon : niveau d'entrée moy ${f1(mean(D.map(d=>d.lv)))} · tentatives moy ${f1(mean(D.map(d=>d.tries)))} · réussi ${D.filter(d=>d.ok).length}/${D.length} · quête validée par le boss ${D.filter(d=>d.questReady).length}/${D.length}`);
    chk(ex[0]+ex[1]<=.5,`${nm} : o1 et o2 sans combat de trop (≤ 0,5 par partie) : ${f1(ex[0]+ex[1])}`);
    chk(ex[2]+ex[3]<=1.5,`${nm} : combats de trop avant o3 + o4 ≤ 1,5 par partie : ${f1(ex[2]+ex[3])}`);
    chk(D.filter(d=>d.ok).length>=Math.ceil(.9*D.length),`${nm} : donjon réussi en 3 tentatives max dans ≥ 90 % des parties (${D.filter(d=>d.ok).length}/${D.length})`);
    chk(D.filter(d=>d.ok).every(d=>d.questReady),`${nm} : la victoire contre le boss valide la quête o4`)}}
fs.writeFileSync(process.env.OUT||'/tmp/progression-out.json',JSON.stringify(res));
console.log('\n'+(fails.length?`✘ ${fails.length} critère(s) en échec :\n  - ${fails.join('\n  - ')}`:'✔ tous les critères de progression sont satisfaits'));process.exit(fails.length?1:0);
