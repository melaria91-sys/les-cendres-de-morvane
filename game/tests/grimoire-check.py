#!/usr/bin/env python3
"""Grimoire (refonte graphique, phase 2) dans un vrai navigateur (Chromium émulé iPhone, encoche simulée) : captures ancien / nouveau + contrôles d'ergonomie.
Usage : python3 tests/grimoire-check.py [dossier de sortie des captures]     (nécessite : pip install playwright pillow && playwright install chromium)
Vérifie, ancien rendu (?rendu=ancien) puis grimoire (?rendu=ui), sur iPhone 11 / SE en portrait et iPhone 14 / 11 en paysage : chaque onglet et marque-page se touche
(zone >= 44 px, dans l'écran, sans chevauchement), amène le bon panneau d'origine, aucun débordement horizontal, polices IM Fell chargées, texte >= 11 px,
le chapitre ouvert survit à une rotation portrait <-> paysage. Limite : Chromium, pas WebKit (voir docs/HANDOFF.md pour la validation manuelle sur iPhone)."""
import sys, io, ast, socket, subprocess, time, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'tests' / 'reference' / 'captures' / 'phase2')
RICHE = next(ast.literal_eval(n.value) for n in ast.parse((ROOT / 'tests' / 'mobile-check.py').read_text(encoding='utf-8')).body if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'RICHE')
# (nom, largeur, hauteur, haut, bas, gauche, droite) : encoche et barre d'accueil simulées
VP = [('iphone11', 414, 896, 44, 34, 0, 0), ('se', 375, 667, 20, 0, 0, 0), ('iphone14-paysage', 844, 390, 0, 21, 47, 47), ('iphone11-paysage', 896, 414, 0, 21, 44, 44)]
CH = [('carte', 'map', "tab='map';panel()"), ('combat', 'sp', "P.lv=12;recalc();tab='sp';panel()"), ('heros', 'st', "tab='st';panel()"), ('sac', 'inv', "tab='inv';selIt={k:'i',v:1};panel()"),
      ('journal-quetes', 'qu', "QM.add('maelle');tab='qu';panel()"), ('journal-metiers', 'cr', "crOpen()"), ('journal-sauvegarde', 'sv', "tab='sv';panel()")]
s = socket.socket(); s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
ok = ko = 0; errs = []
def check(nom, cond, detail=''):
    global ok, ko
    if cond: ok += 1
    else: ko += 1; print('  ✘', nom, '→', detail, flush=True)
