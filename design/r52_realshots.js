// Round 52: real-engine screenshots of the dinosaur cast (the built game in headless Chrome with three.js r128, software WebGL, as
// design/realgl.js). node design/r52_realshots.js [outdir]
//   chase_<id>.png   each racer as the player on the grid in the countdown (the game's own chase camera, 844x390), rivals ahead
//   race_<n>.png     #demo race frames            select_<id>.png / select_portrait.png   the racer select (844x390, 390x844)
//   title.png        the title screen (no debug overlay)        results.png   the results with the podium moment
// Prints a JSON report (errors, draw calls of the rivals' merged models); exit code 1 on any page or console error.
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), V = process.env.THREE_DIR || '/home/claude/vendor/three128', OUT = process.argv[2] || '/tmp/r52real';
const IDS = ['jawbreaker', 'ridge', 'clutch', 'noggin', 'talon', 'bulwark', 'reed', 'tex'];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const errs = [], rep = {};
  const open = async (w, h, hash) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    p.on('pageerror', e => errs.push('PAGEERROR ' + String(e.message).slice(0, 300))); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
    await p.route('**/*', r => { const u = r.request().url();
      if (/three(\.min)?\.js/.test(u) && /cdnjs|jsdelivr|unpkg/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(V, 'build/three.min.js')) });
      if (/GLTFLoader\.js/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(V, 'examples/js/loaders/GLTFLoader.js')) });
      if (/^https?:/.test(u)) return r.fulfill({ status: 204, body: '' }); return r.continue(); });
    await p.goto('file://' + path.join(ROOT, 'dist/index.html') + (hash || '')); await p.waitForTimeout(2200); return p; };
  // ---- title, then every racer as the player on the grid (countdown: the chase camera behind the player, the rivals ahead)
  { const p = await open(844, 390, ''); await p.screenshot({ path: path.join(OUT, 'title.png') }); rep.titleDbg = await p.evaluate(() => getComputedStyle(document.getElementById('dbg')).display);
    for (const id of IDS) { await p.evaluate(i => { const G = window.__game; G.setPlayerRacer(i); G.startRace(); }, id); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(OUT, `chase_${id}.png`) });
      if (id === 'jawbreaker') rep.rivals = await p.evaluate(() => window.__game.rivals.map(r => { let meshes = 0, skinned = 0, tris = 0; r.model.traverse(o => { if (o.isMesh) { meshes++; if (o.isSkinnedMesh) skinned++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return { id: r.id, meshes, skinned, tris: Math.round(tris), bones: r.model.userData.skin ? r.model.userData.skin.bones : 0 }; }));
      if (id === 'clutch') rep.afterSwap = await p.evaluate(() => ({ player: window.__game.playerId, rivals: window.__game.rivals.map(r => r.id).join(), phase: window.__game.state.phase })); }
    // a few seconds into a race as Tex (the last pick): the player's own racer from behind at speed
    await p.waitForTimeout(6000); await p.screenshot({ path: path.join(OUT, 'race_tex.png') });
    // results with the podium moment (the player is put on the line on lap 3)
    await p.evaluate(() => { const G = window.__game, k = G.kart, tr = G.track, L = tr.L, i0 = Math.round((L - 10) / tr.step) % tr.N, q = tr.S[i0]; Object.assign(k, { x: q.x, z: q.z, heading: q.a, travel: q.a, speed: 50, idx: i0, prevS: q.s, lap: 2, halfway: true, mode: 'grip', lapTimes: [44, 45] }); });
    await p.waitForTimeout(5000); rep.results = await p.evaluate(() => ({ phase: window.__game.state.phase, title: document.getElementById('resTitle').textContent })); await p.screenshot({ path: path.join(OUT, 'results.png') }); await p.close(); }
  // ---- the racer select, landscape and upright phone
  { const p = await open(844, 390, '');
    for (const id of ['jawbreaker', 'bulwark', 'reed']) { await p.evaluate(i => { const G = window.__game; G.select.show('title'); G.select.pick(G.select.state.list.indexOf(i)); }, id); await p.waitForTimeout(2600); await p.screenshot({ path: path.join(OUT, `select_${id}.png`) }); }
    rep.select = await p.evaluate(() => ({ open: window.__game.select.state.open, go: document.getElementById('selGo').textContent, cards: document.querySelectorAll('#selGrid .card').length, dbg: getComputedStyle(document.getElementById('dbg')).display })); await p.close();
    const q = await open(390, 844, ''); await q.evaluate(() => { const G = window.__game; G.select.show('title'); G.select.pick(7); }); await q.waitForTimeout(2600); await q.screenshot({ path: path.join(OUT, 'select_portrait.png') });
    rep.selectPortrait = await q.evaluate(() => { const c = [...document.querySelectorAll('#selGrid .card')].map(e => e.getBoundingClientRect()); return { minCardH: Math.round(Math.min(...c.map(r => r.height))), minCardW: Math.round(Math.min(...c.map(r => r.width))), go: Math.round(document.getElementById('selGo').getBoundingClientRect().height) }; }); await q.close(); }
  // ---- the demo race (rivals with skinned drivers, items) and the debug overlay staying off
  { const p = await open(844, 390, '#demo'); for (let i = 0; i < 4; i++) { await p.waitForTimeout(3500); await p.screenshot({ path: path.join(OUT, `race_${i}.png`) }); }
    rep.demo = await p.evaluate(() => { const G = window.__game; return { phase: G.state.phase, speed: +G.kart.speed.toFixed(1), rivalsMoving: G.rivals.filter(q => q.k.speed > 5).length, dbg: getComputedStyle(document.getElementById('dbg')).display }; }); await p.close(); }
  rep.errors = errs.slice(0, 12); rep.nErrors = errs.length; console.log(JSON.stringify(rep, null, 1)); await b.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('R52 REALSHOTS FAILED', e); process.exit(2); });
