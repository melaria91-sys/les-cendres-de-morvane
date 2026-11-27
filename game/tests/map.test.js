'use strict';
/* Carte et identité visuelle de l'île (phase 4) — jsdom, sans rendu graphique réel.
   Garantit que l'habillage visuel n'a PAS touché à la géographie jouable (empreinte de la carte, des routes, des ponts, des lieux, des PNJ et du donjon
   identique à la fin de la phase 3), que les six lieux fixes restent accessibles, que la côte reste cohérente avec les cases marchables,
   et que le rendu (cache, brouillard, mer, marqueurs, carte du monde) ne produit aucune erreur, y compris avec les anciennes sauvegardes.
   Usage : node tests/map.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const G=(seed=1,save)=>loadGame(root,{seed,save});
console.log('Racine testée :',root);

/* Empreinte de la géographie jouable à la fin de la phase 3 (carte, routes, ponts, lieux, six lieux fixes, PNJ, donjon) : ne doit JAMAIS changer sans décision explicite. */
const GEO_HASH='a7b22e45',GEO_LEN=2782;
const FIXES=[[5,1,'epis_morts'],[6,5,'pas_cendre'],[9,2,'corbeaux_fixes'],[1,6,'sac_voyageur'],[1,9,'stele_val'],[9,5,'coeur_cercle']];

console.log('\n[1] La géographie jouable est inchangée');
{const g=G(1);
 const fp=g.ev(`(function(){const s=JSON.stringify({map:map.map(r=>r.join('')),RD:[...RD].sort(),BR:[...BR].sort(),poi:[...poi].sort(),PSET,npc:[...npcAt],dg:[...dgAt]});let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16)+' '+s.length})()`);
 check('empreinte de la carte / routes / ponts / lieux / PNJ / donjon = fin de phase 3',fp===GEO_HASH+' '+GEO_LEN,'obtenu '+fp);
 check('aucune erreur au chargement du jeu',g.errs.length===0,String(g.errs[0]));
 const cnt=g.ev(`(function(){const c={};for(let y=0;y<N;y++)for(let x=0;x<N;x++)c[map[y][x]]=(c[map[y][x]]||0)+1;return c})()`);
 check('les quatre zones existent (village, champs, forêt, montagne) plus l\'eau',['v','c','f','m','w'].every(b=>cnt[b]>0),JSON.stringify(cnt));}

console.log('\n[2] Les six lieux fixes du chapitre 1 : mêmes cases, mêmes types, accessibles');
{const g=G(1);
 const info=g.ev(`(function(){const out=[];const seenB=new Set([START[0]+','+START[1]]),q=[[START[0],START[1]]];while(q.length){const[x,y]=q.shift();for(const[dx,dy]of A4){const a=x+dx,b=y+dy,k=a+','+b;if(pass(a,b)&&!seenB.has(k)){seenB.add(k);q.push([a,b])}}}
  for(const[x,y,t]of PSET)out.push({x,y,t,poi:poi.get(x+','+y),pass:pass(x,y),biome:map[y][x],reach:seenB.has(x+','+y)});
  const miss=[];poi.forEach((t,k)=>{if(!seenB.has(k))miss.push(k)});npcAt.forEach((t,k)=>{if(!seenB.has(k))miss.push('pnj '+k)});dgAt.forEach((t,k)=>{if(!seenB.has(k))miss.push('donjon '+k)});
  let roads=0,badRoad=0;RD.forEach(k=>{roads++;const[x,y]=k.split(',').map(Number);if(!pass(x,y))badRoad++});let badBr=0;BR.forEach(k=>{const[x,y]=k.split(',').map(Number);if(!pass(x,y)||bio(x,y)!=='w')badBr++});
  return {out,miss,badRoad,badBr,roads}})()`);
 check('les six lieux fixes sont aux coordonnées et types de la phase 3',JSON.stringify(info.out.map(o=>[o.x,o.y,o.t]))===JSON.stringify(FIXES));
 check('chaque lieu fixe est bien posé dans la carte, marchable et hors du village',info.out.every(o=>o.poi===o.t&&o.pass&&o.biome!=='v'),JSON.stringify(info.out.filter(o=>!(o.poi===o.t&&o.pass&&o.biome!=='v'))));
 check('chaque lieu fixe est atteignable à pied depuis le départ',info.out.every(o=>o.reach),JSON.stringify(info.out.filter(o=>!o.reach)));
 check('tous les lieux d\'intérêt, PNJ et donjons sont atteignables à pied',info.miss.length===0,info.miss.join(' '));
 check('toutes les cases de route sont marchables et tous les ponts franchissables',info.badRoad===0&&info.badBr===0,info.badRoad+' routes / '+info.badBr+' ponts en défaut');}

