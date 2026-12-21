/* GRK-27 / Modulis B (agentas S4): augalų augimas iš lentelės lapo „Augalų augimas“ naršyklėje.
   Tikrinama: 31 rūšis kataloge su šaltiniu; laiko slankiklis (sodinimas, +3, +5, +10, +20 m.) – dydis 3D, plane ir sklypo plane pagal lentelę;
   saulės analizė naudoja tų metų dydį; įspėjimai (laja prie namo / ribos, šaknys prie pamato) ir „Pataisyti“; sąmatoje AUG-* pagal kiekį ir dydį;
   kortelė = sąmata. Paleidimas: node tests/b-augalai.js */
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

  const r = await pg.evaluate(async () => {
    const A = N.App, S = N.Core.site;
    A.newFromTemplate('kompaktiskas-110'); await new Promise((res) => setTimeout(res, 600));
    const p = A.p; p.items = p.items.filter((i) => !N.ITEMS[i.cat].outdoor); // be šablono augalų
    const hb = N.houseBBox(p), sb = N.G.bbox(N.sitePolygon(p));
    // katalogas
    const sp = window.SHEET_PLANTS, cat = sp.filter((x) => !/^AUG-N/.test(x.id) && N.ITEMS[x.id] && N.ITEMS[x.id].outdoor && N.ITEMS[x.id].grp === 'Aplinka'); // K lapo rūšys (L papildymai AUG-N… – plants-extra.js)
    const src = N.priceSource(N.ITEMS['AUG-T02']);
    // augalai: beržas (laisvas), liepa (katalogo daiktas, susietas), gyvatvorė iš tujų „Smaragd“ 10 m, 3 liepos prie namo (įspėjimams)
    const birch = S.add(p, { kind: 'plant', geom: { t: 'point', pts: [[sb.x0 + 500, sb.y1 - 400]] }, cfg: { species: 'AUG-T03' } });
    const lin = { id: N.uid('i'), level: 0, cat: 'AUG-T02', x: sb.x0 + 1100, y: sb.y1 - 400, rot: 0 };
    p.items.push(lin);
    const hedge = S.add(p, { kind: 'hedge', geom: { t: 'line', pts: [[sb.x0 + 100, sb.y1 - 100], [sb.x0 + 1100, sb.y1 - 100]] }, cfg: { species: 'AUG-S07' } });
    const near = { id: N.uid('i'), level: 0, cat: 'AUG-T01', x: hb.x1 + 200, y: (hb.y0 + hb.y1) / 2, rot: 0 }; // 2 m nuo namo
    const edge = S.add(p, { kind: 'plant', geom: { t: 'point', pts: [[sb.x0 + 150, (sb.y0 + sb.y1) / 2]] }, cfg: { species: 'AUG-T05' } }); // 1,5 m nuo ribos
    p.items.push(near);
    p._rev++; A.commit(); await new Promise((res) => setTimeout(res, 800));
    const obj = (id) => S.objects(p).find((o) => o.id === id || (o.item && o.item.id === id));
    const ys = [0, 3, 5, 10, 20], dims = {};
    ys.forEach((y) => { p.site.time = { year: y }; dims[y] = { birch: S.plantDims(p, obj(birch.id)), linden: S.plantDims(p, obj(lin.id)) }; });
    // 3D ir planas 10 metų
    p.site.time = { year: 10 }; N.Site3D.setTime(A.v3); A.plan.render();
    const B = window.SHEET_PLANTS.find((x) => x.id === 'AUG-T03'), L = window.SHEET_PLANTS.find((x) => x.id === 'AUG-T02');
    const ims = A.v3.root.children.filter((o) => o.isInstancedMesh && o.userData.sitePlants);
    const m4 = new THREE.Matrix4(); ims[0].getMatrixAt(0, m4);
    const sy = new THREE.Vector3().setFromMatrixScale(m4).y, tplH = N.ITEMS['AUG-T03'].h;
    const circ = document.querySelector(`#svg [data-site="${birch.id}"]`);
    const planR = circ ? +circ.getAttribute('r') : null;
    // susieto daikto mastelis 3D (grupė arba InstancedMesh)
    const grp = A.v3.ctx && A.v3.ctx.pick && A.v3.ctx.pick.get(lin.id);
    let linScale = grp ? grp.scale.y : null;
    if (grp && Math.abs(linScale - 1) < 1e-6) { const ii = A.v3.root.children.find((o) => o.isInstancedMesh && (o.userData.instIds || []).includes(lin.id)); if (ii) { const mm = new THREE.Matrix4(); ii.getMatrixAt(ii.userData.instIds.indexOf(lin.id), mm); const o0 = ii.userData.orig && ii.userData.orig[ii.userData.instIds.indexOf(lin.id)]; linScale = o0 ? new THREE.Vector3().setFromMatrixScale(mm).y / new THREE.Vector3().setFromMatrixScale(o0).y : null; } }
    // PP sklypo planas
    const land = N.Drawings.kinds.land.build(p, 0, 200), notes = N.Drawings.kinds.land.notes(p, 0, land.info);
    // įspėjimai
    const F = S.plantFindings(p);
    // sąmata
    p.site.time = { year: null };
    const est = N.estimate(p).lines.filter((l) => l.stage === 'landscape');
    const ln = (code) => est.filter((l) => l.id === code);
    const card = N.catalogQuote('AUG-T02');
    return {
      cat: cat.length, src: src.text, dims: Object.fromEntries(ys.map((y) => [y, [Math.round(dims[y].birch.h), Math.round(dims[y].birch.w), Math.round(dims[y].linden.h), Math.round(dims[y].linden.w)]])),
      want: { b10: [Math.round(B.h10 * 100), Math.round(B.w10 * 100)], l10: [Math.round(L.h10 * 100), Math.round(L.w10 * 100)], b0: [Math.round(B.h0 * 100), Math.round(B.w0 * 100)], l20: [Math.round(L.h20 * 100), Math.round(L.w20 * 100)] },
      sy, tplH, planR, linScale, linDrawnH: N.ITEMS['AUG-T02'].h,
      landPlants: Object.keys(land.info.plants || {}), noteF: notes.filter((t) => /^Želdiniai:/.test(t)).length,
      F: F.map((f) => f.code + ':' + (f.item === near.id ? 'near' : f.id === edge.id ? 'edge' : f.id === birch.id ? 'birch' : f.item === lin.id ? 'lin' : '?')),
      t02: ln('AUG-T02').map((l) => [l.qty, +l.t.toFixed(2)]), s07: ln('AUG-S07').map((l) => [l.qty, +l.t.toFixed(2), l.name]), t03: ln('AUG-T03').map((l) => [l.qty, +l.t.toFixed(2)]),
      mk: N.Core.PriceBook.market.price, // savininko sprendimas 2026-12-20: rinka +10 % – kainų lapo kaina × market.price
      card, hedgeQ: S.derive(p).objs.find((o) => o.id === hedge.id).q,
    };
  }).catch((e) => ({ err: e.message + ' ' + e.stack }));
  if (r.err) ok(false, 'skaičiavimas: ' + r.err);
  else {
    ok(r.cat === 31 && /Kainų lentelė AUG-T02 · 20\d\d-/.test(r.src), `kataloge 31 rūšis iš lapo „Augalų augimas“, kortelės šaltinis „${r.src}“`);
    ok(r.dims[0][0] === r.want.b0[0] && r.dims[0][1] === r.want.b0[1] && r.dims[10][0] === r.want.b10[0] && r.dims[10][1] === r.want.b10[1] && r.dims[10][2] === r.want.l10[0] && r.dims[20][2] === r.want.l20[0] && r.dims[20][3] === r.want.l20[1],
      `dydžiai pagal lentelę (beržas aukštis/laja; liepa): ${Object.entries(r.dims).map(([y, v]) => `${y} m. ${v[0]}/${v[1]} · ${v[2]}/${v[3]} cm`).join('; ')}`);
    ok(Math.abs(r.sy * r.tplH - r.want.b10[0]) < r.want.b10[0] * 0.01 && Math.abs(r.planR - r.want.b10[1] / 2) < 1, `10 m.: 3D beržo aukštis ${Math.round(r.sy * r.tplH)} cm (lentelė ${r.want.b10[0]}), plane lajos spindulys ${r.planR} cm (lentelė ${r.want.b10[1] / 2})`);
    ok(r.linScale != null && Math.abs(r.linScale - r.want.l10[0] / r.linDrawnH) < 0.01, `katalogo liepa 3D – mastelis ${r.linScale && r.linScale.toFixed(3)} = ${r.want.l10[0]} / ${r.linDrawnH} (10 m. ÷ nubraižytas 20 m. dydis)`);
    ok(r.landPlants.some((k) => /Karpotasis beržas \(sodinant ~1,1 m/.test(k)) && r.noteF >= 1, `sklypo sutvarkymo planas: augalų sąrašas su sodinimo ir brandos dydžiu (${r.landPlants.slice(0, 2).join('; ')}), įspėjimų pastabose ${r.noteF}`);
    ok(r.F.includes('crown-house:near') && r.F.includes('roots:near') && r.F.includes('crown-boundary:edge') && !r.F.some((x) => /birch/.test(x)), `įspėjimai (klevas 2 m nuo namo, šermukšnis 1,5 m nuo ribos; beržas toli – be įspėjimų): ${r.F.join(', ')}`);
    ok(r.t02.length === 1 && r.t02.every(([q, t]) => q === 1 && Math.abs(t - 60 * r.mk) < 0.01) && r.t03.length === 1 && Math.abs(r.t03[0][1] - 24.5 * r.mk) < 0.01, `sąmata: liepa AUG-T02 ${r.t02.map((x) => x.join(' vnt. ')).join(' + ')} € ((40 + 20) × ${r.mk} rinka), beržas AUG-T03 ${r.t03.map((x) => x.join(' vnt. ')).join('')} € ((4,5 + 20) × ${r.mk})`);
    ok(r.s07.length === 1 && r.s07[0][0] === 20 && Math.abs(r.s07[0][1] - 180 * r.mk) < 0.01 && r.hedgeQ.plants === 20, `gyvatvorė iš tujų „Smaragd“ 10 m: ${r.s07.map((x) => `${x[0]} vnt. (${x[2]}) ${x[1]} €`).join('')} – tankis iš „gyvatvorei 50–70 cm“`);
    ok(Math.abs(r.card - 60 * r.mk) < 0.01, `katalogo kortelė AUG-T02 ${r.card} € = sąmatos eilutė (60 × ${r.mk} rinka)`);
  }
  // saulės analizė pagal metus (3 × 3 liepos kas 5 m, taškas po vidurine)
  const sun = await pg.evaluate(() => {
    const A = N.App, S = N.Core.site;
    A.newFromTemplate('kompaktiskas-110');
    const p = A.p; p.items = p.items.filter((i) => !N.ITEMS[i.cat].outdoor);
    const sb = N.G.bbox(N.sitePolygon(p)), c0 = [sb.x0 + 700, sb.y1 - 700];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) S.add(p, { kind: 'plant', geom: { t: 'point', pts: [[c0[0] + i * 500, c0[1] + j * 500]] }, cfg: { species: 'AUG-T02' } });
    // savininko sprendimas 2026-12-20: numatytoji šiaurė (šiam šablonui 180) – 4 ląstelių aplink medžio tašką vidurkis, nepriklausantis nuo krypties (žr. b-sodas.js)
    const at = (res) => { let s = 0; for (const dx of [-1, 1]) for (const dy of [-1, 1]) { const c = Math.floor((c0[0] + (dx * res.cell) / 2 - res.x0) / res.cell), r = Math.floor((c0[1] + (dy * res.cell) / 2 - res.y0) / res.cell); s += res.hours[r * res.cols + c]; } return s / 4; };
    const h = (y) => { p.site.time = { year: y }; p._rev++; return at(N.SunHours.compute(p, 172, { cell: 50 })); };
    return { h0: h(0), h20: h(20) };
  });
  ok(sun.h0 > 0 && sun.h20 <= 0.5 * sun.h0, `saulės valandos po liepa grupėje: sodinant ${sun.h0.toFixed(1)} h → po 20 m. ${sun.h20.toFixed(1)} h (lentelės 20 m. dydis)`);
  // skydelis: įspėjimas ir „Pataisyti: perkelti toliau“
  const fix = await pg.evaluate(async () => {
    const A = N.App, S = N.Core.site;
    A.newFromTemplate('kompaktiskas-110'); await new Promise((res) => setTimeout(res, 400));
    const p = A.p, hb = N.houseBBox(p);
    p.items.push({ id: 'near1', level: 0, cat: 'AUG-T01', x: hb.x1 + 200, y: (hb.y0 + hb.y1) / 2, rot: 0 });
    A.commit(); A.setStep && A.setStep('ext'); await new Promise((res) => setTimeout(res, 500));
    const tab = document.querySelector('#pb [data-extab="site"]'); if (tab) tab.click();
    const n0 = S.plantFindings(p).filter((f) => f.item === 'near1').length;
    const i = S.plantFindings(p).findIndex((f) => f.item === 'near1' && f.code === 'roots');
    const btn = document.querySelector(`#pb [data-siteplant="${i}"]`);
    if (btn) btn.click();
    await new Promise((res) => setTimeout(res, 300));
    const it = p.items.find((x) => x.id === 'near1');
    const dist = Math.min(...p.rooms.filter((r) => (r.level || 0) === 0 && !N.isOutdoor(r)).flatMap((r) => r.pts.map((a, k) => N.G.proj(a, r.pts[(k + 1) % r.pts.length], [it.x, it.y]).d)));
    return { n0, btn: !!btn, after: S.plantFindings(p).filter((f) => f.item === 'near1' && f.code === 'roots').length, x: Math.round(dist) };
  });
  ok(fix.btn && fix.n0 >= 2 && fix.after === 0 && fix.x >= 800, `„Pataisyti: perkelti toliau“: klevas dabar ${fix.x} cm nuo namo sienos (lentelė: ≥ 8 m), šaknų įspėjimas ${fix.after ? 'liko' : 'dingo'}`);
  await pg.evaluate(() => { N.App.p.site.time = { year: 10 }; N.App.renderPanel(); N.App.plan.render(); });
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: path.join(OUT, 'b-augalai.png') });
  ok(!errs.length, 'konsolėje klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails.length ? `AUGALAI (GRK-27): ${fails.length} KLAIDOS` : 'AUGALAI (GRK-27): OK (31 rūšis, dydžiai pagal lentelę 3D / plane / PP, saulė, įspėjimai, sąmata)');
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
});
