/* Combat : rendu en VUE DU DESSUS (phase 4.1, prototype graphique).
   Ce fichier ne contient AUCUNE règle de jeu : il lit l'état du vrai combat (C : unités, obstacles, cases atteignables, sort choisi, effets...) et le dessine. Il n'écrit dans C que des repères d'affichage (u.tx, u.ty, u.tr, u.ta, u.tp : position et taille du jeton à l'écran).
   Il n'est actif que si C.td est vrai : réglage RENDU « combat » (?rendu=combat dans l'adresse, ou RENDU.set('combat',true)) ET ce fichier chargé, voir tdOn() dans grid.js. Sinon l'ancien rendu isométrique (combat-scene.js + combat-render.js) travaille seul, exactement comme avant.
   Rien n'est dessiné deux fois : cdraw() (combat-render.js) renvoie ici dès le début quand C.td est vrai ; cfit() (combat-ui.js) appelle tdFit() ; les touchers passent par tdCell / tdUnitAt / tdHeroAt.

   GÉOMÉTRIE. Plateau carré de G × G cases de TD.cs pixels, dont le coin haut-gauche est (TD.x0, TD.y0), entouré d'un cadre de bois (TDF px) posé sur une table.
   - tdCenter(x, y) : centre de la case (x, y) à l'écran. tdCell(mx, my) : case touchée par le point écran (mx, my) (peut sortir du plateau : x ou y < 0 ou >= G). Les deux sont exactement inverses l'une de l'autre.
   - tdPj(x, y) : même convention que pj() isométrique (grid.js) = POINT HAUT de la case, ici le milieu du bord haut ; le centre est donc à (x, y + th/2) avec th = tw = TD.cs. C'est ce qui laisse fonctionner tels quels les effets de combat-render.js (impacts, projectiles, anneaux, poussières, chiffres flottants...).
   - Les positions « visuelles » u.vx / u.vy (glissement entre deux cases, calculé par cmv) sont des cases décimales : tdPj / tdCenter les acceptent.

   DESSIN. tdScene() prépare UNE FOIS par combat (et à chaque redimensionnement) un canvas de fond C.bg : table, cadre, sol (bruit lent, détails propres au biome), grille, obstacles, lumière. Par image, tdDraw() ne fait que : fond, surbrillances des cases, jetons des unités, jauges, effets existants (cfxl, cptl, caml, cftx, cban : inchangés).
   Aucun Math.random() n'est appelé par ce fichier hors des deux endroits où l'ancien rendu le faisait déjà (graine C.seed et particules d'ambiance de la scène, secousse d'écran) : le hasard du combat n'est pas perturbé par le choix du rendu.
   Les jetons (figurines) : socle rond biseauté dont l'anneau porte la couleur du camp (or : héros ; couleur de la créature : ennemis), portrait recadré dans le médaillon (mêmes images que le reste du jeu : data/sprites.js), emoji ou flamme dessinée si une créature n'a pas d'image. Ils tiennent dans leur case : aucun sprite ne dépasse sur les cases voisines. */
const TDM=6,TDF=8,TDTOP=76,TDBOT=10;   /* marge canvas → cadre ; épaisseur du cadre ; place réservée en haut (fiche d'info #cin, comme l'ancien rendu) et en bas */
let TD={cs:0,x0:0,y0:0,bw:0,fw:TDF,tok:new Map(),fire:[],pp:[],spl:null};

/* ── Géométrie plateau ⇄ écran ─────────────────────────────────────────────────────────────────────────────────── */
const tdPj=(x,y)=>[TD.x0+(x+.5)*TD.cs,TD.y0+y*TD.cs];
const tdCenter=(x,y)=>[TD.x0+(x+.5)*TD.cs,TD.y0+(y+.5)*TD.cs];
const tdCell=(mx,my)=>[Math.floor((mx-TD.x0)/TD.cs),Math.floor((my-TD.y0)/TD.cs)];
const tdHeroAt=(mx,my)=>{const[x,y]=tdCell(mx,my);return x==C.pl.x&&y==C.pl.y};
const tdUnitAt=(mx,my)=>{const[x,y]=tdCell(mx,my);return C.en.find(e=>e.hp>0&&e.x==x&&e.y==y)||null};

/* Mise en page : la plus grande case qui tient dans la largeur ET dans la hauteur (moins la place de la fiche d'info en haut), multiple de 0,5 px pour que les traits de grille restent nets, plateau centré.
   Si l'écran est très bas (paysage), la place réservée en haut diminue plutôt que de rapetisser les cases sous 34 px. tw = th = cs : les effets de l'ancien rendu s'en servent comme taille de case. */
function tdFit(){const W=CBT.W,H=CBT.H,land=typeof matchMedia=='function'&&matchMedia('(orientation:landscape) and (max-height:520px)').matches,fit=t=>Math.min((W-2*(TDM+TDF))/G,(H-t-TDBOT-2*TDF)/G),r2=v=>Math.round(v*2)/2;let top=land?8:TDTOP,cs=fit(top);
if(cs<34&&!land){top=Math.max(12,Math.round(top-(34-cs)*G));cs=Math.max(20,fit(top))}
if(land)cs=Math.max(28,cs);
cs=Math.floor(cs*2)/2;const bw=cs*G;
TD={cs,x0:r2((W-bw)/2),y0:r2(top+(H-top-TDBOT-bw)/2),bw,fw:TDF,tok:new Map(),fire:[],pp:[],spl:null};tw=th=cs;ox=TD.x0;oy=TD.y0;tdScene()}

/* ── Hasard stable (jamais Math.random) : bruit de valeur et générateur à graine ───────────────────────────────── */
const tdHash=(i,j,s)=>{let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(s|0,1103515245)|0;h=Math.imul(h^h>>>13,1274126177);h^=h>>>16;return(h>>>0)/4294967296};
const tdNoise=s=>(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return tdHash(i,j,s)*(1-a)*(1-b)+tdHash(i+1,j,s)*a*(1-b)+tdHash(i,j+1,s)*(1-a)*b+tdHash(i+1,j+1,s)*a*b};
const tdRng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const tdMix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

/* ── Palettes par biome (sol : deux teintes entre lesquelles joue le bruit ; cendre : voile pâle ; terre : chemins) ─────────────────────────────── */
const TDB={
c:{lo:[86,108,66],hi:[140,162,98],ash:[196,190,164],ashA:.30,dirt:['#b09a6a','#80633f']},
v:{lo:[98,80,54],hi:[146,118,76],ash:[180,170,152],ashA:.30,dirt:['#927b52','#654e32']},
f:{lo:[22,44,30],hi:[54,86,54],ash:[120,140,110],ashA:.12,dirt:['#6a5236','#4a3826']},
m:{lo:[60,64,82],hi:[110,116,140],ash:[200,210,230],ashA:.26,dirt:['#8a8478','#5e5a52']},
d:{lo:[56,52,52],hi:[98,92,86],ash:[34,30,36],ashA:.32,dirt:['#6e6458','#4a4238']}};

