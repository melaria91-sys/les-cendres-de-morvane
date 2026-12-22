/* Règles joueur : gain d'XP / niveaux, inventaire (BAG = taille du sac en lignes), conseils affichés une seule fois (tip, P.tips). */
/* XP pour passer du niveau lv au suivant. Niveaux 1-5 : table réglée sur les récompenses du chapitre 1 (docs/PROGRESSION.md) ; ensuite 50 × niveau, sans jamais redescendre sous la dernière valeur de la table. */
const XPN=[0,100,200,300,400,450],xpNeed=lv=>lv<XPN.length?XPN[lv]:Math.max(XPN[XPN.length-1],lv*50);
const fmtN=v=>String(Math.round(v*10)/10).replace('.',','),pmOf=()=>(CL[P.cls].pm||3)+(P.pmb||0);
/* Monnaie : les écus sont enregistrés dans P.ecu. Toute variation est entière, positive et bornée ; une écriture refusée annule la transaction en mémoire. */
const ECU_START=15,ECU_MAX=999999999;
function ecuNorm(v){return Number.isInteger(v)&&v>=0?Math.min(ECU_MAX,v):ECU_START}
function ecuSync(){const e=$('ecu');if(e)e.textContent='🪙 '+ecuNorm(P&&P.ecu)+' écus'}
function ecuChange(n){if(!P||!Number.isInteger(n)||n==0)return 0;const old=ecuNorm(P.ecu),next=old+n;if(next<0||next>ECU_MAX)return 0;P.ecu=next;ecuSync();if(saveGame(1))return 1;P.ecu=old;ecuSync();return 0}
function ecuGain(n){return Number.isInteger(n)&&n>0?ecuChange(n):0}
function ecuSpend(n){return Number.isInteger(n)&&n>0&&ecuNorm(P&&P.ecu)>=n?ecuChange(-n):0}
/* Caractéristiques : jamais cumulées à la main. Valeurs finales (P.hpm, P.f, P.d, P.a, P.pmb, P.mpm et, depuis l'étape H, P.pp, P.crit, P.critd, P.prec, P.esq) = base(classe, niveau) + bonus permanents (P.bn) + objets équipés (données actuelles), puis plafonds CB. Elles sont recalculées à chaque changement (équipement, niveau, chargement), donc ni dérive ni bonus fantôme : une ancienne sauvegarde n'a rien à migrer. */
function baseStats(cls,lv){const c=CL[cls],g=c.g||{},n=Math.max(0,(lv||1)-1),at=k=>c[k]+Math.floor(n*(g[k]||0)+1e-9);return{hpm:at('hp'),mpm:at('mp'),f:at('f'),d:at('d'),a:at('a'),pmb:0}}
/* Étape H, règles de combat. pp : Puissance physique (+% de dégâts des sorts) ; crit : chance de coup critique (%, 12 de base comme avant) ; critd : bonus de dégâts critiques (%, 50 de base = ×1,5 comme avant) ; prec / esq : Précision / Esquive (%).
   La Dextérité donne dex % de Précision ET d'Esquive par point (sans palier). Jet de toucher : touche = hit % + Précision de l'attaquant − Esquive du défenseur, bornée entre hmin et 100 % ; hit = 95 : réglé par simulation (à 90 %, les combats de bas niveau duraient 10 à 18 % de plus : un raté coûte une demi-action et retarde la mort de l'ennemi). Les ennemis ont 0 / 0 (prec / esq absents) : leurs caractéristiques ne changent pas. */
