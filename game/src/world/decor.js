/* Décors de l'île, dessinés une seule fois dans le monde en cache (bake), sans coût par image :
   sous-régions (REG), cendre (ASHG), côte et mer (COAST, drawSea), repères (clocher, pas nus, ossements, cairns) et décors des lieux (SITE).
   Données : data/look.js. Les dessins utilisent le contexte courant `cx` et les outils de terrain.js (tri, poly, shd), appelés plus tard que le chargement.
   Seules trois fonctions tournent à chaque image, et elles sont minuscules : seaDraw (vaguelettes), campDraw (foyers laissés), zoneTint (teinte du biome). */
const SEA_M=2,SEA_CAM=1.5; /* marge de mer mise en cache autour de l'île, et part que la caméra peut montrer (en cases ; CAM ≤ M) */
const cellR=(x,y,i)=>rnd(x*3.1+i*5.7,y*2.3+i*1.9),clampI=v=>Math.max(0,Math.min(N-1,v)),clmp=(v,a,b)=>Math.max(a,Math.min(b,v)),
mixRgb=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t)),hexRgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),rgbStr=a=>'rgb('+a.join(',')+')',
ell=(x,y,rx,ry,col,rot=0)=>{cx.fillStyle=col;cx.beginPath();cx.ellipse(x,y,rx,ry,rot,0,7);cx.fill()},
dline=(a,b,c,d,col,w)=>{cx.strokeStyle=col;cx.lineWidth=w;cx.beginPath();cx.moveTo(a,b);cx.lineTo(c,d);cx.stroke()};

/* Sous-région de chaque case : indice du centre le plus proche de même biome dans `cen` (-1 pour les champs) */
const REG=map.map((row,y)=>row.map((b,x)=>{let n=-1,m=99;cen.forEach(([k,a,c],j)=>{if(k==b){const d=Math.hypot(x-a,y-c);if(d<m){m=d;n=j}}});return n}));

/* Cendre : plus épaisse près du cœur du cercle, où tout converge (PSET) ; sert à ternir le sol et à griser le blé */
const ASHC=PSET.find(p=>p[2]=='coeur_cercle')||[9,5],
ASHG=map.map((row,y)=>row.map((_,x)=>clmp(1.05-Math.hypot(x-ASHC[0],y-ASHC[1])/LOOK.ash.r,0,1)*.85+.15*vn(x/3+7,y/3+2)));

/* Palettes par sous-région, calculées à la demande : arbres [faces sombres, faces claires] et montagnes */
const TP={},MP={},TLIVE=[['#1f4a2c','#1b4026','#173621'],['#2d6b3e','#275c35','#214e2d']];
function tpal(j){return TP[j]||(TP[j]=(()=>{const t=(LOOK.reg[j]||{}).tone||[0,0,0];return TLIVE.map(r=>r.map(h=>rgbStr(hexRgb(h).map((v,i)=>clmp(v+t[i],0,255)))))})())}
function mpal(j){return MP[j]||(MP[j]=(()=>{const l=LOOK.reg[j]||{},t=l.rock||[0,0,0],f=h=>rgbStr(hexRgb(h).map((v,i)=>clmp(v+t[i],0,255)));
return{body:f('#45454f'),lit:f('#7a7a8e'),shade:f('#2f2f3a'),snow:l.snow||['#eef1f7','#c7ccd9'],streak:!!l.snow&&j==5,sharp:l.sharp||1,snowMin:l.snowMin||2,bones:l.bones||.03,cairn:l.cairn||.3}})())}

/* Catégorie d'un lieu (couleur du marqueur) : indice de l'histoire (PSET), danger (une option déclenche un combat), sinon calme */
const PKC={};
function poiKind(t){return PKC[t]||(PKC[t]=PSET.some(p=>p[2]==t)?'clue':POI[t].o.some(o=>o[1].some(a=>a.startsWith('fight')))?'danger':'calm')}

