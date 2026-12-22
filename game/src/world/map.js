/* Génération du monde (biomes organiques par bruit de valeur) et placement des points d'intérêt. */
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,s=a=>a*a*(3-2*a),a=rnd(i,j),b=rnd(i+1,j),c=rnd(i,j+1),d=rnd(i+1,j+1);return a+(b-a)*s(u)+(c-a)*s(v)+(a-b-c+d)*s(u)*s(v)};
const map=[],poi=new Map();
for(let y=0;y<N;y++){map[y]=[];for(let x=0;x<N;x++){let t='c',b=99;for(const[k,cx,cy,r]of cen){const d=Math.hypot(x-cx,y-cy)+(vn(x/2.5+k.charCodeAt(0),y/2.5)-.5)*3.2;if(d<r&&d<b){b=d;t=k}}map[y][x]=t}}
map[START[1]][START[0]]='v';
const BR=new Set,bio=(x,y)=>BR.has(x+','+y)?'w':map[y][x],pass=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&map[y][x]!='w';
const LK=[[19,12,2.4],[5,25,2.2]],RV=[[22,5],[21,8],[19,12],[18,15],[15,18],[12,21],[8,23],[5,25],[4,28],[5,31]],rt=[];
LK.forEach(([a,b,r])=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]!='v'&&Math.hypot(x-a,y-b)+(vn(x/2+9,y/2)-.5)*2.4<r)map[y][x]='w'});
for(let i=0;i<RV.length-1;i++)for(let s=0;s<1;s+=.12){const x=Math.round(RV[i][0]+(RV[i+1][0]-RV[i][0])*s+(vn(i*3+s*4,2)-.5)*1.6),y=Math.round(RV[i][1]+(RV[i+1][1]-RV[i][1])*s);if(map[y]&&map[y][x]!=null&&map[y][x]!='v'){map[y][x]='w';if(!rt.some(q=>q[0]==x&&q[1]==y))rt.push([x,y])}}
const far=rt.filter(([x,y])=>LK.every(([a,b])=>Math.hypot(x-a,y-b)>3.5)&&((pass(x-1,y)&&pass(x+1,y))||(pass(x,y-1)&&pass(x,y+1))));
[.3,.7].forEach(f=>{const t=far[Math.floor(far.length*f)];if(t){map[t[1]][t[0]]='c';BR.add(t[0]+','+t[1])}});
for(let y=0;y<N;y++)for(let x=0;x<N;x++){const b=map[y][x];if(b!='v'&&b!='w'&&!BR.has(x+','+y)&&rnd(x*5.3+1.7,y*2.9+4.1)>.955&&Math.hypot(x-START[0],y-START[1])>3){const a=PB[b];poi.set(x+','+y,a[Math.floor(rnd(x*1.3,y*7.1)*a.length)])}}
PSET.forEach(([x,y,t])=>{if(pass(x,y)&&map[y][x]!='v')poi.set(x+','+y,t)});
if(pass(7,9)&&map[9][7]!='v')poi.set('7,9','tour_mage');
const A4=[[1,0],[-1,0],[0,1],[0,-1]],RD=new Set([START[0]+','+START[1]]);
function buildRoad(tx,ty){const INF=1e9,D=Array.from({length:N},()=>Array(N).fill(INF)),Pv=Array.from({length:N},()=>Array(N).fill(null)),Q=[[0,tx,ty]];D[ty][tx]=0;let end=null;
while(Q.length){let mi=0;for(let i=1;i<Q.length;i++)if(Q[i][0]<Q[mi][0])mi=i;const[d,a,b]=Q.splice(mi,1)[0];if(d>D[b][a])continue;if(RD.has(a+','+b)){end=[a,b];break}
for(const[dx,dy]of A4){const u=a+dx,v=b+dy;if(!pass(u,v))continue;const k2=u+','+v,nd=d+(RD.has(k2)?.5:BR.has(k2)?.8:{c:2,f:3,m:7,v:1}[map[v][u]])+rnd(u*1.3,v*2.1)*.9;if(nd<D[v][u]){D[v][u]=nd;Pv[v][u]=[a,b];Q.push([nd,u,v])}}}
let c=end;while(c){RD.add(c[0]+','+c[1]);c=Pv[c[1]][c[0]]}}
{const dv=a=>Math.hypot(a[0]-START[0],a[1]-START[1]),ps=s=>s.split(',').map(Number);
[...BR].map(ps).concat([...poi].filter(([k,t])=>['camp','ferme','ermite','ruines','clairiere'].includes(t)).map(([k])=>ps(k)).sort((a,b)=>dv(a)-dv(b)).slice(0,9)).sort((a,b)=>dv(a)-dv(b)).forEach(([x,y])=>buildRoad(x,y))}
function regionName(x,y){const b=map[y][x];if(b=='c')return'Champs de cendre';let n=0,m=99;cen.forEach(([k,cx,cy],j)=>{if(k==b){const d=Math.hypot(x-cx,y-cy);if(d<m){m=d;n=j}}});return CN[n]}
