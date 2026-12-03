// Racer studio on the REAL engine (round 52): three.js r128 in headless Chrome (software WebGL), smooth-shaded like the game.
//   node design/glstudio.js <out.png> '<json>'      json: { W, H, bg, cells: [{ id, view, pose, face, light, x, y, w, h, label, zoom, bg, floor }] }
//   node design/glstudio.js <out.png> turn <id>     front, back, sides, perspective, rear 3/4, chase size, face
//   node design/glstudio.js <out.png> review <id>   one racer: turnaround + poses + faces (the quality-loop sheet)
//   node design/glstudio.js <out.png> faces [ids]   every face state, close up
//   node design/glstudio.js <out.png> poses <id>    hop, drift, tricks, signature, slump, flail, dizzy, dread, glance (clipping check)
//   node design/glstudio.js <out.png> lineup [view] all eight side by side
//   node design/glstudio.js stats                   meshes, triangles and draw calls per racer (the player's unmerged model)
//   node design/glstudio.js clip <dir> [ids]        frames of each racer's signature move (30 fps) for design/anim_heroes_r52.mp4
// views: front back side side2 persp rear34 rear top chase face face34 faceside behind
// poses: rest drift driftL hop stretch boost trick0 trick1 sig@<s> win@<s> slump flail dizzy dread1 dread2 glance glanceL
// three.js is read from /home/claude/vendor/three128 (cloned from GitHub tag r128), racers.js from the project folder.
// Round 55: GLB=<file.glb> [GLB_ID=jawbreaker] [GLB_CFG='{...}'] puts that puppet model (puppetModel) on the racer in every cell
// (a cell with builtin: 1 keeps the built-in one).
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), V = process.env.THREE_DIR || '/home/claude/vendor/three128';
const IDS = ['jawbreaker', 'ridge', 'clutch', 'noggin', 'talon', 'bulwark', 'reed', 'tex'];
const FACES = ['neutral', 'happy', 'angry', 'scared', 'dizzy', 'effort', 'smug', 'sad'];
const PAGE = `<!doctype html><html><body style="margin:0;background:#888"><div id="wrap" style="position:relative;display:inline-block"><canvas id="c" style="display:block"></canvas></div>
<script>${fs.readFileSync(path.join(V, 'build/three.min.js'), 'utf8')}</script><script>${fs.readFileSync(path.join(ROOT, process.env.RACERS || 'racers.js'), 'utf8')}</script>
<script>${process.env.GLB ? fs.readFileSync(path.join(V, 'examples/js/loaders/GLTFLoader.js'), 'utf8') : ''}</script>
<script>const GLB64 = ${process.env.GLB ? JSON.stringify(fs.readFileSync(process.env.GLB).toString('base64')) : 'null'}, GLB_ID = ${JSON.stringify(process.env.GLB_ID || 'jawbreaker')}, GLB_CFG = ${process.env.GLB_CFG || '{}'};
function puppetFor(racer, id, cell) { if (!GLB64 || id !== GLB_ID || (cell && cell.builtin)) return Promise.resolve(null); const b = Uint8Array.from(atob(GLB64), ch => ch.charCodeAt(0)).buffer;
  return new Promise((res, rej) => new THREE.GLTFLoader().parse(b, '', g => res(puppetModel(racer, g.scene, THREE, GLB_CFG)), rej)); }</script>
<script>
const D = Math.PI / 180, cv = document.getElementById('c'), wrap = document.getElementById('wrap');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.autoClear = false;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
function kartState(o) { return Object.assign({ speed: 30, mode: 'grip', steer: 0, driftDir: 0, jump: false, air: 0, vy: 0, y: 0, ground: 0, boostT: 0, spinT: 0, trick: false, trickT: 0, omega: 0 }, o || {}); }
function ctx(o) { return Object.assign({ phase: 'race', rev: false, results: 0, look: 0, chase: 0, threat: 0, threatSide: 1 }, o || {}); }
function pose(A, racer, body, name, face) { const AN = RACER_ANIM, dt = 1 / 60; A.blinkT = 999; A.blink = 0;
  const run = (k, sec, c, each) => { for (let f = 0; f < Math.round(sec * 60); f++) { if (each) each(f); AN.step(A, k, dt, c || ctx()); A.blinkT = 999; A.blink = 0; } };
  let k = kartState({ speed: 0 }), m; name = name || 'rest';
  if (name === 'rest') run(k, 0.3, ctx({ phase: 'title' }));
  else if (name === 'drift' || name === 'driftL') { k = kartState({ mode: 'drift', driftDir: name === 'drift' ? 1 : -1, steer: name === 'drift' ? 1 : -1, omega: name === 'drift' ? 1.1 : -1.1 }); run(k, 1.2); }
  else if (name === 'hop' || name === 'stretch') { k = kartState(); run(k, 0.4); AN.event(A, 'hop', k); run(k, name === 'hop' ? 0.04 : 0.1); }
  else if (name === 'boost') { k = kartState(); run(k, 0.4); k.boostT = 1.2; run(k, 0.15); }
  else if (name === 'trick0' || name === 'trick1') { k = kartState(); run(k, 0.3); A.trickN = name === 'trick1' ? 1 : 0; k.jump = true; k.trick = true; k.y = 2; run(k, 0.4); }
  else if ((m = /^sig@([\\d.]+)$/.exec(name))) { k = kartState(); run(k, 0.3); AN.celebrate(A); run(k, +m[1]); }
  else if ((m = /^win@([\\d.]+)$/.exec(name))) { run(k, +m[1] + 1.25 * 2, ctx({ phase: 'results', results: 1 })); }
  else if (name === 'slump') run(k, 1.2, ctx({ phase: 'results', results: -1 }));
  else if (name === 'flail' || name === 'dizzy') { k = kartState({ spinT: 1.5 }); run(k, name === 'flail' ? 0.22 : 1.0, ctx(), () => { k.spinT = Math.max(0, k.spinT - dt); }); }
  else if (name === 'dread1' || name === 'dread2') { k = kartState(); run(k, 4); run(k, 0.5, ctx({ threat: name === 'dread1' ? 1 : 2, threatSide: -1 })); }
  else if (name === 'glance' || name === 'glanceL') { k = kartState(); run(k, 5); run(k, 0.4, ctx({ chase: name === 'glance' ? 1 : -1 })); }
  if (face) { A.faceName = face; A.F.set(AN.FACES[face]); }
  const K = A.K; body.position.set(0, K.y, K.z); body.rotation.set(K.roll, K.yaw, K.pitch); body.scale.set(K.sx, K.sy, K.sz); AN.apply(A, racer); return A; }
function view(cam, name, s, asp, zoom, hd) { const d = 6.4, c = new THREE.Vector3(0, 0.85 * s, 0); hd = hd || new THREE.Vector3(-0.2 * s, 1.72 * s, 0); let e, t = c.clone(), fov = 34; zoom = zoom || 1;
  const P = { front: [d, 0.9, 0], back: [-d, 1.4, 0], rear: [-d, 1.4, 0], side: [0, 0.9, d], side2: [0, 0.9, -d], persp: [d * 0.72, 2.2, d * 0.62], rear34: [-d * 0.7, 2.0, d * 0.65], rear34b: [-d * 0.7, 2.0, -d * 0.65], top: [0.01, 8, 0] }[name];
  if (P) { e = new THREE.Vector3(P[0] * s, P[1] * s, P[2] * s).add(c); t.y -= 0.05; if (name === 'top') t.set(-0.2, 0.8, 0); }
  else if (name === 'chase' || name === 'behind') { e = new THREE.Vector3(-6.55, 3.35, 0); t = new THREE.Vector3(-6.55 + 20, 3.35 - 20 * Math.tan(9.3 * D), 0); fov = 58; if (name === 'behind') { fov = 23; t = new THREE.Vector3(-0.3, 1.5 * s, 0); } }
  else if (name === 'face') { e = hd.clone().add(new THREE.Vector3(2.9 * s, 0.3 * s, 1.5 * s)); t = hd.clone().add(new THREE.Vector3(0.2 * s, 0.02 * s, 0)); fov = 30; }
  else if (name === 'face34') { e = hd.clone().add(new THREE.Vector3(2.0 * s, 0.5 * s, 2.0 * s)); t = hd.clone().add(new THREE.Vector3(0.2 * s, -0.08 * s, 0)); fov = 30; }
  else if (name === 'faceside') { e = hd.clone().add(new THREE.Vector3(0.2 * s, 0.1 * s, 3.0 * s)); t = hd.clone().add(new THREE.Vector3(0.2 * s, -0.05 * s, 0)); fov = 30; }
  else if (name === 'select') { const half = Math.min(15 * D, Math.atan(Math.tan(15 * D) * asp)), dd = 2.05 / Math.sin(half); e = new THREE.Vector3(dd * 0.94 * 0.80, 1.05 + dd * 0.26, dd * 0.94 * 0.6); t = new THREE.Vector3(0, 0.95, 0); fov = 30; }
  else if (name === 'results') { e = new THREE.Vector3(5.4 * s, 1.75 * s, 3.2 * s); t = new THREE.Vector3(0, 0.95 * s, 0); fov = 34; }
  else throw new Error('view ' + name);
  cam.fov = 2 * Math.atan(Math.tan(fov * D / 2) / zoom) / D; cam.aspect = asp; cam.near = 0.3; cam.far = 200; cam.position.copy(e); cam.up.set(name === 'top' ? 1 : 0, name === 'top' ? 0 : 1, 0); cam.lookAt(t); cam.updateProjectionMatrix(); }
async function drawCell(c) { const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 0.3, 200), bgc = c.bg == null ? 0xc9c9cd : c.bg;
  if ((c.light || 'game') === 'select') { scene.add(new THREE.HemisphereLight(0xf2f8ff, 0x8a7a6a, 0.78)); const dl = new THREE.DirectionalLight(0xfff0d8, 0.75); dl.position.set(5, 9, 6); scene.add(dl); }
  else { scene.add(new THREE.HemisphereLight(0xffece0, 0x8a6c60, 0.56)); const sun = new THREE.DirectionalLight(0xffdeb4, 0.82); const sp = c.sun || [-110, 190, 95]; sun.position.set(sp[0] / 12, sp[1] / 12, sp[2] / 12); sun.castShadow = c.shadow !== false; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 60; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun); }
  if (c.floor !== false) { const fl = new THREE.Mesh(new THREE.CircleGeometry(40, 40), new THREE.MeshLambertMaterial({ color: c.floor == null ? 0xb4b4b8 : c.floor })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl); }
  const holder = new THREE.Group(), body = new THREE.Group(); scene.add(holder); holder.add(body); if (c.yaw) holder.rotation.y = c.yaw * D;
  const racer = buildRacer(c.id, THREE); body.add(racer); racer.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.updateMatrixWorld(true); await puppetFor(racer, c.id, c);
  const A = RACER_ANIM.create(racer); pose(A, racer, body, c.pose, c.face);
  if (c.sil) { const m = new THREE.MeshBasicMaterial({ color: 0x15151c }); racer.traverse(o => { if (o.isMesh) o.material = m; }); }
  scene.updateMatrixWorld(true); const hw = new THREE.Vector3(); racer.userData.head.getWorldPosition(hw); if (c.pose && c.pose !== 'rest') { const r0 = racer.userData.head.userData.rest, dr = racer.userData.driver.userData.rest, sc = racer.scale.x; hw.set((dr.x + r0.x) * sc, (dr.y + r0.y) * sc, 0); }
  view(cam, c.view || 'persp', racer.scale.x, c.w / c.h, c.zoom, hw);
  const H = cv.height; R.setViewport(c.x, H - c.y - c.h, c.w, c.h); R.setScissor(c.x, H - c.y - c.h, c.w, c.h); R.setScissorTest(true); R.setClearColor(bgc, 1); R.clear(); R.render(scene, cam);
  if (c.label) { const d = document.createElement('div'); d.textContent = c.label; d.style.cssText = 'position:absolute;left:' + (c.x + 6) + 'px;top:' + (c.y + 4) + 'px;font:bold ' + (c.fs || 13) + 'px sans-serif;color:' + (c.lc || '#1b1b26') + ';text-shadow:0 0 3px #fff,0 0 3px #fff'; wrap.appendChild(d); }
  scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
// a clip: one racer kept between frames; clipStart(id, w, h, view, label), then clipFrame(move) for each 1/30 s
let CL = null;
async function clipStart(id, w, h, vw, label) { cv.width = w; cv.height = h; R.setSize(w, h, false); R.setScissorTest(false); R.setViewport(0, 0, w, h); wrap.querySelectorAll('div').forEach(d => d.remove());
  if (CL) CL.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, w / h, 0.3, 200); scene.add(new THREE.HemisphereLight(0xffece0, 0x8a6c60, 0.56)); const sun = new THREE.DirectionalLight(0xffdeb4, 0.82); sun.position.set(-9, 16, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 60; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun);
  const I = RACER_INFO[id], fl = new THREE.Mesh(new THREE.CircleGeometry(40, 40), new THREE.MeshLambertMaterial({ color: 0x8f8a84 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const body = new THREE.Group(); scene.add(body); const racer = buildRacer(id, THREE); body.add(racer); racer.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.updateMatrixWorld(true); await puppetFor(racer, id);
  const A = RACER_ANIM.create(racer); view(cam, vw || 'results', racer.scale.x, w / h, 0.94); R.setClearColor(new THREE.Color(I.colors.main).lerp(new THREE.Color(0x221833), 0.72), 1);
  const d = document.createElement('div'); d.textContent = label || I.name; d.style.cssText = 'position:absolute;left:0;right:0;top:10px;text-align:center;font:900 26px sans-serif;color:#fff;text-shadow:0 2px 0 #1b1030,0 0 6px #1b1030'; wrap.appendChild(d);
  CL = { scene, cam, body, racer, A, k: kartState({ speed: 0 }) }; for (let i = 0; i < 20; i++) RACER_ANIM.step(A, CL.k, 1 / 60, ctx({ phase: 'title' })); return true; }
function clipFrame(move) { const { scene, cam, body, racer, A, k } = CL; if (move === 'celebrate') RACER_ANIM.celebrate(A);
  for (let i = 0; i < 2; i++) RACER_ANIM.step(A, k, 1 / 60, ctx({ phase: 'title' })); const K = A.K; body.position.set(0, K.y, K.z); body.rotation.set(K.roll, K.yaw, K.pitch); body.scale.set(K.sx, K.sy, K.sz); RACER_ANIM.apply(A, racer);
  R.clear(); R.render(scene, cam); return A.kind; }
async function sheet(cfg) { cv.width = cfg.W; cv.height = cfg.H; R.setSize(cfg.W, cfg.H, false); R.setScissorTest(false); R.setClearColor(cfg.bg == null ? 0xc9c9cd : cfg.bg, 1); R.clear(); wrap.querySelectorAll('div').forEach(d => d.remove()); for (const c of cfg.cells) await drawCell(c); return true; }
function stats() { const out = {}; cv.width = 400; cv.height = 300; R.setSize(400, 300, false); R.setScissorTest(false); R.shadowMap.enabled = false;
  for (const id of RACER_IDS) { const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 4 / 3, 0.3, 200); scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 1)); const r = buildRacer(id, THREE); scene.add(r); view(cam, 'persp', 1, 4 / 3);
    let meshes = 0, tris = 0, bones = 0; r.traverse(o => { if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); r.userData.driver.traverse(o => { if (!o.isMesh) bones++; });
    R.info.reset(); R.clear(); R.render(scene, cam); out[id] = { meshes, tris: Math.round(tris), calls: R.info.render.calls, bones, dangles: r.userData.dangles.length, face: { brows: r.userData.face.brows.length, lids: r.userData.face.lids.length, pupils: r.userData.face.pupils.length, jaw: !!r.userData.face.jaw, corners: r.userData.face.corners.length, mouth: !!r.userData.face.mouth }, hat: !!r.userData.rig.hat, tie: !!r.userData.rig.tie, prop: !!r.userData.rig.prop, hips: !!r.userData.rig.hips }; }
  R.shadowMap.enabled = true; return out; }
</script></body></html>`;
function grid(cells, cols, w, h) { cells.forEach((c, i) => { c.x = (i % cols) * w; c.y = Math.floor(i / cols) * h; c.w = w; c.h = h; }); return { W: cols * w, H: Math.ceil(cells.length / cols) * h, cells }; }
function layout(mode, arg, arg2) {
  const ids = arg && arg !== 'all' ? arg.split(',') : IDS;
  if (mode === 'turn') return grid(['front', 'back', 'side', 'side2', 'persp', 'rear34', 'top', 'face'].map(v => ({ id: ids[0], view: v, label: v, light: v === 'face' ? 'select' : 'game' })), 4, 480, 380);
  if (mode === 'review') { const id = ids[0], c = [];
    for (const v of ['front', 'persp', 'side', 'rear34', 'back']) c.push({ id, view: v, label: v });
    c.push({ id, view: 'chase', label: 'chase cam size' }, { id, view: 'behind', label: 'behind x3.6' }, { id, view: 'behind', sil: 1, label: 'silhouette' }, { id, view: 'face', light: 'select', label: 'face (select light)' }, { id, view: 'select', light: 'select', label: 'select preview', floor: false, bg: 0x2a2440 });
    return grid(c, 5, 380, 330); }
  if (mode === 'faces') { const c = []; for (const id of ids) for (const f of FACES) c.push({ id, view: 'face', face: f, light: 'select', label: f === 'neutral' ? id + ': neutral' : f, shadow: false, zoom: 1.15 }); return grid(c, 8, 240, 220); }
  if (mode === 'poses') { const c = []; for (const id of ids) for (const p of ['rest', 'drift', 'driftL', 'hop', 'stretch', 'boost', 'trick0', 'trick1', 'sig@0.14', 'sig@0.4', 'sig@0.68', 'slump', 'flail', 'dizzy', 'dread1', 'dread2', 'glance', 'glanceL']) c.push({ id, view: arg2 || 'persp', pose: p, label: p }); return grid(c, 6, 330, 300); }
  if (mode === 'lineup') return grid(ids.map(id => ({ id, view: arg2 || 'persp', label: id })), 4, 460, 360);
  if (mode === 'chase') return grid(ids.map(id => ({ id, view: 'chase', label: id, floor: 0x8a8478, bg: 0x9fc4e8 })), 4, 844, 390);
  if (mode === 'behind1') return grid(ids.map(id => ({ id, view: 'behind', label: id })), 4, 470, 470);
  if (mode === 'behind') { const c = []; for (const id of ids) c.push({ id, view: 'behind', label: id }, { id, view: 'behind', sil: 1, label: 'silhouette' }); return grid(c, 8, 260, 300); }
  throw new Error('mode ' + mode);
}
(async () => {
  const a = process.argv.slice(2); const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 }); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERROR ' + String(e.message).slice(0, 400))); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  await p.setContent(PAGE); await p.waitForTimeout(200);
  if (errs.length) { console.error(errs.join('\n')); await b.close(); process.exit(1); }
  if (a[0] === 'stats') { const st = await p.evaluate('stats()'); for (const id in st) console.log(id.padEnd(11), JSON.stringify(st[id])); const v = Object.values(st); console.log('mean draw calls', (v.reduce((q, s) => q + s.calls, 0) / v.length).toFixed(1), 'max', Math.max(...v.map(s => s.calls)), 'tris', Math.min(...v.map(s => s.tris)) + '-' + Math.max(...v.map(s => s.tris))); await b.close(); return; }
  if (a[0] === 'clip') { // node design/glstudio.js clip <frames dir> [ids] : each racer's signature move, 30 fps (0.3 s still, the 0.8 s move, 0.4 s after)
    const dir = a[1] || '/tmp/r52clip', ids = a[2] && a[2] !== 'all' ? a[2].split(',') : IDS, MOVES = { jawbreaker: 'jab, jab, gloves up', ridge: 'a crisp salute', clutch: 'two-finger salute', noggin: 'waves a donut', talon: 'straightens his bow tie', bulwark: 'a big roar', reed: 'a calm bow', tex: 'tips his hat' };
    fs.mkdirSync(dir, { recursive: true }); let n = 0; await p.setViewportSize({ width: 720, height: 540 });
    for (const id of ids) { const name = await p.evaluate(i => RACER_INFO[i].name, id); await p.evaluate(([i, l]) => clipStart(i, 640, 480, 'results', l), [id, name + ': ' + (MOVES[id] || '')]);
      for (let f = 0; f < 45; f++) { await p.evaluate(m => clipFrame(m), f === 9 ? 'celebrate' : ''); await p.locator('#wrap').screenshot({ path: path.join(dir, 'f' + String(n++).padStart(4, '0') + '.png') }); } }
    console.log('wrote', n, 'frames to', dir, errs.length ? errs.join(' | ') : ''); await b.close(); process.exit(errs.length ? 1 : 0); }
  const out = a[0], cfg = a[1] && a[1][0] === '{' ? JSON.parse(a[1]) : layout(a[1] || 'turn', a[2], a[3]);
  await p.setViewportSize({ width: Math.max(200, cfg.W), height: Math.max(200, cfg.H) }); await p.evaluate(c => sheet(c), cfg);
  await p.locator('#wrap').screenshot({ path: out }); if (errs.length) console.error(errs.join('\n')); console.log('wrote', out, cfg.W + 'x' + cfg.H, cfg.cells.length + ' cells'); await b.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('GLSTUDIO FAILED', e); process.exit(2); });
