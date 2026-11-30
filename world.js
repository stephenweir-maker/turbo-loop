// ================= KNOCKOUT COVE (round 48; was Gull Cove, rework 2): the world around the course =================
// Round 48: the same harbour town dressed for Haymaker's fight night (gold and red, posters, ring ropes, the ring-walk gantry with its
// bell, a boxing ring in the piazza, a giant glove in the harbour, the champion's belt on the aqueduct, searchlights, festoon lights)
// under a golden-hour sky. The course itself (road, heights, walls, collision, pads, coins, hazards) is unchanged.
// Built from the reference study of Mario Kart 8's Toad Harbor and Mario Kart World's Salty Salty
// Speedway: a sunny Mediterranean harbour town with sandstone buildings right at the road edge, stone-slab
// and terracotta streets, bunting strung overhead, arches and canal bridges, then the cliff road to the
// lighthouse, the sea cave, the glide over the bay, the beach boardwalk and the causeway bridge.
const S = track.S, N = track.N, F = track.feat, FM = F.marks, AT = FM.at;
const sIdx = s => Math.round((((s % track.L) + track.L) % track.L) / track.step) % N;
let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
for (const p of S) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); }
const CX = (minX + maxX) / 2, CZ = (minZ + maxZ) / 2, RX = (maxX - minX) / 2 + 60, RZ = (maxZ - minZ) / 2 + 60;
const CAVE0 = AT(20, 0) - 4, CAVE1 = FM.lip - 1;
// zones along the lap (s ranges); the promenade wraps round the start line
const Z = [['town', AT(1, 20), AT(5, -10)], ['piazza', AT(5, -10), AT(6, 20)], ['town', AT(6, 20), AT(8, 10)], ['canal', AT(8, 10), AT(10, 10)], ['hill', AT(10, 10), AT(15, 0)], ['cliff', AT(15, 0), AT(18, 0)], ['headland', AT(18, 0), AT(20, 0)], ['cave', AT(20, 0), FM.lip], ['air', FM.lip, FM.land], ['beach', FM.land, AT(26, 0)], ['causeway', AT(26, 0), AT(27, 0)]];
function zoneOf(s) { s = ((s % track.L) + track.L) % track.L; for (const z of Z) if (s >= z[1] && s < z[2]) return z[0]; return 'prom'; }
const ZI = new Array(N); for (let i = 0; i < N; i++) ZI[i] = zoneOf(S[i].s);
const inCaveS = s => s > CAVE0 && s < CAVE1;
// round 49: the sea window, a little past halfway through the cave on the sea side (right): three arches in the wall onto a grotto
// pool lit by daylight through a sea arch (the arches start where the rock between the two lanes ends, so both lanes see them)
const GROT = { s0: AT(21, 12), s1: AT(21, 12) + 34, bb: null };
const grotOpen = s => s > GROT.s0 && s < GROT.s1 && !(s > GROT.s0 + 10 && s < GROT.s0 + 12) && !(s > GROT.s0 + 22 && s < GROT.s0 + 24); // three 10 m arches, 2 m rock pillars
{ let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let s = GROT.s0 - 16; s <= GROT.s1 + 16; s += 2) { const p = S[sIdx(s)]; for (const o of [p.wr - 2, p.wr + 24]) { const x = p.x + p.nx * o, z = p.z + p.nz * o; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } } GROT.bb = [x0 - 8, x1 + 8, z0 - 8, z1 + 8]; }
const TOWNY = { prom: 1, town: 1, piazza: 1, canal: 1 };
function smoothstep(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function col(h) { return new THREE.Color(h); }
const SH = (m, cast, recv) => { m.castShadow = !!cast; m.receiveShadow = recv !== false; return m; };
// ---- geometry helpers: merge coloured parts into one geometry so repeated props are one draw call
function part(geo, color, mat) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (mat) g.applyMatrix4(mat);
  const c = col(color), n = g.attributes.position.count, cs = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { cs[i * 3] = c.r; cs[i * 3 + 1] = c.g; cs[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(cs, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g;
}
function merge(parts) {
  if (!parts.every(g => ArrayBuffer.isView(g.attributes.position.array))) return new THREE.BufferGeometry(); // test stub
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { if (!g.attributes.normal) g.computeVertexNormals(); P.set(g.attributes.position.array, o * 3); Nn.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3)); return out;
}
const MX = (x, y, z, ry, sx, sy, sz, rx, rz) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); o.scale.set(sx || 1, sy || 1, sz || 1); o.updateMatrix(); return o.matrix.clone(); };
const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
function instanced(geo, list, mat, colors, cast, animated) {
  // Static sets are split into 300 m chunks, each with a bounding sphere around its own instances, so three.js can
  // skip the chunks outside the view (and outside the sun's shadow box) instead of drawing every instance of every set
  // every frame (r128 InstancedMesh is never culled by default). Animated sets (crowds, boats) stay one mesh.
  const mk = (L, C) => { const im = new THREE.InstancedMesh(geo, mat || vcMat, Math.max(1, L.length)); const d = new THREE.Object3D();
    L.forEach((t, j) => { d.position.set(t[0], t[1], t[2]); d.rotation.set(0, t[3] || 0, 0); const sc = t[4] || 1; d.scale.set(t[5] || sc, t[6] || sc, t[7] || sc); d.updateMatrix(); im.setMatrixAt(j, d.matrix); if (C) im.setColorAt(j, C[j]); });
    if (!L.length) im.count = 0; SH(im, cast !== false, true); scene.add(im); return im; };
  if (animated || list.length < 48 || !THREE.Sphere) return mk(list, colors);
  if (!geo.boundingSphere) geo.computeBoundingSphere(); const gr = geo.boundingSphere ? geo.boundingSphere.radius + Math.hypot(geo.boundingSphere.center.x, geo.boundingSphere.center.y, geo.boundingSphere.center.z) : 10;
  const cells = new Map(); list.forEach((t, j) => { const k = Math.floor(t[0] / 300) + ',' + Math.floor(t[2] / 300); let c = cells.get(k); if (!c) cells.set(k, c = { L: [], C: colors ? [] : null }); c.L.push(t); if (colors) c.C.push(colors[j]); });
  let first = null;
  for (const c of cells.values()) { const g = geo.clone(); let cx = 0, cy = 0, cz = 0, ms = 1; for (const t of c.L) { cx += t[0]; cy += t[1]; cz += t[2]; ms = Math.max(ms, t[4] || 1, t[5] || 0, t[6] || 0, t[7] || 0); } cx /= c.L.length; cy /= c.L.length; cz /= c.L.length;
    let r = 0; for (const t of c.L) r = Math.max(r, Math.hypot(t[0] - cx, t[1] - cy, t[2] - cz)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), r + gr * ms + 1);
    const im = new THREE.InstancedMesh(g, mat || vcMat, c.L.length); const d = new THREE.Object3D();
    c.L.forEach((t, j) => { d.position.set(t[0], t[1], t[2]); d.rotation.set(0, t[3] || 0, 0); const sc = t[4] || 1; d.scale.set(t[5] || sc, t[6] || sc, t[7] || sc); d.updateMatrix(); im.setMatrixAt(j, d.matrix); if (c.C) im.setColorAt(j, c.C[j]); });
    im.frustumCulled = true; SH(im, cast !== false, true); scene.add(im); if (!first) first = im; }
  return first;
}
// round 46: small static prop sets baked into ONE merged vertex-coloured mesh (one draw call for the whole set, instead of an
// InstancedMesh split into 300 m chunks); list items as for instanced(): [x, y, z, ry, scale, sx, sy, sz]; colours multiply
// the geometry's own vertex colours the way an instance colour does
function bakeSet(geo, list, mat, colors, cast) { if (!list.length) return null; const base = geo.index ? geo.toNonIndexed() : geo, parts = [];
  list.forEach((t, j) => { const g = base.clone(); const sc = t[4] || 1; g.applyMatrix4(MX(t[0], t[1], t[2], t[3] || 0, t[5] || sc, t[6] || sc, t[7] || sc)); const n = g.attributes.position.count, cs = new Float32Array(n * 3), bc = g.attributes.color ? g.attributes.color.array : null, c = colors ? colors[j] : null;
    for (let i = 0; i < n; i++) { cs[i * 3] = (bc ? bc[i * 3] : 1) * (c ? c.r : 1); cs[i * 3 + 1] = (bc ? bc[i * 3 + 1] : 1) * (c ? c.g : 1); cs[i * 3 + 2] = (bc ? bc[i * 3 + 2] : 1) * (c ? c.b : 1); }
    g.setAttribute('color', new THREE.BufferAttribute(cs, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); g.computeVertexNormals(); parts.push(g); });
  const m = new THREE.Mesh(merge(parts), mat || vcMat); SH(m, !!cast, true); scene.add(m); return m; }
// mesh builder for hand-made quads with world-scale UVs and optional vertex colours
function MB() { const b = { pos: [], uv: [], col: [], idx: [] }; b.quad = (a, c, d, e, uvs, cl) => { const o = b.pos.length / 3; for (const v of [a, c, d, e]) b.pos.push(v[0], v[1], v[2]); if (uvs) for (const u of uvs) b.uv.push(u[0], u[1]); else b.uv.push(0, 0, 1, 0, 1, 1, 0, 1); for (let q = 0; q < 4; q++) { const cc = cl || col(0xffffff); b.col.push(cc.r, cc.g, cc.b); } b.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  b.mesh = (mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); g.setIndex(b.idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); scene.add(m); return m; }; return b; }

let W_fountain = null; const W_umb = [], W_palms = [];
// ---------------- textures (all drawn in code) ----------------
const slabTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(3); g.fillStyle = '#9c8463'; g.fillRect(0, 0, w, h); const rows = 4; for (let y = 0; y < rows; y++) { const off = (y % 2) * 32; for (let x = -1; x < 4; x++) { const v = 176 + r() * 34 | 0; g.fillStyle = `rgb(${v},${v - 22 | 0},${v - 58 | 0})`; g.fillRect(x * 64 + off + 2, y * 64 + 2, 60, 60); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(120,95,60,${r() * 0.15})`; g.fillRect(x * 64 + off + r() * 60, y * 64 + r() * 60, 2, 2); } } } });
const tileTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(5); g.fillStyle = '#ead8bd'; g.fillRect(0, 0, w, h); const n = 16, t = w / n; const TC = ['#c96a45', '#cf7650', '#c2603f', '#d4805a', '#bd5c3c'];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const band = (x % 8 === 0) || (y % 8 === 0); g.fillStyle = band ? (r() < 0.5 ? '#d9c3a2' : '#cfb895') : TC[(r() * TC.length) | 0]; g.fillRect(x * t + 0.8, y * t + 0.8, t - 1.6, t - 1.6); }
  g.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 300; i++) g.fillRect(r() * w, r() * h, 2, 1); });
const asphaltTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5b5a62'; g.fillRect(0, 0, w, h); const r = rnd(11); for (let i = 0; i < 7000; i++) { const v = 70 + r() * 70 | 0; g.fillStyle = `rgba(${v},${v},${v + 6},.45)`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } });
const plankTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(7); for (let y = 0; y < 16; y++) { const v = r(); g.fillStyle = v < 0.33 ? '#c89a62' : v < 0.66 ? '#b98b55' : '#d4a873'; g.fillRect(0, y * 16, w, 15); g.fillStyle = 'rgba(90,60,30,.35)'; g.fillRect(0, y * 16 + 15, w, 1); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(100,70,40,.18)'; g.fillRect(r() * w, y * 16 + 2 + r() * 10, 30 + r() * 60, 1); } g.fillStyle = '#6a4a2a'; g.fillRect(20, y * 16 + 6, 3, 3); g.fillRect(w - 24, y * 16 + 6, 3, 3); } });
const waterTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1d8fa6'; g.fillRect(0, 0, w, h); const r = rnd(19); for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, l = 8 + r() * 22; g.strokeStyle = `rgba(230,255,255,${0.18 + r() * 0.35})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 4, x + l, y); g.stroke(); } });
const stoneTex = canvasTex(256, 128, (g, w, h) => { const r = rnd(23); g.fillStyle = '#9d8f7c'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) { const off = (y % 2) * 24; for (let x = -1; x < 6; x++) { const v = 215 + r() * 35 | 0; g.fillStyle = `rgb(${v},${v - 8 | 0},${v - 24 | 0})`; g.fillRect(x * 48 + off + 2, y * 32 + 2, 44, 28); } } });
const facadeTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let k = 0; k < 2; k++) { const x = 32 + k * 64; g.fillStyle = '#2f8f8a'; g.fillRect(x - 21, 34, 10, 46); g.fillRect(x + 11, 34, 10, 46); g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 38; y < 78; y += 5) { g.fillRect(x - 20, y, 8, 1); g.fillRect(x + 12, y, 8, 1); } g.fillStyle = '#334a5e'; g.fillRect(x - 10, 34, 20, 46); g.fillStyle = '#6f93b0'; g.fillRect(x - 8, 36, 7, 18); g.fillStyle = '#f7f1e6'; g.fillRect(x - 13, 80, 26, 4); } g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, 122, w, 6); });
const shopTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#3b5068'; g.fillRect(10, 30, 50, 98); g.fillRect(70, 30, 48, 98); g.fillStyle = '#9fd3e8'; g.fillRect(14, 34, 42, 60); g.fillRect(74, 34, 40, 60); g.fillStyle = '#6a4a2a'; g.fillRect(0, 0, w, 6); });
const roofTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#a84a2c'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#c85a36' : '#bd5332'; g.beginPath(); g.arc(x * 16 + (y % 2) * 8, y * 16 + 12, 8, Math.PI, 0); g.fill(); } });
const awnTex = canvasTex(64, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#e8283c'; g.fillRect(i * 8, 0, 8, h); } });
const awnTex2 = canvasTex(64, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#1f7fd6'; g.fillRect(i * 8, 0, 8, h); } });
const awnTex3 = canvasTex(64, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff3c4' : '#ffc21f'; g.fillRect(i * 8, 0, 8, h); } }); /* round 48: gold (was green) */

// ---------------- round 48: KNOCKOUT COVE fight-night prints, all in one canvas atlas ----------------
// Posters, street banners, lamp flags, the ring-walk gantry title, the gym sign, the belt plate, the ring's skirt and canvas and
// the billboard are drawn in code on one 1024 x 1024 canvas (original art: a bobcat in boxing gloves, fictional fight cards and
// times, no real brands). Every print is a quad in one of two merged meshes (lit prints, glowing signs): two draw calls for all.
const FN = { gold: '#ffc21f', red: '#e0262f', ink: '#17131f' }, FNS = {};
const FNA = canvasTex(1024, 1024, (g, W0, H0) => {
  const slot = (k, x, y, w, h) => { FNS[k] = [x, y, w, h]; };
  const fit = (txt, x, y, maxW, px, fill, stroke, lw, wt) => { let s = px; const set = () => { g.font = `${wt || 900} ${s}px sans-serif`; }; set(); while (s > 8 && g.measureText(txt).width > maxW) { s -= 1; set(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; if (stroke) { g.lineWidth = lw || 4; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(txt, x, y); } g.fillStyle = fill; g.fillText(txt, x, y); };
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const frame = (x, y, w, h, c, t) => { g.fillStyle = c; g.fillRect(x, y, w, t); g.fillRect(x, y + h - t, w, t); g.fillRect(x, y, t, h); g.fillRect(x + w - t, y, t, h); };
  // the champ: a bobcat (tufted ears, cheek ruffs) with its gloves up in guard; unit = head radius
  const champ = (cx, cy, s, body, glove, cuff, eye) => { g.save(); g.translate(cx, cy); g.scale(s, s); g.fillStyle = body;
    g.beginPath(); g.moveTo(-2.3, 3.4); g.quadraticCurveTo(-2.2, 1.4, -0.8, 1.0); g.lineTo(0.8, 1.0); g.quadraticCurveTo(2.2, 1.4, 2.3, 3.4); g.closePath(); g.fill(); g.fillRect(-0.5, 0.5, 1.0, 0.7);
    g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill();
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 0.8, -0.15); g.lineTo(sd * 1.5, 0.7); g.lineTo(sd * 0.62, 0.62); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(sd * 0.16, -0.84); g.lineTo(sd * 0.72, -1.42); g.lineTo(sd * 1.0, -0.38); g.closePath(); g.fill(); g.beginPath(); g.moveTo(sd * 0.62, -1.36); g.lineTo(sd * 0.76, -1.86); g.lineTo(sd * 0.82, -1.3); g.closePath(); g.fill(); } /* short tufted bobcat ears */
    if (eye) { g.fillStyle = eye; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 0.38, -0.08, 0.22, 0.09, sd * 0.35, 0, Math.PI * 2); g.fill(); } }
    for (const sd of [-1, 1]) { g.fillStyle = glove; g.beginPath(); g.ellipse(sd * 1.38, 0.5, 0.64, 0.74, sd * 0.3, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(sd * 0.92, 0.78, 0.24, 0.36, -sd * 0.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = cuff; g.fillRect(sd * 1.38 - 0.46, 1.12, 0.92, 0.34); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(sd * 1.22, 0.22, 0.17, 0.26, sd * 0.3, 0, Math.PI * 2); g.fill(); }
    g.restore(); };
  const glove = (cx, cy, s, c) => { g.save(); g.translate(cx, cy); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.ellipse(0, -0.2, 1, 1.15, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(-0.98, 0.18, 0.42, 0.64, -0.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(-0.85, 0.82, 1.7, 0.78); g.fillStyle = c; g.fillRect(-0.85, 1.06, 1.7, 0.12); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(0.35, -0.72, 0.25, 0.4, 0.4, 0, Math.PI * 2); g.fill(); g.restore(); };
  const bell = (cx, cy, s, c) => { g.save(); g.translate(cx, cy); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.moveTo(-1.2, 0.8); g.quadraticCurveTo(-1.05, -1.1, 0, -1.15); g.quadraticCurveTo(1.05, -1.1, 1.2, 0.8); g.closePath(); g.fill(); g.fillRect(-1.35, 0.72, 2.7, 0.28); g.beginPath(); g.arc(0, 1.2, 0.28, 0, Math.PI * 2); g.fill(); g.fillRect(-0.12, -1.55, 0.24, 0.45); g.restore(); };
  const belt = (cx, cy, s) => { g.save(); g.translate(cx, cy); g.scale(s, s); g.fillStyle = '#1d1a22'; g.fillRect(-2.6, -0.45, 5.2, 0.9); g.fillStyle = FN.gold; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 1.7, 0, 0.42, 0.5, 0, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.ellipse(0, 0, 1.15, 0.95, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = FN.red; g.beginPath(); g.ellipse(0, 0, 0.78, 0.62, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = FN.gold; g.beginPath(); g.arc(0, 0, 0.34, 0, Math.PI * 2); g.fill(); g.restore(); };
  const stack = (txt, x, y0, dy, px, fill, stroke) => { [...txt].forEach((ch, k) => fit(ch, x, y0 + k * dy, 60, px, fill, stroke, 4)); };
  g.fillStyle = FN.ink; g.fillRect(0, 0, W0, H0);
  // posters, 128 x 256 each: row A (x 0-511, y 0-255) and row B (y 256-511)
  const P = [
    (x, y) => { box(x, y, 128, 256, FN.ink); frame(x + 3, y + 3, 122, 250, FN.gold, 3); fit('KNOCKOUT COVE', x + 64, y + 22, 110, 17, FN.gold); fit('FIGHT NIGHT', x + 64, y + 46, 114, 25, FN.red, '#ffffff', 3); champ(x + 64, y + 118, 18, FN.gold, FN.red, '#ffffff', FN.ink); box(x + 8, y + 190, 112, 24, FN.red); fit('SAT · 8 PM', x + 64, y + 203, 106, 17, '#ffffff'); fit('THE PIAZZA', x + 64, y + 232, 106, 14, FN.gold, null, 0, 800); },
    (x, y) => { box(x, y, 128, 256, FN.gold); frame(x + 3, y + 3, 122, 250, FN.ink, 4); fit('HAYMAKER', x + 64, y + 28, 112, 27, FN.ink); champ(x + 64, y + 116, 19, FN.ink, FN.red, '#ffffff', FN.gold); fit('THE CHAMP', x + 64, y + 200, 114, 24, FN.red, FN.ink, 3); fit('UNDEFEATED', x + 64, y + 233, 106, 13, FN.ink, null, 0, 800); },
    (x, y) => { box(x, y, 128, 128, FN.red); box(x, y + 128, 128, 128, '#4caa3c'); fit('HAYMAKER', x + 64, y + 40, 112, 24, '#ffffff', FN.ink, 3); glove(x + 64, y + 86, 13, FN.gold); g.fillStyle = FN.gold; g.beginPath(); g.arc(x + 64, y + 128, 21, 0, Math.PI * 2); g.fill(); fit('VS', x + 64, y + 129, 34, 22, FN.ink); fit('MAJOR MOSS', x + 64, y + 178, 112, 22, '#ffffff', FN.ink, 3); fit('MAIN EVENT', x + 64, y + 226, 106, 15, FN.gold, FN.ink, 3); },
    (x, y) => { box(x, y, 128, 128, FN.red); box(x, y + 128, 128, 128, '#ff7f1e'); fit('HAYMAKER', x + 64, y + 40, 112, 24, '#ffffff', FN.ink, 3); glove(x + 64, y + 86, 13, FN.gold); g.fillStyle = FN.ink; g.beginPath(); g.arc(x + 64, y + 128, 21, 0, Math.PI * 2); g.fill(); fit('VS', x + 64, y + 129, 34, 22, FN.gold); fit('BRISTLE', x + 64, y + 178, 112, 24, '#ffffff', FN.ink, 3); fit('12 ROUNDS', x + 64, y + 226, 106, 15, FN.ink, null, 0, 900); },
    (x, y) => { box(x, y, 128, 256, FN.red); frame(x + 3, y + 3, 122, 250, FN.gold, 3); fit('TITLE FIGHT', x + 64, y + 30, 114, 23, '#ffffff', FN.ink, 3); belt(x + 64, y + 112, 22); fit('TONIGHT', x + 64, y + 186, 112, 27, FN.gold, FN.ink, 3); fit('KNOCKOUT COVE', x + 64, y + 228, 108, 14, '#ffffff', null, 0, 800); },
    (x, y) => { box(x, y, 128, 256, '#f6f1e6'); box(x, y, 128, 70, FN.red); fit('SOUTHPAW', x + 64, y + 24, 114, 22, '#ffffff'); fit('GYM', x + 64, y + 52, 112, 24, FN.gold, FN.ink, 3); glove(x + 64, y + 128, 30, FN.red); fit('GLOVES UP', x + 64, y + 200, 112, 21, FN.ink); fit('OPEN LATE', x + 64, y + 231, 106, 14, FN.red, null, 0, 800); },
    (x, y) => { box(x, y, 128, 256, FN.ink); frame(x + 3, y + 3, 122, 250, FN.red, 3); bell(x + 64, y + 72, 26, FN.gold); fit('DING DING!', x + 64, y + 142, 114, 25, FN.gold, FN.red, 3); fit('ROUND TWO!', x + 64, y + 176, 114, 22, '#ffffff'); fit('HAYMAKER', x + 64, y + 226, 106, 17, FN.red, '#ffffff', 2); },
    (x, y) => { box(x, y, 128, 128, FN.red); box(x, y + 128, 128, 128, '#ff4fae'); fit('HAYMAKER', x + 64, y + 40, 112, 24, '#ffffff', FN.ink, 3); glove(x + 64, y + 86, 13, FN.gold); g.fillStyle = FN.ink; g.beginPath(); g.arc(x + 64, y + 128, 21, 0, Math.PI * 2); g.fill(); fit('VS', x + 64, y + 129, 34, 22, '#ffffff'); fit('NOVA', x + 64, y + 178, 112, 28, '#ffffff', FN.ink, 3); fit('CO-MAIN EVENT', x + 64, y + 226, 106, 14, FN.ink, null, 0, 900); }];
  FNS.poster = []; P.forEach((f, k) => { const x = (k % 4) * 128, y = (k >> 2) * 256; f(x, y); FNS.poster.push([x, y, 128, 256]); });
  // street banners, 512 x 64: x 512-1023, y 0-255
  const BAN = [['KNOCKOUT COVE · FIGHT NIGHT', FN.red, '#ffffff', FN.gold], ['HAYMAKER · THE CHAMP', FN.ink, FN.gold, FN.red], ['TONIGHT · TITLE FIGHT', FN.gold, FN.ink, FN.red], ['DING DING! ROUND TWO!', FN.red, '#ffffff', FN.gold]];
  FNS.banner = []; BAN.forEach(([t, bg, fg, st], k) => { const x = 512, y = k * 64; box(x, y, 512, 64, bg); box(x, y, 512, 6, st); box(x, y + 58, 512, 6, st); glove(x + 34, y + 30, 14, st === FN.gold ? FN.gold : FN.red); glove(x + 478, y + 30, 14, st === FN.gold ? FN.gold : FN.red); fit(t, x + 256, y + 33, 400, 36, fg, bg === FN.gold ? null : FN.ink, 4); FNS.banner.push([x, y, 512, 64]); });
  // lamp-post flags, 64 x 256: x 512-767, y 256-511 (+ one more at x 832 in row E)
  const FL = [(x, y) => { box(x, y, 64, 256, FN.red); frame(x + 2, y + 2, 60, 252, FN.gold, 3); glove(x + 32, y + 38, 14, FN.gold); stack('CHAMP', x + 32, y + 86, 35, 30, FN.gold, FN.ink); },
    (x, y) => { box(x, y, 64, 256, FN.gold); frame(x + 2, y + 2, 60, 252, FN.ink, 3); champ(x + 32, y + 64, 10, FN.ink, FN.red, '#ffffff', FN.gold); stack('KO', x + 32, y + 150, 50, 46, FN.red, FN.ink); },
    (x, y) => { box(x, y, 64, 256, FN.ink); frame(x + 2, y + 2, 60, 252, FN.red, 3); stack('FIGHT', x + 32, y + 36, 46, 38, FN.gold, null); },
    (x, y) => { for (let q = 0; q < 8; q++) box(x + q * 8, y, 8, 256, q % 2 ? FN.gold : FN.red); box(x + 8, y + 70, 48, 120, FN.ink); fit('1', x + 32, y + 104, 44, 54, FN.gold); fit('ROUND', x + 32, y + 160, 46, 13, '#ffffff'); }];
  FNS.flag = []; FL.forEach((f, k) => { const x = 512 + k * 64, y = 256; f(x, y); FNS.flag.push([x, y, 64, 256]); });
  // the belt plate (256 x 256, on the strap's own red so its square edge disappears): x 768-1023, y 256-511
  { const x = 768, y = 256; box(x, y, 256, 256, '#b81e28'); g.fillStyle = '#9a6a10'; g.beginPath(); g.ellipse(x + 128, y + 128, 124, 104, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = FN.gold; g.beginPath(); g.ellipse(x + 128, y + 128, 116, 96, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#9a6a10'; g.lineWidth = 5; g.beginPath(); g.ellipse(x + 128, y + 128, 98, 80, 0, 0, Math.PI * 2); g.stroke(); g.fillStyle = FN.red; g.beginPath(); g.ellipse(x + 128, y + 128, 74, 60, 0, 0, Math.PI * 2); g.fill();
    champ(x + 128, y + 118, 14, FN.gold, '#ffffff', FN.gold, FN.red); fit('CHAMPION', x + 128, y + 42, 150, 22, FN.red); fit('KNOCKOUT COVE', x + 128, y + 214, 150, 17, FN.red); FNS.plate = [x, y, 256, 256]; }
  // the ring-walk gantry title and the gym sign, 512 x 128: row C (y 512-639)
  { const x = 0, y = 512; box(x, y, 512, 128, FN.ink); frame(x + 4, y + 4, 504, 120, FN.gold, 5); fit('KNOCKOUT COVE', x + 256, y + 56, 470, 74, FN.gold, FN.red, 7); fit('FIGHT NIGHT  ·  START  /  FINISH', x + 256, y + 106, 440, 18, '#ffffff', null, 0, 800); FNS.gantry = [x, y, 512, 128]; }
  { const x = 512, y = 512; box(x, y, 512, 128, FN.ink); frame(x + 4, y + 4, 504, 120, FN.red, 6); glove(x + 54, y + 62, 24, FN.red); glove(x + 458, y + 62, 24, FN.red); fit('SOUTHPAW GYM', x + 256, y + 66, 330, 64, FN.gold, FN.red, 5); FNS.gym = [x, y, 512, 128]; }
  // the ring backdrop (512 x 128, marquee bulbs round FIGHT NIGHT), the ring skirt and the crowd banner (512 x 64): row D (y 640-767)
  { const x = 0, y = 640; box(x, y, 512, 128, FN.ink); for (let q = 0; q < 40; q++) { const u = q / 40, px = x + 10 + u * 492; for (const py of [y + 10, y + 118]) { g.fillStyle = q % 2 ? FN.gold : '#fff2c0'; g.beginPath(); g.arc(px, py, 4, 0, Math.PI * 2); g.fill(); } } fit('FIGHT NIGHT', x + 256, y + 66, 470, 82, FN.gold, FN.red, 7); FNS.backdrop = [x, y, 512, 128]; }
  { const x = 512, y = 640; box(x, y, 512, 64, FN.red); box(x, y, 512, 5, FN.gold); box(x, y + 59, 512, 5, FN.gold); fit('KNOCKOUT COVE  ·  FIGHT NIGHT', x + 256, y + 33, 480, 34, FN.gold, FN.ink, 4); FNS.skirt = [x, y, 512, 64]; }
  { const x = 512, y = 704; box(x, y, 512, 64, FN.gold); box(x, y, 512, 5, FN.red); box(x, y + 59, 512, 5, FN.red); glove(x + 40, y + 30, 14, FN.red); glove(x + 472, y + 30, 14, FN.red); fit('GO HAYMAKER!', x + 256, y + 33, 380, 40, FN.red, FN.ink, 4); FNS.cheer = [x, y, 512, 64]; }
  // the billboard (512 x 256), the ring canvas (256 x 256), the gym's blade sign and a fifth flag (64 x 256), a roofline drop banner (128 x 256): row E (y 768-1023)
  { const x = 0, y = 768; box(x, y, 512, 256, FN.ink); frame(x + 5, y + 5, 502, 246, FN.gold, 6); box(x + 12, y + 12, 220, 232, FN.red); champ(x + 122, y + 118, 36, FN.gold, '#ffffff', FN.gold, FN.red);
    fit('HAYMAKER', x + 370, y + 62, 260, 58, FN.gold, FN.red, 5); fit('THE CHAMP', x + 370, y + 118, 260, 40, '#ffffff', FN.red, 4); fit('KNOCKOUT COVE', x + 370, y + 168, 260, 26, FN.gold); fit('FIGHT NIGHT · SAT 8 PM', x + 370, y + 210, 260, 20, '#ffffff', null, 0, 800); FNS.billboard = [x, y, 512, 256]; }
  { const x = 512, y = 768; box(x, y, 256, 256, '#e8e4d8'); g.fillStyle = FN.gold; g.beginPath(); g.arc(x + 128, y + 128, 92, 0, Math.PI * 2); g.fill(); g.fillStyle = FN.red; g.beginPath(); g.arc(x + 128, y + 128, 80, 0, Math.PI * 2); g.fill(); champ(x + 128, y + 116, 20, FN.gold, '#ffffff', FN.gold, FN.red); FNS.canvas = [x, y, 256, 256]; }
  { const x = 768, y = 768; box(x, y, 64, 256, FN.red); frame(x + 2, y + 2, 60, 252, FN.gold, 4); glove(x + 32, y + 44, 15, '#ffffff'); stack('GYM', x + 32, y + 112, 52, 44, FN.gold, FN.ink); FNS.blade = [x, y, 64, 256]; }
  { const x = 832, y = 768; box(x, y, 64, 256, FN.ink); for (let q = 0; q < 16; q++) box(x, y + q * 16, 64, 8, q % 2 ? FN.red : FN.ink); box(x + 6, y + 60, 52, 136, FN.gold); stack('KO', x + 32, y + 98, 54, 48, FN.ink, null); FNS.flag.push([x, y, 64, 256]); }
  { const x = 896, y = 768; box(x, y, 128, 256, FN.red); frame(x + 4, y + 4, 120, 248, FN.gold, 4); champ(x + 64, y + 104, 21, FN.gold, '#ffffff', FN.gold, FN.red); fit('HAYMAKER', x + 64, y + 206, 112, 24, '#ffffff', FN.ink, 3); fit('THE CHAMP', x + 64, y + 234, 100, 14, FN.gold, null, 0, 900); FNS.drop = [x, y, 128, 256]; }
});
// uv rectangle of an atlas slot, inset 1.5 px so mipmaps never bleed a neighbour in: [bottom-left, bottom-right, top-right, top-left]
const fnUV = r => { const x0 = (r[0] + 1.5) / 1024, x1 = (r[0] + r[2] - 1.5) / 1024, y0 = 1 - (r[1] + r[3] - 1.5) / 1024, y1 = 1 - (r[1] + 1.5) / 1024; return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; };
const fnLit = MB(), fnGlow = MB(); // lit prints (posters, banners, flags) and glowing signs (gantry title, gym sign, backdrop)
// a vertical print centred at c, facing the horizontal direction (fx, fz) (towards whoever reads it), w x h metres
function fnQuad(B, c, fx, fz, w, h, r, cl) { const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; const rx = fz, rz = -fx, hw = w / 2, hh = h / 2;
  B.quad([c[0] - rx * hw, c[1] - hh, c[2] - rz * hw], [c[0] + rx * hw, c[1] - hh, c[2] + rz * hw], [c[0] + rx * hw, c[1] + hh, c[2] + rz * hw], [c[0] - rx * hw, c[1] + hh, c[2] - rz * hw], fnUV(r), cl); }
// a flat print lying on a surface (the ring canvas): centre c, along (ax, az) for the print's up direction
function fnFlat(B, c, ax, az, w, h, r) { const l = Math.hypot(ax, az) || 1; ax /= l; az /= l; const rx = -az, rz = ax, hw = w / 2, hh = h / 2;
  B.quad([c[0] - rx * hw - ax * hh, c[1], c[2] - rz * hw - az * hh], [c[0] + rx * hw - ax * hh, c[1], c[2] + rz * hw - az * hh], [c[0] + rx * hw + ax * hh, c[1], c[2] + rz * hw + az * hh], [c[0] - rx * hw + ax * hh, c[1], c[2] - rz * hw + az * hh], fnUV(r)); }
const FN_BULBS = { start: [], piazza: [], town: [], hill: [], cliff: [], beach: [] }, FN_BC = [0xfff2c0, 0xffc21f, 0xffe08a, 0xff6a5a, 0xffffff].map(col); // festoon bulbs per region (one draw call each)
const FRONTS = []; // building fronts, for the posters and drop banners
const FN_AQ = { cross: [], P3: null, nx: 0, nz: 0, T: 3.2 }; // the aqueduct's road crossings (filled by the aqueduct), for the champion's belt
function mbGeo(b) { const g = new THREE.BufferGeometry(), P = [], C = []; for (const k of b.idx) { P.push(b.pos[k * 3], b.pos[k * 3 + 1], b.pos[k * 3 + 2]); C.push(b.col[k * 3], b.col[k * 3 + 1], b.col[k * 3 + 2]); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; } // an MB() builder as a mergeable part
// a "ghost" house: built as usual (so the town's random sequence, and every other house, stay exactly as before) and then removed
function FN_GHOST() { const B = [facadeB, roofB, shopB], L = [awnings[0], awnings[1], awnings[2], balc, wbox, wboxC, hsigns[0], hsigns[1], hsigns[2], hsigns[3], chim, FRONTS];
  const nb = B.map(b => [b.pos.length, b.uv.length, b.col.length, b.idx.length]), nl = L.map(a => a.length);
  return () => { B.forEach((b, k) => { b.pos.length = nb[k][0]; b.uv.length = nb[k][1]; b.col.length = nb[k][2]; b.idx.length = nb[k][3]; }); L.forEach((a, k) => { a.length = nl[k]; }); }; }
const FN_GYM = { s0: 50, s1: 72 }, FN_RING = { s0: 418, s1: 496, sc: 472 }; // the Southpaw Gym (promenade, left) and the boxing ring's plaza (piazza, left): no houses there
const FN_SIGNFAN = fanG => merge([fanG, part(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 4), 0x6a4a2a, MX(0.3, 2.35, 0)), part(new THREE.BoxGeometry(0.06, 0.62, 0.95), 0xffffff, MX(0.36, 3.1, 0))]); // a fan holding up a sign facing its local +x (the board takes the fan's colour)
const FN_FANS = [0xe0262f, 0xffc21f, 0xffffff, 0xe0262f, 0xffc21f, 0x17131f, 0x2a5bd8, 0x4caa3c, 0xff4fae, 0xff7f1e].map(col); // fight-night crowd: mostly Haymaker's gold and red, a few other racers' fans



// ---------------- sky: round 48, fight night at golden hour ----------------
// The sun sits low over the sea in the west-south-west (the side the light comes from): gold on that horizon, rose and violet
// higher up, and a deep evening blue on the far side, where the searchlights show best. The light itself (game.html) stays high
// enough to keep the road bright and readable; only its colour turned warm.
const SUN_AZ = (() => { const l = Math.hypot(-1500, 900); return [-1500 / l, 900 / l]; })();
scene.background = col(0x7a5f9e);
scene.fog = new THREE.Fog(0xe9b49a, 700, 2400);
{
  const g = new THREE.SphereGeometry(3000, 32, 16); const cols = []; const pos = g.attributes.position;
  const top = col(0x2c2c72), midF = col(0x7a68b8), midS = col(0xf08a74), horF = col(0xe9a3b4), horS = col(0xffc86a), glow = col(0xfff0b0);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / 3000, y = pos.getY(i) / 3000, z = pos.getZ(i) / 3000, hl = Math.hypot(x, z) || 1, az = (x * SUN_AZ[0] + z * SUN_AZ[1]) / hl;
    const k = smoothstep(-0.35, 1, az), hor = horF.clone().lerp(horS, k), mid = midF.clone().lerp(midS, k * 0.85);
    const c = y > 0.12 ? mid.clone().lerp(top, Math.min(1, (y - 0.12) / 0.55)) : hor.clone().lerp(mid, Math.max(0, y / 0.12));
    const sg = Math.max(0, az) ** 6 * Math.max(0, 1 - Math.abs(y - 0.18) / 0.35); c.lerp(glow, Math.min(0.75, sg)); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
  const sunT = canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,246,214,1)'); gr.addColorStop(0.2, 'rgba(255,214,130,1)'); gr.addColorStop(0.36, 'rgba(255,170,90,.45)'); gr.addColorStop(1, 'rgba(255,150,90,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunT, fog: false, depthWrite: false, transparent: true })); sunS.position.set(SUN_AZ[0] * 2650, 640, SUN_AZ[1] * 2650); sunS.scale.set(980, 980, 1); scene.add(sunS);
  const cloudT = canvasTex(256, 128, (c, w, h) => { const r = rnd(9); for (let i = 0; i < 14; i++) { const x = 40 + r() * 176, y = 50 + r() * 40, rr = 22 + r() * 30; const gr = c.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); } });
  const r = rnd(21), CC = [0xffb49a, 0xe7a8d8, 0xffcf9a, 0xc9a4e8].map(col);
  for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2, d = 900 + r() * 1300; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, fog: false, depthWrite: false, transparent: true, opacity: 0.85, color: CC[i % CC.length] })); s.position.set(CX + Math.cos(a) * d, 260 + r() * 340, CZ + Math.sin(a) * d); s.scale.set(420 + r() * 300, 170 + r() * 90, 1); scene.add(s); }
}

// ---------------- coastline, sea, terrain ----------------
// the north coast follows the clifftop road and the lighthouse turn a few metres past the parapet: a sheer drop to the sea
// round 46: the cliff edge is 3.5 m past the sea-side rail along the clifftop, the sweeper and the lighthouse turn (it was 9 m
// past a parapet, so the sea was out of sight); the lighthouse stands on a rocky point just outside the exit of its own turn,
// where the chase camera looks through most of the turn; the coast then runs down the west side of the headland meadow
const CLIFF_EDGE = 3.5, CLIFF0 = AT(15, -15), CLIFF1 = AT(17, 124);
const cliffEdgeAt = s => CLIFF_EDGE + 5.5 * (1 - smoothstep(AT(14, 140), CLIFF0, s));
const LH = (() => { const p = S[sIdx(AT(18, -2))]; const o = p.wr + 32; return { x: p.x + p.nx * o, z: p.z + p.nz * o }; })();
const CLIFFPTS = (() => { const out = []; for (let s = AT(14, 110); s <= CLIFF1; s += 6) { const i = sIdx(s), p = S[i]; const o = p.wr + cliffEdgeAt(s); out.push([p.x + p.nx * o, p.z + p.nz * o]); }
  const e = out[out.length - 1], a0 = Math.atan2(e[1] - LH.z, e[0] - LH.x); // round the point, seaward, then down the headland's west side
  for (let k = 1; k <= 9; k++) { const a = a0 - k * 0.42, R = 14 + 3 * Math.sin(k * 1.7); out.push([LH.x + Math.cos(a) * R, LH.z + Math.sin(a) * R]); }
  for (let s = AT(18, 40); s <= AT(18, 130); s += 15) { const i = sIdx(s), p = S[i]; const o = 50 + 4 * Math.sin(s * 0.05); out.push([p.x + p.nx * o, p.z + p.nz * o]); } return out; })();
const NCLIFF = (() => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of CLIFFPTS.slice(0, CLIFFPTS.length - 7)) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } return { x0: x0 - 20, x1: x1 + 30, z0: z0 - 160, z1: z1 + 6 }; })();
const LAND = [[-240, 12], [1700, 12], [1700, -870], [460, -870], ...CLIFFPTS, [-22, -620], [-60, -570], [-105, -510], [-122, -462], [-98, -425], [-82, -390], [-96, -332], [-140, -302], [-185, -318], [-218, -312], [-232, -300], [-229, -265], [-238, -205], [-248, -146], [-259, -87], [-262, -45], [-250, -5]]; // the beach: sand runs ~20 m from the boardwalk down to the water, so the waves visibly come in off the sea
const LAGOON = [[-136, -13], [-62, -13], [-56, -80], [-108, -96], [-142, -58]];
function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (((a[1] > z) !== (b[1] > z)) && (x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0])) c = !c; } return c; }
function segDist(P, x, z) { let m = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i]; const dx = b[0] - a[0], dz = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return m; }
function coastDist(x, z) { const land = inPoly(LAND, x, z) && !inPoly(LAGOON, x, z); const d = Math.min(segDist(LAND, x, z), segDist(LAGOON, x, z)); return land ? d : -d; }
const noise2 = (x, z) => Math.sin(x * 0.021 + Math.sin(z * 0.017) * 1.7) * Math.cos(z * 0.019 - x * 0.006) + 0.5 * Math.sin(x * 0.053 + z * 0.047);
const HEADP = (() => { const a = S[sIdx(AT(17, 80))], b = S[sIdx(AT(18, 60))]; return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }; })(); // the high ground round the lighthouse turn and the headland
const ROCK = { x: -25, z: -505 };
function baseH(x, z) {
  let h = 3.2 + noise2(x, z) * 1.2;
  h += smoothstep(430, 780, -z) * smoothstep(-60, 120, x) * 26;                        // hills rising to the north cliffs
  { const g = Math.exp(-((x - HEADP.x) ** 2 + (z - HEADP.z) ** 2) / (2 * 105 * 105)); h = h + (31.5 - h) * Math.min(1, g * 1.6); } // lighthouse point and headland: a level plateau at road height (the dive cuts down through it)
  { const g = Math.exp(-((x - LH.x) ** 2 + (z - LH.z) ** 2) / (2 * 16 * 16)); h = h + (30 - h) * Math.min(1, g * 1.4); } // the lighthouse point
  h += 52 * Math.exp(-((x - ROCK.x) ** 2 + (z - ROCK.z) ** 2) / (2 * 58 * 58));         // Gull Rock: the cave runs through it
  h += 13 * Math.exp(-((x - 90) ** 2 + (z + 330) ** 2) / (2 * 90 * 90)) + 8 * Math.exp(-((x + 70) ** 2 + (z + 200) ** 2) / (2 * 70 * 70));
  h += smoothstep(520, 1000, x) * 24;
  return h;
}
const RS = []; for (let i = 0; i < N; i += 3) if (!S[i].air) RS.push(i);
const HC = 40, rHash = new Map();
for (const i of RS) { const p = S[i]; const k = Math.floor(p.x / HC) + ',' + Math.floor(p.z / HC); if (!rHash.has(k)) rHash.set(k, []); rHash.get(k).push(i); }
function nearRoad(x, z, skipS) {
  const cx = Math.floor(x / HC), cz = Math.floor(z / HC); let best = -1, bd = 1e18;
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const L = rHash.get((cx + a) + ',' + (cz + b)); if (!L) continue; for (const i of L) { const p = S[i]; if (skipS != null && Math.abs(WRAPS(p.s - skipS)) < 70) continue; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } } }
  return best < 0 ? null : { i: best, d: Math.sqrt(bd) };
}
function WRAPS(d) { const L = track.L; d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; }
// round 49: under the cave's rock dome, Gull Rock is hollowed out behind the sea window so the grotto pool has room (visual only:
// the hollow is inside the dome, 1.5 m+ clear of its edge, and never under the road)
function terrainH(x, z) { const h = terrainH0(x, z); const B = GROT.bb; if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) return h;
  const nr = nearRoad(x, z); if (!nr) return h; const p = S[nr.i]; if (p.s < GROT.s0 - 14 || p.s > GROT.s1 + 14) return h; const lat = (x - p.x) * p.nx + (z - p.z) * p.nz; if (lat < p.wr - 1) return h;
  const k = Math.min(smoothstep(GROT.s0 - 14, GROT.s0 - 6, p.s), 1 - smoothstep(GROT.s1 + 6, GROT.s1 + 14, p.s), 1 - smoothstep(p.wr + 17.5, p.wr + 21.5, lat)); if (k <= 0) return h;
  const low = track.groundAt(nr.i, p.rr, p.s) - 4.5; return h + (Math.min(h, low) - h) * k; }