const CB={pp:40,crit:40,critd:100,prec:25,esq:25,cbase:12,dbase:50,dex:.25,hit:95,hmin:60};
const hitPct=(prec,esq)=>Math.max(CB.hmin,Math.min(100,CB.hit+(prec||0)-(esq||0))),touche=(prec,esq)=>Math.random()*100<hitPct(prec,esq);
/* Calcul pur : renvoie les valeurs finales plafonnées. eq / bn = objets et bonus pris en compte ({} pour les ignorer : base seule, utile à la fiche Héros). */
function statsOf(p=P,eq=p.eq,bn=p.bn){const b=baseStats(p.cls,p.lv),e={hp:0,f:0,d:0,a:0,pmb:0,pp:0,crit:0,critd:0,prec:0,esq:0},add=s=>{for(const k in s||{})if(k in e&&Number.isFinite(s[k]))e[k]+=s[k]},cp=(v,m)=>Math.max(0,Math.min(m,v));
add(bn);for(const k in eq)if(eq[k])add(eq[k].s);const d=b.d+e.d;
return{hpm:b.hpm+e.hp,mpm:b.mpm,f:b.f+e.f,d,a:b.a+e.a,pmb:b.pmb+e.pmb,pp:cp(e.pp,CB.pp),crit:cp(CB.cbase+e.crit,CB.crit),critd:cp(CB.dbase+e.critd,CB.critd),prec:cp(d*CB.dex+e.prec,CB.prec),esq:cp(d*CB.dex+e.esq,CB.esq)}}
function recalc(p=P){const s=statsOf(p);for(const k in s)p[k]=s[k];
/* PV actuels : jamais augmentés par un changement d'équipement, seulement plafonnés au nouveau maximum (aucun gain possible en équipant / retirant). */
p.hp=Math.max(1,Math.min(Number.isFinite(p.hp)?p.hp:p.hpm,p.hpm));p.mp=Math.max(0,Math.min(Number.isFinite(p.mp)?p.mp:p.mpm,p.mpm))}
/* Gains par niveau affichés au joueur, d'après la croissance de sa classe (l'armure est montrée en dégâts retirés par coup). */
const lvGainTxt=(cls=P.cls)=>{const g=CL[cls].g||{};return[['hp','PV',1],['f','Force',1],['d','Dextérité',1],['a','Armure',.5]].filter(([k])=>g[k]>0).map(([k,n,m])=>'+'+fmtN(g[k]*m)+' '+n).join(' · ')};
/* Armure : chaque point retire 0,5 dégât par coup reçu ; la part décimale est tirée au sort (3,5 → 3 ou 4 une fois sur deux) : un point vaut toujours 0,5 dégât en moyenne, sans effet de palier. srnd : arrondi aléatoire, exact en moyenne. */
const srnd=x=>Math.floor(x+Math.random()),armRed=()=>{const r=Math.max(0,P.a)/2,f=Math.floor(r);return f+(Math.random()<r-f?1:0)};
/* Dégâts reçus : l'armure retire des dégâts à chaque coup, mais jamais plus de ARM.cap (70 %) du coup, minimum 1 : une armure élevée ne rend pas un ennemi inoffensif. sx = réduction supplémentaire d'un statut. */
const ARM={cap:.7},dmgIn=(raw,sx=0)=>Math.max(1,srnd(Math.max(raw*(1-ARM.cap),raw-armRed()-sx))),dmgInAvg=raw=>Math.max(1,raw*(1-ARM.cap),raw-P.a/2);
function gain(x){P.xp+=x;while(P.xp>=xpNeed(P.lv)){P.xp-=xpNeed(P.lv);P.lv++;recalc();P.hp=P.hpm;P.mp=P.mpm;log('Tu gagnes en puissance : niveau '+P.lv+'.'+(P.lv==5?' La tour du mage peut maintenant te proposer une spécialisation.':''))}}
/* Réserve (étape I1) : les RESSOURCES (matières de métiers MAT et ressources de biome RSX, data/metiers.js) ne sont plus des lignes du sac : elles s'empilent par identifiant dans P.res = {id : quantité},
   sans limite d'emplacements. Le sac garde ses BAG lignes pour les objets, équipements, outils et consommables (la limite n'a pas changé).
   add(nom, emoji, q) range tout seul une ressource dans la réserve et renvoie 1 : une ressource n'attend jamais en 📦. invQty / invTake (game/quests.js) la comptent et la prélèvent par son nom, comme avant.
   Plafond RES_CAP par ressource : garde-fou contre une quantité absurde, jamais atteint en jeu normal. Sauvegarde et migration des anciennes parties : resNorm / resSplit (game/metiers.js), appelés par normSave. */
const RES_CAP=9999,own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),rsGet=id=>own(MAT,id)?MAT[id]:own(RSX,id)?RSX[id]:null,
rsId=n=>{for(const id in MAT)if(MAT[id].n==n)return id;for(const id in RSX)if(RSX[id].n==n)return id;return null},
resQty=id=>{const q=P&&P.res&&own(P.res,id)?P.res[id]:0;return Number.isFinite(q)&&q>0?Math.floor(q):0},
resList=()=>Object.keys(P&&P.res||{}).filter(id=>rsGet(id)&&resQty(id)>0).map(id=>[id,rsGet(id),resQty(id)]);
function resAdd(id,q){q=Math.floor(q);if(!rsGet(id)||!(q>=1))return 0;P.res=P.res||{};return P.res[id]=Math.min(RES_CAP,resQty(id)+q)}
function resTake(id,q){const c=Math.min(resQty(id),Math.max(0,Math.floor(q)||0));if(c<1)return 0;const r=resQty(id)-c;if(r>0)P.res[id]=r;else delete P.res[id];return c}
const BAG=20,canAdd=n=>!!rsId(n)||inv.some(i=>i[0]==n)||inv.length<BAG;
/* Butin en attente : P.stash (même format de lignes que le sac). Rien n'est jamais perdu : ce qui ne tient pas dans le sac attend ici, puis claim() le déplace dans le sac quand il y a de la place. add() et give() renvoient 1 (dans le sac) ou 2 (mis en attente). */
function hold(r){P.stash=P.stash||[];const f=!r[4]&&P.stash.find(x=>!x[4]&&x[0]==r[0]);if(f)f[2]+=r[2];else P.stash.push(r)}
const stashN=()=>(P.stash||[]).length;
function add(n,e,q){const id=rsId(n);if(id){resAdd(id,q);return 1}const f=inv.find(i=>i[0]==n);if(f){f[2]+=q;return 1}if(inv.length>=BAG){hold([n,e,q]);return 2}inv.push([n,e,q]);return 1}
function claim(){const rest=[],got=[];for(const r of P.stash||[]){const f=!r[4]&&inv.find(i=>!i[4]&&i[0]==r[0]);if(f){f[2]+=r[2];got.push(r)}else if(inv.length<BAG){inv.push(r);got.push(r)}else rest.push(r)}P.stash=rest;return got}
function tip(id,s){P.tips=P.tips||{};if(P.tips[id])return'';P.tips[id]=1;return s}
const tipP=(id,s)=>{const r=tip(id,s);return r?'<p class="hl">'+r+'</p>':''},EQT='💡 Ouvre ton 🎒 Sac, touche l\'objet puis « Équiper ».';
