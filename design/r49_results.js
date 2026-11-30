// Round 49: the results screen on a phone, upright 390x844 and 360x780 and on its side 844x390, in headless Chrome with a stub THREE
// (no 3D; the DOM, CSS and the game's own results rows are real). Measures whether the table fits the width and the buttons' size.
// NODE_PATH=$(npm root -g) node design/r49_results.js <built index.html> <out-prefix>      (prints one JSON line per size)
const { chromium } = require('playwright'); const fs = require('fs');
const HTML = process.argv[2] || __dirname + '/../dist/index.html', OUT = process.argv[3] || '/tmp/r49res';
const STUB = `(function(){function deep(n){const f=function(){};return new Proxy(f,{get(t,p){if(p===Symbol.toPrimitive)return()=>1;if(p==='toString')return()=>n;if(p==='then')return undefined;if(p==='length')return 4;if(!(p in t))t[p]=deep(n+'.'+String(p));return t[p];},set(t,p,v){t[p]=v;return true},apply(){return deep(n+'()')},construct(){return deep('new '+n)}});}window.THREE=deep('THREE');})();`;
const html = fs.readFileSync(HTML, 'utf8');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const errs = [];
  for (const [w, h] of [[390, 844], [360, 780], [844, 390]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'text/javascript', body: STUB });
      if (u.startsWith('http://game.local/')) return r.fulfill({ contentType: 'text/html', body: html }); return r.abort(); });
    await p.goto('http://game.local/index.html'); await p.waitForTimeout(400);
    const m = await p.evaluate(() => { document.body.style.background = '#6a5a9a'; const G = window.__game, tb = G.el('resTable'); G.state.phase = 'results';
      for (const id of ['title', 'pause', 'select']) G.el(id).style.display = 'none';
      G.el('resTitle').textContent = '1st PLACE'; G.el('resTitle').style.color = '#ffd23a';
      const names = ['Haymaker', 'Major Moss', 'Nova', 'Sarge Dunkley', 'Agent Fennec', 'Bristle', 'Master Thistle', 'Dusty'], ORD = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
      const order = names.map((n, i) => ({ name: n, me: i === 0, t: 131.284 + i * 0.913 })), lt = [44.512, 43.398, 43.374], f = t => Math.floor(t / 60) + ':' + ((t % 60) < 10 ? '0' : '') + (t % 60).toFixed(3);
      tb.innerHTML = G.resRows ? G.resRows(order, lt, 43.21) // the game's own rows (round 49)
        : order.map((o, i) => `<tr${o.me ? ' style="color:#ffd23a"' : ''}><td>${ORD(i + 1)}</td><td>${o.name}</td><td>${f(o.t)}</td></tr>`).join('') + lt.map((t, i) => `<tr><td>Lap ${i + 1}</td><td></td><td>${f(t)}</td></tr>`).join('') + `<tr><td>Best lap ever</td><td></td><td>${f(43.21)}</td></tr>`; // the round-48 rows, as finish() built them
      G.el('results').style.display = 'flex';
      const R = e => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
      const cells = [...tb.querySelectorAll('td')].map(R), right = Math.max(...cells.map(c => c.r)), left = Math.min(...cells.map(c => c.l));
      return { vw: innerWidth, vh: innerHeight, table: R(tb), cellsLeft: left, cellsRight: right, fitsWidth: left >= 0 && right <= innerWidth, fontPx: parseFloat(getComputedStyle(tb).fontSize),
        buttons: ['again', 'change2'].map(id => { const r = R(G.el(id)); return { id, ...r, onScreen: r.t >= 0 && r.b <= innerHeight && r.l >= 0 && r.r <= innerWidth }; }), title: R(G.el('resTitle')) }; });
    await p.waitForTimeout(150); const f = `${OUT}_${w}x${h}.png`; await p.screenshot({ path: f }); console.log(JSON.stringify({ size: `${w}x${h}`, file: f, ...m })); await p.close(); }
  await b.close(); console.log('page errors:', errs.length ? errs.join(' | ') : 'none');
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
