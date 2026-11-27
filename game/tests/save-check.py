#!/usr/bin/env python3
"""Sauvegardes dans un vrai navigateur (Chromium émulé iPhone) — phase corrective A.
Usage : python3 tests/save-check.py [racine du projet] [--shots dossier]     (nécessite : pip install playwright && playwright install chromium)
Ici le stockage est le VRAI localStorage de Chromium : « fermer puis rouvrir » = vrai rechargement de page ou vraie navigation hors du jeu (qui déclenche les vrais événements
pagehide / visibilitychange), deux onglets du même contexte partagent le même stockage, une panne de stockage est injectée avant le chargement du jeu, et le voyage se joue en temps réel
(?fast=6 : 6 s par case). Vérifie aussi la mise en page du bandeau d'alerte et de l'écran de départ (>= 44 px, aucun débordement) sur iPhone 14 et SE.
Limite : ce n'est pas un vrai iPhone (moteur Chromium, pas WebKit) : voir la procédure manuelle dans docs/HANDOFF.md."""
import sys, socket, subprocess, time, pathlib, json
from playwright.sync_api import sync_playwright

args = [a for a in sys.argv[1:]]
SHOTS = None
if '--shots' in args:
    i = args.index('--shots'); SHOTS = pathlib.Path(args[i + 1]); SHOTS.mkdir(parents=True, exist_ok=True); del args[i:i + 2]
ROOT = pathlib.Path(args[0] if args else pathlib.Path(__file__).resolve().parent.parent).resolve()
s = socket.socket(); s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
URL = f'http://127.0.0.1:{PORT}/index.html'
ok = ko = 0; fails = []

def check(name, cond, detail=''):
    global ok, ko
    if cond: ok += 1; print('  ✔ ' + name)
    else: ko += 1; fails.append(name); print('  ✘ ' + name + ('  → ' + str(detail) if detail else ''))

def contexte(b, w=390, h=844, init=None):
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.route('**/fonts.*/**', lambda r: r.abort())
    if init: ctx.add_init_script(init)
    return ctx

def page(ctx, url=URL):
    pg = ctx.new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e))); pg.goto(url); pg.wait_for_timeout(450); return pg

def centre(pg, sel):
    return pg.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}", sel)

def tap(pg, sel, wait=480):
    pg.touchscreen.tap(*centre(pg, sel)); pg.wait_for_timeout(wait)

def shot(pg, name):
    if SHOTS: pg.screenshot(path=str(SHOTS / (name + '.png')))

def vis(pg, sel):
    return pg.evaluate("s=>{const e=document.querySelector(s);if(!e)return false;const b=e.getBoundingClientRect();return !e.hidden&&getComputedStyle(e).display!='none'&&b.width>0&&b.height>0}", sel)

STATE = "JSON.stringify({lv:P.lv,xp:P.xp,hp:P.hp,px,py,t,inv,eq:Object.fromEntries(Object.entries(P.eq).map(([k,v])=>[k,v.id])),QS,pd:[...pdone].sort(),seen:[...seen].length})"
def etat(pg): return pg.evaluate(STATE)

def demarre(pg, cls='g'):
    """premier lancement, vrais touchers : choisir la classe puis fermer la fenêtre d'introduction"""
    tap(pg, f'.cls[data-c={cls}]', 700); pg.evaluate('zclose()'); pg.wait_for_timeout(200)

def continuer(pg):
    pg.wait_for_timeout(400); tap(pg, '#ld', 700)


def run(fn, *a):
    try: fn(*a)
    except Exception as e: check('exception inattendue dans ce scénario : ' + str(e).strip().split('\n')[0][:200], False)

