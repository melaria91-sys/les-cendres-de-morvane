#!/usr/bin/env python3
"""Contrôle des sprites dans un VRAI navigateur (Chromium headless via Playwright) : complète tests/sprites.test.js (jsdom ne décode pas les images).
Vérifie : décodage effectif de chaque PNG embarqué, rendu des sprites dans le canvas de combat et de carte (pixels réellement dessinés, pas l'emoji de repli),
avatars HTML (arrière-plans CSS), les deux classes, plusieurs tailles d'écran de téléphone, et le jeu en un fichier (dist/morvane.html ouvert en file://).
Échelle d'affichage : hauteur VISIBLE (pixels du PNG, pas l'image entière) du héros sur la carte et des unités en combat, pieds posés sur la case dans les deux orientations, vrais taps sur le corps des ennemis.
Écrit des captures dans un dossier (par défaut /tmp/morvane-sprites) pour un contrôle visuel humain : ce script ne juge PAS l'esthétique.
Usage : python3 tests/sprites-check.py [racine] [dossier de captures]      Prérequis : python3 -m pip install playwright ; playwright install chromium   (hors jeu)"""
import sys, pathlib, socket, subprocess, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent).resolve()
OUT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/morvane-sprites'); OUT.mkdir(parents=True, exist_ok=True)
ok = ko = 0
def check(name, cond, detail=''):
    global ok, ko
    if cond: ok += 1; print('  ✔', name)
    else: ko += 1; print('  ✘', name, ('→ ' + str(detail)) if detail else '')

s = socket.socket(); s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
errs, bad_req = [], []

def page(ctx, url, cls):
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text and 'Failed to load resource' not in m.text else None)
    pg.on('requestfailed', lambda r: bad_req.append(r.url) if not any(h in r.url for h in ('fonts.googleapis', 'fonts.gstatic')) else None)
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('**/fonts.gstatic.com/**', lambda r: r.abort())
    pg.goto(url, wait_until='domcontentloaded'); pg.wait_for_timeout(700)
    pg.evaluate(f"csStart('{cls}')"); pg.evaluate("zclose&&zclose()"); pg.wait_for_timeout(400)
    return pg

# preuve que les sprites sont réellement peints : on compare, autour de chaque ennemi, le canvas avec sprites puis avec le repli (images désactivées → emoji / dessin d'origine)
DIFF = """async()=>{const grab=u=>{const[a,c]=pj(u.vx,u.vy),d=CBT.d,w=Math.round(tw*1.2*d),h=Math.round(tw*1.6*d),x=Math.max(0,Math.round((a-tw*.6)*d)),y=Math.max(0,Math.round((c+th*.5-tw*1.5)*d));return cc.getContext('2d').getImageData(x,y,w,h).data};
const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(120);const on=C.en.map(grab);const sv={};for(const id in ARTI){sv[id]=ARTI[id].ok;ARTI[id].ok=0}await wait(300);const off=C.en.map(grab);for(const id in ARTI)ARTI[id].ok=sv[id];await wait(150);
return on.map((a,i)=>{let s=0;const b=off[i];for(let j=0;j<a.length;j+=4)s+=Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2]);return Math.round(s/(a.length/4)/3*10)/10})}"""

