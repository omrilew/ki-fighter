"""Build Gohan's locomotion sheets from his original in-game cast artwork."""
from math import cos, pi, sin
from pathlib import Path

from PIL import Image

ART = Path(__file__).resolve().parents[1] / 'assets' / 'cast-toon'
CELL = (128, 192)
FEET = 184
# These are Gohan's three crops in the cast atlas. The left pose mirrors right.
VIEWS = ((744, 0, 65, 118), (876, 0, 63, 120), (811, 0, 63, 121))
FRAME_COUNTS = {'idle': 4, 'walk': 6, 'fly': 4}


def gait_pose(image, phase, direction, action):
    """Animate the lower body while keeping the original face and outfit."""
    mesh = []
    for y in range(0, CELL[1], 8):
        for x in range(0, CELL[0], 8):
            corners = []
            for px, py in ((x, y), (x, y + 8), (x + 8, y + 8), (x + 8, y)):
                leg = min(1, max(0, (py - 147) / 32))
                side = max(-1, min(1, (px - 64) / 5))
                stride = sin(phase) * side * leg
                if action == 'walk':
                    dx = stride * (8 if direction == 'right' else 2)
                    dy = cos(2 * phase) * .8 + max(0, stride) * 8
                else:
                    dx = sin(phase) * leg * 2
                    dy = sin(phase) * (2 if action == 'fly' else .75) + leg * (4 if action == 'fly' else 0)
                corners.extend((px - dx, py + dy))
            mesh.append(((x, y, x + 8, y + 8), corners))
    return image.transform(CELL, Image.Transform.MESH, mesh, Image.Resampling.BICUBIC)


with Image.open(ART / 'cast.webp') as source:
    poses = []
    for x, y, width, height in VIEWS:
        pose = Image.new('RGBA', CELL)
        pose.paste(source.crop((x, y, x + width, y + height)).convert('RGBA'),
                   ((CELL[0] - width) // 2, FEET - height))
        poses.append(pose)

for action, frames in FRAME_COUNTS.items():
    sheet = Image.new('RGBA', (CELL[0] * frames, CELL[1] * 4))
    for row, (pose, direction) in enumerate(zip(
            (*poses[:2], poses[2], poses[2]), ('down', 'up', 'left', 'right'))):
        for index in range(frames):
            phase = 2 * pi * index / frames
            frame = gait_pose(pose, phase, 'right' if direction == 'left' else direction, action)
            if action == 'fly' and direction in ('left', 'right'):
                frame = frame.rotate(-23 + 2 * sin(phase), Image.Resampling.BICUBIC,
                                     center=(64, 151))
            if direction == 'left':
                frame = frame.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            sheet.paste(frame, (index * CELL[0], row * CELL[1]))
    sheet.save(ART / f'gohan-{action}.png', optimize=True)
