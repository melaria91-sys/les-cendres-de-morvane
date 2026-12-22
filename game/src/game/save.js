/* Sauvegarde automatique (localStorage), chargement et copies de sécurité. Phase corrective A : fiabilisation.
   Règles (chacune est vérifiée par tests/save.test.js) :
   · on n'écrit JAMAIS ce qu'on ne saurait pas relire (validation avant écriture), ni par-dessus une sauvegarde plus récente (autre fenêtre) ou écrite par une version plus récente du jeu ;
   · toute écriture est relue et comparée ; un échec n'est jamais passé sous silence (bandeau #svw, ligne « Sauvegarde » de la fiche Héros, console) ;
   · une erreur de LECTURE n'est jamais prise pour une première ouverture : le jeu l'annonce et ne remplace rien ;
   · rien n'est effacé automatiquement : une sauvegarde remplacée est d'abord copiée à part (écriture relue), sinon l'opération est refusée.
   Quand ça s'écrit : à chaque mise à jour du HUD (hud), à chaque fenêtre affichée (zshow), au départ et à l'arrêt d'un voyage, à la victoire (saveGame(1)),
   et quand la page passe en arrière-plan ou se ferme (visibilitychange, pagehide : le seul signal fiable sur iPhone). Jamais pendant un combat (sauf saveGame(1)).
   Clés : KEY = partie en cours · KEYC = copie de sécurité (état du début de session, renouvelée toutes les 10 min) · KEYB et KEYB2 = les deux dernières parties mises de côté
   par une « nouvelle partie » · KEYX = copie brute d'une sauvegarde illisible · KEYT = temporaire (échange de copies).
   Format : clé inchangée (v2). Champs facultatifs : ver (niveau de schéma), rev (n° d'écriture : repère une fenêtre plus ancienne), ts (date), trav (voyage en cours : il reprend en temps réel,
   comme si la page était restée en arrière-plan), xped (expédition dans le brouillard en cours, étape C : reprise par exResume, world/expedition.js ; sa case en vol est dans trav avec ex / u / g), xpend (destination choisie pendant la marche vers la lisière ; facultatif, pour reprendre cette approche), sid (identifiant de la partie : même sid = même partie, pour comparer des copies). Absents d'une ancienne sauvegarde = valeurs par défaut (normSave). Tout nouveau champ de P ou de l'état doit avoir sa valeur par défaut dans normSave.
   Étape I1 (ver 3 inchangé : champs facultatifs, une ancienne partie se charge telle quelle) : P.res = réserve de ressources {id : quantité} (resNorm : ressources connues, entiers ≥ 1) ; P.mt[id] = {xp, sp?, st?} (metNorm : spécialisation connue,
   état = nombres seulement). Les ressources d'une partie plus ancienne qui sont encore des lignes du sac ou du butin en attente passent dans la réserve au chargement (resSplit) ; la partie réécrite ensuite est au nouveau format.
   Autour de ce fichier : game/save-io.js (export / import en texte, remplacement sûr) · game/save-cloud.js (copie en ligne OPTIONNELLE) · ui/save-ui.js (fenêtre 💾). Tous passent par svPack (état → texte), svParse / normSave (texte → état) et sGet / sPut (stockage local) :
   c'est la seule porte d'entrée et de sortie de l'état du joueur, ce qui permettra de la brancher plus tard sur un serveur sans toucher au reste du jeu. */
const KEY='morvane_save_v2',KEYC=KEY+'_copie',KEYB=KEY+'_secours',KEYB2=KEY+'_secours2',KEYBS=[KEYB,KEYB2],KEYX=KEY+'_illisible',KEYT=KEY+'_tmp';
const SAVE_VER=3,COPY_MS=600000;
/* État de la sauvegarde pour cette page : rev = dernière révision lue ou écrite ; ok/err = résultat de la dernière tentative ; lock = écriture suspendue (voir SVL) ; copyAt = dernière copie de sécurité ; ack = contenu exact d'une ancienne partie déjà mise à l'abri par « nouvelle partie » : la première écriture a le droit de la remplacer. */
const SV={rev:0,at:0,ok:1,err:'',lock:'',copyAt:0,ack:''};

