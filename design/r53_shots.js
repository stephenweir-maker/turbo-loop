// Round 53: the dinosaur items in the REAL game (the built page in headless Chrome, three.js r128, software WebGL) with a frozen
// clock: requestAnimationFrame is held, each step runs exactly one 1/60 s frame (one sim tick + one render), so every shot is staged
// and repeatable. The items are given, used and placed through the game's own item state (window.__game.items, ITEMS.give, the ITEM
// button flag), so what is drawn is what the game draws.
//   node design/r53_shots.js action [outdir]    each item in action from the chase camera (844x390)        -> a_<name>.png
//   node design/r53_shots.js hud [outdir]       the HUD: two slots, ITEM button, callout (844x390, 390x844, 360x780) -> hud_<size>.png
//   node design/r53_shots.js results [outdir]   the results screen at 844x390, 390x844, 360x780, HUD hidden -> res_<size>.png (+ before: GAME=<html>)
//   node design/r53_shots.js clip [outdir]      frames (30 fps) of a few items in action                    -> clip/f0000.png ...
//   node design/r53_shots.js calls [outdir]     item draw calls per frame over staged uses of every item (renderer.info)
// GAME=<file> uses another built page (before / after). Prints a JSON report; exit code 1 on any page or console error.
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), V = process.env.THREE_DIR || '/home/claude/vendor/three128', MODE = process.argv[2] || 'action', OUT = process.argv[3] || '/tmp/r53/shots';
const GAME = process.env.GAME || path.join(ROOT, 'dist/index.html');
const INIT = `(() => { let T = 1000; window.__rafq = []; window.requestAnimationFrame = f => { window.__rafq.push(f); return 1; }; const p0 = performance.now.bind(performance); performance.now = () => T;
  window.__step = n => { for (let i = 0; i < (n || 1); i++) { T += 1000 / 60; const q = window.__rafq; window.__rafq = []; for (const f of q) f(T); } return T; };
  // fast-forward n frames without drawing (the sim, items and animation run; only the WebGL render is skipped)
  window.__skip = n => { const G = window.__game, R = G.renderer; if (!R) return window.__step(n); const r0 = R.render; R.render = () => {}; try { window.__step(n); } finally { R.render = r0; } };
  // put a kart at lap distance s (metres), lat metres from the centre line, at speed v, heading along the course
  window.__tp = (k, s, lat, v) => { const G = window.__game, tr = G.track, i = ((Math.round(s / tr.step) % tr.N) + tr.N) % tr.N, p = tr.S[i]; Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, y: tr.groundAt ? tr.groundAt(i, lat, p.s) : (p.h || 0), heading: p.a, travel: p.a, idx: i, prevS: p.s, lat, speed: v, mode: 'grip', beta: 0, betaVel: 0, respawnT: 0, jump: false, air: 0, vy: 0, spinT: 0, omega: 0, steer: 0 }); if (k === G.kart) k.safeS = p.s; return p.s; };
  // a clean stage: the player at s, rivals parked far behind (or where given: [[rival index, metres ahead, lat, speed]]), nothing in play
  window.__stage = (s, lat, v, riv) => { const G = window.__game, I = G.items; window.__tp(G.kart, s, lat || 0, v == null ? 55 : v); G.rivals.forEach((r, n) => { window.__tp(r.k, s - 160 - n * 9, n % 2 ? 2 : -2, 30); r.k.lap = G.kart.lap; });
    for (const [n, d, l, sp] of riv || []) { window.__tp(G.rivals[n].k, s + d, l, sp == null ? 50 : sp); }
    I.proj.length = 0; I.traps.length = 0; I.fx.length = 0; for (const ks of I.ks) { ks.slots = [null, null]; ks.held = false; ks.inv = 0; ks.ghost = 0; ks.armor = 0; } for (const b of I.boxes) b.t = 0; G.lines.gap = 60; G.lines.pend = null; G.call('', '#fff', 0.01, 9); };
  window.__use = (id) => { const G = window.__game; G.items.ks[0].slots = [null, null]; G.ITEMS.give(G.items, 0, id); G.touchState.itemTap = true; };
})();`;
const errs = [];
async function open(b, w, h, hash, touch) { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: !!touch, isMobile: !!touch });
  p.on('pageerror', e => errs.push('PAGEERROR ' + String(e.message).slice(0, 300))); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  await p.route('**/*', r => { const u = r.request().url();
    if (/three(\.min)?\.js/.test(u) && /cdnjs|jsdelivr|unpkg/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(V, 'build/three.min.js')) });
    if (/GLTFLoader\.js/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(V, 'examples/js/loaders/GLTFLoader.js')) });
    if (/^https?:/.test(u)) return r.fulfill({ status: 204, body: '' }); return r.continue(); });
  await p.addInitScript(INIT); await p.goto('file://' + GAME + (hash || '')); await p.waitForTimeout(1200);
  p.step = n => p.evaluate(k => window.__step(k), n || 1); p.skip = n => p.evaluate(k => window.__skip(k), n || 1);
  // start a race and run the countdown off screen; the player holds the gas (the ArrowUp key)
  p.race = async (racer) => { await p.evaluate(id => { const G = window.__game; if (id) G.setPlayerRacer(id); G.startRace(); }, racer || null); await p.skip(200); await p.keyboard.down('ArrowUp'); await p.skip(200); if (touch) await p.evaluate(() => { document.getElementById('touch').style.display = 'block'; }); };
  p.shot = async (name) => { const f = path.join(OUT, name + '.png'); await p.screenshot({ path: f }); return f; };
  return p; }
