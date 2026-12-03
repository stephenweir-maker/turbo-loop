// Round 51: animation frame strips and clips with a racer-only soft rasteriser (no WebGL). The racer is posed by the game's own
// RACER_ANIM (racers.js) from sim kart states: the real sim (sim.js) drives the hop, drift, boost and brake; the jump arc is scripted.
// node design/r51_anim.js kart <outdir>        frames for design/anim_kart_r51.jpg   (sheet: python3 design/r51_sheet.py)
// node design/r51_anim.js heroes <outdir>      frames for design/anim_heroes_r51.jpg
// node design/r51_anim.js clip_hop <outdir>    frames for design/anim_hop_drift_r51.mp4 (30 fps)
// node design/r51_anim.js clip_heroes <outdir> frames for design/anim_heroes_r51.mp4 (30 fps)
'use strict';
const fs = require('fs'), path = require('path');
const { THREE, mul, composeM } = require('./mini3.js');
const SIM = require('../sim.js'), RA = require('../racers.js'), AN = RA.RACER_ANIM, D = Math.PI / 180, DT = 1 / 60;
const SUN = (() => { const v = [-110, 190, 95], l = Math.hypot(...v); return v.map(x => x / l); })(), SKY = [1, 0.925, 0.878], GND = [0.541, 0.424, 0.376], HI = 0.56, SI = 0.82, SUNC = [1, 0.871, 0.706];
// ---- scene -> triangles
function tris(root) { const out = []; (function walk(o, M) { if (o.visible === false) return; M = mul(M, composeM(o.position, o.rotation, o.scale));
    if (o.geometry && o.material) { const g = o.geometry, P = g.attributes.position.array, I = g.index ? g.index.array : null, n = I ? I.length : P.length / 3, c = o.material.color, un = !!o.material.unlit;
      for (let t = 0; t < n; t += 3) { const q = new Float32Array(9); for (let k = 0; k < 3; k++) { const v = I ? I[t + k] : t + k, x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; q[k * 3] = M[0] * x + M[1] * y + M[2] * z + M[3]; q[k * 3 + 1] = M[4] * x + M[5] * y + M[6] * z + M[7]; q[k * 3 + 2] = M[8] * x + M[9] * y + M[10] * z + M[11]; } out.push({ q, r: c.r, g: c.g, b: c.b, un }); } }
    for (const ch of o.children) walk(ch, M); })(root, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); return out; }
