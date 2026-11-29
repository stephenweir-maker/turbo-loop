// Build + every automated check. Prints "ALL CHECKS OK (...)" only if everything passes. Run before sharing any change.
//   node tools/check.js
// Works on Windows, macOS and Linux (no bash, no Python). Takes 2-6 minutes; the lap and start checks are the slow ones.
'use strict';
const { spawnSync } = require('child_process'), path = require('path');
const ROOT = path.join(__dirname, '..');

function run(label, args, opts = {}) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: (opts.timeout || 150) * 1000, env: { ...process.env, ...(opts.env || {}) }, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr ? '\n' + r.stderr : '');
  const timedOut = r.error && r.error.code === 'ETIMEDOUT';
  console.log(`  ${label} ... ${timedOut ? 'TIMED OUT' : 'done'} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  return { code: timedOut ? -1 : r.status, out, stdout: r.stdout || '', last: (r.stdout || '').trim().split('\n').pop() || '' };
}
function fail(what, detail) { console.log(`\n${what}`); if (detail) console.log(detail.trim().split('\n').slice(-15).join('\n')); process.exit(1); }

console.log('Turbo Loop checks');
const b = run('build', ['tools/build.js']);
if (b.code !== 0) fail('BUILD FAILED', b.out);

const t = run('unit tests (test.js)', ['test.js']);
if (!/SCORE (\d+)\/\1$/.test(t.last)) fail(`TESTS: ${t.last}`, t.out.split('\n').filter(l => /FAIL/.test(l)).join('\n'));

const s = run('game boots headless (stubrun.js)', ['stubrun.js']);
if (!/ran OK/.test(s.out)) fail('STUBRUN FAILED (the game crashed while starting)', s.out);

const a = run('collision vs visuals audit (design/audit.js)', ['design/audit.js', '2'], { env: { AUDIT_GATE: '1' } });
if (a.code !== 0) fail('AUDIT FAILED (something you can see disagrees with what the karts collide with)', a.out);

const l = run('bot drives a full lap (stublap.js)', ['stublap.js'], { timeout: 300 });
if (!/LAP OK/.test(l.last)) fail(`STUBLAP: ${l.last}`, l.out);

const st = run('race start and rivals (stubstart.js)', ['stubstart.js'], { timeout: 300 });
if (!/START (\d+)\/\1$/.test(st.last)) fail(`STUBSTART: ${st.last}`, st.out);

const sp = run('scenery culling (design/spherecheck.js)', ['design/spherecheck.js']);
if (sp.code !== 0) fail('SPHERECHECK FAILED (scenery would pop in and out)', sp.out);

const c = run('camera audit (design/camaudit.js)', ['design/camaudit.js', 'bot']);

console.log(`\nALL CHECKS OK (${t.last}; ${a.last}; ${c.last})`);
