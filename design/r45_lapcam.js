// Round 45 expert track diagnosis: one race lap through the game's own chase camera, the player plus the 7 CPU rivals, one frame
// every `every` seconds. Camera copies game.html (yaw lag 7/s toward travel + omega*0.143, 6.55 m back, 3.35 m up, pitch 9.3,
// FOV 57 + 1.5 speed + 5 boost, kept inside the street). Read-only: changes no game code.
// node design/r45_lapcam.js <out-prefix> [every=1.5] [t0=0] [t1=44] [W=480] [H=270]
const R = require('./softrender2.js'); const THREE = require('./mini3.js').THREE; const fs = require('fs');
const { buildRacer } = require('../racers.js'); const SIM = require('../sim.js'); const { RACING_LINE } = require('../racingline.js');
const out = process.argv[2] || '/tmp/r45lap', every = +(process.argv[3] || 1.5), T0 = +(process.argv[4] || 0), T1 = +(process.argv[5] || 44), W = +(process.argv[6] || 480), H = +(process.argv[7] || 270);
const tr = R.track, S = tr.S, N = S.length, T = SIM.T, DEG = Math.PI / 180;
const IDS = ['moss', 'nova', 'dunkley', 'fennec', 'bristle', 'thistle', 'dusty'], LANE = [-3.0, 2.4, -1.1, 3.5, 0.8, -2.2, 1.35], TGT = [55, 40, 26, 13, 0, -14, -30];
const MASS = { light: 1, medium: 1.4, heavy: 2.2 }, RAD = { light: 0.82, medium: 0.9, heavy: 1.05 };
const mk = (s0, lat) => { const k = SIM.createKart(tr), i = Math.round(s0 / tr.step) % N, p = S[i]; Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, y: tr.groundAt(i, lat, p.s), heading: p.a, travel: p.a, idx: i, prevS: p.s, safeS: p.s, lat, vmaxMul: 1 }); return k; };
const P = mk(4, 0), bot = SIM.createBot();
const riv = IDS.map((id, n) => { const m = buildRacer(id, THREE); return { m, cls: m.userData.cls || 'medium', k: mk(8 + (3 - Math.floor(n / 2)) * 7 + (n % 2) * 2.5, n % 2 ? 2.6 : -2.6), c: SIM.createCPU({ off: LANE[n], wob: 0.8, ph: n * 1.7 }), start: [0.2, 0.5, 0.9, 0.1, 0.6, 0.3, 0.8][n] }; });
const player = buildRacer('haymaker', THREE); R.scene.add(player); for (const r of riv) R.scene.add(r.m);
const AV = [{ k: P, c: null }, ...riv.map(r => ({ k: r.k, c: r.c }))], prog = k => k.lap * tr.L + S[k.idx].s;
// rocket-start everyone like the game does (player: perfect start)
P.boostT = 1.2; P.boostMul = T.boostMul; P.speed = 8; for (const r of riv) if (r.start < 0.75) { r.k.boostT = r.start < 0.35 ? 1.2 : 0.5; r.k.boostMul = T.boostMul; r.k.speed = 8; }
const place = (m, k) => { m.position.set(k.x, k.y, k.z); m.rotation.set(k.mode === 'drift' ? -k.driftDir * 0.05 : 0, -k.heading, 0); };
const cam = { yaw: P.travel, x: 0, z: 0, y: 0, boostK: 0, init: false };
const fwd = a => [Math.cos(a), Math.sin(a)];
const views = [];
for (let f = 0; f <= T1 * 60; f++) {
  const t = f / 60;
  if (f > 0) {
    SIM.cpuAvoid(AV, tr); SIM.stepKart(P, SIM.botInput(bot, P, tr), tr, T.dt);
    riv.forEach((r, n) => { r.k.vmaxMul += (SIM.formationMul(prog(r.k) - prog(P), TGT[n]) - r.k.vmaxMul) * 0.02; SIM.stepKart(r.k, SIM.cpuInput(r.c, r.k, tr, RACING_LINE), tr, T.dt); r.k.events.length = 0; });
    SIM.bumpKarts([{ k: P, m: 1, r: 0.82 }, ...riv.map(r => ({ k: r.k, m: MASS[r.cls] || 1.4, r: RAD[r.cls] || 0.9 }))]);
  }
  // camera, as game.html
  const k = P, dt = T.dt; cam.yaw += SIM.angDiff(k.travel + k.omega * 0.143, cam.yaw) * Math.min(1, dt * 7);
  const bK = k.boostT > 0 ? 1 : 0; cam.boostK += (bK - cam.boostK) * Math.min(1, dt * (bK ? 8 : 3.5));
  const spdK = Math.min(1, Math.max(0, k.speed) / T.vmax), dist = 6.55 + cam.boostK * 0.35, height = 3.35 - cam.boostK * 0.1;
  const [cx, cz] = fwd(cam.yaw); const tx = k.x - cx * dist, tz = k.z - cz * dist;
  if (!cam.init) { cam.x = tx; cam.z = tz; } else { cam.x += (tx - cam.x) * Math.min(1, dt * 50); cam.z += (tz - cam.z) * Math.min(1, dt * 50); }
  { const ci = tr.nearest(cam.x, cam.z, k.idx), cp = S[ci]; if (!cp.air && !(k.glide || k.jump)) { const cl = (cam.x - cp.x) * cp.nx + (cam.z - cp.z) * cp.nz, mg = Math.min(cp.wl, cp.wr) < 9.1 ? 2.2 : 1.6, c2 = Math.max(-cp.wl + mg, Math.min(cp.wr - mg, cl)); cam.x += cp.nx * (c2 - cl); cam.z += cp.nz * (c2 - cl); } }
  const by = tr.groundAt(k.idx, k.lat, S[k.idx].s); const flying = k.glide || k.jump; const camYT = flying ? k.y + height * 0.9 : height + by + (k.y - by) * 0.45;
  cam.y = cam.init ? cam.y + (camYT - cam.y) * Math.min(1, dt * 10) : camYT; cam.init = true;
  if (f % Math.round(every * 60) === 0 && t >= T0) {
    place(player, P); for (const r of riv) place(r.m, r.k); R.animate(t);
    const view = { ex: cam.x, ey: cam.y, ez: cam.z, tx: cam.x + cx * 20, ty: cam.y - 20 * Math.tan(9.3 * DEG), tz: cam.z + cz * 20, fov: 57 + spdK * 1.5 + cam.boostK * 5 };
    const buf = R.render(view, W, H, { shadowR: 110 }); const idx = views.length;
    fs.writeFileSync(`${out}_${String(idx).padStart(2, '0')}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf]));
    const pl = 1 + riv.filter(r => prog(r.k) > prog(P)).length;
    const near = riv.filter(r => { const d = prog(r.k) - prog(P); return d > 0 && d < 60; }).length;
    views.push({ t, s: Math.round(S[P.idx].s), lat: +P.lat.toFixed(1), v: +P.speed.toFixed(1), mode: P.mode, tier: P.tier, place: pl, ahead60: near, y: +P.y.toFixed(1) });
    console.log(JSON.stringify(views[idx]));
  }
}
fs.writeFileSync(out + '_views.json', JSON.stringify(views));
