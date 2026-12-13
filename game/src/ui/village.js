/* Carte de Cendrebourg (chantier C, V1) : onglet « Village » du grimoire, rendu « ui » seulement (css/rendu-village.css).
   AUCUNE règle de jeu ici : ce module DESSINE le village (SVG, déterministe : pas de Math.random) et REDIRIGE les touchers vers des interactions qui existent déjà :
     Auberge → repos complet (innRest, zone.js) + parler à Maëlle (qTalk) · Atelier → panneau Métiers (crOpen) · Place du village → liste des villageois (qTown)
     Herboriste / Clocher → parler à Hesper / Brun (qTalk), une fois rencontrés (QM) · bouton « Toutes les actions du village » → la fenêtre d'origine du village (zone('v')).
   La guérisseuse n'a qu'un emplacement réservé : aucun service en V1.
   Rien n'est sauvegardé par ce module : tout vient de l'état existant (QM, position, trav, C). Données : src/data/village.js. */
let villageSvg=null,villageRet='';                 // dessin fixe (fabriqué une seule fois) · PNJ dont le « Retour » doit ramener à la carte
const villageOn=()=>RENDU.on('ui');
const villageHere=()=>!!P&&map[py][px]=='v';      // le héros est-il dans le village ?
const villageGo=()=>villageHere()&&!trav&&!C;     // peut-il entrer dans un lieu maintenant ?
const villageSt=l=>l.k=='deco'?'deco':l.k=='res'?'res':l.k=='pnj'&&!QM.has(l.np)?'deco':'act';   // act = touchable · res = réservé · deco = décor
const villageMark=l=>{if(!l.np||!QM.has(l.np))return'';if(l.a=='gens'){const m=qMarkAll();return m.includes('✅')?'✔':m.includes('❗')?'!':''}return qMc(l.np)};   // marqueur de quête (mêmes règles que ❗ / ✅)
const villageNote=()=>!villageHere()?'Tu es loin de Cendrebourg : reviens au village pour entrer dans ses lieux.':trav?'Tu es en route : arrête ta marche pour entrer dans un lieu.':'Touche un lieu pour y entrer.';

