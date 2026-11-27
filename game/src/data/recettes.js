/* Données : recettes d'artisanat (métiers : data/metiers.js ; objets fabriqués : data/equipment.js, bloc « Objets fabriqués »).
   RECETTES = [{id, mt métier, k 'tr' (transformation : une matière devient une autre) | 'fab' (fabrication : produit un objet d'équipement ou un outil) | 'cu' (cuisine : produit un consommable),
     n nom affiché (facultatif pour 'fab' et 'cu' : on prend le nom du produit), lv niveau de MÉTIER requis, at type d'atelier requis (ATYPE),
     in : [[matière, quantité], …] consommées (plusieurs matières possibles ; ids de MAT),
     r : [matière, quantité] produite (transformation)  OU  i : id de l'objet produit (fabrication)  OU  o : id de l'outil produit (fabrication ; OUTILS, data/metiers.js)
       OU  c : [nom, emoji, quantité] du consommable produit (cuisine ; son effet est dans CONS, data/equipment.js),
     xp : expérience de métier gagnée à l'écart 0 (voir MXD : elle baisse quand la recette devient trop facile),
     q : id d'une quête à accomplir d'abord (facultatif),
     sp : id d'une spécialisation du métier exigée (facultatif, étape I3)}].
   Rien n'est consommé si l'opération ne peut pas aboutir (matières, niveau, atelier, place dans le sac : voir craftRun, game/metiers.js).
   Parcours du travailleur du cuir (niveaux 1 à 10) :
     1  Tanner les peaux · Ceinture de cuir          peaux de rats (village, champs)
     2  Gants de cuir souple
     3  Tannage soigné (meilleur rendement) · Bottes de cuir
     4  Capuchon de cuir
     5  Tanner les peaux épaisses                    peaux de sanglier (forêt) ou d'ours (montagne) + herbe sombre (forêt)
     7  Cuirasse de cuir épais
     9  Manteau du pisteur                            cuir épais + minerai de fer (montagne) + herbe sombre
   Niveau 10 : maîtrise (aucune recette de plus : le niveau maximal se mérite, il ne se remplit pas).
   Parcours du Cultivateur des terres cendrées (niveaux 1 à 30 ; lieux de récolte : RECOLTES, data/metiers.js) :
     2  Faucille rudimentaire (établi)               racines anciennes + fibres, récoltées à la main (friches, champs)
     3  Moudre le blé cendré (meule)  ·  4  Pain de survivant (four)
     6  Préparation médicinale simple     · 12  Baume de cendre (fleurs de cendre : forêt)
    16  Faucille renforcée (cuir épais + minerai de fer : métier du cuir et montagne)  · 20  Faucille ancienne (récoltes des terres corrompues)
    22 / 24 / 27  Farine noircie, suc de racine maudite, semence purifiée : ingrédients spéciaux (corrompus), réservés aux métiers à venir. */
/* Étape I3 : recettes réservées à une spécialisation du Cultivateur (champ sp : metSpecSet, game/metiers.js ; refusées avec le code « sp » pour l'autre voie ou sans voie). Toutes sont des plats (k:'cu', PV dans CONS).
     Gardien des semences (ingrédients ordinaires, 2 portions par préparation) :  15 Galette du semeur (graines vives) · 20 Potée du gardien
     Veilleur de la corruption (ingrédients corrompus, 1 plat plus puissant, plus coûteux) :  16 Infusion de morilles · 22 Pain noir (farine noircie) · 26 Onguent du veilleur (suc maudit, plume figée) */
