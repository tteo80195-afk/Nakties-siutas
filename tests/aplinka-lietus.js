/* Aplinka (L): lietaus vanduo nuo stogo → talpa: išeiga, rekomenduojama talpa, lietvamzdžių nuvedimas (rainHarvest / rainConnect), sąmata, 2D, 3D.
   Paleidimas: node tests/aplinka-lietus.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(700);

  const R = await pg.evaluate(() => {
    const A = N.App, p = A.p, S = N.Core.site, out = {};
    A.applySlope('slope', { dz: 200, dir: 180 }); A.commit();
    const H0 = S.rainHarvest(p);
    out.h0 = { roofA: H0.roofA, y: H0.yield, need: H0.need, kits: H0.kits, tank: H0.tank, conn: H0.connected, dps: H0.downpipes, from: H0.downFrom };
    const hb = N.Terrain.houseRect(p), foot = N.levelPolys(p, 0).reduce((t, q) => t + N.G.absArea(q) / 1e4, 0);
    out.foot = foot;
    const r1 = S.rainConnect(p); A.commit();
    const H1 = S.rainHarvest(p);
    out.r1 = r1; out.h1 = { tank: H1.tank, conn: H1.connected, drains: H1.drains, total: H1.total, pipes: H1.pipes.length };
    const T = N.Terrain;
    out.zTank = T.ground(p, H1.tank.x, H1.tank.y); out.zHouse = T.ground(p, (hb.x0 + hb.x1) / 2, (hb.y0 + hb.y1) / 2);
    out.tanksN = p.items.filter((i) => i.cat === 'rain-tank').length;
    const r2 = S.rainConnect(p); A.commit();
    out.again = { drains: S.rainHarvest(p).drains, tanks: p.items.filter((i) => i.cat === 'rain-tank').length };
    const D = S.derive(p, { built: true });
    out.lines = {}; D.objs.filter((o) => o.kind === 'raindrain').forEach((o) => o.lines.forEach((l) => { out.lines[l.code] = (out.lines[l.code] || 0) + l.qty; }));
    out.svg = N.Site2D.svg(p, 1).includes('stroke="#1e88e5"');
    A.v3.rebuild();
    out.parts3d = (() => { let n = 0; A.v3.root.traverse((m) => { if (m.userData && m.userData.followsGround && m.geometry && m.material && m.material.color && m.material.color.getHex() === 0x2f7fc1) n++; }); return n; })();
    return out;
  });
  ok(R.h0.roofA > 20 && Math.abs(R.h0.roofA - R.foot) < R.foot * 0.25, `stogo plotas ${R.h0.roofA} m² (namo kontūras ${R.foot.toFixed(1)} m²)`);
  ok(R.h0.y > 10 && R.h0.need >= 1 && R.h0.kits >= 1 && R.h0.tank === null && !R.h0.conn, `išeiga ~${R.h0.y} m³/m., rekomenduojama ${R.h0.need} m³ (${R.h0.kits} kompl.), talpos dar nėra`);
  ok(Math.abs(R.h0.y - R.h0.roofA * 0.65 * 0.81) < 0.2, 'išeiga = A × 650 mm × 0,9 × 0,9');
  ok(R.r1.ok && R.h1.tank && R.h1.conn && R.h1.drains === R.h0.dps && R.h1.drains >= 2, `lietvamzdžiai (${R.h0.dps}, ${R.h0.from}) nuvesti į talpą: vamzdžių ${R.h1.total} m`);
  ok(R.h1.total < 12 * R.h1.drains, `vamzdžių ilgiai protingi (${R.h1.total} m, ${R.h1.drains} lietvamzdžiai)`);
  ok(R.zTank < R.zHouse, `talpa pastatyta žemiausioje pusėje (${Math.round(R.zTank)} < ${Math.round(R.zHouse)} cm)`);
  ok(R.again.drains === R.h1.drains && R.again.tanks === R.tanksN && R.tanksN === 1, 'pakartotinas nuvedimas nedubliuoja talpų ir vamzdžių');
  ok(R.lines['INZ-63'] > 3 && R.lines['APL-ZEM-01'] > 0, `sąmata: vamzdis INZ-63 ${R.lines['INZ-63']} m, tranšėja APL-ZEM-01 ${R.lines['APL-ZEM-01']} m³`);
  ok(R.svg, 'plane nuvedimas nubraižytas (mėlyna punktyrinė linija)');
  ok(R.parts3d >= 1, '3D: nuvedimo žymė ant žemės');

  // UI: Aplinka → sodo skydelis turi bloką ir mygtuką „Pašalinti nuvedimą“
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(700);
  const ui = await pg.evaluate(() => ({ txt: /Lietaus vanduo nuo stogo/.test(document.body.textContent), rm: !!document.querySelector('[data-rainconn="0"]') }));
  ok(ui.txt, 'skydelyje yra blokas „Lietaus vanduo nuo stogo“');
  if (ui.rm) {
    await pg.click('[data-rainconn="0"]'); await pg.waitForTimeout(600);
    ok(await pg.evaluate(() => N.Core.site.rainHarvest(N.App.p).drains === 0 && !!document.querySelector('[data-rainconn="1"]')), 'pašalinus nuvedimą mygtukas grįžta į „Nuvesti“');
    await pg.click('[data-rainconn="1"]'); await pg.waitForTimeout(600);
    ok(await pg.evaluate(() => N.Core.site.rainHarvest(N.App.p).connected), 'mygtukas „Nuvesti“ sujungia iš naujo');
    await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(400);
    ok(await pg.evaluate(() => N.Core.site.rainHarvest(N.App.p).drains === 0), 'atšaukimas – vienas žingsnis');
  } else ok(false, 'mygtukas „Pašalinti nuvedimą“ nerastas');
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
