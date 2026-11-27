#!/usr/bin/env python3
"""Génère les sprites de Morvane dans assets/sprites/*.png puis le pack embarqué src/data/sprites-pack.js.

Usage :
  python3 tools/make_sprites.py                 dessine tous les sprites, écrit les PNG et le pack
  python3 tools/make_sprites.py hero_g rat      ne redessine que ceux-là (le pack est refait en entier)
  python3 tools/make_sprites.py --pack-only     refait seulement le pack à partir des PNG existants (après retouche manuelle d'un PNG)
  python3 tools/make_sprites.py --preview f.png planche d'aperçu (taille réelle, taille de jeu, fond de combat) : hors projet

Style et palette : docs/ART.md. Ajouter un sprite = ajouter une fonction @sprite(...) ici puis une ligne dans src/data/sprites.js."""
import os, sys, re, base64, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from spritekit import *
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'sprites')
REG = {}


def sprite(name, w, h, colors=128):
    def deco(fn):
        REG[name] = (fn, w, h, colors)  # fn(w, h) -> Image
        return fn
    return deco


# ------------------------------------------------------------------ palette commune (« cendre »)
INK = '#130d16'
CLOTH = '#6d6757'      # drap passé
LEATHER = '#5d3d25'
DARKLEA = '#3a2a1c'
STEEL = '#858a94'
RUST = '#8a4a2a'
BONE = '#d8d0b8'
SKIN = '#b69a7e'
CRIMSON = '#7e2f2f'    # cape du Guerrier
MOSS = '#44563f'       # cape de l'Archer
GOLD = '#d9b46a'       # couleur du héros (anneau d'unité, boutons)
EMBER = '#ff8a30'


# ------------------------------------------------------------------ héros
@sprite('hero_g', 128, 160)
def hero_g(w=None, h=None):
    K = Kit(w or 128, h or 160, INK)
    P = K.part
    # cape qui flotte derrière lui (vers la gauche), bord déchiré
    cape = K.poly([(38, 38), (62, 38), (60, 62), (52, 92), (40, 112), (33, 104), (26, 116), (18, 102), (14, 106), (17, 84), (24, 62), (31, 46)])
    P(cape, CRIMSON)
    K.lines(cape, [[(40, 44), (30, 84), (24, 104)], [(48, 48), (42, 90), (36, 108)]], dim(CRIMSON, .5), .7)
    # jambe arrière puis jambe avant (pantalon passé, bottes de cuir)
    P(K.poly([(40, 82), (53, 82), (53, 106), (50, 119), (34, 119), (37, 104)]), '#5a564a')
    P(K.poly([(36, 105), (52, 105), (53, 119), (33, 119)]), DARKLEA)
    P(K.poly([(52, 82), (65, 82), (66, 104), (74, 118), (73, 120), (52, 120), (54, 104)]), '#645f52')
    P(K.poly([(53, 105), (67, 105), (74, 117), (74, 120), (52, 120)]), '#44301f')
    # tunique et jaquette de cuir clouté
    tun = K.poly([(34, 42), (66, 42), (65, 66), (63, 88), (37, 88), (35, 64)])
    P(tun, CLOTH)
    skirt = K.poly([(37, 80), (63, 80), (65, 97), (60, 93), (55, 99), (50, 93), (44, 98), (40, 93), (35, 97)])
    P(skirt, '#5f5a4c')
    jk = K.poly([(37, 45), (63, 45), (61, 78), (39, 78)])
    P(jk, LEATHER)
    K.lines(jk, [[(50, 46), (50, 77)]], dim(LEATHER, .5), .6)
    K.lines(jk, [[(46, 52), (54, 54)], [(46, 60), (54, 62)], [(46, 68), (54, 70)]], '#c9a070', .5)
    K.dots(jk, [(41, 48), (59, 48), (41, 56), (59, 56)], .9, '#b9a58a')
    # ceinture, boucle dorée, bourse
    P(K.rect(36, 76, 64, 82), DARKLEA, edge=.3)
    P(K.rect(48.5, 76.5, 54, 81.5), GOLD, edge=.3, sl=1)
    P(K.curve([(58, 82), (63, 82), (64, 89), (60, 91), (57, 88)], 6), '#4b3522')
    # bras de l'épée (à gauche) : manche, brassard, poing
    P(K.stroke([(37, 48), (30, 58), (28, 67)], 8, 7), '#5f5a4c')
    P(K.stroke([(28, 67), (27, 58)], 6.5, 6), DARKLEA)
    # épée rouillée tenue droite
    bl = K.poly([(25.4, 56), (29, 56), (29, 17), (27.2, 9), (25.4, 17)])
    P(bl, '#a3a8b2', sl=1.4)
    K.dots(bl, [(27.2, 22), (26.6, 33), (27.8, 41), (26.8, 49)], 1.3, RUST, 230)
    K.lines(bl, [[(27.2, 12), (27.2, 54)]], '#dfe3ea', .35, 150)
    P(K.rect(21.5, 54.5, 33, 57.5), '#3a3036', edge=.3)
    P(K.ell(27.2, 59, 3.6, 3.4), SKIN, edge=.3)
    # épaulière d'acier
    sh = K.ell(37, 45, 9, 5.6, -.35)
    P(sh, STEEL)
    K.dots(sh, [(32, 45), (42, 43)], .8, '#c6cad2')
    # écharpe rouge et queue pendante
    P(K.poly([(41, 34), (60, 34), (62, 43), (52, 47), (40, 43)]), '#923636')
    P(K.poly([(41, 39), (33, 50), (37, 61), (44, 46)]), '#7f2b2b')
    # tête : visage, ombre des yeux, casque à nasal
    P(K.ell(51, 27, 8.6, 9.6), SKIN, rl=1)
    P(K.ell(51, 27, 7.2, 2.7), '#1b1217', rl=0, sl=0, edge=0)
    K.dots(K.ell(51, 27, 7.5, 3), [(47.5, 27), (54.5, 27)], 1.05, '#efe6cc')
    helm = K.poly([(40, 28), (39.5, 18), (44, 10), (51, 7.5), (58, 10), (62.5, 18), (62, 28), (58.5, 23.8), (51, 22), (43.5, 23.8)])
    P(helm, STEEL)
    K.lines(helm, [[(44, 14), (51, 10), (58, 14)]], '#c9ced6', .6, 170)
    P(K.rect(50, 21, 52.4, 33), '#7a7f89', edge=.25)
    P(K.poly([(42, 18), (36, 24), (37, 35), (42, 27)]), '#923636')
    # bouclier rond de bois cerclé de fer (devant, à droite)
    sc = (69, 67)
    P(K.ell(sc[0], sc[1], 19.5, 19.5), '#565a64', rl=1.6, sl=3)
    wd = K.ell(sc[0], sc[1], 16.4, 16.4)
    P(wd, '#855b31', rl=1.2, sl=3, edge=.3)
    K.lines(wd, [[(sc[0] - 8, sc[1] - 17), (sc[0] - 8, sc[1] + 17)], [(sc[0] + 8, sc[1] - 17), (sc[0] + 8, sc[1] + 17)]], dim('#855b31', .55), .7)
    K.lines(wd, [[(sc[0] + 5, sc[1] - 15), (sc[0] + 2, sc[1] - 6), (sc[0] + 7, sc[1] - 1)]], '#2a1a12', .8)
    P(K.ell(sc[0], sc[1], 5.8, 5.8), '#a9aeb8', rl=1)
    P(K.ell(sc[0], sc[1], 2.4, 2.4), GOLD, edge=.25, sl=.8, rl=.6)
    # éclat manquant dans le cerclage
    K.over(K.poly([(sc[0] + 15, sc[1] + 11), (sc[0] + 21, sc[1] + 9), (sc[0] + 21, sc[1] + 17), (sc[0] + 16, sc[1] + 16)]), K.ell(sc[0], sc[1], 19.5, 19.5), '#130d16')
    return K.finish(outline=2.4)


