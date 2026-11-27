/* Point d'entrée : boucle de jeu (requestAnimationFrame) et démarrage. */
function frame(ts){requestAnimationFrame(frame);tickTravel();if(ts-wxT>800){wxT=ts;if(P)wxHud()}if(tab=='map')wmap(ts);if(C&&C.pl)cdraw(ts);else if(P)mdraw(ts)}
fit();requestAnimationFrame(frame);
