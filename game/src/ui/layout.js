/* Dans l'Atlas, le canvas remplit la zone de carte rectangulaire ; ailleurs, le rendu reste carré. */
function fit(){const at=RENDU.on('ui')&&document.documentElement.classList.contains('at'),el=at?$('mp'):$('mw'),w=el.clientWidth,h=el.clientHeight,d=devicePixelRatio||1;
if(at){sz=Math.max(200,Math.floor(w)-2);mapH=Math.max(200,Math.floor(h)-2);VW=sz/(mapH/V);VH=V}
else{sz=Math.max(200,Math.floor(Math.min(w,h))-2);mapH=sz;VW=V;VH=V}
cv.width=Math.round(sz*d);cv.height=Math.round(mapH*d);cv.style.width=sz+'px';cv.style.height=mapH+'px';cx.setTransform(d,0,0,d,0,0);dirty=1}
addEventListener('resize',fit);if(window.ResizeObserver){const ro=new ResizeObserver(fit);ro.observe($('mw'));ro.observe($('mp'))}
