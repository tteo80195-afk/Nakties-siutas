// X / Išorė (FABLE „Viskas namuose“ – ANT NAMO): segmentiniai garažo vartai (6 variantai, medžio imitacija), saulės elektrinė (moduliai pagal stogo plokštumą),
// šilumos siurblio / kondicionieriaus blokai, vaizdo kameros ir sirena ant fasado. 3D procedūrinis, katalogo kodai: garazo-vartai, saules-elektrine,
// silumos-siurblys, kondicionierius, apsauga-kameros. Naudojimas: node tests/isore-fable.js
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
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && N.Isore && N.IsoreFable, null, { timeout: 90000 });
  await pg.evaluate(() => N.Isore.load());
  const R = await pg.evaluate(async () => {
    const build = async (ms) => { N.App.p._rev++; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, ms || 2000)); };
    const zones = () => { const z = {}; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData.zone) z[m.userData.zone] = (z[m.userData.zone] || 0) + 1; }); return z; };
    const F = N.Core.facade, FB = N.IsoreFable, out = {};
    out.catalog = { garage: FB.garage.fable, g: FB.garage.variants.length, s: FB.solar.fable, sv: FB.solar.variants.length, ev: FB.equip.variants.length, hp: FB.equip.heatpump.fable, ac: FB.equip.ac.fable, cam: FB.equip.camera.fable };
    // garažo vartai
    N.App.newFromTemplate('su-garazu-120'); await new Promise((r) => setTimeout(r, 1200));
    let p = N.App.p; const door = p.openings.find((o) => /garage/.test(o.type));
    const gv = {};
    for (const v of FB.garage.variants) {
      door.color = v.c.toLowerCase(); door.gvar = v.id; if (v.wood) door.gwood = 1; else delete door.gwood;
      await build(1200);
      let wood = 0, seg = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.part === 'opening' || (m.isMesh && m.parent && m.parent.userData && m.parent.userData.part === 'opening')) { if (m.material && m.material.map && m.material.color && /^f/i.test(m.material.color.getHexString()) && !m.material.transparent && m.geometry.parameters && m.geometry.parameters.height > 0.3) wood++; seg++; } });
      gv[v.id] = { wood };
    }
    out.gv = gv;
    // saulės elektrinė
    const sol = {};
    for (const t of ['seimos-100', 'su-garazu-120', 'klasika-mansarda', 'l-150', 'keturslaitis-140', 'vila-220', 'dviaukstis-180']) {
      N.App.newFromTemplate(t); await new Promise((r) => setTimeout(r, 900)); p = N.App.p;
      p.exterior.solar = { variant: 'full-black' }; p._rev++;
      const m = F.solarModel(p), full = m.n;
      p.exterior.solar = { variant: 'juodi-sidabro-remas', kW: 5 }; p._rev++;
      const m5 = F.solarModel(p);
      // moduliai viduje šlaito, 30 cm nuo kraštų, ne ant stoglangių
      const G = N.G; let edge = 1e9, onWin = 0;
      const wins = (p.roof.windows || []).filter((w) => w && w.x != null);
      for (const md of m.modules) {
        if (md.rack) continue;
        const faces = N.RoofGeo.model(p).roofs.flatMap((r) => r.faces || []);
        const cen = [(md.pts[0][0] + md.pts[2][0]) / 2, (md.pts[0][1] + md.pts[2][1]) / 2], fs = faces.filter((q) => q.P2 && G.inPoly(cen, q.P2));
        if (!fs.length) { edge = -1; break; }
        // moduliai klojami ant vieno šlaito (kiti persidengiantys šlaitai – apvalkalo gaubtinė): imamas šlaitas, nuo kurio kraštų toliausiai
        let best = -1; for (const f of fs) { let e = 1e9; for (const q of md.pts) for (let i = 0; i < f.P2.length; i++) e = Math.min(e, G.proj(f.P2[i], f.P2[(i + 1) % f.P2.length], [q[0], q[1]]).d); best = Math.max(best, e); }
        edge = Math.min(edge, best);
        if (wins.some((w) => md.pts.some((q) => Math.hypot(q[0] - w.x, q[1] - w.y) < 40))) onWin++;
      }
      await build(1600);
      sol[t] = { full, kW: m.kW, k5: m5.n, kW5: m5.kW, edge: Math.round(edge), onWin, racks: m.modules.filter((x) => x.rack).length, z: zones().solar || 0 };
      delete p.exterior.solar;
    }
    out.sol = sol;
    // įrenginiai
    N.App.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 1000)); p = N.App.p;
    const adds = []; for (const k of ['heatpump', 'ac', 'camera', 'siren']) adds.push(F.equip.add(p, { kind: k, side: 'S', var: k === 'siren' ? 'balta' : 'antracitas' }));
    await build(1800); const z1 = zones();
    const pos = F.equip.list(p).map((q) => ({ k: q.kind, z: q.z, g: q.ground, fable: q.fable }));
    // nesutampa su langais / durimis
    const g0 = N.levelGeom(p, 0); let overlap = 0;
    for (const q of F.equip.list(p)) for (const op of g0.openings) { if (!op.wall) continue; const c = [op.wall.a[0] + (op.wall.b[0] - op.wall.a[0]) * op.along / N.G.dist(op.wall.a, op.wall.b), op.wall.a[1] + (op.wall.b[1] - op.wall.a[1]) * op.along / N.G.dist(op.wall.a, op.wall.b)]; if (Math.hypot(c[0] - q.a[0], c[1] - q.a[1]) < op.o.w / 2 + 20) overlap++; }
    const sum = F.equip.summary(p);
    p.exterior.solar = { variant: 'full-black', kW: 8 }; p._rev++;
    const e1 = N.estimate(p), codes = F.fableLines(p).map((l) => l.code + ':' + l.qty), ids = (e1.lines || e1.items || []).map((l) => l.id);
    p.utilities = Object.assign({}, p.utilities, { heat: 'INZ-31' }); p._rev++;
    const codes2 = F.fableLines(p).map((l) => l.code), inz31 = N.HEATING['INZ-31'] || {};
    delete p.exterior.solar; p.utilities.heat = 'INZ-02'; p._rev++;
    F.equip.list(p).forEach((q) => F.equip.remove(p, q.id)); await build(1500);
    out.eq = { codes, ids, codes2, ambient31: !!inz31.ambient, ok: adds.map((a) => a.ok), z1, pos, overlap, sum, after: zones().equip || 0 };
    return out;
  });
  chk(R.catalog.garage === 'garazo-vartai' && R.catalog.g === 6 && R.catalog.s === 'saules-elektrine' && R.catalog.sv === 6 && R.catalog.ev === 6 && R.catalog.hp === 'silumos-siurblys' && R.catalog.ac === 'kondicionierius' && R.catalog.cam === 'apsauga-kameros', 'FABLE kodai ir variantų skaičius: garazo-vartai 6, saules-elektrine 6, įrenginių spalvos 6');
  chk(Object.keys(R.gv).length === 6, 'garažo vartai: visi 6 variantai nubraižomi be klaidų');
  for (const [t, s] of Object.entries(R.sol)) {
    if (/vila/.test(t)) chk(s.racks > 0 && s.z > 0, `${t}: plokščias stogas – ${s.racks} modulių ant 12° stovų`);
    else chk(s.full > 8 && s.z > 0 && s.edge >= 29 && s.onWin === 0, `${t}: ${s.full} modulių (${s.kW} kW), nuo šlaito kraštų ≥ ${s.edge} cm, ant stoglangių – ${s.onWin}`);
    chk(s.k5 <= Math.ceil(5 / 0.45) && s.kW5 <= 5.4 && s.k5 > 0, `${t}: galia ribojama 5 kW → ${s.k5} modulių (${s.kW5} kW)`);
  }
  chk(R.eq.ok.every(Boolean), 'įrenginiai: šilumos siurblys, kondicionierius, kamera, sirena pridėti pietinėje pusėje');
  chk((R.eq.z1.equip || 0) >= 4, `įrenginių 3D (${R.eq.z1.equip} tinklelių)`);
  chk(R.eq.overlap === 0, 'įrenginiai nesutampa su durimis / langais');
  chk(R.eq.sum.count === 4 && R.eq.sum.by['silumos-siurblys'] === 1 && R.eq.sum.by['kondicionierius'] === 1 && R.eq.sum.by['apsauga-kameros:kamera'] === 1 && R.eq.sum.by['apsauga-kameros:sirena'] === 1, 'santrauka KAINOMS pagal katalogo kodus');
  chk(R.eq.codes.some((c) => /^NAM-SAE-01-O:/.test(c)) && R.eq.codes.some((c) => c === 'NAM-APS-01-O:1') && !R.eq.codes.some((c) => /NAM-SIL/.test(c)) && R.eq.ids.includes('NAM-SAE-01-O'), 'sąmata: NAM-SAE-01 (tik viršijanti inžinerijos ELE-06 galią), NAM-APS-01; šilumos siurblys su INZ-02 nedubliuojamas – ' + R.eq.codes.join(', '));
  chk(R.eq.ambient31 || R.eq.codes2.includes('NAM-SIL-01-O'), 'su kitu šildymo būdu pridedamas NAM-SIL-01');
  chk(R.eq.after === 0, 'pašalinus – 3D dingsta');
  chk(!errs.length, 'be klaidų' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  console.log(`\n${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})();