console.log('\n[3] Identité des zones : données cohérentes');
{const g=G(1);
 const d=g.ev(`(function(){const bad=[];for(const b of ['v','m','f','c','w']){if(!LOOK.gp[b])bad.push('gp.'+b)}for(const b of ['v','m','f','c']){if(!LOOK.rd[b])bad.push('rd.'+b);if(!LOOK.tn[b])bad.push('tn.'+b)}
  for(const j in LOOK.reg){if(!cen[j])bad.push('reg.'+j+' sans centre');else{const b=cen[j][0],r=LOOK.reg[j];if(b=='f'&&!('dead' in r))bad.push('reg.'+j+' forêt sans dead');if(b=='m'&&!r.snow)bad.push('reg.'+j+' montagne sans snow')}}
  cen.forEach(([b],j)=>{if((b=='f'||b=='m')&&!LOOK.reg[j])bad.push('centre '+j+' ('+b+') sans identité')});
  const noArt=Object.keys(POI).filter(t=>typeof SITE[t]!=='function');
  const kinds={};Object.keys(POI).forEach(t=>kinds[t]=poiKind(t));
  return {bad,noArt,kinds}})()`);
 check('chaque biome a sol, chemins et teinte ; chaque sous-région (forêt, montagne) a son identité',d.bad.length===0,d.bad.join(', '));
 check('chaque type de lieu d\'intérêt a un décor (SITE) : en ajouter un exige d\'ajouter son décor',d.noArt.length===0,'sans décor : '+d.noArt.join(', '));
 check('les six lieux fixes sont marqués « indice »',FIXES.every(([,,t])=>d.kinds[t]==='clue'),JSON.stringify(d.kinds));
 check('repaire, grotte et ferme sont marqués « danger » ; ermite, clairière, ruines, cairn, camp « calme »',['repaire','grotte','ferme'].every(t=>d.kinds[t]==='danger')&&['ermite','clairiere','ruines','cairn','camp'].every(t=>d.kinds[t]==='calm'),JSON.stringify(d.kinds));}

console.log('\n[4] Village : auberge éclairée, clocher visible dès le départ');
{const g=G(2);g.ev("csStart('g')");
 const v=g.ev(`(function(){const lit=[],all=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='v'&&!(x==START[0]&&y==START[1])&&!(x==LOOK.tower[0]&&y==LOOK.tower[1]))hs(x,y).forEach(h=>{all.push(1);if(h.lit)lit.push([x,y,!!h.au])});
  const t=LOOK.tower,a=LOOK.aub;return {lit,n:all.length,towerBiome:map[t[1]][t[0]],towerIsStart:t[0]==START[0]&&t[1]==START[1],towerSeen:seen.has(t[0]+','+t[1]),aubBiome:map[a[1]][a[0]],aub:hs(a[0],a[1])[0].lit&&hs(a[0],a[1])[0].au}})()`);
 check('l\'auberge est la maison éclairée désignée',v.aub===true&&v.aubBiome==='v');
 check('seules quelques maisons sont éclairées (1 à 4 sur '+v.n+'), les autres ont leurs volets clos',v.lit.length>=1&&v.lit.length<=4,JSON.stringify(v.lit));
 check('le clocher est sur une case de village, pas sur le puits',v.towerBiome==='v'&&!v.towerIsStart);
 check('le clocher est découvert dès le départ (visible sur le premier écran)',v.towerSeen===true);}

