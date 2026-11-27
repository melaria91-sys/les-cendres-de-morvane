/* Artisanat (phase 9) : niveaux et expérience des métiers, matières, ateliers, fabrication, butin de matières.
   Données : data/metiers.js (métiers, matières, ateliers), data/recettes.js (recettes), data/equipment.js (objets fabriqués). Interface : ui/metiers-ui.js. Tests : tests/craft.test.js.

   Règle d'or : craftRun() vérifie TOUT avant de modifier QUOI QUE CE SOIT. La consommation des matières et l'obtention du produit sont appliquées ensemble, sans étape pouvant échouer entre les deux :
   si le produit ne tient pas, ou si une matière manque, rien n'est perdu. Aucun temps de jeu n'est dépensé (t, trav, px, py ne sont jamais touchés).
   Matières utilisables = celles de la RÉSERVE (P.res, game/player.js : sans limite d'emplacements), moins ce que les quêtes en cours ont mis de côté (qRsv, zone.js). Une transformation ne demande donc aucune place dans le sac ;
   fabriquer un OBJET demande une ligne libre (BAG).
   Sauvegarde : l'XP cumulée de chaque métier est enregistrée dans P.mt = {métier : {xp, sp?, st?}} ; le niveau en est déduit (metProg). sp = spécialisation choisie, st = état propre au métier (nombres). Absent d'une ancienne sauvegarde =
   niveau 1, 0 XP (metNorm, appelé par normSave). La réserve est P.res (resNorm / resSplit, ci-dessous).
   Étape I2 (Cultivateur des terres cendrées, premier métier complet) : le moteur n'est étendu que de quatre façons, toutes facultatives (rien ne change pour le cuir) :
     · niveau d'outil (OUTILS[..].q, RECOLTES[..].oq : une faucille renforcée remplace une rudimentaire) ; · recette qui fabrique un OUTIL (rc.o) ou un CONSOMMABLE (rc.c, k 'cu') ;
     · menu de récolte du lieu (recMenu) ; · contrôles supplémentaires de metCheck (cases réelles de la carte, outils, consommables).
   Étape I3 (spécialisations et corruption ; moteur étendu de façon facultative, rien ne change sans voie choisie : le hasard d'avant n'est même pas retiré) :
     · propriété commune « cor » des ressources (data/metiers.js) lue par isCor / rcCor : une seule façon de savoir si une ressource, ou un lieu, est corrompu ;
     · effets d'une spécialisation (spFx, champ fx) appliqués à la récolte par recRun : bonus de quantité (ordinaires / corrompues), XP des récoltes classiques (recXp), trouvailles (fd) ; recettes et lieux réservés par leur champ sp (reqCheck, déjà en place) ;
     · le choix (metSpecSet) est définitif et exclusif : aucune réinitialisation. Il s'enregistre dans P.mt[mt].sp (aucun nouveau champ : SAVE_VER 3) ; spHint annonce le moment où une voie devient accessible.
   Étape I1 (fondations, aucun nouveau contenu) : déblocage des métiers (metOpen), spécialisations (metSpec), état (metSt), outils (OUTILS, outilN) et moteur de récolte (recIci, recCheck, recRun), tous pilotés par les données de data/metiers.js. */
const CR={at:0,gap:600};   /* anti double toucher : heure de la dernière fabrication réussie, et délai (ms) pendant lequel une nouvelle activation est ignorée */
const rcOf=id=>RECETTES.find(r=>r.id==id),rcItem=rc=>rc.i?IT(rc.i):null,rcTool=rc=>rc.o&&OUTILS[rc.o]||null,rcCons=rc=>Array.isArray(rc.c)?{n:rc.c[0],e:rc.c[1],q:rc.c[2]}:null,rcObj=rc=>!!(rc.i||rc.o),matN=id=>MAT[id]?MAT[id].n:String(id),matE=id=>MAT[id]?MAT[id].e:'❔';
const rcName=rc=>rc.n||(rcItem(rc)||rcTool(rc)||rcCons(rc)||{n:rc.id}).n,rcIcon=rc=>(rcItem(rc)||rcTool(rc)||rcCons(rc)||{e:rc.r?matE(rc.r[0]):'🔨'}).e;   /* rcObj : un objet unique (équipement ou outil) = une ligne du sac, un seul par fabrication */
const rcValid=rc=>!!(rc&&MET[rc.mt]&&Array.isArray(rc.in)&&rc.in.length&&rc.in.every(([m,q])=>MAT[m]&&q>=1)&&(rc.i?IT(rc.i):rc.o?OUTILS[rc.o]:rc.c?(typeof CONS[rc.c[0]]=='number'&&!!rc.c[1]&&rc.c[2]>=1):rc.r&&MAT[rc.r[0]]&&rc.r[1]>=1));

/* ── Niveaux et expérience ───────────────────────────────────────────── */
const metCap=mt=>MET[mt].xp.reduce((a,b)=>a+b,0);
function metXp(mt){const m=P&&P.mt&&P.mt[mt];return m&&Number.isFinite(m.xp)?Math.max(0,m.xp):0}
/* niveau, XP dans le niveau (into) et XP nécessaire pour le suivant (need) ; max = 1 au niveau maximal */
function metProg(mt){const M=MET[mt];let x=metXp(mt),lv=1;while(lv<M.max&&x>=M.xp[lv-1]){x-=M.xp[lv-1];lv++}return lv>=M.max?{lv:M.max,into:0,need:0,max:1}:{lv,into:x,need:M.xp[lv-1],max:0}}
const metLv=mt=>metProg(mt).lv;
/* Ajoute de l'XP (jamais au-delà du niveau maximal). Renvoie les niveaux avant / après et les recettes débloquées. */
function metGain(mt,x){P.mt=P.mt||{};const o=P.mt[mt]=P.mt[mt]||{xp:0},l0=metLv(mt);o.xp=Math.min(metCap(mt),metXp(mt)+Math.max(0,Math.round(x)));const l1=metLv(mt);
return{lv0:l0,lv1:l1,news:RECETTES.filter(r=>r.mt==mt&&r.lv>l0&&r.lv<=l1)}}
/* XP d'une recette pour un métier de niveau lv (par défaut : le niveau actuel) : baisse avec l'écart de niveau (MXD), au minimum 1. */
function rcXp(rc,lv){if(lv==null)lv=metLv(rc.mt);return Math.max(1,Math.round(rc.xp*MXD[Math.min(Math.max(0,lv-rc.lv),MXD.length-1)]))}

