// writes <prefix>_zones.json: the course section of every frame in <prefix>_views.json (for design/r46_sheet.py)
const R = require('./softrender2.js'), fs = require('fs'), pre = process.argv[2]; const v = JSON.parse(fs.readFileSync(pre + '_views.json'));
fs.writeFileSync(pre + '_zones.json', JSON.stringify(v.map(q => R.WORLD.zoneOf(q.s))));
