/* TIKSLUMAS: konstrukcijų patikros tikslumas – nepriklausomi rankiniai skaičiavimai (TK-6xx).
   Rankinė dalis – tests/etalonai/_konstrukcijos-ranka.js (Node, be app/ kodo): kontrolinių namų aprašai, formulės, profilių lentelė.
   Kontroliniai namai (7): k1 stačiakampis 10 × 8 su laikančia vidine siena; k2 16,6 × 10 be vidinių laikančių (T34); k3 L forma;
   k4 dviaukštis su poslinkiu (str-offset); k5 dviaukštis su sijomis ir kolonomis (p.supports); k6 medinė perdanga PER-02; k7 plokščias stogas.
   Kiekvienam (rankiniu būdu ir programa – N.Core.Structure / N.Struct / N.estimate):
     1) perdangų laukai: laisvas tarpatramis tarp atramų paviršių (trumpesne kryptimi), didžiausias, lentelės riba, laukų skaičius;
     2) laikančios sienos (išorinės, ≥ 15 cm, wallProps.bearing / senas p.bearing) ir PAM-01 = išorinis ašinis perimetras + laikančios vidinės;
     3) programos siūlomos sijos (b, c, perduodančioji): krovinio plotis, M = qL²/8, Wreq = M/fyd, Ireq (L/250) → mažiausias tinkamas HEB;
        programos profilis turi būti ne silpnesnis (W ir I) už rankinį;
     4) kolonos: sijos atramos reakcija + kolonos virš → N_Ed ≤ N_b,Rd (□100×100×5, klupumas);
     5) sąramos SIE-07 = Σ (anga + 0,5 m); didelės angos (> 2,4 m) laikančiose sienose.
   Nukrypimas > 1 % kiekiuose arba nesaugus parinkimas – radinys TK-6xx. Ištaisyti radiniai tikrinami griežtai; aprašyti (neištaisyti) –
   žyma known (rodomi ataskaitoje, testo neužlaužia). Visos prielaidos – H.PRIELAIDOS („prielaida – tikslina konstruktorius“).
   Paleidimas: node tests/tikslumas-konstrukcijos-etalonai.js   Ataskaita: docs/reports/konstrukcijos-etalonai.md ir .json */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const H = require('./etalonai/_konstrukcijos-ranka.js');
