/* Carte de Cendrebourg (chantier C, V2) : le village dessiné avec les OUTILS DE L'ATLAS (world/atlas.js), pas dans un style à part.
   Réutilisés tels quels : atlRoof (toitures vues de dessus : pans clair / ombré, rangs de tuiles, liseré de mur, contour d'encre), atlTreeV (conifères, feuillus, arbres morts ou cendrés),
   atlGrain (grain du vélin), atlR / rnd (hasard déterministe), atlReset, et la palette de l'Atlas (ATL_INK, ATL_VEL, ATL_ROOF, ATL_W).
   Repris de l'Atlas avec les mêmes couleurs et le même principe : chemin de terre en trois traits (bord brun, terre, filet clair) + pointillé d'encre (atlRoad),
   lavis de biome, ombres portées vers le bas-droite (lumière en haut à gauche), touffes d'herbe, cailloux et épis morts (atlTufts / atlSite).
   Aucun hasard (pas de Math.random) : tout vient de rnd(), le dessin est identique à chaque ouverture. Rien n'est sauvegardé.
   Ce module ne fait que DESSINER dans le contexte 2D qu'on lui donne (atlVillageDraw) ; les lieux, leurs tailles et leurs types viennent de VILLE (data/village.js),
   les textes et les touchers de ui/village.js (calque SVG par-dessus le canvas). Repère : 360 × 420 unités, échelle S appliquée par l'appelant. */
const ATV_K=110;   /* « taille de case » prêtée aux fonctions de l'Atlas : elle règle l'épaisseur de leurs traits (contours ≈ 2 unités sur des toits de 40 à 70) */

function atlVillageDraw(ctx,S){const keep=cx;cx=ctx;   /* les fonctions de l'Atlas dessinent dans le contexte global cx : on le prête le temps du dessin (comme atlSprite) */
 try{ctx.save();ctx.setTransform(S,0,0,S,0,0);atlReset();atlVillageScene(VILLE.w,VILLE.h);ctx.restore()}finally{cx=keep}}

