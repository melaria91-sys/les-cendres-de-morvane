/* Dimensionnement du canvas : il occupe tout l'espace disponible (#mw), recalculé au redimensionnement. */
function fit(){const w=$('mw');sz=Math.max(200,Math.floor(Math.min(w.clientWidth,w.clientHeight))-2);const d=devicePixelRatio||1;cv.width=cv.height=sz*d;cv.style.width=cv.style.height=sz+'px';cx.setTransform(d,0,0,d,0,0);dirty=1}
addEventListener('resize',fit);if(window.ResizeObserver)new ResizeObserver(fit).observe($('mw'));
