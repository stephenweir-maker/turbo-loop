// Racer studio renders with the soft renderer (no WebGL needed).
// node design/studio.js <ids|all> <views> [W H]   views from: front,back,side,side2,persp,rear34,chase
// writes /tmp/st_<id>_<view>.ppm and /tmp/st_index.json; compose with design/racersheet.py
const R = require('./softrender2.js'); const THREE = require('./mini3.js').THREE; const fs = require('fs');
const { buildRacer, RACER_IDS } = require('../racers.js');
const O = [0, 900, 0]; // studio high above the island, away from everything
const studio = new THREE.Group(); studio.position.set(...O); R.scene.add(studio);
const WALL = +(process.env.WALL || 0xc9c9cd);
const back = new THREE.Mesh(new THREE.BoxGeometry(80, 50, 80), new THREE.MeshBasicMaterial({ color: WALL, side: THREE.BackSide })); back.position.y = 24.9; studio.add(back);
const floor = new THREE.Mesh(new THREE.BoxGeometry(80, 0.2, 80), new THREE.MeshLambertMaterial({ color: (+(process.env.FLOOR||0xb4b4b8)) })); floor.position.y = -0.1; studio.add(floor);
const ids = (process.argv[2] || 'jawbreaker') === 'all' ? RACER_IDS : (process.argv[2] || 'jawbreaker').split(',');
const vnames = (process.argv[3] || 'front,back,side,side2,persp').split(',');
const W = +(process.argv[4] || 640), H = +(process.argv[5] || 420), d = 6.4;
const VIEWS = { front: [d, 0.9, 0], back: [-d, 1.4, 0], side: [0, 0.9, d], side2: [0, 0.9, -d], persp: [d * 0.72, 2.2, d * 0.62], rear34: [-d * 0.7, 2.0, d * 0.65], chase: [-5.2, 2.3, 0] };
const index = [];
for (const id of ids) {
  const racer = buildRacer(id, THREE); studio.add(racer); R.animate(0);
  let tris = 0, meshes = 0; racer.traverse(o => { if (o.isMesh || o.geometry) { meshes++; const g = o.geometry; tris += g.index ? g.index.array.length / 3 : g.attributes.position.array.length / 9; } });
  const c = [O[0], O[1] + 0.85 * racer.scale.x, O[2]];
  for (const vn of vnames) { const o = VIEWS[vn]; const k = vn === 'chase' ? 1 : racer.scale.x;
    const hd = [c[0] - 0.3 * racer.scale.x, O[1] + 1.65 * racer.scale.x, c[2]];
    const v = vn === 'face' ? { ex: hd[0] + 2.3, ey: hd[1] + 0.25, ez: hd[2] + 1.0, tx: hd[0], ty: hd[1] - 0.05, tz: hd[2], fov: 30 } : vn === 'chase' ? { ex: c[0] + o[0], ey: c[1] + o[1], ez: c[2], tx: c[0] + 3, ty: c[1] + 0.2, tz: c[2], fov: 55 }
      : { ex: c[0] + o[0] * k, ey: c[1] + o[1] * k, ez: c[2] + o[2] * k, tx: c[0], ty: c[1] - 0.05, tz: c[2], fov: 34 };
    const buf = R.render(v, W, H, {}); const f = `/tmp/st_${id}_${vn}.ppm`; fs.writeFileSync(f, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf])); }
  const u = racer.userData; index.push({ id, name: u.name, animal: u.animal, kart: u.kartName, cls: u.cls, meshes, tris, views: vnames });
  studio.remove(racer);
}
fs.writeFileSync('/tmp/st_index.json', JSON.stringify(index)); console.log(index.map(i => `${i.id}: ${i.meshes} meshes, ${i.tris} tris`).join('\n'));
