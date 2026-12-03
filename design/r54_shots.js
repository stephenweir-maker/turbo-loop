// Round 54: prehistoric Knockout Cove on the REAL engine (the built page in headless Chrome, three.js r128, software WebGL) with a
// frozen clock (as design/r53_shots.js): requestAnimationFrame is held and each step runs exactly one 1/60 s frame, so every view is
// staged and repeatable, and the same view can be taken from the round 53 build (GAME=<before html>) for before / after.
// The player runs in demo mode (the planner bot drives), is put at a lap distance and driven for 50 frames so the chase camera has
// settled, then one frame is drawn and saved.
//   node design/r54_shots.js views [outdir]     fixed chase views (844x390)                          -> v_<name>.png + views.json
//   node design/r54_shots.js cost [outdir]      renderer.info per chase view, one every 25 m, by zone -> cost.json
//   node design/r54_shots.js clip [outdir]      15 s of the demo lap from the line through the piazza at 30 fps (640x360) -> clip/f0000.png ...
//   node design/r54_shots.js lap [outdir]       one demo lap (planner bot), a chase frame every 1.5 s (640x360)  -> lap/l00.png ... + lap.json
// GAME=<file> uses another built page. Prints a JSON report; exit code 1 on any page or console error.
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), V = process.env.THREE_DIR || '/home/claude/vendor/three128', MODE = process.argv[2] || 'views', OUT = process.argv[3] || '/tmp/r54/shots';
const GAME = process.env.GAME || path.join(ROOT, 'dist/index.html');
const INIT = `(() => { let T = 1000; window.__rafq = []; window.requestAnimationFrame = f => { window.__rafq.push(f); return 1; }; performance.now = () => T;
  Math.random = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); // the same particles, item rolls and wobbles in every run
  window.__step = n => { for (let i = 0; i < (n || 1); i++) { T += 1000 / 60; const q = window.__rafq; window.__rafq = []; for (const f of q) f(T); } return T; };
  window.__skip = n => { const G = window.__game, R = G.renderer; const r0 = R.render; R.render = () => {}; try { window.__step(n); } finally { R.render = r0; } };
  window.__tp = (k, s, lat, v) => { const G = window.__game, tr = G.track, i = ((Math.round(s / tr.step) % tr.N) + tr.N) % tr.N, p = tr.S[i]; Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, y: tr.groundAt ? tr.groundAt(i, lat, p.s) : (p.h || 0), heading: p.a, travel: p.a, idx: i, prevS: p.s, lat, speed: v, mode: 'grip', beta: 0, betaVel: 0, respawnT: 0, jump: false, air: 0, vy: 0, spinT: 0, omega: 0, steer: 0, glide: false }); if (k === G.kart) k.safeS = p.s; return p.s; };
  window.__stage = (s, lat, v, riv) => { const G = window.__game; window.__tp(G.kart, s, lat || 0, v == null ? 45 : v); G.rivals.forEach((r, n) => { window.__tp(r.k, s - 170 - n * 9, n % 2 ? 2 : -2, 30); r.k.lap = G.kart.lap; });
    for (const [n, d, l, sp] of riv || []) window.__tp(G.rivals[n].k, s + d, l, sp == null ? 42 : sp);
    const I = G.items; if (I) { I.proj.length = 0; I.traps.length = 0; I.fx.length = 0; } };
})();`;
const errs = [];
async function open(b, w, h, hash) { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  p.on('pageerror', e => errs.push('PAGEERROR ' + String(e.message).slice(0, 300))); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  await p.route('**/*', r => { const u = r.request().url();
    if (/three(\.min)?\.js/.test(u) && /cdnjs|jsdelivr|unpkg/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(V, 'build/three.min.js')) });
    if (/GLTFLoader\.js/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(V, 'examples/js/loaders/GLTFLoader.js')) });
    if (/^https?:/.test(u)) return r.fulfill({ status: 204, body: '' }); return r.continue(); });
  await p.addInitScript(INIT); await p.goto('file://' + GAME + (hash || '')); await p.waitForTimeout(1500);
  p.step = n => p.evaluate(k => window.__step(k), n || 1); p.skip = n => p.evaluate(k => window.__skip(k), n || 1);
  p.shot = async (name) => { const f = path.join(OUT, name + '.png'); await p.screenshot({ path: f }); return f; };
  return p; }
