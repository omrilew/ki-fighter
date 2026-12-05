#!/usr/bin/env python3
"""Walkable building interiors: Kame House living room and the Capsule Corp lab.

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
                                      ('capsule-corp', CW, CH, capsule_room, CAPSULE_PROPS)):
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