/* ── Table, cadre, grille, lumière ──────────────────────────────────────────────────────────────────────────────── */
function tdTable(z,W,H,q){const g=z.createLinearGradient(0,0,0,H);g.addColorStop(0,'#d7c49b');g.addColorStop(.48,'#c9b183');g.addColorStop(1,'#b59a6b');z.fillStyle=g;z.fillRect(0,0,W,H);
/* fibres de papier, mouchetures et usure : texture dessinée une seule fois dans le fond statique */
z.lineWidth=1;for(let i=0;i<150;i++){const y=q()*H,x=q()*W,l=W*(.04+q()*.22);z.strokeStyle=q()>.55?'rgba(255,247,218,'+(.08+q()*.1)+')':'rgba(89,61,31,'+(.035+q()*.055)+')';z.beginPath();z.moveTo(x,y);z.quadraticCurveTo(x+l*.5,y+(q()-.5)*3,x+l,y+(q()-.5)*2);z.stroke()}
for(let i=0;i<260;i++){const x=q()*W,y=q()*H,r=.25+q()*1.25;z.fillStyle=q()>.5?'rgba(255,248,220,.2)':'rgba(82,58,32,.12)';z.beginPath();z.ellipse(x,y,r*1.7,r,q()*.5,0,7);z.fill()}
const edge=z.createRadialGradient(W/2,H/2,Math.min(W,H)*.22,W/2,H/2,Math.max(W,H)*.72);edge.addColorStop(0,'rgba(255,247,218,0)');edge.addColorStop(1,'rgba(67,45,24,.25)');z.fillStyle=edge;z.fillRect(0,0,W,H)}
/* ombre portée du cadre sur la table : dessinée avant le sol, qui la recouvre à l'intérieur */
function tdFrameShadow(z){const{x0,y0,bw,fw}=TD;z.save();z.shadowColor='rgba(0,0,0,.6)';z.shadowBlur=14;z.shadowOffsetY=4;z.fillStyle='#000';z.fillRect(x0-fw,y0-fw,bw+2*fw,bw+2*fw);z.restore()}
function tdFrame(z){const{x0,y0,bw,fw}=TD,X=x0-fw,Y=y0-fw,S=bw+2*fw,q=tdRng(77),ring=()=>{z.beginPath();z.rect(X,Y,S,S);z.rect(x0,y0,bw,bw)};
let g=z.createLinearGradient(X,Y,X+S,Y+S);g.addColorStop(0,'#76583a');g.addColorStop(.42,'#513a27');g.addColorStop(1,'#34251a');z.fillStyle=g;ring();z.fill('evenodd');
z.save();ring();z.clip('evenodd');z.lineWidth=1;   /* veinures du bois : traits fins dans les quatre bandeaux */
for(let i=0;i<26;i++){const t=q(),c=q()>.5?'255,224,170':'0,0,0';z.strokeStyle='rgba('+c+','+(.05+q()*.08)+')';z.beginPath();z.moveTo(X,Y+t*fw);z.lineTo(X+S,Y+t*fw+(q()-.5)*2);z.moveTo(X,Y+S-t*fw);z.lineTo(X+S,Y+S-t*fw+(q()-.5)*2);z.moveTo(X+t*fw,Y);z.lineTo(X+t*fw+(q()-.5)*2,Y+S);z.moveTo(X+S-t*fw,Y);z.lineTo(X+S-t*fw+(q()-.5)*2,Y+S);z.stroke()}
z.restore();
z.strokeStyle='#21150e';z.lineWidth=1;z.strokeRect(X+.5,Y+.5,S-1,S-1);z.strokeStyle='rgba(246,219,168,.32)';z.beginPath();z.moveTo(X+1.5,Y+S-1.5);z.lineTo(X+1.5,Y+1.5);z.lineTo(X+S-1.5,Y+1.5);z.stroke();
z.strokeStyle='rgba(0,0,0,.42)';z.strokeRect(x0-1.5,y0-1.5,bw+3,bw+3);z.strokeStyle='rgba(197,157,99,.8)';z.strokeRect(x0-.5,y0-.5,bw+1,bw+1);
[[X,Y,1,1],[X+S,Y,-1,1],[X,Y+S,1,-1],[X+S,Y+S,-1,-1]].forEach(([a,b,sx,sy])=>{const L=14,T=4;z.beginPath();z.moveTo(a,b);z.lineTo(a+sx*L,b);z.lineTo(a+sx*L,b+sy*T);z.lineTo(a+sx*T,b+sy*T);z.lineTo(a+sx*T,b+sy*L);z.lineTo(a,b+sy*L);z.closePath();z.fillStyle='rgba(208,177,128,.72)';z.fill();z.strokeStyle='rgba(48,31,17,.75)';z.stroke()})}
function tdGrid(z){const{x0,y0,cs,bw}=TD;z.save();z.lineWidth=1;
z.strokeStyle='rgba(12,9,6,.36)';z.beginPath();for(let i=1;i<G;i++){z.moveTo(x0+i*cs,y0);z.lineTo(x0+i*cs,y0+bw);z.moveTo(x0,y0+i*cs);z.lineTo(x0+bw,y0+i*cs)}z.stroke();
z.strokeStyle='rgba(255,246,214,.10)';z.beginPath();for(let i=1;i<G;i++){z.moveTo(x0+i*cs+1,y0);z.lineTo(x0+i*cs+1,y0+bw);z.moveTo(x0,y0+i*cs+1);z.lineTo(x0+bw,y0+i*cs+1)}z.stroke();z.restore()}
function tdLight(z){const{x0,y0,bw}=TD;let g=z.createLinearGradient(x0,y0,x0+bw,y0+bw);g.addColorStop(0,'rgba(255,238,200,.11)');g.addColorStop(.5,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(8,4,10,.24)');z.fillStyle=g;z.fillRect(x0,y0,bw,bw);
g=z.createRadialGradient(x0+bw/2,y0+bw/2,bw*.4,x0+bw/2,y0+bw/2,bw*.8);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(6,3,8,.22)');z.fillStyle=g;z.fillRect(x0,y0,bw,bw);
[[x0,y0,0,1,bw,11],[x0,y0+bw-11,0,-1,bw,11],[x0,y0,1,0,11,bw],[x0+bw-11,y0,-1,0,11,bw]].forEach(([a,b,dx,dy,w,h])=>{const e=dx?(dx>0?a:a+w):a,f=dy?(dy>0?b:b+h):b,t=z.createLinearGradient(dx?e:0,dy?f:0,dx?e+dx*11:0,dy?f+dy*11:0);t.addColorStop(0,'rgba(0,0,0,.38)');t.addColorStop(1,'rgba(0,0,0,0)');z.fillStyle=t;z.fillRect(a,b,w,h)})}   /* ombre du cadre sur le bord du plateau */

/* ── Sol : bruit lent calculé à demi-résolution puis agrandi (pas de carreaux visibles), voile de cendre ───────────────────────────────────────── */
function tdGround(z,pal){const{x0,y0,bw}=TD,d=CBT.d,nw=Math.max(16,Math.ceil(bw*d/2)),sd=Math.floor(C.seed*97)+5,n1=tdNoise(sd),n2=tdNoise(sd+31),tex=document.createElement('canvas');tex.width=tex.height=nw;
const t=tex.getContext('2d'),im=t.createImageData(nw,nw),D=im.data,lo=pal.lo,hi=pal.hi,as=pal.ash;
for(let j=0;j<nw;j++)for(let i=0;i<nw;i++){const u=i/nw*G,v=j/nw*G;let a=.58*n1(u*.5,v*.5)+.30*n1(u*1.6+9,v*1.6+4)+.12*n1(u*5.2+2,v*5.2+8);a=Math.max(0,Math.min(1,(a-.5)*1.9+.5));
const b=Math.max(0,Math.min(1,(n2(u*.7+30,v*.7+20)-.5)*4+.5))*pal.ashA,g=(tdHash(i,j,sd)-.5)*7,o=(j*nw+i)*4;
for(let k=0;k<3;k++){const c=lo[k]+(hi[k]-lo[k])*a,e=c+(as[k]-c)*b;D[o+k]=Math.max(0,Math.min(255,e+g))}D[o+3]=255}
t.putImageData(im,0,0);z.imageSmoothingEnabled=true;z.drawImage(tex,x0,y0,bw,bw)}

/* Petits outils de détail : point au hasard sur le plateau, taches, brins d'herbe, cailloux, chemin de terre. */
const tdAt=q=>[TD.x0+q()*TD.bw,TD.y0+q()*TD.bw];
const tdFar=(x,y,r)=>TD.pp.every(([a,b])=>Math.hypot(a-x,b-y)>r);   /* loin du chemin (TD.pp = points échantillonnés du chemin) */
function tdBlobs(z,q,n,col,s0,s1){const cs=TD.cs;z.fillStyle=col;for(let i=0;i<n;i++){const[x,y]=tdAt(q),r=cs*(s0+(s1-s0)*q());z.beginPath();z.ellipse(x,y,r,r*(.5+.4*q()),q()*3.14,0,7);z.fill()}}
function tdSpecks(z,q,n,col,r0,r1){z.fillStyle=col;for(let i=0;i<n;i++){const[x,y]=tdAt(q);z.beginPath();z.arc(x,y,r0+(r1-r0)*q(),0,7);z.fill()}}
function tdTufts(z,q,n,cols,len){cols.forEach(([col,lw])=>{z.strokeStyle=col;z.lineWidth=lw;z.lineCap='round';z.beginPath();for(let i=0;i<n/cols.length;i++){const[x,y]=tdAt(q);if(!tdFar(x,y,TD.cs*.5))continue;const l=len*(.7+q()*.6),k=2+(q()>.5?1:0);for(let b=0;b<k;b++){const dx=(b-(k-1)/2)*l*.34+(q()-.5)*l*.1;z.moveTo(x,y);z.quadraticCurveTo(x+dx*.4,y-l*.55,x+dx,y-l)}}z.stroke()});z.lineCap='butt'}
function tdPebbles(z,q,n,col){const cs=TD.cs;for(let i=0;i<n;i++){const[x,y]=tdAt(q),r=cs*(.03+.05*q());z.fillStyle='rgba(0,0,0,.28)';z.beginPath();z.ellipse(x+r*.4,y+r*.5,r*1.2,r*.8,0,0,7);z.fill();z.fillStyle=col;z.beginPath();z.ellipse(x,y,r*1.2,r*.85,q()*3,0,7);z.fill();z.fillStyle='rgba(255,255,255,.32)';z.beginPath();z.ellipse(x-r*.3,y-r*.3,r*.5,r*.3,0,0,7);z.fill()}}
/* chemin de terre : courbe de Bézier qui traverse le plateau (horizontal, diagonal ou vertical selon la graine), bords irréguliers, ornières, cailloux. Purement décoratif : aucune règle ne dépend d'une case de chemin. */
function tdPath(z,q,pal,wd){const{x0,y0,cs,bw}=TD,m=q(),r=()=>.2+.6*q(),P=(u,v)=>[x0+u*bw,y0+v*bw],
pts=m<.34?[P(-.6,r()),P(.33,r()),P(.66,r()),P(1.6,r())]:m<.67?[P(-.6,.85+.3*q()),P(.3,.5+.3*q()),P(.6,.1+.4*q()),P(1.6,-.1-.3*q())]:[P(r(),-.6),P(r(),.33),P(r(),.66),P(r(),1.6)],
bez=t=>{const u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,e=t*t*t;return[a*pts[0][0]+b*pts[1][0]+c*pts[2][0]+e*pts[3][0],a*pts[0][1]+b*pts[1][1]+c*pts[2][1]+e*pts[3][1]]},
pth=()=>{z.beginPath();z.moveTo(...pts[0]);z.bezierCurveTo(...pts[1],...pts[2],...pts[3])};
TD.pp=[];for(let i=0;i<=40;i++){const[a,b]=bez(i/40);TD.pp.push([a,b])}TD.pp=TD.pp.filter(([a,b])=>a>x0-cs&&a<x0+bw+cs&&b>y0-cs&&b<y0+bw+cs);
z.save();z.beginPath();z.rect(x0,y0,bw,bw);z.clip();z.lineCap=z.lineJoin='round';
pth();z.strokeStyle='rgba(40,28,14,.30)';z.lineWidth=wd*cs*1.14;z.stroke();pth();z.strokeStyle=pal.dirt[0];z.lineWidth=wd*cs;z.stroke();pth();z.strokeStyle='rgba(255,236,190,.10)';z.lineWidth=wd*cs*.55;z.stroke();
for(const s of[-1,1]){z.beginPath();for(let i=0;i<=40;i++){const t=i/40,[a,b]=bez(t),[a2,b2]=bez(Math.min(1,t+.01)),dx=a2-a,dy=b2-b,l=Math.hypot(dx,dy)||1,u=-dy/l*s*wd*cs*.22,v=dx/l*s*wd*cs*.22;i?z.lineTo(a+u,b+v):z.moveTo(a+u,b+v)}z.strokeStyle='rgba(50,34,16,.32)';z.lineWidth=1.5;z.stroke()}
for(let i=0;i<90;i++){const t=q(),[a,b]=bez(t),[a2,b2]=bez(Math.min(1,t+.01)),dx=a2-a,dy=b2-b,l=Math.hypot(dx,dy)||1,s=q()>.5?1:-1,o=wd*cs*(.5+.06*q()),rr=cs*(.04+.08*q());z.fillStyle=i%3?pal.dirt[0]:pal.dirt[1];z.beginPath();z.ellipse(a-dy/l*s*o,b+dx/l*s*o,rr,rr*.7,q()*3,0,7);z.fill()}
for(let i=0;i<22;i++){const[a,b]=bez(q()),r=cs*(.02+.035*q());z.fillStyle=i%2?'rgba(60,44,28,.5)':'rgba(220,206,176,.55)';z.beginPath();z.arc(a+(q()-.5)*wd*cs*.7,b+(q()-.5)*wd*cs*.7,r,0,7);z.fill()}
z.restore()}

/* ── Détails propres à chaque biome (champs, village, forêt, montagne, donjon) ───────────────────────────────────────────────────── */
const TDG={
c(z,pal,q){const cs=TD.cs;tdBlobs(z,q,30,'rgba(204,198,172,.07)',.4,1.1);tdPath(z,q,pal,.82);
tdTufts(z,q,170,[['rgba(30,48,24,.8)',1.2],['rgba(176,198,112,.6)',1.1],['rgba(216,186,98,.55)',1]],cs*.2);tdPebbles(z,q,10,'#a8a496');tdSpecks(z,q,16,'rgba(244,236,206,.85)',1,1.6);tdSpecks(z,q,7,'rgba(206,64,52,.85)',1.2,1.8)},
v(z,pal,q){const{x0,y0,cs,bw}=TD;tdBlobs(z,q,26,'rgba(190,178,156,.08)',.4,1.0);tdPath(z,q,pal,.7);
const px=x0+bw*(.3+.4*q()),py=y0+bw*(.3+.4*q()),ax=cs*1.5,ay=cs*1.05;   /* placette pavée : pierres arrondies dans une ellipse irrégulière */
for(let i=0;i<150;i++){const a=q()*6.283,k=Math.sqrt(q()),x=px+Math.cos(a)*ax*k*(.9+.2*q()),y=py+Math.sin(a)*ay*k*(.9+.2*q()),r=cs*(.07+.04*q());if(x<x0+r||y<y0+r||x>x0+bw-r||y>y0+bw-r)continue;
z.fillStyle='rgba(30,22,16,.4)';z.beginPath();z.ellipse(x+1,y+1.5,r*1.2,r*.9,0,0,7);z.fill();z.fillStyle=i%3?'#8c8574':'#7b7566';z.beginPath();z.ellipse(x,y,r*1.15,r*.88,q()*.6,0,7);z.fill();z.fillStyle='rgba(255,255,255,.2)';z.beginPath();z.ellipse(x-r*.3,y-r*.3,r*.5,r*.3,0,0,7);z.fill()}
z.strokeStyle='rgba(218,184,96,.6)';z.lineWidth=1;z.beginPath();for(let i=0;i<70;i++){const[x,y]=tdAt(q),a=q()*3.14,l=cs*(.08+.1*q());z.moveTo(x,y);z.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}z.stroke();tdPebbles(z,q,8,'#9a9588')},
f(z,pal,q){const cs=TD.cs;tdBlobs(z,q,34,'rgba(54,104,56,.20)',.35,.9);tdPath(z,q,pal,.42);
for(let i=0;i<220;i++){const[x,y]=tdAt(q);z.fillStyle=['rgba(168,98,40,.75)','rgba(120,76,36,.75)','rgba(196,150,60,.7)'][i%3];z.beginPath();z.ellipse(x,y,1.6,.9,q()*3,0,7);z.fill()}   /* feuilles mortes */
z.strokeStyle='rgba(28,62,34,.9)';z.lineWidth=1.2;z.lineCap='round';z.beginPath();for(let i=0;i<16;i++){const[x,y]=tdAt(q),n=5+(q()*3|0),l=cs*(.12+.08*q());for(let b=0;b<n;b++){const a=b/n*6.283+q()*.4;z.moveTo(x,y);z.quadraticCurveTo(x+Math.cos(a)*l*.6,y+Math.sin(a)*l*.6-1,x+Math.cos(a)*l,y+Math.sin(a)*l)}}z.stroke();z.lineCap='butt';
tdTufts(z,q,90,[['rgba(14,32,20,.8)',1.2],['rgba(110,150,90,.55)',1.1]],cs*.18);tdPebbles(z,q,7,'#7d857a');
for(let i=0;i<5;i++){const[x,y]=tdAt(q);let g=z.createRadialGradient(x,y,0,x,y,cs*.2);g.addColorStop(0,'rgba(110,240,200,.30)');g.addColorStop(1,'rgba(110,240,200,0)');z.fillStyle=g;z.beginPath();z.arc(x,y,cs*.2,0,7);z.fill();z.fillStyle='#b9f6df';z.beginPath();z.arc(x,y,1.5,0,7);z.fill()}},
m(z,pal,q){const cs=TD.cs;z.lineCap='round';z.lineJoin='round';z.strokeStyle='rgba(18,18,28,.45)';z.lineWidth=1.2;z.beginPath();   /* fissures de la roche */
for(let i=0;i<14;i++){let[x,y]=tdAt(q);z.moveTo(x,y);for(let s=0;s<4;s++){x+=(q()-.4)*cs*.35;y+=(q()-.5)*cs*.35;z.lineTo(x,y)}}z.stroke();
for(let i=0;i<8;i++){const[x,y]=tdAt(q),r=cs*(.22+.34*q()),n=8,P=[],Q=[];for(let k=0;k<n;k++){const a=k/n*6.283+q()*.4,rr=r*(.7+.5*q());P.push([x+Math.cos(a)*rr*1.25,y+Math.sin(a)*rr*.8]);Q.push([P[k][0]+1.6,P[k][1]+2.2])}tdPoly(z,Q,'rgba(92,110,150,.45)');tdPoly(z,P,'rgba(240,245,255,.92)','rgba(150,168,204,.55)')}   /* congères : plaques de neige à bords nets, légèrement ombrées */
tdPebbles(z,q,12,'#8d8f9c');z.strokeStyle='rgba(190,226,255,.55)';z.lineWidth=1;z.beginPath();for(let i=0;i<14;i++){const[x,y]=tdAt(q);z.moveTo(x,y);z.lineTo(x+cs*.1,y-cs*.03)}z.stroke();z.lineCap='butt'},
d(z,pal,q){const{x0,y0,cs}=TD;z.save();z.beginPath();z.rect(x0,y0,TD.bw,TD.bw);z.clip();   /* dalles posées en quinconce : les joints ne suivent pas la grille */
for(let r=0;r<G;r++){const off=(r%2?.5:0)+(q()-.5)*.1;for(let c=-1;c<=G;c++){const x=x0+(c+off)*cs,y=y0+r*cs,t=q();z.fillStyle=t>.5?'rgba(255,240,214,'+(t-.5)*.14+')':'rgba(0,0,0,'+(.5-t)*.2+')';z.fillRect(x,y,cs,cs)}}
z.strokeStyle='rgba(10,8,8,.5)';z.lineWidth=1.3;z.beginPath();for(let r=0;r<G;r++){const off=(r%2?.5:0);z.moveTo(x0,y0+r*cs);z.lineTo(x0+TD.bw,y0+r*cs);for(let c=-1;c<=G;c++){const x=x0+(c+off)*cs;z.moveTo(x,y0+r*cs);z.lineTo(x,y0+(r+1)*cs)}}z.stroke();z.restore();
tdBlobs(z,q,6,'rgba(20,16,20,.16)',.25,.6);tdBlobs(z,q,6,'rgba(70,104,60,.16)',.2,.5);
z.strokeStyle='rgba(8,6,8,.6)';z.lineWidth=1.2;z.beginPath();for(let i=0;i<12;i++){let[x,y]=tdAt(q);z.moveTo(x,y);for(let s=0;s<4;s++){x+=(q()-.5)*cs*.4;y+=(q()-.5)*cs*.4;z.lineTo(x,y)}}z.stroke();tdPebbles(z,q,12,'#7c756c')}};

/* ── Obstacles vus du dessus : un dessin par type (même variante que l'ancien rendu : C.ob = cases → 0, 1 ou 2), tous dans leur case ───────────────────────────────── */
function tdShadow(z,x,y,rx,ry){z.save();z.translate(x+rx*.14,y+ry*.2);z.scale(1,ry/rx);const g=z.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,'rgba(0,0,0,.45)');g.addColorStop(.7,'rgba(0,0,0,.26)');g.addColorStop(1,'rgba(0,0,0,0)');z.fillStyle=g;z.beginPath();z.arc(0,0,rx,0,7);z.fill();z.restore()}
function tdLit(z,x,y,r,a){const g=z.createRadialGradient(x-r*.35,y-r*.4,0,x-r*.35,y-r*.4,r*1.2);g.addColorStop(0,'rgba(255,248,220,'+a+')');g.addColorStop(1,'rgba(255,248,220,0)');z.fillStyle=g;z.beginPath();z.arc(x,y,r,0,7);z.fill()}
function tdPoly(z,P,fill,stroke){z.beginPath();P.forEach(([a,b],i)=>i?z.lineTo(a,b):z.moveTo(a,b));z.closePath();if(fill){z.fillStyle=fill;z.fill()}if(stroke){z.strokeStyle=stroke;z.lineWidth=1;z.lineJoin='round';z.stroke()}}
function tdRockShape(x,y,R,n,q){const P=[];for(let i=0;i<n;i++){const a=i/n*6.283+q()*.35;P.push([x+Math.cos(a)*R*(.78+.3*q()),y+Math.sin(a)*R*(.78+.3*q())])}return P}
/* rocher à facettes : chaque face est éclairée selon son orientation (lumière en haut à gauche) ; snow = calotte de neige ; glow = fissure luisante (menhir) */
function tdRock(z,x,y,R,q,snow,glow,dark){const P=tdRockShape(x,y,R,9,q),top=[x-R*.12,y-R*.15],n=P.length;
P.forEach((p,i)=>{const o=P[(i+1)%n],am=Math.atan2((p[1]+o[1])/2-y,(p[0]+o[0])/2-x),l=Math.cos(am-Math.PI*1.25)*.5+.5,c=tdMix(dark||[58,62,70],[150,156,160],l);tdPoly(z,[top,p,o],'rgb('+c.map(Math.round)+')')});
tdPoly(z,P,null,'rgba(10,10,14,.75)');z.strokeStyle='rgba(10,10,14,.35)';z.lineWidth=1;z.beginPath();P.forEach(p=>{z.moveTo(top[0],top[1]);z.lineTo(p[0],p[1])});z.stroke();
if(snow){const S=tdRockShape(x-R*.12,y-R*.15,R*.5,7,q);tdPoly(z,S,'rgba(246,249,255,.95)','rgba(150,166,196,.7)')}
if(glow){z.strokeStyle='rgba(255,150,60,.9)';z.lineWidth=1.8;z.lineCap='round';z.beginPath();z.moveTo(x-R*.5,y+R*.35);z.lineTo(x-R*.1,y+R*.05);z.lineTo(x+R*.15,y+R*.2);z.lineTo(x+R*.5,y-R*.3);z.stroke();z.lineCap='butt'}}
function tdPine(z,x,y,s,q){tdShadow(z,x,y,s*.44,s*.42);const R=s*.47,rot=q()*6.28;
[['#173a22',1,9],['#215230',.78,9],['#2c6a3c',.56,8],['#3b8048',.34,7]].forEach(([c,k,n],L)=>{z.beginPath();for(let i=0;i<n*2;i++){const a=rot+L*.35+i/(n*2)*6.283,r=R*k*(i%2?.62:1)*(.93+q()*.14);z.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}z.closePath();z.fillStyle=c;z.fill();if(!L){z.strokeStyle='rgba(8,20,10,.7)';z.lineWidth=1;z.stroke()}});
tdLit(z,x,y,R*.9,.16);z.fillStyle='#4a3524';z.beginPath();z.arc(x,y,s*.04,0,7);z.fill()}
function tdDead(z,x,y,s,q){tdShadow(z,x,y,s*.4,s*.38);z.lineCap='round';z.lineJoin='round';const arms=[];
const br=(a,b,ang,l,w,dp)=>{const e=[a+Math.cos(ang)*l,b+Math.sin(ang)*l];arms.push([a,b,e[0],e[1],w]);if(dp>0){br(e[0],e[1],ang-.55-q()*.3,l*.66,w*.66,dp-1);br(e[0],e[1],ang+.5+q()*.3,l*.62,w*.66,dp-1)}};
const r0=q()*6.28;for(let i=0;i<6;i++)br(x,y,r0+i/6*6.283+(q()-.5)*.5,s*.2,s*.075,2);
[[1,'rgba(0,0,0,.28)',s*.05,s*.07],[0,'#4a3b2e',0,0]].forEach(([_,col,dx,dy])=>{arms.forEach(([a,b,c,d,w])=>{z.strokeStyle=col;z.lineWidth=Math.max(1,w);z.beginPath();z.moveTo(a+dx,b+dy);z.lineTo(c+dx,d+dy);z.stroke()})});
z.strokeStyle='rgba(190,170,140,.35)';z.lineWidth=.8;z.beginPath();arms.forEach(([a,b,c,d,w])=>{if(w>1.5){z.moveTo(a-.8,b-.8);z.lineTo(c-.8,d-.8)}});z.stroke();
z.fillStyle='#3a2d22';z.beginPath();z.arc(x,y,s*.09,0,7);z.fill();z.fillStyle='rgba(255,230,190,.18)';z.beginPath();z.arc(x-s*.025,y-s*.025,s*.05,0,7);z.fill();z.lineCap='butt'}
function tdMenhir(z,x,y,s,q){tdShadow(z,x,y,s*.42,s*.36);tdRock(z,x,y,s*.34,q,false,true,[52,58,62]);z.fillStyle='rgba(67,107,58,.85)';z.beginPath();z.ellipse(x-s*.15,y-s*.12,s*.11,s*.06,-.4,0,7);z.fill();z.beginPath();z.ellipse(x+s*.1,y+s*.2,s*.08,s*.045,.3,0,7);z.fill()}
function tdPeak(z,x,y,s,q){tdShadow(z,x,y,s*.46,s*.42);const n=8,R=s*.46,P=[];for(let i=0;i<n;i++){const a=i/n*6.283+q()*.3;P.push([x+Math.cos(a)*R*(.8+q()*.25),y+Math.sin(a)*R*(.8+q()*.25)])}
const top=[x-s*.04,y-s*.06];P.forEach((p,i)=>{const o=P[(i+1)%n],am=Math.atan2((p[1]+o[1])/2-y,(p[0]+o[0])/2-x),l=Math.cos(am-Math.PI*1.25)*.5+.5,c=tdMix([52,54,68],[168,172,190],l);tdPoly(z,[top,p,o],'rgb('+c.map(Math.round)+')')});
tdPoly(z,P,null,'rgba(8,8,14,.8)');z.strokeStyle='rgba(8,8,14,.4)';z.beginPath();P.forEach(p=>{z.moveTo(top[0],top[1]);z.lineTo(p[0],p[1])});z.stroke();
const S=[];for(let i=0;i<8;i++){const a=i/8*6.283+.2;S.push([top[0]+Math.cos(a)*s*(i%2?.12:.2),top[1]+Math.sin(a)*s*(i%2?.12:.2)])}tdPoly(z,S,'rgba(248,250,255,.96)','rgba(140,156,190,.7)')}
function tdRocks(z,x,y,s,q){tdShadow(z,x,y,s*.46,s*.4);tdRock(z,x-s*.14,y-s*.08,s*.27,q,true);tdRock(z,x+s*.16,y+s*.12,s*.2,q,true);tdRock(z,x+s*.12,y-s*.22,s*.12,q,false)}
function tdIce(z,x,y,s,q){tdShadow(z,x,y,s*.42,s*.38);let g=z.createRadialGradient(x,y,0,x,y,s*.5);g.addColorStop(0,'rgba(150,220,255,.35)');g.addColorStop(1,'rgba(150,220,255,0)');z.fillStyle=g;z.beginPath();z.arc(x,y,s*.5,0,7);z.fill();
const L=[[-.5,.95],[2.5,.8],[.9,1],[-2.3,.7],[1.8,.6]];L.forEach(([a,k],i)=>{const len=s*.3*k,w=s*.09*k,ca=Math.cos(a),sa=Math.sin(a),px=x+ca*s*.06,py=y+sa*s*.06,P=[[px+ca*len,py+sa*len],[px-sa*w+ca*len*.6,py+ca*w+sa*len*.6],[px-sa*w,py+ca*w],[px+sa*w,py-ca*w],[px+sa*w+ca*len*.6,py-ca*w+sa*len*.6]];
tdPoly(z,P,i%2?'#9edcf6':'#bfeaff','rgba(40,90,130,.8)');tdPoly(z,[P[0],P[1],P[2],[px,py]],'rgba(255,255,255,.45)')})}
function tdBarrel(z,x,y,s,q){tdShadow(z,x,y,s*.38,s*.36);const R=s*.33;z.fillStyle='#5b3d22';z.beginPath();z.arc(x,y,R,0,7);z.fill();z.fillStyle='#8a6338';z.beginPath();z.arc(x,y,R*.9,0,7);z.fill();
z.save();z.beginPath();z.arc(x,y,R*.9,0,7);z.clip();z.strokeStyle='rgba(60,38,18,.7)';z.lineWidth=1;z.beginPath();for(let i=-2;i<=2;i++){z.moveTo(x+i*R*.36,y-R);z.lineTo(x+i*R*.36,y+R)}z.stroke();z.restore();
z.strokeStyle='#2a2220';z.lineWidth=Math.max(1.6,s*.05);z.beginPath();z.arc(x,y,R*.97,0,7);z.stroke();z.lineWidth=1;z.strokeStyle='rgba(42,34,32,.8)';z.beginPath();z.arc(x,y,R*.66,0,7);z.stroke();tdLit(z,x,y,R,.22)}
function tdBell(z,x,y,s,q){tdShadow(z,x,y,s*.44,s*.34);z.save();z.translate(x,y);z.rotate(-.5);const L=s*.52,W0=s*.25,W1=s*.11;   /* cloche couchée : cône évasé, bouche sombre, couronne */
const g=z.createLinearGradient(0,-W0,0,W0);g.addColorStop(0,'#9ab27a');g.addColorStop(.5,'#6f8a5a');g.addColorStop(1,'#3e5232');tdPoly(z,[[-L*.5,-W1],[L*.5,-W0],[L*.5,W0],[-L*.5,W1]],g,'rgba(20,24,12,.85)');
z.fillStyle='#24180c';z.beginPath();z.ellipse(L*.5,0,W0*.32,W0,0,0,7);z.fill();z.strokeStyle='#c9a24a';z.lineWidth=1.6;z.stroke();
z.strokeStyle='rgba(30,40,18,.55)';z.lineWidth=1;z.beginPath();z.moveTo(L*.12,-W0*.8);z.lineTo(L*.12,W0*.8);z.moveTo(-L*.2,-W1*1.1);z.lineTo(-L*.2,W1*1.1);z.stroke();
z.fillStyle='#8a6a2a';z.beginPath();z.arc(-L*.5,0,W1*.8,0,7);z.fill();z.fillStyle='rgba(255,255,230,.25)';z.beginPath();z.ellipse(-L*.05,-W0*.45,L*.3,W0*.16,0,0,7);z.fill();z.restore()}
function tdRuin(z,x,y,s,q){tdShadow(z,x,y,s*.46,s*.4);const B=[[-.27,-.14,.4,.22,-.08],[.08,-.16,.3,.2,.05],[.22,.06,.22,.34,.0],[-.28,.14,.26,.18,.1],[-.02,.12,.2,.14,-.12]];
B.forEach(([u,v,w,h,a])=>{z.save();z.translate(x+u*s,y+v*s);z.rotate(a);const W=w*s,H=h*s;z.fillStyle='#8a8f88';z.fillRect(-W/2,-H/2,W,H);z.fillStyle='rgba(255,255,255,.20)';z.fillRect(-W/2,-H/2,W,H*.28);z.fillStyle='rgba(0,0,0,.26)';z.fillRect(-W/2,H*.22,W,H*.28);
z.strokeStyle='rgba(30,32,30,.7)';z.lineWidth=1;z.strokeRect(-W/2,-H/2,W,H);z.beginPath();z.moveTo(-W*.12,-H/2);z.lineTo(-W*.12,H/2);z.moveTo(W*.25,-H/2);z.lineTo(W*.25,H/2);z.stroke();z.restore()});
z.fillStyle='rgba(76,118,62,.85)';z.beginPath();z.ellipse(x-s*.2,y-s*.1,s*.09,s*.05,-.3,0,7);z.fill();z.beginPath();z.ellipse(x+s*.15,y+s*.22,s*.07,s*.04,.2,0,7);z.fill();
for(let i=0;i<6;i++){z.fillStyle=i%2?'#7a7e78':'#9a9e96';z.beginPath();z.ellipse(x+(q()-.5)*s*.8,y+(q()-.5)*s*.8,s*.035,s*.025,q()*3,0,7);z.fill()}}
function tdBrazier(z,x,y,s,q){tdShadow(z,x,y,s*.34,s*.32);const R=s*.27;z.fillStyle='#2a2420';z.beginPath();z.arc(x,y,R,0,7);z.fill();z.strokeStyle='#5a4a3c';z.lineWidth=Math.max(1.6,s*.05);z.beginPath();z.arc(x,y,R*.92,0,7);z.stroke();
z.fillStyle='#120e0c';z.beginPath();z.arc(x,y,R*.72,0,7);z.fill();const g=z.createRadialGradient(x,y,0,x,y,R*.72);g.addColorStop(0,'rgba(255,214,120,.98)');g.addColorStop(.5,'rgba(255,140,50,.9)');g.addColorStop(1,'rgba(160,50,20,.2)');z.fillStyle=g;z.beginPath();z.arc(x,y,R*.7,0,7);z.fill();
z.strokeStyle='rgba(255,226,170,.3)';z.lineWidth=1;z.beginPath();z.arc(x,y,R*.98,Math.PI*1.1,Math.PI*1.6);z.stroke();TD.fire.push([x,y])}
function tdBale(z,x,y,s,q){tdShadow(z,x,y,s*.4,s*.38);const R=s*.37;let g=z.createRadialGradient(x-R*.3,y-R*.3,0,x,y,R);g.addColorStop(0,'#ecc962');g.addColorStop(1,'#a58029');z.fillStyle=g;z.beginPath();z.arc(x,y,R,0,7);z.fill();z.strokeStyle='rgba(96,66,16,.7)';z.lineWidth=1;z.stroke();
z.strokeStyle='rgba(112,78,20,.55)';z.beginPath();for(let a=0;a<14;a+=.25){const r=R*(.08+a/14*.84);a?z.lineTo(x+Math.cos(a*1.1)*r,y+Math.sin(a*1.1)*r):z.moveTo(x+r,y)}z.stroke();
z.strokeStyle='rgba(70,46,12,.75)';z.lineWidth=1.6;z.beginPath();z.moveTo(x-R*.35,y-R);z.lineTo(x-R*.35,y+R);z.moveTo(x+R*.35,y-R);z.lineTo(x+R*.35,y+R);z.stroke();tdLit(z,x,y,R,.2)}
function tdFence(z,x,y,s,q){const v=q()>.5,a=(q()-.5)*.14;tdShadow(z,x,y,s*.42,s*.2);z.save();z.translate(x,y);z.rotate((v?1.5708:0)+a);const L=s*.44;
[-.13,.13].forEach(o=>{z.fillStyle='#7e5e3a';z.fillRect(-L,o*s-s*.035,L*2,s*.07);z.fillStyle='rgba(255,230,180,.28)';z.fillRect(-L,o*s-s*.035,L*2,s*.02);z.strokeStyle='rgba(40,26,12,.7)';z.lineWidth=1;z.strokeRect(-L,o*s-s*.035,L*2,s*.07)});
[-.38,-.19,0,.19,.38].forEach(u=>{z.fillStyle='#5a4026';z.fillRect(u*s*1.1-s*.045,-s*.2,s*.09,s*.4);z.fillStyle='rgba(255,230,180,.25)';z.fillRect(u*s*1.1-s*.045,-s*.2,s*.09,s*.03);z.strokeStyle='rgba(30,20,10,.8)';z.strokeRect(u*s*1.1-s*.045,-s*.2,s*.09,s*.4)});z.restore()}
function tdSheaves(z,x,y,s,q){tdShadow(z,x,y,s*.4,s*.38);[[-1.57,0],[.52,0],[2.62,0]].forEach(([a],i)=>{z.save();z.translate(x+Math.cos(a+.3)*s*.17,y+Math.sin(a+.3)*s*.17);z.rotate(a+1.57);const w=s*.1,l=s*.24;let g=z.createLinearGradient(-w,0,w,0);g.addColorStop(0,'#e8cc60');g.addColorStop(1,'#a8842c');z.fillStyle=g;z.beginPath();z.ellipse(0,0,w,l,0,0,7);z.fill();z.strokeStyle='rgba(96,68,16,.7)';z.lineWidth=1;z.stroke();
z.strokeStyle='rgba(255,236,150,.55)';z.beginPath();for(let k=-2;k<=2;k++){z.moveTo(k*w*.35,-l*.9);z.lineTo(k*w*.45,l*.9)}z.stroke();z.strokeStyle='#4a3a1a';z.lineWidth=1.6;z.beginPath();z.moveTo(-w,-l*.1);z.lineTo(w,-l*.1);z.stroke();z.restore()})}
function tdCrate(z,x,y,s,q){tdShadow(z,x,y,s*.4,s*.38);z.save();z.translate(x,y);z.rotate((q()-.5)*.25);const h=s*.3;let g=z.createLinearGradient(-h,-h,h,h);g.addColorStop(0,'#9a7444');g.addColorStop(1,'#6b4a2a');z.fillStyle=g;z.fillRect(-h,-h,h*2,h*2);
z.strokeStyle='rgba(40,26,12,.8)';z.lineWidth=1.2;z.strokeRect(-h,-h,h*2,h*2);z.strokeRect(-h*.74,-h*.74,h*1.48,h*1.48);z.beginPath();z.moveTo(-h*.74,-h*.74);z.lineTo(h*.74,h*.74);z.moveTo(h*.74,-h*.74);z.lineTo(-h*.74,h*.74);z.stroke();
z.fillStyle='rgba(255,236,190,.22)';z.fillRect(-h,-h,h*2,h*.22);z.fillStyle='#2a2220';[[-.87,-.87],[.87,-.87],[-.87,.87],[.87,.87]].forEach(([u,v])=>{z.beginPath();z.arc(u*h,v*h,1.2,0,7);z.fill()});z.restore()}
const TDP={f:[tdPine,tdDead,tdMenhir],m:[tdPeak,tdRocks,tdIce],v:[tdBarrel,tdRuin,tdBrazier],c:[tdBale,tdFence,tdSheaves],d:[tdCrate,tdBarrel,tdBale]};
function tdProps(z){const cs=TD.cs;let bell=false;TD.fire=[];
C.ob.forEach((v,k)=>{const[x,y]=k.split(',').map(Number),[a,b]=tdCenter(x,y),q=tdRng(x*131+y*17+Math.floor(C.seed*100));
if(C.b=='v'&&v==0&&!bell){bell=true;tdBell(z,a,b,cs,q)}   /* la cloche est unique dans l'histoire : seule la première case de variante 0 la porte (comme l'ancien rendu) */
else((TDP[C.b]||TDP.c)[v]||tdBale)(z,a,b,cs,q);
z.save();z.strokeStyle='rgba(12,8,9,.92)';z.lineWidth=Math.max(2,cs*.045);z.strokeRect(TD.x0+x*cs+1,TD.y0+y*cs+1,cs-2,cs-2);z.strokeStyle='rgba(218,180,112,.35)';z.lineWidth=1;z.strokeRect(TD.x0+x*cs+2.5,TD.y0+y*cs+2.5,cs-5,cs-5);z.restore()})}

