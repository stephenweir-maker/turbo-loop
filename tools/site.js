// Build the public website copy for GitHub Pages: docs/ = the built game plus the home-screen icon, manifest and phone tags.
//   node tools/site.js        (runs tools/build.js first)
// The claude.ai artifact keeps using dist/index.html unchanged; only docs/ gets the extra tags.
// Home screen: iPhone Safari > Share > Add to Home Screen; Android Chrome > menu > Add to Home screen / Install app.
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), DIST = path.join(ROOT, 'dist'), DOCS = path.join(ROOT, 'docs'), SITE = path.join(__dirname, 'site');

const b = spawnSync(process.execPath, [path.join(__dirname, 'build.js')], { cwd: ROOT, encoding: 'utf8' });
process.stdout.write(b.stdout || ''); if (b.status !== 0) { process.stderr.write(b.stderr || ''); console.error('SITE: build failed'); process.exit(1); }

const COLOUR = '#3ec6ea';   // sea blue, matches the icon background
const HEAD = [
  '<link rel="manifest" href="manifest.webmanifest">',
  '<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">',
  '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">',
  `<meta name="theme-color" content="${COLOUR}">`,
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-title" content="Turbo Loop">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black">',
  '<meta name="description" content="Turbo Loop: an original kart racer with eight animal racers. Plays in the browser on phones and computers.">',
].join('\n');

let html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
if (!html.includes('</title>')) { console.error('SITE: no </title> in dist/index.html'); process.exit(1); }
html = html.replace('</title>', '</title>\n' + HEAD);

fs.rmSync(DOCS, { recursive: true, force: true });
fs.mkdirSync(path.join(DOCS, 'icons'), { recursive: true });
fs.writeFileSync(path.join(DOCS, 'index.html'), html);
fs.writeFileSync(path.join(DOCS, '.nojekyll'), '');
const manifest = {
  name: 'Turbo Loop', short_name: 'Turbo Loop',
  description: 'An original kart racer with eight animal racers.',
  id: './', start_url: './index.html?source=pwa', scope: './',
  display: 'fullscreen', display_override: ['fullscreen', 'standalone'], orientation: 'landscape',
  background_color: COLOUR, theme_color: COLOUR, prefer_related_applications: false,
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
fs.writeFileSync(path.join(DOCS, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');
for (const f of fs.readdirSync(path.join(SITE, 'icons'))) fs.copyFileSync(path.join(SITE, 'icons', f), path.join(DOCS, 'icons', f));
const rd = path.join(DIST, 'racers');
if (fs.existsSync(rd)) { fs.mkdirSync(path.join(DOCS, 'racers'), { recursive: true }); for (const f of fs.readdirSync(rd)) fs.copyFileSync(path.join(rd, f), path.join(DOCS, 'racers', f)); }
const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : files.push(path.relative(DOCS, p)); } })(DOCS);
console.log(`docs/ ready for GitHub Pages: ${files.length} files (${files.join(', ')})`);
