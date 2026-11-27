#!/usr/bin/env python3
"""Contrôle navigateur du nouveau rendu de l'atlas (phase 3 : pilote 3.2, toute la carte 3.3) — Chromium, iPhone 11 émulé (pas un vrai iPhone), hors npm test, ≈ 60 s.
Usage : python3 tests/atlas-check.py [dossier de sortie des captures, défaut : dossier temporaire (rien n'est écrit dans le dépôt)]
Sur pixels : masque du brouillard identique, cases inconnues muettes (cache de la zone pilote identique quand le terrain inconnu change), même résultat d'un toucher, aucune erreur ;
écrit les captures avant (ui) / après (ui + atlas) et mesure bake() et l'image (moteur de bureau : indicatif, pas un iPhone).
Nécessite : pip install playwright pillow && playwright install chromium."""
import sys, io, ast, socket, subprocess, time, pathlib, json
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
import tempfile
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(tempfile.gettempdir()) / 'morvane-captures'); OUT.mkdir(parents=True, exist_ok=True)
RICHE = next(ast.literal_eval(n.value) for n in ast.parse((ROOT / 'tests' / 'mobile-check.py').read_text(encoding='utf-8')).body
             if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'RICHE')
IPH, PAY = (414, 896, 44, 34), (896, 414, 0, 21)   # largeur, hauteur, haut sûr, bas sûr (iPhone 11 portrait / paysage)
TP = lambda x, y: f"px={x};py={y};vx={x};vy={y};draw();"
REV = "seen.clear();revealAt(3,3,6);revealAt(8,8,4);revealAt(12,4,4);"
SC = {'village': (IPH, "seen.clear();revealAt(3,3,6);" + TP(3, 3)), 'foret-montagne': (IPH, REV + TP(9, 6)),
      'brouillard': (IPH, "seen.clear();revealAt(3,3,3);revealAt(8,8,2);" + TP(5, 5)), 'paysage': (PAY, REV + TP(6, 5)),
      'eau': (IPH, "seen.clear();revealAt(3,3,3);revealAt(20,9,4);revealAt(5,26,3);" + TP(20, 9)),
      'trajet': (IPH, REV + TP(3, 3) + "instant=false;go(pathTo(6,6,1));")}
FOG = "(()=>{const a=fo.getContext('2d').getImageData(0,0,fo.width,fo.height).data;let h=0;for(let i=3;i<a.length;i+=4)h=(h*31+a[i])|0;return h})()"
LEAK = """(()=>{const k=sz/V,d=dd(),M=SEA_M,[x0,y0,x1,y1]=ATL_Z,kd=k*d,w=Math.round((x1+1+M)*kd)-3,h=Math.round((y1+1+M)*kd)-3,rot={c:'f',f:'m',m:'c'},inZ=(x,y)=>x>=x0&&x<=x1&&y>=y0&&y<=y1,
 cr=()=>oc.getContext('2d').getImageData(0,0,w,h).data,test=pred=>{bake();const A=cr(),sv=map.map(r=>r.slice());let c=0,n=0,n3=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!seen.has(x+','+y)&&rot[map[y][x]]&&pred(x,y)){map[y][x]=rot[map[y][x]];c++}
 bake();const B=cr();for(let i=0;i<A.length;i+=4){const m=Math.max(Math.abs(A[i]-B[i]),Math.abs(A[i+1]-B[i+1]),Math.abs(A[i+2]-B[i+2]));if(m>0)n++;if(m>6)n3++}for(let y=0;y<N;y++)map[y]=sv[y];bake();return {cells:c,diff:n,strong:n3}};
 return {dans:test(inZ),hors:test((x,y)=>!inZ(x,y))}})()"""
