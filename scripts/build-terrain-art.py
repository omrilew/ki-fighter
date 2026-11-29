#!/usr/bin/env python3
"""Terrain art for cliffs, waterfalls and bridges, cut from the master
library's environment sheet (18_parallel/references/environment.png).

Outputs (assets/terrain/):
  cliff-wall.png   seamless rock-wall strip (mirror-tiled), 256 x 64
  cliff-lip.png    grassy overhang strip with a transparent fringe, 256 x 24
  waterfall.png    falling-water column (scrolled vertically at runtime)
  bridge-wood.png, bridge-stone.png  bridges seen from the 3/4 camera
Usage: python3 scripts/build-terrain-art.py <master root>
"""
import os, sys
from PIL import Image, ImageOps
MASTER = sys.argv[1]
SRC = Image.open(os.path.join(MASTER, '18_parallel/references/environment.png')).convert('RGBA')
OUT = 'assets/terrain'
os.makedirs(OUT, exist_ok=True)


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
SRC.crop((40, 826, 240, 926)).save(os.path.join(OUT, 'bridge-wood.png'))
SRC.crop((281, 652, 345, 742)).save(os.path.join(OUT, 'stairs.png'))
SRC.crop((272, 826, 464, 936)).save(os.path.join(OUT, 'bridge-stone.png'))
print('wrote', OUT)