/* ---- Stockage : jamais d'exception, et on distingue « clé absente » (v:null) de « stockage en panne » (ok:0) ---- */
const errTxt=e=>String((e&&e.name)||'Erreur')+(e&&e.message?' ('+String(e.message).slice(0,70)+')':'');
const sGet=k=>{try{return{ok:1,v:localStorage.getItem(k)}}catch(e){return{ok:0,e:errTxt(e)}}};
const sSet=(k,v)=>{try{localStorage.setItem(k,v);return{ok:1}}catch(e){return{ok:0,e:errTxt(e)}}};
const sPut=(k,v)=>{const r=sSet(k,v);if(!r.ok)return r;const g=sGet(k);return g.ok&&g.v===v?r:{ok:0,e:g.ok?'relecture différente de l\'écriture':g.e}}; /* écriture relue : réussie seulement si la valeur relue est identique */
const sDel=k=>{try{localStorage.removeItem(k)}catch(e){}};

/* ---- Validation : coreOk = une partie reconnaissable (sinon rien à réparer) ; numBad = valeurs chiffrées abîmées (réparables par normSave, sur demande du joueur) ; okSave = les deux ---- */
const coreOk=d=>!!d&&typeof d=='object'&&!!d.P&&typeof d.P=='object'&&typeof d.P.n=='string'&&Object.prototype.hasOwnProperty.call(CL,d.P.cls);
const numBad=d=>{const b=['lv','xp','hp','hpm'].filter(k=>!Number.isFinite(d.P[k])).map(k=>'P.'+k);if(Object.prototype.hasOwnProperty.call(d.P,'ecu')&&(!Number.isInteger(d.P.ecu)||d.P.ecu<0||d.P.ecu>ECU_MAX))b.push('P.ecu');if(!(Number.isInteger(d.px)&&Number.isInteger(d.py)&&d.px>=0&&d.py>=0&&d.px<N&&d.py<N))b.push('position');return b};
const okSave=d=>coreOk(d)&&!numBad(d).length;
/* Lecture d'une clé avec un verdict précis : none (absente = première ouverture) · ok · fix (valeurs abîmées, réparable) · bad (illisible) · future (écrite par une version plus récente) · err (le stockage ne répond pas). */
/* Verdict sur un TEXTE de sauvegarde (même résultat que svRead, sans passer par le stockage : sert aussi à l'import et à la copie en ligne). */
function svParse(v){let d;try{d=JSON.parse(v)}catch(e){return{st:'bad',raw:v,why:'texte tronqué ou abîmé'}}
if(d&&typeof d=='object'&&d.ver>SAVE_VER)return{st:'future',raw:v,d,why:'version '+d.ver};
if(!coreOk(d))return{st:'bad',raw:v,why:'structure inconnue'};const b=numBad(d);return b.length?{st:'fix',raw:v,d,why:b.join(', ')}:{st:'ok',raw:v,d}}
function svRead(k){const g=sGet(k);if(!g.ok)return{st:'err',why:g.e};if(g.v===null)return{st:'none'};return svParse(g.v)}
/* Identifiant de partie : aléatoire, créé à la nouvelle partie, conservé par la sauvegarde. N'utilise pas Math.random quand crypto existe (le hasard du jeu n'est pas perturbé). */
const svNewId=()=>{let r='';try{const a=new Uint32Array(2);crypto.getRandomValues(a);r=a[0].toString(36)+a[1].toString(36)}catch(e){r=Math.random().toString(36).slice(2)}return(r+Date.now().toString(36)).replace(/[^a-z0-9]/g,'').slice(0,20).padEnd(8,'0')};
const svDate=ts=>{const d=new Date(ts);return isNaN(d)?'':p2(d.getDate())+'/'+p2(d.getMonth()+1)+' '+p2(d.getHours())+':'+p2(d.getMinutes())};
const sinfo=d=>d.P.n+' · niveau '+(Number.isFinite(d.P.lv)?d.P.lv:'?')+' · jour '+(Math.floor((21600+(+d.t||0))/86400)+1)+(d.ts&&svDate(d.ts)?' · 💾 '+svDate(d.ts):'');
const adv=d=>(+d.P.lv||0)*1e7+(+d.t||0); /* « avancement » : sert seulement à repérer une copie plus avancée que la partie en cours */
const escH=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function savedInfo(){const m=svRead(KEY);return m.st=='ok'?sinfo(m.d):''}

