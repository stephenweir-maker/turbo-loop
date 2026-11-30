// Original action-hero animal racers for Turbo Loop (round 47). Each builder returns a THREE.Group: kart + driver, +x forward,
// ground at y = 0. Built only from primitives, so the same code runs in the game and in the soft renderer (design/studio.js).
// Contract (used by game.html): userData = { kart, wheels[] (userData.front, .spin, .r), driver, head, steer (turns with
// the stick), hands, exhausts [[x,y,z]] in kart space, colors {main, trim}, id, name, animal, hero, kartName, cls, lines }.
// Family kart game: no weapons anywhere. The action is in the attitude (belts, badges, hats, coats, gadgets, kart parts).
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
  // the point on an ellipsoid (radii R) in direction d: for spots, spikes and patches that sit on a head or body
  const surf = (R, dx, dy, dz) => { const n = Math.hypot(dx / R[0], dy / R[1], dz / R[2]) || 1; return [dx / n, dy / n, dz / n]; };
  const WHITE = 0xffffff, PUPIL = 0x1b1030, DARK = 0x2a2a38, CHROME = 0xc9d2dc, TYRE = 0x26262e, TREAD = 0x3c3c48;
  // big mascot eyes. o: { x, y, z (half spacing), r, iris, lid (colour), lidK (0 open .. 1 shut), brow (colour), browTilt (+ = determined), yaw, pupilS (pupil scale: depth, height, width) }
  const eyes = (head, o) => { for (const s of [-1, 1]) {
    const e = grp(head, o.x, o.y, s * o.z, 0, -s * (o.yaw == null ? 0.3 : o.yaw), 0), r = o.r, ps = o.pupilS || [0.58, 1.04, 1];
    add(e, S(r, 16, 12), WHITE, 0, 0, 0, 0.72, 1.1, 1);
    if (o.iris) add(e, S(r * 0.7, 14, 10), o.iris, r * 0.36, 0, 0, 0.62, 1.06, 1);
    add(e, S(r * 0.5, 12, 10), PUPIL, r * 0.52, 0, 0, ps[0], ps[1], ps[2]);
    add(e, S(r * 0.17, 6, 5), WHITE, r * 0.75, r * 0.36, -s * r * 0.2, 1, 1, 1, 0, 0, 0, true);
    if (o.lid != null) add(e, S(r * 1.08, 14, 10), o.lid, 0.012, r * (0.95 - (o.lidK || 0.4) * 0.9), 0, 0.8, 0.62, 1.07);
    if (o.brow != null) add(e, Bx(r * 0.45, r * 0.26, r * 1.35), o.brow, r * 0.2, r * 1.28, 0, 1, 1, 1, -s * (o.browTilt || 0), 0, 0);
  } };
  // a small smile (lower half-ring) on a face looking down +x
  const smile = (head, x, y, R, c, t) => add(head, Tr(R, t || 0.016, 4, 10, PI), c || 0x2a1c18, x, y, 0, 1, 1, 1, PI, PI / 2, 0);
  // wheels. list [[x, z, r]], o: { w width, tyre, tread, rim, cap, spoke, spokes (angles), spokeL (spoke length / r), seg (8 = chunky off-road), whitewall, ring (felloe colour) }
  const wheels = (kart, list, o) => list.map(([x, z, r]) => {
    const w = grp(kart, x, r, z), sp = grp(w), W = o.w || 0.34, sd = Math.sign(z);
    add(sp, Cy(r, r, W, o.seg || 18), o.tyre || TYRE, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0);
    add(sp, Cy(r * 0.94, r * 0.94, W + 0.02, o.seg || 18), o.tread || TREAD, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0);
    if (o.whitewall) add(sp, Tr(r * 0.76, r * 0.07, 6, 20), WHITE, 0, 0, sd * (W / 2 + 0.005));
    if (o.ring) add(sp, Tr(r * 0.84, r * 0.08, 6, 20), o.ring, 0, 0, sd * (W / 2 + 0.012));
    add(sp, Cy(r * 0.58, r * 0.58, W + 0.03, 14), o.rim, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0);
    for (const a of o.spokes || [0, PI / 2]) add(sp, Bx(r * (o.spokeL || 1.08), r * 0.15, 0.03), o.spoke || o.cap, 0, 0, sd * (W / 2 + 0.02), 1, 1, 1, 0, 0, a);
    add(sp, Cy(r * 0.2, r * 0.2, W + 0.07, 10), o.cap, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0);
    w.userData = { front: x > 0, spin: sp, r }; return w; });
  // steering wheel on a column; returns the group that turns with the stick (its x axis is the column axis)
  const steering = (kart, o) => {
    const t = o.tilt == null ? 0.55 : o.tilt; limb(kart, [o.x + 0.24, o.y - 0.32, 0], [o.x, o.y, 0], 0.035, o.col || DARK);
    const base = grp(kart, o.x, o.y, 0, 0, 0, t), turn = grp(base);
    add(turn, Tr(o.r, 0.04, 6, 18), o.c, 0, 0, 0, 1, 1, 1, 0, PI / 2, 0);
    add(turn, Bx(0.03, o.r * 1.9, 0.045), o.c2 || o.c, 0, 0, 0); add(turn, Cy(0.05, 0.05, 0.05, 10), o.c2 || o.c, 0.01, 0, 0, 1, 1, 1, 0, 0, PI / 2);
    turn.userData.base = { x: o.x, y: o.y, t }; return turn; };
  // arms from the shoulders to hands gripping the wheel at ten-to-two; the hands ride on the wheel so they turn with it.
  // o.cuff (colour) adds a cuff behind each hand (glove cuffs, shirt cuffs, robe sleeves)
  const arms = (driver, turn, o) => {
    const b = turn.userData.base, r = o.grip || 0.16, ct = Math.cos(b.t), st = Math.sin(b.t), hg = turn.userData.hands || (turn.userData.hands = grp(turn)); // hands in their own group so a custom driver can hide them
    for (const s of [-1, 1]) {
      const lx = -0.05, ly = r * 0.45, lz = s * r * 0.88;
      add(hg, S(o.handR || 0.11, 10, 8), o.hand, lx, ly, lz, ...(o.handS || [1, 1, 1]));
      if (o.cuff != null) add(hg, Cy(o.cuffR || 0.09, o.cuffR || 0.09, 0.09, 12), o.cuff, lx - (o.handR || 0.11) * 0.95, ly, lz, 1, 1, 1, 0, 0, PI / 2);
      const hx = b.x + lx * ct - ly * st - driver.position.x, hy = b.y + lx * st + ly * ct - driver.position.y;
      const sh = [o.sh[0], o.sh[1], s * o.sh[2]];
      limb(driver, sh, [hx - 0.04, hy, lz], o.armR || 0.09, o.sleeve, (o.armR || 0.09) * 0.85);
      add(driver, S((o.armR || 0.09) * 1.15, 10, 8), o.sleeve, ...sh);
    } };
  // exhaust pipe from a (front) to b (open end); the flame comes out of b
  const ex = [];
  const pipe = (kart, a, b, r, c) => { limb(kart, a, b, r, c || CHROME, r * 1.15); add(kart, Cy(r * 1.2, r * 1.2, 0.05, 10), DARK, ...b, 1, 1, 1, 0, 0, PI / 2); ex.push(b.slice()); };
  const finish = (g, kart, driver, head, turn, wh, id) => {
    const meta = Object.assign({ id }, RACER_INFO[id]), s = { light: 0.92, medium: 1, heavy: 1.1 }[meta.cls]; g.scale.set(s, s, s);
    g.userData = Object.assign({ kart, wheels: wh, driver, head, steer: turn, hands: turn.userData.hands || null, exhausts: ex, lines: RACER_LINES[meta.id] || [] }, meta); return g; };
  return { PI, S, Cy, Bx, Tr, Co, add, grp, limb, surf, eyes, smile, wheels, steering, arms, pipe, finish, WHITE, DARK, CHROME, PUPIL };
}