LEAKW = """(()=>{ground=()=>{};props=()=>{};atlGround=()=>{};atlProps=()=>{};const full=()=>oc.getContext('2d').getImageData(0,0,oc.width,oc.height).data;bake();const A=full(),sv=map.map(r=>r.slice());let c=0,w0=0;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!seen.has(x+','+y)){const b=map[y][x];if(b=='w'){map[y][x]='c';c++;w0++}else if((x*7+y*3)%4==0){map[y][x]='w';c++}}
 bake();const B=full();let n=0;for(let i=0;i<A.length;i+=4)if(Math.max(Math.abs(A[i]-B[i]),Math.abs(A[i+1]-B[i+1]),Math.abs(A[i+2]-B[i+2]))>0)n++;
 for(let y=0;y<N;y++)map[y]=sv[y];bake();return{cells:c,eau:w0,diff:n}})()"""
PERF = "(()=>{const T=[];for(let i=0;i<5;i++){const a=performance.now();bake();T.push(performance.now()-a)}const F=[];for(let i=0;i<60;i++){const a=performance.now();mdraw(5000+i*16);F.push(performance.now()-a)}const m=a=>a.reduce((p,q)=>p+q,0)/a.length;return {bake:m(T),frame:m(F),cache:oc.width}})()"
s = socket.socket(); s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
res, errs, R = [], [], {}
def check(n, c, d=''):
    res.append(bool(c)); print(('  ✔ ' if c else '  ✘ ') + n + ('' if c else '  → ' + str(d)))
def run(b, mode, nom, extra=None, scale=2):
    (w, h, st, sb), js = SC[nom]
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale, is_mobile=True, has_touch=True)
    def css(route, request=None):
        r = route.fetch(); route.fulfill(response=r, body=r.text().replace('env(safe-area-inset-top,0px)', f'{st}px').replace('env(safe-area-inset-bottom,0px)', f'{sb}px'))
    ctx.route('**/css/*.css', css); ctx.route('**/fonts.*/**', lambda r: r.abort())
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(f'{mode}/{nom}: {e}')); pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast&rendu={mode}'); pg.wait_for_timeout(350)
    pg.evaluate(RICHE + ';' + js); pg.wait_for_timeout(700 if nom != 'trajet' else 900)
    box = pg.locator('#cv').bounding_box(); png = pg.screenshot()
    out = {'png': png, 'box': box, 'seen': pg.evaluate("[...seen].sort().join(';')"), 'fog': pg.evaluate(FOG), 'pos': pg.evaluate('[px,py,t]')}
    if extra: out.update(extra(pg))
    ctx.close(); return out
def crop(o, scale=2):
    b = o['box']; return Image.open(io.BytesIO(o['png'])).convert('RGB').crop((int(b['x']*scale), int(b['y']*scale), int((b['x']+b['width'])*scale), int((b['y']+b['height'])*scale)))
def tap(pg):
    pg.evaluate("instant=true"); r = pg.evaluate("(()=>{const b=cv.getBoundingClientRect(),k=b.width/V;return {x:b.left+(5-camx+.5)*k,y:b.top+(5-camy+.5)*k}})()")
    pg.touchscreen.tap(r['x'], r['y']); pg.wait_for_timeout(900); return {'tap': pg.evaluate('[px,py,t,seen.size,!!trav]')}
