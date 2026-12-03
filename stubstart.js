// start, rev, rocket-start grades, music on GO, the fight bell and the course name (round 48), final-lap restart and callout priority, run against a recording Web Audio stub
const vm = require('vm'), fs = require('fs');
function deep(name) { const f = function () {}; return new Proxy(f, { get(t, p) { if (p === Symbol.toPrimitive) return () => 1; if (p === 'toString') return () => name; if (p === 'then') return undefined; if (p === 'length') return 4; if (!(p in t)) t[p] = deep(name + '.' + String(p)); return t[p]; }, set(t, p, v) { t[p] = v; return true; }, apply() { return deep(name + '()'); }, construct() { return deep('new ' + name); } }); }
const html = fs.readFileSync('dist/index.html', 'utf8'); const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
let G = null;
function run(touchHoldFrom, opts = {}) {
  const bumpFrom = r => { const k = G.kart, q = r.k, c = Math.cos(k.travel), s = Math.sin(k.travel); Object.assign(q, { x: k.x - c, z: k.z - s, y: k.y, heading: k.travel, travel: k.travel, idx: k.idx, prevS: k.prevS, speed: k.speed + 14, respawnT: 0, jump: false, air: 0 }); };
  let now = 0; const starts = []; const timers = [];
  class Param { constructor(v) { this.value = v || 0; } setTargetAtTime(v) { this.value = v; } setValueAtTime(v) { this.value = v; } exponentialRampToValueAtTime(v) { this.value = v; } linearRampToValueAtTime(v) { this.value = v; } cancelScheduledValues() {} }
  const node = () => ({ connect() {}, disconnect() {}, gain: new Param(1), frequency: new Param(440), Q: new Param(1), detune: new Param(0), delayTime: new Param(0), playbackRate: new Param(1), start(t) { this.t0 = t; starts.push(this); }, stop(t) { this.stopped = t; } });
  class AC { constructor() { this.state = 'running'; this.sampleRate = 44100; this.destination = node(); } get currentTime() { return now; } resume() {}
    createGain() { return node(); } createOscillator() { return node(); } createBiquadFilter() { return node(); } createDelay() { return node(); } createBufferSource() { return node(); }
    createBuffer(ch, len) { const d = new Float32Array(len); return { length: len, getChannelData: () => d }; } }
  const els = {}; const elem = id => els[id] || (els[id] = { id, style: {}, textContent: '', firstChild: { style: {}, nodeValue: '' }, classList: { add() {}, remove() {}, toggle() {} }, addEventListener(ev, f) { (this._l = this._l || {})[ev] = f; }, setPointerCapture() {}, getContext: () => deep('2d'), getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), appendChild() {}, querySelector: () => deep('q') });
  const document = new Proxy({ getElementById: elem, createElement: () => elem('c' + Math.random()), body: elem('body'), addEventListener() {}, querySelector: () => elem('q'), querySelectorAll: () => [] }, { get(t, p) { return p in t ? t[p] : deep('doc.' + String(p)); } });
  let rafs = [];
  const winL = {}, pads = []; const ctx = { THREE: deep('THREE'), console, Math, JSON, Object, Array, Float32Array, Symbol, Number, String, Promise, setTimeout: (f, ms) => { timers.push(f); return 0; }, performance: { now: () => now * 1000 }, location: { hash: opts.hash || '' }, innerWidth: 900, innerHeight: 500, devicePixelRatio: 2, navigator: { getGamepads: () => pads }, addEventListener(ev, f) { (winL[ev] = winL[ev] || []).push(f); }, requestAnimationFrame: f => rafs.push(f), document, window: {} };
  const store = {}; if (opts.saved) { store['turboloop.racer'] = opts.saved; ctx.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }; } // round 52: a pick saved under an old animal id
  ctx.AudioContext = AC; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  for (const s of scripts) vm.runInContext(s, ctx);
  G = ctx.__game; G.audioInit(); for (let i = 0; i < 40 && timers.length; i++) timers.shift()(); // render the music (one bar per timer)
  const AU = G.AU, R = { musicReady: !!AU.music, dbg: G.el('dbg').style.display || '', savedPlayer: G.playerId, savedNow: store['turboloop.racer'] || null, savedRivals: G.rivals.map(r => r.id).join() };
  if (opts.pick) { G.select.show('title'); R.selOpen = G.select.state.open; G.select.pick(G.select.state.list.indexOf(opts.pick)); R.goLabel = G.el('selGo').textContent; G.el('selGo').onclick(); } // the racer select, as a tap on the card and on RACE!
  else G.startRace(); const st = G.state; R.phaseAfterStart = st.phase; let goTick = null, hopAfterGo = false, revHz = 0, startsAtGo = 0, gainCount = 1, t = 0;
  for (let i = 0; i < (opts.ticks || 400); i++) { const f = rafs.shift(); if (!f) break;
    if (st.phase === 'count' && touchHoldFrom != null) G.touchState.drift = st.count <= touchHoldFrom;
    const before = starts.length; t += 16.7; now = t / 1000; f(t);
    if (st.phase === 'count' && R.courseInCount == null && i > 2) R.courseInCount = G.el('course').style.opacity;
    if (goTick != null && i === goTick + 200) R.courseLater = G.el('course').style.opacity;
    if (st.phase === 'count' && G.anim) { const P = G.anim.player, rv = G.rivals.map(r => r.anim); R.cRoll = R.cRoll || [9, -9]; R.cRoll[0] = Math.min(R.cRoll[0], P.K.roll); R.cRoll[1] = Math.max(R.cRoll[1], P.K.roll); R.cPuff = P.puff; R.cRivalPuffs = rv.reduce((a, A) => a + A.puff, 0); R.cRivalRock = Math.max(R.cRivalRock || 0, ...rv.map(A => Math.abs(A.K.roll))); R.cFace = P.faceName; }
    if (goTick != null && i === goTick + 12 && G.anim) R.wheelieAfterGo = G.anim.player.K.wheelie;
    if (st.phase === 'count') { if (AU.music) gainCount = Math.min(gainCount, 1) && AU.music.g.gain.value; if (st.gasDown) revHz = Math.max(revHz, AU.eng.o1.frequency.value); }
    if (st.phase === 'race' && goTick == null) { goTick = i; startsAtGo = AU.music ? AU.music.srcs.filter(x => starts.indexOf(x) >= before).length : 0; R.boostAtGo = G.kart.boostT; R.stall = G.kart.stall || 0; R.callAtGo = G.callTxt; R.bellAtGo = starts.slice(before).filter(x => AU.bellBuf && x.buffer === AU.bellBuf).map(x => +(x.t0 - now).toFixed(2)); R.courseAtGo = G.el('course').style.opacity; }
    if (goTick != null && i - goTick < 30 && G.kart.air > 0) hopAfterGo = true;
    if (goTick != null && i === goTick + 30) R.callAfterGo = G.callTxt; // the grade follows GO! by 0.35 s
    if (opts.release && goTick != null && i === goTick + 2) G.touchState.drift = false;
    if (opts.lines && i === 40) { bumpFrom(G.rivals[3]); R.countPhase = st.phase; } // a rival rams the player during the countdown: no line
    if (opts.lines && i === 42) R.lineInCount = { shown: G.lines.shown, pend: !!G.lines.pend, call: G.callTxt };
  }
  if (AU.bellBuf) { const d = AU.bellBuf.getChannelData(0); let pk = 0; for (let j = 0; j < d.length; j++) pk = Math.max(pk, Math.abs(d[j])); R.bellLen = AU.bellBuf.length; R.bellPeak = +pk.toFixed(4); }
  Object.assign(R, { revHz: Math.round(revHz), musicGainInCount: gainCount, stemSourcesStartedOnGo: startsAtGo, hopAfterGo, rate: AU.music && AU.music.rate });
  if (opts.finalLap) { // put the kart a few metres before the line on lap 2 and let it cross
    const k = G.kart, tr = G.track, L = tr.L, i0 = Math.round((L - 12) / tr.step) % tr.N, p = tr.S[i0];
    Object.assign(k, { x: p.x, z: p.z, heading: p.a, travel: p.a, speed: 50, idx: i0, prevS: p.s, lap: 1, halfway: true, mode: 'grip' });
    for (let i = 0; i < 20; i++) { const f = rafs.shift(); t += 16.7; now = t / 1000; f(t); if (G.kart.lap === 2) break; }
    R.lapNow = G.kart.lap; R.callFinal = G.callTxt; G.call('MINI-TURBO!', '#fff', 0.9); R.callAfterLowPri = G.callTxt; R.duck = +(AU.duckT || 0).toFixed(2); R.engDuck = +(AU.engDuckT || 0).toFixed(2);
    for (let i = 0; i < 90; i++) { const f = rafs.shift(); t += 16.7; now = t / 1000; f(t); } R.rateAfterSting = AU.music.rate; R.stemRates = AU.music.srcs.map(s => s.playbackRate.value);
  }
  if (opts.items) { const step = n => { for (let i = 0; i < n; i++) { const f = rafs.shift(); t += 16.7; now = t / 1000; f(t); } }, IS = G.items, B = G.el('bItem'), ev = { preventDefault() {}, pointerId: 7 };
    R.it = { phase: st.phase, slotsShown: G.el('islots').style.display, boxes: IS.boxes.length };
    // tap ITEM with a Lava Nitro: it fires (boost x1.25, the callout at the top in the racer's colour)
    (IS.ks[0].slots = [null, null], IS.ks[0].held = false, G.ITEMS.give(IS, 0, 'nitro')); const u0 = IS.ks[0].uses; step(2); R.it.btnReady = G.IFX.btnShown; B._l.pointerdown(ev); step(1); B._l.pointerup(ev); step(1);
    R.it.nitro = { uses: IS.ks[0].uses - u0, mul: G.kart.boostMul, boost: +G.kart.boostT.toFixed(2), call: G.callTxt, col: G.el('call').style.color, slot: !!IS.ks[0].slots[0], lava: +G.IFX.lava[0].toFixed(2), name: G.ITEMS.INFO.nitro.name }; R.it.types = Object.keys(G.IM).length;
    // hold ITEM with a Tar Pit: a tar barrel trails behind (a shield) until released, then the pit drops behind the kart
    step(80); (IS.ks[0].slots = [null, null], IS.ks[0].held = false, G.ITEMS.give(IS, 0, 'donut')); step(1); B._l.pointerdown(ev); step(20); R.it.held = IS.ks[0].held; R.it.trapsWhileHeld = IS.traps.length; R.it.barrels = G.IM.barrel.count; R.it.heldAll = IS.ks.filter(q => q.held && q.slots[0] && q.slots[0].id === 'donut').length; R.it.pitsDrawn = G.IM.donut.count; R.it.pitsOnRoad = Math.min(18, IS.traps.length); /* rivals may hold or have dropped their own */ B._l.pointerup(ev); step(2);
    const D = IS.traps[IS.traps.length - 1], k = G.kart; R.it.dropped = D ? +(((D.x - k.x) * Math.cos(k.heading) + (D.z - k.z) * Math.sin(k.heading))).toFixed(2) : null; R.it.donutCall = G.callTxt;
    // gamepad L fires the item (and no longer drifts); keyboard X fires too
    step(70); (IS.ks[0].slots = [null, null], IS.ks[0].held = false, G.ITEMS.give(IS, 0, 'glove')); const u1 = IS.ks[0].uses; step(1); const gp = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) }; pads.push(gp); gp.buttons[4].pressed = true; step(1); R.it.padDrift = G.kart.mode === 'drift'; gp.buttons[4].pressed = false; step(1); pads.length = 0;
    R.it.padGlove = IS.ks[0].uses - u1; /* the player's own uses only: CPU rivals use items too */ step(70); (IS.ks[0].slots = [null, null], IS.ks[0].held = false, G.ITEMS.give(IS, 0, 'tumble')); const u2 = IS.ks[0].uses; step(1); for (const f of winL.keydown || []) f({ code: 'KeyX', key: 'x', repeat: false, preventDefault() {} }); step(1); for (const f of winL.keyup || []) f({ code: 'KeyX', key: 'x' }); step(2); R.it.keyTumble = IS.ks[0].uses - u2;
    R.it.drawCalls = G.itemDrawCalls(); }
  if (opts.demoItems) { const step = n => { for (let i = 0; i < n; i++) { const f = rafs.shift(); t += 16.7; now = t / 1000; f(t); } }; let err = null; try { step(opts.demoItems); } catch (e) { err = e.message; }
    const IS = G.items; R.demo = { err, tricks: G.rivals.reduce((a, r) => a + r.anim.trickN, 0), rivalHits: G.rivals.reduce((a, r) => a + (r.anim.hitT < 99 ? 1 : 0), 0), laps: G.kart.lapTimes.length, picks: Object.values(IS.stats.picks).reduce((a, b) => a + b, 0), uses: Object.values(IS.stats.uses).reduce((a, b) => a + b, 0), hits: IS.stats.hits, eng: !!AU.eng }; }
  if (opts.lines) { const rv = G.rivals, step = n => { for (let i = 0; i < n; i++) { const f = rafs.shift(); t += 16.7; now = t / 1000; f(t); } };
    R.player = G.playerId; R.racerId = G.racer.userData.id; R.racerName = G.racer.userData.name; R.rivalIds = rv.map(r => r.id); R.rivalClasses = rv.map(r => r.model.userData.cls);
    // earlier lines (rivals passing the stationary player) are fine; each check starts from a clear slot
    R.raceT = +G.kart.t.toFixed(2); step(110); G.lines.gap = 0; G.lines.pend = null; const s0 = G.lines.shown;
    bumpFrom(rv[0]); step(1); R.line1 = { txt: G.callTxt, cls: G.el('call').className, col: G.el('call').style.color, shown: G.lines.shown - s0, gap: +G.lines.gap.toFixed(2), who: rv[0].name };
    bumpFrom(rv[1]); step(6); R.line2 = { txt: G.callTxt, shown: G.lines.shown - s0 };                               // inside the 7 s gap: nothing new
    G.call('MINI-TURBO!', '#fff', 0.9); R.overLine = G.callTxt;                                                         // any other callout replaces a line
    // a line wanted while a long callout is up waits behind it and is dropped after its hold (bump: 1 s); rivals passing the stationary
    // player can raise other (higher-priority) wants meanwhile, so the want is made directly and checked before any frame runs
    step(70); G.lines.gap = 0; G.lines.pend = null; const s1 = G.lines.shown; G.call('LAP 2', '#fff', 3, 2); G.lineWant(rv[2].id, 'bump');
    const isBump = () => !!(G.lines.pend && G.lines.pend.why === 'bump' && G.lines.pend.id === rv[2].id); R.pendBump = isBump();
    step(6); R.lineVsLap = G.callTxt; step(64); R.lineAfterLap = G.callTxt; R.pendBumpLate = isBump(); R.shownDuringLap = G.lines.shown - s1; }
  if (opts.rivals) { const rv = G.rivals, tr = G.track; R.rivalN = rv.length; R.rivalNames = rv.map(r => r.name); R.playerName = G.racer.userData.name; R.rivalIdsDefault = rv.map(r => r.id); R.rivalMoved = rv.map(r => +(r.k.lap * tr.L + tr.S[r.k.idx].s).toFixed(0));
    R.rankTxt = G.el('rank').textContent; R.rankShown = G.el('rank').style.display; R.place = G.racePlace();
    const k = G.kart, L = tr.L, i0 = Math.round((L - 10) / tr.step) % tr.N, p = tr.S[i0]; Object.assign(k, { x: p.x, z: p.z, heading: p.a, travel: p.a, speed: 50, idx: i0, prevS: p.s, lap: 2, halfway: true, mode: 'grip', lapTimes: [44, 45] });
    for (let i = 0; i < 30 && st.phase !== 'results'; i++) { const f = rafs.shift(); t += 16.7; now = t / 1000; f(t); }
    R.phase = st.phase; R.resTitle = G.el('resTitle').textContent; R.resRows = (G.el('resTable').innerHTML.match(/<tr/g) || []).length; R.playerName = G.racer.userData.name; R.resHasAll = [...R.rivalNames, R.playerName].every(n => G.el('resTable').innerHTML.includes(n));
    for (let i = 0; i < 20; i++) { const f = rafs.shift(); t += 16.7; now = t / 1000; f(t); } R.resBefore = { shown: G.resShown, rank: G.el('rank').style.display }; G.call('TEST CALL', '#fff', 5, 1); R.callBeforePanel = G.callTxt;
    while (timers.length) timers.shift()(); // the page's own 0.9 s timer: the panel comes up
    for (let i = 0; i < 50; i++) { const f = rafs.shift(); t += 16.7; now = t / 1000; f(t); } R.placeCall = G.callTxt; R.resShown = G.resShown; R.resPanel = G.el('results').style.display; R.resCallOpacity = G.el('call').style.opacity; G.call('BLOCKED!', '#fff', 1, 1); R.callDuringResults = G.callTxt;
    R.resKind = G.anim.RACER_ANIM.KINDS[G.anim.player.kind]; R.resCam = +G.anim.RC.k.toFixed(2); R.resPlace = G.state.place; R.resSpeedMin = 0;
    for (let i = 0; i < 240; i++) { const f = rafs.shift(); t += 16.7; now = t / 1000; f(t); R.resSpeedMin = Math.min(R.resSpeedMin, G.kart.speed); } R.resKindLater = G.anim.RACER_ANIM.KINDS[G.anim.player.kind]; R.resSpeed = +G.kart.speed.toFixed(2);
    G.select.show('results'); R.resInSelect = G.resShown; G.select.back(); R.resBackFromSelect = G.resShown; G.el('again').onclick(); R.resAfterAgain = { shown: G.resShown, panel: G.el('results').style.display, phase: st.phase }; G.call('GO TEST', '#fff', 1, 1); R.callAfterAgain = G.callTxt; }
  if (opts.anim) { const step = n => { for (let i = 0; i < n; i++) { const f = rafs.shift(); t += 16.7; now = t / 1000; f(t); } }, An = G.anim, PA = () => An.player, rv = G.rivals, tr = G.track, IS = G.items;
    const place = (q, ahead) => { const k = G.kart, c = Math.cos(k.travel), sn = Math.sin(k.travel), i0 = (k.idx + Math.round(ahead / tr.step) + tr.N) % tr.N, p = tr.S[i0]; Object.assign(q, { x: k.x + c * ahead, z: k.z + sn * ahead, y: k.y, heading: k.travel, travel: k.travel, idx: i0, prevS: p.s, lap: k.lap, speed: 0, respawnT: 0, jump: false, air: 0, spinT: 0 }); };
    step(400); R.an = { phase: st.phase, raceT: +G.kart.t.toFixed(1) };
    // rivals animate: their clocks, kart motion and driver poses move every frame
    R.an.rivalT = rv.map(r => +r.anim.t.toFixed(1)); R.an.rivalMoving = rv.filter(r => Math.abs(r.anim.K.roll) + Math.abs(r.anim.K.pitch) + Math.abs(r.anim.P[0]) + Math.abs(r.anim.P[4]) > 1e-4).length;
    // a rival passes the player within a few metres: the player glares at it, the rival grins
    const q = rv[6]; { const k = G.kart, i0 = (k.idx + Math.round(60 / tr.step)) % tr.N, p = tr.S[i0]; Object.assign(k, { x: p.x, z: p.z, heading: p.a, travel: p.a, idx: i0, prevS: p.s, speed: 0 }); } step(2); place(q.k, -4); step(2); PA().lastReact = -99; q.anim.lastReact = -99; q.anim.lastCel = -99; place(q.k, 4); step(2); // (staging the rival behind counted as a pass; the clocks are reset after it)
    R.an.pass = { player: PA().lastReactKind, playerFace: PA().faceName, rival: q.anim.lastReactKind, rivalFace: q.anim.faceName, rivalCel: q.anim.celebrations };
    // a Ptero-Punch fired at the player from 40 m back: the warning at the top, dread (look back, scared), then the bop (flail, dizzy stars); the thrower celebrates
    step(200); PA().lastReact = -99; const r0 = rv[0]; IS.proj.length = 0; IS.traps.length = 0; IS.ks[0].inv = 0; IS.ks[0].held = false; IS.ks[0].slots = [null, null]; r0.k.spinT = 0; r0.anim.hitT = 9; r0.anim.lastCel = -99; const c0 = r0.anim.celebrations, k = G.kart; // only this glove in play
    IS.proj.push({ kind: 'glove', uid: 9999, owner: 1, target: 0, prog: IS.prog[0] - 40, lat: k.lat, x: k.x - Math.cos(k.heading) * 40, y: k.y + 1, z: k.z - Math.sin(k.heading) * 40, t: 0, a: k.heading });
    step(2); R.an.dread = { kind: An.RACER_ANIM.KINDS[PA().kind], last: PA().lastReactKind, face: PA().faceName, threat: An.AN.threat[0], warn: G.callTxt, pteros: G.IM.glove.count, wings: G.IM.wing.count, flying: IS.proj.filter(q => q.kind === 'glove').length };
    let hit = false, stars = 0, dizzy = 0; for (let i = 0; i < 150; i++) { step(1); if (PA().kind === 1) hit = true; stars = Math.max(stars, An.stars); if (PA().faceName === 'dizzy') dizzy++; }
    R.an.hit = { hit, stars, dizzy, thrower: r0.anim.celebrations - c0, spun: IS.ks[0].hits }; }
  if (opts.zones) { R.mix = {}; for (const s0 of opts.zones) { const k = G.kart, tr = G.track, i0 = Math.round(s0 / tr.step) % tr.N, p = tr.S[i0];
    Object.assign(k, { x: p.x, z: p.z, heading: p.a, travel: p.a, speed: 40, idx: i0, prevS: p.s, mode: 'grip' }); const f = rafs.shift(); t += 16.7; now = t / 1000; f(t);
    R.mix[s0] = { z: G.WORLD.zoneOf ? G.WORLD.zoneOf(G.track.S[G.kart.idx].s) : '?', g: AU.music.sg.map(x => +x.gain.value.toFixed(2)), lp: AU.music.filt.frequency.value, send: AU.music.send.gain.value }; } }
  return R;
}
// round 46: the cave moved to s 2036-2223 (longer middle third), so the cave probe is at s 2090 (was 1950)
const res = { items: run(null, { items: true, ticks: 400 }), demo: run(null, { hash: '#demo', demoItems: 2700, ticks: 1 }), rocket: run(1.4, { release: true }), early: run(2.6), good: run(1.9), none: run(null, { finalLap: true }), zones: run(null, { zones: [700, 1000, 2090] }), rivals: run(null, { rivals: true, ticks: 600 }), anim: run(null, { anim: true, ticks: 1 }), nova: run(null, { pick: 'clutch', lines: true, ticks: 400 }), dbg: run(null, { hash: '#debug', ticks: 1 }), saved: run(null, { saved: 'nova', ticks: 1 }), savedBad: run(null, { saved: 'zebra', ticks: 1 }) };
const NV = res.nova, L1 = NV.line1 || {}; const AU_BELL_OK = r => r.bellLen > 44100 && r.bellPeak > 0.85 && r.bellPeak <= 0.9001;
const checks = [
  ['music rendered as 4 stems', res.none.musicReady === true],
  ['music silent during the countdown', res.none.musicGainInCount === 0],
  ['all 4 stems restart on the GO tick', res.none.stemSourcesStartedOnGo === 4],
  ['phone: DRIFT held from 1.4 s revs the engine (>= 160 Hz)', res.rocket.revHz >= 160],
  ['phone: DRIFT held from 1.4 s gives the rocket start (boost >= 1.1 s)', res.rocket.boostAtGo >= 1.1 && res.rocket.callAtGo === 'GO!' && res.rocket.callAfterGo === 'ROCKET START!'],
  ['DRIFT held through GO does not hop', res.rocket.hopAfterGo === false],
  ['held from 2.6 s: too early, stall', res.early.stall > 0 && res.early.callAtGo === 'GO!' && res.early.callAfterGo === 'TOO EARLY!'],
  ['held from 1.9 s (just on the 2): good start, 0.5 s boost', Math.abs(res.good.boostAtGo - 0.5) < 0.02 && res.good.callAtGo === 'GO!' && res.good.callAfterGo === 'GOOD START'],
  ['no gas: normal start', res.none.boostAtGo === 0 && !res.none.stall],
  ['final lap: FINAL LAP! shown and music ducked for the sting', res.none.lapNow === 2 && res.none.callFinal === 'FINAL LAP!' && res.none.duck > 0],
  ['engine dips under the final-lap sting', res.none.engDuck > 0],
  ['a mini-turbo call cannot overwrite FINAL LAP!', res.none.callAfterLowPri === 'FINAL LAP!'],
  ['town mix before the canal exit (no high lead)', res.zones.mix[700].g.join() === '1,1,1,0'],
  ['hills mix after the canal exit (chords 0.6, high lead 0.7)', res.zones.mix[1000].g.join() === '1,0.6,1,0.7'],
  ['cave: muffled (lowpass 650 Hz) with the echo send', res.zones.mix[2090].lp === 650 && res.zones.mix[2090].send === 0.3],
  ['7 rival racers on the grid, all the other racers (default player Jawbreaker)', res.rivals.rivalN === 7 && new Set(res.rivals.rivalNames).size === 7 && res.rivals.playerName === 'Jawbreaker' && !res.rivals.rivalNames.includes('Jawbreaker')],
  ['default grid order: ridge, clutch, noggin, talon, bulwark, reed, tex', res.rivals.rivalIdsDefault.join() === 'ridge,clutch,noggin,talon,bulwark,reed,tex'],
  ['racer select: opens, picking Clutch and tapping RACE starts the countdown', NV.selOpen === true && NV.goLabel === 'RACE AS CLUTCH!' && NV.phaseAfterStart === 'count'],
  ['picked Clutch: the player racer is Clutch', NV.player === 'clutch' && NV.racerId === 'clutch' && NV.racerName === 'Clutch'],
  ['picked Clutch: 7 rivals, none Clutch, Jawbreaker in the freed slot', NV.rivalIds.length === 7 && !NV.rivalIds.includes('clutch') && NV.rivalIds.join() === 'ridge,jawbreaker,noggin,talon,bulwark,reed,tex'],
  ['a pick saved under an old animal id (nova) loads as its dinosaur (clutch), is saved again under the new id, and the grid follows', res.saved.savedPlayer === 'clutch' && res.saved.savedNow === 'clutch' && res.saved.savedRivals === 'ridge,jawbreaker,noggin,talon,bulwark,reed,tex'],
  ['an unknown saved id falls back to the default racer (Jawbreaker)', res.savedBad.savedPlayer === 'jawbreaker' && res.savedBad.savedRivals === 'ridge,clutch,noggin,talon,bulwark,reed,tex'],
  ['the demo does not turn the debug overlay on (#debug still does)', res.demo.dbg !== 'block' && res.none.dbg !== 'block' && res.dbg.dbg === 'block'],
  ['no one-liner during the countdown (a rival rams the player)', NV.countPhase === 'count' && NV.lineInCount.shown === 0 && !NV.lineInCount.pend],
  ['a rival bumps the player: "NAME: line" from that rival, in its colour, line style', NV.raceT > 1.5 && L1.shown === 1 && L1.txt.startsWith(L1.who.toUpperCase() + ': ') && L1.txt.length > L1.who.length + 4 && L1.cls === 'hud line' && L1.col === '#4caa3c'],
  ['one-liners are 7 s apart (a second bump straight after says nothing)', NV.line2.shown === 1 && NV.line2.txt === L1.txt && L1.gap > 6.5],
  ['any other callout replaces a one-liner', NV.overLine === 'MINI-TURBO!'],
  ['a one-liner never replaces another callout, and is dropped if it cannot show soon', NV.lineVsLap === 'LAP 2' && NV.pendBump && NV.lineAfterLap === 'LAP 2' && !NV.pendBumpLate && NV.shownDuringLap === 0],
  ['rivals drive off at GO (all past 30 m after ~5 s of racing)', res.rivals.rivalMoved.every(m => m > 30)],
  ['place shown top-left during the race (1st..8th)', /^[1-8](st|nd|rd|th)$/.test(res.rivals.rankTxt) && res.rivals.rankShown === 'block'],
  ['crossing the line on lap 3 shows the finishing place and all 8 racers', res.rivals.phase === 'results' && / PLACE$/.test(res.rivals.resTitle) && res.rivals.resHasAll],
  ['results (round 53): when the panel comes up the race HUD is hidden (body.res) and the callout is cleared; nothing new shows behind it', res.rivals.resBefore.shown === false && res.rivals.callBeforePanel !== '' /* FINISH! is still up before the panel */ && res.rivals.resShown === true && res.rivals.resPanel === 'flex' && res.rivals.placeCall === '' && res.rivals.resCallOpacity == 0 && res.rivals.callDuringResults === '' && /body\.res \.hud,body\.res #mini,body\.res #pauseBtn,body\.res #touch\{visibility:hidden\}/.test(html)],
  ['results (round 53): CHANGE RACER and back keeps it hidden; RACE AGAIN brings the HUD and callouts back', res.rivals.resInSelect === false && res.rivals.resBackFromSelect === true && res.rivals.resAfterAgain.shown === false && res.rivals.resAfterAgain.panel === 'none' && res.rivals.resAfterAgain.phase === 'count' && res.rivals.callAfterAgain === 'GO TEST'],
  ['fight bell: two strikes ("ding ding") on the GO tick, 0.3 s apart, from a rendered bell buffer', JSON.stringify(res.none.bellAtGo) === '[0,0.3]' && AU_BELL_OK(res.none)],
  ['course name KNOCKOUT COVE shown under the countdown, still up at GO, gone a few seconds into the race', /id="course">KNOCKOUT COVE</.test(html) && /<title>Turbo Loop · Knockout Cove<\/title>/.test(html) && res.none.courseInCount == 1 && res.none.courseAtGo == 1 && res.none.courseLater == 0],
  ['items: the two item slots show at the top-left in the race; the course has its box rows', res.items.it.phase === 'race' && res.items.it.slotsShown === 'flex' && res.items.it.boxes >= 24],
  ['items: tapping the ITEM button fires slot 1 (a Lava Nitro: boost x1.25, "Hot stuff, coming through!" at the top in the racer colour, lava flames for the boost)', res.items.it.btnReady === 'nitro' && res.items.it.nitro.name === 'Lava Nitro' && res.items.it.nitro.uses === 1 && res.items.it.nitro.mul === 1.25 && res.items.it.nitro.boost > 1 && res.items.it.nitro.call === 'Hot stuff, coming through!' && res.items.it.nitro.col === '#ffc21f' && !res.items.it.nitro.slot && res.items.it.nitro.lava > 1],
  ['items: holding ITEM trails a tar barrel behind as a shield; letting go drops the Tar Pit behind the kart ("Sticky situation!")', res.items.it.held === true && res.items.it.trapsWhileHeld === 0 && res.items.it.barrels >= 1 && res.items.it.barrels === res.items.it.heldAll && res.items.it.pitsDrawn === res.items.it.pitsOnRoad && res.items.it.dropped < -1 && res.items.it.donutCall === 'Sticky situation!'],
  ['items (round 53): 12 item draw-call types, as round 50', res.items.it.types === 12],
  ['items: gamepad L fires the item and no longer drifts; keyboard X fires too', res.items.it.padGlove === 1 && res.items.it.padDrift === false && res.items.it.keyTumble === 1],
  ['items: #demo races 45 s with items and no errors (CPUs and the demo driver pick up and use them)', !res.demo.demo.err && res.demo.demo.picks >= 8 && res.demo.demo.uses >= 5 && res.demo.demo.eng],
  ['anim: countdown shudder and rev rocking (player), CPUs rev and rock too, exhaust puffs on revs, effort face', (res.rocket.cRoll[1] - res.rocket.cRoll[0]) > 0.05 && res.rocket.cPuff >= 3 && res.rocket.cRivalPuffs >= 7 && res.rocket.cRivalRock > 0.005 && res.rocket.cFace === 'effort' && (res.none.cRoll[1] - res.none.cRoll[0]) > 0.005],
  ['anim: the rocket start lifts the nose (launch wheelie in the first 0.3 s)', res.rocket.wheelieAfterGo > 0.1],
  ['anim: all 7 rivals animate in the race (kart motion and driver pose)', res.anim.an.rivalT.every(v => v > 4) && res.anim.an.rivalMoving === 7],
  ['anim: a rival passing close: the player glares (angry), the rival grins (happy)', res.anim.an.pass.player === 'glare' && res.anim.an.pass.playerFace === 'angry' && res.anim.an.pass.rival === 'grin' && res.anim.an.pass.rivalFace === 'happy'],
  ['items (round 53): a Ptero-Punch on its way: PTERO-PUNCH INCOMING! at the top, the pterodactyl drawn with two wings (each one in the air: a body and two wings)', res.anim.an.dread.warn === 'PTERO-PUNCH INCOMING!' && res.anim.an.dread.pteros >= res.anim.an.dread.flying && res.anim.an.dread.flying >= 1 && res.anim.an.dread.wings === 2 * res.anim.an.dread.pteros],
  ['anim: an incoming Ptero-Punch: dread (scared), then the bop (flail, dizzy, 3 stars), and the thrower celebrates', res.anim.an.dread.threat === 1 && res.anim.an.dread.kind === 'dread' && res.anim.an.dread.face === 'scared' && res.anim.an.hit.hit && res.anim.an.hit.stars >= 3 && res.anim.an.hit.stars % 3 === 0 && res.anim.an.hit.dizzy > 40 && res.anim.an.hit.thrower === 1],
  ['anim: results: podium camera swings round, the hero does the signature move (1st-3rd) or slumps, and stops (no reversing)', res.rivals.resCam > 0.5 && (res.rivals.resPlace <= 3 ? res.rivals.resKind === 'win' : res.rivals.resKind === 'slump') && res.rivals.resKindLater === res.rivals.resKind && res.rivals.resSpeedMin > -0.05],
  ['anim: #demo races 45 s with all the animation and no errors (already above), rivals trick and get hit too', !res.demo.demo.err && res.demo.demo.tricks > 0 && res.demo.demo.rivalHits > 0],
  ['after the sting the stems restart at x1.06', res.none.rateAfterSting === 1.06 && res.none.stemRates.every(r => r === 1.06)],
];
let ok = 0; for (const [n, v] of checks) { console.log((v ? 'PASS ' : 'FAIL ') + n); if (v) ok++; }
console.log(JSON.stringify(res)); console.log(`START ${ok}/${checks.length}`); process.exit(ok === checks.length ? 0 : 1);