// ---------- the cast: name, animal, hero type, kart, class (light 0.92 / medium 1.0 / heavy 1.1 scale and bump mass) and colours (main: minimap dot,
// one-liner text, select card; trim: card bar, glider). Order: 01 haymaker (the default player), then the rival grid order (front row first).
const RACER_INFO = {
  haymaker: { name: 'Haymaker', animal: 'bobcat', hero: 'kickboxing champ', kartName: 'Southpaw', cls: 'medium', colors: { main: 0xffc21f, trim: 0xe0262f } },
  moss: { name: 'Major Moss', animal: 'gorilla', hero: 'jungle commando', kartName: 'Swamp Runner', cls: 'heavy', colors: { main: 0x4caa3c, trim: 0xb9a76a } },
  nova: { name: 'Nova', animal: 'cheetah', hero: 'getaway driver', kartName: 'Ghost Plate', cls: 'light', colors: { main: 0xff4fae, trim: 0x1e1e26 } },
  dunkley: { name: 'Sarge Dunkley', animal: 'bulldog', hero: 'street cop', kartName: 'Unit 9', cls: 'heavy', colors: { main: 0x2f6fe6, trim: 0xffffff } },
  fennec: { name: 'Agent Fennec', animal: 'fennec fox', hero: 'secret agent', kartName: 'Black Tie', cls: 'light', colors: { main: 0x8f55ea, trim: 0x1e1e26 } },
  bristle: { name: 'Bristle', animal: 'wild boar', hero: 'mercenary leader', kartName: 'Ram Raider', cls: 'medium', colors: { main: 0xff7f1e, trim: 0x4a4f58 } },
  thistle: { name: 'Master Thistle', animal: 'goat', hero: 'kung-fu master', kartName: 'Still Water', cls: 'light', colors: { main: 0xd8322c, trim: 0xd8c873 } },
  dusty: { name: 'Dusty', animal: 'bison', hero: 'gunslinger', kartName: 'Tumbleweed', cls: 'heavy', colors: { main: 0x1fb8b0, trim: 0xa8743e } },
};

// ---------- 01 Haymaker, bobcat, kickboxing champ, medium (the default player racer). Kart: the Southpaw (champion gold, a roll cage
// made as boxing-ring corner posts and ropes: red corner rear left, blue corner rear right, white neutral corners at the front)
function buildHaymaker(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, WHITE } = K;
  const GOLD = 0xffc21f, GOLD2 = 0xd99a10, RED = 0xe0262f, BLUE = 0x2f5fd8, CANVAS = 0xeae6dc, DARK = 0x2a2a38, ROBE = 0x26262e;
  const FUR = 0xc8955a, CREAM = 0xfaf0dc, SPOT = 0x5e3a22, EARB = 0x2e2420;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.7, 0.3, 1.0), GOLD, 0, 0.4, 0);
  add(kart, S(0.55), GOLD, 0.82, 0.38, 0, 1.0, 0.42, 0.95);
  add(kart, Bx(0.24, 0.2, 1.3), RED, 1.36, 0.26, 0);                                    // padded front bumper
  for (const z of [-0.62, 0.62]) add(kart, S(0.4), GOLD, 0.05, 0.36, z, 1.6, 0.42, 0.42);
  add(kart, Bx(1.25, 0.06, 0.86), CANVAS, -0.1, 0.57, 0);                               // ring-canvas floor
  add(kart, Bx(0.18, 0.62, 0.78), DARK, -0.6, 0.85, 0, 1, 1, 1, 0, 0, 0.18);
  add(kart, Bx(0.55, 0.42, 0.8), 0x3a3a4c, -0.95, 0.66, 0);
  for (const z of [-0.27, 0.27]) K.pipe(kart, [-1.08, 0.54, z], [-1.42, 0.58, z], 0.07);
  add(kart, Cy(0.17, 0.17, 0.04, 18), GOLD, -1.245, 0.74, 0, 1, 1, 1, 0, 0, PI / 2);    // champion's plate on the engine
  const FX = 0.4, BX = -1.12, PZ = 0.56;                                                // ring posts, pads and ropes
  for (const x of [FX, BX]) for (const s of [-1, 1]) { add(kart, Cy(0.035, 0.035, 0.8, 8), DARK, x, 0.95, s * PZ);
    add(kart, Cy(0.075, 0.075, 0.26, 10), x < 0 ? (s < 0 ? RED : BLUE) : WHITE, x, 1.3, s * PZ); }
  for (const [y, c] of [[1.02, WHITE], [1.24, RED]]) { for (const s of [-1, 1]) add(kart, Cy(0.024, 0.024, FX - BX, 6), c, (FX + BX) / 2, y, s * PZ, 1, 1, 1, 0, 0, PI / 2);
    add(kart, Cy(0.024, 0.024, 2 * PZ, 6), c, BX, y, 0, 1, 1, 1, PI / 2, 0, 0); }
  const wh = K.wheels(kart, [[0.78, 0.7, 0.27], [0.78, -0.7, 0.27], [-0.72, 0.74, 0.34], [-0.72, -0.74, 0.34]], { rim: WHITE, cap: RED, spoke: GOLD2 });
  const turn = K.steering(kart, { x: 0.3, y: 0.95, r: 0.17, c: DARK, c2: RED });
  const d = grp(kart, -0.32, 0.6, 0);
  add(d, Cy(0.3, 0.38, 0.6, 14), ROBE, 0, 0.3, 0);                                      // black satin fight robe
  add(d, Bx(0.04, 0.44, 0.15), CREAM, 0.335, 0.3, 0, 1, 1, 1, 0, 0, -0.08);             // chest fur in the robe's V
  add(d, Tr(0.3, 0.07, 8, 18), GOLD, 0, 0.6, 0, 1, 0.8, 1, PI / 2, 0, 0);               // gold collar
  add(d, S(0.22, 12, 10), ROBE, -0.25, 0.66, 0, 0.75, 0.7, 1.35);                       // hood, down
  add(d, Tr(0.37, 0.055, 6, 22), GOLD, 0, 0.32, 0, 1, 1.21, 1, PI / 2 + 0.6, 0, 0);     // champion's belt over the left shoulder
  add(d, Cy(0.11, 0.11, 0.04, 16), GOLD, 0.39, 0.32, 0, 1, 1, 1, 0, 0, PI / 2);
  K.arms(d, turn, { sh: [0.1, 0.5, 0.3], sleeve: ROBE, hand: RED, handR: 0.15, handS: [1.15, 1, 1.05], armR: 0.095, cuff: WHITE, cuffR: 0.095 }); // boxing gloves on the wheel
  const head = grp(d, 0.02, 1.02, 0);
  add(head, S(0.45, 20, 16), FUR, 0, 0, 0, 1, 0.92, 1.05);
  add(head, S(0.25, 16, 12), CREAM, 0.33, -0.14, 0, 0.75, 0.6, 1.15);                   // muzzle
  add(head, S(0.06, 10, 8), 0xc8606a, 0.52, -0.07, 0, 0.8, 0.7, 1.3); K.smile(head, 0.5, -0.18, 0.05, DARK);
  for (const s of [-1, 1]) {
    add(head, Co(0.15, 0.32, 8), CREAM, 0.1, -0.2, s * 0.36, 0.75, 1, 0.8, s * 2.35, 0, 0); // the bobcat's pointed cheek ruff, sweeping down and out
    add(head, Bx(0.05, 0.13, 0.035), SPOT, 0.37, 0.22, s * 0.075, 1, 1, 1, 0, 0, -0.55);  // forehead stripes
    const ear = grp(head, -0.1, 0.37, s * 0.26, s * 0.3, 0, 0.12);                      // big pointed ears: black backs with a bold white spot (the bobcat's mark from behind), black tufts
    add(ear, Co(0.17, 0.34, 8), EARB, 0, 0, 0); add(ear, Co(0.11, 0.24, 8), 0xe8b890, 0.055, -0.02, 0);
    add(ear, S(0.07, 8, 6), WHITE, -0.075, 0.03, 0, 0.3, 1, 1); add(ear, Co(0.028, 0.18, 6), EARB, 0, 0.25, 0);
  }
  K.eyes(head, { x: 0.35, y: 0.04, z: 0.18, r: 0.13, iris: 0xbfc23a, brow: SPOT, browTilt: 0.28, yaw: 0.25 });
  return K.finish(g, kart, d, head, turn, wh, 'haymaker');
}

