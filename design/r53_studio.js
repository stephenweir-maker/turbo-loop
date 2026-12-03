// Round 53: item studio on the REAL engine (three.js r128 in headless Chrome, software WebGL), the game's lights and materials.
//   node design/r53_studio.js <out.png> models     every item model (itemart.js), one cell each, drawn the way the game places them
//   node design/r53_studio.js <out.png> turn <type> one model from 6 sides (type: box glove title donut barrel tumble crate can aura leaf)
//   node design/r53_studio.js <out.png> icons      every HUD icon at slot sizes (100, 58, 40, 36 px) on the slot and ITEM-button colours
//   node design/r53_studio.js <out.png> '<json>'   { W, H, cells: [{ x, y, w, h, label, bg, floor, cam: { e, t, fov }, parts: [{ type, p, r, s, col }] }] }
//   node design/r53_studio.js stats                triangles per model
// A part is one instance: p = position, r = [rx, ry, rz] in the game's YXZ order (ry = -heading), s = scale (number or [x, y, z]).
// ITEMART=<file> reads another itemart.js (before / after sheets).
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), V = process.env.THREE_DIR || '/home/claude/vendor/three128';
const PAGE = `<!doctype html><html><body style="margin:0;background:#888"><div id="wrap" style="position:relative;display:inline-block"><canvas id="c" style="display:block"></canvas></div>
<script>${fs.readFileSync(path.join(V, 'build/three.min.js'), 'utf8')}</script><script>${fs.readFileSync(path.join(ROOT, process.env.ITEMART || 'itemart.js'), 'utf8')}</script>
<script>
const cv = document.getElementById('c'), wrap = document.getElementById('wrap');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); }
const IA = buildItemArt(THREE, canvasTex);
function drawCell(c) { const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(c.cam.fov || 34, c.w / c.h, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xffece0, 0x8a6c60, 0.56)); const sun = new THREE.DirectionalLight(0xffdeb4, 0.82); sun.position.set(-9, 16, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 1; sc.far = 60; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun);
  if (c.floor !== false) { const fl = new THREE.Mesh(new THREE.CircleGeometry(60, 40), new THREE.MeshLambertMaterial({ color: c.floor == null ? 0x6f6a72 : c.floor })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl); }
  for (const q of c.parts) { const A = IA[q.type]; if (!A) throw new Error('type ' + q.type); const m = new THREE.Mesh(A.geo, q.sil ? new THREE.MeshBasicMaterial({ color: 0x15151c }) : A.mat); m.rotation.order = 'YXZ'; const r = q.r || [0, 0, 0]; m.rotation.set(r[0], r[1], r[2]); m.position.set(...(q.p || [0, 0, 0]));
    const s = q.s == null ? 1 : q.s; if (Array.isArray(s)) m.scale.set(...s); else m.scale.setScalar(s); m.castShadow = !A.mat.transparent; scene.add(m); }
  cam.position.set(...c.cam.e); cam.lookAt(new THREE.Vector3(...c.cam.t)); cam.updateProjectionMatrix();
  const H = cv.height; R.setViewport(c.x, H - c.y - c.h, c.w, c.h); R.setScissor(c.x, H - c.y - c.h, c.w, c.h); R.setScissorTest(true); R.setClearColor(c.bg == null ? 0x8fa6c8 : c.bg, 1); R.clear(); R.render(scene, cam);
  if (c.label) { const d = document.createElement('div'); d.textContent = c.label; d.style.cssText = 'position:absolute;left:' + (c.x + 6) + 'px;top:' + (c.y + 4) + 'px;font:bold 14px sans-serif;color:#fff;text-shadow:0 1px 0 #1b1030,0 0 4px #1b1030'; wrap.appendChild(d); } }
function sheet(cfg) { cv.width = cfg.W; cv.height = cfg.H; R.setSize(cfg.W, cfg.H, false); R.setScissorTest(false); R.setClearColor(0x2a2440, 1); R.clear(); wrap.querySelectorAll('div').forEach(d => d.remove()); for (const c of cfg.cells) drawCell(c); return true; }
function icons(ids, names) { const sizes = [100, 58, 40, 36], W = 20 + ids.length * 128, H = 400; cv.style.display = 'none'; const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; wrap.appendChild(c2); const g = c2.getContext('2d'); g.fillStyle = '#3a2a5e'; g.fillRect(0, 0, W, H);
  ids.forEach((id, i) => { let y = 12; const x0 = 20 + i * 128; for (const s of sizes) { const t = document.createElement('canvas'); t.width = s; t.height = s; drawItemIcon(t.getContext('2d'), id, s); const pad = s === 36 ? 19 : 4, bw = s + pad * 2;
      g.fillStyle = s === 36 ? 'rgba(255,194,31,.75)' : 'rgba(20,10,48,.5)'; g.beginPath(); if (s === 36) g.arc(x0 + bw / 2, y + bw / 2, bw / 2, 0, 7); else g.roundRect(x0, y, bw, bw, s > 50 ? 14 : 10); g.fill(); g.strokeStyle = s === 36 ? 'rgba(255,255,255,.7)' : 'rgba(255,194,31,.9)'; g.lineWidth = 3; g.stroke();
      g.drawImage(t, x0 + pad, y + pad); y += bw + 10; }
    g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.fillText(names[i], x0, H - 8); }); return [W, H]; }
function stats() { const o = {}; for (const k in IA) if (IA[k] && IA[k].geo) o[k] = IA[k].geo.attributes.position.count / 3; return o; }
</script></body></html>`;
const D = Math.PI / 180;
// the game's chase camera relative to a kart at the origin heading +x (see design/glstudio.js)
const CHASE = { e: [-6.55, 3.35, 0], t: [13.45, 3.35 - 20 * Math.tan(9.3 * D), 0], fov: 58 };
const persp = (d, h, ty) => ({ e: [d * 0.72, h == null ? d * 0.42 : h, d * 0.62], t: [0, ty == null ? 0.6 : ty, 0], fov: 34 });
function ptero(p, a, bank, flap, s, col) { s = s || 1; const c = Math.cos(a), sn = Math.sin(a), W = sd => { const lx = 0.04, ly = 0.1 * Math.cos(bank) - sd * 0.2 * Math.sin(bank), lz = 0.1 * Math.sin(bank) + sd * 0.2 * Math.cos(bank); return [p[0] + (lx * c - lz * sn) * s, p[1] + ly * s, p[2] + (lx * sn + lz * c) * s]; };
  return [{ type: 'glove', p, r: [bank, -a, 0], s, col }, { type: 'wing', p: W(1), r: [bank - flap, -a, 0], s, col }, { type: 'wing', p: W(-1), r: [bank + Math.PI + flap, -a, 0], s, col }]; }
