// Bake the planner bot's racing line (lateral offset + drift direction per metre) so CPU rivals can follow it cheaply.
// node design/bakeline.js  -> writes racingline.js (inlined into the game by build.sh)
const S = require('../sim.js'), fs = require('fs'); const tr = S.buildCourse(), L = tr.L, N = Math.round(L);
const k = S.createKart(tr), bot = S.createBot(1); const lat = new Float32Array(N).fill(NaN), dr = new Int8Array(N), sp = new Float32Array(N);
let lap = 0;
for (let f = 0; f < 60 * 200 && k.lap < 3; f++) { const inp = S.botInput(bot, k, tr); S.stepKart(k, inp, tr, S.T.dt); k.events.length = 0;
  if (k.lap >= 1) { const s = tr.S[k.idx].s, i = Math.floor(s) % N; if (k.lap === 1 || isNaN(lat[i])) { lat[i] = k.lat; dr[i] = k.mode === 'drift' ? k.driftDir : 0; sp[i] = k.speed; } } }
for (let i = 0; i < N; i++) if (isNaN(lat[i])) { let a = i - 1; while (isNaN(lat[(a + N) % N])) a--; lat[i] = lat[(a + N) % N]; }
// light smoothing of the line, keep drift windows as recorded
const sm = Array.from(lat, (v, i) => { let s = 0, w = 0; for (let j = -3; j <= 3; j++) { const q = 4 - Math.abs(j); s += lat[(i + j + N) % N] * q; w += q; } return s / w; });
const latStr = sm.map(v => Math.round(v * 10)).join(','), drStr = Array.from(dr, d => d < 0 ? 'l' : d > 0 ? 'r' : '.').join('');
fs.writeFileSync(__dirname + '/../racingline.js', `// baked by design/bakeline.js from the planner bot's flying lap (${new Date().toISOString().slice(0, 10)}): lateral offset (dm) and drift direction per metre\nconst RACING_LINE = { N: ${N}, lat: [${latStr}], drift: '${drStr}' };\nif (typeof module !== 'undefined') module.exports = { RACING_LINE };\n`);
const dShare = Array.from(dr).filter(d => d).length / N; console.log('baked', N, 'm; drifting', (dShare * 100).toFixed(0) + '% of the lap; lap times', k.lapTimes.map(t => t.toFixed(2)).join(' '));