function terrainH0(x, z) {
  const cd = coastDist(x, z);
  if (cd < 0 && x > NCLIFF.x0 && x < NCLIFF.x1 && z > NCLIFF.z0 && z < NCLIFF.z1) return -7.5 - Math.min(4, -cd * 0.08); // round 46: the north cliffs drop straight into the sea
  let b = baseH(x, z);
  const shore = smoothstep(-16, b > 12 ? 4 : 26, cd);
  b = -7.5 + (b + 7.5) * shore;
  const nr = nearRoad(x, z);
  if (nr) {
    const p = S[nr.i]; const lat = (x - p.x) * p.nx + (z - p.z) * p.nz; const side = lat > 0 ? p.wr : p.wl;
    const cl = Math.max(-p.wl, Math.min(p.wr, lat));
    const rg = track.groundAt(nr.i, cl, p.s) - 0.6;
    const along = (x - p.x) * p.tx + (z - p.z) * p.tz; // beyond the end of a road (the cave mouth, the glide) the road stops shaping the ground
    const band = Math.max(Math.abs(lat) - side, Math.abs(along) - 2);
    if (p.s > CAVE0 - 3 && p.s < CAVE1 + 3 && band < 7) return Math.min(rg + 0.1, p.h - 1.2 + p.slope * cl); // under the cave: always below both lanes (the ledge is road, not ground)
    const flat = TOWNY[ZI[nr.i]] ? 34 : 6;           // town ground stays level with the street for a block
    const w = smoothstep(flat, flat + 26, band);
    if (nr.d < 160) return rg + 0.1 + (Math.max(b, cd > 0 ? -7.5 : b) - rg) * w;
  }
  return b;
}
function buildTerrain(x0, x1, z0, z1, st, dropInner) {
  const nx = Math.round((x1 - x0) / st) + 1, nz = Math.round((z1 - z0) / st) + 1;
  const pos = new Float32Array(nx * nz * 3), colA = new Float32Array(nx * nz * 3), H = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * st, z = z0 + j * st; let h = terrainH(x, z);
    if (dropInner && x > -500 && x < 640 && z > -980 && z < 200) { const m = Math.min(x + 500, 640 - x, z + 980, 200 - z); h -= m > 45 ? 40 : 1.5; }
    H[j * nx + i] = h; const o = (j * nx + i) * 3; pos[o] = x; pos[o + 1] = h; pos[o + 2] = z;
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b); idx.push(b, c, d); }
  const sand = col(0xf0dda8), wet = col(0xd2c08e), grass = col(0x7cc254), grass2 = col(0x62ad42), dry = col(0xb8c060), rock = col(0xc2ae94), rock2 = col(0x9c8a76), shallow = col(0x7fe3d4), deep = col(0x2685a8), pave = col(0xe2cfac);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, h = H[k], x = pos[k * 3], z = pos[k * 3 + 2];
    const hx = H[j * nx + Math.min(nx - 1, i + 1)] - H[j * nx + Math.max(0, i - 1)], hz = H[Math.min(nz - 1, j + 1) * nx + i] - H[Math.max(0, j - 1) * nx + i];
    const slope = Math.hypot(hx, hz) / (2 * st);
    let c;
    if (h < -0.4) c = shallow.clone().lerp(deep, Math.min(1, (-h - 0.4) / 6));
    else if (h < 1.6) c = wet.clone().lerp(sand, Math.min(1, (h + 0.4) / 1.2));
    else { const n = noise2(x * 3.1, z * 2.7); const g = grass.clone().lerp(grass2, 0.5 + 0.5 * n).lerp(dry, Math.max(0, n) * 0.35); c = h < 3 ? sand.clone().lerp(g, (h - 1.6) / 1.4) : g; }
    if (!dropInner && h > 1.2) { const nr = nearRoad(x, z); if (nr && TOWNY[ZI[nr.i]] && nr.d < 46) c = pave.clone().lerp(c, smoothstep(30, 46, nr.d)); } // paved town ground
    if (slope > 0.7 && h > 0.5) c = c.lerp(h > 18 ? rock : rock2, Math.min(1, (slope - 0.7) * 2.2));
    colA[k * 3] = c.r; colA[k * 3 + 1] = c.g; colA[k * 3 + 2] = c.b;
  }
  const uvA = new Float32Array(nx * nz * 2); for (let k = 0; k < nx * nz; k++) { uvA[k * 2] = pos[k * 3] / 9; uvA[k * 2 + 1] = pos[k * 3 + 2] / 9; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colA, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvA, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = SH(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: dropInner ? null : groundDetail })), false, true); scene.add(m); return m;
}
// soft detail on the ground: tufts and speckles so grass and sand are not flat paint
const groundDetail = canvasTex(256, 256, (g, w, h) => { const r = rnd(71); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 200 + r() * 55 | 0; g.fillStyle = `rgb(${v},${v},${v})`; const x = r() * w, y = r() * h; g.fillRect(x, y, 2 + r() * 3, 1 + r() * 2); } for (let i = 0; i < 380; i++) { g.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.4})`; g.lineWidth = 1.2; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 4 - r() * 4); g.stroke(); } });
buildTerrain(-500, 640, -980, 200, 6, false);
buildTerrain(-1900, 2100, -2400, 1400, 40, true);
const seaTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2aa3dc'; g.fillRect(0, 0, w, h); const r = rnd(17); for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h, l = 6 + r() * 18; g.strokeStyle = `rgba(255,255,255,${0.12 + r() * 0.3})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y); g.stroke(); } }, [120, 120]);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshPhongMaterial({ map: seaTex, color: 0xc4ecff, transparent: true, opacity: 0.82, shininess: 80, specular: 0x9fd9ff }));
sea.rotation.x = -Math.PI / 2; sea.position.set(CX, SIM.SEA_Y, CZ); sea.receiveShadow = true; scene.add(sea);
{ const r = rnd(4); for (let i = 0; i < 6; i++) { const a = Math.PI * (0.55 + r() * 0.9), d = 1500 + r() * 600; const m = new THREE.Mesh(new THREE.ConeGeometry(120 + r() * 160, 60 + r() * 90, 7), new THREE.MeshLambertMaterial({ color: 0x9cbfa8 })); m.position.set(CX + Math.cos(a) * d, 0, CZ + Math.sin(a) * d * 0.8 - 600); m.scale.y = 0.7; scene.add(m); } }
// the far coast: hazy hills ringing the bay with little white villages, so the horizon is not just sea (MK backgrounds are layered)
{ const r = rnd(301), parts = [], vill = [];
  for (let a = 0; a < Math.PI * 2; a += 0.11) { if (Math.sin(a * 1.7 + 1.1) > 0.55) continue; const d = 1750 + r() * 380, x = CX + Math.cos(a) * d, z = CZ + Math.sin(a) * d; const h = 110 + r() * 220, w = 150 + r() * 170;
    parts.push(part(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), r() < 0.5 ? 0x9cbca4 : 0xa9c6ae, MX(x, -6, z, r() * 6, w, h * 0.8, w * (0.7 + r() * 0.5))));
    if (r() < 0.55) for (let k = 0; k < 6; k++) { const u = (r() - 0.5) * w * 0.9, v = (r() - 0.5) * 40; vill.push([x + Math.cos(a + Math.PI / 2) * u - Math.cos(a) * (w * 0.45), 6 + r() * h * 0.25, z + Math.sin(a + Math.PI / 2) * u - Math.sin(a) * (w * 0.45) + v, r() * 6, 1, 9 + r() * 8, 7 + r() * 5, 9 + r() * 8]); } }
  scene.add(new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
  instanced(new THREE.BoxGeometry(1, 1, 1), vill, new THREE.MeshLambertMaterial({ color: 0xf4efe6 }), null, false); }

// ---------------- the road: surface per zone, kerbs, edge lines ----------------
const roadY = (i, lat) => track.groundAt(i, lat, S[i].s) - track.rampAt(S[i].s, lat);
// round 49: lanterns along both cave walls, one every 6 m on each side (the sides staggered 3 m), gold and red glass in turn like
// the fight-night bulbs outside; posts 0.12 m outside the wall line (the kart's body never reaches them), heads 1.5-2.1 m up. Their
// light is baked into the rock, the road and the verges round them (vertex colours), so they glow warm in pools.
const CAVE_LAMPS = [];
{ let n = 0; for (let s = CAVE0 + 5; s < CAVE1 - 3; s += 3, n++) { const sd = n % 2 ? 1 : -1; if (sd > 0 && s > GROT.s0 - 1.5 && s < GROT.s1 + 1.5) continue; // no lantern in front of the sea window's arches
  const i = sIdx(s), p = S[i], lat = sd > 0 ? p.wr + 0.12 : -p.wl - 0.12, red = ((n >> 1) % 2) === 1;
  CAVE_LAMPS.push({ s, sd, i, a: p.a, lat, x: p.x + p.nx * lat, y: roadY(i, sd > 0 ? p.rr : -p.rl), z: p.z + p.nz * lat, red, c: col(red ? 0xff4b36 : 0xffc84a) }); } }
const CAVE_WHITE = col(0xffffff); // (rows away from the cave: no lantern light, nothing to compute)
function caveLampLit(v, c) { for (const L of CAVE_LAMPS) { const dx = v[0] - L.x, dy = v[1] - (L.y + 1.8), dz = v[2] - L.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 64) continue; const w = 1.05 * Math.exp(-d2 / (2 * 2.7 * 2.7)); c.r += L.c.r * w; c.g += L.c.g * w; c.b += L.c.b * w; } return c; }
function strip(latFn, yOff, mat, opts) {
  opts = opts || {}; const tile = opts.tile || 4;
  const pos = [], uvs = [], cols = [], idx = []; let rows = 0;
  for (let i = 0; i <= N; i++) {
    const ii = i % N, p = S[ii]; const L = latFn(ii);
    for (let j = 0; j < L.length; j++) { const y = (opts.flatY ? opts.flatY(ii, L[j]) : roadY(ii, L[j])) + yOff; pos.push(p.x + p.nx * L[j], y, p.z + p.nz * L[j]); uvs.push(opts.uAcross ? j / (L.length - 1) : L[j] / tile, (i === N ? track.L : p.s) / tile); if (opts.color) { const c = opts.color(ii, j); cols.push(c.r, c.g, c.b); } }
    if (i < N) { const skip = opts.skip && (opts.skip(ii) || S[(ii + 1) % N].air); if (!skip) for (let j = 0; j < L.length - 1; j++) { const a = rows * L.length + j; idx.push(a, a + 1, a + L.length, a + 1, a + L.length + 1, a + L.length); } }
    rows++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); if (opts.color) g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
}
const notIn = (...zs) => i => S[i].air || !zs.includes(ZI[i]);
const LATS = p => [-p.rl, -p.rl * 0.5, -1.2, 0, 0.6, 1.0, (p.rr + 1.0) / 2, p.rr];
const M_ = (tex, c) => new THREE.MeshLambertMaterial({ map: tex, color: c || 0xffffff });
// cobbled streets: grey-brown setts laid in rows (like the harbour towns in the reference), clearly darker than the pavement
const settTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(29); g.fillStyle = '#4c4743'; g.fillRect(0, 0, w, h); const n = 16, sz = w / n;
  for (let y = 0; y < n; y++) { const off = (y % 2) * sz / 2; for (let x = -1; x <= n; x++) { const v = 112 + r() * 46 | 0, t = r() * 14 | 0; g.fillStyle = `rgb(${v + t},${v + (t >> 1)},${v - 6})`; const px = x * sz + off + 1, py = y * sz + 1; g.fillRect(px, py, sz - 2.2, sz - 2.2); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(px, py, sz - 2.2, 2); } } });
const canalOn = i => ZI[i] === 'canal' && S[i].s >= F.water[0].s0 && S[i].s <= F.water[0].s1; // the canal proper (the zone starts 100 m earlier, at the corner onto it)
strip(i => LATS(S[i]), 0, M_(settTex), { skip: i => notIn('prom', 'town', 'causeway', 'canal', 'hill')(i) || canalOn(i), tile: 4 }); // round 46: the cobbled town street carries on up the hill
{ const kerbStone = new THREE.MeshLambertMaterial({ color: 0xf7f4ee }); /* round 48: whiter (was 0xe9e2d3) so the kerb keeps its contrast under the warm evening light */ const townish = notIn('prom', 'town', 'piazza', 'canal');
  strip(i => [S[i].rr, S[i].rr + 0.45], 0.05, kerbStone, { skip: townish }); strip(i => [-S[i].rl - 0.45, -S[i].rl], 0.05, kerbStone, { skip: i => townish(i) || canalOn(i) });
  // start grid: chequered line across the road and white grid boxes behind it
  // start grid: white grid boxes behind the chequered line
  const gp = [];
  for (let k = 0; k < 6; k++) { const s = -8 - k * 7, i = sIdx(s), p = S[i], lat = (k % 2 ? 3.2 : -3.2); for (const [a, b, w2, d] of [[0, 1.6, 2.4, 0.2], [0, -1.6, 2.4, 0.2], [-1.2, 0, 0.2, 3.4]]) gp.push(part(new THREE.BoxGeometry(w2, 0.04, d), 0xffffff, MX(p.x + p.nx * (lat + a) + p.tx * b, roadY(i, lat) + 0.05, p.z + p.nz * (lat + a) + p.tz * b, -p.a + Math.PI / 2))); }
  scene.add(SH(new THREE.Mesh(merge(gp), vcMat), false, true)); }
strip(i => LATS(S[i]), 0, M_(tileTex), { skip: notIn('piazza'), tile: 4 });
strip(i => [0.6, (S[i].rr + 0.6) / 2, S[i].rr], 0, M_(settTex), { skip: i => !canalOn(i), tile: 4 });
strip(i => [-1.2, -0.3, 0.6], 0, M_(settTex), { skip: i => !canalOn(i), tile: 4 }); // under the canal wall (shows where the wall tapers in and out)
// round 46: the clifftop and the headland are a paved corniche (big grey-beige stone slabs) instead of a plain asphalt slab
const corniTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(191); g.fillStyle = '#6f6a62'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) { const off = (y % 2) * 32; for (let x = -1; x < 5; x++) { const v = 150 + r() * 40 | 0, t = r() * 10 | 0; g.fillStyle = `rgb(${v + t},${v + (t >> 1) - 4},${v - 14})`; g.fillRect(x * 64 + off + 2, y * 64 + 2, 60, 60);
  for (let k = 0; k < 50; k++) { g.fillStyle = `rgba(80,70,60,${r() * 0.18})`; g.fillRect(x * 64 + off + r() * 58, y * 64 + r() * 58, 2 + r() * 3, 2); } g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x * 64 + off + 2, y * 64 + 2, 60, 3); } } });
strip(i => LATS(S[i]), 0, M_(corniTex), { skip: notIn('cliff', 'headland'), tile: 4.5 });
{ const LC = p => [-p.rl, -p.rl + 1.3, -p.rl + 2.8, -p.rl * 0.5, -1.2, 0, 0.6, 1.0, (p.rr + 1.0) / 2, p.rr - 2.8, p.rr - 1.3, p.rr]; // round 49: the cave road (same plane, more points across) carries the lanterns' light
  strip(i => LC(S[i]), 0, new THREE.MeshLambertMaterial({ map: asphaltTex, color: 0xd6cabd, emissive: 0x2a2622, vertexColors: true }), { skip: notIn('cave'), tile: 6, color: (i, j) => { const p = S[i], l = LC(p)[j]; if (p.s < CAVE0 - 12 || p.s > CAVE1 + 12) return CAVE_WHITE; return caveLampLit([p.x + p.nx * l, roadY(i, l), p.z + p.nz * l], col(0xffffff)); } }); }
strip(i => LATS(S[i]), 0, M_(plankTex), { skip: notIn('beach'), tile: 5 });
// the canal lane: moving water, a little below the quay
const WATER_MID = sIdx((F.water[0].s0 + F.water[0].s1) / 2), waterY = (i, lat) => Math.min(roadY(i, lat), roadY(WATER_MID, lat)); // the water stays level; the slipways rise out of it
const canalWater = strip(i => [-S[i].wl, -S[i].rl * 0.5, -2.7, -1.2], 0.05, new THREE.MeshPhongMaterial({ map: waterTex, color: 0xcfeff4, transparent: true, opacity: 0.9, shininess: 120, specular: 0xe0f8ff }), { skip: i => !canalOn(i), tile: 9, flatY: waterY });
strip(i => [-S[i].wl, -S[i].rl * 0.5, -2.7, -1.2], -0.04, M_(settTex), { skip: i => !canalOn(i) || (S[i].s > F.water[0].s0 + 24 && S[i].s < F.water[0].s1 - 24), tile: 4 }); // cobbled slipways into and out of the canal
strip(i => [-S[i].wl, -1.2], -1.4, M_(slabTex, 0x7a9890), { skip: i => !canalOn(i), tile: 4 }); // canal bed
// edge lines on the asphalt, kerbs where the road opens out
const lineMat = new THREE.MeshLambertMaterial({ color: 0xf8f4ea });
strip(i => [S[i].rr - 0.75, S[i].rr - 0.4], 0.02, lineMat, { skip: notIn('cave') }); strip(i => [-S[i].rl + 0.4, -S[i].rl + 0.75], 0.02, lineMat, { skip: notIn('cave') });
const curbTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#e8283c'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#fff'; g.fillRect(0, h / 2, w, h / 2); });
const curbMat = new THREE.MeshLambertMaterial({ map: curbTex });
strip(i => [S[i].rr, S[i].rr + 1.2], 0.03, curbMat, { skip: notIn('hill', 'cliff', 'headland', 'beach'), tile: 3, uAcross: true }); strip(i => [-S[i].rl - 1.2, -S[i].rl], 0.03, curbMat, { skip: notIn('hill', 'cliff', 'headland', 'beach'), tile: 3, uAcross: true });
// pavement / verge between the road edge and the wall
const ZC = { prom: col(0xeadbbd), town: col(0xe6d4b2), piazza: col(0xeadbbd), canal: col(0xe6d4b2), hill: col(0x74bd4e), cliff: col(0x74bd4e), headland: col(0x74bd4e), cave: col(0x5d5349), air: col(0x74bd4e), beach: col(0xf0dca6), causeway: col(0xe3d6bd) };
const kerbW = i => ({ hill: 1.2, cliff: 1.2, headland: 1.2, beach: 1.2 })[ZI[i]] || 0;
{ const caveFloor = new THREE.MeshLambertMaterial({ map: asphaltTex, color: 0x8a7e70, emissive: 0x1e1a16, vertexColors: true }); const inCv = i => !(S[i].s > CAVE0 - 2.5 && S[i].s < CAVE1 + 2.5);
  const lit = (latFn, cl) => (i, j) => { const p = S[i], l = latFn(i)[j]; if (p.s < CAVE0 - 12 || p.s > CAVE1 + 12) return CAVE_WHITE; return caveLampLit([p.x + p.nx * l, roadY(i, cl(i, l)), p.z + p.nz * l], col(0xffffff)); }; // round 49: lantern light on the verges
  const vR = i => [S[i].rr, S[i].rr + 0.8, S[i].wr + 2.4], vL = i => [-S[i].wl - 2.4, -S[i].rl - 0.8, -S[i].rl];
  strip(vR, -0.03, caveFloor, { skip: inCv, tile: 6, flatY: (i, lat) => roadY(i, Math.min(lat, S[i].rr)), color: lit(vR, (i, l) => Math.min(l, S[i].rr)) });
  strip(vL, -0.03, caveFloor, { skip: inCv, tile: 6, flatY: (i, lat) => roadY(i, Math.max(lat, -S[i].rl)), color: lit(vL, (i, l) => Math.max(l, -S[i].rl)) }); }
strip(i => [S[i].rr + kerbW(i), Math.max(S[i].rr + kerbW(i) + 0.01, S[i].wr)], 0.012, vcMat, { skip: notIn('prom', 'town', 'piazza', 'canal', 'causeway', 'hill'), color: i => ZI[i] === 'hill' ? ZC.town : ZC[ZI[i]], flatY: (i, lat) => roadY(i, lat) });
strip(i => [Math.min(-S[i].rl - kerbW(i) - 0.01, -S[i].wl), -S[i].rl - kerbW(i)], 0.012, vcMat, { skip: i => notIn('prom', 'town', 'piazza', 'causeway', 'canal', 'hill')(i) || canalOn(i), color: i => ZI[i] === 'hill' ? ZC.town : ZC[ZI[i]], flatY: (i, lat) => roadY(i, lat) });

// grass verges on the hill, the cliff road and the headland: blades, clover and the odd daisy, not flat paint
{ const grassTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(97); g.fillStyle = '#62a845'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,110,40,.35)' : 'rgba(150,205,90,.35)'; const x = r() * w, y = r() * h; g.beginPath(); g.ellipse ? g.ellipse(x, y, 3 + r() * 5, 2 + r() * 3, r() * 3, 0, 7) : g.arc(x, y, 3, 0, 7); g.fill(); }
    g.lineWidth = 1.3; for (let i = 0; i < 1600; i++) { const x = r() * w, y = r() * h; g.strokeStyle = r() < 0.5 ? 'rgba(35,95,35,.55)' : 'rgba(170,220,110,.5)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 4); g.stroke(); }
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h; g.fillStyle = r() < 0.7 ? '#ffffff' : '#ffd23a'; g.fillRect(x, y, 2.5, 2.5); } });
  const grassM = M_(grassTex); const gz = notIn('cliff', 'headland');
  strip(i => [S[i].rr + kerbW(i), Math.max(S[i].rr + kerbW(i) + 0.01, S[i].wr)], 0.012, grassM, { skip: gz, tile: 5, flatY: (i, lat) => roadY(i, lat) });
  strip(i => [Math.min(-S[i].rl - kerbW(i) - 0.01, -S[i].wl), -S[i].rl - kerbW(i)], 0.012, grassM, { skip: gz, tile: 5, flatY: (i, lat) => roadY(i, lat) }); }
// beach verges: warm sand with grain and ripples (also the sand cut inside the beach corner)
{ const sandTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(83); g.fillStyle = '#e9cf96'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(255,245,215,.35)' : 'rgba(176,140,86,.28)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); } g.strokeStyle = 'rgba(190,150,95,.22)'; g.lineWidth = 2; for (let y = 8; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.06 + y) * 4); g.stroke(); } });
  // the sand follows the ground the karts actually drive on (the banked plane carried out to the wall), so on the
  // beach-corner sand cut karts no longer sink up to 1.8 m into a flat sand sheet
  const sandM = M_(sandTex); const fy = (i, lat) => roadY(i, Math.max(-S[i].wl, Math.min(S[i].wr, lat)));
  strip(i => [S[i].rr + 1.2, Math.max(S[i].rr + 1.21, S[i].wr), Math.max(S[i].rr + 1.22, S[i].wr + 1.5)], 0.012, sandM, { skip: notIn('beach'), tile: 6, flatY: fy });
  strip(i => [Math.min(-S[i].rl - 1.22, -S[i].wl - 1.5), Math.min(-S[i].rl - 1.21, -S[i].wl), -S[i].rl - 1.2], 0.012, sandM, { skip: notIn('beach'), tile: 6, flatY: fy }); }
