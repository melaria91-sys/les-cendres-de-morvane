/* Combat : aides (dés, distance, projection isométrique), texte flottant et recherche de chemin. */
const rl=s=>1+Math.floor(Math.random()*s),rr=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),dm=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y),pj=(x,y)=>C&&C.td?tdPj(x,y):[ox+(x-y)*tw/2,oy+(x+y)*th/2],pop=(u,x,c,o)=>C.fl.push({u,x,c,o:o||{},t:performance.now()});
const occ=(x,y,ex)=>x<0||y<0||x>=G||y>=G||C.ob.has(x+','+y)||[C.pl,...C.en].some(u=>u!=ex&&u.hp>0&&u.x==x&&u.y==y);
function bfs(u,lim){const m=new Map([[u.x+','+u.y,0]]),q=[[u.x,u.y]];while(q.length){const[x,y]=q.shift(),d=m.get(x+','+y);if(d>=lim)continue;for(const[a,b]of A4){const nx=x+a,ny=y+b,k=nx+','+ny;if(!m.has(k)&&!occ(nx,ny,u)){m.set(k,d+1);q.push([nx,ny])}}}return m}
function bpath(u,tx,ty){const s=u.x+','+u.y,pr=new Map([[s,null]]),q=[[u.x,u.y]];while(q.length){const[x,y]=q.shift();if(x==tx&&y==ty)break;for(const[a,b]of A4){const nx=x+a,ny=y+b,k=nx+','+ny;if(!pr.has(k)&&!occ(nx,ny,u)){pr.set(k,x+','+y);q.push([nx,ny])}}}
let k=tx+','+ty;if(!pr.has(k))return[];const o=[];while(k!=s){o.push(k.split(',').map(Number));k=pr.get(k)}return o.reverse()}
/* Vue du dessus uniquement si le rendu est demandé ET chargé ; sinon, repli isométrique sûr. */
const tdOn=()=>{try{return!!RENDU.on('combat')&&typeof tdDraw=='function'}catch(e){return false}};
/* Position verticale des impacts : le centre du jeton en vue du dessus, l'ancrage historique en isométrique. */
const cbody=u=>C&&C.td?0:tw*.35*(u.s||1)*artS(u);
