/* Expédition dans le brouillard (étape B ; plan et décisions : docs/HANDOFF.md).
   Règles :
   - Une case est « découverte » (dans seen) ou « inconnue » (noire). Découverte et accessibilité sont deux choses : le terrain réel (pass) reste la seule règle de passage.
   - Un trajet classique (go / nextStep : 4 s par case, 2 s sur chemin) ne parcourt que des cases découvertes. Toucher une case inconnue : marche jusqu'à la lisière, puis fenêtre « Expédition ».
   - Expédition : le joueur choisit un nombre de CASES INCONNUES à explorer (EXP.opts). Chaque case inconnue ENTRÉE coûte EXP.game s de temps de jeu (t, crédité à l'arrivée ; l'horloge avance en douceur
     pendant les EXP.real s d'animation, sans jamais reculer) et révèle un disque de rayon EXP.rad ; les cases devenues découvertes se parcourent ensuite à la vitesse normale. Rien n'est révélé à l'avance.
   - Le planificateur (pathTo, mode 2) suppose l'inconnu franchissable et ne lit JAMAIS le terrain d'une case inconnue. Si la case suivante est en réalité infranchissable, elle seule est révélée (0 s) et la route est recalculée.
   - Interrompre : la case en cours se termine, puis le héros s'arrête (l'horloge ne recule pas). Pas de déviation du vent pendant une expédition.
   - Étape C : l'expédition (xped) et sa case en vol (trav) sont enregistrées avec la partie et reprises après une fermeture ou un retour au premier plan (section « Sauvegarde et reprise » plus bas).
     Rencontres et combats : étape D. */
let xpfx=null,xpMsg='',xpEnd=null,xpBusy=0,xpHid=0;   /* xpfx : anneau de révélation (dessin) ; xpMsg : bilan de fin d'expédition (journal) ; xpEnd : fin de la dernière expédition (rapport) ; xpBusy : rattrapage en cours ; xpHid : heure à laquelle la page est passée en arrière-plan */
const exDir=(dx,dy)=>['est','sud-est','sud','sud-ouest','ouest','nord-ouest','nord','nord-est'][Math.round(Math.atan2(dy,dx)/(Math.PI/4)+8)%8];
const exKnown=(x,y)=>seen.has(x+','+y);

/* Point d'entrée d'un toucher sur la carte (appelé par askTravel) : route selon ce qui est découvert. */
function exGo(x,y){if(C)return;const p=pathTo(x,y,2);if(!p)return log('Aucun chemin ne mène là-bas.');
const i=p.findIndex(([u,v])=>!exKnown(u,v));
if(i<0){xpend=null;return exWalk(p,0)}                  /* tout est découvert : marche classique */
if(i==0){xpend=null;return exSheet([x,y])}              /* déjà à la lisière : fenêtre d'expédition */
exPlan(x,y,p.slice(0,i))}

function exPlan(x,y,p){const b=map[py][px],zl=ZL[b],loot=LOOT[b],home=pathTo(START[0],START[1],1),w=[...new Set(p.map(([u,v])=>wxAt(u,v)).filter(Boolean).map(q=>q.t))],
key=x+','+y,known=exKnown(x,y),poiId=known&&poi.get(key),dest=known?(poiId?POI[poiId].n:regionName(x,y)):'case inconnue — cap '+exDir(x-px,y-py),
retour=home?home.length?'chemin connu de '+home.length+' case'+(home.length>1?'s':''):'tu es au village':'aucun chemin connu pour le retour';
const budgets=EXP.opts.map(n=>n+' case'+(n>1?'s':'')+' · '+fmt(n*EXP.game)).join(' / ');
zshow('🧭 Préparer le trajet',`<p class="hl">Position : ${regionName(px,py)}</p><p class="hl">Destination : ${dest}${known?' (connue)':' (cap, arrivée non garantie)'}</p><p>Approche jusqu’à la lisière : ${p.length} case${p.length>1?'s':''} connue${p.length>1?'s':''}, environ ${fmt(Math.round(costOf(p)*TRAVEL_S))}${w.length?' · météo à surveiller : '+w.map(k=>WX[k].n).join(', '):''}.</p><p>Zone connue : créatures niv. ${zl[0]}–${zl[1]} · butin possible en combat : ${loot[1]} ${loot[0]}. Au-delà de la lisière, terrain et ressources restent inconnus.</p><p class="sm">Retour : ${retour}. À la lisière, tu choisiras le budget : ${budgets} (temps de jeu).</p><p class="sm">Défaite : expédition interrompue, retour au village, PV à 50 % et 10 min de jeu; la récupération de première défaite suit les règles existantes.</p>`,
[['🚶 Aller à la lisière',()=>{zn.style.display='none';exApproach(x,y)}],['Annuler',()=>{zn.style.display='none';if(xpend){xpend=null;saveGame()}}]])}

