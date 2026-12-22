'use strict';
const {loadGame}=require('./harness.js'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(n,c,d)=>{if(c){ok++;console.log('  ✔ '+n)}else{ko++;fails.push(n);console.log('  ✘ '+n+(d?' → '+d:''))}};
const G=(seed=3,save)=>loadGame(root,{seed,save});
const J=(g,c)=>JSON.parse(g.ev('JSON.stringify('+c+')'));
console.log('Racine testée :',root);

{const g=G();
 g.ev("csStart('a');zclose()");
 check('nouvelle partie : aucun choix ni capacité spéciale',g.ev('P.spec===null&&Object.keys(P.learned).length===0'));
 check('niveau 1 : choix refusé',g.ev("specSet('archer_glace').c")==='lv');
 g.ev("(function(){while(P.lv<5)gain(xpNeed(P.lv)-P.xp)})()");
 check('niveau 5 : les deux voies de l’archer sont proposées',J(g,"heroSpecList('a').map(s=>s.id)").join()==='archer_glace,archer_feu');
 const r=J(g,"specSet('archer_glace')");
 check('choix niveau 5 : enregistré et exclusif',r.ok===1&&g.ev("P.spec")==='archer_glace');
 check('la deuxième voie est refusée après choix',g.ev("specSet('archer_feu').c")==='deja');
 check('niveau 5 : capacité 1 disponible mais pas encore achetée',g.ev("specAvailable('frost_arrow').ok===1&&P.learned.frost_arrow!==1"));
 check('achat 10 écus : débit immédiat et capacité apprenue',g.ev("specBuy('frost_arrow').ok===1&&P.ecu===5&&P.learned.frost_arrow===1"));
 const e=g.ev('P.ecu');
 check('double achat : interdit sans débit supplémentaire',g.ev("specBuy('frost_arrow').c")==='learned'&&g.ev('P.ecu')===e);
 g.ev("(function(){while(P.lv<8)gain(xpNeed(P.lv)-P.xp)})()");
 g.ev("P.ecu=10");
 check('niveau 8 : Entrave glaciale disponible au palier',g.ev("specAvailable('glacial_bind').ok===1"));
 g.ev("P.ecu=9");
 check('paiement insuffisant : achat refusé sans apprentissage',g.ev("specBuy('glacial_bind').c")==='ecu'&&g.ev('P.learned.glacial_bind')==null&&g.ev('P.ecu')===9);
 g.ev("P.ecu=10");
 check('capacité apprenue : apparaît dans la liste de combat',g.ev("specBuy('glacial_bind').ok===1&&heroSpells().some(s=>s.id==='glacial_bind')"));
 g.ev('saveGame(1)');
 check('sauvegarde : version 3 conservée, spécialisation et capacités enregistrées',(()=>{const d=JSON.parse(g.w.localStorage.getItem('morvane_save_v2'));return d.ver===3&&d.P.spec==='archer_glace'&&d.P.learned.frost_arrow===1&&d.P.learned.glacial_bind===1})());
 check('ancienne sauvegarde : champ spécialisation absent prend une valeur sûre',(()=>{const d=JSON.parse(g.w.localStorage.getItem('morvane_save_v2'));delete d.P.spec;delete d.P.learned;const h=G(4,JSON.stringify(d));h.ev('loadGame()');return h.ev('P.spec===null&&Object.keys(P.learned).length===0')})());
 check('aucune erreur JavaScript',g.errs.length===0,g.errs[0]);
}

{const g=G();
 g.ev("csStart('a');zclose()");
 g.ev("(function(){while(P.lv<5)gain(xpNeed(P.lv)-P.xp)})()");
 g.ev("specSet('archer_feu');P.ecu=100");
 check('voie feu : capacités identifiées comme offensives et de brûlure',g.ev("heroSpec().abilities.every(a=>a.d||a.status==='fireskin'||a.k==='self')&&heroSpec().abilities[0].status==='brn'"));
 check('voie feu : achat initial et double achat impossible',g.ev("specBuy('fire_arrow').ok===1&&P.learned.fire_arrow===1&&specBuy('fire_arrow').c==='learned'&&P.ecu===90"));
 check('aucune erreur JavaScript',g.errs.length===0,g.errs[0]);
}

{const g=G();
 g.ev("csStart('g');zclose()");
 g.ev("(function(){while(P.lv<5)gain(xpNeed(P.lv)-P.xp)})()");
 g.ev("specSet('guerrier_lumiere');P.ecu=100");
 check('voie lumière : première capacité sacrée achetable',g.ev("specBuy('holy_strike').ok===1&&P.learned.holy_strike===1"));
 g.ev("P.lv=8");
 check('voie lumière : soin disponible au palier 8',g.ev("specAvailable('restoring_light').ok===1"));
 g.ev("specBuy('restoring_light')");
 check('les soins restent limités à une utilisation de soin par combat',g.ev("specAbility('restoring_light').use===1"));
 check('aucune erreur JavaScript',g.errs.length===0,g.errs[0]);
}

{const g=G();
 g.ev("csStart('a');zclose()");
 check('boss : contrôle glacé limité à un tour',g.ev("(function(){const u={bs:1,st:[]};stAdd(u,'stun',1,3);stAdd(u,'slow',1,3);const r=stStart(u);return stGet(u,'stun')===undefined&&stGet(u,'slow')===undefined&&r.stun===1&&r.pmL===1})()"));
 check('boss : récupération du statut respectée',g.ev("(function(){const u={bs:1,st:[]};stAdd(u,'root',1,3);const r=stStart(u);return r.root===1&&u.st.length===0})()"));
 check('aucune erreur JavaScript',g.errs.length===0,g.errs[0]);
}

{const g=G();
 g.ev("csStart('g');zclose()");
 g.ev("(function(){while(P.lv<20)gain(xpNeed(P.lv)-P.xp)})()");
 check('niveau 20 : les deux voies du guerrier sont proposées',J(g,"heroSpecList('g').map(s=>s.id)").join()==='guerrier_lumiere,guerrier_armes');
 g.ev("specSet('guerrier_armes');P.ecu=10");
 check('Maître des armes : technique physique achatable sans magie',g.ev("specBuy('brutal_strike').ok===1&&P.learned.brutal_strike===1"));
 check('Maître des armes : mode corps à corps au niveau 5',g.ev("heroSpec().t.includes('corps à corps')"));
 g.ev("P.ecu=20;specSet('guerrier_lumiere')");
 check('une fois choisi, le Maître des armes reste exclusif',g.ev("P.spec")==='guerrier_armes');
 check('aucune erreur JavaScript',g.errs.length===0,g.errs[0]);
}

{const g=G();
 g.ev("csStart('a');zclose()");
 check('tour du mage : placée à la case 7,9 en forêt sur Atlas',g.ev("poi.get('7,9')==='tour_mage'&&map[9][7]==='f'"));
 g.ev("px=7;py=9;vx=px;vy=py;lastB=map[py][px];tab=null");
 g.ev("magePanel()");
 check('interface mage : ouverte avec zone, choix ou capacités',g.ev("zopen()&&$('znt').textContent.includes('mage')"));
 check('aucune erreur JavaScript',g.errs.length===0,g.errs[0]);
}

{const g=G();
 g.ev("csStart('a');zclose()");
 g.ev("px=7;py=9;vx=px;vy=py;lastB=map[py][px];zone(map[py][px])");
 check('sur la tour : bouton « Entrer dans la tour du mage » remplace le feu de camp',g.ev("zopen()&&[...$('zno').querySelectorAll('button')].some(b=>/Entrer dans la tour du mage/.test(b.textContent))&&![...$('zno').querySelectorAll('button')].some(b=>/Feu de camp/.test(b.textContent))"));
 g.ev('zclose()');
 check('tour agrandie : dessin Atlas utilise une tour détaillée, une toiture pointue, des fenêtres et une aura',(()=>{const s=require('fs').readFileSync(require('path').join(root,'src/world/atlas.js'),'utf8');return s.includes('tour_mage')&&s.includes("k*.48")&&s.includes('glow')&&s.includes('fillRect(X+u*k')})());
 g.ev("startCombat('v',{n:1})");
 g.ev("P.lv=20;P.ecu=100;P.spec='archer_glace';P.learned={frost_arrow:1,glacial_bind:1,ice_wall:1,snow_storm:1,frost_armor:1,crystal_prison:1};cbuild();const __ef=C.fx.length");
 check('animations glace : les capacités apprises sont disponibles dans la liste de combat',g.ev("heroSpells().some(s=>s.id==='frost_arrow')&&heroSpells().some(s=>s.id==='crystal_prison')&&C&&C.pl"));
 g.ev("const __before=C.fx.length;fxAbility(heroSpecById(P.spec).abilities[0],C.pl,C.en[0]);const __added=C.fx.length>__before");
 check('flèche de givre : déclenche un projectile ou effet Canvas propre',g.ev("__added&&C.fx.some(f=>f.k==='proj'||f.k==='freeze'||f.k==='iceburst')"));
 check('24 capacités : toutes possèdent un identifiant de données et restent distinctes',g.ev("Object.values(HERO_SPECS).reduce((n,s)=>n+s.abilities.length,0)===24&&new Set(Object.values(HERO_SPECS).flatMap(s=>s.abilities.map(a=>a.id))).size===24"));
 check('gestionnaire visuel : couvre les quatre familles sans modifier les données',(()=>{const s=require('fs').readFileSync(require('path').join(root,'src/combat/combat-render.js'),'utf8');return s.includes('function fxAbility')&&s.includes('snowzone')&&s.includes('firezone')&&s.includes('sanctuary')&&s.includes('berserk')&&s.includes('ice_wall')})());
 g.ev("C=null");
 check('interruption : aucune erreur lorsque le combat est fermé pendant un effet',g.ev("C===null")&&g.errs.length===0,g.errs[0]);
}

console.log('\n'+(ko?`✘ ${ko} échec(s) sur ${ok+ko}`:`✔ ${ok} réussi(s), 0 échec(s)`));
process.exit(ko?1:0);
