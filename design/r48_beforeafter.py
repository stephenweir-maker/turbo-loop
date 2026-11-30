# Round 48: Knockout Cove before (Gull Cove, round 47 files) vs after, the same chase-camera viewpoints side by side.
# python3 design/r48_beforeafter.py <before-prefix> <after-prefix> <out.jpg>     (frames from design/r48_views.js)
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
bp, ap, out = sys.argv[1:4]
views = json.load(open(ap + '_views.json'))
AFTER = {'start': 'the grid: gold and red bunting with festoon bulbs, ring ropes on the barrier, posters, the FIGHT NIGHT gantry, searchlights',
         'straight': 'start straight: gantry, billboard, the giant glove in the harbour, Southpaw Gym, crowd with signs',
         'piazza': 'piazza: the boxing ring under its lighting truss, FIGHT NIGHT backdrop, bleachers and crowd (left)',
         'hill': "hill town: the champion's belt round the aqueduct, drop banners and fight posters on the houses",
         'cliff': 'clifftop: golden-hour sky over the sea, gold and red pennants with bulbs, fight-night boards',
         'cave': "the dive: CHAMPION'S CAVE banner, searchlights over the headland",
         'beach': 'boardwalk: ring ropes (red, white, blue) and padded turnbuckle posts on the fence',
         'causeway': 'causeway: the ring-walk gantry with its bell ahead, HAYMAKER gantry, searchlights'}
def detail(im):
    a = np.asarray(im.convert('RGB').resize((320, 180), Image.BOX)).astype(np.float32); lum = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    gr = np.zeros_like(lum); gr[1:, 1:] = np.abs(lum[1:, 1:] - lum[1:, :-1]) + np.abs(lum[1:, 1:] - lum[:-1, 1:]); return gr[1:, 1:].sum() / (320 * 180)
W, H, LH = 600, 338, 40
try:
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 14); big = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22); sm = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
except Exception:
    f = big = sm = ImageFont.load_default()
sheet = Image.new('RGB', (W * 2 + 6, 70 + len(views) * (H + LH + 4)), (18, 18, 22)); d = ImageDraw.Draw(sheet)
d.text((8, 8), 'Round 48: Gull Cove (left) -> Knockout Cove, fight night (right)', fill=(255, 210, 60), font=big)
d.text((8, 40), 'Same chase-camera viewpoint per row (Haymaker in frame; the grid row has all 8 racers). Soft render, 30 Nov 2026. Layout unchanged.', fill=(200, 200, 210), font=sm)
y = 70
for v in views:
    b = Image.open(bp + '_' + v['name'] + '.ppm').resize((W, H), Image.LANCZOS); a = Image.open(ap + '_' + v['name'] + '.ppm').resize((W, H), Image.LANCZOS)
    d.text((6, y + 2), '%s (s %d, %s)   before: detail %.1f   |   after: detail %.1f' % (v['label'], v['s'], v['zone'], detail(b), detail(a)), fill=(230, 230, 235), font=f)
    d.text((6, y + 20), 'after: ' + AFTER.get(v['name'], ''), fill=(255, 210, 60), font=sm)
    sheet.paste(b, (0, y + LH)); sheet.paste(a, (W + 6, y + LH)); y += H + LH + 4
sheet.save(out, quality=86); print('saved', out, len(views), 'rows')
