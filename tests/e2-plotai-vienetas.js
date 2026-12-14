// V2-E2 „Vienas plotas“ (agentas S3): vieneto testas – core/areas.js yra vienintelis plotų šaltinis.
//  - kiekvieno kambario N.Core.areas.netArea = STR plotų lentelės (N.Core.areas.table / N.areaTable) eilutė: plotas + neįskaičiuota < 1,6 m (±0,01 m²),
//    lentelės „plotas“ = N.Core.areas.roomArea; kiekvienas kambarys lentelėje lygiai vieną kartą; 29 šablonai;
//  - ploni apvalkalai: N.roomNetArea, N.Norms.netArea / roomArea / levelArea / areas, N.areaTable → tos pačios reikšmės;
//  - areas(p) → {naud, bendr, axis, build}: bendr = bend, build = gross (statybinis), axis = Σ patalpų poligonų (iki sienų ašių);
//  - grep: roomNetAreaRaw – tik app/js/core/areas.js; core/areas.js index.html įkeliamas prieš model.js.
// Naudojimas: node tests/e2-plotai-vienetas.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : String(info) });
(async () => {
  // statinės patikros
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []));
  const raw = walk(path.join(root, 'js')).filter((f) => !f.endsWith('view3d.js') && /roomNetAreaRaw/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(root, f));
  chk(raw.length === 1 && raw[0] === path.join('js', 'core', 'areas.js'), 'roomNetAreaRaw – tik core/areas.js', raw.join(', '));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  chk(html.indexOf('js/core/areas.js') > 0 && html.indexOf('js/core/areas.js') < html.indexOf('js/model.js'), 'core/areas.js įkeliamas prieš model.js');
  const nj = fs.readFileSync(path.join(root, 'js/norms.js'), 'utf8');
  chk(!/function (areaRows|areaTable|levelGross|netPoly|lowPart)\b/.test(nj) && !/AREA_NOTES|ROOM_CLASS = /.test(nj), 'STR plotų lentelė ir plotų skaičiavimas perkelti iš norms.js');

  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1200);
  const R = await pg.evaluate(() => {
    const CA = N.Core.areas, bad = [], S = { tpl: 0, rooms: 0, attic: 0, wraps: 0 };
    const near = (a, b, d = 0.0105) => Math.abs(a - b) < d;
    for (const t of N.TEMPLATES) {
      const p = N.normalize(t.build());
      S.tpl++;
      const A = CA(p), T = CA.table(p), T2 = N.areaTable(p), NA = N.Norms.areas(p);
      const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3);
      const rows = T.rows.filter((x) => x.kind === 'room');
      rooms.forEach((r) => {
        S.rooms++;
        const rs = rows.filter((x) => x.id === r.id);
        if (rs.length !== 1) { bad.push(`${t.id} ${r.name}: lentelėje ${rs.length} kartų`); return; }
        const net = CA.netArea(p, r), cnt = CA.roomArea(p, r), x = rs[0];
        if (x.low > 0.005) S.attic++;
        if (!near(x.area + x.low, net, 0.0105)) bad.push(`${t.id} ${r.name}: netArea ${net.toFixed(3)} ≠ lentelė ${x.area} + ${x.low}`);
        if (!near(x.area, cnt, 0.0051)) bad.push(`${t.id} ${r.name}: roomArea ${cnt.toFixed(3)} ≠ lentelė ${x.area}`);
        // apvalkalai
        const w = [N.roomNetArea(p, r), N.Norms.netArea(p, r)], w2 = [N.Norms.roomArea(p, r)];
        if (w.some((v) => v !== net) || w2.some((v) => v !== cnt)) bad.push(`${t.id} ${r.name}: apvalkalai skiriasi ${w.concat(w2).join('/')}`); else S.wraps++;
      });
      if (JSON.stringify(T2.rows) !== JSON.stringify(T.rows)) bad.push(`${t.id}: N.areaTable ≠ N.Core.areas.table`);
      ['naud', 'bend', 'gross', 'gyv', 'pag', 'neg', 'footprint'].forEach((k) => { if (NA[k] !== A[k]) bad.push(`${t.id}: N.Norms.areas.${k} ${NA[k]} ≠ ${A[k]}`); });
      const axis = rooms.reduce((s, r) => s + N.G.absArea(r.pts), 0) / 1e4;
      if (A.bendr !== A.bend || A.build !== A.gross || !near(A.axis, axis, 1e-6)) bad.push(`${t.id}: bendr/build/axis ${A.bendr}/${A.build}/${A.axis} ≠ ${A.bend}/${A.gross}/${axis}`);
      if (!near(A.levels.reduce((s, l) => s + l.bend, 0), rows.reduce((s, x) => s + x.area, 0), 0.01 * rows.length + 0.01)) bad.push(`${t.id}: Σ lentelės eilučių ≠ bendrasis`);
      A.levels.forEach((l) => { const lv = CA.levelArea(p, l.li); if (lv !== l || N.Norms.levelArea(p, l.li) !== l) bad.push(`${t.id} ${l.li} a.: levelArea apvalkalas`); });
      if (!(A.build > A.axis && A.axis > A.bendr)) bad.push(`${t.id}: tvarka statybinis ${A.build.toFixed(1)} > ašys ${A.axis.toFixed(1)} > bendrasis ${A.bendr.toFixed(1)} nesilaiko`);
      // estimate: gross = statybinis
      const e = N.estimate(p);
      if (e.gross !== A.build || e.net !== A.naud) bad.push(`${t.id}: estimate gross/net ${e.gross}/${e.net} ≠ ${A.build}/${A.naud}`);
    }
    return { bad, S };
  });
  chk(R.S.tpl >= 29 && !R.bad.length, `${R.S.tpl} šablonų, ${R.S.rooms} patalpų (${R.S.attic} su dalimi < 1,6 m): netArea = STR lentelės eilutė, roomArea = lentelės plotas, apvalkalai (${R.S.wraps}) – tos pačios reikšmės; bendr/build/axis; estimate`, R.bad.slice(0, 5).join(' || '));
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  if (errs.length) console.log('Konsolės klaidos:', errs.slice(0, 3).join(' | '));
  const ok = out.every((c) => c.ok) && !errs.length;
  console.log(ok ? `E2 PLOTAI (vienetas): OK ${out.length}/${out.length}` : `E2 PLOTAI (vienetas): KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
