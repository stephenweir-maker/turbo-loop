// Round 54: where on a lap the volcano is in view. The planner bot's lap through game.html's chase camera (as design/camaudit.js),
// a frame every 3 ticks; the crater counts as seen when it is inside a phone-landscape view (2.16:1, vertical fov 57 deg) and a
// ray from the camera to it hits nothing drawn (houses, hills, the cave; ray grid of design/raygrid.js). Prints seconds per zone.
// node design/r54_volcano.js
const { R, segHit } = require('./raygrid.js'); const tr = R.track, S = tr.S, SIM = require('../sim.js'), T = SIM.T, W = R.WORLD;
const V = { x: 1600, z: -380 }; V.y = W.terrainH(V.x, V.z) - 4 + 330 + 10;
const k = SIM.createKart(tr), bot = SIM.createBot(); k.speed = T.vmax * 0.9; const dt = 1 / 60, cam = { yaw: k.travel, x: 0, z: 0, y: 0, init: false };
const vf = 57 * Math.PI / 180, tv = Math.tan(vf / 2), th = tv * 2.16, seen = {}, tot = {}; let frames = 0, nSeen = 0;
for (let f = 0; f < 60 * 140 && k.lap < 1; f++) { SIM.stepKart(k, SIM.botInput(bot, k, tr), tr, dt);
  cam.yaw += SIM.angDiff(k.travel + k.omega * 0.143, cam.yaw) * Math.min(1, dt * 7); const cx = Math.cos(cam.yaw), cz = Math.sin(cam.yaw), tx = k.x - cx * 6.55, tz = k.z - cz * 6.55;
  if (!cam.init) { cam.x = tx; cam.z = tz; } else { cam.x += (tx - cam.x) * Math.min(1, dt * 50); cam.z += (tz - cam.z) * Math.min(1, dt * 50); }
  const by = k.ground != null ? k.ground : k.y, yT = (k.glide || (k.jump && S[k.idx].air)) ? k.y + 3.0 : 3.35 + by + (k.y - by) * 0.45; cam.y = cam.init ? cam.y + (yT - cam.y) * Math.min(1, dt * 10) : yT; cam.init = true;
  if (f % 3) continue; frames++; const zn = W.zoneOf(S[k.idx].s); tot[zn] = (tot[zn] || 0) + 1;
  const dx = V.x - cam.x, dy = V.y - cam.y, dz = V.z - cam.z, fwd = dx * cx + dz * cz, side = -dx * cz + dz * cx; if (fwd <= 0) continue;
  const pit = -9.3 * Math.PI / 180, el = Math.atan2(dy, Math.hypot(dx, dz)) - pit; if (Math.abs(side) / fwd > th || Math.abs(Math.tan(el)) > tv) continue;
  if (segHit([cam.x, cam.y, cam.z], [cam.x + dx * 0.9, cam.y + dy * 0.9, cam.z + dz * 0.9]) >= 0) continue; // (the last 10 % of the ray is the volcano itself: its plume)
  seen[zn] = (seen[zn] || 0) + 1; nSeen++; }
const out = {}; for (const z of Object.keys(tot)) out[z] = `${((seen[z] || 0) * 3 / 60).toFixed(1)} of ${(tot[z] * 3 / 60).toFixed(1)} s`;
console.log(JSON.stringify(out)); console.log(`VOLCANO in view ${(nSeen * 3 / 60).toFixed(1)} s of a ${(frames * 3 / 60).toFixed(1)} s lap`);