/* ───────── Côte : contour fermé de l'île (coins arrondis, rivage irrégulier), calculé une fois ───────── */
const COAST=(()=>{const{lo,hi,r:R}=LOOK.coast,d=(s,u)=>lo+(hi-lo)*vn(u*.9+s*17.3,s*5.1+2.7),P=[],cd=-.12,
side=(s,f)=>{for(let u=R;u<=N-R+1e-6;u+=.25)P.push(f(u,d(s,u)))},
arc=(q,e)=>{const[a,b]=P[P.length-1];for(let i=1;i<=5;i++){const t=i/6,A=(1-t)*(1-t),B=2*(1-t)*t,C=t*t;P.push([A*a+B*q[0]+C*e[0],A*b+B*q[1]+C*e[1]])}};
side(0,(u,v)=>[u,v]);arc([N-cd,cd],[N-d(1,R),R]);
side(1,(u,v)=>[N-v,u]);arc([N-cd,N-cd],[N-R,N-d(2,R)]);
side(2,(u,v)=>[N-u,N-v]);arc([cd,N-cd],[d(3,R),N-R]);
side(3,(u,v)=>[v,N-u]);arc([cd,cd],[R,d(0,R)]);
P.forEach(p=>{p.c=[clampI(Math.floor(p[0])),clampI(Math.floor(p[1]))]});return P})();

/* Mer et rivage, dessinés dans le cache après le sol et avant les décors. La mer n'apparaît que le long des cases du bord déjà vues (brouillard préservé).
   Repère : on travaille en cases (échelle k) ; le contour COAST est la limite terre/mer. */
function drawSea(k){const S=LOOK.sea,M=SEA_M,sa=(a,b)=>seen.has(clampI(a)+','+clampI(b)),
path=()=>{COAST.forEach((p,i)=>i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]));cx.closePath()},
run=(ok,fn)=>{let on=false;cx.beginPath();COAST.forEach(p=>{if(ok(p.c[0],p.c[1])){on?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]);on=true}else on=false});fn()};
let nb=0;cx.save();cx.scale(k,k);cx.beginPath();
for(let i=0;i<N;i++){if(sa(i,0)){cx.rect(i,-M,1,M+1);nb++}if(sa(i,N-1)){cx.rect(i,N-1,1,M+1);nb++}if(sa(0,i)){cx.rect(-M,i,M+1,1);nb++}if(sa(N-1,i)){cx.rect(N-1,i,M+1,1);nb++}}
[[0,0],[N-1,0],[0,N-1],[N-1,N-1]].forEach(([a,b])=>{if(sa(a,b)){cx.rect(a?N-1:-M,b?N-1:-M,M+1,M+1);nb++}});
if(!nb){cx.restore();return}   /* aucune case de bord découverte : pas de mer à dessiner (cas le plus courant en début de partie) */
cx.clip();
/* la mer : tout ce qui est hors du contour, du large (foncé) vers le rivage (clair) par bandes superposées */
cx.save();cx.beginPath();cx.rect(-M-1,-M-1,N+2*M+2,N+2*M+2);path();cx.clip('evenodd');
cx.fillStyle=S.deep;cx.fillRect(-M-1,-M-1,N+2*M+2,N+2*M+2);cx.lineJoin='round';cx.lineCap='round';
[[1.6,S.mid,.55],[.85,S.mid,.7],[.4,S.shallow,.5]].forEach(([w,c,a])=>{cx.globalAlpha=a;cx.strokeStyle=c;cx.lineWidth=w;cx.beginPath();path();cx.stroke()});
cx.globalAlpha=1;cx.restore();
/* la grève : sable des champs, galets de la forêt, roche de la montagne ; rien à l'embouchure des rivières */
cx.save();cx.beginPath();path();cx.clip();cx.lineCap='round';cx.lineJoin='round';
for(const b in S.sand)run((a,c)=>bio(a,c)!='w'&&map[c][a]==b,()=>{cx.strokeStyle=S.sand[b];cx.lineWidth=.5;cx.stroke()});
cx.restore();
/* l'écume : un trait clair le long du rivage */
cx.lineCap='round';cx.lineJoin='round';cx.strokeStyle=S.foam;
run((a,c)=>bio(a,c)!='w',()=>{cx.globalAlpha=.2;cx.lineWidth=.13;cx.stroke();cx.globalAlpha=.85;cx.lineWidth=.035;cx.stroke();cx.globalAlpha=1});
cx.restore()}

