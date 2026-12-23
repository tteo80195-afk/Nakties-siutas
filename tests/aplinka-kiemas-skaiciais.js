/* Aplinka (L): kiemas pagal matmenis („Aruodo kopija“) – tvora, vartai, vartelės, automobilių aikštelė ir takai įvedami skaičiais (m) nuo kairio sklypo kampo
   žiūrint iš gatvės: N.Core.site.yardApply + skydelis (siteui.js) + 3D vartai (i-env.js, p.site.gateW) + sąmata. Paleidimas: node tests/aplinka-kiemas-skaiciais.js */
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
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForTimeout(600);
  const R = await pg.evaluate(async () => {
    const A = N.App, p = A.p, S = N.Core.site, out = {};
    const spec = { street: 'S', fence: { family: 'fence-panel', h: 1.8, step: 2.5 }, gate: { at: 5, w: 4.5 }, wicket: { at: 1.5, w: 1 }, parking: { at: 7, setback: 0.5, w: 5, d: 6, spots: 2 }, paths: [{ name: 'Takas nuo vartų', from: 'gate', to: 'door', w: 1.2 }, { name: 'Takas nuo vartelių', from: 'wicket', to: 'door', w: 1.0 }] };
    const before = p.rooms.length, rep = S.yardApply(p, spec); A.commit && A.commit(); A.v3 && A.v3.rebuild(p); await new Promise((r) => setTimeout(r, 800));
    out.rep = rep; out.added = p.rooms.filter((r) => r.yard).length; out.oldDrv = p.rooms.filter((r) => r.type === 'driveway' && !r.yard).length;
    const F = S.streetFrame(p, 'S'), poly = N.sitePolygon(p), G = N.G;
    out.W = F.W / 100; out.gate = p.site.gate; out.gateW = p.site.gateW; out.wicket = p.site.wicket;
    const g = F.inv([p.site.gate.x, p.site.gate.y]); out.gateS = g[0]; out.gateT = g[1];
    const pk = p.rooms.find((r) => r.type === 'driveway' && r.yard); out.park = pk && pk.pts; out.parkArea = pk ? Math.abs(G.area(pk.pts)) / 1e4 : 0;
    out.parkInside = pk ? pk.pts.every((v) => G.inPoly(v, poly)) : false;
    out.paths = p.rooms.filter((r) => r.yard && r.type === 'patio' && /Takas/.test(r.name)).length;
    out.stalls = p.rooms.filter((r) => r.yard && /Vietos/.test(r.name)).length;
    const D = S.derive(p); const fo = D.objs.find((o) => o.kind === 'fence'); out.fence = fo && { len: fo.q.len, gates: fo.q.gates, wickets: fo.q.wickets, posts: fo.q.posts, step: fo.q.step };
    out.leaves = (A.v3.env && A.v3.env.leaves || []).map((l) => Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]));
    // idempotentiškumas
    S.yardApply(p, spec); out.idem = p.rooms.filter((r) => r.yard).length;
    // JSON ↔ skydelis
    const panel = N.YardNums.panel(A); out.panelOk = /yd-gat/.test(panel) && /Pritaikyti kiemą/.test(panel);
    // klaidingi duomenys
    out.bad = S.yardApply(p, { gate: { at: 80, w: 4 }, parking: { at: 50, w: 5, d: 6 } }).warn.length;
    S.yardClear(p); out.cleared = p.rooms.filter((r) => r.yard).length;
    return out;
  });
  // skydelis: realus paspaudimas
  await pg.evaluate(() => { N.App.setTool('select'); N.App.select(null); N.App.setStep('site'); N.App.extTab = 'site'; N.App.renderPanel(); }); await pg.waitForTimeout(500);
  const U = await pg.evaluate(async () => {
    const root = document.querySelector('.yard-nums'); if (!root) return { panel: false };
    const set = (k, v) => { const el = root.querySelector('#yd-' + k); el.value = v; };
    set('gat', 8); set('gw', 3.5); set('wat', 2); set('ww', 1); set('pat', 12); set('pw', 7.5); set('pd', 5.5); set('pn', 3); set('pathw', 1.4);
    root.querySelector('[data-ydapply]').click(); await new Promise((r) => setTimeout(r, 600));
    const p = N.App.p, F = N.Core.site.streetFrame(p, p.site.street || 'S'), g = F.inv([p.site.gate.x, p.site.gate.y]), pk = p.rooms.find((r) => r.type === 'driveway' && r.yard);
    return { panel: true, gateS: g[0], gateW: p.site.gateW, spots: (p.rooms.filter((r) => r.yard && /Vietos/.test(r.name)).length) + 1, park: pk && pk.name, json: !!(p.site.yard && p.site.yard.gate && p.site.yard.gate.at === 8) };
  });
  console.log(JSON.stringify(U));
  ok(U.panel, 'skydelis „Kiemas pagal matmenis“ rodomas skiltyje Sklypas');
  ok(U.panel && Math.abs(U.gateS - 8) < 0.05 && U.gateW === 350 && U.spots === 3 && /3 vt/.test(U.park || '') && U.json, 'paspaudus „Pritaikyti kiemą“: vartai 8,00 m / 3,5 m, aikštelė 3 vietos, spec išsaugotas');
  console.log(JSON.stringify(R).slice(0, 900));
  ok(R.rep && R.rep.ok && !R.rep.warn.length, 'yardApply: pavyko be įspėjimų');
  ok(R.added >= 4, 'sukurtos zonos (aikštelė, žymėjimas, takai): ' + R.added);
  ok(Math.abs(R.gateS - 5) < 0.05 && Math.abs(R.gateT) < 0.05, 'vartai tiksliai 5,00 m nuo kairio kampo ant gatvės ribos (' + R.gateS.toFixed(2) + '; ' + R.gateT.toFixed(2) + ')');
  ok(R.gateW === 450, 'vartų plotis 4,5 m');
  ok(R.parkInside && Math.abs(R.parkArea - 30) < 0.5, 'aikštelė 5×6 m = 30 m² sklype (' + R.parkArea.toFixed(1) + ')');
  ok(R.stalls === 1 && R.paths >= 2, 'vietų žymėjimas 1, takų ruožų ≥2 (' + R.stalls + ', ' + R.paths + ')');
  ok(R.fence && R.fence.gates === 1 && R.fence.wickets === 1 && R.fence.step === 250, 'sąmata: 1 vartai, 1 vartelės, stulpų žingsnis 2,5 m: ' + JSON.stringify(R.fence));
  ok(R.leaves && R.leaves.length >= 1 && Math.abs(R.leaves.reduce((a, c) => a + c, 0) - 450) < 40, '3D vartų varčios dengia ~4,5 m: ' + JSON.stringify(R.leaves));
  ok(R.oldDrv === 0, 'numatytas įvažiavimas pakeistas nurodyta aikštele');
  ok(R.idem === R.added, 'pakartotinis taikymas nedubliuoja objektų');
  ok(R.panelOk, 'skydelis „Kiemas pagal matmenis“ sugeneruotas');
  ok(R.bad >= 2, 'vartai / aikštelė už ribos – įspėjimai (' + R.bad + ')');
  ok(R.cleared === 0, 'išvalius – sugeneruotų zonų nėra');
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
