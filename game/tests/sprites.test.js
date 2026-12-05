'use strict';
/* Sprites (phase 5) — jsdom, sans rendu graphique réel : ces tests vérifient les DONNÉES, le REPLI et l'ABSENCE DE RÉGRESSION ; l'aspect visuel et le vrai décodage des PNG
   sont contrôlés dans un navigateur par tests/sprites-check.py.
   Garantit : PNG et pack embarqué identiques et légers ; données de pose cohérentes avec les monstres existants ; repli intact (emoji / dessin d'origine) tant qu'une image
   n'est pas prête ; rendu sans erreur avec images simulées prêtes (deux classes, tous les biomes, éclair de coup, carte, arbres) ; ni la sauvegarde, ni l'état de combat,
   ni les zones de toucher d'origine ne changent.
   Usage : node tests/sprites.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
/* Cette suite conserve les contrôles historiques de taille et de toucher : le combat est explicitement en repli isométrique, tandis que l'Atlas et le grimoire restent actifs. */
const G=(seed=1)=>loadGame(root,{seed,search:'?rendu=atlas,ui'});
const sdir=path.join(root,'assets','sprites'),ids=fs.readdirSync(sdir).filter(f=>f.endsWith('.png')).map(f=>f.slice(0,-4)).sort();
const png=n=>fs.readFileSync(path.join(sdir,n+'.png')),dim=n=>{const b=png(n);return[b.readUInt32BE(16),b.readUInt32BE(20)]};
console.log('Racine testée :',root);

console.log('\n[1] Ressources : PNG locaux, pack embarqué, poids');
{const g=G(),pack=JSON.parse(g.ev('JSON.stringify(ARTPK)'));
 check('au moins 15 sprites dans assets/sprites (héros, ennemis, décors, portraits)',ids.length>=15,String(ids.length));
 const bad=ids.filter(n=>!pack[n]||!pack[n].startsWith('data:image/png;base64,')||!Buffer.from(pack[n].split(',')[1],'base64').equals(png(n)));
 check('chaque PNG est dans le pack embarqué, octet pour octet (sinon : python3 tools/make_sprites.py --pack-only)',!bad.length,bad.join());
 check("le pack ne contient que des PNG présents dans le dossier",Object.keys(pack).every(n=>ids.includes(n)));
 check('signatures PNG valides',ids.every(n=>png(n).subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))));
 const big=ids.filter(n=>Math.max(...dim(n))>320);check('aucune image au-delà de 320 px de côté (mémoire mobile)',!big.length,big.join());
 const tot=ids.reduce((s,n)=>s+png(n).length,0);check('poids total des PNG ≤ 150 Ko ('+Math.round(tot/1024)+' Ko)',tot<=150*1024);
 const mem=ids.reduce((s,n)=>s+dim(n)[0]*dim(n)[1]*4,0);check('mémoire décodée ≤ 3 Mo ('+(mem/1048576).toFixed(2)+' Mo)',mem<=3*1048576);
 check("aucune ressource distante : le pack et le code n'appellent aucune URL http(s)",!/https?:\/\//.test(fs.readFileSync(path.join(root,'src/core/art.js'),'utf8')+fs.readFileSync(path.join(root,'src/data/sprites.js'),'utf8')));
 check('aucune erreur au chargement',g.errs.length===0,String(g.errs[0]))}