// ---- render: sky, a textured ground (road with dashes moving under the kart), the racer with a projected shadow
function render(T, view, W, H, opt) {
  opt = opt || {}; const { ex, ey, ez, tx, ty, tz } = view, fov = view.fov || 57; let fx = tx - ex, fy = ty - ey, fz = tz - ez; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
  let rx = -fz, rz = fx; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl; const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy, f = 1 / Math.tan(fov * Math.PI / 360);
  const img = new Float32Array(W * H * 3), zb = new Float32Array(W * H).fill(1e9), gx0 = opt.groundX || 0;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) { const sx = (px + 0.5 - W / 2) / (f * H / 2), sy = -(py + 0.5 - H / 2) / (f * H / 2), dx = fx + rx * sx + ux * sy, dy = fy + uy * sy, dz = fz + rz * sx + uz * sy, o = (py * W + px) * 3;
    if (dy < -1e-4) { const tt = -ey / dy, wx = ex + dx * tt, wz = ez + dz * tt, d = tt * Math.hypot(dx, dy, dz); let r = 0.47, g = 0.45, b = 0.47; const u = wx + gx0, lane = Math.abs(wz);
      if (lane > 5.6) { r = 0.42; g = 0.6; b = 0.33; } else if (lane > 5.2) { const k = Math.floor(u / 2) % 2; r = g = b = k ? 0.95 : 0.85; if (!k) { g = 0.25; b = 0.25; } } else if (Math.abs(lane - 1.75) < 0.07 && ((u % 6) + 6) % 6 < 3) { r = g = b = 0.92; }
      else { const n = ((Math.sin(u * 12.9 + wz * 78.2) * 43758.5) % 1 + 1) % 1; r += n * 0.03; g += n * 0.03; b += n * 0.03; }
      const fog = Math.min(1, Math.max(0, (d - 40) / 160)); img[o] = r * (1 - fog) + 0.95 * fog; img[o + 1] = g * (1 - fog) + 0.86 * fog; img[o + 2] = b * (1 - fog) + 0.82 * fog; zb[py * W + px] = d * 0.999 + 1e-3; }
    else { const k = Math.min(1, Math.max(0, dy * 3)); img[o] = 0.98 - 0.35 * k; img[o + 1] = 0.82 - 0.12 * k; img[o + 2] = 0.72 + 0.15 * k; } }
  const cam = (x, y, z) => { const dx = x - ex, dy = y - ey, dz = z - ez; return [dx * rx + dz * rz, dx * ux + dy * uy + dz * uz, dx * fx + dy * fy + dz * fz]; };
  const raster = (A, B, C, depthOff, shade) => { const P = [A, B, C].map(p => cam(p[0], p[1], p[2])); if (P.some(p => p[2] < 0.2)) return; const S = P.map(p => [W / 2 + p[0] / p[2] * f * H / 2, H / 2 - p[1] / p[2] * f * H / 2, p[2]]);
    const x0 = Math.max(0, Math.floor(Math.min(S[0][0], S[1][0], S[2][0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(S[0][0], S[1][0], S[2][0]))), y0 = Math.max(0, Math.floor(Math.min(S[0][1], S[1][1], S[2][1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(S[0][1], S[1][1], S[2][1])));
    const ar = (S[1][0] - S[0][0]) * (S[2][1] - S[0][1]) - (S[1][1] - S[0][1]) * (S[2][0] - S[0][0]); if (Math.abs(ar) < 1e-9 || x0 > x1 || y0 > y1) return;
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) { const X = px + 0.5, Y = py + 0.5, w0 = ((S[1][0] - X) * (S[2][1] - Y) - (S[1][1] - Y) * (S[2][0] - X)) / ar, w1 = ((S[2][0] - X) * (S[0][1] - Y) - (S[2][1] - Y) * (S[0][0] - X)) / ar, w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue; const z = 1 / (w0 / S[0][2] + w1 / S[1][2] + w2 / S[2][2]) + depthOff, i = py * W + px; if (z >= zb[i]) continue; shade(i, z); } };
  // shadow: every triangle projected along the sun onto the ground
  const sh = new Uint8Array(W * H);
  for (const t of T) { if (t.noShadow) continue; const q = t.q, pr = k => { const y = q[k * 3 + 1], s = y / SUN[1]; return [q[k * 3] - SUN[0] * s, 0.002, q[k * 3 + 2] - SUN[2] * s]; }; raster(pr(0), pr(1), pr(2), 0.01, i => { sh[i] = 1; }); }
  for (let i = 0; i < W * H; i++) if (sh[i]) { img[i * 3] *= 0.6; img[i * 3 + 1] *= 0.6; img[i * 3 + 2] *= 0.66; }
  for (const t of T) { const q = t.q, ax = q[3] - q[0], ay = q[4] - q[1], az = q[5] - q[2], bx = q[6] - q[0], by = q[7] - q[1], bz = q[8] - q[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    if ((ex - q[0]) * nx + (ey - q[1]) * ny + (ez - q[2]) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    let r = t.r, g = t.g, b = t.b; if (!t.un) { const hk = (ny + 1) / 2, nd = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]); r *= HI * (SKY[0] * hk + GND[0] * (1 - hk)) + SI * nd * SUNC[0]; g *= HI * (SKY[1] * hk + GND[1] * (1 - hk)) + SI * nd * SUNC[1]; b *= HI * (SKY[2] * hk + GND[2] * (1 - hk)) + SI * nd * SUNC[2]; }
    raster([q[0], q[1], q[2]], [q[3], q[4], q[5]], [q[6], q[7], q[8]], 0, (i, z) => { zb[i] = z; img[i * 3] = r; img[i * 3 + 1] = g; img[i * 3 + 2] = b; }); }
  const buf = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H * 3; i++) buf[i] = Math.max(0, Math.min(255, Math.round(img[i] * 255))); return buf; }
const save = (file, buf, W, H) => fs.writeFileSync(file, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf]));
// ---- a posed racer: body group (kart-level motion, as kartBody in the game) holding the racer
function rig(id) { const racer = RA.buildRacer(id, THREE), body = new THREE.Group(), root = new THREE.Group(); body.add(racer); root.add(body); const A = AN.create(racer);
  const star = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshBasicMaterial({ color: 0xffe14a })); m.scale.set(1, 1, 0.35); star.add(m); } root.add(star); star.visible = false;
  return { id, racer, body, root, A, star, spin: 0 }; }
