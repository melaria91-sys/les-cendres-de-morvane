/* Écran de choix de classe et lancement de la partie. Si une partie existe (ou si la mémoire de l'appareil ne répond pas), il faut toucher deux fois : l'ancienne est alors mise de côté (copie vérifiée, backupSave dans game/save.js ; sinon la nouvelle partie n'est pas lancée), jamais effacée sans prévenir. */
let csArmed=null,csArmT=0;
const CSB=[...document.querySelectorAll('.cls[data-c]')];
let csSelected=null;
const CSINFO={
g:{main:'Force',attack:'Corps à corps',perks:c=>['Très résistant : '+c.hp+' PV et '+fmtN(c.a/2)+' points d’armure pour encaisser les coups.','Combat au corps à corps avec une épée et un bouclier.','La Force renforce ses sorts de dégâts.']},
a:{main:'Dextérité',attack:'À distance',perks:(c,at)=>['Attaque de loin avec son arc, sur une portée de '+at.a+' à '+at.b+' cases.','Sa Dextérité améliore sa précision et son esquive.','Plus fragile : '+c.hp+' PV et '+fmtN(c.a/2)+' point d’armure.']}}
CSINFO.m={main:'Dextérité',attack:'Magie à portée modérée',perks:c=>['Deux voies : Arcaniste des runes ou Tisseur de cendres.','Sorts de contrôle, protections, invocations et zones persistantes.','Fragile au contact : '+c.hp+' PV et '+fmtN(c.a/2)+' point d’armure.']};
const CSDETAIL=$('classDetails'),CSSTATS=$('classStats'),CSPERKS=$('classPerks'),CSCONFIRM=$('classConfirmBtn'),CSCONFIRMLABEL=$('classConfirmLabel');
function csDisarm(){csArmed=null;csSelected=null;CSB.forEach(b=>{b.classList.remove('selected');b.setAttribute('aria-expanded','false')});if(CSDETAIL)CSDETAIL.hidden=true;if(CSCONFIRM){CSCONFIRM.disabled=true;CSCONFIRM.classList.remove('warning')}if(CSCONFIRMLABEL)CSCONFIRMLABEL.textContent='Choisis une classe'}
function csSelect(k){const c=CL[k],info=CSINFO[k];if(!c||!info)return;csDisarm();csSelected=k;
CSB.forEach(b=>{const selected=b.dataset.c==k;b.classList.toggle('selected',selected);b.setAttribute('aria-expanded',String(selected))});
const at=SP[k][0],range=at.a==at.b?(at.a==1?'Au contact':'Portée '+at.a):'Portée '+at.a+'–'+at.b;
CSDETAIL.hidden=false;$('classDetailsTitle').textContent=c.n;
CSSTATS.innerHTML='<div class="class-stat"><b>'+info.main+'</b><span>'+fmtN(c[info.main=='Force'?'f':'d'])+'</span></div>'
+'<div class="class-stat"><b>Armure</b><span>'+fmtN(c.a/2)+'</span></div>'
+'<div class="class-stat"><b>Points de vie</b><span>'+c.hp+' PV</span></div>'
+'<div class="class-stat class-stat-attack"><b>Attaque physique · '+info.attack+'</b><span>'+at.n+' · '+at.d[0]+'–'+at.d[1]+' dégâts · '+at.pa+' PA · '+range+'</span></div>';
CSPERKS.innerHTML=info.perks(c,at).map(p=>'<li>'+p+'</li>').join('');
CSCONFIRM.disabled=false;CSCONFIRMLABEL.textContent='Choisir '+c.n;
if(CSDETAIL.scrollIntoView)CSDETAIL.scrollIntoView({block:'nearest',behavior:'smooth'})}
function csConfirm(){if(!csSelected)return;const k=csSelected,s=csGuard();
if(s&&csArmed!=k){csArmed=k;csArmT=Date.now();CSCONFIRMLABEL.textContent=s;CSCONFIRM.classList.add('warning');return}
if(s&&Date.now()-csArmT<450)return;csStart(k)}
function csIntro(){zshow('🏚️ Cendrebourg','<p>Tu t\'éveilles aux portes du village, la gorge pleine de cendre. Tu ne te souviens que d\'une cloche : un seul coup, puis le noir.</p><p>Cendrebourg est debout, mais muet : des volets clos, pas un chant, pas un rire. Sur la place, un vieil homme t\'observe depuis le puits. <b>Aldric</b>, le maire. Il déroule un parchemin rongé par la cendre.</p><canvas id="csm" class="csm" width="640" height="420" role="img" aria-label="Parchemin d\'Aldric : Cendrebourg et ses champs, entourés de brume. Des points d\'interrogation rouges marquent des lieux à trouver."></canvas><p>« Voilà tout ce que Cendrebourg connaît du Val, étranger : le village, quelques sillons. Le reste se perd dans la brume. Ces points rouges, ce sont les lieux que les rescapés ont cités avant de se taire. »</p><p class="hl">🧭 Pour t\'enfoncer dans la brume, touche une case sombre de la carte : tu partiras en expédition.</p><p class="intro-note">👴 Plus tard, tu pourras parler à Aldric au village.</p>',[['Explorer les environs du village',zclose]],'intro');csMap($('csm'))}
/* Étape E : parchemin d'Aldric dessiné au canevas (aucune image). Il montre ce que le village connaît au départ : village et champs voisins en clair, brume hachurée partout ailleurs, un « ? » rouge à chaque lieu du Val que les quêtes feront découvrir (positions réelles, lues dans seen / map / PSET), puis titre, boussole et légende.
   Jamais Math.random : le hasard du jeu (combats, butin) ne doit pas bouger ; petit générateur à graine fixe pour les irrégularités du dessin. Canevas 640×420 = 320×210 logiques ×2. */
