/* Modulis B (agentas S4): įrankis „Sodo objektai“ – takas / danga, terasa, gyvatvorė, gėlynas, augalų grupė braižomi plane tikrais spustelėjimais;
   vienas objektas = vienas atšaukimas (Ctrl+Z); sąmata atsinaujina. Sezonai ir v1 medžių modeliams (žiema – lapuočių lapai paslėpti, ruduo – spalva).
   Paleidimas: node tests/b-sodo-braizymas.js */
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
  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(800);
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(600);
  await pg.click('#dock [data-tool="siteobj"]'); await pg.waitForTimeout(300);
  const scr = (w) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, w);
  const clickAt = async (w) => { const q = await scr(w); await pg.mouse.click(q[0], q[1]); await pg.waitForTimeout(120); };
  const base = await pg.evaluate(() => { const p = N.App.p, sb = N.G.bbox(N.sitePolygon(p)); N.App.plan.fit && N.App.plan.fit(); return { x: sb.x0 + 200, y: sb.y1 - 600, n: (p.site.objects || []).filter((o) => !o.ref).length }; });
  const landBy = () => pg.evaluate(() => { const m = {}; N.estimate(N.App.p).lines.filter((l) => l.stage === 'landscape').forEach((l) => (m[l.id] = Math.round(((m[l.id] || 0) + l.qty) * 100) / 100)); return m; });
  const free = () => pg.evaluate(() => (N.App.p.site.objects || []).filter((o) => !o.ref).map((o) => ({ kind: o.kind, n: o.geom.pts.length, sp: o.cfg && o.cfg.species })));
  const L0 = await landBy();

  // 1. Takas 4 × 1,5 m: 4 taškai + Enter
  await pg.click('#pb [data-sitedraw="paving"]'); await pg.waitForTimeout(150);
  for (const [dx, dy] of [[0, 0], [400, 0], [400, 150], [0, 150]]) await clickAt([base.x + dx, base.y + dy]);
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(500);
  const L1 = await landBy(), f1 = await free();
  ok(f1.length === base.n + 1 && f1[f1.length - 1].kind === 'paving' && Math.abs((L1['DNG-01'] || 0) - (L0['DNG-01'] || 0) - 6) < 0.01 && Math.abs((L1['DNG-02'] || 0) - (L0['DNG-02'] || 0) - 6) < 0.01, `takas 4 × 1,5 m nubraižytas spustelėjimais: DNG-01 +${((L1['DNG-01'] || 0) - (L0['DNG-01'] || 0)).toFixed(2)} m², pagrindas DNG-02 +${((L1['DNG-02'] || 0) - (L0['DNG-02'] || 0)).toFixed(2)} m²`);
  // vienas atšaukimas
  await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  await pg.keyboard.press('Control+z'); await pg.waitForTimeout(500);
  const Lu = await landBy(), fu = await free();
  ok(fu.length === base.n && (Lu['DNG-01'] || 0) === (L0['DNG-01'] || 0), `Ctrl+Z vienu žingsniu pašalina taką (DNG-01 ${(Lu['DNG-01'] || 0)} = pradinis ${(L0['DNG-01'] || 0)})`);
  await pg.keyboard.press('Control+y'); await pg.waitForTimeout(500);

  // 2. Terasa – uždaroma spustelėjus pirmą tašką
  await pg.click('#pb [data-sitedraw="deck"]'); await pg.waitForTimeout(150);
  for (const [dx, dy] of [[0, 300], [300, 300], [300, 600], [0, 600], [0, 300]]) await clickAt([base.x + dx, base.y + dy]);
  await pg.waitForTimeout(500);
  const L2 = await landBy();
  ok(Math.abs((L2['TER-01'] || 0) - (L0['TER-01'] || 0) - 9) < 0.01 && (L2['TER-04'] || 0) > (L0['TER-04'] || 0), `terasa 3 × 3 m (uždaryta pirmuoju tašku): TER-01 +${((L2['TER-01'] || 0) - (L0['TER-01'] || 0)).toFixed(2)} m², poliai TER-04 +${(L2['TER-04'] || 0) - (L0['TER-04'] || 0)}`);

  // 3. Gyvatvorė iš tujų „Smaragd“ 6 m: 2 taškai + Enter
  await pg.click('#pb [data-sitedraw="hedge"]'); await pg.waitForTimeout(150);
  for (const [dx, dy] of [[500, 0], [500, 600]]) await clickAt([base.x + dx, base.y + dy]);
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(500);
  const L3 = await landBy();
  ok((L3['AUG-S07'] || 0) - (L0['AUG-S07'] || 0) === 12, `gyvatvorė 6 m (tuja „Smaragd“, lapo tankis 2 vnt./m): AUG-S07 +${(L3['AUG-S07'] || 0) - (L0['AUG-S07'] || 0)} vnt.`);

  // 4. Gėlynas 2 × 1 m
  await pg.click('#pb [data-sitedraw="bed"]'); await pg.waitForTimeout(150);
  for (const [dx, dy] of [[700, 0], [900, 0], [900, 100], [700, 100]]) await clickAt([base.x + dx, base.y + dy]);
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(500);
  const L4 = await landBy();
  // P (tinklelio prilipimas) gali pastumti paspaudimo taškus – laukiamas plotas = tikras nubraižyto gėlyno plotas
  const bedA = await pg.evaluate(() => { const o = N.Core.site.objects(N.App.p).filter((q) => q.kind === 'bed').pop(); return o ? Math.abs(N.G.area(o.geom.pts)) / 1e4 : 0; });
  ok(bedA > 0.8 && Math.abs((L4['APL-GLN-01'] || 0) - (L0['APL-GLN-01'] || 0) - bedA) < 0.01 && (L4['DNG-05'] || 0) > (L3['DNG-05'] || 0), `gėlynas (${bedA.toFixed(2)} m²): įrengimas APL-GLN-01 +${((L4['APL-GLN-01'] || 0) - (L0['APL-GLN-01'] || 0)).toFixed(2)} m², bortelis DNG-05 +${((L4['DNG-05'] || 0) - (L3['DNG-05'] || 0)).toFixed(1)} m`);

  // 5. Augalų grupė 4 × 4 m, hortenzija (lapo atstumas 1,5 m) – 9 augalai, vienas atšaukimas
  await pg.click('#pb [data-sitedraw="plants"]'); await pg.waitForTimeout(150);
  await pg.selectOption('#f-sitesp', 'AUG-K01'); await pg.waitForTimeout(150);
  for (const [dx, dy] of [[700, 200], [1100, 200], [1100, 600], [700, 600]]) await clickAt([base.x + dx, base.y + dy]);
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(600);
  const L5 = await landBy(), f5 = await free();
  const nK = f5.filter((o) => o.kind === 'plant' && o.sp === 'AUG-K01').length;
  ok(nK === 9 && (L5['AUG-K01'] || 0) - (L0['AUG-K01'] || 0) === 9, `augalų grupė 4 × 4 m kas 1,5 m: ${nK} hortenzijų, AUG-K01 +${(L5['AUG-K01'] || 0) - (L0['AUG-K01'] || 0)} vnt.`);
  await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  await pg.keyboard.press('Control+z'); await pg.waitForTimeout(500);
  const f5u = await free();
  ok(f5u.filter((o) => o.kind === 'plant').length === 0 && f5u.length === f5.length - 9, `augalų grupė atšaukiama vienu Ctrl+Z (liko laisvų objektų ${f5u.length})`);
  await pg.keyboard.press('Control+y'); await pg.waitForTimeout(500);
  await pg.screenshot({ path: path.join(OUT, 'b-sodo-braizymas.png') });

  // 6. Sezonai v1 medžiams
  const se = await pg.evaluate(async () => {
    const A = N.App;
    A.newFromTemplate('vila-220'); await new Promise((r) => setTimeout(r, 1500));
    const p = A.p, v = A.v3;
    const lin = N.Core.site.objects(p).filter((o) => o.linked && o.kind === 'plant' && o.item);
    const dec = lin.filter((o) => (N.Core.site.plantSpec(o).species || {}).deciduous).map((o) => o.item.id);
    const leafParts = (ids) => { const out = []; v.root.children.forEach((m) => { if (m.isInstancedMesh && m.userData.instIds && m.userData.instIds.some((id) => ids.includes(id)) && m.material && m.material.userData.leaf) out.push(m); }); return out; };
    const set = (season) => { p.site.time = Object.assign({}, p.site.time || {}, { season }); N.Site3D.setTime(v); };
    set('summer'); const sum = leafParts(dec), base = sum.map((m) => m.material.color.getHex()), sumVis = sum.filter((m) => m.visible).length; // dalis (vidaus augalai) d-furn LOD slepia iš lauko – lyginama su vasaros matomumu
    set('autumn'); const aut = leafParts(dec).filter((m) => m.material.color.getHex() === 0xd08a2e).length; // spalva – sezono logika; matomumą valdo d-furn / GL tolimas LOD (po sujungimo dalis paslėpta)
    set('winter'); const win = leafParts(dec).filter((m) => !m.visible).length;
    set('summer'); const back = leafParts(dec).filter((m, i) => m.visible || m.userData.glMerged).length, restored = leafParts(dec).every((m, i) => m.material.color.getHex() === m.material.userData.baseColor);
    return { lin: lin.length, dec: dec.length, parts: sum.length, sumVis, aut, win, back, restored };
  });
  ok(se.dec > 0 && se.parts > 0 && se.win === se.parts && se.back === se.sumVis && se.restored && se.aut > 0, `sezonai v1 medžiams (vila-220: ${se.dec} lapuočių iš ${se.lin} augalų, ${se.parts} lapų dalių): ruduo – ${se.aut} oranžinių, žiema – ${se.win} paslėpta, vasara – grąžinta ${se.back}, spalvos atkurtos ${se.restored}`);
  ok(!errs.length, 'konsolėje klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails.length ? `SODO BRAIŽYMAS: ${fails.length} KLAIDOS` : 'SODO BRAIŽYMAS: OK (takas, terasa, gyvatvorė, gėlynas, augalų grupė, vienas atšaukimas, sezonai v1 medžiams)');
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
});
