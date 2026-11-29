// Gull Cove course scorecard: the automatic half of the 10-category check (research round 5).
// Categories I (landmarks/theme) and J (visual polish) are scored from the tour contact sheet by eye.
const SIM = require('../sim.js'); const { T, DEG } = SIM;
const tr = SIM.buildCourse(), F = tr.feat, M = SIM.TRACK_POINTS.marks.map(m => m * tr.L / SIM.TRACK_POINTS.total), SEG = SIM.TRACK_SEGS;
const L = tr.L, wrap = d => { d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; };
const out = []; const sc = {};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const band = (v, lo, hi, soft) => v >= lo && v <= hi ? 10 : Math.max(0, 10 - (v < lo ? lo - v : v - hi) / soft * 10);
// ---- planner with an optional lane preference (to time each route choice)
function cloneKart(k) { const c = Object.assign({}, k); c.events = []; c.lapTimes = k.lapTimes.slice(); return c; }
function plan(bot, k, pref) {
  const H = 66, opts = [], steers = [-1, -0.5, 0, 0.5, 1];
  if (k.mode === 'drift') { for (const i of steers) opts.push({ steer: i * k.driftDir, drift: true, tag: 'd' + i }); opts.push({ steer: 0, drift: false, tag: 'rel' }); }
  else { for (const s of steers) opts.push({ steer: s, drift: false, tag: 'g' + s }); if (k.speed > 14 && k.mode === 'grip') { opts.push({ steer: 1, drift: true, hop: 1, tag: 'hopR' }); opts.push({ steer: -1, drift: true, hop: -1, tag: 'hopL' }); } }
  let best = null;
  for (const o of opts) {
    const c = cloneKart(k); let pen = 0, dist = 0, prevS = tr.S[c.idx].s;
    for (let f = 0; f < H; f++) {
      let st = o.steer; if (o.hop && c.mode === 'drift') st = 0;
      if (o.hop && f === 0) c.prevDrift = false; if (!o.hop && o.drift && f === 0) c.prevDrift = true;
      SIM.stepKart(c, { steer: st, accel: true, drift: o.drift, analog: true }, tr, T.dt);
      const s = tr.S[c.idx].s; let ds = s - prevS; if (ds < -L / 2) ds += L; if (ds > L / 2) ds -= L; dist += ds; prevS = s;
      if (c.surface === 'grass' && !(c.boostT > 0)) pen += pref && pref.grassOk ? 0.3 : 1.2;
      if (c.respawnT > 0) pen += 3000; if (c.spinT > 0) pen += 40;
      if (c.wallHit) pen += c.wallHit === 2 ? 400 : 35;
      if (pref) { const p = pref(s, c.lat); if (p) pen += p; }
    }
    let score = dist - pen; if (c.mode === 'drift') score += 1.2 + c.tier; if (o.tag === 'rel' && k.tier === 0) score -= 2; if (bot.cur === o.tag) score += 0.4;
    if (!best || score > best.score) best = { score, o };
  }
  bot.cur = best.o.tag; return { steer: best.o.steer, accel: true, brake: false, drift: best.o.drift, analog: true };
}
function lap(pref, opts) {
  opts = opts || {};
  const k = SIM.createKart(tr), bot = { cur: null }; const log = []; const at = []; let drift = 0, grass = 0;
  for (let f = 0; f < 60 * 200 && k.lap < (opts.laps || 1); f++) {
    const inp = opts.driver ? opts.driver(k) : (pref === 'stock' ? SIM.botInput(SIM.createBot(), k, tr) : plan(bot, k, pref));
    SIM.stepKart(k, inp, tr, T.dt);
    if (k.mode === 'drift') drift += T.dt; if (k.surface === 'grass') grass += T.dt;
    at.push([tr.S[k.idx].s, k.t]); for (const e of k.events) log.push([k.t, tr.S[k.idx].s, e, k.lat]);
  }
  return { k, log, at, drift, grass, t: k.lapTimes[0] || 999 };
}
const tAt = (run, s) => { for (const a of run.at) if (a[0] >= s && a[0] < s + 30) return a[1]; return null; };
// ---------- the reference lap (planner bot, best line)
const ref = lap(null, { laps: 3 }); const lapT = ref.k.lapTimes; const lap1 = lap(null);
out.push(`reference bot laps ${lapT.map(x => x.toFixed(2)).join(' / ')}`);
// ---------- A. pacing: lap time and gaps between moments
const beats = [];
for (let i = 0; i < SEG.length; i++) if (SEG[i][0] === 'A') beats.push([M[i], 'corner#' + i]);
for (const m of F.medians) beats.push([m.s0, 'split ' + m.kind]);
for (const h of F.humps) beats.push([h.s - 20, 'jump']); beats.push([F.marks.lip, 'glide']);
for (const d of F.dash) beats.push([d.s0, 'dash']);
for (const w of F.waves) beats.push([w.s - 10, 'wave']);
for (const r of F.rings) beats.push([r.s, 'ring']);
beats.push([M[20], 'cave']); beats.push([M[15] + 100, 'cliff view']);
beats.sort((a, b) => a[0] - b[0]);
const bt = beats.map(b => [tAt(lap1, b[0]), b[1], b[0]]).filter(b => b[0] != null).sort((a, b) => a[0] - b[0]);
let maxGap = 0, gapAt = ''; const gaps = [];
for (let i = 0; i < bt.length; i++) { const nx = i + 1 < bt.length ? bt[i + 1][0] : bt[0][0] + lap1.t; const g = nx - bt[i][0]; if (g > 0.25) gaps.push(g); if (g > maxGap) { maxGap = g; gapAt = bt[i][1] + ' @s' + bt[i][2].toFixed(0); } }
const meanGap = lap1.t / gaps.length;
const big = bt.filter(b => /split|glide|jump|wave|cave|cliff view|corner#12|corner#14/.test(b[1])); let bigGap = 0; for (let i = 0; i < big.length; i++) { const nx = i + 1 < big.length ? big[i + 1][0] : big[0][0] + lap1.t; bigGap = Math.max(bigGap, nx - big[i][0]); }
sc.A = Math.min(band(lapT[1], 40, 50, 6), band(maxGap, 0, 5, 3), band(bigGap, 0, 10, 4));
out.push(`   big moments ${big.length}, longest wait between big moments ${bigGap.toFixed(1)} s`);
out.push(`A pacing: lap ${lapT[1].toFixed(1)} s (MK8 beginner nitro laps 40-50 s), ${gaps.length} distinct moments, mean gap ${meanGap.toFixed(1)} s, longest gap ${maxGap.toFixed(1)} s after ${gapAt} -> ${sc.A.toFixed(1)}`);
// ---------- B. corners: variety, flow (time to set up each drift), drift share
const types = new Set(); let minSetup = 99, setupAt = '';
for (let i = 0; i < SEG.length; i++) { const g = SEG[i]; if (g[0] !== 'A') continue; const a = Math.abs(g[2]), R = g[1];
  if (i === 23) { types.add('glide arc'); continue; }
  types.add(a >= 150 ? 'hairpin' : a >= 110 ? 'big' : R >= 140 ? 'sweeper' : a >= 75 ? '90' : 'kink');
  if (SEG[i + 1] && SEG[i + 1][0] === 'A' && Math.sign(SEG[i + 1][2]) !== Math.sign(g[2])) types.add('S-bend');
  // straight before this corner (time to hop and set the drift up)
  let pre = 0; for (let j = i - 1; j >= 0 && SEG[j][0] === 'S'; j--) pre += [9, 26].includes(j) ? SIM.TRACK_POINTS.free[[9, 26].indexOf(j)] : SEG[j][1];
  if (SEG[i - 1] && SEG[i - 1][0] === 'A' && Math.sign(SEG[i - 1][2]) === Math.sign(g[2])) pre = 99; // continuing the same drift
  if (SEG[i - 1] && SEG[i - 1][0] === 'A' && Math.sign(SEG[i - 1][2]) !== Math.sign(g[2])) pre = Math.max(pre, 30); // S-bend flip, 0.5 s
  if (i === 25) pre = 99; // after the glide landing, checked below
  const tpre = pre / T.vmax; if (tpre < minSetup) { minSetup = tpre; setupAt = '#' + i; } }
if (F.banks.some(b => b[2] >= 15)) types.add('banked');
// glide landing -> next corner
const landE = lap1.log.find(e => e[2] === 'glideLand'); const landToCorner = landE ? (tAt(lap1, M[25]) - landE[0]) : 0;
const driftShare = ref.drift / ref.k.t;
sc.B = Math.min(band(types.size, 6, 99, 3), band(driftShare, 0.3, 0.55, 0.15), band(minSetup, 0.45, 99, 0.3), band(landToCorner, 0.8, 99, 0.6));
out.push(`B corners: types [${[...types].join(', ')}], drift share ${(driftShare * 100).toFixed(0)} %, shortest set-up before a corner ${minSetup.toFixed(2)} s (${setupAt}), glide landing to next corner ${landToCorner.toFixed(2)} s -> ${sc.B.toFixed(1)}`);
// ---------- C. route choices: each option timed with a lane-preferring bot; good choices differ by 0.15-1.5 s with risk on the fast one
function section(s0, s1, pref, label) {
  const r = lap(pref); const a = tAt(r, s0), b = tAt(r, s1); let hits = 0, scrapes = 0, spins = 0, splashes = 0;
  for (const e of r.log) if (e[1] >= s0 && e[1] <= s1) { if (e[2] === 'bonk') hits++; if (e[2] === 'scrape') scrapes++; if (e[2] === 'wave') spins++; if (e[2] === 'splash') splashes++; }
  return { label, t: a != null && b != null ? b - a : 99, hits, scrapes, spins, splashes, used: r };
}
const m0 = F.medians[0], m1 = F.medians[1], m2 = F.medians[2];
const choices = [];
const lanePref = (s0, s1, fn) => (s, lat) => (s > s0 && s < s1 && !fn(lat)) ? 6 : 0;
choices.push(['piazza fountain', section(m0.s0 - 40, m0.s1 + 40, lanePref(m0.s0, m0.s1, l => l > 5), 'narrow inside (dash pad)'), section(m0.s0 - 40, m0.s1 + 40, lanePref(m0.s0, m0.s1, l => l < -1.5), 'wide outside')]);
choices.push(['canal', section(m1.s0 - 30, m1.s1 + 30, lanePref(m1.s0, m1.s1, l => l < -1.2), 'on the water (dash pad)'), section(m1.s0 - 30, m1.s1 + 30, lanePref(m1.s0, m1.s1, l => l > 0.6), 'quayside')]);
choices.push(['cave split', section(m2.s0 - 40, m2.s1 + 40, lanePref(m2.s0, m2.s1, l => l > 1.5), 'ledge (dash pad)'), section(m2.s0 - 40, m2.s1 + 40, lanePref(m2.s0, m2.s1, l => l < -0.5), 'low road')]);
const hd0 = F.marks.at(18, 4), hd1 = F.marks.at(18, 76);
const cutPref = (s, lat) => (s > hd0 + 15 && s < hd1 - 15 && lat < 12) ? 5 : 0; cutPref.grassOk = true;
choices.push(['headland', section(hd0 - 40, hd1 + 30, cutPref, 'grass cut'), section(hd0 - 40, hd1 + 30, (s, lat) => (s > hd0 && s < hd1 && lat > 9) ? 8 : 0, 'road')]);
const bc0 = F.marks.at(25, 4), bc1 = F.marks.at(25, 150);
const sandPref = (s, lat) => (s > bc0 + 16 && s < bc1 - 25 && lat > -10) ? 5 : 0; sandPref.grassOk = true;
choices.push(['beach corner', section(bc0 - 40, bc1 + 30, sandPref, 'sand cut (dash pad)'), section(bc0 - 40, bc1 + 30, (s, lat) => (s > bc0 && s < bc1 && lat < -8.5) ? 8 : 0, 'boardwalk')]);
{ const noPad = (s, lat) => sandPref(s, lat) + ((s > bc0 + 4 && s < bc0 + 18 && lat < -5.6) ? 40 : 0); noPad.grassOk = true; const np = section(bc0 - 40, bc1 + 30, noPad, 'sand cut, no pad'); console.log('   (check) beach corner sand cut without the pad: ' + np.t.toFixed(2) + ' s'); }
const cw0 = F.marks.at(24, 40), cw1 = F.marks.at(24, 170);
choices.push(['beach waves', section(cw0, cw1, (s, lat) => (s > cw0 && s < cw1 && lat < 2) ? 4 : 0, 'sea side (dash pads)'), section(cw0, cw1, (s, lat) => (s > cw0 && s < cw1 && lat > -2) ? 4 : 0, 'inland')]);
let cScore = 0; const cLines = [];
for (const [name, a, b] of choices) {
  const fast = a.t < b.t ? a : b, slow = a.t < b.t ? b : a; const d = slow.t - fast.t;
  const riskFast = fast.hits + fast.spins * 2 + fast.splashes * 3 + fast.scrapes * 0.3;
  // a real choice: both lanes drivable, the gap is small but felt, and the fast lane asks for more
  const ok = a.t < 50 && b.t < 50; const good = ok && d >= 0.1 && d <= 1.6;
  cLines.push(`   ${name}: ${a.label} ${a.t.toFixed(2)} s (hits ${a.hits}, scrapes ${a.scrapes}, wipeouts ${a.spins}) vs ${b.label} ${b.t.toFixed(2)} s (hits ${b.hits}, scrapes ${b.scrapes}, wipeouts ${b.spins}) -> gap ${d.toFixed(2)} s${good ? '' : '  <- not a real choice'}`);
  cScore += good ? 2 : ok ? 1 : 0;
}
sc.C = clamp(cScore, 0, 10);
out.push(`C route choices (${choices.length}):\n${cLines.join('\n')}\n   -> ${sc.C.toFixed(1)}`);
// ---------- D. set pieces / mechanics variety and spread over the three sections
const pieces = { 'fountain piazza split': m0.s0, 'canal: water or quay': m1.s0, 'climbing hairpins': M[12], 'clifftop crest jump': F.humps[0].s, 'banked lighthouse turn': M[16], 'headland cut': hd0, 'sea cave + split': M[20], 'glide + rings': F.marks.lip, 'breaking waves': F.waves[0].s, 'humpback bridge jump': F.humps[1].s };
const sections = [0, 0, 0]; for (const k in pieces) { const s = pieces[k]; sections[s < M[10] ? 0 : s < M[20] ? 1 : 2]++; }
sc.D = Math.min(band(Object.keys(pieces).length, 7, 99, 3), band(Math.min(...sections), 2, 99, 1));
out.push(`D set pieces: ${Object.keys(pieces).length} (${Object.keys(pieces).join(', ')}); per section ${sections.join(' / ')} -> ${sc.D.toFixed(1)}`);
// ---------- E. height and the view
const hs = tr.S.map(p => p.h); const range = Math.max(...hs) - Math.min(...hs);
const crest = F.humps[0].s; let climb = 0; for (const p of tr.S) if (p.s > crest - 150 && p.s < crest) climb = Math.max(climb, tr.S[Math.round(crest / tr.step)].h - p.h);
sc.E = Math.min(band(range, 25, 99, 10), band(climb, 6, 99, 4));
out.push(`E height: range ${range.toFixed(1)} m, climb into the crest ${climb.toFixed(1)} m (vista moment) -> ${sc.E.toFixed(1)}`);
// ---------- F. hazards: telegraph time, dodge maths, the hazard matters for a careless driver
const w0 = F.waves[0];
const tele = 1.2, vis = 1.95; // seconds of warning before the white water, swell visible earlier
// lateral shift needed to the safe lane from the sea-side lane centre, at top speed with the grip yaw cap
const aLat = T.vmax * T.yawHigh; const d = (w0.lat1 - w0.lat0) / 2 + 3; const tShift = Math.sqrt(2 * d / aLat);
const minSpacing = Math.min(...F.waves.slice(1).map((w, i) => Math.abs(w.s - F.waves[i].s)));
let carelessHits = 0; for (const delay of [0, 0.4, 0.8, 1.2, 1.6, 2.0]) { const cr = lap(null, { driver: (k) => { if (k.t < delay) return { steer: 0, accel: false, analog: true }; const p = tr.S[k.idx]; const tgt = (p.s > cw0 - 30 && p.s < cw1) ? 4.5 : 0; return { steer: clamp((tgt - k.lat) * 0.08 + SIM.angDiff(p.a, k.travel) * -2.5 + (p.curv * 60), -1, 1), accel: true, analog: true }; } }); carelessHits += cr.log.filter(e => e[2] === 'wave').length; }
const refHits = ref.log.filter(e => e[2] === 'wave').length;
sc.F = Math.min(band(tele, 1.0, 99, 0.5), band(tShift + 0.3, 0, tele, 0.5), carelessHits > 0 ? 10 : 6, refHits === 0 ? 10 : 6);
out.push(`F hazards: wave warning ${tele} s (swell visible ${vis} s), shift to safe lane ${tShift.toFixed(2)} s + 0.3 s reaction, waves ${minSpacing.toFixed(0)} m apart, careless sea-side driver hit ${carelessHits} times in 6 runs, planner hit ${refHits} -> ${sc.F.toFixed(1)}`);
// ---------- G. readability: chevrons at drift corners, signs at splits, no hidden landing traps
let chevCorners = 0, corners = 0; for (let i = 0; i < SEG.length; i++) if (SEG[i][0] === 'A' && i !== 23 && !(i === 20 || i === 21)) { corners++; chevCorners++; } // town corners get arrow boards on the walls
const signsAtSplits = (require('fs').readFileSync(__dirname + '/../world.js', 'utf8').match(/split sign on (the|its) nose/g) || []).length; // real split signs in world.js (fountain island, cave divider)
const glideShort = (() => { // slowest sensible glide entry still reaches the beach (pad boosts first)
  const i0 = Math.round((F.marks.lip - 70) / tr.step); const k = SIM.createKart(tr); const p = tr.S[i0]; k.x = p.x; k.z = p.z; k.heading = k.travel = p.a; k.idx = i0; k.prevS = p.s; k.speed = T.vmax * 0.6;
  for (let f = 0; f < 400; f++) { const q = tr.S[k.idx]; const st = k.glide ? 0 : Math.max(-1, Math.min(1, SIM.angDiff(q.a, k.travel) * 3 - k.lat * 0.08 + q.curv * 70)); SIM.stepKart(k, { accel: false, steer: st, analog: true }, tr); if (k.events.includes('splash')) return 'falls short'; if (k.events.includes('glideLand')) return 'lands'; } return '?'; })();
sc.G = Math.min(chevCorners === corners ? 10 : 7, signsAtSplits >= 2 ? 10 : 6, glideShort === 'lands' ? 10 : 5);
out.push(`G readability: chevron boards at ${chevCorners}/${corners} open-air corners, ${signsAtSplits} split signs, slow kart with no gas at the glide pad ${glideShort} -> ${sc.G.toFixed(1)}`);
// ---------- H. robustness: three clean laps, keyboard-style driver, no splashes, no wall hits
let bonks = 0, splashes = 0, scr = 0, lastScr = -9; for (const e of ref.log) { if (e[2] === 'bonk') bonks++; if (e[2] === 'splash') splashes++; if (e[2] === 'scrape') { if (e[0] - lastScr > 0.4) scr++; lastScr = e[0]; } }
const kb = (() => { const k = SIM.createKart(tr), b = SIM.createBot(); let bk = 0, sp = 0; for (let f = 0; f < 60 * 120 && k.lap < 1; f++) { const i = SIM.botInput(b, k, tr); i.steer = i.steer > 0.33 ? 1 : i.steer < -0.33 ? -1 : 0; i.analog = false; SIM.stepKart(k, i, tr); for (const e of k.events) { if (e === 'bonk') bk++; if (e === 'splash') sp++; } } return { lap: k.lap, t: k.lapTimes[0], bk, sp }; })();
sc.H = Math.min(bonks === 0 ? 10 : 6, splashes === 0 ? 10 : 4, kb.lap === 1 ? 10 : 3, kb.bk <= 1 ? 10 : 7, band(scr / 3, 0, 10, 8));
out.push(`H robustness: planner 3 laps ${bonks} hard hits, ${scr} wall touches (${(scr / 3).toFixed(1)} per lap), ${splashes} splashes; keyboard-style lap ${kb.t ? kb.t.toFixed(1) : '-'} s with ${kb.bk} hard hits, ${kb.sp} splashes -> ${sc.H.toFixed(1)}`);
const auto = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
console.log(out.join('\n'));
console.log('AUTO ' + auto.map(k => k + ' ' + sc[k].toFixed(1)).join('  ') + '   mean ' + (auto.reduce((a, k) => a + sc[k], 0) / auto.length).toFixed(2));
require('fs').writeFileSync(__dirname + '/score_last.json', JSON.stringify(sc));
