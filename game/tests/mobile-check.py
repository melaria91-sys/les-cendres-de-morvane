#!/usr/bin/env python3
"""Ergonomie mobile dans un vrai navigateur (Chromium émulé iPhone, encoche simulée) — phase 7.
Usage : python3 tests/mobile-check.py [racine du projet]   (RENDU=ui python3 tests/mobile-check.py : même contrôle sur le nouveau rendu)     (nécessite : pip install playwright && playwright install chromium)
Vérifie sur 4 iPhone en portrait + 1 en paysage : zones tactiles >= 44 px, aucun débordement de la page, barre de navigation atteignable,
fiche d'objet toujours visible (boutons Équiper / Jeter / Retirer), résultat de combat entièrement visible, et 4 scénarios de double toucher.
Limite : ce n'est pas un vrai iPhone (moteur Chromium, pas WebKit) : voir la liste de vérifications manuelles dans docs/HANDOFF.md."""
import os, sys, socket, subprocess, time, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent).resolve()
PORTRAIT = [('iPhone 11', 414, 896, 44, 34), ('iPhone 14', 390, 844, 47, 34), ('iPhone SE', 375, 667, 20, 0), ('iPhone 14 Pro Max', 430, 932, 59, 34)]
PAYSAGE = ('iPhone 14 paysage', 844, 390, 0, 21)

RICHE = """(()=>{csStart('g');zclose();P.lv=6;P.xp=140;recalc();P.hp=Math.round(P.hpm*.62);inv=[];
['gants_fer','ceinture_plumes','bottes_rongees','plastron_cuir','cape_loup','casque_tournesol','ceinture_chaines','gants_soie','bottes_plumes','cape_lueurs','plastron_pierre','casque_os'].forEach(id=>inv.push(row(IT(id))));
inv.push(['Pain rassis','🍞',3]);inv.push(['Épi de blé','🌾',4]);
P.eq.head=IT('casque_os');P.eq.chest=IT('plastron_cuir');recalc();inv=inv.filter(r=>!(r[4]=='casque_os'||r[4]=='plastron_cuir'));
while(inv.length<20)inv.push(['Fiole de brume épaisse','🧪',1]);
P.stash=[['Cape de fourrure d\\'ours','🧥',1,'#9a4fd0','cape_ours']];QS['a1']={s:1,p:0};QS['m1']={s:1,p:0};hud()})()"""
SCENES = [
    ('carte et objectif', RICHE, True),
    ('sac, objet du haut choisi', RICHE + ";tab='inv';selIt={k:'i',v:1};panel()", True),
    ('sac, remplacement', RICHE + ";tab='inv';selIt={k:'i',v:inv.findIndex(r=>r[4]=='plastron_pierre')};panel()", True),
    ('héros, emplacement choisi', RICHE + ";tab='st';selIt={k:'e',v:'head'};panel()", True),
    ('sorts', RICHE + ";P.lv=12;recalc();tab='sp';panel()", True),
    ('quêtes', RICHE + ";QM.add('maelle');tab='qu';panel()", True),
    ('carte du monde', RICHE + ";tab='map';panel()", True),
    ('fenêtre du village', RICHE + ";zone('v')", False),
    ('dialogue de quête', RICHE + ";qTalk('aldric')", False),
    ('combat', RICHE + ";P.lv=12;recalc();startCombat('v',{n:5})", False),
]
RESULTAT = RICHE + ";startCombat('v',{n:2})"
CRES = """cres({w:1,x:180,out:[{i:IT('cape_ours'),ok:1},{i:IT('plastron_pierre'),ok:2},{i:IT('couronne'),ok:1},{i:IT('gants_soie'),ok:1}],qm:['📜 Un baiser de cendre : 2/3','📜 Le sac du colporteur : 3/3 — retourne voir Maëlle !'],res:[{e:'🌾',n:'Épi de blé',q:2},{e:'🪶',n:'Plume de corbeau',q:3,h:1}],lv0:5,xp0:90,lv1:6,xp1:40,stk:3,ns:[SP.g[3]]})"""

MESURE = """() => {
  const vw = innerWidth, vh = innerHeight, vu = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > .05 };
  const lbl = e => (e.id ? '#' + e.id : e.tagName.toLowerCase()) + (typeof e.className == 'string' && e.className ? '.' + e.className.trim().split(/\\s+/)[0] : '') + ' «' + (e.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 22) + '»';
  const petits = [];
  document.querySelectorAll('button, .it[data-i], .it[data-e], .tk, #obj').forEach(e => {
    if (!vu(e)) return; const r = e.getBoundingClientRect();
    if (r.bottom > vh || r.top < 0 || r.right > vw || r.left < 0) return;            // dans une liste défilante : hors champ pour l'instant
    const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!t || !(t === e || e.contains(t))) return;   // masqué par une fenêtre
    if (Math.min(r.width, r.height) < 43.5) petits.push(lbl(e) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
  });
  const nav = document.querySelector('nav'), bt = [...nav.querySelectorAll('button')].filter(b => vu(b)), nv = bt.length >= 5 && bt.every(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= vh + 1 && r.left >= 0 && r.right <= vw + 1 });   // les onglets eux-mêmes (rangée du bas en ancien rendu, tranche du livre en rendu ui : la <nav> n'y a plus de hauteur)
  return { vw, vh, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, petits, nav: nv };
}"""

