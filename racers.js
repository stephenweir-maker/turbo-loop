// Original animal racers for Turbo Loop. Each builder returns a THREE.Group: kart + driver, +x forward, ground at y = 0.
// Built only from primitives, so the same code runs in the game and in the soft renderer (design/studio.js).
// Contract (used by game.html): userData = { kart, wheels[] (userData.front, .spin, .r), driver, head, steer (turns with
// the stick), exhausts [[x,y,z]] in kart space, colors {main, trim}, name, animal, kartName, cls }.
'use strict';
function makeKit(THREE) {
  const PI = Math.PI, mats = new Map(), geos = new Map();
  const mat = (c, basic) => { const k = (basic ? 'b' : 'l') + c; let m = mats.get(k); if (!m) mats.set(k, m = basic ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c })); return m; };
  const geo = (k, f) => { let g = geos.get(k); if (!g) geos.set(k, g = f()); return g; };
  const S = (r, w = 14, h = 10) => geo(`S${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h));
  const Cy = (a, b, h, s = 12) => geo(`C${a},${b},${h},${s}`, () => new THREE.CylinderGeometry(a, b, h, s));
  const Bx = (x, y, z) => geo(`B${x},${y},${z}`, () => new THREE.BoxGeometry(x, y, z));
  const Tr = (R, t, a = 6, b = 16, arc = 2 * PI) => geo(`T${R},${t},${a},${b},${arc}`, () => new THREE.TorusGeometry(R, t, a, b, arc));
  const Co = (r, h, s = 10) => geo(`O${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
  const add = (p, g, c, x, y, z, sx, sy, sz, rx, ry, rz, basic) => {
    const m = new THREE.Mesh(g, typeof c === 'number' ? mat(c, basic) : c); m.position.set(x, y, z);
    if (sx != null) m.scale.set(sx, sy, sz); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0); p.add(m); return m; };
  const grp = (p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); p.add(g); return g; };
  // a cylinder from point a to point b (radius ra at a, rb at b)
  const limb = (p, a, b, ra, c, rb) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
    const m = add(p, Cy(rb == null ? ra : rb, ra, L, 8), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    m.rotation.set(0, Math.atan2(dz, -dx), Math.acos(Math.max(-1, Math.min(1, dy / L))), 'YZX'); return m; };
  const WHITE = 0xffffff, PUPIL = 0x1b1030, DARK = 0x2a2a38, CHROME = 0xc9d2dc, TYRE = 0x26262e, TREAD = 0x3c3c48;
  // big mascot eyes. o: { x, y, z (half spacing), r, iris, lid (colour), lidK (0 open .. 1 shut), brow (colour), browTilt (+ = determined), yaw }
  const eyes = (head, o) => { for (const s of [-1, 1]) {
    const e = grp(head, o.x, o.y, s * o.z, 0, -s * (o.yaw == null ? 0.3 : o.yaw), 0), r = o.r;
    add(e, S(r, 16, 12), WHITE, 0, 0, 0, 0.72, 1.1, 1);
    if (o.iris) add(e, S(r * 0.7, 14, 10), o.iris, r * 0.36, 0, 0, 0.62, 1.06, 1);
    add(e, S(r * 0.5, 12, 10), PUPIL, r * 0.52, 0, 0, 0.58, 1.04, 1);
    add(e, S(r * 0.17, 6, 5), WHITE, r * 0.75, r * 0.36, -s * r * 0.2, 1, 1, 1, 0, 0, 0, true);
    if (o.lid != null) add(e, S(r * 1.08, 14, 10), o.lid, 0.012, r * (0.95 - (o.lidK || 0.4) * 0.9), 0, 0.8, 0.62, 1.07);
    if (o.brow != null) add(e, Bx(r * 0.45, r * 0.26, r * 1.35), o.brow, r * 0.2, r * 1.28, 0, 1, 1, 1, -s * (o.browTilt || 0), 0, 0);
  } };
  // a small smile (lower half-ring) on a face looking down +x
  const smile = (head, x, y, R, c, t) => add(head, Tr(R, t || 0.016, 4, 10, PI), c || 0x2a1c18, x, y, 0, 1, 1, 1, PI, PI / 2, 0);
  // wheels. list [[x, z, r]], o: { w width, tyre, rim, cap, spoke, seg (tyre sides: 8 = chunky off-road), whitewall }
  const wheels = (kart, list, o) => list.map(([x, z, r]) => {
    const w = grp(kart, x, r, z), sp = grp(w), W = o.w || 0.34, sd = Math.sign(z);
    add(sp, Cy(r, r, W, o.seg || 18), o.tyre || TYRE, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0);
    add(sp, Cy(r * 0.94, r * 0.94, W + 0.02, o.seg || 18), TREAD, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0);
    if (o.whitewall) add(sp, Tr(r * 0.76, r * 0.07, 6, 20), WHITE, 0, 0, sd * (W / 2 + 0.005));
    add(sp, Cy(r * 0.58, r * 0.58, W + 0.03, 14), o.rim, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0);
    for (const a of [0, PI / 2]) add(sp, Bx(r * 1.08, r * 0.15, 0.03), o.spoke || o.cap, 0, 0, sd * (W / 2 + 0.02), 1, 1, 1, 0, 0, a);
    add(sp, Cy(r * 0.2, r * 0.2, W + 0.07, 10), o.cap, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0);
    w.userData = { front: x > 0, spin: sp, r }; return w; });
  // steering wheel on a column; returns the group that turns with the stick (its x axis is the column axis)
  const steering = (kart, o) => {
    const t = o.tilt == null ? 0.55 : o.tilt; limb(kart, [o.x + 0.24, o.y - 0.32, 0], [o.x, o.y, 0], 0.035, o.col || DARK);
    const base = grp(kart, o.x, o.y, 0, 0, 0, t), turn = grp(base);
    add(turn, Tr(o.r, 0.04, 6, 18), o.c, 0, 0, 0, 1, 1, 1, 0, PI / 2, 0);
    add(turn, Bx(0.03, o.r * 1.9, 0.045), o.c2 || o.c, 0, 0, 0); add(turn, Cy(0.05, 0.05, 0.05, 10), o.c2 || o.c, 0.01, 0, 0, 1, 1, 1, 0, 0, PI / 2);
    turn.userData.base = { x: o.x, y: o.y, t }; return turn; };
  // arms from the shoulders to hands gripping the wheel at ten-to-two; the hands ride on the wheel so they turn with it
  const arms = (driver, turn, o) => {
    const b = turn.userData.base, r = o.grip || 0.16, ct = Math.cos(b.t), st = Math.sin(b.t), hg = turn.userData.hands || (turn.userData.hands = grp(turn)); // hands in their own group so a custom driver can hide them
    for (const s of [-1, 1]) {
      const lx = -0.05, ly = r * 0.45, lz = s * r * 0.88;
      add(hg, S(o.handR || 0.11, 10, 8), o.hand, lx, ly, lz, ...(o.handS || [1, 1, 1]));
      const hx = b.x + lx * ct - ly * st - driver.position.x, hy = b.y + lx * st + ly * ct - driver.position.y;
      const sh = [o.sh[0], o.sh[1], s * o.sh[2]];
      limb(driver, sh, [hx - 0.04, hy, lz], o.armR || 0.09, o.sleeve, (o.armR || 0.09) * 0.85);
      add(driver, S((o.armR || 0.09) * 1.15, 10, 8), o.sleeve, ...sh);
    } };
  // exhaust pipe from a (front) to b (open end); the flame comes out of b
  const ex = [];
  const pipe = (kart, a, b, r, c) => { limb(kart, a, b, r, c || CHROME, r * 1.15); add(kart, Cy(r * 1.2, r * 1.2, 0.05, 10), DARK, ...b, 1, 1, 1, 0, 0, PI / 2); ex.push(b.slice()); };
  const finish = (g, kart, driver, head, turn, wh, meta) => {
    const s = { light: 0.92, medium: 1, heavy: 1.1 }[meta.cls]; g.scale.set(s, s, s);
    g.userData = Object.assign({ kart, wheels: wh, driver, head, steer: turn, hands: turn.userData.hands || null, exhausts: ex }, meta); return g; };
  return { PI, S, Cy, Bx, Tr, Co, add, grp, limb, eyes, smile, wheels, steering, arms, pipe, finish, WHITE, DARK, CHROME, PUPIL };
}