console.log('\n[5] Côte : cohérente avec les cases marchables');
{const g=G(1);
 const C=JSON.parse(g.ev('JSON.stringify(COAST.map(p=>[p[0],p[1]]))')),N=32;
 const inside=(x,y)=>{let c=false;for(let i=0,j=C.length-1;i<C.length;j=i++){const[xi,yi]=C[i],[xj,yj]=C[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
 const dseg=(px,py,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((px-a[0])*dx+(py-a[1])*dy)/l)):0;return Math.hypot(px-a[0]-t*dx,py-a[1]-t*dy)};
 let out=[],minD=9;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const cx0=x+.5,cy0=y+.5;if(!inside(cx0,cy0))out.push(x+','+y);if(x==0||y==0||x==N-1||y==N-1){let d=9;for(let i=0;i<C.length;i++)d=Math.min(d,dseg(cx0,cy0,C[i],C[(i+1)%C.length]));minD=Math.min(minD,d)}}
 check('le centre de chacune des 1024 cases est sur la terre (le joueur ne marche jamais « dans la mer »)',out.length===0,out.slice(0,5).join(' '));
 check('une case du bord reste à au moins 0,25 case de l\'eau (le jeton du joueur ne déborde pas dans la mer)',minD>=.25,'distance minimale '+minD.toFixed(3));
 check('le contour est fermé, fini et contenu dans la carte',C.length>100&&C.every(([x,y])=>isFinite(x)&&isFinite(y)&&x>=0&&y>=0&&x<=N&&y<=N));
 const s=g.ev('[SEA_M,SEA_CAM]');check('la caméra ne montre jamais plus de mer que le cache n\'en contient (SEA_CAM ≤ SEA_M)',s[1]<=s[0],JSON.stringify(s));}

console.log('\n[6] Rendu : aucune erreur (cache, brouillard, mer, marqueurs, carte du monde)');
{const g=G(3);g.ev("csStart('g')");
 const r=g.ev(`(function(){const out={err:[]};const T=(n,f)=>{try{f()}catch(e){out.err.push(n+' : '+e.message)}};
  T('bake départ',()=>{dirty=1;mdraw(1000)});
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)seen.add(x+','+y);
  T('bake monde entier',()=>{bake()});
  const spots=[[0,0],[31,0],[0,31],[31,31],[16,0],[0,16],[31,16],[16,31],[3,3],[7,9],[22,5],[16,16],[5,30]];
  for(const[x,y]of spots)T('image en '+x+','+y,()=>{px=x;py=y;vx=x;vy=y;for(let i=0;i<3;i++)mdraw(2000+i*16);if(camx<-SEA_CAM-1e-9||camx>N-V+SEA_CAM+1e-9||camy<-SEA_CAM-1e-9||camy>N-V+SEA_CAM+1e-9)throw new Error('caméra hors limites '+camx+','+camy)});
  T('carte du monde',()=>{bakeW()});
  T('marqueurs de lieux par catégorie',()=>{poi.forEach((t)=>{if(!LOOK.mk[poiKind(t)])throw new Error('catégorie sans couleur : '+t)})});
  T('foyers laissés',()=>{camped.add('5,5');camped.add('12,3');px=5;py=5;vx=5;vy=5;mdraw(3000)});
  out.fog=FGN;out.w=oc.width;return out})()`);
 check('le rendu du départ, du monde entier et de 13 positions (coins, bords, centre) ne lève aucune erreur',r.err.length===0,r.err.join(' ; '));
 check('le brouillard couvre la marge de mer (taille N + 1 + 2 × marge)',r.fog===32+1+2*2,String(r.fog));
 check('la caméra reste dans les limites en toutes positions (vérifiée dans la boucle ci-dessus)',r.err.every(e=>!/caméra/.test(e)));
 check('aucune erreur JS globale pendant le rendu',g.errs.length===0,String(g.errs[0]));}

console.log('\n[7] Toucher la mer : message clair, aucun voyage');
{const g=G(4);g.ev("csStart('g')");g.ev("zclose&&zclose()");
 const t=g.ev(`(function(){const r=[];[[-1,5],[5,-1],[32,5],[5,32],[-2,-2]].forEach(([x,y])=>{trav=null;log('');askTravel(x,y);r.push([!!trav,$('lg').textContent])});return r})()`);
 check('toucher la mer (5 cas) ne lance aucun voyage et explique que la côte est la limite',t.every(([v,m])=>v===false&&/mer/.test(m)),JSON.stringify(t[0]));
 const t2=g.ev(`(function(){trav=null;log('');askTravel(4,4);return [$('lg').textContent,zopen()||!!trav]})()`);
 check('toucher une case de terre continue de fonctionner (propose le voyage, aucun message de mer)',!/mer/.test(t2[0])&&t2[1]===true,JSON.stringify(t2));}

