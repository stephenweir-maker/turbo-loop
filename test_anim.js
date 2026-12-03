// Round 51: kart and driver animation tests (racers.js RACER_ANIM, RACER_POSES, skinDriver), run from test.js with real numbers
// (design/mini3.js builds the racers). Every check feeds sim-like kart states to the engine: the animation only reads them.
'use strict';
module.exports = function animTests(check, R) {
  const { THREE, mul, composeM } = require('./design/mini3.js');
  const RA = require('./racers.js'), AN = RA.RACER_ANIM, D = Math.PI / 180, dt = 1 / 60;
  const kartState = o => Object.assign({ speed: 30, mode: 'grip', steer: 0, driftDir: 0, jump: false, air: 0, vy: 0, y: 0, ground: 0, boostT: 0, spinT: 0, trick: false, trickT: 0, omega: 0 }, o || {});
  const ctx = o => Object.assign({ phase: 'race', rev: false, results: 0, look: 0, chase: 0, threat: 0, threatSide: 1 }, o || {});
  const fresh = id => { const r = RA.buildRacer(id || 'jawbreaker', THREE), A = AN.create(r); return { r, A }; };
  const run = (A, k, sec, c, each) => { for (let f = 0; f < Math.round(sec * 60); f++) { AN.step(A, k, dt, c || ctx()); if (each) each(f, A); } };
  // ---- kart: hop crouch then stretch, landing splat, wheelie, brake dip, accel lift, drift lean, grip lean, air pitch and tuck
  { const { A } = fresh(), k = kartState(); run(A, k, 0.5); AN.event(A, 'hop', k); const sq = []; run(A, k, 0.2, ctx(), () => sq.push(A.K.sy - 1));
    const crouchF = sq.findIndex(v => v <= -0.1), stretchF = sq.findIndex(v => v >= 0.13);
    check('anim hop: crouch (>= 10 %) within 3 frames', crouchF, 0, 2); check('anim hop: then stretch up (>= 13 %) after the crouch (frame)', stretchF, crouchF + 1, 8);
    check('anim hop: stretch peak (scale - 1)', Math.max(...sq), 0.13, 0.2); }
  { const { A } = fresh(), k = kartState({ jump: true, vy: -12, y: 2 }); run(A, k, 0.3); k.jump = false; k.vy = 0; k.y = 0; AN.event(A, 'jumpLand', k); AN.step(A, k, dt, ctx());
    const splat = 1 - A.K.sy; let rebound = 0, settle = 0; run(A, k, 0.8, ctx(), f => { rebound = Math.max(rebound, A.K.sy - 1); if (Math.abs(A.K.sy - 1) > 0.01) settle = f / 60; });
    check('anim land: splat scaled by fall speed (12 m/s fall)', splat, 0.15, 0.22); check('anim land: bouncy rebound stretch', rebound, 0.02, 0.12); check('anim land: squash settled (s)', settle, 0.3, 0.6);
    let sus = 0; run(A, k, 0.1); AN.event(A, 'jumpLand', k); run(A, k, 1, ctx(), f => { if (Math.abs(A.K.y) > 0.01) sus = f / 60; }); check('anim suspension: settles after a landing (s)', sus, 0.3, 0.6);
    const { A: B } = fresh(), k2 = kartState(); AN.event(B, 'land', k2); AN.step(B, k2, dt, ctx()); check('anim land: small splat after a hop', 1 - B.K.sy, 0.06, 0.12); }
  { const { A } = fresh(), k = kartState(); run(A, k, 0.5); k.boostT = 1.2; let pk = 0, at35 = 0; run(A, k, 0.6, ctx(), f => { pk = Math.max(pk, A.K.wheelie); if (f === 21) at35 = A.K.wheelie; });
    check('anim boost: wheelie peak (deg)', pk / D, 6, 8); check('anim boost: wheelie over after 0.3 s (deg)', at35 / D, 0, 0.01); }
  { const { A } = fresh(), k = kartState({ speed: 40 }); run(A, k, 0.5); let mn = 0; run(A, k, 0.6, ctx(), () => { k.speed = Math.max(0, k.speed - 40 * dt); mn = Math.min(mn, A.K.pitch); });
    check('anim brake: nose dips (deg)', mn / D, -4, -2.2);
    const { A: B } = fresh(), k2 = kartState({ speed: 0 }); let mx = 0; run(B, k2, 0.8, ctx(), () => { k2.speed += 20 * dt; mx = Math.max(mx, B.K.pitch); }); check('anim accel: nose lifts (deg)', mx / D, 2, 4); }
  { const { A } = fresh(), k = kartState({ mode: 'drift', driftDir: 1, steer: 1 }); run(A, k, 1);
    check('anim drift right: body rolls to the outside (deg, - = left)', A.K.roll / D, -14, -11); check('anim drift: rear swings out (deg)', -A.K.yaw / D, 3, 5);
    check('anim drift: driver leans into the corner (deg)', A.P[0] / D, 10, 15); check('anim drift: effort face', A.faceName === 'effort' ? 1 : 0, 1, 1);
    const { A: B } = fresh(), k2 = kartState({ steer: 1 }); run(B, k2, 1); check('anim grip turn: body lean (deg)', Math.abs(B.K.roll) / D, 3, 5); check('anim grip turn: driver lean (deg)', B.P[0] / D, 10, 15); }
  { const { A, r } = fresh(), k = kartState({ mode: 'drift', driftDir: 1, steer: 1 }); run(A, k, 1); AN.apply(A, r); const W = r.userData.wheels, L = W.filter(w => w.position.z < 0), Rr = W.filter(w => w.position.z > 0);
    const dl = L.reduce((a, w) => a + w.position.y - w.userData.y0, 0) / L.length, dr = Rr.reduce((a, w) => a + w.position.y - w.userData.y0, 0) / Rr.length;
    check('anim drift right: outside (left) wheels pushed up into the body, inside wheels drop (m)', dl - dr, 0.04, 0.25); }
  { const { A } = fresh(), k = kartState({ jump: true, vy: 10, y: 1 }); run(A, k, 0.4); check('anim air: nose up on the way up (deg)', A.K.pitch / D, 4, 15);
    k.vy = -10; k.y = 1.5; run(A, k, 0.4); check('anim air: nose tucks down before landing (deg)', A.K.pitch / D, -15, -5); }
  // ---- countdown: a tiny engine shudder that grows into rocking on revs, a puff on every rev
  { const { A } = fresh(), k = kartState({ speed: 0 }); let mn = 9, mx = -9; run(A, k, 1, ctx({ phase: 'count' }), () => { mn = Math.min(mn, A.K.roll); mx = Math.max(mx, A.K.roll); });
    check('anim countdown: idle shudder (deg, peak to peak)', (mx - mn) / D, 0.3, 1.5); const p0 = A.puff; mn = 9; mx = -9;
    run(A, k, 1.2, ctx({ phase: 'count', rev: true }), f => { if (f > 30) { mn = Math.min(mn, A.K.roll); mx = Math.max(mx, A.K.roll); } });
    check('anim countdown: revving rocks the kart (deg, peak to peak)', (mx - mn) / D, 3, 8); check('anim countdown: exhaust puffs on revs (in 1.2 s)', A.puff - p0, 4, 6);
    const B = fresh().A; run(B, k, 0.5, ctx({ phase: 'count', rev: true })); check('anim countdown: effort face while revving', B.faceName === 'effort' ? 1 : 0, 1, 1); }
  // ---- hit: flail, then dizzy with stars; wall flinch; celebration rationing
  { const { A } = fresh(), k = kartState({ spinT: 1.5 }); let flail = 0, dizzy = 0, stars = 0, wob = 0; const S0 = A.fit.sh[0][1];
    run(A, k, 1.7, ctx(), f => { k.spinT = Math.max(0, k.spinT - dt); if (A.hitT < 0.6 && A.P[10] > 0.5 && A.P[8] > S0) flail++; if (A.faceName === 'dizzy') dizzy++; stars = Math.max(stars, A.stars); wob = Math.max(wob, Math.abs(A.K.roll)); });
    check('anim hit: arms flail above the shoulders (frames of the first 0.6 s)', flail, 25, 36); check('anim hit: then dizzy (s)', dizzy / 60, 0.8, 1.05); check('anim hit: dizzy stars shown', stars, 0.9, 1);
    check('anim hit: body wobbles (deg)', wob / D, 4, 14); run(A, k, 0.3); check('anim hit: back to driving after ~1.6 s', A.kind, 0, 0); }
  { const { A } = fresh(), k = kartState({ wallRub: 1 }); AN.event(A, 'scrape', k); AN.step(A, k, dt, ctx()); run(A, k, 0.1);
    check('anim wall scrape: a jolt and a flinch', A.kind === 7 && A.lastReactKind === 'flinch' && Math.abs(A.wobV) > 0 ? 1 : 0, 1, 1); }
  { const { A } = fresh(), k = kartState(); run(A, k, 0.2); const ok1 = AN.celebrate(A); run(A, k, 0.4); const mid = A.kind; const ok2 = AN.celebrate(A); run(A, k, 4); const ok3 = AN.celebrate(A);
    check('anim celebrate: plays (signature move), at most one every 4 s', ok1 && mid === 6 && !ok2 && ok3 ? 1 : 0, 1, 1); }
  // ---- tricks: two per hero, alternating, the second turns the driver to face the camera; signature moves and podium
  { const sigs = new Set(), tricksA = new Set(); let alt = 0, faceCam = 0, sigOK = 0, slumpOK = 0, propOK = 0;
    for (const id of RA.RACER_IDS) { const { A, r } = fresh(id), k = kartState(); run(A, k, 0.3);
      const doTrick = () => { k.jump = true; k.trick = true; run(A, k, 0.35); const P = A.kind === 2 ? A.trickPick : -1; k.jump = false; k.trick = false; run(A, k, 0.6); return P; };
      const t1 = doTrick(), t2 = doTrick(), t3 = doTrick(); tricksA.add(Array.from(A.tricks[0].c).map(v => v.toFixed(2)).join()); if (t1 === 0 && t2 === 1 && t3 === 0) alt++;
      if (Math.abs(A.tricks[1].c[1]) > 140 * D) faceCam++;
      const B = AN.create(r), kb = kartState({ speed: 0 }); let handUp = 0, prop = 0; run(B, kb, 2.5, ctx({ results: 1 }), () => { if (B.kind === 4 && (B.P[10] > 0.5 || B.P[14] > 0.5 || Math.abs(B.P[2]) > 15 * D)) handUp++; if (B.P[15] > 0.5) prop++; });
      if (handUp > 30 && B.faceName === 'happy' || handUp > 30) sigOK++; if (r.userData.rig.prop ? prop > 10 : true) propOK++;
      sigs.add(Array.from(B.sig.k[1].c).map(v => v.toFixed(2)).join());
      const C = AN.create(r); run(C, kb, 1, ctx({ results: -1 })); if (C.kind === 5 && C.P[5] < -15 * D && C.faceName === 'sad') slumpOK++; }
    check('anim tricks: two per hero, picked alternately (heroes)', alt, 8, 8); check('anim tricks: the second faces the camera (heroes)', faceCam, 8, 8);
    check('anim tricks: a different first trick pose for each hero', tricksA.size, 8, 8); check('anim signature: a different move for each hero', sigs.size, 8, 8);
    check('anim results: podium plays the signature move on a loop (heroes)', sigOK, 8, 8); check('anim results: 4th or lower slumps, head down, sad face (heroes)', slumpOK, 8, 8);
    check('anim signature: hand props shown in the move (donut, two fingers)', propOK, 8, 8); }
  // ---- round 52: the dinosaur cast: ids, old ids, budgets, lines
  { const ids = RA.RACER_IDS.join(); check('cast: 8 dinosaurs, jawbreaker first then the grid order', ids === 'jawbreaker,ridge,clutch,noggin,talon,bulwark,reed,tex' ? 1 : 0, 1, 1);
    const old = { haymaker: 'jawbreaker', moss: 'ridge', nova: 'clutch', dunkley: 'noggin', fennec: 'talon', bristle: 'bulwark', thistle: 'reed', dusty: 'tex' };
    check('cast: every round 47 animal id maps to its dinosaur (saved picks, custom racer entries)', Object.keys(old).filter(o => RA.racerId(o) === old[o] && RA.buildRacer(o, THREE).userData.id === old[o]).length, 8, 8);
    check('cast: an unknown id gives no racer id and builds the default', RA.racerId('zebra') === null && RA.buildRacer('zebra', THREE).userData.id === 'jawbreaker' ? 1 : 0, 1, 1);
    let mMax = 0, tMin = 1e9, tMax = 0, bMax = 0, lineBad = 0, lineN = 0; const names = new Set(), mains = new Set();
    for (const id of RA.RACER_IDS) { const r = RA.buildRacer(id, THREE), U = r.userData; let m = 0, t = 0, b = 0; r.traverse(o => { if (o.geometry) { m++; t += o.geometry.index ? o.geometry.index.array.length / 3 : o.geometry.attributes.position.array.length / 9; } }); U.driver.traverse(o => { if (!o.geometry) b++; });
      mMax = Math.max(mMax, m); tMin = Math.min(tMin, t); tMax = Math.max(tMax, t); bMax = Math.max(bMax, b); names.add(U.name); mains.add(U.colors.main);
      const L = RA.RACER_LINES[id] || []; lineN += L.length >= 4 && L.length <= 5 ? 1 : 0; for (const [k, l] of L.entries()) if (l.length > (k ? 40 : 52) || /haymaker|moss|nova|dunkley|fennec|bristle|thistle|dusty|bobcat|gorilla|cheetah|bulldog|fox|boar|goat|bison|ears up|tusks|vine/i.test(l)) lineBad++; }
    check('cast: meshes per racer (draw calls of the player\'s model; round 51: 91-101)', mMax, 40, 95); check('cast: triangles per racer, fewest', tMin, 7000, 12000); check('cast: triangles per racer, most', tMax, 7000, 12000); check('cast: driver groups (bones of a rival\'s skinned driver)', bMax, 18, 48);
    check('cast: 8 names and 8 main colours', names.size + mains.size, 16, 16); check('cast: 4-5 one-liners each', lineN, 8, 8); check('cast: no line over 40 characters (the round 47 samples excepted) or naming an old animal', lineBad, 0, 0); }
  // ---- faces: each state moves the parts a racer has; racers without parts are skipped cleanly
  { let okAll = 0; const { A, r } = fresh('clutch'), k = kartState(), F = r.userData.face, rest = () => [F.brows[0].rotation.x, F.lids[0].rotation.z, F.pupils[0].scale.x, F.jaw.rotation.z, F.corners[0].rotation.z, F.corners[1].rotation.z].map(v => +v.toFixed(3)).join();
    run(A, k, 0.5); AN.apply(A, r); const neutral = rest(); const seen = new Set([neutral]);
    for (const st of AN.FACE_IDS) { if (st === 'neutral') continue; A.faceName = st; A.F.set(AN.FACES[st]); A.blink = 0; AN.apply(A, r); const v = rest(); if (!seen.has(v)) okAll++; seen.add(v); }
    check('anim faces: every state changes brows / lids / pupils / jaw / mouth corners (states)', okAll, AN.FACE_IDS.length - 1, AN.FACE_IDS.length - 1);
    A.F.set(AN.FACES.angry); AN.apply(A, r); check('anim faces: angry frowns (mouth corners turned down) and crosses the brows', F.corners[0].rotation.z > F.corners[0].userData.rest.rz + 0.1 && Math.abs(F.brows[1].rotation.x) > Math.abs(F.brows[1].userData.rest.rx) ? 1 : 0, 1, 1);
    // round 52: the jaw opens (scared and happy wide, smug shut), the corners turn up for a smile, the lids are caps that turn down over the eye and shut in a blink
    { const jz = st => { A.F.set(AN.FACES[st]); A.P[19] = 0; A.blink = 0; AN.apply(A, r); return F.jaw.rotation.z; }, open = F.jaw.userData.open, n0 = jz('neutral'), sc = jz('scared'), hp = jz('happy'), sm2 = jz('smug');
      check('anim jaw: opens wide when scared (share of fully open)', (F.jaw.userData.rest.rz - sc) / open, 0.7, 1.15); check('anim jaw: happy opens it, smug shuts it', hp < n0 - 0.1 && sm2 > n0 - 1e-6 ? 1 : 0, 1, 1);
      A.F.set(AN.FACES.happy); AN.apply(A, r); const up = F.corners[0].rotation.z; A.F.set(AN.FACES.sad); AN.apply(A, r); check('anim mouth corners: up for a smile, down for a frown (rad apart)', F.corners[0].rotation.z - up, 0.5, 1.4);
      A.F.set(AN.FACES.scared); A.blink = 0; AN.apply(A, r); const wide = F.lids[0].rotation.z; A.F.set(AN.FACES.effort); AN.apply(A, r); const half = F.lids[0].rotation.z; A.blink = 0.1; AN.apply(A, r); const shut = F.lids[0].rotation.z; A.blink = 0;
      check('anim lids: wide open (cap tipped back), half shut, shut in a blink (rad)', wide > 0.8 && half < 0.3 && half > -0.3 && shut < -1.5 ? 1 : 0, 1, 1);
      const { A: Bw, r: rw } = fresh('bulwark'); let jawMax = 0, openMax = 0; AN.celebrate(Bw); run(Bw, k, 0.8, ctx(), () => { AN.apply(Bw, rw); jawMax = Math.max(jawMax, Bw.P[19]); const J = rw.userData.face.jaw; openMax = Math.max(openMax, (J.userData.rest.rz - J.rotation.z) / J.userData.open); });
      check('anim roar: Bulwark\'s signature move opens the jaw fully (pose channel, share of fully open)', Math.min(jawMax, openMax), 0.85, 1.16); }
    let err = null; try { const { A: B, r: rb } = fresh('noggin'); rb.userData.face.mouth = null; rb.userData.face.jaw = null; rb.userData.face.corners = []; rb.userData.face.lids = []; rb.userData.rig.hips = null; run(B, k, 0.2); B.faceName = 'happy'; AN.apply(B, rb);
      const g = new THREE.Group(); g.userData = { id: 'x', kart: new THREE.Group(), wheels: [] }; const C = AN.create(g); run(C, k, 0.3); AN.apply(C, g); for (const st of AN.FACE_IDS) { C.F.set(AN.FACES[st]); AN.apply(C, g); } } catch (e) { err = e.message; }
    check('anim faces: racers missing face parts (no jaw / corners / lids / hips / no face at all) apply without errors', err ? 0 : 1, 1, 1); if (err) R.push('  error: ' + err);
    check('anim faces: all 8 dinosaurs provide brows, lids, pupils, a jaw and mouth corners', RA.RACER_IDS.filter(id => { const f = RA.buildRacer(id, THREE).userData.face; return f.brows.length === 2 && f.pupils.length === 2 && f.lids.length === 2 && f.jaw && f.corners.length === 2; }).length, 8, 8); }
  // ---- race reactions (rationed: one every 3 s per racer): dread, glare, grin; dangles
  { const { A } = fresh(), k = kartState(); run(A, k, 4); run(A, k, 0.3, ctx({ threat: 1, threatSide: -1 })); const dread = A.kind === 3 && A.faceName === 'scared' && A.P[4] > 60 * D;
    run(A, k, 0.2, ctx({ threat: 2 })); const g1 = AN.react(A, 'glare', 1); run(A, k, 3.2); const g2 = AN.react(A, 'glare', 1); AN.step(A, k, dt, ctx()); run(A, k, 0.3); const glare = A.kind === 7 && A.faceName === 'angry' && A.P[4] < -30 * D;
    const g3 = AN.react(A, 'grin', -1); run(A, k, 3.1); AN.react(A, 'grin', -1); run(A, k, 0.3); const grin = A.faceName === 'happy' && A.P[4] > 10 * D;
    check('anim dread: an incoming Homing Glove: looks back, scared face, cowers', dread ? 1 : 0, 1, 1); check('anim reactions: rationed to one every 3 s (a glare right after dread is refused)', !g1 && g2 && !g3 ? 1 : 0, 1, 1);
    check('anim glare: looks at the racer who passed, angry face', glare ? 1 : 0, 1, 1); check('anim grin: happy face after passing someone', grin ? 1 : 0, 1, 1);
    const B = fresh().A; run(B, kartState({ boostT: 1 }), 0.4); check('anim smug face during a boost', B.faceName === 'smug' ? 1 : 0, 1, 1);
    const { A: C, r: rc } = fresh('talon'), kc = kartState(), swing = () => { let m = 0; for (let i = 0; i < C.dangles.length; i++) m = Math.max(m, Math.abs(C.dst[i * 4])); return m; };
    run(C, kc, 0.3); kc.omega = 1.2; let mx = 0, tailYaw = 0; const T0 = rc.userData.dangles.find(q => q.ax === 'y'); run(C, kc, 0.6, ctx(), () => { AN.apply(C, rc); mx = Math.max(mx, swing()); tailYaw = Math.max(tailYaw, Math.abs(T0.obj.rotation.y - T0.obj.userData.rest.ry)); }); kc.omega = 0; let last = 0; run(C, kc, 1.5, ctx(), () => { last = swing(); });
    check('anim dangles: feathers and tail lag in a turn (rad) and settle after', mx, 0.1, 0.5); check('anim dangles: settled (rad)', last, 0, 0.02); check('anim dangles: the tail swings sideways about its own up axis (rad)', tailYaw, 0.03, 0.4);
    // round 52: every dinosaur has a tail (springy segments in the hips), and the hips undo the torso's twist so the tail stays in its seat slot
    let tails = 0, hipsOK = 0; for (const id of RA.RACER_IDS) { const { A: D2, r: rd } = fresh(id), U = rd.userData, kd = kartState(); if (U.dangles.filter(q => q.ax === 'y').length >= 3 && U.rig.hips) tails++;
      run(D2, kd, 0.3); D2.trickN = 1; kd.jump = true; kd.trick = true; run(D2, kd, 0.4); AN.apply(D2, rd); const tw = U.driver.rotation.y, h = U.rig.hips; if (Math.abs(tw) > 2.4 && Math.abs(h.rotation.y + tw) < 1e-9 && Math.abs(h.rotation.z + U.driver.rotation.z) < 1e-9 && h.rotation.order === 'ZXY') hipsOK++; }
    check('anim tails: all 8 have a three-segment springy tail on the hips', tails, 8, 8); check('anim tails: the hips cancel the torso twist in the camera-facing trick (heroes)', hipsOK, 8, 8); }
  // ---- caps under a 60 s fuzz of random kart states and events
  { const { A } = fresh('ridge'); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const k = kartState(); let maxW = 0;
    for (let f = 0; f < 3600; f++) { if (f % 20 === 0) { k.mode = rnd() < 0.4 ? 'drift' : 'grip'; k.driftDir = rnd() < 0.5 ? -1 : 1; k.steer = rnd() * 2 - 1; k.speed = rnd() * 45; k.jump = rnd() < 0.15; k.vy = (rnd() - 0.5) * 30; k.y = rnd() * 3; k.boostT = rnd() < 0.3 ? 1 : 0; k.spinT = rnd() < 0.05 ? 1.5 : Math.max(0, k.spinT - 0.33); k.omega = (rnd() - 0.5) * 3; }
      if (f % 37 === 0) AN.event(A, ['hop', 'land', 'jumpLand', 'bonk', 'scrape', 'bump', 'dash'][Math.floor(rnd() * 7)], k); AN.step(A, k, dt, ctx({ phase: f < 300 ? 'count' : 'race', rev: f < 300 && rnd() < 0.5 })); maxW = Math.max(maxW, A.K.wheelie); }
    check('anim caps: squash and stretch <= 22 %', A.peak.sq, 0, 0.2201); check('anim caps: body roll <= 14 deg', A.peak.roll / D, 0, 14.001); check('anim caps: ground pitch and wheelie <= 8 deg', Math.max(A.peak.pitch, maxW) / D, 0, 8.001);
    check('anim caps: air pitch <= 15 deg', A.peak.air / D, 0, 15.001); check('anim caps: driver lean while driving <= 15 deg (+ hit wobble)', A.peak.torso / D, 0, 25.001); }
  // ---- custom models: kart-level motion still runs, driver parts only where they exist (head bone via applyHead), no errors
  { let err = null, heads = 0, moved = 0; try { const g = new THREE.Group(); g.userData = { id: 'custom', kart: new THREE.Group(), wheels: [], applyHead: (y, r) => { if (isFinite(y) && isFinite(r)) heads++; } };
      const A = AN.create(g), k = kartState({ mode: 'drift', driftDir: -1, steer: -1 }); AN.event(A, 'hop', k); run(A, k, 0.8, ctx(), () => { AN.apply(A, g); if (Math.abs(A.K.roll) > 5 * D) moved++; });
      const { A: B, r } = fresh('tex'); r.userData.customModel = new THREE.Group(); r.userData.customInfo = { part: 'whole' }; const t0 = r.userData.driver.rotation.x; run(B, k, 0.5, ctx(), () => AN.apply(B, r)); if (r.userData.driver.rotation.x !== t0) moved = -999;
      const { A: C, r: rd } = fresh('clutch'); rd.userData.customInfo = { part: 'driver' }; rd.userData.customModel = new THREE.Group(); run(C, k, 0.5, ctx(), () => AN.apply(C, rd)); } catch (e) { err = e.message; }
    check('anim custom GLB stub: no errors, kart motion applies, head bone turns, a whole-kart model leaves the hidden driver alone', !err && heads > 40 && moved > 20 ? 1 : 0, 1, 1); if (err) R.push('  error: ' + err); }
  // ---- rivals: the skinned driver (vertices follow their nearest group) matches the unmerged racer in any pose
  { const W = o => { const ch = []; for (let q = o; q; q = q.parent) ch.unshift(q); let M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; for (const q of ch) M = mul(M, composeM(q.position, q.rotation, q.scale)); return M; };
    const inv = m => { // affine inverse (row-major)
      const a = m, r = [a[0], a[1], a[2], a[4], a[5], a[6], a[8], a[9], a[10]], det = r[0] * (r[4] * r[8] - r[5] * r[7]) - r[1] * (r[3] * r[8] - r[5] * r[6]) + r[2] * (r[3] * r[7] - r[4] * r[6]);
      const i = [(r[4] * r[8] - r[5] * r[7]) / det, -(r[1] * r[8] - r[2] * r[7]) / det, (r[1] * r[5] - r[2] * r[4]) / det, -(r[3] * r[8] - r[5] * r[6]) / det, (r[0] * r[8] - r[2] * r[6]) / det, -(r[0] * r[5] - r[2] * r[3]) / det, (r[3] * r[7] - r[4] * r[6]) / det, -(r[0] * r[7] - r[1] * r[6]) / det, (r[0] * r[4] - r[1] * r[3]) / det];
      return [i[0], i[1], i[2], -(i[0] * a[3] + i[1] * a[7] + i[2] * a[11]), i[3], i[4], i[5], -(i[3] * a[3] + i[4] * a[7] + i[5] * a[11]), i[6], i[7], i[8], -(i[6] * a[3] + i[7] * a[7] + i[8] * a[11]), 0, 0, 0, 1]; };
    const colMajor = m => [m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], m[3], m[7], m[11], m[15]];
    const TS = Object.assign({}, THREE, { SkinnedMesh: class extends THREE.Mesh { bind(sk) { this.skeleton = sk; } }, Skeleton: class { constructor(b) { this.bones = b; } } });
    let worst = 0, bonesMax = 0, verts = 0;
    for (const id of RA.RACER_IDS) { const ref = RA.buildRacer(id, THREE), sk = RA.buildRacer(id, THREE), d = sk.userData.driver, bindW = new Map();
      const out = RA.skinDriver(sk, TS, { lit: new THREE.MeshLambertMaterial({ vertexColors: true }), flat: new THREE.MeshBasicMaterial({ vertexColors: true }) }, (o, base) => colMajor(mul(inv(W(base)), W(o))));
      d.traverse(o => { if (!o.geometry) bindW.set(o, W(o)); });
      bonesMax = Math.max(bonesMax, sk.userData.skin.bones); const DB = W(d);
      const A1 = AN.create(ref), A2 = AN.create(sk), k = kartState({ mode: 'drift', driftDir: 1, steer: 1 }); A1.trickPick = A2.trickPick = 1; k.jump = true; k.trick = true; run(A1, k, 0.4); run(A2, k, 0.4); AN.apply(A1, ref); AN.apply(A2, sk);
      const refV = { lit: [], flat: [] }; ref.userData.driver.traverse(o => { if (!o.geometry) return; const M = W(o), P = o.geometry.toNonIndexed().attributes.position.array, b = o.material.unlit ? 'flat' : 'lit';
        for (let v = 0; v < P.length; v += 3) refV[b].push(M[0] * P[v] + M[1] * P[v + 1] + M[2] * P[v + 2] + M[3], M[4] * P[v] + M[5] * P[v + 1] + M[6] * P[v + 2] + M[7], M[8] * P[v] + M[9] * P[v + 1] + M[10] * P[v + 2] + M[11]); });
      const bones = sk.userData.skin.skeleton.bones;
      for (const m of out) { const kind = m.material.unlit ? 'flat' : 'lit', P = m.geometry.attributes.position.array, SI = m.geometry.attributes.skinIndex.array, rv = refV[kind];
        for (let v = 0; v < P.length / 3; v++) { const b = bones[SI[v * 4]], M = mul(mul(W(b), inv(bindW.get(b))), DB), x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
          const wx = M[0] * x + M[1] * y + M[2] * z + M[3], wy = M[4] * x + M[5] * y + M[6] * z + M[7], wz = M[8] * x + M[9] * y + M[10] * z + M[11];
          worst = Math.max(worst, Math.hypot(wx - rv[v * 3], wy - rv[v * 3 + 1], wz - rv[v * 3 + 2])); verts++; } } }
    check('anim rivals: skinned driver matches the unmerged racer in a trick pose (worst vertex error, m)', worst, 0, 1e-4); check('anim rivals: bones per driver (<= 48)', bonesMax, 10, 48);
    R.push(`info: anim skin check over ${verts} vertices, ${bonesMax} bones at most`); }
};
