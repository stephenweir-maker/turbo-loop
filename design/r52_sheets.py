# Round 52: the dinosaur cast's sheets, all rendered on the real engine (design/glstudio.js and design/r52_realshots.js).
#   python3 design/r52_sheets.py [turn] [lineup] [faces] [real]      (no argument = everything)
# turn   -> design/racer01_jawbreaker_turnaround.jpg ... racer08_tex_turnaround.jpg
# lineup -> design/racers_lineup.jpg          faces -> design/dino_faces_r52.jpg
# real   -> design/dino_chase_r52.jpg, design/racer_select_r52.jpg, design/dino_realgl_r52.jpg (needs dist/index.html: run ./build.sh first)
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
D = os.path.dirname(os.path.abspath(__file__)); TMP = '/tmp/r52sheets'; os.makedirs(TMP, exist_ok=True)
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
IDS = ['jawbreaker', 'ridge', 'clutch', 'noggin', 'talon', 'bulwark', 'reed', 'tex']
INFO = {'jawbreaker': ('Jawbreaker', 'T-rex, kickboxing champ', 'medium', 'Southpaw'), 'ridge': ('Major Ridge', 'Stegosaurus, jungle commando', 'heavy', 'Swamp Runner'),
        'clutch': ('Clutch', 'Velociraptor, getaway driver', 'light', 'Ghost Plate'), 'noggin': ('Sarge Noggin', 'Pachycephalosaurus, street cop', 'heavy', 'Unit 9'),
        'talon': ('Agent Talon', 'Troodon, secret agent', 'light', 'Black Tie'), 'bulwark': ('Bulwark', 'Ankylosaurus, mercenary leader', 'medium', 'Ram Raider'),
        'reed': ('Master Reed', 'Parasaurolophus, kung-fu master', 'light', 'Still Water'), 'tex': ('Tri-Horn Tex', 'Triceratops, gunslinger', 'heavy', 'Tumbleweed')}
ENV = dict(os.environ); ENV['NODE_PATH'] = ENV.get('NODE_PATH', '') + ':/opt/npm-tools/node_modules:/home/claude/.npm-global/lib/node_modules'
def gl(out, cfg): subprocess.run(['node', os.path.join(D, 'glstudio.js'), out, json.dumps(cfg)], check=True, env=ENV, stdout=subprocess.DEVNULL)
def text(d, xy, t, size=22, bold=True, fill=(30, 30, 40), stroke=None): d.text(xy, t, fill=fill, font=ImageFont.truetype(FB if bold else F, size), stroke_width=2 if stroke else 0, stroke_fill=stroke)
want = set(sys.argv[1:]) or {'turn', 'lineup', 'faces', 'real'}
if 'turn' in want:
    W, H = 640, 420
    for n, rid in enumerate(IDS):
        cells = [dict(id=rid, view=v, x=x * W, y=y * H, w=W, h=H) for v, x, y in [('front', 0, 0), ('back', 1, 0), ('side', 0, 1), ('side2', 1, 1), ('persp', 2, 1)]]
        cells.append(dict(id=rid, view='behind', x=2 * W, y=190, w=320, h=230)); cells.append(dict(id=rid, view='face', light='select', x=2 * W + 320, y=190, w=320, h=230, shadow=False))
        png = f'{TMP}/turn_{rid}.png'; gl(png, dict(W=3 * W, H=2 * H, cells=cells)); S = Image.open(png).convert('RGB'); d = ImageDraw.Draw(S)
        for t, x, y in [('Front View', 0, 0), ('Back View', 1, 0), ('Side View', 0, 1), ('Side View', 1, 1), ('Perspective', 2, 1)]: text(d, (x * W + 12, y * H + H - 34), t, 20, False, stroke=(255, 255, 255))
        text(d, (2 * W + 12, 396), 'From behind', 16, False, stroke=(255, 255, 255)); text(d, (2 * W + 332, 396), 'Face', 16, False, stroke=(255, 255, 255))
        name, kind, cls, kart = INFO[rid]; d.rectangle((2 * W, 0, 3 * W, 190), fill=(201, 201, 205)); text(d, (2 * W + 24, 18), name.upper(), 46)
        for k, t in enumerate([kind, f'Class: {cls}    Kart: the {kart}', f'Turbo Loop racer {n + 1:02d}  (round 52, real three.js r128)']): text(d, (2 * W + 26, 80 + k * 32), t, 20, False)
        out = os.path.join(D, f'racer{n + 1:02d}_{rid}_turnaround.jpg'); S.save(out, quality=90); print(out, S.size)
