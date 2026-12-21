#!/usr/bin/env node
// P (STATYBININKO radiniai c, d): (1) pakeitus šiltinimą (exterior.insWall) išsaugotame ir automatiniame inžinerijos modelyje
// šildymas perskaičiuojamas – galia ir šildymo eilutės sąmatoje keičiasi; rankiniai inžinerijos pakeitimai lieka;
// (2) pašalinus inžinerijos tašką sąmata nepakyla (difuzoriai skaičiuojami tik iš taškų, ne iš ortakių atkarpų).
// Naudojimas: node tests/p-inzinerija-atnaujinimas.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } const ext = path.extname(p); s.writeHead(200, { 'Content-Type': { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' }[ext] || 'application/octet-stream' }); s.end(d); }); });
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  try {
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: true })); });
    await pg.reload(); await pg.waitForTimeout(1200);
    await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180'));
    await pg.waitForFunction(() => N.App.p && N.App.p.rooms.length > 3, null, { timeout: 60000 });
    const r = await pg.evaluate(() => {
      const A = N.App, p = A.p, E = N.Eng;
      const heatLines = () => { const D = N.Core.derive(p); const L = (D.takeoff && (D.takeoff.lines || D.takeoff)) || []; return (Array.isArray(L) ? L : []).filter((l) => /^INZ-8/.test(l.code || '')).map((l) => (l.code || '') + ':' + (+(l.qty || l.q || 0)).toFixed(2)).join(','); };
      const tot = () => { const D = N.Core.derive(p); return D.price && D.price.total; };
      const kW = (m) => (m && m.sum && m.sum.heat && (m.sum.heat.kW || m.sum.heat.total || m.sum.heat.load)) || null;
      const bump = (f) => { f(); p._rev = (p._rev || 0) + 1; N.Core.derive.invalidate && N.Core.derive.invalidate(p); };
      const out = {};
      // a) automatinis (transient) modelis
      const k0 = JSON.stringify(E.forEstimate(p).sum.heat), t0 = tot(), h0 = heatLines();
      const w0 = (p.exterior || {}).insWall;
      bump(() => { p.exterior = p.exterior || {}; p.exterior.insWall = 5; });
      const k1 = JSON.stringify(E.forEstimate(p).sum.heat), t1 = tot(), h1 = heatLines();
      out.auto = { changed: k0 !== k1, priceChanged: Math.abs(t1 - t0) >= 1, h0, h1, w0 };
      // b) išsaugotas modelis su rankiniu pakeitimu
      bump(() => { p.exterior.insWall = w0 == null ? 20 : w0; p.eng = E.generate(p); });
      const pt = (p.eng.elec || []).find((q) => q.k === 'pt' && q.t === 'socket');
      const nEl = (p.eng.elec || []).length;
      const s0 = JSON.stringify(p.eng.sum.heat), tb0 = tot();
      bump(() => { p.exterior.insWall = 5; });
      const fe = E.forEstimate(p), s1 = JSON.stringify(fe.sum.heat), tb1 = tot();
      out.saved = { same: fe === p.eng, changed: s0 !== s1, priceChanged: Math.abs(tb1 - tb0) >= 1, keptPts: (p.eng.elec || []).length === nEl, stale: E.stale(p) };
      // c) taško pašalinimas
      bump(() => { p.exterior.insWall = w0 == null ? 20 : w0; p.eng = E.generate(p); });
      const vs0 = p.eng.sum.vent && p.eng.sum.vent.diffusers, tc0 = tot();
      const victim = (p.eng.elec || []).find((q) => q.k === 'pt' && q.t === 'socket') || pt;
      bump(() => E.remove(p, victim.id));
      const vs1 = p.eng.sum.vent && p.eng.sum.vent.diffusers, tc1 = tot();
      out.remove = { vs0, vs1, d: +(tc1 - tc0).toFixed(2) };
      return out;
    });
    chk(r.auto.changed && r.auto.priceChanged, 'automatinis modelis: pakeitus šiltinimą šildymas ir sąmata perskaičiuojami', JSON.stringify(r.auto));
    chk(r.saved.same && r.saved.changed && r.saved.priceChanged, 'išsaugotas modelis: pakeitus šiltinimą šildymas perskaičiuojamas (modelis tas pats)', JSON.stringify(r.saved));
    chk(r.saved.keptPts && !r.saved.stale, 'išsaugotas modelis: taškai lieka, modelis nepasensta', JSON.stringify(r.saved));
    chk(r.remove.vs0 === r.remove.vs1, 'pašalinus elektros tašką difuzorių skaičius nesikeičia', JSON.stringify(r.remove));
    chk(r.remove.d <= 0, 'pašalinus inžinerijos tašką sąmata nepakyla', JSON.stringify(r.remove));
    chk(!errs.length, 'be pageerror', errs.join(' | '));
  } catch (e) { chk(false, 'vykdymas', e.stack); }
  await b.close(); srv.close();
  console.log(`INZINERIJA-ATNAUJINIMAS: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
});