@sprite('hero_a', 128, 160)
def hero_a(w=None, h=None):
    K = Kit(w or 128, h or 160, INK)
    P = K.part
    # carquois dans le dos, flèches empennées qui dépassent
    for (x0, y0, x1, y1) in [(33, 36, 29, 19), (36, 35, 36, 17), (39, 34, 43, 19)]:
        K.lines(K.rect(0, 0, 100, 125), [[(x0, y0), (x1, y1)]], '#c9b48a', .9)
        P(K.poly([(x1 - 2.2, y1 + 5), (x1, y1 - 1), (x1 + 2.2, y1 + 5), (x1, y1 + 3)]), '#e4dcc0', edge=.25, sl=.8, rl=.5)
    P(K.poly([(29, 36), (38, 33), (47, 67), (37, 70)]), '#6a4528')
    # manteau à capuche : doublure sombre à gauche, drap mousse à droite
    cl = K.poly([(35, 36), (67, 36), (68, 58), (71, 88), (61, 99), (53, 92), (45, 101), (37, 93), (29, 99), (31, 70), (32, 50)])
    P(cl, '#2f3d2d')
    cl2 = K.poly([(46, 38), (67, 38), (68, 58), (71, 88), (61, 99), (53, 92), (47, 96)])
    P(cl2, MOSS)
    K.lines(cl, [[(50, 56), (49, 90)], [(58, 52), (60, 92)]], dim(MOSS, .5), .6)
    # jambes fines, bottes bandées
    P(K.poly([(41, 84), (53, 84), (52, 106), (50, 119), (36, 119), (38, 106)]), '#5a4a38')
    P(K.poly([(37, 102), (52, 102), (53, 119), (35, 119)]), DARKLEA)
    P(K.poly([(53, 84), (64, 84), (65, 104), (72, 118), (71, 120), (53, 120), (54, 104)]), '#65533d')
    P(K.poly([(54, 102), (66, 102), (73, 117), (73, 120), (53, 120)]), '#44301f')
    K.lines(K.poly([(54, 102), (66, 102), (73, 117), (73, 120), (53, 120)]), [[(53, 108), (68, 108)], [(53, 113), (71, 113)]], '#8c6a44', .6)
    # tunique, ceinture, couteau
    tu = K.poly([(38, 44), (63, 44), (62, 70), (64, 90), (40, 90), (39, 68)])
    P(tu, '#7a6648')
    P(K.rect(38, 74, 64, 79.5), DARKLEA, edge=.3)
    P(K.rect(48, 74.3, 53, 79.2), GOLD, edge=.25, sl=.8)
    P(K.poly([(61, 79), (65, 79), (66, 90), (62, 92)]), '#9a9aa4')
    # bras qui tend l'arc (devant, à droite) et bras qui bande la corde
    P(K.stroke([(60, 46), (72, 51), (84, 55)], 7.5, 6.5), '#44563f')
    P(K.stroke([(76, 53), (86, 55.5)], 6.2, 5.6), '#3a2a1c')
    P(K.ell(88.5, 56, 3, 3), SKIN, edge=.3)
    P(K.stroke([(56, 46), (59, 55), (66, 56)], 7, 6), '#44563f')
    # arc court (bois clair, tranche sombre) et corde ramenée vers la main
    P(K.stroke([(84, 20), (92, 38), (93, 56), (91, 74), (83, 92)], 3.2, 3.2), '#8a5a30', rl=.8, sl=1)
    K.lines(K.rect(0, 0, 100, 125), [[(84, 20), (67, 57), (83, 92)]], '#e6dec6', .55)
    # flèche encochée
    K.lines(K.rect(0, 0, 100, 125), [[(66, 57), (93, 55.6)]], '#c9b48a', .9)
    P(K.poly([(94.5, 55.6), (90.5, 53), (90.5, 58.2)]), '#c8ccd4', edge=.2, sl=.4, rl=.3)
    P(K.poly([(65, 54), (71, 56.6), (65, 59.5), (67.8, 57)]), GOLD, edge=.2, sl=.5, rl=.3)
    P(K.ell(66.5, 57, 3, 3), SKIN, edge=.3)
    # capuche pointue : ombre du visage, foulard, regard pâle
    hood = K.curve([(36, 36), (34.5, 22), (41, 12), (51, 4), (62, 12), (68, 24), (66, 36), (58, 42), (44, 42)], 9)
    P(hood, MOSS)
    P(K.ell(53, 27, 8.8, 10), '#1a1217', rl=0, sl=0, edge=0)
    K.dots(K.ell(53, 27, 8.8, 10), [(49.5, 25), (57, 25)], 1.25, '#f0e8cc')
    P(K.poly([(45, 31), (62, 30), (63, 40), (46, 42)]), '#a3926e')
    P(K.poly([(36, 36), (45, 41), (46, 34), (38, 28)]), '#2f3d2d', rl=0)
    return K.finish(outline=2.4)