// ---------- 01 Pip, red panda, all-rounder. Kart: the Leaflet (coral and cream, teal leaf badge)
function buildPip(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, add, grp, WHITE } = K;
  const CORAL = 0xe8503a, CREAM = 0xfff1d6, TEAL = 0x1fb5a8, DARK = 0x2a2a38, FUR = 0xc8532a, FUR2 = 0x7a2e18;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.7, 0.3, 1.0), CORAL, 0, 0.4, 0);
  add(kart, S(0.55), CORAL, 0.82, 0.38, 0, 1.0, 0.42, 0.95);
  add(kart, S(0.5), CREAM, 0.98, 0.47, 0, 0.75, 0.3, 0.8);
  add(kart, S(0.2), TEAL, 1.28, 0.5, 0, 0.35, 0.95, 0.62, 0, 0, 0.5);
  add(kart, Bx(0.12, 0.02, 0.02), 0x15786f, 1.34, 0.52, 0, 1, 1, 1, 0, 0, 0.5);
  add(kart, Bx(0.22, 0.16, 1.3), TEAL, 1.36, 0.25, 0);
  for (const z of [-0.62, 0.62]) { add(kart, S(0.4), CORAL, 0.05, 0.36, z, 1.6, 0.42, 0.42); add(kart, Bx(1.1, 0.05, 0.08), CREAM, 0.05, 0.47, z * 1.12); }
  add(kart, Bx(1.25, 0.06, 0.86), CREAM, -0.1, 0.57, 0);
  add(kart, Bx(0.18, 0.62, 0.78), DARK, -0.6, 0.85, 0, 1, 1, 1, 0, 0, 0.18);
  add(kart, Bx(0.55, 0.42, 0.8), 0x3a3a4c, -0.95, 0.66, 0);
  K.pipe(kart, [-1.08, 0.55, 0.3], [-1.42, 0.62, 0.3], 0.09);
  for (const z of [-0.42, 0.42]) add(kart, Bx(0.06, 0.34, 0.06), DARK, -1.12, 1.0, z);
  add(kart, Bx(0.34, 0.07, 1.4), TEAL, -1.14, 1.2, 0);
  for (const z of [-0.7, 0.7]) add(kart, Bx(0.3, 0.2, 0.05), TEAL, -1.14, 1.12, z);
  const wh = K.wheels(kart, [[0.78, 0.7, 0.27], [0.78, -0.7, 0.27], [-0.72, 0.74, 0.34], [-0.72, -0.74, 0.34]], { rim: 0xc9d2dc, cap: TEAL, spoke: TEAL });
  const turn = K.steering(kart, { x: 0.3, y: 0.95, r: 0.17, c: TEAL });
  const pip = grp(kart, -0.32, 0.6, 0);
  add(pip, Cy(0.3, 0.38, 0.6, 14), TEAL, 0, 0.3, 0);
  add(pip, Bx(0.04, 0.5, 0.06), CREAM, 0.33, 0.3, 0, 1, 1, 1, 0, 0, -0.08);
  add(pip, Tr(0.3, 0.09, 8, 18), CREAM, 0, 0.6, 0, 1, 0.8, 1, PI / 2, 0, 0);
  add(pip, Bx(0.24, 0.3, 0.12), CREAM, -0.22, 0.42, 0.18, 1, 1, 1, 0.2, 0, 0.3);
  K.arms(pip, turn, { sh: [0.1, 0.5, 0.3], sleeve: TEAL, hand: WHITE, handR: 0.12 });
  const head = grp(pip, 0.02, 1.02, 0);
  add(head, S(0.46, 20, 16), FUR, 0, 0, 0, 1, 0.92, 1.05);
  add(head, S(0.26, 16, 12), WHITE, 0.33, -0.13, 0, 0.75, 0.62, 1.15);
  add(head, S(0.07, 10, 8), DARK, 0.53, -0.07, 0); K.smile(head, 0.5, -0.17, 0.05, DARK);
  for (const z of [-1, 1]) {
    add(head, S(0.13, 12, 10), WHITE, 0.3, 0.15, z * 0.31, 0.6, 0.55, 1);
    add(head, S(0.11, 12, 10), FUR2, 0.36, -0.04, z * 0.2, 0.5, 1.1, 0.8);
    add(head, S(0.18, 12, 10), FUR, -0.05, 0.4, z * 0.33, 0.55, 0.95, 0.75, z * 0.35, 0, 0);
    add(head, S(0.12, 10, 8), WHITE, 0.03, 0.4, z * 0.33, 0.3, 0.8, 0.6, z * 0.35, 0, 0);
    add(head, S(0.16, 12, 10), WHITE, 0.25, -0.16, z * 0.26, 0.6, 0.55, 0.7);
  }
  K.eyes(head, { x: 0.36, y: 0.03, z: 0.18, r: 0.13, yaw: 0.25 });
  add(head, Tr(0.43, 0.035, 6, 24), DARK, -0.02, 0.17, 0, 1, 1, 1, PI / 2, 0, -0.35);
  for (const z of [-0.15, 0.15]) { add(head, Tr(0.1, 0.035, 6, 14), 0xc9d2dc, 0.34, 0.33, z, 1, 1, 1, 0, PI / 2, -0.35);
    add(head, Cy(0.09, 0.09, 0.03, 12), 0x63e6ff, 0.35, 0.33, z, 1, 1, 1, 0, 0, PI / 2 - 0.35, true); }
  for (let k = 0; k < 7; k++) { const a = k / 6; add(pip, S(0.17 - a * 0.04, 12, 10), k % 2 ? FUR2 : FUR, -0.55 - Math.sin(a * 1.6) * 0.35, 0.35 + a * 0.75, 0); }
  return K.finish(g, kart, pip, head, turn, wh, { id: 'pip', name: 'Pip', animal: 'red panda', kartName: 'Leaflet', cls: 'medium', colors: { main: CORAL, trim: TEAL } });
}