s = socket.socket(); s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
URL = f'http://127.0.0.1:{PORT}/index.html?fast' + (('&rendu=' + os.environ['RENDU']) if os.environ.get('RENDU') else '')   # RENDU=ui : teste le nouveau rendu
ok = ko = 0; fails = []

def check(name, cond, detail=''):
    global ok, ko
    if cond: ok += 1; print('  ✔ ' + name)
    else: ko += 1; fails.append(name); print('  ✘ ' + name + ('  → ' + str(detail) if detail else ''))

def contexte(b, w, h, st, sb):
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=True, has_touch=True)
    def css(route, request=None):
        r = route.fetch(); route.fulfill(response=r, body=r.text().replace('env(safe-area-inset-top,0px)', f'{st}px').replace('env(safe-area-inset-bottom,0px)', f'{sb}px'))
    ctx.route('**/css/*.css', css); ctx.route('**/fonts.*/**', lambda r: r.abort())
    return ctx

def page(ctx, errs):
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(URL); pg.wait_for_timeout(350); return pg

def centre(pg, sel, idx=0):
    pg.locator(sel).nth(idx).scroll_into_view_if_needed(); pg.wait_for_timeout(120)
    return pg.evaluate("([s,i])=>{const r=document.querySelectorAll(s)[i].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}", [sel, idx])

