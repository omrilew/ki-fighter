#!/usr/bin/env python3
"""Kidnap cutscene atlases, recomposited from existing approved drawings only.

raditz-carry.webp (6 cols x 4 rows of 128x192, rows down/up/left/right, feet 64,180):
  cols 0-3 hold : master-art-pack 21_npc/raditz-idle.png (the carry sheet's Raditz,
                  same drawing as the cutscene cast) with Gohan tucked under his arm
  cols 4-5 fly  : cast-toon/raditz-motion.webp fly clip (cols 10-11), rescaled to the
                  hold clip's source scale, with Gohan tucked under his arm
  Gohan is the approved cast-toon/gohan-fly.png pose, scaled to the same world
  scale as Raditz and layered BEHIND Raditz so the arm and torso overlap him.
  The pack's own raditz-carry-*.png bake in a doll-sized Gohan (about 0.23 of
  Raditz's height instead of 0.65), so their child pixels are not reused.
talk.webp (5 cols x 4 rows of 128x192): 21_npc/<id>-talk.png frame 0 for
  bulma, krillin, roshi, gohan, raditz. Both source frames are identical (and equal
  to idle frame 0), so the clip is one held pose per direction; motion is procedural.
Usage: python3 scripts/build-kidnap-cast.py
"""
import json
from PIL import Image
PACK = 'assets/ki-fighter-art-library/master-art-pack/'
OUT = 'assets/cast-toon/'
W, H, FX, FY = 128, 192, 64, 180
ROWS = ['down', 'up', 'left', 'right']
CAST_K = 41 * 1.12 / 150            # world px per cast source px (KiCast HERO_H, raditz scale)
IDLE_K = CAST_K * 149 / 176         # raditz-idle is 176 px tall where cast.webp is 149
MOTION_K = 48.8 / 192               # raditz-motion.webp world scale (cast-toon.js)
GOHAN_K = 41 / 150 * .92            # gohan sheets world scale (cast-toon.js GOHAN_SCALE)


def cell(im, c, r):
    return im.crop((c * W, r * H, c * W + W, r * H + H))


def rescale(im, k, feet):
    """scale a cell about its feet point into a fresh cell with feet at FX,FY"""
    out = Image.new('RGBA', (W, H))
    s = im.resize((round(W * k), round(H * k)), Image.LANCZOS)
    out.alpha_composite(s, (round(FX - feet[0] * k), round(FY - feet[1] * k)))
    return out


idle = Image.open(PACK + '21_npc/raditz-idle.png').convert('RGBA')
motion = Image.open(OUT + 'raditz-motion.webp').convert('RGBA')
gfly = Image.open(OUT + 'gohan-fly.png').convert('RGBA')
# Gohan per Raditz facing: (gohan-fly row, centre x, centre y in the Raditz cell, tilt deg, drawn in front)
# carried at the hip, body levelled, head forward
TUCK = {'hold': {'down': (3, 72, 128, -12, True), 'up': (2, 56, 128, 12, False),
                 'left': (2, 56, 128, 14, True), 'right': (3, 72, 128, -14, True)},
        'fly':  {'down': (3, 72, 122, -12, True), 'up': (2, 56, 122, 12, False),
                 'left': (2, 58, 120, 14, True), 'right': (3, 70, 120, -14, True)}}
gk = GOHAN_K / IDLE_K
carry = Image.new('RGBA', (6 * W, 4 * H))
for r, d in enumerate(ROWS):
    frames = [('hold', cell(idle, c, r), 1.0, (FX, FY)) for c in range(4)]
    frames += [('fly', cell(motion, c, r), MOTION_K / IDLE_K, (64, 184)) for c in (10, 11)]
    for i, (clip, base, k, feet) in enumerate(frames):
        if clip == 'hold' and i == 1:   # source frame 1 has a stray strip under the feet
            base = base.copy()
            base.paste((0, 0, 0, 0), (0, 181, W, H))
        gr, cx, cy, tilt, front = TUCK[clip][d]
        kid = rescale(cell(gfly, i % 4, gr), gk, (64, 184))
        kid = kid.crop(kid.getbbox()).rotate(tilt, Image.BICUBIC, expand=True)
        layer = Image.new('RGBA', (W, H))
        layer.paste(kid, (cx - kid.width // 2, cy - kid.height // 2), kid)
        body = rescale(base, k, feet)
        out = Image.new('RGBA', (W, H))
        for part in ((body, layer) if front else (layer, body)):
            out.alpha_composite(part)
        carry.alpha_composite(out, (i * W, r * H))
carry.save(OUT + 'raditz-carry.webp', lossless=True)

TALK = [('bulma', 'bulma'), ('krillin', 'krillin'), ('roshi', 'master-roshi'), ('gohan', 'gohan'), ('raditz', 'raditz')]
talk = Image.new('RGBA', (len(TALK) * W, 4 * H))
for c, (cid, src) in enumerate(TALK):
    im = Image.open(PACK + '21_npc/%s-talk.png' % src).convert('RGBA')
    for r in range(4):
        talk.alpha_composite(cell(im, 0, r), (c * W, r * H))
talk.save(OUT + 'talk.webp', lossless=True)

manifest = {
    'raditz-carry.webp': {
        'cell': [W, H], 'columns': 6, 'rows': ROWS, 'anchor': [FX, FY], 'smoothing': True,
        'worldScale': round(IDLE_K, 5),
        'clips': {'hold': {'frames': [0, 1, 2, 3], 'fps': 5, 'loop': True},
                  'fly': {'frames': [4, 5], 'fps': 4, 'loop': True}},
        'status': 'partial: recomposite of raditz-idle / raditz-motion fly + gohan-fly; no new drawing'},
    'talk.webp': {
        'cell': [W, H], 'columns': [c for c, _ in TALK], 'rows': ROWS, 'anchor': [FX, FY], 'smoothing': True,
        'clips': {'talk': {'frames': [0], 'loop': True, 'note': 'held pose; runtime adds talk bob'}},
        'status': 'partial: single held pose per direction (source frames identical)'},
}
with open(OUT + 'kidnap-cast.json', 'w') as f:
    json.dump(manifest, f, indent=1)
print('ok', carry.size, talk.size)
