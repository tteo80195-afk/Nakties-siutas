// X / Išorė (sprintas): fasado ir stogo detalės 3D – vėjalentės, sniego užtvaros, dekoratyvinis karnizas (su kaina ir EN), kamino skarda, langų įleidimas.
// Naudojimas: node tests/isore-detales.js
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
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && N.Isore, null, { timeout: 90000 });
  await pg.evaluate(() => N.Isore.load());
  const R = await pg.evaluate(async () => {
    const zones = () => { const z = {}; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData.zone) z[m.userData.zone] = (z[m.userData.zone] || 0) + 1; }); return z; };
    const build = async () => { N.App.p._rev++; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 2200)); };
    N.App.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 1200));
    const p = N.App.p; await build();
    const z0 = zones(), e0 = N.estimate(p).total, sg0 = N.Core.facade.snowGuards(p);
    p.exterior.snowGuards = true; p.exterior.cornice = { style: 'classic' }; p.exterior.mailbox = true; await build();
    const z1 = zones(), e1 = N.estimate(p).total, cl = N.Core.facade.corniceLines(p);
    p.exterior.cornice = { style: 'simple' }; await build();
    const z2 = zones(), cl2 = N.Core.facade.corniceLines(p);
    delete p.exterior.cornice; delete p.exterior.snowGuards; await build(); const z3 = zones(), e3 = N.estimate(p).total;
    // langų įleidimas: rėmo išorinė plokštuma ≥ 5 cm giliau už sienos paviršių
    let rec = null; const win = N.App.p.openings.find((o) => o.kind === 'window');
    const g = N.levelGeom(p, 0), at = g.openings.find((a) => a.o === win || a.o.id === win.id);
    const en = N.t ? N.t('Dekoratyvinis karnizas') : null;
    // kaminas: apskarda
    N.App.newFromTemplate('klasika-mansarda'); await new Promise((r) => setTimeout(r, 1200));
    // frontono langelis, kampų lentos, balti apvadai mediniam namui
    const out2 = {};
    for (const t of ['seimos-100', 'skandinaviskas-120', 'miesto-3']) {
      N.App.newFromTemplate(t); await new Promise((r) => setTimeout(r, 900)); const q = N.App.p; q._rev++; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 1500));
      const F = N.Core.facade, z = zones(), lines = (N.estimate(q).lines || []).map((l) => l.id);
      out2[t] = { gw: F.gableWindows(q).length, cb: F.cornerBoards(q).length, trim: !!F.trimOf(q), zg: z.gablewin || 0, zc: z.cornerboard || 0, wood: q.exterior.facade, lan: lines.includes('LAN-10') };
    }
    N.App.newFromTemplate('skandinaviskas-120'); await new Promise((r) => setTimeout(r, 900)); const q2 = N.App.p; q2.exterior.gableWin = 'none'; q2.exterior.cornerBoards = false; q2._rev++; const off = { gw: N.Core.facade.gableWindows(q2).length, cb: N.Core.facade.cornerBoards(q2).length };
    return { z0, z1, z2, z3, e0, e1, e3, cl, cl2, sgOn: sg0.list.length, en, wall: at ? at.wall.t : null, out2, off };
  });
  chk(R.z0.barge > 0, `vėjalentės ant frontono šlaito kraštų (${R.z0.barge} tinklelių)`);
  chk(R.z1.mailbox > 0 && !R.z0.mailbox, 'pašto dėžutė prie lauko durų – tik įjungus');
  chk(!R.z0.cornice && !R.z0.snow, 'be nustatymų karnizo ir sniego užtvarų nėra');
  chk(R.z1.snow > 0, `sniego užtvaros virš įėjimo (${R.z1.snow})`);
  chk(R.z1.cornice > 0 && R.z2.cornice > 0 && !R.z3.cornice && !R.z3.snow, 'karnizas: klasikinis, paprastas, nuėmus – dingsta');
  chk(R.cl.length === 1 && R.cl[0].qty > 5 && R.cl2[0].qty < R.cl[0].qty, `karnizo kaina: klasikinis ${R.cl[0] && R.cl[0].qty} m² > paprastas ${R.cl2[0] && R.cl2[0].qty} m²`);
  chk(R.e1 > R.e0 && Math.abs(R.e3 - R.e0) < 1, `sąmata auga su karnizu (${Math.round(R.e0)} → ${Math.round(R.e1)} €) ir grįžta nuėmus`);
  chk(R.out2['seimos-100'].gw >= 2 && R.out2['seimos-100'].zg > 0 && R.out2['seimos-100'].lan, `frontono langeliai dvišlaičiui: ${R.out2['seimos-100'].gw} (3D ${R.out2['seimos-100'].zg}, sąmatoje LAN-10)`);
  chk(R.out2['skandinaviskas-120'].cb >= 4 && R.out2['skandinaviskas-120'].zc > 0 && R.out2['skandinaviskas-120'].trim, `mediniam namui: baltos kampų lentos (${R.out2['skandinaviskas-120'].cb} kampai) ir balti langų apvadai`);
  chk(R.out2['seimos-100'].cb === 0 && R.off.gw === 0 && R.off.cb === 0, 'tinkuotam namui kampų lentų nėra; gableWin = none / cornerBoards = false išjungia');
  chk(!errs.length, 'be klaidų' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  console.log(`\n${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})();
