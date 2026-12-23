// X / Išorė (Aruodo namų atkūrimas – langai): bet kokio dydžio ir aukščio nuo grindų langas (plotis, aukštis, palangė skaičiais, iki grindų, juostiniai, aukštai) –
// anga fasade, 3D langas tiksliai (±10 cm), fasado angų plotas, vitrina iki 6 m. Naudojimas: node tests/isore-aruodas-langai.js
const L = require('./kokybe/lib.js');
const R = L.checker('isore-aruodas-langai');
(async () => {
  const A = await L.open();
  await L.openTpl(A.pg, 'seimos-100');
  await A.pg.evaluate(() => N.Isore.load());
  const r0 = await A.pg.evaluate(() => {
    const p = N.App.p; p.rooms = [{ id: 'rm0', type: 'living', level: 0, pts: [[0, 0], [1600, 0], [1600, 800], [0, 800]] }]; p.openings = []; p.items = []; p.roofs = []; p.walls = []; p.levels = [{ idx: 0, height: 280, slab: 30 }];
    p.roof.windows = []; Object.assign(p.roof, { type: 'gable', pitch: 35, overhang: 50 });
    // pietinė siena y = 800 (x 0 … 1600): langai skirtingais dydžiais
    const W = [[100, 60, 60, 200, 'single'], [300, 250, 0, 'fixed'], [120, 40, 230, 'single'], [180, 230, 40, 'double'], [450, 200, 70, 'fixed'], [90, 150, 130, 'single']];
    const specs = [{ x: 150, w: 60, h: 60, sill: 200 }, { x: 420, w: 300, h: 260, sill: 0 }, { x: 800, w: 120, h: 40, sill: 230 }, { x: 1000, w: 180, h: 230, sill: 40 }, { x: 1300, w: 150, h: 200, sill: 90 }];
    p.openings = specs.map((s, i) => ({ id: 'ow' + i, level: 0, kind: 'window', x: s.x, y: 800, w: s.w, h: s.h, sill: s.sill, style: 'double', frame: 'pvc', color: '#2f3338' }));
    p._rev++; N.App.commit();
    return { n: p.openings.length, specs };
  });
  const geo = await A.pg.evaluate(async () => {
    const p = N.App.p; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 800)); for (let k = 0; k < 100 && (N.App.v3._busy || N.App.v3._compiling); k++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 600));
    const T = N.App.v3.THREE || window.THREE, out = [], g = N.levelGeom(p, 0);
    for (const o of p.openings) {
      const at = g.openings.find((q) => q.o.id === o.id);
      const grp = N.App.v3.ctx.pick && N.App.v3.ctx.pick.get(o.id);
      let box = null; if (grp) { grp.updateWorldMatrix(true, true); box = new T.Box3().setFromObject(grp); }
      out.push({ id: o.id, w: o.w, h: o.h, sill: o.sill, inGeom: !!at, wall: !!(at && at.wall), grp: !!grp, bw: box ? Math.round(Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * 100) : null, bh: box ? Math.round((box.max.y - box.min.y) * 100) : null, by0: box ? Math.round(box.min.y * 100) : null });
    }
    const F = N.Core.facade, Z = F.zones(p), open = Z.walls.reduce((s, w) => s + w.open, 0);
    return { out, open: +open.toFixed(3), want: +p.openings.reduce((s, o) => s + o.w * o.h / 1e4, 0).toFixed(3), z0: 0 };
  });
  for (const o of geo.out) {
    R.chk(o.inGeom && o.wall, `langas ${o.w}×${o.h}, palangė ${o.sill}: anga sienoje`, 'X');
    // 3D grupė: plotis ir aukštis ±10 cm; apačia = palangė (+ grindų lygis)
    R.chk(o.grp && o.bw != null && Math.abs(o.bw - o.w) <= 12 && Math.abs(o.bh - o.h) <= 12, `langas ${o.w}×${o.h}: 3D ${o.bw}×${o.bh} cm (±10)`, 'X');
  }
  R.chk(Math.abs(geo.open - geo.want) < 0.02, `fasado angų plotas ${geo.open} m² = Σ langų ${geo.want} m²`, 'X');
  const lim = await A.pg.evaluate(() => { const L = N.Apdaila.openings.limits({ kind: 'window', style: 'fixed' }); return { w: L.w, h: L.h, sill: L.sill }; });
  R.chk(lim.h[1] >= 560 && lim.sill[1] >= 450, `lango ribos: aukštis iki ${lim.h[1]} cm (≥ 560, vitrina per 2 aukštus), palangė iki ${lim.sill[1]} cm (≥ 450)`, 'X');
  const e = A.log.err.filter((x) => !/favicon/.test(x));
  R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary();
  await A.close();
})().catch((e) => { console.log('ISORE-ARUODAS-LANGAI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
