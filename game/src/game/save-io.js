/* Export / import d’une sauvegarde en TEXTE : filet de sécurité si la mémoire de l’appareil est vidée ou inaccessible.
   · sxCheck vérifie un texte SANS rien modifier ; sxApply remplace la partie en cours seulement après l’avoir mise à l’abri (copie relue), sinon il refuse.
   · Format (partie « codec », indépendante du jeu et du navigateur : un futur serveur pourra la reprendre telle quelle) :
       MORVANE-SAVE-1:<octets>:<crc32>:<base64>
     octets = taille UTF-8 de la sauvegarde · crc32 = 8 chiffres hexadécimaux · base64 = la sauvegarde JSON exacte (celle de svPack).
   · Le crc détecte un texte coupé ou abîmé ; ce n’est PAS une protection contre la triche (le jeu est local : le joueur peut déjà modifier sa sauvegarde).
   · Un JSON brut (la sauvegarde elle-même, sans en-tête) est aussi accepté à l’import, sans contrôle d’intégrité.
   Tout ce qui dépend du jeu (svParse, normSave, backupSave, loadGame…) est dans save.js et n’est appelé qu’à l’exécution : ce fichier se charge avant lui. */
const SX_TAG='MORVANE-SAVE-1';
const sxBin=s=>unescape(encodeURIComponent(s)),sxStr=b=>decodeURIComponent(escape(b)); /* texte ⇄ octets UTF-8 (chaîne d’octets) ; sans TextEncoder : marche partout, y compris les tests */
const sxCrc=b=>{let c=-1;for(let i=0;i<b.length;i++){c^=b.charCodeAt(i);for(let k=0;k<8;k++)c=c&1?c>>>1^0xEDB88320:c>>>1}return((c^-1)>>>0).toString(16).padStart(8,'0')};
const sxSum=raw=>sxCrc(sxBin(raw));
const sxEnc=raw=>{const b=sxBin(raw);return SX_TAG+':'+b.length+':'+sxCrc(b)+':'+btoa(b)};
/* Texte → {ok:1, raw, brut} ou {ok:0, why}. Ne lève jamais d’exception. Les retours à la ligne ajoutés par une messagerie sont sans effet. */
function sxDec(text){try{const t=String(text==null?'':text).replace(/^\uFEFF/,'').trim();
if(!t)return{ok:0,why:'Rien à vérifier : colle d’abord le texte de ta sauvegarde.'};
if(t[0]=='{')return{ok:1,raw:t,brut:1};
const m=/^MORVANE-SAVE-(\d+):(\d+):([0-9a-fA-F]{8}):([\s\S]*)$/.exec(t);
if(!m)return{ok:0,why:'Ce texte n’est pas une sauvegarde des Cendres de Morvane : il devrait commencer par '+SX_TAG+'.'};
if(+m[1]!=1)return{ok:0,why:'Ce texte est au format '+m[1]+', plus récent que ce jeu. Recharge la page pour obtenir la dernière version, puis réessaie.'};
let b;try{b=atob(m[4].replace(/\s+/g,''))}catch(e){return{ok:0,why:'Le texte est abîmé (caractères invalides) : recopie-le en entier.'}}
if(b.length!=+m[2])return{ok:0,why:'Le texte est incomplet ou a été modifié ('+b.length+' octets reçus au lieu de '+m[2]+') : recopie-le en entier.'};
if(sxCrc(b)!=m[3].toLowerCase())return{ok:0,why:'Le texte a été modifié ou abîmé (le contrôle d’intégrité ne correspond pas) : recopie-le en entier.'};
return{ok:1,raw:sxStr(b)}}catch(e){return{ok:0,why:'Texte illisible ('+String((e&&e.message)||e).slice(0,60)+').'}}}

