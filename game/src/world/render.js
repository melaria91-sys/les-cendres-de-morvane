/* Rendu de la carte : monde mis en cache (île + marge de mer), caméra qui suit le joueur, brume, braises, lumière, nuit, points d'intérêt. */
const oc=document.createElement('canvas'),PT=Array.from({length:34},(_,i)=>({x:Math.random(),y:Math.random(),s:.5+Math.random()*1.5,e:i%4==0}));let bSeen=null,bSize=-1,bAtl=false,dirty=1,vx=START[0],vy=START[1];
const dd=()=>Math.min(devicePixelRatio||1,2);
const FGN=N+1+2*SEA_M,fg=document.createElement('canvas'),fm=document.createElement('canvas');fg.width=fg.height=FGN;fm.width=fm.height=FGN*8;
function bakeFog(){const z=fg.getContext('2d'),im=z.createImageData(FGN,FGN),sn=(a,b)=>seen.has(clampI(a)+','+clampI(b));for(let j=-SEA_M;j<=N+SEA_M;j++)for(let i=-SEA_M;i<=N+SEA_M;i++){let s=0;for(const[a,b]of[[i-1,j-1],[i,j-1],[i-1,j],[i,j]])if(sn(a,b))s++;const al=s==4?0:Math.min(1,.88+(rnd(i,j)-.5)*.2+(s==0?.12:0)),o=((j+SEA_M)*FGN+i+SEA_M)*4;im.data.set([...atlFog(),al*255],o)}z.putImageData(im,0,0)}
const fo=document.createElement('canvas');
function bake(){const m=cx,k=mapH/V,d=dd(),W=Math.ceil((N+2*SEA_M)*k*d);
/* la mémoire des deux grands canvas n'est réallouée que si la taille change (rotation, redimensionnement) ; sinon on efface et on repart d'un état de dessin neuf (save/restore) */
if(oc.width!==W)oc.width=oc.height=fo.width=fo.height=W;
cx=oc.getContext('2d');cx.save();cx.setTransform(d,0,0,d,0,0);cx.clearRect(0,0,W,W);cx.fillStyle=atlOn()?'rgb('+ATL_VEL+')':'#07050a';cx.fillRect(0,0,W,W);cx.setTransform(d,0,0,d,SEA_M*k*d,SEA_M*k*d);
for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(seen.has(x+','+y)){if(atlZ(x,y))atlGround(x,y,k);else if(!atlW(x,y))ground(x,y,k)}atlWater(k);if(atlOn())atlSea(k);else drawSea(k);if(atlOn())atlOut(k);for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(seen.has(x+','+y)&&!atlZ(x,y))props(x,y,k);if(atlOn())cx.restore();atlProps(k);   /* atlas.js : zone pilote du nouveau rendu */
cx.restore();
/* brouillard : 1 pixel par sommet (fg) → ×8 en qualité haute (fm, petit) → pleine taille en bilinéaire (fo) : même douceur, bien moins de calcul qu'un seul agrandissement ×65 en qualité haute */
bakeFog();const z=fm.getContext('2d');z.clearRect(0,0,fm.width,fm.height);z.imageSmoothingEnabled=true;z.imageSmoothingQuality='high';z.drawImage(fg,0,0,fm.width,fm.height);
cx=fo.getContext('2d');cx.save();cx.setTransform(d,0,0,d,0,0);cx.clearRect(0,0,W,W);cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='low';cx.drawImage(fm,-k/2,-k/2,FGN*k,FGN*k);cx.restore();cx=m;dirty=0;bSeen=seen;bSize=seen.size;bAtl=atlOn()}
/* le cache ne dépend que de la taille d'écran et des cases découvertes : on ne le refait que si l'un des deux a changé (revealAt marque « à refaire » même quand rien de neuf n'est découvert) */
function mdraw(ts){if(dirty||bAtl!==atlOn()){dirty=0;if(oc.width!==Math.ceil((N+2*SEA_M)*(mapH/V)*dd())||seen!==bSeen||seen.size!==bSize||bAtl!==atlOn())bake()}const k=mapH/V,d=dd(),atl=atlOn();let tx=px,ty=py;if(trav){const f=Math.min(1,(Date.now()-trav.t0)/trav.dur);tx=px+(trav.x-px)*f;ty=py+(trav.y-py)*f}
vx+=(tx-vx)*.15;vy+=(ty-vy)*.15;camx=VW>=N?(N-VW)/2:Math.max(-SEA_CAM,Math.min(N-VW+SEA_CAM,vx+.5-VW/2));camy=VH>=N?(N-VH)/2:Math.max(-SEA_CAM,Math.min(N-VH+SEA_CAM,vy+.5-VH/2));
cx.clearRect(0,0,sz,mapH);const sx=Math.round((camx+SEA_M)*k*d),sy=Math.round((camy+SEA_M)*k*d);cx.drawImage(oc,sx,sy,sz*d,mapH*d,0,0,sz,mapH);const pcx=(vx-camx)*k+k/2,pcy=(vy-camy)*k+k/2;
const x0=Math.max(0,Math.floor(camx)),x1=Math.min(N,Math.ceil(camx+VW)+1),y0=Math.max(0,Math.floor(camy)),y1=Math.min(N,Math.ceil(camy+VH)+1);
for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const key=x+','+y;if(!seen.has(key)||atlZ(x,y))continue;const b=bio(x,y),X=(x-camx)*k,Y=(y-camy)*k;
if(b=='f'){const wv=wxAt(x,y),st=wv&&WX[wv.t].drift,pl=tpal(REG[y][x]);TR[key].forEach(([u,v,s,sd,kd,cw])=>{const sp=k*s;tree(X+u*k,Y+v*k,sp,Math.sin(ts/(st?380:900)+sd*6.3)*sp*(st?.3:.1)+(st?sp*.12:0),kd,pl,cw,sd)})}
else if(b=='w'){if(!atlOn())for(let i=0;i<2;i++){const f=(ts/1800+rnd(x+i,y*3)+i*.5)%1;cx.strokeStyle='rgba(190,225,255,'+.28*(1-f)+')';cx.lineWidth=1.2;cx.beginPath();cx.ellipse(X+rnd(x*2+i,y)*k,Y+(.2+.6*rnd(x,y*2+i))*k,k*.18*f+2,k*.07*f+1,0,0,7);cx.stroke()}}
else if(b=='v')hs(x,y).forEach(h=>{if(!h.lit)return;const q=h.w*k,wx=X+(h.u+h.w*.24)*k,wy=Y+(h.v+h.w*.68)*k,g=cx.createRadialGradient(wx,wy,0,wx,wy,q*.9);g.addColorStop(0,'rgba(255,190,90,'+(.28+.1*Math.sin(ts/230+h.u*9))+')');g.addColorStop(1,'rgba(255,190,90,0)');cx.fillStyle=g;cx.fillRect(wx-q,wy-q,q*2,q*2);
if(h.ch)for(let i=0;i<2;i++){const f=(ts/3000+i*.5+h.u*3)%1;cx.fillStyle='rgba(180,170,170,'+.22*(1-f)+')';cx.beginPath();cx.arc(X+(h.u+h.w*.75)*k+f*k*.25,Y+h.v*k-f*k*.5,k*(.04+.09*f),0,7);cx.fill()}});
if(b=='v'&&x==START[0]&&y==START[1])[.2,.8].forEach((u,i)=>{const lx=X+u*k,ly=Y+.3*k,g=cx.createRadialGradient(lx,ly,0,lx,ly,k*.5);g.addColorStop(0,'rgba(255,170,70,'+(.4+.15*Math.sin(ts/150+i*2))+')');g.addColorStop(1,'rgba(255,170,70,0)');cx.fillStyle=g;cx.fillRect(lx-k,ly-k,k*2,k*2)})}
seaDraw(ts,k);cx.drawImage(fo,sx,sy,sz*d,mapH*d,0,0,sz,mapH);
wxDraw(ts,k);campDraw(ts,k);
cx.textAlign='center';cx.textBaseline='middle';cx.font=k*.5+'px serif';
poi.forEach((ty2,key)=>{if(!seen.has(key))return;const[x,y]=key.split(',').map(Number),X=(x-camx+.5)*k,Y=(y-camy+.5)*k;if(X<-k||Y<-k||X>sz+k||Y>mapH+k)return;
if(pdone.has(key)){cx.globalAlpha=.5;cx.font=k*.42+'px serif';cx.fillText(POI[ty2].e,X,Y+k*.05);cx.globalAlpha=1;return}
const col=LOOK.mk[poiKind(ty2)],p=.5+.5*Math.sin(ts/400),g=cx.createRadialGradient(X,Y,0,X,Y,k*.6);g.addColorStop(0,'rgba('+col+','+(.3+.28*p)+')');g.addColorStop(1,'rgba('+col+',0)');cx.fillStyle=g;cx.fillRect(X-k,Y-k,k*2,k*2);
const bx=X+k*.3,by=Y-k*.3;cx.fillStyle='rgba(18,12,10,.88)';cx.beginPath();cx.arc(bx,by,k*.2,0,7);cx.fill();cx.strokeStyle='rgb('+col+')';cx.lineWidth=1.6;cx.stroke();cx.fillStyle='rgb('+col+')';cx.font='700 '+k*.3+'px Cinzel,serif';cx.fillText('?',bx,by+1)});cx.font=k*.5+'px serif';cx.globalAlpha=1;
npcAt.forEach((id,key)=>{if(!seen.has(key))return;const[x,y]=key.split(',').map(Number),X=(x-camx+.5)*k,Y=(y-camy+.5)*k,m=qMc(id),p=.5+.5*Math.sin(ts/380),g=cx.createRadialGradient(X,Y,0,X,Y,k*.6);g.addColorStop(0,'rgba(120,200,255,'+(.25+.2*p)+')');g.addColorStop(1,'rgba(120,200,255,0)');cx.fillStyle=g;cx.fillRect(X-k,Y-k,k*2,k*2);cx.font=k*.55+'px serif';cx.fillText(QN[id].e,X,Y);if(m){cx.font='700 '+k*.4+'px Cinzel,serif';cx.fillStyle=m=='!'?'#f6d98a':'#8fe08a';cx.fillText(m=='!'?'!':'✔',X+k*.34,Y-k*.36)}cx.font=k*.5+'px serif'});
dgAt.forEach((id,key)=>{if(!seen.has(key))return;const[x,y]=key.split(',').map(Number),X=(x-camx+.5)*k,Y=(y-camy+.5)*k,p=.5+.5*Math.sin(ts/420),g=cx.createRadialGradient(X,Y,0,X,Y,k*.65);g.addColorStop(0,'rgba(220,60,40,'+(.3+.25*p)+')');g.addColorStop(1,'rgba(220,60,40,0)');cx.fillStyle=g;cx.fillRect(X-k,Y-k,k*2,k*2);cx.font=k*.6+'px serif';cx.fillText(DJ[id].e,X,Y);cx.font=k*.5+'px serif'});
if(trav){const q=[[trav.x,trav.y],...trav.q];cx.fillStyle=atl?'rgba(138,30,26,.92)':'rgba(232,196,106,.85)';q.forEach(([x,y],i)=>{const X=(x-camx+.5)*k,Y=(y-camy+.5)*k,e=k*.16;if(atl&&i==q.length-1){cx.strokeStyle='rgba(138,30,26,.95)';cx.lineWidth=Math.max(2,k*.09);cx.lineCap='round';cx.beginPath();cx.moveTo(X-e,Y-e);cx.lineTo(X+e,Y+e);cx.moveTo(X+e,Y-e);cx.lineTo(X-e,Y+e);cx.stroke();cx.lineCap='butt';return}cx.beginPath();cx.arc(X,Y,i==q.length-1?k*.12+Math.sin(ts/200)*2:k*(atl?.085:.06),0,7);cx.fill()})}   /* atlas : pointillé et croix rouge encre */
const bm=map[py][px],MS={f:['150,200,165',.16],m:['215,225,245',.1],c:['200,180,130',.1],v:['185,175,175',.08]}[bm]||['190,190,215',.09];
if(!atl)for(let i=0;i<4;i++){const mx=((ts*(bm=='m'?.03:.012)*(1+i*.3)+i*sz*.45)%(sz*1.5))-sz*.25,my=mapH*(.15+.22*i)+Math.sin(ts/2500+i)*12,g=cx.createRadialGradient(mx,my,0,mx,my,Math.max(sz,mapH)*.3);g.addColorStop(0,'rgba('+MS[0]+','+MS[1]+')');g.addColorStop(1,'rgba('+MS[0]+',0)');cx.fillStyle=g;cx.fillRect(mx-sz*.3,my-mapH*.3,sz*.6,mapH*.6)}
if(!atl)PT.forEach(p=>{p.y=(p.y+(bm=='m'?.0012:bm=='f'&&p.e?0:p.e?-.0004:.0005)*p.s+1)%1;p.x=(p.x+Math.sin(ts/1000+p.s*9)*.0003-(p.e?0:.0002)+1)%1;if(bm=='f'&&p.e){cx.fillStyle='rgba(200,255,120,'+(.25+.6*Math.max(0,Math.sin(ts/350+p.s*9)))+')';cx.fillRect(p.x*sz,p.y*mapH,2.4,2.4)}else if(bm=='m'){cx.fillStyle='rgba(235,240,250,.7)';cx.fillRect(p.x*sz,p.y*mapH,p.s*1.6,p.s*1.6)}else{cx.fillStyle=p.e?'rgba(255,140,60,.7)':'rgba(200,200,205,.35)';cx.fillRect(p.x*sz,p.y*mapH,p.s*1.4,p.s*1.4)}});
let g;if(!atl){zoneTint(bm,sz);g=cx.createRadialGradient(pcx,pcy,k*2.2,pcx,pcy,k*5.6);g.addColorStop(0,'rgba(8,6,12,0)');g.addColorStop(1,'rgba(8,6,12,.5)');cx.fillStyle=g;cx.fillRect(0,0,sz,mapH)}
const h=((21600+t)/3600)%24,n=h<6||h>=19?.38:h>=17?.16:0;if(n){cx.fillStyle='rgba(12,14,48,'+n+')';cx.fillRect(0,0,sz,mapH)}
g=cx.createRadialGradient(sz/2,mapH/2,Math.min(sz,mapH)*.4,sz/2,mapH/2,Math.max(sz,mapH)*.78);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,atl?'rgba(58,36,18,.2)':'rgba(0,0,0,.42)');cx.fillStyle=g;cx.fillRect(0,0,sz,mapH);
const gr=k*(.7+.06*Math.sin(ts/400)),by=pcy-(trav?Math.abs(Math.sin(ts/200))*3:Math.abs(Math.sin(ts/260))*1.5);
cx.fillStyle='rgba(0,0,0,.4)';cx.beginPath();cx.ellipse(pcx,pcy+k*.3,k*.3,k*.1,0,0,7);cx.fill();
g=cx.createRadialGradient(pcx,pcy,0,pcx,pcy,gr);g.addColorStop(0,'rgba(168,137,90,.5)');g.addColorStop(1,'rgba(168,137,90,0)');cx.fillStyle=g;cx.fillRect(pcx-k,pcy-k,k*2,k*2);
if(!artMapHero(cx,k,pcx,pcy,by,d)){cx.fillStyle='#2a0f12';cx.beginPath();cx.arc(pcx,by,k*.34,0,7);cx.fill();cx.strokeStyle='#a8895a';cx.lineWidth=2;cx.stroke();
cx.font=k*.4+'px serif';cx.fillText(P.cls=='g'?'🛡️':'🏹',pcx,by+1)}
if(xped&&trav)torchDraw(ts,k,pcx,pcy,by);exFx(ts,k)}   /* étape B : torche de l'expédition + anneau de révélation (world/expedition.js) */
function draw(){dirty=1}
