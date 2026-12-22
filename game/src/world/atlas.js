/* Atlas (refonte graphique, phase 3 — ZONE PILOTE) : carte dessinée à la main (parchemin, encre brun foncé, lumière en haut à gauche).
   Actif seulement avec RENDU « atlas » ET sur les cases de ATL_Z : il remplace ce que bake() (render.js) peint pour ces cases. Coordonnées, terrains, lieux, ressources,
   brouillard (seen, bakeFog), déplacements et zones de toucher sont ceux de l'ancien rendu, inchangés. Ancien rendu = repli (RENDU « atlas » éteint ou case hors zone).
   Hasard : rnd() seulement (pur), jamais Math.random. Rien n'est peint hors des cases découvertes (clip) : une case inconnue reste du vélin vierge. Tout est peint une fois, dans le cache. */
const ATL_Z=[0,0,N-1,N-1],ATL_VEL=[226,210,172],ATL_INK='#3b2616';   /* x0, y0, x1, y1 inclus : phase 3.3 = toute la carte (pilote 3.2 : [0,0,15,12]). Les tests réduisent ATL_Z pour vérifier la couture avec l'ancien rendu */
const atlOn=()=>RENDU.on('atlas'),atlZ=(x,y)=>atlOn()&&x>=ATL_Z[0]&&x<=ATL_Z[2]&&y>=ATL_Z[1]&&y<=ATL_Z[3]&&bio(x,y)!='w',atlFog=()=>atlOn()?ATL_VEL:[7,5,10];
const ATL_W={f:[118,148,86,.36],m:[160,148,126,.22],v:[222,196,128,.34],c:[206,186,112,.26]};   /* lavis de biome : couleur + force */
let atlG=null;const atlGrain=()=>atlG||(atlG=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const z=c.getContext('2d'),im=z.createImageData(64,64);for(let i=0;i<4096;i++){const v=rnd(i%64*1.3,Math.floor(i/64)*2.7);im.data.set([80,52,26,v>.55?(v-.55)*110:0],i*4)}z.putImageData(im,0,0);return cx.createPattern(c,'repeat')})());
/* l'ancien dessin laisse son état (transparence, tirets, bouts de trait…) : chaque passe atlas repart d'un état neuf, jamais de celui des cases voisines */
const atlReset=()=>{cx.globalAlpha=1;cx.globalCompositeOperation='source-over';cx.setLineDash([]);cx.lineCap='butt';cx.lineJoin='miter';cx.shadowBlur=0;cx.shadowColor='rgba(0,0,0,0)'};
const atlC=(x,y,k)=>[x*k+k*(.5+(rnd(x*2.3,y*1.7)-.5)*.3),y*k+k*(.5+(rnd(x*1.9,y*2.9)-.5)*.3)];
/* chemin de terre : de chaque case de route vers le milieu de chaque côté voisin (deux moitiés qui se rejoignent), tracé sinueux */
function atlRoad(x,y,k){if(!RD.has(x+','+y))return;const[c,d]=atlC(x,y,k),L=[];A4.forEach(([dx,dy])=>{if(RD.has((x+dx)+','+(y+dy))&&bio(x+dx,y+dy)!='w')L.push([x*k+k*(.5+dx*.5),y*k+k*(.5+dy*.5)])});
 const bend=(ex,ey)=>[(c+ex)/2+(rnd(ex,ey)-.5)*k*.58,(d+ey)/2+(rnd(ey,ex)-.5)*k*.58],stroke=(ex,ey)=>{const[qx,qy]=bend(ex,ey);cx.beginPath();cx.moveTo(c,d);cx.quadraticCurveTo(qx,qy,ex,ey);cx.stroke()};
 cx.lineCap='round';cx.lineJoin='round';[[k*.46,'rgba(97,62,32,.78)'],[k*.34,'#c8a46e'],[k*.065,'rgba(246,229,190,.82)']].forEach(([w,col])=>{cx.strokeStyle=cx.fillStyle=col;cx.lineWidth=w;cx.beginPath();cx.arc(c,d,w/2,0,7);cx.fill();L.forEach(([ex,ey])=>stroke(ex,ey))});
 cx.strokeStyle='rgba(91,58,32,.68)';cx.lineWidth=Math.max(.8,k*.032);cx.setLineDash([k*.09,k*.065,k*.04,k*.12]);cx.lineDashOffset=(rnd(x*2.1,y*3.7)-.5)*k*.16;L.forEach(([ex,ey])=>stroke(ex,ey));cx.setLineDash([]);cx.lineDashOffset=0;cx.lineCap='butt'}
function atlGround(x,y,k){atlReset();const X=x*k,Y=y*k,b=bio(x,y),w=ATL_W[b],sn=(a,c)=>seen.has(clampI(a)+','+clampI(c));cx.fillStyle='rgb('+ATL_VEL+')';cx.fillRect(X,Y,k+1,k+1);
 if(w){const l=sn(x-1,y)?k*.45:0,t=sn(x,y-1)?k*.45:0,r=sn(x+1,y)?k*.45:0,e=sn(x,y+1)?k*.45:0,gx=X+k/2,gy=Y+k/2,g=cx.createRadialGradient(gx,gy,0,gx,gy,k*.95),c=(b=='c'||b=='v'?mixRgb(w.slice(0,3),[160,154,138],.5*ASHG[y][x]):w.slice(0,3)).join(',');   /* le lavis ne déborde que vers les cases découvertes */
  cx.save();cx.beginPath();cx.rect(X-l,Y-t,k+l+r+1,k+t+e+1);cx.clip();g.addColorStop(0,'rgba('+c+','+w[3]*(.85+.3*rnd(x*1.7,y*3.1))*(b=='c'?1+(atlN(x*.3+11,y*.3+5)-.5)*.9:1)+')');g.addColorStop(1,'rgba('+c+',0)');cx.fillStyle=g;cx.fillRect(X-k,Y-k,k*3,k*3);cx.restore()}
 cx.fillStyle=atlGrain();cx.fillRect(X,Y,k+1,k+1);atlRoad(x,y,k)}
/* ---------- Phase 3.2 : finition graphique du pilote ----------
   Villages (toitures fusionnées), forêts (massifs, mélange feuillus / conifères), montagnes (crêtes variées, hachures), couture avec l'ancien rendu.
   Tout est déterministe (rnd, atlR, atlN ; aucun aléa). Les graines ne dépendent QUE des coordonnées de case (jamais des pixels : le dessin ne change pas
   quand l'écran tourne) et tout est peint une fois, dans le cache de bake(). */
const atlN=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),s=t=>t*t*(3-2*t),h=(a,b)=>rnd(a*1.7+3,b*2.3+1),p=s(x-i),q=s(y-j),a=h(i,j);return a+(h(i+1,j)-a)*p+(h(i,j+1)-a)*q+(a-h(i+1,j)-h(i,j+1)+h(i+1,j+1))*p*q},   /* bruit de valeur lisse 0..1 : variations lentes */
 atlL=(a,b,t)=>a+(b-a)*t,atlMx=(a,b,t)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t))+')',atlCl=(v,a,b)=>Math.max(a,Math.min(b,v));
/* montagne : silhouette irrégulière à l'encre (sommet principal + épaule, pentes convexes ou aiguës), face éclairée claire (gauche), face à l'ombre hachurée (droite),
   couloirs et hachures de contour, neige sur les hauts sommets, éboulis au pied. (bx,by) = pied, w largeur, h hauteur, dg = danger 0..1 (Pics de Cendre : plus aigu, plus sombre) */
