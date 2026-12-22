'use strict';
/* Bot de combat heuristique, exécuté DANS le contexte du jeu (accès à C, P, SP, bfs, cast, endT…).
   Même IA avant / après équilibrage : seules les comparaisons relatives sont significatives (ce n'est pas un joueur humain).
   Principe : pour chaque case atteignable, estime les dégâts infligés ce tour-ci (PA dépensés au mieux) moins une fraction des dégâts
   probablement reçus au tour ennemi ; va sur la meilleure case puis lance les sorts. */
const BOT_LAMBDA=.55;
function botSpells(){const pl=C.pl,L=[];SP[P.cls].forEach((s,i)=>{if((s.lv||1)>P.lv||s.pa>pl.pa||(C.cd[i]||0)>0||(s.use&&(C.us[i]||0)<=0))return;L.push([s,i])});return L}
function botVal(s,u,from){ /* valeur attendue d'un sort sur u depuis la position from */
  const k=s.k||'dmg';if(k=='self')return 0;
  const b=bonusOf(s),base=(s.d[0]+s.d[1])/2+b;let v=Math.max(1,base-(s.pen?0:(u.ar||0)));
  (s.e||[]).forEach(([st,val,tu,ch,vl])=>{ch=ch==null?1:ch;if(st=='psn'||st=='brn')v+=ch*Math.max(1,Math.round(val+(vl||0)*P.lv))*tu*.85;else if(st=='slow'||st=='root'||st=='stun')v+=ch*1.5});
  return Math.min(v,u.hp+(u.hp>0?2:0))}
function botInR(s,from,u){const d=Math.abs(from.x-u.x)+Math.abs(from.y-u.y),k=s.k||'dmg';return k=='aoe'?d<=(s.r||1):k=='self'?false:d>=s.a&&d<=s.b&&(spellTarget(s)=='enemy'?lineClear(from.x,from.y,u.x,u.y):true)}
function botPlan(from,pa,foes){ /* meilleur enchaînement glouton de sorts depuis from avec pa PA : renvoie dégâts attendus */
  let tot=0,left=pa;const used={};const hp=new Map(foes.map(e=>[e,e.hp]));
  for(let it=0;it<4;it++){let best=null,bv=0;
    for(const[s,i]of botSpells()){if(s.pa>left||(s.use&&used[i]))continue;const k=s.k||'dmg';if(k=='self')continue;
      for(const e of foes){if((hp.get(e)||0)<=0||!botInR(s,from,e))continue;if(s.dash)continue;const v=botVal(s,e,from)/s.pa;if(v>bv){bv=v;best=[s,i,e]}}}
    if(!best)break;const[s,i,e]=best;left-=s.pa;tot+=botVal(s,e,from);hp.set(e,hp.get(e)-botVal(s,e,from));if(s.use)used[i]=1}
  return tot}
function botRecv(tile,foes){ /* dégâts attendus au prochain tour ennemi sur cette case (distance de Manhattan, approximation) */
  let r=0;for(const e of foes){const d=Math.abs(tile.x-e.x)+Math.abs(tile.y-e.y),reach=e.pm+e.po;if(d>reach)continue;
    const att=Math.floor(6/e.c),av=(e.d[0]+e.d[1])/2;let dm1=Math.max(1,av-(P.a>>1));if(e.bh=='pack')dm1+=foes.filter(x=>x!==e&&x.grp==e.grp).length;r+=att*dm1*(e.po>1?.9:1)}
  return r}
