// Round 46: seconds each landmark is inside the chase-camera frame on the bot's first lap (rocket start), and inside the
// lighthouse turn itself (seg 17 now; the round-45 scan in /tmp/r45/landmarks.js had no in-turn count). Occlusion ignored.
// node design/r46_landmarks.js [turnSeg=17]
const R = require('./softrender2.js'); const SIM = require('../sim.js'); const { T } = SIM; const tr = R.track, S = tr.S, W = R.WORLD;
const M = SIM.TRACK_POINTS.marks.map(m => m * tr.L / SIM.TRACK_POINTS.total), seg = +(process.argv[2] || 17), ts0 = M[seg], ts1 = M[seg + 1];
const wp = W.W.wheel.position, LM = { lighthouse: { x: W.LH.x, z: W.LH.z, y0: W.terrainH(W.LH.x, W.LH.z), h: 40 }, ferris_wheel: { x: wp.x, z: wp.z, y0: 0, h: wp.y * 2 }, aqueduct_mid: { x: 330, z: -642, y0: 10, h: 33 } };
const k = SIM.createKart(tr), bot = SIM.createBot(); const i0 = Math.round(4 / tr.step), p = S[i0]; Object.assign(k, { x: p.x, z: p.z, y: tr.groundAt(i0, 0, p.s), heading: p.a, travel: p.a, idx: i0, prevS: p.s, safeS: p.s, lat: 0 }); k.boostT = 1.2; k.boostMul = T.boostMul; k.speed = 8;
const res = {}; for (const n in LM) res[n] = { s: 0, inTurn: 0, maxH: 0 }; let turnT = 0;
let yaw = k.travel; const vf = 57 * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * 16 / 9);
for (let f = 1; f < 60 * 70 && k.lap < 1; f++) { SIM.stepKart(k, SIM.botInput(bot, k, tr), tr, T.dt); yaw += SIM.angDiff(k.travel + k.omega * 0.143, yaw) * Math.min(1, T.dt * 7);
  const ex = k.x - Math.cos(yaw) * 6.55, ez = k.z - Math.sin(yaw) * 6.55, sk = S[k.idx].s, inT = sk >= ts0 && sk < ts1; if (inT) turnT += T.dt;
  for (const n in LM) { const L = LM[n]; const dx = L.x - ex, dz = L.z - ez, d = Math.hypot(dx, dz); const b = SIM.angDiff(Math.atan2(dz, dx), yaw); if (Math.abs(b) < hf / 2 * 0.95 && d < 1800) { res[n].s += T.dt; if (inT) res[n].inTurn += T.dt; res[n].maxH = Math.max(res[n].maxH, L.h / (d * Math.cos(b)) / (2 * Math.tan(vf / 2)) * 100); } } }
console.log('lap', k.t.toFixed(1), 's; lighthouse turn (seg ' + seg + ') lasts', turnT.toFixed(2), 's');
for (const n in res) console.log(n, 'in frame', res[n].s.toFixed(1), 's of the lap |', res[n].inTurn.toFixed(2), 's inside the lighthouse turn | biggest', res[n].maxH.toFixed(0) + '% of frame height');