/* vignette : mêmes bandes haut et bas que scVig (raccord avec la barre du haut et le panneau du bas), assombrissement des bords plus léger (le plateau doit rester lisible dans les coins) */
function tdVig(W,H,d){const c=document.createElement('canvas');c.width=Math.round(W*d);c.height=Math.round(H*d);const z=c.getContext('2d');z.setTransform(d,0,0,d,0,0);
let g=z.createRadialGradient(W/2,H*.52,Math.min(W,H)*.42,W/2,H*.52,Math.max(W,H)*.8);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(4,2,6,.45)');z.fillStyle=g;z.fillRect(0,0,W,H);
g=z.createLinearGradient(0,0,0,20);g.addColorStop(0,'rgba(19,15,21,.9)');g.addColorStop(1,'rgba(19,15,21,0)');z.fillStyle=g;z.fillRect(0,0,W,20);
g=z.createLinearGradient(0,H-26,0,H);g.addColorStop(0,'rgba(21,15,22,0)');g.addColorStop(1,'rgba(21,15,22,1)');z.fillStyle=g;z.fillRect(0,H-26,W,26);return c}

/* ── Scène : tout ce qui ne bouge pas, dessiné une seule fois dans C.bg ─────────────────────────────────────────────────────────── */
function tdScene(){if(!C||!C.pl||!CBT.W)return;C.seed=C.seed||Math.random()*100;const W=CBT.W,H=CBT.H,d=CBT.d,p=CBP[C.b],pal=TDB[C.b]||TDB.c,bg=document.createElement('canvas');
bg.width=Math.round(W*d);bg.height=Math.round(H*d);const z=bg.getContext('2d');z.setTransform(d,0,0,d,0,0);const q=tdRng(Math.floor(C.seed*1000)+17);
tdTable(z,W,H,q);tdFrameShadow(z);tdGround(z,pal);z.save();z.beginPath();z.rect(TD.x0,TD.y0,TD.bw,TD.bw);z.clip();(TDG[C.b]||TDG.c)(z,pal,q);tdGrid(z);tdProps(z);tdLight(z);z.restore();tdFrame(z);
C.bg=bg;C.vg=tdVig(W,H,d);scAmb(W,H,p)}

