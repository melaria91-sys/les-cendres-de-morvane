#!/usr/bin/env python3
"""Contrôle navigateur de la généralisation de l'Atlas à toute la carte (phase 3.3) — Chromium, iPhone 11 émulé (pas un vrai iPhone), hors npm test, ≈ 90 s.
Usage : python3 tests/atlas33-check.py            (n'écrit rien dans le dépôt)
Couvre : régions et biomes, villages, lieux et ponts, couture de l'ancien pilote, frontières terre / eau, brouillard (cache ET image à l'écran), rotation, rechargement,
performances d'un déplacement (CPU ralenti ×4), ancien rendu (#rendu-ancien) inchangé. Complète tests/atlas-check.py (fuite du terrain inconnu, masque du brouillard).
Nécessite : pip install playwright && playwright install chromium."""
import sys, ast, socket, subprocess, time, pathlib, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
RICHE = next(ast.literal_eval(n.value) for n in ast.parse((ROOT / 'tests' / 'mobile-check.py').read_text(encoding='utf-8')).body
             if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'RICHE')
s = socket.socket(); s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
res, errs = [], []
def check(n, c, d=''):
    res.append(bool(c)); print(('  ✔ ' if c else '  ✘ ') + n + ('' if c else '  → ' + str(d)))
def page(b, url='?fast&rendu=ui,atlas', w=414, h=896, scale=2):
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale, is_mobile=True, has_touch=True)
    ctx.route('**/fonts.*/**', lambda r: r.abort())
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(f'http://127.0.0.1:{PORT}/index.html{url}'); pg.wait_for_timeout(350)
    pg.evaluate(RICHE); pg.wait_for_timeout(500); return ctx, pg
