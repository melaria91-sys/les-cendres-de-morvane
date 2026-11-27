'use strict';
/* Banc de test headless (hors jeu) : charge les scripts de index.html, dans l'ordre, dans jsdom.
   Horloge virtuelle (setTimeout / performance.now) et hasard déterministe : un combat entier s'exécute en quelques millisecondes.
   Prérequis de test uniquement : Node ^22.22.2 || ^24.15.0 || >=26.0.0 et jsdom 30 (`npm ci`, ou NODE_PATH vers un dossier qui le contient) ; tests/env-check.js explique la cause exacte si jsdom manque
   ou ne se charge pas. Le jeu n'a aucune dépendance. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const {JSDOM,VirtualConsole}=require('./env-check.js').loadJsdom();

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function makeCtx(canvas){const st={canvas};return new Proxy(st,{get(t,k){if(k in t)return t[k];if(k==='measureText')return()=>({width:10});if(/^create(Linear|Radial|Conic)Gradient$/.test(String(k)))return()=>({addColorStop(){}});if(k==='createPattern')return()=>({});if(k==='getImageData')return()=>({data:new Uint8ClampedArray(4),width:1,height:1});if(k==='createImageData')return(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h});return()=>{}},set(t,k,v){t[k]=v;return true}})}

/* root : dossier du projet ; opts : {seed, search, save (chaîne JSON à placer dans localStorage avant le chargement),
   ls (objet clé → valeur à placer aussi dans localStorage : copies de secours…), pre (fonction(window) exécutée AVANT les scripts du jeu : simuler une panne de stockage, partager un stockage entre deux pages)} */
function loadGame(root,opts={}){
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),srcs=[...html.matchAll(/<script src="(.*?)"><\/script>/g)].map(m=>m[1]);
  const errs=[],vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errs.push(e.message)});
  const dom=new JSDOM(html.replace(/<script src=.*?<\/script>\n?/g,''),{url:'http://localhost/'+(opts.search||''),runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc});
  const w=dom.window;let vnow=1000,seq=0;const q=[];
  w.HTMLCanvasElement.prototype.getContext=function(){return this.__c||(this.__c=makeCtx(this))};
  w.Path2D=class{constructor(){return new Proxy(this,{get:(t,k)=>k in t?t[k]:()=>{}})}};   /* phase 3.3 : l'atlas regroupe ses touffes dans des Path2D (absent de jsdom : même principe que le contexte 2D ci-dessus) */
  w.performance.now=()=>vnow;
  w.setTimeout=(fn,ms,...a)=>{const id=++seq;q.push({id,t:vnow+Math.max(0,+ms||0),fn,a});return id};
  w.clearTimeout=id=>{const i=q.findIndex(x=>x.id==id);if(i>=0)q.splice(i,1)};
  w.setInterval=()=>0;w.clearInterval=()=>{};w.requestAnimationFrame=()=>0;
  w.Math.random=mulberry32(opts.seed==null?12345:opts.seed);
  if(opts.ls)for(const k in opts.ls)w.localStorage.setItem(k,opts.ls[k]);
  if(opts.save!=null)w.localStorage.setItem('morvane_save_v2',opts.save);
  if(opts.pre)opts.pre(w);
  const ctx=dom.getInternalVMContext();
  const ev=(code,file='test')=>new vm.Script(code,{filename:file}).runInContext(ctx);
  for(const s of srcs)ev(fs.readFileSync(path.join(root,s),'utf8'),s);
  /* Aide de test (étape B de l'expédition) : __rv(p) révèle (rayon 2) les cases d'un trajet et le rend. Les suites d'avant l'expédition marchaient dans le brouillard ; une marche ne parcourt plus que des cases découvertes
     (seule une expédition découvre) : ces suites déclarent le terrain exploré avant de partir. */
  ev('var __rv=function(p){(p||[]).forEach(function(c){revealAt(c[0],c[1],2)});return p}','harness');
  /* Étape D1 (rencontres) : par défaut le banc n'a AUCUNE rencontre (les suites d'avant D1 supposent des expéditions sans combat). opts.enc = true : les valeurs livrées (EXP.enc) ; opts.enc = objet : ces valeurs. */
  ev('EXP.enc='+(opts.enc===true?'EXP.enc':opts.enc?JSON.stringify(opts.enc):'null'),'harness');
  /* avance l'horloge virtuelle de ms millisecondes en exécutant les minuteries échues */
  const advance=ms=>{const end=vnow+ms;for(;;){q.sort((a,b)=>a.t-b.t||a.id-b.id);if(!q.length||q[0].t>end)break;const e=q.shift();vnow=Math.max(vnow,e.t);e.fn(...e.a)}vnow=end};
  const reseed=s=>{w.Math.random=mulberry32(s)};
  return{dom,w,ctx,ev,advance,reseed,errs,get now(){return vnow},timers:()=>q.length};
}
module.exports={loadGame,mulberry32};
