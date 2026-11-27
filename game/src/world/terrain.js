/* Terrain : sol continu (couleurs lissées, fondu entre biomes, rives), décors (montagnes en massifs, village, ponts, lieux) ; les arbres sont animés dans render.js.
   Identité des zones : data/look.js ; côte, mer, repères et décors des lieux : world/decor.js. Tout ce qui est dessiné ici l'est une seule fois (bake). */
const GP=LOOK.gp;
const hx=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),rgb=a=>`rgb(${a[0]},${a[1]},${a[2]})`;
/* Profondeur de l'eau : part des 8 voisines qui sont de l'eau (hors carte = mer) → lacs profonds au centre, rivières claires */
const wdepth=(x,y)=>{let n=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!i&&!j)continue;const a=x+i,b=y+j;if(a<0||b<0||a>=N||b>=N||bio(a,b)=='w')n++}return n/8};
const gcol=(x,y)=>{const b=bio(x,y);if(b=='w'&&atlOn())return ATL_WC.slice();const a=hx(GP[b][0]),c=hx(GP[b][1]);let u=vn(x*.55+3,y*.55+7);
if(b=='w')u=clmp(1-wdepth(x,y)*.92+(u-.5)*.16,0,1);
let col=a.map((v,i)=>Math.round(v+(c[i]-v)*u));
if(b=='c'){const t=(vn(x*.22+11,y*.22+5)-.5)*18;col=col.map((v,i)=>v+Math.round(t*(i<2?1:.4)))}   /* champs : grandes plaques plus claires ou plus sombres */
if(b=='c'||b=='v')col=mixRgb(col,[150,146,140],.26*ASHG[y][x]);   /* la cendre ternit le sol, surtout vers l'est */
return col};
const tri=(a,b,c,d,e,f,col)=>{cx.fillStyle=col;cx.beginPath();cx.moveTo(a,b);cx.lineTo(c,d);cx.lineTo(e,f);cx.fill()},poly=(p,col)=>{cx.fillStyle=col;cx.beginPath();p.forEach(([a,b],i)=>i?cx.lineTo(a,b):cx.moveTo(a,b));cx.closePath();cx.fill()},shd=(a,c,w)=>{cx.fillStyle='rgba(0,0,0,.28)';cx.beginPath();cx.ellipse(a,c,w,w*.3,0,0,7);cx.fill()};
const onRd=(x,y,u,v)=>RD.has(x+','+y)&&(Math.hypot(u-.5,v-.5)<.3||A4.some(([dx,dy])=>RD.has((x+dx)+','+(y+dy))&&(dx?(dx>0?u>.5:u<.5)&&Math.abs(v-.5)<.24:(dy>0?v>.5:v<.5)&&Math.abs(u-.5)<.24)));
const WALL=['#8c6c4a','#9a9a92','#b3a58a'],ROOF=['#6a2323','#3d4452','#5a4a2e'],HSC={},TR={};
/* Maisons : une ou deux par case. lit = fenêtre éclairée (l'auberge, plus de rares maisons) ; les autres ont leurs volets clos. */
const hs=(x,y)=>HSC[x+','+y]||(HSC[x+','+y]=Array.from({length:1+(rnd(x*1.7,y*2.9)>.45?1:0)},(_,i)=>{const r=j=>rnd(x*3.1+(i*7+j)*5.7,y*2.3+(i*7+j)*1.9),au=x==LOOK.aub[0]&&y==LOOK.aub[1]&&i==0;return{u:.04+.5*i+.12*r(2),v:.14+.16*r(4),w:.34+.1*r(6),wall:WALL[Math.floor(r(8)*3)],roof:ROOF[Math.floor(r(10)*3)],ch:r(12)>.35,lit:au||r(14)>.93,au}}));
/* Arbres de chaque case de forêt : [u, v, taille, phase, type (0 pin, 1 mort, 2 cendré), corbeau]. Les cinq premiers champs sont inchangés ;
   le type dépend de la sous-région (data/look.js). Les cases de lieu d'intérêt s'éclaircissent : la clairière est dégagée, les autres gardent des arbres sur les côtés. */