// [name, label, s (where the view is taken), lat, rivals ahead [[index, metres ahead, lat]], free camera {eye:[x,y,z], at:[x,y,z], fov}]
const VIEWS = [
  ['start_arch', 'Start: the grid, the fossil arch and the ring-walk gantry', -42, 0, [[0, 14, -3], [1, 22, 3]]],
  ['start_straight', 'Start straight: town, crowd and the volcano', 70, 2, [[2, 16, -2]]],
  ['town', 'Old town street after turn 1', 300, 0, []],
  ['piazza_ring', 'Piazza: the boxing ring', 432, -5, [[3, 18, -3]]],
  ['hill_town', 'Hill town, between the hairpins', 1105, 0, []],
  ['hilltop_volcano', 'Hill top: the volcano over the town', 1235, 1, []],
  ['clifftop', 'Clifftop: the lighthouse ahead, the sea on the right', 1540, 0, []],
  ['lighthouse', 'Lighthouse turn: the stone tower and its fire basket', 1712, -2, []],
  ['cave_entry', 'Champion\'s Cave entry', 2045, 3, []],
  ['cave_mid', 'Champion\'s Cave middle, ledge lane', 2090, 7, []],
  ['cave_low', 'Champion\'s Cave middle, low road (fossil skeleton on the left wall)', 2086, -6, []],
  ['cave_exit', 'Champion\'s Cave, after the sea window', 2168, 0, []],
  ['beach', 'Beach boardwalk', 2470, 0, [[4, 20, 2]]],
  ['causeway', 'Causeway: the run to the line', 2800, 0, []],
  ['close_prints', 'Close-up: three-toed prints across the promenade (free camera)', 60, 0, [], { eye: [102, 8, -6], at: [122, 1.5, 1], fov: 55 }],
  ['close_crowd', 'Close-up: the crowd on the sea-side tiers (free camera)', 40, 0, [], { eye: [52, 4.2, 5], at: [66, 2.6, 15.5], fov: 55 }],
  ['wide_volcano', 'Wide: the harbour, the town and the volcano (free camera)', 60, 0, [], { eye: [-160, 70, 150], at: [700, 60, -250], fov: 50 }],
  ['wide_arch', 'The fossil arch from the grid, looking up (free camera)', -10, 0, [], { eye: [-62, 4.5, 3], at: [-10, 12.5, 0], fov: 62 }]];
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const rep = { mode: MODE, game: GAME };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  if (MODE === 'views') { const p = await open(b, 844, 390, '#demo'); await p.skip(30); const list = [];
    const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
    for (const [name, label, s, lat, riv, free] of VIEWS) { if (only && !only.includes(name)) continue;
      await p.evaluate(([s, lat, riv]) => { window.__stage(s - 36, lat, 44, riv.map(r => [r[0], r[1] + 36, r[2]])); }, [s, lat, riv]); await p.skip(49); await p.step(1);
      if (free) await p.evaluate(f => { const G = window.__game, c = G.camera.clone(); c.fov = f.fov; c.position.set(...f.eye); c.lookAt(...f.at); c.updateProjectionMatrix(); G.renderer.render(G.scene, c); }, free);
      await p.shot('v_' + name); const info = await p.evaluate(() => { const G = window.__game, i = G.renderer.info.render, k = G.kart; return { s: Math.round(G.track.S[k.idx].s), lat: +k.lat.toFixed(1), calls: i.calls, tris: i.triangles }; });
      list.push({ name, label, ...info }); }
    fs.writeFileSync(path.join(OUT, 'views.json'), JSON.stringify(list, null, 1)); rep.views = list; await p.close(); }
  if (MODE === 'cost') { const p = await open(b, 844, 390, '#demo'); await p.skip(30); const rows = [];
    const L = await p.evaluate(() => window.__game.track.L);
    for (let s = 0; s < L; s += 25) { await p.evaluate(s => { window.__stage(s - 30, 0, 44); }, s); await p.skip(40); await p.step(1);
      rows.push(await p.evaluate(() => { const G = window.__game, i = G.renderer.info.render, k = G.kart, s = G.track.S[k.idx].s; return { s: Math.round(s), zone: G.WORLD.zoneOf(s), calls: i.calls, tris: i.triangles }; })); }
    const byZone = {}; for (const r of rows) { const z = byZone[r.zone] || (byZone[r.zone] = { n: 0, calls: 0, tris: 0, maxCalls: 0, maxTris: 0 }); z.n++; z.calls += r.calls; z.tris += r.tris; z.maxCalls = Math.max(z.maxCalls, r.calls); z.maxTris = Math.max(z.maxTris, r.tris); }
    for (const z of Object.values(byZone)) { z.calls = +(z.calls / z.n).toFixed(1); z.tris = Math.round(z.tris / z.n); }
    rep.all = { n: rows.length, calls: +(rows.reduce((a, r) => a + r.calls, 0) / rows.length).toFixed(1), tris: Math.round(rows.reduce((a, r) => a + r.tris, 0) / rows.length), maxCalls: Math.max(...rows.map(r => r.calls)), maxTris: Math.max(...rows.map(r => r.tris)) };
    rep.zones = byZone; rep.memory = await p.evaluate(() => { const i = window.__game.renderer.info; return { geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs.length }; });
    fs.writeFileSync(path.join(OUT, 'cost.json'), JSON.stringify({ ...rep, rows }, null, 1)); await p.close(); }
  if (MODE === 'lap') { const dir = path.join(OUT, 'lap'); fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, f));
    const p = await open(b, 640, 360, '#demo'); const list = [];
    for (let n = 0; n < 31; n++) { if (n) await p.skip(89); await p.step(1); await p.screenshot({ path: path.join(dir, 'l' + String(n).padStart(2, '0') + '.png') });
      list.push(await p.evaluate(n => { const G = window.__game, k = G.kart, s = G.track.S[k.idx].s; return { n, t: +(n * 1.5).toFixed(1), s: Math.round(s), zone: G.WORLD.zoneOf(s), lap: G.state.lap }; }, n)); }
    fs.writeFileSync(path.join(OUT, 'lap.json'), JSON.stringify(list)); rep.lap = list.length; await p.close(); }
  if (MODE === 'clip') { const dir = path.join(OUT, 'clip'); fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, f));
    const p = await open(b, 640, 360, '#demo'); let n = 0; const secs = +(process.env.SECS || 15);
    for (let i = 0; i < secs * 30; i++) { await p.step(2); await p.screenshot({ path: path.join(dir, 'f' + String(n++).padStart(4, '0') + '.png') }); }
    rep.frames = n; rep.seconds = +(n / 30).toFixed(1); rep.endS = await p.evaluate(() => Math.round(window.__game.track.S[window.__game.kart.idx].s)); await p.close(); }
  rep.errors = errs.slice(0, 12); rep.nErrors = errs.length; console.log(JSON.stringify(rep, null, 1)); await b.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('R54 SHOTS FAILED', e); process.exit(2); });
