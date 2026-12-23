#!/usr/bin/env node
// P (Aruodas: sienos bet kokiu kampu): braižant daugiakampį / sieną įvedama „ilgis<kampas“ (4,5<37) – taškas tiksliai tuo kampu.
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
    await pg.evaluate(() => N.App.newFromTemplate('jaukus-80'));
    await pg.waitForFunction(() => N.App.p && N.App.p.rooms.length > 2, null, { timeout: 60000 });
    const r = await pg.evaluate(() => {
      const P = N.App.plan, out = {};
      const key = (k) => P.typeKey({ key: k, ctrlKey: false, metaKey: false, altKey: false });
      P.tool = 'poly'; P.draft = { pts: [[1000, 1000]] }; P.cursor = [1500, 1000]; P.typed = '';
      ['4', ',', '5', '<', '3', '7'].forEach(key);
      out.typed = P.typed; out.q = P.typedPoint();
      P.typed = ''; ['3', '/', '-', '1', '2', '0'].forEach(key); out.q2 = P.typedPoint();
      P.typed = ''; ['2'].forEach(key); out.q3 = P.typedPoint(); // be kampo – kryptis pagal žymeklį (į dešinę)
      P.draft = null; P.typed = '';
      return out;
    });
    const exp = [Math.round(1000 + Math.cos(37 * Math.PI / 180) * 450), Math.round(1000 - Math.sin(37 * Math.PI / 180) * 450)];
    chk(r.typed === '4,5<37' && r.q && Math.abs(r.q[0] - exp[0]) <= 1 && Math.abs(r.q[1] - exp[1]) <= 1, '„4,5<37“ – 4,5 m 37° kampu', JSON.stringify({ r, exp }));
    const e2 = [Math.round(1000 + Math.cos(-120 * Math.PI / 180) * 300), Math.round(1000 - Math.sin(-120 * Math.PI / 180) * 300)];
    chk(r.q2 && Math.abs(r.q2[0] - e2[0]) <= 1 && Math.abs(r.q2[1] - e2[1]) <= 1, '„3/-120“ – neigiamas kampas, „/“ kaip „<“', JSON.stringify(r.q2));
    chk(r.q3 && r.q3[0] === 1200 && r.q3[1] === 1000, 'be kampo – kaip anksčiau (pagal žymeklį)', JSON.stringify(r.q3));
    chk(!errs.length, 'be pageerror', errs.join(' | '));
  } catch (e) { chk(false, 'vykdymas', e.stack); }
  await b.close(); srv.close();
  console.log(`PLANAS-KAMPAI: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
});
