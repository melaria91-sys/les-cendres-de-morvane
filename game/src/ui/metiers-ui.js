/* Interface des métiers (phase 9) : onglet « cr » du panneau #sh (ui/panels.js). Réutilise .ph (titre + ✕, collant en haut), .cm (pastilles), .det.pin (fiche collante en bas, boutons au pouce)
   et itCmp / VERD (comparaison avec la pièce portée). Ce fichier ne calcule rien : les règles sont dans game/metiers.js.
   État d'affichage seulement (jamais sauvegardé) : crMt = métier affiché, selCr = recette choisie, selRc = lieu de récolte choisi (étape I2 : même fiche collante que les recettes), crMsg = dernier résultat (affiché une fois, DANS la fiche collante : en tête de panneau il serait hors de l'écran).
   Étape I3 : spOpen = voies dépliées (présentation avant le choix, consultation après), spCf = voie en attente de confirmation (le choix est définitif : fiche collante « Confirmer / Retour »). Mêmes composants, quelques styles .spc (css/style.css, fin).
   Accès : la page dédiée de l'Atelier (crMode « village ») propose les recettes réalisables et range les autres sous « Verrouillées » ; Journal → Métiers et Héros → Métiers restent informatifs.
   Le mode craft conserve le panneau détaillé existant (consultation hors atelier, raisons d'indisponibilité, recettes et lieux de récolte) ; les règles sont dans game/metiers.js. */
let crMt='',selCr=null,crMsg='',selRc=null,spOpen=0,spCf='',crLockedOpen=0;
function crOpen(mt,rec,mode='craft'){if(C||!P)return;crMode=mode;if(mt&&metOpen(mt))crMt=mt;if(!metOpen(crMt))crMt=metList()[0]||'';selCr=null;selRc=null;crMsg='';spOpen=0;spCf='';crLockedOpen=0;
if(rec){const h=recIci().filter(r=>r.mt==crMt),ok=h.filter(r=>!recCheck(r).length).sort((a,b)=>recXp(b)-recXp(a));selRc=(ok[0]||h[0]||{}).id||null}   /* depuis « Récolter » : la fiche de la meilleure récolte possible ici est déjà ouverte */
tab='cr';selIt=null;$('sh').scrollTop=0;panel()}
function crInfoOpen(mt){crOpen(mt,null,'info')}
function crWorkOpen(mt){crOpen(mt,null,'village')}
/* Section « Métiers » de la fiche du héros : une ligne par métier (niveau, XP), qui ouvre sa fiche informative. */
const metSec=()=>'<h2 style="margin-top:16px">Métiers</h2>'+metList().map(id=>{const M=MET[id],p=metProg(id),sp=metSpec(id),sg=sp?sp.e+' ':metSpecs(id).some(s=>p.lv>=s.lv)?'⚜️ ':'';
return`<button class="mrow" data-a="crO" data-m="${id}"><span>${M.e} ${M.n}</span><span>${sg}${p.max?'Niveau '+p.lv+' · maîtrise':'Niv. '+p.lv+' · '+p.into+'/'+p.need+' XP'}</span></button>`}).join('')+'<p class="sm">Touche un métier pour voir ses recettes et ses lieux de récolte. On travaille à l\'atelier : '+[...new Set(RECETTES.filter(r=>metOpen(r.mt)).map(r=>ateliersDe(r.at)))].join(' ; ')+'.</p>';
/* Une ligne de recette : icône, nom, besoins (possédé / requis) et état. */
function crRow(rc,forceLock){const ck=craftCheck(rc,1),lk=metLv(rc.mt)<rc.lv,c=k=>ck.some(x=>x.c==k),
st=c('mt')?'🔒 Verrouillé':lk?'🔒 Niv. '+rc.lv:c('sp')?'Spécialisation ✗':c('deja')?'✔ Possédé':c('mat')?'Manque':c('sac')?'Sac plein':c('qt')?'Quête ✗':c('at')?'À l\'atelier':'✔ Prêt',
sub=lk?'Niveau '+rc.lv+' du métier requis':rc.in.map(([m,q])=>`${matE(m)} ${matN(m)}${corM(m)} ${matFree(m)}/${q}`).join(' · ');
return`<div class="cr${forceLock||lk?' lk':!ck.length?' rdy':''}${selCr==rc.id?' sel':''}" data-r="${rc.id}" role="button" tabindex="0"><span class="ci">${rcIcon(rc)}</span><span class="cb"><b>${rcName(rc)}</b><small>${sub}</small></span><em>${st}</em></div>`}
/* Fiche de la recette choisie (collante en bas, la plus compacte possible : elle ne doit pas manger la liste, surtout en paysage). Contenu : nom, rareté, XP ; comparaison avec la pièce portée ;
   matériaux (possédé / requis) suivis du résultat ; bouton. Un blocage s'écrit DANS le bouton désactivé (🔒 Niveau 9 requis, Matériaux manquants, Atelier indisponible ici, Sac plein) :
   la raison reste collée à l'action, sans ligne de plus. Seuls « sac plein » et « quête » ajoutent une phrase (comment s'en sortir). */