function botMoveTo(x,y){const pl=C.pl,m=bfs(pl,pl.pm),c=m.get(x+','+y);if(c>0){const p=bpath(pl,x,y);pl.pm-=c;pl.x=x;pl.y=y;pl.wp=p;pl.vx=x;pl.vy=y}}
function botTurn(){ /* joue un tour complet du héros ; renvoie une liste d'actions (pour les logs) */
  const pl=C.pl;const foes=C.en.filter(e=>e.hp>0&&!e.mn||e.hp>0&&e.mn);if(!foes.length)return;
  /* 1) choix de la case */
  const reach=bfs(pl,pl.pm);let best=null,bs=-1e9;
  for(const k of reach.keys()){const[x,y]=k.split(',').map(Number),cost=reach.get(k),t={x,y},dealt=botPlan(t,pl.pa,foes),recv=botRecv(t,foes);
    const sc=dealt-BOT_LAMBDA*recv-cost*.05;if(sc>bs){bs=sc;best=[x,y]}}
  /* aucune attaque possible depuis les cases atteignables : prendre le premier segment du chemin vers la case libre la plus proche avec ligne de tir. */
  if(best&&botPlan({x:best[0],y:best[1]},pl.pa,foes)<=0){let bp=null;for(const k of bfs(pl,99).keys()){const[x,y]=k.split(',').map(Number);if(botPlan({x,y},pl.pa,foes)<=0)continue;const p=bpath(pl,x,y);if(p.length&&(!bp||p.length<bp.length))bp=p}if(bp)best=bp[Math.min(pl.pm,bp.length)-1];else{let bd=1e9,bt=null;for(const k of reach.keys()){const[x,y]=k.split(',').map(Number),d=Math.min(...foes.map(e=>Math.abs(x-e.x)+Math.abs(y-e.y)));if(d<bd||(d===bd&&k!==pl.x+','+pl.y)){bd=d;bt=[x,y]}}if(bt)best=bt}}
  if(best&&(best[0]!=pl.x||best[1]!=pl.y))botMoveTo(best[0],best[1]);
  return 1}
function botCast(){ /* lance le meilleur sort disponible ; renvoie true si un sort a été lancé */
  const pl=C.pl,foes=C.en.filter(e=>e.hp>0);let best=null,bv=0;
  /* bouclier : si des dégâts sont attendus et qu'il reste de quoi attaquer ensuite */
  for(const[s,i]of botSpells()){const k=s.k||'dmg';
    if(k=='self'){if(s.sh&&!stV(pl,'shield')){const rec=botRecv(pl,foes);const v=Math.min(rec,s.sh+(s.shl||0)*P.lv)*.8-s.pa*3;if(v>bv){bv=v;best=[s,null]}}
      else if(s.heal&&P.hp<P.hpm*.5){const v=P.hpm*s.heal*.8;if(v>bv){bv=v;best=[s,null]}}continue}
    if(k=='aoe'){const ts=foes.filter(e=>botInR(s,pl,e));const v=ts.reduce((a,e)=>a+botVal(s,e,pl),0)/s.pa*3;if(ts.length&&v>bv){bv=v;best=[s,null]}continue}
    for(const e of foes){if(!botInR(s,pl,e))continue;if(s.dash&&!dashPath(e))continue;let v=botVal(s,e,pl)/s.pa*3;if(e.hp<=botVal(s,e,pl))v*=1.3;if(v>bv){bv=v;best=[s,e]}}}
  if(!best)return false;cast(best[0],best[1]);return true}
/* combat complet : renvoie {w:1|0, turns, hp0, hp1, xp, lv0, lv1, hpLostPct, dmgDealt?} ; le joueur doit être dans C (startCombat déjà appelé) */
function botFight(adv,maxTurns=60){
  const hp0=P.hp,hpm0=P.hpm,lv0=P.lv,xp0=P.xp,tot0=totXp();let turns=0,casts=0,minHp=P.hp;
  for(let guard=0;guard<4000&&C&&!C.over;guard++){
    adv(30);if(!C||C.over)break;
    if(C.busy||C.ep)continue;
    if(C.rd>maxTurns)break;
    botTurn();let n=0;while(botCast()&&n++<10){adv(2000);if(!C||C.over)break;if(C.busy)continue;botTurn()}
    if(!C||C.over)break;adv(1500);if(!C||C.over)break;if(C.busy)continue;
    endT();turns++;minHp=Math.min(minHp,P.hp)}
  adv(4000);const lost=C&&C.lost;return{w:lost?0:(C&&C.over?1:0),turns:C?C.rd:turns,hp0,hp1:P.hp,hpm0,minHp,lv0,lv1:P.lv,xpGain:totXp()-tot0}}
function totXp(){let s=P.xp;for(let l=1;l<P.lv;l++)s+=xpNeedSafe(l);return s}
function xpNeedSafe(l){return typeof xpNeed=='function'?xpNeed(l):l*50}
