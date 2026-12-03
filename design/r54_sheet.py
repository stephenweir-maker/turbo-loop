# Round 54: the prehistoric Knockout Cove sheets from design/r54_shots.js (real engine, three.js r128, headless Chrome).
#   python3 design/r54_sheet.py before_after <before_dir> <after_dir> <out.jpg>
#   python3 design/r54_sheet.py lap <after_dir> <out.jpg>
import json, sys
from PIL import Image, ImageDraw, ImageFont
def font(px, bold=True):
    for f in (['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'] if bold else []) + ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        try: return ImageFont.truetype(f, px)
        except Exception: pass
    return ImageFont.load_default()
BG, FG, GOLD, DIM = (24, 18, 36), (240, 234, 222), (255, 194, 31), (170, 160, 180)
mode = sys.argv[1]
if mode == 'before_after':
    bdir, adir, out = sys.argv[2:5]
    va = {v['name']: v for v in json.load(open(adir + '/views.json'))}; vb = {v['name']: v for v in json.load(open(bdir + '/views.json'))}
    names = ['start_arch', 'start_straight', 'wide_arch', 'piazza_ring', 'town', 'hill_town', 'clifftop', 'lighthouse', 'cave_entry', 'cave_low', 'cave_mid', 'beach', 'causeway', 'wide_volcano']
    W, H, LBL, PAD = 640, 296, 30, 10
    sheet = Image.new('RGB', (PAD * 3 + W * 2, 96 + len(names) * (H + LBL + PAD)), BG); d = ImageDraw.Draw(sheet)
    d.text((PAD, 10), 'Turbo Loop round 54: Knockout Cove goes prehistoric (before: round 53, after: round 54)', fill=GOLD, font=font(22))
    d.text((PAD, 46), 'The real game on the real engine (three.js r128, headless Chrome, 844x390), same spots and frames before and after. Free-camera views are marked.', fill=DIM, font=font(15, False))
    d.text((PAD + W // 2 - 40, 70), 'BEFORE', fill=FG, font=font(18)); d.text((PAD * 2 + W + W // 2 - 30, 70), 'AFTER', fill=FG, font=font(18))
    y = 96
    for n in names:
        a = va[n]; lab = a['label'] + '   (draw calls %s -> %s, triangles %dk -> %dk)' % (vb[n]['calls'], a['calls'], vb[n]['tris'] // 1000, a['tris'] // 1000)
        d.text((PAD, y + 4), lab, fill=FG, font=font(16))
        for k, dd in enumerate((bdir, adir)):
            im = Image.open('%s/v_%s.png' % (dd, n)).convert('RGB').resize((W, H), Image.LANCZOS); sheet.paste(im, (PAD + k * (W + PAD), y + LBL))
        y += H + LBL + PAD
    sheet.save(out, quality=86); print('wrote', out, sheet.size)
if mode == 'lap':
    adir, out = sys.argv[2:4]
    L = json.load(open(adir + '/lap.json')); C, W, H, LBL, PAD = 5, 400, 225, 24, 8
    rows = (len(L) + C - 1) // C
    sheet = Image.new('RGB', (PAD + C * (W + PAD), 80 + rows * (H + LBL + PAD)), BG); d = ImageDraw.Draw(sheet)
    d.text((PAD, 10), 'Turbo Loop round 54: one demo lap of prehistoric Knockout Cove, a chase frame every 1.5 s', fill=GOLD, font=font(24))
    d.text((PAD, 46), 'Real engine (three.js r128, headless Chrome), frozen clock, the planner bot driving Jawbreaker; label = time, lap distance, section.', fill=DIM, font=font(15, False))
    for i, f in enumerate(L):
        x, y = PAD + (i % C) * (W + PAD), 80 + (i // C) * (H + LBL + PAD)
        d.text((x, y + 2), '%5.1f s   s %4d   %s' % (f['t'], f['s'], f['zone']), fill=FG, font=font(15))
        sheet.paste(Image.open('%s/lap/l%02d.png' % (adir, f['n'])).convert('RGB').resize((W, H), Image.LANCZOS), (x, y + LBL))
    sheet.save(out, quality=86); print('wrote', out, sheet.size)
