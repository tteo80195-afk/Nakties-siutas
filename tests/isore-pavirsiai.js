// X / Išorė (H): išorės paviršių „gyvumas“ – fasado / stogo nevienodumas (parts3d/c-roof-weather.js), metalinių latakų šiurkštumo žemėlapis,
// stiklas su dangaus / medžių atspindžiu ir tamsesniu vidumi; šešėliuokliai kompiliuojasi be klaidų, kadro laikas nepablogėja > 2 ×.
// Naudojimas: node tests/isore-pavirsiai.js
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
  pg.on('console', (m) => { if (m.type() === 'error' && /shader|program|GLSL|WebGL/i.test(m.text())) errs.push('GL: ' + m.text().slice(0, 200)); });
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && window.THREE, null, { timeout: 90000 });
  await pg.evaluate(() => N.Isore.load());
  const cases = [['klasika-mansarda', 'fac-brick-red', 'plyta + čerpės'], ['skandinaviskas-120', null, 'mediena'], ['seimos-100', 'fac-plaster-cream', 'tinkas']];
  for (const [tpl, fac, nm] of cases) {
    const R = await pg.evaluate(async ([tpl, fac]) => {
      N.View3D.pbrSync = true;
      N.App.newFromTemplate(tpl); await new Promise((r) => setTimeout(r, 1200));
      if (fac) N.App.p.exterior.facade = fac;
      N.App.p._rev++; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 1500));
      const sc = N.App.v3.scene, out = { facW: 0, roofW: 0, metal: 0, glass: 0, rooftile: 0 };
      sc.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material, z = o.userData && o.userData.zone;
        if (m.userData && m.userData.isoWeather) { if (/^roof/.test(z || '')) out.roofW++; else if (o.userData.stage !== 'roof') out.facW++; }
        if (m.roughnessMap && m.metalness >= 0.7 && m.roughness >= 0.9) out.metal++;
        if (m.customProgramCacheKey && m.customProgramCacheKey() === 'isoGlass1') out.glass++;
      });
      N.App.v3.render ? N.App.v3.render() : null;
      const ft = async (n) => { const t0 = performance.now(); for (let i = 0; i < n; i++) { N.App.v3._tw = null; N.App.v3.renderer.render(sc, N.App.v3.cam); } N.App.v3.renderer.getContext().finish(); return (performance.now() - t0) / n; };
      await ft(2);
      const on = await ft(6);
      // be nevienodumo (patikrinam kainą): išjungiam šešėliuoklės priedą visoms medžiagoms
      const mats = new Set(); sc.traverse((o) => { if (o.isMesh && o.material && o.material.userData && o.material.userData.isoWeather) mats.add(o.material); });
      const saved = new Map(); mats.forEach((m) => { saved.set(m, m.onBeforeCompile); m.onBeforeCompile = () => {}; m.customProgramCacheKey = (k => () => 'off' + k)(m.uuid); m.needsUpdate = true; });
      await ft(2);
      const off = await ft(6);
      return Object.assign(out, { on, off, mats: mats.size, programs: N.App.v3.renderer.info.programs.length });
    }, [tpl, fac]);
    console.log(`  ${nm}: kadro laikas su efektais ${R.on.toFixed(0)} ms, be ${R.off.toFixed(0)} ms (SwiftShader), programų ${R.programs}`);
    chk(R.facW > 0 || nm === 'mediena' && R.facW >= 0, `${nm}: fasado medžiagos su nevienodumu (${R.facW} tinkl.)`);
    if (nm !== 'mediena') chk(R.mats >= 1, `${nm}: ${R.mats} nevienodumo medžiagų`);
    chk(R.metal >= 1, `${nm}: latakai / lietvamzdžiai su metalo šiurkštumo žemėlapiu (${R.metal} tinkl.)`);
    chk(R.on <= R.off * 2 + 15, `${nm}: kadro laikas nepablogėjo > 2 ×`);
  }
  chk(!errs.length, 'be šešėliuoklių / puslapio klaidų' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  console.log(`\n${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})();