function pose(R, k, extra) { extra = extra || {}; const K = R.A.K; AN.apply(R.A, R.racer);
  const trick = k.trick && k.jump ? Math.min(1, (k.trickT || 0) / 0.42) * Math.PI * 2 * -(k.driftDir || 1) : 0;
  R.body.position.set(0, K.y + (extra.height || 0), K.z); R.body.rotation.set(K.roll + trick, K.yaw + (extra.spin || 0), K.pitch); R.body.scale.set(K.sx, K.sy, K.sz);
  if (R.A.stars > 0.02) { R.star.visible = true; const sc = R.racer.scale.x, hd = R.racer.userData.head, d = R.racer.userData.driver, hy = (d.position.y + d.userData.rest.y * 0 + hd.position.y + 0.55) * sc + K.y + (extra.height || 0);
    R.star.children.forEach((m, i) => { const a = R.A.t * 4.2 + i * 2.094; m.position.set(-0.3 * sc + Math.cos(a) * 0.52 * sc, hy + 0.05 * Math.sin(a * 2), Math.sin(a) * 0.52 * sc); m.scale.set(R.A.stars, R.A.stars, R.A.stars * 0.35); m.rotation.y = a; }); } else R.star.visible = false; }
const VIEW = { chase: { ex: -6.55, ey: 3.35, ez: 0, tx: 13.45, ty: 3.35 - 20 * Math.tan(9.3 * D), tz: 0, fov: 57 }, side: { ex: 0.2, ey: 1.1, ez: 6.2, tx: 0.2, ty: 0.75, tz: 0, fov: 34 },
  front34: { ex: 4.6, ey: 1.6, ez: 2.6, tx: 0, ty: 0.95, tz: 0, fov: 34 }, rear34: { ex: -4.2, ey: 2.0, ez: 2.8, tx: 0, ty: 1.0, tz: 0, fov: 36 }, chaseNear: { ex: -4.6, ey: 2.35, ez: 0, tx: 2, ty: 1.2, tz: 0, fov: 45 } };
const ctxOf = o => Object.assign({ phase: 'race', rev: false, results: 0, look: 0, chase: 0, threat: 0, threatSide: 1 }, o || {});
// ---- the real sim on a straight free line (as test.js): returns a stepper that feeds the anim
function simKart() { const line = { free: true, S: [{ x: 0, z: 0, a: 0, s: 0 }], step: 0.5, N: 1, L: 1, nearest: () => 0 }, k = SIM.createKart({ S: Array(20).fill({ x: 0, z: 0, a: 0, s: 0 }), step: 0.5 }); k.x = 0; k.z = 0; k.heading = k.travel = 0; k.ground = 0;
  return { k, step(R, inp, c) { SIM.stepKart(k, inp, line); k.ground = 0; for (const e of k.events) AN.event(R.A, e, k); AN.step(R.A, k, DT, c || ctxOf()); } }; }
