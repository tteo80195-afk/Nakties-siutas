/* TIKSLUMAS: stogų kiekių regresijos testai su rankiniais (iš anksto žinomais) atsakymais – T61, T62, T63, T64, T72.
   Kontroliniai projektai kuriami per N.newProject / N.normalize / N.App.setProject; kiekiai – N.RoofGeo.quantities / structure, N.estimate.
   Geometrijos apibrėžimas (roofgeo.js): patalpų taškai – sienų ašys; šlaitinio stogo kraštas plane = išorinis sienos kraštas
   (ašis + ext/2) + karnizas visose išorinėse kraštinėse (ir frontonų); plokščio stogo plotas – pagal sienų ašis (rects, kaip iki šiol).
   Paleidimas: node tests/tikslumas-stogai.js   → „TIKSLUMAS-STOGAI: OK“ arba klaidų sąrašas (exit 1). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
});

const DEG = Math.PI / 180;
const sq = (v) => v * v;
/* ---------- Rankiniai atsakymai (Node, be programos kodo) ---------- */
// T72: 10,01 × 10,01 m pagal ašis, sienos 40 cm, karnizas 50 cm → plane (10,01 + 0,40 + 2·0,50)² = 11,41² = 130,1881 m²;
// visi šlaitai vieno nuolydžio α → šlaitų plotas = plotas plane / cos α (kiekvieno šlaito projekcija = plotas · cos α).
const T72_PLAN = sq(10.01 + 0.40 + 2 * 0.50);
const T72 = [['gable', 35], ['gable', 22], ['gable', 45], ['hip', 30], ['hip', 22], ['shed', 12], ['shed', 22]].map(([type, pitch]) => ({ type, pitch, plan: T72_PLAN, area: T72_PLAN / Math.cos(pitch * DEG) }));

const checks = [];
const near = (id, label, got, exp, tol = 0.005) => checks.push({ id, label, got, exp, ok: got != null && isFinite(got) && Math.abs(got - exp) <= tol });
const truthy = (id, label, cond, info) => checks.push({ id, label, got: info, exp: true, ok: !!cond });

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo, null, { timeout: 60000 });
  await pg.evaluate(() => {
    // kontrolinis projektas: patalpos (ašių daugiakampiai) 0 aukšte, stogo nustatymai
    window.__mk = (polys, roof, extra) => {
      const p = N.newProject('Kontrolinis');
      p.rooms = polys.map((pts, i) => ({ id: 'k' + i, level: 0, type: 'living', name: 'Patalpa ' + (i + 1), pts }));
      Object.assign(p.roof, roof);
      Object.assign(p, extra || {});
      N.App.setProject(N.normalize(p), true);
      return N.App.p;
    };
    window.__sq = (a) => [[0, 0], [a, 0], [a, a], [0, a]];
  });

  /* T72: analitinis šlaitų plotas */
  const r72 = await pg.evaluate((cases) => cases.map((c) => {
    const p = __mk([__sq(1001)], { type: c.type, pitch: c.pitch, overhang: 50, cover: 'roof-seam-graphite' });
    const q = N.RoofGeo.quantities(p).main;
    return { plan: q.plan, area: q.area, ext: p.settings.extWall };
  }), T72);
  T72.forEach((c, i) => {
    near('T72', `${c.type} ${c.pitch}°, 10,01×10,01 m, karnizas 50 cm: plotas plane, m²`, r72[i].plan, c.plan, 0.001);
    near('T72', `${c.type} ${c.pitch}°: šlaitų plotas, m²`, r72[i].area, c.area, 0.001);
  });
  // T72: L forma 12×6 + 6×6 m (ašys), 30°, karnizas 50 cm: du stačiakampiai to paties stogo – persidengimas skaičiuojamas vieną kartą.
  // Rankinis: kontūras, praplėstas 0,20 + 0,50 = 0,70 m: 13,40×7,40 + 7,40×6,00 = 99,16 + 44,40 = 143,56 m²; šlaitai 143,56 / cos 30°.
  const L_PLAN = 13.4 * 7.4 + 7.4 * 6.0;
  for (const type of ['gable', 'hip']) {
    const rL = await pg.evaluate((type) => { const p = __mk([[[0, 0], [1200, 0], [1200, 600], [0, 600]], [[0, 600], [600, 600], [600, 1200], [0, 1200]]], { type, pitch: 30, overhang: 50, cover: 'roof-seam-graphite' }); const q = N.RoofGeo.quantities(p).main; return { plan: q.plan, area: q.area }; }, type);
    near('T72', `L forma ${type} 30°: plotas plane, m² (buvo 146,53 / 152,62 – persidengimas dukart)`, rL.plan, L_PLAN, 0.001);
    near('T72', `L forma ${type} 30°: šlaitų plotas, m²`, rL.area, L_PLAN / Math.cos(30 * DEG), 0.001);
  }
  // T72: plokščias stogas – plotas pagal sienų ašis (Σ stačiakampių, rastro nebuvo ir nėra)
  const r72f = await pg.evaluate(() => { const p = __mk([[[0, 0], [1001, 0], [1001, 1001], [0, 1001]]], { type: 'flat', pitch: 2, overhang: 0, cover: 'roof-pvc-grey' }); return N.RoofGeo.quantities(p).main.plan; });
  near('T72', 'plokščias 10,01×10,01 m: plotas pagal sienų ašis, m² (10,01²)', r72f, sq(10.01), 0.0001);

  // T72: visuose šablonuose pagrindinio šlaitinio stogo plotas plane = jo karnizų stačiakampių (rr) sąjungos plotas (nei skylių, nei dvigubų persidengimų)
  const r72t = await pg.evaluate(() => {
    const out = [];
    for (const t of N.TEMPLATES) {
      N.App.newFromTemplate(t.id);
      const p = N.App.p, m = N.RoofGeo.model(p);
      if (!m.main || !m.main.pitched) continue;
      const R = m.main.rects.map((r) => r.rr);
      const xs = [...new Set(R.flatMap((r) => [r[0], r[2]]))].sort((a, b) => a - b), ys = [...new Set(R.flatMap((r) => [r[1], r[3]]))].sort((a, b) => a - b);
      let U = 0;
      for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const c = [(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2]; if (R.some((r) => c[0] > r[0] && c[0] < r[2] && c[1] > r[1] && c[1] < r[3])) U += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]); }
      out.push({ id: t.id, plan: N.RoofGeo.quantities(p).main.plan, U: U / 1e4 });
    }
    return out;
  });
  r72t.forEach((r) => near('T72', `šablonas ${r.id}: stogo plotas plane = karnizų stačiakampių sąjunga, m²`, r.plan, r.U, 0.01));

  /* ---------- Ataskaita ---------- */
  let bad = 0;
  for (const c of checks) {
    const g = typeof c.got === 'number' ? Math.round(c.got * 1000) / 1000 : JSON.stringify(c.got);
    const e = typeof c.exp === 'number' ? Math.round(c.exp * 1000) / 1000 : JSON.stringify(c.exp);
    if (!c.ok) bad++;
    console.log(`${c.ok ? 'OK  ' : 'FAIL'} ${c.id} ${c.label}: ${g}${typeof c.exp === 'number' ? ' (rankinis ' + e + ')' : ''}`);
  }
  errs.forEach((e) => console.log('FAIL ' + e));
  bad += errs.length;
  console.log(bad ? `TIKSLUMAS-STOGAI: ${bad} KLAIDOS iš ${checks.length}` : `TIKSLUMAS-STOGAI: OK (${checks.length} patikrų)`);
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
});
