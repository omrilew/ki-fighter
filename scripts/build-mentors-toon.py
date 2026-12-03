#!/usr/bin/env python3
"""Toon mentors: Master Ren (Cedar Village) and Master Sora (East Dojo).

Original procedural drawings in the approved cartoon style (Goku toon sheets):
vector shapes rendered 4x supersampled, then box-downsampled to 128x192 cells
with feet at (64,180). Each part gets a ~2.5 px dark outline, one cel shadow
(bottom-right, light from top-left) and one inset highlight.

Identity is kept from the legacy pixel art:
  Ren  - white swept hair + short round beard, indigo gi, maroon shawl,
         tan belt, wooden cane in his left hand.
  Sora - grey spiky mane + long pointed beard, stern brows, brown robe,
         gold sash, golden staff with an orb in his left hand.

Output: assets/campaign-cast/master-ren/{master-ren.png,manifest.js}
        assets/campaign-cast/master-sora/{master-sora.png,manifest.js}
Usage:  python3 scripts/build-mentors-toon.py
"""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

SS = 4
CW, CH = 128, 192
FEET = (64, 180)
OL = '#24171a'          # outline colour (warm near-black, like the Goku sheets)
OLW = 2.4               # outline width, final px

def rgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float) / 255


# ------------------------------------------------------------------ canvas
class Cv:
    def __init__(self):
        self.c = np.zeros((CH * SS, CW * SS, 3)); self.a = np.zeros((CH * SS, CW * SS))
        self.mx = 1                       # 1 normal, -1 mirrored local x (side views)

    # coordinates in final px; local x mirrored around 64 for left-facing views
    def X(self, x): return 64 + self.mx * (x - 64)

    def _img(self): return Image.new('L', (CW * SS, CH * SS), 0)

    def poly(self, pts, smooth=True):
        pts = [(self.X(x), y) for x, y in pts]
        if smooth and len(pts) > 2: pts = catmull(pts)
        im = self._img(); ImageDraw.Draw(im).polygon([(x * SS, y * SS) for x, y in pts], fill=255)
        return np.asarray(im) > 127

    def ell(self, cx, cy, rx, ry, ang=0):
        cx = self.X(cx); ang = ang * self.mx
        t = np.linspace(0, 2 * math.pi, 64, endpoint=False); ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        pts = [((cx + rx * math.cos(u) * ca - ry * math.sin(u) * sa) * SS, (cy + rx * math.cos(u) * sa + ry * math.sin(u) * ca) * SS) for u in t]
        im = self._img(); ImageDraw.Draw(im).polygon(pts, fill=255); return np.asarray(im) > 127

    def cap(self, p0, p1, r0, r1=None):
        """Tapered capsule between two points."""
        r1 = r0 if r1 is None else r1
        (x0, y0), (x1, y1) = (self.X(p0[0]), p0[1]), (self.X(p1[0]), p1[1])
        im = self._img(); d = ImageDraw.Draw(im)
        for (x, y, r) in ((x0, y0, r0), (x1, y1, r1)):
            d.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS], fill=255)
        dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1; nx, ny = -dy / L, dx / L
        d.polygon([((x0 + nx * r0) * SS, (y0 + ny * r0) * SS), ((x1 + nx * r1) * SS, (y1 + ny * r1) * SS),
                   ((x1 - nx * r1) * SS, (y1 - ny * r1) * SS), ((x0 - nx * r0) * SS, (y0 - ny * r0) * SS)], fill=255)
        return np.asarray(im) > 127

    def linemask(self, pts, w):
        pts = [(self.X(x) * SS, y * SS) for x, y in pts]
        im = self._img(); d = ImageDraw.Draw(im); d.line(pts, fill=255, width=max(1, int(w * SS)), joint='curve')
        r = w * SS / 2
        for x, y in (pts[0], pts[-1]): d.ellipse([x - r, y - r, x + r, y + r], fill=255)
        return np.asarray(im) > 127

    # painting
    def fill(self, m, col, alpha=1.0):
        m = m.astype(float) * alpha; col = rgb(col)
        self.c = self.c * (1 - m[..., None]) + col * m[..., None]; self.a = self.a * (1 - m) + m

    def part(self, m, pal, sh=2.6, hi=1.5, ol=OLW, clip=None, under=None):
        """Outlined cel-shaded part. pal = (base, shadow, highlight)."""
        if clip is not None: m = m & clip
        if not m.any(): return m
        if ol:
            ring = dilate(m, ol) & ~m
            if under is not None: ring &= under
            self.fill(ring, OL)
        base, shade, light = pal
        self.fill(m, base)
        if shade and sh:
            s = int(sh * SS); self.fill(m & ~shift(m, -s, -s), shade)
        if light and hi:
            e = erode(m, 1.3); h = int(hi * SS); self.fill(e & ~shift(e, h, h) & ~shift(m, -int(sh * SS), -int(sh * SS)), light)
        return m

    def line(self, pts, w, col=OL, clip=None):
        m = self.linemask(pts, w)
        if clip is not None: m &= clip
        self.fill(m, col); return m

    def out(self):
        c = self.c.reshape(CH, SS, CW, SS, 3).mean((1, 3)); a = self.a.reshape(CH, SS, CW, SS).mean((1, 3))
        u = np.where(a[..., None] > 1e-4, c / np.maximum(a[..., None], 1e-4), 0)
        arr = np.dstack([np.clip(u, 0, 1) * 255, a * 255]).round().astype(np.uint8)
        arr[a < 1 / 255] = 0
        return Image.fromarray(arr, 'RGBA')


def catmull(pts, n=8):
    out = []; N = len(pts)
    for i in range(N):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % N], pts[(i + 2) % N]
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    return out


def _bbox(m, pad):
    ys, xs = np.nonzero(m)
    return max(0, ys.min() - pad), min(m.shape[0], ys.max() + pad + 1), max(0, xs.min() - pad), min(m.shape[1], xs.max() + pad + 1)

def dilate(m, r):
    r = r * SS; y0, y1, x0, x1 = _bbox(m, int(r) + 2); out = np.zeros_like(m)
    out[y0:y1, x0:x1] = ndimage.distance_transform_edt(~m[y0:y1, x0:x1]) <= r; return out

def erode(m, r):
    r = r * SS; y0, y1, x0, x1 = _bbox(m, 2); out = np.zeros_like(m)
    sub = np.pad(m[y0:y1, x0:x1], 1); out[y0:y1, x0:x1] = (ndimage.distance_transform_edt(sub) > r)[1:-1, 1:-1]; return out

