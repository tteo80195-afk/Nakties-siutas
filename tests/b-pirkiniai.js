/* GRK-26 / GRK-27 (agentas S4): augalų filtrai įrankyje „Sodo objektai“ ir aplinkos pirkinių sąrašas su CSV / Excel / PDF.
   Tikrinama: filtrai (lapija, dirvožemis, šviesa, kaina) keičia rūšių sąrašą tikrais pasirinkimais; pirkinių sąrašas sugrupuotas, suma = sąmatos
   etapas „Aplinka“, pirkimo vienetai (padėklai, stulpai), „Trūksta kainos“ matomas; trys failai atsisiunčiami ir atsidaro (CSV tekstas, XLSX ZIP, PDF).
   Paleidimas: node tests/b-pirkiniai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } const ext = path.extname(p); s.writeHead(200, { 'Content-Type': ext === '.js' ? 'text/javascript' : ext === '.css' ? 'text/css' : ext === '.ttf' ? 'font/ttf' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1, acceptDownloads: true });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('vila-220')); await pg.waitForTimeout(1000);
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(600);

  // 1. Filtrai įrankyje
  await pg.click('#dock [data-tool="siteobj"]'); await pg.waitForTimeout(300);
  await pg.click('#pb [data-sitedraw="plants"]'); await pg.waitForTimeout(300);
  const opts = () => pg.evaluate(() => ({ ids: [...document.querySelectorAll('#f-sitesp option')].map((o) => o.value), txt: (document.querySelector('#pb .site-pf-n') || {}).textContent || '' }));
  const all = await opts();
  await pg.selectOption('#f-pf-leaf', 'evergreen'); await pg.waitForTimeout(300);
  const ev = await opts();
  const evOk = await pg.evaluate((ids) => ids.every((id) => /Spygliuotis|Visžalis/.test(window.SHEET_PLANTS.find((r) => r.id === id).group)), ev.ids);
  await pg.selectOption('#f-pf-leaf', ''); await pg.selectOption('#f-pf-soil', 'acid'); await pg.waitForTimeout(300);
  const ac = await opts();
  await pg.selectOption('#f-pf-soil', ''); await pg.selectOption('#f-pf-light', 'shade'); await pg.selectOption('#f-pf-price', '10'); await pg.waitForTimeout(300);
  const sh = await opts();
  const shOk = await pg.evaluate((ids) => ids.every((id) => { const r = window.SHEET_PLANTS.find((x) => x.id === id), P = N.PRICES[id]; return /pavėsis/.test(String(r.light).replace(/pusiau pavėsis/g, '')) && P.m + P.d <= 10; }), sh.ids);
  // rūšių skaičius – iš katalogo (K lapas 31 rūšis + L plants-extra.js papildymai)
  const exp = await pg.evaluate(() => { const c = window.SHEET_PLANTS.filter((x) => N.ITEMS[x.id] && N.ITEMS[x.id].outdoor && N.ITEMS[x.id].grp === 'Aplinka'); return { all: c.length, base: c.filter((x) => !/^AUG-N/.test(x.id)).length, ev: c.filter((x) => /Spygliuotis|Visžalis/.test(x.group)).length }; });
  ok(exp.base === 31 && all.ids.length === exp.all && ev.ids.length === exp.ev && ev.ids.filter((id) => !/^AUG-N/.test(id)).length === 11 && evOk && ac.ids.join() === 'AUG-V01' && sh.ids.length >= 1 && shOk && new RegExp('Tinka \\d+ iš ' + exp.all).test(sh.txt), `filtrai: visi ${all.ids.length}, visžaliai ${ev.ids.length}, rūgštus dirvožemis ${ac.ids.join()}, pavėsis + iki 10 € – ${sh.ids.join(', ')} („${sh.txt.trim()}“)`);
  await pg.click('#dock [data-tool="select"]'); await pg.waitForTimeout(300);

  // 2. Pirkinių sąrašas
  await pg.evaluate(() => { const t0 = document.querySelector('#pb [data-extab="site"]'); if (t0) t0.click(); }); await pg.waitForTimeout(400);
  for (let k = 0; k < 6; k++) { const okc = await pg.evaluate(() => { const b = document.querySelector('#pb [data-siteshop]'); if (!b) return false; b.click(); return true; }); if (okc) break; await pg.waitForTimeout(500); }
  await pg.waitForTimeout(600);
  const L = await pg.evaluate(() => {
    const p = N.App.p, S = N.Core.site, L = S.shopping(p), land = N.estimate(p).lines.filter((l) => l.stage === 'landscape').reduce((t, l) => t + l.t, 0);
    const posts = S.derive(p).objs.filter((o) => o.kind === 'fence').reduce((t, o) => t + o.q.posts, 0);
    const pv = L.rows.find((r) => r.code === 'DNG-01'), dng = N.estimate(p).lines.filter((l) => l.id === 'DNG-01').reduce((t, l) => t + l.qty, 0);
    return { total: L.total, land, groups: L.groups.map((g) => g.cat), posts, postRow: (L.rows.find((r) => r.code === 'TVR-STULP') || {}).buy, pal: pv && pv.buy, dng, missing: L.missing.map((r) => r.code), ui: { tables: document.querySelectorAll('#pb .site-shop-t').length, miss: [...document.querySelectorAll('#pb .site-shop .site-miss')].length } };
  });
  ok(Math.abs(L.total - L.land) < 0.01 && L.groups.length >= 6, `pirkinių sąrašas: ${L.groups.length} grupės (${L.groups.join(', ')}); suma ${L.total.toFixed(2)} € = sąmatos „Aplinka“ ${L.land.toFixed(2)} €`);
  ok(L.postRow === L.posts && L.pal === Math.ceil((L.dng * 1.05) / 10), `pirkimo vienetai: tvoros stulpai ${L.postRow} (= stulpų skaičiavimas), trinkelės ${L.pal} padėklai po 10 m² (${L.dng} m² + 5 %)`);
  ok(L.missing.length >= 1 && L.ui.miss >= L.missing.length && L.ui.tables === L.groups.length, `„Trūksta kainos“ matomas: ${L.missing.join(', ')} (skydelyje žymų ${L.ui.miss})`);
  await pg.screenshot({ path: path.join(OUT, 'b-pirkiniai.png') });

  // 3. Eksportas: CSV, Excel, PDF – atsisiuntimai (be naršyklės langų headless Chromium blob failo vardą rodo kaip „download“ – tikrinamas turinys)
  const dl = async (kind) => {
    const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 30000 }), pg.click(`#pb [data-siteexp="${kind}"]`)]);
    const f = await d.path();
    return { name: d.suggestedFilename(), buf: fs.readFileSync(f) };
  };
  const csv = await dl('csv'), xlsx = await dl('xlsx'), pdf = await dl('pdf');
  const csvT = csv.buf.toString('utf8');
  ok(/Grupė;Kodas;Prekė/.test(csvT) && /Trūksta kainos/.test(csvT) && /TVR-STULP/.test(csvT) && csvT.split('\r\n').length > 20, `CSV „${csv.name}“: ${csvT.split('\r\n').length} eilučių, su „Trūksta kainos“`);
  ok(xlsx.buf.slice(0, 2).toString() === 'PK' && xlsx.buf.includes(Buffer.from('xl/worksheets/sheet1.xml')) && xlsx.buf.includes(Buffer.from('Pirkiniai')), `Excel „${xlsx.name}“: ZIP (${xlsx.buf.length} B), lapas „Pirkiniai“`);
  ok(pdf.buf.slice(0, 5).toString() === '%PDF-' && pdf.buf.length > 3000, `PDF „${pdf.name}“: ${pdf.buf.length} B`);
  ok(!errs.length, 'konsolėje klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails.length ? `PIRKINIAI IR FILTRAI: ${fails.length} KLAIDOS` : 'PIRKINIAI IR FILTRAI: OK (filtrai, sąrašas = sąmata, pirkimo vienetai, „Trūksta kainos“, CSV / Excel / PDF)');
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
});
