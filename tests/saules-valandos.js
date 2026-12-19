const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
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
  // Saulės valandų žemėlapis (sunhours.js): tinklelio (canvas) rezultatas prieš tikslų skaičiavimą taškuose
  // (kiekvienam 10 min. žingsniui – ar taškas bet kuriame šešėlio daugiakampyje), ir analitinis atvejis – šešėlio ilgis vidurdienį.
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForTimeout(2500);
  const out = [];
  for (const [tpl, doy] of [['seimos-100', 80], ['seimos-100', 172], ['kubas-160', 80], ['vila-220', 355], ['l-150', 172]]) {
    const r = await pg.evaluate(async ([tpl, doy]) => {
      N.App.newFromTemplate(tpl); await new Promise((r) => setTimeout(r, 1200));
      const p = N.App.p, G = N.G;
      const t0 = performance.now();
      const res = N.SunHours.compute(p, doy);
      const ms = performance.now() - t0;
      const g = N.Sun.site(p), day = N.Sun.day(doy, g.lat, g.lon);
      const steps = [];
      for (let h = day.rise + 1 / 12; h < day.set; h += 1 / 6) { const sp = N.Sun.pos(doy, h, g.lat, g.lon); if (sp.alt > 0) steps.push(sp); }
      const shapes = steps.map((sp) => (sp.alt > 2 ? N.shadowShapes(p, sp) : null));
      // pseudo-atsitiktiniai taškai tinklelio langelių centruose
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const diffs = [];
      let tries = 0;
      while (diffs.length < 300 && tries++ < 5000) {
        const c = Math.floor(rnd() * res.cols), rr = Math.floor(rnd() * res.rows);
        const v = res.hours[rr * res.cols + c];
        if (Number.isNaN(v)) continue;
        const q = [res.x0 + (c + 0.5) * res.cell, res.y0 + (rr + 0.5) * res.cell];
        let ref = 0;
        shapes.forEach((sh) => { if (sh && !sh.some((poly) => poly.length >= 3 && G.inPoly(q, poly))) ref += 1 / 6; });
        diffs.push(Math.abs(ref - v));
      }
      diffs.sort((a, b) => a - b);
      return { tpl, doy, cell: res.cell, cols: res.cols, rows: res.rows, ms: Math.round(ms), dayH: +res.dayHours.toFixed(2), n: diffs.length,
        mean: +(diffs.reduce((a, b) => a + b, 0) / diffs.length).toFixed(3), p95: +diffs[Math.floor(diffs.length * 0.95)].toFixed(2), within05: +(diffs.filter((d) => d <= 0.5).length / diffs.length * 100).toFixed(1) };
    }, [tpl, doy]);
    out.push(r); console.log(JSON.stringify(r));
  }
  // analitinis: šešėlio ilgis vidurdienį už plokščio stogo namo (kubas-160) – lyginama su aukštis / tan(alt)
  const an = await pg.evaluate(async () => {
    N.App.newFromTemplate('kubas-160'); await new Promise((r) => setTimeout(r, 1200));
    const p = N.App.p, G = N.G, g = N.Sun.site(p);
    // vietinis vidurdienis lygiadienį: didžiausias aukštis
    let best = null; for (let h = 11; h < 15; h += 1 / 60) { const sp = N.Sun.pos(80, h, g.lat, g.lon); if (!best || sp.alt > best.alt) best = Object.assign({ h }, sp); }
    const sh = N.shadowShapes(Object.assign({}, p, { items: [] }), best); // tik namas, be medžių
    const pts = sh.flat();
    const north = +(p.site || {}).north || 0;
    // šešėlio kryptis plane (nuo saulės): az + 180 + north
    const b = ((best.az + 180 + north) * Math.PI) / 180, dir = [Math.sin(b), -Math.cos(b)];
    const foot = N.levelPolys(p, 0).flat();
    const reach = Math.max(...pts.map((q) => q[0] * dir[0] + q[1] * dir[1])) - Math.max(...foot.map((q) => q[0] * dir[0] + q[1] * dir[1]));
    // plokščias stogas be stogo plokštumų: šešėlį meta viršutinio aukšto dėžė + 40 cm stogo sluoksniai (stiklinės terasos turėklai šešėlio nemeta)
    const lv = N.groundLevels(p), topL = lv[lv.length - 1], L = N.getLevel(p, topL);
    const top = N.levelZ(p, topL) + L.height + 40;
    const expect = (top + 45) / Math.tan((best.alt * Math.PI) / 180);
    return { hour: +best.h.toFixed(2), alt: +best.alt.toFixed(2), topCm: Math.round(top), reachCm: Math.round(reach), expectCm: Math.round(expect), diffPct: +(((reach - expect) / expect) * 100).toFixed(2) };
  });
  console.log('ANALITINIS', JSON.stringify(an));
  const ok = out.every((r) => r.within05 >= 95) && Math.abs(an.diffPct) <= 1;
  console.log(`SAULĖS VALANDOS: ${ok ? 'OK' : 'NEPAVYKO'} · ${out.map((r) => r.tpl + '/' + r.doy + ' ' + r.within05 + '% ±0,5 h, ' + r.ms + ' ms').join('; ')}`);
  console.log('ERR', errs.filter((e) => !/deprecated|GPU stall/.test(e)).join('\n') || '-');
  await b.close(); srv.close();
})();