for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='f'){const r=i=>rnd(x*3.1+i*5.7,y*2.3+i*1.9),key=x+','+y,lk=LOOK.reg[REG[y][x]]||{dead:.1,ash:.1},pt=poi.get(key),T=[];
for(let i=0;i<5;i++){const q=r(i+30),kd=q<lk.dead?1:q<lk.dead+lk.ash?2:0;T.push([.1+.8*r(i),.35+.6*r(i+9),.28+.14*r(i+4),r(i+20),kd,kd==1&&r(i+40)<(lk.crow||0)?1:0])}
TR[key]=T.filter(([u,v])=>!onRd(x,y,u,v)&&(!pt||(pt!='clairiere'&&(u<.22||u>.78)))).sort((p,q)=>p[1]-q[1])}
const TASH=['#b9c2b8','#98a699'],DT=[[.45,-1,.42],[.6,1,.4],[.78,-1,.3],[.9,1,.26]];
function deadTree(a,c,s,sw){shd(a+s*.1,c+1,s*.4);const tx=a+sw*.5,ty=c-s*1.5;cx.strokeStyle='#2b2118';cx.lineCap='round';cx.lineWidth=Math.max(1.6,s*.17);cx.beginPath();cx.moveTo(a,c+1);cx.quadraticCurveTo(a+s*.06,c-s*.8,tx,ty);cx.stroke();
cx.lineWidth=Math.max(1,s*.07);cx.beginPath();for(const[t,d,l]of DT){const bx=a+(tx-a)*t,by=c+(ty-c)*t;cx.moveTo(bx,by);cx.lineTo(bx+d*s*l+sw*.3*t,by-s*l*.55)}cx.stroke();cx.lineCap='butt'}
/* pl = palette de la sous-région (decor.js tpal), kd = type, cw = corbeau perché sur un arbre mort */
function tree(a,c,s,sw,kd,pl,cw,sd){if(kd==1){const ar=artTree(cx,a,c,s,sw,sd||0,dd());if(!ar)deadTree(a,c,s,sw);if(cw)drawCrow(a+sw*.5+s*.05,c-s*(ar?2.5:1.55),s*4);return}
shd(a+s*.15,c+1,s*.55);cx.fillStyle='#2a1c12';cx.fillRect(a-s*.07,c-s*.25,s*.14,s*.3);for(let j=0;j<3;j++){const w=s*(.36+.17*j),ap=c-s*(2.1-.6*j),ba=c-s*(1.25-.45*j),o=sw*(3-j)/3;tri(a+o,ap,a-w,ba,a+w,ba,pl[0][j]);tri(a+o,ap,a-w,ba,a,ba,kd==2&&j<2?TASH[j]:pl[1][j])}}
function ground(x,y,k){const X=x*k,Y=y*k,b=bio(x,y),key=x+','+y,isW=b=='w',r=i=>rnd(x*3.1+i*5.7,y*2.3+i*1.9);cx.fillStyle=rgb(gcol(x,y));cx.fillRect(X,Y,k+1,k+1);
for(const[dx,dy]of A4){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=N||ny>=N||(bio(nx,ny)==b&&b!='w'))continue;const w=k*(.34+.3*rnd(x*3.7+dx*5.3,y*2.9+dy*3.1)),c=gcol(nx,ny).join(','),
g=cx.createLinearGradient(dx>0?X+k:dx<0?X:0,dy>0?Y+k:dy<0?Y:0,dx>0?X+k-w:dx<0?X+w:0,dy>0?Y+k-w:dy<0?Y+w:0);g.addColorStop(0,'rgba('+c+',.9)');g.addColorStop(1,'rgba('+c+',0)');cx.fillStyle=g;cx.fillRect(dx>0?X+k-w:X,dy>0?Y+k-w:Y,dx?w:k+1,dy?w:k+1);
/* rive : filet d'écume côté eau ; berge sombre et roseaux côté terre (jamais sur un chemin, pour ne pas barrer l'accès aux ponts) */
if((bio(nx,ny)=='w')!=isW){if(isW&&map[ny][nx]!='m'){const ex=dx>0?X+k-1:X+1,ey=dy>0?Y+k-1:Y+1;cx.strokeStyle='rgba(215,232,240,.26)';cx.lineWidth=1.2;cx.beginPath();if(dx){cx.moveTo(ex,Y);cx.lineTo(ex,Y+k)}else{cx.moveTo(X,ey);cx.lineTo(X+k,ey)}cx.stroke()}
else if(!isW&&!RD.has(key)&&b!='m'){const bw=k*.07;cx.fillStyle='rgba(28,20,12,.3)';cx.fillRect(dx>0?X+k-bw:X,dy>0?Y+k-bw:Y,dx?bw:k+1,dy?bw:k+1);
if((b=='c'||b=='f')&&r(40+dx*3+dy*5)>.4)for(let i=0;i<3;i++){const t=.2+.3*i+.1*r(44+i),px=dx?(dx>0?X+k*.92:X+k*.08):X+k*t,py=dy?(dy>0?Y+k*.92:Y+k*.08):Y+k*t;dline(px,py,px+(r(48+i)-.5)*3,py-k*.2,i%2?'#6a7a3a':'#4f5f2c',1.2)}}}}
for(let i=0;i<7;i++){cx.fillStyle=rnd(x*13+i,y*7+i)>.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.14)';cx.fillRect(X+rnd(x*3+i,y*5)*k,Y+rnd(x*7,y*3+i)*k,1.6,1.6)}
/* cendre accumulée : plaques grises, plus nombreuses vers le cœur du cercle */
const as=ASHG[y][x];if(!isW&&as>.18&&r(70)<as*1.1)for(let i=0;i<(as>.55?2:1);i++)ell(X+k*(.2+.6*r(71+i)),Y+k*(.25+.55*r(73+i)),k*(.14+.14*r(75+i)),k*(.07+.06*r(77+i)),'rgba(205,200,192,'+(.07+.13*as)+')',r(79+i)*3);
/* source de la rivière : l'eau jaillit de la roche (cascade) */
if(isW&&!BR.has(key)){let wn=0,wd=null;for(const[dx,dy]of A4){const u=x+dx,v=y+dy;if(u<0||v<0||u>=N||v>=N)wn+=2;else if(bio(u,v)=='w'){wn++;wd=[dx,dy]}}
if(wn==1){const sx=x-wd[0],sy=y-wd[1];if(sx>=0&&sy>=0&&sx<N&&sy<N&&map[sy][sx]=='m'){for(let i=-1;i<=1;i++){const ax=X+k*.5-wd[0]*k*.5-wd[1]*i*k*.2,ay=Y+k*.5-wd[1]*k*.5+wd[0]*i*k*.2;dline(ax,ay,ax+wd[0]*k*.75,ay+wd[1]*k*.75,'rgba(236,246,255,.6)',1.8)}ell(X+k*.5+wd[0]*k*.25,Y+k*.5+wd[1]*k*.25,k*.2,k*.1,'rgba(236,246,255,.3)')}}}
/* torrent de montagne : quelques crêtes d'écume là où la rivière traverse la roche */
if(isW&&!BR.has(key)&&A4.some(([dx,dy])=>pass(x+dx,y+dy)&&map[y+dy][x+dx]=='m'))for(let i=0;i<4;i++)ell(X+k*(.2+.6*r(100+i)),Y+k*(.15+.7*r(104+i)),k*.07,k*.022,'rgba(236,246,255,.38)');
if(!isW&&RD.has(key)){const mx=X+k/2,my=Y+k/2,[re,rcore]=LOOK.rd[b],seg=(col,h)=>{cx.fillStyle=col;cx.beginPath();cx.arc(mx,my,h,0,7);cx.fill();for(const[dx,dy]of A4)if(RD.has((x+dx)+','+(y+dy))){if(dx>0)cx.fillRect(mx,my-h,k/2+1,2*h);else if(dx<0)cx.fillRect(X,my-h,k/2+1,2*h);else if(dy>0)cx.fillRect(mx-h,my,2*h,k/2+1);else cx.fillRect(mx-h,Y,2*h,k/2+1)}};seg('rgba(24,16,8,.38)',k*.215);seg(re,k*.17);seg(rcore,k*.1)}
if(b=='v'){cx.fillStyle='rgba(165,140,100,.6)';cx.fillRect(X,Y+k*.8,k+1,k*.2);if(x==START[0])cx.fillRect(X+k*.42,Y,k*.16,k+1)}
if(b=='m')for(let i=0;i<3;i++){cx.fillStyle='#2e2e39';cx.beginPath();cx.ellipse(X+rnd(x+i,y*4)*k,Y+(.6+.35*rnd(x*4,y+i))*k,k*.07,k*.04,0,0,7);cx.fill()}}
function props(x,y,k){const X=x*k,Y=y*k,b=bio(x,y),key=x+','+y,r=i=>rnd(x*3.1+i*5.7,y*2.3+i*1.9),ri=REG[y][x],rd=RD.has(key);
if(b=='w'&&BR.has(key)){const hz=pass(x-1,y)&&pass(x+1,y),bx=hz?X-k*.12:X+k*.2,by=hz?Y+k*.22:Y-k*.12,bw=hz?k*1.24:k*.6,bh=hz?k*.56:k*1.24;cx.fillStyle='#6b4c2c';cx.fillRect(bx,by,bw,bh);cx.strokeStyle='rgba(30,18,8,.55)';cx.lineWidth=1;for(let i=1;i<6;i++){cx.beginPath();if(hz){cx.moveTo(bx+bw*i/6,by);cx.lineTo(bx+bw*i/6,by+bh)}else{cx.moveTo(bx,by+bh*i/6);cx.lineTo(bx+bw,by+bh*i/6)}cx.stroke()}
cx.fillStyle='#4a3320';if(hz){cx.fillRect(bx,by,bw,k*.07);cx.fillRect(bx,by+bh-k*.07,bw,k*.07)}else{cx.fillRect(bx,by,k*.07,bh);cx.fillRect(bx+bw-k*.07,by,k*.07,bh)}}
if(b=='m'){const mp=mpal(ri);if(!rd){let n=0;for(const[dx,dy]of A4){const u=x+dx,v=y+dy;if(u>=0&&v>=0&&u<N&&v<N&&map[v][u]=='m')n++}
for(let i=0;i<(n>=3?2:1);i++){const ax=X+k*(.25+.5*r(i+1)),h=k*(.55+.2*n)*(.8+.6*r(i+3)),by=Y+k*(.8+.18*r(i+5)),ay=by-h,w=h*(.6+.25*r(i+7))/mp.sharp,sl=ay+h*(.42+.16*r(i+9)),sr=ay+h*(.38+.2*r(i+11));
poly([[ax,ay],[ax-w*.55,sl],[ax-w,by],[ax+w,by],[ax+w*.5,sr]],mp.body);poly([[ax,ay],[ax-w*.55,sl],[ax-w,by],[ax+w*.1,by]],mp.lit);poly([[ax,ay],[ax+w*.5,sr],[ax+w,by],[ax+w*.1,by]],mp.shade);
if(n>=mp.snowMin&&h>k*.85){poly([[ax,ay],[ax-w*.3,ay+h*.3],[ax-w*.12,ay+h*.25],[ax,ay+h*.36],[ax+w*.14,ay+h*.26],[ax+w*.3,ay+h*.3],[ax+w*.16,ay+h*.2]],mp.snow[0]);poly([[ax,ay],[ax,ay+h*.36],[ax+w*.14,ay+h*.26],[ax+w*.3,ay+h*.3],[ax+w*.16,ay+h*.2]],mp.snow[1]);
if(mp.streak&&r(i+13)>.4){dline(ax-w*.04,ay+h*.06,ax-w*.12,ay+h*.3,'rgba(62,56,56,.4)',1.3);dline(ax+w*.1,ay+h*.1,ax+w*.16,ay+h*.26,'rgba(62,56,56,.3)',1)}}
cx.strokeStyle='rgba(15,15,25,.4)';cx.lineWidth=1;cx.beginPath();cx.moveTo(ax,ay+h*.3);cx.lineTo(ax-w*.15,by);cx.moveTo(ax+w*.05,ay+h*.4);cx.lineTo(ax+w*.45,by);cx.stroke()}
if(r(55)<mp.bones)bones(X,Y,k,x,y)}
else if(r(60)<mp.cairn)cairnMark(X,Y,k,x,y)}
if(b=='c'){const par=rnd(Math.floor(x/3)*2.3+1,Math.floor(y/3)*1.7+4)>.5,as=ASHG[y][x];cx.lineWidth=1.4;cx.strokeStyle='rgba(30,22,5,.3)';
/* sillons : par parcelles de 3 cases, tantôt horizontaux, tantôt verticaux */
for(let i=0;i<5;i++){const o=.1+.2*i;cx.beginPath();if(par){const xx=X+k*o;cx.moveTo(xx+Math.sin(y*1.3+i)*1.5,Y);cx.lineTo(xx+Math.sin((y+1)*1.3+i)*1.5,Y+k)}else{const yy=Y+k*o;cx.moveTo(X,yy+Math.sin(x*1.3+i)*1.5);cx.lineTo(X+k,yy+Math.sin((x+1)*1.3+i)*1.5)}cx.stroke()}
/* épis : dorés près du village, de plus en plus gris vers l'est */
cx.strokeStyle='rgba('+mixRgb([224,195,94],[178,172,152],as*.85).join(',')+',.8)';cx.lineWidth=1.4;for(let i=0;i<5;i++){const a=X+r(i)*k,c=Y+.12*k+r(i+8)*k*.8;cx.beginPath();cx.moveTo(a,c);cx.lineTo(a+r(i+3)*2-1,c-k*.18);cx.stroke()}
if(!rd&&!poi.has(key)&&!FOOT.has(key)&&r(70)>.972)scarecrow(X,Y,k,x,y)}
if(b=='v'){const tw=x==LOOK.tower[0]&&y==LOOK.tower[1];if(x==START[0]&&y==START[1]){cx.fillStyle='#8f8a7e';cx.beginPath();cx.ellipse(X+k*.5,Y+k*.58,k*.3,k*.2,0,0,7);cx.fill();cx.fillStyle='#1d3a55';cx.beginPath();cx.ellipse(X+k*.5,Y+k*.56,k*.2,k*.12,0,0,7);cx.fill();cx.fillStyle='#4a3320';cx.fillRect(X+k*.17,Y+k*.3,k*.04,k*.35);cx.fillRect(X+k*.79,Y+k*.3,k*.04,k*.35)}
else if(tw)tower(X,Y,k);
else hs(x,y).forEach(h=>{const a=X+h.u*k,c=Y+h.v*k,q=h.w*k;shd(a+q/2,c+q+1,q*.7);cx.fillStyle=h.wall;cx.fillRect(a,c+q*.45,q,q*.55);cx.fillStyle='rgba(0,0,0,.18)';cx.fillRect(a+q*.55,c+q*.45,q*.45,q*.55);if(h.ch){cx.fillStyle='#4a4038';cx.fillRect(a+q*.7,c+q*.02,q*.1,q*.25)}
poly([[a-q*.1,c+q*.5],[a+q/2,c-q*.12],[a+q*1.1,c+q*.5]],h.roof);poly([[a+q/2,c-q*.12],[a+q*1.1,c+q*.5],[a+q/2,c+q*.5]],'rgba(0,0,0,.25)');poly([[a+q/2,c-q*.12],[a+q*.2,c+q*.2],[a+q*.8,c+q*.2]],'rgba(205,200,195,.5)');cx.fillStyle='#2d1d12';cx.fillRect(a+q*.42,c+q*.72,q*.16,q*.28);
if(h.lit){cx.fillStyle='#ffd070';cx.fillRect(a+q*.15,c+q*.6,q*.18,q*.16)}else{cx.fillStyle='#241810';cx.fillRect(a+q*.15,c+q*.6,q*.18,q*.16);dline(a+q*.24,c+q*.6,a+q*.24,c+q*.76,'rgba(120,90,60,.6)',1)}
if(h.au){dline(a+q*1.02,c+q*.55,a+q*1.2,c+q*.55,'#2d1d12',1.2);cx.fillStyle='#caa24a';cx.fillRect(a+q*1.1,c+q*.58,q*.2,q*.14)}})}
/* forêt : sous-bois (pierre moussue, champignons luisants, tronc couché, yeux dans l'ombre) et buissons le long des lisières */
if(b=='f'){const lk=LOOK.reg[ri]||{};
if(r(80)<.25)ell(X+k*(.1+.8*r(81)),Y+k*(.75+.2*r(82)),k*(.06+.05*r(83)),k*.04,'rgba(78,84,76,.8)');
if(!rd&&r(84)<(lk.mush||.15))for(let i=0;i<3;i++){const px=X+k*(.15+.7*r(85)+.05*i),py=Y+k*(.8+.1*r(86)+.03*i);ell(px,py,k*.05,k*.03,'rgba(110,240,200,.2)');ell(px,py,1.6,1.6,'#9ff5d6')}
if(!rd&&r(87)<.12){const px=X+k*(.2+.6*r(88)),py=Y+k*(.78+.15*r(89));cx.save();cx.translate(px,py);cx.rotate((r(90)-.5)*.8);cx.fillStyle='#3a2a1c';cx.fillRect(-k*.12,-k*.025,k*.24,k*.05);ell(k*.12,0,k*.02,k*.025,'#53402c');cx.restore()}
if(!rd&&r(91)<(lk.eyes||.04)){const px=X+k*(.2+.6*r(92)),py=Y+k*(.45+.3*r(93)),ec=ri==4?'#ffcf4a':'#cfe0ff';ell(px+2,py,5,3,'rgba(0,0,0,.35)');ell(px,py,1.2,.9,ec);ell(px+4,py,1.2,.9,ec)}
for(const[dx,dy]of A4){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=N||ny>=N||bio(nx,ny)=='f'||bio(nx,ny)=='w')continue;for(let i=0;i<2;i++){const t=.28+.4*i+.08*r(95+i),bx=dx?(dx>0?X+k*.93:X+k*.07):X+k*t,by=dy?(dy>0?Y+k*.93:Y+k*.07):Y+k*t;ell(bx,by,k*.1,k*.07,'#1b3a24');ell(bx,by-k*.03,k*.07,k*.05,'#2a5434')}}}
/* pas nus qui partent du village vers l'est, puis décor du lieu d'intérêt de la case */
const fp=FOOT.get(key);if(fp&&b!='v'&&b!='w')fp.forEach(([u,v,ang,al])=>printAt(X+u*k,Y+v*k,k,ang,al));
const sp=poi.get(key);if(sp)siteArt(sp,X,Y,k,x,y)}