# --- échelle d'affichage : mesures sur la SILHOUETTE visible (pixels opaques du PNG décodé par le navigateur), en largeurs de case ---
JS_BB = "const bb=id=>{const im=ARTI[id].im,c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let t=-1,b=-1,l=1e9,r=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>24){if(t<0)t=y;b=y;l=Math.min(l,x);r=Math.max(r,x)}return{t:t/c.height,b:(b+1)/c.height,w:(r+1-l)/c.width,ar:c.width/c.height}};"
MAPSIZE = "()=>{" + JS_BB + "const id=ARTC[P.cls],m=ART[id],B=bb(id);return{mh:m.mh,vis:m.mh*(B.b-B.t)}}"
# héros de la carte dessiné par artMapHero sur un canevas à part (anneau doré neutralisé), dans les deux orientations : pieds attendus en (100, 100 + 0,3 case)
MAPFEET = "()=>{const id=ARTC[P.cls],m=ART[id],k=33,out=[];for(const md of[1,-1]){const c=document.createElement('canvas');c.width=c.height=200;const g=c.getContext('2d');g.ellipse=()=>{};g.stroke=()=>{};ARTS.lvx=vx;ARTS.md=md;artMapHero(g,k,100,100,100,1);const d=g.getImageData(0,0,200,200).data;let bot=-1,top=999;for(let y=0;y<200;y++)for(let x=0;x<200;x++)if(d[(y*200+x)*4+3]>40){bot=y;if(y<top)top=y}let sx=0,n=0;for(let y=Math.round(bot-(bot-top)*.25);y<=bot;y++)for(let x=0;x<200;x++)if(d[(y*200+x)*4+3]>40){sx+=x+.5;n++}out.push({md,bot:bot+1-(100+k*.3),fx:sx/Math.max(1,n)-100,H:k*m.mh})}return out}"
# tailles des unités de combat (en largeurs de case tw) + pieds de chaque unité dessinée par artUnit sur un canevas à part (lueur et flammes neutralisées)
UNITS = "()=>{" + JS_BB + "const out=[];for(const u of [C.pl,...C.en]){const id=artId(u),m=ART[id],K=artK(m),H=tw*.95*(u.s||1)*K*m.h,B=bb(id);out.push({n:u.n,p:!!u.p,bs:!!u.bs,h:H*(B.b-B.t)/tw,w:H*B.ar*B.w/tw})}return out}"
UFEET = "()=>{const out=[];for(const u of C.en.concat([C.pl])){if(u.n=='Corbeau')continue;const c=document.createElement('canvas');c.width=c.height=400;const g=c.getContext('2d');g.fill=()=>{};g.translate(200,300);const sh=u.ht;u.ht=0;const tp=artUnit(g,u,tw*.95*(u.s||1),4000,0);u.ht=sh;const d=g.getImageData(0,0,400,400).data;let bot=-1,top=999;for(let y=0;y<400;y++)for(let x=0;x<400;x++)if(d[(y*400+x)*4+3]>40){bot=y;if(y<top)top=y}let sx=0,n=0;for(let y=Math.round(bot-(bot-top)*.25);y<=bot;y++)for(let x=0;x<400;x++)if(d[(y*400+x)*4+3]>40){sx+=x+.5;n++}out.push({n:u.n,bot:bot+1-300,fx:sx/Math.max(1,n)-200,tp})}return out}"
# disposition fixe, sans décor, pour des taps reproductibles ; puis points de toucher (px de la page) sur le corps de chaque ennemi
TAPSET = "()=>{C.ob.clear();C.oa.clear();[[3,1],[7,1],[5,5]].forEach(([x,y],i)=>{const e=C.en[i];e.x=e.vx=x;e.y=e.vy=y});C.ins=null;dirty=1;return 1}"
TAPPTS = "()=>{const r=cc.getBoundingClientRect();return C.en.map(u=>{const[a,c]=pj(u.vx,u.vy);return[.3,.6].map(f=>[r.left+a,r.top+c+th*.5-u.tp*f])})}"

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        for label, vw, vh, dpr in [('iphone', 390, 844, 3), ('petit', 360, 640, 2)]:
            print(f'\n[{label} {vw}x{vh} @{dpr}x]')
            ctx = b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=dpr, is_mobile=True, has_touch=True)
            for cls in ('g', 'a'):
                pg = page(ctx, f'http://127.0.0.1:{PORT}/index.html?fast', cls)
                st = pg.evaluate("Object.fromEntries(Object.entries(ARTI).map(([k,v])=>[k,[v.ok,v.bad,v.im.naturalWidth]]))")
                check(f'{cls}: les {len(st)} PNG embarqués se décodent (naturalWidth > 0)', len(st) >= 15 and all(v[0] == 1 and v[1] == 0 and v[2] > 0 for v in st.values()), [k for k, v in st.items() if not v[0]])
                css = pg.evaluate("(()=>{const e=document.createElement('i');e.className='sa sa-rat';document.body.appendChild(e);const r=getComputedStyle(e).backgroundImage;e.remove();return r.slice(0,30)})()")
                check(f'{cls}: règles CSS d\'avatar présentes (.sa-rat)', css.startswith('url("data:image/png'), css)
                av = pg.evaluate("[getComputedStyle($('ai')).backgroundImage.slice(0,22),$('ai').className]")
                check(f'{cls}: avatar du HUD = portrait', av[0].startswith('url("data:image/png') and 'sa-portrait_' + cls in av[1], av)
                ms = pg.evaluate(MAPSIZE)
                check(f"{cls}: carte : silhouette visible du héros = {ms['vis']:.3f} case, image {ms['mh']} (cible 0,85 à 0,95, contre environ 1,3 avant)", .85 <= ms['vis'] <= .95 and ms['mh'] <= .95, ms)
                mf = pg.evaluate(MAPFEET)
                check(f"{cls}: carte : pieds du héros posés sur la case dans les deux orientations (écart bas {[round(f['bot'], 1) for f in mf]} px, axe {[round(f['fx'], 1) for f in mf]} px)",
                      all(abs(f['bot']) <= .05 * f['H'] + 1 and abs(f['fx']) <= .08 * f['H'] + 1.5 for f in mf), mf)
                if label == 'iphone' and cls == 'g':
                    # ancrages : la ligne des pieds (ay) et le milieu des pieds (ax) de data/sprites.js collent à la forme réellement dessinée
                    an = pg.evaluate("""()=>Object.fromEntries(Object.keys(ART).map(id=>{const im=ARTI[id].im,c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let bot=0;for(let y=c.height-1;y>=0&&!bot;y--)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){bot=y+1;break}
                        let top=0;for(let y=0;y<c.height&&!top;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){top=y+1;break}
                        let sx=0,n=0;for(let y=Math.round(bot-(bot-top)*.25);y<bot;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){sx+=x+.5;n++}
                        return [id,{bot:bot/c.height,fx:sx/Math.max(1,n)/c.width,ay:ART[id].ay,ax:ART[id].ax}]}))""")
                    vol = {'corbeau'}  # oiseau en vol : ancré aux serres, pas au point le plus bas (bout d'aile)
                    check('ancrages : la ligne des pieds est à moins de 5 % du bas de la forme dessinée', all(0 <= v['bot'] - v['ay'] <= .05 for k, v in an.items() if k not in vol), {k: round(v['bot'] - v['ay'], 3) for k, v in an.items()})
                    check("ancrages : l'axe d'appui (centre du quart inférieur de la forme) est à moins de 8 % de l'ancrage horizontal", all(abs(v['fx'] - v['ax']) <= .08 for k, v in an.items() if k not in vol), {k: round(v['fx'] - v['ax'], 3) for k, v in an.items()})
                if label == 'iphone': pg.screenshot(path=str(OUT / f'explo_{cls}.png'))
                for name, js in [('village', "startCombat('v',{types:[0,1,2]})"), ('champs', "startCombat('c',{types:[0,1,2]})"),
                                 ('donjon', "startCombat('d',{en:[[dgMon('Épouvantail'),8],[dgMon(\"L'Épouvantail des Cendres\"),10],[dgMon('Corbeau'),8]],nm:'t',lb:'c',obn:7})")]:
                    pg.evaluate(js); pg.wait_for_timeout(1900)
                    r = pg.evaluate("({tp:C.en.map(u=>u.tp||0),h:C.pl.tp||0,fd:[C.pl.fd,...C.en.map(u=>u.fd)],chips:document.querySelectorAll('#ctr .sa').length,av:$('chi').className})")
                    check(f'{cls} {name}: héros et ennemis dessinés en sprites (tp > 0), pastilles et avatar en images',
                          r['h'] > 0 and all(t > 0 for t in r['tp']) and r['chips'] == len(r['tp']) and 'sa-portrait_' + cls in r['av'], r)
                    n = pg.evaluate(DIFF)
                    check(f'{cls} {name}: le canvas diffère nettement entre sprites et repli autour de chaque ennemi (écart moyen/pixel : {n})', all(v > 3 for v in n), n)
                    un = pg.evaluate(UNITS); hero = next(u for u in un if u['p']); ens = [u for u in un if not u['p']]
                    check(f"{cls} {name}: héros {hero['h']:.2f} case de haut (avant 1,35 : réduction de 20 à 25 %), aucun ennemi sous 0,35 case (lisible) ni au-delà de 1,5 case de large (boss : 2)",
                          1.345 * .75 - .01 <= hero['h'] <= 1.345 * .8 + .01 and all(u['h'] >= .35 and u['w'] <= (2 if u['bs'] else 1.5) for u in ens), un)
                    boss = [u for u in ens if u['bs']]
                    if boss: check(f"{cls} {name}: le boss reste plus imposant que les autres ({boss[0]['h'] / max(u['h'] for u in un if not u['bs']):.2f} × le plus grand, {boss[0]['h'] / hero['h']:.2f} × le héros, moins de 2)",
                                   boss[0]['h'] >= 1.25 * max(u['h'] for u in un if not u['bs']) and boss[0]['h'] < 2 * hero['h'], un)
                    uf = pg.evaluate(UFEET)
                    check(f"{cls} {name}: pieds de chaque unité sur le point au sol de sa case (bas {[round(f['bot'], 1) for f in uf]} px, axe {[round(f['fx'], 1) for f in uf]} px)",
                          all(abs(f['bot']) <= .05 * f['tp'] + 1 and abs(f['fx']) <= .1 * f['tp'] + 1.5 for f in uf), uf)
                    pg.evaluate(TAPSET); pts = pg.evaluate(TAPPTS); sel = []
                    for i, ps in enumerate(pts):
                        for (x, y) in ps:
                            pg.touchscreen.tap(x, y); pg.wait_for_timeout(80)
                            sel.append(pg.evaluate("C.en.indexOf(C.ins)") == i); pg.evaluate("C.ins=null")
                    check(f'{cls} {name}: vrais taps au bas et au milieu du corps de chaque ennemi ({len(sel)} taps) : toujours le bon ennemi sélectionné', len(sel) >= 6 and all(sel), sel)
                    if label == 'iphone': pg.screenshot(path=str(OUT / f'combat_{name}_{cls}.png'))
                    pg.evaluate("document.getElementById('cb').style.display='none';C=null")
                pg.close()
            ctx.close()
        print('\n[jeu en un seul fichier : dist/morvane.html en file://]')
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        f = ROOT / 'dist' / 'morvane.html'
        if f.exists():
            pg = page(ctx, f.as_uri(), 'a')
            st = pg.evaluate("Object.values(ARTI).every(v=>v.ok==1&&v.im.naturalWidth>0)")
            check('dist/morvane.html : tous les sprites se chargent sans serveur ni fichier annexe', st)
            pg.evaluate("startCombat('v',{types:[0,1,2]})"); pg.wait_for_timeout(1800)
            check('dist/morvane.html : combat dessiné en sprites', pg.evaluate("C.pl.tp>0&&C.en.every(u=>u.tp>0)"))
            pg.screenshot(path=str(OUT / 'dist_combat_a.png'))
        else:
            check('dist/morvane.html présent (python3 tools/bundle.py)', False)
        b.close()
finally:
    srv.terminate()
check('aucune erreur JavaScript ni ressource manquante dans le navigateur', not errs and not bad_req, (errs + bad_req)[:4])
print(f'\n{"✘ %d échec(s) sur %d" % (ko, ok + ko) if ko else "✔ %d contrôles réussis" % ok}   (captures : {OUT})')
sys.exit(1 if ko else 0)
