/* Phase 8 — Découverte des lieux, panneau compact et voyage actif.

   Un « lieu » est posé sur UNE case exacte (clé "x,y") : un point d'intérêt (poi, data/world.js), un PNJ des zones sauvages (npcAt) ou une entrée de donjon (dgAt).
   - Portée : la case courante et ses 4 voisines cardinales (haut, bas, gauche, droite). Jamais les diagonales, jamais plus loin.
     Pendant un trajet, le voyage va de case en case (trav) : la position du joueur est la dernière case atteinte (px, py), c'est elle qui sert de centre. Aucune coordonnée n'est inventée.
   - Voir un lieu ne valide rien. Un lieu n'est découvert (pdone pour un point d'intérêt, QV pour un PNJ ou un donjon) que par un choix du joueur dans le panneau, une seule fois :
     la récompense n'est donnée que par dscOpt, qui s'appuie sur pdone.
   - Le panneau (#dsc, dans la carte) ne bloque jamais le jeu : une pastille repliée par défaut, ouverte à la demande. Le voyage (trav, temps réel) continue pendant qu'on le lit :
     rien ici ne touche à trav (ni t0, ni dur, ni tot, ni done) ; seule la fenêtre de dialogue ou de donjon, choisie par le joueur, recouvre l'écran, et le trajet y reste affiché.
   - Aucune fenêtre ne s'ouvre à l'arrivée sur une case : arrive() (world/exploration.js) appelle dscArrive, qui renvoie un avis d'une ligne pour le journal.
   - Les pistes d'exploration de la case (EVT, ressources, rumeurs, objectifs « Explorer les alentours ») restent dans explore() (world/zone.js), proposées en dernière ligne du panneau. */

const DN=[[0,0,'ici'],[0,-1,'au nord'],[0,1,'au sud'],[-1,0,"à l’ouest"],[1,0,"à l’est"]];
const dsxNew=()=>({open:0,sel:null,view:'',res:null,noted:new Set(),sig:'',pulse:0});
/* État de l'interface (jamais sauvegardé) : open = panneau déplié ; sel = clé du lieu en cours de lecture ; view = poi | npc | dj | res (résultat) ;
   res = résultat d'un choix ; noted = lieux déjà signalés cette session (pas de notification en boucle) ; sig = dernier état dessiné ; pulse = nouvelle notification à animer. */
let dsx=dsxNew();
function dscReset(){dsx=dsxNew();dscRender(1)}
const teaseOf=(kind,x,y)=>{const a=TEASE[kind]||TEASE.calm;return a[Math.floor(rnd(x*1.7+2.1,y*2.3+5.3)*a.length)]};

/* Le lieu posé sur la case k, ou null s'il n'y a rien à y faire (aucun lieu, ou point d'intérêt déjà exploré).
   known = le NOM est connu (déjà découvert, rumeur entendue, ou lieu marqué par une quête) ; todo = mérite d'être signalé. */
function placeAt(k){
  const[x,y]=k.split(',').map(Number),b=map[y][x];
  if(poi.has(k)){
    if(pdone.has(k))return null;
    const ty=poi.get(k),ev=POI[ty],kind=poiKind(ty);
    return{k,x,y,b,t:'poi',ty,e:ev.e,n:ev.n,col:LOOK.mk[kind],tz:teaseOf(kind,x,y),todo:1,
      known:pknow.has(k)||QU.some(q=>QS[q.id]&&(q.rs||[]).includes(ty)),
      lock:!!ev.rq&&!(QS[ev.rq]&&QS[ev.rq].s==2)}}
  const id=npcAt.get(k);
  if(id){
    const n=QN[id],met=QV.has(k),mk=qMc(id);
    return{k,x,y,b,t:'npc',id,e:n.e,n:n.n,col:'120,200,255',tz:met?n.r:teaseOf('npc',x,y),mk,todo:!met||!!mk,
      known:met||QM.has(id)||QU.some(q=>q.rv==id&&QS[q.id])}}
  const dj=dgAt.get(k);
  if(dj){
    const d=DJ[dj],met=QV.has(k);
    return{k,x,y,b,t:'dj',id:dj,e:d.e,n:d.nm,col:'220,60,40',tz:met?'Niveau conseillé : '+d.l:teaseOf('dj',x,y),todo:!met,
      known:met||pknow.has(k)||QU.some(q=>q.rv==dj&&QS[q.id])}}
  return null}

/* Lieux à portée : case courante puis haut, bas, gauche, droite (p.dir = où ils se trouvent). */
function placesNear(){
  const L=[];
  for(const[dx,dy,w]of DN){const x=px+dx,y=py+dy;if(x<0||y<0||x>=N||y>=N)continue;const p=placeAt(x+','+y);if(p){p.dir=w;L.push(p)}}
  return L}