def sec1(b):
    print('\n[1] Vrai rechargement : la progression est retrouvée, au toucher')
    ctx = contexte(b); pg = page(ctx)
    check('première ouverture : pas de bouton Continuer, pas de message', not vis(pg, '#ld') and not vis(pg, '#ldn') and pg.evaluate("localStorage.length") == 0)
    demarre(pg)
    pg.evaluate("(function(){while(P.lv<4)gain(xpNeed(P.lv)-P.xp);add('Herbe médicinale','🌿',3);give(IT('plastron_cuir'));equip(inv.findIndex(r=>r[4]=='plastron_cuir'));qTalk('aldric');zclose();hud()})()")
    avant = etat(pg); pg.reload(); pg.wait_for_timeout(500)
    check('après rechargement : l’écran de départ propose Continuer avec la bonne partie et sa date', vis(pg, '#ld') and 'niveau 4' in pg.inner_text('#ldi') and '💾' in pg.inner_text('#ldi'), pg.inner_text('#ldi'))
    shot(pg, '1-ecran-depart-continuer')
    tap(pg, '#ld', 700)
    check('Continuer (vrai toucher) : niveau 4, sac, plastron équipé et quête identiques', etat(pg) == avant and not vis(pg, '#cs'), (avant[:80], etat(pg)[:80]))
    check('aucune erreur JavaScript, bandeau d’alerte caché', not pg.errs and not vis(pg, '#svw'), pg.errs)
    print('\n[2] Vraie sortie de la page (pagehide / visibilitychange natifs) : le changement non enregistré est sauvé')
    pg.evaluate("P.xp+=7;window.__xp=P.xp")      # changement « silencieux » : aucun hud(), donc aucune sauvegarde automatique
    xp = pg.evaluate("P.xp"); en_stock = pg.evaluate("JSON.parse(localStorage.getItem('morvane_save_v2')).P.xp")
    check('(point de départ) le changement n’est pas encore dans le stockage', en_stock != xp, (en_stock, xp))
    pg.goto('about:blank'); pg.wait_for_timeout(300); pg.goto(URL); pg.wait_for_timeout(500); tap(pg, '#ld', 700)
    check('après être sorti de la page puis revenu : le changement est retrouvé', pg.evaluate("P.xp") == xp, (pg.evaluate("P.xp"), xp))
    pg.close()
    print('\n[3] Deux onglets sur le même stockage (vrai partage) : l’ancien n’écrase pas le récent')
    A = page(ctx); tap(A, '#ld', 700)
    B = page(ctx); tap(B, '#ld', 700)
    B.evaluate("(function(){while(P.lv<6)gain(xpNeed(P.lv)-P.xp);hud()})()")
    A.evaluate("hud()")
    niv = ctx.pages[0].evaluate("JSON.parse(localStorage.getItem('morvane_save_v2')).P.lv")
    check('onglet récent au niveau 6, onglet ancien au niveau 4 qui touche à son jeu : le niveau 6 est conservé', niv == 6, niv)
    check('l’onglet ancien le dit (bandeau visible : « recharge la page ») et s’arrête d’enregistrer', vis(A, '#svw') and 'recharge' in A.inner_text('#svw') and A.evaluate("SV.lock") == 'autre', A.inner_text('#svw'))
    shot(A, '3-onglet-ancien-bandeau')
    C = page(ctx); tap(C, '#ld', 700)
    check('un nouvel onglet retrouve le niveau 6', C.evaluate("P.lv") == 6)
    A.close(); B.close(); C.close(); ctx.close()
def sec4(b):
    print('\n[4] Écriture impossible (quota / stockage bloqué) : le joueur est prévenu, rien n’est faussement « sauvegardé »')
    ctx = contexte(b, init="Storage.prototype.setItem=function(){throw new DOMException('Le quota est dépassé','QuotaExceededError')}")
    pg = page(ctx); demarre(pg)
    check('le jeu fonctionne, mais le bandeau rouge annonce que la progression n’est pas enregistrée', vis(pg, '#svw') and 'impossible' in pg.inner_text('#svw') and pg.evaluate("SV.ok") == 0, pg.inner_text('#svw'))
    g = pg.evaluate("(()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return{t:b.top,b:b.bottom,h:b.height,w:b.width}};return{svw:r('#svw'),lg:r('#lg'),mp:r('#mp'),sw:document.documentElement.scrollWidth,vw:innerWidth,sh:document.documentElement.scrollHeight,vh:innerHeight}})()")
    check('bandeau : zone tactile >= 44 px, pleine largeur, la carte reste visible, aucun débordement', g['svw']['h'] >= 43.5 and g['mp']['h'] > 250 and g['sw'] <= g['vw'] and g['sh'] <= g['vh'] + 1, g)
    shot(pg, '4-bandeau-ecriture-impossible')
    tap(pg, '#svw', 600)
    check('toucher le bandeau : la fenêtre de détails donne l’erreur technique (QuotaExceededError)', 'QuotaExceededError' in pg.inner_text('#znd') and vis(pg, '#zn'), pg.inner_text('#znd'))
    shot(pg, '4-details')
    pg.evaluate("zclose();tab='st';panel()")
    check('la fiche Héros indique « échec » à la ligne Sauvegarde', 'échec' in pg.inner_text('#sh'), pg.inner_text('#sh')[-60:])
    check('aucune erreur JavaScript malgré la panne', not pg.errs, pg.errs); ctx.close()
