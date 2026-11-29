// every chunked InstancedMesh must contain all of its instances' vertices inside its bounding sphere (else three.js
// would cull a chunk that is on screen, and props would pop in and out)
const R = require('./softrender2.js'); const THREE = require('./mini3.js').THREE; let bad = 0, chunks = 0, verts = 0;
R.scene.traverse(o => { if (!(o instanceof THREE.InstancedMesh) || !o.frustumCulled || !o.geometry.boundingSphere) return; chunks++; const bs = o.geometry.boundingSphere, P = o.geometry.attributes.position.array;
  for (let j = 0; j < o.count; j++) { const m = o.mats[j]; if (!m) continue; for (let i = 0; i < P.length; i += 3) { const x = m[0] * P[i] + m[1] * P[i + 1] + m[2] * P[i + 2] + m[3], y = m[4] * P[i] + m[5] * P[i + 1] + m[6] * P[i + 2] + m[7], z = m[8] * P[i] + m[9] * P[i + 1] + m[10] * P[i + 2] + m[11]; verts++;
    if (Math.hypot(x - bs.center.x, y - bs.center.y, z - bs.center.z) > bs.radius + 1e-3) bad++; } } });
console.log(`SPHERECHECK chunks ${chunks}, vertices ${verts}, outside their sphere ${bad}`); process.exit(bad ? 1 : 0);
