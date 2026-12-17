/* Météo : cellules de tempête déterministes selon l'heure du jeu, liées aux biomes ; effets sur les cases et animations légères. */
let wxT=0,wc=[],wct=0;const EP=10800,NC=7,gt=()=>gameNow();
function wxCells(T){const g=(T==null?gt():T)/EP,out=[];for(let i=0;i<NC;i++){const sd=rnd(i*3.3,1.7),e=Math.floor(g+sd),ph=g+sd-e,r=j=>rnd(e*7.13+i*3.7+j*1.9,i*5.3+e*.37+j),x0=r(0)*N,y0=r(1)*N,b=map[Math.min(N-1,Math.floor(y0))][Math.min(N-1,Math.floor(x0))],ok=Object.keys(WX).filter(k=>WX[k].b.includes(b));
if(ok.length)out.push({x:x0+(r(3)-.5)*3*(ph-.5),y:y0+(r(4)-.5)*3*(ph-.5),r:2.8+2.2*r(2),t:ok[Math.floor(r(5)*ok.length)],it:Math.pow(Math.sin(Math.PI*ph),.6),sd:r(6)+i})}return out}
const WXC=()=>{const n=Date.now();if(n-wct>250){wc=wxCells();wct=n}return wc};
/* wxAt(x,y) : météo de l'instant (cache de 250 ms) ; wxAt(x,y,T) : météo à l'heure de jeu T, sans cache (étape C : une expédition rattrapée après une absence doit voir la météo de chaque case à SON heure). */
function wxAt(x,y,T){const b=bio(x,y);let best=null;for(const c of(T==null?WXC():wxCells(T))){if(c.it<.3||!WX[c.t].b.includes(b))continue;const d=Math.hypot(x+.5-c.x,y+.5-c.y);if(d<c.r&&(!best||d<best.d))best={t:c.t,d,c}}return best}
function wxHud(){const w=P&&wxAt(px,py);$('lcw').textContent=w?WX[w.t].e+' '+WX[w.t].n:'☀️ Temps calme'}
function wxDraw(ts,k){for(const c of WXC()){if(c.it<.05)continue;const X=(c.x-camx)*k,Y=(c.y-camy)*k,R=c.r*k;if(X<-R||Y<-R||X>sz+R||Y>mapH+R)continue;
const T=c.t,tn={neige:[215,228,255,.1],vent:[170,170,155,.07],orage:[22,28,48,.3]}[T],g=cx.createRadialGradient(X,Y,R*.2,X,Y,R);g.addColorStop(0,`rgba(${tn[0]},${tn[1]},${tn[2]},${tn[3]*c.it})`);g.addColorStop(1,`rgba(${tn[0]},${tn[1]},${tn[2]},0)`);cx.fillStyle=g;cx.fillRect(X-R,Y-R,R*2,R*2);
const n=Math.round(14*c.r*c.it);for(let i=0;i<n;i++){const u=rnd(i*1.7,c.sd*13),v=rnd(i*2.9,c.sd*7);let wx,wy;
if(T=='neige'){wx=c.x-c.r+2*c.r*u+Math.sin(ts/700+i)*.2;wy=c.y-c.r+2*c.r*((v+ts*.0002*(.6+u))%1)}
else if(T=='orage'){const f=(v+ts*.0012*(.7+u))%1;wy=c.y-c.r+2*c.r*f;wx=c.x-c.r+2*c.r*((u+f*.08)%1)}
else{wx=c.x-c.r+2*c.r*((u+ts*.0006*(.6+v))%1);wy=c.y-c.r+2*c.r*v+Math.sin(ts/500+i)*.15}
const d=Math.hypot(wx-c.x,wy-c.y),tx=Math.floor(wx),ty=Math.floor(wy);if(d>=c.r||tx<0||ty<0||tx>=N||ty>=N||!seen.has(tx+','+ty)||!WX[T].b.includes(bio(tx,ty)))continue;
const a=(1-d/c.r)*c.it,sx=(wx-camx)*k,sy=(wy-camy)*k;
if(T=='neige'){cx.fillStyle=`rgba(240,246,255,${.85*a})`;cx.beginPath();cx.arc(sx,sy,1+1.3*u,0,7);cx.fill()}
else if(T=='orage'){cx.strokeStyle=`rgba(175,195,235,${.5*a})`;cx.lineWidth=1;cx.beginPath();cx.moveTo(sx,sy);cx.lineTo(sx-2.5,sy+9);cx.stroke()}
else if(i%6==0){cx.fillStyle=`rgba(120,95,50,${.8*a})`;cx.fillRect(sx,sy,3,2)}else{cx.strokeStyle=`rgba(225,225,215,${.3*a})`;cx.lineWidth=1;cx.beginPath();cx.moveTo(sx,sy);cx.lineTo(sx+14,sy-1);cx.stroke()}}
if(T=='orage'){const q=ts/1000+c.sd*9,fp=q%6;if(fp<.18){const fa=(1-fp/.18)*c.it,gg=cx.createRadialGradient(X,Y,0,X,Y,R);gg.addColorStop(0,`rgba(230,238,255,${.34*fa})`);gg.addColorStop(1,'rgba(230,238,255,0)');cx.fillStyle=gg;cx.fillRect(X-R,Y-R,R*2,R*2);
cx.strokeStyle=`rgba(240,244,255,${.95*fa})`;cx.lineWidth=2;cx.beginPath();let bx=X+(rnd(Math.floor(q),1)-.5)*R*.7,by=Y-R*.8;cx.moveTo(bx,by);for(let j=0;j<6;j++){bx+=(rnd(Math.floor(q),j+3)-.5)*R*.25;by+=R*.28;cx.lineTo(bx,by)}cx.stroke()}}}}