// ---------- 02 Marlo, sea otter, light. Kart: the Scallop (tangerine tub, scallop-shell nose, navy trim)
function buildMarlo(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, add, grp, WHITE } = K;
  const TANG = 0xff8a1e, NAVY = 0x22407e, SHELL = 0xfff0d4, SHELL2 = 0xf2c79c, FUR = 0x6e4426, FUR2 = 0x4a2c18, FACE = 0xe8d3b4, DARK = 0x2a2a38;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.55, 0.3, 0.95), TANG, -0.05, 0.4, 0);
  add(kart, S(0.5), TANG, -0.78, 0.42, 0, 0.6, 0.45, 0.95);
  add(kart, S(0.6), SHELL, 0.78, 0.43, 0, 1.05, 0.3, 1.0);                       // shell base
  for (let i = -3; i <= 3; i++) { const a = i * 0.27; add(kart, S(0.1, 10, 8), i % 2 ? SHELL2 : SHELL, 0.5 + 0.4 * Math.cos(a), 0.54 - Math.abs(i) * 0.012, 0.4 * Math.sin(a) * 1.15, 4.2, 0.8, 1.1, 0, -a, 0); }
  add(kart, S(0.12), SHELL2, 0.42, 0.53, 0, 1.4, 0.7, 1.6);                     // shell hinge
  add(kart, Bx(0.18, 0.14, 1.2), NAVY, 1.32, 0.24, 0);
  for (const z of [-0.6, 0.6]) { add(kart, S(0.38), NAVY, 0, 0.34, z, 1.45, 0.4, 0.42); add(kart, Bx(1.0, 0.04, 0.07), WHITE, 0, 0.44, z * 1.12); }
  add(kart, Bx(1.05, 0.06, 0.82), SHELL, -0.15, 0.57, 0);
  add(kart, Bx(0.16, 0.4, 0.74), NAVY, -0.62, 0.76, 0, 1, 1, 1, 0, 0, 0.18);
  add(kart, Bx(0.5, 0.4, 0.76), 0x3a3a4c, -0.97, 0.64, 0);
  for (const z of [-0.22, 0.22]) K.pipe(kart, [-1.1, 0.58, z], [-1.4, 0.66, z], 0.06);
  for (const z of [-0.4, 0.4]) add(kart, Bx(0.06, 0.3, 0.06), DARK, -1.12, 0.98, z);
  add(kart, Bx(0.3, 0.06, 1.25), NAVY, -1.14, 1.15, 0);
  for (const z of [-0.62, 0.62]) add(kart, Bx(0.28, 0.18, 0.05), TANG, -1.14, 1.08, z);
  const wh = K.wheels(kart, [[0.78, 0.68, 0.25], [0.78, -0.68, 0.25], [-0.72, 0.72, 0.31], [-0.72, -0.72, 0.31]], { rim: WHITE, cap: TANG, spoke: NAVY });
  const turn = K.steering(kart, { x: 0.3, y: 0.93, r: 0.16, c: NAVY });
  const d = grp(kart, -0.32, 0.6, 0);
  add(d, Cy(0.29, 0.36, 0.6, 14), WHITE, 0, 0.3, 0);
  for (const y of [0.1, 0.27, 0.44]) { const r = 0.36 - y / 0.6 * 0.07 + 0.008; add(d, Cy(r - 0.01, r, 0.07, 14), NAVY, 0, y, 0); }
  add(d, Tr(0.27, 0.06, 6, 16), FUR, 0, 0.6, 0, 1, 1, 1, PI / 2, 0, 0);
  K.arms(d, turn, { sh: [0.1, 0.48, 0.3], sleeve: FUR, hand: FUR2, handR: 0.1, armR: 0.085 });
  add(d, S(0.2, 12, 10), FUR, -0.78, 0.4, 0, 2.6, 0.6, 1.05, 0, 0, 0.1); add(d, S(0.12, 10, 8), FUR2, -1.28, 0.46, 0, 1.6, 0.65, 1.2, 0, 0, 0.1);       // flat paddle tail out the back
  const head = grp(d, 0.02, 1.0, 0);
  add(head, S(0.44, 20, 16), FUR, 0, 0, 0, 1, 0.92, 1.05);
  add(head, S(0.38, 18, 14), FACE, 0.14, 0.0, 0, 0.82, 0.92, 1.1);
  add(head, S(0.2, 12, 10), FACE, 0.3, 0.16, 0, 0.6, 0.55, 1.4);
  for (const z of [-1, 1]) {
    add(head, S(0.13, 12, 10), FACE, 0.38, -0.15, z * 0.08, 0.85, 0.72, 0.9);
    for (const k of [-1, 0, 1]) add(head, Bx(0.012, 0.012, 0.2), WHITE, 0.43, -0.13 + k * 0.035, z * 0.2, 1, 1, 1, 0, z * 0.25, k * 0.12);
    add(head, S(0.1, 10, 8), FUR, -0.05, 0.22, z * 0.39, 0.55, 0.85, 0.85);
    add(head, S(0.06, 8, 6), FUR2, -0.02, 0.22, z * 0.42, 0.4, 0.7, 0.7);
  }
  add(head, S(0.075, 10, 8), 0x2a1c18, 0.5, -0.07, 0, 0.8, 0.7, 1.3); K.smile(head, 0.48, -0.19, 0.05);
  K.eyes(head, { x: 0.33, y: 0.07, z: 0.17, r: 0.12, yaw: 0.25 });
  add(head, Tr(0.42, 0.03, 6, 24), NAVY, -0.03, 0.16, 0, 1, 1, 1, PI / 2, 0, -0.3);          // mask strap
  add(head, Bx(0.08, 0.17, 0.42), NAVY, 0.34, 0.3, 0, 1, 1, 1, 0, 0, -0.35);               // snorkel mask on the forehead
  add(head, Bx(0.03, 0.12, 0.34), 0x8fe3ff, 0.39, 0.31, 0, 1, 1, 1, 0, 0, -0.35, true);
  K.limb(head, [0.02, 0.08, 0.44], [-0.04, 0.66, 0.44], 0.035, 0xffd23a); add(head, S(0.05, 8, 6), 0xff5a2a, -0.04, 0.68, 0.44);
  return K.finish(g, kart, d, head, turn, wh, { id: 'marlo', name: 'Marlo', animal: 'sea otter', kartName: 'Scallop', cls: 'light', colors: { main: TANG, trim: NAVY } });
}

