// Round 45 expert track diagnosis, full-field probe (read-only): how much of a 3-lap race has a rival in view?
// Player variants: planner bot (best line), CPU-pace line follower, 3 % and 7 % slower. Rivals as game.html (governor, avoid, bumps).
// "In view" = a rival 4-70 m ahead of the player along the lap (on screen ahead in the chase camera); "near" = within 15 m either way.
// node design/r45_field.js
const SIM = require('../sim.js'); const { T } = SIM; const { RACING_LINE } = require('../racingline.js');
const tr = SIM.buildCourse(), S = tr.S, N = S.length;
const LANE = [-3.0, 2.4, -1.1, 3.5, 0.8, -2.2, 1.35], TGT = [55, 40, 26, 13, 0, -14, -30];
const mk = (s0, lat) => { const k = SIM.createKart(tr), i = Math.round(s0 / tr.step) % N, p = S[i]; Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, y: tr.groundAt(i, lat, p.s), heading: p.a, travel: p.a, idx: i, prevS: p.s, safeS: p.s, lat, vmaxMul: 1 }); return k; };
function race(kind, mulP) {
  const P = mk(4, 0), bot = SIM.createBot(), pc = SIM.createCPU({ off: 0.3, wob: 0.3, ph: 2 }); P.vmaxMul = mulP || 1;
  const riv = LANE.map((l, n) => ({ k: mk(8 + (3 - Math.floor(n / 2)) * 7 + (n % 2) * 2.5, n % 2 ? 2.6 : -2.6), c: SIM.createCPU({ off: l, wob: 0.8, ph: n * 1.7 }), st: [0.2, 0.5, 0.9, 0.1, 0.6, 0.3, 0.8][n] }));
  P.boostT = 1.2; P.boostMul = T.boostMul; P.speed = 8; for (const r of riv) if (r.st < 0.75) { r.k.boostT = r.st < 0.35 ? 1.2 : 0.5; r.k.boostMul = T.boostMul; r.k.speed = 8; }
  const AV = [{ k: P, c: null }, ...riv.map(r => ({ k: r.k, c: r.c }))], prog = k => k.lap * tr.L + S[k.idx].s;
  let f = 0, view = 0, near = 0, alone = 0, lapView = [0, 0, 0], lapT = [0, 0, 0], longestAlone = 0, curAlone = 0, contacts = 0;
  for (; f < 60 * 200 && P.lap < 3; f++) {
    SIM.cpuAvoid(AV, tr); const inp = kind === 'bot' ? SIM.botInput(bot, P, tr) : SIM.cpuInput(pc, P, tr, RACING_LINE); SIM.stepKart(P, inp, tr, T.dt); P.events.length = 0;
    riv.forEach((r, n) => { r.k.vmaxMul += (SIM.formationMul(prog(r.k) - prog(P), TGT[n]) - r.k.vmaxMul) * 0.02; SIM.stepKart(r.k, SIM.cpuInput(r.c, r.k, tr, RACING_LINE), tr, T.dt); r.k.events.length = 0; });
    const hits = SIM.bumpKarts([{ k: P, m: 1, r: 0.82 }, ...riv.map(r => ({ k: r.k, m: 1.4, r: 0.9 }))]); contacts += hits.filter(h => h[0] === 0).length;
    const gaps = riv.map(r => prog(r.k) - prog(P)); const v = gaps.some(g => g > 4 && g < 70), nr = gaps.some(g => Math.abs(g) < 15);
    if (v) view++; if (nr) near++; if (!v && !nr) { alone++; curAlone++; longestAlone = Math.max(longestAlone, curAlone); } else curAlone = 0;
    const L = Math.min(2, P.lap); lapT[L]++; if (v) lapView[L]++;
  }
  const place = 1 + riv.filter(r => prog(r.k) > prog(P)).length;
  return { kind: kind + (mulP ? ' x' + mulP : ''), raceS: (f / 60).toFixed(1), inView: (view / f * 100).toFixed(0) + '%', byLap: lapView.map((x, i) => (x / Math.max(1, lapT[i]) * 100).toFixed(0) + '%').join('/'), near15: (near / f * 100).toFixed(0) + '%', longestAloneS: (longestAlone / 60).toFixed(1), contacts, place };
}
for (const [k, m] of [['bot', 0], ['line', 1], ['line', 0.97], ['line', 0.93]]) console.log(JSON.stringify(race(k, m)));
