/* Données : ressources par biome, raretés et équipement. */
const LOOT={m:['Minerai de fer','🪨'],f:['Herbe sombre','🌿'],c:['Épi de blé','🌾'],v:['Pomme ridée','🍎']};
const LOOT_CHANCE={m:.6,f:.6,c:.6,v:.3};
const RAR=[['Commun','#9a9288',1],['Peu commun','#5aa66a',2],['Rare','#4a7fc4',3],['Épique','#9a4fd0',4],['Légendaire','#e0902a',5]],G=8;
/* Butin d'équipement : chance par ennemi et par objet = ch × DK × RM[rareté] + PK × combats sans objet (plafonné à 12). Les objets de quête ne tombent pas. */
/* Étape H : 5 raretés. Peu commun et Rare gardent le facteur 1 de l'ancienne « Rare » : la chance de butin de chaque objet existant n'a pas changé. */
const DK=.15,PK=.01,RM=[1.2,1,1,.7,.1];