const nsig=p=>p.k+(p.t=='npc'?'|'+(p.mk||'')+(QV.has(p.k)?'v':''):'');
const dStat=p=>p.t=='npc'&&QV.has(p.k)?(p.mk=='!'?'Quête à prendre ❗':p.mk?'Quête à rendre ✅':'Rencontré'):p.t=='dj'&&QV.has(p.k)?'Donjon connu':'À découvrir';
const dAct=p=>p.t=='npc'&&QV.has(p.k)?['tk','Parler']:p.t=='dj'&&QV.has(p.k)?['en',DS[p.id]&&DS[p.id].r&&DS[p.id].r<=DJ[p.id].rooms.length?'Reprendre':'Entrer']:['pk','Découvrir'];
const dBtn=([l,a,v])=>`<button data-a="${a}"${a=='op'?` data-i="${v}"`:v?` data-k="${v}"`:''}>${l}</button>`;

/* Une ligne de la liste : icône, nom (ou « Lieu inconnu »), où et dans quel état, phrase évocatrice, bouton d'action. */
function dRow(p){
  const[a,l]=dAct(p),nm=p.known?p.n:'Lieu inconnu';
  return`<div class="dr" style="--c:${p.col}"><i>${p.known?p.e:'❔'}</i><div><b>${nm}</b><small>${p.dir} · ${dStat(p)}</small><p>${p.tz}</p></div><button data-a="${a}" data-k="${p.k}" aria-label="${l} : ${p.known?p.n:'lieu inconnu'}, ${p.dir}">${l}</button></div>`}

/* Dernière ligne : l'exploration des alentours d'origine (pistes, ressources, rumeurs, objectifs de quête), limitée à 3 essais par case comme avant. */
function dSearch(){
  const left=Math.max(0,3-(expl[px+','+py]||0));
  return`<div class="dr" style="--c:168,137,90"><i>🔎</i><div><b>Explorer les alentours</b><small>${left?'Pistes, ressources, rumeurs · '+left+' essai'+(left>1?'s':'')+' ici':'Tu as fouillé chaque recoin ici'}</small></div>${left?'<button data-a="se">Fouiller</button>':''}</div>`}

/* Fiche d'un lieu choisi : texte + boutons [libellé, action, argument]. */
function dDetail(){
  if(dsx.view=='res'){const r=dsx.res;return{h:r.h,o:[r.fight?['⚔️ Combattre !','fx']:['Fermer','bk']]}}
  const p=placeAt(dsx.sel);if(!p)return{h:'',o:[['Fermer','bk']]};
  if(dsx.view=='poi'){
    const ev=POI[p.ty];
    if(p.lock)return{h:`<p>${ev.nt}</p>`,o:[['Passer ton chemin','bk']]};
    return{h:`<p>${ev.t}</p>`,o:ev.o.map(([l],i)=>[l,'op',i]).concat([['Passer ton chemin','bk']])}}
  if(dsx.view=='npc'){const n=QN[p.id];return{h:`<p class="hl">${n.e} ${n.n}, ${n.r}, se tient ${p.dir}.</p>`,o:[['🗣️ Parler à '+n.n+qMark(p.id),'tk',p.k],['Retour','bk']]}}
  const d=DJ[p.id],r=DS[p.id]&&DS[p.id].r&&DS[p.id].r<=d.rooms.length;
  return{h:`<p class="hl">${d.e} ${d.nm} : ${d.n}. Niveau conseillé : ${d.l}.</p><p>${d.t}</p>`,o:[['🕳️ '+(r?'Reprendre':'Entrer')+' : '+d.n,'en',p.k],['Retour','bk']]}}

/* Titre de la pastille : le lieu en cours de lecture, sinon « Autour de toi » (déplié), sinon le résumé des lieux à découvrir. */
function dHead(L,T){
  if(dsx.open){
    if(dsx.view=='res'){const r=dsx.res;return{i:r.e,t:r.n,s:'Lieu découvert',col:r.col}}
    const p=dsx.view&&placeAt(dsx.sel);
    if(p)return{i:p.e,t:p.n,s:p.dir,col:p.col};
    return{i:'🔎',t:'Autour de toi',s:L.length?L.length+(L.length>1?' lieux à portée':' lieu à portée'):'Rien à découvrir ici',col:'168,137,90'}}
  if(T.length==1){const p=T[0];return{i:p.known?p.e:'❔',t:p.known?p.n:'Lieu inconnu',s:p.dir+' · '+dStat(p),col:p.col}}
  const u=T.filter(p=>!p.known).length;
  return{i:'📍',t:T.length+' lieux à proximité',s:u?u+' inconnu'+(u>1?'s':''):'À découvrir',col:'168,137,90',n:T.length}}

