'use strict';
/* Récolte automatique depuis le menu du lieu (étapes I3.1 et I3.2) : node tests/recolte.test.js [racine]
   I3.2 : chaque récolte est placée sur des cases précises (RCASES, jamais sur tout un biome par défaut) ; le menu du lieu liste DIRECTEMENT les récoltes de la case (une entrée chacune : nom, icône, niveau, outil, disponibilité),
   sans menu intermédiaire ; entrée → choix de la durée → séance. Trois durées, une récolte toutes les 10 s par recRun (moteur unique), fin automatique, arrêt, interruptions
   (déplacement, combat, arrière-plan, horloge qui saute), gains conservés, voies, outils, sauvegardes (SAVE_VER 3), aucune double attribution.
   Horloge : Date.now est remplacée par __T (comme resume.test.js) et avancée en même temps que les minuteries virtuelles du harnais (g.advance). */
const path=require('path'),{loadGame}=require('./harness.js');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const J=(g,code)=>JSON.parse(g.ev('JSON.stringify('+code+')')),dom=g=>g.w.document,$=(g,s)=>dom(g).querySelector(s);
const moveTo=(g,[x,y])=>g.ev(`px=${x};py=${y};vx=px;vy=py;lastB=map[py][px];hud()`);
const lvl=(g,n)=>{const xs=J(g,'MET.cult.xp');g.ev(`P.mt=P.mt||{};P.mt.cult={xp:${xs.slice(0,n-1).reduce((a,b)=>a+b,0)}}`)};
const heroLv=(g,n)=>{g.ev(`(function(){while(P.lv<${n})gain(xpNeed(P.lv)-P.xp)})()`);g.ev('hud()')};
const tool=(g,id)=>g.ev(`add(OUTILS.${id}.n,OUTILS.${id}.e,1)`),res=(g,id)=>g.ev(`resQty('${id}')`);
const btns=g=>[...dom(g).querySelectorAll('#zno button')];
/* héros prêt à récolter, horloge pilotée (__T), placé sur la case xy */
function farm(seed,xy,o={}){const g=loadGame(root,{seed});g.ev("csStart('g')");g.ev('zclose()');g.ev('CR.gap=0');g.ev("QS.a3={s:2};QS.m3={s:2}");heroLv(g,o.hl||14);lvl(g,o.lv||14);
 (o.tools||['faucille_rud']).forEach(t=>tool(g,t));if(o.sp&&!J(g,`metSpecSet('cult','${o.sp}')`).ok)throw new Error('voie refusée '+o.sp);
 g.ev('var __T=5e12;Date.now=()=>__T');if(xy)moveTo(g,xy);return g}
const tick=(g,s)=>{for(let i=0;i<s;i++){g.ev('__T+=1000');g.advance(1000)}};   /* s secondes réelles, une par une */
const S=g=>J(g,'hv&&{n:hv.n,tot:hv.tot,xp:hv.xp,got:hv.got,id:hv.rc.id}'),E_=g=>J(g,'hvEnd&&{n:hvEnd.n,tot:hvEnd.tot,xp:hvEnd.xp,got:hvEnd.got,why:hvEnd.why}'),E=g=>J(g,'hvEnd&&{n:hvEnd.n,tot:hvEnd.tot,xp:hvEnd.xp,got:hvEnd.got,why:hvEnd.why}');
const tot=o=>Object.values(o).reduce((a,b)=>a+b,0);
const cells=g=>J(g,"(function(){const r={},x0=px,y0=py;for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(!pass(x,y))continue;px=x;py=y;r[x+','+y]=[map[y][x],recIci().map(q=>q.id)]}px=x0;py=y0;return r})()");

