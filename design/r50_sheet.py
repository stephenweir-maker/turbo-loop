# ROUND 50 TOOL, kept for the record: the sheet of round 50's items (their names then: Homing Glove, Title Shot, Donut...). Racer names
# updated to the dinosaur cast in round 53; the dinosaur items' sheets are made by design/r53_sheet.py.
# Round 50: compose design/items_r50.jpg (phone HUD with two slots and the ITEM button, a box row, every item's model or effect,
# the HUD icons) and design/items_race_r50.jpg (chase views of items in action, 2x insets on the action).
# python3 design/r50_sheet.py   (after: node design/r50_items.js studio 640 400; node design/r50_items.js race 960 540; design/r50_hudshot.js)
import json, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
B = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; Rg = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
F = lambda s, b=True: ImageFont.truetype(B if b else Rg, s)
BG, GOLD, TXT, SUB = (22, 16, 36), (255, 194, 31), (238, 236, 244), (190, 186, 206)
def wrap(d, text, font, width):
    out, line = [], ''
    for w in text.split(' '):
        t = (line + ' ' + w).strip()
        if d.textlength(t, font=font) > width and line: out.append(line); line = w
        else: line = t
    out.append(line); return out
# ---------------- sheet 1: HUD, box row, models, icons
W = 1940; s1 = Image.new('RGB', (W, 2700), BG); d = ImageDraw.Draw(s1)
d.text((20, 14), 'Turbo Loop round 50: items (two slots, ten original action-movie items)', fill=GOLD, font=F(30))
d.text((20, 56), 'Phone HUD from the real built page (headless Chrome, stub three.js; a soft-rendered chase frame stands in for the 3D view). Models: soft renders of itemart.js. 30 Nov 2026.', fill=SUB, font=F(17, False))
y = 92; hud = [('/tmp/r50_hud_844x390_ready.png', 'Landscape 844x390: slot 1 Homing Glove (fires next), slot 2 Donut; ITEM button (74 px) shows what it will fire; the callout at the top in your racer\'s colour'),
              ('/tmp/r50_hud_844x390_roll.png', 'Triple Nitro x3 in slot 1, slot 2 still in its roulette (1.1 s, stops by itself); GLOVE INCOMING! warning at the top (rising beeps)')]
for k, (f, lab) in enumerate(hud):
    im = Image.open(f).convert('RGB').resize((844, 390), Image.LANCZOS); x = 20 + k * 864; s1.paste(im, (x, y + 52))
    for i, l in enumerate(wrap(d, lab, F(16), 844)): d.text((x, y + i * 20), l, fill=TXT, font=F(16))
po = Image.open('/tmp/r50_hud_390x844_ready.png').convert('RGB').resize((195, 422), Image.LANCZOS); s1.paste(po, (1730, y + 20)); d.text((1730, y), 'Upright 390x844', fill=TXT, font=F(15))
y += 52 + 390 + 24
info = {v['name']: v for v in json.load(open('/tmp/r50_race.json'))}
br = Image.open('/tmp/r50_race_boxrow.ppm').convert('RGB'); s1.paste(br, (20, y + 68))
for i, l in enumerate(wrap(d, 'Box row (one of 4 a lap: old-town street s 253, canal s 803, clifftop s 1595, boardwalk s 2455). ' + info['boxrow']['label'].split(': ', 1)[-1] + '. Boxes respawn 1.0 s after they are taken and never block.', F(16), 960)): d.text((20, y + i * 20), l, fill=TXT, font=F(16))
# HUD icons (the game's own drawItemIcon, drawn by node + napi canvas)
subprocess.run(['node', '-e', '''const {createCanvas}=require('/opt/npm-tools/node_modules/@napi-rs/canvas');const {drawItemIcon}=require('/home/claude/kart/itemart.js');const fs=require('fs');
for(const id of ['glove','title','supply','nitro','nitro3','donut','cloak','charge','gong','tumble']){const c=createCanvas(120,120);const g=c.getContext('2d');g.translate(10,10);drawItemIcon(g,id,100);fs.writeFileSync('/tmp/r50_icon_'+id+'.png',c.toBuffer('image/png'));}'''], check=True)
ITEMS = [('box', 'Item box', 'gold-and-red crate, fist-and-star emblem'), ('glove', 'Homing Glove', 'Jawbreaker - chases the racer just ahead'), ('title', 'Title Shot (rare)', 'Jawbreaker - flattens 1st; only racers 724-1711 m back'),
         ('supply', 'Supply Drop', 'Major Ridge - crate fills both slots'), ('nitro', 'Nitro / Triple Nitro', 'Clutch - 1.2 s at x1.25 (x3 from one slot)'), ('donut', 'Donut', 'Sarge Noggin - dropped trap, held shield'),
         ('cloak', 'Spy Cloak', 'Agent Talon - 4 s see-through, steals an item'), ('charge', 'Full Charge', 'Bulwark - 6 s armour, x1.15, rams spin'), ('gong', 'Gong Blast', 'Master Reed - 12 m shockwave'), ('tumble', 'Tumbleweed', 'Tri-Horn Tex - bounces off walls, held shield')]
