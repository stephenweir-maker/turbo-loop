// Round 45 expert track diagnosis (read-only analysis, changes no game code).
// Runs the planner bot for 2 laps, logs every frame, and prints: corner list (radius, angle, seconds, drift/tier),
// straights in seconds, curvature mix, elevation profile in time, event timeline and gaps between "new things".
// node design/r45_analysis.js > /tmp/r45_analysis.txt
const SIM = require('../sim.js'); const { T } = SIM;
const tr = SIM.buildCourse(), S = tr.S, N = S.length, L = tr.L, F = tr.feat;
const SEG = SIM.TRACK_SEGS, M = SIM.TRACK_POINTS.marks.map(m => m * L / SIM.TRACK_POINTS.total), FREE = SIM.TRACK_POINTS.free;
const segLen = i => SEG[i][0] === 'S' ? (SIM.TRACK_POINTS.free && [9, 26].includes(i) ? FREE[[9, 26].indexOf(i)] : SEG[i][1]) : SEG[i][1] * Math.abs(SEG[i][2]) * Math.PI / 180;
const k = SIM.createKart(tr), bot = SIM.createBot(); const fr = [];
for (let f = 0; f < 60 * 120 && k.lap < 2; f++) {
  const inp = SIM.botInput(bot, k, tr); SIM.stepKart(k, inp, tr, T.dt);
  fr.push({ t: k.t, s: S[k.idx].s, lap: k.lap, v: k.speed, mode: k.mode, tier: k.tier, y: k.y, lat: k.lat, surf: k.surface, glide: !!k.glide, jump: !!k.jump, boost: k.boostT > 0, ev: k.events.slice() });
}
const lap2 = fr.filter(q => q.lap === 1); const t0 = lap2[0].t; lap2.forEach(q => q.tl = q.t - t0);
const lapT = lap2[lap2.length - 1].tl; console.log('lap1', k.lapTimes[0].toFixed(2), 'lap2 (flying)', (k.lapTimes[1] || lapT).toFixed(2), 's');
const tAt = s => { let best = lap2[0]; for (const q of lap2) if (Math.abs(q.s - s) < Math.abs(best.s - s)) best = q; return best.tl; };
const vAt = s => { let best = lap2[0]; for (const q of lap2) if (Math.abs(q.s - s) < Math.abs(best.s - s)) best = q; return best.v; };
// ---- segment table
console.log('\n# Segment table (turtle segments, lap 2 bot times)');
console.log('seg | type | R m | angle | len m | t_in s | dur s | drift% | max tier | v avg m/s | h in->out m');
const segRows = [];
for (let i = 0; i < SEG.length; i++) {
  const s0 = M[i], s1 = i + 1 < SEG.length ? M[i + 1] : L; const fs = lap2.filter(q => q.s >= s0 && q.s < s1);
  if (!fs.length) continue; const dur = fs[fs.length - 1].tl - fs[0].tl + T.dt; const dr = fs.filter(q => q.mode === 'drift').length / fs.length;
  const mt = Math.max(...fs.map(q => q.tier)); const va = fs.reduce((a, q) => a + q.v, 0) / fs.length;
  const row = { i, type: SEG[i][0], R: SEG[i][0] === 'A' ? SEG[i][1] : SEG[i][0] === 'C' ? SEG[i][1] + '->' + SEG[i][2] : null, ang: SEG[i][0] === 'A' ? SEG[i][2] : SEG[i][0] === 'C' ? SEG[i][3] : null, len: s1 - s0, tin: fs[0].tl, dur, dr, mt, va, h0: S[Math.round(s0 / tr.step) % N].h, h1: S[Math.round(s1 / tr.step) % N].h };
  segRows.push(row);
  console.log([i, row.type, row.R || '', row.ang || '', row.len.toFixed(0), row.tin.toFixed(1), dur.toFixed(2), (dr * 100).toFixed(0), mt, va.toFixed(1), row.h0.toFixed(1) + '->' + row.h1.toFixed(1)].join(' | '));
}
// ---- corner shapes: radius stats
const arcs = segRows.filter(r => r.type === 'A' || r.type === 'C'); // 'C' (round 46) = variable-radius corner, R0->R1
const radii = arcs.map(r => r.R); const angs = arcs.map(r => Math.abs(r.ang));
console.log('\n# Corner shapes');
console.log('arcs', arcs.length, 'radii', radii.join(','), 'mean', (radii.map(r => typeof r === 'string' ? +r.split('->')[1] : r).reduce((a, b) => a + b) / radii.length).toFixed(1), 'min', Math.min(...radii.map(r => typeof r === 'string' ? +r.split('->')[1] : r)), 'max', Math.max(...radii.map(r => typeof r === 'string' ? +r.split('->')[0] : r)));
console.log('angles', angs.join(','));
// real path curvature after Catmull smoothing: how many distinct curvature "shapes" (constant-radius vs tightening/opening)
let cvBands = { straight: 0, sweep: 0, drift: 0, tight: 0 };
for (const q of lap2) { const p = S[Math.round(q.s / tr.step) % N]; const R = 1 / Math.max(1e-6, Math.abs(p.curv)); if (R > 250) cvBands.straight += T.dt; else if (R > 110) cvBands.sweep += T.dt; else if (R > 65) cvBands.drift += T.dt; else cvBands.tight += T.dt; }
console.log('time by path radius: straight(>250 m)', cvBands.straight.toFixed(1), 's | sweeper 110-250', cvBands.sweep.toFixed(1), '| drift 65-110', cvBands.drift.toFixed(1), '| tight <65', cvBands.tight.toFixed(1));
// curvature variation within each arc (does the radius change through the corner?)
for (const r of arcs) { const s0 = M[r.i], s1 = s0 + r.len; const cs = []; for (const p of S) if (p.s > s0 + 5 && p.s < s1 - 5) cs.push(Math.abs(p.curv)); if (!cs.length) continue; const mx = Math.max(...cs), mn = Math.min(...cs); r.cvar = mx > 0 ? (mx - mn) / mx : 0; }
console.log('radius variation inside each arc (0 = constant radius):', arcs.map(r => r.i + ':' + (r.cvar || 0).toFixed(2)).join(' '));
// ---- straights in seconds
console.log('\n# Straights (path radius > 250 m for >= 0.8 s), bot lap 2');
let run = null; const straights = [];
for (const q of lap2) { const p = S[Math.round(q.s / tr.step) % N]; const st = Math.abs(p.curv) < 1 / 250; if (st && !run) run = { t0: q.tl, s0: q.s }; if (!st && run) { if (q.tl - run.t0 >= 0.8) straights.push({ ...run, t1: q.tl, s1: q.s }); run = null; } }
for (const r of straights) console.log(`s ${r.s0.toFixed(0)}-${r.s1.toFixed(0)}  t ${r.t0.toFixed(1)}-${r.t1.toFixed(1)}  ${(r.t1 - r.t0).toFixed(2)} s`);
// ---- drifts
console.log('\n# Drifts (lap 2)');
let d = null; const drifts = [];
for (const q of lap2) { if (q.mode === 'drift' && !d) d = { t0: q.tl, s0: q.s, tier: 0 }; if (d && q.mode === 'drift') d.tier = Math.max(d.tier, q.tier); if (d && q.mode !== 'drift') { d.t1 = q.tl; d.s1 = q.s; drifts.push(d); d = null; } }
for (const x of drifts) console.log(`t ${x.t0.toFixed(1)}  s ${x.s0.toFixed(0)}  ${(x.t1 - x.t0).toFixed(2)} s  tier ${x.tier}`);
const dT = drifts.reduce((a, x) => a + x.t1 - x.t0, 0); console.log('drifts', drifts.length, 'time in drift', dT.toFixed(1), 's =', (dT / lapT * 100).toFixed(0), '% of lap; tiers', [1, 2, 3].map(n => drifts.filter(x => x.tier === n).length).join('/'));
// ---- speed profile
const vs = lap2.map(q => q.v); console.log('\n# Speed: min', Math.min(...vs).toFixed(1), 'mean', (vs.reduce((a, b) => a + b) / vs.length).toFixed(1), 'max', Math.max(...vs).toFixed(1), 'm/s; frames below 85% vmax', (lap2.filter(q => q.v < 0.85 * T.vmax).length / 60).toFixed(2), 's; below 70%', (lap2.filter(q => q.v < 0.7 * T.vmax).length / 60).toFixed(2), 's');
// ---- elevation
console.log('\n# Elevation (road height every 2 s of the bot lap)');
const hs = []; for (let t = 0; t < lapT; t += 2) { const q = lap2.find(z => z.tl >= t); hs.push(`${t}s:${q.y.toFixed(0)}m`); } console.log(hs.join(' '));
let maxGr = 0; for (let i = 0; i < N; i++) { const a = S[i], b = S[(i + 20) % N]; const g = (b.h - a.h) / 10; if (Math.abs(g) > Math.abs(maxGr)) maxGr = g; } console.log('max sustained gradient over 10 m', (maxGr * 100).toFixed(1), '%');
// downhill: where does the road fall (not glide)?
let down = 0, up = 0; for (let i = 0; i < N; i++) { const a = S[i], b = S[(i + 1) % N]; if (a.air) continue; const dh = b.h - a.h; if (dh > 0) up += dh; else down -= dh; } console.log('total climb', up.toFixed(0), 'm, total road descent (glide excluded)', down.toFixed(0), 'm');
// ---- events
console.log('\n# Event log lap 2 (t, s, event)');
const evs = []; for (const q of lap2) for (const e of q.ev) evs.push([q.tl, q.s, e]);
const keep = evs.filter(e => !/^tier|^hop$|^land$|^drift$|^scrape/.test(e[2]));
console.log(keep.map(e => `${e[0].toFixed(1)}@${e[1].toFixed(0)}:${e[2]}`).join('  '));
// ---- features in time
console.log('\n# Course features by time on the bot lap');
const feats = [];
const add = (s, what) => feats.push({ s: ((s % L) + L) % L, what });
for (const m of F.medians) add(m.s0, 'split: ' + m.kind);
for (const dd of F.dash) add(dd.s0, dd.glide ? 'glide pad' : 'dash pad' + (dd.grass ? ' (grass)' : ''));
for (const h of F.humps) add(h.s - h.w * 0.3, 'crest jump');
for (const b of F.banks) add(b[0], 'bank ' + b[2] + ' deg');
for (const w of F.waves) add(w.s, 'wave');
for (const t of F.trams) add(t.s0, 'tram line');
add(F.marks.lip, 'glide start'); add(F.marks.touch, 'glide landing');
for (const z of F.widths) add(z.s0, 'width zone rl ' + (z.rl || '-') + ' wl ' + (z.wl || '-') + ' wr ' + (z.wr || '-'));
feats.sort((a, b) => a.s - b.s); for (const x of feats) x.t = tAt(x.s);
for (const x of feats) console.log(`${x.t.toFixed(1)} s  s ${x.s.toFixed(0)}  ${x.what}`);
// width in seconds
console.log('\n# Road width wall-to-wall (m) and seconds across at the bot speed, every 100 m');
const ws = []; for (let s = 0; s < L; s += 100) { const p = S[Math.round(s / tr.step) % N]; const w = p.wl + p.wr; ws.push(`${s}:${w.toFixed(0)}m/${(w / Math.max(1, vAt(s))).toFixed(2)}s/${(w / 1.82).toFixed(0)}kw`); } console.log(ws.join(' '));
module.exports = { lap2, drifts, segRows, straights };
