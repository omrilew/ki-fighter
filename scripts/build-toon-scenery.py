#!/usr/bin/env python3
"""Cartoon scenery for the open world (overworld.js).

Chunky toon style: every shape is painted back to front with its own bold
dark outline, a flat base tone, a shadow crescent on the lower right and a
soft highlight on the upper left (light from the top-left). Canopies are
piles of round puffs, so the outlines between puffs read like the reference.

Drawn at SS source px per world px, then downsampled to PX for smooth edges.

Output: assets/scenery-atlas.png, assets/scenery-atlas.json and
        assets/scenery-atlas.js (window.KiSceneryAtlas = {px, style, sprites})
  sprites: {name: {rect:[x,y,w,h], world:[w,h], foot:[x,y], solid: radius in world px}}
Deterministic (fixed seeds). Usage: python3 scripts/build-toon-scenery.py
"""
import json, math, random
from PIL import Image, ImageDraw, ImageFilter

PX = 4            # atlas px per world px
SS = 10           # drawing px per world px (downsampled to PX)
OL = 0.9          # outline width in world px
INK = (52, 34, 30, 255)


def hx(h, a=255):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)


class Toon:
    """A sprite canvas in world units; origin at the foot (bottom centre)."""

    def __init__(s, w, h):
        s.w, s.h = w, h
        s.im = Image.new('RGBA', (int(w * SS), int(h * SS)), (0, 0, 0, 0))
        s.d = ImageDraw.Draw(s.im)

    def P(s, x, y):           # world (foot-relative) -> canvas px
        return ((x + s.w / 2) * SS, (s.h + y) * SS)

    def _mask(s, kind, args):
        m = Image.new('L', s.im.size, 0); d = ImageDraw.Draw(m)
        if kind == 'ell':
            x, y, rx, ry = args
            (a, b), (c, e) = s.P(x - rx, y - ry), s.P(x + rx, y + ry)
            d.ellipse([a, b, c, e], fill=255)
        else:
            d.polygon([s.P(*p) for p in args], fill=255)
        return m

    def shape(s, kind, args, base, shade=None, light=None, ol=OL, crescent=.32, hl=True):
        """Outline, fill, lower-right shadow crescent, upper-left highlight."""
        m = s._mask(kind, args)
        if ol > 0:
            grow = m.filter(ImageFilter.MaxFilter(int(ol * SS) * 2 + 1))
            s.im.paste(Image.new('RGBA', s.im.size, INK), (0, 0), grow)
        s.im.paste(Image.new('RGBA', s.im.size, base), (0, 0), m)
        if kind == 'ell':
            x, y, rx, ry = args
            if shade:
                lit = s._mask('ell', (x - rx * crescent, y - ry * crescent, rx, ry))
                cres = Image.composite(Image.new('L', m.size, 0), m, lit)
                s.im.paste(Image.new('RGBA', s.im.size, shade), (0, 0), cres)
            if light and hl:
                hm = s._mask('ell', (x - rx * .38, y - ry * .42, rx * .34, ry * .24))
                hm = Image.composite(hm, Image.new('L', m.size, 0), m)
                s.im.paste(Image.new('RGBA', s.im.size, light), (0, 0), hm)
        elif shade:
            # polygons: shade the right part (x > centroid) for a cel split
            xs = [p[0] for p in args]; cx = sum(xs) / len(xs)
            right = s._mask('poly', [(cx + (max(xs) - cx) * .15, -999), (999, -999), (999, 999), (cx + (max(xs) - cx) * .15, 999)])
            right = Image.composite(right, Image.new('L', m.size, 0), m)
            s.im.paste(Image.new('RGBA', s.im.size, shade), (0, 0), right)
        return s

    def ell(s, x, y, rx, ry, base, shade=None, light=None, **k):
        return s.shape('ell', (x, y, rx, ry), base, shade, light, **k)

    def poly(s, pts, base, shade=None, **k):
        return s.shape('poly', pts, base, shade, None, **k)

    def line(s, pts, width, col, ol=OL):
        """A thick outlined stroke (branches, stems)."""
        P = [s.P(*p) for p in pts]
        if ol > 0:
            s.d.line(P, fill=INK, width=int((width + ol * 2) * SS), joint='curve')
            for p in (P[0], P[-1]):
                r = (width / 2 + ol) * SS; s.d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=INK)
        s.d.line(P, fill=col, width=int(width * SS), joint='curve')
        r = width / 2 * SS
        for p in P[1:-1] + [P[-1]]:
            s.d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=col)
        return s

    def done(s):
        return s.im.resize((round(s.w * PX), round(s.h * PX)), Image.LANCZOS)