/* ---------- dessin ---------- */
function villageBuild(){
 let c=0;
 const r=()=>{let h=Math.imul(++c^0x9E3779B1,0x85EBCA6B);h^=h>>>13;h=Math.imul(h,0xC2B2AE35);h^=h>>>16;return(h>>>0)/4294967296},   // 0..1, toujours la même suite
  j=a=>(r()-.5)*2*a,n=v=>Math.round(v*10)/10,INK='#33210f',INK2='#6b5233',
  WALL=['#e7d6a9','#d9c797','#cdb98c'],SIDE=['#bda97c','#ad9a6f','#a08c63'],ROOF=['#8a3a2c','#5a6270','#6e4f30'],
  pt=(p,a)=>n(p[0]+j(a))+' '+n(p[1]+j(a)),
  dd=(P,cl,a=.5)=>'M'+P.map(p=>pt(p,a)).join('L')+(cl?'Z':''),
  poly=(P,f,sw=1.4,x='')=>`<path d="${dd(P,1)}" fill="${f}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"${x}/>`,
  line=(P,sw=1,col=INK,x='')=>`<path d="${dd(P,0,.35)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${x}/>`,
  ell=(cx,cy,rx,ry,f,sw=0,x='')=>`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}"${sw?` stroke="${INK}" stroke-width="${sw}"`:''}${x}/>`,
  rect=(x,y,w,h,f,sw=1.2,o='')=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],f,sw,o),
  curve=P=>{let s='M'+n(P[0][0])+' '+n(P[0][1]);for(let i=1;i<P.length-1;i++)s+='Q'+n(P[i][0])+' '+n(P[i][1])+' '+n((P[i][0]+P[i+1][0])/2)+' '+n((P[i][1]+P[i+1][1])/2);const e=P[P.length-1];return s+'L'+n(e[0])+' '+n(e[1])},
  closed=P=>{const m=P.map((p,i)=>{const q=P[(i+1)%P.length];return[(p[0]+q[0])/2,(p[1]+q[1])/2]});let s='M'+n(m[P.length-1][0])+' '+n(m[P.length-1][1]);P.forEach((p,i)=>{s+='Q'+n(p[0])+' '+n(p[1])+' '+n(m[i][0])+' '+n(m[i][1])});return s+'Z'},
  shadow=(x,y,rx)=>ell(x,y,rx,3.6,'rgba(55,38,18,.22)');

 /* géométrie d'une maison en projection oblique : façade à pignon + pan de toit droit + mur latéral */
 const geo=(x,y,w,h)=>{const d=Math.round(w*.22),e=Math.round(d*.55),fw=w-d,gh=Math.round(h*.32),wt=y+e+gh,wb=y+h;return{x,y,w,h,d,e,fw,wt,wb,A:[x+fw/2,y+e],A2:[x+fw/2+d,y],E:[x+fw,wt],E2:[x+fw+d,wt-e]}};
 const barrel=(x,y)=>poly([[x-5,y-9],[x+5,y-9],[x+6,y-1],[x-6,y-1]],'#9a7443',1.2)+ell(x,y-9,5,1.8,'#b08a52',1)+line([[x-5.6,y-6],[x+5.6,y-6]],.8,INK2)+line([[x-5.8,y-3],[x+5.8,y-3]],.8,INK2);
 const smoke=(x,y)=>`<path d="M${n(x)} ${n(y)}q-5-6 0-11t1-11q-4-5 1-9" fill="none" stroke="rgba(95,84,72,.55)" stroke-width="2.2" stroke-linecap="round"/>`;
 const crow=(x,y,f=1)=>`<g transform="translate(${x} ${y}) scale(${f} 1)" fill="#1f1812"><ellipse rx="4.2" ry="2.6"/><circle cx="3.6" cy="-2" r="1.9"/><path d="M5.2-2.5l3 .9-3 .6zM-3.8.6l-5.2-1.4 4.6 2.8z"/><path d="M-1 2.2v3.2M1 2.2v3.2" stroke="#1f1812" stroke-width=".8"/></g>`;
 const tree=(x,y,s=1)=>shadow(x+2,y+1,9*s)+poly([[x-3*s,y],[x-2*s,y-16*s],[x-1*s,y-31*s],[x+1.2*s,y-31*s],[x+2.4*s,y-16*s],[x+3.6*s,y]],'#4a3420',1.1)+
  [[[-1,-20],[-10,-29],[-15,-31]],[[0,-24],[9,-33],[13,-34]],[[-1,-29],[-5,-40],[-4,-45]],[[1,-30],[6,-39]],[[-8,-27],[-11,-35]]].map(b=>line(b.map(q=>[x+q[0]*s,y+q[1]*s]),1.5*s,'#4a3420')).join('');
 const fence=(x1,y1,x2,y2)=>{const L=Math.hypot(x2-x1,y2-y1),k=Math.max(2,Math.round(L/10));let s=line([[x1,y1-5],[x2,y2-5]],1,INK2)+line([[x1,y1-9],[x2,y2-9]],1,INK2);for(let i=0;i<=k;i++){const px=x1+(x2-x1)*i/k,py=y1+(y2-y1)*i/k;s+=line([[px,py],[px,py-11]],1.5,'#5a4228')}return s};
 const tuft=(x,y)=>line([[x-3,y],[x-4,y-5]],.9,'#6b7f3f')+line([[x,y],[x,y-6]],.9,'#7e8a45')+line([[x+3,y],[x+4,y-5]],.9,'#6b7f3f');
 const house=(x,y,w,h,o={})=>{
  const g=geo(x,y,w,h),{d,e,fw,wt,wb,A,A2,E,E2}=g,wi=o.w||0,rc=o.thatch?'#c2a25c':ROOF[o.r||0];
  let s=shadow(x+w*.5,wb,w*.52);
  s+=poly([[x+fw,wt],E2,[x+fw+d,wb-e],[x+fw,wb]],SIDE[wi]);                                       // mur latéral (ombré)
  s+=poly([[x,wb],[x,wt],A,[x+fw,wt],[x+fw,wb]],WALL[wi]);                                         // façade
  s+=poly([[A[0]-1.5,A[1]-1],[A2[0]+1,A2[1]-1],[E2[0]+2.5,E2[1]],[E[0]+2.5,E[1]+2.5]],rc);         // pan de toit
  for(let i=1;i<4;i++){const t=i/4;s+=line([[A[0]+(E[0]-A[0])*t,A[1]+(E[1]-A[1])*t],[A2[0]+(E2[0]-A2[0])*t,A2[1]+(E2[1]-A2[1])*t]],.7,'rgba(25,14,5,.42)')}
  if(o.beams)s+=line([[x,wt+(wb-wt)*.42],[x+fw,wt+(wb-wt)*.42]],1.2,INK2)+line([[x+2,wb],[x+fw*.22,wt+(wb-wt)*.42]],1,INK2)+line([[x+fw-2,wb],[x+fw*.78,wt+(wb-wt)*.42]],1,INK2);
  const dw=Math.max(8,Math.round(fw*.2)),dh=Math.round((wb-wt)*.64),dx=x+fw*.5-dw/2;
  s+=`<path d="M${n(dx)} ${n(wb)}V${n(wb-dh+dw/2)}a${n(dw/2)} ${n(dw/2)} 0 0 1 ${n(dw)} 0V${n(wb)}z" fill="#3a2714" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`;
  const ww=Math.max(7,Math.round(fw*.15)),wh=Math.round((wb-wt)*.3),wy=wt+(wb-wt)*.2;
  [x+fw*.16,x+fw*.68].forEach((wx,i)=>{const lit=o.lit&&(o.lit==2||i==0);if(lit)s+=`<circle cx="${n(wx+ww/2)}" cy="${n(wy+wh/2)}" r="13" fill="url(#vlg-glow)"/>`;
   s+=rect(wx,wy,ww,wh,lit?'#f2c15a':'#4a3320',1.1);s+=line([[wx+ww/2,wy],[wx+ww/2,wy+wh]],.7,lit?INK:'#2b1d10')+(lit?line([[wx,wy+wh/2],[wx+ww,wy+wh/2]],.7):'')});
  if(g.A[1]+8<wt-3)s+=ell(A[0],wt-5,2.6,2.6,lit0(o),1);
  const cx=A[0]+(E[0]-A[0])*.72+d*.5,cy=A[1]+(E[1]-A[1])*.72-e*.5;
  if(!o.thatch&&!o.noChim)s+=rect(cx-3,cy-9,6.5,10,'#8e887c',1)+line([[cx-4,cy-9],[cx+4,cy-9]],1.3);
  if(o.smoke)s+=smoke(cx,cy-10);
  return s};
 const lit0=o=>o.lit?'#f2c15a':'#4a3320';
 const ghost=(x,y,w,h)=>{const g=geo(x,y,w,h),{d,e,fw,wt,wb,A,A2,E,E2}=g,st=`fill="rgba(255,250,232,.28)" stroke="#8a734d" stroke-width="1.3" stroke-dasharray="3.5 3" stroke-linejoin="round"`;
  return `<path d="M${x} ${wb}V${wt}L${n(A[0])} ${n(A[1])}L${n(x+fw)} ${wt}V${wb}z" ${st}/><path d="M${n(A[0])} ${n(A[1])}L${n(A2[0])} ${n(A2[1])}L${n(E2[0])} ${n(E2[1])}L${n(x+fw+d)} ${n(wb-e)}L${n(x+fw)} ${wb}" fill="none" stroke="#8a734d" stroke-width="1.3" stroke-dasharray="3.5 3" stroke-linejoin="round"/>`+
   [[x-4,wb+1],[x+fw+d+3,wb-e+1],[x+fw+2,wb+3]].map(([a,b])=>line([[a,b],[a,b-12]],1.6,'#5a4228')+`<path d="M${a} ${b-12}l7 2.5-7 2.5z" fill="${'#8e2e22'}" stroke="${INK}" stroke-width=".7"/>`).join('')};

 const A={};                                                           // un dessin par type de lieu ; chacun reçoit le lieu (centre x,y · taille w,h)
 A.maison=l=>{const o={w:l.c?l.c[0]:0,r:l.c?l.c[1]:0};return house(l.x-l.w/2,l.y-l.h/2,l.w,l.h,o)};
 A.auberge=l=>{const x=l.x-l.w/2,y=l.y-l.h/2,g=geo(x,y,l.w-8,l.h-4),dx=x+g.fw*.5;
  return house(x,y,l.w-8,l.h-4,{w:0,r:0,lit:2,smoke:1,beams:1})+barrel(x+9,y+l.h-5)+barrel(x+20,y+l.h-6)+
   `<circle cx="${n(dx+9)}" cy="${n(g.wb-14)}" r="9" fill="url(#vlg-glow)"/>`+line([[dx+9,g.wb-20],[dx+9,g.wb-16]],.9)+rect(dx+7.2,g.wb-16,3.6,5,'#f2c15a',.8)+
   line([[x-1,g.wt+6],[x-9,g.wt+6]],1.3,'#4a3420')+line([[x-7,g.wt+6],[x-7,g.wt+9]],.8)+rect(x-13,g.wt+9,12,10,'#ead49c',1)+
   `<path d="M${n(x-10)} ${n(g.wt+12)}h6v4.5a3 3 0 0 1-6 0zM${n(x-4)} ${n(g.wt+13)}h1.6v2.4h-1.6" fill="none" stroke="${INK}" stroke-width=".9"/>`};
 A.atelier=l=>{const x=l.x-l.w/2,y=l.y-l.h/2,w=l.w,h=l.h;let s=shadow(x+w*.5,y+h,w*.5);
  s+=poly([[x+6,y+24],[x+w-12,y+22],[x+w-12,y+h-4],[x+6,y+h-4]],'#a98456');
  for(let i=1;i<6;i++)s+=line([[x+6+i*(w-18)/6,y+24],[x+6+i*(w-18)/6,y+h-4]],.6,'rgba(40,25,10,.5)');
  s+=poly([[x+w-12,y+22],[x+w-2,y+16],[x+w-2,y+h-9],[x+w-12,y+h-4]],'#8a6a3e');                      // flanc
  s+=rect(x+14,y+h-26,w-40,6,'#7a5a32',1.2)+line([[x+17,y+h-20],[x+17,y+h-4]],2,'#4a3420')+line([[x+w-29,y+h-20],[x+w-29,y+h-4]],2,'#4a3420');   // établi
  s+=rect(x+20,y+h-31,9,5,'#5a4228',.9)+line([[x+36,y+h-28],[x+46,y+h-34]],1.5,'#4a3420')+rect(x+44,y+h-37,6,4,'#6b6b6e',.9);               // outils
  s+=poly([[x+w-26,y+h-4],[x+w-26,y+h-20],[x+w-12,y+h-20],[x+w-12,y+h-4]],'#9a7443',1.2)+ell(x+w-19,y+h-20,7,2.2,'#5a3a1a',1)+line([[x+w-26,y+h-14],[x+w-12,y+h-14]],.8,INK2);   // cuve à tan
  s+=line([[x+8,y+28],[x+w-14,y+28]],1.4,'#4a3420');[0,1,2].forEach(i=>{const hx=x+16+i*17;s+=poly([[hx-4,y+29],[hx+4,y+29],[hx+5,y+43],[hx+1,y+47],[hx-5,y+42]],['#8a5a32','#a06a3a','#7a4e2a'][i],1)});   // peaux suspendues
  s+=poly([[x-2,y+26],[x+8,y+7],[x+w-2,y+1],[x+w+4,y+20]],'#6e4f30')+line([[x+3,y+20],[x+w,y+11]],.8,'rgba(25,14,5,.5)')+line([[x+0,y+24],[x+w+2,y+16]],.8,'rgba(25,14,5,.5)');   // toit en appentis
  s+=line([[x+3,y+25],[x+3,y+h-3]],2.6,'#4a3420')+poly([[x+w-26,y+8],[x+w-8,y+6],[x+w-8,y+17],[x+w-26,y+18]],'#d8c18a',1)+                                                        // poteau, enseigne
   `<path d="M${n(x+w-21)} ${n(y+14)}l8-5.5M${n(x+w-15)} ${n(y+8.5)}l3 2.5" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
  return s};
 A.place=l=>{const cx=l.x,cy=l.y+4;let s=ell(cx,cy+3,47,26,'rgba(55,38,18,.18)')+ell(cx,cy,45,25,'#d9ca9f',1.3);
  for(let i=0;i<16;i++){const a=i/16*6.283+r()*.3,k=.5+.4*r();s+=ell(cx+Math.cos(a)*45*k,cy+Math.sin(a)*25*k,3.4,1.9,'#bcae88',.6)}
  s+=ell(cx,cy+2,13,6.5,'rgba(55,38,18,.25)')+poly([[cx-11,cy-1],[cx-11,cy+8],[cx+11,cy+8],[cx+11,cy-1]],'#b9b3a3',1.3)+ell(cx,cy-1,11,5.2,'#a9a396',1.3)+ell(cx,cy-1,8,3.6,'#2c241c');
  s+=line([[cx-12,cy-1],[cx-12,cy-22]],1.8,'#4a3420')+line([[cx+12,cy-1],[cx+12,cy-22]],1.8,'#4a3420')+poly([[cx-16,cy-21],[cx,cy-31],[cx+16,cy-21]],'#6e4f30',1.3)+line([[cx,cy-22],[cx,cy-9]],.8)+rect(cx-2.5,cy-10,5,4,'#8a6a3e',.8);
  const bx=cx+33,by=cy-4;s+=line([[bx-8,by+4],[bx-8,by-13]],1.8,'#4a3420')+line([[bx+8,by+4],[bx+8,by-13]],1.8,'#4a3420')+rect(bx-11,by-21,22,13,'#b99a62',1.2)+rect(bx-8,by-19,8,6,'#efe3c0',.7)+rect(bx+1,by-18,7,8,'#efe3c0',.7)+line([[bx-7,by-11],[bx-2,by-11]],.6)+line([[bx+2,by-9],[bx+7,by-9]],.6);
  return s};
 A.chaumiere=l=>{const x=l.x-l.w/2,y=l.y-l.h/2;let s=house(x+8,y,l.w-8,l.h-6,{w:l.c[0],thatch:1,noChim:1}),g=geo(x+8,y,l.w-8,l.h-6);
  [0,1,2,3].forEach(i=>{const hx=g.x+8+i*Math.round(g.fw/4.2);s+=line([[hx,g.wt+1],[hx,g.wt+7]],.8)+ell(hx,g.wt+10,2.3,3.5,i%2?'#6d4a7a':'#6b7f3f',.7)});
  const cx=g.A[0]+(g.E[0]-g.A[0])*.6+g.d*.5,cy=g.A[1]+(g.E[1]-g.A[1])*.6-g.e*.5;s+=rect(cx-3,cy-9,6.5,10,'#8e887c',1)+line([[cx-4,cy-9],[cx+4,cy-9]],1.3);
  s+=rect(x,y+l.h-17,15,13,'#8a7048',1)+[0,1,2].map(i=>line([[x+3+i*4.5,y+l.h-13],[x+3+i*4.5,y+l.h-8]],1,'#6b7f3f')+ell(x+3+i*4.5,y+l.h-14,1.8,2,'#7e8a45')).join('');
  return s};
 A.clocher=l=>{const x=l.x-l.w/2,y=l.y-l.h/2,w=l.w,h=l.h,tw=28,tx=x+w-tw-12,tb=y+h-2,tt=y+30,nv=house(x,y+h-46,w-tw-8,46,{w:2,r:1,noChim:1});
  let s=shadow(x+w*.5,tb+1,w*.5)+nv;
  s+=poly([[tx+tw,tt],[tx+tw+9,tt-5],[tx+tw+9,tb-5],[tx+tw,tb]],'#9d978a')+poly([[tx,tb],[tx,tt],[tx+tw,tt],[tx+tw,tb]],'#bdb7a8');
  for(let i=1;i<7;i++)s+=line([[tx,tt+i*(tb-tt)/7],[tx+tw,tt+i*(tb-tt)/7]],.6,'rgba(40,32,22,.35)');
  s+=`<path d="M${n(tx+8)} ${n(tt+22)}v-12a6 6 0 0 1 12 0v12z" fill="#2b2018" stroke="${INK}" stroke-width="1.2"/>`+poly([[tx+11,tt+20],[tx+9.5,tt+24],[tx+18.5,tt+24],[tx+17,tt+20],[tx+16,tt+14],[tx+12,tt+14]],'#b0793a',.9)+ell(tx+14,tt+25,1.4,1.4,INK,0);
  s+=line([[tx+5,tt+30],[tx+10,tt+36],[tx+4,tt+43],[tx+11,tt+50],[tx+7,tb-8]],1.4)+`<path d="M${n(tx+9)} ${n(tb)}v-11a5 5 0 0 1 10 0v11z" fill="#3a2714" stroke="${INK}" stroke-width="1.2"/>`;
  s+=poly([[tx+tw,tt],[tx+tw/2,y+4],[tx+tw+9,tt-5]],'#4b525e')+poly([[tx-3,tt+1],[tx+tw/2,y+4],[tx+tw+3,tt+1]],'#5a6270')+line([[tx+tw/2,y+4],[tx+tw/2,y-3]],1.2)+line([[tx+tw/2-3,y-1],[tx+tw/2+3,y-1]],1.2);
  return s+crow(tx+tw/2+11,y+22)};
 A.reserve=l=>{const x=l.x-l.w/2+4,y=l.y-l.h/2,w=l.w-10,h=l.h-6,g=geo(x,y,w,h);let s=shadow(x+w*.5,g.wb+1,w*.5)+ghost(x,y,w,h);
  return s+line([[x+g.fw/2,g.wb+6],[x+g.fw/2,g.wb-14]],1.8,'#5a4228')+`<circle cx="${n(x+g.fw/2)}" cy="${n(g.wb-20)}" r="8" fill="#efe3c0" stroke="${INK}" stroke-width="1.1"/><path d="M${n(x+g.fw/2-1.8)} ${n(g.wb-26)}h3.6v4.2h4.2v3.6h-4.2v4.2h-3.6v-4.2h-4.2v-3.6h4.2z" fill="#3b6623"/>`};
 A.ruine=l=>{const x=l.x-l.w/2,y=l.y-l.h/2;let s=house(x,y,l.w,l.h,{w:l.c[0],r:l.c[1],noChim:1}),g=geo(x,y,l.w,l.h);
  s+=poly([[g.A[0]+4,g.A[1]+1],[g.A[0]+11,g.A[1]+8],[g.A[0]+8,g.A[1]+14],[g.A[0]+15,g.A[1]+13],[g.E[0]-2,g.E[1]-3],[g.E[0]-8,g.E[1]-8]],'#2b2018',1)+line([[g.A[0]+9,g.A[1]+1],[g.A[0]+10,g.A[1]-5]],1.6,'#4a3420')+line([[g.A[0]+15,g.A[1]+4],[g.A[0]+19,g.A[1]-3]],1.6,'#4a3420');
  return s+ell(x+g.fw*.5,g.wt-1,g.fw*.4,3,'rgba(30,22,16,.35)')};

 /* ---------- décor fixe ---------- */
 const ROADS=[[[180,26],[178,70],[181,112],[177,160]],[[181,112],[152,124],[122,134],[108,137]],[[183,104],[201,118],[213,128]],[[134,204],[104,216],[74,232],[30,242]],
  [[222,204],[254,212],[300,215],[356,226]],[[286,208],[286,216]],[[278,216],[272,232],[270,240]],[[178,242],[181,282],[176,322],[178,336]],[[78,232],[73,246],[70,258]],[[181,276],[196,290],[206,300]]];
 const road=P=>`<path d="${curve(P)}" fill="none" stroke="#8a734d" stroke-width="12.5" stroke-linecap="round" stroke-linejoin="round"/><path d="${curve(P)}" fill="none" stroke="#e9dcb7" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="${curve(P)}" fill="none" stroke="#cbb88b" stroke-width="1" stroke-linecap="round" stroke-dasharray="1 5"/>`;
 const segD=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)};
 const free=(x,y,m)=>ROADS.every(P=>P.every((p,i)=>!i||segD(x,y,P[i-1],p)>m+4))&&VILLE.L.every(l=>Math.abs(x-l.x)>l.w/2+m||Math.abs(y-l.y)>l.h/2+m+8);
 let top=`<defs><radialGradient id="vlg-glow"><stop offset="0" stop-color="#ffd978" stop-opacity=".85"/><stop offset="1" stop-color="#ffd978" stop-opacity="0"/></radialGradient><clipPath id="vlg-clip"><rect x="11" y="11" width="338" height="318" rx="5"/></clipPath></defs>`+
  `<rect x="6" y="6" width="348" height="328" rx="8" fill="rgba(247,238,212,.5)" stroke="${INK}" stroke-width="2.2"/><g clip-path="url(#vlg-clip)">`;
 const gp=[];for(let i=0;i<22;i++){const a=i/22*6.283;gp.push([180+Math.cos(a)*(158+j(9)),170+Math.sin(a)*(142+j(8))])}
 top+=`<path d="${closed(gp)}" fill="#dccb9f" stroke="#8a734d" stroke-width="1" stroke-dasharray="2 3"/>`;
 [[112,188,30,9],[250,262,26,8],[150,318,22,7],[66,252,20,6],[306,206,18,5],[210,52,20,6]].forEach(([x,y,rx,ry])=>{top+=ell(x,y,rx,ry,'rgba(120,116,108,.26)');for(let i=0;i<9;i++)top+=ell(x+j(rx),y+j(ry),.7,.7,'rgba(70,66,60,.5)')});   // cendres au sol
 top+=ROADS.map(road).join('');
 for(let i=0,k=0;i<160&&k<30;i++){const x=22+r()*316,y=22+r()*296;if(free(x,y,6)){top+=tuft(x,y);k++}}
 [[236,208],[246,212],[258,214],[272,215],[288,218],[304,220],[318,223]].forEach(([x,y],i)=>{top+=ell(x,y+(i%2?2.5:-2.5),1.5,2.4,'none',.7,' transform="rotate(-8 '+x+' '+y+')"')});   // pas nus, vers l'est
 top+=fence(254,62,344,62)+fence(344,62,344,116)+fence(344,116,254,116)+fence(254,116,254,92)+
  `<path d="M312 114q-1-17 12-17t13 17z" fill="#c2a25c" stroke="${INK}" stroke-width="1.3"/>`+line([[318,108],[330,100]],.8,INK2)+line([[322,112],[334,104]],.8,INK2)+
  [[272,100],[286,98],[300,102]].map(([x,y])=>tuft(x,y)).join('')+
  tree(152,68,1)+tree(22,308,.9)+tree(342,202,.9)+
  `<text x="300" y="79" text-anchor="middle" font-size="9.5" font-style="italic" fill="${INK2}" font-family="Georgia,serif">Pâtures</text>`+
  `<text transform="translate(346 238) rotate(90)" font-size="9.5" font-style="italic" fill="${INK2}" font-family="Georgia,serif">Champs de cendre</text>`+
  `<text x="192" y="326" font-size="9.5" font-style="italic" fill="${INK2}" font-family="Georgia,serif">Chemin du sud</text>`+`</g>`;
 const on={},off={};
 VILLE.L.forEach(l=>{on[l.id]=A[l.t](l);off[l.id]=l.t0?A[l.t0](l):on[l.id]});
 const fg=crow(272,84)+crow(205,296,-1)+crow(150,254)+crow(318,92,-1)+crow(104,180);
 const cd=`<path d="M82 14h196l-9 12 9 12H82l9-12z" fill="#ead9aa" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M89 17.5h182l-7 8.5 7 8.5H89l7-8.5z" fill="none" stroke="${INK2}" stroke-width=".7"/><text x="180" y="33" text-anchor="middle" font-size="17" letter-spacing="2.4" fill="${INK}" font-family="Georgia,serif" class="vil-title">CENDREBOURG</text>`;
 const cp=`<g transform="translate(40 66)"><circle r="17" fill="rgba(247,238,212,.7)" stroke="${INK}" stroke-width="1.2"/><circle r="12.5" fill="none" stroke="${INK2}" stroke-width=".6"/><path d="M0-15l3.4 12-3.4 3-3.4-3zM0 15l3.4-12-3.4-3-3.4 3zM-15 0l12-3.4 3 3.4-3 3.4zM15 0l-12-3.4-3 3.4 3 3.4z" fill="${INK}" stroke="${INK}" stroke-width=".6" stroke-linejoin="round"/><path d="M0-15l3.4 12-3.4 3z" fill="#8e2e22"/><text y="-21" text-anchor="middle" font-size="9" fill="${INK}" font-family="Georgia,serif">N</text></g>`;
 const co=[[16,16,1,1],[344,16,-1,1],[16,324,1,-1],[344,324,-1,-1]].map(([x,y,a,b])=>`<path d="M${x} ${y+b*14}q0-${14*b} ${14*a}-${14*b}" fill="none" stroke="${INK}" stroke-width="1.1" transform="translate(0 0)"/><circle cx="${x+a*4}" cy="${y+b*4}" r="1.6" fill="${INK}"/>`).join('');
 return{top,on,off,fg,frame:cd+cp+co}}