/* ───────── Repères et petits décors ───────── */
function printAt(px,py,k,ang,al){cx.fillStyle='rgba(30,24,16,'+al+')';cx.beginPath();cx.ellipse(px,py,k*.05,k*.027,ang,0,7);cx.fill();cx.beginPath();cx.ellipse(px+Math.cos(ang)*k*.07,py+Math.sin(ang)*k*.07,k*.028,k*.02,ang,0,7);cx.fill()}
/* Piste de pas nus (data/look.js « foot ») : trois files qui se resserrent et s'effacent vers l'est, rangées par case */
const FOOT=new Map();(()=>{const W=LOOK.foot,n=W.length-1;for(let i=0;i<n;i++){const[a,b]=W[i],[c,d]=W[i+1],m=Math.floor(Math.hypot(c-a,d-b)/.34),ang=Math.atan2(d-b,c-a);
for(let j=0;j<m;j++){const t=j/m,pr=(i+t)/n;for(let l=0;l<3;l++){const o=(l-1)*.2*(1-pr*.55)+(rnd(i*9+j,l*3.3)-.5)*.1+(j%2?.03:-.03),fx=a+(c-a)*t-Math.sin(ang)*o+(rnd(j,l+i*4)-.5)*.06,fy=b+(d-b)*t+Math.cos(ang)*o,kx=Math.floor(fx),ky=Math.floor(fy);
if(kx<0||ky<0||kx>=N||ky>=N)continue;const key=kx+','+ky;if(!FOOT.has(key))FOOT.set(key,[]);FOOT.get(key).push([fx-kx,fy-ky,ang,.5*(1-pr*.7)])}}}})();
function bones(X,Y,k,x,y){const px=X+k*(.15+.7*cellR(x,y,81)),py=Y+k*(.55+.35*cellR(x,y,82));dline(px-k*.05,py+k*.05,px+k*.06,py+k*.1,'#d8d3c3',1.3);dline(px-k*.06,py+k*.1,px+k*.05,py+k*.05,'#d8d3c3',1.3);ell(px,py,k*.04,k*.034,'#e6e1d2');ell(px-k*.014,py,1,1.2,'#1a1618');ell(px+k*.014,py,1,1.2,'#1a1618')}
function cairnMark(X,Y,k,x,y){const px=X+k*(cellR(x,y,83)>.5?.2:.8),py=Y+k*(.55+.25*cellR(x,y,84));shd(px,py+k*.07,k*.1);ell(px,py+k*.04,k*.085,k*.05,'#6f6f78');ell(px,py-k*.01,k*.06,k*.04,'#85858f');ell(px,py-k*.055,k*.04,k*.03,'#9a9aa5')}
function scarecrow(X,Y,k,x,y){const px=X+k*(.3+.4*cellR(x,y,71)),py=Y+k*.82,t=(cellR(x,y,72)-.5)*3;shd(px,py+1,k*.1);dline(px,py,px+t,py-k*.5,'#3b2b1a',2);dline(px-k*.17,py-k*.34,px+k*.17,py-k*.3,'#3b2b1a',1.8);dline(px-k*.17,py-k*.31,px-k*.2,py-k*.2,'#6a5a3a',1);dline(px+k*.17,py-k*.3,px+k*.2,py-k*.2,'#6a5a3a',1);ell(px+t,py-k*.53,k*.05,k*.05,'#8a7a55');poly([[px+t-k*.09,py-k*.5],[px+t,py-k*.63],[px+t+k*.09,py-k*.5]],'#241a10')}
function drawCrow(px,py,k){ell(px,py,k*.05,k*.065,'#0d0b10');ell(px,py-k*.05,k*.035,k*.035,'#0d0b10');tri(px-k*.012,py-k*.04,px+k*.012,py-k*.04,px,py-k*.01,'#2a2a2a')}
/* Clocher fissuré de Cendrebourg : repère visible de loin, la cloche est le fil du récit (case LOOK.tower) */
function tower(X,Y,k){const c=X+k*.5,base=Y+k*.78,w=k*.58,l=c-w/2,top=Y-k*.38;shd(c,base+1,w*.9);
poly([[l,base],[l+k*.06,top+k*.28],[l+k*.18,top+k*.2],[l+k*.22,top+k*.12],[l+w*.8,top+k*.12],[l+w*.84,top+k*.2],[l+w-k*.06,top+k*.28],[l+w,base]],'#777d7e');
poly([[c,top+k*.12],[l+w*.8,top+k*.12],[l+w-k*.06,top+k*.28],[l+w,base],[c,base]],'#535d63');
for(let i=0;i<4;i++){const yy=top+k*(.31+i*.25);cx.strokeStyle=i%2?'#b3aa96':'rgba(39,34,31,.65)';cx.lineWidth=Math.max(1,k*.025);cx.beginPath();cx.moveTo(l+k*.08,yy);cx.lineTo(l+w-k*.08,yy);cx.stroke()}
for(const yy of [top+k*.38,top+k*.63])for(const dx of [-.14,.14]){cx.fillStyle='#263440';cx.fillRect(c+k*dx-k*.035,yy,k*.07,k*.13);cx.fillStyle='rgba(116,220,218,.88)';cx.fillRect(c+k*dx-k*.012,yy+k*.025,k*.024,k*.07)}
cx.fillStyle='#17110c';cx.fillRect(c-k*.09,base-k*.24,k*.18,k*.24);cx.strokeStyle='rgba(20,15,10,.85)';cx.lineWidth=Math.max(1.3,k*.03);cx.strokeRect(l,top+k*.12,w,base-(top+k*.12));
poly([[l-k*.08,top+k*.14],[c,top-k*.27],[l+w+k*.08,top+k*.14]],'#3d4452');poly([[c,top-k*.27],[l+w+k*.08,top+k*.14],[c,top+k*.14]],'rgba(0,0,0,.3)');
cx.fillStyle='#241a14';cx.beginPath();cx.moveTo(c-k*.055,top+k*.12);cx.lineTo(c,top-k*.52);cx.lineTo(c+k*.055,top+k*.12);cx.closePath();cx.fill();cx.strokeStyle='rgba(20,15,10,.85)';cx.lineWidth=Math.max(1,k*.025);cx.stroke();
cx.fillStyle='#b0793a';cx.beginPath();cx.arc(c,top+k*.12,k*.055,0,7);cx.fill();cx.strokeStyle='rgba(20,15,10,.75)';cx.lineWidth=Math.max(1,k*.02);cx.beginPath();cx.moveTo(l+w*.78,top+k*.2);cx.lineTo(l+w*.68,top+k*.36);cx.lineTo(l+w*.75,top+k*.44);cx.lineTo(l+w*.66,top+k*.56);cx.stroke()}

