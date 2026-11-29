// Chase-camera audit over the planner bot's lap, replicating game.html's camera (yaw follow with drift lead, position
// lag, street clamp, height smoothing). Flags (1) frames where something solid hides the kart from the camera and
// (2) frames where the camera is inside or within 0.6 m of a surface (near-plane clipping, see-through walls).
// node design/camaudit.js [bot|weave|left|right]
const { R, segHit, desc } = require('./raygrid.js'); const tr = R.track, S = tr.S, SIM = require('../sim.js'), T = SIM.T, W = R.WORLD;
const k = SIM.createKart(tr), bot = SIM.createBot(); k.speed = T.vmax * 0.9; const dt = 1 / 60;
const cam = { yaw: k.travel, x: 0, z: 0, y: 0, init: false, boostK: 0 }; const hide = {}, clip = {}; let frames = 0;
for (let f = 0; f < 60 * 140 && k.lap < 1; f++) {
  const mode = process.argv[2] || 'bot'; let inp;
  if (mode === 'bot') inp = SIM.botInput(bot, k, tr); else { const p = S[k.idx], hw = Math.min(p.wl, p.wr) - 1.2; const md = tr.medianAt(p.s); const tgt = mode === 'weave' ? hw * Math.sin(f / 60 * 0.8) : mode === 'left' ? -(p.wl - 1.0) : mode === 'right' ? (p.wr - 1.0) : md ? (mode === 'medL' ? md.a - 0.85 : md.b + 0.85) : 0; // medL/medR: hug the split islands
    inp = { steer: Math.max(-1, Math.min(1, (tgt - k.lat) * 0.08 + SIM.angDiff(p.a, k.travel) * -2.5 + p.curv * 60)), accel: true, analog: true }; if (k.glide) inp.steer = Math.max(-1, Math.min(1, -k.lat * 0.05)); }
  SIM.stepKart(k, inp, tr, dt);
  const targetYaw = k.travel + k.omega * 0.143; cam.yaw += SIM.angDiff(targetYaw, cam.yaw) * Math.min(1, dt * 7);
  cam.boostK += ((k.boostT > 0 ? 1 : 0) - cam.boostK) * Math.min(1, dt * (k.boostT > 0 ? 8 : 3.5));
  const dist = 6.55 + cam.boostK * 0.35, height = 3.35 - cam.boostK * 0.1, cx = Math.cos(cam.yaw), cz = Math.sin(cam.yaw);
  const tx = k.x - cx * dist, tz = k.z - cz * dist; if (!cam.init) { cam.x = tx; cam.z = tz; } else { cam.x += (tx - cam.x) * Math.min(1, dt * 50); cam.z += (tz - cam.z) * Math.min(1, dt * 50); }
  const ci = tr.nearest(cam.x, cam.z, k.idx), cp = S[ci];
  if (!cp.air && !(k.glide || k.jump)) { const cl = (cam.x - cp.x) * cp.nx + (cam.z - cp.z) * cp.nz, mg = Math.min(cp.wl, cp.wr) < 9.1 ? 2.2 : 1.6, c2 = Math.max(-cp.wl + mg, Math.min(cp.wr - mg, cl)); if (c2 !== cl) { cam.x += cp.nx * (c2 - cl); cam.z += cp.nz * (c2 - cl); } }
  const by = k.ground != null ? k.ground : k.y, flying = k.glide || (k.jump && S[k.idx].air); const yT = flying ? k.y + height * 0.9 : height + by + (k.y - by) * 0.45;
  cam.y = cam.init ? cam.y + (yT - cam.y) * Math.min(1, dt * 10) : yT; cam.init = true;
  if (f % 3) continue; frames++;
  const s = Math.round(S[k.idx].s), zn = W.zoneOf(S[k.idx].s), eye = [cam.x, cam.y, cam.z];
  // (1) line of sight to the kart's body (two points: roof and nose), stopping 0.9 m short of the kart
  let blocked = 0; for (const [ox, oy] of [[0, 0.9], [1.0, 0.5]]) { const kx = k.x + Math.cos(k.heading) * ox, kz = k.z + Math.sin(k.heading) * ox, ky = k.y + oy; const dx = kx - eye[0], dy = ky - eye[1], dz = kz - eye[2], L = Math.hypot(dx, dy, dz), u = (L - 0.9) / L;
    const t = segHit(eye, [eye[0] + dx * u, eye[1] + dy * u, eye[2] + dz * u]); if (t >= 0) { blocked++; var bt = t; } }
  if (blocked === 2) { const key = zn + ' ' + desc(bt); (hide[key] = hide[key] || []).push(s); }
  // (2) camera too close to a surface: 0.35 m rays in 6 directions
  // near-plane region: rays from the eye to the corners of a 0.7 m deep box ahead (near plane 0.5 m, 55-60 deg vertical fov, phone landscape)
  { const pt = Math.tan(9.3 * Math.PI / 180), fx = cx, fz = cz, rx = -cz, rz = cx, D = 0.55, hv = D * Math.tan(32 * Math.PI / 180), hh = hv * 2.2; /* near plane 0.5 m, fov up to 62 deg (boost), 2.2:1 landscape phone */ let hit = -1;
    for (const [a, b] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0]]) { const tx2 = eye[0] + fx * D + rx * hh * a, ty2 = eye[1] - pt * D + hv * b, tz2 = eye[2] + fz * D + rz * hh * a; const t = segHit(eye, [tx2, ty2, tz2]); if (t >= 0) { hit = t; break; } }
    if (hit >= 0) { const key = 'near plane ' + zn + ' ' + desc(hit); (clip[key] = clip[key] || []).push(s); if (process.env.CAMDBG) { const o = hit * 9, F = R.TRI.fP; console.log('  near-plane hit s', s, 'eye', eye.map(v => v.toFixed(1)).join(','), 'tri', [0, 1, 2].map(q => [F[o + q * 3], F[o + q * 3 + 1], F[o + q * 3 + 2]].map(v => v.toFixed(1)).join(',')).join(' | ')); } } }
  for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) { const t = segHit(eye, [eye[0] + d[0] * 0.6, eye[1] + d[1] * 0.6, eye[2] + d[2] * 0.6]); if (t >= 0) { const key = zn + ' ' + desc(t); (clip[key] = clip[key] || []).push(s); break; } }
}
const runs = a => { const u = [...new Set(a)].sort((x, y) => x - y), o = []; for (const v of u) { const l = o[o.length - 1]; if (l && v - l[1] <= 12) l[1] = v; else o.push([v, v]); } return o.map(r => r[0] === r[1] ? '' + r[0] : r[0] + '-' + r[1]).join(', '); };
console.log('frames', frames, 'lap', k.lapTimes[0] && k.lapTimes[0].toFixed(2));
console.log('== kart hidden from the camera:'); for (const [key, v] of Object.entries(hide)) console.log(' ', v.length, 'frames', key, 'at s', runs(v));
console.log('== camera inside / within 0.6 m of a surface:'); for (const [key, v] of Object.entries(clip)) console.log(' ', v.length, 'frames', key, 'at s', runs(v));
const nh = Object.values(hide).reduce((a, v) => a + v.length, 0), nc = Object.values(clip).reduce((a, v) => a + v.length, 0);
console.log(`CAMAUDIT hidden ${nh}/${frames} frames, clipping ${nc}/${frames} frames`);
