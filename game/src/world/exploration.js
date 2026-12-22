/* Exploration en temps réel : toucher une case → trajet optimal (chemins 2× plus rapides, eau contournée) → départ immédiat (étape A : 4 s par case, plus de fenêtre de confirmation), marche, effets de la météo.
   Étape B : la marche ne parcourt que des cases découvertes ; au-delà, expédition dans le brouillard (world/expedition.js). La révélation de cases ne se fait plus à chaque arrivée mais seulement en entrant dans une case inconnue. */
function revealAt(x0,y0,r){for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const a=x0+x,b=y0+y;if(a>=0&&b>=0&&a<N&&b<N&&Math.hypot(x,y)<=r+.3)seen.add(a+','+b)}dirty=1}
function reveal(){revealAt(px,py,2)}
/* Étape E : départ d'une NOUVELLE partie = disque de rayon 2 + tout le village + les cases de champs qui le touchent (8 voisins) : on voit où commence la brume. Les parties existantes gardent leur carte. */
function startReveal(){reveal();for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='v')for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const a=x+i,b=y+j;if(a>=0&&b>=0&&a<N&&b<N)seen.add(a+','+b)}}
let instant=false;try{instant=localStorage.getItem('morvane_instant')=='1'}catch(e){}
const tmb=()=>{const b=$('tm');b.textContent=instant?'⚡':'⏱️';b.title=instant?'Voyage instantané activé · toucher pour revenir au voyage normal':'Voyage normal · toucher pour activer le voyage instantané';b.setAttribute('aria-label',instant?'Voyage instantané activé, toucher pour revenir au voyage normal':'Voyage normal, toucher pour activer le voyage instantané');b.setAttribute('aria-pressed',String(!!instant))};tmb();
$('tm').onclick=()=>{if(C)return;instant=!instant;try{localStorage.setItem('morvane_instant',instant?'1':'0')}catch(e){}tmb();log(instant?'Voyage instantané activé.':'Voyage normal activé.');if(instant)while(trav&&!C)arrive()};
const fmt=s=>{const m=Math.floor(s/60),r=s%60;return m?m+' min'+(r?' '+r+' s':''):r+' s'};
const sc=(a,b,u,v)=>RD.has(a+','+b)&&RD.has(u+','+v)?.5:1;
/* pathTo(x,y) : terrain réel (mode test ⚡, tests). m=1 : cases découvertes seulement. m=2 : planificateur du brouillard (étape B) : une case inconnue est supposée franchissable et coûte EXP.game s,
   sans jamais lire le vrai terrain d'une case inconnue (aucune fuite d'information) ; entre deux cases découvertes, le coût reste celui de la marche (chemin = moitié). */
