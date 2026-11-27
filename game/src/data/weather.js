/* Données : types de météo. b = biomes où la tempête agit ; dmg = perte de PV [min,max] ; drift = chance d'être dévié à chaque case. */
const WX={neige:{n:'Tempête de neige',e:'🌨️',b:['m'],dmg:[3,6],drift:0},vent:{n:'Tempête de vent',e:'💨',b:['f','c','v'],dmg:null,drift:.5},orage:{n:'Orage',e:'⛈️',b:['f','c','v'],dmg:[3,6],drift:.5}};