/* ---- Vérification (ne modifie RIEN) ---- */
/* → {ok:1, raw, d, info, fix, why, brut} ou {ok:0, why}. « fix » = valeurs chiffrées abîmées : la sauvegarde reste chargeable (normSave les remet à une valeur par défaut). */
function sxCheck(text){const x=sxDec(text);if(!x.ok)return x;const s=svParse(x.raw);
if(s.st=='future')return{ok:0,why:'Cette sauvegarde vient d’une version plus récente du jeu ('+s.why+'). Recharge la page pour obtenir la dernière version, puis réessaie.'};
if(s.st=='bad')return{ok:0,why:'Ce texte n’est pas une sauvegarde valide des Cendres de Morvane ('+s.why+').'};
try{normSave(s.d)}catch(e){return{ok:0,why:'Cette sauvegarde est incomplète et ne peut pas être chargée ('+errTxt(e)+').'}}
return{ok:1,raw:x.raw,d:s.d,info:sinfo(s.d),fix:s.st=='fix',why:s.st=='fix'?s.why:'',brut:!!x.brut}}
/* La partie « actuelle » d’après l’état réel : en jeu = la mémoire du jeu, sinon ce qui est enregistré (null = rien). */
function sxCur(){if(P)return svParse(svPack()).d;const m=svRead(KEY);return m.st=='ok'||m.st=='fix'?m.d:null}
/* Comparaison avec la partie actuelle, pour éclairer la confirmation : {cur: résumé, note, warn}. Même identifiant de partie (sid) = même partie, sinon deux parties différentes. */
function sxCmp(d){const c=sxCur();if(!c)return{cur:'',note:'',warn:0};const same=c.sid&&d.sid&&c.sid==d.sid,a=+c.ts||0,b=+d.ts||0;
if(same)return b<a?{cur:sinfo(c),note:'C’est une version plus ANCIENNE de ta partie actuelle : tu reviendrais en arrière.',warn:1}:{cur:sinfo(c),note:b>a?'C’est une version plus récente de ta partie actuelle.':'C’est la même version que ta partie actuelle.',warn:0};
return adv(d)<adv(c)?{cur:sinfo(c),note:'C’est une AUTRE partie, moins avancée que ta partie actuelle.',warn:1}:{cur:sinfo(c),note:'C’est une autre partie que ta partie actuelle.',warn:0}}
/* Ce qu’on exporte : en jeu, l’état réel de la mémoire (marche même si le stockage est en panne) ; sinon la partie enregistrée. '' = rien à exporter. */
function sxRaw(){if(P)return svPack();const m=svRead(KEY);return m.st=='ok'||m.st=='fix'?m.raw:''}
const sxFile=d=>{const n=String(d.P.n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'partie',t=new Date(+d.ts||Date.now());
return'cendres-de-morvane-'+n+'-niv'+(+d.P.lv||1)+'-'+t.getFullYear()+p2(t.getMonth()+1)+p2(t.getDate())+'-'+p2(t.getHours())+p2(t.getMinutes())+'.txt'};

/* ---- Remplacement de la partie en cours (après confirmation du joueur, demandée par l’interface) ----
   Ordre : tout vérifier → enregistrer l’état actuel → le mettre à l’abri (copie relue, comme « nouvelle partie ») → écrire → recharger.
   Si une étape échoue, rien n’est remplacé et la raison est renvoyée : {ok:0, why}. */
function sxApply(raw,msg){const s=svParse(raw);if(s.st!='ok'&&s.st!='fix')return{ok:0,why:'Sauvegarde invalide : rien n’est remplacé.'};
try{normSave(s.d)}catch(e){return{ok:0,why:'Sauvegarde incomplète ('+errTxt(e)+') : rien n’est remplacé.'}}
if(P&&!C&&!SV.lock)saveGame();
const cur=svRead(KEY);if(cur.st=='err')return{ok:0,why:'La mémoire de l’appareil ne répond pas ('+cur.why+') : rien n’est remplacé.'};
let why='';if(cur.st!='none'&&cur.raw!==raw&&!backupSave(w=>{why=w}))return{ok:0,why:'Impossible de mettre ta partie actuelle à l’abri ('+(why||'écriture refusée')+') : rien n’est remplacé.'};
const w=sPut(KEY,raw);if(!w.ok)return{ok:0,why:'Écriture impossible ('+w.e+') : ta partie actuelle est conservée.'};
SV.lock='';SV.ok=1;SV.err='';SV.ack='';svBanner(); /* on vient de remplacer volontairement ce qui était enregistré (l’ancien est à l’abri) : une éventuelle suspension d’écriture n’a plus lieu d’être */
return loadGame(svRead(KEY),msg||'📥 Sauvegarde importée. Bon retour à Morvane.')?{ok:1}:{ok:0,why:'La sauvegarde a été écrite mais n’a pas pu être chargée : recharge la page.'}}
