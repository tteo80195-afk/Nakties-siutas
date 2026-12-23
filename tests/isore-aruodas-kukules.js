// X / Išorė (Aruodo namų atkūrimas – stoglangiai / kukulės): dvišlaitė, vienšlaitė, plokščia („bakselis“) ir „vilkiukas“ (keturšlaitis stogelis) kukulės bet kurioje stogo vietoje (x, y),
// skaičiais: plotis, priekinės sienelės aukštis, lango dydis ir palangė, stogelio nuolydis; ant dvišlaičio, keturšlaičio, mansardinio (pagrindinio ir atskiro) stogo; matosi 3D, įskaičiuojama sąmatoje.
// Naudojimas: node tests/isore-aruodas-kukules.js
const L = require('./kokybe/lib.js');
const R = L.checker('isore-aruodas-kukules');
const LIB = `window.__mk = (p, s) => { p.rooms = []; p.openings = []; p.items = []; p.roofs = []; p.walls = []; p.levels = [{ idx: 0, height: 280, slab: 30 }]; if (s.upper) p.levels.push({ idx: 1, height: 270, slab: 30 });
  s.rooms.forEach((r, i) => p.rooms.push({ id: 'rm' + i, type: 'living', level: r[4] || 0, pts: [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]] }));
  p.roof.windows = []; Object.assign(p.roof, { type: 'gable', pitch: 35, overhang: 50 }, s.roof || {});
  (s.roofs || []).forEach((q, i) => p.roofs.push(Object.assign({ id: 'rf' + i, type: 'gable', pitch: 30, overhang: 40, finish: 'membrane', parapet: 45, fall: 'auto' }, q, { rooms: q.rooms.map((k) => 'rm' + k) })));
  p.exterior = p.exterior || {}; p._rev++; };`;
