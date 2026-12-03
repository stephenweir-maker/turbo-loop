// In-game look of a racer on Gull Cove through the game's own chase camera (soft renderer).
// node design/racercam.js <id> <out-prefix> [s1,s2,...] [W H]
const R = require('./softrender2.js'); const THREE = require('./mini3.js').THREE; const fs = require('fs');
const { buildRacer } = require('../racers.js');
const id = process.argv[2] || 'jawbreaker', out = process.argv[3] || '/tmp/rc', W = +(process.argv[5] || 960), H = +(process.argv[6] || 540);
const ss = (process.argv[4] || '12,140,420').split(',').map(Number);
const racer = buildRacer(id, THREE); R.scene.add(racer);
for (const s0 of ss) {
  const tr = R.track, L = tr.L, s = ((s0 % L) + L) % L, i = Math.round(s / tr.step) % R.N, p = R.S[i];
  const y = tr.groundAt(i, 0, p.s); racer.position.set(p.x, y, p.z); racer.rotation.set(0, -p.a, 0); R.animate(0);
  const buf = R.render(R.chase(s, 0), W, H, {}); fs.writeFileSync(`${out}_${s0}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf]));
}
console.log('ok');