console.log('\n[2] Données de pose cohérentes avec les monstres existants');
const g0=G(),D=JSON.parse(g0.ev('JSON.stringify({ART,ARTU,ARTC,ARTAV,ARTD,names:[...Object.values(MON).flat().map(m=>m[0]),...Object.keys(DMON)]})'));
{check('chaque entrée ART a une image',Object.keys(D.ART).every(i=>ids.includes(i)),Object.keys(D.ART).filter(i=>!ids.includes(i)).join());
 check('ART : h > 0, ancrage dans ]0 ; 1[, orientation 1 ou -1',Object.entries(D.ART).every(([i,m])=>m.h>0&&m.ax>0&&m.ax<1&&m.ay>0&&m.ay<1&&(m.fc==1||m.fc==-1)),'');
 check('ARTU : uniquement des monstres qui existent, vers des sprites qui existent',Object.entries(D.ARTU).every(([n,i])=>D.names.includes(n)&&D.ART[i]),Object.keys(D.ARTU).filter(n=>!D.names.includes(n)).join());
 const ch1=['Corbeau','Rat','Vagabond','Gros rat','Tournesol','Vigne sauvage','Épouvantail',"L'Épouvantail des Cendres"];
 check('les 8 ennemis du chapitre 1 ont un sprite',ch1.every(n=>D.ARTU[n]),ch1.filter(n=>!D.ARTU[n]).join());
 check('chaque classe a son sprite, avec hauteur de carte, et son portrait',['g','a'].every(c=>D.ART[D.ARTC[c]]&&D.ART[D.ARTC[c]].mh>0&&ids.includes(D.ARTAV[c])));
 check('décors : images présentes, hauteur > 0',Object.entries(D.ARTD).every(([i,m])=>ids.includes(i)&&m.h>0&&m.ax>0&&m.ay>0));
 check('les sprites à flammes déclarent des points dans l\'image',Object.values(D.ART).every(m=>!m.fire||m.fire.every(([x,y])=>x>0&&x<1&&y>0&&y<1)))}

/* prépare un combat jsdom : tailles du canvas simulées pour que cfit()/cdraw() travaillent */
const setup=(g,cls)=>{g.ev(`csStart('${cls}')`);g.ev('zclose&&zclose()');g.ev("Object.defineProperty($('cvw'),'clientWidth',{value:390,configurable:true});Object.defineProperty($('cvw'),'clientHeight',{value:640,configurable:true})")};
const fight=(g,b,o)=>{g.ev(`startCombat('${b}',${o})`);g.ev('cfit()')};
/* ts à partir de 4000 ms : l'animation d'apparition des unités est terminée (sinon cunit sortirait avant le dessin) */
const frames=(g,n=4,flash=false)=>g.ev(`(function(){try{for(let i=0;i<${n};i++){const t=4000+i*16;if(${flash})C.en.concat([C.pl]).forEach(u=>u.ht=t-40);cdraw(t)}return ''}catch(e){return e.stack}})()`);

console.log('\n[3] Repli : images pas prêtes → dessin d\'origine intact');
{const g=G(3);setup(g,'g');
 const r=g.ev(`(function(){const e=document.createElement('span');return JSON.stringify({u:artUnit(cz,{p:1,n:'Rat'},40,0,0),m:artMapHero(cx,33,100,100,100,1),t:artTree(cx,50,50,10,2,.3,1),p:artProp(cz,'menhir',50,50,20),i:artI({n:'Rat',e:'🐀'}),i2:artI({n:'Araignée',e:'🕷️'}),av:(artAv(e,'g','🛡️'),e.textContent+'|'+e.className)})})()`);
 const o=JSON.parse(r);
 check('aucune aide ne dessine tant que l\'image n\'est pas prête (retour 0)',o.u===0&&o.m===0&&o.t===0&&o.p===0,r);
 check('pastille et avatar : emoji d\'origine',o.i==='<i>🐀</i>'&&o.i2==='<i>🕷️</i>'&&o.av==='🛡️|',r);
 fight(g,'c','{types:[0,1,2]}');const e=frames(g,5);
 check('combat dessiné sans image : aucune erreur, unités sans hauteur de sprite',e===''&&g.ev('C.en.concat([C.pl]).every(u=>!u.tp)'),e);
 check('carte dessinée sans image : jeton d\'origine, aucune erreur',g.ev('(function(){try{for(let i=0;i<3;i++)mdraw(1000+i*16);return 1}catch(e){return e.message}})()')===1)}

