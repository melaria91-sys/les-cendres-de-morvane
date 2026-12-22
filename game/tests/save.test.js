'use strict';
/* Sauvegardes — phase corrective A (fiabilisation). Vérifie, avec le VRAI code du jeu (jsdom), que la progression survit à « fermer puis rouvrir »
   et qu'aucune erreur de stockage ne provoque de remise à zéro silencieuse. « Fermer puis rouvrir » = nouvelle page, même stockage (reopen).
   Usage : node tests/save.test.js [racine]   (une racine différente, p. ex. l'ancien code, permet de vérifier que ces tests détectent bien les défauts d'origine)
   Sections : [1] format · [2] aller-retour · [3] tous les systèmes · [4] cas d'erreur · [5] défauts relevés à l'audit · [6] voyage en cours · [7] interface. */
const {loadGame}=require('./harness.js'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const K='morvane_save_v2',KC=K+'_copie',KB=K+'_secours',KB2=K+'_secours2',KX=K+'_illisible';
const G=(seed=1,save,extra)=>loadGame(root,{seed,save,...extra});
const J=(g,code)=>JSON.parse(g.ev('JSON.stringify('+code+')'));
const dom=g=>g.w.document,el=(g,id)=>dom(g).getElementById(id);
const raw=(g,k=K)=>g.w.localStorage.getItem(k),sto=(g,k=K)=>{const r=raw(g,k);return r?JSON.parse(r):null};
const hero=(seed=1,cls='g',extra)=>{const g=G(seed,undefined,extra);g.ev(`csStart('${cls}')`);g.ev('zclose()');return g};
const up=(g,n)=>{g.ev(`(function(){while(P.lv<${n})gain(xpNeed(P.lv)-P.xp)})()`);g.ev('hud()')};
/* instantané complet de l'état de jeu : tout ce que la sauvegarde doit conserver (pity, tips, stash, res : absents d'une partie neuve, ils valent leur valeur par défaut au chargement, normSave) */
const SNAP="JSON.stringify({P:Object.assign({},P,{pity:P.pity||0,tips:P.tips||{},stash:P.stash||[],res:P.res||{},eq:Object.fromEntries(Object.entries(P.eq).map(([k,v])=>[k,v.id]))}),inv,px,py,t,seen:[...seen].sort(),srch:[...srch].sort(),vis,gath,done,stk,pdone:[...pdone].sort(),pknow:[...pknow].sort(),expl,camped:[...camped].sort(),QS,QM:[...QM].sort(),QV:[...QV].sort(),DS,trav})";
const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v=='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(x=>[x,v[x]])):v);  /* clés triées : l'ordre d'insertion n'est pas une différence */
const snap=g=>canon(JSON.parse(g.ev(SNAP)));
/* « fermer puis rouvrir » : nouvelle page, MÊME stockage (toutes les clés), sans rien charger : l'écran de départ s'affiche */
const reopen=(g,seed=2,extra)=>{const ls={};for(let i=0;i<g.w.localStorage.length;i++){const k=g.w.localStorage.key(i);ls[k]=g.w.localStorage.getItem(k)}return G(seed,undefined,{ls,...extra})};
const cont=h=>el(h,'ld').click();
const shared=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>{m.set(k,String(v))},removeItem:k=>{m.delete(k)},key:i=>[...m.keys()][i]??null,get length(){return m.size},m}};
const share=S=>w=>Object.defineProperty(w,'localStorage',{get:()=>S,configurable:true});
const failWrite=(w,pred=()=>true)=>{const S=w.Storage.prototype,o=S.setItem;S.setItem=function(k,v){if(pred(k))throw new w.DOMException('plein','QuotaExceededError');return o.call(this,k,v)};return()=>{S.setItem=o}};
const failRead=(w,pred=()=>true)=>{const S=w.Storage.prototype,o=S.getItem;S.getItem=function(k){if(pred(k))throw new w.DOMException('bloqué','SecurityError');return o.call(this,k)};return()=>{S.getItem=o}};
const btn=(g,re)=>[...dom(g).querySelectorAll('button')].find(b=>re.test(b.textContent)&&b.offsetParent!==null||re.test(b.textContent));
const zbtn=(g,re)=>[...dom(g).querySelectorAll('#zno button')].find(b=>re.test(b.textContent));
const put=(g,id,q)=>g.ev(`add(MAT['${id}'].n,MAT['${id}'].e,${q})`),mxp=g=>g.ev("metXp('cuir')");
const clear=g=>J(g,`(function(){for(let r=0;r<24;r++)for(let y=2;y<N-2;y++)for(let x=4;x<N-4;x++){if(Math.hypot(x-12,y-12)>r)continue;let ok=1;for(let dy=-2;dy<=2&&ok;dy++)for(let dx=-4;dx<=4;dx++){const X=x+dx,Y=y+dy,k=X+','+Y;if(!pass(X,Y)||map[Y][X]=='v'||poi.has(k)||npcAt.has(k)||dgAt.has(k)){ok=0;break}}if(ok)return[x,y]}return[12,12]})()`);
const T=fn=>{try{fn()}catch(e){ko++;const m='exception inattendue dans ce scénario : '+String(e&&e.message||e).split('\n')[0];fails.push(m);console.log('  ✘ '+m)}};  /* un scénario qui plante est compté comme échec, sans arrêter les suivants */
const GARB='{"P":{"n":"Guer';  /* sauvegarde tronquée, illisible */
console.log('Racine testée :',root);