function exApproach(x,y){if(C||trav)return;const p=pathTo(x,y,2);if(!p)return log('Aucun chemin ne mène là-bas.');
const i=p.findIndex(([u,v])=>!exKnown(u,v));
if(i<0){xpend=null;return exWalk(p,0)}
if(i==0){xpend=null;return exSheet([x,y])}
xpend=[x,y];exWalk(p.slice(0,i),1)}   /* la cible est enregistrée avant le départ vers la lisière */

function exPendingResume(){if(!xpend||trav||xped||C)return;exGo(xpend[0],xpend[1])}

function exWalk(p,edge){const n=p.length,c=costOf(p),st=[...new Set(p.map(([u,v])=>wxAt(u,v)).filter(Boolean).map(w=>w.t))];
go(p);trvWx=st.length?'⚠️'+st.map(k=>WX[k].e).join(''):'';
log((edge?'🚶 Vers la lisière des terres inconnues : ':'🚶 En route : ')+n+' case'+(n>1?'s':'')+', '+fmt(Math.round(c*TRAVEL_S))+'.'+(st.length?' ⚠️ '+st.map(k=>WX[k].n).join(', ')+' sur le trajet.':''))}

/* Fenêtre d'expédition : choix du nombre de cases inconnues (puces, mises à jour en place : reconstruire #zno ferait perdre les touchers rapides, garde-fou de touch.js). */
function exSheet(tg){if(C||zopen())return log('Tu es à la lisière des terres inconnues.');
let n=EXP.opts.includes(EXP.def)?EXP.def:EXP.opts[0];
zshow('🧭 Expédition',`<p>Tu es à la lisière des terres inconnues.</p><p class="hl">Cap : ${exDir(tg[0]-px,tg[1]-py)}</p><p>Combien de cases inconnues veux-tu explorer ?</p><div class="exc">${EXP.opts.map(o=>`<button type="button" data-n="${o}" aria-pressed="${o==n}"${o==n?' class="on"':''}>${o}</button>`).join('')}</div><p class="hl" id="exl" aria-live="polite"></p><p class="sm">Chaque case inconnue coûte ${fmt(EXP.game)} de temps de jeu et révèle les cases autour d'elle. Les cases déjà découvertes se parcourent en ${TRAVEL_S} s.</p><p class="sm">${exKnown(tg[0],tg[1])?'Tu t\'arrêtes en arrivant à ce lieu, ou dès que les cases choisies sont explorées.':'Tu avances dans ce cap jusqu\'à avoir exploré toutes les cases choisies.'} Tu peux arrêter quand tu veux.</p>${tipP('exp','💡 La brume cache des dangers : à chaque case inconnue, une rencontre peut survenir et le combat commence aussitôt. « Arrêter », dans la barre du bas, met fin à l\'expédition.')}`,
[['🔥 Explorer',()=>{zn.style.display='none';exStart(tg,n)}],['Annuler',()=>{zn.style.display='none'}]]);
const upd=()=>{$('exl').textContent='⏱ '+n+' case'+(n>1?'s':'')+' inconnue'+(n>1?'s':'')+' · '+fmt(n*EXP.game)+' de temps de jeu'};upd();
$('znd').onclick=e=>{const b=e.target.closest&&e.target.closest('[data-n]');if(!b)return;n=+b.dataset.n;$('znd').querySelectorAll('[data-n]').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});upd()}}

function exStart(tg,n){if(trav||C||xped)return;xped={sd:exSeed(),tg,n,k:0,lg:0,nw:0,stop:0,pz:0,from:[px,py],s0:seen.size,t0:t,ne:0,en:null,pl:exKnown(tg[0],tg[1])?1:0};xpEnd=null;xpend=null;rtRes=null;
$('tv').style.display='flex';log('🔥 Tu allumes ta torche et t\'enfonces dans l\'inconnu.');exNext();xpMsg='';tickTravel();dscRender();saveGame()}