# ------------------------------------------------------------ palettes
LEAF = {
    'green': ('#5fbf3f', '#3f9a33', '#9be064'),
    'deep': ('#3f9d4a', '#2c7a3c', '#79c96a'),
    'lime': ('#8fd14a', '#69ad35', '#c4ee7c'),
    'orange': ('#f29a38', '#d0702a', '#ffc76a'),
    'purple': ('#a46ad6', '#7c4bb3', '#cfa2f0'),
    'pink': ('#f5a6c8', '#d97aa6', '#ffd6e8'),
    'teal': ('#4fb8a0', '#348f7d', '#8fe0c8'),
    'pine': ('#2f9a5c', '#1f7445', '#5cc67f'),
}
BARK = ('#8a5a36', '#6a4128')
STONE = ('#a9adb8', '#7f8593', '#d6d9e0')


def pal(name):
    a, b, c = LEAF[name]; return hx(a), hx(b), hx(c)


def trunk(t, h, w=3.2, col=BARK, lean=0):
    t.poly([(-w / 2, 0), (w / 2, 0), (w * .38 + lean, -h), (-w * .38 + lean, -h)], hx(col[0]), hx(col[1]))
    # root flare
    t.ell(0, -.4, w * .85, 1.1, hx(col[0]), hx(col[1]), ol=OL, hl=False)


def puffy(t, cx, cy, rx, ry, leaf, n=7, seed=1, top=True):
    """A rounded canopy: a pile of puffs, back (top) to front (bottom)."""
    rnd = random.Random(seed)
    base, shade, light = pal(leaf)
    puffs = []
    for i in range(n):
        a = rnd.uniform(0, math.tau); r = rnd.uniform(.25, .62)
        px, py = cx + math.cos(a) * rx * r, cy + math.sin(a) * ry * r
        s = rnd.uniform(.42, .58)
        puffs.append((py, px, rx * s, ry * s))
    puffs.append((cy - ry * .25, cx, rx * .62, ry * .6))       # crown
    puffs.append((cy + ry * .28, cx - rx * .3, rx * .5, ry * .46))
    puffs.append((cy + ry * .3, cx + rx * .32, rx * .5, ry * .46))
    for py, px, r1, r2 in sorted(puffs):
        t.ell(px, py, r1, r2, base, shade, light)


def round_tree(leaf, w, h, seed, trunk_h=.3, n=7, bark=BARK, slim=1.0):
    t = Toon(w, h)
    th = h * trunk_h
    trunk(t, th + 4, w=max(2.8, w * .1), col=bark)
    ry = (h - th) * .5 * .8; rx = w * .5 * .78 * slim
    puffy(t, 0, -th - ry * 1.05, rx, ry, leaf, n, seed)
    return t


def conifer(w, h, leaf='pine', snow=False, seed=3):
    t = Toon(w, h)
    trunk(t, h * .18, w=3)
    base, shade, light = pal(leaf)
    tiers = 4
    for i in range(tiers):
        y0 = -h * .12 - i * h * .2; y1 = y0 - h * .36
        half = w * .5 * (1 - i * .2)
        pts = [(-half, y0), (0, y1), (half, y0)]
        # rounded bottom edge: a flat ellipse under the triangle
        t.ell(0, y0 - 1, half * .92, 2.2, base, shade, light, hl=False)
        t.poly(pts, base, shade)
        if snow:
            t.poly([(-half * .55, y1 + (y0 - y1) * .45), (0, y1 + .6), (half * .55, y1 + (y0 - y1) * .45), (0, y1 + (y0 - y1) * .3)], hx('#f4f8ff'), hx('#cfdcef'), ol=0)
    return t