# ------------------------------------------------------------------ ennemis du village
@sprite('corbeau', 160, 144)
def corbeau(w=None, h=None):
    K = Kit(w or 160, h or 144, INK, oy=5)
    P = K.part
    FEA, FEL = '#2a2332', '#4a3e5c'
    far = K.poly([(54, 46), (66, 54), (80, 62), (92, 72), (82, 70), (87, 76), (73, 72), (75, 78), (62, 68), (52, 58)])
    P(far, '#211a29')
    tail = K.poly([(62, 47), (80, 49), (95, 55), (85, 58), (93, 64), (79, 62), (66, 57)])
    P(tail, '#251e2d')
    K.lines(tail, [[(66, 50), (92, 57)], [(66, 53), (90, 62)]], '#120d16', .5)
    for lx, ly in [(46, 56), (53, 56)]:
        P(K.stroke([(lx, ly), (lx - 1.5, ly + 9)], 2.4, 1.8), '#3a3040', rl=.4, sl=.6, edge=.2)
        P(K.poly([(lx - 4.5, ly + 12), (lx - 1.5, ly + 8.5), (lx + 1.5, ly + 12), (lx - 1.5, ly + 10.5)]), '#9d957f', edge=.2, sl=.4, rl=.3)
    body = K.curve([(30, 40), (38, 32), (52, 30), (64, 36), (71, 46), (62, 57), (46, 57), (34, 50)], 10)
    P(body, '#2e2636')
    chest = K.curve([(32, 44), (40, 40), (46, 52), (44, 57), (36, 52)], 8)
    P(chest, '#43395a', rl=.8, sl=1.2)
    K.lines(body, [[(46, 38), (62, 44)], [(44, 43), (62, 50)], [(44, 48), (58, 55)]], '#171120', .5)
    wing = K.poly([(48, 38), (52, 26), (62, 12), (76, 4), (91, 1.5), (83, 9), (93, 12), (83, 18), (91, 24), (78, 26), (85, 32), (70, 32), (73, 38), (58, 43)])
    P(wing, '#2f2738', rl=1.8)
    K.lines(wing, [[(51, 37), (82, 8)], [(53, 39), (86, 19)], [(55, 41), (82, 28)], [(58, 42), (76, 34)]], '#150f1c', .55)
    K.lines(wing, [[(52, 33), (74, 10)]], '#8a78b0', .5, 190)
    head = K.ell(30, 38, 8.6, 7.8)
    P(head, '#2e2636')
    P(K.poly([(24, 34), (9, 39.5), (14, 44.5), (24, 42.5)]), '#7a7066', rl=1)
    P(K.poly([(22, 40), (10, 41), (13.5, 48), (24, 44)]), '#5a5048', rl=.6)
    K.dots(head, [(28, 35)], 2.2, '#ffd070')
    K.dots(head, [(27.4, 35.2)], 1, '#1a1217')
    K.glow(28, 35, 6, '#ffb050', .55)
    return K.finish(outline=2.3)


def rat_body(K, fur, furl, belly, eye, tail, ear, bloat=1.0, scars=False, grain=False, hunch=0.):
    P = K.part
    # queue nue, longue, enroulée
    P(K.stroke([(72, 58), (84, 63), (93, 55), (90, 44)], 2.8, 1.2), tail, rl=.4, sl=.6, edge=.2)
    # patte arrière (cuisse) puis corps hérissé
    P(K.ell(63, 56, 12 * bloat, 10 * bloat), dim(fur, .15))
    top = 36 - hunch
    pts = [(27, 52), (31, 45), (35, 42), (39, 39), (43, 40), (47, top), (52, top + 2), (56, top - 1), (60, top + 2), (65, top + 1), (70, 43), (75, 49), (77, 58), (73, 65), (62, 68), (44, 68), (31, 64)]
    body = K.poly(pts)
    P(body, fur)
    K.over(K.ell(52, 64, 22, 7), body, belly, 255)
    K.lines(body, [[(40, 46), (46, 54)], [(52, 42), (58, 52)], [(60, 44), (68, 54)], [(66, 52), (72, 60)]], dim(fur, .45), .55)
    K.lines(body, [[(46, 40), (52, 44)], [(58, 38), (63, 43)]], furl, .5)
    if scars:
        K.lines(body, [[(50, 44), (58, 54)], [(53, 43), (61, 52)]], '#d8c8b0', .55, 210)
    if grain:
        K.dots(body, [(48, 50), (56, 58), (64, 50), (40, 58), (69, 60)], .9, '#d8b84a', 235)
    P(K.ell(66, 66, 6, 3.4), dim(fur, .2), rl=.5)
    # tête pointue, museau rose, grande oreille, dents jaunes
    head = K.curve([(10, 55), (15, 48), (26, 43), (37, 46), (39, 56), (33, 63), (20, 63), (12, 60)], 9)
    P(head, dim(fur, .05))
    P(K.ell(35, 41.5, 7.4, 7.6), ear, rl=.9)
    P(K.ell(35.5, 42, 4.3, 4.6), mix(ear, '#e3a49a', .45), rl=0, sl=.8, edge=0)
    P(K.ell(10.5, 55.5, 2.6, 2.3), '#d49a92', edge=.25, rl=.4, sl=.5)
    P(K.rect(14.2, 59.5, 17, 65), '#e8dca8', edge=.25, sl=.5, rl=.3)
    P(K.rect(17.8, 59.8, 20.4, 64.2), '#e8dca8', edge=.25, sl=.5, rl=.3)
    K.lines(K.rect(0, 0, 100, 80), [[(12, 54), (3, 49)], [(12, 56), (2.5, 56.5)], [(12.5, 58), (4, 63)]], '#d8d0bc', .4, 200)
    K.dots(head, [(24, 50)], 2.3, eye)
    K.dots(head, [(23.6, 50.2)], 1, '#1a0e0e')
    K.glow(24, 50, 6, eye, .5)
    for fx_ in (24, 31):
        P(K.poly([(fx_ - 2.4, 70), (fx_ + 2.4, 70), (fx_ + 3, 73), (fx_ - 3, 73)]), dim(fur, .25), edge=.2, sl=.5, rl=.3)


@sprite('rat', 160, 84)
def rat(w=None, h=None):
    K = Kit(w or 160, h or 84, INK, oy=-26)
    rat_body(K, '#6b5646', '#8b7058', '#a58d74', '#e8504a', '#b8806a', '#7a6350')
    return K.finish(outline=2.3)


@sprite('gros_rat', 160, 84)
def gros_rat(w=None, h=None):
    K = Kit(w or 160, h or 84, INK, oy=-26)
    rat_body(K, '#7c4640', '#a5645a', '#b98f7c', '#ff6a5a', '#c98a78', '#8a554c', bloat=1.18, scars=True, grain=True, hunch=3)
    return K.finish(outline=2.4)


