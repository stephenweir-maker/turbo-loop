// Round 52: every racer from behind through the game's own chase camera on Knockout Cove (soft renderer, phone size 844x390).
//   node design/r52_chase.js <out-prefix> [s] [ids] [W H]   -> <prefix>_<id>.ppm
const R = require('./softrender2.js'); const THREE = require('./mini3.js').THREE; const fs = require('fs');
const { buildRacer, RACER_IDS } = require('../racers.js');
const out = process.argv[2] || '/tmp/r52c', s0 = +(process.argv[3] || 140), ids = process.argv[4] && process.argv[4] !== 'all' ? process.argv[4].split(',') : RACER_IDS, W = +(process.argv[5] || 844), H = +(process.argv[6] || 390);
const tr = R.track, L = tr.L, s = ((s0 % L) + L) % L, i = Math.round(s / tr.step) % R.N, p = R.S[i], y = tr.groundAt(i, 0, p.s);
for (const id of ids) { const racer = buildRacer(id, THREE); R.scene.add(racer); racer.position.set(p.x, y, p.z); racer.rotation.set(0, -p.a, 0); R.animate(0);
  const buf = R.render(R.chase(s, 0), W, H, {}); fs.writeFileSync(`${out}_${id}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf])); R.scene.remove(racer); console.log(id); }
