/* T9: naujas ~120 m² šablonas su prijungtu garažu po atskiru žemesniu stogu + šablonų sąrašo atidarymas ir filtras „su garažu“.
   Tikrina: šablonų skaičius 29, plotas be garažo 110–135 m², garažas – atskira stogo dalis (RoofGeo.parts), jos kraigas žemiau
   pagrindinio stogo kraigo, 0 normų klaidų, sąmata > 0; „Rinktis paruoštą namą“ atveria šablonų sąrašą matomoje ekrano dalyje,
   filtras „su garažu“ rodo tik šablonus su garažu ir naujas šablonas tarp jų pirmas pagal plotą.
   Paleidimas: node tests/sablonas-garazas.js  (OUT=… – ekrano nuotraukų priešdėlis) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || '/tmp/sablonas-garazas';
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|deprecated/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForTimeout(1500);
  const fails = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
  const r = await pg.evaluate(() => {
    const t = N.TEMPLATES.find((x) => x.id === 'su-garazu-120');
    if (!t) return { missing: true, n: N.TEMPLATES.length };
    const p = N.normalize(t.build());
    const st = N.templateStats(p);
    const parts = N.RoofGeo.parts(p);
    const gar = p.rooms.find((r) => r.type === 'garage');
    const M = N.RoofGeo.model(p);
    const zmax = (rf) => Math.max(...(rf.faces || []).flatMap((f) => (f.pts || []).map((q) => q[2])));
    const main = M.roofs.filter((rf) => !rf.part), part = M.roofs.filter((rf) => rf.part);
    const ch = N.Norms.check(p);
    const err = ch.filter((x) => x.level === 'err' || x.sev === 'err' || x.status === 'err');
    const withGarage = N.TEMPLATES.filter((x) => { const q = N.normalize(x.build()); return q.rooms.some((r) => r.type === 'garage'); }).map((x) => ({ id: x.id, area: N.templateStats(N.normalize(x.build())).area }));
    return {
      n: N.TEMPLATES.length, area: st.area, floors: st.floors, bed: st.bedrooms,
      parts: parts.length, partRooms: parts[0] ? parts[0].rooms.map((r) => r.type) : [], garInMain: N.RoofGeo.mainPolys(p).some((P) => gar && P === gar.pts),
      zMain: main.length ? Math.max(...main.map(zmax)) : null, zPart: part.length ? Math.max(...part.map(zmax)) : null, nPartRoofs: part.length,
      normErr: err.map((x) => x.title || x.msg || x.id), total: N.estimate(p).total, withGarage,
    };
  });
  if (r.missing) { ok(false, 'šablonas su-garazu-120 nerastas'); }
  else {
    ok(r.n === 29, `šablonų ${r.n} (laukta 29)`);
    ok(r.area >= 110 && r.area <= 135, `naujo šablono plotas be garažo ${r.area.toFixed(1)} m², ${r.floors} aukšt., ${r.bed} miegam.`);
    ok(r.parts === 1 && r.partRooms.join() === 'garage', `garažas – atskira stogo dalis (${r.parts}; ${r.partRooms.join(',')})`);
    ok(!r.garInMain, 'garažas neįtrauktas į pagrindinio stogo kontūrą');
    ok(r.nPartRoofs >= 1 && r.zPart != null && r.zMain != null && r.zPart < r.zMain - 50, `garažo stogas žemesnis: kraigas ${Math.round(r.zPart)} cm < pagrindinio ${Math.round(r.zMain)} cm`);
    ok(!r.normErr.length, 'normų klaidų: ' + r.normErr.length + (r.normErr.length ? ' – ' + r.normErr.join('; ') : ''));
    ok(r.total > 0, 'sąmata ' + Math.round(r.total) + ' €');
    const sm = r.withGarage.slice().sort((a, b) => a.area - b.area)[0];
    ok(sm && sm.id === 'su-garazu-120', `mažiausias šablonas su garažu: ${sm && sm.id} (${sm && sm.area.toFixed(0)} m²)`);
  }
  // UI: „Rinktis paruoštą namą“ → šablonų sąrašas matomas, filtras „su garažu“
  const ui = await pg.evaluate(async () => {
    N.App.showStart(true, 'templates');
    await new Promise((res) => setTimeout(res, 700));
    const h = document.querySelector('#st-tpl'), grid = document.querySelector('#start .tg[data-tpls]');
    const vis = (el) => { if (!el) return false; const b = el.getBoundingClientRect(); return b.top >= -2 && b.top < window.innerHeight - 120; };
    const before = { head: vis(h), grid: !!grid && grid.getBoundingClientRect().top < window.innerHeight };
    const chip = [...document.querySelectorAll('#start [data-tag]')].find((x) => x.dataset.tag === 'su garažu');
    if (!chip) return { before, chip: false };
    chip.click();
    await new Promise((res) => setTimeout(res, 700));
    const ids = [...document.querySelectorAll('#start [data-tpl]')].map((x) => x.dataset.tpl);
    const gar = new Set(N.TEMPLATES.filter((t) => N.normalize(t.build()).rooms.some((r) => r.type === 'garage')).map((t) => t.id));
    (N.TEMPLATES_PLUS || []).forEach((t) => { if (t.meta && t.meta.garage) gar.add(t.id); }); // E5: papildomi šablonai – garažas iš sugeneruoto projekto (meta)
    return { before, chip: true, ids, allGarage: ids.length > 0 && ids.every((id) => gar.has(id)), nGar: gar.size, gridVis: vis(document.querySelector('#st-tpl')) };
  });
  ok(ui.before.head && ui.before.grid, 'šablonų sąrašas matomas iškart atidarius (antraštė ir kortelės pirmame ekrane)');
  ok(ui.chip, 'yra filtras „su garažu“');
  if (ui.chip) ok(ui.allGarage && ui.ids.length === ui.nGar && ui.ids[0] === 'su-garazu-120', `filtras rodo ${ui.ids.length} šablonus su garažu (iš ${ui.nGar}), pirmas – ${ui.ids[0]}`);
  await pg.screenshot({ path: OUT + '-start.png' });
  // 3D vaizdas
  await pg.evaluate(() => { N.App.newFromTemplate('su-garazu-120'); });
  await pg.waitForTimeout(2500);
  await pg.screenshot({ path: OUT + '-3d.png' });
  ok(!errs.length, 'konsolės klaidų: ' + errs.length + (errs.length ? ' – ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails.length ? 'ŠABLONAS SU GARAŽU: KLAIDOS ' + fails.length : 'ŠABLONAS SU GARAŽU: OK');
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})();