@sprite('vagabond', 128, 160)
def vagabond(w=None, h=None):
    K = Kit(w or 128, h or 160, INK)
    P = K.part
    CL, CLL = '#5b5b48', '#7a7a60'
    # jambes écartées, haillons et bandes aux pieds
    P(K.poly([(34, 86), (46, 86), (44, 106), (40, 120), (26, 120), (32, 104)]), '#3b362d')
    P(K.poly([(30, 104), (44, 104), (45, 120), (24, 120)]), '#8a7d62')
    K.lines(K.poly([(30, 104), (44, 104), (45, 120), (24, 120)]), [[(26, 110), (44, 108)], [(25, 115), (45, 113)]], '#4b4030', .6)
    P(K.poly([(50, 86), (62, 86), (66, 104), (72, 120), (56, 120), (54, 104)]), '#443e33')
    P(K.poly([(52, 104), (66, 104), (74, 120), (54, 120)]), '#7a6d54')
    K.lines(K.poly([(52, 104), (66, 104), (74, 120), (54, 120)]), [[(54, 110), (68, 109)], [(55, 115), (71, 114)]], '#4b4030', .6)
    # sacoche
    P(K.curve([(60, 78), (70, 80), (71, 92), (62, 94), (58, 86)], 6), '#4b3522')
    # manteau à capuche, bas en lambeaux
    cl = K.poly([(32, 42), (62, 40), (68, 62), (70, 90), (64, 86), (60, 98), (54, 90), (48, 100), (42, 91), (36, 99), (32, 88), (28, 66)])
    P(cl, CL)
    K.lines(cl, [[(40, 50), (38, 92)], [(52, 48), (52, 94)], [(60, 54), (62, 88)]], dim(CL, .45), .6)
    K.lines(cl, [[(34, 58), (46, 62)]], CLL, .5)
    P(K.rect(34, 72, 68, 77.5), '#2f261c', edge=.3)
    K.lines(K.rect(0, 0, 100, 125), [[(50, 77), (47, 90)], [(53, 77), (55, 88)]], '#a08a62', .8)
    # bras armé (devant, à gauche) : couteau levé
    P(K.stroke([(36, 50), (28, 60), (26, 68)], 8, 7), CL)
    P(K.stroke([(26, 68), (25, 63)], 6, 5.6), '#8a7d62')
    P(K.ell(24.8, 62, 3.6, 3.6), SKIN, edge=.3)
    blade = K.poly([(21, 60), (24.4, 60), (13, 36), (10, 31)])
    P(blade, '#c9ced6', rl=0, sl=1.2)
    K.lines(blade, [[(22, 58), (12, 34)]], '#f2f4f8', .35, 190)
    P(K.rect(19.4, 59.4, 26.6, 61.6), '#3a3036', edge=.2)
    # autre bras, retombant derrière
    P(K.stroke([(62, 48), (68, 60), (66, 72)], 7.5, 6.5), dim(CL, .15))
    P(K.ell(66, 73, 3.2, 3.2), SKIN, edge=.3)
    # capuche pointue, ombre, foulard-masque en lambeaux, regard
    hood = K.curve([(34, 40), (32, 26), (38, 14), (47, 4), (57, 14), (63, 28), (60, 40), (50, 44), (40, 44)], 9)
    P(hood, CL)
    P(K.ell(46, 29, 9, 10.5), '#16110f', rl=0, sl=0, edge=0)
    K.dots(K.ell(46, 29, 9, 10.5), [(42.2, 26.5), (50, 26.5)], 1.35, '#f0e4be')
    P(K.poly([(37, 33), (56, 32), (58, 42), (50, 46), (46, 43), (39, 45)]), '#9d9279')
    K.lines(K.poly([(37, 33), (56, 32), (58, 42), (50, 46), (46, 43), (39, 45)]), [[(40, 36), (54, 35)]], '#6e6450', .5)
    P(K.poly([(56, 38), (64, 48), (62, 58), (58, 46)]), '#9d9279', rl=.6)
    return K.finish(outline=2.4)


# ------------------------------------------------------------------ ennemis des champs
@sprite('tournesol', 128, 168)
def tournesol(w=None, h=None):
    K = Kit(w or 128, h or 168, INK, oy=4)
    P = K.part
    STEM = '#4d5d2c'
    # racines griffues
    for pts, w in [([(50, 114), (36, 117), (24, 121)], 4.5), ([(52, 114), (66, 117), (80, 121)], 4.5), ([(48, 113), (40, 117), (36, 122)], 3.4), ([(54, 113), (62, 117), (64, 122)], 3.4)]:
        P(K.stroke(pts, w, 1.4), '#4a3626', rl=.5, sl=.8, edge=.25)
    P(K.ell(51, 115, 12, 4.5), '#3a2b1e', rl=.6)
    # grandes feuilles déchirées
    lf1 = K.poly([(47, 98), (30, 90), (16, 94), (22, 100), (14, 106), (30, 106), (44, 108)])
    P(lf1, '#36452a')
    K.lines(lf1, [[(46, 102), (22, 98)]], '#6a8a48', .5)
    lf2 = K.poly([(53, 88), (70, 78), (86, 80), (80, 87), (90, 92), (72, 94), (56, 96)])
    P(lf2, '#3b4b2c')
    K.lines(lf2, [[(55, 90), (82, 84)]], '#6a8a48', .5)
    # tige épaisse courbée vers la gauche, épines
    st = K.stroke([(51, 116), (53, 98), (49, 76), (43, 56)], 10, 7.5)
    P(st, STEM)
    for y_, d_ in [(104, 1), (92, -1), (80, 1), (68, -1)]:
        xx = 52 - (116 - y_) * .1
        P(K.poly([(xx + d_ * 4, y_ - 2.6), (xx + d_ * 9.5, y_ - 5.5), (xx + d_ * 4, y_ + 1.6)]), '#cdbf8a', edge=.2, sl=.6, rl=.3)
    # tête : pétales fanés autour d'un disque sombre, visage creusé
    cx_, cy_ = 38, 36
    for i in range(16):
        a = i / 16 * 6.283 + .15
        if i in (3, 11):
            continue  # pétales arrachés
        L = 27 + (4 if i % 2 else 0) - (5 if i in (6, 7) else 0)
        base = ('#b8902a', '#c79a2e')[i % 2]
        ax, ay = cx_ + math.cos(a) * 12, cy_ + math.sin(a) * 12
        bx, by = cx_ + math.cos(a) * L, cy_ + math.sin(a) * L
        nx, ny = -math.sin(a) * 5.2, math.cos(a) * 5.2
        pt = K.poly([(ax + nx, ay + ny), ((ax + bx) / 2 + nx * 1.25, (ay + by) / 2 + ny * 1.25), (bx, by), ((ax + bx) / 2 - nx * 1.25, (ay + by) / 2 - ny * 1.25), (ax - nx, ay - ny)])
        P(pt, base, rl=.8, sl=1.2, edge=.3)
        P(K.poly([((ax + bx) / 2 + nx * .8, (ay + by) / 2 + ny * .8), (bx, by), ((ax + bx) / 2 - nx * .8, (ay + by) / 2 - ny * .8)]), '#6d4a1d', rl=0, sl=0, edge=0)
    disc = K.ell(cx_, cy_, 15, 15)
    P(disc, '#3a2616', rl=1.2, sl=2)
    # spirale de graines
    ring = [(cx_ + math.cos(i * 2.4) * (2 + i * .75), cy_ + math.sin(i * 2.4) * (2 + i * .75)) for i in range(18)]
    K.dots(disc, ring, 1.0, '#6a4a24', 220)
    # yeux creusés où brûle la braise, bouche en graines
    for ex in (-5.3, 5.5):
        P(K.ell(cx_ + ex, cy_ - 3, 3.2, 3.9), '#140b08', rl=0, sl=0, edge=0)
        K.glow(cx_ + ex, cy_ - 3, 5.2, '#ffb830', .8)
        K.dots(K.ell(cx_ + ex, cy_ - 3, 3, 3.6), [(cx_ + ex, cy_ - 3.2)], 1.5, '#ffe9a0')
    mouth = K.poly([(cx_ - 7, cy_ + 5), (cx_ - 3.5, cy_ + 8.5), (cx_ - 1, cy_ + 5.5), (cx_ + 1.5, cy_ + 8.8), (cx_ + 4, cy_ + 5.5), (cx_ + 7, cy_ + 8), (cx_ + 7, cy_ + 10), (cx_ - 7, cy_ + 10)])
    P(mouth, '#140b08', rl=0, sl=0, edge=0)
    K.dots(mouth, [(cx_ - 5, cy_ + 8), (cx_ - 1.5, cy_ + 8.8), (cx_ + 2, cy_ + 8.5), (cx_ + 5.4, cy_ + 8.4)], 1.1, '#f0c040')
    return K.finish(outline=2.4)