if 'lineup' in want:
    w, h = 480, 400; cells = [dict(id=rid, view='persp', x=(i % 4) * w, y=(i // 4) * h, w=w, h=h, zoom=1.08) for i, rid in enumerate(IDS)]
    png = f'{TMP}/lineup.png'; gl(png, dict(W=4 * w, H=2 * h, cells=cells)); S = Image.open(png).convert('RGB'); d = ImageDraw.Draw(S)
    for i, rid in enumerate(IDS): t = f'{INFO[rid][0]} - {INFO[rid][1].split(",")[0]}'; f = ImageFont.truetype(FB, 22); x = (i % 4) * w + w / 2 - d.textlength(t, font=f) / 2; text(d, (x, (i // 4) * h + h - 36), t, 22, stroke=(255, 255, 255))
    out = os.path.join(D, 'racers_lineup.jpg'); S.save(out, quality=90); print(out, S.size)
if 'faces' in want:
    FACES = ['neutral', 'happy', 'angry', 'scared', 'dizzy', 'effort', 'smug', 'sad']; w, h = 240, 220; cells = []
    for r, rid in enumerate(IDS):
        for c, f in enumerate(FACES): cells.append(dict(id=rid, view='face', face=f, light='select', shadow=False, zoom=1.15, x=c * w, y=r * h, w=w, h=h))
    png = f'{TMP}/faces.png'; gl(png, dict(W=8 * w, H=8 * h, cells=cells)); S0 = Image.open(png).convert('RGB'); S = Image.new('RGB', (8 * w + 150, 8 * h + 34), (27, 16, 48)); S.paste(S0, (150, 34)); d = ImageDraw.Draw(S)
    for c, f in enumerate(FACES): text(d, (150 + c * w + 8, 6), f, 20, fill=(255, 210, 58))
    for r, rid in enumerate(IDS): text(d, (8, 34 + r * h + 90), INFO[rid][0].replace(' ', '\n'), 19, fill=(255, 255, 255))
    out = os.path.join(D, 'dino_faces_r52.jpg'); S.save(out, quality=88); print(out, S.size)
if 'real' in want:
    R = f'{TMP}/real'; r = subprocess.run(['node', os.path.join(D, 'r52_realshots.js'), R], env=ENV, capture_output=True, text=True); open(f'{TMP}/real.json', 'w').write(r.stdout); rep = json.loads(r.stdout); print('real engine: errors', rep['nErrors'], rep['errors'])
    im = lambda n: Image.open(f'{R}/{n}.png').convert('RGB')
    S = Image.new('RGB', (1688, 4 * 390 + 40), (27, 16, 48)); d = ImageDraw.Draw(S); text(d, (10, 8), 'Turbo Loop round 52: each racer from behind at chase-cam size (real three.js r128, phone 844x390, the grid in the countdown)', 20, fill=(255, 210, 58))
    for i, rid in enumerate(IDS): x, y = (i % 2) * 844, 40 + (i // 2) * 390; S.paste(im(f'chase_{rid}'), (x, y)); text(d, (x + 300, y + 352), f'{INFO[rid][0]} ({INFO[rid][1].split(",")[0]})', 20, fill=(255, 255, 255), stroke=(0, 0, 0))
    out = os.path.join(D, 'dino_chase_r52.jpg'); S.save(out, quality=88); print(out, S.size)
    S = Image.new('RGB', (844 * 2 + 390, 844 + 40), (27, 16, 48)); d = ImageDraw.Draw(S); text(d, (10, 8), 'Turbo Loop round 52: racer select (real three.js r128; 844x390 and 390x844; system font: the sandbox has no web fonts)', 20, fill=(255, 210, 58))
    for i, n in enumerate(['select_jawbreaker', 'select_bulwark', 'select_reed', 'title']): S.paste(im(n), ((i % 2) * 844, 40 + (i // 2) * 390))
    S.paste(im('select_portrait'), (1688, 40)); out = os.path.join(D, 'racer_select_r52.jpg'); S.save(out, quality=88); print(out, S.size)
    S = Image.new('RGB', (1688, 4 * 390 + 40), (27, 16, 48)); d = ImageDraw.Draw(S); text(d, (10, 8), f'Turbo Loop round 52 on the real engine (three.js r128, headless Chrome): page errors {rep["nErrors"]}; demo race, a race as Tex, results, racer select', 20, fill=(255, 210, 58))
    for i, n in enumerate(['race_0', 'race_1', 'race_2', 'race_3', 'race_tex', 'results', 'select_jawbreaker', 'select_reed']): S.paste(im(n), ((i % 2) * 844, 40 + (i // 2) * 390))
    out = os.path.join(D, 'dino_realgl_r52.jpg'); S.save(out, quality=88); print(out, S.size)
