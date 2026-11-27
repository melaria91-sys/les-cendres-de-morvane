#!/usr/bin/env python3
"""Boîte à outils de dessin des sprites des Cendres de Morvane (Pillow + numpy, hors jeu : le jeu n'en dépend pas).

Style « aplats facettés, contour d'encre » : chaque pièce est un aplat avec un liseré de lumière froide en haut à gauche, une bande d'ombre
violacée en bas à droite et un fin trait de séparation ; l'ensemble reçoit un contour d'encre épais et un léger dégradé de valeur.
Même logique que les rochers et les arbres déjà dessinés dans le jeu (facette claire à gauche, sombre à droite).

Espace de dessin : 100 unités de large (la hauteur suit le ratio du sprite), origine en haut à gauche, y vers le bas.
Rendu à ×SS puis réduit : bords lissés sans dépendre du navigateur."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

SS = 4                      # suréchantillonnage
COOL = (172, 190, 228)      # lumière lunaire (haut gauche)
DEEP = (28, 12, 38)         # ombre violacée (bas droite)


def rgb(c):
    if isinstance(c, tuple):
        return c
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    a, b = rgb(a), rgb(b)
    return tuple(int(round(x + (y - x) * t)) for x, y in zip(a, b))


def lit(c, t=.3):
    return mix(c, COOL, t)


def dim(c, t=.4):
    return mix(c, DEEP, t)


def spline(pts, closed=True, n=10):
    """Courbe de Catmull-Rom passant par les points : formes organiques sans écrire de béziers."""
    P = [tuple(p) for p in pts]
    P = ([P[-1]] + P + [P[0], P[1]]) if closed else ([P[0]] + P + [P[-1]])
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for j in range(n):
            t = j / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3) for d in (0, 1)))
    if not closed:
        out.append(tuple(pts[-1]))
    return out


def ellipse_pts(cx, cy, rx, ry, rot=0., n=48):
    c, s = math.cos(rot), math.sin(rot)
    return [(cx + rx * math.cos(a) * c - ry * math.sin(a) * s, cy + rx * math.cos(a) * s + ry * math.sin(a) * c) for a in (2 * math.pi * i / n for i in range(n))]


class Kit:
    def __init__(s, w, h, ink='#130d16', u=None, ox=0., oy=0.):
        """w, h : taille du PNG ; u : pixels par unité de dessin (défaut w/100) ; ox, oy : décalage du dessin (marges pour que rien ne touche le bord)."""
        s.w, s.h = w, h
        s.k = (u if u else w / 100.0) * SS
        s.ox, s.oy = ox, oy
        s.W, s.H = w * SS, h * SS
        s.img = Image.new('RGBA', (s.W, s.H), (0, 0, 0, 0))
        s.union = Image.new('L', (s.W, s.H), 0)
        s.fx = Image.new('RGBA', (s.W, s.H), (0, 0, 0, 0))
        s.ink = rgb(ink)

    # ---------- masques
    def _blank(s):
        return Image.new('L', (s.W, s.H), 0)

    def poly(s, pts):
        m = s._blank()
        ImageDraw.Draw(m).polygon([((x + s.ox) * s.k, (y + s.oy) * s.k) for x, y in pts], fill=255)
        return m

    def curve(s, pts, n=10):
        return s.poly(spline(pts, True, n))

    def ell(s, cx, cy, rx, ry, rot=0.):
        return s.poly(ellipse_pts(cx, cy, rx, ry, rot))

    def rect(s, x0, y0, x1, y1):
        return s.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])

    def stroke(s, pts, w0, w1=None, smooth=True):
        """Trait épais à largeur variable (queues, lianes, membres) : disques posés le long de la courbe."""
        w1 = w0 if w1 is None else w1
        path = spline(pts, False, 14) if smooth and len(pts) > 2 else list(pts)
        if not (smooth and len(pts) > 2):  # densifie un simple segment
            d = []
            for a, b in zip(path[:-1], path[1:]):
                for j in range(24):
                    d.append((a[0] + (b[0] - a[0]) * j / 24, a[1] + (b[1] - a[1]) * j / 24))
            path = d + [path[-1]]
        m = s._blank()
        dr = ImageDraw.Draw(m)
        n = len(path)
        for i, (x, y) in enumerate(path):
            r = (w0 + (w1 - w0) * i / max(1, n - 1)) / 2 * s.k
            X, Y = (x + s.ox) * s.k, (y + s.oy) * s.k
            dr.ellipse([X - r, Y - r, X + r, Y + r], fill=255)
        return m

    @staticmethod
    def shift(m, dx, dy):
        o = Image.new('L', m.size, 0)
        o.paste(m, (int(dx), int(dy)))
        return o

    @staticmethod
    def both(*ms):
        o = ms[0]
        for m in ms[1:]:
            o = ImageChops.lighter(o, m)
        return o

    @staticmethod
    def cut(a, b):
        return ImageChops.subtract(a, b)

    @staticmethod
    def inter(a, b):
        return ImageChops.multiply(a, b)

    # ---------- peinture
    def _paint(s, mask, col, a=255):
        if a != 255:
            mask = mask.point(lambda v: v * a // 255)
        s.img.paste(Image.new('RGBA', (s.W, s.H), tuple(col) + (255,)), (0, 0), mask)

    def part(s, mask, base, rl=1.4, sl=2.6, edge=.45, lt=.30, dk=.42, line=.72):
        """Aplat + liseré de lumière (haut gauche) + bande d'ombre (bas droite) + trait de séparation."""
        k = s.k
        col = rgb(base)
        s.union = ImageChops.lighter(s.union, mask)
        s._paint(mask, col)

        def off(m, dx, dy):
            return s.shift(m, round(dx * k), round(dy * k))
        if sl:
            s._paint(ImageChops.subtract(mask, off(mask, -sl, -sl)), dim(col, dk))
        if rl:
            s._paint(ImageChops.subtract(mask, off(mask, rl, rl)), lit(col, lt))
        if edge:
            sz = max(3, int(round(edge * k * 2)) | 1)
            s._paint(ImageChops.subtract(mask, mask.filter(ImageFilter.MinFilter(sz))), dim(col, line))
        return mask

    def over(s, mask, within, col, a=255):
        """Peint `col` seulement là où `mask` recouvre `within` (motifs, taches, cicatrices)."""
        s._paint(ImageChops.multiply(mask, within), rgb(col), a)

    def lines(s, within, segs, col, w=.5, a=255):
        """Traits (paille, poils, fissures) découpés par la forme `within`."""
        m = s._blank()
        dr = ImageDraw.Draw(m)
        for p in segs:
            dr.line([((x + s.ox) * s.k, (y + s.oy) * s.k) for x, y in p], fill=255, width=max(1, int(round(w * s.k))), joint='curve')
        s.over(m, within, col, a)

    def dots(s, within, pts, r, col, a=255):
        m = s._blank()
        dr = ImageDraw.Draw(m)
        for x, y in pts:
            dr.ellipse([(x + s.ox - r) * s.k, (y + s.oy - r) * s.k, (x + s.ox + r) * s.k, (y + s.oy + r) * s.k], fill=255)
        s.over(m, within, col, a)

    def glow(s, x, y, r, col, a=.9, hard=0.0):
        """Halo radial (yeux, braises) posé APRÈS le contour : il peut déborder de la silhouette."""
        k = s.k
        yy, xx = np.mgrid[0:s.H, 0:s.W].astype(np.float32)
        d = np.sqrt((xx - (x + s.ox) * k) ** 2 + (yy - (y + s.oy) * k) ** 2) / (r * k)
        al = np.clip(1 - d, 0, 1) ** (2.2 - hard) * a
        lay = np.zeros((s.H, s.W, 4), np.float32)
        lay[..., 0], lay[..., 1], lay[..., 2] = rgb(col)
        lay[..., 3] = al * 255
        s.fx = Image.alpha_composite(s.fx, Image.fromarray(lay.astype(np.uint8), 'RGBA'))

    # ---------- finition
    @staticmethod
    def dilate(mask, r):
        out = mask.copy()
        for i in range(24):
            a = 2 * math.pi * i / 24
            out = ImageChops.lighter(out, Kit.shift(mask, round(r * math.cos(a)), round(r * math.sin(a))))
        return out

    def finish(s, outline=2.3, grad=(1.08, .82), tint=None):
        arr = np.asarray(s.img).astype(np.float32)
        g = np.linspace(grad[0], grad[1], s.H, dtype=np.float32)[:, None, None]
        arr[..., :3] *= g
        if tint:  # teinte d'ambiance légère (r, v, b, force)
            t = np.array(tint[:3], np.float32)
            arr[..., :3] = arr[..., :3] * (1 - tint[3]) + t * tint[3]
        body = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA')
        ol = s.dilate(s.union, outline * s.k)
        base = Image.new('RGBA', (s.W, s.H), (0, 0, 0, 0))
        base.paste(Image.new('RGBA', (s.W, s.H), s.ink + (255,)), (0, 0), ol)
        out = Image.alpha_composite(Image.alpha_composite(base, body), s.fx)
        return out.resize((s.w, s.h), Image.LANCZOS)


def save(im, path, colors=0):
    """PNG ; `colors` > 0 : palette réduite (fichiers plus légers, aplats sans dégradé visible)."""
    if colors:
        q = im.quantize(colors=colors, method=Image.FASTOCTREE, dither=Image.NONE)
        q.save(path, optimize=True)
    else:
        im.save(path, optimize=True)
