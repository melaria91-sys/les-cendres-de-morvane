'use strict';
/* Simulations d'équilibrage de référence (refonte graphique, phase 0) : rejoue progression, équilibrage (sans puis avec équipement) et donjon,
   puis compare avec tests/reference/sim-baseline.txt. Les graines sont fixes : le résultat est identique à chaque exécution tant que les règles ne changent pas.
   Usage : node tests/sim-reference.js [racine]   (--write pour (ré)écrire la référence). Dure plusieurs minutes (comme run-all.js --sim).
   Sortie 0 = identique à la référence ; 1 = différence (affichée). Attention : la référence enregistre aussi un critère déjà en échec avant la refonte (donjon, Guerrier niveau 6 à 90 % pour ≤ 80 %). */
const {spawnSync}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
const root=path.resolve(process.argv.find((a,i)=>i>1&&!a.startsWith('--'))||path.join(__dirname,'..')),WRITE=process.argv.includes('--write');
const REF=path.join(__dirname,'reference','sim-baseline.txt'),T=os.tmpdir();
const J=[['progression',['progression.js',root,'6'],{ODO:'1',OUT:path.join(T,'sim-ref-progression.json')}],['equilibrage',['balance.js',root,'40'],{OUT:path.join(T,'sim-ref-balance.json')}],['equilibrage-equipe',['balance.js',root,'40','--gear'],{OUT:path.join(T,'sim-ref-balance-gear.json')}],['donjon',['dungeon.js',root,'20'],{}]];
let out='';
for(const[nom,args,env]of J){console.log('… '+nom);const r=spawnSync('node',args.map((a,i)=>i?a:path.join(__dirname,a)),{env:Object.assign({},process.env,env),encoding:'utf8',maxBuffer:1<<26});
 out+='##### '+nom+' (code de sortie '+r.status+')\n'+(r.stdout||'').split(root).join('<racine>')+(r.stderr?'[stderr] '+r.stderr:'')+'\n'}
if(WRITE){fs.mkdirSync(path.dirname(REF),{recursive:true});fs.writeFileSync(REF,out);console.log('Référence écrite :',path.relative(root,REF));process.exit(0)}
if(!fs.existsSync(REF)){console.log('✘ référence absente : lancer avec --write');process.exit(1)}
const ref=fs.readFileSync(REF,'utf8');
if(ref===out){console.log('✔ simulations identiques à la référence ('+J.length+' simulations, '+out.split('\n').length+' lignes)');process.exit(0)}
const a=ref.split('\n'),b=out.split('\n');let n=0;for(let i=0;i<Math.max(a.length,b.length)&&n<12;i++)if(a[i]!==b[i]){console.log('✘ ligne '+(i+1)+'\n   référence : '+a[i]+'\n   obtenu    : '+b[i]);n++}
process.exit(1);
