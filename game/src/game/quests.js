/* Quêtes : état (QS), PNJ rencontrés (QM), lieux visités (QV), suivi des objectifs, dialogues, journal, placement des PNJ des zones sauvages (npcAt, npcPos). */
let QS={},QM=new Set(['aldric']),QV=new Set();
const npcAt=new Map(),npcPos={},sitePos={};PSET.forEach(([x,y,t])=>{sitePos[t]=[x,y]});
const REACH=new Set([START.join(',')]);
(function(){const R=REACH,q=[START.slice()];while(q.length){const[x,y]=q.shift();for(const[a,b]of A4){const nx=x+a,ny=y+b,k=nx+','+ny;if(nx>=0&&ny>=0&&nx<N&&ny<N&&!R.has(k)&&pass(nx,ny)){R.add(k);q.push([nx,ny])}}}
const used=[];for(const id in QN){const n=QN[id];if(n.l=='v')continue;let best=null,bv=-1;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=x+','+y;if(map[y][x]!=n.l||!R.has(k)||poi.has(k)||BR.has(k)||Math.hypot(x-START[0],y-START[1])<8)continue;const sc=rnd(x*3.7+id.length,y*1.9+7)+Math.min(9,...used.map(u=>Math.hypot(u[0]-x,u[1]-y)))/9;if(sc>bv){bv=sc;best=[x,y]}}if(best){npcAt.set(best.join(','),id);npcPos[id]=best;used.push(best)}}})();
const qSt=q=>QS[q.id]&&QS[q.id].s,qOk=q=>P.lv>=q.lv&&(!q.rq||(QS[q.rq]&&QS[q.rq].s==2)),invQty=n=>{const id=rsId(n);return id?resQty(id):inv.reduce((s,r)=>s+(r[0]==n?r[2]:0),0)+(P.stash||[]).reduce((s,r)=>s+(r[0]==n?r[2]:0),0)},
qNeeds=q=>q.o.k=='bring'?q.o.l:q.o.k=='fetch'?[[q.o.n,q.o.e,q.o.q]]:null,
qClue=o=>new Set([...pdone].map(k=>poi.get(k)).filter(t=>o.l.includes(t))).size,
qReady=q=>{const o=q.o,s=QS[q.id];if(!s||s.s!=1)return false;if(o.k=='kill'||o.k=='scout')return s.p>=o.q;if(o.k=='clue')return qClue(o)>=o.q;const l=qNeeds(q);return!!l&&l.every(([n,,c])=>invQty(n)>=c)},
rwTxt=w=>[...(w.x?[w.x+' XP']:[]),...(w.ecu?[w.ecu+' écus']:[]),...(w.r||[]).map(([n,e,c])=>e+' '+n+' ×'+c),...(w.i||[]).map(i=>{const it=IT(i);return it?it.e+' '+it.n:''})].join(', '),
qMc=id=>{const qs=QU.filter(q=>q.np==id);if(qs.some(q=>qSt(q)==1&&qReady(q))||QU.some(q=>qSt(q)==1&&q.o.k=='visit'&&q.o.t==id))return'✔';return qs.some(q=>!QS[q.id]&&qOk(q))?'!':''},
qMark=id=>({'!':' ❗','✔':' ✅'}[qMc(id)]||''),
qMarkAll=()=>{const l=Object.keys(QN).filter(i=>QN[i].l=='v'&&QM.has(i)).map(qMc);return l.includes('✔')?' ✅':l.includes('!')?' ❗':''};
function invTake(n,c){const id=rsId(n);if(id){resTake(id,c);return}for(let i=0;i<inv.length&&c>0;i++){const r=inv[i];if(r[0]==n){const d=Math.min(r[2],c);r[2]-=d;c-=d}}inv=inv.filter(r=>r[2]>0);const s=P.stash||[];for(let i=0;i<s.length&&c>0;i++){const r=s[i];if(r[0]==n){const d=Math.min(r[2],c);r[2]-=d;c-=d}}if(P.stash)P.stash=s.filter(r=>r[2]>0)}
function objTxt(q,pre){const o=q.o,s=QS[q.id],p=s?s.p:0,pr=(a,b)=>pre?'':' ('+Math.min(a,b)+'/'+b+')';
if(o.k=='kill')return`Tuer : ${o.m=='*'?'créatures':o.m} ×${o.q}`+pr(p,o.q);if(o.k=='scout')return`Explorer les alentours ×${o.q}`+pr(p,o.q);if(o.k=='visit')return'Parler à '+QN[o.t].n;if(o.k=='clue')return o.tx+pr(qClue(o),o.q);
if(o.k=='fetch')return`Rapporter : ${o.e} ${o.n} ×${o.q}, prélevée sur les ${o.m}`+pr(invQty(o.n),o.q);return'Apporter : '+o.l.map(([n,e,c])=>`${e} ${n} ×${c}`+pr(invQty(n),c)).join(', ')}
function qEvent(k,a,b){const m=[];QU.forEach(q=>{const s=QS[q.id],o=q.o;if(!s||s.s!=1||o.k!=k||s.p>=o.q)return;if(k=='kill'&&!((o.m=='*'||o.m==a)&&(!o.b||o.b==b)))return;if(k=='scout'&&o.b&&o.b!=a)return;s.p++;m.push(`📜 ${q.n} : ${s.p}/${o.q}`+(s.p>=o.q?` — retourne voir ${QN[q.np].n} !`:''))});return m}
function qDrop(n){const m=[];QU.forEach(q=>{const s=QS[q.id],o=q.o;if(!s||s.s!=1||o.k!='fetch'||o.m!=n||invQty(o.n)>=o.q||Math.random()>=o.ch)return;if(add(o.n,o.e,1)==2)m.push('📦 Sac plein : '+o.e+' '+o.n+' mis en attente');const c=invQty(o.n);m.push(`📜 ${q.n} : ${o.e} ${o.n} ${c}/${o.q}`+(c>=o.q?` — retourne voir ${QN[q.np].n} !`:''))});return m}
function qSee(x,y,r){for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const a=x+i,b=y+j;if(a>=0&&b>=0&&a<N&&b<N&&i*i+j*j<=r*r)seen.add(a+','+b)}dirty=1}
function qWhere(id){const n=QN[id];if(n&&n.l=='v')return'au village';const p=npcPos[id]||dgPos[id];if(!p)return'lieu inconnu';if(!seen.has(p.join(',')))return'lieu à découvrir : '+B[n?n.l:DJ[id].b].n;const dx=p[0]-px,dy=p[1]-py,a=Math.abs(dx),c=Math.abs(dy),l=[];if(a)l.push(`${a} case${a>1?'s':''} à l'${dx>0?'est':'ouest'}`);if(c)l.push(`${c} case${c>1?'s':''} au ${dy>0?'sud':'nord'}`);return l.length?l.join(', '):'ici'}
function quests(){QU.forEach(q=>{const s=QS[q.id];if(s&&s.s==1&&!s.nf&&q.o.k!='visit'&&qReady(q)){s.nf=1;log(`✅ Quête prête : ${q.n}. Retourne voir ${QN[q.np].n}.`)}})}
function qDone(q){const o=q.o,w=q.w;if(o.k=='bring'||o.k=='fetch')qNeeds(q).forEach(([n,,c])=>invTake(n,c));QS[q.id]={s:2,p:0};const pr=[],pi=[],hr=[],hi=[];(w.r||[]).forEach(([n,e,c])=>{(add(n,e,c)==1?pr:hr).push([n,e,c])});(w.i||[]).forEach(i=>{const it=IT(i);if(it)(give(it)==1?pi:hi).push(i)});gain(w.x||0);const ecu=ecoQuestReward(q.id);w.ecu=ecu||0;sfx(600,.35,'triangle');log('Quête accomplie : '+q.n+(ecu?' — +'+ecu+' écus.':''));
const mt=q.mt&&!QM.has(q.mt)?(QM.add(q.mt),`<p class="hl">${QN[q.mt].e} ${QN[q.mt].n}, ${QN[q.mt].r}, peut maintenant te parler (Entrer dans le village → Place du village).</p>`):'',rt=rwTxt({x:w.x,ecu,r:pr,i:pi});
return`<p class="hl">✅ Quête accomplie : ${q.n}</p>`+(rt?`<p>Récompense : ${rt}</p>`:'')+(hr.length||hi.length?`<p class="hl">📦 Sac plein, en attente : ${rwTxt({r:hr,i:hi})}. Libère de la place (🎒 Sac → 🗑️ Jeter), puis touche « Tout récupérer ».</p>`:'')+(pi.length?tipP('eq',EQT):'')+mt}
const qBack=id=>QN[id].l=='v'?(villageRet===id&&tab=='vil'?(villageRet='',zclose()):zone('v')):(npcPos[id]&&npcPos[id].join(',')!=px+','+py?zclose():zone(map[py][px]));   /* PNJ parlé depuis une case voisine (phase 8) : retour à la carte, pas à la fenêtre de la case courante */
const qAldricAdvice="<p>Pour te reposer, Maëlle t'accueille à l'auberge. L'atelier du village sert à l'artisanat. Pour apprendre le métier de cultivateur, va voir Odo à sa ferme dans les champs : il te l'enseignera après que tu l'auras aidé.</p>";
function qShow(id,h,o){let extra='',choices=o;
 if(id=='aldric')choices=choices.concat([['🗣️ Écouter les rumeurs',()=>{t+=600;const r=rumorTxt()||"<p>Les villageois n'ont plus rien à t'apprendre.</p>";if(tab=='vil')zshow('Rumeurs de Cendrebourg',r,[['Retour à Aldric',()=>qTalk('aldric')]]);else back('v',r)}]]);
 if(id=='maelle'){const price=ECONOMIE.services.auberge,free=P.recoveryPending===1,short=P.ecu<price;extra=free?'<p>Après ta défaite, la prochaine nuit est offerte.</p>':short?`<p>Une nuit coûte ${price} écus. Tu en as ${P.ecu} : Maëlle te laissera dormir gratuitement.</p>`:`<p>Une nuit coûte ${price} écus. Le prix sera débité avant ton repos.</p>`;const label=free?'🛏️ Demander la nuit offerte après défaite':short?`🛏️ Dormir gratuitement (tarif : ${price} écus)`:`🛏️ Demander une chambre · ${price} écus`;choices=choices.concat([[label,()=>innRest('v',villageBack)]]);}
 zshow(QN[id].e+' '+QN[id].n,h+(id=='aldric'?qAldricAdvice:'')+extra,choices.concat([['Retour',()=>qBack(id)]]))}
