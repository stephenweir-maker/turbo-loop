// Build dist/index.html from game.html and the modules it inlines. Works on Windows, macOS and Linux.
//   node tools/build.js
// game.html holds placeholders that are replaced, in this order, by the file contents:
//   /*SIM*/ sim.js   /*WORLD*/ world.js   /*RACERS*/ racers.js   /*LINE*/ racingline.js   /*COINS*/ coins.js
//   /*ITEMS*/ items.js (round 50: item logic, no three.js)   /*ITEMART*/ itemart.js (item models and HUD icons)
// Custom racer models in racers/*.glb are copied to dist/racers/ (the game fetches them next to index.html).
// Every inline <script> is syntax-checked; the build fails if one does not parse.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const PARTS = [['/*SIM*/', 'sim.js'], ['/*WORLD*/', 'world.js'], ['/*RACERS*/', 'racers.js'], ['/*LINE*/', 'racingline.js'], ['/*COINS*/', 'coins.js'], ['/*ITEMS*/', 'items.js'], ['/*ITEMART*/', 'itemart.js']];

let html = read('game.html');
for (const [mark, file] of PARTS) {
  if (!html.includes(mark)) { console.error(`BUILD FAILED: game.html has no ${mark} placeholder (for ${file})`); process.exit(1); }
  html = html.split(mark).join(read(file));
}
const dist = path.join(ROOT, 'dist');
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'index.html'), html);

const rdir = path.join(ROOT, 'racers');
let models = 0;
if (fs.existsSync(rdir)) {
  for (const f of fs.readdirSync(rdir)) if (/\.(glb|gltf|bin|png|jpe?g|webp)$/i.test(f)) {
    fs.mkdirSync(path.join(dist, 'racers'), { recursive: true });
    fs.copyFileSync(path.join(rdir, f), path.join(dist, 'racers', f)); models++;
    // round 55: also as a script (the claude.ai artifact host cannot serve .glb files): racers/<id>.glb.js sets TL_GLB['<id>'] to base64
    if (/\.glb$/i.test(f)) { const id = f.replace(/\.glb$/i, ''); fs.writeFileSync(path.join(dist, 'racers', f + '.js'), `(window.TL_GLB = window.TL_GLB || {})[${JSON.stringify(id)}] = ${JSON.stringify(fs.readFileSync(path.join(rdir, f)).toString('base64'))};\n`); }
  }
}

let bad = 0, i = 0;
for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
  try { new vm.Script(m[1], { filename: `inline-script-${i}.js` }); console.log('script', i, 'OK'); }
  catch (e) { bad++; console.log('script', i, 'SYNTAX ERROR:', String(e.stack || e).split('\n').slice(0, 5).join('\n')); }
  i++;
}
console.log(`dist/index.html ${html.length} bytes, ${i} inline scripts, ${models} racer model file(s) copied`);
process.exit(bad ? 1 : 0);