console.log('\n[8] Pistes et décors');
{const g=G(1);
 const f=g.ev(`(function(){const bad=[];FOOT.forEach((a,k)=>{const[x,y]=k.split(',').map(Number),b=map[y][x];if(b=='w'||b=='m')bad.push(k+' '+b)});
  const dead={};cen.forEach(([b],j)=>{if(b=='f'){let d=0,n=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(REG[y][x]==j&&map[y][x]=='f'){(TR[x+','+y]||[]).forEach(t=>{n++;if(t[4]==1)d++})}dead[j]=n?+(d/n).toFixed(2):0}});
  let onRoad=0;Object.keys(TR).forEach(k=>{const[x,y]=k.split(',').map(Number);TR[k].forEach(([u,v])=>{if(onRd(x,y,u,v))onRoad++})});
  let clair=0;poi.forEach((t,k)=>{if(t=='clairiere'&&TR[k]&&TR[k].length)clair++});
  return {n:FOOT.size,bad,dead,onRoad,clair}})()`);
 check('la piste de pas nus existe et ne traverse ni eau ni montagne',f.n>0&&f.bad.length===0,JSON.stringify(f.bad));
 check('les arbres ne poussent jamais sur les routes',f.onRoad===0,String(f.onRoad));
 check('la clairière est dégagée (aucun arbre sur sa case)',f.clair===0,String(f.clair));
 const d=Object.entries(f.dead);check('chaque forêt a sa part d\'arbres morts, la Forêt des Corbeaux la plus grande',d.every(([,v])=>v>0)&&d.sort((a,b)=>b[1]-a[1])[0][0]==='3',JSON.stringify(f.dead));}

console.log('\n[9] Anciennes sauvegardes : rechargement et rendu intacts');
{const dir=path.join(__dirname,'fixtures');let n=0,bad=[];
 for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.json'))){n++;
  try{const save=fs.readFileSync(path.join(dir,f),'utf8');const g=G(7,save);g.ev('loadGame()');const e=g.ev(`(function(){try{for(let i=0;i<3;i++)mdraw(1000+i*16);bakeW();return ''}catch(e){return e.message}})()`);if(e||g.errs.length)bad.push(f+' : '+(e||g.errs[0]))}catch(e){bad.push(f+' : '+e.message)}}
 check('les '+n+' sauvegardes de test (dont un très ancien format) se chargent et s\'affichent sans erreur',n>0&&bad.length===0,bad.join(' ; '));}