/* ── Matières et atelier ─────────────────────────────────────────────── */
const matBag=id=>resQty(id),
matWait=id=>(P.stash||[]).reduce((s,r)=>s+(r[0]==matN(id)&&!r[4]?r[2]:0),0),
matFree=id=>Math.max(0,Math.min(matBag(id),invQty(matN(id))-qRsv(matN(id))));   /* utilisable : dans le sac, hors réserve de quête */
/* Ateliers d'un lieu : un atelier se situe dans un biome (b), éventuellement sur une case précise (k). ateliersLa : ceux d'ici, sauf en marche ou en combat ; atelierIci : le premier (null : aucun). */
const ateliersAt=(b,k)=>ATELIERS.filter(a=>a.b==b&&(!a.k||a.k==k)),ateliersLa=()=>!P||C||trav?[]:ateliersAt(map[py][px],px+','+py);
function atelierIci(){return ateliersLa()[0]||null}
const atelierOk=type=>ateliersLa().some(a=>a.types.includes(type)),ateliersDe=type=>ATELIERS.filter(a=>a.types.includes(type)).map(a=>a.e+' '+a.n).join(' ou ');

/* ── Exigences communes (recette, lieu de récolte) ───────────────────── */
/* Condition {q, lv, mt} (déblocage d'un métier ou d'un lieu de récolte) : toutes les clés présentes doivent être vraies ; absente = vraie. */
const condOk=c=>!c||(!c.q||!!(QS[c.q]&&QS[c.q].s==2))&&(!c.lv||P.lv>=c.lv)&&(!c.mt||!!MET[c.mt[0]]&&metLv(c.mt[0])>=c.mt[1]);
const condTxt=c=>{if(c.q&&!(QS[c.q]&&QS[c.q].s==2)){const q=QU.find(x=>x.id==c.q);return'Quête à accomplir d\'abord : '+(q?q.n:c.q)+'.'}if(c.lv&&P.lv<c.lv)return`Niveau ${c.lv} du héros requis (tu es niveau ${P.lv}).`;if(c.mt)return`Niveau ${c.mt[1]} du métier ${MET[c.mt[0]]?MET[c.mt[0]].n:c.mt[0]} requis.`;return''};
/* Un métier est accessible s'il n'a pas de condition de déblocage (ul) ou si elle est remplie. */
const metOpen=mt=>!!MET[mt]&&condOk(MET[mt].ul),metList=()=>Object.keys(MET).filter(metOpen);
/* Spécialisations (facultatives) : un seul choix par métier, enregistré dans P.mt[mt].sp. */
const metSpecs=mt=>(MET[mt]&&MET[mt].sp)||[],metSpec=mt=>{const s=P&&P.mt&&P.mt[mt]&&P.mt[mt].sp;return metSpecs(mt).find(x=>x.id==s)||null};
function metSpecSet(mt,id){const s=metSpecs(mt).find(x=>x.id==id);if(!s||!metOpen(mt))return{ok:0,c:'inconnue',t:'Spécialisation inconnue.'};
if(metSpec(mt))return{ok:0,c:'deja',t:'Spécialisation déjà choisie : un seul choix par métier.'};
const lv=metLv(mt);if(lv<(s.lv||1))return{ok:0,c:'lv',t:`Niveau ${s.lv||1} du métier requis (tu es niveau ${lv}).`};
P.mt=P.mt||{};(P.mt[mt]=P.mt[mt]||{xp:0}).sp=id;return{ok:1,sp:s,t:'Spécialisation choisie : '+s.e+' '+s.n+'.'}}
/* ── Corruption et effets de spécialisation (étape I3) ───────────────────────────────────────────────────────────────
   isCor(id) : la ressource porte cor:1 (data/metiers.js) · rcCor(lieu) : au moins une de ses ressources est corrompue (un lieu peut mêler ressources ordinaires et corrompues : chaque ligne est jugée seule).
   spFx(mt) : effets (fx) de la voie choisie, {} sans voie. recXp : XP d'une récolte avec la voie (xo : seulement les récoltes sans ressource corrompue, au moins +1).
   spHint : phrase ajoutée au résultat quand le niveau atteint ouvre le choix d'une voie. fxCheck : plafonds des bonus (FX_MAX, « raisonnable » = pas plus de +50 % de chances), contrôlés par metCheck. */
const isCor=id=>{const m=rsGet(id);return!!(m&&m.cor)},rcCor=rc=>!!(rc&&Array.isArray(rc.r)&&rc.r.some(([m])=>isCor(m)));
const spFx=mt=>{const s=metSpec(mt);return s&&s.fx||{}},FX_MAX={qo:.5,qc:.5,xo:.5,fd:.5};
function recXp(rc){const x=rcXp(rc),f=spFx(rc.mt);return f.xo&&!rcCor(rc)?x+Math.max(1,Math.round(x*f.xo)):x}
const spHint=(mt,g)=>!metSpec(mt)&&metSpecs(mt).some(s=>g.lv0<s.lv&&s.lv<=g.lv1)?' ⚜️ Une spécialisation t\'attend : choisis ta voie (🧙 Héros → Métiers).':'';
function fxCheck(f,w,e){if(typeof f!='object'||!f||Array.isArray(f))return e.push(w+' : « fx » : objet attendu');
for(const k in f){if(k=='fd'){if(!Array.isArray(f.fd)||f.fd.some(z=>!Array.isArray(z)||!rsGet(z[0])||!(z[1]>0&&z[1]<=FX_MAX.fd)))e.push(w+' : « fd » : [[ressource connue, chance de 0 à '+FX_MAX.fd+']] attendu')}
else if(own(FX_MAX,k)){if(!(f[k]>0&&f[k]<=FX_MAX[k]))e.push(`${w} : « ${k} » : nombre de 0 à ${FX_MAX[k]} attendu (bonus raisonnable)`)}else e.push(w+' : clé inconnue dans « fx » : '+k)}}