/* ---------- panneau ---------- */
function villagePanel(){
 if(!villageSvg)villageSvg=villageBuild();
 const A=villageSvg,go=villageGo();
 let s=A.top;
 VILLE.L.slice().sort((a,b)=>a.y+a.h/2-(b.y+b.h/2)).forEach(l=>{s+=villageSt(l)=='act'?A.on[l.id]:A.off[l.id]});
 s+=A.fg;
 VILLE.L.forEach(l=>{const st=villageSt(l);if(st=='deco')return;
  const m=villageMark(l),w=Math.round(l.n.length*5.1+18),ty=Math.round(l.y+l.h/2-4),hx=l.x-l.w/2,hy=l.y-l.h/2;
  s+=`<g class="vb ${st}" role="button" tabindex="0" data-a="vb" data-b="${l.id}" aria-label="${l.n}${st=='res'?', emplacement réservé':''}"><rect class="vb-hit" x="${hx}" y="${hy}" width="${l.w}" height="${Math.round(l.h+16)}" rx="7" fill="transparent"/>`+
   `<rect class="vb-tag" x="${Math.round(l.x-w/2)}" y="${ty}" width="${w}" height="17" rx="4"/><text class="vb-txt" x="${l.x}" y="${ty+12.4}" text-anchor="middle" font-size="11" font-family="Georgia,serif">${l.n}</text>`+
   (m?`<g class="vb-mk ${m=='✔'?'ok':'new'}"><circle cx="${Math.round(l.x+l.w/2-4)}" cy="${Math.round(l.y-l.h/2+4)}" r="8"/><text x="${Math.round(l.x+l.w/2-4)}" y="${Math.round(l.y-l.h/2+8)}" text-anchor="middle" font-size="12">${m=='✔'?'✓':'!'}</text></g>`:'')+`</g>`});
 return`<h2>Le village</h2><svg class="vil${go?'':' off'}" viewBox="0 0 ${VILLE.w} ${VILLE.h}" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Plan de Cendrebourg">${s}${A.frame}</svg>`+
  `<p class="vil-note" aria-live="polite">${villageNote()}</p><button class="svb vil-hub" type="button" data-a="vb" data-b="hub"${go?'':' disabled'}>📜 Toutes les actions du village</button>`}

