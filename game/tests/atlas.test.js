'use strict';
/* Atlas (refonte graphique, phase 3 : pilote 3.2, toute la carte 3.3) — jsdom, sans rendu réel : le nouveau rendu ne change ni l'état, ni les déplacements, ni le brouillard, ni les lieux, ni le hasard ;
   l'ancien rendu reste le repli. Les pixels (brouillard, cases inconnues) se contrôlent dans un vrai Chromium : python3 tests/atlas-check.py.
   Usage : node tests/atlas.test.js [racine] */
const {loadGame}=require('./harness.js'),path=require('path'),fs=require('fs');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const check=(n,c,d)=>{if(c){ok++;console.log('  ✔ '+n)}else{ko++;console.log('  ✘ '+n+(d?'  → '+d:''))}};
console.log('Racine testée :',root);
const FX=fs.readFileSync(path.join(__dirname,'fixtures','guerrier-niv3-equipe.json'),'utf8');   /* partie existante : un joueur, comme dans rendu.test.js */
const G=s=>{const g=loadGame(root,{seed:7,search:s||'',save:FX});g.w.document.getElementById('ld').click();return g};
/* même séance dans les deux rendus : révélations, quatre trajets réels (mode instantané), cache + image à chaque étape */
const S=`(()=>{instant=true;revealAt(3,3,6);revealAt(8,7,3);revealAt(12,3,3);const o=[];for(const[x,y]of[[5,5],[8,7],[10,5],[3,3]]){const p=pathTo(x,y,1);if(p&&p.length)go(p);bake();mdraw(1000+o.length*16);o.push([px,py,t,p?p.length:-1])}
 return JSON.stringify({o,seen:[...seen].sort(),px,py,t,P,poi:[...poi].sort().join(),rd:[...RD].sort().join(),map:map.map(r=>r.join('')).join('|'),tr:Object.keys(TR).length,rnd:[Math.random(),Math.random()]})})()`;