@sprite('vigne', 136, 168)
def vigne(w=None, h=None):
    K = Kit(w or 136, h or 168, INK, u=1.28, ox=3, oy=4)
    P = K.part
    G, GL, GD = '#3f6a2c', '#78aa50', '#2d4a22'
    # touffe de racines
    P(K.curve([(26, 116), (34, 105), (50, 99), (68, 103), (78, 114), (70, 121), (36, 121)], 8), '#4a3626')
    for pts in [[(30, 118), (18, 121), (10, 117)], [(74, 118), (88, 121), (94, 116)]]:
        P(K.stroke(pts, 4.2, 1.2), '#5a4430', rl=.5, sl=.7, edge=.2)
    # lianes secondaires qui fouettent
    P(K.stroke([(40, 108), (22, 100), (16, 84), (28, 72), (22, 62)], 5.2, 2.2), G, rl=.8)
    P(K.stroke([(62, 104), (82, 98), (88, 80), (74, 66), (80, 54)], 5.4, 2.2), G, rl=.8)
    P(K.stroke([(52, 102), (46, 92), (58, 84), (50, 72)], 4.2, 2.0), GD)
    # feuilles déchirées
    for pts in [[(24, 96), (10, 92), (14, 100), (6, 104), (22, 104)], [(84, 90), (96, 84), (93, 92), (100, 96), (86, 99)]]:
        lf = K.poly(pts)
        P(lf, '#375a28')
    # grappe de raisins noirs pendue à droite
    for gx, gy in [(80, 62), (86, 62), (74, 62), (77, 69), (83, 69), (80, 76), (71, 69)]:
        P(K.ell(gx + 4, gy + 6, 4.4, 4.4), '#4a2a5a', rl=.9, sl=1.3, edge=.3)
    for gx, gy in [(84, 66), (78, 72), (82, 81)]:
        K.dots(K.ell(gx + 4, gy, 4.4, 4.4), [(gx + 2.6, gy - 1.2)], .9, '#a98ad0', 220)
    # liane maîtresse : S dressé, finissant en gueule de plante carnivore
    P(K.stroke([(50, 108), (44, 92), (56, 72), (44, 52), (36, 38)], 10, 6.5), G, rl=1)
    for y_, x_, d_ in [(94, 44, -1), (80, 53, 1), (62, 52, -1), (48, 40, 1)]:
        P(K.poly([(x_ + d_ * 3, y_ - 2.5), (x_ + d_ * 9, y_ - 5), (x_ + d_ * 3, y_ + 2)]), '#d8d0b8', edge=.2, sl=.6, rl=.3)
    # gueule : deux lobes dentés autour d'un gosier rouge sombre
    P(K.curve([(22, 28), (34, 18), (50, 22), (54, 34), (44, 40), (28, 38)], 8), '#5a1a22', rl=0, sl=0, edge=.3)
    up = K.poly([(20, 30), (24, 17), (38, 10), (52, 16), (56, 28), (46, 25), (36, 28), (28, 26)])
    P(up, G)
    lo = K.poly([(24, 34), (36, 32), (47, 33), (56, 36), (50, 46), (36, 50), (26, 44)])
    P(lo, GD)
    for i in range(5):
        tx = 28 + i * 5.2
        P(K.poly([(tx - 1.8, 27.5 - i % 2 * .6), (tx + 1.8, 27.2), (tx, 33)]), '#e8e0c8', edge=.15, sl=.4, rl=.2)
        P(K.poly([(tx - 1.8 + 1, 34), (tx + 1.8 + 1, 34), (tx + 1, 28.6)]), '#e8e0c8', edge=.15, sl=.4, rl=.2)
    K.dots(up, [(40, 17)], 2.2, '#ffd25a')
    K.glow(40, 17, 6, '#ffb030', .55)
    return K.finish(outline=2.4)


