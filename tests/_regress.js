const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.APP_ROOT || require('path').join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message + '\n' + e.stack));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForTimeout(1500);
  await pg.screenshot({ path: 's1-start.png' });
  await pg.waitForTimeout(500);
  const res = await pg.evaluate(async () => {
    const out = [];
    for (const t of N.TEMPLATES) {
      const r = { id: t.id, err: [] };
      const p = N.normalize(t.build());
      const T = (name, f) => { const t0 = performance.now(); try { const v = f(); r[name] = Math.round(performance.now() - t0); return v; } catch (e) { r.err.push(name + ': ' + e.message); } };
      const e = T('est', () => N.estimate(p));
      if (e) { r.total = Math.round(e.total); if (!isFinite(e.total) || e.total <= 0) r.err.push('total ' + e.total); }
      const c = T('norms', () => N.Norms && N.Norms.check(p));
      if (c) r.normErr = c.filter((x) => x.level === 'err' || x.sev === 'err' || x.status === 'err').length;
      const en = T('energy', () => N.Norms && N.Norms.energy(p)); if (en) r.cls = en.cls || en.class;
      T('bom', () => N.BOM(p, e));
      T('csv', () => N.estimateCSV(p));
      T('eng', () => N.Eng && N.Eng.quantities(p));
      T('elev', () => N.Drawings && N.Drawings.sheetSVG(p, 'elev', 'S'));
      T('sect', () => N.Drawings && N.Drawings.sheetSVG(p, 'sect', N.Drawings.defaultSection(p)));
      T('dxf', () => N.DXF && N.DXF.toBytes(N.DXF.fromProject(p)).length);
      T('sched', () => e && N.Schedule.plan(e.stages, Date.now(), { events: true, seed: t.id }));
      out.push(r);
    }
    return out;
  });
  const bad = res.filter((r) => r.err.length);
  res.forEach((r) => console.log([r.id, r.total, 'normErr=' + r.normErr, r.cls, 'est' + r.est + 'ms', 'norms' + r.norms, 'elev' + r.elev, 'sect' + r.sect, 'dxf' + r.dxf, r.err.join(' | ')].join('  ')));
  console.log('TEMPLATES', res.length, 'WITH ERRORS', bad.length);
  console.log(errs.filter((e) => !/GL Driver|deprecated/.test(e)).join('\n') || 'NO CONSOLE ERRORS');
  await b.close(); srv.close();
})();
