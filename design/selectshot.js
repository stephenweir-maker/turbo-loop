// Racer select screenshot (DOM + preview composite). The page is the real built game (dist/index.html) in headless Chrome;
// three.js cannot be fetched here, so a stub THREE stands in (the DOM, CSS and select logic are the real ones) and the 3D
// preview canvas gets the soft-rendered racer (design/selprev.js, same camera framing as the game's preview).
// NODE_PATH=$(npm root -g) node design/selectshot.js <out.jpg> [racer id]
// Fonts: Google Fonts is blocked in this sandbox, so the page falls back to the system font (wider than Baloo 2: a conservative fit check).
const { chromium } = require('playwright'); const fs = require('fs'); const { execFileSync } = require('child_process');
const OUT = process.argv[2] || '/tmp/racer_select.jpg', PICK = process.argv[3] || 'jawbreaker';
const STUB = `(function(){function deep(n){const f=function(){};return new Proxy(f,{get(t,p){if(p===Symbol.toPrimitive)return()=>1;if(p==='toString')return()=>n;if(p==='then')return undefined;if(p==='length')return 4;if(!(p in t))t[p]=deep(n+'.'+String(p));return t[p];},set(t,p,v){t[p]=v;return true},apply(){return deep(n+'()')},construct(){return deep('new '+n)}});}window.THREE=deep('THREE');})();`;
const html = fs.readFileSync(__dirname + '/../dist/index.html', 'utf8');
function keyed(id, w, h) { // soft render -> PNG with the magenta background keyed out
  execFileSync('node', [__dirname + '/selprev.js', id, String(w), String(h), '-0.62', '/tmp/selprev.ppm']);
  execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open('/tmp/selprev.ppm').convert('RGBA'); px = im.load()
for y in range(im.size[1]):
    for x in range(im.size[0]):
        r, g, b, a = px[x, y]
        if r > 150 and b > 150 and g < 110: px[x, y] = (0, 0, 0, 0)          # the key colour (and its shaded edge pixels)
im.save('/tmp/selprev.png')`]);
  return 'data:image/png;base64,' + fs.readFileSync('/tmp/selprev.png').toString('base64'); }
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const shots = [];
  for (const [w, h] of [[844, 390], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'text/javascript', body: STUB });
      if (u.startsWith('http://game.local/')) return r.fulfill({ contentType: 'text/html', body: html }); return r.abort(); });
    await p.goto('http://game.local/index.html'); await p.waitForTimeout(400);
    await p.evaluate(id => { const G = window.__game; G.select.show('title'); G.select.pick(G.select.state.list.indexOf(id)); }, PICK);
    await p.waitForTimeout(200);
    const box = await p.evaluate(() => { const r = document.getElementById('selPrev').getBoundingClientRect(); return { w: r.width, h: r.height }; });
    const url = keyed(PICK, Math.round(box.w * 2), Math.round(box.h * 2));
    await p.evaluate(async u => { const cv = document.getElementById('selPrev'), r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * 2); cv.height = Math.round(r.height * 2);
      const im = new Image(); im.src = u; await im.decode(); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); }, url);
    const f = `/tmp/selshot_${w}x${h}.png`; await p.screenshot({ path: f }); shots.push([f, w, h, errs]);
    // also the title and results screens with the CHANGE RACER button (layout check)
    await p.evaluate(() => window.__game.select.back()); await p.screenshot({ path: `/tmp/title_${w}x${h}.png` });
    await p.evaluate(() => { const G = window.__game, t = G.el('resTable'); G.el('title').style.display = 'none'; G.el('resTitle').textContent = '3rd PLACE';
      t.innerHTML = ['Major Ridge', 'Clutch', 'Jawbreaker', 'Sarge Noggin', 'Agent Talon', 'Bulwark', 'Master Reed', 'Tri-Horn Tex'].map((n, i) => `<tr><td>${i + 1}</td><td>${n}</td><td>2:1${i}.345</td></tr>`).join('') + [1, 2, 3].map(i => `<tr><td>Lap ${i}</td><td></td><td>0:44.123</td></tr>`).join('') + '<tr><td>Best lap ever</td><td></td><td>0:43.210</td></tr>';
      G.el('results').style.display = 'flex'; }); await p.screenshot({ path: `/tmp/results_${w}x${h}.png` });
    await p.close(); }
  await b.close();
  for (const s of shots) console.log(s[0], 'page errors:', s[3].length ? s[3].join(' | ') : 'none');
  execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw, ImageFont
a = Image.open('/tmp/selshot_844x390.png').convert('RGB'); b = Image.open('/tmp/selshot_390x844.png').convert('RGB')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
W = a.width + b.width + 60; H = b.height + 70; s = Image.new('RGB', (W, H), (236, 234, 240)); d = ImageDraw.Draw(s)
s.paste(a, (20, 60 + (b.height - a.height) // 2)); s.paste(b, (a.width + 40, 60))
d.text((20, 14), 'Racer select - phone landscape 844x390', fill=(30, 30, 40), font=F); d.text((a.width + 40, 14), 'portrait 390x844', fill=(30, 30, 40), font=F)
s.save('${OUT}', quality=88)`]);
  console.log('wrote', OUT);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
