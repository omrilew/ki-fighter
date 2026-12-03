"""Pose the owner-supplied toon Raditz legs into a six-step walk cycle."""
from pathlib import Path

from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets/ki-fighter-art-library/master-art-pack/21_npc/raditz-walk.png"
OUTPUT = ROOT / "assets/otherworld/raditz-partner-walk.webp"
CELL = (128, 192)
FOOT = 184


def layer(sprite, rect):
    result = Image.new("RGBA", CELL)
    result.paste(sprite.crop(rect), rect[:2])
    return result


with Image.open(SOURCE) as source:
    sheet = Image.new("RGBA", (CELL[0] * 6, CELL[1] * 4))
    for row in range(4):
        pose = Image.new("RGBA", CELL)
        pose.paste(source.crop((0, row * 192, 128, (row + 1) * 192)).convert("RGBA"), (0, 4))
        side = row >= 2
        upper = layer(pose, (0, 0, 128, 152))
        first = layer(pose, (0, 147, 128 if side else 64, FOOT))
        second = ImageEnhance.Brightness(first).enhance(.72) if side else layer(pose, (64, 147, 128, FOOT))
        hips = ((61, 148), (65, 148)) if side else ((51, 148), (76, 148))
        for col, angle in enumerate((-13, -5, 9, 13, 5, -9)):
            frame = Image.new("RGBA", CELL)
            # Alternate which foot is planted and which travels across it.
            leg_layers = [(first, hips[0], angle, (0, 3, 6, 0, 0, 0)[col]),
                          (second, hips[1], -angle, (0, 0, 0, 0, 3, 6)[col])]
            if side:
                leg_layers.reverse()
            for leg, hip, swing, lift in leg_layers:
                posed = leg.rotate(swing, Image.Resampling.BICUBIC, center=hip)
                solid = posed.getchannel("A").point(lambda a: 255 if a >= 128 else 0)
                bottom = solid.getbbox()[3]
                frame.alpha_composite(posed, (0, FOOT - bottom - lift))
            frame.alpha_composite(upper)
            sheet.paste(frame, (col * 128, row * 192))
    sheet.save(OUTPUT, lossless=True)