/* ───────── Décors des lieux d'intérêt (clé = type de POI, data/world.js) : on devine le lieu avant de l'avoir visité ───────── */
const SITE={
/* les six lieux fixes du chapitre 1 */
epis_morts(X,Y,k,x,y){const mx=X+k*.5,my=Y+k*.58,R=k*.36,r=i=>cellR(x,y,i);ell(mx,my,R,R*.78,'rgba(62,48,34,.88)');ell(mx,my,R*.5,R*.38,'rgba(125,112,95,.38)');
for(let i=0;i<24;i++){const a=i/24*6.283,bx=mx+Math.cos(a)*R*(1+.07*r(i)),by=my+Math.sin(a)*R*.78*(1+.07*r(i+30));dline(bx,by,bx+(r(i+60)-.5)*3,by-k*(.12+.08*r(i+90)),i%3?'#2a2217':'#a39d8b',1.5)}
for(let i=0;i<9;i++){const a=i/9*6.283+.3,bx=mx+Math.cos(a)*R*1.34,by=my+Math.sin(a)*R*1.02;dline(bx,by,bx+1,by-k*.2,'rgba(224,195,94,.85)',1.4)}},
pas_cendre(X,Y,k,x,y){for(let l=0;l<3;l++)for(let i=0;i<5;i++)printAt(X+k*(.1+.2*i+.03*cellR(x,y,i+l*5)),Y+k*(.3+.18*l+.04*cellR(x,y,i+l*7+40)),k,.3,.55)},
corbeaux_fixes(X,Y,k){const fy=Y+k*.62;cx.fillStyle='#4a3724';for(let i=0;i<4;i++)cx.fillRect(X+k*(.06+.3*i),fy-k*.2,k*.05,k*.34);cx.fillRect(X,fy-k*.13,k,k*.04);cx.fillRect(X,fy-k*.03,k,k*.04);for(let i=0;i<6;i++)drawCrow(X+k*(.1+.15*i),fy-k*.2,k)},
sac_voyageur(X,Y,k){const bx=X+k*.18,by=Y+k*.4;shd(bx+k*.13,by+k*.34,k*.17);cx.fillStyle='#6d4a2a';cx.fillRect(bx,by+k*.05,k*.26,k*.27);ell(bx+k*.13,by+k*.05,k*.13,k*.06,'#7d5632');cx.fillStyle='#8a6338';cx.fillRect(bx+k*.02,by+k*.12,k*.22,k*.07);dline(bx+k*.06,by+k*.05,bx+k*.06,by+k*.32,'#3b2815',1.3);dline(bx+k*.2,by+k*.05,bx+k*.2,by+k*.32,'#3b2815',1.3);cx.fillStyle='#c9a24a';cx.fillRect(bx+k*.11,by+k*.14,k*.04,k*.04);
for(let i=0;i<4;i++)printAt(X+k*(.5+.12*i),Y+k*(.62+.03*(i%2)),k,.1,.55)},
stele_val(X,Y,k){const mx=X+k*.62,by=Y+k*.78;shd(mx,by+1,k*.2);cx.fillStyle='#8a8b86';cx.beginPath();cx.moveTo(mx-k*.1,by);cx.lineTo(mx-k*.1,by-k*.42);cx.quadraticCurveTo(mx,by-k*.58,mx+k*.1,by-k*.42);cx.lineTo(mx+k*.1,by);cx.fill();cx.fillStyle='rgba(0,0,0,.22)';cx.fillRect(mx+k*.01,by-k*.45,k*.09,k*.45);
ell(mx-k*.04,by-k*.02,k*.09,k*.04,'rgba(70,110,60,.85)');ell(mx+k*.06,by-k*.05,k*.05,k*.03,'rgba(70,110,60,.8)');cx.fillStyle='rgba(222,216,198,.5)';cx.fillRect(mx-k*.07,by-k*.3,k*.12,k*.1);for(let i=0;i<3;i++)dline(mx-k*.06,by-k*(.37-.05*i),mx+k*.04,by-k*(.37-.05*i),'rgba(40,40,40,.4)',1)},
coeur_cercle(X,Y,k,x,y){const mx=X+k*.5,my=Y+k*.56,R=k*.44,r=i=>cellR(x,y,i);ell(mx,my,R,R*.8,'rgba(84,66,50,.9)');ell(mx,my,R*.78,R*.6,'rgba(112,92,72,.5)');
for(let i=0;i<26;i++){const a=i/26*6.283,bx=mx+Math.cos(a)*R*(1+.05*r(i)),by=my+Math.sin(a)*R*.8*(1+.05*r(i+30));dline(bx,by,bx+(r(i+60)-.5)*3,by-k*(.07+.05*r(i+90)),i%2?'#3a3026':'#9a9484',1.3)}
poly([[mx-k*.19,my+k*.03],[mx-k*.07,my-k*.11],[mx+k*.11,my-k*.08],[mx+k*.2,my+k*.05],[mx+k*.06,my+k*.13],[mx-k*.11,my+k*.11]],'#1b1824');poly([[mx-k*.07,my-k*.11],[mx+k*.11,my-k*.08],[mx+k*.04,my-k*.02]],'rgba(120,115,140,.35)');dline(mx-k*.14,my+k*.04,mx-k*.02,my+k*.01,'rgba(205,180,150,.6)',1.2);dline(mx-k*.02,my+k*.01,mx+k*.09,my+k*.08,'rgba(205,180,150,.6)',1.2);
cx.lineWidth=1.3;for(let i=0;i<4;i++){cx.strokeStyle='rgba(196,190,182,'+(.3-.05*i)+')';cx.beginPath();cx.moveTo(mx-k*.06+i*k*.05,my);cx.bezierCurveTo(mx-k*.1+i*k*.05,my-k*.12,mx+k*.02+i*k*.05,my-k*.2,mx-k*.03+i*k*.05,my-k*.3);cx.stroke()}
ell(mx+k*.02,my-k*.03,k*.115,k*.045,'#8f5f2b',-.55);ell(mx+k*.01,my-k*.045,k*.09,k*.028,'#c9944a',-.55);ell(mx-k*.075,my+k*.015,k*.03,k*.03,'#b5803a');
for(let i=0;i<5;i++){const a=i*1.2+.5,px=mx+Math.cos(a)*R*.9,py=my+Math.sin(a)*R*.7;printAt(px,py,k,Math.atan2(my-py,mx-px),.5)}},
/* les lieux tirés au hasard */
ermite(X,Y,k){const a=X+k*.2,b=Y+k*.42,w=k*.48,h=k*.3;shd(a+w/2,b+h+1,w*.65);cx.fillStyle='#5b4228';cx.fillRect(a,b,w,h);cx.fillStyle='rgba(0,0,0,.26)';cx.fillRect(a+w*.55,b,w*.45,h);poly([[a-k*.06,b+1],[a+w/2,b-k*.22],[a+w+k*.06,b+1]],'#3d3322');poly([[a+w/2,b-k*.22],[a+w+k*.06,b+1],[a+w/2,b+1]],'rgba(0,0,0,.25)');cx.fillStyle='#1c130b';cx.fillRect(a+w*.38,b+h*.38,w*.22,h*.62);for(let i=0;i<3;i++)dline(a-k*.02+i*w*.5,b-k*.02,a+w*.12+i*w*.38,b-k*.2,'rgba(150,130,80,.5)',1)},
clairiere(X,Y,k,x,y){const mx=X+k*.5,my=Y+k*.55,g=cx.createRadialGradient(mx,my,0,mx,my,k*.75);g.addColorStop(0,'rgba(196,236,170,.6)');g.addColorStop(.6,'rgba(150,200,130,.25)');g.addColorStop(1,'rgba(150,200,130,0)');cx.fillStyle=g;cx.fillRect(X-k*.3,Y-k*.2,k*1.6,k*1.6);ell(mx,my,k*.2,k*.12,'#3c7ea6');ell(mx-k*.03,my-k*.02,k*.12,k*.06,'#7fc1e0');for(let i=0;i<7;i++)ell(X+k*(.15+.7*cellR(x,y,i)),Y+k*(.25+.6*cellR(x,y,i+9)),1.4,1.4,'rgba(250,250,235,.85)')},
repaire(X,Y,k,x,y){const mx=X+k*.5,my=Y+k*.5;cx.strokeStyle='rgba(236,236,242,.5)';cx.lineWidth=1;for(let w=0;w<2;w++){const wx=mx+(w?k*.22:-k*.2),wy=my+(w?k*.1:-k*.08),R=k*(w?.3:.36);for(let i=0;i<8;i++){const a=i/8*6.283;cx.beginPath();cx.moveTo(wx,wy);cx.lineTo(wx+Math.cos(a)*R,wy+Math.sin(a)*R);cx.stroke()}
for(let j=1;j<=3;j++){cx.beginPath();for(let i=0;i<=8;i++){const a=i/8*6.283,rr=R*j/3*(.9+.1*cellR(x,y,i+j*9)),px=wx+Math.cos(a)*rr,py=wy+Math.sin(a)*rr;i?cx.lineTo(px,py):cx.moveTo(px,py)}cx.stroke()}}ell(mx+k*.05,my+k*.18,k*.045,k*.08,'rgba(220,220,225,.8)')},
grotte(X,Y,k){const mx=X+k*.5,by=Y+k*.78;poly([[X+k*.1,by],[X+k*.22,by-k*.42],[X+k*.5,by-k*.55],[X+k*.8,by-k*.4],[X+k*.92,by]],'#4b4a54');poly([[X+k*.5,by-k*.55],[X+k*.8,by-k*.4],[X+k*.92,by],[X+k*.6,by]],'rgba(0,0,0,.25)');cx.fillStyle='#06050a';cx.beginPath();cx.ellipse(mx,by-k*.13,k*.2,k*.19,0,Math.PI,0);cx.lineTo(mx+k*.2,by);cx.lineTo(mx-k*.2,by);cx.fill();ell(mx,by-k*.04,k*.1,k*.05,'rgba(90,140,220,.28)')},
ruines(X,Y,k,x,y){for(let i=0;i<3;i++){const a=X+k*(.14+.3*i),h=k*(.22+.2*cellR(x,y,i)),b=Y+k*(.7+.06*(i%2)),w=k*.13;shd(a+w/2,b+1,w*.9);cx.fillStyle='#8f8c84';cx.fillRect(a,b-h,w,h);cx.fillStyle='rgba(0,0,0,.24)';cx.fillRect(a+w*.55,b-h,w*.45,h);poly([[a,b-h],[a+w*.4,b-h-k*.05],[a+w*.6,b-h],[a+w,b-h-k*.03],[a+w,b-h]],'#8f8c84')}
for(let i=0;i<5;i++)ell(X+k*(.1+.8*cellR(x,y,i+20)),Y+k*(.76+.1*cellR(x,y,i+30)),k*.04,k*.025,'#6d6a64')},
cairn(X,Y,k){const mx=X+k*.5,by=Y+k*.74;shd(mx,by+1,k*.2);ell(mx,by-k*.04,k*.17,k*.08,'#6c6c75');ell(mx,by-k*.12,k*.13,k*.07,'#82828c');ell(mx,by-k*.2,k*.09,k*.06,'#979aa5');ell(mx,by-k*.27,k*.055,k*.045,'#a8abb6')},
ferme(X,Y,k){const a=X+k*.14,b=Y+k*.44,w=k*.5,h=k*.3;shd(a+w/2,b+h+1,w*.6);cx.fillStyle='#6e5f4c';cx.fillRect(a,b,w,h);cx.fillStyle='rgba(0,0,0,.25)';cx.fillRect(a+w*.55,b,w*.45,h);poly([[a-k*.05,b+1],[a+w*.45,b-k*.2],[a+w*.5,b+1]],'#4a3a2a');poly([[a+w*.62,b-k*.04],[a+w*1.05,b+1],[a+w*.6,b+1]],'#4a3a2a');cx.fillStyle='#1c130b';cx.fillRect(a+w*.2,b+h*.4,w*.16,h*.6);dline(a+w*.5,b-k*.2,a+w*.58,b+k*.02,'#2a1f14',1.4);
cx.fillStyle='#4a3724';for(let i=0;i<3;i++)cx.fillRect(X+k*(.7+.1*i),Y+k*.62,k*.03,k*.2);cx.fillRect(X+k*.66,Y+k*.68,k*.3,k*.025)},
camp(X,Y,k){const a=X+k*.1,b=Y+k*.7,w=k*.44;shd(a+w/2,b+1,w*.6);poly([[a,b],[a+w/2,b-k*.4],[a+w,b]],'#7a4a2a');poly([[a+w/2,b-k*.4],[a+w,b],[a+w*.62,b]],'rgba(0,0,0,.22)');poly([[a+w*.42,b],[a+w/2,b-k*.2],[a+w*.62,b]],'#1b120b');
const fx=X+k*.7,fy=Y+k*.72;for(let i=0;i<7;i++){const t=i/7*6.283;ell(fx+Math.cos(t)*k*.1,fy+Math.sin(t)*k*.05,k*.025,k*.02,'#6f6f74')}ell(fx,fy,k*.06,k*.03,'#241812');ell(fx,fy-k*.01,k*.025,k*.015,'#ff9f43')}
};
function siteArt(t,X,Y,k,x,y){const f=SITE[t];if(f)f(X,Y,k,x,y)}

