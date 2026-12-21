/* TIKSLUMAS (TK radiniai, antra banga): virtuvės modulių kainos, pamatų betonas žiniaraštyje, žemės darbai ir atraminės sienelės.
   Kontroliniai skaičiavimai su iš anksto žinomu (rankiniu) atsakymu:
   TK-258  Virtuvės moduliai be KAT eilutės (B90, W45, U30, U45, U90, užpildas) nebeturi „būsimų“ KAT-VIR numerių, kurie kataloge
           užimti kitų prekių (KAT-VIR-068 – fasadai 450 €/m). B90 = round(KAT-VIR-009 115 € × 1,12) + 25 € montavimas = 154 €.
           Statinė patikra: kiekvieno kitchen.js modulio dalys – KAT-VIR eilutės vnt. vienetais, spintelių / technikos pogrupiai, spintelės
           plotis pavadinime = modulio plotis; kitchen.js nėra „kat:“ rezervacijų. Etalonas l-virtuve: virtuvė 6 792 €, baldai ir įranga 8 656,75 €.
   TK-107  Pamatų modelio betonas: siena 0,40 × (−20 − pado altitudė − 30 cm pado) + padas 0,70 × 0,30 (padas skaičiuojamas kartą).
           Lygus sklypas, 10 × 10 m ašimis, sienos 40 cm: padas −170 (−45 − 120 įšalas → −165 → −170), L = 40 m,
           0,40 × 1,20 + 0,21 = 0,69 m³/m → 27,6 m³. Etalonas l-istriza: 42,243 × 0,69 = 29,15 m³.
   TK-106  Medžiagų žiniaraščio „Betonas C25/30“ juostiniams pamatams = pamatų modelio betonas (ne norma 0,36 m³/m): 27,6 ir 29,15 m³;
           su 20 cm laikančia vidine siena 10 m (tipinis skerspjūvis, padas −150, plotis 0,20, padas 0,50): + laisvas ilgis 9,6 m (10 − 2 × 0,20 – TK-101: tarp išorinių sienų paviršių) × (0,20 × 1,00 + 0,15) = +3,36 m³.
   TK-260  Likusio sklypo veja = sklypas 750 − užstatymas (išorinis kontūras 10,4 × 8,4 = 87,36) − dangos 106 = 556,64 m² (programa – sveikais m²).
   TK-261  Iškasa šlaite be namo pėdsako (etalonas sklypas, analitiškai): 1280·∫₋₁₄₀⁸⁵⁰ dz − 1040·∫₋₂₀⁸²⁰ dz + šlaiteliai = 14,738 m³.
   TK-262  Po namu su juostiniais pamatais žemė virš grindų pagrindo −45 cm nukasama: 10,4 × ∫₋₂₀⁸²⁰ (81 − 0,06·y) dy = 49,795 m³;
           APL-ZEM-01 (paruošiamieji; B8 – buvo PAM-04) = 14,738 + 49,795 = 64,53 m³; poliams (PAM-03) žemė po namu nekeičiama – 0.
   TK-263  Atraminių sienelių ilgis iki interpoliuoto slenksčio (dz = 30 cm ties y = 350): 12,8 + 2 × 4,9 = 22,6 m;
           plotas su 0,3 m pagrindu 12,8 × 0,894 + 2 × ∫₋₁₄₀³⁵⁰ (dz + 30) dy = 18,76 m².
   Greitis: žemės darbų skaičiavimas (≤ 25 cm langeliai) etalone sklypas < 250 ms.
   Paleidimas: node tests/tikslumas-zinarastis.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const PDIR = path.join(__dirname, 'golden', 'projects');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = [];
const near = (a, b, tol) => typeof a === 'number' && Math.abs(a - b) <= tol;
const rel = (a, b, r) => typeof a === 'number' && Math.abs(a - b) <= Math.abs(b) * r;
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
const proj = (id) => JSON.parse(fs.readFileSync(path.join(PDIR, id + '.json'), 'utf8'));

// Statinė patikra be naršyklės: kitchen.js neberezervuoja KAT-VIR numerių
const kSrc = fs.readFileSync(path.join(root, 'js', 'kitchen.js'), 'utf8');
chk(!/\bkat:\s*'\d+'/.test(kSrc), 'TK-258: kitchen.js moduliuose nėra „kat:“ (būsimų KAT-VIR numerių) rezervacijų');

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.estimate && N.BOM && N.Kitchen && N.Terrain && window.KAT_DATA, null, { timeout: 60000 });

  /* ---------- TK-258: virtuvės moduliai × KAT ---------- */
  const k = await pg.evaluate(() => {
    const rows = {}; KAT_DATA.rows.forEach((r) => (rows[r[0]] = { sub: r[2], name: r[3], price: +r[10], unit: r[11] }));
    const CAB = ['Apatinės spintelės', 'Viršutinės spintelės', 'Aukštos spintelės'], OK_SUB = CAB.concat(['Buitinė technika']);
    const bad = [];
    Object.values(N.Kitchen.MODS).forEach((M) => {
      if (M.kat && rows['KAT-VIR-' + M.kat]) bad.push(`${M.code}: kat ${M.kat} = ${rows['KAT-VIR-' + M.kat].name}`);
      (M.parts || []).forEach((n) => {
        const r = rows['KAT-VIR-' + n];
        if (!r) return bad.push(`${M.code}: nėra KAT-VIR-${n}`);
        if (r.unit !== 'vnt.') bad.push(`${M.code}: KAT-VIR-${n} vienetas ${r.unit}`);
        if (!OK_SUB.includes(r.sub)) bad.push(`${M.code}: KAT-VIR-${n} pogrupis ${r.sub}`);
        const w = (r.name.match(/(\d+) cm/) || [])[1];
        if (CAB.includes(r.sub) && w && +w !== M.w) bad.push(`${M.code} (${M.w} cm): KAT-VIR-${n} ${r.name}`);
      });
      const P = N.PRICES['KM-' + M.code];
      if (!P || (P.parts || []).some((id) => !(M.ids || []).includes(id))) bad.push(`${M.code}: N.PRICES dalys ≠ modulio dalys`);
    });
    const pr = (c) => { const P = N.PRICES['KM-' + c]; return P ? P.m + P.d : null; };
    return { bad, n: Object.keys(N.Kitchen.MODS).length, b90: pr('B90'), k009: rows['KAT-VIR-009'].price, b90src: N.PRICES['KM-B90'].src,
      u30: pr('U30'), w45: pr('W45'), u45: pr('U45'), k020: rows['KAT-VIR-020'].price, k022: rows['KAT-VIR-022'].price, k019: rows['KAT-VIR-019'].price, k040: rows['KAT-VIR-040'].price };
  });
  chk(k.n >= 30 && !k.bad.length, `TK-258: ${k.n} modulių – dalys tik vnt. spintelių / technikos KAT-VIR eilutės, plotis sutampa, kodų susidūrimų nėra`, k.bad.slice(0, 5));
  chk(k.k009 === 115 && k.b90 === 154 && k.b90src === 'est', 'TK-258: B90 = round(115 × 1,12) + 25 = 154 € (įvertis, ne fasadų eilutė 450 €/m)', { b90: k.b90, src: k.b90src });
  chk(k.u30 === Math.round(k.k020 * 0.85) + 25 && k.u45 === Math.round((k.k020 + k.k022) / 2) + 25 && k.w45 === k.k040 + Math.round(k.k019 * 0.85) + 45,
    'TK-258: U30, U45, W45 – parametriniai įverčiai (ne KAT-VIR-069…071 fasadai)', { u30: k.u30, u45: k.u45, w45: k.w45 });

  const kv = await pg.evaluate((json) => {
    N.App.setProject(N.normalize(json), true);
    const p = N.App.p, E = N.estimate(p), kit = p.rooms.find((r) => r.id === 'v0kit');
    const ids = new Set(p.items.filter((it) => it.kg === 'v0kit' && it.km !== 'stool').map((it) => it.id));
    const est = E.lines.filter((l) => l.stage === 'furniture' && l.b && l.b.el.some((e) => ids.has(e.id))).reduce((s, l) => s + l.t, 0);
    return { sum: N.Kitchen.summary(p, kit).sum, est, furn: E.stages.find((s) => s.key === 'furniture').cost };
  }, proj('l-virtuve'));
  chk(near(kv.sum, 6792 * 1.1, 0.5), 'TK-258: l-virtuve virtuvė (planuotojas) = 6 792 € × 1,1 (rinka +10 %, 2026-12-20) = 7 471 € (buvo 7 113)', kv.sum);
  chk(near(kv.est, kv.sum, 0.01), 'TK-258: viena kaina – sąmatos virtuvės eilutės = planuotojo suma', kv);
  chk(near(kv.furn, 8656.75 * 1.1, 0.5), 'TK-258: l-virtuve baldai ir įranga = 8 656,75 € × 1,1 (rinka +10 %) = 9 522 € (buvo 8 977,75)', kv.furn);

  /* ---------- TK-107 / TK-106: pamatų betonas ---------- */
  const fd = await pg.evaluate(() => {
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const mk = (inner) => {
      const p = N.newProject('Pamatai');
      p.levels = [{ idx: 0, height: 280, slab: 30 }];
      p.rooms.push({ id: 'a', level: 0, type: 'living', name: 'a', pts: R(0, 0, 500, 1000) }, { id: 'b', level: 0, type: 'bedroom', name: 'b', pts: R(500, 0, 1000, 1000) });
      if (inner) p.walls.push({ id: 'wb', level: 0, a: [500, 0], b: [500, 1000], t: 20 });
      p.exterior.foundation = 'PAM-01';
      return N.normalize(p);
    };
    const one = (p) => { const E = N.estimate(p), F = N.Terrain.foundation(p), c = N.BOM(p, E).find((x) => x.name === 'Betonas C25/30'); return { L: F.L, base: F.baseMin, base0: F.base0, conc: F.concrete, bom: c ? c.raw : null, pam: E.lines.filter((l) => l.id === 'PAM-01').map((l) => [l.qty, l.mult]) }; };
    return { a: one(mk(false)), b: one(mk(true)) };
  });
  chk(near(fd.a.L, 40, 0.01) && fd.a.base === -170, 'TK-107: 10 × 10 m lygiame sklype – L = 40 m, padas −170', fd.a);
  chk(near(fd.a.conc, 27.6, 0.01), 'TK-107: pamatų modelio betonas 40 × (0,40 × 1,20 + 0,70 × 0,30) = 27,6 m³ (buvo 32,4 – padas du kartus)', fd.a.conc);
  chk(near(fd.a.bom, 27.6, 0.01), 'TK-106: žiniaraščio betonas = pamatų modelio 27,6 m³ (buvo 0,36 × 46,2 = 16,6)', fd.a.bom);
  chk(near(fd.b.bom - fd.a.bom, 3.36, 0.02), 'TK-106: + 10 m (ašimis) laikanti 20 cm vidinė siena – laisvas ilgis 9,6 m (TK-101) × (0,20 × 1,00 + 0,50 × 0,30) = +3,36 m³', { su: fd.b.bom, be: fd.a.bom, pam: fd.b.pam });

  const li = await pg.evaluate((json) => {
    N.App.setProject(N.normalize(json), true);
    const p = N.App.p, E = N.estimate(p), F = N.Terrain.foundation(p);
    return { conc: F.concrete, bom: N.BOM(p, E).find((x) => x.name === 'Betonas C25/30').raw };
  }, proj('l-istriza'));
  chk(rel(li.conc, 29.15, 0.002), 'TK-107: l-istriza pamatų modelio betonas = 42,243 × 0,69 = 29,15 m³ (buvo 34,22)', li.conc);
  chk(near(li.bom, li.conc, 0.01), 'TK-106: l-istriza žiniaraščio betonas = pamatų modelio 29,15 m³ (buvo 17,53)', li);

  /* ---------- TK-260…263: sklypas ---------- */
  const sk = await pg.evaluate((json) => {
    N.App.setProject(N.normalize(json), true);
    const p = N.App.p;
    const I = N.Terrain.info(p); I.ew = null; I.rw = null;
    const t0 = performance.now(); const ew = N.Terrain.earthworks(p); const ms = performance.now() - t0;
    const E = N.estimate(p), ws = N.Terrain.wallSummary(p);
    const lawn = N.Core.site.derive(p).objs.find((o) => o.ref === 'lawn-rest');
    const lawnL = E.lines.filter((l) => l.name === 'Likusio sklypo veja' && l.unit === 'm²').reduce((s, l) => s + l.qty, 0);
    const pam04 = E.lines.filter((l) => l.stage === 'prep' && l.id === 'APL-ZEM-01').reduce((s, l) => s + l.qty, 0);
    // poliai: žemė po namu nekeičiama
    const q = JSON.parse(JSON.stringify(json)); q.exterior = Object.assign({}, q.exterior, { foundation: 'PAM-03' });
    const p3 = N.normalize(q); const ew3 = N.Terrain.earthworks(p3);
    return { ms, cut: ew.cut, fill: ew.fill, house: ew.house, cutAll: ew.cutAll, pam04, L: ws.L, A: ws.A, lawn: lawn && lawn.q ? lawn.q.area : null, lawnL, foot: N.Core.areas(p).footprint, house3: ew3.house, cut3: ew3.cut };
  }, proj('sklypas'));
  chk(near(sk.foot, 87.36, 0.01) && near(sk.lawn, 556.64, 0.5) && sk.lawnL === sk.lawn, 'TK-260: likusio sklypo veja = 750 − 87,36 − 106 = 556,64 → 557 m² (buvo 564, atimtas ašių plotas 80)', { lawn: sk.lawn, eilute: sk.lawnL, foot: sk.foot });
  chk(rel(sk.cut, 14.738, 0.005), 'TK-261: iškasa šlaite be namo pėdsako = 14,738 m³ analitiškai (buvo 17,93 – 50 cm tinklelis)', sk.cut);
  chk(near(sk.fill, 0, 0.05), 'TK-261: užpylimo nėra (aikštelė tik žeminama)', sk.fill);
  // savininko sprendimas 2026-12-20 (D3-B): Terrain.earthworks house.cut – jau be augalinio sluoksnio (jį nuima PAR-04), house.topsoil – atmestas tūris
  // 10,4 × 8,4 m × 0,25 m (gylis visur ≥ 31,8 cm); kartu – visa iškasa iki −45 cm
  chk(rel(sk.house.cut + sk.house.topsoil, 49.795, 0.002) && near(sk.house.fill, 0, 0.01), 'TK-262: po namu (juostiniai) nukasama iki −45 cm: 10,4 × ∫(81 − 0,06y) = 49,795 m³ (buvo 0)', sk.house);
  chk(rel(sk.house.topsoil, 10.4 * 8.4 * 0.25, 0.002), 'D3 B: augalinis sluoksnis po namu 10,4 × 8,4 × 0,25 = 21,84 m³ atimtas iš iškasos po namu', sk.house);
  chk(rel(sk.pam04, 64.53 - 10.4 * 8.4 * 0.25, 0.005), 'TK-261/262 + D3 B (savininko sprendimas 2026-12-20: augalinis gruntas po namu – 0,25 m): iškasa paruošiamuosiuose = 14,74 + 49,80 − 87,36 × 0,25 = 42,69 m³ (buvo 17,9; sluoksnis – tame pačiame išorinio kontūro plote kaip iškasa)', sk.pam04);
  chk(near(sk.house3.cut, 0, 0.001) && rel(sk.cut3, 14.738, 0.005), 'TK-262: poliams (PAM-03) žemė po namu nekeičiama – 0 m³', { house: sk.house3, cut: sk.cut3 });
  chk(near(sk.L, 22.6, 0.05), 'TK-263: atraminių sienelių ilgis 12,8 + 2 × 4,9 = 22,6 m (buvo 23,2)', sk.L);
  chk(rel(sk.A, 18.764, 0.005), 'TK-263: atraminių sienelių plotas 18,76 m² (buvo 19,1)', sk.A);
  chk(sk.ms < 250, `žemės darbų skaičiavimo greitis ${Math.round(sk.ms)} ms < 250 ms`, sk.ms);

  await b.close(); srv.close();
  chk(!errs.length, 'puslapyje be klaidų', errs.slice(0, 3));
  out.forEach((r) => console.log((r.ok ? 'OK   ' : 'KLAIDA ') + r.name + (r.info ? ' — ' + r.info : '')));
  const bad = out.filter((r) => !r.ok).length;
  console.log(`\nTIKSLUMAS žiniaraštis: ${out.length - bad}/${out.length} patikrų`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