// road decals: skid marks through the asphalt corners along the drift line (outside -> apex -> outside), zebra crossings in town
{ const skid = { pos: [], uv: [], col: [], idx: [] }, zeb = [];
  const quadStrip = (pts, w) => { for (let k = 0; k < pts.length - 1; k++) { const [x0, y0, z0, a0] = pts[k], [x1, y1, z1, a1] = pts[k + 1]; const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2; const o = skid.pos.length / 3;
    skid.pos.push(x0 - nx, y0, z0 - nz, x0 + nx, y0, z0 + nz, x1 + nx, y1, z1 + nz, x1 - nx, y1, z1 - nz); for (const a of [a0, a0, a1, a1]) { skid.col.push(a, a, a); skid.uv.push(0, 0); } skid.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  const asph = i => ZI[i] === 'hill' || ZI[i] === 'cliff' || ZI[i] === 'headland';
  let i = 0; while (i < N) { const k0 = S[i].curv; if (!asph(i) || Math.abs(k0) < 1 / 150) { i++; continue; } let j = i; while (j < N && asph(j) && Math.sign(S[j].curv) === Math.sign(k0) && Math.abs(S[j].curv) > 1 / 190) j++;
    const len = (j - i) * track.step; if (len > 35) { const sg = Math.sign(k0); for (const off of [-0.7, 0.7]) { const pts = []; for (let q = i; q <= j; q += 4) { const u = (q - i) / (j - i), p = S[q], inside = sg > 0 ? p.rr : -p.rl, outside = sg > 0 ? -p.rl : p.rr;
          const lat = outside * 0.55 * (1 - Math.sin(Math.PI * u)) + inside * 0.72 * Math.sin(Math.PI * u) + off; const a = 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.4)) ; pts.push([p.x + p.nx * lat, roadY(q, lat) + 0.025, p.z + p.nz * lat, a]); } quadStrip(pts, 0.28); } }
    i = Math.max(j, i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(skid.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(skid.col.map(v => v), 3)); g.setIndex(skid.idx); g.computeVertexNormals();
  // vertex colour carries the strength; the material darkens by blending black at that alpha (multiply-style)
  const sm = new THREE.MeshBasicMaterial({ color: 0x1a1a1e, transparent: true, opacity: 0.34, depthWrite: false }); scene.add(new THREE.Mesh(g, sm));
  for (const s of [AT(1, 26), AT(5, -14), AT(6, 26)]) { const i2 = sIdx(s), p = S[i2]; for (let lat = -p.rl + 0.8; lat < p.rr - 0.5; lat += 1.1) zeb.push(part(new THREE.BoxGeometry(0.55, 0.03, 3.2), 0xf4f1ea, MX(p.x + p.nx * lat, roadY(i2, lat) + 0.03, p.z + p.nz * lat, -p.a + Math.PI / 2))); }
  if (zeb.length) scene.add(SH(new THREE.Mesh(merge(zeb), vcMat), false, true)); }
// ---------------- walls by zone: stone parapets, retaining walls, sea walls, the boardwalk fence ----------------
// (in town the buildings themselves are the walls)
const WALLSTYLE = { town: [1.2, 1.2, 0xeadcc2], prom: [0, 1.0, 0xf0e4cc], piazza: [1.1, 1.1, 0xf0e4cc], canal: [1.2, 0, 0xe2d2b4], hill: [1.5, 1.5, 0xe4d4b8], cliff: [2.2, 0.45, 0xe4d4b8], headland: [0.95, 0.8, 0xe4d4b8], beach: [0, 0, 0], causeway: [1.0, 1.0, 0xeadcc2] };
const wallMat = new THREE.MeshLambertMaterial({ map: stoneTex, vertexColors: true, side: THREE.DoubleSide });
for (const side of [1, -1]) {
  const b = MB();
  for (let i = 0; i < N; i++) {
    const i2 = (i + 1) % N, p = S[i], q = S[i2]; if (p.air || q.air) continue; const st = WALLSTYLE[ZI[i]]; if (!st) continue;
    const hgt = side < 0 ? st[0] : st[1]; if (!hgt) continue;
    const o1 = side > 0 ? p.wr : -p.wl, o2 = side > 0 ? q.wr : -q.wl; if (Math.abs(o1) > 40) continue;
    const y1 = roadY(i, o1), y2 = roadY(i2, o2), th = 0.6 * side;
    const A = [p.x + p.nx * o1, y1 - 0.4, p.z + p.nz * o1], B = [q.x + q.nx * o2, y2 - 0.4, q.z + q.nz * o2], C = [q.x + q.nx * o2, y2 + hgt, q.z + q.nz * o2], D = [p.x + p.nx * o1, y1 + hgt, p.z + p.nz * o1];
    const E = [p.x + p.nx * (o1 + th), y1 + hgt, p.z + p.nz * (o1 + th)], G = [q.x + q.nx * (o2 + th), y2 + hgt, q.z + q.nz * (o2 + th)];
    const u1 = p.s / 3, u2 = (p.s + track.step) / 3, cc = col(st[2]);
    b.quad(A, B, C, D, [[u1, 0], [u2, 0], [u2, hgt / 1.5], [u1, hgt / 1.5]], cc);
    b.quad(D, C, G, E, [[u1, 0], [u2, 0], [u2, 0.3], [u1, 0.3]], cc.clone().multiplyScalar(1.08));
  }
  SH(b.mesh(wallMat), true, true);
}
let W_tram = null;
// the harbour tram: rails in the seafront lane of the promenade, end-of-line marks, overhead wire on poles outside the
// sea wall, and the tram itself (red and cream, a cab at each end, headlights, route board, pantograph). It moves in
// worldUpdate from the same tramAt() the sim collides with; its materials are named 'moving' so audit.js ignores it.
{
  const tm = F.trams[0]; const railM = new THREE.MeshLambertMaterial({ color: 0xa9b2bc }), sk = i => !(S[i].s > tm.s0 - 9 && S[i].s < tm.s1 + 9);
  for (const o of [-0.72, 0.72]) strip(i => [tm.lat + o - 0.07, tm.lat + o + 0.07], 0.018, railM, { skip: sk, tile: 4 });
  const endM = new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#1d2a44' : '#ffd23a'; g.beginPath(); g.moveTo(k * 16 - 64, 0); g.lineTo(k * 16 - 48, 0); g.lineTo(k * 16 + 16, h); g.lineTo(k * 16, h); g.fill(); } }) });
  for (const se of [tm.s0 - 8, tm.s1 + 8]) strip(i => [tm.lat - 1.3, tm.lat + 1.3], 0.022, endM, { skip: i => Math.abs(S[i].s - se) > 1.2, tile: 2 }); // painted end-of-line blocks (flat: nothing to hit)
  const parts = []; for (let s = tm.s0 - 6; s <= tm.s1 + 6; s += 24) { const i = sIdx(s), p = S[i], o = p.wr + 0.7, x = p.x + p.nx * o, z = p.z + p.nz * o, y = roadY(i, p.wr);
    parts.push(part(new THREE.CylinderGeometry(0.13, 0.16, 7.2, 8), 0x2f6f5e, MX(x, y + 3.6, z)));
    const ax = p.x + p.nx * (tm.lat + o) / 2, az = p.z + p.nz * (tm.lat + o) / 2; parts.push(part(new THREE.BoxGeometry(0.12, 0.12, o - tm.lat + 0.4), 0x2f6f5e, MX(ax, y + 7.0, az, 0, -p.a + Math.PI / 2 + Math.PI / 2, 0))); }
  scene.add(SH(new THREE.Mesh(merge(parts), vcMat), true, false));
  const wm = MB(); for (let s = tm.s0 - 6; s < tm.s1 + 6; s += 1) { const i = sIdx(s), j = sIdx(s + 1), p = S[i], q = S[j]; const a = [p.x + p.nx * tm.lat, roadY(i, tm.lat) + 6.95, p.z + p.nz * tm.lat], b = [q.x + q.nx * tm.lat, roadY(j, tm.lat) + 6.95, q.z + q.nz * tm.lat];
    wm.quad(a, b, [b[0], b[1] + 0.05, b[2]], [a[0], a[1] + 0.05, a[2]], null, col(0x333a40)); }
  wm.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  // the tram: built along +x, 13 m long, 2.7 m wide
  const g = new THREE.Group(), L = tm.len, Wd = tm.halfW * 2; const mv = m => { m.name = 'moving'; return m; };
  const winTex = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#f4ead2'; c.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { c.fillStyle = '#3a5a78'; c.fillRect(8 + k * 31, 12, 24, 34); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(10 + k * 31, 14, 8, 30); } c.fillStyle = '#d8343a'; c.fillRect(0, h - 8, w, 8); });
  const red = mv(new THREE.MeshLambertMaterial({ color: 0xd8343a })), cream = mv(new THREE.MeshLambertMaterial({ color: 0xf4ead2 })), dark = mv(new THREE.MeshLambertMaterial({ color: 0x2a2f36 })), win = mv(new THREE.MeshLambertMaterial({ map: winTex }));
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(SH(o, true)); return o; };
  add(new THREE.BoxGeometry(L - 1.2, 0.5, Wd - 0.5), dark, 0, 0.35, 0);
  add(new THREE.BoxGeometry(L, 1.15, Wd), red, 0, 1.15, 0);
  add(new THREE.BoxGeometry(L - 0.4, 1.4, Wd - 0.1), [cream, cream, cream, cream, win, win], 0, 2.4, 0);
  add(new THREE.BoxGeometry(L - 0.2, 0.3, Wd - 0.2), red, 0, 3.25, 0);
  add(new THREE.BoxGeometry(L - 2.5, 0.25, Wd - 0.9), cream, 0, 3.5, 0);
  for (const e of [-1, 1]) { add(new THREE.BoxGeometry(0.4, 2.4, Wd - 0.3), win, e * (L / 2 + 0.05), 1.95, 0);
    for (const sd of [-0.85, 0.85]) add(new THREE.SphereGeometry(0.2, 10, 8), mv(new THREE.MeshBasicMaterial({ color: 0xfff3b0 })), e * (L / 2 + 0.22), 1.05, sd);
    const rb = add(new THREE.BoxGeometry(0.1, 0.45, 1.7), mv(new THREE.MeshBasicMaterial({ map: canvasTex(128, 32, (c, w, h) => { c.fillStyle = '#1d2a44'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23a'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.fillText('1 KNOCKOUT COVE', w / 2, 21); }) })), e * (L / 2 + 0.15), 3.05, 0); rb.rotation.y = e > 0 ? Math.PI / 2 * 0 : Math.PI; }
  for (const e of [-1, 1]) add(new THREE.BoxGeometry(2.2, 0.6, Wd - 0.6), dark, e * (L / 2 - 2.4), 0.3, 0);
  { const pg = add(new THREE.BoxGeometry(0.08, 1.6, 0.08), dark, 0, 4.3, 0); pg.rotation.z = 0.5; const pg2 = add(new THREE.BoxGeometry(0.08, 1.6, 0.08), dark, 0, 4.3, 0); pg2.rotation.z = -0.5; add(new THREE.BoxGeometry(0.3, 0.08, 1.6), dark, 0, 5.0, 0); }
  scene.add(g); W_tram = { g, tm };
}
// promenade: crowd barriers dressed in sponsor banners on the left wall line (the crowd used to stand 1.2 m behind an
// invisible wall), a white top rail and little feet
{
  const bTex = canvasTex(512, 64, (g, w, h) => { const B = [['FIGHT NIGHT', '#e0262f', '#ffffff'], ['TURBO TYRES', '#17131f', '#ffc21f'], ['HAYMAKER', '#ffc21f', '#17131f'], ['SOUTHPAW GYM', '#2a5bd8', '#ffffff']]; /* round 48: fight-night sponsors */
    B.forEach(([t, bg, fg], k) => { g.fillStyle = bg; g.fillRect(k * 128, 0, 128, h); g.fillStyle = fg; let fs = 21; g.font = `bold ${fs}px sans-serif`; while (fs > 10 && g.measureText(t).width > 118) { fs--; g.font = `bold ${fs}px sans-serif`; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, k * 128 + 64, h / 2 + 1); });
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5); });
  const bb = MB(), rl = MB(), feet = []; let u = 0;
  for (let i = 0; i < N; i++) { const i2 = (i + 1) % N, p = S[i], q = S[i2]; if (ZI[i] !== 'prom' || ZI[i2] !== 'prom' || p.air) continue; const o1 = -p.wl - 0.05, o2 = -q.wl - 0.05;
    const P = (pp, ii, o, h) => [pp.x + pp.nx * o, roadY(ii, o) + h, pp.z + pp.nz * o], u1 = u, u2 = u + track.step / 24; u = u2;
    bb.quad(P(p, i, o1, 0.12), P(q, i2, o2, 0.12), P(q, i2, o2, 1.0), P(p, i, o1, 1.0), [[u1, 0], [u2, 0], [u2, 1], [u1, 1]], null);
    rl.quad(P(p, i, o1, 1.0), P(q, i2, o2, 1.0), P(q, i2, o2, 1.12), P(p, i, o1, 1.12), null, col(0xf4f7fb));
    if (i % 5 === 0) { const f = P(p, i, o1 - 0.2, 0); feet.push([f[0], f[1], f[2], -p.a, 1]); } }
  bb.mesh(new THREE.MeshLambertMaterial({ map: bTex, side: THREE.DoubleSide })); rl.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  instanced(new THREE.BoxGeometry(0.12, 0.14, 0.7), feet, new THREE.MeshLambertMaterial({ color: 0x9aa4b2 }), null, false);
}
// boardwalk fence (round 48: ring ropes): white posts with padded red and blue turnbuckle covers, three ropes (red, white, blue)
// on the wall line, at the heights the collision audit scans (the middle and bottom ropes), so the wall is never invisible
{
  const posts = [], pads = [], padC = [];
  for (let i = 0; i < N; i += 8) { const p = S[i]; if (ZI[i] !== 'beach') continue; for (const side of [1, -1]) { const o = side > 0 ? p.wr : -p.wl, q = [p.x + p.nx * o, roadY(i, o), p.z + p.nz * o, -p.a, 1]; posts.push(q); pads.push(q); padC.push(col(((i / 8) | 0) % 2 ? 0xe0262f : 0x2a5bd8)); } }
  instanced(merge([part(new THREE.CylinderGeometry(0.13, 0.15, 1.35, 6), 0xf6f3ec, MX(0, 0.67, 0))]), posts);
  instanced(merge([part(new THREE.BoxGeometry(0.34, 0.42, 0.34), 0xffffff, MX(0, 1.22, 0))]), pads, new THREE.MeshLambertMaterial({ vertexColors: true }), padC, false);
  for (const side of [1, -1]) { const rb = MB(); const RC = [[0.55, col(0x2a5bd8)], [0.9, col(0xf6f3ec)], [1.25, col(0xe0262f)]];
    for (let i = 0; i < N; i++) { const i2 = (i + 1) % N, p = S[i], q = S[i2]; if (ZI[i] !== 'beach' || p.air || q.air) continue; const o1 = side > 0 ? p.wr : -p.wl, o2 = side > 0 ? q.wr : -q.wl;
      for (const [hy, rc] of RC) rb.quad([p.x + p.nx * o1, roadY(i, o1) + hy - 0.05, p.z + p.nz * o1], [q.x + q.nx * o2, roadY(i2, o2) + hy - 0.05, q.z + q.nz * o2], [q.x + q.nx * o2, roadY(i2, o2) + hy + 0.05, q.z + q.nz * o2], [p.x + p.nx * o1, roadY(i, o1) + hy + 0.05, p.z + p.nz * o1], null, rc); }
    rb.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); }
}

// ---------------- round 46: the cliff edge along the clifftop, the sweeper and the lighthouse turn ----------------
// A low stone kerb wall with a white rail on the sea side, a strip of grass to the edge 3.5 m beyond, then the rock face
// straight down to the surf (the terrain beyond the coast line drops to the sea bed here), sea stacks and boats below.
// Everything is merged per material: verge 1, rail 1, posts 1 (instanced), rock face 1, surf 1, stacks 1.
{
  const inC = i => !(S[i].s >= CLIFF0 - 6 && S[i].s <= CLIFF1 + 4);
  const vergeTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(141); g.fillStyle = '#6cb04a'; g.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? 'rgba(40,110,40,.4)' : 'rgba(170,220,110,.4)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 2 + r() * 3); }
    for (let k = 0; k < 70; k++) { g.fillStyle = ['#ffffff', '#ffd23a', '#ff6aa8', '#b45cff'][(r() * 4) | 0]; g.fillRect(r() * w, r() * h, 2.5, 2.5); } });
  strip(i => [S[i].wr + 0.55, S[i].wr + cliffEdgeAt(S[i].s) + 0.3], 0.01, M_(vergeTex), { skip: inC, tile: 4, flatY: (i, lat) => roadY(i, S[i].rr + 1.2) });
  // white rail on the kerb wall: posts every 2.4 m (instanced) and two rails (vertical ribbons, so they never vanish edge-on)
  const posts = [], rail = MB(); const rc = col(0xf6f8fb);
  for (let s = CLIFF0; s < CLIFF1; s += 2.4) { const i = sIdx(s), p = S[i], o = p.wr + 0.3; posts.push([p.x + p.nx * o, roadY(i, p.rr + 1.2) + 0.45, p.z + p.nz * o, -p.a, 1]); }
  for (let s = CLIFF0; s < CLIFF1; s += 1) { const i = sIdx(s), j = sIdx(s + 1), p = S[i], q = S[j], o1 = p.wr + 0.3, o2 = q.wr + 0.3, y1 = roadY(i, p.rr + 1.2), y2 = roadY(j, q.rr + 1.2);
    for (const hy of [0.85, 1.25]) rail.quad([p.x + p.nx * o1, y1 + hy - 0.045, p.z + p.nz * o1], [q.x + q.nx * o2, y2 + hy - 0.045, q.z + q.nz * o2], [q.x + q.nx * o2, y2 + hy + 0.045, q.z + q.nz * o2], [p.x + p.nx * o1, y1 + hy + 0.045, p.z + p.nz * o1], null, rc); }
  rail.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  { const pg = new THREE.BoxGeometry(0.12, 0.85, 0.12); pg.translate(0, 0.42, 0); bakeSet(pg, posts, new THREE.MeshLambertMaterial({ vertexColors: true }), posts.map(() => col(0xf6f8fb))); }
  // the rock face: follows the coast line round the clifftop and the lighthouse point, from the top of the ground down into the sea
  const pts = CLIFFPTS.slice(0, CLIFFPTS.length - 7), face = { pos: [], col: [], idx: [] }, surf = MB(), r = rnd(151);
  const ROWS = [0, 0.12, 0.3, 0.55, 0.8, 1.0], RKC = [0xdcc6a2, 0xcdb592, 0xbfa684, 0xd6bf98].map(col), WET = col(0x7d6e5e), TOPG = col(0x6aa84a);
  let prevRow = -1;
  for (let k = 0; k < pts.length; k++) { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], tx = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(tx, tz) || 1;
    let nx = tz / tl, nz = -tx / tl; const x0 = pts[k][0], z0 = pts[k][1]; if (coastDist(x0 + nx * 4, z0 + nz * 4) > coastDist(x0 - nx * 4, z0 - nz * 4)) { nx = -nx; nz = -nz; } // seaward
    const nr = nearRoad(x0, z0), top = (nr && nr.d < 24 ? roadY(nr.i, S[nr.i].rr + 1.2) : terrainH(x0 - nx * 1.2, z0 - nz * 1.2)) + 0.02, bot = -3.2, row = face.pos.length / 3;
    for (let q = 0; q < ROWS.length; q++) { const f = ROWS[q], out = q === 0 ? 0 : f * 2.2 + 0.9 * Math.sin(k * 1.3 + q * 2.1) + 0.5 * Math.sin(k * 0.37 + q); const y = top + (bot - top) * f;
      face.pos.push(x0 + nx * Math.max(0, out), y, z0 + nz * Math.max(0, out)); const c = (q === 0 ? TOPG : RKC[(r() * RKC.length) | 0].clone().lerp(WET, Math.max(0, f - 0.55) * 1.6)).clone().multiplyScalar(0.9 + 0.15 * r()); face.col.push(c.r, c.g, c.b); }
    if (prevRow >= 0) for (let q = 0; q < ROWS.length - 1; q++) { const A = prevRow + q, B = row + q; face.idx.push(A, B, A + 1, A + 1, B, B + 1); }
    prevRow = row;
    if (k < pts.length - 1) { const c2 = pts[k + 1], o0 = 2.6 + 1.2 * Math.sin(k * 0.9), o1 = 6 + 2 * Math.sin(k * 0.6); const n2x = nx, n2z = nz; // surf: a band of foam at the foot of the cliff
      surf.quad([x0 + nx * o0, 0.12, z0 + nz * o0], [c2[0] + n2x * o0, 0.12, c2[1] + n2z * o0], [c2[0] + n2x * o1, 0.1, c2[1] + n2z * o1], [x0 + nx * o1, 0.1, z0 + nz * o1], [[k * 0.25, 0], [(k + 1) * 0.25, 0], [(k + 1) * 0.25, 1], [k * 0.25, 1]], null); } }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(face.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(face.col, 3)); g.setIndex(face.idx); g.computeVertexNormals(); scene.add(SH(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), true, true)); }
  const surfT = canvasTex(128, 64, (g, w, h) => { const rr = rnd(5); g.fillStyle = 'rgba(255,255,255,0)'; g.clearRect(0, 0, w, h); for (let k = 0; k < 140; k++) { g.fillStyle = `rgba(255,255,255,${0.45 + rr() * 0.5})`; g.beginPath(); g.arc(rr() * w, rr() * h * (0.3 + 0.7 * rr()), 2 + rr() * 6, 0, 7); g.fill(); } });
  surf.mesh(new THREE.MeshBasicMaterial({ map: surfT, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  // seafront lamps along the sea rail with pennant strings between them, flower boxes on the land-side wall
  { const lamps = [], pen = { pos: [], col: [] }, fbox = [], fboxC = [], PC = [0xe0262f, 0xffc21f, 0xffffff, 0xe0262f, 0xffc21f, 0x17131f].map(col), FB = [0xff5fa2, 0xe8283c, 0xffd23a, 0xb45cff, 0xffffff].map(col); let prev = null, k = 0;
    for (let s2 = CLIFF0 + 4; s2 < CLIFF1 - 2; s2 += 17) { const i = sIdx(s2), p = S[i], o = p.wr + 1.3, x = p.x + p.nx * o, z = p.z + p.nz * o, y = roadY(i, p.rr + 1.2); lamps.push([x, y, z, -p.a + Math.PI / 2 * 0 + Math.atan2(p.nx, p.nz) * 0 + (-p.a - Math.PI / 2), 1]);
      const top = [x, y + 4.4, z]; if (prev) { const n = 12; for (let q = 0; q < n; q++) { const u0 = q / n, u1 = (q + 0.8) / n, A = [prev[0] + (top[0] - prev[0]) * u0, prev[1] + (top[1] - prev[1]) * u0 - 1.0 * 4 * u0 * (1 - u0), prev[2] + (top[2] - prev[2]) * u0], B = [prev[0] + (top[0] - prev[0]) * u1, prev[1] + (top[1] - prev[1]) * u1 - 1.0 * 4 * u1 * (1 - u1), prev[2] + (top[2] - prev[2]) * u1];
        const C = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 0.7, (A[2] + B[2]) / 2], cl = PC[(q + k) % PC.length]; pen.pos.push(...A, ...B, ...C); for (let t = 0; t < 3; t++) pen.col.push(cl.r, cl.g, cl.b); if (q % 2 === 0) FN_BULBS.cliff.push([A[0], A[1] + 0.1, A[2], 0, 1]); } } prev = top; k++; }
    for (let s2 = CLIFF0 + 2; s2 < CLIFF1; s2 += 3.2) { const i = sIdx(s2), p = S[i], o = -(p.wl + 0.3); if (ZI[i] !== 'cliff') continue; fbox.push([p.x + p.nx * o, roadY(i, -p.rl - 1.2) + 2.2, p.z + p.nz * o, -p.a, 1]); fboxC.push(FB[(fbox.length * 7) % FB.length]); }
    instanced(merge([part(new THREE.CylinderGeometry(0.1, 0.14, 4.6, 6), 0x2b3a5a, MX(0, 2.3, 0)), part(new THREE.BoxGeometry(1.2, 0.1, 0.1), 0x2b3a5a, MX(-0.5, 4.5, 0)), part(new THREE.SphereGeometry(0.32, 8, 6), 0xfff6c8, MX(-1.0, 4.25, 0)), part(new THREE.CylinderGeometry(0.22, 0.3, 0.35, 8), 0x2b3a5a, MX(0, 0.17, 0))]), lamps, null, null, true);
    if (pen.pos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pen.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(pen.col, 3)); g.computeVertexNormals(); scene.add(SH(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), false, false)); }
    bakeSet(merge([part(new THREE.BoxGeometry(1.6, 0.35, 0.5), 0xa8643e, MX(0, 0.17, 0))]), fbox); bakeSet(merge([part(new THREE.IcosahedronGeometry(0.26, 0), 0xffffff, MX(-0.5, 0.45, 0)), part(new THREE.IcosahedronGeometry(0.28, 0), 0xffffff, MX(0.05, 0.48, 0.02)), part(new THREE.IcosahedronGeometry(0.25, 0), 0xffffff, MX(0.55, 0.44, -0.02)), part(new THREE.IcosahedronGeometry(0.2, 0), 0x3f9a46, MX(-0.25, 0.36, 0.12)), part(new THREE.IcosahedronGeometry(0.2, 0), 0x3f9a46, MX(0.3, 0.36, 0.12))]), fbox, null, fboxC); }
  // sea stacks below the clifftop: rough rock pillars with foam round their feet
  const sp = [], foam = [];
  for (const [u, d, hgt, rad] of [[0.08, 34, 14, 6], [0.22, 58, 22, 8], [0.36, 40, 11, 5], [0.5, 70, 26, 9], [0.63, 46, 16, 6], [0.76, 30, 9, 4.5], [0.9, 62, 19, 7]]) {
    const k = Math.min(pts.length - 2, Math.floor(u * (pts.length - 12))), a = pts[k], b = pts[k + 1], tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = (b[1] - a[1]) / tl, nz = -(b[0] - a[0]) / tl; if (coastDist(a[0] + nx * 4, a[1] + nz * 4) > 0) { nx = -nx; nz = -nz; }
    const x = a[0] + nx * d, z = a[1] + nz * d; if (coastDist(x, z) > -12) continue;
    { const g = new THREE.CylinderGeometry(rad * 0.62, rad, hgt + 3, 7, 4); const P = g.attributes.position, rr2 = rnd((x * 13 + z * 7) | 0); // a tapered rock column, its faces knocked about a little
      for (let q = 0; q < P.count; q++) { const yy = P.getY(q), sc = 1 + (rr2() - 0.5) * 0.28; P.setXYZ(q, P.getX(q) * sc, yy + (rr2() - 0.5) * 0.6, P.getZ(q) * sc); }
      sp.push(part(g, 0xcdb592, MX(x, -3 + (hgt + 3) / 2 - 1.5, z, rr2() * 6))); }
    for (let j = 0; j < 3; j++) sp.push(part(new THREE.DodecahedronGeometry(1, 0), [0xbfa684, 0xd6bf98, 0xb59c7c][j], MX(x + Math.cos(j * 2.1) * rad * 0.9, -0.6, z + Math.sin(j * 2.1) * rad * 0.9, j, rad * 0.45, rad * 0.35, rad * 0.4))); // fallen blocks at its foot
    sp.push(part(new THREE.CylinderGeometry(rad * 0.58, rad * 0.64, 0.9, 7), 0x6aa84a, MX(x, -3 + hgt + 0.25, z)));   // grass cap
    foam.push([x, 0.13, z, 0, 1, rad * 1.5, 1, rad * 1.5]); }
  if (sp.length) scene.add(SH(new THREE.Mesh(merge(sp), vcMat), true, false));
  instanced(new THREE.CylinderGeometry(1, 1, 0.04, 14), foam, new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.7, depthWrite: false }), null, false);
}

// ---------------- town: buildings at the street edge, shopfronts, balconies, roofs ----------------
const PAL = [0xfff3de, 0xffe0a8, 0xffcfa0, 0xffb99a, 0xffffff, 0xdff0f6, 0xfff0a8, 0xffd2c4, 0xffe9c8, 0xe2f3d6, 0xf9d77e, 0xf6a986].map(col);
const facadeB = MB(), roofB = MB(), shopB = MB(); const awnings = [[], [], []]; const balc = []; const wbox = [], wboxC = [], hsigns = [[], [], [], []], chim = [];
const blocked = []; // footprints, to keep buildings off other streets
// round 46 hill town helpers: the aqueduct line (houses keep clear of its piers) and the hairpin grandstands
const AQ = { x0: 330, z0: -500, x1: 330, z1: -785 };
function nearAqueduct(x, z, m) { const dx = AQ.x1 - AQ.x0, dz = AQ.z1 - AQ.z0, L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - AQ.x0) * dx + (z - AQ.z0) * dz) / L2)); return Math.hypot(x - AQ.x0 - dx * t, z - AQ.z0 - dz * t) < 1.6 + m; }
const HILLHOUSES = [];
const CAFE = { s0: AT(13, 34), s1: AT(13, 66), side: 1 };   // café terrace on the downhill side of the street between the hairpins
function hillSkip(q, side) { // keep the outside of both hairpins for the grandstands and their flags, and the café terrace
  if (side === CAFE.side && q.s > CAFE.s0 - 6 && q.s < CAFE.s1 + 6) return true;
  for (const seg of [12, 14]) { const sm = (AT(seg, 0) + AT(seg + 1, 0)) / 2; if (Math.abs(WRAPS(q.s - sm)) < 40) { const out = -Math.sign(SIM.angDiff(S[sIdx(sm + 15)].a, S[sIdx(sm - 15)].a)) || 1; if (side === out) return true; } }
  return false; }
function inHillHouse(x, z, m) { for (const h of HILLHOUSES) if (Math.hypot(x - h.x, z - h.z) < h.r + (m || 0)) return true; return false; }
function outWalls(x, z, m) { const nr = nearRoad(x, z); if (!nr) return true; const p = S[nr.i]; const lat = (x - p.x) * p.nx + (z - p.z) * p.nz; return lat > p.wr + m || lat < -p.wl - m; } // never scatter props inside the walls (karts would drive through them)
function freeAt(x, z, s, clear) { const nr = nearRoad(x, z); if (!nr) return coastDist(x, z) > 3; const p = S[nr.i]; const lat = (x - p.x) * p.nx + (z - p.z) * p.nz; const side = lat > 0 ? p.wr : p.wl; return Math.abs(lat) > side + clear && coastDist(x, z) > 3; }
function building(cx, cz, ang, w, d, h, y0, c, shop, r, skirt) {
  FRONTS.push({ cx, cz, ang, w, h, y0, shop: !!shop }); // round 48: for the fight-night posters
  // front face centre at (cx,cz) facing the street (angle = road tangent), depth goes away from the street
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const P = (u, v, y) => [cx + ca * u - sa * v, y, cz + sa * u + ca * v]; // u along the street, v away from it (side sign baked into v)
  const fl = Math.floor(h / 3.4);
  const quadW = (a, b2, c2, d2, uw, vh, cc, B) => (B || facadeB).quad(a, b2, c2, d2, [[0, 0], [uw / 4, 0], [uw / 4, vh / 3.4], [0, vh / 3.4]], cc);
  const yb = y0 - (skirt || 3), yt = y0 + h;
  // front: shop floor + upper floors
  if (shop) { shopB.quad(P(-w / 2, 0, yb), P(w / 2, 0, yb), P(w / 2, 0, y0 + 4.5), P(-w / 2, 0, y0 + 4.5), [[0, 0], [w / 4, 0], [w / 4, 2.2], [0, 2.2]], c); quadW(P(-w / 2, 0, y0 + 4.5), P(w / 2, 0, y0 + 4.5), P(w / 2, 0, yt), P(-w / 2, 0, yt), w, h - 4.5, c); }
  else quadW(P(-w / 2, 0, yb), P(w / 2, 0, yb), P(w / 2, 0, yt), P(-w / 2, 0, yt), w, h + 3, c);
  quadW(P(w / 2, 0, yb), P(w / 2, d, yb), P(w / 2, d, yt), P(w / 2, 0, yt), d, h + 3, c.clone().multiplyScalar(0.94));
  quadW(P(-w / 2, d, yb), P(-w / 2, 0, yb), P(-w / 2, 0, yt), P(-w / 2, d, yt), d, h + 3, c.clone().multiplyScalar(0.94));
  quadW(P(w / 2, d, yb), P(-w / 2, d, yb), P(-w / 2, d, yt), P(w / 2, d, yt), w, h + 3, c.clone().multiplyScalar(0.9));
  // roof: pitched terracotta or a flat terrace with a low parapet
  if (r() < 0.65) { const rh = 2 + r() * 1.6; if (r() < 0.6) { const q = P((r() - 0.5) * w * 0.6, d * 0.3, 0); chim.push([q[0], yt + rh * 0.55, q[2], -ang, 1]); } const A = P(-w / 2 - 0.4, -0.5, yt), B2 = P(w / 2 + 0.4, -0.5, yt), C2 = P(w / 2 + 0.4, d / 2, yt + rh), D2 = P(-w / 2 - 0.4, d / 2, yt + rh), E = P(w / 2 + 0.4, d + 0.5, yt), G = P(-w / 2 - 0.4, d + 0.5, yt);
    roofB.quad(A, B2, C2, D2, [[0, 0], [w / 3, 0], [w / 3, d / 5], [0, d / 5]], col(0xffffff)); roofB.quad(E, G, D2, C2, [[0, 0], [w / 3, 0], [w / 3, d / 5], [0, d / 5]], col(0xffffff));
    facadeB.quad(P(w / 2, 0, yt), P(w / 2, d, yt), P(w / 2, d / 2, yt + rh), P(w / 2, d / 2, yt + rh), null, c); facadeB.quad(P(-w / 2, d, yt), P(-w / 2, 0, yt), P(-w / 2, d / 2, yt + rh), P(-w / 2, d / 2, yt + rh), null, c); }
  else { facadeB.quad(P(-w / 2, 0, yt), P(w / 2, 0, yt), P(w / 2, d, yt), P(-w / 2, d, yt), [[0, 0], [0.01, 0], [0.01, 0.01], [0, 0.01]], c.clone().multiplyScalar(0.9)); }
  // awning over the shop and a balcony or two
  if (shop && r() < 0.8) awnings[(r() * 3) | 0].push([P(0, -0.55, 0)[0], y0 + 4.6, P(0, -0.55, 0)[2], -ang, 1, w * 0.8, 1, 1.1]);
  // window boxes under the upper windows (aligned with the facade texture: windows every 2 m, 1.28 m up each 3.4 m floor)
  { const y00 = shop ? y0 + 4.5 : yb; for (let j = shop ? 0 : 1; y00 + 3.4 * j + 2.6 < yt; j++) { const wy = y00 + 3.4 * j + 1.2; if (wy < y0 + 3) continue; for (let u = -w / 2 + 1; u < w / 2 - 0.6; u += 2) { if (r() < 0.55) continue; const q = P(u, -0.22, wy); wbox.push([q[0], wy, q[2], -ang, 1]); wboxC.push([0xe8283c, 0xff5fa2, 0xffd23a, 0xb45cff, 0xff8a1e][(r() * 5) | 0]); } } }
  // a hanging sign on most shops, and a chimney on pitched roofs
  if (shop && r() < 0.7) { const u = (r() < 0.5 ? -1 : 1) * (w / 2 - 1.2), q = P(u, -0.75, 0); hsigns[(r() * 4) | 0].push([q[0], y0 + 3.5, q[2], -ang + Math.PI / 2, 1]); }
  for (let f = 1; f < fl; f++) if (r() < 0.35) { const q = P((r() - 0.5) * w * 0.5, -0.5, 0); balc.push([q[0], y0 + f * 3.4 + 0.2, q[2], -ang, 1, 2.6, 1, 1]); } // x and z from the same point (z used to come from the facade centre, so balconies floated up to 2 m off the wall on angled streets)
}
{
  const r = rnd(41);
  for (const side of [1, -1]) {
    let s = 0;
    while (s < track.L) {
      const i = sIdx(s), p = S[i], z = ZI[i];
      const hill = z === 'hill' || (z === 'cliff' && side < 0 && s < AT(17, 105)) || (z === 'headland' && side < 0 && s > AT(18, 8) && s < AT(18, 118)); // round 46: the old town climbs the hill (terraced houses behind the parapets, stepping up the slope) and lines the land side of the clifftop
      const want = (z === 'town' || z === 'canal' || (z === 'prom' && side < 0) || z === 'piazza' || hill);
      if (!want) { s += 4; continue; }
      const w = hill ? 7.5 + r() * 4.5 : 9 + r() * 7, ds = w * (hill ? 1.02 : 0.92); const im = sIdx(s + ds / 2), q = S[im];
      if (hill && hillSkip(q, side)) { s += 3; continue; }
      const ghost = side < 0 && ((z === 'prom' && s + ds > FN_GYM.s0 - 1 && s < FN_GYM.s1 + 1) || (z === 'piazza' && s + ds > FN_RING.s0 && s < FN_RING.s1)); // round 48: the gym and the ring plaza (see FN_GHOST)
      // on the inside of a sharp town corner the houses step back (a little plaza), so the camera never has a house corner in its face
      const turnHere = SIM.angDiff(S[sIdx(s + ds / 2 + 18)].a, S[sIdx(s + ds / 2 - 18)].a), insideHere = Math.sign(turnHere) === side && Math.abs(turnHere) > 0.28;
      const off = (side > 0 ? q.wr : q.wl) + (z === 'piazza' ? 7 : z === 'prom' ? 4 : hill ? 0.7 : 0.05) + (insideHere && (z === 'town' || z === 'canal' || hill) ? 3.2 + Math.min(3, (Math.abs(turnHere) - 0.28) * 6) : 0);
      const fx = q.x + q.nx * side * off, fz = q.z + q.nz * side * off;
      const d = hill ? 8 + r() * 3 : 9 + r() * 5, h = hill ? 6.8 + r() * 5 : 7 + r() * 9 + (z === 'canal' ? 2 : 0);
      // keep the whole footprint clear of every other street
      const ca = Math.cos(q.a), sa = Math.sin(q.a);
      let ok = true; for (const [u, v] of [[-w / 2, 2], [w / 2, 2], [-w / 2, d], [w / 2, d], [0, d / 2]]) { const x = fx + ca * u + q.nx * side * v, zz = fz + sa * u + q.nz * side * v; if (!freeAt(x, zz, q.s, 0.5) || (hill && nearAqueduct(x, zz, 4))) { ok = false; break; } }
      if (ok) { const y0 = roadY(im, side * Math.min(off, side > 0 ? q.rr : q.rl)), snap = ghost ? FN_GHOST() : null; building(fx, fz, q.a + (side < 0 ? Math.PI : 0), w, d, h, y0, PAL[(r() * PAL.length) | 0], hill ? r() < 0.18 : (z !== 'canal' || r() < 0.5), r, hill ? 10 : 3); if (snap) snap();
        if (hill) { HILLHOUSES.push({ x: fx + q.nx * side * d / 2, z: fz + q.nz * side * d / 2, r: Math.hypot(w, d) / 2 + 1, s: q.s, side, y0, h }); } }
      s += ds;
    }
  }
  const facadeMat = new THREE.MeshLambertMaterial({ map: facadeTex, vertexColors: true, side: THREE.DoubleSide });
  SH(facadeB.mesh(facadeMat), true, true); SH(shopB.mesh(new THREE.MeshLambertMaterial({ map: shopTex, vertexColors: true, side: THREE.DoubleSide })), true, true);
  SH(roofB.mesh(new THREE.MeshLambertMaterial({ map: roofTex, side: THREE.DoubleSide })), true, true);
  const awG = new THREE.BoxGeometry(1, 0.15, 1); const awMats = [awnTex, awnTex2, awnTex3].map(t => new THREE.MeshLambertMaterial({ map: t }));
  awnings.forEach((L, k) => { const im = instanced(awG, L, awMats[k]); });
  instanced(merge([part(new THREE.BoxGeometry(1, 0.2, 1), 0xf0e6d6, MX(0, 0, 0)), part(new THREE.BoxGeometry(1, 0.8, 0.06), 0x3a4a5a, MX(0, 0.5, -0.47)), part(new THREE.BoxGeometry(0.8, 0.5, 0.3), 0xff6a8a, MX(0, 0.35, -0.2))]), balc);
  const boxG = merge([part(new THREE.BoxGeometry(1.3, 0.32, 0.38), 0xa8643e, MX(0, 0, 0))]), bloomsG = merge([part(new THREE.IcosahedronGeometry(0.2, 0), 0xffffff, MX(-0.4, 0.28, 0)), part(new THREE.IcosahedronGeometry(0.22, 0), 0xffffff, MX(0.05, 0.3, 0.02)), part(new THREE.IcosahedronGeometry(0.2, 0), 0xffffff, MX(0.45, 0.27, -0.02)), part(new THREE.IcosahedronGeometry(0.17, 0), 0x3f9a46, MX(-0.2, 0.22, 0.1)), part(new THREE.IcosahedronGeometry(0.17, 0), 0x3f9a46, MX(0.25, 0.22, 0.1))]);
  instanced(boxG, wbox, null, null, false); instanced(bloomsG, wbox, new THREE.MeshLambertMaterial({ vertexColors: true }), wboxC.map(col), false);
  instanced(merge([part(new THREE.BoxGeometry(0.9, 1.3, 0.9), 0xd8c8b0, MX(0, 0.65, 0)), part(new THREE.BoxGeometry(1.1, 0.18, 1.1), 0xb05a38, MX(0, 1.35, 0))]), chim);
  const signIcon = [(g, w, h) => { g.fillStyle = '#1f7fd6'; g.beginPath(); g.moveTo(14, 32); g.quadraticCurveTo(32, 12, 50, 32); g.quadraticCurveTo(32, 52, 14, 32); g.fill(); g.beginPath(); g.moveTo(48, 32); g.lineTo(60, 22); g.lineTo(60, 42); g.fill(); },
    (g, w, h) => { g.fillStyle = '#8a5a2e'; g.fillRect(18, 22, 24, 24); g.fillRect(42, 28, 8, 4); g.fillRect(46, 28, 4, 14); g.fillStyle = '#fff'; g.fillRect(14, 46, 34, 4); },
    (g, w, h) => { g.fillStyle = '#f2c28a'; g.beginPath(); g.moveTo(22, 30); g.lineTo(42, 30); g.lineTo(32, 56); g.fill(); g.fillStyle = '#ff7eb0'; g.beginPath(); g.arc(32, 24, 11, 0, 7); g.fill(); },
    (g, w, h) => { g.fillStyle = '#e8283c'; g.beginPath(); g.moveTo(12, 38); g.lineTo(52, 38); g.lineTo(44, 48); g.lineTo(20, 48); g.fill(); g.fillStyle = '#1d2a44'; g.fillRect(31, 12, 2, 26); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(33, 14); g.lineTo(48, 34); g.lineTo(33, 34); g.fill(); }];
  hsigns.forEach((L, k) => { const tx = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#fff6e2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d2a44'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); signIcon[k](g, w, h); });
    const sg = merge([part(new THREE.BoxGeometry(0.06, 0.06, 1.5), 0x1d2a44, MX(0, 0.62, 0.45))]); instanced(sg, L);
    const bd = new THREE.BoxGeometry(0.1, 1.1, 1.1); bd.translate(0, 0, 0.6); instanced(bd, L, new THREE.MeshLambertMaterial({ map: tx })); });
}
// bunting strung across the town streets
{
  const b = { pos: [], col: [] }; const r = rnd(13); const FC = [0xffc21f, 0xe0262f, 0xffffff, 0xffc21f, 0xe0262f, 0x17131f, 0x2a5bd8].map(col); /* round 48: gold and red (fight night) */
  const tri = (a, c, d, cl) => { b.pos.push(...a, ...c, ...d); for (let k = 0; k < 3; k++) b.col.push(cl.r, cl.g, cl.b); };
  for (let s = 10; s < track.L; s += 21) {
    const i = sIdx(s), p = S[i]; const z = ZI[i]; if (!(z === 'town' || z === 'prom' || z === 'canal' || z === 'piazza')) continue;
    const L0 = -(p.wl + (z === 'prom' ? 4 : 0)), L1 = p.wr + (z === 'piazza' ? 7 : 0); if (z === 'prom' && r() < 0.5) continue;
    const y0 = roadY(i, 0) + 7.2, sag = 1.4, n = Math.max(6, Math.round((L1 - L0) / 1.15));
    const at = (u) => { const lat = L0 + (L1 - L0) * u; return [p.x + p.nx * lat, y0 - sag * 4 * u * (1 - u), p.z + p.nz * lat]; };
    for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 0.85) / n; const A = at(u0), B = at(u1); const C = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 0.85, (A[2] + B[2]) / 2]; tri(A, B, C, FC[(k + (s | 0)) % FC.length]); }
    { const L = FN_BULBS[z === 'prom' ? 'start' : z === 'piazza' ? 'piazza' : 'town'], nb = Math.max(6, Math.round((L1 - L0) / 1.5)); for (let k = 0; k <= nb; k++) { const q = at(k / nb); L.push([q[0], q[1] + 0.12, q[2], 0, 1]); } } // round 48: festoon bulbs along every bunting line
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); g.computeVertexNormals();
  const bm = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); SH(bm, true, false); scene.add(bm);
}
// round 46: washing lines strung across the hill street between the houses (high above the camera: lowest point 5.6 m),
// wall lanterns on the house fronts, and a café terrace looking down over the town. One mesh for all the laundry.
{
  const r = rnd(171), b = { pos: [], col: [] }; const LC = [0xffffff, 0xf4f1ea, 0x9fd3e8, 0xff9ab8, 0xffe27a, 0xa8e6c4, 0xe8283c, 0x1f7fd6, 0xffffff].map(col);
  const quadC = (A, B2, C2, D2, cl) => { b.pos.push(...A, ...B2, ...C2, ...A, ...C2, ...D2); for (let k = 0; k < 6; k++) b.col.push(cl.r, cl.g, cl.b); };
  const housesAt = (s, side) => HILLHOUSES.some(h => h.side === side && Math.abs(WRAPS(h.s - s)) < 7);
  let nLines = 0;
  for (let s = AT(10, 30); s < AT(15, 0); s += 23) { const i = sIdx(s), p = S[i]; if (ZI[i] !== 'hill' || Math.abs(p.curv) > 1 / 70) continue; if (!housesAt(s, 1) || !housesAt(s, -1)) continue;
    const L0 = -(p.wl + 0.7), L1 = p.wr + 0.7, y0 = Math.max(roadY(i, -p.rl), roadY(i, p.rr)) + 7.9, sag = 0.9, at = u => { const lat = L0 + (L1 - L0) * u; return [p.x + p.nx * lat, y0 - sag * 4 * u * (1 - u), p.z + p.nz * lat]; };
    { const A = at(0), B2 = at(1); for (let k = 0; k < 16; k++) { const a = at(k / 16), c = at((k + 1) / 16); quadC([a[0], a[1], a[2]], [c[0], c[1], c[2]], [c[0], c[1] - 0.04, c[2]], [a[0], a[1] - 0.04, a[2]], col(0xeeeeee)); } }
    for (let u = 0.06; u < 0.95; u += 0.045 + r() * 0.03) { const w = 0.45 + r() * 0.55, hgt = 0.55 + r() * 0.5, du = w / (L1 - L0); const a = at(u), c = at(Math.min(1, u + du)); const cl = LC[(r() * LC.length) | 0];
      quadC([a[0], a[1] - 0.02, a[2]], [c[0], c[1] - 0.02, c[2]], [c[0], c[1] - hgt, c[2]], [a[0], a[1] - hgt * (0.9 + r() * 0.2), a[2]], cl); u += du; }
    nLines++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); g.computeVertexNormals();
  if (b.pos.length) { const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); SH(m, true, false); scene.add(m); }
  // lanterns on the hill house fronts (one instanced set) and on the clifftop houses
  const lan = []; for (const h of HILLHOUSES) { if (r() < 0.35) continue; const i = sIdx(h.s), p = S[i], o = h.side * ((h.side > 0 ? p.wr : p.wl) + 0.55); lan.push([p.x + p.nx * o, h.y0 + 3.1, p.z + p.nz * o, -p.a + (h.side > 0 ? 0 : Math.PI), 1]); }
  bakeSet(merge([part(new THREE.BoxGeometry(0.08, 0.08, 0.5), 0x2b3a5a, MX(0, 0.25, 0.25)), part(new THREE.BoxGeometry(0.34, 0.46, 0.34), 0x2b3a5a, MX(0, 0, 0.5)), part(new THREE.BoxGeometry(0.26, 0.34, 0.26), 0xfff2b0, MX(0, 0, 0.5))]), lan);
  // the café terrace: a paved deck on a stone base, tables, umbrellas (with the piazza ones), a balustrade and string lights
  { const parts = [], tables = [], bulbs = [], bc = []; const BC = [0xffd25a, 0xff9a3a, 0xfff2c0, 0x7fe8ff, 0xff6aa8].map(col);
    for (let s2 = CAFE.s0; s2 < CAFE.s1; s2 += 2) { const i = sIdx(s2), p = S[i], o0 = p.wr + 0.6, o1 = p.wr + 9.5, y = roadY(i, p.rr + 1.2) + 0.05, ra = -p.a + Math.PI / 2;
      const mid = (o0 + o1) / 2; parts.push(part(new THREE.BoxGeometry(o1 - o0, 7, 2.05), s2 % 4 < 2 ? 0xead6ae : 0xe2cba0, MX(p.x + p.nx * mid, y - 3.5, p.z + p.nz * mid, ra))); // deck on its stone base
      parts.push(part(new THREE.BoxGeometry(0.35, 1.0, 2.05), 0xf3e5cc, MX(p.x + p.nx * (o1 - 0.2), y + 0.5, p.z + p.nz * (o1 - 0.2), ra)));          // balustrade
      if (s2 % 6 < 2) { for (const f of [0.3, 0.62]) { const o = o0 + (o1 - o0) * f; tables.push([p.x + p.nx * o, y, p.z + p.nz * o, r() * 6, 1]); if (f > 0.5) W_umb.push([p.x + p.nx * o, y, p.z + p.nz * o, r() * 6, 0.9]); } } }
    for (let s2 = CAFE.s0; s2 <= CAFE.s1; s2 += 1.2) { const i = sIdx(s2), p = S[i], u = ((s2 - CAFE.s0) % 8) / 8, o = p.wr + 9.2, y = roadY(i, p.rr + 1.2) + 3.4 - 0.6 * 4 * u * (1 - u); bulbs.push([p.x + p.nx * o, y, p.z + p.nz * o, 0, 1]); bc.push(BC[((s2 / 1.2) | 0) % BC.length]); }
    for (const s2 of [CAFE.s0, (CAFE.s0 + CAFE.s1) / 2, CAFE.s1]) { const i = sIdx(s2), p = S[i], o = p.wr + 9.2; parts.push(part(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 5), 0x2b3a5a, MX(p.x + p.nx * o, roadY(i, p.rr + 1.2) + 1.8, p.z + p.nz * o))); }
    scene.add(SH(new THREE.Mesh(merge(parts), vcMat), true, true));
    bakeSet(merge([part(new THREE.CylinderGeometry(0.05, 0.07, 0.75, 6), 0x2b3a5a, MX(0, 0.37, 0)), part(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 12), 0xffffff, MX(0, 0.76, 0)), part(new THREE.BoxGeometry(0.45, 0.5, 0.45), 0xe8283c, MX(0.85, 0.25, 0)), part(new THREE.BoxGeometry(0.45, 0.5, 0.45), 0x1f7fd6, MX(-0.85, 0.25, 0))]), tables);
    bakeSet(new THREE.SphereGeometry(0.13, 6, 4), bulbs, new THREE.MeshBasicMaterial({ vertexColors: true }), bc); }
}
// stone arches over the street: the old-town gate, and two footbridges over the canal
function arch(s, h, color) {
  // A ring standing on the ground: its inner face is 0.4 m outside the wall lines at ground level and still outside
  // them at kart-roof height, and the pillars stand outside the walls, so karts never clip it (the old flattened ring
  // came down onto the quay and the street).
  const i = sIdx(s), p = S[i]; const c = (p.wr - p.wl) / 2, rIn = (p.wr + p.wl) / 2 + 0.4, sy = Math.max(0.7, h / rIn);
  const y = Math.max(roadY(i, c), roadY(i, -p.wl), roadY(i, p.wr)) - 0.3;
  const g = new THREE.Group(); g.position.set(p.x + p.nx * c, y, p.z + p.nz * c); g.rotation.y = -p.a + Math.PI / 2;
  const m = new THREE.MeshLambertMaterial({ map: stoneTex, color: color || 0xf2e2c2 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(rIn + 0.9, 0.9, 6, 24, Math.PI), m); ring.scale.y = sy; g.add(SH(ring, true));
  for (const sd of [-1, 1]) { const pil = new THREE.Mesh(new THREE.BoxGeometry(1.8, 4.5, 2.2), m); pil.position.set(sd * (rIn + 0.9), -0.25, 0); g.add(SH(pil, true)); }
  const topY = sy * (rIn + 1.8); const top = new THREE.Mesh(new THREE.BoxGeometry(2 * (rIn + 1.8) + 1.6, 2.4, 2.6), m); top.position.y = topY + 0.6; g.add(SH(top, true));
  scene.add(g); return g;
}
arch(AT(2, 22), 9.5); arch(AT(9, 28), 8.2, 0xfff1d6); arch(AT(9, Math.max(40, TRACK_FREE()[0] - 30)), 8.2, 0xffe2c0);
function TRACK_FREE() { return SIM.TRACK_POINTS.free; }
// piazza: fountain in the middle, café umbrellas round the edge, palms
{
  // The split is a long stone island (kerb, clipped hedges, a pool with little jets, the fountain in the middle).
  // Its stonework sits exactly on the median the karts bounce off (collision 0.45 m inside it, like MK); before
  // round 16 only a round basin at the road centre was drawn, so karts hit an invisible wall 25 m either side of it.
  const md = F.medians[0]; const sm = (md.s0 + md.s1) / 2; const i = sIdx(sm), p = S[i]; const mc = (md.a + md.b) / 2;
  const fx = p.x + p.nx * mc, fz = p.z + p.nz * mc, y = roadY(i, mc);
  const stone = new THREE.MeshLambertMaterial({ map: stoneTex, color: 0xf6ead2 });
  const kb = MB(), hb = MB(), pb = MB(); const KH = 0.6, HH = 1.3, KW = 0.55, HW = 0.75;
  const cK = col(0xf1e4cb), cT = col(0xfff6e4), cH = col(0x7cc454), cH2 = col(0x6ab84a), r0 = rnd(57), flowers = [], fcol = [], FC = [0xff4d6d, 0xffd23a, 0xffffff, 0xc77dff, 0xff8a3a].map(col);
  for (let s = md.s0; s < md.s1 - 0.01; s += 1) {
    const s2 = Math.min(md.s1, s + 1), ia = sIdx(s), ib = sIdx(s2), pa = S[ia], pb2 = S[ib], m1 = track.medianAt(s + 0.001), m2 = track.medianAt(s2 - 0.001); if (!m1 || !m2) continue;
    const P = (pp, ii, lat, h) => [pp.x + pp.nx * lat, roadY(ii, lat) + h, pp.z + pp.nz * lat];
    const w1 = (m1.b - m1.a) / 2, w2 = (m2.b - m2.a) / 2, k1 = Math.min(KW, w1), k2 = Math.min(KW, w2);
    const U = [[s / 2.5, 0], [s2 / 2.5, 0], [s2 / 2.5, 0.3], [s / 2.5, 0.3]];
    // kerb: outer faces and top
    kb.quad(P(pa, ia, m1.a, -0.3), P(pb2, ib, m2.a, -0.3), P(pb2, ib, m2.a, KH), P(pa, ia, m1.a, KH), U, cK);
    kb.quad(P(pa, ia, m1.b, -0.3), P(pb2, ib, m2.b, -0.3), P(pb2, ib, m2.b, KH), P(pa, ia, m1.b, KH), U, cK);
    kb.quad(P(pa, ia, m1.a, KH), P(pb2, ib, m2.a, KH), P(pb2, ib, m2.a + k2, KH), P(pa, ia, m1.a + k1, KH), U, cT);
    kb.quad(P(pa, ia, m1.b - k1, KH), P(pb2, ib, m2.b - k2, KH), P(pb2, ib, m2.b, KH), P(pa, ia, m1.b, KH), U, cT);
    // inside the kerb: hedges along both sides, the pool between them (where the island is wide enough)
    const in1 = w1 - k1, in2 = w2 - k2; if (in1 <= 0.02 && in2 <= 0.02) continue;
    const h1 = Math.min(HW, in1), h2 = Math.min(HW, in2), c = (s / 4 | 0) % 2 ? cH : cH2;
    for (const sd of [1, -1]) {
      const e1 = sd > 0 ? m1.a + k1 : m1.b - k1, e2 = sd > 0 ? m2.a + k2 : m2.b - k2, f1 = e1 + sd * h1, f2 = e2 + sd * h2;
      hb.quad(P(pa, ia, e1, KH), P(pb2, ib, e2, KH), P(pb2, ib, e2, HH), P(pa, ia, e1, HH), U, c);
      hb.quad(P(pa, ia, e1, HH), P(pb2, ib, e2, HH), P(pb2, ib, f2, HH), P(pa, ia, f1, HH), U, c);
      hb.quad(P(pa, ia, f1, 0.35), P(pb2, ib, f2, 0.35), P(pb2, ib, f2, HH), P(pa, ia, f1, HH), U, c);
      if (r0() < 0.45) { const lat = (e1 + f1) / 2 + (r0() - 0.5) * 0.4, q = P(pa, ia, lat, HH + 0.05); flowers.push([q[0], q[1], q[2], r0() * 6, 0.8 + r0() * 0.5]); fcol.push(FC[(r0() * FC.length) | 0]); }
    }
    const pw1 = in1 * 2 - h1 * 2, pw2 = in2 * 2 - h2 * 2;
    if (pw1 > 0.05 || pw2 > 0.05) { const a1 = m1.a + k1 + h1, b1 = m1.b - k1 - h1, a2 = m2.a + k2 + h2, b2 = m2.b - k2 - h2;
      pb.quad(P(pa, ia, a1, 0.35), P(pb2, ib, a2, 0.35), P(pb2, ib, b2, 0.35), P(pa, ia, b1, 0.35), [[a1 / 4, s / 4], [a2 / 4, s2 / 4], [b2 / 4, s2 / 4], [b1 / 4, s / 4]], col(0xffffff)); }
  }
  SH(kb.mesh(new THREE.MeshLambertMaterial({ map: stoneTex, vertexColors: true, side: THREE.DoubleSide })), true, true);
  const leafTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(61); g.fillStyle = '#d7f0c4'; g.fillRect(0, 0, w, h); for (let k = 0; k < 520; k++) { const v = r(); g.fillStyle = v < 0.45 ? 'rgba(120,170,90,.55)' : v < 0.8 ? 'rgba(245,255,230,.5)' : 'rgba(70,120,60,.5)'; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 4, 0, 7); g.fill(); } });
  SH(hb.mesh(new THREE.MeshLambertMaterial({ map: leafTex, vertexColors: true, side: THREE.DoubleSide })), true, true);
  pb.mesh(new THREE.MeshPhongMaterial({ map: waterTex, color: 0xcff6ff, shininess: 90, side: THREE.DoubleSide }));
  instanced(new THREE.DodecahedronGeometry(0.11, 0), flowers, new THREE.MeshLambertMaterial({ color: 0xffffff }), fcol, false);
  // little jets along the pool, arcing in from both sides
  { const jets = []; for (let s = md.s0 + 20; s < md.s1 - 19; s += 3.2) { if (Math.abs(s - sm) < 5) continue; const ii = sIdx(s), q = S[ii]; jets.push([q.x + q.nx * mc, roadY(ii, mc) + 0.9, q.z + q.nz * mc, -q.a, 1]); }
    const jg = new THREE.ConeGeometry(0.22, 1.1, 8, 1, true); instanced(jg, jets, new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.6, depthWrite: false }), null, false); }
  // the fountain in the middle of the pool
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.15, 1.0, 28), stone); basin.position.set(fx, y + 0.5, fz); scene.add(SH(basin, true));
  const wat = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.1, 28), new THREE.MeshPhongMaterial({ map: waterTex, color: 0xd8fbff, shininess: 90 })); wat.position.set(fx, y + 0.95, fz); scene.add(wat);
  const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.65, 3.4, 12), stone); col1.position.set(fx, y + 2.4, fz); scene.add(SH(col1, true));
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.45, 0.7, 20), stone); bowl.position.set(fx, y + 4.2, fz); scene.add(SH(bowl, true));
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), stone); top.position.set(fx, y + 4.9, fz); scene.add(top);
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.4, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.55, depthWrite: false })); jet.position.set(fx, y + 5.9, fz); scene.add(jet);
  // split sign on the nose of the island: you can go either side
  { const sTex = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f6fd0'; g.fillRect(4, 4, w - 8, h - 8); g.fillStyle = '#ffffff';
      for (const d of [-1, 1]) { g.save(); g.translate(w / 2 + d * 30, h / 2); g.scale(d, 1); g.beginPath(); g.moveTo(-14, 10); g.lineTo(6, -10); g.lineTo(-4, -10); g.lineTo(-4, -18); g.lineTo(18, -18); g.lineTo(18, 4); g.lineTo(10, 4); g.lineTo(10, -4); g.lineTo(-8, 16); g.closePath(); g.fill(); g.restore(); } });
    const sn = md.s0 + 4, ii = sIdx(sn), q = S[ii], bx = q.x + q.nx * mc, bz = q.z + q.nz * mc, by = roadY(ii, mc);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6), new THREE.MeshLambertMaterial({ color: 0x8a8f99 })); post.position.set(bx, by + 1.2, bz); scene.add(post);
    const brd = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.0), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide })); brd.position.set(bx - q.tx * 0.1, by + 2.3, bz - q.tz * 0.1); brd.rotation.y = Math.atan2(-q.tx, -q.tz); scene.add(brd); }
  W_fountain = { x: fx, y: y + 5.9, z: fz };
  // cafe umbrellas and palms on the piazza edges (outside the balustrade)
  const r = rnd(55); const umb = [], palmsP = [];
  for (let s = md.s0 - 10; s < md.s1 + 20; s += 9) { const j = sIdx(s), q = S[j]; for (const sd of [1, -1]) { const o = sd * ((sd > 0 ? q.wr : q.wl) + 3 + r() * 2.5), dest = r() < 0.7 ? umb : palmsP, e = [q.x + q.nx * o, roadY(j, o), q.z + q.nz * o, r() * 6, 1]; if (!(sd < 0 && s > FN_RING.s0 - 2 && s < FN_RING.s1 + 2)) dest.push(e); } } // round 48: none in the ring plaza (same random sequence as before)
  W_umb.push(...umb); W_palms.push(...palmsP);
}

