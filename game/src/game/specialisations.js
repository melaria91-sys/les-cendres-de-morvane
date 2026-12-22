/* Progression additive des specialisations et capacites apprises.
   Pas de migration SAVE_VER : P.spec et P.learned sont des champs facultatifs dans P,
   normalises par normSave et defaults pour les anciennes parties. */
const SPEC_COST=10;
const specNorm=v=>HERO_SPECS[v]&&HERO_SPECS[v].cls==(P&&P.cls)?v:null;
const specLearned=()=>P&&P.learned&&typeof P.learned=='object'?P.learned:{};
function heroSpec(){return P&&P.spec?heroSpecById(P.spec):null}
const heroSpells=()=>{const base=SP[P.cls]||[],s=heroSpec(),learned=specLearned();return s?base.filter(a=>a.core).concat(s.abilities.filter(a=>learned[a.id]==1)):base.slice()}
function specSet(id){const s=heroSpecById(id);if(!P||!s||s.cls!=P.cls)return{ok:0,c:'class',t:'Cette spécialisation ne correspond pas à ta classe.'};
 if(P.lv<5)return{ok:0,c:'lv',t:'La spécialisation se choisit à partir du niveau 5.'};
 if(P.spec)return{ok:0,c:'deja',t:'Une spécialisation a déjà été choisie.'};P.spec=id;P.learned=P.learned||{};
 if(!saveGame(1)){P.spec=null;return{ok:0,c:'save',t:'Le choix n’a pas pu être sauvegardé.'}}return{ok:1,s,t:'Spécialisation choisie : '+s.i+' '+s.n+'.'}}
function specAbility(id){const s=heroSpec();return s? s.abilities.find(a=>a.id==id)||null:null}
function specAvailable(id){const a=specAbility(id);if(!P||!a)return{ok:0,c:'bad',t:'Capacité inconnue ou mauvaise spécialisation.'};
 if(P.learned&&P.learned[id])return{ok:0,c:'learned',t:'Capacité déjà apprise.'};
 if(P.lv<a.lv)return{ok:0,c:'lv',t:'Niveau requis : '+a.lv+'.'};
 if(ecuNorm(P.ecu)<SPEC_COST)return{ok:0,c:'ecu',t:'Il te manque des écus.'};return{ok:1,a}}
function specBuy(id){const v=specAvailable(id);if(!v.ok)return v;
 const oldEcu=ecuNorm(P.ecu);P.ecu=oldEcu-SPEC_COST;P.learned=P.learned||{};P.learned[id]=1;ecuSync();
 if(saveGame(1))return{ok:1,a:v.a,t:v.a.i+' '+v.a.n+' appris pour '+SPEC_COST+' écus.'};
 delete P.learned[id];P.ecu=oldEcu;ecuSync();saveGame(1);return{ok:0,c:'save',t:'L’apprentissage n’a pas pu être sauvegardé.'}}