function atlPeak(bx,by,w,h,q,dg,snow,k,ms){
 const T=12,tm=.32+.36*q(1),hill=h<k*.7,p=hill?.5+.22*q(2):1+dg*.3+(q(2)-.5)*.35,jg=h*(hill?.02:.03+.045*dg),two=!hill&&q(3)>.4,t2=tm>.5?tm-.3-.1*q(4):tm+.3+.1*q(4),h2=h*(.5+.28*q(5)),S=[];
 for(let i=0;i<=T;i++){const t=i/T,a=t<tm?t/tm:(1-t)/(1-tm),b=two?Math.max(0,1-Math.abs(t-t2)/.2):0,H=Math.max(h*Math.pow(a,p),h2*b)+(i&&i<T?(rnd(i*3.7+q(6)*40,q(21)*50)-.5)*jg*2:0);S.push([bx-w/2+w*t,by-Math.max(0,H)])}
 const si=S.reduce((m,s,i)=>s[1]<S[m][1]?i:m,0),sm=S[si],rb=[bx+(q(7)-.5)*w*.3,by],Lf=S.slice(0,si+1).concat([rb]),Sh=S.slice(si).concat([rb]),
  tn=a=>a.map((v,i)=>v+ms.rk[i]*.7),c1=atlMx(tn([203,187,148]),tn([190,174,138]),dg*.6),c2=atlMx(tn([157,139,104]),tn([138,121,92]),dg*.7);
 cx.fillStyle='rgba(70,46,22,.2)';cx.beginPath();cx.ellipse(bx+w*.2,by,w*.55,Math.max(2,w*.09),0,0,7);cx.fill();
 poly(Lf,c1);const g=cx.createLinearGradient(0,sm[1],0,by);g.addColorStop(0,c2);g.addColorStop(1,atlMx(tn([157,139,104]),[118,102,76],.22+dg*.25));poly(Sh,g);
 cx.save();atlPl(Sh);cx.clip();cx.strokeStyle='rgba(59,38,22,'+(.62+.18*dg)+')';cx.lineWidth=Math.max(.9,k*.028);cx.beginPath();   /* hachures d'encre : pentes d'ombre, espacement et longueur irréguliers */
 const E=S.slice(si),nh=hill?4:Math.round(7+h/k*4);
 for(let s=1;s<=nh;s++){const f=(s-.5+(rnd(s*2.9,q(8)*30)-.5)*.6)/nh*(E.length-1),i0=Math.min(E.length-2,Math.floor(f)),u=f-i0,a=atlL(E[i0][0],E[i0+1][0],u),c=atlL(E[i0][1],E[i0+1][1],u),l=.3+.6*rnd(s*5.1,q(9)*20);
  cx.moveTo(a,c);cx.quadraticCurveTo(a-w*.1*l,c+h*.3*l,a-w*.27*l-w*.04,c+h*.55*l)}
 if(!hill&&dg>.3)for(let s=0;s<Math.round(4+6*dg);s++){const t=.35+.6*rnd(s*3.3,q(10)*20),a=bx+w*(.02+.4*t)-w*.1,c=by-h*(.05+.3*rnd(s*7.7,q(11)*20));cx.moveTo(a,c);cx.lineTo(a+w*.12,c-h*.06)}   /* contre-hachures : l'ombre est plus dense au pied des Pics */
 cx.stroke();
 if(ms.st){cx.strokeStyle='rgba(52,44,40,.2)';cx.lineWidth=Math.max(1.2,w*.045);cx.beginPath();for(let s=0;s<2;s++){const a=sm[0]+w*(.05+.11*s)+(q(24)-.5)*w*.06;cx.moveTo(a,sm[1]+h*.06);cx.quadraticCurveTo(a+w*.05,sm[1]+h*.45,a+w*.02*(s+1)+w*.04,by-h*.04)}cx.stroke()}   /* traînées de cendre sur la face d'ombre des Pics de Cendre */
 cx.restore();
 cx.save();atlPl(Lf);cx.clip();cx.strokeStyle='rgba(59,38,22,.5)';cx.lineWidth=Math.max(.7,k*.019);cx.beginPath();   /* cadrés dans la face éclairée : certains couloirs descendaient sous la base du pic (défaut de la 3.2) */   /* couloirs et hachures de contour sur la face éclairée */
 for(let s=0;s<(hill?1:2+Math.floor(q(12)*2.99));s++){const i=Math.max(0,si-1-s%Math.max(1,si)),a=S[i][0]+w*.05,c=S[i][1]+h*.05,l=.25+.4*rnd(s*4.1,q(13)*20);cx.moveTo(a,c);cx.quadraticCurveTo(a-w*.03,c+h*l*.5,a-w*.05*(s+1),c+h*l)}
 for(let i=1;i<si;i++)if(rnd(i*6.1,q(14)*20)>.35){cx.moveTo(S[i][0]+w*.012,S[i][1]+h*.02);cx.lineTo(S[i][0]+w*.06,S[i][1]+h*.08)}cx.stroke();cx.restore();
 if(snow){const th=by-h*(.66+.1*q(15)),C=[];for(let i=0;i<S.length;i++){const a=S[i],b=S[i+1];if(a[1]<=th)C.push(a);if(b&&(a[1]<=th)!=(b[1]<=th)){const t=(th-a[1])/(b[1]-a[1]);C.push([atlL(a[0],b[0],t),th])}}
  if(C.length>2){const a=C[0],b=C[C.length-1];for(let i=1;i<=4;i++)C.push([atlL(b[0],a[0],i/5),th+(i%2?1:-.4)*h*.07*(.5+q(16+i))]);poly(C,atlMx(hexRgb(ms.sn[0]),[252,248,234],.5));cx.save();atlPl(Sh);cx.clip();cx.fillStyle='rgba(124,108,84,.3)';atlPl(C);cx.fill();cx.restore()}}
 cx.strokeStyle=ATL_INK;cx.lineJoin='round';cx.lineWidth=Math.max(1.2,k*.045);cx.beginPath();S.forEach(([a,c],i)=>i?cx.lineTo(a,c):cx.moveTo(a,c));cx.stroke();   /* contour, puis arête */
 cx.lineWidth=Math.max(.7,k*.018);cx.beginPath();cx.moveTo(sm[0],sm[1]);cx.quadraticCurveTo(atlL(sm[0],rb[0],.4)+w*.04*(q(17)-.5),atlL(sm[1],by,.5),rb[0],by);cx.stroke();
 cx.fillStyle='rgba(59,38,22,.4)';for(let i=0;i<4;i++){cx.fillRect(bx+(rnd(i*2.1,q(18)*30)-.5)*w*.9,by+k*.01+rnd(i*3.7,q(19)*30)*k*.05,Math.max(1,k*.014),Math.max(1,k*.014))}   /* éboulis */
 if(q(22)<ms.cr*.5){const u=bx+w*(.28+.2*q(23)),v=by+k*.03;cx.fillStyle='#b8ab94';cx.strokeStyle=ATL_INK;cx.lineWidth=Math.max(.6,k*.012);[[0,0,.045],[.01,-.04,.032],[0,-.075,.022]].forEach(([a,b,r])=>{cx.beginPath();cx.ellipse(u+a*k,v+b*k,r*k*1.2,r*k*.85,0,0,7);cx.fill();cx.stroke()})}   /* cairn au pied (Mont Désolé surtout) */
 if(ms.sm&&h>k*1.5&&q(20)>.4){cx.strokeStyle='rgba(88,78,68,.3)';cx.lineWidth=Math.max(1,k*.02);cx.lineCap='round';cx.beginPath();cx.moveTo(sm[0],sm[1]-k*.04);cx.bezierCurveTo(sm[0]+k*.1,sm[1]-k*.25,sm[0]-k*.08,sm[1]-k*.4,sm[0]+k*.12,sm[1]-k*.6);cx.stroke();cx.lineCap='butt'}}   /* fumerolle de cendre : un trait très discret sur quelques cimes */
/* identité des massifs (REG) : Pics de Cendre = hauts, sombres, fumerolles, neige cendrée ; Crocs du Nord = aiguilles étroites, très enneigées, roche bleutée ; Mont Désolé = bas, larges, presque sans neige (snowMin 3), cairns.
   H hauteur, dg densité d'ombre, w largeur, sn seuil de neige (× k). Palette, neige, cairns : LOOK.reg via mpal(). */
const ATL_MS={5:{H:1.3,dg:1,w:.88,sn:1.15,sm:1},6:{H:1.08,dg:.86,w:.7,sn:.9},7:{H:.8,dg:.5,w:1.2,sn:1.85}};
/* crêtes de la case : 1 à 3 pics de tailles très différentes, le relief suit un bruit lent (massifs, vallées, avant-monts aux lisières) ; pieds répartis sur 0,5 case (pas de rangées) ; l'identité vient du massif de la case (REG) */
function atlMount(x,y,k,I){
 const rg=REG[y][x],M=ATL_MS[rg]||{H:1,dg:.45+.55*atlCl((x-7)/8,0,1),w:1,sn:1.3},mp=mpal(rg),lk=LOOK.reg[rg]||{},ms={rk:lk.rock||[0,0,0],sn:mp.snow,sm:!!M.sm,st:mp.streak,cr:mp.cairn},
  r=atlR(x,y),mz=atlN(x*.42+2,y*.42+9),ed=[[0,-1],[1,0],[0,1],[-1,0]].filter(([a,b])=>atlK(x+a,y+b)&&bio(x+a,y+b)!='m').length,n=1+(r(1)>.45?1:0)+(r(2)>.9?1:0);
 for(let i=0;i<n;i++){const q=atlR(x*1.9+i*3.3,y*2.1+i*1.7),hh=Math.min(2.9,(.42+1.3*mz*(.5+.9*q(1)))*(1-.2*Math.min(ed,3))*M.H*(q(9)>.8?.55:1)*(i==0&&r(3)>.92?1.3:1)),h=k*Math.max(.4,hh),hill=h<k*.7,
   w=h*(hill?1.5:(.62+.5*q(2))*M.w)+k*(hill?.55:.4),bx=x*k+k*(.1+.8*q(3)),by=y*k+k*(.5+.55*q(4)),sn=h>k*M.sn&&(mp.snowMin<3||ed==0);
  const dgi=M.dg*(.7+.3*q(10)),ox=.62*w,oy=1.1*h+(ms.sm&&h>k*1.5?.6:.1)*k,e=atlSprite('P'+x+','+y+','+i+'|'+h.toFixed(2)+'|'+w.toFixed(2)+'|'+(sn?1:0)+'|'+dgi.toFixed(3),1.44*w,oy+.12*w+.06*k+3,ox,oy,dd(),()=>atlPeak(ox,oy,w,h,q,dgi,sn,k,ms));   /* un sprite par pic (clé : case, rang, hauteur, largeur, neige, ombre) : la hauteur change quand un voisin est découvert, d'où une nouvelle clé */
  I.push({x:bx,y:by,f:()=>atlBlit(e,bx,by)})}}
/* arbre : (a,c) = pied, s = taille, q = graine stable (cases, pas pixels), mx = part de conifères alentour (bruit lent) ; kd 1 = mort (encre seule), 2 = cendré.
   Conifère : étages à bords irréguliers, silhouette d'un seul trait ; feuillu : masse de lobes dont seul le contour extérieur est encré ; tailles, teintes et inclinaisons varient. */
