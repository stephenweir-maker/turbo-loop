// Original action-hero dinosaur racers for Turbo Loop (round 52; the round 47 animal cast is in racers_v3_pre_r52.js). Each builder
// returns a THREE.Group: kart + driver, +x forward, ground at y = 0. Built from primitives and from geometry made here (lofted bodies,
// bevelled slabs), so the same code runs in the game and in the soft renderer (design/studio.js).
// Contract (used by game.html): userData = { kart, wheels[] (userData.front, .spin, .r), driver, head, steer (turns with
// the stick), hands, exhausts [[x,y,z]] in kart space, colors {main, trim}, id, name, animal, hero, kartName, cls, lines, rig, face, dangles }.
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
    const m = new THREE.Mesh(g, typeof c === 'number' ? mat(c, basic) : c); m.position.set(x || 0, y || 0, z || 0);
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
  // ---- round 52: geometry made here. Triangles over shared points become a non-indexed geometry with normals: smooth (averaged over the
  // faces round each point, for bodies) or flat (for plates). Each face is turned to point away from its reference point (f[3..5]).
  const bufGeo = (pos, nor) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g; };
  const triGeo = (V, F, smooth) => { const nV = new Float32Array(V.length * 3), fn = new Float32Array(F.length * 3);
    F.forEach((f, t) => { const a = V[f[0]], b = V[f[1]], c = V[f[2]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * ((a[0] + b[0] + c[0]) / 3 - f[3]) + ny * ((a[1] + b[1] + c[1]) / 3 - f[4]) + nz * ((a[2] + b[2] + c[2]) / 3 - f[5]) < 0) { const q = f[1]; f[1] = f[2]; f[2] = q; nx = -nx; ny = -ny; nz = -nz; }
      fn[t * 3] = nx; fn[t * 3 + 1] = ny; fn[t * 3 + 2] = nz; for (let k = 0; k < 3; k++) { const i = f[k] * 3; nV[i] += nx; nV[i + 1] += ny; nV[i + 2] += nz; } });
    const pos = new Float32Array(F.length * 9), nor = new Float32Array(F.length * 9);
    F.forEach((f, t) => { for (let k = 0; k < 3; k++) { const i = f[k], p = V[i], o = t * 9 + k * 3; pos[o] = p[0]; pos[o + 1] = p[1]; pos[o + 2] = p[2];
      let x = smooth ? nV[i * 3] : fn[t * 3], y = smooth ? nV[i * 3 + 1] : fn[t * 3 + 1], z = smooth ? nV[i * 3 + 2] : fn[t * 3 + 2]; const l = Math.hypot(x, y, z) || 1; nor[o] = x / l; nor[o + 1] = y / l; nor[o + 2] = z / l; } });
    return bufGeo(pos, nor); };
  // a lofted body: cross-sections along a path. rings [[x, y, up, half-width, down (default = up), z (default 0), squareness (default o.sq)]]:
  // "up" is the half-height on the path's left-hand side in the x-y plane (the top of a path that runs forward, the back of one that
  // runs up), "down" the other side. o: { seg (12), sq (2 = ellipse, more = boxier), open (no end caps) }
  const loft = (key, rings, o) => geo('L' + key, () => { o = o || {}; const seg = o.seg || 12, n = rings.length, V = [], F = [], C = rings.map(r => [r[0], r[1], r[5] || 0]);
    for (let i = 0; i < n; i++) { const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      let nx = -ty, ny = tx; const nl = Math.hypot(nx, ny); if (nl < 1e-6) { nx = 0; ny = 1; } else { nx /= nl; ny /= nl; }
      const sx = -tz * ny, sy = tz * nx, sz = tx * ny - ty * nx, r = rings[i], ru = r[2], rw = r[3], rd = r[4] == null ? ru : r[4], e = 2 / (r[6] || o.sq || 2);
      for (let j = 0; j < seg; j++) { const th = 2 * PI * j / seg, cu = Math.cos(th), su = Math.sin(th), h = Math.sign(cu) * Math.pow(Math.abs(cu), e) * (cu >= 0 ? ru : rd), w = Math.sign(su) * Math.pow(Math.abs(su), e) * rw;
        V.push([C[i][0] + nx * h + sx * w, C[i][1] + ny * h + sy * w, C[i][2] + sz * w]); } }
    for (let i = 0; i < n - 1; i++) { const m = [(C[i][0] + C[i + 1][0]) / 2, (C[i][1] + C[i + 1][1]) / 2, (C[i][2] + C[i + 1][2]) / 2];
      for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = (i + 1) * seg + (j + 1) % seg, d = (i + 1) * seg + j; F.push([a, b, c, m[0], m[1], m[2]], [a, c, d, m[0], m[1], m[2]]); } }
    if (!o.open) for (const i of [0, n - 1]) { const ci = V.length, q = C[i === 0 ? 1 : n - 2]; V.push(C[i]); for (let j = 0; j < seg; j++) F.push([ci, i * seg + j, i * seg + (j + 1) % seg, q[0], q[1], q[2]]); }
    return triGeo(V, F, true); });
  // a bevelled plate: a flat outline [[x, y]] (in the x-y plane), thickness t along z, the two faces inset (k) so the rim is a sharp edge
  const slab = (key, pts, t, k) => geo('P' + key, () => { const n = pts.length, V = [], F = []; k = k == null ? 0.72 : k; let cx = 0, cy = 0; for (const p of pts) { cx += p[0] / n; cy += p[1] / n; }
    for (const p of pts) V.push([p[0], p[1], 0]); for (const z of [t / 2, -t / 2]) for (const p of pts) V.push([cx + (p[0] - cx) * k, cy + (p[1] - cy) * k, z]); V.push([cx, cy, t / 2], [cx, cy, -t / 2]);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const q of [1, 2]) { const o = q * n; F.push([i, j, o + j, cx, cy, 0], [i, o + j, o + i, cx, cy, 0], [o + i, o + j, 3 * n + q - 1, cx, cy, 0]); } }
    return triGeo(V, F, false); });
  // sibling meshes that share a material become one mesh (their own position, rotation and scale baked in): the racer keeps every moving
  // group, and costs fewer draw calls. Skipped when the geometry is not real (the test stub).
  const rotM = r => { const cx = Math.cos(r.x), sx = Math.sin(r.x), cy = Math.cos(r.y), sy = Math.sin(r.y), cz = Math.cos(r.z), sz = Math.sin(r.z);
    const m = { X: [1, 0, 0, 0, cx, -sx, 0, sx, cx], Y: [cy, 0, sy, 0, 1, 0, -sy, 0, cy], Z: [cz, -sz, 0, sz, cz, 0, 0, 0, 1] }, o = typeof r.order === 'string' && r.order.length === 3 ? r.order : 'XYZ';
    const mul = (a, b) => { const c = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return c; };
    return mul(mul(m[o[0]], m[o[1]]), m[o[2]]); };
  const compact = root => { try { const groups = []; root.traverse(o => { if (!o.geometry && o.children && o.children.length > 1) groups.push(o); });
    for (const g of groups) { const by = new Map();
      for (const m of g.children) { if (!m.geometry || (m.children && m.children.length) || m.visible === false) continue; const P = m.geometry.attributes && m.geometry.attributes.position;
        if (!P || !ArrayBuffer.isView(P.array)) return; let l = by.get(m.material); if (!l) by.set(m.material, l = []); l.push(m); }
      for (const [mt, list] of by) { if (list.length < 2) continue; let nv = 0; for (const m of list) nv += m.geometry.index ? m.geometry.index.array.length : m.geometry.attributes.position.array.length / 3;
        const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3); let o = 0;
        for (const m of list) { const G = m.geometry, P = G.attributes.position.array, N = G.attributes.normal && ArrayBuffer.isView(G.attributes.normal.array) ? G.attributes.normal.array : null, I = G.index ? G.index.array : null, cnt = I ? I.length : P.length / 3;
          const R = rotM(m.rotation), s = m.scale, p = m.position, o0 = o;
          for (let v = 0; v < cnt; v++, o += 3) { const i = (I ? I[v] : v) * 3, x = P[i] * s.x, y = P[i + 1] * s.y, z = P[i + 2] * s.z;
            pos[o] = R[0] * x + R[1] * y + R[2] * z + p.x; pos[o + 1] = R[3] * x + R[4] * y + R[5] * z + p.y; pos[o + 2] = R[6] * x + R[7] * y + R[8] * z + p.z;
            if (N) { const a = N[i] / s.x, b = N[i + 1] / s.y, c = N[i + 2] / s.z; let nx = R[0] * a + R[1] * b + R[2] * c, ny = R[3] * a + R[4] * b + R[5] * c, nz = R[6] * a + R[7] * b + R[8] * c; const l = Math.hypot(nx, ny, nz) || 1; nor[o] = nx / l; nor[o + 1] = ny / l; nor[o + 2] = nz / l; } }
          if (!N) for (let q = o0; q + 8 < o; q += 9) { const ux = pos[q + 3] - pos[q], uy = pos[q + 4] - pos[q + 1], uz = pos[q + 5] - pos[q + 2], vx = pos[q + 6] - pos[q], vy = pos[q + 7] - pos[q + 1], vz = pos[q + 8] - pos[q + 2];
            let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; for (let k = 0; k < 3; k++) { nor[q + k * 3] = nx; nor[q + k * 3 + 1] = ny; nor[q + k * 3 + 2] = nz; } } }
        const first = g.children.indexOf(list[0]); for (const m of list) g.remove(m); const mm = new THREE.Mesh(bufGeo(pos, nor), mt); g.add(mm);
        if (first >= 0 && g.children.length > 1 && Array.isArray(g.children)) { g.children.pop(); g.children.splice(Math.min(first, g.children.length), 0, mm); } } }
  } catch (e) { /* keep the separate meshes */ } };
  // round 51: the rig registry a builder fills (generic, see RACERS.md "Animations"): face parts, dangles, hat, tie, prop (round 52: jaw, mouth corners, hips)
  const RIG = { face: { brows: [], lids: [], pupils: [], mouth: null, jaw: null, corners: [] }, dangles: [], hat: null, tie: null, prop: null, hips: null };
  const rest = g => { g.userData.rest = { x: g.position.x, y: g.position.y, z: g.position.z, rx: g.rotation.x, ry: g.rotation.y, rz: g.rotation.z }; return g; };
  // big mascot eyes. o: { x, y, z (half spacing), r, iris, lid (colour), lidK (0 open .. 1 shut), brow (colour), browTilt (+ = determined), yaw, pitch (the eye looks up a little),
  //  pupilS (pupil scale: depth, height, width), browS (brow scale: depth, height, width), browY (brow height over the eye, in eye radii), sx (eyeball depth), lash (colour: a dark rim over the eye) }
  // round 51: each eye's pupil (iris + pupil + glint), lid and brow sit in their own groups: they are the face parts (userData.face)
  const eyes = (head, o) => { for (const s of [-1, 1]) {
    const e = grp(head, o.x, o.y, s * o.z, 0, -s * (o.yaw == null ? 0.3 : o.yaw), o.pitch || 0), r = o.r, ps = o.pupilS || [0.58, 1.04, 1], bs = o.browS || [1, 1, 1];
    add(e, S(r, 16, 12), WHITE, 0, 0, 0, o.sx || 0.72, 1.1, 1);
    const pg = rest(grp(e)); pg.userData.r = r; pg.userData.s = s; RIG.face.pupils.push(pg);
    if (o.iris) add(pg, S(r * 0.7, 14, 10), o.iris, r * 0.36, 0, 0, 0.62, 1.06, 1);
    add(pg, S(r * 0.5, 12, 10), PUPIL, r * 0.52, 0, 0, ps[0], ps[1], ps[2]);
    add(pg, S(r * 0.17, 6, 5), WHITE, r * 0.75, r * 0.36, -s * r * 0.2, 1, 1, 1, 0, 0, 0, true);
    if (o.lid != null) { const ls = grp(e); ls.scale.set((o.sx || 0.72) * 1.08, 1.15, 1.05); const lg = rest(grp(ls)); lg.userData.r = r; lg.userData.k = o.lidK || 0.4; lg.userData.rot = 1;   // round 52: the lid is a cap that turns down over the eye
      add(lg, geo(`H${r}`, () => new THREE.SphereGeometry(r, 16, 8, 0, 2 * PI, 0, PI / 2)), o.lid, 0, 0, 0);
      if (o.lash != null) add(lg, Tr(r, r * 0.06, 4, 16), o.lash, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0);
      lg.rotation.z = 0.95 - 1.3 * lg.userData.k; RIG.face.lids.push(lg); }
    if (o.brow != null) { const bg = rest(grp(e, r * (o.browX == null ? 0.2 : o.browX), r * (o.browY || 1.28), 0, -s * (o.browTilt || 0), 0, 0)); bg.userData.r = r; bg.userData.s = s; bg.userData.tilt = o.browTilt || 0; add(bg, Bx(r * 0.45, r * 0.26, r * 1.35), o.brow, 0, 0, 0, bs[0], bs[1], bs[2]); RIG.face.brows.push(bg); }
  } };
  // a small smile (lower half-ring) on a face looking down +x; round 51: in its own group, the face's mouth part
  const smile = (head, x, y, R, c, t) => { const g = rest(grp(head, x, y, 0)); g.userData.r = R; add(g, Tr(R, t || 0.016, 4, 10, PI), c || 0x2a1c18, 0, 0, 0, 1, 1, 1, PI, PI / 2, 0); RIG.face.mouth = g; return g; };
  const mouth = (head, x, y, z, rz, build) => { const g = rest(grp(head, x, y, z, 0, 0, rz)); build(g); RIG.face.mouth = g; return g; };
  // round 52: a lower jaw that opens (a group at the hinge, the jaw runs along its +x; open = the angle at fully open, k0 = how open at rest 0..1)
  // and mouth corners (a short line at each corner of the mouth that turns up for a smile and down for a frown)
  const jaw = (head, x, y, o, build) => { const g = rest(grp(head, x, y, 0)); g.userData.open = (o && o.open) || 0.5; g.userData.k0 = (o && o.k0) || 0; build(g); RIG.face.jaw = g; g.rotation.z = -g.userData.k0 * g.userData.open; return g; };
  const corner = (head, x, y, z, len, c, r) => { for (const s of [-1, 1]) { const g = rest(grp(head, x, y, s * z)); g.userData.s = s; add(g, Cy(r || 0.014, (r || 0.014) * 1.5, len, 6), c, -len * 0.5, 0, 0, 1, 1, 1, 0, 0, PI / 2); RIG.face.corners.push(g); } };
  // dangles: o { k (gain), f (Hz), z (damping), ax ('y': the sideways lag turns the group about y, for parts that point backwards such as tails), sz (sign of the up-down lag) }
  const dangle = (g, o) => { rest(g); RIG.dangles.push(Object.assign({ obj: g, k: 1, f: 3.2, z: 0.3 }, o || {})); return g; };
  const tag = (name, g) => { rest(g); RIG[name] = g; return g; };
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
  // round 51: two-segment arms. Each arm is an upper-arm group at the shoulder (the shoulder ball and sleeve along its +x), a
  // forearm group at the elbow (elbow ball and forearm along its +x, one merged mesh) and a hand group at the forearm's end (hand and
  // optional cuff). All of them sit in the driver's "hands" group (userData.hands: a custom driver hides them). The animation aims
  // the arms at the steering-wheel grips every frame (two-bone IK), so the hands turn the wheel, and at pose targets for moves.
  const armSets = [];
  const merged = (key, parts) => geo(key, () => { // parts [[geometry, rz, x]]: rotated about z, moved along x, concatenated (one mesh)
    const out = new THREE.BufferGeometry(), names = ['position', 'normal', 'uv'];
    const gs = parts.map(([g0, rz, x]) => { const g = g0.clone().toNonIndexed ? g0.clone().toNonIndexed() : g0.clone(); if (rz) g.rotateZ(rz); if (x) g.translate(x, 0, 0); return g; });
    for (const n of names) { if (!gs.every(g => g.attributes[n])) continue; const len = gs.reduce((a, g) => a + g.attributes[n].array.length, 0), arr = new Float32Array(len); let o = 0;
      for (const g of gs) { arr.set(g.attributes[n].array, o); o += g.attributes[n].array.length; } out.setAttribute(n, new THREE.BufferAttribute(arr, n === 'uv' ? 2 : 3)); }
    return out; });
  // o: { sh [x, y, z] shoulder, sleeve, hand (colours), armR, handR, handS, cuff, cuffR, grip (the grip circle on the wheel), fore (forearm colour, default the sleeve), len (arm length / the shoulder-to-wheel distance, default 1.07: longer arms bend more at the elbow and reach a hat or a brow), extra(handGroup, side, forearmGroup) }
  const arms = (driver, turn, o) => {
    const b = turn.userData.base, r = o.grip || 0.16, ct = Math.cos(b.t), st = Math.sin(b.t);
    const hg = turn.userData.hands || (turn.userData.hands = grp(driver)); hg.name = 'hands';
    const aR = o.armR || 0.09, hR = o.handR || 0.11;
    for (const s of [-1, 1]) {
      const lx = -0.05, ly = r * 0.45, lz = s * r * 0.88;                                 // the grip on the wheel (turn space)
      const gx = b.x + lx * ct - ly * st - driver.position.x, gy = b.y + lx * st + ly * ct - driver.position.y;
      const sh = [o.sh[0], o.sh[1], s * o.sh[2]], L = Math.hypot(gx - sh[0], gy - sh[1], lz - sh[2]), ua = 0.54 * L * (o.len || 1.07), fa = 0.46 * L * (o.len || 1.07);
      const up = grp(hg, ...sh); up.rotation.order = 'YZX';
      add(up, S(aR * 1.15, 10, 8), o.sleeve, 0, 0, 0);
      add(up, Cy(aR * 0.92, aR, ua + aR * 0.4, 8), o.sleeve, (ua + aR * 0.4) / 2, 0, 0, 1, 1, 1, 0, 0, -PI / 2);
      const fo = grp(hg, ...sh); fo.rotation.order = 'YZX';
      add(fo, merged(`F${aR},${fa}`, [[S(aR * 0.95, 10, 8), 0, 0], [Cy(aR * 0.8, aR * 0.9, fa, 8), -PI / 2, fa / 2]]), o.fore == null ? o.sleeve : o.fore, 0, 0, 0);
      const hd = grp(fo, fa, 0, 0);
      add(hd, S(hR, 10, 8), o.hand, 0, 0, 0, ...(o.handS || [1, 1, 1]));
      if (o.cuff != null) add(hd, Cy(o.cuffR || 0.09, o.cuffR || 0.09, 0.09, 12), o.cuff, -hR * 0.95, 0, 0, 1, 1, 1, 0, 0, PI / 2);
      if (o.extra) o.extra(hd, s, fo);
      armSets.push({ side: s, up, fo, hand: hd, sh, ua, fa, grip: [lx, ly, lz], r: aR });
    } armSets.sort((p, q) => p.side - q.side); };                                         // [left (-z), right (+z)]
  // a prop held in one hand (shown only during a move): side 1 = right
  const prop = (side, build) => { const a = armSets.find(q => q.side === side) || armSets[0]; if (!a) return null; const g = tag('prop', grp(a.hand)); g.visible = false; build(g); return g; };
  // exhaust pipe from a (front) to b (open end); the flame comes out of b
  const ex = [];
  const pipe = (kart, a, b, r, c) => { limb(kart, a, b, r, c || CHROME, r * 1.15); add(kart, Cy(r * 1.2, r * 1.2, 0.05, 10), DARK, ...b, 1, 1, 1, 0, 0, PI / 2); ex.push(b.slice()); };
  const finish = (g, kart, driver, head, turn, wh, id) => {
    const meta = Object.assign({ id }, RACER_INFO[id]), s = { light: 0.92, medium: 1, heavy: 1.1 }[meta.cls]; g.scale.set(s, s, s);
    for (const w of wh) w.userData.y0 = w.position.y;
    rest(driver); rest(head);
    const rig = { torso: driver, head, arms: armSets.map(a => ({ side: a.side, up: a.up, fore: a.fo, hand: a.hand, sh: a.sh, ua: a.ua, fa: a.fa, grip: a.grip })), steer: turn,
      hat: RIG.hat, tie: RIG.tie, prop: RIG.prop, hips: RIG.hips };
    g.userData = Object.assign({ kart, wheels: wh, driver, head, steer: turn, hands: turn.userData.hands || null, exhausts: ex, lines: RACER_LINES[meta.id] || [],
      rig, face: RIG.face, dangles: RIG.dangles }, meta);
    try { const A = RACER_ANIM.create(g); RACER_ANIM.apply(A, g, { noWheels: true }); } catch (e) { /* the arms keep their build pose */ } // rest pose: hands on the wheel (and the racer's measures, taken before the meshes are merged)
    compact(g);
    return g; };
  return { PI, S, Cy, Bx, Tr, Co, add, grp, limb, surf, loft, slab, eyes, smile, mouth, jaw, corner, dangle, tag, prop, wheels, steering, arms, pipe, finish, rest, RIG, WHITE, DARK, CHROME, PUPIL };
}

// ---------- the cast: name, dinosaur, hero type, kart, class (light 0.92 / medium 1.0 / heavy 1.1 scale and bump mass) and colours (main: minimap dot,
// one-liner text, select card; trim: card bar, glider). Order: 01 jawbreaker (the default player), then the rival grid order (front row first).
// `animal` is the species shown on the select card (the key keeps its round 47 name so game.html and custom racers read it unchanged).
const RACER_INFO = {
  jawbreaker: { name: 'Jawbreaker', animal: 'T-rex', hero: 'kickboxing champ', kartName: 'Southpaw', cls: 'medium', colors: { main: 0xffc21f, trim: 0xe0262f } },
  ridge: { name: 'Major Ridge', animal: 'stegosaurus', hero: 'jungle commando', kartName: 'Swamp Runner', cls: 'heavy', colors: { main: 0x4caa3c, trim: 0xb9a76a } },
  clutch: { name: 'Clutch', animal: 'velociraptor', hero: 'getaway driver', kartName: 'Ghost Plate', cls: 'light', colors: { main: 0xff4fae, trim: 0x1e1e26 } },
  noggin: { name: 'Sarge Noggin', animal: 'pachycephalosaurus', hero: 'street cop', kartName: 'Unit 9', cls: 'heavy', colors: { main: 0x2f6fe6, trim: 0xffffff } },
  talon: { name: 'Agent Talon', animal: 'troodon', hero: 'secret agent', kartName: 'Black Tie', cls: 'light', colors: { main: 0x8f55ea, trim: 0x1e1e26 } },
  bulwark: { name: 'Bulwark', animal: 'ankylosaurus', hero: 'mercenary leader', kartName: 'Ram Raider', cls: 'medium', colors: { main: 0xff7f1e, trim: 0x4a4f58 } },
  reed: { name: 'Master Reed', animal: 'parasaurolophus', hero: 'kung-fu master', kartName: 'Still Water', cls: 'light', colors: { main: 0xd8322c, trim: 0xd8c873 } },
  tex: { name: 'Tri-Horn Tex', animal: 'triceratops', hero: 'gunslinger', kartName: 'Tumbleweed', cls: 'heavy', colors: { main: 0x1fb8b0, trim: 0xa8743e } },
};

