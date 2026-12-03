// Round 53 tests: the dinosaur re-skin of the items. Names, callouts and art changed; the rules did not. Called from test.js.
module.exports = function (check, R) {
  const fs = require('fs'), path = require('path'), crypto = require('crypto'), ITEMS = require('./items.js'), ART = require('./itemart.js'), { THREE } = require('./design/mini3.js');
  // round 50's rules are pinned two ways: by fingerprints (below, taken from items_v1_pre_r53.js on 1 Dec 2026) and, where that backup file is
  // present (the working folder), by comparing with it directly. A clean copy of the project without the backups still runs every check.
  const sha = t => crypto.createHash('sha1').update(t).digest('hex').slice(0, 16), HAVE = fs.existsSync(path.join(__dirname, 'items_v1_pre_r53.js')), OLD = HAVE ? require('./items_v1_pre_r53.js') : ITEMS;
  const PIN = { tables: 'ba756945f2540b31', source: 'eb65f4811c93f8e3', scrap: '088583a1ee39f5e8' };
  const J = o => JSON.stringify(o, (k, v) => v === Infinity ? 'Infinity' : v);
  // ---- names, heroes and callouts (the producer's list)
  const WANT = { glove: ['Ptero-Punch', 'jawbreaker', 'Special delivery!'], title: ['Meteor', 'jawbreaker', 'METEOR INCOMING!'], supply: ['Nest Drop', 'ridge', 'Egg-cellent!'], nitro: ['Lava Nitro', 'clutch', 'Hot stuff, coming through!'],
    nitro3: ['Triple Lava Nitro', 'clutch', 'Hot stuff, coming through!'], donut: ['Tar Pit', 'noggin', 'Sticky situation!'], cloak: ['Camo Scales', 'talon', 'Gone to ground.'], charge: ['Stampede', 'bulwark', 'STAMPEDE!'], gong: ['Crest Call', 'reed', 'HOOOONK!'], tumble: ['Boulder', 'tex', 'Rock and roll!'] };
  let bad = 0; for (const id of ITEMS.IDS) { const I = ITEMS.INFO[id], w = WANT[id]; if (!w || I.name !== w[0] || I.hero !== w[1] || I.line !== w[2]) bad++; }
  check('r53 items: the ten dinosaur names, heroes and callouts (wrong entries)', bad, 0, 0);
  check('r53 items: warnings at the top: PTERO-PUNCH INCOMING!, METEOR INCOMING! (everyone), METEOR ON YOU! (the target)', ITEMS.INFO.glove.warn === 'PTERO-PUNCH INCOMING!' && ITEMS.INFO.title.line === 'METEOR INCOMING!' && ITEMS.INFO.title.warn === 'METEOR ON YOU!' ? 1 : 0, 1, 1);
  const RA = require('./racers.js'), txt = ITEMS.IDS.map(id => [ITEMS.INFO[id].name, ITEMS.INFO[id].hero, ITEMS.INFO[id].line, ITEMS.INFO[id].warn || ''].join(' ')).join(' | '); /* what is shown (the ids stay round 50's) */
  check('r53 items: every item hero is one of the eight dinosaur racers', ITEMS.IDS.every(id => RA.RACER_IDS.includes(ITEMS.INFO[id].hero)) ? 1 : 0, 1, 1);
  check('r53 items: no old item or animal names left in the item table', /Glove|Title Shot|Supply|Donut|Cloak|Full Charge|Gong|Tumbleweed|haymaker|moss|nova|dunkley|fennec|bristle|thistle|dusty/i.test(txt) ? 0 : 1, 1, 1);
  check('r53 items: callouts are short (longest, characters)', Math.max(...ITEMS.IDS.map(id => ITEMS.INFO[id].line.length), ITEMS.INFO.glove.warn.length, ITEMS.INFO.title.warn.length), 5, 26);
  // ---- the rules are round 50's, exactly: ids and their order, odds tables, every tuning value, and the logic's source text
  const tables = I => J([I.IDS, I.ODDS, I.IT, I.STRONG, I.WEAK, I.SHIELD, I.BACK_ROW]);
  check('r53 items: ids, odds tables and every tuning value match the round 50 fingerprint', sha(tables(ITEMS)) === PIN.tables && sha(tables(OLD)) === PIN.tables ? 1 : 0, 1, 1);
  check('r53 items: ids and their order unchanged (the odds roll walks them in order)', J(ITEMS.IDS) === J(OLD.IDS) && ITEMS.IDS.join() === 'glove,title,supply,nitro,nitro3,donut,cloak,charge,gong,tumble' ? 1 : 0, 1, 1);
  check('r53 items: odds tables identical to round 50 (player and CPU, every row and weight)', J(ITEMS.ODDS) === J(OLD.ODDS) ? 1 : 0, 1, 1);
  check('r53 items: every tuning value identical to round 50 (speeds, radii, timings, CPU rules)', J(ITEMS.IT) === J(OLD.IT) && J(ITEMS.STRONG) === J(OLD.STRONG) && J(ITEMS.WEAK) === J(OLD.WEAK) && J(ITEMS.SHIELD) === J(OLD.SHIELD) && ITEMS.BACK_ROW === OLD.BACK_ROW ? 1 : 0, 1, 1);
  const body = f => { const s = fs.readFileSync(path.join(__dirname, f), 'utf8'); return s.slice(s.indexOf('const STRONG = ')); };
  check('r53 items: the item logic source (everything after the name table) is byte-identical to round 50', sha(body('items.js')) === PIN.source && (!HAVE || body('items.js') === body('items_v1_pre_r53.js')) ? 1 : 0, 1, 1);
  check('r53 items: Triple Lava Nitro still has 3 charges, the others 1', ITEMS.IDS.every(id => (ITEMS.INFO[id].charges || 1) === (OLD.INFO[id].charges || 1)) ? 1 : 0, 1, 1);
  // the same seeded race gives the same outcome, tick for tick, with the old and the new file
  { const mk = (I) => { const SIM = require('./sim.js'), tr = SIM.buildCourse(), S = tr.S, N = S.length, K = []; for (let j = 0; j < 4; j++) { const k = SIM.createKart(tr), i = Math.round((2380 + j * 9) / tr.step) % N, p = S[i], lat = j % 2 ? 2 : -2; Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, y: tr.groundAt(i, lat, p.s), heading: p.a, travel: p.a, idx: i, prevS: p.s, lat, speed: 40 + j * 3, coins: 3 }); K.push(k); }
      const st = I.create(tr, 4, { cpu: [true, true, true, true], laps: 3 }), rnd = I.rng(4242), log = []; let g = 0; for (const id of ['glove', 'donut', 'tumble', 'gong']) I.give(st, g++, id);
      for (let f = 0; f < 60 * 14; f++) { for (const k of K) { SIM.stepKart(k, { accel: true, steer: 0, drift: false, analog: true }, tr, 1 / 60); k.events.length = 0; } for (const e of I.step(st, K, tr, 1 / 60, rnd, null)) log.push(f + ':' + e.type + ':' + (e.j == null ? '' : e.j) + ':' + (e.id || e.item || e.what || '')); }
      return { log: log.join('|'), n: log.length, stats: J(st.stats) }; };
    const a = mk(ITEMS), b = mk(OLD); check('r53 items: a seeded 14 s scrap gives the same events tick for tick as round 50 (events compared)', a.log === b.log && a.stats === b.stats && sha(a.log + a.stats) === PIN.scrap ? a.n : -1, 12, 9999); if (process.env.R53_PIN) console.log('PIN', sha(tables(OLD)), sha(body('items_v1_pre_r53.js')), sha(b.log + b.stats)); }
  // ---- art: one merged geometry per item type, 12 types as round 50, within the triangle budget, all numbers finite
  const IA = ART.buildItemArt(THREE, () => null), types = Object.keys(IA).filter(k => IA[k] && IA[k].geo);
  check('r53 art: 12 item types (one instanced draw call each), as round 50', types.length, 12, 12);
  check('r53 art: the types are box, glove, wing, title, donut, barrel, tumble, crate, can, ring, aura, leaf', types.slice().sort().join() === 'aura,barrel,box,can,crate,donut,glove,leaf,ring,title,tumble,wing' ? 1 : 0, 1, 1);
  let finite = 1, maxT = 0; for (const k of types) { const g = IA[k].geo; for (const a of ['position', 'normal', 'color']) for (const v of g.attributes[a].array) if (!isFinite(v)) finite = 0; maxT = Math.max(maxT, g.attributes.position.array.length / 9); }
  check('r53 art: every vertex, normal and colour is a finite number', finite, 1, 1); check('r53 art: triangles in the largest model', maxT, 100, 1600);
  check('r53 art: a prize egg in its nest (triangles; a row of nine is drawn at a time)', IA.box.geo.attributes.position.array.length / 9, 300, 900);
  { const g = IA.box.geo, P = g.attributes.position.array, C = g.attributes.color.array; let gold = 0, red = 0, green = 0, white = 0, eggN = 0, top = 0; for (let i = 0; i < P.length; i += 3) { top = Math.max(top, P[i + 1]); if (P[i + 1] < 0.62) continue; /* above the nest and its leaves */ eggN++; const r = C[i], gg = C[i + 1], b = C[i + 2]; if (r > 0.8 && gg > 0.5 && b < 0.6) gold++; else if (r > 0.6 && gg < 0.4) red++; if (gg > r && gg > b) green++; if (r > 0.9 && gg > 0.9 && b > 0.85) white++; }
    check('r53 art: the prize egg is gold with red speckles: no green and no white on the shell (never a white egg with green spots)', gold > eggN * 0.3 && red > eggN * 0.08 && green === 0 && white === 0 ? 1 : 0, 1, 1); check('r53 art: the egg stands about 1.5 m tall in its nest', top, 1.3, 1.75, 'm'); }
  const b1 = ART.buildItemArt(THREE, () => null).glove.geo.attributes.position.array; let same = 1; for (let i = 0; i < b1.length; i += 97) if (b1[i] !== IA.glove.geo.attributes.position.array[i]) same = 0;
  check('r53 art: building twice gives the same model (no randomness)', same, 1, 1);
  // ---- HUD icons: all ten draw, all different
  { const sig = {}; let ok = 1; for (const id of ITEMS.IDS) { const log = []; const g = new Proxy({}, { get(t, p) { if (p === 'createLinearGradient' || p === 'createRadialGradient') return () => ({ addColorStop() {} }); return (...a) => { log.push(String(p) + a.map(v => typeof v === 'number' ? v.toFixed(1) : '').join(',')); }; }, set(t, p, v) { log.push(String(p) + '=' + (typeof v === 'string' ? v : '')); return true; } });
      try { ART.drawItemIcon(g, id, 100); } catch (e) { ok = 0; } const fills = log.filter(l => l.startsWith('fill')).length; if (fills < 4) ok = 0; sig[id] = log.join(';'); }
    check('r53 icons: all ten HUD icons draw (4+ filled shapes each)', ok, 1, 1); check('r53 icons: ten different icons (Triple Lava Nitro is three canisters)', new Set(Object.values(sig)).size, 10, 10); }
  // ---- Camo Scales: the camouflage is added to a material's shader, keyed so r128 compiles it apart from the plain material
  { const m = ART.camoMaterial({}), sh = { vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n}', fragmentShader: '#include <common>\nvoid main() {\n#include <color_fragment>\n}' }; m.onBeforeCompile(sh);
    check('r53 camo: the leafy camouflage is written into the vertex and fragment shader', /vCamoP = position/.test(sh.vertexShader) && /varying vec3 vCamoP/.test(sh.fragmentShader) && /diffuseColor\.rgb = mix/.test(sh.fragmentShader) ? 1 : 0, 1, 1); }
  // ---- game.html: old names gone from what the player reads; the results screen hides the race HUD
  const html = fs.readFileSync(path.join(__dirname, 'game.html'), 'utf8');
  check('r53 page: no old item names in the page text or callouts', /TITLE SHOT|GLOVE INCOMING|Knuckle sandwich|Punch it!|Pull over!|Gone dark|CHAAARGE|GONNNG|Yee-haw|donut or tumbleweed/.test(html) ? 0 : 1, 1, 1);
  check('r53 page: the results screen hides the race HUD (body.res) and callouts are dropped while it is up', /body\.res \.hud,body\.res #mini,body\.res #pauseBtn,body\.res #touch\{visibility:hidden\}/.test(html) && /if \(RES_ON \|\|/.test(html) ? 1 : 0, 1, 1);
  check('r53 docs: ITEMS.md uses the dinosaur names and racers (no old names)', (() => { const d = fs.readFileSync(path.join(__dirname, 'ITEMS.md'), 'utf8'); return /Ptero-Punch/.test(d) && /Triple Lava Nitro/.test(d) && /Crest Call/.test(d) && !/Haymaker|Major Moss|Nova\b|Dunkley|Fennec|Bristle|Thistle|Dusty/.test(d) ? 1 : 0; })(), 1, 1);
};