// ---------- 02 Major Moss, gorilla, jungle commando, heavy. Kart: the Swamp Runner (jungle-green camo buggy, front winch, jerrycans)
function buildMoss(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, limb } = K;
  const JUNGLE = 0x4caa3c, JUNGLE2 = 0x2c6e26, OLIVE = 0x5d6b2c, KHAKI = 0xb9a76a, MUD = 0x7a5a38, STEEL = 0x8d98a6, DARK = 0x2a2a38, BLACK = 0x23232b;
  const FUR = 0x3a3640, SILVER = 0x8e8a96, SKIN = 0x4c4450, SKIN2 = 0x625868;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.75, 0.36, 1.05), JUNGLE, -0.05, 0.48, 0);
  add(kart, Bx(0.6, 0.3, 0.98), JUNGLE, 1.05, 0.44, 0, 1, 1, 1, 0, 0, -0.1);           // hood
  for (const [x, y, z, sx, sz, c] of [[0.98, 0.585, -0.2, 1.2, 1.0, JUNGLE2], [1.16, 0.57, 0.24, 0.9, 1.2, KHAKI]]) add(kart, S(0.16, 10, 6), c, x, y, z, sx, 0.16, sz, 0, 0, -0.1);
  for (const s of [-1, 1]) for (const [x, y, sx, sy, c] of [[-0.45, 0.46, 1.6, 0.9, JUNGLE2], [0.35, 0.52, 1.2, 0.7, MUD]]) add(kart, S(0.16, 10, 6), c, x + s * 0.1, y, s * 0.53, sx, sy, 0.14);
  add(kart, Bx(0.12, 0.26, 0.66), STEEL, 1.38, 0.42, 0);                               // winch: mount, drum, cable, hook
  add(kart, Cy(0.1, 0.1, 0.48, 12), DARK, 1.46, 0.42, 0, 1, 1, 1, PI / 2, 0, 0); add(kart, Cy(0.115, 0.115, 0.3, 12), KHAKI, 1.46, 0.42, 0, 1, 1, 1, PI / 2, 0, 0);
  limb(kart, [1.55, 0.4, 0], [1.64, 0.22, 0], 0.015, KHAKI); add(kart, Tr(0.05, 0.017, 6, 10, PI * 1.4), STEEL, 1.64, 0.17, 0);
  add(kart, Bx(0.1, 0.1, 1.12), STEEL, 1.4, 0.24, 0);
  for (const s of [-1, 1]) add(kart, Cy(0.07, 0.07, 0.04, 12), 0xfff2b0, 1.36, 0.55, s * 0.34, 1, 1, 1, 0, 0, PI / 2, true);
  add(kart, Bx(1.15, 0.05, 0.9), BLACK, -0.1, 0.68, 0);
  add(kart, Bx(0.2, 0.7, 0.9), OLIVE, -0.6, 0.98, 0, 1, 1, 1, 0, 0, 0.15);
  add(kart, Bx(0.6, 0.45, 0.9), DARK, -1.0, 0.75, 0);
  for (const s of [-1, 1]) { limb(kart, [-0.82, 0.68, s * 0.5], [-0.82, 1.55, s * 0.5], 0.045, BLACK); limb(kart, [-0.82, 1.45, s * 0.5], [-1.2, 0.98, s * 0.46], 0.035, BLACK);
    add(kart, Bx(0.14, 0.34, 0.24), OLIVE, -1.38, 0.78, s * 0.2); }                     // jerrycans on the back
  add(kart, Bx(0.09, 0.09, 1.05), BLACK, -0.82, 1.55, 0);
  add(kart, Cy(0.07, 0.07, 0.62, 10), BLACK, -1.05, 1.26, -0.36); K.pipe(kart, [-1.05, 1.56, -0.36], [-1.17, 1.6, -0.36], 0.08, BLACK); // tall swamp exhaust
  const wh = K.wheels(kart, [[0.85, 0.8, 0.33], [0.85, -0.8, 0.33], [-0.8, 0.84, 0.42], [-0.8, -0.84, 0.42]], { rim: OLIVE, cap: KHAKI, spoke: KHAKI, seg: 8, w: 0.44 });
  const turn = K.steering(kart, { x: 0.33, y: 1.02, r: 0.18, c: BLACK });
  const d = grp(kart, -0.3, 0.7, 0);
  add(d, Cy(0.42, 0.5, 0.64, 14), FUR, 0, 0.32, 0);
  add(d, Cy(0.45, 0.53, 0.4, 14), OLIVE, 0, 0.25, 0);                                    // camo vest
  add(d, Bx(0.06, 0.36, 0.3), SKIN2, 0.47, 0.34, 0, 1, 1, 1, 0, 0, -0.1);                // bare chest in the vest's opening
  for (const s of [-1, 1]) add(d, Bx(0.07, 0.12, 0.14), KHAKI, 0.47, 0.2, s * 0.24, 1, 1, 1, 0, s * 0.45, 0);
  for (const [z, c] of [[0.2, JUNGLE2], [-0.18, KHAKI]]) add(d, S(0.13, 10, 6), c, -0.47, 0.27 + z * 0.3, z, 0.25, 0.9, 1.3);
  add(d, S(0.3, 12, 10), SILVER, -0.3, 0.55, 0, 0.5, 0.45, 1.15);                       // silverback saddle above the vest
  K.arms(d, turn, { sh: [0.1, 0.52, 0.44], sleeve: FUR, hand: SKIN, handR: 0.15, handS: [1.2, 0.8, 1.1], armR: 0.13 });
  const head = grp(d, 0.04, 1.06, 0);
  add(head, S(0.46, 20, 16), FUR, 0, 0, 0, 1, 0.95, 1.02);
  add(head, S(0.34, 16, 12), SKIN, 0.24, -0.06, 0, 0.75, 0.82, 1.0);                     // face
  add(head, S(0.2, 12, 10), SKIN2, 0.38, 0.14, 0, 0.55, 0.38, 1.75);                     // heavy brow ridge
  add(head, S(0.24, 14, 10), SKIN, 0.36, -0.2, 0, 0.8, 0.7, 1.15);                       // muzzle
  for (const s of [-1, 1]) { add(head, S(0.035, 8, 6), BLACK, 0.55, -0.12, s * 0.06, 0.6, 0.8, 1);
    add(head, S(0.08, 8, 6), SKIN, -0.02, -0.02, s * 0.46, 0.6, 1, 0.5);
    add(head, Bx(0.02, 0.035, 0.13), JUNGLE, 0.45, -0.07, s * 0.2, 1, 1, 1, 0, s * 0.75, 0); }   // camo face paint
  K.smile(head, 0.55, -0.27, 0.06, BLACK, 0.02);
  K.eyes(head, { x: 0.43, y: 0.03, z: 0.15, r: 0.09, iris: 0x8a5a2a, lid: SKIN, lidK: 0.22, brow: 0x1e1a22, browTilt: 0.35, yaw: 0.3 });
  const hat = grp(head, -0.02, 0.29, 0, 0, 0, 0.08);                                     // boonie hat with leaves in the band
  add(hat, S(0.38, 16, 10), OLIVE, 0, 0.06, 0, 1, 0.55, 1);
  add(hat, Cy(0.62, 0.66, 0.04, 22), OLIVE, 0, -0.04, 0);
  add(hat, Cy(0.39, 0.39, 0.08, 18), KHAKI, 0, 0.0, 0);
  for (const [x, z, c] of [[0.16, -0.1, JUNGLE2], [-0.14, 0.16, MUD]]) add(hat, S(0.12, 8, 6), c, x, 0.2, z, 1, 0.3, 1);
  return K.finish(g, kart, d, head, turn, wh, 'moss');
}