// ---------- 03 Gilly, seagull, light. Kart: the Updraft (sky blue, white swept wings, tail fin)
function buildGilly(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, WHITE } = K;
  const SKY = 0x37a6ee, YEL = 0xffc928, GREY = 0x9aa6b4, RED = 0xe23b3b, BLACK = 0x23232b, DARK = 0x2a2a38;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.55, 0.28, 0.85), SKY, -0.05, 0.4, 0);
  add(kart, Co(0.32, 0.95, 16), SKY, 1.15, 0.4, 0, 1, 1, 0.85, 0, 0, -PI / 2);
  add(kart, S(0.07), YEL, 1.62, 0.4, 0);
  add(kart, Bx(0.7, 0.02, 0.1), WHITE, 0.95, 0.55, 0, 1, 1, 1, 0, 0, -0.2);
  for (const s of [-1, 1]) { add(kart, S(0.36), SKY, 0.05, 0.34, s * 0.55, 1.4, 0.4, 0.4);
    const wg = grp(kart, -0.05, 0.55, s * 0.5, 0, -s * 0.45, 0);
    add(wg, Bx(0.7, 0.05, 0.45), WHITE, 0, 0, s * 0.2); add(wg, Bx(0.5, 0.055, 0.2), GREY, -0.06, 0, s * 0.48); add(wg, Bx(0.32, 0.06, 0.1), BLACK, -0.1, 0, s * 0.62); }
  add(kart, Bx(1.1, 0.06, 0.72), WHITE, -0.12, 0.56, 0);
  add(kart, Bx(0.15, 0.38, 0.7), SKY, -0.62, 0.75, 0, 1, 1, 1, 0, 0, 0.18);
  add(kart, Bx(0.48, 0.4, 0.72), 0x3a3a4c, -0.95, 0.65, 0);
  add(kart, Bx(0.42, 0.46, 0.09), SKY, -1.14, 1.04, 0, 1, 1, 1, 0, 0, 0.5);           // tail fin
  add(kart, Bx(0.22, 0.12, 0.1), WHITE, -1.3, 1.24, 0, 1, 1, 1, 0, 0, 0.5);
  add(kart, Bx(0.3, 0.04, 0.8), WHITE, -1.18, 0.86, 0);
  K.pipe(kart, [-1.12, 0.56, 0], [-1.42, 0.62, 0], 0.08);
  const wh = K.wheels(kart, [[0.78, 0.66, 0.24], [0.78, -0.66, 0.24], [-0.72, 0.7, 0.3], [-0.72, -0.7, 0.3]], { rim: WHITE, cap: SKY, spoke: YEL });
  const turn = K.steering(kart, { x: 0.3, y: 0.93, r: 0.16, c: GREY });
  const d = grp(kart, -0.3, 0.6, 0);
  add(d, Cy(0.28, 0.35, 0.6, 14), WHITE, 0, 0.3, 0);
  add(d, S(0.3, 14, 10), WHITE, 0.1, 0.3, 0, 0.85, 1.0, 1.0);
  add(d, S(0.3), GREY, -0.12, 0.36, 0, 0.75, 1.0, 1.15);
  add(d, Tr(0.25, 0.06, 6, 16), RED, 0, 0.6, 0, 1, 1, 1, PI / 2, 0, 0);
  add(d, Co(0.13, 0.22, 3), RED, 0.24, 0.47, 0, 1, 1, 1, 0, 0, PI);
  K.arms(d, turn, { sh: [0.08, 0.5, 0.28], sleeve: GREY, hand: BLACK, handR: 0.1, handS: [1.4, 0.7, 1] });
  for (const [z, c] of [[0, BLACK], [-0.13, WHITE], [0.13, WHITE]]) add(d, S(0.13), c, -0.6, 0.38, z, 2.1, 0.32, 0.9, 0, z * 1.5, 0.15);
  const head = grp(d, 0.04, 1.0, 0);
  add(head, S(0.4, 20, 16), WHITE, 0, 0, 0, 1.05, 0.95, 0.95);
  K.eyes(head, { x: 0.27, y: 0.07, z: 0.17, r: 0.12, iris: 0xffe066, brow: GREY, browTilt: 0.35, yaw: 0.3 });
  add(head, Co(0.1, 0.48, 12), YEL, 0.56, -0.06, 0, 0.72, 1, 0.78, 0, 0, -PI / 2);
  add(head, Co(0.035, 0.12, 8), YEL, 0.78, -0.1, 0, 1, 1, 0.9, 0, 0, PI - 0.5);
  add(head, Co(0.065, 0.32, 10), 0xf0b020, 0.5, -0.12, 0, 0.6, 1, 0.7, 0, 0, -PI / 2 - 0.08);
  add(head, S(0.035), RED, 0.63, -0.13, 0);
  add(head, S(0.17, 12, 10), WHITE, 0.16, -0.24, 0, 0.8, 0.6, 1.2);
  add(head, S(0.32), RED, -0.04, 0.26, 0, 1, 0.55, 1);                                       // cap, worn backwards
  add(head, Bx(0.3, 0.03, 0.3), RED, -0.38, 0.2, 0, 1, 1, 1, 0, 0, 0.12);
  add(head, S(0.04), WHITE, -0.04, 0.44, 0);
  return K.finish(g, kart, d, head, turn, wh, { id: 'gilly', name: 'Gilly', animal: 'seagull', kartName: 'Updraft', cls: 'light', colors: { main: SKY, trim: YEL } });
}

// ---------- 04 Pebble, penguin, light. Kart: the Sherbet (pink gumdrop with white icing, ice-block engine)
function buildPebble(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, WHITE } = K;
  const PINK = 0xff5fa2, PINK2 = 0xd93c80, ICE = 0xbfe9ff, CYAN = 0x4fc6f5, BLACK = 0x23263a, ORANGE = 0xff9a2a, DARK = 0x2a2a38;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, S(0.62, 20, 14), PINK, 0, 0.42, 0, 1.45, 0.42, 0.86);
  add(kart, S(0.45), PINK, 0.85, 0.38, 0, 0.9, 0.4, 0.95);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; const x = Math.cos(a) * 0.82, z = Math.sin(a) * 0.49;
    add(kart, S(0.085, 10, 8), WHITE, x, 0.53, z, 1, 1.2, 1); if (i % 3 === 0) add(kart, S(0.05, 8, 6), WHITE, x * 1.03, 0.45, z * 1.06, 1, 1.8, 1); }
  add(kart, Bx(0.95, 0.06, 0.7), 0xdff6ff, -0.12, 0.64, 0);
  add(kart, Bx(0.18, 0.14, 1.1), CYAN, 1.26, 0.24, 0);
  add(kart, Bx(0.15, 0.45, 0.68), PINK2, -0.6, 0.86, 0, 1, 1, 1, 0, 0, 0.18);
  add(kart, Bx(0.5, 0.42, 0.7), ICE, -0.95, 0.68, 0);
  add(kart, Bx(0.52, 0.04, 0.72), WHITE, -0.95, 0.9, 0);
  for (const z of [-0.2, 0.2]) K.pipe(kart, [-1.12, 0.56, z], [-1.4, 0.63, z], 0.065);
  for (const z of [-0.4, 0.4]) add(kart, Bx(0.06, 0.3, 0.06), DARK, -1.1, 1.05, z);
  add(kart, Bx(0.3, 0.06, 1.2), PINK2, -1.12, 1.22, 0);
  add(kart, S(0.07), WHITE, -1.12, 1.3, 0.6); add(kart, S(0.07), WHITE, -1.12, 1.3, -0.6);
  const wh = K.wheels(kart, [[0.78, 0.68, 0.24], [0.78, -0.68, 0.24], [-0.72, 0.72, 0.3], [-0.72, -0.72, 0.3]], { rim: WHITE, cap: PINK, spoke: CYAN });
  const turn = K.steering(kart, { x: 0.3, y: 0.95, r: 0.16, c: CYAN });
  const d = grp(kart, -0.3, 0.62, 0);
  add(d, S(0.42, 18, 14), BLACK, 0, 0.35, 0, 0.85, 1.05, 0.95);
  add(d, S(0.36, 16, 12), WHITE, 0.12, 0.33, 0, 0.7, 0.95, 0.82);
  add(d, Tr(0.26, 0.08, 6, 16), PINK, 0, 0.66, 0, 1, 1, 1, PI / 2, 0, 0);
  add(d, Bx(0.3, 0.1, 0.14), PINK, -0.3, 0.55, 0.2, 1, 1, 1, 0, 0.3, 0.35);
  K.arms(d, turn, { sh: [0.06, 0.48, 0.3], sleeve: BLACK, hand: BLACK, handR: 0.1, handS: [1.3, 0.6, 1], armR: 0.08 });
  const head = grp(d, 0.03, 1.0, 0);
  add(head, S(0.42, 20, 16), BLACK, 0, 0, 0, 1, 0.95, 1);
  add(head, S(0.33, 16, 12), WHITE, 0.16, -0.06, 0, 0.75, 0.85, 1.1);
  K.eyes(head, { x: 0.33, y: 0.03, z: 0.15, r: 0.12, yaw: 0.22 });
  add(head, Co(0.08, 0.2, 10), ORANGE, 0.47, -0.08, 0, 1, 1, 1.2, 0, 0, -PI / 2);
  for (const z of [-1, 1]) add(head, S(0.06), 0xff9ec4, 0.32, -0.13, z * 0.23);
  const hat = grp(head, -0.05, 0.22, 0, 0, 0, 0.3);
  add(hat, S(0.42, 18, 12), CYAN, 0, 0.04, 0, 1, 0.6, 1);
  add(hat, Tr(0.39, 0.07, 6, 20), WHITE, 0, -0.04, 0, 1, 1, 1, PI / 2, 0, 0);
  add(hat, S(0.12), WHITE, -0.02, 0.32, 0);
  return K.finish(g, kart, d, head, turn, wh, { id: 'pebble', name: 'Pebble', animal: 'penguin', kartName: 'Sherbet', cls: 'light', colors: { main: PINK, trim: CYAN } });
}

