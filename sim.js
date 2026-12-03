// Turbo Loop handling sim. Pure JS, no rendering. Runs in node (tests) and the browser.
// Units: metres, seconds, radians. Fixed tick 60 Hz (MK8 runs its kart logic per 60 Hz frame).
(function (root) {
'use strict';
const DEG = Math.PI / 180;
const T = {
  dt: 1 / 60,
  vmax: 60,            // m/s cruise top speed (raised from 24 on request: ~25 % faster)
  accel0: 35,          // m/s^2 launch, falls off as v^2 -> ~2.5 s to 90 %
  coastDecel: 8,
  brakeDecel: 40,
  reverseMax: 7,
  steerSlew: 9,        // /s, smooths digital steering (keys, touch buttons)
  yawHigh: 0.66,       // rad/s full steer at speed (MK8 0.011 rad/frame)
  yawLow: 1.45,        // rad/s full steer at low speed
  gripSlipRate: 11,    // /s travel dir chases body
  hopTime: 0.14, hopHeight: 0.28,
  driftMinSpeed: 7, driftStartFrac: 0.55,   // a drift only starts above 55 % of top speed (MKWii data)
  driftYawWide: 0.42, driftYawNeutral: 0.78, driftYawTight: 1.14,   // rad/s (MK8 0.019 rad/frame tight)
  driftEntryRamp: 0.30, // s for the path to bend in (kart swings out first)
  betaBase: 28 * DEG, betaTight: 5 * DEG, betaWide: 8 * DEG,   // true slip; looks ~34-40 deg on screen from the chase cam
  betaTauEntry: 0.125, betaTauHold: 0.18, betaOmegaExit: 13,   // entry fits 3 footage drifts: ~55 % of hold angle at +0.1 s, ~78 % at +0.2 s
  driftSpeedTight: 0.955, driftSpeedNeutral: 0.975, driftSpeedWide: 0.99,   // turning costs speed; tight costs most
  gripTurnLoss: 0.035, airTurnLoss: 0.02,
  mtRateTight: 5, mtRateLoose: 2, mtTight: 0.25, touchFast: 0.30,   // touch fast-charge needs 30 % slider deflection (pad parity)
  driftHoldFrac: 0.5,  // a drift ends below 50 % of top speed (MK8 DX)
  mtThresh: [242, 514, 786],   // MK8 DX mini-turbo Lv10 (the wiki "Default" row 250/660/1100 is a fallback no build uses)
  mtFrames: [30, 90, 150],
  boostMul: 1.10, boostAccel: 60,   // MK8 boost accel 0.125-0.135 u/f per frame ~ 60 m/s^2: the x1.1 arrives in ~10 frames
  halfRoad: 10.8, wallDist: 12.3, kartHalfW: 0.75,
  wallDrag: 0.30, wallLoss: [0.08, 0.22], wallKiss: 4, wallHeadOn: 0.30, // walls: drag per second while touching, glancing-hit loss 4..40 deg, kiss angle, head-on keep   // default road; each zone sets its own width (reference study: 8-11 kart widths)
  grassCap: 0.55, grassDecel: 44,
  g: 26,               // m/s^2 game gravity (heavier than real, like most kart racers)
  rampVy: 8.2,         // launch speed off a kicker ramp
  trickWindow: 0.16, trickBoost: 0.45, trickMul: 1.3,   // jump boost: short and strong
  dashTime: 1.0, dashMul: 1.22,
  glideG: 10, glideSink: 9, glideYaw: 0.62,   // glide: gentle fall, capped sink rate, soft steering
  spinTime: 0.85, spinKeep: 0.45,             // wave hit: spin-out
  bumpBoost: 0.75, bumpMul: 1.2, ringBoost: 0.8, ringMul: 1.18,
  respawnTime: 1.3,
};

function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function lerp(a, b, t) { return a + (b - a) * t; }
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
function smooth01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

// ---------- Track: closed centripetal Catmull-Rom through control points ----------
function buildTrack(pts, opts) {
  opts = opts || {};
  const step = opts.step || 0.5;
  const n = pts.length;
  const dense = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const seg = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const m = Math.max(4, Math.ceil(seg / 0.25));
    for (let j = 0; j < m; j++) dense.push(catmull(p0, p1, p2, p3, j / m));
  }
  // resample evenly by arc length
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) { const a = dense[i - 1], b = dense[i % dense.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = cum[dense.length];
  const N = Math.round(L / step);
  const S = [];
  let k = 0;
  for (let i = 0; i < N; i++) {
    const s = (i / N) * L;
    while (cum[k + 1] < s) k++;
    const a = dense[k], b = dense[(k + 1) % dense.length];
    const t = (s - cum[k]) / (cum[k + 1] - cum[k] || 1);
    S.push({ x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), s });
  }
  for (let i = 0; i < N; i++) {
    const a = S[(i - 1 + N) % N], b = S[(i + 1) % N];
    let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    S[i].tx = tx; S[i].tz = tz; S[i].nx = -tz; S[i].nz = tx; // normal = left of travel (x right, z down => rotate)
    S[i].a = Math.atan2(tz, tx);
  }
  for (let i = 0; i < N; i++) {
    const a = S[(i - 2 + N) % N], b = S[(i + 2) % N];
    S[i].curv = angDiff(b.a, a.a) / (4 * step); // signed curvature 1/m
  }
  const track = { S, N, L, step };
  track.nearest = function (x, z, hint) {
    let best = -1, bd = 1e18;
    if (hint != null && hint >= 0) {
      for (let o = -80; o <= 80; o++) { const i = (hint + o + N) % N, p = S[i]; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } }
      if (bd < 30 * 30) return best;
    }
    for (let i = 0; i < N; i++) { const p = S[i]; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } }
    return best;
  };
  return track;
}
function catmull(p0, p1, p2, p3, t) {
  // centripetal (alpha 0.5)
  const al = 0.5;
  const d = (a, b) => Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]), al) || 1e-4;
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const tt = lerp(t1, t2, t);
  const L = (a, b, ta, tb) => [((tb - tt) * a[0] + (tt - ta) * b[0]) / (tb - ta), ((tb - tt) * a[1] + (tt - ta) * b[1]) / (tb - ta)];
  const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
  const B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
  return L(B1, B2, t1, t2);
}

