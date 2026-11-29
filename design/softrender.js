// Software preview of the course geometry (no WebGL needed): runs world.js against a tiny recording THREE,
// then rasterises the real meshes (terrain, road, walls, cave, portals, lane marks) from chase-cam viewpoints.
// Textures are shown as their base colour only. Usage: node design/softrender.js <out-prefix> <json list of views>
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SIM = require(path.join(ROOT, 'sim.js'));
function deep(name) { const f = function () {}; return new Proxy(f, { get(t, p) { if (p === Symbol.toPrimitive) return () => 1; if (p === 'toString') return () => name; if (p === 'then') return undefined; if (p === 'length') return 4; if (!(p in t)) t[p] = deep(name + '.' + String(p)); return t[p]; }, set(t, p, v) { t[p] = v; return true; }, apply() { return deep(name + '()'); }, construct() { return deep('new ' + name); } }); }
class Color { constructor(h) { this.r = 1; this.g = 1; this.b = 1; if (typeof h === 'number') this.setHex(h); else if (h && h.r != null) this.copy(h); }
  setHex(h) { this.r = ((h >> 16) & 255) / 255; this.g = ((h >> 8) & 255) / 255; this.b = (h & 255) / 255; return this; }
  copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; } clone() { return new Color(this); }
  lerp(c, t) { this.r += (c.r - this.r) * t; this.g += (c.g - this.g) * t; this.b += (c.b - this.b) * t; return this; }
  multiplyScalar(k) { this.r *= k; this.g *= k; this.b *= k; return this; } set(h) { return typeof h === 'number' ? this.setHex(h) : this.copy(h); }
  getHexString() { const f = v => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0'); return f(this.r) + f(this.g) + f(this.b); } }
class Attr { constructor(a, n) { this.array = ArrayBuffer.isView(a) ? a : Float32Array.from(a); this.itemSize = n; this.count = this.array.length / n; } getY(i) { return this.array[i * this.itemSize + 1]; } setY(i, v) { this.array[i * this.itemSize + 1] = v; } }
class Geo { constructor() { this.attributes = {}; this.index = null; } setAttribute(n, a) { this.attributes[n] = a; return this; } deleteAttribute(n) { delete this.attributes[n]; } setIndex(i) { this.index = i == null ? null : (Array.isArray(i) ? { array: i } : i); return this; } computeVertexNormals() {} clone() { const g = new Geo(); for (const k in this.attributes) g.attributes[k] = new Attr(Float32Array.from(this.attributes[k].array), this.attributes[k].itemSize); g.index = this.index; return g; } }
class Mat { constructor(p) { Object.assign(this, p || {}); if (typeof this.color === 'number') this.color = new Color(this.color); else if (!this.color) this.color = new Color(0xffffff); } clone() { return new Mat(this); } }
function V3() { return { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }, setScalar(v) { this.x = this.y = this.z = v; return this; }, copy(o) { this.x = o.x; this.y = o.y; this.z = o.z; return this; } }; }
const meshes = [];
class Mesh { constructor(g, m) { this.geometry = g; this.material = m; this.position = V3(); this.rotation = V3(); this.scale = V3().setScalar(1); this.children = []; this.visible = true; } add(c) { this.children.push(c); } clone() { return new Mesh(this.geometry, this.material); } updateMatrix() {} }
const THREE = new Proxy({ Color, BufferGeometry: Geo, Float32BufferAttribute: Attr, BufferAttribute: Attr, Mesh, MeshLambertMaterial: Mat, MeshPhongMaterial: Mat, MeshBasicMaterial: Mat, DoubleSide: 2, BackSide: 1 }, { get(t, p) { if (p in t) return t[p]; return t[p] = deep('THREE.' + String(p)); } });
const scene = { add(m) { if (m instanceof Mesh) meshes.push(m); }, background: null, fog: null };
// canvas textures -> their base colour (first full-canvas fill)
function canvasTex(w, h, draw) { let base = null, fs = '#ffffff'; const ctx = new Proxy({}, { get(t, p) { if (p === 'fillRect') return (x, y, ww, hh) => { if (!base && ww >= w * 0.9 && hh >= h * 0.4) base = fs; }; if (p === 'fillStyle') return fs; return t[p] || (t[p] = deep('ctx.' + String(p))); }, set(t, p, v) { if (p === 'fillStyle') fs = v; else t[p] = v; return true; } }); draw(ctx, w, h); const tex = deep('tex'); tex.__base = base; return tex; }
function parseCol(s) { if (!s || typeof s !== 'string') return null; if (s[0] === '#') { const v = parseInt(s.slice(1, 7), 16); return new Color(v); } const m = s.match(/rgba?\(([^)]+)\)/); if (m) { const a = m[1].split(',').map(Number); const c = new Color(0); c.r = a[0] / 255; c.g = a[1] / 255; c.b = a[2] / 255; return c; } return null; }
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const track = SIM.buildCourse();
const ctx = { THREE, scene, track, SIM, DEG: SIM.DEG, canvasTex, rnd, console, Math, JSON, Array, Object, Float32Array, Uint8Array, Map, Set, ArrayBuffer, Symbol, Number, document: deep('document') };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'world.js'), 'utf8') + '\n;this.WORLD = WORLD;', ctx);
const WORLD = ctx.WORLD, S = track.S, N = track.N;
// ---- triangle soup
const TR = []; // [x0,y0,z0,x1,y1,z1,x2,y2,z2,r,g,b]
for (const m of meshes) {
  const g = m.geometry; if (!(g instanceof Geo) || !g.attributes.position || !m.visible) continue;
  const P = g.attributes.position.array, C = g.attributes.color ? g.attributes.color.array : null;
  const mat = m.material instanceof Mat ? m.material : new Mat({}); const base = mat.map && mat.map.__base ? parseCol(mat.map.__base) : null;
  const mc = mat.color.clone(); if (base) { mc.r *= base.r; mc.g *= base.g; mc.b *= base.b; }
  const I = g.index ? g.index.array : null, nt = I ? I.length / 3 : P.length / 9;
  const ox = m.position.x, oy = m.position.y, oz = m.position.z;
  for (let t = 0; t < nt; t++) { const a = I ? I[t * 3] : t * 3, b = I ? I[t * 3 + 1] : t * 3 + 1, c = I ? I[t * 3 + 2] : t * 3 + 2; let r = mc.r, gg = mc.g, bb = mc.b;
    if (C && mat.vertexColors) { r *= (C[a * 3] + C[b * 3] + C[c * 3]) / 3; gg *= (C[a * 3 + 1] + C[b * 3 + 1] + C[c * 3 + 1]) / 3; bb *= (C[a * 3 + 2] + C[b * 3 + 2] + C[c * 3 + 2]) / 3; }
    TR.push([P[a * 3] + ox, P[a * 3 + 1] + oy, P[a * 3 + 2] + oz, P[b * 3] + ox, P[b * 3 + 1] + oy, P[b * 3 + 2] + oz, P[c * 3] + ox, P[c * 3 + 1] + oy, P[c * 3 + 2] + oz, r, gg, bb, mat.transparent ? (mat.opacity || 1) : 1]); }
}
// sea
{ const y = SIM.SEA_Y; for (let gx = -2000; gx < 2000; gx += 200) for (let gz = -2400; gz < 1400; gz += 200) { TR.push([gx, y, gz, gx + 200, y, gz, gx, y, gz + 200, 0.17, 0.62, 0.84, 0.82]); TR.push([gx + 200, y, gz, gx + 200, y, gz + 200, gx, y, gz + 200, 0.17, 0.62, 0.84, 0.82]); } }
// ---- rasteriser
function render(view, W, H) {
  const { ex, ey, ez, tx, ty, tz, fov } = view;
  let fx = tx - ex, fy = ty - ey, fz = tz - ez; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
  let rx = fz, ry = 0, rz = -fx; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl; // right = forward x up (three.js handedness: x right)
  rx = -rx; rz = -rz;
  const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
  const f = 1 / Math.tan((fov || 55) * Math.PI / 360), asp = W / H;
  const zb = new Float32Array(W * H).fill(1e9), img = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) { const t = y / H; for (let x = 0; x < W; x++) { const o = (y * W + x) * 3; img[o] = 0.45 + 0.4 * t; img[o + 1] = 0.7 + 0.2 * t; img[o + 2] = 1; } }
  const L = [-0.45, 0.78, 0.42]; const ll = Math.hypot(...L); L[0] /= ll; L[1] /= ll; L[2] /= ll;
  const near = 0.3;
  const cam = (x, y, z) => { const dx = x - ex, dy = y - ey, dz = z - ez; return [dx * rx + dy * ry + dz * rz, dx * ux + dy * uy + dz * uz, dx * fx + dy * fy + dz * fz]; };
  for (const T of TR) {
    const cx = (T[0] + T[3] + T[6]) / 3, cz = (T[2] + T[5] + T[8]) / 3; if (Math.abs(cx - ex) > 900 || Math.abs(cz - ez) > 900) { if (!(T[1] === SIM.SEA_Y)) continue; }
    let v = [cam(T[0], T[1], T[2]), cam(T[3], T[4], T[5]), cam(T[6], T[7], T[8])];
    if (v[0][2] < near && v[1][2] < near && v[2][2] < near) continue;
    // shading from the world-space face normal, two-sided
    const ax = T[3] - T[0], ay = T[4] - T[1], az = T[5] - T[2], bx = T[6] - T[0], by = T[7] - T[1], bz = T[8] - T[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    if ((ex - T[0]) * nx + (ey - T[1]) * ny + (ez - T[2]) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const sh = 0.55 + 0.5 * Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
    // clip against the near plane
    let poly = v; if (v.some(p => p[2] < near)) { const out = []; for (let i = 0; i < 3; i++) { const A = v[i], B = v[(i + 1) % 3]; const ia = A[2] >= near, ib = B[2] >= near; if (ia) out.push(A); if (ia !== ib) { const t = (near - A[2]) / (B[2] - A[2]); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, near]); } } poly = out; }
    const sp = poly.map(p => [W / 2 + p[0] / p[2] * f * H / 2, H / 2 - p[1] / p[2] * f * H / 2, p[2]]);
    for (let k = 1; k + 1 < sp.length; k++) {
      const A = sp[0], B = sp[k], Cc = sp[k + 1];
      const minX = Math.max(0, Math.floor(Math.min(A[0], B[0], Cc[0]))), maxX = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], Cc[0])));
      const minY = Math.max(0, Math.floor(Math.min(A[1], B[1], Cc[1]))), maxY = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], Cc[1])));
      if (minX > maxX || minY > maxY) continue;
      const area = (B[0] - A[0]) * (Cc[1] - A[1]) - (B[1] - A[1]) * (Cc[0] - A[0]); if (Math.abs(area) < 1e-9) continue;
      for (let py = minY; py <= maxY; py++) for (let px = minX; px <= maxX; px++) {
        const X = px + 0.5, Y = py + 0.5;
        let w0 = ((B[0] - X) * (Cc[1] - Y) - (B[1] - Y) * (Cc[0] - X)) / area, w1 = ((Cc[0] - X) * (A[1] - Y) - (Cc[1] - Y) * (A[0] - X)) / area, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const iz = w0 / A[2] + w1 / B[2] + w2 / Cc[2], z = 1 / iz; const o = py * W + px;
        if (z >= zb[o]) continue; zb[o] = z;
        const fogK = Math.min(1, Math.max(0, (z - 700) / 1700)); const a = T[12];
        const r = T[9] * sh, g = T[10] * sh, b = T[11] * sh;
        img[o * 3] = (img[o * 3] * (1 - a) + r * a) * (1 - fogK) + 0.81 * fogK; img[o * 3 + 1] = (img[o * 3 + 1] * (1 - a) + g * a) * (1 - fogK) + 0.91 * fogK; img[o * 3 + 2] = (img[o * 3 + 2] * (1 - a) + b * a) * (1 - fogK) + 0.96 * fogK;
      }
    }
  }
  const buf = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H * 3; i++) buf[i] = Math.max(0, Math.min(255, Math.round(Math.pow(img[i], 1 / 1.0) * 255)));
  return buf;
}
// chase-cam view at arc length s, lateral lat (height follows the road, or the glide line)
function chase(s, lat, opts) {
  opts = opts || {}; const L = track.L; s = ((s % L) + L) % L; const i = Math.round(s / track.step) % N, p = S[i];
  let ky = track.groundAt(i, lat, p.s); if (track.glideY && p.s >= track.feat.glide.s0 && p.s <= track.feat.glide.s1) ky = track.glideY(p.s);
  const kx = p.x + p.nx * lat, kz = p.z + p.nz * lat; const dist = opts.dist || 4.9, hgt = opts.h || 3.45;
  const fx = Math.cos(p.a), fz = Math.sin(p.a);
  const ex = kx - fx * dist, ez = kz - fz * dist, ey = ky + hgt; const D = 20, pitch = (opts.pitch != null ? opts.pitch : 12.5) * Math.PI / 180;
  return { ex, ey, ez, tx: ex + fx * D, ty: ey - D * Math.tan(pitch), tz: ez + fz * D, fov: opts.fov || 56 };
}
module.exports = { render, chase, track, WORLD, S, N, TR };
if (require.main === module) {
  const out = process.argv[2] || '/tmp/soft', views = JSON.parse(process.argv[3] || '[]'); const W = 480, H = 270;
  views.forEach((v, k) => { const vw = v.view || chase(v.s, v.lat || 0, v); const buf = render(vw, W, H); fs.writeFileSync(`${out}_${String(k).padStart(2, '0')}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf])); });
  console.log('tris', TR.length, 'views', views.length);
}
