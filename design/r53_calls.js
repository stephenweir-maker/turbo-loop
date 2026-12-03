// Round 53: item draw calls per frame, round 50's item types against round 53's, on the SAME races (the 8-kart 3-lap races of
// design/r50_race.js, same seeds as design/r50_field.js). The item state says which types have something to draw each tick:
//   round 50: box (always: all 29 were always drawn), glove, flame (a glove or a flying Title Shot), title, donut (on the road or
//             held), tumble, crate, can, gong, ring (gong, slam, hover marker), aura, shimmer
//   round 53: box (only while an egg row is within 220 m of the player), glove + wing (a Ptero-Punch in flight, flying off for
//             0.9 s after its bop, or the carrier of a Nest Drop within 150 m), title, donut (on the road), barrel (held), tumble, crate, can, ring,
//             aura, leaf
// One instanced draw call per type in use, as game.html's itemDrawCalls(). node design/r53_calls.js [seeds=20]
const { race } = require('./r50_race.js'); const ITEMS = require('../items.js');
const n = +(process.argv[2] || 20), out = {};
for (const kind of ['bot', 'line']) { const A = [], B = [];
  for (let s = 1; s <= n; s++) { let canT = -9, flyT = -9;
    race(s * 104729 + 17, kind, true, { tick(I, K, f) { const t = f / 60, P = K[0], near = (x, z, d) => (x - P.x) ** 2 + (z - P.z) ** 2 < d * d;
      for (const e of I.events) { if (e.type === 'use' && (e.id === 'nitro' || e.id === 'nitro3') && near(K[e.j].x, K[e.j].z, 120)) canT = t;
        if ((e.type === 'hit' && e.item === 'glove' && near(K[e.j].x, K[e.j].z, 140)) || (e.type === 'pop' && e.what === 'glove' && near(e.x, e.z, 110)) || (e.type === 'block' && e.item === 'glove' && near(e.x, e.z, 90))) flyT = t; }
      const glove = I.proj.some(p => p.kind === 'glove'), title = I.proj.some(p => p.kind === 'title'), tflying = I.proj.some(p => p.kind === 'title' && p.phase === 'fly'), hover = I.proj.some(p => p.kind === 'title' && p.phase === 'hover'), tumble = I.proj.some(p => p.kind === 'tumble');
      const heldD = I.ks.some(k => k.held && k.slots[0] && k.slots[0].id === 'donut'), heldT = I.ks.some(k => k.held && k.slots[0] && k.slots[0].id === 'tumble'), traps = I.traps.length > 0;
      const crate = I.fx.some(x => x.kind === 'crate'), carrier = I.fx.some(x => x.kind === 'crate' && x.t / x.dur < 0.85 && near(K[x.j].x, K[x.j].z, 150)), gong = I.fx.some(x => x.kind === 'gong'), slam = I.fx.some(x => x.kind === 'slam'), armor = I.ks.some(k => k.armor > 0), ghost = I.ks.some(k => k.ghost > 0), can = t - canT < 0.8;
      const eggs = I.boxes.some(b => b.t <= 0.25 && near(b.x, b.z, 220)), ptero = glove || t - flyT < 0.9 || carrier;
      A.push(1 + glove + (glove || tflying) + title + (traps || heldD) + (tumble || heldT) + crate + can + gong + (gong || slam || hover) + armor + ghost);
      B.push(eggs + 2 * ptero + title + traps + heldD + (tumble || heldT) + crate + can + (gong || slam || hover) + armor + ghost); } }); }
  const st = a => { const q = a.slice().sort((x, y) => x - y); return { mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2), p99: q[Math.floor(q.length * 0.99)], max: q[q.length - 1] }; };
  let worse = 0; for (let i = 0; i < A.length; i++) if (B[i] > A[i]) worse++;
  out[kind] = { frames: A.length, round50: st(A), round53: st(B), framesWithMoreThanRound50: worse, shareMore: +(worse / A.length * 100).toFixed(2) + ' %' }; }
console.log(JSON.stringify(out, null, 1));
