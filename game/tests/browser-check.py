#!/usr/bin/env python3
"""Contrôles dans un vrai navigateur (Chromium piloté par Playwright) : complète tests/*.js, car jsdom ne dessine rien et n'a pas de tactile.
Optionnel (n'est pas lancé par `npm test`) : pip install playwright && playwright install chromium ; puis  python3 tests/browser-check.py [racine du projet]
Vérifie : lancement depuis index.html (http et file://) et dist/morvane.html ; côte = cases jouables (pixels réellement dessinés) ; brouillard (pixels) ;
toucher (la case visée est la case reçue, partout, y compris sous le cadre #loc) ; anciennes sauvegardes rechargées dans le vrai navigateur ; balayage de rendu sans erreur.
Limites : moteur Chromium, canvas logiciel, écran émulé 390×844 à ×2 — ce N'EST PAS un essai sur iPhone (Safari/WebKit, GPU, vrai doigt). Code de sortie 1 si un contrôle échoue."""
import sys, json, glob, random, socket, subprocess, time, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent).resolve()
ok = ko = 0
fails = []
def check(name, cond, detail=''):
    global ok, ko
    if cond: ok += 1; print('  ✔ ' + name)
    else: ko += 1; fails.append(name); print('  ✘ ' + name + ('  → ' + str(detail)[:500] if detail != '' else ''))

s = socket.socket(); s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
BASE = f'http://127.0.0.1:{PORT}'
print('Racine testée :', ROOT)