/* État propre à un métier (facultatif) : P.mt[mt].st = {clé : nombre}. Clés a-z 0-9 _ (24 au plus), 16 clés au plus, nombres finis (±1e9) : tout le reste est refusé ici et écarté au chargement (stNorm). */
const ST_KEY=/^[a-z0-9_]{1,24}$/,ST_MAX=16,ST_LIM=1e9,stOk=(k,v)=>ST_KEY.test(k)&&Number.isFinite(v)&&Math.abs(v)<=ST_LIM,
metSt=mt=>{const s=P&&P.mt&&P.mt[mt]&&P.mt[mt].st;return s&&typeof s=='object'?s:{}};
function metStSet(mt,k,v){if(!MET[mt]||!stOk(k,v))return 0;const s=metSt(mt);if(!own(s,k)&&Object.keys(s).length>=ST_MAX)return 0;P.mt=P.mt||{};const o=P.mt[mt]=P.mt[mt]||{xp:0};o.st=o.st||{};o.st[k]=v;return 1}
/* Raisons communes à une recette et à un lieu de récolte : métier accessible (mt), niveau (lv), spécialisation (sp). */
function reqCheck(a){if(!metOpen(a.mt))return[{c:'mt',t:'Ce métier n\'est pas encore débloqué'+(MET[a.mt]&&MET[a.mt].ul?' : '+condTxt(MET[a.mt].ul):'.')}];
const p=[],lv=metLv(a.mt);if(lv<(a.lv||1))p.push({c:'lv',t:`Niveau ${a.lv||1} du métier requis (tu es niveau ${lv}).`});
if(a.sp&&!(metSpec(a.mt)&&metSpec(a.mt).id==a.sp)){const w=metSpecs(a.mt).find(x=>x.id==a.sp);p.push({c:'sp',t:'Spécialisation requise : '+(w?w.e+' '+w.n:a.sp)+'.'})}
return p}

/* Entrées du menu du lieu (zone.js) : pour chaque atelier d'ici et chaque métier ACCESSIBLE qui y a au moins une recette (type d'atelier fourni) ; n = nombre de métiers que cet atelier sert. */
function ateliersIci(){const o=[];ateliersAt(map[py][px],px+','+py).forEach(a=>{const l=metList().filter(mt=>RECETTES.some(r=>r.mt==mt&&a.types.includes(r.at)));l.forEach(mt=>o.push({a,mt,n:l.length}))});return o}

/* ── Fabrication ─────────────────────────────────────────────────────── */
/* Simule l'opération : renvoie la RÉSERVE obtenue (une copie), ou null si une matière manque ou si l'objet fabriqué ne tient pas (une ligne libre du sac est requise).
   Le produit d'une transformation va dans la réserve : il ne demande aucune place. */
function bagTry(rc,n){const r=Object.assign({},P.res);
for(const[m,q]of rc.in){const h=Number.isFinite(r[m])?r[m]:0,c=q*n;if(h<c)return null;if(h>c)r[m]=h-c;else delete r[m]}
if(rcObj(rc)){if(inv.length>=BAG)return null}else if(rc.c){if(!canAdd(rc.c[0]))return null}else{const m=rc.r[0];r[m]=Math.min(RES_CAP,(r[m]||0)+rc.r[1]*n)}
return r}
/* Toutes les raisons qui empêchent de faire la recette n fois (liste vide = possible). Ne modifie rien. Codes : mt (métier verrouillé), lv, sp (spécialisation), qt (quête), deja (outil déjà possédé), at (atelier), mat, sac. */
function craftCheck(rc,n=1){const p=reqCheck(rc);
if(rc.q&&!(QS[rc.q]&&QS[rc.q].s==2)){const q=QU.find(x=>x.id==rc.q);p.push({c:'qt',t:'Quête à accomplir d\'abord : '+(q?q.n:rc.q)+'.'})}
if(rc.o&&OUTILS[rc.o]&&inv.some(r=>!r[4]&&r[0]==OUTILS[rc.o].n))p.push({c:'deja',t:'Tu possèdes déjà cet outil : '+OUTILS[rc.o].e+' '+OUTILS[rc.o].n+'.'});
if(!atelierOk(rc.at))p.push({c:'at',t:trav?'Arrête ta marche pour travailler à l\'atelier.':`Atelier indisponible ici : il faut un ${ATYPE[rc.at]} (${ateliersDe(rc.at)}).`});
const lack=rc.in.filter(([m,q])=>matFree(m)<q*n);
if(lack.length)p.push({c:'mat',t:'Matériaux manquants : '+lack.map(([m,q])=>`${matE(m)} ${matN(m)} ${matFree(m)}/${q*n}`).join(', ')+'.'});
else if(!bagTry(rc,n))p.push({c:'sac',t:'Sac plein : fais de la place (🎒 Sac → 🗑️ Jeter) avant de fabriquer.'});
return p}
/* Plus grand lot possible (0 si aucun ; un objet ne se fabrique qu'un par un). On part de ce que les matières permettent et on redescend : un sac plein peut refuser 1 cuir
   mais accepter un lot qui consomme toute une pile et libère sa ligne. */
