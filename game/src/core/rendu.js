/* Interrupteur graphique (refonte graphique, phase 0) : ancien rendu par défaut, nouveau rendu choisi zone par zone.
   Zones : 'atlas' (carte d'exploration), 'combat', 'ui' (interface / grimoire).
   Priorité : 1) adresse ?rendu=… ou #rendu-… (cette session seulement, jamais mémorisée) ; 2) mémoire locale 'morvane_rendu' (réglée par RENDU.set) ; 3) ancien rendu.
   Valeurs : nouveau | ancien | une ou plusieurs zones (?rendu=atlas,combat · #rendu-atlas-combat). « ancien » dans l'adresse force le retour à l'ancien rendu.
   Le choix n'entre JAMAIS dans la sauvegarde : clé distincte (comme 'morvane_instant'), aucun lien avec save.js. Phase 1 : la zone 'ui' pose la classe rn-ui sur <html> (css/rendu-ui.css). Phase 3 : 'atlas' est consultée par src/world/atlas.js, sur la ZONE PILOTE seulement (ATL_Z) ; 'combat' n'est pas encore consultée.
   Usage : if(RENDU.on('combat')){ nouveau rendu } else { ancien rendu, inchangé }. Console : RENDU.set('combat',true) · RENDU.reset() · RENDU.state(). */
const RENDU=(()=>{const Z=['atlas','combat','ui'],K='morvane_rendu';let cur={},src='defaut';
 const parse=s=>{s=String(s==null?'':s).toLowerCase().trim();if(!s)return null;const r={};
  if(/^(nouveau|tout)$/.test(s)){Z.forEach(z=>r[z]=true);return r}
  if(/^(ancien|defaut|défaut)$/.test(s)){Z.forEach(z=>r[z]=false);return r}
  const l=s.split(/[\s,+-]+/).filter(z=>Z.includes(z));if(!l.length)return null;Z.forEach(z=>r[z]=l.includes(z));return r};
 const lsGet=()=>{try{return localStorage.getItem(K)}catch(e){return null}};
 const lsSet=v=>{try{if(v)localStorage.setItem(K,v);else localStorage.removeItem(K)}catch(e){}};
 const url=()=>{try{const q=new URLSearchParams(location.search).get('rendu');if(q!=null)return parse(q);const m=/^#rendu-(.+)$/.exec(location.hash||'');return m?parse(m[1]):null}catch(e){return null}};
 const load0=()=>{const u=url();if(u){cur=u;src='adresse';return}const m=parse(lsGet());if(m){cur=m;src='memoire';return}cur={};Z.forEach(z=>cur[z]=false);src='defaut'};
 const load=()=>{load0();try{document.documentElement.classList.toggle('rn-ui',!!cur.ui)}catch(e){}};
 load();
 return{zones:Z.slice(),
  on:z=>!!cur[z],
  state:()=>({atlas:!!cur.atlas,combat:!!cur.combat,ui:!!cur.ui,source:src}),
  set:(z,v)=>{const m=parse(lsGet())||{};if(z==='tout')Z.forEach(k=>m[k]=!!v);else if(Z.includes(z))m[z]=!!v;else return false;
   lsSet(Z.filter(k=>m[k]).join(','));load();return true},
  reset:()=>{lsSet('');load();return true}}})();
