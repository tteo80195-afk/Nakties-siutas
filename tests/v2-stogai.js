// V2-E9 „Keli stogai“ (agentas E3): kiekvienas tūris turi savo stogą – vienas sąrašas N.Core.roofs.list(p) (main + atskiri p.roofs + atviros
// žemesnių aukštų dalys), geometrija N.RoofGeo.model(p) (roofs + exposed), dengimo patikra N.RoofGeo.covers(p, pt, li).
//  1. Duomenys: stogų rinkiniai ASM-ROOF-* (data/assemblies = core/assemblies-data.js), core/roofs.js prieš model.js, view3d.js = parts3d.
//  2. 29 šablonai: kiekviena patalpa (ne po aukštesniu aukštu) uždengta stogu; šablonai su garažu – garažas uždengtas (7/7).
//  3. Atvirų dalių sąmatos eilutės (STO-04 / STO-06) ir brėžinių (planas, fasadai, pjūviai) plokštės = RoofGeo.exposed (vienas šaltinis su 3D);
//     atskiras stogas žemesniame aukšte pašalina atvirą dalį visur.
//  4. SCN-01 namas: T2 automatinis garažo stogas – įprastas p.roofs įrašas, uždengia garažą (ir jo kraigo liniją).
//  5. validate / migrate: stogų id, rinkiniai.
// Naudojimas: node tests/v2-stogai.js   (serveris listen(0))
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };

function dataChecks() {
  console.log('1. Duomenys');
  const dir = path.join(ROOT, 'data/assemblies');
  const roofs = fs.readdirSync(dir).filter((f) => /^ASM-ROOF-.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const w = {};
  new Function('window', fs.readFileSync(path.join(APP, 'js/core/assemblies-data.js'), 'utf8'))(w);
  chk(roofs.length >= 2 && roofs.every((a) => a.kind === 'roof' && JSON.stringify(a) === JSON.stringify(w.N.Core.ASSEMBLIES[a.id])), `stogų rinkiniai ${roofs.map((a) => a.id).join(', ')} – kind roof, JSON = core/assemblies-data.js`);
  chk(roofs.every((a) => a.layers.every((l) => l.id && l.name && typeof l.t === 'number') && a.layers.some((l) => l.id === a.fit)), 'sluoksniai – id, name, t (mm), fit sluoksnis');
  const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
  chk(html.indexOf('js/core/roofs.js') > 0 && html.indexOf('js/core/roofs.js') < html.indexOf('js/model.js'), 'core/roofs.js įkeliamas prieš model.js');
  const parts = fs.readdirSync(path.join(ROOT, 'parts3d')).filter((f) => f.endsWith('.js')).sort().map((f) => fs.readFileSync(path.join(ROOT, 'parts3d', f), 'utf8')).join('');
  chk(parts === fs.readFileSync(path.join(APP, 'js/view3d.js'), 'utf8'), 'app/js/view3d.js = cat parts3d/*.js');
  chk(/tests\/v2-stogai\.js/.test(fs.readFileSync(path.join(ROOT, 'tests/check.sh'), 'utf8')), 'tests/check.sh paleidžia v2-stogai.js');
}

(async () => {
  dataChecks();
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Core && N.Core.roofs && N.RoofGeo, null, { timeout: 90000 });

  console.log('2. Šablonai: kiekvienas tūris po stogu');
  const T = await pg.evaluate(() => {
    const G = N.G, RG = N.RoofGeo, CR = N.Core.roofs, out = [];
    for (const t of N.TEMPLATES) {
      const p = N.normalize(t.build());
      const L = CR.list(p), ids = L.map((r) => r.id);
      const o = { id: t.id, n: L.length, kinds: L.map((r) => r.kind + ':' + r.id).join(' '), uniq: new Set(ids).size === ids.length, main: L.filter((r) => r.kind === 'main').length };
      o.asm = L.every((r) => r.kind === 'exposed' && r.rec.ground ? r.asm === null : CR.isRoofAsm(r.asm));
      o.partRooms = L.filter((r) => r.kind === 'part').every((r) => r.rooms.length && r.rooms.every((id) => p.rooms.some((q) => q.id === id)));
      // dengimas: patalpos vidaus taškai, virš kurių nėra aukštesnio aukšto
      let pts = 0, miss = [];
      const garages = [];
      p.rooms.filter((r) => !N.isOutdoor(r) && r.level >= 0 && r.pts.length >= 3).forEach((r) => {
        const up = N.levelPolys(p, r.level + 1), bb = G.bbox(r.pts);
        const cand = [G.centroid(r.pts)];
        [[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]].forEach(([fx, fy]) => cand.push([bb.x0 + bb.w * fx, bb.y0 + bb.h * fy]));
        const isG = (N.ROOM_TYPES[r.type] || {}).garage || r.type === 'garage';
        let gOk = true;
        cand.filter((q) => G.inPoly(q, r.pts) && !up.some((u) => G.inPoly(q, u))).forEach((q) => {
          pts++;
          if (!RG.covers(p, q, r.level)) { miss.push(r.type + '@' + q.map(Math.round).join(',')); gOk = false; }
        });
        if (isG) garages.push({ ok: gOk, roof: (CR.ofRoom(p, r.id) || {}).kind || null });
      });
      Object.assign(o, { pts, miss: miss.slice(0, 3), nMiss: miss.length, garages });
      // atvirų dalių sąmata = RoofGeo.exposed
      const est = N.estimate(p);
      const estA = est.lines.filter((l) => (l.id === 'STO-04' || l.id === 'STO-06') && l.b && /neuždengta viršutiniu aukštu dalis/.test(l.b.f || '')).reduce((s, l) => s + l.qty, 0);
      const expA = RG.exposed(p).filter((e) => !e.ground && e.area >= 0.5).reduce((s, e) => s + +(e.areaOut != null ? e.areaOut : e.area).toFixed(1), 0); // TK-109: sąmata – išoriniais matmenimis (areaOut)
      Object.assign(o, { estA: +estA.toFixed(1), expA: +expA.toFixed(1), exp: RG.exposed(p).map((e) => e.id + ' ' + e.area.toFixed(1) + ' m²').join(', ') });
      out.push(o);
    }
    return out;
  });
  const F = (f) => T.filter(f).map((o) => o.id);
  chk(T.length === 29 && !F((o) => !o.uniq || o.main !== 1).length, `29 šablonai: vienas pagrindinis stogas, stogų id unikalūs (įrašų iš viso ${T.reduce((s, o) => s + o.n, 0)}) ${F((o) => !o.uniq || o.main !== 1).join(', ')}`);
  chk(!F((o) => !o.asm || !o.partRooms).length, 'kiekvienas stogas turi sluoksnių rinkinį (ASM-ROOF-*), atskirų stogų patalpos egzistuoja ' + F((o) => !o.asm || !o.partRooms).join(', '));
  const nPts = T.reduce((s, o) => s + o.pts, 0), nMiss = T.reduce((s, o) => s + o.nMiss, 0);
  chk(nMiss === 0, `patalpų taškai be aukštesnio aukšto virš jų – visi po stogu: ${nPts - nMiss}/${nPts} ` + T.filter((o) => o.nMiss).map((o) => o.id + ': ' + o.miss.join(' ')).join('; '));
  const G = T.filter((o) => o.garages.length);
  chk(G.length >= 7 && G.every((o) => o.garages.every((g) => g.ok)), `šablonai su garažu – garažas po stogu ${G.filter((o) => o.garages.every((g) => g.ok)).length}/${G.length}: ` + G.map((o) => o.id + ' (' + o.garages.map((g) => g.roof).join(',') + ')').join(', '));
  chk(!F((o) => Math.abs(o.estA - o.expA) > 0.051).length, `atvirų dalių sąmata (STO-04 / STO-06) = RoofGeo.exposed plotai: ${T.filter((o) => o.expA > 0).map((o) => o.id + ' ' + o.estA + ' m²').join(', ')} ` + T.filter((o) => Math.abs(o.estA - o.expA) > 0.051).map((o) => o.id + ' ' + o.estA + '≠' + o.expA).join('; '));

  console.log('2b. Brėžiniai (planas, fasadai, pjūviai) rodo tas pačias atviras dalis kaip 3D ir sąmata');
  const D = await pg.evaluate(() => {
    const RG = N.RoofGeo, X = N.Drawings && N.Drawings._internal, out = [];
    const key = (L, r) => L + ':' + r.map((v) => Math.round(v)).join(',');
    for (const t of N.TEMPLATES) {
      const p = N.normalize(t.build());
      const a = RG.exposed(p).flatMap((E) => E.rects.map((x) => key(E.level, x.r))).sort();
      const b = X.exteriorFaces(p).slabs.filter((s) => s.kind === 'exposed').map((s) => { const xs = s.pts.map((q) => q[0]), ys = s.pts.map((q) => q[1]); return key(s.level, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]); }).sort();
      out.push({ id: t.id, same: a.join('|') === b.join('|'), n: a.length, a: a.slice(0, 2), b: b.slice(0, 2) });
    }
    // atskiras stogas žemesniame aukšte: garažas prie dviaukščio namo gauna savo dvišlaitį – atviros dalies nebelieka nei 3D, nei brėžiniuose, nei sąmatoje
    const p = N.normalize(N.TEMPLATES.find((x) => x.id === 'dviaukstis-180').build());
    const g = p.rooms.find((r) => r.type === 'garage');
    const e0 = RG.exposed(p, g.level).reduce((s, E) => s + E.area, 0);
    p.roofs = [{ id: 'rf-g', rooms: [g.id], type: 'gable', pitch: 25, overhang: 30 }]; p._rev++;
    const c = N.G.centroid(g.pts);
    const inEx = RG.exposed(p, g.level).some((E) => E.rects.some((x) => c[0] >= x.r[0] && c[0] <= x.r[2] && c[1] >= x.r[1] && c[1] <= x.r[3]));
    const slabG = X.exteriorFaces(p).slabs.some((s) => s.kind === 'exposed' && N.G.inPoly(c, s.pts.map((q) => [q[0], q[1]])));
    const of = (N.Core.roofs.ofRoom(p, g.id) || {}).kind;
    const est = N.estimate(p), sto = est.lines.filter((l) => l.id === 'STO-04' && l.b && /neuždengta/.test(l.b.f || '')).reduce((s, l) => s + l.qty, 0);
    return { list: out, part: { e0: +e0.toFixed(1), inEx, slabG, of, covered: RG.covers(p, c, g.level), sto: +sto.toFixed(1), e1: +RG.exposed(p, g.level).reduce((s, E) => s + E.area, 0).toFixed(1) } };
  });
  chk(D.list.length === 29 && D.list.every((o) => o.same), `brėžinių atviros plokštės = RoofGeo.exposed 29/29 (stačiakampių iš viso ${D.list.reduce((s, o) => s + o.n, 0)}) ` + D.list.filter((o) => !o.same).map((o) => o.id + ' ' + JSON.stringify([o.a, o.b])).join('; '));
  chk(!D.part.inEx && !D.part.slabG && D.part.of === 'part' && D.part.covered && Math.abs(D.part.sto - D.part.e1) < 0.051, `dviaukstis-180: garažui atskiras dvišlaitis – atvira dalis ${D.part.e0} → ${D.part.e1} m², garažo nėra nei brėžinių plokštėse, nei sąmatoje (STO-04 ${D.part.sto} m²), dengia „${D.part.of}“`);

  console.log('3. SCN-01 namas: T2 garažo stogas – įprastas p.roofs įrašas');
  const S = await pg.evaluate(() => {
    const G = N.G, RG = N.RoofGeo, CR = N.Core.roofs;
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const HOUSE = [R(0, 0, 700, 550), R(700, 0, 1160, 400), R(700, 400, 1160, 550), R(0, 550, 400, 960), R(400, 550, 780, 960), R(780, 550, 1160, 740), R(780, 740, 1160, 960)];
    const p = N.normalize(N.newProject());
    HOUSE.forEach((pts, i) => p.rooms.push({ id: 'r' + i, level: 0, type: i === 0 ? 'living' : 'bedroom', pts }));
    p.rooms.push({ id: 'rg', level: 0, type: 'garage', pts: R(1160, 0, 1740, 350) });
    const gc = G.centroid(p.rooms[7].pts), hc = G.centroid(p.rooms[0].pts);
    const before = { gar: RG.covers(p, gc), house: RG.covers(p, hc), list: CR.list(p).map((r) => r.kind).join(',') };
    const A = RG.autoGarage(p); p._rev = (p._rev || 0) + 1;
    const L = CR.list(p), part = L.find((r) => r.kind === 'part');
    const M = RG.model(p), onRidge = (M.roofs.find((r) => r.id === (part || {}).id) || {}).lines;
    return {
      before, auto: A && { type: A.type, pitch: A.pitch, auto: A.auto }, stored: (p.roofs || []).length === 1 && p.roofs[0] === A,
      part: part && { rooms: part.rooms.join(), auto: part.auto, asm: part.asm, of: (CR.ofRoom(p, 'rg') || {}).id === part.id },
      gar: RG.covers(p, gc), house: RG.covers(p, hc), ridge: !!(onRidge && (onRidge.ridge || []).length), valid: N.Core.validate(N.Core.migrate(N.clone(p))).ok,
    };
  });
  chk(S.before.gar && S.before.house, `prieš T2: garažas po pagrindiniu stogu (${S.before.list})`);
  chk(S.auto && S.auto.auto && S.stored && S.part && S.part.rooms === 'rg' && S.part.of && S.part.asm === 'ASM-ROOF-PITCHED', `T2: garažui atskiras ${S.auto && S.auto.type} ${S.auto && S.auto.pitch}° stogas – p.roofs įrašas (auto), N.Core.roofs.list: part [${S.part && S.part.rooms}], ${S.part && S.part.asm}`);
  chk(S.gar && S.house && S.valid, 'garažo centras (ant atskiro stogo kraigo linijos) ir namas uždengti; projektas validus (SCN-01 „Stogas per abu tūrius“)');

  console.log('4. validate ir migrate');
  const V = await pg.evaluate(() => {
    const C = N.Core;
    const p = N.normalize(N.TEMPLATES.find((x) => x.id === 'su-garazu-120').build());
    const q = N.clone(p); delete q.roofs[0].id; q.roofs[0].asm = 'ASM-EXT-SIE01';
    const v1 = C.validate(q).errors.filter((e) => /roofs\[0\]/.test(e)).length;
    const m = C.migrate(N.clone(q));
    const q2 = N.clone(p); q2.roofs[0].asm = 'ASM-ROOF-FLAT'; q2.roof.asm = 'ASM-ROOF-PITCHED';
    const L2 = C.roofs.list(q2);
    return { v1, mid: m.roofs[0].id, valid2: C.validate(q2).ok, asm2: L2.map((r) => r.id + ':' + r.asm).join(' ') };
  });
  chk(V.v1 >= 2 && V.mid === 'rf0', `validate: stogas be id ir su sienos rinkiniu – ${V.v1} klaidos; migrate suteikia id „${V.mid}“`);
  chk(V.valid2 && /rf-garage:ASM-ROOF-FLAT/.test(V.asm2), `autoriaus parinktas stogo rinkinys (asm) naudojamas: ${V.asm2}`);
  chk(!errs.length, 'klaidų puslapyje nėra ' + errs.slice(0, 3).join(' | '));

  await b.close(); srv.close();
  console.log(`\nV2-E9 STOGAI: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
