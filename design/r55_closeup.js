// Round 55: close-up pictures of a racer in the real game (real three.js r128 in headless Chrome, served over HTTP so racers/*.glb load).
//   BASE=http://127.0.0.1:8080 node design/r55_closeup.js <outPrefix> [hash] [waitSeconds] [racerExpr]
// Renders the player's racer (or racerExpr) from 4 sides with a temporary camera, straight after a game frame.
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const V = '/home/claude/vendor/three128', OUT = process.argv[2] || '/tmp/close', HASH = process.argv[3] || '#demo', WAIT = +(process.argv[4] || 4);
const EXPR = process.argv[5] || '__game.racer';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 480 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); if (/custom racer/.test(m.text())) console.log('LOG', m.text()); });
  await p.route('**/*', r => { const u = r.request().url();
    if (/three(\.min)?\.js/.test(u) && /cdnjs|jsdelivr|unpkg/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(V, 'build/three.min.js')) });
    if (/GLTFLoader\.js/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(V, 'examples/js/loaders/GLTFLoader.js')) });
    if (/^https?:/.test(u) && !/127\.0\.0\.1|localhost/.test(u)) return r.fulfill({ status: 204, body: '' }); return r.continue(); });
  await p.goto((process.env.BASE || 'http://127.0.0.1:8080') + '/index.html' + HASH);
  await p.waitForTimeout(WAIT * 1000);
  if (process.env.PRE) console.log('PRE ->', JSON.stringify(await p.evaluate(process.env.PRE)));
  const shots = await p.evaluate(async (expr) => {
    const G = window.__game, R = eval(expr), r = G.renderer, sc = G.scene; const out = [];
    const views = [['front34', [4.2, 2.2, 3.4]], ['side', [0, 1.6, 6.0]], ['front', [6.0, 1.8, 0]], ['back34', [-4.4, 2.6, -3.4]], ['face', [2.2, 1.9, 1.2]]];
    for (const [nm, off] of views) {
      await new Promise(res => requestAnimationFrame(() => res()));
      R.updateMatrixWorld(true); const c = new THREE.Vector3(); R.getWorldPosition(c); const q = new THREE.Quaternion(); R.getWorldQuaternion(q);
      const cam = new THREE.PerspectiveCamera(nm === 'face' ? 28 : 38, 640 / 480, 0.05, 400);
      const o = new THREE.Vector3(...off).applyQuaternion(q); const sc_ = R.scale.x || 1; cam.position.copy(c).addScaledVector(o, sc_);
      const tgt = c.clone().add(new THREE.Vector3(nm === 'face' ? 0.1 : 0, nm === 'face' ? 1.75 : 1.15, 0).applyQuaternion(q).multiplyScalar(sc_)); cam.lookAt(tgt);
      r.render(sc, cam); out.push([nm, r.domElement.toDataURL('image/png')]); }
    return out; }, EXPR);
  for (const [nm, d] of shots) fs.writeFileSync(`${OUT}_${nm}.png`, Buffer.from(d.split(',')[1], 'base64'));
  console.log(JSON.stringify({ shots: shots.map(s => `${OUT}_${s[0]}.png`), errors: errs.slice(0, 8) }));
  await b.close();
})().catch(e => { console.error('CLOSEUP FAILED', e); process.exit(2); });