// ---------- shared dinosaur anatomy (round 52). Everything is in the driver's space (pivot at the seat, +x forward, y up) ----------
function dinoParts(K) {
  const { PI, S, Cy, Bx, Co, add, grp, loft, slab } = K, MOUTH = 0x641828, TONGUE = 0xff8296, TOOTH = 0xfffdf2;
  // a row of cone teeth down both sides of a jaw: from [x0, z0] (back) to [x1, z1] (front) at height y; dir -1 = pointing down (upper
  // teeth), +1 = up; front = how many across the front; alt = every other tooth shorter
  const teeth = (g, o) => { const n = o.n, h = o.h, r = o.r || h * 0.42, c = o.c || TOOTH, rot = o.dir < 0 ? PI : 0;
    for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0, x = o.x0 + (o.x1 - o.x0) * u, z = o.z0 + (o.z1 - o.z0) * u, hh = h * (i % 2 && o.alt ? 0.72 : 1);
      for (const s of [-1, 1]) add(g, Co(r, hh, 5), c, x, o.y + o.dir * hh * 0.5, s * z, 1, 1, 1, rot, 0, 0); }
    for (let i = 0; i < (o.front || 0); i++) add(g, Co(r, h * 0.8, 5), c, o.x1 + (o.fx == null ? 0.03 : o.fx), o.y + o.dir * h * 0.4, (i - (o.front - 1) / 2) * (o.z1 * 1.7 / o.front), 1, 1, 1, rot, 0, 0); };
  // the body: a pear-shaped torso from the seat to the shoulders. o: { c, W (half-width), D (half-depth), H (shoulder height), lean (shoulders forward), sq, belly (colour), key }
  const torso = (d, o) => { const W = o.W, D = o.D, H = o.H, l = o.lean || 0.05;
    const m = add(d, loft(`to${W},${D},${H},${l},${o.sq || 2}`, [[-0.02, -0.04, D * 0.86, W * 0.9, D * 0.86], [-0.02, H * 0.28, D, W, D * 1.04], [l * 0.5, H * 0.64, D * 0.92, W * 0.92, D * 0.96], [l, H * 0.92, D * 0.74, W * 0.76, D * 0.74], [l, H, D * 0.5, W * 0.52, D * 0.5]], { seg: 16, sq: o.sq || 2 }), o.c);
    if (o.belly != null) add(d, S(1, 14, 10), o.belly, D * 0.42 + l * 0.4, H * 0.42, 0, D * 0.7, H * 0.44, W * 0.66);
    return m; };
  // the neck: from the shoulders up into the head. o: { c, from [x, y], to [x, y], r, w (half-width), belly }
  const neck = (d, o) => { const a = o.from, b = o.to, r = o.r, w = o.w || r * 1.05;
    add(d, loft(`nk${a},${b},${r},${w}`, [[a[0], a[1], r * 1.1, w * 1.12], [(a[0] + b[0]) / 2 + (o.bow || 0), (a[1] + b[1]) / 2, r, w], [b[0], b[1], r * 0.94, w * 0.94]], { seg: 12, open: true }), o.c);
    if (o.belly != null) add(d, loft(`nb${a},${b},${r},${w}`, [[a[0] + r * 0.62, a[1], r * 0.5, w * 0.62], [(a[0] + b[0]) / 2 + (o.bow || 0) + r * 0.6, (a[1] + b[1]) / 2, r * 0.5, w * 0.6], [b[0] + r * 0.56, b[1], r * 0.48, w * 0.56]], { seg: 10, open: true }), o.belly); };
  // the tail: a chain of springy segments in the hips group (the hips keep the kart's orientation while the torso twists and bows, so
  // the tail stays in its slot in the seat). o: { c, at [x, y] (root), el (elevation of the root segment, rad), w (width / height),
  // segs [[length, r0, r1, bend (rad, + = up), yaw (rad)]], k (spring gain) }. Returns the segment groups (their +x runs along the tail, +y is the top).
  const tail = (d, o) => { const R = K.RIG, hips = R.hips || (R.hips = K.rest(grp(d))), out = [], w = o.w || 1; hips.rotation.order = 'ZXY'; let par = hips, pl = 0;
    o.segs.forEach(([L, ra, rb, bend, yaw], i) => { const g = i ? grp(par, pl, 0, 0, 0, yaw || 0, bend || 0) : grp(par, o.at[0], o.at[1], 0, 0, PI + (yaw || 0), o.el);
      K.dangle(g, { k: (o.k || 1) * (i ? 0.55 + 0.25 * i : 0.3), f: 2.4 + 0.5 * i, z: 0.34, ax: 'y', sz: -1, vs: -1 });
      add(g, loft(`tl${L},${ra},${rb},${w}`, [[-ra * 0.7, 0, ra * 0.55, ra * 0.55 * w], [-ra * 0.25, 0, ra * 0.95, ra * 0.95 * w], [L * 0.5, 0, (ra + rb) / 2, (ra + rb) / 2 * w], [L, 0, rb, rb * w], [L + rb * 0.7, 0, rb * 0.5, rb * 0.5 * w]], { seg: 10 }), o.c);
      out.push(g); par = g; pl = L; });
    return out; };
  // the inside of the mouth: a dark roof under the snout (head space) and a dark floor with a tongue on the jaw (jaw space), both cut to
  // the jaw's outline. rings = the jaw's loft rings, at = the jaw hinge in head space, y = the mouth line in head space
  const mouthIn = (head, jw, rings, at, y, key) => { const P = rings.filter(r => r[0] > 0.02).map(r => [r[0], r[3] * 0.74]), out = P.concat(P.slice().reverse().map(p => [p[0], -p[1]])), x1 = P[P.length - 1][0];
    add(head, slab('mr' + key, out, 0.012, 0.96), MOUTH, at[0], y - 0.004, 0, 1, 1, 1, PI / 2, 0, 0);
    add(jw, slab('mr' + key, out, 0.012, 0.96), MOUTH, 0, rings[2][1] + rings[2][2] + 0.002, 0, 1, 1, 1, PI / 2, 0, 0);
    add(jw, S(1, 10, 6), TONGUE, x1 * 0.56, rings[2][1] + rings[2][2] + 0.012, 0, x1 * 0.34, 0.02, P[1][1] * 0.6); };
  const nostrils = (head, x, y, z, r, c) => { for (const s of [-1, 1]) add(head, S(r, 8, 6), c, x, y, s * z, 1.2, 0.8, 0.9); };
  // a feather along +x: a leaf-shaped blade (length L, width w) with a darker tip; flat = lying across z (seen from above and behind) instead of standing up
  const LEAF = [[0, 0.1], [0.22, 0.46], [0.6, 0.5], [0.88, 0.3], [1, 0], [0.88, -0.3], [0.6, -0.5], [0.22, -0.46], [0, -0.1]], TIP = [[0.74, 0.42], [0.88, 0.3], [1, 0], [0.88, -0.3], [0.74, -0.42], [0.8, 0]];
  // (o.yaw fans flat feathers out sideways; standing feathers take yaw / rz as plain rotations)
  const feather = (g, c, tip, L, w, o) => { o = o || {}; const x = o.x || 0, y = o.y || 0, z = o.z || 0, t = o.t || 0.035, rx = o.flat ? PI / 2 : (o.roll || 0), ry = o.flat ? 0 : (o.yaw || 0), rz = o.flat ? -(o.yaw || 0) : (o.rz || 0);
    add(g, slab(`fe${L},${w},${t}`, LEAF.map(p => [p[0] * L, p[1] * w]), t), c, x, y, z, 1, 1, 1, rx, ry, rz);
    if (tip != null) add(g, slab(`ft${L},${w},${t}`, TIP.map(p => [p[0] * L * 1.01, p[1] * w * 1.04]), t * 1.25), tip, x, y, z, 1, 1, 1, rx, ry, rz); };
  // a bony plate standing on a back: a kite outline (width along its x, height along its y), with a painted patch on both faces
  const KITE = [[-0.32, 0], [-0.58, 0.44], [-0.3, 0.84], [0, 1], [0.3, 0.84], [0.58, 0.44], [0.32, 0]];
  // c2: a painted blotch on both faces; order: the rotation order (e.g. 'ZYX' to splay a plate that follows a sloping back)
  const plate = (g, c, c2, h, x, y, z, rx, ry, rz, w, order) => { w = w || 1; const m = add(g, slab(`pl${h},${w}`, KITE.map(p => [p[0] * h * w, p[1] * h - h * 0.12]), h * 0.2, 0.66), c, x, y, z, 1, 1, 1, rx, ry, rz); if (order) m.rotation.order = order;
    if (c2 != null) for (const [k, B] of [['a', [[-0.44, 0.3], [-0.16, 0.26], [-0.05, 0.46], [-0.28, 0.62], [-0.47, 0.48]]], ['b', [[0.08, 0.58], [0.3, 0.46], [0.37, 0.66], [0.14, 0.82]]]]) {
      const q = add(g, slab(`pp${k}${h},${w}`, B.map(p => [p[0] * h * w, p[1] * h - h * 0.12]), h * 0.225, 0.85), c2, x, y, z, 1, 1, 1, rx, ry, rz); if (order) q.rotation.order = order; } };
  // a row of small triangular spines down a back or a tail: pts [[x, y, height, lean (rad from +y towards -x)]], in the group's x-y plane
  const spines = (g, c, pts, w) => { for (const [x, y, h, a] of pts) add(g, Co(h * 0.42, h, 4), c, x - Math.sin(a || 0) * h * 0.4, y + Math.cos(a || 0) * h * 0.4, 0, 1, 1, w || 0.5, 0, 0, a || 0); };
  return { teeth, torso, neck, tail, mouthIn, nostrils, feather, plate, spines, MOUTH, TONGUE, TOOTH };
}
// the driver's seat. Default: two bolsters with a slot down the middle of the back for the tail, and a low lumbar bar. low: a bench with a
// low backrest (the tail, back plates or armour go over it)
function dinoSeat(K, kart, o) { const { add, Bx } = K, t = o.tilt == null ? 0.16 : o.tilt, gap = o.gap || 0.46, bw = (o.w - gap) / 2;
  if (o.low) { add(kart, Bx(o.t || 0.16, o.h, o.w), o.c, o.x, o.y, 0, 1, 1, 1, 0, 0, t); if (o.c2 != null) add(kart, Bx((o.t || 0.16) + 0.03, 0.06, o.w + 0.04), o.c2, o.x - o.h * 0.5 * Math.sin(t), o.y + o.h * 0.5, 0, 1, 1, 1, 0, 0, t); return; }
  for (const s of [-1, 1]) add(kart, Bx(o.t || 0.16, o.h, bw), o.c, o.x, o.y, s * (gap / 2 + bw / 2), 1, 1, 1, 0, 0, t);
  add(kart, Bx(o.t || 0.16, o.h * 0.3, gap + 0.02), o.c2 == null ? o.c : o.c2, o.x + (o.h * 0.35) * Math.sin(t), o.y - o.h * 0.35, 0, 1, 1, 1, 0, 0, t); }
// ---------- 01 Jawbreaker, T-rex, kickboxing champ, medium (the default player racer). Kart: the Southpaw (champion gold, a roll cage
// made as boxing-ring corner posts and ropes: red corner rear left, blue corner rear right, white neutral corners at the front)
function buildJawbreaker(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, loft, slab, WHITE } = K, Dn = dinoParts(K);
  const GOLD = 0xffc21f, GOLD2 = 0xd99a10, RED = 0xe0262f, RED2 = 0xb01822, BLUE = 0x2f5fd8, CANVAS = 0xeae6dc, DARK = 0x2a2a38;
  const SKIN = 0xf59a1c, STRIPE = 0xc9661a, BELLY = 0xffe7ae;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.7, 0.3, 1.0), GOLD, 0, 0.4, 0);
  add(kart, S(0.55), GOLD, 0.82, 0.38, 0, 1.0, 0.42, 0.95);
  add(kart, Bx(0.24, 0.2, 1.3), RED, 1.36, 0.26, 0);                                    // padded front bumper
  for (const z of [-0.62, 0.62]) add(kart, S(0.4), GOLD, 0.05, 0.36, z, 1.6, 0.42, 0.42);
  add(kart, Bx(1.25, 0.06, 0.86), CANVAS, -0.1, 0.57, 0);                               // ring-canvas floor
  dinoSeat(K, kart, { x: -0.62, y: 0.85, h: 0.6, w: 0.8, c: DARK, c2: RED2 });           // seat: two bolsters, the tail goes between them
  add(kart, Bx(0.55, 0.42, 0.8), 0x3a3a4c, -0.95, 0.66, 0);
  for (const z of [-0.27, 0.27]) K.pipe(kart, [-1.08, 0.54, z], [-1.42, 0.58, z], 0.07);
  add(kart, Cy(0.17, 0.17, 0.04, 18), GOLD, -1.245, 0.72, 0, 1, 1, 1, 0, 0, PI / 2);    // champion's plate on the engine
  const FX = 0.4, BX = -1.12, PZ = 0.56;                                                // ring posts, pads and ropes
  for (const x of [FX, BX]) for (const s of [-1, 1]) { add(kart, Cy(0.035, 0.035, 0.8, 8), DARK, x, 0.95, s * PZ);
    add(kart, Cy(0.075, 0.075, 0.26, 10), x < 0 ? (s < 0 ? RED : BLUE) : WHITE, x, 1.3, s * PZ); }
  for (const [y, c] of [[1.02, WHITE], [1.24, RED]]) { for (const s of [-1, 1]) add(kart, Cy(0.024, 0.024, FX - BX, 6), c, (FX + BX) / 2, y, s * PZ, 1, 1, 1, 0, 0, PI / 2);
    add(kart, Cy(0.024, 0.024, 2 * PZ, 6), c, BX, y, 0, 1, 1, 1, PI / 2, 0, 0); }
  const wh = K.wheels(kart, [[0.78, 0.7, 0.27], [0.78, -0.7, 0.27], [-0.72, 0.74, 0.34], [-0.72, -0.74, 0.34]], { rim: WHITE, cap: RED, spoke: GOLD2 });
  const turn = K.steering(kart, { x: 0.24, y: 0.98, r: 0.19, c: DARK, c2: RED });
  const d = grp(kart, -0.32, 0.6, 0);
  Dn.torso(d, { c: SKIN, W: 0.36, D: 0.34, H: 0.6, lean: 0.08, belly: BELLY });
  Dn.neck(d, { c: SKIN, from: [0.08, 0.5], to: [0.1, 0.98], r: 0.24, w: 0.25, belly: BELLY });
  for (const [y, sx] of [[0.2, 1], [0.36, 0.92], [0.5, 0.78]]) add(d, S(0.13, 10, 6), STRIPE, -0.31 + y * 0.12, y, 0, 0.3, 0.26, 2.0 * sx);   // tiger stripes across the back
  Dn.spines(d, STRIPE, [[-0.16, 0.92, 0.13, 1.1], [-0.17, 0.77, 0.14, 1.3], [-0.24, 0.62, 0.15, 1.2]]);   // small spines down the neck
  K.arms(d, turn, { sh: [0.24, 0.42, 0.28], sleeve: SKIN, hand: RED, handR: 0.17, handS: [1.15, 1, 1.05], armR: 0.075, cuff: WHITE, cuffR: 0.1, grip: 0.2,
    extra: (hd, s) => add(hd, S(0.07, 8, 6), RED, 0.04, 0.02, -s * 0.135, 1.1, 0.9, 0.9) });   // huge boxing gloves (with thumbs) on tiny arms
  const tl = Dn.tail(d, { c: SKIN, at: [-0.2, 0.3], el: 0.86, w: 0.92, segs: [[0.55, 0.24, 0.18], [0.45, 0.18, 0.11, -0.36, 0.22], [0.44, 0.11, 0.035, -0.38, 0.4]] });
  for (const [k, x, r] of [[0, 0.18, 0.21], [0, 0.42, 0.185], [1, 0.14, 0.155], [1, 0.34, 0.12], [2, 0.12, 0.09], [2, 0.28, 0.06]]) add(tl[k], S(1, 10, 6), STRIPE, x, r * 0.72, 0, 0.05, r * 0.36, r * 0.86);   // and down the tail
  const head = grp(d, 0.12, 1.12, 0);
  add(head, loft('jbSkull', [[-0.44, 0.04, 0.1, 0.12, 0.1], [-0.38, 0.05, 0.27, 0.28, 0.22], [-0.18, 0.07, 0.36, 0.38, 0.26], [0.05, 0.08, 0.37, 0.4, 0.24], [0.24, 0.05, 0.33, 0.38, 0.21], [0.42, 0.02, 0.27, 0.34, 0.18], [0.6, 0, 0.25, 0.31, 0.16], [0.72, -0.02, 0.2, 0.26, 0.14], [0.79, -0.05, 0.1, 0.17, 0.09]], { seg: 16, sq: 2.6 }), SKIN);
  Dn.nostrils(head, 0.74, 0.12, 0.11, 0.03, STRIPE);
  Dn.spines(head, STRIPE, [[-0.3, 0.3, 0.12, 0.8], [-0.41, 0.15, 0.12, 1.25]]);
  Dn.teeth(head, { x0: 0.24, z0: 0.355, x1: 0.72, z1: 0.24, y: -0.15, n: 6, h: 0.09, dir: -1, front: 3, alt: true });
  const JAW = [[-0.1, -0.02, 0.03, 0.22, 0.11], [0.1, -0.03, 0.035, 0.33, 0.19], [0.36, -0.03, 0.03, 0.31, 0.18], [0.58, -0.02, 0.03, 0.27, 0.15], [0.73, -0.01, 0.025, 0.2, 0.11], [0.79, 0, 0.012, 0.1, 0.05]];
  const jw = K.jaw(head, -0.02, -0.17, { open: 0.5, k0: 0.3 }, j => { add(j, loft('jbJaw', JAW, { seg: 14, sq: 2.6 }), BELLY);
    Dn.teeth(j, { x0: 0.26, z0: 0.27, x1: 0.7, z1: 0.17, y: 0.02, n: 5, h: 0.07, dir: 1, front: 2, alt: true }); });
  Dn.mouthIn(head, jw, JAW, [-0.02, -0.17], -0.16, 'jb');
  K.corner(head, 0.2, -0.16, 0.365, 0.13, STRIPE, 0.018);
  K.eyes(head, { x: 0.3, y: 0.14, z: 0.265, r: 0.17, iris: 0x8a4a1a, lid: SKIN, lidK: 0.22, brow: STRIPE, browTilt: 0.34, browY: 0.9, browX: 0.42, yaw: 0.55, browS: [1.5, 1.0, 1.0] });
  // the red champion's headband: across the brow, round the head, tied at the back with two tails
  add(head, loft('jbBand', [[-0.1815, 0.2585, 0.37, 0.415, 0.36], [-0.1185, 0.1815, 0.37, 0.415, 0.36]], { seg: 16, sq: 2.6, open: true }), RED);
  add(head, S(0.075, 8, 6), RED, -0.45, -0.02, 0, 1, 1, 1.3);
  for (const s of [-1, 1]) { const t = K.dangle(grp(head, -0.47, -0.03, s * 0.04, 0, PI + s * 0.62, 0.1 - s * 0.12), { k: 1.5, f: 2.6, ax: 'y', sz: -1, vs: -1 });
    add(t, slab('jbTail', [[0, 0.05], [0.46, 0.085], [0.38, 0], [0.48, -0.08], [0, -0.05]], 0.035), RED); }
  return K.finish(g, kart, d, head, turn, wh, 'jawbreaker');
}

