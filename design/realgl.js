// Real-engine smoke test: the built game in headless Chrome with the REAL three.js r128 (software WebGL), not a stub.
//   node design/realgl.js [outPrefix] [seconds] [hash]
// three.js comes from a local copy (CDN requests are routed to /home/claude/vendor/three128, cloned from GitHub tag r128).
// Reports page errors, console errors, WebGL status, the race state and draw calls, and saves screenshots.
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), V = process.env.THREE_DIR || '/home/claude/vendor/three128';
const OUT = process.argv[2] || '/tmp/realgl', SECS = +(process.argv[3] || 14), HASH = process.argv[4] || '#demo';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  const errs = [], warns = [];
  p.on('pageerror', e => errs.push('PAGEERROR ' + String(e.message).slice(0, 300)));
  p.on('console', m => { const t = m.text(); if (/custom racer/.test(t)) console.log('LOG', t.slice(0, 300)); if (m.type() === 'error') errs.push('CONSOLE ' + t.slice(0, 300)); else if (m.type() === 'warning' && /THREE|WebGL/i.test(t)) warns.push(t.slice(0, 200)); });
  await p.route('**/*', r => { const u = r.request().url();
    if (/three(\.min)?\.js/.test(u) && /cdnjs|jsdelivr|unpkg/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(V, 'build/three.min.js')) });
    if (/GLTFLoader\.js/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(V, 'examples/js/loaders/GLTFLoader.js')) });
    if (/^https?:/.test(u) && !/^https?:\/\/(127\.0\.0\.1|localhost)/.test(u)) return r.fulfill({ status: 204, body: '' }); return r.continue(); }); // fonts etc.: empty reply, not an error
  await p.goto((process.env.BASE ? process.env.BASE + '/index.html' : 'file://' + path.join(ROOT, 'dist/index.html')) + HASH);   // BASE=http://127.0.0.1:8080 to fetch racers/*.glb
  await p.waitForTimeout(2500);
  if (process.env.EVAL) { try { console.log('EVAL ->', JSON.stringify(await p.evaluate(process.env.EVAL))); } catch (e) { errs.push('EVAL ' + String(e.message).slice(0, 300)); } }
  const info0 = await p.evaluate(() => { const c = document.querySelector('canvas'); let gl = null; try { gl = c && (c.getContext('webgl2') || c.getContext('webgl')); } catch (e) {} return { three: typeof THREE !== 'undefined' ? THREE.REVISION : null, game: !!window.__game, canvas: c ? [c.width, c.height] : null, phase: window.__game && window.__game.state && window.__game.state.phase }; });
  const shots = [];
  const steps = Math.max(2, Math.round(SECS / 3.5));
  for (let i = 0; i < steps; i++) { await p.waitForTimeout(SECS * 1000 / steps); const f = `${OUT}_${i}.png`; await p.screenshot({ path: f }); shots.push(f); }
  const info = await p.evaluate(() => { const G = window.__game, k = G.kart; let skinned = 0, meshes = 0; const sc = G.scene || (typeof scene !== 'undefined' ? scene : null);
    if (sc) sc.traverse(o => { if (o.isSkinnedMesh) skinned++; if (o.isMesh) meshes++; });
    const r = G.renderer || (typeof RENDERER !== 'undefined' ? RENDERER : null); const ri = r && r.info ? { calls: r.info.render.calls, tris: r.info.render.triangles, geoms: r.info.memory.geometries, tex: r.info.memory.textures } : null;
    return { phase: G.state && G.state.phase, lap: G.state && G.state.lap, speed: +k.speed.toFixed(1), s: k.idx, rivals: G.rivals ? G.rivals.length : null, rivalsMoving: G.rivals ? G.rivals.filter(q => q.k.speed > 5).length : null, skinned, meshes, render: ri, call: G.callTxt || null }; });
  console.log(JSON.stringify({ start: info0, end: info, errors: errs.slice(0, 12), nErrors: errs.length, threeWarnings: warns.slice(0, 6), shots }, null, 1));
  await b.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('REALGL FAILED', e); process.exit(2); });