// v3 course "Gull Cove" (rework 2): an original Mediterranean harbour course built from the Mario Kart 8
// and Mario Kart World reference study: narrow walled streets with bunting overhead, a fountain piazza
// split, a canal you race on beside a quayside street, two hairpins up to the cliffs, a banked turn
// round the lighthouse, a headland cut, the sea cave, a glide over the bay, the beach boardwalk, waves on
// the causeway and a humpback bridge to the line. Jumps come from the road's own shape, no add-on ramps.
const TRACK_SEGS = [
  ['S', 130],        // 0  harbour promenade: start / finish
  ['A', 60, -90],    // 1  T1: left into the old town, under an arch
  ['S', 40],         // 2  narrow street
  ['A', 65, 70],     // 3  esses between the houses
  ['A', 65, -70],    // 4
  ['S', 50],         // 5  fountain piazza: go left or right of the fountain
  ['A', 60, 90],     // 6  out of the piazza
  ['S', 40],         // 7  street down to the water
  ['A', 70, -90],    // 8  onto the canal
  ['S', 0],          // 9  canal (solved): race on the water or along the quay
  ['A', 70, -100],   // 10 leave town, start climbing
  ['S', 60],         // 11
  ['A', 55, 170],    // 12 hairpin 1
  ['S', 120],        // 13 terraced street up the hill, under the aqueduct
  ['A', 55, -170],   // 14 hairpin 2
  ['S', 109.3],      // 15 clifftop: crest jump under the GP gantry
  ['A', 200, 28],    // 16 fast sweeper out towards the cliff edge (flat out)
  ['C', 150, 42, -138], // 17 lighthouse turn: tightens from 150 m to 42 m round the point (late apex)
  ['A', 160, 60],    // 18 headland sweeper: grass cut with dash pads on the inside
  ['S', 49.7],       // 19 the dive: the road drops into the cave mouth
  ['A', 90, 45],     // 20 sea cave: ledge lane or low road
  ['A', 90, -25],    // 21
  ['S', 60],         // 22 cave mouth, glide pad
  ['A', 300, -40],   // 23 glide over the bay (rings)
  ['S', 180],        // 24 beach boardwalk
  ['A', 85, -110],   // 25 beach corner
  ['S', 0],          // 26 causeway (solved): waves, then the humpback bridge
  ['A', 90, 10],     // 27
  ['S', 40],         // 28
];
const FREE_SEGS = [9, 26];
// length of an arc ('A': radius, degrees) or a variable-radius corner ('C': entry radius, exit radius, degrees; the curvature
// changes linearly along it, so its length is the angle over the mean curvature)
function segLen(s) { if (s[0] === 'S') return s[1]; if (s[0] === 'C') return Math.abs(s[3]) * Math.PI / 180 / ((1 / s[1] + 1 / s[2]) / 2); return s[1] * Math.abs(s[2]) * Math.PI / 180; }
function turtle(segs, free) {
  const run = (lens) => { let x = 0, z = 0, h = 0; const pts = [[x, z]];
    for (let i = 0; i < segs.length; i++) { const s = segs[i];
      if (s[0] === 'S') { const L = free.includes(i) ? lens[free.indexOf(i)] : s[1]; const n = Math.max(1, Math.ceil(L / 4)); for (let j = 1; j <= n; j++) pts.push([x + Math.cos(h) * L * j / n, z + Math.sin(h) * L * j / n]); x += Math.cos(h) * L; z += Math.sin(h) * L; }
      else if (s[0] === 'C') { const L = segLen(s, i), k0 = 1 / s[1], k1 = 1 / s[2], sg = Math.sign(s[3]), n = Math.ceil(L / 3), ds = L / n; // curvature ramps linearly from 1/R0 to 1/R1 (a tightening or opening corner)
        for (let j = 1; j <= n; j++) { const dh = sg * (k0 + (k1 - k0) * (j - 0.5) / n) * ds; x += Math.cos(h + dh / 2) * ds; z += Math.sin(h + dh / 2) * ds; h += dh; pts.push([x, z]); } }
      else { const R = s[1], a = s[2] * Math.PI / 180, sg = Math.sign(a); const cx = x + Math.cos(h + sg * Math.PI / 2) * R, cz = z + Math.sin(h + sg * Math.PI / 2) * R; const n = Math.ceil(Math.abs(a) * R / 3); const a0 = h - sg * Math.PI / 2; for (let j = 1; j <= n; j++) { const t = a0 + a * j / n; pts.push([cx + Math.cos(t) * R, cz + Math.sin(t) * R]); } h += a; x = pts[pts.length - 1][0]; z = pts[pts.length - 1][1]; } }
    return { pts, x, z, h }; };
  const r0 = run([0, 0]), r1 = run([1, 0]), r2 = run([0, 1]);
  const ax = r1.x - r0.x, az = r1.z - r0.z, bx = r2.x - r0.x, bz = r2.z - r0.z, det = ax * bz - az * bx;
  const l1 = (-r0.x * bz + r0.z * bx) / det, l2 = (-ax * r0.z + az * r0.x) / det;
  const r = run([l1, l2]); r.pts.pop();
  const out = [];
  for (const p of r.pts) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1) out.push(p); }
  const marks = []; let acc = 0;
  for (let i = 0; i < segs.length; i++) { marks.push(acc); const sg = segs[i]; acc += sg[0] === 'S' ? (free.includes(i) ? [l1, l2][free.indexOf(i)] : sg[1]) : segLen(sg, i); }
  out.marks = marks; out.total = acc; out.free = [l1, l2];
  return out;
}
const TRACK_POINTS = turtle(TRACK_SEGS, FREE_SEGS);
const SEA_Y = 0;
// Owner, 29 Nov: "the track feels narrow" -> everything ~35 % wider. Each road half-width is scaled by WIDEN; the pavement between
// kerb and wall keeps its real width; lanes, pads, waves, rings and the tram move out with the road edge they belong to.
const WIDEN = 1.35;
function widenCourse(F, W) {
  for (const z of F.widths) { if (z.rl != null) { const r2 = z.rl * W; if (z.wl != null) z.wl += r2 - z.rl; z.rl = r2; } if (z.rr != null) { const r2 = z.rr * W; if (z.wr != null) z.wr += r2 - z.rr; z.rr = r2; } }
  const edge = (lat, half) => lat + Math.sign(lat) * half * (W - 1);   // keep a lane's distance from the road edge it sits by
  for (const d of F.dash) { if (d.glide) { d.lat0 *= W; d.lat1 *= W; } else if (d.edgeHalf && d.grass) { const sh = Math.sign(d.lat0 + d.lat1) * d.edgeHalf * (W - 1); d.lat0 += sh; d.lat1 += sh; } else if (d.edgeHalf) { d.lat0 = edge(d.lat0, d.edgeHalf); d.lat1 = edge(d.lat1, d.edgeHalf); } }
  for (const w of F.waves) w.lat1 = edge(w.lat1, 8);
  for (const r of F.rings) r.lat *= W;
  for (const t of F.trams) t.lat *= W;
  F.glide.half1 *= W;
  return F;
}
function courseFeatures(track) {
  const m = TRACK_POINTS.marks, f = track.L / TRACK_POINTS.total;
  const at = (seg, off) => (m[seg] + (off || 0)) * f;
  const lip = at(22, 58), land = at(23, 150), touch = at(23, 178); // glide: off the cave mouth, over the bay, down onto the boardwalk
  const canalLen = TRACK_POINTS.free[0], cwLen = TRACK_POINTS.free[1];
  return widenCourse({
    // round 46: the old-town streets climb 7 m to a brow and drop into the piazza (the fountain appears over the crest), then
    // fall to the canal; the hill climbs to the clifftop, the lighthouse point is the high point (31.5 m), and the road dives
    // ~9 m off the headland into the cave mouth. All of it is the road's own height (no add-on ramps).
    heights: [[0, 2], [at(1, 0), 2], [at(2, 10), 2.8], [at(3, 40), 5.8], [at(4, 42), 9.2], [at(5, 4), 7.2], [at(5, 44), 6.8], [at(6, 60), 5.2], [at(7, 30), 3.4], [at(8, 50), 2.0], [at(9, 0), 1.6], [at(9, canalLen), 1.6],
      [at(11, 0), 6], [at(12, 0), 10], [at(13, 0), 15], [at(14, 0), 19.5], [at(15, 0), 24], [at(16, 0), 29], [at(17, 0), 30.5], [at(17, 100), 31.5], [at(18, 60), 31], [at(18, 120), 29], [at(19, 0), 26.6], [at(20, 0), 22.5],
      [at(21, 0), 21.6], [at(22, 0), 21], [lip, 21], [land, 2.6], [touch, 2.6], [at(25, 0), 2.6], [at(26, 0), 2.2], [track.L, 2]],
    // natural jumps: a sharp crest on the clifftop and a humpback bridge on the causeway (launch only at speed)
    humps: [{ s: at(15, 48), h: 2.6, w: 30 }, { s: at(26, cwLen - 26), h: 2.8, w: 30 }],
    banks: [[at(12, 5), at(13, 0), 7], [at(14, 5), at(15, 0), 7], [at(17, 70), at(18, 4), 14], [at(25, 10), at(26, 0), 6]],   // the lighthouse turn banks where it tightens
    widths: [
      { s0: -40, s1: at(1, 20), rl: 9, rr: 9, wl: 10, wr: 10.5 },                    // promenade
      { s0: at(1, 20), s1: at(5, -10), rl: 7.5, rr: 7.5, wl: 8.9, wr: 8.9 },          // old-town streets (a kerb's width of pavement before the house fronts)
      { s0: at(5, -10), s1: at(6, 20), rl: 13, rr: 13, wl: 14, wr: 14 },              // piazza
      { s0: at(6, 20), s1: at(8, 0), rl: 7, rr: 7, wl: 8.4, wr: 8.4 },
      { s0: at(8, 10), s1: at(10, 10), rl: 13, rr: 8, wl: 14, wr: 8.8 },              // canal (water lane left) + quay (right)
      { s0: at(10, 10), s1: at(15, 0), rl: 8, rr: 8, wl: 9.2, wr: 9.2 },              // hill road
      { s0: at(15, 0), s1: at(18, 0), rl: 9, rr: 9, wl: 10.5, wr: 10.5 },             // clifftop, sweeper and lighthouse turn (low rail on the sea side, the drop beyond)
      { s0: at(18, 14), s1: at(18, 150), wr: 36 },                                    // headland sweeper: open grass inside
      { s0: at(20, 0), s1: lip, rl: 10, rr: 9, wl: 11.5, wr: 10.5 },                  // cave
      { s0: land, s1: track.L - 20, rl: 8, rr: 8, wl: 9.5, wr: 9.5 },                 // beach boardwalk + causeway
      { s0: land - 10, s1: touch + 40, rl: 11, rr: 11, wl: 12.5, wr: 12.5 },          // wide landing deck under the end of the glide
      { s0: at(25, 4), s1: at(25, 150), wl: 30 },                                     // beach corner: open sand inside (a boost cut, like MK Stadium's last turn)
    ],
    medians: [
      { s0: at(5, -6), s1: at(5, 52), a: -1.5, b: 4.0, taper: 16, kind: 'fountain', give: 0.45 },  // collision 0.45 m inside the stonework each side (forgiving, like MK)
      { s0: at(9, -6), s1: at(9, canalLen + 4), a: -1.2, b: 0.6, taper: 10, kind: 'canal' },
      { s0: at(20, 20), s1: at(21, 26), a: -0.5, b: 2.0, taper: 14, kind: 'rock' },
    ],
    water: [{ s0: at(9, -6), s1: at(9, canalLen + 4), latMax: -1.2, depth: 1.0 }],   // the canal lane sits a little lower
    ledges: [{ s0: at(20, 20), s1: at(21, 26), latMin: 1.0, h: 3, ramp: 18 }],
    air: [{ s0: lip, s1: land, half: 36 }],
    // the glide follows a set line (like a Mario Kart glider: steer only), lands softly on the deck at 'touch'
    glide: { s0: lip, s1: touch, y0: 21, y1: 2.6, arc: 3.2, half0: 30, half1: 10.5 },
    ramps: [],
    dash: [
      { s0: at(5, 14), s1: at(5, 20), lat0: 5.6, lat1: 11.5 },                        // piazza: the narrow inside lane right of the fountain
      { s0: at(9, 30), s1: at(9, 36), lat0: -12, lat1: -3 },                         // canal water lane
      { s0: at(18, 52), s1: at(18, 58), lat0: 12, lat1: 20, grass: true, edgeHalf: 9 },           // headland cut (inside of the sweeper)
      { s0: at(25, 10), s1: at(25, 16), lat0: -11, lat1: -6, grass: true, time: 1.5, edgeHalf: 8 }, // beach corner sand cut (longer pad: the risky line pays ~0.3 s)
      { s0: at(18, 96), s1: at(18, 102), lat0: 13, lat1: 21, grass: true, edgeHalf: 9 },
      { s0: at(20, 46), s1: at(20, 52), lat0: 3.2, lat1: 8 },                        // cave ledge
      { s0: lip - 30, s1: lip - 20, lat0: -9, lat1: 9, glide: true },                // glide pad
      { s0: at(24, 90), s1: at(24, 96), lat0: 2.5, lat1: 8, edgeHalf: 8 },                        // beach boardwalk, sea side, between the waves (risky lane)
      { s0: at(24, 135), s1: at(24, 141), lat0: 2.5, lat1: 8, edgeHalf: 8 },
    ],
    bumpers: [],   // removed on request (owner: 'the bumps are a terrible idea')
    rings: [{ u: 0.3, lat: 0, r: 4.6 }, { u: 0.66, lat: -5, r: 4.6 }],               // placed on the glide line below
    // waves break over the SEA-SIDE half of the boardwalk only (lat > 0.5); the inland half is always safe.
    // Each wave breaks 0.65 s after the one before, so a kart at full speed that times the first gap rides the
    // whole green wave down the sea lane with its dash pads (risk / reward); everyone else keeps left.
    waves: [
      { s: at(24, 70), lat0: 0.5, lat1: 11, period: 2.7, phase: 0.0, len: 13 },
      { s: at(24, 115), lat0: 0.5, lat1: 11, period: 2.7, phase: -0.65, len: 13 },
      { s: at(24, 160), lat0: 0.5, lat1: 11, period: 2.7, phase: -1.3, len: 13 },
    ],
    // the harbour tram: runs up and down the seafront lane of the promenade (right side, in front of the grandstand),
    // reversing at buffer stops before T1 and near the start. Slow (9 m/s), big, belled, on rails you can see; at the
    // start it is 100 m ahead running away, then comes back towards you (MK8 Toad Harbor's trams are the model)
    trams: [{ s0: 30, s1: 122, lat: 6.2, halfW: 1.35, len: 13, speed: 9, phase: 0.76, pingpong: true }],
    // round 46 coin lines (picked up and scored by coins.js): { s, lat, n, ds, dl } = n coins from lap distance s and lateral lat
    // (metres, + = the track normal side), ds metres along and dl sideways per coin. Placed after widening, on paved road only
    // (inside rl/rr; never on grass cuts, medians, the sea, a jump or the glide): tight inside lines mid-corner, the risky side of
    // each route choice, and the rebuilt middle third. 44 coins in 11 clusters of 3-5.
    coins: [
      { s: at(1, 16), lat: -8.0, n: 4, ds: 8, dl: -0.45 },   // T1: a line leading to the inside of the first corner
      { s: at(5, 24), lat: 8.6, n: 4, ds: 7, dl: 0 },        // piazza: the narrow inside lane right of the fountain (after its pad)
      { s: at(9, 46), lat: -8.0, n: 4, ds: 9, dl: 0 },       // canal: on the water lane, not the quay
      { s: at(12, 56), lat: 9.8, n: 4, ds: 10, dl: -0.4 },   // hairpin 1: tight on the inside kerb
      { s: at(14, 40), lat: -10.2, n: 3, ds: 10, dl: 0.6 },  // hairpin 2: tight on the inside kerb
      { s: at(16, 58), lat: 9.6, n: 5, ds: 8, dl: -2.0 },    // clifftop sweeper: an arc from the cliff-side edge across to the lighthouse turn-in
      { s: at(17, 98), lat: -11.0, n: 5, ds: 8, dl: 0.1 },   // lighthouse turn: the late inside line where it tightens
      { s: at(19, 6), lat: 2.6, n: 4, ds: 9, dl: 0 },        // the dive: straight down into the cave mouth
      { s: at(20, 30), lat: 6.6, n: 4, ds: 8, dl: 0 },       // cave: up on the ledge lane (the low road has none)
      { s: at(24, 124), lat: 8.2, n: 4, ds: 6, dl: 0 },      // boardwalk: the sea lane between the second and third wave
      { s: at(25, 48), lat: -9.4, n: 3, ds: 11, dl: 0 },     // beach corner: tight on the inside kerb
    ],
    marks: { lip, land, touch, at },
  }, WIDEN);
}
function applyFeatures(track, feat) {
  track.feat = feat;
  const L = track.L;
  const wrap = d => { d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; };
  const smooth = t => t * t * (3 - 2 * t);
  const H = feat.heights;
  // heights: monotone cubic (Fritsch-Carlson) through the keyframes, so a climb keeps a steady gradient instead of
  // flattening at every keyframe (the old smoothstep per interval made the hill road surge 0-10 % and back, and could
  // throw the kart into the air at a keyframe)
  const HM = (() => { const n = H.length, d = [], m = new Array(n).fill(0); for (let i = 0; i < n - 1; i++) d.push((H[i + 1][1] - H[i][1]) / ((H[i + 1][0] - H[i][0]) || 1));
    for (let i = 1; i < n - 1; i++) m[i] = (d[i - 1] * d[i] <= 0) ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], r = a * a + b * b; if (r > 9) { const t = 3 / Math.sqrt(r); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
    return m; })();
  const hAt = s => { for (let i = 0; i < H.length - 1; i++) if (s >= H[i][0] && s <= H[i + 1][0]) { const hh = (H[i + 1][0] - H[i][0]) || 1, u = (s - H[i][0]) / hh, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * H[i][1] + (u3 - 2 * u2 + u) * hh * HM[i] + (-2 * u3 + 3 * u2) * H[i + 1][1] + (u3 - u2) * hh * HM[i + 1]; } return H[H.length - 1][1]; };
  const ramp01 = (s, s0, s1, r) => { if (s < s0 || s > s1) return 0; return Math.min(1, (s - s0) / r, (s1 - s) / r); };
  // each banked corner tilts one way: the sign of its average curvature (local curvature flickers near the ends)
  for (const b of feat.banks) { let c = 0; for (const p of track.S) if (p.s >= b[0] && p.s <= b[1]) c += p.curv; b.dir = Math.sign(c) || 1; }
  for (const p of track.S) {
    p.h = hAt(p.s);
    for (const hp of (feat.humps || [])) { const u = wrap(p.s - hp.s) / hp.w; if (Math.abs(u) < 1) p.h += hp.h * 0.5 * (1 + Math.cos(Math.PI * u)); }
    let bk = 0, bdir = 0; for (const b of feat.banks) { const w = ramp01(p.s, b[0] - 25, b[1] + 25, 25); if (w > 0 && smooth(w) * b[2] > bk) { bk = smooth(w) * b[2]; bdir = b.dir; } }
    p.bank = bk * DEG; p.slope = -bdir * Math.tan(p.bank); // ground rises by slope * lat (on-camber: low on the inside)
    let rl = T.halfRoad, rr = T.halfRoad, wl = T.wallDist, wr = T.wallDist;
    for (const w of feat.widths) { const L = track.L, u = smooth(Math.max(0, ramp01(p.s, w.s0, w.s1, 18), ramp01(p.s - L, w.s0, w.s1, 18), ramp01(p.s + L, w.s0, w.s1, 18))); if (u <= 0) continue; // zones wrap across the start line
      if (w.rl) rl = lerp(rl, w.rl, u); if (w.rr) rr = lerp(rr, w.rr, u); if (w.wl) wl = lerp(wl, w.wl, u); if (w.wr) wr = lerp(wr, w.wr, u); }
    p.rl = rl; p.rr = rr; p.wl = wl; p.wr = wr;
    p.air = false; for (const a of feat.air) if (p.s >= a.s0 && p.s < a.s1) { p.air = true; p.airHalf = a.half; }
  }
  // the glide line: rises a touch off the lip, sinks over the bay, flares out onto the deck
  const G = feat.glide;
  track.glideU = s => G ? (s - G.s0) / (G.s1 - G.s0) : -1;
  track.glideY = function (s) { if (!G) return null; const u = Math.max(0, Math.min(1, (s - G.s0) / (G.s1 - G.s0))); return G.y1 + (G.y0 - G.y1) * (1 - smooth(u)) + G.arc * Math.sin(Math.PI * u) * (1 - u); };
  track.glideHalf = function (s) { const u = track.glideU(s); if (u < 0.45) return G.half0; return lerp(G.half0, G.half1, smooth(Math.min(1, (u - 0.45) / 0.37))); };
  if (G) for (const r of feat.rings) if (r.u != null) { r.s = G.s0 + r.u * (G.s1 - G.s0); r.y = track.glideY(r.s) + 0.6; }
  track.medianAt = function (s) {
    for (const m of feat.medians) { if (s < m.s0 || s > m.s1) continue; const u = smooth(Math.min(1, (s - m.s0) / m.taper, (m.s1 - s) / m.taper)); const c = (m.a + m.b) / 2, h = (m.b - m.a) / 2 * u; return { a: c - h, b: c + h, m }; }
    return null;
  };
  track.waterAt = function (s, lat) { for (const w of (feat.water || [])) { if (s < w.s0 || s > w.s1 || lat > w.latMax) continue; return w; } return null; };
  track.ledgeAt = function (s, lat) {
    for (const l of feat.ledges) { if (s < l.s0 || s > l.s1 || lat < l.latMin) continue; return l.h * smooth(Math.min(1, (s - l.s0) / l.ramp, (l.s1 - s) / l.ramp)); }
    return 0;
  };
  track.rampAt = function (s, lat) { // extra height of a kicker ramp under the kart, and which ramp
    for (const r of feat.ramps) { const d = wrap(s - (r.s - r.len)); if (d >= 0 && d <= r.len && Math.abs(lat - r.lat) <= r.halfW) return r.h * d / r.len; }
    return 0;
  };
  track.rampObj = function (s, lat) { for (const r of feat.ramps) { const d = wrap(s - (r.s - r.len)); if (d >= -1 && d <= r.len + 1.5 && Math.abs(lat - r.lat) <= r.halfW + 1) return r; } return null; };
  track.groundAt = function (i, lat, s) {
    const p = track.S[i];
    if (p.air) return SEA_Y;
    const wt = track.waterAt(s, lat);
    // the bank tilts the road and its kerbs only; beyond the kerbs the ground stays level (on a banked corner with an
    // open cut inside, like the beach corner, the inside used to keep sinking, down to below sea level at the edge)
    const bl = Math.max(-p.rl - 1.2, Math.min(p.rr + 1.2, lat));
    return p.h + p.slope * bl + track.rampAt(s, lat) + track.ledgeAt(s, lat) - (wt ? wt.depth * Math.min(1, (wt.latMax - lat) / 1.5) * smooth(Math.min(1, (s - wt.s0) / 22, (wt.s1 - s) / 22)) : 0); // 22 m eased slipways in and out of the canal (was a 1 m dip over 8 m)
  };
  track.tramAt = function (tm, t) { const span = tm.s1 - tm.s0;
    if (tm.pingpong) { const u = (((t * tm.speed / span + tm.phase) % 2) + 2) % 2, v = (1 - Math.cos(Math.PI * u)) / 2; return tm.s0 + v * span; } // slows into each buffer stop and pulls away again
    const u = (((t * tm.speed / span + tm.phase) % 1) + 1) % 1; return tm.s0 + u * span; };
  track.tramDir = function (tm, t) { if (!tm.pingpong) return 1; const span = tm.s1 - tm.s0, u = (((t * tm.speed / span + tm.phase) % 2) + 2) % 2; return u < 1 ? 1 : -1; };
  track.waveState = function (w, t) { // 0..1 telegraph build-up, then active
    const ph = (((t + w.phase) % w.period) + w.period) % w.period; // active window = last 0.75 s of each period
    const act = ph > w.period - 1.0; const tele = ph > w.period - 2.2 && !act ? (ph - (w.period - 2.2)) / 1.2 : 0;
    return { act, tele, ph };
  };
  return track;
}
function buildCourse() { const t = buildTrack(TRACK_POINTS); return applyFeatures(t, courseFeatures(t)); }

