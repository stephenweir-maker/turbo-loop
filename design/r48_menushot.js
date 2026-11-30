// Round 48: layout check of the player-visible name (title screen, countdown HUD with the course name, results) on a phone,
// landscape 844x390 and portrait 390x844. The page is the real built game in headless Chrome with a stub THREE (no 3D: the DOM, CSS
// and HUD logic are the real ones). NODE_PATH=$(npm root -g) node design/r48_menushot.js <out.jpg>
const { chromium } = require('playwright'); const fs = require('fs'); const { execFileSync } = require('child_process');
const OUT = process.argv[2] || '/tmp/r48_menus.jpg';
const STUB = `(function(){function deep(n){const f=function(){};return new Proxy(f,{get(t,p){if(p===Symbol.toPrimitive)return()=>1;if(p==='toString')return()=>n;if(p==='then')return undefined;if(p==='length')return 4;if(!(p in t))t[p]=deep(n+'.'+String(p));return t[p];},set(t,p,v){t[p]=v;return true},apply(){return deep(n+'()')},construct(){return deep('new '+n)}});}window.THREE=deep('THREE');})();`;
const html = fs.readFileSync(__dirname + '/../dist/index.html', 'utf8');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const files = [], errs = [];
  for (const [w, h] of [[844, 390], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'text/javascript', body: STUB });
      if (u.startsWith('http://game.local/')) return r.fulfill({ contentType: 'text/html', body: html }); return r.abort(); });
    await p.goto('http://game.local/index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { document.body.style.background = '#6a5a9a'; }); // the 3D scene is stubbed: a dusk colour behind the HUD
    const t = `/tmp/r48m_title_${w}.png`; await p.screenshot({ path: t });
    await p.evaluate(() => window.__game.startRace()); await p.waitForTimeout(1300);
    const c = `/tmp/r48m_count_${w}.png`; await p.screenshot({ path: c });
    await p.evaluate(() => { const G = window.__game, tb = G.el('resTable'); G.state.phase = 'results'; G.el('resTitle').textContent = '1st PLACE';
      tb.innerHTML = ['Haymaker', 'Major Moss', 'Nova', 'Sarge Dunkley', 'Agent Fennec', 'Bristle', 'Master Thistle', 'Dusty'].map((n, i) => `<tr><td>${i + 1}</td><td>${n}</td><td>2:1${i}.345</td></tr>`).join('') + [1, 2, 3].map(i => `<tr><td>Lap ${i}</td><td></td><td>0:44.123</td></tr>`).join('') + '<tr><td>Best lap ever</td><td></td><td>0:43.210</td></tr>';
      G.el('results').style.display = 'flex'; });
    await p.waitForTimeout(200); const r = `/tmp/r48m_res_${w}.png`; await p.screenshot({ path: r }); files.push([t, c, r]); await p.close(); }
  await b.close(); console.log('page errors:', errs.length ? errs.join(' | ') : 'none');
  execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
L = [Image.open(f).convert('RGB') for f in ${JSON.stringify(files[0])}]; P = [Image.open(f).convert('RGB') for f in ${JSON.stringify(files[1])}]
W = 844 * 3 + 40; H = 30 + 390 + 30 + 844 + 10; s = Image.new('RGB', (W, H), (236, 234, 240)); d = ImageDraw.Draw(s)
for k, (im, lab) in enumerate(zip(L, ['title', 'countdown (course name under the count)', 'results'])): s.paste(im, (10 + k * 854, 30)); d.text((10 + k * 854, 6), 'landscape 844x390: ' + lab, fill=(30, 30, 40), font=F)
for k, im in enumerate(P): s.paste(im, (10 + k * 410, 30 + 390 + 30)); d.text((10 + k * 410, 30 + 390 + 6), 'portrait 390x844', fill=(30, 30, 40), font=F)
s.save('${OUT}', quality=88)`]);
  console.log('wrote', OUT);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
