// Round 51: the results screen with the hero's podium moment, on phones: 844x390 (landscape), 390x844 and 360x780 (upright).
// 1) the 3D background: the world soft renderer (no WebGL) with the player's racer posed by RACER_ANIM (signature move) and the game's
//    results camera (game.html resultsCam: front three-quarter, framed left in landscape and high in portrait);
// 2) the DOM: headless Chrome with a stub THREE (as round 49), transparent page, the game's own results rows; measures table and buttons;
// 3) composited by PIL into design/anim_results_r51.jpg.
// NODE_PATH=$(npm root -g) node design/r51_results.js [racer id] [out.jpg]
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const id = process.argv[2] || 'jawbreaker', OUT = process.argv[3] || path.join(__dirname, 'anim_results_r51.jpg'), TMP = '/tmp/r51res';
fs.mkdirSync(TMP, { recursive: true });
const SIZES = [[844, 390], [390, 844], [360, 780]];
if (!process.env.R51_DOM) {
  const R = require('./softrender2.js'), THREE = require('./mini3.js').THREE, RA = require('../racers.js'), AN = RA.RACER_ANIM;
  const tr = R.track, i = Math.round(14 / tr.step) % R.N, p = R.S[i], gy = tr.groundAt(i, 0, p.s);
  const racer = RA.buildRacer(id, THREE), body = new THREE.Group(), root = new THREE.Group(); body.add(racer); root.add(body); root.position.set(p.x, gy, p.z); root.rotation.set(0, -p.a, 0); R.scene.add(root);
  const A = AN.create(racer), k = { speed: 0, mode: 'grip', steer: 0, jump: false, air: 0, vy: 0, y: 0, ground: 0, boostT: 0, spinT: 0 };
  const keys = (RA.RACER_POSES[id] || RA.RACER_POSES.default).sig.keys, f0 = Math.round(keys[1][0] * 60) + 4;
  for (let f = 0; f < f0; f++) AN.step(A, k, 1 / 60, { phase: 'results', results: 1 }); AN.apply(A, racer); const K = A.K;
  body.position.set(0, K.y, K.z); body.rotation.set(K.roll, K.yaw, K.pitch); body.scale.set(K.sx, K.sy, K.sz); R.animate(0);
  for (const [W, H] of SIZES) { const h = p.a, c = Math.cos(h), s = Math.sin(h), sc = racer.scale.x, x = p.x, y = gy, z = p.z;
    const asp = W / H, L = asp >= 1, Fw = L ? 5.4 : 8.0, Sd = L ? 3.2 : 4.7, Up = L ? 1.75 : 2.6, fov = L ? 34 : 44;   // as game.html resultsCam
    const ex = x + (c * Fw - s * Sd) * sc, ez = z + (s * Fw + c * Sd) * sc, ey = y + Up * sc; let tx = x, ty = y + 0.95 * sc, tz = z; const fx = tx - ex, fy = ty - ey, fz = tz - ez, dist = Math.hypot(fx, fy, fz), rl = Math.hypot(fz, fx), rx = -fz / rl, rz = fx / rl, tn = Math.tan(fov * Math.PI / 360);
    if (L) { tx += rx * dist * tn * asp * 0.5; tz += rz * dist * tn * asp * 0.5; } else ty -= dist * tn * 0.55;
    const buf = R.render({ ex, ey, ez, tx, ty, tz, fov }, W, H, {}); fs.writeFileSync(`${TMP}/bg_${W}x${H}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf])); }
  console.log('backgrounds done'); execFileSync(process.execPath, [__filename, id, OUT], { env: Object.assign({}, process.env, { R51_DOM: '1' }), stdio: 'inherit' }); process.exit(0);
}
const { chromium } = require('playwright');
const HTML = path.join(__dirname, '..', 'dist', 'index.html');
const STUB = `(function(){function deep(n){const f=function(){};return new Proxy(f,{get(t,p){if(p===Symbol.toPrimitive)return()=>1;if(p==='toString')return()=>n;if(p==='then')return undefined;if(p==='length')return 4;if(!(p in t))t[p]=deep(n+'.'+String(p));return t[p];},set(t,p,v){try{t[p]=v}catch(e){}return true;},apply(){return deep(n+'()');},construct(){return deep('new '+n);}});}window.THREE=deep('THREE');})();`;
const html = fs.readFileSync(HTML, 'utf8');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const errs = [], rows = [];
  for (const [w, h] of SIZES) {
    const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }); pg.on('pageerror', e => errs.push(e.message));
    await pg.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'text/javascript', body: STUB }); if (u.startsWith('http://game.local/')) return r.fulfill({ contentType: 'text/html', body: html }); return r.abort(); });
    await pg.goto('http://game.local/index.html'); await pg.waitForTimeout(400);
    const m = await pg.evaluate(() => { document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent'; const G = window.__game, tb = G.el('resTable'); G.state.phase = 'results'; G.state.place = 1;
      for (const id of ['title', 'pause', 'select']) G.el(id).style.display = 'none'; for (const id of ['lap', 'time', 'speed', 'coins', 'mini', 'islots']) { const e = G.el(id); if (e) e.style.display = 'none'; }
      G.el('rank').style.display = 'block'; G.el('rank').textContent = '1st'; G.el('rank').style.color = '#ffd23a';
      G.el('resTitle').textContent = '1st PLACE'; G.el('resTitle').style.color = '#ffd23a';
      const names = ['Jawbreaker', 'Major Ridge', 'Clutch', 'Sarge Noggin', 'Agent Talon', 'Bulwark', 'Master Reed', 'Tri-Horn Tex'];
      tb.innerHTML = G.resRows(names.map((n, i) => ({ name: n, me: i === 0, t: 131.284 + i * 0.913 })), [44.512, 43.398, 43.374], 43.21); G.el('results').style.display = 'flex';
      const R = e => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
      const cells = [...tb.querySelectorAll('td')].map(R), box = R(G.el('resBox'));
      return { vw: innerWidth, vh: innerHeight, box, table: R(tb), fits: Math.min(...cells.map(c => c.l)) >= 0 && Math.max(...cells.map(c => c.r)) <= innerWidth && Math.min(...cells.map(c => c.t)) >= 0 && Math.max(...cells.map(c => c.b)) <= innerHeight,
        fontPx: parseFloat(getComputedStyle(tb).fontSize), title: R(G.el('resTitle')), buttons: ['again', 'change2'].map(id => { const r = R(G.el(id)); return { id, ...r, tappable: r.w >= 44 && r.h >= 44 && r.t >= 0 && r.b <= innerHeight && r.l >= 0 && r.r <= innerWidth }; }) }; });
    await pg.waitForTimeout(150); const f = `${TMP}/dom_${w}x${h}.png`; await pg.screenshot({ path: f, omitBackground: true }); rows.push({ size: `${w}x${h}`, ...m }); console.log(JSON.stringify({ size: `${w}x${h}`, ...m })); await pg.close(); }
  await b.close(); console.log('page errors:', errs.length ? errs.join(' | ') : 'none');
  fs.writeFileSync(`${TMP}/measures.json`, JSON.stringify(rows));
  execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw, ImageFont
import json
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 16)
M = json.load(open('${TMP}/measures.json')); ims = []
for m in M:
    w, h = map(int, m['size'].split('x')); bg = Image.open('${TMP}/bg_%dx%d.ppm' % (w, h)).convert('RGBA'); dom = Image.open('${TMP}/dom_%dx%d.png' % (w, h)).convert('RGBA')
    ims.append((m, Image.alpha_composite(bg, dom).convert('RGB')))
W = sum(i.size[0] for _, i in ims) + 20 * (len(ims) + 1); H = max(i.size[1] for _, i in ims) + 90
S = Image.new('RGB', (W, H), (26, 16, 48)); g = ImageDraw.Draw(S); g.text((20, 10), 'Turbo Loop round 51: results with the podium moment (${id}, signature move). 3D: soft render; page: headless Chrome. Real CSS, system font (no web fonts here).', fill=(255, 210, 58), font=F); x = 20
for m, im in ims:
    S.paste(im, (x, 40)); b = m['buttons']; g.text((x, 46 + im.size[1]), '%s  table fits: %s  text %dpx' % (m['size'], 'yes' if m['fits'] else 'NO', m['fontPx']), fill=(255, 255, 255), font=F); g.text((x, 66 + im.size[1]), 'buttons %dx%d / %dx%d %s' % (b[0]['w'], b[0]['h'], b[1]['w'], b[1]['h'], 'tappable' if all(q['tappable'] for q in b) else 'NOT TAPPABLE'), fill=(255, 255, 255), font=F); x += im.size[0] + 20
S.save('${OUT}', quality=88); print('${OUT}', S.size)
`], { stdio: 'inherit' });
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