// ---------- Kart ----------
function createKart(track) {
  const s0 = track.S[Math.round(4 / track.step)];
  return {
    x: s0.x, z: s0.z, y: 0, vy: 0,
    heading: s0.a, travel: s0.a, speed: 0,
    steer: 0, mode: 'grip', // grip | drift | exit
    air: 0, driftDir: 0, driftT: 0, beta: 0, betaVel: 0, charge: 0, tier: 0,
    pendingDrift: false, driftHeld: false, prevDrift: false,
    boostT: 0, lastBoostTier: 0, boostFlash: 0,
    surface: 'road', lat: 0, idx: Math.round(4 / track.step),
    wallHit: 0, hardHits: 0, events: [],
    lap: 0, lapStartT: 0, lapTimes: [], halfway: false, t: 0, prevS: s0.s,
    omega: 0, jump: false, hopY: 0, ground: 0, lastPressT: -9, trick: false, trickT: 0, boostMul: 1.10, onDash: false,
    spinT: 0, respawnT: 0, glide: false, prevRamp: 0, prevRampObj: null, prevAir: false, bumperCD: 0, ringCD: 0, waveImmune: 0, safeS: s0.s, splashes: 0,
  };
}

function spring(x, v, target, w, dt, zeta) {
  // damped spring, semi-implicit (zeta 1 = critically damped)
  const a = w * w * (target - x) - 2 * (zeta || 1) * w * v;
  v += a * dt; x += v * dt; return [x, v];
}

