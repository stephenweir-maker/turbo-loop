// Racer select preview, soft-rendered with the same framing as the game's preview camera (game.html selRender), on a
// chroma-key background so it can be keyed out and laid into a page capture (design/selectshot.js).
// node design/selprev.js <id> <W> <H> <yaw> <out.ppm>
const R = require('./softrender2.js'); const THREE = require('./mini3.js').THREE; const fs = require('fs');
const { buildRacer } = require('../racers.js');
const [id, W, H, yaw, out] = [process.argv[2] || 'jawbreaker', +(process.argv[3] || 400), +(process.argv[4] || 300), +(process.argv[5] || -0.6), process.argv[6] || '/tmp/selprev.ppm'];
const O = [0, 900, 0], KEY = 0xff00ff, studio = new THREE.Group(); studio.position.set(...O); R.scene.add(studio);
const back = new THREE.Mesh(new THREE.BoxGeometry(80, 50, 80), new THREE.MeshBasicMaterial({ color: KEY, side: THREE.BackSide })); back.position.y = 24.9; studio.add(back);
const floor = new THREE.Mesh(new THREE.BoxGeometry(80, 0.2, 80), new THREE.MeshBasicMaterial({ color: KEY })); floor.position.y = -0.1; studio.add(floor);
const racer = buildRacer(id, THREE); racer.rotation.y = yaw; studio.add(racer); R.animate(0);
const a = W / H, half = Math.min(15 * Math.PI / 180, Math.atan(Math.tan(15 * Math.PI / 180) * a)), d = 2.05 / Math.sin(half); // as selRender
const v = { ex: O[0] + d * 0.94, ey: O[1] + 1.05 + d * 0.26, ez: O[2], tx: O[0], ty: O[1] + 0.95, tz: O[2], fov: 30 };
fs.writeFileSync(out, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), R.render(v, W, H, {})])); console.log('ok', out);