function craftMax(rc){if(rcObj(rc))return craftCheck(rc,1).length?0:1;const ub=Math.min(99,...rc.in.map(([m,q])=>Math.floor(matFree(m)/q)));for(let n=ub;n>=1;n--)if(!craftCheck(rc,n).length)return n;return 0}
function craftTxt(rc,n,x,g){const it=rcItem(rc)||rcTool(rc),o=rc.r?rc.r[1]*n:1;
return(it?`Fabriqué : ${it.e} ${it.n}`:rc.c?`Préparé : ${rc.c[1]} ${rc.c[0]} ×${rc.c[2]*n}`:`Transformé : ${matE(rc.r[0])} ${matN(rc.r[0])} ×${o}`)+' · '+rc.in.map(([m,q])=>`−${q*n} ${matE(m)} ${matN(m)}`).join(' · ')+` · +${x} XP`
+(g.lv1>g.lv0?` — ⬆️ ${MET[rc.mt].n}, niveau ${g.lv1} !`+(g.news.length?' Nouveau : '+g.news.map(rcName).join(', ')+'.':''):'')+spHint(rc.mt,g)}
/* Version courte du résultat, pour la fiche collante du panneau (visible près du bouton, quel que soit le défilement) : produit, XP, montée de niveau et recettes débloquées. */
function craftShort(rc,n,x,g){const it=rcItem(rc)||rcTool(rc);
return(it?`Fabriqué : ${it.e} ${it.n}`:rc.c?`Préparé : ${rc.c[1]} ${rc.c[0]} ×${rc.c[2]*n}`:`Transformé : ${matE(rc.r[0])} ${matN(rc.r[0])} ×${rc.r[1]*n}`)+` · +${x} XP`+(g.lv1>g.lv0?` — ⬆️ niveau ${g.lv1} !`+(g.news.length?' Nouveau : '+g.news.map(rcName).join(', ')+'.':''):'')+spHint(rc.mt,g)}
/* Fait la recette n fois (n = 1 pour un objet). Renvoie {ok:1,…} ou {ok:0,c:code,t:raison}. c = 'double' : activation répétée ignorée, sans message. */
function craftRun(id,n){const rc=rcOf(id);n=Math.max(1,Math.floor(+n)||1);
if(!P||!rcValid(rc))return{ok:0,c:'inconnue',t:'Recette inconnue.'};
if(rcObj(rc))n=1;
const dt=Date.now()-CR.at;if(dt>=0&&dt<CR.gap)return{ok:0,c:'double',t:''};   /* dt < 0 : l'horloge a reculé, on ne bloque pas */
const p=craftCheck(rc,n);if(p.length)return{ok:0,c:p[0].c,t:p.map(x=>x.t).join(' ')};
const res=bagTry(rc,n);if(!res)return{ok:0,c:'sac',t:'Sac plein.'};
const x=rcXp(rc)*n,it=rcItem(rc),tl=rcTool(rc);
P.res=res;if(it)inv=[...inv,row(it)];else if(tl)inv=[...inv,[tl.n,tl.e,1]];else if(rc.c)add(rc.c[0],rc.c[1],rc.c[2]*n);           /* consommation ET attribution : appliquées ensemble, aucune étape pouvant échouer entre les deux */
const g=metGain(rc.mt,x);CR.at=Date.now();
return{ok:1,rc,n,xp:x,lv0:g.lv0,lv1:g.lv1,news:g.news,t:craftTxt(rc,n,x,g),s:craftShort(rc,n,x,g)}}

/* ── Outils et récolte (étape I1 : moteur seul, RECOLTES et OUTILS sont vides) ───────────────────────────────────────
   Un outil (OUTILS) est un objet du sac, reconnu par son nom : la récolte l'exige (rc.o = type d'outil) mais ne le consomme JAMAIS. Les ressources récoltées vont dans la réserve (pas de sac plein).
   recIci : lieux de récolte d'ici (aucun en marche ou en combat) · recCheck : raisons de refus, liste vide = possible · recRun : récolte (temps de jeu rc.d, ressources, XP de métier).
   Codes de refus (dans l'ordre) : mt (métier verrouillé), lv, sp, ul (déblocage du lieu), lieu (pas au bon endroit), out (outil manquant). */
const outilId=n=>Object.keys(OUTILS).find(k=>OUTILS[k].n==n),outilN=(k,q=1)=>inv.reduce((s,r)=>{const o=!r[4]&&OUTILS[outilId(r[0])];return s+(o&&o.k==k&&(o.q||1)>=q?r[2]:0)},0),
outilTxt=(k,q=1)=>Object.values(OUTILS).filter(o=>o.k==k&&(o.q||1)>=q).map(o=>o.e+' '+o.n).join(' ou '),   /* q : niveau d'outil minimal (1 par défaut) : un outil de niveau supérieur convient toujours */
outilMini=(k,q=1)=>{const l=Object.values(OUTILS).filter(o=>o.k==k&&(o.q||1)>=q).sort((a,b)=>(a.q||1)-(b.q||1));return l.length>1?l[0].e+' '+l[0].n+' ou mieux':l.length?l[0].e+' '+l[0].n:''};   /* version courte pour l'interface : l'outil de niveau minimal « ou mieux » */
const recOf=id=>RECOLTES.find(r=>r.id==id),recValid=rc=>!!(rc&&MET[rc.mt]&&Array.isArray(rc.r)&&rc.r.length&&rc.r.every(([m,a,b])=>rsGet(m)&&a>=1&&b>=a)&&rc.d>=0&&rc.xp>=0);
const rcCase=(r,k)=>{if(r.k)return r.k==k;const c=RCASES[r.id];return!!c&&(!!c.all||(c.ks||[]).includes(k))};   /* étape I3.2 : un lieu à case fixe (k) n'existe que là ; sinon UNIQUEMENT sur les cases de RCASES (all:1 = tout son biome, volontairement) ; absent de RCASES = nulle part */
function recIci(){if(!P||C||trav)return[];const b=map[py][px],k=px+','+py;return RECOLTES.filter(r=>r.b==b&&rcCase(r,k))}
/* Lieu d'une récolte, en clair : le lieu fixe de la carte (case « k »), le nom court de ses cases (RCASES) ou le biome. */
function recWhere(rc){const t=rc.k&&poi.get(rc.k),l=t&&POI[t],c=RCASES[rc.id];return l?l.e+' '+l.n:B[rc.b].e+' '+(c?c.w:B[rc.b].n)}
function recCheck(rc){const p=reqCheck(rc);
if(rc.ul&&!condOk(rc.ul))p.push({c:'ul',t:condTxt(rc.ul)});
if(!recIci().includes(rc))p.push({c:'lieu',t:trav?'Arrête ta marche pour récolter.':`Lieu de récolte indisponible ici : rends-toi à ${recWhere(rc)}.`});
if(rc.o&&!outilN(rc.o,rc.oq))p.push({c:'out',t:'Outil requis : '+outilTxt(rc.o,rc.oq)+'.'});
return p}
/* Entrées du menu du lieu (étape I3.2) : une par lieu de récolte présent sur la case dont le métier est accessible. {rc, p : refus de recCheck (liste vide = disponible)}. Disponibles d'abord, puis XP décroissante. Aucune entrée = rien à récolter ici. */
function recMenu(){return recIci().filter(r=>metOpen(r.mt)).map(r=>({rc:r,p:recCheck(r)})).sort((a,c)=>(a.p.length>0)-(c.p.length>0)||recXp(c.rc)-recXp(a.rc))}
/* Récolte : vérifie TOUT avant de modifier quoi que ce soit. Renvoie {ok:1, got:{ressource : quantité}, bo (unités de bonus de voie), fd (trouvailles), xp, d, lv0, lv1, news, t} ou {ok:0, c:code, t:raison}. L'outil n'est pas touché.
   Voie choisie (étape I3) : chaque ligne tire d'abord sa quantité normale, puis, si la voie le prévoit (qo ordinaire, qc corrompue), une chance de +1 ; ensuite les trouvailles fd (+1 d'une ressource de même nature que le lieu). Sans voie : aucun tirage de plus. */
