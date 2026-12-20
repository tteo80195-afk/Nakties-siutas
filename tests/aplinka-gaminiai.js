/* Aplinka (L): išorės gaminiai (X: data/isore/tvoros.json, lauko-dangos.json) sklypo įrankiuose + daikto skydelio dalys (N.ItemPanel).
   Paleidimas: node tests/aplinka-gaminiai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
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
  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(800);
  await pg.evaluate(() => N.Isore.load(['fences', 'outdoor'])); await pg.waitForTimeout(300);
  const setv = (sel, v) => pg.evaluate(([s, val]) => { const el = document.querySelector(s); el.value = val; el.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]);

  // 1) skydelio dalys užregistruotos
  const parts = await pg.evaluate(() => N.ItemPanel.list().map((x) => x.id).filter((x) => /^aplinka-/.test(x)));
  ok(['danga', 'tvenkinys', 'augalas', 'sienute', 'tvora', 'sviestuvas'].every((k) => parts.includes('aplinka-' + k)), 'skydelio dalys: ' + parts.join(', '));

  // 2) tvora su gaminiu: kaina = gaminio medžiaga + bazinio kodo darbas
  const f = await pg.evaluate(() => {
    const A = N.App, S = N.Core.site, p = A.p, F = S.fenceProd;
    const row = F.rows(['fence-panel']).find((r) => F.perM(r, 1.23) != null && r.price.verified);
    const g = F.rows(['gate-sliding', 'gate-swing']).find((r) => F.gate(r) != null && r.price.verified);
    const base = S.add(p, { kind: 'fence', geom: { t: 'line', pts: [[500, 500], [1500, 500]] }, cfg: { family: 'fence-panel', h: 150, step: 250, gates: [] } });
    const prod = S.add(p, { kind: 'fence', geom: { t: 'line', pts: [[500, 700], [1500, 700]] }, cfg: { family: 'fence-panel', h: 123, step: 250, gates: [{ at: 300, w: 400, kind: 'gate' }], product: row && row.id, gateProduct: g && g.id } });
    A.commit();
    const D = S.derive(p, { built: true }), ob = (id) => D.objs.find((o) => o.id === id), bc = N.FENCES['fence-panel'].price;
    const bp = N.PRICES[bc], t4 = N.PRICES['TVR-04'];
    return { row: row && { id: row.id, mat: F.perM(row, 1.23), name: row.name }, g: g && { id: g.id, v: F.gate(g) }, bp: { m: bp.m, d: bp.d }, t4: t4.m + t4.d, base: ob(base.id).lines.filter((l) => l.code === bc).map((l) => ({ q: l.qty, mult: l.mult, name: l.name })), prod: ob(prod.id).lines.filter((l) => l.code === bc || l.code === 'TVR-04').map((l) => ({ code: l.code, q: l.qty, mult: l.mult, name: l.name, basis: l.basis })), pq: ob(prod.id).q };
  });
  ok(f.row && f.g, 'tvorų gaminių duomenys įkelti (segmentas ir vartai)');
  const l1 = f.prod.find((l) => l.code !== 'TVR-04'), l4 = f.prod.find((l) => l.code === 'TVR-04');
  ok(l1 && Math.abs(l1.mult * (f.bp.m + f.bp.d) - (f.row.mat + f.bp.d)) < 0.01, `tvoros kaina = gaminio medžiaga ${f.row && f.row.mat.toFixed(2)} €/m + bazinio kodo darbas ${f.bp.d} €/m (mult ${l1 && l1.mult.toFixed(3)})`);
  ok(l1 && /gaminys/.test(l1.basis) && /prielaida/.test(l1.basis), 'pagrindime nurodytas gaminys ir įrengimo prielaida');
  ok(f.base.length === 1 && f.base[0].mult === 1, 'tvora be gaminio – bazinė kaina (mult 1)');
  ok(l4 && Math.abs(l4.mult * f.t4 - f.g.v) < 0.01 && /Vartai/.test(l4.name), `vartų gaminys ${f.g && f.g.v} € (TVR-04 mult ${l4 && l4.mult.toFixed(3)})`);

  // 3) daikto skydelis: tvora – tipas, aukštis, gaminys
  const sel = await pg.evaluate(() => { const A = N.App, o = A.p.site.objects.find((x) => x.kind === 'fence' && x.cfg.product); A.select({ kind: 'siteobj', id: o.id }); return o.id; });
  await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => !!document.querySelector('#sp-prod') && !!document.querySelector('#sp-gate') && !!document.querySelector('#sp-fam')), 'tvoros skydelyje: tipas, gaminys, vartai');
  await setv('#sp-prod', ''); await pg.waitForTimeout(400);
  ok(await pg.evaluate((id) => !N.App.p.site.objects.find((o) => o.id === id).cfg.product, sel), 'gaminį pasirinkus „standartinė“ jis pašalinamas');
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(400);
  ok(await pg.evaluate((id) => !!N.App.p.site.objects.find((o) => o.id === id).cfg.product, sel), 'atšaukus gaminys sugrįžta (vienas žingsnis)');

  // 4) lauko danga – išorės gaminys (trinkelės)
  const d = await pg.evaluate(() => {
    const A = N.App, S = N.Core.site, p = A.p;
    const r = S.add(p, { kind: 'paving', geom: { t: 'polygon', pts: [[100, 1200], [500, 1200], [500, 1500], [100, 1500]] }, cfg: {} });
    A.commit(); A.select({ kind: 'siteobj', id: r.id }); return { id: r.id, opts: 0 };
  });
  await pg.waitForTimeout(500);
  const optVal = await pg.evaluate(() => { const o = [...document.querySelectorAll('#sp-mat option')].find((x) => /^ISO-LAU-TRINK/.test(x.value)); return o && o.value; });
  ok(!!optVal, 'dangos sąraše yra išorės gaminių (' + optVal + ')');
  await setv('#sp-mat', optVal); await pg.waitForTimeout(500);
  const dd = await pg.evaluate((id) => {
    const p = N.App.p, rec = p.site.objects.find((o) => o.id === id), m = N.MAT[rec.cfg.mat], D = N.Core.site.derive(p, { built: true }), ob = D.objs.find((o) => o.id === id);
    const l = ob.lines.find((x) => x.code === m.price);
    return { mat: rec.cfg.mat, iso: m && m.iso, price: m && m.price, mult: m && m.mult, l: l && { q: l.qty, mult: l.mult } };
  }, d.id);
  ok(/^iso:lau-/.test(dd.mat) && dd.iso === optVal, 'danga = gaminys (N.MAT ' + dd.mat + ')');
  ok(dd.l && Math.abs(dd.l.mult - dd.mult) < 1e-9 && dd.l.q > 10, `sąmatos eilutė ${dd.price} × ${dd.l && dd.l.mult.toFixed(3)} už ${dd.l && dd.l.q} m²`);
  ok(await pg.evaluate(() => /šaltinis/.test(document.getElementById('pb').textContent || document.body.textContent)), 'skydelyje – gaminio šaltinio nuoroda');

  // 5) sklypo tvora: gaminys per „Aplinka“ skydelį
  await pg.evaluate(() => { N.App.select(null); N.App.p.site.fence = 'fence-panel'; N.App.commit(); });
  await pg.click('#steps [data-step="ext"]').catch(() => {}); await pg.waitForTimeout(600);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Sklypas'); b && b.click(); }); await pg.waitForTimeout(500);
  const has = await pg.evaluate(() => !!document.querySelector('#f-fprod'));
  ok(has, 'sklypo tvoros gaminio laukas');
  if (has) {
    const pv = await pg.evaluate(() => { const o = [...document.querySelectorAll('#f-fprod option')].find((x) => /^ISO-TVR/.test(x.value)); return o && o.value; });
    await setv('#f-fprod', pv); await pg.waitForTimeout(500);
    const r = await pg.evaluate(() => { const p = N.App.p, D = N.Core.site.derive(p, { built: true }), o = D.objs.find((x) => x.ref === 'fence'); const l = o && o.lines.find((x) => x.code === N.FENCES['fence-panel'].price); return { prod: p.site.fenceProduct, mult: l && l.mult, q: o && o.q.product }; });
    ok(r.prod === pv && r.q === pv && r.mult && r.mult !== 1, `sklypo tvora su gaminiu ${pv} (mult ${r.mult && r.mult.toFixed(3)}) ${JSON.stringify(r)}`);
  }

  // 6) apšvietimas: prožektorius (šviestuvo tipas) ir girlianda
  const L = await pg.evaluate(() => {
    const A = N.App, S = N.Core.site, p = A.p;
    const l = S.add(p, { kind: 'light', geom: { t: 'point', pts: [[300, 1700]] }, cfg: { cat: 'lamp-out' } });
    const g = S.add(p, { kind: 'garland', geom: { t: 'line', pts: [[200, 1800], [900, 1800], [900, 2300]] }, cfg: { type: 'led', h: 250 } });
    A.commit(); A.select({ kind: 'siteobj', id: l.id }); return { l: l.id, g: g.id };
  });
  await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => !!document.querySelector('#sp-lt') && [...document.querySelectorAll('#sp-lt option')].length >= 3), 'šviestuvo tipo sąrašas (stulpelis, saulės, prožektorius)');
  await setv('#sp-lt', 'IK-L-O-02X9FY6'); await pg.waitForTimeout(500);
  const lt = await pg.evaluate((id) => { const p = N.App.p, o = N.Core.site.derive(p, { built: true }).objs.find((x) => x.id === id); return { cat: p.site.objects.find((x) => x.id === id).cfg.cat, codes: o.lines.map((x) => x.code) }; }, L.l);
  ok(lt.cat === 'IK-L-O-02X9FY6' && lt.codes.includes('IK-L-O-02X9FY6'), 'prožektorius (įsmeigiamas) – sąmatoje savo kodu ' + lt.codes.join(','));
  const gq = await pg.evaluate((id) => { const o = N.Core.site.derive(N.App.p, { built: true }).objs.find((x) => x.id === id); return { q: o.q, lines: o.lines.map((x) => [x.code, x.qty, x.unit]) }; }, L.g);
  ok(gq.q.len === 12 && gq.q.sets === 2 && gq.lines.some((x) => x[0] === 'APL-GIR-01' && x[1] === 2), 'girlianda 12 m = 2 komplektai po 9,5 m: ' + JSON.stringify(gq.lines));
  ok(gq.lines.some((x) => x[0] === 'ELE-41' && x[1] > 0), 'LED girliandai – maitinimo kabelis');
  await pg.evaluate((id) => { N.App.select({ kind: 'siteobj', id }); }, L.g); await pg.waitForTimeout(400);
  await setv('#sp-gt', 'solar'); await pg.waitForTimeout(400);
  const gs = await pg.evaluate((id) => N.Core.site.derive(N.App.p, { built: true }).objs.find((x) => x.id === id).lines.map((x) => x.code), L.g);
  ok(gs.includes('APL-GIR-02') && !gs.includes('ELE-41'), 'saulės girlianda – be kabelio: ' + gs.join(','));
  const g3 = await pg.evaluate(() => { N.App.v3.rebuild(); let n = 0, bulbs = 0; N.App.v3.root.traverse((o) => { if (o.userData && o.userData.bulbs) { n++; bulbs += o.userData.bulbs; } }); return { n, bulbs }; });
  ok(g3.n === 1 && g3.bulbs > 10, `3D: girlianda su ${g3.bulbs} lemputėmis`);
  ok(await pg.evaluate(() => N.Site2D.svg(N.App.p, 1).includes('stroke-dasharray="3 14"')), 'plane girlianda nubraižyta');
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