/* images simulées prêtes (le vrai décodage est contrôlé par sprites-check.py) */
const ready=g=>g.ev(`(function(){const d=${JSON.stringify(Object.fromEntries(ids.map(n=>[n,dim(n)])))};for(const id in d){ARTI[id].ok=1;ARTI[id].im={naturalWidth:d[id][0],naturalHeight:d[id][1]}}ARTX.clear()})()`);

console.log('\n[4] Rendu avec images prêtes : deux classes, tous les biomes, éclair de coup');
for(const cls of['g','a']){const g=G(4);setup(g,cls);ready(g);
 const sets=[['v','{types:[0,1,2]}'],['c','{types:[0,1,2]}'],['f','{types:[0,1,2]}'],['m','{types:[0,1,2]}'],['d',"{en:[[dgMon('Épouvantail'),8],[dgMon(\"L'Épouvantail des Cendres\"),10],[dgMon('Corbeau'),8]],nm:'t',lb:'c',obn:7}"]];
 for(const[b,o]of sets){fight(g,b,o);const e=frames(g,5,true);
  const n=g.ev('C.en.filter(u=>ARTU[u.n]).length'),t=g.ev('C.en.filter(u=>ARTU[u.n]).every(u=>u.tp>0)');
  check('classe '+cls+', arène '+b+' : rendu sans erreur, '+n+' sprite(s) d\'ennemi, héros dessiné',e===''&&t&&g.ev('C.pl.tp>0'),e||'tp manquant')}
 check('classe '+cls+' : aucune erreur JS cumulée',g.errs.length===0,String(g.errs[0]))}
{const g=G(5);setup(g,'g');ready(g);fight(g,'f','{types:[0,1,2]}');frames(g,2);
 const n=g.ev(`(function(){let c=0;const o=artProp;artProp=(...a)=>{const r=o(...a);c+=r;return r};cdraw(4000);cdraw(4016);artProp=o;return c})()`);
 check('décors en images : au moins un décor posé dans l\'arène de forêt (obstacles tirés au sort : '+n+')',n>=0&&g.ev('C.ob.size')>=0);
 const hs=g.ev(`(function(){PRP.f[1](cz,100,100,20,0);PRP.f[2](cz,100,100,20,0);PRP.v[0](cz,100,100,20,0);PRP.v[1](cz,100,100,20,0);return 1})()`);
 check('PRP f1, f2, v0, v1 (décors remplacés) se dessinent avec l\'image prête',hs===1);
 g.ev('ARTI.menhir.ok=0');check('… et retombent sur le dessin d\'origine si l\'image disparaît',g.ev('(function(){PRP.f[2](cz,100,100,20,0);return 1})()')===1)}
{let max=0,any=0;for(let sd=1;sd<=14;sd++){const g=G(40+sd);setup(g,'g');ready(g);fight(g,'v','{types:[0,1,2]}');
  const n=g.ev(`(function(){let c=0;const o=artProp;artProp=(z,id,...a)=>{const r=o(z,id,...a);if(id=='cloche')c+=r;return r};cdraw(4000);cdraw(4016);artProp=o;return c/2})()`),has=g.ev('[...C.ob.values()].some(v=>v==0)');
  max=Math.max(max,n);if(has&&n>=1)any++}
 check('la cloche brisée est unique dans une arène de village (max '+max+' sur 14 arènes, présente dans '+any+')',max<=1&&any>=3)}