def sec5(b):
    print('\n[5] Lecture impossible : annoncée, jamais confondue avec une première ouverture')
    ctx = contexte(b); pg = page(ctx); demarre(pg); pg.evaluate("(function(){while(P.lv<3)gain(xpNeed(P.lv)-P.xp);hud()})()"); brut = pg.evaluate("localStorage.getItem('morvane_save_v2')"); pg.close()
    ctx.add_init_script("window.__reads=0;const g=Storage.prototype.getItem;Storage.prototype.getItem=function(k){if(String(k).startsWith('morvane_save_v2')&&window.__bloque!==false)throw new DOMException('Accès refusé','SecurityError');return g.call(this,k)}")
    pg = page(ctx)
    check('lecture bloquée : message clair et bouton « Réessayer » (pas de silence, pas de Continuer)', not vis(pg, '#ld') and 'mémoire' in pg.inner_text('#ldn') and 'Réessayer' in pg.inner_text('#svx'), pg.inner_text('#ldn'))
    shot(pg, '5-lecture-impossible')
    pg.evaluate("window.__bloque=false"); tap(pg, '#svx .cls', 600)
    check('la panne passe : « Réessayer » retrouve la partie (niveau 3), rien n’a été écrasé', vis(pg, '#ld') and 'niveau 3' in pg.inner_text('#ldi'), pg.inner_text('#ldi'))
    ctx.close()
def sec6(b):
    print('\n[6] Sauvegarde abîmée : conservée, annoncée, copie de sécurité proposée')
    ctx = contexte(b); pg = page(ctx); demarre(pg)
    pg.evaluate("(function(){while(P.lv<5)gain(xpNeed(P.lv)-P.xp);hud()})()")
    bonne = pg.evaluate("localStorage.getItem('morvane_save_v2')")
    pg.close()                                           # le jeu est fermé (dernière sauvegarde faite) : plus rien ne tourne pour « soigner » la clé
    pg = page(ctx)                                       # écran de départ, aucune partie chargée
    pg.evaluate("c=>{localStorage.setItem('morvane_save_v2_copie',c);localStorage.setItem('morvane_save_v2','{\"P\":{\"n\":\"Guer')}", bonne)   # on abîme la clé principale
    pg.reload(); pg.wait_for_timeout(500)
    check('sauvegarde tronquée : annoncée, copie de sécurité (niveau 5) proposée, la sauvegarde abîmée est gardée à part', not vis(pg, '#ld') and 'illisible' in pg.inner_text('#ldn') and 'niveau 5' in pg.inner_text('#svx') and pg.evaluate("localStorage.getItem('morvane_save_v2_illisible')") == '{"P":{"n":"Guer', pg.inner_text('#ldn'))
    h = pg.evaluate("[...document.querySelectorAll('#svx .cls')].map(b=>Math.round(b.getBoundingClientRect().height))")
    check('boutons de reprise >= 44 px, aucun débordement', len(h) >= 1 and all(x >= 44 for x in h) and pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), h)
    shot(pg, '6-sauvegarde-abimee')
    tap(pg, '#svx .cls', 700)
    check('reprise de la copie : niveau 5 retrouvé, partie jouable, sans erreur', pg.evaluate("P.lv") == 5 and not pg.errs, pg.errs)
    ctx.close()

