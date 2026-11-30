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

Usage: python3 scripts/build-goku-toon.py <master library root>
"""
import json, os, shutil, subprocess, sys
import numpy as np
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else 'master'
OUT = 'assets/goku-toon'
CW, CH = 128, 192
FEET = [64, 180]
SCALE = 0.47            # toon px -> legacy 64x96 cell px (old hero is 64 px tall; this one 150 px * .47 = 70)
ROWS = {'down': 0, 'up': 1, 'left': 2, 'right': 3}

SHEETS = {   # runtime name -> source path in the library
    'goku-idle.png': '17_integration/characters/goku-idle.png',
    'goku-walk.png': '17_integration/characters/goku-walk.png',
    'goku-run.png': '17_integration/characters/goku-run.png',
    'goku-fly.png': '17_integration/characters/goku-fly.png',
    'goku-punch.png': '17_integration/characters/goku-punch.png',
    'goku-kick-side.png': '11_partial_clips/goku-kick-partial.png',
    'goku-hurt-side.png': '11_partial_clips/goku-hurt-partial.png',
    'goku-ko-side.png': '11_partial_clips/goku-ko-partial.png',
    'goku-transform.png': '17_integration/characters/goku-transform.png',
    'goku-ssj-idle.png': '17_integration/characters/goku-ssj-idle.png',
    'goku-ssj-walk.png': '17_integration/characters/goku-ssj-walk.png',
    'goku-ssj-hurt-side.png': '11_partial_clips/goku-ssj-hurt-partial.png',
    'goku-ssj-ko-side.png': '11_partial_clips/goku-ssj-ko-partial.png',
}
alpha = {}
# The library's sheets come from different batches with different proportions
# (slim transformation, medium idle/walk/run, big-headed combat sheets). All
# are 150 px tall, so drawn at one scale Goku visibly grows or shrinks when
# the clip changes. Each sheet gets a size correction toward the idle sheet,
# measured from head width and body mass; partial (exponent) so the
# taller/shorter difference never becomes the bigger problem.
NORMALISE_EXP = 0.4
SIZE_REF = ('goku-idle.png', 0, 0)
SIZE_FROM = {'goku-ko-side.png': 'goku-hurt-side.png', 'goku-ssj-ko-side.png': 'goku-ssj-hurt-side.png'}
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


def cell(sheet, col, row):
    return [col * CW, row * CH, CW, CH]


def muzzle(sheet, rect, direction):
    """Hand position measured from the art: the furthest opaque pixel in the
    arm band toward the facing direction (front/back: chest centre)."""
    x, y, w, h = rect
    a = load(sheet)[y:y + h, x:x + w] > 128
    if direction == 'right':
        band = a[95:150]
        cols = np.nonzero(band.any(0))[0]
        if len(cols):
            cx = int(cols.max()); rows = np.nonzero(band[:, cx])[0]
            return [cx - 2, 95 + int(rows.mean())]
    ys = np.nonzero(a.any(1))[0]
    top = int(ys.min()) if len(ys) else 30
    return [64, top + int((180 - top) * (.62 if direction == 'down' else .55))]


def frames(sheet, cols, direction, ms, row=None, anchors=False):
    r = ROWS[direction] if row is None else row
    out = []
    for i, col in enumerate(cols):
        rect = cell(sheet, col, r)
        f = {'sheet': 'goku-toon/' + sheet, 'rect': rect, 'durationMs': ms[i % len(ms)] if isinstance(ms, list) else ms,
             'feet': FEET, 'scale': round(SCALE * sheet_scale(sheet), 4)}
        if anchors:
            f['muzzle'] = muzzle(sheet, rect, direction)
        out.append(f)
    return out


def directional(sheet, cols, ms, dirs=('down', 'up', 'right'), anchors=False, **extra):
    loop = extra.pop('loop', True)
    return {d: dict(loop=loop, effectOwnership='separate', frames=frames(sheet, cols, d, ms, anchors=anchors), **extra)
            for d in dirs}


def side(sheet, cols, ms, **extra):
    return {'right': dict(loop=False, effectOwnership='separate', directionMode='side-react',
                          frames=frames(sheet, cols, 'right', ms, row=0), **extra)}


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, rel in SHEETS.items():
        im = Image.open(os.path.join(SRC, rel)).convert('RGBA')
        assert im.width % CW == 0 and im.height % CH == 0, (rel, im.size)
        im.save(os.path.join(OUT, name), optimize=True)
    stand_ins = []
    N = {}
    N['idle'] = directional('goku-idle.png', range(4), [420, 260, 380, 260])
    N['walk'] = directional('goku-walk.png', range(6), 100, restFrames=[0, 3], strideCellPx=55)
    N['dash'] = directional('goku-run.png', range(6), 60)
    N['flight'] = directional('goku-fly.png', range(4), 110)
    N['punch'] = directional('goku-punch.png', range(4), [70, 60, 110, 90], loop=False, contactFrame=2)
    N['kick'] = {'right': dict(loop=False, effectOwnership='separate', contactFrame=2,
                               frames=frames('goku-kick-side.png', range(4), 'right', [70, 60, 120, 90], row=0))}
    N['kiBlast'] = directional('goku-punch.png', [0, 1, 2, 2, 3], [60, 50, 90, 70, 80], loop=False, launchFrame=2, anchors=True)
    stand_ins.append('normal.kiBlast <- punch frames (no ki-shot art)')
    # beam: guard pose while gathering, extended arm while firing (no Kamehameha art yet)
    N['beamGather'] = directional('goku-punch.png', [0, 1], [200, 200], anchors=True)
    N['beamRelease'] = directional('goku-punch.png', [2, 3], [120, 160], loop=False, holdFrame=0, anchors=True)
    stand_ins += ['normal.beamGather <- punch guard frames', 'normal.beamRelease <- punch extension frames']
    N['hurt'] = side('goku-hurt-side.png', [0, 1], [90, 120])
    N['knockdown'] = side('goku-ko-side.png', [0, 1, 2, 3], [80, 80, 90, 200])
    N['getUp'] = side('goku-ko-side.png', [3, 2, 1, 0], 90)
    # power-up: the fist-clenched crouch from the punch sheet (same proportions
    # as the punches and the beam gather), no aura in base form
    N['recharge'] = {'shared': dict(loop=True, effectOwnership='separate', loopStart=1,
                                    frames=frames('goku-punch.png', [1, 0, 2, 0, 2], 'down', [110, 160, 160, 160, 160], row=0, anchors=True))}
    stand_ins.append('normal.recharge <- punch guard crouch frames')

    S = {}
    S['idle'] = directional('goku-ssj-idle.png', range(4), [420, 260, 380, 260])
    S['walk'] = directional('goku-ssj-walk.png', range(6), 100, restFrames=[0, 3], strideCellPx=55)
    S['hurt'] = side('goku-ssj-hurt-side.png', [0, 1], [90, 120])
    S['knockdown'] = side('goku-ssj-ko-side.png', [0, 1, 2, 3], [80, 80, 90, 200])
    S['getUp'] = side('goku-ssj-ko-side.png', [3, 2, 1, 0], 90)
    # SSJ combat art does not exist yet: stand-ins from the SSJ walk (arm swing) and idle
    S['dash'] = directional('goku-ssj-walk.png', range(6), 55)
    S['flight'] = directional('goku-ssj-walk.png', [1, 2, 2, 2], 110)
    S['punch'] = directional('goku-ssj-walk.png', [0, 1, 2, 3], [60, 60, 110, 90], loop=False, contactFrame=2)
    S['kick'] = directional('goku-ssj-walk.png', [3, 4, 5, 0], [60, 60, 110, 90], loop=False, contactFrame=2)
    S['punchFollowUp'] = {'right': S['punch']['right']}
    S['kickFollowUp'] = {'right': S['kick']['right']}
    S['kiBlast'] = directional('goku-ssj-walk.png', [1, 2, 2, 3], [60, 90, 70, 80], loop=False, launchFrame=1, anchors=True)
    S['beamGather'] = directional('goku-ssj-idle.png', [0, 1], [200, 200], anchors=True)
    S['beamRelease'] = directional('goku-ssj-walk.png', [2, 3], [120, 160], loop=False, holdFrame=0, anchors=True)
    # SSJ power-up keeps the gold charge aura (a separate effect layer, charge-aura.png):
    # reuse the legacy clip's per-frame aura timing so it fades in and loops
    legacy = json.loads(subprocess.check_output(['node', '-e',
        "global.window={};require('./assets/hero-animation/manifest.js');"
        "process.stdout.write(JSON.stringify(window.KiHeroManifest.clips.ssj.recharge.shared))"]))
    lf = legacy['frames']; ls = legacy.get('loopStart', 0)
    intro = [lf[min(len(lf) - 1, round(i * (ls - 1)))]['aura'] for i in (0, 1)]
    loop_auras = [f['aura'] for f in lf[ls:]]
    body = [0, 1] + [i % 4 for i in range(len(loop_auras))]
    ssj_frames = frames('goku-ssj-idle.png', body, 'down', 100, row=0, anchors=True)
    for i, f in enumerate(ssj_frames):
        f['aura'] = intro[i] if i < 2 else loop_auras[i - 2]
    S['recharge'] = {'shared': dict(loop=True, effectOwnership='separate', loopStart=2, frames=ssj_frames)}
    stand_ins += ['ssj.' + k + ' <- SSJ walk/idle frames' for k in ('dash', 'flight', 'punch', 'kick', 'punchFollowUp', 'kickFollowUp', 'kiBlast', 'beamGather', 'beamRelease')]
    stand_ins.append('ssj.recharge <- SSJ idle frames')

    special = {'ssjTransformation': {'frames': frames('goku-transform.png', range(12), 'down',
                                                      [120, 90, 80, 80, 70, 90, 90, 80, 80, 80, 90, 120], row=0)}}
    manifest = {'schema': 1, 'subject': 'main-character', 'style': 'toon', 'cell': [CW, CH],
                'renderPolicy': {'bodyDrawsPerFrame': 1, 'renderer': 'manifest only', 'legacyFallback': False,
                                 'smoothing': True,
                                 'mirrorDirections': {'left': 'right', 'downLeft': 'downRight', 'upLeft': 'upRight'}},
                'special': special, 'standIns': stand_ins, 'sizeCorrection': size_k,
                'clips': {'normal': N, 'ssj': S}}
    with open(os.path.join(OUT, 'manifest.js'), 'w') as f:
        f.write('// Generated by scripts/build-goku-toon.py. Do not edit by hand.\n')
        f.write('window.KiHeroToonManifest = ' + json.dumps(manifest, separators=(',', ':')) + ';\n')
    print('wrote', OUT, len(SHEETS), 'sheets;', len(stand_ins), 'stand-in clips')


if __name__ == '__main__':
    main()
