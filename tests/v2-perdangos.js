/* V2-E5 (agentas S1): perdangos kaip objektai ir atramos.
   1) D.slabs (N.Core.Structure.derive) visuose 29 šablonuose: kiekviena pjūviuose rodoma perdanga turi sąmatos eilutę – tarpaukštinė
      (kaip iki šiol), viršutinio aukšto lubų perdanga (po šlaitiniu stogu be pastogės), plokščio stogo g/b plokštė, žemesnio aukšto dalis be
      aukštesnio aukšto; pastogės lubos (sąvaržos) – be perdangos eilutės; kiekis = plotas iki sienų ašių (core/areas.js); kaina – PriceBook;
      betono, armatūros (medienos) kiekiai ir tarpatramio būsena;
   2) sijos ir kolonos 3D (parts3d/b2-struct.js) ir medžiagų žiniaraštyje (SIJ-01 – plieno kg pagal profilį, KOL-01 – vamzdis, padinis pamatas);
      plokščio stogo plokštė – monolito medžiagos (betonas, armatūra, klojiniai); perdanga pagal stogo dalį (šlaitinis – lubos, plokščias – monolitas);
      sija / kolona pasirenkama plane ir 3D, savybių skydelis (profilis, ilgis, kg, kaina iš PriceBook), profilio keitimas → 3D ir sąmata, šalinimas;
      I8 „Konstrukcinė logika“: sija tempiama plane (galai vėl ant laikančių sienų), padiniai pamatai po kolonomis (pamatų planas, pjūvis, 3D),
      konstrukcijų schema (DR.kinds.struct: laikančios sienos, perdangos kryptis ir tarpatramiai, sijos, kolonos);
   3) generatorius: dviejų aukštų variantai be „Laikanti siena be atramos apačioje“ ir be „Tarpatramis > …“ (N.Core.Structure.auto),
      palyginimui – tie patys variantai be auto turi tokių radinių.
   Paleidimas: node tests/v2-perdangos.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = [];
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
const CASE = `(() => {
  const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const p = N.newProject('V2-E5 atvejis');
  [['r1', 'living', 'Svetainė', R(0, 0, 700, 420)], ['r2', 'bedroom', 'Miegamasis', R(700, 0, 1180, 420)], ['r3', 'kids', 'Vaikų kambarys', R(1180, 0, 1660, 420)],
   ['r4', 'corridor', 'Koridorius', R(0, 420, 1660, 570)], ['r5', 'hall', 'Prieškambaris', R(0, 570, 500, 1000)], ['r6', 'bath', 'Vonia', R(500, 570, 900, 1000)], ['r7', 'kitchen', 'Virtuvė', R(900, 570, 1660, 1000)]]
    .forEach(([id, type, name, pts]) => p.rooms.push({ id, level: 0, type, name, pts }));
  return N.normalize(p);
})()`;
const PROGS2 = [
  { area: [140, 170], bed: 4, bath: 2, storeys: '2', garage: 1, office: true, style: 'modern' },
  { area: [160, 190], bed: 5, bath: 3, storeys: '2', garage: 2, office: true, style: 'classic' },
  { area: [120, 135], bed: 3, bath: 2, storeys: '2', style: 'modern', plot: { w: 20, d: 30, reg: { cover: 25, line: 6 } } },
  { area: [170, 200], bed: 4, bath: 3, storeys: '2', office: true, style: 'scandi' },
];

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  await pg.waitForFunction(() => window.N && N.App && N.Core && N.Core.Structure && N.Core.Structure.derive, null, { timeout: 30000 });

  // 1. D.slabs ir sąmata
  const T = await pg.evaluate(() => N.TEMPLATES.map((tp) => {
    const p = N.normalize(tp.build()), D = N.Core.Structure.derive(p).slabs, e = N.estimate(p);
    const per = e.lines.filter((l) => /^PER-0[12]$/.test(l.id));
    const att = N.Attic && N.Attic.info(p);
    const lv = p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length);
    const top = Math.max(...lv);
    const A = (i) => N.Core.areas.levelArea(p, i).axis;
    const nonMid = D.filter((d) => d.kind !== 'mid');
    // kiekviena ne tarpaukštinė perdanga – atskira eilutė su tuo pačiu kiekiu ir pagrindimu
    const matched = nonMid.filter((d) => per.some((l) => Math.abs(l.qty - +d.area.toFixed(1)) < 0.051 && l.level === d.li && l.b && /plotas iki sienų ašių/.test(l.b.f)));
    const pb = per.every((l) => { const u = N.Core.PriceBook.unit(l.id, l.mult || 1); return Math.abs(l.t - (u.m + u.d) * l.qty) < 0.5; });
    return {
      id: tp.id, kinds: D.map((d) => d.kind + d.li).join(','), nonMid: nonMid.length, matched: matched.length, perQty: +per.reduce((s, l) => s + l.qty, 0).toFixed(1), dQty: +D.reduce((s, d) => s + +d.area.toFixed(1), 0).toFixed(1),
      topOk: att && att.li === top ? !D.some((d) => d.li === top && d.kind !== 'mid') : D.some((d) => d.li === top && (d.kind === 'top' || d.kind === 'roof') && Math.abs(d.area - A(top)) < 0.06),
      roof: D.filter((d) => d.kind === 'roof').map((d) => d.code).join(','), flat: !!(N.ROOF_TYPES[p.roof.type] || {}).flat,
      fields: D.every((d) => d.tMm > 0 && (d.code === 'PER-01' ? d.concrete > 0 && d.rebarKg > 0 : d.timberM3 > 0) && typeof d.ok === 'boolean'), pb, total: Math.round(e.total),
    };
  }));
  chk(T.length === 29 && T.every((x) => x.topOk), '29 šablonai: viršutinio aukšto perdanga (lubos ar plokščio stogo plokštė) yra D.slabs, kai aukštas – ne pastogė; pastogėje – nėra', T.filter((x) => !x.topOk).map((x) => x.id).join(', '));
  chk(T.every((x) => x.matched === x.nonMid && Math.abs(x.perQty - x.dQty) < 0.051), 'kiekviena perdanga – sąmatos eilutė (PER-01/02), Σ eilučių m² = Σ D.slabs m²', T.filter((x) => x.matched !== x.nonMid || Math.abs(x.perQty - x.dQty) >= 0.051).map((x) => `${x.id} ${x.matched}/${x.nonMid} ${x.perQty}/${x.dQty}`).join('; '));
  chk(T.filter((x) => x.flat).every((x) => /PER-01/.test(x.roof)), 'plokščias stogas – g/b plokštė PER-01', T.filter((x) => x.flat).map((x) => x.id + ':' + x.roof).join(', '));
  chk(T.every((x) => x.fields && x.pb), 'D.slabs: storis, betonas ir armatūra (medinei – mediena), tarpatramio būsena; kaina = PriceBook × kiekis', T.filter((x) => !x.fields || !x.pb).map((x) => x.id).join(', '));
  const PER02 = await pg.evaluate(() => { const p = N.normalize(N.TEMPLATES.find((t) => t.id === 'seimos-100').build()); p.exterior.slabType = 'PER-02'; p._rev++; const d = N.Core.Structure.derive(p).slabs[0]; return { code: d.code, timber: d.timberM3, ok: d.ok, line: N.estimate(p).lines.some((l) => l.id === 'PER-02' && /lubos virš/.test(l.name)) }; });
  chk(PER02.code === 'PER-02' && PER02.timber > 0 && PER02.line, 'medinė perdanga PER-02: viršutinio aukšto lubos – PER-02 eilutė, medienos m³', PER02);

  // 2. sijos ir kolonos: 3D ir medžiagų žiniaraštis
  await pg.evaluate(async (CASE) => { const A = N.App; A.setProject(eval(CASE), true); if (A.showStart) A.showStart(false); await new Promise((r) => setTimeout(r, 400)); }, CASE);
  const s3 = await pg.evaluate(async () => {
    const A = N.App, S = N.Core.Structure, f = S.findings(A.p).find((x) => x.code === 'str-span');
    const pr = S.proposals(A.p, f).find((x) => x.k === 'col');
    S.applyOps(A.p, pr.ops); S.last3d = null; A.commit();
    await new Promise((r) => setTimeout(r, 1800));
    let parts = { beam: 0, column: 0 };
    if (A.v3 && A.v3.root) A.v3.root.traverse((o) => { if (o.userData && (o.userData.part === 'beam' || o.userData.part === 'column')) parts[o.userData.part]++; });
    const bom = N.BOM(A.p), get = (n) => (bom.find((x) => x.name === n) || {}).raw || 0;
    const beams = S.allBeams(A.p), cols = S.allCols(A.p);
    const kgExp = beams.reduce((s, x) => s + (N.G.dist(x.a, x.b) / 100) * S.beamRow(x).kgm, 0);
    return { has3d: !!A.v3, last: S.last3d, parts, nb: beams.length, nc: cols.length, kg: get('Plieninis profilis HEB (S355), gruntuotas'), kgExp, tube: get('Plieninis vamzdis □100×100×5 (S355)'), padC: get('Betonas C25/30 (padinis pamatas)') };
  });
  chk(!s3.has3d || (s3.last && s3.last.beams === s3.nb && s3.last.cols === s3.nc && s3.parts.beam >= 1 && s3.parts.column >= 1), `3D: sijos ${s3.last && s3.last.beams}/${s3.nb}, kolonos ${s3.last && s3.last.cols}/${s3.nc} (scenos tinkleliai: sijų ${s3.parts.beam}, kolonų ${s3.parts.column})`, s3);
  chk(Math.abs(s3.kg - s3.kgExp) < 0.5 && Math.abs(s3.tube - 2.9 * s3.nc) < 0.01 && s3.padC > 0, `medžiagų žiniaraštis: plienas HEB ${s3.kg.toFixed(1)} kg = Σ ilgis × kg/m ${s3.kgExp.toFixed(1)}; vamzdis ${s3.tube.toFixed(1)} m (${s3.nc} kol.), padinių pamatų betonas ${s3.padC.toFixed(2)} m³`);
  const mono = await pg.evaluate(() => { const p = N.normalize(N.TEMPLATES.find((t) => t.id === 'zalias-130').build()); const e = N.estimate(p), l = e.lines.find((x) => x.id === 'PER-01' && x.tag === 'mono'); const bom = N.BOM(p, e); const row = bom.find((x) => x.name === 'Kanalinės perdangos plokštės'); return { line: !!l, qty: l && l.qty, hollow: row ? row.raw : 0, conc: (bom.find((x) => x.name === 'Betonas C25/30') || {}).from || '' }; });
  chk(mono.line && mono.hollow === 0 && /PER-01/.test(mono.conc), 'plokščio stogo plokštė – monolitas: žiniaraštyje betonas, armatūra, klojiniai (ne kanalinės plokštės)', mono);

  // 2b. perdanga pagal stogo dalį: žemesnio aukšto dalis po atskiru šlaitiniu stogu – lubų perdanga (projekto tipas), po plokščiu – PER-01 monolitas
  const RP = await pg.evaluate(() => {
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const mk = (type, slabType) => {
      const p = N.newProject('Dalis');
      p.levels.push({ idx: 1, height: 270, slab: 30 });
      p.rooms.push({ id: 'a', level: 0, type: 'living', name: 'Svetainė', pts: R(0, 0, 900, 700) }, { id: 'g', level: 0, type: 'garage', name: 'Garažas', pts: R(900, 0, 1500, 700) }, { id: 'b', level: 1, type: 'bedroom', name: 'Miegamasis', pts: R(0, 0, 900, 700) });
      if (type) p.roofs = [{ id: 'rg', type, pitch: type === 'flat' ? 2 : 30, rooms: ['g'] }];
      if (slabType) p.exterior.slabType = slabType;
      const q = N.normalize(p), D = N.Core.Structure.derive(q).slabs.filter((d) => d.kind === 'part'), e = N.estimate(q);
      return { parts: D.map((d) => ({ cover: d.cover, code: d.code, mono: d.mono, area: +d.area.toFixed(1) })), lines: e.lines.filter((l) => /dalis be aukštesnio/.test(l.name)).map((l) => ({ id: l.id, qty: l.qty, tag: l.tag, name: l.name })) };
    };
    const tpl = N.normalize(N.TEMPLATES.find((t) => t.id === 'su-garazu-120').build()), Dt = N.Core.Structure.derive(tpl).slabs;
    return { pitched: mk('gable', 'PER-02'), flat: mk('flat', 'PER-02'), none: mk(null, 'PER-02'), tpl: Dt.map((d) => d.kind + ':' + d.code + ':' + d.area.toFixed(1)) };
  });
  const pp = RP.pitched.parts, fp = RP.flat.parts, np = RP.none.parts;
  chk(pp.length === 1 && pp[0].cover === 'pitched' && pp[0].code === 'PER-02' && Math.abs(pp[0].area - 42) < 0.2 && RP.pitched.lines.length === 1 && RP.pitched.lines[0].id === 'PER-02' && !RP.pitched.lines[0].tag,
    'žemesnio aukšto dalis po atskiru šlaitiniu stogu – lubų perdanga projekto tipo (PER-02), be monolito žymos', RP.pitched);
  chk(fp.length === 1 && fp[0].cover === 'flat' && fp[0].code === 'PER-01' && fp[0].mono && RP.flat.lines[0].tag === 'mono' && /plokščiu stogu/.test(RP.flat.lines[0].name),
    'po atskiru plokščiu stogu – PER-01 monolitinė plokštė (žiniaraštyje – monolitas)', RP.flat);
  chk(np.length === 1 && np[0].cover === 'flat' && np[0].code === 'PER-01', 'atvira dalis be atskiro stogo (plokščias stogas ar terasa, N.RoofGeo.exposed) – PER-01 monolitas', RP.none);
  chk(RP.tpl.length === 1 && /^top:PER-01/.test(RP.tpl[0]), 'su-garazu-120: garažo atskiras dvišlaitis – lubų perdanga kartu su pagrindiniu stogu (kiekis nepakito, auksiniai vaizdai 29/29)', RP.tpl);

  // 2c. sija ir kolona – pasirenkamos plane ir 3D, savybių skydelis, profilio keitimas (3D ir sąmata), šalinimas
  await pg.evaluate(async () => { const A = N.App; A.setStep('plan'); A.select(null); await new Promise((r) => setTimeout(r, 300)); });
  const pt = await pg.evaluate(() => {
    const el = document.querySelector('#svg line[data-k="sup"]');
    if (!el) return null;
    const M = el.getScreenCTM(), x1 = +el.getAttribute('x1'), y1 = +el.getAttribute('y1'), x2 = +el.getAttribute('x2'), y2 = +el.getAttribute('y2');
    const x = x1 + (x2 - x1) * 0.13, y = y1 + (y2 - y1) * 0.13;
    return { x: M.a * x + M.c * y + M.e, y: M.b * x + M.d * y + M.f, id: el.dataset.id, n: document.querySelectorAll('#svg [data-k="sup"]').length };
  });
  if (pt) { await pg.mouse.click(pt.x, pt.y); await pg.waitForTimeout(400); }
  const sp = await pg.evaluate(async (id) => {
    const A = N.App, S = N.Core.Structure, x = A.p.supports.find((q) => q.id === id);
    const panel = (document.getElementById('pb') || {}).innerText || '';
    const I = N.Span.supInfo(A.p, x), u = N.Core.PriceBook.unit(I.code, I.mult);
    const r = { sel: A.sel, panelOk: /Sija S-1/.test(panel) && /Profilis/.test(panel) && /Ilgis/.test(panel) && /kg/.test(panel) && /Kaina/.test(panel) && !!document.getElementById('f-supprod'), price: I.price, priceExp: u.t * I.qty };
    const line0 = A.est().lines.filter((l) => l.id === 'SIJ-01').reduce((s, l) => s + l.t, 0), u0 = A.hist.u.length, t0 = A.est().total;
    // stipresnis profilis nei pasiūlytas (K3: kolonos ties sienomis – pasiūlymo profilis gali būti didesnis nei HEB 200)
    const selEl = document.getElementById('f-supprod'), opts = [...selEl.options].map((o) => o.value).filter((v) => /^HEB/.test(v)), cur = x.product;
    r.target = opts.find((v) => +v.slice(3) > +String(cur).replace(/\D/g, '')) || 'HEB300'; r.cur = cur;
    selEl.value = r.target; selEl.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((res) => setTimeout(res, 1500));
    let h3 = null, pick = null; if (A.v3 && A.v3.root) A.v3.root.traverse((o) => { if (o.userData && o.userData.pick && o.userData.pick.id === id) { h3 = o.geometry.parameters.height; pick = o.userData.pick; } });
    const line1 = A.est().lines.filter((l) => l.id === 'SIJ-01').reduce((s, l) => s + l.t, 0);
    Object.assign(r, { prod: A.p.supports.find((q) => q.id === id).product, steps: A.hist.u.length - u0, dLine: Math.round(line1 - line0), dTot: Math.round(A.est().total - t0), h3, pick, has3d: !!A.v3 });
    // per silpnas profilis → GRK-14 radinys str-beam
    const sel2 = document.getElementById('f-supprod'); sel2.value = 'HEB160'; sel2.dispatchEvent(new Event('change', { bubbles: true })); // skydelis perpieštas – naujas elementas await new Promise((res) => setTimeout(res, 300));
    r.weak = N.Norms.check(A.p).filter((f) => f.code === 'str-beam').map((f) => f.title);
    A.undo(); await new Promise((res) => setTimeout(res, 300));
    // 3D pasirinkimas (kaip spustelėjus 3D vaizde): A.pick3d → pažymėta ir aukštas
    A.select(null); A.pick3d({ kind: 'support', id });
    r.pick3d = A.sel && A.sel.kind === 'support' && A.sel.id === id && (!A.v3 || (A.v3.sel && A.v3.sel.id === id));
    // šalinimas: sija su kolonomis, vienas žingsnis
    const nb = S.allBeams(A.p).length, nc = S.allCols(A.p).length, u1 = A.hist.u.length;
    A.deleteSel(); await new Promise((res) => setTimeout(res, 200));
    r.del = { beams: nb - S.allBeams(A.p).length, cols: nc - S.allCols(A.p).length, steps: A.hist.u.length - u1, est: A.est().lines.filter((l) => /^(SIJ|KOL)/.test(l.id)).length };
    return r;
  }, pt && pt.id);
  chk(pt && sp.sel && sp.sel.kind === 'support' && sp.sel.id === pt.id && sp.panelOk && Math.abs(sp.price - sp.priceExp) < 0.01, `plane spustelėjus siją – pažymėta, skydelyje profilis, ilgis, tarpatramis, kg ir kaina (PriceBook ${Math.round(sp.price)} €)`, { sel: sp.sel, panelOk: sp.panelOk });
  chk(sp.prod === sp.target && sp.steps === 1 && sp.dLine > 0 && sp.dTot >= sp.dLine && (!sp.has3d || Math.abs(sp.h3 - +sp.target.slice(3) / 1000) < 1e-6), `profilio keitimas į stipresnį (${sp.target}): 1 atšaukimo žingsnis, SIJ-01 +${sp.dLine} € (iš viso su priedais +${sp.dTot} €), 3D sijos aukštis ${sp.h3} m`, sp);
  chk(sp.weak.length === 1 && (!sp.has3d || (sp.pick && sp.pick.kind === 'support')) && sp.pick3d, 'per silpnas profilis (HEB 160) – radinys „Sijos S-1 profilis per silpnas“; 3D tinklelis pasirenkamas (pick: support), A.pick3d pažymi', { weak: sp.weak, pick: sp.pick, pick3d: sp.pick3d });
  chk(sp.del.beams === 1 && sp.del.cols >= 1 && sp.del.steps === 1 && sp.del.est === 0, `šalinimas: sija ir ${sp.del.cols} jos kolonos – vienas žingsnis, sąmatoje SIJ/KOL neliko`, sp.del);

  // 2d. I8 „Konstrukcinė logika“: tempimas plane, padiniai pamatai iš modelio, konstrukcijų schema
  await pg.evaluate(async (CASE) => {
    const A = N.App; A.setProject(eval(CASE), true); if (A.showStart) A.showStart(false); A.setStep('plan');
    await new Promise((r) => setTimeout(r, 300));
    const S = N.Core.Structure, f = S.findings(A.p).find((x) => x.code === 'str-span'), pr = S.proposals(A.p, f).find((x) => x.k === 'col');
    S.applyOps(A.p, pr.ops); S.last3d = null; A.commit(); await new Promise((r) => setTimeout(r, 1500));
  }, CASE);
  const dr0 = await pg.evaluate(() => {
    const el = document.querySelector('#svg line[data-k="sup"]'), M = el.getScreenCTM(), x1 = +el.getAttribute('x1'), y1 = +el.getAttribute('y1'), x2 = +el.getAttribute('x2'), y2 = +el.getAttribute('y2');
    const P = (x, y) => [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f], x = x1 + (x2 - x1) * 0.13, y = y1 + (y2 - y1) * 0.13;
    return { from: P(x, y), to: P(x, y + 70), u0: N.App.hist.u.length, b0: N.App.p.supports.find((q) => q.kind === 'beam').a[1] };
  });
  // E1.4: vienu paspaudimu niekas nejuda – sija pirma aktyvuojama dukart paspaudus
  await pg.mouse.dblclick(...dr0.from); await pg.waitForTimeout(600);
  dr0.u0 = await pg.evaluate(() => N.App.hist.u.length);
  await pg.mouse.move(...dr0.from); await pg.mouse.down(); await pg.mouse.move(dr0.to[0], dr0.to[1], { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(600);
  const dr = await pg.evaluate(async (b0) => {
    const A = N.App, S = N.Core.Structure, b = A.p.supports.find((q) => q.kind === 'beam'), C = S.allCols(A.p);
    const onBeam = C.every((c) => N.G.proj(b.a, b.b, [c.x, c.y]).d < 1);
    const ends = [b.a, b.b].every((q) => N.bearingWalls(A.p, 0).some((w) => N.G.proj(w.a, w.b, q).d < 1));
    // pamatai iš modelio: padiniai pamatai po apatinėmis kolonomis – pamatų plane, pjūvyje, 3D
    const pads = S.pads(A.p), fp = N.Drawings.contentSVG(A.p, 'found', 0, { S: 100 }).info.pads;
    const sec = N.Drawings.sheetSVG(A.p, 'sect', { name: 'A', axis: 'y', pos: (C[1] || C[0] || { x: 350 }).x } /* K3: kolonos tik ties sienomis – jų gali būti 1 */, {}).svg;
    let pad3 = 0; if (A.v3 && A.v3.root) A.v3.root.traverse((o) => { if (o.userData && o.userData.part === 'pad') pad3++; });
    // konstrukcijų schema (brėžinių lapas K-11)
    const K = N.Drawings.kinds.struct, list = K.list(A.p), sh = N.Drawings.sheetSVG(A.p, 'struct', 0, {});
    const tpl = N.TEMPLATES.map((t) => { const p = N.normalize(t.build()); try { return K.list(p).every((li) => N.Drawings.sheetSVG(p, 'struct', li, {}).info.struct.arrows > 0); } catch (e) { return false; } });
    const sheets = N.Drawings.sheetList(A.p).filter((x) => x.kind === 'struct').length;
    return { moved: b.a[1] - b0, steps: A.hist.u.length, span: S.findings(A.p).filter((x) => x.code === 'str-span').length, dirInfo: S.findings(A.p).filter((x) => x.code === 'str-dir').length, onBeam, ends, pads: pads.length, fp, cols: C.filter((c) => !C.some((d) => d !== c && d.level < c.level && d.x === c.x && d.y === c.y)).length, secPad: (sec.match(/pat-conc/g) || []).length, pad3, has3d: !!A.v3,
      list, info: sh.info.struct, sheetLbl: /S-1 HEB/.test(sh.svg) && /L = /.test(sh.svg), tplOk: tpl.filter(Boolean).length, sheets };
  }, dr0.b0);
  chk(dr.moved !== 0 && dr.steps - dr0.u0 === 1 && dr.ends && dr.onBeam && dr.span === 0, `sija tempiama plane: pastumta ${dr.moved} cm, galai vėl ant laikančių sienų, kolonos ant sijos, vienas atšaukimo žingsnis, tarpatramio įspėjimo nėra`, dr);
  chk(dr.pads === dr.cols && dr.fp === dr.pads && (!dr.has3d || dr.pad3 === dr.pads) && dr.secPad > 0, `pamatai iš modelio: padiniai pamatai po ${dr.pads} apatinėmis kolonomis – pamatų plane ${dr.fp}, 3D ${dr.pad3}, pjūvyje`, dr);
  chk(dr.list.length === 1 && dr.info && dr.info.bearing >= 4 && dr.info.arrows > 0 && dr.info.over === 0 && dr.sheetLbl && dr.sheets === 1 && dr.tplOk === 29, `konstrukcijų schema K-11: laikančios sienos ${dr.info && dr.info.bearing}, pertvaros ${dr.info && dr.info.partitions}, perdangos kryptis ir tarpatramiai (${dr.info && dr.info.arrows} rodyklės, virš ribos ${dr.info && dr.info.over}), sijos ir kolonos; lapas yra visuose 29 šablonuose`, dr.info);

  // 2e. įrankiai „Sija“ ir „Kolona“, plokščių kryptis patalpoje, padinio pamato eilutė (KOL-02) tik po apatine kolona
  await pg.evaluate(async (CASE) => { const A = N.App; A.setProject(eval(CASE), true); if (A.showStart) A.showStart(false); A.setStep('plan'); await new Promise((r) => setTimeout(r, 300)); A.setTool('beam'); }, CASE);
  const toScr = (x, y) => pg.evaluate(([x, y]) => { const m = document.querySelector('#svg polygon[data-k="r"]').getScreenCTM(); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; }, [x, y]);
  const pB = await toScr(553, 700);
  await pg.keyboard.down('Shift'); await pg.mouse.click(pB[0], pB[1]); await pg.keyboard.up('Shift'); await pg.waitForTimeout(400);
  const tb = await pg.evaluate(() => { const A = N.App, S = N.Core.Structure, b = S.allBeams(A.p)[0]; return { n: S.allBeams(A.p).length, b: b && { a: b.a, b: b.b, prod: b.product, clear: b.clear, slab: b.slab }, u: A.hist.u.length, ends: b && [b.a, b.b].every((q) => N.bearingWalls(A.p, 0).some((w) => N.G.proj(w.a, w.b, q).d < 1)), tools: [...document.querySelectorAll('#dock [data-tool]')].map((x) => x.dataset.tool) }; });
  chk(tb.n === 1 && tb.ends && tb.b.slab === 'manual' && tb.u === 1 && tb.tools.includes('beam') && tb.tools.includes('column'), `įrankis „Sija“ (Shift – skersai ilgosios krypties): ${tb.b && tb.b.prod}, L = ${tb.b && tb.b.clear / 100} m, galai ant laikančių sienų, vienas žingsnis`, tb);
  await pg.evaluate(() => N.App.setTool('column'));
  const pC = await pg.evaluate(() => { const b = N.Core.Structure.allBeams(N.App.p)[0]; return [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2 + 4]; });
  const pc = await toScr(pC[0], pC[1]); await pg.mouse.click(pc[0], pc[1]); await pg.waitForTimeout(400);
  const tc = await pg.evaluate(() => { const A = N.App, S = N.Core.Structure, e = A.est(), q = (id) => e.lines.filter((l) => l.id === id).reduce((s, l) => s + l.qty, 0); const c = S.allCols(A.p)[0], b = S.allBeams(A.p)[0]; return { cols: S.allCols(A.p).length, onBeam: c && N.G.proj(b.a, b.b, [c.x, c.y]).d < 1, u: A.hist.u.length, kol1: q('KOL-01'), kol2: q('KOL-02'), pads: S.pads(A.p).length }; });
  chk(tc.cols === 1 && tc.onBeam && tc.u === 2 && tc.kol1 === 1 && tc.kol2 === 1 && tc.pads === 1, 'įrankis „Kolona“: spustelėjus ant sijos – kolona ant jos ašies, vienas žingsnis; sąmatoje KOL-01 1 vnt. ir padinis pamatas KOL-02 1 vnt.', tc);
  // plokščių kryptis: visos patalpos „išilgai x“ → tarpatramis matuojamas ilgąja kryptimi (16,2 m); atgal „automatiškai“ – 9,6 m
  const sd = await pg.evaluate(async () => {
    const A = N.App, S = N.Core.Structure; A.p.supports = []; A.commit();
    const sp = () => S.findings(A.p).filter((f) => f.code === 'str-span').map((f) => f.val); // TIKSLUMAS T44/T67/T75: findings() grąžina ir str-thick, str-dir, str-nosupport
    const v0 = sp();
    const r = A.p.rooms.find((x) => x.id === 'r4'); A.setTool('select'); A.select({ kind: 'room', id: r.id });
    await new Promise((res) => setTimeout(res, 200));
    const sel = document.getElementById('f-slabdir'), opts = sel ? [...sel.options].map((o) => o.value) : [];
    A.p.rooms.forEach((q) => { q.slabDir = 'x'; }); A.commit();
    const v1 = sp(), arrows = N.Drawings.sheetSVG(A.p, 'struct', 0, {}).svg.match(/L = 16,2 m/g);
    A.p.rooms.forEach((q) => { delete q.slabDir; }); A.commit();
    return { v0, v1, v2: sp(), opts, arrows: arrows ? arrows.length : 0 };
  });
  chk(sd.v0[0] === '9,6 m' && sd.v1[0] === '16,2 m' && sd.v2[0] === '9,6 m' && sd.opts.join() === 'auto,x,y' && sd.arrows > 0, 'plokščių kryptis patalpoje (skydelis „Perdanga virš patalpos“): „išilgai x“ – tarpatramis 16,2 m ir schemoje rodyklės išilgai, „automatiškai“ – 9,6 m', sd);
  // sukrautos kolonos: dviejų aukštų šablone kolonos virš aukšto – iki pamato; KOL-02 tik po apatinėmis
  const st = await pg.evaluate(() => {
    // K3: šablonas – be iš anksto apskaičiuotų atramų (N.TPL_BASE_FIX), kad perdangos laukas ir pasiūlymas „sija su kolonomis“ būtų
    const f0 = N.TPL_BASE_FIX; N.TPL_BASE_FIX = Object.assign({}, f0); delete N.TPL_BASE_FIX['kompaktiskas-110'];
    let p; try { p = N.normalize(N.TEMPLATES.find((t) => t.id === 'kompaktiskas-110').build()); } finally { N.TPL_BASE_FIX = f0; }
    const S = N.Core.Structure;
    const f = S.findings(p).find((x) => x.level === 1 && x.code === 'str-span'), pr = f && S.proposals(p, f).find((x) => x.k === 'col');
    if (!pr) return { none: true };
    S.applyOps(p, pr.ops);
    const e = N.estimate(p), q = (id) => e.lines.filter((l) => l.id === id).reduce((s, l) => s + l.qty, 0), C = S.allCols(p);
    return { cols: C.length, up: C.filter((c) => c.level === 1).length, low: C.filter((c) => c.level === 0).length, kol1: q('KOL-01'), kol2: q('KOL-02'), pads: S.pads(p).length, foundPads: N.Drawings.contentSVG(p, 'found', 0, { S: 100 }).info.pads };
  });
  chk(!st.none && st.low >= 1 && st.kol1 === st.cols && st.kol2 === st.pads && st.pads === st.low && st.pads < st.cols && st.foundPads === st.pads, `sukrautos kolonos (kompaktiskas-110, lubų perdanga): kolonų ${st.cols} (${st.up} viršuje + ${st.low} apačioje), KOL-01 ${st.kol1} vnt., padinių pamatų KOL-02 ${st.kol2} – tik po apatinėmis`, st);

  // 2f. T77: viršutinio aukšto lubos – numatyta g/b plokštė (29 šablonai); pasirinktinai medinės sijos su šiltinimu (aukšto skydelis)
  const T77a = await pg.evaluate(() => N.TEMPLATES.map((tp) => { const p = N.normalize(tp.build()), D = N.Core.Structure.derive(p).slabs.filter((d) => d.kind === 'top'), e = N.estimate(p);
    return { id: tp.id, top: D.length, rc: D.every((d) => d.code === 'PER-01'), ceil: p.levels.some((l) => l.ceil), per3: e.lines.some((l) => l.id === 'PER-03') }; }));
  chk(T77a.every((x) => x.rc && !x.ceil && !x.per3) && T77a.filter((x) => x.top).length >= 20, `T77: numatytai viršutinio aukšto lubos – g/b plokštė (PER-01) visuose ${T77a.filter((x) => x.top).length} šablonuose su lubų perdanga; medinių (PER-03) nėra`, T77a.filter((x) => !x.rc || x.ceil || x.per3).map((x) => x.id).join(', '));
  await pg.evaluate(async () => { const A = N.App; A.setProject(N.normalize(N.TEMPLATES.find((t) => t.id === 'seimos-100').build()), true); if (A.showStart) A.showStart(false); A.setStep('plan'); A.select(null); await new Promise((r) => setTimeout(r, 600)); });
  // kainos pokytis prie pasirinkimų skaičiuojamas fone (~600 ms po keitimo, tarpatramis.js) – palaukiama, kol jis parodomas
  await pg.waitForFunction(() => { const s = document.getElementById('f-ceiltype'); return !s || !s.hasAttribute('data-wait'); }, null, { timeout: 8000 }).catch(() => {});
  const T77 = await pg.evaluate(async () => {
    const A = N.App, S = N.Core.Structure, sel = document.getElementById('f-ceiltype');
    if (!sel) return { none: true };
    const opts = [...sel.options].map((o) => ({ v: o.value, t: o.textContent })), O = N.Span.ceilOptions(A.p, 0), dPred = O.opts.find((o) => o.v === 'timber').d;
    const e0 = A.est(), t0 = e0.total, top0 = e0.lines.filter((l) => /lubos virš/.test(l.name)).map((l) => l.id + ' ' + l.qty), u0 = A.hist.u.length;
    sel.value = 'timber'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 1500));
    const e1 = A.est(), d = S.derive(A.p).slabs.find((x) => x.kind === 'top'), line = e1.lines.find((l) => l.id === 'PER-03');
    const sec = N.Drawings.sheetSVG(A.p, 'sect', N.Drawings.sectionsFor(A.p)[0], {}).svg, det = JSON.stringify(N.Layers.ceiling(A.p));
    const span = S.findings(A.p).filter((f) => f.code === 'str-span').map((f) => f.lim), bom = N.BOM(A.p, e1).find((x) => x.name === 'Medinės sijos C24 50×200 (lubos)');
    const r = { opts, dPred: Math.round(dPred), dReal: Math.round(e1.total - t0), steps: A.hist.u.length - u0, top0, line: line && { qty: line.qty, src: N.Core.PriceBook.get('PER-03').src }, code: d.code, timber: +d.timberM3.toFixed(2), area: d.area, per1Top: e1.lines.some((l) => l.id === 'PER-01' && /lubos virš/.test(l.name)),
      secWood: /pat-wood/.test(sec), det: /Medinės sijos/.test(det), j3d: S.lastJoists3d, has3d: !!A.v3, span, bom: bom ? +bom.raw.toFixed(2) : 0 };
    A.undo(); await new Promise((res) => setTimeout(res, 300));
    const e2 = A.est(); r.back = Math.round(e2.total - t0); r.backRc = e2.lines.some((l) => l.id === 'PER-01' && /lubos virš/.test(l.name)) && !e2.lines.some((l) => l.id === 'PER-03');
    return r;
  });
  chk(!T77.none && T77.opts.length === 2 && /numatyta/.test(T77.opts[0].t) && /−/.test(T77.opts[1].t) && T77.dPred === T77.dReal && T77.dReal < 0 && T77.steps === 1,
    `T77: aukšto skydelyje „Lubų tipas“ – g/b (numatyta) | medinės sijos su kainos pokyčiu (${T77.opts && T77.opts[1].t}); pasirinkus – 1 žingsnis, sąmata ${T77.dReal} € (= nurodyta prie pasirinkimo)`, T77);
  chk(T77.line && Math.abs(T77.line.qty - +T77.area.toFixed(1)) < 0.051 && T77.line.src === 'est' && T77.code === 'PER-03' && !T77.per1Top && Math.abs(T77.timber - T77.area * 0.017) < 0.02 && Math.abs(T77.bom - T77.timber) < 0.02,
    `medinės lubos: sąmatoje PER-03 ${T77.line && T77.line.qty} m² (kaina – įvertinimas), mediena ${T77.timber} m³ (slab.qty), žiniaraštyje ${T77.bom} m³; g/b lubų eilutės nebėra`, T77);
  chk(T77.secWood && T77.det && (!T77.has3d || T77.j3d > 0) && T77.span.every((l) => l === '≤ 4 m') && T77.back === 0 && T77.backRc,
    `medinės lubos pjūvyje (medienos užpildas), mazge M-6, 3D (${T77.j3d} sijų); tarpatramis – pagal medinių sijų lentelę (${T77.span[0] || '—'}); atšaukus – g/b ir ta pati kaina`, { sec: T77.secWood, det: T77.det, j3d: T77.j3d, span: T77.span, back: T77.back });

  // 3. generatorius: dviejų aukštų variantai be str-offset ir str-span
  const GV = [];
  for (const pr of PROGS2) {
    const r = await pg.evaluate((pr) => {
      const S = N.Core.Structure, codes = (v) => { v.p._rev = (v.p._rev || 0) + 1; return N.Struct.check(v.p).filter((f) => f.str).map((f) => f.code); };
      const a = N.Gen.variants(pr).map((v) => ({ key: v.key, c: codes(v), gen: (v.p.gen.struct || []).join(','), err: v.errors.length }));
      const orig = S.auto; S.auto = () => [];
      let b0; try { b0 = N.Gen.variants(pr).map((v) => ({ key: v.key, c: codes(v) })); } finally { S.auto = orig; }
      return { a, b0 };
    }, pr);
    GV.push(r);
  }
  const withC = GV.flatMap((r) => r.a), without = GV.flatMap((r) => r.b0);
  const bad = withC.filter((v) => v.c.includes('str-offset') || v.c.includes('str-span'));
  const before = without.filter((v) => v.c.includes('str-offset')).length;
  chk(!bad.length && before > 0, `generatorius (dviejų aukštų): ${withC.length} variantų – „Laikanti siena be atramos apačioje“ ir „Tarpatramis > …“ 0 (be auto: str-offset ${before} variantuose)`, bad.map((v) => v.key + ':' + v.c.join('+')).join('; ') || withC.map((v) => v.key + ' ' + v.gen).join(', '));
  chk(withC.every((v) => !v.err), 'generuoti variantai be normų klaidų', withC.filter((v) => v.err).map((v) => v.key).join(', '));

  chk(!errs.length, 'be konsolės klaidų', errs.slice(0, 3).join(' | '));
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  const ok = out.every((c) => c.ok);
  console.log(ok ? `V2-E5 PERDANGOS: OK ${out.length}/${out.length}` : `V2-E5 PERDANGOS: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
