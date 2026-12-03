// Round 53: loudness and peaks of the item sounds, old against new. The game's own sound code (tone, noiseHit, the helpers and the
// SFX table, cut out of game.html) is run in headless Chrome against an OfflineAudioContext with the game's master gain (0.55), one
// sound per render, a seeded noise buffer and a seeded Math.random, so both versions are measured the same way.
// Per sound: sample peak, RMS over the sounding part, length (to -40 dB), spectral centroid, and loudness by ffmpeg ebur128
// (integrated, and the loudest 400 ms "momentary" window, the fairer number for short sounds).
//   NODE_PATH=$(npm root -g) node design/r53_sfx.js [old.html] [new.html] [wav dir]
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), OLD = process.argv[2] || path.join(ROOT, 'game_v16_pre_r53.html'), NEW = process.argv[3] || path.join(ROOT, 'game.html'), DIR = process.argv[4] || '/tmp/r53/sfx';
const SR = 44100, SECS = 3.2;
const cut = f => { const h = fs.readFileSync(f, 'utf8'), a = h.indexOf('function tone('), b = h.indexOf('// ---------------- input ----------------'); if (a < 0 || b < 0) throw new Error('sound code not found in ' + f); return h.slice(a, b); };
// name -> what to call, per version (old ids are the same; the knock on a bounce was an inline tone in round 50)
const SOUNDS = [['glove', "SFX.item('glove')"], ['title', "SFX.item('title')"], ['supply', "SFX.item('supply')"], ['nitro', "SFX.item('nitro')"], ['donut', "SFX.item('donut')"], ['cloak', "SFX.item('cloak')"], ['charge', "SFX.item('charge')"], ['gong', "SFX.item('gong')"], ['tumble', "SFX.item('tumble')"],
  ['box', 'SFX.box()'], ['bounce', "SFX.knock2 ? SFX.knock2(1) : tone(270, 0.05, 'triangle', 0.05)"], ['crack', 'SFX.crack ? SFX.crack(1) : 0'], ['slam', 'SFX.slam(1)'], ['pop', 'SFX.pop()'], ['hit', 'SFX.hit()'], ['warn', 'SFX.warn(1400)'], ['whoosh', 'SFX.whoosh()'], ['ready', 'SFX.ready()'], ['boost2', 'SFX.boost(2)'], ['coin', 'SFX.coin()']];
function fftCentroid(x, sr) { let n = 1; while (n * 2 <= x.length && n < 65536) n *= 2; const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)));
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) { const ang = -2 * Math.PI / len; for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) { const wr = Math.cos(ang * k), wi = Math.sin(ang * k), a = i + k, b = a + len / 2, tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; } }
  let num = 0, den = 0; for (let k = 1; k < n / 2; k++) { const p = re[k] * re[k] + im[k] * im[k]; num += p * k * sr / n; den += p; } return den ? num / den : 0; }
function wav(file, x) { const N = x.length, buf = Buffer.alloc(44 + N * 2); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
  for (let i = 0; i < N; i++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2); fs.writeFileSync(file, buf); }
function loud(file) { const r = cp.spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr || ''; const I = r.match(/I:\s+(-?[\d.]+) LUFS/g), M = [...r.matchAll(/ M:\s*(-?[\d.]+)/g)].map(m => +m[1]).filter(v => v > -120);
  return { I: I ? +I[I.length - 1].match(/-?[\d.]+/)[0] : null, M: M.length ? Math.max(...M) : null }; }
function measure(x, file) { let pk = 0, a = -1, b = -1, clickIn = Math.abs(x[0]), th = Math.pow(10, -50 / 20), t40 = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > pk) pk = v; if (v > th) { if (a < 0) a = i; b = i; } }
  if (a < 0) return { silent: true }; const lim = pk * 0.01; for (let i = x.length - 1; i >= 0; i--) if (Math.abs(x[i]) > lim) { t40 = i / SR; break; }
  let s2 = 0; for (let i = a; i <= b; i++) s2 += x[i] * x[i]; wav(file, x); const L = loud(file);
  return { peak: +pk.toFixed(3), peakDb: +(20 * Math.log10(pk)).toFixed(1), rmsDb: +(10 * Math.log10(s2 / (b - a + 1))).toFixed(1), len: +t40.toFixed(2), centroid: Math.round(fftCentroid(x.subarray(a, Math.min(x.length, a + 65536)), SR)), lufsI: L.I, lufsM: L.M, start: +clickIn.toFixed(4) }; }
async function run(b, code, tag) { const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setContent('<html><body><script>var AU = {};\n' + code + '\nwindow.SFX = SFX;</script></body></html>'); const out = {};
  for (const [name, call] of SOUNDS) { const arr = await p.evaluate(async ([call, SR, SECS]) => { let sd = 12345; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const ctx = new OfflineAudioContext(1, Math.round(SR * SECS), SR), master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
      const nb = ctx.createBuffer(1, SR * 1.5, SR), d = nb.getChannelData(0); let s2 = 777; for (let i = 0; i < d.length; i++) { s2 = (s2 * 16807) % 2147483647; d[i] = s2 / 2147483647 * 2 - 1; }
      AU.ctx = ctx; AU.master = master; AU.noise = nb; AU.bellBuf = null; (0, eval)(call); const buf = await ctx.startRendering(); return Array.from(buf.getChannelData(0)); }, [call, SR, SECS]);
    out[name] = measure(Float32Array.from(arr), path.join(DIR, tag + '_' + name + '.wav')); }
  await p.close(); if (errs.length) console.log(tag, 'PAGE ERRORS', errs.join(' | ')); return out; }
(async () => { fs.mkdirSync(DIR, { recursive: true }); const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const O = await run(b, cut(OLD), 'old'), N = await run(b, cut(NEW), 'new'); await b.close();
  const f = (v, w) => (v == null ? '-' : String(v)).padStart(w);
  console.log('sound     |  old: peak  rms dB  LUFS-M  LUFS-I  len s  centroid |  new: peak  rms dB  LUFS-M  LUFS-I  len s  centroid | peak d dB  LUFS-M d');
  for (const [name] of SOUNDS) { const o = O[name], n = N[name], row = q => q.silent ? '   (none)'.padEnd(50) : `${f(q.peak, 9)} ${f(q.rmsDb, 7)} ${f(q.lufsM, 7)} ${f(q.lufsI, 7)} ${f(q.len, 6)} ${f(q.centroid, 9)}`;
    const dp = o.silent || n.silent ? '' : (n.peakDb - o.peakDb).toFixed(1), dm = o.silent || n.silent || o.lufsM == null || n.lufsM == null ? '' : (n.lufsM - o.lufsM).toFixed(1);
    console.log(name.padEnd(9), '|', row(o), '|', row(n), '|', f(dp, 8), f(dm, 8)); }
  fs.writeFileSync(path.join(DIR, 'sfx.json'), JSON.stringify({ old: O, new: N }, null, 1));
})().catch(e => { console.error('R53 SFX FAILED', e); process.exit(2); });
