/* Aplinka (L), KRITIKA 2125: S10 – tarp garažo vartų ir įvažiavimo nebelieka pievos (danga iki vartų, plotis = vartai + 0,5 m, latakas prieš vartus; sąmatoje DET-LIE-04);
   S15 – „šlaito“ šablonai su reljefu pagal pavadinimą (šlaitas leidžiasi į garažo vartų pusę). Paleidimas: node tests/aplinka-garazas-sablonai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' }[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(async () => {
    const A = N.App, S = N.Core.site, G = N.G, out = { gar: [], slope: [], flat: [] }; const w = (ms) => new Promise((r) => setTimeout(r, ms));
    const ids = (N.TEMPLATES || []).map((t) => t.id).concat(N.TplPlus && N.TplPlus.list ? N.TplPlus.list().map((t) => t.id) : []);
    for (const id of ids.filter((i) => /garaz/.test(i)).slice(0, 8)) {
      A.newFromTemplate(id); await w(500); const p = A.p, ds = S.garageDoors(p); if (!ds.length) continue;
      const zones = p.rooms.filter((r) => N.isOutdoor(r) && (r.level || 0) === 0 && r.type !== 'lawn' && r.pts && r.pts.length >= 3);
      const gaps = ds.map((d) => { for (let s = 5; s <= 2500; s += 10) { const q = [d.c[0] + d.n[0] * s, d.c[1] + d.n[1] * s]; if (zones.some((r) => G.inPoly(q, r.pts))) return s; } return null; });
      N.Core.derive.invalidate(p); const L = S.derive(p).lines; out.gar.push({ id, doors: ds.length, gaps, links: p.rooms.filter((r) => r.link).length, chan: L.filter((l) => l.code === 'DET-LIE-04').reduce((t, l) => t + l.qty, 0) });
    }
    const tp = (N.TEMPLATES || []).concat(N.TplPlus && N.TplPlus.all ? N.TplPlus.all() : []);
    for (const id of ['inf-2a-1r-4m-02', 'inf-2a-0r-4m-08', 'inf-2a-0r-3m-09', 'inf-3a-1r-3m-01', 'inf-1a-1r-2m-01', 'kompaktiskas-110', 'seimos-100']) {
      A.newFromTemplate(id); await w(500); const p = A.p, s = p.site || {}; const rec = { id, slope: s.slope, key: s.relief && s.relief.key, dir: s.relief && s.relief.dir, flatGround: null };
      const hr = N.Terrain.houseRect(p); const g1 = N.Terrain.ground(p, hr.x0, hr.y0), g2 = N.Terrain.ground(p, hr.x1, hr.y1), g3 = N.Terrain.ground(p, hr.x0, hr.y1), g4 = N.Terrain.ground(p, hr.x1, hr.y0); rec.range = Math.max(g1, g2, g3, g4) - Math.min(g1, g2, g3, g4);
      (/^inf-/.test(id) ? out.slope : out.flat).push(rec);
    }
    return out;
  });
  console.log(JSON.stringify(R).slice(0, 900));
  ok(R.gar.length >= 2, 'rasta šablonų su garažo vartais: ' + R.gar.map((g) => g.id).join(', '));
  R.gar.forEach((g) => ok(g.gaps.every((x) => x != null && x <= 40) && g.chan > 1, `${g.id}: danga iki vartų (tarpas ${g.gaps.join('/')} cm ≤ 40), latakas ${g.chan.toFixed(1)} m, jungčių ${g.links}`));
  R.slope.forEach((s) => ok(s.key === 'slope' && s.range > 40, `${s.id}: reljefas pagal pavadinimą (${s.key}, kryptis ${s.dir}°, aukščių skirtumas po namu ${Math.round(s.range)} cm)`));
  R.flat.forEach((s) => ok(!s.key, `${s.id}: lygus sklypas lieka lygus`));
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
