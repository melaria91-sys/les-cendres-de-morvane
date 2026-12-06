/* Combat : démarrage, sorts (dégâts, zones, élan, soins, statuts), tour des ennemis (capacités), victoire / défaite. */
const mstat=(m,lv)=>{const o=m[6]||{},g=Math.max(0,lv-P.lv-MS.slack),f=(1+MS.dmg*(lv-1))*(1+MS.gd*g)*MS.dx,h=Math.round(m[2]*(1+MS.hp*(lv-1))*(1+MS.gh*g)*MS.hx),fs=1+MS.dmg*.5*(lv-1);
return{n:m[0],e:m[1],lv,hp:h,hpm:h,po:m[3],d:[Math.round(m[4]*f),Math.round(m[5]*f)],pm:ePmBase(o),c:o.c||3,s:o.s||1,fl:o.fl,kt:o.kt,k:o.k,dr:o.dr,au:o.au||'#c0392b',t:o.t||'',
ar:Math.round((o.ar||0)*(1+.1*(lv-1))),grp:o.grp,bh:o.sp,bs:o.bs,ab:o.ab||'',fx:(o.fx||[]).map(([k,v,t,ch])=>[k,(k=='psn'||k=='brn')?Math.max(1,Math.round(v*fs)):v,t,ch]),st:[]}},
mxp=e=>Math.round((8+4*e.lv)*(e.bs?3:1)*Math.max(.35,Math.min(1.5,1+.06*(e.lv-P.lv)))),
bonusOf=s=>Math.max(0,(P[CL[P.cls].dm]-5)/3)*(s.pa/3),
inRng=(s,u)=>{const d=dm(C.pl,u),k=s.k||'dmg';return k=='aoe'?d<=(s.r||1):k=='self'?false:d>=s.a&&d<=s.b};
function startCombat(b,o={}){if(C||!P)return;hvStop('combat');const ty=o.types,xe=o.en,n=xe?xe.length:ty?ty.length:(o.n||Math.min(3,rl(2)+(P.lv>2?1:0))),pool=xe?null:MON[b],zl=xe?null:ZL[b],ob=new Map(),en=[],now=performance.now(),cd={},us={};
SP[P.cls].forEach((s,i)=>{if(s.use)us[i]=s.use});
const pl={p:1,get hp(){return P.hp},set hp(v){P.hp=v},get hpm(){return P.hpm},get lv(){return P.lv},x:1,y:6,vx:1,vy:6,pa:6,pm:pmOf(),e:P.cls=='g'?'🛡️':'🏹',s:1,au:'#d9b46a',sp:now+120,st:[]};
C={pl,en,ob,oa:new Map(),b,lb:o.lb,nm:o.nm,dj:o.dj,sel:null,ins:null,rd:1,fl:[],fx:[],pt:[],busy:1,ep:0,act:null,drop:o.drop||[],cd,us,wc:0,xr:o.xr,td:tdOn()};
for(let i=0;i<n;i++){const m=xe?xe[i][0]:ty?pool[ty[i]]:pool[rl(pool.length)-1],l=xe?xe[i][1]:Math.max(zl[0],Math.min(rr(zl[0],zl[1]),P.lv+2));let x,y;do{x=rr(4,7);y=rr(0,3)}while(en.some(e=>e.x==x&&e.y==y));const e=mstat(m,l);e.x=e.vx=x;e.y=e.vy=y;e.sp=now+300+i*230;en.push(e)}
for(let k=0;k<40;k++){ob.clear();while(ob.size<(o.obn==null?7:o.obn)){const x=rr(0,7),y=rr(0,7);if(!(x<3&&y>4)&&!en.some(e=>e.x==x&&e.y==y))ob.set(x+','+y,rl(3)-1)}const m=bfs(pl,99);if(en.every(e=>A4.some(([a,c])=>m.has((e.x+a)+','+(e.y+c)))))break}
const shell=$('cb'),thisFight=C;shell.classList.remove('leaving','entering');void shell.offsetWidth;shell.classList.add('entering');shell.style.display='flex';if(typeof grFightOpen=='function')grFightOpen();setTimeout(()=>{if(C===thisFight)shell.classList.remove('entering')},420);$('cres').className='';$('cl').innerHTML='';cbuild();cfit();
cl(`<b>${xe?'Combat !':'Embuscade !'}</b> ${en.map(e=>e.e+' '+e.n+' (niv. '+e.lv+')').join(', ')} — ${C.nm||B[b].n}.`);const eg=Math.max(...en.map(e=>e.lv-P.lv));if(eg>=5)cl(`<b>⚠️ Ces créatures te dépassent de ${eg} niveaux : très dangereux.</b>`);
C.bn={t:now+250,x:o.boss?'Boss !':xe?'Combat !':'Embuscade !',c:'#e0604f'};C.bn.foes=C.en.map(e=>e.n);C.bn.danger=Math.max(...C.en.map(e=>e.lv-P.lv))>=5;C.bn.encounter=!!C.xr;ui();setTimeout(()=>{if(C&&!C.over){C.busy=0;ui()}},900+n*230)}
const foes=()=>C.en.some(e=>e.hp>0&&!e.mn);
function wipe(){C.en.forEach(m=>{if(m.hp>0&&m.mn){m.hp=0;killE(m)}})}
function chk(){if(foes())return 0;wipe();return 1}
function summon(e,nm,lv,n){const base=dgMon(nm);let k=0;for(const[a,b]of A4){if(k>=n||C.en.filter(x=>x.hp>0).length>=4)break;const x=e.x+a,y=e.y+b;if(occ(x,y,e))continue;const m=mstat(base,lv);m.x=m.vx=x;m.y=m.vy=y;m.sp=performance.now()+100;m.mn=1;m.sk=C.rd;C.en.push(m);k++}if(k){cl(`${base[1]} ${e.n} appelle ${k} ${nm}${k>1?'s':''} !`);sfx(180,.3,'sawtooth')}}
function killE(u){u.dt=performance.now();fxDie(u);cl(u.n+' s\'effondre.');sfx(90,.3,'sawtooth')}
function applyE(u,l){(l||[]).forEach(([k,v,t,ch,vl])=>{if(Math.random()<(ch==null?1:ch)){stAdd(u,k,Math.max(1,Math.round(v+(vl||0)*P.lv)),t);pop(u,STX[k][0],'#fff')}})}
function hitE(s,u,f,full){const wk=stV(C.pl,'weak'),mk=stV(u,'mark');
/* Étape H : jet de toucher (Précision du héros − Esquive de la cible ; les sorts à usage limité ne ratent jamais), Puissance physique, critique (P.crit %, bonus P.critd %). */
if(!s.use&&!touche(P.prec,u.esq)){pop(u,'Raté','#cfc6b4');return 0}
let v=(rr(...s.d)+bonusOf(s))*f*(1+P.pp/100);const cr=!!full&&Math.random()<P.crit/100;if(cr)v*=1+P.critd/100;if(wk)v*=1-wk/100;if(mk)v*=1+mk/100;if(s.ex&&u.hp<u.hpm*.35)v*=1+s.ex;
v=srnd(v);if(!s.pen)v-=u.ar||0;v=Math.max(1,v);u.hp-=v;u.ht=performance.now();pop(u,'-'+v,cr?'#ffd25a':'#ff7a60',{cr});fxHit(u,cr,P.cls=='g'?'#ffe7a8':'#dff0ff',C.pl);if(u.hp<=0)killE(u);else if(full)applyE(u,s.e);return v}
function targetsOf(s,u){const L=[[u,1,1]];if(s.aoe)C.en.forEach(e=>{if(e!==u&&e.hp>0&&dm(e,u)<=s.aoe)L.push([e,s.spl==null?1:s.spl,0])});if(s.all)C.en.forEach(e=>{if(e!==u&&e.hp>0&&inRng(s,e))L.push([e,s.spl,0])});return L}
function dashPath(u){let best=null;for(const[a,b]of A4){const x=u.x+a,y=u.y+b;if(occ(x,y,C.pl))continue;const p=bpath(C.pl,x,y);if(p.length&&(!best||p.length<best.length))best=p}return best}
function cast(s,u){const pl=C.pl,g=P.cls=='g',i=SP[P.cls].indexOf(s),k=s.k||'dmg';
pl.pa-=s.pa;C.busy=1;C.sel=null;C.ins=null;if(s.cd)C.cd[i]=s.cd;if(s.use)C.us[i]--;ui();
const end=dead=>setTimeout(()=>{if(!C||C.over)return;if(chk())setTimeout(win,250);else{C.busy=0;ui()}},dead?700:450),[hx,hy]=pj(pl.vx,pl.vy);
if(k=='self'){const m=[];if(s.sh){const v=Math.round(s.sh+(s.shl||0)*P.lv);stAdd(pl,'shield',v,s.shT||2);pop(pl,'🛡️ '+v,'#9ad0ff');m.push('bouclier de '+v)}
if(s.heal){const v=Math.min(Math.round(P.hpm*s.heal),P.hpm-P.hp);P.hp+=v;pop(pl,'+'+v,'#7fe08a');m.push('+'+v+' PV');hud()}
if(s.pm){pl.pm+=s.pm;pop(pl,'+'+s.pm+' PM','#8fd0ff');m.push('+'+s.pm+' PM')}
C.fx.push({k:'ring',t:performance.now(),d:700,x:hx,y:hy+th*.5,col:s.heal?'#7fe08a':'#9ad0ff'});sfx(520,.2,'triangle');cl(`${s.i} <b>${s.n}</b> : ${m.join(', ')}`);return end(0)}
if(k=='aoe'){const ts=C.en.filter(e=>e.hp>0&&dm(pl,e)<=(s.r||1));C.fx.push({k:'ring',t:performance.now(),d:600,x:hx,y:hy+th*.5,col:'#ffd890'});pl.lg={t:performance.now(),d:300,dx:0,dy:-tw*.12};
return setTimeout(()=>{if(!C||C.over)return;let dead=0,tot=0,h=0;ts.forEach(e=>{const r=hitE(s,e,1,1);tot+=r;if(r)h++;if(e.hp<=0)dead=1});shake(6);sfx(260,.18);cl(`${s.i} <b>${s.n}</b> : ${h} ennemi${h>1?'s':''} touché${h>1?'s':''} (${tot})`);end(dead)},220)}
const L=targetsOf(s,u),go=()=>{if(!C||C.over)return;let dead=0,tot=0;L.forEach(([e,f,full])=>{tot+=hitE(s,e,f,full);if(e.hp<=0)dead=1});shake(L.length>1?6:4);sfx(220,.15);
cl(L.length>1?`${s.i} <b>${s.n}</b> : ${L.length} cibles (${tot})`:`${s.i} ${s.n} → ${u.e} ${u.n} : <b>${tot||'raté'}</b>`);end(dead)};
if(s.dash){const p=dashPath(u);if(p&&p.length){const q=p[p.length-1];pl.x=q[0];pl.y=q[1];pl.wp=p;return setTimeout(()=>{if(!C||C.over)return;lunge(pl,u,240);setTimeout(go,120)},p.length*160+80)}}
if(g){lunge(pl,u,280);setTimeout(go,140)}else setTimeout(go,shoot(pl,u,'arrow','#efe2b0'))}
function endT(){C.busy=1;C.ep=1;C.sel=null;C.ins=null;C.bn={t:performance.now(),x:'Les ennemis',c:'#e0604f'};ui();setTimeout(()=>eTurn(0),650)}
function eStart(e){const r=stStart(e);let dead=0;r.dots.forEach(d=>{if(e.hp<=0)return;e.hp-=d.v;e.ht=performance.now();pop(e,'-'+d.v,d.k=='psn'?'#8ee06a':'#ffa040');cl(`${STX[d.k][0]} ${e.n} souffre : <b>${d.v}</b>`);if(e.hp<=0){killE(e);dead=1}});
const rg=e.bh=='rage'&&e.hp<e.hpm/2;return{dead,pa:r.stun?0:Math.max(0,6-r.paL),pm:r.stun?0:Math.max(0,e.pm+(rg?1:0)-r.pmL-(r.root?99:0))}}
function knock(e){const pl=C.pl,dx=Math.sign(pl.x-e.x),dy=Math.sign(pl.y-e.y),x=pl.x+dx,y=pl.y+dy;if(!occ(x,y,pl)){pl.x=x;pl.y=y;pl.wp=[[x,y]]}}
function retreat(e,pm){const m=bfs(e,pm);let best=null,bv=-1;for(const k of m.keys()){const[x,y]=k.split(',').map(Number),d=Math.abs(x-C.pl.x)+Math.abs(y-C.pl.y);if(d>bv){bv=d;best=[x,y]}}if(best&&(best[0]!=e.x||best[1]!=e.y)){const p=bpath(e,best[0],best[1]);e.x=best[0];e.y=best[1];e.wp=p}}
function blink(e){const c=[];for(let x=0;x<G;x++)for(let y=0;y<G;y++){const d=Math.abs(x-C.pl.x)+Math.abs(y-C.pl.y);if(d>=2&&d<=4&&!occ(x,y,e))c.push([x,y])}if(!c.length)return;const[x,y]=c[rl(c.length)-1],[a,b]=pj(e.vx,e.vy);cdust(a,b+th*.5,e.au,8);e.x=e.vx=x;e.y=e.vy=y;const[a2,b2]=pj(x,y);cdust(a2,b2+th*.5,e.au,8);C.fx.push({k:'ring',t:performance.now(),d:500,x:a2,y:b2+th*.5,col:e.au})}
function charge(e){const pl=C.pl,dx=Math.sign(pl.x-e.x),dy=Math.sign(pl.y-e.y);if(dx&&dy)return 0;const d=dm(e,pl);if(d<3||d>5)return 0;for(let k=1;k<d;k++)if(occ(e.x+dx*k,e.y+dy*k,e))return 0;e.x+=dx*(d-1);e.y+=dy*(d-1);e.wp=[[e.x,e.y]];e.cg=1;return 1}
function eAtk(e,done){const pl=C.pl,rg=e.bh=='rage'&&e.hp<e.hpm/2,pk=e.bh=='pack'?C.en.filter(a=>a!==e&&a.hp>0&&a.grp==e.grp).length:0,wr=stV(e,'war');
let v=rr(...e.d)+pk;if(rg)v*=1.4;if(e.bh=='boss'&&e.hp<e.hpm/2)v*=1.25;if(e.cg)v*=1.5;if(wr)v*=1+wr/100;const mi=!touche(e.prec,P.esq);v=mi?0:absorb(pl,dmgIn(Math.round(v),stV(pl,'arm')));
const hit=()=>{if(!C||C.over)return;if(mi){e.cg=0;pop(pl,'Esquive','#9ad0ff');sfx(300,.08);cl(`${e.e} ${e.n} te rate.`);return done()}P.hp-=v;pl.ht=performance.now();pop(pl,v>0?'-'+v:'🛡️',v>0?'#ff4a4a':'#9ad0ff');fxHit(pl,0,e.au,e);C.hf=performance.now();shake(e.bh=='slam'||e.cg?9:6);sfx(150,.15);cl(`${e.e} ${e.n} te frappe : <b>${v}</b>${rg?' (enragé)':''}`);
(e.fx||[]).forEach(([k,sv,t,ch])=>{if(Math.random()<ch){stAdd(pl,k,sv,t);pop(pl,STX[k][0],'#fff');cl(`${STX[k][0]} Tu es <b>${STX[k][1].toLowerCase()}</b>.`)}});
if(e.cg){e.cg=0;knock(e)}hud();ui();if(P.hp<=0)return lose();done()};
if(e.po>1)setTimeout(hit,shoot(e,pl,e.k||'orb',e.au));else{lunge(e,pl,320);setTimeout(hit,160)}}
function eTurn(i){if(!C||C.over)return;const es=C.en.filter(e=>e.hp>0);
if(i>=es.length){if(chk())return setTimeout(win,300);C.ep=0;C.act=null;if(heroStart())return;C.busy=0;C.bn={t:performance.now(),x:'Ton tour',c:'#d9b46a'};ui();return cl('<b>À toi.</b>')}
const e=es[i],s0=eStart(e);C.act=e;ui();if(s0.dead)return setTimeout(()=>eTurn(i+1),550);
let pa=s0.pa,pm=s0.pm;e.chg=0;if(e.sk===C.rd)return setTimeout(()=>eTurn(i+1),30);
if(e.bh=='boss'){e.tn=(e.tn||0)+1;const pl=C.pl;
if(e.tele&&s0.pa==0){e.tele=0;C.tele=null;cl(`💫 Étourdi, ${e.n} perd le contrôle des flammes : Brasier interrompu !`);return setTimeout(()=>eTurn(i+1),600)}
if(e.tele){e.tele=0;C.tele=null;const[ex,ey]=pj(e.vx,e.vy),now=performance.now();C.fx.push({k:'ring',t:now,d:900,x:ex,y:ey+th*.5,col:'#ff8a30'});C.fx.push({k:'ring',t:now+150,d:900,x:ex,y:ey+th*.5,col:'#ffd070'});shake(10);sfx(120,.4,'sawtooth');
if(dm(e,pl)<=3){let v=dmgIn(Math.round(rr(...e.d)*1.9),stV(pl,'arm'));v=absorb(pl,v);P.hp-=v;pl.ht=now;pop(pl,v>0?'-'+v:'🛡️',v>0?'#ff4a4a':'#9ad0ff');fxHit(pl,0,'#ff8a30',e);C.hf=now;stAdd(pl,'brn',Math.max(1,Math.round(e.d[0]*.5)),3);pop(pl,'🔥','#fff');cl(`🔥 <b>Brasier !</b> ${e.n} te calcine : <b>${v}</b>`);hud();ui();if(P.hp<=0)return lose()}
else cl('🔥 Le Brasier embrase la salle… mais tu étais hors de portée !');
return setTimeout(()=>eTurn(i+1),800)}
if(e.hp<e.hpm/2&&e.tn%3==0){e.tele=1;C.tele={e,r:3};C.bn={t:performance.now(),x:'⚠️ Brasier !',c:'#ff8a30'};cl(`⚠️ <b>${e.n} aspire les flammes…</b> Brasier au prochain tour : éloigne-toi à plus de 3 cases !`);sfx(260,.3,'sawtooth');ui();return setTimeout(()=>eTurn(i+1),900)}
if(e.tn%3==2)summon(e,'Corbeau',Math.max(6,e.lv-2),2)}
if(e.bh=='warcry'&&C.wc<=0&&C.en.filter(a=>a.hp>0).length>1){C.wc=3;C.en.forEach(a=>{if(a.hp>0)stAdd(a,'war',25,3)});cl(`📣 ${e.n} pousse un cri de guerre : les ennemis frappent plus fort !`);const[ex,ey]=pj(e.vx,e.vy);C.fx.push({k:'ring',t:performance.now(),d:800,x:ex,y:ey+th*.5,col:'#ffb060'});sfx(200,.3,'sawtooth')}
let walk=null;   /* déplacement décidé une seule fois par tour (enemy-ai.js), exécuté case par case : jamais plus de PM que prévu */
(function st(){if(!C||C.over)return;const d=dm(e,C.pl);
if(e.bh=='charge'&&!e.chg&&pm>=2&&charge(e)){e.chg=1;pm-=2;walk=null;return setTimeout(st,620)}
if(walk===null)walk=ePlan(e,pm);
if(walk.length&&pm>0){const[wx,wy]=walk.shift();if(!occ(wx,wy,e)){e.x=wx;e.y=wy;pm--;return setTimeout(st,250)}walk.length=0}
if(d<=e.po&&pa>=e.c){pa-=e.c;return eAtk(e,()=>{if(e.bh=='run'&&pm>0){retreat(e,Math.min(pm,2));pm=0;pa=0}else if(e.bh=='blink'){blink(e);pm=0;pa=0}setTimeout(st,e.bh=='run'?600:380)})}
setTimeout(()=>eTurn(i+1),280)})()}
function heroStart(){const pl=C.pl;C.rd++;pl.pa=6;pl.pm=pmOf();if(C.wc>0)C.wc--;for(const k in C.cd)if(C.cd[k]>0)C.cd[k]--;
const r=stStart(pl);r.dots.forEach(d=>{P.hp-=d.v;pl.ht=performance.now();pop(pl,'-'+d.v,d.k=='psn'?'#8ee06a':'#ffa040');cl(`${STX[d.k][0]} Tu souffres : <b>${d.v}</b>`)});
if(P.hp<=0){hud();lose();return 1}
if(r.stun){pl.pa=0;pl.pm=0;cl('💫 Tu es étourdi : tu ne peux pas agir ce tour.')}else{if(r.paL){pl.pa=Math.max(0,6-r.paL);cl(`😵 Sonné : −${r.paL} PA ce tour.`)}
if(r.root){pl.pm=0;cl('🌿 Enraciné : tu ne peux pas bouger ce tour.')}else if(r.pmL){pl.pm=Math.max(0,pl.pm-r.pmL);cl(`🐌 Ralenti : −${r.pmL} PM ce tour.`)}}
hud();return 0}
function win(){if(!C||C.over)return;stk++;const L=C.en.filter(e=>!e.mn),x=Math.round(L.reduce((s,e)=>s+mxp(e),0)*(1+.1*Math.min(stk,5))*(1+.1*Math.max(0,L.length-2))),its=[],res={};
const qm=[],pt=P.pity||0;let got=0;L.forEach(e=>{if(Math.random()<.6){const l=LOOT[C.lb||C.b],o=res[l[0]]=res[l[0]]||{e:l[1],n:l[0],q:0};gath++;if(add(l[0],l[1],1)==1)o.q++;else o.h=(o.h||0)+1}ITEMS.filter(i=>i.src==e.n&&Math.random()<i.ch*DK*RM[i.r]+PK*Math.min(pt,12)).forEach(i=>{its.push(i);got=1});if(Math.random()<.003){its.push(IT('couronne'));got=1}qEvent('kill',e.n,C.b).forEach(m=>qm.push(m));qDrop(e.n).forEach(m=>qm.push(m));matDrop(e.n,res,qm)});P.pity=got?0:pt+1;
C.drop.forEach(id=>its.push(IT(id)));const out=its.map(i=>({i,ok:give(i)})),lv0=P.lv,xp0=P.xp;if(out.some(o=>o.ok==2)||Object.values(res).some(o=>o.h))qm.push('📦 Sac plein : ton butin est en attente. Libère de la place (🎒 Sac → 🗑️ Jeter), puis « Tout récupérer ».');if(out.some(o=>o.ok==1)){const tq=tip('eq',EQT);if(tq)qm.push(tq)}gain(x);
cl(`<b>Victoire !</b> +${x} XP, série ×${stk}`);sfx(500,.4,'triangle');if(P.lv>lv0)fxLevel();fin({w:1,x,out,qm,res:Object.values(res),lv0,xp0,lv1:P.lv,xp1:P.xp,stk,ns:SP[P.cls].filter(s=>s.lv>lv0&&s.lv<=P.lv)})}
function lose(){C.lost=1;stk=0;P.hp=Math.ceil(P.hpm/2);t+=600;cl('<b>Tu t\'effondres…</b> Des villageois te ramènent au village.');log('Tu te réveilles au village, meurtri.');fin({w:0})}
function fin(r){C.over=1;if(r.w&&C.xr)exWon();if(r.w&&!C.dj)saveGame(1);C.busy=1;C.sel=null;C.ins=null;C.ep=0;C.act=null;if(typeof grFightOpen=='function')grFightOpen();ui();setTimeout(()=>{if(C&&C.over)cres(r)},r.w?500:900)}
 $('cont').onclick=()=>{if(!C||!C.over)return;const l=C.lost,dj=C.dj,xr=C.xr,shell=$('cb');C=null;shell.classList.remove('entering');shell.classList.add('leaving');setTimeout(()=>{if(!C){shell.style.display='none';shell.classList.remove('leaving')}},260);$('cres').className='';if(l){px=START[0];py=START[1];vx=px;vy=py;lastB='v';trav=null;xped=null;xpend=null;$('tv').style.display='none';reveal()}quests();if(xr&&!l)exAfter();hud();draw();if(dj&&!l)djDone(dj);else if(typeof flushPend=='function')flushPend();if(typeof grFightClose=='function')grFightClose()};