# ------------------------------------------------------------------ l'épouvantail (donjon du Moulin) et son maître
def scarecrow(K, big):
    P = K.part
    X = 50
    SACK, SACKD, STRAW, STRAWL = '#7a6040', '#5a4630', '#c9a93d', '#e6cc66'
    top = 58 if big else 62
    # poteau et traverse
    P(K.rect(X - 3, top - 4, X + 3, 114), '#6b4a2a', sl=1.2)
    P(K.poly([(X - 4, 112), (X + 4, 112), (X + 11, 118), (X - 11, 118)]), '#3a2d22', sl=1)
    bx0, bx1, by = (6, 94, top) if big else (12, 88, top + 2)
    P(K.rect(bx0, by - 3.4, bx1, by + 3.4), '#6b4a2a', sl=1.4)
    # jambes de chiffons pendantes
    for dx, h in [(-9, 106), (-3, 110), (4, 107), (10, 103)]:
        P(K.poly([(X + dx - 2.6, 96), (X + dx + 2.6, 96), (X + dx + 3.2, h), (X + dx - .5, h - 3), (X + dx - 3.2, h + 1)]), '#57432c' if dx % 2 else '#6b5538', rl=.5, sl=1, edge=.3)
    # corps de sac rapiécé, ceinture de corde
    bd = K.poly([(X - 20, top + 4), (X + 20, top + 4), (X + 16, 98), (X + 9, 94), (X + 3, 100), (X - 4, 94), (X - 10, 100), (X - 16, 95)])
    P(bd, SACK)
    P(K.poly([(X - 15, top + 14), (X - 5, top + 12), (X - 7, top + 24), (X - 16, top + 22)]), SACKD, rl=.3, sl=.6)
    P(K.poly([(X + 3, top + 28), (X + 13, top + 26), (X + 14, top + 38), (X + 5, top + 40)]), '#8a7248', rl=.3, sl=.6)
    K.lines(bd, [[(X - 15, top + 14), (X - 5, top + 12)], [(X + 3, top + 28), (X + 13, top + 26)], [(X - 10, top + 8), (X - 12, 92)], [(X + 8, top + 8), (X + 11, 90)]], '#3a2b1a', .5)
    P(K.rect(X - 18, top + 30, X + 18, top + 35), '#8a7a56', edge=.3)
    K.lines(K.rect(X - 18, top + 30, X + 18, top + 35), [[(X - 14, top + 30), (X - 12, top + 35)], [(X - 4, top + 30), (X - 2, top + 35)], [(X + 6, top + 30), (X + 8, top + 35)]], '#4a3e2a', .5)
    # manches et touffes de paille aux extrémités
    for sd in (-1, 1):
        ex = bx0 if sd < 0 else bx1
        P(K.poly([(X + sd * 18, by - 7), (X + sd * 36, by - 5), (ex + sd * -2 + sd * 0, by - 3), (ex, by + 5), (X + sd * 34, by + 8), (X + sd * 18, by + 8)]), SACK, rl=.8)
        for i in range(7):
            a = (-.9 + i * .3) * (1 if sd > 0 else -1)
            L = 11 + (i % 3) * 3
            P(K.stroke([(ex, by + 1), (ex + sd * (4 + L * .5) * math.cos(a), by + L * math.sin(a) - 1), (ex + sd * (6 + L) * math.cos(a), by + (L + 3) * math.sin(a))], 2.8, .8), STRAW if i % 2 else STRAWL, rl=.3, sl=.4, edge=.15)
    # paille qui déborde du col
    for i in range(6):
        P(K.stroke([(X - 10 + i * 4, top + 6), (X - 11 + i * 4.4, top - 2), (X - 12 + i * 5, top - 7)], 2.6, .8), STRAW if i % 2 else STRAWL, rl=.3, sl=.4, edge=.15)
    # tête de sac, bouche cousue, yeux de braise
    hy = top - 15
    head = K.curve([(X - 13, hy + 2), (X - 11, hy - 10), (X, hy - 14), (X + 11, hy - 10), (X + 13, hy + 2), (X + 8, hy + 12), (X - 8, hy + 12)], 9)
    P(head, '#cdb98c')
    K.lines(head, [[(X - 10, hy + 8), (X - 6, hy + 10)], [(X + 7, hy - 8), (X + 11, hy - 4)]], '#8a7a56', .5)
    for ex in (-5.4, 5.4):
        P(K.poly([(X + ex - 3, hy - 2.2), (X + ex + 3, hy - 3.6), (X + ex + 1, hy + 3.4)]), '#160c08', rl=0, sl=0, edge=0)
        K.dots(K.poly([(X + ex - 3, hy - 2.2), (X + ex + 3, hy - 3.6), (X + ex + 1, hy + 3.4)]), [(X + ex + .2, hy - .5)], 1.3, '#ffb030')
        K.glow(X + ex, hy - .5, 6.2, '#ff8a20', .75)
    zig = [(X - 7, hy + 6.2), (X - 4.5, hy + 8.4), (X - 2, hy + 6.2), (X + .5, hy + 8.4), (X + 3, hy + 6.2), (X + 5.5, hy + 8.4), (X + 7.5, hy + 6.4)]
    K.lines(head, [zig], '#2a1a10', .9)
    for sx in (-5.5, -1, 3.2, 7):
        K.lines(head, [[(X + sx, hy + 5.2), (X + sx, hy + 9.4)]], '#2a1a10', .55)
    # chapeau de feutre déchiré
    P(K.ell(X, hy - 8, 22 if big else 19, 4.4), '#2d2418')
    P(K.poly([(X - 11, hy - 8), (X - 7, hy - 21), (X + 2, hy - 25), (X + 9, hy - 20), (X + 11, hy - 8)]), '#3a2e20')
    P(K.rect(X - 11, hy - 12, X + 11, hy - 9), '#7a3a22', edge=.3)
    if big:
        # couronne de branches carbonisées, chaîne, cape de toile : le maître du moulin
        for ang, L in [(-1.25, 15), (-.75, 21), (-.25, 19), (.25, 20), (.75, 21), (1.25, 15)]:
            ax, ay = X + math.sin(ang) * 8, hy - 20
            bx2, by2 = X + math.sin(ang) * (8 + L * .55), hy - 20 - math.cos(ang) * L
            P(K.stroke([(ax, ay), ((ax + bx2) / 2 + math.sin(ang) * 3, (ay + by2) / 2 + 2), (bx2, by2)], 3.2, 1.0), '#2a1d16', rl=.5, sl=.7, edge=.2)
            K.glow(bx2, by2, 5, '#ff7a20', .7)
        ch = K.stroke([(X - 20, top + 12), (X - 4, top + 24), (X + 6, top + 22), (X + 20, top + 10)], 2.6, 2.6)
        P(ch, '#5a5560', rl=.5, sl=.8, edge=.25)
        P(K.poly([(X - 24, top + 3), (X - 20, top + 3), (X - 22, 100), (X - 30, 96), (X - 27, 78)]), '#4a3a28', rl=.4)
        P(K.poly([(X + 24, top + 3), (X + 20, top + 3), (X + 22, 100), (X + 30, 96), (X + 27, 78)]), '#4a3a28', rl=.4)
    # braises logées dans le sac
    for ex, ey in [(X - 6, top + 16), (X + 6, top + 33), (X - 11, top + 26), (X + 12, top + 14)]:
        K.glow(ex, ey, 3.8, '#ff7a20', .55)


@sprite('epouvantail', 180, 176)
def epouvantail(w=None, h=None):
    K = Kit(w or 180, h or 176, INK, u=1.35, ox=15, oy=3)
    scarecrow(K, False)
    return K.finish(outline=2.4)


@sprite('epouvantail_boss', 276, 244)
def epouvantail_boss(w=None, h=None):
    K = Kit(w or 276, h or 244, INK, u=1.9, ox=22, oy=3)
    scarecrow(K, True)
    return K.finish(outline=2.0)


# ------------------------------------------------------------------ portraits (HUD, fiche de combat)
def _portrait(fn, box):
    im = fn(256, 320)
    return im.crop(box).resize((128, 128), Image.LANCZOS)


@sprite('portrait_g', 128, 128)
def portrait_g(w=None, h=None):
    return _portrait(hero_g, (52, 6, 204, 158))


@sprite('portrait_a', 128, 128)
def portrait_a(w=None, h=None):
    return _portrait(hero_a, (58, 4, 202, 148))


# ------------------------------------------------------------------ décors : arbres morts, pierre du cercle, cloche brisée, ruine
BARK, BARKD = '#403127', '#2c2119'


def _branch(K, pts, w0, w1):
    K.part(K.stroke(pts, w0, w1), BARK, rl=.7, sl=1.5, edge=.25)


@sprite('tree_dead_a', 128, 176)
def tree_dead_a(w=None, h=None):
    K = Kit(w or 128, h or 176, INK, oy=3)
    P = K.part
    for pts, a, b in [([(46, 68), (34, 60), (24, 46), (14, 32), (10, 18)], 7.5, 1.6), ([(24, 46), (16, 46), (8, 41)], 3.2, .9), ([(30, 54), (24, 62), (13, 64)], 3.2, .9),
                      ([(48, 58), (60, 48), (70, 34), (80, 26), (88, 12)], 7.5, 1.6), ([(70, 34), (78, 36), (87, 33)], 3.2, .9), ([(64, 44), (72, 50), (83, 52)], 3.2, .9),
                      ([(45, 48), (42, 34), (46, 20), (43, 6)], 6.5, 1.3), ([(43, 28), (35, 24), (28, 15)], 3.2, .9), ([(46, 20), (54, 16), (58, 7)], 2.8, .8)]:
        _branch(K, pts, a, b)
    for pts, a, b in [([(46, 112), (38, 116), (29, 120)], 7, 1.6), ([(54, 112), (63, 117), (74, 120)], 7, 1.6)]:
        _branch(K, pts, a, b)
    tr = K.stroke([(50, 119), (52, 100), (46, 82), (48, 62), (45, 46)], 17, 9)
    P(tr, BARK, rl=1.2, sl=2.6)
    K.lines(tr, [[(46, 112), (47, 92)], [(52, 106), (51, 84)], [(47, 74), (48, 56)]], BARKD, .7)
    K.lines(tr, [[(43, 104), (44.5, 76)]], '#8b867c', .9, 140)
    P(K.ell(49, 88, 3.8, 6.4), '#110b09', rl=0, sl=0, edge=.3)
    return K.finish(outline=2.4)


