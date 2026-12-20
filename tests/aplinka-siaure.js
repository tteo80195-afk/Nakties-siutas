/* Aplinka (L): numatytoji šiaurė (įėjimas iš šiaurės): N.Core.site.defaultNorth visiems šablonams; su nustatyta šiaure normų insoliacija nebe „Nepatikrinta“.
   Paleidimas: node tests/aplinka-siaure.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => {
    const A = N.App, S = N.Core.site, out = { n: 0, bad: [], by: {}, unch: [] };
    for (const t of N.TEMPLATES) {
      A.newFromTemplate(t.id); out.n++;
      const d = S.defaultNorth(A.p); out.by[d] = (out.by[d] || 0) + 1;
      if (![0, 90, 180, 270].includes(d)) out.bad.push(t.id);
      // įėjimas iš šiaurės: pagrindinių durų normalė po pasukimo žiūri į šiaurę (± 45°)
      const n = N.Terrain.entranceNormal(A.p);
      if (n) { const az = (Math.atan2(n[0], -n[1]) * 180 / Math.PI - d + 720) % 360; if (!(az < 45 || az > 315)) out.bad.push(t.id + ':az' + Math.round(az)); }
      if (t.id === 'seimos-100') {
        A.p.site.north = d; A.commit();
        const c = N.Norms.checklist(A.p).find((x) => x.codes && x.codes.includes('sun'));
        out.sunState = c && c.state; out.sunReason = c && c.reason;
        A.p.site.north = undefined; delete A.p.site.north; A.commit();
        const c0 = N.Norms.checklist(A.p).find((x) => x.codes && x.codes.includes('sun'));
        out.sunNoNorth = c0 && c0.state;
      }
    }
    A.newFromTemplate('seimos-100'); A.p.site.street = 'N'; out.streetN = S.defaultNorth(A.p); A.p.site.street = 'E'; out.streetE = S.defaultNorth(A.p);
    return out;
  });
  ok(r.n >= 29, `šablonų ${r.n}`);
  ok(!r.bad.length, 'numatytoji šiaurė 0/90/180/270 ir durys žiūri į šiaurę visiems šablonams' + (r.bad.length ? ' – ' + r.bad.join(',') : '') + ' ' + JSON.stringify(r.by));
  ok(r.streetN === 0 && r.streetE === 90, 'gatvė viršuje → 0°, dešinėje → 90°');
  ok(r.sunState && r.sunState !== 'nepatikrinta', `su nustatyta šiaure insoliacija: ${r.sunState}`);
  ok(r.sunNoNorth === 'nepatikrinta', 'be šiaurės (kol P neįrašo numatytosios) – „nepatikrinta“ kaip anksčiau');
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
