/* Données : sorts par classe, 7 chacune : deux de départ, puis un nouveau aux niveaux 3, 5 (Guerrier : Charge, pour rejoindre les ennemis à distance des champs) ou 6 (Archer), 10, 15 et un ultime au niveau 20.
   Champs : n nom, i icône, pa coût, a/b portée min/max, d dégâts [min,max] (hors bonus de caractéristique), lv niveau requis, t description.
   k : 'dmg' (cible, par défaut), 'self' (sur soi), 'aoe' (autour de soi, rayon r). Options : pen (ignore l'armure), e effets sur la cible [[statut, valeur, tours, chance, valeur par niveau]],
   aoe/spl (zone de rayon aoe autour de la cible, fraction des dégâts spl), all (touche aussi les autres ennemis à portée, fraction spl), dash (s'élance au contact de la cible),
   ex (bonus de dégâts sous 35 % de PV), sh/shl/shT (bouclier : base, par niveau, tours), heal (fraction des PV max), pm (PM gagnés), cd (recharge en tours), use (utilisations par combat). */
const SP={g:[
{id:'warrior_strike',core:1,n:'Frappe',i:'⚔️',pa:3,a:1,b:1,d:[6,9],t:'Coup d\'épée rapide au corps à corps.'},
{id:'iron_guard',core:1,n:'Garde de fer',i:'🛡️',pa:2,k:'self',a:0,b:0,d:[0,0],sh:8,shl:1.2,shT:2,cd:3,lv:1,t:'Lève ton bouclier : absorbe 8 dégâts (+1,2 par niveau) pendant 2 tours.'},
{n:'Fracas',i:'🔨',pa:5,a:1,b:1,d:[12,16],e:[['slow',1,1,1]],t:'Coup écrasant : la cible perd 1 PM à son prochain tour.'},
{n:'Charge',i:'🐂',pa:3,a:1,b:2,d:[4,7],dash:1,e:[['slow',1,1,1]],cd:2,lv:5,t:'Fonce sur la cible, la frappe et la ralentit.'},
{n:'Tourbillon',i:'🌀',pa:5,k:'aoe',r:1,a:0,b:0,d:[5,7],lv:10,t:'Frappe tous les ennemis adjacents.'},
{n:'Second souffle',i:'💚',pa:4,k:'self',a:0,b:0,d:[0,0],heal:.25,use:1,lv:15,t:'Te rend 25 % de tes PV max.'},
{n:'Jugement des Cendres',i:'☄️',pa:6,a:1,b:2,d:[16,22],e:[['stun',1,1,1]],aoe:1,spl:.5,use:1,lv:20,t:'Coup ultime : étourdit la cible, 50 % de dégâts aux voisins.'}],
a:[
{id:'archer_shot',core:1,n:'Tir',i:'🏹',pa:3,a:2,b:6,d:[4,7],t:'Tir rapide à moyenne portée.'},
{id:'archer_sprint',core:1,n:'Sprint',i:'💨',pa:2,k:'self',a:0,b:0,d:[0,0],pm:2,cd:3,lv:1,t:'Gagne 2 PM immédiatement.'},
{n:'Flèche perçante',i:'🎯',pa:5,a:3,b:7,d:[9,13],pen:1,t:'Tir précis qui ignore l\'armure.'},
{n:'Flèche empoisonnée',i:'🐍',pa:3,a:2,b:6,d:[2,4],e:[['psn',2,3,1,.2]],lv:3,t:'Empoisonne la cible : 2 dégâts par tour (+0,2 par niveau) pendant 3 tours.'},
{n:'Tir d\'entrave',i:'⛓️',pa:3,a:2,b:6,d:[3,5],e:[['root',1,1,1]],cd:2,lv:6,t:'Cloue la cible : elle ne peut pas bouger à son prochain tour.'},
{n:'Pluie de flèches',i:'🌧️',pa:5,a:3,b:6,d:[4,6],aoe:1,spl:1,lv:15,t:'Zone : touche la cible et les ennemis voisins.'},
{n:'Salve des Cendres',i:'🔥',pa:6,a:3,b:7,d:[9,12],all:1,spl:.6,use:1,lv:20,t:'Frappe la cible, puis tous les autres ennemis à portée à 60 %.'}],
m:[
{id:'mage_bolt',core:1,n:'Trait arcanique',i:'🔮',pa:3,a:2,b:4,d:[4,6],t:'Un trait de magie à portée modérée.'},
{id:'mage_step',core:1,n:'Pas éthéré',i:'✨',pa:2,k:'self',a:0,b:0,d:[0,0],pm:2,t:'Gagne 2 PM immédiatement.'}
]};