// ---------- 05 Dash, hare, medium. Kart: the Hop Rod (violet hot rod, chrome engine, whitewall tyres, lime chevrons)
function buildDash(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, add, grp, WHITE } = K;
  const VIO = 0x7b4ae0, VIO2 = 0x5a32b0, LIME = 0xa8e636, FUR = 0xc9a477, CREAM = 0xf3e6cc, PINKE = 0xf2a0a8, TIP = 0x3a2a22, DARK = 0x2a2a38, CHROME = 0xc9d2dc;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.9, 0.24, 0.8), VIO, 0.05, 0.4, 0);
  add(kart, Bx(0.7, 0.18, 0.75), VIO, 1.15, 0.36, 0, 1, 1, 1, 0, 0, -0.12);
  add(kart, Bx(0.1, 0.16, 0.76), LIME, 1.5, 0.3, 0);
  for (const x of [0.62, 0.88, 1.14]) for (const s of [-1, 1]) add(kart, Bx(0.3, 0.02, 0.07), LIME, x, 0.53 - (x - 0.6) * 0.12, s * 0.1, 1, 1, 1, 0, s * 0.6, 0);
  for (const s of [-1, 1]) K.pipe(kart, [0.25, 0.3, s * 0.48], [-1.15, 0.3, s * 0.48], 0.055);
  add(kart, Bx(1.1, 0.06, 0.72), DARK, -0.12, 0.54, 0);
  add(kart, Bx(0.15, 0.55, 0.7), DARK, -0.6, 0.82, 0, 1, 1, 1, 0, 0, 0.18);
  add(kart, Bx(0.48, 0.32, 0.52), CHROME, -0.92, 0.68, 0);
  for (const [x, z] of [[-0.82, -0.14], [-0.82, 0.14], [-1.02, -0.14], [-1.02, 0.14]]) add(kart, Cy(0.055, 0.045, 0.2, 10), CHROME, x, 0.92, z);
  for (const z of [-0.45, 0.45]) add(kart, Bx(0.06, 0.45, 0.06), DARK, -1.18, 1.05, z);
  add(kart, Bx(0.36, 0.06, 1.3), VIO2, -1.2, 1.28, 0);
  for (const z of [-0.66, 0.66]) add(kart, Bx(0.34, 0.24, 0.05), LIME, -1.2, 1.2, z);
  const wh = K.wheels(kart, [[0.88, 0.6, 0.22], [0.88, -0.6, 0.22], [-0.78, 0.74, 0.4], [-0.78, -0.74, 0.4]], { rim: CHROME, cap: LIME, spoke: VIO2, whitewall: true });
  const turn = K.steering(kart, { x: 0.3, y: 0.92, r: 0.16, c: LIME });
  const d = grp(kart, -0.3, 0.58, 0);
  add(d, Cy(0.28, 0.34, 0.6, 14), VIO, 0, 0.3, 0);
  add(d, Bx(0.04, 0.5, 0.08), LIME, 0.31, 0.3, 0, 1, 1, 1, 0, 0, -0.08);
  add(d, Tr(0.24, 0.07, 6, 16), CREAM, 0, 0.6, 0, 1, 1, 1, PI / 2, 0, 0);
  K.arms(d, turn, { sh: [0.08, 0.5, 0.29], sleeve: FUR, hand: CREAM, handR: 0.1, armR: 0.08 });
  const head = grp(d, 0.04, 1.0, 0);
  add(head, S(0.4, 20, 16), FUR, 0, 0, 0, 1.05, 0.95, 0.95);
  for (const z of [-1, 1]) add(head, S(0.13, 12, 10), CREAM, 0.33, -0.14, z * 0.07, 0.8, 0.75, 0.85);
  add(head, S(0.05), 0xe86a7a, 0.45, -0.07, 0, 1, 0.8, 1.2);
  for (const z of [-0.025, 0.025]) add(head, Bx(0.03, 0.07, 0.045), WHITE, 0.45, -0.27, z);
  K.eyes(head, { x: 0.29, y: 0.07, z: 0.16, r: 0.13, iris: 0x58b83a, brow: TIP, browTilt: 0.3, yaw: 0.28 });
  add(head, Tr(0.335, 0.055, 6, 24), LIME, -0.02, 0.24, 0, 1, 1, 1, PI / 2, 0, 0.12);
  for (const s of [-1, 1]) {
    const ear = grp(head, -0.06, 0.28, s * 0.14, s * 0.18, 0, 0.22);
    add(ear, S(0.13, 12, 10), FUR, 0, 0.3, 0, 0.42, 2.4, 0.95);
    add(ear, S(0.1, 10, 8), PINKE, 0.035, 0.28, 0, 0.3, 2.1, 0.75);
    if (s > 0) { const tip = grp(ear, 0, 0.55, 0, 0, 0, 1.0); add(tip, S(0.12, 10, 8), FUR, 0, 0.12, 0, 0.42, 1.4, 0.95); add(tip, S(0.1, 8, 6), TIP, 0, 0.24, 0, 0.45, 0.8, 1.05); }
    else add(ear, S(0.12, 10, 8), TIP, 0, 0.6, 0, 0.45, 0.9, 1.0);
  }
  return K.finish(g, kart, d, head, turn, wh, { id: 'dash', name: 'Dash', animal: 'hare', kartName: 'Hop Rod', cls: 'medium', colors: { main: VIO, trim: LIME } });
}

