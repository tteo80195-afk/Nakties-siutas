/* V2-E8 aplinkos modulis (core/site.js, agentas S4): aplinka – modelis su kiekiais, kaina ir brėžiniu, ne dekoracija.
   Patikra:
   1) 30 m tvora su 2,5 m stulpų žingsniu ir 4 m vartais per vidurį = 14 stulpų, 26 m tvoros, vartai su pamatu ir automatika (lapas „Aplinka“);
   2) 20 m² tako (5 × 4 m) pagrindas pagal formulę: skalda 20 cm = 4,0 m³, smėlis 5 cm = 1,0 m³, iškasa 31 cm = 6,2 m³, bortai = perimetras 18 m;
   3) visos 11 rūšių išvedamos be klaidų; sklypo sutvarkymo planas (PP-SP-04) piešia visus objektus, planas ir 3D – laisvus objektus;
   4) sąmatos aplinkos eilutės = išvesti kiekiai (kodas ir kiekis), kitų aplinkos eilučių nėra; v1 šablono migracija idempotentiška;
   5) kainos – iš lentelės lapo „Aplinka“ (rev ≥ 65, src 'sheet'), 'est' – tik lapo neturimi kodai; lauko daikto kortelė = sąmatos eilutė.
   Paleidimas: node tests/e8-aplinka.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);

  const r = await pg.evaluate(() => {
    const S = N.Core.site, A = N.App;
    A.newFromTemplate('kompaktiskas-110');
    const p = A.p;
    // migracija: v1 šaltiniai → site.objects; antras kartas nieko nekeičia
    const est0 = N.estimate(p).lines.filter((l) => l.stage === 'landscape').map((l) => l.id + ':' + l.qty).sort().join('|');
    const log = [];
    N.Core.migrate(p, log);
    const j1 = JSON.stringify(p.site.objects);
    N.Core.migrate(p);
    const mig = { n: p.site.objects.length, linked: p.site.objects.filter((o) => o.ref).length, idem: JSON.stringify(p.site.objects) === j1, sameEst: N.estimate(p).lines.filter((l) => l.stage === 'landscape').map((l) => l.id + ':' + l.qty).sort().join('|') === est0, log: log.length };
    const hb = N.houseBBox(p), x0 = hb.x0, y1 = hb.y1;
    // 1. 30 m tvora: 2,5 m žingsnis, vartai 4 m per vidurį
    const fence = S.add(p, { kind: 'fence', geom: { t: 'line', pts: [[x0 - 200, y1 + 900], [x0 + 2800, y1 + 900]] }, cfg: { family: 'fence-panel', step: 250, gates: [{ at: 1500, w: 400, kind: 'gate' }] } });
    // 2. 20 m² takas 5 × 4 m, pėsčiųjų pagrindas
    const path = S.add(p, { kind: 'paving', geom: { t: 'polygon', pts: [[x0, y1 + 200], [x0 + 500, y1 + 200], [x0 + 500, y1 + 600], [x0, y1 + 600]] }, cfg: { mat: 'out-paving', base: 'foot' } });
    // kitos rūšys
    const P = (dx, dy) => [x0 + dx, y1 + dy];
    const more = [
      { kind: 'plant', geom: { t: 'point', pts: [P(-150, 300)] }, cfg: { cat: 'tree' } },
      { kind: 'hedge', geom: { t: 'line', pts: [P(-300, 100), P(-300, 700)] } },
      { kind: 'lawn', geom: { t: 'polygon', pts: [P(600, 200), P(1000, 200), P(1000, 600), P(600, 600)] }, cfg: { type: 'roll', topsoil: 10 } },
      { kind: 'bed', geom: { t: 'polygon', pts: [P(1100, 200), P(1300, 200), P(1300, 300), P(1100, 300)] } },
      { kind: 'deck', geom: { t: 'polygon', pts: [P(1400, 200), P(1800, 200), P(1800, 500), P(1400, 500)] }, cfg: { mat: 'out-deck-larch' } },
      { kind: 'wall', geom: { t: 'line', pts: [P(1900, 100), P(2400, 100)] }, cfg: { h: 80 } },
      { kind: 'pool', geom: { t: 'polygon', pts: [P(1900, 300), P(2600, 300), P(2600, 600), P(1900, 600)] }, cfg: { depth: 150 } },
      { kind: 'light', geom: { t: 'point', pts: [P(250, 650)] } },
      { kind: 'furniture', geom: { t: 'point', pts: [P(1600, 650)] }, cfg: { cat: 'bench' } },
    ].map((o) => S.add(p, o));
    const D = S.derive(p);
    const byId = (id) => D.objs.find((o) => o.id === id);
    const F = byId(fence.id), W = byId(path.id);
    const lineOf = (o, code) => o.lines.filter((l) => l.code === code).reduce((s, l) => s + l.qty, 0);
    // 4. sąmata = išvesti kiekiai (sumos pagal kodą)
    const est = N.estimate(p);
    const sumBy = (ls, k, q) => ls.reduce((m, l) => ((m[l[k]] = Math.round(((m[l[k]] || 0) + l[q]) * 100) / 100), m), {});
    const eL = sumBy(est.lines.filter((l) => l.stage === 'landscape'), 'id', 'qty'), dL = sumBy(D.lines, 'code', 'qty');
    const keys = [...new Set([...Object.keys(eL), ...Object.keys(dL)])];
    const mism = keys.filter((k) => Math.abs((eL[k] || 0) - (dL[k] || 0)) > 0.011 && !(dL[k] > 0 && !N.PRICES[k])).map((k) => `${k}: sąmata ${eL[k]}, kiekiai ${dL[k]}`);
    // 3. visos rūšys; PP sklypo sutvarkymo planas
    const kinds = [...new Set(D.objs.map((o) => o.kind))].sort();
    const land = N.Drawings.kinds.land.build(p, 0, 200);
    const notes = N.Drawings.kinds.land.notes(p, 0, land.info);
    const allIds = D.objs.map((o) => o.id), drawn = new Set(land.info.drawn || []);
    const postsSum = D.objs.filter((o) => o.kind === 'fence').reduce((a, o) => a + o.q.posts, 0), ppPosts = (land.info.qty || {})['tvoros stulpai, vnt.'];
    // 5. kainos
    const used = [...new Set(D.lines.map((l) => l.code))];
    const src = used.map((c) => [c, (N.PRICES[c] || {}).src, (N.PRICES[c] || {}).t != null ? 0 : (N.PRICES[c] || {}).m + (N.PRICES[c] || {}).d, (N.PRICES[c] || {}).rev]);
    const estCodes = src.filter((x) => x[1] === 'est' && x[2] > 0).map((x) => x[0]);
    const sheetSite = src.filter((x) => x[1] === 'sheet' && x[3] >= 65).map((x) => x[0]);
    const inSheet = new Set(window.SHEET_SITE_PRICES.map((x) => x.id));
    const estButInSheet = estCodes.filter((c) => inSheet.has(c));
    // lauko daikto kortelė = sąmatos eilutė (medis)
    const tree = D.objs.find((o) => o.kind === 'plant' && !o.linked);
    const card = N.catalogQuote('tree'), treeLine = tree.lines[0];
    A.p._rev++; A.commit && A.commit();
    return {
      mig, fence: F.q, fenceLines: { TVR01: lineOf(F, 'TVR-01'), TVR04: lineOf(F, 'TVR-04'), TVR05: lineOf(F, 'TVR-05'), TVR06: lineOf(F, 'TVR-06') },
      path: W.q, pathLines: { DNG01: lineOf(W, 'DNG-01'), DNG02: lineOf(W, 'DNG-02'), ZEM: lineOf(W, 'APL-ZEM-01'), DNG05: lineOf(W, 'DNG-05') },
      mism, nLand: Object.keys(eL).length, kinds, objs: allIds.length, notDrawn: allIds.filter((id) => !drawn.has(id)), notesQty: notes.find((t) => /^Kiekiai/.test(t)) || '', postsSum, ppPosts,
      estCodes, sheetSite: sheetSite.length, estButInSheet, rev: window.SHEET_SITE_PRICES_META.rev,
      card, treeLine: treeLine ? N.PRICES[treeLine.code] && (N.PRICES[treeLine.code].m + N.PRICES[treeLine.code].d) * (treeLine.mult || 1) * treeLine.qty : null, treeCode: treeLine && treeLine.code,
      native: D.objs.filter((o) => !o.linked).length,
    };
  }).catch((e) => ({ err: e.message + ' ' + e.stack }));
  if (r.err) { ok(false, 'skaičiavimas: ' + r.err); }
  else {
    ok(r.mig.n >= 5 && r.mig.linked === r.mig.n && r.mig.idem && r.mig.sameEst, `migracija: ${r.mig.n} susietų objektų iš v1 (tvora, zonos, lauko daiktai, likusi veja), antras kartas nieko nekeičia, sąmata ta pati`);
    ok(r.fence.posts === 14 && Math.abs(r.fence.fence - 26) < 0.01 && Math.abs(r.fence.len - 30) < 0.01 && r.fence.gates === 1, `30 m tvora, žingsnis 2,5 m, vartai 4 m: stulpų ${r.fence.posts} (= 2 × (⌈13 ÷ 2,5⌉ + 1)), tvoros ${r.fence.fence} m, vartų ${r.fence.gates}`);
    ok(Math.abs(r.fenceLines.TVR01 - 26) < 0.01 && r.fenceLines.TVR04 === 1 && r.fenceLines.TVR05 === 1 && r.fenceLines.TVR06 === 1, `tvoros eilutės: TVR-01 ${r.fenceLines.TVR01} m, vartai TVR-04 ${r.fenceLines.TVR04}, pamatas TVR-05 ${r.fenceLines.TVR05}, automatika TVR-06 ${r.fenceLines.TVR06}`);
    ok(r.path.area === 20 && r.path.gravel === 4 && r.path.sand === 1 && Math.abs(r.path.excavation - 6.2) < 0.001 && r.path.border === 18, `20 m² takas: skalda ${r.path.gravel} m³ (20 × 0,20), smėlis ${r.path.sand} m³ (20 × 0,05), iškasa ${r.path.excavation} m³ (20 × 0,31), bortai ${r.path.border} m`);
    ok(r.pathLines.DNG01 === 20 && r.pathLines.DNG02 === 20 && Math.abs(r.pathLines.ZEM - 6.2) < 0.001 && r.pathLines.DNG05 === 18, `tako eilutės: trinkelės DNG-01 ${r.pathLines.DNG01} m², pagrindas DNG-02 ${r.pathLines.DNG02} m², iškasa APL-ZEM-01 ${r.pathLines.ZEM} m³, bortai DNG-05 ${r.pathLines.DNG05} m`);
    ok(r.kinds.length === 11, `visos rūšys išvestos: ${r.kinds.join(', ')}`);
    ok(r.mism.length === 0 && r.nLand >= 10, `sąmatos aplinkos eilutės = išvesti kiekiai (${r.nLand} kodų)${r.mism.length ? ': ' + r.mism.slice(0, 5).join('; ') : ''}`);
    ok(r.notDrawn.length === 0 && r.objs >= 16 && r.ppPosts === r.postsSum && new RegExp('tvoros stulpai, vnt\\. ' + r.postsSum).test(r.notesQty), `sklypo sutvarkymo planas PP-SP-04 piešia visus ${r.objs} objektus; kiekių eilutė: „${r.notesQty.slice(0, 160)}…“${r.notDrawn.length ? ' | nenupiešta: ' + r.notDrawn.join(', ') : ''}`);
    ok(r.rev >= 65 && r.sheetSite >= 10 && r.estButInSheet.length === 0 && r.estCodes.every((c) => /^APL-/.test(c)), `kainos: lapas „Aplinka“ rev ${r.rev}, ${r.sheetSite} kodų iš lapo; 'est' tik lapo neturimi: ${r.estCodes.join(', ') || '—'}`);
    ok(r.treeCode === 'AUG-01' && Math.abs(r.card - r.treeLine) < 0.01, `medžio kortelė ${r.card} € = sąmatos eilutė ${r.treeLine} € (${r.treeCode})`);
  }
  // planas ir 3D: laisvi objektai
  await pg.waitForTimeout(800);
  const vis = await pg.evaluate(() => { N.App.plan.fit && N.App.plan.fit(); N.App.plan.render(); if (N.App.v3) N.App.v3.rebuild(); return { svg: document.querySelectorAll('#svg [data-site]').length, v3: N.App.v3 ? N.App.v3.siteObjCount : -1, native: N.Core.site.derive(N.App.p).objs.filter((o) => !o.linked).length }; });
  ok(vis.svg === vis.native && vis.v3 === vis.native && vis.native === 11, `planas rodo ${vis.svg}/${vis.native}, 3D – ${vis.v3}/${vis.native} laisvų aplinkos objektų`);
  await pg.waitForTimeout(600);
  await pg.screenshot({ path: path.join(OUT, 'e8-aplinka.png') });
  ok(!errs.length, 'konsolėje klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails.length ? `E8 APLINKA: ${fails.length} KLAIDOS` : 'E8 APLINKA: OK (tvora 14 stulpų, takas 4,0 / 1,0 / 6,2 m³, sąmata = kiekiai, PP planas – visi objektai)');
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
});
