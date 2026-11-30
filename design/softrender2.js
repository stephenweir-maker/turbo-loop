// Software preview of Gull Cove WITH textures, props, instancing and sun shadows (no WebGL needed).
// Builds world.js against design/mini3.js, then rasterises chase-cam (or free) views.
// node design/softrender2.js <out-prefix> '<json views>' [W H]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const { THREE, createCanvas, mul } = require('./mini3.js');
const SIM = require(path.join(ROOT, 'sim.js'));
function canvasTex(w, h, draw, rep) { const c = createCanvas(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); return t; }
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const document = { createElement: () => createCanvas(256, 256) };
const track = SIM.buildCourse();
const scene = new THREE.Scene();
const ctx = { THREE, scene, track, SIM, DEG: SIM.DEG, canvasTex, rnd, console, Math, JSON, Array, Object, Float32Array, Uint8Array, Uint16Array, Uint32Array, Int32Array, Map, Set, ArrayBuffer, Symbol, Number, String, Boolean, Infinity, NaN, isFinite, parseInt, parseFloat, document };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.env.WORLD_FILE || path.join(ROOT, 'world.js'), 'utf8') + '\n;this.WORLD = WORLD;', ctx);
const WORLD = ctx.WORLD, S = track.S, N = track.N;
// ---- flatten the scene into triangles
const mats = [], matIdx = new Map();
const TP = [], TU = [], TC = [], TM = [], TK = [], SPR = []; // positions(9), uvs(6), colours(9), material index, casts a shadow (round 48: per mesh, as three.js does)
function addMesh(mesh, M, icol, cast) {
  const g = mesh.geometry; let mat = mesh.material; if (!g || !g.attributes || !g.attributes.position || !mat) return;
  if (Array.isArray(mat)) { // per-face materials (BoxGeometry face order +x -x +y -y +z -z, two triangles each)
    const I = g.index ? g.index.array : null, nt = I ? I.length / 3 : g.attributes.position.array.length / 9;
    for (let f = 0; f < mat.length; f++) { const sub = { geometry: { attributes: g.attributes, index: { array: (I ? I.slice(f * 6, f * 6 + 6) : Uint32Array.from({ length: 6 }, (_, k) => f * 6 + k)) } }, material: mat[f] }; if (f * 2 < nt) addMesh(sub, M, icol, cast); } return; }
  if (mat.visible === false || (mat.opacity != null && mat.opacity < 0.02)) return;
  let mi = matIdx.get(mat); if (mi == null) { mi = mats.length; mats.push(mat); matIdx.set(mat, mi); }
  const P = g.attributes.position.array, U = g.attributes.uv ? g.attributes.uv.array : null, C = (mat.vertexColors && g.attributes.color) ? g.attributes.color.array : null;
  const I = g.index ? g.index.array : null, nt = I ? I.length / 3 : P.length / 9; const m = M;
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    const v = I ? I[t * 3 + k] : t * 3 + k, x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    TP.push(m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]);
    if (U) TU.push(U[v * 2], U[v * 2 + 1]); else TU.push(0, 0);
    let r = 1, gg = 1, b = 1; if (C) { r = C[v * 3]; gg = C[v * 3 + 1]; b = C[v * 3 + 2]; } if (icol) { r *= icol.r; gg *= icol.g; b *= icol.b; } TC.push(r, gg, b);
    if (k === 0) { TM.push(mi); TK.push(cast ? 1 : 0); }
  }
}
function walk(o, parentM) {
  if (!o.visible) return; const M = mul(parentM, o.localM());
  if (o instanceof THREE.InstancedMesh) { for (let i = 0; i < o.count; i++) if (o.mats[i]) addMesh(o, mul(M, o.mats[i]), o.cols[i], o.castShadow); }
  else if (o instanceof THREE.Mesh) addMesh(o, M, null, o.castShadow);
  else if (o instanceof THREE.Sprite && o.material) SPR.push({ x: M[3], y: M[7], z: M[11], w: o.scale.x, h: o.scale.y, mat: o.material });
  for (const c of o.children) walk(c, M);
}
walk(scene, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
let fP, fU, fC, NT;
function flatten() { NT = TM.length; fP = Float32Array.from(TP); fU = Float32Array.from(TU); fC = Float32Array.from(TC); }
function animate(t) { // run world animations to time t (waves, wheel, boats...) and rebuild the triangle soup
  const k = SIM.createKart(track); k.t = t; try { ctx.WORLD.worldUpdate(0.016, t, k); } catch (e) { }
  TP.length = 0; TU.length = 0; TC.length = 0; TM.length = 0; TK.length = 0; SPR.length = 0; walk(scene, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); flatten(); }
const DRAWSTATS = (() => { let meshes = 0, inst = 0, instances = 0, tris = 0; scene.traverse(o => { if (o instanceof THREE.InstancedMesh) { inst++; instances += o.count; } else if (o instanceof THREE.Mesh) meshes++; }); return { meshes, inst, instances, drawCalls: meshes + inst }; })();
flatten();
// light (matches game.html: hemi 0xf2f8ff/0x9a8a6a 0.9, sun 0xfff0d8 0.85 from (-110,190,95))
const SUN = [-110, 190, 95]; { const l = Math.hypot(...SUN); SUN[0] /= l; SUN[1] /= l; SUN[2] /= l; }
// round 48: the light colours are read from game.html too (GAME_FILE=... renders another version, e.g. a backup for before/after)
const GH = fs.readFileSync(process.env.GAME_FILE || path.join(ROOT, 'game.html'), 'utf8');
const hexC = h => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const HM = GH.match(/HemisphereLight\((0x[0-9a-f]+),\s*(0x[0-9a-f]+),/i), DM = GH.match(/DirectionalLight\((0x[0-9a-f]+),/i);
const SKY = HM ? hexC(+HM[1]) : [0.949, 0.973, 1], GND = HM ? hexC(+HM[2]) : [0.604, 0.541, 0.416], SUNC = DM ? hexC(+DM[1]) : [1, 0.94, 0.847]; const HEMI_I = +(GH.match(/HemisphereLight\([^,]+,[^,]+,\s*([\d.]+)/) || [0, 0.9])[1], SUN_I = +(GH.match(/DirectionalLight\([^,]+,\s*([\d.]+)/) || [0, 0.85])[1];
const fogC = scene.fog ? scene.fog.color : new THREE.Color(0xcfe9f6), fogN = scene.fog ? scene.fog.near : 400, fogF = scene.fog ? scene.fog.far : 2400;
function sample(tex, u, v) { const px = tex.pixels(); let uu = u * tex.repeat.x + tex.offset.x, vv = v * tex.repeat.y + tex.offset.y; uu -= Math.floor(uu); vv -= Math.floor(vv); const x = Math.min(px.w - 1, (uu * px.w) | 0), y = Math.min(px.h - 1, ((1 - vv) * px.h) | 0), o = (y * px.w + x) * 4; return [px.d[o], px.d[o + 1], px.d[o + 2], px.d[o + 3]]; }
// ---- shadow map (orthographic from the sun, centred on the view target)
function shadowMap(cx, cz, cy, R, res) {
  // light basis
  const L = SUN, ux = [0, 1, 0]; let rx = [ux[1] * L[2] - ux[2] * L[1], ux[2] * L[0] - ux[0] * L[2], ux[0] * L[1] - ux[1] * L[0]]; let rl = Math.hypot(...rx); rx = rx.map(v => v / rl);
  const up = [L[1] * rx[2] - L[2] * rx[1], L[2] * rx[0] - L[0] * rx[2], L[0] * rx[1] - L[1] * rx[0]];
  const D = new Float32Array(res * res).fill(-1e9); // stores "height towards the sun"
  const proj = (x, y, z) => { const dx = x - cx, dy = y - cy, dz = z - cz; return [(dx * rx[0] + dy * rx[1] + dz * rx[2]) / R * res / 2 + res / 2, (dx * up[0] + dy * up[1] + dz * up[2]) / R * res / 2 + res / 2, dx * L[0] + dy * L[1] + dz * L[2]]; };
  for (let t = 0; t < NT; t++) {
    const mat = mats[TM[t]]; if (mat.unlit || mat.transparent || mat.castShadow === false || (process.env.SHADOW_ALL ? false : !TK[t])) continue; const o = t * 9; // meshes with castShadow false cast nothing (SHADOW_ALL=1: the old behaviour)
    const A = proj(fP[o], fP[o + 1], fP[o + 2]), B = proj(fP[o + 3], fP[o + 4], fP[o + 5]), C = proj(fP[o + 6], fP[o + 7], fP[o + 8]);
    const minX = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), maxX = Math.min(res - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), minY = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), maxY = Math.min(res - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
    if (minX > maxX || minY > maxY) continue; const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-9) continue;
    for (let py = minY; py <= maxY; py++) for (let px = minX; px <= maxX; px++) { const X = px + 0.5, Y = py + 0.5; const w0 = ((B[0] - X) * (C[1] - Y) - (B[1] - Y) * (C[0] - X)) / area, w1 = ((C[0] - X) * (A[1] - Y) - (C[1] - Y) * (A[0] - X)) / area, w2 = 1 - w0 - w1; if (w0 < 0 || w1 < 0 || w2 < 0) continue; const z = w0 * A[2] + w1 * B[2] + w2 * C[2], i = py * res + px; if (z > D[i]) D[i] = z; }
  }
  return { D, proj, res, test(x, y, z) { const p = proj(x, y, z); const ix = p[0] | 0, iy = p[1] | 0; if (ix < 1 || iy < 1 || ix >= res - 1 || iy >= res - 1) return 1; let lit = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) lit += D[(iy + b) * res + ix + a] > p[2] + 0.35 ? 0 : 1; return lit / 9; } };
}
function render(view, W, H, opts) {
  opts = opts || {}; const caveDim = (() => { try { const ci = track.nearest(view.ex, view.ez, 0); return ctx.WORLD.caveK(S[ci].s); } catch (e) { return 0; } })(); const HI = HEMI_I - caveDim * 0.12, SI = SUN_I - caveDim * (SUN_I - 0.12); /* as game.html: the cave dims the sun to 0.12 */ const { ex, ey, ez, tx, ty, tz } = view, fov = view.fov || 56;
  let fx = tx - ex, fy = ty - ey, fz = tz - ez; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
  let rx = -fz, rz = fx, ry = 0; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl; // right vector
  const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
  const sgnU = uy < 0 ? -1 : 1; // keep up pointing up
  const f = 1 / Math.tan(fov * Math.PI / 360);
  const zb = new Float32Array(W * H).fill(1e9), img = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) { const t = y / H; for (let x = 0; x < W; x++) { const o = (y * W + x) * 3; img[o] = 0.55 + 0.25 * t; img[o + 1] = 0.78 + 0.12 * t; img[o + 2] = 0.98; } }
  const sm = opts.shadows === false ? null : shadowMap(tx, tz, ty, opts.shadowR || 90, opts.shadowRes || 1400);
  const near = 0.25;
  const cam = (x, y, z) => { const dx = x - ex, dy = y - ey, dz = z - ez; return [dx * rx + dy * ry + dz * rz, sgnU * (dx * ux + dy * uy + dz * uz), dx * fx + dy * fy + dz * fz]; };
  function drawTri(P9, U6, C9, mat, isT, cull) {
    const cxm = (P9[0] + P9[3] + P9[6]) / 3, czm = (P9[2] + P9[5] + P9[8]) / 3; if (cull && Math.hypot(cxm - ex, czm - ez) > 3000) return;
    const v = [cam(P9[0], P9[1], P9[2]), cam(P9[3], P9[4], P9[5]), cam(P9[6], P9[7], P9[8])];
    if (v[0][2] < near && v[1][2] < near && v[2][2] < near) return;
    const at = []; for (let k = 0; k < 3; k++) at.push([U6[k * 2], U6[k * 2 + 1], C9[k * 3], C9[k * 3 + 1], C9[k * 3 + 2], P9[k * 3], P9[k * 3 + 1], P9[k * 3 + 2]]);
    const ax = P9[3] - P9[0], ay = P9[4] - P9[1], az = P9[5] - P9[2], bx = P9[6] - P9[0], by = P9[7] - P9[1], bz = P9[8] - P9[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    if ((ex - P9[0]) * nx + (ey - P9[1]) * ny + (ez - P9[2]) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const hemiK = (ny + 1) / 2, ndl = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]);
    let poly = v.map((p, k) => [p[0], p[1], p[2], at[k]]);
    if (v.some(p => p[2] < near)) { const out = []; for (let i = 0; i < 3; i++) { const A = poly[i], B = poly[(i + 1) % 3]; const ia = A[2] >= near, ib = B[2] >= near; if (ia) out.push(A); if (ia !== ib) { const q = (near - A[2]) / (B[2] - A[2]); out.push([A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, near, A[3].map((x, j) => x + (B[3][j] - x) * q)]); } } poly = out; }
    const sp = poly.map(p => [W / 2 + p[0] / p[2] * f * H / 2, H / 2 - p[1] / p[2] * f * H / 2, p[2], p[3]]);
    const mc = mat.color, tex = mat.map && mat.map.pixels ? mat.map : null, unlit = !!mat.unlit, op = mat.opacity == null ? 1 : mat.opacity, em = mat.emissive, noFog = mat.fog === false;
    for (let k = 1; k + 1 < sp.length; k++) {
      const A = sp[0], B = sp[k], Cc = sp[k + 1];
      const minX = Math.max(0, Math.floor(Math.min(A[0], B[0], Cc[0]))), maxX = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], Cc[0]))), minY = Math.max(0, Math.floor(Math.min(A[1], B[1], Cc[1]))), maxY = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], Cc[1])));
      if (minX > maxX || minY > maxY) continue; const area = (B[0] - A[0]) * (Cc[1] - A[1]) - (B[1] - A[1]) * (Cc[0] - A[0]); if (Math.abs(area) < 1e-9) continue;
      const iA = 1 / A[2], iB = 1 / B[2], iC = 1 / Cc[2];
      for (let py = minY; py <= maxY; py++) for (let px = minX; px <= maxX; px++) {
        const X = px + 0.5, Y = py + 0.5;
        const w0 = ((B[0] - X) * (Cc[1] - Y) - (B[1] - Y) * (Cc[0] - X)) / area, w1 = ((Cc[0] - X) * (A[1] - Y) - (Cc[1] - Y) * (A[0] - X)) / area, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const iz = w0 * iA + w1 * iB + w2 * iC, z = 1 / iz, oi = py * W + px; if (z >= zb[oi]) continue;
        const a0 = w0 * iA * z, a1 = w1 * iB * z, a2 = w2 * iC * z; const at3 = j => a0 * A[3][j] + a1 * B[3][j] + a2 * Cc[3][j];
        let r = mc.r * at3(2), g = mc.g * at3(3), b = mc.b * at3(4), alpha = op;
        if (tex) { const smp = sample(tex, at3(0), at3(1)); r *= smp[0]; g *= smp[1]; b *= smp[2]; if (isT) alpha *= smp[3]; else if (smp[3] < 0.3 && mat.alphaTest) continue; }
        if (alpha < 0.02) continue;
        if (!unlit) { let lit = 1; if (sm && ndl > 0) lit = sm.test(at3(5), at3(6), at3(7)); const sk0 = SKY[0] * hemiK + GND[0] * (1 - hemiK), sk1 = SKY[1] * hemiK + GND[1] * (1 - hemiK), sk2 = SKY[2] * hemiK + GND[2] * (1 - hemiK); const sl = SI * ndl * lit; r *= HI * sk0 + sl * SUNC[0]; g *= HI * sk1 + sl * SUNC[1]; b *= HI * sk2 + sl * SUNC[2]; if (em) { r += em.r; g += em.g; b += em.b; } }
        if (!noFog) { const fogK = Math.min(1, Math.max(0, (z - fogN) / (fogF - fogN))); r = r * (1 - fogK) + fogC.r * fogK; g = g * (1 - fogK) + fogC.g * fogK; b = b * (1 - fogK) + fogC.b * fogK; }
        const q = oi * 3; if (mat.blending === 2) { img[q] += r * alpha * 0.6; img[q + 1] += g * alpha * 0.6; img[q + 2] += b * alpha * 0.6; continue; }
        if (alpha < 1) { img[q] = img[q] * (1 - alpha) + r * alpha; img[q + 1] = img[q + 1] * (1 - alpha) + g * alpha; img[q + 2] = img[q + 2] * (1 - alpha) + b * alpha; if (mat.depthWrite !== false && alpha > 0.6) zb[oi] = z; }
        else { img[q] = r; img[q + 1] = g; img[q + 2] = b; zb[oi] = z; }
      }
    }
  }
  const P9 = new Float32Array(9), U6 = new Float32Array(6), C9 = new Float32Array(9);
  for (const pass of [0, 1]) for (let t = 0; t < NT; t++) {
    const mat = mats[TM[t]]; const isT = !!mat.transparent; if ((pass === 1) !== isT) continue;
    for (let k = 0; k < 9; k++) { P9[k] = fP[t * 9 + k]; C9[k] = fC[t * 9 + k]; } for (let k = 0; k < 6; k++) U6[k] = fU[t * 6 + k];
    drawTri(P9, U6, C9, mat, isT, mat.side !== 1);
    if (pass === 1 && t === NT - 1) break;
  }
  // sprites (sun, clouds, signs): camera-facing quads, drawn last
  { const R = [rx, ry, rz], Uv = [ux * sgnU, uy * sgnU, uz * sgnU];
    for (const sp of SPR) { const hw = sp.w / 2, hh = sp.h / 2, c = (a, b) => [sp.x + R[0] * a + Uv[0] * b, sp.y + R[1] * a + Uv[1] * b, sp.z + R[2] * a + Uv[2] * b];
      const q = [c(-hw, -hh), c(hw, -hh), c(hw, hh), c(-hw, hh)], one = [1, 1, 1, 1, 1, 1, 1, 1, 1];
      drawTri(Float32Array.from([...q[0], ...q[1], ...q[2]]), Float32Array.from([0, 0, 1, 0, 1, 1]), one, sp.mat, true, false);
      drawTri(Float32Array.from([...q[0], ...q[2], ...q[3]]), Float32Array.from([0, 0, 1, 1, 0, 1]), one, sp.mat, true, false); } }
  const buf = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H * 3; i++) buf[i] = Math.max(0, Math.min(255, Math.round(Math.pow(Math.max(0, img[i]), 1 / 1.0) * 255)));
  buf.zb = zb; buf.cam = cam; buf.f = f; return buf; // round 48: depth buffer + projection for probes (design/r48_contrast.js)
}
function chase(s, lat, opts) {
  opts = opts || {}; const L = track.L; s = ((s % L) + L) % L; const i = Math.round(s / track.step) % N, p = S[i];
  let ky = track.groundAt(i, lat, p.s); const G = track.feat.glide; if (G && p.s >= G.s0 && p.s <= G.s1) ky = track.glideY(p.s);
  const kx = p.x + p.nx * lat, kz = p.z + p.nz * lat; const dist = opts.dist || 6.55, hgt = opts.h || 3.35;
  const fx = Math.cos(p.a), fz = Math.sin(p.a);
  const ex = kx - fx * dist, ez = kz - fz * dist, ey = ky + hgt; const D = 20, pitch = (opts.pitch != null ? opts.pitch : 9.3) * Math.PI / 180;
  return { ex, ey, ez, tx: ex + fx * D, ty: ey - D * Math.tan(pitch), tz: ez + fz * D, fov: opts.fov || 58 };
}
function botViews(every, t0, t1, opts) { // chase-cam views from the planner bot's real line, one every `every` s
  opts = opts || {}; const k = SIM.createKart(track), bot = SIM.createBot(); k.speed = SIM.T.vmax * 0.9; const out = []; let camYaw = k.travel;
  for (let f = 0; f < 60 * (t1 || 50); f++) { const inp = SIM.botInput(bot, k, track); SIM.stepKart(k, inp, track, SIM.T.dt); camYaw += SIM.angDiff(k.travel + k.omega * 0.143, camYaw) * 0.117; const t = f / 60;
    if (t >= (t0 || 0) && f % Math.round(every * 60) === 0) { const fx = Math.cos(camYaw), fz = Math.sin(camYaw); let ex = k.x - fx * 6.55, ez = k.z - fz * 6.55; const ey = k.y + 3.35;
      if (!opts.noClamp) { const ci = track.nearest(ex, ez, k.idx), cp = S[ci]; if (!cp.air && !(k.glide || k.jump)) { const cl = (ex - cp.x) * cp.nx + (ez - cp.z) * cp.nz, mg = Math.min(cp.wl, cp.wr) < 9.1 ? 2.2 : 1.6, c2 = Math.max(-cp.wl + mg, Math.min(cp.wr - mg, cl)); ex += cp.nx * (c2 - cl); ez += cp.nz * (c2 - cl); } } out.push({ t, s: S[k.idx].s, lat: k.lat, view: { ex, ey, ez, tx: ex + fx * 20, ty: ey - 20 * Math.tan(12.5 * Math.PI / 180), tz: ez + fz * 20, fov: 56 } }); }
    if (k.lapTimes && k.lapTimes.length >= 1) break; }
  return out; }
