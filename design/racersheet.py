# Compose racer renders from design/studio.js.
#   python3 design/racersheet.py turn <id> <out.jpg> [number]   -> turnaround sheet (front, back, 2 sides, perspective + info)
#   python3 design/racersheet.py review <out.jpg> <views>       -> one row per racer in /tmp/st_index.json, labelled
#   python3 design/racersheet.py lineup <out.jpg> <view>        -> all racers side by side in one view
import json, sys
from PIL import Image, ImageDraw, ImageFont
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
idx = json.load(open('/tmp/st_index.json')); BG = (201, 201, 205)
def im(i, v): return Image.open(f'/tmp/st_{i}_{v}.ppm').convert('RGB')
LABEL = {'front': 'Front View', 'back': 'Back View', 'side': 'Side View', 'side2': 'Side View', 'persp': 'Perspective', 'rear34': 'Rear 3/4', 'chase': 'Chase cam'}
CLS = {'light': 'light', 'medium': 'medium', 'heavy': 'heavy'}
mode = sys.argv[1]
if mode == 'turn':
    rid, out = sys.argv[2], sys.argv[3]; num = sys.argv[4] if len(sys.argv) > 4 else ''
    r = next(x for x in idx if x['id'] == rid); W, H = 640, 420
    sheet = Image.new('RGB', (W * 3, H * 2), BG); d = ImageDraw.Draw(sheet); f = ImageFont.truetype(F, 22)
    for k, v in enumerate(['front', 'back', None, 'side', 'side2', 'persp']):
        if not v: continue
        x, y = (k % 3) * W, (k // 3) * H; sheet.paste(im(rid, v).crop((0, 0, W, H - 30)), (x, y))
        t = LABEL[v]; d.text((x + W / 2 - d.textlength(t, font=f) / 2, y + H - 32), t, fill=(30, 30, 40), font=f)
    d.text((2 * W + 40, 60), r['name'].upper(), fill=(30, 30, 40), font=ImageFont.truetype(FB, 54))
    for k, t in enumerate([f"{r['animal'].capitalize()} - {'all-rounder' if r['id'] == 'pip' else CLS[r['cls']]}", f"Kart: the {r['kart']}", f"Turbo Loop racer {num}"]):
        d.text((2 * W + 42, 140 + k * 34), t, fill=(30, 30, 40), font=ImageFont.truetype(F, 24))
    sheet.save(out, quality=90)
elif mode == 'review':
    out, views = sys.argv[2], sys.argv[3].split(','); w, h = 400, 262
    sheet = Image.new('RGB', (w * len(views) + 150, h * len(idx)), BG); d = ImageDraw.Draw(sheet)
    for j, r in enumerate(idx):
        d.text((10, j * h + 100), r['name'], fill=(20, 20, 30), font=ImageFont.truetype(FB, 24))
        d.text((10, j * h + 132), f"{r['meshes']}m {r['tris']}t", fill=(60, 60, 70), font=ImageFont.truetype(F, 14))
        for k, v in enumerate(views): sheet.paste(im(r['id'], v).resize((w, h), Image.LANCZOS), (150 + k * w, j * h))
    sheet.save(out, quality=88)
elif mode == 'lineup':
    out, v = sys.argv[2], sys.argv[3]; w, h = 420, 300
    sheet = Image.new('RGB', (w * 4, (h + 40) * ((len(idx) + 3) // 4)), BG); d = ImageDraw.Draw(sheet); f = ImageFont.truetype(FB, 22)
    for k, r in enumerate(idx):
        x, y = (k % 4) * w, (k // 4) * (h + 40); sheet.paste(im(r['id'], v).resize((w, h), Image.LANCZOS), (x, y))
        t = f"{r['name']} - {r['animal']}"; d.text((x + w / 2 - d.textlength(t, font=f) / 2, y + h + 6), t, fill=(30, 30, 40), font=f)
    sheet.save(out, quality=90)