/* ── Surbrillances des cases (par image) : mêmes données que l'ancien rendu (C.rch, C.thr, C.tele, sort choisi), nouvelles couleurs de la maquette ──────────────────────────────────────
   or pointillé = déplacement · bleu-vert pointillé = portée du sort (contour de la zone) · rouge = cible qui sera touchée · orange plein = zone menacée par l'ennemi inspecté · rouge-orangé = Brasier annoncé */
function tdHll(z,ts){const pu=.5+.5*Math.sin(ts/280),{cs,x0,y0}=TD,pl=C.pl,ks=m=>[...m.keys()].map(k=>k.split(',').map(Number)),
box=(L,fill,stroke,lw,dash,ins,under)=>{if(!L.length)return;z.beginPath();L.forEach(([x,y])=>z.rect(x0+x*cs+ins,y0+y*cs+ins,cs-2*ins,cs-2*ins));if(fill){z.fillStyle=fill;z.fill()}
if(stroke){z.setLineDash(dash);if(under){z.strokeStyle=under;z.lineWidth=lw+1.6;z.stroke()}z.strokeStyle=stroke;z.lineWidth=lw;z.stroke();z.setLineDash([])}};
z.save();
if(C.thr)box(ks(C.thr),'rgba(222,110,52,.20)','rgba(255,172,98,.75)',1.3,[],1.5);
if(C.rch)box([...C.rch].filter(([k,dv])=>dv>0).map(([k])=>k.split(',').map(Number)),'rgba(255,238,160,'+(.20+.08*pu)+')','rgba(255,244,176,1)',1.6,[5,4],3.2,'rgba(30,20,4,.62)');
const s=TD.spl;
if(s&&spellTarget(s)!='self'){const R=new Set(),L=[];for(let y=0;y<G;y++)for(let x=0;x<G;x++)if(spellCellOk(s,x,y)){R.add(x+','+y);L.push([x,y])}
box(L,'rgba(64,180,174,'+(.15+.04*pu)+')',null,0,[],0);z.beginPath();
L.forEach(([x,y])=>{const X=x0+x*cs,Y=y0+y*cs;[[0,-1,X,Y,X+cs,Y],[1,0,X+cs,Y,X+cs,Y+cs],[0,1,X,Y+cs,X+cs,Y+cs],[-1,0,X,Y,X,Y+cs]].forEach(([dx,dy,a,b,c,e])=>{if(!R.has((x+dx)+','+(y+dy))){z.moveTo(a,b);z.lineTo(c,e)}})});
z.lineCap='round';z.setLineDash([6,4]);z.strokeStyle='rgba(4,30,34,.7)';z.lineWidth=3.8;z.stroke();z.strokeStyle='rgba(140,238,228,1)';z.lineWidth=2;z.stroke();z.setLineDash([]);z.lineCap='butt';
box(C.en.filter(u=>u.hp>0&&inRng(s,u)).map(u=>[u.x,u.y]),'rgba(214,52,44,'+(.22+.1*pu)+')','rgba(255,98,84,1)',2.4,[],1.6)}
if(C.tele&&C.tele.e.hp>0){const e=C.tele.e,r=C.tele.r,L=[];for(let y=0;y<G;y++)for(let x=0;x<G;x++)if(Math.abs(x-e.x)+Math.abs(y-e.y)<=r&&!C.ob.has(x+','+y))L.push([x,y]);box(L,'rgba(255,70,30,'+(.2+.14*pu)+')','rgba(255,170,90,.85)',1.5,[],1)}
z.restore();
TD.fire.forEach(([x,y])=>{const f=.8+.2*Math.sin(ts/130+x),g=z.createRadialGradient(x,y,0,x,y,cs*1.4);g.addColorStop(0,'rgba(255,190,100,'+.3*f+')');g.addColorStop(1,'rgba(255,150,60,0)');z.fillStyle=g;z.beginPath();z.arc(x,y,cs*1.4,0,7);z.fill()})}   /* lueur vacillante des braseros (celle de l'ancien rendu) */

