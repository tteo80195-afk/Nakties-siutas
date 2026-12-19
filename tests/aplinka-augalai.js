/* Aplinka (L): papildomas augalų katalogas (app/js/plants-extra.js iš data/aplinka/augalai-papildomi.json) – kiekviena rūšis su šaltiniu,
   kaina ir augimu; sąmata, filtrai, katalogas. Jei index.html dar neturi plants-extra.js žymos (P), testas ją įdeda pats.
   Paleidimas: node tests/aplinka-augalai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } if (p.endsWith('index.html')) { let h = d.toString(); if (!/plants-extra\.js/.test(h)) h = h.replace('<script src="js/plants-growth.js"></script>', '<script src="js/plants-growth.js"></script><script src="js/plants-extra.js"></script>'); d = Buffer.from(h); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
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
  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(600);
  const R = await pg.evaluate(() => {
    const all = window.SHEET_PLANTS, ex = all.filter((r) => /^AUG-N/.test(r.id));
    const bad = (f) => ex.filter((r) => !f(r)).map((r) => r.id + ' ' + r.name);
    const mono = (r) => ['h', 'w'].every((k) => [0, 5, 10, 20].every((t, i, a) => i === 0 || r[k + t] >= r[k + a[i - 1]] - 1e-9));
    return {
      total: all.length, ex: ex.length, withPrice: ex.filter((r) => r.price != null).length,
      ids: new Set(all.map((r) => r.id)).size, latin: new Set(all.map((r) => r.latin.toLowerCase())).size,
      noLatin: bad((r) => r.latin && r.name), noGrowthSrc: bad((r) => r.growthSrc && String(r.growthSrc).length > 8), noPriceSrc: ex.filter((r) => r.price != null && !/https?:\/\//.test(r.priceSrc)).map((r) => r.id),
      nonMono: bad(mono), noMature: bad((r) => /\d/.test(r.mature)), groups: [...new Set(ex.map((r) => r.group))],
      prices: ex.filter((r) => r.price != null).every((r) => N.PRICES[r.id] && N.PRICES[r.id].m === r.price), items: ex.every((r) => N.ITEMS[r.id] && N.ITEMS[r.id].species === r.id),
    };
  });
  ok(R.ex >= 90, `papildomų rūšių ${R.ex} (viso ${R.total}) – tikslas ≥ 90, kartu su K lapu > 100`);
  ok(R.total >= 100 && R.ids === R.total && R.latin === R.total, 'id ir lotyniški pavadinimai unikalūs (viso ' + R.total + ')');
  ok(!R.noLatin.length && !R.noMature.length, 'kiekviena rūšis su lietuvišku ir lotynišku pavadinimu bei suaugusio dydžiu');
  ok(!R.noGrowthSrc.length && !R.noPriceSrc.length, 'kiekviena rūšis su augimo šaltiniu, kaina – su nuoroda' + (R.noPriceSrc.length ? ': ' + R.noPriceSrc.slice(0, 3) : ''));
  ok(!R.nonMono.length, 'dydžiai po 0 / 5 / 10 / 20 m. nemažėja' + (R.nonMono.length ? ': ' + R.nonMono.slice(0, 3) : ''));
  ok(R.withPrice >= 0.8 * R.ex, `su kaina ${R.withPrice} iš ${R.ex}`);
  ok(R.prices && R.items, 'kainos (N.PRICES) ir katalogo daiktai (N.ITEMS) sukurti kiekvienai rūšiai');

  // sąmata: augalas ir gyvatvorė iš naujos rūšies; filtras; skydelio sąrašas
  const E = await pg.evaluate(() => {
    const A = N.App, S = N.Core.site, p = A.p, ex = window.SHEET_PLANTS.filter((r) => /^AUG-N/.test(r.id) && r.price != null);
    const tree = ex.find((r) => /medis/i.test(r.group) && !/Spygl/.test(r.group)), hedge = ex.find((r) => /gyvatvor/i.test(r.group + ' ' + r.spacing));
    const a = S.add(p, { kind: 'plant', geom: { t: 'point', pts: [[900, 1600]] }, cfg: { species: tree.id, cat: tree.id } });
    const h = hedge && S.add(p, { kind: 'hedge', geom: { t: 'line', pts: [[300, 1900], [900, 1900]] }, cfg: { species: hedge.id } });
    A.commit();
    const D = S.derive(p, { built: true }), ob = (id) => D.objs.find((o) => o.id === id);
    const la = ob(a.id).lines.find((l) => l.code === tree.id), lh = h && ob(h.id).lines.find((l) => l.code === hedge.id);
    const f = S.plantFilter({ hMin: 5, light: 'sun' }).filter((r) => /^AUG-N/.test(r.id)).length;
    return { tree: tree.id, price: tree.price, la: la && { q: la.qty }, pr: N.PRICES[tree.id], hedge: hedge && hedge.id, lh: lh && lh.qty, f, q: ob(a.id).q };
  });
  ok(E.la && E.la.q === 1 && E.pr.m === E.price, `augalas ${E.tree}: sąmatoje 1 vnt., sodinuko kaina ${E.price} €`);
  ok(!E.hedge || (E.lh && E.lh > 1), `gyvatvorė ${E.hedge}: ${E.lh} augalų`);
  ok(E.f > 0, `filtras (≥ 5 m, saulė) randa naujų rūšių: ${E.f}`);
  ok(E.q.matureH > 0 && E.q.species, 'augimo duomenys naudojami (suaugusio aukštis ' + E.q.matureH + ' cm)');
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