def palm(w, h):
    t = Toon(w, h)
    pts = [(0, 0), (1, -h * .28), (2.5, -h * .48), (4, -h * .6)]
    t.line(pts, 3.2, hx('#b07a45'))
    for i in range(1, 6):   # trunk rings
        x, y = pts[min(3, i * 3 // 5)]
        yy = -h * .12 * i
        t.d.line([t.P(1.5 * i / 2 - 1.8 + i * .5, yy), t.P(1.5 * i / 2 + 1.4 + i * .5, yy - .4)], fill=hx('#7d5330'), width=int(.5 * SS))
    top = (4, -h * .6)
    base, shade, light = pal('green')
    fronds = []
    for a in (195, 235, 300, 345, 25, 150):
        r = math.radians(a); L = w * .4
        for k in range(1, 6):
            f = k / 5
            x = top[0] + math.cos(r) * L * f
            y = top[1] + math.sin(r) * L * .45 * f - 6 * f + 9 * f * f   # rises, then droops
            fronds.append((y, x, 5.2 * (1.1 - f * .5), 2.8 * (1.1 - f * .45)))
    for y, x, rx, ry in sorted(fronds):
        t.ell(x, y, rx, ry, base, shade, light, hl=rx > 3.4)
    t.ell(top[0], top[1] + 1.5, 1.6, 1.5, hx('#8a5a36'), hx('#6a4128'), hl=False)
    return t


def deadtree(w, h, seed):
    t = Toon(w, h)
    rnd = random.Random(seed)
    col = hx('#8b6a54')
    t.line([(0, 0), (0, -h * .45), (1, -h * .7)], 3.6, col)
    for side in (-1, 1, -1, 1):
        y = -h * rnd.uniform(.4, .75)
        t.line([(0, y), (side * w * .22, y - 5), (side * w * .36, y - 11)], 1.6, col)
    t.line([(1, -h * .7), (-3, -h * .9)], 1.4, col)
    return t


def boulder(w, h, base='stone', moss=False, ice=False, seed=5):
    t = Toon(w, h)
    cols = {'stone': STONE, 'ice': ('#bfe6f5', '#8cc3dc', '#eefaff'), 'sand': ('#e0a25c', '#bd7b3e', '#f6cc8e')}[('ice' if ice else base)]
    b, s, l = (hx(c) for c in cols)
    rnd = random.Random(seed)
    parts = [(-w * .2, -h * .38, w * .3, h * .34), (w * .18, -h * .32, w * .28, h * .3), (0, -h * .5, w * .32, h * .4), (-w * .05, -h * .22, w * .26, h * .22)]
    for x, y, rx, ry in sorted(parts, key=lambda p: p[1]):
        t.ell(x, y, rx, ry, b, s, l)
        if moss:
            t.ell(x - rx * .1, y - ry * .55, rx * .6, ry * .3, hx('#6cc04a'), hx('#4d9a36'), hx('#a6e27a'), ol=0)
    return t


def menhir(w, h):
    t = Toon(w, h)
    b, s, l = (hx(c) for c in STONE)
    t.poly([(-w * .42, 0), (-w * .5, -h * .55), (-w * .2, -h * .97), (w * .25, -h * .9), (w * .45, -h * .5), (w * .4, 0)], b, s)
    t.ell(-w * .18, -h * .7, w * .12, h * .1, l, ol=0, hl=False)
    return t


def hoodoo(w, h, stacks=3, seed=4):
    t = Toon(w, h)
    b, s, l = hx('#e08a50'), hx('#b8643a'), hx('#f6b27a')
    y = 0
    for i in range(stacks):
        r = w * .5 * (1 - i * .12); hh = h / stacks
        t.ell(0, y - hh * .62 - OL, r * .9, hh * .6, b, s, l)
        y -= hh * .78
    return t


def cactus(w, h):
    t = Toon(w, h)
    b, s, l = pal('green')
    t.line([(-w * .32, -h * .35), (-w * .32, -h * .55)], 3, b)
    t.line([(-w * .32, -h * .35), (0, -h * .35)], 3, b, ol=0)
    t.line([(w * .3, -h * .5), (w * .3, -h * .72)], 3, b)
    t.line([(w * .3, -h * .5), (0, -h * .5)], 3, b, ol=0)
    t.poly([(-w * .2, 0), (-w * .2, -h * .8), (0, -h * .88), (w * .2, -h * .8), (w * .2, 0)], b, s)
    t.ell(0, -h * .8, w * .2, h * .08, b, s, l, ol=0)
    t.ell(0, -h * .9, 1.3, 1.1, hx('#ff6f9a'), hx('#d84a78'), ol=.5, hl=False)
    return t


def crystal(w, h):
    t = Toon(w, h)
    b, s = hx('#6fe3ff'), hx('#2fa9d6')
    for x, hh, ww in ((-w * .25, .7, .22), (w * .25, .6, .2), (0, 1, .28)):
        t.poly([(x - w * ww, 0), (x - w * ww * .8, -h * hh * .75), (x, -h * hh), (x + w * ww * .8, -h * hh * .75), (x + w * ww, 0)], b, s)
    t.ell(-w * .05, -h * .62, 1, 2.4, hx('#e8fbff'), ol=0, hl=False)
    return t


def sunflowers(w, h):
    t = Toon(w, h)
    for x, hh in ((-w * .25, .8), (w * .22, .95), (0, .7)):
        t.line([(x, 0), (x, -h * hh)], 1.1, hx('#4f9a35'))
        t.ell(x + 1.4, -h * hh * .5, 1.8, .9, hx('#5fbf3f'), ol=.5, hl=False)
        t.ell(x, -h * hh, 3.4, 3.1, hx('#ffd23a'), hx('#e8a91c'), hx('#fff08a'))
        t.ell(x, -h * hh, 1.4, 1.3, hx('#7a4a26'), ol=0, hl=False)
    return t


def reeds(w, h):
    t = Toon(w, h)
    for i, x in enumerate((-w * .3, -w * .1, w * .12, w * .32)):
        hh = h * (.75 + .25 * ((i * 7) % 3) / 2)
        t.line([(x, 0), (x + 1, -hh)], .9, hx('#7fbf4a'), ol=.5)
        if i % 2 == 0:
            t.ell(x + 1, -hh + 1.5, .9, 2.2, hx('#8a5a36'), ol=.5, hl=False)
    return t


def fern(w, h):
    t = Toon(w, h)
    b, s, l = pal('lime')
    for a in (-60, -25, 25, 60, 0):
        r = math.radians(a - 90); L = h * .95
        tip = (math.cos(r) * L * .9, math.sin(r) * L)
        t.poly([(0, 0), (tip[0] * .5 - 1.6, tip[1] * .55), tip, (tip[0] * .5 + 1.6, tip[1] * .55)], b, s)
    return t


def mushrooms(w, h):
    t = Toon(w, h)
    for x, s in ((-w * .22, .8), (w * .2, 1)):
        t.poly([(x - 1.1 * s, 0), (x - .9 * s, -h * .5 * s), (x + .9 * s, -h * .5 * s), (x + 1.1 * s, 0)], hx('#f6ead2'), hx('#d8c6a4'))
        t.ell(x, -h * .55 * s, 3.4 * s, 2.4 * s, hx('#e8483e'), hx('#bd2f2a'), hx('#ff8a7a'))
        t.ell(x - 1.2 * s, -h * .62 * s, .6, .5, hx('#ffffff'), ol=0, hl=False)
        t.ell(x + 1.3 * s, -h * .5 * s, .5, .4, hx('#ffffff'), ol=0, hl=False)
    return t


def stump(w, h):
    t = Toon(w, h)
    t.poly([(-w * .42, 0), (-w * .36, -h * .7), (w * .36, -h * .7), (w * .42, 0)], hx('#8a5a36'), hx('#6a4128'))
    t.ell(0, -h * .7, w * .37, h * .22, hx('#e0b880'), hx('#c99a62'), ol=OL, hl=False)
    t.ell(0, -h * .7, w * .16, h * .09, hx('#c99a62'), ol=0, hl=False)
    return t


def shrub(w, h, leaf='green', seed=9):
    t = Toon(w, h)
    puffy(t, 0, -h * .48, w * .48, h * .46, leaf, 4, seed)
    return t


# name -> (builder, world w, world h, solid)
SPRITES = {
    'spruce': (lambda: conifer(27.5, 64.75, 'pine', seed=1), 4),
    'poplar': (lambda: round_tree('lime', 18, 62.75, 11, trunk_h=.22, n=6), 4),
    'palm': (lambda: palm(34.75, 60.75), 3),
    'birch': (lambda: round_tree('lime', 29.25, 58.75, 12, bark=('#efe8dc', '#c9bfae')), 3),
    'birch2': (lambda: round_tree('green', 29, 58.75, 13, bark=('#efe8dc', '#c9bfae')), 3),
    'fir': (lambda: conifer(32, 58.75, 'deep', seed=2), 4),
    'snowfir': (lambda: conifer(32, 58.75, 'pine', snow=True, seed=2), 4),
    'willow': (lambda: round_tree('teal', 43.25, 54.75, 14, n=9), 5),
    'maple': (lambda: round_tree('orange', 43, 53.75, 15, n=8), 5),
    'maple2': (lambda: round_tree('green', 40.25, 53.75, 16, n=8), 5),
    'cherry': (lambda: round_tree('pink', 37, 52.75, 17, n=8), 5),
    'cherry2': (lambda: round_tree('purple', 39.75, 52.75, 18, n=8), 5),
    'deadtree': (lambda: deadtree(29.25, 48.75, 1), 4),
    'deadtree2': (lambda: deadtree(32, 48.75, 2), 4),
    'hoodoo': (lambda: hoodoo(18.5, 38.25), 10),
    'cactus': (lambda: cactus(17.75, 34.5), 4),
    'crystal': (lambda: crystal(24, 27.5), 9),
    'menhir': (lambda: menhir(12.75, 26.5), 7),
    'boulder': (lambda: boulder(25.75, 24), 13),
    'mossboulder': (lambda: boulder(25.75, 24, moss=True), 13),
    'sandstone': (lambda: boulder(31.5, 22.5, base='sand'), 14),
    'sunflowers': (lambda: sunflowers(14.75, 22.5), 0),
    'icerock': (lambda: boulder(25.25, 21.5, ice=True), 12),
    'reeds': (lambda: reeds(12.5, 17.75), 0),
    'fern': (lambda: fern(13.75, 12), 0),
    'mushrooms': (lambda: mushrooms(12.75, 10.5), 0),
    'stump': (lambda: stump(9.75, 10.5), 4),
    'shrub': (lambda: shrub(12.5, 9.5), 0),
}


def main():
    ims = {k: f() .done() for k, (f, _) in SPRITES.items()}
    W = 2048; x = y = rowh = 0; rects = {}
    for k, im in ims.items():
        if x + im.width > W: x = 0; y += rowh + 2; rowh = 0
        rects[k] = (x, y); x += im.width + 2; rowh = max(rowh, im.height)
    atlas = Image.new('RGBA', (W, y + rowh), (0, 0, 0, 0))
    meta = {}
    for k, im in ims.items():
        ax, ay = rects[k]; atlas.paste(im, (ax, ay))
        meta[k] = {'rect': [ax, ay, im.width, im.height], 'world': [im.width / PX, im.height / PX],
                   'foot': [im.width // 2, im.height], 'solid': SPRITES[k][1]}
    atlas.save('assets/scenery-atlas.png', optimize=True)
    json.dump(meta, open('assets/scenery-atlas.json', 'w'), indent=1)
    open('assets/scenery-atlas.js', 'w').write('// Generated by scripts/build-toon-scenery.py\nwindow.KiSceneryAtlas=' +
                                              json.dumps({'px': PX, 'style': 'toon', 'sprites': meta}) + ';\n')
    print('wrote assets/scenery-atlas.png', atlas.size)


if __name__ == '__main__':
    main()