def avant_apres(nom, av, ap, f):
    a, b = crop(av), crop(ap); W = Image.new('RGB', (a.width + b.width + 12, a.height), (40, 28, 18)); W.paste(a, (0, 0)); W.paste(b, (a.width + 12, 0))
    W.save(OUT / f, 'JPEG', quality=86)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        for nom in SC:
            av, ap = run(b, 'ui', nom), run(b, 'ui,atlas', nom); R[nom] = (av, ap)
            if nom != 'trajet': check(f'{nom} : mêmes cases découvertes et même position dans les deux rendus', av['seen'] == ap['seen'] and av['pos'] == ap['pos']); check(f'{nom} : masque du brouillard (canal alpha) identique pixel pour pixel', av['fog'] == ap['fog'], (av['fog'], ap['fog']))
        lk = run(b, 'ui,atlas', 'foret-montagne', lambda pg: {'leak': pg.evaluate(LEAK)})['leak']
        check(f"cases inconnues muettes (phase 3.3, zone = toute la carte) : le dessin de la carte entière, mer et bande côtière comprises, ne dépend pas du terrain inconnu — {lk['dans']['cells']} cases inconnues changées (champs → forêt → montagne) : {lk['dans']['diff']} pixels modifiés", lk['dans']['cells'] > 300 and lk['dans']['diff'] == 0 and lk['hors']['cells'] == 0, lk)
        lkp = run(b, 'ui,atlas', 'foret-montagne', lambda pg: {'leak': (pg.evaluate('ATL_Z[2]=15;ATL_Z[3]=12;'), pg.evaluate(LEAK))[1]})['leak']
        check(f"couture ancien / nouveau rendu (ATL_Z réduit à l’ancien pilote) : {lkp['dans']['cells']} cases inconnues de la zone changées : {lkp['dans']['diff']} pixels modifiés", lkp['dans']['cells'] > 20 and lkp['dans']['diff'] == 0, lkp)
        check(f"… et {lkp['hors']['cells']} cases inconnues hors zone changées : aucun pixel modifié de plus de 6 niveaux sur 255 (les {lkp['hors']['diff']} autres, à ≤ 6 niveaux, sont du bruit de rastérisation aux jonctions de cases ; une vraie fuite — encre, pic, arbre — change de plusieurs dizaines de niveaux)", lkp['hors']['cells'] > 20 and lkp['hors']['strong'] == 0, lkp)
        lw = run(b, 'ui,atlas', 'eau', lambda pg: {'leak': pg.evaluate(LEAKW)})['leak']
        check(f"eau (mer, rivières, lacs) : cases inconnues muettes — {lw['cells']} cases inconnues changées dont {lw['eau']} cases d’eau retirées / ajoutées : {lw['diff']} pixel modifié (sol et décors neutralisés : on ne mesure que atlWater + atlSea)", lw['eau'] > 10 and lw['diff'] == 0, lw)
        ta = [run(b, m, 'foret-montagne', tap) for m in ('ui', 'ui,atlas')]
        check('toucher sur une case : même résultat (position, temps, cases découvertes) dans les deux rendus, et le joueur bouge', ta[0]['tap'] == ta[1]['tap'] and ta[0]['tap'][:2] != [9, 6], [t['tap'] for t in ta])
        pf = [run(b, m, 'foret-montagne', lambda pg: {'perf': pg.evaluate(PERF)})['perf'] for m in ('ui', 'ui,atlas')]
        print('  · bake() moyen : ancien %.1f ms, atlas %.1f ms ; image (mdraw) : ancien %.2f ms, atlas %.2f ms ; cache %d px (inchangé : %s)  [Chromium de bureau, indicatif]' % (pf[0]['bake'], pf[1]['bake'], pf[0]['frame'], pf[1]['frame'], pf[1]['cache'], pf[0]['cache'] == pf[1]['cache']))
        check('aucun nouveau grand canvas : même taille de cache qu’avant', pf[0]['cache'] == pf[1]['cache'])
        for nom, f in (('village', 'avant-apres-village.jpg'), ('foret-montagne', 'avant-apres-foret-montagne.jpg'), ('brouillard', 'avant-apres-brouillard.jpg'), ('trajet', 'avant-apres-trajet.jpg')): avant_apres(nom, *R[nom], f)
        Image.open(io.BytesIO(R['village'][1]['png'])).convert('RGB').save(OUT / 'iphone-portrait-village.jpg', 'JPEG', quality=88)
        Image.open(io.BytesIO(R['paysage'][1]['png'])).convert('RGB').save(OUT / 'iphone-paysage.jpg', 'JPEG', quality=88)
        hi = run(b, 'ui,atlas', 'village', scale=3); c = crop(hi, 3); c.crop((0, 0, c.width, int(c.height * .8))).save(OUT / 'village-detail.jpg', 'JPEG', quality=90)
        b.close()
finally:
    srv.terminate()
check('aucune erreur JavaScript dans le navigateur (ancien rendu et atlas, portrait et paysage)', not errs, errs[:2])
print(f"\n{'✔' if all(res) else '✘'} {sum(res)} réussi(s), {len(res) - sum(res)} échec(s)  · captures dans {OUT}"); sys.exit(0 if all(res) else 1)