function fireDrift(k) { k.fast = false; if (k.tier > 0) { k.boostT = Math.max(k.boostT, T.mtFrames[k.tier - 1] / 60); k.boostMul = T.boostMul; k.lastBoostTier = k.tier; k.boostFlash = 0.35; k.events.push('boost' + k.tier); } }
function tierOf(c) { return c >= T.mtThresh[2] ? 3 : c >= T.mtThresh[1] ? 2 : c >= T.mtThresh[0] ? 1 : 0; }

function splash(k, track) {
  k.events.push('splash'); k.splashes++; k.respawnT = T.respawnTime; k.jump = false; k.glide = false; k.vy = 0; k.speed = 0; k.y = SEA_Y - 0.5;
  k.mode = 'grip'; k.beta = 0; k.charge = 0; k.tier = 0; k.boostT = 0; k.trick = false;
}
function respawnKart(k, track) {
  // back on the road just past where the kart went in (the beach after the glide), facing the right way
  const F = track.feat; let s = k.safeS;
  if (F && F.air) for (const a of F.air) if (k.safeS >= a.s0 - 80 && k.safeS < a.s1) s = a.s1 + 12;
  const i = Math.round((((s % track.L) + track.L) % track.L) / track.step) % track.N, p = track.S[i];
  k.x = p.x; k.z = p.z; k.idx = i; k.heading = k.travel = p.a; k.speed = 0; k.y = p.h; k.prevGround = p.h; k.prevAir = false; k.prevRamp = 0; k.prevH = null; k.prevGvC = null;
  k.lat = 0; k.spinT = 0; k.pushV = 0; k.omega = 0; k.events.push('respawn');
}
function stepKart(k, inp, track, dt) {
  dt = dt || T.dt;
  k.t += dt; k.events.length = 0;
  // ---- splash recovery: frozen for a moment, then put back on the road
  if (k.respawnT > 0) {
    k.respawnT -= dt; k.speed = 0;
    if (k.respawnT <= 0 && track.S) respawnKart(k, track);
    return k;
  }
  if (k.bumperCD > 0) k.bumperCD -= dt; if (k.ringCD > 0) k.ringCD -= dt; if (k.waveImmune > 0) k.waveImmune -= dt;
  if (k.spinT > 0) { k.spinT -= dt; inp = { steer: 0, accel: false, brake: false, drift: false, analog: true }; }
  // ---- steering input smoothing
  const raw = clamp(inp.steer || 0, -1, 1);
  if (inp.analog) k.steer = raw;
  else { const ds = raw - k.steer; const m = T.steerSlew * dt * (Math.sign(ds) !== Math.sign(k.steer) && k.steer !== 0 ? 1.6 : 1); k.steer += clamp(ds, -m, m); }
  const steer = k.steer;
  const v = k.speed;
  const driftBtn = !!inp.drift, pressed = driftBtn && !k.prevDrift, released = !driftBtn && k.prevDrift;
  k.prevDrift = driftBtn;

  if (pressed) k.lastPressT = k.t;
  // ---- trick: press during the first moments of a ramp jump
  if (k.jump && pressed && !k.trick && k.t - k.jumpT < 0.3) { k.trick = true; k.trickT = 0; k.events.push('trick'); }
  // ---- hop
  if (pressed && !k.jump && k.air <= 0 && k.mode !== 'drift' && v > 3) {
    k.air = T.hopTime; k.pendingDrift = true; k.hopDir = 0; k.events.push('hop');
  }
  if (k.air > 0 && Math.abs(raw) > 0.3) k.hopDir = Math.sign(raw);
  if (k.air > 0) { k.air -= dt; const p = 1 - k.air / T.hopTime; k.hopY = Math.max(0, 4 * T.hopHeight * p * (1 - p)); if (k.air <= 0) { k.hopY = 0; k.events.push('land'); } }
  if (!driftBtn) k.pendingDrift = false;
  // start drift on landing (or later while held = delayed drift)
  if (k.mode !== 'drift' && k.pendingDrift && driftBtn && !k.jump) {
    const dir = k.hopDir ? k.hopDir : (k.air <= 0 && Math.abs(raw) > 0.5 ? Math.sign(raw) : 0);
    if (dir && v > Math.max(T.driftMinSpeed, T.driftStartFrac * T.vmax)) {
      k.mode = 'drift'; k.driftDir = dir; k.hopDir = 0; k.driftT = 0; k.charge = 0; k.tier = 0; k.pendingDrift = false;
      k.omega0 = k.omega; k.events.push('driftStart');
    }
  }

  // ---- speed
  const boosting = k.boostT > 0;
  let vt = T.vmax * (k.vmaxMul || 1); // vmaxMul < 1 = a CPU held back by the formation governor (never above 1)
  if (k.mode === 'drift') {
    const ii = clamp(steer * k.driftDir, -1, 1);
    vt *= ii >= 0 ? lerp(T.driftSpeedNeutral, T.driftSpeedTight, ii) : lerp(T.driftSpeedNeutral, T.driftSpeedWide, -ii);
  } else if (k.jump) vt *= 1 - T.airTurnLoss * Math.abs(steer);
  else vt *= 1 - T.gripTurnLoss * Math.abs(steer) * clamp(Math.abs(v) / T.vmax, 0, 1);
  const offroad = k.surface === 'grass' && !boosting && !k.jump;
  if (boosting) vt = T.vmax * (k.vmaxMul || 1) * (k.boostMul || T.boostMul);
  let sp = k.speed;
  if (inp.brake && !inp.accel && sp <= 0.5) {
    sp = Math.max(-T.reverseMax, sp - 10 * dt);
  } else if (inp.brake) {
    sp -= T.brakeDecel * dt * (k.mode === 'drift' ? 0.45 : 1);
    if (sp < 0 && !inp.accel) sp = Math.max(sp, -T.reverseMax); else if (sp < 0) sp = 0;
  } else if (inp.accel || boosting) {
    if (sp < 0) sp += T.brakeDecel * dt;
    else if (sp < vt) {
      const u = sp / vt;
      sp += (boosting ? Math.max(T.boostAccel, T.accel0 * (1 - u * u)) : T.accel0 * (1 - u * u)) * dt;
      if (sp > vt) sp = vt;
    } else sp = Math.max(vt, sp - 6 * dt);
  } else {
    sp -= Math.sign(sp) * Math.min(Math.abs(sp), T.coastDecel * dt);
  }
  if (k.glide && sp < T.vmax * 1.1) sp = T.vmax * 1.1; // gliding keeps at least 1.1 x top speed
  if (offroad && sp > T.vmax * T.grassCap) sp = Math.max(T.vmax * T.grassCap, sp - T.grassDecel * dt);
  k.speed = sp;
  if (boosting) k.boostT -= dt;
  if (k.boostFlash > 0) k.boostFlash -= dt;

  // ---- yaw / slide
  const av = Math.abs(sp);
  if (k.mode === 'drift') {
    const d = k.driftDir;
    const i = clamp(steer * d, -1, 1);
    k.driftT += dt;
    const wPath = d * (i >= 0 ? lerp(T.driftYawNeutral, T.driftYawTight, i) : lerp(T.driftYawNeutral, T.driftYawWide, -i));
    const r = smooth01(k.driftT / T.driftEntryRamp);
    const w = lerp(k.omega0 * 0.5, wPath, r) * clamp(av / 10, 0.4, 1);
    k.omega = w;
    k.travel += w * dt;
    const bt = T.betaBase + (i >= 0 ? T.betaTight * i : T.betaWide * i);
    const tau = k.driftT < 0.45 ? T.betaTauEntry : T.betaTauHold;
    k.beta += (bt - k.beta) * (1 - Math.exp(-dt / tau)); k.betaVel = 0;
    k.heading = k.travel + d * k.beta;
    // mini-turbo charge
    if (k.air <= 0) {
      const fast = inp.fastCharge != null ? (inp.fastCharge && raw * d > 0) : i > T.mtTight;
      k.charge += (fast ? T.mtRateTight : T.mtRateLoose) * dt * 60; k.fast = fast;
      const nt = tierOf(k.charge);
      if (nt > k.tier) { k.tier = nt; k.events.push('tier' + nt); }
    }
    // end conditions
    if (released || !driftBtn) {
      if (k.tier > 0) { k.boostT = Math.max(k.boostT, T.mtFrames[k.tier - 1] / 60); k.boostMul = T.boostMul; k.lastBoostTier = k.tier; k.boostFlash = 0.35; k.events.push('boost' + k.tier); }
      k.mode = 'exit'; k.exitT = 0; k.fast = false; k.events.push('driftEnd');
    } else if (av < T.driftHoldFrac * T.vmax) { k.mode = 'exit'; k.exitT = 0; k.fast = false; k.events.push('driftCancel'); }
  } else {
    const yawMax = lerp(T.yawLow, T.yawHigh, clamp((av - 5) / 35, 0, 1)) * clamp(av / 3, 0, 1);
    const w = k.glide ? steer * T.glideYaw : steer * yawMax * Math.sign(sp || 1) * (k.jump ? 0.5 : k.air > 0 ? 0.7 : 1);
    k.omega = w;
    if (k.mode === 'exit') {
      // body rotates back onto the travel line while the line itself follows steering
      k.travel += w * dt;
      const d = k.driftDir;
      [k.beta, k.betaVel] = spring(k.beta, k.betaVel, 0, T.betaOmegaExit, dt, 0.6); // slight 'catch' past straight
      k.heading = k.travel + d * k.beta;
      k.exitT = (k.exitT || 0) + dt;
      if (k.exitT > 0.45 || (Math.abs(k.beta) < 0.6 * DEG && Math.abs(k.betaVel) < 0.05)) { k.mode = 'grip'; k.beta = 0; k.betaVel = 0; k.heading = k.travel; }
    } else {
      k.heading += w * dt;
      k.travel += angDiff(k.heading, k.travel) * (1 - Math.exp(-T.gripSlipRate * dt));
    }
  }

  // glide assist: with no steering the glider eases round to follow the course (phone friendly)
  if (k.glide && Math.abs(steer) < 0.2 && track.S && !track.free) { const pg = track.S[k.idx]; const want = pg.a - Math.max(-0.25, Math.min(0.25, k.lat * 0.012)); const d = angDiff(want, k.travel); const m = 0.45 * dt; const st2 = Math.max(-m, Math.min(m, d)); k.travel += st2; k.heading += st2; }
  // ---- move
  k.x += Math.cos(k.travel) * sp * dt;
  k.z += Math.sin(k.travel) * sp * dt;
  if (k.pushV) { k.x += k.pushNx * k.pushV * dt; k.z += k.pushNz * k.pushV * dt; k.pushV *= Math.exp(-dt / 0.18); if (Math.abs(k.pushV) < 0.05) k.pushV = 0; }

  if (track.free) { k.y = k.hopY; return k; }
  // ---- track relation, surface, walls
  k.idx = track.nearest(k.x, k.z, k.idx);
  const p = track.S[k.idx];
  let lat = (k.x - p.x) * p.nx + (k.z - p.z) * p.nz;
  k.lat = lat;
  const sNow = p.s, F = track.feat;
  k.surface = p.air ? 'air' : (lat >= -(p.rl || T.halfRoad) - 1.4 && lat <= (p.rr || T.halfRoad) + 1.4) ? 'road' : 'grass'; // kerbs count as road
  k.onWater = !p.air && track.waterAt ? !!track.waterAt(p.s, lat) : false;
  // ---- height: hills, banks, kicker ramps, jumps, the glide
  const ground = track.groundAt ? track.groundAt(k.idx, lat, sNow) : 0;
  const rampH = track.rampAt ? track.rampAt(sNow, lat) : 0;
  k.ground = ground;
  if (k.jump) {
    let glideDone = false;
    if (k.glide && track.glideY && track.feat.glide) { // ride the glide line: smooth, always lands on the deck
      const yT = track.glideY(sNow), ny = k.y + (yT - k.y) * Math.min(1, dt * 7);
      k.vy = (ny - k.y) / dt; k.y = ny; glideDone = track.glideU(sNow) >= 1 || (!p.air && k.y - ground < 0.08 && track.glideU(sNow) > 0.9);
    } else if (k.glide) { k.vy -= T.glideG * dt; if (k.vy < -T.glideSink) k.vy = -T.glideSink; k.y += k.vy * dt; }
    else { k.vy -= T.g * dt; k.y += k.vy * dt; }
    k.trickT += dt;
    if (k.y <= ground || glideDone) {
      if (p.air) { splash(k, track); return k; }
      k.y = ground; k.jump = false; k.vy = 0; k.events.push(k.glide ? 'glideLand' : 'jumpLand'); k.glide = false; k.prevGvC = null; k.landT = k.t; // no touch-and-go re-launch
      if (k.trick) { k.boostT = Math.max(k.boostT, T.trickBoost); k.boostMul = T.trickMul; k.lastBoostTier = 2; k.events.push('trickBoost'); }
      k.trick = false;
      if (driftBtn && Math.abs(raw) > 0.3 && k.mode !== 'drift' && sp > T.driftStartFrac * T.vmax) { k.mode = 'drift'; k.driftDir = Math.sign(raw); k.driftT = 0; k.charge = 0; k.tier = 0; k.omega0 = k.omega; k.events.push('driftStart'); }
    }
  } else {
    // launch off a ramp lip, or off the cliff into the glide
    const leftRamp = k.prevRamp > 0.5 && rampH === 0 && k.prevRampObj;
    const intoAir = p.air && !k.prevAir;
    // natural jump: the road falls away faster than gravity can pull the kart down (sharp crests at speed)
    const N = track.N, pa = track.S[(k.idx + 3) % N], pb = track.S[(k.idx - 3 + N) % N];
    const gvC = (pa.h - pb.h) / (6 * track.step) * sp; // road climb rate under the kart
    let crest = !p.air && k.prevGvC != null && k.prevGvC > 1.5 && gvC < k.prevGvC - T.g * dt && sp > 30 && k.t - (k.landT == null ? -9 : k.landT) > 0.25;
    if (crest) { // only a real crest: the road ahead must fall away below the kart's ballistic path within 0.15 s
      for (let t1 = 0.03; t1 <= 0.151; t1 += 0.03) { const q = track.S[(k.idx + Math.round(sp * t1 / track.step)) % N];
        if (q.h - p.h + ground > ground + (gvC + 0.8) * t1 - 0.5 * T.g * t1 * t1 - 0.02) { crest = false; break; } } }
    k.prevGvC = gvC;
    if (crest && !intoAir) {
      // leave with the steepest climb still ahead on the crest, so the kart clears the top in one jump (no stutter-bounce)
      let gvMax = gvC; for (let j = 2; j <= 14; j += 2) { const qa = track.S[(k.idx + j + 3) % N], qb = track.S[(k.idx + j - 3 + N) % N]; gvMax = Math.max(gvMax, (qa.h - qb.h) / (6 * track.step) * sp); }
      k.jump = true; k.glide = false; k.jumpT = k.t; k.vy = gvMax + 0.8; k.y = ground; k.air = 0; k.hopY = 0; k.events.push('launch');
      if (k.t - k.lastPressT < T.trickWindow) { k.trick = true; k.trickT = 0; k.events.push('trick'); }
      if (k.mode === 'drift') { fireDrift(k); k.mode = 'exit'; k.exitT = 0; }
    } else if ((leftRamp && sp > 8) || intoAir) {
      const gl = (k.prevRampObj && k.prevRampObj.glide) || p.air;
      k.jump = true; k.glide = !!gl; k.jumpT = k.t; k.y = Math.max(k.y, (k.prevGround != null ? k.prevGround : ground));
      k.vy = gl ? 4.5 : T.rampVy * Math.min(1, sp / T.vmax) + 1.5; if (gl) k.speed = Math.max(k.speed, T.vmax * 1.1); k.air = 0; k.hopY = 0; k.events.push(gl ? 'glide' : 'launch');
      if (!gl && k.t - k.lastPressT < T.trickWindow) { k.trick = true; k.trickT = 0; k.events.push('trick'); }
      if (gl && k.t - k.lastPressT < T.trickWindow) { k.trick = true; k.trickT = 0; k.events.push('trick'); }
      if (k.mode === 'drift') { fireDrift(k); k.mode = 'exit'; k.exitT = 0; }
    } else k.y = ground + k.hopY;
  }
  k.prevH = p.h; if (k.jump) k.prevGvC = null;
  k.prevGround = ground; k.prevRamp = rampH; k.prevRampObj = rampH > 0 ? track.rampObj(sNow, lat) : (rampH === 0 && k.prevRamp > 0 ? k.prevRampObj : null); k.prevAir = p.air;
  if (!k.jump && !p.air && k.surface === 'road') k.safeS = sNow;
  // ---- dash panels
  let onDash = null;
  if (F && !k.jump) for (const d of F.dash) { if (sNow >= d.s0 && sNow <= d.s1 && lat >= d.lat0 && lat <= d.lat1) onDash = d; }
  if (onDash && !k.onDash) { k.boostT = Math.max(k.boostT, onDash.time || T.dashTime); k.boostMul = T.dashMul; k.events.push('dash'); }
  k.onDash = !!onDash;
  const L = track.L, wrapd = d => { d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; };
  if (F && F.bumpers && !k.jump && k.bumperCD <= 0) for (const b of F.bumpers) {
    if (Math.abs(wrapd(sNow - b.s)) < b.r + 1.2 && Math.abs(lat - b.lat) < b.r + T.kartHalfW) {
      k.boostT = Math.max(k.boostT, T.bumpBoost); k.boostMul = T.bumpMul; k.bumperCD = 0.45; k.spinBoost = 0.45;
      k.pushV = -Math.sign(b.lat - lat || 1) * 4; k.pushNx = p.nx; k.pushNz = p.nz; k.events.push('bump'); break;
    }
  }
  if (F && F.rings && k.jump && k.ringCD <= 0) for (const r of F.rings) {
    if (Math.abs(wrapd(sNow - r.s)) < 2.5 && Math.hypot(lat - r.lat, k.y - r.y) < r.r) { k.boostT = Math.max(k.boostT, T.ringBoost); k.boostMul = T.ringMul; k.ringCD = 0.5; k.events.push('ring'); break; }
  }
  if (F && F.waves && !k.jump && k.waveImmune <= 0 && k.spinT <= 0) for (const w of F.waves) {
    if (Math.abs(wrapd(sNow - w.s)) < w.len / 2 && lat >= w.lat0 && lat <= w.lat1 && track.waveState(w, k.t).act) {
      k.spinT = T.spinTime; k.speed *= T.spinKeep; k.waveImmune = 1.4; k.events.push('wave');
      if (k.mode === 'drift') { k.mode = 'grip'; k.beta = 0; k.charge = 0; k.tier = 0; }
      k.pushV = -3.5; k.pushNx = p.nx; k.pushNz = p.nz; break;
    }
  }
  if (F && F.trams && !k.jump) for (const tm of F.trams) {
    const ts = track.tramAt(tm, k.t);
    if (Math.abs(wrapd(sNow - ts)) < tm.len / 2 + 1.0 && Math.abs(lat - tm.lat) < tm.halfW + T.kartHalfW && k.spinT <= 0 && k.waveImmune <= 0) {
      k.speed = Math.min(k.speed, tm.speed * 0.8); k.spinT = 0.5; k.waveImmune = 1.0; k.events.push('tram'); k.hardHits++;
      k.pushV = -Math.sign(tm.lat - lat || 1) * 5; k.pushNx = p.nx; k.pushNz = p.nz;
      if (k.mode === 'drift') { k.mode = 'grip'; k.beta = 0; k.charge = 0; k.tier = 0; } break;
    }
  }
  // ---- walls (each side, plus split medians)
  let limL = -((p.wl || T.wallDist) - T.kartHalfW), limR = (p.wr || T.wallDist) - T.kartHalfW;
  if (p.air) { // over the bay: no walls, but the glide funnels softly into the landing deck
    const hw = track.glideHalf ? track.glideHalf(sNow) : 1e9;
    if (Math.abs(lat) > hw) { const side = Math.sign(lat), push = Math.abs(lat) - hw; k.x -= p.nx * side * push; k.z -= p.nz * side * push; k.lat = lat = side * hw; const d = angDiff(p.a, k.travel) * 0.12; k.travel += d; k.heading += d; }
    limL = -1e9; limR = 1e9;
  }
  const md = track.medianAt ? track.medianAt(sNow) : null;
  if (md && md.b - md.a > 0.05) { const gv = Math.min(md.m.give || 0, (md.b - md.a) / 2 - 0.05); if (lat < (md.a + md.b) / 2) limR = Math.min(limR, md.a + gv - T.kartHalfW); else limL = Math.max(limL, md.b - gv + T.kartHalfW); }
  // MK8-style walls (owner, 29 Nov: "no penalty for hitting the walls"): a glancing hit costs 8-22 % and bounces the kart off,
  // touching a wall drags 30 %/s (no more wall-riding round corners), head-on (>40 deg) keeps 30 % and cancels the drift
  k.wallHit = 0; k.wallRub = 0;
  const RUB = 0.06;
  if (lat > limR - RUB || lat < limL + RUB) {
    const side = lat > limR - RUB ? 1 : -1, lim = side > 0 ? limR : limL;
    if (side * (lat - lim) > 0) { const push = Math.abs(lat - lim); k.x -= p.nx * side * push; k.z -= p.nz * side * push; k.lat = lat = lim; }
    const vx = Math.cos(k.travel), vz = Math.sin(k.travel);
    const into = (vx * p.nx + vz * p.nz) * side; // >0 means heading into the wall
    k.wallRub = side; k.wallHit = 1;
    if (sp > 3) { k.speed *= 1 - T.wallDrag * dt; }   // rubbing the wall: sparks, grind, drag
    if (into > 0 && sp > 0) {
      const ang = Math.asin(clamp(into, 0, 1));
      let tx = vx - p.nx * side * into, tz = vz - p.nz * side * into;
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      if (ang > 40 * DEG) {
        k.speed *= T.wallHeadOn; k.hardHits++; k.wallHit = 2; k.events.push('bonk');
        k.pushV = -side * Math.min(9, 2 + sp * 0.12); k.pushNx = p.nx; k.pushNz = p.nz;
        const na = Math.atan2(tz - p.nz * side * 0.35, tx - p.nx * side * 0.35);
        k.travel = na; k.heading = na;
        if (k.mode === 'drift') { k.mode = 'grip'; k.beta = 0; k.charge = 0; k.tier = 0; }
      } else if (ang > T.wallKiss * DEG && (k.wallCool || 0) <= 0) {
        // an impact: speed loss grows with the angle, the kart is bounced back out (30 % of the angle reflected) and shoved off
        const u = clamp((ang / DEG - T.wallKiss) / (40 - T.wallKiss), 0, 1);
        k.speed *= 1 - (T.wallLoss[0] + (T.wallLoss[1] - T.wallLoss[0]) * u); k.events.push('scrape'); k.wallCool = 0.25;
        const bx = tx - p.nx * side * into * 0.3, bz = tz - p.nz * side * into * 0.3, na = Math.atan2(bz, bx), dh = angDiff(na, k.travel);
        k.travel = na; k.heading += dh;
        k.pushV = -side * Math.min(6, 1.5 + sp * 0.07 * (0.4 + u)); k.pushNx = p.nx; k.pushNz = p.nz;
      } else {
        // a kiss or steering along it: slide along the wall (drag above still applies)
        const na = Math.atan2(tz, tx), dh = angDiff(na, k.travel);
        k.travel = na; k.heading += dh;
        if ((k.pushV || 0) * side >= 0) { k.pushV = -side * 0.8; k.pushNx = p.nx; k.pushNz = p.nz; }
      }
    }
  }
  if (k.wallCool > 0) k.wallCool -= dt;

  // ---- laps (start line at s ~ 0)
  const s = p.s;
  if (s > track.L * 0.4 && s < track.L * 0.6) k.halfway = true;
  if (k.prevS > track.L * 0.8 && s < track.L * 0.2) {
    if (k.halfway) { k.lap++; k.lapTimes.push(k.t - k.lapStartT); k.lapStartT = k.t; k.halfway = false; k.events.push('lap'); }
  }
  k.prevS = s;
  return k;
}