// ---------- 02 Major Ridge, stegosaurus, jungle commando, heavy. Kart: the Swamp Runner (jungle-green camo buggy, front winch, jerrycans)
function buildRidge(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, limb, loft, slab } = K, Dn = dinoParts(K);
  const JUNGLE = 0x4caa3c, JUNGLE2 = 0x2c6e26, OLIVE = 0x5d6b2c, KHAKI = 0xb9a76a, MUD = 0x7a5a38, STEEL = 0x8d98a6, DARK = 0x2a2a38, BLACK = 0x23232b;
  const SKIN = 0x86cc52, SKIN2 = 0x4f9a3c, BELLY = 0xe9eeb4, HORN = 0xf0e4c2, SILVER = 0xd0d6de, BERET = 0xa8915a, PLATE = 0xcdbb78;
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
  dinoSeat(K, kart, { low: true, x: -0.66, y: 0.8, h: 0.2, w: 0.9, t: 0.18, c: OLIVE, c2: KHAKI });   // a low bench: the back plates and the tail go over it
  add(kart, Bx(0.6, 0.4, 0.9), DARK, -1.0, 0.72, 0);
  for (const s of [-1, 1]) { limb(kart, [-1.24, 0.6, s * 0.5], [-1.24, 1.16, s * 0.5], 0.045, BLACK);   // a low black rack bar over the jerrycans (the tail swings above it)
    add(kart, Bx(0.14, 0.34, 0.24), OLIVE, -1.38, 0.78, s * 0.2); }                     // jerrycans on the back
  add(kart, Bx(0.09, 0.09, 1.08), BLACK, -1.24, 1.16, 0);
  add(kart, Cy(0.07, 0.07, 0.62, 10), BLACK, -1.05, 1.2, -0.44); K.pipe(kart, [-1.05, 1.5, -0.44], [-1.17, 1.54, -0.44], 0.08, BLACK); // tall swamp exhaust
  const wh = K.wheels(kart, [[0.85, 0.8, 0.33], [0.85, -0.8, 0.33], [-0.8, 0.84, 0.42], [-0.8, -0.84, 0.42]], { rim: OLIVE, cap: KHAKI, spoke: KHAKI, seg: 8, w: 0.44 });
  const turn = K.steering(kart, { x: 0.36, y: 1.04, r: 0.18, c: BLACK });
  const d = grp(kart, -0.3, 0.7, 0);
  // hunched forward over the wheel with an arched back, so the two rows of plates stand up along it
  const BODY = [[-0.22, -0.04, 0.24, 0.38, 0.26], [-0.16, 0.2, 0.32, 0.44, 0.34], [-0.02, 0.44, 0.34, 0.44, 0.32], [0.14, 0.62, 0.26, 0.36, 0.24], [0.24, 0.72, 0.16, 0.26, 0.16]];
  add(d, loft('rdBody', BODY, { seg: 16, sq: 2.2 }), SKIN);
  add(d, S(1, 14, 10), BELLY, 0.2, 0.22, 0, 0.27, 0.3, 0.32);
  Dn.neck(d, { c: SKIN, from: [0.2, 0.64], to: [0.3, 0.98], r: 0.24, w: 0.26, belly: BELLY });
  for (const [x, y, z, sy, sz] of [[0.2, 0.5, -0.36, 1.1, 0.8], [0.1, 0.2, 0.42, 1.3, 0.7], [-0.2, 0.3, -0.42, 0.9, 0.9]]) add(d, S(0.13, 10, 6), SKIN2, x, y, z, 0.9, sy, sz);   // camo blotches on the hide
  // the stegosaurus plates: two rows along the arched back, staggered and splayed outwards, each painted with a camo patch
  const CAM = [JUNGLE2, MUD, OLIVE, JUNGLE2, OLIVE, MUD]; let pn = 0; const pc = () => CAM[pn++ % 6];
  const onBack = u => { const q = u * (BODY.length - 1), i = Math.min(BODY.length - 2, Math.floor(q)), f = q - i, a = BODY[i], b = BODY[i + 1], tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty), up = a[2] + (b[2] - a[2]) * f - 0.04;
    return [a[0] + tx * f - ty / tl * up, a[1] + ty * f + tx / tl * up, Math.atan2(ty, tx)]; };
  for (const [u, h, s] of [[0.1, 0.36, 1], [0.27, 0.5, -1], [0.44, 0.62, 1], [0.61, 0.62, -1], [0.78, 0.5, 1], [0.94, 0.36, -1]]) { const [x, y, a] = onBack(u); Dn.plate(d, PLATE, pc(), h, x, y, s * 0.13, s * 0.6, 0, a + (u - 0.5) * 0.5, 0.66, 'ZYX'); }
  K.arms(d, turn, { sh: [0.1, 0.54, 0.43], sleeve: SKIN, hand: SKIN2, handR: 0.14, handS: [1.15, 0.9, 1.05], armR: 0.115, cuff: OLIVE, cuffR: 0.125, len: 1.18 });
  { const tags = K.dangle(grp(d, 0.47, 0.52, 0, 0, 0, -0.1), { k: 1.3, f: 2.8 });                                   // dog tags on a chain
    add(d, Tr(0.27, 0.016, 4, 18), SILVER, 0.24, 0.66, 0, 1, 1, 1.02, PI / 2, -0.5, 0);
    for (const [z, r] of [[-0.035, 0.2], [0.045, -0.25]]) add(tags, slab('tag', [[-0.04, 0], [-0.04, -0.12], [0, -0.145], [0.04, -0.12], [0.04, 0]], 0.022, 0.85), SILVER, 0.02 + Math.abs(z) * 0.3, -0.02, z, 1, 1, 1, r * 0.4, PI / 2, 0); }
  const tl = Dn.tail(d, { c: SKIN, at: [-0.34, 0.42], el: 0.5, w: 0.95, segs: [[0.5, 0.22, 0.17, 0, 0.1], [0.44, 0.17, 0.11, -0.12, 0.25], [0.42, 0.11, 0.04, -0.12, 0.25]] });
  for (const [k, x, h, s] of [[0, 0.16, 0.4, -1], [0, 0.4, 0.36, 1], [1, 0.14, 0.3, -1], [1, 0.34, 0.24, 1]]) Dn.plate(tl[k], PLATE, pc(), h, x, (k ? 0.11 : 0.16), s * 0.08, s * 0.55, 0, 0, 0.66);
  for (const [x, a] of [[0.2, 1], [0.2, -1], [0.33, 1], [0.33, -1]]) add(tl[2], Co(0.045, 0.3, 6), HORN, x, 0.08, a * 0.11, 1, 1, 1, a * 1.0, 0, -0.35);   // the four tail spikes
  add(tl[0], S(0.12, 10, 6), SKIN2, 0.3, -0.02, 0.17, 1.3, 0.9, 0.5);
  const head = grp(d, 0.36, 1.1, 0);
  add(head, loft('rdSkull', [[-0.42, 0.02, 0.1, 0.12, 0.1], [-0.35, 0.03, 0.27, 0.29, 0.23], [-0.15, 0.05, 0.37, 0.39, 0.28], [0.06, 0.05, 0.38, 0.4, 0.26], [0.25, 0, 0.31, 0.35, 0.2], [0.42, -0.05, 0.23, 0.28, 0.15], [0.57, -0.09, 0.17, 0.22, 0.11], [0.67, -0.12, 0.1, 0.14, 0.08]], { seg: 16, sq: 2.2 }), SKIN);
  add(head, loft('rdBeak', [[0.6, -0.1, 0.165, 0.215, 0.11], [0.67, -0.125, 0.115, 0.15, 0.085], [0.725, -0.15, 0.04, 0.06, 0.04]], { seg: 12, sq: 2.2 }), HORN);   // a blunt beak
  Dn.nostrils(head, 0.52, 0.085, 0.09, 0.024, SKIN2);
  for (const [x, y, z] of [[0.16, 0.3, 0.2], [-0.3, 0.1, 0.24], [-0.2, -0.05, -0.33]]) add(head, S(0.1, 10, 6), SKIN2, x, y, z, 1, 0.5, 1.1);
  const JAW = [[-0.1, -0.02, 0.03, 0.2, 0.1], [0.1, -0.03, 0.035, 0.31, 0.16], [0.32, -0.03, 0.03, 0.27, 0.14], [0.5, -0.02, 0.03, 0.21, 0.11], [0.62, -0.01, 0.025, 0.14, 0.08], [0.68, 0, 0.012, 0.07, 0.04]];
  const jw = K.jaw(head, -0.02, -0.21, { open: 0.45, k0: 0.06 }, j => { add(j, loft('rdJaw', JAW, { seg: 14, sq: 2.2 }), BELLY); });
  Dn.mouthIn(head, jw, JAW, [-0.02, -0.21], -0.2, 'rd');
  K.corner(head, 0.2, -0.2, 0.335, 0.12, SKIN2, 0.018);
  K.eyes(head, { x: 0.29, y: 0.1, z: 0.26, r: 0.17, iris: 0x7a5a2a, lid: SKIN, lidK: 0.36, brow: JUNGLE2, browTilt: 0.3, browY: 0.9, browX: 0.42, yaw: 0.55, browS: [1.4, 1.0, 1.0] });
  const hat = K.tag('hat', grp(head, 0.02, 0.4, 0.06, 0.2, 0, 0.1));                     // khaki beret, pulled down to one side
  add(hat, S(0.33, 16, 8), BERET, 0, 0.05, 0.05, 1.05, 0.34, 1.12);
  add(hat, Cy(0.27, 0.29, 0.06, 16), 0x6e5a34, 0.02, -0.02, 0);
  add(hat, Cy(0.02, 0.02, 0.06, 6), BERET, 0, 0.17, 0.05);
  return K.finish(g, kart, d, head, turn, wh, 'ridge');
}

// ---------- 03 Clutch, velociraptor, getaway driver, light. Kart: the Ghost Plate (black muscle kart, pink stripes and rims, a blank plate)
function buildClutch(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, loft, slab } = K, Dn = dinoParts(K);
  const PINK = 0xff4fae, BLACK = 0x1e1e26, BLACK2 = 0x30303c, DARK = 0x2a2a38, CHROME = 0xc9d2dc, PLATE = 0xf0f2f4, TAIL = 0xff2a3a;
  const SKIN = 0xff5cb4, SKIN2 = 0xd42f8c, BELLY = 0xffc6e2, INK = 0x16161c;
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
  dinoSeat(K, kart, { x: -0.62, y: 0.8, h: 0.5, w: 0.72, t: 0.14, gap: 0.36, c: BLACK2, c2: PINK, tilt: 0.18 });
  add(kart, Bx(0.5, 0.36, 0.86), BLACK, -1.0, 0.6, 0);
  for (const s of [-1, 1]) { add(kart, Bx(0.26, 0.14, 0.16), CHROME, -0.94, 0.85, s * 0.3); add(kart, Bx(0.16, 0.08, 0.14), BLACK2, -0.94, 0.95, s * 0.3); }   // twin blowers, one each side of the tail
  add(kart, Bx(0.2, 0.06, 0.9), BLACK, -1.28, 0.8, 0, 1, 1, 1, 0, 0, -0.3);              // ducktail
  add(kart, Bx(0.02, 0.18, 0.4), CHROME, -1.255, 0.5, 0); add(kart, Bx(0.02, 0.15, 0.36), PLATE, -1.262, 0.5, 0);   // the blank plate
  const wh = K.wheels(kart, [[0.9, 0.62, 0.24], [0.9, -0.62, 0.24], [-0.75, 0.74, 0.38], [-0.75, -0.74, 0.38]], { rim: PINK, cap: BLACK, spoke: BLACK2, w: 0.42 });
  const turn = K.steering(kart, { x: 0.32, y: 0.93, r: 0.16, c: BLACK, c2: PINK });
  const d = grp(kart, -0.3, 0.58, 0);
  Dn.torso(d, { c: BLACK, W: 0.29, D: 0.27, H: 0.6, lean: 0.08 });                          // black driving jacket
  add(d, Bx(0.03, 0.4, 0.03), CHROME, 0.3, 0.3, 0, 1, 1, 1, 0, 0, -0.1);                   // the zip
  add(d, loft('clCollar', [[0.07, 0.52, 0.2, 0.22], [0.08, 0.7, 0.24, 0.26]], { seg: 12, open: true }), BLACK2);   // collar turned up
  Dn.neck(d, { c: SKIN, from: [0.07, 0.5], to: [0.1, 0.95], r: 0.15, w: 0.16, belly: BELLY });
  K.arms(d, turn, { sh: [0.1, 0.48, 0.28], sleeve: BLACK, hand: INK, handR: 0.1, armR: 0.08, len: 1.2,
    extra: (hd, s, fo) => { const f = grp(fo, 0.02, 0, 0, s * 0.5, 0, 0); for (const [x, a, L] of [[0.02, 2.5, 0.26], [0.1, 2.75, 0.22]]) Dn.feather(f, SKIN, INK, L, 0.09, { x, y: -0.03, rz: a, t: 0.03 }); } });   // wing feathers on the forearms
  K.prop(1, p => add(p, Bx(0.17, 0.05, 0.09), INK, 0.12, 0.02, 0));                       // two fingers out, for the salute (shown only in her move)
  const tl = Dn.tail(d, { c: SKIN, at: [-0.18, 0.28], el: 0.4, w: 0.9, segs: [[0.5, 0.14, 0.1], [0.42, 0.1, 0.07, 0.15], [0.3, 0.07, 0.05, 0.25]] });
  { const fan = K.dangle(grp(tl[2], 0.24, 0.0, 0, 0, 0, 0.1), { k: 1.3, f: 3, ax: 'y', sz: -1, vs: -1 });      // the tail fan: pink feathers with black tips, spread wide
    for (const a of [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2]) Dn.feather(fan, a * 10 % 8 ? SKIN : SKIN2, INK, 0.6 - Math.abs(a) * 0.12, 0.22, { flat: 1, yaw: a, t: 0.04 }); }
  const head = grp(d, 0.1, 1.08, 0);
  add(head, loft('clSkull', [[-0.38, 0.03, 0.09, 0.1, 0.09], [-0.32, 0.04, 0.24, 0.25, 0.2], [-0.14, 0.06, 0.32, 0.33, 0.24], [0.05, 0.06, 0.33, 0.34, 0.22], [0.22, 0.02, 0.27, 0.3, 0.17], [0.4, -0.02, 0.2, 0.24, 0.13], [0.58, -0.04, 0.16, 0.19, 0.11], [0.72, -0.05, 0.13, 0.15, 0.1], [0.8, -0.07, 0.06, 0.08, 0.06]], { seg: 16, sq: 2.15 }), SKIN);
  Dn.nostrils(head, 0.75, 0.04, 0.07, 0.02, SKIN2);
  Dn.teeth(head, { x0: 0.32, z0: 0.265, x1: 0.72, z1: 0.15, y: -0.14, n: 5, h: 0.05, dir: -1 });
  const JAW = [[-0.1, -0.02, 0.03, 0.17, 0.09], [0.1, -0.03, 0.03, 0.26, 0.14], [0.36, -0.02, 0.03, 0.225, 0.12], [0.58, -0.01, 0.025, 0.175, 0.1], [0.72, 0, 0.022, 0.13, 0.08], [0.78, 0.005, 0.01, 0.06, 0.04]];
  const jw = K.jaw(head, -0.02, -0.16, { open: 0.5, k0: 0.08 }, j => { add(j, loft('clJaw', JAW, { seg: 14, sq: 2.15 }), BELLY);
    Dn.teeth(j, { x0: 0.36, z0: 0.2, x1: 0.7, z1: 0.1, y: 0.02, n: 4, h: 0.04, dir: 1 }); });
  Dn.mouthIn(head, jw, JAW, [-0.02, -0.16], -0.15, 'cl');
  K.corner(head, 0.2, -0.15, 0.29, 0.12, SKIN2, 0.016);
  K.eyes(head, { x: 0.28, y: 0.1, z: 0.215, r: 0.17, iris: 0x2ec4d6, lid: SKIN2, lidK: 0.34, lash: INK, brow: INK, browTilt: 0.16, browY: 0.9, browX: 0.42, yaw: 0.5, browS: [1, 0.6, 0.95] });
  for (const [a, L, k] of [[0, 0.6, 1.3], [0.5, 0.54, 1.1], [-0.5, 0.54, 1.1], [1.0, 0.44, 0.9], [-1.0, 0.44, 0.9]]) {      // the crest: five long feathers fanned across the head, swept back a little
    const f = K.dangle(grp(head, -0.06 - Math.abs(a) * 0.04, 0.3 - Math.abs(a) * 0.1, Math.sin(a) * 0.2, a, 0, PI / 2 + 0.5), { k, f: 3.4 }); Dn.feather(f, SKIN, INK, L, 0.2, { flat: 1, t: 0.05 }); if (!a) Dn.feather(f, SKIN, INK, L * 0.94, 0.17, { t: 0.04 }); }
  for (const s of [-1, 1]) for (const [x, y, a] of [[-0.3, 0.02, 0.5], [-0.24, -0.14, 0.15]]) Dn.feather(head, SKIN2, null, 0.2, 0.09, { x, y, z: s * 0.2, yaw: PI + s * 0.5, rz: -a, t: 0.03 });   // short neck feathers
  return K.finish(g, kart, d, head, turn, wh, 'clutch');
}

// ---------- 04 Sarge Noggin, pachycephalosaurus, street cop, heavy. Kart: Unit 9 (boxy blue-and-white cruiser kart, one red dome light, a donut on the hood)
function buildNoggin(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, limb, loft, slab, WHITE } = K, Dn = dinoParts(K);
  const BLUE = 0x2f6fe6, BLUE2 = 0x2052b8, NAVY = 0x1c2a5a, GOLD = 0xf2c230, RED = 0xff3a30, BLACK = 0x23232b, DARK = 0x2a2a38, CHROME = 0xc9d2dc;
  const SKIN = 0x5aa2f5, SKIN2 = 0x2f6fd0, BELLY = 0xd6e9ff, DOME = 0xa9c6ee, KNOB = 0xf4ecd6, SHIRT = 0x2a4cae;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.8, 0.42, 1.06), BLUE, -0.05, 0.5, 0);
  add(kart, Bx(0.62, 0.34, 1.0), BLUE, 1.08, 0.46, 0);                                  // boxy hood
  for (const s of [-1, 1]) { add(kart, Bx(0.85, 0.28, 0.02), WHITE, -0.05, 0.52, s * 0.535);     // white doors with a plain gold star
    add(kart, slab('star', Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5 + PI / 2, r = i % 2 ? 0.045 : 0.1; return [Math.cos(a) * r, Math.sin(a) * r]; }), 0.02, 0.9), GOLD, -0.05, 0.52, s * 0.548);
    add(kart, Bx(0.04, 0.1, 0.2), 0xfff6c8, 1.4, 0.52, s * 0.33, 1, 1, 1, 0, 0, 0, true);     // headlights
    add(kart, Bx(0.03, 0.12, 0.22), RED, -1.3, 0.85, s * 0.34, 1, 1, 1, 0, 0, 0, true); }      // tail lights
  add(kart, Bx(0.12, 0.18, 1.12), BLACK, 1.42, 0.34, 0);                                // push bumper and grille
  add(kart, Bx(0.04, 0.14, 0.4), DARK, 1.395, 0.52, 0);
  add(kart, Bx(1.15, 0.05, 0.92), DARK, -0.1, 0.73, 0);
  dinoSeat(K, kart, { x: -0.62, y: 1.0, h: 0.6, w: 0.9, t: 0.18, gap: 0.5, c: NAVY, c2: BLUE2 });
  add(kart, Bx(0.55, 0.48, 0.98), BLUE, -1.02, 0.78, 0);                                // trunk
  add(kart, Bx(0.1, 0.16, 1.1), BLACK, -1.33, 0.36, 0);
  add(kart, Cy(0.13, 0.15, 0.07, 14), CHROME, -1.1, 1.05, 0.33); add(kart, S(0.14, 12, 10), RED, -1.1, 1.13, 0.33, 1, 1.15, 1, 0, 0, 0, true);   // the one dome light, on the trunk lid beside the tail
  K.pipe(kart, [-1.15, 0.44, -0.3], [-1.44, 0.44, -0.3], 0.075);
  add(kart, Tr(0.075, 0.038, 8, 14), 0xd9a15a, 0.98, 0.665, 0.26, 1, 1, 1, PI / 2, 0, 0); add(kart, Tr(0.075, 0.03, 6, 14), 0xff8ac4, 0.98, 0.69, 0.26, 1, 1, 1, PI / 2, 0, 0); // the donut
  const wh = K.wheels(kart, [[0.85, 0.8, 0.32], [0.85, -0.8, 0.32], [-0.8, 0.84, 0.4], [-0.8, -0.84, 0.4]], { rim: 0xb8c0ca, cap: BLACK, spoke: BLUE2, w: 0.4 });
  const turn = K.steering(kart, { x: 0.37, y: 1.06, r: 0.18, c: BLACK });
  const d = grp(kart, -0.3, 0.72, 0);
  Dn.torso(d, { c: SHIRT, W: 0.42, D: 0.39, H: 0.62, lean: 0.07 });                         // blue uniform shirt
  add(d, loft('ngCollar', [[0.06, 0.55, 0.26, 0.28], [0.08, 0.66, 0.23, 0.25]], { seg: 12, open: true }), NAVY);
  add(d, slab('star', Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5 + PI / 2, r = i % 2 ? 0.045 : 0.1; return [Math.cos(a) * r, Math.sin(a) * r]; }), 0.02, 0.9), GOLD, 0.415, 0.42, -0.19, 0.85, 0.85, 1, 0, PI / 2 - 0.5, 0);   // the plain star badge
  add(d, Bx(0.03, 0.34, 0.035), BLACK, 0.445, 0.3, 0, 1, 1, 1, 0, 0, -0.1);                 // button strip
  for (const s of [-1, 1]) { add(d, Bx(0.22, 0.035, 0.12), NAVY, 0.07, 0.6, s * 0.3, 1, 1, 1, s * 0.3, 0, 0);   // epaulettes with a sergeant's gold bars
    for (const k of [0, 1]) add(d, Bx(0.03, 0.02, 0.1), GOLD, 0.03 + k * 0.07, 0.625, s * 0.3, 1, 1, 1, s * 0.3, 0, 0); }
  Dn.neck(d, { c: SKIN, from: [0.07, 0.52], to: [0.1, 1.0], r: 0.23, w: 0.25, belly: BELLY });
  K.arms(d, turn, { sh: [0.12, 0.5, 0.42], sleeve: SHIRT, fore: SKIN, hand: SKIN, handR: 0.14, armR: 0.11, len: 1.15 });
  K.prop(1, p => { add(p, Tr(0.09, 0.045, 8, 14), 0xd9a15a, 0.05, 0.13, 0, 1, 1, 1, 0, PI / 2, 0); add(p, Tr(0.09, 0.036, 6, 14), 0xff8ac4, 0.065, 0.13, 0, 1, 1, 1, 0, PI / 2, 0); });   // a pink-iced donut to wave (shown only in his move)
  const tl = Dn.tail(d, { c: SKIN, at: [-0.27, 0.36], el: 0.72, w: 0.95, segs: [[0.5, 0.21, 0.15], [0.4, 0.15, 0.09, -0.26], [0.36, 0.09, 0.035, -0.26]] });
  for (const [k, x, r] of [[0, 0.2, 0.19], [0, 0.42, 0.16], [1, 0.16, 0.13], [1, 0.33, 0.1], [2, 0.14, 0.075]]) add(tl[k], S(1, 8, 6), SKIN2, x, r * 0.8, 0, 0.055, r * 0.3, r * 0.5);   // a row of dark studs down the tail
  const head = grp(d, 0.12, 1.14, 0);
  add(head, loft('ngSkull', [[-0.4, 0, 0.1, 0.12, 0.1], [-0.33, 0, 0.25, 0.29, 0.21], [-0.14, 0.02, 0.31, 0.38, 0.26], [0.06, 0.02, 0.31, 0.39, 0.24], [0.25, -0.01, 0.26, 0.34, 0.19], [0.42, -0.05, 0.2, 0.27, 0.14], [0.55, -0.08, 0.16, 0.21, 0.11], [0.64, -0.1, 0.08, 0.13, 0.07]], { seg: 16, sq: 2.25 }), SKIN);
  add(head, S(0.36, 18, 12), DOME, -0.08, 0.2, 0, 1.08, 0.84, 0.98);                       // the thick bony dome
  for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.33, r = 0.395, x = -0.08 - Math.cos(a) * r * 1.03, z = Math.sin(a) * r * 0.96; add(head, S(i % 2 ? 0.042 : 0.055, 8, 6), KNOB, x, 0.1 - Math.cos(a) * 0.06, z, 1, 1.1, 1); }   // ringed with knobs round the back and sides
  for (const [x, y, z] of [[0.36, 0.2, 0], [0.47, 0.115, 0.07], [0.47, 0.115, -0.07], [0.57, 0.04, 0]]) add(head, S(0.04, 8, 6), KNOB, x, y, z, 1, 0.8, 1);   // and a few small ones on the snout
  Dn.nostrils(head, 0.6, 0.0, 0.07, 0.02, SKIN2);
  const JAW = [[-0.1, -0.02, 0.03, 0.2, 0.1], [0.1, -0.03, 0.04, 0.32, 0.17], [0.34, -0.03, 0.045, 0.29, 0.15], [0.52, -0.02, 0.045, 0.24, 0.12], [0.66, -0.005, 0.04, 0.17, 0.09], [0.72, 0.01, 0.015, 0.08, 0.04]];
  const jw = K.jaw(head, -0.02, -0.21, { open: 0.45, k0: 0.04 }, j => { add(j, loft('ngJaw', JAW, { seg: 14, sq: 2.25 }), BELLY);   // a jutting lower jaw
    for (const s of [-1, 1]) add(j, Co(0.04, 0.1, 6), WHITE, 0.6, 0.08, s * 0.13); });      // two blunt lower teeth
  Dn.mouthIn(head, jw, JAW, [-0.02, -0.21], -0.195, 'ng');
  K.corner(head, 0.2, -0.2, 0.33, 0.12, SKIN2, 0.018);
  K.eyes(head, { x: 0.3, y: 0.05, z: 0.255, r: 0.165, iris: 0x4a3a2a, lid: SKIN, lidK: 0.38, brow: NAVY, browTilt: 0.36, browY: 0.9, browX: 0.42, yaw: 0.55, browS: [1.5, 1.05, 1.0] });
  const cap = K.tag('hat', grp(head, -0.03, 0.49, 0, 0, 0, 0.08));                       // a small police cap perched on top of the dome
  add(cap, Cy(0.25, 0.2, 0.11, 18), NAVY, 0, 0.1, 0);
  add(cap, Cy(0.205, 0.205, 0.06, 16), BLACK, 0, 0.02, 0);
  add(cap, S(0.16, 12, 6), BLACK, 0.19, 0.0, 0, 0.8, 0.14, 1.15, 0, 0, -0.22);
  add(cap, Bx(0.02, 0.06, 0.07), GOLD, 0.215, 0.09, 0, 1, 1, 1, 0, 0, -0.25);
  return K.finish(g, kart, d, head, turn, wh, 'noggin');
}