function grid(cells, cols, w, h) { cells.forEach((c, i) => { c.x = (i % cols) * w; c.y = Math.floor(i / cols) * h; c.w = w; c.h = h; }); return { W: cols * w, H: Math.ceil(cells.length / cols) * h, cells }; }
function layout(mode, arg) {
  if (mode === 'models') return grid([
    { label: 'Prize egg in its nest', cam: persp(5.2, 2.2, 0.75), parts: [{ type: 'box' }] },
    { label: 'Prize egg, chase size (a row)', cam: { e: [-9, 3.35, 0], t: [11, 0.1, 0], fov: 58 }, parts: [-6, -3, 0, 3, 6].map((z, i) => ({ type: 'box', p: [0, 0, z], r: [0, i * 2.4, 0] })) },
    { label: 'Ptero-Punch (wings up)', cam: persp(5.4, 2.6, 1.5), parts: ptero([0, 1.5, 0], 0, 0, 0.7) },
    { label: 'Ptero-Punch (wings down), from behind', cam: { e: [-5, 2.9, 1.2], t: [0, 1.5, 0], fov: 34 }, parts: ptero([0, 1.5, 0], 0, 0.15, -0.35) },
    { label: 'Ptero-Punch, side', cam: { e: [0.2, 1.7, 5.6], t: [0.2, 1.5, 0], fov: 34 }, parts: ptero([0, 1.5, 0], 0, 0, 0.3) },
    { label: 'Meteor (flying)', cam: { e: [4.5, 4.4, 9.5], t: [-1.2, 3.2, 0], fov: 34 }, parts: [{ type: 'title', p: [0, 3.2, 0], r: [0.6, 0, 0] }] },
    { label: 'Meteor, from behind (as thrown)', cam: { e: [-11, 3.4, 1.5], t: [0, 4.4, 0], fov: 34 }, parts: [{ type: 'title', p: [0, 4.5, 0], r: [0.6, 0, -0.08], s: 1.3 }] },
    { label: 'Meteor (about to land) + target ring', cam: { e: [7, 5, 9], t: [0, 3.0, 0], fov: 34 }, parts: [{ type: 'title', p: [0, 2.6, 0], r: [0, 0.5, -Math.PI / 2] }, { type: 'ring', p: [0, 0.15, 0], s: [4.5, 1, 4.5] }] },
    { label: 'Nest Drop', cam: persp(8.5, 3.6, 1.7), parts: [{ type: 'crate', p: [0, 0.2, 0] }] },
    { label: 'Lava Nitro canister', cam: persp(2.3, 1.0, 0.42), parts: [{ type: 'can', p: [0, 0.4, 0] }] },
    { label: 'Tar Pit', cam: persp(5.0, 2.6, 0.2), parts: [{ type: 'donut' }] },
    { label: 'Tar Pit, chase size', cam: CHASE, floor: 0x5a5560, parts: [{ type: 'donut', p: [9, 0, 0] }, { type: 'donut', p: [22, 0, -3], r: [0, 2, 0] }] },
    { label: 'Tar barrel (held shield)', cam: persp(3.2, 1.5, 0.55), parts: [{ type: 'barrel' }] },
    { label: 'Boulder', cam: persp(3.8, 1.7, 0.75), parts: [{ type: 'tumble', p: [0, 0.75, 0], r: [0.42, 0, -0.6] }] },
    { label: 'Boulder, side (the ammonite)', cam: { e: [0.6, 1.2, 4.2], t: [0, 0.75, 0], fov: 34 }, parts: [{ type: 'tumble', p: [0, 0.75, 0] }] },
    { label: 'Stampede skull aura (front 3/4)', cam: { e: [7.5, 3.4, 5.5], t: [0.8, 0.9, 0], fov: 34 }, bg: 0x2a2440, floor: 0x3a3642, parts: [{ type: 'aura', p: [0, 0.8, 0] }] },
    { label: 'Stampede skull aura (chase camera)', cam: CHASE, bg: 0x2a2440, floor: 0x3a3642, parts: [{ type: 'aura', p: [0, 0.8, 0] }] },
    { label: 'Camo Scales leaf', cam: persp(1.6, 0.9, 0.5), parts: [{ type: 'leaf', p: [0, 0.5, 0], r: [0.5, 0.4, 0.2] }, { type: 'leaf', p: [0.1, 0.25, 0.4], r: [-0.3, 2.0, 0.6] }] },
    { label: 'Crest Call sound rings', cam: { e: [-9, 6, 9], t: [0, 0.6, 0], fov: 40 }, bg: 0x2a2440, floor: 0x3a3642, parts: [{ type: 'ring', p: [0, 0.5, 0], s: [9, 1, 9] }, { type: 'ring', p: [0, 0.9, 0], s: [6, 1, 6] }, { type: 'ring', p: [0, 1.3, 0], s: [3, 1, 3] }] },
    { label: 'Tar Pit, low angle', cam: { e: [-7, 1.6, 2], t: [0, 0.3, 0], fov: 34 }, parts: [{ type: 'donut' }] },
  ], 5, 440, 340);
  if (mode === 'turn') { const t = arg || 'box', h = { box: 0.75, glove: 1.5, title: 3, donut: 0.2, barrel: 0.5, tumble: 0.75, crate: 1.7, can: 0.4, aura: 0.9, leaf: 0.5, wing: 1 }[t] || 0.7, d = { title: 11, crate: 9, aura: 9, donut: 5, can: 2.4, leaf: 1.6, barrel: 3.4 }[t] || 5, py = { glove: 1.5, title: 3, tumble: 0.75, can: 0.4, aura: 0.8, leaf: 0.5, wing: 1 }[t] || 0;
    const parts = t === 'glove' ? ptero([0, 1.5, 0], 0, 0, 0.3) : [{ type: t, p: [0, py, 0] }];
    return grid([['front', [d, h + 0.3, 0]], ['back', [-d, h + 0.5, 0]], ['side', [0, h + 0.2, d]], ['other side', [0, h + 0.2, -d]], ['3/4', [d * 0.7, h + d * 0.35, d * 0.62]], ['top', [0.01, d * 1.2, 0]]].map(([label, e]) => ({ label: t + ': ' + label, cam: { e, t: [0, h, 0], fov: 34 }, parts, bg: t === 'aura' ? 0x2a2440 : undefined, floor: t === 'aura' ? 0x3a3642 : undefined })), 3, 460, 400); }
  throw new Error('mode ' + mode);
}
const IDS = ['glove', 'title', 'supply', 'nitro', 'nitro3', 'donut', 'cloak', 'charge', 'gong', 'tumble'];
if (require.main === module) (async () => {
  const a = process.argv.slice(2); const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 }); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERROR ' + String(e.message).slice(0, 400))); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  await p.setContent(PAGE); await p.waitForTimeout(200);
  if (errs.length) { console.error(errs.join('\n')); await b.close(); process.exit(1); }
  if (a[0] === 'stats') { console.log(JSON.stringify(await p.evaluate('stats()'))); await b.close(); return; }
  const out = a[0];
  if (a[1] === 'icons') { const names = IDS.map(id => require(path.join(ROOT, 'items.js')).INFO[id].name); const [W, H] = await p.evaluate(([i, n]) => icons(i, n), [IDS, names]); await p.setViewportSize({ width: W, height: H }); await p.locator('#wrap canvas:last-child').screenshot({ path: out }); console.log('wrote', out, W + 'x' + H); await b.close(); process.exit(errs.length ? 1 : 0); }
  const cfg = a[1] && a[1][0] === '{' ? JSON.parse(a[1]) : layout(a[1] || 'models', a[2]);
  await p.setViewportSize({ width: Math.max(200, cfg.W), height: Math.max(200, cfg.H) }); await p.evaluate(c => sheet(c), cfg);
  await p.locator('#wrap').screenshot({ path: out }); if (errs.length) console.error(errs.join('\n')); console.log('wrote', out, cfg.W + 'x' + cfg.H, cfg.cells.length + ' cells'); await b.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('R53 STUDIO FAILED', e); process.exit(2); });
module.exports = { PAGE, layout, ptero, CHASE, grid };
