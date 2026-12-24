#!/usr/bin/env node
// P (Aruodas 06): 2 a. kambarys su 2,5 m konsole lieka ten, kur nubraižytas (tik įspėjimas), kiti kambariai nepasislenka.
// (ankstesni): braižant daugiakampį / sieną įvedama „ilgis<kampas“ (4,5<37) – taškas tiksliai tuo kampu.
// (ankstesni komentarai): storoje išorinėje sienoje (t 40) 90 cm durys praeinamos – durų centre _collide taško nestumia (buvo: sienos galai r 20 siaurino iki 50 cm < 2·28). Kitos eilutės – žr. žemiau.
// (seni komentarai): (1) pakeitus šiltinimą (exterior.insWall) išsaugotame ir automatiniame inžinerijos modelyje
// šildymas perskaičiuojamas – galia ir šildymo eilutės sąmatoje keičiasi; rankiniai inžinerijos pakeitimai lieka;
// (2) pašalinus inžinerijos tašką sąmata nepakyla (difuzoriai skaičiuojami tik iš taškų, ne iš ortakių atkarpų).
// Naudojimas: node tests/p-inzinerija-atnaujinimas.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } const ext = path.extname(p); s.writeHead(200, { 'Content-Type': { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' }[ext] || 'application/octet-stream' }); s.end(d); }); });
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  try {
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: true })); });
    await pg.reload(); await pg.waitForTimeout(1200);
    const r = await pg.evaluate(async () => {
      const A = N.App; A.newFromTemplate('jaukus-80'); await new Promise((r) => setTimeout(r, 1500));
      const p = A.p; p.rooms.length = 0; p.openings.length = 0; p.items.length = 0;
      p.rooms.push({ id: 'a', level: 0, type: 'living', name: 'Svetainė', pts: [[0, 0], [1000, 0], [1000, 800], [0, 800]] });
      if (!p.levels.some((l) => l.idx === 1)) p.levels.push({ idx: 1, height: 270, slab: 30 }); N.sortLevels(p); A.commit(); await new Promise((r) => setTimeout(r, 300));
      const R = (id, x0, y0, x1, y1) => ({ id, level: 1, type: 'bedroom', name: id, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
      p.rooms.push(R('b1', 0, 0, 500, 800)); A.commit(); await new Promise((r) => setTimeout(r, 200));
      p.rooms.push(R('k', 500, 0, 1000, 1050)); A.commit(); await new Promise((r) => setTimeout(r, 300)); // 2,5 m konsolė į pietus
      const k = p.rooms.find((x) => x.id === 'k'), b1 = p.rooms.find((x) => x.id === 'b1');
      const iss = N.Apsaugos.check(p).filter((i) => i.id === 'k').map((i) => i.code);
      return { k: k && k.pts, b1: b1 && b1.pts, iss };
    });
    chk(r.k && JSON.stringify(r.k) === JSON.stringify([[500, 0], [1000, 0], [1000, 1050], [500, 1050]]), '2,5 m konsolės kambarys liko vietoje', JSON.stringify(r));
    chk(r.b1 && JSON.stringify(r.b1) === JSON.stringify([[0, 0], [500, 0], [500, 800], [0, 800]]), 'kitas kambarys nepasislinko', JSON.stringify(r.b1));
    chk(!r.iss.includes('float'), 'koordinatorius 2026-12-24: 2,5 m konsolė – ne klaida „kabo ore“ (paaiškinimas tik kuriant)', JSON.stringify(r.iss));
    chk(!errs.length, 'be pageerror', errs.join(' | '));
  } catch (e) { chk(false, 'vykdymas', e.stack); }
  await b.close(); srv.close();
  console.log(`KONSOLE: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
});