function csMap(cv){const c=cv&&cv.getContext&&cv.getContext('2d');if(!c)return;
const W=320,H=210,K=17,mx=x=>16+(x+.5)*K,my=y=>16+(y+.5)*K,INK='#2c1f13',BASE='#c2ad80',RED='#8a2c1e';let q=7;const rn=()=>(q=q*16807%2147483647)/2147483647;
c.scale(2,2);
c.beginPath();c.moveTo(0,3);for(let x=0;x<=W;x+=14)c.lineTo(x,rn()*4);for(let y=0;y<=H;y+=14)c.lineTo(W-rn()*4,y);for(let x=W;x>=0;x-=14)c.lineTo(x,H-rn()*4);for(let y=H;y>=0;y-=14)c.lineTo(rn()*4,y);c.closePath();c.clip();   /* bord déchiré */
c.fillStyle=BASE;c.fillRect(0,0,W,H);
c.save();c.beginPath();c.rect(10,10,200,200);c.clip();c.strokeStyle='rgba(58,42,28,.4)';c.lineWidth=1;c.beginPath();for(let i=10;i<=410;i+=5){c.moveTo(i-200,210);c.lineTo(i,10)}c.stroke();const f=c.createLinearGradient(184,0,210,0);f.addColorStop(0,'rgba(194,173,128,0)');f.addColorStop(1,BASE);c.fillStyle=f;c.fillRect(184,10,26,200);   /* brume : hachures partout (bord droit adouci)... */
c.fillStyle=BASE;c.shadowColor=BASE;c.shadowBlur=8;seen.forEach(k=>{const[x,y]=k.split(',').map(Number);c.fillRect(mx(x)-K/2,my(y)-K/2,K,K)});c.shadowBlur=0;c.restore();   /* ... effacées sous les cases connues */
for(let i=0;i<16;i++){c.fillStyle='rgba(110,80,40,'+(.05+rn()*.06)+')';c.beginPath();c.arc(rn()*W,rn()*H,6+rn()*16,0,7);c.fill()}   /* taches */
seen.forEach(k=>{const[x,y]=k.split(',').map(Number),a=mx(x),b=my(y);
if(map[y][x]=='v'){if(x==START[0]&&y==START[1])return;const j=rn()*3-1.5;c.fillStyle=INK;c.fillRect(a-4+j,b-1,8,6);c.beginPath();c.moveTo(a-6+j,b-1);c.lineTo(a+j,b-7);c.lineTo(a+6+j,b-1);c.closePath();c.fill()}   /* maisons */
else{c.strokeStyle='rgba(60,44,28,.4)';c.beginPath();for(let i=0;i<3;i++){c.moveTo(a-6,b-4+i*4);c.lineTo(a+6,b-4+i*4)}c.stroke()}});   /* sillons */
c.fillStyle=RED;c.beginPath();c.moveTo(mx(START[0]),my(START[1])-5);c.lineTo(mx(START[0])+4,my(START[1]));c.lineTo(mx(START[0]),my(START[1])+5);c.lineTo(mx(START[0])-4,my(START[1]));c.fill();   /* toi */
c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
const say=(s,x,y,f,col)=>{c.font=f;c.lineWidth=4;c.strokeStyle=BASE;c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)};
say('Cendrebourg',mx(3)+8,my(6)+17,'italic 13px Georgia,serif',INK);
PSET.forEach(([x,y])=>{if(!seen.has(x+','+y))say('?',mx(x)+rn()*4-2,my(y)+rn()*4-2,'700 16px Georgia,serif',RED)});   /* lieux à trouver */
say('Le Val',266,32,'italic 700 22px Georgia,serif',INK);
c.strokeStyle=INK;c.lineWidth=1.2;c.beginPath();c.moveTo(266,70);c.lineTo(266,112);c.moveTo(244,90);c.lineTo(288,90);c.stroke();c.fillStyle=RED;c.beginPath();c.moveTo(266,62);c.lineTo(271,78);c.lineTo(261,78);c.closePath();c.fill();say('N',266,54,'italic 13px Georgia,serif',INK);   /* boussole */
c.textAlign='left';c.lineWidth=1;c.strokeStyle=INK;c.fillStyle=BASE;c.fillRect(230,128,13,12);c.strokeRect(230,128,13,12);c.beginPath();c.rect(230,146,13,12);c.stroke();c.save();c.clip();c.beginPath();for(let i=0;i<4;i++){c.moveTo(230+i*5-6,158);c.lineTo(230+i*5+6,146)}c.stroke();c.restore();   /* légende : clair / hachuré */
c.fillStyle=INK;c.font='italic 13px Georgia,serif';c.fillText('connu',250,134);c.fillText('brume',250,152);c.fillText('lieu cité',250,170);c.fillText('toi',250,188);c.fillStyle=RED;c.font='700 16px Georgia,serif';c.fillText('?',232,170);c.beginPath();c.moveTo(236.5,182);c.lineTo(240.5,188);c.lineTo(236.5,194);c.lineTo(232.5,188);c.fill();
const g=c.createRadialGradient(W/2,H/2,H*.4,W/2,H/2,W*.68);g.addColorStop(0,'rgba(30,18,8,0)');g.addColorStop(1,'rgba(30,18,8,.6)');c.fillStyle=g;c.fillRect(0,0,W,H);c.strokeStyle='rgba(44,31,19,.6)';c.lineWidth=1;c.strokeRect(6.5,6.5,W-13,H-13)}   /* bords brûlés et cadre */
function csStart(k){const c=CL[k];if(!backupSave())return;csDisarm();SID=svNewId();
P={cls:k,n:c.n,lv:1,xp:0,ecu:ECU_START,hp:c.hp,mp:c.mp,eq:{},bn:{},mt:{},shop:{},contracts:{},ecuRewards:{},recoveryUsed:0,recoveryPending:0,tips:{intro:1},spec:null,learned:{}};ecoShopNorm();ecoContractNorm();recalc();inv=c.inv.map(i=>[...i]);
amb();$('cs').style.display='none';vis.v=1;startReveal();fit();hud();draw();log('Tu t\'éveilles aux portes du village. Les terres sombres t\'attendent.');csIntro()}
CSB.forEach(b=>b.onclick=()=>csSelect(b.dataset.c));
if(CSCONFIRM)CSCONFIRM.onclick=csConfirm;