// ---------------- ramps (none now), dash pads, glide pad ----------------
const dashTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#ff6a00'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe14a'; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(6, y + 26); g.lineTo(w / 2, y + 4); g.lineTo(w - 6, y + 26); g.lineTo(w - 16, y + 30); g.lineTo(w / 2, y + 16); g.lineTo(16, y + 30); g.fill(); } g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); });
const glideTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#18b6ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9fbff'; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(6, y + 26); g.lineTo(w / 2, y + 4); g.lineTo(w - 6, y + 26); g.lineTo(w - 16, y + 30); g.lineTo(w / 2, y + 16); g.lineTo(16, y + 30); g.fill(); } g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); });
for (const d of F.dash) {
  const pos = [], uvs = [], idx = []; const n = Math.ceil((d.s1 - d.s0) / 0.5);
  for (let j = 0; j <= n; j++) { const s = d.s0 + (d.s1 - d.s0) * j / n; const i = sIdx(s), p = S[i]; for (const lat of [d.lat0, d.lat1]) pos.push(p.x + p.nx * lat, (d.grass ? roadY(i, lat) : roadY(i, lat)) + 0.06, p.z + p.nz * lat); uvs.push(0, j / n * (d.glide ? 2.5 : 1), 1, j / n * (d.glide ? 2.5 : 1)); if (j < n) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: d.glide ? glideTex : dashTex })));
}
// arrow boards on the outside of every corner outside the town (MK-style), facing the driver
{
  const chev = [];
  for (let i = 0; i < N; i += 20) { const p = S[i]; const k = p.curv; if (p.air || inCaveS(p.s) || TOWNY[ZI[i]]) continue; if (Math.abs(k) > 1 / 110) { const side = -Math.sign(k); const o = side * ((side > 0 ? p.wr : p.wl) + 0.9); if (Math.abs(o) < 30) chev.push([p.x + p.nx * o, roadY(i, o), p.z + p.nz * o, p.a, Math.sign(k)]); } }
  const chevTexR = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#ffd23a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1030'; for (let x = -40; x < w; x += 44) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x + 22, 6); g.lineTo(x + 44, h / 2); g.lineTo(x + 22, h - 6); g.lineTo(x, h - 6); g.lineTo(x + 22, h / 2); g.fill(); } });
  const chevTexL = chevTexR.clone(); chevTexL.needsUpdate = true; chevTexL.repeat.set(-1, 1);
  const cg = new THREE.PlaneGeometry(3.2, 1.6), legM = new THREE.MeshLambertMaterial({ color: 0x333344 }), legG = new THREE.BoxGeometry(0.15, 1.6, 0.15);
  const cmR = new THREE.MeshBasicMaterial({ map: chevTexR, side: THREE.DoubleSide }), cmL = new THREE.MeshBasicMaterial({ map: chevTexL, side: THREE.DoubleSide });
  // batched: one mesh per arrow direction plus one for the legs (was two meshes per board)
  const byDir = { 1: [], '-1': [] }, legs = [];
  for (const c of chev) { const g = cg.clone(); g.applyMatrix4(MX(c[0], c[1] + 2.3, c[2], -c[3] - Math.PI / 2)); byDir[c[4] > 0 ? 1 : -1].push(g); legs.push(part(legG, 0x333344, MX(c[0], c[1] + 0.8, c[2]))); }
  for (const [dir, L] of Object.entries(byDir)) { if (!L.length) continue; const P = [], U = [], I = []; for (const g0 of L) { const g = g0.index ? g0.toNonIndexed() : g0; const o = P.length / 3; P.push(...g.attributes.position.array); U.push(...g.attributes.uv.array); for (let q = 0; q < g.attributes.position.count; q++) I.push(o + q); }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); out.setIndex(I); scene.add(new THREE.Mesh(out, +dir > 0 ? cmR : cmL)); }
  if (legs.length) scene.add(new THREE.Mesh(merge(legs), vcMat));
}
// town corners: big blue arrow signs on the outside building walls
{
  const arT = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#1f6bff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(24, 22); g.lineTo(84, 22); g.lineTo(84, 10); g.lineTo(110, 32); g.lineTo(84, 54); g.lineTo(84, 42); g.lineTo(24, 42); g.fill(); });
  const arTL = arT.clone(); arTL.needsUpdate = true; arTL.repeat.set(-1, 1);
  for (let i = 0; i < N; i += 30) { const p = S[i]; if (!TOWNY[ZI[i]] || ZI[i] === 'piazza') continue; const k = p.curv; if (Math.abs(k) < 1 / 90) continue; const side = -Math.sign(k); const o = side * ((side > 0 ? p.wr : p.wl) + 0.08); const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshBasicMaterial({ map: k > 0 ? arT : arTL, side: THREE.DoubleSide })); m.position.set(p.x + p.nx * o, roadY(i, o) + 2.6, p.z + p.nz * o); m.rotation.y = Math.atan2(-side * p.nx, -side * p.nz); scene.add(m); } // flat on the facade like the chevron boards (it used to stick 1.8 m out over the street at camera height)
}

// round 49: the cave rock's texture: sandstone strata with bedding lines, cracks with a lit lip, pits and specks (drawn in code; mid-
// scale features so it still reads with mipmapping on a phone), multiplied by the rock's own vertex colours and the lanterns' light
const caveRockTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(4949); g.fillStyle = '#dcc8ac'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 26; k++) { const v = 0.7 + r() * 0.5, x = r() * w, y = r() * h, rx = 20 + r() * 60, ry = 10 + r() * 26; g.fillStyle = `rgba(${226 * v | 0},${207 * v | 0},${180 * v | 0},.75)`; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, (r() - 0.5) * 0.5, 0, 7); g.fill(); } } // blotches of lighter and darker stone
  let y = 0; while (y < h) { const t = 9 + r() * 26, ph = r() * 7, amp = 2 + r() * 5, f = (1 + (r() * 3 | 0)) * Math.PI * 2 / w; // wavy bedding lines (they tile across)
    for (const [dy, c, lw] of [[1.6, 'rgba(255,242,220,.4)', 1.5], [0, 'rgba(60,42,28,.7)', 2]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for (let x = 0; x <= w; x += 4) { const yy = y + dy + amp * Math.sin(x * f + ph); x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); } y += t; }
  const crack = (x, y0, len) => { g.lineWidth = 1.5 + r() * 1.2; const pts = [[x, y0]]; let a = r() * Math.PI * 2; for (let k = 0; k < len; k++) { const q = pts[pts.length - 1]; a += (r() - 0.5) * 1.2; pts.push([q[0] + Math.cos(a) * (5 + r() * 7), q[1] + Math.sin(a) * (5 + r() * 7)]); }
    for (const [dy, c] of [[1.5, 'rgba(255,240,215,.42)'], [0, 'rgba(40,26,16,.85)']]) { g.strokeStyle = c; g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(q[0], q[1] + dy) : g.moveTo(q[0], q[1] + dy)); g.stroke(); } };
  for (let k = 0; k < 22; k++) crack(r() * w, r() * h, 4 + (r() * 9 | 0));
  for (let k = 0; k < 70; k++) { const x = r() * w, yy = r() * h, rr = 1.5 + r() * 4; g.fillStyle = 'rgba(56,40,28,.42)'; g.beginPath(); g.arc(x, yy, rr, 0, 7); g.fill(); g.fillStyle = 'rgba(255,244,222,.3)'; g.beginPath(); g.arc(x - 0.9, yy - 0.9, rr * 0.55, 0, 7); g.fill(); } // pits with a lit lip
  for (let k = 0; k < 1200; k++) { g.fillStyle = r() < 0.5 ? 'rgba(80,60,40,.2)' : 'rgba(255,250,235,.18)'; g.fillRect(r() * w, r() * h, 2, 2); }
  for (let k = 0; k < 90; k++) { g.fillStyle = 'rgba(255,255,240,.85)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); } }); // mica glints
const CAVE49 = []; // round 49: the cave's new unlit parts (lanterns, crystals, glow strips, the grotto rock), merged into one mesh below
function TB() { const b = { pos: [], col: [], uv: [] }; b.tri = (a, c, d, ca, cc, cd, ua, uc, ud) => { b.pos.push(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]); for (const q of [ca, cc || ca, cd || ca]) b.col.push(q.r, q.g, q.b); if (ua) b.uv.push(ua[0], ua[1], uc[0], uc[1], ud[0], ud[1]); };
  b.quad = (a, c, d, e, ca, cc, cd, ce, uv) => { b.tri(a, c, d, ca, cc, cd, uv && uv[0], uv && uv[1], uv && uv[2]); b.tri(a, d, e, ca, cd, ce || ca, uv && uv[0], uv && uv[2], uv && uv[3]); };
  b.geo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); if (b.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.computeVertexNormals(); return g; }; return b; } // triangles with a colour per vertex, mergeable