const A=G(),B=G('?rendu=atlas'),C=G('?rendu=ancien');
check('par défaut et ?rendu=atlas : nouvel atlas actif ; ?rendu=ancien : repli historique',A.ev('atlOn()')===true&&C.ev('atlOn()')===false&&B.ev('atlOn()')===true);
check('zone atlas = toute la carte (phase 3.3) : toute case de terre, jamais l’eau, y compris au démarrage',B.ev('(()=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(atlZ(x,y)!==(bio(x,y)!==\"w\"))return false;return ATL_Z.join()===[0,0,N-1,N-1].join()})()')&&A.ev('(()=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(atlZ(x,y)!==(bio(x,y)!==\"w\"))return false;return true})()')&&C.ev('(()=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(atlZ(x,y))return false;return true})()'));
check('la zone reste réglable (couture avec l’ancien rendu) : ATL_Z réduit à l’ancien pilote → atlZ suit, puis retour à la carte entière',B.ev('(()=>{const s=ATL_Z.slice();ATL_Z[2]=15;ATL_Z[3]=12;let a=true;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(bio(x,y)!==\"w\")a=a&&atlZ(x,y)===(x<=15&&y<=12);ATL_Z[2]=s[2];ATL_Z[3]=s[3];return a&&atlZ(31,31)===(bio(31,31)!==\"w\")})()'));
/* ---- phase 3.3 : généralisation à toute la carte ---- */
const COV=B.ev(`(()=>{const R={b:new Set(),reg:new Set()};for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(atlZ(x,y)){R.b.add(bio(x,y));R.reg.add(bio(x,y)+REG[y][x])}return JSON.stringify({b:[...R.b].sort(),reg:[...R.reg].sort()})})()`);
const cov=JSON.parse(COV);
check('toutes les régions : champs, forêts (4 : Murmures, Morvane, Corbeaux, Loups), montagnes (3 : Pics de Cendre, Crocs du Nord, Mont Désolé) et village ont des cases dessinées par l’atlas',cov.b.join()==='c,f,m,v'&&['f1','f2','f3','f4','m5','m6','m7'].every(r=>cov.reg.includes(r)),COV);
check('les trois massifs ont chacun leur identité (ATL_MS : hauteur, ombre, largeur, neige) et leur palette (mpal : roche, neige, cairns) ; seuls les Pics de Cendre fument',B.ev('(()=>{const M=[5,6,7].map(j=>ATL_MS[j]);return M.every(Boolean)&&new Set(M.map(m=>m.H)).size===3&&new Set(M.map(m=>m.w)).size===3&&new Set(M.map(m=>m.sn)).size===3&&ATL_MS[5].sm===1&&!ATL_MS[6].sm&&!ATL_MS[7].sm&&mpal(6).sharp>1&&mpal(7).snowMin===3})()'));
const B2=G('?rendu=atlas'),A2=G('?rendu=ancien');   /* instances à part : ces contrôles remplissent la carte, ils ne doivent pas toucher à celles de la séance comparée ci-dessous */
check('lieux : les 14 types de lieux (SITE) ont un décor atlas, les deux ponts aussi, et ils se dessinent sans erreur',B2.ev('(()=>{const I=[];Object.keys(SITE).forEach(t=>atlSite(t,3,12,40,I));if(I.length!==Object.keys(SITE).length||Object.keys(SITE).length!==14)return false;const J=[];BR.forEach(k=>{const[x,y]=k.split(\",\").map(Number);seen.add(k);atlBridge(x,y,40,J)});if(J.length!==BR.size||BR.size!==2)return false;cx=oc.getContext(\"2d\");[...I,...J].forEach(o=>{atlReset();o.f()});return true})()')&&B2.errs.length===0,B2.errs[0]);
check('plus aucun reste de l’ancien décor : ground() jamais appelé, props() seulement pour les cases d’eau (ponts redessinés par atlBridge), carte entièrement découverte',B2.ev('(()=>{const g=ground,p=props;let ng=0,np=0,bad=0;ground=function(){ng++;return g.apply(this,arguments)};props=function(x,y){np++;if(bio(x,y)!==\"w\")bad++;return p.apply(this,arguments)};for(let y=0;y<N;y++)for(let x=0;x<N;x++)seen.add(x+\",\"+y);bake();ground=g;props=p;return ng===0&&bad===0&&np>0})()'));
check('arbres et pics en sprites : un second bake de la même carte ne crée aucun sprite (mêmes clés), et l’ancien rendu n’en crée aucun',B2.ev('(()=>{bake();const a=[...atlSp.keys()].join();bake();return atlSp.size>200&&a===[...atlSp.keys()].join()})()')&&A2.ev('(()=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)seen.add(x+\",\"+y);bake();return atlSp.size===0})()'));
const ra=A.ev(S),rb=B.ev(S),rc=C.ev(S);
check('même séance : état, joueur, cases découvertes (brouillard), trajets, lieux, routes, carte et arbres identiques entre ancien rendu et atlas',ra===rb&&ra===rc,ra===rb?'':'écart d’état');
check('la séance contient de vrais trajets (au moins un déplacement effectif)',JSON.parse(ra).o.some(r=>r[3]>0));
check('le dessin ne consomme aucun hasard du jeu (mêmes deux tirages suivants)',JSON.parse(ra).rnd.join()===JSON.parse(rb).rnd.join());
check('aucune erreur dans les trois séances (ancien, atlas, ancien forcé)',A.errs.length+B.errs.length+C.errs.length===0,[...A.errs,...B.errs,...C.errs][0]);
const ALL=`(()=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)seen.add(x+','+y);bake();for(let i=0;i<5;i++)mdraw(2000+i*16);return seen.size})()`;
check('carte entièrement découverte : cache et images sans erreur, ancien rendu comme atlas',A.ev(ALL)===1024&&B.ev(ALL)===1024&&A.errs.length+B.errs.length===0,B.errs[0]);
const D=G();D.ev(`(()=>{revealAt(3,3,6);bake();mdraw(1000)})()`);D.ev(`RENDU.set('atlas',false)`);const off=D.ev(`(()=>{mdraw(1016);return bAtl===false&&!atlOn()})()`);D.ev(`RENDU.set('atlas',true)`);const flip=D.ev(`(()=>{mdraw(1032);return bAtl===true&&atlOn()})()`);
check('bascule en cours de séance : le cache suit le passage nouveau → historique → nouveau sans erreur',off&&flip&&D.errs.length===0,D.errs[0]);
check('la sauvegarde ne garde aucune trace du choix (clé morvane_rendu absente avec ?rendu=atlas)',(()=>{const s=B.w.localStorage;for(let i=0;i<s.length;i++)if(s.key(i)==='morvane_rendu')return false;return true})());
const src=fs.readFileSync(path.join(root,'src/world/atlas.js'),'utf8');
check('atlas.js : aucun Math.random (hasard pur rnd uniquement), aucun accès à localStorage ni à la sauvegarde',!/Math\.random|localStorage|sessionStorage/.test(src.replace(/\/\*[\s\S]*?\*\//g,'')));
console.log('\n'+(ko?'✘':'✔')+' '+ok+' réussi(s), '+ko+' échec(s)');process.exit(ko?1:0);
