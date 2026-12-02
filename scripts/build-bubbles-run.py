from PIL import Image, ImageDraw
import math
from pathlib import Path
root = Path('assets/otherworld')
sprite = Image.open(root/'bubbles.webp').convert('RGBA')
def cut(points):
    mask = Image.new('L', sprite.size)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    piece = Image.new('RGBA', sprite.size)
    piece.paste(sprite, mask=mask)
    return piece
legs = [
    cut([(47,105),(68,105),(71,117),(68,135),(60,151),(46,152),(34,144),(35,130)]),
    cut([(70,107),(99,111),(114,129),(114,144),(104,159),(83,159),(80,148),(93,134),(76,125)])
]
arm = cut([(98,94),(109,95),(124,81),(133,68),(144,65),(148,71),(148,86),(136,94),(121,104),(106,109)])
head = cut([(45,0),(148,0),(147,65),(132,66),(120,87),(100,97),(80,93),(61,80),(47,63)])
tail = cut([(0,13),(43,20),(48,63),(42,79),(35,107),(47,108),(46,123),(19,122),(17,107),(21,80),(15,58),(0,59)])
body = cut([(48,56),(70,65),(102,83),(130,101),(119,125),(100,140),(67,140),(39,126),(28,108),(30,84)])
back = Image.new('RGBA', sprite.size)
d = ImageDraw.Draw(back)
d.polygon([(53,57),(56,34),(72,21),(87,14),(86,8),(98,7),(104,0),(115,5),(119,15),(132,28),(137,45),(136,63),(126,79),(104,91),(80,86),(63,77)], fill='#763718', outline='#352018', width=4)
d.ellipse((52,34,75,68), fill='#a65b33', outline='#352018', width=3)
d.ellipse((112,30,136,65), fill='#864222', outline='#352018', width=3)
d.arc((70,20,122,72), 195, 267, fill='#a9532d', width=4)
d.arc((71,22,127,86), 165, 49, fill='#552616', width=4)
def rot(part, angle, center):
    return part.rotate(angle, resample=Image.Resampling.BICUBIC, center=center)
sheet = Image.new('RGBA',(6*192,4*192))
for row in range(4):
    for frame in range(6):
        phase = frame*math.tau/6
        swing = math.sin(phase)
        pose = Image.new('RGBA',(192,192))
        lift = round(5*abs(swing))
        for piece in [
            rot(tail, 8*math.cos(phase),(42,94)),
            rot(legs[0], 24*swing,(57,111)),
            rot(arm, -24*swing,(108,97)),
            body,
            rot(legs[1], -23*swing,(93,116)),
            rot(back if row==1 else head, 4*math.cos(phase),(95,76))
        ]:
            pose.alpha_composite(piece,(21,20-lift))
        if row in (0,1):
            pose = pose.resize((170,192), Image.Resampling.LANCZOS)
            centered=Image.new('RGBA',(192,192))
            centered.alpha_composite(pose,(11,0))
            pose=centered
        if row==2:
            pose=pose.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        sheet.alpha_composite(pose,(frame*192,row*192))
sheet.save(root/'bubbles-run.png', optimize=True)