/* Prépare la case suivante (ou termine). Appelée au départ, puis à chaque arrivée d'une case d'expédition. Chaque case est une « jambe » d'un seul trav (q vide) : u = case inconnue entrée, g = secondes de jeu créditées. */
function exNext(){if(C)return;const e=xped;if(!e)return;
if(e.stop)return exEnd('stop');
if(e.pl&&px==e.tg[0]&&py==e.tg[1])return exEnd('but');   /* destination = un lieu DÉJÀ découvert (quête) : on s'arrête en y arrivant ; une destination inconnue n'est qu'un cap */
if(e.k>=e.n)return exEnd('n');
let nx=null;
for(let g=0;g<80&&!nx;g++){let p=px==e.tg[0]&&py==e.tg[1]?null:pathTo(e.tg[0],e.tg[1],2);
if(!p&&exAim())p=pathTo(e.tg[0],e.tg[1],2);   /* destination atteinte ou barrée (eau découverte) : l'expédition continue vers la case inconnue la plus dans le cap (exAim) */
if(!p)return exEnd('bloque');const c=p[0];
if(exKnown(c[0],c[1])||pass(c[0],c[1]))nx=c;
else{seen.add(c[0]+','+c[1]);dirty=1;log('🌊 Un obstacle barre la route : tu cherches un passage.')}}   /* case inconnue infranchissable : elle seule est révélée, sans coût */
if(!nx)return exEnd('bloque');
const u=!exKnown(nx[0],nx[1]),pv=trav,dur=u?EXP.real*1000:TRAVEL_S*1000*sc(px,py,nx[0],nx[1]);
trav={x:nx[0],y:nx[1],q:[],t0:pv?pv.t0+pv.dur:Date.now(),dur,tot:dur,done:0,dest:e.tg,re:false,ex:1,u:u?1:0,g:u?EXP.game:null}}   /* la case suivante commence EXACTEMENT là où la précédente finit : la frise ne dépend pas du moment où on la regarde (étape C) */

/* Cap. Le joueur choisit un NOMBRE de cases inconnues, pas un point d'arrivée : quand la destination est atteinte ou barrée, l'expédition ne s'arrête pas, elle vise la case inconnue la plus « dans le cap »
   (cap = du départ vers la destination), atteinte par les seules cases DÉCOUVERTES et franchissables (contournement par le connu). Seul « plus aucune case inconnue accessible » l'arrête (exEnd('bloque')).
   Déterministe (ordre fixe, égalités tranchées par les coordonnées, pas de Math.hypot) et sans fuite : seules seen et pass() sur des cases découvertes sont lues. La nouvelle cible est enregistrée dans xped.tg. */
function exAim(){const e=xped;let dx=e.tg[0]-e.from[0],dy=e.tg[1]-e.from[1];const l=Math.sqrt(dx*dx+dy*dy)||1;dx/=l;dy/=l;
const D=new Map([[px+','+py,0]]),Q=[[px,py]];let bs=null;
for(let i=0;i<Q.length;i++){const[a,b]=Q[i],d=D.get(a+','+b);
for(const[ux,uy]of A4){const u=a+ux,v=b+uy;if(u<0||v<0||u>=N||v>=N)continue;const k=u+','+v;
if(seen.has(k)){if(!D.has(k)&&pass(u,v)){D.set(k,d+1);Q.push([u,v])}continue}
const fx=u-px,fy=v-py,s=fx*dx+fy*dy-.5*Math.abs(fx*dy-fy*dx)-.3*(d+1);   /* en avant − écart latéral / 2 − distance × 0,3 */
if(!bs||s>bs.s+1e-9||(s>bs.s-1e-9&&(v<bs.y||v==bs.y&&u<bs.x)))bs={s,x:u,y:v}}}
if(!bs)return false;e.tg=[bs.x,bs.y];e.pl=0;return true}

