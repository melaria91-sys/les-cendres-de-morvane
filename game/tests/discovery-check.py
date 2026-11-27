#!/usr/bin/env python3
"""Exploration et découverte des lieux dans un vrai navigateur (Chromium émulé iPhone, encoche simulée) — phase 8.
Usage : python3 tests/discovery-check.py [racine du projet]     (nécessite : pip install playwright && playwright install chromium)
Vérifie sur 3 iPhone en portrait + 1 en paysage : pastille compacte (>= 44 px) qui ne couvre ni le nom du lieu ni la barre de voyage, fiche repliable qui reste dans la carte
et sous le nom du lieu, boutons >= 44 px, aucun débordement de la page, vrais touchers (Découvrir puis un choix, une seule récompense), garde-fou du double toucher,
voyage réel qui continue pendant la lecture (barre de voyage visible, panneau ouvert sans être redessiné, temps restant dans l'en-tête du Sac).
Limite : ce n'est pas un vrai iPhone (moteur Chromium, pas WebKit) : voir la liste de vérifications manuelles dans docs/HANDOFF.md."""
import sys, socket, subprocess, time, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent).resolve()
PORTRAIT = [('iPhone 14', 390, 844, 47, 34), ('iPhone SE', 375, 667, 20, 0), ('iPhone 14 Pro Max', 430, 932, 59, 34)]
PAYSAGE = ('iPhone 14 paysage', 844, 390, 0, 21)

# Partie neuve, joueur au centre d'une zone dégagée, trois lieux posés à la main (nord : ruines, est : cairn, sud : ermite)
SETUP = """(()=>{csStart('g');zclose();
const c=(function(){for(let r=0;r<24;r++)for(let y=2;y<N-2;y++)for(let x=4;x<N-4;x++){if(Math.hypot(x-12,y-12)>r)continue;let ok=1;for(let dy=-2;dy<=2&&ok;dy++)for(let dx=-4;dx<=4;dx++){const X=x+dx,Y=y+dy,k=X+','+Y;if(!pass(X,Y)||map[Y][X]=='v'||poi.has(k)||npcAt.has(k)||dgAt.has(k)){ok=0;break}}if(ok)return[x,y]}})();
px=c[0];py=c[1];vx=px;vy=py;lastB=map[py][px];reveal();
[['ruines',0,-1],['cairn',1,0],['ermite',0,1]].forEach(([t,dx,dy])=>poi.set((px+dx)+','+(py+dy),t));hud();dscRender(1)})()"""

GEO = """(()=>{const r=s=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();
 return{l:b.left,t:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height,vis:!e.hidden&&getComputedStyle(e).display!='none'&&b.width>0}};
 const btn=[...document.querySelectorAll('#dsb button,#dsh')].filter(e=>e.getBoundingClientRect().width>0).map(e=>Math.round(e.getBoundingClientRect().height*10)/10);
 return{mp:r('#mp'),loc:r('#loc'),dsh:r('#dsh'),dsb:r('#dsb'),dsc:r('#dsc'),tv:r('#tv'),se:r('#se'),btn,
  sw:document.documentElement.scrollWidth,vw:innerWidth,sh:document.documentElement.scrollHeight,vh:innerHeight}})()"""

s = socket.socket(); s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
URL = f'http://127.0.0.1:{PORT}/index.html'
ok = ko = 0; fails = []

def check(name, cond, detail=''):
    global ok, ko
    if cond: ok += 1; print('  ✔ ' + name)
    else: ko += 1; fails.append(name); print('  ✘ ' + name + ('  → ' + str(detail) if detail else ''))

def contexte(b, w, h, st, sb):
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=True, has_touch=True)
    def css(route, request=None):
        r = route.fetch(); route.fulfill(response=r, body=r.text().replace('env(safe-area-inset-top,0px)', f'{st}px').replace('env(safe-area-inset-bottom,0px)', f'{sb}px'))
    ctx.route('**/css/style.css', css); ctx.route('**/fonts.*/**', lambda r: r.abort())
    return ctx