x0 = 1000; d.text((x0, y), 'HUD icons (canvas-drawn, original)', fill=TXT, font=F(16))
for i, idn in enumerate(['glove', 'title', 'supply', 'nitro', 'nitro3', 'donut', 'cloak', 'charge', 'gong', 'tumble']):
    ic = Image.open('/tmp/r50_icon_' + idn + '.png').convert('RGBA'); xx, yy = x0 + (i % 5) * 186, y + 30 + (i // 5) * 160; d.rounded_rectangle((xx, yy, xx + 119, yy + 119), 18, fill=(42, 29, 74), outline=GOLD, width=3); s1.paste(ic, (xx, yy), ic); d.text((xx, yy + 124), {'nitro3': 'Triple Nitro'}.get(idn, dict((a, b) for a, b, c in ITEMS).get(idn, idn)).replace(' / Triple Nitro', '').replace(' (rare)', ''), fill=SUB, font=F(14))
y += 68 + 540 + 30
d.text((20, y), 'Every item\'s model or effect (primitives + canvas textures; one merged mesh each, drawn instanced: one draw call per item type)', fill=GOLD, font=F(20)); y += 34
for i, (n, t, sub) in enumerate(ITEMS):
    im = Image.open('/tmp/r50_studio_' + n + '.ppm').convert('RGB').resize((372, 233), Image.LANCZOS); xx, yy = 20 + (i % 5) * 382, y + (i // 5) * 300
    s1.paste(im, (xx, yy)); d.text((xx, yy + 238), t, fill=TXT, font=F(17)); d.text((xx, yy + 260), sub, fill=SUB, font=F(13, False))
y += 2 * 300 + 10
s1 = s1.crop((0, 0, W, y)); s1.save('/home/claude/kart/design/items_r50.jpg', quality=88); print('items_r50.jpg', s1.size)
# ---------------- sheet 2: chase views of items in action
order = ['glove', 'title_hover', 'title_slam', 'gong', 'donut', 'tumble', 'charge', 'supply', 'cloak', 'nitro', 'boxrow']
TW, TH, LH = 632, 356, 64; cols = 3; rows = (len(order) + cols - 1) // cols
s2 = Image.new('RGB', (20 + cols * (TW + 12), 96 + rows * (TH + LH + 14)), BG); d2 = ImageDraw.Draw(s2)
d2.text((20, 14), 'Turbo Loop round 50: items in action (chase camera, real item logic staged in node, soft render)', fill=GOLD, font=F(28))
d2.text((20, 54), 'Each moment is run with items.js + sim.js (the same code the game runs), then drawn with the game\'s models. Insets: 2x on the action. 30 Nov 2026.', fill=SUB, font=F(16, False))
for i, n in enumerate(order):
    v = info[n]; im = Image.open('/tmp/r50_race_' + n + '.ppm').convert('RGB')
    if n == 'title_slam': # the slow-mo flash as the game shows it: the camera punched in (already in the render) + the gold/white colour flash overlay
        ov = Image.new('RGB', im.size, (255, 236, 170)); m = Image.new('L', im.size, 0); md = ImageDraw.Draw(m)
        for r in range(40, 0, -1): md.ellipse((im.width / 2 - r * 16, im.height * 0.58 - r * 9, im.width / 2 + r * 16, im.height * 0.58 + r * 9), fill=int(150 - r * 2.6))
        im = Image.composite(ov, im, m.filter(ImageFilter.GaussianBlur(30)))
    t = im.resize((TW, TH), Image.LANCZOS)
    if v.get('focus'):
        fx, fy = v['focus']; cw, ch = 200, 112; bx = max(0, min(im.width - cw, fx - cw // 2)); by = max(0, min(im.height - ch, fy - ch // 2))
        ins = im.crop((bx, by, bx + cw, by + ch)).resize((cw * 2 * TW // 960 + 40, ch * 2 * TW // 960 + 22), Image.LANCZOS); ix, iy = TW - ins.width - 6, 6
        t.paste(ins, (ix, iy)); ImageDraw.Draw(t).rectangle((ix - 1, iy - 1, ix + ins.width, iy + ins.height), outline=GOLD, width=2)
        sx, sy = bx * TW / im.width, by * TH / im.height; ImageDraw.Draw(t).rectangle((sx, sy, sx + cw * TW / im.width, sy + ch * TH / im.height), outline=GOLD, width=1)
    x, yy = 20 + (i % cols) * (TW + 12), 96 + (i // cols) * (TH + LH + 14); s2.paste(t, (x, yy))
    for j, l in enumerate(wrap(d2, v['label'], F(14), TW)[:4]): d2.text((x, yy + TH + 4 + j * 16), l, fill=TXT if j else GOLD, font=F(14))
s2.save('/home/claude/kart/design/items_race_r50.jpg', quality=88); print('items_race_r50.jpg', s2.size)