// ---------- 03 Sarge Dunkley, bulldog, street cop, heavy. Kart: Unit 9 (boxy blue-and-white cruiser kart, one red dome light, a donut on the hood)
function buildDunkley(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, limb, WHITE } = K;
  const BLUE = 0x2f6fe6, BLUE2 = 0x2052b8, NAVY = 0x1c2a5a, SHIRT = 0x9cc8f0, GOLD = 0xf2c230, RED = 0xff3a30, BLACK = 0x23232b, DARK = 0x2a2a38, CHROME = 0xc9d2dc;
  const FUR = 0xd9b48a, FUR2 = 0x9a7450, WFUR = 0xf6eee0, NOSE = 0x2a1c18;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.8, 0.42, 1.06), BLUE, -0.05, 0.5, 0);
  add(kart, Bx(0.62, 0.34, 1.0), BLUE, 1.08, 0.46, 0);                                  // boxy hood
  for (const s of [-1, 1]) { add(kart, Bx(0.85, 0.28, 0.02), WHITE, -0.05, 0.52, s * 0.535);     // white doors with a gold badge
    add(kart, Cy(0.07, 0.07, 0.02, 12), GOLD, -0.05, 0.52, s * 0.548, 1, 1, 1, PI / 2, 0, 0);
    add(kart, Bx(0.04, 0.1, 0.2), 0xfff6c8, 1.4, 0.52, s * 0.33, 1, 1, 1, 0, 0, 0, true);     // headlights
    add(kart, Bx(0.03, 0.12, 0.22), RED, -1.3, 0.85, s * 0.34, 1, 1, 1, 0, 0, 0, true); }      // tail lights
  add(kart, Bx(0.12, 0.18, 1.12), BLACK, 1.42, 0.34, 0);                                // push bumper and grille
  add(kart, Bx(0.04, 0.14, 0.4), DARK, 1.395, 0.52, 0);
  add(kart, Bx(1.15, 0.05, 0.92), DARK, -0.1, 0.73, 0);
  add(kart, Bx(0.2, 0.62, 0.9), NAVY, -0.6, 1.0, 0, 1, 1, 1, 0, 0, 0.15);
  add(kart, Bx(0.55, 0.48, 0.98), BLUE, -1.02, 0.78, 0);                                // trunk
  add(kart, Bx(0.1, 0.16, 1.1), BLACK, -1.33, 0.36, 0);
  add(kart, Cy(0.13, 0.15, 0.07, 14), CHROME, -1.08, 1.05, 0); add(kart, S(0.14, 12, 10), RED, -1.08, 1.13, 0, 1, 1.15, 1, 0, 0, 0, true);   // the one dome light, on the trunk lid
  K.pipe(kart, [-1.15, 0.44, -0.3], [-1.44, 0.44, -0.3], 0.075);
  add(kart, Tr(0.075, 0.038, 8, 14), 0xd9a15a, 0.98, 0.665, 0.26, 1, 1, 1, PI / 2, 0, 0); add(kart, Tr(0.075, 0.03, 6, 14), 0xff8ac4, 0.98, 0.69, 0.26, 1, 1, 1, PI / 2, 0, 0); // the donut
  const wh = K.wheels(kart, [[0.85, 0.8, 0.32], [0.85, -0.8, 0.32], [-0.8, 0.84, 0.4], [-0.8, -0.84, 0.4]], { rim: 0xb8c0ca, cap: BLACK, spoke: BLUE2, w: 0.4 });
  const turn = K.steering(kart, { x: 0.34, y: 1.04, r: 0.18, c: BLACK });
  const d = grp(kart, -0.3, 0.72, 0);
  add(d, Cy(0.4, 0.48, 0.62, 14), SHIRT, 0, 0.31, 0);
  add(d, Bx(0.04, 0.4, 0.1), NAVY, 0.45, 0.3, 0, 1, 1, 1, 0, 0, -0.12);                  // tie
  add(d, Bx(0.035, 0.12, 0.1), GOLD, 0.43, 0.42, -0.2, 1, 1, 1, 0, -0.45, -0.12);         // badge
  for (const s of [-1, 1]) { add(d, Bx(0.24, 0.04, 0.13), NAVY, 0.06, 0.62, s * 0.36, 1, 1, 1, s * 0.25, 0, 0); // epaulettes and sergeant stripes
    for (const k of [0, 1]) add(d, Bx(0.13, 0.025, 0.02), GOLD, 0.08, 0.36 + k * 0.05, s * 0.545, 1, 1, 1, 0, 0, 0); }
  K.arms(d, turn, { sh: [0.1, 0.52, 0.42], sleeve: SHIRT, hand: WFUR, handR: 0.14, armR: 0.11 });
  const head = grp(d, 0.02, 1.08, 0);
  add(head, S(0.5, 20, 16), FUR, 0, 0, 0, 0.86, 0.84, 1.18);                            // wide, squashed bulldog head
  add(head, S(0.12, 12, 8), WFUR, 0.37, 0.18, 0, 0.42, 1.3, 0.45);                        // white blaze up the forehead
  add(head, S(0.3, 16, 10), WFUR, 0.3, -0.29, 0, 0.66, 0.42, 1.24);                       // the jutting underbite jaw, wider than the face
  for (const s of [-1, 1]) {
    add(head, S(0.17, 14, 10), WFUR, 0.36, -0.13, s * 0.14, 0.62, 0.82, 1.0);             // droopy jowls over the jaw
    add(head, Co(0.045, 0.14, 6), WHITE, 0.47, -0.2, s * 0.26);                           // two lower fangs pointing up
    add(head, S(0.12, 12, 8), FUR2, -0.02, 0.24, s * 0.5, 0.45, 0.6, 0.9, s * 0.7, 0, 0);  // small rose ears
  }
  add(head, S(0.11, 12, 10), NOSE, 0.45, 0.0, 0, 0.7, 0.62, 1.45);                        // big nose, high on the face
  add(head, Tr(0.1, 0.018, 4, 10, PI), FUR2, 0.42, 0.13, 0, 1, 0.7, 1, 0, PI / 2, 0);     // the frown wrinkle over the nose
  K.eyes(head, { x: 0.35, y: 0.12, z: 0.23, r: 0.1, lid: FUR, lidK: 0.5, brow: FUR2, browTilt: 0.3, yaw: 0.4 });
  const cap = grp(head, 0.0, 0.33, 0, 0, 0, 0.1);                                        // peaked police cap
  cap.scale.set(1, 1, 1.12);
  add(cap, Cy(0.46, 0.4, 0.18, 22), NAVY, 0, 0.09, 0);
  add(cap, Cy(0.41, 0.41, 0.08, 20), BLACK, 0, -0.04, 0);
  add(cap, S(0.26, 14, 8), BLACK, 0.37, -0.08, 0, 0.75, 0.12, 1.15, 0, 0, -0.2);
  add(cap, Bx(0.03, 0.11, 0.09), GOLD, 0.44, 0.07, 0, 1, 1, 1, 0, 0, -0.3);
  return K.finish(g, kart, d, head, turn, wh, 'dunkley');
}

