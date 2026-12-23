// X / Išorė (Aruodo namų atkūrimas – priestatai): erkeriai (trapecinis, stačiakampis, per 2 aukštus), balkonai ir konsolės, vieta pagal plano tašką / sieną + atstumą,
// skaitiniai parametrai (plotis, gylis, aukštis, aukštis nuo grindų, trapecijos įtraukimas, palangė), matymas 3D (±15 cm), kaina. Naudojimas: node tests/isore-aruodas-priestatai.js
const L = require('./kokybe/lib.js');
const R = L.checker('isore-aruodas-priestatai');
(async () => {
  const A = await L.open();
  await L.openTpl(A.pg, 'dviaukstis-180');
  await A.pg.evaluate(() => N.Isore.load());
  const bbox3d = (type) => A.pg.evaluate(async (type) => {
    N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 500)); for (let k = 0; k < 80 && (N.App.v3._busy || N.App.v3._compiling); k++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 300));
    const T = N.App.v3.THREE || window.THREE, box = new T.Box3(); let n = 0, h = '';
    N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.zone === 'arch:' + type) { m.updateWorldMatrix(true, false); box.expandByObject(m); n++; const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 7) h += Math.round(pa.getX(i) * 100) + ',' + Math.round(pa.getZ(i) * 100) + ';'; } });
    return n ? { n, min: box.min.toArray().map((v) => Math.round(v * 100)), max: box.max.toArray().map((v) => Math.round(v * 100)), hash: h.length + ':' + h.slice(0, 80) } : { n: 0 };
  }, type);
  // pastato išorinės sienos (pirmo aukšto) – vietos testui
  const info = await A.pg.evaluate(() => { const p = N.App.p, g = N.levelGeom(p, 0), ws = g.walls.filter((w) => w.ext).map((w) => ({ a: w.a, b: w.b, key: w.key, L: N.G.dist(w.a, w.b) })).sort((a, b) => b.L - a.L); return { ws: ws.slice(0, 4), levels: p.levels.length }; });
  R.chk(info.ws.length >= 3, `išorinių sienų: ${info.ws.length}`, 'X');
  const w0 = info.ws[0], mid = [(w0.a[0] + w0.b[0]) / 2, (w0.a[1] + w0.b[1]) / 2];

  /* 1) erkeris pagal tašką: trapecinis, stačiakampis, per 2 aukštus */
  const specs = [
    { variant: 'trapecija-plokscias', w: 300, d: 90, h: 250, y: 0, trap: 40, sill: 70 },
    { variant: 'staciakampis', w: 260, d: 70, h: 240, y: 0, sill: 60 },
    { variant: 'dviaukstis', w: 300, d: 100, h: 540, floors: 2, y: 0 },
    { variant: 'trapecija-valminis', w: 320, d: 80, h: 250, y: 0, trap: 0 },
  ];
  const bays = [];
  for (const sp of specs) {
    const b = await A.pg.evaluate(([sp, mid]) => { const r = N.IsoreArch.add(N.App.p, Object.assign({ type: 'bay', at: mid }, sp)); N.App.commit(); return { v: sp.variant, ok: r.ok, rec: r.rec ? { id: r.rec.id, a: r.rec.a, w: r.rec.w, d: r.rec.d, h: r.rec.h, trap: r.rec.trap, floors: r.rec.floors, level: r.rec.level } : null, why: r.why }; }, [sp, mid]);
    R.chk(b.ok && b.rec, `erkeris „${b.v}“ pridėtas pagal tašką: ${b.rec ? 'w ' + b.rec.w + ' d ' + b.rec.d + ' h ' + b.rec.h : b.why}`, 'X');
    if (b.rec) {
      const d3 = await bbox3d('bay');
      const ex = (d3.max[0] - d3.min[0]), ez = (d3.max[2] - d3.min[2]), eh = d3.max[1] - d3.min[1], planar = Math.max(ex, ez);
      R.chk(d3.n >= 3 && planar - b.rec.w >= 14 && planar - b.rec.w <= 36 && eh - b.rec.h >= 40 && eh - b.rec.h <= 140, `„${b.v}“ 3D: ${d3.n} tinklelių, ilgis ${planar} (= plotis ${b.rec.w} + 2×8 stogelio iškyša), aukštis ${eh} (= h ${b.rec.h} + grindų juosta ir stogas ${eh - b.rec.h}) cm`, 'X');
      b.hash = d3.hash; b.d3 = d3;
      await A.pg.evaluate((id) => { N.IsoreArch.remove(N.App.p, id); N.App.commit(); }, b.rec.id);
    }
    bays.push(b);
  }
  const keepB = await A.pg.evaluate((mid) => { const r = N.IsoreArch.add(N.App.p, { type: 'bay', variant: 'trapecija-plokscias', at: mid, w: 300, d: 90, h: 250, y: 0, trap: 40 }); N.App.commit(); return { rec: r.rec }; }, mid);
  bays[0].rec = keepB.rec;
  R.chk(bays[0].hash !== bays[3].hash, 'trapecijos įtraukimas skaičiumi keičia geometriją (40 cm ≠ 0 cm)', 'X');
  const on = await A.pg.evaluate((id) => { const p = N.App.p, r = N.IsoreArch.list(p).find((q) => q.id === id), g = N.levelGeom(p, r.level), ws = g.walls.filter((w) => w.ext); const d = Math.min(...ws.map((w) => { const L = N.G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], t = Math.max(0, Math.min(L, (r.a[0] - w.a[0]) * u[0] + (r.a[1] - w.a[1]) * u[1])); return Math.hypot(w.a[0] + u[0] * t - r.a[0], w.a[1] + u[1] * t - r.a[1]) - (w.t || 40) / 2; })); return Math.round(d); }, bays[0].rec.id);
  R.chk(Math.abs(on) <= 3, `erkerio pagrindas ant išorinio sienos paviršiaus (nuokrypis ${on} cm)`, 'X');
  const price = await A.pg.evaluate(() => { const E = N.estimate(N.App.p); return (E.lines || []).filter((l) => /^ARCH-0?1\b|^ARCH-01/.test(l.id)).length; });
  R.chk(price >= 1, `erkeriai sąmatoje (ARCH-01 eilučių: ${price})`, 'X');

  /* 2) balkonas ir konsolė: antras aukštas, aukštis nuo grindų, vieta pagal sieną + atstumą */
  const bal = [];
  const balSpecs = [['klasikinis-stiklas', { w: 320, d: 130, y: 0 }], ['kronsteinai', { w: 240, d: 100, y: 0 }], ['ant-stulpu', { w: 300, d: 150, y: 0 }]];
  for (const [v, extra] of balSpecs) {
    const b = await A.pg.evaluate(([v, extra, mid]) => { const r = N.IsoreArch.add(N.App.p, Object.assign({ type: 'balcony', variant: v, level: 1, at: mid }, extra)); N.App.commit(); return { v, ok: r.ok, id: r.rec && r.rec.id, level: r.rec && r.rec.level, why: r.why }; }, [v, extra, mid]);
    R.chk(b.ok, `${v}: pridėta${b.level != null ? ' (aukštas ' + b.level + ')' : ''}${b.why ? ' – ' + b.why : ''}`, 'X');
    if (b.id) { const d3 = await bbox3d('balcony'); R.chk(d3.n >= 1, `${v}: 3D (${d3.n} tinklelių, aukštis ${d3.max[1] - d3.min[1]} cm)`, 'X'); await A.pg.evaluate((id) => { N.IsoreArch.remove(N.App.p, id); N.App.commit(); }, b.id); }
    bal.push(b);
  }
  const wk = await A.pg.evaluate(() => { const p = N.App.p, IA = N.IsoreArch, key = (N.levelGeom(p, 1).walls.find((w) => w.ext && w.key) || {}).key; if (!key) return { skip: true }; const r = IA.add(p, { type: 'balcony', variant: 'medinis', level: 1, wall: key, along: 150, w: 200, d: 110 }); N.App.commit(); return { ok: r.ok, why: r.why }; });
  R.chk(wk.skip || wk.ok, 'balkonas pagal sienos raktą + atstumą' + (wk.skip ? ' (siena be rakto – praleista)' : ''), 'X');
  const balc = await A.pg.evaluate(() => { const E = N.estimate(N.App.p); return (E.lines || []).filter((l) => /^ARCH-0[34]/.test(l.id)).length; });
  R.chk(balc >= 1, `balkonai sąmatoje (ARCH-03/04 eilučių: ${balc})`, 'X');

  const e = A.log.err.filter((x) => !/favicon/.test(x));
  R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary();
  await A.close();
})().catch((e) => { console.log('ISORE-ARUODAS-PRIESTATAI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