const STRAIGHT = 2470; // the boardwalk just past the last egg row (s 2455): straight to about s 2600
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const rep = { mode: MODE };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  if (MODE === 'action' || MODE === 'calls') {
    const p = await open(b, 844, 390, ''); await p.race(); const calls = {}, S0 = +(process.env.S0 || STRAIGHT);
    const dc = async (name) => { calls[name] = Math.max(calls[name] || 0, await p.evaluate(() => window.__game.itemDrawCalls())); };
    // a scene: stage it, let two frames pass (the old callout clears), use the item, then shots at given frames: [frame, tag, focus]
    // focus = what the 2x inset in the sheet is centred on (its screen position is saved to focus.json)
    const focus = {};
    const scene = async (name, stage, use, shots) => { await p.evaluate(stage, S0); await p.skip(2); if (use) await p.evaluate(use, S0); let f = 0;
      for (const [at, tag, fk] of shots) { if (MODE === 'calls') { for (; f < at; f++) { await p.skip(1); await dc(name); } continue; } if (at - f > 1) await p.skip(at - f - 1); await p.step(1); f = at; const key = 'a_' + name + (tag ? '_' + tag : ''); await p.shot(key); await dc(name);
        focus[key] = await p.evaluate(k => { const G = window.__game, I = G.items, K = G.kart, R0 = G.rivals[0].k; let w = null;
          if (k === 'proj' && I.proj[0]) w = [I.proj[0].x, I.proj[0].y + 0.4, I.proj[0].z]; else if (k === 'trap' && I.traps[0]) w = [I.traps[0].x, I.traps[0].y + 0.4, I.traps[0].z]; else if (k === 'rival') w = [R0.x, R0.y + 1.2, R0.z]; else if (k === 'rivalup') w = [R0.x, R0.y + 3.2, R0.z];
          else if (k === 'kartup') w = [K.x, K.y + 3.2, K.z]; else if (k === 'carrier' && I.fx[0]) { const u = I.fx[0].t / I.fx[0].dur; w = [K.x + Math.cos(K.heading) * (2 + 60 * u), K.y + 7.5 + 3 * u, K.z + Math.sin(K.heading) * (2 + 60 * u)]; } else if (k === 'box') { let bd = 1e9; for (const b of I.boxes) { const d = (b.x - K.x) ** 2 + (b.z - K.z) ** 2, ah = (b.x - K.x) * Math.cos(K.heading) + (b.z - K.z) * Math.sin(K.heading); if (ah > 2 && d < bd) { bd = d; w = [b.x, b.y, b.z]; } } } else if (k === 'kart' || !w) w = [K.x, K.y + 1.0, K.z];
          const v = new THREE.Vector3(w[0], w[1], w[2]).project(G.camera); return [Math.round((v.x + 1) / 2 * innerWidth), Math.round((1 - v.y) / 2 * innerHeight)]; }, fk || 'kart'); } };
    const none = null;
    await scene('eggs', s => { __stage(2455 - 44, 0, 50); }, none, [[2, 'row', 'box'], [26, 'near', 'box'], [47, 'crack', 'kart']]);
    await scene('ptero', s => { __stage(s, 0, 55, [[0, 24, 1.5, 52]]); }, s => { __use('glove'); }, [[5, 'fired', 'proj'], [18, 'flying', 'proj'], [36, 'bop', 'rival'], [44, 'flyoff', 'rival']]);
    await scene('ptero_warn', s => { __stage(s, 0, 55, [[0, -45, 0, 55]]); }, s => { const G = window.__game, I = G.items; I.ks[1].slots = [null, null]; G.ITEMS.give(I, 1, 'glove'); I.ks[1].ai.react = 0.01; }, [[36, 'incoming', 'kart']]);
    await scene('meteor', s => { __stage(s, 0, 55, [[0, 22, 1, 53]]); }, s => { const G = window.__game, I = G.items; I.ks[0].slots = [null, null]; G.ITEMS.give(I, 0, 'title'); G.touchState.itemTap = true; }, [[6, 'thrown', 'proj'], [30, 'hover', 'rivalup'], [56, 'drop', 'rival'], [63, 'slam', 'rival'], [72, 'dust', 'rival']]);
    await scene('nest', s => { __stage(s, 0, 55); }, s => { __use('supply'); }, [[20, 'carrier', 'carrier'], [42, 'drop', 'kartup'], [59, 'crack', 'kart']]);
    await scene('lava', s => { __stage(s, 0, 50); }, s => { __use('nitro'); }, [[8, 'can', 'kart'], [28, 'flames', 'kart']]);
    await scene('tar', s => { const G = window.__game, I = G.items, tr = G.track; __stage(s, 0, 50, [[0, 16, -2.5, 50]]); for (const [d, l] of [[30, 2.4], [44, -1.6], [62, 3]]) { const i = Math.round((s + d) / tr.step) % tr.N, q = tr.S[i]; I.traps.push({ kind: 'donut', uid: I.uid++, owner: 3, x: q.x + q.nx * l, y: tr.groundAt(i, l, q.s), z: q.z + q.nz * l, t: 5, spin: d }); } },
      s => { const G = window.__game, I = G.items; G.ITEMS.give(I, 1, 'donut'); I.ks[1].held = true; I.ks[1].btn = true; I.ks[1].ai.clearT = -9; __use('donut'); G.touchState.item = true; }, [[8, 'held', 'kart'], [16, 'road', 'trap']]);
    await p.evaluate(() => { window.__game.touchState.item = false; }); await p.skip(3);
    await scene('tar_hit', s => { const G = window.__game, I = G.items, tr = G.track; __stage(s, 0, 50, [[0, 14, 0, 50]]); const i = Math.round((s + 26) / tr.step) % tr.N, q = tr.S[i], l = G.rivals[0].k.lat; I.traps.push({ kind: 'donut', uid: I.uid++, owner: 3, x: q.x + q.nx * l, y: tr.groundAt(i, l, q.s), z: q.z + q.nz * l, t: 5, spin: 1 }); }, none, [[8, 'before', 'trap'], [20, 'splat', 'rival']]);
    await scene('camo', s => { __stage(s, 0, 50, [[0, 14, 2.4, 50]]); }, s => { const G = window.__game, I = G.items; G.ITEMS.give(I, 1, 'cloak'); I.ks[1].ai.react = 0.01; __use('cloak'); }, [[30, 'on', 'kart'], [70, 'leaves', 'rival']]);
    await scene('stampede', s => { __stage(s, 0, 50, [[0, 14, 0.4, 34]]); }, s => { __use('charge'); }, [[14, 'on', 'kart'], [36, 'run', 'kart'], [60, 'ram', 'rival']]);
    await scene('crest', s => { __stage(s, 0, 50, [[0, 8, 2.5, 50], [1, 6, -3, 50]]); }, s => { __use('gong'); }, [[5, 'call', 'kart'], [14, 'rings', 'kart'], [30, 'spun', 'rival']]);
    await scene('boulder', s => { __stage(s, 0, 50, [[0, 34, 0, 40]]); }, s => { __use('tumble'); window.__game.touchState.item = true; }, [[10, 'held', 'kart']]);
    await p.evaluate(() => { window.__game.touchState.item = false; });
    await scene('boulder2', s => { }, none, [[3, 'rolled', 'proj'], [14, 'rolling', 'proj'], [36, 'hit', 'rival']]);
    fs.writeFileSync(path.join(OUT, 'focus.json'), JSON.stringify(focus));
    rep.itemDrawCallsMax = calls; rep.maxOfAll = Math.max(...Object.values(calls)); rep.types = await p.evaluate(() => Object.keys(window.__game.IM).length);
    rep.render = await p.evaluate(() => { const i = window.__game.renderer.info; return { calls: i.render.calls, tris: i.render.triangles, geoms: i.memory.geometries, tex: i.memory.textures }; });
    await p.close(); }
  if (MODE === 'hud') { rep.hud = {};
    for (const [w, h] of [[844, 390], [390, 844], [360, 780]]) { const p = await open(b, w, h, '', true); await p.race();
      await p.evaluate(s => { const G = window.__game, I = G.items; __stage(2455 - 44, 0, 50); G.ITEMS.give(I, 0, 'glove'); G.ITEMS.give(I, 0, 'donut'); }, STRAIGHT); await p.skip(14); await p.step(2);
      await p.evaluate(() => { const G = window.__game; G.call(G.ITEMS.INFO.nitro.line, '#ffc21f', 9, 3); }); await p.step(2); await p.shot(`hud_${w}x${h}`);
      rep.hud[`${w}x${h}`] = await p.evaluate(() => { const r = id => { const q = document.getElementById(id).getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]; }, c = document.getElementById('call'), rg = document.createRange(); rg.selectNodeContents(c); const cr = rg.getBoundingClientRect();
        return { item: r('bItem'), drift: r('bDrift'), brake: r('bBrake'), slot1: r('isl1'), slot2: r('isl2'), rank: r('rank'), pause: r('pauseBtn'), mini: r('mini'), call: c.textContent, callText: [Math.round(cr.left), Math.round(cr.top), Math.round(cr.width), Math.round(cr.height)], callFont: getComputedStyle(c).fontSize, btnIcon: window.__game.IFX.btnShown }; });
      // the longest warnings, to check they fit
      const over = () => p.evaluate(() => { const c = document.getElementById('call'), rg = document.createRange(); rg.selectNodeContents(c); const rs = [...rg.getClientRects()], hit = id => { const q = document.getElementById(id).getBoundingClientRect(); return rs.some(r => r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1); }; const cr = rg.getBoundingClientRect();
        return { rect: [Math.round(cr.left), Math.round(cr.top), Math.round(cr.width), Math.round(cr.height)], lines: new Set(rs.map(r => Math.round(r.top))).size, overRank: hit('rank'), overSlots: hit('islots'), overPause: hit('pauseBtn'), overMini: hit('mini'), overTime: hit('time') }; });
      rep.hud[`${w}x${h}`].lava = await over();
      for (const [tag, txt] of [['warn', 'PTERO-PUNCH INCOMING!'], ['meteor', 'METEOR INCOMING!'], ['onyou', 'METEOR ON YOU!'], ['go', 'GO!'], ['ultra', 'ULTRA MINI-TURBO!']]) { await p.evaluate(t => window.__game.call(t, '#ff6a6a', 9, 4), txt); await p.step(2); if (tag === 'warn') await p.shot(`hud_${w}x${h}_warn`); rep.hud[`${w}x${h}`][tag] = await over(); }
      await p.close(); } }
  if (MODE === 'results') { rep.results = {};
    for (const [w, h] of [[844, 390], [390, 844], [360, 780]]) { const p = await open(b, w, h, '', true); await p.race();
      await p.evaluate(() => { const G = window.__game, k = G.kart; __stage(G.track.L - 30, 0, 50); k.lap = 2; k.halfway = true; k.lapTimes = [44.512, 43.398]; G.rivals.forEach((r, n) => { r.k.lap = 2; }); }); await p.skip(60);
      rep.results[`${w}x${h}`] = { phase: await p.evaluate(() => window.__game.state.phase) }; await p.skip(40); await p.step(1); await p.shot(`res_${w}x${h}_before_panel`);
      await p.waitForTimeout(1100); await p.skip(100); await p.step(2); await p.shot(`res_${w}x${h}`);
      Object.assign(rep.results[`${w}x${h}`], await p.evaluate(() => { const vis = id => { const e = document.getElementById(id); if (!e) return null; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.01 && r.width > 0 && (e.textContent || '').trim() !== '' || (cs.display !== 'none' && cs.visibility !== 'hidden' && (id === 'mini' || id === 'touch' || id === 'islots' || id === 'pauseBtn' || id === 'bItem')); };
        const R = id => { const r = document.getElementById(id).getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right) }; }, tb = document.getElementById('resTable'), cells = [...tb.querySelectorAll('td')].map(e => e.getBoundingClientRect());
        return { panel: getComputedStyle(document.getElementById('results')).display, title: document.getElementById('resTitle').textContent, bodyRes: document.body.classList.contains('res'), call: document.getElementById('call').textContent, callOpacity: getComputedStyle(document.getElementById('call')).opacity,
          hudVisible: ['lap', 'rank', 'time', 'call', 'coins', 'speed', 'course', 'islots', 'mini', 'pauseBtn', 'touch'].filter(vis), tableFits: Math.min(...cells.map(c => c.left)) >= 0 && Math.max(...cells.map(c => c.right)) <= innerWidth && Math.max(...cells.map(c => c.bottom)) <= innerHeight,
          buttons: ['again', 'change2'].map(id => { const r = R(id); return { id, w: r.w, h: r.h, tappable: r.w >= 44 && r.h >= 44 && r.t >= 0 && r.b <= innerHeight && r.l >= 0 && r.r <= innerWidth && document.elementFromPoint((r.l + r.r) / 2, (r.t + r.b) / 2) === document.getElementById(id) }; }) }; }));
      // RACE AGAIN with a tap: the HUD comes back
      await p.tap('#again'); await p.step(3); rep.results[`${w}x${h}`].afterAgain = await p.evaluate(() => ({ phase: window.__game.state.phase, bodyRes: document.body.classList.contains('res'), panel: getComputedStyle(document.getElementById('results')).display, lapVis: getComputedStyle(document.getElementById('lap')).visibility }));
      await p.close(); } }
  if (MODE === 'clip') { const dir = path.join(OUT, 'clip'); fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, f));
    const p = await open(b, 640, 360, ''); await p.race(); let n = 0; const S0 = STRAIGHT;
    const rec = async (frames) => { for (let i = 0; i < frames; i++) { await p.step(2); await p.screenshot({ path: path.join(dir, 'f' + String(n++).padStart(4, '0') + '.png') }); } };
    await p.evaluate(() => { __stage(2455 - 62, 0, 52); }); await rec(40);                                                                             // prize eggs: a row, one cracks
    await p.evaluate(s => { __stage(s, 0, 55, [[0, 40, 1.5, 52]]); }, S0); await p.skip(2); await p.evaluate(() => __use('glove')); await rec(52);                                              // Ptero-Punch: flaps off, bops, flies away
    await p.evaluate(s => { __stage(s, 0, 50, [[0, 16, 2.4, 50]]); }, S0); await p.skip(2); await p.evaluate(() => __use('nitro')); await rec(30);                                              // Lava Nitro
    await p.evaluate(s => { __stage(s, 0, 50); }, S0); await p.skip(2); await p.evaluate(() => __use('supply')); await rec(44);                                                                // Nest Drop
    await p.evaluate(s => { __stage(s, 0, 50, [[0, 9, 2.5, 50], [1, 7, -3, 50]]); }, S0); await p.skip(2); await p.evaluate(() => __use('gong')); await rec(30);                                // Crest Call
    await p.evaluate(s => { __stage(s, 0, 50, [[0, 14, 0.4, 34]]); }, S0); await p.skip(2); await p.evaluate(() => __use('charge')); await rec(48);                                             // Stampede
    await p.evaluate(s => { __stage(s, 0, 55, [[0, 22, 1, 53]]); }, S0); await p.skip(2); await p.evaluate(() => { const G = window.__game; G.ITEMS.give(G.items, 0, 'title'); G.touchState.itemTap = true; }); await rec(46); // Meteor
    await p.evaluate(s => { __stage(s, 0, 50, [[0, 44, 0, 40]]); }, S0); await p.skip(2); await p.evaluate(() => __use('tumble')); await rec(32);                                               // Boulder
    rep.frames = n; rep.seconds = +(n / 30).toFixed(1); await p.close(); }
  rep.errors = errs.slice(0, 12); rep.nErrors = errs.length; console.log(JSON.stringify(rep, null, 1)); await b.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('R53 SHOTS FAILED', e); process.exit(2); });
