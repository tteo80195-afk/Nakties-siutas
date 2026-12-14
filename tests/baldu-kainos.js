/* T29 (testuotojo radinys): baldų kainos programoje nesutapo su kainų lentele (rev 41: darbo stalas su kėde 340 vs 250,
   spinta 450/m vs 260, kilimas 140 vs 130). Baldų eilutės (BAL-…) dabar sinchronizuojamos iš lentelės: node tools/prices-gen.js <eksportas> --only=BAL.
   Patikra: kiekvienas katalogo daiktas, turintis lentelės ID, naudoja lentelės kainą (× savo daugiklį), katalogo kortelė rodo tą pačią kainą.
   Paleidimas: node tests/baldu-kainos.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
// lentelės rev 42 (testuotojas tikrino rev 41) – baldų eilutės, kurias minėjo radinys
const EXPECT = { 'BAL-05': [250, 0], 'BAL-03': [260, 50], 'BAL-27': [130, 0] };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.waitForTimeout(1500);
  const r = await pg.evaluate((EXPECT) => {
    const S = new Map(window.SHEET_PRICES.map((x) => [x.id, x]));
    const items = Object.values(N.ITEMS).filter((it) => it.price && S.has(it.price));
    const bad = [];
    items.forEach((it) => {
      const s = S.get(it.price), P = N.PRICES[it.price];
      if (!P || P.src !== 'sheet' || P.m !== s.m || P.d !== s.d) bad.push(`${it.id} (${it.price}): programoje ${P ? P.m + '+' + P.d : '–'}, lentelėje ${s.m}+${s.d}`);
      const want = (s.m + s.d) * (it.mult != null ? it.mult : 1), got = N.unitPrice(it.price, it.mult).t;
      if (Math.abs(want - got) > 0.01) bad.push(`${it.id}: kaina ${got} ≠ lentelė × daugiklis ${want}`);
    });
    const bal = items.filter((it) => /^BAL-/.test(it.price));
    const exp = Object.entries(EXPECT).map(([id, [m, d]]) => [id, N.PRICES[id] ? N.PRICES[id].m : null, N.PRICES[id] ? N.PRICES[id].d : null, m, d]);
    return { n: items.length, bal: bal.length, bad, exp, rev: (document.querySelector('script[src*="prices-sheet"]') ? '' : '') };
  }, EXPECT);
  ok(r.bad.length === 0, `${r.n} katalogo daiktų su lentelės ID (iš jų ${r.bal} baldų) naudoja lentelės kainą${r.bad.length ? ': ' + r.bad.slice(0, 6).join('; ') : ''}`);
  r.exp.forEach(([id, m, d, em, ed]) => ok(m === em && d === ed, `${id}: ${m} + ${d} € (lentelė rev 42: ${em} + ${ed} €)`));
  // katalogo kortelė: „Baldai“ → „Kabinetas“ – darbo stalas su kėde rodo 250 T
  await pg.click('#start [data-act="newblank"]').catch(() => {});
  await pg.waitForTimeout(500);
  await pg.click('#dock [data-tool="furniture"]'); await pg.waitForTimeout(300);
  const card = async (grp, cat) => { if (!(await pg.isVisible(`#pb [data-cat="${cat}"]`))) await pg.click(`#pb [data-cg="${grp}"]`); await pg.waitForTimeout(200); return pg.$eval(`#pb [data-cat="${cat}"] em`, (e) => e.textContent.trim()).catch(() => ''); };
  const desk = await card('Kabinetas', 'desk'), ward = await card('Miegamasis', 'wardrobe'), rug = await card('Svetainė', 'rug');
  const num = (t) => +t.replace(/[^\d,]/g, '').replace(',', '.');
  // kortelė rodo pigiausio dydžio kainą („nuo …“), numatytasis dydis – lentelės kaina
  const want = await pg.evaluate(() => ['desk', 'wardrobe', 'rug'].map((id) => { const it = N.ITEMS[id], base = N.unitPrice(it.price, it.mult).t; const mn = it.sizes ? Math.min(...it.sizes.map((s) => (s.mult != null ? s.mult : 1))) : 1; return { id, base, card: Math.round(base * mn), from: !!it.sizes }; }));
  const got = [desk, ward, rug].map(num);
  ok(want.every((w, i) => Math.abs(got[i] - w.card) <= 1) && want[0].base === 250 && want[1].base === 310 && want[2].base === 130, `katalogo kortelės: darbo stalas „${desk}“, spinta „${ward}“, kilimas „${rug}“ = lentelės kaina × pigiausio dydžio daugiklis; numatytasis dydis – ${want.map((w) => w.base).join(' / ')} T (lentelė: 250, 310/m, 130)`);
  ok(!errs.length, 'konsolėje klaidų nėra' + (errs.length ? ': ' + errs[0] : ''));
  console.log(fails.length ? `BALDŲ KAINOS: ${fails.length} KLAIDOS` : 'BALDŲ KAINOS: OK');
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
});
