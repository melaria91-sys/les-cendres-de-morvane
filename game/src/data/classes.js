/* Données : classes jouables.
   Départ : hp (PV), mp, f (Force), d (Dextérité), a (Armure, en demi-points : 2 = 1 dégât retiré à chaque coup reçu), pm (PM de base par tour).
   dm = caractéristique qui fait les dégâts des sorts de la classe ('f' ou 'd'). g = croissance par niveau (décimaux admis : le cumul est arrondi à l'inférieur).
   Le héros n'a pas de cumul stocké : ses caractéristiques sont recalculées par recalc() (game/player.js) = base(classe, niveau) + bonus permanents + objets équipés. */
const CL={g:{n:'Guerrier',hp:80,mp:10,f:8,d:4,a:6,pm:3,dm:'f',g:{hp:12,mp:2,f:1,d:0,a:1},inv:[['Épée rouillée','⚔️',1],['Bouclier de bois','🛡️',1],['Pain rassis','🍞',2]]},
a:{n:'Archer',hp:60,mp:20,f:4,d:9,a:3,pm:3,dm:'d',g:{hp:8,mp:2,f:0,d:1,a:1},inv:[['Arc court','🏹',1],['Carquois','🎯',20],['Pain rassis','🍞',2]]},
m:{n:'Mage',hp:65,mp:35,f:3,d:6,a:3,pm:3,dm:'d',g:{hp:8,mp:3,f:0,d:1,a:0},inv:[['Bâton fendu','🪄',1],['Pain rassis','🍞',2]]}};