function crCard(rc,msg){const ck=craftCheck(rc,1),it=rcItem(rc),tl=rcTool(rc),cs=rcCons(rc),tr=rc.k=='tr',x=rcXp(rc),xl=`+${x} XP${x<rc.xp?' (trop facile)':''}`;let h='';
if(it){const R=RAR[it.r],c=itCmp(it,P.eq[it.slot]),V=VERD[c.v];h+=`<div class="dh"><b style="color:${R[1]}">${it.e} ${it.n}</b><span class="rr">${R[0]} · ${SLOTS.find(s=>s[0]==it.slot)[1]}<i class="xl"> · ${xl}</i></span></div><p class="vr ${V[1]}">${V[0]}</p><div class="cm">${c.ch}</div>`}
else if(tl)h+=`<div class="dh"><b>${tl.e} ${tl.n}</b><span class="rr">Outil · niveau ${tl.q||1}<i class="xl"> · ${xl}</i></span></div><p class="rp">${tl.t} Jamais consommée.</p>`;
else if(cs)h+=`<div class="dh"><b>${cs.e} ${cs.n}</b><span class="rr">Rend ${CONS[cs.n]} PV<i class="xl"> · ${xl}</i></span></div>`;
else h+=`<div class="dh"><b>${rcIcon(rc)} ${rcName(rc)}</b><span class="rr">Transformation<i class="xl"> · ${xl}</i></span></div>`;
h+=`<div class="cm ing">${rc.in.map(([m,q])=>{const a=matFree(m),w=matWait(m);return`<span class="${a>=q?'up':'dn'}">${matE(m)} ${matN(m)}${corM(m)} ${a}/${q}${w?` <small>(+${w} 📦)</small>`:''}</span>`}).join('')}${tr?`<b class="ar">→</b><span class="ne">${matE(rc.r[0])} ${matN(rc.r[0])}${corM(rc.r[0])} ×${rc.r[1]}</span>`:cs?`<b class="ar">→</b><span class="ne">${cs.e} ${cs.n} ×${cs.q}</span>`:''}</div>`;
const lab={mt:'🔒 Métier verrouillé',sp:'Spécialisation requise',lv:`🔒 Niveau ${rc.lv} requis`,qt:'Quête requise',deja:'Outil déjà possédé',at:trav?'Arrête ta marche':'Atelier indisponible ici',mat:'Matériaux manquants',sac:'Sac plein'},nm=tr||cs?craftMax(rc):0;
h+=ck.filter(r=>r.c=='sac'||r.c=='qt'||r.c=='deja'||r.c=='sp').map(r=>`<p class="bad">${r.t}</p>`).join('');
return`<div class="det pin crd">${msg||''}${h}<div class="da"><button data-a="fab"${ck.length?' disabled':''}>${ck.length?lab[ck[0].c]:tr?'⚒️ Traiter':cs?'🍲 Préparer':'🔨 Fabriquer'}</button>${nm>1?`<button data-a="fabn">Tout ${cs?'préparer':'traiter'} ×${nm}</button>`:''}</div></div>`}
/* Lieux de récolte (étape I2) : mêmes composants que les recettes (.cr, fiche collante). Les lieux situés 6 niveaux au-dessus de toi ou plus restent cachés (sauf celui où tu te trouves). */
const hvQ=([m,a,b])=>`${rsGet(m).e} ${rsGet(m).n}${corM(m)} ×${a==b?a:a+'–'+b}`;
function hvRow(rc){const ck=recCheck(rc),c=k=>ck.some(x=>x.c==k),lv=rc.lv||1,lk=metLv(rc.mt)<lv,here=recIci().includes(rc),
st=c('mt')?'🔒 Verrouillé':lk?'🔒 Niv. '+lv:c('ul')?'🔒 Héros':c('sp')?'🔒 Voie '+spE(rc):c('out')?'🔧 Outil ✗':!here?'📍 Ailleurs':'✔ Prêt',
sub=(lk?'Niveau '+lv+' requis · ':'')+(here?'':recWhere(rc)+' · ')+rc.r.map(hvQ).join(' · ');
return`<div class="cr${lk||c('ul')?' lk':here&&!ck.length?' rdy':''}${selRc==rc.id?' sel':''}" data-h="${rc.id}" role="button" tabindex="0"><span class="ci">${rc.e}</span><span class="cb"><b>${rc.n}</b><small>${sub}</small></span><em>${st}</em></div>`}
/* Fiche du lieu choisi : lieu, durée, XP, ressources, outil. Un blocage s'écrit dans le bouton désactivé (comme pour les recettes) et en toutes lettres sous la fiche. */
function hvCard(rc,msg){const ck=recCheck(rc),x=recXp(rc),x0=rcXp(rc),xl=`+${x} XP${x0<rc.xp?' (trop facile)':''}${x>x0?' ✨':''}`,mn=Math.max(1,Math.round(rc.d/60));
let h=`<div class="dh"><b>${rc.e} ${rc.n}</b><span class="rr">${recWhere(rc)} · ⏱ ${mn} min<i class="xl"> · ${xl}</i></span></div>`
+`<div class="cm ing">${rc.r.map(r=>`<span class="ne">${hvQ(r)}</span>`).join('')}${rc.o?`<span class="${outilN(rc.o,rc.oq)?'up':'dn'}">🔧 ${outilMini(rc.o,rc.oq)}</span>`:''}</div>`+(rc.t?`<p class="rp">${rc.t}</p>`:'');
h+=ck.filter(r=>r.c=='ul'||r.c=='out'||r.c=='lieu'||r.c=='sp').map(r=>`<p class="bad">${r.c=='out'?'Outil requis : '+outilMini(rc.o,rc.oq)+'.':r.t}</p>`).join('');
return`<div class="det pin crd">${msg||''}${h}<p class="hint">📍 ${recIci().includes(rc)?'Tu es sur place : ouvre le menu du lieu pour récolter.':'Pour récolter : rends-toi à '+recWhere(rc)+', puis ouvre le menu du lieu.'}</p></div>`}
/* Spécialisations (étape I3) : présentation des voies, choix confirmé, consultation. Les avantages sont écrits à partir de fx (data/metiers.js) et des lieux / recettes réservés (champ sp) :
   le texte ne peut pas différer de la règle. Ce fichier ne calcule rien d'autre ; le choix lui-même est metSpecSet (game/metiers.js). corM : marque ☠️ des ressources corrompues (isCor). */
