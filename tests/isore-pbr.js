// X / Išorė (G1): fasado, stogo ir lauko medžiagų PBR – kiekviena (fac-*, roof-*, out-*; išskyrus vandenį ir granito dangą; žolė – 1024 px) turi spalvos,
// normalių ir šiurkštumo žemėlapius ≤ 512 px, mipmaps + anizotropiją ≥ 8; akmens apdaila (fac-stone) besiūlė.
// Naudojimas: node tests/isore-pbr.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 900, height: 600 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.MAT && N.pbrSet && window.THREE, null, { timeout: 90000 });
  const R = await pg.evaluate(() => {
    N.View3D.pbrSync = true; // tekstūros iš karto, be fono generavimo
    const T = window.THREE, ids = Object.values(N.MAT).map((m) => m.id).filter((id) => /^(fac|roof|out)-/.test(id) && !/water|granite/.test(id));
    const miss = [], big = [], aniso = [], mip = [];
    for (const id of ids) {
      const s = N.pbrSet(N.MAT[id]);
      if (!s || !s.normalMap || !s.roughnessMap || !s.map) { miss.push(id); continue; }
      for (const t of [s.map, s.normalMap, s.roughnessMap]) {
        const w = t.image && t.image.width; if (w > 512 && N.MAT[id].tex !== 'grass') big.push(id + ':' + w); // žolė (roof-green, out-grass) – 1024 px makro dėmėms (A / L)
        if (!(t.anisotropy >= 8)) aniso.push(id);
        if (t.generateMipmaps === false || (t.minFilter !== T.LinearMipmapLinearFilter)) mip.push(id);
      }
    }
    // besiūlis: kraštinių eilučių / stulpelių skirtumas ≈ kaimyninių
    const seam = (id) => {
      const s = N.pbrSet(N.MAT[id]), c = s.map.image, S = c.width, d = c.getContext('2d').getImageData(0, 0, S, S).data;
      const px = (x, y) => { const i = (y * S + x) * 4; return (d[i] + d[i + 1] + d[i + 2]) / 3; };
      const diff = (xa, ya, xb, yb, horiz) => { let t = 0; for (let k = 0; k < S; k++) t += horiz ? Math.abs(px(k, ya) - px(k, yb)) : Math.abs(px(xa, k) - px(xb, k)); return t / S; };
      let nbV = 0, nbH = 0; for (let k = 100; k < 140; k++) { nbV += diff(0, k, 0, k + 1, true); nbH += diff(k, 0, k + 1, 0, false); }
      return { v: diff(0, S - 1, 0, 0, true), h: diff(S - 1, 0, 0, 0, false), nbV: nbV / 40, nbH: nbH / 40 };
    };
    return { n: ids.length, miss, big, aniso, mip, seam: seam('fac-stone'), brick: seam('fac-brick-red') };
  });
  chk(R.n >= 80, `tikrinama ${R.n} fasado / stogo / lauko medžiagų`);
  chk(!R.miss.length, 'visos turi spalvos + normalių + šiurkštumo žemėlapius' + (R.miss.length ? ': trūksta ' + R.miss.join(', ') : ''));
  chk(!R.big.length, 'tekstūros ≤ 512 px' + (R.big.length ? ': ' + R.big.slice(0, 5).join(', ') : ''));
  chk(!R.aniso.length, 'anizotropija ≥ 8' + (R.aniso.length ? ': ' + R.aniso.slice(0, 5).join(', ') : ''));
  chk(!R.mip.length, 'mipmaps (LinearMipmapLinear)' + (R.mip.length ? ': ' + R.mip.slice(0, 5).join(', ') : ''));
  for (const [nm, q] of [['fac-stone', R.seam], ['fac-brick-red', R.brick]]) chk(q.v <= Math.max(6, q.nbV * 2.5) && q.h <= Math.max(6, q.nbH * 2.5), `${nm}: tekstūra besiūlė (siūlė Δ${q.v.toFixed(1)}/${q.h.toFixed(1)}, kaimynai Δ${q.nbV.toFixed(1)}/${q.nbH.toFixed(1)})`);
  chk(!errs.length, 'be puslapio klaidų' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  console.log(`\n${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})();