const mode = process.argv[2] || 'kart', out = process.argv[3] || '/tmp/r51'; fs.mkdirSync(out, { recursive: true });
const index = [];
function shot(R, k, name, views, W, H, extra) { pose(R, k, extra); const T = tris(R.root); for (const v of views) { const file = `${out}/${name}_${v}.ppm`, hh = (extra && extra.height || 0) * (v === 'chase' ? 0.45 : 0.9), V0 = VIEW[v], fs = extra && extra.fit ? R.racer.scale.x * 1.12 : 1, vw = Object.assign({}, V0, { ex: V0.ex * fs, ez: V0.ez * fs, tx: V0.tx * fs, tz: V0.tz * fs, ey: V0.ey * fs + hh + (fs > 1 ? 0.15 : 0), ty: V0.ty * fs + hh + (fs > 1 ? 0.12 : 0) }); save(file, render(T, vw, W, H, { groundX: k.x || 0 }), W, H); } index.push({ name, views }); }
if (mode === 'kart') { const W = 400, H = 240, V = ['chase', 'side'];
  { // hop: crouch (2-3 frames) then stretch, then the landing splat (real sim, a hop into a drift)
    const R = rig('jawbreaker'), S = simKart(); S.k.speed = SIM.T.vmax; for (let f = 0; f < 60; f++) S.step(R, { accel: true, analog: true, steer: 0 });
    const caps = { 0: 'f0 hop', 1: 'f1 crouch', 2: 'f2 crouch', 4: 'f4 stretch', 6: 'f6 stretch', 8: 'f8 rise', 9: 'f9 land', 10: 'f10 splat', 14: 'f14 rebound', 24: 'f24 settle' };
    for (let f = 0; f <= 24; f++) { S.step(R, { accel: true, analog: true, drift: true, steer: 0 }); if (caps[f] != null) shot(R, S.k, `hop_${String(f).padStart(2, '0')}`, V, W, H, { height: S.k.y }); } }
  { // drift lean: hop into a right-hand drift, the body rolls to the outside, the rear swings out, the driver leans in
    const R = rig('jawbreaker'), S = simKart(); S.k.speed = SIM.T.vmax; for (let f = 0; f < 60; f++) S.step(R, { accel: true, analog: true, steer: 0 });
    let tick = 0; for (let f = 0; f <= 90; f++) { S.step(R, { accel: true, analog: true, drift: true, steer: f < 8 ? 1 : 0.6 }); if ([0, 10, 20, 35, 60, 90].includes(f)) shot(R, S.k, `drift_${String(tick++).padStart(2, '0')}`, ['chase', 'front34'], W, H, { height: S.k.y }); } }
  { // boost wheelie: a mini-turbo released (real sim: drift 1.4 s, then let go)
    const R = rig('jawbreaker'), S = simKart(); S.k.speed = SIM.T.vmax; for (let f = 0; f < 30; f++) S.step(R, { accel: true, analog: true, steer: 0 });
    for (let f = 0; f < 84; f++) S.step(R, { accel: true, analog: true, drift: true, steer: f < 8 ? 1 : 0.9 }); let tick = 0;
    for (let f = 0; f <= 36; f++) { S.step(R, { accel: true, analog: true, drift: false, steer: 0 }); if ([0, 3, 6, 10, 18, 36].includes(f)) shot(R, S.k, `boost_${String(tick++).padStart(2, '0')}`, V, W, H, { height: S.k.y }); } }
  { // brake dip (real sim)
    const R = rig('jawbreaker'), S = simKart(); S.k.speed = SIM.T.vmax; for (let f = 0; f < 60; f++) S.step(R, { accel: true, analog: true, steer: 0 }); let tick = 0;
    for (let f = 0; f <= 40; f++) { S.step(R, { accel: false, brake: true, analog: true, steer: 0 }); if ([0, 6, 12, 20, 40].includes(f)) shot(R, S.k, `brake_${String(tick++).padStart(2, '0')}`, V, W, H); } }
  { // countdown: idle shudder, then revving rocks the kart (and puffs)
    const R = rig('jawbreaker'), k = { speed: 0, mode: 'grip', steer: 0, jump: false, air: 0, vy: 0, y: 0, ground: 0, boostT: 0, spinT: 0 }; let tick = 0;
    for (let f = 0; f <= 150; f++) { AN.step(R.A, k, DT, ctxOf({ phase: 'count', rev: f > 50 })); if ([20, 25, 70, 80, 95, 110, 125].includes(f)) shot(R, k, `count_${String(tick++).padStart(2, '0')}`, V, W, H); } }
  { // air: nose up on the way up, level at the top, tucks down before landing (scripted arc, 10 m/s up)
    const R = rig('jawbreaker'), k = { speed: 30, mode: 'grip', steer: 0, jump: true, air: 1, vy: 10, y: 0.1, ground: 0, boostT: 0, spinT: 0, x: 0 }; let tick = 0;
    for (let f = 0; f <= 60; f++) { if (k.jump) { k.vy -= 24 * DT; k.y = k.y + k.vy * DT; if (k.y <= 0) { k.y = 0; k.vy = 0; k.jump = false; k.air = 0; AN.event(R.A, 'jumpLand', k); } } k.x += 30 * DT; AN.step(R.A, k, DT, ctxOf()); if ([5, 18, 30, 40, 46, 51].includes(f)) shot(R, k, `air_${String(tick++).padStart(2, '0')}`, ['side', 'chase'], W, H, { height: k.y }); } }
}
if (mode === 'heroes') { const W = 300, H = 240;
  for (const id of RA.RACER_IDS) { const kk = () => ({ speed: 20, mode: 'grip', steer: 0, jump: false, air: 0, vy: 0, y: 0, ground: 0, boostT: 0, spinT: 0, trick: false, trickT: 0 });
    { const R = rig(id), k = kk(); for (let f = 0; f < 30; f++) AN.step(R.A, k, DT, ctxOf()); k.jump = true; k.trick = true; k.trickT = 0.42; for (let f = 0; f < 24; f++) AN.step(R.A, k, DT, ctxOf()); shot(R, Object.assign({}, k, { trick: false }), `${id}_trickA`, ['front34'], W, H, { height: 0.6, fit: true });
      k.jump = false; k.trick = false; for (let f = 0; f < 40; f++) AN.step(R.A, k, DT, ctxOf()); k.jump = true; k.trick = true; for (let f = 0; f < 24; f++) AN.step(R.A, k, DT, ctxOf()); shot(R, Object.assign({}, k, { trick: false }), `${id}_trickB`, ['chaseNear'], W, H, { height: 0.6, fit: true }); }
    { const R = rig(id), k = kk(); k.speed = 0; let n = 0; const K = (RA.RACER_POSES[id] || RA.RACER_POSES.default).sig.keys, fA = Math.round(K[1][0] * 60) + 4, fB = Math.round(K[Math.min(2, K.length - 1)][0] * 60) + 4; for (let f = 0; f < 90; f++) { AN.step(R.A, k, DT, ctxOf({ results: 1 })); if (f === fA || f === fB) shot(R, k, `${id}_sig${n++}`, ['front34'], W, H, { fit: true }); } }
    { const R = rig(id), k = kk(); k.spinT = 1.5; for (let f = 0; f < 100; f++) { k.spinT = Math.max(0, k.spinT - DT); AN.step(R.A, k, DT, ctxOf()); if (f === 18) shot(R, k, `${id}_flail`, ['front34'], W, H, { spin: -0.4, fit: true }); if (f === 70) shot(R, k, `${id}_dizzy`, ['front34'], W, H, { fit: true }); } }
    { const R = rig(id), k = kk(); k.speed = 0; for (let f = 0; f < 70; f++) AN.step(R.A, k, DT, ctxOf({ results: -1 })); shot(R, k, `${id}_slump`, ['front34'], W, H, { fit: true }); } } }