function exEnd(why){if(C||!xped)return;const e=xped;xped=null;xpend=null;trav=null;$('tv').style.display='none';$('tvc').textContent='Annuler';$('znv').textContent='';trvWx='';
const k=e?e.k:0,nw=e?seen.size-e.s0:0,dt=e?Math.round(t-e.t0):0,pl=(n,s)=>n+' '+s+(n>1?'s':''),
sum=k?pl(k,'case')+' inconnue'+(k>1?'s':'')+' explorée'+(k>1?'s':'')+', '+pl(nw,'case')+' révélée'+(nw>1?'s':'')+', '+fmt(dt)+' de temps de jeu.':'',
head={but:'🎯 Tu atteins ta destination.',n:'🔥 Expédition terminée.',stop:'🛑 Expédition interrompue.',bloque:'🚧 Tu ne peux plus avancer : tout ce qui est accessible est déjà découvert.'}[why]||'Expédition terminée.';
xpMsg=head+(sum?' '+sum:'');xpEnd={why,k,nw,dt};log(xpMsg);dscRender()}

function exStop(){if(C||!xped||xped.stop||xped.en)return;xped.stop=1;log('🛑 La case en cours se termine, puis tu t\'arrêtes.');saveGame()}   /* la demande d'arrêt survit à une fermeture */

/* Case inconnue atteinte : révèle le disque de rayon EXP.rad (seul endroit où l'expédition découvre quelque chose) et lance l'anneau de révélation. */
function exReveal(){const n0=seen.size;revealAt(px,py,EXP.rad);if(xped){xped.k++;xped.nw+=seen.size-n0}xpfx={x:px,y:py,ts:performance.now()}}

/* ---- Étape C : sauvegarde et reprise ----
   L'expédition (xped) et sa case en vol (trav, avec ex / u / g) sont enregistrées avec la partie. À la réouverture (loadGame) et au retour au premier plan (visibilitychange, pageshow), exResume rattrape en UN lot les cases arrivées
   à échéance depuis l'heure réelle de départ de la case en cours, puis fait UNE sauvegarde. Rien ne tourne en arrière-plan (iOS suspend la page) : tout est recalculé à la reprise, à partir des horodatages.
   Garanties (tests/resume.test.js) :
   · aucun temps gratuit : le temps de jeu t n'est crédité que par les cases terminées (registre), jamais par « maintenant − départ » ; une absence plus longue que l'expédition ne rapporte rien de plus ;
   · exactitude : exCore() est la seule arrivée d'une case d'expédition (en direct comme en rattrapage) ; le planificateur est déterministe ; les dégâts de tempête viennent de la graine xped.sd et de l'heure de jeu, pas de Math.random :
     fermer le jeu à n'importe quel moment donne le même état final qu'une expédition jouée sans interruption ;
   · aucun doublon : temps, position, découvertes, k et lg sont écrits dans la même sauvegarde ; une écriture ratée redonne, à la réouverture suivante, exactement le même résultat ;
   · une sauvegarde douteuse (xpedNorm, travNorm, xpedFit) abandonne l'expédition sans rien perdre d'autre ; une horloge d'appareil reculée donne 0 case (travNorm borne t0 à l'heure actuelle). */
const EXMAX=600;   /* garde-fou : au plus 600 cases par rattrapage (une expédition en compte bien moins) */
const exSeed=()=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]}catch(e){return(Math.random()*4294967296)>>>0}};
/* Hasard de l'expédition : dérivé de la graine, du n° de case (lg) et d'un sel, jamais de Math.random → même résultat en direct, après une fermeture ou un rechargement. */
const exRnd=(i,s)=>{let h=(xped.sd^Math.imul(i+1,0x9E3779B1)^Math.imul(s+1,0x85EBCA6B))>>>0;h=Math.imul(h^h>>>16,0x45D9F3B)>>>0;h=Math.imul(h^h>>>16,0x45D9F3B)>>>0;return((h^h>>>16)>>>0)/4294967296};
/* Dégâts de tempête sur la case atteinte : météo à l'heure de jeu EXACTE de la case (21600 + t, après crédit), montant tiré de la graine. */
function exStorm(){const w=wxAt(px,py,21600+t);if(!w||!WX[w.t].dmg||C)return'';const[a,b]=WX[w.t].dmg,d=a+Math.floor(exRnd(xped.lg,1)*(b-a+1));P.hp=Math.max(1,P.hp-d);return WX[w.t].e+' '+WX[w.t].n+' : −'+d+' PV'}
/* ---- Étape D1 : rencontres ----
   À chaque case inconnue ENTRÉE (exCore) : tirage d'une rencontre selon le biome (EXP.enc). Le tirage est PUR (graine xped.sd, n° de case lg, biome, niveau du héros ; jamais Math.random) : même résultat en direct, après une fermeture ou un rechargement.
   Une rencontre arrête l'expédition sur-le-champ : xped.en = {b, m:[[n° de ligne de MON[b], niveau], …]} (enregistré) et AUCUNE case en vol (trav = null) : rien ne s'écoule, le rattrapage s'arrête là et attend. Le combat démarre AUSSITÔT (exAuto, sans bouton) ; le bouton ⚔️ du bas (« COMBAT ! ») ne reste qu'en filet de sécurité.
   Victoire : fin() (combat.js) marque la rencontre faite (xped.en = null) dans la MÊME sauvegarde que le butin ; exAfter() reprend l'expédition à la case suivante. Défaite : cont (combat.js) → village, expédition annulée (règles de lose()). */
