// Play the built game locally: serves dist/ at http://localhost:8080 (needs internet for three.js from the CDN).
//   node tools/serve.js [port]
// A local server (not double-clicking index.html) is needed so custom racer models in dist/racers/ can load.
// URL extras: #debug (debug overlay), #demo (bot drives), ?builtin (ignore custom racer models).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const DIST = path.join(__dirname, '..', 'dist'), PORT = +(process.argv[2] || 8080);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4' };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.normalize(path.join(DIST, p));
  if (!f.startsWith(DIST)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(d);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Turbo Loop: http://localhost:${PORT}/  (Ctrl+C to stop; run "node tools/build.js" first after changes)`));
