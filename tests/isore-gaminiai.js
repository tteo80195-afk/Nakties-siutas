// X / Išorė: gaminių registravimas ir kaina (app/js/isore-gaminiai.js). Naudojimas: node tests/isore-gaminiai.js
//  1. Kiekvienas gaminys su kaina → N.MAT įrašas, kurio bazinis kodas yra kainyne, o kodas × daugiklis = price(rowId).total (±0,01).
//  2. Sąmata: fasado gaminys pagrindinėje zonoje – sąmatos eilutės vieneto kaina = gaminio kaina (tinkui – sistema be dubliuoto šiltinimo).
//  3. Stogo danga: leidžiama nuolydyje → pritaikoma; per lėkštame – ok:false + priežastis + pasiūlymas; plokščiam stogui plokščia danga.
//  4. Zonos: setZone (main / accent / plinth / wall:<raktas>) keičia p ir _rev; nežinoma zona atmetama.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && N.Core && N.Core.facade, null, { timeout: 90000 });
  for (const f of ['js/isore-data.js', 'js/isore-stogai.js', 'js/isore-gaminiai.js']) await pg.addScriptTag({ url: '/' + f });
  console.log('0. Tingus duomenų krovimas');
  const L0 = await pg.evaluate(async () => {
    const before = N.Isore.loaded(), pre = Object.keys(N.ISORE_DATA);
    const t0 = performance.now(); await N.Isore.load(); return { before, pre, ms: Math.round(performance.now() - t0), after: N.Isore.loaded(), keys: Object.keys(N.ISORE_DATA).sort() };
  });
  chk(!L0.before && L0.pre.join() === 'stogaiFormos', 'prieš krovimą tik formos (' + L0.pre + ')');
  chk(L0.after && L0.keys.length >= 7, 'po load() visi raktai (' + L0.keys.length + ') (' + L0.ms + ' ms)');

  console.log('1. Registravimas ir kaina');
  const A = await pg.evaluate(() => {
    const P = N.Isore.products, PB = N.Core.PriceBook, out = { n: 0, priced: 0, errs: [], kinds: {} };
    P.all().forEach(({ set, row }) => {
      out.n++;
      const pr = P.price(row.id);
      if (!pr) return;
      out.priced++; out.kinds[set] = (out.kinds[set] || 0) + 1;
      const id = P.ensure(row.id), m = N.MAT[id];
      if (!m) { out.errs.push(row.id + ': nėra N.MAT'); return; }
      if (!PB.get(m.price)) out.errs.push(row.id + ': kodo nėra kainyne ' + m.price);
      const u = PB.unit(m.price, m.mult).t / PB.market.price; // 2026-12-20: sąmatos kaina = gaminio kaina × rinka +10 %
      if (!isFinite(m.mult) || m.mult <= 0) out.errs.push(row.id + ': daugiklis ' + m.mult);
      else if (Math.abs(u - pr.total) > 0.011 && !(set === 'facade' && row.kind === 'plaster')) out.errs.push(row.id + ': ' + u.toFixed(2) + ' ≠ ' + pr.total);
      if (set === 'facade' && row.kind === 'plaster' && Math.abs(u - pr.total) > 0.011) out.errs.push(row.id + ' (tinkas): ' + u.toFixed(2) + ' ≠ ' + pr.total);
      if (!m.dyn || m.iso !== row.id) out.errs.push(row.id + ': dyn / iso');
    });
    return out;
  });
  console.log('    gaminių:', A.n, '· su kaina:', A.priced, JSON.stringify(A.kinds));
  chk(A.priced >= 100, `su kaina ${A.priced} gaminių (≥ 100)`);
  chk(A.errs.length === 0, 'visi registruoti gaminiai: kodas kainyne, kaina sutampa' + (A.errs.length ? ' – ' + A.errs.slice(0, 5).join(' | ') : ''));

  console.log('2. Sąmata');
  const B = await pg.evaluate(() => {
    const P = N.Isore.products, out = {};
    const pick = (kind) => P.rows('facade').find((r) => r.kind === kind && P.price(r.id));
    const mk = () => N.normalize(N.TEMPLATES.find((x) => x.id === 'seimos-100').build());
    ['wood', 'clinker', 'plaster', 'fibre-cement'].forEach((kind) => {
      const r = pick(kind); if (!r) { out[kind] = null; return; }
      const p = mk(), base = N.estimate(p).total;
      const res = N.Isore.facade.setZone(p, 'main', r.id), id = res.mat, pr = P.price(r.id);
      const est = N.estimate(p), line = est.lines.find((l) => l.id === pr.code && l.qty > 0);
      out[kind] = { id: r.id, ok: res.ok, code: pr.code, unit: line ? line.t / line.qty : null, want: pr.total * N.Core.PriceBook.market.price, d: est.total - base, qty: line ? line.qty : 0 };
    });
    return out;
  });
  Object.keys(B).forEach((k) => {
    const x = B[k];
    chk(x && x.ok && x.unit != null && Math.abs(x.unit - x.want) < 0.02, `fasadas ${k}: sąmatos vieneto kaina ${x && x.unit != null ? x.unit.toFixed(2) : '–'} = gaminio ${x ? x.want : '–'} € (${x ? x.code : ''}, ${x ? Math.round(x.qty) : 0} m²)`);
  });

  console.log('3. Stogo danga');
  const C = await pg.evaluate(() => {
    const P = N.Isore.products, mk = () => N.normalize(N.TEMPLATES.find((x) => x.id === 'seimos-100').build());
    const conc = P.rows('roof').find((r) => r.kind === 'concrete' && P.price(r.id)), prof = P.rows('roof').find((r) => r.kind === 'metal-tile' && P.price(r.id));
    const p = mk(); p.roof.type = 'gable'; p.roof.pitch = 35;
    const okHigh = N.Isore.roofs.setCover(p, conc.id);
    const q = mk(); q.roof.type = 'gable'; q.roof.pitch = 10;
    const bad = N.Isore.roofs.setCover(q, conc.id);
    const forced = N.Isore.roofs.setCover(mk(), conc.id, { force: true });
    const fl = mk(); fl.roof.type = 'flat'; fl.roof.pitch = 2;
    const flat = N.Isore.roofs.setCover(fl, prof.id);
    const mem = P.rows('roof').find((r) => r.kind === 'membrane' && P.price(r.id));
    const flatOk = mem ? N.Isore.roofs.setCover(fl, mem.id) : { ok: null };
    return { okHigh: okHigh.ok, cover: p.roof.cover, bad: bad.ok, why: bad.reason, suggest: bad.suggest, forced: forced.ok, flat: flat.ok, flatOk: flatOk.ok, unchanged: q.roof.cover };
  });
  chk(C.okHigh && /^iso:/.test(C.cover), 'betoninė čerpė 35° – pritaikyta (' + C.cover + ')');
  chk(!C.bad && C.why && C.suggest, `betoninė čerpė 10° – atmesta: „${C.why}“, pasiūlymas ${C.suggest}`);
  chk(C.unchanged !== C.cover && !/^iso:/.test(C.unchanged), 'atmesta danga projekto nepakeitė');
  chk(C.forced, 'force leidžia (įspėjimas atsakingas už vartotoją)');
  chk(!C.flat, 'plieninė čerpė plokščiam stogui atmesta');
  chk(C.flatOk !== false, 'membrana plokščiam stogui: ' + C.flatOk);

  console.log('4. Zonos');
  const E = await pg.evaluate(() => {
    const P = N.Isore.products, p = N.normalize(N.TEMPLATES.find((x) => x.id === 'seimos-100').build());
    const wood = P.rows('facade').find((r) => r.kind === 'wood' && P.price(r.id)), st = P.rows('facade').find((r) => r.kind === 'stone' && P.price(r.id));
    const rev0 = p._rev || 0;
    const a = N.Isore.facade.setZone(p, 'accent', wood.id, { accentOn: 'entrance' });
    const c = N.Isore.facade.setZone(p, 'plinth', st ? st.id : wood.id, { plinthH: 80 });
    const key = Object.keys(p.wallProps || {})[0] || 'k1';
    const w = N.Isore.facade.setZone(p, 'wall:' + key, wood.id);
    const bad = N.Isore.facade.setZone(p, 'stogas', wood.id), bad2 = N.Isore.facade.setZone(p, 'main', 'nera-tokio');
    const est = N.estimate(p);
    return { a: a.ok, c: c.ok, w: w.ok, acc: p.exterior.accent, on: p.exterior.accentOn, pl: p.exterior.plinthMat, plh: p.exterior.plinthH, wall: (p.wallProps[key] || {}).fac, revUp: p._rev > rev0, bad: bad.ok, bad2: bad2.ok, total: est.total > 0, list: N.Isore.facade.zoneList(p).length };
  });
  chk(E.a && /^iso:/.test(E.acc) && E.on === 'entrance', 'akcento zona su įėjimo siena');
  chk(E.c && E.plh === 80 && E.pl, 'cokolio zona (' + E.pl + ', ' + E.plh + ' cm)');
  chk(E.w && /^iso:/.test(E.wall), 'vienos sienos akcentas (wallProps.fac)');
  chk(!E.bad && !E.bad2, 'nežinoma zona ir medžiaga atmetamos');
  chk(E.revUp && E.total && E.list === 4, 'p._rev padidėjo, sąmata skaičiuojasi, zoneList 4 zonos');
  console.log('5. Kainos pokytis iš anksto');
  const F = await pg.evaluate(() => {
    const P = N.Isore.products, mk = () => N.normalize(N.TEMPLATES.find((x) => x.id === 'seimos-100').build());
    const clink = P.rows('facade').find((r) => r.kind === 'clinker' && P.price(r.id)), conc = P.rows('roof').find((r) => r.kind === 'concrete' && P.price(r.id));
    const out = {};
    const p1 = mk(), d1 = N.Isore.delta.zone(p1, 'main', clink.id), b1 = N.estimate(p1).total; N.Isore.facade.setZone(p1, 'main', clink.id);
    out.zone = [d1.delta, N.estimate(p1).total - b1];
    const p2 = mk(), d2 = N.Isore.delta.cover(p2, conc.id), b2 = N.estimate(p2).total; N.Isore.roofs.setCover(p2, conc.id);
    out.cover = [d2.delta, N.estimate(p2).total - b2];
    const p3 = mk(), d3 = N.Isore.delta.form(p3, 'ISO-STOGAS-KETURSLAITIS'), b3 = N.estimate(p3).total; N.Isore.roofs.applyForm(p3, 'ISO-STOGAS-KETURSLAITIS');
    out.form = [d3.delta, N.estimate(p3).total - b3];
    out.bad = N.Isore.delta.cover(mk(), 'nera-tokios');
    return out;
  });
  ['zone', 'cover', 'form'].forEach((k) => chk(F[k][0] != null && Math.abs(F[k][0] - F[k][1]) < 0.02, `delta.${k}: rodomas ${F[k][0]} € = tikras ${F[k][1] != null ? F[k][1].toFixed(2) : ''} €`));
  chk(F.bad.ok === false, 'delta nežinomai medžiagai atmestas');
  console.log('6. Projekto atkūrimas (restore)');
  const R = await pg.evaluate(async () => {
    const P = N.Isore.products, p = N.normalize(N.TEMPLATES.find((x) => x.id === 'seimos-100').build());
    const clink = P.rows('facade').find((r) => r.kind === 'clinker' && P.price(r.id)), conc = P.rows('roof').find((r) => r.kind === 'concrete' && P.price(r.id));
    N.Isore.facade.setZone(p, 'main', clink.id); N.Isore.roofs.setCover(p, conc.id, { force: true });
    const ids = [p.exterior.facade, p.roof.cover], saved = JSON.parse(JSON.stringify(p));
    ids.forEach((i) => delete N.MAT[i]);                      // „nauja sesija“: N.MAT be iso įrašų
    const n = await N.Isore.products.restore(saved);
    return { ids, n, back: ids.map((i) => !!N.MAT[i]), again: await N.Isore.products.restore(saved) };
  });
  chk(R.n === 2 && R.back.every(Boolean) && R.again === 0, 'restore atkuria ' + R.n + ' iso medžiagas, pakartotinis kvietimas – 0');
  console.log('7. Turėklai');
  const RL = await pg.evaluate(async () => {
    await N.Isore.load('railings');
    const p = N.normalize(N.TEMPLATES.find((x) => x.id === 'kubas-160').build());
    const r1 = N.Isore.railings.setStyle(p, 'wood', '#8b6a45'), s1 = p.exterior.railing, r2 = N.Isore.railings.setStyle(p, 'glass'), bad = N.Isore.railings.setStyle(p, 'nera');
    return { n: N.Isore.railings.rows().length, med: N.Isore.railings.styles().map((s) => N.Isore.railings.medianPerM(s)), r1: r1.ok, s1, glassClean: p.exterior.railing === undefined && p.exterior.railColor === undefined, bad: bad.ok };
  });
  chk(RL.n >= 40 && RL.med.every((v) => v > 20 && v < 1000), `turėklų duomenys: ${RL.n} eil., medianos €/m ${RL.med.map((v) => Math.round(v)).join('/')}`);
  chk(RL.r1 && RL.s1 === 'wood' && RL.glassClean && !RL.bad, 'turėklo stilius nustatomas / grąžinamas į stiklą / nežinomas atmetamas');
  chk(errs.length === 0, 'puslapio klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(bad ? `\nISORE-GAMINIAI: ${bad} KLAIDŲ (${ok} ✓)` : `\nISORE-GAMINIAI: OK (${ok} ✓)`);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(1); });
