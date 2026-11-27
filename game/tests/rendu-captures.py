#!/usr/bin/env python3
"""Captures d'écran du jeu (Chromium, iPhone émulé) pour comparer l'ancien et le nouveau rendu (refonte graphique).
Usage : python3 tests/rendu-captures.py <dossier de sortie> [--rendu ancien|nouveau|ui|atlas,combat] [--ref <dossier>] [--planches <dossier>]
  --rendu    : valeur passée à ?rendu= (défaut : ancien).
  --ref      : compare chaque capture à celle du même nom dans ce dossier (% de pixels différents ; 0 = identique). Les panneaux sont comparés sur leur seule zone (#sh).
  --planches : écrit une planche « avant | après » (demi-résolution) pour chaque panneau modifié (avant = dossier --ref).
Nécessite : pip install playwright pillow numpy && playwright install chromium. Limite : moteur Chromium, pas WebKit (pas un vrai iPhone)."""
import sys, io, ast, socket, subprocess, time, pathlib, argparse
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser(); ap.add_argument('sortie'); ap.add_argument('--rendu', default='ancien'); ap.add_argument('--ref'); ap.add_argument('--planches')
A = ap.parse_args(); OUT = pathlib.Path(A.sortie); OUT.mkdir(parents=True, exist_ok=True)

# Partie riche réutilisée de mobile-check.py (niveau 6, sac plein, butin en attente, quêtes) : une seule source.
RICHE = next(ast.literal_eval(n.value) for n in ast.parse((ROOT / 'tests' / 'mobile-check.py').read_text(encoding='utf-8')).body
             if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'RICHE')
P = lambda js: RICHE + ";" + js
# (nom, appareil, script, attente ms, panneau ?)
IPH, I14, SE, PAY = ('iphone11', 414, 896, 44, 34), ('iphone14', 390, 844, 47, 34), ('se', 375, 667, 20, 0), ('paysage', 896, 414, 0, 21)   # IPH = référence (iPhone 11)
SCENES = [
    ('classe', IPH, '', 500, False),
    ('carte', IPH, P(''), 400, False),
    ('sac', IPH, P("tab='inv';panel()"), 450, True),
    ('sac-objet', IPH, P("tab='inv';selIt={k:'i',v:1};panel()"), 450, True),
    ('sac-remplacement', IPH, P("tab='inv';selIt={k:'i',v:inv.findIndex(r=>r[4]=='plastron_pierre')};panel()"), 450, True),
    ('heros', IPH, P("tab='st';panel()"), 450, True),
    ('heros-bas', IPH, P("tab='st';panel();$('sh').scrollTop=99999"), 450, True),
    ('heros-equipement', IPH, P("tab='st';selIt={k:'e',v:'head'};panel()"), 450, True),
    ('sorts', IPH, P("P.lv=12;recalc();tab='sp';panel()"), 450, True),
    ('quetes', IPH, P("QM.add('maelle');tab='qu';panel()"), 450, True),
    ('carte-monde', IPH, P("tab='map';panel()"), 450, True),
    ('village', IPH, P("zone('v')"), 450, False),
    ('dialogue', IPH, P("qTalk('aldric')"), 450, False),
    ('combat', IPH, P("P.lv=12;recalc();startCombat('v',{n:5})"), 2400, False),
    ('iphone14-sac-objet', I14, P("tab='inv';selIt={k:'i',v:1};panel()"), 450, True),
    ('iphone14-heros', I14, P("tab='st';panel()"), 450, True),
    ('se-sac-objet', SE, P("tab='inv';selIt={k:'i',v:1};panel()"), 450, True),
    ('se-heros', SE, P("tab='st';panel()"), 450, True),
    ('paysage-carte', PAY, P(''), 400, False),
    ('paysage-sac-objet', PAY, P("tab='inv';selIt={k:'i',v:1};panel()"), 450, True),
    ('paysage-heros', PAY, P("tab='st';panel()"), 450, True),
    ('paysage-combat', PAY, P("P.lv=12;recalc();startCombat('v',{n:5})"), 2400, False),
]

s = socket.socket(); s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); URL = f'http://127.0.0.1:{PORT}/index.html?fast&rendu={A.rendu}'

def jpg(png):  # même chemin pour l'écriture et la comparaison : deux rendus identiques donnent deux fichiers identiques
    b = io.BytesIO(); Image.open(io.BytesIO(png)).convert('RGB').save(b, 'JPEG', quality=80); return b.getvalue()
def pix(data): return np.asarray(Image.open(io.BytesIO(data)).convert('RGB')).astype(int)
def diff(a, b, clip):
    x, y, w, h = clip; a, b = pix(a), pix(b)
    if a.shape != b.shape: return 100.0
    a, b = a[y:y+h, x:x+w], b[y:y+h, x:x+w]; return float((np.abs(a - b).max(axis=2) > 0).mean() * 100)

errs = []; res = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        for nom, (_, w, h, st, sb), js, ms, pan in SCENES:
            ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True)
            def css(route, request=None, st=st, sb=sb):
                r = route.fetch(); route.fulfill(response=r, body=r.text().replace('env(safe-area-inset-top,0px)', f'{st}px').replace('env(safe-area-inset-bottom,0px)', f'{sb}px'))
            ctx.route('**/css/*.css', css); ctx.route('**/fonts.*/**', lambda r: r.abort())
            pg = ctx.new_page(); pg.on('pageerror', lambda e, n=nom: errs.append(f'{n}: {e}')); pg.goto(URL); pg.wait_for_timeout(350)
            if js: pg.evaluate(js)
            pg.wait_for_timeout(ms); pg.evaluate('document.fonts.ready')
            full = (0, 0, w * 2, h * 2); clip = full
            if pan:
                r = pg.evaluate("(()=>{const r=document.getElementById('sh').getBoundingClientRect();return[r.left,r.top,r.width,r.height]})()")
                clip = tuple(int(round(v * 2)) for v in r)
            data = jpg(pg.screenshot()); (OUT / f'{nom}.jpg').write_bytes(data); ctx.close()
            line = f'{nom:20s}'
            if A.ref and (pathlib.Path(A.ref) / f'{nom}.jpg').exists():
                ref = (pathlib.Path(A.ref) / f'{nom}.jpg').read_bytes(); d = diff(ref, data, clip); res.append((nom, d))
                line += f' écart {d:6.2f} %' + (' (zone du panneau)' if pan else ' (écran entier, partie animée)')
                if A.planches and pan and d > 0.5:   # seulement les panneaux qui ont changé, en demi-résolution (légères)
                    pl = pathlib.Path(A.planches); pl.mkdir(parents=True, exist_ok=True); i1, i2 = [Image.open(io.BytesIO(x)).resize((w, h), Image.LANCZOS) for x in (ref, data)]
                    c = Image.new('RGB', (i1.width + i2.width + 24, max(i1.height, i2.height)), (24, 16, 10)); c.paste(i1, (0, 0)); c.paste(i2, (i1.width + 24, 0)); c.save(pl / f'{nom}.jpg', 'JPEG', quality=80)
            print(line, flush=True)
        b.close()
finally:
    srv.terminate()
print('erreurs de page :', errs if errs else 'aucune')
sys.exit(1 if errs else 0)