console.log('\n[10] Déplacements réels (voyage instantané, comme le jeu) : routes, ponts, collisions, lieux fixes');
{const g=G(5);g.ev("csStart('g')");g.ev("zclose&&zclose()");g.ev('instant=true');
 const r=g.ev(`(function(){
  const out={bad:[],sig:{},bridges:[],edges:[],rand:[]};
  const home=()=>{trav=null;zclose&&zclose();px=START[0];py=START[1];rtRes=null};
  const adjOk=(p,sx,sy)=>{let a=sx,b=sy;for(const[u,v]of p){if(Math.abs(u-a)+Math.abs(v-b)!==1||!pass(u,v))return false;a=u;b=v}return true};
  /* marche jusqu'à la case voulue ; depuis la phase 8 aucune case ne coupe plus le trajet ni n'ouvre de fenêtre (le lieu est signalé par le panneau compact) : la boucle ne sert plus qu'aux orages et au vent */
  const walk=(x,y)=>{let open=false,stuck=0;for(let i=0;i<260&&!(px==x&&py==y);i++){zclose&&zclose();P.hp=P.hpm;const p=pathTo(x,y);if(!p||!p.length)return {err:'aucun trajet depuis '+px+','+py};if(!adjOk(p,px,py))return {err:'trajet invalide (case non marchable ou saut)'};const a=px+','+py;go(p);open=zopen();if(!pass(px,py))return {err:'arrêt sur une case non marchable '+px+','+py};
   /* un orage ou un vent arrête le voyage sans bouger (comportement voulu du jeu) : comme le joueur, on attend qu'il passe (15 min de jeu) et on repart */
   if(px+','+py===a){if(++stuck>60)return {err:'bloqué en '+a+' malgré 60 attentes'};t+=900}else stuck=0}
   const ok=px==x&&py==y;const o=zopen();zclose&&zclose();return {ok,open:o||open,err:ok?'':'non atteint ('+px+','+py+')'}};
  for(const[x,y,t]of PSET){home();const w=walk(x,y);out.sig[t]=w.ok&&!w.open&&placesNear().some(p=>p.k==x+','+y&&p.dir=='ici')&&!$('dsc').hidden;if(!w.ok)out.bad.push('lieu fixe '+t+' : '+w.err)}
  /* ponts : de chaque côté du pont, le trajet doit emprunter le pont */
  BR.forEach(k=>{const[bx,by]=k.split(',').map(Number),hz=pass(bx-1,by)&&pass(bx+1,by),A=hz?[bx-1,by]:[bx,by-1],B=hz?[bx+1,by]:[bx,by+1];
   if(!pass(A[0],A[1])||!pass(B[0],B[1])){out.bad.push('pont '+k+' : rives non marchables');return}
   home();px=A[0];py=A[1];const p=pathTo(B[0],B[1]);const via=!!p&&p.some(([u,v])=>u==bx&&v==by);out.bridges.push([k,via,p?p.length:0]);if(!via||!adjOk(p,A[0],A[1]))out.bad.push('pont '+k+' non emprunté ou trajet invalide')});
  /* les quatre côtes : on peut aller au bord de l'île et en revenir, et on ne peut pas aller plus loin */
  const mid=(f)=>{let best=null,d=99;for(let i=0;i<N;i++){const c=f(i);if(c&&pass(c[0],c[1])){const dd=Math.abs(i-N/2);if(dd<d){d=dd;best=c}}}return best};
  [['nord',i=>[i,0]],['sud',i=>[i,N-1]],['ouest',i=>[0,i]],['est',i=>[N-1,i]]].forEach(([n,f])=>{const c=mid(f);if(!c){out.bad.push('côte '+n+' sans case marchable');return}home();const a=walk(c[0],c[1]);const b=a.ok?walk(START[0],START[1]):a;out.edges.push([n,c.join(','),a.ok&&b.ok]);if(!(a.ok&&b.ok))out.bad.push('côte '+n+' '+c.join(',')+' : '+(a.err||b.err))});
  /* la mer n'est jamais marchable, ni autour de l'île ni sous les lacs et rivières (hors ponts) */
  let seaWalk=0;for(let i=-3;i<N+3;i++)for(const[x,y]of[[i,-1],[i,N],[-1,i],[N,i],[i,-3],[-3,i]])if(pass(x,y))seaWalk++;
  let wet=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='w'&&pass(x,y))wet++;
  /* 40 destinations tirées au hasard (graine fixe) : toutes atteintes sans jamais marcher sur l'eau */
  let seed=12345;const R=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;const cells=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(pass(x,y))cells.push([x,y]);
  for(let i=0;i<40;i++){const[x,y]=cells[Math.floor(R()*cells.length)];home();const w=walk(x,y);out.rand.push(w.ok);if(!w.ok)out.bad.push('destination '+x+','+y+' : '+w.err)}
  return {out,seaWalk,wet}})()`);
 check('les six lieux fixes sont atteints à pied depuis le départ ; chacun est signalé par le panneau compact, sans ouvrir de fenêtre (voyage de bout en bout)',PSET_OK(r),JSON.stringify(r.out.sig));
 check('chaque pont est emprunté par le trajet qui relie ses deux rives, sans case non marchable',r.out.bridges.length===2&&r.out.bridges.every(b=>b[1]),JSON.stringify(r.out.bridges));
 check('on peut rejoindre le bord de l\'île sur ses quatre côtés et en revenir',r.out.edges.length===4&&r.out.edges.every(e=>e[2]),JSON.stringify(r.out.edges));
 check('la mer n\'est marchable nulle part (autour de l\'île) et aucune case d\'eau n\'est marchable',r.seaWalk===0&&r.wet===0,r.seaWalk+' cases de mer, '+r.wet+' cases d\'eau marchables');
 check('40 destinations aléatoires sont toutes atteintes, sans jamais s\'arrêter sur une case non marchable',r.out.rand.every(Boolean)&&r.out.rand.length===40,r.out.bad.filter(m=>/destination/.test(m)).join(' ; '));
 check('aucune anomalie de déplacement relevée',r.out.bad.length===0,r.out.bad.join(' ; '));}
function PSET_OK(r){return FIXES.every(([,,t])=>r.out.sig[t]===true)}

console.log(`\n${ko?'✘':'✔'} ${ok} réussi(s), ${ko} échec(s)`);if(ko){console.log('Échecs :\n - '+fails.join('\n - '));process.exit(1)}
