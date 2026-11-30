// Rivals on Gull Cove through the game's chase camera (soft renderer): the starting grid, then the pack after N seconds of racing.
// node design/gridcam.js <out-prefix> [seconds,...] [W H]
const R = require('./softrender2.js'); const THREE = require('./mini3.js').THREE; const fs = require('fs');
const { buildRacer } = require('../racers.js'); const SIM = require('../sim.js'); const { RACING_LINE } = require('../racingline.js');
const out = process.argv[2] || '/tmp/grid', W = +(process.argv[4] || 960), H = +(process.argv[5] || 540), secs = (process.argv[3] || '0,8').split(',').map(Number);
const tr = SIM.buildCourse(), S = tr.S, N = S.length, IDS = ['moss', 'nova', 'dunkley', 'fennec', 'bristle', 'thistle', 'dusty'], LANE = [-3.0, 2.4, -1.1, 3.5, 0.8, -2.2, 1.35], TGT = [55, 40, 26, 13, 0, -14, -30];
const mk = (s0, lat) => { const k = SIM.createKart(tr), i = Math.round(s0 / tr.step) % N, p = S[i]; Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, heading: p.a, travel: p.a, idx: i, prevS: p.s, safeS: p.s, lat, vmaxMul: 1 }); return k; };
const P = mk(4, 0), pc = SIM.createCPU({ off: 0.3, wob: 0.3, ph: 2 }); P.vmaxMul = 0.985;
const riv = IDS.map((id, n) => ({ m: buildRacer(id, THREE), k: mk(8 + (3 - Math.floor(n / 2)) * 7 + (n % 2) * 2.5, n % 2 ? 2.6 : -2.6), c: SIM.createCPU({ off: LANE[n], wob: 0.8, ph: n * 1.7 }) }));
const player = buildRacer('haymaker', THREE); R.scene.add(player); for (const r of riv) R.scene.add(r.m);
const AV = [{ k: P, c: null }, ...riv.map(r => ({ k: r.k, c: r.c }))], prog = k => k.lap * tr.L + S[k.idx].s; let f = 0;
const place = (m, k) => { m.position.set(k.x, k.y, k.z); m.rotation.set(k.mode === 'drift' ? -k.driftDir * 0.05 : 0, -k.heading, 0); };
for (const sec of secs) {
  for (; f < sec * 60; f++) { SIM.cpuAvoid(AV, tr); SIM.stepKart(P, SIM.cpuInput(pc, P, tr, RACING_LINE), tr, SIM.T.dt); P.events.length = 0;
    riv.forEach((r, n) => { r.k.vmaxMul += (SIM.formationMul(prog(r.k) - prog(P), TGT[n]) - r.k.vmaxMul) * 0.02; SIM.stepKart(r.k, SIM.cpuInput(r.c, r.k, tr, RACING_LINE), tr, SIM.T.dt); r.k.events.length = 0; });
    SIM.bumpKarts([{ k: P, m: 1.4, r: 0.9 }, ...riv.map(r => ({ k: r.k, m: 1.4, r: 0.9 }))]); }
  place(player, P); for (const r of riv) place(r.m, r.k); R.animate(0);
  const s = S[P.idx].s, buf = R.render(R.chase(s, P.lat), W, H, {}); fs.writeFileSync(`${out}_${sec}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf]));
  const pl = 1 + riv.filter(r => prog(r.k) > prog(P)).length; console.log(`t=${sec}s s=${s.toFixed(0)} place ${pl} gaps`, riv.map(r => (prog(r.k) - prog(P)).toFixed(0)).join(' '));
}