const corM=m=>isCor(m)?' ☠️':'',pcent=v=>Math.round(v*100)+' %',spE=rc=>{const s=metSpecs(rc.mt).find(x=>x.id==rc.sp);return s?s.e:''};
function spLines(mt,s){const f=s.fx||{},l=[];
if(f.qo)l.push(`🌾 ${pcent(f.qo)} de chances d'obtenir +1 sur chaque ressource ordinaire récoltée`);
if(f.xo)l.push(`📈 +${pcent(f.xo)} d'XP de métier sur les récoltes classiques (sans ressource corrompue)`);
if(f.qc)l.push(`☠️ ${pcent(f.qc)} de chances d'obtenir +1 sur chaque ressource corrompue récoltée`);
(f.fd||[]).forEach(([m,p])=>l.push(`🎁 ${pcent(p)} de chances de trouver ${rsGet(m).e} ${rsGet(m).n} en plus, en récoltant ${isCor(m)?'des ressources corrompues':'des ressources ordinaires'}`));
const hv=RECOLTES.filter(r=>r.mt==mt&&r.sp==s.id),rc=RECETTES.filter(r=>r.mt==mt&&r.sp==s.id);
if(hv.length)l.push(`📍 Lieux réservés : ${hv.map(r=>r.e+' '+r.n).join(', ')}`);
if(rc.length)l.push(`🍲 Recettes réservées : ${rc.map(r=>rcIcon(r)+' '+rcName(r)).join(', ')}`);
return l}
function spCard(mt,s,mode){const btn=mode=='pick'?`<button data-a="spP" data-s="${s.id}">${s.e} Suivre cette voie</button>`:mode=='lock'?`<button disabled>🔒 Niveau ${s.lv} du métier requis</button>`:mode=='on'?'<p class="spb">✔ Ta voie : ses effets sont actifs.</p>':'';
return`<div class="spc${s.fx&&s.fx.qc?' cor':''}${mode=='on'?' on':''}"><h3>${s.e} ${s.n}</h3><p class="spq">${s.t||''}</p><ul>${spLines(mt,s).map(x=>`<li>${x}</li>`).join('')}</ul><p class="spw">${s.w||''}</p>${btn}</div>`}
function spBlock(mt){const L=metSpecs(mt);if(!L.length)return'';const ch=metSpec(mt),lv=metLv(mt),lo=Math.min(...L.map(s=>s.lv)),H='<p class="crh">Spécialisation</p>',up='<button class="mrow" data-a="spO"><span>▲ Replier</span></button>';
if(ch)return H+(spOpen?spCard(mt,ch,'on')+L.filter(s=>s!=ch).map(s=>`<div class="cr lk"><span class="ci">🔒</span><span class="cb"><b>Voie fermée : ${s.e} ${s.n}</b><small>Ton choix est définitif.</small></span></div>`).join('')+up:`<button class="mrow spt rdy" data-a="spO"><span>${ch.e} ${ch.n}</span><span>Ta voie ▾</span></button>`);
return H+(spOpen?'<p class="sm spi">Deux voies, un seul choix. <b>Il est définitif</b> : la voie que tu n\'empruntes pas reste fermée, et rien ne permet de revenir en arrière.</p>'+L.map(s=>spCard(mt,s,lv>=s.lv?'pick':'lock')).join('')+up
:`<button class="mrow spt${lv>=lo?' rdy':''}" data-a="spO"><span>${lv>=lo?'⚜️ Choisir ta voie':'🔒 Deux voies t\'attendent'}</span><span>${lv>=lo?'Niveau '+lo+' atteint':'Niveau '+lo+' ▾'}</span></button>`)}
function spConf(mt){const s=metSpecs(mt).find(x=>x.id==spCf);if(!s)return'';const o=metSpecs(mt).filter(x=>x!=s);
return`<div class="det pin crd"><div class="dh"><b>${s.e} ${s.n}</b><span class="rr">Choix définitif</span></div><p class="bad">⚠️ Tu renonces à ${o.map(x=>x.e+' '+x.n).join(', ')} pour toujours : aucun retour en arrière.</p><div class="da"><button data-a="spC">✔ Confirmer cette voie</button><button data-a="spX">Retour</button></div></div>`}
function crInfoPanel(){const L=metList();return'<h2>Métiers</h2>'+(L.length?L.map(id=>{const M=MET[id],p=metProg(id),rs=RECETTES.filter(r=>r.mt==id).sort((a,b)=>a.lv-b.lv),at=[...new Set(rs.map(r=>ateliersDe(r.at)))].join(' ; ');
return`<section class="met-info"><h3>${M.e} ${M.n}</h3><p class="sm">Niveau ${p.lv}${p.max?' · maîtrise':' · XP '+p.into+' / '+p.need}</p><p>${M.t||''}</p>${M.h?`<p>${M.h}</p>`:''}<p class="sm"><b>Atelier :</b> ${at||'Aucun atelier connu'}.</p><p class="sm"><b>Recettes :</b> ${rs.map(r=>`${rcName(r)} (niveau ${r.lv})`).join(' · ')}.</p></section>`}).join(''):'<p class="hint">Aucun métier accessible pour le moment.</p>')}
function crVillagePanel(M){const pr=metProg(crMt),all=RECETTES.filter(r=>r.mt==crMt).sort((a,b)=>a.lv-b.lv),ready=all.filter(r=>!craftCheck(r,1).length),locked=all.filter(r=>craftCheck(r,1).length),sel=selCr&&all.find(r=>r.id==selCr),at=atelierIci(),msg=crMsg,groups=(rows,k,t)=>{const l=rows.filter(r=>r.k==k);return l.length?`<p class="crh">${t}</p>`+l.map(r=>crRow(r,rows===locked)).join(''):''};
crMsg='';
if(sel&&!ready.includes(sel))crLockedOpen=1;
return`<h2>${M.e} ${M.n}</h2><div class="cr-talk"><b>Le forgeron</b><p>« Approche. Choisis ce que tes matières te permettent de préparer; le reste attendra ton prochain retour. »</p></div><button class="cr-back" data-a="crBack">← Retour au village</button>`
 +`<div class="crt"><div class="crl"><b>Niveau ${pr.lv}</b><span>${pr.max?'Maîtrise atteinte':'XP '+pr.into+' / '+pr.need}</span></div><div class="bar"><i style="width:${pr.max?100:pr.into/pr.need*100}%"></i></div><p class="sm">${at?'📍 Atelier du village : tu peux travailler ici.':'⚠️ Atelier indisponible ici.'}</p></div>`
 +(metSpecs(crMt).length?spBlock(crMt):'')
 +(ready.length?groups(ready,'tr','Transformer les matières')+groups(ready,'cu','Cuisiner et préparer')+groups(ready,'fab','Fabriquer'):'<p class="sm">Aucune recette réalisable avec les matières et le niveau actuels.</p>')
 +(locked.length?`<details class="cr-locked"${crLockedOpen?' open':''}><summary>🔒 Verrouillées (${locked.length})</summary>${groups(locked,'tr','Transformer les matières')}${groups(locked,'cu','Cuisiner et préparer')}${groups(locked,'fab','Fabriquer')}</details>`:'')
 +(spCf?spConf(crMt):sel?crCard(sel,msg):'')}