// ---------- Bot driver (tests + demo autopilot) ----------
// Short-horizon planner: tries a handful of constant inputs for ~1 s using the real sim and keeps
// the one that makes the most progress without grass or walls. Uses drifts like a human would.
function cloneKart(k) { const c = Object.assign({}, k); c.events = []; c.lapTimes = k.lapTimes.slice(); return c; }
function createBot(skill) { return { cur: null, hold: 0, skill: skill == null ? 1 : skill }; }
function botInput(bot, k, track) {
  const H = 66, opts = [];
  const steers = [-1, -0.5, 0, 0.5, 1];
  if (k.mode === 'drift') {
    for (const i of steers) opts.push({ steer: i * k.driftDir, drift: true, tag: 'd' + i });
    opts.push({ steer: 0, drift: false, tag: 'rel' });
  } else {
    for (const s of steers) opts.push({ steer: s, drift: false, tag: 'g' + s });
    if (k.speed > 14 && k.mode === 'grip') { opts.push({ steer: 1, drift: true, hop: 1, tag: 'hopR' }); opts.push({ steer: -1, drift: true, hop: -1, tag: 'hopL' }); }
  }
  let best = null;
  for (const o of opts) {
    const c = cloneKart(k); let pen = 0; const s0 = track.S[c.idx].s;
    let dist = 0, prevS = s0;
    for (let f = 0; f < H; f++) {
      let st = o.steer;
      if (o.hop && c.mode === 'drift') st = 0; // after the hop, hold neutral drift
      const inp = { steer: st, accel: true, drift: o.drift, analog: true };
      if (o.hop && f === 0) c.prevDrift = false;
      if (!o.hop && o.drift && f === 0) c.prevDrift = true;
      stepKart(c, inp, track, T.dt);
      const s = track.S[c.idx].s; let ds = s - prevS; if (ds < -track.L / 2) ds += track.L; if (ds > track.L / 2) ds -= track.L; dist += ds; prevS = s;
      if (c.surface === 'grass' && !(c.boostT > 0)) pen += 1.2;
      if (c.respawnT > 0) pen += 3000;
      if (c.spinT > 0) pen += 40;
      if (c.wallHit) pen += c.wallHit === 2 ? 400 : 35;
      { const P = track.S[c.idx]; if (!P.air && (c.lat > (P.rr || T.halfRoad) - 1.2 || c.lat < -(P.rl || T.halfRoad) + 1.2)) pen += 0.6; }
    }
    let score = dist - pen;
    if (c.mode === 'drift') score += 1.2 + c.tier * 1.0;   // likes drifting / charging like a player
    if (o.tag === 'rel' && k.tier === 0) score -= 2;
    if (bot.cur === o.tag) score += 0.4;                    // hysteresis
    if (!best || score > best.score) best = { score, o };
  }
  bot.cur = best.o.tag;
  const o = best.o;
  return { steer: o.steer, accel: true, brake: false, drift: o.drift, analog: true };
}

