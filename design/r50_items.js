// ROUND 50 TOOL, kept for the record: it draws ROUND 50's items (itemart_v1_pre_r53.js: glove, Title Shot, donut, gong...) with the soft
// renderer, and its captions use that round's item names (racer names updated to the dinosaur cast in round 53). The dinosaur items
// of round 53 are drawn on the real engine by design/r53_studio.js, r53_shots.js and r53_sheet.py.
// Round 50: item renders with the soft renderer (no WebGL here). Real item logic (items.js + sim.js) stages each moment, then the
// racers and the item state are drawn the way game.html draws them (same models from itemart.js, same placement maths).
//   node design/r50_items.js studio   -> /tmp/r50_studio_<name>.ppm (each item's model or effect)
//   node design/r50_items.js race     -> /tmp/r50_race_<name>.ppm  (chase views of items in action) + /tmp/r50_race.json
const R = require('./softrender2.js'), { THREE, createCanvas } = require('./mini3.js'), fs = require('fs');
const SIM = require('../sim.js'), ITEMS = require('../items.js'), { buildRacer } = require('../racers.js'), { buildItemArt } = require(process.env.ITEMART || '../itemart_v1_pre_r53.js');
const tr = R.track, S = tr.S, N = tr.N, T = SIM.T, DEG = Math.PI / 180, mode = process.argv[2] || 'race', W = +(process.argv[3] || 960), H = +(process.argv[4] || 540);
function canvasTex(w, h, draw) { const c = createCanvas(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const IA = buildItemArt(THREE, canvasTex), IO = new THREE.Object3D(); IO.rotation.order = 'YXZ';
const im = (art, max, mat) => { const m = new THREE.InstancedMesh(art.geo, mat || art.mat, max); m.count = 0; m.visible = false; R.scene.add(m); return m; };
// flames here take an instance colour (orange glove rockets, blue Nitro, orange Full Charge); confetti / stars are small octahedra
const flameMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
const starGeo = IA.merge([[new THREE.OctahedronGeometry(0.16, 0), 0xffffff]]), starMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
const IM = { box: null, glove: im(IA.glove, 10), title: im(IA.title, 2), flame: im(IA.flame, 24, flameMat), donut: im(IA.donut, 26), tumble: im(IA.tumble, 16), crate: im(IA.crate, 4), can: im(IA.can, 6), gong: im(IA.gong, 4), ring: im(IA.ring, 10), aura: im(IA.aura, 4), shimmer: im(IA.shimmer, 4),
  star: im({ geo: starGeo, mat: starMat }, 120) };
const put = (m, i, x, y, z, ry, rx, rz, s, sy, sz) => { IO.position.set(x, y, z); IO.rotation.set(rx || 0, ry || 0, rz || 0); IO.scale.set(s, sy == null ? s : sy, sz == null ? s : sz); IO.updateMatrix(); m.setMatrixAt(i, IO.matrix); };
const colAt = (m, i, hex, k) => m.setColorAt(i, new THREE.Color(hex).multiplyScalar(k == null ? 1 : k));
// ---- racers: the player (Jawbreaker) and the seven rivals, posed from kart state like game.html
const IDS = ['jawbreaker', 'ridge', 'clutch', 'noggin', 'talon', 'bulwark', 'reed', 'tex'], MODELS = IDS.map(id => { const m = buildRacer(id, THREE); m.visible = false; R.scene.add(m); return m; });
function cloak(m, on) { m.traverse(o => { if (!o.material || Array.isArray(o.material)) return; if (on) { if (!o.userData.m0) { o.userData.m0 = o.material; const c = o.material.clone(); c.transparent = true; c.opacity = 0.3; c.depthWrite = false; o.material = c; } } else if (o.userData.m0) { o.material = o.userData.m0; o.userData.m0 = null; } }); }
// ---- a staged race moment: karts on lap metres / lanes, real sim + item steps
const place = (s0, lat, v) => { const k = SIM.createKart(tr), i = Math.round((((s0 % tr.L) + tr.L) % tr.L) / tr.step) % N, p = S[i]; Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, y: tr.groundAt(i, lat, p.s), heading: p.a, travel: p.a, idx: i, prevS: p.s, safeS: p.s, lat, speed: v == null ? 45 : v, vmaxMul: 0.75, coins: 4, halfway: true }); return k; };
const drive = (k, lat) => { const j = (k.idx + Math.round(15 / tr.step)) % N, P = S[j], tx = P.x + P.nx * lat, tz = P.z + P.nz * lat; return { accel: true, analog: true, steer: Math.max(-1, Math.min(1, SIM.angDiff(Math.atan2(tz - k.z, tx - k.x), k.travel) * 2.5)) }; };
function stage(defs, opts = {}) { // defs[q] = { racer, s, lat, v, vm }; karts index 0 is the camera kart
  const K = defs.map(d => { const k = place(d.s, d.lat, d.v); if (d.vm) k.vmaxMul = d.vm; return k; }), st = ITEMS.create(tr, K.length, { laps: 3 }); if (!opts.boxes) { st.boxes.length = 0; st.rows.length = 0; } st.t = 30;
  const Rn = ITEMS.rng(opts.seed || 3), inp = K.map(() => false), ev = [];
  const tick = () => { K.forEach((k, i) => SIM.stepKart(k, drive(k, defs[i].lat), tr, T.dt)); for (const e of ITEMS.step(st, K, tr, T.dt, Rn, inp)) ev.push(e); K.forEach(k => k.events.length = 0); };
  const run = (sec, f) => { for (let q = 0; q < Math.round(sec * 60); q++) { tick(); if (f && f()) return true; } return false; };
  const tap = j => { inp[j] = true; tick(); inp[j] = false; tick(); };
  return { K, st, defs, ev, inp, tick, run, tap }; }
