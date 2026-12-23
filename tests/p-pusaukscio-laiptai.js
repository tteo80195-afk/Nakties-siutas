#!/usr/bin/env node
// P (Aruodas: pusaukščio laiptai, split-level): laiptai su it.rise / it.z0 – be angos perdangoje, aukštas nesikeičia, ėjimo aukštis = z0 + t·rise; skydelio laukai.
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
    await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180'));
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && N.App.v3.wd.get(0), null, { timeout: 90000 }); await pg.waitForTimeout(500);
    const r = await pg.evaluate(async () => {
      const A = N.App, p = A.p, it = p.items.find((x) => (N.ITEMS[x.cat] || {}).stairs && x.level === 0), out = {};
      const area1 = () => { const D = N.Core.derive(p); return Math.round((D.areas && (D.areas.levels ? D.areas.levels.find((l) => l.idx === 1) : null) || {}).net || 0); };
      out.holes0 = N.stairHoleParts(it).length; out.g0 = N.stairGeom(it, p).n;
      it.rise = 140; it.z0 = -140; A.commit(); await new Promise((r) => setTimeout(r, 900));
      out.holes1 = N.stairHoleParts(it).length; const g = N.stairGeom(it, p); out.n1 = g.n; out.H1 = g.H;
      const v = A.v3; if (v.walkData) v.walkData();
      const path = N.stairWorldPath(it); const a = path[0], z = path[path.length - 1];
      const f0 = v._floorAt(a[0], a[1], 0, -1.4), f1 = v._floorAt(z[0], z[1], 0, 0);
      out.fy = [+f0.y.toFixed(2), f0.level, +f1.y.toFixed(2), f1.level];
      A.select && A.select({ kind: 'item', id: it.id }); A.sel = { kind: 'item', id: it.id }; if (A.renderPanel) A.renderPanel(); await new Promise((r) => setTimeout(r, 300));
      out.ui = !!document.querySelector('[data-pz="rise"]');
      return out;
    });
    chk(r.holes0 > 0 && r.holes1 === 0, 'pusaukščio laiptams angos perdangoje nėra (įprastiems – yra)', JSON.stringify(r));
    chk(r.H1 === 140 && r.n1 >= 7 && r.n1 <= 11 && r.n1 < r.g0, 'pakopų skaičius pagal 140 cm aukštį (7–11, pagal ilgį)', JSON.stringify(r));
    chk(r.fy[1] === 0 && r.fy[3] === 0 && Math.abs(Math.min(r.fy[0], r.fy[2]) + 1.4) < 0.15 && Math.abs(Math.max(r.fy[0], r.fy[2])) < 0.15, 'ėjimas: nuo −1,40 m iki 0 m, aukštas nesikeičia', JSON.stringify(r.fy));
    chk(r.ui, 'laiptų skydelyje – „Pusaukščio laiptai“ laukai', JSON.stringify(r));
    chk(!errs.length, 'be pageerror', errs.join(' | '));
  } catch (e) { chk(false, 'vykdymas', e.stack); }
  await b.close(); srv.close();
  console.log(`PUSAUKSCIO-LAIPTAI: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
});
