// Round 48: fixed viewpoints for the Knockout Cove before/after sheet, through the game's chase camera (soft renderer),
// with the player's racer (Haymaker) in frame. The start view is the real starting grid (player at the back, the 7 rivals ahead).
// node design/r48_views.js <out-prefix> [W H]       (WORLD_FILE=world_v12_pre_r48.js GAME_FILE=game_v11_pre_r48.html for "before")
const R = require('./softrender2.js'); const THREE = require('./mini3.js').THREE; const fs = require('fs');
const { buildRacer } = require('../racers.js'); const SIM = require('../sim.js');
const out = process.argv[2] || '/tmp/r48v', W = +(process.argv[3] || 640), H = +(process.argv[4] || 360);
const tr = R.track, S = tr.S, N = S.length, FM = tr.feat.marks, AT = FM.at, CAVE0 = R.WORLD.CAVE0;
const VIEWS = [
  ['start', 'start grid (the first second)', 4, 0, { grid: true }],
  ['straight', 'start straight, 2 s in', 70, -2],
  ['piazza', 'into the piazza', 430, -4],
  ['hill', 'hill town, under the aqueduct', 1140, 0],
  ['cliff', 'clifftop and the lighthouse', 1625, 0],
  ['cave', 'the dive to the cave mouth', 1960, 0],
  ['beach', 'beach boardwalk', FM.touch + 60, 0],
  ['causeway', 'causeway, back to the line', 2795, 0]];
const mk = (s0, lat) => { const k = SIM.createKart(tr), i = Math.round((((s0 % tr.L) + tr.L) % tr.L) / tr.step) % N, p = S[i]; Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, y: tr.groundAt(i, lat, p.s), heading: p.a, travel: p.a, idx: i }); return k; };
const place = (m, k) => { m.position.set(k.x, k.y, k.z); m.rotation.set(0, -k.heading, 0); };
const player = buildRacer('haymaker', THREE); R.scene.add(player);
const IDS = ['moss', 'nova', 'dunkley', 'fennec', 'bristle', 'thistle', 'dusty'], riv = IDS.map(id => buildRacer(id, THREE)); for (const m of riv) { m.visible = false; R.scene.add(m); }
const list = [];
for (const [name, label, s, lat, o] of VIEWS) {
  const k = mk(s, lat); place(player, k);
  riv.forEach((m, n) => { m.visible = !!(o && o.grid); if (m.visible) place(m, mk(8 + (3 - Math.floor(n / 2)) * 7 + (n % 2) * 2.5, n % 2 ? 2.6 : -2.6)); });
  R.animate(5); const buf = R.render(R.chase(s, lat), W, H, { shadowR: 110 });
  fs.writeFileSync(`${out}_${name}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf])); list.push({ name, label, s: Math.round(((s % tr.L) + tr.L) % tr.L), zone: R.WORLD.zoneOf(s) }); console.log(name, Math.round(s));
}
fs.writeFileSync(out + '_views.json', JSON.stringify(list));
