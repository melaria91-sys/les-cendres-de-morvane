'use strict';
const {loadGame}=require('./harness.js'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let ok=0,ko=0;const fails=[];
const check=(name,cond,detail)=>{if(cond){ok++;console.log('  ✔ '+name)}else{ko++;fails.push(name);console.log('  ✘ '+name+(detail?'  → '+detail:''))}};
const G=(seed=1)=>loadGame(root,{seed});

console.log('Racine testée :',root);
let g=G(1);g.ev("csStart('g');zclose()");
check('nouvelle partie : stock du marchand initialisé sans modifier le solde',g.ev("P.ecu")===15&&g.ev("P.shop.pain_rassis")===5&&g.ev("P.shop.pain_survivant")===3,g.ev("P.ecu+' / '+JSON.stringify(P.shop)"));
check('marchand fermé avant déblocage',g.ev("ecoMerchantUnlocked()")===false);
g.ev("QM.add('hesper');QS.h1={s:2,p:0};P.lv=3");
check('marchand débloqué après la quête de Hesper',g.ev("ecoMerchantUnlocked()")===true);
check('marchand visible dans les données du village',g.ev("!!VILLE.L.find(l=>l.id=='marchand'&&l.k=='act')")===true);

g=G(2);g.ev("csStart('g');zclose();inv=[]");
check('achat : stock limité, bourse débitée et pile ajoutée',g.ev("ecoBuy('pain_rassis')")===1&&g.ev("P.ecu")===11&&g.ev("P.shop.pain_rassis")===4&&g.ev("inv.find(r=>r[0]=='Pain rassis')[2]")===1,g.ev("JSON.stringify({ecu:P.ecu,shop:P.shop,inv:inv})"));
g.ev("P.ecu=3");
check('achat insuffisant : rien n’est consommé',g.ev("ecoBuy('pain_survivant')")===0&&g.ev("P.ecu")===3&&g.ev("P.shop.pain_survivant")===3);

g=G(3);g.ev("csStart('g');zclose();P.res={peau_brute:5}");
check('vente de ressource : quantité vérifiée, solde crédité',g.ev("ecoSellResource('peau_brute',3)")===3&&g.ev("P.res.peau_brute")===2&&g.ev("P.ecu")===21&&JSON.parse(g.w.localStorage.getItem('morvane_save_v2')).P.ecu===21);

g=G(4);g.ev("csStart('g');zclose();P.res={pomme:3};QS.e1={s:1,p:0}");
check('ressource réservée à une quête : impossible à vendre',g.ev("ecoSellResource('pomme',1)")===0&&g.ev("P.res.pomme")===3&&g.ev("P.ecu")===15);

g=G(5);g.ev("csStart('g');zclose();give(IT('ceinture_cuir'));give(IT('couronne'));give(IT('gilet_maire'))");
check('objet commun fabriqué : revente autorisée',g.ev("ecoSellEquipment(inv.findIndex(r=>r[4]=='ceinture_cuir'))")===1&&g.ev("P.ecu")===21);
check('couronne légendaire : jamais revendable',g.ev("ecoSellEquipment(inv.findIndex(r=>r[4]=='couronne'))")===0&&g.ev("P.ecu")===21);
check('objet de quête : jamais revendable',g.ev("ecoSellEquipment(inv.findIndex(r=>r[4]=='gilet_maire'))")===0&&g.ev("P.ecu")===21);

g=G(6);g.ev("csStart('g');zclose();give(IT('plastron_cuir'));equip(inv.findIndex(r=>r[4]=='plastron_cuir'))");
check('objet porté : jamais revendable depuis l’inventaire',g.ev("ecoSellEquipment(inv.findIndex(r=>r[4]=='plastron_cuir'))")===0&&g.ev("P.eq.chest.id")==='plastron_cuir');
check('sale sauvegardée : rechargement conserve écus et stock',(()=>{g.ev("ecoBuy('pain_rassis')");const d=g.w.localStorage.getItem('morvane_save_v2');const h=loadGame(root,{seed:7,save:d});h.w.document.getElementById('ld').click();return h.ev("P.ecu")===g.ev("P.ecu")&&h.ev("P.shop.pain_rassis")===g.ev("P.shop.pain_rassis")&&h.errs.length===0})());

g=G(8);g.ev("csStart('g');zclose()");
check('sac plein : achat refusé sans débit ni diminution du stock',g.ev("inv=Array.from({length:BAG},(_,i)=>['Objet '+i,'□',1])")!==undefined&&g.ev("ecoBuy('pain_rassis')")===0&&g.ev("P.ecu")===15&&g.ev("P.shop.pain_rassis")===5);

g=G(19);g.ev("csStart('g');zclose();P.lv=3");
check('catalogue équipement : uniquement raretés communes et peu communes, sans pièces de quête',g.ev("ECONOMIE.marchand.filter(s=>s.it).length===4&&ECONOMIE.marchand.filter(s=>s.it).every(s=>IT(s.it)&&IT(s.it).r<=1&&!ecoQuestItemIds().has(s.it))&&['bottes_rongees','gants_fer','cape_marcheur','gilet_matelasse'].every(id=>ECONOMIE.marchand.some(s=>s.it===id&&s.q===1))"));
check('catalogue équipement : stock progressif par niveau',g.ev("ecoShopAvailable(ECONOMIE.marchand.find(s=>s.id=='bottes_rongees'))&& !ecoShopAvailable(ECONOMIE.marchand.find(s=>s.id=='gants_fer'))&& !ecoShopAvailable(ECONOMIE.marchand.find(s=>s.id=='cape_marcheur'))&& !ecoShopAvailable(ECONOMIE.marchand.find(s=>s.id=='gilet_matelasse'))"));
g.ev("P.lv=5");
check('niveau 5 : gants et cape débloqués, gilet encore réservé au niveau 7',g.ev("ecoShopAvailable(ECONOMIE.marchand.find(s=>s.id=='gants_fer'))&&ecoShopAvailable(ECONOMIE.marchand.find(s=>s.id=='cape_marcheur'))&&!ecoShopAvailable(ECONOMIE.marchand.find(s=>s.id=='gilet_matelasse'))"));

g=G(20);g.ev("csStart('g');zclose();P.lv=3;P.ecu=40;P.eq.feet=IT('bottes_cuir');recalc();inv=[];villageEnter();villageTap('marchand');[...$('zno').querySelectorAll('button')].find(b=>/Acheter/.test(b.textContent)).click();globalThis.__equipBefore=JSON.stringify([P.ecu,P.shop.bottes_rongees,inv,P.eq,statsOf(P)])");
check('marchand : niveau 3 ne montre que les équipements communs déjà débloqués',g.ev("[...$('zno').querySelectorAll('.shop-option')].some(b=>/Bottes rongées/.test(b.textContent))&&![...$('zno').querySelectorAll('.shop-option')].some(b=>/Gantelets|Cape de marcheur|Gilet matelassé/.test(b.textContent))"));
g.ev("[...$('zno').querySelectorAll('.shop-option')].find(b=>/Bottes rongées/.test(b.textContent)).click()");
check('aperçu : emplacement, rareté, prix, pièce portée et différences visibles',g.ev("$('znd').textContent.includes('Bottes rongées')&&$('znd').textContent.includes('Bottes')&&$('znd').textContent.includes('18 écus')&&$('znd').textContent.includes('Bottes de cuir')&&$('znd').textContent.includes('Esquive')&&$('znd').textContent.includes('Vitalité')&&!!$('znd').querySelector('.shop-preview .cm .dn')&&$('zno').textContent.includes('Confirmer l’achat')&&$('zno').textContent.includes('Annuler')"));
check('aperçu strictement informatif : équipement, statistiques, écus et stock inchangés',g.ev("JSON.stringify([P.ecu,P.shop.bottes_rongees,inv,P.eq,statsOf(P)])===__equipBefore"));
g.ev("[...$('zno').querySelectorAll('button')].find(b=>/Confirmer l’achat/.test(b.textContent)).click()");
check('confirmation : achat unique, 18 écus débités, objet ajouté au sac sans être équipé',g.ev("P.ecu===22&&P.shop.bottes_rongees===0&&P.eq.feet.id==='bottes_cuir'&&inv.some(r=>r[4]==='bottes_rongees')&&$('znd').textContent.includes('Achat effectué')"));
check('rechargement : achat et stock épuisé persistent',(()=>{const d=g.w.localStorage.getItem('morvane_save_v2'),h=loadGame(root,{seed:21,save:d});h.w.document.getElementById('ld').click();return h.ev("P.ecu===22&&P.shop.bottes_rongees===0&&inv.some(r=>r[4]==='bottes_rongees')&&P.eq.feet.id==='bottes_cuir'")&&h.errs.length===0})());

g=G(22);g.ev("csStart('g');zclose();P.lv=3;P.ecu=15;villageEnter();villageTap('marchand');[...$('zno').querySelectorAll('button')].find(b=>/Acheter/.test(b.textContent)).click();[...$('zno').querySelectorAll('.shop-option')].find(b=>/Bottes rongées/.test(b.textContent)).click()");
check('aperçu achat refusé : manque d’écus expliqué et confirmation désactivée',g.ev("$('znd').textContent.includes('Il te manque des écus')&&[...$('zno').querySelectorAll('button')].find(b=>/Confirmer l’achat/.test(b.textContent)).disabled&&ecoBuy('bottes_rongees')===0&&P.ecu===15&&P.shop.bottes_rongees===1"));
g.ev("P.ecu=30;inv=Array.from({length:BAG},(_,i)=>['Objet '+i,'□',1]);ecoMerchantPanel('preview','', 'bottes_rongees')");
check('aperçu sac plein : achat désactivé sans créer de butin en attente',g.ev("$('znd').textContent.includes('Ton sac est plein')&&[...$('zno').querySelectorAll('button')].find(b=>/Confirmer l’achat/.test(b.textContent)).disabled&&ecoBuy('bottes_rongees')===0&&P.ecu===30&&P.shop.bottes_rongees===1&&!(P.stash||[]).length"));
g.ev("inv=[];give(IT('bottes_rongees'));P.shop.bottes_rongees=1");
check('équipement déjà possédé : achat refusé sans doublon ni débit',g.ev("ecoBuy('bottes_rongees')===0&&P.ecu===30&&P.shop.bottes_rongees===1&&inv.filter(r=>r[4]=='bottes_rongees').length===1"));
g.ev("P.eq.feet=IT('bottes_rongees');inv=[];P.shop.bottes_rongees=1");
check('équipement déjà porté : achat refusé sans doublon ni débit',g.ev("ecoBuy('bottes_rongees')===0&&P.ecu===30&&P.shop.bottes_rongees===1&&P.eq.feet.id==='bottes_rongees'"));
g=G(23);g.ev("csStart('g');zclose();P.lv=3;P.ecu=30;inv=[];P.stash=[['Objet en attente','□',1]];const __saveGameBefore=saveGame;saveGame=()=>0");
check('échec de sauvegarde : achat annulé sans perte d’écus, de stock ou de contenu',g.ev("ecoBuy('bottes_rongees')===0&&P.ecu===30&&P.shop.bottes_rongees===1&&inv.length===0&&P.stash.length===1&&P.stash[0][0]==='Objet en attente'"));
g.ev("saveGame=__saveGameBefore");

g=G(9);g.ev("csStart('g');zclose();P.lv=3");
check('récompense de quête ajoutée une seule fois',g.ev("ecoQuestReward('a1')")===5&&g.ev("P.ecu")===20&&g.ev("ecoQuestReward('a1')")===0&&g.ev("P.ecu")===20);
check('commandes verrouillées avant milieu du chapitre',g.ev("P.lv=2;ecoContractsUnlocked()")===false,g.ev("JSON.stringify({lv:P.lv,unlock:ecoContractsUnlocked(),contracts:P.contracts})"));
g.ev("P.lv=3");
check('commandes du tableau : quantités augmentées et butin ennemi ciblé réduit',g.ev("ECONOMIE.commandes.find(c=>c.id=='pommes').q")===8&&g.ev("ECONOMIE.commandes.find(c=>c.id=='peaux').q")===6&&g.ev("ECONOMIE.commandes.find(c=>c.id=='herbes').q")===4&&g.ev("LOOT_CHANCE.v")===.3&&g.ev("MAT.peau_brute.src['Rat'][0]")===.3&&g.ev("MAT.peau_brute.src['Gros rat'][0]")===.35);
check('commande pomme : quantité demandée requise avant la récompense',g.ev("P.contracts={pommes:0,peaux:0,herbes:0};P.res={pomme:5};ecoContractClaim('pommes')")===0&&g.ev("P.res.pomme")===5&&g.ev("P.contracts.pommes")===0&&g.ev("P.res.pomme=8;ecoContractClaim('pommes')")===6&&g.ev("resQty('pomme')")===0&&g.ev("P.contracts.pommes")===1&&g.ev("P.ecu")===26,g.ev("JSON.stringify({ecu:P.ecu,res:P.res,contracts:P.contracts,unlock:ecoContractsUnlocked()})"));
check('commande répétée : aucune nouvelle récompense ni consommation',g.ev("ecoContractClaim('pommes')")===0&&g.ev("resQty('pomme')")===0&&g.ev("P.ecu")===26);
check('commande peaux insuffisantes : aucun débit ni achèvement',g.ev("P.res={peau_brute:5};ecoContractClaim('peaux')")===0&&g.ev("P.contracts.peaux")===0&&g.ev("P.ecu")===26);

g=G(12);g.ev("csStart('g');zclose();P.lv=3;P.res={pomme:0};villageEnter();");
check('tableau toujours accessible depuis son bâtiment, sans dépendre des conseils d’Aldric',g.ev("villageTap('commandes');zopen()&&$('znt').textContent.includes('Tableau')&&$('zno').querySelectorAll('button.contract-option').length===3"));
check('retour du tableau ferme la fenêtre et conserve le plan V2',g.ev("[...$('zno').querySelectorAll('button')].find(b=>/Retour au village/.test(b.textContent)).click();!zopen()&&tab==='vil'&&!!document.querySelector('#shp .vil-wrap')"));
g.ev("villageTap('commandes')");
check('retour du tableau : les commandes restent accessibles depuis la carte V2',g.ev("zopen()&&$('znt').textContent.includes('Tableau')&&$('zno').querySelectorAll('button.contract-option').length===3"));
g.ev("ecoContractsPanel()");
g.ev("$('zno').querySelector('button').click()");
check('commande insuffisamment approvisionnée : le tableau explique le manque au lieu de rester silencieux',g.ev("zopen()&&$('znt').textContent.includes('Tableau')&&$('znd').textContent.includes('encore 8 Pomme ridée')"),g.ev("JSON.stringify({title:$('znt').textContent,body:$('znd').textContent})"));
g.ev("P.res={pomme:8};ecoContractsPanel();$('zno').querySelector('button').click()");
check('livraison depuis le tableau : confirmation visible et commande marquée terminée',g.ev("P.contracts.pommes===1&&$('znd').textContent.includes('Livraison remise')&&$('zno').querySelector('button').textContent.includes('Terminée')"));

g=G(13);g.ev("csStart('g');zclose();P.lv=3;inv=[];villageEnter();villageTap('marchand')");
check('marchand : première fenêtre limitée à Acheter, Vendre et Partir',g.ev(`zopen()&&[...$('zno').querySelectorAll('button')].map(b=>b.textContent.trim()).join('|')==="🛒 Acheter|📦 Vendre|🚪 Partir"`));
g.ev("[...$('zno').querySelectorAll('button')][0].click()");
check('marchand : Acheter ouvre les produits et leur prix en badge à droite',g.ev("zopen()&&$('zno').querySelector('.shop-option .shop-price')&&$('zno').querySelector('.shop-option').textContent.includes('Pain rassis')"));
g.ev("$('zno').querySelector('.shop-option').click()");
check('marchand : achat avec un seul toucher affiche sa confirmation et actualise le stock',g.ev("P.ecu===11&&P.shop.pain_rassis===4&&$('znd').textContent.includes('Achat effectué')"));
g.ev("P.res={peau_brute:2};[...$('zno').querySelectorAll('button')].find(b=>/Retour aux catégories/.test(b.textContent)).click();[...$('zno').querySelectorAll('button')].find(b=>/Vendre/.test(b.textContent)).click()");
check('marchand : Vendre ouvre les ressources disponibles avec un prix lisible',g.ev("zopen()&&$('zno').querySelector('.shop-option .shop-price')&&$('zno').querySelector('.shop-option').textContent.includes('Peau brute')"));

g=G(10);g.ev("csStart('g');zclose();P.hp=P.hpm-60");
check('Hesper soins rapides : restauration partielle et tarif 6 écus',g.ev("ecoHesperCare('rapide')")===6&&g.ev("P.hp")===g.ev("P.hpm-24")&&g.ev("P.ecu")===9);
g.ev("P.hp=P.hpm-30;P.ecu=15");
check('aucun soin complet chez Hesper : il ne duplique pas le repos de l’auberge',g.ev("ecoHesperCare('complet')")===0&&g.ev("P.hp===P.hpm-30&&P.ecu===15")===true&&!g.ev("'hesperComplet' in ECONOMIE.services"));
check('Hesper sans solde suffisant : aucun soin ni débit',g.ev("P.hp=P.hpm-10;P.ecu=3;ecoHesperCare('rapide')")===0&&g.ev("P.hp===P.hpm-10")===true&&g.ev("P.ecu")===3);
g=G(11);g.ev("csStart('g');zclose();P.hp=P.hpm");
check('première défaite : habilite gratuitement la prochaine guérison',g.ev("ecoMarkFirstDefeat();P.recoveryPending")===1&&g.ev("P.recoveryUsed")===0);
check('auberge après première défaite : gratuite et consommée',g.ev("ecoInnRest()")===0&&g.ev("P.recoveryPending")===0&&g.ev("P.recoveryUsed")===1&&g.ev("P.ecu")===15);
g.ev("P.hp=P.hpm-10");
check('défaites suivantes : auberge facturée 4 écus',g.ev("ecoInnRest()")===4&&g.ev("P.hp")===g.ev("P.hpm")&&g.ev("P.ecu")===11);
g.ev("P.ecu=2;P.hp=P.hpm-10");
check('blocage économique : auberge reste gratuite comme filet de récupération',g.ev("ecoInnRest()")===0&&g.ev("P.hp")===g.ev("P.hpm")&&g.ev("P.ecu")===2);

g=G(14);g.ev("csStart('g');zclose();ecoMarkFirstDefeat();saveGame(1)");
check('sauvegarde : l’offre de repos après défaite persiste au rechargement',(()=>{const d=g.w.localStorage.getItem('morvane_save_v2'),h=loadGame(root,{seed:15,save:d});h.w.document.getElementById('ld').click();return h.ev("P.recoveryPending===1&&P.recoveryUsed===0")&&h.errs.length===0})());
check('sauvegarde : repos gratuit consommé reste consommé après rechargement',(()=>{g.ev("ecoInnRest()");const d=g.w.localStorage.getItem('morvane_save_v2'),h=loadGame(root,{seed:16,save:d});h.w.document.getElementById('ld').click();return h.ev("P.recoveryPending===0&&P.recoveryUsed===1&&P.ecu===15&&P.hp===P.hpm&&P.mp===P.mpm")&&h.errs.length===0})());
g=G(17);g.ev("csStart('g');zclose();P.ecu=10;P.hp=P.hpm-20;P.mp=P.mpm-3;ecoInnRest()");
check('sauvegarde : repos payé conserve écus et PV/PM restaurés après rechargement',(()=>{const d=g.w.localStorage.getItem('morvane_save_v2'),h=loadGame(root,{seed:18,save:d});h.w.document.getElementById('ld').click();return h.ev("P.ecu===6&&P.hp===P.hpm&&P.mp===P.mpm")&&h.errs.length===0})());

console.log(`\n${ko?'✘':'✔'} ${ok} réussi(s), ${ko} échec(s)`);
if(ko){console.log('Échecs :');fails.forEach(f=>console.log(' - '+f));process.exit(1)}
