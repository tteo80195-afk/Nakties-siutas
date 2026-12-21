/* Aplinka (L): lauko zona (trinkelės, terasa ...) negali dengti namo kambarių – Kritikas 1, KRITINĖ.
   Tikrinama: zona virš namo (addRoom ir tikras pelės tempimas „Zona“ įrankiu) atmetama su pranešimu ir vienu atšaukimu;
   zona šalia namo (prisišliejusi prie sienos) leidžiama; pakeista zona, kuri pasislenka ant namo, grąžinama; sena persidengianti zona
   nėra spąstai (nepadidinus galima keisti), o jos skydelyje rodomas įspėjimas. Be to – visi šablonai: jokia lauko zona nedengia kambarių.
   Paleidimas: node tests/aplinka-zona-namas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);

  // 0. Visi šablonai: lauko zonos nedengia kambarių (kitaip apsauga būtų prieštaringa su pačiais šablonais)
  const tpls = await pg.evaluate(async () => {
    const out = [];
    for (const t of N.TEMPLATES.map((x) => x.id)) {
      N.App.newFromTemplate(t); await new Promise((r) => setTimeout(r, 60));
      const c = N.Terrain.zoneConflicts(N.App.p);
      if (c.length) out.push(t + ': ' + c.map((z) => `${z.name} ${z.area} m²`).join(', '));
    }
    return out;
  });
  ok(tpls.length === 0, 'šablonų lauko zonos nedengia kambarių' + (tpls.length ? ' – ' + tpls.join(' | ') : ''));

  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(800);
  const H = await pg.evaluate(() => { const rs = N.App.p.rooms.filter((r) => !N.isOutdoor(r)), bb = N.G.bbox([].concat(...rs.map((r) => r.pts))); return { x0: bb.x0, y0: bb.y0, x1: bb.x1, y1: bb.y1, n: N.App.p.rooms.length, outN: N.App.p.rooms.filter(N.isOutdoor).length }; });
  const info = () => pg.evaluate(() => ({ n: N.App.p.rooms.length, out: N.App.p.rooms.filter(N.isOutdoor).length, redo: N.App.hist.r.length, toast: (document.getElementById('toast') || {}).textContent || '', on: document.getElementById('toast').classList.contains('on') }));

  // 1. zona virš namo (addRoom, 8,5 × 7,1 m, kaip Kritiko pavyzdyje) atmetama
  await pg.evaluate((H) => { N.App.zoneType = 'patio'; N.App.addRoom(N.G.rectPts(H.x0 + 100, H.y0 + 100, 850, 710), true); }, H);
  await pg.waitForTimeout(600);
  let s = await info();
  ok(s.n === H.n && s.out === H.outN, `zona virš namo neįrašyta (kambarių ${s.n}/${H.n})`);
  ok(s.on && /negali dengti namo/.test(s.toast), 'rodomas pranešimas „negali dengti namo“: ' + s.toast.slice(0, 70));
  ok(s.redo === 0, 'atmesta zona neliko „Pakartoti“ steke');

  // 2. zona šalia namo, prisišliejusi prie sienos – leidžiama
  await pg.evaluate((H) => N.App.addRoom(N.G.rectPts(H.x1, H.y0, 240, 300), true), H);
  await pg.waitForTimeout(600);
  s = await info();
  ok(s.out === H.outN + 1, `zona prie pat sienos (be persidengimo) leidžiama (lauko zonų ${s.out})`);
  const zid = await pg.evaluate(() => N.App.p.rooms.filter(N.isOutdoor).pop().id);

  // 3. leista zona pastumiama ant namo (viršūnių tempimas = pts keitimas + commit) – grąžinama
  const before = await pg.evaluate((id) => JSON.stringify(N.App.p.rooms.find((r) => r.id === id).pts), zid);
  await pg.evaluate(([id, H]) => { const r = N.App.p.rooms.find((q) => q.id === id); r.pts = r.pts.map((v) => [v[0] - 600, v[1] + 50]); N.App.changed(); }, [zid, H]);
  await pg.waitForTimeout(600);
  const after = await pg.evaluate((id) => JSON.stringify(N.App.p.rooms.find((r) => r.id === id).pts), zid);
  s = await info();
  ok(after === before, 'zonos pastūmimas ant namo atšauktas – taškai grįžo');
  ok(s.on && /negali dengti namo/.test(s.toast), 'pastūmimo pranešimas rodomas');

  // 4. tikras pelės tempimas „Zona“ įrankiu per namą
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(500);
  const hasZone = await pg.evaluate(() => !!document.querySelector('#dock [data-tool="zone"]'));
  if (hasZone) {
    await pg.click('#dock [data-tool="zone"]'); await pg.waitForTimeout(200);
    const scr = (w) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, w);
    await pg.evaluate(() => N.App.plan.fit && N.App.plan.fit()); await pg.waitForTimeout(200);
    const a = await scr([H.x0 + 150, H.y0 + 150]), c = await scr([H.x0 + 800, H.y0 + 700]);
    const outBefore = (await info()).out;
    await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, { steps: 6 }); await pg.mouse.move(c[0], c[1], { steps: 6 }); await pg.mouse.up();
    await pg.waitForTimeout(800);
    s = await info();
    ok(s.out === outBefore, `pele nubrėžta zona virš namo atmesta (lauko zonų ${s.out}/${outBefore})`);
  } else ok(false, 'įrankis „Zona“ nerastas');

  // 5. sena persidengianti zona: įspėjimas skydelyje, nesusijęs commit jos neatšaukia
  await pg.evaluate((H) => {
    const p = N.App.p;
    p.rooms.push({ id: 'legacy1', level: 0, type: 'patio', name: 'Sena zona', pts: N.G.rectPts(H.x0 + 100, H.y0 + 100, 500, 400) });
    N.App.hist.reset(p);
    N.App.select({ kind: 'room', id: 'legacy1' }); N.App.renderPanel();
  }, H);
  await pg.waitForTimeout(600);
  const warn = await pg.evaluate(() => /dengia namo kambarius/.test(document.getElementById('panel') ? document.getElementById('panel').textContent : document.body.textContent));
  ok(warn, 'senos persidengiančios zonos skydelyje – įspėjimas');
  await pg.evaluate(() => { N.App.p.name = 'Kitas pavadinimas'; N.App.commit(); });
  await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => N.App.p.rooms.some((r) => r.id === 'legacy1')), 'nesusijęs pakeitimas senos zonos neatšaukia');
  // sumažinimas leidžiamas, padidinimas – ne
  await pg.evaluate((H) => { const r = N.App.p.rooms.find((q) => q.id === 'legacy1'); r.pts = N.G.rectPts(H.x0 + 100, H.y0 + 100, 300, 300); N.App.changed(); }, H);
  await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => N.App.p.rooms.find((q) => q.id === 'legacy1').pts[2][0] - N.App.p.rooms.find((q) => q.id === 'legacy1').pts[0][0] === 300), 'senos zonos sumažinimas leidžiamas');
  await pg.evaluate((H) => { const r = N.App.p.rooms.find((q) => q.id === 'legacy1'); r.pts = N.G.rectPts(H.x0 + 100, H.y0 + 100, 700, 600); N.App.changed(); }, H);
  await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => N.App.p.rooms.find((q) => q.id === 'legacy1').pts[2][0] - N.App.p.rooms.find((q) => q.id === 'legacy1').pts[0][0] === 300), 'senos zonos padidinimas ant namo atmetamas');

  ok(errs.length === 0, 'be klaidų konsolėje' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  if (fails.length) { console.log('\nAPLINKA ZONA-NAMAS: KRITO ' + fails.length); process.exit(1); }
  console.log('\nAPLINKA ZONA-NAMAS: OK (visi šablonai švarūs, zona virš namo atmetama, prie sienos leidžiama, pastūmimas grąžinamas, pele, sena zona)');
});