function atlTreeV(a,c,s,kd,q,mx){
 cx.fillStyle='rgba(70,46,22,.2)';cx.beginPath();cx.ellipse(a+s*.35,c+1,s*.7,s*.2,0,0,7);cx.fill();cx.strokeStyle=ATL_INK;cx.lineWidth=Math.max(.8,s*.1);cx.lineJoin='round';
 if(kd==1){const e=s*.2*(q(1)-.5);cx.beginPath();cx.moveTo(a,c);cx.quadraticCurveTo(a+s*.1,c-s,a+e,c-s*1.7);[[.5,-1,.5],[.7,1,.45],[.85,-1,.3]].forEach(([t,d,l])=>{const bx=a+e*t,by=c-s*1.7*t;cx.moveTo(bx,by);cx.lineTo(bx+d*s*l,by-s*l*.6)});cx.stroke();return}
 const pin=q(2)<.1+.8*mx,ash=kd==2,dv=(q(3)-.5)*30,tn=(v,i)=>Math.max(0,Math.min(255,Math.round(v+dv+(i==1?(q(4)-.5)*14:0)))),
  col=(A,B)=>[A,B].map(m=>'rgb('+m.map(tn)+')'),co=ash?col([178,184,152],[211,214,180]):pin?col([91,122,74],[134,164,104]):col([111,145,80],[163,189,119]);
 cx.fillStyle='#4a3220';cx.fillRect(a-s*.07,c-s*(pin?.3:.55),s*.14,s*(pin?.32:.57));
 if(pin){const T=3+(q(5)>.5?1:0)+(q(6)>.82?1:0),top=c-s*(2.15+.55*q(7)),bot=c-s*.35,H=bot-top,ln=(q(8)-.5)*s*.3,Lf=[[a+ln,top]],Rt=[[a+ln,top]],Y=t=>top+H*(t+1)/T;
  for(let t=0;t<T;t++){const f=(t+1)/T,hl=s*(.28+.56*f)*(.88+.24*q(10+t)),hr=s*(.28+.56*f)*(.88+.24*q(20+t)),yb=Y(t),sk=H/T*.14;Lf.push([a+ln*(1-f)-hl,yb]);Rt.push([a+ln*(1-f)+hr,yb]);
   if(t<T-1){Lf.push([a+ln*(1-f)-hl*(.5+.12*q(30+t)),yb-sk]);Rt.push([a+ln*(1-f)+hr*(.5+.12*q(40+t)),yb-sk])}}
  const P=Lf.concat(Rt.slice(1).reverse());poly(P,co[0]);poly(Lf.concat([[a+ln*.1,Y(T-1)]]),co[1]);
  cx.beginPath();P.forEach(([u,v],i)=>i?cx.lineTo(u,v):cx.moveTo(u,v));cx.closePath();cx.stroke();
  cx.lineWidth=Math.max(.6,s*.05);cx.globalAlpha=.55;cx.beginPath();for(let t=0;t<T-1;t++){const l=Lf[2+2*t],r=Rt[2+2*t];cx.moveTo(l[0],l[1]);cx.quadraticCurveTo(a,l[1]+s*.1,r[0],r[1])}cx.stroke();cx.globalAlpha=1;return}
 const nl=4+Math.floor(q(5)*3.99),R0=s*(.74+.36*q(6)),as=.82+.4*q(7),y0=c-s*(1.3+.3*q(8)),B=[],lw=Math.max(.8,s*.1);
 for(let i=0;i<nl;i++){const an=i/nl*6.283+q(10+i)*.9,d=R0*(.28+.5*q(20+i));B.push([a+Math.cos(an)*d*1.15,y0+Math.sin(an)*d*as,R0*(.5+.3*q(30+i))])}B.push([a+(q(9)-.5)*R0*.3,y0-R0*.08,R0*.76]);
 cx.fillStyle=ATL_INK;cx.beginPath();B.forEach(([u,v,r])=>{cx.moveTo(u+r+lw*.55,v);cx.arc(u,v,r+lw*.55,0,7)});cx.fill();cx.fillStyle=co[0];cx.beginPath();B.forEach(([u,v,r])=>{cx.moveTo(u+r,v);cx.arc(u,v,r,0,7)});cx.fill();
 cx.fillStyle=co[1];cx.beginPath();B.forEach(([u,v,r],i)=>{if(v<=y0+R0*.1&&i%2==0||i==B.length-1){cx.moveTo(u-r*.22+r*.55,v-r*.3);cx.arc(u-r*.22,v-r*.3,r*.55,0,7)}});cx.fill();
 cx.strokeStyle='rgba(59,38,22,.5)';cx.lineWidth=Math.max(.6,s*.045);cx.beginPath();B.forEach(([u,v,r],i)=>{if(i%2==1||i==B.length-1){cx.moveTo(u+r*.98*Math.cos(.12*Math.PI),v+r*.98*Math.sin(.12*Math.PI));cx.arc(u,v,r*.98,.12*Math.PI,.82*Math.PI)}});cx.stroke();   /* arcs de lobes : la couronne se lit comme un nuage de feuillage */
 cx.strokeStyle='rgba(59,38,22,.3)';cx.beginPath();for(let i=0;i<4+Math.floor(q(40)*3);i++){const u=a+R0*(.05+.6*q(41+i)),v=y0+R0*(.05+.55*q(51+i));cx.moveTo(u,v);cx.lineTo(u+s*.13,v+s*.11)}cx.stroke()}   /* hachures d'ombre, côté droit */
/* sprites d'arbres (phase 3.3) : atlTreeV dessine un arbre UNE fois par « look » (type, variante 0-4, teinte 0-2, taille arrondie à ±10 %) dans une feuille 1024² ;
   chaque arbre du bake n'est alors qu'un drawImage aligné sur le pixel (aucun rééchantillonnage). Le look dépend de la graine de case (jamais de Math.random ni des pixels) :
   identique après rotation ou rechargement. Les feuilles sont recréées quand k·d change (rotation, redimensionnement). */
let atlSp=new Map(),atlSS=[],atlSq=0,atlT=0;
function atlSprite(key,w,h,ox,oy,d,draw){
 let e=atlSp.get(key);if(e)return e;
 const W=Math.ceil(w*d),H=Math.ceil(h*d);let S=atlSS[atlSS.length-1];
 if(S&&S.x+W>1024){S.y+=S.r+1;S.x=0;S.r=0}
 if(!S||S.y+H>1024){const cv=document.createElement('canvas');cv.width=cv.height=1024;S={cv,z:cv.getContext('2d'),x:0,y:0,r:0};atlSS.push(S)}
 e={S,x:S.x,y:S.y,w:W,h:H,ox,oy};S.x+=W+1;S.r=Math.max(S.r,H);atlSp.set(key,e);
 const m=cx;cx=S.z;cx.save();cx.setTransform(d,0,0,d,e.x,e.y);cx.beginPath();cx.rect(0,0,W/d,H/d);cx.clip();atlReset();draw();cx.restore();cx=m;return e}
const ATL_TX={1:[1.2,2,.6],p:[1.2,2.95,.5],b:[2,3.45,.8]};   /* demi-largeur, hauteur, profondeur d'un arbre (en tailles s) : mort, conifère, feuillu */
/* atlTreeSpr crée (si besoin) et renvoie le sprite : appelée à la collecte des décors, donc AVANT tout dessin (une feuille modifiée entre deux drawImage serait recopiée à chaque fois) ;
   atlBlit pose le sprite en pixels entiers sous matrice identité (chemin de copie rapide du raster, sans filtrage). */
function atlTreeSpr(s,kd,q,mx){
 const d=dd(),pin=kd!=1&&q(2)<.1+.8*mx,sb=Math.round(Math.log(s/4)/Math.log(1.2)),bs=4*Math.pow(1.2,sb),v=Math.floor(q(60)*5),tb=kd==1?0:Math.min(2,Math.floor(q(3)*3)),
  [hw,tp,bt]=ATL_TX[kd==1?1:pin?'p':'b'].map(t=>t*bs);
 return atlSprite(kd+(pin?'p':'b')+v+tb+'_'+sb,2*hw,tp+bt,hw,tp,d,()=>{const z=atlR(v*3.17+kd*13+(pin?7:0),tb*5.3+1.7);atlTreeV(hw,tp,bs,kd,j=>j==2?(pin?.05:.95):j==3?[.12,.5,.88][tb]:z(j),.5)})}
function atlBlit(e,a,c){const d=dd(),X=Math.round((a-e.ox)*d+atlT),Y=Math.round((c-e.oy)*d+atlT);cx.setTransform(1,0,0,1,0,0);cx.drawImage(e.S.cv,e.x,e.y,e.w,e.h,X,Y,e.w,e.h);cx.setTransform(d,0,0,d,atlT,atlT)}
const atlTree=(a,c,s,kd,q,mx)=>atlBlit(atlTreeSpr(s,kd,q,mx),a,c);
/* massif de forêt : lavis vert irrégulier sous les arbres (taches qui débordent des cases, plus sombres au cœur) → lisière organique, jamais une grille */
function atlMass(k){
 for(let y=ATL_Z[1];y<=Math.min(ATL_Z[3],N-1);y++)for(let x=ATL_Z[0];x<=Math.min(ATL_Z[2],N-1);x++){if(!atlZ(x,y)||!atlK(x,y)||bio(x,y)!='f')continue;const r=atlR(x*1.3,y*1.9),n=[[0,-1],[1,0],[0,1],[-1,0]].filter(([a,b])=>atlK(x+a,y+b)&&bio(x+a,y+b)=='f').length,
   o=(a,b)=>atlK(x+a,y+b)&&bio(x+a,y+b)!='w'?k*.9:0;   /* le lavis ne déborde que vers les cases découvertes qui ne sont pas de l'eau */
  cx.save();cx.beginPath();cx.rect(x*k-o(-1,0),y*k-o(0,-1),k+o(-1,0)+o(1,0),k+o(0,-1)+o(0,1));cx.clip();
  for(let i=0;i<3;i++){cx.fillStyle='rgba(88,116,64,'+(.17+.1*r(i))+')';cx.beginPath();cx.ellipse((x+.2+.6*r(i+3))*k,(y+.35+.5*r(i+6))*k,k*(.42+.3*r(i+9)),k*(.3+.22*r(i+12)),(r(i+15)-.5)*1.2,0,7);cx.fill()}
  if(n>=3){cx.fillStyle='rgba(52,80,44,.16)';cx.beginPath();cx.ellipse((x+.5)*k,(y+.6)*k,k*.5,k*.36,0,0,7);cx.fill()}cx.restore()}}
/* village : massif de toitures fusionnées vu de haut (rouge sombre, brun) — des groupes d'orientations, de tailles et de formes variées (toits à double pente, ailes en L, annexes),
   une ombre commune, des liaisons avec les cases-village voisines ; aucun toit ne couvre la route ; détails discrets (une cheminée de temps en temps). Les lieux se lisent par le texte et l'interface. */