// ---------- 06 Bruno, brown bear, heavy. Kart: the Timberline (forest green 4x4, log pods, plank deck, amber lamps)
function buildBruno(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, WHITE } = K;
  const FOR = 0x2f8a46, FOR2 = 0x23683a, WOOD = 0x9a6a3a, WOOD2 = 0x7a5028, RING = 0xd9b07a, AMBER = 0xffb22e, DARK = 0x2a2a38, CHROME = 0xc9d2dc;
  const FUR = 0x8a5a34, FUR2 = 0x5e3a1e, TAN = 0xd9b48a, RED = 0xc8322e, RED2 = 0x7a1c1c;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.75, 0.34, 1.05), FOR, -0.05, 0.47, 0);
  add(kart, Bx(0.55, 0.36, 0.98), FOR, 1.08, 0.47, 0);
  add(kart, Bx(0.04, 0.22, 0.6), DARK, 1.36, 0.47, 0);
  for (const z of [-0.34, 0.34]) add(kart, Cy(0.1, 0.1, 0.05, 14), AMBER, 1.37, 0.52, z, 1, 1, 1, 0, 0, PI / 2, true);
  for (const y of [0.3, 0.52]) { add(kart, Cy(0.07, 0.07, 1.3, 10), WOOD, 1.5, y, 0, 1, 1, 1, PI / 2, 0, 0); for (const z of [-0.65, 0.65]) add(kart, Cy(0.06, 0.06, 0.02, 10), RING, 1.5, y, z, 1, 1, 1, PI / 2, 0, 0); }
  for (const z of [-0.3, 0.3]) add(kart, Bx(0.2, 0.08, 0.06), DARK, 1.42, 0.41, z);
  add(kart, S(0.09, 10, 8), AMBER, 1.0, 0.66, 0, 1, 0.25, 1.15); for (const z of [-0.09, 0, 0.09]) add(kart, S(0.035, 8, 6), AMBER, 1.1, 0.66, z, 1, 0.3, 1);
  for (const z of [-0.64, 0.64]) { add(kart, Cy(0.2, 0.2, 0.85, 12), WOOD, 0.05, 0.4, z, 1, 1, 1, 0, 0, PI / 2); for (const x of [-0.375, 0.475]) add(kart, Cy(0.17, 0.17, 0.02, 12), RING, x, 0.4, z, 1, 1, 1, 0, 0, PI / 2); }
  for (const [z, c] of [[-0.31, WOOD], [0, WOOD2], [0.31, WOOD]]) add(kart, Bx(1.15, 0.05, 0.29), c, -0.1, 0.66, z);
  add(kart, Bx(0.2, 0.7, 0.9), FOR2, -0.6, 0.96, 0, 1, 1, 1, 0, 0, 0.15);
  add(kart, Bx(0.6, 0.45, 0.9), DARK, -1.0, 0.75, 0);
  add(kart, Cy(0.08, 0.08, 0.75, 10), CHROME, -1.0, 1.3, 0.34); add(kart, Cy(0.095, 0.095, 0.06, 10), DARK, -1.0, 1.68, 0.34); K.pipe(kart, [-1.0, 1.66, 0.34], [-1.1, 1.66, 0.34], 0.08);
  add(kart, Tr(0.22, 0.09, 8, 16), 0x26262e, -1.36, 0.8, -0.12, 1, 1, 1, 0, PI / 2, 0); add(kart, Cy(0.12, 0.12, 0.1, 10), FOR2, -1.36, 0.8, -0.12, 1, 1, 1, 0, 0, PI / 2);
  const wh = K.wheels(kart, [[0.85, 0.78, 0.32], [0.85, -0.78, 0.32], [-0.8, 0.84, 0.41], [-0.8, -0.84, 0.41]], { rim: 0x5a5a66, cap: AMBER, spoke: AMBER, seg: 9, w: 0.42 });
  const turn = K.steering(kart, { x: 0.32, y: 1.0, r: 0.18, c: WOOD2 });
  const d = grp(kart, -0.3, 0.66, 0);
  add(d, Cy(0.36, 0.44, 0.66, 14), RED, 0, 0.33, 0);
  for (const y of [0.18, 0.44]) { const r = 0.44 - y / 0.66 * 0.08 + 0.01; add(d, Cy(r - 0.012, r, 0.06, 14), RED2, 0, y, 0); }
  add(d, Bx(0.04, 0.6, 0.1), RED2, 0.4, 0.33, 0, 1, 1, 1, 0, 0, -0.1);
  add(d, Co(0.14, 0.16, 3), 0xf0e6d6, 0.32, 0.6, 0, 1, 1, 1, 0, 0, PI);
  K.arms(d, turn, { sh: [0.1, 0.52, 0.37], sleeve: RED, hand: FUR2, handR: 0.14, armR: 0.11 });
  const head = grp(d, 0.02, 1.12, 0);
  add(head, S(0.52, 20, 16), FUR, 0, 0, 0, 1, 0.92, 1.02);
  add(head, S(0.25, 16, 12), TAN, 0.38, -0.15, 0, 0.9, 0.75, 1.1);
  add(head, S(0.1, 10, 8), 0x231816, 0.58, -0.06, 0, 1, 0.7, 1.25);
  add(head, Bx(0.015, 0.07, 0.015), 0x231816, 0.575, -0.15, 0); K.smile(head, 0.565, -0.19, 0.07, 0x231816, 0.018);
  for (const s of [-1, 1]) { add(head, S(0.15, 12, 10), FUR, -0.02, 0.4, s * 0.36, 0.5, 1, 1); add(head, S(0.1, 10, 8), TAN, 0.04, 0.39, s * 0.36, 0.35, 0.75, 0.75); }
  K.eyes(head, { x: 0.42, y: 0.1, z: 0.2, r: 0.105, brow: FUR2, browTilt: 0.04, yaw: 0.3 });
  return K.finish(g, kart, d, head, turn, wh, { id: 'bruno', name: 'Bruno', animal: 'brown bear', kartName: 'Timberline', cls: 'heavy', colors: { main: FOR, trim: AMBER } });
}

// ---------- 07 Tusk, walrus, heavy. Kart: the Big Tug (navy tugboat hull, red waterline, portholes, funnel, bow fender)
function buildTusk(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, WHITE } = K;
  const NAVY = 0x1f3a78, NAVY2 = 0x16295a, RED = 0xd7372f, OFF = 0xf4f4f0, BRASS = 0xd8a640, GLASS = 0x8fd8ff, BLACK = 0x23232b;
  const SKIN = 0xc48a72, PAD = 0xe6c0a4, IVORY = 0xfff1d2, YEL = 0xffc61f;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.7, 0.4, 1.05), NAVY, -0.05, 0.5, 0);
  add(kart, S(0.6, 18, 12), NAVY, 0.82, 0.5, 0, 0.95, 0.45, 0.88);
  add(kart, Bx(1.72, 0.08, 1.07), RED, -0.05, 0.33, 0); add(kart, S(0.61, 18, 12), RED, 0.82, 0.33, 0, 0.95, 0.07, 0.885);
  add(kart, Cy(0.13, 0.13, 0.85, 12), BLACK, 1.36, 0.42, 0, 1, 1, 1, PI / 2, 0, 0);
  add(kart, Bx(1.3, 0.06, 0.95), OFF, -0.1, 0.73, 0);
  for (const s of [-1, 1]) { for (const x of [-0.55, -0.15, 0.25]) add(kart, Cy(0.02, 0.02, 0.18, 6), OFF, x, 0.84, s * 0.46); add(kart, Bx(0.85, 0.03, 0.03), OFF, -0.15, 0.93, s * 0.46);
    for (const x of [0.22, -0.16]) { add(kart, Tr(0.075, 0.025, 6, 14), BRASS, x, 0.5, s * 0.53); add(kart, Cy(0.06, 0.06, 0.02, 12), GLASS, x, 0.5, s * 0.525, 1, 1, 1, PI / 2, 0, 0, true); } }
  add(kart, Bx(0.6, 0.45, 0.9), NAVY2, -1.0, 0.75, 0);
  add(kart, Cy(0.18, 0.21, 0.55, 14), RED, -0.98, 1.22, 0); add(kart, Cy(0.185, 0.185, 0.12, 14), BLACK, -0.98, 1.47, 0); add(kart, Cy(0.19, 0.19, 0.06, 14), OFF, -0.98, 1.36, 0);
  add(kart, Tr(0.2, 0.06, 8, 18), OFF, -1.33, 0.75, 0, 1, 1, 1, 0, PI / 2, 0);
  for (const a of [0.8, 2.4, 3.9, 5.5]) add(kart, Bx(0.08, 0.07, 0.14), RED, -1.33, 0.75 + Math.sin(a) * 0.2, Math.cos(a) * 0.2, 1, 1, 1, a, 0, 0);
  for (const z of [-0.3, 0.3]) K.pipe(kart, [-1.15, 0.42, z], [-1.42, 0.45, z], 0.075);
  const wh = K.wheels(kart, [[0.85, 0.8, 0.32], [0.85, -0.8, 0.32], [-0.8, 0.84, 0.41], [-0.8, -0.84, 0.41]], { rim: OFF, cap: RED, spoke: NAVY2, w: 0.4 });
  const turn = K.steering(kart, { x: 0.34, y: 1.04, r: 0.18, c: BRASS, c2: 0x8a5a2a });
  const d = grp(kart, -0.3, 0.72, 0);
  add(d, Cy(0.4, 0.5, 0.62, 14), YEL, 0, 0.31, 0);
  for (const y of [0.18, 0.32, 0.46]) add(d, S(0.035, 8, 6), NAVY, 0.45 - y * 0.1, y, 0);
  K.arms(d, turn, { sh: [0.1, 0.5, 0.42], sleeve: YEL, hand: SKIN, handR: 0.14, handS: [1.3, 0.6, 1], armR: 0.11 });
  const head = grp(d, 0.0, 1.06, 0);
  add(head, S(0.5, 20, 16), SKIN, 0, 0, 0, 0.95, 0.88, 1.1);
  for (const s of [-1, 1]) { add(head, S(0.25, 14, 10), PAD, 0.36, -0.18, s * 0.14, 0.85, 0.82, 0.92);
    for (const [y, z] of [[-0.12, 0.1], [-0.18, 0.16], [-0.22, 0.08]]) add(head, S(0.02, 6, 5), 0x5a3a2a, 0.54, y, s * z);
    add(head, S(0.035, 8, 6), 0x3a2418, 0.52, -0.03, s * 0.06);
    add(head, Co(0.075, 0.56, 10), IVORY, 0.47, -0.55, s * 0.13, 1, 1, 1, s * 0.1, 0, -0.1 + PI); }
  K.eyes(head, { x: 0.36, y: 0.13, z: 0.21, r: 0.09, lid: SKIN, lidK: 0.4, brow: 0xf2ece4, browTilt: -0.12, yaw: 0.35 });
  add(head, S(0.42, 18, 12), YEL, -0.04, 0.27, 0, 1.02, 0.55, 1.07);
  add(head, Cy(0.6, 0.64, 0.04, 22), YEL, -0.1, 0.18, 0, 1, 1, 1, 0, 0, 0.14);
  return K.finish(g, kart, d, head, turn, wh, { id: 'tusk', name: 'Tusk', animal: 'walrus', kartName: 'Big Tug', cls: 'heavy', colors: { main: NAVY, trim: RED } });
}