function recRun(id,ds){const rc=recOf(id);if(!P||!recValid(rc))return{ok:0,c:'inconnue',t:'Lieu de récolte inconnu.'};
const p=recCheck(rc);if(p.length)return{ok:0,c:p[0].c,t:p.map(x=>x.t).join(' ')};
const f=spFx(rc.mt),cor=rcCor(rc),got={},fd=[];let bo=0;
for(const[m,a,b]of rc.r){let q=a+Math.floor(Math.random()*(b-a+1));const pb=isCor(m)?f.qc:f.qo;if(pb&&Math.random()<pb){q++;bo++}resAdd(m,q);got[m]=(got[m]||0)+q}
for(const[m,pf]of f.fd||[])if(rsGet(m)&&isCor(m)==cor&&Math.random()<pf){resAdd(m,1);got[m]=(got[m]||0)+1;fd.push(m)}
const x=recXp(rc),g=metGain(rc.mt,x),d=ds==null?rc.d:ds;t+=d;   /* ds : temps de jeu écoulé en secondes (rc.d par défaut ; la récolte automatique passe HV_S) */
return{ok:1,rc,got,bo,fd,xp:x,d,lv0:g.lv0,lv1:g.lv1,news:g.news,t:`Récolté : ${rc.e} ${rc.n} · `+Object.keys(got).map(m=>`+${got[m]} ${rsGet(m).e} ${rsGet(m).n}`).join(' · ')+` · +${x} XP`+(bo?` · ✨ Bonus de voie +${bo}`:'')+fd.map(m=>` · 🎁 Trouvaille : ${rsGet(m).e} ${rsGet(m).n}`).join('')+(g.lv1>g.lv0?` — ⬆️ ${MET[rc.mt].n}, niveau ${g.lv1} !`:'')+spHint(rc.mt,g)}}

/* ── Récolte automatique (étape I3.1) ───────────────────────────────────────────────────────────────────────────────
   Une séance = un lieu de récolte + une durée (HV_DUR minutes) : une récolte toutes les HV_S secondes, faite PAR recRun (même moteur : mêmes quantités, bonus de voie, trouvailles et XP ; aucun second calcul).
   Le temps de jeu avance de HV_S s par récolte (comme à la marche : 1 s de jeu = 1 s réelle). Une seule séance à la fois. Elle n'est PAS sauvegardée : seuls les gains déjà attribués le sont (saveGame après chaque récolte).
   Rien n'est calculé hors ligne ni rattrapé : hvStep fait AU PLUS UNE récolte par appel et arrête la séance si l'état a changé (déplacement, autre case, combat, expédition, partie rechargée, application en arrière-plan,
   horloge qui a sauté de plus de HV_GAP ms). Motifs d'arrêt (HV_WHY) : fin, stop (bouton), depl, combat, fond, pause, etat, refus. hv = séance en cours ; hvEnd = séance finie ou arrêtée dont le résumé reste à l'écran (ui/metiers-ui.js). */
