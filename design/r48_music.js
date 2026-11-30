// Round 48: headless music check. Pulls musicMaker() out of game.html (or GAME_FILE), renders the loop the way the game does
// (one bar per slice, at the game's 22050 Hz), and reports, for each section mix the game uses (stem gains R/C/L/H):
// integrated loudness (ffmpeg ebur128 over 3 loops, so the seam is inside the measurement), sample peak, true peak,
// the jump across the loop seam, render time per bar. Writes a WAV of the town mix (3 loops) for listening.
// node design/r48_music.js [out.wav] [sr=22050]
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(process.env.GAME_FILE || path.join(__dirname, '..', 'game.html'), 'utf8');
const a = html.indexOf('function musicMaker('), b = html.indexOf('function musicRestart(');
const src = html.slice(a, b); const musicMaker = new Function(src + '\nreturn musicMaker;')();
const sr = +(process.argv[3] || 22050), M = musicMaker(sr); const times = [];
for (let i = 0; i < (M.SLICES || M.BARS); i++) { const t0 = process.hrtime.bigint(); M.bar(i); times.push(Number(process.hrtime.bigint() - t0) / 1e6); }
const t1 = process.hrtime.bigint(), st = M.finish(), tFinish = Number(process.hrtime.bigint() - t1) / 1e6, n = st.R.length;
const MIX = { town: [1, 1, 1, 0], hills: [1, 0.6, 1, 0.7], cave: [1, 0, 0.8, 0], glide: [0.5, 1, 1, 1], beach: [1, 1, 1, 0.35] };
function wav(file, x, reps) { const N = x.length * reps, buf = Buffer.alloc(44 + N * 2); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
  for (let r = 0; r < reps; r++) for (let i = 0; i < x.length; i++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + (r * x.length + i) * 2); fs.writeFileSync(file, buf); }
const out = { bpm: null, bars: M.BARS, seconds: +(n / sr).toFixed(2), renderMsPerSlice: +(times.reduce((p, q) => p + q, 0) / times.length).toFixed(1), renderMsMaxSlice: +Math.max(...times).toFixed(1), finishMs: +tFinish.toFixed(1), mixes: {} };
for (const [k, g] of Object.entries(MIX)) { const x = new Float32Array(n); let pk = 0; for (let i = 0; i < n; i++) { x[i] = g[0] * st.R[i] + g[1] * st.C[i] + g[2] * st.L[i] + g[3] * st.H[i]; pk = Math.max(pk, Math.abs(x[i])); }
  const f = '/tmp/r48_music_' + k + '.wav'; const sc = pk > 0.999 ? 0.999 / pk : 1; const y = sc < 1 ? x.map(v => v * sc) : x; wav(f, y, 3);
  let lufs = null, tp = null; { const p2 = require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }); const L = p2.stderr; const m = L.match(/I:\s+(-?[\d.]+) LUFS/g); if (m) lufs = +m[m.length - 1].match(/-?[\d.]+/)[0]; const q = L.match(/Peak:\s+(-?[\d.]+) dBFS/g); if (q) tp = +q[q.length - 1].match(/-?[\d.]+/)[0]; }
  out.mixes[k] = { lufs: lufs != null && sc < 1 ? +(lufs - 20 * Math.log10(sc)).toFixed(1) : lufs, peak: +pk.toFixed(3), truePeakDb: tp != null ? +(tp - 20 * Math.log10(sc)).toFixed(1) : null, seamJump: +Math.abs(x[0] - x[n - 1]).toFixed(3) };
  if (k === 'town' && process.argv[2]) fs.copyFileSync(f, process.argv[2]); }
// stem levels (RMS dBFS) so a stem that went missing or blew up shows
out.stemsRmsDb = Object.fromEntries(Object.entries(st).map(([k, x]) => { let s2 = 0; for (let i = 0; i < n; i++) s2 += x[i] * x[i]; return [k, +(10 * Math.log10(s2 / n + 1e-12)).toFixed(1)]; }));
const bm = src.match(/BPM = (\d+)/); out.bpm = bm ? +bm[1] : null;
console.log(JSON.stringify(out, null, 1));