const ATL_ROOF=['#8a2b24','#6e2420','#7c4b32','#5e3d2a'];
function atlRoof(bx,by,L,W,th,rf,k,q,ch,hip){
 const c=Math.cos(th),s=Math.sin(th),P=(u,v)=>[bx+u*c-v*s,by+u*s+v*c],A=P(-L/2,-W/2),B=P(L/2,-W/2),C=P(L/2,W/2),D=P(-L/2,W/2),E=P(-L/2,0),F=P(L/2,0),O=P(0,0),lit=-.55*s+.83*c>0,ink='rgba(59,38,22,.76)';   /* la moitié tournée vers la lumière (haut-gauche) est claire */
 cx.lineWidth=Math.max(.8,k*.019);cx.lineJoin='round';cx.strokeStyle=ink;
 cx.fillStyle='#d7c49a';atlPl([[A[0],A[1]+k*.032],[B[0],B[1]+k*.032],[C[0],C[1]+k*.032],[D[0],D[1]+k*.032]]);cx.fill();   /* liseré de mur sous le toit */
 poly([A,B,C,D],rf);
 if(hip){[[A,B],[B,C],[C,D],[D,A]].forEach(([u,v])=>{const nx=(u[0]+v[0])/2-bx,ny=(u[1]+v[1])/2-by,l=-.55*nx-.83*ny>0;poly([u,v,O],l?'rgba(255,226,180,.12)':'rgba(30,12,8,.26)')});   /* toit en pyramide : quatre pans */
  cx.strokeStyle=ink;cx.lineWidth=Math.max(.6,k*.014);atlPl([A,O,C]);cx.stroke();atlPl([B,O,D]);cx.stroke()}
 else{poly(lit?[E,F,C,D]:[A,B,F,E],'rgba(30,12,8,.24)');poly(lit?[A,B,F,E]:[E,F,C,D],'rgba(255,226,180,.12)');
  cx.strokeStyle='rgba(30,12,8,.28)';cx.lineWidth=Math.max(.5,k*.01);cx.beginPath();for(const v of[.2,.34,.46]){const a=P(-L*.42,lit?v*W:-v*W),b=P(L*.42,lit?v*W:-v*W);cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1])}cx.stroke();   /* rangs de tuiles, côté ombre */
  cx.strokeStyle=ink;cx.lineWidth=Math.max(.6,k*.016);cx.globalAlpha=.7;atlPl([E,F]);cx.stroke();cx.globalAlpha=1}
 cx.strokeStyle=ink;cx.lineWidth=Math.max(.8,k*.019);atlPl([A,B,C,D]);cx.closePath();cx.stroke();
 if(ch){const h=P(L*.3,-W*.12);cx.fillStyle='#4a3a30';cx.fillRect(h[0]-k*.015,h[1]-k*.03,k*.04,k*.045)}}
function atlRoofs(x,y,k,I){
 const r=atlR(x,y),V=(a,b)=>atlK(a,b)&&bio(a,b)=='v',onR=(u,v)=>{const i=Math.floor(u/k),j=Math.floor(v/k);return onRd(i,j,u/k-i,v/k-j)},th0=(atlN(x*.6+3,y*.6+8)-.5)*1.5,c0=Math.floor(r(6)*4),Bk=[],Gd=[];
 for(let gi=0;gi<9;gi++){const q=atlR(x*1.3+gi*.37,y*1.7+gi*.53);if(q(0)<.28){if(q(0)<.12)Gd.push({x:(x+.2+.3*(gi%3))*k,y:(y+.22+.3*Math.floor(gi/3))*k,L:k*(.26+.1*q(1)),W:k*(.18+.06*q(2))});continue}   /* cases vides = ruelles, cours ; quelques-unes sont des jardins clos */
  const L=k*(.4+.22*q(3));Bk.push({x:(x+.2+.3*(gi%3)+(q(1)-.5)*.2)*k,y:(y+.22+.3*Math.floor(gi/3)+(q(2)-.5)*.2)*k,L,W:L*(.55+.25*q(4)),th:th0+(q(5)>.88?1.5708:0)+(q(6)-.5)*.3,hip:q(13)>.84,rf:q(7)>.6?ATL_ROOF[Math.floor(q(8)*4)]:ATL_ROOF[c0],q})}
 [[1,0],[0,1]].forEach(([dx,dy])=>{if(!V(x+dx,y+dy))return;const q=atlR(x*2.9+dx*7+dy*3,y*3.3+dy*5+dx*2),t=.3+.4*q(1);   /* liaison avec la case voisine : mêmes graines des deux côtés */
  Bk.push({x:(x+.5+dx*.5+(dy?(t-.5)*.6:0))*k,y:(y+.5+dy*.5+(dx?(t-.5)*.6:0))*k,L:k*(.36+.22*q(2)),W:k*(.2+.12*q(3)),th:th0+(dx?0:1.5708)*(q(4)>.5?1:0)+(q(5)-.5)*.3,rf:ATL_ROOF[Math.floor(q(6)*4)],q})});
 const B2=Bk.filter(b=>![[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]].some(([u,v])=>onR(b.x+(u*b.L)*Math.cos(b.th)-(v*b.L)*Math.sin(b.th),b.y+(u*b.L)*Math.sin(b.th)+(v*b.L)*Math.cos(b.th)))).sort((p,q)=>p.y-q.y);   /* rien sur la route */
 if(!B2.length)return;
 I.push({x:(x+.5)*k,y:(y-1)*k,f:()=>{cx.fillStyle='rgba(140,108,70,.13)';cx.beginPath();cx.ellipse((x+.5)*k,(y+.52)*k,k*.62,k*.5,th0,0,7);cx.fill();Gd.forEach(g=>{const c=Math.cos(th0),s=Math.sin(th0),P=(u,v)=>[g.x+u*c-v*s,g.y+u*s+v*c],R=[P(-g.L/2,-g.W/2),P(g.L/2,-g.W/2),P(g.L/2,g.W/2),P(-g.L/2,g.W/2)];poly(R,'rgba(126,134,74,.2)');cx.strokeStyle='rgba(59,38,22,.28)';cx.lineWidth=Math.max(.5,k*.01);atlPl(R);cx.closePath();cx.stroke()});cx.fillStyle='rgba(70,46,22,.16)';B2.forEach(b=>{cx.beginPath();cx.ellipse(b.x+k*.05,b.y+k*.09,b.L*.62,b.W*.9,b.th,0,7);cx.fill()})}});   /* ombre commune : le massif se lit d'un seul tenant */
 B2.forEach(b=>{I.push({x:b.x,y:b.y,f:()=>{b.hip?atlRoof(b.x,b.y,b.W*1.05,b.W*1.05,b.th,b.rf,k,b.q,false,true):atlRoof(b.x,b.y,b.L,b.W,b.th,b.rf,k,b.q,b.q(9)>.82);if(!b.hip&&b.q(10)>.74){const c=Math.cos(b.th),s=Math.sin(b.th),wl=b.W*(.8+.5*b.q(11)),sg=b.q(12)>.5?1:-1;atlRoof(b.x+(b.L*.5-b.W*.45)*c-sg*(b.W*.5+wl*.5-b.W*.3)*s,b.y+(b.L*.5-b.W*.45)*s+sg*(b.W*.5+wl*.5-b.W*.3)*c,wl,b.W*.78,b.th+1.5708,b.rf,k,b.q,false)}}})})}   /* aile en L */
/* forêt : les arbres d'origine (TR : positions, tailles et types inchangés) + du sous-bois (petits arbres, hors route, hors clairière, même répartition mort / cendré que la sous-région) qui densifie les massifs et frange les lisières */
function atlForest(x,y,k,I){
 const key=x+','+y,pt=poi.get(key),lk=LOOK.reg[REG[y][x]]||{dead:.1,ash:.1},r=atlR(x*2.7,y*3.9),T=(TR[key]||[]).map(([u,v,s,sd,kd])=>[u,v,s*(.8+.45*rnd(x*1.7+u*9,y*2.1+v*9)),kd,sd]),ex=pt?1:2+Math.round(3*atlN(x*.5+6,y*.5+2));
 for(let i=0;i<ex;i++){const u=-.02+1.04*r(i*3+1),v=.3+.7*r(i*3+2);if(onRd(x,y,u,v)||(pt&&(pt=='clairiere'||(u>=.22&&u<=.78))))continue;const q=r(i*3+3);T.push([u,v,.17+.12*r(i+20),q<lk.dead?1:q<lk.dead+lk.ash?2:0,r(i+30)])}
 T.forEach(([u,v,s,kd,sd])=>{const gx=x+u,gy=y+v,mx=atlCl(atlN(gx*.34+11,gy*.34+5)+.22*atlCl((gx-5)/8,0,1)-.08,0,1),q=atlR(gx*11.3+sd*3,gy*7.7);const e=atlTreeSpr(k*s,kd,q,mx);I.push({x:gx*k,y:gy*k,f:()=>atlBlit(e,gx*k,gy*k)})})}   /* feuillus et conifères par plaques (bruit lent), plus de conifères vers les montagnes */
/* couture : au contact de l'ancien rendu (cases découvertes voisines de la zone, hors zone, hors eau) le vélin — teinté du lavis de la case atlas — se fond sur l'ancien sol et ses décors par un voile irrégulier (≈ 0,8 case)
   au lieu d'une coupure droite. Ne dépend que de atlZ / atlK / bio : réutilisable tel quel quand ATL_Z s'agrandit (les coutures reculent, puis disparaissent avec le dernier mur). */
function atlSeam(k){
 const m=SEA_M*k+1,D=k*1.05,EA=[[0,1],[.2,.88],[.45,.58],[.7,.26],[.9,.07],[1,0]];cx.save();cx.beginPath();cx.rect(-m,-m,N*k+2*m,N*k+2*m);for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(atlZ(x,y)||(atlK(x,y)&&bio(x,y)=='w'))cx.rect(x*k,y*k,k,k);cx.clip('evenodd');   /* le voile ne couvre ni la zone ni l'eau découverte : seulement l'ancien sol (le terrain d'une case inconnue ne change aucun pixel) */
 const G=(g,c)=>EA.forEach(([u,v])=>g.addColorStop(u,'rgba('+c[0]+','+v*c[1]+')'));
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(!atlK(x,y)||!atlZ(x,y))continue;const w=ATL_W[bio(x,y)],C=[[ATL_VEL,1],w&&[w.slice(0,3),w[3]*.55]];
  for(const[dx,dy]of[[0,-1],[1,0],[0,1],[-1,0]]){if(!atlK(x+dx,y+dy)||atlZ(x+dx,y+dy)||bio(x+dx,y+dy)=='w')continue;
   const a=(x+(dx>0?1:0))*k,b=(y+(dy>0?1:0))*k;   /* a, b : le bord entre la case atlas et l'ancien sol */
   C.forEach(c=>{if(!c)return;let g;if(dx){g=cx.createLinearGradient(a,0,a+dx*D,0);G(g,c);cx.fillStyle=g;cx.fillRect(dx>0?a:a-D,y*k,D,k)}else{g=cx.createLinearGradient(0,b,0,b+dy*D);G(g,c);cx.fillStyle=g;cx.fillRect(x*k,dy>0?b:b-D,k,D)}});
   for(const e of[-1,1]){if(atlZ(x+(dx?0:e),y+(dx?e:0)))continue;   /* angle convexe de la zone : quart de disque (sinon la bande voisine continue le voile) */
    const px=dx?a:(e<0?x*k:(x+1)*k),py=dx?(e<0?y*k:(y+1)*k):b;C.forEach(c=>{if(!c)return;const g=cx.createRadialGradient(px,py,0,px,py,D);G(g,c);cx.save();cx.beginPath();
     if(dx)cx.rect(dx>0?a:a-D,e<0?py-D:py,D,D);else cx.rect(e<0?px-D:px,dy>0?b:b-D,D,D);cx.clip();cx.fillStyle=g;cx.fillRect(px-D,py-D,D*2,D*2);cx.restore()})}}}
 cx.restore()}
