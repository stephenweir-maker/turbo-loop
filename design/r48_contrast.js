// Round 48: road / kerb / wall luminance contrast as the chase camera sees it (soft render with shadows and fog).
// For each probe view it renders a chase frame, projects sample points on the road surface, on the kerb (kerb stones in
// town, red-and-white kerbs on the hill, clifftop, headland and beach, edge lines in the cave) and on the wall face
// (half its height), drops points hidden behind something else (depth buffer), and reads the pixels.
// The kerb is reported as its median and its 80th percentile (the white stripes of a red-and-white kerb).
// Relative luminance Y (sRGB -> linear, Rec.709 weights) and the WCAG contrast ratio (Ymax + 0.05) / (Ymin + 0.05).
// node design/r48_contrast.js [out.json]      (WORLD_FILE=... GAME_FILE=... to measure another version)
const R = require('./softrender2.js'); const fs = require('fs'); const tr = R.track, S = tr.S, N = tr.N, W = R.WORLD;
const FM = tr.feat.marks, AT = FM.at;
const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const Yof = (b, o) => 0.2126 * lin(b[o]) + 0.7152 * lin(b[o + 1]) + 0.0722 * lin(b[o + 2]);
const LAB = (b, o) => { const X0 = [0.95047, 1, 1.08883], r = lin(b[o]), g = lin(b[o + 1]), bb = lin(b[o + 2]); const xyz = [0.4124 * r + 0.3576 * g + 0.1805 * bb, 0.2126 * r + 0.7152 * g + 0.0722 * bb, 0.0193 * r + 0.1192 * g + 0.9505 * bb].map((v, k) => { v /= X0[k]; return v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116; }); return [116 * xyz[1] - 16, 500 * (xyz[0] - xyz[1]), 200 * (xyz[1] - xyz[2])]; };
const CR = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const WALLH = { town: [1.2, 1.2], prom: [0, 1.0], piazza: [1.1, 1.1], canal: [1.2, 0], hill: [1.5, 1.5], cliff: [2.2, 0.45], headland: [0.95, 0.8], causeway: [1.0, 1.0] };
const KERB = { prom: 'stone', town: 'stone', piazza: 'stone', canal: 'stone', hill: 'curb', cliff: 'curb', headland: 'curb', beach: 'curb', cave: 'line', causeway: 'none' };
// probe views: one or two per section (s in metres along the lap, the kart on the centre line)
const PROBES = [['prom', -60], ['prom', 60], ['town', AT(2, 60)], ['piazza', AT(5, 30)], ['canal', AT(8, 80)], ['hill', AT(11, 30)], ['hill', AT(13, 40)], ['cliff', AT(15, 60)], ['cliff', AT(16, 40)], ['headland', AT(18, 60)], ['cave', W.CAVE0 + 60], ['beach', FM.touch + 70], ['beach', AT(25, 10)], ['causeway', AT(26, 30)]];
const Wd = 640, Hd = 360, out = [];
for (const [zone, s0] of PROBES) {
  const s = ((s0 % tr.L) + tr.L) % tr.L, view = R.chase(s, 0), buf = R.render(view, Wd, Hd, { shadowR: 110 });
  const { zb, cam, f } = buf; const px = (x, y, z) => { const c = cam(x, y, z); if (c[2] < 1) return null; const X = Math.round(Wd / 2 + c[0] / c[2] * f * Hd / 2), Y = Math.round(Hd / 2 - c[1] / c[2] * f * Hd / 2); if (X < 1 || Y < 1 || X >= Wd - 1 || Y >= Hd - 1) return null; return { X, Y, z: c[2] }; };
  const read = (x, y, z) => { const q = px(x, y, z); if (!q) return null; if (zb[q.Y * Wd + q.X] < q.z - 0.35) return null; return Yof(buf, (q.Y * Wd + q.X) * 3); };
  const acc = { road: [], kerb: [], wall: [] };
  for (let d = 9; d <= 30; d += 1.5) { const ss = s + d, i = Math.round((((ss % tr.L) + tr.L) % tr.L) / tr.step) % N, p = S[i]; if (p.air || W.zoneOf(p.s) !== zone) continue;
    const P = (lat, h) => [p.x + p.nx * lat, W.roadY(i, lat) + h, p.z + p.nz * lat];
    const md = tr.medianAt ? tr.medianAt(p.s) : null;
    for (const u of [-0.55, -0.35, 0.35, 0.55]) { const lat = u > 0 ? u * p.rr : u * p.rl; if (md && lat > md.a - 0.5 && lat < md.b + 0.5) continue; if (tr.waterAt && tr.waterAt(p.s, lat)) continue; const y = read(...P(lat, 0.03)); if (y != null) acc.road.push(y); }
    const kt = KERB[zone];
    for (const sd of [-1, 1]) { const edge = sd > 0 ? p.rr : -p.rl, wl = sd > 0 ? p.wr : -p.wl;
      if (kt === 'stone') { for (const o of [0.12, 0.3]) { const y = read(...P(edge + sd * o, 0.06)); if (y != null) acc.kerb.push(y); } }
      else if (kt === 'curb') { for (const o of [0.15, 0.45, 0.75, 1.05]) { const y = read(...P(edge + sd * o, 0.04)); if (y != null) acc.kerb.push(y); } }
      else if (kt === 'line') { const y = read(...P(edge - sd * 0.57, 0.03)); if (y != null) acc.kerb.push(y); }
      const wh = WALLH[zone] ? WALLH[zone][sd < 0 ? 0 : 1] : 0; if (wh > 0.3) { const y = read(...P(wl - sd * 0.02, wh * 0.5)); if (y != null) acc.wall.push(y); } } }
  const med = a => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
  const pct = (a, q) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * q))]; };
  const r = { zone, s: Math.round(s), n: [acc.road.length, acc.kerb.length, acc.wall.length], road: med(acc.road), kerb: med(acc.kerb), kerbHi: pct(acc.kerb, 0.8), wall: med(acc.wall) };
  r.roadKerb = r.road != null && r.kerb != null ? +CR(r.road, r.kerb).toFixed(2) : null; r.roadWall = r.road != null && r.wall != null ? +CR(r.road, r.wall).toFixed(2) : null; r.roadKerbHi = r.road != null && r.kerbHi != null ? +CR(r.road, r.kerbHi).toFixed(2) : null;
  for (const k of ['road', 'kerb', 'kerbHi', 'wall']) if (r[k] != null) r[k] = +r[k].toFixed(3);
  out.push(r); console.log(JSON.stringify(r));
}
// coins: the game's coin (gold Lambert disc with a warm emissive), facing the camera, at every coin of the course's coin lines;
// one view 12 m before each coin line, coin centres vs the road beside them
{ const { THREE } = require('./mini3.js'), C = require('../coins.js'), coins = C.buildCoins(tr), g = new THREE.CylinderGeometry(0.5, 0.5, 0.14, 20); g.rotateX(Math.PI / 2);
  const GH = fs.readFileSync(process.env.GAME_FILE || require('path').join(__dirname, '..', 'game.html'), 'utf8'), CM = GH.match(/coinMesh = [^\n]*?MeshLambertMaterial\(\{ color: (0x[0-9a-f]+), emissive: (0x[0-9a-f]+)/i); // the game's own coin material
  const m = new THREE.MeshLambertMaterial({ color: CM ? +CM[1] : 0xffc928, emissive: CM ? +CM[2] : 0x6a4200 }); for (const c of coins) { const p = S[c.i], o = new THREE.Mesh(g, m); o.position.set(c.x, c.y, c.z); o.rotation.y = Math.atan2(p.tx, p.tz); R.scene.add(o); }
  R.animate(0); const cy = [], rd = [], cl3 = [], rl3 = [];
  for (const cl of tr.feat.coins) { const s = ((cl.s - 12) % tr.L + tr.L) % tr.L, view = R.chase(s, cl.lat || 0), buf = R.render(view, Wd, Hd, { shadowR: 110 }); const { zb, cam, f } = buf;
    const px = (x, y, z) => { const c = cam(x, y, z); if (c[2] < 1) return null; const X = Math.round(Wd / 2 + c[0] / c[2] * f * Hd / 2), Y = Math.round(Hd / 2 - c[1] / c[2] * f * Hd / 2); if (X < 1 || Y < 1 || X >= Wd - 1 || Y >= Hd - 1) return null; return { X, Y, z: c[2] }; };
    const read = (x, y, z, tol, lab) => { const q = px(x, y, z); if (!q) return null; if (zb[q.Y * Wd + q.X] < q.z - (tol || 0.35)) return null; if (lab) lab.push(LAB(buf, (q.Y * Wd + q.X) * 3)); return Yof(buf, (q.Y * Wd + q.X) * 3); };
    for (const c of coins) { let ds = c.s - s; if (ds < 0) ds += tr.L; if (ds < 8 || ds > 40) continue; const y = read(c.x, c.y, c.z, 0.6, cl3); if (y != null) cy.push(y);
      const p = S[c.i]; for (const dl of [-2, 2]) { const lat = c.lat + dl; if (lat < -p.rl + 0.5 || lat > p.rr - 0.5 || (tr.waterAt && tr.waterAt(c.s, lat))) continue; const yy = read(p.x + p.nx * lat, W.roadY(c.i, lat) + 0.03, p.z + p.nz * lat, 0.35, rl3); if (yy != null) rd.push(yy); } } }
  const md = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
  const mL = A => [0, 1, 2].map(k => md(A.map(v => v[k]))), a = mL(cl3), b = mL(rl3);
  out.coins = { n: [cy.length, rd.length], dE: +Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]).toFixed(1), coinY: +md(cy).toFixed(3), roadY: +md(rd).toFixed(3), coinRoad: +CR(md(cy), md(rd)).toFixed(2) }; console.log('COINS', JSON.stringify(out.coins)); }
const mean = k => { const v = out.map(r => r[k]).filter(x => x != null); return +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(3); };
const sum = { roadY: mean('road'), kerbY: mean('kerb'), wallY: mean('wall'), roadKerb: mean('roadKerb'), roadKerbHi: mean('roadKerbHi'), roadWall: mean('roadWall'), minRoadKerb: Math.min(...out.map(r => r.roadKerb).filter(x => x != null)), minRoadKerbHi: Math.min(...out.map(r => r.roadKerbHi).filter(x => x != null)), minRoadWall: Math.min(...out.map(r => r.roadWall).filter(x => x != null)) };
sum.coins = out.coins; console.log('MEAN', JSON.stringify(sum));
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ probes: out, mean: sum }, null, 1));
