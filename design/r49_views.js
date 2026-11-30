// Round 49: fixed chase views for the quick-wins before/after sheet (cave entry, cave middle, sea window, cave exit, hill hairpin,
// hill road, clifftop straight), through the game's chase camera (soft renderer), Haymaker in frame. Same camera as r48_views.js.
// node design/r49_views.js <out-prefix> [W H]       (WORLD_FILE=world_v13_pre_r49.js GAME_FILE=game_v12_pre_r49.html for "before")
const R = require('./softrender2.js'); const THREE = require('./mini3.js').THREE; const fs = require('fs');
const { buildRacer } = require('../racers.js'); const SIM = require('../sim.js');
const out = process.argv[2] || '/tmp/r49v', W = +(process.argv[3] || 640), H = +(process.argv[4] || 360);
const tr = R.track, S = tr.S, N = S.length, FM = tr.feat.marks, AT = FM.at, C0 = R.WORLD.CAVE0, C1 = R.WORLD.CAVE1;
const VIEWS = [
  ['cave_entry', 'cave entry', C0 + 6, 3],
  ['cave_mid', 'cave middle, ledge lane', 2088, 7],
  ['sea_window', 'the sea window (right)', AT(21, 12) + 4, 5],
  ['cave_exit', 'cave exit', C1 - 30, 0],
  ['hill_hairpin', 'hill: approaching hairpin 2', AT(14, 0) - 62, 2],
  ['hill_road', 'hill road, between the hairpins', AT(13, 10), 0],
  ['clifftop', 'clifftop straight', AT(15, 96) - 15, 0]];
const mk = (s0, lat) => { const k = SIM.createKart(tr), i = Math.round((((s0 % tr.L) + tr.L) % tr.L) / tr.step) % N, p = S[i]; Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, y: tr.groundAt(i, lat, p.s), heading: p.a, travel: p.a, idx: i }); return k; };
const player = buildRacer('haymaker', THREE); R.scene.add(player);
const list = [];
for (const [name, label, s, lat] of VIEWS) {
  const k = mk(s, lat); player.position.set(k.x, k.y, k.z); player.rotation.set(0, -k.heading, 0);
  R.animate(5); const buf = R.render(R.chase(s, lat), W, H, { shadowR: 110 });
  fs.writeFileSync(`${out}_${name}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf])); list.push({ name, label, s: Math.round(((s % tr.L) + tr.L) % tr.L), zone: R.WORLD.zoneOf(s) }); console.log(name, Math.round(s));
}
fs.writeFileSync(out + '_views.json', JSON.stringify(list));