const root = path.join(__dirname, '..', 'app');
const REP = process.env.REP || path.join(__dirname, '..', 'docs', 'reports');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const nf = (v, d = 2) => (v == null || !isFinite(v) ? String(v) : (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('lt-LT', { maximumFractionDigits: d }));

/** Radiniai (TK-6xx): A – nesaugu ar kiekis klaidingas, B – modelio ar duomenų neatitikimas, C – pastaba. */
const RADINIAI = [
  ['TK-601', 'A', 'ištaisyta', 'Dviaukštis su „sija su kolonomis“ abiem perdangoms: 1 a. tame pačiame taške – dvi kolonos (KOL-01 1 a. 4 → 2 vnt., k5). Esanti kolona dabar tęsiasi (core/structure.js colAt).'],
  ['TK-602', 'A', 'ištaisyta', 'Sijų lentelė numato krovinio plotį ≤ 5 m, programa jo netikrino: k2 b) 2 sijos per 9,6 m, krovinio plotis 5,53 m – HEB400 (Ireq L/250 62 673 > 57 680 cm⁴, 109 %) → HEB450. Reikalingas tarpatramis × √(b / 5); krovinio plotis įrašomas sijai (trib), naudojamas ir „Sijos profilis per silpnas“ radinyje.'],
  ['TK-603', 'A', 'ištaisyta', 'Kolona buvo visada □100×100×5, apkrova netikrinta: k5 1 a. kolona laiko 2 sijas – N_Ed ≈ 463 kN > N_b,Rd 418 kN (□100, S355). Dabar N_Ed = Σ sijų atramų reakcijų (krovinio plotis × tarpatramis × (γG·g + γQ·q), tolydžios sijos koeficientas) šiame ir aukštesniuose aukštuose + savasis svoris; kolona parenkama iš lentelės □100 … □200 (EN 10210-2, kreivė a, Lcr = aukštas + perdanga, S355): k5 1 a. → □120×120×6,3 (N_b,Rd 740 kN), 2 a. – □100×100×5. KOL-01 kaina × masės santykis; jei netinka net didžiausia – radinys „Kolonos apkrova viršija lentelę“ (str-col).'],
  ['TK-604', 'A/B', 'ištaisyta', 'Perduodančioji sija buvo parenkama kaip perdangos sija × 1,15. Dabar apkrova = siena × aukštis (vidinė – storis × 18 kN/m³) + jos nešama viršutinė perdanga ir aukštesni aukštai + žemesnė perdanga, jei pagal trumpesnės krypties prielaidą remiasi į siją; profilis – lengviausias sijų lentelės HEB, kurio Wpl ir Iy (EN 10365) pakanka (S355, L/250). k4: g = 53,05, q = 28 kN/m (= rankiniam) → HEB360 (S355: M 70 %, įlinkis 93 %). Plieno klasė visur S355 – kaip medžiagų žiniaraštyje (lt-konstrukcijos.json steel).'],
  ['TK-605', 'B', 'ištaisyta', 'Angos > 2,4 m laikančiose sienose buvo SIE-07 kaip 1 m angai. Dabar – radinys „Didelė anga laikančioje sienoje – reikia plieninės sąramos/sijos (patikrinti konstruktoriui)“ (str-bigopen) su apkrova, M_Ed, Wreq, Ireq ir siūlomu HEB (arba IPE), o sąmatoje – SIJ-01 (anga + 0,5 m, daugiklis pagal masę) vietoj SIE-07 tai angai. k1: 2,5 m durys vidinėje laikančioje – M_Ed 53,6 kNm → HEB140 (rankinis 52,6 kNm, ≥ HEB140); 3,0 m HST išorinėje po karnizu – 25,9 kNm → HEB120 (rankinis 22,6 kNm, ≥ HEB120).'],
  ['TK-606', 'B', 'aprašyta', 'Sijų lentelės maxSpanCm neatitinka nurodytų prielaidų (S355, L/300, 7 kN/m², 5 m): esant 5 m krovinio pločiui ir rankinėms prielaidoms (7,5 kN/m² + savasis svoris, L = laisvas + 0,2 m, L/250) įlinkis 104–110 %, pagal pačios lentelės L/300 – ~105 %. Lentelę kalibruoti (≈ −5 %) arba tikrinti pagal Iy ir Wpl – konstruktoriui.'],
  ['TK-607', 'B', 'aprašyta', 'Plokščio stogo plokštė: tarpatramio riba imama iš kanalinių plokščių eilutės (7,2 m), o sąmatoje ji – monolitinė g/b (betonas 100 %, armatūra 90 kg/m³). Monolitinei 220 mm vienkryptei laisvai atremtai plokštei l/d ≈ 22 → ~4,3 m (LST EN 1992-1-1 7.4.2). Suderinti tipą.'],
  ['TK-608', 'B', 'aprašyta', 'PER-02 eilutė 200 mm → 4,0 m: C24 50×200 kas 40 cm (details.js) wfin = 116 % L/300 (q 2,0) – 134 % (q 2,5); stiprumas – 68–79 %. Tikslinti eilutę (~3,6–3,8 m) arba sijos plotį 75 mm.'],
  ['TK-609', 'C', 'aprašyta', 'Sija, kurios galas – ant vidinės laikančios sienos, baigiasi sienos ašyje: atrama 6 cm (12 cm siena, k6) ar 10 cm (20,5 cm) < 20 cm (beam.bearingCm); ilgis sąmatoje – ašinis.'],
  ['TK-610', 'C', 'aprašyta', 'L formos kampe (k3) pertvara lauko pakraštyje (y = 7 m) nesiūloma padaryti laikančia (kandidatė turi kirsti lauką), nors tai pigiausias sprendimas.'],
  ['TK-611', 'C', 'aprašyta', '„Laikanti siena be atramos apačioje“ reikšmė 7,0 m – sienos ašinis ilgis; nesuremta dalis tarp išorinių sienų paviršių – 6,6 m (k4). Sąmatos kiekiams įtakos neturi.'],
];
const LIEKA = [
  'Apkrovų, plieno klasės (S235 ar S355), įlinkio ribos ir perdangos klojimo krypties prielaidas patvirtina konstruktorius; programa jų nenurodo modelyje.',
  'Kolonų, perduodančiųjų sijų ir sąramų didelėms angoms parinkimas – programos įvertis (TK-603…605): apkrovų kelią, plieno klasę S355, padinius pamatus po sunkesnėmis kolonomis (0,8 × 0,8 m – nepriklausomai nuo apkrovos), mūro atramas po sijomis ir šoninį klupumą tikrina konstruktorius.',
  'Sijų lentelės kalibravimas arba skaičiavimas pagal Iy ir Wpl (TK-606); plokščio stogo plokštės tipas (TK-607); PER-02 eilutės (TK-608).',
  'Šoninis klupumas, šlytis, vietinis gniuždymas atramose, mūro atramų laikomoji galia po sijomis – netikrinta.',
];

/** Naršyklėje: namas iš aprašo → programos dydžiai. */
function progOf(B) {
  const p0 = N.newProject(B.id);
  p0.levels = B.levels.map((i) => ({ idx: i, height: 280, slab: 30 }));
  B.rooms.forEach(([id, li, type, pts]) => p0.rooms.push({ id, level: li, type, name: id, pts }));
  if (B.roof) Object.assign(p0.roof, B.roof);
  if (B.slabType) p0.exterior.slabType = B.slabType;
  if (B.legacy) p0.bearing = B.legacy; // senas formatas – migracija į wallProps (core/migrate.js)
  (B.openings || []).forEach((o, i) => p0.openings.push(Object.assign({ id: 'o' + i, hinge: 'l', flip: false }, o)));
  const p = N.normalize(p0), CS = N.Core.Structure;
  const onL = (ln, li) => N.levelGeom(p, li).walls.filter((w) => !w.ext && N.onBearLine(ln, w));
  (B.asm || []).forEach((ln) => onL(ln, ln.level).forEach((w) => CS.keysOf(w).forEach((k) => N.Core.walls.setProps(p, k, { asm: ln.asm }))));
  (B.flag || []).forEach((ln) => onL(ln, ln.level).forEach((w) => CS.setBearing(p, CS.keysOf(w), true)));
  p._rev = (p._rev || 0) + 1;
  const S = (s) => ({ id: s.id, kind: s.kind, level: s.level, a: s.a, b: s.b, x: s.x, y: s.y, product: s.product, clear: s.clear, slab: s.slab, beam: s.beam, under: s.under, trib: s.trib, wl: s.wl });
  const applied = [], CSd = (q) => CS.slabsD(q).map((d) => ({ kind: d.kind, li: d.li, code: d.code, maxSpan: d.maxSpan, limit: d.limit, bays: d.bays, ok: d.ok }));
  const before = B.applyCol ? { slabs: CSd(p), F: N.Struct.check(p).map((f) => ({ code: f.code, level: f.level, kind: f.bay ? f.bay.kind : null })) } : null;
  if (B.applyCol) for (let k = 0; k < 4; k++) {
    p._rev++;
    const F = N.Struct.check(p).filter((f) => f.code === 'str-span');
    if (!F.length) break;
    const c = CS.proposals(p, F[0]).find((x) => x.k === 'col');
    if (!c) break;
    CS.applyOps(p, c.ops); applied.push(c.label);
  }
  p._rev++;
  const bw = {};
  B.levels.forEach((li) => { const W = N.bearingWalls(p, li); bw[li] = { ext: W.filter((w) => w.ext).reduce((s, w) => s + N.G.dist(w.a, w.b), 0) / 100, int: W.filter((w) => !w.ext).reduce((s, w) => s + N.G.dist(w.a, w.b), 0) / 100, t: W.filter((w) => !w.ext).map((w) => w.t) }; });
  const F = N.Struct.check(p);
  const E = N.estimate(p);
  const line = (re, name) => E.lines.filter((l) => re.test(l.id) && (!name || name.test(l.name || ''))).map((l) => ({ id: l.id, qty: l.qty, mult: l.mult, level: l.level, name: l.name }));
  const slabs = CS.slabsD(p).map((d) => ({ kind: d.kind, li: d.li, code: d.code, maxSpan: d.maxSpan, limit: d.limit, bays: d.bays, ok: d.ok, area: d.area }));
  // TK-603: pasiūlymo kolonų profilis ir apkrova – kopijoje su pasiūlymo atramomis
  const withCols = (q, sup) => { const c = Object.assign({}, q, { supports: (q.supports || []).concat(sup), _rev: (q._rev || 0) + 1000 }), L = CS.colLoads(c); return sup.map((s) => Object.assign(S(s), s.kind === 'column' && L.get(s.id) ? { row: L.get(s.id).row.id, N: L.get(s.id).N } : {})); };
  const props = F.filter((f) => f.code === 'str-span').map((f) => ({ val: f.val, li: f.level, kind: f.bay.kind, props: CS.proposals(p, f).map((x) => ({ k: x.k, label: x.label, sup: withCols(p, x.ops.supports || []) })) }));
  const off = F.filter((f) => f.code === 'str-offset').map((f) => { const o = CS.offsetFix(p, f); return { val: f.val, fix: o && { k: o.k, sup: (o.ops.supports || []).map(S) } }; });
  // didelės angos laikančiose sienose: ar programa jas kuo nors išskiria (radinys, kita eilutė ar sija)
  const big = [];
  const BO = CS.bigOpenings ? CS.bigOpenings(p) : [];
  B.levels.forEach((li) => N.levelGeom(p, li).openings.forEach((x) => { if (x.wall && N.isBearingWall(x.wall) && x.o.w > 240) { const q = BO.find((y) => y.o.id === x.o.id); big.push({ id: x.o.id, w: x.o.w, ext: !!x.wall.ext, flagged: F.filter((f) => (f.els || []).some((e) => e.k === 'opening' && e.id === x.o.id)).map((f) => f.code), sec: q && q.heb ? q.heb.id : null, alt: q && q.ipe ? q.ipe.id : null, M: q ? q.need.M : null }); } }));
  const CL = CS.colLoads ? CS.colLoads(p) : new Map(), cols = (p.supports || []).filter((s) => s.kind === 'column').map((s) => Object.assign(S(s), CL.get(s.id) ? { row: CL.get(s.id).row.id, N: CL.get(s.id).N } : {}));
  const rows = (N.STRUCT_RULES.beam.rows || []).filter((r) => r.mat === 'steel').map((r) => ({ id: r.id, kgm: r.kgm, hMm: r.hMm, maxSpanCm: r.maxSpanCm }));
  return { before, bw, codes: F.map((f) => f.code), F: F.map((f) => ({ code: f.code, level: f.level, val: f.val, kind: f.bay ? f.bay.kind : null, dirNote: /Prielaida: perdangos klojimo kryptis/.test(f.text || '') })), slabs, props, off, applied,
    pam: line(/^PAM-01$/, /^Juostiniai/), sie07: line(/^SIE-07$/), sij: line(/^SIJ-/, /^Sija /), sijO: line(/^SIJ-/, /virš angos/), kol: line(/^KOL-/), sup: (p.supports || []).map(S), cols, big, rows, fy: (N.STRUCT_RULES.steel || {}).fy || 235, grade: (N.STRUCT_RULES.steel || {}).grade || 'S235' };
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.Core && N.Core.Structure && N.Struct && N.STRUCT_RULES && N.Core.walls, null, { timeout: 30000 });
  await pg.evaluate('window.__progOf = ' + progOf.toString());

  const rows = []; // {h, k, label, hand, prog, unit, dev, st, tk, f}
  const add = (h, k, label, hand, prog, o = {}) => {
    let dev = null, pass;
    if (typeof hand === 'number' && typeof prog === 'number') { dev = hand === 0 ? (prog === 0 ? 0 : Infinity) : (prog - hand) / Math.abs(hand); pass = Math.abs(prog - hand) <= (o.abs || 0) + 1e-9 || Math.abs(dev) <= (o.tol == null ? 0.01 : o.tol) + 1e-9; }
    else pass = o.pass != null ? !!o.pass : JSON.stringify(hand) === JSON.stringify(prog);
    if (o.pass != null) pass = !!o.pass;
    rows.push({ h, k, label, hand, prog, unit: o.unit || '', dev, st: pass ? 'ok' : o.known ? 'known' : 'bad', tk: o.tk || '', f: o.f || '' });
  };
  const P = {};
  for (const h of H.HOUSES) P[h.id] = await pg.evaluate((B) => window.__progOf(B), h.build);

  const col235 = H.column(H.K.storeyCm), col355 = H.column(H.K.storeyCm, H.SHS100, 355);
  const beamRows = [];
  /** Viena programos sija → rankinis patikrinimas ir eilutės. */
  const doBeam = (h, tag, bm, sup, house, o = {}) => {
    const cols = sup.filter((s) => s.kind === 'column' && s.beam === bm.id);
    const kind = bm.slab === 'wall' ? 'mid' : bm.slab, type = bm.slab === 'roof' ? 'PER-01' : house.build.slabType || 'PER-01';
    const others = sup.filter((s) => s.kind === 'beam' && s.level === bm.level);
    const C = H.checkBeam(house, bm, cols, others, kind, type, o.line);
    const C355 = H.checkBeam(house, bm, cols, others, kind, type, o.line, 355);
    const u = C.util;
    const hp = H.prof(C.minHEB), pp = H.prof(bm.product);
    beamRows.push({ h: h.id, tag, product: bm.product, clear: bm.clear, L: C.L, b: C.b, spans: C.spans, qd: u.qd, M: u.M, Wreq: u.Wreq, Ireq: u.Ireq, minHEB: C.minHEB, lightest: C.lightest, safe: C.safe, safe355: C355.safe, um: u.m, ud: u.d, min355: C355.minHEB, cols: cols.length, reac: C.reac });
    const S3 = o.fy === 355; // TK-604: perduodančioji sija – tikrinama programos plieno klase (S355, kaip medžiagų žiniaraštyje)
    const hp3 = S3 ? H.prof(C355.minHEB) : hp;
    add(h.id, 'beam:' + tag, `${tag}: sija ${bm.product} (laisvas ${nf(bm.clear / 100)} m, L = ${nf(C.L / 100)} m, krovinio plotis ${nf(C.b)} m) – ar ne silpnesnė už rankinį HEB${S3 ? ' (S355)' : ''}`,
      `${S3 ? C355.minHEB : C.minHEB} (${nf(hp3 && hp3.kg, 1)} kg/m)`, `${bm.product} (${nf(pp && pp.kg, 1)} kg/m)`,
      { pass: S3 ? C355.safe : C.safe, known: o.known, tk: o.tk, f: `qd = ${nf(u.qd, 1)} kN/m, M = ${nf(u.M, 1)} kNm, Wreq = ${nf(u.Wreq, 0)} cm³ (${bm.product} – ${nf(u.m * 100, 0)} %), Ireq(L/250) = ${nf(u.Ireq, 0)} cm⁴ (${nf(u.d * 100, 0)} %); lengviausias tinkamas – ${C.lightest}; S235 – ${C.safe ? 'tinka' : 'netinka'} (min. ${C.minHEB}); S355 – ${C355.safe ? 'tinka' : 'netinka'} (min. ${C355.minHEB}, M ${nf(C355.util.m * 100, 0)} %, įlinkis ${nf(C355.util.d * 100, 0)} %)` });
    return C;
  };

  for (const h of H.HOUSES) {
    const p = P[h.id], hd = h.hand;
    /* 1. Perdangų laukai (k5 – prieš pritaikant sijas ir po) */
    const slabChecks = (list, st, pre) => list.forEach((s) => {
      const d = st.slabs.find((x) => x.li === s.li && x.kind === s.kind), p = { F: st.F };
      const nm = `${pre}${s.kind === 'mid' ? 'tarpaukštinė' : s.kind === 'roof' ? 'plokščio stogo plokštė' : 'lubų perdanga'} virš ${s.li + 1} a.`;
      add(h.id, 'span', `${nm}: didžiausias laisvas tarpatramis (tarp paviršių, trumpesne kryptimi)`, H.r2(s.max), d ? d.maxSpan : null, { unit: 'cm', abs: 0.5, f: s.f });
      add(h.id, 'lim', `${nm}: lentelės riba (${s.type}, ${300 - 80} mm)`, s.lim, d ? d.limit : null, { unit: 'cm' });
      add(h.id, 'bays', `${nm}: laukų virš ribos (radinių „Tarpatramis“)`, Math.min(1, s.bays), p.F.filter((f) => f.code === 'str-span' && f.level === s.li && f.kind === s.kind).length, { unit: 'vnt.' }); // S5 (2026-12-21): vienai perdangai – vienas tarpatramio pranešimas
      add(h.id, 'bays-d', `${nm}: slabsD laukų skaičius (= radinių)`, s.bays, d ? d.bays : null, { unit: 'vnt.' });
      add(h.id, 'dir', `${nm}: „Nepatikrinta: klojimo kryptis“ (trumpesnė ≤ ribos, kita > ribos)`, s.dir, p.F.some((f) => (f.code === 'str-dir' || (f.code === 'str-span' && f.dirNote)) && f.level === s.li)); // S5: su viršijančiu lauku prielaida – to paties pranešimo tekste
    });
    if (hd.slabs0) slabChecks(hd.slabs0, p.before, 'be sijų: ');
    slabChecks(hd.slabs, p, hd.slabs0 ? 'su sijomis: ' : '');
    /* 2. Laikančios sienos ir pamatai */
    Object.keys(hd.bearing).forEach((li) => {
      const hb = hd.bearing[li], pb = p.bw[li];
      add(h.id, 'bw-ext', `${+li + 1} a.: išorinių (laikančių) sienų ilgis ašimis`, hb.ext, pb.ext, { unit: 'm', f: hb.f });
      add(h.id, 'bw-int', `${+li + 1} a.: laikančių vidinių sienų ilgis`, hb.int, pb.int, { unit: 'm', f: hb.f });
    });
    add(h.id, 'pam', 'PAM-01 juostiniai pamatai', H.r2(hd.pam), p.pam.reduce((s, l) => s + l.qty, 0), { unit: 'm', f: hd.pamF });
    if (hd.sie07) add(h.id, 'sie07', 'SIE-07 sąramos Σ (anga + 0,5 m), angos ≤ 2,4 m', H.r2(hd.sie07), p.sie07.reduce((s, l) => s + l.qty, 0), { unit: 'm', f: hd.sie07F, tk: hd.lintSij ? 'TK-605' : '' });
    if (hd.lintSij) {
      add(h.id, 'sij-ang', 'SIJ-01 virš didelių angų: ilgiai (anga + 0,5 m)', hd.lintSij.map(H.r2).join(' + '), p.sijO.map((l) => H.r2(l.qty)).sort((a, c) => c - a).join(' + '), { tk: 'TK-605', f: 'kiekvienai angai > 2,4 m laikančioje sienoje – plieninė sija, ilgis kaip SIE-07' });
      add(h.id, 'lint-all', 'Sąramos ir sijos virš angų iš viso (SIE-07 + SIJ-01 virš angų)', H.r2(hd.lintAll), H.r2(p.sie07.reduce((s, l) => s + l.qty, 0) + p.sijO.reduce((s, l) => s + l.qty, 0)), { unit: 'm', tk: 'TK-605', f: hd.lintAllF });
    }
    /* 5. Didelės angos laikančiose sienose */
    (hd.big || []).forEach((x) => {
      // TK-605: programa turi pažymėti angą (str-bigopen) ir pasiūlyti profilį, kuris atlaiko RANKINĘ apkrovą programos plieno klase (S355)
      const L = H.lintel(x.w, x.b, x.ld, x.line), L3 = H.beam(x.w + 25, x.b, x.ld, x.line, p.fy), pb = p.big.find((q) => q.w === x.w);
      const okSec = !!(pb && pb.sec && L3.ok(pb.sec)), u3 = pb && pb.sec ? L3.util(pb.sec) : null;
      add(h.id, 'lintel', `anga ${nf(x.w / 100)} m – ${x.wall}: programa siūlo plieninę siją, ne silpnesnę už rankinę`, `taip (M = ${nf(L.M, 1)} kNm; S235 ≥ ${L.minHEB} / ${L.lightest}, ${p.grade} ≥ ${L3.minHEB} / ${L3.lightest})`,
        pb && pb.flagged.length ? `taip: ${pb.flagged.join(',')} – ${pb.sec}${pb.alt ? ' / ' + pb.alt : ''} (M = ${nf(pb.M, 1)} kNm)` : 'ne – SIE-07 kaip ir kitoms',
        { pass: !!(pb && pb.flagged.includes('str-bigopen')) && okSec, tk: 'TK-605', f: x.f + `; Wreq = ${nf(L.Wreq, 0)} cm³, Ireq = ${nf(L.Ireq, 0)} cm⁴ (S235)` + (u3 ? `; programos ${pb.sec} rankinei apkrovai (${p.grade}): M ${nf(u3.m * 100, 0)} %, įlinkis ${nf(u3.d * 100, 0)} %` : '') });
    });
    /* 3–4. Sijų pasiūlymai ir kolonos */
    p.props.forEach((pr, i) => pr.props.filter((x) => x.sup.length).forEach((x) => {
      x.sup.filter((s) => s.kind === 'beam').forEach((bm, j) => {
        const tag = `${x.k === 'col' ? 'c) sija su kolonomis' : 'b) sija'} ${j + 1}`;
        const C = doBeam(h, tag, bm, x.sup, h, { tk: 'TK-602' }); // TK-602 ištaisytas (krovinio plotis) – tikrinama griežtai
        // TK-603: programos parinkta kolona (pagal apkrovą) turi atlaikyti rankinę N_Ed (programos plieno klase)
        const pc = x.sup.filter((s) => s.kind === 'column' && s.beam === bm.id).sort((a, c) => a.x - c.x || a.y - c.y);
        C.reac.forEach((R, k) => { const c = pc[k] || {}, cap = H.column(H.K.storeyCm, H.COLS[c.row] || H.SHS100, p.fy), c235 = H.column(H.K.storeyCm, H.COLS[c.row] || H.SHS100);
          add(h.id, 'col', `${tag}: kolona ${k + 1} (${c.row || '–'}) – rankinė N_Ed ≤ N_b,Rd`, `${nf(R + 0.6, 1)} kN`, `${c.row}: N_b,Rd ${nf(cap.NbRd, 0)} kN (${p.grade}); programos N_Ed ${nf(c.N, 1)} kN`,
            { pass: !!c.row && R + 0.6 <= cap.NbRd, tk: 'TK-603', f: `reakcija ${H.CONT(C.reac.length).toString().replace('.', ',')} × qd × vid. tarpatramis + savasis 0,6 kN; ${p.grade} λ̄ = ${nf(cap.lam, 3)}, χ = ${nf(cap.chi, 3)}; S235 – ${nf(c235.NbRd, 0)} kN` }); });
      });
    }));
    if (hd.offset) {
      add(h.id, 'offset', 'str-offset: „Laikanti siena be atramos apačioje“ (radinių skaičius)', hd.offset.n, p.F.filter((f) => f.code === 'str-offset').length, { unit: 'vnt.', f: hd.offset.f });
      const o = p.off[0];
      if (o && o.fix) o.fix.sup.filter((s) => s.kind === 'beam').forEach((bm) => {
        // TK-604: programos linijinė apkrova = rankinei (siena + 2 a. lubos + 1 a. perdanga), parinkimas – programos plieno klase
        const tl = hd.transfer, hg = tl.line.g + H.AREA[tl.type].g * tl.b, hq = tl.line.q + H.AREA[tl.type].q * tl.b;
        add(h.id, 'wl-g', 'perduodančioji sija: nuolatinė linijinė apkrova gk (be savojo svorio)', H.r2(hg), H.r2((bm.wl || {}).g || 0), { unit: 'kN/m', tk: 'TK-604', f: tl.f });
        add(h.id, 'wl-q', 'perduodančioji sija: kintamoji linijinė apkrova qk', H.r2(hq), H.r2((bm.wl || {}).q || 0), { unit: 'kN/m', tk: 'TK-604', f: tl.f });
        doBeam(h, 'perduodančioji sija', bm, o.fix.sup, h, { line: tl.line, tk: 'TK-604', fy: p.fy });
      });
      else add(h.id, 'offset-fix', 'str-offset: programa siūlo perduodančiąją siją', 'taip', 'ne', { pass: false });
    }
    if (h.build.applyCol) {
      // pritaikytos sijos ir kolonos (p.supports)
      const beams = p.sup.filter((s) => s.kind === 'beam');
      const reacAt = {}; // aukštas → xy → Σ reakcijų iš sijų tame ir aukštesniuose aukštuose
      beams.forEach((bm, j) => {
        const C = doBeam(h, `pritaikyta sija S-${j + 1} (${bm.level + 1} a.)`, bm, p.sup, h);
        const own = p.sup.filter((s) => s.kind === 'column' && s.beam === bm.id).sort((a, c) => a.x - c.x || a.y - c.y);
        own.forEach((c, k) => { for (let l = bm.level; l >= 0; l--) { const xy = Math.round(c.x / 10) + ',' + Math.round(c.y / 10), key = l + ':' + xy; reacAt[key] = (reacAt[key] || { n: 0, R: 0, l, key: xy }); reacAt[key].R += C.reac[k] + 0.6 * (bm.level - l + 1); reacAt[key].n++; } });
        add(h.id, 'sij', `SIJ-01 S-${j + 1}: ilgis (laisvas ${nf(bm.clear / 100)} + 2 × 0,20 m atramos)`, H.r2(bm.clear / 100 + 0.4), (p.sij[j] || {}).qty, { unit: 'm' });
        add(h.id, 'sij-kg', `SIJ-01 S-${j + 1}: kg/m (daugiklis × 61,3)`, H.prof(bm.product).kg, H.r2(((p.sij[j] || {}).mult || 0) * 61.3), { unit: 'kg/m' });
      });
      h.build.levels.forEach((li) => {
        const locs = Object.values(reacAt).filter((q) => q.l === li);
        const kl = p.kol.filter((l) => l.level === li && /^KOL-01$/.test(l.id));
        kl.forEach((l) => { const pc = p.cols.find((c) => c.level === li) || {}; add(h.id, 'kol-kg', `KOL-01 ${li + 1} a.: kainos daugiklis = profilio masė ÷ 14,7 kg/m (□100×100×5)`, H.r2((H.COLS[pc.row] || H.SHS100).kg / 14.7), H.r2(l.mult || 1), { tk: 'TK-603', f: `${pc.row}: ${(H.COLS[pc.row] || H.SHS100).kg} kg/m (EN 10210-2)` }); });
        add(h.id, 'kol', `KOL-01 ${li + 1} a.: kolonų (fizinių vietų) skaičius`, hd.colLocations, p.kol.filter((l) => l.level === li).reduce((s, l) => s + l.qty, 0), { unit: 'vnt.', tk: 'TK-601',
          f: 'kiekvienoje vietoje – viena kolona per aukštą (žemesniame aukšte kolona tęsiasi po aukštesnio aukšto sija ir kartu laiko žemesniojo siją)' });
        locs.forEach((q, k) => {
          const pc = p.cols.find((c) => c.level === li && Math.round(c.x / 10) + ',' + Math.round(c.y / 10) === q.key) || {};
          const cap = H.column(H.K.storeyCm, H.COLS[pc.row] || H.SHS100, p.fy), c235 = H.column(H.K.storeyCm, H.COLS[pc.row] || H.SHS100);
          add(h.id, 'col-n', `${li + 1} a. kolona ${k + 1}: N_Ed (${q.n} ${q.n > 1 ? 'sijos' : 'sija'} + savasis svoris)`, H.r2(q.R), H.r2(pc.N || 0), { unit: 'kN', tk: 'TK-603', f: 'Σ sijų atramų reakcijų toje vietoje šiame ir aukštesniame aukšte (tolydžios sijos koeficientas × qd × vid. gretimų tarpatramių) + kolonų savasis svoris' });
          add(h.id, 'col', `${li + 1} a. kolona ${k + 1} (${pc.row || '–'}): rankinė N_Ed ≤ N_b,Rd`, `${nf(q.R, 1)} kN (□100×100×5: ${nf(col235.NbRd, 0)} kN S235 / ${nf(col355.NbRd, 0)} kN S355)`, `${pc.row}: N_b,Rd ${nf(cap.NbRd, 0)} kN (${p.grade})`,
            { pass: !!pc.row && q.R <= cap.NbRd, tk: 'TK-603', f: `${p.grade}: λ̄ = ${nf(cap.lam, 3)}, χ = ${nf(cap.chi, 3)}; S235 – ${nf(c235.NbRd, 0)} kN; rankinis: □120×120×6,3 ar didesnė, kai N_Ed > ${nf(col355.NbRd, 0)} kN` });
        });
      });
    }
  }
  /* Duomenys: programos sijų lentelės masė ir aukštis = EN 10365 */
  P.k1.rows.forEach((r) => { const q = H.prof(r.id); add('lentelė', 'prof', `${r.id}: kg/m ir h (lt-konstrukcijos.json = EN 10365)`, q ? `${q.kg} kg/m, ${q.h} mm` : '–', `${r.kgm} kg/m, ${r.hMm} mm`, { pass: !!q && Math.abs(q.kg - r.kgm) < 0.05 && q.h === r.hMm }); });
  /* Lentelės maxSpanCm – rankinis tikrinimas esant jos pačios krovinio pločiui 5 m (TK-606) */
  P.k1.rows.forEach((r) => { const B = H.beam(r.maxSpanCm + 2 * (H.K.bearCm / 2), 5, H.AREA['PER-01']), u = B.util(r.id); add('lentelė', 'tab', `${r.id}: tipinis tarpatramis ${nf(r.maxSpanCm / 100)} m, krovinio plotis 5 m`, `min. ${B.minHEB}`, r.id,
    { pass: B.ok(r.id), known: true, tk: 'TK-606', f: `M ${nf(u.m * 100, 0)} %, įlinkis L/250 ${nf(u.d * 100, 0)} % (S235, 7,5 kN/m² + savasis svoris, L = laisvas + 0,20 m)` }); });
  /* PER-02 lentelės eilutė 200 mm → 4,0 m: C24 50×200 kas 40 cm (TK-608) */
  { const J = H.joist(50, 200, 0.4, 410, H.AREA['PER-02']), J2 = H.joist(50, 200, 0.4, 410, { g: 1.0, q: 2.0 });
    add('lentelė', 'joist', 'PER-02 200 mm, 4,0 m: C24 50×200 kas 40 cm – wfin ≤ L/300', '≤ 100 %', `${nf(J.ud * 100, 0)} % (q 2,5) / ${nf(J2.ud * 100, 0)} % (q 2,0)`,
      { pass: J2.ud <= 1, known: true, tk: 'TK-608', f: `σ = ${nf(J.sig, 1)} ≤ ${nf(J.fmd, 1)} MPa (${nf(J.um * 100, 0)} %); wfin = ${nf(J.wfin, 1)} mm > L/300 = ${nf(J.wlim, 1)} mm (kdef 0,6, ψ2 0,3)` }); }

  /* Plokščio stogo plokštė: riba – kanalinių plokščių eilutė, o kiekiai – monolitinė g/b (TK-607) */
  { const S = H.rcSlab(25, 0.004, 190, 1.0), d7 = P.k7.slabs.find((x) => x.kind === 'roof');
    add('k7', 'roof-lim', 'plokščio stogo plokštė 220 mm (sąmatoje – monolitinė g/b, armatūra 90 kg/m³): tarpatramio riba', H.r2(S.Lcm), d7 ? d7.limit : null,
      { unit: 'cm', known: true, tk: 'TK-607', f: `LST EN 1992-1-1 7.4.2: C25/30, ρ = 0,4 %, K = 1,0 (vienkryptė, laisvai atremta), d = 190 mm → l/d = ${nf(S.ld, 1)} → ${nf(S.Lcm / 100, 2)} m; programa ima kanalinių plokščių eilutę 7,2 m` }); }

  await b.close(); srv.close();
  const bad = rows.filter((r) => r.st === 'bad'), known = rows.filter((r) => r.st === 'known');
  rows.forEach((r) => console.log((r.st === 'ok' ? 'OK    ' : r.st === 'known' ? 'ŽINOMA' : 'KLAIDA') + ` [${r.h}] ${r.label}: rankinis ${typeof r.hand === 'number' ? nf(r.hand) : r.hand} · programa ${typeof r.prog === 'number' ? nf(r.prog) : r.prog}${r.dev != null && r.dev !== 0 ? ` (${nf(r.dev * 100, 2)} %)` : ''}${r.tk ? ' ' + r.tk : ''}`));
  // ataskaita
  fs.mkdirSync(REP, { recursive: true });
  const md = ['# Konstrukcijų patikros tikslumas – rankiniai etalonai (TK-6xx)', '',
    'Sugeneruota: `node tests/tikslumas-konstrukcijos-etalonai.js`. Rankinė dalis – `tests/etalonai/_konstrukcijos-ranka.js` (be app/ kodo).', '',
    `Rezultatas: sutampa ${rows.length - bad.length - known.length}, žinomi radiniai ${known.length}, klaidos ${bad.length} (iš ${rows.length}).`, '',
    '## Radiniai', '', '| Nr. | Klasė | Būsena | Aprašas |', '|---|---|---|---|', ...RADINIAI.map((r) => `| ${r.join(' | ')} |`), '',
    '## Kas lieka konstruktoriui', '', ...LIEKA.map((s) => '- ' + s), '',
    '## Prielaidos (prielaida – tikslina konstruktorius)', '', ...H.PRIELAIDOS.map((s) => '- ' + s), '',
    '## Namai', '', ...H.HOUSES.map((h) => `- **${h.id}** – ${h.title}`), '',
    '## Palyginimas: namas × dydis', '', '| Namas | Dydis | Rankinis | Programa | % | Būsena | Radinys | Kaip skaičiuota |', '|---|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.h} | ${r.label} | ${typeof r.hand === 'number' ? nf(r.hand) + ' ' + r.unit : r.hand} | ${typeof r.prog === 'number' ? nf(r.prog) + ' ' + r.unit : r.prog} | ${r.dev != null ? nf(r.dev * 100, 2) : ''} | ${r.st === 'ok' ? 'sutampa' : r.st === 'known' ? 'žinomas radinys' : 'KLAIDA'} | ${r.tk} | ${String(r.f).replace(/\|/g, '/')} |`), '',
    '## Sijos (rankinis skaičiavimas)', '', '| Namas | Sija | Programa | Laisvas, m | L, m | Krovinio plotis, m | qd, kN/m | M, kNm | Wreq, cm³ | Ireq, cm⁴ | Min. HEB (S235) | Lengviausias | Programos profilis tinka S235 / S355 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...beamRows.map((x) => `| ${x.h} | ${x.tag} | ${x.product} | ${nf(x.clear / 100)} | ${nf(x.L / 100)} | ${nf(x.b)} | ${nf(x.qd, 1)} | ${nf(x.M, 1)} | ${nf(x.Wreq, 0)} | ${nf(x.Ireq, 0)} | ${x.minHEB} | ${x.lightest} | ${x.safe ? 'taip' : 'NE'} / ${x.safe355 ? 'taip' : 'NE'} (M ${nf(x.um * 100, 0)} %, įlinkis ${nf(x.ud * 100, 0)} %) |`), ''];
  fs.writeFileSync(path.join(REP, 'konstrukcijos-etalonai.md'), md.join('\n'));
  fs.writeFileSync(path.join(REP, 'konstrukcijos-etalonai.json'), JSON.stringify({ rows, beams: beamRows, radiniai: RADINIAI, lieka: LIEKA, prielaidos: H.PRIELAIDOS }, null, 1));
  if (errs.length) console.log('Klaidos puslapyje:', errs.slice(0, 5));
  console.log(`TIKSLUMAS konstrukcijų etalonai: sutampa ${rows.length - bad.length - known.length}, žinomi ${known.length}, klaidos ${bad.length} (iš ${rows.length})`);
  process.exit(bad.length || errs.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
