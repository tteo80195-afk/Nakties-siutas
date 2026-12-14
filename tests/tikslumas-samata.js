/* TIKSLUMAS (S6): sąmatos ir kiekių radiniai T47 (sąramos), T48, T50, T52, T54, T71 – kontroliniai projektai su rankiniu atsakymu.
   Kiekvienas projektas kuriamas per N.newProject + N.normalize (kaip tests/t34-tarpatramis.js), skaičiuojama N.estimate / N.BOM.
   Rankiniai atsakymai (ašys – patalpų daugiakampiai, cm):
   T48  10 × 10 m, 2 aukštai, tiesūs laiptai 1,00 × 3,60 m (anga 3,6 m²): perdanga po 2 aukštu = 100 − 3,6 = 96,4 m² (PER-01 ir PER-02);
        rūsys 10 × 10 m su laiptais į 1 aukštą: perdanga virš rūsio = 100 − 3,6 = 96,4 m²; pagrindime „− laiptų anga 3,6 m²“.
   T50  10 × 10 m namas + 10 m laisva siena kind 'fence' (ir 'rail'): sąmata nesikeičia – 0 € skirtumas, GK pertvarų (SIE-05) +0 m².
   T52  10 × 7 m, aukšto aukštis 1,5 m: normų naudingasis plotas 0 m² → sąmatos net = 0 (ne grindų plotas).
   T71  8 × 8 m namas iš 4 kambarių po 4 × 4 m (išorinės sienos mūrinės SIE-01, vidinės – GK SIE-05, aukštis 2,8 m, be angų):
        kambario sienų plotas – grynuoju kontūru (TK-103): (4 − 0,2 − 0,06) × 4 = 14,96 m × 2,8 = 41,888 m², mūrinė dalis ½ →
        tinkavimas SAP-01 = 41,888 × ½ × 0,5 (N.EST_RULES.plasterShare) = 10,47 m²; medinis karkasas SIE-04 + GK → 0 m²;
        mūrinės pertvaros SIE-06 → 41,888 × 0,5 = 20,94 m² (iki TK-103 – ašių perimetru 16 × 2,8 = 44,8 m²).
   T47  10 × 10 m, viena patalpa, laisvai nupiešta 20 cm vidinė laikanti siena su 90 cm durimis: sąramos SIE-07 +(0,9 + 0,5) = +1,4 m.
   T54  10 × 10 m ant ŠPP (PAM-02, 100 m²): oras–oras (INZ-32) arba radiatoriai → grindinio šildymo vamzdžio žiniaraštyje 0 m;
        oras–vanduo (grindinis) → 6,7 m/m² × 100 m² = 670 m (vamzdis – inžinerijos grupėje, ne pamatų).
   Paleidimas: node tests/tikslumas-samata.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = [];
const near = (a, b, tol = 0.051) => typeof a === 'number' && Math.abs(a - b) <= tol;
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });

// pagalbinės funkcijos puslapyje: projektų kūrimas ir sąmatos kiekiai
const HELP = `
  var R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  var mk = (name, levels, rooms, more) => {
    const p = N.newProject(name);
    p.levels = levels.map((l) => Object.assign({ height: 280, slab: 30 }, typeof l === 'number' ? { idx: l } : l));
    rooms.forEach(([id, level, type, pts]) => p.rooms.push({ id, level, type, name: id, pts }));
    if (more) more(p);
    return N.normalize(p);
  };
  var qty = (e, id, pred) => +e.lines.filter((l) => l.id === id && (!pred || pred(l))).reduce((s, l) => s + l.qty, 0).toFixed(2);
  var stairs = (level, x, y) => ({ id: 'st' + level, level, cat: 'stairs-straight', x, y, rot: 0, color: '#c9a27a' });
`;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.estimate && N.BOM && N.Core && N.Core.areas, null, { timeout: 60000 });

  /* ---------- T48: perdangos kiekis be laiptų angos ---------- */
  const t48 = await pg.evaluate((HELP) => {
    eval(HELP);
    const two = (slab) => mk('T48 dviaukštis', [0, 1], [['a', 0, 'living', R(0, 0, 500, 1000)], ['b', 0, 'kitchen', R(500, 0, 1000, 1000)], ['c', 1, 'bedroom', R(0, 0, 500, 1000)], ['d', 1, 'bedroom', R(500, 0, 1000, 1000)]],
      (p) => { p.items.push(stairs(0, 250, 500)); p.exterior.slabType = slab; });
    const bas = mk('T48 rūsys', [{ idx: -1, height: 250 }, 0], [['s', -1, 'storage', R(0, 0, 1000, 1000)], ['a', 0, 'living', R(0, 0, 500, 1000)], ['b', 0, 'kitchen', R(500, 0, 1000, 1000)]], (p) => p.items.push(stairs(-1, 250, 500)));
    const p1 = two('PER-01'), p2 = two('PER-02');
    const dm = N.itemDims(p1.items[0]);
    const e1 = N.estimate(p1), e2 = N.estimate(p2), e3 = N.estimate(bas);
    // tik tarpaukštinė perdanga (sub 'slab:1'); V2-E5 viršutinio aukšto lubų perdanga (sub 'shell:1') – atskira eilutė be laiptų angos
    const mid = (e, id) => e.lines.filter((l) => l.id === id && l.sub === 'slab:1').reduce((s, l) => s + l.qty, 0);
    const l1 = e1.lines.find((l) => l.id === 'PER-01' && l.sub === 'slab:1'), l3 = e3.lines.find((l) => /Perdanga virš rūsio/.test(l.name));
    return { hole: (dm.w * dm.d) / 1e4, per1: mid(e1, 'PER-01'), per2: mid(e2, 'PER-02'), bas: l3 ? l3.qty : null, f1: l1 && l1.b && l1.b.f, f3: l3 && l3.b && l3.b.f };
  }, HELP);
  chk(near(t48.hole, 3.6), 'T48: laiptų anga 1,00 × 3,60 m = 3,6 m²', t48.hole);
  chk(near(t48.per1, 96.4), 'T48: PER-01 po 2 aukštu = 100 − 3,6 = 96,4 m²', t48.per1);
  chk(near(t48.per2, 96.4), 'T48: PER-02 po 2 aukštu = 96,4 m²', t48.per2);
  chk(near(t48.bas, 96.4), 'T48: perdanga virš rūsio = 100 − 3,6 = 96,4 m²', t48.bas);
  chk(/− laiptų anga 3,6 m²/.test(t48.f1 || '') && /− laiptų anga 3,6 m²/.test(t48.f3 || ''), 'T48: pagrindime „− laiptų anga 3,6 m²“', [t48.f1, t48.f3]);

  /* ---------- T50: tvora ir turėklai – ne pastato sienos ---------- */
  const t50 = await pg.evaluate((HELP) => {
    eval(HELP);
    const base = (more) => mk('T50', [0], [['a', 0, 'living', R(0, 0, 500, 1000)], ['b', 0, 'bedroom', R(500, 0, 1000, 1000)]], more);
    const e0 = N.estimate(base()), sum = (e) => +e.total.toFixed(2);
    const r = { base: sum(e0), gk0: qty(e0, 'SIE-05') };
    ['fence', 'rail'].forEach((kind) => {
      const e = N.estimate(base((p) => p.walls.push({ id: 'w' + kind, level: 0, a: [1500, 0], b: [2500, 0], t: 12, kind })));
      r[kind] = { d: +(sum(e) - r.base).toFixed(2), gk: +(qty(e, 'SIE-05') - r.gk0).toFixed(2) };
    });
    return r;
  }, HELP);
  chk(t50.fence.d === 0 && t50.fence.gk === 0, 'T50: 10 m siena kind „fence“ – sąmata nesikeičia (0 €, GK +0 m²)', t50.fence);
  chk(t50.rail.d === 0 && t50.rail.gk === 0, 'T50: 10 m siena kind „rail“ (turėklai) – sąmata nesikeičia (0 €, GK +0 m²)', t50.rail);

  /* ---------- T52: naudingasis plotas 0 m² nepakeičiamas ---------- */
  const t52 = await pg.evaluate((HELP) => {
    eval(HELP);
    const p = mk('T52 žemas', [{ idx: 0, height: 150 }], [['a', 0, 'living', R(0, 0, 1000, 700)]]);
    const e = N.estimate(p), A = N.Core.areas(p);
    return { naud: A.naud, net: e.net, heated: +e.heated.toFixed(2) };
  }, HELP);
  chk(t52.naud === 0 && t52.net === 0, 'T52: 10 × 7 m, lubos 1,5 m – sąmatos net = normų naudingasis = 0 m²', t52);
  const src = fs.readFileSync(path.join(root, 'js', 'estimate.js'), 'utf8');
  chk(!/catch \(e\) \{\s*\}/.test(src), 'T52: estimate.js be tuščio catch (klaida registruojama)');

  /* ---------- T71: tinkavimas pagal sienos medžiagą ---------- */
  const t71 = await pg.evaluate((HELP) => {
    eval(HELP);
    const grid = (struct, part) => mk('T71', [0], [['r1', 0, 'bedroom', R(0, 0, 400, 400)], ['r2', 0, 'bedroom', R(400, 0, 800, 400)], ['r3', 0, 'bedroom', R(0, 400, 400, 800)], ['r4', 0, 'bedroom', R(400, 400, 800, 800)]],
      (p) => { p.exterior.structure = struct; p.exterior.partition = part; });
    const sap = (e) => +e.lines.filter((l) => l.id === 'SAP-01' && / – r1$/.test(l.name)).reduce((s, l) => s + l.qty, 0).toFixed(2);
    const eA = N.estimate(grid('SIE-01', 'SIE-05')), eB = N.estimate(grid('SIE-04', 'SIE-05')), eC = N.estimate(grid('SIE-01', 'SIE-06'));
    const lA = eA.lines.find((l) => l.id === 'SAP-01' && / – r1$/.test(l.name));
    return { mur_gk: sap(eA), med_gk: sap(eB), mur_mur: sap(eC), share: N.EST_RULES && N.EST_RULES.plasterShare, f: lA && lA.b && lA.b.f };
  }, HELP);
  chk(t71.share === 0.5, 'T71: prielaida – viena konstanta N.EST_RULES.plasterShare = 0,5', t71.share);
  chk(near(t71.mur_gk, 10.47), 'T71: 4 × 4 m kambarys, 2 mūrinės + 2 GK sienos – SAP-01 = 41,888 × ½ × 0,5 = 10,47 m² (grynasis kontūras, TK-103)', t71.mur_gk);
  chk(t71.med_gk === 0, 'T71: medinis karkasas + GK pertvaros – SAP-01 = 0 m²', t71.med_gk);
  chk(near(t71.mur_mur, 20.94), 'T71: mūrinės išorinės + mūrinės pertvaros SIE-06 – SAP-01 = 41,888 × 0,5 = 20,94 m² (grynasis kontūras, TK-103)', t71.mur_mur);
  chk(!/TODO/.test(t71.f || '') && /prielaida – tikslinama/.test(t71.f || ''), 'T71: pagrindimas su „prielaida – tikslinama“', t71.f);

  /* ---------- T47: sąramos angoms laikančiose vidinėse sienose ---------- */
  const t47 = await pg.evaluate((HELP) => {
    eval(HELP);
    const mkW = (door) => mk('T47', [0], [['a', 0, 'living', R(0, 0, 1000, 1000)]], (p) => {
      p.walls.push({ id: 'wb', level: 0, a: [500, 0], b: [500, 1000], t: 20 });
      if (door) p.openings.push({ id: 'od', level: 0, kind: 'door', type: 'int-flat', x: 500, y: 500, w: 90, h: 210, sill: 0, hinge: 'l', flip: false, color: '#f5f5f2', handle: 'lever' });
    });
    const p0 = mkW(false), p1 = mkW(true);
    const bear = N.levelGeom(p1, 0).walls.filter((w) => !w.ext && N.isBearingWall(w)).length;
    const att = N.levelGeom(p1, 0).openings.find((x) => x.o.id === 'od');
    const e0 = N.estimate(p0), e1 = N.estimate(p1), l1 = e1.lines.find((l) => l.id === 'SIE-07');
    return { bear, onWall: !!(att && att.wall && att.wall.id === 'wb'), s0: qty(e0, 'SIE-07'), s1: qty(e1, 'SIE-07'), f: l1 && l1.b && l1.b.f };
  }, HELP);
  chk(t47.bear === 1 && t47.onWall, 'T47: 20 cm vidinė siena – laikanti, durys pririštos prie jos', t47);
  chk(near(t47.s1 - t47.s0, 1.4), 'T47: 90 cm durys laikančioje vidinėje sienoje – sąramų SIE-07 +1,4 m', { be: t47.s0, su: t47.s1 });
  chk(/laikančiose vidinėse sienose/.test(t47.f || ''), 'T47: pagrindime vidinių laikančių sienų angos – atskirai', t47.f);

  /* ---------- T54: grindinio šildymo vamzdis žiniaraštyje ---------- */
  const t54 = await pg.evaluate((HELP) => {
    eval(HELP);
    const P = (U) => mk('T54', [0], [['a', 0, 'living', R(0, 0, 500, 1000)], ['b', 0, 'bedroom', R(500, 0, 1000, 1000)]], (p) => { p.exterior.foundation = 'PAM-02'; p.utilities = Object.assign({ water: 'city', sewer: 'city', solar: 0, recup: true }, U); });
    const pipe = (p) => { const e = N.estimate(p), x = N.BOM(p, e).filter((r) => /^Grindinio šildymo vamzdis/.test(r.name)); return { m: +x.reduce((s, r) => s + r.raw, 0).toFixed(1), grp: x.map((r) => r.group).join(','), pam: qty(e, 'PAM-02'), gri: qty(e, 'GRI-02') }; };
    return { aa: pipe(P({ heat: 'INZ-32' })), rad: pipe(P({ heat: 'INZ-02', emit: 'rad' })), aw: pipe(P({ heat: 'INZ-02' })) };
  }, HELP);
  chk(near(t54.aa.pam, 100) && t54.aa.m === 0, 'T54: 100 m² ŠPP + oras–oras (INZ-32) – grindinio vamzdžio 0 m', t54.aa);
  chk(t54.rad.m === 0, 'T54: ŠPP + radiatoriai – grindinio vamzdžio 0 m', t54.rad);
  chk(near(t54.aw.m, 670, 0.11) && t54.aw.gri === 0 && t54.aw.grp === 'Inžinerija', 'T54: ŠPP + oras–vanduo (grindinis) – 6,7 × 100 = 670 m, vieną kartą, inžinerijos grupėje', t54.aw);

  await b.close(); srv.close();
  chk(!errs.length, 'puslapyje be klaidų', errs.slice(0, 3));
  out.forEach((r) => console.log((r.ok ? 'OK   ' : 'KLAIDA ') + r.name + (r.info ? ' — ' + r.info : '')));
  const bad = out.filter((r) => !r.ok).length;
  console.log(`\nTIKSLUMAS sąmata: ${out.length - bad}/${out.length} patikrų`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