// ---------- CPU rivals: cheap line followers (pure pursuit on the baked racing line, drift where the line drifts) ----------
// cost: one stepKart per frame (~4 us), so seven rivals are fine on a phone; the planner bot (botInput) is ~460 steps per frame
function createCPU(o) { return { dodge: 0, lift: 0, off: o.off || 0, offT: 0, look: o.look || 0.34, gain: o.gain || 2.4, early: o.early || 0, hold: 0, wob: o.wob || 0, ph: o.ph || 0 }; }
function cpuInput(c, k, track, line) {
  const N = line.N, s = track.S[k.idx].s, la = 7 + Math.max(10, k.speed) * c.look * (k.mode === 'drift' ? 0.8 : 1); // look a little less far ahead while drifting (tracks tightening corners better)
  const at = (q) => { q = ((q % N) + N) % N; const i = Math.floor(q), f = q - i; return (line.lat[i] * (1 - f) + line.lat[(i + 1) % N] * f) / 10; };
  c.offT += T.dt; const off = c.off + c.wob * Math.sin(c.offT * 0.37 + c.ph);
  const iT = Math.round(((s + la) % track.L) / track.step) % track.N, P = track.S[iT];
  const lat = clamp(at(s + la) + (off + c.dodge) * (P.air ? 0 : 1), -Math.max(1.5, (P.rl || T.halfRoad) - 2.2), Math.max(1.5, (P.rr || T.halfRoad) - 2.2)); // each side's own edge, 2.2 m in
  const tx = P.x + P.nx * lat, tz = P.z + P.nz * lat, want = Math.atan2(tz - k.z, tx - k.x);
  const raw = clamp(angDiff(want, k.mode === 'drift' ? k.travel : k.heading) * c.gain, -1, 1);
  const dch = line.drift[Math.floor(((s + c.early) % N + N) % N)], dir = dch === 'r' ? 1 : dch === 'l' ? -1 : 0;
  let drift = false, steer = raw;
  c.hold -= T.dt;
  const dAt = q => { const ch = line.drift[Math.floor(((q % N) + N) % N)]; return ch === 'r' ? 1 : ch === 'l' ? -1 : 0; };
  if (k.mode === 'drift') drift = dir === k.driftDir || dAt(s + c.early + 7) === k.driftDir || dAt(s + c.early + 14) === k.driftDir || c.hold > 0;
  if (drift && k.mode === 'drift' && raw * k.driftDir < -0.9 && Math.abs(k.lat - (at(s) + off + c.dodge)) > 3) drift = false; // well off its line and wanting to turn hard the other way: let go of the drift (round 46: CPUs slid wide out of the headland drift into the cave cutting)   // hold through short gaps in the line's window (hop grace 0.25 s)
  else if (dir !== 0 && k.mode === 'grip' && k.speed > T.driftStartFrac * T.vmax * 1.05) { drift = true; steer = dir; c.hold = 0.25; } // hop in toward the corner
  // wall sense (walls cost speed now): if the kart will be within 0.6 m of a wall in 0.4 s, steer away; if it is going
  // to hit hard, lift for a moment as well
  const pN = track.S[k.idx];
  if (!pN.air && !k.jump) { const lv = (Math.cos(k.travel) * pN.nx + Math.sin(k.travel) * pN.nz) * k.speed, latP = k.lat + lv * 0.4;
    const limR = (pN.wr || T.wallDist) - T.kartHalfW - 0.6, limL = -((pN.wl || T.wallDist) - T.kartHalfW - 0.6);
    if (latP > limR || latP < limL) { const away = latP > limR ? -1 : 1, over = away < 0 ? latP - limR : limL - latP; steer = away;
      if (over > 0.9) c.lift = Math.max(c.lift, 0.1); } } // keep any drift (it turns tighter than grip), just lift
  if (c.lift > 0) c.lift -= T.dt;
  if (k.jump && !k.trick && k.t - k.jumpT < 0.25) drift = !k.prevDrift; // trick off every jump, as the player can (MK8 CPUs trick too): a fresh press in the first moments of the jump
  return { steer, accel: !(c.lift > 0), brake: false, drift, analog: true };
}
// CPUs look ~10 m ahead for a kart in their lane and steer round it on the side with more room (MK8 CPUs pass, they rarely ram);
// boxed in and closing fast, they ease off the gas for a moment. list = [{k, c}] with c null for the player.
function cpuAvoid(list, track) { const L = track.L;
  for (const A of list) { if (!A.c) continue; const a = A.k, sa = track.S[a.idx].s, p = track.S[a.idx], rl = p.rl || T.halfRoad, rr = p.rr || T.halfRoad; let best = null, bd = 1e9, push = 0;
    for (const B of list) { if (B === A) continue; const b = B.k; let ds = track.S[b.idx].s - sa; if (ds > L / 2) ds -= L; if (ds < -L / 2) ds += L; const dl = a.lat - b.lat;
      if (ds > 0.5 && ds < 10 && Math.abs(dl) < 2.6 && a.speed > b.speed - 1 && ds < bd) { bd = ds; best = b; }
      if (Math.abs(ds) <= 3 && Math.abs(dl) < 3) push += (dl >= 0 ? 1 : -1) * (3 - Math.abs(dl)) * 0.5; }   // alongside: give each other room
    let shift = push;
    if (best) { let side = Math.sign(a.lat - best.lat) || (rr - best.lat > rl + best.lat ? 1 : -1); if ((side > 0 ? rr - best.lat : rl + best.lat) < 3.4) side = -side;
      shift += best.lat + side * 2.8 - a.lat; if (bd < 4.5 && a.speed - best.speed > 2) A.c.lift = 0.2; }
    A.c.dodge += (clamp(A.c.dodge + shift, -3.2, 3.2) - A.c.dodge) * (best || push ? 0.08 : 0.02); } }

