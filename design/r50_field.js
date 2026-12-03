// Round 50: the round-45 field probe with and without items. "In view" = a rival 4-70 m ahead of the player along the lap
// (on screen ahead in the chase camera), as design/r45_field.js. Same seeds with items off and on; the player uses items with
// the CPU rules. node design/r50_field.js [seeds] [kinds, comma list: bot,line]
const { race } = require('./r50_race.js');
const n = +(process.argv[2] || 8), kinds = (process.argv[3] || 'bot,line').split(',');
for (const kind of kinds) for (const it of [false, true]) { const rs = []; for (let s = 1; s <= n; s++) rs.push(race(s * 104729 + 17, kind, it));
  const m = f => rs.reduce((a, r) => a + f(r), 0) / rs.length;
  console.log(JSON.stringify({ kind, items: it, races: n, inViewPct: +m(r => r.inView).toFixed(1), byLapPct: [0, 1, 2].map(i => Math.round(m(r => r.byLap[i]))), near15Pct: Math.round(m(r => r.near15)), longestAloneS: +m(r => r.longestAloneS).toFixed(1),
    playerWins: rs.filter(r => r.place === 1).length, hitsPerRacer: +m(r => r.hitsMean).toFixed(2), playerHits: +m(r => r.hits[0]).toFixed(2), titlesPerRace: +m(r => r.titles).toFixed(2), titlesMax: Math.max(...rs.map(r => r.titles)), stuck: rs.reduce((a, r) => a + r.stuck, 0), respawns: rs.reduce((a, r) => a + r.resp, 0) })); }
