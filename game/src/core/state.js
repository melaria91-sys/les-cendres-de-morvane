/* État global du jeu : joueur, position, temps, combat en cours, canvas. */
const V=11;let P,inv,px=START[0],py=START[1],t=0,seen=new Set,srch=new Set,vis={},gath=0,done={},tab=null,cv=$('cv'),cx=cv.getContext('2d'),sz=300,mapH=300,VW=V,VH=V;
let C=null,stk=0,AC,mute=0,tw,th,ox,oy;const cc=$('cc'),cz=cc.getContext('2d');
let trav=null,pdone=new Set,pknow=new Set,expl={},camped=new Set,lastB='v',after=null,camx=0,camy=0;
/* pknow : cases dont le NOM est connu avant la découverte (rumeur, piste de quête) ; pdone : lieux d'intérêt explorés (récompense reçue). Voir world/discovery.js. */
let SID='';/* identifiant de la partie en cours (créé à la nouvelle partie, conservé par la sauvegarde) : voir game/save.js */
let xped=null,xpend=null;   /* étape B : expédition en cours (mémoire seulement) ; xpend = cible à proposer quand la marche vers la lisière du brouillard se termine : voir world/expedition.js */
/* Heure de jeu en secondes (06:00 au départ) = t + la part de la case en cours. Une case classique compte sa durée réelle (dur) ; une case inconnue d'expédition (trav.g) compte EXP.game secondes de jeu,
   réparties sur sa durée à l'écran : l'horloge et la météo avancent en douceur et ne reculent jamais. Source unique : hud.js (clock) et weather.js (gt). */
const gameNow=()=>21600+t+(trav?(trav.g!=null?Math.min(trav.dur,Date.now()-trav.t0)/trav.dur*trav.g:Math.min(trav.dur,Date.now()-trav.t0)/1000):0);