def centre(pg, sel, idx=0):
    return pg.evaluate("([s,i])=>{const r=document.querySelectorAll(s)[i].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}", [sel, idx])

def dedans(a, m, marge=1.5):
    return a['l'] >= m['l'] - marge and a['r'] <= m['r'] + marge and a['t'] >= m['t'] - marge and a['b'] <= m['b'] + marge

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        for nom, w, h, st, sb in PORTRAIT + [PAYSAGE]:
            print(f'\n[{nom} {w}×{h}]')
            errs = []
            ctx = contexte(b, w, h, st, sb); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(URL); pg.wait_for_timeout(400); pg.evaluate(SETUP); pg.wait_for_timeout(400)
            g = pg.evaluate(GEO)
            check('pastille repliée : visible, >= 44 px de haut, dans la carte, sans couvrir le nom du lieu', g['dsh']['vis'] and g['dsh']['h'] >= 43.5 and dedans(g['dsh'], g['mp']) and g['dsh']['t'] >= g['loc']['b'], (g['dsh'], g['loc']))
            check('la fiche est repliée par défaut (aucune grande fenêtre, la carte reste entière)', not g['dsb']['vis'] and pg.evaluate("getComputedStyle(document.getElementById('zn')).display") != 'flex')
            check('le bouton Explorer annonce « 3 » lieux à portée', pg.evaluate("document.getElementById('se').dataset.n") == '3')
            pg.touchscreen.tap(*centre(pg, '#dsh')); pg.wait_for_timeout(450)
            g = pg.evaluate(GEO)
            check('toucher la pastille déplie la liste : dans la carte, sous le nom du lieu, au-dessus de la pastille', g['dsb']['vis'] and dedans(g['dsb'], g['mp']) and g['dsb']['t'] >= g['loc']['b'] - 0.5 and g['dsb']['b'] <= g['dsh']['t'] + 0.5, (g['dsb'], g['loc'], g['dsh']))
            check('zones tactiles de la liste et de la pastille >= 44 px', all(x >= 43.5 for x in g['btn']), g['btn'])
            check('aucun débordement de la page (largeur et hauteur)', g['sw'] <= g['vw'] and g['sh'] <= g['vh'] + 1, (g['sw'], g['vw'], g['sh'], g['vh']))
            pg.touchscreen.tap(*centre(pg, '#dsb [data-a=pk]')); pg.wait_for_timeout(450)
            g = pg.evaluate(GEO)
            check('« Découvrir » (vrai toucher) : fiche du lieu dans la carte, rien n’est encore donné', pg.evaluate("dsx.view") == 'poi' and pg.evaluate("pdone.size") == 0 and dedans(g['dsb'], g['mp']) and all(x >= 43.5 for x in g['btn']), (g['dsb'], g['btn']))
            pg.touchscreen.tap(*centre(pg, '#dsb [data-a=op]')); pg.wait_for_timeout(450)
            check('un choix (vrai toucher) donne la récompense une seule fois', pg.evaluate("pdone.size") == 1 and pg.evaluate("dsx.view") == 'res' and pg.evaluate("P.xp") == 20, pg.evaluate("[pdone.size,P.xp]"))
            pg.touchscreen.tap(*centre(pg, '#dsb [data-a=bk]')); pg.wait_for_timeout(450)
            check('« Fermer » : le panneau reprend sa place avec les deux lieux restants', pg.evaluate("placesNear().length") == 2 and pg.evaluate("document.getElementById('se').dataset.n") == '2')
            # garde-fou du double toucher : un 2e toucher rapproché ne valide pas le choix qui prend la place du bouton
            pg.evaluate("dscBack();dsx.open=1;dscRender(1)"); pg.wait_for_timeout(300)
            pg.touchscreen.tap(*centre(pg, '#dsb [data-a=pk]')); pg.wait_for_timeout(450)
            xy = centre(pg, '#dsb [data-a=op]'); pg.evaluate("dscBack();dsx.open=1;dscRender(1)"); pg.wait_for_timeout(450)
            n0 = pg.evaluate("pdone.size")
            pg.touchscreen.tap(*centre(pg, '#dsb [data-a=pk]')); pg.wait_for_timeout(90); pg.touchscreen.tap(*xy); pg.wait_for_timeout(200)
            check('double toucher rapide sur « Découvrir » : le choix du lieu n’est pas validé tout seul', pg.evaluate("pdone.size") == n0 and pg.evaluate("dsx.view") == 'poi', pg.evaluate("[pdone.size,dsx.view]"))
            pg.wait_for_timeout(450); pg.touchscreen.tap(*xy); pg.wait_for_timeout(300)
            check('…et un toucher volontaire 500 ms plus tard est bien pris en compte', pg.evaluate("pdone.size") == n0 + 1, pg.evaluate("pdone.size"))
            # voyage réel (durée normale) : la pastille et la fiche restent au-dessus de la barre de voyage
            pg.evaluate("dscBack();poi.set(px+','+(py-1),'camp');instant=false;(pathTo(px+6,py)||[]).forEach(([a,b])=>revealAt(a,b,2));go(pathTo(px+6,py));dsx.open=1;dscRender(1)"); pg.wait_for_timeout(500)
            g = pg.evaluate(GEO)
            check('voyage en cours : la barre de voyage est visible et la pastille se place au-dessus', g['tv']['vis'] and g['dsh']['b'] <= g['tv']['t'] + 0.5 and g['dsc']['b'] <= g['tv']['t'] + 0.5, (g['dsh'], g['tv']))
            check('voyage en cours : la fiche reste dans la carte, sous le nom du lieu, sans toucher la barre', (not g['dsb']['vis']) or (dedans(g['dsb'], g['mp']) and g['dsb']['t'] >= g['loc']['b'] - 0.5 and g['dsb']['b'] <= g['tv']['t']), (g['dsb'], g['tv']))
            pg.touchscreen.tap(*centre(pg, '#dsb [data-a=pk]')); pg.wait_for_timeout(450)
            pg.evaluate("document.querySelector('#dsb p').dataset.mark='lu'")
            t0 = pg.evaluate("[trav.t0,trav.tot,trav.dest.join(),trav.done]")
            pg.evaluate("trav.t0-=trav.dur"); pg.wait_for_timeout(900)   # une case de plus est atteinte pendant la lecture
            check('lecture pendant le voyage : une case est franchie, la fiche n’est ni redessinée ni refermée, le voyage continue', pg.evaluate("!!trav&&dsx.view=='poi'") and pg.evaluate("!!document.querySelector('#dsb p[data-mark=lu]')") and pg.evaluate("trav.dest.join()") == t0[2] and pg.evaluate("trav.tot") == t0[1], pg.evaluate("[!!trav,dsx.view]"))
            check('le temps restant du voyage est lisible pendant la lecture', pg.evaluate("/Arrivée dans/.test(document.getElementById('tvt').textContent)"))
            pg.evaluate("tab='inv';panel()"); pg.wait_for_timeout(300)
            ph = pg.evaluate("(()=>{const e=document.getElementById('phtv');if(!e)return null;const r=e.getBoundingClientRect(),x=document.querySelector('#sh .x').getBoundingClientRect();return{txt:e.textContent,ok:r.right<=x.left+0.5&&r.left>=0&&r.height>0}})()")
            check('panneau Sac ouvert pendant le voyage : le temps restant est affiché dans l’en-tête, sans chevaucher ✕', bool(ph) and '🚶' in ph['txt'] and ph['ok'], ph)
            pg.evaluate("tab=null;panel()"); pg.wait_for_timeout(200)
            g = pg.evaluate(GEO)
            check('aucun débordement de la page pendant le voyage', g['sw'] <= g['vw'] and g['sh'] <= g['vh'] + 1)
            check('aucune erreur JavaScript pendant ces scénarios', not errs, errs[:1])
            ctx.close()
        b.close()
finally:
    srv.terminate()

print(f"\n{'✘' if ko else '✔'} {ok} contrôles réussis, {ko} échec(s)")
if ko:
    print('Échecs :\n - ' + '\n - '.join(fails)); sys.exit(1)