// ---------------- the sea cave: a rock tunnel through Gull Rock, glowing crystals inside ----------------
// Built as one piece: the tube you drive through, the rock mass over it (hugging the cutting either side), and a
// solid portal face at each end with a sandstone rim, so there are no seams, holes or see-through floors.
// Round 49: the sea window's three arches are cut out of the tube's sea-side wall (the sill stays, 0.9 m high, as the wall), with
// the grotto built behind them from the same rows.
const CRY = [];
{
  const segs = 16, r = rnd(33), sA = CAVE0 - 2, sB = CAVE1 + 2, ds = 1.5;
  const tube = { pos: [], col: [], idx: [], uv: [] }, rock = { pos: [], col: [], idx: [] }, cap = { pos: [], col: [], idx: [] };
  const rows = []; let nRows = 0;
  const RK = [0x8f7c68, 0x9d8a74, 0xa89480, 0x86735f].map(col), GR = col(0x6aa84a), TUBEC = col(0x8a7a68);
  for (let s = sA; s <= sB + 0.01; s += ds) {
    const i = sIdx(s), p = S[i]; const L = -p.wl - 0.8, R = p.wr + 0.8, c = (L + R) / 2, hw = (R - L) / 2, H0 = p.h;
    const tv = [], mv = [];
    for (let j = 0; j <= segs; j++) {
      const a = Math.PI * j / segs, sa = Math.sin(a), ca = Math.cos(a);
      const base = Math.max(roadY(i, Math.max(-p.rl, Math.min(p.rr, c - ca * hw))), H0) - 0.6;
      // tube: constant arch (a little lumpy), so the portals line up exactly with it
      const lat = c - ca * hw * (1 + 0.04 * Math.sin(s * 0.3 + j)), y0 = base + sa * (11 + 1.2 * Math.sin(s * 0.11 + j * 1.3));
      const y = (j === segs - 1 && s > GROT.s0 - 1.6 && s < GROT.s1 + 1.6) ? Math.min(y0, base + 1.5) : y0; // round 49: the sea window's sill, 0.9 m above the road
      tv.push([p.x + p.nx * lat, y, p.z + p.nz * lat]);
      // rock mass: a dome wider than the tube that never dips under the hillside around it
      const mlat = c - ca * (hw + 21), mx = p.x + p.nx * mlat, mz = p.z + p.nz * mlat; const th = terrainH(mx, mz);
      let my = H0 + Math.pow(sa, 0.55) * (17 + 2.5 * Math.sin(s * 0.07 + j)); my = (j === 0 || j === segs) ? Math.min(my, th - 1.5) : Math.max(my, th + 0.6);
      mv.push([mx, my, mz]);
    }
    rows.push({ s, p, tv, mv });
    let arc = 0; // round 49: rock texture coordinates (metres round the arch)
    for (let j = 0; j <= segs; j++) {
      if (j) arc += Math.hypot(tv[j][0] - tv[j - 1][0], tv[j][1] - tv[j - 1][1], tv[j][2] - tv[j - 1][2]); tube.uv.push(s / 2.5, arc / 2.5);
      tube.pos.push(...tv[j]); const v = 0.88 + 0.16 * Math.sin(s * 0.23 + j * 2.1) + 0.08 * r(); const tc = caveLampLit(tv[j], TUBEC.clone().multiplyScalar(v * 1.35)); { const l = (tv[j][0] - p.x) * p.nx + (tv[j][2] - p.z) * p.nz, hh = tv[j][1] - p.h; for (const fl of [p.wr - 1.6, -p.wl + 1.6]) { const w = 0.55 * Math.exp(-((l - fl) ** 2 + (hh - 8.2) ** 2) / (2 * 2.6 * 2.6)); tc.r += w; tc.g += w * 0.78; tc.b += w * 0.5; } } tube.col.push(tc.r, tc.g, tc.b); // round 49: lantern light baked in, and the roof festoons' glow
      rock.pos.push(...mv[j]); const a = Math.PI * j / segs; const rc = RK[(r() * RK.length) | 0].clone().lerp(GR, Math.max(0, Math.sin(a) - 0.75) * 2.4 * (0.6 + 0.4 * r())); rock.col.push(rc.r, rc.g, rc.b);
    }
    if (nRows > 0) { const o = (nRows - 1) * (segs + 1), open = grotOpen(s - ds / 2); for (let j = 0; j < segs; j++) { const q = [o + j, o + segs + 1 + j, o + j + 1, o + j + 1, o + segs + 1 + j, o + segs + 2 + j]; if (!(open && j >= segs - 4 && j <= segs - 2)) tube.idx.push(...q); rock.idx.push(...q); } } // round 49: the arches
    nRows++;
    if (s > sA + 22 && s < sB - 22 && r() < 0.3) { const side = r() < 0.5 ? -1 : 1, aa = 0.15 + r() * 0.5; let lat = c - side * Math.cos(aa) * hw * 0.98; const wall = side < 0 ? p.wr : -p.wl; if (side < 0 ? lat < wall + 0.9 : lat > wall - 0.9) lat = wall + (side < 0 ? 0.9 : -0.9); const lat2 = side < 0 ? Math.max(lat, wall + 0.9) : Math.min(lat, wall - 0.9); const cr = [p.x + p.nx * lat2, Math.max(H0, roadY(i, Math.max(-p.rl, Math.min(p.rr, lat2)))) + Math.sin(aa) * 10 * 0.9, p.z + p.nz * lat2, r() * 6, 0.45 + r() * 0.8]; if (!(side < 0 && s > GROT.s0 - 2 && s < GROT.s1 + 2)) CRY.push(cr); } // crystals stay in the rock, clear of the kart's wall line (round 49: none in the sea window's arches)
  }
  // portal faces: rim of sandstone voussoirs round the arch, then solid rock out to the dome
  for (const [row, out] of [[rows[0], -1], [rows[rows.length - 1], 1]]) {
    const p = row.p, tx = p.tx * out, tz = p.tz * out;
    const rimOut = (v, k) => [v[0] + tx * k, v[1], v[2] + tz * k];
    for (let j = 0; j < segs; j++) {
      const A = row.tv[j], B = row.tv[j + 1], Mj = row.mv[j], Mk = row.mv[j + 1];
      const lerp3 = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, P[2] + (Q[2] - P[2]) * t];
      const rA = lerp3(A, Mj, 0.14), rB = lerp3(B, Mk, 0.14);
      const quad = (a, b, c2, d, cl) => { const o = cap.pos.length / 3; cap.pos.push(...a, ...b, ...c2, ...d); for (let q = 0; q < 4; q++) cap.col.push(cl.r, cl.g, cl.b); cap.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      const sand = col(j % 2 ? 0xe9d3a8 : 0xd9bf90);
      quad(rimOut(A, 0.7), rimOut(B, 0.7), rimOut(rB, 0.7), rimOut(rA, 0.7), sand);                       // rim front
      quad(A, B, rimOut(B, 0.7), rimOut(A, 0.7), sand.clone().multiplyScalar(0.8));                        // rim soffit
      quad(rA, rB, Mk, Mj, RK[j % RK.length].clone().multiplyScalar(0.92));                                 // rock face
      quad(rimOut(rA, 0.7), rimOut(rB, 0.7), rB, rA, sand.clone().multiplyScalar(0.9));                    // rim outer edge
    }
  }
  const mk = (b, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); if (b.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setIndex(b.idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); scene.add(m); return m; };
  mk(tube, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x2a231c, map: caveRockTex })); // round 49: lantern-lit rock strata (was flat colour)
  // festoon lights strung along both sides of the roof, and cat's eyes on the edge lines: the cave stays readable on a phone
  { const bulbs = [], bc = [], eyes = []; const BC = [0xffd25a, 0xff9a3a, 0xfff2c0, 0x7fe8ff].map(col);
    for (let s = CAVE0 + 4; s < CAVE1 - 2; s += 1.6) { const i = sIdx(s), p = S[i], u = ((s - CAVE0) % 12) / 12, sag = 1.1 * 4 * u * (1 - u);
      for (const side of [1, -1]) { const lat = side > 0 ? p.wr - 1.6 : -p.wl + 1.6; bulbs.push([p.x + p.nx * lat, p.h + 8.6 - sag + (side > 0 && track.ledgeAt && track.ledgeAt(s, lat) ? 0 : 0), p.z + p.nz * lat, 0, 1]); bc.push(BC[((s / 1.6) | 0) % BC.length]); } }
    for (let s = CAVE0 - 30; s < CAVE1 + 2; s += 6) { const i = sIdx(s), p = S[i]; for (const lat of [p.rr - 0.58, -p.rl + 0.58]) eyes.push([p.x + p.nx * lat, roadY(i, lat) + 0.06, p.z + p.nz * lat, -p.a, 1]); }
    instanced(new THREE.SphereGeometry(0.2, 6, 4), bulbs, new THREE.MeshBasicMaterial({ color: 0xffffff }), bc, false);
    instanced(new THREE.BoxGeometry(0.22, 0.08, 0.14), eyes, new THREE.MeshBasicMaterial({ color: 0xfff6c8 }), null, false); }
  SH(mk(rock, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), true, true);
  SH(mk(cap, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), true, true);
  // ---- round 49: the sea window's grotto, behind the arches, built from the same rows (its rock meets the cut edges of the tube
  // exactly): a vault out to 10.6 m past the wall line, a stone sill cap, rock down into the pool; lit by the daylight coming in
  // through the sea arch at the far side (baked colours: brighter towards the arch, a ripple of reflected pool light on the vault)
  { const G = rows.filter(rw => rw.s > GROT.s0 - 0.75 && rw.s < GROT.s1 + 0.75), tb = TB(), RC = col(0xd2ab80), TEAL = col(0x7ff0e6), GOLDL = col(0xffd08a);
    const prof = rw => { const p = rw.p, y0 = roadY(sIdx(rw.s), p.rr), w = p.wr, P = (l, h) => [p.x + p.nx * (w + l), y0 + h, p.z + p.nz * (w + l)];
      return [rw.tv[segs - 4], P(1.0, 9.8), P(4.0, 10.8), P(7.4, 10.2), P(10.2, 8.4), P(10.6, 6.2), P(10.6, -4.5), P(1.6, -4.5), P(1.6, 0.9), rw.tv[segs - 1]]; };
    const lit = (v, rw) => { const p = rw.p, l = (v[0] - p.x) * p.nx + (v[2] - p.z) * p.nz - p.wr, h = v[1] - roadY(sIdx(rw.s), p.rr);
      const c = RC.clone().multiplyScalar(0.5 + 0.55 * smoothstep(-1, 10.6, l)); if (h > 4) c.lerp(TEAL, 0.22 + 0.18 * Math.sin(rw.s * 0.9 + l * 1.3)); else if (l > 9) c.lerp(GOLDL, 0.4); return c; };
    const arc = P => { const o = [0]; for (let k = 1; k < P.length; k++) o.push(o[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1], P[k][2] - P[k - 1][2])); return o; };
    for (let n = 0; n + 1 < G.length; n++) { const A = prof(G[n]), B = prof(G[n + 1]), aa = arc(A), ab = arc(B), ua = G[n].s / 2.5, ub = G[n + 1].s / 2.5; for (let k = 0; k + 1 < A.length; k++) tb.quad(A[k], B[k], B[k + 1], A[k + 1], lit(A[k], G[n]), lit(B[k], G[n + 1]), lit(B[k + 1], G[n + 1]), lit(A[k + 1], G[n]), [[ua, aa[k] / 2.5], [ub, ab[k] / 2.5], [ub, ab[k + 1] / 2.5], [ua, aa[k + 1] / 2.5]]); }
    for (const rw of [G[0], G[G.length - 1]]) { const poly = [...prof(rw), rw.tv[segs - 2], rw.tv[segs - 3]], cen = [0, 0, 0]; for (const v of poly) for (let q = 0; q < 3; q++) cen[q] += v[q] / poly.length; // end walls: the arches' side reveals
      const pu = v => [((v[0] - rw.p.x) * rw.p.nx + (v[2] - rw.p.z) * rw.p.nz) / 2.5, v[1] / 2.5]; for (let k = 0; k < poly.length; k++) tb.tri(cen, poly[k], poly[(k + 1) % poly.length], lit(cen, rw), lit(poly[k], rw), lit(poly[(k + 1) % poly.length], rw), pu(cen), pu(poly[k]), pu(poly[(k + 1) % poly.length])); }
    scene.add(new THREE.Mesh(tb.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, map: caveRockTex, side: THREE.DoubleSide }))); } // its own mesh: textured rock
  const cg = new THREE.OctahedronGeometry(1, 0); cg.scale(0.6, 1.6, 0.6);
  instanced(cg, CRY.map(c => [c[0], c[1], c[2], c[3], c[4]]), new THREE.MeshBasicMaterial({ color: 0xffffff }), CRY.map((c, j) => col(j % 3 ? 0x5ff4ff : 0xc77dff)), false);
  // the rock wall between the ledge and the low road: lumpy rock in the cave's own colours, faces leaning back from
  // the collision line (never over the lanes), crystals on it and a lit split sign on its nose
  const md = F.medians[2]; const dv = { pos: [], col: [], idx: [], uv: [] }, HS = [-0.3, 0.9, 2.4, 4.2, 6.4, 9.0], rr = rnd(43), dCry = [];
  const nz = (s, k) => 0.5 + 0.3 * Math.sin(s * 0.43 + k * 1.7) + 0.2 * Math.sin(s * 1.21 + k * 2.9);
  for (const sd of [-1, 1]) { const v0 = dv.pos.length / 3; let nRow = 0;
    for (let s = md.s0; s <= md.s1 + 0.01; s += 1) { const ss = Math.min(md.s1 - 0.001, Math.max(md.s0 + 0.001, s)), i = sIdx(ss), p = S[i], m = track.medianAt(ss) || { a: (md.a + md.b) / 2, b: (md.a + md.b) / 2 };
      const e = sd < 0 ? m.a : m.b, sc = Math.min(1, (m.b - m.a) / 2 / 1.2), base = roadY(i, e); let py = -1e9;
      for (let k = 0; k <= HS.length; k++) { const top = k === HS.length; const inset = (k === 0 ? 0.03 : 0.1 + 0.5 * nz(s, k + (sd > 0 ? 7 : 0)) + (top ? 0.3 : 0)) * sc, lat = e - sd * inset;
        let yy = top ? p.h + 12 : base + HS[k]; yy = Math.max(yy, py + 0.4); py = yy; dv.pos.push(p.x + p.nx * lat, yy, p.z + p.nz * lat); dv.uv.push(s / 2.5, (yy - base) / 2.5);
        const c = RK[(rr() * RK.length) | 0].clone().multiplyScalar((0.92 + 0.22 * nz(s * 0.7, k) - (k === 0 ? 0.15 : 0)) * 1.3); if (k <= 2) c.lerp(col(0xff7a52), 0.32 * (1 - k / 3) * Math.min(1, (m.b - m.a) / 2)); dv.col.push(c.r, c.g, c.b); } // round 49: lighter, and lit red at its foot by the glow strips
      const R = HS.length + 1; if (nRow > 0) { const o = v0 + (nRow - 1) * R; for (let k = 0; k < R - 1; k++) dv.idx.push(o + k, o + R + k, o + k + 1, o + k + 1, o + R + k, o + R + k + 1); }
      nRow++;
      if (s > md.s0 + 16 && s < md.s1 - 10 && rr() < 0.22) { const lat = e - sd * 0.15 * sc; dCry.push([p.x + p.nx * lat, base + 2.6 + rr() * 3.5, p.z + p.nz * lat, rr() * 6, 0.35 + rr() * 0.4]); } } }
  { const cg2 = new THREE.OctahedronGeometry(1, 0); cg2.scale(0.6, 1.6, 0.6); instanced(cg2, dCry, new THREE.MeshBasicMaterial({ color: 0xffffff }), dCry.map((c, j) => col(j % 2 ? 0x5ff4ff : 0xc77dff)), false); }
  mk(dv, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x2a231c, map: caveRockTex })); // round 49: textured too
  { const sTex = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#fff2c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f6fd0'; g.fillRect(4, 4, w - 8, h - 8); g.fillStyle = '#ffffff';
      for (const d of [-1, 1]) { g.save(); g.translate(w / 2 + d * 30, h / 2); g.scale(d, 1); g.beginPath(); g.moveTo(-14, 10); g.lineTo(6, -10); g.lineTo(-4, -10); g.lineTo(-4, -18); g.lineTo(18, -18); g.lineTo(18, 4); g.lineTo(10, 4); g.lineTo(10, -4); g.lineTo(-8, 16); g.closePath(); g.fill(); g.restore(); } });
    const sn = md.s0 + 9, ii = sIdx(sn), q = S[ii], mm = track.medianAt(sn), mc = (mm.a + mm.b) / 2, bx = q.x + q.nx * mc, bz = q.z + q.nz * mc, by = Math.max(roadY(ii, mm.a), roadY(ii, mm.b));
    const brd = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide })); brd.position.set(bx - q.tx * 1.2, by + 3.6, bz - q.tz * 1.2); brd.rotation.y = Math.atan2(-q.tx, -q.tz); scene.add(brd); }
}
// ---------------- round 49: Champion's Cave lit like a show (expert fix 5.1) ----------------
// The lanterns (CAVE_LAMPS, above), crystal clusters at the foot of the walls between them (sea-cave cyan and violet, every third
// one gold), gold glow strips along both road edges, red ones along the foot of the rock between the lanes, bright dashed centre
// lines, gold crystals round the sea window, and behind the window a sunlit pool with a sea arch onto the bay at golden hour. It all
// glows (unlit); the paint lies flat 3.5 cm above the road with a polygon offset; everything else stands outside the walls. Draw
// calls: one for the lanterns, crystals, paint and grotto rock, one each for the pool, the sea arch and the soft light.
let W_pool = null;
{
  const parts = CAVE49, r = rnd(4901), DK = 0x2b2531, md = F.medians[2], octa = new THREE.OctahedronGeometry(1, 0);
  // lanterns: an iron post, a glowing glass box with a band and corner bars, plates and a pyramid cap
  const LG = { post: new THREE.CylinderGeometry(0.06, 0.085, 1.52, 6), plate: new THREE.BoxGeometry(0.52, 0.06, 0.52), glass: new THREE.BoxGeometry(0.42, 0.56, 0.42), band: new THREE.BoxGeometry(0.45, 0.05, 0.45), bar: new THREE.BoxGeometry(0.05, 0.6, 0.05), cap: new THREE.ConeGeometry(0.37, 0.32, 4) };
  for (const L of CAVE_LAMPS) { const ry = -L.a, cs = Math.cos(ry), sn = Math.sin(ry), glass = L.red ? 0xff4b36 : 0xffcc4a;
    const put = (geo, c, lx, y, lz, rot) => parts.push(part(geo, c, MX(L.x + lx * cs + lz * sn, L.y + y, L.z - lx * sn + lz * cs, ry + (rot || 0))));
    put(LG.post, DK, 0, 0.76, 0); put(LG.plate, DK, 0, 1.5, 0); put(LG.plate, DK, 0, 2.12, 0); put(LG.glass, glass, 0, 1.81, 0); put(LG.band, DK, 0, 1.81, 0);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) put(LG.bar, DK, a * 0.205, 1.81, b * 0.205);
    put(LG.cap, DK, 0, 2.31, 0, Math.PI / 4); }
  // crystal clusters: one tall crystal and a few smaller ones leaning out of the rock at the foot of the wall
  const CC = [0x5ff4ff, 0xc77dff, 0x8ff0ff, 0xd99bff], GOLD = [0xffc21f, 0xffe7a0];
  const cluster = (x, y, z, ry, sc, gold, n) => { parts.push(part(octa, gold ? GOLD[0] : CC[(r() * CC.length) | 0], MX(x, y + 0.95 * sc, z, ry, 0.3 * sc, 1.2 * sc, 0.3 * sc)));
    for (let k = 0; k < n; k++) { const a = ry + k * 2.1 + r(), d = 0.32 * sc, s2 = (0.5 + r() * 0.3) * sc; parts.push(part(octa, gold ? GOLD[k % 2] : CC[(r() * CC.length) | 0], MX(x + Math.cos(a) * d, y + 0.6 * s2, z + Math.sin(a) * d, 0, 0.24 * s2, 0.9 * s2, 0.24 * s2, Math.sin(a) * 0.45, -Math.cos(a) * 0.45))); } };
  { let n = 0; for (let s = CAVE0 + 5; s < CAVE1 - 3; s += 3, n++) { const sd = n % 2 ? -1 : 1; if (sd > 0 && s > GROT.s0 - 1.5 && s < GROT.s1 + 1.5) continue; // opposite each lantern, so on each wall a cluster sits between two lanterns
    const i = sIdx(s), p = S[i], lat = sd > 0 ? p.wr + 0.55 : -p.wl - 0.55; cluster(p.x + p.nx * lat, roadY(i, sd > 0 ? p.rr : -p.rl) - 0.1, p.z + p.nz * lat, -p.a, 1.0 + r() * 0.35, n % 3 === 0, 3); } }
  // a crystal pivoting on its base: tilted across the road (tn, about the road direction) and along it (tt), then turned to the road
  const crys = (x, y, z, ry, sx, sy, sz, tn, tt, c) => parts.push(part(part(part(octa, c, MX(0, sy * 0.95, 0, 0, sx, sy, sz)), c, MX(0, 0, 0, 0, 1, 1, 1, tn, tt)), c, MX(x, y, z, ry)));
  // crystals higher up the walls (3.2-4.6 m, where the arch has curved in over the verge), leaning out over the road edge, one
  // above each foot cluster: they stay outside the wall line below 3 m and far outside the camera's corridor
  { let n = 0; for (let s = CAVE0 + 5; s < CAVE1 - 3; s += 3, n++) { const sd = n % 2 ? -1 : 1; if (sd > 0 && s > GROT.s0 - 3 && s < GROT.s1 + 3) continue; const i = sIdx(s), p = S[i], lat = sd > 0 ? p.wr + 0.15 : -p.wl - 0.15, y = roadY(i, sd > 0 ? p.rr : -p.rl) + 3.2 + r() * 1.2, k = (n >> 1) % 3;
    for (let q = 0; q < 3; q++) { const sc = q ? 0.55 + r() * 0.2 : 0.9 + r() * 0.3, ds = q ? (q === 1 ? -0.45 : 0.45) : 0; crys(p.x + p.nx * lat + p.tx * ds, y - (q ? 0.15 : 0), p.z + p.nz * lat + p.tz * ds, -p.a, 0.26 * sc, 1.0 * sc, 0.26 * sc, -sd * (0.6 + r() * 0.25), (q ? -ds : 0) * 0.9, k === 0 ? GOLD[q % 2] : CC[(n + q) % CC.length]); } } }
  // crystals at the foot of the rock between the two lanes (it is each lane's inner edge), standing inside the rock's footprint
  { let n = 0; for (let s = md.s0 + 13; s < md.s1 - 12; s += 3, n++) { const m = track.medianAt(s); if (!m || m.b - m.a < 2) continue; const sd = n % 2 ? 1 : -1, i = sIdx(s), p = S[i], e = sd < 0 ? m.a : m.b, lat = e - sd * 0.4, y = roadY(i, e) - 0.1;
    for (let q = 0; q < 3; q++) { const sc = q ? 0.5 + r() * 0.2 : 0.95 + r() * 0.35, ds = q ? (q === 1 ? -0.5 : 0.5) : 0; crys(p.x + p.nx * lat + p.tx * ds, y, p.z + p.nz * lat + p.tz * ds, -p.a, 0.28 * sc, 1.1 * sc, 0.28 * sc, 0, -ds * 0.7, n % 3 === 0 ? GOLD[q % 2] : CC[(n * 2 + q) % CC.length]); } } }
  // the sea window: gold crystals along the sill and a big gold cluster at each pillar and at both ends
  for (let s = GROT.s0 + 1.2; s < GROT.s1 - 1; s += 2.4) { if (!grotOpen(s)) continue; const i = sIdx(s), p = S[i], lat = p.wr + 0.85; cluster(p.x + p.nx * lat, roadY(i, p.rr) + 0.9, p.z + p.nz * lat, -p.a, 0.42 + r() * 0.2, true, 2); }
  for (const s of [GROT.s0, GROT.s0 + 11, GROT.s0 + 23, GROT.s1]) { const i = sIdx(s), p = S[i], lat = p.wr + 0.6; cluster(p.x + p.nx * lat, roadY(i, p.rr) - 0.1, p.z + p.nz * lat, -p.a, 1.25, true, 4); }
  // road paint: gold glow strips at both road edges, red ones at the foot of the rock between the lanes, dashed centre lines
  const paint = TB(), PY = 0.035, GS = col(0xffcf3a), RS = col(0xff4a3a), WS = col(0xfff3d2);
  const ribbon = (a, b, latFn, c, dash, per, skip) => { for (let s = a; s < b - 0.01; s += 1) { if (dash && ((s - a) % per) >= dash) continue; if (skip && skip(s)) continue; const s2 = Math.min(b, s + 1), i0 = sIdx(s), i1 = sIdx(s2), L0 = latFn(i0, s), L1 = latFn(i1, s2); if (!L0 || !L1) continue;
      const p0 = S[i0], p1 = S[i1], V = (p, i, l) => [p.x + p.nx * l, roadY(i, l) + PY, p.z + p.nz * l], cc = typeof c === 'function' ? c(s) : c; paint.quad(V(p0, i0, L0[0]), V(p1, i1, L1[0]), V(p1, i1, L1[1]), V(p0, i0, L0[1]), cc); } };
  const rope = s => (Math.floor(s) % 3 === 2 ? RS : GS); // like the ring ropes outside: two metres gold, one red
  ribbon(CAVE0 - 6, CAVE1 + 1, i => [S[i].rr - 0.38, S[i].rr - 0.04], rope); ribbon(CAVE0 - 6, CAVE1 + 1, i => [-S[i].rl + 0.04, -S[i].rl + 0.38], rope);
  const mAt = s => { const m = track.medianAt(s); return m && m.b - m.a > 1.2 ? m : null; };
  ribbon(md.s0, md.s1, (i, s) => { const m = mAt(s); return m && [m.a - 0.34, m.a - 0.04]; }, RS); ribbon(md.s0, md.s1, (i, s) => { const m = mAt(s); return m && [m.b + 0.04, m.b + 0.34]; }, RS);
  const mid = i => { const c = (S[i].rr - S[i].rl) / 2; return [c - 0.2, c + 0.2]; }, pad = s => s > FM.lip - 31 && s < FM.lip - 19; // no paint under the glide pad
  ribbon(CAVE0 - 6, md.s0 + 1, mid, WS, 3, 6); ribbon(md.s1 + 1, CAVE1 + 1, mid, WS, 3, 6, pad);
  const lane = (side) => (i, s) => { const m = mAt(s); if (!m) return null; const c = side < 0 ? (m.a - S[i].rl) / 2 : (m.b + S[i].rr) / 2; return [c - 0.2, c + 0.2]; }; // a lane line down the middle of each lane beside the rock
  ribbon(md.s0 + 4, md.s1 - 4, lane(-1), WS, 3, 6); ribbon(md.s0 + 4, md.s1 - 4, lane(1), WS, 3, 6, s => F.dash.some(d => !d.glide && s > d.s0 - 1 && s < d.s1 + 1)); // not across the ledge's dash pad
  parts.push(paint.geo());
  const glow = new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); scene.add(glow);
  // the grotto pool (sunlit water, rippling) and the sea arch at its far side: the bay at golden hour through the rock
  const poolTex = canvasTex(128, 128, (g, w, h) => { const rr = rnd(77); g.fillStyle = '#25c4d2'; g.fillRect(0, 0, w, h); for (let k = 0; k < 18; k++) { g.fillStyle = `rgba(10,120,150,${0.12 + rr() * 0.15})`; g.beginPath(); g.arc(rr() * w, rr() * h, 6 + rr() * 14, 0, 7); g.fill(); }
    g.lineWidth = 2; for (let k = 0; k < 60; k++) { const x = rr() * w, y = rr() * h; g.strokeStyle = `rgba(215,255,255,${0.35 + rr() * 0.45})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6 + rr() * 8, y - 6 + rr() * 12, x + 12 + rr() * 14, y + (rr() - 0.5) * 8); g.stroke(); } });
  W_pool = poolTex;
  const G = []; for (let s = GROT.s0 - 0.75; s <= GROT.s1 + 0.76; s += 1.5) G.push(s);
  const wb = MB(), vb = MB();
  for (let n = 0; n + 1 < G.length; n++) { const ia = sIdx(G[n]), ib = sIdx(G[n + 1]), pa = S[ia], pb = S[ib], ya = roadY(ia, pa.rr), yb = roadY(ib, pb.rr);
    const P = (p, y, l, h) => [p.x + p.nx * (p.wr + l), y + h, p.z + p.nz * (p.wr + l)], ua = (G[n] - GROT.s0) / (GROT.s1 - GROT.s0), ub = (G[n + 1] - GROT.s0) / (GROT.s1 - GROT.s0);
    wb.quad(P(pa, ya, 1.6, 0.3), P(pb, yb, 1.6, 0.3), P(pb, yb, 10.6, 0.3), P(pa, ya, 10.6, 0.3), [[G[n] / 6, 0.27], [G[n + 1] / 6, 0.27], [G[n + 1] / 6, 1.77], [G[n] / 6, 1.77]]);
    vb.quad(P(pa, ya, 10.45, 0.25), P(pb, yb, 10.45, 0.25), P(pb, yb, 10.45, 6.0), P(pa, ya, 10.45, 6.0), [[ua, 0], [ub, 0], [ub, 1], [ua, 1]]); }
  wb.mesh(new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffffff }));
  const vistaTex = canvasTex(512, 96, (g, w, h) => { const rr = rnd(491), HZ = 52; // sky, sun, distant headlands, the sea, all framed by the arch's rock
    const sky = g.createLinearGradient(0, 0, 0, HZ); sky.addColorStop(0, '#8a6cc0'); sky.addColorStop(0.45, '#f08aa0'); sky.addColorStop(1, '#ffd07a'); g.fillStyle = sky; g.fillRect(0, 0, w, HZ);
    const sun = g.createRadialGradient(300, HZ - 8, 0, 300, HZ - 8, 60); sun.addColorStop(0, 'rgba(255,248,220,1)'); sun.addColorStop(0.18, 'rgba(255,225,150,.95)'); sun.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = sun; g.fillRect(0, 0, w, HZ);
    g.fillStyle = '#b48fb4'; for (const [x0, ww, hh] of [[20, 120, 9], [150, 70, 6], [390, 110, 11]]) { g.beginPath(); g.moveTo(x0, HZ); g.quadraticCurveTo(x0 + ww / 2, HZ - hh * 2, x0 + ww, HZ); g.fill(); }
    const sea = g.createLinearGradient(0, HZ, 0, h); sea.addColorStop(0, '#3a7fc8'); sea.addColorStop(0.55, '#1fa6c8'); sea.addColorStop(1, '#2bd0d8'); g.fillStyle = sea; g.fillRect(0, HZ, w, h - HZ);
    g.fillStyle = 'rgba(255,236,170,.85)'; for (let k = 0; k < 70; k++) { const y = HZ + 2 + rr() * (h - HZ - 4), x = 300 + (rr() - 0.5) * (40 + (y - HZ) * 5); g.fillRect(x, y, 3 + rr() * 9, 1.5); } // the sun's path on the water
    g.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 90; k++) g.fillRect(rr() * w, HZ + 3 + rr() * (h - HZ - 3), 2 + rr() * 6, 1);
    g.fillStyle = '#f4efe6'; g.beginPath(); g.moveTo(118, HZ + 4); g.lineTo(130, HZ + 4); g.lineTo(127, HZ + 8); g.lineTo(121, HZ + 8); g.fill(); g.beginPath(); g.moveTo(124, HZ + 3); g.lineTo(124, HZ - 12); g.lineTo(133, HZ + 2); g.fill(); // a sailing boat
    g.fillStyle = '#9a7656'; for (const x0 of [-30, 150, 330, 510]) { g.beginPath(); g.moveTo(x0 - 40, 0); g.lineTo(x0 + 40, 0); g.lineTo(x0 + 26, 14); g.quadraticCurveTo(x0 + 10, 40, x0 + 14, h); g.lineTo(x0 - 14, h); g.quadraticCurveTo(x0 - 10, 40, x0 - 26, 14); g.closePath(); g.fill(); } // rock pillars of the arch
    g.fillStyle = '#7d5f46'; g.fillRect(0, 0, w, 5); for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 8, 9 + rr() * 6); g.lineTo(x + 16, 4); g.fill(); } }); // the arch's rough top edge
  vb.mesh(new THREE.MeshBasicMaterial({ map: vistaTex }));
  // soft light (additive): warm pools on the road under every lantern, and shafts of sun through the sea arch onto the pool
  const lightTex = canvasTex(128, 64, (g, w, h) => { g.clearRect(0, 0, w, h); const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.45, 'rgba(255,255,255,.45)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    for (let x = 64; x < 128; x++) { const u = (x - 64) / 63, a = Math.pow(Math.sin(Math.PI * u), 2) * (0.75 + 0.25 * Math.sin(u * 23)); for (let y = 0; y < 64; y++) { g.fillStyle = `rgba(255,255,255,${(a * (0.25 + 0.75 * y / 63)).toFixed(3)})`; g.fillRect(x, y, 1, 1); } } });
  const lb = MB();
  for (const L of CAVE_LAMPS) { const sa = L.s - 2.8, sb = L.s + 2.8, ia = sIdx(sa), ib = sIdx(sb), pa = S[ia], pb = S[ib], w0 = L.sd > 0 ? 'wr' : 'wl', ex = (p, i, d) => { const l = L.sd * (p[w0] - d); return [p.x + p.nx * l, roadY(i, L.sd > 0 ? Math.min(l, p.rr) : Math.max(l, -p.rl)) + 0.05, p.z + p.nz * l]; };
    lb.quad(ex(pa, ia, 0), ex(pb, ib, 0), ex(pb, ib, 3.4), ex(pa, ia, 3.4), [[0.25, 0], [0.25, 1], [0, 1], [0, 0]], L.c.clone().multiplyScalar(0.55)); }
  for (const s of [GROT.s0 + 4, GROT.s0 + 16, GROT.s0 + 28]) { const ia = sIdx(s - 3), ib = sIdx(s + 3), pa = S[ia], pb = S[ib], ya = roadY(ia, pa.rr), yb = roadY(ib, pb.rr), P = (p, y, l, h) => [p.x + p.nx * (p.wr + l), y + h, p.z + p.nz * (p.wr + l)];
    lb.quad(P(pa, ya, 10.2, 6.6), P(pb, yb, 10.2, 6.6), P(pb, yb, 0.4, 0.4), P(pa, ya, 0.4, 0.4), [[0.5, 0], [1, 0], [1, 1], [0.5, 1]], col(0xffd890)); }
  lb.mesh(new THREE.MeshBasicMaterial({ map: lightTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
}
// the canal edge: a low stone wall between the water and the quay
{
  const md = F.medians[1]; const b = MB();
  for (let s = md.s0; s < md.s1; s += 1) { const i = sIdx(s), i2 = sIdx(s + 1), p = S[i], q = S[i2]; const m1 = track.medianAt(s), m2 = track.medianAt(s + 1); if (!m1 || !m2) continue;
    const top1 = roadY(i, 1.0) + 0.5, top2 = roadY(i2, 1.0) + 0.5, cc = col(0xeadcc2);
    for (const [la, lb] of [[m1.a, m2.a], [m1.b, m2.b]]) b.quad([p.x + p.nx * la, roadY(i, la) - 1.2, p.z + p.nz * la], [q.x + q.nx * lb, roadY(i2, lb) - 1.2, q.z + q.nz * lb], [q.x + q.nx * lb, top2, q.z + q.nz * lb], [p.x + p.nx * la, top1, p.z + p.nz * la], [[s / 3, 0], [(s + 1) / 3, 0], [(s + 1) / 3, 0.6], [s / 3, 0.6]], cc);
    b.quad([p.x + p.nx * m1.a, top1, p.z + p.nz * m1.a], [q.x + q.nx * m2.a, top2, q.z + q.nz * m2.a], [q.x + q.nx * m2.b, top2, q.z + q.nz * m2.b], [p.x + p.nx * m1.b, top1, p.z + p.nz * m1.b], [[0, 0], [0.3, 0], [0.3, 0.2], [0, 0.2]], cc); }
  SH(b.mesh(new THREE.MeshLambertMaterial({ map: stoneTex, vertexColors: true, side: THREE.DoubleSide })), true, true);
}

// ---------------- landmarks and set pieces ----------------
const W = { boats: null, boatList: [], gulls: [], rings: [], buoys: [], waves: [], trams: [], beam: null, blades: null, jet: null, crowds: [] };
// lighthouse on the rocky point just outside the exit of the lighthouse turn (round 46: it stood at the centre of its own
// turn and was never in the chase camera's view there; now it is in frame for ~2 s of the turn and grows on the clifftop approach)
{
  const gy = terrainH(LH.x, LH.z), toRoad = (() => { const nr = nearRoad(LH.x, LH.z), p = S[nr.i]; return Math.atan2(p.z - LH.z, p.x - LH.x); })();
  const stripeT = canvasTex(64, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e8283c' : '#ffffff'; g.fillRect(0, i * h / 8, w, h / 8); } g.fillStyle = 'rgba(40,60,80,.55)'; for (const y of [40, 104, 168]) g.fillRect(28, y, 8, 12); });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 4.4, 30, 18), new THREE.MeshLambertMaterial({ map: stripeT })); tower.position.set(LH.x, gy + 16, LH.z); scene.add(SH(tower, true));
  const parts = [], dk = 0x2b2b3a;
  parts.push(part(new THREE.CylinderGeometry(5.2, 5.6, 2.2, 18), 0xf3e5cc, MX(LH.x, gy + 0.6, LH.z)));                 // stone plinth
  parts.push(part(new THREE.CylinderGeometry(4.7, 4.7, 0.6, 18), dk, MX(LH.x, gy + 31.3, LH.z)));                      // gallery floor
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; parts.push(part(new THREE.BoxGeometry(0.1, 1.1, 0.1), dk, MX(LH.x + Math.cos(a) * 4.55, gy + 32.15, LH.z + Math.sin(a) * 4.55))); }
  parts.push(part(new THREE.TorusGeometry(4.55, 0.07, 4, 24), dk, MX(LH.x, gy + 32.7, LH.z, 0, 1, 1, 1, Math.PI / 2)));
  parts.push(part(new THREE.CylinderGeometry(2.7, 2.7, 0.5, 14), 0xe8283c, MX(LH.x, gy + 37.2, LH.z)));
  parts.push(part(new THREE.ConeGeometry(3.2, 2.8, 14), 0xe8283c, MX(LH.x, gy + 38.8, LH.z))); parts.push(part(new THREE.SphereGeometry(0.45, 8, 6), 0xffd23a, MX(LH.x, gy + 40.4, LH.z)));
  // keeper's cottage on the landward side of the tower, a little garden wall and a flagpole
  const cx = LH.x + Math.cos(toRoad) * 8.5, cz = LH.z + Math.sin(toRoad) * 8.5, ry = -toRoad;
  parts.push(part(new THREE.BoxGeometry(6.5, 4.2, 7.5), 0xffffff, MX(cx, gy + 2.1, cz, ry))); parts.push(part(new THREE.BoxGeometry(6.9, 0.3, 7.9), 0xe9d6b8, MX(cx, gy + 4.3, cz, ry)));
  parts.push(part(new THREE.BoxGeometry(1.2, 2.2, 0.15), 0x1f6bff, MX(cx + Math.cos(toRoad) * 3.8, gy + 1.1, cz + Math.sin(toRoad) * 3.8, ry + Math.PI / 2)));
  for (const sd of [-1.8, 1.8]) parts.push(part(new THREE.BoxGeometry(1.0, 1.0, 0.15), 0x9fd3e8, MX(cx + Math.cos(toRoad) * 3.8 + Math.cos(toRoad + Math.PI / 2) * sd, gy + 2.6, cz + Math.sin(toRoad) * 3.8 + Math.sin(toRoad + Math.PI / 2) * sd, ry + Math.PI / 2)));
  parts.push(part(new THREE.CylinderGeometry(0.08, 0.1, 9, 6), 0xeeeeee, MX(LH.x + Math.cos(toRoad + 1.2) * 7, gy + 4.5, LH.z + Math.sin(toRoad + 1.2) * 7)));
  parts.push(part(new THREE.BoxGeometry(0.05, 1.3, 2.2), 0x1f7fd6, MX(LH.x + Math.cos(toRoad + 1.2) * 7, gy + 8.2, LH.z + Math.sin(toRoad + 1.2) * 7 + 1.1)));
  // rocks heaped round the point, down into the surf
  const r = rnd(161); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + r() * 0.3, R = 12 + r() * 6, x = LH.x + Math.cos(a) * R, z = LH.z + Math.sin(a) * R; if (coastDist(x, z) > 3) continue; const sc = 2.5 + r() * 3; parts.push(part(new THREE.DodecahedronGeometry(1, 0), [0xcdb592, 0xbfa684, 0xd6bf98][k % 3], MX(x, Math.max(-1.5, terrainH(x, z)) * 0.5 - 1, z, r() * 6, sc, sc * (1.4 + r()), sc))); }
  scene.add(SH(new THREE.Mesh(merge(parts), vcMat), true, true));
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 4.2, 12), new THREE.MeshBasicMaterial({ color: 0xfff3a0 })); lamp.position.set(LH.x, gy + 34.8, LH.z); scene.add(lamp);
  const beam = new THREE.Group(); beam.position.set(LH.x, gy + 34.8, LH.z); scene.add(beam); W.beam = beam; // (no beam planes in daylight: they read as a white streak)
}
// glide rings over the bay
{
  const rg = new THREE.TorusGeometry(1, 0.1, 8, 32);
  for (const r of F.rings) { const i = sIdx(r.s), p = S[i]; const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffd23a })); m.scale.setScalar(r.r); m.position.set(p.x + p.nx * r.lat, r.y, p.z + p.nz * r.lat); m.rotation.y = -p.a + Math.PI / 2; scene.add(m); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, (c, w, h) => { const gr = c.createRadialGradient(32, 32, 20, 32, 32, 32); gr.addColorStop(0, 'rgba(255,230,120,0)'); gr.addColorStop(0.7, 'rgba(255,230,120,.5)'); gr.addColorStop(1, 'rgba(255,230,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(r.r * 2.6, r.r * 2.6, 1); glow.position.copy(m.position); scene.add(glow); W.rings.push({ m, glow, s: r.s, t: 0 }); }
}
// breaking waves on the beach boardwalk: they only ever reach the sea-side lane, which is marked
{
  const wv = F.waves, wl0 = wv[0].lat0, sW0 = wv[0].s - 26, sW1 = wv[wv.length - 1].s + 14;
  const inW = i => !(S[i].s > sW0 && S[i].s < sW1);
  const laneTex = canvasTex(32, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h * 0.55); g.fillStyle = '#1f7fd6'; g.fillRect(0, h * 0.55, w, h * 0.45); });
  strip(i => [wl0 - 0.22, wl0 + 0.22], 0.03, new THREE.MeshLambertMaterial({ map: laneTex }), { skip: inW, tile: 3, uAcross: false });
  // where each wave lands: darker wet planks under a thin film of sea water (read as "this lane gets wet")
  const shTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(71); g.fillStyle = '#86dcee'; g.fillRect(0, 0, w, h); g.lineWidth = 3; for (let k = 0; k < 26; k++) { const y = r() * h, x = r() * w, l = 20 + r() * 40; g.strokeStyle = `rgba(255,255,255,${0.35 + r() * 0.4})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6, x + l, y); g.stroke(); } for (let k = 0; k < 60; k++) { g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 2.5, 0, 7); g.fill(); } });
  const wetM = new THREE.MeshLambertMaterial({ map: plankTex, color: 0xd2e6ee }), filmM = new THREE.MeshLambertMaterial({ map: shTex, transparent: true, opacity: 0.62, emissive: 0x123c46, depthWrite: false });
  for (const w of wv) { const a = w.s - w.len / 2 - 2, b = w.s + w.len / 2 + 2, sk = i => !(S[i].s > a && S[i].s < b);
    strip(i => [w.lat0 + 0.25, Math.min(w.lat1, S[i].rr)], 0.02, wetM, { skip: sk, tile: 5 }); strip(i => [w.lat0 + 0.35, Math.min(w.lat1, S[i].rr)], 0.05, filmM, { skip: sk, tile: 7 }); }
}
{
  const foamT = canvasTex(128, 64, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(0, 0, w, h); const r = rnd(3); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(150,215,240,${0.2 + r() * 0.4})`; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 6, 0, 7); g.fill(); } });
  for (const w of F.waves) {
    const i = sIdx(w.s), p = S[i];
    let coastLat = p.wr + 6; for (let o = p.wr + 1; o < p.wr + 40; o += 0.5) { if (coastDist(p.x + p.nx * o, p.z + p.nz * o) < 0) { coastLat = o; break; } }
    const sw = new THREE.Group(); sw.rotation.y = -p.a; // local x along the road, local z across it (towards the sea = +lat)
    const swell = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, w.len + 8, 14, 1, false, 0, Math.PI), new THREE.MeshLambertMaterial({ color: 0x5fd0f6, emissive: 0x1d6a8a, transparent: true, opacity: 0.92 })); swell.rotation.set(0, 0, Math.PI / 2); swell.scale.set(1, 1, 1.25); sw.add(swell);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.3, w.len + 9, 10, 1, false, 0, Math.PI), new THREE.MeshBasicMaterial({ map: foamT, transparent: true, opacity: 0.95 })); // foam reads bright white in the sun cap.rotation.set(0, 0, Math.PI / 2); cap.position.set(0, 2.6, -1.4); sw.add(cap);
    sw.position.set(p.x + p.nx * coastLat, -3, p.z + p.nz * coastLat); scene.add(sw);
    const foam = new THREE.Mesh(new THREE.BoxGeometry(w.len, 1.2, 1), new THREE.MeshBasicMaterial({ map: foamT, transparent: true, opacity: 0.9, depthWrite: false })); foam.rotation.y = -p.a; foam.visible = false; scene.add(foam);
    const warn = new THREE.Mesh(new THREE.PlaneGeometry(w.len, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd23a, side: THREE.DoubleSide })); warn.position.set(p.x + p.nx * (p.wr - 0.05), roadY(i, p.wr) + 1.2, p.z + p.nz * (p.wr - 0.05)); warn.rotation.y = -p.a; scene.add(warn);
    W.waves.push({ w, p, i, sw, swell, cap, foam, warn, coastLat });
  }
  // spray thrown up along the fence when each wave breaks (8 puffs a wave, one instanced mesh, scaled to 0 when idle)
  W.spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xf4fdff, transparent: true, opacity: 0.85, depthWrite: false }), F.waves.length * 8); W.spray.frustumCulled = false; scene.add(W.spray);
  { const d = new THREE.Object3D(); d.scale.setScalar(0); d.updateMatrix(); for (let j = 0; j < F.waves.length * 8; j++) W.spray.setMatrixAt(j, d.matrix); }
}
// humpback bridge on the causeway: balustrades and the arch underneath
{
  const hp = F.humps[1]; const m = new THREE.MeshLambertMaterial({ map: stoneTex, color: 0xf3e5cc });
  for (const side of [1, -1]) { const b = MB(); for (let s = hp.s - hp.w; s < hp.s + hp.w; s += 1) { const i = sIdx(s), i2 = sIdx(s + 1), p = S[i], q = S[i2]; const o1 = side * (p.wr + 0.05), o2 = side * (q.wr + 0.05); const y1 = roadY(i, o1), y2 = roadY(i2, o2);
    b.quad([p.x + p.nx * o1, y1 - 4, p.z + p.nz * o1], [q.x + q.nx * o2, y2 - 4, q.z + q.nz * o2], [q.x + q.nx * o2, y2 + 1.2, q.z + q.nz * o2], [p.x + p.nx * o1, y1 + 1.2, p.z + p.nz * o1], [[s / 3, 0], [(s + 1) / 3, 0], [(s + 1) / 3, 1.7], [s / 3, 1.7]]); } SH(b.mesh(m), true, true); }
  const i = sIdx(hp.s), p = S[i]; const a = new THREE.Mesh(new THREE.TorusGeometry(5, 1.2, 6, 16, Math.PI), m); a.position.set(p.x, roadY(i, 0) - 0.8 - 6.2, p.z); a.rotation.y = -p.a; scene.add(a); // arch top stays under the deck (it used to poke 1.3 m through the road at the crest)
}
// harbour: boats moored off the promenade and out in the bay, piers, crates, a crane
{
  const hull = [part(new THREE.BoxGeometry(9, 1.6, 3.4), 0xffffff, MX(0, 0.4, 0)), part(new THREE.ConeGeometry(1.7, 3, 4), 0xffffff, MX(5.8, 0.4, 0, 0, 1, 1, 1, 0, -Math.PI / 2)), part(new THREE.BoxGeometry(9.2, 0.35, 3.5), 0x1f6bff, MX(0, -0.25, 0)), part(new THREE.BoxGeometry(3.4, 1.8, 2.6), 0xffd9a8, MX(-1.2, 2.0, 0)), part(new THREE.CylinderGeometry(0.12, 0.12, 9, 5), 0xd2a46c, MX(1.4, 5.5, 0)), part(new THREE.ConeGeometry(2.2, 7, 3), 0xfff6e0, MX(2.6, 5.6, 0, 0, 0.25, 1, 1, 0, 0))];
  const g = merge(hull); const list = []; const r = rnd(12);
  const spots = [[20, 40, 0.2], [60, 52, -0.1], [100, 38, 0.4], [150, 60, 2.9], [-20, 70, 1.2], [-80, 45, 0.6], [200, 40, -0.4], [-170, -400, 2.2], [-190, -360, 1.8], [80, -880, 0.3], [260, -880, -0.2], [-360, -200, 1.6], [300, 70, 0.9], [-250, 60, 0.3]];
  for (const sp of spots) list.push([sp[0], 0.2, sp[1], sp[2], 0.9 + r() * 0.4]);
  for (const [u, d, ry] of [[0.18, 70, 0.4], [0.42, 95, 2.6], [0.6, 60, 1.2], [0.86, 85, -0.6]]) { const k = Math.floor(u * (CLIFFPTS.length - 7)), a = CLIFFPTS[k], b2 = CLIFFPTS[k + 1]; const tl = Math.hypot(b2[0] - a[0], b2[1] - a[1]) || 1; let nx = (b2[1] - a[1]) / tl, nz = -(b2[0] - a[0]) / tl; if (coastDist(a[0] + nx * 4, a[1] + nz * 4) > 0) { nx = -nx; nz = -nz; }
    const x = a[0] + nx * d, z = a[1] + nz * d; if (coastDist(x, z) < -20) list.push([x, 0.2, z, ry, 0.9 + r() * 0.3]); } // round 46: boats moored under the cliffs, seen over the rail
  { const G = track.feat.glide; if (G) for (const b of list) for (let it = 0; it < 30; it++) { // keep moored boats out of the glide corridor where the karts fly lower than a mast
      let best = null; for (let sg = G.s0; sg <= G.s1; sg += 2) { if (track.glideY(sg) > 16) continue; const q = S[sIdx(sg)], d = Math.hypot(b[0] - q.x, b[2] - q.z), need = (track.glideHalf ? track.glideHalf(sg) : 30) + 14; if (d < need && (!best || need - d > best.gap)) best = { q, d, gap: need - d }; }
      if (!best) break; const ux = (b[0] - best.q.x) / (best.d || 1), uz = (b[2] - best.q.z) / (best.d || 1); b[0] += ux * 4; b[2] += uz * 4; } }
  W.boats = instanced(g, list, null, null, undefined, true); W.boatList = list;
  // the boats out in the bay sail slow circles (only circles that stay in open water, 12 m clear of any shore, and
  // clear of the glide corridor where the karts fly low)
  const G0 = track.feat.glide; W.sail = list.map((b, j) => { if (j < 7 || j >= 12) return null; for (const R of [70, 50, 35]) { let ok = true; for (let a = 0; a < 6.28; a += 0.2) { const x = b[0] + R * Math.cos(a), z = b[2] + R * Math.sin(a); if (coastDist(x, z) > -12) { ok = false; break; }
      if (G0) for (let sg = G0.s0; sg <= G0.s1; sg += 4) { const q = S[sIdx(sg)]; if (track.glideY(sg) < 16 && Math.hypot(q.x - x, q.z - z) < (track.glideHalf ? track.glideHalf(sg) : 30) + 14) { ok = false; break; } } if (!ok) break; } if (ok) return { cx: b[0], cz: b[2], R, w: (2.5 + j % 3) / R * (j % 2 ? 1 : -1), ph: j * 1.7 }; } return null; });
  const plank = new THREE.MeshLambertMaterial({ map: plankTex });
  for (const [x, l] of [[10, 42], [80, 36], [140, 30]]) { const pr = new THREE.Mesh(new THREE.BoxGeometry(5, 0.6, l), plank); pr.position.set(x, 1.5, 12 + l / 2); scene.add(SH(pr, true)); for (let z = 16; z < 12 + l; z += 7) for (const sx of [-2.2, 2.2]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4, 6), plank); post.position.set(x + sx, -0.3, z); scene.add(post); } }
  const crM = new THREE.MeshLambertMaterial({ color: 0xffb21a }); const cr = new THREE.Group();
  const mast = new THREE.Mesh(new THREE.BoxGeometry(2, 26, 2), crM); mast.position.y = 13; cr.add(SH(mast, true)); const jib = new THREE.Mesh(new THREE.BoxGeometry(30, 1.6, 1.6), crM); jib.position.set(8, 26, 0); cr.add(SH(jib, true)); const cab = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 3), new THREE.MeshLambertMaterial({ color: 0x2b7bff })); cab.position.set(0, 24, 0); cr.add(cab);
  cr.position.set(230, 1, 30); cr.rotation.y = 0.6; scene.add(cr);
  // the harbour wheel: a big Ferris wheel on its own pier, the landmark you see from the start, the causeway and across the bay
  { const P0 = [96, 78], ry = Math.atan2(-40 - P0[0], 0 - P0[1]), base = [], R = 22, HY = 28;
    base.push(part(new THREE.BoxGeometry(36, 1.2, 16), 0xc89a62, MX(P0[0], 1.4, P0[1], ry)));
    for (const a of [-14, -5, 5, 14]) for (const b of [-6, 6]) base.push(part(new THREE.CylinderGeometry(0.4, 0.4, 5, 6), 0x8a5a2e, MX(P0[0] + Math.cos(-ry) * a - Math.sin(-ry) * b * 0, -1.2, P0[1] + Math.sin(-ry) * a + b, 0)));
    const leg = (dx, dz) => { const x0 = P0[0] + Math.cos(ry) * dx + Math.sin(ry) * dz, z0 = P0[1] - Math.sin(ry) * dx + Math.cos(ry) * dz; const L = Math.hypot(dx, HY - 2), ang = Math.atan2(dx, HY - 2); base.push(part(new THREE.CylinderGeometry(0.45, 0.6, L, 8), 0xffffff, MX((x0 + P0[0]) / 2 + Math.sin(ry) * dz * 0, (HY + 2) / 2, (z0 + P0[1]) / 2, ry, 1, 1, 1, 0, -ang))); };
    for (const dz of [-2.2, 2.2]) { leg(-11, dz); leg(11, dz); }
    scene.add(SH(new THREE.Mesh(merge(base), vcMat), true, true));
    const wheel = new THREE.Group(); wheel.position.set(P0[0], HY, P0[1]); wheel.rotation.order = 'YXZ'; wheel.rotation.y = ry;
    const wp = [part(new THREE.CylinderGeometry(1.4, 1.4, 5.2, 12), 0xe8283c, MX(0, 0, 0, 0, 1, 1, 1, Math.PI / 2))];
    for (const zz of [-1.3, 1.3]) { wp.push(part(new THREE.TorusGeometry(R, 0.38, 6, 48), 0xffffff, MX(0, 0, zz))); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; wp.push(part(new THREE.BoxGeometry(0.22, R, 0.22), 0xffffff, MX(Math.cos(a) * R / 2, Math.sin(a) * R / 2, zz, 0, 1, 1, 1, 0, a - Math.PI / 2))); } }
    for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; wp.push(part(new THREE.SphereGeometry(0.45, 6, 4), [0xffc21f, 0xe0262f, 0xffffff, 0xffc21f][k % 4], MX(Math.cos(a) * (R + 0.2), Math.sin(a) * (R + 0.2), 1.75))); }
    wheel.add(SH(new THREE.Mesh(merge(wp), vcMat), true, false));
    const GC = [0xe8283c, 0x1f7fd6, 0xffd23a, 0x21a05a, 0xff8a1e, 0xb45cff, 0xff6aa8, 0x2ec4b6];
    W.gond = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const gnd = new THREE.Group(); gnd.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
      const cab = new THREE.Mesh(merge([part(new THREE.BoxGeometry(0.15, 2.0, 0.15), 0xdddddd, MX(0, -1.0, 0)), part(new THREE.BoxGeometry(2.4, 2.0, 2.0), GC[k % 8], MX(0, -2.9, 0)), part(new THREE.BoxGeometry(2.6, 0.3, 2.2), 0xffffff, MX(0, -1.8, 0)), part(new THREE.BoxGeometry(2.42, 0.8, 1.7), 0x9fd3e8, MX(0, -2.6, 0))]), vcMat); gnd.add(SH(cab, true, false)); wheel.add(gnd); W.gond.push(gnd); }
    scene.add(wheel); W.wheel = wheel; }
}
// trees and props: umbrella pines and cypresses on the hills, palms on the beach and the piazza, lamps
{
  const r = rnd(77); const pines = [], cyp = [], palms = W_palms.slice(), umb = W_umb.slice(), lamps = [], huts = [], hutC = [];
  const pineG = merge([part(new THREE.CylinderGeometry(0.35, 0.55, 6, 5), 0x8a5a2e, MX(0, 3, 0)), part(new THREE.SphereGeometry(3.6, 8, 5), 0x3f9a46, MX(0, 7.2, 0, 0, 1, 0.45, 1)), part(new THREE.SphereGeometry(2.6, 8, 5), 0x52ad50, MX(1.2, 8.0, 0.7, 0, 1, 0.45, 1))]);
  const cypG = merge([part(new THREE.CylinderGeometry(0.25, 0.3, 1.5, 5), 0x6a4a2a, MX(0, 0.75, 0)), part(new THREE.ConeGeometry(1.2, 9, 8), 0x2f7a3a, MX(0, 5.5, 0)), part(new THREE.SphereGeometry(1.2, 8, 5), 0x2f7a3a, MX(0, 1.6, 0))]);
  const palmP = [part(new THREE.CylinderGeometry(0.3, 0.45, 4, 6), 0xa07a4a, MX(0, 2, 0, 0, 1, 1, 1, 0, 0.12)), part(new THREE.CylinderGeometry(0.25, 0.3, 4, 6), 0xa07a4a, MX(0.6, 5.8, 0, 0, 1, 1, 1, 0, 0.22))];
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; palmP.push(part(new THREE.ConeGeometry(0.9, 5, 4), 0x3cb043, MX(1.0 + Math.cos(a) * 2.2, 7.4, Math.sin(a) * 2.2, -a, 1, 1, 0.35, 0, -Math.PI / 2 + 0.5))); }
  const palmG = merge(palmP);
  const umbG = merge([part(new THREE.CylinderGeometry(0.08, 0.08, 3, 5), 0xffffff, MX(0, 1.5, 0)), part(new THREE.ConeGeometry(2.2, 0.9, 8), 0xffffff, MX(0, 3.1, 0)), part(new THREE.CylinderGeometry(0.7, 0.7, 0.1, 10), 0xffffff, MX(0, 0.9, 0))]);
  const lampG = merge([part(new THREE.CylinderGeometry(0.12, 0.16, 5, 6), 0x2b3a5a, MX(0, 2.5, 0)), part(new THREE.BoxGeometry(0.9, 0.1, 0.1), 0x2b3a5a, MX(0.4, 5, 0)), part(new THREE.SphereGeometry(0.35, 8, 6), 0xfff6c8, MX(0.8, 4.7, 0))]);
  const hutG = merge([part(new THREE.BoxGeometry(3.4, 3, 3), 0xffffff, MX(0, 1.5, 0)), part(new THREE.ConeGeometry(2.8, 1.6, 4), 0xffffff, MX(0, 3.8, 0, Math.PI / 4)), part(new THREE.BoxGeometry(1.2, 2, 0.1), 0x3a4a5a, MX(0, 1, 1.52))]);
  for (let k = 0; k < 3200 && (pines.length + cyp.length) < 520; k++) {
    const x = -300 + r() * 760, z = -830 + r() * 820; const nr = nearRoad(x, z); if (nr && (nr.d < 16 || (TOWNY[ZI[nr.i]] && nr.d < 46))) continue; if (!outWalls(x, z, 3)) continue; const cd = coastDist(x, z); if (cd < 10) continue;
    const h = terrainH(x, z); if (h < 2.2 || inHillHouse(x, z, 2)) continue;
    (r() < 0.45 ? cyp : pines).push([x, h - 0.3, z, r() * 6, 0.8 + r() * 0.6]);
  }
  for (let i = 0; i < N; i += 9) { const p = S[i]; if (ZI[i] !== 'hill' && ZI[i] !== 'cliff') continue; for (const side of [1, -1]) if (r() < 0.25) { const o = side * ((side > 0 ? p.wr : p.wl) + 2.5 + r() * 3); const x = p.x + p.nx * o, z = p.z + p.nz * o; if (!freeAt(x, z, p.s, 1) || coastDist(x, z) < 4 || inHillHouse(x, z, 1)) continue; cyp.push([x, terrainH(x, z) - 0.2, z, r() * 6, 0.9 + r() * 0.4]); } }
  for (let s = FM.land; s < AT(26, 0); s += 10) { const i = sIdx(s), p = S[i]; for (const side of [1, -1]) { const o = side * ((side > 0 ? p.wr : p.wl) + 3 + r() * 16); const x = p.x + p.nx * o, z = p.z + p.nz * o; const cd = coastDist(x, z); if (cd < 2) continue; if (!freeAt(x, z, s, 2)) continue; const h = terrainH(x, z); const v = r(); if (v < 0.45) palms.push([x, h - 0.2, z, r() * 6, 0.9 + r() * 0.5]); else if (v < 0.8) umb.push([x, h, z, r() * 6, 1]); else if (side > 0 || true) { huts.push([x, h, z, -p.a, 1]); hutC.push(col([0xe8283c, 0x1f7fd6, 0xffd23a, 0x21a05a][(r() * 4) | 0])); } } }
  for (let i = 0; i < N; i += 32) { const p = S[i]; if (ZI[i] !== 'prom' && ZI[i] !== 'canal' && ZI[i] !== 'causeway') continue; if (ZI[i] === 'canal') { const mm = track.medianAt(p.s); if (!mm || mm.b - mm.a < 1.2) continue; } const o = ZI[i] === 'prom' ? p.wr + 0.3 : (ZI[i] === 'canal' ? -0.3 : p.wr + 0.4); lamps.push([p.x + p.nx * o, roadY(i, o) + (ZI[i] === 'canal' ? 0.5 : 0), p.z + p.nz * o, -p.a + Math.PI / 2, 1]); }
  instanced(pineG, pines); instanced(cypG, cyp); instanced(palmG, palms); instanced(lampG, lamps);
  const umC = umb.map(() => col([0xe0262f, 0xffc21f, 0xf6f3ec, 0xe0262f, 0x17131f][(r() * 5) | 0])); /* round 48: fight-night colours */ instanced(umbG, umb, new THREE.MeshLambertMaterial({ vertexColors: true }), umC);
  instanced(hutG, huts, new THREE.MeshLambertMaterial({ vertexColors: true }), hutC);
}
// the old aqueduct: a two-tier stone aqueduct striding down the hill from the clifftop towards the town. The hill
// road passes under it twice (after leaving town and between the hairpins), and it is the landmark of the hill third.
// Its lower piers stand outside the road walls at both crossings (the arches over the road clear the camera).
{
  const O = [330, -500], E = [330, -785], Lq = Math.hypot(E[0] - O[0], E[1] - O[1]), dx = (E[0] - O[0]) / Lq, dz = (E[1] - O[1]) / Lq, nx = -dz, nz = dx;
  const YT = 43, BEAM_U = 40.8, LOW_TOP = 35, LOW_BEAM = 34.2, T = 3.2, TU = 2.4;
  const W2 = (u, v) => [O[0] + dx * u + nx * v, O[1] + dz * u + nz * v];
  // where the line crosses the road (inside the walls), from a 0.5 m scan
  const cross = []; { let inn = false, a = 0; for (let u = 0; u <= Lq; u += 0.5) { let hit = false; for (const v of [-T / 2 - 0.3, 0, T / 2 + 0.3]) { const [x, z] = W2(u, v); const nr = nearRoad(x, z); if (!nr) continue; const p = S[nr.i]; if (p.air) continue; const lat = (x - p.x) * p.nx + (z - p.z) * p.nz, al = (x - p.x) * p.tx + (z - p.z) * p.tz; if (Math.abs(al) < 3 && lat > -p.wl - 0.3 && lat < p.wr + 0.3) hit = true; }
      if (hit && !inn) { a = u; inn = true; } if (!hit && inn) { inn = false; cross.push([a, u]); } } }
  // lower piers: anchors just outside each crossing (1.4 m clear), evenly spaced (about 16 m) in between
  const anchors = [0]; for (const [a, b] of cross) anchors.push(a - 1.4 - 1.2, b + 1.4 + 1.2); anchors.push(Lq);
  const low = []; for (let k = 0; k < anchors.length - 1; k++) { const a = anchors[k], b = anchors[k + 1]; const crossingBay = k % 2 === 1; low.push(a); if (!crossingBay) { const n = Math.max(1, Math.round((b - a) / 16)); for (let j = 1; j < n; j++) low.push(a + (b - a) * j / n); } } low.push(Lq);
  const mb = MB(), stoneC = [0xead6ae, 0xe2cba0, 0xf0dfbd].map(col), gY = u => { const [x, z] = W2(u, 0); return terrainH(x, z); };
  const P3 = (u, v, y) => { const [x, z] = W2(u, v); return [x, y, z]; };
  const box = (u0, u1, y0, y1, t, c) => { // a block from u0..u1 along the line, y0..y1, thickness t
    const h = t / 2, q = (a, b, cc, d, uv) => mb.quad(a, b, cc, d, uv, c);
    q(P3(u0, h, y0), P3(u1, h, y0), P3(u1, h, y1), P3(u0, h, y1), [[u0 / 3, y0 / 1.5], [u1 / 3, y0 / 1.5], [u1 / 3, y1 / 1.5], [u0 / 3, y1 / 1.5]]);
    q(P3(u1, -h, y0), P3(u0, -h, y0), P3(u0, -h, y1), P3(u1, -h, y1), [[u1 / 3, y0 / 1.5], [u0 / 3, y0 / 1.5], [u0 / 3, y1 / 1.5], [u1 / 3, y1 / 1.5]]);
    q(P3(u0, -h, y0), P3(u0, h, y0), P3(u0, h, y1), P3(u0, -h, y1), [[0, y0 / 1.5], [t / 3, y0 / 1.5], [t / 3, y1 / 1.5], [0, y1 / 1.5]]);
    q(P3(u1, h, y0), P3(u1, -h, y0), P3(u1, -h, y1), P3(u1, h, y1), [[0, y0 / 1.5], [t / 3, y0 / 1.5], [t / 3, y1 / 1.5], [0, y1 / 1.5]]);
    q(P3(u0, -h, y1), P3(u0, h, y1), P3(u1, h, y1), P3(u1, -h, y1), [[u0 / 3, 0], [u0 / 3, t / 3], [u1 / 3, t / 3], [u1 / 3, 0]]); };
  const archBay = (ua, ub, ytop, t, c) => { // spandrel faces with a round arch from pier face ua to pier face ub, up to ytop
    const r = (ub - ua) / 2, uc = (ua + ub) / 2, y0 = ytop - 0.7 - r, n = 12, h = t / 2;
    for (let k = 0; k < n; k++) { const a1 = Math.PI * (1 - k / n), a2 = Math.PI * (1 - (k + 1) / n); const u1 = uc + r * Math.cos(a1), u2 = uc + r * Math.cos(a2), y1 = y0 + r * Math.sin(a1), y2 = y0 + r * Math.sin(a2);
      mb.quad(P3(u1, h, y1), P3(u2, h, y2), P3(u2, h, ytop), P3(u1, h, ytop), [[u1 / 3, y1 / 1.5], [u2 / 3, y2 / 1.5], [u2 / 3, ytop / 1.5], [u1 / 3, ytop / 1.5]], c);
      mb.quad(P3(u2, -h, y2), P3(u1, -h, y1), P3(u1, -h, ytop), P3(u2, -h, ytop), [[u2 / 3, y2 / 1.5], [u1 / 3, y1 / 1.5], [u1 / 3, ytop / 1.5], [u2 / 3, ytop / 1.5]], c);
      mb.quad(P3(u1, -h, y1), P3(u2, -h, y2), P3(u2, h, y2), P3(u1, h, y1), [[u1 / 3, 0], [u2 / 3, 0], [u2 / 3, t / 3], [u1 / 3, t / 3]], c.clone().multiplyScalar(0.82)); }
    return y0; };
  // lower tier: piers, big arches (the road crossings are the widest), string course
  for (let k = 0; k < low.length; k++) { const u = low[k], c = stoneC[k % 3], ua = k === 0 ? u : u - TU / 2, ub = k === low.length - 1 ? u : u + TU / 2;
    if (k < low.length - 1) { const fa = k === 0 ? u + 1.6 : u + TU / 2, fb = k + 1 === low.length - 1 ? low[k + 1] - 1.6 : low[k + 1] - TU / 2; const y0 = archBay(fa, fb, LOW_BEAM, T, c); const gmin = Math.min(gY(fa), gY(fb)); box(ua === u && k === 0 ? u : ua, fa, Math.min(gmin, gY(u)) - 2, y0, T + 0.4, c); }
    if (k > 0) { const fb = k === low.length - 1 ? u - 1.6 : u - TU / 2; const r = (fb - ((k - 1 === 0) ? low[k - 1] + 1.6 : low[k - 1] + TU / 2)) / 2, y0 = LOW_BEAM - 0.7 - r; box(fb, k === low.length - 1 ? u : u + 0, Math.min(gY(fb), gY(u)) - 2, y0, T + 0.4, c); } }
  box(0, Lq, LOW_BEAM, LOW_TOP, T + 0.6, col(0xf4e6c8));
  // upper tier: small arches every 8 m on the lower tier, then the water channel
  const nU = Math.round(Lq / 8); for (let k = 0; k < nU; k++) { const a = Lq * k / nU, b = Lq * (k + 1) / nU, c = stoneC[(k + 1) % 3]; const fa = a + 0.8, fb = b - 0.8; const y0 = archBay(fa, fb, BEAM_U, T - 0.4, c); box(a - (k === 0 ? 0 : 0.8), fa, LOW_TOP, y0, T, c); }
  box(Lq - 0.8, Lq, LOW_TOP, BEAM_U, T, stoneC[0]); box(0, Lq, BEAM_U, YT - 0.6, T + 0.3, col(0xf4e6c8));
  box(0, Lq, YT - 0.6, YT, 0.5, col(0xe9d6b0)); // channel walls (the water sits between them)
  { const h0 = T / 2 - 0.35; for (const v of [h0, -h0]) mb.quad(P3(0, v - 0.25, YT - 0.6), P3(Lq, v - 0.25, YT - 0.6), P3(Lq, v - 0.25, YT), P3(0, v - 0.25, YT), null, col(0xe9d6b0)); }
  SH(mb.mesh(new THREE.MeshLambertMaterial({ map: stoneTex, vertexColors: true, side: THREE.DoubleSide })), true, true);
  Object.assign(FN_AQ, { cross, P3, nx, nz, T }); // round 48: the champion's belt goes round one of the road crossings
  const wq = MB(); wq.quad(P3(0, -1.0, YT - 0.25), P3(Lq, -1.0, YT - 0.25), P3(Lq, 1.0, YT - 0.25), P3(0, 1.0, YT - 0.25), [[0, 0], [Lq / 6, 0], [Lq / 6, 0.4], [0, 0.4]], col(0xffffff)); wq.mesh(new THREE.MeshPhongMaterial({ map: waterTex, color: 0xcff6ff, shininess: 80, side: THREE.DoubleSide }));
}
// flower bushes along the walls of the hill, the clifftop, the piazza and the headland (the old sparse hillside village is now
// the hill town, built with the town above)
{
  const r = rnd(91);
  const fl = [], flc = []; const FLC = [0xff5fa2, 0xe8283c, 0xb45cff, 0xffd23a, 0xff8a1e, 0xffffff].map(col);
  const bushG = merge([part(new THREE.IcosahedronGeometry(0.9, 0), 0x3f9a46, MX(0, 0.6, 0, 0, 1.2, 0.7, 1))]);
  const bloomG = merge([part(new THREE.IcosahedronGeometry(0.32, 0), 0xffffff, MX(0.4, 1.05, 0.2)), part(new THREE.IcosahedronGeometry(0.28, 0), 0xffffff, MX(-0.45, 0.98, -0.2)), part(new THREE.IcosahedronGeometry(0.26, 0), 0xffffff, MX(0.05, 1.15, -0.45)), part(new THREE.IcosahedronGeometry(0.24, 0), 0xffffff, MX(-0.1, 1.1, 0.5))]);
  for (let i = 0; i < N; i += 7) { const p = S[i]; const z = ZI[i]; if (!(z === 'hill' || z === 'cliff' || z === 'piazza' || z === 'headland')) continue; for (const side of [1, -1]) { if (r() < 0.55) continue; const o = side * ((side > 0 ? p.wr : p.wl) + 1.1); if (Math.abs(o) > 25) continue; const x = p.x + p.nx * o, zz = p.z + p.nz * o; fl.push([x, Math.min(roadY(i, o), terrainH(x, zz)) - 0.15, zz, r() * 6, 0.8 + r() * 0.5]); /* sit on the ground behind the wall (they floated 0.35 m) */ flc.push(FLC[(r() * FLC.length) | 0]); } }
  instanced(bushG, fl, null, null, false); instanced(bloomG, fl, new THREE.MeshLambertMaterial({ vertexColors: true }), flc, false);
}
// ---------------- hill climb dressing (MK8 courses fill the outside of corners with stands, flags and sponsor boards) ----------------
{
  const r = rnd(133);
  const turnAt = s => SIM.angDiff(S[sIdx(s + 15)].a, S[sIdx(s - 15)].a); // > 0: centre of the turn on the +lat side
  const fanG = merge([part(new THREE.CylinderGeometry(0.32, 0.4, 1.0, 8), 0xffffff, MX(0, 0.9, 0)), part(new THREE.SphereGeometry(0.34, 10, 8), 0xffd9b0, MX(0, 1.65, 0)), part(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 5), 0xffd9b0, MX(0.3, 1.6, 0, 0, 1, 1, 1, 0, -0.5))]);
  const FAN = FN_FANS;
  const brandTex = (bg, fg, txt, stripe) => canvasTex(256, 64, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (stripe) { g.fillStyle = stripe; g.fillRect(0, h - 10, w, 10); g.fillRect(0, 0, w, 6); } g.fillStyle = fg; let fs = 34; g.font = `900 ${fs}px sans-serif`; while (fs > 14 && g.measureText(txt).width > 238) { fs--; g.font = `900 ${fs}px sans-serif`; } g.textAlign = 'center'; g.fillText(txt, w / 2, 33 + fs * 0.33); });
  const BRANDS = [brandTex('#e0262f', '#fff', 'FIGHT NIGHT', '#ffc21f'), brandTex('#17131f', '#ffc21f', 'HAYMAKER', '#e0262f'), brandTex('#ffc21f', '#17131f', 'GLOVES UP!', '#e0262f'), brandTex('#2a5bd8', '#fff', 'CORNER CAFE', '#ffffff'), brandTex('#ffffff', '#e0262f', 'TURBO TYRES', '#17131f'), brandTex('#e0262f', '#ffc21f', 'TITLE FIGHT', '#17131f')]; /* round 48: fight-night boards (fictional) */
  const BM = BRANDS.map(t => new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
  const boardGeos = BM.map(() => []);
  const board = (i, lat, y, w, h, mi) => { const p = S[i], side = Math.sign(lat); const g = new THREE.PlaneGeometry(w, h); g.applyMatrix4(MX(p.x + p.nx * lat, y, p.z + p.nz * lat, Math.atan2(-side * p.nx, -side * p.nz))); boardGeos[mi % BM.length].push(g); };
  const flushBoards = () => boardGeos.forEach((L, k) => { if (!L.length) return; let n = 0; for (const g of L) n += g.index ? g.index.count : g.attributes.position.count;
    const P = [], U = [], I = []; for (const g0 of L) { const g = g0.index ? g0.toNonIndexed() : g0; const o = P.length / 3; P.push(...g.attributes.position.array); U.push(...g.attributes.uv.array); for (let q = 0; q < g.attributes.position.count; q++) I.push(o + q); }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); out.setIndex(I); out.computeVertexNormals(); scene.add(SH(new THREE.Mesh(out, BM[k]), true, true)); });
  const fans = [], fanC = [], flags = [], flagC = [], parts = [];
  // grandstands on the outside of both hill hairpins
  for (const seg of [12, 14]) {
    const sm = (AT(seg, 0) + AT(seg + 1, 0)) / 2, i = sIdx(sm), p = S[i], out = -Math.sign(turnAt(sm)) || 1;
    const w0 = (out > 0 ? p.wr : p.wl) + 2.6, base = Math.max(roadY(i, out * (out > 0 ? p.wr : p.wl)), terrainH(p.x + p.nx * out * (w0 + 4), p.z + p.nz * out * (w0 + 4))) - 0.2;
    const ry = Math.atan2(-out * p.nx, -out * p.nz); // stand faces the road
    for (let j = 0; j < 5; j++) { const d = w0 + 0.65 + j * 1.3, hh = 0.6 + j * 0.55, cx = p.x + p.nx * out * d, cz = p.z + p.nz * out * d;
      parts.push(part(new THREE.BoxGeometry(24, hh, 1.3), j % 2 ? 0xdfe8f5 : 0xffffff, MX(cx, base + hh / 2, cz, ry)));
      for (let a = -11; a <= 11; a += 1.05) { if (r() < 0.12) continue; const x = cx + p.tx * a + (r() - 0.5) * 0.2, z = cz + p.tz * a; fans.push([x, base + hh - 0.05, z, ry + Math.PI / 2 * 0 + (r() - 0.5) * 0.4, 0.95 + r() * 0.15]); fanC.push(FAN[(r() * FAN.length) | 0]); } }
    const dB = w0 + 0.65 + 5 * 1.3, bx = p.x + p.nx * out * dB, bz = p.z + p.nz * out * dB;
    parts.push(part(new THREE.BoxGeometry(24.4, 5.2, 0.4), 0x1d2a44, MX(bx, base + 2.6, bz, ry)));
    for (const a of [-12, 0, 12]) parts.push(part(new THREE.BoxGeometry(0.3, 6.4, 0.3), 0xdfe8f5, MX(bx + p.tx * a, base + 3.2, bz + p.tz * a, ry)));
    parts.push(part(new THREE.BoxGeometry(25, 0.35, 7.2), 0xe8283c, MX(p.x + p.nx * out * (dB - 3.2), base + 6.5, p.z + p.nz * out * (dB - 3.2), ry, 1, 1, 1, out * 0.12 * 0)));
    // big banner along the front of the stand, at eye height for the driver
    board(i, out * (w0 + 0.3), base + 1.0, 18, 1.6, seg === 12 ? 0 : 4);
    // flag poles round the outside of the hairpin
    for (let k = -4; k <= 4; k++) { if (k === 0) continue; const sk = sm + k * 9, ik = sIdx(sk), q = S[ik], o = out * ((out > 0 ? q.wr : q.wl) + 1.6); const x = q.x + q.nx * o, z = q.z + q.nz * o; const y = roadY(ik, Math.sign(o) * Math.min(Math.abs(o), out > 0 ? q.rr : q.rl)); flags.push([x, y, z, -q.a + Math.PI / 2, 1]); flagC.push(FAN[(k + 9) % FAN.length]); }
  }
  // sponsor boards on the hill and cliff walls: on the outside of corners, where the camera is looking
  let bi = 0;
  for (let s = AT(10, 30); s < AT(18, 0); s += 34) { const i = sIdx(s), p = S[i], z = ZI[i]; if (z !== 'hill' && z !== 'cliff') continue; const k = turnAt(s); let side = Math.abs(k) > 0.12 ? -Math.sign(k) : (bi % 2 ? 1 : -1); const st = WALLSTYLE[z], wh = side > 0 ? st[1] : st[0]; if (wh < 0.5) side = -side; const wh2 = side > 0 ? st[1] : st[0]; if (wh2 < 0.5) continue;
    const lat = side * ((side > 0 ? p.wr : p.wl) - 0.06); board(i, lat, roadY(i, side * (side > 0 ? p.rr : p.rl)) + Math.min(wh2, 1.5) * 0.5 + 0.02, 6.5, Math.min(wh2, 1.5) - 0.2, bi++); }
  flushBoards();
  const poleFlagG = merge([part(new THREE.CylinderGeometry(0.07, 0.09, 6.5, 6), 0xeeeeee, MX(0, 3.25, 0)), part(new THREE.BoxGeometry(0.05, 1.0, 1.7), 0xffffff, MX(0, 5.9, 0.9))]);
  instanced(poleFlagG, flags, new THREE.MeshLambertMaterial({ vertexColors: true }), flagC);
  W.crowds.push({ im: instanced(fanG, fans, new THREE.MeshLambertMaterial({ vertexColors: true }), fanC, false, true), list: fans });
  if (parts.length) scene.add(SH(new THREE.Mesh(merge(parts), vcMat), true, true));
  // lemon terraces: neat rows of small trees on the gentler slopes above the hill road
  const groves = [], gc = []; const LEM = [0x3f9a46, 0x4aa64c, 0x37883f].map(col);
  let hx0 = 1e9, hx1 = -1e9, hz0 = 1e9, hz1 = -1e9; for (let i = 0; i < N; i++) if (ZI[i] === 'hill') { hx0 = Math.min(hx0, S[i].x); hx1 = Math.max(hx1, S[i].x); hz0 = Math.min(hz0, S[i].z); hz1 = Math.max(hz1, S[i].z); }
  for (let z = hz0 - 110; z < hz1 + 110 && groves.length < 1600; z += 3.6) for (let x = hx0 - 110; x < hx1 + 110 && groves.length < 1600; x += 2.6) {
    const xx = x + (r() - 0.5) * 0.4; const nr = nearRoad(xx, z); if (!nr || nr.d < 17 || TOWNY[ZI[nr.i]] || nr.d > 120) continue; if (ZI[nr.i] !== 'hill' && ZI[nr.i] !== 'cliff') continue;
    if (coastDist(xx, z) < 14) continue; const h = terrainH(xx, z); if (h < 7) continue; const hn = terrainH(xx + 2, z), hm = terrainH(xx, z + 2); if (Math.hypot(hn - h, hm - h) > 1.3) continue;
    if (Math.sin(xx * 0.021 + z * 0.017) < -0.35 || inHillHouse(xx, z, 1.5)) continue; // patches, not a carpet (and never inside a hill house)
    groves.push([xx, h - 0.15, z, r() * 6, 0.8 + r() * 0.35]); gc.push(LEM[(r() * 3) | 0]); }
  const lemonG = merge([part(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 4, 1, true), 0x7a5230, MX(0, 0.4, 0)), part(new THREE.IcosahedronGeometry(1.0, 0), 0xffffff, MX(0, 1.35, 0, 0, 1, 0.85, 1))]);
  const fruitG = merge([part(new THREE.OctahedronGeometry(0.2, 0), 0xffd23a, MX(0.55, 1.5, 0.45)), part(new THREE.OctahedronGeometry(0.18, 0), 0xffd23a, MX(-0.6, 1.25, 0.2)), part(new THREE.OctahedronGeometry(0.18, 0), 0xffd23a, MX(0.1, 1.7, -0.6))]);
  instanced(lemonG, groves, new THREE.MeshLambertMaterial({ vertexColors: true }), gc, false); instanced(fruitG, groves, null, null, false);
  // the chapel on the hilltop: a landmark you see from the harbour and from both hairpins
  { let best = null; for (let k = 0; k < 1500; k++) { const x = hx0 - 60 + r() * (hx1 - hx0 + 120), z = hz0 - 60 + r() * (hz1 - hz0 + 120); const nr = nearRoad(x, z); if (!nr || nr.d < 34 || nr.d > 110 || coastDist(x, z) < 20) continue; const h = terrainH(x, z); if (!best || h > best.h) best = { x, z, h, i: nr.i }; }
    if (best) { const p = S[best.i], ang = Math.atan2(p.x - best.x, p.z - best.z), y = best.h - 0.5, W = 0xfbf6ec, T = 0xc85a36; const cp = [];
      const at = (u, v) => [best.x + Math.cos(ang) * u + Math.sin(ang) * v, best.z - Math.sin(ang) * u + Math.cos(ang) * v];
      const put = (geo, c, u, yy, v, ry, sx, sy, sz) => { const [x, z] = at(u, v); cp.push(part(geo, c, MX(x, y + yy, z, ang + (ry || 0), sx, sy, sz))); };
      put(new THREE.BoxGeometry(9, 8, 15), W, 0, 4, 0); put(new THREE.CylinderGeometry(0.01, 6.6, 3.4, 4, 1), T, 0, 9.7, 0, Math.PI / 4, 1, 1, 1.55);
      put(new THREE.BoxGeometry(4.2, 17, 4.2), W, 0, 8.5, -9.2); put(new THREE.BoxGeometry(4.6, 0.5, 4.6), 0xe9d6b8, 0, 13.4, -9.2); put(new THREE.ConeGeometry(3.2, 3.6, 4), T, 0, 18.8, -9.2, Math.PI / 4);
      put(new THREE.BoxGeometry(1.6, 2.4, 0.2), 0x3a4a5a, 0, 14.8, -7.05); put(new THREE.BoxGeometry(2.2, 3.4, 0.2), 0x6a4a2a, 0, 1.7, 7.55); put(new THREE.CylinderGeometry(1.1, 1.1, 0.2, 14), 0x9fd3e8, 0, 6.2, 7.56, 0, 1, 1, 1);
      put(new THREE.BoxGeometry(0.25, 2.6, 0.25), 0xe9d6b8, 0, 21.8, -9.2); put(new THREE.BoxGeometry(1.4, 0.25, 0.25), 0xe9d6b8, 0, 22.4, -9.2);
      scene.add(SH(new THREE.Mesh(merge(cp), vcMat), true, true)); } }
}
// ---------------- beach life: a welcome arch over the landing deck, lifeguard towers, surfboards, towels, a crowd by the waves ----------------
{
  const r = rnd(171); const parts = []; const FAN = FN_FANS;
  // clifftop: a GULL COVE GP banner gantry just before the crest, so the jump is announced from the far end of the straight
  { const sA = F.humps[0].s - 18, i = sIdx(sA), p = S[i], y = roadY(i, 0), ry = -p.a + Math.PI / 2, oL = -(p.wl + 1.3), oR = p.wr + 1.3;
    for (const o of [oL, oR]) { const x = p.x + p.nx * o, z = p.z + p.nz * o, yy = roadY(i, Math.max(-p.wl, Math.min(p.wr, o))); for (let k = 0; k < 4; k++) parts.push(part(new THREE.CylinderGeometry(0.4, 0.4, 2.1, 10), k % 2 ? 0xffffff : 0xe8283c, MX(x, yy + 1.05 + k * 2.1, z))); parts.push(part(new THREE.SphereGeometry(0.6, 10, 8), 0xffd23a, MX(x, yy + 8.8, z))); }
    scene.add(SH(new THREE.Mesh(merge(parts), vcMat), true, true)); parts.length = 0;
    const gt = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#e8283c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23a'; g.fillRect(0, h - 7, w, 7); g.fillRect(0, 0, w, 5); for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? '#111' : '#fff'; g.fillRect(x, 5, 16, 6); g.fillRect(x + 8 * 0, h - 13, 16, 6); } g.fillStyle = '#fff'; g.font = '900 34px sans-serif'; g.textAlign = 'center'; g.fillText('KNOCKOUT COVE GP', w / 2, 44); });
    const wd = oR - oL, mid = (oL + oR) / 2; const bn = new THREE.Mesh(new THREE.BoxGeometry(wd, 1.8, 0.3), [0, 0, 0, 0, 1, 1].map(k => k ? new THREE.MeshLambertMaterial({ map: gt }) : new THREE.MeshLambertMaterial({ color: 0xe8283c })));
    bn.position.set(p.x + p.nx * mid, y + 7.6, p.z + p.nz * mid); bn.rotation.y = ry; scene.add(SH(bn, true, true)); }
  // arch: two striped posts and a banner, framing where the glide lands
  { const sA = FM.touch + 26, i = sIdx(sA), p = S[i], y = roadY(i, 0), ry = -p.a + Math.PI / 2, half = p.wr + 1.2;
    for (const sd of [1, -1]) { const x = p.x + p.nx * sd * half, z = p.z + p.nz * sd * half; for (let k = 0; k < 4; k++) parts.push(part(new THREE.CylinderGeometry(0.45, 0.45, 2.1, 10), k % 2 ? 0xffc21f : 0xe0262f, MX(x, y + 1.05 + k * 2.1, z))); parts.push(part(new THREE.SphereGeometry(0.7, 10, 8), 0xffc21f, MX(x, y + 8.9, z))); }
    scene.add(SH(new THREE.Mesh(merge(parts), vcMat), true, true)); parts.length = 0;
    const bt = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#e0262f'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc21f'; g.fillRect(0, h - 8, w, 8); g.fillRect(0, 0, w, 5); g.fillStyle = '#fff'; let fs = 38; g.font = `900 ${fs}px sans-serif`; while (fs > 14 && g.measureText('KNOCKOUT COVE BEACH').width > 470) { fs--; g.font = `900 ${fs}px sans-serif`; } g.textAlign = 'center'; g.fillText('KNOCKOUT COVE BEACH', w / 2, 32 + fs * 0.35); });
    const bn = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 1.9, 0.3), [0, 0, 0, 0, 1, 1].map(k => k ? new THREE.MeshLambertMaterial({ map: bt }) : new THREE.MeshLambertMaterial({ color: 0xe0262f })));
    bn.position.set(p.x, y + 7.6, p.z); bn.rotation.y = ry; scene.add(SH(bn, true, true)); }
  // lifeguard towers on the sand, sea side, overlooking the waves
  for (const w of F.waves.filter((_, k) => k !== 1)) { const i = sIdx(w.s + 22), p = S[i], o = p.wr + 7.5, x = p.x + p.nx * o, z = p.z + p.nz * o, y = terrainH(x, z) - 0.2, ry = -p.a + Math.PI / 2;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(part(new THREE.BoxGeometry(0.22, 3.6, 0.22), 0xffffff, MX(x + p.tx * a * 1.1 + p.nx * b * 1.1, y + 1.8, z + p.tz * a * 1.1 + p.nz * b * 1.1)));
    parts.push(part(new THREE.BoxGeometry(3.0, 2.0, 3.0), 0xe8283c, MX(x, y + 4.6, z, ry))); parts.push(part(new THREE.BoxGeometry(3.6, 0.25, 3.6), 0xffffff, MX(x, y + 5.7, z, ry))); parts.push(part(new THREE.BoxGeometry(1.8, 0.8, 0.1), 0x9fd3e8, MX(x - p.nx * 1.52, y + 4.9, z - p.nz * 1.52, ry)));
    parts.push(part(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5), 0xeeeeee, MX(x, y + 7, z))); parts.push(part(new THREE.BoxGeometry(0.05, 0.7, 1.1), 0xffd23a, MX(x, y + 7.8, z + 0.55, ry))); }
  // surfboards stuck in the sand, towels, a few sunbathers' umbrellas already exist; crowd on the inland side watching the waves
  const boards = [], bc = [], towels = [], tc = [], fans = [], fc = [];
  for (let s = FM.touch + 40; s < AT(25, 20); s += 7) { const i = sIdx(s), p = S[i];
    if (r() < 0.45) { const o = p.wr + 2.2 + r() * 6, x = p.x + p.nx * o, z = p.z + p.nz * o; if (coastDist(x, z) > 2) { towels.push([x, terrainH(x, z) + 0.03, z, -p.a + r() * 0.6, 1]); tc.push(FAN[(r() * FAN.length) | 0]); } }
    if (r() < 0.3) { const o = p.wr + 4 + r() * 8, x = p.x + p.nx * o, z = p.z + p.nz * o; if (coastDist(x, z) > 3) for (let k = 0; k < 3; k++) { boards.push([x + k * 0.9 * p.tx, terrainH(x, z) - 0.3, z + k * 0.9 * p.tz, -p.a + (r() - 0.5) * 0.5, 1]); bc.push(FAN[(r() * FAN.length) | 0]); } }
    if (F.waves.some(w => Math.abs(w.s - s) < 40)) for (let k = 0; k < 2; k++) { const o = -(p.wl + 1.5 + r() * 3), x = p.x + p.nx * o + (r() - 0.5) * 2, z = p.z + p.nz * o; fans.push([x, terrainH(x, z) - 0.1, z, -p.a - Math.PI / 2 * 0 + Math.PI, 0.95 + r() * 0.15]); fc.push(FAN[(r() * FAN.length) | 0]); } }
  const boardG = merge([part(new THREE.SphereGeometry(0.5, 8, 6), 0xffffff, MX(0, 1.3, 0, 0, 0.9, 2.8, 0.18))]); instanced(boardG, boards, new THREE.MeshLambertMaterial({ vertexColors: true }), bc);
  instanced(new THREE.BoxGeometry(1.0, 0.04, 2.0), towels, new THREE.MeshLambertMaterial({ vertexColors: true }), tc);
  const fanG = merge([part(new THREE.CylinderGeometry(0.32, 0.4, 1.0, 8), 0xffffff, MX(0, 0.9, 0)), part(new THREE.SphereGeometry(0.34, 10, 8), 0xffd9b0, MX(0, 1.65, 0)), part(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 5), 0xffd9b0, MX(0.3, 1.6, 0, 0, 1, 1, 1, 0, -0.5))]);
  W.crowds.push({ im: instanced(fanG, fans, new THREE.MeshLambertMaterial({ vertexColors: true }), fc, false, true), list: fans });
  if (parts.length) scene.add(SH(new THREE.Mesh(merge(parts), vcMat), true, true));
}
// street life: flower pots and crates along the house fronts, spectators on the promenade, the piazza and the bridges
W.crowd = null; W.crowdList = [];
{
  const r = rnd(61); const pots = [], potC = [], crates = [], fans = [], fanC = [];
  const potG = merge([part(new THREE.CylinderGeometry(0.45, 0.32, 0.7, 10), 0xc0643e, MX(0, 0.35, 0)), part(new THREE.IcosahedronGeometry(0.55, 0), 0x3f9a46, MX(0, 0.95, 0))]);
  const bloomG2 = merge([part(new THREE.IcosahedronGeometry(0.22, 0), 0xffffff, MX(0.25, 1.25, 0.1)), part(new THREE.IcosahedronGeometry(0.2, 0), 0xffffff, MX(-0.25, 1.2, -0.1)), part(new THREE.IcosahedronGeometry(0.2, 0), 0xffffff, MX(0, 1.35, 0.25))]);
  const crateG = merge([part(new THREE.BoxGeometry(1.1, 1.1, 1.1), 0xc58a4c, MX(0, 0.55, 0)), part(new THREE.BoxGeometry(1.15, 0.12, 1.15), 0x8a5a2e, MX(0, 0.9, 0)), part(new THREE.CylinderGeometry(0.45, 0.45, 1.0, 10), 0x9a6a3a, MX(1.1, 0.5, 0.2)), part(new THREE.CylinderGeometry(0.47, 0.47, 0.08, 10), 0x555566, MX(1.1, 0.75, 0.2))]);
  const fanG = merge([part(new THREE.CylinderGeometry(0.32, 0.4, 1.0, 8), 0xffffff, MX(0, 0.9, 0)), part(new THREE.SphereGeometry(0.34, 10, 8), 0xffd9b0, MX(0, 1.65, 0)), part(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 5), 0xffd9b0, MX(0.3, 1.6, 0, 0, 1, 1, 1, 0, -0.5)), part(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 5), 0x333344, MX(0, 0.25, 0))]);
  const FAN = FN_FANS, FLC = [0xff5fa2, 0xe8283c, 0xb45cff, 0xffd23a, 0xff8a1e].map(col);
  for (let i = 0; i < N; i += 14) { const p = S[i], z = ZI[i]; if (!(z === 'town' || z === 'canal' || z === 'prom')) continue; for (const side of [1, -1]) { if (z === 'canal' && side < 0) continue; if (z === 'prom' && side > 0) continue; const o = side * ((side > 0 ? p.wr : p.wl) + 0.4); const x = p.x + p.nx * o, zz = p.z + p.nz * o; const v = r(); if (v < 0.5) { pots.push([x, roadY(i, o), zz, r() * 6, 0.9 + r() * 0.3]); potC.push(FLC[(r() * FLC.length) | 0]); } else if (v < 0.62) crates.push([x + p.nx * side * 0.25, roadY(i, o), zz + p.nz * side * 0.25, -p.a, 0.8]); } }
  // spectators: behind the harbour rail on the promenade, round the piazza, on the canal bridges
  const addFans = (s0, s1, offFn, every) => { for (let s = s0; s < s1; s += every) { const i = sIdx(s), p = S[i]; for (const o of offFn(p)) { const x = p.x + p.nx * o + (r() - 0.5), zz = p.z + p.nz * o + (r() - 0.5); fans.push([x, roadY(i, Math.max(-p.wl, Math.min(p.wr, o))) + (Math.abs(o) > p.wr + 3 ? 0.0 : 0), zz, -p.a + (o > 0 ? Math.PI / 2 : -Math.PI / 2), 0.95 + r() * 0.2]); fanC.push(FAN[(r() * FAN.length) | 0]); } } };
  addFans(-140, 110, p => [-(p.wl + 1.2), -(p.wl + 2.2)], 3.2);
  addFans(F.medians[0].s0 - 10, F.medians[0].s1 + 10, p => [-(p.wl + 1.5), p.wr + 1.5], 4);
  W.crowdList = fans; W.crowd = instanced(fanG, fans, new THREE.MeshLambertMaterial({ vertexColors: true }), fanC, false, true); W.crowds.push({ im: W.crowd, list: fans });
  instanced(potG, pots, null, null, false); instanced(bloomG2, pots, new THREE.MeshLambertMaterial({ vertexColors: true }), potC, false); instanced(crateG, crates, null, null, false);
}
// rock outcrops along the cliffs and the shoreline
{
  const r = rnd(29); const rocks = [], rc = []; const RC = [0xb8a48c, 0xa8957e, 0xc9b79c, 0x988670].map(col);
  for (let k = 0; k < 5000 && rocks.length < 260; k++) { const x = -330 + r() * 860, z = -900 + r() * 920; const cd = coastDist(x, z); if (cd < -6 || cd > 10) continue; const h = terrainH(x, z); if (h < 1 && r() < 0.7) continue; const nr = nearRoad(x, z); if (nr && nr.d < 14) continue; if (!outWalls(x, z, 4)) continue; rocks.push([x, h - 0.6, z, r() * 6, 1, 1.5 + r() * 3.5, 1.2 + r() * 3, 1.5 + r() * 3.5]); rc.push(RC[(r() * RC.length) | 0]); }
  instanced(new THREE.DodecahedronGeometry(1, 0), rocks, new THREE.MeshLambertMaterial({ color: 0xffffff }), rc);
}
// start/finish, round 48: the ring walk. Two padded ring-corner posts outside the walls (red corner on the left, blue on the right),
// a black truss with gold trim and marquee bulbs, a marquee sign on top with KNOCKOUT COVE in gold, and the big brass bell hanging
// from the middle of the truss, 6.5 m above the road (it rings twice at GO). Seen at the end of every lap, from the causeway.
const GATE = { oL: -(S[0].wl + 1.5), oR: S[0].wr + 1.2 };
{
  const p0 = S[0];
  const chk = canvasTex(64, 16, (g, w, h) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 4, y * 4, 4, 4); } });
  const lgeo = new THREE.PlaneGeometry(2.2, p0.rl + p0.rr); lgeo.rotateX(-Math.PI / 2); const line = new THREE.Mesh(lgeo, new THREE.MeshLambertMaterial({ map: chk })); line.rotation.y = -p0.a; line.position.set(p0.x, p0.h + 0.04, p0.z); line.receiveShadow = true; scene.add(line);
  const parts = [], tx = p0.tx, tz = p0.tz, Q = (lat, ds) => [p0.x + p0.nx * lat + tx * (ds || 0), p0.z + p0.nz * lat + tz * (ds || 0)], ry = -p0.a + Math.PI / 2, H0 = p0.h;
  for (const [o, cc] of [[GATE.oL, 0xe0262f], [GATE.oR, 0x2a5bd8]]) { const [x, z] = Q(o);
    parts.push(part(new THREE.BoxGeometry(1.2, 10.6, 1.2), 0x2a2a33, MX(x, H0 + 5.3, z, ry)));
    parts.push(part(new THREE.BoxGeometry(1.75, 6.8, 1.75), cc, MX(x, H0 + 4.0, z, ry)));
    for (const yy of [0.75, 4.0, 7.3]) parts.push(part(new THREE.BoxGeometry(1.9, 0.32, 1.9), 0xffc21f, MX(x, H0 + yy, z, ry)));
    parts.push(part(new THREE.BoxGeometry(1.9, 0.5, 1.9), 0xf6f3ec, MX(x, H0 + 7.7, z, ry))); }
  const span = GATE.oR - GATE.oL + 1.4, cL = (GATE.oL + GATE.oR) / 2, [bx, bz] = Q(cL);
  scene.add(SH(new THREE.Mesh(merge(parts), vcMat), true, true)); parts.length = 0; // the posts cast shadows; the truss, sign and bell above the grid do not (no dark band over the start)
  parts.push(part(new THREE.BoxGeometry(span, 1.6, 1.1), 0x17131f, MX(bx, H0 + 9.8, bz, ry)));
  for (const yy of [9.0, 10.6]) parts.push(part(new THREE.BoxGeometry(span + 0.1, 0.22, 1.25), 0xffc21f, MX(bx, H0 + yy, bz, ry)));
  parts.push(part(new THREE.BoxGeometry(13.2, 3.7, 0.9), 0x17131f, MX(bx, H0 + 12.5, bz, ry)));
  parts.push(part(new THREE.BoxGeometry(13.4, 0.22, 1.05), 0xffc21f, MX(bx, H0 + 14.35, bz, ry)));
  // the bell: a brass bell on a short hanger under the middle of the truss, its lip 6.5 m above the road
  { const [x, z] = Q(0); parts.push(part(new THREE.BoxGeometry(0.22, 0.7, 0.22), 0xffc21f, MX(x, H0 + 8.7, z)));
    parts.push(part(new THREE.CylinderGeometry(0.9, 1.5, 1.6, 22), 0xd9a520, MX(x, H0 + 7.4, z))); parts.push(part(new THREE.SphereGeometry(0.9, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xd9a520, MX(x, H0 + 8.2, z)));
    parts.push(part(new THREE.TorusGeometry(1.5, 0.14, 6, 24), 0xf0c040, MX(x, H0 + 6.62, z, 0, 1, 1, 1, Math.PI / 2))); parts.push(part(new THREE.SphereGeometry(0.28, 10, 8), 0x8a6a20, MX(x, H0 + 6.55, z))); }
  scene.add(SH(new THREE.Mesh(merge(parts), vcMat), false, true));
  // the marquee sign (both faces glow) and its bulbs, and bulbs along the truss
  for (const sd of [-1, 1]) { const [x, z] = Q(cL, sd * 0.47); fnQuad(fnGlow, [x, H0 + 12.5, z], sd * tx, sd * tz, 12.4, 3.1, FNS.gantry);
    for (let u = -6.3; u <= 6.31; u += 0.6) for (const yy of [10.85, 14.15]) { const [x2, z2] = Q(cL - u, sd * 0.5); FN_BULBS.start.push([x2, H0 + yy, z2, 0, 1]); }
    for (let u = -span / 2 + 0.6; u <= span / 2 - 0.6; u += 0.9) { const [x2, z2] = Q(cL + u, sd * 0.6); FN_BULBS.start.push([x2, H0 + 9.0, z2, 0, 1]); } }
}
// start-line party: a seaside grandstand facing the grid, flags along the sea wall, balloon bunches on the gate
// (round 48: the stand in Haymaker's gold and red with GO HAYMAKER! along its roof, fans holding up signs, balloons beside the ring-walk posts)
{
  const r = rnd(211), p0 = S[0], parts = [], fans = [], fc = [], bal = [], bc = [], sfans = [], sfc = [];
  const FAN = FN_FANS;
  // grandstand on the beach side, from 6 m before the line to 40 m after, facing the road
  const s0 = -6, s1 = 40, d0 = p0.wr + 2.2, ry = Math.atan2(-p0.nx, -p0.nz);
  for (let j = 0; j < 5; j++) { const d = d0 + 0.65 + j * 1.3, hh = 0.7 + j * 0.6; const mid = (s0 + s1) / 2, i = sIdx(mid), p = S[i];
    parts.push(part(new THREE.BoxGeometry(s1 - s0, hh, 1.3), j % 2 ? 0xffc21f : 0xf6f3ec, MX(p.x + p.nx * d, p.h - 0.6 + hh / 2, p.z + p.nz * d, ry)));
    for (let s = s0 + 0.6; s < s1 - 0.5; s += 1.05) { if (r() < 0.1) continue; const q = S[sIdx(s)]; fans.push([q.x + q.nx * d + (r() - 0.5) * 0.15, q.h - 0.6 + hh - 0.05, q.z + q.nz * d, ry + (r() - 0.5) * 0.4, 0.95 + r() * 0.15]); fc.push(FAN[(r() * FAN.length) | 0]); } }
  { const mid = (s0 + s1) / 2, p = S[sIdx(mid)], dB = d0 + 0.65 + 5 * 1.3; parts.push(part(new THREE.BoxGeometry(s1 - s0 + 0.4, 5.6, 0.4), 0x17131f, MX(p.x + p.nx * dB, p.h + 2.2, p.z + p.nz * dB, ry)));
    for (const a of [s0, mid, s1]) { const q = S[sIdx(a)]; parts.push(part(new THREE.BoxGeometry(0.3, 7, 0.3), 0xffc21f, MX(q.x + q.nx * dB, p.h + 2.9, q.z + q.nz * dB))); }
    parts.push(part(new THREE.BoxGeometry(s1 - s0 + 1, 0.35, 7.4), 0xe0262f, MX(p.x + p.nx * (dB - 3.3), p.h + 6.4, p.z + p.nz * (dB - 3.3), ry)));
    for (let k = 0; k < 6; k++) { const q = S[sIdx(s0 + 3.9 + k * 7.6)], dd = dB - 7.05; fnQuad(fnLit, [q.x + q.nx * dd, p.h + 5.75, q.z + q.nz * dd], -q.nx, -q.nz, 7.2, 0.9, FNS.cheer); } }
  // flags on the sea wall either side of the stand
  const flags = [], flc = []; for (let s = -60; s < 120; s += 8) { if (s > s0 - 2 && s < s1 + 2) continue; const i = sIdx(s), p = S[i], o = p.wr + 0.4; flags.push([p.x + p.nx * o, roadY(i, p.rr) + 0.9, p.z + p.nz * o, -p.a + Math.PI / 2, 1]); flc.push(FAN[(((s / 8) | 0) + 20) % FAN.length]); }
  // balloon bunches tied to the gate pillars
  for (const side of [1, -1]) { const o = side > 0 ? GATE.oR + 1.6 : GATE.oL - 1.6, bx = p0.x + p0.nx * o, bz = p0.z + p0.nz * o; for (let k = 0; k < 9; k++) { const a = k * 2.4, rr = 0.5 + (k % 3) * 0.45; bal.push([bx + Math.cos(a) * rr, p0.h + 8.6 + (k % 4) * 0.55, bz + Math.sin(a) * rr, 0, 0.9 + r() * 0.3]); bc.push(FAN[k % FAN.length]); } }
  scene.add(SH(new THREE.Mesh(merge(parts), vcMat), true, true));
  const fanG = merge([part(new THREE.CylinderGeometry(0.32, 0.4, 1.0, 8), 0xffffff, MX(0, 0.9, 0)), part(new THREE.SphereGeometry(0.34, 10, 8), 0xffd9b0, MX(0, 1.65, 0)), part(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 5), 0xffd9b0, MX(0.3, 1.6, 0, 0, 1, 1, 1, 0, -0.5))]);
  for (let j = fans.length - 1; j >= 0; j -= 5) { const f = fans[j]; f[3] = Math.atan2(p0.nz, -p0.nx) + (r() - 0.5) * 0.3; sfans.push(f); sfc.push(fc[j]); fans.splice(j, 1); fc.splice(j, 1); } // every fifth fan holds up a sign (FN_SIGNFAN faces its local +x: turned to face the road)
  W.crowds.push({ im: instanced(fanG, fans, new THREE.MeshLambertMaterial({ vertexColors: true }), fc, false, true), list: fans });
  W.crowds.push({ im: instanced(FN_SIGNFAN(fanG), sfans, new THREE.MeshLambertMaterial({ vertexColors: true }), sfc, false, true), list: sfans });
  instanced(merge([part(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 6), 0xeeeeee, MX(0, 2.1, 0)), part(new THREE.BoxGeometry(0.05, 0.9, 1.5), 0xffffff, MX(0, 3.7, 0.78))]), flags, new THREE.MeshLambertMaterial({ vertexColors: true }), flc);
  instanced(merge([part(new THREE.SphereGeometry(0.55, 10, 8), 0xffffff, MX(0, 0, 0, 0, 1, 1.15, 1)), part(new THREE.CylinderGeometry(0.015, 0.015, 1.6, 3), 0xffffff, MX(0, -1.4, 0))]), bal, new THREE.MeshLambertMaterial({ vertexColors: true }), bc, false);
}
// ---------------- round 46: road paint on the clifftop and headland asphalt, the headland meadow, the windmill, the dive ----------------
{
  // dashed centre line, painted turn arrows before the lighthouse turn, and the course name across the clifftop straight
  strip(i => [-0.14, 0.14], 0.02, lineMat, { skip: i => notIn('cliff', 'headland')(i) || (S[i].s % 9) > 3.2 || inCaveS(S[i].s) });
  const arrowT = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.moveTo(98, 18); g.lineTo(98, 70); g.lineTo(46, 70); g.lineTo(46, 96); g.lineTo(8, 56); g.lineTo(46, 16); g.lineTo(46, 42); g.lineTo(70, 42); g.lineTo(70, 18); g.closePath(); g.fill(); });
  // round 49: the clifftop's one road decal is now a fight-night print in Haymaker's gold and red (it was the course name in plain
  // white): KNOCKOUT COVE between two boxing gloves, FIGHT NIGHT under it, a little worn like real road paint (original art)
  const nameT = canvasTex(512, 160, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rnd(4912);
    const glove = (cx, cy, s, sd) => { g.save(); g.translate(cx, cy); g.scale(s * sd, s); g.fillStyle = '#e0262f'; g.beginPath(); g.ellipse(0, -0.2, 1, 1.15, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(-0.98, 0.18, 0.42, 0.64, -0.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(-0.85, 0.82, 1.7, 0.78); g.fillStyle = '#ffc21f'; g.fillRect(-0.85, 1.06, 1.7, 0.14); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(0.35, -0.72, 0.25, 0.4, 0.4, 0, Math.PI * 2); g.fill(); g.restore(); };
    g.fillStyle = 'rgba(23,19,31,.78)'; g.beginPath(); g.moveTo(70, 8); g.lineTo(w - 70, 8); g.lineTo(w - 40, 80); g.lineTo(w - 70, h - 8); g.lineTo(70, h - 8); g.lineTo(40, 80); g.closePath(); g.fill(); // a dark plate under the print
    g.strokeStyle = '#ffc21f'; g.lineWidth = 5; g.stroke();
    glove(42, 72, 24, 1); glove(w - 42, 72, 24, -1);
    let fs = 70; g.font = `900 ${fs}px sans-serif`; while (fs > 20 && g.measureText('KNOCKOUT COVE').width > 360) { fs--; g.font = `900 ${fs}px sans-serif`; } g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#e0262f'; g.strokeText('KNOCKOUT COVE', w / 2, 62); g.fillStyle = '#ffc21f'; g.fillText('KNOCKOUT COVE', w / 2, 62);
    g.font = '900 30px sans-serif'; g.fillStyle = '#ffffff'; g.fillText('FIGHT NIGHT', w / 2, 122); const tw = g.measureText('FIGHT NIGHT').width;
    g.fillStyle = '#ffc21f'; for (const sx of [w / 2 - tw / 2 - 26, w / 2 + tw / 2 + 26]) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 6 : 14; g.lineTo(sx + Math.cos(a) * rr, 121 + Math.sin(a) * rr); } g.closePath(); g.fill(); } // drawn stars (no font glyph needed)
    g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.5})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); } g.globalCompositeOperation = 'source-over'; }); // worn paint
  const decal = (sC, len, lat0, lat1, tex, flipU) => { const b = MB(); const n = Math.ceil(len / 1); for (let k = 0; k < n; k++) { const sa = sC - len / 2 + len * k / n, sb = sC - len / 2 + len * (k + 1) / n, ia = sIdx(sa), ib = sIdx(sb), pa = S[ia], pb = S[ib];
      const P = (pp, ii, l) => [pp.x + pp.nx * l, roadY(ii, l) + 0.03, pp.z + pp.nz * l], u0 = k / n, u1 = (k + 1) / n; b.quad(P(pa, ia, lat0), P(pa, ia, lat1), P(pb, ib, lat1), P(pb, ib, lat0), flipU ? [[1, u0], [0, u0], [0, u1], [1, u1]] : [[0, u0], [1, u0], [1, u1], [0, u1]], null); }
    b.mesh(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); }; // round 49: polygon offset (flat paint)
  decal(AT(16, 52), 9, -7.5, -1.5, arrowT); decal(AT(16, 78), 9, -7.5, -1.5, arrowT);   // turn left: the lighthouse turn tightens
  decal(AT(15, 96), 8, -10, 10, nameT); // round 49: the fight-night print, 8 m along the road and 20 m across (was 5.5 x 18, and mirrored: flipU read it backwards)
  // the meadow inside the headland sweeper (low wildflower clumps on the grass cut: nothing a kart could hit), a windmill
  // beyond its wall, rocks along the dive and lanterns at the cave mouth
  const r = rnd(181), fl = [], fc = [], rocks = [], rc = []; const FLC = [0xffffff, 0xffd23a, 0xff6aa8, 0xb45cff, 0xff8a3a, 0x7fd0ff].map(col), RC = [0xb8a48c, 0xa8957e, 0xc9b79c, 0x988670].map(col);
  for (let s2 = AT(18, 16); s2 < AT(18, 148); s2 += 1.6) { const i = sIdx(s2), p = S[i]; for (let k = 0; k < 2; k++) { const lat = p.rr + 2 + r() * (p.wr - p.rr - 3); if (lat > p.wr - 1) continue; fl.push([p.x + p.nx * lat, roadY(i, p.rr + 1.2) + 0.02, p.z + p.nz * lat, r() * 6, 0.8 + r() * 0.5, 0.8 + r() * 0.5, 1, 0.8 + r() * 0.5]); fc.push(FLC[(r() * FLC.length) | 0]); } }
  bakeSet(merge([part(new THREE.CylinderGeometry(0.34, 0.4, 0.06, 7), 0x4f9e3e, MX(0, 0.03, 0)), part(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 6), 0xffffff, MX(0.14, 0.09, 0.05)), part(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 6), 0xffffff, MX(-0.15, 0.08, -0.08)), part(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 6), 0xffffff, MX(0.02, 0.1, -0.18))]), fl, null, fc); // flat clumps (under 0.15 m): the cut is drivable
  const wallMax = (s2, sd) => { let m = 0; for (let d = -9; d <= 9; d += 1.5) { const q = S[sIdx(s2 + d)]; m = Math.max(m, sd > 0 ? q.wr : q.wl); } return m; }; // the widest wall line nearby (walls ramp in and out)
  for (let s2 = AT(18, 112); s2 < CAVE0 - 2; s2 += 2.2) { const i = sIdx(s2), p = S[i], k = smoothstep(AT(18, 112), AT(20, 0), s2); for (const sd of [1, -1]) { if (r() < 0.25) continue; const sc = 1.2 + r() * 1.6 + k * 2.2, o = sd * (wallMax(s2, sd) + 0.6 + sc * 1.05 + r() * 2.5), x = p.x + p.nx * o, z = p.z + p.nz * o;
    rocks.push([x, Math.max(roadY(i, sd > 0 ? p.rr : -p.rl), terrainH(x, z)) - 0.4 + sc * 0.3, z, r() * 6, 1, sc, sc * (0.8 + r() * 0.6 + k), sc]); rc.push(RC[(r() * RC.length) | 0]); } }
  bakeSet(new THREE.DodecahedronGeometry(1, 0), rocks, null, rc, true);
  { const cr = []; for (let q = 0; q < rocks.length; q += 2) { const R0 = rocks[q]; if (r() < 0.35) continue; cr.push([R0[0] + (r() - 0.5) * R0[5], R0[1] + R0[6] * (0.5 + r() * 0.4), R0[2] + (r() - 0.5) * R0[7], r() * 6, 0.4 + r() * 0.5]); }
    const cg = new THREE.OctahedronGeometry(1, 0); cg.scale(0.6, 1.6, 0.6); bakeSet(cg, cr, new THREE.MeshBasicMaterial({ vertexColors: true }), cr.map((c, j) => col(j % 3 ? 0x5ff4ff : 0xc77dff))); }
  { const bl = [], bcl = []; const BC = [0xffd25a, 0xff9a3a, 0xfff2c0, 0x7fe8ff, 0xff6aa8].map(col); // festoon bulbs along both sides of the cutting, leading into the cave's own lights
    for (let s2 = AT(18, 128); s2 < CAVE0 + 4; s2 += 1.5) { const i = sIdx(s2), p = S[i], u = ((s2 - AT(18, 128)) % 10) / 10, sag = 0.8 * 4 * u * (1 - u); for (const sd of [1, -1]) { const o = sd * ((sd > 0 ? p.wr : p.wl) + 1.0); bl.push([p.x + p.nx * o, roadY(i, sd > 0 ? p.rr : -p.rl) + 4.4 - sag, p.z + p.nz * o, 0, 1]); bcl.push(BC[((s2 / 1.5) | 0) % BC.length]); } }
    bakeSet(new THREE.SphereGeometry(0.19, 6, 4), bl, new THREE.MeshBasicMaterial({ vertexColors: true }), bcl); }
  { const gs = AT(19, 14), i = sIdx(gs), p = S[i], g = arch(gs, 9.4, 0xe9d3a8); // the cave gate: a stone arch over the dive with the cave's name
    const nt = canvasTex(512, 64, (g2, w, h) => { g2.fillStyle = '#17131f'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#ffc21f'; g2.fillRect(0, h - 6, w, 6); g2.fillRect(0, 0, w, 4); g2.fillStyle = '#ffffff'; g2.font = '900 38px sans-serif'; g2.textAlign = 'center'; g2.fillText("CHAMPION'S CAVE", w / 2, 45); }); /* round 48 (was GULL ROCK CAVE) */
    const half = (p.wl + p.wr) / 2 + 1.4, bn = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 1.7, 0.3), [0, 0, 0, 0, 1, 1].map(k2 => k2 ? new THREE.MeshBasicMaterial({ map: nt }) : new THREE.MeshLambertMaterial({ color: 0x17131f })));
    const c = (p.wr - p.wl) / 2, top = Math.max(roadY(i, c), roadY(i, -p.wl), roadY(i, p.wr)) - 0.3; bn.position.set(p.x + p.nx * c - p.tx * 1.45, top + 9.4 * 0 + Math.max(0.7, 9.4 / ((p.wr + p.wl) / 2 + 0.4)) * ((p.wr + p.wl) / 2 + 2.2) - 0.2, p.z + p.nz * c - p.tz * 1.45); bn.rotation.y = -p.a + Math.PI / 2; scene.add(SH(bn, true, false)); }
  { const parts = []; for (const sd of [1, -1]) for (const ds of [-14, -4]) { const s2 = CAVE0 + ds, i = sIdx(s2), p = S[i], o = sd * ((sd > 0 ? p.wr : p.wl) + 0.6), x = p.x + p.nx * o, z = p.z + p.nz * o, y = roadY(i, sd > 0 ? p.rr : -p.rl);
      parts.push(part(new THREE.CylinderGeometry(0.1, 0.13, 3.4, 6), 0x2b3a5a, MX(x, y + 1.7, z))); parts.push(part(new THREE.BoxGeometry(0.5, 0.7, 0.5), 0x2b3a5a, MX(x, y + 3.6, z))); }
    scene.add(SH(new THREE.Mesh(merge(parts), vcMat), true, false));
    const gl = []; for (const sd of [1, -1]) for (const ds of [-14, -4]) { const s2 = CAVE0 + ds, i = sIdx(s2), p = S[i], o = sd * ((sd > 0 ? p.wr : p.wl) + 0.6); gl.push([p.x + p.nx * o, roadY(i, sd > 0 ? p.rr : -p.rl) + 3.6, p.z + p.nz * o, 0, 1]); }
    bakeSet(new THREE.BoxGeometry(0.38, 0.52, 0.38), gl, new THREE.MeshBasicMaterial({ vertexColors: true }), gl.map(() => col(0xffe08a))); }
  // the windmill on the headland, beyond the meadow wall, sails turning (in worldUpdate)
  { const i = sIdx(AT(18, 78)), p = S[i], o = p.wr + 7, x = p.x + p.nx * o, z = p.z + p.nz * o, y = terrainH(x, z) - 0.3, face = Math.atan2(-p.nz, -p.nx);
    const parts = [part(new THREE.CylinderGeometry(3.0, 3.6, 9, 14), 0xfbf6ec, MX(x, y + 4.5, z)), part(new THREE.ConeGeometry(3.4, 3.2, 14), 0xc85a36, MX(x, y + 10.6, z)), part(new THREE.BoxGeometry(1.2, 2.2, 0.2), 0x1f6bff, MX(x + Math.cos(face) * 3.3, y + 1.1, z + Math.sin(face) * 3.3, -face + Math.PI / 2)), part(new THREE.BoxGeometry(0.9, 0.9, 0.2), 0x1f6bff, MX(x + Math.cos(face) * 3.1, y + 6, z + Math.sin(face) * 3.1, -face + Math.PI / 2))];
    scene.add(SH(new THREE.Mesh(merge(parts), vcMat), true, true));
    const hub = new THREE.Group(); hub.position.set(x + Math.cos(face) * 3.4, y + 8.6, z + Math.sin(face) * 3.4); hub.rotation.y = -face; const sails = new THREE.Group(); hub.add(sails);
    const sp = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; sp.push(part(new THREE.BoxGeometry(0.18, 6.5, 0.18), 0x8a5a2e, MX(0, Math.cos(a) * 3.25, Math.sin(a) * 3.25, 0, 1, 1, 1, -a))); sp.push(part(new THREE.BoxGeometry(0.06, 4.6, 1.4), 0xf4ead2, MX(0, Math.cos(a) * 4.0 + Math.cos(a + Math.PI / 2) * 0.75, Math.sin(a) * 4.0 + Math.sin(a + Math.PI / 2) * 0.75, 0, 1, 1, 1, -a))); }
    sails.add(SH(new THREE.Mesh(merge(sp), vcMat), true, false)); scene.add(hub); W.mill = sails; }
}
// ---------------- round 49: road markings on the hill street (expert fix 6) ----------------
// Paint and stone, all flat on the cobbles 3 cm up (polygon offset, no collision, the floor the karts drive on is untouched): white
// edge lines, stone gutters along both edges, a dashed centre line, chevron arrows on the outside lane before both hairpins, and
// a few worn patches and tar repair seams. One canvas atlas, one mesh, lit like the road (so shadows still fall across it).
{
  const A = 512, MK = canvasTex(A, A, (g, w, h) => { const r = rnd(4921); g.clearRect(0, 0, w, h);
    // [0-31] worn white paint (tiles along the road)
    g.fillStyle = 'rgba(250,247,238,.95)'; g.fillRect(2, 0, 28, h); g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 700; k++) { g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.5})`; g.fillRect(2 + r() * 28, r() * h, 1 + r() * 3, 1 + r() * 4); } g.globalCompositeOperation = 'source-over';
    // [32-95] the stone gutter: two rows of long granite setts with a worn channel between, dark joints (0.6 m across, 2 m along)
    g.fillStyle = '#34302d'; g.fillRect(32, 0, 64, h); for (const [x0, ww] of [[33, 25], [70, 25]]) { let y = 0; while (y < h) { const L = 46 + r() * 50, v = 196 + r() * 34 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(x0, y + 1, ww, Math.min(L, h - y) - 3); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x0, y + 1, ww, 3); g.fillStyle = 'rgba(70,64,58,.35)'; g.fillRect(x0, y + Math.min(L, h - y) - 6, ww, 3); y += L; } }
    g.fillStyle = 'rgba(52,62,70,.9)'; g.fillRect(58, 0, 12, h); g.fillStyle = 'rgba(190,215,230,.35)'; g.fillRect(61, 0, 3, h); for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(80,72,62,${r() * 0.25})`; g.fillRect(33 + r() * 62, r() * h, 2 + r() * 4, 2 + r() * 4); } // pale granite either side of a wet channel
    // [96-127] a tar repair seam: a wavy dark line with a soft sheen
    for (let y = 0; y < h; y++) { const x = 112 + 3.5 * Math.sin(y * 0.05) + 1.5 * Math.sin(y * 0.17), wd = 3.5 + 1.2 * Math.sin(y * 0.09); g.fillStyle = 'rgba(28,25,24,.9)'; g.fillRect(x - wd, y, wd * 2, 1); g.fillStyle = 'rgba(180,175,170,.25)'; g.fillRect(x - wd * 0.4, y, wd * 0.5, 1); }
    // [128-383] x [0-255]: one big chevron pointing right (the road runs up the texture; long arms so it still reads as an arrowhead
    // when the low chase camera squashes it)
    g.fillStyle = 'rgba(250,247,238,.95)'; g.beginPath(); g.moveTo(140, 8); g.lineTo(228, 8); g.lineTo(372, 128); g.lineTo(228, 248); g.lineTo(140, 248); g.lineTo(284, 128); g.closePath(); g.fill();
    g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.5})`; g.fillRect(128 + r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 3); } g.globalCompositeOperation = 'source-over';
    // [384-511] x [0-127] a re-laid patch (newer, paler setts with a tar edge); [384-511] x [128-255] a worn, polished patch
    const blob = (cx, cy, R0, seed) => { const rr = rnd(seed); g.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2, R = R0 * (0.78 + 0.22 * Math.sin(a * 3 + seed) + 0.12 * rr()); k ? g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.9) : g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.9); } g.closePath(); };
    g.save(); blob(448, 64, 56, 3); g.clip(); g.fillStyle = '#2c2826'; g.fillRect(384, 0, 128, 128); for (let y = 0; y < 128; y += 10) for (let x = 384 + ((y / 10) % 2) * 5; x < 512; x += 10) { const v = 150 + r() * 40 | 0; g.fillStyle = `rgb(${v + 8},${v},${v - 18})`; g.fillRect(x + 1, y + 1, 8, 8); } g.restore();
    g.strokeStyle = 'rgba(28,25,24,.85)'; g.lineWidth = 3; blob(448, 64, 56, 3); g.stroke();
    g.save(); blob(448, 192, 58, 7); g.clip(); const gr = g.createRadialGradient(448, 192, 4, 448, 192, 60); gr.addColorStop(0, 'rgba(40,36,34,.42)'); gr.addColorStop(0.7, 'rgba(60,54,50,.25)'); gr.addColorStop(1, 'rgba(60,54,50,0)'); g.fillStyle = gr; g.fillRect(384, 128, 128, 128);
    for (let k = 0; k < 50; k++) { g.fillStyle = `rgba(230,225,215,${0.1 + r() * 0.15})`; g.fillRect(392 + r() * 112, 136 + r() * 112, 4 + r() * 6, 2); } g.restore(); });
  const U = (x0, x1, y0, y1) => [[(x0 + 1.5) / A, 1 - (y1 - 1.5) / A], [(x1 - 1.5) / A, 1 - (y1 - 1.5) / A], [(x1 - 1.5) / A, 1 - (y0 + 1.5) / A], [(x0 + 1.5) / A, 1 - (y0 + 1.5) / A]]; // [bottom-left, bottom-right, top-right, top-left]
  const R_PAINT = U(0, 32, 0, A), R_GUT = U(32, 96, 0, A), R_SEAM = U(96, 128, 0, A), R_CHEV = U(128, 384, 0, 256), R_NEW = U(384, 512, 0, 128), R_WORN = U(384, 512, 128, 256);
  const mb = MB(), Y = 0.03;
  // a decal following the road from s a to b (tessellated every `step` m), lat0..lat1 across; the region's v runs along the road
  // (one full tile every `tile` m, so long strips repeat); flip mirrors it across the road
  const paint = (a, b, latFn, R, tile, step, flip) => { step = step || 1; for (let k = 0; a + k * step < b - 0.01; k++) { const s = a + k * step, s2 = Math.min(b, s + step), i0 = sIdx(s), i1 = sIdx(s2), p0 = S[i0], p1 = S[i1], L0 = latFn(i0, s), L1 = latFn(i1, s2);
      const d0 = Math.round(k * step * 1000) / 1000, v0 = tile ? (d0 % tile) / tile : (s - a) / (b - a), v1 = tile ? Math.min(1, v0 + (s2 - s) / tile) : (s2 - a) / (b - a), V = (p, i, l) => [p.x + p.nx * l, roadY(i, l) + Y, p.z + p.nz * l];
      const u0 = R[0][0], u1 = R[1][0], vb = R[0][1], vt = R[2][1], vv = t => vb + (vt - vb) * t, uL = flip ? u1 : u0, uR = flip ? u0 : u1;
      mb.quad(V(p0, i0, L0[0]), V(p0, i0, L0[1]), V(p1, i1, L1[1]), V(p1, i1, L1[0]), [[uL, vv(v0)], [uR, vv(v0)], [uR, vv(v1)], [uL, vv(v1)]]); } };
  const H0 = AT(10, 10) + 14, H1 = AT(15, 0) - 2; // the hill street, from just past the town's last corner to the clifftop
  // patches and seams first (the lines paint over them)
  for (const [sc, lat, R] of [[AT(11, 14), 5.5, R_NEW], [AT(11, 44), 4.2, R_WORN], [AT(13, 22), 3.6, R_NEW], [AT(13, 70), -4.8, R_WORN], [AT(13, 104), 1.8, R_NEW], [AT(10, 70), 5.0, R_WORN]]) paint(sc - 2.6, sc + 2.6, () => [lat - 2.4, lat + 2.4], R, 0, 0.65);
  for (const [s0, len, l0, l1] of [[AT(11, 2), 14, 2.5, 1.2], [AT(11, 28), 18, 7.5, 1.0], [AT(13, 8), 22, -7.0, -3.0], [AT(13, 46), 16, -2.0, -6.5], [AT(13, 84), 12, -1.5, -6.0]]) paint(s0, s0 + len, (i, s) => { const u = (s - s0) / len, c = l0 + (l1 - l0) * u; return [c - 0.16, c + 0.16]; }, R_SEAM, 3);
  // stone gutters and edge lines along both edges, the dashed centre line
  paint(H0, H1, i => [S[i].rr - 0.8, S[i].rr], R_GUT, 2, 1); paint(H0, H1, i => [-S[i].rl, -S[i].rl + 0.8], R_GUT, 2, 1, true);
  paint(H0, H1, i => [S[i].rr - 1.3, S[i].rr - 1.0], R_PAINT, 4); paint(H0, H1, i => [-S[i].rl + 1.0, -S[i].rl + 1.3], R_PAINT, 4);
  for (let s = H0 + 2; s < H1 - 3; s += 9) paint(s, s + 3, () => [-0.15, 0.15], R_PAINT, 4);
  // chevron arrows on the outside lane before each hairpin (hairpin 1 turns right, hairpin 2 left): three in a row, each 10 m long so
  // it still reads as an arrowhead from the kart
  for (const [hs, sd] of [[AT(12, 0), 1], [AT(14, 0), -1]]) for (const d of [58, 40, 22]) paint(hs - d - 10, hs - d, () => sd > 0 ? [-8.6, -2.4] : [2.4, 8.6], R_CHEV, 0, 1, sd < 0);
  const mk = mb.mesh(new THREE.MeshLambertMaterial({ map: MK, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); mk.receiveShadow = true;
}
// gulls circling over the water and the cliffs
{
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.6, 0.1, 1.6, 0.5, 0, 0, 0, 0, 0, 0.5, 0, 0, -0.6, 0.1, -1.6], 3)); gg.computeVertexNormals();
  const gm = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }); const r = rnd(8);
  const centres = [[60, 50], [-160, -380], [100, -880], [-280, -150], [300, -860], [-60, 60], [LH.x - 30, LH.z - 50], [200, -880]];
  for (let k = 0; k < 30; k++) { const c = centres[k % centres.length]; const m = new THREE.Mesh(gg, gm); m.scale.setScalar(1.4); scene.add(m); W.gulls.push({ m, cx: c[0] + (r() - 0.5) * 60, cz: c[1] + (r() - 0.5) * 60, R: 20 + r() * 45, y: 22 + r() * 30, a: r() * 6, w: (0.25 + r() * 0.25) * (r() < 0.5 ? 1 : -1), f: r() * 6 }); }
}
// ================= round 48: KNOCKOUT COVE, Haymaker's fight night =================
// Everything here sits outside the walls or high above the road (street banners from 7.4 m up, festoon bulbs from about 7 m), so
// nothing new is in the drivable area or the camera's corridor. Static parts are merged per region (one draw call each), prints go
// into the two atlas meshes, bulbs into one baked set per region, crowds are instanced.
{
  const r = rnd(4801), RED = 0xe0262f, GOLD = 0xffc21f, INK = 0x17131f, BLUE = 0x2a5bd8, WHITE = 0xf6f3ec, BRASS = 0xd9a520;
  const fnVC = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const startP = [], piazzaP = [], glowP = [], beltP = [];
  const fanG = merge([part(new THREE.CylinderGeometry(0.32, 0.4, 1.0, 7, 1, true), 0xffffff, MX(0, 0.9, 0)), part(new THREE.SphereGeometry(0.34, 8, 6), 0xffd9b0, MX(0, 1.65, 0)), part(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 4, 1, true), 0xffd9b0, MX(0.3, 1.6, 0, 0, 1, 1, 1, 0, -0.5)), part(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 4, 1, true), 0x333344, MX(0, 0.25, 0))]); // a lighter fan (about 130 triangles)
  const signG = FN_SIGNFAN(fanG), FAN = FN_FANS;
  // the new crowds get a bounding sphere round all their fans, so three.js culls them like the static chunks (r128 never culls an
  // InstancedMesh on its own, so a crowd would otherwise be drawn in every view of the lap); spherecheck.js proves every fan is inside
  const crowd = (list, colors, sign) => { if (!list.length) return; const g = (sign ? signG : fanG).clone(); let cx = 0, cy = 0, cz = 0; for (const f of list) { cx += f[0]; cy += f[1]; cz += f[2]; } cx /= list.length; cy /= list.length; cz /= list.length;
    let R = 0; for (const f of list) R = Math.max(R, Math.hypot(f[0] - cx, f[1] - cy, f[2] - cz)); if (THREE.Sphere) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), R + 4.5);
    const im = instanced(g, list, new THREE.MeshLambertMaterial({ vertexColors: true }), colors, false, true); im.frustumCulled = true; W.crowds.push({ im, list }); };
  const face = (fx, fz) => Math.atan2(-fz, fx); // rotation that turns a fan's local +x (its cheering arm, its sign) towards (fx, fz)

  // ---- posters on the house fronts (above the parapets) and cloth banners dropped from some rooflines
  for (const f of FRONTS) { const ca = Math.cos(f.ang), sa = Math.sin(f.ang), Pt = (u, v, y) => [f.cx + ca * u - sa * v, y, f.cz + sa * u + ca * v], fx = sa, fz = -ca;
    if (!f.shop) { const n = f.w > 11 ? 2 : 1; for (let k = 0; k < n; k++) { if (r() < 0.3) continue; const u = n === 1 ? (r() - 0.5) * (f.w - 3) : (k ? 1 : -1) * f.w * 0.25; fnQuad(fnLit, Pt(u, -0.05, f.y0 + 2.5), fx, fz, 1.05, 2.1, FNS.poster[(r() * 8) | 0]); } }
    const nr = nearRoad(f.cx, f.cz), prom = nr && ZI[nr.i] === 'prom'; if (f.h > (prom ? 7.5 : 9) && r() < (prom ? 0.9 : 0.3)) fnQuad(fnLit, Pt((r() - 0.5) * (f.w - 4), -0.08, f.y0 + f.h - 3.2), fx, fz, prom ? 2.6 : 2.1, prom ? 5.2 : 4.2, FNS.drop); }

  // ---- street banner gantries over the promenade (the first thing in front of the grid) and banners on the town and canal arches
  const gantry = (s, slotF, slotB) => { const i = sIdx(s), p = S[i], oL = -(p.wl + 1.7), oR = p.wr + 1.0, y = roadY(i, 0), ry = -p.a;
    for (const o of [oL, oR]) { const x = p.x + p.nx * o, z = p.z + p.nz * o, yy = roadY(i, Math.max(-p.wl, Math.min(p.wr, o)));
      startP.push(part(new THREE.BoxGeometry(0.55, 12.2, 0.55), INK, MX(x, yy + 6.1, z, ry))); for (const hb of [3, 6, 9]) startP.push(part(new THREE.BoxGeometry(0.75, 0.25, 0.75), GOLD, MX(x, yy + hb, z, ry)));
      startP.push(part(new THREE.SphereGeometry(0.5, 10, 8), GOLD, MX(x, yy + 12.6, z))); }
    const mid = (oL + oR) / 2, w = oR - oL - 0.8, bh = Math.min(3.4, w / 8), cx = p.x + p.nx * mid, cz = p.z + p.nz * mid;
    startP.push(part(new THREE.BoxGeometry(0.3, 0.3, oR - oL), INK, MX(cx, y + 11.35, cz, ry)));
    fnQuad(fnLit, [cx - p.tx * 0.06, y + 9.3, cz - p.tz * 0.06], -p.tx, -p.tz, w, bh, slotF); fnQuad(fnLit, [cx + p.tx * 0.06, y + 9.3, cz + p.tz * 0.06], p.tx, p.tz, w, bh, slotB);
    for (let u = -w / 2; u <= w / 2 + 0.01; u += 1.0) for (const yy of [9.3 - bh / 2 - 0.22, 9.3 + bh / 2 + 0.22]) { const o = mid + u; FN_BULBS.start.push([p.x + p.nx * o - p.tx * 0.14, y + yy, p.z + p.nz * o - p.tz * 0.14, 0, 1]); } };
  gantry(60, FNS.banner[0], FNS.banner[1]); gantry(-104, FNS.banner[1], FNS.banner[0]);
  const archBanner = (s, h, slot) => { const i = sIdx(s), p = S[i], c = (p.wr - p.wl) / 2, rIn = (p.wr + p.wl) / 2 + 0.4, sy = Math.max(0.7, h / rIn), y = Math.max(roadY(i, c), roadY(i, -p.wl), roadY(i, p.wr)) - 0.3, topY = sy * (rIn + 1.8), w = Math.min(2 * (rIn + 1.8), 17.6);
    fnQuad(fnLit, [p.x + p.nx * c - p.tx * 1.34, y + topY + 0.6, p.z + p.nz * c - p.tz * 1.34], -p.tx, -p.tz, w, w / 8, slot); };
  archBanner(AT(2, 22), 9.5, FNS.banner[2]); archBanner(AT(9, 28), 8.2, FNS.banner[3]); archBanner(AT(9, Math.max(40, TRACK_FREE()[0] - 30)), 8.2, FNS.banner[0]);

  // ---- festoon strings zig-zagging across the promenade, from the house fronts to the sea-side lamp line (lowest bulb about 7.3 m up)
  for (let s = -146, k = 0; s < 146; s += 9, k++) { const a = sIdx(s), b = sIdx(s + 9), pa = S[a], pb = S[b]; if (ZI[a] !== 'prom' || ZI[b] !== 'prom') continue;
    const L = k % 2 ? [-(pa.wl + 3.6), pb.wr + 0.6] : [pa.wr + 0.6, -(pb.wl + 3.6)], P0 = [pa.x + pa.nx * L[0], roadY(a, 0) + 9.0, pa.z + pa.nz * L[0]], P1 = [pb.x + pb.nx * L[1], roadY(b, 0) + 9.0, pb.z + pb.nz * L[1]], n = Math.round(Math.hypot(P1[0] - P0[0], P1[2] - P0[2]) / 1.1);
    for (let q = 0; q <= n; q++) { const u = q / n; FN_BULBS.start.push([P0[0] + (P1[0] - P0[0]) * u, P0[1] + (P1[1] - P0[1]) * u - 1.6 * 4 * u * (1 - u), P0[2] + (P1[2] - P0[2]) * u, 0, 1]); } }
  // ---- flags on the promenade and causeway lamp posts (hung outwards from the post, facing the drivers)
  for (let i = 0; i < N; i += 32) { const p = S[i]; if (ZI[i] !== 'prom' && ZI[i] !== 'causeway') continue; const o = p.wr + (ZI[i] === 'prom' ? 0.3 : 0.4), y = roadY(i, p.wr);
    fnQuad(fnLit, [p.x + p.nx * (o + 0.55), y + 3.95, p.z + p.nz * (o + 0.55)], -p.tx, -p.tz, 0.72, 2.6, FNS.flag[((i / 32) | 0) % FNS.flag.length]);
    startP.push(part(new THREE.BoxGeometry(0.06, 0.06, 1.0), INK, MX(p.x + p.nx * (o + 0.45), y + 5.28, p.z + p.nz * (o + 0.45), -p.a))); }

  // ---- ringside: ring ropes (blue, white, red) on top of the promenade's crowd barrier, padded corner posts every 12 m
  { const rb = MB(), RC = [[1.3, col(BLUE)], [1.58, col(WHITE)], [1.86, col(RED)]];
    for (let i = 0; i < N; i++) { const i2 = (i + 1) % N, p = S[i], q = S[i2]; if (ZI[i] !== 'prom' || ZI[i2] !== 'prom' || p.air) continue; const o1 = -p.wl - 0.05, o2 = -q.wl - 0.05;
      for (const [hy, rc] of RC) rb.quad([p.x + p.nx * o1, roadY(i, o1) + hy - 0.045, p.z + p.nz * o1], [q.x + q.nx * o2, roadY(i2, o2) + hy - 0.045, q.z + q.nz * o2], [q.x + q.nx * o2, roadY(i2, o2) + hy + 0.045, q.z + q.nz * o2], [p.x + p.nx * o1, roadY(i, o1) + hy + 0.045, p.z + p.nz * o1], null, rc); }
    startP.push(mbGeo(rb));
    let k = 0; for (let s = -146; s < 112; s += 12) { const i = sIdx(s), p = S[i]; if (ZI[i] !== 'prom') continue; const o = -p.wl - 0.28, x = p.x + p.nx * o, z = p.z + p.nz * o, y = roadY(i, -p.wl);
      startP.push(part(new THREE.BoxGeometry(0.3, 2.05, 0.3), 0xd9d6cc, MX(x, y + 1.02, z, -p.a))); startP.push(part(new THREE.BoxGeometry(0.42, 0.78, 0.42), k++ % 2 ? BLUE : RED, MX(x, y + 1.6, z, -p.a))); } }

  // ---- spectators along the sea side of the start straight, on two low tiers behind the sea wall (some hold up signs)
  { const fans = [], fc = [], sf = [], sfc = [];
    for (let s = -147; s < 123; s += 6.2) { if (s > -13 && s < 47) continue; const i = sIdx(s), p = S[i]; if (ZI[i] !== 'prom') continue; const y = roadY(i, p.wr);
      for (const [d, hh] of [[1.4, 0.0], [2.4, 0.55]]) startP.push(part(new THREE.BoxGeometry(6.2, 0.5 + hh, 1.0), hh ? GOLD : WHITE, MX(p.x + p.nx * (p.wr + d), y + (hh - 0.5) / 2, p.z + p.nz * (p.wr + d), -p.a))); }
    for (let s = -150; s < 126; s += 1.55) { if (s > -10 && s < 44) continue; const i = sIdx(s), p = S[i]; if (ZI[i] !== 'prom') continue; const y = roadY(i, p.wr);
      for (const [d, hh] of [[1.4, 0.0], [2.4, 0.55]]) { if (r() < 0.18) continue; const o = p.wr + d + (r() - 0.5) * 0.2, e = [p.x + p.nx * o, y + hh, p.z + p.nz * o, face(-p.nx, -p.nz) + (r() - 0.5) * 0.5, 0.95 + r() * 0.15];
        if (r() < 0.2) { sf.push(e); sfc.push(FAN[(r() * FAN.length) | 0]); } else { fans.push(e); fc.push(FAN[(r() * FAN.length) | 0]); } } }
    crowd(fans, fc); crowd(sf, sfc, true); }

  // ---- the Southpaw Gym on the promenade (left): open bays with punching bags inside, its name in lights, a blade sign
  { const s0 = FN_GYM.s0 + 0.5, s1 = FN_GYM.s1 - 0.5, sm = (s0 + s1) / 2, i = sIdx(sm), p = S[i], f0 = -(p.wl + 4), dep = 12, H = 9.6, Wd = s1 - s0, y0 = roadY(i, -p.wl) - 0.5;
    const A2 = (u, v, y) => [p.x + p.tx * u + p.nx * v, y0 + y, p.z + p.tz * u + p.nz * v], Bx = (L, u, v, y, w, h, d, c) => L.push(part(new THREE.BoxGeometry(w, h, d), c, MX(...A2(u, v, y), -p.a)));
    const CRM = 0xeadcc2;
    Bx(startP, 0, f0 - dep / 2, 0.15, Wd, 0.3, dep, 0x2a2a30); Bx(startP, 0, f0 - dep + 0.2, H / 2, Wd, H, 0.4, CRM); Bx(startP, 0, f0 - dep + 0.45, 2.2, Wd - 0.8, 4.2, 0.1, 0x6a3a30);
    for (const sd of [-1, 1]) Bx(startP, sd * (Wd / 2 - 0.2), f0 - dep / 2, H / 2, 0.4, H, dep, CRM);
    Bx(startP, 0, f0 - dep / 2, H + 0.2, Wd + 0.4, 0.4, dep + 0.4, 0xd8c8a8); Bx(startP, 0, f0 - dep / 2, 4.35, Wd - 0.8, 0.3, dep - 0.8, 0x3a3036);
    for (const u of [-Wd / 2 + 0.5, -3.3, 3.3, Wd / 2 - 0.5]) Bx(startP, u, f0 - 0.25, 2.2, 1.0, 4.4, 0.5, CRM);
    Bx(startP, 0, f0 - 0.25, 4.9, Wd, 1.0, 0.5, INK); Bx(startP, 0, f0 - 0.25, 5.4 + (H - 5.4) / 2, Wd, H - 5.4, 0.5, CRM);
    fnQuad(fnGlow, A2(0, f0 + 0.04, 6.9), p.nx, p.nz, 12, 3.0, FNS.gym);
    for (const u of [-6.4, 0, 6.4]) for (const v of [f0 - 1.7, f0 - 4.6]) { glowP.push(part(new THREE.CylinderGeometry(0.36, 0.33, 1.3, 10), 0xd4232d, MX(...A2(u + (v < f0 - 2 ? 1.2 : 0), v, 3.05)))); glowP.push(part(new THREE.CylinderGeometry(0.37, 0.37, 0.16, 10), INK, MX(...A2(u + (v < f0 - 2 ? 1.2 : 0), v, 3.62)))); startP.push(part(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 4), 0x555560, MX(...A2(u + (v < f0 - 2 ? 1.2 : 0), v, 3.95)))); }
    glowP.push(part(new THREE.BoxGeometry(Wd - 1.6, 0.06, 0.5), 0xfff2c0, MX(...A2(0, f0 - 1.2, 4.17), -p.a)));
    { const u = -Wd / 2 + 0.2; Bx(startP, u, f0 + 1.4, 6.8, 0.14, 4.7, 1.3, INK); Bx(startP, u, f0 + 0.6, 9.1, 0.1, 0.1, 1.6, INK); fnQuad(fnLit, A2(u - 0.08, f0 + 1.4, 6.8), -p.tx, -p.tz, 1.1, 4.4, FNS.blade); fnQuad(fnLit, A2(u + 0.08, f0 + 1.4, 6.8), p.tx, p.tz, 1.1, 4.4, FNS.blade); }
    for (const u of [-3.3, 3.3]) fnQuad(fnLit, A2(u, f0 + 0.03, 2.4), p.nx, p.nz, 0.85, 1.7, FNS.poster[5]); }

  // ---- the harbour billboard facing the grid, and the giant inflatable glove on a barge (it sways a little)
  { const s = 118, i = sIdx(s), p = S[i], o = p.wr + 9, x = p.x + p.nx * o, z = p.z + p.nz * o, y = roadY(i, p.wr) - 0.5;
    for (const du of [-5.5, 5.5]) startP.push(part(new THREE.BoxGeometry(0.5, 17.5, 0.5), INK, MX(x + p.nx * du + p.tx * 0.4, y + 6.75, z + p.nz * du + p.tz * 0.4, -p.a)));
    startP.push(part(new THREE.BoxGeometry(0.3, 8.4, 16.4), INK, MX(x + p.tx * 0.2, y + 11, z + p.tz * 0.2, -p.a)));
    fnQuad(fnLit, [x - p.tx * 0.02, y + 11, z - p.tz * 0.02], -p.tx, -p.tz, 16, 8, FNS.billboard);
    for (let u = -8; u <= 8.01; u += 0.8) for (const yy of [6.6, 15.4]) FN_BULBS.start.push([x - p.tx * 0.1 + p.nx * u, y + yy, z - p.tz * 0.1 + p.nz * u, 0, 1]); }
  const SY = SIM.SEA_Y || 0, BX = 200, BZ = 95;
  { startP.push(part(new THREE.BoxGeometry(18, 2.4, 11), RED, MX(BX, SY + 0.3, BZ))); startP.push(part(new THREE.BoxGeometry(18.2, 0.35, 11.2), GOLD, MX(BX, SY + 1.45, BZ))); startP.push(part(new THREE.BoxGeometry(17, 0.2, 10), 0x8a6a4a, MX(BX, SY + 1.62, BZ)));
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x0 = BX + a * 7.6, z0 = BZ + b * 4.4, x1 = BX + a * 2.2, z1 = BZ + b * 2.2, y0 = SY + 1.7, y1 = SY + 7.4, L = Math.hypot(x1 - x0, y1 - y0, z1 - z0); const g = new THREE.CylinderGeometry(0.05, 0.05, L, 4);
      g.rotateX(Math.acos((y1 - y0) / L)); g.rotateY(Math.atan2(x1 - x0, z1 - z0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); startP.push(part(g, 0x333340)); }
    fnQuad(fnLit, [BX, SY + 0.6, BZ - 5.53], 0, -1, 16, 2.0, FNS.cheer);
    const gp = [part(new THREE.CylinderGeometry(2.7, 3.1, 6.4, 18), WHITE, MX(0, 3.2, 0)), part(new THREE.CylinderGeometry(2.85, 2.85, 0.9, 18), GOLD, MX(0, 5.6, 0)), part(new THREE.CylinderGeometry(3.05, 3.05, 0.5, 18), GOLD, MX(0, 0.9, 0)),
      part(new THREE.BoxGeometry(0.8, 4.6, 0.3), RED, MX(0, 3.1, -2.9)), part(new THREE.CylinderGeometry(1.0, 1.0, 0.25, 16), GOLD, MX(-2.95, 3.2, 0, 0, 1, 1, 1, 0, Math.PI / 2)),
      part(new THREE.SphereGeometry(1, 20, 14), RED, MX(0, 11.6, -0.4, 0, 4.9, 6.0, 4.3, -0.18)), part(new THREE.SphereGeometry(1, 18, 12), RED, MX(0, 15.4, -1.4, 0, 4.4, 2.8, 3.6, -0.3)),
      part(new THREE.SphereGeometry(1, 14, 10), 0xc81e26, MX(-4.1, 10.6, -1.8, 0, 1.9, 4.1, 2.0, 0.2, 0.32)), part(new THREE.SphereGeometry(1, 10, 8), 0xff6a6a, MX(-1.8, 15.6, -3.6, 0, 1.6, 1.4, 0.6, -0.3))];
    const gl = new THREE.Group(); gl.position.set(BX, SY + 1.7, BZ); gl.rotation.y = -0.55; gl.scale.setScalar(1.6); gl.add(SH(new THREE.Mesh(merge(gp), vcMat), true, false)); scene.add(gl); W.glove = gl; }

  // ---- the boxing ring in the piazza (off the road on the left): lighting truss, light cones, a FIGHT NIGHT backdrop, bleachers and a crowd
  { const i = sIdx(FN_RING.sc), p = S[i], vc = -(p.wl + 8.6), cx0 = p.x + p.nx * vc, cz0 = p.z + p.nz * vc, y0 = terrainH(cx0, cz0);
    const A = (u, v, y) => [p.x + p.tx * u + p.nx * (vc + v), y0 + y, p.z + p.tz * u + p.nz * (vc + v)], Bx = (L, u, v, y, w, h, d, c) => L.push(part(new THREE.BoxGeometry(w, h, d), c, MX(...A(u, v, y), -p.a)));
    Bx(piazzaP, 0, 0, 0.62, 7.4, 1.25, 7.4, 0xb81e28); Bx(piazzaP, 0, 0, 1.29, 7.0, 0.08, 7.0, 0xe8e4d8);
    for (const [cu, cv, cc] of [[-3.3, 3.3, RED], [3.3, -3.3, BLUE], [3.3, 3.3, WHITE], [-3.3, -3.3, WHITE]]) { Bx(piazzaP, cu, cv, 2.0, 0.18, 1.5, 0.18, 0x2a2a33); Bx(piazzaP, cu, cv, 2.05, 0.36, 1.25, 0.36, cc); }
    for (const [hy, c] of [[1.75, BLUE], [2.15, WHITE], [2.55, RED]]) { for (const sd of [-1, 1]) { Bx(piazzaP, 0, sd * 3.3, hy, 6.6, 0.07, 0.07, c); Bx(piazzaP, sd * 3.3, 0, hy, 0.07, 0.07, 6.6, c); } }
    Bx(piazzaP, 4.2, 2.4, 0.3, 1.0, 0.6, 1.2, 0x2a2a33); Bx(piazzaP, 4.0, 2.4, 0.75, 0.6, 0.3, 1.2, 0x2a2a33);
    for (const cu of [-6.2, 6.2]) for (const cv of [-6.2, 6.2]) Bx(piazzaP, cu, cv, 4.9, 0.34, 9.8, 0.34, 0x3a3a44);
    for (const sd of [-1, 1]) { Bx(piazzaP, 0, sd * 6.2, 9.8, 12.8, 0.45, 0.45, INK); Bx(piazzaP, sd * 6.2, 0, 9.8, 0.45, 0.45, 12.8, INK); }
    const cones = [], lamps = [[6.2, 3], [6.2, -3], [-6.2, 3], [-6.2, -3], [3, 6.2], [-3, 6.2], [3, -6.2], [-3, -6.2]];
    for (const [u, v] of lamps) { Bx(piazzaP, u, v, 9.35, 0.55, 0.5, 0.55, INK); glowP.push(part(new THREE.BoxGeometry(0.46, 0.04, 0.46), 0xfff6d8, MX(...A(u, v, 9.08), -p.a)));
      const a = A(u, v, 9.06), b = A(u * 0.3, v * 0.3, 1.34), dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], L = Math.hypot(dx, dy, dz), g = new THREE.ConeGeometry(1.7, L, 14, 1, true);
      g.rotateX(Math.acos(dy / L)); g.rotateY(Math.atan2(dx, dz)); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); cones.push(part(g, 0xffffff)); }
    { const m = new THREE.Mesh(merge(cones), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(m); }
    for (let u = -6.2; u <= 6.21; u += 0.8) for (const sd of [-1, 1]) { FN_BULBS.piazza.push([...A(u, sd * 6.45, 9.55), 0, 1]); FN_BULBS.piazza.push([...A(sd * 6.45, u, 9.55), 0, 1]); }
    fnFlat(fnLit, A(0, 0, 1.345), p.tx, p.tz, 5.2, 5.2, FNS.canvas);
    fnQuad(fnLit, A(0, 3.72, 0.62), p.nx, p.nz, 7.2, 0.9, FNS.skirt); for (const sd of [-1, 1]) fnQuad(fnLit, A(sd * 3.72, 0, 0.62), sd * p.tx, sd * p.tz, 7.2, 0.9, FNS.skirt);
    for (const cu of [-7.6, 7.6]) Bx(piazzaP, cu, -9.6, 5.6, 0.4, 11.2, 0.4, INK); Bx(piazzaP, 0, -9.72, 8.4, 15.2, 4.1, 0.2, INK); fnQuad(fnGlow, A(0, -9.58, 8.4), p.nx, p.nz, 14.4, 3.6, FNS.backdrop);
    const fans = [], fc = [], sf = [], sfc = [], add = (e) => { if (r() < 0.22) { sf.push(e); sfc.push(FAN[(r() * FAN.length) | 0]); } else { fans.push(e); fc.push(FAN[(r() * FAN.length) | 0]); } };
    for (let k = 0; k < 4; k++) { const v = -5.6 - k * 0.9, h = 0.45 * (k + 1); Bx(piazzaP, 0, v, h / 2, 22, h, 0.9, k % 2 ? GOLD : WHITE); for (let u = -10.5; u <= 10.5; u += 0.95) { if (r() < 0.12) continue; add([...A(u + (r() - 0.5) * 0.2, v, h), face(p.nx, p.nz) + (r() - 0.5) * 0.4, 0.95 + r() * 0.15]); } }
    for (const sd of [-1, 1]) for (let v = -3.6; v <= 3.6; v += 0.9) for (const du of [5.0, 5.9]) { if (r() < 0.15) continue; add([...A(sd * du + (r() - 0.5) * 0.3, v, 0), face(-sd * p.tx, -sd * p.tz) + (r() - 0.5) * 0.4, 0.95 + r() * 0.15]); }
    for (let u = -4.5; u <= 4.5; u += 0.9) { if (r() < 0.2) continue; add([...A(u, 5.0 + (r() - 0.5) * 0.3, 0), face(-p.nx, -p.nz) + (r() - 0.5) * 0.4, 0.92 + r() * 0.12]); }
    crowd(fans, fc); crowd(sf, sfc, true);
    scene.add(SH(new THREE.Mesh(merge(piazzaP), fnVC), true, true)); }

  // ---- the champion's belt around the aqueduct over the hill road (red strap on both faces, the gold plate over the crossing)
  if (FN_AQ.cross.length) { const [a, b] = FN_AQ.cross[FN_AQ.cross.length - 1], uc = (a + b) / 2, { P3, nx, nz, T } = FN_AQ, ry = Math.atan2(nx, nz);
    for (const sv of [1, -1]) { beltP.push(part(new THREE.BoxGeometry(30, 2.2, 0.25), 0xb81e28, MX(...P3(uc, sv * (T / 2 + 0.32), 36.5), ry)));
      for (const du of [-6.4, 6.4]) beltP.push(part(new THREE.BoxGeometry(2.6, 2.6, 0.3), GOLD, MX(...P3(uc + du, sv * (T / 2 + 0.45), 36.5), ry)));
      fnQuad(fnLit, P3(uc, sv * (T / 2 + 0.5), 36.4), sv * nx, sv * nz, 8.6, 8.6, FNS.plate); }
    scene.add(SH(new THREE.Mesh(merge(beltP), vcMat), false, false)); } // no shadow: the strap would block the sun through the upper arches onto the road

  // ---- searchlights sweeping the evening sky: two on the glove's barge, one behind the piazza ring, one on the hill
  { const beamTex = canvasTex(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const beamG = new THREE.CylinderGeometry(15, 0.9, 340, 14, 1, true); beamG.translate(0, 170, 0);
    const beamM = new THREE.MeshBasicMaterial({ map: beamTex, color: 0xfff0c8, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    W.search = []; const bases = [];
    const add = (x, y, z, ph, w) => { const yaw = new THREE.Group(); yaw.position.set(x, y + 1.6, z); const tilt = new THREE.Group(); yaw.add(tilt); tilt.add(new THREE.Mesh(beamG, beamM)); scene.add(yaw); W.search.push({ yaw, tilt, ph, w });
      bases.push(part(new THREE.CylinderGeometry(0.5, 0.7, 1.0, 10), INK, MX(x, y + 0.5, z))); bases.push(part(new THREE.CylinderGeometry(0.95, 0.95, 1.1, 14), 0x3a3a44, MX(x, y + 1.5, z))); bases.push(part(new THREE.CylinderGeometry(0.85, 0.85, 0.06, 14), 0xfff6d8, MX(x, y + 2.08, z))); };
    add(BX - 6.5, SY + 1.7, BZ - 3, 0.3, 0.33); add(BX + 6.5, SY + 1.7, BZ + 3, 2.4, -0.27);
    { const i = sIdx(FN_RING.sc), p = S[i], o = -(p.wl + 24), x = p.x + p.nx * o, z = p.z + p.nz * o; add(x, terrainH(x, z), z, 4.1, 0.22); }
    { let best = null; for (let k = 0; k < 400; k++) { const x = 340 + (r() - 0.5) * 160, z = -640 + (r() - 0.5) * 160, nr = nearRoad(x, z); if ((nr && nr.d < 30) || coastDist(x, z) < 10 || inHillHouse(x, z, 3) || nearAqueduct(x, z, 6)) continue; const h = terrainH(x, z); if (!best || h > best.h) best = { x, z, h }; }
      if (best) add(best.x, best.h, best.z, 1.2, -0.2); }
    const bm = new THREE.Mesh(merge(bases), vcMat); scene.add(SH(bm, true, false)); }

  // ---- merged meshes: the regional parts, the glowing parts, the prints, the festoon bulbs
  scene.add(SH(new THREE.Mesh(merge(startP), fnVC), true, true));
  if (glowP.length) scene.add(new THREE.Mesh(merge(glowP), new THREE.MeshBasicMaterial({ vertexColors: true })));
  const bulbG = new THREE.OctahedronGeometry(0.24, 0), bulbM = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const [k, L] of Object.entries(FN_BULBS)) if (L.length) bakeSet(bulbG, L, bulbM, L.map((_, j) => FN_BC[(j * 7 + k.length) % FN_BC.length]));
  SH(fnLit.mesh(new THREE.MeshLambertMaterial({ map: FNA, vertexColors: true, side: THREE.DoubleSide })), false, true);
  fnGlow.mesh(new THREE.MeshBasicMaterial({ map: FNA, vertexColors: true, side: THREE.DoubleSide }));
}
function caveK(s) { if (s < CAVE0 || s > CAVE1) return 0; return smoothstep(0, 28, Math.min(s - CAVE0, CAVE1 - s)); }
function worldUpdate(dt, t, k) {
  seaTex.offset.x = (seaTex.offset.x + dt * 0.004) % 1; seaTex.offset.y = (seaTex.offset.y + dt * 0.0025) % 1;
  waterTex.offset.y = (waterTex.offset.y - dt * 0.08) % 1; waterTex.offset.x = (waterTex.offset.x + dt * 0.02) % 1;
  if (W.beam) W.beam.rotation.y += dt * 1.1;
  if (W.mill) W.mill.rotation.x += dt * 0.9;
  if (W_pool) { W_pool.offset.x = (W_pool.offset.x + dt * 0.05) % 1; W_pool.offset.y = (W_pool.offset.y + dt * 0.03) % 1; } // round 49: the grotto pool ripples
  if (W.search) for (const L of W.search) { L.yaw.rotation.y = L.ph + t * L.w; L.tilt.rotation.z = 0.42 + 0.16 * Math.sin(t * 0.31 + L.ph * 2); } // round 48: searchlights sweep the sky
  if (W.glove) { W.glove.rotation.z = 0.035 * Math.sin(t * 0.8); W.glove.rotation.x = 0.03 * Math.sin(t * 0.57 + 1.3); } // the inflatable glove sways
  if (W.wheel) { W.wheel.rotation.z += dt * 0.1; for (const g of W.gond) g.rotation.z = -W.wheel.rotation.z; }
  if (W.boats) { const d = new THREE.Object3D(); W.boatList.forEach((b, j) => { const sl = W.sail && W.sail[j]; if (sl) { const a = sl.ph + t * sl.w; b[0] = sl.cx + sl.R * Math.cos(a); b[2] = sl.cz + sl.R * Math.sin(a); b[3] = -Math.atan2(Math.cos(a) * sl.w, -Math.sin(a) * sl.w); } d.position.set(b[0], b[1] + Math.sin(t * 1.3 + j) * 0.25, b[2]); d.rotation.set(Math.sin(t * 0.9 + j * 2) * 0.04, b[3], Math.sin(t * 1.1 + j) * 0.05); d.scale.setScalar(b[4]); d.updateMatrix(); W.boats.setMatrixAt(j, d.matrix); }); W.boats.instanceMatrix.needsUpdate = true; }
  for (const g of W.gulls) { g.a += g.w * dt; g.f += dt * 7; g.m.position.set(g.cx + Math.cos(g.a) * g.R, g.y + Math.sin(g.a * 2) * 2, g.cz + Math.sin(g.a) * g.R); g.m.rotation.set(0, -g.a - (g.w > 0 ? 0 : Math.PI), Math.sin(g.f) * 0.3); g.m.scale.y = 1 + Math.sin(g.f) * 0.5; }
  for (const r of W.rings) { r.t += dt; r.m.rotation.z += dt * 0.8; r.glow.material.opacity = 0.6 + 0.4 * Math.sin(r.t * 4); r.flash = Math.max(0, (r.flash || 0) - dt); r.m.material.color.setHex(r.flash > 0 ? 0xffffff : 0xffd23a); }
  if (W.crowds.length) { const d = W._cd || (W._cd = new THREE.Object3D()); const kx = k ? k.x : 0, kz = k ? k.z : 0;
    for (const c of W.crowds) { if (!c.list.length) continue; if (!c.box) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const f of c.list) { x0 = Math.min(x0, f[0]); x1 = Math.max(x1, f[0]); z0 = Math.min(z0, f[2]); z1 = Math.max(z1, f[2]); } c.box = [x0, x1, z0, z1]; }
      const dx = Math.max(c.box[0] - kx, 0, kx - c.box[1]), dz = Math.max(c.box[2] - kz, 0, kz - c.box[3]); if (k && Math.hypot(dx, dz) > 170) continue;
      c.list.forEach((f, j) => { d.position.set(f[0], f[1] + Math.max(0, Math.sin(t * 7 + j * 1.7)) * 0.35, f[2]); d.rotation.set(0, f[3], 0); d.scale.setScalar(f[4]); d.updateMatrix(); c.im.setMatrixAt(j, d.matrix); }); c.im.instanceMatrix.needsUpdate = true; } }
  const kt = k ? k.t : t;
  if (W_tram) { const tm = W_tram.tm, ts = track.tramAt(tm, kt), i = sIdx(ts), p = S[i], q = S[sIdx(ts + 2)], x = p.x + p.nx * tm.lat, z = p.z + p.nz * tm.lat;
    W_tram.g.position.set(x, roadY(i, tm.lat) + 0.05 + Math.sin(kt * 9) * 0.015, z); W_tram.g.rotation.y = -Math.atan2(q.z - p.z, q.x - p.x); }
  for (const w of W.waves) {
    const st = track.waveState(w.w, kt); const p = w.p, i = w.i;
    // the crest rolls in from the waterline during the warning, stands up at the fence, then collapses as the foam floods the sea lane
    const deckY = roadY(i, p.wr), rollIn = st.act ? 1 : st.tele, ease = rollIn * rollIn * (3 - 2 * rollIn);
    const lat = w.coastLat + (p.wr + 1.2 - w.coastLat) * ease, up = st.act ? Math.max(0, 1 - Math.max(0, st.ph - (w.w.period - 1.0)) / 0.45) : ease;
    w.sw.position.set(p.x + p.nx * lat, deckY - 3.6 + up * 4.4, p.z + p.nz * lat); w.swell.material.opacity = 0.35 + 0.6 * Math.max(ease, up); w.sw.visible = rollIn > 0.02 || up > 0.02;
    w.warn.material.color.setHex(st.tele > 0 && Math.sin(kt * 18) > 0 ? 0xffffff : 0xffd23a);
    if (W.spray) { const d = W._sd || (W._sd = new THREE.Object3D()), k0 = W.waves.indexOf(w) * 8, br = st.act ? (st.ph - (w.w.period - 1.0)) : -1; // 0..1 s into the break
      for (let j = 0; j < 8; j++) { const live = br >= 0 && br < 0.7, a = live ? br / 0.7 : 1, al = (j / 7 - 0.5) * w.w.len * 0.9, up = live ? (1 - (1 - a) * (1 - a)) * (2.2 + (j % 3) * 0.8) : 0, sc = live ? (1 - a) * (0.9 + (j % 2) * 0.5) + 0.15 : 0;
        const lat = p.wr + 0.4 - a * 2.5; d.position.set(p.x + p.nx * lat + p.tx * al, deckY + 0.6 + up, p.z + p.nz * lat + p.tz * al); d.scale.setScalar(live ? sc : 0); d.updateMatrix(); W.spray.setMatrixAt(k0 + j, d.matrix); }
      W.spray.instanceMatrix.needsUpdate = true; }
    if (st.act) { const u = Math.min(1, (st.ph - (w.w.period - 1.0)) / 0.3); const width = (w.w.lat1 - w.w.lat0) * Math.min(1, u + 0.25); w.foam.visible = true; w.foam.scale.set(1, 1 + (1 - u) * 1.2, width); const c = w.w.lat1 - width / 2; w.foam.position.set(p.x + p.nx * c, roadY(i, c) + 0.5 + (1 - u) * 1.2, p.z + p.nz * c); w.foam.material.opacity = 0.92 - Math.max(0, (st.ph - (w.w.period - 0.25)) / 0.25) * 0.7; }
    else w.foam.visible = false;
  }
}
const CROWDZ = [[-150, 110], [F.medians[0].s0 - 20, F.medians[0].s1 + 20], [AT(12, 20), AT(13, 0)], [AT(14, 20), AT(15, 0)], [F.waves[0].s - 40, F.waves[F.waves.length - 1].s + 40]];
function crowdK(s) { let best = 1e9; for (const [a, b] of CROWDZ) for (const ss of [s, s - track.L, s + track.L]) { const d = ss < a ? a - ss : ss > b ? ss - b : 0; best = Math.min(best, d); } return Math.max(0, 1 - best / 60); }
const WORLD = { caveK, worldUpdate, W, dashTex, glideTex, LH, inCaveS, zoneOf, CAVE0, CAVE1, terrainH, sIdx, roadY, crowdK, LAND, coastDist };
