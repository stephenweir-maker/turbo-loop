// Collision vs visuals audit: finds (1) solid things drawn inside the drivable area (karts would drive through them)
// and (2) wall lines with nothing drawn on them (karts would bounce off an invisible wall).
// node design/audit.js [step_m]
const { R, segHit, desc, used, NTr } = require('./raygrid.js'); const { fP, TM, mats } = R.TRI; const tr = R.track, S = tr.S, N = tr.N, T = require('../sim.js').T, W = R.WORLD;
const step = +(process.argv[2] || 2);
const P = (i, lat, h) => { const p = S[i]; return [p.x + p.nx * lat, W.roadY(i, lat) + h, p.z + p.nz * lat]; };
const inside = {}, invis = []; let runStart = null;
for (let s = 0; s < tr.L; s += step) { const i = Math.round(s / tr.step) % N, p = S[i]; if (p.air) continue;
  const lim = [-(p.wl - T.kartHalfW), p.wr - T.kartHalfW]; const md = tr.medianAt ? tr.medianAt(s) : null;
  for (const h of [0.5, 1.0, 1.8, 2.6]) for (let lat = lim[0]; lat < lim[1] - 0.01; lat += 0.5) { const l2 = Math.min(lim[1], lat + 0.5);
    if (md && l2 > md.a - T.kartHalfW + (md.m.give || 0) && lat < md.b + T.kartHalfW - (md.m.give || 0)) continue;
    const t = segHit(P(i, lat, h), P(i, l2, h)); if (t >= 0) { const k = desc(t) + ' zone ' + W.zoneOf(s); (inside[k] = inside[k] || []).push([Math.round(s), +lat.toFixed(1), h]); } }
  for (const sd of [-1, 1]) { const w = sd < 0 ? p.wl : p.wr; let hit = false; for (const h of [0.4, 0.55, 0.9, 1.0, 1.6]) { if (segHit(P(i, sd * (w - 0.4), h), P(i, sd * (w + 1.2), h)) >= 0) { hit = true; break; } }
    if (!hit) invis.push([Math.round(s), sd, +w.toFixed(1), W.zoneOf(s)]); } }
console.log('triangles in grid', used, 'of', NTr);
console.log('== solid visuals inside the drivable area (karts drive through them):');
for (const [k, v] of Object.entries(inside).sort((a, b) => b[1].length - a[1].length)) console.log(' ', v.length, k, 'e.g.', JSON.stringify(v.slice(0, 6)));
console.log('== wall lines with nothing drawn within 1.2 m (invisible walls), as runs:');
const runs = []; for (const sd of [-1, 1]) { let cur = null; for (const e of invis.filter(e => e[1] === sd)) { if (cur && e[0] - cur.b <= 9) cur.b = e[0]; else { if (cur) runs.push(cur); cur = { a: e[0], b: e[0], sd, w: e[2], z: e[3] }; } } if (cur) runs.push(cur); }
for (const r of runs.sort((a, b) => a.a - b.a)) if (r.b - r.a >= 10) console.log(`  s ${r.a}-${r.b} (${r.b - r.a + step} m) ${r.sd < 0 ? 'left' : 'right'} wall at ${r.w} m, zone ${r.z}`);
// (3) the visible floor under the karts must match the ground the sim drives on (no sinking into sand, no floating, no holes)
const floorBad = {}; for (let s = 0; s < tr.L; s += step * 2) { const i = Math.round(s / tr.step) % N, p = S[i]; if (p.air) continue; const md = tr.medianAt ? tr.medianAt(s) : null;
  for (let lat = -(p.wl - T.kartHalfW); lat <= p.wr - T.kartHalfW; lat += 1.5) { if (md && lat > md.a - 0.2 && lat < md.b + 0.2) continue; const g = tr.groundAt(i, lat, s) - tr.rampAt(s, lat) * 0 , x = p.x + p.nx * lat, z = p.z + p.nz * lat;
    const top = W.roadY(i, lat); const [t, f] = segHit([x, top + 2.0, z], [x, top - 1.5, z], true); const fy = t < 0 ? null : top + 2.0 - f * 3.5; const d = fy == null ? -9 : fy - top;
    if (d > 0.22 || d < -0.4) { const k = (d > 0 ? 'floor above the ground (karts sink in)' : (fy == null ? 'no floor (see-through)' : 'floor below the ground (karts float)')) + ' zone ' + W.zoneOf(s) + (t >= 0 ? ' ' + desc(t) : ''); (floorBad[k] = floorBad[k] || []).push([Math.round(s), +lat.toFixed(1), +d.toFixed(2)]); } } }
