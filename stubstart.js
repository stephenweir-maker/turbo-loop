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
  const els = {}; const elem = id => els[id] || (els[id] = { id, style: {}, textContent: '', firstChild: { style: {}, nodeValue: '' }, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, setPointerCapture() {}, getContext: () => deep('2d'), getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), appendChild() {}, querySelector: () => deep('q') });
  const document = new Proxy({ getElementById: elem, createElement: () => elem('c' + Math.random()), body: elem('body'), addEventListener() {}, querySelector: () => elem('q'), querySelectorAll: () => [] }, { get(t, p) { return p in t ? t[p] : deep('doc.' + String(p)); } });
  let rafs = [];
  const ctx = { THREE: deep('THREE'), console, Math, JSON, Object, Array, Float32Array, Symbol, Number, String, Promise, setTimeout: (f, ms) => { timers.push(f); return 0; }, performance: { now: () => now * 1000 }, location: { hash: '' }, innerWidth: 900, innerHeight: 500, devicePixelRatio: 2, navigator: { getGamepads: () => [] }, addEventListener() {}, requestAnimationFrame: f => rafs.push(f), document, window: {} };
  ctx.AudioContext = AC; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  for (const s of scripts) vm.runInContext(s, ctx);
  G = ctx.__game; G.audioInit(); for (let i = 0; i < 40 && timers.length; i++) timers.shift()(); // render the music (one bar per timer)
  const AU = G.AU, R = { musicReady: !!AU.music };
  if (opts.pick) { G.select.show('title'); R.selOpen = G.select.state.open; G.select.pick(G.select.state.list.indexOf(opts.pick)); R.goLabel = G.el('selGo').textContent; G.el('selGo').onclick(); } // the racer select, as a tap on the card and on RACE!
  else G.startRace(); const st = G.state; R.phaseAfterStart = st.phase; let goTick = null, hopAfterGo = false, revHz = 0, startsAtGo = 0, gainCount = 1, t = 0;
  for (let i = 0; i < (opts.ticks || 400); i++) { const f = rafs.shift(); if (!f) break;
    if (st.phase === 'count' && touchHoldFrom != null) G.touchState.drift = st.count <= touchHoldFrom;
    const before = starts.length; t += 16.7; now = t / 1000; f(t);
    if (st.phase === 'count' && R.courseInCount == null && i > 2) R.courseInCount = G.el('course').style.opacity;
    if (goTick != null && i === goTick + 200) R.courseLater = G.el('course').style.opacity;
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
    for (let i = 0; i < 70; i++) { const f = rafs.shift(); t += 16.7; now = t / 1000; f(t); } R.placeCall = G.callTxt; }
  if (opts.zones) { R.mix = {}; for (const s0 of opts.zones) { const k = G.kart, tr = G.track, i0 = Math.round(s0 / tr.step) % tr.N, p = tr.S[i0];
    Object.assign(k, { x: p.x, z: p.z, heading: p.a, travel: p.a, speed: 40, idx: i0, prevS: p.s, mode: 'grip' }); const f = rafs.shift(); t += 16.7; now = t / 1000; f(t);
    R.mix[s0] = { z: G.WORLD.zoneOf ? G.WORLD.zoneOf(G.track.S[G.kart.idx].s) : '?', g: AU.music.sg.map(x => +x.gain.value.toFixed(2)), lp: AU.music.filt.frequency.value, send: AU.music.send.gain.value }; } }
  return R;
}
// round 46: the cave moved to s 2036-2223 (longer middle third), so the cave probe is at s 2090 (was 1950)
const res = { rocket: run(1.4, { release: true }), early: run(2.6), good: run(1.9), none: run(null, { finalLap: true }), zones: run(null, { zones: [700, 1000, 2090] }), rivals: run(null, { rivals: true, ticks: 600 }), nova: run(null, { pick: 'nova', lines: true, ticks: 400 }) };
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
  ['7 rival racers on the grid, all the other racers (default player Haymaker)', res.rivals.rivalN === 7 && new Set(res.rivals.rivalNames).size === 7 && res.rivals.playerName === 'Haymaker' && !res.rivals.rivalNames.includes('Haymaker')],
  ['default grid order: moss, nova, dunkley, fennec, bristle, thistle, dusty', res.rivals.rivalIdsDefault.join() === 'moss,nova,dunkley,fennec,bristle,thistle,dusty'],
  ['racer select: opens, picking Nova and tapping RACE starts the countdown', NV.selOpen === true && NV.goLabel === 'RACE AS NOVA!' && NV.phaseAfterStart === 'count'],
  ['picked Nova: the player racer is Nova', NV.player === 'nova' && NV.racerId === 'nova' && NV.racerName === 'Nova'],
  ['picked Nova: 7 rivals, none Nova, Haymaker in the freed slot', NV.rivalIds.length === 7 && !NV.rivalIds.includes('nova') && NV.rivalIds.join() === 'moss,haymaker,dunkley,fennec,bristle,thistle,dusty'],
  ['no one-liner during the countdown (a rival rams the player)', NV.countPhase === 'count' && NV.lineInCount.shown === 0 && !NV.lineInCount.pend],
  ['a rival bumps the player: "NAME: line" from that rival, in its colour, line style', NV.raceT > 1.5 && L1.shown === 1 && L1.txt.startsWith(L1.who.toUpperCase() + ': ') && L1.txt.length > L1.who.length + 4 && L1.cls === 'hud line' && L1.col === '#4caa3c'],
  ['one-liners are 7 s apart (a second bump straight after says nothing)', NV.line2.shown === 1 && NV.line2.txt === L1.txt && L1.gap > 6.5],
  ['any other callout replaces a one-liner', NV.overLine === 'MINI-TURBO!'],
  ['a one-liner never replaces another callout, and is dropped if it cannot show soon', NV.lineVsLap === 'LAP 2' && NV.pendBump && NV.lineAfterLap === 'LAP 2' && !NV.pendBumpLate && NV.shownDuringLap === 0],
  ['rivals drive off at GO (all past 30 m after ~5 s of racing)', res.rivals.rivalMoved.every(m => m > 30)],
  ['place shown top-left during the race (1st..8th)', /^[1-8](st|nd|rd|th)$/.test(res.rivals.rankTxt) && res.rivals.rankShown === 'block'],
  ['crossing the line on lap 3 shows the finishing place and all 8 racers', res.rivals.phase === 'results' && / PLACE$/.test(res.rivals.resTitle) && res.rivals.resHasAll],
  ['place callout after the finish', / PLACE!$/.test(res.rivals.placeCall)],
  ['fight bell: two strikes ("ding ding") on the GO tick, 0.3 s apart, from a rendered bell buffer', JSON.stringify(res.none.bellAtGo) === '[0,0.3]' && AU_BELL_OK(res.none)],
  ['course name KNOCKOUT COVE shown under the countdown, still up at GO, gone a few seconds into the race', /id="course">KNOCKOUT COVE</.test(html) && /<title>Turbo Loop · Knockout Cove<\/title>/.test(html) && res.none.courseInCount == 1 && res.none.courseAtGo == 1 && res.none.courseLater == 0],
  ['after the sting the stems restart at x1.06', res.none.rateAfterSting === 1.06 && res.none.stemRates.every(r => r === 1.06)],
];
let ok = 0; for (const [n, v] of checks) { console.log((v ? 'PASS ' : 'FAIL ') + n); if (v) ok++; }
console.log(JSON.stringify(res)); console.log(`START ${ok}/${checks.length}`); process.exit(ok === checks.length ? 0 : 1);