function exEnc(b,i){const E=EXP.enc,p=E&&E.p&&E.p[b];if(!p||xped.ne>=E.max||exRnd(i,2)>=p)return null;
const zl=ZL[b],pool=MON[b],n=Math.min((E.mx&&E.mx[b])||3,1+Math.floor(exRnd(i,3)*2)+(P.lv>2?1:0)),m=[];   /* nombre d'ennemis comme startCombat (1-2 aux niv. 1-2, 2-3 ensuite), plafonné par biome */
for(let j=0;j<n;j++)m.push([Math.floor(exRnd(i,4+j)*pool.length),Math.max(1,Math.min(zl[0]+Math.floor(exRnd(i,7+j)*(zl[1]-zl[0]+1)),P.lv+2))]);   /* niveau : tirage de zone plafonné à niveau du héros + 2, SANS plancher de zone (sinon : forêt niv. 10 et montagne niv. 15 pour un héros niv. 5) */
return{b,m}}
/* Lance le combat de la rencontre en attente (par exAuto ; le bouton « COMBAT ! » n'est que le filet de sécurité) : mêmes monstres et mêmes niveaux qu'au tirage (enregistrés). */
function exFight(){const e=xped&&xped.en;if(!e||C)return;startCombat(e.b,{en:e.m.map(([i,l])=>[MON[e.b][i],l]),xr:1})}
/* Combat instantané : une rencontre en attente démarre tout de suite, sans bouton. On ferme d'abord ce qui est ouvert (fenêtre sans lancer son « après », panneau Sac / Carte…, écran d'export) pour que le combat passe au premier plan.
   Appelée après hud() : xped.en est déjà enregistré, fermer le jeu en plein combat redonne la même rencontre (saveGame est bloqué pendant un combat). */
