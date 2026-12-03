// ---------------- item art (round 53): dinosaur models and HUD icons for the ten items and the prize eggs ----------------
// Original and cartoony (no gore, nothing gets hurt: puffs, stars, dust, shell bits). Each model is merged into ONE vertex-coloured
// geometry so a whole pool of them draws as one InstancedMesh (one draw call per item type, however many are out). Every shape is
// built here from plain triangle lists (spheres, cones, tubes, plates, domes), so it needs nothing from three.js but
// BufferGeometry, BufferAttribute and the materials. +x is forward, +y up, the same as the karts.
// Ids are round 50's (items.js): glove = Ptero-Punch, title = Meteor, supply = Nest Drop, nitro = Lava Nitro, donut = Tar Pit,
// cloak = Camo Scales, charge = Stampede, gong = Crest Call, tumble = Boulder; box = prize egg in its nest.
function buildItemArt(THREE, canvasTex) {
  const G = THREE, PI = Math.PI, TAU = PI * 2;
  // ---- triangle-list builders (each returns a flat array of positions; faces are wound to point away from a given centre)
  const face = (P, a, b, c, o) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-16) return; const d = nx * ((a[0] + b[0] + c[0]) / 3 - o[0]) + ny * ((a[1] + b[1] + c[1]) / 3 - o[1]) + nz * ((a[2] + b[2] + c[2]) / 3 - o[2]);
    if (d >= 0) P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); else P.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]); };
  const quad = (P, a, b, c, d, o) => { face(P, a, b, c, o); face(P, a, c, d, o); };
  const O0 = [0, 0, 0];
  function sph(ws, hs, t0, t1) { const P = [], pt = (j, i) => { const th = (t0 || 0) + ((t1 == null ? PI : t1) - (t0 || 0)) * j / hs, ph = TAU * i / ws; return [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; };
    for (let j = 0; j < hs; j++) for (let i = 0; i < ws; i++) quad(P, pt(j, i), pt(j + 1, i), pt(j + 1, i + 1), pt(j, i + 1), O0); return P; }   // unit sphere (or a band of it, polar angles t0..t1)
  function cyl(rt, rb, h, seg, open) { const P = [], T = [], B = []; for (let i = 0; i <= seg; i++) { const a = TAU * i / seg; T.push([Math.cos(a) * rt, h / 2, Math.sin(a) * rt]); B.push([Math.cos(a) * rb, -h / 2, Math.sin(a) * rb]); }
    for (let i = 0; i < seg; i++) { quad(P, T[i], B[i], B[i + 1], T[i + 1], O0); if (!open) { if (rt > 0) face(P, [0, h / 2, 0], T[i], T[i + 1], O0); if (rb > 0) face(P, [0, -h / 2, 0], B[i], B[i + 1], O0); } } return P; } // axis y; rt = 0 is a cone, tip up
  function box(w, h, d) { const P = [], x = w / 2, y = h / 2, z = d / 2, v = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]];
    for (const [a, b, c, e] of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]]) quad(P, v[a], v[b], v[c], v[e], O0); return P; }
  function ico(detail) { const t = (1 + Math.sqrt(5)) / 2, nrm = p => { const l = Math.hypot(p[0], p[1], p[2]); return [p[0] / l, p[1] / l, p[2] / l]; };
    let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(nrm);
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map(f => f.map(i => V[i]));
    for (let d = 0; d < (detail || 0); d++) { const N = []; for (const [a, b, c] of F) { const ab = nrm([a[0] + b[0], a[1] + b[1], a[2] + b[2]]), bc = nrm([b[0] + c[0], b[1] + c[1], b[2] + c[2]]), ca = nrm([c[0] + a[0], c[1] + a[1], c[2] + a[2]]); N.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); } F = N; }
    const P = []; for (const [a, b, c] of F) face(P, a, b, c, O0); return P; }                                                       // unit icosphere
  function torus(R, r, rs, ts) { const P = [], pt = (j, i) => { const a = TAU * j / rs, b = TAU * i / ts, q = R + r * Math.cos(b); return [q * Math.cos(a), r * Math.sin(b), q * Math.sin(a)]; };
    for (let j = 0; j < rs; j++) { const am = TAU * (j + 0.5) / rs, o = [R * Math.cos(am), 0, R * Math.sin(am)]; for (let i = 0; i < ts; i++) quad(P, pt(j, i), pt(j + 1, i), pt(j + 1, i + 1), pt(j, i + 1), o); } return P; } // lying flat (axis y)
  // a tube along a line of points, radius rf(u) for u = 0..1 (0 at an end closes it to a point)
  function tube(pts, rf, sides) { const P = [], n = pts.length, R = []; let up = [0, 1, 0];
    for (let k = 0; k < n; k++) { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      if (Math.abs(up[0] * tx + up[1] * ty + up[2] * tz) > 0.95) up = Math.abs(ty) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let nx = up[1] * tz - up[2] * ty, ny = up[2] * tx - up[0] * tz, nz = up[0] * ty - up[1] * tx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx; up = [bx, by, bz];
      const r = typeof rf === 'function' ? rf(k / (n - 1)) : rf, ring = []; for (let i = 0; i <= sides; i++) { const q = TAU * i / sides, c = Math.cos(q) * r, s = Math.sin(q) * r; ring.push([pts[k][0] + nx * c + bx * s, pts[k][1] + ny * c + by * s, pts[k][2] + nz * c + bz * s]); } R.push(ring); }
    for (let k = 0; k < n - 1; k++) { const o = [(pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2, (pts[k][2] + pts[k + 1][2]) / 2]; for (let i = 0; i < sides; i++) quad(P, R[k][i], R[k + 1][i], R[k + 1][i + 1], R[k][i + 1], o); }
    for (const [k, q] of [[0, 1], [n - 1, n - 2]]) for (let i = 0; i < sides; i++) face(P, pts[k], R[k][i], R[k][i + 1], pts[q]); return P; }
  // a thin plate between two lines of points A[i] and B[i] (thickness th along up): wings, leaves, flame tongues, shake lines
  function plate(A, B, th, up) { const P = [], u = up || [0, 1, 0], h = th / 2, off = (p, s) => [p[0] + u[0] * h * s, p[1] + u[1] * h * s, p[2] + u[2] * h * s];
    for (let i = 0; i < A.length - 1; i++) { const o = [(A[i][0] + B[i][0] + A[i + 1][0] + B[i + 1][0]) / 4, (A[i][1] + B[i][1] + A[i + 1][1] + B[i + 1][1]) / 4, (A[i][2] + B[i][2] + A[i + 1][2] + B[i + 1][2]) / 4];
      const a0 = off(A[i], 1), a1 = off(A[i + 1], 1), b0 = off(B[i], 1), b1 = off(B[i + 1], 1), c0 = off(A[i], -1), c1 = off(A[i + 1], -1), d0 = off(B[i], -1), d1 = off(B[i + 1], -1);
      quad(P, a0, a1, b1, b0, o); quad(P, c0, c1, d1, d0, o); quad(P, a0, a1, c1, c0, o); quad(P, b0, b1, d1, d0, o); if (i === 0) quad(P, a0, b0, d0, c0, o); if (i === A.length - 2) quad(P, a1, b1, d1, c1, o); } return P; }
  // a low dome over an outline r(angle): centre at height hTop, a ring at `inner` of the radius also at hTop, the rim at hEdge
  function dome(rf, n, hEdge, hTop, inner) { const P = [], o = [0, -50, 0], c = [0, hTop, 0], I = [], E = []; for (let i = 0; i <= n; i++) { const a = TAU * i / n, r = typeof rf === 'function' ? rf(a) : rf; I.push([Math.cos(a) * r * inner, hTop, Math.sin(a) * r * inner]); E.push([Math.cos(a) * r, hEdge, Math.sin(a) * r]); }
    for (let i = 0; i < n; i++) { face(P, c, I[i], I[i + 1], o); quad(P, I[i], E[i], E[i + 1], I[i + 1], o); } return P; }
  const flip = P => { for (let i = 0; i + 8 < P.length; i += 9) for (let q = 0; q < 3; q++) { const t = P[i + 3 + q]; P[i + 3 + q] = P[i + 6 + q]; P[i + 6 + q] = t; } return P; };   // the inside of a shell
  // ---- colours: hex numbers; mix and shade for gradients (vertex colours)
  const mix = (a, b, t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; const r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t, g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t, bl = (a & 255) + ((b & 255) - (a & 255)) * t; return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl); };
  const shade = (h, k) => mix(0x000000, h, k);
  const ramp = (cs, t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; const f = t * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(f)); return mix(cs[i], cs[i + 1], f - i); };
  const lump = (x, y, z) => Math.sin(x * 4.3 + 1.1) * Math.sin(y * 3.7 + 0.4) + Math.sin(z * 5.1 + 2.0) * Math.sin(x * 2.9 + y * 1.3);        // a fixed lumpy noise, about -2..2
  // ---- merge parts [positions, colour (hex or fn(x, y, z) -> hex on the placed vertex), position, rotation (XYZ), scale, { warp, flat }]
  // into one geometry. warp(x, y, z) -> [x, y, z] bends the part before it is placed; normals are worked out here (smooth across
  // faces under ~50 degrees apart, hard edges beyond; flat: every face its own normal).
  function merge(parts) { const P = [], Nn = [], C = [];
    for (const [src, c, p, r, s, opt] of parts) { const L = Math.floor(+src.length / 9) * 9, q = new Float32Array(L), sc = s || [1, 1, 1], ps = p || O0, rt = r || O0, warp = opt && opt.warp;
      const cx = Math.cos(rt[0]), sx = Math.sin(rt[0]), cy = Math.cos(rt[1]), sy = Math.sin(rt[1]), cz = Math.cos(rt[2]), sz = Math.sin(rt[2]);
      for (let i = 0; i < L; i += 3) { let x = +src[i], y = +src[i + 1], z = +src[i + 2]; if (warp) { const w = warp(x, y, z); x = w[0]; y = w[1]; z = w[2]; } x *= sc[0]; y *= sc[1]; z *= sc[2];
        const x1 = x * cz - y * sz, y1 = x * sz + y * cz, x2 = x1 * cy + z * sy, z2 = -x1 * sy + z * cy, y3 = y1 * cx - z2 * sx, z3 = y1 * sx + z2 * cx; q[i] = x2 + ps[0]; q[i + 1] = y3 + ps[1]; q[i + 2] = z3 + ps[2]; }
      // normals: per face, then smoothed over the faces that share a point and lie within the crease angle
      const nt = L / 9, FN = new Float32Array(nt * 3), at = new Map(), keys = new Array(nt * 3);
      for (let t = 0; t < nt; t++) { const a = t * 9, ux = q[a + 3] - q[a], uy = q[a + 4] - q[a + 1], uz = q[a + 5] - q[a + 2], vx = q[a + 6] - q[a], vy = q[a + 7] - q[a + 1], vz = q[a + 8] - q[a + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
        FN[t * 3] = nx / l; FN[t * 3 + 1] = ny / l; FN[t * 3 + 2] = nz / l;
        for (let v = 0; v < 3; v++) { const i = a + v * 3, k = Math.round(q[i] * 4000) + ',' + Math.round(q[i + 1] * 4000) + ',' + Math.round(q[i + 2] * 4000); keys[t * 3 + v] = k; let e = at.get(k); if (!e) at.set(k, e = []); e.push(t); } }
      for (let t = 0; t < nt; t++) for (let v = 0; v < 3; v++) { const i = t * 9 + v * 3, fx = FN[t * 3], fy = FN[t * 3 + 1], fz = FN[t * 3 + 2]; let nx = fx, ny = fy, nz = fz;
        if (!(opt && opt.flat)) { nx = ny = nz = 0; for (const o of at.get(keys[t * 3 + v])) { const gx = FN[o * 3], gy = FN[o * 3 + 1], gz = FN[o * 3 + 2]; if (gx * fx + gy * fy + gz * fz > 0.64) { nx += gx; ny += gy; nz += gz; } } const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; }
        P.push(q[i], q[i + 1], q[i + 2]); Nn.push(nx, ny, nz); const h = typeof c === 'function' ? c(q[i], q[i + 1], q[i + 2]) : c; C.push(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255); } }
    const out = new G.BufferGeometry(); out.setAttribute('position', new G.BufferAttribute(new Float32Array(P), 3)); out.setAttribute('normal', new G.BufferAttribute(new Float32Array(Nn), 3)); out.setAttribute('color', new G.BufferAttribute(new Float32Array(C), 3));
    out.computeBoundingSphere(); return out; }
  // turn a disc or cone that points along +y so it points along n (unit): Euler XYZ angles
  const aim = n => [Math.atan2(n[2], n[1]), 0, -Math.asin(Math.max(-1, Math.min(1, n[0])))];

  const RED = 0xe0262f, GOLD = 0xffc21f, WHITE = 0xf4f2ee, CREAM = 0xf6e7c0, BONE = 0xf2e6c8, TEAL = 0x22b6ae, TEALD = 0x148a88, BEAK = 0xffa726, INK = 0x1b1030;
  // ---- a speckled dinosaur egg: gold shell, red and amber speckles standing a little proud of it (never white with green spots)
  const eggW = (x, y, z) => { const k = 1 - 0.2 * y; return [x * k, y * 1.36 + (y < 0 ? 0.04 * y * y : 0), z * k]; };                // narrower at the top
  function eggParts(cx, cy, cz, r, seed) { const parts = [[sph(14, 9), (x, y) => ramp([0xe2900c, 0xffb81a, 0xffc93c, 0xffe48a], (y - (cy - r * 1.36)) / (r * 2.72)), [cx, cy, cz], null, [r, r, r], { warp: eggW }]];
    let s = seed || 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 13; i++) { const yy = -0.78 + 1.55 * ((i + 0.5) / 13) + (rnd() - 0.5) * 0.08, ph = i * 2.399963 + rnd() * 0.5, rr = Math.sqrt(Math.max(0, 1 - yy * yy)), u = [rr * Math.cos(ph), yy, rr * Math.sin(ph)], w = eggW(u[0], u[1], u[2]);
      const k = 1 - 0.2 * yy, nl = Math.hypot(u[0] / k, u[1] / 1.36, u[2] / k), n = [u[0] / k / nl, u[1] / 1.36 / nl, u[2] / k / nl], d = r * (0.15 + rnd() * 0.12) * (i % 4 === 3 ? 0.55 : 1), ph0 = rnd() * 6;
      parts.push([dome(a => 1 + 0.22 * Math.sin(a * 3 + ph0) + 0.1 * Math.sin(a * 5 + ph0 * 2), 7, -0.14, 0.12, 0.62), i % 4 === 3 ? 0xc2600a : i % 5 === 1 ? 0xc01a24 : RED, [cx + w[0] * r, cy + w[1] * r, cz + w[2] * r], aim(n), [d, d, d]]); }
    return parts; }
  // ---- prize egg: a big gold-and-red speckled egg sitting in a small twig nest (stands on the road; the game rocks it gently)
  const nestParts = [[torus(0.74, 0.2, 14, 6), (x, y, z) => mix(0x6e4420, 0x9a6a30, 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 9 + y * 14)), [0, 0.19, 0], null, [1, 0.95, 1], { warp: (x, y, z) => { const k = 1 + 0.05 * Math.sin(Math.atan2(z, x) * 5); return [x * k, y * (1 + 0.14 * Math.sin(Math.atan2(z, x) * 7 + 1)), z * k]; } }],
    [dome(0.72, 12, 0.02, 0.1, 0.7), 0x4a2e14, [0, 0.12, 0]]];
  { let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, TW = [0x8a5a2a, 0xb98a48, 0x6e4420, 0xa87838, 0xcfa35c];
    for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + rnd() * 0.3, R = 0.7 + rnd() * 0.16, len = 0.7 + rnd() * 0.5, h = 0.14 + rnd() * 0.24;
      nestParts.push([cyl(0.024, 0.036, len, 4, true), TW[i % TW.length], [Math.cos(a) * R, h, Math.sin(a) * R], [(rnd() - 0.5) * 0.5, PI / 2 - a + (rnd() - 0.5) * 0.8, PI / 2 + (rnd() - 0.5) * 0.45]]); }
    for (let i = 0; i < 2; i++) { const a = 0.9 + i * 2.9, R = 0.88; nestParts.push([plate([[0, 0, 0], [0.12, 0, 0.09], [0.26, 0, 0.07], [0.36, 0, 0]], [[0, 0, 0], [0.12, 0, -0.09], [0.26, 0, -0.07], [0.36, 0, 0]], 0.02), i % 2 ? 0x5fae3a : 0x3f8f34, [Math.cos(a) * R, 0.3, Math.sin(a) * R], [0.3, -a, 0.35]]); } }
  const eggGeo = merge([...nestParts, ...eggParts(0, 0.9, 0, 0.5, 7)]);
  // ---- Ptero-Punch, the body: a small cartoon pterodactyl with a long head crest, a pointed beak and two big red boxing gloves held
  // out in front (it bops, then flies off). The wings are a separate type (one wing, drawn twice and flapped by the game).
  const glove = (sd) => [[sph(10, 7), RED, [0.84, -0.08, 0.36 * sd], null, [0.27, 0.23, 0.24]], [sph(8, 5), RED, [0.93, 0.05, 0.36 * sd], null, [0.18, 0.16, 0.19]], [sph(7, 5), RED, [0.82, -0.06, 0.15 * sd], null, [0.14, 0.1, 0.1]],
    [cyl(0.145, 0.16, 0.16, 10), WHITE, [0.56, -0.08, 0.35 * sd], [0, 0, PI / 2]], [cyl(0.168, 0.168, 0.05, 10), GOLD, [0.65, -0.08, 0.355 * sd], [0, 0, PI / 2]],
    [tube([[0.14, 0.0, 0.17 * sd], [0.34, -0.06, 0.3 * sd], [0.52, -0.08, 0.35 * sd]], 0.06, 6), TEAL]];
  const pteroGeo = merge([
    [sph(12, 8), (x, y) => y < -0.07 ? CREAM : TEAL, [-0.02, 0, 0], null, [0.42, 0.25, 0.25]],                                          // torso, cream belly
    [tube([[0.24, 0.06, 0], [0.36, 0.14, 0], [0.46, 0.2, 0]], 0.1, 7), TEAL],                                                           // neck
    [sph(11, 8), TEAL, [0.52, 0.24, 0], null, [0.24, 0.19, 0.18]],                                                                      // head
    [cyl(0, 0.105, 0.44, 8), (x) => mix(BEAK, 0xff7a1a, (x - 0.66) / 0.4), [0.86, 0.2, 0], [0, 0, -PI / 2], [1, 1, 0.8]],                 // long pointed beak
    [plate([[0.5, 0.38, 0], [0.24, 0.52, 0], [-0.08, 0.62, 0]], [[0.36, 0.3, 0], [0.16, 0.36, 0], [-0.08, 0.62, 0]], 0.07, [0, 0, 1]), (x) => mix(0xff5a1e, 0xffb02e, (x + 0.08) / 0.6)], // the crest, sweeping back
    [sph(8, 6), WHITE, [0.6, 0.3, 0.13], null, [0.07, 0.075, 0.05]], [sph(8, 6), WHITE, [0.6, 0.3, -0.13], null, [0.07, 0.075, 0.05]],
    [sph(6, 4), INK, [0.635, 0.3, 0.165], null, [0.035, 0.04, 0.025]], [sph(6, 4), INK, [0.635, 0.3, -0.165], null, [0.035, 0.04, 0.025]],
    [box(0.13, 0.03, 0.035), TEALD, [0.6, 0.385, 0.13], [0.2, 0.25, -0.45]], [box(0.13, 0.03, 0.035), TEALD, [0.6, 0.385, -0.13], [-0.2, -0.25, -0.45]],   // determined brows
    ...glove(1), ...glove(-1),
    [cyl(0, 0.06, 0.34, 6), TEAL, [-0.56, 0.0, 0], [0, 0, PI / 2 - 0.15]],                                                              // little tail
    [tube([[-0.3, -0.14, 0.1], [-0.52, -0.2, 0.12], [-0.66, -0.2, 0.13]], u => 0.05 - 0.02 * u, 5), BEAK], [tube([[-0.3, -0.14, -0.1], [-0.52, -0.2, -0.12], [-0.66, -0.2, -0.13]], u => 0.05 - 0.02 * u, 5), BEAK], // feet trailing
    [sph(6, 4), BEAK, [-0.7, -0.2, 0.13], null, [0.07, 0.035, 0.06]], [sph(6, 4), BEAK, [-0.7, -0.2, -0.13], null, [0.07, 0.035, 0.06]],
  ]);
  // one wing (the left one, out along +z from the shoulder at the origin); the same above and below, so the right wing is this one
  // turned half a turn about the body's long axis. A teal arm along the leading edge, a cream-and-amber membrane with three scallops.
  const WL = [[0.16, 0], [0.3, 0.3], [0.42, 0.58], [0.34, 0.9], [0.14, 1.22], [-0.12, 1.5]], WM = [[0.06, 0], [0.19, 0.3], [0.3, 0.58], [0.22, 0.9], [0.05, 1.2], [-0.12, 1.5]],
    WT = [[-0.42, 0], [-0.3, 0.3], [-0.5, 0.56], [-0.3, 0.86], [-0.42, 1.14], [-0.12, 1.5]], w3 = a => a.map(p => [p[0], 0, p[1]]);
  const wingGeo = merge([[plate(w3(WL), w3(WM), 0.06), TEAL], [plate(w3(WM), w3(WT), 0.028), (x, y, z) => mix(0xffe9a8, 0xffa63a, (-x - 0.02) / 0.42 + 0.12 * Math.sin(z * 9))],
    [tube([[0.24, 0, 0.58], [0.0, 0, 0.66], [-0.4, 0, 0.6]], u => 0.02 - 0.012 * u, 4), TEALD], [tube([[0.2, 0, 0.9], [0.0, 0, 0.95], [-0.24, 0, 0.9]], u => 0.02 - 0.012 * u, 4), TEALD]]);
  // ---- Meteor: a glowing lumpy rock, hot at the nose, with a cartoon flame tail streaming behind (drawn unlit so it glows)
  const rockW = k => (x, y, z) => { const n = 1 + k * lump(x, y, z); return [x * n, y * n, z * n]; };
  const meteorParts = [[ico(2), (x, y, z) => { const hot = (x - 0.25) / 0.75, crack = lump(x * 1.7, y * 1.7, z * 1.7), base = crack > 0.75 ? 0xffb02e : crack < -0.9 ? 0x3a1816 : mix(0x7a3428, 0x54241e, 0.5 + 0.5 * Math.sin(x * 7 + z * 5));
      return shade(mix(mix(base, 0xff8a1e, hot * 0.9), 0xffe36a, (x - 0.72) / 0.3), 0.7 + 0.3 * (y + 1) / 2 + 0.25 * Math.max(0, hot)); }, null, null, [1, 0.94, 0.97], { warp: rockW(0.07) }]];
  const FL = [0xffe36a, 0xffb02e, 0xff7a1a, 0xf04a1a, 0xd8201e];
  [[3.9, 0.7, 0, 0, 0], [2.6, 0.5, 0.5, 0.3, 0.2], [3.1, 0.52, -0.46, 0.36, -0.2], [2.3, 0.48, 0.05, -0.58, 0.03], [2.8, 0.48, -0.36, -0.42, -0.17], [2.0, 0.42, 0.5, -0.34, 0.22], [1.8, 0.4, -0.02, 0.66, 0.0], [1.5, 0.36, -0.6, 0.0, -0.28], [1.4, 0.34, 0.62, 0.04, 0.3]].forEach(([len, r, oy, oz, sp], i) =>
    meteorParts.push([cyl(0, r, len, 9), (x) => ramp(FL, Math.pow(Math.max(0, (-x - 0.6) / (len * 0.8)), 0.6)), [-0.15 - len / 2, oy, oz], [0, sp * 0.6, PI / 2 + sp], [1, 1, 1], { warp: (x, y, z) => { const b = 0.1 * Math.sin((y / len + 0.5) * 7 + i); return [x + b * (0.5 + y / len), y, z + b * 0.6 * (0.5 + y / len)]; } }]));
  const meteorGeo = merge(meteorParts);
  // ---- Tar Pit: a glossy black puddle with slow bubbles and a small bone sticking out
  const tarR = a => 1.08 * (1 + 0.13 * Math.sin(a * 3 + 0.6) + 0.07 * Math.sin(a * 5 + 1.7) + 0.04 * Math.sin(a * 8));
  const bone = (x, y, z, len, r, rot) => { const cz = Math.cos(rot[2]), sz = Math.sin(rot[2]), cx = Math.cos(rot[0]), sx = Math.sin(rot[0]), dx = -sz, dy = cz * cx, dz = cz * sx, ex = x + dx * len / 2, ey = y + dy * len / 2, ez = z + dz * len / 2, k = r * 1.9, px = cz, py = sz * cx, pz = sz * sx; // a cartoon bone: a shaft and two knobs at the top end
    return [[cyl(r * 0.85, r, len, 7), BONE, [x, y, z], rot], [sph(7, 5), BONE, [ex + px * r * 1.1, ey + py * r * 1.1, ez + pz * r * 1.1], null, [k, k, k]], [sph(7, 5), BONE, [ex - px * r * 1.1, ey - py * r * 1.1, ez - pz * r * 1.1], null, [k, k, k]]]; };
  // a raised violet rim round a glossy black mound (it has to read from the chase camera on any road), three bubbles, two bones
  const tarGeo = merge([[dome(a => tarR(a) * 1.14, 18, 0.01, 0.1, 0.9), (x, y, z) => mix(0x7a56d0, 0xb89cff, 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 6))],
    [dome(tarR, 18, 0.07, 0.3, 0.55), (x, y, z) => mix(0x0c0816, 0x2e2148, y / 0.3 * (0.4 + 0.6 * (x * 0.5 - z * 0.4 + 0.5)))],
    [plate([[-0.56, 0.3, -0.12], [-0.4, 0.31, -0.34], [-0.14, 0.31, -0.46], [0.14, 0.3, -0.44]], [[-0.5, 0.31, -0.1], [-0.36, 0.32, -0.26], [-0.14, 0.32, -0.36], [0.14, 0.31, -0.37]], 0.014), 0xd6ccff],                    // the gloss highlight
    [sph(9, 5, 0, PI / 2), 0x1a1228, [0.5, 0.2, 0.38], null, [0.3, 0.34, 0.3]], [sph(6, 3, 0, PI / 2), 0xe6dfff, [0.42, 0.46, 0.3], null, [0.09, 0.05, 0.08]],
    [sph(8, 4, 0, PI / 2), 0x1a1228, [-0.5, 0.2, 0.46], null, [0.19, 0.22, 0.19]], [sph(6, 3, 0, PI / 2), 0xe6dfff, [-0.55, 0.37, 0.41], null, [0.055, 0.03, 0.05]], [sph(8, 4, 0, PI / 2), 0x1a1228, [0.74, 0.16, -0.2], null, [0.14, 0.15, 0.14]],
    ...bone(-0.14, 0.72, -0.05, 1.3, 0.085, [0.16, 0, -0.42]), ...bone(-0.62, 0.42, -0.42, 0.7, 0.06, [-0.5, 0, 0.6])]);
  // ---- the Tar Pit held behind the kart as a shield: a small tar barrel, tar over the top and down the sides, a bone poking out
  const barrelGeo = merge([[sph(12, 6, 0.85, PI - 0.85), (x, y, z) => (Math.floor((Math.atan2(z, x) + PI) / (TAU / 12) + 0.5) % 2 ? 0xa06a32 : 0x86562a), [0, 0.4, 0], null, [0.36, 0.545, 0.36]], [cyl(0.272, 0.272, 0.03, 12), 0x5a3a1c, [0, 0.055, 0]],
    [cyl(0.343, 0.343, 0.07, 12, true), 0x34343e, [0, 0.19, 0]], [cyl(0.343, 0.343, 0.07, 12, true), 0x34343e, [0, 0.61, 0]],
    [sph(12, 4, 0, PI / 2), 0x120c1c, [0, 0.74, 0], null, [0.33, 0.14, 0.33]], [sph(6, 3, 0, PI / 2), 0xd9d0ff, [-0.1, 0.86, 0.1], null, [0.06, 0.02, 0.05]],
    [sph(7, 6), 0x120c1c, [0.3, 0.6, 0.12], null, [0.07, 0.2, 0.09]], [sph(7, 6), 0x120c1c, [-0.2, 0.56, 0.27], null, [0.08, 0.26, 0.07]], [sph(7, 6), 0x120c1c, [-0.14, 0.62, -0.3], null, [0.08, 0.17, 0.07]], [sph(7, 6), 0x120c1c, [0.2, 0.5, -0.27], null, [0.06, 0.3, 0.07]],
    [cyl(0.04, 0.045, 0.4, 6), BONE, [0.08, 0.95, -0.04], [0.15, 0, -0.4]], [sph(6, 4), BONE, [0.19, 1.13, -0.0], null, [0.065, 0.065, 0.065]], [sph(6, 4), BONE, [0.13, 1.15, -0.1], null, [0.065, 0.065, 0.065]]]);
  // ---- Boulder: a round rolling stone with a fossil ammonite spiral on each side
  const spiral = (sd) => { const pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30, a = u * TAU * 2.75, rho = 0.07 + 0.66 * u, r = 0.742; pts.push([Math.sin(rho) * Math.cos(a) * r, Math.sin(rho) * Math.sin(a) * r * sd, Math.cos(rho) * r * sd]); } return pts; };
  const boulderGeo = merge([[ico(2), (x, y, z) => { const n = lump(x * 1.6, y * 1.6, z * 1.6); return n > 0.8 ? 0xcfcac2 : n < -0.8 ? 0x86817a : mix(0xb4afa8, 0xa29d96, 0.5 + 0.5 * Math.sin(x * 6 + y * 4)); }, null, null, [0.74, 0.74, 0.74], { warp: rockW(0.05), flat: true }],
    [tube(spiral(1), u => 0.02 + 0.045 * u, 4), (x, y, z) => mix(BONE, 0xd9c79a, 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 14))], [tube(spiral(-1), u => 0.02 + 0.045 * u, 4), (x, y, z) => mix(BONE, 0xd9c79a, 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 14))],
    [sph(7, 4), 0x77726b, [0.3, 0.64, 0.1], null, [0.13, 0.06, 0.11]], [sph(7, 4), 0x77726b, [-0.6, -0.3, 0.2], null, [0.07, 0.12, 0.12]], [sph(7, 4), 0x77726b, [0.25, -0.64, -0.2], null, [0.14, 0.07, 0.1]], [sph(7, 4), 0x77726b, [-0.3, 0.5, -0.4], null, [0.1, 0.08, 0.09]]]);
  // ---- Nest Drop: a giant speckled egg under a little leaf-green and cream parachute (it cracks open over the kart)
  const chute = [[sph(12, 5, 0, PI * 0.5), (x, y, z) => (Math.floor((Math.atan2(z, x) + PI) / (TAU / 8)) % 2 ? 0x57b84a : 0xfff4e0), [0, 2.55, 0], null, [1.15, 0.62, 1.15]], [flip(sph(12, 5, 0, PI * 0.5)), (x, y, z) => (Math.floor((Math.atan2(z, x) + PI) / (TAU / 8)) % 2 ? 0x3f8f3a : 0xd9cdb4), [0, 2.55, 0], null, [1.13, 0.6, 1.13]], [torus(1.15, 0.035, 16, 4), 0x2f7f36, [0, 2.55, 0]],
    [torus(0.6, 0.045, 14, 5), 0x7a5a30, [0, 0.95, 0]]];
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; chute.push([tube([[Math.cos(a) * 0.6, 0.98, Math.sin(a) * 0.6], [Math.cos(a) * 1.12, 2.55, Math.sin(a) * 1.12]], 0.02, 4), 0xe8e0c8]); }
  const nestDropGeo = merge([...eggParts(0, 0.9, 0, 0.6, 23), ...chute]);
  // ---- Lava Nitro: a carved stone canister of bubbling orange lava (the empty one is tossed back)
  const canGeo = merge([[cyl(0.2, 0.23, 0.62, 8), (x, y, z) => mix(0x8f8a84, 0xa8a39c, 0.5 + 0.5 * Math.sin(y * 20 + x * 9)), null, null, null, { flat: true }], [cyl(0.24, 0.24, 0.07, 8, true), 0x6a655f, [0, -0.14, 0], null, null, { flat: true }], [cyl(0.235, 0.235, 0.07, 8, true), 0x6a655f, [0, 0.27, 0], null, null, { flat: true }],
    [dome(0.17, 8, 0.0, 0.04, 0.7), 0xff7a1a, [0, 0.31, 0]], [sph(6, 3, 0, PI / 2), 0xffd23a, [0.05, 0.33, 0.03], null, [0.07, 0.07, 0.07]], [sph(6, 3, 0, PI / 2), 0xffb02e, [-0.07, 0.33, -0.05], null, [0.05, 0.05, 0.05]],
    [sph(6, 6), 0xff5a1a, [0.185, 0.2, 0.06], null, [0.035, 0.13, 0.05]], [sph(6, 6), 0xff7a1a, [-0.11, 0.24, 0.16], null, [0.035, 0.08, 0.045]], [sph(6, 6), 0xff7a1a, [-0.06, 0.22, -0.185], null, [0.04, 0.1, 0.035]],
    [box(0.02, 0.2, 0.05), 0xff8a1e, [0.215, -0.02, -0.03], [0, 0, 0.05]], [box(0.02, 0.05, 0.14), 0xff8a1e, [0.218, 0.05, -0.03]]]);
  // ---- glows (additive, no shadows): the sound / shock / target ring, the Stampede skull, and (lit) the Camo Scales leaf
  const ringGeo = merge([[torus(1, 0.09, 40, 6), 0xffffff]]);
  // Stampede: a glowing horned skull battering ram over the kart's nose (wider than the kart, so the horns show from the chase
  // camera), swept-back streaks along the sides, zigzag ground-shake lines on the road
  const horn = (sd) => { const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([1.1 + 1.3 * u, 0.5 + 1.5 * u * u, sd * (0.8 + 1.0 * Math.sin(u * PI * 0.6))]); } return pts; };
  const zig = (x0, z0, dx, dz, n, amp) => { const A = [], B = []; for (let i = 0; i <= n; i++) { const u = i / n, o = (i % 2 ? amp : -amp) * (1 - u * 0.5), px = -dz, pz = dx, l = Math.hypot(px, pz) || 1, w = 0.07 * (1 - u * 0.7), x = x0 + dx * u + px / l * o, z = z0 + dz * u + pz / l * o; A.push([x + px / l * w, -0.72, z + pz / l * w]); B.push([x - px / l * w, -0.72, z - pz / l * w]); } return [A, B]; };
  const skullParts = [[sph(18, 12), (x, y, z) => (Math.hypot((x - 1.86) * 0.8, y - 0.42, Math.abs(z) - 0.5) < 0.24 ? 0x1c0a00 : mix(0xffb44a, 0xff7a1a, (0.9 - y) / 1.4)), [1.35, 0.25, 0], null, [0.75, 0.62, 1.02]],   // the cranium; eye sockets dark (little glow)
    [sph(10, 6), (x, y, z) => (Math.hypot(x - 2.42, y - 0.02, Math.abs(z) - 0.2) < 0.11 ? 0x1c0a00 : 0xffa030), [1.95, -0.05, 0], null, [0.6, 0.38, 0.6]], [cyl(0, 0.15, 0.5, 6), 0xffe6b0, [2.35, 0.42, 0], [0, 0, -0.5]],            // snout with nostrils, nose horn
    [tube(horn(1), u => 0.26 * (1 - u * 0.92), 7), (x) => mix(0xffe6b0, 0xffffff, (x - 1.3) / 1.2)], [tube(horn(-1), u => 0.26 * (1 - u * 0.92), 7), (x) => mix(0xffe6b0, 0xffffff, (x - 1.3) / 1.2)]];
  for (const sd of [1, -1]) { for (const [y0, len] of [[0.35, 2.6], [-0.05, 3.2], [-0.42, 2.4]]) skullParts.push([plate([[1.2, y0 + 0.06, sd * 1.12], [0.2, y0 + 0.05, sd * 1.2], [1.2 - len, y0 + 0.01, sd * 1.14]], [[1.2, y0 - 0.06, sd * 1.12], [0.2, y0 - 0.05, sd * 1.2], [1.2 - len, y0 - 0.01, sd * 1.14]], 0.03, [0, 0, 1]), (x) => mix(0x3a1400, 0xff8a2a, (x + 1.6) / 2.8)]);
    for (const [x0, dx, dz] of [[1.3, 0.9, 1.5], [0.2, 0.1, 1.9], [-0.9, -0.8, 1.5]]) { const [A, B] = zig(x0, sd * 1.0, dx, sd * dz, 5, 0.16); skullParts.push([plate(A, B, 0.03), 0xffc870]); } }
  const skullGeo = merge(skullParts);
  // Camo Scales: one fern-green leaf (a few swirl round a camouflaged kart)
  const LA = [], LB = []; for (let i = 0; i <= 6; i++) { const u = i / 6, w = 0.15 * Math.sin(u * PI) * (1 - 0.3 * u) + 0.004; LA.push([u * 0.56 - 0.28, 0.05 * Math.sin(u * PI), w]); LB.push([u * 0.56 - 0.28, 0.05 * Math.sin(u * PI), -w]); }
  const leafGeo = merge([[plate(LA, LB, 0.022), (x, y, z) => (Math.abs(z) < 0.022 ? 0xcfe86a : mix(0x2f8f3a, 0x7fcf4a, 0.5 + 0.5 * Math.sin(x * 34 + Math.abs(z) * 30)))], [cyl(0.012, 0.016, 0.14, 4), 0x8a6a2a, [-0.34, 0, 0], [0, 0, PI / 2]]]);

  const add = (op) => new G.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: op, blending: G.AdditiveBlending, depthWrite: false });
  // the ring pool: each instance's colour is its hue, and how bright that colour is set is how solid it is drawn (rings fade out by
  // alpha; an additive ring washed out to nothing on a light road)
  const ringMat = new G.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false });
  ringMat.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_COLOR\n{ float m = max(vColor.r, max(vColor.g, vColor.b)); diffuseColor.rgb = vColor.rgb / max(m, 0.001); diffuseColor.a = opacity * min(1.0, m); }\n#endif'); };
  const lit = new G.MeshLambertMaterial({ vertexColors: true }), glow = new G.MeshBasicMaterial({ vertexColors: true }), eggMat = new G.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1a06 }),
    litC = new G.MeshLambertMaterial({ vertexColors: true }); // for the pools with a colour per instance (the pterodactyl): r128 keeps one program per material, so they cannot share `lit`
  return { merge, kit: { sph, cyl, box, ico, torus, tube, plate, dome, mix, ramp },
    box: { geo: eggGeo, mat: eggMat }, glove: { geo: pteroGeo, mat: litC }, wing: { geo: wingGeo, mat: litC }, title: { geo: meteorGeo, mat: glow }, donut: { geo: tarGeo, mat: lit }, barrel: { geo: barrelGeo, mat: lit },
    tumble: { geo: boulderGeo, mat: lit }, crate: { geo: nestDropGeo, mat: lit }, can: { geo: canGeo, mat: lit }, ring: { geo: ringGeo, mat: ringMat }, aura: { geo: skullGeo, mat: add(0.5) }, leaf: { geo: leafGeo, mat: lit } };
}
// the leafy green-and-fern camouflage of Camo Scales: patches of three greens with pale fern flecks, fixed to the racer's body
// (worked out from the model's own coordinates in the shader, so it needs no texture and no UVs). Used on the see-through copies
// of the racer materials while the item runs.
function camoMaterial(m) {
  m.onBeforeCompile = function (sh) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCamoP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCamoP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCamoP;').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 q = vCamoP * 4.6; float n = sin(q.x * 1.3 + sin(q.z * 1.7 + q.y)) + sin(q.y * 1.9 + sin(q.x * 1.1 + 2.0)) + sin(q.z * 1.5 + sin(q.y * 1.3 + 4.0));\n vec3 c = n > 0.85 ? vec3(0.66, 0.84, 0.30) : n > -0.35 ? vec3(0.22, 0.56, 0.22) : vec3(0.07, 0.30, 0.15);\n float f = sin(q.x * 4.0 + q.y * 6.0) * sin(q.z * 5.0 - q.y * 3.0); if (f > 0.72) c = vec3(0.86, 0.94, 0.50);\n diffuseColor.rgb = mix(diffuseColor.rgb, c, 0.85); }'); };
  return m; }

