# Round 53: the image sheets, from real-engine renders (three.js r128 in headless Chrome):
#   design/dino_items_r53.jpg       the HUD on a phone (two slots, ITEM button), a row of prize eggs, every model, every icon
#   design/dino_items_race_r53.jpg  each item in action from the chase camera, with 2x insets
#   design/results_r53.jpg          the results screen at 844x390, 390x844 and 360x780 with the race HUD hidden (and how it was)
# Inputs: node design/r53_shots.js action|hud|results /tmp/r53/shots ; GAME=<round 52 page> node design/r53_shots.js results /tmp/r53/shots_pre ;
#         node design/r53_studio.js /tmp/r53/models.png models ; node design/r53_studio.js /tmp/r53/icons.png icons
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
SH = sys.argv[1] if len(sys.argv) > 1 else '/tmp/r53/shots'; PRE = '/tmp/r53/shots_pre'; OUT = os.path.dirname(os.path.abspath(__file__))
def F(n, bold=True): return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if bold else ''), n)
BG, GOLD, WHITE, SUB = (26, 16, 48), (255, 210, 58), (255, 255, 255), (200, 190, 225)
def im(p): return Image.open(p).convert('RGB')
def fit(i, w=None, h=None):
    k = min((w or 1e9) / i.size[0], (h or 1e9) / i.size[1]); return i.resize((int(i.size[0] * k), int(i.size[1] * k)), Image.LANCZOS)

# ---------------- 1. models, icons, HUD
hud_l, hud_p, hud_w = im(SH + '/hud_844x390.png'), im(SH + '/hud_390x844.png'), im(SH + '/hud_390x844_warn.png')
eggs, crack = im(SH + '/a_eggs_near.png'), im(SH + '/a_eggs_crack.png'); models, icons = im('/tmp/r53/models.png'), im('/tmp/r53/icons.png')
W = 2240; models = fit(models, w=W - 40); icons = fit(icons, w=1500)
top_h = 844; H = 110 + top_h + 60 + models.size[1] + 60 + icons.size[1] + 40
S = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(S)
d.text((20, 14), 'Turbo Loop round 53: dinosaur items', fill=GOLD, font=F(40)); d.text((20, 64), 'Real engine (three.js r128, headless Chrome). Same rules, odds and timings as round 50; new look, names, sounds, callouts and icons. System font here (the web font is not loaded in the test browser). 1 Dec 2026.', fill=SUB, font=F(17, False))
y = 110; S.paste(hud_l, (20, y)); d.text((20, y + 394), 'Phone, landscape 844x390: slot 1 (Ptero-Punch) and slot 2 (Tar Pit) top-left; the ITEM button\nshows what it will fire (gold = ready); the callout at the top in the racer\'s colour', fill=WHITE, font=F(15), spacing=3)
S.paste(eggs, (20, y + 440)); d.text((20, y + 440 + 394), 'Prize eggs: gold with red speckles, each in a twig nest; a row across the road, rocking gently', fill=WHITE, font=F(15))
x = 884; S.paste(hud_p, (x, y)); S.paste(hud_w, (x + 400, y)); d.text((x + 800, y + 8), 'Upright phone 390x844: the callout wraps\nbetween the place and the pause button\n(never over them).\n\nLeft: using a Lava Nitro.\nRight: the warning when a Ptero-Punch is\ncoming for you (with rising beeps).', fill=WHITE, font=F(17), spacing=6)
ck = fit(crack, w=536); S.paste(ck, (x + 800, y + 250)); d.text((x + 800, y + 250 + ck.size[1] + 6), 'Driving through a row: the egg cracks with shell\nbits and confetti, and the roulette starts in slot 1', fill=WHITE, font=F(15), spacing=3)
ic2 = icons.crop((0, 0, icons.size[0], int(icons.size[1] * 0.42))); 
y += top_h + 20; d.text((20, y), 'Every model (itemart.js), drawn the way the game places it', fill=GOLD, font=F(24)); y += 40; S.paste(models, (20, y)); y += models.size[1] + 20
d.text((20, y), 'Every HUD icon at slot size 1 (58 px), slot 2 (40 px), and on the ITEM button (36 px), plus a large view', fill=GOLD, font=F(24)); y += 40; S.paste(icons, (20, y))
S.save(OUT + '/dino_items_r53.jpg', quality=88); print('dino_items_r53.jpg', S.size)