ALL = "seen.clear();for(let y=0;y<N;y++)for(let x=0;x<N;x++)seen.add(x+','+y);px=9;py=6;vx=9;vy=6;bake();"
HASH = "(()=>{const a=oc.getContext('2d').getImageData(0,0,oc.width,oc.height).data;let h=0;for(let i=0;i<a.length;i++)h=(Math.imul(h,31)+a[i])|0;return h})()"
# mesures par case sur le cache (pixels de l'appareil) : part de pixels « froids » (eau) et écart-type de luminance au centre de la case
CELLS = """(()=>{const k=sz/V,d=dd(),kd=k*d,M=SEA_M,W=oc.width,im=oc.getContext('2d').getImageData(0,0,W,W).data,out=[];
for(let y=0;y<N;y++)for(let x=0;x<N;x++){const x0=Math.round((M+x+.25)*kd),x1=Math.round((M+x+.75)*kd),y0=Math.round((M+y+.25)*kd),y1=Math.round((M+y+.75)*kd);let n=0,cool=0,red=0,s=0,s2=0,q=0;
 for(let Y=y0;Y<y1;Y+=2)for(let X=x0;X<x1;X+=2){const i=(Y*W+X)*4,R=im[i],G=im[i+1],B=im[i+2],L=.3*R+.59*G+.11*B;n++;if(R-B<=8)cool++;s+=L;s2+=L*L}   /* eau : gris-vert à gris-bleu (R − B ≤ 8) ; la terre est chaude (champs 60, forêts ≥ 26, montagnes 45) */
 for(let Y=Math.round((M+y)*kd);Y<Math.round((M+y+1)*kd);Y+=2)for(let X=Math.round((M+x)*kd);X<Math.round((M+x+1)*kd);X+=2){const i=(Y*W+X)*4;q++;if(im[i]>im[i+1]+35&&im[i]>im[i+2]+35)red++}
 const m=s/n;out.push([x,y,bio(x,y),REG[y][x],cool/n,Math.sqrt(Math.max(0,s2/n-m*m)),BR.has(x+','+y)?1:0,red/q])}
return JSON.stringify(out)})()"""
# saut de luminance entre deux pixels voisins, le long d'une ligne de frontière (x entier = bord de case) ou de milieu (x + .5), pour des paires de cases de même biome
GRID = """(()=>{const k=sz/V,d=dd(),kd=k*d,M=SEA_M,W=oc.width,im=oc.getContext('2d').getImageData(0,0,W,W).data,L=(X,Y)=>{const i=(Y*W+X)*4;return .3*im[i]+.59*im[i+1]+.11*im[i+2]},R={};
const col=(x,y,fx)=>{const X=Math.round((M+x+fx)*kd);let s=0,n=0;for(let Y=Math.round((M+y+.15)*kd);Y<Math.round((M+y+.85)*kd);Y+=2){s+=Math.abs(L(X,Y)-L(X-1,Y));n++}return s/n},
row=(x,y,fy)=>{const Y=Math.round((M+y+fy)*kd);let s=0,n=0;for(let X=Math.round((M+x+.15)*kd);X<Math.round((M+x+.85)*kd);X+=2){s+=Math.abs(L(X,Y)-L(X,Y-1));n++}return s/n};
for(let y=0;y<N-1;y++)for(let x=0;x<N-1;x++){const b=bio(x,y);if(bio(x+1,y)===b&&b!=='v'&&!BR.has(x+','+y)&&!BR.has((x+1)+','+y)){(R[b]=R[b]||{e:[],m:[]}).e.push(col(x+1,y,0));R[b].m.push(col(x,y,.5))}
 if(bio(x,y+1)===b&&b!=='v'&&!BR.has(x+','+y)&&!BR.has(x+','+(y+1))){(R[b]=R[b]||{e:[],m:[]}).e.push(row(x,y+1,0));R[b].m.push(row(x,y,.5))}}
const mean=a=>a.reduce((p,q)=>p+q,0)/a.length,O={};for(const b in R)O[b]={n:R[b].e.length,bord:mean(R[b].e),milieu:mean(R[b].m)};
// ancienne frontière du pilote : colonne x = 16, ligne y = 13, sur les paires terre-terre (hors eau)
const fr=(f,g)=>{const a=[];f(a);return a.length?mean(a):0};O.vert16=fr(a=>{for(let y=0;y<=12;y++)if(bio(15,y)!=='w'&&bio(16,y)!=='w')a.push(col(16,y,0))});O.vert16ref=fr(a=>{for(let y=0;y<=12;y++)if(bio(15,y)!=='w'&&bio(16,y)!=='w')a.push((col(15,y,.5)+col(16,y,.5))/2)});
O.hor13=fr(a=>{for(let x=0;x<=15;x++)if(bio(x,12)!=='w'&&bio(x,13)!=='w')a.push(row(x,13,0))});O.hor13ref=fr(a=>{for(let x=0;x<=15;x++)if(bio(x,12)!=='w'&&bio(x,13)!=='w')a.push((row(x,12,.5)+row(x,13,.5))/2)});
return JSON.stringify(O)})()"""
SITES = """(()=>{const k=sz/V,d=dd(),kd=k*d,M=SEA_M,W=oc.width,get=()=>oc.getContext('2d').getImageData(0,0,W,W).data,A=get(),o1=atlSite,o2=atlBridge;atlSite=()=>{};atlBridge=()=>{};bake();const B=get();atlSite=o1;atlBridge=o2;bake();
const cnt=(x0,y0,x1,y1)=>{let n=0;for(let Y=Math.round((M+y0)*kd);Y<Math.round((M+y1)*kd);Y++)for(let X=Math.round((M+x0)*kd);X<Math.round((M+x1)*kd);X++){const i=(Y*W+X)*4;if(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2])>24)n++}return n},O={};
poi.forEach((t,key)=>{const[x,y]=key.split(',').map(Number);(O[t]=O[t]||[]).push(cnt(x,y,x+1,y+1))});O.pont=[...BR].map(key=>{const[x,y]=key.split(',').map(Number);return cnt(x-.2,y-.2,x+1.2,y+1.2)});return JSON.stringify(O)})()"""
CLIP = """(()=>{const bad={},tot={};for(const[key,e] of atlSp){const t=key[0]=='P'?'pics':key[0]=='1'?'arbres morts':key[1]=='p'?'conifères':'feuillus';tot[t]=(tot[t]||0)+1;
 const a=e.S.z.getImageData(e.x,e.y,e.w,e.h).data,W=e.w,H=e.h;let m=0;for(let X=0;X<W;X++)m=Math.max(m,a[X*4+3],a[((H-1)*W+X)*4+3]);for(let Y=0;Y<H;Y++)m=Math.max(m,a[Y*W*4+3],a[(Y*W+W-1)*4+3]);if(m>3)bad[t]=(bad[t]||0)+1}
return JSON.stringify({tot,bad,feuilles:atlSS.length})})()"""
SCREEN = "(()=>{mdraw(5000);const a=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let h=0;for(let i=0;i<a.length;i++)h=(Math.imul(h,31)+a[i])|0;return h})()"
ROT = "(()=>{const rot={c:'f',f:'m',m:'c'},sv=map.map(r=>r.slice());let c=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!seen.has(x+','+y)&&rot[map[y][x]]){map[y][x]=rot[map[y][x]];c++}return c})()"
UNROT = "(()=>{const rot={f:'c',m:'f',c:'m'};for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!seen.has(x+','+y)&&rot[map[y][x]])map[y][x]=rot[map[y][x]]})()"
MOVE = """(()=>{const T=[];for(let i=0;i<24;i++){const x=Math.min(N-1,3+i),y=Math.min(N-1,3+Math.floor(i/3));px=x;py=y;vx=x;vy=y;revealAt(x,y,3);const a=performance.now();mdraw(5000+i*16);cv.getContext('2d').getImageData(0,0,1,1);oc.getContext('2d').getImageData(0,0,1,1);T.push(performance.now()-a)}
return JSON.stringify({T,seen:seen.size,sprites:typeof atlSp==='undefined'?0:atlSp.size})})()"""
def stats(rows, f):
    v = [f(r) for r in rows]; return sum(v) / len(v) if v else 0
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        ctx, pg = page(b); pg.evaluate(ALL)
        cells = json.loads(pg.evaluate(CELLS))
        # 1. régions et biomes : chaque région est dessinée, avec du relief (aucun aplat uniforme)
        cat = {}
        for x, y, bi, rg, cool, sd, br, red in cells: cat.setdefault(bi if bi in 'cvw' else f'{bi}{rg}', []).append((cool, sd, br, red))
        noms = {'c': 'champs', 'v': 'village', 'w': 'eau', 'f1': 'Bois des Murmures', 'f2': 'Forêt de Morvane', 'f3': 'Forêt des Corbeaux', 'f4': 'Bois des Loups', 'm5': 'Pics de Cendre', 'm6': 'Crocs du Nord', 'm7': 'Mont Désolé'}
        sdm = {k: stats(v, lambda r: r[1]) for k, v in cat.items()}
        print('  · écart-type de luminance au centre des cases :', ', '.join(f'{noms[k]} {sdm[k]:.1f}' for k in noms))
        check('toutes les régions dessinées (10 : champs, village, eau, 4 forêts, 3 massifs) avec du relief : aucun aplat uniforme (écart-type de luminance ≥ 2,5 au centre des cases)', len(cat) == 10 and all(v >= 2.5 for v in sdm.values()), sdm)
        # 2. terre / eau : chaque case est dessinée comme le terrain l'indique
        eau = [r for r in cat['w'] if not r[2]]; terre = [r for k, v in cat.items() if k != 'w' for r in v]
        e_ok = sum(1 for r in eau if r[0] > .5) / len(eau); t_ok = sum(1 for r in terre if r[0] < .02) / len(terre)
        check(f'frontières terre / eau : {100*e_ok:.0f} % des {len(eau)} cases d’eau (ponts exclus) sont gris-bleu au centre (les autres : cimes de la rive qui les surplombent), {100*t_ok:.1f} % des {len(terre)} cases de terre ne contiennent aucun pixel d’eau (hors neige bleutée des Crocs et mares des clairières)', e_ok >= .9 and t_ok >= .98, (e_ok, t_ok))
        # 3. villages : des toitures dans (presque) toutes les cases village
        vil = cat['v']; avec = sum(1 for r in vil if r[3] > .02)
        check(f'villages : des toitures rouges / brunes visibles dans {avec} cases village sur {len(vil)}', avec >= .7 * len(vil), avec)
        # 4. lieux et ponts : chaque type de lieu et chaque pont change des pixels quand on retire son décor
        st = json.loads(pg.evaluate(SITES)); manq = [t for t, v in st.items() if max(v) < 40]
        check(f'lieux : les {len(st) - 1} types de lieux et les {len(st["pont"])} ponts sont dessinés (décor retiré → des pixels changent dans la case) — {"tous" if not manq else "manquants : " + str(manq)}', not manq and len(st) - 1 == 14 and len(st['pont']) == 2, {t: max(v) for t, v in st.items()})
        cl = json.loads(pg.evaluate(CLIP)); n_spr = sum(cl['tot'].values())
        check(f"sprites : aucun des {n_spr} sprites (pics, conifères, feuillus, arbres morts) n'est rogné — la bordure d'un pixel de chaque sprite est transparente ; mémoire {cl['feuilles']} feuilles de 1024² ≈ {cl['feuilles'] * 4.2:.0f} Mo à carte entièrement découverte", not cl['bad'] and n_spr > 600 and cl['feuilles'] <= 16, cl)
        # 5. couture : aucune trace de l'ancienne zone pilote, aucun quadrillage visible sur le sol, les forêts, les montagnes
        g = json.loads(pg.evaluate(GRID))
        rt = {k: g[k]['bord'] / max(.01, g[k]['milieu']) for k in 'cfmw' if k in g}
        LB = {'c': 'champs', 'f': 'forêts', 'm': 'montagnes', 'w': 'eau'}
        print('  · saut de luminance bord de case / milieu de case :', ', '.join(f'{LB[k]} {v:.2f} ({g[k]["n"]} paires)' for k, v in rt.items()), f'| ancienne frontière x=16 : {g["vert16"]:.2f} contre {g["vert16ref"]:.2f} alentour, y=13 : {g["hor13"]:.2f} contre {g["hor13ref"]:.2f}')
        check('aucun quadrillage : le saut de luminance au bord des cases n’excède jamais 1,35 × celui du milieu des cases (champs, forêts, montagnes, eau)', all(v <= 1.35 for v in rt.values()), rt)
        check('l’ancienne frontière du pilote (colonne x = 16, ligne y = 13) ne se distingue plus : saut ≤ 1,3 × celui des lignes voisines', g['vert16'] <= 1.3 * g['vert16ref'] + .3 and g['hor13'] <= 1.3 * g['hor13ref'] + .3, g)
        ctx.close()
        # 6. brouillard à l'écran : changer le terrain inconnu ne change aucun pixel de l'image (canvas visible), à plusieurs positions
        ctx, pg = page(b); H = []
        for rv, (cx_, cy_) in (("seen.clear();revealAt(3,3,6);revealAt(8,8,4);", (6, 6)), ("seen.clear();revealAt(20,9,5);revealAt(24,22,4);", (22, 10)), ("seen.clear();revealAt(5,26,4);revealAt(14,18,3);", (9, 22))):
            pg.evaluate(rv + f"px={cx_};py={cy_};vx={cx_};vy={cy_};bake();"); h0 = pg.evaluate(SCREEN); c = pg.evaluate(ROT); pg.evaluate('bake()'); h1 = pg.evaluate(SCREEN); pg.evaluate(UNROT); H.append((c, h0 == h1))
        check(f'brouillard : à trois endroits de la carte (nord-ouest, est, sud-ouest), {sum(c for c, _ in H)} cases inconnues changées ne modifient aucun pixel de l’image visible', all(c > 100 and ok for c, ok in H), H)
        ctx.close()
        # 7. rotation et rechargement : mêmes pixels
        ctx, pg = page(b); pg.evaluate(ALL); h_a = pg.evaluate(HASH); w0 = pg.evaluate('oc.width')
        pg.set_viewport_size({'width': 896, 'height': 414}); pg.wait_for_timeout(700); pg.evaluate('bake()'); w1 = pg.evaluate('oc.width'); h_l = pg.evaluate(HASH)
        pg.set_viewport_size({'width': 414, 'height': 896}); pg.wait_for_timeout(700); pg.evaluate('bake()'); h_b = pg.evaluate(HASH)
        check(f'rotation : portrait → paysage ({w0} → {w1} px de cache) → portrait redonne exactement les mêmes pixels (décors déterministes, sprites recréés à l’identique)', h_a == h_b and (h_l != h_a or w0 == w1), (h_a, h_l, h_b))
        pg.evaluate('atlSp.clear();atlSS=[];atlSq=0;bake()'); h_c = pg.evaluate(HASH)
        check('sprites : cache vidé puis recréé → mêmes pixels (aucune dépendance à l’ordre de création)', h_a == h_c, (h_a, h_c))
        ctx.close(); ctx2, pg2 = page(b); pg2.evaluate(ALL); h_d = pg2.evaluate(HASH)
        check('rechargement : nouvelle page, même état → mêmes pixels du cache, au pixel près', h_a == h_d, (h_a, h_d)); ctx2.close()
        # 8. compatibilité : ancien rendu inchangé et sélecteurs d'adresse
        r = {}
        for nom, url in (('défaut', '?fast'), ('ancien', '?fast&rendu=ancien'), ('hash ancien', '?fast#rendu-ancien'), ('hash atlas', '?fast#rendu-ui-atlas')):
            ctx, pg = page(b, url); pg.evaluate(ALL); r[nom] = pg.evaluate("[atlOn(),atlSp.size,atlSS.length]"); ctx.close()
        check('compatibilité : par défaut, ?rendu=ancien et #rendu-ancien → atlas éteint, aucun sprite, ancien dessin ; #rendu-ui-atlas → atlas allumé', all(r[k][0] is False and r[k][1] == 0 and r[k][2] == 0 for k in ('défaut', 'ancien', 'hash ancien')) and r['hash atlas'][0] is True and r['hash atlas'][1] > 200, r)
        # 9. performances : 24 pas de déplacement avec découverte, CPU ralenti ×4 (≈ iPhone 11), ancien rendu et atlas
        P = {}
        for nom, url in (('ancien', '?fast&rendu=ui'), ('atlas', '?fast&rendu=ui,atlas')):
            ctx, pg = page(b, url); pg.evaluate("seen.clear();revealAt(3,3,4);"); pg.evaluate('bake()')
            cdp = ctx.new_cdp_session(pg); cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4}); P[nom] = json.loads(pg.evaluate(MOVE)); ctx.close()
        m = {k: (sum(v['T']) / len(v['T']), sorted(v['T'])[int(len(v['T']) * .9)], max(v['T'])) for k, v in P.items()}
        print('  · 24 pas, CPU ×4 : ancien moy. %.0f / p90 %.0f / max %.0f ms ; atlas moy. %.0f / p90 %.0f / max %.0f ms (%d sprites)  [Chromium de bureau, indicatif]' % (*m['ancien'], *m['atlas'], P['atlas']['sprites']))
        check('performances : même nombre de cases découvertes dans les deux rendus, aucun pas de déplacement au-delà de 1,5 s, moyenne sous 600 ms (CPU ×4)', P['ancien']['seen'] == P['atlas']['seen'] and m['atlas'][2] < 1500 and m['atlas'][0] < 600, m)
        b.close()
finally:
    srv.terminate()
check('aucune erreur JavaScript dans le navigateur', not errs, errs[:2])
print(f"\n{'✔' if all(res) else '✘'} {sum(res)} réussi(s), {len(res) - sum(res)} échec(s)"); sys.exit(0 if all(res) else 1)
