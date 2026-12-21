// X / Išorė (kritikas 31): garažas – prieš kiekvienus garažo vartus nuovaža iki žemės (nuolydis ≤ 12 %), matoma 3D, įtraukta į sąmatą; visiems šablonams su garažu.
// Garažo grindų nuleidimas iki žemės (kambario grindų aukštis, cokolio nutraukimas prie vartų) – P (docs/komanda/isore.md → P).
// Naudojimas: node tests/isore-garazas.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1100, height: 760 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && N.Isore, null, { timeout: 90000 });
  await pg.evaluate(() => N.Isore.load());
  const ids = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  let withGarage = 0;
  for (const t of ids) {
    const R = await pg.evaluate(async (t) => {
      N.App.newFromTemplate(t); await new Promise((r) => setTimeout(r, 900));
      const p = N.App.p, doors = p.openings.filter((o) => o.kind === 'door' && /garage/.test(o.type)).length;
      if (!doors) return { doors: 0 };
      // FABLE-B: garažo grindys pagal nutylėjimą žemės lygyje (N.Arch.GARAGE_DROP) – lygiame sklype nuovažos nėra; nuovaža tikrinama garažui namo grindų lygyje (r.floorOff = 0)
      const flat0 = N.Core.facade.garageRamps(p).length;
      p.rooms.forEach((r) => { if (r.type === 'garage' && r.level === 0) r.floorOff = 0; });
      p._rev++; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 1500));
      const rs = N.Core.facade.garageRamps(p); let meshes = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData.zone === 'ramp') meshes++; });
      const e = N.estimate(p), line = (e.lines || e.items || []).some((l) => /Nuovaža prie garažo/.test(l.name || ''));
      return { flat0, low: !!(N.Arch && N.Arch.GARAGE_DROP < 0), doors, n: rs.length, slope: Math.max(...rs.map((r) => r.drop / r.L)), meshes, line, drop: rs.map((r) => r.drop) };
    }, t);
    if (!R.doors) continue;
    withGarage++;
    if (R.low) chk(R.flat0 === 0, `${t}: garažo grindys žemės lygyje – nuovažos nereikia (${R.flat0})`);
    chk(R.n === R.doors && R.slope <= 0.125 && R.meshes > 0 && R.line, `${t}: ${R.doors} garažo vartų → ${R.n} nuovažos (aukštis ${R.drop.join('/')} cm, nuolydis ${(R.slope * 100).toFixed(1)} %), 3D ${R.meshes}, sąmatoje`);
  }
  chk(withGarage >= 5, `šablonų su garažu: ${withGarage}`);
  chk(!errs.length, 'be klaidų' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  console.log(`\n${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})();
