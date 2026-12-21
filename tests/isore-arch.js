// X / Išorė (ARCHITEKTŪRINIAI BRUOŽAI): balkonas, prancūziškas balkonas, erkeris, prieangis, pergolė, stoginė, žiemos sodas, kampinis / panoraminis langas.
// Kiekvienam tipui ≥ 10 variantų; kiekvienas variantas: įdedamas, nubraižomas 3D (be klaidų), įtraukiamas į sąmatą, be mirgančių sluoksnių. Naudojimas: node tests/isore-arch.js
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
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && N.Isore && N.IsoreArch && N.IsoreKit, null, { timeout: 90000 });
  await pg.evaluate(() => N.Isore.load());
  await pg.addScriptTag({ content: require('../tools/isore-zfight.js') });
  const R = await pg.evaluate(async () => {
    const A = N.IsoreArch, out = { types: {}, bad: [], est: {}, zf: [] };
    const build = async (ms) => { N.App.p._rev++; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, ms || 900)); };
    const cnt = (type) => { let n = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData.zone && m.userData.zone.indexOf('arch:' + type) === 0) n++; }); return n; };
    N.App.newFromTemplate('dviaukstis-180'); await new Promise((r) => setTimeout(r, 1200));
    for (const type of Object.keys(A.types)) {
      const vs = A.variants(type); out.types[type] = { n: vs.length, ids: new Set(vs.map((v) => v.id)).size, ascii: vs.every((v) => /^[a-z0-9-]+$/.test(v.id)), en: vs.every((v) => N.I18N.en[v.name]) };
      let withMeshes = 0, withLines = 0;
      for (const v of vs) {
        const p = N.App.p; p.exterior.arch = [];
        const r = A.add(p, { type, variant: v.id, side: 'S', corner: 'SE' });
        if (!r.ok) { out.bad.push(type + '/' + v.id + ': ' + r.why); continue; }
        await build(700);
        if (cnt(type) > 0) withMeshes++; else out.bad.push(type + '/' + v.id + ': 3D tuščias');
        if (A.lines(p).length > 0) withLines++; else out.bad.push(type + '/' + v.id + ': be sąmatos');
      }
      out.types[type].meshes = withMeshes; out.types[type].lines = withLines;
      // sąmata auga
      const p = N.App.p; p.exterior.arch = []; const e0 = N.estimate(p).total; A.add(p, { type, variant: vs[0].id, side: 'S', corner: 'SE' }); out.est[type] = Math.round(N.estimate(p).total - e0);
      // z-fighting su šiuo tipu
      await build(1200); out.zf.push(type + ':' + window.__isoreZF().groups.filter((g) => g.cm2 >= 50 && /arch/.test(g.k)).map((g) => g.k + ' ' + g.cm2).join(';'));
      p.exterior.arch = [];
    }
    // pašalinimas ir API
    const p = N.App.p; const r = A.add(p, { type: 'bay', variant: A.variants('bay')[0].id, side: 'S' }); const id = r.rec.id; const had = A.list(p).length; A.remove(p, id); out.rm = [had, A.list(p).length, A.summary(p).count];
    return out;
  });
  for (const [t, s] of Object.entries(R.types)) {
    chk(s.n >= 10 && s.ids === s.n && s.ascii && s.en, `${t}: ${s.n} variantų, unikalūs id, EN vertimai`);
    chk(s.meshes === s.n && s.lines === s.n, `${t}: visi ${s.n} variantų nubraižomi (${s.meshes}) ir įtraukiami į sąmatą (${s.lines})`);
  }
  chk(!R.bad.length, 'be nepavykusių variantų' + (R.bad.length ? ': ' + R.bad.slice(0, 4).join('; ') : ''));
  for (const [t, v] of Object.entries(R.est)) chk(v > 0, `${t}: sąmata auga ${v} €`);
  chk(R.zf.every((x) => /:$/.test(x)), 'sluoksniai nemirga (arch zonos)' + (R.zf.some((x) => !/:$/.test(x)) ? ': ' + R.zf.filter((x) => !/:$/.test(x)).join(' | ') : ''));
  chk(R.rm[0] === 1 && R.rm[1] === 0 && R.rm[2] === 0, 'pašalinimas');
  chk(!errs.length, 'be klaidų' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  console.log(`\n${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})();
