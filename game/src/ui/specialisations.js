/* Interface du mage : choix exclusif des voies et apprentissage des capacites.
   Toutes les transactions passent par specSet / specBuy (save atomique). */
function mageSpecConfirm(id){
 const s=heroSpecById(id);if(!s)return;
 zshow('⚜️ Confirmer la spécialisation',
  '<p>Choisir <b>'+s.i+' '+s.n+'</b> ?</p><p>'+s.t+'</p><p class="hl">Avantage : '+s.adv+'</p><p class="bad">Inconvénient : '+s.con+'</p>'+
  '<p>Cette voie ne pourra pas être changée.</p>',
  [['Choisir cette voie',()=>{const r=specSet(id);magePanel(r.ok?'learn':'spec',r.t)}],['Retour',()=>magePanel('spec')]]);
}
function mageBuyConfirm(id){
 const a=specAbility(id);if(!a)return;
 zshow('🪙 Confirmer l’apprentissage',
  '<p><b>'+a.i+' '+a.n+'</b></p><p>'+a.t+'</p><p><b>'+SPEC_COST+' écus</b> · Niveau requis : '+a.lv+'</p><p>Ta bourse : '+ecuNorm(P.ecu)+' écus.</p>',
  [['Acheter pour 10 écus',()=>{const r=specBuy(id);magePanel('learn',r.t)}],['Retour',()=>magePanel('learn')]]);
}
function magePanel(section,notice){
 const s=heroSpec();
 let h=notice?'<p class="shop-notice" role="status">'+notice+'</p>':'';
 const o=[];
 if(!s){
  h+='<p>Je suis le gardien des voies guerrières et arcanes. Chaque choix durable transforme ta façon de combattre.</p>';
  if(P.lv<5){h+='<p class="hl">Le choix d’une spécialisation sera disponible au niveau 5.</p>';o.push(['Retour',zclose])}
  else{
   h+='<p>Choisis une voie. Ta classe ne pourra ensuite apprendre que ses capacités.</p>';
   heroSpecList(P.cls).forEach(v=>{
    h+='<p><b>'+v.i+' '+v.n+'</b><br>'+v.t+'<br><small>Avantage : '+v.adv+' — Inconvénient : '+v.con+'</small></p>';
    o.push([v.i+' '+v.n,()=>mageSpecConfirm(v.id),'shop-option']);
   });
   o.push(['Retour',zclose,'shop-category']);
  }
 }else{
  h+='<p>Voie choisie : <b>'+s.i+' '+s.n+'</b>.</p><p>Chaque capacité coûte 10 écus et exige son niveau.</p>';
  s.abilities.forEach(a=>{
   const learned=specLearned()[a.id]==1;
   const status=learned?'Déjà appris':P.lv<a.lv?'Niveau insuffisant':'Disponible';
   h+='<p><b>'+a.i+' '+a.n+'</b> · niveau '+a.lv+' · <span class="'+(learned?'hl':'')+'">'+status+'</span><br>'+a.t+'<br><small>'+a.pa+' PA'+(a.cd?' · Recharge '+a.cd+' tours':'')+'</small></p>';
   o.push([a.i+' '+a.n+' — '+status,()=>{
    if(learned)return magePanel('learn','Cette capacité est déjà apprise.');
    if(P.lv<a.lv)return magePanel('learn','Niveau insuffisant : niveau requis '+a.lv+'.');
    mageBuyConfirm(a.id);
   },learned?'shop-option learned':'shop-option']);
  });
  o.push(['Retour',zclose,'shop-category']);
 }
 zshow('🏰 Tour du mage',h,o);
}
