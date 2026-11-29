#!/usr/bin/env python3
"""Cartoon world art for the open world (overworld.js), built from the owner's
asset packs:

  master   Ki Fighter master asset library (27_world: painted trees, palm, bush,
           stump, rock)
  prodpack Ki Fighter production pack (ground tiles; cartoon props for kinds
           the master library has no painted art for yet)

Ground: each 512 px seamless tile is resized to 256 px (2 texels per world px,
so one tile covers 128 world px) into assets/ground-textures.png.

Scenery: every sprite is cleaned (keeps the main object and drops stray
fragments cut in from neighbouring art), scaled to its world height and packed
into assets/scenery-atlas.png at 4 px per world px. The JSON schema is the one
overworld.js already reads.

Usage: python3 scripts/build-world-art.py <master root> <prodpack root>
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

MASTER, PROD = sys.argv[1], sys.argv[2]
PX = 4
ORDER = ['grass', 'forest', 'pinewood', 'meadow', 'blossom', 'road', 'beach', 'desert',
         'waste', 'rock', 'snow', 'shallow', 'sea', 'deep']
M = lambda p: os.path.join(MASTER, '27_world', p)
P = lambda p: os.path.join(PROD, 'props', p)

# name -> (source, world height, solid radius). Heights keep each kind's old
# footprint; painted broadleaf trees read wider, so they get a little more height.
SPRITES = {
    # painted (master library)
    'maple': (M('vegetation/prop-autumn-1.png'), 60, 5),
    'maple2': (M('vegetation/prop-round-2.png'), 58, 5),
    'oak': (M('vegetation/prop-round-1.png'), 60, 5),
    'birch': (M('vegetation/prop-round-3.png'), 56, 4),
    'birch2': (M('vegetation/tree-round.png'), 54, 4),
    'poplar': (M('vegetation/prop-round-2.png'), 56, 4),
    'cherry': (M('vegetation/prop-cherry-1.png'), 56, 5),
    'cherry2': (M('vegetation/prop-purple-1.png'), 56, 5),
    'willow': (M('vegetation/prop-purple-2.png'), 58, 5),
    'palm': (M('vegetation/palm.png'), 60, 3),
    'shrub': (M('vegetation/bush-berries.png'), 13, 0),
    'bush': (M('vegetation/bush-flowers.png'), 12, 0),
    'stump': (M('vegetation/stump.png'), 10, 4),
    'boulder': (M('scenery/rock.png'), 22, 13),
    'rocks': (M('scenery/rock.png'), 16, 8),
    # cartoon props (production pack) until painted versions exist
    'spruce': (P('prop-pine-1.png'), 66, 4),
    'pine': (P('prop-pine-2.png'), 62, 4),
    'fir': (P('prop-pine-3.png'), 62, 4),
    'snowfir': (P('prop-snowpine-1.png'), 62, 4),
    'deadtree': (P('prop-dead-1.png'), 50, 4),
    'deadtree2': (P('prop-dead-2.png'), 48, 4),
    'hoodoo': (P('prop-hoodoo-1.png'), 38, 10),
    'cactus': (P('prop-cactus-1.png'), 34, 4),
    'crystal': (P('prop-crystal-1.png'), 27, 9),
    'menhir': (P('prop-menhir-1.png'), 27, 7),
    'mossboulder': (P('prop-mossboulder-1.png'), 22, 13),
    'sandstone': (P('prop-sandstone-1.png'), 22, 14),
    'icerock': (P('prop-icerock-1.png'), 21, 12),
    'sunflowers': (P('prop-sunflowers-1.png'), 22, 0),
    'flowers': (P('prop-flowers-1.png'), 12, 0),
    'reeds': (P('prop-reeds-1.png'), 18, 0),
    'fern': (P('prop-fern-1.png'), 12, 0),
    'tuft': (P('prop-grass-tuft-1.png'), 10, 0),
    'mushrooms': (P('prop-mushrooms-1.png'), 10, 0),
    'log': (P('prop-log-1.png'), 10, 4),
}
PAINTED = {k for k, v in SPRITES.items() if v[0].startswith(os.path.join(MASTER, ''))}


def clean(im):
    """Keep the main object: the largest opaque component plus any component
    that overlaps its bounding box (leaves, fruit); drop edge fragments."""
    a = np.array(im.convert('RGBA'))
    solid = a[..., 3] > 40
    lab, n = ndimage.label(solid)
    if n > 1:
        sizes = ndimage.sum(solid, lab, range(1, n + 1))
        main = 1 + int(np.argmax(sizes))
        ys, xs = np.nonzero(lab == main)
        y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
        keep = np.zeros(n + 1, bool); keep[main] = True
        for i, sl in enumerate(ndimage.find_objects(lab), 1):
            if i == main or sl is None: continue
            cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
            keep[i] = y0 <= cy <= y1 and x0 <= cx <= x1 and sizes[i - 1] > 6
        mask = keep[lab] | (~solid & (ndimage.binary_dilation(keep[lab], iterations=2)))
        a[..., 3] = np.where(mask, a[..., 3], 0)
    out = Image.fromarray(a)
    return out.crop(out.getbbox())


def trim_base(im, keep=.14, below=.62):
    """Drop undergrowth beside a trunk: below `below` of the height, keep only
    the central column (palm art comes with jungle plants at its base)."""
    a = np.array(im); h, w = a.shape[:2]
    xs = np.abs(np.arange(w) - w / 2) > w * keep
    a[int(h * below):, xs, 3] = 0
    out = Image.fromarray(a); return out.crop(out.getbbox())


def build_ground():
    T = 256
    atlas = Image.new('RGB', (T * len(ORDER), T))
    for k, name in enumerate(ORDER):
        src = os.path.join(PROD, 'ground', 'ground-%s.png' % name)
        atlas.paste(Image.open(src).convert('RGB').resize((T, T), Image.LANCZOS), (k * T, 0))
    atlas.save('assets/ground-textures.png', optimize=True)
    open('assets/ground-textures.js', 'w').write('// Generated by scripts/build-world-art.py\nwindow.KiGroundTextures=' +
                                                json.dumps({'size': T, 'texelsPerPx': 2, 'order': ORDER, 'style': 'toon'}) + ';\n')


def build_scenery():
    ims = {}
    for name, (src, wh, _) in SPRITES.items():
        im = clean(Image.open(src))
        if name == 'palm': im = clean(trim_base(im))
        h = round(wh * PX); w = max(1, round(im.width * h / im.height))
        ims[name] = im.resize((w, h), Image.LANCZOS)
    W = 2048; x = y = rowh = 0; rects = {}
    for k, im in ims.items():
        if x + im.width > W: x = 0; y += rowh + 2; rowh = 0
        rects[k] = (x, y); x += im.width + 2; rowh = max(rowh, im.height)
    atlas = Image.new('RGBA', (W, y + rowh))
    meta = {}
    for k, im in ims.items():
        ax, ay = rects[k]; atlas.paste(im, (ax, ay))
        meta[k] = {'rect': [ax, ay, im.width, im.height], 'world': [im.width / PX, im.height / PX],
                   'foot': [im.width // 2, im.height], 'solid': SPRITES[k][2], 'painted': k in PAINTED}
    atlas.save('assets/scenery-atlas.png', optimize=True)
    json.dump(meta, open('assets/scenery-atlas.json', 'w'), indent=1)
    open('assets/scenery-atlas.js', 'w').write('// Generated by scripts/build-world-art.py\nwindow.KiSceneryAtlas=' +
                                              json.dumps({'px': PX, 'style': 'toon', 'sprites': meta}) + ';\n')
    print('scenery atlas', atlas.size, len(meta), 'sprites')


if __name__ == '__main__':
    build_ground(); build_scenery()
