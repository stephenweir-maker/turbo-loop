// ---------------- coins (MK8-style) ----------------
// Up to 10 coins; each adds 0.66 % top speed (+6.6 % at 10, MK8's +0.5 u/f on 7.6), a small speed kick on pickup;
// a tram or wave hit or a fall into the sea drops 3. Picked coins come back after 10 s. Coin lines are course data
// (feat.coins: { s, lat, n, ds, dl } = n coins from lap distance s / lateral lat, ds metres along and dl sideways each).
const COIN = { max: 10, perCoin: 0.0066, kick: 1.2, reach: 1.6, height: 1.1, respawn: 10, lose: 3 };
function buildCoins(track) {
  const S = track.S, N = S.length, L = track.L, list = [];
  for (const c of (track.feat && track.feat.coins) || []) for (let n = 0; n < (c.n || 1); n++) {
    const s = (((c.s + n * (c.ds || 0)) % L) + L) % L, lat = (c.lat || 0) + n * (c.dl || 0), i = Math.round(s / track.step) % N, p = S[i];
    list.push({ s, lat, i, x: p.x + p.nx * lat, z: p.z + p.nz * lat, y: (track.groundAt ? track.groundAt(i, lat, s) : p.h) + COIN.height, t: 0 }); }
  list.sort((a, b) => a.s - b.s); return list;
}
function coinMul(k) { return 1 + Math.min(COIN.max, k.coins || 0) * COIN.perCoin; }
// karts: [{k}]; returns [[kartIndex, coin]] for this tick's pickups. Window search on the s-sorted list.
function coinStep(coins, karts, track, dt) {
  const hits = [], L = track.L; if (!coins.length) return hits;
  for (const c of coins) if (c.t > 0) c.t -= dt;
  for (let j = 0; j < karts.length; j++) { const k = karts[j].k; if (k.respawnT > 0) continue; const s = track.S[k.idx].s;
    let lo = 0, hi = coins.length; const s0 = s - 3; while (lo < hi) { const m = (lo + hi) >> 1; if (coins[m].s < s0) lo = m + 1; else hi = m; }
    for (let q = 0; q < coins.length; q++) { const c = coins[(lo + q) % coins.length]; let ds = c.s - s; if (ds > L / 2) ds -= L; if (ds < -L / 2) ds += L; if (ds > 3) break; if (ds < -3 || c.t > 0) continue;
      if (Math.abs(c.lat - k.lat) < COIN.reach && Math.abs((k.y + 0.6) - c.y) < 1.8 && Math.hypot(c.x - k.x, c.z - k.z) < COIN.reach + 0.6) {
        c.t = COIN.respawn; if ((k.coins || 0) < COIN.max) k.coins = (k.coins || 0) + 1; k.speed += COIN.kick; hits.push([j, c]); } } }
  return hits;
}
function coinLose(k) { const n = Math.min(COIN.lose, k.coins || 0); k.coins = (k.coins || 0) - n; return n; }
if (typeof module !== 'undefined') module.exports = { COIN, buildCoins, coinStep, coinMul, coinLose };