const HV_S=10,HV_DUR=[2,5,10],HV_GAP=3000,HV_WHY={fin:'Récolte terminée',stop:'Récolte arrêtée',depl:'Récolte interrompue : tu te déplaces',combat:'Récolte interrompue : combat',fond:'Récolte interrompue : application en arrière-plan',pause:'Récolte interrompue : le jeu a été mis en pause',refus:'Récolte interrompue'};
let hv=null,hvEnd=null,hvTm=0,hvN=0;
const hvSum=s=>Object.keys(s.got).map(m=>`+${s.got[m]} ${rsGet(m).e} ${rsGet(m).n}`).join(' · ')+(s.n?` · +${s.xp} XP`:'');
function hvStart(id,min){if(hv)return{ok:0,c:'deja',t:'Une récolte est déjà en cours.'};
const rc=recOf(id);if(!P||!recValid(rc))return{ok:0,c:'inconnue',t:'Lieu de récolte inconnu.'};
if(!HV_DUR.includes(min))return{ok:0,c:'duree',t:'Durée inconnue : '+HV_DUR.join(', ')+' minutes.'};
if(xped)return{ok:0,c:'lieu',t:'Termine ton expédition pour récolter.'};
const p=recCheck(rc);if(p.length)return{ok:0,c:p[0].c,t:p.map(x=>x.t).join(' ')};
const now=Date.now();hvEnd=null;hv={id:++hvN,rc,min,tot:min*60/HV_S,n:0,got:{},xp:0,bo:0,fd:0,lv0:metLv(rc.mt),p:P,x:px,y:py,nx:now+HV_S*1000,last:now,fin:now+min*60000};
hvTm=setTimeout(hvStep,1000,hv.id);hvDraw();return{ok:1,tot:hv.tot}}
function hvStop(why){const s=hv;if(!s){if(hvEnd&&why!='stop'&&why!='fin'){hvEnd=null;hvDraw()}return null}
clearTimeout(hvTm);hv=null;s.why=why;hvEnd=why=='fin'||why=='stop'?s:null;
if(why!='etat')log(`${why=='refus'&&s.msg?HV_WHY.refus+' : '+s.msg:HV_WHY[why]} · ${s.n}/${s.tot} récoltes`+(s.n?' · '+hvSum(s):''));
hvDraw();return s}
function hvStep(id){const s=hv;if(!s||id!=null&&id!=s.id)return;clearTimeout(hvTm);const now=Date.now();
const why=!P||P!==s.p?'etat':C?'combat':trav||xped||px!=s.x||py!=s.y?'depl':document.hidden?'fond':now<s.last||now-s.last>HV_GAP?'pause':'';
if(why)return hvStop(why);s.last=now;
if(now>=s.nx){const r=recRun(s.rc.id,HV_S);if(!r.ok){s.msg=r.t;return hvStop('refus')}
s.n++;s.nx+=HV_S*1000;s.xp+=r.xp;s.bo+=r.bo;s.fd+=r.fd.length;for(const m in r.got)s.got[m]=(s.got[m]||0)+r.got[m];
if(r.lv1>r.lv0)log(r.t);saveGame();if(s.n>=s.tot)return hvStop('fin');hvDraw(r)}else hvDraw();
hvTm=setTimeout(hvStep,1000,s.id)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hvStop('fond')});addEventListener('pagehide',()=>hvStop('fond'));   /* arrière-plan : on arrête, on ne rattrape rien */

/* ── Butin de matières (appelé par win(), combat/combat.js, une fois par ennemi vaincu) ───────────────────────────────
   Tirage d'après MAT[..].src. Passe par add() : la matière va dans la réserve (jamais de sac plein). res = cumul montré à l'écran de résultats, qm = messages. */
/* Astuce du métier (accessible) qui utilise cette matière : MET[..].tp, montrée une seule fois (identifiant MET[..].ti, par défaut 'metier_' + id du métier). */
function matTip(id){const mt=Object.keys(MET).find(k=>metOpen(k)&&MET[k].tp&&RECETTES.some(r=>r.mt==k&&r.in.some(([m])=>m==id)));return mt?tip(MET[mt].ti||'metier_'+mt,MET[mt].tp):''}
function matDrop(mon,res,qm){for(const id in MAT){const m=MAT[id],s=m.src&&m.src[mon];if(!s||!(Math.random()<s[0]))continue;
const q=s[1]+Math.floor(Math.random()*(s[2]-s[1]+1)),o=res[m.n]=res[m.n]||{e:m.e,n:m.n,q:0};
if(add(m.n,m.e,q)==1)o.q+=q;else o.h=(o.h||0)+q;
const tq=matTip(id);if(tq)qm.push(tq)}}

/* ── Sauvegarde ──────────────────────────────────────────────────────── */
/* Remet en forme P.mt à partir d'une sauvegarde (ancienne, absente ou abîmée) : seuls les métiers connus gardent une XP valide (plafonnée au niveau maximal), une spécialisation qui existe encore
   dans les données (sp) et un état valide (st : nombres seulement, entrée par entrée). Un métier sans XP, sans spécialisation et sans état n'est pas gardé. */
function stNorm(s){const o={};if(s&&typeof s=='object'&&!Array.isArray(s))Object.keys(s).filter(k=>stOk(k,s[k])).slice(0,ST_MAX).forEach(k=>{o[k]=s[k]});return o}
function metNorm(m){const o={};if(m&&typeof m=='object'&&!Array.isArray(m))for(const id in MET){const x=own(m,id)?m[id]:null;if(!x||typeof x!='object'||Array.isArray(x))continue;
const xp=Number.isFinite(x.xp)&&x.xp>0?Math.min(Math.floor(x.xp),metCap(id)):0,e={xp},st=stNorm(x.st);
if(typeof x.sp=='string'&&metSpecs(id).some(s=>s.id==x.sp))e.sp=x.sp;if(Object.keys(st).length)e.st=st;
if(xp>0||e.sp||e.st)o[id]=e}return o}
/* P.res d'une sauvegarde : seules les ressources connues gardent une quantité entière ≥ 1 (plafonnée par RES_CAP) ; le reste est écarté entrée par entrée (jamais appliqué à moitié). */
function resNorm(m){const r={};if(m&&typeof m=='object'&&!Array.isArray(m))Object.keys(m).forEach(id=>{const q=m[id];if(rsGet(id)&&Number.isFinite(q)&&q>=1)r[id]=Math.min(RES_CAP,Math.floor(q))});return r}
/* Migration des anciennes parties (ressources autrefois dans le sac) : sort des lignes du sac ou du butin en attente toute ressource (reconnue par son nom, jamais un objet : r[4]) et la verse dans la réserve r.
   Renvoie les lignes qui restent. Aucune quantité n'est perdue ; les objets, équipements, consommables et objets de quête restent où ils sont. */
function resSplit(rows,r){return rows.filter(x=>{const id=!x[4]&&rsId(x[0]);if(!id)return true;r[id]=Math.min(RES_CAP,(r[id]||0)+Math.max(1,Math.floor(x[2])));return false})}