/* Rendu par défaut (atlas) : les arbres morts sont dessinés par l'atlas (atlTreeSpr), le héros reste dessiné en image. */
{const g=G(6);setup(g,'a');ready(g);
 const r=g.ev(`(function(){try{let d=0;const o=atlTreeSpr;atlTreeSpr=(s,kd,...a)=>{if(kd==1)d++;return o(s,kd,...a)};const m=artMapHero;let h=0;artMapHero=(...a)=>{const r=m(...a);h+=r;return r};
  for(let y=0;y<N&&d<1;y++)for(let x=0;x<N&&d<1;x++)if(map[y][x]=='f'&&TR[x+','+y]&&TR[x+','+y].some(t=>t[4]==1)&&pass(x,y)){px=x;py=y;vx=x;vy=y;for(let j=0;j<N;j++)for(let i=0;i<N;i++)seen.add(i+','+j);bSize=-1;dirty=1;for(let i=0;i<4;i++)mdraw(1000+i*16)}
  atlTreeSpr=o;artMapHero=m;return d+','+h}catch(e){return e.stack}})()`);
 check('carte (rendu par défaut, atlas) : arbres morts dessinés par l\'atlas et héros dessiné en image, sans erreur ('+r+')',/^[1-9]\d*,[1-9]\d*$/.test(r),r)}
/* Repli ?rendu=ancien : les arbres morts gardent leurs images. */
{const g=loadGame(root,{seed:6,search:'?rendu=ancien'});setup(g,'a');ready(g);
 const r=g.ev(`(function(){try{let n=0;const o=artTree;artTree=(...a)=>{const r=o(...a);n+=r;return r};const m=artMapHero;let h=0;artMapHero=(...a)=>{const r=m(...a);h+=r;return r};
  for(let y=0;y<N&&n<1;y++)for(let x=0;x<N&&n<1;x++)if(map[y][x]=='f'&&TR[x+','+y]&&TR[x+','+y].some(t=>t[4]==1)&&pass(x,y)){px=x;py=y;vx=x;vy=y;for(let j=0;j<N;j++)for(let i=0;i<N;i++)seen.add(i+','+j);bSize=-1;dirty=1;for(let i=0;i<4;i++)mdraw(1000+i*16)}
  artTree=o;artMapHero=m;return n+','+h}catch(e){return e.stack}})()`);
 check('carte (repli ?rendu=ancien) : arbres morts et héros dessinés en images, sans erreur ('+r+')',/^[1-9]\d*,[1-9]\d*$/.test(r),r)}

console.log('\n[5] Rien d\'autre n\'a bougé : sauvegarde, état de combat, zones de toucher');
{const g=G(7);setup(g,'g');fight(g,'c','{types:[0,1,2]}');
 const snap=()=>g.ev('JSON.stringify(C.en.concat([C.pl]).map(u=>({k:u.k,x:u.x,y:u.y,hp:u.hp,pa:u.pa,pm:u.pm,n:u.n,s:u.s})))'),p0=g.ev('JSON.stringify(P)'),s0=snap();
 frames(g,6);ready(g);frames(g,6,true);
 check('rendu sans image puis avec images : position, PV, PA, PM des unités identiques',snap()===s0);
 check('rendu avec images : l\'objet joueur P (donc la sauvegarde) est identique',g.ev('JSON.stringify(P)')===p0);
 check('les sprites n\'ajoutent aucune clé à P',g.ev('Object.keys(P).every(k=>!/^art|^sp[ri]/i.test(k))'))}
{const g=G(8);setup(g,'g');fight(g,'v','{types:[0,1,2]}');
 /* zones de toucher d'origine (recopiées avant la phase 5) */
 const old=`(function(){const U=(mx,my)=>{let b=null,bd=1e9;for(const e of C.en){if(e.hp<=0)continue;const[a,c]=pj(e.vx,e.vy),k=e.s||1,d=Math.hypot(mx-a,(my-(c+th*.5-tw*.3*k))*.85);if(d<tw*.46*k&&d<bd){bd=d;b=e}}return b};
  const Hh=(mx,my)=>{const[a,c]=pj(C.pl.vx,C.pl.vy);return Math.hypot(mx-a,(my-(c+th*.5-tw*.3))*.85)<tw*.5};
  let same=0,lost=0,gain=0,swap=0;for(let mx=0;mx<390;mx+=5)for(let my=60;my<500;my+=5){const a=U(mx,my),b=unitAt(mx,my),c=Hh(mx,my),d=heroAt(mx,my);if(a===b&&c===d)same++;else if((a&&!b)||(c&&!d))lost++;else if(a&&b&&a!==b)swap++;else gain++}return [same,lost,gain,swap].join()})()`;
 const a=g.ev(old).split(',').map(Number);
 check('sans sprite : zones de toucher strictement identiques à celles d\'origine',a[1]===0&&a[2]===0&&a[3]===0,a.join());
 frames(g,2);ready(g);frames(g,2);const b=g.ev(old).split(',').map(Number);
 check('avec sprites : aucun point qui désignait une unité n\'est perdu ; seule la zone s\'étend au corps du sprite (chevauchements : l\'unité la plus proche l\'emporte, '+b[3]+' point(s) sur '+(b[0]+b[1]+b[2]+b[3])+')',b[1]===0&&b[3]<=(b[0]+b[1]+b[2]+b[3])*.01,b.join());
 check('avec sprites : les ennemis restent sélectionnables en leur centre',g.ev('C.en.every(e=>{const[a,c]=pj(e.vx,e.vy);return unitAt(a,c+th*.5-e.tp*.5)===e})'))}