def mkpage(ctx, errs, init=None):
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror : ' + str(e)))
    pg.on('console', lambda m: errs.append('console : ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('**/fonts.gstatic.com/**', lambda r: r.abort())   # police en ligne : hors-ligne dans ce test
    if init: pg.add_init_script(init)
    return pg

def start(pg, url, cls='g'):
    pg.goto(url, wait_until='domcontentloaded'); pg.wait_for_timeout(500)
    pg.evaluate(f"csStart('{cls}')"); pg.evaluate("zclose&&zclose()"); pg.wait_for_timeout(400)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)

        print('\n[1] Lancement du jeu depuis index.html (http, file://) et depuis dist/morvane.html')
        for label, url in [('index.html via http', BASE + '/index.html?fast'), ('index.html ouvert en file://', (ROOT / 'index.html').as_uri() + '?fast'), ('dist/morvane.html (fichier unique)', BASE + '/dist/morvane.html?fast')]:
            if 'dist' in url and not (ROOT / 'dist' / 'morvane.html').exists():
                check(label + ' : fichier absent (lancer python3 tools/bundle.py)', False); continue
            errs = []; pg = mkpage(ctx, errs)
            pg.goto(url, wait_until='domcontentloaded'); pg.wait_for_timeout(500)
            cs = pg.evaluate("(()=>{const e=document.getElementById('cs');return !!e&&getComputedStyle(e).display!=='none'})()")
            pg.evaluate("csStart('g')"); pg.evaluate("zclose&&zclose()"); pg.wait_for_timeout(500)
            st = pg.evaluate("(()=>{const c=document.getElementById('cv'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let mx=0;for(let i=0;i<d.length;i+=64)mx=Math.max(mx,(d[i]+d[i+1]+d[i+2])/3);return {mx,w:c.width,ready:typeof mdraw==='function'&&!!P}})()")
            check(label + ' : choix de classe affiché, partie lancée, carte dessinée, aucune erreur JS', cs and st['ready'] and st['mx'] > 60 and not errs, errs[:2] or st)
            pg.close()

        print('\n[2] Côte = cases jouables (pixels réellement dessinés par le moteur de rendu)')
        errs = []; pg = mkpage(ctx, errs); start(pg, BASE + '/index.html?fast')
        r = pg.evaluate("""()=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)seen.add(x+','+y);bSize=-1;dirty=1;
 const k=sz/V,d=dd(),W=Math.ceil((N+2*SEA_M)*k*d),c=document.createElement('canvas');c.width=c.height=W;const z=c.getContext('2d'),keep=cx;cx=z;z.setTransform(d,0,0,d,SEA_M*k*d,SEA_M*k*d);drawSea(k);cx=keep;
 const A=z.getImageData(0,0,W,W).data,at=(x,y)=>A[(Math.round((y+SEA_M)*k*d)*W+Math.round((x+SEA_M)*k*d))*4+3],bad=[];let sea=0,land=0;
 for(let y=-SEA_M;y<N+SEA_M;y++)for(let x=-SEA_M;x<N+SEA_M;x++){const inside=x>=0&&y>=0&&x<N&&y<N,a=at(x+.5,y+.5);if(inside){land++;if(a>0)bad.push('terre peinte en mer '+x+','+y)}else{sea++;if(a<250)bad.push('mer non peinte '+x+','+y+' (opacité '+a+')')}}
 return {bad:bad.slice(0,5),n:bad.length,sea,land}}""")
        check(f"le centre des {r['land']} cases de l'île n'est jamais recouvert par la mer", not any('terre' in m for m in r['bad']), r['bad'])
        check(f"le centre des {r['sea']} cases de mer de la marge est bien recouvert par la mer", not any('mer non' in m for m in r['bad']), r['bad'])
        pg.close()

        print('\n[3] Brouillard de guerre : les zones inconnues restent noires (terre et mer)')
        js = """(wp)=>{const k=sz/V,out={nd:0,darkBad:[],nl:0,lightBad:[],seaShown:0};
 const lum=(X,Y)=>{const d=dd(),r=4,D=document.getElementById('cv').getContext('2d').getImageData(Math.round(X*d)-r,Math.round(Y*d)-r,2*r+1,2*r+1).data,a=[];for(let i=0;i<D.length;i+=4)a.push((D[i]+D[i+1]+D[i+2])/3);a.sort((p,q)=>p-q);return a[a.length>>1]};
 const sn=(x,y)=>seen.has(clampI(x)+','+clampI(y)),near=(x,y,r)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(sn(x+i,y+j))return true;return false};
 if(wp){seen.clear();for(const[x,y]of wp.cells)for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const a=x+i,b=y+j;if(a>=0&&b>=0&&a<N&&b<N&&Math.hypot(i,j)<=2.3)seen.add(a+','+b)}px=wp.p[0];py=wp.p[1];vx=px;vy=py;bSize=-1;dirty=1}
 for(let i=0;i<4;i++)mdraw(1000+i*16);
 for(let y=Math.floor(camy);y<camy+V;y++)for(let x=Math.floor(camx);x<camx+V;x++){const X=(x-camx+.5)*k,Y=(y-camy+.5)*k;if(X<8||Y<8||X>sz-8||Y>sz-8)continue;const inside=x>=0&&y>=0&&x<N&&y<N;
  if(!near(x,y,2)){out.nd++;const l=lum(X,Y);if(l>18)out.darkBad.push([x,y,Math.round(l)])}
  else if(inside&&sn(x,y)&&Math.hypot(x-px,y-py)<=2.5){out.nl++;const l=lum(X,Y);if(l<25)out.lightBad.push([x,y,Math.round(l)])}
  if(!inside&&near(x,y,0)&&Math.hypot(clampI(x)-px,clampI(y)-py)<=3){if(lum(X,Y)>14)out.seaShown++}}
 return out}"""
        errs = []; pg = mkpage(ctx, errs); start(pg, BASE + '/index.html?fast')
        pg.evaluate("()=>{seen.clear();px=START[0];py=START[1];vx=px;vy=py;reveal();bSize=-1;dirty=1}")
        r1 = pg.evaluate(js, None)
        check(f"au départ : les {r1['nd']} cases inconnues visibles à l'écran (dont la marge de mer) sont noires", r1['nd'] > 20 and not r1['darkBad'], r1['darkBad'][:4])
        check(f"au départ : les {r1['nl']} cases connues autour du joueur sont bien visibles", r1['nl'] > 5 and not r1['lightBad'], r1['lightBad'][:4])
        r2 = pg.evaluate(js, {'cells': [[1, 6], [1, 9]], 'p': [1, 7]})
        check(f"près de la côte ouest : {r2['nd']} cases inconnues noires (la mer ne se montre pas au-delà du rivage découvert)", r2['nd'] > 20 and not r2['darkBad'], r2['darkBad'][:4])
        check(f"près de la côte ouest : la mer est visible le long du rivage découvert ({r2['seaShown']} cases de mer éclairées)", r2['seaShown'] >= 3, r2['seaShown'])
        check('aucune erreur JS pendant ces rendus', not errs, errs[:2])
        pg.close()

        print('\n[4] Toucher : la case visée est la case reçue (écran émulé 390×844, pas un vrai doigt)')
        errs = []; pg = mkpage(ctx, errs); start(pg, BASE + '/index.html?fast')
        pg.evaluate("window.__taps=[];window.askTravel=(x,y)=>{window.__taps.push([x,y])}")
        random.seed(7)
        spots = [(3, 3), (0, 0), (31, 0), (0, 31), (31, 31), (16, 0), (0, 16), (31, 16), (16, 31), (1, 6), (30, 13), (5, 30)] + [(random.randrange(32), random.randrange(32)) for _ in range(28)]
        bad = []; total = 0
        for (x, y) in spots:
            pg.evaluate(f"px={x};py={y};vx={x};vy={y};trav=null;mdraw(2000)")
            cam = pg.evaluate("[camx,camy,sz]"); bx = pg.locator('#cv').bounding_box(); k = cam[2] / 11
            for _ in range(4):
                cx_ = random.randrange(int(cam[0] // 1), int(cam[0] // 1) + 11); cy_ = random.randrange(int(cam[1] // 1), int(cam[1] // 1) + 11)
                X = bx['x'] + (cx_ + .5 - cam[0]) * k; Y = bx['y'] + (cy_ + .5 - cam[1]) * k
                if not (bx['x'] + 4 < X < bx['x'] + cam[2] - 4 and bx['y'] + 4 < Y < bx['y'] + cam[2] - 4): continue
                pg.touchscreen.tap(X, Y); got = pg.evaluate("window.__taps.pop()"); total += 1
                if got != [cx_, cy_]: bad.append(f'visé {cx_},{cy_} reçu {got} (joueur en {x},{y})')
        check(f'{total} appuis répartis sur {len(spots)} positions (coins, bords, centre, mer comprise) : la case reçue est la case visée', total > 100 and not bad, bad[:3])
        pg.evaluate("px=3;py=3;vx=3;vy=3;mdraw(2000)"); lb = pg.locator('#loc').bounding_box(); bx = pg.locator('#cv').bounding_box(); cam = pg.evaluate("[camx,camy,sz]")
        X = lb['x'] + lb['width'] / 2; Y = lb['y'] + lb['height'] / 2; pg.touchscreen.tap(X, Y); got = pg.evaluate("window.__taps.pop()")
        exp = [int((cam[0] + (X - bx['x']) / (cam[2] / 11)) // 1), int((cam[1] + (Y - bx['y']) / (cam[2] / 11)) // 1)]
        check('le cadre #loc laisse passer le toucher (la case dessous est bien reçue)', got == exp, f'attendu {exp} reçu {got}')
        check('aucune erreur JS pendant les appuis', not errs, errs[:2])
        pg.close()

        print('\n[5] Anciennes sauvegardes rechargées dans le vrai navigateur')
        files = sorted(glob.glob(str(ROOT / 'tests' / 'fixtures' / '*.json'))); bad = []
        for f in files:
            errs = []; txt = pathlib.Path(f).read_text(encoding='utf8')
            pg = mkpage(ctx, errs, init='localStorage.setItem("morvane_save_v2",' + json.dumps(txt) + ')')
            pg.goto(BASE + '/index.html?fast', wait_until='domcontentloaded'); pg.wait_for_timeout(500)
            r = pg.evaluate("(()=>{try{loadGame();for(let i=0;i<4;i++)mdraw(1000+i*16);bakeW();return {ok:!!P&&pass(px,py)&&seen.size>0,pos:[px,py],lv:P.lv}}catch(e){return {err:e.message}}})()")
            if errs or 'err' in r or not r['ok']: bad.append(pathlib.Path(f).name + ' : ' + str(r) + ' ' + str(errs[:1]))
            pg.close()
        check(f'les {len(files)} sauvegardes de test se rechargent, la position est valide et la carte se dessine', len(files) > 0 and not bad, bad)

        print('\n[6] Balayage de rendu : bords, coins et positions aléatoires, monde entier découvert puis partiellement')
        errs = []; pg = mkpage(ctx, errs); start(pg, BASE + '/index.html?fast')
        r = pg.evaluate("""()=>{const out={n:0,err:[],max:0,sum:0};const cells=[];for(let i=0;i<N;i++)cells.push([i,0],[i,N-1],[0,i],[N-1,i]);let s=99;const R=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff;for(let i=0;i<120;i++)cells.push([Math.floor(R()*N),Math.floor(R()*N)]);
 for(const mode of ['entier','partiel']){seen.clear();for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(mode=='entier'||R()<.45)seen.add(x+','+y);bSize=-1;dirty=1;
  for(const[x,y]of cells){try{px=x;py=y;vx=x+.3;vy=y-.2;const t=performance.now();mdraw(5000+out.n*16);mdraw(5008+out.n*16);const d=performance.now()-t;out.max=Math.max(out.max,d);out.sum+=d;out.n++}catch(e){out.err.push(mode+' '+x+','+y+' : '+e.message)}}}
 try{bakeW();for(const t of ['map']){tab=t;panel()}}catch(e){out.err.push('carte du monde : '+e.message)}
 return out}""")
        check(f"{r['n']} positions dessinées (2 images chacune, bords et coins compris) sans aucune erreur", r['n'] >= 480 and not r['err'] and not errs, (r['err'] + errs)[:3])
        print(f"    (indicatif, Chromium logiciel : {r['sum'] / max(1, r['n']) / 2:.1f} ms par image en moyenne, pire cas {r['max'] / 2:.1f} ms)")
        pg.close()
        b.close()
finally:
    srv.terminate()

print(f"\n{'✘' if ko else '✔'} {ok} réussi(s), {ko} échec(s)")
if ko:
    print('Échecs :\n - ' + '\n - '.join(fails)); sys.exit(1)
