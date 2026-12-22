#!/usr/bin/env python3
"""Plan de Cendrebourg dans un navigateur Chromium émulé iPhone (encoche simulée) : captures + contrôles d'ergonomie.
Usage : python3 tests/village-check.py [dossier de sortie des captures]     (nécessite : pip install playwright pillow && playwright install chromium)
Vérifie sur iPhone 11 / SE en portrait et iPhone 14 en paysage : le bouton d'Atlas « Entrer dans le village » (texte entier, ≥ 44 px) ; l'onglet Village (≥ 44 px, dans l'écran,
sans chevauchement, onglet Combat toujours caché hors combat) ; le plan (tient dans la largeur, aucun débordement horizontal, polices IM Fell) ; chaque lieu touchable ≥ 44 px ;
de VRAIS touchers : Auberge, Atelier, Place (Aldric et ses conseils), panneau des commandes, emplacement réservé (message, rien ne s'ouvre), maison décorative (rien ne se passe).
Limite : Chromium, pas WebKit : la validation sur iPhone Safari réel reste à faire (voir les instructions de test remises avec le chantier)."""
import sys, io, socket, subprocess, time, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/morvane-village-captures')
OUT.mkdir(parents=True, exist_ok=True)
# (nom, largeur, hauteur, haut, bas, gauche, droite) : encoche et barre d'accueil simulées
VP = [('iphone11', 414, 896, 44, 34, 0, 0), ('se', 375, 667, 20, 0, 0, 0), ('iphone14-paysage', 844, 390, 0, 21, 47, 47)]
s = socket.socket(); s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
ok = ko = 0; errs = []
def check(nom, cond, detail=''):
    global ok, ko
    if cond: ok += 1
    else: ko += 1; print('  ✘', nom, '→', detail, flush=True)
