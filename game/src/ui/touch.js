/* Garde-fou tactile (phase 7). Après chaque changement d'écran ou de fenêtre (fenêtre de zone, combat, résultats, panneau, choix de classe),
   les VRAIS touchers des 350 ms suivantes sont ignorés. Sans cela, un double toucher faisait « traverser » le 2e toucher vers la carte
   (ex. fenêtre « Voyager » ouverte après « Continuer ») ou activait le bouton qui prend la place de celui qu'on vient de toucher.
   - Les clics simulés par le code (tests, .click()) ne sont pas concernés : isTrusted = false.
   - Aucun geste du navigateur n'est bloqué : défilement, zoom au pincement, etc. restent libres.
   - Interrupteur pour les tests automatisés : window.TOUCHGUARD=false. */
const TLOCK=350;let tLock=0;
{const sig=e=>e.style.display+'|'+(e.id=='sh'?'':e.className),seen=new Map(),
mo=new MutationObserver(rs=>{for(const r of rs){const e=r.target,k=sig(e);if(r.type=='childList'||seen.get(e)!==k){seen.set(e,k);tLock=Date.now()}}});
['zn','cb','cres','sh','cs'].forEach(id=>{const e=$(id);if(e){seen.set(e,sig(e));mo.observe(e,{attributes:true,attributeFilter:['style','class']})}});
const z=$('zno');if(z)mo.observe(z,{childList:true})}
document.addEventListener('click',e=>{if(window.TOUCHGUARD!==false&&e.isTrusted&&Date.now()-tLock<TLOCK){e.stopPropagation();e.preventDefault()}},true);
