/* Fenêtre « 💾 Sauvegarde » : exporter / importer (texte ou fichier) et copie en ligne. Fenêtre à part (#sio, au-dessus de l’écran de départ) : elle marche aussi quand aucune partie n’est lancée.
   Ce fichier ne fait qu’AFFICHER et relayer les touchers. La logique (vérifier, remplacer en sécurité, copie en ligne) est dans game/save-io.js et game/save-cloud.js.
   Règles d’interface : rien n’est remplacé sans « Touche encore pour confirmer » ; le texte d’export reste visible et sélectionnable (si la copie automatique est refusée, on peut le copier à la main). */
const KEYE='morvane_export',SIO={chk:null};
/* « Touche encore » : le 1er toucher affiche l’avertissement, le 2e (après 450 ms, comme pour une nouvelle partie) exécute. csArm = bouton de l’écran de départ (sous-titre dans <span>), sioArm = bouton de la fenêtre. */
function csArm(e,warn,go){const b=e.currentTarget,s=b.querySelector('span'),t=+b.dataset.arm||0;if(t&&Date.now()-t>450){b.dataset.arm='';go();return}if(t)return;b.dataset.arm=Date.now();b.dataset.old=s.textContent;s.textContent=warn;setTimeout(()=>{if(+b.dataset.arm){b.dataset.arm='';s.textContent=b.dataset.old}},8000)}
function sioArm(b,warn,go){const t=+b.dataset.arm||0;if(t&&Date.now()-t>450){b.dataset.arm='';go();return}if(t)return;b.dataset.arm=Date.now();b.dataset.old=b.textContent;b.textContent=warn;setTimeout(()=>{if(+b.dataset.arm){b.dataset.arm='';b.textContent=b.dataset.old}},8000)}
const sioSet=(id,h)=>{const e=$(id);if(e)e.innerHTML=h},sioMsg=(id,t)=>{const e=$(id);if(e)e.textContent=t};
const sioLast=()=>{const g=sGet(KEYE),t=g.ok&&g.v?+g.v:0;return t?svDate(t):'jamais'};
function sio(){SIO.chk=null;sioRender();$('sio').hidden=false;$('sioc').scrollTop=0}
function sioClose(){$('sio').hidden=true;SIO.chk=null}
function sioRender(){const old=$('sioi')?$('sioi').value:'',raw=sxRaw(),d=raw?svParse(raw).d:null;
let h='<div class="ph"><h2>💾 Sauvegarde</h2><button class="x" data-s="x" aria-label="Fermer">✕</button></div>';
h+=d?'<p><b>'+escH(sinfo(d))+'</b></p>':'<p>Aucune partie à exporter pour l’instant.</p>';
h+='<p class="sm">Sur l’appareil : '+escH(P?svTxt():svRead(KEY).st=='ok'?'✅ enregistrée':'—')+' · Dernier export : '+escH(sioLast())+'</p>';
if(d)h+='<h3>📤 Exporter</h3><p>Garde ce texte en lieu sûr (Notes, message à toi-même, Fichiers) : il te permet de retrouver ta partie même si la mémoire de l’appareil est vidée.</p><textarea id="sioe" readonly rows="4" spellcheck="false" aria-label="Texte de ta sauvegarde"></textarea><div class="sior"><button data-s="cp">📋 Copier le texte</button>'+(window.claude&&typeof window.claude.use=='function'?'<button data-s="fl">📁 Enregistrer en fichier</button>':'')+'</div><p id="siom" class="sm" aria-live="polite"></p>';
h+='<h3>📥 Importer</h3><p>Colle ici le texte d’une sauvegarde exportée (ou choisis le fichier). Rien n’est remplacé avant ta confirmation : ta partie actuelle est d’abord mise de côté.</p><textarea id="sioi" rows="3" placeholder="MORVANE-SAVE-1:…" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" aria-label="Texte à importer"></textarea><div class="sior"><button data-s="ck">🔍 Vérifier</button><label for="siof">📂 Choisir un fichier</label><input type="file" id="siof" accept=".txt,.json,text/plain,application/json"></div><div id="sior" aria-live="polite"></div>';
h+=sioCloud();
h+='<div class="sior"><button data-s="x">Fermer</button></div>';
$('sioc').innerHTML=h;if(d)$('sioe').value=sxEnc(raw);$('sioi').value=old;sioShowChk()}
/* Résultat de « Vérifier » : ce qui a été compris, comparaison avec la partie actuelle, et le bouton de remplacement (avec confirmation). */
function sioShowChk(){const r=SIO.chk;if(!r){sioSet('sior','');return}
if(!r.ok){sioSet('sior','<p class="bad">❌ '+escH(r.why)+'</p>');return}
const c=sxCmp(r.d);
sioSet('sior','<p class="ok">✅ Sauvegarde valide : <b>'+escH(r.info)+'</b></p>'+(r.fix?'<p class="warn">Quelques valeurs étaient abîmées ('+escH(r.why)+') : elles seront remises à une valeur par défaut, le reste est conservé.</p>':'')+(r.brut?'<p class="sm">Texte brut, sans contrôle d’intégrité.</p>':'')+(c.cur?'<p class="sm">Ta partie actuelle : '+escH(c.cur)+'</p><p class="'+(c.warn?'warn':'sm')+'">'+escH(c.note)+'</p>':'')+(C?'<p class="warn">Termine d’abord le combat en cours.</p>':'<div class="sior"><button data-s="go">'+(c.cur?'Remplacer ma partie actuelle par celle-ci':'Charger cette sauvegarde')+'</button></div>'+(c.cur?'<p class="sm">Ta partie actuelle sera mise de côté (copie vérifiée) avant le remplacement.</p>':'')))}
function sioCheck(){const t=$('sioi');if(!t)return;SIO.chk=sxCheck(t.value);sioShowChk()}
function sioGo(b){const k=SIO.chk;if(!k||!k.ok||C)return;
const run=()=>{const r=sxApply(k.raw);if(r.ok)sioClose();else{SIO.chk=null;sioSet('sior','<p class="bad">❌ '+escH(r.why)+'</p>')}};
if(sxCur())sioArm(b,'⚠️ Touche encore pour confirmer le remplacement',run);else run()}
/* Copier : API du presse-papiers si elle est permise, sinon sélection + copie classique, sinon le texte reste sélectionné pour une copie à la main. */
async function sioCopy(){const ta=$('sioe');if(!ta)return;const t=ta.value;let ok=0;
try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(t);ok=1}}catch(e){}
if(!ok)try{ta.focus();ta.select();ta.setSelectionRange(0,t.length);ok=document.execCommand('copy')}catch(e){ok=0}
if(ok){sSet(KEYE,String(Date.now()));sioMsg('siom','✅ Texte copié. Colle-le dans Notes, un message à toi-même ou un fichier.')}
else{try{ta.focus();ta.select();ta.setSelectionRange(0,t.length)}catch(e){}sioMsg('siom','Copie automatique impossible ici : le texte est sélectionné, touche-le longuement puis choisis « Copier ».')}}
/* Fichier : capacité « downloads » des artefacts publiés (feuille de partage sur iPhone) ; sinon on renvoie vers « Copier ». */
async function sioFile(){const ta=$('sioe'),x=ta?sxDec(ta.value):{ok:0};if(!x.ok)return;let dl=null;try{dl=await window.claude.use('downloads')}catch(e){}
if(!dl)return sioMsg('siom','Enregistrer en fichier n’est pas possible ici : utilise « Copier le texte ».');
try{await dl.save({filename:sxFile(svParse(x.raw).d),data:ta.value});sSet(KEYE,String(Date.now()));sioMsg('siom','✅ Fichier enregistré (ou envoyé là où tu l’as choisi).')}
catch(e){sioMsg('siom',e&&e.code=='declined'?'Enregistrement annulé.':'Enregistrement impossible ('+((e&&e.code)||'erreur')+') : utilise « Copier le texte ».')}}
function sioRead(f){if(!f)return;if(f.size>3e6)return sioSet('sior','<p class="bad">❌ Ce fichier est trop gros pour être une sauvegarde.</p>');
const r=new FileReader();r.onload=()=>{$('sioi').value=String(r.result||'');sioCheck()};r.onerror=()=>sioSet('sior','<p class="bad">❌ Lecture du fichier impossible.</p>');r.readAsText(f)}
/* Section « Copie en ligne » : l’état réel (disponible ou non, et pourquoi), les copies trouvées, et les actions. */
function sioCloud(){let h='<h3>☁️ Copie en ligne <small>(bêta)</small></h3>';
if(!CLD.av)return h+'<p class="sm">Indisponible ici'+(CLD.why?' : '+escH(CLD.why):'')+' La sauvegarde sur l’appareil et l’export texte restent actifs.</p><div class="sior"><button data-s="ct">🔬 Retester</button></div><p id="siocm" class="sm" aria-live="polite"></p>';
h+='<p class="sm">État : '+escH(cldTxt())+'. Copie dans l’espace privé de cet artefact Claude (compte connecté et artefact publié requis) ; supprimer l’artefact la supprime. Elle s’ajoute à la sauvegarde de l’appareil, elle ne la remplace pas.</p>';
if(CLD.on&&CLD.st=='pause')h+='<p class="warn">Une copie en ligne plus récente de cette partie existe (autre appareil ?). Rien n’a été écrasé.</p><div class="sior"><button data-s="rc">⬇️ Reprendre la copie en ligne</button><button data-s="cf">⬆️ Garder cette partie</button></div>';
else h+='<div class="sior">'+(CLD.on?'<button data-s="cs">🔄 Envoyer maintenant</button><button data-s="cd">Désactiver</button>':'<button data-s="ce">✅ Activer (test inclus)</button>')+'</div>';
[['rc','Copie actuelle',CLD.cur],['rp','Partie précédente',CLD.prev]].forEach(([k,n,s])=>{if(s&&!s.bad&&!(k=='rc'&&CLD.st=='pause'))h+='<div class="sior"><span class="sm">'+n+' : '+escH(s.info)+'</span><button data-s="'+k+'">↩️ Reprendre</button></div>'});
return h+'<p id="siocm" class="sm" aria-live="polite"></p>'}
async function sioCloudDo(fn,wait,okMsg){sioMsg('siocm',wait);const r=await fn();sioRender();sioMsg('siocm',r&&r.ok===0?'❌ '+r.why:okMsg||'')}
$('sioc').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const s=b.dataset.s;
if(s=='x')return sioClose();if(s=='cp')return sioCopy();if(s=='fl')return sioFile();if(s=='ck')return sioCheck();if(s=='go')return sioGo(b);
if(s=='ce')return sioCloudDo(cldEnable,'Test en cours…','✅ Copie en ligne activée : ta partie y est envoyée régulièrement (au plus toutes les 30 s, si elle a changé).');
if(s=='cd'){cldDisable();return sioRender()}
if(s=='ct')return sioCloudDo(async()=>{await cldDetect()},'Vérification…');
if(s=='cs')return sioCloudDo(async()=>{await cldNow();return CLD.st=='err'?{ok:0,why:CLD.err}:{ok:1}},'Envoi…','✅ Envoi terminé.');
if(s=='cf')return sioArm(b,'⚠️ Touche encore : la copie en ligne sera mise de côté puis remplacée',()=>sioCloudDo(async()=>{await cldForce();return CLD.st=='err'?{ok:0,why:CLD.err}:{ok:1}},'Envoi…','✅ Copie en ligne remplacée (l’ancienne est gardée à part).'));
if(s=='rc'||s=='rp'){const sn=s=='rp'?CLD.prev:CLD.cur;if(!sn||sn.bad)return;
const run=()=>{const r=cldRestore(sn);if(r.ok)sioClose();else sioMsg('siocm','❌ '+r.why)};
return sxCur()?sioArm(b,'⚠️ Touche encore : ta partie actuelle sera mise de côté',run):run()}};
$('sioc').onchange=e=>{if(e.target.id=='siof'){sioRead(e.target.files&&e.target.files[0]);e.target.value=''}};
$('sioc').oninput=e=>{if(e.target.id=='sioi'&&SIO.chk){SIO.chk=null;sioSet('sior','')}}; /* le texte a changé : l’ancienne vérification ne vaut plus */
$('svio').onclick=()=>sio(); /* bouton fixe de l’écran de départ (hors #svx, qui ne contient que les actions de récupération) */