// ---------- 04 Master Thistle, goat, kung-fu master, light. Kart: Still Water (red lacquer and bamboo, gold ripple emblem)
function buildThistle(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp } = K;
  const LAC = 0xd8322c, LAC2 = 0x9a1e1c, BLK = 0x23232b, BAM = 0xd8c873, BAM2 = 0x9c8a3a, GOLD = 0xf0c040, BRASS = 0xc89a40;
  const JADE = 0x2f8a62, FUR = 0xb89a78, FUR2 = 0x7e6248, CREAM = 0xf3ead8, HORN = 0x6e5e46, THISTLE = 0xb05ee0;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.6, 0.26, 0.88), LAC, -0.05, 0.38, 0);
  add(kart, S(0.5), LAC, 0.78, 0.36, 0, 1.05, 0.36, 0.86);
  add(kart, Bx(1.62, 0.04, 0.9), BLK, -0.05, 0.5, 0);                                    // black lacquer band
  for (const r of [0.07, 0.15]) add(kart, Tr(r, 0.014, 4, 20), GOLD, 0.98, 0.53, 0, 1, 1, 1, PI / 2, 0, 0);   // still-water ripples
  add(kart, S(0.03, 8, 6), GOLD, 0.98, 0.535, 0);
  add(kart, Cy(0.06, 0.06, 1.2, 8), BAM, 1.3, 0.24, 0, 1, 1, 1, PI / 2, 0, 0);            // bamboo bumper
  for (const s of [-1, 1]) { add(kart, S(0.34), LAC, 0.05, 0.34, s * 0.56, 1.5, 0.4, 0.4);
    add(kart, Cy(0.055, 0.055, 1.6, 8), BAM, 0.0, 0.52, s * 0.56, 1, 1, 1, 0, 0, PI / 2);   // bamboo side rails with nodes
    for (const x of [-0.45, 0.2]) add(kart, Cy(0.07, 0.07, 0.04, 8), BAM2, x, 0.52, s * 0.56, 1, 1, 1, 0, 0, PI / 2); }
  add(kart, Bx(1.0, 0.06, 0.74), BLK, -0.15, 0.56, 0);
  add(kart, Bx(0.15, 0.42, 0.7), LAC2, -0.62, 0.76, 0, 1, 1, 1, 0, 0, 0.18);
  add(kart, Bx(0.48, 0.4, 0.72), BLK, -0.95, 0.64, 0);
  add(kart, Bx(0.5, 0.04, 0.74), GOLD, -0.95, 0.85, 0);
  for (const s of [-1, 1]) add(kart, Cy(0.045, 0.045, 0.44, 8), BAM, -1.12, 1.03, s * 0.36);   // bamboo wing posts
  add(kart, Bx(0.32, 0.05, 1.18), LAC, -1.14, 1.25, 0); add(kart, Bx(0.33, 0.02, 1.2), GOLD, -1.14, 1.285, 0);
  add(kart, Cy(0.05, 0.05, 1.14, 8), BAM, -1.03, 1.25, 0, 1, 1, 1, PI / 2, 0, 0);
  K.pipe(kart, [-1.08, 0.55, 0], [-1.38, 0.6, 0], 0.07, BRASS);
  const wh = K.wheels(kart, [[0.78, 0.64, 0.24], [0.78, -0.64, 0.24], [-0.72, 0.68, 0.3], [-0.72, -0.68, 0.3]], { rim: GOLD, cap: LAC, spoke: BLK });
  const turn = K.steering(kart, { x: 0.3, y: 0.93, r: 0.16, c: BAM2, c2: LAC });
  const d = grp(kart, -0.3, 0.6, 0);
  add(d, Cy(0.27, 0.34, 0.6, 14), JADE, 0, 0.3, 0);                                      // jade wrap jacket
  for (const s of [-1, 1]) add(d, Bx(0.03, 0.44, 0.05), GOLD, 0.3, 0.36, s * 0.05, 1, 1, 1, s * 0.45, 0, -0.08);   // crossed collar
  add(d, Tr(0.33, 0.05, 6, 18), LAC, 0, 0.12, 0, 1, 1, 1, PI / 2, 0, 0);                 // red sash
  add(d, S(0.045, 8, 6), THISTLE, 0.29, 0.44, -0.17); add(d, Co(0.035, 0.06, 6), 0x4c9a3a, 0.29, 0.4, -0.17, 1, 1, 1, 0, 0, PI);   // thistle-flower pin
  K.arms(d, turn, { sh: [0.08, 0.48, 0.28], sleeve: JADE, hand: FUR2, handR: 0.095, armR: 0.085, cuff: GOLD, cuffR: 0.1 });
  const head = grp(d, 0.03, 1.0, 0);
  add(head, S(0.38, 18, 14), FUR, 0, 0, 0, 1.0, 0.95, 0.9);
  add(head, S(0.22, 14, 10), FUR, 0.28, -0.14, 0, 1.15, 0.75, 0.78);                      // long muzzle
  add(head, S(0.13, 12, 8), CREAM, 0.47, -0.17, 0, 0.6, 0.7, 0.85);
  add(head, S(0.04, 8, 6), 0x3a2a22, 0.54, -0.12, 0, 0.6, 0.6, 1.4); K.smile(head, 0.52, -0.24, 0.045, 0x3a2a22);
  add(head, Co(0.13, 0.56, 10), CREAM, 0.36, -0.5, 0, 1, 1, 0.8, 0, 0, PI - 0.15);       // long goat beard
  for (const s of [-1, 1]) {
    add(head, Tr(0.2, 0.045, 6, 12, PI), HORN, -0.14, 0.26, s * 0.17, 1, 1, 1, s * 0.3, 0, 0);   // horns sweeping back
    add(head, S(0.12, 10, 8), FUR, -0.02, 0.06, s * 0.4, 0.5, 0.32, 1.15, s * 0.25, 0, 0);       // ears out to the side
    add(head, S(0.08, 8, 6), 0xe8b8a8, 0.015, 0.06, s * 0.42, 0.28, 0.24, 0.95, s * 0.25, 0, 0);
  }
  K.eyes(head, { x: 0.31, y: 0.06, z: 0.16, r: 0.11, iris: 0xe0a030, lid: FUR, lidK: 0.5, brow: FUR2, browTilt: -0.05, yaw: 0.35, pupilS: [0.5, 0.32, 1.3] }); // calm, goat pupils
  return K.finish(g, kart, d, head, turn, wh, 'thistle');
}

// ---------- 05 Nova, cheetah, getaway driver, light. Kart: the Ghost Plate (black muscle kart, pink stripes and rims, a blank plate)
function buildNova(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp } = K;
  const PINK = 0xff4fae, BLACK = 0x1e1e26, BLACK2 = 0x30303c, DARK = 0x2a2a38, CHROME = 0xc9d2dc, PLATE = 0xf0f2f4, TAIL = 0xff2a3a;
  const FUR = 0xf0b54a, CREAM = 0xfff2d6, SPOT = 0x2a2018;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.95, 0.3, 0.92), BLACK, 0.02, 0.4, 0);
  const hood = grp(kart, 1.12, 0.4, 0, 0, 0, -0.05);                                      // long hood with a scoop and two stripes
  add(hood, Bx(0.76, 0.26, 0.9), BLACK, 0, 0, 0); add(hood, Bx(0.4, 0.1, 0.34), BLACK2, -0.1, 0.17, 0); add(hood, Bx(0.03, 0.06, 0.28), DARK, 0.11, 0.18, 0);
  for (const s of [-1, 1]) add(hood, Bx(0.77, 0.014, 0.09), PINK, 0, 0.131, s * 0.13);
  add(kart, Bx(0.08, 0.1, 0.96), CHROME, 1.52, 0.3, 0);
  for (const s of [-1, 1]) { add(kart, Cy(0.06, 0.06, 0.03, 10), 0xfff6c8, 1.5, 0.43, s * 0.3, 1, 1, 1, 0, 0, PI / 2, true);
    add(kart, Bx(1.7, 0.05, 0.012), PINK, 0.15, 0.46, s * 0.466);                         // side stripe
    K.pipe(kart, [0.4, 0.22, s * 0.44], [-1.08, 0.22, s * 0.44], 0.058);                   // side pipes
    add(kart, Bx(0.02, 0.08, 0.2), TAIL, -1.255, 0.7, s * 0.3, 1, 1, 1, 0, 0, 0, true);
    add(kart, Bx(0.5, 0.014, 0.09), PINK, -1.0, 0.786, s * 0.13); }
  add(kart, Bx(1.05, 0.05, 0.76), BLACK2, -0.12, 0.57, 0);
  add(kart, Bx(0.15, 0.5, 0.72), BLACK2, -0.62, 0.8, 0, 1, 1, 1, 0, 0, 0.18);
  add(kart, Bx(0.5, 0.36, 0.86), BLACK, -1.0, 0.6, 0);
  add(kart, Bx(0.3, 0.16, 0.3), CHROME, -0.92, 0.86, 0); add(kart, Bx(0.18, 0.1, 0.26), BLACK2, -0.92, 0.98, 0);   // blower
  add(kart, Bx(0.2, 0.06, 0.9), BLACK, -1.28, 0.8, 0, 1, 1, 1, 0, 0, -0.3);              // ducktail
  add(kart, Bx(0.02, 0.18, 0.4), CHROME, -1.255, 0.5, 0); add(kart, Bx(0.02, 0.15, 0.36), PLATE, -1.262, 0.5, 0);   // the blank plate
  const wh = K.wheels(kart, [[0.9, 0.62, 0.24], [0.9, -0.62, 0.24], [-0.75, 0.74, 0.38], [-0.75, -0.74, 0.38]], { rim: PINK, cap: BLACK, spoke: BLACK2, w: 0.42 });
  const turn = K.steering(kart, { x: 0.3, y: 0.93, r: 0.16, c: BLACK, c2: PINK });
  const d = grp(kart, -0.3, 0.58, 0);
  add(d, Cy(0.27, 0.33, 0.6, 14), PINK, 0, 0.3, 0);                                       // racing jacket
  add(d, Cy(0.2, 0.25, 0.16, 14), BLACK, 0, 0.64, 0);                                     // high collar
  add(d, Bx(0.03, 0.5, 0.03), BLACK, 0.325, 0.3, 0, 1, 1, 1, 0, 0, -0.08);
  K.arms(d, turn, { sh: [0.08, 0.5, 0.29], sleeve: PINK, hand: BLACK, handR: 0.1, armR: 0.08 });   // driving gloves
  const head = grp(d, 0.03, 1.0, 0), HR = [0.4, 0.368, 0.392];
  add(head, S(0.4, 20, 16), FUR, 0, 0, 0, 1, 0.92, 0.98);
  add(head, S(0.22, 14, 10), CREAM, 0.31, -0.15, 0, 0.72, 0.56, 0.84);                    // small, neat muzzle
  add(head, S(0.05, 8, 6), 0x2a1c18, 0.47, -0.08, 0, 0.8, 0.7, 1.3); K.smile(head, 0.45, -0.19, 0.04);
  // the cheetah's black tear marks, inner eye corner to mouth corner, laid on the face (pushed just outside the head and the muzzle)
  const ELL = [[[0, 0, 0], HR], [[0.31, -0.15, 0], [0.158, 0.123, 0.185]]];
  const out = p => { for (let k = 0; k < 3; k++) for (const [c, r] of ELL) { const q = p.map((v, i) => (v - c[i]) / r[i]), n = Math.hypot(...q); if (n < 1.04) p = p.map((v, i) => c[i] + (v - c[i]) * 1.04 / n); } return p; };
  for (const s of [-1, 1]) {
    const a = out([0.37, -0.03, s * 0.095]), m = out([0.4, -0.12, s * 0.13]), b = out([0.39, -0.21, s * 0.15]);
    K.limb(head, a, m, 0.022, SPOT, 0.024); K.limb(head, m, b, 0.024, SPOT, 0.02);
    const ear = grp(head, -0.05, 0.27, s * 0.27, s * 0.62, 0, 0.12);                                 // small, wide-set ears: black backs, tawny fronts
    add(ear, Co(0.11, 0.18, 8), SPOT, 0, 0.07, 0, 0.5, 1, 1); add(ear, Co(0.09, 0.15, 8), FUR, 0.02, 0.06, 0, 0.32, 1, 1);
  }
  for (const [dx, dy, dz] of [[-1, 0.4, 0.4], [-1, 0.05, -0.3], [-0.5, 0.9, -0.3], [0.1, 1, 0.25], [-1, -0.25, 0.5], [0.2, 0.8, -0.6], [-0.8, 0.6, 0], [-0.3, -0.1, -1]]) add(head, S(0.035, 6, 5), SPOT, ...K.surf(HR, dx, dy, dz));
  K.eyes(head, { x: 0.32, y: 0.06, z: 0.16, r: 0.12, iris: 0xe0a020, lid: FUR, lidK: 0.38, brow: SPOT, browTilt: 0.15, yaw: 0.28 });
  return K.finish(g, kart, d, head, turn, wh, 'nova');
}

