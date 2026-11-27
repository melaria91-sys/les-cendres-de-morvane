/* Copie en ligne OPTIONNELLE de la sauvegarde (capacité « db » des artefacts Claude publiés). Elle s’ajoute à la sauvegarde locale et ne la remplace jamais : sans elle, le jeu fonctionne pareil.
   Dépendances (détail dans docs/SAUVEGARDES.md) : artefact PUBLIÉ · compte Claude connecté · capacités db + user déclarées à la publication · une appli qui les fournit.
   La documentation d’Anthropic ne cite le stockage persistant que pour Claude web et bureau : sur iPhone rien n’est garanti, c’est le bouton « Activer (test inclus) » qui le vérifie sur l’appareil.
   Données (privées au joueur) : data/users/<identifiant>/morvane_cur = copie actuelle · morvane_prev = copie mise de côté. Document = { fmt:1, sum (crc), rev, ts, sid, raw (la sauvegarde exacte de svPack) }.
   Règles (chacune est vérifiée par tests/save-io.test.js) :
   · désactivée par défaut : c’est le joueur qui l’active, après un test d’écriture et de relecture ;
   · jamais d’écriture « à l’aveugle » : l’existant est relu avant chaque envoi. Une copie en ligne d’une AUTRE partie (sid différent) est mise de côté dans morvane_prev avant d’être remplacée ;
     une copie plus avancée de la MÊME partie (autre appareil, ancienne copie rechargée) suspend l’envoi jusqu’au choix du joueur ;
   · toute écriture est relue et comparée ; un échec n’interrompt jamais le jeu ni la sauvegarde locale (états séparés) ;
   · jamais de chargement automatique : reprendre la copie en ligne est toujours un choix du joueur (écran de départ ou fenêtre 💾) ;
   · au plus un envoi toutes les 30 s, et seulement si le contenu a changé (la capacité demande des écritures rares, une à la fois par document).
   Ce fichier se charge avant save.js : il n’utilise ses fonctions (svParse, svRead, sinfo, sGet…) qu’à l’exécution. */
const CLK='morvane_cloud',CLD_MS=30000,CLD_RETRY=120000;
/* av : capacité disponible · on : activée par le joueur · st : '' | 'ok' | 'err' | 'pause' | 'off' · cur / prev : copies lues · known : somme de la copie lue ou écrite en dernier (undefined = jamais lue)
   last : contenu (sans rev ni ts) du dernier envoi réussi · dirty : un envoi est à faire · q : file d’attente (une opération en ligne à la fois) */
