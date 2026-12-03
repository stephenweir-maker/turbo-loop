// Round 54: main-pass draw calls and triangles per chase view, per section, with the round 46 method (design/r46_drawcost.js:
// frustum culling as three.js r128 does it: plain meshes by their bounding sphere, chunked instanced sets by their own sphere,
// any other InstancedMesh always drawn; shadow pass not counted), one view every 25 m round the lap (116 views), grouped by zone.
// Also counts Points and Sprites (r128 draws each as one call, culled by its sphere), which r46_drawcost skipped.
//   node design/r54_cost.js [out.json]          (WORLD_FILE=world_v15_pre_r54.js GAME_FILE=game_v17_pre_r54.html for "before")
const R = require('./softrender2.js'), { THREE, mul } = require('./mini3.js'); const fs = require('fs'); const tr = R.track, S = tr.S, DEG = Math.PI / 180, W = R.WORLD;
const items = [];
function sphereOf(P, n, MM) { let cx = 0, cy = 0, cz = 0; const Wp = new Float64Array(n * 3);
  for (let k = 0; k < n; k++) { const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2]; const wx = MM[0] * x + MM[1] * y + MM[2] * z + MM[3], wy = MM[4] * x + MM[5] * y + MM[6] * z + MM[7], wz = MM[8] * x + MM[9] * y + MM[10] * z + MM[11]; Wp[k * 3] = wx; Wp[k * 3 + 1] = wy; Wp[k * 3 + 2] = wz; cx += wx; cy += wy; cz += wz; }
  cx /= n; cy /= n; cz /= n; let r = 0; for (let k = 0; k < n; k++) r = Math.max(r, Math.hypot(Wp[k * 3] - cx, Wp[k * 3 + 1] - cy, Wp[k * 3 + 2] - cz)); return { c: [cx, cy, cz], r }; }
function walk(o, M) { if (!o.visible) return; const MM = mul(M, o.localM()); const g = o.geometry;
  if ((o instanceof THREE.Mesh) && g && g.attributes && g.attributes.position) { const P = g.attributes.position.array, n = P.length / 3, tris = g.index ? g.index.array.length / 3 : n / 3;
    if (o instanceof THREE.InstancedMesh) { const chunk = o.frustumCulled && g.boundingSphere && g.boundingSphere.radius > 0; items.push({ always: !chunk, c: chunk ? [g.boundingSphere.center.x, g.boundingSphere.center.y, g.boundingSphere.center.z] : null, r: chunk ? g.boundingSphere.radius : 0, tris: tris * o.count, name: 'inst' }); }
    else if (n) { const s = sphereOf(P, n, MM); items.push({ always: o.frustumCulled === false, c: s.c, r: s.r, tris }); } }
  else if (THREE.Points && (o instanceof THREE.Points) && g && g.attributes && g.attributes.position) { const P = g.attributes.position.array, n = P.length / 3; if (n) { const s = sphereOf(P, n, MM); items.push({ always: o.frustumCulled === false, c: s.c, r: s.r, tris: 0, pts: n }); } }
  else if (o instanceof THREE.Sprite) items.push({ always: false, c: [MM[3], MM[7], MM[11]], r: Math.max(o.scale.x, o.scale.y) * 0.71, tris: 2 });
  for (const c of o.children) walk(c, MM); }
walk(R.scene, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const vf = 58 * DEG, asp = 16 / 9, tv = Math.tan(vf / 2), th = tv * asp, far = 2400;
const rows = [], byZone = {};
for (let s = 0; s < tr.L; s += 25) { const i = Math.round(((s % tr.L) + tr.L) % tr.L / tr.step) % tr.N, p = S[i], q = S[Math.round(((s - 14) % tr.L + tr.L) % tr.L / tr.step) % tr.N], yaw = Math.atan2(p.z - q.z, p.x - q.x);
  const e = [p.x - Math.cos(yaw) * 6.55, p.h + 3.35, p.z - Math.sin(yaw) * 6.55], pit = -9.3 * DEG, f = [Math.cos(yaw) * Math.cos(pit), Math.sin(pit), Math.sin(yaw) * Math.cos(pit)], rt = [-Math.sin(yaw), 0, Math.cos(yaw)], up = [rt[1] * f[2] - rt[2] * f[1], rt[2] * f[0] - rt[0] * f[2], rt[0] * f[1] - rt[1] * f[0]];
  let dc = 0, tri = 0; for (const it of items) { let vis = it.always; if (!vis) { const d = [it.c[0] - e[0], it.c[1] - e[1], it.c[2] - e[2]], z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2], x = d[0] * rt[0] + d[1] * rt[1] + d[2] * rt[2], y = d[0] * up[0] + d[1] * up[1] + d[2] * up[2];
      vis = z > -it.r && z < far + it.r && Math.abs(x) - z * th < it.r * Math.hypot(1, th) && Math.abs(y) - z * tv < it.r * Math.hypot(1, tv); } if (vis) { dc++; tri += it.tris; } }
  const zone = W.zoneOf(s); rows.push({ s, zone, calls: dc, tris: tri }); const z = byZone[zone] || (byZone[zone] = { n: 0, calls: 0, tris: 0, maxCalls: 0, maxTris: 0 }); z.n++; z.calls += dc; z.tris += tri; z.maxCalls = Math.max(z.maxCalls, dc); z.maxTris = Math.max(z.maxTris, tri); }
const zones = {}; for (const [k, z] of Object.entries(byZone)) zones[k] = { n: z.n, calls: +(z.calls / z.n).toFixed(1), tris: Math.round(z.tris / z.n), maxCalls: z.maxCalls, maxTris: z.maxTris };
const all = { n: rows.length, calls: +(rows.reduce((a, r) => a + r.calls, 0) / rows.length).toFixed(1), tris: Math.round(rows.reduce((a, r) => a + r.tris, 0) / rows.length), maxCalls: Math.max(...rows.map(r => r.calls)), maxTris: Math.max(...rows.map(r => r.tris)) };
const out = { scene: { items: items.length, always: items.filter(i => i.always).length, meshes: R.DRAWSTATS }, zones, all, rows };
console.log(JSON.stringify({ scene: out.scene, all, zones }, null, 1));
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