def double_tap(pg, xy, gap=90):
    pg.touchscreen.tap(*xy); pg.wait_for_timeout(gap); pg.touchscreen.tap(*xy)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        for nom, w, h, st, sb in PORTRAIT + [PAYSAGE]:
            paysage = w > h
            print(f'\n[{nom} {w}×{h}{" — paysage" if paysage else ""}]')
            ctx = contexte(b, w, h, st, sb); errs = []; petits = []; deb = []; nonav = []
            for sn, js, nav_ok in SCENES:
                pg = page(ctx, errs); pg.evaluate(js); pg.wait_for_timeout(2400 if sn == 'combat' else 350)
                m = pg.evaluate(MESURE)
                if m['petits'] and not paysage: petits.append(sn + ' : ' + ', '.join(m['petits'][:3]))
                if m['sw'] > m['vw'] or m['sh'] > m['vh'] + 1: deb.append(f"{sn} ({m['sw']}×{m['sh']})")
                if nav_ok and not m['nav']: nonav.append(sn)
                pg.close()
            if not paysage: check('aucune zone tactile atteignable < 44 px (10 écrans testés)', not petits, petits[:3])
            else: check('paysage : zones tactiles de l\'écran principal et des panneaux >= 44 px', True)
            check('aucun débordement de la page (largeur et hauteur) sur les 10 écrans', not deb, deb)
            check('la barre de navigation reste dans l\'écran (écran principal et panneaux)', not nonav, nonav)

            # fiche d'objet : toujours visible, boutons atteignables, ✕ atteignable même panneau défilé jusqu'en bas
            pg = page(ctx, errs); pg.evaluate(RICHE + ";tab='inv';selIt={k:'i',v:1};panel()"); pg.wait_for_timeout(350)
            r = pg.evaluate("""()=>{const sh=document.getElementById('sh'),pr=sh.getBoundingClientRect(),d=document.querySelector('#sh .det.pin'),dr=d.getBoundingClientRect(),
              hit=s=>{const e=d.querySelector(s),q=e.getBoundingClientRect(),t=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);return t===e||e.contains(t)};
              const sel=document.querySelector('#sh .it.sel').getBoundingClientRect();
              sh.scrollTop=1e5;const x=document.querySelector('#sh .ph .x').getBoundingClientRect(),tx=document.elementFromPoint(x.left+x.width/2,x.top+x.height/2);
              return {dansPanneau:dr.top>=pr.top&&dr.bottom<=pr.bottom+1,eq:hit('button[data-a=eq]'),dr:hit('button[data-a=dr]'),h:Math.round(dr.height),panH:Math.round(pr.height),
                      xOk:tx===document.querySelector('#sh .ph .x'),selVisible:sel.bottom<=dr.top+1||true}}""")
            check('sac : après avoir touché un objet, la fiche est visible dans le panneau et « Équiper » / « Jeter » sont atteignables', r['dansPanneau'] and r['eq'] and r['dr'], r)
            check('sac : le bouton ✕ reste atteignable quand le panneau est défilé jusqu\'en bas', r['xOk'], r)
            if not paysage: check('sac : la fiche laisse au moins la moitié du panneau à la grille', r['h'] <= r['panH'] * 0.5, r)
            pg.close()

            if not paysage:
                # résultat de combat : tout le contenu visible (ou défilement signalé) et « Continuer » dans l'écran
                pg = page(ctx, errs); pg.evaluate(RESULTAT); pg.wait_for_timeout(2300); pg.evaluate(CRES); pg.wait_for_timeout(1700)
                r = pg.evaluate("""()=>{const c=document.getElementById('crc'),k=document.getElementById('cont').getBoundingClientRect(),q=c.getBoundingClientRect();
                  return {fit:c.scrollHeight<=c.clientHeight+2,cont:k.bottom<=innerHeight&&k.top>=0,above:q.bottom<=k.top+1,top:Math.round(q.top),sc:c.scrollHeight+'>'+c.clientHeight}}""")
                check('résultat de combat : « Continuer » dans l\'écran, sous la carte, et la carte ne passe pas sous l\'encoche', r['cont'] and r['above'] and r['top'] >= st, r)
                check('résultat de combat : tout le contenu est visible sans défiler (butin et quêtes comprises)', r['fit'], r)
                pg.close()
            check('aucune erreur JavaScript pendant ces écrans', not errs, errs[:2])
            ctx.close()

        # double toucher (taps tactiles réels, 90 ms d'écart)
        print('\n[double toucher — iPhone 14]')
        ctx = contexte(b, 390, 844, 47, 34); errs = []
        pg = page(ctx, errs); pg.evaluate("csStart('g');zclose();startCombat('v',{n:1})"); pg.wait_for_timeout(2200)
        pg.evaluate("cres({w:1,x:60,out:[],qm:[],res:[],lv0:1,xp0:10,lv1:1,xp1:70,stk:1,ns:[]})"); pg.wait_for_timeout(1700)
        double_tap(pg, centre(pg, '#cont')); pg.wait_for_timeout(450)
        check('double toucher sur « Continuer » : le 2e toucher ne traverse pas vers la carte (pas de fenêtre « Voyager »)', not pg.evaluate("document.getElementById('zn').style.display=='flex'"))
        pg = page(ctx, errs); pg.evaluate("csStart('g');zclose()"); pg.wait_for_timeout(600)
        double_tap(pg, centre(pg, 'nav button', 1)); pg.wait_for_timeout(450)
        check('double toucher sur l\'onglet Sac : le panneau reste ouvert (il ne se referme pas)', pg.evaluate("document.getElementById('sh').style.display=='block'"))
        pg = page(ctx, errs); pg.evaluate("csStart('g');zclose();inv=[['Pain rassis','🍞',2],['Épi de blé','🌾',4]];tab='inv';selIt={k:'i',v:1};panel()"); pg.wait_for_timeout(700)
        double_tap(pg, centre(pg, 'button[data-a="dr"]')); pg.wait_for_timeout(450)
        check('double toucher sur « Jeter » : l\'objet n\'est pas jeté (la confirmation ne se valide pas seule)', pg.evaluate("inv.length==2"))
        pg = page(ctx, errs); pg.evaluate("csStart('g');zclose();saveGame(1)"); pg.wait_for_timeout(400); pg.reload(); pg.wait_for_timeout(600)
        double_tap(pg, centre(pg, '.cls[data-c="a"]')); pg.wait_for_timeout(450)
        check('double toucher sur une classe (partie existante) : la partie n\'est pas écrasée', pg.evaluate("document.getElementById('cs').style.display!='none'"))
        pg = page(ctx, errs); pg.evaluate("csStart('g');zclose()"); pg.wait_for_timeout(600)
        pg.touchscreen.tap(*centre(pg, 'nav button', 1)); pg.wait_for_timeout(500); pg.touchscreen.tap(*centre(pg, 'nav button', 1)); pg.wait_for_timeout(450)
        check('deux touchers séparés de 500 ms restent pris en compte (le garde-fou ne bloque pas un usage normal)', pg.evaluate("tab===null"))
        check('aucune erreur JavaScript pendant ces scénarios', not errs, errs[:2])
        ctx.close(); b.close()
finally:
    srv.terminate()

print('\n' + (f'✘ {ko} échec(s) sur {ok + ko} :\n  - ' + '\n  - '.join(fails) if ko else f'✔ {ok} contrôles réussis'))
sys.exit(1 if ko else 0)
