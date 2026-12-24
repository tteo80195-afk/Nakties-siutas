// X / Išorė (dvaro portikas): kolonada su laisvais laukais – kolonų skaičius (cols), skersmuo (cd), aukštis (h), plotis (w), gylis (d), frontono aukštis (rise), balkonas virš (variantas), laiptai.
// 3D matmenys ±10 cm, kaina pagal kolonų skaičių, be konsolės klaidų. Naudojimas: node tests/isore-portikas.js
const L = require('./kokybe/lib.js');
const R = L.checker('isore-portikas');
(async () => {
  const A = await L.open(); await L.openTpl(A.pg, 'seimos-100');
  const r = await A.pg.evaluate(async () => {
    const p = N.App.p, out = {}, T = THREE;
    const bbox = async (spec) => {
      p.exterior.arch = []; const a = N.IsoreArch.add(p, Object.assign({ type: 'colonnade', at: [640, 980] }, spec)); p._rev++; N.App.commit();
      N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 1500)); for (let k = 0; k < 100 && (N.App.v3._busy || N.App.v3._compiling); k++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 400));
      const v = N.App.v3; v.root.updateMatrixWorld(true); const b = new T.Box3(); v.root.traverse((o) => { if (o.isMesh && o.userData.zone === 'arch:colonnade') b.expandByObject(o); });
      const lines = N.Core.PriceBook && N.IsoreArch.extraLines ? N.IsoreArch.extraLines(p).filter((l) => /ARCH-08|STO-0[67]/.test(l.code || l.id || '')) : [];
      return { a, bb: b.isEmpty() ? null : { dx: (b.max.x - b.min.x) * 100, dy: (b.max.y - b.min.y) * 100, dz: (b.max.z - b.min.z) * 100, y0: b.min.y * 100, top: b.max.y * 100 }, lines: lines.map((l) => [l.code || l.id, +(l.qty || 0).toFixed(2)]) };
    };
    out.p1 = await bbox({ variant: 'portikas-dvaro', cols: 5, cd: 40, w: 900, d: 320, h: 450, rise: 100, steps: 0 });
    out.p2 = await bbox({ variant: 'portikas-2-aukstu' });
    out.p3 = await bbox({ variant: 'portikas-balkonas', w: 700 });
    return out;
  });
  const near = (v, w, t) => Math.abs(v - w) <= t;
  // x matmuo = plotis + karnizas (±14) – 900 + 28; aukštis = h + 8 + rise (+ stogo plokštės storis ~6) ; gylis ≥ d (+ laiptai)
  R.chk(r.p1.bb && near(r.p1.bb.dx, 900 + 31, 10), `portikas 9 m / 5 kolonos: plotis ${r.p1.bb && Math.round(r.p1.bb.dx)} cm (≈ 931 ±10)`, 'X');
  R.chk(r.p1.bb && near(r.p1.bb.top, 450 + 8 + 100 + 6, 12), `aukštis iki frontono viršaus ${r.p1.bb && Math.round(r.p1.bb.top)} cm (≈ 564 ±12)`, 'X');
  R.chk(r.p1.lines.some((l) => /ARCH-08/.test(l[0]) && Math.abs(l[1] - 5) < 0.01), 'kaina: 5 kolonos (ARCH-08)' + JSON.stringify(r.p1.lines), 'X');
  R.chk(r.p2.bb && near(r.p2.bb.dx, 1100 + 60, 12) && r.p2.bb.top > 800, `2 aukštų portikas ${r.p2.bb && Math.round(r.p2.bb.dx)} cm pločio (su laiptais), viršus ${r.p2.bb && Math.round(r.p2.bb.top)} cm`, 'X');
  R.chk(r.p3.bb && near(r.p3.bb.dx, 700 + 60, 12) && near(r.p3.bb.top, 300 + 104, 12) && r.p3.lines.some((l) => /STO-07/.test(l[0])), `portikas su balkonu: ${r.p3.bb && Math.round(r.p3.bb.dx)} × ${r.p3.bb && Math.round(r.p3.bb.top)} cm aukštis, turėklų kaina yra`, 'X');
  const e = A.log.err.filter((x) => !/favicon/.test(x)); R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary(); await A.close();
})();
