#!/usr/bin/env python3
"""Walkable building interiors: Kame House living room, the Capsule Corp lab,
Guru's house and the shared Namekian village hut.

Draws original chunky-toon art (dark ~0.75 world-unit outlines, light from the
top left, one base, one shadow and one highlight tone, soft contact shadows)
and writes, per room, into assets/interiors/:

  <room>-room.webp    the backdrop: floor, walls and everything standing against
                      the back wall (the player is always in front of these)
  <room>-props.webp   free-standing furniture, one sprite per prop, drawn by the
                      game at its feet y so the player passes in front/behind
  manifest.js         window.KiInteriorArt = {room: {room:{src,w,h},
                      props:{name:{sx,sy,sw,sh,ox,oy,w,h}}}}

Everything is authored in room-local world units (the game's coordinates) and
rendered at SCALE px per unit, supersampled SS times. A prop's (ox, oy) is the
world offset of its sprite's top-left corner from its foot point. The room
layout and collision live in interiors.js; keep the two in step.

Usage: python3 scripts/build-interiors.py
"""
import json, math, os
from PIL import Image, ImageDraw, ImageFilter

OUT = 'assets/interiors'
SCALE, SS = 4, 2
K = SCALE * SS
INK = (45, 27, 23, 255)
OW = 0.75          # outline width in world units (3 px in the shipped image)


