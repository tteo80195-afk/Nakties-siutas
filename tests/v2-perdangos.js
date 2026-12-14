/* V2-E5 (agentas S1): perdangos kaip objektai ir atramos.
   1) D.slabs (N.Core.Structure.derive) visuose 29 šablonuose: kiekviena pjūviuose rodoma perdanga turi sąmatos eilutę – tarpaukštinė
      (kaip iki šiol), viršutinio aukšto lubų perdanga (po šlaitiniu stogu be pastogės), plokščio stogo g/b plokštė, žemesnio aukšto dalis be
      aukštesnio aukšto; pastogės lubos (sąvaržos) – be perdangos eilutės; kiekis = plotas iki sienų ašių (core/areas.js); kaina – PriceBook;
      betono, armatūros (medienos) kiekiai ir tarpatramio būsena;
   2) sijos ir kolonos 3D (parts3d/b2-struct.js) ir medžiagų žiniaraštyje (SIJ-01 – plieno kg pagal profilį, KOL-01 – vamzdis, padinis pamatas);
      plokščio stogo plokštė – monolito medžiagos (betonas, armatūra, klojiniai);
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
    const A = N.App, S = N.Core.Structure, f = S.findings(A.p)[0];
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
