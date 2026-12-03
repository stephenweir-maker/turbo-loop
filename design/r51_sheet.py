# Round 51: contact sheets for the animation frames from design/r51_anim.js
# python3 design/r51_sheet.py kart <framedir> <out.jpg>     python3 design/r51_sheet.py heroes <framedir> <out.jpg>
import sys, os, json
from PIL import Image, ImageDraw, ImageFont
mode, d, out = sys.argv[1], sys.argv[2], sys.argv[3]
def font(n):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf']:
        if os.path.exists(f): return ImageFont.truetype(f, n)
    return ImageFont.load_default()
F, FS = font(20), font(14)
def cell(f, w, h):
    im = Image.open(os.path.join(d, f)).convert('RGB'); return im.resize((w, h), Image.LANCZOS)
if mode == 'kart':
    rows = [('HOP (real sim): crouch 2-3 frames, stretch up, landing splat, rebound, settle', 'hop', ['f0 hop', 'f1 crouch', 'f2 crouch', 'f4 stretch', 'f6 stretch', 'f8 rise', 'f9 land', 'f10 splat', 'f14 rebound', 'f24 settled'], ['chase', 'side']),
            ('DRIFT LEAN (real sim, right-hand drift): body rolls 13 deg to the outside, rear swings out 4 deg, driver leans in; outside wheels tuck up', 'drift', ['hop', '+0.17 s', '+0.33 s', '+0.58 s', '+1.0 s', '+1.5 s'], ['chase', 'front34']),
            ('BOOST WHEELIE (real sim, mini-turbo released): 7.5 deg for the first 0.3 s, then it settles', 'boost', ['release', '+0.05 s', '+0.10 s', '+0.17 s', '+0.30 s', '+0.60 s'], ['chase', 'side']),
            ('BRAKE DIP (real sim): the nose dips about 3 deg', 'brake', ['brake', '+0.10 s', '+0.20 s', '+0.33 s', '+0.67 s'], ['chase', 'side']),
            ('COUNTDOWN: engine shudder at idle, then revving rocks the kart (and puffs every rev), effort face', 'count', ['idle', 'idle', 'rev +0.33 s', 'rev +0.5 s', 'rev +0.75 s', 'rev +1.0 s', 'rev +1.25 s'], ['chase', 'side']),
            ('AIR (10 m/s ramp jump): nose up on the way up, level at the top, tucks down before landing; wheels droop', 'air', ['up', 'up', 'top', 'down', 'tuck', 'landed: splat'], ['side', 'chase'])]
    CW, CH = 240, 144; cols = 10; W = CW * cols; H = 0
    for r in rows: H += 34 + len(r[3]) * (CH + 18)
    S = Image.new('RGB', (W, H + 40), (26, 16, 48)); g = ImageDraw.Draw(S); g.text((8, 8), 'Turbo Loop round 51: kart animation (Jawbreaker), chase-cam size and side view (soft render)', fill=(255, 210, 58), font=F); y = 40
    for title, key, caps, views in rows:
        g.text((8, y + 6), title, fill=(255, 255, 255), font=FS); y += 30
        for v in views:
            for i, cap in enumerate(caps):
                f = '%s_%02d_%s.ppm' % (key, i, v) if key != 'hop' else None
                if key == 'hop':
                    fr = int(cap.split()[0][1:]); f = 'hop_%02d_%s.ppm' % (fr, v)
                if not os.path.exists(os.path.join(d, f)): continue
                S.paste(cell(f, CW, CH), (i * CW, y + 16)); g.text((i * CW + 4, y), cap + ('' if i else '  [' + v + ']'), fill=(255, 230, 120), font=FS)
            y += CH + 18
    S.save(out, quality=86); print(out, S.size)
else:
    ids = ['haymaker', 'moss', 'nova', 'dunkley', 'fennec', 'bristle', 'thistle', 'dusty']
    names = {'haymaker': 'Jawbreaker: jab, jab, gloves up', 'moss': 'Major Ridge: a crisp salute', 'nova': 'Clutch: two-finger salute', 'dunkley': 'Sarge Noggin: waves a donut', 'fennec': 'Agent Talon: straightens his bow tie', 'bristle': 'Bulwark: a big roar', 'thistle': 'Master Reed: a calm bow', 'dusty': 'Tri-Horn Tex: tips his hat'}  # (keys are round 51's file names; names and moves are the dinosaur cast's, round 52)
    cols = [('trickA', 'trick 1'), ('trickB', 'trick 2 (faces camera)'), ('sig0', 'signature'), ('sig1', 'signature'), ('flail', 'hit: flail'), ('dizzy', 'then dizzy'), ('slump', 'results 4th+: slump')]
    CW, CH = 240, 192; W = CW * len(cols); H = 40 + len(ids) * (CH + 40)
    S = Image.new('RGB', (W, H), (26, 16, 48)); g = ImageDraw.Draw(S); g.text((8, 8), 'Turbo Loop round 51: driver animation for all 8 heroes (soft render; trick 2 seen from behind, as in the race)', fill=(255, 210, 58), font=F); y = 40
    for id in ids:
        g.text((8, y + 4), names[id], fill=(255, 255, 255), font=FS)
        for i, (key, cap) in enumerate(cols):
            v = 'chaseNear' if key == 'trickB' else 'front34'; f = '%s_%s_%s.ppm' % (id, key, v)
            if os.path.exists(os.path.join(d, f)): S.paste(cell(f, CW, CH), (i * CW, y + 24)); g.text((i * CW + 4, y + 24 + CH - 18), cap, fill=(255, 230, 120), font=FS)
        y += CH + 40
    S.save(out, quality=86); print(out, S.size)