function exAuto(){if(!xped||!xped.en||C)return;
if(zopen()){zn.style.display='none';after=null}
if(tab){tab=null;panel()}
if(!$('sio').hidden)sioClose();
exFight()}
/* Victoire (appelée par fin() AVANT saveGame(1)) : la rencontre est « faite » dans la même écriture que le butin. */
function exWon(){if(xped)xped.en=null}
/* Après la victoire (cont) : l'expédition reprend exactement où elle s'était arrêtée (case suivante, ou fin si le budget ou la cible sont atteints). */
function exAfter(){if(!xped||xped.en)return;exNext();if(trav){$('tv').style.display='flex';tickTravel();log('🔥 Tu reprends ton expédition.')}else xpMsg=''}
/* Interface d'une rencontre en attente (appelée par hud) : bouton du bas « COMBAT ! » et barre de voyage (sans case en vol, tickTravel ne la dessine pas). */
function exEncUi(){const w=!!(xped&&xped.en),c=$('co'),lab=w?'⚔️ COMBAT !':'⚔️ Combat';if(c.textContent!=lab)c.textContent=lab;c.classList.toggle('enc',w);
if(w){$('tv').style.display='flex';$('tvt').textContent='⚔️ Une rencontre ! Touche COMBAT !';$('tvb').style.width='100%';$('tvc').style.display='none'}else if($('tvc').style.display)$('tvc').style.display=''}
/* Arrivée d'une case d'expédition SANS effet d'interface : temps de jeu (registre), position, biome, révélation (case inconnue), tempête, puis case suivante ou fin. Source unique : exArrive (en direct) et exCatchUp (rattrapage). */
function exCore(){if(C||!trav||!trav.ex)return null;const L=trav;t+=L.g!=null?L.g:L.dur/1000;px=L.x;py=L.y;const b=map[py][px],zc=b!=lastB;lastB=b;vis[b]=1;
if(L.u)exReveal();
const hit=exStorm(),en=L.u?exEnc(b,xped.lg):null;xped.lg++;
if(en){xped.en=en;xped.ne++;trav=null;return{hit,zc,b,enc:1}}   /* rencontre : l'expédition s'arrête ici, aucune case en vol */
exNext();return{hit,zc,b}}
/* Arrivée en direct : exCore, puis les effets d'interface d'une arrivée (quêtes, lieux, HUD et sauvegarde, journal). */
function exArrive(){if(C||!trav||!trav.ex)return;const c=exCore();if(c.hit){const m=$('mp');m.classList.remove('hit');void m.offsetWidth;m.classList.add('hit')}
quests();const dn=dscArrive(c.zc),mm=xpMsg;xpMsg='';hud();
log(c.enc?[c.hit,dn,'⚔️ Une rencontre te barre la route !'].filter(Boolean).join(' · '):mm?[c.hit,mm,dn].filter(Boolean).join(' · '):c.hit&&dn?c.hit+' · '+dn:c.hit||dn||B[c.b].n+' — '+AMB[c.b][Math.floor(Math.random()*2)]);
if(c.enc)exAuto()}   /* rencontre : hud() vient d'enregistrer xped.en, le combat démarre aussitôt */
/* Rattrapage : termine, dans l'ordre, toutes les cases dont l'heure de fin est passée. Ni HUD, ni sauvegarde, ni journal par case. */
function exCatchUp(now){const r={legs:0,hits:[],zc:false};if(C)return r;let g=0;
while(xped&&trav&&trav.ex&&now>=trav.t0+trav.dur&&g<EXMAX){const c=exCore();g++;r.legs++;if(c.hit)r.hits.push(c.hit);if(c.enc)r.enc=1;r.zc=r.zc||c.zc}
if(g>=EXMAX&&xped)exEnd('bloque');return r}
/* Rapport d'expédition (fenêtre) : ce qui s'est passé pendant l'absence. b = état avant le rattrapage. */
function exReport(b,r,away){const e=xpEnd,dk=(e?e.k:xped.k)-b.k,dn=seen.size-b.nw,dt=Math.round(t-b.t),dh=b.hp-P.hp,pl=(n,s)=>n+' '+s+(n>1?'s':''),
st=xped&&xped.en?'⚔️ Une rencontre te barre la route : le combat commence dès que tu fermes ce rapport !':e?({but:'🎯 Tu as atteint ta destination.',n:'🔥 Ton expédition est terminée.',stop:'🛑 Ton expédition s\'est arrêtée, comme demandé.',bloque:'🚧 Tu ne peux plus avancer : tout ce qui est accessible est déjà découvert, l\'expédition s\'est arrêtée.'}[e.why]||'Ton expédition est terminée.'):'🔥 Ton expédition continue : case '+exCase()+'/'+xped.n+'.';
zshow('🧭 Rapport d\'expédition','<p class="hl">'+(away>3000?'Pendant ton absence ('+fmt(Math.round(away/1000))+') :':'Pendant ce temps :')+'</p><p>🗺️ '+pl(dk,'case')+' inconnue'+(dk>1?'s':'')+' explorée'+(dk>1?'s':'')+' · '+pl(dn,'case')+' révélée'+(dn>1?'s':'')+'</p><p>⏱ +'+fmt(dt)+' de temps de jeu</p>'+(dh>0?'<p class="bad">🌩️ −'+dh+' PV (météo)</p>':'')+'<p class="hl">'+st+'</p>',xped&&xped.en?[['⚔️ Au combat !',()=>{zclose();exAuto()}]]:[['Continuer',zclose]])}   /* rencontre en attente : fermer le rapport lance le combat */
/* Reprise (réouverture, retour au premier plan, case en retard) : rattrapage en un lot, effets d'interface UNE fois, UNE sauvegarde (hud). away = durée d'absence en ms (pour le rapport). */
function exResume(away){if(!xped||xpBusy||C)return;xpBusy=1;try{
const now=Date.now(),b={t,nw:seen.size,hp:P.hp,k:xped.k};xpEnd=null;
if(!trav&&!xped.en)exNext();   /* la case en vol est perdue (sauvegarde abîmée) : on replanifie depuis la case actuelle */
const r=exCatchUp(now);xpfx=null;
let rp=0;   /* rp : le rapport d'expédition est ouvert (il lance le combat à sa fermeture) */
if(r.legs){quests();const dn=dscArrive(r.zc);log([r.hits[r.hits.length-1],xped?(xped.en?'⚔️ Une rencontre te barre la route !':'🔥 Expédition '+exCase()+'/'+xped.n+'.'):xpMsg,dn].filter(Boolean).join(' · '));xpMsg='';if((r.legs>=2||r.enc)&&!zopen()){exReport(b,r,away);rp=1}}
$('tv').style.display=trav||xped&&xped.en?'flex':'none';if(trav)tickTravel();hud();   /* hud() = l'unique sauvegarde du rattrapage */
if(xped&&xped.en&&!rp)exAuto()}finally{xpBusy=0}}   /* rencontre en attente SANS rapport ouvert (déjà enregistrée dans la sauvegarde, ou autre fenêtre ouverte) : le combat démarre aussitôt ; avec le rapport : à sa fermeture */
/* Format enregistré (ajouté à la partie, champ facultatif) : xped = l'expédition ; sa case en vol est dans trav (travPack / travNorm). pz (pause pendant un combat) n'est jamais enregistré. */
const xpedPack=()=>xped?{v:1,sd:xped.sd,tg:xped.tg,n:xped.n,k:xped.k,lg:xped.lg,nw:xped.nw,stop:xped.stop?1:0,from:xped.from,s0:xped.s0,t0:xped.t0,ne:xped.ne||0,en:xped.en||null,pl:xped.pl?1:0}:null;
function xpedNorm(v){try{if(!v||typeof v!='object'||v.v!==1)return null;
const cell=c=>Array.isArray(c)&&c.length==2&&Number.isInteger(c[0])&&Number.isInteger(c[1])&&c[0]>=0&&c[1]>=0&&c[0]<N&&c[1]<N,int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
if(!cell(v.tg)||!cell(v.from)||!int(v.sd,0,4294967295)||!int(v.n,1,99)||!int(v.k,0,v.n)||!int(v.lg,0,100000)||!int(v.nw,0,N*N)||!int(v.s0,0,N*N)||!Number.isFinite(v.t0)||v.t0<0)return null;
const ne=v.ne===undefined?0:v.ne,pl=v.pl===undefined?0:v.pl;if(!int(ne,0,99)||!int(pl,0,1))return null;   /* champs facultatifs de D1 : absents d'une sauvegarde de l'étape C */
let en=null;if(v.en!=null){const q=v.en;if(!q||typeof q!='object'||typeof q.b!='string'||!Object.prototype.hasOwnProperty.call(MON,q.b)||!Array.isArray(q.m)||q.m.length<1||q.m.length>3||!q.m.every(a=>Array.isArray(a)&&a.length==2&&int(a[0],0,MON[q.b].length-1)&&int(a[1],1,99)))return null;en={b:q.b,m:q.m.map(a=>[a[0],a[1]])}}
return{sd:v.sd,tg:[v.tg[0],v.tg[1]],n:v.n,k:v.k,lg:v.lg,nw:v.nw,stop:v.stop?1:0,from:[v.from[0],v.from[1]],s0:v.s0,t0:v.t0,pz:0,ne,en,pl}}catch(e){return null}}
/* Cohérence entre l'expédition et la case en vol, une fois px, py et trav posés (appelée par loadGame). Au moindre doute : pas d'expédition (temps, découvertes et position enregistrés sont gardés). */
function xpedFit(xv){if(!xv){if(trav&&trav.ex)trav=null;return null}
if(trav&&(!trav.ex||Math.abs(trav.x-px)+Math.abs(trav.y-py)!==1)){trav=null;return null}
if(xv.en&&(trav||map[py][px]!==xv.en.b)){trav=null;return null}   /* rencontre en attente : aucune case en vol, et le héros est sur la case du tirage (même biome) */
return xv}
/* Retour au premier plan : le rattrapage se fait au moment où la page redevient visible (la fermeture, elle, est reprise par loadGame). */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden')xpHid=Date.now();else{exResume(xpHid?Date.now()-xpHid:0);xpHid=0}});
addEventListener('pageshow',e=>{if(e.persisted){exResume(xpHid?Date.now()-xpHid:0);xpHid=0}});

