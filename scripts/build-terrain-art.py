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


def bridge(box, cut_ends=False, open_rows=(0, 0), taper=None):
    """Cut a bridge out of its scene: clear the water under and around it
    (flood fill from the bottom edge through blue pixels), faint blue fringe,
    and the grass of the banks beside it. With cut_ends the end columns are
    cropped through the masonry, so they get a drawn outline like the rest,
    except across open_rows: the walkway, left open so the road runs into it.
    taper=(span, top, base) slopes the far parapet down at both ends, from its
    top row to the walkway (base) over span columns, so it ends in a wing wall.
    Specks of fewer than 12 pixels left over from the banks are dropped."""
    im = SRC.crop(box)
    px, (w, h) = im.load(), im.size
    blue = lambda p: p[2] > p[0] + 30 and p[2] >= p[1]
    todo = [(x, y) for x in range(w) for y in (0, h - 1) if blue(px[x, y])]
    while todo:
        x, y = todo.pop()
        if not (0 <= x < w and 0 <= y < h) or px[x, y][3] == 0 or not blue(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    green = lambda p: p[1] > p[0] + 20 and p[1] > p[2] + 10
    for y in range(h):
        for x in range(w):
            if (px[x, y][3] < 200 and blue(px[x, y])) or green(px[x, y]):
                px[x, y] = (0, 0, 0, 0)
    # wood: the end posts are outlined; drop bank pixels outside that outline
    dark = lambda p: p[3] > 0 and p[0] + p[1] + p[2] < 270
    if not cut_ends:
        for y in range(h):
            row = [px[x, y] for x in range(w)]
            L = next((x for x in range(10) if dark(row[x])), 0)
            R = next((x for x in range(w - 1, w - 11, -1) if dark(row[x])), w - 1)
            for x in list(range(L)) + list(range(R + 1, w)):
                px[x, y] = (0, 0, 0, 0)
    if cut_ends:
        ink = (52, 40, 44, 255)
        for y in range(h):
            for x in (0, 1, w - 2, w - 1):
                if px[x, y][3] > 0 and not open_rows[0] <= y < open_rows[1]:
                    px[x, y] = ink
    if taper:
        span, top, base = taper
        ink = (52, 40, 44, 255)
        for i in range(span):
            edge = base - (base - top) * i / span
            for x in (i, w - 1 - i):
                for y in range(h):
                    if y < edge - 0.5:
                        px[x, y] = (0, 0, 0, 0)
                    elif y < edge + 2 and px[x, y][3] > 0:
                        px[x, y] = ink
    seen = set()
    for sy in range(h):
        for sx in range(w):
            if px[sx, sy][3] == 0 or (sx, sy) in seen:
                continue
            blob, todo = [], [(sx, sy)]
            seen.add((sx, sy))
            while todo:
                x, y = todo.pop()
                blob.append((x, y))
                for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= q[0] < w and 0 <= q[1] < h and q not in seen and px[q][3] > 0:
                        seen.add(q)
                        todo.append(q)
            if len(blob) < 12:
                for q in blob:
                    px[q] = (0, 0, 0, 0)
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
bridge((44, 820, 232, 938)).save(os.path.join(OUT, 'bridge-wood.png'))
SRC.crop((281, 652, 345, 742)).save(os.path.join(OUT, 'stairs.png'))
bridge((302, 822, 458, 942), cut_ends=True, open_rows=(37, 63), taper=(16, 18, 37)).save(os.path.join(OUT, 'bridge-stone.png'))
print('wrote', OUT)