function qTalk(id){const n=QN[id],qs=QU.filter(q=>q.np==id),h=`<p><i>${n.n}, ${n.r}.</i></p>`;
const vq=QU.find(q=>qSt(q)==1&&q.o.k=='visit'&&q.o.t==id);if(vq)return qShow(id,h+`<p>${vq.d}</p>`+qDone(vq),[]);
const rd=qs.find(q=>qSt(q)==1&&qReady(q));if(rd)return qShow(id,h+`<p>${rd.d}</p>`+qDone(rd),[]);
const ac=qs.find(q=>qSt(q)==1);if(ac)return qShow(id,h+`<p>${ac.c}</p><p class="hl">${objTxt(ac)}</p>`,[]);
const av=qs.find(q=>!QS[q.id]&&qOk(q));
if(av)return qShow(id,h+`<p>${av.a}</p><p class="hl">Objectif : ${objTxt(av,1)}</p><p>Récompense : ${rwTxt({...av.w,ecu:ECONOMIE.recompenses[av.id]||0})}</p>`,[['✔️ Accepter la quête',()=>{QS[av.id]={s:1,p:0};if(av.rv){const p=npcPos[av.rv]||dgPos[av.rv];if(p)qSee(p[0],p[1],2)}(av.rs||[]).forEach(t=>{const p=sitePos[t];if(p)qSee(p[0],p[1],1)});log('Nouvelle quête : '+av.n);qShow(id,h+`<p>Quête acceptée : <b>${av.n}</b>.</p><p class="hl">${objTxt(av)}</p>`+(av.rv?`<p>Le lieu est marqué sur ta carte (${qWhere(av.rv)}).</p>`:'')+(av.rs?'<p>Les lieux à examiner sont marqués sur ta carte (❓).</p>':'')+tipP('start','💡 Touche ⚔️ Combat pour affronter des créatures, 📍 Lieux pour voir (et fouiller) ce qui est à portée. Retrouve tes quêtes dans l\'onglet ❗.'),[])}]]);
const lk=qs.find(q=>!QS[q.id]);qShow(id,h+`<p>${lk&&P.lv<lk.lv?'« Reviens quand tu auras atteint le niveau '+lk.lv+'. »':n.g}</p>`,[])}
function ecoContractsPanel(notice=''){
 ecoContractNorm();
 const o=[];
 ECONOMIE.commandes.forEach(c=>{
  const done=P.contracts[c.id];
  const m=rsGet(c.idres);
  const available=m?resQty(c.idres):0;
  const label=done?`<span class="contract-copy"><b>✅ ${c.n}</b><small>Terminée</small></span><span class="shop-price">🪙 ${c.p} écus</span>`:
   `<span class="contract-copy"><b>${c.emoji} ${c.n}</b><small>${m?m.n:'Ressource'} : ${available}/${c.q}</small></span><span class="shop-price">🪙 ${c.p} écus</span>`;
  o.push([label,()=>{
   if(done)return ecoContractsPanel('Cette commande a déjà été accomplie.');
   if(!ecoContractsUnlocked())return ecoContractsPanel('Les commandes seront accessibles au niveau 3.');
   if(available<c.q)return ecoContractsPanel('Il te faut encore '+(c.q-available)+' '+(m?m.n:'ressource')+' pour cette livraison.');
   const got=ecoContractClaim(c.id);
   if(got){log('Commande accomplie : +'+got+' écus.');return ecoContractsPanel('Livraison remise : +'+got+' écus.');}
   ecoContractsPanel('La livraison n’a pas pu être validée ou sauvegardée.');
  },'contract-option']);
 });
 o.push(['↩ Retour au village',()=>{villageRet='';if(tab!='vil')villageEnter();zclose()}]);
 zshow('📋 Tableau des commandes',(notice?`<p class="shop-notice" role="status">${notice}</p>`:'')+(ecoContractsUnlocked()?'<p>Livraisons limitées : chaque commande ne peut être accomplie qu’une fois.</p>':'<p>Ce tableau se déverrouille au niveau 3.</p>'),o);
}
function qLeads(b,L){if(b=='v'){const id=Object.keys(QN).find(i=>QN[i].l=='v'&&!QM.has(i));if(id&&Math.random()<.65)L.push({npc:id,n:QN[id].n+" t'interpelle",e:QN[id].e,h:'Rencontre : '+QN[id].r})}
else{const id=Object.keys(QN).find(i=>QN[i].l==b);if(id&&npcPos[id]&&!seen.has(npcPos[id].join(','))&&Math.random()<.4)L.push({hint:id,n:'Fumée au loin',e:'🌫️',h:'Piste vers un lieu habité'});const dgs=Object.keys(DJ).filter(i=>DJ[i].b==b&&dgPos[i]&&!seen.has(dgPos[i].join(','))&&!pknow.has(dgPos[i].join(',')));const dg=dgs.length?dgs[Math.floor(Math.random()*dgs.length)]:null;if(dg&&P.lv>=DJ[dg].l-4&&Math.random()<.3)L.push({hint:dg,n:'Un lieu oublié',e:DJ[dg].e,h:'Piste vers un donjon'})}}
function qHint(id,b){const p=npcPos[id]||dgPos[id];if(!p)return;const[x,y]=p;qSee(x,y,2);log('Un lieu apparaît sur ta carte.');back(b,DJ[id]?`<p>${DJ[id].t} Le lieu est marqué sur ta carte (${qWhere(id)}).</p>`:`<p>Une mince fumée s'élève à l'horizon : quelqu'un vit par là. Le lieu est marqué sur ta carte (${qWhere(id)}).</p>`)}
function qJournal(){const act=QU.filter(q=>qSt(q)==1),dn=QU.filter(q=>qSt(q)==2).length;
return'<h2>Quêtes</h2>'+(act.length?act.map(q=>{const rd=qReady(q),w=q.o.k=='visit'?q.o.t:q.np;return`<div class="q ${rd?'ok':''}"><b>${q.n}</b><p>${objTxt(q)}</p><p>${QN[w].e} ${QN[w].n} : ${rd?'à rendre ! ':''}${qWhere(w)}. Récompense : ${rwTxt(q.w)}</p></div>`}).join(''):"<p>Aucune quête en cours. Explore le village et parle à ses habitants.</p>")+`<p class="hint">${dn} quête${dn>1?'s':''} accomplie${dn>1?'s':''} sur ${QU.length}.</p>`}