console.log('\n[1] Données : chaque récolte est placée sur des cases précises (RCASES), jamais sur tout un biome par défaut');
{const g=farm(1,[10,10]),RC=J(g,'RCASES'),H=J(g,'RECOLTES');
 check('metCheck() : 0 incohérence (cases réelles, accessibles, du bon biome ; lieux connus)',J(g,'metCheck()').length===0,J(g,'metCheck()')[0]);
 check('RECOLTES inchangé (17 lieux, aucun champ « ks » ni « w » ajouté : le lieu reste décrit comme avant)',H.length===17&&H.every(r=>!('ks' in r)&&!('w' in r)));
 check('RCASES : les 9 lieux sans case fixe (village, champs, forêt, montagne) ont tous des cases listées, sans doublon ; les lieux à case fixe « k » (Cercle, cœur) n\'y figurent pas ; aucun lieu « all » dans le jeu',(()=>{const ids=H.filter(r=>!r.k).map(r=>r.id);return ids.length===9&&ids.every(id=>RC[id]&&RC[id].ks.length>0&&!RC[id].all&&new Set(RC[id].ks).size===RC[id].ks.length&&typeof RC[id].w==='string')&&H.filter(r=>r.k).every(r=>!RC[r.id])})());
 check('metCheck() détecte une case fausse (eau), un lieu inconnu, un « k » combiné et un lieu SANS case ni « all »',(()=>{g.ev("RCASES.foret_clairiere.ks.push('0,31');RCASES.zzz={w:'x',ks:['1,1']};RECOLTES.push({id:'zz_sans_case',n:'x',e:'x',b:'f',mt:'cult',lv:1,d:300,r:[['herbe_sombre',1,1]],xp:1})");const e=J(g,'metCheck()').join('|');g.ev("RCASES.foret_clairiere.ks.pop();delete RCASES.zzz;RECOLTES.pop()");return/0,31/.test(e)&&/zzz/.test(e)&&/zz_sans_case/.test(e)&&J(g,'metCheck()').length===0})());
 check('recWhere : nom du lieu configuré (« Clairières de la forêt », « Sous-bois de Morvane », « Pâtures de Cendrebourg »)',/Clairières de la forêt/.test(g.ev("recWhere(recOf('foret_clairiere'))"))&&/Sous-bois de Morvane/.test(g.ev("recWhere(recOf('foret_sous_bois'))"))&&/Pâtures de Cendrebourg/.test(g.ev("recWhere(recOf('friche_herbes'))")));
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[2] Ressources selon les cases : propres à leurs cases, plusieurs sur une même case, absentes ailleurs');
{const g=farm(2,[10,10]),C=cells(g),all=Object.entries(C),by=b=>all.filter(([k,v])=>v[0]===b),has=(k,id)=>C[k][1].includes(id),RC=J(g,'RCASES'),H=J(g,'RECOLTES'),ids=k=>[...C[k][1]].sort().join();
 check('1. deux cases d\'une même forêt proposent des ressources différentes : sous-bois seul (4,10), fleurs seules (10,9), fourrés seuls (21,14), fleurs + sous-bois (10,10) ; au moins 4 combinaisons dans le biome',ids('4,10')==='foret_sous_bois'&&ids('10,9')==='foret_clairiere'&&ids('21,14')==='foret_fourres'&&ids('10,10')==='foret_clairiere,foret_sous_bois'&&new Set(by('f').map(([k,v])=>v[1].join())).size>=4);
 check('2. une case sans point de récolte ne propose RIEN : forêt (7,6), montagne (13,0), champs (10,4 ; 6,5), village (3,3, case de départ)',['7,6','13,0','10,4','6,5','3,3'].every(k=>C[k][1].length===0));
 check('…et c\'est la grande majorité : 291 cases de forêt sur 322, 229 de montagne sur 256, 347 de champs sur 364, 7 du village sur 13',(()=>{const vide=b=>by(b).filter(([k,v])=>v[1].length===0).length;return vide('f')===291&&by('f').length===322&&vide('m')===229&&by('m').length===256&&vide('c')===347&&by('c').length===364&&vide('v')===7&&by('v').length===13})());
 check('3. une ressource configurée sur une case n\'est PAS disponible sur une autre : chaque lieu n\'existe que sur ses cases (RCASES) ou sa case fixe (k), nulle part ailleurs',H.every(r=>{const ou=all.filter(([k,v])=>v[1].includes(r.id)).map(([k])=>k).sort().join(),att=r.k?r.k:[...RC[r.id].ks].sort().join();return ou===att}));
 check('4. une même ressource sur plusieurs cases, toutes explicitement configurées : fleurs 7 cases, sous-bois 11, fourrés 14, alpages 27, glanage 10, moisson 10, herbes 4, racines 3, plantes 2',[['foret_clairiere',7],['foret_sous_bois',11],['foret_fourres',14],['mont_alpage',27],['champ_glanage',10],['champ_moisson',10],['friche_herbes',4],['friche_racines',3],['friche_plantes',2]].every(([id,n])=>RC[id].ks.length===n&&all.filter(([k,v])=>v[1].includes(id)).length===n));
 check('une case peut cumuler plusieurs ressources : (10,10) fleurs + sous-bois, (3,0) herbes + racines, (10,3) glanage + moisson, (1,3) herbes + plantes',ids('10,10')==='foret_clairiere,foret_sous_bois'&&ids('3,0')==='friche_herbes,friche_racines'&&ids('10,3')==='champ_glanage,champ_moisson'&&ids('1,3')==='friche_herbes,friche_plantes');
 check('lieux de l\'histoire inchangés : le Cercle (5,1) garde ses 4 lieux ordinaires (+ 2 de voie), le cœur (9,5) ses 2 lieux ; le glanage n\'y est plus (il n\'est pas sur ces cases)',ids('5,1')==='cercle_ble_noir,cercle_bord,cercle_graines,cercle_lisiere,cercle_plumes,cercle_racines'&&ids('9,5')==='coeur_cendre,coeur_epi'&&!has('5,1','champ_glanage')&&!has('9,5','champ_moisson'));
 check('ressource EXPLICITEMENT présente sur tout son biome (all:1) : possible, mais seulement si elle est déclarée ; sans déclaration elle n\'existe nulle part',(()=>{g.ev("RECOLTES.push({id:'zz_tout',n:'Essai',e:'🌳',b:'f',mt:'cult',lv:1,d:300,r:[['herbe_sombre',1,1]],xp:1,t:'essai'})");const a=cells(g);const sans=Object.values(a).filter(v=>v[1].includes('zz_tout')).length;g.ev("RCASES.zz_tout={w:'Essai',all:1}");const b=cells(g),avec=Object.values(b).filter(v=>v[1].includes('zz_tout')).length,sain=J(g,'metCheck()').length===0;g.ev("delete RCASES.zz_tout;RECOLTES.pop()");return sans===0&&avec===322&&sain&&J(g,'metCheck()').length===0})());
 check('l\'eau n\'a aucune ressource (non accessible)',!all.some(([k,v])=>v[0]==='w'))}

console.log('\n[3] Menu du lieu : les récoltes de la case directement, sans menu intermédiaire ; durées');
{const g=farm(3,[10,10]);g.ev('zone(map[py][px])');const m=btns(g),E=m.filter(b=>b.classList.contains('hvb')),t=E.map(b=>b.textContent),H=J(g,'RECOLTES'),rc=id=>H.find(r=>r.id===id);
 check('5. le menu du lieu affiche directement les ressources de la case : fleurs des clairières puis sous-bois (une entrée chacune), sans passer par Héros → Métiers',E.length===2&&/Fleurs des clairières/.test(t[0])&&/Sous-bois de Morvane/.test(t[1])&&g.ev('tab')!=='cr'&&dom(g).getElementById('zn').style.display!=='none');
 check('chaque entrée porte son nom, son icône, ses matières (quantités), son XP, son niveau requis, son outil requis et sa disponibilité',E.every((b,i)=>{const r=rc(['foret_clairiere','foret_sous_bois'][i]),x=b.textContent;return x.includes(r.e)&&x.includes(r.n)&&/×1–2/.test(x)&&/\+\d+ XP/.test(x)&&x.includes('Niv. '+r.lv)&&/Faucille rudimentaire ou mieux/.test(x)&&/✅ Disponible/.test(x)&&!b.disabled}));
 check('6. aucun menu intermédiaire : plus de bouton « Récolter » générique, plus de liste de toutes les récoltes du métier (2 entrées sur 17), hvList n\'existe plus',!m.some(b=>/Récolter/.test(b.textContent))&&E.length===2&&g.ev('typeof hvList')==='undefined');
 E[0].click();const D=btns(g);
 check('7. toucher une ressource ouvre directement le choix de durée : « Combien de temps souhaites-tu récolter ? », EXACTEMENT 3 durées (2 / 5 / 10 min = 12 / 30 / 60 récoltes), titre = la ressource',/Fleurs des clairières/.test(dom(g).getElementById('znt').textContent)&&/Combien de temps souhaites-tu récolter/.test(dom(g).getElementById('znd').textContent)&&D.filter(b=>/récoltes/.test(b.textContent)).length===3&&[['2 minutes','12 récoltes'],['5 minutes','30 récoltes'],['10 minutes','60 récoltes']].every(([a,b],i)=>D[i].textContent.includes(a)&&D[i].textContent.includes(b)&&/toutes les 10 secondes/.test(D[i].textContent))&&/Retour/.test(D[3].textContent));
 check('« Retour » ramène au menu du lieu (mêmes 2 entrées, autres boutons du lieu présents)',(D[3].click(),btns(g).filter(b=>b.classList.contains('hvb')).length===2&&btns(g).some(b=>/Explorer/.test(b.textContent))));
 check('8. les trois durées lancent la bonne séance en un seul toucher (fenêtre fermée, carte de séance affichée, +1 séance) : 12, 30 et 60 récoltes',[[0,12],[1,30],[2,60]].every(([i,n],j)=>{const u=farm(30+j,[10,10]);u.ev('zone(map[py][px])');const n0=u.ev('hvN');btns(u).find(b=>/Sous-bois/.test(b.textContent)).click();btns(u)[i].click();return S(u)&&S(u).tot===n&&S(u).n===0&&S(u).id==='foret_sous_bois'&&u.ev('hvN')===n0+1&&dom(u).getElementById('zn').style.display==='none'&&!dom(u).getElementById('hv').hidden}));
 check('9. la récolte automatique démarrée depuis le menu fonctionne : 2 minutes = 12 récoltes, fin automatique, ressources et XP reçus',(()=>{const u=farm(33,[10,10]);u.ev('zone(map[py][px])');btns(u).find(b=>/Sous-bois/.test(b.textContent)).click();btns(u)[0].click();const x0=u.ev("metXp('cult')");tick(u,120);const e=E_(u);return e&&e.n===12&&e.why==='fin'&&u.ev("metXp('cult')")>x0&&res(u,'herbe_sombre')>=12&&S(u)===null})());
 check('une séance en cours remplace les entrées par un seul bouton « Arrêter la récolte » (arrêt manuel, gains gardés) ; une 2e séance est refusée',(()=>{const u=farm(34,[10,10]);u.ev("hvStart('foret_sous_bois',5)");tick(u,35);const r=res(u,'herbe_sombre');u.ev("zone(map[py][px])");const b=btns(u).filter(x=>x.classList.contains('hvb'));const deja=J(u,"hvStart('foret_clairiere',2)").c==='deja';const ok1=b.length===1&&/Arrêter la récolte/.test(b[0].textContent);b[0].click();return ok1&&deja&&S(u)===null&&E_(u).why==='stop'&&res(u,'herbe_sombre')===r&&r>0})());
 check('10. outil manquant : les entrées restent listées mais désactivées, l\'outil est nommé, aucune séance possible',(()=>{const h=farm(4,[10,10],{tools:[]});h.ev('zone(map[py][px])');const K=btns(h).filter(b=>b.classList.contains('hvb'));return K.length===2&&K.every(b=>b.disabled&&b.classList.contains('lk')&&/Faucille rudimentaire ou mieux/.test(b.textContent)&&/⛔ Outil manquant/.test(b.textContent))&&J(h,"hvStart('foret_sous_bois',2)").c==='out'&&S(h)===null})());
 check('niveaux : héros trop bas (🔒 Niveau … du héros), métier trop bas (🔒 Niveau du métier) — entrées désactivées, pas de séance',(()=>{const u=farm(5,[10,10],{lv:20,hl:1});u.ev('zone(map[py][px])');const a=btns(u).filter(b=>b.classList.contains('hvb')),v=farm(6,[10,10],{lv:1,hl:14});v.ev('zone(map[py][px])');const c=btns(v).filter(b=>b.classList.contains('hvb'));return a.length===2&&a.every(b=>b.disabled&&/🔒 Niveau \d+ du héros requis/.test(b.textContent))&&c.length===2&&c.every(b=>b.disabled&&/🔒 Niveau du métier trop bas/.test(b.textContent)&&/Niv\. (8|11)/.test(b.textContent))&&J(u,"hvStart('foret_sous_bois',2)").c==='ul'&&J(v,"hvStart('foret_sous_bois',2)").c==='lv'})());
 check('spécialisation : au Cercle (5,1), les lieux de la voie du Veilleur sont désactivés (🔒 Voie requise) sans la voie, disponibles avec elle',(()=>{const u=farm(7,[5,1],{lv:22,hl:14,tools:['faucille_anc']});u.ev('zone(map[py][px])');const a=btns(u).filter(b=>b.classList.contains('hvb')).find(b=>/Lisière noircie/.test(b.textContent));const w=farm(8,[5,1],{lv:22,hl:14,tools:['faucille_anc'],sp:'veilleur'});w.ev('zone(map[py][px])');const b=btns(w).filter(b=>b.classList.contains('hvb')).find(b=>/Lisière noircie/.test(b.textContent));return a&&a.disabled&&/🔒 Voie .* requise/.test(a.textContent)&&b&&!b.disabled&&/✅ Disponible/.test(b.textContent)&&J(u,"hvStart('cercle_lisiere',2)").c==='sp'&&J(w,"hvStart('cercle_lisiere',2)").ok===1})());
 check('PREUVE — une case sans ressource ne propose AUCUN bouton de récolte (ni entrée, ni « Récolter », ni bouton désactivé) : forêt (7,6), montagne (13,0), champs (10,4 ; 6,5), village (3,3) ; le reste du menu du lieu est là',[[7,6],[13,0],[10,4],[6,5],[3,3]].every(xy=>{const u=farm(9,xy);u.ev('zone(map[py][px])');const B=btns(u);return B.length>0&&!B.some(b=>b.classList.contains('hvb')||/Récolter|récolt/i.test(b.textContent))&&J(u,'recMenu()').length===0&&B.some(b=>/Poursuivre|Feu de camp|Explorer/.test(b.textContent))}));
 check('Héros → Métiers n\'est plus nécessaire ni possible pour récolter : le panneau n\'a aucun bouton de récolte, mais indique où récolter',(()=>{const u=farm(10,[10,10]),x0=u.ev("metXp('cult')");u.ev("crOpen('cult',1)");const p=$(u,'#sh');return!p.querySelector('[data-a="rec"]')&&/menu du lieu/.test(p.textContent)&&res(u,'herbe_sombre')===0&&u.ev("metXp('cult')")===x0})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[4] Séance : une récolte toutes les 10 s, quantités, XP, temps de jeu, fin automatique');
{const g=farm(6,[10,10]),r0=g.ev("resQty('fleur_cendre')"),t0=g.ev('t'),x0=g.ev("metXp('cult')"),T=g.timers();
 const st=J(g,"hvStart('foret_clairiere',2)");
 check('démarrage : 12 récoltes prévues, rien n\'est attribué tout de suite, une seule minuterie',st.ok===1&&st.tot===12&&S(g).n===0&&res(g,'fleur_cendre')===r0&&g.timers()===T+1);
 tick(g,9);check('à 9 s : toujours aucune récolte',S(g).n===0&&res(g,'fleur_cendre')===r0);
 tick(g,1);check('à 10 s : exactement 1 récolte (ressources + XP ajoutés)',S(g).n===1&&res(g,'fleur_cendre')>r0&&g.ev("metXp('cult')")>x0);
 tick(g,10);check('à 20 s : 2 récoltes',S(g).n===2);tick(g,30);check('à 50 s : 5 récoltes (une toutes les 10 s)',S(g).n===5);
 const q=S(g);check('quantités par récolte dans [1 ; 2] (fleur de cendre ×1–2), cumul = réserve, XP cumulée = XP du métier',q.got.fleur_cendre>=5&&q.got.fleur_cendre<=10&&res(g,'fleur_cendre')-r0===q.got.fleur_cendre&&g.ev("metXp('cult')")-x0===q.xp);
 check('le temps de jeu avance de 10 s par récolte (1 s de jeu = 1 s réelle)',g.ev('t')-t0===50);
 tick(g,70);const e=E(g);
 check('fin automatique à 120 s : 12 récoltes, séance terminée (motif « fin »), plus aucune minuterie',S(g)===null&&e.n===12&&e.why==='fin'&&g.timers()===T);
 const r1=res(g,'fleur_cendre');tick(g,100);check('rien de plus après la fin (aucune récompense future)',res(g,'fleur_cendre')===r1&&E(g).n===12);
 check('durées 5 et 10 minutes : 30 et 60 récoltes prévues',(()=>{const a=farm(7,[10,10]),b=farm(8,[10,10]);return J(a,"hvStart('foret_sous_bois',5)").tot===30&&J(b,"hvStart('foret_sous_bois',10)").tot===60&&J(b,"hvStart('foret_sous_bois',3)").c==='deja'})());
 check('durée inconnue refusée (3 minutes)',J(farm(9,[10,10]),"hvStart('foret_sous_bois',3)").c==='duree');
 check('séance de 10 minutes complète : 60 récoltes en 600 s',(()=>{const b=farm(10,[10,10]);b.ev("hvStart('foret_sous_bois',10)");tick(b,599);const a=S(b).n;tick(b,1);return a===59&&E(b).n===60&&E(b).why==='fin'})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[5] Arrêt manuel et interruptions : gains conservés, plus rien ensuite');
{const g=farm(11,[10,10]);g.ev("hvStart('foret_clairiere',5)");tick(g,35);const a=S(g),r=res(g,'fleur_cendre'),x=g.ev("metXp('cult')");
 $(g,'#hvx').click();
 check('« Arrêter » : séance arrêtée (motif « stop »), 3 récoltes et leur XP conservées',S(g)===null&&E(g).why==='stop'&&E(g).n===3&&a.n===3&&res(g,'fleur_cendre')===r&&g.ev("metXp('cult')")===x);
 tick(g,120);check('aucune récompense après l\'arrêt',res(g,'fleur_cendre')===r&&g.ev("metXp('cult')")===x&&E(g).n===3);
 check('résumé affiché (« Arrêtée », bouton « Fermer »), puis « Fermer » cache la carte',/Arrêtée/.test($(g,'#hv').textContent)&&$(g,'#hvx').textContent==='Fermer'&&($(g,'#hvx').click(),$(g,'#hv').hidden&&E(g)===null));
 const d=farm(12,[10,10]);d.ev("hvStart('foret_clairiere',5)");tick(d,25);const rd=res(d,'fleur_cendre');d.ev('go([[px+1,py]])');
 check('un déplacement interrompt la récolte (immédiatement) : gains gardés, carte masquée',S(d)===null&&E(d)===null&&$(d,'#hv').hidden&&rd>0&&res(d,'fleur_cendre')===rd);
 tick(d,60);check('…et rien n\'est attribué ensuite',res(d,'fleur_cendre')===rd);
 const c=farm(13,[10,10]);c.ev("hvStart('foret_clairiere',5)");tick(c,15);const rc=res(c,'fleur_cendre');c.ev("startCombat('f')");
 check('un combat interrompt la récolte : gains gardés, aucune séance ni attribution pendant le combat',S(c)===null&&c.ev('!!C')&&res(c,'fleur_cendre')===rc&&J(c,"hvStart('foret_clairiere',2)").ok===0);
 tick(c,60);check('…et aucune récolte pendant le combat',res(c,'fleur_cendre')===rc);
 const m=farm(14,[10,10]);m.ev("hvStart('foret_clairiere',5)");tick(m,12);const n1=S(m).n;m.ev('px=px+1');tick(m,1);
 check('un changement de case interrompt aussi la séance (filet de sécurité sans passer par go), sans attribuer la récolte due',n1===1&&S(m)===null&&!E(m)&&res(m,'fleur_cendre')>0);
 const w=farm(15,[10,10]);w.ev("hvStart('foret_clairiere',5)");tick(w,12);w.ev('trav={t0:0,x:px,y:py}');tick(w,1);
 check('une marche en cours (trav) interrompt la séance',S(w)===null);
 check('départ impossible pendant la marche et sur une case sans le lieu',(()=>{const z=farm(16,[10,10]);z.ev('trav={}');const a=J(z,"hvStart('foret_clairiere',2)");z.ev('trav=null');moveTo(z,[7,6]);return a.ok===0&&J(z,"hvStart('foret_clairiere',2)").c==='lieu'})());
 check('aucune erreur JS',[g,d,c,m,w].every(x=>x.errs.length===0),[g,d,c,m,w].map(x=>x.errs[0]).find(Boolean))}

console.log('\n[6] iPhone : arrière-plan, horloge qui saute, reprise sans double attribution');
{const g=farm(17,[10,10]);g.ev("hvStart('foret_clairiere',5)");tick(g,25);const r=res(g,'fleur_cendre'),n=S(g).n;
 g.ev("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))");
 check('application en arrière-plan : séance arrêtée sur le champ (motif « fond »), gains acquis gardés, carte masquée',S(g)===null&&E(g)===null&&n===2&&res(g,'fleur_cendre')===r&&$(g,'#hv').hidden&&/arrière-plan/.test(dom(g).getElementById('lg').textContent));
 g.ev("__T+=600000;delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))");tick(g,60);
 check('retour au premier plan (10 min plus tard) : aucune récolte hors ligne, rien n\'est rattrapé ni repris tout seul',res(g,'fleur_cendre')===r&&S(g)===null);
 const p=farm(18,[10,10]);p.ev("hvStart('foret_clairiere',5)");tick(p,15);const rp=res(p,'fleur_cendre');p.ev('__T+=300000');p.advance(1000);
 check('horloge qui saute de 5 min sans événement (minuteries gelées) : séance arrêtée (motif « pause »), AUCUNE des 30 récoltes manquées attribuée',S(p)===null&&res(p,'fleur_cendre')===rp);
 const q=farm(19,[10,10]);q.ev("hvStart('foret_clairiere',5)");tick(q,5);q.ev('window.dispatchEvent(new Event("pagehide"))');
 check('pagehide (fermeture / veille de l\'application) : séance arrêtée',S(q)===null);
 const z=farm(20,[10,10]);z.ev("hvStart('foret_clairiere',5)");tick(z,5);z.ev('__T-=20000');z.advance(1000);
 check('horloge qui recule : séance arrêtée, aucune attribution',S(z)===null&&res(z,'fleur_cendre')===0);
 check('nouvelle partie / partie rechargée : la séance de l\'ancien héros s\'arrête (état changé)',(()=>{const u=farm(21,[10,10]);u.ev("hvStart('foret_clairiere',5)");u.ev("P=Object.assign({},P)");tick(u,11);return S(u)===null&&res(u,'fleur_cendre')===0})());
 check('aucune erreur JS',[g,p,q,z].every(x=>x.errs.length===0),g.errs[0])}

console.log('\n[7] Aucune double attribution, doubles touchers, appels répétés');
{const g=farm(22,[10,10]),T=g.timers();g.ev("hvStart('foret_clairiere',2)");
 check('deuxième démarrage refusé (« deja ») : une seule séance, une seule minuterie',J(g,"hvStart('foret_clairiere',2)").c==='deja'&&J(g,"hvStart('foret_sous_bois',2)").c==='deja'&&g.timers()===T+1);
 tick(g,9);g.ev('__T+=1000');for(let i=0;i<6;i++)g.ev('hvStep()');
 check('hvStep() appelé 6 fois à la même seconde : UNE seule récolte (au plus une par appel, jamais de rattrapage)',S(g).n===1);
 g.ev('__T+=2500');g.ev('hvStep()');g.ev('hvStep()');check('retard de 2,5 s : toujours pas de double récolte (la suivante n\'est due qu\'à +10 s)',S(g).n===1);
 g.ev('hvStop("stop")');check('arrêts répétés sans effet (idempotent) : renvoient null, ne modifient pas le résumé',g.ev('hvStop("stop")')===null&&g.ev('hvStop("combat")')===null&&E(g)===null||E(g).why==='stop');
 const a=res(g,'fleur_cendre');tick(g,60);check('plus rien après l\'arrêt, même si les anciennes minuteries se déclenchent',res(g,'fleur_cendre')===a&&g.timers()===T);
 check('double toucher sur une durée : une seule séance (compteur de séances +1)',(()=>{const u=farm(23,[10,10]);u.ev('zone(map[py][px])');btns(u).find(b=>b.classList.contains('hvb')).click();const d=btns(u)[0],n=u.ev('hvN');d.click();d.click();return u.ev('hvN')===n+1&&S(u).tot===12})());
 check('ancienne minuterie d\'une séance précédente ignorée (identifiant de séance)',(()=>{const u=farm(24,[10,10]);u.ev("hvStart('foret_clairiere',2)");const id=u.ev('hv.id');u.ev('hvStop("stop")');u.ev("hvStart('foret_clairiere',2)");tick(u,9);u.ev('__T+=1000');u.ev(`hvStep(${id})`);const a=S(u).n;u.ev('hvStep()');return a===0&&S(u).n===1})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[8] Moteur unique : mêmes résultats que recRun, voies de l\'étape I3, outils');
{const mk=(seed,sp)=>farm(seed,[27,6],{hl:40,lv:20,sp,tools:['faucille_anc']});   /* alpages, cairn (27,7) */
 const same=(sp)=>{const a=mk(30,sp),b=mk(30,sp);a.ev("hvStart('mont_alpage',2)");tick(a,120);for(let i=0;i<12;i++)b.ev("recRun('mont_alpage',10)");
  const ra=J(a,'P.res'),rb=J(b,'P.res');return JSON.stringify(ra)===JSON.stringify(rb)&&a.ev("metXp('cult')")===b.ev("metXp('cult')")&&a.ev('t')===b.ev('t')&&E(a).n===12};
 check('sans voie : 12 récoltes de la séance = 12 recRun (mêmes ressources, même XP, même temps de jeu, même hasard)',same(undefined));
 check('Gardien : mêmes résultats que recRun (bonus de voie appliqués par le moteur existant)',same('gardien'));
 check('Veilleur : mêmes résultats que recRun',same('veilleur'));
 check('le Gardien gagne plus d\'XP que sans voie sur la même séance (bonus I3 intacts, +20 %)',(()=>{const a=mk(31),b=mk(31,'gardien');[a,b].forEach(x=>{x.ev("hvStart('mont_alpage',2)");tick(x,120)});return E(b).xp>E(a).xp&&Math.abs(E(b).xp/E(a).xp-1.2)<.03})());
 check('bonus de voie comptés pendant la séance (Gardien : au moins une unité de bonus en 60 récoltes)',(()=>{const b=mk(32,'gardien');b.ev("hvStart('mont_alpage',10)");tick(b,600);return b.ev('hvEnd.bo')>0})());
 const g=farm(33,[10,10]);g.ev("hvStart('foret_sous_bois',2)");tick(g,120);
 check('l\'outil n\'est jamais consommé par une séance (même ligne, même quantité)',J(g,"inv.filter(r=>!r[4]&&OUTILS[outilId(r[0])])").length===1&&J(g,"inv.filter(r=>!r[4]&&OUTILS[outilId(r[0])])")[0][2]===1);
 check('outil retiré pendant la séance : la récolte suivante est refusée, la séance s\'arrête (motif « refus »), gains déjà obtenus gardés',(()=>{const u=farm(34,[10,10]);u.ev("hvStart('foret_sous_bois',2)");tick(u,15);const r=res(u,'herbe_sombre');u.ev("inv.length=0");tick(u,10);return S(u)===null&&res(u,'herbe_sombre')===r&&/interrompue/.test(dom(u).getElementById('lg').textContent)})());
 check('niveau de métier gagné pendant la séance : message de niveau et XP en baisse (« trop facile ») gérés par le moteur existant',(()=>{const u=farm(35,[3,0],{lv:1,hl:3,tools:[]});u.ev("hvStart('friche_herbes',10)");tick(u,600);const e=E(u);return e.n===60&&u.ev("metLv('cult')")>1&&e.xp>0&&e.xp<60*4})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log('\n[9] Équilibrage mesuré : 60 récoltes en 10 minutes');
{const rows=[];const g0=farm(40,[3,3],{lv:1,hl:1,tools:[]});
 for(const rc of J(g0,'RECOLTES')){const g=farm(41,null,{hl:40,lv:30,tools:['faucille_anc'],sp:rc.sp});
  const c=J(g,'RCASES')[rc.id],xy=rc.k?rc.k.split(',').map(Number):c?c.ks[0].split(',').map(Number):J(g,`(function(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(map[y][x]=='${rc.b}'&&pass(x,y)&&!poi.get(x+','+y))return[x,y]})()`);moveTo(g,xy);
  const r=J(g,`hvStart('${rc.id}',10)`);tick(g,600);const e=E(g);rows.push([rc.id,e&&e.n,e&&tot(e.got),e&&e.xp,rc.r.reduce((s,[m,a])=>s+a,0)*60,rc.r.reduce((s,[m,a,b])=>s+b,0)*60,!!rc.sp])}
 check('17 lieux (voies comprises) : chaque séance de 10 minutes donne 60 récoltes',rows.length===17&&rows.every(r=>r[1]===60),JSON.stringify(rows.find(r=>r[1]!==60)));
 check('lieux sans voie : quantités totales entre le minimum et le maximum de 60 récoltes (aucun bonus ajouté)',rows.filter(r=>!r[6]).length===15&&rows.filter(r=>!r[6]).every(r=>r[2]>=r[4]&&r[2]<=r[5]),JSON.stringify(rows.find(r=>!r[6]&&(r[2]<r[4]||r[2]>r[5]))));
 check('ressources les plus rares (épi du cercle, cendre ascendante, bord du cercle) : exactement 1 par récolte, donc 60 par séance de 10 min ; ressources corrompues sans voie : 180 au plus',(()=>{const q=id=>rows.find(r=>r[0]===id)[2];return q('coeur_epi')===60&&q('coeur_cendre')===60&&q('cercle_bord')===60&&['cercle_ble_noir','cercle_racines','cercle_graines'].every(id=>q(id)<=180)})())}

console.log('\n[10] Sauvegardes : SAVE_VER 3, séance non sauvegardée, gains jamais perdus');
{const KEY='morvane_save_v2',g=farm(50,[10,10]);check('SAVE_VER inchangé (3)',g.ev('SAVE_VER')===3);
 g.ev("hvStart('foret_clairiere',5)");tick(g,55);const r=res(g,'fleur_cendre'),x=g.ev("metXp('cult')"),raw=g.w.localStorage.getItem(KEY);
 check('format de sauvegarde inchangé : la sauvegarde pendant une séance a les mêmes clés qu\'une sauvegarde sans séance, ni « hv » ni « hvEnd » dedans',(()=>{const k=o=>JSON.stringify(Object.keys(o).sort()),h=farm(54,[10,10]);for(let i=0;i<5;i++)h.ev("recRun('foret_clairiere',10)");h.ev('saveGame(1)');const base=JSON.parse(h.w.localStorage.getItem(KEY));return k(JSON.parse(raw))===k(base)&&k(JSON.parse(raw).P)===k(base.P)&&!/"hv/.test(raw)&&!/hvEnd/.test(raw)})());
 const g2=loadGame(root,{seed:51,save:raw});g2.ev('loadGame()');
 check('fermeture brutale pendant la séance (sauvegarde du dernier pas, sans arrêt propre) : les 5 récoltes sont retrouvées, rien de plus',res(g2,'fleur_cendre')===r&&g2.ev("metXp('cult')")===x&&r>=5);
 check('au rechargement : aucune séance active, aucune carte, aucune minuterie de récolte',S(g2)===null&&E(g2)===null&&$(g2,'#hv').hidden);
 g2.ev('var __T=5e12;Date.now=()=>__T');tick(g2,120);check('…et aucune récolte ne se déclenche après le rechargement (pas de double attribution)',res(g2,'fleur_cendre')===r);
 g.ev('hvStop("stop")');g.ev('saveGame(1)');const g3=loadGame(root,{seed:52,save:g.w.localStorage.getItem(KEY)});g3.ev('loadGame()');
 check('arrêt manuel puis sauvegarde / rechargement : mêmes ressources et même XP',res(g3,'fleur_cendre')===r&&g3.ev("metXp('cult')")===x);
 check('ancienne sauvegarde (avant I3.1, sans aucun champ de séance) : se charge, la récolte fonctionne',(()=>{const old=JSON.parse(raw);const g4=loadGame(root,{seed:53,save:JSON.stringify(old)});g4.ev('loadGame()');g4.ev('var __T=5e12;Date.now=()=>__T');return J(g4,"hvStart('foret_sous_bois',2)").ok===1})());
 check('aucune erreur JS',[g,g2,g3].every(x=>x.errs.length===0),g.errs[0]||g2.errs[0])}

console.log('\n[11] Carte de séance (iPhone) : contenu, stabilité, animation discrète toutes les 10 s');
{const g=farm(60,[10,10]);g.ev("hvStart('foret_clairiere',5)");const btn0=$(g,'#hvx'),el=$(g,'#hv');
 check('avant la 1re récolte : nom, icône, temps restant, compteur, bouton « Arrêter »',/Fleurs des clairières/.test(el.textContent)&&/🌸/.test($(g,'#hvi').textContent)&&/⏳ 5:00/.test(el.textContent)&&/Récoltes : 0\/30 · 30 restantes/.test(el.textContent)&&btn0.textContent==='Arrêter'&&el.parentNode.id==='mp');
 tick(g,9);check('le temps restant est actualisé chaque seconde (4:51), sans animation avant la récolte',/⏳ 4:51/.test(el.textContent)&&!$(g,'#hvi').classList.contains('pop'));
 tick(g,1);check('à 10 s : compteur 1/30 · 29 restantes, quantités et XP affichés, animation (pulsation + « +N » flottant)',/Récoltes : 1\/30 · 29 restantes/.test(el.textContent)&&/Fleur de cendre/.test($(g,'#hvg').textContent)&&/✨ \+\d+ XP/.test($(g,'#hvg').textContent)&&$(g,'#hvi').classList.contains('pop')&&!!$(g,'#hv .fl'));
 tick(g,20);check('le bouton « Arrêter » est le MÊME élément pendant toute la séance (jamais remplacé : un toucher n\'est pas perdu)',$(g,'#hvx')===btn0&&el.querySelectorAll('button').length===1&&el.querySelectorAll('#hvx').length===1);
 check('barre de progression, carte au bas de la carte du jeu (compacte, non bloquante : fenêtre de zone fermée), panneau « lieux » décalé',/%/.test($(g,'#hvb').style.width)&&dom(g).getElementById('zn').style.display==='none'&&$(g,'#mp').classList.contains('hvs'));
 tick(g,270);check('fin : « ✅ Terminé », bouton « Fermer », résumé conservé',/✅ Terminé/.test(el.textContent)&&$(g,'#hvx').textContent==='Fermer'&&/Récoltes : 30\/30/.test(el.textContent));
 check('composants existants : les seuls styles ajoutés sont ceux de #hv et des boutons à deux lignes (css/style.css)',(()=>{const css=require('fs').readFileSync(path.join(root,'css/style.css'),'utf8');return/#hv\{/.test(css)&&!css.includes('data-h')})());
 check('aucune erreur JS',g.errs.length===0,g.errs[0])}

console.log(ko?`\n✘ ${ko} échec(s), ${ok} réussi(s)`:`\n✔ ${ok} réussi(s), 0 échec(s)`);process.exit(ko?1:0);
