/* KOKYBĖ 9: telefonas 390 × 844 (kritika D1; BAIGTA 12) – skydeliai nedengia 3D.
   Atidarius šabloną ir perjungus į 3D (pagrindinis langas), 3D drobės matoma dalis tikrinama 20 × 30 taškų tinkleliu
   (document.elementFromPoint): ≥ 60 % taškų turi pataikyti į pačią 3D drobę; drobė ≥ 50 % ekrano ploto; nėra horizontalaus slinkimo.
   Taip pat planšetė 1024 × 768 (D2): ≥ 60 % 3D drobės matoma. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-telefonas');
const SIZES = [['telefonas 390 px', { width: 390, height: 844 }], ['planšetė 1024 px', { width: 1024, height: 768 }]];

(async () => {
  for (const [nm, vp] of SIZES) {
    const A = await L.open({ viewport: vp });
    const pg = A.pg;
    await L.openTpl(pg, 'dviaukstis-180');
    await pg.evaluate(() => { if (N.Shell && N.Shell.setSwap && N.Shell.swapped && !N.Shell.swapped()) N.Shell.setSwap(true); if (N.App.setCamType) N.App.setCamType('top'); });
    await pg.waitForTimeout(1200);
    const r = await pg.evaluate(() => {
      const c = N.App.v3.renderer.domElement, b = c.getBoundingClientRect(), W = innerWidth, H = innerHeight;
      const x0 = Math.max(0, b.left), x1 = Math.min(W, b.right), y0 = Math.max(0, b.top), y1 = Math.min(H, b.bottom);
      let hit = 0, n = 0; const cover = {};
      for (let i = 0; i < 20; i++) for (let j = 0; j < 30; j++) {
        const x = x0 + ((i + 0.5) / 20) * (x1 - x0), y = y0 + ((j + 0.5) / 30) * (y1 - y0); n++;
        const e = document.elementFromPoint(x, y);
        if (e === c) hit++; else if (e) { const k = (e.closest('[id]') || e).id || e.className || e.tagName; cover[k] = (cover[k] || 0) + 1; }
      }
      return { vis: x1 > x0 && y1 > y0 ? hit / n : 0, area: Math.max(0, x1 - x0) * Math.max(0, y1 - y0) / (W * H), hscroll: document.documentElement.scrollWidth > W + 2, cover: Object.entries(cover).sort((a, b) => b[1] - a[1]).slice(0, 4) };
    });
    R.chk(r.vis >= 0.6, `${nm}: 3D drobė matoma ${Math.round(r.vis * 100)} % (≥ 60 %)`, 'P', r.cover);
    if (vp.width < 500) R.chk(r.area >= 0.5, `${nm}: 3D užima ${Math.round(r.area * 100)} % ekrano (≥ 50 %)`, 'P');
    R.chk(!r.hscroll, `${nm}: nėra horizontalaus slinkimo`, 'P');
    R.chk(!A.log.err.length, `${nm}: 0 konsolės klaidų`, 'P', A.log.err.slice(0, 2).join(' | '));
    await A.close();
  }
  R.summary();
})().catch((e) => { console.log('KOKYBE-TELEFONAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
