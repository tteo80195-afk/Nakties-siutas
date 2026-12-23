/* K, 2026-12-21: Išorės papildiniai įkainoti (docs/komanda/kainos.md): namo numeris FAS-NUM-01, pašto dėžutė FAS-PAS-01, langinės NAM-LAN-01, lauko žaluzės NAM-ZAL-01,
   fasado šviestuvai LAU-FSV-01, ritininiai garažo vartai NAM-GAR-03 – kiekvienas 3 lygiais (E < O < P), preliminari, su šaltiniu; išjungus sąmata grįžta. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.IsoreArch && N.Core.ArchPrice && N.DOOR_TYPES && N.DOOR_TYPES['garage-roller'], null, { timeout: 60000 });
  const R = await pg.evaluate(() => {
    const A = N.App; A.newFromTemplate('su-garazu-120'); const p = A.p; p.exterior = p.exterior || {};
    const est = () => { p._rev = (p._rev || 0) + 1; return N.estimate(p, { extras: false }); }, tot = () => est().total, base = tot(), out = { items: {} };
    const gar = p.openings.find((o) => o.kind === 'door' && /garage/.test(String(o.type)));
    const cases = { numeris: [() => { p.exterior.houseNumber = { text: '12', style: 'plate' }; }, () => { delete p.exterior.houseNumber; }, 'FAS-NUM-01'], pasto: [() => { p.exterior.mailbox = true; }, () => { delete p.exterior.mailbox; }, 'FAS-PAS-01'],
      langines: [() => { p.exterior.shutters = { style: 'louvre', mode: 'all' }; }, () => { delete p.exterior.shutters; }, 'NAM-LAN-01'], zaliuzes: [() => { p.exterior.blinds = { style: 'zip', mode: 'all' }; }, () => { delete p.exterior.blinds; }, 'NAM-ZAL-01'],
      sviestuvas: [() => { N.IsoreArch.add(p, { type: 'facelight' }); }, () => { p.exterior.arch = []; }, 'LAU-FSV-01'] };
    if (gar) cases.ritininiai = [() => { gar._t = gar.type; gar.type = 'garage-roller'; }, () => { gar.type = gar._t; }, 'NAM-GAR-03'];
    Object.keys(cases).forEach((k) => {
      const [on, off, code] = cases[k], r = out.items[k] = { code };
      ['eco', 'opt', 'prem'].forEach((lv) => { p.ui = Object.assign({}, p.ui, { quality: lv }); const S = { eco: 'E', opt: 'O', prem: 'P' }[lv], b0 = tot(); on(); const e = est(); r[lv] = Math.round(e.total - b0); r['has' + S] = e.lines.some((l) => l.id === code + '-' + S); off(); r.backs = (r.backs || 0) + Math.abs(Math.round(tot() - b0)); });
      r.back = r.backs; r.src = ['E', 'O', 'P'].every((s) => N.PRICES[code + '-' + s] && N.PRICES[code + '-' + s].src === 'est' && /\d{4}-\d{2}-\d{2}/.test(N.PRICES[code + '-' + s].date || ''));
    });
    return out;
  });
  console.log('Išorės papildiniai');
  Object.keys(R.items).forEach((k) => { const r = R.items[k]; chk((k === 'ritininiai' || r.eco > 0) && r.eco < r.opt && r.opt < r.prem && r.back === 0, `${k}: ${r.code} E < O < P (${r.eco} < ${r.opt} < ${r.prem} €), išjungus grįžta`, r); chk(r.hasE && r.hasO && r.hasP && r.src, `${k}: sąmatoje ${r.code}-E / -O / -P, šaltinis ir data`, r); });
  chk(R.items.ritininiai, 'ritininiai garažo vartai rasti šablone su garažu');
  chk(errs.length === 0, 'be JS klaidų', errs);
  console.log(`KAINOS ISORE: ${bad ? 'KRENTA' : 'OK'} ${ok}/${ok + bad}`);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