# ---------------- 2. in action, chase camera, 2x insets
FOC = json.load(open(SH + '/focus.json'))
SHOTS = [('a_eggs_near', 'Prize eggs: a row of nests across the boardwalk'), ('a_eggs_crack', 'Driving through: the egg cracks, the roulette starts'), ('a_ptero_fired', 'Ptero-Punch: "Special delivery!" and off it flaps'), ('a_ptero_flying', 'Ptero-Punch: homing on the racer ahead'),
    ('a_ptero_bop', 'Ptero-Punch: the bop (stars and a puff)'), ('a_ptero_flyoff', 'Ptero-Punch: ...and it flies off, none the worse'), ('a_ptero_warn_incoming', 'Ptero-Punch coming for you: the warning at the top'), ('a_meteor_thrown', 'Meteor: thrown, METEOR INCOMING! for everyone'),
    ('a_meteor_hover', 'Meteor: over the leader, red target ring'), ('a_meteor_slam', 'Meteor: the landing, with the slow-mo flash'), ('a_meteor_dust', 'Meteor: dust ring and stars'), ('a_nest_carrier', 'Nest Drop: a pterodactyl flies over and lets go'),
    ('a_nest_drop', 'Nest Drop: the egg floats down on its parachute'), ('a_nest_crack', 'Nest Drop: it cracks open, both slots fill'), ('a_lava_flames', 'Lava Nitro: orange-red flames, embers, the canister tossed'), ('a_tar_held', 'Tar Pit held as a shield: a tar barrel behind the kart'),
    ('a_tar_road', 'Tar Pits on the road (and a rival holding a barrel)'), ('a_tar_hit_splat', 'Tar Pit: a rival skids into a spin'), ('a_camo_on', 'Camo Scales: leafy camouflage, see-through, leaves swirl'), ('a_stampede_run', 'Stampede: horned skull, streaks, ground-shake lines'),
    ('a_stampede_ram', 'Stampede: ramming a rival'), ('a_crest_rings', 'Crest Call: sound rings spread to 12 m'), ('a_crest_spun', 'Crest Call: both rivals in reach spin out'), ('a_boulder_held', 'Boulder held behind as a shield'),
    ('a_boulder2_rolling', 'Boulder: rolling ahead, "Rock and roll!"'), ('a_boulder2_hit', 'Boulder: it knocks a rival into a spin and crumbles')]
SHOTS = [s for s in SHOTS if os.path.exists('%s/%s.png' % (SH, s[0]))]
cols, cw, ch = 4, 633, 292; rows = (len(SHOTS) + cols - 1) // cols; S = Image.new('RGB', (cols * (cw + 10) + 10, 100 + rows * (ch + 34)), BG); d = ImageDraw.Draw(S)
d.text((12, 12), 'Turbo Loop round 53: each dinosaur item in action, from the chase camera', fill=GOLD, font=F(34)); d.text((12, 58), 'The real game on the real engine (three.js r128, headless Chrome, 844x390), staged through the game\'s own item state with a frozen clock. Insets are 2x.', fill=SUB, font=F(16, False))
for i, (n, cap) in enumerate(SHOTS):
    a = im('%s/%s.png' % (SH, n)); x, y = 10 + (i % cols) * (cw + 10), 96 + (i // cols) * (ch + 34); t = a.resize((cw, ch), Image.LANCZOS)
    fx, fy = FOC.get(n, [422, 200]); fx = max(80, min(844 - 80, fx)); fy = max(54, min(390 - 54, fy)); ins = a.crop((fx - 80, fy - 54, fx + 80, fy + 54)).resize((240, 162), Image.LANCZOS)
    right = fx < 520; ix = cw - 246 if right else 6
    if n not in ('a_ptero_warn_incoming', 'a_meteor_slam', 'a_crest_rings'): t.paste(ins, (ix, ch - 168)); ImageDraw.Draw(t).rectangle([ix, ch - 168, ix + 239, ch - 7], outline=GOLD, width=2)
    S.paste(t, (x, y)); d.text((x + 2, y + ch + 6), cap, fill=WHITE, font=F(15))
S.save(OUT + '/dino_items_race_r53.jpg', quality=86); print('dino_items_race_r53.jpg', S.size)

# ---------------- 3. results
SZ = [(844, 390), (390, 844), (360, 780)]; W = sum(w for w, h in SZ) + 20 * 4; S = Image.new('RGB', (W, 100 + 844 + 70 + 430 + 20), BG); d = ImageDraw.Draw(S)
d.text((20, 12), 'Turbo Loop round 53: results screen, race HUD hidden', fill=GOLD, font=F(34)); d.text((20, 58), 'Real engine. When the panel comes up the place, lap counter, time, coins, speed, minimap, callout, pause and touch buttons are hidden; RACE AGAIN brings them back.', fill=SUB, font=F(16, False))
x = 20
for w, h in SZ: S.paste(im('%s/res_%dx%d.png' % (SH, w, h)), (x, 96)); d.text((x, 96 + h + 6), '%dx%d: after' % (w, h), fill=WHITE, font=F(16)); x += w + 20
if os.path.exists(PRE + '/res_844x390.png'):
    y = 100 + 844 + 40; d.text((20, y), 'Before (round 52): "1st", the lap counter, the time, coins, a ghost "1st PLACE!" callout and the touch buttons showed through behind the panel', fill=(255, 150, 150), font=F(16)); x = 20
    for w, h in SZ: b = fit(im('%s/res_%dx%d.png' % (PRE, w, h)), h=390); S.paste(b, (x, y + 28)); x += b.size[0] + 20
S.save(OUT + '/results_r53.jpg', quality=88); print('results_r53.jpg', S.size)