def shift(m, dx, dy):
    out = np.zeros_like(m); H, W = m.shape
    out[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = m[max(0, -dy):H + min(0, -dy), max(0, -dx):W + min(0, -dx)]
    return out


# ------------------------------------------------------------------ characters
SKIN = ('#f2c592', '#cf8f62', '#ffe2bd')
CHARS = {
    'sora': dict(
        hair=('#b9bdc9', '#868a9c', '#eceef4'), robe=('#8c5b3a', '#5f3a25', '#b8835a'), inner=('#e6d3ac', '#b59f78', None),
        sash=('#efb52c', '#b67a17', '#ffe68a'), pants=('#3e3747', '#2a2431', None), shoe=('#4b3024', '#2d1c15', '#7a5440'),
        staff=('#eab22d', '#a8700f', '#fff0a0'), head=(64, 70), shoulder=104, sw=23, hem=168, hw=30, sashY=128, beard=128,
        hairStyle='mane', beardStyle='long', weapon='staff', long=True),
    'ren': dict(
        hair=('#f1f1f4', '#bcbdcc', '#ffffff'), robe=('#4c4794', '#2f2b66', '#7b74c2'), inner=('#ddd6ea', '#a9a2c2', None),
        sash=('#cfa66c', '#957140', '#f0d39c'), pants=('#433d86', '#2b275e', '#6a63b0'), shoe=('#6b4026', '#432614', '#9a6a44'),
        staff=('#8a5530', '#573118', '#b98352'), scarf=('#962f4b', '#62192f', '#c9576f'),
        head=(64, 79), shoulder=110, sw=22, hem=150, hw=26, sashY=134, beard=112,
        hairStyle='puff', beardStyle='round', weapon='cane', long=False),
}


def P(**kw):
    d = dict(by=0, hx=0, hy=0, lean=0, eyes='open', mouth='shut', fl=(0, 0, 0), fr=(0, 0, 0), hem=0,
             handA=None, handB=None, handAType='fist', handBType='grip', staff=(0, 0), squash=1, rot=0, bowd=0)
    d.update(kw); return d


def hand(cv, x, y, kind, ang=0, far=False):
    pal = (SKIN[1], '#a86c44', None) if far else SKIN
    if kind == 'open':        # open palm, fingers along ang (0 = up), slightly spread
        a = math.radians(ang); ux, uy = math.sin(a), -math.cos(a); vx, vy = math.cos(a), math.sin(a)
        for off, ln, spread in ((-3.6, 6.0, -0.18), (-1.2, 7.2, -0.06), (1.2, 7.0, 0.06), (3.5, 5.6, 0.18)):
            bx, byy = x + ux * 3 + vx * off, y + uy * 3 + vy * off
            dx, dy = ux + vx * spread, uy + vy * spread
            cv.part(cv.cap((bx, byy), (bx + dx * ln, byy + dy * ln), 1.6, 1.4), pal, sh=0.8, hi=0, ol=1.7)
        cv.part(cv.ell(x, y, 5.4, 5.6, ang), pal, sh=1.6, hi=0.9, ol=1.9)
        tx, ty = x - vx * 4.5, y - vy * 4.5
        cv.part(cv.cap((tx, ty), (tx - vx * 3.5 + ux * 2.5, ty - vy * 3.5 + uy * 2.5), 1.8, 1.5), pal, sh=0.8, hi=0, ol=1.7)
    else:                      # fist / grip
        m = cv.part(cv.ell(x, y, 5.4, 5.0, ang), pal, sh=1.7, hi=1.0, ol=2.0)
        for k in (-1.8, 0.6, 3.0):
            cv.line([(x + 3.0 * (1 if kind == 'fist' else -1), y + k - 1.6), (x + 0.5, y + k - 1.0)], 0.9, '#9a5f3c', clip=m)


def arm(cv, C, sh, hd, front_layer=True, far=False, sleeve_r=(6.5, 8.6)):
    """Sleeve from shoulder to wrist with a wide cuff; elbow bends outward."""
    mx = (sh[0] + hd[0]) / 2; my = (sh[1] + hd[1]) / 2
    side = -1 if hd[0] < 64 else 1
    el = (mx + side * 3.2, my)
    pal = C['robe'] if not far else (C['robe'][1], C['robe'][1], None)
    cuff = (hd[0] + (el[0] - hd[0]) * 0.22, hd[1] + (el[1] - hd[1]) * 0.22)
    m = cv.cap(sh, el, sleeve_r[0], sleeve_r[0] + 0.6) | cv.cap(el, cuff, sleeve_r[0] + 0.6, sleeve_r[1])
    cv.part(m, pal, sh=2.4, hi=1.3)
    # fold line at elbow
    cv.line([(el[0] - 3 * side, el[1] - 2), (el[0] + 1 * side, el[1] + 2)], 1.0, clip=erode(m, 0.8))
    return m


def staff_draw(cv, C, x, top, bottom=181, lean=0):
    if C['weapon'] == 'staff':
        cv.part(cv.cap((x + lean, top + 6), (x, bottom), 2.6), C['staff'], sh=1.6, hi=0.8)
        for yy in (top + 12, top + 16):
            cv.part(cv.cap((x - 3.4 + lean, yy), (x + 3.4 + lean, yy), 1.5), C['staff'], sh=0.7, hi=0, ol=1.8)
        cv.part(cv.ell(x + lean, top, 6.2, 6.4), C['staff'], sh=2.0, hi=1.4)
        cv.fill(cv.ell(x + lean - 2.2, top - 2.4, 1.6, 1.4), '#fffbe0')
    else:  # cane with a hooked knob
        cv.part(cv.cap((x + lean, top + 4), (x, bottom), 2.5, 2.2), C['staff'], sh=1.5, hi=0.8)
        k = cv.cap((x + lean - 1, top + 3), (x + lean + 3.5, top - 1), 3.6, 3.2)
        cv.part(k, C['staff'], sh=1.6, hi=1.0)
        cv.line([(x + lean - 1.5, top + 10), (x + lean + 1.5, top + 11)], 0.9, clip=dilate(cv.cap((x + lean, top + 4), (x, bottom), 2.5), 0))


# ------------------------------------------------------------------ heads
def head_front(cv, C, hx, hy, p, back=False):
    cx = hx
    hair, skin = C['hair'], SKIN
    bow = p['bowd']
    # back hair / mane
    if C['hairStyle'] == 'mane':
        pts = []
        spikes = [(200, 21, 'v'), (190, 30, 't'), (178, 21, 'v'), (166, 33, 't'), (150, 24, 'v'), (136, 35, 't'), (120, 26, 'v'),
                  (104, 36, 't'), (90, 27, 'v'), (76, 36, 't'), (60, 26, 'v'), (44, 35, 't'), (30, 24, 'v'), (14, 33, 't'), (2, 22, 'v'), (-10, 30, 't'), (-20, 21, 'v')]
        for ang, r, _ in spikes:
            a = math.radians(ang); pts.append((cx + math.cos(a) * r * 0.98, hy - 6 - math.sin(a) * r * 0.86))
        pts += [(cx + 20, hy + 8), (cx + 14, hy + 16), (cx - 14, hy + 16), (cx - 20, hy + 8)]
        cv.part(cv.poly(pts, smooth=False) | cv.ell(cx, hy - 5, 21, 18), hair, sh=3.2, hi=2.0)
        # strand lines
        for a0 in (60, 90, 120):
            a = math.radians(a0)
            cv.line([(cx + math.cos(a) * 10, hy - 10 - math.sin(a) * 8), (cx + math.cos(a) * 23, hy - 6 - math.sin(a) * 26)], 0.9, '#6d7084')
    else:  # puff: soft swept-up cloud
        m = cv.ell(cx, hy - 9, 19, 14) | cv.ell(cx - 15, hy - 1, 9, 12, -20) | cv.ell(cx + 15, hy - 1, 9, 12, 20) | \
            cv.poly([(cx - 24, hy + 8), (cx - 27, hy - 2), (cx - 20, hy - 6)]) | cv.poly([(cx + 24, hy + 8), (cx + 27, hy - 2), (cx + 20, hy - 6)]) | \
            cv.ell(cx - 8, hy - 20, 10, 8) | cv.ell(cx + 6, hy - 22, 11, 8) | cv.poly([(cx - 4, hy - 26), (cx + 4, hy - 34), (cx + 12, hy - 25)])
        cv.part(m, hair, sh=3.0, hi=1.8)
        for (a, b) in (((cx - 9, hy - 22), (cx - 2, hy - 27)), ((cx + 3, hy - 21), (cx + 7, hy - 29)), ((cx - 19, hy - 4), (cx - 24, hy + 3)), ((cx + 19, hy - 4), (cx + 24, hy + 3))):
            cv.line([a, b], 0.9, '#a6a8ba')
    if back:
        for s in (-1, 1): cv.part(cv.ell(cx + s * 18.5, hy + 4, 3.6, 5.5), skin, sh=1.4, hi=0)
        # nape hair over the back of the head
        if C['hairStyle'] == 'mane':
            cv.part(cv.poly([(cx - 20, hy - 4), (cx - 18, hy + 18), (cx - 9, hy + 14), (cx - 4, hy + 25), (cx + 2, hy + 16), (cx + 9, hy + 24), (cx + 12, hy + 14), (cx + 19, hy + 18), (cx + 20, hy - 4), (cx, hy - 16)], smooth=False), hair, sh=3, hi=0)
            for xx in (-8, 0, 8): cv.line([(cx + xx, hy - 6), (cx + xx * 1.1, hy + 10)], 0.9, '#6d7084')
        else:
            cv.part(cv.ell(cx, hy + 1, 18, 15) | cv.ell(cx, hy + 12, 14, 9) | cv.ell(cx - 12, hy + 15, 6, 6) | cv.ell(cx + 12, hy + 15, 6, 6), hair, sh=3, hi=0)
            cv.line([(cx - 6, hy - 2), (cx - 7, hy + 10)], 0.9, '#a6a8ba'); cv.line([(cx + 6, hy - 2), (cx + 7, hy + 10)], 0.9, '#a6a8ba')
        # beard tips peek out
        return
    # ears
    for s in (-1, 1):
        cv.part(cv.ell(cx + s * 18, hy + 3, 3.8, 5.6), skin, sh=1.4, hi=0)
        cv.line([(cx + s * 18.6, hy + 1), (cx + s * 18, hy + 5)], 0.8, '#b0754c')
    face = cv.ell(cx, hy + 2 + bow * 0.2, 16.8, 18.4)
    cv.part(face, skin, sh=3.0, hi=1.6)
    fy = hy + bow * 0.55           # features shift down while bowing
    # beard
    bt = C['beard'] + p['by'] * 0 + bow * 0.4
    if C['beardStyle'] == 'long':
        bpts = [(cx - 15, fy + 4), (cx - 16, fy + 14), (cx - 12, fy + 26), (cx - 8, bt - 18), (cx - 4, bt - 6), (cx + 1, bt), (cx + 4, bt - 8),
                (cx + 9, bt - 18), (cx + 13, fy + 26), (cx + 16, fy + 14), (cx + 15, fy + 4), (cx + 9, fy + 13), (cx, fy + 15), (cx - 9, fy + 13)]
    else:
        bpts = [(cx - 15, fy + 4), (cx - 17, fy + 13), (cx - 13, fy + 22), (cx - 7, bt - 3), (cx, bt), (cx + 7, bt - 3),
                (cx + 13, fy + 22), (cx + 17, fy + 13), (cx + 15, fy + 4), (cx + 9, fy + 13), (cx, fy + 15), (cx - 9, fy + 13)]
    bm = cv.part(cv.poly(bpts), hair, sh=2.6, hi=1.4)
    for xx in (-8, -2, 5):
        cv.line([(cx + xx, fy + 18), (cx + xx * 0.6, min(bt - 5, fy + 30 + abs(xx)))], 0.9, '#80849a' if C['hairStyle'] == 'mane' else '#a6a8ba', clip=erode(bm, 0.6))
    # mouth
    if p['mouth'] != 'shut':
        mh = {'open': 2.2, 'talk2': 1.4, 'shout': 3.4, 'smile': 1.2}[p['mouth']]
        cv.part(cv.ell(cx, fy + 15.5, 3.6 if p['mouth'] != 'shout' else 4.4, mh), ('#5a1e22', None, None), sh=0, hi=0, ol=1.4)
        if p['mouth'] in ('open', 'shout'): cv.fill(cv.ell(cx, fy + 15.5 + mh * 0.55, 2.2, mh * 0.35), '#d9636a')
    # mustache
    ms = [(cx, fy + 9.5), (cx - 5, fy + 9.8), (cx - 10, fy + 12.5), (cx - 12.5, fy + 17), (cx - 8, fy + 14.4), (cx - 3, fy + 13.4), (cx, fy + 12.8),
          (cx + 3, fy + 13.4), (cx + 8, fy + 14.4), (cx + 12.5, fy + 17), (cx + 10, fy + 12.5), (cx + 5, fy + 9.8)]
    cv.part(cv.poly(ms, smooth=False), hair, sh=1.4, hi=0.9, ol=1.9)
    # nose
    cv.part(cv.ell(cx + 0.5, fy + 6.5, 3.2, 3.4), skin, sh=1.4, hi=0.8, ol=0)
    cv.line([(cx + 2.8, fy + 4.6), (cx + 3.4, fy + 7.4), (cx + 1.0, fy + 9.4)], 1.0, '#9e623e')
    # eyes
    for s in (-1, 1):
        ex, ey = cx + s * 7.2, fy + 0.5
        e = p['eyes']
        if e in ('closed', 'smile'):
            curve = [(ex - 3.4, ey + 0.4), (ex, ey + (1.6 if e == 'closed' else -1.4)), (ex + 3.4, ey + 0.4)]
            cv.line(curve, 1.3)
        elif e == 'squeeze':
            cv.line([(ex - 3.6, ey - 1.6 * s * 0), (ex + 3, ey + 0.8)] if s < 0 else [(ex + 3.6, ey), (ex - 3, ey + 0.8)], 1.3)
            cv.line([(ex - 3, ey + 1.8), (ex + 3, ey + 1.0)], 1.0)
        else:
            em = cv.ell(ex, ey, 3.4, 2.3 if e == 'open' else 3.0)
            cv.part(em, ('#fbf6ee', None, None), sh=0, hi=0, ol=1.2)
            cv.fill(cv.ell(ex + 0.4, ey + 0.2, 1.7, 1.9) & em, '#2b2230')
            cv.fill(cv.ell(ex - 0.2, ey - 0.6, 0.6, 0.6), '#ffffff')
            cv.line([(ex - 3.8, ey - 1.0), (ex, ey - 2.4), (ex + 3.8, ey - 1.0)], 1.2)
        # wrinkle under eye
        cv.line([(ex - 2.5 * s * -1 - 0.5, ey + 3.8), (ex + 1.8 * s, ey + 4.4)], 0.7, '#c58a5f')
    # brows: bushy, angled down toward the centre (stern for Sora, kind for Ren)
    stern = C['hairStyle'] == 'mane'
    for s in (-1, 1):
        bx, byy = cx + s * 7.5, fy - 4.2
        if stern:
            bp = [(bx - s * 5.5, byy + 2.6), (bx - s * 1, byy - 0.6), (bx + s * 5.2, byy - 3.2), (bx + s * 8.6, byy - 1.2), (bx + s * 4.8, byy + 0.2), (bx, byy + 1.8)]
        else:
            bp = [(bx - s * 5.2, byy + 0.4), (bx, byy - 2.6), (bx + s * 5.6, byy - 0.4), (bx + s * 8, byy + 3.6), (bx + s * 3.6, byy + 1.6), (bx - s * 1, byy + 1.6)]
        cv.part(cv.poly(bp, smooth=False), hair, sh=0.9, hi=0, ol=1.6)
    # front hairline over the forehead
    if C['hairStyle'] == 'mane':
        cv.part(cv.poly([(cx - 17, hy - 2 + bow * 0.5), (cx - 13, hy - 14), (cx - 3, hy - 18), (cx + 6, hy - 18), (cx + 15, hy - 13), (cx + 17, hy - 2 + bow * 0.5),
                          (cx + 12, hy - 10 + bow), (cx + 6, hy - 9 + bow), (cx + 1, hy - 12 + bow), (cx - 5, hy - 9 + bow), (cx - 12, hy - 10 + bow)], smooth=False), hair, sh=1.8, hi=1.2)
    else:
        hm = cv.part(cv.poly([(cx - 17, hy - 1), (cx - 15, hy - 12), (cx - 6, hy - 19), (cx + 6, hy - 19), (cx + 15, hy - 12), (cx + 17, hy - 1),
                          (cx + 13, hy - 9 + bow), (cx + 7, hy - 13 + bow), (cx + 2, hy - 13.5 + bow), (cx - 2, hy - 13.5 + bow), (cx - 7, hy - 13 + bow), (cx - 13, hy - 9 + bow)], smooth=False), hair, sh=1.8, hi=1.2)
        for k in (-9, -3, 3, 9):   # strands swept up and back
            cv.line([(cx + k * 0.9, hy - 13 + bow), (cx + k * 1.25, hy - 19)], 0.8, '#a6a8ba', clip=erode(hm, 0.5))
    # forehead wrinkles
    if bow < 4:
        cv.line([(cx - 4, hy - 6 + bow), (cx + 4, hy - 6.4 + bow)], 0.7, '#c58a5f')


def head_side(cv, C, hx, hy, p):
    """Profile facing local +x."""
    cx = hx; hair, skin = C['hair'], SKIN
    # hair mass at the back
    if C['hairStyle'] == 'mane':
        pts = [(cx + 8, hy - 18), (cx + 2, hy - 30), (cx - 6, hy - 22), (cx - 14, hy - 33), (cx - 16, hy - 20), (cx - 28, hy - 26), (cx - 24, hy - 12),
               (cx - 33, hy - 10), (cx - 23, hy - 2), (cx - 30, hy + 6), (cx - 19, hy + 7), (cx - 22, hy + 16), (cx - 10, hy + 12), (cx - 4, hy + 6), (cx + 4, hy - 6)]
        cv.part(cv.poly(pts, smooth=False) | cv.ell(cx - 5, hy - 8, 16, 15), hair, sh=3.0, hi=2.0)
        for a, b in (((cx - 4, hy - 14), (cx - 22, hy - 22)), ((cx - 6, hy - 6), (cx - 26, hy - 8)), ((cx - 8, hy + 2), (cx - 20, hy + 10))):
            cv.line([a, b], 0.9, '#6d7084')
    else:
        m = cv.ell(cx - 6, hy - 9, 17, 14) | cv.ell(cx - 14, hy - 1, 10, 11) | cv.ell(cx - 4, hy - 21, 12, 9) | cv.ell(cx + 5, hy - 22, 9, 7)
        cv.part(m, hair, sh=3.0, hi=1.8)
        cv.line([(cx - 4, hy - 20), (cx + 6, hy - 27)], 0.9, '#a6a8ba'); cv.line([(cx - 16, hy - 6), (cx - 21, hy + 2)], 0.9, '#a6a8ba')
    # face/skull
    face = cv.ell(cx + 3, hy + 2, 14.5, 18) | cv.poly([(cx + 14, hy - 2), (cx + 18, hy + 4), (cx + 15, hy + 12), (cx + 8, hy + 16)])
    cv.part(face, skin, sh=2.6, hi=1.6)
    # nose
    cv.part(cv.poly([(cx + 15, hy + 1), (cx + 21.5, hy + 7), (cx + 19.5, hy + 9.5), (cx + 15, hy + 9)]), skin, sh=1.0, hi=0, ol=1.7)
    # ear
    cv.part(cv.ell(cx - 2, hy + 3, 4.2, 6), skin, sh=1.4, hi=0)
    cv.line([(cx - 1.5, hy + 1), (cx - 2.4, hy + 5)], 0.8, '#b0754c')
    # beard
    bt = C['beard']
    if C['beardStyle'] == 'long':
        bp = [(cx + 2, hy + 6), (cx + 17, hy + 10), (cx + 18, hy + 20), (cx + 15, bt - 16), (cx + 14, bt), (cx + 8, bt - 10), (cx + 3, hy + 24), (cx - 2, hy + 14)]
    else:
        bp = [(cx + 2, hy + 6), (cx + 17, hy + 10), (cx + 18, hy + 18), (cx + 13, bt - 2), (cx + 6, bt), (cx + 1, bt - 6), (cx - 2, hy + 14)]
    bm = cv.part(cv.poly(bp), hair, sh=2.4, hi=1.2)
    for k in (0, 5): cv.line([(cx + 6 + k, hy + 16), (cx + 8 + k, min(bt - 4, hy + 30))], 0.9, '#80849a' if C['hairStyle'] == 'mane' else '#a6a8ba', clip=erode(bm, 0.6))
    if p['mouth'] in ('open', 'shout', 'talk2'):
        cv.part(cv.ell(cx + 15.5, hy + 14.5, 2.4, 1.4 if p['mouth'] == 'talk2' else 2.4), ('#5a1e22', None, None), sh=0, hi=0, ol=1.3)
    cv.part(cv.poly([(cx + 19, hy + 9.5), (cx + 20, hy + 14), (cx + 16, hy + 12.5), (cx + 11, hy + 15), (cx + 12, hy + 10)], smooth=False), hair, sh=1, hi=0, ol=1.8)
    # eye
    ex, ey = cx + 12, hy + 1
    if p['eyes'] in ('closed', 'smile'): cv.line([(ex - 2.6, ey + 0.6), (ex, ey + 1.6), (ex + 2.2, ey + 0.4)], 1.3)
    elif p['eyes'] == 'squeeze': cv.line([(ex - 2.4, ey + 1), (ex + 2.4, ey)], 1.4)
    else:
        em = cv.poly([(ex - 2.2, ey), (ex + 1.5, ey - 1.8), (ex + 2.6, ey + 0.5), (ex, ey + 2)])
        cv.part(em, ('#fbf6ee', None, None), sh=0, hi=0, ol=1.2)
        cv.fill(cv.ell(ex + 1.0, ey + 0.2, 1.3, 1.6) & em, '#2b2230')
        cv.line([(ex - 2.6, ey - 0.8), (ex + 2.8, ey - 1.4)], 1.2)
    stern = C['hairStyle'] == 'mane'
    bp = [(ex - 5, ey - 6), (ex + 1, ey - 5), (ex + 5, ey - 2.2 if stern else -4.8 + ey), (ex + 1, ey - 2.6), (ex - 4, ey - 3.6)]
    cv.part(cv.poly(bp, smooth=False), hair, sh=0.8, hi=0, ol=1.6)
    # front hair over the brow
    if stern:
        cv.part(cv.poly([(cx + 9, hy - 14), (cx - 2, hy - 20), (cx - 8, hy - 12), (cx - 3, hy - 8), (cx + 3, hy - 10)], smooth=False), hair, sh=1.4, hi=1)
    else:
        cv.part(cv.ell(cx + 2, hy - 13, 9, 5), hair, sh=1.4, hi=1)


# ------------------------------------------------------------------ bodies
def feet_front(cv, C, p, back=False):
    for s, (dx, dy, lift) in ((-1, p['fl']), (1, p['fr'])):
        fx, fy = 64 + s * 9 + dx, 176 + dy - lift
        cv.part(cv.cap((fx, C['hem'] - 4), (fx, fy - 3), 5.4, 5.0), C['pants'], sh=1.6, hi=1.0)
        cv.part(cv.ell(fx, fy, 8, 5.2), C['shoe'], sh=1.8, hi=1.1)
        if not back: cv.line([(fx - 4, fy - 2.2), (fx + 4, fy - 2.2)], 0.9)


def robe_front(cv, C, p, back=False):
    cx, sy, sw, hw, hem = 64 + p['lean'], C['shoulder'] + p['by'], C['sw'], C['hw'], C['hem']
    hs = p['hem']; sY = C['sashY'] + p['by']
    pts = [(cx - 8, sy - 6), (cx - sw + 2, sy - 2), (cx - sw - 1, sy + 8), (cx - sw + 1, sy + 18), (64 - sw + 3, sY + 4),
           (64 - hw + hs, hem - 1), (64 - hw * 0.5 + hs, hem + 2), (64 + hs, hem + 3), (64 + hw * 0.5 + hs, hem + 2), (64 + hw + hs, hem - 1),
           (64 + sw - 3, sY + 4), (cx + sw - 1, sy + 18), (cx + sw + 1, sy + 8), (cx + sw - 2, sy - 2), (cx + 8, sy - 6)]
    m = cv.part(cv.poly(pts), C['robe'], sh=3.4, hi=2.0)
    if not back:
        # inner garment V and crossed lapel (left over right)
        cv.part(cv.poly([(cx - 8, sy - 6), (cx + 8, sy - 6), (cx + 1, sY - 2)], smooth=False), C['inner'], sh=1.4, hi=0, clip=m)
        lap = cv.poly([(cx - 9, sy - 6), (cx - 4, sy - 6), (cx + 6, sY), (cx + 1, sY + 2)], smooth=False)
        cv.part(lap, C['robe'], sh=0, hi=0, ol=1.3, clip=m)
        cv.line([(cx + 8, sy - 6), (cx + 1, sY)], 1.2, clip=m)
        # skirt fold lines
        if C['long']:
            for k in (-1, 1):
                cv.line([(64 + k * 9, sY + 12), (64 + k * 12 + hs * .6, hem - 2)], 1.0, clip=erode(m, 0.8))
        cv.line([(64 + 3, sY + 6), (64 + 2 + hs * .5, hem)], 1.0, clip=erode(m, 0.8))
    else:
        cv.line([(64, sy + 2), (64, sY)], 1.0, clip=erode(m, 0.6))
        for k in (-1, 1): cv.line([(64 + k * 8, sY + 10), (64 + k * 11 + hs * .6, hem - 2)], 1.0, clip=erode(m, 0.8))
    # sash
    sm = cv.poly([(64 - sw - 1, sY - 4), (64, sY - 5.5), (64 + sw + 1, sY - 4), (64 + sw + 1, sY + 5), (64, sY + 3.5), (64 - sw - 1, sY + 5)])
    cv.part(sm & dilate(m, 0.3), C['sash'], sh=1.8, hi=1.0)
    kx = 64 - 5 if not back else 64
    tails = cv.poly([(kx - 3, sY), (kx - 7 + hs * 0.4, sY + 21), (kx - 3 + hs * 0.4, sY + 19), (kx, sY + 4), (kx + 3 + hs * .4, sY + 17), (kx + 6 + hs * 0.4, sY + 14), (kx + 3, sY)], smooth=False)
    cv.part(tails, C['sash'], sh=1.4, hi=0.8)
    cv.part(cv.ell(kx, sY, 4.4, 3.8), C['sash'], sh=1.4, hi=0.9)
    return m


def scarf_front(cv, C, p, back=False):
    if 'scarf' not in C: return
    cx, sy = 64 + p['lean'], C['shoulder'] + p['by']
    pts = [(cx - 25, sy + 4), (cx - 15, sy - 8), (cx, sy - 7), (cx + 15, sy - 8), (cx + 25, sy + 4), (cx + 21, sy + 12), (cx + 10, sy + 9), (cx, sy + 13), (cx - 10, sy + 9), (cx - 21, sy + 12)]
    cv.part(cv.poly(pts), C['scarf'], sh=2.4, hi=1.4)
    # hanging end over the right shoulder (viewer left)
    side = -1 if not back else 1
    tail = [(cx + side * 15, sy + 2), (cx + side * 19 + p['hem'] * .3, sy + 27), (cx + side * 13 + p['hem'] * .3, sy + 30), (cx + side * 4 + p['hem'] * .3, sy + 28), (cx + side * 4, sy + 7)]
    cv.part(cv.poly(tail), C['scarf'], sh=2.0, hi=1.0)
    tm = erode(cv.poly(tail), 0.5)
    cv.line([(cx + side * 5, sy + 23), (cx + side * 18, sy + 22)], 0.9, clip=tm)
    for k in (7, 10, 13, 16): cv.line([(cx + side * k, sy + 24), (cx + side * k, sy + 29)], 0.7, '#62192f', clip=tm)
    cv.line([(cx + side * 9, sy + 6), (cx + side * 11, sy + 20)], 0.9, clip=tm)


def draw_front(C, p, back=False):
    cv = Cv(); by = p['by']; L = p['lean']
    hx, hy = C['head'][0] + L + p['hx'], C['head'][1] + by + p['hy'] + p['bowd']
    sy = C['shoulder'] + by
    shA = (64 - C['sw'] + 3 + L, sy + 4); shB = (64 + C['sw'] - 3 + L, sy + 4)
    hA = p['handA'] or (64 - (26 if C['long'] else 22), (150 if C['long'] else 146) + by)
    hB = p['handB'] or (64 + 27, (130 if C['long'] else 128) + by)
    sx = hB[0] + 1 + p['staff'][0]; stop = (56 if C['long'] else 108) + p['staff'][1] + by * 0.5
    if back:   # staff hand is on the viewer's left from behind
        hA, hB = (128 - hB[0], hB[1]), (128 - hA[0], hA[1]); sx = hA[0] - 1 - p['staff'][0]
        if C['weapon'] and p['handBType'] == 'grip':
            staff_draw(cv, C, sx, stop, lean=0)
    feet_front(cv, C, p, back)
    if back: cv.part(cv.cap((hx, hy + 8), (64 + L, sy - 4), 7), SKIN, sh=2, hi=0)
    if 'scarf' in C and back: scarf_front(cv, C, p, back)
    robe_front(cv, C, p, back)
    if back:
        arm(cv, C, (64 - C['sw'] + 3 + L, sy + 4), hA); arm(cv, C, (64 + C['sw'] - 3 + L, sy + 4), hB)
        hand(cv, hA[0], hA[1] + 3, 'grip' if p['handBType'] == 'grip' else 'fist')
        hand(cv, hB[0], hB[1] + 3, 'fist')
        if 'scarf' in C: pass
        head_front(cv, C, hx, hy, p, back=True)
        return finish(cv, p)
    arm(cv, C, shA, hA)
    if 'scarf' in C: scarf_front(cv, C, p)
    head_front(cv, C, hx, hy, p)
    hand(cv, hA[0], hA[1] + 3, p['handAType'], ang=p.get('angA', 0))
    if C['weapon'] and p['handBType'] == 'grip':
        staff_draw(cv, C, sx, stop)
    arm(cv, C, shB, hB)
    hand(cv, hB[0], hB[1] + 3, p['handBType'], ang=p.get('angB', 0))
    return finish(cv, p)


def draw_side(C, p, facing=1):
    """facing 1 = right, -1 = left (not a mirror: staff hand swaps near/far)."""
    cv = Cv(); cv.mx = facing; by = p['by']; L = p['lean']
    hx, hy = C['head'][0] + 2 + L + p['hx'], C['head'][1] + by + p['hy']
    sy = C['shoulder'] + by; hem = C['hem']; hs = p['hem']; sY = C['sashY'] + by
    staff_near = facing < 0
    near_sh = (63 + L, sy + 3); far_sh = (66 + L, sy + 1)
    hN = p['handA'] or (60, (148 if C['long'] else 144) + by)
    hF = p['handB'] or (82, (128 if C['long'] else 126) + by)
    stop = (56 if C['long'] else 108) + p['staff'][1] + by * 0.5
    def stf(x): staff_draw(cv, C, x, stop, lean=p['staff'][0])
    # far arm (and staff when it is in the far hand)
    farm_hand = hF if not staff_near else (p['handB'] and hN) or (70, (148 if C['long'] else 144) + by)
    if not staff_near:
        arm(cv, C, far_sh, hF, far=True)
        if C['weapon'] and p['handBType'] == 'grip': stf(hF[0] + 1)
        hand(cv, hF[0], hF[1] + 3, 'grip' if p['handBType'] == 'grip' else 'fist', far=True)
    else:
        arm(cv, C, far_sh, (68, (146 if C['long'] else 142) + by + p.get('farSwing', 0)), far=True)
        hand(cv, 68, (146 if C['long'] else 142) + by + p.get('farSwing', 0) + 3, 'fist', far=True)
    # legs: back foot first (fl = back/far, fr = front/near)
    for (dx, dy, lift), far in ((p['fl'], True), (p['fr'], False)):
        fx, fy = 62 + dx, 176 + dy - lift
        pal = (C['pants'][1], C['pants'][1], None) if far else C['pants']
        cv.part(cv.cap((62 + dx * 0.4, hem - 6), (fx, fy - 3), 5.2, 4.8), pal, sh=1.5, hi=1.0)
        spal = (C['shoe'][1], C['shoe'][1], None) if far else C['shoe']
        cv.part(cv.ell(fx + 3, fy, 8.5, 4.8), spal, sh=1.6, hi=1.0)
    # robe profile
    bk, fr = -15, 13
    pts = [(62 + L, sy - 7), (62 + bk + L, sy), (62 + bk - 2 + L * .5, sy + 16), (62 + bk + 1, sY), (62 + bk - 5 + hs, hem - 1), (62 + hs, hem + 2.5), (62 + fr + 5 + hs, hem),
           (62 + fr + 1, sY), (62 + fr + 2 + L * .6, sy + 12), (62 + fr - 2 + L, sy), (66 + L, sy - 7)]
    if not C['long']:
        pts[4] = (62 + bk - 3 + hs, hem); pts[6] = (62 + fr + 3 + hs, hem)
    m = cv.part(cv.poly(pts), C['robe'], sh=3.0, hi=1.8)
    cv.part(cv.poly([(64 + L, sy - 7), (68 + L, sy - 7), (70 + L, sy + 10), (66 + L, sy + 6)], smooth=False), C['inner'], sh=0, hi=0, ol=1.2, clip=m)
    cv.line([(68 + L, sy - 6), (72 + L * .6, sY - 2)], 1.1, clip=m)
    cv.line([(62 + 2, sY + 8), (62 + 4 + hs * .6, hem - 1)], 1.0, clip=erode(m, 0.7))
    sm = cv.poly([(62 + bk - 2, sY - 4), (62 + fr + 3, sY - 5), (62 + fr + 3, sY + 4), (62 + bk - 2, sY + 5)])
    cv.part(sm & dilate(m, 0.3), C['sash'], sh=1.5, hi=0.9)
    cv.part(cv.poly([(62 + bk, sY), (62 + bk - 6 + hs * .8, sY + 17), (62 + bk - 2 + hs * .8, sY + 18), (62 + bk + 3, sY + 3)], smooth=False), C['sash'], sh=1.2, hi=0)
    if 'scarf' in C:
        cv.part(cv.poly([(62 + bk - 2 + L, sy + 1), (62 + L, sy - 9), (62 + fr + L, sy - 5), (62 + fr + 2 + L, sy + 5), (62 + L, sy + 6), (62 + bk + 1, sy + 26 + hs * 0.2), (62 + bk - 5, sy + 22)]), C['scarf'], sh=2.0, hi=1.2)
    head_side(cv, C, hx, hy, p)
    # near arm
    if staff_near:
        if C['weapon'] and p['handBType'] == 'grip': stf(hF[0] + 1)
        arm(cv, C, near_sh, hF); hand(cv, hF[0], hF[1] + 3, 'grip' if p['handBType'] == 'grip' else 'fist')
    else:
        arm(cv, C, near_sh, hN); hand(cv, hN[0], hN[1] + 3, p['handAType'], ang=p.get('angA', 90))
    return finish(cv, p)


def finish(cv, p):
    im = cv.out()
    if p['squash'] != 1 or p['rot']:
        big = im.resize((CW * 2, CH * 2), Image.LANCZOS)
        prem = np.asarray(big).astype(float); a = prem[..., 3:] / 255; prem[..., :3] *= a
        pi = [Image.fromarray(prem[..., i].round().astype(np.uint8)) for i in range(4)]
        k = p['squash']; ang = math.radians(p['rot']); fx, fy = FEET[0] * 2, FEET[1] * 2
        # inverse map: output (x,y) -> input. scale y about the feet, then rotate about the feet
        ca, sa = math.cos(ang), math.sin(ang)
        a_, b_, d_, e_ = ca, sa / k, -sa, ca / k
        c_ = fx - a_ * fx - b_ * fy; f_ = fy - d_ * fx - e_ * fy
        pi = [ch.transform(big.size, Image.AFFINE, (a_, b_, c_, d_, e_, f_), Image.BICUBIC) for ch in pi]
        arr = np.dstack([np.asarray(ch).astype(float) for ch in pi]); a = arr[..., 3:] / 255
        arr[..., :3] = np.where(a > 0.004, arr[..., :3] / np.maximum(a, 0.004), 0)
        im = Image.fromarray(np.clip(arr, 0, 255).round().astype(np.uint8), 'RGBA').resize((CW, CH), Image.LANCZOS)
    return im


# ------------------------------------------------------------------ clips
def walk_frames(C, view, n=6):
    out = []
    for i in range(n):
        ph = 2 * math.pi * i / n; s = math.sin(ph); c = math.cos(ph)
        by = -abs(s) * 1.4 + 0.6
        if view in ('down', 'up'):
            sg = 1 if view == 'down' else -1
            p = P(by=by, hem=s * 1.6, fl=(0, sg * 2.5 * s, max(0, -s) * 4), fr=(0, -sg * 2.5 * s, max(0, s) * 4),
                  handA=(64 - 26, (150 if C['long'] else 146) + by + s * 3 * sg), handB=(64 + 27, (130 if C['long'] else 128) + by - s * 1.5), staff=(0, -s * 1.5))
            out.append(draw_front(C, p, back=view == 'up'))
        else:
            f = 1 if view == 'right' else -1
            p = P(by=by, hem=-s * 2.5, lean=1, fl=(-9 * s, 0, max(0, s) * 3.5), fr=(9 * s, 0, max(0, -s) * 3.5),
                  handA=(60 - 6 * s, (148 if C['long'] else 144) + by), handB=(82 + 2 * s, (128 if C['long'] else 126) + by), staff=(0, -abs(s) * 1.5), farSwing=-3 * s)
            if f < 0: p['handA'] = (60 + 6 * s, p['handA'][1])
            out.append(draw_side(C, p, f))
    return out


def ren_frames():
    C = CHARS['ren']; fr = {}
    fr['idle'] = [draw_front(C, P(by=b, hy=h, hem=hm, staff=(0, st))) for b, h, hm, st in ((0, 0, 0, 0), (-0.6, -0.4, 0.4, -0.5), (-1.2, -0.8, 0.7, -1), (-0.6, -0.3, 0.3, -0.5))]
    g = []
    for i, (ax, ay, ang, eyes, mouth, hy) in enumerate(((-30, 120, -20, 'open', 'shut', 0), (-33, 98, -15, 'open', 'smile', -0.5), (-36, 96, -32, 'smile', 'open', 0), (-31, 97, 0, 'smile', 'smile', 1.2))):
        g.append(draw_front(C, P(handA=(64 + ax + 6, ay), handAType='open', angA=ang, eyes=eyes, mouth=mouth, hy=hy, by=-0.4 * (i % 2))))
    fr['greet'] = g
    t = []
    for i, (m, ax, ay, hy) in enumerate((('open', -28, 132, 0), ('talk2', -30, 128, -0.6), ('open', -29, 130, 0.4), ('shut', -28, 134, 0))):
        t.append(draw_front(C, P(mouth=m, handA=(64 + ax + 4, ay), handAType='open', angA=-50, hy=hy, by=-0.3 * (i % 2))))
    fr['talk'] = t
    return C, fr


def sora_frames():
    C = CHARS['sora']; fr = {}
    fr['idle'] = [draw_front(C, P(by=b, hy=h, hem=hm, staff=(0, st))) for b, h, hm, st in ((0, 0, 0, 0), (-0.7, -0.4, 0.5, -0.6), (-1.3, -0.8, 0.8, -1.1), (-0.7, -0.3, 0.3, -0.6))]
    fr['talk'] = [draw_front(C, P(mouth=m, handA=(64 + ax, ay), handAType='open', angA=-55, hy=hy, by=-0.3 * (i % 2)))
                  for i, (m, ax, ay, hy) in enumerate((('open', -22, 134, 0), ('talk2', -24, 128, -0.6), ('open', -23, 131, 0.3), ('shut', -22, 136, 0)))]
    for v in ('down', 'up', 'left', 'right'): fr['walk_' + v] = walk_frames(C, v)
    salute = dict(handA=(56, 126), handB=(70, 126), handAType='open', handBType='fist', angA=10)
    fr['bow'] = [draw_front(C, P()), draw_front(C, P(**salute)), draw_front(C, P(**salute, bowd=4, by=1, eyes='closed')),
                 draw_front(C, P(**salute, bowd=8, by=2, eyes='closed')), draw_front(C, P(**salute, bowd=3, by=0.6))]
    s = []
    # demonstration strike in profile: stance, wind-up, step, palm strike, hold, recover
    st = [dict(fl=(-8, 0, 0), fr=(8, 0, 0), handA=(70, 132), handAType='fist', by=1),
          dict(fl=(-10, 0, 0), fr=(7, 0, 0), handA=(52, 128), handAType='fist', by=2, lean=-2, eyes='squeeze'),
          dict(fl=(-12, 0, 0), fr=(10, 0, 3), handA=(50, 126), handAType='fist', by=1, lean=-1, eyes='squeeze'),
          dict(fl=(-14, 0, 0), fr=(16, 0, 0), handA=(88, 122), handAType='open', angA=90, by=2, lean=3, mouth='shout', hem=-3),
          dict(fl=(-14, 0, 0), fr=(17, 0, 0), handA=(98, 121), handAType='open', angA=90, by=2.5, lean=5, mouth='shout', hem=-4),
          dict(fl=(-14, 0, 0), fr=(17, 0, 0), handA=(100, 121), handAType='open', angA=90, by=2.5, lean=5, mouth='shout', hem=-3),
          dict(fl=(-14, 0, 0), fr=(16, 0, 0), handA=(94, 122), handAType='open', angA=90, by=2, lean=4, hem=-2),
          dict(fl=(-12, 0, 0), fr=(13, 0, 0), handA=(80, 128), handAType='fist', by=1.5, lean=2, hem=-1),
          dict(fl=(-10, 0, 0), fr=(10, 0, 0), handA=(72, 132), handAType='fist', by=1, lean=1),
          dict(fl=(-8, 0, 0), fr=(8, 0, 0), handA=(66, 136), handAType='fist', by=0.5),
          dict(fl=(-6, 0, 0), fr=(6, 0, 0), by=0)]
    fr['demonstration_strike'] = [draw_side(C, P(**k), 1) for k in st]
    hurt = [P(lean=-3, hx=-2, hy=-1, eyes='squeeze', mouth='shout', handA=(30, 126), handAType='open', angA=-40, hem=-2),
            P(lean=-5, hx=-3, hy=-2, by=1, eyes='squeeze', mouth='shout', handA=(28, 118), handAType='open', angA=-50, hem=-3),
            P(lean=-2, hx=-1, hy=0, eyes='squeeze', mouth='open', handA=(34, 136), hem=-1)]
    fr['hurt'] = [draw_front(C, h) for h in hurt]
    ko = [dict(squash=.86, rot=-8), dict(squash=.68, rot=-12), dict(squash=.52, rot=-10), dict(squash=.48, rot=-9), dict(squash=.5, rot=-9)]
    kd = [draw_front(C, P(**{**hurt[1], **k, 'eyes': 'closed', 'mouth': 'open' if i < 2 else 'shut'})) for i, k in enumerate(ko)]
    fr['knockdown'] = kd
    return C, fr


def pack(frames, order, cols, path):
    seq = []; clips = {}
    for name in order:
        clips[name] = list(range(len(seq), len(seq) + len(frames[name]))); seq += frames[name]
    rows = math.ceil(len(seq) / cols)
    sheet = Image.new('RGBA', (cols * CW, rows * CH), (0, 0, 0, 0))
    for i, im in enumerate(seq): sheet.paste(im, ((i % cols) * CW, (i // cols) * CH))
    sheet.save(path, optimize=True)
    return clips, cols, rows, seq


def figure_height(seq):
    im = seq[0]; bb = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox(); return FEET[1] - bb[1]


def main():
    out_ren = 'assets/campaign-cast/master-ren'; out_sora = 'assets/campaign-cast/master-sora'
    os.makedirs(out_ren, exist_ok=True)
    C, fr = ren_frames()
    clips, cols, rows, seq = pack(fr, ['idle', 'greet', 'talk'], 4, out_ren + '/master-ren.png')
    man = {'subject': 'master-ren', 'style': 'toon', 'smoothing': True, 'cell': [CW, CH], 'columns': cols, 'rows': rows, 'feet': list(FEET),
           'figureHeight': figure_height(seq), 'directions': ['down'], 'clips': {
               'idle': {'frames': clips['idle'], 'fps': 4, 'loop': True},
               'greet': {'frames': clips['greet'], 'fps': 6, 'loop': False},
               'talk': {'frames': clips['talk'], 'fps': 6, 'loop': True}},
           'anchors': {'feet': list(FEET), 'center': [64, 130], 'head': [64, 79], 'caneHand': [91, 131]},
           'source': 'scripts/build-mentors-toon.py (original procedural toon art)'}
    open(out_ren + '/manifest.js', 'w').write('// Generated by scripts/build-mentors-toon.py. Do not edit by hand.\n'
                                             '// Stationary mentor: faces down/front only (idle, greet, talk).\nwindow.KiMasterRen=' + json.dumps(man) + ';\n')
    C, fr = sora_frames()
    order = ['idle', 'talk', 'walk_down', 'walk_up', 'walk_left', 'walk_right', 'bow', 'demonstration_strike', 'hurt', 'knockdown']
    clips, cols, rows, seq = pack(fr, order, 8, out_sora + '/master-sora.png')
    fps = {'idle': 4, 'talk': 6, 'walk_down': 9, 'walk_up': 9, 'walk_left': 9, 'walk_right': 9, 'bow': 6, 'demonstration_strike': 10, 'hurt': 7, 'knockdown': 7}
    cl = {k: {'frames': clips[k], 'fps': fps[k], 'loop': k in ('idle', 'talk') or k.startswith('walk')} for k in order}
    cl['knockdown']['frames'] = clips['hurt'][:2] + clips['knockdown']
    cl['demonstration_strike']['facing'] = 'right'
    man = {'subject': 'master-sora', 'style': 'toon', 'smoothing': True, 'cell': [CW, CH], 'columns': cols, 'rows': rows, 'feet': list(FEET),
           'figureHeight': figure_height(seq), 'clips': cl,
           'anchors': {'feet': list(FEET), 'center': [64, 128], 'head': [64, 70], 'staffHand': [91, 133]},
           'source': 'scripts/build-mentors-toon.py (original procedural toon art)'}
    open(out_sora + '/manifest.js', 'w').write('// Generated by scripts/build-mentors-toon.py. Do not edit by hand.\nwindow.KiMasterSora=' + json.dumps(man) + ';\n')
    print('ok')


if __name__ == '__main__':
    main()