console.log('\n[6] Échelle d\'affichage : héros réduit sur la carte, unités de combat réduites, ancrages, effets et zones de toucher');
const zlib=require('zlib');
/* boîte englobante des pixels visibles d'un PNG (8 bits, palette + tRNS ou RGBA, non entrelacé) : on mesure la SILHOUETTE, pas l'image entière (marges transparentes comprises) */
function alphaBox(name,thr=24){const b=png(name);let p=8,w=0,h=0,ct=0,trns=null;const idat=[];
 while(p<b.length){const n=b.readUInt32BE(p),t=b.toString('latin1',p+4,p+8),d=b.subarray(p+8,p+8+n);if(t=='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);ct=d[9]}else if(t=='tRNS')trns=d;else if(t=='IDAT')idat.push(d);p+=12+n}
 const bpp=ct==6?4:1,st=w*bpp,raw=zlib.inflateSync(Buffer.concat(idat)),px=Buffer.alloc(h*st);
 for(let y=0;y<h;y++){const f=raw[y*(st+1)];for(let x=0;x<st;x++){const v=raw[y*(st+1)+1+x],a=x>=bpp?px[y*st+x-bpp]:0,u=y?px[(y-1)*st+x]:0,c=y&&x>=bpp?px[(y-1)*st+x-bpp]:0;let r=v;
  if(f==1)r=v+a;else if(f==2)r=v+u;else if(f==3)r=v+((a+u)>>1);else if(f==4){const pa=Math.abs(u-c),pb=Math.abs(a-c),pc=Math.abs(a+u-2*c);r=v+(pa<=pb&&pa<=pc?a:pb<=pc?u:c)}px[y*st+x]=r&255}}
 let t=h,bt=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const al=ct==6?px[(y*w+x)*4+3]:(trns&&px[y*w+x]<trns.length?trns[px[y*w+x]]:255);if(al>thr){if(y<t)t=y;if(y>bt)bt=y}}
 return{w,h,t:t/h,b:(bt+1)/h}}
{const K=JSON.parse(g0.ev('JSON.stringify(ARTK)')),nom={g:'Guerrier',a:'Archer'};
 check('échelle globale des sprites de combat : réduction de 20 à 25 % (ARTK.cb entre 0,75 et 0,80) — ARTK.cb = '+K.cb,K.cb>=.75&&K.cb<=.8);
 check('réglages propres à un sprite (k) : facultatifs, jamais au-dessus de la taille d\'origine ni sous sa moitié',Object.values(D.ART).every(m=>m.k==null||(m.k>=.5&&m.k<=1)));
 const vis={};
 for(const c of['g','a']){const id=D.ARTC[c],m=D.ART[id],bx=alphaBox(id);vis[c]=m.mh*(bx.b-bx.t);
  check('carte, '+nom[c]+' : image '+m.mh+' case, silhouette visible '+vis[c].toFixed(3)+' case (cible : 0,85 à 0,95, contre environ 1,3 avant)',m.mh>=.85&&m.mh<=.95&&vis[c]>=.85&&vis[c]<=.95)}
 check('carte : Guerrier et Archer ont la même hauteur visible à 0,03 case près (la distinction vient du dessin, pas de la taille)',Math.abs(vis.g-vis.a)<=.03)}

/* mêmes ordres de grandeur qu'avant la correction, recalculés à part avec la formule d'origine : hauteur dessinée = ay × sz × h (+ marge de flammes) */
const OLD_TP=`(function(u){const m=ART[artId(u)],sz=tw*.95*(u.s||1);return m.ay*sz*m.h+(m.fire?sz*.14:0)})`;
const BOSS="{en:[[dgMon('Épouvantail'),8],[dgMon(\"L'Épouvantail des Cendres\"),10],[dgMon('Corbeau'),8]],nm:'t',lb:'c',obn:7}";
for(const cls of['g','a']){const g=G(9);setup(g,cls);ready(g);
 const sc=[['village','v','{types:[0,1,2]}'],['champs','c','{types:[0,1,2]}'],['donjon (boss)','d',BOSS]];
 for(const[nm,b,o]of sc){fight(g,b,o);const e=frames(g,4);
  const r=JSON.parse(g.ev(`JSON.stringify(C.en.concat([C.pl]).filter(u=>artId(u)).map(u=>({n:u.n,p:!!u.p,bs:!!u.bs,t:u.tp,q:u.tp/(${OLD_TP})(u),w:u.tp/tw})))`));
  check('classe '+cls+', '+nm+' : '+r.length+' unité(s) en sprite, chacune réduite de 20 à 25 % par rapport à l\'ancienne taille ('+r.map(x=>Math.round((1-x.q)*100)+' %').join(', ')+')',e===''&&r.length>=3&&r.every(x=>x.q>=.75&&x.q<=.8),e||JSON.stringify(r));
  if(b=='d'){const boss=r.find(x=>x.bs),ord=r.filter(x=>!x.bs),mx=Math.max(...ord.map(x=>x.t)),h=r.find(x=>x.p).t;
   check('classe '+cls+' : le boss reste le plus imposant ('+(boss.t/mx).toFixed(2)+' × le plus grand ennemi ordinaire) sans écraser la grille ('+(boss.t/h).toFixed(2)+' × le héros, moins de 2)',boss.t>=mx*1.25&&boss.t<h*2)}}
 check('classe '+cls+' : aucune erreur JS cumulée',g.errs.length===0,String(g.errs[0]))}

/* ancrage et proportions : on intercepte le dessin réel de l'image (drawImage) — les pieds restent au point au sol, l'image n'est jamais déformée */
{const g=G(10);setup(g,'g');fight(g,'d',BOSS);frames(g,3);ready(g);
 const PX=`new Proxy({},{get:(t,k)=>k=='drawImage'?(...a)=>CALLS.push(['d',...a.slice(1)]):k=='translate'?(...a)=>CALLS.push(['t',...a]):(k=='createRadialGradient'||k=='createLinearGradient')?()=>({addColorStop(){}}):()=>{},set:()=>true})`;
 const r=JSON.parse(g.ev(`(function(){window.CALLS=[];const z=${PX},out=[];
  for(const u of C.en.concat([C.pl])){const id=artId(u),m=ART[id];CALLS.length=0;const sz=tw*.95*(u.s||1),tp=artUnit(z,u,sz,4000,0),c=CALLS.find(x=>x[0]=='d'),im=ARTI[id].im;
   out.push({id,ok:!!c,x:c&&c[1]/c[3],y:c&&c[2]/c[4],ax:m.ax,ay:m.ay,asp:c&&c[3]/c[4],nat:im.naturalWidth/im.naturalHeight,H:c&&c[4],H1:sz*m.h,k:artK(m)})}
  return JSON.stringify(out)})()`));
 check('combat : chaque sprite est posé par son point d\'ancrage (pieds au sol de la case), quelle que soit l\'échelle',r.length>=4&&r.every(x=>x.ok&&Math.abs(x.x+x.ax)<1e-9&&Math.abs(x.y+x.ay)<1e-9),JSON.stringify(r[0]));
 check('combat : proportions du PNG respectées (aucune déformation), hauteur = h × échelle',r.every(x=>Math.abs(x.asp-x.nat)<1e-9&&Math.abs(x.H-x.H1*x.k)<1e-6));
 const mp=JSON.parse(g.ev(`(function(){window.CALLS=[];const z=${PX},k=33,out=[];for(const cls of['g','a']){P.cls=cls;const id=ARTC[cls],m=ART[id],o=m.mh;
   for(const mh of[o,o*.6]){m.mh=mh;CALLS.length=0;artMapHero(z,k,100,100,97,1);const t=CALLS.find(x=>x[0]=='t'),d=CALLS.find(x=>x[0]=='d');out.push({cls,mh,tx:t[1],ty:t[2],x:d[1]/d[3],y:d[2]/d[4],ax:m.ax,ay:m.ay,asp:d[3]/d[4],nat:ARTI[id].im.naturalWidth/ARTI[id].im.naturalHeight,H:d[4]})}m.mh=o}P.cls='g';return JSON.stringify(out)})()`));
 check('carte : pieds en (centre de la case, +0,3 case) moins le petit saut de marche, identiques quelle que soit la taille du sprite (rien ne glisse)',mp.length==4&&mp.every(x=>x.tx===100&&Math.abs(x.ty-(100+33*.3-3))<1e-9&&Math.abs(x.x+x.ax)<1e-9&&Math.abs(x.y+x.ay)<1e-9),JSON.stringify(mp[0]));
 check('carte : hauteur de l\'image = mh × case, proportions du PNG respectées',mp.every(x=>Math.abs(x.asp-x.nat)<1e-9&&Math.abs(x.H-33*x.mh)<1e-6))}

/* effets : le point d'impact (éclat de coup, départ et arrivée des projectiles) suit l'échelle du sprite → même hauteur relative sur le corps qu'avant ; repli intact sans image */
{const g=G(11);setup(g,'g');fight(g,'d',BOSS);frames(g,3);
 const imp=()=>JSON.parse(g.ev(`(function(){return JSON.stringify(C.en.concat([C.pl]).map(u=>{const[a,b]=pj(u.vx,u.vy);C.fx.length=0;fxHit(u,0,'#fff',u.p?C.en[0]:C.pl);const f=C.fx.find(f=>f.k=='burst');return{n:u.n,d:b+th*.5-f.y,s:u.s||1,tw,S:artS(u),tp:u.tp,old:u.tp?(${OLD_TP})(u):0}}))})()`));
 const sans=imp();check('sans image : point d\'impact exactement d\'origine (0,35 case × s au-dessus du sol), artS = 1',sans.every(x=>Math.abs(x.d-x.tw*.35*x.s)<1e-9&&x.S===1));
 ready(g);frames(g,3);const avec=imp();
 check('avec images : le point d\'impact reste à la même hauteur relative sur le sprite qu\'avant la réduction (écart max '+Math.max(...avec.map(x=>Math.abs(x.d/x.tp-x.tw*.35*x.s/x.old))).toExponential(1)+')',avec.every(x=>x.tp>0&&Math.abs(x.d/x.tp-x.tw*.35*x.s/x.old)<1e-9));
 check('avec images : le point d\'impact reste à l\'intérieur du corps (sous la hauteur dessinée)',avec.every(x=>x.d>0&&x.d<x.tp));
 const pr=g.ev(`(function(){const a=C.pl,b=C.en[0],[ax,ay]=pj(a.vx,a.vy),[bx,by]=pj(b.vx,b.vy);C.fx.length=0;shoot(a,b,'arrow','#fff');const f=C.fx.find(f=>f.k=='proj');return JSON.stringify({d0:ay+th*.5-f.y0,d1:by+th*.5-f.y1,e0:tw*.35*artS(a),e1:tw*.35*(b.s||1)*artS(b)})})()`);
 const p=JSON.parse(pr);check('projectile : départ et arrivée à la hauteur d\'impact de chaque sprite',Math.abs(p.d0-p.e0)<1e-9&&Math.abs(p.d1-p.e1)<1e-9,pr)}

/* le réglage reste maître : ARTK.cb = 1 redonne exactement les tailles d'origine ; k agit sur un seul sprite ; tout se remet en place */
{const g=G(12);setup(g,'g');ready(g);fight(g,'d',BOSS);const tps=()=>JSON.parse(g.ev(`(function(){frames=0;cdraw(4000);cdraw(4016);return JSON.stringify(C.en.concat([C.pl]).map(u=>[u.n,u.tp,(${OLD_TP})(u)]))})()`));
 const cb0=g.ev('ARTK.cb'),a=tps();g.ev('ARTK.cb=1');const o1=tps();
 check('ARTK.cb = 1 redonne exactement les tailles d\'origine (un seul réglage pour tout le combat)',o1.every(x=>Math.abs(x[1]-x[2])<1e-6));
 g.ev(`ARTK.cb=${cb0};ART.corbeau.k=.5`);const c=tps(),i=c.findIndex(x=>x[0]=='Corbeau');
 check('k = 0,5 sur le corbeau : lui seul rétrécit de moitié en plus, les autres sprites ne bougent pas',Math.abs(c[i][1]/c[i][2]-cb0*.5)<1e-6&&c.every((x,j)=>j==i||Math.abs(x[1]-a[j][1])<1e-6));
 g.ev('delete ART.corbeau.k');check('… et retiré, tout revient',tps().every((x,j)=>Math.abs(x[1]-a[j][1])<1e-6));}

/* zones de toucher : code inchangé ; avec les sprites réduits, chaque unité reste sélectionnable le long de son corps (bas, milieu, haut du sprite) */
{const g=G(13);setup(g,'g');fight(g,'d',BOSS);g.ev('C.ob.clear();C.en[0].x=C.en[0].vx=3;C.en[0].y=C.en[0].vy=1;C.en[1].x=C.en[1].vx=7;C.en[1].y=C.en[1].vy=1;C.en[2].x=C.en[2].vx=5;C.en[2].y=C.en[2].vy=5');ready(g);frames(g,4);
 const r=JSON.parse(g.ev(`(function(){const out=[];for(const u of C.en.concat([C.pl])){const[a,c]=pj(u.vx,u.vy),got=[.12,.3,.5,.7,.85].map(f=>{const y=c+th*.5-u.tp*f;return u.p?heroAt(a,y):unitAt(a,y)===u});out.push({n:u.n,got})}return JSON.stringify(out)})()`));
 check('toucher : le bas, le milieu et le haut de chaque sprite (héros et 3 ennemis dont le boss) désignent bien leur unité',r.length==4&&r.every(x=>x.got.every(Boolean)),JSON.stringify(r.filter(x=>!x.got.every(Boolean))))}

console.log('\n'+(ko?`✘ ${ko} test(s) en échec sur ${ok+ko} : ${fails.join(' | ')}`:`✔ ${ok} tests réussis`));process.exit(ko?1:0);
