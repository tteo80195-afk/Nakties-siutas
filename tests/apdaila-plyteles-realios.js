// APDAILA (A): plytelių realumas (kritika K1 / K2): kiekviena plytelė (N.MAT group 'tile' ir grindų plytelės) piešiama plytelių generatoriumi (ne plytų / akmenų mūru),
// siūlė 1,5–4 mm (mozaika / dideli formatai – siauresnė), plytelės dydis tekstūroje = dydis pavadinime ±5 %.
// Paleidimas: node tests/apdaila-plyteles-realios.js  (paskutinė eilutė „APDAILA PLYTELES: OK n/n“)
const L = require('./kokybe/lib.js');
const R = L.checker('apdaila-plyteles');
(async () => {
  const A = await L.open({ viewport: { width: 800, height: 500 } });
  const res = await A.pg.evaluate(() => {
    const bad = [], seen = { n: 0 };
    for (const m of Object.values(N.MAT)) {
      if (m.fable || !(m.group === 'tile' || (m.group === 'floor' && (m.tex === 'tile' || m.tex === 'marble')))) continue;
      const sp = N._pbrSpec(m); if (!sp) { bad.push(m.id + ': be PBR rašto'); continue; } seen.n++;
      const ok = ['tiles', 'hexTiles', 'tileHerring'].includes(sp.gen) || (sp.gen === 'bricks' && sp.glaze);
      if (!ok && /rievėt|fluted|relief/i.test(m.name + m.id)) continue; // reljefinės (rievėtos) plytelės – 3D profilis
      if (!ok) { bad.push(m.id + ': generatorius ' + sp.gen + (m.tex === 'stone' ? ' (akmenų mūras)' : '')); continue; }
      let grout = sp.groutMM, tw = null, th = null;
      if (sp.gen === 'bricks') { grout = (sp.mortarPx / 512) * sp.world * 1000; }
      if (sp.gen === 'tiles' && sp.tileMM) { tw = sp.tileMM[0] / 10; th = sp.tileMM[1] / 10; }
      if (sp.gen === 'hexTiles') { tw = sp.Wmm / 10; th = tw; }
      if (!(grout >= 1.2 && grout <= 4.2)) bad.push(m.id + ': siūlė ' + (grout == null ? '?' : grout.toFixed(1)) + ' mm');
      const nm = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(m.name || '');
      if (nm && tw && sp.gen === 'tiles' && !sp.layout) { const k = Math.max(parseFloat(nm[1].replace(',', '.')), parseFloat(nm[2].replace(',', '.'))) > 200 ? 10 : 1, a = [parseFloat(nm[1].replace(',', '.')) / k, parseFloat(nm[2].replace(',', '.')) / k], d1 = Math.abs(tw - a[0]) / a[0], d2 = Math.abs(th - a[1]) / a[1], d3 = Math.abs(tw - a[1]) / a[1], d4 = Math.abs(th - a[0]) / a[0]; if (!((d1 <= 0.05 && d2 <= 0.05) || (d3 <= 0.05 && d4 <= 0.05))) bad.push(m.id + ': dydis tekstūroje ' + tw + '×' + th + ' ≠ pavadinime ' + nm[0]); }
    }
    return { n: seen.n, bad };
  });
  R.chk(res.n > 80, 'patikrinta plytelių medžiagų: ' + res.n, 'APDAILA', res.n);
  R.chk(!res.bad.length, 'visos plytelės – plytelių raštas, siūlė 1,2–4,2 mm, dydis pagal pavadinimą', 'APDAILA', res.bad.slice(0, 12).join('; ') + (res.bad.length > 12 ? ' … (+' + (res.bad.length - 12) + ')' : ''));
  await A.close(); R.summary();
})().catch((e) => { console.log('APDAILA-PLYTELES: KRENTA – ' + e.message); process.exit(1); });
