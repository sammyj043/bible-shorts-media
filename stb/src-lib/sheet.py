# python3 tools/sheet.py <dir> <out.jpg> [cols]  -> labelled contact sheet of f_*.jpg (label = seconds)
import sys, glob, os
from PIL import Image, ImageDraw, ImageFont
d, out = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 8
fs = sorted(glob.glob(os.path.join(d, 'f_*.jpg')))
ims = [Image.open(f) for f in fs]; w, h = ims[0].size
rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (w * cols, h * rows), 'black'); D = ImageDraw.Draw(S)
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', max(14, w // 12))
except Exception: font = ImageFont.load_default()
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = (i % cols) * w, (i // cols) * h
    S.paste(im, (x, y))
    sec = int(os.path.basename(f)[2:7]) / 30
    D.rectangle([x, y, x + w // 3, y + w // 9], fill='black'); D.text((x + 4, y + 2), f'{sec:.1f}s', fill='yellow', font=font)
S.save(out, quality=82)
