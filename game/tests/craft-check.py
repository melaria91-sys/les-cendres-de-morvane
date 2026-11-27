#!/usr/bin/env python3
"""Panneau des métiers (artisanat) dans un vrai navigateur (Chromium émulé iPhone, encoche simulée) — phase 9.
Usage : python3 tests/craft-check.py [racine du projet]     (nécessite : pip install playwright && playwright install chromium)
Vérifie sur 3 iPhone en portrait + 1 en paysage : l'accès par la fenêtre du village avec un vrai toucher, le panneau qui reste dans l'écran sans débordement horizontal, l'en-tête collant
et sa croix (>= 44 px), les lignes de recettes (>= 44 px) sans texte coupé, la fiche collante en bas qui ne passe pas sous la barre de navigation et ne mange pas tout le panneau,
ses boutons (>= 44 px), puis de VRAIS touchers : choisir une recette, traiter des peaux, et un double toucher rapide qui ne fabrique qu'une seule fois (le garde-fou de 600 ms).
Limite : ce n'est pas un vrai iPhone (moteur Chromium, pas WebKit) : voir la liste de vérifications manuelles dans docs/HANDOFF.md."""
import sys, socket, subprocess, time, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent).resolve()
PORTRAIT = [('iPhone 14', 390, 844, 47, 34), ('iPhone SE', 375, 667, 20, 0), ('iPhone 14 Pro Max', 430, 932, 59, 34)]
PAYSAGE = ('iPhone 14 paysage', 844, 390, 0, 21)

# Partie neuve au village, 8 peaux brutes, fenêtre du village ouverte (le joueur y choisit « Atelier du village »)
SETUP = "(()=>{csStart('g');zclose();add('Peau brute','🟤',8);zone('v')})()"
GEO = """(()=>{const r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return{l:b.left,t:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height}};
 const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)],sh=q('#sh'),card=q('#sh .det.pin');
 const rows=qa('#sh .cr').map(e=>({h:r(e).h,cut:[...e.querySelectorAll('b,small,em')].some(x=>x.scrollWidth>x.clientWidth+1)}));
 return{bar:(()=>{const e=q('.crt .bar');if(!e)return null;const b=r(e);return{w:b.w,h:b.h,pos:getComputedStyle(e).position}})(),sh:r(sh),ph:r(q('#sh .ph')),x:r(q('#sh .ph .x')),nav:r(q('nav')),card:r(card),cardbtn:card?[...card.querySelectorAll('button')].map(b=>r(b).h):[],lab:card?[...card.querySelectorAll('button')].map(b=>b.textContent.trim()):[],dis:card?[...card.querySelectorAll('button')].map(b=>b.disabled):[],sel:r(q('#sh .cr.sel')),
  rows,nrows:rows.length,shW:sh?[sh.scrollWidth,sh.clientWidth]:null,sw:document.documentElement.scrollWidth,vw:innerWidth,sh_:document.documentElement.scrollHeight,vh:innerHeight,
  disp:sh?getComputedStyle(sh).display:null,tab:tab,pb:matBag('peau_brute'),cuir:matBag('cuir'),xp:metXp('cuir')}})()"""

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

def tap(pg, sel, idx=0, attente=250):
    x, y = centre(pg, sel, idx); pg.touchscreen.tap(x, y); pg.wait_for_timeout(attente)