const MESHLIST = () => { const m = {}; scene.traverse(o => { if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) { const g = o.geometry; const n = g && g.attributes && g.attributes.position ? g.attributes.position.count : 0; const mat = Array.isArray(o.material) ? 'arr' : (o.material && o.material.map ? 'map' : 'col' + (o.material && o.material.color ? o.material.color.getHexString() : '')); const key = n + ':' + mat; m[key] = (m[key] || 0) + 1; } }); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 15); };
module.exports = { scene, MESHLIST, render, chase, botViews, animate, track, WORLD, S, N, get NT() { return NT; }, DRAWSTATS, get TRI() { return { fP, TM, mats }; } };
if (require.main === module) {
  const out = process.argv[2] || '/tmp/soft2'; let views = JSON.parse(process.argv[3] || '[]'); if (views.lap) { views = botViews(views.lap, views.t0, views.t1); fs.writeFileSync(out + '_views.json', JSON.stringify(views.map(v => ({ t: v.t, s: Math.round(v.s), lat: +v.lat.toFixed(1) })))); } const W = +(process.argv[4] || 480), H = +(process.argv[5] || 270);
  views.forEach((v, k) => { if (v.t != null) animate(v.t); const vw = v.view || chase(v.s, v.lat || 0, v); const buf = render(vw, W, H, v); fs.writeFileSync(`${out}_${String(k).padStart(2, '0')}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf])); });
  console.log('tris', NT, 'views', views.length);
}
