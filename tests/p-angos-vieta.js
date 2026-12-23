#!/usr/bin/env node
// P (Aruodas 09 veranda): platus langas trumpoje sienoje šalia durų sumažinamas iki laisvos vietos ir padedamas (buvo – „vietos nėra“, langas pašalinamas).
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
      const R = (id, type, name, pts) => p.rooms.push({ id, level: 0, type, name, pts });
      R('a', 'living', 'Seklyčia', [[0, 0], [450, 0], [450, 500], [0, 500]]); R('d', 'hall', 'Priemenė', [[0, 500], [300, 500], [300, 750], [0, 750]]);
      R('e', 'bedroom', 'Miegamasis', [[300, 500], [800, 500], [800, 750], [300, 750]]); R('b', 'kitchen', 'Virtuvė', [[450, 0], [800, 0], [800, 500], [450, 500]]);
      R('f', 'room', 'Veranda', [[100, 750], [500, 750], [500, 950], [100, 950]]);
      A.commit(); await new Promise((r) => setTimeout(r, 300));
      p.openings.push({ id: 'od', level: 0, kind: 'door', type: 'ext-classic', x: 300, y: 950, w: 90, h: 210, sill: 0 }); A.commit();
      A.winPreset = N.WIN_PRESETS.reduce((bi, pr, i, a) => (pr.w > a[bi].w ? i : bi), 0); A.winPicked = true;
      const ui = (c) => { const g0 = N.levelGeom(p, 0); let best = null; g0.walls.forEach((w) => { const pr = N.G.proj(w.a, w.b, c); if (pr.t >= 0 && pr.t <= 1 && (!best || pr.d < best.d)) best = { w, d: pr.d, q: pr.q }; }); A.addOpening('window', best.q, best.w); };
      ui([180, 950]); ui([420, 950]);
      const W = p.openings.filter((o) => o.kind === 'window');
      const g = N.levelGeom(p, 0), ov = g.openings.filter((x) => x.wall && x.o.y === 950).map((x) => [x.along - x.o.w / 2, x.along + x.o.w / 2]).sort((a, b) => a[0] - b[0]);
      let overlap = false; for (let i = 1; i < ov.length; i++) if (ov[i][0] < ov[i - 1][1] - 1) overlap = true;
      return { n: W.length, ws: W.map((o) => [o.x, o.w]), overlap };
    });
    chk(r.n === 2 && !r.overlap, 'du platūs langai šalia durų verandos sienoje padėti, neužlipa vienas ant kito', JSON.stringify(r));
    chk(!errs.length, 'be pageerror', errs.join(' | '));
  } catch (e) { chk(false, 'vykdymas', e.stack); }
  await b.close(); srv.close();
  console.log(`ANGOS-VIETA: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
});