/* Dessin : n'écrit dans le DOM que si l'état affiché a changé (une lecture en cours n'est jamais redessinée ni remise en haut par le voyage). */
function dscRender(force){
  const el=$('dsc');if(!el)return;
  $('mp').classList.toggle('trv',!!trav);                       /* la barre de voyage occupe le bas de la carte : le panneau se place au-dessus */
  const L=P?placesNear():[],T=L.filter(p=>p.todo),se=$('se');
  if(se){se.dataset.n=T.length||'';se.classList.toggle('has',T.length>0);se.setAttribute('aria-label',T.length?'Lieux : '+T.length+' à proximité':'Lieux')}
  /* un PNJ ou un donjon qu'on a quitté n'est plus à portée ; un point d'intérêt en cours de lecture, lui, reste lisible (le voyage continue) */
  const gone=()=>{dsx.sel=null;dsx.view=''};
  if(dsx.view&&dsx.view!='res'&&!placeAt(dsx.sel))gone();
  if((dsx.view=='npc'||dsx.view=='dj')&&!L.some(p=>p.k==dsx.sel))gone();
  if(dsx.view=='poi'&&!dsx.open&&!L.some(p=>p.k==dsx.sel))gone();
  const show=!!P&&(T.length>0||!!dsx.open||!!dsx.view);
  const sig=[show,dsx.open,dsx.sel,dsx.view,dsx.res?dsx.res.h.length:0,L.map(p=>p.k+(p.known?1:0)+(p.mk||'')+(QV.has(p.k)?1:0)).join(';'),expl[px+','+py]||0,after?1:0].join('|');
  if(!force&&sig===dsx.sig&&!dsx.pulse)return;
  dsx.sig=sig;
  if(!show){el.hidden=true;el.classList.remove('new','open');return}
  const hd=dHead(L,T),b=$('dsb'),h=$('dsh');
  el.hidden=false;el.style.setProperty('--c',hd.col);el.classList.toggle('open',!!dsx.open);
  $('dsi').textContent=hd.i;$('dst').textContent=hd.t;$('dss').textContent=hd.s;$('dsn').textContent=hd.n||'';$('dsn').hidden=!hd.n;
  h.setAttribute('aria-expanded',dsx.open?'true':'false');h.disabled=!!(dsx.view=='res'&&after);   /* un combat imposé ne se replie pas : on le lance */
  if(dsx.open){
    let c;
    if(dsx.view){const d=dDetail();c=d.h+'<div class="do">'+d.o.map(dBtn).join('')+'</div>'}
    else c=(L.length?L.map(dRow).join(''):'<p class="dn">Aucun lieu à découvrir autour de toi.</p>')+dSearch();
    if(b.dataset.sig!==sig||force){b.innerHTML=c;b.dataset.sig=sig;b.scrollTop=0}
    b.hidden=false}
  else{b.hidden=true;b.innerHTML='';b.dataset.sig=''}
  if(dsx.pulse){dsx.pulse=0;el.classList.remove('new');void el.offsetWidth;el.classList.add('new')}}

/* Les lieux repérés à l'arrivée sur une case. Renvoie l'avis d'une ligne pour le journal (zone traversée, lieu repéré), ou ''. Ouvre toujours quelque chose de petit, jamais une fenêtre. */
function dscArrive(zc){
  const b=map[py][px];let m='';
  if(zc){const zl=ZL[b];m=B[b].e+' '+regionName(px,py)+' : créatures de niveau '+zl[0]+' à '+zl[1]+(P.lv<zl[0]-4?'. ⚠️ Bien trop dangereux pour toi !':P.lv<zl[0]?'. ⚠️ Zone dangereuse pour toi.':'.')}
  const L=placesNear();
  if(!C){
    const fr=L.filter(p=>p.todo&&!dsx.noted.has(nsig(p)));
    fr.forEach(p=>dsx.noted.add(nsig(p)));
    if(fr.length){dsx.pulse=1;m+=(m?' ':'')+(fr.length>1?'📍 '+fr.length+' lieux à proximité.':fr[0].known?fr[0].e+' '+fr[0].n+' : à découvrir tout près.':'❔ Un lieu inconnu se trouve à proximité.')+tip('dsc',' 💡 Touche la pastille (ou 📍 Lieux) pour l’examiner. Le voyage continue pendant ce temps.')}}
  if(!dsx.view&&!L.length)dsx.open=0;                           /* plus rien à portée : le panneau se referme tout seul */
  return m}

