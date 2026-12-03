"""Build Gohan's locomotion sheets from his original in-game cast artwork."""
from pathlib import Path

from PIL import Image, ImageEnhance

ART = Path(__file__).resolve().parents[1] / 'assets' / 'cast-toon'
CELL = (128, 192)
FEET = 184
# These are Gohan's three crops in the cast atlas. The left pose mirrors right.
VIEWS = ((744, 0, 65, 118), (876, 0, 63, 120), (811, 0, 63, 121))
FRAME_COUNTS = {'idle': 4, 'walk': 6, 'fly': 4}


def limb(image, box):
    """Keep original sprite pixels and their registration in the cell."""
    layer = Image.new('RGBA', CELL)
    layer.paste(image.crop(box), box[:2])
    return layer


def place_leg(frame, leg, hip, angle, dx, dy, grounded=False):
    posed = leg.rotate(angle, Image.Resampling.BICUBIC, center=hip)
    if grounded:
        bottom = posed.getchannel("A").point(lambda a: 255 if a >= 128 else 0).getbbox()[3]
        dy += FEET - bottom
    frame.alpha_composite(posed, (dx, dy))


def gait_pose(image, index, direction, action):
    if action == 'idle':
        frame = Image.new('RGBA', CELL)
        frame.alpha_composite(image, (0, (0, -1, -2, -1)[index]))
        return frame

    profile = direction == 'right'
    # Each beat explicitly lifts one boot while keeping the supporting boot down.
    # In profile the original far boot is occluded, so reuse and shade the near boot.
    upper = limb(image, (0, 0, 128, 155))
    if profile:
        near_leg = limb(image, (0, 151, 128, FEET))
        far_leg = ImageEnhance.Brightness(near_leg).enhance(.76)
        hips = ((59, 151), (66, 151))
    else:
        far_leg = limb(image, (0, 151, 64, FEET))
        near_leg = limb(image, (64, 151, 128, FEET))
        hips = ((51, 151), (77, 151))

    frame = Image.new('RGBA', CELL)
    if action == 'walk':
        reach = (-13, -5, 10, 13, 5, -10)[index] if profile else (-7, -3, 4, 7, 3, -4)[index]
        far_lift = (0, 3, 6, 0, 0, 0)[index]
        near_lift = (0, 0, 0, 0, 3, 6)[index]
        place_leg(frame, far_leg, hips[0], reach, -2 if profile else 0, -far_lift, True)
        place_leg(frame, near_leg, hips[1], -reach, 2 if profile else 0, -near_lift, True)
        frame.alpha_composite(upper)
    else:
        tuck = (8, 10, 13, 10)[index]
        bob = (0, -2, -3, -1)[index]
        place_leg(frame, far_leg, hips[0], -16 if profile else -10, -3, -tuck)
        place_leg(frame, near_leg, hips[1], -9 if profile else 10, 2, -tuck // 2)
        frame.alpha_composite(upper, (0, bob))
        if profile:
            frame = frame.rotate((-36, -39, -42, -39)[index], Image.Resampling.BICUBIC, center=(64, 130))
    return frame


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
            frame = gait_pose(pose, index, 'right' if direction == 'left' else direction, action)
            if direction == 'left':
                frame = frame.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            sheet.paste(frame, (index * CELL[0], row * CELL[1]))
    sheet.save(ART / f'gohan-{action}.png', optimize=True)