if (mode === 'clip_hop') { // 30 fps: cruise, hop into a drift (sparks are not drawn), hold, release (wheelie), a ramp jump and its landing
  const W = 640, H = 360, R = rig('jawbreaker'), S = simKart(); S.k.speed = SIM.T.vmax * 0.95; let fr = 0, jump = null;
  for (let f = 0; f < 540; f++) { const t = f / 60; let inp = { accel: true, analog: true, steer: 0 }; const k = S.k;
    if (t >= 1 && t < 3.6) inp = { accel: true, analog: true, drift: true, steer: t < 1.12 ? 1 : 0.7 }; if (t >= 5.2 && t < 6.6) inp = { accel: true, analog: true, drift: true, steer: t < 5.32 ? -1 : -0.6 };
    if (t >= 7.4 && !jump) { jump = { on: true }; k.jump = true; k.vy = 9; k.y = 0.05; }
    if (jump && jump.on) { k.vy -= 24 * DT; k.y += k.vy * DT; k.x += k.speed * DT; if (k.y <= 0) { k.y = 0; k.jump = false; k.vy = 0; jump.on = false; AN.event(R.A, 'jumpLand', k); } AN.step(R.A, k, DT, ctxOf()); }
    else S.step(R, inp);
    if (f % 2 === 0) { pose(R, k, { height: k.y, spin: -SIM.angDiff(k.heading, k.travel) }); const T = tris(R.root), ey = 3.35 + k.y * 0.45; // the camera follows the travel line (as in the game), the kart turns by its slip angle
      const vv = { ex: -6.55, ey, ez: 0, tx: 13.45, ty: ey - 20 * Math.tan(9.3 * D), tz: 0, fov: 57 };
      save(`${out}/clip_${String(fr++).padStart(4, '0')}.ppm`, render(T, vv, W, H, { groundX: k.x }), W, H); } }
  console.log('frames', fr); }
if (mode === 'clip_heroes') { // 30 fps: each hero's signature move, 1.25 s each (one loop: the move and the rest after it)
  const W = 480, H = 360; let fr = 0;
  for (const id of RA.RACER_IDS) { const R = rig(id), k = { speed: 0, mode: 'grip', steer: 0, jump: false, air: 0, vy: 0, y: 0, ground: 0, boostT: 0, spinT: 0 };
    for (let f = 0; f < 75; f++) { AN.step(R.A, k, DT, ctxOf({ results: 1 })); if (f % 2 === 0) { pose(R, k); save(`${out}/clip_${String(fr++).padStart(4, '0')}.ppm`, render(tris(R.root), VIEW.front34, W, H), W, H); fs.appendFileSync(`${out}/clip_labels.txt`, `${fr - 1} ${R.racer.userData.name}\n`); } } }
  console.log('frames', fr); }
fs.writeFileSync(`${out}/index.json`, JSON.stringify(index)); console.log(mode, 'done', index.length);
