// Round 50: 8-kart, 3-lap races with items, the way game.html runs them (CPU line followers, formation governor, avoid,
// bumps, coins, items host step). The player slot is the planner bot ('bot'), a CPU-pace line follower ('line') or a
// slowed follower ('line x0.97'); it uses items with the CPU rules (a player who uses items sensibly).
// Prints hits per racer, Title Shots, item use, stuck karts, respawns, and the field measure of round 45 (a rival 4-70 m
// ahead = in view). node design/r50_race.js [races] [kind] [items 0|1]
const SIM = require('../sim.js'); const { T } = SIM; const { RACING_LINE } = require('../racingline.js'); const C = require('../coins.js'); const ITEMS = require('../items.js');
const tr = SIM.buildCourse(), S = tr.S, N = S.length;
const LANE = [-3.0, 2.4, -1.1, 3.5, 0.8, -2.2, 1.35], TGT = [55, 40, 26, 13, 0, -14, -30], MS = [2.2, 1, 2.2, 1, 1.4, 1, 2.2], PM = 1.4;
const mk = (s0, lat) => { const k = SIM.createKart(tr), i = Math.round(s0 / tr.step) % N, p = S[i]; Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, y: tr.groundAt(i, lat, p.s), heading: p.a, travel: p.a, idx: i, prevS: p.s, safeS: p.s, lat, vmaxMul: 1, coins: 0 }); return k; };
function race(seed, kind, withItems, opts = {}) {
  const R = ITEMS.rng(seed), P = mk(4, 0), bot = SIM.createBot(), pc = SIM.createCPU({ off: 0.3, wob: 0.3, ph: 2 }), mulP = kind === 'line x0.97' ? 0.97 : 1;
  const riv = LANE.map((l, n) => ({ k: mk(8 + (3 - Math.floor(n / 2)) * 7 + (n % 2) * 2.5, n % 2 ? 2.6 : -2.6), c: SIM.createCPU({ off: l, wob: 0.8, ph: n * 1.7 }), st: R(), fin: null }));
  P.boostT = 1.2; P.boostMul = T.boostMul; P.speed = 8; for (const r of riv) if (r.st < 0.75) { r.k.boostT = r.st < 0.35 ? 1.2 : 0.5; r.k.boostMul = T.boostMul; r.k.speed = 8; }
  const K = [P, ...riv.map(r => r.k)], AV = [{ k: P, c: null }, ...riv.map(r => ({ k: r.k, c: r.c }))], prog = k => k.lap * tr.L + S[k.idx].s;
  const coins = C.buildCoins(tr); const IS = ITEMS.create(tr, 8, { cpu: [true, true, true, true, true, true, true, true], laps: 3 });
  let f = 0, view = 0, near = 0, lapView = [0, 0, 0], lapT = [0, 0, 0], longestAlone = 0, curAlone = 0, resp = 0, stuck = 0, pFin = null, errors = 0; const lastP = K.map(prog), still = K.map(() => 0);
  const ev = {}; const hitsBy = {};
  for (; f < 60 * 260; f++) {
    SIM.cpuAvoid(AV, tr); P.vmaxMul = C.coinMul(P) * mulP;
    const inp = kind === 'bot' ? SIM.botInput(bot, P, tr) : SIM.cpuInput(pc, P, tr, RACING_LINE); SIM.stepKart(P, inp, tr, T.dt); for (const e of P.events) if (e === 'splash') resp++; P.events.length = 0;
    riv.forEach((r, n) => { const k = r.k; k.vmaxMul += ((pFin == null ? SIM.formationMul(prog(k) - prog(P), TGT[n]) : 1) * C.coinMul(k) - k.vmaxMul) * 0.02;
      SIM.stepKart(k, SIM.cpuInput(r.c, k, tr, RACING_LINE), tr, T.dt); for (const e of k.events) { if (e === 'splash') resp++; if (e === 'tram' || e === 'wave' || e === 'splash') C.coinLose(k); } k.events.length = 0; if (k.lap >= 3 && r.fin == null) r.fin = k.t; });
    SIM.bumpKarts([{ k: P, m: PM, r: 0.9 }, ...riv.map((q, n) => ({ k: q.k, m: MS[n], r: MS[n] > 2 ? 1.05 : MS[n] > 1 ? 0.9 : 0.82 }))]);
    C.coinStep(coins, K.map(k => ({ k })), tr, T.dt);
    if (withItems) { try { for (const e of ITEMS.step(IS, K, tr, T.dt, R, null)) { ev[e.type] = (ev[e.type] || 0) + 1; if (e.type === 'hit') hitsBy[e.item] = (hitsBy[e.item] || 0) + 1; } if (opts.tick) opts.tick(IS, K, f); } catch (e) { errors++; if (errors < 3) console.log('ERR', e.stack); } }
    if (P.lap >= 3 && pFin == null) pFin = P.t;
    // stuck: a racing kart that has not moved 5 m along the lap in 6 s
    if (f % 60 === 0) K.forEach((k, j) => { const p = prog(k); if (k.lap < 3 && p - lastP[j] < 5) { still[j]++; if (still[j] >= 6) stuck++; } else still[j] = 0; lastP[j] = p; });
    if (pFin == null) { const gaps = riv.map(r => prog(r.k) - prog(P)); const v = gaps.some(g => g > 4 && g < 70), nr = gaps.some(g => Math.abs(g) < 15);
      if (v) view++; if (nr) near++; if (!v && !nr) { curAlone++; longestAlone = Math.max(longestAlone, curAlone); } else curAlone = 0; const L = Math.min(2, P.lap); lapT[L]++; if (v) lapView[L]++; }
    if (pFin != null && riv.every(r => r.fin != null)) break; }
  const raceF = lapT[0] + lapT[1] + lapT[2], place = 1 + riv.filter(r => r.fin != null && r.fin < pFin).length;
  return { seed, kind, items: withItems, raceS: +(pFin || 0).toFixed(1), allFinished: pFin != null && riv.every(r => r.fin != null), inView: +(view / raceF * 100).toFixed(1), byLap: lapView.map((x, i) => Math.round(x / Math.max(1, lapT[i]) * 100)),
    near15: +(near / raceF * 100).toFixed(0), longestAloneS: +(longestAlone / 60).toFixed(1), place, hits: IS.ks.map(k => k.hits), hitsMean: IS.ks.reduce((a, k) => a + k.hits, 0) / 8, titles: IS.stats.titles, titleHits: IS.stats.titleHits,
    picks: IS.stats.picks, uses: IS.stats.uses, hitBy: hitsBy, blocks: IS.stats.blocks, steals: IS.stats.steals, boxes: IS.stats.boxes, full: IS.stats.full, resp, stuck, errors, ev, lapsP: P.lapTimes.map(t => +t.toFixed(1)) };
}
if (require.main === module) {
  const n = +(process.argv[2] || 3), kind = process.argv[3] || 'line', it = process.argv[4] !== '0'; const all = [];
  for (let s = 1; s <= n; s++) { const r = race(s * 7919, kind, it); all.push(r); console.log(JSON.stringify(r)); }
  const m = a => (a.reduce((x, y) => x + y, 0) / a.length);
  console.log('SUMMARY', kind, 'items', it, 'races', n, 'hits/racer mean', m(all.map(r => r.hitsMean)).toFixed(2), 'min racer', Math.min(...all.flatMap(r => r.hits)), 'max racer', Math.max(...all.flatMap(r => r.hits)),
    'titles/race', m(all.map(r => r.titles)).toFixed(2), 'max', Math.max(...all.map(r => r.titles)), 'inView %', m(all.map(r => r.inView)).toFixed(1), 'stuck', all.reduce((a, r) => a + r.stuck, 0), 'resp', all.reduce((a, r) => a + r.resp, 0), 'errors', all.reduce((a, r) => a + r.errors, 0), 'allFinished', all.every(r => r.allFinished));
}
module.exports = { race };