function drawState(sc, t, extra = {}) { const { K, st, defs } = sc; const used = new Set();
  K.forEach((k, j) => { const m = MODELS[IDS.indexOf(defs[j].racer)]; used.add(m); m.visible = true; const spin = k.spinT > 0 && k.spinDur ? (1 - k.spinT / k.spinDur) * Math.PI * 6 : 0;
    const pa = S[(k.idx + 4) % N], pb = S[(k.idx - 4 + N) % N], pitch = Math.atan2(pa.h - pb.h, 4); m.position.set(k.x, k.y, k.z); m.rotation.order = 'YZX'; m.rotation.set(k.mode === 'drift' ? -k.driftDir * 0.05 : 0, -k.heading - spin, pitch); cloak(m, st.ks[j].ghost > 0); });
  MODELS.forEach(m => { if (!used.has(m)) m.visible = false; });
  if (!IM.box) IM.box = im(IA.box, 40); const B = extra.boxes || st.boxes; B.forEach((b, i) => { const sc2 = b.t > 0.25 ? 0.001 : b.t > 0 ? 1 - b.t / 0.25 : 1; put(IM.box, i, b.x, b.y + Math.sin(t * 2.2 + i * 1.3) * 0.12, b.z, t * 1.3 + i * 0.9, 0.32, 0.2, Math.max(0.001, sc2)); }); IM.box.count = B.length; IM.box.visible = B.length > 0;
  const n = { glove: 0, title: 0, flame: 0, donut: 0, tumble: 0, crate: 0, can: 0, gong: 0, ring: 0, aura: 0, shimmer: 0, star: 0 };
  const flame = (x, y, z, a, s, hex) => { colAt(IM.flame, n.flame, hex); put(IM.flame, n.flame++, x, y, z, -a, 0, 0, s, s * 1.2, s); };
  for (const P of st.proj) {
    if (P.kind === 'glove') { put(IM.glove, n.glove++, P.x, P.y, P.z, -P.a, 0.15, 0, 1); flame(P.x - Math.cos(P.a) * 0.62, P.y, P.z - Math.sin(P.a) * 0.62, P.a, 1.1, 0xffa020); }
    else if (P.kind === 'title') { const hov = P.phase === 'hover', u = hov ? P.hoverT / ITEMS.IT.title.hover : 0; put(IM.title, n.title++, P.x, P.y - (hov ? u * u * 2.5 : 0), P.z, -P.a + (hov ? 0.6 : 0), 0, hov ? -Math.PI / 2 * Math.min(1, u * 3) : 0, 1);
      if (!hov) flame(P.x - Math.cos(P.a) * 1.6, P.y, P.z - Math.sin(P.a) * 1.6, P.a, 2.6, 0xffa020);
      if (hov) { const k = K[P.target]; put(IM.ring, n.ring, k.x, k.ground + 0.15, k.z, 0, 0, 0, 5.5 - u * 2, 1, 5.5 - u * 2); colAt(IM.ring, n.ring++, 0xff3040, 0.95); } }
    else if (P.kind === 'tumble') { const a = Math.atan2(P.dz, P.dx); put(IM.tumble, n.tumble++, P.x, P.y, P.z, -a, 0, -P.spin, 1); } }
  for (const D of st.traps) put(IM.donut, n.donut++, D.x, D.y, D.z, D.spin, 0, 0, 1);
  st.ks.forEach((ks, j) => { const k = K[j];
    if (ks.held && ks.slots[0]) { const hb = ITEMS.IT.hold.back, hx = k.x - Math.cos(k.heading) * hb, hz = k.z - Math.sin(k.heading) * hb; if (ks.slots[0].id === 'donut') put(IM.donut, n.donut++, hx, k.y + 0.15, hz, -k.heading, 0, 0, 0.9); else put(IM.tumble, n.tumble++, hx, k.y + 0.7, hz, -k.heading, 0, 1, 0.85); }
    if (ks.armor > 0) put(IM.aura, n.aura++, k.x, k.y + 0.8, k.z, -k.heading, 0, 0, 2.3, 1.35, 1.55);
    if (ks.ghost > 0) put(IM.shimmer, n.shimmer++, k.x, k.y + 0.85, k.z, -k.heading, 0, 0, 2.2, 1.4, 1.5);
    if (k.boostT > 0) for (const sd of [-0.35, 0.35]) flame(k.x - Math.cos(k.heading) * 1.25 - Math.sin(k.heading) * sd, k.y + 0.55, k.z - Math.sin(k.heading) * 1.25 + Math.cos(k.heading) * sd, k.heading, 1.1, k.lastBoostTier === 1 ? 0x3fb4ff : 0xff9a1e); });
  for (const f of st.fx) { const u = Math.min(1, f.t / f.dur);
    if (f.kind === 'gong') { const k = K[f.j]; put(IM.gong, n.gong++, k.x - Math.cos(k.heading) * 0.3, k.y + 3.5, k.z - Math.sin(k.heading) * 0.3, -k.heading, 0.05, 0, 1); const e = 1 - (1 - Math.min(1, u * 1.6)) ** 3, r = 0.5 + ITEMS.IT.gong.r * e; put(IM.ring, n.ring, f.x, f.y + 0.6, f.z, 0, 0, 0, r, 1, r); colAt(IM.ring, n.ring++, 0xffc840, 1 - u); }
    else if (f.kind === 'crate') { const k = K[f.j]; put(IM.crate, n.crate++, k.x, k.y + 1.4 + 7 * (1 - u) ** 1.6, k.z, -k.heading + u * 1.5, 0.05, 0, 1); }
    else if (f.kind === 'slam') { put(IM.ring, n.ring, f.x, f.y + 0.3, f.z, 0, 0, 0, 1 + 9 * u, 1, 1 + 9 * u); colAt(IM.ring, n.ring++, 0xffd060, 1 - u); } }
  for (const c of extra.cans || []) put(IM.can, n.can++, c.x, c.y, c.z, c.r, c.a, c.b, 1);
  for (const s of extra.stars || []) { colAt(IM.star, n.star, s.c); put(IM.star, n.star++, s.x, s.y, s.z, s.r, s.r * 2, 0, s.s || 1); }
  for (const k in n) { IM[k].count = n[k]; IM[k].visible = n[k] > 0; }
  R.animate(t); return n; }
