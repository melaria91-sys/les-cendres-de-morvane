/* Test ciblé phase 4.1 : conversions plateau <-> écran de la vue du dessus (combat/combat-top.js). Lancer : node tests/combat-top.test.js */
const vm=require('vm'),fs=require('fs'),path=require('path');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('ECHEC:',m)}};
const ctx=vm.createContext({G:8,CBT:{W:0,H:0,d:2},C:null,tw:0,th:0,ox:0,oy:0,Math,Map,Set});
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src','combat','combat-top.js'),'utf8'),ctx);
vm.runInContext('tdScene=function(){}',ctx);   /* on ne teste ici que la géométrie, pas le dessin */
for(const[W,H]of[[414,518],[375,470],[390,420],[480,200],[320,300],[768,900]]){
  vm.runInContext(`CBT.W=${W};CBT.H=${H};tdFit()`,ctx);const g=vm.runInContext('({cs:TD.cs,x0:TD.x0,y0:TD.y0,bw:TD.bw,fw:TD.fw,tw,th})',ctx),t=`${W}x${H}`;
  ok(g.cs>=20&&g.bw==g.cs*8,'taille de case '+t);ok(g.tw==g.cs&&g.th==g.cs,'tw=th=cs '+t);
  ok(g.x0-g.fw>=0&&g.x0+g.bw+g.fw<=W,'plateau dans la largeur '+t);ok(g.y0-g.fw>=0,'plateau sous le bord haut '+t);
  if(H>=420)ok(g.y0+g.bw+g.fw<=H,'plateau dans la hauteur '+t);
  const r=vm.runInContext(`(()=>{let e=0;const D=.01;for(let x=0;x<8;x++)for(let y=0;y<8;y++){const[a,b]=tdCenter(x,y),c=tdCell(a,b),p=tdPj(x,y),
    k1=tdCell(TD.x0+x*TD.cs+D,TD.y0+y*TD.cs+D),k2=tdCell(TD.x0+(x+1)*TD.cs-D,TD.y0+(y+1)*TD.cs-D);
    if(c[0]!=x||c[1]!=y||k1[0]!=x||k1[1]!=y||k2[0]!=x||k2[1]!=y)e++;
    if(Math.abs(p[0]-a)>1e-9||Math.abs(p[1]+th/2-b)>1e-9)e++}   /* pj() isométrique : point haut ; centre = +th/2 */
    const o=tdCell(TD.x0-1,TD.y0+5),o2=tdCell(TD.x0+TD.bw+1,TD.y0+5);if(o[0]!=-1||o2[0]!=8)e++;return e})()`,ctx);
  ok(r==0,'aller-retour case <-> écran '+t+' ('+r+' écarts)');}
console.log(bad?'ÉCHEC '+bad+'/'+n:'OK '+n+' vérifications');process.exit(bad?1:0);
