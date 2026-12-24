/* Kritiko testas: kliento PDF svetainės nuotrauka – baigtas kambarys (su apdaila ir baldais), ne pliki blokai; viršelio pavadinimas neužlipa ant skaičių.
   node tests/kritika-pdf-svetaine.js [šablonas]  – palygina tą patį kadrą kaip PDF (v3._hold = true) ir kaip programoje (_hold = false) */
const L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('KRITIKA-PDF-SVETAINE'), A = await L.open({ viewport: { width: 1200, height: 800 } }), pg = A.pg;
  await L.openTpl(pg, process.argv[2] || 'inf-1a-0r-4m-03', 25000); await pg.waitForTimeout(2500);
  const r = await pg.evaluate(async () => {
    const v = N.App.v3, p = N.App.p, rm = p.rooms.filter((q) => q.type === 'living')[0], b = N.G.bbox(rm.pts), W = 480, H = 300;
    const px = async (hold) => { v.setMode('orbit'); v._hold = false; v.dirty = true; await new Promise((q) => setTimeout(q, 2500)); v._hold = hold; v.walkStart((b.x0 + b.x1) / 2, b.y1 - 90, rm.level); v.walk.yaw = -Math.PI / 2; v.walk.pitch = -0.04; v._applyWalkCam();
      if (!hold) await new Promise((q) => setTimeout(q, 2500));
      const u = await v.renderPhoto({ w: W, h: H, frames: 2, quality: 0.9, preset: 'diena', ao: false }); v._hold = false; const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = 48; c.height = 30; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 48, 30); return x.getImageData(0, 0, 48, 30).data; };
    const a = await px(true), c = await px(false); let d = 0; for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]);
    // viršelis: pavadinimui skirta 112 mm iki pirmo skaičiaus (pdf-client.js), 26 pt pusjuodis
    const cv = document.createElement('canvas').getContext('2d'); cv.font = '700 100px "Work Sans", Inter, Arial, sans-serif'; const mm = (s) => cv.measureText(s).width / 100 * 26 * 0.3528;
    const tl = N.TplPlus.all().map((t) => t.name).filter(Boolean); return { d: d / (a.length / 4 * 3), n: tl.length, ilgi: tl.filter((s) => mm(s) > 112).length };
  });
  R.chk(r.d < 14, 'PDF svetainės kadras toks pat kaip programoje', 'P', `vidutinis skirtumas ${r.d.toFixed(1)} iš 255`);
  R.chk(!r.ilgi, `šablono pavadinimas telpa PDF viršelyje (${r.n})`, 'P', `${r.ilgi} pavadinimų užlipa ant skaičių`);
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
