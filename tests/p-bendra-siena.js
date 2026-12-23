#!/usr/bin/env node
// P (Aruodas 10, dvibutis): vidinė bendra siena tarp butų – 25 cm, be angų, visuose aukštuose; nuimant – pertvara.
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
      const A = N.App; A.newFromTemplate('dviaukstis-180'); await new Promise((r) => setTimeout(r, 1500));
      const p = A.p, g = N.levelGeom(p, 0);
      const w = g.walls.filter((q) => !q.ext && q.kind !== 'fence' && g.openings.some((at) => at.wall === q)).sort((a, b) => N.G.dist(b.a, b.b) - N.G.dist(a.a, a.b))[0];
      const n0 = g.openings.filter((at) => at.wall === w).length, t0 = w.t;
      A.select({ kind: 'wall', wall: w }); await new Promise((r) => setTimeout(r, 300));
      const cb = document.querySelector('[data-pbs]'); const ui = !!cb;
      if (cb) { cb.checked = true; cb.dispatchEvent(new Event('change', { bubbles: true })); } else N.PartyInt.set(A, w, true);
      await new Promise((r) => setTimeout(r, 500));
      const g1 = N.levelGeom(p, 0), w1 = g1.walls.find((q) => N.G.proj(w.a, w.b, q.a).d < 5 && N.G.proj(w.a, w.b, q.b).d < 5 && !q.ext);
      const n1 = g1.openings.filter((at) => at.wall === w1).length;
      N.PartyInt.set(A, w1, false); await new Promise((r) => setTimeout(r, 300));
      const w2 = N.levelGeom(p, 0).walls.find((q) => N.G.proj(w.a, w.b, q.a).d < 5 && N.G.proj(w.a, w.b, q.b).d < 5 && !q.ext);
      return { ui, n0, n1, t0, t1: w1 && w1.t, t2: w2 && w2.t };
    });
    chk(r.ui, 'vidinės sienos skydelyje – „Bendra siena tarp butų“', JSON.stringify(r));
    chk(r.t1 === 25 && r.n0 > 0 && r.n1 === 0, 'siena 25 cm, angos pašalintos', JSON.stringify(r));
    chk(r.t2 === r.t0, 'nuėmus – vėl pertvara', JSON.stringify(r));
    chk(!errs.length, 'be pageerror', errs.join(' | '));
  } catch (e) { chk(false, 'vykdymas', e.stack); }
  await b.close(); srv.close();
  console.log(`BENDRA-SIENA: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
});