// ---------- 05 Agent Talon, troodon, secret agent in a tuxedo, light. Kart: Black Tie (low violet wedge, black gadget fins, bow-tie badge)
function buildTalon(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, limb, loft, slab, WHITE } = K, Dn = dinoParts(K);
  const VIO = 0x8f55ea, BLACK = 0x1e1e26, BLACK2 = 0x30303c, SILVER = 0xc9d2dc, CYAN = 0x6ff0ff;
  const SKIN = 0x9d68f2, SKIN2 = 0x6a3cc0, BELLY = 0xdccbff, INK = 0x2a1e4a;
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
  add(kart, Bx(0.26, 0.04, 0.84), VIO, -1.2, 0.86, 0);
  limb(kart, [-1.2, 0.88, -0.3], [-1.36, 1.5, -0.3], 0.012, SILVER); add(kart, S(0.03, 8, 6), CYAN, -1.36, 1.52, -0.3, 1, 1, 1, 0, 0, 0, true);   // antenna
  add(kart, Bx(1.0, 0.05, 0.72), BLACK2, -0.15, 0.5, 0);
  dinoSeat(K, kart, { x: -0.62, y: 0.72, h: 0.42, w: 0.68, t: 0.14, gap: 0.32, c: BLACK, c2: VIO, tilt: 0.18 });
  add(kart, Bx(0.46, 0.34, 0.7), BLACK2, -0.95, 0.6, 0);
  for (const z of [-0.14, 0.14]) K.pipe(kart, [-1.1, 0.5, z], [-1.38, 0.52, z], 0.055);
  const wh = K.wheels(kart, [[0.82, 0.64, 0.23], [0.82, -0.64, 0.23], [-0.74, 0.68, 0.3], [-0.74, -0.68, 0.3]], { rim: SILVER, cap: VIO, spoke: BLACK });
  const turn = K.steering(kart, { x: 0.3, y: 0.88, r: 0.15, c: BLACK, c2: SILVER });
  const d = grp(kart, -0.3, 0.54, 0);
  Dn.torso(d, { c: BLACK, W: 0.27, D: 0.26, H: 0.58, lean: 0.07 });                         // tuxedo
  add(d, slab('tlShirt', [[-0.11, 0.2], [0.11, 0.2], [0.05, -0.2], [0, -0.26], [-0.05, -0.2]], 0.05, 0.9), WHITE, 0.275, 0.36, 0, 1, 1, 1, 0, PI / 2, -0.12);   // shirt front
  add(d, loft('tlCollar', [[0.065, 0.52, 0.17, 0.185], [0.07, 0.6, 0.155, 0.17]], { seg: 12, open: true }), WHITE);
  const tie = K.tag('tie', grp(d, 0.3, 0.55, 0));                                        // black bow tie (its own group: he straightens it)
  for (const s of [-1, 1]) add(tie, Co(0.06, 0.1, 4), BLACK, 0, 0, s * 0.055, 1, 1, 0.5, -s * PI / 2, 0, 0);
  add(tie, S(0.03, 8, 6), BLACK2, 0.015, 0, 0);
  Dn.neck(d, { c: SKIN, from: [0.065, 0.5], to: [0.09, 0.92], r: 0.13, w: 0.14, belly: BELLY });
  K.arms(d, turn, { sh: [0.09, 0.47, 0.265], sleeve: BLACK, hand: SKIN, handR: 0.09, armR: 0.075, cuff: WHITE, cuffR: 0.078,
    extra: (hd, s, fo) => { const f = grp(fo, 0.04, 0, 0, s * 0.5, 0, 0); Dn.feather(f, SKIN, INK, 0.2, 0.08, { y: -0.03, rz: 2.6, t: 0.03 }); } });
  const tl = Dn.tail(d, { c: SKIN, at: [-0.17, 0.28], el: 0.5, w: 0.9, segs: [[0.48, 0.13, 0.09], [0.42, 0.09, 0.06, 0.08, 0.2], [0.3, 0.06, 0.04, 0.12, 0.3]] });
  { const fan = K.dangle(grp(tl[2], 0.24, 0.0, 0, 0, 0, 0.1), { k: 1.3, f: 3, ax: 'y', sz: -1, vs: -1 });      // a tuft of violet feathers at the tail's tip
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) Dn.feather(fan, SKIN, INK, 0.48 - Math.abs(a) * 0.14, 0.17, { flat: 1, yaw: a, t: 0.04 }); Dn.feather(fan, SKIN, INK, 0.4, 0.13, {}); }
  for (const s of [-1, 1]) { const ct = K.dangle(grp(K.RIG.hips, -0.22, 0.45, s * 0.21, 0, PI - s * 0.3, -0.33), { k: 1.2, f: 2.6, ax: 'y', sz: -1, vs: -1 });   // the tuxedo's tails, one each side of his own (on the hips: they stay over the seat when he turns round)
    add(ct, slab('tlTails', [[0, 0.1], [0.42, 0.12], [0.5, 0], [0.42, -0.1], [0, -0.1]], 0.05, 0.85), BLACK, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0); add(ct, slab('tlTails2', [[0.3, 0.115], [0.42, 0.12], [0.5, 0], [0.42, -0.1], [0.32, -0.1]], 0.06, 0.9), VIO, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0); }
  const head = grp(d, 0.1, 1.07, 0);
  add(head, loft('tlSkull', [[-0.38, 0.04, 0.1, 0.11, 0.1], [-0.31, 0.05, 0.27, 0.28, 0.23], [-0.11, 0.07, 0.36, 0.37, 0.27], [0.08, 0.07, 0.36, 0.38, 0.25], [0.25, 0.01, 0.26, 0.3, 0.18], [0.39, -0.06, 0.15, 0.19, 0.11], [0.51, -0.085, 0.11, 0.135, 0.085], [0.58, -0.1, 0.05, 0.07, 0.05]], { seg: 16, sq: 2.05 }), SKIN);
  Dn.nostrils(head, 0.54, -0.035, 0.05, 0.016, SKIN2);
  const JAW = [[-0.1, -0.02, 0.03, 0.18, 0.09], [0.1, -0.03, 0.035, 0.29, 0.14], [0.3, -0.03, 0.03, 0.24, 0.12], [0.46, -0.015, 0.03, 0.17, 0.09], [0.56, 0, 0.025, 0.11, 0.06], [0.61, 0.01, 0.01, 0.05, 0.03]];
  const jw = K.jaw(head, -0.02, -0.19, { open: 0.45, k0: 0.03 }, j => { add(j, loft('tlJaw', JAW, { seg: 14, sq: 2.05 }), BELLY); });
  Dn.mouthIn(head, jw, JAW, [-0.02, -0.19], -0.175, 'tl');
  K.corner(head, 0.2, -0.18, 0.3, 0.11, SKIN2, 0.015);
  K.eyes(head, { x: 0.26, y: 0.07, z: 0.2, r: 0.215, iris: 0xf5b21a, lid: SKIN, lidK: 0.12, lash: INK, brow: INK, browTilt: 0.08, browY: 0.9, browX: 0.42, yaw: 0.4, browS: [0.7, 0.45, 0.75] });   // very large, clever golden eyes
  for (const [a, L, k] of [[0.42, 0.62, 1.3], [-0.42, 0.62, 1.3], [0, 0.7, 1.1]]) {     // long black-tipped feathers swept up and back from the crown
    const f = K.dangle(grp(head, a ? -0.06 : -0.12, a ? 0.31 : 0.36, Math.sin(a) * 0.3, a, 0, PI / 2 + (a ? 0.8 : 0.72)), { k, f: 3.2 }); Dn.feather(f, SKIN, INK, L, 0.2, { flat: 1, t: 0.05 }); if (!a) Dn.feather(f, SKIN, INK, L * 0.94, 0.17, { t: 0.04 }); }
  for (const s of [-1, 1]) for (const [x, y, a] of [[-0.3, 0.06, 0.45], [-0.24, -0.12, 0.1]]) Dn.feather(head, SKIN2, null, 0.2, 0.09, { x, y, z: s * 0.22, yaw: PI + s * 0.5, rz: -a, t: 0.03 });   // short neck feathers
  add(head, S(0.035, 8, 6), SILVER, -0.02, -0.02, 0.365);                                  // earpiece
  return K.finish(g, kart, d, head, turn, wh, 'talon');
}

// ---------- 06 Bulwark, ankylosaurus, mercenary leader, medium. Kart: the Ram Raider (blaze-orange armoured kart, gunmetal plates, bull bar)
function buildBulwark(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, limb, loft, slab } = K, Dn = dinoParts(K);
  const ORANGE = 0xff7f1e, GUN = 0x4a4f58, GUN2 = 0x33363d, STEEL = 0x8d98a6, OLIVE = 0x5b6236, KHAKI = 0xa8955e, BLACK = 0x23232b;
  const SKIN = 0xf7933a, SKIN2 = 0xc8661c, BELLY = 0xffdca8, ARM = 0x565c68, ARM2 = 0x6f7684, BONE = 0xf3e6c4, BEAK = 0xb06a2c;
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
  dinoSeat(K, kart, { low: true, x: -0.68, y: 0.79, h: 0.2, w: 0.9, t: 0.18, c: GUN2, c2: STEEL });   // a low bench: the armoured back and the tail go over it
  add(kart, Bx(0.6, 0.34, 0.92), ORANGE, -1.0, 0.69, 0);                                  // blaze-orange engine box with armour slots (the colour reads from behind)
  for (const z of [-0.15, 0.15]) add(kart, Bx(0.02, 0.2, 0.06), BLACK, -1.305, 0.69, z);
  limb(kart, [-1.2, 0.86, 0.42], [-1.45, 1.9, 0.42], 0.012, BLACK); add(kart, S(0.035, 8, 6), ORANGE, -1.45, 1.92, 0.42);   // radio whip
  for (const s of [-1, 1]) K.pipe(kart, [-1.0, 0.84, s * 0.38], [-1.24, 0.96, s * 0.38], 0.065, GUN2);
  const wh = K.wheels(kart, [[0.82, 0.76, 0.3], [0.82, -0.76, 0.3], [-0.76, 0.8, 0.38], [-0.76, -0.8, 0.38]], { rim: GUN, cap: ORANGE, spoke: BLACK, seg: 8, w: 0.42 });
  const turn = K.steering(kart, { x: 0.4, y: 0.94, r: 0.17, c: BLACK });
  const d = grp(kart, -0.3, 0.66, 0);
  // wide, low and hunched over the wheel, so the flat armoured back faces up and back
  const BODY = [[-0.2, -0.04, 0.2, 0.44, 0.24], [-0.12, 0.14, 0.26, 0.52, 0.3], [0.02, 0.32, 0.26, 0.54, 0.28], [0.16, 0.46, 0.2, 0.46, 0.2], [0.24, 0.54, 0.12, 0.3, 0.12]];
  add(d, loft('bwBody', BODY, { seg: 16, sq: 3 }), SKIN);
  add(d, S(1, 14, 10), BELLY, 0.2, 0.14, 0, 0.26, 0.26, 0.4);
  // flat armour over the whole back in three bands of bony plates (no shell rim, nothing pointing up), and short spikes along each side
  for (let k = 0; k < 3; k++) { const a = BODY[k], b = BODY[k + 1], f = 0.1, A = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + 0.035, a[3] + 0.015, 0.02], B = [b[0] - (b[0] - a[0]) * f, b[1] - (b[1] - a[1]) * f, b[2] + 0.035, b[3] + 0.015, 0.02];
    add(d, loft('bwArm' + k, [A, B], { seg: 16, sq: 3 }), k % 2 ? ARM2 : ARM);
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, up = (a[2] + b[2]) / 2 + 0.04, w = (a[3] + b[3]) / 2;
    for (const c of [-0.6, 0, 0.6]) add(d, S(1, 8, 6), k % 2 ? ARM : ARM2, mx - 0.8 * up, my + 0.6 * up, c * w, 0.035, 0.075, 0.12, 0, 0, -0.64);
    for (const s of [-1, 1]) add(d, Co(0.075, 0.22, 6), BONE, mx - 0.5 * up + 0.02, my + 0.4 * up, s * (w + 0.09), 1, 1, 0.8, s * (PI / 2 - 0.1), 0, 0.3); }
  for (const s of [-1, 1]) { add(d, Bx(0.12, 0.15, 0.17), KHAKI, 0.36, 0.13, s * 0.2, 1, 1, 1, 0, s * 0.25, -0.5); add(d, Bx(0.13, 0.04, 0.18), OLIVE, 0.4, 0.2, s * 0.2, 1, 1, 1, 0, s * 0.25, -0.5);   // tactical vest: pouches on a chest rig, straps over the shoulders
    add(d, Bx(0.62, 0.04, 0.1), OLIVE, -0.19, 0.44, s * 0.27, 1, 1, 1, 0, 0, 0.93); }
  add(d, loft('bwRig', [[-0.02, 0.02, 0, 0.36, 0.33], [0.1, 0.2, 0, 0.42, 0.34], [0.2, 0.34, 0, 0.36, 0.27]], { seg: 12, sq: 3 }), OLIVE);
  Dn.neck(d, { c: SKIN, from: [0.2, 0.46], to: [0.36, 0.72], r: 0.24, w: 0.3, belly: BELLY });
  K.arms(d, turn, { sh: [0.24, 0.4, 0.5], sleeve: SKIN, hand: SKIN2, handR: 0.125, armR: 0.105, cuff: ARM, cuffR: 0.12 });
  const tl = Dn.tail(d, { c: SKIN, at: [-0.3, 0.44], el: 0.2, w: 1.1, segs: [[0.5, 0.2, 0.17], [0.45, 0.17, 0.13, 0.12], [0.32, 0.13, 0.11, 0.12]], k: 0.8 });
  for (const [k, x, r] of [[0, 0.16, 0.195], [0, 0.4, 0.178], [1, 0.14, 0.158], [1, 0.36, 0.138]]) add(tl[k], S(1, 10, 6), k ^ (x > 0.3) ? ARM2 : ARM, x, r * 0.35, 0, 0.09, r * 0.78, r * 1.14);   // armour bands over the tail
  add(tl[2], S(0.2, 14, 10), BONE, 0.42, 0, 0, 1.25, 0.78, 1.5);                             // the club: one broad knob of bone with smaller knobs round it
  for (const [x, z, r] of [[0.36, 0.26, 0.1], [0.36, -0.26, 0.1], [0.62, 0, 0.11], [0.52, 0.18, 0.08], [0.52, -0.18, 0.08]]) add(tl[2], S(r, 8, 6), BONE, x, 0.02, z, 1, 0.8, 1);
  add(tl[2], S(1, 8, 6), ARM, 0.42, 0.13, 0, 0.14, 0.04, 0.16);
  const head = grp(d, 0.44, 0.84, 0);
  add(head, loft('bwSkull', [[-0.36, 0, 0.1, 0.2, 0.1], [-0.29, 0, 0.21, 0.37, 0.19], [-0.11, 0.01, 0.26, 0.44, 0.21], [0.08, 0.01, 0.26, 0.45, 0.2], [0.26, -0.01, 0.23, 0.39, 0.17], [0.43, -0.04, 0.19, 0.31, 0.14], [0.57, -0.06, 0.16, 0.24, 0.12], [0.67, -0.08, 0.09, 0.16, 0.08]], { seg: 16, sq: 2.7 }), SKIN);
  add(head, loft('bwBeak', [[0.62, -0.074, 0.138, 0.212, 0.105], [0.68, -0.086, 0.098, 0.16, 0.084], [0.725, -0.1, 0.04, 0.08, 0.045]], { seg: 12, sq: 2.7 }), BEAK);     // a broad, blunt beak
  add(head, loft('bwCap', [[-0.37, 0, 0.1, 0.19, 0], [-0.3, 0, 0.235, 0.36, 0], [-0.11, 0.01, 0.288, 0.435, 0], [0.08, 0.01, 0.288, 0.44, 0], [0.24, -0.005, 0.255, 0.37, 0], [0.36, -0.03, 0.2, 0.24, 0]], { seg: 16, sq: 2.7 }), ARM);   // a cap of bony armour over the whole top of the head (no horns)
  for (const [x, z, sx, sz] of [[-0.2, 0, 0.13, 0.13], [-0.18, 0.26, 0.11, 0.1], [-0.18, -0.26, 0.11, 0.1], [0.04, 0.14, 0.1, 0.11], [0.04, -0.14, 0.1, 0.11], [0.22, 0, 0.08, 0.1]])
    add(head, S(1, 8, 6), ARM2, x, 0.285 - z * z * 0.9 - (x > 0.15 ? 0.03 : 0), z, sx, 0.04, sz, z * 1.0, 0, x > 0.15 ? -0.2 : 0);   // raised plates on it
  Dn.nostrils(head, 0.62, 0.05, 0.09, 0.022, SKIN2);
  const JAW = [[-0.1, -0.02, 0.03, 0.26, 0.09], [0.1, -0.03, 0.035, 0.38, 0.14], [0.34, -0.03, 0.035, 0.32, 0.13], [0.52, -0.02, 0.03, 0.25, 0.11], [0.63, -0.01, 0.025, 0.17, 0.08], [0.69, 0, 0.012, 0.08, 0.04]];
  const jw = K.jaw(head, -0.02, -0.2, { open: 0.55, k0: 0.04 }, j => { add(j, loft('bwJaw', JAW, { seg: 14, sq: 2.7 }), BELLY);
    Dn.teeth(j, { x0: 0.3, z0: 0.27, x1: 0.56, z1: 0.17, y: 0.02, n: 3, h: 0.05, r: 0.03, dir: 1 }); });
  Dn.mouthIn(head, jw, JAW, [-0.02, -0.2], -0.19, 'bw');
  K.corner(head, 0.2, -0.19, 0.4, 0.12, SKIN2, 0.018);
  K.eyes(head, { x: 0.36, y: -0.02, z: 0.29, r: 0.15, iris: 0x8a3a12, lid: SKIN, lidK: 0.36, brow: ARM, browTilt: 0.36, browY: 0.9, browX: 0.42, yaw: 0.6, browS: [1.5, 1.0, 1.0] });
  return K.finish(g, kart, d, head, turn, wh, 'bulwark');
}