console.log('== floor vs driven ground:'); for (const [k, v] of Object.entries(floorBad).sort((a, b) => b[1].length - a[1].length)) console.log(' ', v.length, k, 'e.g.', JSON.stringify(v.slice(0, 6)));
// (4) nothing drivable may lie below sea level (the sea plane would show through as water on the track)
{ const SEA = require('../sim.js').SEA_Y != null ? require('../sim.js').SEA_Y : 0; const sub = []; for (let s = 0; s < tr.L; s += step) { const i = Math.round(s / tr.step) % N, p = S[i]; if (p.air) continue; for (let lat = -p.wl; lat <= p.wr; lat += 1) { if (tr.waterAt && tr.waterAt(s, lat)) continue; if (tr.groundAt(i, lat, s) < SEA + 0.3) sub.push([Math.round(s), lat]); } }
  if (sub.length) { const k = 'ground under sea level (karts drive in the sea)'; floorBad[k] = sub; console.log(' ', sub.length, k, 'e.g.', JSON.stringify(sub.slice(0, 8))); } }
// (5) the glide corridor: nothing solid where a kart can fly (rings excepted: you fly through those on purpose)
{ const G = tr.feat.glide, hits = []; if (G) for (let sg = G.s0 + 2; sg < G.s1 - 15; sg += 2) { const i = Math.round(sg / tr.step) % N, p = S[i], y = tr.glideY(sg), hw = Math.min(tr.glideHalf ? tr.glideHalf(sg) : 20, 10 + 0.5 * (sg - G.s0)); // reachable width: from the cave mouth, spreading at most 1 m sideways per 2 m flown
    for (let lat = -hw; lat <= hw; lat += 1.5) { const x = p.x + p.nx * lat, z = p.z + p.nz * lat; const t = segHit([x, y - 0.3, z], [x, y + 1.3, z]); if (t >= 0) { const m = mats[TM[t]]; if (m.color && m.color.getHexString() === 'ffd23a') continue; hits.push([Math.round(sg), +lat.toFixed(1), desc(t)]); } } }
  if (hits.length) { const k = 'solid things inside the glide corridor'; floorBad[k] = hits; console.log(' ', hits.length, k, 'e.g.', JSON.stringify(hits.slice(0, 6))); } }
// (6) the camera corridor: the chase camera flies 3.45 m above the road and is kept 1.6 m (2.2 m in narrow streets) inside
// the walls; nothing solid may hang into that corridor (balconies, awnings, signs), or the camera flies through it
const camBad = {}; for (let s = 0; s < tr.L; s += step) { const i = Math.round(s / tr.step) % N, p = S[i]; if (p.air) continue; const mg = Math.min(p.wl, p.wr) < 9.1 ? 2.2 : 1.6, md = tr.medianAt ? tr.medianAt(s) : null;
  for (const h of [3.0, 3.6, 4.2]) for (let lat = -(p.wl - mg) + 0.6; lat < p.wr - mg - 0.6; lat += 0.6) { const l2 = Math.min(p.wr - mg - 0.6, lat + 0.6); if (md && l2 > md.a - 0.3 && lat < md.b + 0.3) continue;
    const t = segHit(P(i, lat, h), P(i, l2, h)); if (t >= 0) { const m = mats[TM[t]]; if (m.transparent && m.opacity < 0.9) continue; const k = desc(t) + ' zone ' + W.zoneOf(s); (camBad[k] = camBad[k] || []).push([Math.round(s), +lat.toFixed(1), h]); } } }
console.log('== solid things in the camera corridor (camera would fly through them):'); for (const [k, v] of Object.entries(camBad).sort((a, b) => b[1].length - a[1].length)) console.log(' ', v.length, k, 'e.g.', JSON.stringify(v.slice(0, 6)));
const floorCount = Object.values(floorBad).reduce((a, v) => a + v.length, 0);
const longRuns = runs.filter(r => r.b - r.a >= 10).length, inCount = Object.values(inside).reduce((a, v) => a + v.length, 0);
console.log(`AUDIT drive-through hits ${inCount}, invisible wall runs ${longRuns}, floor mismatches ${floorCount}`); const hardFloor = Object.keys(floorBad).filter(k => /glide corridor|sea level|see-through|sink in/.test(k)).reduce((a, k) => a + floorBad[k].length, 0);
if (process.env.AUDIT_GATE && (inCount > 0 || longRuns > 0 || hardFloor > 0)) process.exit(1);