/* ── Jetons-figurines ─────────────────────────────────────────────────────────────────────────────────────────── */
const TDW={portrait_g:[64,64,128],portrait_a:[64,64,128],corbeau:[80,76,150],epouvantail:[90,70,125],epouvantail_boss:[138,104,175],gros_rat:[74,44,128],rat:[74,44,128],vagabond:[64,64,112],tournesol:[64,54,104],vigne:[68,62,112]};   /* fenêtre carrée [centre x, centre y, côté] en pixels de l'image, montrée dans le médaillon */
/* cache de jetons : un petit canvas par (créature, taille, couleur) ; vidé à chaque mise en page */
function tdTok(key,D,fn){let c=TD.tok.get(key);if(c)return c;const d=CBT.d,pad=3,N=Math.ceil((D+2*pad)*d);c=document.createElement('canvas');c.width=c.height=N;const z=c.getContext('2d');z.setTransform(d,0,0,d,0,0);z.translate(D/2+pad,D/2+pad);fn(z,D/2);TD.tok.set(key,c);return c}
/* socle : anneau biseauté (clair en haut à gauche, sombre en bas à droite) aux couleurs du camp, filet intérieur, fond du médaillon */
function tdBase(z,R,ring,bs){const rw=R*(bs?.26:.22),ri=R-rw;z.fillStyle='#241a14';z.beginPath();z.arc(0,0,R,0,7);z.fill();
const g=z.createLinearGradient(-R*.7,-R*.7,R*.7,R*.7);g.addColorStop(0,mixc(ring,'#f4dfae',.42));g.addColorStop(.42,ring);g.addColorStop(1,mixc(ring,'#26180f',.42));z.fillStyle=g;z.beginPath();z.arc(0,0,R-1,0,7);z.fill();
/* fines stries gravées dans le socle : elles le distinguent d'une simple pastille plate */
z.lineWidth=Math.max(.7,R*.035);z.strokeStyle='rgba(40,25,12,.7)';z.beginPath();z.arc(0,0,R-rw*.22,0,7);z.stroke();z.strokeStyle='rgba(255,236,190,.48)';z.beginPath();z.arc(0,0,R-rw*.72,Math.PI*1.08,Math.PI*1.92);z.stroke();
for(const a of[-2.35,-.78,.78,2.35]){z.fillStyle='rgba(55,35,18,.72)';z.beginPath();z.arc(Math.cos(a)*(R-rw*.5),Math.sin(a)*(R-rw*.5),Math.max(.7,R*.035),0,7);z.fill()}
z.lineWidth=1;z.strokeStyle='rgba(0,0,0,.48)';z.beginPath();z.arc(0,0,ri+1.2,0,7);z.stroke();
const b=z.createRadialGradient(-ri*.25,-ri*.3,ri*.1,0,0,ri);b.addColorStop(0,'#6b5942');b.addColorStop(1,'#2c2118');z.fillStyle=b;z.beginPath();z.arc(0,0,ri,0,7);z.fill()}
function tdGloss(z,ri){z.lineWidth=1.6;z.strokeStyle='rgba(0,0,0,.55)';z.beginPath();z.arc(0,0,ri-.6,0,7);z.stroke();z.lineWidth=1.4;z.strokeStyle='rgba(255,255,255,.2)';z.beginPath();z.arc(0,0,ri-1.8,Math.PI*1.1,Math.PI*1.6);z.stroke()}
const tdArt=u=>u.p?ARTAV[P.cls]:ARTU[u.n];
/* jeton de l'unité u au diamètre D : socle + portrait (image du jeu recadrée) ou emoji ; la flamme du feu follet est dessinée par image (tdUnit) */
function tdToken(u,D){const hero=!!u.p,id=tdArt(u),ok=!!(id&&artOk(id)),wisp=!hero&&u.dr=='wisp'&&!ok,ring=hero?'#d9b46a':u.au,bs=!!u.bs;
return tdTok((hero?'H'+P.cls:u.n)+'|'+D+'|'+ring+'|'+(ok?1:0),D,(z,R)=>{const ri=R*(bs?.74:.78);tdBase(z,R,ring,bs);if(wisp)return;z.save();z.beginPath();z.arc(0,0,ri-.6,0,7);z.clip();
if(ok){const im=artOk(id),iw=im.naturalWidth,ih=im.naturalHeight,w=TDW[id]||[iw/2,ih/2,Math.max(iw,ih)],k=2*ri/w[2],c=artC(id,iw*k*CBT.d,ih*k*CBT.d);if(c)z.drawImage(c,-w[0]*k,-w[1]*k,iw*k,ih*k)}
else{z.font=Math.round(ri*1.25)+'px serif';z.textAlign='center';z.textBaseline='middle';z.fillStyle='#f3e3c3';z.fillText(u.e,0,ri*.06)}
z.restore();tdGloss(z,ri)})}
/* première passe : ombre, halo (tour du héros, ennemi qui agit, cible), jeton, éclair de coup. Mêmes animations qu'avant (apparition, glissement, élan, recul, mort, éclair blanc), adaptées à un jeton. */
function tdUnit(z,u,ts,dt){const hero=!!u.p,cs=TD.cs,[a,b]=pj(u.vx,u.vy),gx=a,gy=b+cs*.5;let al=1,sc=1,ox2=0,oy2=0;u.ta=0;
if(u.sp){const p=(ts-u.sp)/430;if(p<0)return;if(!u.sf){u.sf=1;cdust(gx,gy,'#a89c84',9);C.fx.push({k:'ring',t:ts,d:520,x:gx,y:gy,col:hero?'#d9b46a':u.au})}sc=Math.max(.01,ebk(p));al=Math.min(1,p*2.5)}
if(u.dt){const p=(ts-u.dt)/650;al*=Math.max(0,1-p);sc*=1-.22*p}
if(u.lg){const p=(ts-u.lg.t)/u.lg.d;if(p>=1)u.lg=null;else{const k=Math.sin(Math.PI*p);ox2+=u.lg.dx*k;oy2+=u.lg.dy*k}}
if(u.kb){const p=(ts-u.kb.t)/280;if(p>=1)u.kb=null;else{const k=Math.sin(Math.PI*Math.min(1,p*1.5))*(1-p*.4);ox2+=u.kb.dx*k;oy2+=u.kb.dy*k}}
const ph=u.vx*1.7+u.vy*1.1,mv=u.mv>.04,lift=u.fl?cs*.1+Math.sin(ts/240+ph)*cs*.025:0,D=Math.round(cs*(hero?.86:u.bs?.96:Math.min(.98,.84+(Math.max(1,u.s||1)-1)*.1))*2)/2,R0=D/2,mf=mv?1.07:1,R=R0*sc*mf,
x=gx+ox2-lift*.5,y=gy+oy2-lift,spl=TD.spl,tg=!hero&&spl&&u.hp>0&&inRng(spl,u),act=C.act==u,turn=hero&&!C.ep&&!C.busy&&!C.over,pu=.5+.5*Math.sin(ts/200);
u.tx=x;u.ty=y;u.tr=R;u.ta=al;u.tp=R0+9;
z.save();z.globalAlpha=al*.42;z.fillStyle='#000';const so=cs*(.05+(u.fl?.1:0)+(mv?.04:0));z.beginPath();z.arc(gx+ox2+so,gy+oy2+so*1.3,R*.98,0,7);z.fill();z.globalAlpha=al;   /* ombre portée (lumière en haut à gauche) */
if(tg||act||turn){const col=tg?'255,90,70':act?'255,214,140':'240,205,120',r1=R+(tg?7+2*pu:6),g=z.createRadialGradient(x,y,R,x,y,r1);g.addColorStop(0,'rgba('+col+','+(tg?.6+.2*pu:.42)+')');g.addColorStop(1,'rgba('+col+',0)');z.fillStyle=g;z.beginPath();z.arc(x,y,r1,0,7);z.fill();
if(tg||act){z.strokeStyle='rgba('+col+','+(tg?.9:.8)+')';z.lineWidth=2;z.beginPath();z.arc(x,y,R+2.5,0,7);z.stroke()}}
const t=tdToken(u,D),S=t.width/CBT.d*sc*mf;z.drawImage(t,x-S/2,y-S/2,S,S);
if(!u.p&&u.dr=='wisp'&&!artOk(tdArt(u)||'')){z.save();z.beginPath();z.arc(x,y,R*.78-.6,0,7);z.clip();cwisp(z,x,y+R*.12,R*1.45,ts,u.ht&&ts-u.ht<220?1+(1-(ts-u.ht)/220):1);z.restore()}
if(u.ht){const f=1-(ts-u.ht)/220;if(f>0){z.globalAlpha=al*Math.min(1,f)*.6;z.fillStyle='#fff';z.beginPath();z.arc(x,y,R*.9,0,7);z.fill()}}
z.restore()}
/* seconde passe (après tous les jetons, pour que rien ne les recouvre) : jauge de vie et niveau (chpb : même jauge que l'ancien rendu), statuts */
function tdStat(z,u,x,y,al){const L=(u.st||[]).slice(0,6);if(!L.length)return;const w=L.length*14+5;z.save();z.globalAlpha=al;rrect(z,x-w/2,y-8,w,16,8);z.fillStyle='rgba(12,7,12,.9)';z.fill();z.strokeStyle='rgba(235,220,190,.7)';z.lineWidth=1;z.stroke();z.font='11px serif';z.textAlign='center';z.textBaseline='middle';z.fillStyle='#fff4d6';L.forEach((v,i)=>z.fillText((STX[v.k]||['•'])[0],x-(L.length-1)*7+i*14,y));z.restore()}
function tdOver(z,u,dt){if(u.hp<=0||!u.ta)return;chpb(z,u,u.tx,u.ty-u.tr-7,dt,u.ta);tdStat(z,u,u.tx,u.ty+u.tr-3,u.ta)}
function tdFields(z,ts){const cs=TD.cs;const paint=(x,y,kind,element,life)=>{const[a,b]=tdCenter(x,y),pulse=.82+.18*Math.sin(ts/150+x*2+y),col=element=='fire'?'#ff7838':element=='ice'?'#9feaff':element=='poison'?'#9cdc63':kind=='sanctuary'?'#ffe58c':'#b99cff';z.save();z.globalAlpha=.72;z.fillStyle=col;z.strokeStyle=col;z.lineWidth=Math.max(2,cs*.045);if(kind=='glyph'||kind=='sanctuary'){z.beginPath();for(let i=0;i<6;i++){const an=Math.PI/3*i-Math.PI/2,rx=a+Math.cos(an)*cs*.34,ry=b+Math.sin(an)*cs*.34;if(i)z.lineTo(rx,ry);else z.moveTo(rx,ry)}z.closePath();z.stroke();z.globalAlpha=.2;z.fill()}else{z.beginPath();z.ellipse(a,b,cs*.34,cs*.22,0,0,7);z.fill();z.globalAlpha=.85;z.beginPath();z.ellipse(a,b,cs*.38*pulse,cs*.25*pulse,0,0,7);z.stroke()}z.globalAlpha=.9;z.fillStyle='#fff4d6';z.font=`${Math.max(10,cs*.2)}px serif`;z.textAlign='center';z.textBaseline='middle';z.fillText(kind=='glyph'?'✧':kind=='ice'?'❄':kind=='trap'?'⌑':kind=='firezone'||kind=='embers'?'✦':kind=='sanctuary'?'✚':'·',a,b);z.restore()};if(C.ground)C.ground.forEach((life,k)=>{const[x,y]=k.split(',').map(Number);paint(x,y,'embers','fire',life)});if(C.fields)C.fields.forEach((f,k)=>{const[x,y]=k.split(',').map(Number);paint(x,y,f.kind,f.element,f.life)})}
/* infobulle des dégâts prévus (sort choisi) : posée sur le bord bas du jeton ciblé, dans sa case */
function tdChips(z){const s=TD.spl;if(!s||spellTarget(s)!='enemy')return;const r=dmgR(s),tx=r[0]+'–'+r[1],cs=TD.cs;C.en.forEach(u=>{if(u.hp<=0||!inRng(s,u))return;const[a,b]=pj(u.vx,u.vy);z.save();z.font='700 11px Cinzel,Georgia,serif';const w=z.measureText(tx).width+12;rrect(z,a-w/2,b+cs-17,w,16,8);z.fillStyle='rgba(30,10,12,.92)';z.fill();z.strokeStyle='#e0604f';z.lineWidth=1;z.stroke();z.fillStyle='#ffe0d0';z.textAlign='center';z.textBaseline='middle';z.fillText(tx,a,b+cs-8.5);z.restore()})}

