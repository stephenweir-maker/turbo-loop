# Round 49: quick wins before (round 48 files) vs after, the same chase-camera viewpoints side by side, with the round-45/46 detail
# score of each frame. python3 design/r49_beforeafter.py <before-prefix> <after-prefix> <out.jpg>     (frames from design/r49_views.js)
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
bp, ap, out = sys.argv[1:4]
views = json.load(open(ap + '_views.json'))
AFTER = {'cave_entry': 'lanterns every 6 m on each wall (gold and red glass), crystal clusters between them, gold/red glow strips on both edges, lit rock',
         'cave_mid': 'ledge lane: red glow strips and crystals along the rock between the lanes, lane lines, the lanterns\' light on rock and road',
         'sea_window': 'the sea window: three arches onto a sunlit grotto pool, the bay at golden hour through a sea arch, gold crystals on the sill',
         'cave_exit': 'the last stretch: dashed centre line, gold/red edge strips, lanterns and crystals to the mouth',
         'hill_hairpin': 'before hairpin 2: big painted chevrons on the outside lane, white edge lines, stone gutters, a tar repair seam',
         'hill_road': 'hill street: dashed centre line, edge lines, granite gutters with a wet channel, a re-laid patch',
         'clifftop': 'clifftop: the one road print is now KNOCKOUT COVE / FIGHT NIGHT in gold and red with gloves (was plain white, mirrored)'}
def detail(im):
    a = np.asarray(im.convert('RGB').resize((320, 180), Image.BOX)).astype(np.float32); lum = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    gr = np.zeros_like(lum); gr[1:, 1:] = np.abs(lum[1:, 1:] - lum[1:, :-1]) + np.abs(lum[1:, 1:] - lum[:-1, 1:]); return gr[1:, 1:].sum() / (320 * 180)
W, H, LH = 600, 338, 40
try:
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 14); big = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22); sm = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
except Exception:
    f = big = sm = ImageFont.load_default()
sheet = Image.new('RGB', (W * 2 + 6, 70 + len(views) * (H + LH + 4)), (18, 18, 22)); d = ImageDraw.Draw(sheet)
d.text((8, 8), "Round 49 quick wins: round 48 (left) -> after (right): cave lit, road markings", fill=(255, 210, 60), font=big)
d.text((8, 40), 'Same chase-camera viewpoint per row, Haymaker in frame. Soft render, 30 Nov 2026. Layout, walls, heights and collision unchanged.', fill=(200, 200, 210), font=sm)
y = 70
for v in views:
    b = Image.open(bp + '_' + v['name'] + '.ppm').resize((W, H), Image.LANCZOS); a = Image.open(ap + '_' + v['name'] + '.ppm').resize((W, H), Image.LANCZOS)
    d.text((6, y + 2), '%s (s %d, %s)   before: detail %.1f   |   after: detail %.1f' % (v['label'], v['s'], v['zone'], detail(Image.open(bp + '_' + v['name'] + '.ppm')), detail(Image.open(ap + '_' + v['name'] + '.ppm'))), fill=(230, 230, 235), font=f)
    d.text((6, y + 20), 'after: ' + AFTER.get(v['name'], ''), fill=(255, 210, 60), font=sm)
    sheet.paste(b, (0, y + LH)); sheet.paste(a, (W + 6, y + LH)); y += H + LH + 4
sheet.save(out, quality=86); print('saved', out, len(views), 'rows')
