// APDAILA (A): oro sąlygos medžiagoms (parts3d/apdaila-3d5.js + a-pbr.js wetClass / pbrGlass).
// Tikrina: lietus (wet=1) – stogo / fasado medžiagos tamsesnės ir blizgesnės, sausa – grįžta į pradinę; šerkšnas – uniformas ant stiklo; N.GL.weather skaitomas; vidaus medžiagos nepaliestos.
// Paleidimas: node tests/apdaila-oras.js  (paskutinė eilutė „APDAILA ORAS: OK n/n“)
const L = require('./kokybe/lib.js');
const R = L.checker('apdaila-oras');
(async () => {
  const A = await L.open({ viewport: { width: 900, height: 560 } });
  await L.openTpl(A.pg, 'dviaukstis-180');
  const S = () => A.pg.evaluate(() => { const v = N.App.v3; v._renderMain(); const o = { roof: [], facade: [], inner: [] }; const seen = new Set(); v.root.traverse((m) => { if (!m.isMesh || !m.material) return; for (const x of [].concat(m.material)) { if (!x || seen.has(x) || !x.userData) continue; seen.add(x); const w = x.userData.apWet; if (w) (w.kr <= 0.5 && w.kc <= 0.7 ? o.roof : o.facade).push([x.color.getHex(), +x.roughness.toFixed(3)]); else if (x.userData.apW0 !== undefined) o.inner.push(1); } }); const l = (a) => a.reduce((s, q) => s + ((q[0] >> 16) & 255) + ((q[0] >> 8) & 255) + (q[0] & 255), 0) / (a.length || 1), r = (a) => a.reduce((s, q) => s + q[1], 0) / (a.length || 1); return { n: o.roof.length + o.facade.length, lum: l(o.roof.concat(o.facade)), rough: r(o.roof.concat(o.facade)), frost: N.apWx.frost.value, wet: N.apWeather.wet }; });
  await A.pg.evaluate(() => N.apWeather.set({ wet: 0, frost: 0 })); const a = await S();
  await A.pg.evaluate(() => N.apWeather.set({ wet: 1, frost: 0 })); const b = await S();
  await A.pg.evaluate(() => N.apWeather.set({ wet: 0, frost: 1 })); const c = await S();
  R.chk(a.n >= 3 && b.lum < a.lum * 0.95 && b.rough < a.rough * 0.9, 'lietus: stogas / fasadas tamsesni ir blizgesni', 'APDAILA', { a, b });
  R.chk(Math.abs(c.lum - a.lum) < 1 && Math.abs(c.rough - a.rough) < 1e-3, 'be lietaus medžiagos grįžta į sausą būseną', 'APDAILA', { a, c });
  R.chk(c.frost === 1 && a.frost === 0, 'šerkšno uniformas (stiklo kraštai)', 'APDAILA', { a: a.frost, c: c.frost });
  await A.pg.evaluate(() => { N.apWeather.set(null); N.GL = N.GL || {}; N.GL.weather = { type: 'rain', intensity: 1 }; });
  const d = await S(); R.chk(d.wet === 1, 'N.GL.weather {type:"rain"} → lietus', 'APDAILA', d);
  await A.pg.evaluate(() => { N.GL.weather = { type: 'snow', intensity: 0.5 }; }); const e = await S();
  R.chk(e.frost >= 0.6 && e.wet === 0, 'N.GL.weather {type:"snow"} → šerkšnas', 'APDAILA', e);
  R.chk(!A.log.err.length, 'be konsolės klaidų (stiklo šešėliuoklė)', 'APDAILA', A.log.err.slice(0, 2));
  await A.close();
  R.summary();
})().catch((e) => { console.log('APDAILA-ORAS: KRENTA – ' + e.message); process.exit(1); });
