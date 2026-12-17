/* Zones : fenêtre d'arrivée dans un biome, exploration (événements, points d'intérêt), feu de camp, village. */
const zn=$('zn'),RES=Object.values(LOOT).map(l=>l[0]),pick=a=>a[Math.floor(Math.random()*a.length)],wpick=l=>{let r=Math.random()*l.reduce((a,e)=>a+e.w,0);return l.find(e=>(r-=e.w)<0)};
const zopen=()=>zn.style.display=='flex';
let pend=null;function flushPend(){if(!pend||C||zopen())return;const b=pend;pend=null;zone(b)}
function zshow(t,h,o,variant){$('znt').textContent=t;$('znc').classList.toggle('intro-dialog',variant=='intro');$('znd').innerHTML=h;$('znd').onclick=null;$('znv').textContent='';$('zno').innerHTML='';o.forEach(([l,f,c])=>{const b=document.createElement('button');if(l.includes('<'))b.innerHTML=l;else b.textContent=l;b.onclick=f;if(c){b.className=c;if(/\blk\b/.test(c))b.disabled=true}$('zno').appendChild(b)});zn.style.display='flex';saveGame()}
function zgo(){const r=rtRes;rtRes=null;zclose();if(r&&!trav&&!C&&px==r.at[0]&&py==r.at[1]){const p=pathTo(r.d[0],r.d[1]);if(p&&p.length)go(p);else log('Aucun chemin ne mène à ta destination.')}}
function zclose(){zn.style.display='none';const f=after;after=null;hud();if(f)f();else flushPend()}
function innRest(b,end){t+=28800;P.hp=P.hpm;P.mp=P.mpm;(end||back)(b,'<p>Tu dors dans un vrai lit. Le monde peut attendre.</p><p class="hl">PV restaurés.</p>')}   /* repos complet à l'auberge : menu d'origine du village ET plan de Cendrebourg (ui/village.js, qui fournit sa propre fin de fenêtre) */
const back=(b,h)=>(quests(),zshow(regionName(px,py),h,after?[['⚔️ Combattre !',zclose]]:trav?[['🔍 Explorer encore',()=>explore(map[py][px])],['⚔️ Combat',()=>hunt(map[py][px])],['Continuer ta route',zclose]]:[['Retour',()=>zone(b)],['Poursuivre ta route',zgo]]));
const qRsv=n=>QU.reduce((s,q)=>{const l=qSt(q)==1&&qNeeds(q);return s+(l?l.reduce((a,[m,,c])=>a+(m==n?c:0),0):0)},0),resTot=()=>RES.reduce((a,n)=>a+invQty(n),0),noRes=n=>resTot()>=n?'Tes ressources sont réservées à tes quêtes en cours : il t\'en faut '+n+' libres.':'Il te faut '+n+' ressources.';
function spendCap(){const cap={};RES.forEach(n=>{const c=invQty(n);if(c>0)cap[n]=Math.max(0,c-qRsv(n))});return cap}
function spend(n){const cap=spendCap();if(Object.values(cap).reduce((a,c)=>a+c,0)<n)return 0;for(const m in cap){const u=Math.min(n,cap[m]);resTake(rsId(m),u);n-=u}return 1}
function zoneItems(b,r){const z=ITEMS.filter(i=>i.src&&(MON[b]||[]).some(m=>m[0]==i.src)),p=z.filter(i=>i.r>=r);return p.length?p:z.length?z:ITEMS.filter(i=>i.src&&i.r>=r)}
function run(a,b){let h='';for(const s of a||[]){const[c,x,y]=s.split(':'),no=m=>h+`<p class="bad">${m}</p>`;
if(c=='heal'){P.hp=Math.min(P.hpm,P.hp+(+x||P.hpm));h+='<p class="hl">PV restaurés.</p>'}
else if(c=='xp'){gain(+x);h+=`<p class="hl">+${x} XP</p>`}
else if(c=='dmg'){P.hp=Math.max(1,P.hp-x);h+=`<p class="bad">−${x} PV</p>`}
else if(c=='res'){const l=LOOT[b]||LOOT.c,g=add(l[0],l[1],+x);gath+=+x;h+=g==1?`<p class="hl">+${x} ${l[1]} ${l[0]}</p>`:`<p class="hl">📦 Sac plein : +${x} ${l[1]} ${l[0]} mis en attente. (🎒 Sac)</p>`}
else if(c=='item'||c=='drop'){const it=c=='drop'?IT(x):pick(zoneItems(b,+x)),g=give(it);h+=g==1?`<p class="hl" style="color:${RAR[it.r][1]}">${it.e} ${it.n}</p>`+tipP('eq',EQT):`<p class="hl">📦 Sac plein : ${it.e} ${it.n} mis en attente. (🎒 Sac)</p>`}
else if(c=='reveal'){revealAt(px,py,+x);h+='<p class="hl">La carte s\'éclaircit autour de toi.</p>'}
else if(c=='rumor')h+=rumorTxt()
else if(c=='bread'){const o=inv.find(i=>i[0]=='Pain rassis');if(!o)return no('Tu n\'as pas de pain.');if(--o[2]<=0)inv.splice(inv.indexOf(o),1)}
else if(c=='trade'){if(!spend(3))return no(resTot()>=3?noRes(3):'Il te faut 3 ressources à troquer.')}
else if(c=='fight')after=()=>startCombat(b,{n:+x||0,drop:y?[y]:[]})}return h}
function rumorTxt(){const ks=[...poi.keys()].filter(k=>!seen.has(k)&&!sitePos[poi.get(k)]);if(!ks.length)return'';const k=pick(ks),[x,y]=k.split(',').map(Number),dx=x-px,dy=y-py,dir=(dy<-2?'nord':dy>2?'sud':'')+(dx<-2?(dy<-2||dy>2?'-ouest':'ouest'):dx>2?(dy<-2||dy>2?'-est':'est'):'');revealAt(x,y,1);pknow.add(k);
return`<p>« On dit qu'il y a ${POI[poi.get(k)].n.toLowerCase()}, à ${Math.abs(dx)+Math.abs(dy)} cases (${dir||'tout près'}). »</p><p class="hl">Un lieu est marqué sur ta carte (❓).</p>`}
function poiRun(b,ev,k){if(ev.rq&&!(QS[ev.rq]&&QS[ev.rq].s==2))return zshow(ev.n,`<p>${ev.nt}</p>`,[['Passer ton chemin',zclose]]);zshow(ev.n||B[b].n,`<p>${ev.t}</p>`,ev.o.map(([l,a,r])=>[l,()=>{if(k)pdone.add(k);dirty=1;back(b,`<p>${r}</p>`+run(a,b))}]).concat([['Passer ton chemin',zclose]]))}
function explore(b){const k=px+','+py,p=poi.get(k);t+=300;expl[k]=(expl[k]||0)+1;if(expl[k]>3)return back(b,'<p>Tu as fouillé chaque recoin de cette zone.</p>');
const pool=EVT[b].slice(),L=[];if(p&&!pdone.has(k))L.push({poi:1,n:POI[p].n,e:POI[p].e,h:'Lieu remarquable'});qEvent('scout',b).forEach(m=>log(m));qLeads(b,L);while(L.length<3&&pool.length){const ev=wpick(pool);pool.splice(pool.indexOf(ev),1);L.push(ev)}
zshow('🔍 Alentours','<p>Tu observes les environs. Qu\'est-ce qui attire ton regard ?</p>',L.map(ev=>[`<b>${ev.e} ${ev.n}</b><small>${ev.h}</small>`,()=>ev.poi?poiRun(b,POI[p],k):ev.npc?(QM.add(ev.npc),qTalk(ev.npc)):ev.hint?qHint(ev.hint,b):ev.o?poiRun(b,ev):back(b,`<p>${ev.t}</p>`+run(ev.a,b))]).concat([['Ne rien faire',zclose]]))}
function zone(b){const k=px+','+py,p=poi.get(k),zl=ZL[b];let h=`<p>${D[b]}</p><p class="${P.lv<zl[0]?'bad':'hl'}">⚔️ Créatures de niveau ${zl[0]} à ${zl[1]}${P.lv<zl[0]-4?' : bien trop dangereux pour toi.':P.lv<zl[0]?' : zone dangereuse pour toi.':'.'}</p>`;if(p&&!pdone.has(k))h+=`<p class="hl">${POI[p].e} Tu repères quelque chose : ${POI[p].n}.</p>`;const nid=npcAt.get(k);if(nid){QV.add(k);QM.add(nid);h+=`<p class="hl">${QN[nid].e} ${QN[nid].n}, ${QN[nid].r}, se tient ici.</p>`}const did=dgAt.get(k);if(did){QV.add(k);h+=`<p class="hl">${DJ[did].e} ${DJ[did].nm} : ${DJ[did].n}. Niveau conseillé : ${DJ[did].l}.</p>`}
const o=b=='v'?[['🍺 Auberge (repos complet)',()=>innRest(b)],['🗣️ Parler aux villageois'+qMarkAll(),qTown]]:[];ateliersIci().forEach(({a,mt,n})=>o.push([a.e+' '+a.n+(n>1?' : '+MET[mt].n:''),()=>{zclose();crOpen(mt)}]));
const rm=recMenu();[...new Set(rm.map(x=>x.rc.mt))].forEach(mt=>{if(MET[mt].tp)h+=tipP(MET[mt].ti||'metier_'+mt,MET[mt].tp)});hvEntries(rm).forEach(x=>o.push(x));   /* étape I3.2 : les récoltes de la case, directement dans le menu du lieu */
if(did)o.push([`🕳️ ${DS[did]&&DS[did].r&&DS[did].r<=DJ[did].rooms.length?'Reprendre':'Entrer'} : ${DJ[did].n}`,()=>djShow(did)]);if(nid)o.push([`🗣️ Parler à ${QN[nid].n}${qMark(nid)}`,()=>qTalk(nid)]);o.push(['🔎 Explorer les alentours',()=>explore(b)],['⚔️ Combat',()=>hunt(b)]);if(b!='v')o.push(['🔥 Feu de camp',camp]);o.push(['Poursuivre ta route',zgo]);zshow(regionName(px,py),h,o)}
function camp(){const b=map[py][px],k=px+','+py;if(b=='v')return zone(b);if(camped.has(k))return back(b,'<p>Les braises de ton feu sont froides. Il faut changer d\'endroit.</p>');
zshow('🔥 Feu de camp',`<p>Tu allumes un feu à l'abri du vent. Les flammes chassent un peu l'ombre.</p><p class="hl">PV ${Math.round(P.hp)}/${P.hpm}</p>`,[
['😴 Dormir jusqu\'à l\'aube (PV complets)',()=>{camped.add(k);t+=14400;P.hp=P.hpm;P.mp=P.mpm;const r=Math.random();
if(r<.25){after=()=>startCombat(b);back(b,'<p>Un bruit te réveille : des yeux brillent dans la nuit !</p>')}else if(r<.5)back(b,'<p>Un rêve étrange te montre un lieu lointain.</p>'+run(['rumor','xp:10'],b)+'<p class="hl">PV restaurés.</p>');else back(b,'<p>Nuit paisible.</p><p class="hl">PV restaurés.</p>')}],
['🍲 Cuisiner (2 ressources → ragoût +40 PV)',()=>{if(!canAdd('Ragoût du voyageur'))return back(b,'<p class="bad">Ton sac est plein : fais de la place avant de cuisiner.</p>');if(!spend(2))return back(b,'<p class="bad">'+noRes(2)+'</p>');add('Ragoût du voyageur','🍲',1);t+=900;back(b,'<p>Un ragoût mijote doucement. <b>🍲 Ragoût du voyageur</b> ajouté à ton inventaire.</p>')}],
['🌌 Veillée : un voyageur s\'approche (+15 PV, rumeur)',()=>{camped.add(k);t+=3600;back(b,'<p>Un voyageur partage ton feu et ce qu\'il sait.</p>'+run(['heal:15','xp:8','rumor'],b))}],
['Poursuivre ta route',zgo]])}
const EK=.9;
function estF(en){let hp=0,dg=0,ar=0;en.forEach(e=>{hp+=e.hp;dg+=Math.floor(6/e.c)*dmgInAvg((e.d[0]+e.d[1])/2)*hitPct(e.prec,P.esq)/100;ar+=e.ar});
const sp=SP[P.cls].filter(s=>(s.lv||1)<=P.lv&&(s.k||'dmg')=='dmg'&&!s.use),dpp=Math.max(...sp.map(s=>{const r=dmgR(s);return((r[0]+r[1])/2-ar/en.length)/s.pa})),dh=Math.max(3,dpp*6*.9*hitPct(P.prec,0)/100);return dg*(hp/dh+1.6)/P.hpm}
function huntEst(b,n){const zl=ZL[b],hi=Math.max(zl[0],Math.min(zl[1],P.lv+2)),mid=Math.round((zl[0]+hi)/2),K=MON[b].length;let F=0,xp=0,c=0;
const seq=(k,a)=>{if(!k){const en=a.map(i=>mstat(MON[b][i],mid));F+=1-Math.exp(-EK*estF(en)*(P.cls=='a'?.5:1));xp+=en.reduce((s,e)=>s+mxp(e),0);c++;return}for(let i=0;i<K;i++)seq(k-1,[...a,i])};seq(n,[]);F/=c;xp/=c;
return{xp:Math.round(xp*(1+.1*Math.min(stk,5))*(1+.1*Math.max(0,n-2))),F,lab:F<.2?['Facile','dg0']:F<.45?['Équilibré','dg1']:F<.8?['Risqué','dg2']:['Mortel','dg3']}}
function hunt(b){const zl=ZL[b],hi=Math.max(zl[0],Math.min(zl[1],P.lv+2));
zshow('⚔️ Combat',`<p class="hl">${B[b].e} ${B[b].n} : créatures de niveau ${zl[0]} à ${hi}, de type aléatoire.</p><p>Plus tu affrontes d'ennemis, plus c'est risqué et plus ça rapporte.</p>`,[1,2,3].map(n=>{const e=huntEst(b,n);return[`<b>⚔️ ${n} ennemi${n>1?'s':''}</b><small class="${e.lab[1]}">${e.lab[0]}, environ ${e.xp} XP</small>`,()=>{zn.style.display='none';startCombat(b,{n})}]}).concat([['Annuler',zclose]]))}
