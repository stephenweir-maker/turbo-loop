// ROUND 50 TOOL, kept for the record (it stages round 50's callouts on a stub three.js). The dinosaur items' HUD shots are taken on
// the real engine by `node design/r53_shots.js hud` (round 53).
// Round 50: the item HUD on a phone (two slots top-left, the ITEM button, a callout at the top), landscape 844x390 and portrait
// 390x844. The real built page in headless Chrome with a stub three.js (the DOM, CSS, icons and HUD logic are the real ones); a
// soft-rendered chase frame (design/r50_items.js race) stands in for the 3D view behind the HUD. Also measures the touch buttons.
//   NODE_PATH=$(npm root -g) node design/r50_hudshot.js [background.png]   -> /tmp/r50_hud_*.png, /tmp/r50_hud.json
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = `(function(){function deep(n){const f=function(){};return new Proxy(f,{get(t,p){if(p===Symbol.toPrimitive)return()=>1;if(p==='toString')return()=>n;if(p==='then')return undefined;if(p==='length')return 4;if(!(p in t))t[p]=deep(n+'.'+String(p));return t[p];},set(t,p,v){t[p]=v;return true},apply(){return deep(n+'()')},construct(){return deep('new '+n)}});}window.THREE=deep('THREE');})();`;
const html = fs.readFileSync(__dirname + '/../dist/index.html', 'utf8'), bg = process.argv[2] || '/tmp/r50_bg.png';
const bgURL = fs.existsSync(bg) ? 'data:image/png;base64,' + fs.readFileSync(bg).toString('base64') : null;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const errs = [], out = {};
  for (const [w, h, variants] of [[844, 390, ['ready', 'roll']], [390, 844, ['ready']]]) for (const v of variants) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'text/javascript', body: STUB });
      if (u.startsWith('http://game.local/')) return r.fulfill({ contentType: 'text/html', body: html }); return r.abort(); });
    await p.goto('http://game.local/index.html'); await p.waitForTimeout(300);
    await p.evaluate(u => { document.body.style.background = u ? `#5a4a8a url(${u}) center / cover no-repeat` : '#6a5a9a'; window.__game.startRace(); document.getElementById('touch').style.display = 'block'; }, bgURL);
    await p.waitForTimeout(6300); // the countdown runs in real time (GO! and the course name have gone)
    await p.evaluate(v => { const G = window.__game, I = G.ITEMS, S = G.items; S.ks[0].slots = [null, null];
      if (v === 'ready') { I.give(S, 0, 'glove'); I.give(S, 0, 'donut'); G.call('Knuckle sandwich!', '#ffc21f', 9, 1); }
      else { I.give(S, 0, 'nitro3'); I.give(S, 0, 'gong', 1.1); G.call('GLOVE INCOMING!', '#ff6a6a', 9, 1); } }, v);
    await p.waitForTimeout(v === 'roll' ? 330 : 200);
    const f = `/tmp/r50_hud_${w}x${h}_${v}.png`; await p.screenshot({ path: f });
    out[`${w}x${h}_${v}`] = await p.evaluate(() => { const r = id => { const q = document.getElementById(id).getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]; };
      return { item: r('bItem'), drift: r('bDrift'), brake: r('bBrake'), slots: r('islots'), slot1: r('isl1'), slot2: r('isl2'), rank: r('rank'), lap: r('lap'), mini: r('mini'), call: document.getElementById('call').textContent }; });
    await p.close(); }
  await b.close(); fs.writeFileSync('/tmp/r50_hud.json', JSON.stringify(out, null, 1)); console.log('page errors:', errs.length ? [...new Set(errs)].join(' | ') : 'none'); console.log(JSON.stringify(out));
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
