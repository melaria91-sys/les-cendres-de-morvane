'use strict';
/* Contrôle de l'environnement de test (Node + jsdom) : explique la CAUSE EXACTE d'un échec au lieu d'un « jsdom introuvable » trompeur.
   jsdom 30 exige Node ^22.22.2 || ^24.15.0 || >=26.0.0 (champ « engines » de package.json). Avec un Node plus ancien, jsdom peut être installé
   mais ne se charge pas (mesuré avec jsdom 30.1.3 : Node 18 et 20.18 → ERR_REQUIRE_ESM ; Node 20.19 à 22.14 → « Cannot read properties of undefined (reading 'bind') »).
   Utilisé par harness.js (chaque suite) et run-all.js (contrôle préalable). Ne contourne rien : si jsdom ne se charge pas, les tests s'arrêtent (code 2). */
const NEED='^22.22.2 || ^24.15.0 || >=26.0.0';
const ver=s=>String(s).replace(/^v/,'').split('.').map(Number),
ge=(a,b)=>{for(let i=0;i<3;i++){if((a[i]||0)!==(b[i]||0))return(a[i]||0)>(b[i]||0)}return true};
/* vrai si la version de Node satisfait la plage (formes « ^x.y.z » et « >=x.y.z » séparées par « || », seules utilisées ici) */
function nodeOk(v=process.version,range=NEED){const a=ver(v);return range.split('||').some(r=>{const m=/^\s*(\^|>=)(\d+)\.(\d+)\.(\d+)\s*$/.exec(r);if(!m)return false;const b=[+m[2],+m[3],+m[4]];return m[1]==='>='?ge(a,b):a[0]===b[0]&&ge(a,b)})}
function loadJsdom(){
  try{
    const j=require('jsdom');
    if(!process.env.MORVANE_ENV_CHECKED&&!nodeOk())console.warn(`⚠ Node ${process.version} est hors de la plage déclarée par jsdom 30 (${NEED}) : jsdom se charge ici, mais les tests ne sont pas garantis.`);
    return j;
  }catch(e){
    const missing=e&&e.code==='MODULE_NOT_FOUND'&&/['"]jsdom['"]/.test(String(e.message)),first=String(e&&e.message||e).split('\n')[0].slice(0,170);
    console.error(missing
      ?`✘ jsdom n'est pas installé : le dossier node_modules n'est pas livré avec le projet.\n  Depuis la racine du projet :  npm ci   (ou : npm install)\n  Node actuel : ${process.version} ; jsdom 30 exige Node ${NEED}.`
      :`✘ jsdom est installé mais ne se charge pas avec Node ${process.version} (${e&&(e.code||e.name)} : ${first}).\n  jsdom 30 exige Node ${NEED}${nodeOk()?'':' ; ce Node est trop ancien ou hors plage'}.\n  Solution : utiliser un Node supporté (par ex. nvm install 22.22.2 && nvm use 22.22.2), puis :  npm ci`);
    process.exit(2);
  }
}
module.exports={loadJsdom,nodeOk,NEED};
