/* Sprites : chargement, cache et dessin des images de data/sprites-pack.js (données de pose : data/sprites.js ; dessin des PNG : tools/make_sprites.py).
   Ce ne sont que des aides appelées par le rendu existant (combat/combat-render.js, world/render.js, world/terrain.js, ui/hud.js, combat/combat-ui.js) : pas de second moteur.
   REPLI : tant qu'une image n'est pas prête (décodage en cours, PNG invalide), chaque aide renvoie 0 / null et l'appelant garde son dessin d'origine (emoji, dessin procédural).
   Mémoire : une image décodée par sprite + un canvas mis à l'échelle par taille affichée (cache plafonné, vidé au-delà de ART_MAX). */
const ARTI={},ARTX=new Map(),ARTS={md:1,lvx:null},ART_MAX=160;
function artLoad(){if(typeof ARTPK!='object'||typeof Image!='function')return;for(const id in ARTPK){const im=new Image(),r=ARTI[id]={im,ok:0,bad:0};im.onload=()=>{r.ok=1};im.onerror=()=>{r.bad=1};im.src=ARTPK[id]}}
/* image prête (décodée, dimensions connues) ou null */
function artOk(id){const r=ARTI[id];return r&&r.ok&&r.im.naturalWidth>0?r.im:null}
/* canvas aux dimensions exactes en pixels d'écran ; réduction par moitiés successives (net sur iOS, sans scintillement) ; f='w' : silhouette blanche (flash de coup) */
function artC(id,w,h,f){const im=artOk(id);if(!im)return null;w=Math.max(2,Math.round(w));h=Math.max(2,Math.round(h));const key=id+'|'+w+'|'+h+'|'+(f||'');let c=ARTX.get(key);if(c)return c;
if(ARTX.size>ART_MAX)ARTX.clear();let s=im,sw=im.naturalWidth,sh=im.naturalHeight;
while(sw/2>=w&&sh/2>=h){const t=document.createElement('canvas');sw=Math.ceil(sw/2);sh=Math.ceil(sh/2);t.width=sw;t.height=sh;const g=t.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(s,0,0,sw,sh);s=t}
c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(s,0,0,w,h);
if(f=='w'){g.globalCompositeOperation='source-atop';g.fillStyle='#fff';g.fillRect(0,0,w,h)}ARTX.set(key,c);return c}
const artId=u=>u.p?ARTC[P.cls]:ARTU[u.n];

/* Échelle d'affichage d'un sprite de combat : réglage global ARTK.cb × réglage propre au sprite (m.k). Elle ne touche ni la case, ni la taille s de l'unité, ni les zones de toucher. */
const artK=m=>ARTK.cb*(m.k||1);
/* Échelle actuellement appliquée à l'unité u (1 tant que son image n'est pas prête : emoji et dessins d'origine intacts). Les points d'impact et départs de projectiles
   (combat-render.js) la reprennent : ils restent à la même hauteur relative sur le corps quand le sprite est réduit. */
const artS=u=>{const id=artId(u),m=id&&ART[id];return m&&artOk(id)?artK(m):1};

/* Combat : dessine l'unité. z est déjà placé au point au sol de l'unité (translation + rebond). Renvoie la hauteur dessinée en px au-dessus du sol, ou 0 (→ repli).
   sz = taille de l'unité (case × 0,95 × s) ; elle est ramenée ici à l'échelle du sprite, d'où des flammes et une lueur proportionnées à l'image réduite. */
function artUnit(z,u,sz,ts,ph){const id=artId(u),m=id&&ART[id],im=m&&artOk(id);if(!im)return 0;
sz*=artK(m);const d=CBT.d,H=sz*m.h,W=H*im.naturalWidth/im.naturalHeight,c=artC(id,W*d,H*d);if(!c)return 0;
/* orientation : face à l'adversaire le plus proche ; la marge évite de basculer quand on est presque à son aplomb */
const o=u.p?C.en.filter(e=>e.hp>0).sort((p,q)=>dm(u,p)-dm(u,q))[0]:C.pl;if(o){const dx=pj(o.vx,o.vy)[0]-pj(u.vx,u.vy)[0];if(Math.abs(dx)>tw*.3)u.fd=dx>0?1:-1}
if(!u.fd)u.fd=u.p?1:-1;
const bo=u.ht&&ts-u.ht<220?1+(1-(ts-u.ht)/220):1,x=-m.ax*W,y=-m.ay*H;
if(m.fire){const g=z.createRadialGradient(0,-sz*.55,0,0,-sz*.55,sz*.85);g.addColorStop(0,'rgba(255,140,40,'+.3*bo+')');g.addColorStop(1,'rgba(255,100,20,0)');z.fillStyle=g;z.beginPath();z.arc(0,-sz*.55,sz*.85,0,7);z.fill()}
z.save();if(u.fd!=m.fc)z.scale(-1,1);if(m.sw)z.rotate(m.sw*Math.sin(ts/830+ph));if(m.fl)z.scale(1,1+m.fl*Math.sin(ts/85+ph));
z.drawImage(c,x,y,W,H);
if(u.ht){const f=1-(ts-u.ht)/220;if(f>0){z.save();z.globalAlpha*=Math.min(1,f)*.85;z.drawImage(artC(id,W*d,H*d,'w'),x,y,W,H);z.restore()}}
if(m.fire){const f=Math.sin(ts/90);m.fire.forEach(([fx,fy],i)=>{const X=(fx-m.ax)*W,Y=(fy-m.ay)*H,h=sz*(.22+.06*Math.sin(ts/80+i*2)),w=sz*.07,gg=z.createLinearGradient(0,Y-h,0,Y);gg.addColorStop(0,'rgba(255,230,120,.95)');gg.addColorStop(.5,'rgba(255,140,40,.9)');gg.addColorStop(1,'rgba(200,50,20,0)');z.fillStyle=gg;z.beginPath();z.moveTo(X-w,Y);z.quadraticCurveTo(X-w*.6,Y-h*.6,X+f*sz*.02,Y-h);z.quadraticCurveTo(X+w*.6,Y-h*.5,X+w,Y);z.closePath();z.fill()})}
z.restore();return m.ay*H+(m.fire?sz*.14:0)}