// ---------- 08 Rumble, rhino, heavy. Kart: the Dozer (hazard yellow, front blade with chevrons, roll cage, beacon)
function buildRumble(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, WHITE } = K;
  const HAZ = 0xffc21a, BLACK = 0x24242c, STEEL = 0x8d98a6, BEACON = 0xff7a1a, SKIN = 0x9a8f86, MUZ = 0xb8aca2, IVORY = 0xe9dcc2, VEST = 0xff7a1a;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.75, 0.38, 1.08), HAZ, -0.05, 0.47, 0);
  add(kart, Bx(0.55, 0.32, 1.0), HAZ, 0.95, 0.43, 0, 1, 1, 1, 0, 0, -0.1);
  const bl = grp(kart, 1.42, 0.42, 0, 0, 0, 0.18);
  add(bl, Bx(0.08, 0.42, 1.5), STEEL, 0, 0, 0); add(bl, Bx(0.16, 0.05, 1.5), STEEL, -0.03, 0.22, 0);
  for (let i = -2; i <= 2; i++) add(bl, Bx(0.02, 0.4, 0.11), BLACK, 0.045, 0, i * 0.3, 1, 1, 1, 0.6, 0, 0);
  for (const s of [-1, 1]) K.limb(kart, [1.05, 0.36, s * 0.42], [1.38, 0.36, s * 0.55], 0.05, STEEL);
  for (const s of [-1, 1]) for (const x of [-0.6, -0.3, 0.0, 0.3]) add(kart, Bx(0.09, 0.36, 0.02), BLACK, x, 0.47, s * 0.545, 1, 1, 1, 0, 0, 0.6);
  add(kart, Bx(1.15, 0.05, 0.9), BLACK, -0.1, 0.68, 0);
  add(kart, Bx(0.2, 0.62, 0.86), BLACK, -0.6, 0.98, 0, 1, 1, 1, 0, 0, 0.15);
  add(kart, Bx(0.6, 0.48, 0.92), STEEL, -1.02, 0.76, 0);
  for (const y of [0.66, 0.78, 0.9]) add(kart, Bx(0.02, 0.05, 0.6), BLACK, -1.33, y, 0);
  for (const s of [-1, 1]) K.limb(kart, [-0.78, 0.68, s * 0.48], [-0.78, 1.62, s * 0.48], 0.045, BLACK);
  add(kart, Bx(0.09, 0.09, 1.05), BLACK, -0.78, 1.62, 0); add(kart, Cy(0.08, 0.1, 0.06, 10), BLACK, -0.78, 1.69, 0); add(kart, S(0.1, 12, 8), BEACON, -0.78, 1.78, 0, 1, 1.3, 1, 0, 0, 0, true);
  add(kart, Cy(0.08, 0.08, 0.7, 10), BLACK, -1.08, 1.3, -0.34); K.pipe(kart, [-1.08, 1.63, -0.34], [-1.18, 1.63, -0.34], 0.08);
  const wh = K.wheels(kart, [[0.85, 0.8, 0.33], [0.85, -0.8, 0.33], [-0.8, 0.84, 0.42], [-0.8, -0.84, 0.42]], { rim: HAZ, cap: BLACK, spoke: BLACK, seg: 8, w: 0.44 });
  const turn = K.steering(kart, { x: 0.33, y: 1.02, r: 0.18, c: BLACK });
  const d = grp(kart, -0.3, 0.7, 0);
  add(d, Cy(0.4, 0.48, 0.64, 14), VEST, 0, 0.32, 0);
  for (const y of [0.16, 0.4]) { const r = 0.48 - y / 0.64 * 0.08 + 0.01; add(d, Cy(r - 0.01, r, 0.06, 14), 0xe8eef2, 0, y, 0); }
  K.arms(d, turn, { sh: [0.1, 0.52, 0.42], sleeve: SKIN, hand: 0x7e746c, handR: 0.14, armR: 0.12 });
  const head = grp(d, 0.02, 1.08, 0);
  add(head, S(0.46, 20, 16), SKIN, 0, 0, 0, 1, 0.9, 1);
  add(head, S(0.3, 16, 12), SKIN, 0.36, -0.14, 0, 1.1, 0.8, 0.95);
  add(head, S(0.2, 14, 10), MUZ, 0.6, -0.18, 0, 0.6, 0.7, 1.1);
  for (const s of [-1, 1]) add(head, S(0.03, 8, 6), 0x3a3030, 0.71, -0.12, s * 0.07);
  add(head, Co(0.13, 0.56, 12), IVORY, 0.64, 0.14, 0, 1, 1, 1, 0, 0, -0.38);
  add(head, Co(0.07, 0.2, 10), IVORY, 0.38, 0.2, 0, 1, 1, 1, 0, 0, -0.25);
  for (const s of [-1, 1]) { add(head, Co(0.1, 0.28, 8), SKIN, -0.14, 0.28, s * 0.44, 1, 1, 0.6, s * 0.85, 0, 0); add(head, Co(0.06, 0.18, 8), 0xd99a9a, -0.12, 0.28, s * 0.45, 0.6, 1, 0.3, s * 0.85, 0, 0); }
  K.eyes(head, { x: 0.33, y: 0.1, z: 0.24, r: 0.095, lid: SKIN, lidK: 0.5, brow: 0x5a5250, browTilt: 0.3, yaw: 0.35 });
  add(head, S(0.42, 18, 12), WHITE, -0.05, 0.3, 0, 1, 0.55, 1);
  add(head, Cy(0.5, 0.5, 0.03, 20), WHITE, 0.0, 0.24, 0);
  add(head, Bx(0.5, 0.06, 0.07), 0xdcdcdc, -0.05, 0.52, 0);
  return K.finish(g, kart, d, head, turn, wh, { id: 'rumble', name: 'Rumble', animal: 'rhino', kartName: 'Dozer', cls: 'heavy', colors: { main: HAZ, trim: BLACK } });
}