// ---- HUD icons (2D canvas, drawn once per item into a cache by the game): g = 2D context, S = size in pixels
function drawItemIcon(g, id, S) {
  const PI = Math.PI; g.save(); g.clearRect(0, 0, S, S); g.scale(S / 100, S / 100); g.lineJoin = 'round'; g.lineCap = 'round';
  const INK = '#1b1030', ol = (w) => { g.lineWidth = w || 4; g.strokeStyle = INK; g.stroke(); };
  const rr = (x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  const fo = (c, w) => { g.fillStyle = c; g.fill(); ol(w); }, dot = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); };
  const blob = (x, y, r, k, ph, n) => { g.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * PI * 2, q = r * (1 + k * Math.sin(a * (n || 3) + ph)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
  const egg = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(17, -30, 24, -2, 24, 8); g.bezierCurveTo(24, 24, 12, 31, 0, 31); g.bezierCurveTo(-12, 31, -24, 24, -24, 8); g.bezierCurveTo(-24, -2, -17, -30, 0, -30); g.closePath();
    const gr = g.createLinearGradient(0, -30, 0, 31); gr.addColorStop(0, '#ffe48a'); gr.addColorStop(0.55, '#ffc21f'); gr.addColorStop(1, '#e2900c'); fo(gr, 3.5 / s);
    for (const [sx, sy, r, c] of [[-9, -12, 5.5, '#e0262f'], [9, -2, 6.5, '#e0262f'], [-12, 9, 6, '#e0262f'], [4, 18, 5, '#e0262f'], [3, -20, 3.2, '#b85c08'], [14, 14, 3.2, '#b85c08'], [-2, 3, 3, '#b85c08']]) { blob(sx, sy, r, 0.18, sx, 3); g.fillStyle = c; g.fill(); }
    g.beginPath(); g.ellipse(-9, -17, 4, 7, 0.5, 0, 7); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill(); g.restore(); };
  if (id === 'glove') { // Ptero-Punch: a teal pterodactyl, wings up, a big red boxing glove out in front
    g.translate(50, 50); g.scale(1.12, 1.12); g.translate(-49, -47);
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(44, 46); g.quadraticCurveTo(44 + sd * 16, 8, 44 + sd * 42, 10); g.quadraticCurveTo(44 + sd * 36, 22, 44 + sd * 38, 32); g.quadraticCurveTo(44 + sd * 28, 30, 44 + sd * 25, 42); g.quadraticCurveTo(44 + sd * 16, 40, 44 + sd * 8, 52); g.closePath(); fo(sd < 0 ? '#ffd27a' : '#ffe9a8', 3.2); }
    g.beginPath(); g.ellipse(42, 54, 15, 11, -0.2, 0, 7); fo('#22b6ae', 3.2);                                                    // body
    g.beginPath(); g.moveTo(30, 32); g.lineTo(8, 22); g.lineTo(26, 42); g.closePath(); fo('#ff7a1a', 3);                          // crest sweeping back
    g.beginPath(); g.moveTo(40, 30); g.lineTo(66, 40); g.lineTo(40, 46); g.closePath(); fo('#ffa726', 3);                         // beak
    g.beginPath(); g.arc(34, 37, 10.5, 0, 7); fo('#22b6ae', 3.2); dot(37, 35, 3.6, '#fff'); dot(38.2, 35.4, 1.8, INK);
    rr(46, 60, 14, 17, 4); g.save(); g.translate(53, 68); g.rotate(-0.5); g.translate(-53, -68); rr(44, 60, 15, 16, 4); fo('#f4f2ee', 3); g.restore(); // cuff
    g.beginPath(); g.ellipse(74, 66, 21, 19, -0.25, 0, 7); fo('#e0262f', 3.6); g.beginPath(); g.ellipse(66, 80, 11, 6.5, -0.3, 0, 7); fo('#e0262f', 3);
    g.beginPath(); g.ellipse(79, 58, 8, 4.5, -0.5, 0, 7); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill();
  } else if (id === 'title') { // Meteor: a glowing rock falling to the lower right, a flame tail up to the left
    g.beginPath(); g.moveTo(6, 6); g.quadraticCurveTo(46, 14, 82, 44); g.quadraticCurveTo(62, 58, 46, 82); g.quadraticCurveTo(20, 46, 6, 6); g.closePath(); fo('#e0262f', 3.6);
    g.beginPath(); g.moveTo(18, 18); g.quadraticCurveTo(48, 26, 76, 48); g.quadraticCurveTo(62, 60, 50, 76); g.quadraticCurveTo(30, 46, 18, 18); g.closePath(); g.fillStyle = '#ff8a1e'; g.fill();
    g.beginPath(); g.moveTo(32, 32); g.quadraticCurveTo(52, 38, 70, 52); g.quadraticCurveTo(62, 62, 54, 70); g.quadraticCurveTo(40, 50, 32, 32); g.closePath(); g.fillStyle = '#ffe36a'; g.fill();
    blob(66, 66, 23, 0.07, 1, 5); fo('#7a3b2e', 4); dot(60, 60, 5.5, '#4a201c'); dot(74, 70, 4, '#4a201c'); dot(62, 76, 3, '#4a201c');
    g.beginPath(); g.arc(66, 66, 19, 0.1, 1.5); g.lineWidth = 4; g.strokeStyle = '#ffb02e'; g.stroke();
  } else if (id === 'supply') { // Nest Drop: a speckled egg under a little parachute
    g.beginPath(); g.arc(50, 36, 32, PI, 0); g.closePath(); g.fillStyle = '#fff4e0'; g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(50, 36); g.arc(50, 36, 32, PI + i * PI / 4, PI + (i + 0.5) * PI / 4); g.closePath(); g.fillStyle = '#57b84a'; g.fill(); }
    g.beginPath(); g.arc(50, 36, 32, PI, 0); g.closePath(); ol(3.5);
    g.beginPath(); for (const x of [18, 38, 62, 82]) { g.moveTo(x, 36); g.lineTo(x < 50 ? 40 : 60, 58); } g.lineWidth = 2.2; g.strokeStyle = INK; g.stroke();
    egg(50, 70, 0.84);
  } else if (id === 'nitro' || id === 'nitro3') { // Lava Nitro: a stone canister, orange lava bubbling over the top
    const can = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); rr(-14, -20, 28, 46, 6); fo('#9a958e', 3.5 / s); g.fillStyle = '#6a655f'; g.fillRect(-13, -9, 26, 5); g.fillRect(-13, 14, 26, 5);
      g.beginPath(); g.moveTo(-15, -19); g.quadraticCurveTo(-12, -30, -4, -25); g.quadraticCurveTo(2, -35, 8, -25); g.quadraticCurveTo(15, -29, 15, -19); g.lineTo(15, -14); g.quadraticCurveTo(11, -4, 8, -14); g.lineTo(-2, -14); g.quadraticCurveTo(-6, 2, -10, -14); g.lineTo(-15, -14); g.closePath(); fo('#ff7a1a', 3 / s);
      dot(-5, -22, 3, '#ffd23a'); dot(6, -21, 2.2, '#ffd23a'); g.beginPath(); g.moveTo(0, -3); g.lineTo(5, 3); g.lineTo(-3, 6); g.lineTo(3, 12); g.lineWidth = 2.6; g.strokeStyle = '#ff8a1e'; g.stroke(); g.restore(); };
    if (id === 'nitro') can(50, 56, 1.45); else { can(27, 62, 0.9); can(73, 62, 0.9); can(50, 48, 1.02); }
  } else if (id === 'donut') { // Tar Pit: a glossy black puddle, a bubble, a bone sticking out
    blob(50, 64, 40, 0.1, 0.6, 3); g.save(); g.translate(0, 64); g.scale(1, 0.62); g.translate(0, -64); blob(50, 64, 44, 0.1, 0.6, 3); fo('#a98cff', 4.5); blob(50, 63, 36, 0.1, 0.6, 3); g.fillStyle = '#181024'; g.fill(); g.restore();
    g.beginPath(); g.ellipse(33, 57, 13, 3.5, -0.25, 0, 7); g.fillStyle = '#d6ccff'; g.fill(); g.beginPath(); g.ellipse(66, 78, 9, 2.5, -0.1, 0, 7); g.fillStyle = '#8f86c8'; g.fill();
    g.beginPath(); g.arc(72, 66, 8, PI, 0); g.closePath(); fo('#2a1e40', 2.6); dot(69, 61.5, 2, '#d9d0ff'); dot(28, 70, 3.2, '#2a1e40');
    g.save(); g.translate(50, 44); g.rotate(-0.42); rr(-5, -22, 10, 44, 4); fo('#f2e6c8', 3.2); g.beginPath(); g.arc(-6, -24, 7.5, 0, 7); fo('#f2e6c8', 3.2); g.beginPath(); g.arc(6, -24, 7.5, 0, 7); fo('#f2e6c8', 3.2); g.fillStyle = '#f2e6c8'; g.fillRect(-4, -24, 8, 12); g.restore();
    g.save(); g.translate(0, 64); g.scale(1, 0.62); g.translate(0, -64); g.beginPath(); g.ellipse(44, 62, 13, 9, 0, 0, 7); g.fillStyle = '#181024'; g.fill(); g.restore();
  } else if (id === 'cloak') { // Camo Scales: a leafy camouflage bush with two clever eyes peeking out
    blob(50, 54, 37, 0.1, 0.3, 7); fo('#1f6a2c', 4); g.save(); blob(50, 54, 37, 0.1, 0.3, 7); g.clip();
    for (const [x, y, r, c, p] of [[30, 34, 20, '#3f9f3a', 1], [72, 44, 19, '#3f9f3a', 2], [46, 82, 22, '#3f9f3a', 3], [58, 26, 11, '#a9d84e', 4], [24, 66, 11, '#a9d84e', 5], [80, 74, 12, '#a9d84e', 6], [50, 56, 9, '#12451f', 7], [84, 28, 8, '#12451f', 8]]) { blob(x, y, r, 0.22, p, 3); g.fillStyle = c; g.fill(); } g.restore();
    blob(50, 54, 37, 0.1, 0.3, 7); ol(4);
    for (const x of [37, 63]) { g.beginPath(); g.ellipse(x, 52, 9.5, 11, 0, 0, 7); fo('#fffbe8', 3); dot(x + 2, 54, 4.6, INK); dot(x + 0.5, 51.5, 1.6, '#fff'); }
    g.beginPath(); g.moveTo(26, 40); g.lineTo(46, 44); g.moveTo(74, 40); g.lineTo(54, 44); g.lineWidth = 4; g.strokeStyle = '#12451f'; g.stroke();
  } else if (id === 'charge') { // Stampede: a horned skull, head down, dust at its heels
    for (const [x, y, r] of [[18, 82, 11], [34, 88, 9], [82, 82, 11], [66, 88, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 7); fo('#d9c7a8', 2.6); }
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(50 + sd * 20, 42); g.quadraticCurveTo(50 + sd * 46, 44, 50 + sd * 42, 8); g.quadraticCurveTo(50 + sd * 34, 26, 50 + sd * 16, 28); g.closePath(); fo('#fff6e8', 3.4); }
    g.beginPath(); g.moveTo(50, 20); g.bezierCurveTo(80, 20, 82, 50, 68, 62); g.lineTo(64, 82); g.quadraticCurveTo(50, 90, 36, 82); g.lineTo(32, 62); g.bezierCurveTo(18, 50, 20, 20, 50, 20); g.closePath(); fo('#ffb44a', 4);
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(50 + sd * 8, 50); g.lineTo(50 + sd * 25, 42); g.lineTo(50 + sd * 22, 56); g.closePath(); g.fillStyle = INK; g.fill(); dot(50 + sd * 18, 50, 2.6, '#ff5a1a'); }
    g.beginPath(); g.moveTo(45, 72); g.lineTo(47, 78); g.moveTo(55, 72); g.lineTo(53, 78); g.lineWidth = 3.4; g.strokeStyle = INK; g.stroke();
  } else if (id === 'gong') { // Crest Call: a long-crested head calling out, sound rings from its beak
    g.beginPath(); g.moveTo(50, 34); g.quadraticCurveTo(26, 6, 4, 14); g.quadraticCurveTo(22, 22, 34, 46); g.closePath(); fo('#ff8a3a', 3.4);                    // the tube crest sweeping back
    g.beginPath(); g.moveTo(30, 92); g.quadraticCurveTo(24, 62, 34, 44); g.quadraticCurveTo(46, 26, 62, 36); g.lineTo(78, 46); g.lineTo(62, 52); g.lineTo(74, 62); g.quadraticCurveTo(58, 66, 52, 62); g.quadraticCurveTo(50, 78, 54, 92); g.closePath(); fo('#e8452e', 4);
    dot(50, 43, 4.6, '#fff'); dot(51.2, 43.4, 2.3, INK); g.beginPath(); g.moveTo(64, 52.5); g.lineTo(72, 47.5); g.lineWidth = 2.6; g.strokeStyle = INK; g.stroke();
    for (const [r, w] of [[13, 4.2], [23, 3.8], [33, 3.4]]) { g.beginPath(); g.arc(68, 54, r, -0.62, 0.62); g.lineWidth = w + 3; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(68, 54, r, -0.62, 0.62); g.lineWidth = w; g.strokeStyle = '#ffe36a'; g.stroke(); }
  } else if (id === 'tumble') { // Boulder: a round stone with a fossil ammonite spiral, rolling
    g.beginPath(); g.moveTo(4, 34); g.lineTo(18, 34); g.moveTo(2, 52); g.lineTo(13, 52); g.moveTo(5, 70); g.lineTo(19, 70); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    blob(56, 52, 36, 0.045, 0.8, 6); fo('#a0968a', 4); g.save(); blob(56, 52, 36, 0.045, 0.8, 6); g.clip(); g.beginPath(); g.arc(46, 40, 40, 0, 7); g.fillStyle = '#b6ac9e'; g.fill(); dot(84, 72, 9, '#7c7366'); dot(34, 80, 6, '#7c7366'); g.restore();
    g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * PI * 5.2 + 0.6, r = 2.5 + 21 * u; g.lineTo(56 + Math.cos(a) * r, 52 + Math.sin(a) * r); } g.lineWidth = 8.5; g.strokeStyle = INK; g.stroke();
    g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * PI * 5.2 + 0.6, r = 2.5 + 21 * u; g.lineTo(56 + Math.cos(a) * r, 52 + Math.sin(a) * r); } g.lineWidth = 5; g.strokeStyle = '#f2e6c8'; g.stroke();
  }
  g.restore(); }
if (typeof module !== 'undefined') module.exports = { buildItemArt, drawItemIcon, camoMaterial };