/* Suivi de la progression (barre de voyage, en-tête de panneau, fenêtre ouverte). */
const exCase=()=>xped?Math.min(xped.n,xped.k+(trav&&trav.u?1:0)):0;
const exTag=()=>'🔥 '+exCase()+'/'+xped.n;
const exTxt=()=>xped.stop?'🛑 Arrêt après cette case':'🔥 Expédition '+exCase()+'/'+xped.n+' · '+(xped.pl?'destination':'cap '+exDir(xped.tg[0]-px,xped.tg[1]-py));
const exPct=el=>Math.min(100,(xped.k+(trav&&trav.u?Math.min(1,el/trav.dur):0))/xped.n*100);
const xpendPack=()=>Array.isArray(xpend)?[xpend[0],xpend[1]]:null;
function xpendNorm(v){return Array.isArray(v)&&v.length===2&&Number.isInteger(v[0])&&Number.isInteger(v[1])&&v[0]>=0&&v[1]>=0&&v[0]<N&&v[1]<N?[v[0],v[1]]:null}

/* Dessin (appelés par mdraw) : torche procédurale (halo, manche, flamme, étincelles : aucune image, aucun filtre) et anneau de révélation. Mouvement réduit : halo fixe, ni étincelles ni anneau. */
const exRM=()=>typeof matchMedia=='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function torchDraw(ts,k,pcx,pcy,by){cx.save();const rm=exRM(),fl=rm?1:.85+.15*Math.sin(ts/85)+.08*Math.sin(ts/37),R=k*2.6;
let g=cx.createRadialGradient(pcx,pcy,k*.15,pcx,pcy,R);g.addColorStop(0,'rgba(255,170,70,'+.34*fl+')');g.addColorStop(.45,'rgba(255,130,40,'+.14*fl+')');g.addColorStop(1,'rgba(255,110,30,0)');cx.fillStyle=g;cx.fillRect(pcx-R,pcy-R,R*2,R*2);
const dir=(typeof ARTS!='undefined'&&ARTS.md)||1,fx=pcx+dir*k*.34,fy=by-k*.12,h=k*(.2+.05*fl);
cx.strokeStyle='#4a3320';cx.lineWidth=Math.max(2,k*.06);cx.lineCap='round';cx.beginPath();cx.moveTo(fx,fy+k*.14);cx.lineTo(fx,fy);cx.stroke();
[[h,'rgba(255,120,30,.95)',.075],[h*.62,'rgba(255,215,120,.95)',.045]].forEach(([hh,c,w])=>{cx.fillStyle=c;cx.beginPath();cx.moveTo(fx,fy-hh);cx.quadraticCurveTo(fx+k*w*1.6,fy-hh*.35,fx,fy+k*.02);cx.quadraticCurveTo(fx-k*w*1.6,fy-hh*.35,fx,fy-hh);cx.fill()});
if(!rm)for(let i=0;i<3;i++){const f=(ts/700+i/3)%1;cx.fillStyle='rgba(255,200,100,'+.8*(1-f)+')';cx.fillRect(fx+Math.sin(ts/230+i*2)*k*.1,fy-h-f*k*.4,2,2)}cx.restore()}
function exFx(ts,k){if(!xpfx)return;const f=(ts-xpfx.ts)/900;if(f>=1||exRM()){xpfx=null;return}if(f<0)return;
cx.save();cx.strokeStyle='rgba(255,190,100,'+.6*(1-f)+')';cx.lineWidth=2;cx.beginPath();cx.arc((xpfx.x-camx+.5)*k,(xpfx.y-camy+.5)*k,(EXP.rad+.5)*k*(.3+.7*f),0,7);cx.stroke();cx.restore()}