/* champs : touffes d'herbe (2 à 4 brins, plus sèches là où la cendre ternit le sol : ASHG), cailloux, et par endroits des parcelles de sillons à peine marqués (orientation lente, traits courts et courbes :
   jamais de quadrillage). Ne lit que la case elle-même (aucune donnée voisine). */
function atlTufts(x,y,k,G){
 const A=ASHG[y][x],pl=atlN(x*.3+11,y*.3+5),X=x*k,Y=y*k;
 if(pl>.58){const an=(atlN(x*.17+3,y*.17+8)-.5)*1.7+.2,ca=Math.cos(an),sa=Math.sin(an),f=atlR(x*4.1,y*3.7);
  for(let i=0;i<4;i++){const m=X+k*(.15+.7*f(i*4+1)),n=Y+k*(.2+.65*f(i*4+2)),L=k*(.16+.2*f(i*4+3)),b=(f(i*4+4)-.5)*k*.07;G.f.moveTo(m-ca*L,n-sa*L);G.f.quadraticCurveTo(m-sa*b,n+ca*b,m+ca*L,n+sa*L)}}
 if(pl<.52){const f=atlR(x*5.7+2,y*4.9+7),a=X+k*(.15+.5*f(1)),b=Y+k*(.2+.5*f(2)),L=k*(.3+.28*f(3)),h=k*(.045+.045*f(4)),n=f(5)>.62?2:1;
  for(let i=0;i<n;i++){const o=i*k*.105;G.t.moveTo(a+o,b+o*.35);G.t.quadraticCurveTo(a+L*.48+o,b-h+o,a+L+o,b+o*.2)}}   /* courbes de niveau courtes et espacées, sans quadrillage */
 for(let i=0;i<3;i++){const r=j=>rnd(x*3.1+(i*5+j)*5.7,y*2.3+(i*5+j)*1.9);if(r(1)<.4)continue;const a=X+k*(.15+.7*r(2)),c=Y+k*(.3+.6*r(3)),s=k*.07,nb=2+(r(4)>.45?1:0)+(r(5)>.8?1:0),P=A>.5?G.d:G.g;
  for(let b=0;b<nb;b++){const t=nb>1?b/(nb-1)-.5:0;P.moveTo(a,c);P.quadraticCurveTo(a+t*s*.9,c-s,a+t*s*2.1+(r(6)-.5)*s*.4,c-s*(2-Math.abs(t)*.7))}}
 for(let i=0;i<2;i++){const r=j=>rnd(x*2.3+(i*7+j)*4.1,y*3.3+(i*7+j)*2.7);if(r(1)>.2+.25*A)continue;const a=X+k*(.12+.76*r(2)),c=Y+k*(.2+.7*r(3)),s=k*(.014+.018*r(4));G.p.moveTo(a+s*1.5,c);G.p.ellipse(a,c,s*1.5,s,(r(5)-.5)*.8,0,7)}}
const atlTuftsDraw=(k,G)=>{atlReset();cx.lineCap='round';cx.lineJoin='round';
 cx.strokeStyle='rgba(120,92,48,.17)';cx.lineWidth=Math.max(.6,k*.012);cx.stroke(G.f);cx.lineWidth=Math.max(.7,k*.016);
 cx.strokeStyle='rgba(90,70,30,.55)';cx.stroke(G.g);cx.strokeStyle='rgba(104,88,58,.5)';cx.stroke(G.d);
 cx.strokeStyle='rgba(112,79,43,.38)';cx.lineWidth=Math.max(.85,k*.027);cx.stroke(G.t);
 cx.fillStyle='#cfc2a6';cx.fill(G.p);cx.strokeStyle='rgba(59,38,22,.55)';cx.lineWidth=Math.max(.5,k*.01);cx.stroke(G.p)};
/* l'ancien dessin des cases hors zone (props) ne peint plus dans la zone pilote : il lit le terrain des cases voisines, même inconnues (comportement d'origine) et déborde sur les cases voisines. Appelée dans un save()/restore() de bake. */
function atlOut(k){const[x0,y0,x1,y1]=ATL_Z,m=SEA_M*k+1;cx.save();cx.beginPath();cx.rect(-m,-m,N*k+2*m,N*k+2*m);cx.rect(x0*k,y0*k,(x1-x0+1)*k,(y1-y0+1)*k);cx.clip('evenodd')}
/* passe des décors de la zone pilote : couture, massifs, puis TOUS les décors (crêtes, arbres, toits) dessinés du plus haut au plus bas de l'écran (ordre de profondeur, pas par rangée de cases) ;
   seules les cases découvertes dessinent, leurs débordements se perdent dans le brouillard (aucun décor d'une case inconnue) */
function atlProps(k){if(!atlOn())return;const[x0,y0,x1,y1]=ATL_Z,xs=Math.min(x1,N-1),ys=Math.min(y1,N-1),I=[],d=dd(),G={f:new Path2D(),g:new Path2D(),d:new Path2D(),p:new Path2D(),t:new Path2D()};if(atlSq!=k*d||atlSS.length>16){atlSq=k*d;atlSp.clear();atlSS=[]}atlT=SEA_M*k*d;cx.save();atlReset();atlSeam(k);atlMass(k);
 for(let y=y0;y<=ys;y++)for(let x=x0;x<=xs;x++){if(!atlZ(x,y)||!seen.has(x+','+y))continue;const b=bio(x,y);
  if(b=='m')atlMount(x,y,k,I);else if(b=='f')atlForest(x,y,k,I);else if(b=='v')atlRoofs(x,y,k,I);else if(b=='c')atlTufts(x,y,k,G);const pt=poi.get(x+','+y);if(pt)atlSite(pt,x,y,k,I)}
 for(const key of BR){const[x,y]=key.split(',').map(Number);if(atlK(x,y))atlBridge(x,y,k,I)}
 atlTuftsDraw(k,G);   /* sol d'abord (touffes, sillons, cailloux : un tracé par style), puis les décors triés par profondeur */
 I.sort((p,q)=>p.y-q.y||p.x-q.x).forEach(o=>{atlReset();o.f()});cx.restore()}

/* pont (case d'eau BR, ex-« props » ancien rendu, désormais rogné par atlOut) : tablier de planches à l'encre, deux rambardes. Sens = routes voisines (RD), jamais le terrain voisin. */
function atlBridge(x,y,k,I){
 const hz=RD.has((x-1)+','+y)&&RD.has((x+1)+','+y),X=x*k,Y=y*k,bx=hz?X-k*.14:X+k*.2,by=hz?Y+k*.2:Y-k*.14,bw=hz?k*1.28:k*.6,bh=hz?k*.6:k*1.28;
 I.push({x:X+k*.5,y:Y+k*.5,f:()=>{
  cx.fillStyle='rgba(46,64,78,.3)';cx.fillRect(bx+k*.03,by+k*.05,bw,bh);cx.fillStyle='#b8935e';cx.fillRect(bx,by,bw,bh);
  cx.strokeStyle='rgba(59,38,22,.45)';cx.lineWidth=Math.max(.6,k*.014);cx.beginPath();for(let i=1;i<7;i++){const t=i/7+(rnd(x*3+i,y*5)-.5)*.04;hz?(cx.moveTo(bx+bw*t,by),cx.lineTo(bx+bw*t,by+bh)):(cx.moveTo(bx,by+bh*t),cx.lineTo(bx+bw,by+bh*t))}cx.stroke();
  cx.strokeStyle='#5e3d2a';cx.lineWidth=Math.max(1.2,k*.045);cx.beginPath();hz?(cx.moveTo(bx,by+k*.03),cx.lineTo(bx+bw,by+k*.03),cx.moveTo(bx,by+bh-k*.03),cx.lineTo(bx+bw,by+bh-k*.03)):(cx.moveTo(bx+k*.03,by),cx.lineTo(bx+k*.03,by+bh),cx.moveTo(bx+bw-k*.03,by),cx.lineTo(bx+bw-k*.03,by+bh));cx.stroke();
  cx.strokeStyle=ATL_INK;cx.lineWidth=Math.max(1,k*.026);cx.lineJoin='round';cx.strokeRect(bx,by,bw,bh)}})}
