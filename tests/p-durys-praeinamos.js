#!/usr/bin/env node
// P (ĖJIMO radinys): storoje išorinėje sienoje (t 40) 90 cm durys praeinamos – durų centre _collide taško nestumia (buvo: sienos galai r 20 siaurino iki 50 cm < 2·28). Kitos eilutės – žr. žemiau.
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
    for (const tpl of ['dviaukstis-180', 'jaukus-80', 'su-garazu-120']) {
      await pg.evaluate((t) => N.App.newFromTemplate(t), tpl);
      await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && N.App.v3.wd.get(0), null, { timeout: 90000 });
      await pg.waitForTimeout(500);
      const r = await pg.evaluate(() => {
        const A = N.App, p = A.p, v = A.v3, g = N.levelGeom(p, 0), out = [];
        if (v.walkData) v.walkData();
        g.openings.filter((at) => at.o.kind === 'door' && at.wall && at.wall.ext && at.o.w >= 60 && !(N.DOOR_TYPES[at.o.type] || {}).secret && !/garage|gate|vart/i.test(at.o.type || '')).forEach((at) => {
          const w = at.wall, L = N.G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
          const q = v._collide(c[0], c[1], 0); out.push({ w: at.o.w, t: w.t, d: +Math.hypot(q[0] - c[0], q[1] - c[1]).toFixed(1) });
        });
        return out;
      });
      chk(r.length && r.every((x) => x.d <= 1), `${tpl}: išorinių durų centre figūra nestumiama (durys praeinamos)`, JSON.stringify(r));
    }
    // 90 cm durys 40 cm sienoje (ĖJIMO atvejis)
    await pg.evaluate(() => { const A = N.App, g = N.levelGeom(A.p, 0); const at = g.openings.find((x) => x.o.kind === 'door' && x.wall && x.wall.ext && !/garage|gate|vart/i.test(x.o.type || '')); at.o.w = 90; A.commit(); });
    await pg.waitForTimeout(1500);
    const r90 = await pg.evaluate(() => { const A = N.App, p = A.p, v = A.v3, g = N.levelGeom(p, 0); if (v.walkData) v.walkData();
      const at = g.openings.find((x) => x.o.kind === 'door' && x.wall && x.wall.ext && x.o.w === 90); if (!at) return null;
      const w = at.wall, L = N.G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
      const ds = [-60, -30, 0, 30, 60].map((k) => { const P = [c[0] + n[0] * k, c[1] + n[1] * k], q = v._collide(P[0], P[1], 0); return +Math.hypot(q[0] - P[0], q[1] - P[1]).toFixed(1); });
      return { t: w.t, ds }; });
    chk(r90 && r90.t >= 30 && r90.ds.every((d) => d <= 1), '90 cm durys storoje išorinėje sienoje praeinamos (kiaurai sienos storį)', JSON.stringify(r90));
    // ĖJIMAS: uždaryti garažo vartai nepraeinami; atidarius (v._openDoors) – praeinami
    await pg.evaluate(() => { N.GARAGE_GATE_BLOCK = true; N.App.newFromTemplate('su-garazu-120'); });
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && N.App.v3.wd.get(0), null, { timeout: 90000 }); await pg.waitForTimeout(500);
    const gg = await pg.evaluate(() => { const A = N.App, p = A.p, v = A.v3, g = N.levelGeom(p, 0); if (v.walkData) v.walkData();
      const at = g.openings.find((x) => x.o.kind === 'door' && (N.DOOR_TYPES[x.o.type] || {}).style === 'garage'); if (!at) return null;
      const w = at.wall, L = N.G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
      const q0 = v._collide(c[0], c[1], 0), closed = +Math.hypot(q0[0] - c[0], q0[1] - c[1]).toFixed(1);
      v._openDoors = v._openDoors || new Set(); v._openDoors.add(at.o.id); const q1 = v._collide(c[0], c[1], 0); v._openDoors.delete(at.o.id);
      return { closed, open: +Math.hypot(q1[0] - c[0], q1[1] - c[1]).toFixed(1) }; });
    chk(gg && gg.closed > 20 && gg.open <= 1, 'garažo vartai: uždaryti nepraeinami, atidaryti – praeinami', JSON.stringify(gg));
    chk(!errs.length, 'be pageerror', errs.join(' | '));
  } catch (e) { chk(false, 'vykdymas', e.stack); }
  await b.close(); srv.close();
  console.log(`DURYS-PRAEINAMOS: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
});
