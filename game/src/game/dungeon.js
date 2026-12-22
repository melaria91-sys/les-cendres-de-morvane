/* Donjons : placement des entrées sur la carte (dgAt, dgPos), progression (DS), fenêtre du donjon, combats de salle et récompenses. */
let DS={};
const dgAt=new Map(),dgPos={};
(function(){const used=Object.values(npcPos);for(const id in DJ){const d=DJ[id];let best=null,bv=-1;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=x+','+y;if(map[y][x]!=d.b||!REACH.has(k)||poi.has(k)||BR.has(k)||Math.hypot(x-START[0],y-START[1])<9||used.some(u=>Math.hypot(u[0]-x,u[1]-y)<6))continue;const sc=rnd(x*2.3+id.length,y*4.1+3)+Math.min(9,...used.map(u=>Math.hypot(u[0]-x,u[1]-y)))/9;if(sc>bv){bv=sc;best=[x,y]}}if(best){dgAt.set(best.join(','),id);dgPos[id]=best;used.push(best)}}})();
const dgMon=nm=>DMON[nm]||Object.values(MON).flat().find(m=>m[0]==nm),dgRooms=d=>[...d.rooms,d.boss];
function djEst(r,boss){const en=r.en.map(([nm,lv])=>mstat(dgMon(nm),lv)),F=Math.min(1,(1-Math.exp(-EK*estF(en)*(P.cls=='a'?.5:1)))*(boss?1.4:1));return F<.2?['Facile','dg0']:F<.45?['Équilibré','dg1']:F<.8?['Risqué','dg2']:['Mortel','dg3']}
function djGive(rw,intro){if(!rw)return'';const pr=[],pi=[],hr=[],hi=[];(rw.r||[]).forEach(([n,e,c])=>{(add(n,e,c)==1?pr:hr).push([n,e,c])});(rw.i||[]).forEach(i=>{const it=IT(i);if(it&&(rw.ch==null||Math.random()<rw.ch))(give(it)==1?pi:hi).push(i)});if(rw.x)gain(rw.x);const t=rwTxt({x:rw.x,r:pr,i:pi});return(t?`<p class="hl">${intro} ${t}</p>`:'')+(hr.length||hi.length?`<p class="hl">📦 Sac plein, en attente : ${rwTxt({r:hr,i:hi})}. Libère de la place (🎒 Sac → 🗑️ Jeter), puis touche « Tout récupérer ».</p>`:'')}
function djShow(id,extra){const d=DJ[id],s=DS[id]||(DS[id]={r:0,c:0,rs:[]}),R=dgRooms(d),n=d.rooms.length,end=s.r>n;
let h=(extra||'')+`<p>${d.t}</p><p class="${P.lv<d.l-3?'bad':'hl'}">⚔️ Niveau conseillé : ${d.l}.${s.c?' Terminé '+s.c+' fois.':''}</p>`;
h+=R.map((r,i)=>`<div class="dj ${i<s.r?'ok':i==s.r?'cur':''}"><i>${i<s.r?'✅':i==s.r?'➡️':'🔒'}</i><div><b>${r.e} ${r.n}${i==n?' (boss)':''}</b>${i==s.r?`<small>${r.t}</small>`:''}</div></div>`).join('');
const o=[];if(!end){const r=R[s.r],e=djEst(r,s.r==n);o.push([`<b>⚔️ ${s.r==n?'Affronter le boss':'Entrer dans la salle '+(s.r+1)}</b><small class="${e[1]}">${r.n} : ${e[0]}</small>`,()=>djFight(id)]);
const pr=s.r>0&&s.r<=n?d.rooms[s.r-1]:null;if(pr&&pr.rest&&!s.rs.includes(s.r-1)&&P.hp<P.hpm)o.push(['🕯️ Autel de repos (+30 % PV, une fois)',()=>djRest(id)])}
else o.push(['🔁 Recommencer le donjon',()=>{s.r=0;s.rs=[];djShow(id,'<p>Les salles se sont refermées derrière toi.</p>')}]);
o.push(['Quitter le donjon',zclose]);zshow(d.e+' '+d.n,h,o)}
function djFight(id){const d=DJ[id],s=DS[id],r=dgRooms(d)[s.r],boss=s.r==d.rooms.length;zn.style.display='none';
startCombat(d.sc,{en:r.en.map(([nm,lv])=>[dgMon(nm),lv]),dj:{id,room:s.r},nm:d.n+' : '+r.n,lb:d.b,obn:r.obn==null?(boss?3:7):r.obn,boss})}
function djRest(id){const s=DS[id],v=Math.min(Math.round(P.hpm*.3),P.hpm-P.hp);P.hp+=v;t+=600;s.rs.push(s.r-1);hud();djShow(id,`<p class="hl">🕯️ Tu te recueilles près de l'autel : +${v} PV.</p>`)}
function djDone(dj){const d=DJ[dj.id],s=DS[dj.id],last=dj.room==d.rooms.length,room=last?d.boss:d.rooms[dj.room];s.r=dj.room+1;let h=`<p class="hl">✅ ${room.n} : salle vaincue !</p>`;
if(!last&&room.rw)h+=djGive(room.rw,'Butin de la salle :');if(last){h+=djGive(s.c?d.rw2:d.rw,s.c?'Butin du boss :':'Récompense du donjon :');s.c++}
djShow(dj.id,h)}