// ---------- 07 Master Reed, parasaurolophus, kung-fu master, light. Kart: Still Water (red lacquer and bamboo, gold ripple emblem)
function buildReed(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, loft, slab } = K, Dn = dinoParts(K);
  const LAC = 0xd8322c, LAC2 = 0x9a1e1c, BLK = 0x23232b, BAM = 0xd8c873, BAM2 = 0x9c8a3a, GOLD = 0xf0c040, BRASS = 0xc89a40;
  const JADE = 0x2f8a62, JADE2 = 0x1f6a4a, SKIN = 0xe8503e, SKIN2 = 0xa82a22, BELLY = 0xffdcc0, BEARD = 0xf6f3ea;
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
  dinoSeat(K, kart, { x: -0.62, y: 0.76, h: 0.42, w: 0.7, t: 0.14, gap: 0.34, c: LAC2, c2: GOLD, tilt: 0.18 });
  add(kart, Bx(0.48, 0.34, 0.72), BLK, -0.95, 0.61, 0);
  add(kart, Bx(0.5, 0.04, 0.74), GOLD, -0.95, 0.79, 0);
  for (const s of [-1, 1]) add(kart, Cy(0.045, 0.045, 0.6, 8), BAM, -1.12, 1.08, s * 0.42);   // bamboo wing posts (the tail passes between them, under the wing)
  add(kart, Bx(0.32, 0.05, 1.18), LAC, -1.14, 1.4, 0); add(kart, Bx(0.33, 0.02, 1.2), GOLD, -1.14, 1.435, 0);
  add(kart, Cy(0.05, 0.05, 1.14, 8), BAM, -1.03, 1.4, 0, 1, 1, 1, PI / 2, 0, 0);
  K.pipe(kart, [-1.08, 0.5, 0], [-1.38, 0.54, 0], 0.07, BRASS);
  const wh = K.wheels(kart, [[0.78, 0.64, 0.24], [0.78, -0.64, 0.24], [-0.72, 0.68, 0.3], [-0.72, -0.68, 0.3]], { rim: GOLD, cap: LAC, spoke: BLK });
  const turn = K.steering(kart, { x: 0.32, y: 0.93, r: 0.16, c: BAM2, c2: LAC });
  const d = grp(kart, -0.3, 0.6, 0);
  Dn.torso(d, { c: JADE, W: 0.29, D: 0.28, H: 0.6, lean: 0.07 });                           // jade wrap jacket
  for (const s of [-1, 1]) add(d, Bx(0.035, 0.46, 0.055), GOLD, 0.295, 0.36, s * 0.05, 1, 1, 1, s * 0.45, 0, -0.1);   // crossed collar
  add(d, loft('rdSash', [[-0.01, 0.07, 0.3, 0.325, 0.31], [-0.01, 0.17, 0.31, 0.335, 0.325]], { seg: 14, open: true }), LAC);   // red sash
  add(d, loft('rdCollar', [[0.065, 0.53, 0.19, 0.2], [0.07, 0.61, 0.17, 0.18]], { seg: 12, open: true }), GOLD);
  Dn.neck(d, { c: SKIN, from: [0.065, 0.5], to: [0.09, 0.95], r: 0.14, w: 0.15, belly: BELLY });
  K.arms(d, turn, { sh: [0.09, 0.48, 0.28], sleeve: JADE, hand: SKIN, handR: 0.095, armR: 0.085, cuff: GOLD, cuffR: 0.1 });
  const tl = Dn.tail(d, { c: SKIN, at: [-0.18, 0.24], el: 0.3, w: 0.9, segs: [[0.62, 0.15, 0.1], [0.42, 0.1, 0.065, 0.5], [0.4, 0.065, 0.025, 0.4]], k: 0.7 });
  for (const [k, x, r] of [[1, 0.1, 0.1], [1, 0.28, 0.08], [2, 0.1, 0.06], [2, 0.24, 0.045]]) add(tl[k], S(1, 8, 6), SKIN2, x, r * 0.7, 0, 0.04, r * 0.4, r * 0.85);
  const head = grp(d, 0.1, 1.08, 0);
  add(head, loft('reSkull', [[-0.36, 0.03, 0.09, 0.1, 0.09], [-0.3, 0.04, 0.24, 0.25, 0.2], [-0.12, 0.05, 0.31, 0.32, 0.24], [0.07, 0.05, 0.31, 0.33, 0.22], [0.24, 0, 0.25, 0.29, 0.16], [0.42, -0.05, 0.17, 0.23, 0.11], [0.6, -0.08, 0.115, 0.21, 0.08], [0.74, -0.1, 0.085, 0.215, 0.06], [0.83, -0.11, 0.04, 0.15, 0.04]], { seg: 16, sq: 2.15 }), SKIN);   // a long, flat duck bill
  // the long hollow crest: one curved tube sweeping up and back from the brow, far past the back of the head
  add(head, loft('reCrest', [[0.3, 0.14, 0.07, 0.08], [0.18, 0.32, 0.105, 0.11], [0, 0.5, 0.115, 0.115], [-0.2, 0.72, 0.11, 0.11], [-0.42, 0.92, 0.1, 0.1], [-0.62, 1.06, 0.08, 0.08], [-0.76, 1.1, 0.035, 0.035]], { seg: 12 }), SKIN);
  for (const [x, y, r, a] of [[-0.1, 0.61, 0.124, 0.78], [-0.31, 0.82, 0.114, 0.84], [-0.52, 0.99, 0.1, 0.98]]) add(head, Cy(r, r, 0.075, 12), SKIN2, x, y, 0, 1, 1, 1, 0, 0, a);   // darker bands round it
  Dn.nostrils(head, 0.76, -0.035, 0.08, 0.02, SKIN2);
  const JAW = [[-0.1, -0.02, 0.03, 0.17, 0.09], [0.1, -0.03, 0.03, 0.26, 0.13], [0.34, -0.02, 0.03, 0.22, 0.11], [0.56, 0.005, 0.025, 0.19, 0.08], [0.72, 0.01, 0.02, 0.19, 0.06], [0.8, 0.015, 0.01, 0.12, 0.03]];
  const jw = K.jaw(head, -0.02, -0.17, { open: 0.45, k0: 0.03 }, j => { add(j, loft('reJaw', JAW, { seg: 14, sq: 2.15 }), BELLY);
    const b = K.dangle(grp(j, 0.5, -0.07, 0), { k: 1.2, f: 2.6 });                         // a wispy white beard on the chin
    for (const [x, z, L, a] of [[0, 0, 0.46, 0.12], [-0.05, 0.06, 0.34, 0.3], [-0.05, -0.06, 0.34, 0.3], [0.05, 0, 0.3, -0.12]]) add(b, Co(0.05, L, 6), BEARD, x - L * 0.5 * Math.sin(a), -L * 0.5, z * 1.2, 1, 1, 0.8, z * 4, 0, PI - a); });
  Dn.mouthIn(head, jw, JAW, [-0.02, -0.17], -0.155, 're');
  K.corner(head, 0.2, -0.16, 0.285, 0.12, SKIN2, 0.016);
  K.eyes(head, { x: 0.27, y: 0.08, z: 0.215, r: 0.165, iris: 0xd89a1e, lid: SKIN, lidK: 0.56, brow: BEARD, browTilt: -0.06, browY: 0.9, browX: 0.42, yaw: 0.5, browS: [1.0, 0.7, 0.95] });   // calm, half-closed
  return K.finish(g, kart, d, head, turn, wh, 'reed');
}

// ---------- 08 Tri-Horn Tex, triceratops, gunslinger (wide-brim hat, duster coat, teal bandana; no gun), heavy. Kart: the Tumbleweed (turquoise wagon buggy, wooden wagon wheels)
function buildTex(THREE) {
  const K = makeKit(THREE), { PI, S, Cy, Bx, Tr, Co, add, grp, loft, slab } = K, Dn = dinoParts(K);
  const TURQ = 0x1fb8b0, WOOD = 0xa8743e, WOOD2 = 0x6e4a26, IRON = 0x3a3a42, GAP = 0x2a2620, LEATHER = 0x7a4a2a, STRAW = 0xd8bf86;
  const HAT = 0x6a4228, DUSTER = 0xd2a56c, DUSTER2 = 0xa87a48, BANDANA = 0x0d6470, SKIN = 0x48d0c2, SKIN2 = 0x16968e, BELLY = 0xdaf5e8, BONE = 0xf6ead0;
  const g = new THREE.Group(), kart = grp(g);
  add(kart, Bx(1.72, 0.38, 1.0), TURQ, -0.05, 0.5, 0);                                   // wagon tub with plank lines and a wooden rail
  for (const s of [-1, 1]) add(kart, Bx(1.6, 0.03, 0.02), WOOD2, -0.05, 0.5, s * 0.505);
  add(kart, Bx(1.74, 0.05, 1.02), WOOD, -0.05, 0.71, 0);
  add(kart, Bx(0.5, 0.3, 0.92), TURQ, 1.0, 0.44, 0);
  add(kart, Bx(0.08, 0.46, 0.96), WOOD, 1.3, 0.56, 0, 1, 1, 1, 0, 0, -0.5);              // buckboard
  add(kart, Bx(0.12, 0.12, 1.1), WOOD2, 1.4, 0.3, 0);
  add(kart, Bx(1.1, 0.06, 0.86), LEATHER, -0.12, 0.75, 0);
  dinoSeat(K, kart, { low: true, x: -0.66, y: 0.9, h: 0.3, w: 0.92, t: 0.14, c: WOOD, c2: WOOD2 });   // a wagon bench with a low back board
  add(kart, Bx(0.6, 0.42, 0.9), TURQ, -1.0, 0.74, 0); add(kart, Bx(0.02, 0.06, 0.92), WOOD, -1.305, 0.8, 0);   // turquoise tailgate with a wooden rail
  for (const s of [-1, 1]) add(kart, Bx(0.34, 0.04, 0.05), WOOD2, -1.44, 0.66, s * 0.2);  // a little rack off the tailgate
  const tw = grp(kart, -1.52, 0.93, 0);                                                    // a tumbleweed strapped on the rack: a scraggly ball of twigs
  for (const [rx, ry, rz, r] of [[0, 0, 0, 0.27], [0.9, 0.3, 0, 0.25], [0.3, 1.2, 0.6, 0.28], [1.6, 0.5, 1.1, 0.24], [0.6, 2.0, 1.7, 0.26]]) add(tw, Tr(r, 0.02, 4, 14), STRAW, 0, 0, 0, 1, 1, 1, rx, ry, rz);
  add(tw, S(0.22, 7, 5), 0xb39260, 0, 0, 0);
  K.pipe(kart, [-1.2, 0.5, 0.36], [-1.45, 0.54, 0.36], 0.075, IRON);
  const wh = K.wheels(kart, [[0.86, 0.8, 0.34], [0.86, -0.8, 0.34], [-0.8, 0.84, 0.43], [-0.8, -0.84, 0.43]],
    { tyre: IRON, tread: GAP, rim: GAP, spoke: WOOD, cap: WOOD2, ring: WOOD, spokes: [0, PI / 4, PI / 2, 3 * PI / 4], spokeL: 1.62, w: 0.32 });   // wooden wagon wheels
  const turn = K.steering(kart, { x: 0.38, y: 1.08, r: 0.18, c: WOOD2 });
  const d = grp(kart, -0.3, 0.74, 0);
  Dn.torso(d, { c: DUSTER, W: 0.44, D: 0.4, H: 0.62, lean: 0.07 });                         // duster coat
  add(d, slab('txChest', [[-0.13, 0.22], [0.13, 0.22], [0.07, -0.2], [-0.07, -0.2]], 0.06, 0.9), SKIN, 0.415, 0.32, 0, 1, 1, 1, 0, PI / 2, 0);   // the coat hangs open
  for (const s of [-1, 1]) add(d, Bx(0.04, 0.5, 0.1), DUSTER2, 0.44, 0.32, s * 0.15, 1, 1, 1, s * 0.22, 0, -0.1);   // lapels
  add(d, loft('txBand', [[0.065, 0.53, 0.27, 0.29], [0.07, 0.65, 0.25, 0.27]], { seg: 12, open: true }), BANDANA);   // teal bandana
  add(d, Co(0.2, 0.26, 3), BANDANA, 0.4, 0.5, 0, 1, 1, 0.5, 0, 0, PI);
  Dn.neck(d, { c: SKIN, from: [0.07, 0.52], to: [0.1, 0.92], r: 0.24, w: 0.26, belly: BELLY });
  K.arms(d, turn, { sh: [0.1, 0.55, 0.42], sleeve: DUSTER, hand: SKIN, handR: 0.14, handS: [1.15, 0.9, 1], armR: 0.115, cuff: DUSTER2, cuffR: 0.125, len: 1.32 });
  const tl = Dn.tail(d, { c: SKIN, at: [-0.27, 0.36], el: 0.72, w: 0.95, segs: [[0.44, 0.22, 0.16], [0.36, 0.16, 0.1, -0.24], [0.32, 0.1, 0.04, -0.24]] });
  for (const [k, x, r] of [[0, 0.22, 0.19], [1, 0.1, 0.15], [1, 0.28, 0.115]]) add(tl[k], S(1, 8, 6), SKIN2, x, r * 0.72, 0, 0.06, r * 0.36, r * 0.86);
  for (const s of [-1, 1]) { const ct = K.dangle(grp(K.RIG.hips, -0.3, 0.42, s * 0.31, 0, PI - s * 0.3, -0.62), { k: 1.3, f: 2.4, ax: 'y', sz: -1, vs: -1 });   // coat tails draped over the bench, one each side of the tail (on the hips: they stay there when he turns round)
    add(ct, slab('txTail', [[0, 0.13], [0.56, 0.17], [0.5, 0.02], [0.6, -0.15], [0, -0.13]], 0.06, 0.85), DUSTER, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0); add(ct, slab('txTail2', [[0.36, 0.16], [0.56, 0.17], [0.5, 0.02], [0.6, -0.15], [0.4, -0.145]], 0.07, 0.9), DUSTER2, 0, 0, 0, 1, 1, 1, PI / 2, 0, 0); }
  const head = grp(d, 0.14, 1.07, 0);
  add(head, loft('txSkull', [[-0.34, 0.02, 0.2, 0.3, 0.2], [-0.14, 0.04, 0.34, 0.39, 0.27], [0.06, 0.04, 0.35, 0.4, 0.25], [0.25, 0, 0.3, 0.35, 0.2], [0.43, -0.04, 0.24, 0.28, 0.16], [0.59, -0.08, 0.18, 0.21, 0.12], [0.7, -0.12, 0.1, 0.13, 0.08]], { seg: 16, sq: 2.3 }), SKIN);
  add(head, loft('txBeak', [[0.6, -0.085, 0.19, 0.22, 0.125], [0.7, -0.13, 0.125, 0.145, 0.095], [0.77, -0.2, 0.05, 0.06, 0.06]], { seg: 12, sq: 2.3 }), BONE);   // a parrot beak
  add(head, Co(0.075, 0.2, 8), BONE, 0.5, 0.2, 0, 1, 1, 1, 0, 0, -0.35);                   // the nose horn
  for (const s of [-1, 1]) add(head, loft('txHorn' + s, [[0.1, 0.24, 0.09, 0.09, null, s * 0.25], [0.26, 0.42, 0.078, 0.078, null, s * 0.29], [0.44, 0.58, 0.06, 0.06, null, s * 0.33], [0.62, 0.7, 0.036, 0.036, null, s * 0.36], [0.73, 0.76, 0.01, 0.01, null, s * 0.375]], { seg: 8 }), BONE);   // the two long brow horns
  // the frill: a round shield standing behind the head, with a pale scalloped rim and two dark spots on its back
  const fr = grp(head, -0.3, 0.04, 0, 0, 0, 0.28);
  add(fr, S(1, 20, 12), SKIN, 0, 0.25, 0, 0.09, 0.38, 0.6);
  add(fr, S(1, 16, 10), SKIN2, -0.02, 0.25, 0, 0.085, 0.27, 0.45);                          // a darker panel in the middle of its back
  for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.3; add(fr, Co(0.065, 0.12, 5), BONE, 0, 0.25 + Math.cos(a) * 0.39, Math.sin(a) * 0.61, 0.6, 1, 1, a, 0, 0); }
  Dn.nostrils(head, 0.6, 0.04, 0.085, 0.022, SKIN2);
  const JAW = [[-0.1, -0.02, 0.03, 0.2, 0.1], [0.1, -0.03, 0.035, 0.31, 0.16], [0.34, -0.03, 0.03, 0.27, 0.14], [0.52, -0.015, 0.03, 0.2, 0.11], [0.62, 0, 0.025, 0.13, 0.08]];
  const jw = K.jaw(head, -0.02, -0.21, { open: 0.45, k0: 0.03 }, j => { add(j, loft('txJaw', JAW, { seg: 14, sq: 2.3 }), BELLY);
    add(j, loft('txBeak2', [[0.56, -0.01, 0.035, 0.17, 0.1], [0.66, 0.01, 0.035, 0.11, 0.07], [0.73, 0.04, 0.02, 0.04, 0.03]], { seg: 10, sq: 2.3 }), BONE); });
  Dn.mouthIn(head, jw, JAW, [-0.02, -0.21], -0.2, 'tx');
  K.corner(head, 0.2, -0.2, 0.335, 0.12, SKIN2, 0.018);
  K.eyes(head, { x: 0.32, y: 0.06, z: 0.26, r: 0.165, iris: 0x6a3a1a, lid: SKIN, lidK: 0.42, brow: SKIN2, browTilt: 0.14, browY: 0.9, browX: 0.42, yaw: 0.55, browS: [1.3, 0.9, 1.0] });
  const hat = K.tag('hat', grp(head, -0.04, 0.39, 0, 0, 0, 0.08));                         // the cowboy hat, sitting between the horns
  add(hat, Cy(0.19, 0.24, 0.38, 16), HAT, 0, 0.21, 0, 1, 1, 0.9);
  add(hat, S(0.12, 10, 6), 0x4e2f1a, 0, 0.4, 0, 1.3, 0.25, 0.7);                            // the crease in the crown
  add(hat, Cy(0.245, 0.245, 0.06, 16), 0x3a2416, 0, 0.05, 0, 1, 1, 0.9);                   // leather hat band
  const brim = K.dangle(grp(hat, 0, 0.02, 0), { k: 0.5, f: 3.6 });                         // the brim wobbles
  add(brim, Cy(0.38, 0.38, 0.035, 22), HAT, 0, 0, 0, 1, 1, 0.9);
  for (const s of [-1, 1]) add(brim, S(0.2, 10, 6), HAT, 0, 0.03, s * 0.31, 1.6, 0.14, 0.42, -s * 0.5, 0, 0);
  return K.finish(g, kart, d, head, turn, wh, 'tex');
}