/* ---- Voyage en cours : sauvegardé tel quel (t0 = date réelle du début de la case), revérifié au chargement ; au moindre doute → null = on repart de la dernière case atteinte ---- */
const travPack=()=>trav?{x:trav.x,y:trav.y,q:trav.q,t0:trav.t0,dur:trav.dur,tot:trav.tot,done:trav.done,dest:trav.dest,re:trav.re?1:0,...(trav.ex?{ex:1,u:trav.u?1:0,g:trav.g!=null?trav.g:null}:{})}:null;
function travNorm(v){try{if(!v||typeof v!='object')return null;const inMap=c=>Array.isArray(c)&&c.length==2&&Number.isInteger(c[0])&&Number.isInteger(c[1])&&c[0]>=0&&c[1]>=0&&c[0]<N&&c[1]<N,cell=c=>inMap(c)&&pass(c[0],c[1]);
if(!cell([v.x,v.y])||!(v.ex?inMap(v.dest):cell(v.dest))||!Array.isArray(v.q)||v.q.length>N*N||!v.q.every(cell))return null;   /* la cible d'une expédition peut être une case encore inconnue (de l'eau, peut-être) : elle doit seulement être sur la carte */
if(!['t0','dur','tot','done'].every(k=>Number.isFinite(v[k]))||v.dur<=0||v.dur>(v.ex?Math.max(TRAVEL_OLD_S,EXP.real,EXP.game):TRAVEL_OLD_S)*1000||v.done<0||v.tot<=0||v.done>v.tot)return null;
if(v.ex&&(v.q.length||!(v.u===0||v.u===1)||!(v.g===null||Number.isFinite(v.g)&&v.g>=0&&v.g<=3600)||v.u===1&&!(v.g>0)))return null;   /* case d'expédition (étape C) : une seule case, u = case inconnue (alors g > 0 secondes de jeu) */
return{x:v.x,y:v.y,q:v.q.map(c=>[c[0],c[1]]),t0:Math.min(v.t0,Date.now()),dur:v.dur,tot:v.tot,done:v.done,dest:[v.dest[0],v.dest[1]],re:!!v.re,...(v.ex?{ex:1,u:v.u,g:v.g}:{})}}catch(e){return null}}

/* Étape A : un voyage enregistré avec les cases de l'ancienne durée (60 s) reprend à la vitesse actuelle : même trajet, durées recalculées ; la case en cours repart de zéro (le temps de jeu déjà crédité ne change pas).
   Étape B : un voyage classique ne sort jamais du terrain découvert (l'étape A laissait traverser le brouillard) : il est coupé avant la première case inconnue ; si la case en cours est inconnue, il est abandonné.
   Appelée par loadGame, une fois px et py posés. */
function travFit(v){if(!v||v.ex)return v;const unk=c=>!instant&&!seen.has(c[0]+','+c[1]);   /* mode test ⚡ : le brouillard se traverse comme avant */
if(unk([v.x,v.y]))return null;
let q=v.q;const cut=q.findIndex(unk);if(cut>=0)q=q.slice(0,cut);
const legacy=v.dur>TRAVEL_S*1000;if(!legacy&&cut<0)return v;
const dest=q.length?q[q.length-1]:[v.x,v.y];let a=px,b=py,sum=0,c0=1;[[v.x,v.y],...q].forEach(([u,w],i)=>{const s=sc(a,b,u,w);if(!i)c0=s;sum+=s;a=u;b=w});
if(legacy)return{x:v.x,y:v.y,q,t0:Date.now(),dur:TRAVEL_S*1000*c0,tot:sum*TRAVEL_S*1000,done:0,dest,re:v.re};
return{...v,q,dest,tot:v.done+v.dur+(sum-c0)*TRAVEL_S*1000}}