/* Carte d'exploration : le héros debout sur sa case, pieds en (pcx, pcy + .3 k) ; by = hauteur du petit saut de marche. Renvoie 1 si dessiné (sinon le jeton d'origine reste). */
function artMapHero(z,k,pcx,pcy,by,d){const id=ARTC[P.cls],m=id&&ART[id],im=m&&artOk(id);if(!im)return 0;
const H=k*m.mh,W=H*im.naturalWidth/im.naturalHeight,c=artC(id,W*d,H*d);if(!c)return 0;
if(ARTS.lvx!=null&&Math.abs(vx-ARTS.lvx)>.002)ARTS.md=vx>ARTS.lvx?1:-1;ARTS.lvx=vx;
const fy=pcy+k*.3,lift=pcy-by;
z.strokeStyle='rgba(217,180,106,.85)';z.lineWidth=1.6;z.beginPath();z.ellipse(pcx,fy,k*.36,k*.13,0,0,7);z.stroke();
z.save();z.translate(pcx,fy-lift);if(ARTS.md!=m.fc)z.scale(-1,1);z.drawImage(c,-m.ax*W,-m.ay*H,W,H);z.restore();return 1}

/* Carte : arbre mort. a, c = pied du tronc ; s = taille de l'arbre (px) ; sw = déport du sommet (le vent) ; sd = graine de la case (variante et miroir). Renvoie 1 si dessiné. */
function artTree(z,a,c,s,sw,sd,d){const id=sd<.5?'tree_dead_a':'tree_dead_b',m=ARTD[id],im=m&&artOk(id);if(!im)return 0;
const H=s*m.h,W=H*im.naturalWidth/im.naturalHeight,cv=artC(id,W*d,H*d);if(!cv)return 0;
shd(a+s*.1,c+1,s*.45);z.save();z.translate(a,c);z.transform(1,0,-.5*sw/H,1,0,0);if((sd*7)%1>.5)z.scale(-1,1);z.drawImage(cv,-m.ax*W,-m.ay*H,W,H);z.restore();return 1}

/* Combat : décor posé sur une case (a, c = centre de la case, s = tw/2). Renvoie 1 si dessiné (sinon le dessin d'origine est refait par l'appelant). */
function artProp(z,id,a,c,s){const m=ARTD[id],im=m&&artOk(id);if(!im)return 0;
const d=CBT.d,H=s*m.h,W=H*im.naturalWidth/im.naturalHeight,cv=artC(id,W*d,H*d);if(!cv)return 0;
cshd(z,a,c,s*m.sh);/* miroir selon la case (position à l'écran) : deux décors identiques voisins ne se ressemblent plus */
z.save();z.translate(a,c);if((Math.round(a)*31+Math.round(c)*17)&1)z.scale(-1,1);z.drawImage(cv,-m.ax*W,-m.ay*H,W,H);z.restore();return 1}

/* HTML : avatars et jetons. Les images servent en arrière-plan CSS (règles .sa-<id> créées une fois) : pas de rechargement quand l'interface se reconstruit. */
function artCss(){if(typeof ARTPK!='object'||typeof document=='undefined'||!document.head)return;const ids=new Set([...Object.values(ARTAV),...Object.values(ARTU)]);
let h='';ids.forEach(id=>{if(ARTPK[id])h+='.sa-'+id+'{background-image:url("'+ARTPK[id]+'")}'});const s=document.createElement('style');s.id='artcss';s.textContent=h;document.head.appendChild(s)}
const artHas=id=>!!(id&&artOk(id));
/* pastille de l'unité (<i>) : sprite si prêt, sinon son emoji */
const artI=u=>{const id=ARTU[u.n];return artHas(id)?'<i class="sa sa-'+id+'"></i>':'<i>'+u.e+'</i>'};
/* avatar rond du héros (élément existant) : portrait si prêt, sinon emoji fb */
function artAv(el,cls,fb){const id=ARTAV[cls];if(artHas(id)){const c='sa sa-'+id;if(el.className!=c){el.className=c;el.textContent=''}}else{if(el.className)el.className='';if(el.textContent!=fb)el.textContent=fb}}
artLoad();artCss();
