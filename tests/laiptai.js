/* Laiptai (testuotojo T4, T12, T17): app/js/stairs.js + plan2d.js + d-furn.js + estimate.js.
 * T4: nauji tiesūs laiptai dviaukščiuose šablonuose – H = aukštas + perdanga (N.levelZ skirtumas), 60 ≤ 2h + b ≤ 65,
 *     h ≤ 18,5, b ≥ 25; skydelyje rodomi n, h, b ir tikras aukštis (ne „50 cm“); viršutinėje perdangoje yra anga (3D spindulys).
 * T12: spustelėjus koridoriuje (3 šablonai + „pridėti aukštą“ vienaaukščiame) laiptai išilgai koridoriaus, nekerta sienų ir kitų patalpų.
 * T17: kainų tvarka pagal sudėtingumą tiesūs < L < U, medžiaga (betonas → LAI-02, grafitas → LAI-03).
 * Paleidimas: node tests/laiptai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || path.join(__dirname, 'out-laiptai');
fs.mkdirSync(OUT, { recursive: true });
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(PORT, () => { PORT = srv.address().port; });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.waitForTimeout(2500);

  /** Šablonas → (pasirinktinai pridedamas aukštas) → ištrinami esami laiptai → „Laiptai → Tiesūs“ → spustelėjimas koridoriuje. */
  const place = (tpl, addFloor, cat) => pg.evaluate(async ({ tpl, addFloor, cat }) => {
    const app = N.App, G = N.G;
    app.newFromTemplate(tpl);
    await new Promise((r) => setTimeout(r, 1500));
    const p = app.p;
    if (addFloor) { p.levels.push({ idx: 1, height: 270, slab: 30 }); N.sortLevels(p); app.copyOutline(0, 1); app.commit(); }
    // spustelima ten, kur šablono laiptai stovėjo (laiptinė / holas), o jei jų nebuvo – didžiausiame koridoriuje ar hole
    const old = p.items.find((it) => it.level === 0 && (N.ITEMS[it.cat] || {}).stairs);
    const oldRoom = old && p.rooms.find((r) => r.level === 0 && !N.isOutdoor(r) && G.inPoly([old.x, old.y], r.pts));
    p.items = p.items.filter((it) => !(N.ITEMS[it.cat] || {}).stairs);
    app.setLevel(0); app.commit();
    const area = (r) => Math.abs(G.area(r.pts));
    const cor = oldRoom || p.rooms.filter((r) => r.level === 0 && ['corridor', 'hall'].includes(r.type)).sort((a, b) => (a.type === 'corridor') - (b.type === 'corridor') || area(a) - area(b)).pop();
    const pt = N.labelPoint ? N.labelPoint(cor.pts) : G.centroid(cor.pts);
    app.startPlace(cat || 'stairs-straight');
    app.plan.placeItem(pt, { altKey: false, shiftKey: false });
    const it = p.items.find((x) => (N.ITEMS[x.cat] || {}).stairs);
    await new Promise((r) => setTimeout(r, 1800));
    const g = N.stairGeom(it, p);
    const H = N.levelZ(p, 1) - N.levelZ(p, 0), L0 = N.getLevel(p, 0);
    const clash = N.stairClash(p, it);
    const bbC = G.bbox(cor.pts), corLong = bbC.w >= bbC.h ? 'x' : 'y';
    const a = ((it.rot || 0) * Math.PI) / 180, runDir = Math.abs(Math.sin(a)) > 0.7 ? 'x' : 'y'; // vietinė y ašis (ilgis) plane: (−sin, cos)
    const inRoom = p.rooms.find((r) => r.level === 0 && G.inPoly([it.x, it.y], r.pts));
    // skydelis
    const panel = document.querySelector('#panel') ? document.querySelector('#panel').innerText : document.body.innerText;
    const ih = document.querySelector('#f-ih');
    // anga viršutinėje perdangoje: spindulys žemyn per laiptų centrą ir per kitą 2 aukšto kambario tašką
    const v = app.v3, T = window.THREE;
    v.rebuild();
    const slabs = [];
    v.root.traverse((m) => { if (m.isMesh && m.userData.part === 'slab' && m.userData.level === 1) slabs.push(m); });
    const ray = new T.Raycaster();
    const hitAt = (x, y) => { ray.set(new T.Vector3(x / 100, 50, y / 100), new T.Vector3(0, -1, 0)); return ray.intersectObjects(slabs, false).length > 0; };
    const dm = N.itemDims(it);
    const up = p.rooms.find((r) => r.level === 1 && !N.isOutdoor(r) && G.inPoly([it.x, it.y], r.pts));
    let ctrl = null;
    const upR = p.rooms.filter((r) => r.level === 1 && !N.isOutdoor(r) && r.pts.length >= 3);
    for (const r of upR) {
      const bb = G.bbox(r.pts);
      for (let x = bb.x0 + 40; x < bb.x1 && !ctrl; x += 40) for (let y = bb.y0 + 40; y < bb.y1 && !ctrl; y += 40) if (G.inPoly([x, y], r.pts) && Math.hypot(x - it.x, y - it.y) > Math.max(dm.w, dm.d)) ctrl = [x, y];
      if (ctrl) break;
    }
    // kaina
    const price = N.unitPrice(N.stairPrice(it).id, N.stairPrice(it).mult).t;
    app.select({ kind: 'item', id: it.id });
    return {
      tpl, g, H, Lh: L0.height + L0.slab, it: { x: it.x, y: it.y, rot: it.rot, w: dm.w, d: dm.d }, clash, room: inRoom && inRoom.type, corLong, runDir,
      railPanel: /Turėklai/.test(document.querySelector('#panel').innerText),
      panel: /pakop/.test(panel) && /2h \+ b/.test(panel), ih: ih ? +ih.value : null, holeHit: hitAt(it.x, it.y), ctrlHit: ctrl ? hitAt(ctrl[0], ctrl[1]) : null, up: !!up, slabs: slabs.length, price,
    };
  }, { tpl, addFloor, cat });

  for (const [tpl, addFloor] of [['dviaukstis-180', false], ['vila-220', false], ['kompaktiskas-110', false], ['seimos-100', true]]) {
    const r = await place(tpl, addFloor);
    const g = r.g;
    console.log(`${tpl}${addFloor ? ' (+ aukštas)' : ''}: ${g.n} pak., h ${g.h}, b ${g.b}, 2h+b ${g.rule}, H ${g.H}, ilgis ${r.it.d} cm, plotis ${r.it.w}; vieta (${r.it.x}, ${r.it.y}) ${r.it.rot}° kambaryje „${r.room}“; blogų taškų ${r.clash.bad}/${r.clash.tot}; anga: laiptuose ${r.holeHit ? 'perdanga' : 'nėra perdangos'}, kitur ${r.ctrlHit ? 'perdanga' : '–'}; kaina ${Math.round(r.price)} T`);
    ok(g.H === r.H && r.H === r.Lh, `${tpl}: H = aukštas + perdanga = ${r.Lh} cm (N.levelZ skirtumas ${r.H})`);
    ok(g.rule >= 60 && g.rule <= 65 && g.h <= 18.5 && g.b >= 25 && g.ok, `${tpl}: 2h + b = ${g.rule} cm (60–65), h = ${g.h} ≤ 18,5, b = ${g.b} ≥ 25`);
    ok(r.panel && r.ih === g.H, `${tpl}: skydelyje – pakopos, h, b, 2h + b; „Aukštis“ = ${r.ih} cm (ne 50)`);
    ok(r.clash.bad === 0, `${tpl}: laiptai nekerta sienų, kitų patalpų ir baldų (T12)`);
    ok(r.runDir === r.corLong || r.room !== 'corridor', `${tpl}: laiptai išilgai ${r.room === 'corridor' ? 'koridoriaus' : 'patalpos'} (ilgis ${r.runDir}, koridorius ${r.corLong})`);
    // turėklai (STR 2.02.12 35.3 p., STR 2.02.09 71.1 p.): privalomi > 3 pakopoms, ≥ 0,9 m, atviri šonai aptverti
    const R = g.rail;
    ok(R && R.need && R.h >= 90 && R.rails.length >= 1 && R.guardOk && R.ok && r.railPanel, `${tpl}: turėklai – reikia (${g.n} pak. ≥ ${R && R.minSteps}), ${R && R.h} cm, šonai ${R && R.sides.map((x) => x.id + (x.open ? ' atviras' : ' prie sienos')).join(', ')}, turėklas: ${R && R.rails.join(', ')}; skydelyje „Turėklai“`);
    if (r.up) ok(!r.holeHit && r.ctrlHit === true, `${tpl}: viršutinėje perdangoje virš laiptų – anga (kitur perdanga yra)`);
    else console.log(`  ${tpl}: virš laiptų 2 aukšte kambario nėra – perdangos ten nėra`);
  }
  // ekrano nuotrauka: skydelis ir planas
  await pg.screenshot({ path: path.join(OUT, 'laiptai-skydelis.png') });

  // Turėklai skydelyje (tikri paspaudimai ant pažymėtų laiptų): be turėklų → neatitinka; 80 cm → neatitinka; atvirose pusėse 90 cm → atitinka
  const rs = async () => { await pg.waitForTimeout(300); return pg.evaluate(() => { const it = N.App.selObj(); const R = N.stairGeom(it, N.App.p).rail; const e = N.estimate(N.App.p); const l = e.lines.filter((x) => x.id === 'LAI-04').reduce((s, x) => s + x.qty, 0); return { ok: R.ok, h: R.h, rails: R.rails.join(','), open: R.open.join(','), mode: R.mode, txt: /neatitinka/.test(document.querySelector('#panel').innerText), lai04: Math.round(l * 10) / 10 }; }); };
  const r0 = await rs();
  await pg.click('#pb [data-railsides="none"]'); const rNone = await rs();
  ok(!rNone.ok && rNone.txt && rNone.lai04 === 0, `turėklai: „Be turėklų“ → neatitinka (skydelyje „neatitinka“), sąmatoje turėklų 0 m (buvo ${r0.lai04} m)`);
  await pg.click('#pb [data-railsides="open"]'); await pg.waitForTimeout(200);
  await pg.fill('#f-railh', '80'); await pg.press('#f-railh', 'Tab'); const r80 = await rs();
  ok(!r80.ok && r80.h === 80, `turėklai: aukštis 80 cm < 90 cm → neatitinka`);
  await pg.fill('#f-railh', '90'); await pg.press('#f-railh', 'Tab'); const r90 = await rs();
  ok(r90.ok && r90.h === 90 && r90.rails === r0.rails, `turėklai: 90 cm atvirose pusėse (${r90.rails}) → atitinka`);
  await pg.click('#pb [data-railsides="both"]'); const rBoth = await rs();
  ok(rBoth.ok && rBoth.rails.split(',').length >= 2 && rBoth.lai04 > r90.lai04, `turėklai: abiejose pusėse (${rBoth.rails}) → sąmatoje ${rBoth.lai04} m (> ${r90.lai04} m)`);
  // laisvai stovintys tiesūs laiptai patalpos viduryje: abu šonai atviri, abu aptverti; laiptai prie sienos – vienas
  const free = await pg.evaluate(() => {
    const p = N.App.p, G = N.G, it = N.App.selObj();
    const big = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).sort((a, b) => Math.abs(G.area(b.pts)) - Math.abs(G.area(a.pts)))[0];
    const c = N.labelPoint ? N.labelPoint(big.pts) : G.centroid(big.pts);
    const R = N.stairGeom(Object.assign({}, it, { x: c[0], y: c[1], rot: 0, rail: undefined }), p).rail;
    return { open: R.open.join(','), rails: R.rails.join(','), ok: R.ok, room: big.name, minSteps: N.STAIR_RAIL.minSteps, hMin: N.STAIR_RAIL.hMin };
  });
  ok(free.open === 'left,right' && free.rails === 'left,right' && free.ok && free.minSteps === 4 && free.hMin === 90, `turėklai: laisvai stovintys laiptai („${free.room}“ viduryje) – atviri ${free.open}, aptverti ${free.rails}; riba > 3 pakopos, ≥ 90 cm`);
  await pg.click('#pb [data-railsides="open"]'); await pg.waitForTimeout(300);

  // Šablonų laiptai: visi patogūs (2h + b = 60–65, h ≤ 18,5, b ≥ 25), nekerta sienų, normų klaidų 0, baldų persidengimų nepadaugėjo
  const tpl = await pg.evaluate(async () => {
    const out = [];
    for (const t of N.TEMPLATES) {
      N.App.newFromTemplate(t.id); await new Promise((r) => setTimeout(r, 300));
      const p = N.App.p, st = p.items.filter((i) => (N.ITEMS[i.cat] || {}).stairs);
      if (!st.length) continue;
      const gs = st.map((i) => ({ i, g: N.stairGeom(i, p), clash: N.stairClash ? N.stairClash(p, i).bad : 0 }));
      const errs = N.Norms.check(p).filter((f) => f.severity === 'klaida').map((f) => f.title);
      const coll = N.FurnCheck ? p.levels.flatMap((l) => N.FurnCheck.run(p, l.idx)).filter((x) => x.kind === 'item' && /laipt/i.test(x.msg || '')).length : 0;
      out.push({ t: t.id, st: gs.map(({ i, g, clash }) => `${i.cat.replace('stairs-', '')} ${g.n}×${g.h}/${g.b} (${g.rule}) ${g.ok ? 'ok' : 'NETINKA'}${clash ? ' kerta ' + clash : ''}`), ok: gs.every((x) => x.g.ok && !x.clash), errs, coll });
    }
    return out;
  });
  tpl.forEach((x) => console.log(`  ${x.t.padEnd(20)} ${x.st.join(' | ')}${x.errs.length ? ' · klaidos: ' + x.errs.join('; ') : ''}`));
  ok(tpl.length >= 12 && tpl.every((x) => x.ok), `šablonų su laiptais ${tpl.length}: visi laiptai patogūs ir nekerta sienų${tpl.filter((x) => !x.ok).map((x) => ' – ' + x.t).join('')}`);
  ok(tpl.every((x) => !x.errs.length && !x.coll), `šablonuose su laiptais normų klaidų 0, baldai su laiptais nepersidengia${tpl.filter((x) => x.errs.length || x.coll).map((x) => ' – ' + x.t + ': ' + x.errs.join('; ')).join('')}`);

  // T17: kainų tvarka
  const pr = await pg.evaluate(() => {
    const k = (cat, color) => { const it = { cat, color }; const s = N.stairPrice(it); return { id: s.id, t: Math.round(N.unitPrice(s.id, s.mult).t) }; };
    const def = (cat) => k(cat, N.ITEMS[cat].colors[0][0]);
    return { straight: def('stairs-straight'), L: def('stairs-l'), U: def('stairs-u'), spiral: def('stairs-spiral'), Ubeton: k('stairs-u', '#8f8c88'), Sgraf: k('stairs-straight', '#3b3f45'),
      rows: ['LAI-01', 'LAI-02', 'LAI-03'].map((id) => id + ' ' + (N.PRICES[id] || {}).name + ' ' + Math.round(N.unitPrice(id, 1).t)) };
  });
  console.log('Kainos:', JSON.stringify(pr));
  ok(pr.straight.t < pr.L.t && pr.L.t < pr.U.t, `T17: tiesūs ${pr.straight.t} < L ${pr.L.t} < U ${pr.U.t} T (numatyta medžiaga – ąžuolas, ${pr.straight.id})`);
  ok(pr.Ubeton.id === 'LAI-02' && pr.Sgraf.id === 'LAI-03', `T17: betoniniai → LAI-02 (${pr.Ubeton.t} T), metaliniai (grafitas) → LAI-03 (${pr.Sgraf.t} T)`);
  // sąmata: laiptų eilutė su ta pačia kaina ir turėklų ilgiu pagal nuolydį
  const est = await pg.evaluate(() => { const e = N.estimate(N.App.p); const ls = (e.lines || e.items || []).filter((l) => /^LAI-/.test(l.id)); return ls.map((l) => [l.id, l.qty, Math.round(l.t)]); }).catch((e) => 'ERR ' + e.message);
  console.log('Sąmata:', JSON.stringify(est));
  ok(Array.isArray(est) && est.some((l) => l[0] === 'LAI-04' && l[1] > 4), 'sąmatoje turėklų ilgis pagal laiptų nuolydį (> 4 m)');

  const real = errs.filter((e) => !/GPU stall|swiftshader|Automatic fallback/i.test(e));
  ok(!real.length, 'konsolėje klaidų nėra' + (real.length ? ': ' + real.slice(0, 3).join(' | ') : ''));
  console.log(fails.length ? `LAIPTAI: ${fails.length} KLAIDOS` : 'LAIPTAI: OK');
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