@sprite('tree_dead_b', 128, 176)
def tree_dead_b(w=None, h=None):
    K = Kit(w or 128, h or 176, INK, oy=3)
    P = K.part
    for pts, a, b in [([(58, 70), (48, 56), (40, 38), (31, 22)], 8, 1.8), ([(40, 38), (31, 38), (23, 33)], 3.4, 1), ([(46, 52), (38, 56), (30, 54)], 3, .9),
                      ([(60, 66), (70, 54), (75, 40), (73, 28)], 8, 4.5), ([(72, 44), (80, 44), (88, 38)], 3.2, .9), ([(66, 54), (74, 60), (84, 60)], 3, .9)]:
        _branch(K, pts, a, b)
    for pts in [[(44, 48), (43, 60), (45, 74)], [(37, 38), (36, 50), (37.5, 60)], [(50, 56), (50.5, 68), (49, 80)]]:
        P(K.stroke(pts, 1.8, .8), '#5d6e4b', rl=.3, sl=.5, edge=.15)
    tr = K.stroke([(46, 119), (48, 100), (56, 82), (60, 64)], 19, 11)
    P(tr, BARK, rl=1.2, sl=2.6)
    K.lines(tr, [[(46, 112), (50, 92)], [(53, 108), (57, 84)], [(56, 76), (59, 66)]], BARKD, .7)
    K.lines(tr, [[(43, 106), (47, 84)]], '#8b867c', .9, 140)
    P(K.ell(54, 92, 4.4, 7), '#0e0908', rl=0, sl=0, edge=.3)
    for ex in (52.3, 56.1):
        K.dots(K.ell(54, 92, 4.4, 7), [(ex, 90.4)], 1.0, '#ffc050')
        K.glow(ex, 90.4, 3.6, '#ff9a30', .8)
    for pts, a, b in [([(46, 112), (37, 116), (28, 120)], 7, 1.6), ([(55, 112), (64, 117), (76, 120)], 7, 1.6)]:
        _branch(K, pts, a, b)
    return K.finish(outline=2.4)


@sprite('menhir', 112, 176)
def menhir(w=None, h=None):
    K = Kit(w or 112, h or 176, INK, oy=4)
    P = K.part
    P(K.curve([(10, 142), (20, 136), (50, 134), (80, 136), (92, 144), (70, 148), (30, 148)], 8), '#8f8b83', rl=1, sl=1.6)
    for x_, y_, r_ in [(14, 142, 3.6), (86, 143, 3.2), (24, 147, 2.4)]:
        P(K.ell(x_, y_, r_, r_ * .7), '#6c6a68', rl=.5, sl=.8, edge=.2)
    st = K.poly([(24, 142), (20, 112), (26, 70), (34, 34), (46, 10), (57, 6), (67, 26), (75, 64), (81, 104), (84, 142)])
    P(st, '#5b5d68', rl=2, sl=4)
    K.lines(st, [[(30, 120), (36, 104)], [(66, 40), (72, 70)], [(28, 86), (24, 78)], [(70, 112), (76, 124)]], '#2e2f38', .6)
    for x_, y_, r_ in [(28, 138, 7), (40, 142, 6), (72, 140, 6)]:
        K.over(K.ell(x_, y_, r_, r_ * .7), st, '#4a6a3a', 235)
    # fissure par laquelle suinte la braise
    crack = K.poly([(52, 13), (50, 34), (55, 52), (49, 70), (54, 92), (50, 112), (53, 140), (57, 140), (54, 112), (58, 92), (53, 70), (59, 52), (55, 34), (57, 13)])
    P(crack, '#150e10', rl=0, sl=0, edge=0)
    # runes gravées sur la face claire
    K.lines(st, [[(33, 46), (37.5, 55), (42, 46)], [(37.5, 55), (37.5, 66)]], '#c9a870', .8, 210)
    K.lines(st, [[(33, 80), (43, 80)], [(38, 75), (38, 94)], [(33, 86), (43, 93)]], '#c9a870', .8, 210)
    ring = [(38 + 5 * math.cos(i / 12 * 6.283), 112 + 5 * math.sin(i / 12 * 6.283)) for i in range(13)]
    K.lines(st, [ring], '#c9a870', .8, 210)
    for y_ in (30, 52, 74, 96, 118):
        K.glow(53, y_, 11, '#ff9a40', .5)
    K.glow(38, 60, 9, '#ffb060', .22)
    return K.finish(outline=2.3)


def _rot(pts, a, ox, oy):
    c, s = math.cos(a), math.sin(a)
    return [(ox + x * c - y * s, oy + x * s + y * c) for x, y in pts]


@sprite('cloche', 128, 122)
def cloche(w=None, h=None):
    """Cloche de Cendrebourg : tombée, fendue, sans battant ; joug de bois brisé. Dressée et penchée : lisible dès la taille d'une case."""
    K = Kit(w or 128, h or 122, INK, oy=6)
    P = K.part
    a, ox, oy = -.2, 50, 70
    T = lambda pts: _rot(pts, a, ox, oy)
    P(K.curve([(8, 72), (22, 66), (50, 64), (80, 66), (92, 72), (78, 78), (22, 78)], 8), '#5a5048', rl=.8, sl=1.4)
    # joug : poutre brisée au-dessus de la couronne
    P(K.poly(T([(-17, -62), (14, -60), (18, -55), (15, -51), (-16, -51), (-20, -57)])), '#6b4a2a', sl=1.2)
    P(K.poly(T([(14, -60), (21, -66), (19, -57)])), '#8a6a44', edge=.2, sl=.4, rl=.3)
    P(K.poly(T([(-20, -57), (-26, -61), (-22, -52)])), '#8a6a44', edge=.2, sl=.4, rl=.3)
    P(K.ell(*T([(0, -56)])[0], 3, 3), '#4a4650', rl=.5, sl=.8, edge=.2)
    # corps de bronze patiné
    body = K.curve(T([(0, -52), (7, -50), (11, -42), (13, -30), (15, -18), (20, -8), (28, -2), (30, 0), (-30, 0), (-28, -2), (-20, -8), (-15, -18), (-13, -30), (-11, -42), (-7, -50)]), 10)
    P(body, '#8a6232', rl=2, sl=4)
    K.lines(body, [T([(-8, -46), (-11, -30), (-16, -12), (-23, -3)]), T([(8, -46), (11, -30), (16, -12), (23, -3)])], '#c8924a', .8, 150)
    K.over(K.curve(T([(-13, -44), (-3, -48), (2, -36), (-5, -20), (-14, -22)]), 8), body, '#4a8070', 150)
    K.over(K.curve(T([(8, -22), (18, -12), (22, -3), (10, -2)]), 8), body, '#4a8070', 135)
    # collier de lèvre plus clair
    lipb = K.poly(T([(-30, 0), (30, 0), (28.6, -6), (-28.6, -6)]))
    P(lipb, '#a87a3e', rl=1, sl=1.6)
    # fente de haut en bas : la cloche a sonné une dernière fois
    K.lines(body, [T([(9, 0), (6, -12), (12, -24), (7, -36), (10, -47)])], '#0f0909', 1.2)
    K.lines(body, [T([(10, 0), (8, -9), (13, -20)])], '#c8924a', .5, 120)
    # bouche : ombre sous la lèvre
    P(K.poly(T([(-26, 0), (26, 0), (22, 4), (-22, 4)])), '#171010', rl=0, sl=0, edge=.2)
    return K.finish(outline=2.3)


