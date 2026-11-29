// Round 46: renderer.info-style estimate of the main-pass cost per chase view (draw calls and triangles after frustum culling,
// the way three r128 does it: plain meshes by their bounding sphere, 300 m chunks of instanced props by their own sphere, and
// any other InstancedMesh always drawn, as r128 never culls an InstancedMesh by default). Shadow pass not counted.
// node design/r46_drawcost.js s1,s2,...   (chase camera 6.55 m behind / 3.35 m up along the road, vfov 58, 16:9, far 2400)
const R = require('./softrender2.js'), { THREE, mul } = require('./mini3.js'); const tr = R.track, S = tr.S, DEG = Math.PI / 180;
const ss = (process.argv[2] || '').split(',').filter(Boolean).map(Number); const items = [];
function walk(o, M) { if (!o.visible) return; const MM = mul(M, o.localM()); const g = o.geometry;
  if ((o instanceof THREE.Mesh) && g && g.attributes && g.attributes.position) { const P = g.attributes.position.array, n = P.length / 3, tris = g.index ? g.index.array.length / 3 : n / 3;
    if (o instanceof THREE.InstancedMesh) { const chunk = o.frustumCulled && g.boundingSphere && g.boundingSphere.radius > 0; items.push({ always: !chunk, c: chunk ? [g.boundingSphere.center.x, g.boundingSphere.center.y, g.boundingSphere.center.z] : null, r: chunk ? g.boundingSphere.radius : 0, tris: tris * o.count }); }
    else { let cx = 0, cy = 0, cz = 0; const W = []; for (let k = 0; k < n; k++) { const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2]; const wx = MM[0] * x + MM[1] * y + MM[2] * z + MM[3], wy = MM[4] * x + MM[5] * y + MM[6] * z + MM[7], wz = MM[8] * x + MM[9] * y + MM[10] * z + MM[11]; W.push(wx, wy, wz); cx += wx; cy += wy; cz += wz; }
      cx /= n; cy /= n; cz /= n; let r = 0; for (let k = 0; k < n; k++) r = Math.max(r, Math.hypot(W[k * 3] - cx, W[k * 3 + 1] - cy, W[k * 3 + 2] - cz)); items.push({ always: false, c: [cx, cy, cz], r, tris }); } }
  for (const c of o.children) walk(c, MM); }
walk(R.scene, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const vf = 58 * DEG, asp = 16 / 9, tv = Math.tan(vf / 2), th = tv * asp, far = 2400; let sumD = 0, sumT = 0; const rows = [];
for (const s of ss) { const i = Math.round(((s % tr.L) + tr.L) % tr.L / tr.step) % tr.N, p = S[i], q = S[Math.round(((s - 14) % tr.L + tr.L) % tr.L / tr.step) % tr.N], yaw = Math.atan2(p.z - q.z, p.x - q.x);
  const e = [p.x - Math.cos(yaw) * 6.55, p.h + 3.35, p.z - Math.sin(yaw) * 6.55], pit = -9.3 * DEG, f = [Math.cos(yaw) * Math.cos(pit), Math.sin(pit), Math.sin(yaw) * Math.cos(pit)], rt = [-Math.sin(yaw), 0, Math.cos(yaw)], up = [rt[1] * f[2] - rt[2] * f[1], rt[2] * f[0] - rt[0] * f[2], rt[0] * f[1] - rt[1] * f[0]];
  let dc = 0, tri = 0; for (const it of items) { let vis = it.always; if (!vis) { const d = [it.c[0] - e[0], it.c[1] - e[1], it.c[2] - e[2]], z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2], x = d[0] * rt[0] + d[1] * rt[1] + d[2] * rt[2], y = d[0] * up[0] + d[1] * up[1] + d[2] * up[2];
      vis = z > -it.r && z < far + it.r && Math.abs(x) - z * th < it.r * Math.hypot(1, th) && Math.abs(y) - z * tv < it.r * Math.hypot(1, tv); } if (vis) { dc++; tri += it.tris; } }
  rows.push([s, dc, Math.round(tri / 1000)]); sumD += dc; sumT += tri; }
console.log('scene: items', items.length, '(always drawn', items.filter(i => i.always).length + ')'); for (const r of rows) console.log('s', r[0], 'draw calls', r[1], 'triangles', r[2] + 'k');
if (ss.length) console.log('mean draw calls', (sumD / ss.length).toFixed(0), 'mean triangles', (sumT / ss.length / 1000).toFixed(0) + 'k');