/* lieux d'intérêt (poi) : décor à l'encre pour les 14 types (pas d'équivalent dans la zone pilote 3.2, où seuls les pictos de mdraw apparaissaient). Ne lit que la case et sa graine. */
function atlSite(t,x,y,k,I){
 const X=x*k,Y=y*k,r=atlR(x*5.1,y*4.3),lw=Math.max(.8,k*.022),P=(u,v)=>[X+u*k,Y+v*k],
  st=(u,v,s,c)=>{cx.fillStyle=c||'#cdbfa3';cx.strokeStyle=ATL_INK;cx.lineWidth=lw;cx.beginPath();cx.ellipse(X+u*k,Y+v*k,s*k*1.15,s*k*.85,0,0,7);cx.fill();cx.stroke()},
  ln=(a,b,c,d,w,col)=>{cx.strokeStyle=col||ATL_INK;cx.lineWidth=Math.max(.7,k*(w||.02));cx.lineCap='round';cx.beginPath();cx.moveTo(X+a*k,Y+b*k);cx.lineTo(X+c*k,Y+d*k);cx.stroke();cx.lineCap='butt'},
  sh=(u,v,w)=>{cx.fillStyle='rgba(70,46,22,.2)';cx.beginPath();cx.ellipse(X+u*k,Y+v*k,w*k,w*k*.28,0,0,7);cx.fill()},
  pg=(a,col)=>{poly(a.map(([u,v])=>P(u,v)),col);cx.strokeStyle=ATL_INK;cx.lineWidth=lw;cx.lineJoin='round';atlPl(a.map(([u,v])=>P(u,v)));cx.closePath();cx.stroke()},
  roof=(u,v,L,W,th,col,ch)=>atlRoof(X+u*k,Y+v*k,L*k,W*k,th,col,k,r,ch,false),
  F={
  tour_mage:()=>{sh(.5,.9,.34);pg([[.34,.92],[.34,.38],[.4,.32],[.6,.32],[.66,.38],[.66,.92]],'#9ca69a');
   pg([[.34,.38],[.4,.32],[.6,.32],[.66,.38],[.58,.44],[.42,.44]],'#d7cba8');
   pg([[.5,.06],[.36,.34],[.64,.34]],'#6f7467');ln(.5,.06,.5,.32,.025,'#4f3020');
   cx.fillStyle='#4a3525';cx.fillRect(X+.47*k,Y+.72*k,k*.06,k*.20);cx.fillStyle='rgba(255,218,126,.9)';
   [[.42,.48],[.58,.48],[.42,.62],[.58,.62]].forEach(([u,v])=>{cx.fillRect(X+u*k-k*.035,Y+v*k-k*.035,k*.07,k*.09);cx.strokeStyle='rgba(68,48,30,.8)';cx.lineWidth=Math.max(.8,k*.018);cx.strokeRect(X+u*k-k*.035,Y+v*k-k*.035,k*.07,k*.09)});
   cx.strokeStyle='rgba(92,198,205,.75)';cx.lineWidth=Math.max(.8,k*.012);
   for(let i=0;i<3;i++){const u=.5+(i-1)*.12,v=.18+i*.08;cx.beginPath();cx.arc(X+u*k,Y+v*k,k*.025,0,7);cx.stroke()}
   const glow=z=>{cx.globalCompositeOperation='lighter';const g=cx.createRadialGradient(X+.5*k,Y+.5*k,0,X+.5*k,Y+.5*k,k*.48);g.addColorStop(0,'rgba(112,220,210,'+(0.14+.04*Math.sin(r(1)*6.28))+')');g.addColorStop(1,'rgba(112,220,210,0)');cx.fillStyle=g;cx.beginPath();cx.arc(X+.5*k,Y+.5*k,k*.48,0,7);cx.fill();cx.globalCompositeOperation='source-over'};
   glow();[[.18,.78],[.82,.78],[.15,.9],[.85,.9],[.28,.94],[.72,.94]].forEach(([u,v])=>{const s=k*(.08+.04*r(u*20+v));sh(u,v,s/k)})},
  camp:()=>{sh(.5,.84,.3);pg([[.5,.5],[.28,.82],[.72,.82]],'#d9c7a0');pg([[.5,.5],[.5,.82],[.72,.82]],'rgba(70,46,22,.22)');pg([[.5,.64],[.44,.82],[.56,.82]],'#4a3220');ln(.5,.5,.5,.42,.02);
   [[.84,.84],[.9,.8],[.9,.9],[.8,.9]].forEach(([u,v])=>st(u-.04,v-.04,.022));cx.fillStyle='#d98a3a';cx.beginPath();cx.ellipse(X+.86*k,Y+.82*k,k*.03,k*.045,0,0,7);cx.fill()},
  ferme:()=>{sh(.5,.86,.36);roof(.42,.62,.46,.28,(r(1)-.5)*.3,ATL_ROOF[2],true);roof(.78,.72,.26,.2,1.5708+(r(2)-.5)*.2,ATL_ROOF[3],false);
   cx.strokeStyle='rgba(59,38,22,.6)';cx.lineWidth=Math.max(.6,k*.012);cx.beginPath();for(let i=0;i<5;i++){cx.moveTo(X+(.1+i*.07)*k,Y+.9*k);cx.lineTo(X+(.1+i*.07)*k,Y+.82*k)}cx.moveTo(X+.1*k,Y+.85*k);cx.lineTo(X+.38*k,Y+.85*k);cx.stroke()},
  ermite:()=>{sh(.5,.78,.22);roof(.5,.6,.34,.24,(r(1)-.5)*.4,ATL_ROOF[3],true);[[.25,.8],[.3,.84],[.7,.84]].forEach(([u,v])=>st(u,v,.015,'#8a9a5a'))},
  ruines:()=>{sh(.5,.84,.3);[[.22,.66,.2,.16],[.5,.58,.16,.26],[.7,.7,.22,.14]].forEach(([u,v,w,h],i)=>pg([[u,v+h],[u,v+.04*(i%2)],[u+w*.3,v-.03],[u+w*.55,v+.05],[u+w,v-.02*i],[u+w,v+h]],'#c9bda2'));[[.2,.86],[.4,.88],[.62,.86],[.8,.84]].forEach(([u,v])=>st(u,v,.018))},
  cairn:()=>{sh(.5,.84,.18);[[.5,.8,.1],[.48,.7,.075],[.52,.62,.055],[.5,.56,.035]].forEach(([u,v,s])=>st(u,v,s))},
  grotte:()=>{sh(.5,.88,.3);[[.32,.84,.07],[.66,.84,.08],[.27,.76,.05],[.72,.75,.05]].forEach(([u,v,s])=>st(u,v,s,'#b5a88c'));
   cx.fillStyle='#2a1d14';cx.beginPath();cx.moveTo(X+.36*k,Y+.88*k);cx.quadraticCurveTo(X+.34*k,Y+.58*k,X+.5*k,Y+.58*k);cx.quadraticCurveTo(X+.66*k,Y+.58*k,X+.64*k,Y+.88*k);cx.closePath();cx.fill();cx.strokeStyle=ATL_INK;cx.lineWidth=lw*1.4;cx.stroke()},
  clairiere:()=>{cx.fillStyle='rgba(201,210,154,.55)';cx.beginPath();cx.ellipse(X+.5*k,Y+.62*k,k*.4,k*.26,0,0,7);cx.fill();cx.fillStyle='rgba(132,150,156,.8)';cx.strokeStyle=ATL_INK;cx.lineWidth=lw;cx.beginPath();cx.ellipse(X+.56*k,Y+.64*k,k*.12,k*.065,0,0,7);cx.fill();cx.stroke();
   [[.3,.58],[.36,.7],[.7,.56],[.42,.52]].forEach(([u,v],i)=>{cx.fillStyle=i%2?'#f2e6b0':'#e4b9b0';cx.beginPath();cx.arc(X+u*k,Y+v*k,k*.014,0,7);cx.fill()})},
  repaire:()=>{cx.strokeStyle='rgba(59,38,22,.55)';cx.lineWidth=Math.max(.5,k*.01);cx.beginPath();for(let i=0;i<7;i++){const a=i/7*6.283;cx.moveTo(X+.5*k,Y+.68*k);cx.lineTo(X+(.5+Math.cos(a)*.26)*k,Y+(.68+Math.sin(a)*.17)*k)}
   for(const f of[.35,.62,.9]){for(let i=0;i<=7;i++){const a=i/7*6.283,u=X+(.5+Math.cos(a)*.26*f)*k,v=Y+(.68+Math.sin(a)*.17*f)*k;i?cx.lineTo(u,v):cx.moveTo(u,v)}}cx.stroke();st(.5,.68,.022,'#2a1d14')},
  epis_morts:()=>{cx.fillStyle='rgba(184,164,106,.35)';cx.beginPath();cx.ellipse(X+.5*k,Y+.62*k,k*.38,k*.23,0,0,7);cx.fill();cx.strokeStyle='rgba(120,92,48,.75)';cx.lineWidth=Math.max(.7,k*.014);cx.beginPath();
   for(let i=0;i<22;i++){const a=i/22*6.283,f=.55+.4*r(i+1),u=X+(.5+Math.cos(a)*.34*f)*k,v=Y+(.62+Math.sin(a)*.2*f)*k;cx.moveTo(u,v);cx.quadraticCurveTo(u+k*.01,v-k*.05,u+k*.04*(i%2?1:-1),v-k*.07)}cx.stroke()},
  pas_cendre:()=>{cx.fillStyle='rgba(59,38,22,.55)';for(let i=0;i<6;i++){const u=.2+i*.11,v=.84-i*.065+(i%2?.03:-.01);cx.beginPath();cx.ellipse(X+u*k,Y+v*k,k*.022,k*.036,.5,0,7);cx.fill()}},
  corbeaux_fixes:()=>{sh(.5,.84,.34);ln(.16,.64,.84,.64,.022,'#5e3d2a');ln(.16,.74,.84,.74,.022,'#5e3d2a');[.2,.4,.6,.8].forEach(u=>ln(u,.56,u,.82,.026,'#4a3220'));
   [[.3,.62],[.55,.52],[.7,.61]].forEach(([u,v])=>{cx.fillStyle=ATL_INK;cx.beginPath();cx.ellipse(X+u*k,Y+v*k,k*.035,k*.022,0,0,7);cx.fill();pg([[u+.03,v-.012],[u+.06,v],[u+.03,v+.006]],ATL_INK)})},
  sac_voyageur:()=>{sh(.5,.78,.16);pg([[.4,.78],[.38,.66],[.44,.6],[.56,.6],[.62,.66],[.6,.78]],'#8a6a44');ln(.44,.6,.56,.6,.03,'#4a3220');ln(.5,.62,.5,.76,.014)},
  stele_val:()=>{sh(.5,.84,.16);pg([[.42,.84],[.42,.46],[.46,.4],[.54,.4],[.58,.46],[.58,.84]],'#c4b9a6');pg([[.5,.4],[.58,.46],[.58,.84],[.5,.84]],'rgba(70,46,22,.2)');[[.5,.52],[.5,.62],[.5,.72]].forEach(([u,v])=>ln(u-.03,v,u+.03,v,.014))},
  coeur_cercle:()=>{cx.fillStyle='rgba(38,26,18,.55)';cx.beginPath();cx.ellipse(X+.5*k,Y+.64*k,k*.15,k*.09,0,0,7);cx.fill();for(let i=0;i<10;i++){const a=i/10*6.283+.3;st(.5+Math.cos(a)*.31,.64+Math.sin(a)*.19,.035+.012*r(i+3))}
   cx.strokeStyle='rgba(88,78,68,.35)';cx.lineWidth=Math.max(1,k*.02);cx.lineCap='round';cx.beginPath();cx.moveTo(X+.5*k,Y+.58*k);cx.bezierCurveTo(X+.56*k,Y+.46*k,X+.44*k,Y+.38*k,X+.52*k,Y+.26*k);cx.stroke();cx.lineCap='butt'}};
 if(F[t])I.push({x:X+k*.5,y:Y+k*(bio(x,y)=='m'?1.08:.92),f:F[t]})}

