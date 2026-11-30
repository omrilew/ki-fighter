#!/usr/bin/env python3
"""Cartoon Goku: copy the reviewed sheets from the master asset library into
assets/goku-toon/ and write assets/goku-toon/manifest.js
(window.KiHeroToonManifest) in the same schema as KiHeroManifest, so the
existing hero renderer plays it.

Source sheets are 128x192 cells, feet at (64,180), rows down/up/left/right.
The renderer works in legacy 64x96 cell units; each frame carries `scale`
(toon px -> legacy px) so the on-screen height matches the old hero.

Art gaps are filled with STAND-INS from the same cartoon art (never from the
old pixel hero), each listed in `standIns` so they can be replaced when the
real clips arrive. Hand/muzzle anchors are measured from the artwork.

Combat clips (charge, ki shot, Kamehameha charge/fire, kick, hurt, KO,
transformation and the SSJ combat set) come from the Goku Codex integration
pack, with its per-frame effect origins (hand/palm anchors) used as muzzles.

Usage: python3 scripts/build-goku-toon.py <master library root> <goku pack root>
"""
import json, os, shutil, subprocess, sys
import numpy as np
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else 'master'
PACK = sys.argv[2] if len(sys.argv) > 2 else 'goku-pack'
OUT = 'assets/goku-toon'
CW, CH = 128, 192
FEET = [64, 180]
SCALE = 0.47            # toon px -> legacy 64x96 cell px (old hero is 64 px tall; this one 150 px * .47 = 70)
ROWS = {'down': 0, 'up': 1, 'left': 2, 'right': 3}

SHEETS = {   # runtime name -> source path ('lib:' master library, 'pack:' Goku pack)
    'goku-idle.png': 'lib:17_integration/characters/goku-idle.png',
    'goku-walk.png': 'lib:17_integration/characters/goku-walk.png',
    'goku-run.png': 'lib:17_integration/characters/goku-run.png',
    'goku-fly.png': 'lib:17_integration/characters/goku-fly.png',
    'goku-punch.png': 'lib:17_integration/characters/goku-punch.png',
    'goku-ssj-idle.png': 'lib:17_integration/characters/goku-ssj-idle.png',
    'goku-ssj-walk.png': 'lib:17_integration/characters/goku-ssj-walk.png',
    **{n: 'pack:' + n for n in ['goku-charge.png', 'goku-kishot.png', 'goku-beamcharge.png', 'goku-beamfire.png',
                                'goku-kick.png', 'goku-hurt.png', 'goku-ko.png', 'goku-transform.png',
                                'goku-ssj-charge.png', 'goku-ssj-kishot.png', 'goku-ssj-beamcharge.png',
                                'goku-ssj-punch.png', 'goku-ssj-kick.png', 'goku-ssj-run.png', 'goku-ssj-fly.png',
                                'goku-ssj-hurt.png', 'goku-ssj-ko.png']},
    # The pack's main SSJ fire sheet: palms thrust forward in every direction,
    # matching the base Kamehameha. (Its "integration" revision was rejected
    # in play: hands cupped at the belly facing down, arms hidden facing up.)
    'goku-ssj-beamfire.png': 'pack:goku-ssj-beamfire.png',
}
EFFECT_META = {}   # sheet -> {(row, col): [x, y]} from the pack's effect_origin
alpha = {}
# The library's sheets come from different batches with different proportions
# (slim transformation, medium idle/walk/run, big-headed combat sheets). All
# are 150 px tall, so drawn at one scale Goku visibly grows or shrinks when
# the clip changes. Each sheet gets a size correction toward the idle sheet,
# measured from head width and body mass; partial (exponent) so the
# taller/shorter difference never becomes the bigger problem.
NORMALISE_EXP = 0.4
SIZE_REF = ('goku-idle.png', 0, 0)
# The pack's sheets are drawn in the punch sheet's proportions, from the same
# guard stance, so they take the punch sheet's correction (measuring a wide
# charge stance or a flying pose would mistake the pose for a size change).
SIZE_FROM = {}
size_k = {}