/* ── Contrôle des données ────────────────────────────────────────────── */
/* Liste les incohérences des données d'artisanat (liste vide = tout va bien) : métiers, matières, recettes, ateliers, objets. Lancé par tests/craft.test.js ; à relancer après tout ajout (console : metCheck()). */
function metCheck(){const e=[],mons=new Set([...Object.values(MON).flat(),...Object.values(typeof DMON!='undefined'?DMON:{})].map(m=>m[0])),mk=new Set();
const cond=(c,w)=>{if(c==null)return;if(typeof c!='object'||Array.isArray(c))return e.push(w+' : condition « ul » : objet {q, lv, mt} attendu');
if(c.q!=null&&!QU.some(q=>q.id==c.q))e.push(w+' : quête « '+c.q+' » inconnue');if(c.lv!=null&&!(c.lv>=1))e.push(w+' : niveau du héros invalide');
if(c.mt!=null&&!(Array.isArray(c.mt)&&MET[c.mt[0]]&&c.mt[1]>=1&&c.mt[1]<=MET[c.mt[0]].max))e.push(w+' : « mt » : [métier connu, niveau valide] attendu');
const k=Object.keys(c).filter(x=>!['q','lv','mt'].includes(x));if(k.length)e.push(w+' : clé inconnue dans la condition : '+k.join())};
for(const id in MET){const M=MET[id];if(!(M.max>=2)||!Array.isArray(M.xp)||M.xp.length!=M.max-1||M.xp.some(v=>!(v>0)))e.push(`Métier ${id} : « max » et la courbe « xp » (max − 1 valeurs positives) ne correspondent pas`);
cond(M.ul,'Métier '+id);if(M.ul&&M.ul.mt&&M.ul.mt[0]==id)e.push(`Métier ${id} : il ne peut pas se débloquer lui-même`);
for(const f of['tp','ti','h'])if(M[f]!=null&&(typeof M[f]!='string'||!M[f]))e.push(`Métier ${id} : « ${f} » : texte attendu`);
if(M.sp!=null){if(!Array.isArray(M.sp))e.push(`Métier ${id} : « sp » : liste attendue`);else{const ids=new Set();M.sp.forEach(x=>{if(!x||!x.id||!x.n||!x.e||!(x.lv>=1&&x.lv<=M.max))return e.push(`Métier ${id} : spécialisation invalide (id, n, e, lv entre 1 et ${M.max})`);if(ids.has(x.id))e.push(`Métier ${id} : spécialisation « ${x.id} » en double`);ids.add(x.id);if(x.fx!=null)fxCheck(x.fx,`Métier ${id} : spécialisation ${x.id}`,e)})}}}
if(!(MXD.length&&MXD.every(v=>v>0&&v<=1)))e.push('MXD : valeurs entre 0 et 1 attendues');
const noms=new Map();const nm=(n,w)=>{if(noms.has(n))e.push(`Nom en double « ${n} » : ${noms.get(n)} et ${w}`);else noms.set(n,w)};
Object.values(LOOT).forEach(l=>nm(l[0],'ressource de biome'));ITEMS.forEach(i=>nm(i.n,'objet '+i.id));Object.keys(CONS).forEach(n=>nm(n,'consommable'));
for(const id in MAT){const m=MAT[id];if(!m.n||!m.e)e.push(`Matière ${id} : nom ou emoji manquant`);if(m.c!='brute'&&m.c!='transformee')e.push(`Matière ${id} : catégorie « brute » ou « transformee » attendue`);
if(m.cor!=null&&m.cor!==1)e.push(`Matière ${id} : « cor » : 1 ou absent`);if(m.cor&&m.ext)e.push(`Matière ${id} : une ressource ordinaire de LOOT (ext) ne peut pas devenir corrompue`);
if(m.ext){if(!Object.values(LOOT).some(l=>l[0]==m.n&&l[1]==m.e))e.push(`Matière ${id} : « ext » mais absente de LOOT (data/loot.js)`)}else nm(m.n,'matière '+id);
for(const mn in m.src||{}){const s=m.src[mn];if(!mons.has(mn))e.push(`Matière ${id} : monstre inconnu « ${mn} »`);if(!(s[0]>0&&s[0]<=1&&s[1]>=1&&s[2]>=s[1]))e.push(`Matière ${id} / ${mn} : [chance 0-1, min ≥ 1, max ≥ min] attendu`)}}
for(const id in RSX){const m=RSX[id];if(MAT[id]||Object.values(MAT).some(x=>x.n==m.n))e.push(`Ressource ${id} : identifiant ou nom déjà pris par une matière`);if(!Object.values(LOOT).some(l=>l[0]==m.n&&l[1]==m.e))e.push(`Ressource ${id} : absente de LOOT (data/loot.js)`)}
for(const id in OUTILS){const o=OUTILS[id];if(!o.n||!o.e||!o.k||!o.t)e.push(`Outil ${id} : nom, emoji, type « k » ou texte manquant`);else nm(o.n,'outil '+id);if(o.q!=null&&!(Number.isInteger(o.q)&&o.q>=1))e.push(`Outil ${id} : niveau « q » : entier ≥ 1 attendu`)}
const rks=new Set();for(const rc of RECOLTES){const w='Lieu de récolte '+rc.id;if(rks.has(rc.id))e.push(w+' : identifiant en double');rks.add(rc.id);
if(!MET[rc.mt]){e.push(w+' : métier inconnu');continue}
if(!rc.n||!rc.e)e.push(w+' : nom ou emoji manquant');if(!own(B,rc.b))e.push(w+' : biome inconnu');if(rc.k!=null&&!/^\d+,\d+$/.test(rc.k))e.push(w+' : « k » doit valoir \'x,y\'');
if(!(rc.lv==null||(rc.lv>=1&&rc.lv<=MET[rc.mt].max)))e.push(w+' : niveau hors du métier');if(!(rc.d>=0))e.push(w+' : durée « d » (secondes de jeu) attendue');if(!(rc.xp>=0))e.push(w+' : xp attendue (0 ou plus)');
if(!Array.isArray(rc.r)||!rc.r.length)e.push(w+' : « r » vide');else rc.r.forEach(([m,a,b])=>{if(!rsGet(m))e.push(w+' : ressource inconnue « '+m+' »');else if(!(a>=1&&b>=a))e.push(w+' : [min ≥ 1, max ≥ min] attendu pour '+m)});
if(rc.o&&!Object.values(OUTILS).some(o=>o.k==rc.o&&(o.q||1)>=(rc.oq||1)))e.push(w+' : aucun outil de type « '+rc.o+' » de niveau '+(rc.oq||1)+' ou plus');if(rc.oq!=null&&!rc.o)e.push(w+' : « oq » sans « o »');
if(own(B,rc.b)&&rc.k&&/^\d+,\d+$/.test(rc.k)){const[x,y]=rc.k.split(',').map(Number);if(!pass(x,y)||map[y][x]!=rc.b)e.push(w+' : la case '+rc.k+' n\'est pas une case accessible du biome « '+rc.b+' » de la carte')}cond(rc.ul,w);if(rc.sp&&!metSpecs(rc.mt).some(x=>x.id==rc.sp))e.push(w+' : spécialisation « '+rc.sp+' » inconnue')}
for(const id in RCASES){const c=RCASES[id],rc=recOf(id),w='Cases de récolte '+id;if(!rc){e.push(w+' : lieu de récolte inconnu');continue}if(rc.k)e.push(w+' : « k » et RCASES ensemble');if(!c.w||typeof c.w!='string')e.push(w+' : « w » (nom court) attendu');
 if(c.all)continue;if(!Array.isArray(c.ks)||!c.ks.length){e.push(w+' : « ks » vide');continue}if(new Set(c.ks).size!=c.ks.length)e.push(w+' : case en double');
 for(const k of c.ks){if(!/^\d+,\d+$/.test(k)){e.push(w+' : « '+k+' » doit valoir \'x,y\'');continue}const[x,y]=k.split(',').map(Number);if(!pass(x,y)||map[y][x]!=rc.b)e.push(w+' : la case '+k+' n\'est pas une case accessible du biome « '+rc.b+' » de la carte')}}
for(const rc of RECOLTES)if(!rc.k&&!RCASES[rc.id])e.push('Cases de récolte '+rc.id+' : aucune case (à ajouter à RCASES ; all:1 si le lieu doit exister sur tout son biome)');
for(const rc of RECETTES){const w='Recette '+rc.id;if(mk.has(rc.id))e.push(w+' : identifiant en double');mk.add(rc.id);
if(!MET[rc.mt]){e.push(w+' : métier inconnu');continue}
if(rc.k!='tr'&&rc.k!='fab'&&rc.k!='cu')e.push(w+' : « k » doit valoir tr, fab ou cu');if(!(rc.lv>=1&&rc.lv<=MET[rc.mt].max))e.push(w+' : niveau hors du métier');if(!(rc.xp>0))e.push(w+' : xp positive attendue');
if(!ATYPE[rc.at]||!ATELIERS.some(a=>a.types.includes(rc.at)))e.push(w+' : aucun atelier ne fournit le type « '+rc.at+' »');
if(!Array.isArray(rc.in)||!rc.in.length)e.push(w+' : « in » vide');else rc.in.forEach(([m,q])=>{if(!MAT[m])e.push(w+' : matière inconnue « '+m+' »');else if(!(q>=1))e.push(w+' : quantité invalide pour '+m)});
if(rc.k=='fab'){if(rc.o){if(!OUTILS[rc.o])e.push(w+' : outil « o » inconnu');if(rc.i)e.push(w+' : un seul produit : « i » ou « o »')}else if(!rc.i||!IT(rc.i))e.push(w+' : objet « i » inconnu');else if(IT(rc.i).src||IT(rc.i).ch)e.push(w+' : l\'objet fabriqué ne doit pas avoir de « src » (il ne se lâche pas)');if(rc.r||rc.c)e.push(w+' : une fabrication ne produit pas de matière ni de consommable')}
if(rc.k=='cu'){if(!Array.isArray(rc.c)||!rc.c[0]||!rc.c[1]||!(rc.c[2]>=1))e.push(w+' : consommable « c » : [nom, emoji, quantité ≥ 1] attendu');else if(typeof CONS[rc.c[0]]!='number'||!(CONS[rc.c[0]]>0))e.push(w+' : « '+rc.c[0]+' » absent de CONS (data/equipment.js : PV rendus)');if(rc.i||rc.o||rc.r)e.push(w+' : une cuisine ne produit qu\'un consommable')}
if(rc.k=='tr'){if(!rc.r||!MAT[rc.r[0]]||!(rc.r[1]>=1))e.push(w+' : matière produite « r » invalide');if(rc.i||rc.o||rc.c)e.push(w+' : une transformation ne produit pas d\'objet')}
if(rc.q&&!QU.some(q=>q.id==rc.q))e.push(w+' : quête « '+rc.q+' » inconnue');if(rc.sp&&!metSpecs(rc.mt).some(x=>x.id==rc.sp))e.push(w+' : spécialisation « '+rc.sp+' » inconnue')}
/* « N'invente pas de dépendances à des ressources qui ne peuvent pas être obtenues » : toute matière utilisée doit pouvoir s'obtenir */
const FINDS=new Set(Object.values(MET).flatMap(M=>(M.sp||[]).flatMap(s=>((s.fx&&s.fx.fd)||[]).map(z=>z[0]))));   /* une trouvaille de spécialisation (fd) est une façon d'obtenir une ressource */
for(const rc of RECETTES)for(const[m]of rc.in||[]){const M=MAT[m];if(!M)continue;
if(M.c=='transformee'&&!RECETTES.some(r=>r.k=='tr'&&r.r&&r.r[0]==m))e.push(`Matière ${m} : utilisée par ${rc.id} mais produite par aucune recette de transformation`);
if(M.c=='brute'&&!M.ext&&!Object.keys(M.src||{}).length&&!RECOLTES.some(x=>(x.r||[]).some(([y])=>y==m))&&!FINDS.has(m))e.push(`Matière ${m} : utilisée par ${rc.id} mais lâchée par aucun monstre (« src » vide) ni récoltée`)}
return e}