/* ---------- Phase 3.1 : EAU (mer, rivières, lacs) ----------
   Dessinée à l'encre sur le vélin pour TOUTE l'eau tant que RENDU « atlas » est actif (ATL_Z ne limite que le sol et les décors) : mêmes fonctions pour la mer (atlSea)
   et les rivières / lacs (atlWater). Gris-bleu ardoise désaturé, petites vagues en S, hachures et traits parallèles à la rive, grève sablée pointillée, rive d'encre irrégulière
   (sommets décalés par rnd et partagés entre cases voisines : le lavis est une seule forme, sans couture). Ne lit que `seen` : une côte, une rive ou une rivière inconnue
   n'apparaît pas, et le terrain d'une case inconnue ne change aucun pixel. Repli : RENDU « atlas » éteint → ground() / drawSea() / seaDraw() d'origine. */
const ATL_WC=[132,150,156],ATL_WI='rgba(46,64,78,',ATL_NK='rgba(59,38,22,',ATL_WT=[[112,136,148,.11],[154,170,170,.13],[136,148,140,.09]];
const atlW=(x,y)=>atlOn()&&x>=0&&y>=0&&x<N&&y<N&&bio(x,y)=='w',atlK=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&seen.has(x+','+y),atlSn=(x,y)=>seen.has(clampI(x)+','+clampI(y));
const atlR=(a,b)=>j=>rnd(a*3.7+j*5.9,b*2.9+j*1.3),atlPl=p=>{cx.beginPath();p.forEach((q,j)=>cx[j?'lineTo':'moveTo'](q[0],q[1]))};
/* Trace une courbe Catmull–Rom interpolant les points de côte existants.
   Les points, la grille et la géographie restent inchangés : seul le trait est lissé. */
function atlCurve(p,k,closed=false){if(!p.length)return;if(p.length<3){cx.moveTo(p[0][0]*k,p[0][1]*k);for(let i=1;i<p.length;i++)cx.lineTo(p[i][0]*k,p[i][1]*k);return}
 const n=p.length,count=closed?n:n-1;cx.moveTo(p[0][0]*k,p[0][1]*k);
 for(let i=0;i<count;i++){const a=p[i],b=p[(i+1)%n],before=p[closed?(i+n-1)%n:Math.max(0,i-1)],after=p[closed?(i+2)%n:Math.min(n-1,i+2)];
  cx.bezierCurveTo((a[0]+(b[0]-before[0])/6)*k,(a[1]+(b[1]-before[1])/6)*k,(b[0]-(after[0]-a[0])/6)*k,(b[1]-(after[1]-a[1])/6)*k,b[0]*k,b[1]*k)}if(closed)cx.closePath()}
/* Masque graphique indépendant de la grille : bruit lisse à trois échelles,
   limité à la bande côtière. Les cases protégées gardent routes et lieux dégagés. */