/* ----- Actions du joueur ----- */
const dscBusy=()=>!!C||zopen()||(dsx.view=='res'&&!!after);

/* 📍 Lieux : liste les lieux à portée (case courante + 4 cardinales) ; rien n'est validé, le choix reste au joueur. */
function dscScan(){
  if(!P||dscBusy())return;
  const L=placesNear();
  L.forEach(p=>{if(p.todo)dsx.noted.add(nsig(p))});            /* le joueur vient de regarder : inutile de le prévenir encore */
  dsx.sel=null;dsx.view='';dsx.res=null;dsx.open=1;
  if(!L.length)log('Aucun lieu à découvrir autour de toi.');
  dscRender(1)}

/* Choisir un lieu : il doit encore être à portée. Ce choix révèle le lieu (nom, texte, boutons) mais ne donne rien. */
function dscPick(k){
  if(dscBusy())return;
  const p=placesNear().find(q=>q.k==k);if(!p)return dscRender(1);
  seen.add(k);dirty=1;
  if(p.t=='poi'){pknow.add(k);dsx.view='poi'}
  else if(p.t=='npc'){QV.add(k);QM.add(p.id);dsx.view='npc'}
  else{QV.add(k);dsx.view='dj'}
  dsx.sel=k;dsx.open=1;dsx.res=null;hud()}

/* Un choix du lieu d'intérêt : la récompense n'est donnée que si pdone ne contient pas encore la case (un double toucher ou un second appel ne donne rien). */
function dscOpt(i){
  const k=dsx.sel,p=k&&dsx.view=='poi'&&placeAt(k);
  if(!p||p.lock||dscBusy())return;
  const ev=POI[p.ty],o=ev.o[i];if(!o)return;
  pdone.add(k);dirty=1;
  dsx.view='res';dsx.res={h:'',e:ev.e,n:ev.n,col:p.col,fight:false};   /* posé AVANT run() : aucun rendu intermédiaire ne peut l'écraser */
  log(ev.e+' '+ev.n+' : lieu découvert.');
  const h=`<p>${o[2]}</p>`+run(o[1],p.b);
  dsx.res.h=h;dsx.res.fight=!!after;
  quests();hud()}

function dscBack(){
  if(dsx.view=='res'&&after)return;
  dsx.sel=null;dsx.view='';dsx.res=null;
  dsx.open=placesNear().length>1?1:0;
  dscRender(1)}

/* Replier ou déplier. Replier un résultat déjà lu le ferme ; une fiche en cours de lecture reste en place tant que le lieu est à portée. */
function dscToggle(){
  if(dsx.view=='res'&&after)return;
  if(dsx.open&&dsx.view=='res'){dsx.sel=null;dsx.view='';dsx.res=null}
  dsx.open=dsx.open?0:1;
  dscRender(1)}

function dscFight(){
  const f=after;after=null;
  dsx.sel=null;dsx.view='';dsx.res=null;dsx.open=0;
  dscRender(1);if(f)f()}

function dscTalk(k){
  if(dscBusy())return;
  const p=placesNear().find(q=>q.k==k&&q.t=='npc');if(!p)return dscRender(1);
  QV.add(k);QM.add(p.id);dsx.open=0;dsx.sel=null;dsx.view='';dscRender(1);qTalk(p.id)}

function dscEnter(k){
  if(dscBusy())return;
  const p=placesNear().find(q=>q.k==k&&q.t=='dj');if(!p)return dscRender(1);
  QV.add(k);dsx.open=0;dsx.sel=null;dsx.view='';dscRender(1);djShow(p.id)}

function dscSearch(){
  if(!P||dscBusy()||(expl[px+','+py]||0)>=3)return;
  dsx.open=0;dsx.sel=null;dsx.view='';dsx.res=null;dscRender(1);explore(map[py][px])}

$('dsc').onclick=e=>{
  const t=e.target.closest('[data-a]');if(!t||t.disabled)return;
  if(typeof tLock!='undefined')tLock=Date.now();               /* garde-fou tactile : un double toucher ne traverse pas vers le bouton qui prend la place */
  const a=t.dataset.a,k=t.dataset.k;
  if(a=='tg')dscToggle();else if(a=='pk')dscPick(k);else if(a=='op')dscOpt(+t.dataset.i);else if(a=='bk')dscBack();else if(a=='fx')dscFight();
  else if(a=='tk')dscTalk(k);else if(a=='en')dscEnter(k);else if(a=='se')dscSearch()};
