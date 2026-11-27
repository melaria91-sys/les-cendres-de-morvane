/* Règles d'équipement : équiper / retirer / jeter, bonus de stats, objets obtenus. */
/* rowFix : copie d'une ligne de sac / de butin en attente avec la couleur de rareté ACTUELLE de l'objet (étape H : les raretés ont changé ; une ancienne sauvegarde garde tous ses objets, seule la couleur se met à jour). */
const IT=id=>ITEMS.find(i=>i.id==id),row=it=>[it.n,it.e,1,RAR[it.r][1],it.id],rowFix=r=>{const c=r.slice(),it=typeof c[4]=='string'&&IT(c[4]);if(it)c[3]=RAR[it.r][1];return c};
function equip(i){const o=inv[i],it=o&&IT(o[4]);if(!it)return;const old=P.eq[it.slot];inv.splice(i,1);if(old)inv.push(row(old));P.eq[it.slot]=it;recalc();log('Équipé : '+it.n+'.')}
function unequip(k){const it=P.eq[k];if(!it)return;if(inv.length>=BAG)return log('Sac plein : fais de la place (🎒 Sac → 🗑️ Jeter).');P.eq[k]=null;inv.push(row(it));recalc();log('Retiré : '+it.n+'.')}
function give(it){const R=RAR[it.r];if(inv.length>=BAG){hold(row(it));cl(`<b style="color:${R[1]}">📦 Sac plein : ${it.e} ${it.n} est mis en attente.</b>`);return 2}inv.push(row(it));cl(`<b style="color:${R[1]}">${R[0]} : ${it.e} ${it.n}</b>`);sfx(660,.25,'triangle');return 1}
function dropRow(i){const o=inv[i];if(!o)return;inv.splice(i,1);log('Jeté : '+o[0]+(o[2]>1?' ×'+o[2]:'')+'.')}
function eat(i){const o=inv[i],h=CONS[o[0]];if(!h)return;P.hp=Math.min(P.hpm,P.hp+h);if(--o[2]<=0)inv.splice(i,1);log('Tu manges : '+o[0]+' (+'+h+' PV).')}