function chaseView(k, opts = {}) { const yaw = k.travel + (k.omega || 0) * 0.143, fx = Math.cos(yaw), fz = Math.sin(yaw), back = opts.dist || 6.55, ex = k.x - fx * back, ez = k.z - fz * back, ey = (k.ground != null ? k.ground : k.y) + (opts.h || 3.35), p = 9.3 * DEG;
  return { ex, ey, ez, tx: ex + fx * 20, ty: ey - 20 * Math.tan(p), tz: ez + fz * 20, fov: opts.fov || 58 }; }
const save = (name, buf) => fs.writeFileSync(`/tmp/r50_${name}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf]));
const burst = (x, y, z, n, cols, r) => Array.from({ length: n }, (_, i) => { const a = i * 2.4, u = (i % 5) / 5; return { x: x + Math.cos(a) * (r || 1.6) * (0.4 + u), y: y + 0.6 + (i % 7) * 0.28, z: z + Math.sin(a) * (r || 1.6) * (0.4 + u), c: cols[i % cols.length], r: i, s: 0.8 + (i % 3) * 0.3 }; });
const GOLD = [0xffd23a, 0xfff2a0, 0xffffff], BOXC = [0xffd23a, 0xe0262f, 0xffffff];

if (mode === 'race') { const info = [];
  const shot = (name, label, sc, extra, vopts, focus) => { const n = drawState(sc, sc.st.t, extra || {}); const v = chaseView(sc.K[0], vopts), buf = R.render(v, W, H, {}); save('race_' + name, buf);
    let fp = null; if (focus) { const c = buf.cam(focus[0], focus[1], focus[2]); if (c[2] > 0.5) fp = [Math.round(W / 2 + c[0] / c[2] * buf.f * H / 2), Math.round(H / 2 - c[1] / c[2] * buf.f * H / 2)]; }
    info.push({ name, label, s: Math.round(S[sc.K[0].idx].s), items: n, focus: fp }); console.log('rendered', name, fp); };
  const projOf = (sc, kind) => { const P = sc.st.proj.find(q => q.kind === kind); return P ? [P.x, P.y, P.z] : null; }, kartAt = (sc, j, dy) => [sc.K[j].x, sc.K[j].y + (dy || 0.8), sc.K[j].z];
  { // 1 the first box row (s 253, ~4.5-5 s after GO): two rivals break boxes ahead of Jawbreaker
    const sc = stage([{ racer: 'jawbreaker', s: 233, lat: -1.8 }, { racer: 'clutch', s: 245, lat: 5.3 }, { racer: 'ridge', s: 246.5, lat: -5.4 }, { racer: 'noggin', s: 241, lat: 1.8 }], { boxes: true }); sc.st.t = 4.6;
    sc.run(0.17); const hits = sc.ev.filter(e => e.type === 'box'); shot('boxrow', 'The first box row (old-town street, reached 4.3-5.2 s after GO): gold-and-red fist-and-star crates across the road, rivals breaking them (confetti)', sc, { stars: hits.flatMap(e => burst(e.x, e.y - 0.6, e.z, 10, BOXC, 1.2)) }); }
  { // 2 Homing Glove chasing Clutch
    const sc = stage([{ racer: 'jawbreaker', s: 1562, lat: 0 }, { racer: 'clutch', s: 1584, lat: 3.5 }]); ITEMS.give(sc.st, 0, 'glove'); sc.tap(0); sc.run(0.06);
    shot('glove', 'Homing Glove: a rocket-powered red glove chasing the racer just ahead (Clutch); she hears a rising beep and sees GLOVE INCOMING! at the top', sc, {}, {}, projOf(sc, 'glove')); }
  { // 3 Title Shot hovering over the leader, then the slam (slow-mo flash: camera punch-in + colour flash, sim not slowed)
    const sc = stage([{ racer: 'jawbreaker', s: 2456, lat: -3 }, { racer: 'ridge', s: 2470, lat: -1 }, { racer: 'tex', s: 2467, lat: -5 }, { racer: 'reed', s: 2400, lat: -7 }]);
    ITEMS.give(sc.st, 3, 'title'); sc.tap(3); sc.run(6, () => sc.st.proj.some(P => P.phase === 'hover' && P.hoverT > 0.42));
    shot('title_hover', 'Title Shot: the giant golden glove flies to 1st (Major Ridge) and hovers over him; the red ring marks the drop zone', sc, {}, {}, kartAt(sc, 1, 2.5));
    sc.run(1, () => sc.st.stats.titleHits > 0); sc.run(0.12); const h = sc.ev.find(e => e.type === 'titleHit');
    shot('title_slam', 'Title Shot lands: Ridge flattened and Tri-Horn Tex beside him spun out; the slow-mo flash punches the camera in (FOV -11) with a colour flash (sound ducks, whoosh)', sc, { stars: h ? burst(h.x, h.y, h.z, 40, GOLD, 3) : [] }, { fov: 47, dist: 6.0 }); }
  { // 4 Gong Blast: Master Reed strikes the gong, the shockwave spins Noggin beside him
    const sc = stage([{ racer: 'jawbreaker', s: 1589, lat: -2 }, { racer: 'reed', s: 1602, lat: 1 }, { racer: 'noggin', s: 1605, lat: -4 }]); ITEMS.give(sc.st, 1, 'gong'); sc.tap(1); sc.run(0.2);
    shot('gong', 'Gong Blast: Master Reed strikes the gong; the 12 m shockwave spins Sarge Noggin and clears items in range (a Title Shot included)', sc, { stars: burst(sc.K[2].x, sc.K[2].y, sc.K[2].z, 14, GOLD) }, {}, kartAt(sc, 1, 2.2)); }
  { // 5 Donut: Noggin trails one behind as a shield; one already dropped on the road
    const sc = stage([{ racer: 'jawbreaker', s: 50, lat: -1 }, { racer: 'noggin', s: 88, lat: -2 }]); ITEMS.give(sc.st, 1, 'donut'); sc.tap(1); ITEMS.give(sc.st, 1, 'donut'); sc.run(0.25); sc.inp[1] = true; sc.run(0.3);
    shot('donut', 'Donut: one dropped on the road (whoever hits it skids into a spin), and Sarge Noggin holding the next one behind him as a shield (blocks one glove or tumbleweed from behind)', sc, {}, {}, kartAt(sc, 1, 0.5)); }
  { // 6 Tumbleweed bouncing off the boardwalk fence
    const sc = stage([{ racer: 'jawbreaker', s: 2432, lat: -2 }, { racer: 'tex', s: 2444, lat: -6 }]); sc.K[1].heading -= 0.5; ITEMS.give(sc.st, 1, 'tumble'); sc.tap(1); sc.run(0.12, () => sc.st.proj.some(P => P.bounces > 0)); sc.run(0.08);
    shot('tumble', 'Tumbleweed: Tri-Horn Tex rolls it ahead; it bounces off the walls until it hits a kart or times out (8 s)', sc, {}, {}, projOf(sc, 'tumble')); }
  { // 7 Full Charge: Bulwark armoured, ramming Agent Talon
    const sc = stage([{ racer: 'jawbreaker', s: 1572, lat: 0 }, { racer: 'bulwark', s: 1581, lat: 1, v: 60, vm: 1 }, { racer: 'talon', s: 1588, lat: 1.5, v: 40 }]); ITEMS.give(sc.st, 1, 'charge'); sc.tap(1); sc.run(2, () => sc.K[2].spinT > 0); sc.run(0.1);
    shot('charge', 'Full Charge: Bulwark\'s 6 s armour (x1.15, immune to items, hazards and grass); Agent Talon, rammed, spins out (the slow-mo flash fires when you are in it)', sc, { stars: burst(sc.K[2].x, sc.K[2].y, sc.K[2].z, 16, GOLD) }, {}, kartAt(sc, 1, 0.8)); }
  { // 8 Supply Drop on the player
    const sc = stage([{ racer: 'jawbreaker', s: 2440, lat: -2 }]); ITEMS.give(sc.st, 0, 'supply'); sc.tap(0); sc.run(0.72);
    shot('supply', 'Supply Drop: Major Ridge\'s crate parachutes onto your kart and fills both item slots', sc, {}, { h: 3.6 }); }
  { // 9 Spy Cloak: Agent Talon see-through ahead
    const sc = stage([{ racer: 'jawbreaker', s: 1566, lat: 0 }, { racer: 'talon', s: 1577, lat: 2.5 }, { racer: 'clutch', s: 1592, lat: -3 }]); ITEMS.give(sc.st, 1, 'cloak'); sc.tap(1); sc.run(0.4);
    shot('cloak', 'Spy Cloak: Agent Talon gone dark for 4 s (translucent shimmer): items, traps and bumps pass through him; he steals an item from a racer ahead', sc, {}, {}, kartAt(sc, 1, 0.8)); }
  { // 10 Nitro: the player's blue-flame boost and the empty can tossed back
    const sc = stage([{ racer: 'jawbreaker', s: 40, lat: -1, v: 55, vm: 1 }]); ITEMS.give(sc.st, 0, 'nitro'); sc.tap(0); sc.run(0.2); const k = sc.K[0];
    shot('nitro', 'Nitro: one big boost (1.2 s at x1.25), blue flames, the empty can tossed back; Triple Nitro is three of these from one slot', sc, { cans: [{ x: k.x - Math.cos(k.heading) * 3.2, y: k.y + 2.0, z: k.z - Math.sin(k.heading) * 3.2 + 0.6, r: 0.6, a: 1.2, b: 0.7 }] }); }
  fs.writeFileSync('/tmp/r50_race.json', JSON.stringify(info, null, 1)); }

if (mode === 'studio') { // each model or effect alone, high above the island like design/studio.js
  const O = [0, 900, 0], st = new THREE.Group(); st.position.set(...O); R.scene.add(st);
  const back = new THREE.Mesh(new THREE.BoxGeometry(80, 50, 80), new THREE.MeshBasicMaterial({ color: 0x2a1d4a, side: THREE.BackSide })); back.position.y = 24.9; st.add(back);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(80, 0.2, 80), new THREE.MeshLambertMaterial({ color: 0x6a5a8a })); floor.position.y = -0.1; st.add(floor);
  const one = (geo, mat, y, s, ry, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(0, y, 0); m.scale.setScalar(s || 1); m.rotation.order = 'YXZ'; m.rotation.set(0, ry || 0, rz || 0); st.add(m); return m; };
  const shots = [['box', () => [one(IA.box.geo, IA.box.mat, 1.0, 1, 0.6)], 2.6], ['glove', () => [one(IA.glove.geo, IA.glove.mat, 1.0, 1, 0.5), one(IA.flame.geo, IA.flame.mat, 1.0, 1.2, 0.5)], 2.4],
    ['title', () => [one(IA.title.geo, IA.title.mat, 2.2, 1, 0.5)], 6.4, 2.2], ['supply', () => [one(IA.crate.geo, IA.crate.mat, 0, 1, 0.4)], 8.6, 1.9], ['nitro', () => [one(IA.can.geo, IA.can.mat, 0.4, 1.6, 0.5)], 2.6],
    ['donut', () => [one(IA.donut.geo, IA.donut.mat, 0, 1.2, 0.3)], 2.8], ['gong', () => [one(IA.gong.geo, IA.gong.mat, 1.6, 1, -0.67), one(IA.ring.geo, IA.ring.mat, 0.3, 3.0, 0)], 8.0, 1.3],
    ['tumble', () => [one(IA.tumble.geo, IA.tumble.mat, 0.7, 1.1, 0.3)], 2.6],
    ['cloak', () => { const m = buildRacer('talon', THREE); cloak(m, true); m.rotation.y = 0.6; st.add(m); return [m, one(IA.shimmer.geo, IA.shimmer.mat, 0.85, 1, 0.6)]; }, 5.6],
    ['charge', () => { const m = buildRacer('bulwark', THREE); m.rotation.y = 0.6; st.add(m); const a = one(IA.aura.geo, IA.aura.mat, 0.8, 1, 0.6); a.scale.set(2.3, 1.35, 1.55); return [m, a]; }, 5.6]];
  for (const [name, mk, d, cy] of shots) { const objs = mk(); R.animate(0); const c = [O[0], O[1] + (cy || 0.9), O[2]], v = { ex: c[0] + d * 0.78, ey: c[1] + d * 0.42, ez: c[2] + d * 0.62, tx: c[0], ty: c[1] - 0.05, tz: c[2], fov: 38 };
    save('studio_' + name, R.render(v, W, H, { shadows: false })); for (const o of objs) st.remove(o); console.log('studio', name); } }
