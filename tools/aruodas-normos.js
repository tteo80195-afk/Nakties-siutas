#!/usr/bin/env node
/* ARUODO KOPIJUOTOJAS (K26, kritika-2320): raudonos normų klaidos nukopijuotuose namuose.
   Atidaro kiekvieną docs/aruodas/projektai/<id>.json programoje ir surašo D.norms sąrašo įrašus su severity „klaida“ į docs/aruodas/normos.json.
   Tikslas – 0 raudonų klaidų tiksliai nukopijuotame name. node tools/aruodas-normos.js [id pradžia…] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), APP = path.join(ROOT, 'app'), DIR = path.join(ROOT, 'docs', 'aruodas'), PD = path.join(DIR, 'projektai');
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith(path.sep)) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
(async () => {
  const want = process.argv.slice(2), files = fs.readdirSync(PD).filter((f) => f.endsWith('.json') && (!want.length || want.some((w) => f.startsWith(w)))).sort();
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const prev = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIR, 'normos.json'), 'utf8')).namai || {}; } catch (e) { return {}; } })(), out = want.length ? prev : {};
  for (const f of files) {
    const id = f.replace(/\.json$/, ''), pj = JSON.parse(fs.readFileSync(path.join(PD, f), 'utf8'));
    try {
      const r = await pg.evaluate((q) => { N.App.setProject(q.project || q, true); if (N.App.showStart) N.App.showStart(false); const D = N.Core.derive(N.App.p), L = (D.norms && D.norms.list) || []; const rn = (id) => { const r = N.App.p.rooms.find((x) => x.id === id); return r ? (r.name || (N.ROOM_TYPES[r.type] || {}).name || r.type) : ''; };
        return { klaidos: L.filter((n) => n.severity === 'klaida').map((n) => ({ kodas: n.code, kas: n.title, aukstas: n.level, patalpa: n.roomId ? rn(n.roomId) : undefined })), ispejimu: L.filter((n) => n.severity !== 'klaida').length }; }, pj);
      out[id] = r; console.log(id.slice(0, 2) + ': raudonų ' + r.klaidos.length + (r.klaidos.length ? ' – ' + r.klaidos.map((k) => k.kodas + (k.patalpa ? ' ' + k.patalpa : '')).join('; ').slice(0, 200) : ''));
    } catch (e) { out[id] = { klaida: e.message.slice(0, 120) }; console.log(id.slice(0, 2) + ': NEPAVYKO ' + e.message.slice(0, 100)); }
  }
  fs.writeFileSync(path.join(DIR, 'normos.json'), JSON.stringify({ sugeneruota: new Date().toISOString().slice(0, 16) + 'Z', namai: out }, null, 1) + '\n');
  const T = Object.values(out).reduce((t, o) => [t[0] + ((o.klaidos || []).length ? 1 : 0), t[1] + (o.klaidos || []).length], [0, 0]);
  console.log(`namų su raudonomis klaidomis ${T[0]} iš ${Object.keys(out).length}; klaidų iš viso ${T[1]}`);
  await b.close(); srv.close();
})().catch((e) => { console.log('lūžo ' + e.stack); process.exit(1); });