console.log('\n[1] Format : champs ajoutés facultatifs, aucun champ retiré');
T(()=>{const g=hero(1),d=sto(g);
 check('nouvelle partie : une sauvegarde est écrite avec version (ver 3), révision (rev) et date (ts)',!!d&&d.ver===3&&d.rev>=1&&Number.isFinite(d.ts),JSON.stringify(d&&[d.ver,d.rev,d.ts]));
 check('nouvelle partie : solde initial de 15 écus affiché et sauvegardé',g.ev('P.ecu')===15&&d.P.ecu===15&&el(g,'ecu').textContent==='🪙 15 écus',g.ev('P.ecu')+' / '+el(g,'ecu').textContent);
 const must=['P','eq','inv','px','py','t','seen','srch','vis','gath','done','stk','pdone','pknow','expl','camped','QS','QM','QV','DS'];
 check('tous les champs d’origine sont toujours là, sous la même clé morvane_save_v2',must.every(k=>k in d),must.filter(k=>!(k in d)).join());
 check('aucun voyage en cours : pas de champ trav',!('trav' in d));
 const r0=d.rev;g.ev('P.xp+=1;hud()');g.ev('P.xp+=1;hud()');
 check('chaque écriture augmente la révision (rev)',sto(g).rev>r0,r0+' → '+sto(g).rev);
 check('état sain : aucune alerte, bandeau caché, dernière sauvegarde datée',g.ev('SV.ok===1&&SV.lock===""&&SV.at>0')&&el(g,'svw').hidden===true);
 check('aucune erreur JS',g.errs.length===0,g.errs[0])});

console.log('\n[1B] Monnaie : solde initial, transactions, anciennes sauvegardes');
T(()=>{const g=hero(2);
 check('gain atomique : +7 écus met immédiatement à jour la bourse',g.ev('ecuGain(7)')===1&&g.ev('P.ecu')===22&&el(g,'ecu').textContent==='🪙 22 écus'&&sto(g).P.ecu===22,g.ev('P.ecu')+' / '+el(g,'ecu').textContent);
 check('achat valide : 5 écus sont débités, valeur affichée et sauvegarde identiques',g.ev('ecuSpend(5)')===1&&g.ev('P.ecu')===17&&el(g,'ecu').textContent==='🪙 17 écus'&&sto(g).P.ecu===17,g.ev('P.ecu'));
 check('achat sans solde : aucun débit, jamais de solde négatif',g.ev('ecuSpend(18)')===0&&g.ev('P.ecu')===17&&sto(g).P.ecu===17,g.ev('P.ecu'));
 check('montant invalide : zéro, négatif et décimal sont refusés sans effet',g.ev("[ecuGain(0),ecuSpend(-2),ecuSpend(2.5)]").every(v=>v===0)&&g.ev('P.ecu')===17);
 const off=failWrite(g.w);check('écriture impossible : la transaction est annulée et le solde précédent reste en mémoire',g.ev('ecuSpend(4)')===0&&g.ev('P.ecu')===17,el(g,'svw').textContent);off();
 const h=reopen(g,3);cont(h);check('rechargement : le solde acquis reste persistant',h.ev('P.ecu')===17&&el(h,'ecu').textContent==='🪙 17 écus');
 check('fiche Personnage : la bourse est lisible',h.ev("tab='st';panel();document.getElementById('sh').textContent.includes('Bourse')")===true);
 check('ancienne sauvegarde sans ecu : montant initial ajouté sans perte',(()=>{const d=sto(g);delete d.P.ecu;const o=G(4,JSON.stringify(d));cont(o);return o.ev('P.ecu')===15&&o.errs.length===0&&el(o,'ecu').textContent==='🪙 15 écus'})());
 check('sauvegarde ecu invalide : réparation au montant initial',(()=>{const d=sto(g);d.P.ecu=-8;const o=G(5,JSON.stringify(d));return el(o,'ldn').textContent.includes('P.ecu')&&el(o,'ld').style.display==='none'})())});