// MK8-style formation governor: a CPU well ahead of its slot (and out of view) is held back; CPUs are never boosted and never
// faster than the player's top speed; right around the player they run a touch slower (MK8 DX CPUs ease off near the player)
// the hold line is staggered by slot (50 m for the back slot, ~84 m for the front one) so held CPUs string out instead of bunching
function formationMul(gap, target) { let m = 1; const th = Math.max(50 + (target + 30) * 0.4, target + 25); if (gap > th) m = Math.max(0.86, 1 - (gap - th) * 0.004); if (Math.abs(gap) < 30) m = Math.min(m, 0.985); return m; }
// kart-to-kart contact: push overlaps apart by mass; the kart behind loses speed, the one ahead gets a half shove
function bumpKarts(list) { const hits = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const A = list[i], B = list[j], a = A.k, b = B.k;
    if (a.respawnT > 0 || b.respawnT > 0 || a.ghost || b.ghost || Math.abs(a.y - b.y) > 1.2) continue; // a cloaked kart (items.js Spy Cloak) passes through
    const dx = b.x - a.x, dz = b.z - a.z, R = A.r + B.r, d2 = dx * dx + dz * dz; if (d2 >= R * R || d2 < 1e-6) continue;
    const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, ov = R - d, wa = B.m / (A.m + B.m), wb = A.m / (A.m + B.m);
    a.x -= nx * ov * wa; a.z -= nz * ov * wa; b.x += nx * ov * wb; b.z += nz * ov * wb;
    const ca = Math.cos(a.travel) * nx + Math.sin(a.travel) * nz, cb = Math.cos(b.travel) * nx + Math.sin(b.travel) * nz, rel = a.speed * ca - b.speed * cb;
    if (rel > 0) { const imp = rel * 1.3 / (1 / A.m + 1 / B.m); a.speed = Math.max(0, a.speed - imp / A.m * ca * (ca < 0 ? 0.5 : 1)); b.speed = Math.max(0, b.speed + imp / B.m * cb * (cb > 0 ? 0.5 : 1)); hits.push([i, j, rel]); } }
  return hits; }

const SIM = { T, DEG, SEA_Y, buildTrack, buildCourse, TRACK_POINTS, TRACK_SEGS, createKart, stepKart, createBot, botInput, createCPU, cpuInput, cpuAvoid, formationMul, bumpKarts, angDiff, clamp, lerp, tierOf };
if (typeof module !== 'undefined' && module.exports) module.exports = SIM; else root.SIM = SIM;
})(typeof window !== 'undefined' ? window : globalThis);
