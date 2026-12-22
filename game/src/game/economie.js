/* Commerce : prix centralises, achat/vente atomique, stock limite et protections. */
function ecoMerchantUnlocked(){
 if(!P)return false;
 const h1=QU&&QU.find(q=>q.id=='h1');
 return P.lv>=3||!!(h1&&qSt(h1)==2)||!!(QM&&QM.has('hesper')&&P.lv>=2);
}
function ecoShopNorm(){
 P.shop=P.shop&&typeof P.shop=='object'&&!Array.isArray(P.shop)?P.shop:{};
 ECONOMIE.marchand.forEach(s=>{
  const q=P.shop[s.id];
  P.shop[s.id]=Number.isInteger(q)&&q>=0?Math.min(q,s.q):s.q;
});
}
function ecoShopStock(id){if(!P.shop)P.shop={};const s=ECONOMIE.marchand.find(x=>x.id===id);if(!s)return 0;if(P.shop[id]==null)P.shop[id]=s.q;return Math.max(0,Math.floor(P.shop[id]))}
function ecoShopAvailable(s){return !!s&&(!s.lv||P.lv>=s.lv)}
function ecoShopOwned(it){return !!it&&(inv.some(r=>r[4]===it.id)||Object.values(P.eq||{}).some(e=>e&&e.id===it.id))}
function ecoQuestItemIds(){const ids=new Set();QU.forEach(q=>{(q.w&&q.w.i||[]).forEach(id=>ids.add(id))});return ids}
function ecoEquipmentSellable(row){if(!row||typeof row[4]!='string'||P.eq&&Object.values(P.eq).some(it=>it&&it.id===row[4]))return false;const it=IT(row[4]);if(!it||it.r>=4||ecoQuestItemIds().has(it.id))return false;return true}
function ecoEquipPrice(it){return it&&it.r>=0&&it.r<ECONOMIE.equipVente.length?ECONOMIE.equipVente[it.r]:0}
function ecoReservedResource(id){let n=0;QU.forEach(q=>{if(qSt(q)==1){const l=qNeeds(q);if(l)l.forEach(([name,,qte])=>{if(rsId(name)==id)n+=qte})}});return n}
function ecoSellResource(id,qty){
 qty=Math.floor(qty||0);const price=ECONOMIE.resVente[id],q=resQty(id);
 if(!price||qty<1||qty>q)return 0;
 const free=q-ecoReservedResource(id);if(qty>free)return 0;
 const old={ecu:P.ecu,res:{...P.res}};
 P.res[id]=q-qty;if(P.res[id]<=0)delete P.res[id];P.ecu=ecuNorm(P.ecu+price*qty);
 if(saveGame(1))return qty;
 P.ecu=old.ecu;P.res=old.res;ecuSync();return 0;
}
function ecoSellEquipment(index){
 const row=inv[index];if(!ecoEquipmentSellable(row))return 0;
 const it=IT(row[4]),price=ecoEquipPrice(it),qty=Math.max(1,row[2]||1);
 const old={ecu:P.ecu,inv:inv.map(r=>r.slice())};
 inv.splice(index,1);P.ecu=ecuNorm(P.ecu+price*qty);
 if(saveGame(1))return qty;
 P.ecu=old.ecu;inv=old.inv;ecuSync();return 0;
}
function ecoBuy(stockId){
 const s=ECONOMIE.marchand.find(x=>x.id===stockId);if(!s||ecoShopStock(stockId)<1)return 0;
 if(!ecoShopAvailable(s)||P.ecu<s.p)return 0;
 const it=s.it?IT(s.it):null;
 if(s.it&&(!it||it.n!==s.n||it.e!==s.e||it.r<0||it.r>1||ecoShopOwned(it)||inv.length>=BAG))return 0;
 if(!s.it&&!canAdd(s.n))return 0;
 const old={ecu:P.ecu,inv:inv.map(r=>r.slice()),shop:{...P.shop},stash:(P.stash||[]).map(r=>r.slice())};
 P.ecu-=s.p;P.shop[stockId]-=1;
 const ok=it?(inv.push(row(it)),1):add(s.n,s.e,1);
 if(ok==1&&saveGame(1))return 1;
 P.ecu=old.ecu;inv=old.inv;P.shop=old.shop;P.stash=old.stash;ecuSync();return 0;
}

function ecoQuestReward(id){
 const n=ECONOMIE.recompenses[id]||0;
 if(!n)return 0;
 P.ecuRewards=P.ecuRewards&&typeof P.ecuRewards==='object'&&!Array.isArray(P.ecuRewards)?P.ecuRewards:{};
 if(P.ecuRewards[id])return 0;
 P.ecuRewards[id]=1;
 if(ecuGain(n))return n;
 P.ecuRewards[id]=0;
 return 0;
}
function ecoContractsUnlocked(){return !!P&&P.lv>=3}
function ecoContractNorm(){
 P.contracts=P.contracts&&typeof P.contracts=='object'&&!Array.isArray(P.contracts)?P.contracts:{};
 ECONOMIE.commandes.forEach(c=>{P.contracts[c.id]=P.contracts[c.id]==null?0:Math.max(0,Math.min(1,Math.floor(P.contracts[c.id])))});
}
function ecoContractClaim(id){
 const c=ECONOMIE.commandes.find(x=>x.id===id);
 if(!ecoContractsUnlocked()||!c||P.contracts&&P.contracts[id])return 0;
 ecoContractNorm();
 if(resQty(c.idres)<c.q)return 0;
 const old={ecu:P.ecu,contracts:{...P.contracts},res:{...P.res}};
 resTake(c.idres,c.q);P.contracts[id]=1;P.ecu=ecuNorm(P.ecu+c.p);
 if(saveGame(1))return c.p;
 P.ecu=old.ecu;P.contracts=old.contracts;P.res=old.res;ecuSync();return 0;
}

function ecoMarkFirstDefeat(){
 P.recoveryUsed=P.recoveryUsed===1?1:0;
 if(!P.recoveryUsed&&P.recoveryPending!==1)P.recoveryPending=1;
}
function ecoInnRest(){
 if(!P)return 0;
 const free=P.recoveryPending===1,price=ECONOMIE.services.auberge;
 if(!free&&P.ecu<price) {
  P.hp=P.hpm;P.mp=P.mpm;
  saveGame(1);
  return 0;
 }
 const old={ecu:P.ecu,hp:P.hp,mp:P.mp,pending:P.recoveryPending,used:P.recoveryUsed};
 if(!free&&!ecuSpend(price)){P.hp=old.hp;P.mp=old.mp;return 0}
 P.hp=P.hpm;P.mp=P.mpm;
 if(free){P.recoveryPending=0;P.recoveryUsed=1}
 if(saveGame(1))return free?0:price;
 P.ecu=old.ecu;P.hp=old.hp;P.mp=old.mp;P.recoveryPending=old.pending;P.recoveryUsed=old.used;ecuSync();return 0;
}
function ecoHesperCare(kind){
 if(!P||kind!=='rapide')return 0;
 const price=ECONOMIE.services.hesperRapide;
 if(P.ecu<price)return 0;
 const old={ecu:P.ecu,hp:P.hp};
 P.ecu-=price;
 P.hp=Math.min(P.hpm,P.hp+Math.max(1,Math.ceil(P.hpm*.3)));
 if(saveGame(1))return price;
 P.ecu=old.ecu;P.hp=old.hp;ecuSync();return 0;
}