const RACERS = { pip: buildPip, marlo: buildMarlo, gilly: buildGilly, pebble: buildPebble, dash: buildDash, bruno: buildBruno, tusk: buildTusk, rumble: buildRumble };
const RACER_IDS = Object.keys(RACERS);
function buildRacer(id, THREE) { return (RACERS[id] || buildPip)(THREE); }
// ---------- custom racers (the owner's own models, e.g. from Tripo) ----------
// swapModel(racer, model, THREE, cfg) puts a model (a GLB scene) in place of the built-in racer.
//  cfg.part 'whole' (default): the model is the whole kart + racer. It is turned from glTF's +Z-forward to the kart's
//    +X-forward, scaled so its length matches the built-in kart (cfg.fit 'length' | 'width' | 'height'), stood on the
//    ground and centred where the built-in kart was. Everything built-in is hidden except objects tagged userData.keep
//    (the boost flames). Separate wheel meshes, if the model has them (names with wheel/tire/tyre), spin and the front
//    ones steer.
//  cfg.part 'driver': only the animal is replaced; it sits in the built-in kart, scaled to the built-in driver's height.
// Other cfg (all optional): height (m; with fit 'height' or part 'driver'), scale (extra multiplier), yaw (degrees),
// x / y / z (metres forward / up / sideways), head (bone name or RegExp for the head turn; default a bone called Head,
// else any head bone, else the last neck bone; models without bones just don't turn their head), wheels (RegExp).
function swapModel(racer, model, THREE, cfg) {
  cfg = cfg || {}; const U = racer.userData, whole = cfg.part !== 'driver', base = whole ? racer : U.driver; if (!base || !model) return null;
  racer.updateMatrixWorld(true);
  const boxIn = (root, skip) => { const inv = new THREE.Matrix4().copy(base.matrixWorld).invert(), b = new THREE.Box3(), v = new THREE.Vector3(), m = new THREE.Matrix4();
    root.updateMatrixWorld(true); root.traverse(o => { if (!o.isMesh || !o.geometry || (skip && skip(o))) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox;
      m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < 8; i++) { v.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(m); b.expandByPoint(v); } }); return b; };
  if (U.customModel) { U.customModel.parent.remove(U.customModel); U.customModel = null; for (const o of U.customHidden || []) o.visible = true; U.customHidden = null; }
  const keep = o => { for (let q = o; q && q !== racer; q = q.parent) if (q.userData && q.userData.keep) return true; return false; };
  const key = whole ? 'racerBox' : 'driverBox', ref = U[key] || (U[key] = boxIn(base, keep));   // built-in shape, measured once
  const holder = new THREE.Group(); holder.name = 'customModel'; base.add(holder); holder.add(model);
  holder.rotation.y = Math.PI / 2 + (cfg.yaw || 0) * Math.PI / 180;
  let mb = boxIn(holder); if (mb.isEmpty()) { base.remove(holder); return null; }
  const fit = whole ? (cfg.fit || (cfg.height ? 'height' : 'length')) : 'height', ax = fit === 'width' ? 'z' : fit === 'height' ? 'y' : 'x';
  const want = fit === 'height' && cfg.height ? cfg.height : ref.max[ax] - ref.min[ax];
  const s = want * (cfg.scale || 1) / Math.max(1e-6, mb.max[ax] - mb.min[ax]); holder.scale.setScalar(s);
  mb = boxIn(holder); const rc = ref.getCenter(new THREE.Vector3()), mc = mb.getCenter(new THREE.Vector3());
  holder.position.set(rc.x - mc.x + (cfg.x || 0), (whole ? 0 : ref.min.y) - mb.min.y + (cfg.y || 0), rc.z - mc.z + (cfg.z || 0));
  // hide the built-in parts (meshes only, so flames and other kept effects stay)
  const hidden = []; racer.traverse(o => { if (o.isMesh && o.visible && !keep(o) && !holder.getObjectById(o.id) && (whole || isUnder(o, U.driver) || isUnder(o, U.hands))) { o.visible = false; hidden.push(o); } });
  function isUnder(o, p) { for (let q = o; q; q = q.parent) if (q === p) return true; return false; }
  model.traverse(o => { if (o.isMesh) { o.castShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
  racer.updateMatrixWorld(true); const rq = new THREE.Quaternion(); racer.getWorldQuaternion(rq); const rqi = rq.clone().invert();
  const localAxes = o => { const bq = new THREE.Quaternion(); o.getWorldQuaternion(bq); const rel = rqi.clone().multiply(bq).invert(); return { up: new THREE.Vector3(0, 1, 0).applyQuaternion(rel).normalize(), fw: new THREE.Vector3(1, 0, 0).applyQuaternion(rel).normalize(), side: new THREE.Vector3(0, 0, 1).applyQuaternion(rel).normalize() }; };
  // head turn (rigged models)
  const bones = []; model.traverse(o => { if (o.isBone) bones.push(o); }); const nm = o => o.name || '', tip = /end|top|nub|tip/i;
  let hb = cfg.head ? bones.find(o => cfg.head instanceof RegExp ? cfg.head.test(nm(o)) : nm(o) === cfg.head) : null;
  if (!hb && !cfg.head) hb = bones.find(o => /(^|[:_ .|])head$/i.test(nm(o))) || bones.find(o => /head/i.test(nm(o)) && !tip.test(nm(o))) || bones.filter(o => /neck/i.test(nm(o)) && !tip.test(nm(o))).pop() || null;
  U.applyHead = null;
  if (hb) { const A = localAxes(hb), rest = hb.quaternion.clone(), qy = new THREE.Quaternion(), qr = new THREE.Quaternion();
    U.applyHead = (yaw, roll) => { qy.setFromAxisAngle(A.up, yaw || 0); qr.setFromAxisAngle(A.fw, roll || 0); hb.quaternion.copy(rest).multiply(qy).multiply(qr); }; }
  // separate wheel meshes (whole models): re-pivot each on its own centre so it can spin about the kart's side axis
  U.applyWheels = null; const wre = cfg.wheels || /wheel|tire|tyre/i, wl = [];
  if (whole) model.traverse(o => { if (o.isMesh && wre.test(nm(o)) && !o.isSkinnedMesh) wl.push(o); });
  if (wl.length >= 2) { const cw = [];
    for (const w of wl) { const c = new THREE.Box3().setFromObject(w).getCenter(new THREE.Vector3()), par = w.parent, pv = new THREE.Group(); pv.position.copy(par.worldToLocal(c.clone())); par.add(pv); pv.attach(w);
      const lc = racer.worldToLocal(c.clone()); cw.push({ pv, A: localAxes(pv), rest: pv.quaternion.clone(), front: false, x: lc.x }); }
    const mx = Math.max(...cw.map(q => q.x)), mn = Math.min(...cw.map(q => q.x)); for (const q of cw) q.front = q.x > (mx + mn) / 2;
    const qs = new THREE.Quaternion(), qt = new THREE.Quaternion();
    U.applyWheels = (ang, steer) => { for (const q of cw) { qs.setFromAxisAngle(q.A.side, ang); q.pv.quaternion.copy(q.rest); if (q.front) q.pv.quaternion.multiply(qt.setFromAxisAngle(q.A.up, steer || 0)); q.pv.quaternion.multiply(qs); } }; }
  let tris = 0; model.traverse(o => { if (o.isMesh && o.geometry) { const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  U.customModel = holder; U.customHidden = hidden; U.customInfo = { part: whole ? 'whole' : 'driver', tris: Math.round(tris), scale: s, head: hb ? hb.name : null, wheels: wl.length >= 2 ? wl.length : 0 }; return holder;
}
function swapDriver(racer, model, THREE, cfg) { return swapModel(racer, model, THREE, Object.assign({}, cfg, { part: 'driver' })); }
if (typeof module !== 'undefined') module.exports = { buildRacer, RACER_IDS, buildPip, swapModel, swapDriver };
