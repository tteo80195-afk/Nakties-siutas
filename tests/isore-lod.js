// X / Išorė (G2, G5): langų stiklas (Frenelio atspindys, a-pbr.js) ir LOD – toli smulkios detalės išjungiamos, artinant grįžta.
// Naudojimas: node tests/isore-lod.js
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
  const pg = await b.newPage({ viewport: { width: 1100, height: 760 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && N.Isore && N.View3D, null, { timeout: 90000 });
  await pg.evaluate(() => N.Isore.load());
  const R = await pg.evaluate(async () => {
    N.App.newFromTemplate('klasika-mansarda'); await new Promise((r) => setTimeout(r, 1500));
    N.App.p.exterior = N.App.p.exterior || {}; N.App.p.exterior.winTrim = { style: 'frame', w: 10 }; N.App.p._rev++;
    const v = N.App.v3; v.rebuild(); await new Promise((r) => setTimeout(r, 2500));
    const L = N.View3D.isoreLod, o = v.orbit, step = async (r) => { o.radius = r; v._applyOrbit(); v.dirty = true; await new Promise((q) => setTimeout(q, 700)); return { hidden: L.hidden, total: L.total }; };
    const near = await step(20), far = await step(150), back = await step(20);
    // stiklas: langų stiklo medžiaga turi Frenelio skaidrumą
    let gl = 0, glFr = 0; v.root.traverse((m) => { if (m.isMesh && m.material && m.material.transparent && m.material.userData && m.material.customProgramCacheKey && m.material.customProgramCacheKey() === 'fresnelGlass') glFr++; if (m.isMesh && m.material && m.material.transparent && m.material.opacity < 0.5) gl++; });
    // sluoksnis 0 tikrai išjungtas (nepiešiamas) toli
    await step(150); let off = 0; v.root.traverse((m) => { if (m.isMesh && m.userData && m.userData._lodOff && !m.layers.test(v.cam.layers)) off++; });
    // kokybės lygiai: 28 m atstumu žemoje paslėpta daugiau nei aukštoje
    const lvl = {}; for (const q of ['high', 'medium', 'low']) { L.setQuality(q); await step(28); lvl[q] = L.hidden; } L.setQuality('high'); await step(20);
    const lodMeshes = []; v.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.lod) lodMeshes.push(m.userData.lod); });
    // vakaras: langų stiklas šviečia iš vidaus (vidaus šviesa matosi pro langus), dieną – ne
    const dayLit = (() => { let c = 0; v.root.traverse((m) => { if (m.isMesh && v._litGlass && m.material === v._litGlass) c++; }); return c; })();
    v.setDaylight({ hour: 22, month: 10, north: 0 }); await new Promise((q) => setTimeout(q, 1500)); v._nightMats(); await new Promise((q) => setTimeout(q, 300));
    let nightLit = 0; v.root.traverse((m) => { if (m.isMesh && v._litGlass && m.material === v._litGlass) nightLit++; });
    const glow = v._litGlass ? v._litGlass.emissiveIntensity : 0;
    return { near, far, back, lvl, gl, glFr, off, dayLit, nightLit, glow, kinds: [...new Set(lodMeshes)].sort(), enabled: L.enabled };
  });
  chk(R.near.total >= 3 && R.near.hidden === 0, `arti: LOD detalių ${R.near.total}, paslėpta ${R.near.hidden}`);
  chk(R.far.hidden === R.far.total && R.far.total >= 3, `toli: paslėpta ${R.far.hidden}/${R.far.total}`);
  chk(R.back.hidden === 0, 'sugrįžus arčiau – detalės vėl matomos');
  chk(R.off >= 3, `paslėptos detalės nepiešiamos kameros sluoksnyje (${R.off})`);
  chk(R.lvl.low > R.lvl.medium && R.lvl.medium >= R.lvl.high && R.lvl.low > R.lvl.high, `3 kokybės lygiai: 28 m atstumu paslėpta aukštoje ${R.lvl.high}, vidutinėje ${R.lvl.medium}, žemoje ${R.lvl.low}`);
  chk(R.kinds.includes(1) && R.kinds.includes(2), 'LOD žymos: 1 (dangos eilės, siūlės) ir 2 (langų apvadai) – ' + R.kinds.join(','));
  chk(R.gl > 0 && R.glFr > 0, `stiklas su Frenelio atspindžiu (a-pbr.js pbrGlass) (${R.glFr}/${R.gl} permatomų tinklelių)`);
  chk(R.dayLit === 0 && R.nightLit > 0 && R.glow > 0.3, `vakare langai šviečia iš vidaus: dieną ${R.dayLit}, naktį ${R.nightLit} stiklų, švytėjimas ${R.glow.toFixed(2)}`);
  chk(!errs.length, 'be puslapio klaidų' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  console.log(`\n${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})();