(async () => {
  const A = await L.open();
  await L.openTpl(A.pg, 'seimos-100');
  await A.pg.evaluate(() => N.Isore.load());
  await A.pg.evaluate(LIB);
  const settle = (p) => A.pg.evaluate(async () => { N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 500)); for (let k = 0; k < 100 && (N.App.v3._busy || N.App.v3._compiling); k++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 1200)); });
  const measure = (id) => A.pg.evaluate((id) => {
    const T = N.App.v3.THREE || window.THREE, box = new T.Box3(); let n = 0, tris = 0;
    N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.pick && m.userData.pick.kind === 'roofwin' && m.userData.pick.id === id) { m.updateWorldMatrix(true, false); box.expandByObject(m); n++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    return n ? { n, tris, w: Math.round((box.max.x - box.min.x) * 100), h: Math.round((box.max.y - box.min.y) * 100) } : { n: 0 };
  }, id);

  /* 1) dvišlaitis stogas: visi stiliai + skaičiai */
  await A.pg.evaluate(() => window.__mk(N.App.p, { rooms: [[0, 0, 1600, 800]], roof: { type: 'gable', pitch: 42 } }));
  const specs = [
    { k: 'gable', preset: 'dormer-gable-260', x: 250, y: 640, hf: 150, ww: 180, wh: 120, wsill: 40 },
    { k: 'hip', preset: 'dormer-hip-200', x: 650, y: 640 },
    { k: 'shed', preset: 'dormer-shed-200', x: 1000, y: 640, ww: 140, wh: 100 },
    { k: 'box', preset: 'dormer-box-180', x: 1350, y: 640, hf: 170 },
  ];
  const added = await A.pg.evaluate((specs) => specs.map((s) => { const r = N.Isore.windows.addAt(N.App.p, s); return { k: s.k, ok: r.ok, id: r.win && r.win.id, why: r.why }; }), specs);
  await settle();
  const meas = {};
  for (const a of added) {
    R.chk(a.ok, `kukulė „${a.k}“ pridėta pagal tašką`, 'X');
    meas[a.k] = await measure(a.id);
    R.chk(meas[a.k].n > 3, `kukulė „${a.k}“ matosi 3D (${meas[a.k].n} tinklelių, ${Math.round(meas[a.k].tris)} trikampių, plotis ${meas[a.k].w} cm, aukštis ${meas[a.k].h} cm)`, 'X');
  }
  R.chk(meas.gable.w >= 255 && meas.gable.w <= 300, `dvišlaitė kukulė: plotis ${meas.gable.w} ≈ 260 + stogelio iškyša`, 'X');
  R.chk(meas.hip.tris > 0 && meas.hip.n > 3, 'vilkiukas: nusklembtas priekis (stogelio šlaitų daugiau nei 2)', 'X');
  // hf skaičiumi: ta pati kukulė su hf 120 / 190 – skirtingas aukštis
  const ids = [];
  for (const hf of [120, 190]) {
    const id = await A.pg.evaluate(async (hf) => { window.__mk(N.App.p, { rooms: [[0, 0, 1600, 800]], roof: { type: 'gable', pitch: 45 } }); return N.Isore.windows.addAt(N.App.p, { preset: 'dormer-gable-150', x: 800, y: 650, hf }).win.id; }, hf);
    await settle(); ids.push(await measure(id));
  }
  R.chk(ids[0].n > 3 && ids[1].n > 3 && ids[1].h - ids[0].h >= 40 && ids[1].h - ids[0].h <= 90, `priekinės sienelės aukštis skaičiumi: 120 → 190 cm keičia kukulės aukštį ${ids[1].h - ids[0].h} cm`, 'X');

  /* 2) keturšlaitis, mansardinis (pagrindinis ir atskiras) */
  const roofs = {
    hip: { rooms: [[0, 0, 1400, 800]], roof: { type: 'hip', pitch: 42 }, at: [700, 620] },
    mansMain: { rooms: [[0, 0, 1400, 800]], roof: { type: 'mansard', pitch: 45 }, at: [700, 650] },
    mansPart: { rooms: [[0, 0, 1200, 500], [0, 500, 700, 1100]], roof: { type: 'gable', pitch: 40 }, roofs: [{ rooms: [1], type: 'mansard' }], at: [350, 1062] },
  };
  for (const k of Object.keys(roofs)) {
    const r = roofs[k];
    const id = await A.pg.evaluate(async ([r]) => { window.__mk(N.App.p, r); const res = N.Isore.windows.addAt(N.App.p, { preset: 'dormer-gable-150', x: r.at[0], y: r.at[1] }); return res.win.id; }, [r]);
    await settle(); const m = await measure(id);
    R.chk(m.n > 3, `kukulė ant stogo „${k}“: ${m.n} tinklelių, plotis ${m.w} cm`, 'X');
  }
  /* 3) sąmata */
  const est = await A.pg.evaluate(() => { const E = N.estimate(N.App.p); return (E.lines || []).filter((l) => /^(STO-08|ARCH-02)/.test(l.id)).length; });
  R.chk(est >= 1, `kukulės sąmatoje (STO-08 / ARCH-02 eilučių: ${est})`, 'X');
  /* 4) frontonas su langais: skaičiai (plotis × aukštis, kiekis, aukštis frontone) */
  const gw = await A.pg.evaluate(async () => {
    const p = N.App.p, F = N.Core.facade;
    window.__mk(p, { rooms: [[0, 0, 1200, 700]], roof: { type: 'gable', pitch: 42 } });
    p.exterior.gableWin = { mode: 'square', w: 90, h: 60, n: 2, z: 0.4 }; p._rev++;
    const g = F.gableWindows(p);
    N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 1500)); for (let k = 0; k < 100 && (N.App.v3._busy || N.App.v3._compiling); k++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 800));
    let meshes = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.zone === 'gablewin') meshes++; });
    const E = N.estimate(p), l = (E.lines || []).find((x) => x.id === 'LAN-10');
    p.exterior.gableWin = 'none'; p._rev++; const none = F.gableWindows(p).length;
    return { n: g.length, sw: g[0] && g[0].sw, sh: g[0] && g[0].sh, meshes, qty: l && +l.qty.toFixed(2), none };
  });
  R.chk(gw.n === 4 && gw.sw === 90 && gw.sh === 60 && gw.meshes >= 1 && gw.none === 0, `frontono langai: ${gw.n} vnt. ${gw.sw}×${gw.sh} cm, 3D tinklelių ${gw.meshes}, „none“ išjungia`, 'X');
  R.chk(gw.qty != null && Math.abs(gw.qty - 4 * 0.9 * 0.6) < 0.05, `frontono langų plotas sąmatoje ${gw.qty} m² (= 4 × 0,9 × 0,6)`, 'X');
  /* 5) įrankio „Pridėti stogo langą“ skydelis: laisvas kukulės plotis (kopijuotojo srautas – ruošinys + spustelėjimas plane) */
  const tool = await (async () => {
    await A.pg.evaluate(() => window.__mk(N.App.p, { rooms: [[0, 0, 1600, 800]], roof: { type: 'gable', pitch: 42 } }));
    await A.pg.click('[data-step="out"]').catch(() => {}); await A.pg.waitForTimeout(800);
    await A.pg.click('[data-extab="roof"]').catch(() => {}); await A.pg.waitForTimeout(500);
    await A.pg.click('[data-act="tool-roofwin"]').catch(() => {}); await A.pg.waitForTimeout(500);
    await A.pg.click('[data-rwpre="dormer-gable-150"]').catch(() => {}); await A.pg.waitForTimeout(400);
    const has = await A.pg.evaluate(() => !!(document.querySelector('#f-rww') || {}).offsetParent);
    await A.pg.evaluate(() => { const el = document.querySelector('#f-rww'); if (el) { el.value = '180'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } });
    await A.pg.waitForTimeout(400);
    return Object.assign({ has }, await A.pg.evaluate(() => ({ cur: N.App.curRwPreset(), w: (N.ROOF_WIN[N.App.curRwPreset()] || {}).w, reload: !!N.ROOF_WIN['dormer-gable-230'] && N.ROOF_WIN['dormer-gable-230'].w === 230 })));
  })();
  R.chk(tool.has && tool.w === 180 && /^dormer-gable-180$/.test(tool.cur) && tool.reload, `kukulės įrankio laukas „Plotis“: ruošinys ${tool.cur} (${tool.w} cm), nauji ruošiniai sukuriami iš id`, 'X');
  const e = A.log.err.filter((x) => !/favicon/.test(x));
  R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary();
  await A.close();
})().catch((e) => { console.log('ISORE-ARUODAS-KUKULES: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