const RECETTES=[
{id:'tanner',mt:'cuir',k:'tr',n:'Tanner les peaux',lv:1,at:'cuir',in:[['peau_brute',2]],r:['cuir',1],xp:6},
{id:'ceinture_cuir',mt:'cuir',k:'fab',lv:1,at:'cuir',in:[['cuir',2]],i:'ceinture_cuir',xp:20},
{id:'gants_cuir',mt:'cuir',k:'fab',lv:2,at:'cuir',in:[['cuir',3]],i:'gants_cuir',xp:30},
{id:'tanner_soigne',mt:'cuir',k:'tr',n:'Tannage soigné',lv:3,at:'cuir',in:[['peau_brute',3]],r:['cuir',2],xp:10},
{id:'bottes_cuir',mt:'cuir',k:'fab',lv:3,at:'cuir',in:[['cuir',3]],i:'bottes_cuir',xp:40},
{id:'capuchon_cuir',mt:'cuir',k:'fab',lv:4,at:'cuir',in:[['cuir',4]],i:'capuchon_cuir',xp:60},
{id:'tanner_epais',mt:'cuir',k:'tr',n:'Tanner les peaux épaisses',lv:5,at:'cuir',in:[['peau_epaisse',2],['herbe_sombre',1]],r:['cuir_epais',1],xp:28},
{id:'cuirasse_cuir',mt:'cuir',k:'fab',lv:7,at:'cuir',in:[['cuir',3],['cuir_epais',3]],i:'cuirasse_cuir',xp:140},
{id:'cape_pisteur',mt:'cuir',k:'fab',lv:9,at:'cuir',in:[['cuir_epais',4],['minerai_fer',2],['herbe_sombre',2]],i:'cape_pisteur',xp:200},
{id:'faucille_rud',mt:'cult',k:'fab',lv:2,at:'etabli',in:[['racines_anciennes',3],['fibres',2]],o:'faucille_rud',xp:14},
{id:'moudre',mt:'cult',k:'tr',n:'Moudre le blé cendré',lv:3,at:'cuisine',in:[['ble_cendre',3]],r:['farine_cendree',2],xp:6},
{id:'pain_survivant',mt:'cult',k:'cu',lv:4,at:'cuisine',in:[['farine_cendree',2],['graines_seches',1]],c:['Pain de survivant','🥖',1],xp:12},
{id:'prep_medicinale',mt:'cult',k:'cu',lv:6,at:'cuisine',in:[['herbes_sauvages',3],['plantes_med',1]],c:['Préparation médicinale simple','🍵',1],xp:18},
{id:'baume_cendre',mt:'cult',k:'cu',lv:12,at:'cuisine',in:[['fleur_cendre',2],['plantes_med',2]],c:['Baume de cendre','🍯',1],xp:40},
{id:'faucille_ren',mt:'cult',k:'fab',lv:16,at:'etabli',in:[['cuir_epais',2],['minerai_fer',2],['fibres',4]],o:'faucille_ren',xp:60},
{id:'faucille_anc',mt:'cult',k:'fab',lv:20,at:'etabli',in:[['minerai_fer',3],['cuir_epais',3],['fleur_cendre',3],['racines_anciennes',4]],o:'faucille_anc',xp:110},
{id:'farine_noircie',mt:'cult',k:'tr',n:'Moudre le blé noirci',lv:22,at:'cuisine',in:[['ble_noirci',3]],r:['farine_noircie',2],xp:30},
{id:'suc_maudit',mt:'cult',k:'tr',n:'Presser les racines maudites',lv:24,at:'cuisine',in:[['racines_maudites',2],['plantes_med',1]],r:['suc_maudit',1],xp:36},
{id:'semence_purifiee',mt:'cult',k:'tr',n:'Purifier les graines corrompues',lv:27,at:'cuisine',in:[['graines_corrompues',2],['fleur_cendre',1]],r:['semence_purifiee',1],xp:44},
{id:'galette_semeur',mt:'cult',k:'cu',lv:15,at:'cuisine',sp:'gardien',in:[['farine_cendree',2],['graines_vives',1]],c:['Galette du semeur','🫓',2],xp:36},
{id:'potee_gardien',mt:'cult',k:'cu',lv:20,at:'cuisine',sp:'gardien',in:[['racines_anciennes',2],['plantes_med',2],['graines_vives',1]],c:['Potée du gardien','🍲',2],xp:60},
{id:'infusion_morilles',mt:'cult',k:'cu',lv:16,at:'cuisine',sp:'veilleur',in:[['morille_noire',2],['herbes_sauvages',2]],c:['Infusion de morilles','🍵',1],xp:44},
{id:'pain_noir',mt:'cult',k:'cu',lv:22,at:'cuisine',sp:'veilleur',in:[['farine_noircie',2],['morille_noire',1]],c:['Pain noir','🍞',1],xp:50},
{id:'onguent_veilleur',mt:'cult',k:'cu',lv:26,at:'cuisine',sp:'veilleur',in:[['plume_figee',2],['suc_maudit',1],['fleur_cendre',1]],c:['Onguent du veilleur','🧴',1],xp:80}];
