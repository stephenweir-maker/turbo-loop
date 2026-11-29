// shared ray grid over every drawn triangle (built from softrender2's flattened scene)
const R = require('./softrender2.js'); const { fP, TM, mats } = R.TRI;
const CELL = 3, grid = new Map(), key = (cx, cz) => cx * 100003 + cz;
const NTr = TM.length; let used = 0;
for (let t = 0; t < NTr; t++) { const o = t * 9; const m = mats[TM[t]]; if (m.transparent && m.opacity < 0.9) continue; if (m.side === 1) continue; if (m.name === "moving") continue; // BackSide = sky; moving things (the tram) are checked by the sim tests
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 0; k < 3; k++) { const x = fP[o + k * 3], y = fP[o + k * 3 + 1], z = fP[o + k * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 - x0 > 150 || z1 - z0 > 150 || y0 > 400) continue; used++;
  for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++) { const k = key(cx, cz); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(t); } }
function segHit(a, b, nearest) { // segment a->b vs triangles in the cells it crosses; returns first triangle index or -1
  const cells = new Set(); const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1) + 1; for (let j = 0; j <= n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, z = a[2] + (b[2] - a[2]) * j / n; cells.add(key(Math.floor(x / CELL), Math.floor(z / CELL))); }
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; let best = 2, bt = -1;
  for (const c of cells) { const L = grid.get(c); if (!L) continue; for (const t of L) { const o = t * 9;
    const e1x = fP[o + 3] - fP[o], e1y = fP[o + 4] - fP[o + 1], e1z = fP[o + 5] - fP[o + 2], e2x = fP[o + 6] - fP[o], e2y = fP[o + 7] - fP[o + 1], e2z = fP[o + 8] - fP[o + 2];
    const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue; const inv = 1 / det;
    const tx = a[0] - fP[o], ty = a[1] - fP[o + 1], tz = a[2] - fP[o + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
    const tt = (e2x * qx + e2y * qy + e2z * qz) * inv; if (tt >= 0 && tt <= 1) { if (!nearest) return t; if (tt < best) { best = tt; bt = t; } } } } return nearest ? [bt, best] : -1; }
const desc = t => { const m = mats[TM[t]]; return (m.type || m.constructor.name).replace('Mesh', '').replace('Material', '') + ':' + (m.color ? m.color.getHexString() : '?') + (m.map ? '+tex' : ''); };
module.exports = { R, segHit, desc, used, NTr };
