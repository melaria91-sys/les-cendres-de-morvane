/* Configuration graphique : le grimoire et l'atlas sont le rendu normal. Le combat conserve son rendu actuel.
   Zones : 'atlas' (carte d'exploration), 'combat', 'ui' (interface / grimoire).
   Priorité : 1) adresse ?rendu=… ou #rendu-… (diagnostic ponctuel) ; 2) mémoire locale 'morvane_rendu' ; 3) nouveau rendu par défaut (atlas + ui).
   Valeurs : nouveau | ancien | une ou plusieurs zones. ?rendu=ancien reste un repli de diagnostic, pas un choix proposé en jeu.
   Le choix n'entre JAMAIS dans la sauvegarde. Les fonctions historiques de dessin restent nécessaires à certaines couches (eau, effets et compatibilité).
   Console : RENDU.set('atlas',false) · RENDU.reset() · RENDU.state(). */
const RENDU=(()=>{const Z=['atlas','combat','ui'],K='morvane_rendu',DEF={atlas:true,combat:false,ui:true};let cur={},src='defaut';
 const parse=s=>{s=String(s==null?'':s).toLowerCase().trim();if(!s)return null;const r={};
  if(/^(nouveau|tout)$/.test(s)){Z.forEach(z=>r[z]=true);return r}
  if(/^(ancien|defaut|défaut)$/.test(s)){Z.forEach(z=>r[z]=false);return r}
  const l=s.split(/[\s,+-]+/).filter(z=>Z.includes(z));if(!l.length)return null;Z.forEach(z=>r[z]=l.includes(z));return r};
 const lsGet=()=>{try{return localStorage.getItem(K)}catch(e){return null}};
 const lsSet=v=>{try{if(v)localStorage.setItem(K,v);else localStorage.removeItem(K)}catch(e){}};
 const url=()=>{try{const q=new URLSearchParams(location.search).get('rendu');if(q!=null)return parse(q);const m=/^#rendu-(.+)$/.exec(location.hash||'');return m?parse(m[1]):null}catch(e){return null}};
 const load0=()=>{const u=url();if(u){cur=u;src='adresse';return}const m=parse(lsGet());if(m){cur=m;src='memoire';return}cur={...DEF};src='defaut'};
 const load=()=>{load0();try{document.documentElement.classList.toggle('rn-ui',!!cur.ui)}catch(e){}};
 load();
 return{zones:Z.slice(),
  on:z=>!!cur[z],
  state:()=>({atlas:!!cur.atlas,combat:!!cur.combat,ui:!!cur.ui,source:src}),
  set:(z,v)=>{const m=parse(lsGet())||{...DEF};if(z==='tout')Z.forEach(k=>m[k]=!!v);else if(Z.includes(z))m[z]=!!v;else return false;
   const enabled=Z.filter(k=>m[k]);lsSet(enabled.length?enabled.join(','):'ancien');load();return true},
  reset:()=>{lsSet('');load();return true}}})();
