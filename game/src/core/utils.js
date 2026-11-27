/* Utilitaires de base : accès DOM, constante de taille, bruit pseudo-aléatoire. */
const N=32,$=i=>document.getElementById(i);
const rnd=(x,y)=>{const h=Math.sin(x*127.1+y*311.7)*43758.5;return h-Math.floor(h)};