console.log('\n[2] Sauvegarder, fermer, rouvrir : progression strictement identique (scénarios 1 à 5)');
for(const cls of['g','a'])T(()=>{const g=hero(5,cls);up(g,4);g.ev('P.xp=17;P.hp=Math.round(P.hpm*.6);hud()');
 const c=J(g,"(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='c'&&pass(x,y))return[x,y]})()");g.ev(`px=${c[0]};py=${c[1]};vx=px;vy=py;lastB=map[py][px];reveal();hud()`);
 const a=snap(g),h=reopen(g);
 check(`${cls} : à la réouverture, le bouton Continuer de l’accueil propose la bonne partie (« ${el(h,'ldi').textContent} »)`,el(h,'ld').style.display==='flex'&&el(h,'ldi').textContent.includes('niveau 4'));
 cont(h);const b=snap(h);
 check(`${cls} : niveau 4, XP, PV, position et carte explorée identiques après fermeture / réouverture`,a===b,a===b?'':'différence');
 let h2=h;for(let i=0;i<3;i++){h2.ev('saveGame(1)');h2=reopen(h2,10+i);cont(h2)}
 check(`${cls} : 3 cycles fermer / rouvrir sans dérive`,snap(h2)===a);
 check(`${cls} : aucune erreur JS`,g.errs.length===0&&h.errs.length===0&&h2.errs.length===0,g.errs[0]||h.errs[0]||h2.errs[0])});

console.log('\n[3] Tous les systèmes survivent (scénarios 6 à 13) : sac, équipement, métier du cuir, quête, lieu découvert, voyage');
T(()=>{const g=hero(7,'g');
 g.ev("qTalk('aldric')");const acc=zbtn(g,/Accepter/);acc&&acc.click();g.ev('zclose()');
 g.ev("add('Herbe médicinale','🌿',3);add('Pomme','🍎',2)");
 g.ev("give(IT('plastron_cuir'))");g.ev("equip(inv.findIndex(r=>r[4]=='plastron_cuir'))");
 put(g,'peau_brute',9);put(g,'cuir',3);g.ev('CR.gap=0;CR.at=0');J(g,"craftRun('ceinture_cuir',1)");g.ev('CR.at=0');J(g,"craftRun('tanner',2)");
 up(g,3);
 const c=clear(g);g.ev(`px=${c[0]};py=${c[1]};vx=px;vy=py;lastB=map[py][px];reveal();hud()`);
 g.ev("poi.set((px+1)+','+py,'cairn')");const kk=(c[0]+1)+','+c[1];g.ev(`pknow.add('${kk}')`);g.ev(`dscPick('${kk}')`);g.ev('dscOpt(0)');
 g.ev("explore(map[py][px])");g.ev('zclose()');
 g.ev('instant=false;var __now=1.7e12;Date.now=()=>__now');g.ev('go(__rv(pathTo(px+3,py)))');g.ev('__now+=trav.dur*.4');
 const pre={xp:mxp(g),lv:g.ev("metLv('cuir')"),dest:g.ev('trav.dest.join()'),quests:Object.keys(J(g,'QS')).length,pd:g.ev('pdone.size'),ex:Object.keys(J(g,'expl')).length};
 check('mise en place réelle : quête acceptée, objets, équipement, XP du cuir, lieu découvert, exploration, voyage en cours',pre.quests>=1&&mxp(g)>0&&pre.pd>=1&&pre.ex>=1&&g.ev('trav!==null')&&g.ev("inv.some(r=>r[0]=='Pomme')&&P.eq.chest.id=='plastron_cuir'"),JSON.stringify(pre));
 const a=snap(g),h=reopen(g);cont(h);const b=snap(h);
 check('après fermeture / réouverture : TOUT est identique (sac, équipement, métier, quête, lieu, exploration, voyage)',a===b);
 check('…en particulier : XP du cuir '+pre.xp+', plastron équipé, 2 pommes, quête, lieu découvert, voyage vers '+pre.dest,mxp(h)===pre.xp&&h.ev("P.eq.chest.id")==='plastron_cuir'&&h.ev("inv.find(r=>r[0]=='Pomme')[2]")===2&&Object.keys(J(h,'QS')).length===pre.quests&&h.ev(`pdone.has('${kk}')`)&&h.ev('trav&&trav.dest.join()')===pre.dest);
 h.ev('CR.gap=0;CR.at=0');put(h,'peau_brute',2);
 check('le voyage repris se comporte comme un voyage en direct : on ne peut pas travailler à l’atelier en marche',J(h,"craftRun('tanner',1)").c==='at');
 h.ev("trav=null;px=START[0];py=START[1];vx=px;vy=py;lastB='v';hud()");
 check('…puis, arrêté à l’atelier du village, le métier progresse encore ; aucune erreur JS',J(h,"craftRun('tanner',1)").ok===1&&mxp(h)>pre.xp&&g.errs.length===0&&h.errs.length===0,g.errs[0]||h.errs[0])});