def jpg(png, path): Image.open(io.BytesIO(png)).convert('RGB').save(path, 'JPEG', quality=78)
RECT = "(s)=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}}"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        for vn, w, h, st, sb, sl, sr in VP:
            land = w > h
            for rendu, dossier in (('ancien', 'ancien'), ('ui', 'nouveau')):
                (OUT / dossier).mkdir(parents=True, exist_ok=True)
                ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True)
                def css(route, request=None, st=st, sb=sb, sl=sl, sr=sr):
                    r = route.fetch(); route.fulfill(response=r, body=r.text().replace('env(safe-area-inset-top,0px)', f'{st}px').replace('env(safe-area-inset-bottom,0px)', f'{sb}px').replace('env(safe-area-inset-left,0px)', f'{sl}px').replace('env(safe-area-inset-right,0px)', f'{sr}px'))
                ctx.route('**/css/*.css', css); ctx.route('**/fonts.*/**', lambda r: r.abort())
                pg = ctx.new_page(); pg.on('pageerror', lambda e, n=vn: errs.append(f'{n}: {e}')); pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast&rendu={rendu}'); pg.wait_for_timeout(350)
                pg.evaluate(RICHE); pg.wait_for_timeout(350); pg.evaluate('document.fonts.ready')
                jpg(pg.screenshot(), OUT / dossier / f'{vn}-livre-ferme.jpg')
                new = rendu == 'ui'; tag = f'[{vn} {dossier}]'
                if new:
                    check(f'{tag} polices IM Fell chargées', pg.evaluate("document.fonts.check(\"16px 'IM Fell English SC'\")&&document.fonts.check(\"16px 'IM Fell English'\")"))
                    nav = pg.evaluate("[...document.querySelectorAll('nav button')].filter(b=>b.offsetWidth>0).map(b=>({t:b.dataset.t,r:b.getBoundingClientRect().toJSON(),txt:getComputedStyle(b,'::after').content}))")
                    check(f'{tag} exploration (Atlas) : {6 if new else 5} onglets visibles dans l\'écran, ≥ 44 px', len(nav) == (6 if new else 5) and all(x['r']['height'] >= 44 and x['r']['width'] >= 44 and x['r']['bottom'] <= h and x['r']['right'] <= w + .5 for x in nav), str([(x['t'], round(x['r']['width']), round(x['r']['height'])) for x in nav]))
                for nom, t, js in CH:
                    if t == 'sv' and not new: continue
                    pg.evaluate(js); pg.wait_for_timeout(300)
                    jpg(pg.screenshot(), OUT / dossier / f'{vn}-{nom}.jpg')
                    check(f'{tag} {nom} : panneau d\'origine affiché (tab = {t})', pg.evaluate('tab') == t)
                    check(f'{tag} {nom} : aucun débordement horizontal', pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&(()=>{const s=document.getElementById('sh');return s.scrollWidth<=s.clientWidth+1})()"), nom)
                    if not new: continue
                    nav = pg.evaluate("[...document.querySelectorAll('nav button')].map(b=>({t:b.dataset.t,on:b.classList.contains('on'),r:b.getBoundingClientRect().toJSON()}))")
                    sh = pg.evaluate(RECT, '#sh')
                    check(f'{tag} {nom} : onglets ≥ 44 px, dans l\'écran, sans chevauchement', all(x['r']['width'] >= 44 and x['r']['height'] >= 44 and x['r']['left'] >= 0 and x['r']['right'] <= w + .5 and x['r']['top'] >= 0 and x['r']['bottom'] <= h for x in nav) and not any(a['r']['top'] < c['r']['bottom'] - .5 and c['r']['top'] < a['r']['bottom'] - .5 and a['r']['left'] < c['r']['right'] and c['r']['left'] < a['r']['right'] for i, a in enumerate(nav) for c in nav[i+1:]), str([(x['t'], round(x['r']['left']), round(x['r']['top']), round(x['r']['width']), round(x['r']['height'])) for x in nav]))
                    check(f'{tag} {nom} : exactement un onglet actif (le bon chapitre)', [x['t'] for x in nav if x['on']] == ['qu' if t in ('qu', 'cr', 'sv') else t])
                    check(f'{tag} {nom} : la page tient dans l\'écran', sh and sh['l'] >= 0 and sh['r'] <= w and sh['t'] >= 0 and sh['b'] <= h, str(sh))
                    mini = pg.evaluate("(()=>{let m=99;document.querySelectorAll('#sh *, nav button').forEach(e=>{if(!e.matches('nav button')&&![...e.childNodes].some(n=>n.nodeType==3&&n.textContent.trim()))return;const r=e.getBoundingClientRect();if(!r.width||!r.height)return;m=Math.min(m,parseFloat(getComputedStyle(e,e.matches('nav button')?'::after':null).fontSize))});return m})()")
                    check(f'{tag} {nom} : texte ≥ 11 px', mini >= 11, str(mini))
                    if t in ('qu', 'cr', 'sv'):
                        gm = pg.evaluate("[...document.querySelectorAll('#sh .gm button')].map(b=>({s:b.dataset.s,on:b.classList.contains('on'),r:b.getBoundingClientRect().toJSON()}))")
                        check(f'{tag} {nom} : 3 marque-pages ≥ 44 px, un seul ouvert', len(gm) == 3 and all(x['r']['height'] >= 44 and x['r']['width'] >= 44 and x['r']['left'] >= sh['l'] and x['r']['right'] <= sh['r'] for x in gm) and [x['s'] for x in gm if x['on']] == [t], str(gm))
                        check(f'{tag} {nom} : libellés des marque-pages entiers (rien de coupé)', pg.evaluate("[...document.querySelectorAll('#sh .gm button')].every(b=>b.scrollWidth<=b.clientWidth+1)"))
                # interactions réelles au toucher : chaque onglet amène le bon panneau ; marque-pages ; ✕
                pg.evaluate("tab=null;panel()"); pg.wait_for_timeout(430)
                for nom, t, js in CH[:5]:
                    pg.tap(f'nav button[data-t={t}]'); pg.wait_for_timeout(430)
                    check(f'{tag} toucher l\'onglet {nom} → tab = {t}', pg.evaluate('tab') == t)
                if new:
                    pos0 = pg.evaluate('[px,py,t,seen.size]'); pg.tap('nav button[data-t=map]'); pg.wait_for_timeout(430)
                    check(f'{tag} toucher Carte ouvre la vue générale (tab = map, canvas #wm)', pg.evaluate("tab==='map'&&!!document.querySelector('#sh #wm')"))
                    pg.tap('nav button[data-t=atl]'); pg.wait_for_timeout(430)
                    check(f'{tag} toucher Atlas revient à la carte d\'exploration SANS fermer le livre (html.pg + html.at, Atlas actif, position / temps / découvertes inchangés)', pg.evaluate("tab===null&&document.documentElement.classList.contains('pg')&&document.documentElement.classList.contains('at')&&[...document.querySelectorAll('nav button.on')].map(b=>b.dataset.t).join()==='atl'") and pg.evaluate('[px,py,t,seen.size]') == pos0)
                    jpg(pg.screenshot(), OUT / dossier / f'{vn}-atlas-exploration.jpg')
                    pg.tap('nav button[data-t=qu]'); pg.wait_for_timeout(430)   # retour au Journal pour la suite du scénario
                    for s_ in ('cr', 'sv', 'qu'):
                        pg.tap(f'#sh .gm [data-s={s_}]'); pg.wait_for_timeout(430); check(f'{tag} toucher le marque-page {s_} → tab = {s_}', pg.evaluate('tab') == s_)
                    pg.tap('nav button[data-t=qu]'); pg.wait_for_timeout(430); check(f'{tag} retoucher l\'onglet du chapitre ouvert ramène à Atlas (le livre reste ouvert)', pg.evaluate('tab') is None and pg.evaluate("document.documentElement.classList.contains('pg')")); pg.tap('nav button[data-t=qu]'); pg.wait_for_timeout(430)
                pg.tap('#sh [data-a=cl]'); pg.wait_for_timeout(430); check(f'{tag} ✕ ramène à Atlas (le livre reste ouvert en rendu ui)', pg.evaluate('tab') is None and (not new or pg.evaluate("document.documentElement.classList.contains('pg')")))
                if new:   # PHASE 3.2 — la coque ne change JAMAIS : mêmes onglets (même place), même page, livre ouvert, quel que soit le chapitre, dans les deux sens, Atlas compris ; aucune rangée d'onglets en bas
                    NAVJS = "[...document.querySelectorAll('nav button')].map(b=>{const r=b.getBoundingClientRect();return [b.dataset.t,Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height),b.classList.contains('on')]})"
                    SHELL = "(()=>{const h=document.documentElement,s=document.getElementById('sh'),r=s.getBoundingClientRect(),b=document.querySelector('nav button');return [h.classList.contains('pg'),Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom),getComputedStyle(b).position,getComputedStyle(s).display]})()"
                    pg.evaluate("tab=null;panel()"); pg.wait_for_timeout(430)
                    ref = (pg.evaluate(NAVJS), pg.evaluate(SHELL)); nv = ref[0]
                    tops = [next(x[2] for x in nv if x[0] == t_) for t_ in ('atl', 'map', 'sp', 'st', 'inv', 'qu')]; lay = (max(x[1] for x in nv) - min(x[1] for x in nv) <= 8 and tops == sorted(tops) and len(set(tops)) == 6) if not land else (sum(1 for x in nv if x[1] < w / 2) == 3 and sum(1 for x in nv if x[1] > w / 2) == 3)
                    check(f'{tag} Atlas : les six onglets sont sur la tranche du livre ({"pile verticale à droite" if not land else "3 à gauche, 3 à droite"}), aucune rangée en bas ; livre ouvert (html.pg, html.at, page #sh affichée)', lay and ref[1][0] and ref[1][5] == 'fixed' and ref[1][6] == 'block' and pg.evaluate("document.documentElement.classList.contains('at')"), str(ref))
                    bad = []
                    for a_, c_ in [('atl', 'map'), ('map', 'atl'), ('atl', 'sp'), ('sp', 'atl'), ('atl', 'st'), ('st', 'atl'), ('inv', 'atl'), ('qu', 'atl')]:
                        pg.evaluate("tab=null;panel()"); pg.wait_for_timeout(120)
                        for t_ in (a_, c_):
                            if t_ != 'atl': pg.tap(f'nav button[data-t={t_}]')
                            elif pg.evaluate('tab') is not None: pg.tap('nav button[data-t=atl]')
                            pg.wait_for_timeout(430)
                            cur = (pg.evaluate(NAVJS), pg.evaluate(SHELL)); ok_ = pg.evaluate("[tab,document.documentElement.classList.contains('at')]") == [None if t_ == 'atl' else t_, t_ == 'atl']
                            if not (ok_ and all(x[0] == y[0] and x[2] == y[2] and x[4] == y[4] and (x[5] or y[5] or (x[1] == y[1] and x[3] == y[3])) for x, y in zip(cur[0], ref[0])) and cur[1] == ref[1]): bad.append(f'{a_}→{c_} (@{t_})')
                    check(f'{tag} changements de chapitre Atlas↔Carte / Combat / Héros, Sac→Atlas, Journal→Atlas : onglets, page et livre ouvert strictement identiques à chaque étape', not bad, str(bad[:4]))
                    pg.evaluate("tab=null;panel()"); pg.wait_for_timeout(300)
                    check(f'{tag} ouverture / fermeture des panneaux : rotation avec Atlas ouvert conserve la coque', (pg.set_viewport_size({'width': h, 'height': w}), pg.wait_for_timeout(350), pg.evaluate("document.documentElement.classList.contains('pg')&&document.documentElement.classList.contains('at')&&document.documentElement.scrollWidth<=innerWidth+1"), pg.set_viewport_size({'width': w, 'height': h}), pg.wait_for_timeout(250))[2])
                # rotation : le chapitre et l'objet choisi sont conservés, rien ne déborde
                pg.evaluate("tab='inv';selIt={k:'i',v:1};panel()"); pg.set_viewport_size({'width': h, 'height': w}); pg.wait_for_timeout(350)
                check(f'{tag} rotation : chapitre et objet conservés', pg.evaluate("tab==='inv'&&selIt&&selIt.v===1") and pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
                if new and vn == 'iphone11': jpg(pg.screenshot(), OUT / dossier / 'iphone11-rotation-vers-paysage-sac.jpg')
                pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(250); check(f'{tag} retour : chapitre conservé', pg.evaluate("tab==='inv'"))
                ctx.close()
        b.close()
finally:
    srv.terminate()
def planche(vn, noms, sortie, hauteur):   # planche « avant (ancien rendu) / après (grimoire) » : une colonne par chapitre
    tuiles = [[(OUT / d / f'{vn}-{n}.jpg') for n in noms] for d in ('ancien', 'nouveau')]
    ims = [[Image.open(f).convert('RGB') if f.exists() else None for f in lg] for lg in tuiles]
    ref = next(i for lg in ims for i in lg if i); w0 = round(ref.width * hauteur / ref.height); W = len(noms) * (w0 + 8) + 8
    pl = Image.new('RGB', (W, 2 * (hauteur + 8) + 8), (24, 16, 10))
    for r, lg in enumerate(ims):
        for c, im in enumerate(lg):
            if im: pl.paste(im.resize((w0, hauteur), Image.LANCZOS), (8 + c * (w0 + 8), 8 + r * (hauteur + 8)))
    pl.save(OUT / sortie, 'JPEG', quality=80)
if not ko:
    (OUT / 'planches').mkdir(exist_ok=True)
    planche('iphone11', ['livre-ferme', 'atlas', 'combat', 'heros', 'sac', 'journal-quetes', 'journal-metiers', 'journal-sauvegarde'], 'planches/avant-apres-portrait-iphone11.jpg', 640)
    planche('iphone14-paysage', ['livre-ferme', 'atlas', 'heros', 'sac', 'journal-quetes', 'journal-sauvegarde'], 'planches/avant-apres-paysage-iphone14.jpg', 330)
print(f'\n{"✔" if not ko and not errs else "✘"} {ok} contrôles réussis, {ko} en échec ; erreurs de page : {errs if errs else "aucune"}')
sys.exit(1 if ko or errs else 0)