def rgb(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


class Pen:
    """World-unit drawing on a supersampled RGBA canvas."""

    def __init__(self, x0, y0, x1, y1):
        self.ox, self.oy, self.w, self.h = x0, y0, x1 - x0, y1 - y0
        self.im = Image.new('RGBA', (round(self.w * K), round(self.h * K)), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def P(self, x, y):
        return ((x - self.ox) * K, (y - self.oy) * K)

    def box(self, x0, y0, x1, y1):
        a, b = self.P(x0, y0); c, d = self.P(x1, y1)
        return [a, b, c, d]

    def lw(self, w):
        return max(1, round(w * K))

    def rect(self, x0, y0, x1, y1, fill=None, line=INK, w=OW, r=0):
        if fill is not None:
            self.d.rounded_rectangle(self.box(x0, y0, x1, y1), radius=r * K, fill=fill)
        if line:
            self.d.rounded_rectangle(self.box(x0, y0, x1, y1), radius=r * K, outline=line, width=self.lw(w))

    def ell(self, cx, cy, rx, ry, fill=None, line=INK, w=OW):
        b = self.box(cx - rx, cy - ry, cx + rx, cy + ry)
        if fill is not None:
            self.d.ellipse(b, fill=fill)
        if line:
            self.d.ellipse(b, outline=line, width=self.lw(w))

    def poly(self, pts, fill=None, line=INK, w=OW):
        q = [self.P(*p) for p in pts]
        if fill is not None:
            self.d.polygon(q, fill=fill)
        if line:
            self.d.line(q + [q[0]], fill=line, width=self.lw(w), joint='curve')

    def line(self, pts, col=INK, w=OW):
        self.d.line([self.P(*p) for p in pts], fill=col, width=self.lw(w), joint='curve')

    def soft(self, paint, blur=2.0):
        """Paint on a temporary layer, blur it (world units) and blend it in."""
        layer = Pen(self.ox, self.oy, self.ox + self.w, self.oy + self.h)
        paint(layer)
        self.im.alpha_composite(layer.im.filter(ImageFilter.GaussianBlur(blur * K)))

    def masked(self, mask_paint, paint):
        """Paint only inside the area mask_paint fills (used for cel shading)."""
        layer = Pen(self.ox, self.oy, self.ox + self.w, self.oy + self.h)
        paint(layer)
        m = Pen(self.ox, self.oy, self.ox + self.w, self.oy + self.h)
        mask_paint(m)
        alpha = Image.new('L', layer.im.size, 0)
        alpha.paste(layer.im.getchannel('A'), mask=m.im.getchannel('A'))
        layer.im.putalpha(alpha)
        self.im.alpha_composite(layer.im)

    def out(self):
        return self.im.resize((round(self.w * SCALE), round(self.h * SCALE)), Image.LANCZOS)


def contact(p, cx, cy, rx, ry, a=90):
    p.soft(lambda q: q.ell(cx, cy, rx, ry, fill=(20, 12, 10, a), line=None), 1.6)


def block(p, x0, y0, x1, y1, base, shade, light, top=0, r=1.2):
    """A cel-shaded box seen in 3/4: front face x0..x1, y0..y1, optional top face."""
    if top:
        p.rect(x0, y0 - top, x1, y0 + r, fill=light, line=None, r=r)
    p.rect(x0, y0, x1, y1, fill=base, line=None, r=r)
    p.rect(x1 - (x1 - x0) * .14, y0, x1, y1, fill=shade, line=None, r=r)
    p.rect(x0, y1 - 2.2, x1, y1, fill=shade, line=None, r=r)
    p.rect(x0 + .8, y0 + .8, x0 + 2.2, y1 - 2.4, fill=light, line=None)
    if top:
        p.line([(x0, y0), (x1, y0)], INK, OW * .7)
    p.rect(x0, y0 - top, x1, y1, line=INK, r=r)


# --------------------------------------------------------------- Kame House
KW, KH, KWALL = 400, 280, 80


def kame_room():
    p = Pen(0, 0, KW, KH)
    wall, wall_s = rgb('f7e2bd'), rgb('efcfa2')
    # back wall: warm wallpaper with soft stripes, coral wainscot, ceiling beam
    p.rect(0, 0, KW, KWALL, fill=wall, line=None)
    for x in range(8, KW, 16):
        p.rect(x, 8, x + 6, 52, fill=wall_s, line=None)
    p.rect(0, 52, KW, KWALL, fill=rgb('df7f6c'), line=None)
    for x in range(0, KW, 20):
        p.rect(x, 56, x + 1.2, KWALL, fill=rgb('bd5f52'), line=None)
        p.rect(x + 1.2, 56, x + 2.4, KWALL, fill=rgb('f2a08e'), line=None)
    p.rect(0, 50, KW, 56, fill=rgb('f6b39c'), line=INK)
    p.rect(0, 0, KW, 8, fill=rgb('9c5e3a'), line=INK)
    p.rect(0, 6, KW, 8, fill=rgb('7a4429'), line=None)
    # floor: honey planks, two flat tones, staggered joints
    p.rect(0, KWALL, KW, KH, fill=rgb('e2aa69'), line=None)
    row = 0
    for y in range(KWALL, KH, 10):
        if row % 2:
            p.rect(0, y, KW, y + 10, fill=rgb('dba062'), line=None)
        p.line([(0, y), (KW, y)], rgb('b77a45'), .45)
        p.line([(0, y + .7), (KW, y + .7)], rgb('f3c68d'), .3)
        off = (row * 23) % 46
        for x in range(-46 + off, KW, 46):
            p.line([(x, y), (x, y + 10)], rgb('b77a45'), .45)
        row += 1
    # window light on the floor, contact shadow under the back wall
    p.soft(lambda q: q.poly([(200, 81), (248, 81), (266, 128), (216, 128)], fill=(255, 246, 214, 55), line=None), 3)
    p.soft(lambda q: q.rect(0, KWALL - 2, KW, KWALL + 7, fill=(70, 30, 20, 90), line=None), 2.2)
    p.line([(0, KWALL), (KW, KWALL)], INK, OW)

    # stairs up to the bedroom: an opening in the wall, steps climbing into it
    p.rect(6, 0, 58, KWALL, fill=rgb('4a2a22'), line=INK)
    steps = 8
    for i in range(steps):
        yb = 144 - i * 17
        p.rect(8, yb - 17, 56, yb - 8, fill=rgb('f0b878'), line=None)       # tread
        p.rect(8, yb - 8, 56, yb, fill=rgb('b8743f'), line=None)            # riser
        p.rect(8, yb - 17, 12, yb - 8, fill=rgb('ffd6a0'), line=None)
        p.line([(8, yb - 8), (56, yb - 8)], INK, .45)
        p.rect(8, yb - 17, 56, yb, line=INK, w=.55)
    p.soft(lambda q: q.rect(8, 0, 56, 26, fill=(10, 5, 5, 150), line=None), 3)
    # banister on the open side
    for i in range(steps):
        yb = 144 - i * 17
        p.rect(56, yb - 26, 59, yb - 4, fill=rgb('8c4f2e'), line=INK, w=.5)
    p.line([(57.5, 144 - 26), (57.5, 4)], INK, 3.0)
    p.line([(57.5, 144 - 26), (57.5, 4)], rgb('b06a3e'), 1.6)
    p.rect(54, 116, 61, 146, fill=rgb('9c5e3a'), line=INK, r=1)
    p.ell(57.5, 115, 3.2, 2.4, fill=rgb('c98552'), line=INK, w=.6)

    # bookshelf
    contact(p, 88, 93, 28, 3)
    block(p, 64, 24, 112, 93, rgb('a8693d'), rgb('83502d'), rgb('c98a55'), top=4)
    colours = ['e85d4f', '3f8fd8', 'f2c043', '5cb85c', '9b6bd6', 'f08a3c', '2fb5b0', 'e0607e']
    for s, sy in enumerate((30, 46, 62, 78)):
        p.rect(68, sy, 107, sy + 13, fill=rgb('5a3420'), line=None)
        x, i = 69.5, s * 3
        while x < 104:
            bw = 3 + (i * 7 % 3)
            bh = 10 - (i * 5 % 4)
            if s == 2 and 86 < x < 98:     # a little fishbowl on one shelf
                p.ell(92, sy + 7.5, 5, 5, fill=rgb('bfe9f7'), line=INK, w=.5)
                p.ell(91, sy + 8.5, 2, 1.2, fill=rgb('f08a3c'), line=None)
                x = 98.5; continue
            p.rect(x, sy + 13 - bh, x + bw, sy + 13, fill=rgb(colours[i % len(colours)]), line=INK, w=.4)
            p.rect(x + .5, sy + 14 - bh, x + 1.1, sy + 12, fill=(255, 255, 255, 90), line=None)
            x += bw + .3; i += 1
        p.soft(lambda q, sy=sy: q.rect(68, sy, 107, sy + 3, fill=(20, 8, 4, 120), line=None), .8)
        p.rect(66, sy + 13, 110, sy + 15, fill=rgb('c98a55'), line=INK, w=.45)
    # plant on top
    p.rect(80, 13, 92, 20, fill=rgb('d96a4a'), line=INK, w=.6, r=1)
    for a in (-1.1, -.5, 0, .55, 1.05):
        tip = (86 + math.sin(a) * 12, 13 - math.cos(a) * 11)
        p.poly([(86, 14), (tip[0] - 2.2, tip[1] + 3), tip, (tip[0] + 2.2, tip[1] + 3)], fill=rgb('4fb35a'), line=INK, w=.5)

    # TV on a low cabinet
    contact(p, 154, 97, 34, 3)
    block(p, 124, 72, 184, 96, rgb('a8693d'), rgb('83502d'), rgb('c98a55'), top=6)
    for dx in (126.5, 155.5):
        p.rect(dx, 76, dx + 26, 92, fill=rgb('b97a48'), line=INK, w=.5, r=1)
        p.ell(dx + 13, 84, 1.3, 1.3, fill=rgb('f2c043'), line=INK, w=.35)
    p.line([(140, 36), (133, 22)], INK, .6); p.line([(146, 36), (156, 21)], INK, .6)
    p.ell(133, 22, 1.2, 1.2, fill=rgb('e85d4f'), line=INK, w=.35)
    p.ell(156, 21, 1.2, 1.2, fill=rgb('e85d4f'), line=INK, w=.35)
    p.rect(132, 34, 176, 68, fill=rgb('8e94a3'), line=None, r=3)
    p.rect(170, 34, 176, 68, fill=rgb('6c7282'), line=None, r=2)
    p.rect(132, 34, 176, 68, line=INK, r=3)
    p.rect(136, 38, 168, 63, fill=rgb('5fc9f2'), line=INK, w=.6, r=2.5)
    p.poly([(138, 40), (150, 40), (140, 52)], fill=(255, 255, 255, 120), line=None)
    p.ell(172, 44, 1.6, 1.6, fill=rgb('f2c043'), line=INK, w=.35)
    p.ell(172, 50, 1.6, 1.6, fill=rgb('e85d4f'), line=INK, w=.35)

    # window with a sea view and pink curtains
    p.rect(196, 12, 252, 50, fill=rgb('fff7ea'), line=INK, r=1.5)
    p.rect(200, 16, 248, 31, fill=rgb('92d8f6'), line=None)
    p.rect(200, 31, 248, 46, fill=rgb('2f9fd3'), line=None)
    p.line([(200, 31), (248, 31)], rgb('d7f3ff'), .5)
    for wx in (206, 222, 236):
        p.line([(wx, 37 + (wx % 3)), (wx + 6, 37 + (wx % 3))], rgb('bfeaff'), .45)
    p.ell(212, 21, 5, 2.3, fill=(255, 255, 255, 255), line=None)
    p.ell(217, 20, 4, 2.6, fill=(255, 255, 255, 255), line=None)
    p.rect(200, 16, 248, 46, line=INK, w=.5)
    p.line([(224, 16), (224, 46)], INK, 1.4); p.line([(224, 16), (224, 46)], rgb('fff7ea'), .7)
    p.rect(192, 10, 256, 14, fill=rgb('9c5e3a'), line=INK, w=.6, r=1)
    for cx, flip in ((198, 1), (250, -1)):
        pts = [(cx - 5 * flip, 12), (cx + 7 * flip, 12), (cx + 4 * flip, 32), (cx + 7 * flip, 52), (cx - 5 * flip, 52)]
        p.poly(pts, fill=rgb('f48fa8'), line=INK, w=.6)
        p.line([(cx + 1 * flip, 14), (cx + 1 * flip, 50)], rgb('d76a86'), .6)
    p.rect(192, 50, 256, 53, fill=rgb('fff2dc'), line=INK, w=.55)
    # wall clock
    p.ell(266, 26, 7.5, 7.5, fill=rgb('fff7ea'), line=INK)
    p.ell(266, 26, 7.5, 7.5, line=rgb('3f8fd8'), w=1)
    p.ell(266, 26, 7.5, 7.5, line=INK, w=.6)
    p.line([(266, 26), (266, 21)], INK, .55); p.line([(266, 26), (269.5, 27.5)], INK, .55)

    # kitchen corner: wall cabinets, tiled splash, counter with sink and stove, fridge
    p.rect(276, 34, 362, 62, fill=rgb('fbf8f1'), line=None)
    for y in range(34, 62, 5):
        p.line([(276, y), (362, y)], rgb('d8e7ec'), .35)
    for x in range(276, 362, 5):
        p.line([(x, 34), (x, 62)], rgb('d8e7ec'), .35)
    p.rect(276, 34, 362, 62, line=INK, w=.5)
    block(p, 276, 10, 362, 33, rgb('7cc8b2'), rgb('56a08b'), rgb('a6e2d0'))
    for x in (278, 299.5, 321, 342.5):
        p.rect(x, 12, x + 19, 30, fill=rgb('8fd5c0'), line=INK, w=.45, r=1)
        p.rect(x + 8.5, 26, x + 10.5, 28, fill=rgb('f2c043'), line=INK, w=.3)
    contact(p, 330, 101, 60, 3)
    block(p, 276, 72, 362, 100, rgb('7cc8b2'), rgb('56a08b'), rgb('a6e2d0'), top=8)
    p.rect(275, 64, 363, 72, fill=rgb('f7f3ea'), line=INK, r=1)
    for x in (278, 299.5, 321, 342.5):
        p.rect(x, 75, x + 19, 96, fill=rgb('8fd5c0'), line=INK, w=.45, r=1)
        p.rect(x + 7, 77, x + 12, 78.6, fill=rgb('f2c043'), line=INK, w=.3)
    p.ell(305, 68, 11, 3, fill=rgb('9fb6c4'), line=INK, w=.55)       # sink
    p.ell(305, 68.6, 8, 1.8, fill=rgb('7f97a6'), line=None)
    p.line([(305, 64.5), (305, 58), (309, 58)], INK, 1.5); p.line([(305, 64.5), (305, 58), (309, 58)], rgb('cfd8de'), .7)
    for bx in (334, 349):                                            # stove
        p.ell(bx, 68, 5.2, 2.3, fill=rgb('3d3537'), line=INK, w=.5)
    p.ell(349, 63, 5, 4, fill=rgb('e5513f'), line=INK, w=.55)          # kettle
    p.rect(347, 57.5, 351, 59.5, fill=rgb('e5513f'), line=INK, w=.4)
    p.line([(353.5, 62), (357, 59)], INK, 1.3)
    p.rect(344.5, 61, 347, 64, fill=(255, 255, 255, 110), line=None)
    contact(p, 380, 101, 20, 3)
    block(p, 363, 18, 397, 100, rgb('f3ecd9'), rgb('d6cbb0'), rgb('fffaf0'), top=4, r=2.5)
    p.line([(363, 46), (397, 46)], INK, .6)
    p.rect(367, 30, 369, 42, fill=rgb('aab3bd'), line=INK, w=.4)
    p.rect(367, 51, 369, 66, fill=rgb('aab3bd'), line=INK, w=.4)
    p.rect(377, 24, 385, 32, fill=rgb('fff6a8'), line=INK, w=.4)
    p.ell(388, 56, 2, 2, fill=rgb('e85d4f'), line=INK, w=.35)

    # side walls and the front sill with the doorway
    p.rect(0, KWALL, 4, KH, fill=rgb('c96e5e'), line=INK, w=.6)
    p.rect(KW - 4, KWALL, KW, KH, fill=rgb('b65e50'), line=INK, w=.6)
    p.soft(lambda q: q.rect(4, KWALL, 9, KH, fill=(70, 30, 20, 70), line=None), 1.5)
    # rug with a wave border
    p.soft(lambda q: q.rect(93, 129, 231, 215, fill=(60, 25, 15, 60), line=None, r=10), 1.2)
    p.rect(92, 126, 228, 212, fill=rgb('f4e3b6'), line=INK, w=.6, r=10)
    p.rect(98, 132, 222, 206, fill=rgb('39a6b6'), line=None, r=7)
    p.rect(104, 138, 216, 200, fill=rgb('2f8fa0'), line=None, r=5)
    for yy in (135, 203):
        pts = [(x, yy + math.sin(x / 4.2) * 1.4) for x in range(104, 217, 2)]
        p.line(pts, rgb('f4e3b6'), .7)
    # doormat and threshold
    p.rect(176, KH - 7, 224, KH, fill=rgb('f3c68d'), line=INK, w=.6)
    p.rect(0, KH - 6, 176, KH, fill=rgb('8c4f2e'), line=INK, w=.6)
    p.rect(224, KH - 6, KW, KH, fill=rgb('8c4f2e'), line=INK, w=.6)
    p.rect(182, KH - 19, 218, KH - 8, fill=rgb('e85d4f'), line=INK, w=.55, r=2)
    for x in range(186, 216, 6):
        p.rect(x, KH - 17, x + 3, KH - 10, fill=rgb('f2c043'), line=None)
    return p.out()


def sofa(p):
    # seen from behind (it faces the TV): tall back, armrests, cushion tops
    contact(p, 0, 0, 52, 4)
    base, shade, light = rgb('f2b13c'), rgb('c9831f'), rgb('ffd570')
    p.rect(-46, -26, 46, -14, fill=light, line=INK, r=4)             # seat cushions beyond
    for x in (-30, 0, 30):
        p.rect(x - 14, -27, x + 14, -17, fill=rgb('ffe08e'), line=INK, w=.5, r=3)
    p.rect(-46, -18, 46, 0, fill=base, line=None, r=3)               # backrest
    p.rect(-46, -6, 46, 0, fill=shade, line=None, r=2)
    p.rect(-44, -17, 44, -15, fill=light, line=None)
    for x in (-15, 15):
        p.line([(x, -17), (x, -2)], shade, .6)
    p.rect(-46, -18, 46, 0, line=INK, r=3)
    for sx in (-1, 1):                                                 # armrests
        x0 = -52 if sx < 0 else 42
        p.rect(x0, -26, x0 + 10, 0, fill=base, line=None, r=4)
        p.rect(x0 + 6.5, -24, x0 + 10, 0, fill=shade, line=None, r=3)
        p.rect(x0, -28, x0 + 10, -22, fill=light, line=None, r=3)
        p.rect(x0, -28, x0 + 10, 0, line=INK, r=4)
    p.rect(-36, -24, -22, -18, fill=rgb('e85d4f'), line=INK, w=.5, r=2)   # throw pillow
    p.rect(26, -25, 38, -19, fill=rgb('3f8fd8'), line=INK, w=.5, r=2)


def coffee_table(p):
    contact(p, 0, 0, 24, 3)
    p.rect(-19, -6, -16, 0, fill=rgb('83502d'), line=INK, w=.5)
    p.rect(16, -6, 19, 0, fill=rgb('83502d'), line=INK, w=.5)
    p.ell(0, -9, 23, 7, fill=rgb('83502d'), line=INK)
    p.ell(0, -10.5, 23, 7, fill=rgb('c98a55'), line=INK)
    p.ell(-4, -12, 15, 3.5, fill=rgb('dca06a'), line=None)
    p.poly([(-12, -12), (-3, -14), (-1, -10), (-10, -8)], fill=rgb('fbf8f1'), line=INK, w=.45)   # magazine
    p.line([(-9, -11), (-4, -12)], rgb('e85d4f'), .6)
    p.ell(9, -12, 2.6, 1.4, fill=rgb('fbf8f1'), line=INK, w=.45)                                # cup
    p.rect(6.4, -16, 11.6, -12, fill=rgb('fbf8f1'), line=None)
    p.line([(6.4, -16), (6.4, -12)], INK, .45); p.line([(11.6, -16), (11.6, -12)], INK, .45)
    p.ell(9, -16, 2.6, 1.2, fill=rgb('8a4b2a'), line=INK, w=.45)


def dining_table(p):
    contact(p, 0, 0, 32, 4)
    for sx in (-24, 24):                         # stools
        p.rect(sx - 1.2, -8, sx + 1.2, 0, fill=rgb('83502d'), line=INK, w=.45)
        p.ell(sx, -9, 6.5, 3, fill=rgb('e85d4f'), line=INK, w=.6)
        p.ell(sx - 1.5, -9.8, 3.5, 1.2, fill=rgb('f48a7c'), line=None)
    p.rect(-2.5, -12, 2.5, 0, fill=rgb('83502d'), line=INK, w=.55)
    p.ell(0, 0, 8, 2, fill=rgb('83502d'), line=INK, w=.55)
    p.ell(0, -14, 17, 6, fill=rgb('83502d'), line=INK)
    p.ell(0, -15.5, 17, 6, fill=rgb('fbf8f1'), line=INK)
    p.ell(-3, -16.5, 10, 3, fill=rgb('ffffff'), line=None)
    for i in range(6):                             # checked cloth trim
        a = math.pi * (.15 + i * .14)
        p.ell(math.cos(a) * -16, -15.5 + math.sin(a) * 5.6, 1.4, .9, fill=rgb('e85d4f'), line=None)
    p.ell(4, -17, 4.5, 2.2, fill=rgb('f2c043'), line=INK, w=.5)     # fruit bowl
    p.ell(3, -18.5, 1.6, 1.4, fill=rgb('e85d4f'), line=INK, w=.35)
    p.ell(5.6, -18.8, 1.4, 1.3, fill=rgb('f08a3c'), line=INK, w=.35)


def palm_pot(p):
    contact(p, 0, 0, 10, 2.5)
    for a in (-1.25, -.7, -.2, .3, .8, 1.3):
        tip = (math.sin(a) * 15, -16 - math.cos(a) * 12)
        mid = (math.sin(a) * 8, -20 - math.cos(a) * 9)
        p.poly([(0, -12), (mid[0] - 3, mid[1]), tip, (mid[0] + 3, mid[1] + 1)], fill=rgb('4fb35a'), line=INK, w=.55)
        p.line([(0, -12), mid, tip], rgb('2f8a3c'), .4)
    p.poly([(-7, -12), (7, -12), (5, 0), (-5, 0)], fill=rgb('e07a4f'), line=None)
    p.poly([(3, -12), (7, -12), (5, 0), (2, 0)], fill=rgb('b95a38'), line=None)
    p.poly([(-7, -12), (7, -12), (5, 0), (-5, 0)], line=INK)
    p.rect(-8, -14, 8, -11, fill=rgb('f29a6c'), line=INK, w=.55, r=1)


# ----------------------------------------------------------- Capsule Corp lab
CW, CH = 440, 320
FCX, FCY, FRX, FRY = 220, 212, 208, 104     # floor ellipse


def floor_top(x):
    t = max(0.0, 1 - ((x - FCX) / FRX) ** 2)
    return FCY - FRY * math.sqrt(t)


def capsule_room():
    p = Pen(0, 0, CW, CH)
    p.rect(0, 0, CW, CH, fill=rgb('1e2436'), line=None)
    for x in range(0, CW, 40):
        p.line([(x, 0), (x, CH)], rgb('262d42'), .6)
    # cylindrical back wall following the floor's far rim
    xs = [FCX - FRX + i * (2 * FRX) / 80 for i in range(81)]
    rim = [(x, floor_top(x)) for x in xs]
    top = [(x, y - 100) for x, y in rim]
    p.poly(top + rim[::-1], fill=rgb('f4f2ec'), line=None)
    # shading: darker towards both ends (top-left light keeps the left a touch brighter)
    for side, a in ((-1, 70), (1, 105)):
        def shade(q, side=side, a=a):
            band = [(x, y) for x, y in rim if (x - FCX) * side > FRX * .55]
            q.poly([(x, y - 100) for x, y in band] + band[::-1], fill=(120, 130, 150, a), line=None)
        p.soft(shade, 6)
    def band(off0, off1, col):
        p.poly([(x, y - off0) for x, y in rim] + [(x, y - off1) for x, y in rim[::-1]], fill=col, line=None)
    band(22, 6, rgb('f3c430'))
    band(24, 22, rgb('3a6fd6'))
    band(6, 0, rgb('c79a1d'))
    band(100, 92, rgb('3a6fd6'))
    for i in range(1, 12):                      # wall panel seams
        x = FCX - FRX + i * 2 * FRX / 12
        y = floor_top(x)
        p.line([(x, y - 92), (x, y - 24)], rgb('d9d6cc'), .5)
    p.line(top, INK, OW); p.line(rim, INK, OW)
    p.line([top[0], rim[0]], INK, OW); p.line([top[-1], rim[-1]], INK, OW)
    # portholes between the shelves and the console
    for wx in (148, 292):
        wy = floor_top(wx) - 64
        p.ell(wx, wy, 12, 12, fill=rgb('aab6c6'), line=INK)
        p.ell(wx, wy, 9, 9, fill=rgb('8ed6f6'), line=INK, w=.55)
        p.ell(wx - 3, wy + 3, 6, 2.6, fill=rgb('ffffff'), line=None)
        p.poly([(wx - 6, wy - 4), (wx - 1, wy - 7), (wx - 4, wy + 1)], fill=(255, 255, 255, 150), line=None)

    # floor: pale tiles, blue rings, a capsule emblem at the centre
    def floor(q, inset=0, col=rgb('e8eef3')):
        q.ell(FCX, FCY, FRX - inset, FRY - inset * .5, fill=col, line=None)
    floor(p, 0, rgb('7c8796'))
    floor(p, 5, rgb('e8eef3'))
    def grid(q):
        for x in range(0, CW, 18):
            q.line([(x, 0), (x, CH)], rgb('c9d4de'), .45)
        for y in range(0, CH, 12):
            q.line([(0, y), (CW, y)], rgb('c9d4de'), .45)
    p.masked(lambda q: floor(q, 5), grid)
    p.soft(lambda q: q.poly([(x, y - 2) for x, y in rim] + [(x, y + 12) for x, y in rim[::-1]], fill=(40, 50, 80, 90), line=None), 3)
    p.ell(FCX, FCY, FRX, FRY, line=INK)
    p.ell(FCX, FCY, FRX - 5, FRY - 2.5, line=rgb('5d6878'), w=.5)
    ex, ey = 220, 230
    p.ell(ex, ey, 74, 34, line=rgb('9fc0ea'), w=1.6)
    p.ell(ex, ey, 46, 21, fill=rgb('d9e6f3'), line=rgb('3a6fd6'), w=1.2)
    p.ell(ex, ey, 30, 13.5, fill=rgb('f3c430'), line=INK, w=.6)
    p.ell(ex, ey, 22, 9.5, fill=rgb('fbf8f1'), line=INK, w=.55)
    p.rect(ex - 12, ey - 4, ex + 12, ey + 4, fill=rgb('fbf8f1'), line=INK, w=.55, r=4)     # capsule mark
    p.rect(ex, ey - 4, ex + 12, ey + 4, fill=rgb('3a6fd6'), line=None, r=4)
    p.rect(ex - 12, ey - 4, ex + 12, ey + 4, line=INK, w=.55, r=4)
    p.line([(ex, ey - 4), (ex, ey + 4)], INK, .5)
    # doorway at the front of the rim
    p.rect(196, 306, 244, 318, fill=rgb('3a6fd6'), line=INK, w=.6, r=2)
    for x in (204, 214, 224, 234):
        p.poly([(x, 309), (x + 4, 312), (x, 315)], fill=rgb('f3c430'), line=None)

    # computer console against the back wall
    p.rect(164, 18, 276, 76, fill=rgb('6c7787'), line=INK, r=3)
    p.rect(168, 22, 272, 72, fill=rgb('1d3550'), line=INK, w=.55, r=2)
    for i, (sx, sw) in enumerate(((171, 46), (220, 49))):
        p.rect(sx, 25, sx + sw, 69, fill=rgb('22486a'), line=rgb('3d7fb0'), w=.45, r=1.5)
    pts = [(173 + i * 2.1, 52 - 9 * math.sin(i * .55) * (1 - i / 30)) for i in range(21)]
    p.line(pts, rgb('7cf28a'), .7)
    for i in range(6):
        h = 6 + (i * 7 % 13)
        p.rect(174 + i * 7, 66 - h, 178 + i * 7, 66, fill=rgb('5ef0ff'), line=None)
    p.ell(244, 44, 13, 13, line=rgb('5ef0ff'), w=.6)
    p.ell(244, 44, 7, 7, line=rgb('5ef0ff'), w=.5)
    p.line([(231, 44), (257, 44)], rgb('5ef0ff'), .4); p.line([(244, 31), (244, 57)], rgb('5ef0ff'), .4)
    p.ell(249, 39, 1.6, 1.6, fill=rgb('ff7a6a'), line=None)
    for y in range(60, 67, 3):
        p.line([(224, y), (266, y)], rgb('3d7fb0'), .5)
    p.poly([(170, 24), (190, 24), (172, 40)], fill=(255, 255, 255, 40), line=None)
    contact(p, 220, 131, 60, 4)
    block(p, 162, 108, 278, 130, rgb('dfe4ea'), rgb('b6bfca'), rgb('f7f9fb'), top=12, r=2)
    p.rect(162, 96, 278, 108, fill=rgb('aeb8c4'), line=INK, r=2)
    for i in range(16):                                         # keys and buttons
        bx, by = 168 + i * 6.6, 99 + (i % 2) * 4
        col = ['f3c430', '5ef0ff', 'ff7a6a', '7cf28a'][i % 4] if i % 3 == 0 else 'eef2f6'
        p.rect(bx, by, bx + 4.6, by + 3, fill=rgb(col), line=INK, w=.35, r=.6)
    p.rect(166, 112, 274, 115, fill=rgb('f3c430'), line=INK, w=.4)
    p.rect(206, 118, 234, 127, fill=rgb('c7ced7'), line=INK, w=.45, r=1)

    # capsule shelves left and right
    for x0 in (42, 312):
        x1 = x0 + 86
        base = max(floor_top(x0 + 8), floor_top(x1 - 8)) + 4
        contact(p, (x0 + x1) / 2, base, 46, 4)
        block(p, x0, 44, x1, base, rgb('9aa6b4'), rgb('76808f'), rgb('c6d0db'), top=5, r=2)
        for r, sy in enumerate(range(50, int(base) - 14, 18)):
            p.rect(x0 + 4, sy, x1 - 4, sy + 14, fill=rgb('3b4558'), line=None, r=1)
            p.soft(lambda q, sy=sy: q.rect(x0 + 4, sy, x1 - 4, sy + 3, fill=(0, 0, 0, 120), line=None), .8)
            col = ['e85d4f', '3a6fd6', 'f3c430', '5cb85c', 'f08a3c'][(r + (x0 > 200)) % 5]
            for i in range(7):
                cx = x0 + 10 + i * 11
                if (i + r + x0) % 9 == 4:
                    continue                        # a gap where one was taken
                p.rect(cx - 4.5, sy + 4, cx + 4.5, sy + 12.5, fill=rgb('fbf8f1'), line=None, r=4)
                p.rect(cx - 4.5, sy + 8.5, cx + 4.5, sy + 12.5, fill=rgb(col), line=None, r=2)
                p.rect(cx - 4.5, sy + 4, cx + 4.5, sy + 12.5, line=INK, w=.45, r=4)
                p.line([(cx - 4.5, sy + 8.4), (cx + 4.5, sy + 8.4)], INK, .35)
                p.ell(cx - 1.8, sy + 6, 1, .8, fill=(255, 255, 255, 255), line=None)
            p.rect(x0 + 2, sy + 14, x1 - 2, sy + 16.5, fill=rgb('c6d0db'), line=INK, w=.45)
        p.rect(x0 + 30, 38, x1 - 30, 44, fill=rgb('3a6fd6'), line=INK, w=.5, r=1)
    return p.out()


def workbench(p, kind):
    contact(p, 0, 0, 38, 4)
    for lx in (-31, 27):
        p.rect(lx, -14, lx + 4, 0, fill=rgb('6c7787'), line=INK, w=.55)
    p.rect(-30, -8, 30, -6, fill=rgb('6c7787'), line=INK, w=.45)
    block(p, -34, -20, 34, -13, rgb('f3c430'), rgb('c79a1d'), rgb('ffe27a'), top=13, r=1.5)
    p.rect(-33, -32, 33, -21, fill=rgb('dfe4ea'), line=INK, w=.55, r=1.2)
    if kind == 'tools':
        p.rect(-28, -30, -10, -24, fill=rgb('3b4558'), line=INK, w=.45, r=1)      # toolbox lid open
        p.line([(-24, -27), (-14, -27)], rgb('e85d4f'), .9)
        p.line([(-6, -29), (6, -25)], INK, 1.6); p.line([(-6, -29), (6, -25)], rgb('aab3bd'), .8)   # wrench
        p.ell(-6, -29, 1.8, 1.4, line=INK, w=.5)
        p.ell(15, -27, 6, 3, fill=rgb('aab3bd'), line=INK, w=.5)                    # gadget
        p.rect(12, -33, 18, -27, fill=rgb('3a6fd6'), line=INK, w=.45, r=1)
        p.ell(15, -31, 1.2, 1.2, fill=rgb('5ef0ff'), line=None)
        p.line([(18, -30), (24, -36), (28, -34)], INK, .6)                           # lamp arm
        p.poly([(26, -38), (32, -35), (28, -31)], fill=rgb('e85d4f'), line=INK, w=.5)
    else:
        p.rect(-26, -40, -4, -26, fill=rgb('3b4558'), line=INK, w=.55, r=1.5)      # monitor
        p.rect(-24, -38, -6, -28, fill=rgb('22486a'), line=None, r=1)
        p.line([(-23, -31), (-19, -35), (-15, -32), (-10, -36), (-7, -34)], rgb('7cf28a'), .5)
        p.rect(-17, -26, -13, -23, fill=rgb('6c7787'), line=INK, w=.4)
        p.rect(4, -30, 22, -24, fill=rgb('fbf8f1'), line=None, r=3)               # capsule in a clamp
        p.rect(13, -30, 22, -24, fill=rgb('e85d4f'), line=None, r=3)
        p.rect(4, -30, 22, -24, line=INK, w=.5, r=3)
        p.rect(1, -31, 4, -23, fill=rgb('6c7787'), line=INK, w=.45)
        p.rect(22, -31, 25, -23, fill=rgb('6c7787'), line=INK, w=.45)
        p.line([(26, -27), (30, -30)], INK, 1.2); p.line([(26, -27), (30, -30)], rgb('f3c430'), .5)


def robot_arm(p):
    contact(p, 0, 0, 16, 3.5)
    p.ell(0, -4, 14, 5, fill=rgb('6c7787'), line=INK)
    p.ell(0, -6, 14, 5, fill=rgb('9aa6b4'), line=INK)
    p.ell(-3, -7, 7, 2, fill=rgb('c6d0db'), line=None)
    p.rect(-4, -18, 4, -6, fill=rgb('3b4558'), line=INK, w=.6)
    p.ell(0, -18, 6, 6, fill=rgb('3b4558'), line=INK)
    # upper arm and forearm (yellow), joints dark
    p.poly([(-3, -21), (3, -17), (-12, -42), (-18, -38)], fill=rgb('f3c430'), line=INK)
    p.poly([(-3, -21), (-1, -20), (-15, -41), (-18, -38)], fill=rgb('ffe27a'), line=None)
    p.poly([(-3, -21), (3, -17), (-12, -42), (-18, -38)], line=INK)
    p.ell(-15, -41, 4.6, 4.6, fill=rgb('3b4558'), line=INK)
    p.poly([(-17, -44), (-13, -38), (6, -46), (3, -51)], fill=rgb('f3c430'), line=INK)
    p.ell(5, -49, 3.6, 3.6, fill=rgb('3b4558'), line=INK)
    p.ell(-15, -41, 1.6, 1.6, fill=rgb('5ef0ff'), line=None)
    # claw holding a capsule
    p.line([(6, -52), (12, -55), (14, -51)], INK, 1.7); p.line([(6, -52), (12, -55), (14, -51)], rgb('aab3bd'), .8)
    p.line([(6, -46), (12, -43), (14, -47)], INK, 1.7); p.line([(6, -46), (12, -43), (14, -47)], rgb('aab3bd'), .8)
    p.rect(11, -52, 21, -46, fill=rgb('fbf8f1'), line=None, r=3)
    p.rect(16, -52, 21, -46, fill=rgb('3a6fd6'), line=None, r=3)
    p.rect(11, -52, 21, -46, line=INK, w=.5, r=3)


def test_pod(p):
    contact(p, 0, 0, 15, 3.5)
    p.ell(0, -4, 13, 4.6, fill=rgb('6c7787'), line=INK)
    p.rect(-13, -10, 13, -4, fill=rgb('9aa6b4'), line=None)
    p.line([(-13, -10), (-13, -4)], INK, OW); p.line([(13, -10), (13, -4)], INK, OW)
    p.ell(0, -10, 13, 4.6, fill=rgb('c6d0db'), line=INK)
    p.rect(-11, -44, 11, -10, fill=(150, 225, 245, 150), line=None)
    p.ell(0, -10, 11, 3.8, fill=(120, 205, 235, 160), line=None)
    for by in (-18, -26, -33, -39):                        # bubbles
        p.ell(-3 + (by % 5), by, 1.3, 1.3, line=(255, 255, 255, 220), w=.4)
    p.rect(-4, -30, 4, -20, fill=rgb('7cf28a'), line=INK, w=.5, r=3)   # a sprouting seed
    p.poly([(0, -30), (-5, -35), (0, -33)], fill=rgb('4fb35a'), line=INK, w=.4)
    p.poly([(0, -30), (5, -36), (1, -33)], fill=rgb('4fb35a'), line=INK, w=.4)
    p.rect(-9, -42, -6, -14, fill=(255, 255, 255, 110), line=None, r=1.5)
    p.line([(-11, -44), (-11, -10)], INK, OW); p.line([(11, -44), (11, -10)], INK, OW)
    p.ell(0, -46, 13, 4.4, fill=rgb('9aa6b4'), line=INK)
    p.ell(0, -48, 13, 4.4, fill=rgb('dfe4ea'), line=INK)
    p.ell(0, -48, 4, 1.4, fill=rgb('f3c430'), line=INK, w=.45)


# Props: name -> (draw, bbox x0, y0, x1, y1 relative to the foot point)
KAME_PROPS = {
    'sofa': (sofa, -56, -32, 56, 6),
    'coffee-table': (coffee_table, -26, -22, 26, 5),
    'dining-table': (dining_table, -34, -26, 34, 6),
    'palm-pot': (palm_pot, -18, -32, 18, 4),
}
CAPSULE_PROPS = {
    'bench-tools': (lambda p: workbench(p, 'tools'), -40, -42, 40, 6),
    'bench-monitor': (lambda p: workbench(p, 'monitor'), -40, -44, 40, 6),
    'robot-arm': (robot_arm, -24, -60, 26, 5),
    'test-pod': (test_pod, -18, -54, 18, 5),
}


# ------------------------------------------------------- Namek domed houses
# One shared style for the white Namekian domes: a round floor of pale
# sandstone rings, a curved white wall with round windows that let in the
# green Namek sky, a ribbed teal ceiling and teal leaf trim (the sanctuary's
# crest). Guru's house is the larger hall with the elder's raised seat; the
# village huts share one smaller room.
NK = {
    'wall': rgb('f3f0e4'), 'wall_s': rgb('d9d6c4'), 'wall_l': rgb('fffdf6'),
    'teal': rgb('2fae9c'), 'teal_s': rgb('1f7f74'), 'teal_l': rgb('7fdcc8'),
    'ceil': rgb('24534d'), 'ceil_l': rgb('2f6a61'),
    'stone': rgb('e7dcbd'), 'stone_s': rgb('cbbb92'), 'stone_l': rgb('f6efd8'),
    'sky': rgb('c4ef8c'), 'sky_d': rgb('86d16e'), 'leaf': rgb('3fae6a'), 'leaf_s': rgb('2b7f52'),
    'orange': rgb('f0a23a'), 'orange_s': rgb('c8781f'), 'clay': rgb('d98a52'), 'clay_s': rgb('aa6236'),
    'clay_l': rgb('f2b27c'), 'straw': rgb('e9cf86'), 'straw_s': rgb('c8a95c'),
}


class Dome:
    """The floor ellipse (cx, cy, rx, ry) and the curved wall standing on its far rim."""

    def __init__(self, w, h, cx, cy, rx, ry, wall):
        self.w, self.h, self.cx, self.cy, self.rx, self.ry, self.wall = w, h, cx, cy, rx, ry, wall
        xs = [cx - rx + i * (2 * rx) / 96 for i in range(97)]
        self.rim = [(x, self.top(x)) for x in xs]

    def top(self, x):
        t = max(0.0, 1 - ((x - self.cx) / self.rx) ** 2)
        return self.cy - self.ry * math.sqrt(t)

    def band(self, p, off0, off1, col, x0=None, x1=None):
        pts = [(x, y) for x, y in self.rim if (x0 is None or x >= x0) and (x1 is None or x <= x1)]
        p.poly([(x, y - off0) for x, y in pts] + [(x, y - off1) for x, y in pts[::-1]], fill=col, line=None)


def dome_shell(p, d):
    """Ceiling, curved wall, trim, floor rings and the cut front rim."""
    W, H = d.w, d.h
    p.rect(0, 0, W, H, fill=NK['ceil'], line=None)
    # ribs of the dome converge above the room (light from the top left)
    for i in range(-7, 8):
        x = d.cx + i * W / 13
        p.line([(d.cx + i * 6, -40), (x, d.cy)], NK['ceil_l'] if i < 0 else rgb('1d4540'), 1.6)
    top = [(x, y - d.wall) for x, y in d.rim]
    p.poly(top + d.rim[::-1], fill=NK['wall'], line=None)
    # cel shade: right end of the curve in shadow, left end lit
    p.soft(lambda q: q.poly([(x, y - d.wall) for x, y in d.rim if x > d.cx + d.rx * .45] +
                            [(x, y) for x, y in d.rim if x > d.cx + d.rx * .45][::-1], fill=(120, 130, 110, 110), line=None), 6)
    p.soft(lambda q: q.poly([(x, y - d.wall) for x, y in d.rim if x < d.cx - d.rx * .5] +
                            [(x, y) for x, y in d.rim if x < d.cx - d.rx * .5][::-1], fill=(255, 255, 250, 120), line=None), 6)
    # plaster blocks like the outside of the domes
    for row, (o0, o1) in enumerate(((d.wall - 10, d.wall * .62), (d.wall * .62, d.wall * .3))):
        for i in range(1, 16):
            x = d.cx - d.rx + (i + row * .5) * 2 * d.rx / 16
            y = d.top(x)
            p.line([(x, y - o0), (x, y - o1)], NK['wall_s'], .5)
        d.band(p, o1 + .4, o1 - .4, NK['wall_s'])
    d.band(p, d.wall, d.wall - 7, NK['teal'])          # teal cornice under the ceiling
    d.band(p, d.wall - 5, d.wall - 7, NK['teal_s'])
    d.band(p, d.wall, d.wall - 1.6, NK['teal_l'])
    d.band(p, 9, 0, NK['wall_s'])                       # skirting
    d.band(p, 9, 7.6, NK['wall_l'])
    p.line(top, INK, OW); p.line(d.rim, INK, OW)
    p.line([top[0], d.rim[0]], INK, OW); p.line([top[-1], d.rim[-1]], INK, OW)

    # floor: concentric sandstone rings with staggered joints
    p.ell(d.cx, d.cy, d.rx, d.ry, fill=NK['stone_s'], line=None)
    p.ell(d.cx, d.cy, d.rx - 4, d.ry - 2, fill=NK['stone'], line=None)

    def rings(q):
        n = 6
        for k in range(1, n):
            f = k / n
            q.ell(d.cx, d.cy + 4 * (1 - f), d.rx * f, d.ry * f, line=NK['stone_s'], w=.5)
            q.ell(d.cx + .5, d.cy + 4 * (1 - f) + .9, d.rx * f, d.ry * f, line=NK['stone_l'], w=.3)
            for j in range(10 + k * 4):
                a = (j + (k % 2) * .5) / (10 + k * 4) * 2 * math.pi
                r0, r1 = (k - 1) / n, f
                q.line([(d.cx + math.cos(a) * d.rx * r0, d.cy + 4 * (1 - r0) + math.sin(a) * d.ry * r0),
                        (d.cx + math.cos(a) * d.rx * r1, d.cy + 4 * (1 - r1) + math.sin(a) * d.ry * r1)], NK['stone_s'], .45)
    p.masked(lambda q: q.ell(d.cx, d.cy, d.rx - 4, d.ry - 2, fill=(0, 0, 0, 255), line=None), rings)
    # contact shadow along the foot of the wall
    p.soft(lambda q: q.poly([(x, y - 2) for x, y in d.rim] + [(x, y + 11) for x, y in d.rim[::-1]], fill=(40, 60, 40, 90), line=None), 3)
    p.ell(d.cx, d.cy, d.rx, d.ry, line=INK)


def round_window(p, wx, wy, r, light_to):
    """A round window with a thick white frame and the green Namek sky in it,
    plus the shaft of green light it throws onto the floor (down and right)."""
    lx, ly = light_to
    p.soft(lambda q: q.poly([(wx - r * .6, wy + r * .4), (wx + r * .6, wy - r * .2),
                             (lx + r * 1.2, ly), (lx - r * .2, ly + r * .4)], fill=(206, 244, 150, 30), line=None), 2.2)
    p.soft(lambda q: q.ell(lx + r * .5, ly + r * .2, r * 1.1, r * .45, fill=(214, 248, 160, 64), line=None), 1.6)
    p.ell(wx + .8, wy + 1.4, r + 3.2, r + 3.2, fill=NK['wall_s'], line=None)
    p.ell(wx, wy, r + 3.2, r + 3.2, fill=NK['wall_l'], line=INK)
    p.ell(wx, wy, r, r, fill=NK['sky_d'], line=INK, w=.6)

    def sky(q):
        q.rect(wx - r, wy - r, wx + r, wy + r * .2, fill=NK['sky'], line=None)
        q.rect(wx - r, wy - r, wx + r, wy - r * .45, fill=rgb('e2f9b4'), line=None)
        q.ell(wx + r * .35, wy - r * .45, r * .18, r * .18, fill=rgb('fffbe0'), line=None)     # one of the suns
        q.ell(wx - r * .5, wy + r * .55, r * .55, r * .35, fill=rgb('4d9c78'), line=None)       # far ajisa trees
        q.ell(wx + r * .3, wy + r * .7, r * .5, r * .3, fill=rgb('3c8a69'), line=None)
        q.rect(wx - r, wy + r * .7, wx + r, wy + r, fill=rgb('5fa6b8'), line=None)             # the sea
    p.masked(lambda q: q.ell(wx, wy, r, r, fill=(0, 0, 0, 255), line=None), sky)
    p.ell(wx, wy, r, r, line=INK, w=.6)
    p.soft(lambda q: q.poly([(wx - r * .62, wy - r * .1), (wx - r * .1, wy - r * .62), (wx - r * .05, wy - r * .35), (wx - r * .4, wy + r * .05)],
                            fill=(255, 255, 255, 170), line=None), .15)
    p.ell(wx, wy, r + 3.2, r + 3.2, line=INK)


def leaf_crest(p, x, y, s=1.0, col=None):
    """The three teal leaves of the sanctuary roof, as a wall motif."""
    for a, h in ((-.62, 13), (.62, 13), (0, 18)):
        ux, uy = math.sin(a), -math.cos(a)          # along the leaf
        nx, ny = -uy, ux                            # across it
        pt = lambda t, wdt: (x + ux * h * s * t + nx * wdt * s, y + uy * h * s * t + ny * wdt * s)
        # curved blade: fat in the middle, hooked tip
        pts = [pt(0, -1.6), pt(.35, -4.6), pt(.7, -3.6), pt(1, .8), pt(.7, 3.2), pt(.35, 4.2), pt(0, 1.6)]
        p.poly(pts, fill=col or NK['teal'], line=INK, w=.6)
        p.line([pt(.1, 0), pt(.75, .6)], NK['teal_l'] if col is None else rgb('ffffff'), .6)


def wall_shelf(p, d, x0, x1, rows):
    """An arched niche set into the wall, with shelves of pots and bowls."""
    yb = max(d.top(x0), d.top(x1)) - 10
    yt = yb - 44
    mid = (x0 + x1) / 2
    arch = [(x0, yb)] + [(mid + math.cos(a) * (x1 - x0) / 2, yt + 10 - math.sin(a) * 12)
                         for a in [i * math.pi / 16 for i in range(17)]][::-1] + [(x1, yb)]
    arch = [arch[0]] + sorted(arch[1:-1]) + [arch[-1]]
    p.poly(arch, fill=rgb('8e8a74'), line=None)
    p.soft(lambda q: q.poly(arch, fill=(40, 40, 30, 110), line=None), 1.4)
    p.poly([(x - (0 if x == x0 else 0), y + 3) for x, y in arch[1:-1]] + [(x1 - 2, yb), (x0 + 2, yb)], fill=rgb('b1ab90'), line=None)
    p.poly(arch, line=INK)
    cols = [NK['clay'], NK['teal'], NK['orange'], rgb('9b7bd0'), NK['clay_l']]
    for r, sy in enumerate(rows):
        p.rect(x0 - 1, sy, x1 + 1, sy + 3, fill=NK['wall_l'], line=INK, w=.5)
        x, i = x0 + 4, r * 2
        while x < x1 - 7:
            kind = (i + r) % 3
            c = cols[i % len(cols)]
            if kind == 0:      # round pot
                p.ell(x + 3.5, sy - 4, 3.6, 3.8, fill=c, line=INK, w=.45)
                p.rect(x + 2, sy - 9, x + 5, sy - 7, fill=c, line=INK, w=.4)
                p.ell(x + 2.3, sy - 5.2, 1, 1.4, fill=rgb('fff4dc'), line=None)
                x += 9
            elif kind == 1:    # stacked bowls
                p.ell(x + 4, sy - 2, 4.5, 1.8, fill=c, line=INK, w=.4)
                p.ell(x + 4, sy - 4, 3.8, 1.5, fill=NK['wall_l'], line=INK, w=.4)
                x += 10
            else:              # tall jar
                p.rect(x, sy - 11, x + 5, sy, fill=c, line=INK, w=.45, r=1.8)
                p.rect(x + .8, sy - 10, x + 1.8, sy - 2, fill=rgb('fff4dc'), line=None)
                x += 8
            i += 1


def vine(p, x, y0, y1, sway=1):
    pts = [(x + math.sin(t / 5.0) * 2.2 * sway, t) for t in range(int(y0), int(y1) + 1, 2)]
    p.line(pts, NK['leaf_s'], .9)
    for k, (vx, vy) in enumerate(pts[2::3]):
        s = -1 if k % 2 else 1
        p.poly([(vx, vy), (vx + 5 * s, vy - 2.5), (vx + 6.5 * s, vy + .5), (vx + 1 * s, vy + 1.5)], fill=NK['leaf'], line=INK, w=.45)


def sleeping_mat(p, x0, y0, x1, y1):
    p.soft(lambda q: q.rect(x0 + 1, y0 + 2, x1 + 1, y1 + 2.5, fill=(50, 40, 20, 70), line=None, r=4), 1.2)
    p.rect(x0, y0, x1, y1, fill=NK['straw'], line=None, r=4)
    for y in range(int(y0) + 3, int(y1), 3):
        p.line([(x0 + 2, y), (x1 - 2, y)], NK['straw_s'], .4)
    for x in (x0 + 7, x1 - 7):
        p.rect(x - 1.5, y0 + 1, x + 1.5, y1 - 1, fill=NK['teal'], line=None)
    p.rect(x0, y0, x1, y1, line=INK, r=4)
    # a rolled blanket and a round pillow at the head (top-left lit)
    p.rect(x0 + 10, y0 + 3, x1 - 10, y0 + 11, fill=rgb('7fc6e0'), line=INK, w=.6, r=4)
    p.rect(x0 + 10, y0 + 8, x1 - 10, y0 + 11, fill=rgb('5aa3bf'), line=None, r=3)
    p.rect(x0 + 12, y0 + 4.2, x1 - 30, y0 + 6, fill=rgb('b8e6f4'), line=None, r=1)
    p.rect(x0 + 10, y0 + 3, x1 - 10, y0 + 11, line=INK, w=.6, r=4)
    p.rect(x0 + 12, y0 + 16, x1 - 12, y1 - 4, fill=rgb('f6e2a6'), line=INK, w=.5, r=3)
    p.rect(x1 - 22, y0 + 16, x1 - 12, y1 - 4, fill=rgb('e3c682'), line=None, r=3)
    p.rect(x0 + 12, y0 + 16, x1 - 12, y1 - 4, line=INK, w=.5, r=3)


def round_rug(p, cx, cy, rx, ry):
    p.soft(lambda q: q.ell(cx + 1, cy + 2, rx, ry, fill=(40, 40, 20, 60), line=None), 1.2)
    p.ell(cx, cy, rx, ry, fill=NK['teal'], line=INK, w=.6)
    p.ell(cx, cy, rx - 4, ry - 2.2, fill=rgb('f2e6c4'), line=None)
    p.ell(cx, cy, rx - 8, ry - 4.4, fill=rgb('7fcf8a'), line=None)
    for i in range(12):
        a = i / 12 * 2 * math.pi
        p.ell(cx + math.cos(a) * (rx - 6), cy + math.sin(a) * (ry - 3.3), 1.4, .9, fill=NK['orange'], line=None)
    leaf_crest(p, cx, cy + 3, .55, NK['teal_s'])


def threshold(p, cx, y, half, col):
    p.rect(cx - half, y - 9, cx + half, y + 2, fill=col, line=INK, w=.6, r=2)
    p.soft(lambda q: q.rect(cx - half + 3, y - 7, cx + half - 3, y - 5, fill=(255, 255, 255, 110), line=None, r=1), .15)


HW, HH = 360, 260
HUT = Dome(HW, HH, 180, 172, 168, 82, 74)


def namek_hut_room():
    d = HUT
    p = Pen(0, 0, HW, HH)
    dome_shell(p, d)
    for wx in (86, 274):
        round_window(p, wx, d.top(wx) - 40, 12, (wx + 34, d.top(wx) + 46))
    wall_shelf(p, d, 146, 214, (d.top(180) - 32, d.top(180) - 16))
    leaf_crest(p, 180, d.top(180) - 50, .7)
    vine(p, 40, d.top(40) - d.wall + 6, d.top(40) - 24)
    vine(p, 322, d.top(322) - d.wall + 6, d.top(322) - 30, -1)
    round_rug(p, 180, 186, 52, 22)
    sleeping_mat(p, 236, 128, 312, 166)
    threshold(p, 180, HH - 4, 22, rgb('3a6fd6'))      # blue hut door, seen from inside
    return p.out()


GW, GH = 440, 320
GURU = Dome(GW, GH, 220, 214, 208, 102, 96)


def elder_seat(p, cx, base):
    """The Grand Elder's raised seat: two round steps, a broad stone seat with a
    tall carved back and the teal crest. Guru himself sits outside (story)."""
    # steps (round platform against the back wall)
    for rx, ry, y, top in ((94, 26, base, 9), (74, 19, base - 9, 9)):
        p.soft(lambda q, rx=rx, y=y: q.ell(cx + 2, y + 3, rx, ry * .6, fill=(40, 40, 20, 80), line=None), 1.6)
        p.ell(cx, y, rx, ry * .6, fill=NK['stone_s'], line=INK)
        p.rect(cx - rx, y - top, cx + rx, y, fill=NK['stone_s'], line=None)
        p.line([(cx - rx, y - top), (cx - rx, y)], INK, OW); p.line([(cx + rx, y - top), (cx + rx, y)], INK, OW)
        p.ell(cx, y - top, rx, ry * .6, fill=NK['stone'], line=INK)
        p.ell(cx - rx * .25, y - top - ry * .12, rx * .55, ry * .3, fill=NK['stone_l'], line=None)
        for k in range(-3, 4):                  # carved step blocks
            x = cx + k * rx / 4
            p.line([(x, y - top + ry * .6 * math.sqrt(max(0, 1 - (k / 4) ** 2))), (x, y + ry * .6 * math.sqrt(max(0, 1 - (k / 4) ** 2)))], INK, .5)
    top = base - 18
    # broad seat back with rounded top
    sx0, sx1 = cx - 34, cx + 34
    back_top = top - 62
    p.soft(lambda q: q.rect(sx0 + 3, back_top + 4, sx1 + 4, top - 2, fill=(30, 50, 40, 90), line=None, r=24), 2)
    p.rect(sx0, back_top, sx1, top - 8, fill=NK['wall'], line=None, r=26)
    p.rect(sx1 - 12, back_top + 6, sx1, top - 8, fill=NK['wall_s'], line=None, r=12)
    p.rect(sx0 + 4, back_top + 8, sx0 + 9, top - 16, fill=NK['wall_l'], line=None, r=2)
    p.rect(sx0, back_top, sx1, top - 8, line=INK, r=26)
    p.rect(sx0 + 10, back_top + 12, sx1 - 10, top - 20, fill=NK['teal'], line=INK, w=.6, r=18)
    p.rect(sx0 + 14, back_top + 16, sx1 - 14, top - 24, fill=NK['teal_l'], line=None, r=14)
    p.rect(sx0 + 14, back_top + 22, sx1 - 14, top - 24, fill=NK['teal'], line=None, r=12)
    leaf_crest(p, cx, back_top + 34, .95, NK['wall_l'])
    # armrests and the wide orange cushion
    for ax in (sx0 - 8, sx1 - 4):
        p.rect(ax, top - 26, ax + 12, top - 2, fill=NK['wall'], line=INK, r=5)
        p.rect(ax + 8, top - 24, ax + 12, top - 2, fill=NK['wall_s'], line=None, r=3)
        p.rect(ax, top - 26, ax + 12, top - 2, line=INK, r=5)
        p.ell(ax + 6, top - 26, 6, 3, fill=NK['wall_l'], line=INK, w=.6)
    p.rect(sx0 + 2, top - 18, sx1 - 2, top - 2, fill=NK['orange'], line=None, r=7)
    p.rect(sx0 + 2, top - 8, sx1 - 2, top - 2, fill=NK['orange_s'], line=None, r=4)
    p.rect(sx0 + 8, top - 16, sx0 + 30, top - 13, fill=rgb('ffd07a'), line=None, r=1.5)
    p.rect(sx0 + 2, top - 18, sx1 - 2, top - 2, line=INK, r=7)
    for k in (-1, 1):
        p.ell(cx + k * 14, top - 10, 1.4, 1, fill=NK['orange_s'], line=None)


def planter(p, x0, x1, y):
    """A low curved planter bed with Namek ferns against the wall."""
    p.soft(lambda q: q.rect(x0 + 1, y - 1, x1 + 2, y + 3, fill=(40, 40, 20, 80), line=None, r=3), 1.2)
    for i in range(int((x1 - x0) / 9)):
        fx = x0 + 6 + i * 9
        h = 18 + (i * 7 % 9)
        for s, col in ((-1, NK['leaf']), (1, NK['leaf_s']), (0, rgb('6fd08a'))):
            tip = (fx + s * 7, y - h + abs(s) * 4)
            p.poly([(fx - 2, y - 7), ((fx + tip[0]) / 2 - 3.2, (y - 7 + tip[1]) / 2), tip,
                    ((fx + tip[0]) / 2 + 3.2, (y - 7 + tip[1]) / 2), (fx + 2, y - 7)], fill=col, line=INK, w=.5)
            p.line([(fx, y - 7), tip], rgb('2b7f52'), .4)
    p.rect(x0, y - 9, x1, y, fill=NK['clay'], line=None, r=2)
    p.rect(x0, y - 4, x1, y, fill=NK['clay_s'], line=None, r=2)
    p.rect(x0 + 2, y - 8, x0 + 6, y - 5, fill=NK['clay_l'], line=None)
    p.rect(x0, y - 9, x1, y, line=INK, r=2)


def guru_room():
    d = GURU
    p = Pen(0, 0, GW, GH)
    dome_shell(p, d)
    for wx in (64, 138, 302, 376):
        round_window(p, wx, d.top(wx) - 52, 13, (wx + 26, d.top(wx) + 50))
    for vx, s in ((100, 1), (176, -1), (264, 1), (340, -1)):
        vine(p, vx, d.top(vx) - d.wall + 8, d.top(vx) - 46 - (vx % 3) * 6, s)
    planter(p, 36, 92, d.top(64) + 12)
    planter(p, 348, 404, d.top(376) + 12)
    # long runner from the door to the steps
    p.soft(lambda q: q.rect(197, 150, 245, GH - 12, fill=(40, 40, 20, 60), line=None, r=3), 1.2)
    p.rect(196, 148, 244, GH - 14, fill=NK['teal'], line=INK, w=.6, r=3)
    p.rect(201, 148, 239, GH - 14, fill=rgb('f2e6c4'), line=None, r=2)
    p.rect(206, 148, 234, GH - 14, fill=NK['orange'], line=None)
    for y in range(158, GH - 20, 22):
        leaf_crest(p, 220, y + 10, .45, NK['teal_s'])
    p.rect(196, 148, 244, GH - 14, line=INK, w=.6, r=3)
    elder_seat(p, 220, 152)
    threshold(p, 220, GH - 4, 26, NK['orange'])       # the sanctuary's orange door
    return p.out()


def water_jug(p):
    contact(p, 0, 0, 11, 2.8)
    p.ell(0, -9, 10, 10, fill=NK['clay'], line=None)
    p.ell(3.5, -7, 6.5, 7.5, fill=NK['clay_s'], line=None)
    p.ell(-4, -12, 3, 4, fill=NK['clay_l'], line=None)
    p.ell(0, -9, 10, 10, line=INK)
    p.rect(-10, -11, 10, -8, fill=NK['teal'], line=None)
    p.ell(0, -9, 10, 10, line=INK)
    p.line([(-9.6, -11), (9.6, -11)], INK, .45); p.line([(-9.8, -8), (9.8, -8)], INK, .45)
    p.rect(-4.5, -24, 4.5, -17, fill=NK['clay'], line=INK, w=.6)
    p.rect(1.5, -24, 4.5, -17, fill=NK['clay_s'], line=None)
    p.rect(-4.5, -24, 4.5, -17, line=INK, w=.6)
    p.ell(0, -24.5, 6, 2.2, fill=NK['clay_l'], line=INK, w=.6)
    p.ell(0, -24.5, 4, 1.3, fill=rgb('5fb6d0'), line=None)                  # water
    p.line([(2, -24), (8, -30)], INK, 1.3); p.line([(2, -24), (8, -30)], rgb('c99a64'), .6)   # ladle
    p.ell(8.6, -30.6, 1.6, 1.2, fill=rgb('c99a64'), line=INK, w=.4)


def ajisa_pot(p):
    """A potted ajisa tree: thin pale trunk and round blue-green crowns."""
    contact(p, 0, 0, 10, 2.6)
    p.line([(0, -10), (-1, -26), (1, -38)], INK, 2.4); p.line([(0, -10), (-1, -26), (1, -38)], rgb('d9cfa8'), 1.2)
    for cx, cy, r in ((-6, -38, 8), (6, -40, 8.5), (0, -47, 9)):
        p.ell(cx, cy, r, r * .85, fill=rgb('3f9a86'), line=INK, w=.6)
        p.ell(cx - r * .3, cy - r * .25, r * .5, r * .35, fill=rgb('6fd0b2'), line=None)
    p.poly([(-7, -11), (7, -11), (5, 0), (-5, 0)], fill=NK['wall'], line=None)
    p.poly([(2, -11), (7, -11), (5, 0), (1.5, 0)], fill=NK['wall_s'], line=None)
    p.poly([(-7, -11), (7, -11), (5, 0), (-5, 0)], line=INK)
    p.rect(-8, -13, 8, -10, fill=NK['teal'], line=INK, w=.55, r=1)


def low_table(p):
    """A round low stone table with cups of water (Namekians only drink water)."""
    contact(p, 0, 0, 20, 3)
    p.rect(-4, -7, 4, 0, fill=NK['stone_s'], line=INK, w=.55)
    p.ell(0, -8, 19, 6.4, fill=NK['stone_s'], line=INK)
    p.ell(0, -9.6, 19, 6.4, fill=NK['stone'], line=INK)
    p.ell(-4, -10.6, 11, 3, fill=NK['stone_l'], line=None)
    for cx in (-7, 6):
        p.rect(cx - 2.2, -15, cx + 2.2, -10.5, fill=NK['wall'], line=INK, w=.45, r=1)
        p.ell(cx, -15, 2.2, .9, fill=rgb('8fd6ea'), line=INK, w=.4)
    p.ell(0, -12, 4.2, 1.8, fill=NK['teal'], line=INK, w=.45)              # a bowl
    p.ell(-.5, -12.8, 2.4, .8, fill=NK['teal_l'], line=None)


def stone_bench(p):
    contact(p, 0, 0, 24, 3)
    for lx in (-18, 13):
        p.rect(lx, -8, lx + 5, 0, fill=NK['stone_s'], line=INK, w=.55)
    block(p, -22, -12, 22, -6, NK['stone'], NK['stone_s'], NK['stone_l'], top=6, r=2)


NAMEK_HUT_PROPS = {
    'water-jug': (water_jug, -13, -33, 13, 4),
    'low-table': (low_table, -22, -18, 22, 4),
    'ajisa-pot': (ajisa_pot, -17, -57, 17, 4),
}
GURU_PROPS = {
    'ajisa-pot': (ajisa_pot, -17, -57, 17, 4),
    'water-jug': (water_jug, -13, -33, 13, 4),
    'stone-bench': (stone_bench, -25, -20, 25, 4),
}


def pack(props):
    sprites, meta, x = [], {}, 0
    for name, (draw, x0, y0, x1, y1) in props.items():
        p = Pen(x0, y0, x1, y1); draw(p); im = p.out()
        sprites.append((im, x))
        meta[name] = {'sx': x, 'sy': 0, 'sw': im.width, 'sh': im.height, 'ox': x0, 'oy': y0, 'w': x1 - x0, 'h': y1 - y0}
        x += im.width + 2
    atlas = Image.new('RGBA', (x, max(im.height for im, _ in sprites)), (0, 0, 0, 0))
    for im, sx in sprites:
        atlas.paste(im, (sx, 0))
    return atlas, meta


def main():
    os.makedirs(OUT, exist_ok=True)
    manifest = {}
    for room, w, h, paint, props in (('kame-house', KW, KH, kame_room, KAME_PROPS),
                                      ('capsule-corp', CW, CH, capsule_room, CAPSULE_PROPS),
                                      ('namek-hut', HW, HH, namek_hut_room, NAMEK_HUT_PROPS),
                                      ('guru-house', GW, GH, guru_room, GURU_PROPS)):
        paint().save(os.path.join(OUT, room + '-room.webp'), quality=88, method=6)
        atlas, meta = pack(props)
        atlas.save(os.path.join(OUT, room + '-props.webp'), quality=90, method=6)
        manifest[room] = {'room': {'src': '%s/%s-room.webp' % (OUT, room), 'w': w, 'h': h},
                          'props': {'src': '%s/%s-props.webp' % (OUT, room), 'sprites': meta}}
        print('wrote', room)
    with open(os.path.join(OUT, 'manifest.js'), 'w') as f:
        f.write('// Generated by scripts/build-interiors.py\nwindow.KiInteriorArt=' + json.dumps(manifest) + ';\n')


if __name__ == '__main__':
    main()
