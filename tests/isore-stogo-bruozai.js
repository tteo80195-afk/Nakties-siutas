// X / Išorė (ARCHITEKTŪRINIAI BRUOŽAI – stogas): kukulės / frontonėliai (≥ 10 variantų), stoglangiai (≥ 10), stogo terasa (≥ 10 variantų), mansarda su skirtingais nuolydžiais (≥ 10).
// Kiekvienas variantas: pritaikomas, matomas 3D, įtakoja sąmatą / geometriją. Naudojimas: node tests/isore-stogo-bruozai.js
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
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text().slice(0, 200)); });
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && N.Isore && N.Isore.roofs && N.Isore.windows, null, { timeout: 90000 });
  await pg.evaluate(() => N.Isore.load());
  const R = await pg.evaluate(async () => {
    const I = N.Isore, out = {};
    const build = async (ms) => { N.App.p._rev++; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, ms || 900)); };
    const fresh = async (t) => { N.App.newFromTemplate(t); await new Promise((r) => setTimeout(r, 700)); return N.App.p; };
    const cnt = (f) => { let n = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && f(m)) n++; }); return n; };
    // kukulės
    const dorm = Object.keys(N.ROOF_WIN).filter((k) => N.ROOF_WIN[k].kind === 'dormer'), dres = [];
    for (const id of dorm) { const p = await fresh('seimos-100'); p.roof.pitch = 45; p._rev++; const r = I.windows.add(p, id, 'main'); await build(700); dres.push([id, !!r.ok, cnt((m) => m.userData.part === 'roofwin')]); }
    out.dorm = dres;
    out.sky = Object.keys(N.ROOF_WIN).filter((k) => /skylight|flat-dome/.test(N.ROOF_WIN[k].kind)).length;
    // terasos variantai
    const dk = I.roofs.deckVariants, dkres = [];
    for (const v of dk) { const p = await fresh('vila-220'); const r = I.roofs.setDeckVariant(p, v.id, 'main'); await build(700); const m = N.RoofGeo.model(p).roofs.find((q) => q.id === 'main'); dkres.push([v.id, !!r.ok, !!(m && m.deck), m && m.deck ? m.deck.rails.length : 0, m && m.deck ? m.deck.mat : null, N.estimate(p).total]); }
    out.deck = dkres;
    // mansarda
    const mv = I.roofs.mansardVariants, mres = [];
    for (const v of mv) { const p = await fresh('seimos-100'); const r = I.roofs.setMansard(p, v.id); await build(900); const lg = N.RoofGeo.legacyFaces ? N.RoofGeo.legacyFaces(p) : null; mres.push([v.id, !!r.ok, lg ? Math.round(lg.area * 10) / 10 : 0, cnt((m) => m.userData.part === 'roof'), Math.round(N.estimate(p).total), lg ? lg.faces.map((f) => f.pitch).filter((x, i, a) => a.indexOf(x) === i).join('/') : '']); }
    out.mans = mres;
    return out;
  });
  const placed = R.dorm.filter((d) => d[1] && d[2] > 0);
  chk(R.dorm.length >= 10, `kukulių / frontonėlių variantų: ${R.dorm.length}`);
  chk(placed.length >= 10, `įdedama ir matoma 3D: ${placed.length}/${R.dorm.length}` + (placed.length < R.dorm.length ? ' (nepavyko: ' + R.dorm.filter((d) => !(d[1] && d[2] > 0)).map((d) => d[0]).join(', ') + ')' : ''));
  chk(R.sky >= 10, `stoglangių variantų (dydžiai + plokščio stogo kupolai): ${R.sky}`);
  chk(R.deck.length >= 10 && R.deck.every((d) => d[1] && d[2] && d[3] >= 2), `stogo terasos variantai: ${R.deck.length}, visi su turėklais`);
  chk(new Set(R.deck.map((d) => d[4])).size >= 6, 'terasos dangos skiriasi: ' + [...new Set(R.deck.map((d) => d[4]))].length + ' medžiagos');
  chk(R.mans.length >= 10 && R.mans.every((m) => m[1] && m[2] > 50 && m[3] > 0), `mansardos variantai: ${R.mans.length}, visi nubraižomi`);
  chk(new Set(R.mans.map((m) => m[2])).size >= 10 && new Set(R.mans.map((m) => m[4])).size >= 8, 'mansardų stogo plotas / kaina skiriasi (' + new Set(R.mans.map((m) => m[2])).size + ' skirtingi plotai)');
  chk(!errs.length, 'be klaidų' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  console.log(`\n${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})();