/* ───────── Par image (très léger) ───────── */
/* vaguelettes de la mer : une liste fixe de cases de marge (calculée une fois), dessinées seulement si elles sont à l'écran et le long d'un rivage découvert */
const SEACELLS=[];for(let y=-SEA_M;y<N+SEA_M;y++)for(let x=-SEA_M;x<N+SEA_M;x++)if((x<0||y<0||x>=N||y>=N)&&rnd(x*1.7+3,y*2.3+1)>.7)SEACELLS.push([x,y]);
function seaDraw(ts,k){if(atlOn())return;const x0=camx-1,x1=camx+V,y0=camy-1,y1=camy+V;for(const[x,y]of SEACELLS){if(x<x0||x>x1||y<y0||y>y1||!seen.has(clampI(x)+','+clampI(y)))continue;const X=(x-camx)*k,Y=(y-camy)*k,f=(ts/2200+rnd(x+7,y*3+5))%1;
cx.strokeStyle='rgba(190,225,255,'+.28*(1-f)+')';cx.lineWidth=1.2;cx.beginPath();cx.ellipse(X+rnd(x*2,y+9)*k,Y+(.2+.6*rnd(x+3,y*2))*k,k*.2*f+2,k*.07*f+1,0,0,7);cx.stroke()}}
/* foyers laissés par tes campements : anneau de pierres, charbon, braise qui palpite */
function campDraw(ts,k){camped.forEach(key=>{if(!seen.has(key))return;const[x,y]=key.split(',').map(Number),X=(x-camx)*k,Y=(y-camy)*k;if(X<-k||Y<-k||X>sz||Y>mapH)return;const fx=X+k*.5,fy=Y+k*.64;
ell(fx,fy,k*.2,k*.1,'rgba(25,18,14,.5)');for(let i=0;i<7;i++){const t=i/7*6.283;ell(fx+Math.cos(t)*k*.13,fy+Math.sin(t)*k*.065,k*.03,k*.022,'#77777c')}ell(fx,fy,k*.07,k*.035,'#1d130d');ell(fx,fy-k*.01,k*.03,k*.016,'rgba(255,150,60,'+(.25+.25*(.5+.5*Math.sin(ts/900+x*3+y)))+')')})}
/* teinte d'ambiance du biome du joueur, qui glisse doucement d'une zone à l'autre */
let tnow=[0,0,0,0];
function zoneTint(b,w){const g=LOOK.tn[b]||[0,0,0,0];for(let i=0;i<4;i++)tnow[i]+=(g[i]-tnow[i])*.04;if(tnow[3]>.004){cx.fillStyle='rgba('+(tnow[0]|0)+','+(tnow[1]|0)+','+(tnow[2]|0)+','+tnow[3].toFixed(3)+')';cx.fillRect(0,0,w,w)}}
