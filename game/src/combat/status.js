/* Combat : statuts (poison, brûlure, ralentissement, enracinement, bouclier…) portés par toute unité (u.st = [{k,v,t}]).
   Ils agissent au début du tour de leur porteur : on applique l'effet, puis la durée baisse de 1 (retrait à 0). */
const STX={psn:['☠️','Poison'],brn:['🔥','Brûlure'],slow:['🐌','Ralenti'],root:['🌿','Enraciné'],daze:['😵','Sonné'],stun:['💫','Étourdi'],weak:['⬇️','Affaibli'],mark:['🎯','Marqué'],shield:['🛡️','Bouclier'],arm:['🔰','Armure'],war:['📣','Cri de guerre']};
const stGet=(u,k)=>(u.st||[]).find(s=>s.k==k),stV=(u,k)=>{const s=stGet(u,k);return s?s.v:0};
function stAdd(u,k,v,t){u.st=u.st||[];const s=stGet(u,k);if(s){s.v=Math.max(s.v,v);s.t=Math.max(s.t,t)}else u.st.push({k,v,t})}
function stStart(u){const r={dots:[],pmL:0,paL:0,root:0,stun:0};(u.st||[]).forEach(s=>{if(s.k=='psn'||s.k=='brn')r.dots.push({k:s.k,v:s.v});else if(s.k=='slow')r.pmL+=s.v;else if(s.k=='daze')r.paL+=s.v;else if(s.k=='root')r.root=1;else if(s.k=='stun')r.stun=1});u.st=(u.st||[]).filter(s=>--s.t>0);return r}
function absorb(u,v){const s=stGet(u,'shield');if(!s||v<=0)return v;const a=Math.min(s.v,v);s.v-=a;if(s.v<=0)u.st=u.st.filter(x=>x!==s);return v-a}