def texte(pg, sel):
    return pg.evaluate("s=>{const e=document.querySelector(s);return e?e.textContent:''}", sel)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        for nom, w, h, st, sb in PORTRAIT + [PAYSAGE]:
            print(f'\n[{nom} {w}×{h}]')
            errs = []
            ctx = contexte(b, w, h, st, sb); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(URL); pg.wait_for_timeout(400); pg.evaluate(SETUP); pg.wait_for_timeout(500)
            # 1. accès : vrai toucher sur « Atelier du village » dans la fenêtre du village
            idx = pg.evaluate("[...document.querySelectorAll('#zno button')].findIndex(b=>/Atelier du village/.test(b.textContent))")
            check('la fenêtre du village propose « Atelier du village »', idx >= 0)
            hb = pg.evaluate("document.querySelectorAll('#zno button')[%d].getBoundingClientRect().height" % max(idx, 0))
            check('…bouton de >= 44 px', hb >= 43.5, hb)
            tap(pg, '#zno button', max(idx, 0), 500)
            g = pg.evaluate(GEO)
            check('un vrai toucher ouvre le panneau du métier (onglet « cr », panneau visible)', g['tab'] == 'cr' and g['disp'] == 'block', (g['tab'], g['disp']))
            # 2. géométrie du panneau
            check('aucun débordement horizontal (page et panneau)', g['sw'] <= g['vw'] and g['shW'][0] <= g['shW'][1] + 1, (g['sw'], g['vw'], g['shW']))
            check('le panneau reste entre le haut de l\'écran et la barre de navigation', g['sh']['t'] >= -1 and g['sh']['b'] <= g['nav']['t'] + 1.5, (g['sh'], g['nav']))
            check('l\'en-tête est visible avec une croix ✕ >= 44 px', g['ph'] is not None and g['x'] is not None and g['x']['h'] >= 43.5 and g['x']['w'] >= 43.5, g['x'])
            check('barre d\'XP : une vraie barre horizontale visible (>= 200 px de large, 6 à 16 px de haut, dans le bandeau)', g['bar'] is not None and g['bar']['w'] >= 200 and 6 <= g['bar']['h'] <= 16 and g['bar']['pos'] != 'absolute', g['bar'])
            check('9 recettes, chaque ligne >= 44 px et sans texte coupé', g['nrows'] == 9 and all(r['h'] >= 43.5 and not r['cut'] for r in g['rows']), [(round(r['h']), r['cut']) for r in g['rows']])
            # 3. choisir des recettes avec de vrais touchers : la fiche collante apparaît, compacte, sans cacher la ligne choisie
            paysage = w > h
            def choisir(i):
                pg.evaluate("i=>document.querySelectorAll('#sh .cr')[i].scrollIntoView({block:'center'})", i); pg.wait_for_timeout(150)
                tap(pg, '#sh .cr', i, 250); return pg.evaluate(GEO)
            g = choisir(0)
            check('toucher « Tanner les peaux » ouvre la fiche collante, au-dessus de la navigation', g['card'] is not None and g['card']['b'] <= g['nav']['t'] + 1.5, g['card'])
            check('…boutons de la fiche >= 44 px', g['card'] is not None and len(g['cardbtn']) >= 1 and all(hh >= 43.5 for hh in g['cardbtn']), g['cardbtn'])
            part = g['card']['h'] / g['sh']['h'] if g['card'] else 1
            check('…transformation : la fiche occupe au plus %d %% du panneau' % (50 if paysage else 30), part <= (0.5 if paysage else 0.30), round(part, 2))
            check('…bouton actif quand il ne manque rien : 8 peaux, « ⚒️ Traiter » + « Tout traiter ×4 »', g['lab'][:2] == ['⚒️ Traiter', 'Tout traiter ×4'] and not g['dis'][0], (g['lab'], g['dis']))
            g = choisir(3)
            check('« Ceinture de cuir » (débloquée, sans cuir) : bouton désactivé qui dit « Matériaux manquants »', g['dis'][0] and g['lab'][0] == 'Matériaux manquants', (g['lab'], g['dis']))
            part = g['card']['h'] / g['sh']['h']
            check('…fiche d\'objet : au plus %d %% du panneau ; la ligne choisie reste visible entre l\'en-tête et la fiche' % (55 if paysage else 38),
                  part <= (0.55 if paysage else 0.38) and g['sel']['t'] >= g['ph']['b'] - 1 and g['sel']['b'] <= g['card']['t'] + 1, (round(part, 2), g['sel'], g['ph']['b'], g['card']['t']))
            g = choisir(8)
            part = g['card']['h'] / g['sh']['h']
            check('« Manteau du pisteur » (le cas le plus chargé : verrouillée, 3 matériaux, 3 bonus) : bouton « 🔒 Niveau 9 requis » désactivé', g['dis'][0] and g['lab'][0] == '🔒 Niveau 9 requis', (g['lab'], g['dis']))
            check('…au plus %d %% du panneau, boutons >= 44 px, dans l\'écran' % (55 if paysage else 48), part <= (0.55 if paysage else 0.48) and all(hh >= 43.5 for hh in g['cardbtn']) and g['card']['b'] <= g['nav']['t'] + 1.5, (round(part, 2), g['cardbtn']))
            check('…et la ligne choisie reste entièrement visible entre l\'en-tête et la fiche', g['sel']['t'] >= g['ph']['b'] - 1 and g['sel']['b'] <= g['card']['t'] + 1, (g['sel'], g['ph']['b'], g['card']['t']))
            # 4. VRAIS touchers : traiter, puis double toucher
            pg.evaluate("document.querySelectorAll('#sh .cr')[0].scrollIntoView({block:'center'})"); pg.wait_for_timeout(150); tap(pg, '#sh .cr', 0)
            check('fiche rouverte, 8 peaux brutes', texte(pg, '#sh .det.pin').find('Tanner les peaux') >= 0 and pg.evaluate('matBag("peau_brute")') == 8)
            tap(pg, '#sh [data-a=fab]', 0, 400)
            g = pg.evaluate(GEO)
            check('un vrai toucher sur « Traiter » : 2 peaux consommées, 1 cuir, +6 XP', (g['pb'], g['cuir'], g['xp']) == (6, 1, 6), (g['pb'], g['cuir'], g['xp']))
            pg.wait_for_timeout(700)   # le garde-fou de 600 ms est écoulé : on teste le double toucher à part
            x, y = centre(pg, '#sh [data-a=fab]', 0)
            pg.touchscreen.tap(x, y); pg.touchscreen.tap(x, y); pg.wait_for_timeout(500)
            g = pg.evaluate(GEO)
            check('double toucher rapide sur « Traiter » : UNE seule opération (6 → 4 peaux, 2 cuirs)', (g['pb'], g['cuir']) == (4, 2), (g['pb'], g['cuir'], g['xp']))
            msg = pg.evaluate("(()=>{const e=document.querySelector('#sh .det.pin .crm');if(!e)return null;const b=e.getBoundingClientRect(),n=document.querySelector('nav').getBoundingClientRect(),h=document.querySelector('#sh .ph').getBoundingClientRect();return{t:b.top,b:b.bottom,vis:b.top>=h.bottom-1&&b.bottom<=n.top+1,txt:e.textContent}})()")
            check('…la confirmation (« ✔ Transformé : 🟠 Cuir ×1 · +6 XP ») s\'affiche DANS la fiche, visible à l\'écran près du bouton', msg is not None and msg['vis'] and 'Transformé' in msg['txt'], msg)
            g = pg.evaluate(GEO)
            check('toujours aucun débordement horizontal après fabrication', g['sw'] <= g['vw'] and g['shW'][0] <= g['shW'][1] + 1)
            # 5. fermeture
            tap(pg, '#sh .ph .x', 0, 400)
            g = pg.evaluate(GEO)
            check('la croix ✕ ferme le panneau (vrai toucher)', g['tab'] is None and g['disp'] == 'none', (g['tab'], g['disp']))
            check('aucune erreur JS', not errs, errs[:1])
            ctx.close()
        b.close()
finally:
    srv.terminate()

print(f"\n{'✘' if ko else '✔'} {ok} contrôle(s) réussi(s), {ko} échec(s)")
if ko:
    print('Échecs :\n - ' + '\n - '.join(fails)); sys.exit(1)