const CLD={av:0,on:0,st:'',err:'',why:'',at:0,cur:null,prev:null,known:undefined,last:'',dirty:0,tm:0,q:Promise.resolve(),probed:0,warned:0,failed:0};
const cldErr=e=>{const c=e&&e.code;return({resource_exhausted:'trop de requêtes, réessai plus tard',quota_exceeded:'espace de stockage plein',unavailable:'service momentanément indisponible',revoked:'accès retiré',not_granted:'non autorisé dans cette vue',capability_disabled:'non pris en charge ici',capability_removed:'non pris en charge ici',invalid_argument:'refusé par le service'})[c]||(c?String(c):errTxt(e))};
const cldRun=f=>{const p=CLD.q.then(f);CLD.q=p.catch(()=>{});return p}; /* sérialise : jamais deux opérations en ligne en même temps */
/* → {db, uid} ou {why}. Ne lève jamais d’exception. Une vue sans capacités (aperçu dans la conversation, fichier ouvert seul) donne {why}. */
async function cldApi(){try{const c=window.claude;if(!c||typeof c.use!='function')return{why:'Cette vue ne fournit pas les capacités des artefacts publiés (aperçu dans la conversation, fichier ouvert seul, ou appli trop ancienne).'};
const db=await c.use('db');if(!db)return{why:'Le stockage en ligne (db) n’est pas disponible dans cette vue.'};
const us=await c.use('user'),uid=us&&typeof us.id=='function'?await us.id():null;
if(!uid||!/^[A-Za-z0-9_.~:@+-]{1,150}$/.test(uid))return{why:'Aucun compte identifié : ouvre l’artefact connecté à Claude.'};
return{db,uid}}catch(e){return{why:'Erreur : '+errTxt(e)}}}
const cldDoc=(a,n)=>a.db.doc('data/users/'+a.uid+'/'+n);
/* Un document en ligne → copie vérifiée {raw,d,sum,rev,ts,sid,info,data} ou {bad, future?, data} (jamais d’exception) */
function cldVet(o){try{if(o&&o.fmt>1)return{bad:'format plus récent',future:1,data:o};
if(!o||o.fmt!==1||typeof o.raw!='string'||typeof o.sum!='string')return{bad:'format inconnu',data:o};
if(sxSum(o.raw)!==o.sum)return{bad:'contrôle d’intégrité différent',data:o};
const s=svParse(o.raw);if(s.st=='future')return{bad:'version plus récente du jeu',future:1,data:o};if(s.st!='ok'&&s.st!='fix')return{bad:'illisible',data:o};
return{raw:o.raw,d:s.d,sum:o.sum,rev:+s.d.rev||0,ts:+s.d.ts||0,sid:s.d.sid||'',info:sinfo(s.d),data:o}}catch(e){return{bad:'illisible',data:o}}}
async function cldGet(a,n){try{const s=await cldDoc(a,n).get();return{ok:1,snap:s.exists?cldVet(s.data()):null}}catch(e){return{ok:0,e:cldErr(e)}}}
/* Écriture relue : réussie seulement si le document relu a la même somme que ce qu’on a écrit */
async function cldSet(a,n,data){try{await cldDoc(a,n).set(data);const g=await cldGet(a,n);return g.ok&&g.snap&&!g.snap.bad&&g.snap.sum===data.sum?{ok:1}:{ok:0,e:g.ok?'relecture différente de l’écriture':g.e}}catch(e){return{ok:0,e:cldErr(e)}}}
/* Lit les deux copies (lecture seule). → a (api) ou null */
async function cldRead(){const a=await cldApi();if(a.why){CLD.av=0;CLD.why=a.why;CLD.st='off';return null}
CLD.av=1;CLD.why='';const c=await cldGet(a,'morvane_cur');if(!c.ok){CLD.st='err';CLD.err=c.e;return null}
const p=await cldGet(a,'morvane_prev');if(!p.ok){CLD.st='err';CLD.err=p.e;return null}
CLD.cur=c.snap;CLD.prev=p.snap;CLD.known=c.snap&&!c.snap.bad?c.snap.sum:null;CLD.probed=1;if(CLD.st=='off'||CLD.st=='err')CLD.st='';return a}
function cldOk(){CLD.st='ok';CLD.err='';CLD.at=Date.now();CLD.failed=0}
function cldFail(e){CLD.st='err';CLD.err=String(e).slice(0,80);CLD.dirty=1;if(!CLD.failed){CLD.failed=1;log('⚠️ Copie en ligne impossible : '+CLD.err+'. Ta sauvegarde sur l’appareil n’est pas touchée.')}try{console.warn('[copie en ligne] '+CLD.err)}catch(x){}cldSched(CLD_RETRY)}
function cldPause(cs){CLD.st='pause';CLD.err='copie en ligne plus récente';CLD.cur=cs;if(!CLD.warned){CLD.warned=1;log('⚠️ Copie en ligne en pause : une version plus récente de cette partie existe en ligne. Touche 💾 pour choisir.')}}
/* Un envoi (dans la file). force = le joueur a choisi de garder CETTE partie : la copie en ligne est mise de côté (prev) puis remplacée. */
async function cldDoPush(force){if(!CLD.on||SV.lock)return;const m=svRead(KEY);if(m.st!='ok')return; /* on ne reflète que ce qui est enregistré ET relu en local */
const a=await cldApi();if(a.why){CLD.av=0;CLD.why=a.why;CLD.st='off';return}
const body=m.raw.slice(m.raw.indexOf('"P":')); /* contenu sans ver / rev / ts / sid : inchangé = rien à envoyer */
if(!force&&body===CLD.last&&CLD.st=='ok')return;
const c=await cldGet(a,'morvane_cur');if(!c.ok)return cldFail(c.e);
const cs=c.snap,sum=sxSum(m.raw),sid=m.d.sid||SID,rv=+m.d.rev||0;
if(cs&&cs.future){CLD.st='pause';CLD.err=cs.bad;CLD.cur=cs;return} /* écrite par une version plus récente : on n’y touche pas */
if(cs&&!cs.bad&&cs.sum===sum){CLD.last=body;CLD.known=sum;CLD.cur=cs;return cldOk()}
let rot=0;
if(cs&&!cs.bad){if(cs.sid===sid){if(!force&&(cs.rev>rv||(CLD.known!==undefined&&cs.sum!==CLD.known)))return cldPause(cs);rot=force?1:0}else rot=1}
if(rot){const r=await cldSet(a,'morvane_prev',cs.data);if(!r.ok)return cldFail('impossible de garder l’ancienne copie en ligne ('+r.e+')');CLD.prev=cldVet(cs.data)}
const doc={fmt:1,sum,rev:rv,ts:+m.d.ts||Date.now(),sid,raw:m.raw};
if(JSON.stringify(doc).length>200000)return cldFail('sauvegarde trop volumineuse pour la copie en ligne'); /* limite d’un document : 256 Kio */
const w=await cldSet(a,'morvane_cur',doc);if(!w.ok)return cldFail(w.e);
CLD.last=body;CLD.known=sum;CLD.cur=cldVet(doc);CLD.warned=0;cldOk()}
/* Planification : appelée après chaque sauvegarde locale réussie (saveGame). Regroupe les changements : au plus un envoi par CLD_MS. */
function cldSched(ms){if(CLD.tm||!CLD.on)return;CLD.tm=setTimeout(()=>{CLD.tm=0;if(CLD.dirty&&CLD.on){CLD.dirty=0;cldRun(()=>cldDoPush())}},ms)}
function cldNote(){try{if(CLD.on&&CLD.st!='pause'){CLD.dirty=1;cldSched(CLD_MS)}}catch(e){}}
function cldFlush(){if(!CLD.on||!CLD.dirty||CLD.st=='pause')return;if(CLD.tm){clearTimeout(CLD.tm);CLD.tm=0}CLD.dirty=0;cldRun(()=>cldDoPush())}
/* Test d’écriture / relecture / suppression sur un document jetable : dit si la copie en ligne marche sur CET appareil */
async function cldTry(a){try{const r=cldDoc(a,'morvane_test'),v='t'+Date.now();await r.set({v});const s=await r.get(),ok=s.exists&&s.data().v===v;try{await r.delete()}catch(e){}return ok?{ok:1}:{ok:0,e:'relecture différente de l’écriture'}}catch(e){return{ok:0,e:cldErr(e)}}}
/* Actions du joueur (toutes renvoient une promesse {ok, why?}) */
function cldEnable(){return cldRun(async()=>{const a=await cldApi();if(a.why){CLD.av=0;CLD.why=a.why;CLD.st='off';return{ok:0,why:a.why}}CLD.av=1;
const t=await cldTry(a);if(!t.ok){CLD.st='err';CLD.err=t.e;return{ok:0,why:'Test d’écriture refusé : '+t.e+'.'}}
sSet(CLK,'1');CLD.on=1;CLD.st='';CLD.warned=0;if(!await cldRead())return{ok:0,why:'Lecture impossible : '+(CLD.err||CLD.why)+'.'};
await cldDoPush();return CLD.st=='err'?{ok:0,why:'Envoi impossible : '+CLD.err+'.'}:{ok:1}})}
function cldDisable(){sSet(CLK,'0');CLD.on=0;CLD.dirty=0;CLD.st='';if(CLD.tm){clearTimeout(CLD.tm);CLD.tm=0}}
const cldNow=()=>cldRun(async()=>{CLD.warned=0;await cldDoPush(0)});            /* « Envoyer maintenant » (lit d’abord, ne remplace jamais une copie plus avancée) */
const cldForce=()=>cldRun(async()=>{CLD.st='';CLD.warned=0;await cldDoPush(1)}); /* « Garder cette partie » après une pause */
const cldDetect=()=>cldRun(async()=>{const a=await cldApi();CLD.av=a.why?0:1;CLD.why=a.why||'';if(a.why)CLD.st='off';else if(CLD.st=='off')CLD.st=''});
/* Écran de départ : lecture seule, sans activer l’envoi. Dit toujours ce qu’il a trouvé (ou pourquoi il n’a rien pu faire). */
const cldFind=()=>cldRun(cldRead).then(a=>{csRefresh();if(!a)saveNote('⚠️ Recherche impossible : '+(CLD.err||CLD.why||'copie en ligne indisponible')+'.');else if(!CLD.cur&&!CLD.prev)saveNote('Aucune sauvegarde en ligne trouvée pour ce compte.')});
/* Reprendre une copie en ligne = le même remplacement sûr que l’import (la partie actuelle est d’abord mise de côté). */
function cldRestore(s){const r=sxApply(s.raw,'☁️ Partie reprise depuis la copie en ligne.');if(r.ok){CLD.st='';CLD.warned=0;CLD.known=s.sum}else saveNote('⚠️ '+r.why);return r}
const cldTxt=()=>!CLD.av?'indisponible ici':!CLD.on?'désactivée':CLD.st=='pause'?'⚠️ en pause : une copie en ligne plus récente existe':CLD.st=='err'?'⚠️ échec ('+CLD.err+')':CLD.st=='ok'&&CLD.at?'✅ à jour ('+svDate(CLD.at).slice(-5)+')':'prête, en attente du prochain envoi';
/* Démarrage : lit l’état « activée ? », vérifie la disponibilité (sans rien écrire) et, si activée, lit les copies pour les proposer sur l’écran de départ. */
async function cldBoot(){try{const f=sGet(CLK);CLD.on=f.ok&&f.v=='1'?1:0;
await cldRun(async()=>{const a=await cldApi();CLD.av=a.why?0:1;CLD.why=a.why||'';if(a.why){CLD.st='off';return}if(CLD.on)await cldRead()})}catch(e){}csRefresh()}
/* Boutons de l’écran de départ liés à la copie en ligne (liste de [titre, sous-titre, action]) ; csBoot les affiche. Jamais de chargement sans toucher du joueur ; « Touche encore » si une partie locale valide serait mise de côté. */
function csCloud(m){const L=[];if(!CLD.av)return L;const ok=s=>s&&!s.bad?s:null,c=ok(CLD.cur),p=ok(CLD.prev),mine=m.st=='ok'?m.d:null;
if(!CLD.probed&&!mine)L.push(['☁️ Chercher une sauvegarde en ligne','Si tu avais activé la copie en ligne un jour',cldFind]);
const go=s=>e=>mine?csArm(e,'⚠️ Ta partie actuelle ('+sinfo(mine)+') sera mise de côté. Touche encore pour reprendre.',()=>cldRestore(s)):cldRestore(s);
if(c&&(!mine||(c.sid&&c.sid==mine.sid&&c.rev>(+mine.rev||0))))L.push(['☁️ '+(mine?'Copie en ligne plus récente':'Reprendre la sauvegarde en ligne'),c.info,go(c)]);
if(p&&!mine)L.push(['☁️ Partie précédente en ligne',p.info,go(p)]);
return L}
