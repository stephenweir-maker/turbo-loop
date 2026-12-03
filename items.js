// ---------------- items (round 50 logic; round 53 dinosaur names): ten original items, two slots, MK8-style odds ----------------
// Pure race logic: no three.js, no DOM, no Math.random. Every item outcome (who gets which item, hits, spins, shields, steals,
// blasts) is decided here, in ITEMS.step(), which the race host calls every fixed 60 Hz tick with a seeded RNG (single player:
// your own device is the host; online play later runs the same step on the host only). All item state lives in plain objects
// (boxes, slots, projectiles, traps, effects, timers), so it can be copied, sent or replayed. game.html only draws this state,
// plays sounds, shows callouts and turns the ITEM button into a "button held" flag per tick.
// Kart index 0 is the player in game.html; CPU karts (opts.cpu[j]) decide their own button presses here (simple rules + a
// small reaction delay each). Docs: ITEMS.md.
// Round 53 re-skinned the items as dinosaur items. ONLY the display names, heroes and callouts in INFO changed; the internal ids,
// every rule, number, odds row, timing and CPU rule below is exactly round 50's (the code still says glove, donut, gong...):
//   glove = Ptero-Punch   title = Meteor   supply = Nest Drop   nitro / nitro3 = Lava Nitro / Triple Lava Nitro   donut = Tar Pit
//   cloak = Camo Scales   charge = Stampede   gong = Crest Call   tumble = Boulder   boxes = prize eggs (state field: boxes)
const ITEMS = (function () {
'use strict';
// coins: a hit drops 3 (coins.js; inlined just before this file in the game, required in node)
const _coinLose = typeof coinLose === 'function' ? coinLose : (typeof require === 'function' ? require('./coins.js').coinLose : function () { return 0; });

const IDS = ['glove', 'title', 'supply', 'nitro', 'nitro3', 'donut', 'cloak', 'charge', 'gong', 'tumble'];
// hero = whose item it is (RACERS.md); line = the cheesy callout at the top of the screen when the player uses it;
// warn = the warning at the top for the racer it is coming for (the Meteor's own line is shown to everyone)
const INFO = {
  glove:  { name: 'Ptero-Punch',       hero: 'jawbreaker', line: 'Special delivery!', warn: 'PTERO-PUNCH INCOMING!' },
  title:  { name: 'Meteor',            hero: 'jawbreaker', line: 'METEOR INCOMING!', warn: 'METEOR ON YOU!' },
  supply: { name: 'Nest Drop',         hero: 'ridge',      line: 'Egg-cellent!' },
  nitro:  { name: 'Lava Nitro',        hero: 'clutch',     line: 'Hot stuff, coming through!' },
  nitro3: { name: 'Triple Lava Nitro', hero: 'clutch',     line: 'Hot stuff, coming through!', charges: 3 },
  donut:  { name: 'Tar Pit',           hero: 'noggin',     line: 'Sticky situation!' },
  cloak:  { name: 'Camo Scales',       hero: 'talon',      line: 'Gone to ground.' },
  charge: { name: 'Stampede',          hero: 'bulwark',    line: 'STAMPEDE!' },
  gong:   { name: 'Crest Call',        hero: 'reed',       line: 'HOOOONK!' },
  tumble: { name: 'Boulder',           hero: 'tex',        line: 'Rock and roll!' },
};
const STRONG = { title: 1, charge: 1, nitro3: 1, supply: 1 };   // locked for the first 20 s; at most 2 per box row per race moment
const WEAK = { donut: 1, tumble: 1, nitro: 1 };                 // all a sandbagger gets
const SHIELD = { donut: 1, tumble: 1 };                         // can be held behind the kart

// ---- tuning (seconds, metres, m/s)
const IT = {
  rows: [253, 803, 1595, 2455],   // box rows (lap metres): old-town street before the esses (4.3 s after GO with a rocket start, 5.2 s without), canal before leaving town,
                                  // clifftop after the crest landing, boardwalk after the glide landing. Straights before corners, never a landing or a drift entry
  boxGap: 3.0, boxEdge: 1.2, boxMin: 4, boxMax: 9, boxH: 1.0, boxSize: 1.3, medianClear: 1.3,
  reachS: 1.7, reachLat: 1.5, reachY: 1.9,
  respawn: 1.0,                   // a box is back 1.0 s after it was taken
  roll: 1.1,                      // the roulette in the slot, then it stops by itself
  rowOnce: 2.0,                   // one item per kart per row pass (touching two boxes still gives one)
  lock: 20,                       // no Title Shot, Full Charge, Triple Nitro or Supply Drop in the first 20 s
  strongCap: 2, strongWin: 6,     // at most 2 strong items per box row within 6 s
  sameBox: 20, slowDv: 12, slowWin: 36, stopV: 8,   // anti-sandbag: same box within 20 s, lost 12 m/s in the last 0.6 s, under 8 m/s, or reversing
  tie: 6,                         // metres either side of a bracket edge where race position decides the row
  hit: { stop: 1.5, inv: 1.5, keep: 0.15, vmax: 8 },   // 90 f spun out (progress stops), then 90 f invincible (flashing); 3 coins drop
  glove: { v: 90, life: 7, r: 1.7, home: 30, latSlow: 7, latFast: 36, y: 0.8 },
  title: { v: 125, y: 4.5, hoverY: 4.2, near: 8, hover: 0.8, r: 6, life: 25 },
  tumble: { v: 85, life: 8, r: 1.6, y: 0.75, grace: 1.0, wall: 0.7 },
  donut: { back: 2.6, r: 1.35, grace: 0.8, life: 90, max: 16 },
  hold: { back: 1.9 },
  nitro: { t: 1.2, mul: 1.25 },
  cloak: { t: 4, steal: 0.6 },
  charge: { t: 6, mul: 1.15, r: 2.3, after: 1.10 },
  gong: { r: 12, dy: 5, show: 0.7 },
  supply: { t: 1.1 },
  cpu: { react: [0.25, 0.6], wait: [0.8, 2.6], behind: 14, behindLat: 4, letGo: 1.5, gloveMin: 15, gloveMax: 80, gloveReach: 200, gloveFirst: 12, longHold: 10, crowd: 2, nitroGap: 0.9,
         threatGlove: 30, threatTitle: 40, threatTumble: 15, aimAhead: 45, aimLat: 3, aimMax: 2.5, straightCurv: 0.0055, straightLook: 90 },
};

// ---- odds: integer weights per row (each row sums to 100). gap = metres behind the leader (racers still racing); row 0 is the
// leader (1st place). Within IT.tie metres of a row edge the race position decides (front half the row nearer the front).
// Title Shot only 724-1711 m behind (MK8's 5,500-13,000 units for its leader-seeker, x 0.1316 m per unit by the mk8 skill's
// ratio method, k = 60 / 7.6), rarest everywhere; nothing strong for the leader.
const ODDS = {
  player: [
    { row: 'lead',       max: 0,        w: { donut: 36, tumble: 28, gong: 22, nitro: 10, glove: 4 } },
    { row: 'front',      max: 25,       w: { donut: 30, tumble: 18, gong: 16, glove: 16, nitro: 12, cloak: 6, nitro3: 2 } },
    { row: 'middle',     max: 70,       w: { donut: 16, tumble: 10, gong: 10, glove: 26, nitro: 14, cloak: 12, nitro3: 6, supply: 3, charge: 3 } },
    { row: 'back',       max: 160,      w: { donut: 6, tumble: 6, gong: 6, glove: 22, nitro: 16, cloak: 10, nitro3: 14, supply: 9, charge: 11 } },
    { row: 'far',        max: 724,      w: { tumble: 2, gong: 2, glove: 16, nitro: 16, cloak: 6, nitro3: 20, supply: 18, charge: 20 } },
    { row: 'title band', max: 1711,     w: { glove: 12, nitro: 15, cloak: 6, nitro3: 20, supply: 20, charge: 22, title: 5 } },
    { row: 'catch-all',  max: Infinity, w: { glove: 10, nitro: 15, cloak: 5, nitro3: 22, supply: 22, charge: 26 } },
  ],
  cpu: [ // CPU table (MK8 keeps separate CPU tables): rows a little wider, a little less of the strongest items
    { row: 'lead',       max: 0,        w: { donut: 38, tumble: 28, gong: 20, nitro: 10, glove: 4 } },
    { row: 'front',      max: 30,       w: { donut: 30, tumble: 18, gong: 14, glove: 18, nitro: 12, cloak: 6, nitro3: 2 } },
    { row: 'middle',     max: 90,       w: { donut: 18, tumble: 12, gong: 10, glove: 26, nitro: 14, cloak: 10, nitro3: 5, supply: 2, charge: 3 } },
    { row: 'back',       max: 200,      w: { donut: 8, tumble: 8, gong: 6, glove: 24, nitro: 18, cloak: 8, nitro3: 11, supply: 8, charge: 9 } },
    { row: 'far',        max: 724,      w: { donut: 2, tumble: 4, gong: 2, glove: 20, nitro: 18, cloak: 6, nitro3: 18, supply: 14, charge: 16 } },
    { row: 'title band', max: 1711,     w: { glove: 16, nitro: 18, cloak: 6, nitro3: 20, supply: 16, charge: 20, title: 4 } },
    { row: 'catch-all',  max: Infinity, w: { glove: 14, nitro: 20, cloak: 6, nitro3: 20, supply: 18, charge: 22 } },
  ],
};
const BACK_ROW = 3; // the Supply Drop rolls from the back-of-pack row

// seeded RNG (mulberry32): the host makes one per race and passes it to every step
function rng(seed) { let a = (seed >>> 0) || 0x9e3779b9; return function () { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

// which odds row: 0 for the leader, else by the gap behind the leader, race position breaking ties at the edges
function oddsRow(table, gap, place, n) {
  if (place <= 1) return 0;
  let r = 1; while (r < table.length - 1 && gap >= table[r].max) r++;
  const front = place <= n / 2;
  if (r >= 2 && front && gap - table[r - 1].max < IT.tie) r--;
  else if (r < table.length - 1 && !front && table[r].max - gap < IT.tie) r++;
  return r;
}
function pickItem(w, excl, rnd) {
  let tot = 0; for (const id of IDS) if (w[id] > 0 && !(excl && excl[id])) tot += w[id];
  if (tot <= 0) return 'donut'; // a fallback for every pickup
  let x = rnd() * tot; for (const id of IDS) { if (!(w[id] > 0) || (excl && excl[id])) continue; x -= w[id]; if (x < 0) return id; }
  return 'donut';
}

// per-track lookup: is the road straight for the next ~90 m (CPUs use Nitro there)
const STRAIGHT = typeof WeakMap === 'function' ? new WeakMap() : null;
function straightOf(track) {
  let a = STRAIGHT && STRAIGHT.get(track); if (a) return a;
  const S = track.S, N = track.N, look = Math.round(IT.cpu.straightLook / track.step), step = Math.max(1, Math.round(5 / track.step)); a = new Array(N);
  for (let i = 0; i < N; i++) { let m = 0; for (let o = 0; o <= look; o += step) m = Math.max(m, Math.abs(S[(i + o) % N].curv || 0)); a[i] = m < IT.cpu.straightCurv && !S[i].air; }
  if (STRAIGHT) STRAIGHT.set(track, a); return a;
}

function newKart() {
  return { slots: [null, null], held: false, btn: false, inv: 0, ghost: 0, armor: 0, steal: 0, wallT: 0, hist: new Array(IT.slowWin).fill(0), hi: 0,
    lastRow: -1, lastRowT: -99, lastBox: -1, lastBoxT: -99, fin: false, hits: 0, uses: 0, picks: 0,
    ai: { react: -1, wantT: -1, tapping: false, clearT: 0, item: 0, gotT: 0, wait: 1, lastUse: -9 } };
}
// the race's item state. opts: { cpu: [bool per kart], laps }
function create(track, n, opts) {
  opts = opts || {};
  const st = { t: 0, n, laps: opts.laps || 3, cpu: [], ks: [], boxes: [], rows: [], proj: [], traps: [], fx: [], events: [], uid: 1,
    stats: { hits: 0, titles: 0, titleHits: 0, blocks: 0, steals: 0, popped: 0, boxes: 0, full: 0, picks: {}, uses: {}, hitBy: {} },
    prog: new Array(n).fill(0), order: [], place: new Array(n).fill(1), lead: 0 };
  for (let j = 0; j < n; j++) { st.cpu.push(!!(opts.cpu && opts.cpu[j])); st.ks.push(newKart()); }
  const S = track.S, N = track.N;
  IT.rows.forEach((s, r) => {
    const i = Math.round(s / track.step) % N, p = S[i], rl = p.rl || 10, rr = p.rr || 10, lo = -rl + IT.boxEdge, hi = rr - IT.boxEdge;
    const nb = clamp(Math.floor((hi - lo) / IT.boxGap) + 1, IT.boxMin, IT.boxMax), md = track.medianAt ? track.medianAt(p.s) : null, row = { s: p.s, boxes: [], strong: [] };
    for (let b = 0; b < nb; b++) { const lat = lo + (hi - lo) * (nb === 1 ? 0.5 : b / (nb - 1));
      if (md && md.b - md.a > 0.1 && lat > md.a - IT.medianClear && lat < md.b + IT.medianClear) continue; // never on a split island
      const y = (track.groundAt ? track.groundAt(i, lat, p.s) : p.h || 0) + IT.boxH;
      const box = { uid: st.uid++, row: r, s: p.s, lat, x: p.x + p.nx * lat, y, z: p.z + p.nz * lat, t: 0 }; st.boxes.push(box); row.boxes.push(box); }
    st.rows.push(row); });
  straightOf(track);
  return st;
}

// ---------------- helpers on the state ----------------
function wrapd(d, L) { d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; }
function immune(st, j, k) { const ks = st.ks[j]; return ks.ghost > 0 || ks.armor > 0 || ks.inv > 0 || k.spinT > 0 || k.respawnT > 0 || ks.fin; }
function shift(ks) { ks.slots[0] = ks.slots[1]; ks.slots[1] = null; ks.held = false; }
function freeSlot(ks) { return ks.slots[0] ? (ks.slots[1] ? -1 : 1) : 0; }
function newSlot(st, id, roll) { return { id, n: INFO[id].charges || 1, roll: roll == null ? IT.roll : roll, uid: st.uid++ }; }
// the racer just ahead in the race (not cloaked, still racing); -1 if none
function aheadOf(st, j) { const o = st.order; let q = o.indexOf(j) - 1; for (; q >= 0; q--) { const c = o[q]; if (!st.ks[c].fin && st.ks[c].ghost <= 0) return c; } return -1; }
function titleBusy(st) { for (const P of st.proj) if (P.kind === 'title') return true; for (const ks of st.ks) for (const s of ks.slots) if (s && s.id === 'title') return true; return false; }

const EXCL = {};
// decide an item for kart j (rowIdx = box row for the per-row cap, or -1; force = odds row to use, or null)
function rollFor(st, j, rnd, rowIdx, weakOnly, force, noSupply) {
  const tab = st.cpu[j] ? ODDS.cpu : ODDS.player, lead = st.lead, gap = lead >= 0 ? Math.max(0, st.prog[lead] - st.prog[j]) : 0;
  const r = force != null ? force : oddsRow(tab, gap, st.place[j], st.n);
  for (const id of IDS) EXCL[id] = false;
  let strongOut = st.t < IT.lock;
  if (rowIdx >= 0) { const R = st.rows[rowIdx]; let w = 0; for (let q = 0; q < R.strong.length; q++) if (st.t - R.strong[q] < IT.strongWin) R.strong[w++] = R.strong[q]; R.strong.length = w; if (w >= IT.strongCap) strongOut = true; }
  if (strongOut) for (const id in STRONG) EXCL[id] = true;
  if (titleBusy(st)) EXCL.title = true;
  if (noSupply) EXCL.supply = true;
  if (weakOnly) for (const id of IDS) if (!WEAK[id]) EXCL[id] = true;
  const id = pickItem(tab[r].w, EXCL, rnd);
  if (rowIdx >= 0 && STRONG[id]) st.rows[rowIdx].strong.push(st.t);
  return id;
}

// ---------------- outcomes ----------------
function hit(st, j, k, by, item) {
  const ks = st.ks[j], H = IT.hit;
  k.spinT = H.stop; k.spinDur = H.stop; k.speed = Math.min(Math.max(0, k.speed) * H.keep, H.vmax); k.boostT = 0; k.trick = false;
  if (k.mode === 'drift' || k.mode === 'exit') { k.mode = 'grip'; k.beta = 0; k.betaVel = 0; k.charge = 0; k.tier = 0; k.heading = k.travel; }
  ks.inv = H.stop + H.inv; k.waveImmune = Math.max(k.waveImmune || 0, ks.inv); ks.held = false;
  const coins = _coinLose(k); ks.hits++; st.stats.hits++; st.stats.hitBy[item] = (st.stats.hitBy[item] || 0) + 1;
  st.events.push({ type: 'hit', j, by, item, coins, x: k.x, y: k.y, z: k.z });
}
// a held Donut or Tumbleweed blocks one glove or tumbleweed arriving from behind
function blocked(st, j, k, px, pz, by, item) {
  const ks = st.ks[j], s0 = ks.slots[0]; if (!ks.held || !s0 || !SHIELD[s0.id]) return false;
  if ((px - k.x) * Math.cos(k.heading) + (pz - k.z) * Math.sin(k.heading) > 0.3) return false;
  st.events.push({ type: 'block', j, by, item, shield: s0.id, x: k.x, y: k.y, z: k.z }); shift(ks); st.stats.blocks++; return true;
}
function pop(st, x, y, z, what) { st.events.push({ type: 'pop', x, y, z, what }); st.stats.popped++; }
// a projectile or trap touches kart q: 'hit' | 'block' | 'pass' (through a cloak) | 'break' (an immune kart breaks it).
// Full Charge breaks anything; a kart already down (spinning or flashing) breaks a projectile harmlessly and rolls over a donut
function touch(st, q, k, px, pz, owner, item) {
  const ks = st.ks[q], trap = item === 'donut';
  if (ks.ghost > 0 || ks.fin || k.respawnT > 0) return 'pass';
  if (ks.armor > 0) return 'break';
  if (ks.inv > 0 || k.spinT > 0) return trap ? 'pass' : 'break';
  if (!trap && blocked(st, q, k, px, pz, owner, item)) return 'block';
  hit(st, q, k, owner, item); return 'hit';
}
function gongBlast(st, j, k, karts) {
  const R = IT.gong.r, R2 = R * R; let spun = 0, gone = 0;
  for (let q = 0; q < karts.length; q++) { if (q === j) continue; const b = karts[q], dx = b.x - k.x, dz = b.z - k.z;
    if (dx * dx + dz * dz < R2 && Math.abs(b.y - k.y) < IT.gong.dy && !immune(st, q, b)) { hit(st, q, b, j, 'gong'); spun++; } }
  for (const P of st.proj) { if (P.dead) continue; const dx = P.x - k.x, dz = P.z - k.z; if (dx * dx + dz * dz < R2 && Math.abs(P.y - k.y) < (P.kind === 'title' ? 8 : IT.gong.dy)) { P.dead = true; gone++; pop(st, P.x, P.y, P.z, P.kind); } }
  for (const D of st.traps) { if (D.dead) continue; const dx = D.x - k.x, dz = D.z - k.z; if (dx * dx + dz * dz < R2) { D.dead = true; gone++; pop(st, D.x, D.y, D.z, 'donut'); } }
  st.fx.push({ kind: 'gong', j, x: k.x, y: k.y, z: k.z, t: 0, dur: IT.gong.show });
  st.events.push({ type: 'gong', j, spun, gone, x: k.x, y: k.y, z: k.z });
}
function dropDonut(st, j, k, track) {
  const back = st.ks[j].held ? IT.hold.back : IT.donut.back, x = k.x - Math.cos(k.heading) * back, z = k.z - Math.sin(k.heading) * back;
  const i = track.nearest(x, z, k.idx), p = track.S[i];
  if (p.air) { pop(st, x, k.y, z, 'donut'); return; }   // over the bay: it falls in the sea
  const lat = (x - p.x) * p.nx + (z - p.z) * p.nz, y = track.groundAt ? track.groundAt(i, lat, p.s) : k.y;
  st.traps.push({ kind: 'donut', uid: st.uid++, owner: j, x, y, z, t: 0, spin: (st.uid * 1.7) % 6.28 });
  if (st.traps.length > IT.donut.max) { const D = st.traps.shift(); pop(st, D.x, D.y, D.z, 'donut'); }
}
function doSteal(st, j, karts) {
  const ks = st.ks[j], o = st.order, f = freeSlot(ks); let from = -1, got = null;
  if (f < 0) { st.events.push({ type: 'steal', j, from: -1, id: null, kept: false }); return; } // both hands full: nothing to carry it in
  for (let q = o.indexOf(j) - 1; q >= 0 && !got; q--) { const c = o[q], v = st.ks[c]; if (c === j || v.fin) continue;
    for (let s = 0; s < 2; s++) { const sl = v.slots[s]; if (sl && sl.roll <= 0) { got = sl; from = c; if (s === 0) shift(v); else v.slots[1] = null; break; } } }
  if (!got) got = newSlot(st, 'nitro', 0);           // nobody ahead has anything: a Nitro instead
  ks.slots[f] = { id: got.id, n: got.n, roll: 0, uid: st.uid++ };
  st.stats.steals++; st.events.push({ type: 'steal', j, from, id: got.id, kept: true });
}

function use(st, j, k, karts, track, rnd) {
  const ks = st.ks[j], sl = ks.slots[0]; if (!sl || sl.roll > 0) return;
  const id = sl.id;
  if (id === 'nitro3' && sl.n > 1) sl.n--; else if (id !== 'donut') shift(ks); // (a Donut leaves its slot after it is dropped: the drop point depends on it being held)
  ks.uses++; ks.ai.lastUse = st.t; st.stats.uses[id] = (st.stats.uses[id] || 0) + 1;
  st.events.push({ type: 'use', j, id, left: id === 'nitro3' && ks.slots[0] === sl ? sl.n : 0 });
  const fx = Math.cos(k.heading), fz = Math.sin(k.heading);
  if (id === 'nitro' || id === 'nitro3') { k.boostT = Math.max(k.boostT, IT.nitro.t); k.boostMul = IT.nitro.mul; k.lastBoostTier = 1; k.boostFlash = 0.35; }
  else if (id === 'donut') { dropDonut(st, j, k, track); shift(ks); }
  else if (id === 'glove') st.proj.push({ kind: 'glove', uid: st.uid++, owner: j, target: aheadOf(st, j), prog: st.prog[j] + 2.5, lat: k.lat, x: k.x + fx * 2.5, y: k.y + IT.glove.y, z: k.z + fz * 2.5, t: 0, a: k.heading });
  else if (id === 'title') { st.proj.push({ kind: 'title', uid: st.uid++, owner: j, target: st.lead, prog: st.prog[j] + 2, lat: k.lat, x: k.x, y: k.y + IT.title.y, z: k.z, t: 0, a: k.heading, phase: 'fly', hoverT: 0 });
    st.stats.titles++; st.events.push({ type: 'title', j, target: st.lead }); }
  else if (id === 'tumble') st.proj.push({ kind: 'tumble', uid: st.uid++, owner: j, x: k.x + fx * 2.4, y: k.y + IT.tumble.y, z: k.z + fz * 2.4, dx: fx, dz: fz, idx: k.idx, lat: k.lat, t: 0, spin: 0, bounces: 0 });
  else if (id === 'cloak') { ks.ghost = IT.cloak.t; ks.steal = IT.cloak.steal; k.ghost = true; }
  else if (id === 'charge') ks.armor = IT.charge.t;
  else if (id === 'gong') gongBlast(st, j, k, karts);
  else if (id === 'supply') { // the crate parachutes in: every empty slot gets a roll from the back-of-pack row (never another Supply Drop)
    for (let q = 0; q < 2; q++) if (!ks.slots[q]) ks.slots[q] = newSlot(st, rollFor(st, j, rnd, -1, false, BACK_ROW, true), IT.supply.t);
    st.fx.push({ kind: 'crate', j, t: 0, dur: IT.supply.t }); }
}

// ---------------- CPU item use: simple rules with a small reaction delay, the same button presses a player makes ----------------
function someoneBehind(st, j, karts) { const k = karts[j]; for (let q = 0; q < karts.length; q++) { if (q === j || st.ks[q].ghost > 0) continue; const d = st.prog[j] - st.prog[q]; if (d > 0.5 && d < IT.cpu.behind && Math.abs(karts[q].lat - k.lat) < IT.cpu.behindLat) return true; } return false; }
function threatened(st, j, karts) { const k = karts[j], C = IT.cpu;
  for (const P of st.proj) { if (P.dead) continue;
    if (P.kind === 'glove' && P.target === j && st.prog[j] - P.prog < C.threatGlove) return true;
    if (P.kind === 'title' && P.target === j && (P.phase === 'hover' || st.prog[j] - P.prog < C.threatTitle)) return true;
    if (P.kind === 'tumble' && P.owner !== j) { const dx = k.x - P.x, dz = k.z - P.z; if (dx * dx + dz * dz < C.threatTumble * C.threatTumble && dx * P.dx + dz * P.dz > 0) return true; } }
  return false; }
function inLineAhead(st, j, karts) { const k = karts[j]; for (let q = 0; q < karts.length; q++) { if (q === j || st.ks[q].ghost > 0) continue; const d = st.prog[q] - st.prog[j]; if (d > 4 && d < IT.cpu.aimAhead && Math.abs(karts[q].lat - k.lat) < IT.cpu.aimLat) return true; } return false; }
function crowd(st, j, karts) { const k = karts[j], R2 = IT.gong.r * IT.gong.r; let c = 0; for (let q = 0; q < karts.length; q++) { if (q === j) continue; const b = karts[q], dx = b.x - k.x, dz = b.z - k.z; if (dx * dx + dz * dz < R2 && !immune(st, q, b)) c++; } return c; }
function cpuButton(st, j, karts, track, rnd, dt) {
  const ks = st.ks[j], ai = ks.ai, k = karts[j], C = IT.cpu, s0 = ks.slots[0];
  if (ai.react < 0) ai.react = C.react[0] + rnd() * (C.react[1] - C.react[0]);
  if (ai.tapping) { ai.tapping = false; return false; }                 // a tap: down one tick, up the next
  if (ks.held) { if (someoneBehind(st, j, karts)) ai.clearT = 0; else ai.clearT += dt; return ai.clearT < C.letGo; } // keep the shield while someone is close behind
  if (!s0 || s0.roll > 0 || ks.fin || k.respawnT > 0 || k.spinT > 0) { ai.wantT = -1; return false; }
  if (ai.item !== s0.uid) { ai.item = s0.uid; ai.gotT = st.t; ai.wait = C.wait[0] + rnd() * (C.wait[1] - C.wait[0]); }
  let want = false, hold = false; const id = s0.id;
  if (id === 'nitro' || id === 'nitro3') want = straightOf(track)[k.idx] && k.boostT <= 0.05 && !k.jump && k.mode !== 'drift' && k.speed > 35 && st.t - ai.lastUse > C.nitroGap;
  else if (SHIELD[id]) { if (someoneBehind(st, j, karts)) hold = true; // shield up while someone is close behind
    else want = st.t - ai.gotT > ai.wait && (id === 'donut' || inLineAhead(st, j, karts) || st.t - ai.gotT > ai.wait + C.aimMax); } // a Tumbleweed waits a moment for someone ahead in line
  else if (id === 'glove') { const a = aheadOf(st, j), long = st.t - ai.gotT > C.longHold; // fire at 15-80 m; held a long time, at anyone the glove can still catch
    if (a >= 0) { const g = st.prog[a] - st.prog[j]; want = g >= C.gloveMin && (g <= C.gloveMax || (long && g <= C.gloveReach)); } else want = st.t - ai.gotT > C.gloveFirst; }
  else if (id === 'gong') want = threatened(st, j, karts) || crowd(st, j, karts) >= (st.t - ai.gotT > C.longHold ? 1 : C.crowd);
  else want = true; // Title Shot, Full Charge, Supply Drop, Spy Cloak: soon after getting them
  if (!want && !hold) { ai.wantT = -1; return false; }
  if (ai.wantT < 0) ai.wantT = st.t;
  if (st.t - ai.wantT < ai.react) return false;
  ai.wantT = -1; if (hold) { ai.clearT = 0; return true; }
  ai.tapping = true; return true;
}

// ---------------- the step: one fixed tick of every item outcome ----------------
// karts: kart objects (index = racer slot); input: per kart, the ITEM button held this tick (ignored for CPU karts)
function step(st, karts, track, dt, rnd, input) {
  dt = dt || 1 / 60; st.t += dt; const E = st.events; E.length = 0;
  const S = track.S, N = track.N, L = track.L, n = karts.length;
  // progress and race order
  for (let j = 0; j < n; j++) { const k = karts[j]; st.prog[j] = k.lap * L + S[k.idx].s; st.ks[j].fin = k.lap >= st.laps; }
  const o = st.order; o.length = 0; for (let j = 0; j < n; j++) o.push(j); o.sort((a, b) => st.prog[b] - st.prog[a] || a - b);
  for (let q = 0; q < n; q++) st.place[o[q]] = q + 1;
  st.lead = -1; for (const j of o) if (!st.ks[j].fin) { st.lead = j; break; }
  // per-kart timers: roulette, invincibility, cloak (and its steal), armour, wall contact, speed history
  for (let j = 0; j < n; j++) { const ks = st.ks[j], k = karts[j];
    ks.hist[ks.hi] = k.speed; ks.hi = (ks.hi + 1) % IT.slowWin;
    if (k.wallHit) ks.wallT = 1; else if (ks.wallT > 0) ks.wallT -= dt;
    for (let q = 0; q < 2; q++) { const sl = ks.slots[q]; if (sl && sl.roll > 0) { sl.roll -= dt; if (sl.roll <= 0) { sl.roll = 0; E.push({ type: 'ready', j, id: sl.id, slot: q }); } } }
    if (ks.inv > 0) ks.inv -= dt;
    if (ks.ghost > 0) { ks.ghost -= dt; if (ks.steal > 0 && (ks.steal -= dt) <= 0) doSteal(st, j, karts); if (ks.ghost <= 0) { ks.ghost = 0; E.push({ type: 'cloakEnd', j }); } }
    k.ghost = ks.ghost > 0;
    if (ks.armor > 0) { ks.armor -= dt; k.boostT = Math.max(k.boostT, Math.min(Math.max(ks.armor, 0), 0.25)); k.boostMul = Math.max(k.boostMul || 1, IT.charge.mul); k.lastBoostTier = 2; k.waveImmune = Math.max(k.waveImmune || 0, 0.25);
      if (ks.armor <= 0) { ks.armor = 0; if (k.boostMul > IT.charge.after) k.boostMul = IT.charge.after; E.push({ type: 'chargeEnd', j }); } }
    if (k.respawnT > 0) ks.held = false;
    if (k.spinT <= 0 && k.spinDur) k.spinDur = 0; }
  // buttons: players from input, CPUs decide; press fires slot 1 (Donut / Tumbleweed: press trails it behind, release drops / fires)
  for (let j = 0; j < n; j++) { const ks = st.ks[j], k = karts[j];
    const btn = st.cpu[j] ? cpuButton(st, j, karts, track, rnd, dt) : !!(input && input[j]);
    const pressed = btn && !ks.btn, released = !btn && ks.btn; ks.btn = btn;
    if (ks.fin || k.respawnT > 0 || k.spinT > 0) { ks.held = false; continue; }
    const s0 = ks.slots[0];
    if (ks.held) { if (!s0 || !SHIELD[s0.id]) ks.held = false; else if (released) use(st, j, k, karts, track, rnd); }
    else if (pressed && s0 && s0.roll <= 0) { if (SHIELD[s0.id]) { ks.held = true; E.push({ type: 'hold', j, id: s0.id }); } else use(st, j, k, karts, track, rnd); } }
  // boxes: respawn, then pickups (anti-sandbag: slowing hard, stopping, reversing or the same box again gives only weak items)
  for (const b of st.boxes) if (b.t > 0) b.t -= dt;
  for (let j = 0; j < n; j++) { const ks = st.ks[j], k = karts[j]; if (ks.fin || k.respawnT > 0) continue; const s = S[k.idx].s;
    for (let r = 0; r < st.rows.length; r++) { const R = st.rows[r]; if (Math.abs(wrapd(R.s - s, L)) > IT.reachS + 1) continue;
      for (const b of R.boxes) { if (b.t > 0 || Math.abs(b.lat - k.lat) > IT.reachLat || Math.abs(k.y + 0.6 - b.y) > IT.reachY || Math.abs(wrapd(b.s - s, L)) > IT.reachS) continue;
        b.t = IT.respawn; st.stats.boxes++;
        const again = ks.lastRow === r && st.t - ks.lastRowT < IT.rowOnce, sameBox = ks.lastBox === b.uid && st.t - ks.lastBoxT < IT.sameBox;
        ks.lastBox = b.uid; ks.lastBoxT = st.t; const f = freeSlot(ks);
        if (again || f < 0) { if (f < 0 && !again) st.stats.full++; E.push({ type: 'box', j, uid: b.uid, got: false, x: b.x, y: b.y, z: b.z }); continue; }
        ks.lastRow = r; ks.lastRowT = st.t;
        const recovering = k.spinT > 0 || ks.inv > 0 || ks.wallT > 0 || st.t < 6, vOld = ks.hist[ks.hi];
        const reversing = k.speed < -0.5 || Math.cos(k.travel - S[k.idx].a) < 0;
        const weakOnly = sameBox || reversing || (!recovering && (vOld - k.speed > IT.slowDv || k.speed < IT.stopV));
        const id = rollFor(st, j, rnd, r, weakOnly, null, false); ks.slots[f] = newSlot(st, id); ks.picks++; st.stats.picks[id] = (st.stats.picks[id] || 0) + 1;
        E.push({ type: 'box', j, uid: b.uid, got: true, x: b.x, y: b.y, z: b.z }); E.push({ type: 'pickup', j, slot: f, id, weak: weakOnly }); } } }
  // projectiles
  for (const P of st.proj) { if (P.dead) continue; P.t += dt;
    if (P.kind === 'glove') { const G = IT.glove; let tk = P.target >= 0 ? karts[P.target] : null;
      if (tk && (st.ks[P.target].ghost > 0 || st.ks[P.target].fin || tk.respawnT > 0)) { P.target = -1; tk = null; } // lost its target: flies on along the course
      P.prog += G.v * dt; let gap = 1e9;
      if (tk) { gap = st.prog[P.target] - P.prog; if (gap < 0.5) { P.prog = st.prog[P.target] - 0.5; gap = 0.5; } } // it homes in: never overshoots its target
      const want = tk ? tk.lat : P.lat, rate = gap < G.home ? G.latFast : G.latSlow; P.lat += clamp(want - P.lat, -rate * dt, rate * dt);
      const s = ((P.prog % L) + L) % L, i = Math.round(s / track.step) % N, p = S[i];
      P.lat = clamp(P.lat, -((p.wl || 12) - 0.8), (p.wr || 12) - 0.8);
      const md = track.medianAt ? track.medianAt(s) : null; if (md && md.b - md.a > 0.1 && P.lat > md.a - 0.6 && P.lat < md.b + 0.6) P.lat = want < (md.a + md.b) / 2 ? md.a - 0.6 : md.b + 0.6;
      const nx = p.x + p.nx * P.lat, nz = p.z + p.nz * P.lat; if (P.t > dt * 1.5) P.a = Math.atan2(nz - P.z, nx - P.x); P.x = nx; P.z = nz;
      P.y = p.air ? (track.glideY ? track.glideY(s) + 0.5 : P.y) : (track.groundAt ? track.groundAt(i, P.lat, s) : 0) + G.y;
      if (tk && gap < 15) P.y += (tk.y + 0.7 - P.y) * (1 - gap / 15);
      if (P.t > G.life) { P.dead = true; pop(st, P.x, P.y, P.z, 'glove'); continue; }
      for (let q = 0; q < n && !P.dead; q++) { if (q === P.owner) continue; const b = karts[q], dx = b.x - P.x, dz = b.z - P.z; if (dx * dx + dz * dz > G.r * G.r || Math.abs(b.y + 0.5 - P.y) > 1.8) continue;
        const r = touch(st, q, b, P.x, P.z, P.owner, 'glove'); if (r !== 'pass') { P.dead = true; if (r !== 'hit') pop(st, P.x, P.y, P.z, 'glove'); } } }
    else if (P.kind === 'title') { const TT = IT.title;
      if (P.phase === 'fly') { const tj = st.lead; if (tj < 0 || P.t > TT.life) { P.dead = true; pop(st, P.x, P.y, P.z, 'title'); continue; } P.target = tj; const tk = karts[tj];
        P.prog += TT.v * dt; let gap = st.prog[tj] - P.prog; if (gap < 0) { P.prog = st.prog[tj]; gap = 0; }
        P.lat += clamp(tk.lat - P.lat, -10 * dt, 10 * dt); const s = ((P.prog % L) + L) % L, i = Math.round(s / track.step) % N, p = S[i];
        const nx = p.x + p.nx * P.lat, nz = p.z + p.nz * P.lat; P.a = Math.atan2(nz - P.z, nx - P.x); P.x = nx; P.z = nz;
        P.y = (p.air ? (track.glideY ? track.glideY(s) : P.y - TT.y) : (track.groundAt ? track.groundAt(i, P.lat, s) : 0)) + TT.y;
        if (gap < TT.near) { P.phase = 'hover'; P.hoverT = 0; E.push({ type: 'titleHover', j: tj }); } }
      else { const tk = karts[P.target]; P.hoverT += dt; P.x = tk.x; P.z = tk.z; P.y = tk.y + TT.hoverY; P.a = tk.heading;
        if (P.hoverT >= TT.hover) { // the slam: flattens the leader and spins the karts right next to them
          P.dead = true; let spun = 0; const R2 = TT.r * TT.r;
          for (let q = 0; q < n; q++) { const b = karts[q], dx = b.x - tk.x, dz = b.z - tk.z; if (dx * dx + dz * dz > R2 || Math.abs(b.y - tk.y) > 4) continue; if (!immune(st, q, b)) { hit(st, q, b, P.owner, 'title'); spun++; } }
          st.stats.titleHits++; st.fx.push({ kind: 'slam', x: tk.x, y: tk.y, z: tk.z, t: 0, dur: 0.6 }); E.push({ type: 'titleHit', j: P.target, by: P.owner, spun, x: tk.x, y: tk.y, z: tk.z }); } } }
    else if (P.kind === 'tumble') { const TB = IT.tumble; P.x += P.dx * TB.v * dt; P.z += P.dz * TB.v * dt; P.spin += TB.v * dt / 0.75;
      P.idx = track.nearest(P.x, P.z, P.idx); const p = S[P.idx];
      if (p.air) { P.dead = true; pop(st, P.x, P.y, P.z, 'tumble'); continue; } // rolled off over the bay
      let lat = (P.x - p.x) * p.nx + (P.z - p.z) * p.nz; const limR = (p.wr || 12) - TB.wall, limL = -((p.wl || 12) - TB.wall);
      if (lat > limR) { P.x -= p.nx * (lat - limR); P.z -= p.nz * (lat - limR); lat = limR; bounceP(st, P, p, 1); }
      else if (lat < limL) { P.x += p.nx * (limL - lat); P.z += p.nz * (limL - lat); lat = limL; bounceP(st, P, p, -1); }
      const md = track.medianAt ? track.medianAt(p.s) : null;
      if (md && md.b - md.a > 0.3) { const a = md.a - 0.5, b = md.b + 0.5; if (lat > a && lat < b) { const side = P.lat < (md.a + md.b) / 2 ? -1 : 1, to = side < 0 ? a : b; P.x += p.nx * (to - lat); P.z += p.nz * (to - lat); lat = to; bounceP(st, P, p, -side); } }
      P.lat = lat; P.y = (track.groundAt ? track.groundAt(P.idx, lat, p.s) : 0) + TB.y;
      if (P.t > TB.life) { P.dead = true; pop(st, P.x, P.y, P.z, 'tumble'); continue; }
      for (let q = 0; q < n && !P.dead; q++) { if (q === P.owner && P.t < TB.grace) continue; const b = karts[q], dx = b.x - P.x, dz = b.z - P.z; if (dx * dx + dz * dz > TB.r * TB.r || Math.abs(b.y + 0.5 - P.y) > 1.8) continue;
        const r = touch(st, q, b, P.x, P.z, P.owner, 'tumble'); if (r !== 'pass') { P.dead = true; if (r !== 'hit') pop(st, P.x, P.y, P.z, 'tumble'); } } } }
  // projectiles meet traps and each other: both burst (the Title Shot flies over everything)
  for (const P of st.proj) { if (P.dead || P.kind === 'title') continue;
    for (const D of st.traps) { if (D.dead) continue; const dx = D.x - P.x, dz = D.z - P.z; if (dx * dx + dz * dz < 1.4 * 1.4 && Math.abs(D.y - P.y) < 1.6) { D.dead = P.dead = true; pop(st, D.x, D.y, D.z, 'donut'); pop(st, P.x, P.y, P.z, P.kind); break; } }
    if (P.dead) continue;
    for (const Q of st.proj) { if (Q === P || Q.dead || Q.kind === 'title') continue; const dx = Q.x - P.x, dz = Q.z - P.z; if (dx * dx + dz * dz < 1.6 * 1.6 && Math.abs(Q.y - P.y) < 1.6) { Q.dead = P.dead = true; pop(st, P.x, P.y, P.z, P.kind); pop(st, Q.x, Q.y, Q.z, Q.kind); break; } } }
  // traps (donuts on the road): whoever runs into one skids into a spin
  for (const D of st.traps) { if (D.dead) continue; D.t += dt; if (D.t > IT.donut.life) { D.dead = true; pop(st, D.x, D.y, D.z, 'donut'); continue; }
    for (let q = 0; q < n; q++) { if (q === D.owner && D.t < IT.donut.grace) continue; const b = karts[q], dx = b.x - D.x, dz = b.z - D.z; if (dx * dx + dz * dz > IT.donut.r * IT.donut.r || Math.abs(b.y - D.y) > 1.5) continue;
      const r = touch(st, q, b, D.x, D.z, D.owner, 'donut'); if (r === 'hit' || r === 'break') { D.dead = true; if (r === 'break') pop(st, D.x, D.y, D.z, 'donut'); break; } } }
  // Full Charge: karts it runs into spin out; it breaks traps and projectiles it touches
  for (let j = 0; j < n; j++) { const ks = st.ks[j]; if (ks.armor <= 0) continue; const k = karts[j], R2 = IT.charge.r * IT.charge.r;
    for (let q = 0; q < n; q++) { if (q === j) continue; const b = karts[q], dx = b.x - k.x, dz = b.z - k.z; if (dx * dx + dz * dz < R2 && Math.abs(b.y - k.y) < 1.2 && !immune(st, q, b)) { hit(st, q, b, j, 'charge'); E.push({ type: 'chargeHit', j, v: q, x: b.x, y: b.y, z: b.z }); } }
    for (const D of st.traps) { if (!D.dead && (D.x - k.x) ** 2 + (D.z - k.z) ** 2 < 1.8 * 1.8) { D.dead = true; pop(st, D.x, D.y, D.z, 'donut'); } } }
  // effects (gong rings, crates, slams) age; dead things are removed in place
  for (const f of st.fx) f.t += dt;
  compact(st.proj, ALIVE); compact(st.traps, ALIVE); compact(st.fx, FX_ALIVE);
  return E;
}
// a tumbleweed meets a wall (side +1 right, -1 left, as the track normal): it bounces off, mirror-like
function bounceP(st, P, p, side) { const d = P.dx * p.nx + P.dz * p.nz; if (d * side > 0) { P.dx -= 2 * d * p.nx; P.dz -= 2 * d * p.nz; P.bounces++; st.events.push({ type: 'bounce', x: P.x, y: P.y, z: P.z }); } }
const ALIVE = o => !o.dead, FX_ALIVE = f => f.t < f.dur;
function compact(a, keep) { let w = 0; for (let r = 0; r < a.length; r++) if (keep(a[r])) a[w++] = a[r]; a.length = w; }

// debug / tests: put an item straight into a kart's free slot (roll 0 = ready now)
function give(st, j, id, roll) { const ks = st.ks[j], f = freeSlot(ks); if (f < 0) return false; ks.slots[f] = newSlot(st, id, roll == null ? 0 : roll); return true; }
// where a held Donut / Tumbleweed trails (for drawing)
function heldPos(k) { return { x: k.x - Math.cos(k.heading) * IT.hold.back, z: k.z - Math.sin(k.heading) * IT.hold.back }; }

return { IDS, INFO, IT, ODDS, STRONG, WEAK, SHIELD, BACK_ROW, rng, create, step, oddsRow, pickItem, rollFor, give, hit, immune, aheadOf, heldPos, straightOf };
})();
if (typeof module !== 'undefined') module.exports = ITEMS;
