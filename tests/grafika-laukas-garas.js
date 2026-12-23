#!/usr/bin/env node
/* GRAFIKA-L / KRITIKAS S33 (kritika-2240): kubilo garas naktį neturi švytėti (garas šviesos neskleidžia – ima aplinkos šviesą, blanksta).
   seimos-100 + APLINKOS kubilas (N.SkDaiktai.add), kamera prie kubilo; naktį (23:20) ir dieną (14:00) – kadras su pataisa ir be jos (N.GL_GARAS_OFF).
   Garo pikseliai = skirtumas tarp kadro su garu ir be garo (garai paslėpti). Naktį garo šviesumas ≤ 45 % „be pataisos“; dieną – garas matomas (≥ 300 px).
   Kadrai 1600 × 900 → docs/reports/kadrai/grafika-laukas/po-garas/. Naudojimas: node tests/grafika-laukas-garas.js */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'grafika-laukas', 'po-garas');
const res = []; const ok = (c, m, d) => { res.push(!!c); console.log((c ? 'OK   ' : 'FAIL ') + m + (d ? ' – ' + d : '')); };
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-07-10T12:00:00+03:00' });
  const pg = A.pg;
  const okAdd = await pg.evaluate(async () => {
    N.App.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 900));
    if (!N.SkDaiktai || !N.SkDaiktai.add) return 'nėra N.SkDaiktai';
    try { N.SkDaiktai.add(N.App, 'sk-kubilas', 0); } catch (e) { return 'ERR ' + e.message; }
    await new Promise((r) => setTimeout(r, 900)); N.App.v3.setQuality('med'); await new Promise((r) => setTimeout(r, 1500));
    return !!(N.App.v3._skSteam && N.App.v3._skSteam.length);
  });
  ok(okAdd === true, 'kubilas su garais pridėtas', String(okAdd));
  if (okAdd !== true) { await A.close(); process.exit(1); }
  const out = {};
  for (const [name, hour] of [['naktis', 23.3], ['diena', 14]]) {
    const r = await pg.evaluate(async (hour) => {
      const v = N.App.v3, p = N.App.p, it = p.items.find((i) => i.cat === 'sk-kubilas'), raf = () => new Promise((res) => requestAnimationFrame(res));
      v.setDaylight({ hour, month: 7 }); N.App.setCamType('top'); for (let i = 0; i < 120 && v._tw; i++) await raf(); v._tw = null; // perėjimo animacija nebeperrašo kameros
      const g = N.Terrain.ground(p, it.x, it.y) / 100; v.orbit.target.set(it.x / 100, g + 1.4, it.y / 100); const hr = N.Terrain.houseRect(p), hx = (hr.x0 + hr.x1) / 2, hy = (hr.y0 + hr.y1) / 2; v.orbit.theta = Math.atan2(it.x - hx, it.y - hy) + 0.4; v.orbit.phi = 1.35; v.orbit.radius = 6.5; v._applyOrbit(); // kamera toliau nuo namo nei kubilas
      for (let i = 0; i < 8; i++) { v.dirty = true; await raf(); }
      const R = v.renderer, W = 1600, H = 900, old = R.getSize(new THREE.Vector2()), pr = R.getPixelRatio();
      // garų fazė užfiksuojama (tie patys spraitai visuose kadruose)
      const S = v._skSteam, t0 = performance.now(); const hook = N.GL.hooks.find((f) => String(f).includes('_skSteam') && String(f).includes('ph'));
      const shot = (steamOn) => { S.forEach((s) => { s.visible = steamOn; }); N.GL.hooks.forEach((f) => { try { f(v, t0); } catch (e) { /* */ } }); v.sky.position.copy(v.cam.position); v._renderMain(); v._renderMain(); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(R.domElement, 0, 0); return { url: c.toDataURL('image/jpeg', 0.86), d: x.getImageData(0, 0, W, H).data }; };
      R.setPixelRatio(1); R.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
      let o;
      try {
        N.GL_GARAS_OFF = true; const be = shot(true), none = shot(false); N.GL_GARAS_OFF = false; const su = shot(true);
        const lum = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        let n = 0, sb = 0, ss = 0;
        for (let i = 0; i < none.d.length; i += 4) { const dl = Math.abs(lum(be.d, i) - lum(none.d, i)); if (dl > 6) { n++; sb += Math.max(0, lum(be.d, i) - lum(none.d, i)); ss += Math.max(0, lum(su.d, i) - lum(none.d, i)); } }
        o = { px: n, beAdd: +(sb / Math.max(1, n)).toFixed(1), suAdd: +(ss / Math.max(1, n)).toFixed(1), be: be.url, su: su.url };
      } finally { N.GL_GARAS_OFF = false; S.forEach((s) => { s.visible = true; }); R.setPixelRatio(pr); R.setSize(old.x, old.y, false); v.cam.aspect = old.x / old.y; v.cam.updateProjectionMatrix(); }
      return o;
    }, hour);
    fs.writeFileSync(path.join(DIR, `garas-${name}-be.jpg`), Buffer.from(r.be.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(DIR, `garas-${name}-su.jpg`), Buffer.from(r.su.split(',')[1], 'base64'));
    out[name] = { px: r.px, beAdd: r.beAdd, suAdd: r.suAdd };
    console.log('  ' + name, JSON.stringify(out[name]));
  }
  ok(out.naktis && out.naktis.px > 300 && out.naktis.suAdd <= out.naktis.beAdd * 0.45, 'naktį garas nešviečia (šviesumo priedas ≤ 45 % buvusio)', out.naktis && `${out.naktis.beAdd} → ${out.naktis.suAdd}`);
  ok(out.diena && out.diena.px > 300 && out.diena.suAdd >= out.diena.beAdd * 0.6, 'dieną garas matomas (≥ 60 % buvusio)', out.diena && `${out.diena.beAdd} → ${out.diena.suAdd}`);
  ok(!A.log.err.length, 'konsolėje klaidų nėra', A.log.err.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(DIR, 'garas.json'), JSON.stringify(out, null, 1));
  await A.close();
  const n = res.filter(Boolean).length; console.log(`GARAS: ${n === res.length ? 'OK' : 'FAIL'} ${n}/${res.length}`); process.exit(n === res.length ? 0 : 1);
})().catch((e) => { console.log('GARAS: lūžo – ' + e.message); process.exit(1); });