// ---------- 06 Dusty, bison, gunslinger (wide-brim hat, duster coat, teal bandana; no gun), heavy. Kart: the Tumbleweed (turquoise wagon buggy, wooden wagon wheels)
function buildDusty(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp } = K;
  const TURQ = 0x1fb8b0, WOOD = 0xa8743e, WOOD2 = 0x6e4a26, IRON = 0x3a3a42, GAP = 0x2a2620, LEATHER = 0x7a4a2a, DARK = 0x2a2a38, STRAW = 0xd8bf86;
  const HAT = 0x6a4228, DUSTER = 0xc89a64, DUSTER2 = 0xa87a48, BANDANA = 0x15807a, FUR = 0x5a3a24, FUR2 = 0x3a2416, MUZ = 0x6e4c34, HORN = 0x2a2420;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.72, 0.38, 1.0), TURQ, -0.05, 0.5, 0);                                   // wagon tub with plank lines and a wooden rail
  for (const s of [-1, 1]) add(kart, Bx(1.6, 0.03, 0.02), WOOD2, -0.05, 0.5, s * 0.505);
  add(kart, Bx(1.74, 0.05, 1.02), WOOD, -0.05, 0.71, 0);
  add(kart, Bx(0.5, 0.3, 0.92), TURQ, 1.0, 0.44, 0);
  add(kart, Bx(0.08, 0.46, 0.96), WOOD, 1.3, 0.56, 0, 1, 1, 1, 0, 0, -0.5);              // buckboard
  add(kart, Bx(0.12, 0.12, 1.1), WOOD2, 1.4, 0.3, 0);
  add(kart, Bx(1.1, 0.06, 0.86), LEATHER, -0.12, 0.75, 0);
  add(kart, Bx(0.2, 0.66, 0.9), LEATHER, -0.6, 1.02, 0, 1, 1, 1, 0, 0, 0.15);
  add(kart, Bx(0.6, 0.45, 0.9), TURQ, -1.0, 0.76, 0); add(kart, Bx(0.02, 0.06, 0.92), WOOD, -1.305, 0.8, 0);   // turquoise tailgate with a wooden rail
  const tw = grp(kart, -1.05, 1.25, 0);                                                    // a tumbleweed strapped on the back: a scraggly ball of twigs
  for (const [rx, ry, rz, r] of [[0, 0, 0, 0.27], [0.9, 0.3, 0, 0.25], [0.3, 1.2, 0.6, 0.28], [1.6, 0.5, 1.1, 0.24], [0.6, 2.0, 1.7, 0.26]]) add(tw, Tr(r, 0.02, 4, 14), STRAW, 0, 0, 0, 1, 1, 1, rx, ry, rz);
  add(tw, S(0.22, 7, 5), 0xb39260, 0, 0, 0);
  K.pipe(kart, [-1.2, 0.55, 0.3], [-1.45, 0.6, 0.3], 0.075, IRON);
  const wh = K.wheels(kart, [[0.86, 0.8, 0.34], [0.86, -0.8, 0.34], [-0.8, 0.84, 0.43], [-0.8, -0.84, 0.43]],
    { tyre: IRON, tread: GAP, rim: GAP, spoke: WOOD, cap: WOOD2, ring: WOOD, spokes: [0, PI / 4, PI / 2, 3 * PI / 4], spokeL: 1.62, w: 0.32 });   // wooden wagon wheels
  const turn = K.steering(kart, { x: 0.34, y: 1.04, r: 0.18, c: WOOD2 });
  const d = grp(kart, -0.3, 0.74, 0);
  add(d, Cy(0.42, 0.5, 0.64, 14), DUSTER, 0, 0.32, 0);                                    // duster coat
  for (const s of [-1, 1]) add(d, Bx(0.04, 0.5, 0.14), DUSTER2, 0.45, 0.32, s * 0.13, 1, 1, 1, s * 0.2, 0, -0.1);
  add(d, Tr(0.3, 0.06, 6, 18), BANDANA, 0, 0.62, 0, 1, 1, 1, PI / 2, 0, 0); add(d, Co(0.2, 0.26, 3), BANDANA, 0.38, 0.5, 0, 1, 1, 0.5, 0, 0, PI);   // bandana
  add(d, S(0.38, 14, 10), FUR2, -0.2, 0.74, 0, 0.95, 0.85, 1.25);                         // shaggy bison hump
  K.arms(d, turn, { sh: [0.1, 0.52, 0.42], sleeve: DUSTER, hand: FUR2, handR: 0.14, handS: [1.2, 0.8, 1], armR: 0.115 });
  const head = grp(d, 0.06, 1.12, 0);
  add(head, S(0.46, 20, 16), FUR, 0, 0, 0, 1, 0.92, 1.08);
  add(head, S(0.34, 16, 12), FUR2, 0.1, 0.15, 0, 0.9, 0.75, 1.15);                        // shaggy forehead
  add(head, S(0.24, 14, 10), MUZ, 0.38, -0.16, 0, 0.75, 0.75, 1.15);                       // broad muzzle
  for (const s of [-1, 1]) { add(head, S(0.04, 8, 6), 0x1a1210, 0.56, -0.12, s * 0.08, 0.6, 0.8, 1);
    add(head, Tr(0.18, 0.055, 6, 10, PI / 2), HORN, 0.02, 0.3, s * 0.4, 1, 1, 1, 0, -s * PI / 2, -PI / 2);   // horns: out, then up
    add(head, S(0.08, 8, 6), FUR, -0.02, 0.0, s * 0.48, 0.6, 0.5, 1); }
  add(head, Bx(0.03, 0.026, 0.15), 0x1a1210, 0.53, -0.27, 0, 1, 1, 1, 0, 0, -0.25);      // a straight, stoic mouth
  add(head, Co(0.16, 0.36, 10), FUR2, 0.3, -0.45, 0, 1, 1, 0.85, 0, 0, PI - 0.1);        // beard
  K.eyes(head, { x: 0.38, y: 0.06, z: 0.22, r: 0.09, iris: 0x6a3a1a, lid: FUR, lidK: 0.45, brow: FUR2, browTilt: 0.1, yaw: 0.4 });
  const hat = grp(head, -0.02, 0.37, 0, 0, 0, 0.06);                                       // wide-brim hat with a turquoise band
  add(hat, Cy(0.3, 0.36, 0.3, 18), HAT, 0, 0.14, 0, 1, 1, 0.9);
  add(hat, Cy(0.78, 0.78, 0.04, 26), HAT, 0, 0, 0, 1, 1, 0.92);
  for (const s of [-1, 1]) add(hat, S(0.3, 12, 8), HAT, 0, 0.05, s * 0.6, 1.6, 0.12, 0.5, -s * 0.5, 0, 0);
  add(hat, Cy(0.365, 0.365, 0.07, 18), 0x3a2416, 0, 0.035, 0, 1, 1, 0.9);              // leather hat band
  return K.finish(g, kart, d, head, turn, wh, 'dusty');
}

