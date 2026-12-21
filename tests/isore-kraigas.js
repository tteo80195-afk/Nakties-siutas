// X / Išorė (kritikas 31): KRAIGO KRYPTIES PASIRINKIMAS – kiekvienam stogui / tūriui kraigą galima pasukti 90° (išilgai / skersai), frontonų pusė pasikeičia.
// Visi stogų tipai (dvišlaitis, keturšlaitis, barnhouse, vienšlaitis, drugelis, mansarda) pagrindiniam stogui + atskira dalis (garažas); 3D nubraižoma, stogas dengia kontūrą.
// Naudojimas: node tests/isore-kraigas.js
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
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && N.Isore && N.Isore.roofs && N.Isore.roofs.setRidge, null, { timeout: 90000 });
  await pg.evaluate(() => N.Isore.load());
  const R = await pg.evaluate(async () => {
    const out = [], I = N.Isore;
    const dirOf = (p) => { // kraigo kryptis iš modelio: ridge linijos arba frontonų normalės arba legacy hip / valley
      const m = N.RoofGeo.model(p), main = m.main; let dx = 0, dy = 0, gx = 0, gy = 0;
      (main.lines && main.lines.ridge || []).forEach((l) => { dx += Math.abs(l.b[0] - l.a[0]); dy += Math.abs(l.b[1] - l.a[1]); });
      (main.walls || []).forEach((w) => { gx += Math.abs(w.o[0]); gy += Math.abs(w.o[1]); });
      const lg = N.RoofGeo.legacyFaces ? N.RoofGeo.legacyFaces(p) : null;
      if (lg && lg.type === 'butterfly') (lg.lines.valley || []).forEach((l) => { dx += Math.abs(l.b[0] - l.a[0]); dy += Math.abs(l.b[1] - l.a[1]); });
      if (lg && lg.type === 'mansard') lg.faces.filter((f) => f.pitch < 40).forEach((f) => { const xs = f.P2.map((q) => q[0]), ys = f.P2.map((q) => q[1]); if (f.P2.length === 4) { dx += Math.max(...xs) - Math.min(...xs); dy += Math.max(...ys) - Math.min(...ys); } });
      return { rx: dx > dy ? 'x' : dy > dx ? 'y' : '=', g: gx > gy ? 'x' : gy > gx ? 'y' : '=', n: (main.faces || []).length + (lg ? lg.faces.length : 0) };
    };
    for (const tpl of ['seimos-100', 'l-150']) for (const type of ['gable', 'hip', 'barn', 'shed', 'butterfly', 'mansard']) {
      N.App.newFromTemplate(tpl); await new Promise((r) => setTimeout(r, 700)); const p = N.App.p;
      p.roof.type = type; if (type === 'barn') p.roof.pitch = 45; delete p.roof.ridge; p._rev++;
      const a = dirOf(p); I.roofs.setRidge(p, 'along', 'main'); const al = dirOf(p); I.roofs.setRidge(p, 'across', 'main'); const ac = dirOf(p);
      p._rev++; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 900)); let meshes = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData.stage === 'roof') meshes++; });
      const cov = N.RoofGeo.coverage ? N.RoofGeo.coverage(p) : null;
      out.push({ tpl, type, a, al, ac, meshes, cov: cov && cov.covered });
    }
    // atskira dalis (garažas)
    N.App.newFromTemplate('su-garazu-120'); await new Promise((r) => setTimeout(r, 700)); const p = N.App.p, rf = p.roofs[0];
    rf.type = 'gable'; delete rf.ridge; p._rev++;
    const g = (r) => { const m = N.RoofGeo.model(p), rec = m.roofs.find((q) => q.part); let gx = 0, gy = 0; (rec.walls || []).forEach((w) => { gx += Math.abs(w.o[0]); gy += Math.abs(w.o[1]); }); return gx > gy ? 'x' : gy > gx ? 'y' : '='; };
    const part = {}; I.roofs.setRidge(p, 'along', rf.id); part.auto = g(); I.roofs.setRidge(p, 'across', rf.id); part.flip = g(); I.roofs.setRidge(p, 'auto', rf.id); part.back = g();
    return { out, part };
  });
  for (const r of R.out) {
    let good;
    if (r.type === 'shed') good = r.al.g !== r.ac.g && r.meshes > 0;
    else if (r.type === 'butterfly' || r.type === 'mansard') good = r.al.rx !== '=' && r.al.rx !== r.ac.rx && r.meshes > 0 && r.ac.n > 0;
    else good = r.al.rx !== '=' && r.ac.rx !== '=' && r.al.rx !== r.ac.rx && r.meshes > 0 && (r.cov == null || r.cov > 0.9);
    chk(good, `${r.tpl} / ${r.type}: išilgai → skersai: kraigas ${r.al.rx} → ${r.ac.rx}, frontonai ${r.al.g} → ${r.ac.g}, 3D ${r.meshes}, dengimas ${r.cov != null ? Math.round(r.cov * 100) + ' %' : '–'}`);
  }
  chk(R.part.auto !== R.part.flip, `atskira dalis (garažas): frontonų pusė išilgai ${R.part.auto} → skersai ${R.part.flip} (auto ${R.part.back})`);
  chk(!errs.length, 'be klaidų' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  console.log(`\n${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})();
