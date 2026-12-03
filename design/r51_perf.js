// Round 51: draw calls per racer (player unmerged, rival merged as in game.html's mergeRacer) before/after, and THREE objects created per
// frame in the game loop (vm + counting stub THREE, #demo and a race start), before (game_v14_pre_r51 + racers_v2_pre_r51) and after.
// node design/r51_perf.js

const fs = require('fs'), vm = require('vm'), path = require('path'), ROOT = path.join(__dirname, '..');
const { THREE } = require('./mini3.js');
function calls(file) { const R = require(file), out = {};
  for (const id of R.RACER_IDS) { const r = R.buildRacer(id, THREE), U = r.userData; let player = 0; r.traverse(o => { if (o.geometry && (o.visible !== false)) { let vis = true; for (let q = o; q; q = q.parent) if (q.visible === false) vis = false; if (vis) player++; } });
    const spins = new Set(U.wheels.map(w => w.userData.spin)), skinned = !!R.skinDriver, under = (o, g) => { for (let q = o; q; q = q.parent) if (q === g) return true; return false; };
    const kinds = g => { const k = new Set(); g.traverse(o => { if (o.geometry && o.visible !== false) k.add(o.material.unlit ? 'flat' : 'lit'); }); return k.size; };
    let rival = 0; for (const sp of spins) rival += kinds(sp);
    const own = skinned ? [U.driver] : [U.driver, U.hands].filter(Boolean); for (const o of own) rival += kinds(o);   // after: one skinned mesh per material (same count as the driver's own merge)
    const root = new Set(); r.traverse(o => { if (!o.geometry || o.visible === false) return; if ([...spins, ...own].some(g => under(o, g))) return; root.add(o.material.unlit ? 'flat' : 'lit'); }); rival += root.size;
    out[id] = { player, rival }; }
  return out; }
function loopAllocs(htmlFile, hash, frames) { const html = fs.readFileSync(htmlFile, 'utf8'), scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]); let made = 0, counting = false;
  function deep(name) { const f = function () {}; return new Proxy(f, { get(t, p) { if (p === Symbol.toPrimitive) return () => 1; if (p === 'toString') return () => name; if (p === 'then') return undefined; if (p === 'length') return 4; if (!(p in t)) t[p] = deep(name + '.' + String(p)); return t[p]; }, set(t, p, v) { try { t[p] = v; } catch (e) {} return true; }, apply() { return deep(name + '()'); }, construct() { if (counting) made++; return deep('new ' + name); } }); }
  let now = 0, rafs = []; const els = {}, elem = id => els[id] || (els[id] = { id, style: {}, textContent: '', firstChild: { style: {}, nodeValue: '' }, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, setPointerCapture() {}, getContext: () => deep('2d'), getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), appendChild() {}, querySelector: () => deep('q') });
  const node = () => ({ connect() {}, disconnect() {}, gain: { value: 1, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} }, frequency: { value: 1, setTargetAtTime() {} }, Q: { value: 1, setTargetAtTime() {} }, start() {}, stop() {} });
  const document = new Proxy({ getElementById: elem, createElement: () => elem('c' + Math.random()), body: elem('body'), addEventListener() {}, querySelector: () => elem('q'), querySelectorAll: () => [] }, { get(t, p) { return p in t ? t[p] : deep('doc.' + String(p)); } });
  const ctx = { THREE: deep('THREE'), console, Math, JSON, Object, Array, Float32Array, Int8Array, Symbol, Number, String, Promise, Map, Set, setTimeout: () => 0, performance: { now: () => now * 1000 }, location: { hash, search: '' }, innerWidth: 900, innerHeight: 500, devicePixelRatio: 2, navigator: { getGamepads: () => [] }, addEventListener() {}, requestAnimationFrame: f => rafs.push(f), document, window: {} };
  ctx.window = ctx; vm.createContext(ctx); for (const s of scripts) vm.runInContext(s, ctx); const G = ctx.__game; if (!hash) G.startRace();
  let t = 0; const step = n => { for (let i = 0; i < n; i++) { const f = rafs.shift(); t += 16.7; now = t / 1000; f(t); } };
  step(240); counting = true; made = 0; step(frames); counting = false; return made / frames; }
function buildFrom(game, racers, out) { let h = fs.readFileSync(path.join(ROOT, game), 'utf8'); for (const [m, f] of [['/*SIM*/', 'sim.js'], ['/*WORLD*/', 'world.js'], ['/*RACERS*/', racers], ['/*LINE*/', 'racingline.js'], ['/*COINS*/', 'coins.js'], ['/*ITEMS*/', 'items.js'], ['/*ITEMART*/', 'itemart.js']]) h = h.split(m).join(fs.readFileSync(path.join(ROOT, f), 'utf8')); fs.writeFileSync(out, h); return out; }
const before = calls(path.join(ROOT, 'racers_v2_pre_r51.js')), after = calls(path.join(ROOT, 'racers.js'));
console.log('draw calls per racer (player unmerged / rival merged), before -> after');
for (const id in after) console.log(`  ${id}: player ${before[id].player} -> ${after[id].player}, rival ${before[id].rival} -> ${after[id].rival}`);
const sum = o => Object.values(o).reduce((a, v) => ({ p: a.p + v.player, r: a.r + v.rival }), { p: 0, r: 0 });
const B = sum(before), A = sum(after); console.log(`  mean: player ${(B.p / 8).toFixed(1)} -> ${(A.p / 8).toFixed(1)}, rival ${(B.r / 8).toFixed(2)} -> ${(A.r / 8).toFixed(2)}`);
const ob = buildFrom('game_v14_pre_r51.html', 'racers_v2_pre_r51.js', '/tmp/r51/before.html'), oa = path.join(ROOT, 'dist/index.html');
for (const [lab, hash] of [['demo', '#demo'], ['race start', '']]) console.log(`THREE objects created per frame (${lab}): before ${loopAllocs(ob, hash, 600).toFixed(2)}, after ${loopAllocs(oa, hash, 600).toFixed(2)}`);
