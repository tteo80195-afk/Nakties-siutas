/* Aplinka (L): kiemas kaip tikro sklypo – nuogrinda, pašto dėžutė su domofonu, konteinerių aikštelė, vartų įranga, lietaus nuvedimas, sieniniai šviestuvai, vejos kraštai:
   3D (view.detail2) ir sąmata (N.Core.site detailLines → derive.lines, shopping) – tos pačios geometrijos; išjungimas p.site.details.*; FPS biudžetas (piešimo kvietimai ≤ +12).
   Paleidimas: node tests/aplinka-kiemo-realumas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' }[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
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
  const R = await pg.evaluate(async () => {
    const A = N.App, S = N.Core.site, out = {}; const w = (ms) => new Promise((r) => setTimeout(r, ms));
    A.newFromTemplate('seimos-100'); await w(700); const p = A.p, v = A.v3; v.setQuality('high');
    S.yardApply(p, { street: 'S', fence: { family: 'fence-panel', h: 1.8 }, gate: { at: 5, w: 4.5 }, wicket: { at: 1.5, w: 1 }, parking: { at: 7.8, setback: 0.4, w: 5, d: 6, spots: 2 }, paths: [{ from: 'gate', to: 'door', w: 1.2 }] });
    // baseinas, kad būtų techninė dėžė
    N.SkDaiktai.add(A, 'sk-baseinas', 0); await w(300);
    v.rebuild(p); await w(1500);
    out.d2 = Object.assign({}, v.detail2); out.d1 = Object.assign({}, v.detail || {}); out.stats = v.detailStats; out.cs = S.detStats(p, S.detCfg(p));
    const calls = () => { const R = v.renderer; R.render(v.scene, v.cam); R.info.reset && R.info.reset(); R.render(v.scene, v.cam); return R.info.render.calls; };
    const lines = () => { N.Core.derive.invalidate(p); return S.derive(p).lines; };
    const L = lines(), by = {}; out.priceBefore3D = null; L.forEach((l) => { by[l.code] = (by[l.code] || 0) + l.qty; }); out.by = by;
    out.shop = S.shopping(p).rows.filter((x) => /^DET-/.test(x.code)).length; out.shopCats = [...new Set(S.shopping(p).rows.filter((x) => /^DET-/.test(x.code)).map((x) => x.cat))];
    // piešimo kvietimai: su detalėmis / be
    v.setMode('orbit'); const c = S.frontDetails(p).pillar.at; v.orbit.target.set(c[0] / 100, 0.8, c[1] / 100); v.orbit.radius = 12; v.orbit.phi = 1.0; v.orbit.theta = 0.3; v._applyOrbit && v._applyOrbit(); await w(300);
    out.callsOn = calls(); v.orbit.target.set(S.frontDetails(p).bins.at[0] / 100, 0.8, S.frontDetails(p).bins.at[1] / 100); v.orbit.radius = 22; v.orbit.phi = 1.0; v.orbit.theta = 0.25; v._applyOrbit && v._applyOrbit(); await w(300); out.callsOn2 = calls();
    p.site.details = { blind: false, mailbox: false, bins: 0, gateHW: false, rainGround: false, wallLamps: false, poolTech: false, edging: false }; v.rebuild(p); await w(1200);
    out.callsOff2 = calls(); v.orbit.target.set(c[0] / 100, 0.8, c[1] / 100); v.orbit.radius = 12; v.orbit.phi = 1.0; v.orbit.theta = 0.3; v._applyOrbit && v._applyOrbit(); await w(300); out.callsOff = calls(); out.d2off = Object.assign({}, v.detail2); const L2 = lines(); out.byOff = {}; L2.forEach((l) => { out.byOff[l.code] = (out.byOff[l.code] || 0) + l.qty; });
    delete p.site.details; v.rebuild(p); await w(800);
    // tvoros pamatėlis
    p.site.fencePlinth = true; v.rebuild(p); await w(1000); out.plinth = v.detail2.plinth; { const L3 = lines(); out.tvr2 = L3.filter((l) => l.code === 'TVR-02').length; out.pam = L3.filter((l) => l.code === 'DET-PAM-01').length; }
    delete p.site.fencePlinth;
    // skydelis: realus paspaudimas
    A.setTool('select'); A.select(null); A.setStep('site'); A.extTab = 'site'; A.renderPanel(); await w(500);
    const root = document.querySelector('.det-nums'); out.panel = !!root;
    if (root) { const g = (id) => root.querySelector('#dt-' + id); g('blind').value = 'gravel'; g('bins').value = '2'; g('edging').checked = false; root.querySelector('[data-detapply]').click(); await w(1200);
      out.det = p.site.details; const L4 = lines(), by4 = {}; L4.forEach((l) => { by4[l.code] = (by4[l.code] || 0) + l.qty; }); out.by4 = by4; out.blind4 = v.detail2.blind; }
    return out;
  });
  console.log(JSON.stringify({ d2: R.d2, stats: R.stats, callsOn: R.callsOn, callsOff: R.callsOff }).slice(0, 600));
  const d = R.d2 || {}, by = R.by || {};
  ok(d.blind > 20, 'nuogrinda nupiešta ruožais: ' + d.blind);
  ok(d.pillar === 1 && d.bins === 3 && d.gateHW === 1, 'pašto stulpelis, 3 konteineriai, vartų įranga nupiešti');
  ok(d.wicket === 1, 'varteliai nupiešti (rėmas, varčia, spyna)');
  ok(d.gullies >= 1 && d.wallLamps >= 1, `lietaus gaudyklės ${d.gullies}, sieniniai šviestuvai ${d.wallLamps}`);
  ok((by['DET-NUO-B'] || 0) > 5, 'sąmata: nuogrinda ' + (by['DET-NUO-B'] || 0) + ' m²');
  ok(by['DET-PD-01'] === 1 && by['DET-STU-01'] === 1 && by['DET-DOM-01'] === 1, 'sąmata: pašto dėžutė, stulpelis, domofonas po 1');
  ok(by['DET-KON-01'] === 3 && by['DET-KON-02'] === 1 && (by['DET-AIK-01'] || 0) > 1, 'sąmata: 3 konteineriai, aptvaras, aikštelės danga');
  ok(by['DET-FOT-01'] === 1 && (by['DET-KAB-01'] || 0) > 5, 'sąmata: vartų fotoelementai ir kabelis');
  ok((by['DET-LIE-01'] || 0) >= 1 && (by['DET-LIE-02'] || 0) > 0 && (by['DET-LIE-03'] || 0) >= 1, 'sąmata: lietaus nuvedimas (gaudyklės, vamzdis, šulinys)');
  const near = (a, b, k) => Math.abs(a - b) <= Math.max(2, k * Math.max(a, b));
  ok((by['LAP-02'] || 0) >= 1 && R.stats && near(by['LAP-01'] || 0, R.stats.lamps, 0.35), 'sąmata: sieniniai šviestuvai; takų šviestuvai ' + (by['LAP-01'] || 0) + ' ≈ 3D ' + (R.stats && R.stats.lamps) + ' (±35 %)');
  ok(R.shop >= 8, 'pirkinių sąraše – DET eilutės: ' + R.shop + ' (' + (R.shopCats || []).join(', ') + ')');
  ok(R.stats && R.stats.pots >= 2 && by['DET-VAZ-01'] === R.stats.pots, 'sąmata: vazonai su augalais = 3D (' + (R.stats && R.stats.pots) + ')');
  ok(by['DET-BAS-01'] === 1, 'sąmata: baseino techninė dėžė');
  ok(R.stats && R.cs && near(R.cs.kerbs, R.stats.kerbs, 0.5) && (by['DNG-05'] || 0) >= R.cs.kerbs - 0.1, 'sąmata: bortai (core ' + (R.cs && R.cs.kerbs) + ' m) ≈ nupiešti ' + (R.stats && R.stats.kerbs) + ' m (±50 %)');
  ok(!Object.keys(R.byOff).some((k) => /^DET-(NUO|PD|STU|DOM|KON|FOT|LIE)/.test(k)) && !R.d2off.blind && !R.d2off.pillar, 'išjungus p.site.details – nei 3D, nei sąmatos nėra');
  ok(R.callsOn2 - R.callsOff2 <= 14, `piešimo kvietimai (bendras vaizdas): +${R.callsOn2 - R.callsOff2} (${R.callsOff2} → ${R.callsOn2}) ≤ 14`);
  ok(R.callsOn - R.callsOff <= 14, `piešimo kvietimai: +${R.callsOn - R.callsOff} (${R.callsOff} → ${R.callsOn}) ≤ 14`);
  ok(R.plinth > 10 && R.tvr2 === 1 && R.pam === 1, 'tvoros pamatėlis: 3D ruožų ' + R.plinth + ', sąmata TVR-02 ir stulpų pamatai (' + R.tvr2 + ', ' + R.pam + ')');
  ok(R.panel && R.det && R.det.blind && R.det.blind.type === 'gravel' && R.det.bins === 2 && (R.by4['DNG-04'] || 0) > 5 && R.by4['DET-KON-01'] === 2 && !R.by4['DET-NUO-B'], 'skydelis „Sklypo kiemo detalės“: žvyro nuogrinda, 2 konteineriai → 3D ir sąmata pasikeitė');
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