// ---------- 07 Agent Fennec, fennec fox, secret agent in a tuxedo, light. Kart: Black Tie (low violet wedge, black gadget fins, bow-tie badge)
function buildFennec(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, limb, WHITE } = K;
  const VIO = 0x8f55ea, VIO2 = 0x6a3cc0, BLACK = 0x1e1e26, BLACK2 = 0x30303c, SILVER = 0xc9d2dc, CYAN = 0x6ff0ff;
  const FUR = 0xf0cf98, CREAM = 0xfff3e0, PINKE = 0xf2a898, NOSE = 0x2a1c18;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.75, 0.22, 0.88), VIO, -0.05, 0.36, 0);
  add(kart, S(0.55, 18, 12), VIO, 0.85, 0.34, 0, 1.15, 0.24, 0.82);                       // long low wedge nose
  add(kart, Bx(1.77, 0.03, 0.9), BLACK, -0.05, 0.47, 0);
  add(kart, Bx(0.02, 0.03, 0.46), CYAN, 1.47, 0.35, 0, 1, 1, 1, 0, 0, 0, true);            // gadget light slit
  for (const s of [-1, 1]) { add(kart, Co(0.07, 0.12, 4), BLACK, 1.05, 0.485, s * 0.065, 1, 1, 0.45, -s * PI / 2, 0, 0);   // bow-tie badge
    add(kart, Bx(0.36, 0.03, 0.18), BLACK, 0.12, 0.42, s * 0.5, 1, 1, 1, 0, s * 0.25, 0);  // side gadget fins
    add(kart, Bx(0.42, 0.34, 0.03), BLACK, -1.1, 0.74, s * 0.4, 1, 1, 1, 0, 0, 0.55);      // rear fins with light strips
    add(kart, Bx(0.3, 0.025, 0.012), CYAN, -1.1, 0.76, s * 0.418, 1, 1, 1, 0, 0, 0.55, true); }
  add(kart, S(0.03, 8, 6), BLACK, 1.05, 0.485, 0);
  add(kart, Bx(0.26, 0.04, 0.84), VIO, -1.2, 0.9, 0);
  limb(kart, [-1.2, 0.92, -0.3], [-1.36, 1.5, -0.3], 0.012, SILVER); add(kart, S(0.03, 8, 6), CYAN, -1.36, 1.52, -0.3, 1, 1, 1, 0, 0, 0, true);   // antenna
  add(kart, Bx(1.0, 0.05, 0.72), BLACK2, -0.15, 0.5, 0);
  add(kart, Bx(0.14, 0.42, 0.68), BLACK, -0.62, 0.72, 0, 1, 1, 1, 0, 0, 0.18);
  add(kart, Bx(0.46, 0.34, 0.7), BLACK2, -0.95, 0.6, 0);
  for (const z of [-0.14, 0.14]) K.pipe(kart, [-1.1, 0.5, z], [-1.38, 0.52, z], 0.055);
  const wh = K.wheels(kart, [[0.82, 0.64, 0.23], [0.82, -0.64, 0.23], [-0.74, 0.68, 0.3], [-0.74, -0.68, 0.3]], { rim: SILVER, cap: VIO, spoke: BLACK });
  const turn = K.steering(kart, { x: 0.3, y: 0.88, r: 0.15, c: BLACK, c2: SILVER });
  const d = grp(kart, -0.3, 0.54, 0);
  add(d, Cy(0.25, 0.31, 0.58, 14), BLACK, 0, 0.29, 0);                                    // tuxedo
  add(d, Bx(0.04, 0.4, 0.15), WHITE, 0.3, 0.34, 0, 1, 1, 1, 0, 0, -0.08);                  // shirt front
  add(d, Tr(0.22, 0.045, 6, 16), WHITE, 0, 0.58, 0, 1, 1, 1, PI / 2, 0, 0);               // collar
  for (const s of [-1, 1]) add(d, Co(0.05, 0.085, 4), VIO, 0.31, 0.55, s * 0.05, 1, 1, 0.5, -s * PI / 2, 0, 0);   // violet bow tie
  add(d, S(0.028, 8, 6), VIO, 0.325, 0.55, 0);
  K.arms(d, turn, { sh: [0.08, 0.48, 0.27], sleeve: BLACK, hand: FUR, handR: 0.09, armR: 0.075, cuff: WHITE, cuffR: 0.075 });
  const head = grp(d, 0.03, 0.98, 0);
  add(head, S(0.37, 18, 14), FUR, 0, 0, 0, 1, 0.92, 0.98);
  add(head, S(0.27, 14, 10), CREAM, 0.15, -0.1, 0, 0.8, 0.7, 1.15);
  add(head, Co(0.14, 0.36, 12), FUR, 0.42, -0.09, 0, 0.72, 1, 0.92, 0, 0, -PI / 2);         // long, pointed fox muzzle
  add(head, Co(0.11, 0.28, 10), CREAM, 0.42, -0.14, 0, 0.5, 1, 0.85, 0, 0, -PI / 2);       // pale chin
  add(head, S(0.045, 8, 6), NOSE, 0.595, -0.085, 0, 0.8, 0.75, 1.1); K.smile(head, 0.49, -0.17, 0.035);
  for (const s of [-1, 1]) {
    const ear = grp(head, -0.05, 0.22, s * 0.22, s * 0.68, 0, 0.1);                          // the huge fennec ears: wide triangles splayed out to the sides
    add(ear, Co(0.25, 0.7, 10), FUR, 0, 0.33, 0, 0.36, 1, 1); add(ear, Co(0.18, 0.52, 10), PINKE, 0.05, 0.29, 0, 0.18, 1, 1);
  }
  add(head, S(0.03, 6, 5), 0xe8e8f0, -0.02, 0.02, 0.34); limb(head, [-0.04, 0.0, 0.33], [-0.16, -0.38, 0.2], 0.011, 0xe8e8f0);   // earpiece and its coiled wire
  K.eyes(head, { x: 0.28, y: 0.06, z: 0.15, r: 0.11, iris: 0x6a3a18, lid: FUR, lidK: 0.45, brow: 0xb88a58, browTilt: 0.18, yaw: 0.28 });
  return K.finish(g, kart, d, head, turn, wh, 'fennec');
}