function crPanel(){if(!metOpen(crMt))crMt=metList()[0]||'';const M=MET[crMt];if(!M)return'<h2>Métiers</h2><p class="hint">Aucun métier.</p>';
if(crMode=='info')return crInfoPanel();
if(crMode=='village')return crVillagePanel(M);
const pr=metProg(crMt),at=atelierIci(),m=crMsg,rs=RECETTES.filter(r=>r.mt==crMt).sort((a,b)=>a.lv-b.lv),sel=selCr&&rs.find(r=>r.id==selCr),
nec=[...new Set(rs.map(r=>ateliersDe(r.at)))].join(' ; '),
rcs=RECOLTES.filter(r=>r.mt==crMt),here=recIci(),vis=rcs.filter(r=>here.includes(r)||(r.lv||1)<=pr.lv+5).sort((a,b)=>(here.includes(b)-here.includes(a))||(a.lv||1)-(b.lv||1)),selH=selRc&&rcs.find(r=>r.id==selRc),
tl=inv.filter(r=>!r[4]&&OUTILS[outilId(r[0])]).map(r=>OUTILS[outilId(r[0])].e+' '+r[0]);crMsg='';
const grp=(k,t)=>{const l=rs.filter(r=>r.k==k);return l.length?`<p class="crh">${t}</p>`+l.map(crRow).join(''):''};
return`<h2>${M.e} ${M.n}</h2>`+(sel||selH?'':m)
+`<div class="crt"><div class="crl"><b>Niveau ${pr.lv}</b><span>${pr.max?'Maîtrise atteinte':'XP '+pr.into+' / '+pr.need}</span></div><div class="bar"><i style="width:${pr.max?100:pr.into/pr.need*100}%"></i></div>`
+`<p class="sm">${at?`📍 ${at.e} ${at.n} : tu peux travailler ici.`:trav?'⚠️ Arrête ta marche pour travailler à l\'atelier.':`⚠️ Atelier indisponible ici : rends-toi à ${nec}.`}</p>`
+(rcs.some(r=>r.o)?`<p class="sm">🔧 ${tl.length?'Outils portés : '+tl.join(' · ')+'.':'Aucun outil porté : fabrique-en un à l\'atelier (Fabriquer).'}</p>`:'')+`</div>`
+spBlock(crMt)+(rcs.length?'<p class="crh">Récolter</p>'+vis.map(hvRow).join('')+(vis.length<rcs.length?'<p class="sm">🌫️ D\'autres lieux, plus loin et plus dangereux, se révéleront à mesure que tu progresses.</p>':''):'')
+grp('tr','Transformer les matières')+grp('cu','Cuisiner et préparer')+grp('fab','Fabriquer')+(M.h?'<p class="sm">'+M.h+'</p>':'')+(spCf?spConf(crMt):sel?crCard(sel,m):selH?hvCard(selH,m):'')}
/* Clics du panneau (appelée par ui/panels.js quand tab = 'cr') : renvoie true si le clic est traité. Fermer (✕) reste géré par panels.js. */
function crClick(e){const b=e.target.closest('[data-a]'),a=b&&b.dataset.a;
if(a=='crBack'){crMode='info';crLockedOpen=0;selCr=null;selRc=null;villageRet='';tab='vil';panel();return true}
if(a=='spO'){spOpen=!spOpen;spCf='';selCr=null;selRc=null;crMsg='';panel();return true}
if(a=='spP'){spCf=b.dataset.s;selCr=null;selRc=null;crMsg='';panel();return true}
if(a=='spX'){spCf='';panel();return true}
if(a=='spC'){const r=metSpecSet(crMt,spCf);spCf='';spOpen=0;crMsg=r.ok?`<p class="crm">✔ ${r.t} Ses effets sont actifs dès maintenant.</p>`:`<p class="crm ko">${r.t}</p>`;log(r.ok?'⚜️ '+r.t:'Choix impossible : '+r.t);hud();return true}
if(a=='fab'||a=='fabn'){const rc=rcOf(selCr);if(rc){const r=craftRun(rc.id,a=='fabn'?craftMax(rc):1);
if(r.c!='double'){crMsg=r.ok?`<p class="crm">✔ ${r.s}</p>`:`<p class="crm ko">${r.t}</p>`;log(r.ok?r.t:'Fabrication impossible : '+r.t);hud()}}return true}
const h=e.target.closest('[data-h]');if(h){selRc=selRc==h.dataset.h?null:h.dataset.h;selCr=null;crMsg='';panel();return true}
const r=e.target.closest('[data-r]');if(r){selCr=selCr==r.dataset.r?null:r.dataset.r;selRc=null;if(crMode=='village'&&selCr&&craftCheck(rcOf(selCr),1).length)crLockedOpen=1;panel();return true}
return false}
/* Clavier (essais sur ordinateur) : Entrée ou Espace sur une ligne de recette = la toucher. */
$('sh').addEventListener('keydown',e=>{if((e.key=='Enter'||e.key==' ')&&e.target.matches&&e.target.matches('.cr')){e.preventDefault();e.target.click()}});