/* ---------- interactions : on redirige vers ce qui existe ---------- */
function villageEnter(){if(C||!P)return;tab='vil';selIt=null;$('sh').scrollTop=0;panel()}   // « Entrer dans le village » (bouton de l'Atlas) ou onglet Village
function villageSay(t){const e=$('shp').querySelector('.vil-note');if(!e)return;e.textContent=t;e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit')}   // message passager (le texte d'état revient au prochain dessin)
const villageBack=(b,h)=>(quests(),zshow(regionName(px,py),h,[['Retour au village',zclose]]));   // fin de fenêtre quand on vient de la carte
function villageInn(){const o=[['🍺 Dormir à l\'auberge (repos complet)',()=>innRest('v',villageBack)]];
 if(QM.has('maelle'))o.push(['🗣️ Parler à '+QN.maelle.n+qMark('maelle'),()=>{villageRet='maelle';qTalk('maelle')}]);
 o.push(['Retour au village',zclose]);zshow('🍺 Auberge',"<p>Une lumière vacille à l'auberge. Un lit propre t'y attend.</p>",o)}
function villageWork(){const e=ateliersIci();if(e.length==1)return crOpen(e[0].mt);
 zshow('🔨 Atelier du village','<p>'+ATELIERS.find(a=>a.id=='village').t+'</p>',e.map(x=>[x.a.e+' '+x.a.n+' : '+MET[x.mt].n,()=>{zclose();crOpen(x.mt)}]).concat([['Retour au village',zclose]]))}
function villageTap(id){
 if(C||!P||zopen())return;
 if(id=='hub')return villageGo()?zone(map[py][px]):villageSay(villageNote());
 const l=VILLE.L.find(x=>x.id==id);if(!l)return;
 if(l.k=='res')return villageSay("Cet emplacement est réservé : la guérisseuse n'est pas encore installée à Cendrebourg.");
 if(villageSt(l)!='act')return;
 if(!villageGo())return villageSay(villageNote());
 if(l.a=='auberge')villageInn();else if(l.a=='atelier')villageWork();else if(l.a=='gens')qTown();else{villageRet=l.np;qTalk(l.np)}}
$('sh').addEventListener('keydown',e=>{if(e.key!='Enter'&&e.key!=' ')return;const b=e.target.closest&&e.target.closest('g[data-a="vb"]');if(b){e.preventDefault();villageTap(b.getAttribute('data-b'))}});   // clavier (essais sur ordinateur)