function pathTo(x,y,m){const ok=m==2?(a,b)=>seen.has(a+','+b)?pass(a,b):a>=0&&b>=0&&a<N&&b<N:m==1?(a,b)=>seen.has(a+','+b)&&pass(a,b):pass,
cs=m==2?(a,b,u,v)=>seen.has(u+','+v)?(seen.has(a+','+b)?sc(a,b,u,v):1):EXP.game/TRAVEL_S:sc,INF=1e9,D=Array.from({length:N},()=>Array(N).fill(INF)),Pv=Array.from({length:N},()=>Array(N).fill(null)),Q=[[0,px,py]];D[py][px]=0;
while(Q.length){let mi=0;for(let i=1;i<Q.length;i++)if(Q[i][0]<Q[mi][0])mi=i;const[d,a,b]=Q.splice(mi,1)[0];if(d>D[b][a])continue;if(a==x&&b==y)break;for(const[dx,dy]of A4){const u=a+dx,v=b+dy;if(!ok(u,v))continue;const nd=d+cs(a,b,u,v);if(nd<D[v][u]){D[v][u]=nd;Pv[v][u]=[a,b];Q.push([nd,u,v])}}}
if(D[y][x]>=INF)return null;const p=[];let c=[x,y];while(c[0]!=px||c[1]!=py){p.push(c);c=Pv[c[1]][c[0]]}return p.reverse()}
function costOf(p){let s=0,a=px,b=py;p.forEach(([u,v])=>{s+=sc(a,b,u,v);a=u;b=v});return s}
function askTravel(x,y){if(!P||C||zopen())return;if(x<0||y<0||x>=N||y>=N)return log('🌊 La mer ceinture l\'île : la côte est la limite de ce monde.');if(xped&&xped.en)return log('⚔️ Une rencontre te barre la route : touche COMBAT !');if(trav)return log(xped?'Expédition en cours : arrête-la pour changer de destination.':'Tu es déjà en route. Annule ta marche pour changer de destination.');if(x==px&&y==py)return map[py][px]=='v'&&RENDU.on('ui')?villageEnter():zone(map[py][px]);
if(seen.has(x+','+y)&&map[y][x]=='w')return log('Tu ne peux pas marcher sur l\'eau.');   /* une case inconnue ne révèle rien du vrai terrain (étape B) */
if(instant){const p=pathTo(x,y);if(!p)return log('Aucun chemin ne mène là-bas.');return go(p)}   /* mode test ⚡ : comme avant, terrain réel */
exGo(x,y)}   /* étape B : marche sur le terrain découvert, puis fenêtre d'expédition à la lisière du brouillard (world/expedition.js) */
let rtRes=null,trvWx='';   /* trvWx : alerte de tempête affichée dans la barre de voyage (jamais sauvegardée) */
function nextStep(ax,ay,q,tot,done,dest,s0){let[bx,by]=q[0],rest=q.slice(1),re=false;const w=wxAt(bx,by);
if(w&&WX[w.t].drift&&Math.random()<WX[w.t].drift){const dx=bx-ax,dy=by-ay,c=[[ax+dy,ay-dx],[ax-dy,ay+dx],[ax-dx,ay-dy],[bx+dx,by+dy]].filter(([u,v])=>pass(u,v)&&seen.has(u+','+v));if(c.length){[bx,by]=pick(c);rest=[];re=true;log(WX[w.t].e+' '+WX[w.t].n+' : tu es déporté !')}}
return{x:bx,y:by,q:rest,t0:s0||Date.now(),dur:TRAVEL_S*1000*sc(ax,ay,bx,by),tot,done,dest,re}}
function go(p){if(C||!P||!p||!p.length)return;hvStop('depl');rtRes=null;const dest=p[p.length-1];trav=nextStep(px,py,p,costOf(p)*TRAVEL_S*1000,0,dest);if(instant){while(trav&&!C)arrive();return}$('tv').style.display='flex';log('Tu te mets en route…');dscRender();saveGame()}
/* Phase 8 : arriver sur une case ne coupe plus le trajet et n'ouvre plus de fenêtre. Changement de zone et lieux repérés (point d'intérêt, PNJ, donjon à portée) sont signalés par dscArrive (world/discovery.js) : un avis d'une ligne + la pastille du panneau compact.
   Le trajet ne s'arrête qu'à destination ; pendant ce temps le joueur peut explorer, lire, ouvrir ses panneaux.
   Journal : si la météo inflige des dégâts à la même arrivée, il affiche « dégâts · avis » (zone, lieu repéré) ; rien n'est écrasé. */
