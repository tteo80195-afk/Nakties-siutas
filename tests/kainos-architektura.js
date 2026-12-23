/* K: architektūros bruožai įkainoti ARCH-* kodais (core/pricebook.js N.Core.ArchPrice): 8 Išorės tipai (balkonas, prancūziškas balkonas, erkeris,
   prieangis, pergolė, stoginė, žiemos sodas, kampinis langas), stoglangis (ARCH-11), kukulė (ARCH-02); kiekvienas – kaina pasikeičia, lygiai E < O < P,
   šaltinis / „preliminari“, 20 bruožų lentelė su kodu. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.IsoreArch && N.Core.ArchPrice, null, { timeout: 60000 });
  const R = await pg.evaluate(() => {
    const A = N.App; A.newFromTemplate('seimos-100'); const p = A.p;
    const tot = () => { p._rev = (p._rev || 0) + 1; return N.estimate(p, { extras: false }).total; };
    const base = tot(), out = { types: {}, rw: {}, feat: Object.keys(N.Core.ArchPrice.FEATURES).length };
    const bb = N.houseBBox(p), cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
    ['eco', 'opt', 'prem'].forEach((lv) => {
      p.ui = Object.assign({}, p.ui, { quality: lv }); const S = { eco: 'E', opt: 'O', prem: 'P' }[lv], b0 = tot();
      Object.keys(N.IsoreArch.types).forEach((t) => {
        const r = N.IsoreArch.add(p, { type: t }); if (!r.ok) { (out.types[t] = out.types[t] || {}).why = r.why; return; }
        const ls = N.IsoreArch.lines(p), v = tot() - b0, o = (out.types[t] = out.types[t] || {});
        o[lv] = Math.round(v); o.codes = ls.map((l) => l.code); o.arch = t === 'facelight' ? ls.some((l) => l.code === 'LAU-FSV-01-' + S) : t === 'evcharger' ? ls.some((l) => l.code === 'NAM-EVC-01-' + S) : t === 'outlet' ? true : ls.some((l) => new RegExp('^ARCH-\\d+-' + S + '$').test(l.code));
        o.src = ls.filter((l) => /^(ARCH|LAU)/.test(l.code)).every((l) => N.Core.PriceBook.get(l.code).src === 'est');
        N.IsoreArch.remove(p, r.rec.id);
      });
      [['sky-78x118', 'ARCH-11'], ['dormer-gable', 'ARCH-02']].forEach(([k, c], i) => {
        p.roof.windows = [{ id: 'w' + i, preset: k, x: cx, y: cy }]; const o = (out.rw[k] = out.rw[k] || { code: c });
        o[lv] = Math.round(tot() - b0); o.price = N.ROOF_WIN[k].price; p.roof.windows = [];
      });
    });
    p.ui = Object.assign({}, p.ui, { quality: 'opt' }); out.back = Math.round(tot() - base);
    out.spiral = [N.stairPrice({ cat: 'stairs-spiral' }).id, N.stairPrice({ cat: 'stairs-straight' }).id, Math.round(N.unitPrice('LAI-06', 1).t)];
    const rg = N.Core.ArchPrice.range('ARCH-03', 3.6, 1); out.range = rg && [rg.lo < rg.mid, rg.mid < rg.hi, rg.prelim];
    return out;
  });
  const T = R.types;
  console.log('Architektūros bruožų kainos');
  Object.keys(T).forEach((t) => { const o = T[t]; chk(!o.why && o.eco > 0 && (t === 'outlet' ? o.eco <= o.opt : o.eco < o.opt) && o.opt <= o.prem && (t === 'outlet' || o.opt < o.prem), `${t}: įjungus kaina kinta, E < O < P (${o.eco} < ${o.opt} < ${o.prem} €)`, o); chk(o.arch && o.src, `${t}: ARCH-* kodas pagal lygį, šaltinis „est“ (preliminari)`, o.codes); });
  Object.keys(R.rw).forEach((k) => { const o = R.rw[k]; chk(o.eco > 0 && o.eco < o.opt && o.opt < o.prem, `${k}: ${o.code} pagal lygį (${o.eco} < ${o.opt} < ${o.prem} €)`, o); chk(o.price === o.code + '-P', `${k}: ROOF_WIN.price sekia lygį`, o.price); });
  chk(Object.keys(T).length >= 8 && R.feat === 20, `${Object.keys(T).length} Išorės tipų ir 20 bruožų lentelėje (${R.feat})`);
  chk(R.spiral[0] === 'LAI-06' && R.spiral[1] !== 'LAI-06' && R.spiral[2] > 1500 && R.spiral[2] < 3500, 'sraigtiniai laiptai – LAI-06 (realūs komplektai 1 119–1 779 €), kiti laiptai nepakitę', R.spiral);
  chk(R.back === 0, 'pašalinus viską sąmata grįžta', R.back);
  chk(R.range && R.range[0] && R.range[1] && R.range[2], 'ArchPrice.range: intervalas lo < mid < hi, preliminari', R.range);
  chk(errs.length === 0, 'be JS klaidų', errs);
  console.log(`KAINOS-ARCHITEKTURA: ${bad ? 'KRENTA' : 'OK'} ${ok}/${ok + bad}`);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