/* outils des sections suivantes */
const tap2=(g,c)=>{const b=dom(g).querySelector(`.cls[data-c=${c}]`),confirm=el(g,'classConfirmBtn');g.ev('var __n=Date.now();Date.now=()=>__n');b.click();confirm.click();const armed=el(g,'classConfirmLabel').textContent;g.ev('__n+=1000');confirm.click();return armed};  /* choisir une classe puis confirmer deux fois, comme un joueur */
const hide=g=>{Object.defineProperty(g.w.document,'visibilityState',{value:'hidden',configurable:true});g.w.document.dispatchEvent(new g.w.Event('visibilitychange'))};
const KT=K+'_tmp',rmSpy=(w,rm)=>{const S=w.Storage.prototype,o=S.removeItem;S.removeItem=function(k){rm.push(k);return o.call(this,k)};const c=S.clear;S.clear=function(){rm.push('*clear*');return c.call(this)}};

console.log('\n[4] Cas d’erreur (scénarios 14 à 20) : jamais de remise à zéro silencieuse');
const rm=[];
T(()=>{const g=G(1);
 check('14 · première ouverture, sans sauvegarde : ni bouton Continuer, ni message d’erreur, aucune erreur JS',el(g,'ld').style.display==='none'&&el(g,'ldn').style.display==='none'&&el(g,'svx').children.length===0&&g.errs.length===0);
 check('…le jeu n’écrit rien tant que le joueur n’a pas choisi sa classe',g.w.localStorage.length===0,String(g.w.localStorage.length));
 g.ev("csStart('a')");
 check('…puis une nouvelle partie démarre et s’enregistre, sans alerte',sto(g)&&sto(g).P.cls==='a'&&el(g,'svw').hidden===true&&g.ev('SV.ok')===1)});
for(const[label,bad]of[['texte tronqué',GARB],['JSON valide mais pas une partie','{"bonjour":1}'],['un tableau','[1,2,3]'],['classe inconnue','{"P":{"n":"X","cls":"zz","lv":1,"xp":0,"hp":5,"hpm":5},"px":3,"py":3}']])T(()=>{
 const g=G(3,bad,{pre:w=>rmSpy(w,rm)});
 check(`15 · sauvegarde invalide (${label}) : annoncée, pas de Continuer, aucune partie lancée toute seule`,el(g,'ld').style.display==='none'&&/illisible/.test(el(g,'ldn').textContent)&&g.ev('typeof P')==='undefined'&&g.errs.length===0,el(g,'ldn').textContent);
 check(`…la sauvegarde n’est PAS écrasée et une copie à part est conservée`,raw(g)===bad&&raw(g,KX)===bad);
 tap2(g,'g');
 check(`…même si le joueur lance ensuite une nouvelle partie, la copie illisible reste intacte`,raw(g,KX)===bad&&sto(g)&&sto(g).P.cls==='g')});