def size_metrics(sheet, col=0, row=0):
    al = load(sheet)[row * CH:row * CH + CH, col * CW:col * CW + CW] > 128
    ys = np.nonzero(al.any(1))[0]
    top, bot = int(ys.min()), int(ys.max())
    head = al[top:top + int((bot - top) * .4)]
    return max(int(np.count_nonzero(r)) for r in head), int(al.sum())


def sheet_scale(sheet):
    if sheet not in size_k:
        ref_w, ref_a = size_metrics(*SIZE_REF)
        w, a = size_metrics(SIZE_FROM.get(sheet, sheet))
        size_k[sheet] = round(((w / ref_w) * (a / ref_a) ** .5) ** -NORMALISE_EXP, 3)
    return size_k[sheet]


def load(name):
    if name not in alpha:
        alpha[name] = np.array(Image.open(os.path.join(OUT, name)).convert('RGBA'))[..., 3]
    return alpha[name]


def muzzle(sheet, row, col, direction):
    """The pack's effect origin when it has one; otherwise measured from the
    art: the furthest opaque pixel in the arm band toward the facing
    direction (front/back: chest centre)."""
    o = EFFECT_META.get(sheet, {}).get((row, col))
    if o:
        return list(o)
    a = load(sheet)[row * CH:row * CH + CH, col * CW:col * CW + CW] > 128
    if direction in ('right', 'left'):
        band = a[95:150]
        cols = np.nonzero(band.any(0))[0]
        if len(cols):
            cx = int(cols.max()) if direction == 'right' else int(cols.min())
            rows = np.nonzero(band[:, cx])[0]
            return [cx + (-2 if direction == 'right' else 2), 95 + int(rows.mean())]
    ys = np.nonzero(a.any(1))[0]
    top = int(ys.min()) if len(ys) else 30
    return [64, top + int((180 - top) * (.62 if direction == 'down' else .55))]


def frames(sheet, cols, direction, ms, row=None, anchors=False):
    r = ROWS[direction] if row is None else row
    out = []
    for i, col in enumerate(cols):
        f = {'sheet': 'goku-toon/' + sheet, 'rect': [col * CW, r * CH, CW, CH],
             'durationMs': ms[i % len(ms)] if isinstance(ms, list) else ms,
             'feet': FEET, 'scale': round(SCALE * sheet_scale(sheet), 4)}
        if anchors:
            f['muzzle'] = muzzle(sheet, r, col, direction)
        out.append(f)
    return out


DIRS = ('down', 'up', 'left', 'right')
# charge sheet columns: 0 settle, 1 tense, 2 shout, 3 tense (teeth gritted)
CHARGE_CYCLE = [(0, 160), (1, 260), (3, 170), (1, 210), (2, 320), (2, 170), (3, 190),
                (1, 280), (3, 150), (2, 360), (3, 210), (1, 230)]


def charge_cycle(sheet):
    out = []
    for col, ms in CHARGE_CYCLE:
        out += frames(sheet, [col], 'down', ms, anchors=True)
    return out
# The library's SSJ idle/walk hair is a pale lemon yellow; every pack SSJ sheet
# uses a deeper gold. Re-shade the library hair to the pack's palette by
# luminance rank (shadows stay shadows, highlights stay highlights).
HAIR_REF = ['goku-ssj-charge.png', 'goku-ssj-punch.png', 'goku-ssj-kishot.png']
HAIR_FIX = ['goku-ssj-idle.png', 'goku-ssj-walk.png']


def hair_mask(a):
    rgb = a[..., :3].astype(float) / 255
    mx, mn = rgb.max(-1), rgb.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-6)
    hue = np.zeros_like(mx)
    m = (mx - mn) > 1e-6
    hue[m] = ((rgb[..., 1] - rgb[..., 2])[m] / (mx - mn)[m]) % 6 * 60
    return (a[..., 3] > 128) & (sat > .55) & (hue > 36) & (hue < 70) & (mx > .35)


# goku-kick.png from the pack carries a white "sticker" border outside the dark
# outline (no other sheet has it). Peel whitish pixels from the outside in.
DESTICKER = ['goku-kick.png']