function atlVillageScene(W,H){
 const K=ATV_K,INK=ATL_INK,TAU=6.2832,V=id=>VILLE.L.find(l=>l.id==id),hs=(i,j)=>rnd(i*12.9898+3.7,(j||0)*78.233+1.3);
 /* ---- petits outils de tracé ---- */
 const path=(P,close)=>{cx.beginPath();P.forEach((p,i)=>cx[i?'lineTo':'moveTo'](p[0],p[1]));if(close)cx.closePath()};
 const pgn=(P,fill,lw,ink)=>{path(P,1);if(fill){cx.fillStyle=fill;cx.fill()}if(lw){cx.lineWidth=lw;cx.strokeStyle=ink||INK;cx.lineJoin='round';cx.stroke()}};
 const line=(a,b,c,d,lw,col)=>{cx.beginPath();cx.moveTo(a,b);cx.lineTo(c,d);cx.lineWidth=lw;cx.strokeStyle=col||INK;cx.lineCap='round';cx.stroke();cx.lineCap='butt'};
 const ell=(x,y,rx,ry,fill,lw,rot,ink)=>{cx.beginPath();cx.ellipse(x,y,rx,ry,rot||0,0,TAU);if(fill){cx.fillStyle=fill;cx.fill()}if(lw){cx.lineWidth=lw;cx.strokeStyle=ink||INK;cx.stroke()}};
 const rct=(x,y,w,h,rot,fill,lw)=>{const c=Math.cos(rot||0),s=Math.sin(rot||0);pgn([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([u,v])=>[x+u*c-v*s,y+u*s+v*c]),fill,lw)};
 const rrect=(x,y,w,h,r)=>{cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()};
 const wash=(x,y,r,c,m)=>{const g=cx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+c[0]+','+c[1]+','+c[2]+','+Math.min(1,c[3]*(m||1))+')');g.addColorStop(1,'rgba('+c[0]+','+c[1]+','+c[2]+',0)');cx.fillStyle=g;cx.fillRect(x-r,y-r,2*r,2*r)};
 const shadow=(x,y,w,h,rot,a,dx,dy)=>{const c=Math.cos(rot||0),s=Math.sin(rot||0);pgn([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([u,v])=>[x+(dx==null?5:dx)+u*c-v*s,y+(dy==null?7:dy)+u*s+v*c]),'rgba(70,46,22,'+(a||.2)+')')};
 const roof=(x,y,Lg,Wd,th,col,o)=>{o=o||{};shadow(x,y,Lg+3,Wd+3,th,.22,o.dx,o.dy);atlRoof(x,y,Lg,Wd,th,col,K,atlR(x,y),0,!!o.hip)};   /* toiture de l'Atlas (+ ombre portée) */
 const stone=(x,y,s,col)=>{ell(x,y,s,s*.78,col||'#cfc2a6',.8,hs(x,y)*3)};   /* caillou : même rendu que les cailloux de l'Atlas */
 const chim=(x,y,s)=>{shadow(x,y,s,s,0,.25,2,3);rct(x,y,s,s,0,'#8e887c',1.1);rct(x,y,s*.5,s*.5,0,'#2f2620',0)};   /* cheminée vue de dessus */
 const smoke=(x,y)=>{cx.strokeStyle='rgba(95,84,72,.5)';cx.lineCap='round';[[0,0,5,-9,2,-17,9,-25,3.2],[6,-4,13,-11,9,-19,16,-27,2.2]].forEach(([a,b,c,d,e,f,g,h,w])=>{cx.lineWidth=w;cx.beginPath();cx.moveTo(x+a,y+b);cx.bezierCurveTo(x+c,y+d,x+e,y+f,x+g,y+h);cx.stroke()});cx.lineCap='butt'};
 const barrel=(x,y,r)=>{shadow(x,y,r*2,r*2,0,.2,2,3);ell(x,y,r,r,'#9a7443',1.1);ell(x,y,r*.66,r*.66,'#b08650',.7);ell(x,y,r*.18,r*.18,'#5b4128',0)};
 const crate=(x,y,s,rot)=>{shadow(x,y,s,s,rot,.2,2,3);rct(x,y,s,s,rot,'#a98456',1.1);const c=Math.cos(rot||0),sn=Math.sin(rot||0);line(x-s*.5*c+s*.5*sn,y-s*.5*sn-s*.5*c,x+s*.5*c-s*.5*sn,y+s*.5*sn+s*.5*c,.7,'rgba(59,38,22,.6)')};
 const bench=(x,y,w,rot)=>{shadow(x,y,w,5,rot,.18,1.5,2.5);rct(x,y,w,5,rot,'#8a6a3e',.9)};
 const post=(x,y,r)=>{ell(x,y,r||1.5,r||1.5,'#4a3220',.6)};
 const crow=(x,y,rot,sc)=>{cx.save();cx.translate(x,y);cx.rotate(rot||0);cx.scale(sc||1,sc||1);cx.fillStyle='rgba(30,22,18,.2)';cx.beginPath();cx.ellipse(2,3,6,3,0,0,TAU);cx.fill();   /* corbeau vu de dessus : corps, ailes repliées, tête */
  cx.fillStyle='#241a16';cx.beginPath();cx.ellipse(0,0,6.4,3,0,0,TAU);cx.fill();cx.beginPath();cx.moveTo(-3,-2);cx.lineTo(-9,-4.6);cx.lineTo(-2,0);cx.moveTo(-3,2);cx.lineTo(-9,4.6);cx.lineTo(-2,0);cx.fill();cx.beginPath();cx.arc(6.6,0,2.2,0,TAU);cx.fill();cx.fillStyle='#8a6a3e';cx.beginPath();cx.moveTo(8.4,-.9);cx.lineTo(11.4,0);cx.lineTo(8.4,.9);cx.fill();cx.restore()};
 const fence=(P,closed)=>{const n=P.length;for(let i=0;i<(closed?n:n-1);i++){const a=P[i],b=P[(i+1)%n],d=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(d/9));   /* clôture : deux lisses, un piquet tous les 9 */
   line(a[0],a[1],b[0],b[1],1.9,INK);line(a[0],a[1],b[0],b[1],.9,'#8a6a3e');for(let j=0;j<=m;j++)post(a[0]+(b[0]-a[0])*j/m,a[1]+(b[1]-a[1])*j/m,1.6)}};
 const dress=(x,y,Lg,Wd,th,o)=>{o=o||{};const c=Math.cos(th),s=Math.sin(th),P=(u,v)=>[x+u*c-v*s,y+u*s+v*c];   /* détails de toiture : pièces de réparation, faîtage, lucarne, mousse */
  for(let i=0;i<(o.n==null?3:o.n);i++){const u=(hs(x+i,y)-.5)*Lg*.62,v=(hs(y+i,x)-.5)*Wd*.62,w=Lg*.13+hs(i,x)*Lg*.05,h=Wd*.15+hs(i,y)*Wd*.05;pgn([P(u-w/2,v-h/2),P(u+w/2,v-h/2),P(u+w/2,v+h/2),P(u-w/2,v+h/2)],hs(i,y+x)<.5?'rgba(255,226,180,.13)':'rgba(30,12,8,.13)',0)}
  if(o.moss)for(let i=0;i<3;i++){const q=P((hs(x,i)-.5)*Lg*.7,(hs(y,i)-.5)*Wd*.8);ell(q[0],q[1],3+hs(i,x)*2.5,1.8,'rgba(96,120,64,.32)',0)}
  if(o.dormer){const q=P(o.dormer[0]*Lg,o.dormer[1]*Wd);roof(q[0],q[1],12,10,th+Math.PI/2,o.dormer[2]||ATL_ROOF[3],{dx:2,dy:3})}};
 const logs=(x,y,cols,rows)=>{for(let j=0;j<rows;j++)for(let i=0;i<cols-(j%2);i++){const a=x+i*4.6+(j%2)*2.3,b=y-j*3.9;ell(a,b,2.3,2.3,'#a77c48',.7);ell(a,b,1.1,1.1,'#d2ac72',0)}};   /* bûcher : bouts de bûches */
 const bale=(x,y,rot)=>{shadow(x,y,11,8,rot,.2,2,3);rct(x,y,11,8,rot,'#c9a85c',1);rct(x,y,2,8,rot,'rgba(90,64,24,.45)',0)};   /* balle de foin */
 const cart=(x,y,rot)=>{cx.save();cx.translate(x,y);cx.rotate(rot||0);shadow(0,0,26,13,0,.2,3,4);rct(0,0,24,12,0,'#8a6a3e',1.1);[-6,0,6].forEach(d=>line(d,-6,d,6,.6,'rgba(59,38,22,.5)'));rct(-12,-8,5,2.4,0,'#3b2a1c',.6);rct(-12,8,5,2.4,0,'#3b2a1c',.6);line(12,-3,22,-2,1.4,'#4a3220');line(12,3,22,2,1.4,'#4a3220');cx.restore()};
 const well=(x,y)=>{shadow(x,y,26,26,0,.22,3,4);ell(x,y,12.5,12.5,'#c9c3b4',1.7);ell(x,y,8.6,8.6,'#8f8a7e',1.1);ell(x,y,6.8,6.8,'#27343a',.7);ell(x-1.6,y-1.8,3.2,1.9,'rgba(160,190,200,.35)',0);   /* margelle, eau sombre */
  for(let i=0;i<10;i++){const a=i/10*TAU;line(x+Math.cos(a)*10.7,y+Math.sin(a)*10.7,x+Math.cos(a)*12.4,y+Math.sin(a)*12.4,.7,'rgba(59,38,22,.55)')}
  rct(x-15,y,3.4,3.4,0,'#6a4a2a',.8);rct(x+15,y,3.4,3.4,0,'#6a4a2a',.8);line(x-15,y,x+15,y,1.8,'#4a3220');ell(x+6,y,2.2,2.2,'#8a6a3e',.8);line(x+3,y,x+6,y,.7,INK)};   /* potence, seau */
 const board=(x,y)=>{shadow(x,y,22,6,0,.2,2,3);post(x-9,y+3,1.7);post(x+9,y+3,1.7);rct(x,y,22,6,0,'#8a6a3e',1.1);[[-7,-.2],[0,.3],[7,-.1]].forEach(([d,r])=>rct(x+d,y,5.4,4,r,'#f3e6c0',.6))};   /* panneau d'avis */
 const fence0=P=>{cx.lineCap='butt';for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];[[3.8,INK],[2.2,'#c9c3b4']].forEach(([w,c])=>{cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.lineWidth=w;cx.strokeStyle=c;cx.stroke()});cx.setLineDash([3.6,1.4]);cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.lineWidth=2.2;cx.strokeStyle='rgba(59,38,22,.4)';cx.stroke();cx.setLineDash([])}};   /* muret de pierre à assises */
 const tuft=(x,y,s,col)=>{cx.strokeStyle=col||'rgba(90,70,30,.55)';cx.lineWidth=.9;cx.lineCap='round';cx.beginPath();cx.moveTo(x,y);cx.quadraticCurveTo(x-s*.7,y-s*.5,x-s*1.1,y-s*1.8);cx.moveTo(x,y);cx.lineTo(x,y-s*1.9);cx.moveTo(x,y);cx.quadraticCurveTo(x+s*.7,y-s*.5,x+s*1.2,y-s*1.7);cx.stroke();cx.lineCap='butt'};   /* touffe d'herbe de l'Atlas */

 /* ---- tracés de base : chemins (centre de la route, largeur) ---- */
 const ROADS=[
  [[[210,10],[210,54],[210,100],[210,150],[210,198]],14],
  [[[210,108],[180,112],[150,120],[134,132]],14],
  [[[212,108],[244,108],[268,108],[283,108]],14],
  [[[156,246],[128,252],[100,260],[72,268],[42,270],[12,270]],14],
  [[[264,246],[292,252],[322,260],[352,266],[390,270],[410,270]],14],
  [[[210,292],[210,326],[208,362],[208,405],[208,474]],14],
  [[[260,300],[282,316],[302,334],[316,350]],14],
  [[[208,356],[195,386],[192,418],[192,438]],14],
  [[[264,205],[292,205]],14],[[[126,300],[92,318],[72,329]],14]
 ];
 const nearRoad=(x,y,pad)=>ROADS.some(([P,w])=>{for(let i=0;i<P.length-1;i++){const[a,b]=[P[i],P[i+1]],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)<w/2+pad)return true}return false});
 const inBox=(x,y,pad)=>VILLE.L.some(l=>x>l.x-l.w/2-pad&&x<l.x+l.w/2+pad&&y>l.y-l.h/2-pad&&y<l.y+l.h/2+pad+(l.k=='deco'?0:16));
 const blocked=(x,y,pad)=>inBox(x,y,pad)||nearRoad(x,y,pad)||(x>74&&x<346&&y<48)||Math.hypot(x-38,y-68)<28||Math.hypot((x-210)/58,(y-245)/46)<1||(x>170&&x<260&&y>466)||(x>380&&y>260&&y<380);

 cx.save();rrect(12,12,W-24,H-24,7);cx.clip();   /* tout le dessin reste à l'intérieur du cadre */

 /* ============ 1. sol : vélin, lavis, grain ============ */
 cx.fillStyle='rgb('+ATL_VEL+')';cx.fillRect(0,0,W,H);
 wash(210,245,290,ATL_W.v,1.6);wash(60,130,110,ATL_W.f,.7);wash(350,82,100,ATL_W.f,.5);wash(380,320,120,[150,146,130,.34],1);
 [[96,108,52,30],[330,205,58,38],[72,350,56,42],[210,245,80,56],[330,382,50,54],[200,454,48,30],[175,350,48,28]].forEach(([x,y,rx,ry],i)=>{ell(x,y+4,rx,ry,'rgba(150,118,76,.08)',0,(i%2?.1:-.08));ell(x+rx*.2,y+ry*.1,rx*.7,ry*.8,'rgba(150,118,76,.06)',0,.4)});
 /* pâtures (herbe d'enclos) et champs de cendre : lavis + sillons */
 pgn([[241,72],[329,70],[331,121],[240,122]],'rgba(126,134,74,.24)',0);
 pgn([[322,252],[356,246],[356,346],[326,340],[321,300]],'rgba(150,146,128,.46)',0);
 cx.strokeStyle='rgba(90,70,40,.42)';cx.lineWidth=1;for(let i=0;i<9;i++){const y=256+i*10;cx.beginPath();cx.moveTo(326,y+(i%2));cx.quadraticCurveTo(340,y-3+(i%3),356,y-1);cx.stroke()}
 for(let i=0;i<26;i++){const x=328+hs(i,1)*26,y=258+hs(i,2)*80,e=(hs(i,3)-.5)*3;cx.strokeStyle='rgba(120,92,48,.75)';cx.lineWidth=.9;cx.beginPath();cx.moveTo(x,y);cx.quadraticCurveTo(x+e,y-4,x+e*1.5,y-8);cx.stroke()}   /* épis morts */
 /* touffes d'herbe, cailloux, traînées : le sol de l'Atlas, à l'échelle du village */
 for(let i=0;i<150;i++){const x=16+hs(i,4)*(W-32),y=16+hs(i,5)*(H-32);if(blocked(x,y,6)||(x>238&&x<332&&y>66&&y<126))continue;if(hs(i,6)<.7)tuft(x,y,3.4+hs(i,7)*2,hs(i,8)<.2?'rgba(104,88,58,.5)':null);else if(hs(i,6)<.9)stone(x,y,1.2+hs(i,9)*1.2);else{cx.strokeStyle='rgba(96,76,44,.3)';cx.lineWidth=.9;cx.beginPath();cx.moveTo(x,y);cx.quadraticCurveTo(x+6,y-2,x+14,y-1);cx.stroke()}}
 for(let i=0;i<22;i++){const x=244+hs(i,10)*80,y=76+hs(i,11)*42;tuft(x,y,3+hs(i,12)*2,'rgba(84,98,46,.7)')}   /* herbe de l'enclos */
 /* masse de forêt (lavis vert sous les arbres du bord) */
 [[40,60,38,26],[330,48,36,24],[22,250,22,60],[26,380,40,24],[330,392,40,20],[100,394,50,16],[258,394,40,16],[346,170,16,40]].forEach(([x,y,rx,ry])=>ell(x,y,rx,ry,'rgba(88,116,64,.2)',0));

 /* ============ 2. chemins : trois traits comme atlRoad, tous ensemble pour que les carrefours se fondent ============ */
 const rd=(P,lw,col)=>{cx.beginPath();cx.moveTo(P[0][0],P[0][1]);for(let i=0;i<P.length-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];cx.bezierCurveTo(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6,p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6,p2[0],p2[1])}cx.lineWidth=lw;cx.strokeStyle=col;cx.stroke()};
 cx.lineCap='round';cx.lineJoin='round';
 ROADS.forEach(([P,w])=>rd(P,w,'rgba(97,62,32,.78)'));
 ROADS.forEach(([P,w])=>rd(P,w*.76,'#c8a46e'));
 ROADS.forEach(([P])=>rd(P,1.3,'rgba(246,229,190,.82)'));
 ROADS.forEach(([P])=>{cx.setLineDash([3.4,4.6]);rd(P,.9,'rgba(91,58,32,.68)');cx.setLineDash([])});
 cx.lineCap='butt';

 /* ============ 3. place du village : pavés ============ */
 const pl=V('place'),px0=pl.x,py0=pl.y;
 ell(px0+4,py0+4,54,42,'rgba(70,46,22,.2)',0);
 ell(px0,py0,52,41,'#d9ca9f',1.7);
 for(let j=-5;j<=5;j++)for(let i=-8;i<=8;i++){const x=px0+i*6.2+(j%2?3.1:0)+(hs(i,j)-.5)*1.4,y=py0+j*6.6+(hs(j,i)-.5)*1.2,e=Math.hypot((x-px0)/47,(y-py0)/36.5);if(e>1)continue;stone(x,y,2.5+hs(i+9,j)*.7,hs(i,j+40)<.35?'#bcae88':hs(i,j+60)<.5?'#cdbfa3':'#d6c8a2')}   /* pavés en rangs décalés */
 ell(px0,py0,48.5,38,null,1.2,0,'rgba(59,38,22,.55)');
 /* lueur de l'auberge sur le sol */
 const inn=V('auberge');wash(inn.x-16,inn.y+30,40,[255,214,120,.7],1);

 /* ============ 4. objets triés par profondeur (comme l'Atlas : du fond vers le devant) ============ */
 const I=[];const add=(y,f)=>I.push({y,f});

 /* -- place : puits, panneau d'avis, bancs, tonneaux, lanterne -- */
 add(py0+6,()=>{well(px0-14,py0-4);bench(px0-38,py0+14,15,.5);bench(px0+36,py0+16,15,-.5);barrel(px0+40,py0+2,4.6);barrel(px0+46,py0-4,4.2);crate(px0+34,py0+30,7,.15);
  post(px0-2,py0+34,2);ell(px0-2,py0+34,5,5,'rgba(255,214,120,.35)',0)});
 add(238,()=>{shadow(196,240,2,2,0,0);post(196,240,1.8);rct(196,236,11,3.4,.2,'#8a6a3e',.8);rct(196,243,11,3.4,-.15,'#8a6a3e',.8)});   /* poteau indicateur du carrefour */

 /* panneau des commandes : bâtiment propre, séparé de la place et de l'auberge */
 {const l=V('commandes'),x=l.x,y=l.y;add(y+18,()=>{shadow(x,y+5,38,28,0,.2,3,4);fence([[x-25,y+18],[x+25,y+18]],0);post(x-15,y+4,2.1);post(x+15,y+4,2.1);line(x-15,y-20,x-15,y+19,2.2,'#4a3220');line(x+15,y-20,x+15,y+19,2.2,'#4a3220');board(x,y-15);line(x-15,y-20,x+15,y-20,2.4,'#4a3220');ell(x,y-15,2.3,2.3,'#8a2b24',.8)})}

 /* -- auberge : corps de logis en L, lucarne, appentis à bois, auvent éclairé, enseigne, tonneaux -- */
 {const l=V('auberge'),x=l.x,y=l.y;add(y+30,()=>{
   roof(x-26,y-18,44,28,Math.PI/2,ATL_ROOF[1]);dress(x-26,y-18,44,28,Math.PI/2,{n:2});
   roof(x+22,y-33,28,14,0,ATL_ROOF[3]);logs(x+12,y-22,4,2);   /* appentis à bois */
   roof(x-6,y-8,68,42,0,ATL_ROOF[0]);dress(x-6,y-8,68,42,0,{n:4,moss:1,dormer:[.2,-.24,ATL_ROOF[1]]});
   roof(x-16,y+19,26,14,0,ATL_ROOF[2]);post(x-29,y+26,1.8);post(x-3,y+26,1.8);rct(x-16,y+29,10,4,0,'#d7c49a',.9);ell(x-29,y+25,2.5,2.5,'#ffd982',.8);ell(x-3,y+25,2.5,2.5,'#ffd982',.8);   /* lanternes de l'auvent */
   chim(x+10,y-16,9);chim(x-27,y-24,8);smoke(x+10,y-16);smoke(x-27,y-24);
   line(x+28,y-8,x+37,y-8,1.4,INK);shadow(x+42,y-8,11,13,0,.2,2,3);rct(x+42,y-8,11,13,0,'#ecd7a0',1.1);ell(x+42,y-8,2.4,2.4,'#7a4e2a',.7);   /* enseigne : une planche et une chope */
   [[x+38,y+14],[x+45,y+7],[x+44,y+21]].forEach(([a,b])=>barrel(a,b,5));bale(x+34,y+30,.1);bench(x+14,y+30,15,0);bench(x-41,y+9,12,Math.PI/2)})}
 add(168,()=>{cart(210,162,-.25);bale(226,168,.4);bale(198,170,-.2)});   /* charrette garée au nord de la place */

 /* -- atelier du cuir : atelier + appentis, bûcher, séchoir à peaux, cuves de tannage, établi -- */
 {const l=V('atelier'),x=l.x,y=l.y;add(y+28,()=>{
   roof(x-30,y-6,34,24,Math.PI/2,ATL_ROOF[3]);dress(x-30,y-6,34,24,Math.PI/2,{n:2});roof(x+10,y-14,60,38,.03,ATL_ROOF[2]);dress(x+10,y-14,60,38,.03,{n:4,moss:1,dormer:[-.18,-.2,ATL_ROOF[3]]});
   chim(x+26,y-22,8);smoke(x+26,y-22);rct(x+18,y+9,10,4,0,'#d7c49a',.9);logs(x-45,y+14,3,3);
   const rx=x-10,ry=y+22;[[-22,-6],[22,-6],[-22,6],[22,6]].forEach(([a,b])=>post(rx+a,ry+b,1.8));line(rx-22,ry-6,rx+22,ry-6,1.6,INK);line(rx-22,ry+6,rx+22,ry+6,1.6,INK);line(rx-22,ry-6,rx-22,ry+6,1.2,INK);line(rx+22,ry-6,rx+22,ry+6,1.2,INK);   /* séchoir */
   [['#8a5a32',-15],['#a06a3a',-5],['#7a4e2a',5],['#946236',15]].forEach(([c,d])=>{shadow(rx+d,ry,11,12,0,.18,2,2);pgn([[rx+d-5,ry-5],[rx+d+4,ry-6],[rx+d+6,ry+1],[rx+d+3,ry+6],[rx+d-4,ry+5],[rx+d-6,ry]],c,1);line(rx+d-3,ry-1,rx+d+3,ry+1,.6,'rgba(30,12,8,.35)')});   /* peaux tendues */
   [[x+27,y+22,8],[x+42,y+16,6.5]].forEach(([a,b,r])=>{shadow(a,b,r*2,r*2,0,.2,2,3);ell(a,b,r,r,'#9a7443',1.2);ell(a,b,r*.76,r*.76,'#5e4326',.7);ell(a-r*.2,b-r*.2,r*.28,r*.2,'rgba(255,226,180,.35)',0)});   /* cuves de tannage */
   rct(x-14,y+35,24,6,0,'#8a6a3e',1);[[x-20,y+35],[x-8,y+35]].forEach(([a,b])=>post(a,b,1.2));crate(x+36,y+34,7,.2);pgn([[x+46,y+30],[x+52,y+29],[x+54,y+34],[x+47,y+36]],'#946236',.9)})}

 /* -- échoppe du marchand : charpente, auvent rayé, étals et enseigne aux écus -- */
 {const l=V('marchand'),x=l.x,y=l.y;add(y+26,()=>{
   roof(x-14,y-8,52,34,0,ATL_ROOF[1]);dress(x-14,y-8,52,34,0,{n:3,moss:1});
   post(x-34,y+18,1.8);post(x+8,y+18,1.8);rct(x-13,y+20,34,8,0,'#d7c49a',1);
   for(let i=-2;i<=2;i++){rct(x+i*7,y+20,6,8,0,i%2?'#6f4428':'#b58b4a',.8)}
   rct(x+20,y+4,12,16,0,'#b58b4a',1);rct(x+20,y+2,16,5,0,'#6f4428',1);
   shadow(x-20,y+31,11,6,0,.18,2,2);crate(x-20,y+31,7,.15);
   shadow(x+22,y+30,10,6,0,.18,2,2);crate(x+22,y+30,7,-.1);
   ell(x+20,y-2,2.4,2.4,'#d8b55b',1);line(x+20,y-5,x+20,y+1,.7,INK);
 })}

 /* -- herboriste : chaumière, appentis, potager clos en planches, séchoir à herbes, ruches -- */
 {const l=V('herbo'),x=l.x,y=l.y;add(y+24,()=>{
   roof(x-30,y+2,26,22,.06,ATL_ROOF[3]);dress(x-30,y+2,26,22,.06,{n:2});roof(x+8,y-8,48,36,-.04,'#c2a25c');dress(x+8,y-8,48,36,-.04,{n:3,moss:1});
   cx.strokeStyle='rgba(90,64,24,.35)';cx.lineWidth=.8;cx.beginPath();for(let i=-5;i<=5;i++){cx.moveTo(x+8+i*4.2,y-24);cx.lineTo(x+8+i*4.2+.6,y+8)}cx.stroke();   /* brins de chaume */
   chim(x-2,y-14,7);smoke(x-2,y-14);
   fence([[x-44,y+16],[x+30,y+16],[x+30,y+33],[x-44,y+33],[x-44,y+16]],0);
   [[x-32,y+25],[x-6,y+25],[x+18,y+25]].forEach(([a,b],i)=>{rct(a,b,22,10,0,'#7a6040',1);for(let j=0;j<5;j++){const px=a-8+j*4;line(px,b+3,px,b-3,1,'#5f7a3a');ell(px,b-3,1.6,1.6,i==1?'#6d4a7a':i==2?'#b8844a':'#7e9648',.5)}});   /* planches de simples */
   [[x+36,y-14],[x+36,y+2]].forEach(([a,b])=>post(a,b,1.7));line(x+36,y-14,x+36,y+2,1.4,INK);[[-11,'#6d4a7a'],[-6,'#6b7f3f'],[-1,'#7e9648'],[4,'#6d4a7a']].forEach(([d,c])=>ell(x+40,y+d+8,2.2,3.4,c,.7));   /* herbes qui sèchent */
   barrel(x-40,y-18,4.5);[[x+38,y+20],[x+44,y+16]].forEach(([a,b])=>{ell(a,b,3.4,3,'#d9bb6e',.9);line(a-2.4,b,a+2.4,b,.5,INK)})})}   /* ruches */

 /* -- grande tour du mage : l'ancien clocher fissuré, consolidé autour de la cloche muette -- */
 {const l=V('clocher'),x=l.x,y=l.y;add(y+22,()=>{cx.save();cx.translate(x,y);cx.scale(.68,.76);cx.translate(-x,-y);
   fence0([[x+39,y-49],[x-42,y-49],[x-42,y-30]]);fence0([[x-42,y-13],[x-42,y+16]]);
   [[-32,-38],[-23,-43],[-12,-36],[-36,-21],[-19,-23],[-7,-39]].forEach(([a,b],i)=>{shadow(x+a,y+b,5,7,0,.18,1.5,2.5);rct(x+a,y+b,5,7,i*.07,'#b5a88c',.9);line(x+a,y+b-1.5,x+a,y+b+2,.6,'rgba(59,38,22,.6)')});
   /* nef basse et grande tour carrée à contreforts, trois étages de fenêtres, toit en poivrière */
   roof(x-23,y+29,68,42,0,'#8a6a3e');dress(x-23,y+29,68,42,0,{n:4,moss:1});
   rct(x-19,y-42,48,76,0,'#c9b894',1.8);rct(x+3,y-42,26,76,0,'#a88e66',1.1);
   [-42,-18,7,30].forEach(v=>{line(x-24,y+v,x+34,y+v,1.2,'#b2aa95');line(x-24,y+v+2,x+34,y+v+2,.7,'rgba(36,31,29,.7)')});
   [-14,3,20].forEach(v=>[-11,14].forEach(a=>{rct(x+a-3,y+v-5,6,11,0,'#493522',.9);ell(x+a-1,y+v-3,1.3,1.6,'#d7c49a',0)}));
   [[-22,-34],[-22,25],[31,-34],[31,25]].forEach(([a,b])=>{rct(x+a,y+b,7,18,0,'#9b9b8e',.9);line(x+a,y+b,x+a+7,y+b,1,'#d0c3a7')});
   roof(x-22,y-49,54,38,0,'#7c2d22',{hip:1,dx:7,dy:9});
   cx.fillStyle='#b0793a';cx.beginPath();cx.moveTo(x-20,y-66);cx.lineTo(x+7,y-50);cx.lineTo(x-20,y-50);cx.closePath();cx.fill();cx.strokeStyle=INK;cx.lineWidth=1;cx.stroke();
   line(x+6,y-51,x+6,y-70,1.5,'#4a3525');ell(x+6,y-71,2.5,2.5,'#d8bd79',.8);
   /* lueur arcanique discrète aux fenêtres et cloche conservée dans la maçonnerie */
   ell(x+5,y-35,5.2,6,'#3b2616',.8);ell(x+5,y+13,3.8,3.8,'#3b2616',0);
   cx.strokeStyle='rgba(20,14,10,.8)';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(x+8,y-48);cx.lineTo(x+3,y-30);cx.lineTo(x+8,y-20);cx.lineTo(x+2,y-6);cx.stroke();
   line(x+5,y-41,x+5,y-34,1.2,'#d7c49a');pgn([[x+1,y-36],[x+9,y-36],[x+8,y-30],[x+2,y-30]],'#b58b4a',1);ell(x+5,y-30,1,1,'#4a3220',0);crow(x+29,y-38,.55,.9);
   cx.restore();
 })}

 /* -- emplacement réservé : la prêtresse n'est pas encore installée (fondations au sol, piquets à fanions) -- */
 {const l=V('pretesse'),x=l.x,y=l.y;add(y+10,()=>{
   pgn([[x-30,y-26],[x+30,y-26],[x+30,y+8],[x-30,y+8]],'rgba(255,250,232,.3)',0);
   cx.setLineDash([4,3]);cx.strokeStyle='#8a734d';cx.lineWidth=1.4;cx.strokeRect(x-30,y-26,60,34);cx.lineWidth=.9;cx.beginPath();cx.moveTo(x,y-26);cx.lineTo(x,y+8);cx.moveTo(x-30,y-9);cx.lineTo(x+30,y-9);cx.stroke();cx.setLineDash([]);
   [[x-30,y-26],[x+30,y-26],[x+30,y+8],[x-30,y+8]].forEach(([a,b])=>{line(a,b,a,b-9,1.4,'#4a3220');pgn([[a,b-9],[a+8,b-6.5],[a,b-4]],'#8e2e22',.9)});
   [[x+40,y+14],[x+40,y+19],[x+40,y+24]].forEach(([a,b])=>rct(a,b,16,4,0,'#b88f5a',.8));[[x-38,y+16],[x-34,y+20],[x-40,y+22]].forEach(([a,b])=>stone(a,b,3));
   ell(x,y-9,8.5,8.5,'#f3e6c0',1.1);cx.strokeStyle='#3b6623';cx.lineWidth=3;cx.lineCap='butt';cx.beginPath();cx.moveTo(x,y-14);cx.lineTo(x,y-4);cx.moveTo(x-5,y-9);cx.lineTo(x+5,y-9);cx.stroke()})}   /* croix verte de la prêtresse */

 /* -- maisons décoratives (sans interaction) et ruine -- */
 VILLE.L.filter(l=>l.k=='deco').forEach(l=>{const x=l.x,y=l.y;
  if(l.t=='maison')add(y+l.h/2,()=>{const ro=l.r==null?1:l.r,th=l.id=='d3'?0:(hs(x,y)-.5)*.14;roof(x,y-2,l.w*.72,l.h*.6,th,ATL_ROOF[ro],{hip:l.id=='d3'});if(l.id!='d3'){dress(x,y-2,l.w*.72,l.h*.6,th,{n:2,moss:l.id=='d2'});chim(x+l.w*.16,y-8,6);smoke(x+l.w*.16,y-8)}
   if(l.id=='d2'){roof(x+22,y+10,16,14,.1,ATL_ROOF[3]);crate(x-18,y+14,6,.1);bale(x-26,y+6,.3)}
   if(l.id=='d1'){barrel(x-20,y+8,4);bench(x+6,y+19,14,0);logs(x+16,y+14,3,2)}
   if(l.id=='d3'){ell(x+22,y+14,5,3.6,'#7e9648',.8);ell(x-20,y+16,4.4,3.2,'#6b7f3f',.8)}});
  else add(y+l.h/2,()=>{   /* ruine : murs de pierre éboulés (côtés interrompus par des brèches), sol sombre, poutre tombée, gravats */
   const w=l.w*.8,h=l.h*.78,C=[[x-w/2,y-h/2],[x+w/2,y-h/2+2],[x+w/2-3,y+h/2],[x-w/2+2,y+h/2-2]],lr=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],gaps=[[0,[[0,.5],[.68,1]]],[1,[[0,.36],[.55,1]]],[2,[[0,1]]],[3,[[.2,1]]]];
   shadow(x,y,w+2,h+2,0,.2,4,5);pgn([[x-w/2+4,y-h/2+4],[x+w/2-5,y-h/2+6],[x+w/2-6,y+h/2-4],[x-w/2+5,y+h/2-5]],'#4a3a30',0);
   pgn([[x-w/2+4,y-h/2+4],[x-w/2+18,y-h/2+4],[x-w/2+18,y-h/2+14],[x-w/2+4,y-h/2+12]],'rgba(255,226,180,.1)',0);
   [[7.4,INK],[4.8,'#c9bda2']].forEach(([lw,col])=>gaps.forEach(([i,rs])=>rs.forEach(([t0,t1])=>{const p=lr(C[i],C[(i+1)%4],t0),q=lr(C[i],C[(i+1)%4],t1);line(p[0],p[1],q[0],q[1],lw,col)})));
   line(x-10,y-1,x+13,y+7,2.4,'#4a3220');line(x-10,y-1,x+13,y+7,.9,'#8a6a3e');line(x+4,y-8,x+14,y-2,1.6,'#4a3220');
   [[.5,.68,0],[.36,.55,1]].forEach(([t0,t1,i])=>{const m=lr(C[i],C[(i+1)%4],(t0+t1)/2);stone(m[0]-2,m[1]+2,2.6);stone(m[0]+3,m[1]-1,2)});
   [[x-w/2-5,y+h/2-3],[x+w/2+4,y+h/2+1],[x+w/2-2,y-h/2-4],[x-4,y+h/2+4],[x-w/2-6,y-2],[x+w/2+5,y+4]].forEach(([a,b])=>stone(a,b,3));
   cx.strokeStyle='rgba(74,50,32,.85)';cx.lineWidth=1;cx.lineCap='round';cx.beginPath();cx.moveTo(x-w/2-8,y+h/2-8);cx.lineTo(x-w/2-8,y+h/2-16);cx.moveTo(x-w/2-8,y+h/2-12);cx.lineTo(x-w/2-13,y+h/2-17);cx.moveTo(x-w/2-8,y+h/2-14);cx.lineTo(x-w/2-4,y+h/2-19);cx.stroke();cx.lineCap='butt'})});   /* ronce sèche */

 /* -- pâtures : enclos, meule de foin, abreuvoir, corbeau sur la clôture -- */
 {const l=V('patures'),x=l.x,y=l.y,x0=x-l.w/2+2,x1=x+l.w/2-2,y0=y-l.h/2+2,y1=y+l.h/2+2;add(y1,()=>{
   fence([[x0,y+6],[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y+10]],0);
   rct(x-22,y-6,22,7,0,'#8a6a3e',1.1);rct(x-22,y-6,18,3.4,0,'#46647a',0);
   shadow(x+26,y+4,26,26,0,.2,3,4);ell(x+26,y+4,13,12,'#c9a85c',1.5);ell(x+26,y+4,9.4,8.6,'#d9bb6e',.7);ell(x+26,y+4,5,4.4,'#e6cb82',.6);ell(x+22,y+1,3,2,'rgba(255,240,190,.5)',0);   /* meule vue de dessus */
   bale(x-4,y+18,.2);stone(x-30,y+18,2.6);stone(x+6,y-14,2.2);crow(x+4,y0-1,-.3,.9)})}

 /* -- champs de cendre : épouvantail penché -- */
 add(344,()=>{line(326,330,326,344,1.6,'#4a3220');line(319,336,333,334,1.4,'#4a3220');pgn([[319,336],[333,334],[331,342],[321,343]],'#6b6256',.8);ell(326,328,3.2,3.2,'#c9a85c',.9)});

 /* -- forêt du pourtour et quelques arbres isolés : les arbres de l'Atlas (atlTreeV), conifères, feuillus, arbres morts et cendrés -- */
 const trees=[];
 for(let gy=0;gy<29;gy++)for(let gx=0;gx<25;gx++){const x=14+gx*13.8+(hs(gx,gy)-.5)*10,y=14+gy*14.2+(hs(gy,gx+50)-.5)*10,d=Math.min(x-12,W-12-x,y-12,H-12-y);
  if(d>(36+28*hs(gx+7,gy+3))||blocked(x,y,13))continue;if(hs(gx,gy+90)<.16)continue;trees.push([x,y])}
 [[116,142],[150,270],[236,256],[130,252],[320,138],[304,216],[56,226],[142,184],[236,376],[112,296],[158,62],[204,66],[146,76],[226,72],[258,148],[154,236]].forEach(([x,y])=>{if(!blocked(x,y,8)&&Math.hypot((x-180)/58,(y-214)/46)>1)trees.push([x,y,1])});
 trees.forEach(([x,y,iso],i)=>{const q0=atlR(x*1.7,y*2.3),k=hs(x,y*1.3),kd=iso?(k<.5?2:0):(k<.07?1:k<.16?2:0),pin=hs(y,x*.7)<(iso?.3:.58),s=(iso?10:11)+hs(x+y,3)*6,q=j=>j==2?(pin?.05:.95):q0(j);
  add(y,()=>atlTreeV(x,y,s,kd,q,.5))});
 I.sort((a,b)=>a.y-b.y).forEach(o=>{atlReset();o.f()});

 /* ============ 5. traces de l'histoire : pas nus vers l'est, cendres au sol ============ */
 atlReset();for(let i=0;i<8;i++){const t=i/7,x=238+t*92,y=236+t*8+(i%2?2.6:-2.6);ell(x,y,1.7,2.6,'rgba(70,46,22,.5)',0,-.25);[[-1,-3],[0,-3.4],[1,-3]].forEach(([a,b])=>ell(x+a*1.1,y+b,.55,.55,'rgba(70,46,22,.5)',0))}
 [[300,330,8],[112,372,7],[250,262,6]].forEach(([x,y,r])=>{ell(x,y,r,r*.55,'rgba(110,104,94,.22)',0);for(let i=0;i<6;i++)ell(x-r+hs(x+i,y)*r*2,y-3+hs(y+i,x)*6,.9,.6,'rgba(70,64,56,.5)',0)});
 crow(300,244,-.2,.85);crow(314,248,.4,.8);crow(176,200,.9,.85);

 for(let i=0;i<34;i++)ell(16+hs(i,70)*(W-32),16+hs(i,71)*(H-32),.7+hs(i,72)*.8,.5+hs(i,73)*.5,'rgba(110,100,90,.32)',0);   /* cendres en suspension, comme sur l'Atlas */
 cx.restore();   /* fin du clip */

 /* ============ 6. cadre : vignette de papier, double filet d'encre, cartouche, rose des vents ============ */
 atlReset();cx.save();rrect(12,12,W-24,H-24,7);cx.clip();const vg=cx.createRadialGradient(W/2,H/2,H*.28,W/2,H/2,H*.72);vg.addColorStop(0,'rgba(70,44,20,0)');vg.addColorStop(1,'rgba(70,44,20,.24)');cx.fillStyle=vg;cx.fillRect(0,0,W,H);
 cx.fillStyle=atlGrain();cx.globalAlpha=.55;cx.fillRect(0,0,W,H);cx.globalAlpha=1;cx.restore();
 rrect(6,6,W-12,H-12,9);cx.lineWidth=2.6;cx.strokeStyle=INK;cx.stroke();rrect(11,11,W-22,H-22,6);cx.lineWidth=.9;cx.strokeStyle='rgba(59,38,22,.6)';cx.stroke();
 [[18,18,1,1],[W-18,18,-1,1],[18,H-18,1,-1],[W-18,H-18,-1,-1]].forEach(([x,y,a,b])=>{cx.strokeStyle='rgba(59,38,22,.7)';cx.lineWidth=1.1;cx.lineCap='round';cx.beginPath();cx.moveTo(x,y+b*9);cx.quadraticCurveTo(x,y,x+a*9,y);cx.moveTo(x+a*3,y+b*3);cx.lineTo(x+a*6,y+b*6);cx.stroke();cx.lineCap='butt'});
 shadow(180,26,198,26,0,.22,2,3);pgn([[82,14],[278,14],[269,26],[278,38],[82,38],[91,26]],'#ecdcae',1.7);pgn([[88,17.5],[272,17.5],[264,26],[272,34.5],[88,34.5],[96,26]],null,.7,'rgba(59,38,22,.55)');
 ell(38,68,17,17,'rgba(236,220,174,.95)',1.5);ell(38,68,12.5,12.5,null,.6,0,'rgba(59,38,22,.5)');
 pgn([[38,50],[42,68],[38,86],[34,68]],'#efe0b4',1.1);pgn([[20,68],[38,64],[56,68],[38,72]],'#efe0b4',1.1);pgn([[38,50],[41,66],[38,68],[35,66]],ATL_ROOF[0],.9);   /* rose des vents : le nord en rouge */
 ell(38,68,2,2,INK,0);
}
