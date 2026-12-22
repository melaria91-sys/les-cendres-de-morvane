/* HUD : journal, barres PV / XP, lieu courant, horloge (avance en direct pendant la marche), objectif de quête affiché sur l'écran principal. */
function log(s){$('lg').textContent=s}
function bar(id,v,m,l){const e=$(id);e.firstChild.style.width=Math.min(100,Math.max(0,v/m*100))+'%';e.lastChild.textContent=l+' '+Math.round(v)+'/'+m}
const p2=n=>String(n).padStart(2,'0');
function clock(){const s=gameNow();$('ck').textContent='Jour '+(Math.floor(s/86400)+1)+' · '+p2(Math.floor(s/3600)%24)+':'+p2(Math.floor(s/60)%60)}
/* Objectif de quête sur l'écran principal (lecture seule : ne modifie ni les quêtes ni la sauvegarde). Une quête à rendre passe en premier, sinon la première en cours ;
   « +N » indique les autres. Toucher le bouton ouvre le journal (onglet Quêtes). */
function objHud(){const e=$('obj');if(!e)return;const act=QU.filter(q=>qSt(q)==1);delete e.dataset.g;
if(!act.length){   /* étape E : avant sa 1re quête (tips.start absent), le joueur d'une partie du tutoriel (tips.intro) est guidé vers Aldric ; toucher le bouton ouvre son dialogue (panels.js) */
if(P.tips&&P.tips.intro&&!P.tips.start){e.className='';e.dataset.g='a';e.innerHTML='<b>👴 Parle à Aldric</b><span>'+(map[py][px]=='v'?'Il t\'attend sur la place du village. Touche ici pour lui parler.':'Il t\'attend sur la place de Cendrebourg : retourne au village.')+'</span>';e.hidden=false}else e.hidden=true;return}
const rd=act.find(q=>qReady(q)),q=rd||act[0],w=q.o.k=='visit'?q.o.t:q.np,n=QN[w],fg=rd||xped?'':objFog(q);
e.className=rd?'ok':'';e.innerHTML='<b>'+(rd?'✅ ':'📜 ')+q.n+(act.length>1?' <i>+'+(act.length-1)+'</i>':'')+'</b><span>'+(rd?'À rendre à '+n.e+' '+n.n+' ('+qWhere(w)+')':objTxt(q))+'</span>'+(fg?'<small>'+fg+'</small>':'');e.hidden=false}
/* Étape E : si le lieu marqué de l'objectif affiché (lieux à examiner, PNJ ou donjon signalés par la quête) n'est joignable que par la brume (aucune route sur des cases découvertes), une ligne explique comment s'y rendre. Lecture seule. */
function objFog(q){const o=q.o,id=o.k=='visit'?o.t:q.rv,L=(o.k=='clue'?o.l.map(k=>sitePos[k]).filter(p=>p&&!pdone.has(p.join(','))):[npcPos[id]||dgPos[id]]).filter(p=>p&&seen.has(p.join(',')));return L.length&&L.every(p=>!pathTo(p[0],p[1],1))?'🧭 La brume barre la route : touche le lieu sur la carte, puis « Explorer ».':''}
function hud(){const b=map[py][px];$('nm').textContent=P.n;artAv($('ai'),P.cls,P.cls=='g'?'🛡️':'🏹');$('lv').textContent=P.lv;$('lcn').textContent=B[b].e+' '+regionName(px,py);$('lcp').textContent='x '+px+' · y '+py;{const vl=b=='v'&&RENDU.on('ui');$('re').textContent=b=='v'?(vl?'Entrer dans le village':'🏠 Auberge')+qMarkAll():'🔥 Camp';$('re').classList.toggle('vil',vl)}{const sb=document.querySelector('nav [data-t="inv"]');if(sb&&sb.lastChild)sb.lastChild.textContent=stashN()?'Sac 📦':'Sac';sb.dataset.st=stashN()?'1':''}
ecuSync();clock();wxHud();bar('hb',P.hp,P.hpm,'PV');bar('xb',P.xp,xpNeed(P.lv),'XP');objHud();dscRender();if(tab)panel();else grShell();exEncUi();saveGame()}   /* sans panneau (Atlas), la coque du livre est tout de même mise à jour : au lancement de la partie, panel() n'est pas appelé */
