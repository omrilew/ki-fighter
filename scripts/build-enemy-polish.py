#!/usr/bin/env python3
"""Render the existing enemy poses with smoother edges, preserving cell alignment."""
from io import BytesIO
from pathlib import Path
from subprocess import check_output

from PIL import Image

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
SOURCE_CELL = 128
CELL = 192


def smooth(name):
    source = ASSETS / f'{name}.png'
    png = check_output([
        'ffmpeg', '-v', 'error', '-i', str(source), '-vf', 'hqx=n=2',
        '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-',
    ])
    return Image.open(BytesIO(png)).convert('RGBA')


def main():
    # Keep the five base rows followed by the nine regional rows in renderer order.
    groups = [smooth(name) for name in ('enemy-actions-clean', 'enemy-variants')]
    upscale = SOURCE_CELL * 2
    columns = groups[0].width // upscale
    rows = sum(group.height // upscale for group in groups)
    atlas = Image.new('RGBA', (columns * CELL, rows * CELL))
    offset = 0
    for group in groups:
        for y in range(0, group.height, upscale):
            for x in range(0, group.width, upscale):
                frame = group.crop((x, y, x + upscale, y + upscale))
                atlas.paste(frame.resize((CELL, CELL), Image.Resampling.LANCZOS),
                            (x // upscale * CELL, offset))
            offset += CELL
    atlas.save(ASSETS / 'enemy-actions-polished.webp', lossless=True, method=6)


if __name__ == '__main__':
    main()
