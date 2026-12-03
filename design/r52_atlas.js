// Dump the fight-night print atlas (world.js FNA) to a PNG to check the posters: node design/r52_atlas.js [out.png] [world.js]
const fs = require('fs'), { createCanvas } = require('/opt/npm-tools/node_modules/@napi-rs/canvas');
const src = fs.readFileSync(process.argv[3] || __dirname + '/../world.js', 'utf8'), i = src.indexOf('const FN = {'), j = src.indexOf('// uv rectangle of an atlas slot');
let cv = null; const canvasTex = (w, h, draw) => { cv = createCanvas(w, h); draw(cv.getContext('2d'), w, h); return {}; };
new Function('canvasTex', 'rnd', src.slice(i, j))(canvasTex, seed => { let q = seed; return () => (q = (q * 16807) % 2147483647) / 2147483647; }); // round 54: the prints use rnd() for the stone and hide grain
fs.writeFileSync(process.argv[2] || '/tmp/atlas.png', cv.toBuffer('image/png')); console.log('wrote', process.argv[2] || '/tmp/atlas.png');