T(()=>{const a=hero(2);up(a,5);const good=raw(a);let rd;const wr=[];
 const g=G(3,good,{pre:w=>{rd=failRead(w);rmSpy(w,rm);const S=w.Storage.prototype,o=S.setItem;S.setItem=function(k,v){wr.push(k);return o.call(this,k,v)}}});
 check('16 · lecture impossible : le jeu l’annonce (≠ première ouverture), propose « Réessayer », pas de Continuer',el(g,'ld').style.display==='none'&&/mémoire de l’appareil|mémoire de l'appareil/.test(el(g,'ldn').textContent)&&/Réessayer/.test(el(g,'svx').textContent),el(g,'ldn').textContent);
 const armed=tap2(g,'g');
 check('…lancer une partie demande d’abord une confirmation explicite (« ne sera PAS sauvegardée »)',/PAS sauvegardée/.test(armed),armed);
 check('…la partie jouée sans stockage n’écrit RIEN (aucune écriture, bandeau visible) : la sauvegarde existante ne peut pas être écrasée',g.ev('P.cls')==='g'&&g.ev('SV.lock')==='lecture'&&(g.ev('hud()'),wr.length===0)&&!el(g,'svw').hidden,wr.join());
 rd();check('…et quand la mémoire répond de nouveau, la sauvegarde de niveau 5 est toujours là, intacte',raw(g)===good)});
T(()=>{const a=hero(2);up(a,5);const good=raw(a);let n=0;
 const g=G(3,good,{pre:w=>failRead(w,()=>n++<3)});
 check('16b · lecture en échec seulement au démarrage : « Réessayer » retrouve la partie (niveau 5)',(()=>{btn(g,/Réessayer/).click();return el(g,'ld').style.display==='flex'&&/niveau 5/.test(el(g,'ldi').textContent)})())});
T(()=>{const g=hero(4);const off=failWrite(g.w);up(g,4);
 check('17 · écriture impossible : le jeu ne prétend pas avoir réussi (SV.ok = 0, saveGame() renvoie 0)',g.ev('SV.ok')===0&&g.ev('saveGame()')===0);
 check('…bandeau d’alerte visible, message compréhensible ; la fiche Héros indique « échec »',!el(g,'svw').hidden&&/Sauvegarde impossible/.test(el(g,'svw').textContent)&&(g.ev("tab='st';panel()"),/échec/.test(el(g,'sh').textContent)),el(g,'svw').textContent);
 el(g,'svw').click();
 check('…toucher le bandeau ouvre les détails, avec l’erreur technique exploitable pour le diagnostic',g.ev('zopen()')&&/QuotaExceededError/.test(el(g,'znd').textContent),el(g,'znd').textContent);
 g.ev('zclose()');
 check('…la dernière sauvegarde valide n’est pas touchée (lisible, niveau 1)',sto(g)&&sto(g).P.lv===1);
 off();
 check('…dès que l’écriture refonctionne : sauvegarde rétablie (niveau 4 enregistré), bandeau masqué',g.ev('saveGame()')===1&&sto(g).P.lv===4&&el(g,'svw').hidden===true&&g.ev('SV.ok')===1)});
T(()=>{let T=1.7e12;const g=G(6);g.ev(`var __n=${T};Date.now=()=>__n`);g.ev("csStart('g')");g.ev('zclose()');up(g,5);
 check('19 · une copie de sécurité existe dès la deuxième écriture de la session',!!raw(g,KC)&&JSON.parse(raw(g,KC)).P.lv>=1);
 g.ev('__n+=11*60*1000');g.ev('P.xp+=1;hud()');
 check('…elle est renouvelée au bout de 10 min : elle contient alors l’état de niveau 5',sto(g,KC).P.lv===5,String(sto(g,KC).P.lv));
 g.w.localStorage.setItem(K,GARB);
 const h=reopen(g,7,{pre:w=>rmSpy(w,rm)});
 check('…principale abîmée : l’écran propose la copie de sécurité (niveau 5), pas seulement « nouvelle partie »',el(h,'ld').style.display==='none'&&/Copie de sécurité/.test(el(h,'svx').textContent)&&/niveau 5/.test(el(h,'svx').textContent),el(h,'svx').textContent);
 btn(h,/Copie de sécurité/).click();
 check('…reprise : niveau 5 retrouvé, la sauvegarde illisible est gardée à part, partie jouable',h.ev('P.lv')===5&&raw(h,KX)===GARB&&h.errs.length===0)});
T(()=>{const FX=path.join(__dirname,'fixtures');
 for(const f of fs.readdirSync(FX).filter(x=>x.endsWith('.json'))){const rf=fs.readFileSync(path.join(FX,f),'utf8'),d=JSON.parse(rf),g=G(8,rf);
  check(`20 · ancienne sauvegarde « ${f} » : reconnue et chargée sans erreur`,el(g,'ld').style.display==='flex'&&(cont(g),g.ev('P.lv')===d.P.lv)&&g.errs.length===0,g.errs[0]);
  g.ev('hud()');const n=sto(g);
  check(`…réécrite au nouveau format (ver 3) sans rien perdre : niveau, sac, quêtes, équipement, position`,n.ver===3&&n.P.lv===d.P.lv&&n.inv.length===d.inv.length&&Object.keys(n.QS||{}).length===Object.keys(d.QS||{}).length&&Object.keys(n.eq).sort().join()===Object.keys(d.eq||{}).sort().join()&&n.px===d.px&&n.py===d.py);
  check(`…et l’original est conservé tel quel, octet pour octet, dans la copie de sécurité`,raw(g,KC)===rf)}});
check('18 · dans tous les cas d’erreur ci-dessus, le jeu n’a effacé aucune donnée (seule la copie temporaire d’échange peut être retirée)',rm.filter(k=>k!==KT).length===0,rm.join());

console.log('\n[5] Défauts relevés à l’audit (chacun reproduit sur l’ancien code) : désormais corrigés');
T(()=>{const g=hero(4);up(g,5);const bon=raw(g);g.ev('P.hp=NaN;hud()');
 check('un état invalide (PV = NaN) n’écrase PAS la bonne sauvegarde (ancien code : écrasée, partie « illisible »)',raw(g)===bon&&g.ev('SV.ok')===0&&!el(g,'svw').hidden);
 el(g,'svw').click();check('…le diagnostic nomme la valeur fautive (P.hp)',/P\.hp/.test(el(g,'znd').textContent),el(g,'znd').textContent);g.ev('zclose()');
 g.ev('P.hp=10;hud()');check('…dès que l’état est de nouveau cohérent, la sauvegarde reprend toute seule',g.ev('SV.ok')===1&&sto(g).P.hp===10&&el(g,'svw').hidden===true)});
T(()=>{const S=shared(),A=hero(6,'g',{pre:share(S)});up(A,3);const B=G(7,undefined,{pre:share(S)});cont(B);up(B,6);A.ev('hud()');
 check('deux fenêtres sur le même stockage : la plus ancienne n’écrase pas la plus récente (ancien code : niveau 6 → 3)',JSON.parse(S.getItem(K)).P.lv===6,'niveau '+JSON.parse(S.getItem(K)).P.lv);
 check('…la fenêtre ancienne s’arrête d’enregistrer et le dit (bandeau : recharge la page)',A.ev('SV.lock')==='autre'&&!el(A,'svw').hidden&&/recharge la page/.test(el(A,'svw').textContent));
 B.ev('P.xp+=1;hud()');check('…la fenêtre récente continue d’enregistrer normalement',JSON.parse(S.getItem(K)).P.xp===B.ev('P.xp')&&B.ev('SV.ok')===1);
 const C=G(8,undefined,{pre:share(S)});check('…et en rechargeant la fenêtre ancienne on retrouve le niveau 6',(cont(C),C.ev('P.lv')===6))});
T(()=>{const g0=hero(10);up(g0,5);const A=raw(g0);const g1=reopen(g0,11);tap2(g1,'a');g1.ev('zclose()');up(g1,2);const Bw=raw(g1);const g2=reopen(g1,12);tap2(g2,'g');
 check('deux « nouvelle partie » de suite : la partie de niveau 5 n’est pas perdue (ancien code : écrasée par la 2e copie)',raw(g2,KB2)===A&&raw(g2,KB)===Bw);
 check('…et chaque nouvelle partie lancée par-dessus une partie existante s’enregistre normalement (aucun faux conflit de révision)',g1.ev('SV.ok')===1&&g1.ev('SV.lock')===''&&g2.ev('SV.ok')===1&&g2.ev('SV.lock')===''&&sto(g2).P.cls==='g'&&sto(g2).P.lv===1);
 const g3=reopen(g2,13); check('…les deux parties précédentes restent sauvegardées sans réafficher le bouton demandé supprimé',g3.w.document.querySelectorAll('#svx .cls').length===0&&raw(g3,KB)===Bw&&raw(g3,KB2)===A)});
T(()=>{const g0=hero(11);up(g0,5);const A=raw(g0);const g=reopen(g0,12);failWrite(g.w,k=>k===KB);tap2(g,'a');
 check('copie de secours impossible : la nouvelle partie n’est PAS lancée, la partie de niveau 5 reste intacte (ancien code : écrasée)',g.ev('typeof P')==='undefined'&&raw(g)===A&&/annulée/.test(el(g,'ldn').textContent),el(g,'ldn').textContent)});
T(()=>{const a=hero(12);up(a,3);const d=sto(a);d.ver=99;d.futur={metier:'forgeron',xp:99};const fut=JSON.stringify(d),g=G(13,fut);
 check('sauvegarde d’une version plus récente du jeu : annoncée, pas chargée, pas touchée',el(g,'ld').style.display==='none'&&/plus récente/.test(el(g,'ldn').textContent)&&raw(g)===fut);
 tap2(g,'g');check('…même après « nouvelle partie », l’original (champ « futur » compris) est conservé à part, octet pour octet',raw(g,KB)===fut);
 check('…et cette nouvelle partie s’enregistre normalement (le contenu mis à l’abri peut être remplacé ; sans cela : écriture bloquée, cas relevé en relisant le code)',g.ev('SV.lock')===''&&g.ev('SV.ok')===1&&!!sto(g)&&sto(g).P.cls==='g'&&sto(g).ver===3,g.ev('SV.lock')+' / '+(sto(g)&&sto(g).ver));
 const h=hero(15,'g');h.w.localStorage.setItem(K,fut);h.ev('hud()');
 check('…une page ancienne qui retrouve une sauvegarde plus récente n’écrit plus rien (ancien code : champs inconnus supprimés)',h.ev('SV.lock')==='future'&&raw(h)===fut&&!el(h,'svw').hidden)});
T(()=>{const a=hero(14);up(a,6);a.ev("qTalk('aldric')");zbtn(a,/Accepter/).click();a.ev('zclose()');const d=sto(a);d.P.xp=null;const bad=JSON.stringify(d),g=G(15,bad);
 check('une seule valeur abîmée (xp) : le jeu propose de RÉPARER au lieu de tout déclarer perdu (ancien code : « illisible »)',el(g,'ld').style.display==='none'&&/Réparer/.test(el(g,'svx').textContent)&&/P\.xp/.test(el(g,'ldn').textContent));
 check('…rien n’est modifié tant que le joueur ne choisit pas',raw(g)===bad);
 btn(g,/Réparer/).click();
 check('…réparée : niveau 6, sac et quête conservés ; seule l’XP est remise à 0 ; l’original est gardé à part',g.ev('P.lv')===6&&g.ev('P.xp')===0&&g.ev('inv.length')===d.inv.length&&Object.keys(J(g,'QS')).length===1&&raw(g,KX)===bad&&g.errs.length===0)});
T(()=>{const g=hero(8);g.ev("qTalk('aldric')");zbtn(g,/Accepter/).click();
 check('quête acceptée, fenêtre encore ouverte : déjà enregistrée (ancien code : seulement à la fermeture)',Object.keys(sto(g).QS||{}).length===1);
 const h=hero(9);h.ev("zone('v')");zbtn(h,/Auberge.*Maëlle/).click();zbtn(h,/Parler à Maëlle/).click();zbtn(h,/chambre.*4 écus/).click();
 check('nuit à l’auberge, fenêtre ouverte : le temps passé est déjà enregistré (ancien code : 0 s)',sto(h).t===h.ev('t')&&h.ev('t')>=28800,sto(h).t+' vs '+h.ev('t'))});
T(()=>{const g=hero(16);const before=sto(g).P.xp;g.ev('P.xp+=7');hide(g);
 check('l’application passe en arrière-plan : un changement non encore enregistré l’est (visibilitychange)',sto(g).P.xp===g.ev('P.xp')&&sto(g).P.xp===before+7);
 g.ev('P.xp+=3');g.w.dispatchEvent(new g.w.Event('pagehide'));
 check('fermeture de la page (pagehide) : idem',sto(g).P.xp===before+10);
 g.ev("startCombat('v',{n:1})");g.ev('P.hp=Math.max(1,P.hp-5)');const b0=raw(g);hide(g);
 check('…mais jamais en plein combat : la sauvegarde d’avant le combat reste la dernière',raw(g)===b0&&g.ev('!!C'));
 g.ev('saveGame(1)');check('…sauf l’enregistrement forcé de la victoire, saveGame(1)',raw(g)!==b0)});

T(()=>{const a=hero(30);up(a,5);const g=reopen(a,31);
 /* la 1re écriture de la nouvelle partie échoue ; entre-temps une AUTRE fenêtre enregistre une partie plus récente : l'autorisation de remplacer ne couvre que le contenu mis à l'abri */
 const off=failWrite(g.w,k=>k===K);tap2(g,'a');
 const d=sto(a);d.rev+=50;d.P.lv=9;const autre=JSON.stringify(d);off();g.w.localStorage.setItem(K,autre);g.ev('hud()');
 check('une autre fenêtre qui écrit après la mise à l’abri reste détectée : sa partie plus récente n’est pas écrasée',raw(g)===autre&&g.ev('SV.lock')==='autre',g.ev('SV.lock')+' '+(sto(g)&&sto(g).P.lv))});
console.log('\n[6] Voyage en cours : sauvegardé, repris en temps réel, jamais de double comptage du temps');
const trip=(seed,n=6)=>{const g=hero(seed);g.ev('instant=false;var __now=1.7e12;Date.now=()=>__now');g.ev(`go(__rv(pathTo(px+${n},py)))`);return g};
const fin=g=>g.ev("px+','+py+'|'+t+'|'+(trav?'en route':'arrivé')");
const ticks=(g,n=12)=>{for(let i=0;i<n;i++)g.ev('tickTravel()')};
T(()=>{const g=trip(1),d=sto(g),LEG=g.ev('TRAVEL_S');   /* durée d'une case en secondes (étape A : 4) */
 check('départ en voyage : enregistré tout de suite (champ trav : destination, chemin restant, début de la case)',!!d.trav&&d.trav.dest.join()===g.ev('trav.dest.join()')&&d.trav.q.length===5&&d.trav.t0===1.7e12,JSON.stringify(d.trav));
 g.ev('__now+=trav.dur+5');ticks(g,1);g.ev('__now+=trav.dur+5');ticks(g,1);const e=sto(g);
 check('progression : à chaque case atteinte, position et temps de jeu sont enregistrés ensemble (t = 2 cases)',e.px===g.ev('px')&&e.py===g.ev('py')&&e.t===g.ev('t')&&e.t===2*LEG&&e.trav.q.length===3&&e.trav.done===2000*LEG,JSON.stringify([e.px,e.t,e.trav&&e.trav.done]));
 const h=reopen(g,2);cont(h);
 check('fermer puis rouvrir en plein voyage : même case, même temps de jeu (aucun double comptage), voyage repris',h.ev("px+','+py")===g.ev("px+','+py")&&h.ev('t')===2*LEG&&h.ev('trav.q.length')===3&&h.ev('trav.done')===2000*LEG,fin(h)+' vs '+fin(g));
 check('…la barre de voyage est affichée, aucune fenêtre ouverte, aucune erreur JS',h.ev("document.getElementById('tv').style.display")==='flex'&&h.ev('zopen()')===false&&h.errs.length===0&&g.errs.length===0)});
T(()=>{const A=trip(3);A.ev('__now+=300000');ticks(A);const a5=fin(A);
 const B=trip(3);B.ev('__now+=1000');B.ev('saveGame(1)');const C=reopen(B,4);cont(C);C.ev('var __now=1.7e12+300000;Date.now=()=>__now');ticks(C);const c5=fin(C);
 check('CAUSE n° 1 CORRIGÉE : 5 min d’absence, page seulement suspendue OU fermée par le système → même position, même heure de jeu ('+a5+')',a5===c5,a5+'  vs  '+c5);
 A.ev('__now+=70000');ticks(A);C.ev('__now+=70000');ticks(C);
 check('…et le voyage se termine au même endroit, à la même heure, quoi qu’il se soit passé (arrivée : '+fin(A)+')',fin(A)===fin(C)&&A.ev('trav')===null&&C.ev('trav')===null,fin(A)+' vs '+fin(C))});
T(()=>{const g=trip(5),good=sto(g);const W=J(g,"(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='w')return[x,y]})()");
 const V={'case hors de la carte':d=>{d.x=99},'case d’eau dans le chemin':d=>{d.q[0]=W},'durée nulle':d=>{d.dur=0},'durée absurde (1e9)':d=>{d.dur=1e9},'date absente (null = NaN)':d=>{d.t0=null},'chemin qui n’est pas une liste':d=>{d.q='x'},'destination non entière':d=>{d.dest=[1.5,2]},'avancement supérieur au total':d=>{d.done=d.tot+5}};
 for(const[label,f]of Object.entries(V)){const d=JSON.parse(JSON.stringify(good));f(d.trav);const h=G(6,JSON.stringify(d));cont(h);
  check(`voyage abîmé (${label}) : abandonné sans erreur, la partie se charge à la dernière case atteinte`,h.ev('trav')===null&&h.ev('P.lv')===1&&h.errs.length===0&&el(h,'cs').style.display==='none',fin(h))}
 const d=JSON.parse(JSON.stringify(good));d.trav=42;const h=G(6,JSON.stringify(d));cont(h);
 check('voyage abîmé (un nombre au lieu d’un objet) : abandonné sans erreur',h.ev('trav')===null&&h.errs.length===0&&el(h,'cs').style.display==='none')});
T(()=>{const g=trip(7);g.ev("document.getElementById('tvc').click()");
 check('arrêter le voyage (« Annuler ») est enregistré aussitôt : plus de champ trav, pas de voyage fantôme au rechargement',!('trav' in sto(g))&&(()=>{const h=reopen(g,8);cont(h);return h.ev('trav')===null})())});
T(()=>{const g=trip(9),d=sto(g);d.trav.t0=Date.now()+86400000*30;const h=G(10,JSON.stringify(d));cont(h);
 check('horloge de l’appareil reculée (début de case « dans le futur ») : ramené à maintenant, le voyage ne reste pas bloqué',h.ev('trav!==null&&trav.t0<=Date.now()'))});
T(()=>{const g=trip(11);g.ev('__now+=1000');g.ev('saveGame(1)');const h=G(12,raw(g),{ls:{morvane_instant:'1'}});cont(h);
 check('mode test ⚡ activé : un voyage sauvegardé se termine tout de suite au chargement (même règle qu’au départ)',h.ev('trav')===null&&h.ev("px+','+py")===g.ev('trav.dest.join()')&&h.errs.length===0,fin(h))});
T(()=>{const g=trip(13),d=sto(g),h=G(14,JSON.stringify({...d,trav:undefined}));cont(h);
 check('sauvegarde sans champ trav (anciennes sauvegardes, voyage terminé) : aucun voyage, aucune erreur',h.ev('trav')===null&&h.errs.length===0)});

console.log('\n[7] Interface : le joueur voit l’état réel de sa sauvegarde');
T(()=>{const g=hero(20);g.ev("tab='st';panel()");
 check('la fiche Héros affiche une ligne « Sauvegarde » avec l’heure de la dernière sauvegarde réussie',/Sauvegarde/.test(el(g,'sh').textContent)&&/✅ \d\d:\d\d/.test(el(g,'sh').textContent),el(g,'sh').textContent.slice(-80));
 const h=reopen(g,21);check('l’écran de départ indique la date et l’heure de la dernière sauvegarde de la partie proposée',/💾 \d\d\/\d\d \d\d:\d\d/.test(el(h,'ldi').textContent),el(h,'ldi').textContent)});

console.log(`\n${ko?'✘':'✔'} ${ok} réussi(s), ${ko} échec(s)`);
if(ko){console.log('Échecs :');fails.forEach(f=>console.log(' - '+f));process.exit(1)}
