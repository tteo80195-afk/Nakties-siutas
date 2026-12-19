/* Produktų šeimos (core/families.js): „trūksta kainos“ rodoma tik tada, kai PriceBook kainos tikrai neranda (src 'missing').
   K įrašė kodus PF-PAX-DRAWER50/75/100, PF-PAX-SLIDE, PF-ENHET-DOORS, PF-ENHET-B40/B80, PF-VENTO-W30/50/60/80 į N.PRICES – tada jokia eilutė
   (pavadinime, parts[].missing) neturi sakyti, kad kainos nėra, o suma turi pakilti. Paleidimas: node tests/interjeras-seimos-kainos.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  const R = await pg.evaluate(() => {
    const C = N.Core, BAD = /trūksta|pagal užklausą|lape nėra|kainos nėra/;
    const CFG = [['ikea-pax', { L: 300, door: 'sliding', sections: ['drawers', 'drawers', 'rail', 'rail', 'rail', 'rail'], ceil: 260 }], ['ikea-enhet', { L: 300, wall: true, tall: true }], ['vietine-vento', { L: 300, wall: true, tall: true }]];
    const run = () => CFG.map(([id, c]) => { const r = C.resolve(id, c); return { id, price: r.price, badNames: r.lines.filter((l) => BAD.test(l.name)).map((l) => l.code), missing: r.lines.filter((l) => l.src === 'missing').map((l) => l.code), partsMissing: (r.parts || []).filter((x) => x.missing).map((x) => x.code) }; });
    // 2026-12-19: K jau įrašė šiuos kodus – „before“ būsenai laikinai pašaliname
    Object.keys(N.PRICES).filter((k) => /^PF-(PAX-(DRAWER|SLIDE)|ENHET-(DOORS|B40|B80)|VENTO-W)/.test(k)).forEach((k) => { delete N.PRICES[k]; }); N.PRICES_REV = (N.PRICES_REV || 0) + 1;
    const before = run();
    const codes = { 'PF-PAX-DRAWER50': 25, 'PF-PAX-DRAWER75': 30, 'PF-PAX-DRAWER100': 35, 'PF-PAX-SLIDE': 85, 'PF-ENHET-DOORS': 13, 'PF-ENHET-B40': 75, 'PF-ENHET-B80': 115, 'PF-VENTO-W30': 33, 'PF-VENTO-W50': 44, 'PF-VENTO-W60': 50, 'PF-VENTO-W80': 62 };
    Object.entries(codes).forEach(([k, m]) => (N.PRICES[k] = { m, d: 0, h: 0, u: 'vnt', name: k, src: 'kat', est: true }));
    N.PRICES_REV = (N.PRICES_REV || 0) + 1;
    return { before, after: run() };
  });
  const by = (a, id) => a.find((x) => x.id === id);
  ok(R.before.every((x) => x.badNames.length === x.missing.length) && by(R.before, 'ikea-pax').missing.includes('PF-PAX-SLIDE') && by(R.before, 'ikea-pax').missing.includes('PF-PAX-DRAWER100') && by(R.before, 'vietine-vento').missing.includes('PF-VENTO-W60'),
    `be kainų: „trūksta kainos“ tik eilutėms, kurių kainos tikrai nėra (${R.before.map((x) => x.id + ' ' + x.missing.join('+')).join('; ')})`);
  ok(R.after.every((x) => x.badNames.length === 0 && x.missing.length === 0 && x.partsMissing.length === 0), `su K kodais: nė vienos eilutės be kainos ir nėra „trūksta kainos / pagal užklausą“ (${R.after.map((x) => x.id + ' ' + x.badNames.join('+')).join('; ')})`);
  ok(R.after.every((x, i) => x.price >= R.before[i].price) && by(R.after, 'ikea-pax').price > by(R.before, 'ikea-pax').price + 100, `suma pakyla, kai kainos atsiranda (PAX ${by(R.before, 'ikea-pax').price} → ${by(R.after, 'ikea-pax').price} €)`);
  ok(errs.length === 0, 'konsolėje klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? `SEIMŲ KAINOS: KRITO ${fails.length}` : 'SEIMŲ KAINOS: OK');
  process.exit(fails.length ? 1 : 0);
});