// ---------- one-liners: shown as top-of-screen callouts, "NAME: line" in the racer's main colour (original lines, <= ~40 characters; the first
// line of each racer is the owner-approved sample from round 47, two of which run a little longer). Triggers and rationing live in game.html.
const RACER_LINES = {
  jawbreaker: ['Ding ding! Round two!', 'Short arms, long reach!', 'Gloves up, foot down.', 'Big bite. Bigger right hook!', "Champ's out front. Keep up!"],
  ridge: ["Mud's just camouflage that hasn't dried.", 'Move out! Double time!', 'Eyes front, recruit!', 'Back plates are standard issue.', 'You never saw me coming.'],
  clutch: ["Engine's running. Always.", "Blink and I'm gone.", 'Feathers flat, pedal down.', "I don't do rear-view mirrors.", "Catch me next time. You won't."],
  noggin: ['License, registration... and hand over that donut.', 'Pull over! ...Kidding. Bye!', 'Use your head. I always do.', 'Keep it under the limit, rookie.', 'Stay in your lane, folks.'],
  talon: ["Not a scratch. My tie's still straight.", 'Pardon me. Coming through.', 'Eyes sharp. Target acquired.', 'Tuxedo pressed. Rivals passed.', 'Mission complete. Home for dinner.'],
  bulwark: ['Plan B. There never was a Plan A.', 'Squad, form up! ...Squad?', 'Armour up. Full charge!', 'Contract says I win.', 'Bumper to bumper. My favourite.'],
  reed: ['The road bends. So do I.', 'Patience is the fastest line.', 'Sixty million years of practice.', 'Balance first. Speed follows.', 'You rush. I arrive.'],
  tex: ["Reckon you'll be eating my dust, partner.", "Sun's going down on your lead.", 'Mind the tumbleweed, friend.', 'Three horns. No waiting.', 'Slow and steady wins the stampede.'],
};
// builders by id (RACER_IDS follows RACER_INFO: 01 jawbreaker, then the rival grid order). OLD_RACER_IDS maps a round 47-51 animal id
// (a saved pick, an owner's GLB entry) to the dinosaur that took its place.
const RACERS = { jawbreaker: buildJawbreaker, ridge: buildRidge, clutch: buildClutch, noggin: buildNoggin, talon: buildTalon, bulwark: buildBulwark, reed: buildReed, tex: buildTex };
const RACER_IDS = Object.keys(RACER_INFO);
const OLD_RACER_IDS = { haymaker: 'jawbreaker', moss: 'ridge', nova: 'clutch', dunkley: 'noggin', fennec: 'talon', bristle: 'bulwark', thistle: 'reed', dusty: 'tex' };
function racerId(id) { return RACER_INFO[id] ? id : (OLD_RACER_IDS[id] && RACER_INFO[OLD_RACER_IDS[id]] ? OLD_RACER_IDS[id] : null); }
function buildRacer(id, THREE) { return (RACERS[racerId(id)] || buildJawbreaker)(THREE); }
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
  U.applyPuppet = null;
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
// ---------- round 55: puppet racers: the owner's rigged 3D model, moved by the built-in (hidden) rig ----------
// cfg.part 'puppet' (CUSTOM_RACERS): a rigged GLB with these bone names (glTF node names, no dots): pelvis, spine1, chest, neck, head,
// jaw, upperarm_L/R, forearm_L/R, hand_L/R, thigh_L/R, shin_L/R, foot_L/R, tail1..tail5 (L = the character's left, +X in glTF; the model
// faces +Z), and optional eyes: eye_L/R groups on the head bone, each holding lid_ (a cap that turns about its x to close), pupil_ (turns
// about the eye centre to look; pupilblack_ grows and shrinks) and brow_ (tilts and lifts). The built-in driver stays in the kart, hidden,
// and RACER_ANIM keeps animating it exactly as before; after each apply() the model copies it (U.applyPuppet): torso -> spine1,
// head -> head, jaw -> jaw, tail segments -> tail bones (turns relative to the rest pose, in kart space), the arms aim along the
// built-in upper arm and forearm (so the gloves steer and do every move), and the eyes follow the face channels (blink, look,
// angry / happy / scared / dizzy). The legs sit in a fixed seated pose. Fitted so the head pivot matches the built-in one.
// cfg (all optional): scale, x / y / z (metres, kart space), yaw (degrees), jaw (degrees at rest, - closes), tail (degrees the tail is
// raised), lidK (the lids' rest closure, 0..1), legs: [thigh, shin, foot] directions in kart space ([x forward, y up]).
function puppetModel(racer, model, THREE, cfg) {
  cfg = cfg || {}; const U = racer.userData, kart = U.kart, drv = U.driver, hdG = U.head; if (!kart || !drv || !hdG || !model) return null;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  if (U.customModel) { U.customModel.parent.remove(U.customModel); U.customModel = null; for (const o of U.customHidden || []) o.visible = true; U.customHidden = null; }
  U.applyPuppet = null; U.applyHead = null; U.applyWheels = null;
  const B = {}, N = {}; model.traverse(o => { if (o.isBone) B[o.name] = o; else if (o.name) N[o.name] = o; });
  if (!B.pelvis || !B.spine1 || !B.head) return null;
  const MU = model.userData; if (!MU.bind) { MU.bind = []; model.traverse(o => { if (o.isBone || /^(eye|lid|pupil|pupilblack|brow)_[LR]$/.test(o.name)) MU.bind.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); }); }
  for (const [o, p, q, s] of MU.bind) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
  const holder = new THREE.Group(); holder.name = 'customModel'; kart.add(holder); holder.add(model);
  holder.rotation.y = Math.PI / 2 + (cfg.yaw || 0) * Math.PI / 180;
  const V3 = () => new THREE.Vector3(), Q4 = () => new THREE.Quaternion();
  const kq = Q4(), kqi = Q4(), tq = Q4(), tq2 = Q4(), tv = V3(), tv2 = V3();
  const kartQ = () => { kart.getWorldQuaternion(kq); kqi.copy(kq).invert(); };
  const posK = (o, out) => kart.worldToLocal(o.getWorldPosition(out));
  const quatK = (o, out) => o.getWorldQuaternion(out).premultiply(kqi);
  // set a bone's orientation in kart space (its children follow)
  const setK = (b, qk) => { tq.copy(kq).multiply(qk); b.parent.getWorldQuaternion(tq2); b.quaternion.copy(tq2.invert().multiply(tq)); b.updateMatrixWorld(true); };
  const tails = []; { const hips = U.rig && U.rig.hips; if (hips) { let g = hips; for (;;) { const c = g.children.find(o => !o.isMesh && (U.dangles || []).some(d => d.obj === o)); if (!c) break; tails.push(c); g = c; } } }
  const jawG = U.face && U.face.jaw;
  // the built-in rig at rest (its stored rest transforms), in kart space
  const G = [drv, hdG].concat(jawG ? [jawG] : [], tails), saved = G.map(g => [g.position.clone(), g.rotation.clone()]);
  for (const g of G) { const r = g.userData.rest; if (r) { g.position.set(r.x, r.y, r.z); g.rotation.set(r.rx, r.ry, r.rz); } }
  racer.updateMatrixWorld(true); kartQ();
  const G0 = new Map(G.map(g => [g, quatK(g, Q4()).invert()])), seat = posK(drv, V3()), hp = posK(hdG, V3());
  G.forEach((g, i) => { g.position.copy(saved[i][0]); g.rotation.copy(saved[i][1]); });
  // fit: the head pivot over the seat at the built-in height; hips just above the seat
  racer.updateMatrixWorld(true);
  const p0 = posK(B.pelvis, V3()), h0 = posK(B.head, V3()), lift = 0.14;
  const s = (hp.y - seat.y) / Math.max(0.05, h0.y - p0.y + lift) * (cfg.scale || 1); holder.scale.setScalar(s); racer.updateMatrixWorld(true);
  const p1 = posK(B.pelvis, V3()); holder.position.add(tv.set(seat.x + (cfg.x || 0), seat.y + lift * s + (cfg.y || 0), seat.z + (cfg.z || 0)).sub(p1));
  racer.updateMatrixWorld(true);
  // aim helper: turn a bone (kart space) so the direction from it to its child bone points along dir
  const axisK = (b, out) => { const c = b.children.find(o => o.isBone); if (c) return posK(c, out).sub(posK(b, tv2)).normalize(); quatK(b, tq2); return out.set(0, 1, 0).applyQuaternion(tq2); };
  const aimK = (b, ax0, q0, dir, out) => out.setFromUnitVectors(ax0, tv.copy(dir).normalize()).multiply(q0);
  // seated legs
  const LG = cfg.legs || [[1, -0.25], [0.25, -1], [1, -0.15]];
  for (const sd of ['L', 'R']) ['thigh_', 'shin_', 'foot_'].forEach((n, i) => { const b = B[n + sd]; if (!b) return; const ax = axisK(b, V3()), q0 = quatK(b, Q4());
    setK(b, aimK(b, ax, q0, V3().set(LG[i][0], LG[i][1], 0), Q4())); });
  // rest orientations (kart space) after the seated pose; the tail raised, the jaw closed a little
  const rq = (b, deg, axis) => { const q = quatK(b, Q4()); if (deg) q.premultiply(Q4().setFromAxisAngle(axis, deg * Math.PI / 180)); return q; };
  const Z = new THREE.Vector3(0, 0, 1), TB = ['tail1', 'tail2', 'tail3', 'tail4', 'tail5'].map(n => B[n]).filter(Boolean);
  const M = [[B.spine1, drv], [B.head, hdG]]; if (B.jaw && jawG) M.push([B.jaw, jawG]);
  TB.forEach((b, i) => { const seg = tails[Math.min(tails.length - 1, Math.floor(i * tails.length / TB.length))]; if (seg) M.push([b, seg]); });
  const TR = cfg.tail || [6, 15, 24, 33, 42], TS = cfg.tailScale || [1, 0.92, 0.92, 0.9, 0.9];   // the tail curls up behind him and tapers (it is longer than the built-in one)
  TB.forEach((b, i) => { b.scale.multiplyScalar(TS[i] == null ? 1 : TS[i]); });
  const Q0 = new Map(M.map(([b]) => [b, rq(b, b === B.jaw ? -(cfg.jaw == null ? -14 : cfg.jaw) : TB.includes(b) ? -(TR[TB.indexOf(b)] || 0) : 0, Z)]));
  const AR = [], arms = (U.rig && U.rig.arms) || [];
  for (const a of arms) { const sd = a.side < 0 ? 'L' : 'R', up = B['upperarm_' + sd], fo = B['forearm_' + sd]; if (!up || !fo) continue;
    const hd = B['hand_' + sd], ps = posK(up, V3()), pe = posK(fo, V3()), pw = hd ? posK(hd, V3()) : pe.clone();
    const ua = ps.distanceTo(pe), fa = Math.max(0.01, pe.distanceTo(pw));
    AR.push({ a, up, fo, o: a.side > 0 ? 11 : 7, sg: a.side, ua, fa, k: (ua + fa) / Math.max(0.05, (a.ua || 0.2) + (a.fa || 0.2)), axU: axisK(up, V3()), qU: quatK(up, Q4()), axF: axisK(fo, V3()), qF: quatK(fo, Q4()) }); }
  // eyes
  const EY = []; for (const [sd, sg] of [['L', 1], ['R', -1]]) { const lid = N['lid_' + sd], pu = N['pupil_' + sd]; if (!lid && !pu) continue;
    const e = { sg, lid, pu, bl: N['pupilblack_' + sd], br: N['brow_' + sd] };
    if (lid) e.a0 = 2 * Math.atan2(lid.quaternion.x, lid.quaternion.w); if (e.bl) e.bs = e.bl.scale.clone(); if (e.br) e.bp = e.br.position.clone();
    const ey = N['eye_' + sd]; e.R = 0.085; if (ey) { const m = ey.children.find(o => o.isMesh && /eyeball/.test(o.name)); if (m && m.geometry) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); e.R = m.geometry.boundingSphere.radius; } }
    EY.push(e); }
  const lidK = cfg.lidK == null ? 0.22 : cfg.lidK;
  // hide the built-in driver (its groups keep moving: they are the puppet strings)
  const hidden = []; racer.traverse(o => { if (o.isMesh && o.visible && !holder.getObjectById(o.id) && (isUnder(o, drv) || isUnder(o, U.hands))) { o.visible = false; hidden.push(o); } });
  function isUnder(o, p) { if (!p) return false; for (let q = o; q; q = q.parent) if (q === p) return true; return false; }
  // materials as the game draws everything else: Lambert, colours and textures used as they are (the renderer does no sRGB step)
  if (!MU.lambert && cfg.lambert !== false) { MU.lambert = true; model.traverse(o => { if (!o.isMesh || !o.material) return; const m0 = [].concat(o.material)[0];
    const c = (m0.color || new THREE.Color(1, 1, 1)).clone(); if (!m0.map && c.convertLinearToSRGB) c.convertLinearToSRGB();
    const m = new THREE.MeshLambertMaterial({ color: m0.map ? 0xffffff : c, map: m0.map || null, skinning: !!o.isSkinnedMesh });
    if (m.map) { m.map.encoding = THREE.LinearEncoding; m.map.needsUpdate = true; }
    if (m0.emissive && (m0.emissive.r + m0.emissive.g + m0.emissive.b) > 0.3) m.emissive = new THREE.Color(1, 1, 1);
    m.color.multiplyScalar(cfg.bright || 1.06); o.material = m; }); }
  model.traverse(o => { if (o.isMesh) { o.castShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
  const w1 = V3(), w2 = V3(), w3 = V3(), w4 = V3(), qd = Q4(), qa = Q4(), qn = Q4();
  U.applyPuppet = A => {
    kartQ();
    for (const [b, g] of M) { quatK(g, qd).multiply(G0.get(g)); setK(b, qa.copy(qd).multiply(Q0.get(b))); }   // turn relative to rest
    for (const r of AR) { const a = r.a, P = A.P, hw = P ? clamp(P[r.o + 3] || 0, 0, 1) : 0;
      posK(a.up, w1); posK(a.hand, w3); posK(r.up, w2);                                      // built-in shoulder, built-in hand, our shoulder
      w4.copy(w3).sub(w1).multiplyScalar(r.k).add(w2); w3.lerp(w4, hw);                 // pose moves: the same offset from our own shoulder
      const ua = r.ua, fa = r.fa; w4.copy(w3).sub(w2); const dd = clamp(w4.length(), Math.abs(ua - fa) + 1e-3, (ua + fa) * 0.999); w4.normalize();
      const x = (ua * ua - fa * fa + dd * dd) / (2 * dd), hh = Math.sqrt(Math.max(0, ua * ua - x * x));
      w1.set(-0.25, -0.6, r.sg * 0.75); w1.addScaledVector(w4, -w1.dot(w4)); if (w1.lengthSq() < 1e-8) w1.set(0, -1, 0); w1.normalize();   // elbow: down and out
      const ex = w2.x + w4.x * x + w1.x * hh, ey = w2.y + w4.y * x + w1.y * hh, ez = w2.z + w4.z * x + w1.z * hh;
      setK(r.up, aimK(r.up, r.axU, r.qU, w1.set(ex - w2.x, ey - w2.y, ez - w2.z), qn));
      setK(r.fo, aimK(r.fo, r.axF, r.qF, w1.set(w2.x + w4.x * dd - ex, w2.y + w4.y * dd - ey, w2.z + w4.z * dd - ez), qn)); }
    if (!EY.length || !A) return;
    const F = A.F, P = A.P; if (!F) return; const dz = A.faceName === 'dizzy' ? 1 : 0, om = (A.t || 0) * 9;
    const cl = Math.min(1, Math.max(F[2] < 0 ? lidK : F[2], A.blink > 0 ? 1 : 0)), yaw = 0.35 * (P ? P[4] : 0) + dz * 0.3 * Math.cos(om), pit = clamp(F[4], -0.4, 0.4) + dz * 0.3 * Math.sin(om);
    for (const e of EY) {
      if (e.lid) { const a = cl <= lidK ? e.a0 - (lidK - cl) / Math.max(0.01, lidK) * 0.45 : e.a0 + (cl - lidK) / (1 - lidK) * (1.6 - e.a0); e.lid.rotation.set(a, 0, -e.sg * clamp(F[0], -0.6, 0.8) * 0.5, 'ZYX'); }
      if (e.pu) e.pu.rotation.set(-pit, yaw, 0, 'YXZ');
      if (e.bl && e.bs) e.bl.scale.copy(e.bs).multiplyScalar(F[3] || 1);
      if (e.br && e.bp) { const up = e.sg < 0 ? (F[8] || 0) : 0; e.br.rotation.set(0, 0, -e.sg * ((F[0] || 0) - up)); e.br.position.y = e.bp.y + e.R * ((F[1] || 0) * 1.5 + up * 0.5); } } };
  let tris = 0; model.traverse(o => { if (o.isMesh && o.geometry) { const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  U.customModel = holder; U.customHidden = hidden; U.customInfo = { part: 'puppet', tris: Math.round(tris), scale: s, head: 'head', wheels: 0, eyes: EY.length, tail: TB.length + '/' + tails.length, arms: AR.length };
  return holder;
}

// =====================================================================================================================================
// Round 51: kart and driver animation. Purely visual: everything is driven from the sim's kart state and events, nothing here
// changes physics, items or timings. Three parts, all generic (they only use the userData contract, see RACERS.md "Animations"):
//  RACER_POSES  per-hero data: two trick poses (the second faces the camera) and a signature move, keyed by racer id
//  RACER_ANIM   the engine: create(racer) once, event(A, name) for sim events, step(A, kart, dt, ctx) every frame, apply(A, racer)
//  skinDriver   rivals: the driver, arms, head and face are baked into one skinned mesh per material (bones = the rig's groups),
//               so every rival animates fully for fewer draw calls than before
// Pose format: torso [roll, yaw, pitch, lift] (degrees, metres; roll + = lean right, pitch + = lean back), head [yaw, nod, roll]
// (yaw + = look left, nod + = look up), L / R hand targets [anchor, x, y, z] with anchor 'sh' (that shoulder, arm-reach units),
// 'head' (head centre, head-radius units) or 'chest' (chest front, reach units); x forward, y up, z outward from that hand's side.
// A pose without L or R keeps that hand on the wheel. face: a face state; prop 1 shows the hand prop; hat [tilt deg, lift m]; tie deg;
// jaw 0..1 opens the jaw further (a roar or a cheer).
// =====================================================================================================================================
const RACER_POSES = {
  jawbreaker: { // tiny-arm punches: a left jab, a right jab, both gloves up
    tricks: [{ torso: [0, 0, 8, 0.03], head: [0, 15, 0], L: ['sh', 0.2, 1.2, 0.5], R: ['sh', 0.2, 1.2, 0.5], face: 'happy', jaw: 0.6 },
      { torso: [0, 150, 4, 0.02], head: [15, 8, 0], R: ['sh', 1.25, 0.5, 0], L: ['sh', 0.4, 0.6, 0.2], face: 'smug' }],
    sig: { dur: 0.8, keys: [[0, { L: ['sh', 0.5, 0.5, 0.1], R: ['sh', 0.5, 0.5, 0.1], face: 'angry' }], [0.12, { torso: [0, -16, -5, 0.02], head: [8, 0, 0], L: ['sh', 1.3, 0.35, -0.3], R: ['sh', 0.4, 0.5, 0.1], face: 'angry', jaw: 0.2 }],
      [0.25, { L: ['sh', 0.5, 0.5, 0.1], R: ['sh', 0.5, 0.5, 0.1], face: 'angry' }], [0.38, { torso: [0, 16, -5, 0.02], head: [-8, 0, 0], R: ['sh', 1.3, 0.35, -0.3], L: ['sh', 0.4, 0.5, 0.1], face: 'angry', jaw: 0.2 }],
      [0.52, { L: ['sh', 0.5, 0.5, 0.1], R: ['sh', 0.5, 0.5, 0.1], face: 'happy' }], [0.66, { torso: [0, 0, 8, 0.05], head: [0, 16, 0], L: ['sh', 0.2, 1.25, 0.4], R: ['sh', 0.2, 1.25, 0.4], face: 'happy', jaw: 0.6 }],
      [0.8, { torso: [0, 0, 6, 0.03], head: [0, 12, 0], L: ['sh', 0.2, 1.2, 0.4], R: ['sh', 0.2, 1.2, 0.4], face: 'happy', jaw: 0.5 }]] } },
  ridge: { // a crisp salute
    tricks: [{ torso: [0, 0, 6, 0.03], head: [0, 10, 0], R: ['head', 0.75, 0.3, 0.7], face: 'angry' },
      { torso: [0, -150, 26, 0.04], head: [-15, -6, 0], L: ['sh', 0.2, 0.9, 0.5], R: ['sh', 0.2, 0.9, 0.5], face: 'happy', jaw: 0.4 }],   // (he rears up as he turns: his hunched back would lean over the tail)
    sig: { dur: 0.8, keys: [[0, { R: ['sh', 0.6, 0.4, 0.3], face: 'neutral' }], [0.16, { torso: [0, 0, 5, 0.04], head: [0, 6, 0], R: ['head', 0.75, 0.3, 0.7], face: 'angry' }],
      [0.52, { torso: [0, 0, 5, 0.04], head: [0, 6, 0], R: ['head', 0.75, 0.3, 0.7], face: 'angry' }], [0.64, { torso: [0, 0, 3, 0.02], head: [0, 4, 0], R: ['sh', 0.75, 0.7, 0.7], face: 'smug' }], [0.8, { R: ['sh', 0.6, 0.4, 0.4], face: 'smug' }]] } },
  clutch: { // a cool two-finger salute
    tricks: [{ torso: [-8, 0, 12, 0], head: [0, 5, 10], R: ['sh', 0.3, 0.1, 0.9], face: 'smug' },
      { torso: [0, 150, 4, 0.02], head: [10, 5, 8], R: ['sh', 0.9, 0.35, 0.2], prop: 1, face: 'smug' }],
    sig: { dur: 0.8, keys: [[0, { head: [0, 0, 0], R: ['sh', 0.6, 0.3, 0.3], prop: 1, face: 'smug' }], [0.18, { head: [0, 4, 8], R: ['head', 0.75, 0.35, 0.75], prop: 1, face: 'smug' }],
      [0.42, { head: [0, 4, 8], R: ['head', 0.75, 0.35, 0.75], prop: 1, face: 'smug' }], [0.58, { head: [-8, 2, 4], R: ['sh', 0.55, 0.75, 0.85], prop: 1, face: 'smug' }], [0.8, { R: ['sh', 0.6, 0.45, 0.6], prop: 1, face: 'smug' }]] } },
  noggin: { // waves a donut
    tricks: [{ torso: [0, 0, 6, 0], head: [0, 0, 0], L: ['sh', 0.95, 0.3, 0.15], R: ['sh', 0.95, 0.3, 0.15], face: 'scared' },
      { torso: [0, -150, 3, 0.02], head: [-10, 8, 0], R: ['sh', 0.35, 0.9, 0.35], prop: 1, face: 'happy' }],
    sig: { dur: 0.8, keys: [[0, { R: ['sh', 0.45, 0.65, 0.3], prop: 1, face: 'happy' }], [0.2, { head: [-6, 8, 0], R: ['sh', 0.35, 0.9, 0.6], prop: 1, face: 'happy' }],
      [0.4, { head: [-6, 8, 0], R: ['sh', 0.35, 0.9, 0.1], prop: 1, face: 'happy' }], [0.6, { head: [-6, 8, 0], R: ['sh', 0.35, 0.9, 0.6], prop: 1, face: 'happy' }], [0.8, { R: ['sh', 0.45, 0.65, 0.3], prop: 1, face: 'happy' }]] } },
  talon: { // straightens his bow tie
    tricks: [{ torso: [0, 0, 4, 0], head: [0, 5, 12], L: ['chest', 0.55, 0.05, -0.35], R: ['chest', 0.6, 0.15, -0.35], face: 'smug' },
      { torso: [0, 150, 3, 0.02], head: [10, 0, 6], R: ['head', 0.05, -0.05, 1.1], face: 'smug' }],
    sig: { dur: 0.8, keys: [[0, { head: [0, -6, 0], R: ['chest', 0.75, 0.35, 0.05], tie: 18, face: 'smug' }], [0.2, { head: [0, -10, 0], R: ['chest', 0.55, 0.55, -0.15], tie: 18, face: 'neutral' }],
      [0.5, { head: [0, -8, 0], R: ['chest', 0.55, 0.55, -0.1], tie: 0, face: 'neutral' }], [0.65, { head: [0, 6, 6], R: ['chest', 0.75, 0.3, 0.1], tie: 0, face: 'smug' }], [0.8, { head: [0, 4, 4], tie: 0, face: 'smug' }]] } },
  bulwark: { // rears up for a big roar
    tricks: [{ torso: [0, 0, 8, 0.02], head: [0, 12, 0], L: ['sh', 0.0, 0.55, 0.6], R: ['sh', 0.0, 0.55, 0.6], face: 'angry', jaw: 0.8 },
      { torso: [0, -150, 30, 0.04], head: [-10, -4, 0], L: ['sh', 0.8, 0.5, 0.3], R: ['sh', 0.8, 0.5, 0.3], face: 'angry', jaw: 0.6 }],
    sig: { dur: 0.8, keys: [[0, { torso: [0, 0, 4, 0], head: [0, 10, 0], L: ['sh', 0.55, -0.05, 0.6], R: ['sh', 0.55, -0.05, 0.6], face: 'angry' }],
      [0.18, { torso: [0, 0, 14, 0.05], head: [10, 26, 0], L: ['sh', 0.5, -0.1, 0.75], R: ['sh', 0.5, -0.1, 0.75], face: 'angry', jaw: 1 }], [0.34, { torso: [0, 0, 14, 0.05], head: [-10, 26, 0], L: ['sh', 0.5, -0.1, 0.75], R: ['sh', 0.5, -0.1, 0.75], face: 'angry', jaw: 1 }],
      [0.5, { torso: [0, 0, 14, 0.05], head: [10, 26, 0], L: ['sh', 0.5, -0.1, 0.75], R: ['sh', 0.5, -0.1, 0.75], face: 'angry', jaw: 1 }], [0.8, { torso: [0, 0, 4, 0], head: [0, 8, 0], face: 'smug' }]] } },
  reed: { // a calm bow
    tricks: [{ torso: [0, 0, 0, 0], head: [0, -10, 0], L: ['chest', 0.75, 0.15, 0.03], R: ['chest', 0.75, 0.15, 0.03], face: 'neutral' },
      { torso: [0, 150, 0, 0.02], head: [10, 0, 0], R: ['sh', 0.6, 0.8, 0.15], face: 'happy' }],
    sig: { dur: 0.8, keys: [[0, { L: ['chest', 0.75, 0.15, 0.03], R: ['chest', 0.75, 0.15, 0.03], face: 'neutral' }], [0.3, { torso: [0, 0, -22, -0.02], head: [0, -18, 0], L: ['chest', 0.75, 0.1, 0.03], R: ['chest', 0.75, 0.1, 0.03], face: 'neutral' }],
      [0.55, { torso: [0, 0, -22, -0.02], head: [0, -18, 0], L: ['chest', 0.75, 0.1, 0.03], R: ['chest', 0.75, 0.1, 0.03], face: 'happy' }], [0.8, { L: ['chest', 0.75, 0.15, 0.03], R: ['chest', 0.75, 0.15, 0.03], face: 'happy' }]] } },
  tex: { // tips his hat
    tricks: [{ torso: [8, 0, 4, 0.02], head: [0, 10, 0], R: ['sh', 0.0, 0.9, 0.35], face: 'happy' },
      { torso: [0, -150, 3, 0.02], head: [-10, 0, 0], R: ['head', 0.5, 1.15, 0.95], hat: [-15, 0.05], face: 'smug' }],
    sig: { dur: 0.8, keys: [[0, { R: ['sh', 0.6, 0.4, 0.3], face: 'smug' }], [0.2, { head: [0, -6, 0], R: ['head', 0.5, 1.1, 0.95], face: 'smug' }],
      [0.35, { head: [0, -12, 0], R: ['head', 0.55, 1.2, 0.95], hat: [-20, 0.08], face: 'smug' }], [0.55, { head: [0, -12, 0], R: ['head', 0.55, 1.2, 0.95], hat: [-20, 0.08], face: 'happy' }], [0.8, { R: ['sh', 0.6, 0.4, 0.3], face: 'happy' }]] } },
};
// used for any id without its own entry (new racers until their row is added)
RACER_POSES.default = { tricks: [{ torso: [0, 0, 8, 0.03], head: [0, 15, 0], L: ['sh', 0.1, 0.8, 0.45], R: ['sh', 0.1, 0.8, 0.45], face: 'happy' },
  { torso: [0, 150, 4, 0.02], head: [15, 8, 0], R: ['sh', 0.5, 0.85, 0.35], face: 'happy' }],
  sig: { dur: 0.8, keys: [[0, { R: ['sh', 0.5, 0.5, 0.3], face: 'happy' }], [0.25, { head: [0, 15, 0], R: ['sh', 0.1, 0.95, 0.3], face: 'happy' }], [0.55, { head: [0, 15, 0], R: ['sh', 0.1, 0.95, 0.3], face: 'happy' }], [0.8, { R: ['sh', 0.5, 0.5, 0.3], face: 'happy' }]] } };
RACER_POSES.slump = { torso: [0, 0, -14, -0.03], head: [0, -26, 0], L: ['chest', 0.55, -0.6, 0.35], R: ['chest', 0.55, -0.6, 0.35], face: 'sad' };

const RACER_ANIM = (() => {
  const D = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  // caps (round 51, raised towards Mario Kart World on the owner's ask): squash / stretch 22 %, body roll 14 deg (drift), grip roll 5 deg,
  // ground pitch 8 deg (the boost wheelie), air pitch 15 deg, driver torso lean 15 deg
  const CAP = { scale: 0.22, roll: 14 * D, gripRoll: 5 * D, pitch: 8 * D, wheelie: 7.5 * D, air: 15 * D, torso: 15 * D, travel: 0.1 };
  // face states: [brow tilt (+ = cross), brow lift (eye radii), lid closure (0 open..1 shut, -1 = the racer's own), pupil scale, pupil lift,
  //  mouth width, mouth height (- = frown), mouth tilt (smirk), one brow raised, jaw (round 52: how far the jaw opens, 0..1, on top of the racer's own rest)]
  const FACES = { neutral: [0, 0, -1, 1, 0, 1, 1, 0, 0, 0], happy: [-0.15, 0.12, 0.3, 1, 0.05, 1.3, 1.6, 0, 0, 0.5], angry: [0.5, -0.12, 0.55, 0.85, 0, 0.9, -0.7, 0, 0, 0.22],
    scared: [-0.45, 0.22, 0, 0.6, 0, 0.8, -1.8, 0, 0, 0.8], dizzy: [-0.2, 0.05, 0.45, 0.75, 0, 0.7, -0.9, 0, 0.3, 0.4], effort: [0.35, -0.08, 0.62, 0.95, 0, 1.25, 0.45, 0, 0, 0.1],
    smug: [0.1, 0.02, 0.55, 1, 0, 1.1, 1, 0.3, 0.45, -0.1], sad: [-0.35, 0.05, 0.6, 0.9, -0.1, 0.8, -0.8, 0, 0, -0.2] };
  const FACE_IDS = Object.keys(FACES), NF = 10, NCH = 20; // channels: torso r y p l, head y n r, L x y z w, R x y z w, prop, hat tilt, hat lift, tie, jaw (extra opening, for roars)
  const K_NONE = 0, K_HIT = 1, K_TRICK = 2, K_DREAD = 3, K_WIN = 4, K_SLUMP = 5, K_CELEB = 6, K_REACT = 7, K_GLANCE = 8;
  const KINDS = ['none', 'hit', 'trick', 'dread', 'win', 'slump', 'celebrate', 'react', 'glance'];
  const T_HIT = 1.6, T_FLAIL = 0.6, T_CELEB = 0.8, T_GLANCE = 0.8, GAP_REACT = 3, GAP_CELEB = 4, GAP_GLANCE = 4.5;
  // ---- measures of a racer (taken once from its rig; defaults when a part is missing)
  function extent(m) { const a = m && m.geometry && m.geometry.attributes && m.geometry.attributes.position; if (!a || !a.array) return null; const P = a.array; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i + 2 < P.length; i += 3) { if (P[i] < x0) x0 = P[i]; if (P[i] > x1) x1 = P[i]; if (P[i + 1] < y0) y0 = P[i + 1]; if (P[i + 1] > y1) y1 = P[i + 1]; if (P[i + 2] > z1) z1 = P[i + 2]; }
    const s = m.scale || { x: 1, y: 1, z: 1 }, p = m.position || { x: 0, y: 0, z: 0 }; return { x0: p.x + x0 * s.x, x1: p.x + x1 * s.x, y0: p.y + y0 * s.y, y1: p.y + y1 * s.y, z1: z1 * s.z }; }
  const firstMesh = g => { if (!g || !g.children) return null; for (const c of g.children) if (c.isMesh || c.geometry) return c; return null; };
  function fitOf(rig) {
    const f = { sh: [[0.1, 0.5, -0.3], [0.1, 0.5, 0.3]], reach: 0.5, head: [0.02, 1.0, 0], headR: 0.42, chest: [0.32, 0.42, 0] };
    try { const A = rig.arms || []; for (let i = 0; i < 2; i++) if (A[i]) { f.sh[i] = A[i].sh.slice(); f.reach = A[i].ua + A[i].fa; }
      if (rig.head && rig.head.userData && rig.head.userData.rest) { const r = rig.head.userData.rest; f.head = [r.x, r.y, r.z]; const e = extent(firstMesh(rig.head)); if (e && isFinite(e.y1)) f.headR = Math.max(0.2, Math.min(0.7, (e.y1 - e.y0) / 2)); }
      const e = extent(firstMesh(rig.torso)); if (e && isFinite(e.x1)) f.chest = [e.x1 + 0.03, e.y0 + 0.68 * (e.y1 - e.y0), 0];
    } catch (e) { /* keep defaults */ }
    for (const v of [f.reach, f.headR, ...f.head, ...f.chest]) if (!isFinite(v)) return { sh: [[0.1, 0.5, -0.3], [0.1, 0.5, 0.3]], reach: 0.5, head: [0.02, 1.0, 0], headR: 0.42, chest: [0.32, 0.42, 0] };
    return f; }
  // a pose -> channel array (driver-space hand targets for this racer)
  // a hand target: anchor 0 shoulder (reach units), 1 head centre (head radii), 2 chest front (reach units); z outward from that hand's side
  function handAt(f, side, an, x, y, z, out, o) { const i = side > 0 ? 1 : 0, sd = side > 0 ? 1 : -1, base = an === 1 ? f.head : an === 2 ? f.chest : f.sh[i], u = an === 1 ? f.headR : f.reach;
    out[o] = base[0] + u * x; out[o + 1] = base[1] + u * y; out[o + 2] = base[2] + u * z * sd; out[o + 3] = 1; }
  function hand(f, side, h, out, o) { if (!h) { out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0; return; } handAt(f, side, h[0] === 'head' ? 1 : h[0] === 'chest' ? 2 : 0, h[1], h[2], h[3], out, o); }
  function compile(p, f) { const c = new Float32Array(NCH), t = p.torso || [0, 0, 0, 0], h = p.head || [0, 0, 0];
    c[0] = t[0] * D; c[1] = t[1] * D; c[2] = t[2] * D; c[3] = t[3] || 0; c[4] = h[0] * D; c[5] = h[1] * D; c[6] = h[2] * D;
    hand(f, -1, p.L, c, 7); hand(f, 1, p.R, c, 11); c[15] = p.prop ? 1 : 0; c[16] = p.hat ? p.hat[0] * D : 0; c[17] = p.hat ? p.hat[1] : 0; c[18] = (p.tie || 0) * D; c[19] = p.jaw || 0;
    return { c, face: FACES[p.face] ? p.face : 'neutral' }; }
  function compileMove(m, f) { return { dur: m.dur, t: m.keys.map(k => k[0]), k: m.keys.map(k => compile(k[1], f)) }; }
  function evalMove(M, u, out) { const T = M.t, n = T.length; if (u <= T[0]) { out.set(M.k[0].c); return M.k[0].face; } if (u >= T[n - 1]) { out.set(M.k[n - 1].c); return M.k[n - 1].face; }
    let i = 0; while (i < n - 2 && u >= T[i + 1]) i++; const a = M.k[i].c, b = M.k[i + 1].c, w = sm((u - T[i]) / Math.max(1e-6, T[i + 1] - T[i]));
    for (let j = 0; j < NCH; j++) out[j] = a[j] + (b[j] - a[j]) * w;
    if (a[10] === 0 && b[10] > 0) { for (let j = 7; j < 10; j++) out[j] = b[j]; } else if (b[10] === 0 && a[10] > 0) { for (let j = 7; j < 10; j++) out[j] = a[j]; }   // a hand leaving / reaching the wheel keeps its target
    if (a[14] === 0 && b[14] > 0) { for (let j = 11; j < 14; j++) out[j] = b[j]; } else if (b[14] === 0 && a[14] > 0) { for (let j = 11; j < 14; j++) out[j] = a[j]; }
    return w < 0.5 ? M.k[i].face : M.k[i + 1].face; }
  function create(racer) {
    const U = (racer && racer.userData) || {}, rig = U.rig || { torso: U.driver || null, head: U.head || null, arms: [], steer: U.steer || null };
    const f = rig.fit || (rig.fit = fitOf(rig)), P = RACER_POSES[U.id] || RACER_POSES.default; // measured once, before a rival's driver is baked
    if (rig.torso && rig.torso.rotation) rig.torso.rotation.order = 'YXZ'; if (rig.head && rig.head.rotation) rig.head.rotation.order = 'YXZ';
    const dang = (U.dangles || []).filter(d => d && d.obj && d.obj.rotation);
    return { id: U.id || '?', rig, face: U.face || null, dangles: dang, dst: new Float32Array(dang.length * 4), fit: f,
      tricks: P.tricks.map(p => compile(p, f)), sig: compileMove(P.sig, f), slump: compile(RACER_POSES.slump, f),
      t: 0, pv: 0, acc: 0, pg: null, pgv: 0, pSpin: false, pBoost: 0, pTrick: false, pAir: false, airVy: 0,
      sq: 0, sqV: 0, hopT: -1, sy: 0, syV: 0, sp: 0, spV: 0, wob: 0, wobV: 0, lean: 0, yaw: 0, airP: 0, whT: 9, revL: 0, pRev: false, revP: 0, puff: 0, shake: 0,
      K: { y: 0, roll: 0, pitch: 0, yaw: 0, sx: 1, sy: 1, sz: 1, z: 0, air: 0, steer: 0 },
      hitT: 9, trickT: 0, trickN: 0, trickPick: 0, dreadT: 9, dreadK: 0, dreadSide: 1, celT: 9, lastCel: -9, reT: 9, reDur: 0.8, reKind: '', reSide: 1, lastReact: -9, glT: 9, glSide: 1, lastGlance: -9, resT: 0,
      dT: new Float32Array(7), drive: new Float32Array(NCH), ov: new Float32Array(NCH), P: new Float32Array(NCH), kind: 0, ovFace: 'neutral', faceName: 'neutral', F: Float32Array.from(FACES.neutral), FT: new Float32Array(NF),
      stars: 0, blinkT: 2 + Math.random() * 2, blink: 0, look: 0, celebrations: 0, reactions: 0, lastReactKind: '', peak: { sq: 0, roll: 0, pitch: 0, air: 0, torso: 0 } }; }
  // sim events (kart.events) for this racer's kart
  function event(A, e, k) { if (!A || !e) return;
    if (e === 'hop') { A.hopT = 0; }
    else if (e === 'land') { A.hopT = -1; A.sq = -0.1; A.sqV = 0; A.syV -= 1.2; }
    else if (e === 'jumpLand' || e === 'glideLand') { A.hopT = -1; A.sq = -clamp(0.07 + Math.abs(A.airVy) * 0.011, 0.08, 0.2); A.sqV = 0; A.syV -= 3; A.spV -= 1.5; }
    else if (e === 'bonk') { A.wobV += (k && k.wallRub ? -k.wallRub : 1) * 1.3; A.spV += 3; react(A, 'flinch', k && k.wallRub ? k.wallRub : 1); }
    else if (e === 'scrape') { A.wobV += (k && k.wallRub ? -k.wallRub : 1) * 0.6; A.spV += 1.5; react(A, 'flinch', k && k.wallRub ? k.wallRub : 1); }
    else if (e === 'dash') { A.syV -= 0.8; }
    else if (e === 'bump') { A.syV += 1.5; A.sqV += 1.2; } }
  // race reactions (rationed: one every 3 s per racer): 'glare' at a racer who just passed (side: where they are, + = right), 'grin' after
  // passing someone, 'flinch' at a wall (side: the wall's side). Dread is driven by ctx.threat in step.
  function react(A, kind, side) { if (!A || A.t - A.lastReact < GAP_REACT || A.hitT < T_HIT || A.celT < T_CELEB) return false;
    A.reKind = kind; A.reT = 0; A.reDur = kind === 'flinch' ? 0.4 : 0.8; A.reSide = side >= 0 ? 1 : -1; A.lastReact = A.t; A.reactions++; A.lastReactKind = kind; return true; }
  // a short celebration (the hero's signature move, about 0.8 s): their item hit someone, or they overtook into a podium place (one every 4 s)
  function celebrate(A) { if (!A || A.t - A.lastCel < GAP_CELEB || A.hitT < T_HIT) return false; A.celT = 0; A.lastCel = A.t; A.celebrations++; return true; }
  function spring(x, v, target, f, z, h) { const w = 2 * Math.PI * f; return v + (w * w * (target - x) - 2 * z * w * v) * h; }
  // every frame. ctx: { phase ('count' | 'race' | 'results'), rev (0/1: revving on the grid), results (0, 1 = podium, -1 = 4th or lower),
  //  look (-1/0/1: a kart right beside), chase (-1/0/1: a kart within 12 m behind, its side), threat (0, 1 = Homing Glove, 2 = Title Shot),
  //  threatSide }
  function step(A, k, dt, c) {
    if (!A || !k) return; dt = dt > 0 ? Math.min(dt, 0.1) : 0; A.t += dt; const t = A.t, v = k.speed || 0, air = !!k.jump, phase = c && c.phase;
    const spin = k.spinT > 0; if (spin && !A.pSpin) { A.hitT = 0; A.syV += 2.4; A.wobV += 2.2; A.spV -= 1.5; A.celT = 9; A.reT = 9; A.dreadT = 9; } A.pSpin = spin;
    const bst = k.boostT || 0; if (bst > A.pBoost + 0.05) { A.whT = 0; A.spV += 0.6; } A.pBoost = bst;
    const trick = !!(k.trick && k.jump); if (trick && !A.pTrick) { A.trickPick = A.trickN % 2; A.trickN++; A.trickT = 0; } A.pTrick = trick;
    if (air) A.airVy = k.vy || 0; A.pAir = air;
    if (dt > 0) { const la = (v - A.pv) / dt; A.acc += (clamp(la, -60, 60) - A.acc) * Math.min(1, dt * 8);
      const g = k.ground != null ? k.ground : k.y; if (A.pg != null && !air && !(k.air > 0)) { const gv = (g - A.pg) / dt; A.syV += clamp(-(gv - A.pgv) * 0.15, -0.4, 0.4); A.pgv = gv; } else A.pgv = 0; A.pg = g; }
    A.pv = v; A.hitT += dt; A.trickT += dt; A.dreadT += dt; A.celT += dt; A.reT += dt; A.glT += dt; A.whT += dt; A.resT = c && c.results ? A.resT + dt : 0;
    // ---- countdown: engine shudder, revs rock the kart, a puff on every rev
    const count = phase === 'count', rev = !!(c && c.rev) && count; A.revL += ((rev ? 1 : 0) - A.revL) * Math.min(1, dt * (rev ? 2.6 : 4));
    if (rev && (!A.pRev || A.revP <= 0)) { A.revP = 0.27; A.puff++; A.sqV -= 0.9; A.syV += 0.5; A.spV += 0.7; } A.revP -= dt; A.pRev = rev;
    // ---- hop: a 2-3 frame crouch, then the stretch up, then the spring takes over
    if (A.hopT >= 0) { A.hopT += dt; const h = A.hopT; if (h < 0.045) { A.sq = -0.13 * Math.sin(Math.PI / 2 * h / 0.045); A.sqV = 0; } else if (h < 0.1) { A.sq = -0.13 + 0.29 * sm((h - 0.045) / 0.055); A.sqV = 0; } else { A.hopT = -1; A.sq = 0.16; A.sqV = 0; } }
    // ---- springs (fixed sub-steps)
    const leanT = air ? 0 : k.mode === 'drift' ? -(k.driftDir || 0) * (11 + 2 * clamp((k.steer || 0) * (k.driftDir || 0), -1, 1)) * D : -(k.steer || 0) * 4.5 * D * Math.min(1, v / 15);
    A.lean += (leanT - A.lean) * Math.min(1, dt * 10);
    const yawT = !air && k.mode === 'drift' ? -(k.driftDir || 0) * 4 * D : 0; A.yaw += (yawT - A.yaw) * Math.min(1, dt * 8);
    const pT = clamp(A.acc * 0.0026, -3 * D, 3 * D) + (bst > 0 ? 1.2 * D : 0) + A.revL * 1.8 * D;
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      if (A.hopT < 0) { A.sqV = spring(A.sq, A.sqV, 0, 3.4, 0.32, h); A.sq += A.sqV * h; }
      A.syV = spring(A.sy, A.syV, 0, 2.14, 0.45, h); A.sy += A.syV * h;
      A.spV = spring(A.sp, A.spV, pT, 2.36, 0.5, h); A.sp += A.spV * h;
      A.wobV = spring(A.wob, A.wobV, 0, 3, 0.25, h); A.wob += A.wobV * h; }
    if (air) { let at = clamp(Math.atan2(k.vy || 0, Math.max(8, v)) * 0.8, -13 * D, 13 * D); if ((k.vy || 0) < 0) { const ttl = Math.max(0, (k.y - (k.ground != null ? k.ground : 0))) / Math.max(0.1, -k.vy); if (ttl < 0.3) at -= 5 * D * (1 - ttl / 0.3); }
      const hg = Math.max(0, k.y - (k.ground != null ? k.ground : 0)); at = Math.max(at, -Math.asin(Math.min(1, hg / 1.45)), -Math.asin(Math.min(1, hg / 1.3)) * 1); // the nose (or tail) never dips into the road
      A.airP += (at - A.airP) * Math.min(1, dt * 10); A.airP = Math.min(A.airP, Math.asin(Math.min(1, hg / 1.3)) + 2 * D); }
    else { if (A.pAirP) A.airP = clamp(A.airP, -2 * D, 2 * D); A.airP += (0 - A.airP) * Math.min(1, dt * 25); }
    A.pAirP = air;
    // ---- kart output (clamped to the caps)
    const ft = 2 * Math.PI * t, idle = count ? 1 : !air && v < 0.6 && phase !== 'title' ? 0.6 : 0;
    const shR = idle * (0.35 * D * Math.sin(ft * 23) + 0.2 * D * Math.sin(ft * 31 + 1)) + A.revL * 2.6 * D * Math.sin(ft * 5.2), shY = idle * 0.004 * Math.sin(ft * 27) + A.revL * 0.012 * Math.abs(Math.sin(ft * 5.2));
    const whe = A.whT < 0.06 ? A.whT / 0.06 : A.whT < 0.2 ? 1 : A.whT < 0.3 ? 1 - (A.whT - 0.2) / 0.1 : 0;
    const Kk = A.K; Kk.y = clamp(A.sy * 0.5 + shY, -0.15, 0.2); Kk.roll = clamp(A.lean + A.wob + shR, -CAP.roll, CAP.roll);
    Kk.pitch = clamp(clamp(A.sp + whe * CAP.wheelie + A.revL * 0.6 * D * Math.sin(ft * 10.4), -CAP.pitch, CAP.pitch) + clamp(A.airP, -CAP.air, CAP.air), -CAP.air, CAP.air);
    Kk.yaw = A.yaw; Kk.z = 0.8 * Math.sin(A.yaw); const sq = clamp(A.sq, -CAP.scale, CAP.scale); Kk.sy = 1 + sq; Kk.sx = Kk.sz = 1 - sq * 0.45; Kk.air = air ? 1 : 0; Kk.wheelie = whe * CAP.wheelie;
    Kk.steer = (k.mode === 'drift' ? -(k.driftDir || 0) * 0.15 + (k.steer || 0) * 0.25 : (k.steer || 0) * 0.35) * 1.8;
    const pk = A.peak; pk.sq = Math.max(pk.sq, Math.abs(sq)); pk.roll = Math.max(pk.roll, Math.abs(Kk.roll)); pk.pitch = Math.max(pk.pitch, Math.abs(clamp(A.sp + whe * CAP.wheelie, -CAP.pitch, CAP.pitch))); pk.air = Math.max(pk.air, Math.abs(Kk.pitch));
    // ---- driver: the driving pose (lean into the corner, look where the kart goes, side look at a kart beside)
    const d = A.dT, drift = k.mode === 'drift', st = k.steer || 0, dd = k.driftDir || 0;
    const rollT = clamp(drift ? dd * 11 * D + st * 3 * D : st * 12 * D * Math.min(1, v / 15), -CAP.torso, CAP.torso), yT = drift ? -dd * 0.32 - st * 0.12 : -st * 0.35;
    d[0] += (rollT - d[0]) * Math.min(1, dt * 9); d[1] += (yT - d[1]) * Math.min(1, dt * 7); A.look += (((c && c.look) || 0) * 0.75 - A.look) * Math.min(1, dt * 6);
    d[2] = -A.sp * 0.5 + (bst > 0 ? 3.5 * D : 0);
    const dr = A.drive; dr.fill(0); dr[0] = d[0]; dr[2] = d[2]; dr[4] = d[1] + A.look; dr[6] = -d[0] * 0.35;
    // ---- overlays (one at a time, by priority) and their triggers
    const threat = (c && c.threat) || 0; if (threat && A.dreadT > 1.4 && !(A.hitT < T_HIT) && t - A.lastReact >= GAP_REACT && phase === 'race') { A.dreadT = 0; A.dreadK = threat; A.dreadSide = (c && c.threatSide) || 1; A.lastReact = t; A.reactions++; A.lastReactKind = 'dread'; }
    if (!threat && A.dreadT < 1.4 && A.dreadT > 0.5) A.dreadT = Math.max(A.dreadT, 1.25);
    const chase = (c && c.chase) || 0; if (chase && t - A.lastGlance >= GAP_GLANCE && phase === 'race' && A.glT > T_GLANCE) { A.glT = 0; A.glSide = chase; A.lastGlance = t; }
    let kind = K_NONE; const res = (c && c.results) || 0;
    if (A.hitT < T_HIT) kind = K_HIT; else if (trick) kind = K_TRICK; else if (A.dreadT < 1.4) kind = K_DREAD; else if (res > 0) kind = K_WIN; else if (res < 0) kind = K_SLUMP;
    else if (A.celT < T_CELEB) kind = K_CELEB; else if (A.reT < A.reDur) kind = K_REACT; else if (A.glT < T_GLANCE) kind = K_GLANCE;
    const o = A.ov; let w = 1, face = '', rate = 14; A.stars = 0;
    if (kind === K_HIT) { o.fill(0); const h2 = A.hitT; rate = 30;
      if (h2 < T_FLAIL) { const om = 2 * Math.PI * 3.2 * h2; o[0] = 8 * D * Math.sin(2 * Math.PI * 4 * h2); o[2] = 6 * D; o[3] = 0.03; o[4] = 25 * D * Math.sin(2 * Math.PI * 5 * h2); o[5] = 10 * D;
        handAt(A.fit, -1, 0, 0.25 + 0.25 * Math.cos(om), 0.72 + 0.25 * Math.sin(om), 0.55, o, 7); handAt(A.fit, 1, 0, 0.25 - 0.25 * Math.cos(om), 0.72 - 0.25 * Math.sin(om), 0.55, o, 11); face = 'scared'; }
      else { const u = h2 - T_FLAIL, om = 2 * Math.PI * 1.7 * u; o[0] = dr[0] + 4 * D * Math.sin(om); o[6] = 10 * D * Math.sin(om); o[5] = 10 * D * Math.cos(om); o[4] = dr[4] * 0.5; face = 'dizzy'; A.stars = sm(u / 0.12) * (1 - sm((h2 - (T_HIT - 0.2)) / 0.2)); } }
    else if (kind === K_TRICK) { const p = A.tricks[A.trickPick]; o.set(p.c); face = p.face; o[3] += 0.015 * Math.sin(2 * Math.PI * 3 * A.trickT); }
    else if (kind === K_DREAD) { o.fill(0); o[2] = -9 * D; o[3] = -0.04; if (A.dreadK === 2) { o[5] = 35 * D; handAt(A.fit, -1, 1, 0.5, 0.5, 0.95, o, 7); handAt(A.fit, 1, 1, 0.5, 0.5, 0.95, o, 11); }
      else { o[4] = A.dreadSide * -100 * D; o[1] = A.dreadSide * -15 * D; handAt(A.fit, -1, 0, 0.75, 0.35, 0.05, o, 7); handAt(A.fit, 1, 0, 0.75, 0.35, 0.05, o, 11); o[10] *= 0.7; o[14] *= 0.7; } face = 'scared'; }
    else if (kind === K_WIN) { const M = A.sig, per = M.dur + 0.45, u = A.resT % per; if (u < M.dur) face = evalMove(M, u, o); else { o.set(dr); face = 'happy'; } }
    else if (kind === K_SLUMP) { o.set(A.slump.c); face = 'sad'; const sg = Math.sin(2 * Math.PI * 0.4 * A.resT); o[3] += 0.02 * sg; o[2] += 2 * D * sg; o[5] += 3 * D * sg; }
    else if (kind === K_CELEB) { face = evalMove(A.sig, A.celT * A.sig.dur / T_CELEB, o); }
    else if (kind === K_REACT) { o.set(dr); const s = A.reSide, u = A.reT / A.reDur, e = sm(u / 0.15) * (1 - sm((u - 0.8) / 0.2));
      if (A.reKind === 'glare') { o[4] = s * -70 * D * e; o[6] = s * 8 * D * e; o[0] = dr[0] + s * 4 * D * e; face = 'angry'; }
      else if (A.reKind === 'grin') { o[4] = s * -35 * D * e; o[5] = 8 * D * e; face = 'happy'; }
      else { o[0] = -s * 8 * D * e; o[4] = s * 25 * D * e; o[5] = -10 * D * e; o[3] = -0.03 * e; face = 'scared'; rate = 24; } }
    else if (kind === K_GLANCE) { o.set(dr); const u = A.glT / T_GLANCE, e = sm(u / 0.2) * (1 - sm((u - 0.75) / 0.25)); o[4] = A.glSide * -105 * D * e; o[1] = A.glSide * -20 * D * e; }
    if (kind === K_NONE) w = 0; A.kind = kind;
    // ---- final pose: blend to the overlay and smooth (hands: their own weights; the wheel grips are computed live in apply)
    const Pp = A.P, a = Math.min(1, dt * rate);
    for (let j = 0; j < 7; j++) Pp[j] += ((dr[j] + (o[j] - dr[j]) * w) - Pp[j]) * a;
    for (let b = 7; b <= 11; b += 4) { const tw = w * o[b + 3]; if (Pp[b + 3] < 0.02 && tw > 0) { Pp[b] = o[b]; Pp[b + 1] = o[b + 1]; Pp[b + 2] = o[b + 2]; }
      else if (tw > 0) for (let j = b; j < b + 3; j++) Pp[j] += (o[j] - Pp[j]) * a;
      Pp[b + 3] += (tw - Pp[b + 3]) * a; }
    for (let j = 15; j < NCH; j++) Pp[j] += (o[j] * w - Pp[j]) * a;
    Pp[0] = clamp(Pp[0], -CAP.torso - 10 * D, CAP.torso + 10 * D); if (kind !== K_TRICK && kind !== K_HIT && kind !== K_SLUMP && kind !== K_CELEB && kind !== K_WIN) A.peak.torso = Math.max(A.peak.torso, Math.abs(Pp[0]));
    // ---- face: the overlay's state, else effort in a drift, smug in a boost, effort revving on the grid
    const base = drift ? 'effort' : bst > 0 ? 'smug' : rev ? 'effort' : 'neutral'; A.faceName = kind !== K_NONE && face ? face : base;
    const FT = FACES[A.faceName]; for (let j = 0; j < NF; j++) A.F[j] += (FT[j] - A.F[j]) * Math.min(1, dt * 12);
    A.blinkT -= dt; if (A.blinkT <= 0) { A.blink = 0.14; A.blinkT = 2.5 + Math.random() * 3; } A.blink = Math.max(0, A.blink - dt);
    // ---- dangles: lag behind the kart's sideways and forward acceleration, overshoot, settle
    const lat = (k.omega || 0) * v, lon = A.acc, vert = A.syV + A.sqV * 0.5;
    for (let i = 0; i < A.dangles.length; i++) { const dg = A.dangles[i], s4 = A.dst, q = i * 4, kk = dg.k == null ? 1 : dg.k, f = dg.f || 3.2, z = dg.z == null ? 0.3 : dg.z;
      const tx = clamp(-lat * 0.006 * kk, -0.35, 0.35), tz = clamp((lon * 0.006 - (dg.vs || 1) * vert * 0.1) * kk, -0.35, 0.35);
      for (let j = 0; j < n; j++) { s4[q + 1] = spring(s4[q], s4[q + 1], tx, f, z, h); s4[q] += s4[q + 1] * h; s4[q + 3] = spring(s4[q + 2], s4[q + 3], tz, f, z, h); s4[q + 2] += s4[q + 3] * h; } }
  }
  // ---- write the pose to the racer's groups (driver, head, arms, face, dangles, wheels); the kart-level motion (A.K) is applied by the
  // host to the body group (player: kartBody; rival: its root), so the camera never inherits it
  const _g = [0, 0, 0], _e = [0, 0, 0], _v = [0, 0, 0], EMPTY = [];
  function aim(g, vx, vy, vz) { g.rotation.y = Math.atan2(-vz, vx); g.rotation.z = Math.atan2(vy, Math.hypot(vx, vz)); g.rotation.x = 0; }
  function toDriver(tor, x, y, z, out) { // kart space -> driver space (driver rotation order YXZ: M = Ry Rx Rz)
    const r = tor.rotation, p = tor.position; let px = x - p.x, py = y - p.y, pz = z - p.z;
    let c = Math.cos(-r.y), s = Math.sin(-r.y); let qx = px * c + pz * s, qz = -px * s + pz * c; px = qx; pz = qz;
    c = Math.cos(-r.x); s = Math.sin(-r.x); let qy = py * c - pz * s; qz = py * s + pz * c; py = qy; pz = qz;
    c = Math.cos(-r.z); s = Math.sin(-r.z); qx = px * c - py * s; qy = px * s + py * c; out[0] = qx; out[1] = qy; out[2] = pz; }
  function apply(A, racer, opts) {
    if (!A || !racer) return; const U = racer.userData || {}, rig = A.rig, Pp = A.P, whole = U.customModel && U.customInfo && U.customInfo.part === 'whole';
    // steering wheel and suspension travel at each wheel (the body drops onto the outside wheels in a drift; wheels droop in the air)
    if (rig.steer && rig.steer.rotation) rig.steer.rotation.x = A.K.steer;
    const sc = (racer.scale && racer.scale.x) || 1, Kk = A.K, sr = Math.sin(Kk.roll), sp = Math.sin(Kk.pitch - Kk.wheelie * 0.3);
    const WH = U.wheels || EMPTY; if (!(opts && opts.noWheels)) for (let wi = 0; wi < WH.length; wi++) { const w = WH[wi], y0 = w.userData && w.userData.y0; if (y0 == null) continue;
      const dy = Kk.air ? -0.06 : -0.75 * (Kk.y + w.position.x * sc * sp - w.position.z * sc * sr); w.position.y = y0 + clamp(dy, -CAP.travel, CAP.travel) / sc; }
    const tor = rig.torso;
    if (tor && tor.rotation && !whole) { const r = tor.userData.rest || { x: tor.position.x, y: tor.position.y, z: tor.position.z }; tor.rotation.set(Pp[0], Pp[1], Pp[2]); tor.position.y = r.y + Pp[3]; }
    const hp = rig.hips; if (hp && hp.rotation && !whole) { hp.rotation.order = 'ZXY'; hp.rotation.x = -Pp[0] * 0.5; hp.rotation.y = -Pp[1]; hp.rotation.z = -Pp[2]; } // round 52: the hips (and the tail) stay with the seat: they undo the torso's twist and bow (half of its lean)
    const hd = rig.head; if (hd && hd.rotation && !whole) { hd.rotation.y = Pp[4]; hd.rotation.z = Pp[5]; hd.rotation.x = Pp[6]; }
    if (U.applyHead) U.applyHead(Pp[4], Pp[6]);
    if (whole) return;
    // arms: two-bone IK from the shoulder to the hand target (the wheel grip, or the pose's target), elbows out and down
    const st = rig.steer, b = st && st.userData && st.userData.base;
    const AR = rig.arms || EMPTY; for (let ai = 0; ai < AR.length; ai++) { const arm = AR[ai]; if (!arm || !arm.up) continue; const i = arm.side > 0 ? 1 : 0, o = i ? 11 : 7, S = arm.sh;
      let tx = S[0] + arm.ua + arm.fa, ty = S[1], tz = S[2];
      if (b && tor) { const gp = arm.grip, ca = Math.cos(A.K.steer), sa = Math.sin(A.K.steer), ly = gp[1] * ca - gp[2] * sa, lz = gp[1] * sa + gp[2] * ca, ct = Math.cos(b.t), stt = Math.sin(b.t);
        toDriver(tor, b.x + gp[0] * ct - ly * stt, b.y + gp[0] * stt + ly * ct, lz, _g); tx = _g[0]; ty = _g[1]; tz = _g[2]; }
      const hw = Pp[o + 3]; if (hw > 0.001) { tx += (Pp[o] - tx) * hw; ty += (Pp[o + 1] - ty) * hw; tz += (Pp[o + 2] - tz) * hw; }
      let vx = tx - S[0], vy = ty - S[1], vz = tz - S[2]; const dist = Math.hypot(vx, vy, vz) || 1e-6, reach = arm.ua + arm.fa, sF = clamp(dist / reach, 1, 1.35);
      const a1 = arm.ua * sF, a2 = arm.fa * sF, dd2 = clamp(dist, Math.abs(a1 - a2) + 0.01, (a1 + a2) * 0.999); vx /= dist; vy /= dist; vz /= dist;
      const x = (a1 * a1 - a2 * a2 + dd2 * dd2) / (2 * dd2), hh = Math.sqrt(Math.max(0, a1 * a1 - x * x));
      let px = -0.3, py = -0.55, pz = arm.side * 0.8; const pd = px * vx + py * vy + pz * vz; px -= vx * pd; py -= vy * pd; pz -= vz * pd; const pl = Math.hypot(px, py, pz);
      if (pl < 1e-4) { px = 0; py = -1; pz = 0; } else { px /= pl; py /= pl; pz /= pl; }
      _e[0] = S[0] + vx * x + px * hh; _e[1] = S[1] + vy * x + py * hh; _e[2] = S[2] + vz * x + pz * hh;
      aim(arm.up, _e[0] - S[0], _e[1] - S[1], _e[2] - S[2]); arm.up.scale.x = sF;
      _v[0] = S[0] + vx * dd2 - _e[0]; _v[1] = S[1] + vy * dd2 - _e[1]; _v[2] = S[2] + vz * dd2 - _e[2];
      arm.fore.position.set(_e[0], _e[1], _e[2]); aim(arm.fore, _v[0], _v[1], _v[2]); arm.fore.scale.x = sF;
      if (arm.hand) { arm.hand.position.x = arm.fa; arm.hand.scale.x = 1 / sF; } }
    if (rig.prop) { const on = Pp[15] > 0.5; rig.prop.visible = on; const s = on ? 1 : 0.001; rig.prop.scale.set(s, s, s); }
    if (rig.hat && rig.hat.userData.rest) { const r = rig.hat.userData.rest; rig.hat.rotation.z = r.rz + Pp[16]; rig.hat.position.y = r.y + Pp[17]; }
    if (rig.tie && rig.tie.userData.rest) rig.tie.rotation.x = rig.tie.userData.rest.rx + Pp[18];
    // face parts (each only if the racer has it)
    const F = A.F, fc = A.face;
    if (fc) {
      const BR = fc.brows || EMPTY; for (let gi = 0; gi < BR.length; gi++) { const g = BR[gi]; const r = g.userData.rest, u = g.userData, s = u.s || 1, up = s > 0 ? F[8] : 0; g.rotation.x = -s * ((u.tilt || 0) + F[0] - up); g.position.y = r.y + (u.r || 0.1) * (F[1] + up * 0.35); }
      const LI = fc.lids || EMPTY; for (let gi = 0; gi < LI.length; gi++) { const g = LI[gi]; const r = g.userData.rest, u = g.userData, cl = Math.min(1, Math.max(F[2] < 0 ? (u.k || 0.4) : F[2], A.blink > 0 ? 1 : 0));
        if (u.rot) g.rotation.z = cl <= 0.7 ? 0.95 - 1.3 * cl : 0.04 - (cl - 0.7) * 5.47; /* round 52: a cap that turns down over the eye (0.95 rad back = wide open, straight up = the top half covered, forward = shut) */
        else g.position.y = (u.r || 0.1) * (0.95 - cl * 0.9) + (r.y - (u.r || 0.1) * (0.95 - (u.k || 0.4) * 0.9)); }
      const lk = clamp(-Pp[4] * 0.5, -1, 1), dz = A.faceName === 'dizzy' ? 1 : 0, om = A.t * 9;
      const PU = fc.pupils || EMPTY; for (let gi = 0; gi < PU.length; gi++) { const g = PU[gi]; const r = g.userData.rest, u = g.userData, rr = u.r || 0.1, s = F[3]; g.scale.set(s, s, s); g.position.x = r.x + rr * 0.6 * (1 - s); /* round 52: a smaller pupil stays on the eye's surface */ g.position.y = r.y + rr * (F[4] + dz * 0.18 * Math.sin(om)); g.position.z = r.z + rr * (-0.22 * lk + dz * 0.18 * Math.cos(om)); }
      const m = fc.mouth; if (m && m.userData.rest) { m.scale.set(1, F[6], F[5]); m.rotation.x = m.userData.rest.rx + F[7]; }
      const jw = fc.jaw; if (jw && jw.userData.rest) { const u = jw.userData; jw.rotation.z = u.rest.rz - clamp((u.k0 || 0) + F[9] + Pp[19], 0, 1.15) * (u.open || 0.5); }   // round 52: the jaw opens
      const CO = fc.corners || EMPTY; for (let gi = 0; gi < CO.length; gi++) { const g = CO[gi], u = g.userData; if (!u.rest) continue; g.rotation.z = u.rest.rz - clamp(F[6], -1.2, 1.6) * 0.42 - (u.s || 1) * F[7] * 0.9; } } // mouth corners: up for a smile, down for a frown, one up for a smirk
    const ds = A.dst; for (let i = 0; i < A.dangles.length; i++) { const dg = A.dangles[i], r = dg.obj.userData.rest; if (!r) continue; if (dg.ax === 'y') dg.obj.rotation.y = r.ry + ds[i * 4]; else dg.obj.rotation.x = r.rx + ds[i * 4]; dg.obj.rotation.z = r.rz + (dg.sz || 1) * ds[i * 4 + 2]; }
    if (U.applyPuppet) U.applyPuppet(A);   // round 55: a puppet model copies the (hidden) built-in rig
  }
  return { create, event, react, celebrate, step, apply, compile, evalMove, fitOf, CAP, FACES, FACE_IDS, KINDS, NCH, T_HIT, T_FLAIL, T_CELEB, GAP_REACT, GAP_CELEB };
})();

// ---- rivals: bake the driver (torso, arms, hands, head, face, props) into one skinned mesh per material. Every group under the driver
// (including the driver) becomes a bone, each vertex follows its nearest group, so the same RACER_ANIM.apply moves a rival exactly like
// the player's unmerged racer. mats: { lit, flat } (vertex-coloured, skinning: true). Returns the meshes, or null (then nothing changed).
function skinDriver(root, THREE, mats, M4) {
  const U = root.userData || {}, d = U.driver; if (!d || !THREE.SkinnedMesh || !THREE.Skeleton) return null;
  const bones = [], idx = new Map(); d.traverse(o => { if (!o.isMesh && !o.geometry) { idx.set(o, bones.length); bones.push(o); } });
  if (!bones.length || bones.length > 48) return null;
  const pr = U.rig && U.rig.prop; if (pr) pr.scale.set(1, 1, 1);                         // props are baked at full size (shown by scale)
  M4 = M4 || ((o, base) => { const inv = new THREE.Matrix4().copy(base.matrixWorld).invert(); return new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld).elements; });
  root.updateMatrixWorld && root.updateMatrixWorld(true);
  const buckets = { lit: [], flat: [] }, dead = [];
  d.traverse(o => { if (!(o.isMesh || o.geometry) || o.isSkinnedMesh) return; let q = o.parent; while (q && !idx.has(q)) q = q.parent; if (!q) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, m = M4(o, d), P = g.attributes.position.array, N = g.attributes.normal ? g.attributes.normal.array : null, n = P.length / 3;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    const a0 = m[0], a1 = m[4], a2 = m[8], b0 = m[1], b1 = m[5], b2 = m[9], c0 = m[2], c1 = m[6], c2 = m[10], det = a0 * (b1 * c2 - b2 * c1) - a1 * (b0 * c2 - b2 * c0) + a2 * (b0 * c1 - b1 * c0) || 1;
    const nm = [(b1 * c2 - b2 * c1) / det, -(b0 * c2 - b2 * c0) / det, (b0 * c1 - b1 * c0) / det, -(a1 * c2 - a2 * c1) / det, (a0 * c2 - a2 * c0) / det, -(a0 * c1 - a1 * c0) / det, (a1 * b2 - a2 * b1) / det, -(a0 * b2 - a2 * b0) / det, (a0 * b1 - a1 * b0) / det]; // rows of (M^-1)^T
    for (let v = 0; v < n; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; // column-major (three's elements)
      pos[v * 3] = m[0] * x + m[4] * y + m[8] * z + m[12]; pos[v * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; pos[v * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      if (N) { const a = N[v * 3], b = N[v * 3 + 1], c = N[v * 3 + 2]; let nx = nm[0] * a + nm[1] * b + nm[2] * c, ny = nm[3] * a + nm[4] * b + nm[5] * c, nz = nm[6] * a + nm[7] * b + nm[8] * c; const l = Math.hypot(nx, ny, nz) || 1; nor[v * 3] = nx / l; nor[v * 3 + 1] = ny / l; nor[v * 3 + 2] = nz / l; } else nor[v * 3 + 1] = 1; }
    if (g !== o.geometry && g.dispose) g.dispose();
    buckets[o.material && (o.material.isMeshBasicMaterial || o.material.unlit) ? 'flat' : 'lit'].push({ pos, nor, c: o.material.color, b: idx.get(q) }); dead.push(o); });
  for (const o of dead) o.parent.remove(o);
  const out = [], skeleton = new THREE.Skeleton(bones);
  for (const kind of ['lit', 'flat']) { const L = buckets[kind]; if (!L.length) continue; let n = 0; for (const q of L) n += q.pos.length / 3;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), si = new Float32Array(n * 4), sw = new Float32Array(n * 4); let off = 0;
    for (const q of L) { const m = q.pos.length / 3; pos.set(q.pos, off * 3); nor.set(q.nor, off * 3); for (let v = 0; v < m; v++) { const j = off + v; col[j * 3] = q.c.r; col[j * 3 + 1] = q.c.g; col[j * 3 + 2] = q.c.b; si[j * 4] = q.b; sw[j * 4] = 1; } off += m; }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); bg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    bg.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); bg.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); bg.computeBoundingSphere(); if (bg.boundingSphere) bg.boundingSphere.radius += 0.7; // arms reach out in moves
    const sm = new THREE.SkinnedMesh(bg, mats[kind]); sm.name = 'driverSkin'; d.add(sm); out.push(sm); }
  root.updateMatrixWorld && root.updateMatrixWorld(true);
  for (const sm of out) sm.bind(skeleton, sm.matrixWorld);
  U.skin = { meshes: out, skeleton, bones: bones.length }; return out;
}
if (typeof module !== 'undefined') module.exports = { buildRacer, RACER_IDS, RACER_INFO, RACER_LINES, OLD_RACER_IDS, racerId, buildJawbreaker, swapModel, swapDriver, RACER_POSES, RACER_ANIM, skinDriver };
