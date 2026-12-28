/* IŠORĖ: vidaus durys neįlenda į statmeną sieną (kitaip 80 cm durys praleidžia tik ~69 cm). Visi inf- šablonai.
   Laisvas plotis – anga be statmenų sienų paviršių iš abiejų pusių; riba – 75 cm (arba durų plotis − 4). */
const L = require('./kokybe/lib.js');
const R2 = L.checker('isore-durys-kampe');

(async () => {
  const A = await L.open({ viewport: { width: 800, height: 500 } }), pg = A.pg; pg.setDefaultTimeout(0);
  const R = await pg.evaluate(async () => {
    const G = N.G, ids = N.TplPlus.all().map((t) => t.id).filter((i) => i.startsWith('inf-')), out = [];
    for (const id of ids) {
      N.App.newFromTemplate(id); await new Promise((r) => setTimeout(r, 120));
      const p = N.App.p;
      for (const li of p.levels.map((l) => l.idx)) {
        const g = N.levelGeom(p, li);
        g.openings.forEach((a) => {
          if (a.o.kind !== 'door' || a.o.w > 130) return;
          const w = a.wall, len = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / len, (w.b[1] - w.a[1]) / len], n = [-u[1], u[0]];
          let clear = a.o.w;
          for (const sg of [-1, 1]) { // iš abiejų sienos pusių: statmena siena, lendanti į angą
            let lo = -a.o.w / 2, hi = a.o.w / 2;
            g.walls.forEach((q) => { if (q === w) return; const ql = G.dist(q.a, q.b); if (ql < 1) return; const qu = [(q.b[0] - q.a[0]) / ql, (q.b[1] - q.a[1]) / ql]; if (Math.abs(qu[0] * u[0] + qu[1] * u[1]) > 0.2) return;
              const al = (q.a[0] - a.o.x) * u[0] + (q.a[1] - a.o.y) * u[1]; // statmenos sienos vieta išilgai durų sienos
              const c1 = (q.a[0] - a.o.x) * n[0] + (q.a[1] - a.o.y) * n[1], c2 = (q.b[0] - a.o.x) * n[0] + (q.b[1] - a.o.y) * n[1];
              const near = sg > 0 ? Math.max(c1, c2) > (w.t || 12) / 2 && Math.min(c1, c2) <= (w.t || 12) / 2 + 1 : Math.min(c1, c2) < -(w.t || 12) / 2 && Math.max(c1, c2) >= -(w.t || 12) / 2 - 1;
              if (!near) return; const h = (q.t || 12) / 2;
              if (al <= 0) lo = Math.max(lo, al + h); else hi = Math.min(hi, al - h); });
            clear = Math.min(clear, hi - lo);
          }
          if (clear < Math.min(75, a.o.w - 4)) out.push({ id, li, x: Math.round(a.o.x), y: Math.round(a.o.y), w: a.o.w, clear: Math.round(clear) });
        });
      }
    }
    return { n: ids.length, out };
  });
  R2.chk(R.n > 100, `inf- šablonų ${R.n}`, 'imtis');
  R2.chk(!R.out.length, `durų, įlindusių į kampą: ${R.out.length} ${R.out.map((o) => `${o.id} (${o.clear} cm)`).join(', ')}`, 'durys');
  R2.chk(!A.log.err.length, 'konsolės klaidų ' + A.log.err.length, 'konsolė');
  await A.close();
  R2.summary();
})();