/* ── Récolte automatique (étape I3.1) : menu du lieu (une entrée par récolte de la case, I3.2) → durée → carte de séance #hv ────────────────
   Les écrans passent par la fenêtre de zone (zshow, world/zone.js) ; la carte #hv, au bas de la carte du jeu, ne bloque rien. Elle est construite UNE fois par séance puis seuls ses textes changent :
   un toucher sur « Arrêter » ne tombe jamais sur un bouton remplacé. Ce code n'affiche que : les règles et la séance sont dans game/metiers.js (hvStart, hvStep, hvStop). */
const hvMn=n=>n+' minute'+(n>1?'s':''),hvClock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const hvSt=(rc,p)=>{const c=p.length&&p[0].c;return!c?'✅ Disponible':c=='out'?'⛔ Outil manquant':c=='lv'?'🔒 Niveau du métier trop bas':c=='sp'?'🔒 Voie '+spE(rc)+' requise':'🔒 '+p[0].t};
/* Entrées du menu du lieu (étape I3.2, appelées par zone() de world/zone.js) : UNE par récolte présente sur la case (recMenu) : nom, icône, matières, niveau, outil, disponibilité. Toucher une entrée ouvre directement le choix de la durée (hvDur).
   Aucune récolte ici : aucune entrée. Séance en cours : un seul bouton « Arrêter ». Une entrée refusée est grisée et désactivée (sa raison est écrite dessus). Format : [libellé, action, classes] (zshow). */