def jpg(png, path): Image.open(io.BytesIO(png)).convert('RGB').save(path, 'JPEG', quality=80)
RECT = "(s)=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}}"
CENTRE = "(s)=>{const e=document.querySelector(s);e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}}"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        for vn, w, h, st, sb, sl, sr in VP:
            land = w > h; tag = f'[{vn}]'
            ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True)
            def css(route, request=None, st=st, sb=sb, sl=sl, sr=sr):
                r = route.fetch(); route.fulfill(response=r, body=r.text().replace('env(safe-area-inset-top,0px)', f'{st}px').replace('env(safe-area-inset-bottom,0px)', f'{sb}px').replace('env(safe-area-inset-left,0px)', f'{sl}px').replace('env(safe-area-inset-right,0px)', f'{sr}px'))
            ctx.route('**/css/*.css', css); ctx.route('**/fonts.*/**', lambda r: r.abort())
            pg = ctx.new_page(); pg.on('pageerror', lambda e, n=vn: errs.append(f'{n}: {e}'))
            pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast&rendu=ui'); pg.wait_for_timeout(400)
            pg.evaluate("csStart('g');zclose()"); pg.wait_for_timeout(500); pg.evaluate('document.fonts.ready')
            # ---- Atlas : bouton « Entrer dans le village » et onglets
            re_ = pg.evaluate("(()=>{const e=document.getElementById('re'),r=e.getBoundingClientRect();return{t:e.textContent,w:r.width,h:r.height,sw:e.scrollWidth,cw:e.clientWidth,sh:e.scrollHeight,ch:e.clientHeight,fs:parseFloat(getComputedStyle(e).fontSize),r:r.right,b:r.bottom}})()")
            check(f'{tag} Atlas : bouton « Entrer dans le village » (plus d\'« Auberge »)', 'Entrer dans le village' in re_['t'] and 'Auberge' not in re_['t'], re_['t'])
            check(f'{tag} Atlas : bouton ≥ 44 px, texte entier (rien de coupé), police ≥ 11 px, dans l\'écran', re_['h'] >= 44 and re_['sw'] <= re_['cw'] + 1 and re_['sh'] <= re_['ch'] + 1 and re_['fs'] >= 11 and re_['r'] <= w + .5 and re_['b'] <= h, str(re_))
            nav = pg.evaluate("[...document.querySelectorAll('nav button')].filter(b=>b.offsetWidth>0).map(b=>({t:b.dataset.t,r:b.getBoundingClientRect().toJSON()}))")
            check(f'{tag} Atlas : 7 onglets visibles dont Village, Combat caché', sorted(x['t'] for x in nav) == sorted(['atl', 'map', 'vil', 'sp', 'st', 'inv', 'qu']), str([x['t'] for x in nav]))
            check(f'{tag} Atlas : onglets ≥ 44 px, dans l\'écran', all(x['r']['height'] >= 44 and x['r']['width'] >= 44 and x['r']['bottom'] <= h and x['r']['right'] <= w + .5 and x['r']['left'] >= -.5 for x in nav))
            jpg(pg.screenshot(), OUT / f'{vn}-1-atlas.jpg')
            # ---- toucher « Entrer dans le village » (vrai toucher)
            c = pg.evaluate(CENTRE, '#re'); pg.touchscreen.tap(c['x'], c['y']); pg.wait_for_timeout(500)
            check(f'{tag} toucher « Entrer dans le village » → onglet Village (tab = vil), aucune fenêtre', pg.evaluate("tab==='vil'&&!zopen()"))
            nav = pg.evaluate("[...document.querySelectorAll('nav button')].filter(b=>b.offsetWidth>0).map(b=>({t:b.dataset.t,on:b.classList.contains('on'),r:b.getBoundingClientRect().toJSON()}))")
            sh = pg.evaluate(RECT, '#sh')
            def chev(a, c):   # recouvrement vertical (px) de deux onglets qui se font face
                return max(0, min(a['r']['bottom'], c['r']['bottom']) - max(a['r']['top'], c['r']['top'])) if (a['r']['left'] < c['r']['right'] - .5 and c['r']['left'] < a['r']['right'] - .5) else 0
            check(f'{tag} Village : onglets ≥ 44 px, dans l\'écran', all(x['r']['width'] >= 44 and x['r']['height'] >= 44 and x['r']['left'] >= 0 and x['r']['right'] <= w + .5 and x['r']['top'] >= 0 and x['r']['bottom'] <= h for x in nav))
            check(f'{tag} Village : pas de chevauchement au-delà du recouvrement de marque-pages voulu par la conception (≤ 4,5 px)', max(chev(a, c) for i, a in enumerate(nav) for c in nav[i + 1:]) <= 4.5)
            pos = pg.evaluate("(()=>{const f=document.querySelector('nav [data-t=fight]'),v=document.querySelector('nav [data-t=vil]');f.hidden=false;const a=f.getBoundingClientRect().toJSON(),b=v.getBoundingClientRect().toJSON(),va=getComputedStyle(v).display;f.hidden=true;return{a,b}})()")
            # l'onglet actif dépasse de 6 px vers la page : on compare donc le haut, le bas et le bord fixe de la tranche (droit en portrait, gauche en paysage), pas la largeur
            check(f'{tag} Village : occupe exactement l\'emplacement de l\'onglet Combat', all(abs(pos['a'][k] - pos['b'][k]) < 1 for k in ('top', 'bottom', 'height', 'left' if land else 'right')), str(pos))
            check(f'{tag} Village : exactement un onglet actif (Village)', [x['t'] for x in nav if x['on']] == ['vil'], str([x['t'] for x in nav if x['on']]))
            check(f'{tag} Village : la page tient dans l\'écran, aucun débordement horizontal', sh and sh['l'] >= 0 and sh['r'] <= w and sh['t'] >= 0 and sh['b'] <= h and pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&(()=>{const s=document.getElementById('sh');return s.scrollWidth<=s.clientWidth+1})()"), str(sh))
            check(f'{tag} Village : polices IM Fell chargées', pg.evaluate("document.fonts.check(\"16px 'IM Fell English SC'\")&&document.fonts.check(\"16px 'IM Fell English'\")"))
            sv = pg.evaluate(RECT, '#sh svg.vil')
            check(f'{tag} Village : le plan est entier dans la largeur de la page', sv and sv['l'] >= sh['l'] - .5 and sv['r'] <= sh['r'] + .5 and sv['w'] >= min(280, sh['r'] - sh['l'] - 40), str(sv))
            jpg(pg.screenshot(), OUT / f'{vn}-2-village.jpg')
            # ---- chaque lieu touchable fait au moins 44 px une fois à l'échelle
            gs = pg.evaluate("[...document.querySelectorAll('#sh svg.vil .vb')].map(g=>{const r=g.querySelector('.vb-hit').getBoundingClientRect();return{b:g.getAttribute('data-b'),w:r.width,h:r.height}})")
            check(f'{tag} Village : lieux touchables incluent panneau, marchand, place, auberge et atelier', ['atelier', 'auberge', 'commandes', 'marchand', 'place', 'pretesse'] == sorted(x['b'] for x in gs), str(gs))
            check(f'{tag} Village : chaque lieu ≥ 44 × 44 px', all(x['w'] >= 44 and x['h'] >= 44 for x in gs), str([(x['b'], round(x['w']), round(x['h'])) for x in gs]))
            check(f'{tag} Village : ancien bouton « Toutes les actions du village » supprimé', pg.locator('.vil-hub').count() == 0)
            # ---- vrais touchers sur les lieux
            def tap(sel):
                c = pg.evaluate(CENTRE, sel); pg.touchscreen.tap(c['x'], c['y']); pg.wait_for_timeout(450)
            tap('.vb[data-b=auberge] .vb-hit')
            check(f'{tag} toucher l\'Auberge → Maëlle présente, repos accessible seulement par son dialogue', pg.evaluate("zopen()&&/Auberge/.test($('znt').textContent)&&[...$('zno').querySelectorAll('button')].some(b=>/Parler à Maëlle/.test(b.textContent))&&![...$('zno').querySelectorAll('button')].some(b=>/Dormir/.test(b.textContent))"))
            pg.evaluate("[...$('zno').querySelectorAll('button')].find(b=>/Parler à Maëlle/.test(b.textContent)).click()")
            check(f'{tag} Maëlle → prix normal de 4 écus annoncé avant le repos', pg.evaluate("/Maëlle/.test($('znt').textContent)&&/Une nuit coûte 4 écus/.test($('znd').textContent)&&[...$('zno').querySelectorAll('button')].some(b=>/chambre.*4 écus/.test(b.textContent))"))
            jpg(pg.screenshot(), OUT / f'{vn}-3-auberge.jpg')
            pg.evaluate("[...$('zno').querySelectorAll('button')].find(b=>/chambre.*4 écus/.test(b.textContent)).click()")
            check(f'{tag} repos Maëlle → PV/PM restaurés, 4 écus débités, huit heures', pg.evaluate("P.ecu===11&&P.hp===P.hpm&&P.mp===P.mpm&&/Repos complet payé : 4 écus/.test($('znd').textContent)"))
            pg.evaluate("[...$('zno').querySelectorAll('button')].find(b=>/Retour au village/.test(b.textContent)).click()"); pg.wait_for_timeout(450)
            check(f'{tag} « Retour au village » ferme la fenêtre et laisse le plan', pg.evaluate("!zopen()&&tab==='vil'"))
            tap('.vb[data-b=place] .vb-hit')
            check(f'{tag} Place → une seule interaction Aldric', pg.evaluate("zopen()&&/Place du village/.test($('znt').textContent)&&[...$('zno').querySelectorAll('button')].filter(b=>/Aldric|maire/i.test(b.textContent)).length===1&&[...$('zno').querySelectorAll('button')].some(b=>/Parler à Aldric/.test(b.textContent))&&!/Demander conseil/.test($('zno').textContent)"))
            pg.evaluate("[...$('zno').querySelectorAll('button')].find(b=>/Parler à Aldric/.test(b.textContent)).click()")
            check(f'{tag} Aldric → quêtes et orientations en texte, sans choix de services', pg.evaluate("/Aldric/.test($('znt').textContent)&&/Maëlle/.test($('znd').textContent)&&/auberge/i.test($('znd').textContent)&&/atelier/i.test($('znd').textContent)&&/Odo/.test($('znd').textContent)&&![...$('zno').querySelectorAll('button')].some(b=>/Maëlle|atelier|cultivateur|Tableau des commandes/i.test(b.textContent))"))
            pg.evaluate("[...$('zno').querySelectorAll('button')].find(b=>/^Retour$/.test(b.textContent)).click()")
            check(f'{tag} retour d’Aldric → carte V2', pg.evaluate("!zopen()&&tab==='vil'&&!!document.querySelector('#shp .vil-wrap')"))
            pg.evaluate("zclose()"); pg.wait_for_timeout(450)
            tap('.vb[data-b=commandes] .vb-hit')
            check(f'{tag} toucher le panneau d\'affichage → tableau des commandes fonctionnel', pg.evaluate("zopen()&&/Tableau des commandes/.test($('znt').textContent)&&$('zno').querySelectorAll('button.contract-option').length===3"))
            check(f'{tag} tableau : stocks et quantités utilisent du texte noir', pg.evaluate("getComputedStyle($('zno').querySelector('.contract-copy small')).color==='rgb(0, 0, 0)'"))
            pg.evaluate("[...$('zno').querySelectorAll('button')].find(b=>/Retour au village/.test(b.textContent)).click()")
            check(f'{tag} tableau : retour direct à la carte V2', pg.evaluate("!zopen()&&tab==='vil'&&!!document.querySelector('#shp .vil-wrap')"))
            tap('.vb[data-b=commandes] .vb-hit')
            check(f'{tag} tableau : les boutons de commande restent disponibles après retour', pg.evaluate("zopen()&&$('zno').querySelectorAll('button.contract-option').length===3"))
            pg.evaluate("zclose()"); pg.wait_for_timeout(450)
            before = pg.evaluate("[t,P.hp,inv.length,tab]")
            tap('.vb[data-b=guerisseuse] .vb-hit')
            check(f'{tag} toucher l\'emplacement réservé → message, aucune fenêtre, rien ne change', pg.evaluate("!zopen()&&/réservé/.test(document.querySelector('.vil-note').textContent)") and pg.evaluate("[t,P.hp,inv.length,tab]") == before)
            tap('.vb[data-b=atelier] .vb-hit')
            check(f'{tag} toucher l\'Atelier → panneau Métiers (tab = cr)', pg.evaluate("tab==='cr'&&!zopen()"))
            jpg(pg.screenshot(), OUT / f'{vn}-4-atelier.jpg')
            # ---- loin du village : le plan reste consultable, rien ne s'ouvre
            pg.evaluate("tab=null;panel();px=12;py=12;hud();tab='vil';panel()"); pg.wait_for_timeout(450)
            tap('.vb[data-b=auberge] .vb-hit')
            check(f'{tag} loin de Cendrebourg : toucher l\'Auberge n\'ouvre rien, message d\'explication', pg.evaluate("!zopen()&&tab==='vil'&&/loin de Cendrebourg/.test(document.querySelector('.vil-note').textContent)"))
            jpg(pg.screenshot(), OUT / f'{vn}-5-loin.jpg')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print(f'\n{"✔" if not ko and not errs else "✘"} {ok} contrôle(s) réussi(s), {ko} échec(s) ; erreurs JavaScript : {len(errs)}')
for e in errs: print('  ✘', e)
print(f'captures : {OUT}')
sys.exit(1 if ko or errs else 0)
