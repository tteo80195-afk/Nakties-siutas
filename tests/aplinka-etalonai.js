/* Aplinka (L): 10 etaloninių namų – L dalis (sklypas ir reljefas): (A) šlaito namas, priekis 1 aukštas, galas 2 (44150TD tipas) – rūsio išėjimas į kiemą;
   (B) nuovaža į požeminį garažą (57273HA tipas) – 3D be žolės juostoje, lietaus nuotėkis į vartus; (C) žalias stogas / stogo terasa (Izolda tipas) – nuotėkis, lietaus talpa.
   Šablonai – pakaitalai, kol P etalonų projektai (tests/p-etalonai-10.js) neįkelti. Paleidimas: node tests/aplinka-etalonai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);

  // A) šlaito namas: užpakalyje 2 aukštai (rūsio išėjimas), priekyje 1
  await pg.evaluate(() => {
    const A = N.App, T = N.Terrain, o = {};
    A.newFromTemplate('su-rusiu');
    A.applySlope('slope', { dz: 300, dir: 0 }); A.commit();
    return 1;
  });
  // rūsio išėjimas – per sąsajos žymimąjį langelį (prideda duris ir langą į apatinio aukšto sieną žemoje pusėje)
  await pg.evaluate(() => { N.App.setStep('ext'); }); await pg.waitForTimeout(500);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Reljefas'); b && b.click(); }); await pg.waitForTimeout(400);
  const wo = await pg.evaluate(() => { const c = document.getElementById('f-swo'); if (!c) return false; c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); return true; });
  ok(wo, 'skydelyje yra „Rūsio išėjimas į kiemą“'); await pg.waitForTimeout(500);
  const A = await pg.evaluate(() => {
    const A = N.App, T = N.Terrain, o = {};
    A.v3.rebuild();
    const I = T.info(A.p), r = T.houseRect(A.p), cx = (r.x0 + r.x1) / 2;
    o.low = I.lowSide; o.zb = I.zb;
    o.gRear = T.ground(A.p, cx, r.y0 - 60); o.gFront = T.ground(A.p, cx, r.y1 + 60);
    o.expose = o.gFront - o.gRear; // kiek žemiau užpakalyje (cm)
    o.stairs = T.entranceStairs(A.p);
    o.doors = A.p.openings.filter((x) => x.auto === 'walkout').length;
    const e = T.earthworks(A.p); o.cut = e.cutAll; o.fill = e.fillAll;
    const q = N.estimate(A.p); o.zem = q.lines.filter((l) => l.id === 'APL-ZEM-01').reduce((t, l) => t + l.qty, 0);
    o.walls = T.wallSummary(A.p).L;
    o.skirt = (A.v3.groundDetail || {}).skirt;
    return o;
  });
  ok(A.low === 'N' && A.zb != null, `rūsio išėjimas žemoje pusėje (${A.low}), grindys ${A.zb}`);
  ok(A.expose > 150, `užpakalyje žemė ${Math.round(A.expose)} cm žemiau nei priekyje – apatinis aukštas atidengtas`);
  ok(!A.stairs || A.stairs.rise <= 15, 'priekyje (aukštoje pusėje) įėjimas be laiptų');
  ok(A.doors === 0, `rūsio išėjimas neprideda neprašytų angų (Aruodas 08, koordinatorius; ${A.doors})`); // buvo: automatiškai pridėtos durys / langai
  ok(A.cut > 5 && A.zem > 5, `žemės darbai skaičiuojami (iškasa ${A.cut.toFixed(0)} m³, sąmatoje ${A.zem.toFixed(0)} m³)`);
  ok(A.skirt > 0, `dalinio rūsio namas šlaite: pamato sienelė iki žemės ten, kur nėra rūsio (${A.skirt} atkarpų) – siena nekabo ore`);
  ok(A.walls > 3, `atraminės sienelės kritimui (${A.walls.toFixed(1)} m)`);

  // B) nuovaža į požeminį garažą: žolės kuokštų juostoje nėra, nuotėkis į vartus
  const B = await pg.evaluate(() => {
    const A = N.App, T = N.Terrain, o = {};
    A.newFromTemplate('su-rusiu');
    { A.p.site.x -= 1200; A.p.site.y -= 1200; A.p.site.w += 2400; A.p.site.d += 2400; } // didesnis sklypas – 18 m nuovažai
    { // P (kritika 31 L7): nuovaža tik prie namo ir sklype – statoma P įrankio keliu (placeAt + placeErr)
      const rs = A.p.rooms.filter((q) => !N.isOutdoor(q) && q.level === 0), bb = N.G.bbox([].concat(...rs.map((q) => q.pts))), cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
      for (const w of [[cx, bb.y1], [cx, bb.y0], [bb.x1, cy], [bb.x0, cy]]) {
        const pl = N.Nuovaza.placeAt(A.p, 0, w, -1), r = N.Nuovaza.make(A.p, { type: 'straight', fromLevel: -1, width: 350, x: pl.x, y: pl.y, dir: pl.dir });
        if (!N.Nuovaza.placeErr(A.p, r)) { A.p.ramps = [r]; break; }
      }
    }
    A.commit(); A.v3.rebuild();
    const ax = A.p.ramps[0].pts && A.p.ramps[0].pts.length ? A.p.ramps[0].pts : N.Nuovaza.path(A.p.ramps[0]);
    o.axis = ax.length;
    const m = A.v3.root.children.find((c) => c.userData && c.userData.part === 'tufts');
    let inside = 0, total = 0;
    if (m && m.count) {
      const e = m.instanceMatrix.array;
      for (let i = 0; i < m.count; i++) {
        const x = e[i * 16 + 12] * 100, y = e[i * 16 + 14] * 100; total++;
        const pr = N.G.proj(ax[0], ax[ax.length - 1], [x, y]);
        if (pr.d < 175 && pr.t >= 0 && pr.t <= 1) inside++;
      }
    }
    o.tufts = total; o.inside = inside;
    const W = N.Core.site.water(A.p, { cell: 100, objs: [] });
    const c = W.catchments.find((x) => x.kind === 'garageRamp'); o.ramp = c && { A: c.A, Q: c.Q };
    o.find = (W.findings || []).some((f) => f.code === 'garage-ramp');
    return o;
  });
  ok(B.tufts > 50 && B.inside === 0, `žolės kuokštų nuovažos juostoje nėra (kuokštų ${B.tufts}, juostoje ${B.inside})`);
  ok(B.ramp && B.ramp.A > 5 && B.ramp.Q > 0, `nuovaža – lietaus baseinas ${B.ramp && B.ramp.A} m², ${B.ramp && B.ramp.Q.toFixed ? B.ramp.Q.toFixed(1) : ''} l/s`);
  ok(B.find, 'išvada „latakas su grotelėmis apačioje“');

  // C) žalias stogas: mažesnis nuotėkis ir mažesnė lietaus talpa nei tokiam pat namui su įprastu stogu
  const C = await pg.evaluate(() => {
    const A = N.App, S = N.Core.site, o = {};
    A.newFromTemplate('zalias-130');
    o.green = S.rainHarvest(A.p);
    const W = S.water(A.p, { cell: 100, objs: [] }), rc = W.catchments.find((c) => c.kind === 'roof');
    o.C = rc.C; o.gs = rc.green; o.name = rc.name;
    A.p.roof.type = 'gable'; A.commit();
    o.plain = S.rainHarvest(A.p);
    return o;
  });
  ok(C.gs === 1 && Math.abs(C.C - 0.5) < 0.01 && C.name === 'Žalias stogas', `žalio stogo nuotėkio koeficientas ${C.C} (dalis ${C.gs})`);
  ok(C.green.yield > 0 && C.green.roofA > 50, `žalio stogo metinė išeiga ${C.green.yield} m³ iš ${C.green.roofA} m²`);
  ok(C.plain.yield > C.green.yield * 1.5, `įprastas stogas to paties ploto – daugiau vandens (${C.plain.yield} > ${C.green.yield} m³)`);
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
