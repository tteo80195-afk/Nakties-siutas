/* TIKSLUMAS: konstrukcijų ir normų patikrų tikslumas (T44, T75, T46, T67, T68, T70, T69 – ChatGPT / tyrėjo radiniai).
   Kiekvienam radiniui – kontrolinis projektas per N.* ir rankinis (iš anksto apskaičiuotas) atsakymas:
   T44 4 × 4 m, perdanga 15 cm − 80 mm grindų sluoksniai = 70 mm < 150 mm (mažiausia PER-01 eilutė) → 1 radinys „Netinkamas konstrukcinis storis“;
   T75 perdanga be jokių atramų (laikančių sienų sąrašas tuščias) → radinys „Perdanga neturi atramų“, ne tylus praleidimas;
   T46 barnhouse 13,1 × 13,1 m (ašimis), 45°: gegnės horizontalus tarpatramis = 13,1 / 2 + 0,20 (pusė 40 cm sienos) = 6,75 m
       (karnizas 5 cm – geometrijoje ir konstrukcijoje tas pats) > 6,4 m (roofgeo.js RAFTER_TABLE) → įspėjimas „str-rafter“;
   T67 16,6 × 7 m, viena perdanga be vidinių laikančių sienų: trumpesnė kryptis 7,0 − 0,4 = 6,6 m ≤ 7,2 m, ilgesnė 16,2 m > 7,2 m →
       informacinis radinys „Nepatikrinta: perdangos klojimo kryptis nenurodyta – priimta trumpesnė (6,6 m)“ (unverified: true);
   T68 miegamasis 2,80 m ašimis tarp dviejų 40 cm išorinių sienų → grynasis plotis 2,80 − 2 × 0,20 = 2,40 m < 2,6 m → „Siaura patalpa“;
   T70 lauko durys tik 2 aukšte → klaida „Nėra įėjimo į namą“ (antro aukšto durys nuo žemės nepasiekiamos);
   T69 pastato aukštis – viena funkcija iš stogo geometrijos: barnhouse 13,1 m, 45° – 3,10 + 0,10 / cos 45° + 6,75 + 0,45 = 10,44 m
       (N.Norms.buildingHeight = siteReg().ridge); vienšlaičio kraštinė 10° → 60° – aukštis keičiasi, abu skaičiai sutampa.
   Paleidimas: node tests/tikslumas-konstrukcijos.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = [];
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
const near = (a, b, tol = 0.011) => typeof a === 'number' && Math.abs(a - b) <= tol;

// bendri kontroliniai projektai (puslapyje)
const LIB = `
  window.TK = {
    R: (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]],
    mk(w, d, o = {}) {
      const p = N.newProject('Tikslumas');
      p.rooms.push({ id: 'a', level: 0, type: o.type || 'living', name: o.name || 'A', pts: TK.R(0, 0, w, d) });
      if (o.roof) Object.assign(p.roof, o.roof);
      return N.normalize(p);
    },
    bump(p) { p._rev = (p._rev || 0) + 1; return p; },
  };`;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.Struct && N.Core && N.Core.Structure && N.RoofGeo && N.Norms && N.STRUCT_RULES, null, { timeout: 30000 });
  await pg.evaluate(LIB);

  /* ---------- T44: konstrukcinis storis < lentelės minimumo ---------- */
  const t44 = await pg.evaluate(() => {
    const p = TK.mk(400, 400);
    N.getLevel(p, 0).slab = 15; TK.bump(p);
    const F = N.Struct.check(p);
    const q = TK.mk(400, 400); // 30 cm − 80 mm = 220 mm – tinkama
    const min = N.STRUCT_RULES.slab.rows.filter((r) => r.type === 'PER-01').sort((a, b) => a.tMm - b.tMm)[0].tMm;
    return { n: F.length, codes: F.map((f) => f.code), sev: F[0] && F[0].severity, title: F[0] && F[0].title, val: F[0] && F[0].val, lim: F[0] && F[0].lim, min, ok: N.Struct.check(q).length,
      sd: (N.Core.Structure.slabsD ? N.Core.Structure.slabsD(p) : []).filter((d) => d.kind === 'top').map((d) => ({ ok: d.ok, thin: d.thin, tMm: d.tMm })),
      norms: N.Norms.check(p).filter((f) => f.code === 'str-thick').length, row: N.Core.Structure.slabRow('PER-01', 70), auto: (() => { try { return N.Core.Structure.auto(p).length; } catch (e) { return 'klaida: ' + e.message; } })() };
  });
  chk(t44.min === 150 && t44.n === 1 && t44.codes[0] === 'str-thick' && t44.sev === 'klaida' && /^Netinkamas konstrukcinis storis/.test(t44.title) && t44.val === '70 mm' && t44.lim === '≥ 150 mm',
    'T44: 4 × 4 m, perdanga 15 cm − 80 mm = 70 mm < 150 mm → 1 klaida „Netinkamas konstrukcinis storis“', t44);
  chk(t44.ok === 0 && t44.norms === 1 && t44.row === null && t44.auto === 0 && t44.sd.length === 1 && t44.sd[0].ok === false && t44.sd[0].thin === true && t44.sd[0].tMm === 70,
    'T44: 30 cm perdanga – 0 radinių; radinys normų sąraše; slabRow(70 mm) = null; slabsD – ok: false (thin); generatoriaus auto() nelūžta', t44);

  /* ---------- T75: perdanga be atramų ---------- */
  const t75 = await pg.evaluate(() => {
    const p = TK.mk(1000, 700);
    const bw0 = N.bearingWalls(p, 0).length, ext0 = N.levelGeom(p, 0).walls.filter((w) => w.ext).length;
    const orig = N.bearingWalls;
    let F;
    try { N.bearingWalls = () => []; TK.bump(p); F = N.Struct.check(p); } finally { N.bearingWalls = orig; }
    TK.bump(p);
    const back = N.Struct.check(p).filter((f) => f.code === 'str-nosupport').length;
    return { bw0, ext0, n: F.filter((f) => f.code === 'str-nosupport').length, f: F.filter((f) => f.code === 'str-nosupport').map((f) => ({ sev: f.severity, title: f.title, level: f.level })), back, codes: F.map((f) => f.code) };
  });
  chk(t75.bw0 === 4 && t75.ext0 === 4, 'T75: išorinės sienos visada laikančios (N.isBearingWall: ext) – 10 × 7 m aukšte 4 atramos', t75);
  chk(t75.n === 1 && t75.f[0].sev === 'klaida' && /^Perdanga neturi atramų/.test(t75.f[0].title) && t75.back === 0, 'T75: be jokių laikančių sienų → 1 klaida „Perdanga neturi atramų“ (ne tylus praleidimas); su sienomis – 0', t75);

  /* ---------- T67: klojimo kryptis nenurodyta – priimta trumpesnė ---------- */
  const t67 = await pg.evaluate(() => {
    const p = TK.mk(1660, 700);
    const F = N.Struct.check(p), D = F.filter((f) => f.code === 'str-dir');
    const q = TK.mk(1000, 700); // 9,6 ir 6,6 m: ilgesnė 9,6 > 7,2 – taip pat prielaida
    const s = TK.mk(700, 700); // 6,6 × 6,6 m – abi kryptys ≤ 7,2 → radinio nėra
    const big = TK.mk(1660, 1000); // trumpesnė 9,6 > 7,2 → tarpatramio įspėjimas (ne prielaida)
    const Fb = N.Struct.check(big);
    return { n: D.length, all: F.map((f) => f.code), title: D[0] && D[0].title, text: D[0] && D[0].text, unv: D[0] && D[0].unverified, sev: D[0] && D[0].severity,
      q: N.Struct.check(q).filter((f) => f.code === 'str-dir').map((f) => f.title), s: N.Struct.check(s).length, big: Fb.map((f) => f.code),
      norms: N.Norms.check(p).filter((f) => f.code === 'str-dir').length, rule: (N.Norms.checklist ? N.Norms.checklist(p) : []).filter((c) => c.codes.includes('str-dir')).map((c) => c.state)[0], ruleS: (N.Norms.checklist ? N.Norms.checklist(s) : []).filter((c) => c.codes.includes('str-dir')).map((c) => c.state)[0], warn: F.filter((f) => f.severity !== 'patarimas').length };
  });
  chk(t67.n === 1 && t67.title === 'Nepatikrinta: perdangos klojimo kryptis nenurodyta – priimta trumpesnė (6,6 m)' && t67.unv === true && t67.sev === 'patarimas' && /16,2 m/.test(t67.text) && t67.warn === 0,
    'T67: 16,6 × 7 m – „Nepatikrinta: … priimta trumpesnė (6,6 m)“ (unverified, kita kryptimi 16,2 m > 7,2 m), įspėjimų 0', t67);
  chk(t67.q.length === 1 && /\(6,6 m\)$/.test(t67.q[0]) && t67.s === 0 && t67.big.includes('str-span') && !t67.big.includes('str-dir') && t67.norms === 1,
    'T67: 10 × 7 m – prielaida; 7 × 7 m – nieko; 16,6 × 10 m – tik tarpatramio įspėjimas; radinys normų sąraše', t67);
  chk(t67.rule === 'nepatikrinta' && t67.ruleS === 'atitinka', 'T67: normų taisyklė „Konstrukcijos“ – „Nepatikrinta“ (ne „Atitinka“), kai yra tik unverified radinys; 7 × 7 m – „Atitinka“', { rule: t67.rule, ruleS: t67.ruleS });

  /* ---------- T46: barnhouse gegnių tarpatramis – tikras geometrijos karnizas ---------- */
  const t46 = await pg.evaluate(() => {
    const p = TK.mk(1310, 1310, { roof: { type: 'barn', pitch: 45 } }); // p.roof.overhang = 50 (numatytasis), barnhouse geometrijoje – 5 cm
    const r = N.RoofGeo.structure(p).roofs[0];
    let x0 = Infinity; N.RoofGeo.model(p).roofs[0].faces.forEach((f) => f.pts.forEach((q) => { x0 = Math.min(x0, q[0]); }));
    const F = N.Struct.check(p).filter((f) => f.code === 'str-rafter');
    const q = TK.mk(1200, 1200, { roof: { type: 'barn', pitch: 45 } }); // 6,0 + 0,2 = 6,2 m ≤ 6,4 → be įspėjimo
    const rq = N.RoofGeo.structure(q).roofs[0];
    return { ovR: p.roof.overhang, ov: r.ov, eave: x0, span: r.spanMax / 100, support: r.sec.support, n: F.length, title: F[0] && F[0].title, text: F[0] && F[0].text,
      norms: N.Norms.check(p).filter((f) => f.code === 'str-rafter').length, qspan: rq.spanMax / 100, qn: N.Struct.check(q).filter((f) => f.code === 'str-rafter').length };
  });
  chk(t46.ovR === 50 && t46.ov === 5 && near(t46.eave, -25, 0.01) && near(t46.span, 6.75) && t46.support === true,
    'T46: barnhouse 13,1 × 13,1 m, 45° – karnizas 5 cm (geometrijoje x = −0,20 − 0,05 m), tarpatramis 13,1/2 + 0,20 = 6,75 m (buvo 6,30 m su R.overhang 50 cm)', t46);
  chk(t46.n === 1 && t46.title === 'Gegnių tarpatramis 6,75 m > 6,4 m – patikrinti konstruktoriui' && /75×225/.test(t46.text) && t46.norms === 1 && near(t46.qspan, 6.2) && t46.qn === 0,
    'T46: įspėjimas „Gegnių tarpatramis 6,75 m > 6,4 m“ (normų sąraše); 12 × 12 m – 6,20 m, be įspėjimo', t46);

  /* ---------- T68: grynasis plotis – pagal grynąjį kontūrą ---------- */
  const t68 = await pg.evaluate(() => {
    const W = (p, id) => N.Norms.check(p).filter((f) => f.code === 'width' && f.roomId === id).map((f) => f.val);
    // a) miegamasis 2,80 × 4,00 m ašimis – visos sienos išorinės (40 cm): 2,80 − 2 × 0,20 = 2,40 m
    const a = TK.mk(280, 400, { type: 'bedroom', name: 'Miegamasis' });
    // b) miegamasis tarp dviejų patalpų (12 cm pertvaros abiejose pusėse): 2,80 − 2 × 0,06 = 2,68 m ≥ 2,6
    const pb = N.newProject('b');
    [['l', 'living', 0, 400], ['m', 'bedroom', 400, 680], ['k', 'office', 680, 1080]].forEach(([id, type, x0, x1]) => pb.rooms.push({ id, level: 0, type, name: id, pts: TK.R(x0, 0, x1, 400) }));
    const b2 = N.normalize(pb);
    // c) viena pusė išorinė, kita – pertvara: 2,80 − 0,20 − 0,06 = 2,54 m
    const pc = N.newProject('c');
    [['m', 'bedroom', 0, 280], ['l', 'living', 280, 700]].forEach(([id, type, x0, x1]) => pc.rooms.push({ id, level: 0, type, name: id, pts: TK.R(x0, 0, x1, 400) }));
    const c = N.normalize(pc);
    const bb = (p, id) => { const q = N.Core.areas.netPolygon(p, p.rooms.find((r) => r.id === id)); const g = N.G.bbox(q); return Math.min(g.w, g.h); };
    return { a: W(a, 'a'), aw: bb(a, 'a'), b: W(b2, 'm'), bw: bb(b2, 'm'), c: W(c, 'm'), cw: bb(c, 'm'), lim: N.Norms.RULES.minWidth.bedroom };
  });
  chk(t68.lim === 260 && near(t68.aw, 240, 0.5) && t68.a.length === 1 && t68.a[0] === '~2,4 m', 'T68: miegamasis 2,80 m ašimis tarp 40 cm išorinių sienų – grynasis 2,40 m < 2,6 m → „Siaura patalpa“ (buvo 2,68 m, be įspėjimo)', t68);
  chk(near(t68.bw, 268, 0.5) && t68.b.length === 0 && near(t68.cw, 254, 0.5) && t68.c.length === 1 && t68.c[0] === '~2,5 m', 'T68: tarp pertvarų 2,68 m – gerai; išorinė + pertvara 2,54 m – įspėjimas', t68);

  /* ---------- T70: įėjimas – lauko durys, pasiekiamos nuo žemės ---------- */
  const t70 = await pg.evaluate(() => {
    const two = (doorLevel) => {
      const p = N.newProject('T70');
      p.levels.push({ idx: 1, height: 270, slab: 30 });
      p.rooms.push({ id: 'h', level: 0, type: 'hall', name: 'Prieškambaris', pts: TK.R(0, 0, 1000, 800) });
      p.rooms.push({ id: 'm', level: 1, type: 'bedroom', name: 'Miegamasis', pts: TK.R(0, 0, 1000, 800) });
      p.openings.push({ id: 'd1', level: doorLevel, kind: 'door', type: 'ext-steel', x: 500, y: 800, w: 100, h: 210, sill: 0, hinge: 'l', flip: false });
      return N.normalize(p);
    };
    const E = (p) => N.Norms.check(p).filter((f) => f.code === 'entrance').map((f) => ({ sev: f.severity, title: f.title, text: f.text }));
    return { up: E(two(1)), ground: E(two(0)) };
  });
  chk(t70.up.length === 1 && t70.up[0].sev === 'klaida' && t70.up[0].title === 'Nėra įėjimo į namą' && /lauko durys yra tik 2 aukšte – jos nėra įėjimas į namą/.test(t70.up[0].text), 'T70: lauko durys tik 2 aukšte → klaida „Nėra įėjimo į namą“ (buvo – laikoma įėjimu)', t70);
  chk(t70.ground.length === 0, 'T70: tos pačios durys 1 aukšte – įėjimas yra', t70);

  /* ---------- T69: viena pastato aukščio funkcija (stogo geometrija + reljefas) ---------- */
  const t69 = await pg.evaluate(() => {
    const HB = (p) => N.Norms.buildingHeight(p) / 100, SR = (p) => N.Norms.siteReg(p).ridge;
    const barn = TK.mk(1310, 1310, { roof: { type: 'barn', pitch: 45 } });
    const shed = () => TK.mk(1000, 800, { roof: { type: 'shed', pitch: 10, overhang: 0 } });
    const s0 = shed(), s1 = shed();
    const eN = N.RoofGeo.edges(s1).find((e) => e.dir === 'N'); // žemoji (šlaito) kraštinė
    N.RoofGeo.setEdge(s1.roof, eN, { mode: 'slope', pitch: 60 }); TK.bump(s1);
    let top = -Infinity; N.RoofGeo.model(s1).roofs.forEach((r) => (r.faces || []).forEach((f) => f.pts.forEach((q) => { top = Math.max(top, q[2]); })));
    return { barnHB: HB(barn), barnSR: SR(barn), s0HB: HB(s0), s0SR: SR(s0), s1HB: HB(s1), s1SR: SR(s1), s1top: (top + 45) / 100,
      height8: N.Norms.check(s1).filter((f) => f.code === 'height8').map((f) => f.text) };
  });
  // rankinis: barnhouse – grindys ±0, aukštas 2,80 + perdanga 0,30 = 3,10 m; stogo sluoksnis 0,10 / cos 45° = 0,141 m;
  // kraigas virš sienos išorės: (13,1 / 2 + 0,20) · tan 45° = 6,75 m; žemė −0,45 m (numatytasis reljefas) → 10,44 m
  chk(near(t69.barnHB, 3.10 + 0.10 / Math.cos(Math.PI / 4) + 6.75 + 0.45) && near(t69.barnSR, t69.barnHB, 0.001),
    'T69: barnhouse 13,1 m, 45° – buildingHeight = siteReg().ridge = 10,44 m (buvo 10,20 ir 10,44 m)', t69);
  chk(near(t69.s0HB, t69.s0SR, 0.001) && near(t69.s1HB, t69.s1SR, 0.001) && near(t69.s1HB, t69.s1top, 0.001) && t69.s1HB > t69.s0HB + 10 && t69.height8.length === 1 && /18,5 m/.test(t69.height8[0]),
    'T69: vienšlaitis 10°, šlaito kraštinė 10° → 60° – aukštis keičiasi (5,21 → 18,46 m), abu skaičiai sutampa su stogo geometrija; „Aukštas namas“ – 18,5 m', t69);

  /* ---------- TK-601: žemesnio aukšto kolona po aukštesnio aukšto sija – ne dviguba ---------- */
  // 12 × 10 m dviaukštis be vidinių sienų: abiem perdangoms – „sija su kolonomis“ (HEB200, 2 kolonos ties x ≈ 4,07 ir 7,93 m).
  // Rankinis: 2 kolonų vietos kiekviename aukšte → KOL-01 1 a. 2 vnt. (buvo 4: antra kolona tame pačiame taške), 2 a. 2 vnt.
  const tk601 = await pg.evaluate(() => {
    const p = N.newProject('TK-601');
    p.levels = [{ idx: 0, height: 280, slab: 30 }, { idx: 1, height: 280, slab: 30 }];
    p.rooms.push({ id: 'a', level: 0, type: 'living', name: 'A', pts: TK.R(0, 0, 1200, 1000) }, { id: 'b', level: 1, type: 'living', name: 'B', pts: TK.R(0, 0, 1200, 1000) });
    const q = N.normalize(p), CS = N.Core.Structure;
    for (let k = 0; k < 3; k++) { TK.bump(q); const F = N.Struct.check(q).filter((f) => f.code === 'str-span'); if (!F.length) break; CS.applyOps(q, CS.proposals(q, F[0]).find((x) => x.k === 'col').ops); }
    TK.bump(q);
    const kol = {}; N.estimate(q).lines.filter((l) => l.id === 'KOL-01').forEach((l) => { kol[l.level] = (kol[l.level] || 0) + l.qty; });
    const c0 = CS.allCols(q).filter((c) => c.level === 0), uniq = new Set(c0.map((c) => Math.round(c.x) + ',' + Math.round(c.y)));
    return { kol, n0: c0.length, uniq: uniq.size, span: N.Struct.check(q).filter((f) => f.code === 'str-span').length };
  });
  chk(tk601.kol[0] === 2 && tk601.kol[1] === 2 && tk601.n0 === tk601.uniq && tk601.span === 0, 'TK-601: 12 × 10 m dviaukštis, 2 × „sija su kolonomis“ – KOL-01 1 a. 2 vnt. (buvo 4 – dvi kolonos tame pačiame taške), 2 a. 2 vnt.', tk601);

  /* ---------- TK-602: sijos parinkimas įvertina krovinio plotį > 5 m ---------- */
  // T34 atvejis 16,6 × 10 m, pasiūlymas b): 2 sijos per 9,6 m, krovinio plotis 16,6 / 3 = 5,53 m > 5 m (lentelės prielaida) →
  // reikalingas tarpatramis 9,6 × √(5,53 / 5) = 10,1 m > 9,8 m (HEB400) → HEB450 (rankinis: L = 9,8 m, Ireq(L/250) = 62 673 cm⁴ > 57 680 HEB400).
  const tk602 = await pg.evaluate(() => {
    const R = TK.R, p = N.newProject('TK-602');
    [['r1', R(0, 0, 700, 420)], ['r2', R(700, 0, 1180, 420)], ['r3', R(1180, 0, 1660, 420)], ['r4', R(0, 420, 1660, 570)], ['r5', R(0, 570, 500, 1000)], ['r6', R(500, 570, 900, 1000)], ['r7', R(900, 570, 1660, 1000)]]
      .forEach(([id, pts]) => p.rooms.push({ id, level: 0, type: 'bedroom', name: id, pts }));
    const q = N.normalize(p), F = N.Struct.check(q).find((f) => f.code === 'str-span');
    const pr = N.Core.Structure.proposals(q, F).find((x) => x.k === 'beam');
    const bs = pr ? pr.ops.supports.filter((s) => s.kind === 'beam') : [];
    // naudotojo sija HEB400 su krovinio pločiu 5,53 m – radinys „per silpnas“; su 4,5 m – ne
    const w = N.normalize(N.newProject('w')); w.rooms.push({ id: 'a', level: 0, type: 'living', name: 'a', pts: R(0, 0, 1000, 1000) }); const ww = N.normalize(w);
    ww.supports = [{ id: 's1', kind: 'beam', level: 0, a: [500, 0], b: [500, 1000], product: 'HEB400', slab: 'top', clear: 960, trib: 5.53 }]; TK.bump(ww);
    const weak = N.Struct.check(ww).filter((f) => f.code === 'str-beam').length;
    ww.supports[0].trib = 4.5; TK.bump(ww);
    return { n: bs.length, prod: bs.map((s) => s.product), trib: bs.map((s) => s.trib), weak, weak45: N.Struct.check(ww).filter((f) => f.code === 'str-beam').length };
  });
  chk(tk602.n === 2 && tk602.prod.every((x) => x === 'HEB450') && tk602.trib.every((x) => Math.abs(x - 5.53) < 0.01) && tk602.weak === 1 && tk602.weak45 === 0,
    'TK-602: T34 atvejo b) – 2 × HEB450 (buvo HEB400; krovinio plotis 5,53 m > 5 m); HEB400 su 5,53 m – „per silpnas“, su 4,5 m – ne', tk602);

  await b.close(); srv.close();
  const bad = out.filter((x) => !x.ok);
  out.forEach((x) => console.log((x.ok ? 'OK   ' : 'FAIL ') + x.name + (x.ok ? '' : '\n      ' + x.info)));
  if (errs.length) console.log('Klaidos puslapyje:', errs.slice(0, 5));
  console.log(`TIKSLUMAS konstrukcijos: ${out.length - bad.length}/${out.length}`);
  process.exit(bad.length || errs.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