@sprite('ruine', 172, 148)
def ruine(w=None, h=None):
    K = Kit(w or 172, h or 148, INK, u=1.6, ox=3.5, oy=6)
    P = K.part
    STONE = '#6e6c66'
    P(K.curve([(3, 74), (14, 67), (40, 63), (70, 65), (92, 70), (97, 76), (60, 79), (14, 79)], 8), '#55514a', rl=1, sl=1.6)
    wall = K.poly([(28, 72), (28, 40), (64, 40), (64, 72)])
    P(wall, '#575550', rl=1, sl=2)
    P(K.curve([(36, 72), (36, 54), (43, 46), (52, 46), (58, 54), (58, 72)], 8), '#14100f', rl=0, sl=0, edge=.3)
    pl = K.poly([(8, 74), (8, 22), (13, 15), (19, 19), (25, 9), (31, 17), (31, 74)])
    P(pl, STONE, rl=1.6, sl=3)
    pr = K.poly([(62, 74), (62, 38), (67, 33), (73, 37), (79, 29), (85, 36), (86, 74)])
    P(pr, STONE, rl=1.6, sl=3)
    arch = K.stroke([(25, 28), (32, 15), (46, 9), (58, 14), (64, 24)], 10, 7)
    P(arch, '#7b7872', rl=1.4, sl=2.4)
    for within in (pl, pr, wall):
        K.lines(within, [[(0, y_), (100, y_)] for y_ in range(28, 76, 8)], '#2f2d2c', .5)
    K.lines(pl, [[(14, 28), (14, 36)], [(22, 36), (22, 44)], [(14, 44), (14, 52)], [(24, 52), (24, 60)], [(14, 60), (14, 68)]], '#2f2d2c', .5)
    K.lines(pr, [[(70, 40), (70, 48)], [(78, 48), (78, 56)], [(70, 56), (70, 64)], [(80, 64), (80, 72)]], '#2f2d2c', .5)
    K.lines(arch, [[(29, 21), (35, 27)], [(37, 12), (41, 19)], [(47, 8), (47, 16)], [(56, 12), (53, 19)], [(63, 20), (58, 25)]], '#2f2d2c', .5)
    K.over(K.curve([(8, 20), (20, 16), (30, 24), (26, 34), (10, 30)], 8), pl, '#3f5a30', 220)
    for pts in [[(40, 13), (38, 24), (41, 33)], [(52, 11), (55, 22), (51, 31)], [(14, 40), (12, 52)]]:
        P(K.stroke(pts, 1.6, .8), '#3f5a30', rl=.3, sl=.4, edge=.15)
    for pts in [[(12, 74), (24, 72), (25, 77), (10, 78)], [(72, 73), (84, 71), (86, 77), (70, 78)], [(40, 76), (52, 74), (54, 79), (38, 79)]]:
        P(K.poly(pts), '#5f5c56', rl=.8, sl=1.2, edge=.3)
    return K.finish(outline=2.3)


# ------------------------------------------------------------------ pack et aperçu
def pack():
    names = sorted(f[:-4] for f in os.listdir(OUT) if f.endswith('.png'))
    rows = []
    for n in names:
        b = open(os.path.join(OUT, n + '.png'), 'rb').read()
        rows.append("%s:'data:image/png;base64,%s'" % (n, base64.b64encode(b).decode()))
    hdr = ("/* GÉNÉRÉ par tools/make_sprites.py — ne pas modifier à la main (relancer l'outil).\n"
           "   Contient les PNG de assets/sprites/ en data: URI : le jeu en un seul fichier (dist/morvane.html) et index.html (file://) n'ont ainsi aucun fichier d'image à aller chercher. */\n")
    open(os.path.join(ROOT, 'src', 'data', 'sprites-pack.js'), 'w', encoding='utf-8').write(hdr + 'const ARTPK={\n' + ',\n'.join(rows) + '};\n')
    tot = sum(os.path.getsize(os.path.join(OUT, n + '.png')) for n in names)
    print('pack : %d images, %.1f Ko de PNG' % (len(names), tot / 1024))


def preview(path, ids, maxw=1180):
    """Planche d'aperçu (hors jeu) : sprites en taille réelle sur un fond de combat, lignes qui reviennent à la ligne."""
    ims = [Image.open(os.path.join(OUT, n + '.png')).convert('RGBA') for n in ids]
    pad, rows, x, y, rh = 14, [], 14, 14, 0
    for im in ims:
        if x + im.width + pad > maxw:
            x, y, rh = 14, y + rh + pad, 0
        rows.append((im, x, y)); x += im.width + pad; rh = max(rh, im.height)
    W, H = maxw, y + rh + pad
    sheet = Image.new('RGBA', (W, H))
    for yy in range(H):
        t = yy / H
        sheet.paste((int(34 - 8 * t), int(26 - 6 * t), int(44 - 10 * t), 255), (0, yy, W, yy + 1))
    for im, x, y in rows:
        sheet.alpha_composite(im, (x, y))
    sheet.convert('RGB').quantize(colors=160, method=Image.MEDIANCUT, dither=Image.FLOYDSTEINBERG).save(path, optimize=True)


if __name__ == '__main__':
    a = sys.argv[1:]
    prev = None
    if '--preview' in a:
        i = a.index('--preview')
        prev = a[i + 1]
        del a[i:i + 2]
    os.makedirs(OUT, exist_ok=True)
    if '--pack-only' not in a:
        todo = [x for x in a if not x.startswith('--')] or list(REG)
        for n in todo:
            fn, w, h, colors = REG[n]
            im = fn(w, h)
            save(im, os.path.join(OUT, n + '.png'), colors)
            print('  %-18s %dx%d  %5.1f Ko' % (n, w, h, os.path.getsize(os.path.join(OUT, n + '.png')) / 1024))
    pack()
    if prev:
        preview(prev, [x for x in a if x in REG] or list(REG))