/* ---- Écriture ---- */
function svPack(){const eq={};for(const k in P.eq)if(P.eq[k])eq[k]=P.eq[k].id;
const o={ver:SAVE_VER,rev:SV.rev+1,ts:Date.now(),sid:SID||(SID=svNewId()),P:{...P,eq:undefined},eq,inv,px,py,t,seen:[...seen],srch:[...srch],vis,gath,done,stk,pdone:[...pdone],pknow:[...pknow],expl,camped:[...camped],QS,QM:[...QM],QV:[...QV],DS};
const tv=travPack();if(tv)o.trav=tv;const xv=xpedPack();if(xv)o.xped=xv;const xp=xpendPack();if(xp)o.xpend=xp;return JSON.stringify(o)}
/* Textes des écritures suspendues : [court (bandeau), long (fenêtre de détails)]. */
const SVL={future:['Une version plus récente du jeu a enregistré cette partie : recharge la page.','Une version plus récente du jeu a enregistré cette partie. Pour ne rien écraser, cette page n\'enregistre plus. Recharge la page (ou vide le cache du navigateur) pour obtenir la dernière version.'],
autre:['Une autre fenêtre a enregistré cette partie plus récemment : recharge la page.','Une autre fenêtre (ou un autre onglet) a enregistré cette partie plus récemment que celle-ci. Pour ne rien écraser, cette page n\'enregistre plus. Recharge la page pour retrouver la dernière sauvegarde.'],
lecture:['Partie jouée sans sauvegarde : la mémoire de l\'appareil ne répond pas.','La mémoire de l\'appareil ne répond pas : cette partie n\'est pas enregistrée, et ta sauvegarde existante n\'est pas touchée. Recharge la page pour réessayer.']};
function svBanner(){const e=$('svw');if(!e)return;const m=SV.lock?SVL[SV.lock][0]:SV.ok?'':'Sauvegarde impossible : ta progression n\'est pas enregistrée.';e.textContent=m?'⚠️ '+m+' Touche pour les détails.':'';e.hidden=!m}
function svFail(m){const first=SV.ok;SV.ok=0;SV.err=m;svBanner();if(first)log('⚠️ Sauvegarde impossible : '+m.slice(0,90));try{console.warn('[sauvegarde] '+m)}catch(e){}return 0}
function svLock(c){SV.lock=c;SV.ok=0;SV.err=SVL[c][1];svBanner();log('⚠️ '+SVL[c][0]);return 0}
function svOk(rev){SV.rev=rev;SV.at=Date.now();if(!SV.ok){SV.ok=1;SV.err='';svBanner();log('💾 Sauvegarde rétablie : ta progression est de nouveau enregistrée.')}}
const svTxt=()=>SV.lock?'⚠️ suspendue':!SV.ok?'⚠️ échec':SV.at?'✅ '+svDate(SV.at).slice(-5):'—';
/* Renvoie 1 si la partie est bien enregistrée, 0 sinon (jamais d'exception). */
function saveGame(force){if(!P||(C&&!force)||SV.lock)return 0;
try{const raw=svPack(),d=JSON.parse(raw);
if(!okSave(d))return svFail('données incohérentes ('+(coreOk(d)?numBad(d).join(', '):'structure')+') : la dernière sauvegarde valide est conservée');
const cur=sGet(KEY);if(!cur.ok)return svFail('lecture impossible avant écriture : '+cur.e);
if(cur.v!==null&&cur.v!==SV.ack){let s=null;try{s=JSON.parse(cur.v)}catch(e){}
if(s&&typeof s=='object'&&s.ver>SAVE_VER)return svLock('future');
if(coreOk(s)&&(+s.rev||0)>SV.rev)return svLock('autre');
if(okSave(s)){if(Date.now()-SV.copyAt>COPY_MS&&sPut(KEYC,cur.v).ok)SV.copyAt=Date.now()}
else{const x=sGet(KEYX);if(!x.ok||(x.v!==cur.v&&!sPut(KEYX,cur.v).ok))return svFail('copie de la sauvegarde illisible impossible : rien n\'est remplacé')}}
const w=sPut(KEY,raw);if(!w.ok)return svFail(w.e);SV.ack='';svOk(d.rev);try{cldNote()}catch(x){}return 1}catch(e){return svFail('erreur interne ('+errTxt(e)+')')}}
/* Quand la page passe en arrière-plan ou se ferme : on enregistre ce qui a changé depuis (changements faits dans une fenêtre de dialogue, etc.). */
function svFlush(){if(P)saveGame();try{cldFlush()}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden')svFlush()});addEventListener('pagehide',svFlush);

/* ---- Chargement ---- */
function normSave(d){const c=CL[d.P.cls],num=(v,f)=>Number.isFinite(v)?v:f,obj=v=>v&&typeof v=='object'&&!Array.isArray(v)?v:{},arr=v=>Array.isArray(v)?v:[],p={...d.P};
p.lv=Number.isFinite(p.lv)?Math.max(1,Math.floor(p.lv)):1;p.xp=Number.isFinite(p.xp)?Math.max(0,p.xp):0;p.pity=num(p.pity,0);p.bn=obj(p.bn);p.tips=obj(p.tips);p.mt=metNorm(p.mt);p.res=resNorm(p.res);p.stash=resSplit(arr(p.stash).filter(r=>Array.isArray(r)&&typeof r[0]=='string'&&Number.isFinite(r[2])&&r[2]>0).map(rowFix),p.res);p.eq={};
p.spec=typeof p.spec=='string'&&HERO_SPECS[p.spec]&&HERO_SPECS[p.spec].cls==p.cls?p.spec:null;
const oldLearned=p.learned&&typeof p.learned=='object'?p.learned:{};p.learned={};const s=heroSpecById(p.spec);if(s)for(const a of s.abilities)if(oldLearned[a.id]==1)p.learned[a.id]=1;
p.ecu=ecuNorm(p.ecu);const oldShop=obj(p.shop);p.shop={};
ECONOMIE.marchand.forEach(s=>{const q=oldShop[s.id];p.shop[s.id]=Number.isInteger(q)&&q>=0?Math.min(q,s.q):s.q});
const oldContracts=obj(p.contracts);p.contracts={};
ECONOMIE.commandes.forEach(c=>{const n=oldContracts[c.id];p.contracts[c.id]=Number.isInteger(n)&&n>=0?Math.min(1,n):0});
const oldRewards=obj(p.ecuRewards);p.ecuRewards={};
Object.keys(ECONOMIE.recompenses).forEach(id=>{if(oldRewards[id]===1)p.ecuRewards[id]=1});
p.recoveryUsed=p.recoveryUsed===1?1:0;p.recoveryPending=p.recoveryUsed?0:(p.recoveryPending===1?1:0);
const de=obj(d.eq);for(const k in de){const it=typeof de[k]=='string'?IT(de[k]):null;if(it&&!p.eq[it.slot])p.eq[it.slot]=it}
/* Migration / fiabilité : les caractéristiques enregistrées (P.f, P.d, P.a, P.hpm, P.pmb, P.mpm) peuvent être périmées (anciennes données d'objets, ancienne formule). On ne les relit jamais : elles sont recalculées depuis la classe, le niveau et les objets réellement équipés. */
p.mp=num(p.mp,c.mp);recalc(p);
/* Étape E : une partie sans marqueur tips.intro date d'avant le tutoriel ; si elle a déjà avancé (quête, expédition, carte explorée), elle ne revoit pas le conseil d'expédition. Les parties lancées depuis l'étape E portent tips.intro dès csStart, quêtes ou pas : elles le verront. */
if(!p.tips.intro){p.tips.intro=1;if(d.xped||Object.keys(obj(d.QS)).length||arr(d.seen).length>21)p.tips.exp=1}
if(!d.P.tips){if(Object.keys(obj(d.QS)).length)p.tips.start=1;if(Object.keys(p.eq).length||arr(d.inv).some(r=>Array.isArray(r)&&r[4]))p.tips.eq=1}
const ok=pass(d.px,d.py);
return{p,inv:resSplit(arr(d.inv).filter(r=>Array.isArray(r)&&typeof r[0]=='string'&&Number.isFinite(r[2])&&r[2]>0).map(rowFix),p.res),px:ok?d.px:START[0],py:ok?d.py:START[1],t:num(d.t,0),seen:new Set(arr(d.seen)),srch:new Set(arr(d.srch)),vis:obj(d.vis),gath:num(d.gath,0),done:obj(d.done),stk:num(d.stk,0),pdone:new Set(arr(d.pdone)),pknow:new Set(arr(d.pknow).filter(k=>typeof k=='string')),expl:obj(d.expl),camped:new Set(arr(d.camped)),QS:obj(d.QS),QM:new Set(arr(d.QM).length?d.QM:['aldric']),QV:new Set(arr(d.QV)),DS:obj(d.DS),trav:travNorm(d.trav),xped:xpedNorm(d.xped),xpend:xpendNorm(d.xpend),sid:typeof d.sid=='string'&&/^[a-z0-9]{8,32}$/.test(d.sid)?d.sid:svNewId()}}
function saveNote(s){$('ldn').textContent=s;$('ldn').className=/^⚠/.test(s)?'warn':'';$('ldn').style.display='block'}
/* from = résultat de svRead (sinon la partie en cours) ; msg = message du journal. Ne change RIEN tant que la partie n'est pas entièrement lue. */
function loadGame(from,msg){const s=from||svRead(KEY);
if(s.st!='ok'&&s.st!='fix')return saveNote(s.st=='none'?'⚠️ Aucune sauvegarde à charger.':'⚠️ Cette sauvegarde ne peut pas être chargée ('+(s.why||s.st)+'). Rien n\'est effacé.');
let S;try{S=normSave(s.d)}catch(e){return saveNote('⚠️ Cette sauvegarde est incomplète et n\'a pas pu être chargée ('+errTxt(e)+'). Rien n\'est effacé.')}
P=S.p;inv=S.inv;px=S.px;py=S.py;vx=px;vy=py;t=S.t;seen=S.seen;srch=S.srch;vis=S.vis;gath=S.gath;done=S.done;stk=S.stk;pdone=S.pdone;pknow=S.pknow;expl=S.expl;camped=S.camped;QS=S.QS;QM=S.QM;QV=S.QV;DS=S.DS;SID=S.sid;lastB=map[py][px];trav=travFit(S.trav);rtRes=null;xped=xpedFit(S.xped);xpend=S.xpend;trvWx='';dscReset();
SV.rev=Math.max(SV.rev,+s.d.rev||0);
amb();$('cs').style.display='none';fit();$('tv').style.display=trav?'flex':'none';hud();draw();
log((msg||'Partie chargée. Bon retour à Morvane.')+(xped?(xped.en?' Une rencontre te barre la route !':' Ton expédition continue.'):trav?' Tu reprends ta route.':xpend?' Tu reprends ton approche vers la lisière.':''));if(trav&&instant)while(trav)arrive();if(!trav&&!xped&&xpend)exPendingResume();if(xped)exResume(Math.max(0,Date.now()-(+s.d.ts||Date.now())));return 1}

/* ---- Nouvelle partie, copies, écran de départ ---- */
/* Nouvelle partie : l'ancienne est d'abord mise à l'abri (écritures relues). Si c'est impossible, la nouvelle partie n'est PAS lancée. Renvoie 1 si on peut continuer. */
function backupSave(say=w=>saveNote('⚠️ Nouvelle partie annulée : impossible de mettre ta partie à l\'abri ('+w+'). Rien n\'est effacé.')){const m=svRead(KEY);if(m.st=='none')return 1;
if(m.st=='err'){svLock('lecture');return 1}
const no=w=>(say(w),0);
if(m.st=='bad'){const x=sGet(KEYX);return !x.ok?no(x.e):x.v===m.raw||sPut(KEYX,m.raw).ok?(SV.ack=m.raw,1):no('copie de la sauvegarde illisible')}
const b=sGet(KEYB);if(!b.ok)return no(b.e);
if(b.v!==m.raw){if(b.v!==null){const r=sPut(KEYB2,b.v);if(!r.ok)return no(r.e)}const r=sPut(KEYB,m.raw);if(!r.ok)return no(r.e)}
SV.ack=m.raw;SV.rev=Math.max(SV.rev,+(m.d&&m.d.rev)||0);return 1}
/* Reprend la copie k à la place de la partie en cours, qui prend sa place (ou, si elle est illisible, va dans KEYX) : rien n'est perdu (étapes relues ; KEYT garde la partie en cours pendant l'échange). */
function swapIn(k){const s=svRead(k),a=sGet(KEY),am=a.ok&&a.v!==null?svRead(KEY):null,no=w=>(saveNote('⚠️ '+w+' Rien n\'est modifié.'),0);
if(s.st!='ok')return no('Cette copie n\'est plus lisible.');if(!a.ok)return no('La mémoire de l\'appareil ne répond pas ('+a.e+').');
if(a.v!==null&&!sPut(KEYT,a.v).ok)return no('Impossible de garder ta partie actuelle à l\'abri.');
const w=sPut(KEY,s.raw);if(!w.ok)return no('Reprise impossible ('+w.e+').');
if(a.v!==null)sPut(am&&am.st=='ok'?k:KEYX,a.v);sDel(KEYT);SV.rev=Math.max(SV.rev,+s.d.rev||0);return 1}
const csRestore=k=>{if(swapIn(k))loadGame(null,'↩️ Partie reprise. La partie que tu quittes est gardée à part.')};
function fixLoad(){const m=svRead(KEY);if(m.st!='fix')return csBoot();
if(!sPut(KEYX,m.raw).ok)return saveNote('⚠️ Réparation annulée : impossible de garder une copie de la sauvegarde abîmée. Rien n\'est modifié.');
loadGame(m,'🛠️ Sauvegarde réparée : '+m.why+' remis à une valeur par défaut, le reste est conservé (copie de l\'original gardée à part).')}
/* Avertissement à confirmer avant une nouvelle partie ('' = rien d'existant : première ouverture). */
function csGuard(){const m=svRead(KEY);
if(m.st=='ok'||m.st=='fix')return '⚠️ Ta partie en cours ('+sinfo(m.d)+') sera mise de côté. Touche encore pour recommencer.';
if(m.st=='bad'||m.st=='future')return '⚠️ Une sauvegarde existe mais cette version ne peut pas la lire : elle sera mise de côté (copie conservée). Touche encore pour recommencer.';
if(m.st=='err')return '⚠️ La mémoire de l\'appareil ne répond pas : cette partie ne sera PAS sauvegardée (et rien d\'existant n\'est écrasé). Touche encore pour jouer quand même.';return ''}
/* Écran de départ d'après l'état réel du stockage. */
function csBoot(){const ld=$('ld'),x=$('svx');ld.style.display='none';$('ldn').style.display='none';x.innerHTML='';
const add=(h,sub,f)=>{const b=document.createElement('button'),e=document.createElement('b'),s=document.createElement('span');b.className='cls';e.textContent=h;s.textContent=sub;b.appendChild(e);b.appendChild(s);b.onclick=f;x.appendChild(b)};
const m=svRead(KEY),cl=csCloud(m),cp=svRead(KEYC),bk=KEYBS.map(k=>[k,svRead(k)]).filter(a=>a[1].st=='ok'),dup=bk.some(a=>a[1].raw===cp.raw),better=cp.st=='ok'&&!dup&&(m.st!='ok'||adv(cp.d)>adv(m.d)); /* la copie de sécurité n'est proposée que si elle diffère des parties mises de côté */
if(m.st=='ok'){ld.style.display='flex';$('ldi').textContent=sinfo(m.d);saveNote(better?'⚠️ Une copie de sécurité est plus avancée que ta partie en cours : si celle-ci a été remplacée par erreur, tu peux reprendre la copie ci-dessous.':'Choisir une classe commence une nouvelle partie : la tienne sera mise de côté, après confirmation.')}
else if(m.st=='fix'){saveNote('⚠️ Ta sauvegarde est abîmée sur quelques valeurs ('+m.why+'). Tu peux la réparer : le reste (sac, quêtes, carte…) est conservé et une copie de l\'original est gardée à part.');add('🛠️ Réparer et continuer',sinfo(m.d),fixLoad)}
else if(m.st=='bad'){const k=sGet(KEYX),ok=k.ok&&(k.v===m.raw||sPut(KEYX,m.raw).ok);saveNote('⚠️ Ta sauvegarde est illisible ('+m.why+'). '+(ok?'Une copie est conservée à part, rien n\'est effacé.':'Rien n\'est effacé, mais la copie à part n\'a pas pu être faite.')+(better||bk.length?' Tu peux reprendre une copie ci-dessous.':'')+' Tu peux aussi commencer une nouvelle partie.')}
else if(m.st=='future'){saveNote('⚠️ Cette sauvegarde vient d\'une version plus récente du jeu ('+m.why+'). Recharge la page (ou vide le cache) pour obtenir la dernière version. Rien n\'est modifié.');add('🔄 Recharger la page','Pour obtenir la dernière version du jeu',()=>location.reload())}
else if(m.st=='err'){saveNote('⚠️ Impossible de lire la mémoire de l\'appareil ('+m.why+'). Ta sauvegarde n\'est peut-être pas perdue : ne lance pas de nouvelle partie tout de suite.');add('🔄 Réessayer','Relire la sauvegarde',csBoot)}
else if(better||bk.length||cl.length)saveNote('Aucune partie en cours n\'a été trouvée, mais des copies existent : tu peux en reprendre une ci-dessous.');
x.className=better||cl.length||(m.st!='ok'&&(m.st!='none'||bk.length))?'main':'';  /* boutons d'action principale : affichés avant les classes */
if(better)add('⏪ Copie de sécurité',sinfo(cp.d),()=>csRestore(KEYC));
cl.forEach(a=>add(...a))}
/* Redessine l'écran de départ s'il est affiché (appelé quand la copie en ligne a répondu). */
function csRefresh(){try{if($('cs').style.display!='none')csBoot()}catch(e){}}
/* Fenêtre de détails du bandeau d'alerte. */
function svDetails(){const why=SV.lock?SVL[SV.lock][1]:'Ton appareil ou ton navigateur refuse l\'écriture, ou les données du jeu sont incohérentes. Ta dernière sauvegarde valide n\'est pas touchée.';
zshow('💾 Sauvegarde','<p class="bad">'+escH(why)+'</p><p>Dernière sauvegarde réussie : '+(SV.at?svDate(SV.at):'aucune depuis l\'ouverture du jeu')+'.</p><p>Détail technique : '+escH(SV.err||SV.lock)+'</p>',
SV.lock?[['📤 Exporter ma partie (texte)',()=>{zclose();sio()}],['Fermer',zclose]]:[['🔁 Réessayer',()=>{zclose();log(saveGame()?'💾 Sauvegarde réussie.':'⚠️ Toujours impossible : '+SV.err.slice(0,70))}],['📤 Exporter ma partie (texte)',()=>{zclose();sio()}],['Fermer',zclose]])}
$('ld').onclick=()=>loadGame();$('svw').onclick=svDetails;csBoot();cldBoot();