def sec7(b):
    print('\n[7] Voyage en temps réel (?fast=6 : 6 s par case) : il survit à une vraie sortie de la page')
    ctx = contexte(b); pg = page(ctx, URL + '?fast=6'); demarre(pg)
    pg.evaluate("instant=false;(pathTo(px+5,py)||[]).forEach(([a,b])=>revealAt(a,b,2));go(pathTo(px+5,py))"); dep = pg.evaluate("[px,py,t,trav.q.length]")
    pg.wait_for_timeout(1500)
    stock = pg.evaluate("JSON.parse(localStorage.getItem('morvane_save_v2')).trav")
    check('le départ est enregistré immédiatement (champ trav, 4 cases restantes après la première)', stock is not None and len(stock['q']) == 4, stock)
    t0 = time.time(); pg.goto('about:blank'); pg.wait_for_timeout(13000)      # l'application est fermée ~15 s : 2 cases de 6 s se sont écoulées
    pg.goto(URL + '?fast=6'); pg.wait_for_timeout(500); tap(pg, '#ld', 800); pg.wait_for_timeout(1500)
    apres = pg.evaluate("[px,py,t,!!trav,document.getElementById('tv').style.display]"); ecoule = time.time() - t0
    check(f'rouvert après {ecoule:.0f} s : le héros a avancé de >= 2 cases (temps réel écoulé), voyage encore en cours', apres[0] - dep[0] >= 2 and apres[3] is True, (dep, apres))
    check('temps de jeu cohérent avec les cases franchies (aucun double comptage)', 6 * (apres[0] - dep[0]) * 0.5 <= apres[2] <= 6 * (apres[0] - dep[0]) + 0.01, apres)
    pg.wait_for_timeout(16000)
    fin = pg.evaluate("[px,py,t,!!trav]")
    check('le voyage va jusqu’à son terme : arrivée à destination (5 cases), plus de voyage en cours', fin[0] == dep[0] + 5 and fin[3] is False, fin)
    pg.evaluate("hud()")
    check('aucune erreur JavaScript pendant tout le parcours', not pg.errs, pg.errs); ctx.close()
def sec8(b):
    print('\n[8] Mise en page de l’écran de départ et du bandeau (iPhone SE 375×667)')
    ctx = contexte(b, 375, 667); pg = page(ctx); demarre(pg)
    pg.evaluate("(function(){while(P.lv<3)gain(xpNeed(P.lv)-P.xp);hud()})()")
    pg.reload(); pg.wait_for_timeout(500); tap(pg, '.cls[data-c=a]', 600)
    check('une partie existe : le 1er toucher sur une classe demande confirmation (rien n’est lancé)', 'sera mise de côté' in pg.inner_text('.cls[data-c=a] span') and vis(pg, '#cs'))
    shot(pg, '8-confirmation-nouvelle-partie')
    pg.wait_for_timeout(600); tap(pg, '.cls[data-c=a]', 700); pg.evaluate('zclose()')
    pg.reload(); pg.wait_for_timeout(500)
    check('après « nouvelle partie » : l’ancienne partie (niveau 3) est proposée en « Partie précédente »', 'Partie précédente' in pg.inner_text('#svx') and 'niveau 3' in pg.inner_text('#svx'), pg.inner_text('#svx'))
    g = pg.evaluate("({sw:document.documentElement.scrollWidth,vw:innerWidth,sh:document.documentElement.scrollHeight,vh:innerHeight})")
    check('écran de départ : aucun débordement', g['sw'] <= g['vw'] and g['sh'] <= g['vh'] + 1, g)
    shot(pg, '8-ecran-depart-partie-precedente')
    tap(pg, '#svx .cls', 700)
    check('« Partie précédente » : la partie de niveau 3 est reprise', pg.evaluate("P.lv") == 3 and not pg.errs, pg.errs); ctx.close()

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        for f in (sec1, sec4, sec5, sec6, sec7, sec8): run(f, b)
        b.close()
finally:
    srv.terminate()

print(f"\n{'✘' if ko else '✔'} {ok} contrôles réussis, {ko} échec(s)")
if ko:
    print('Échecs :'); [print(' - ' + f) for f in fails]; sys.exit(1)