// ---------- 08 Bristle, wild boar, mercenary leader, medium. Kart: the Ram Raider (blaze-orange armoured kart, gunmetal plates, bull bar)
function buildBristle(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, limb } = K;
  const ORANGE = 0xff7f1e, GUN = 0x4a4f58, GUN2 = 0x33363d, STEEL = 0x8d98a6, OLIVE = 0x5b6236, KHAKI = 0xa8955e, BLACK = 0x23232b, SILVER = 0xd0d6de;
  const FUR = 0x6e4c34, FUR2 = 0x2e2018, SNOUT = 0xb08072, TUSK = 0xf4ecd8;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.75, 0.4, 1.04), ORANGE, -0.05, 0.47, 0);
  add(kart, Bx(0.6, 0.32, 0.98), ORANGE, 1.0, 0.43, 0, 1, 1, 1, 0, 0, -0.12);
  add(kart, Bx(0.62, 0.05, 0.9), GUN, 1.0, 0.6, 0, 1, 1, 1, 0, 0, -0.12);                // armour plate on the nose
  for (const s of [-1, 1]) { add(kart, Bx(1.3, 0.17, 0.05), GUN, -0.1, 0.4, s * 0.545);   // low side armour with rivets (orange shows above it)
    for (const x of [-0.55, 0.35]) add(kart, S(0.03, 6, 4), STEEL, x, 0.44, s * 0.575);
    limb(kart, [1.25, 0.2, s * 0.42], [1.5, 0.64, s * 0.42], 0.05, STEEL); }              // bull bar uprights
  for (const [x, y] of [[1.35, 0.37], [1.49, 0.62]]) limb(kart, [x, y, -0.5], [x, y, 0.5], 0.045, STEEL);
  add(kart, Bx(0.06, 0.34, 0.3), GUN, 1.43, 0.45, 0, 1, 1, 1, 0, 0, -0.5);
  add(kart, Bx(1.15, 0.05, 0.9), BLACK, -0.1, 0.68, 0);
  add(kart, Bx(0.2, 0.62, 0.86), GUN2, -0.6, 0.98, 0, 1, 1, 1, 0, 0, 0.15);
  add(kart, Bx(0.6, 0.46, 0.92), ORANGE, -1.0, 0.75, 0);                                  // blaze-orange engine box with armour slots (the colour reads from behind)
  for (const z of [-0.15, 0.15]) add(kart, Bx(0.02, 0.26, 0.06), BLACK, -1.305, 0.75, z);
  for (const s of [-1, 1]) limb(kart, [-0.82, 0.7, s * 0.5], [-0.82, 1.5, s * 0.5], 0.05, GUN2);
  add(kart, Bx(0.1, 0.1, 1.06), GUN2, -0.82, 1.5, 0);
  limb(kart, [-1.2, 0.98, 0.38], [-1.45, 1.9, 0.38], 0.012, BLACK); add(kart, S(0.035, 8, 6), ORANGE, -1.45, 1.92, 0.38);   // radio whip
  for (const s of [-1, 1]) K.pipe(kart, [-1.0, 0.98, s * 0.3], [-1.22, 1.14, s * 0.3], 0.065, GUN2);
  const wh = K.wheels(kart, [[0.82, 0.76, 0.3], [0.82, -0.76, 0.3], [-0.76, 0.8, 0.38], [-0.76, -0.8, 0.38]], { rim: GUN, cap: ORANGE, spoke: BLACK, seg: 8, w: 0.42 });
  const turn = K.steering(kart, { x: 0.32, y: 0.98, r: 0.17, c: BLACK });
  const d = grp(kart, -0.3, 0.66, 0);
  add(d, Cy(0.34, 0.42, 0.62, 14), BLACK, 0, 0.31, 0);
  add(d, Cy(0.37, 0.45, 0.4, 14), OLIVE, 0, 0.3, 0);                                      // tactical vest with pouches
  for (const s of [-1, 1]) add(d, Bx(0.08, 0.14, 0.14), KHAKI, 0.42, 0.27, s * 0.17, 1, 1, 1, 0, s * 0.4, 0);
  add(d, Tr(0.19, 0.012, 4, 16), SILVER, 0.18, 0.54, 0, 1, 1, 1, PI / 2, 0, -0.75); add(d, Bx(0.02, 0.07, 0.045), SILVER, 0.37, 0.43, 0, 1, 1, 1, 0, 0, -0.15);   // dog tags
  for (const [x, y, a, h] of [[-0.33, 0.64, 1.0, 0.18], [-0.38, 0.5, 1.2, 0.16]]) add(d, Co(0.055, h, 5), FUR2, x, y, 0, 1, 1, 1, 0, 0, a);   // crest down the back
  K.arms(d, turn, { sh: [0.1, 0.5, 0.35], sleeve: FUR, hand: BLACK, handR: 0.12, armR: 0.1 });
  const head = grp(d, 0.03, 1.04, 0), HR = [0.462, 0.396, 0.418];
  add(head, S(0.44, 20, 16), FUR, 0, 0, 0, 1.05, 0.9, 0.95);
  add(head, Cy(0.15, 0.2, 0.32, 14), FUR, 0.42, -0.12, 0, 1, 1, 1, 0, 0, -PI / 2 - 0.15);   // snout
  add(head, Cy(0.155, 0.155, 0.03, 16), SNOUT, 0.585, -0.145, 0, 1, 1, 1, 0, 0, -PI / 2 - 0.15);
  for (const s of [-1, 1]) {
    add(head, S(0.035, 8, 6), 0x3a2420, 0.6, -0.14, s * 0.055, 0.5, 1.2, 0.8);
    add(head, Co(0.05, 0.3, 8), TUSK, 0.55, -0.12, s * 0.17, 1, 1, 1, s * 0.5, 0, 0.45);     // tusks curling up and out past the snout
    const ear = grp(head, -0.12, 0.3, s * 0.24, s * 0.4, 0, 0.25); add(ear, Co(0.1, 0.24, 8), FUR, 0, 0, 0); add(ear, Co(0.06, 0.16, 6), 0xd89a8a, 0.035, -0.02, 0);
  }
  for (const [th, h] of [[1.35, 0.11], [1.7, 0.14], [2.05, 0.15], [2.4, 0.15], [2.75, 0.14], [3.1, 0.12]]) {   // the bristly mane, forehead to neck (low and dense: a boar's ridge, not a punk crest)
    const [x, y] = K.surf(HR, Math.cos(th), Math.sin(th), 0); add(head, Co(0.085, h, 5), FUR2, x + Math.cos(th) * h * 0.2, y + Math.sin(th) * h * 0.2, 0, 1, 1, 0.7, 0, 0, th - PI / 2); }
  K.eyes(head, { x: 0.36, y: 0.08, z: 0.18, r: 0.09, iris: 0xc86a1a, lid: FUR, lidK: 0.5, brow: FUR2, browTilt: 0.4, yaw: 0.35 });
  return K.finish(g, kart, d, head, turn, wh, 'bristle');
}

// ---------- one-liners: shown as top-of-screen callouts, "NAME: line" in the racer's main colour (original lines, <= ~40 characters; the first
// line of each racer is the owner-approved sample, two of which run a little longer). Triggers and rationing live in game.html.
const RACER_LINES = {
  haymaker: ['Ding ding! Round two!', 'Fast hands, faster wheels.', 'Gloves up, foot down.', 'Stay on your toes back there!', "Champ's out front. Keep up!"],
  moss: ["Mud's just camouflage that hasn't dried.", 'Move out! Double time!', 'Eyes front, recruit!', 'Jungle rules: biggest vine wins.', 'You never saw me coming.'],
  dunkley: ['License, registration... and hand over that donut.', 'Pull over! ...Kidding. Bye!', 'Not on my watch.', 'Keep it under the limit, rookie.', 'Stay in your lane, folks.'],
  thistle: ['The road bends. So do I.', 'Patience is the fastest line.', 'A calm wheel turns true.', 'Balance first. Speed follows.', 'You rush. I arrive.'],
  nova: ["Engine's running. Always.", "Blink and I'm gone.", 'Clean in, clean out.', "I don't do rear-view mirrors.", "Catch me next time. You won't."],
  dusty: ["Reckon you'll be eating my dust, partner.", "Sun's going down on your lead.", 'Mind the tumbleweed, friend.', 'Easy now. Plenty of trail left.', 'Slow and steady wins the stampede.'],
  fennec: ["Not a scratch. My tie's still straight.", 'Pardon me. Coming through.', 'Ears up. Target acquired.', 'Tuxedo pressed. Rivals passed.', 'Mission complete. Home for dinner.'],
  bristle: ['Plan B. There never was a Plan A.', 'Squad, form up! ...Squad?', 'Tusks down. Full charge!', 'Contract says I win.', 'Bumper to bumper. My favourite.'],
};
// builders by id (RACER_IDS follows RACER_INFO: 01 haymaker, then the rival grid order)
const RACERS = { haymaker: buildHaymaker, moss: buildMoss, nova: buildNova, dunkley: buildDunkley, fennec: buildFennec, bristle: buildBristle, thistle: buildThistle, dusty: buildDusty };
const RACER_IDS = Object.keys(RACER_INFO);
function buildRacer(id, THREE) { return (RACERS[id] || buildHaymaker)(THREE); }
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
if (typeof module !== 'undefined') module.exports = { buildRacer, RACER_IDS, RACER_INFO, RACER_LINES, buildHaymaker, swapModel, swapDriver };
