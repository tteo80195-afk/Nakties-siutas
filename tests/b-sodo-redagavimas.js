/* Modulis B (agentas S4): nubraižytų aplinkos objektų redagavimas plane – pažymėti, tempti viršūnę ir visą objektą, keisti rūšį / dangą / augalą,
   ištrinti (Delete); 3D ir sąmata atsinaujina; kiekvienas veiksmas – vienas atšaukimas (Ctrl+Z). Pirkinių sąrašo suma – sodo skydelyje.
   Paleidimas: node tests/b-sodo-redagavimas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
fs.mkdirSync(OUT, { recursive: true });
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
  const base = await pg.evaluate(async () => {
    const A = N.App, S = N.Core.site;
    A.newFromTemplate('kompaktiskas-110'); await new Promise((r) => setTimeout(r, 600));
    const p = A.p, sb = N.G.bbox(N.sitePolygon(p)), x = sb.x0 + 200, y = sb.y1 - 700;
    const pav = S.add(p, { kind: 'paving', geom: { t: 'polygon', pts: [[x, y], [x + 400, y], [x + 400, y + 200], [x, y + 200]] }, cfg: { mat: 'out-paving', base: 'foot' } });
    const pl = S.add(p, { kind: 'plant', geom: { t: 'point', pts: [[x + 700, y + 100]] }, cfg: { species: 'AUG-K01' } });
    A.commit();
    return { x, y, pav: pav.id, pl: pl.id };
  });
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(600);
  await pg.click('#dock [data-tool="select"]'); await pg.waitForTimeout(200);
  await pg.evaluate(() => N.App.plan.fit && N.App.plan.fit()); await pg.waitForTimeout(300);
  const scr = (w) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, w);
  const st = () => pg.evaluate((id) => { const p = N.App.p, rec = (p.site.objects || []).find((o) => o.id === id); const m = {}; N.estimate(p).lines.filter((l) => l.stage === 'landscape').forEach((l) => (m[l.id] = Math.round(((m[l.id] || 0) + l.qty) * 100) / 100)); return { rec: rec ? JSON.parse(JSON.stringify(rec)) : null, L: m, sel: N.App.sel, v3: N.App.v3 ? N.App.v3.siteObjCount : null, panel: (document.querySelector('#pb .site-edit h3') || {}).textContent || '' }; }, base.pav);
  const undo = async () => { await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); await pg.keyboard.press('Control+z'); await pg.waitForTimeout(500); };
  // E1.4: vienu paspaudimu niekas nejuda – prieš tempiant objektas aktyvuojamas dukart paspaudus
  const drag = async (a, bb) => { const p1 = await scr(a), p2 = await scr(bb); await pg.mouse.dblclick(p1[0], p1[1]); await pg.waitForTimeout(600); await pg.mouse.move(p1[0], p1[1]); await pg.mouse.down(); await pg.mouse.move((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, { steps: 4 }); await pg.mouse.move(p2[0], p2[1], { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(600); };

  // 1. Pažymėti
  const c = await scr([base.x + 200, base.y + 100]); await pg.mouse.click(c[0], c[1]); await pg.waitForTimeout(400);
  const s1 = await st();
  ok(s1.sel && s1.sel.kind === 'siteobj' && s1.sel.id === base.pav && /Danga/.test(s1.panel) && s1.L['DNG-01'] === 8 + 24.9, `pažymėta danga, skydelis „${s1.panel}“; sąmatoje DNG-01 ${s1.L['DNG-01']} m² (8 m² + šablono 24,9)`);
  // 2. Viršūnė +1 m
  await drag([base.x + 400, base.y], [base.x + 500, base.y]);
  const s2 = await st();
  const a2 = s2.L['DNG-01'] - 24.9;
  ok(Math.abs(a2 - 9) < 0.01 && s2.rec.geom.pts[1][0] === base.x + 500, `viršūnė pertempta 1 m: danga ${a2.toFixed(2)} m² (trapecija 9 m²), sąmata atsinaujino`);
  await undo();
  const s2u = await st();
  ok(s2u.rec.geom.pts[1][0] === base.x + 400 && Math.abs(s2u.L['DNG-01'] - 24.9 - 8) < 0.01, `Ctrl+Z vienu žingsniu grąžina viršūnę (DNG-01 ${s2u.L['DNG-01']})`);
  // 3. Visas objektas +2 m žemyn
  await pg.mouse.click(c[0], c[1]); await pg.waitForTimeout(300);
  await drag([base.x + 200, base.y + 100], [base.x + 200, base.y + 300]);
  const s3 = await st();
  ok(s3.rec.geom.pts.every((v, i) => v[1] === s2u.rec.geom.pts[i][1] + 200) && Math.abs(s3.L['DNG-01'] - 24.9 - 8) < 0.01, `visas objektas perkeltas 2 m (plotas nepakito – ${(s3.L['DNG-01'] - 24.9).toFixed(1)} m²)`);
  await undo();
  // 4. Rūšis: danga → terasa
  await pg.mouse.click(c[0], c[1]); await pg.waitForTimeout(300);
  await pg.click('#pb [data-sitekind="deck"]'); await pg.waitForTimeout(600);
  const s4 = await st();
  ok(s4.rec.kind === 'deck' && Math.abs((s4.L['TER-01'] || 0) - (s1.L['TER-01'] || 0) - 8) < 0.01 && Math.abs(s4.L['DNG-01'] - 24.9) < 0.01 && /Terasa/.test(s4.panel), `rūšis „Terasa“: TER-01 +${((s4.L['TER-01'] || 0) - (s1.L['TER-01'] || 0)).toFixed(1)} m², poliai TER-04 ${s4.L['TER-04']}, laisva danga iš sąmatos išimta`);
  await undo();
  const s4u = await st();
  ok(s4u.rec.kind === 'paving', 'rūšies keitimas atšaukiamas vienu Ctrl+Z');
  // 5. Danga: granitas
  await pg.mouse.click(c[0], c[1]); await pg.waitForTimeout(300);
  await pg.selectOption('#f-siteemat', 'out-granite'); await pg.waitForTimeout(600);
  const s5 = await st();
  ok(s5.rec.cfg.mat === 'out-granite' && Math.abs((s5.L['DNG-03'] || 0) - 8) < 0.01, `danga pakeista į granitą: DNG-03 ${s5.L['DNG-03']} m²`);
  // 6. Augalas: hortenzija → šilauogė
  const cp = await scr([base.x + 700, base.y + 100]); await pg.mouse.click(cp[0], cp[1]); await pg.waitForTimeout(300);
  const selPl = await pg.evaluate(() => N.App.sel && N.App.sel.id);
  await pg.selectOption('#f-siteesp', 'AUG-V01'); await pg.waitForTimeout(600);
  const s6 = await st();
  ok(selPl === base.pl && (s6.L['AUG-V01'] || 0) === 1 && !(s6.L['AUG-K01'] > 0), `augalas pažymėtas ir pakeistas: AUG-V01 ${s6.L['AUG-V01']} vnt., AUG-K01 ${s6.L['AUG-K01'] || 0}`);
  // 7. Ištrinti (Delete) ir atšaukti
  await pg.mouse.click(c[0], c[1]); await pg.waitForTimeout(300);
  await pg.keyboard.press('Delete'); await pg.waitForTimeout(600);
  const s7 = await st();
  ok(!s7.rec && !(s7.L['DNG-03'] > 0), `Delete ištrina dangą (DNG-03 ${s7.L['DNG-03'] || 0})`);
  await undo();
  const s7u = await st();
  ok(!!s7u.rec && Math.abs((s7u.L['DNG-03'] || 0) - 8) < 0.01, 'ištrynimas atšaukiamas vienu Ctrl+Z');
  // 8. 3D atsinaujina
  await pg.waitForTimeout(1500);
  const v3 = await pg.evaluate(() => { if (N.App.v3) N.App.v3.rebuild(); return { n: N.App.v3 ? N.App.v3.siteObjCount : null, want: N.Core.site.derive(N.App.p).objs.filter((o) => !o.linked).length }; });
  ok(v3.n === v3.want, `3D: ${v3.n} laisvi objektai (= ${v3.want})`);
  // 9. Pirkinių suma sodo skydelyje
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  await pg.evaluate(() => { N.App.select(null); }); await pg.waitForTimeout(300);
  const tab = await pg.$('#pb [data-extab="site"]'); if (tab) { await tab.click(); await pg.waitForTimeout(200); }
  const sum = await pg.evaluate(() => { const el = document.querySelector('#pb .site-shop-sum'), L = N.Core.site.shopping(N.App.p); return { txt: el ? el.textContent : '', total: L.total, want: N.fmtT(L.total) }; });
  ok(sum.txt.includes(sum.want) && /Pirkinių sąrašas: medžiagos/.test(sum.txt), `sodo skydelyje: „${sum.txt.trim()}“`);
  await pg.screenshot({ path: path.join(OUT, 'b-sodo-redagavimas.png') });
  ok(!errs.length, 'konsolėje klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails.length ? `SODO REDAGAVIMAS: ${fails.length} KLAIDOS` : 'SODO REDAGAVIMAS: OK (pažymėti, viršūnė, perkelti, rūšis, danga, augalas, trinti, 3D, kiekvienas veiksmas – vienas atšaukimas)');
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
});