const ATL_COAST_GUARD=[...new Set([...RD,...BR,...poi.keys(),...npcAt.keys(),...dgAt.keys()])].map(s=>s.split(',').map(Number));
const ATL_COAST=COAST.map((p,i,A)=>{const a=A[(i+A.length-1)%A.length],b=A[(i+1)%A.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,tx=dx/l,ty=dy/l,nx=ty,ny=-tx,
 edge=Math.floor(i/(A.length/4)),straight=Math.max(Math.abs(tx),Math.abs(ty)),fade=Math.max(0,Math.min(1,(straight-.62)/.28)),u=i;
 const guarded=ATL_COAST_GUARD.some(([x,y])=>Math.hypot(p[0]-(x+.5),p[1]-(y+.5))<2.7);
 const broad=(vn(u*.035+17.1,edge*13.7+1.4)-.5)*3.6,mid=(vn(u*.095+7.3,edge*19.1+3.2)-.5)*.9,detail=(vn(u*.23+5.9,edge*23.7+11.1)-.5)*.42;
 const d=guarded?0:Math.max(-1.8,Math.min(1.8,(broad+mid+detail)*fade)),q=[p[0]+nx*d,p[1]+ny*d];q.c=p.c;return q});
/* sommet partagé de la grille : décalage déterministe + arrondi des côtes. Quand les 4 cases autour sont découvertes et que l'une est seule de son espèce (seule eau ou seule terre), le sommet glisse vers
   le centre de cette case : le coin à 90° devient un biseau puis, avec les arêtes irrégulières, un contour naturel. Aucune case inconnue n'intervient (sinon fuite de terrain) : coins inchangés tant que les 4 ne sont pas connues. */
const atlV=(i,j,k)=>{let u=(rnd(i*1.3+5,j*2.1+1)-.5)*.2,v=(rnd(i*2.7+9,j*1.1+4)-.5)*.2;const C=[[i-1,j-1],[i,j-1],[i-1,j],[i,j]];
 if(C.every(([a,b])=>atlK(a,b))){const Wt=C.map(([a,b])=>bio(a,b)=='w'),n=Wt.filter(Boolean).length;if(n==1||n==3){const t=C[Wt.findIndex(z=>z==(n==1))];u+=(t[0]+.5-i)*.46;v+=(t[1]+.5-j)*.46}}
 return[(i+u)*k,(j+v)*k]};
function atlE(a,b,k){if(a[0]>b[0]||(a[0]==b[0]&&a[1]>b[1]))return atlE(b,a,k).reverse();   /* arête a→b à 3 segments, identique vue de l'une ou l'autre case */
 const p=atlV(a[0],a[1],k),q=atlV(b[0],b[1],k),h=a[1]==b[1],s=a[0]*3.1+a[1]*5.3+(h?1.7:.9);
 return[p,...[1,2].map(u=>{const t=u/3,w=(rnd(s+u*7.3,s*.37+u)-.5)*.16*k;return[p[0]+(q[0]-p[0])*t+(h?0:w),p[1]+(q[1]-p[1])*t+(h?w:0)]}),q]}
function atlWave(X,Y,k,g,r){const L=k*(.2+.3*r(1)),c=Math.cos(g),s=Math.sin(g),h=L*(.12+.14*r(2));   /* un trait d'eau : petite vague en S */
 cx.strokeStyle=ATL_WI+(.34+.24*r(3))+')';cx.lineWidth=Math.max(.7,k*(.013+.007*r(4)));cx.beginPath();cx.moveTo(X-c*L/2,Y-s*L/2);
 cx.quadraticCurveTo(X-c*L/4-s*h,Y-s*L/4+c*h,X,Y);cx.quadraticCurveTo(X+c*L/4+s*h,Y+s*L/4-c*h,X+c*L/2,Y+s*L/2);cx.stroke()}
function atlWater(k){if(!atlOn())return;const C=[],sh=[],D=[[0,-1],[1,0],[0,1],[-1,0]],Wn=(x,y)=>atlK(x,y)&&bio(x,y)=='w',   /* eau CONNUE seulement */
 V4=(x,y)=>[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(Wn(x,y))C.push([x,y]);if(!C.length)return;
 for(const[x,y]of C)for(let i=0;i<4;i++){const[dx,dy]=D[i];if(atlK(x+dx,y+dy)&&bio(x+dx,y+dy)!='w'){const V=V4(x,y);sh.push({x,y,i,dx,dy,p:atlE(V[i],V[(i+1)%4],k)})}}   /* rive = voisin connu et terrestre */
 const vkey=(e,end=false)=>{const a=V4(e.x,e.y)[end?(e.i+1)%4:e.i];return a[0]+','+a[1]},out=new Map();
 for(const e of sh){const key=vkey(e);if(!out.has(key))out.set(key,[]);out.get(key).push(e)}
 const pending=new Set(sh),shore=[];while(pending.size){const first=pending.values().next().value,edges=[first];pending.delete(first);let cur=first;
  for(let guard=0;guard<sh.length;guard++){const opts=(out.get(vkey(cur,true))||[]).filter(e=>pending.has(e));if(!opts.length)break;
   const turn=[1,0,3,2];opts.sort((a,b)=>turn.indexOf((a.i-cur.i+4)%4)-turn.indexOf((b.i-cur.i+4)%4));cur=opts[0];pending.delete(cur);edges.push(cur);if(vkey(cur,true)==vkey(first))break}
  const closed=vkey(edges[edges.length-1],true)==vkey(first),p=edges.map(e=>e.p[0]);shore.push({p,closed})}
 const shorePath=()=>{cx.beginPath();for(const s of shore){if(s.p.length>2)atlCurve(s.p,k,s.closed);else atlCurve(s.p,k)}};
 const tr=()=>{cx.beginPath();for(const[x,y]of C){const V=V4(x,y);for(let i=0;i<4;i++){const e=atlE(V[i],V[(i+1)%4],k);if(!i)cx.moveTo(e[0][0],e[0][1]);for(let j=1;j<e.length;j++)cx.lineTo(e[j][0],e[j][1])}cx.closePath()}};
 cx.save();atlReset();cx.beginPath();for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(seen.has(x+','+y))cx.rect(x*k,y*k,k,k);cx.clip();   /* rien hors des cases découvertes */
 tr();cx.fillStyle='rgba('+ATL_WC+',.64)';cx.fill();
 cx.save();tr();cx.clip();cx.lineCap='round';
 for(const[x,y]of C){const r=atlR(x,y),n=D.filter(([a,b])=>Wn(x+a,y+b)).length,hz=Wn(x-1,y)||Wn(x+1,y),vt=Wn(x,y-1)||Wn(x,y+1),g=hz&&!vt?0:vt&&!hz?1.5708:(r(20)-.5)*.9;
  for(let i=0;i<2;i++){const t=ATL_WT[(r(i)*3)|0];cx.fillStyle='rgba('+t[0]+','+t[1]+','+t[2]+','+(t[3]+(n==4?.07:0))+')';cx.beginPath();cx.ellipse((x+.2+.6*r(i+3))*k,(y+.2+.6*r(i+6))*k,k*(.28+.2*r(i+9)),k*(.16+.14*r(i+12)),r(i+15)*3,0,7);cx.fill()}   /* lavis : taches de teintes voisines */
  for(let i=0;i<3;i++)if(r(i+30)>.25)atlWave((x+.18+.64*r(i+33))*k,(y+.18+.64*r(i+36))*k,k,g+(r(i+39)-.5)*.5,atlR(x*1.9+i,y*2.3+i*.7))}
 for(const e of sh){const a=e.p[0],b=e.p[e.p.length-1],tx=b[0]-a[0],ty=b[1]-a[1],q=atlR(e.x*1.9+e.i,e.y*2.3+e.i*.7),ux=Math.abs(e.dy),uy=Math.abs(e.dx),f=Math.max(.6,k*.011);   /* côté eau : trait parallèle brisé + hachures */
  cx.strokeStyle=ATL_WI+'.42)';cx.lineWidth=f;
  for(let g=0;g<2;g++){if(q(g+4)<.3)continue;const t=.15+.7*q(g+2),bx=a[0]+tx*t-e.dx*k*.27,by=a[1]+ty*t-e.dy*k*.27;cx.beginPath();
   for(let j=-1;j<2;j++){const ox=bx+ux*j*k*.055,oy=by+uy*j*k*.055;cx.moveTo(ox,oy);cx.lineTo(ox-e.dx*k*.1+ux*k*.035,oy-e.dy*k*.1+uy*k*.035)}cx.stroke()}}
 cx.restore();
 cx.lineCap=cx.lineJoin='round';cx.strokeStyle='rgba(228,208,150,.76)';cx.lineWidth=k*.3;shorePath();cx.stroke();   /* bande sableuse continue qui masque les anciens angles des cases */
 cx.fillStyle=ATL_NK+'.5)';
 for(const e of sh){const a=e.p[0],b=e.p[e.p.length-1],q=atlR(e.x*2.7+e.i,e.y*1.3+e.i);for(let g=0;g<4;g++){const t=q(g+5),d=.04+.12*q(g+9);cx.fillRect(a[0]+(b[0]-a[0])*t+e.dx*k*d,a[1]+(b[1]-a[1])*t+e.dy*k*d,Math.max(1,k*.022),Math.max(1,k*.022))}}
 cx.lineCap=cx.lineJoin='round';cx.strokeStyle=ATL_NK+'.82)';cx.lineWidth=Math.max(1,k*.035);shorePath();cx.stroke();
 cx.restore()}
function atlSea(k){const C=ATL_COAST,M=SEA_M,sa=atlSn,R=(x,y,w,h)=>cx.rect(x*k,y*k,w*k,h*k),B=(M+1)*k,Wd=(N+2*M+2)*k,   /* mêmes bandes découvertes que drawSea() : le brouillard de la mer est inchangé */
 path=()=>atlCurve(C,k,true),
 run=(ok,fn)=>{const groups=[];let g=[];for(const p of C){if(ok(p.c[0],p.c[1]))g.push(p);else if(g.length){groups.push(g);g=[]}}if(g.length)groups.push(g);cx.beginPath();for(const a of groups)atlCurve(a,k);fn()},
 nrm=(i,A)=>{const a=A[(i+A.length-1)%A.length],b=A[(i+1)%A.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return[dy/l,-dx/l]};   /* normale sortante (vers la mer) ; COAST tourne dans le sens horaire */
 let nb=0;cx.save();atlReset();cx.beginPath();
 for(let i=0;i<N;i++){if(sa(i,0)){R(i,-M,1,M+3);nb++}if(sa(i,N-1)){R(i,N-3,1,M+3);nb++}if(sa(0,i)){R(-M,i,M+3,1);nb++}if(sa(N-1,i)){R(N-3,i,M+3,1);nb++}}
 [[0,0],[N-1,0],[0,N-1],[N-1,N-1]].forEach(([a,b])=>{if(sa(a,b)){R(a?N-3:-M,b?N-3:-M,M+3,M+3);nb++}});
 if(!nb){cx.restore();return}cx.clip();
 cx.save();cx.beginPath();cx.rect(-B,-B,Wd,Wd);path();cx.clip('evenodd');   /* la mer : tout ce qui est hors du contour */
 cx.fillStyle='rgba('+ATL_WC+',.66)';cx.fillRect(-B,-B,Wd,Wd);cx.lineJoin=cx.lineCap='round';
 [[1.2,'rgba(168,184,184,.2)'],[.55,'rgba(176,190,186,.22)']].forEach(([w,c])=>{cx.strokeStyle=c;cx.lineWidth=w*k;cx.beginPath();path();cx.stroke()});   /* eaux claires près du rivage */
 for(let y=-M;y<N+M;y++)for(let x=-M;x<N+M;x++){if(x>=0&&y>=0&&x<N&&y<N)continue;const r=atlR(x,y),v=(x<0||x>=N)&&!(y<0||y>=N);   /* vagues parallèles à la côte */
  for(let i=0;i<3;i++)if(r(i+30)>.3)atlWave((x+.15+.7*r(i+3))*k,(y+.15+.7*r(i+6))*k,k,(v?1.5708:0)+(r(i+15)-.5)*.6,atlR(x*1.9+i,y*2.3+i*.7))}
 [[.2,.34],[.42,.22]].forEach(([d,al],j)=>{const P=C.map((p,i,A)=>{const[nx,ny]=nrm(i,A);return[p[0]+nx*d,p[1]+ny*d]});cx.beginPath();atlCurve(P,k,true);   /* liserés parallèles courbes */
  cx.setLineDash([k*.45,k*.12,k*.16,k*.22,k*.3,k*.1]);cx.lineDashOffset=j*k*.3;cx.strokeStyle=ATL_WI+al+')';cx.lineWidth=Math.max(.6,k*.012);cx.stroke()});cx.setLineDash([]);
 cx.strokeStyle=ATL_WI+'.4)';cx.lineWidth=Math.max(.6,k*.011);   /* hachures */
 C.forEach((p,i,A)=>{if(i%6||rnd(i,3.3)<.35)return;const[nx,ny]=nrm(i,A),tx=-ny,ty=nx;cx.beginPath();for(let j=-1;j<2;j++){const X=(p[0]+nx*.3+tx*j*.09)*k,Y=(p[1]+ny*.3+ty*j*.09)*k;cx.moveTo(X,Y);cx.lineTo(X+(nx*.14+tx*.05)*k,Y+(ny*.14+ty*.05)*k)}cx.stroke()});
 cx.strokeStyle='rgba(250,241,216,.82)';cx.lineWidth=Math.max(1.3,k*.05);cx.lineCap='round';   /* écume lisible, toujours calée sur les baies et caps du contour existant */
 C.forEach((p,i,A)=>{if(i%2||!sa(p.c[0],p.c[1])||rnd(i*2.1,7.4)<.25)return;const[nx,ny]=nrm(i,A),a=A[(i+1)%A.length],b=A[(i+A.length-1)%A.length],ang=Math.atan2(a[1]-b[1],a[0]-b[0]),L=k*(.24+.24*rnd(i,9.1)),h=k*(.03+.03*rnd(i,4.7)),X=(p[0]+nx*.075)*k,Y=(p[1]+ny*.075)*k,dx=Math.cos(ang),dy=Math.sin(ang);cx.beginPath();cx.moveTo(X-dx*L/2,Y-dy*L/2);cx.quadraticCurveTo(X+nx*h,Y+ny*h,X+dx*L/2,Y+dy*L/2);cx.stroke()});
 cx.restore();
 cx.save();cx.beginPath();path();cx.clip();cx.lineCap=cx.lineJoin='round';   /* la grève : sable des champs, galets de la forêt, roche de la montagne ; rien à l'embouchure des rivières */
 const SD={c:'rgba(226,206,148,.78)',f:'rgba(170,164,126,.62)',m:'rgba(152,142,124,.62)'};
 run((a,c)=>atlSn(a,c)&&bio(a,c)!='w'&&map[c][a]=='c',()=>{cx.strokeStyle='rgba(232,203,143,.58)';cx.lineWidth=1.28*k;cx.stroke()});   /* transition sableuse élargie, limitée aux plaines découvertes du rivage */
 for(const b in SD)run((a,c)=>atlSn(a,c)&&bio(a,c)!='w'&&map[c][a]==b,()=>{cx.strokeStyle=SD[b];cx.lineWidth=.42*k;cx.stroke()});
 cx.fillStyle=ATL_NK+'.5)';C.forEach((p,i,A)=>{if(rnd(i*1.7,5.1)<.55||!atlSn(p.c[0],p.c[1])||bio(p.c[0],p.c[1])=='w')return;const[nx,ny]=nrm(i,A),d=.05+.14*rnd(i,8.8);cx.fillRect((p[0]-nx*d)*k,(p[1]-ny*d)*k,Math.max(1,k*.022),Math.max(1,k*.022))});
 cx.restore();
 cx.lineJoin=cx.lineCap='round';run((a,c)=>atlSn(a,c)&&bio(a,c)!='w',()=>{cx.strokeStyle=ATL_NK+'.88)';cx.lineWidth=Math.max(1.1,k*.044);cx.stroke()});   /* rive d'encre renforcée, sans déplacer le contour */
 cx.restore()}