/* ── Image : même ordre que cdraw() (fond, surbrillances, unités, infobulles, effets, particules, ambiance, chiffres flottants, vignette, éclair de coup reçu, bandeau) ───────────────────────── */
function tdDraw(ts){if(!C||!C.bg)return;const z=cz,W=CBT.W,H=CBT.H,dt=Math.min(.05,(ts-(CBT.lt||ts))/1000);CBT.lt=ts;let sx=0,sy=0;
if(C.shk){const k=1-(ts-C.shk.t)/300;if(k>0){sx=(Math.random()-.5)*C.shk.m*k;sy=(Math.random()-.5)*C.shk.m*k}else C.shk=null}
TD.spl=C.sel!=null?heroSpells()[C.sel]:null;
z.save();z.clearRect(0,0,W,H);z.translate(sx,sy);z.drawImage(C.bg,0,0,W,H);tdFields(z,ts);tdHll(z,ts);
const U=[C.pl,...C.en,...(C.ally||[])].filter(u=>u.hp>0||(u.dt&&ts-u.dt<700));U.forEach(u=>cmv(u,dt));U.sort((p,q)=>p.vy-q.vy||p.vx-q.vx);
U.forEach(u=>tdUnit(z,u,ts,dt));
tdChips(z);cfxl(z,ts);cptl(z,dt);caml(z,ts,dt);cftx(z,ts);U.forEach(u=>tdOver(z,u,dt));z.restore();z.drawImage(C.vg,0,0,W,H);
if(C.hf){const a=1-(ts-C.hf)/480;if(a>0){const g=z.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.max(W,H)*.7);g.addColorStop(0,'rgba(190,20,20,0)');g.addColorStop(1,'rgba(190,20,20,'+.6*a+')');z.fillStyle=g;z.fillRect(0,0,W,H)}else C.hf=0}
cban(z,ts)}