def desticker():
    from scipy import ndimage
    for f in DESTICKER:
        a = np.array(Image.open(os.path.join(OUT, f)).convert('RGBA'))
        rgb = a[..., :3].astype(int)
        lum = rgb @ [.3, .55, .15]
        whitish = (lum > 170) & (rgb.max(-1) - rgb.min(-1) < 60)
        for _ in range(6):
            clear = a[..., 3] < 30
            touching = ndimage.binary_dilation(clear) & ~clear
            peel = touching & whitish
            if not peel.any():
                break
            a[peel, 3] = 0
        Image.fromarray(a).save(os.path.join(OUT, f), optimize=True)


def match_hair():
    lum = lambda x: x @ [.299, .587, .114]
    ref = np.concatenate([np.array(Image.open(os.path.join(OUT, f)).convert('RGBA')).reshape(-1, 4) for f in HAIR_REF])
    pal = ref[hair_mask(ref[None])[0]][:, :3].astype(float)
    pal = pal[np.argsort(lum(pal))]
    cs = np.cumsum(np.vstack([np.zeros(3), pal]), 0)
    k = max(1, len(pal) // 400)
    for f in HAIR_FIX:
        a = np.array(Image.open(os.path.join(OUT, f)).convert('RGBA'))
        m = hair_mask(a)
        src = a[m][:, :3].astype(float)
        rank = np.argsort(np.argsort(lum(src))) / max(1, len(src) - 1)
        idx = (rank * (len(pal) - 1)).astype(int)
        lo, hi = np.clip(idx - k, 0, len(pal) - 1), np.clip(idx + k, 0, len(pal) - 1) + 1
        a[m, :3] = np.clip((cs[hi] - cs[lo]) / (hi - lo)[:, None], 0, 255).astype(np.uint8)
        Image.fromarray(a).save(os.path.join(OUT, f), optimize=True)


def directional(sheet, cols, ms, dirs=DIRS, anchors=False, **extra):
    loop = extra.pop('loop', True)
    return {d: dict(loop=loop, effectOwnership='separate', frames=frames(sheet, cols, d, ms, anchors=anchors), **extra)
            for d in dirs}


def main():
    os.makedirs(OUT, exist_ok=True)
    for old in os.listdir(OUT):
        if old.endswith('.png') and old not in SHEETS:
            os.remove(os.path.join(OUT, old))
    for name, rel in SHEETS.items():
        root, rel = (SRC, rel[4:]) if rel.startswith('lib:') else (PACK, rel[5:])
        im = Image.open(os.path.join(root, rel)).convert('RGBA')
        assert im.width % CW == 0 and im.height % CH == 0, (rel, im.size)
        im.save(os.path.join(OUT, name), optimize=True)
    for name, rel in SHEETS.items():
        if rel.startswith('pack:') and name != 'goku-transform.png':
            SIZE_FROM[name] = 'goku-ssj-punch.png' if 'ssj' in name else 'goku-punch.png'
    match_hair()
    desticker()
    meta = json.load(open(os.path.join(PACK, 'animation_manifest.json')))
    for name in SHEETS:
        for f in meta.get(name, {}).get('frames', []):
            if f.get('effect_origin'):
                EFFECT_META.setdefault(name, {})[(f['row'], f['column'])] = f['effect_origin']

    stand_ins = []
    N = {}
    N['idle'] = directional('goku-idle.png', range(4), [420, 260, 380, 260])
    N['walk'] = directional('goku-walk.png', range(6), 100, restFrames=[0, 3], strideCellPx=55)
    N['dash'] = directional('goku-run.png', range(6), 60)
    N['flight'] = directional('goku-fly.png', range(4), 110)
    N['punch'] = directional('goku-punch.png', range(4), [70, 60, 110, 90], loop=False, contactFrame=2)
    N['kick'] = directional('goku-kick.png', range(4), [70, 70, 120, 90], loop=False, contactFrame=2)
    # ki shot: palm pull-back, thrust (the shot leaves here), hold, recover
    N['kiBlast'] = directional('goku-kishot.png', range(4), [60, 70, 70, 80], loop=False, launchFrame=1, anchors=True)
    # Kamehameha: cupped-hands charge loop, then thrust and a steady sustain loop
    N['beamGather'] = directional('goku-beamcharge.png', range(4), 120, loopStart=1, anchors=True)
    N['beamRelease'] = directional('goku-beamfire.png', range(4), 90, loop=False, holdFrame=3, sustainFrom=1, anchors=True)
    N['hurt'] = directional('goku-hurt.png', [0, 1], [90, 130], loop=False)
    N['knockdown'] = directional('goku-ko.png', range(4), [80, 80, 90, 200], loop=False)
    N['getUp'] = directional('goku-ko.png', [3, 2, 1, 0], 90, loop=False)
    # power-up: settle into the stance once, then a long uneven cycle of
    # tensing, settling and shouting (not a two-pose flicker). The aura is a
    # separate vector effect drawn by the game while charging.
    N['recharge'] = {'shared': dict(loop=True, effectOwnership='separate', loopStart=1,
                                    frames=charge_cycle('goku-charge.png'))}

    S = {}
    S['idle'] = directional('goku-ssj-idle.png', range(4), [420, 260, 380, 260])
    S['walk'] = directional('goku-ssj-walk.png', range(6), 100, restFrames=[0, 3], strideCellPx=55)
    S['dash'] = directional('goku-ssj-run.png', range(6), 55)
    S['flight'] = directional('goku-ssj-fly.png', range(4), 110)
    S['punch'] = directional('goku-ssj-punch.png', range(4), [60, 60, 110, 90], loop=False, contactFrame=2)
    S['kick'] = directional('goku-ssj-kick.png', range(4), [60, 70, 120, 90], loop=False, contactFrame=2)
    S['punchFollowUp'] = S['punch']
    S['kickFollowUp'] = S['kick']
    S['kiBlast'] = directional('goku-ssj-kishot.png', range(4), [60, 70, 70, 80], loop=False, launchFrame=1, anchors=True)
    S['beamGather'] = directional('goku-ssj-beamcharge.png', range(4), 120, loopStart=1, anchors=True)
    S['beamRelease'] = directional('goku-ssj-beamfire.png', range(4), 90, loop=False, holdFrame=3, sustainFrom=1, anchors=True)
    S['hurt'] = directional('goku-ssj-hurt.png', [1, 0], [90, 130], loop=False)   # pack: source order is stagger, recoil
    S['knockdown'] = directional('goku-ssj-ko.png', range(4), [80, 80, 90, 200], loop=False)
    S['getUp'] = directional('goku-ssj-ko.png', [3, 2, 1, 0], 90, loop=False)
    S['recharge'] = {'shared': dict(loop=True, effectOwnership='separate', loopStart=1,
                                    frames=charge_cycle('goku-ssj-charge.png'))}

    special = {'ssjTransformation': {'frames': frames('goku-transform.png', range(12), 'down',
                                                      [120, 110, 110, 100, 100, 110, 90, 90, 100, 100, 110, 140], row=0)}}
    # it starts from the base power-up and lands in SSJ idle: ease the size between the two
    a, b = sheet_scale('goku-charge.png'), sheet_scale('goku-ssj-idle.png')
    for i, f in enumerate(special['ssjTransformation']['frames']):
        t = min(1, max(0, (i - 3) / 7))
        f['scale'] = round(SCALE * (a + (b - a) * t), 4)
    manifest = {'schema': 1, 'subject': 'main-character', 'style': 'toon', 'cell': [CW, CH],
                'renderPolicy': {'bodyDrawsPerFrame': 1, 'renderer': 'manifest only', 'legacyFallback': False,
                                 'smoothing': True, 'flash': False,
                                 'mirrorDirections': {'downLeft': 'downRight', 'upLeft': 'upRight'}},
                # charge aura: vector cartoon flames drawn by the game (white-blue in
                # base form, gold as Super Saiyan), fading in and out with the charge
                'effects': {'chargeAura': {'fps': 12, 'grow': 1.08, 'fadeIn': .35}},
                'special': special, 'standIns': stand_ins, 'sizeCorrection': size_k,
                'clips': {'normal': N, 'ssj': S}}
    with open(os.path.join(OUT, 'manifest.js'), 'w') as f:
        f.write('// Generated by scripts/build-goku-toon.py. Do not edit by hand.\n')
        f.write('window.KiHeroToonManifest = ' + json.dumps(manifest, separators=(',', ':')) + ';\n')
    print('wrote', OUT, len(SHEETS), 'sheets;', len(stand_ins), 'stand-in clips;', size_k)


if __name__ == '__main__':
    main()
