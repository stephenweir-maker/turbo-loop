// Round 45 expert track diagnosis: what stands near the road, per zone (read-only analysis).
// Walks every mesh and instance that world.js builds, finds its place along the lap, and counts objects standing in the
// band 0-12 m outside the wall line (what crosses the screen edge at speed) and anything spanning the road overhead.
// Reports per zone: tall objects (>= 2 m) per 100 m on each side, overhead objects, and seconds of road at the bot's speed.
// node design/r45_density.js
const R = require('./softrender2.js'); const THREE = require('./mini3.js').THREE; const { mul } = require('./mini3.js');
const tr = R.track, S = tr.S, N = S.length, W = R.WORLD;
const zones = {}; const zs = s => W.zoneOf(s);
for (let i = 0; i < N; i += 2) { const z = zs(S[i].s); zones[z] = zones[z] || { len: 0, L: 0, Rt: 0, over: 0, far: 0, tallL: 0, tallR: 0 }; zones[z].len += tr.step * 2; }
const seen = new Set();
function visit(x, y, z, hgt, w) {
  const i = tr.nearest(x, z, null), p = S[i]; const lat = (x - p.x) * p.nx + (z - p.z) * p.nz; const zn = zs(p.s); const Z = zones[zn]; if (!Z) return;
  const g = p.h; const top = y + hgt / 2 - g; if (top < 0.6) return;   // ground decals, road paint
  const wl = p.wl, wr = p.wr;
  if (lat < -wl - 12 || lat > wr + 12) { Z.far++; return; }
  if (lat > -wl && lat < wr) { if (y - hgt / 2 - g > 3) Z.over++; return; }  // inside the walls: only overhead things count
  const tall = top >= 2.0; if (lat <= -wl) { Z.L++; if (tall) Z.tallL++; } else { Z.Rt++; if (tall) Z.tallR++; }
}
function walk(o, M) {
  if (!o.visible) return; const MM = mul(M, o.localM());
  const g = o.geometry; let hgt = 1, wd = 1;
  if (g && g.attributes && g.attributes.position) { if (!g._bb) { const P = g.attributes.position.array; let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (let k = 0; k < P.length; k += 3) { y0 = Math.min(y0, P[k + 1]); y1 = Math.max(y1, P[k + 1]); x0 = Math.min(x0, P[k]); x1 = Math.max(x1, P[k]); } g._bb = { y0, y1, x0, x1 }; } hgt = g._bb.y1 - g._bb.y0; wd = g._bb.x1 - g._bb.x0; }
  if (o instanceof THREE.InstancedMesh) { for (let k = 0; k < o.count; k++) if (o.mats[k]) { const m = mul(MM, o.mats[k]); const sy = Math.hypot(m[1], m[5], m[9]); const cy = m[7] + (g._bb.y0 + g._bb.y1) / 2 * sy; visit(m[3], cy, m[11], hgt * sy, wd); } }
  else if (o instanceof THREE.Mesh && g && g._bb && hgt * Math.hypot(MM[1], MM[5], MM[9]) < 60 && wd < 60) { const sy = Math.hypot(MM[1], MM[5], MM[9]); visit(MM[3], MM[7] + (g._bb.y0 + g._bb.y1) / 2 * sy, MM[11], hgt * sy, wd); }
  for (const c of o.children) walk(c, MM);
}
walk(R.scene, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const order = ['prom', 'town', 'piazza', 'canal', 'hill', 'cliff', 'headland', 'cave', 'air', 'beach', 'causeway'];
console.log('zone | road m | s at 63 m/s | left 0-12 m per 100 m (tall) | right per 100 m (tall) | overhead per 100 m');
for (const z of Object.keys(zones).sort((a, b) => order.indexOf(a) - order.indexOf(b))) { const Z = zones[z], k = 100 / Z.len;
  console.log([z, Z.len.toFixed(0), (Z.len / 63).toFixed(1), (Z.L * k).toFixed(1) + ' (' + (Z.tallL * k).toFixed(1) + ')', (Z.Rt * k).toFixed(1) + ' (' + (Z.tallR * k).toFixed(1) + ')', (Z.over * k).toFixed(1)].join(' | ')); }