function arrive(){if(C||!trav)return;if(trav.ex)return exArrive();const{x,y,q,dur,dest,re}=trav,done=trav.done+dur;let tot=trav.tot,nq=q;t+=dur/1000;px=x;py=y;const b=map[y][x],zc=b!=lastB;lastB=b;vis[b]=1;if(instant)reveal();   /* étape B : une marche ne révèle plus rien (seule une case inconnue ENTRÉE en expédition révèle : expedition.js) ; mode test ⚡ : comme avant */
if(re){nq=(px==dest[0]&&py==dest[1])?[]:(pathTo(dest[0],dest[1],1)||[]);tot=done+costOf(nq)*TRAVEL_S*1000}
const w=wxAt(x,y);let hit='';if(w&&WX[w.t].dmg&&!C){const d=rr(...WX[w.t].dmg);P.hp=Math.max(1,P.hp-d);hit=WX[w.t].e+' '+WX[w.t].n+' : −'+d+' PV';const m=$('mp');m.classList.remove('hit');void m.offsetWidth;m.classList.add('hit')}
quests();if(nq.length&&!seen.has(nq[0][0]+','+nq[0][1])){xpend=dest;nq=[]}   /* garde-fou : une marche classique ne passe jamais dans l'inconnu */
if(!nq.length){trav=null;$('tv').style.display='none';$('znv').textContent='';rtRes=null}else trav=nextStep(x,y,nq,tot,done,dest,trav.t0+dur);
const dn=dscArrive(zc);hud();log(hit&&dn?hit+' · '+dn:hit||dn||B[b].n+' — '+AMB[b][Math.floor(Math.random()*2)]);
if(!C&&!trav&&!xped&&xpend){const g=xpend;xpend=null;exGo(g[0],g[1])}}   /* fin de la marche vers la lisière : fenêtre d'expédition (ou suite de la marche si le terrain a changé) */
const tvLeft=()=>trav?fmt(Math.max(0,Math.ceil((trav.tot-trav.done-Math.min(trav.dur,(trav.pz||Date.now())-trav.t0))/1000))):'';
const tvTag=()=>xped?exTag():'🚶 '+tvLeft();   /* étiquette de progression (en-tête de panneau) : expédition = case en cours */
function tickTravel(){if(!trav){trvWx='';return}
if(trav.ex&&!xped){trav=null;$('tv').style.display='none';return}   /* case d'expédition sans expédition (ne devrait pas arriver) */
if(C){if(!trav.pz)trav.pz=Date.now();if(trav.ex&&xped&&!xped.pz)xped.pz=trav.pz;return}   /* pendant un combat, la case d'expédition en cours attend */
if(trav.pz){trav.t0+=Date.now()-trav.pz;trav.pz=0;if(xped)xped.pz=0}
const el=Math.min(trav.dur,Date.now()-trav.t0),lb=xped?'Arrêter':'Annuler';if($('tvc').textContent!=lb)$('tvc').textContent=lb;
$('tvb').style.width=(xped?exPct(el):Math.min(100,(trav.done+el)/trav.tot*100))+'%';$('tvt').textContent=(xped?exTxt():'Arrivée dans '+tvLeft()+(xpend?' · cap '+exDir(xpend[0]-px,xpend[1]-py)+' · lisière':''))+(trvWx?' '+trvWx:'');clock();if(zopen())$('znv').textContent=xped?exTxt():'🚶 En route : arrivée dans '+tvLeft()+(xpend?' · cap '+exDir(xpend[0]-px,xpend[1]-py):'');const ph=$('phtv');if(ph)ph.textContent=tvTag();if(el>=trav.dur){const od=Date.now()-(trav.t0+trav.dur);if(trav.ex&&od>1500)exResume(od);else arrive()}}   /* case d'expédition en retard de plus de 1,5 s (page endormie) : rattrapage en un lot */
$('tvc').onclick=()=>{if(C)return;if(xped)return exStop();trav=null;rtRes=null;xpend=null;$('tv').style.display='none';log('Tu rebrousses chemin et t\'arrêtes ici.');dscRender();saveGame()};
$('se').onclick=()=>{if(C||!P||zopen())return;dscScan()};   /* 📍 Lieux : lieux à portée (world/discovery.js) ; l'exploration des alentours d'origine reste dans explore() (zone.js) */
$('co').onclick=()=>{if(C||!P||zopen())return;if(xped&&xped.en)return exFight();if(xped)return log('Arrête ton expédition avant de combattre.');hunt(map[py][px])};
$('re').onclick=()=>{if(C||!P||zopen())return;const vil=map[py][px]=='v'&&RENDU.on('ui');if(trav)return log(vil?'Arrête ta marche pour entrer dans le village.':'Arrête ta marche pour camper.');if(vil)return villageEnter();camp()};   /* au village (rendu « ui ») : « Entrer dans le village » ouvre le plan de Cendrebourg (ui/village.js) ; sinon l'ancien comportement */
cv.onclick=e=>{const r=cv.getBoundingClientRect(),k=mapH/V;askTravel(Math.floor(camx+(e.clientX-r.left)/k),Math.floor(camy+(e.clientY-r.top)/k))};
