#!/usr/bin/env python3
"""Terrain art for cliffs, waterfalls and bridges, cut from the master
library's environment sheet (18_parallel/references/environment.png).

Outputs (assets/terrain/):
  cliff-wall.png   seamless rock-wall strip (mirror-tiled), 256 x 64
  cliff-lip.png    grassy overhang strip with a transparent fringe, 256 x 24
  waterfall.png    falling-water column (scrolled vertically at runtime)
  bridge-wood.png, bridge-stone.png  bridges seen from the 3/4 camera: the
                   river banks beside them are cropped off and the water under
                   the arch is cleared, so the game's own river shows through
Usage: python3 scripts/build-terrain-art.py <master root>
"""
import os, sys
from PIL import Image, ImageOps
MASTER = sys.argv[1]
SRC = Image.open(os.path.join(MASTER, '18_parallel/references/environment.png')).convert('RGBA')
OUT = 'assets/terrain'
os.makedirs(OUT, exist_ok=True)


def bridge(box, keep):
    """Cut a bridge: keep only columns keep=(x0, x1) (drops the banks drawn
    beside it) and clear the water under the arch (flood fill from the
    bottom edge through blue pixels) plus faint blue fringe at the top."""
    im = SRC.crop(box).crop((keep[0], 0, keep[1], box[3] - box[1]))
    px, (w, h) = im.load(), im.size
    blue = lambda p: p[2] > p[0] + 30 and p[2] >= p[1]
    todo = [(x, h - 1) for x in range(w) if blue(px[x, h - 1])]
    while todo:
        x, y = todo.pop()
        if not (0 <= x < w and 0 <= y < h) or px[x, y][3] == 0 or not blue(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    green = lambda p: p[1] > p[0] + 20 and p[1] > p[2] + 10
    for y in range(h):
        for x in range(w):
            if (px[x, y][3] < 200 and blue(px[x, y])) or ((x < 8 or x >= w - 8) and green(px[x, y])):
                px[x, y] = (0, 0, 0, 0)
    return im


def mirror_strip(tile, width):
    """Seamless horizontal strip: tile, mirrored tile, tile, ... (edges always match)."""
    out = Image.new('RGBA', (width, tile.height))
    x, flip = 0, False
    while x < width:
        out.paste(ImageOps.mirror(tile) if flip else tile, (x, 0)); x += tile.width; flip = not flip
    return out


wall = SRC.crop((350, 664, 440, 742))
wall = mirror_strip(wall, 360).resize((256, 64), Image.LANCZOS)
wall.save(os.path.join(OUT, 'cliff-wall.png'))
lip = SRC.crop((345, 628, 440, 664))
mirror_strip(lip, 380).resize((256, 24), Image.LANCZOS).save(os.path.join(OUT, 'cliff-lip.png'))
SRC.crop((493, 642, 552, 712)).save(os.path.join(OUT, 'waterfall.png'))
bridge((40, 826, 240, 926), (8, 191)).save(os.path.join(OUT, 'bridge-wood.png'))
SRC.crop((281, 652, 345, 742)).save(os.path.join(OUT, 'stairs.png'))
bridge((272, 826, 464, 936), (30, 184)).save(os.path.join(OUT, 'bridge-stone.png'))
print('wrote', OUT)