function hvEntries(L){if(!L.length)return[];
if(hv)return[[`<b>⏹ Arrêter la récolte</b><small>${hv.rc.e} ${hv.rc.n} · ${hv.n}/${hv.tot} récoltes</small>`,()=>{hvStop('stop');zclose()},'hvb']];
return L.map(({rc,p})=>[`<b>${rc.e} ${rc.n}</b><small>${rc.r.map(hvQ).join(' · ')} · +${recXp(rc)} XP</small><small>Niv. ${rc.lv||1} · ${rc.o?'🔧 '+outilMini(rc.o,rc.oq):'sans outil'} · ${hvSt(rc,p)}</small>`,()=>hvDur(rc.id),p.length?'hvb lk':'hvb'])}
function hvDur(id){const rc=recOf(id);
zshow(rc.e+' '+rc.n,`<p class="hl">${rc.r.map(hvQ).join(' · ')}${rc.o?' · 🔧 '+outilMini(rc.o,rc.oq):''} · +${recXp(rc)} XP par récolte</p><p>Combien de temps souhaites-tu récolter ?</p>`,
HV_DUR.map(m=>[`<b>⏱ ${hvMn(m)}</b><small>${m*60/HV_S} récoltes · une toutes les ${HV_S} secondes</small>`,()=>hvGo(id,m)]).concat([['Retour',()=>zone(map[py][px])]]));
[...$('zno').children].forEach(e=>e.classList.add('hvb'))}
function hvGo(id,m){const r=hvStart(id,m);if(r.ok||r.c=='deja')return zclose();zshow('Récolte impossible',`<p class="bad">${r.t}</p>`,[['Retour',()=>zone(map[py][px])]])}
function hvSet(id,t){const e=$(id);if(e&&e.textContent!==t)e.textContent=t}
function hvDraw(r){const el=$('hv'),mp=$('mp'),s=hv||hvEnd;if(!el)return;
if(!s){el.hidden=true;el.dataset.s='';mp.classList.remove('hvs');return}
if(el.dataset.s!=s.id){el.dataset.s=s.id;el.innerHTML=`<div class="hh"><i id="hvi">${s.rc.e}</i><b id="hvn"></b><span id="hvt"></span><button id="hvx"></button></div><div class="tb"><i id="hvb"></i></div><div class="hc" id="hvc"></div><div class="hg" id="hvg"></div>`;$('hvx').onclick=()=>{if(hv)hvStop('stop');else{hvEnd=null;hvDraw()}}}
const now=Date.now(),run=s===hv,T=s.tot*HV_S*1000,pc=run?Math.min(1,(now-(s.fin-T))/T):s.n/s.tot;
hvSet('hvn',s.rc.n);hvSet('hvt',run?'⏳ '+hvClock(s.fin-now):s.why=='fin'?'✅ Terminé':'⏹ Arrêtée');hvSet('hvx',run?'Arrêter':'Fermer');
$('hvb').style.width=Math.round(pc*100)+'%';hvSet('hvc',`Récoltes : ${s.n}/${s.tot} · ${s.tot-s.n} restante${s.tot-s.n>1?'s':''}`);
hvSet('hvg',s.n?Object.keys(s.got).map(m=>`${rsGet(m).e} +${s.got[m]} ${rsGet(m).n}${corM(m)}`).join(' · ')+` · ✨ +${s.xp} XP`+(metLv(s.rc.mt)>s.lv0?` · ⬆️ niv. ${metLv(s.rc.mt)}`:''):'Première récolte dans '+HV_S+' secondes.');
el.hidden=false;mp.classList.add('hvs');
if(r){const i=$('hvi');i.classList.remove('pop');void i.offsetWidth;i.classList.add('pop');el.querySelectorAll('.fl').forEach(e=>e.remove());const f=document.createElement('span');f.className='fl';f.textContent=Object.keys(r.got).map(m=>'+'+r.got[m]+' '+rsGet(m).e).join(' ');el.querySelector('.hh').appendChild(f)}}
