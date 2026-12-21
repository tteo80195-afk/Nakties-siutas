// ĖJIMAS 33: E – langai ir lauko durys (e4-ejimas-saveikos.js + P doorToggle). Šablonas dviaukstis-180.
// Tikrinama: prie lango iš vidaus – „E – atidaryti langą“, E – lango stiklas paslepiamas, varčia pasisuka į kambarį (≥ 60°), užuomina
// „uždaryti langą“, E – uždaroma (stiklas grąžintas, persidengimas pašalintas); lauko durys į kiemą / terasą – E atidaro ir uždaro.
// Kadras: docs/reports/ejimas33/po-11-langas.jpg. Paleidimas: node tests/ejimas-langai.js („EJIMAS-LANGAI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), OUT = path.join(__dirname, '..', 'docs', 'reports', 'ejimas33');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 560, height: 560 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || /ėjimo sąveikos|ėjimo sluoksniai/.test(m.text())) && !/GPU stall|GL Driver|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180'));
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd, null, { timeout: 30000 });
  await pg.evaluate(() => N.App.setCamType('third'));
  await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
  await pg.waitForTimeout(3000);
  await pg.addScriptTag({ content: `
    window.__sim = function (sec, e) { const v = N.App.v3, w = v.walk, dt = 1 / 30; v._hold = true; N.Ejimas.quality = 'med'; w.keys.clear();
      for (let i = 0; i < Math.round(sec / dt); i++) { if (e && i === 6) v.doorToggle(); v._walkStep(dt); v._applyWalkCam(); v._doorsTick(dt); const f = v._figPre(dt); if (f) v.scene.remove(f); }
      N.Ejimas.quality = null; return v.figState(); };
    /** Taškas angos o kambario pusėje (dist cm nuo sienos ašies), veidu į angą; null – jei nėra / užimta. */
    window.__front = function (o, dist) { const v = N.App.v3, g = N.levelGeom(N.App.p, o.level || 0), at = g.openings.find((q) => q.o === o); if (!at || !at.wall) return null;
      const wl = at.wall, L = N.G.dist(wl.a, wl.b), u = [(wl.b[0] - wl.a[0]) / L, (wl.b[1] - wl.a[1]) / L], n = [-u[1], u[0]], c = [wl.a[0] + u[0] * at.along, wl.a[1] + u[1] * at.along];
      for (const sg of [1, -1]) { const q = [c[0] + n[0] * sg * dist, c[1] + n[1] * sg * dist], cc = v._collide(q[0], q[1], o.level || 0);
        if (Math.hypot(cc[0] - q[0], cc[1] - q[1]) < 2 && v._insideAt(q[0], q[1], o.level || 0)) return { q, yaw: Math.atan2(c[1] - q[1], c[0] - q[0]), out: !v._insideAt(c[0] - n[0] * sg * dist, c[1] - n[1] * sg * dist, o.level || 0) }; }
      return null; };
  ` });
  // --- langas ---
  const Wn = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk;
    for (const o of N.App.p.openings.filter((q) => q.kind === 'window' && (q.level || 0) === 0 && (q.sill || 0) < 150 && q.style !== 'fixed')) {
      const f = window.__front(o, 85); if (!f) continue;
      v.walkStart(f.q[0], f.q[1], 0); w.yaw = w.body = f.yaw; v._ejAct = null;
      const s0 = window.__sim(0.4); if (!/langą/.test(s0.hint)) continue;
      const grp = v.ctx.pick.get(o.id), glass = grp.children.filter((m) => m.isMesh && m.material.transparent);
      const s1 = window.__sim(1.0, true), fr = v._ejFronts.find((q) => q.key === 'w:' + o.id);
      const st = { hint0: s0.hint, hint1: s1.hint, glassHidden: glass.every((m) => !m.visible), ang: fr ? +Math.abs(fr.piv.rotation.y).toFixed(2) : 0, ov: fr ? fr.g.visible : false, reach: s1.reach };
      return { o: o.id, st, keep: true };
    }
    return { none: true };
  });
  chk(!Wn.none && /^E – atidaryti langą/.test(Wn.st.hint0), 'langas: užuomina „E – atidaryti langą“', Wn.none ? Wn : Wn.st.hint0);
  if (!Wn.none) {
    chk(Wn.st.glassHidden && Wn.st.ov && Wn.st.ang > 1.05, 'langas: E – atsidaro (stiklas paslėptas, varčia ≥ 60° į kambarį)', Wn.st);
    chk(/uždaryti langą/.test(Wn.st.hint1), 'langas: užuomina „E – uždaryti langą“', Wn.st.hint1);
    await pg.evaluate(() => { const v = N.App.v3, w = v.walk, bd = w.body, fx = Math.cos(bd), fz = Math.sin(bd), X = w.x / 100, Z = w.y / 100; v._hold = true;
      v.cam.position.set(X - fx * 1.6 - fz * 1.3, w.fy + 1.7, Z - fz * 1.6 + fx * 1.3); v.cam.lookAt(X + fx * 0.7, w.fy + 1.2, Z + fz * 0.7); v.cam.updateMatrixWorld();
      const f = v._figPre(1 / 30); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f); });
    await pg.screenshot({ path: path.join(OUT, 'po-11-langas.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } });
    const cl = await pg.evaluate((id) => { const v = N.App.v3; window.__sim(1.2, true); const grp = v.ctx.pick.get(id); return { glassBack: grp.children.filter((m) => m.isMesh && m.material.transparent).every((m) => m.visible), left: (v._ejFronts || []).filter((q) => q.key === 'w:' + id).length }; }, Wn.o);
    chk(cl.glassBack && cl.left === 0, 'langas: E – uždaroma (stiklas grąžintas, persidengimas pašalintas)', cl);
  }
  // --- lauko durys į kiemą / terasą (P doorToggle) ---
  const D = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk;
    for (const o of N.App.p.openings.filter((q) => q.kind === 'door' && (q.level || 0) === 0)) {
      const f = window.__front(o, 85); if (!f || !f.out) continue; // tik lauko durys (kita pusė – lauke)
      v.walkStart(f.q[0], f.q[1], 0); w.yaw = w.body = f.yaw; v._ejAct = null;
      // nueinama 1,6 m atgal, kad durys neatsidarytų pačios (priėjus), tada žiūrima į jas
      const ds = v.ctx._doors; const near = () => ds.slice().sort((a, b) => Math.hypot(a.p.x * 100 - w.x, a.p.z * 100 - w.y) - Math.hypot(b.p.x * 100 - w.x, b.p.z * 100 - w.y))[0];
      const d0 = near(); if (!d0) continue;
      window.__sim(0.3); const c0 = d0.cur;
      window.__sim(1.0, true); const c1 = d0.cur, f1 = d0.force;
      window.__sim(1.0, true); const c2 = d0.cur, f2 = d0.force;
      return { o: o.id, type: o.type, c0: +c0.toFixed(2), c1: +c1.toFixed(2), f1, c2: +c2.toFixed(2), f2 };
    }
    return { none: true };
  });
  chk(!D.none && ((D.c1 > 0.9 && D.c2 < 0.1) || (D.c1 < 0.1 && D.c2 > 0.9)), 'lauko durys: E – atidaroma / uždaroma (priėjus durys pačios pradeda atsidaryti – E perjungia)', D);
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-LANGAI: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
