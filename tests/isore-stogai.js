// X / Išorė: stogo formos (data/isore/stogai-formos.json, app/js/isore-stogai.js).
//  1. Duomenys: id unikalūs, tipai egzistuoja N.ROOF_TYPES, numatytieji nuolydžiai telpa variklio ribose, iškyša 0–80.
//  2. 29 šablonai × visos tinkamos formos: applyForm nemeta klaidos, stogas sudaromas (model), kiekviena patalpa po stogu (RoofGeo.covers).
//  3. Pusvalminis: galų kraštai 'half'; dvišlaitis – be kraštų nustatymų; kraštų režimai atkuriami currentForm.
//  4. Netinkama forma (vienšlaitis L planui) atmetama su priežastimi.
// Naudojimas: node tests/isore-stogai.js   (serveris listen(0))
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo, null, { timeout: 90000 });
  // kol P nepridėjo <script> žymų – įkeliame patys
  for (const f of ['js/isore-data.js', 'js/isore-stogai.js']) await pg.addScriptTag({ url: '/' + f });

  console.log('1. Duomenys');
  const D = await pg.evaluate(() => {
    const F = N.Isore.roofs.forms(), ids = F.map((f) => f.id), bad = [];
    F.forEach((f) => {
      const rt = N.ROOF_TYPES[f.engine.type], pr = N.RoofGeo.pitchRange(f.engine.type);
      if (!rt) bad.push(f.id + ': tipas ' + f.engine.type);
      if (rt && rt.pitched && pr && (f.pitch.def < pr.min || f.pitch.def > pr.max)) bad.push(f.id + ': nuolydis ' + f.pitch.def + ' už ribų ' + pr.min + '–' + pr.max);
      if (f.ends && f.ends.pitch != null && f.ends.pitch > 60) bad.push(f.id + ': galų nuolydis > 60');
      const ov = f.overhang; if (!ov || ov.def < ov.min || ov.def > ov.max || ov.max > 80 || ov.min < 0) bad.push(f.id + ': iškyša');
      if (!f.name || !f.note || !(f.plan || []).length) bad.push(f.id + ': trūksta laukų');
    });
    return { n: F.length, uniq: new Set(ids).size === ids.length, bad };
  });
  chk(D.n >= 13, `formų: ${D.n} (≥ 13)`);
  chk(D.uniq, 'id unikalūs');
  chk(D.bad.length === 0, 'duomenų taisyklės' + (D.bad.length ? ': ' + D.bad.join('; ') : ''));

  console.log('2. Šablonai × formos');
  const R = await pg.evaluate(() => {
    const G = N.G, RG = N.RoofGeo, I = N.Isore.roofs, out = { cases: 0, skipped: 0, errors: [], miss: [], shapes: {} };
    for (const t of N.TEMPLATES) {
      const base = N.normalize(t.build());
      const sh = I.planShape(base).shape; out.shapes[sh] = (out.shapes[sh] || 0) + 1;
      for (const f of I.forms()) {
        const p = N.normalize(t.build());
        if (!I.suitable(p, f.id).ok) { out.skipped++; continue; }
        out.cases++;
        try {
          const r = I.applyForm(p, f.id);
          if (!r.ok) { out.errors.push(t.id + '/' + f.id + ': ' + r.why); continue; }
          const m = RG.model(p);
          if (!m.roofs.length) { out.errors.push(t.id + '/' + f.id + ': nėra stogų'); continue; }
          const pr = RG.pitchRange(f.engine.type);
          if (pr && N.ROOF_TYPES[f.engine.type].pitched && (p.roof.pitch < pr.min || p.roof.pitch > pr.max)) out.errors.push(t.id + '/' + f.id + ': nuolydis ' + p.roof.pitch);
          const top = N.topLevel(p);
          let missN = 0;
          p.rooms.filter((q) => !N.isOutdoor(q) && q.level === top && q.pts.length >= 3).forEach((q) => {
            const c = G.centroid(q.pts);
            if (G.inPoly(c, q.pts) && !RG.covers(p, c, q.level)) missN++;
          });
          if (missN) out.miss.push(t.id + '/' + f.id + ':' + missN);
        } catch (e) { out.errors.push(t.id + '/' + f.id + ': ' + e.message); }
      }
    }
    return out;
  });
  console.log('    planų formos:', JSON.stringify(R.shapes), '· atvejų', R.cases, '· praleista (netinka planui)', R.skipped);
  chk(R.cases > 200, `išbandyta atvejų: ${R.cases}`);
  chk(R.errors.length === 0, 'applyForm + model be klaidų' + (R.errors.length ? ' – ' + R.errors.slice(0, 8).join(' | ') : ''));
  chk(R.miss.length === 0, 'viršutinio aukšto patalpos po stogu' + (R.miss.length ? ' – ' + R.miss.slice(0, 8).join(' | ') : ''));

  console.log('3. Pusvalminis, dvišlaitis, currentForm');
  const H = await pg.evaluate(() => {
    const I = N.Isore.roofs, mk = () => N.normalize(N.TEMPLATES.find((x) => x.id === 'seimos-100').build());
    const p = mk(); I.applyForm(p, 'ISO-STOGAS-PUSVALMIS');
    const ed = N.RoofGeo.edges(p).filter((e) => e.roof === 'main');
    const halfEnds = ed.filter((e) => e.isEnd && e.mode === 'half').length, ends = ed.filter((e) => e.isEnd).length;
    const cur1 = I.currentForm(p);
    const q = mk(); I.applyForm(q, 'ISO-STOGAS-DVISLAITIS');
    const hasEdges = (q.roof.edges || []).length;
    const gab = N.RoofGeo.model(q).roofs[0].walls.length;
    const hipP = mk(); I.applyForm(hipP, 'ISO-STOGAS-KETURSLAITIS');
    const hipWalls = N.RoofGeo.model(hipP).roofs[0].walls.length;
    const l = N.normalize(N.TEMPLATES.find((x) => x.id === 'l-150').build());
    const shed = I.applyForm(l, 'ISO-STOGAS-VIENSLAITIS');
    const dm = mk(); const dr = I.applyForm(dm, 'ISO-STOGAS-DVISLAITIS-KUKULES');
    const nDorm = (dm.roof.windows || []).filter((w) => w.iso && w.kind === 'dormer').length;
    const inRoof = (dm.roof.windows || []).every((w) => N.RoofGeo.covers(dm, [w.x, w.y], N.topLevel(dm)));
    const pitchD = dm.roof.pitch;
    I.applyForm(dm, 'ISO-STOGAS-DVISLAITIS');
    const nAfter = (dm.roof.windows || []).filter((w) => w.iso).length;
    const own = mk(); own.roof.windows = [{ id: 'u1', x: 100, y: 100, preset: 'sky-78x118', kind: 'skylight', w: 78 }];
    I.applyForm(own, 'ISO-STOGAS-DVISLAITIS-KUKULES'); I.applyForm(own, 'ISO-STOGAS-DVISLAITIS');
    const keepOwn = own.roof.windows.some((w) => w.id === 'u1');
    const flatD = mk(); I.applyForm(flatD, 'ISO-STOGAS-PLOKSCIAS'); const dFlat = I.placeDormers(flatD, 'ISO-STOGAS-DVISLAITIS-KUKULES');
    return { halfEnds, ends, cur1, hasEdges, gab, hipWalls, shedOk: shed.ok, shedWhy: shed.why, lShape: I.planShape(l).shape, nDorm, inRoof, pitchD, nAfter, keepOwn, drOk: dr.ok, dFlat: dFlat.ok };
  });
  chk(H.ends === 2 && H.halfEnds === 2, `pusvalminis: ${H.halfEnds}/${H.ends} galų – pusvalmis`);
  chk(H.cur1 === 'ISO-STOGAS-PUSVALMIS', 'currentForm atpažįsta pusvalminį: ' + H.cur1);
  chk(H.hasEdges === 0 && H.gab === 2, `dvišlaitis: be kraštų nustatymų, 2 frontonai (${H.gab})`);
  chk(H.hipWalls === 0, 'keturšlaitis: be frontonų');
  chk(!H.shedOk && /netinka/.test(H.shedWhy), `vienšlaitis L planui atmestas (${H.lShape}): ${H.shedWhy}`);

  chk(H.drOk && H.nDorm >= 1 && H.inRoof, `kukulės: ${H.nDorm} vnt. ant stogo (visos stogo ribose)`);
  chk(H.pitchD === 40, 'forma su kukulėmis: nuolydis 40° (' + H.pitchD + ')');
  chk(H.nAfter === 0 && H.keepOwn, 'pakeitus formą pašalintos tik šios logikos kukulės; vartotojo stoglangis lieka');
  chk(!H.dFlat, 'plokščiam stogui kukulės nededamos');
  console.log('Kaminai ir stoglangių dydžiai');
  const K = await pg.evaluate(() => {
    const mk = (id) => N.normalize(N.TEMPLATES.find((x) => x.id === id).build());
    const p = mk('seimos-100'); N.Isore.roofs.applyForm(p, 'ISO-STOGAS-DVISLAITIS');
    const m = N.RoofGeo.model(p), Lr = m.roofs[0].lines.ridge[0];
    const mid = [(Lr.a[0] + Lr.b[0]) / 2, (Lr.a[1] + Lr.b[1]) / 2, Math.max(Lr.a[2], Lr.b[2])];
    const near = N.Isore.chimneys.info(p, mid[0], mid[1] + 60), far = N.Isore.chimneys.info(p, mid[0], mid[1] + 400);
    const a = N.Isore.chimneys.add(p, { x: mid[0], y: mid[1] + 60, kind: 'brick' }), bad = N.Isore.chimneys.add(p, { x: -5000, y: -5000 });
    const cl = N.clone(p), kept = (cl.roof.chimneys || []).length;
    const base = N.estimate(p).total;
    const rm = N.Isore.chimneys.remove(p, a.id);
    // stoglangiai
    const SK = N.Isore.skylights.sizes, preset = N.ROOF_WIN['sky-94x118'];
    const q = mk('seimos-100'); N.Isore.roofs.applyForm(q, 'ISO-STOGAS-DVISLAITIS');
    const e0 = N.estimate(q).total;
    q.roof.windows = (q.roof.windows || []).concat([{ id: 'wk1', x: mid[0], y: mid[1] + 150, preset: 'sky-94x118', kind: 'skylight' }]);
    q._rev = (q._rev || 0) + 1;
    return { near, far, mid, a: a.ok, bad: bad.ok, kept, base, rmOk: rm.ok, left: (p.roof.chimneys || []).length, nSizes: SK.length, preset, e0, e1: N.estimate(q).total, tdk: N.ROOF_WIN['sky-78x118'] && !N.ROOF_WIN['sky-78x118'].iso };
  });
  chk(K.near && K.near.top >= Math.round(K.mid[2]) + 50 - 1 && K.near.ridgeDist <= 150, `kaminas ≤ 1,5 m nuo kraigo: viršus ${K.near && K.near.top} ≥ kraigas ${Math.round(K.mid[2])} + 50 (${K.near && K.near.rule})`);
  chk(K.far && K.far.top >= K.far.z0 + 49, `kaminas toliau: bent 0,5 m virš stogo (${K.far && K.far.height} cm)`);
  chk(K.a && !K.bad && K.kept === 1, 'kaminas pridedamas, už stogo atmetamas, išlieka po N.clone');
  chk(K.rmOk && K.left === 0, 'kaminas pašalinamas');
  chk(K.nSizes === 10 && K.preset && K.preset.w === 94 && K.preset.h === 118 && K.preset.mult > 1 && K.tdk, 'Velux dydžių presetai registruoti, senieji nepakeisti');
  chk(K.e1 > K.e0, `stoglangis 94×118 didina sąmatą (${Math.round(K.e0)} → ${Math.round(K.e1)} €)`);
  chk(errs.length === 0, 'puslapio klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(bad ? `\nISORE-STOGAI: ${bad} KLAIDŲ (${ok} ✓)` : `\nISORE-STOGAI: OK (${ok} ✓)`);
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(1); });
