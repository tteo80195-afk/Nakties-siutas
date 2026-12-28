/* TIKSLUMAS: energinio naudingumo ir plotų radiniai TK-104, TK-108, TK-112, TK-256, TK-257 – kontroliniai projektai su rankiniu atsakymu.
   Projektai – N.newProject + N.normalize (koordinatės – sienų ašys, cm; išorinės sienos 40, pertvaros 12 cm, aukštas 2,80 m) ir
   etalonų projektai tests/golden/projects/*.json. Rankiniai atsakymai:
   TK-112  rūsys 6 × 8 m (x 0…600) po 1 a. 10 × 8 m: 1 a. dalis be rūsio 4 × 8 = 32 m² – grindys ant grunto U·0,6;
           pamatų mazgai: rūsio perimetras 28 m × Ψ 0,08 + 1 a. dalis be rūsio 4 + 8 + 4 = 16 m × Ψ 0,10 = 3,84 W/K (ilgis 44 m);
           grindų U·A = 48 × 0,12 × 0,4 + 32 × U(grindų) × 0,6. Etalonas rusys: grindys 5,21, Ψ·l 4,2, Henv 54,8 W/K.
   TK-104  10 × 10 m su nukirstu 3 × 3 m kampu (45°): ašių plotas 100 − 4,5 = 95,5 m²; stogo (šalto stogo perdangos) gaubtas = 95,5 × 1,1;
           etalonas l-istriza: 90,5 × 1,1 = 99,55 m².
   TK-256  etalonas mansarda: pastogės stogas = 10 × (2 × 1,5 × √2 + 5,0) − stoglangiai 2,18 = 90,24 m² (nuožulnos / cos 45°, sąvaros – plane).
   TK-257  šildomas plotas – visų šildomų patalpų grindų plotų suma pagal vidinius matmenis (STR 2.01.02:2016 7 priedo 3 p.) – su dalimis
           žemiau 1,6 m: mansarda 138,24 m²; tūris – pagal vidinius patalpų matmenis (7 priedo 4 p.): mansarda 360,12 m³ (po nuožulnomis).
           Dviaukštis 10 × 10 m su tiesiais laiptais 1,0 × 3,6 m: Ah = 92,16 + (92,16 − 3,6) = 180,72 m²; V = 2 × 92,16 × 2,8 = 516,10 m³
           (laiptų anga mažina grindų plotą, bet ne patalpos tūrį).
   TK-108  vidinė siena 25 cm (wallProps) – grynajame kontūre atimama pusė JOS storio 12,5 cm: 10 × 7 m namas, 25 cm siena x = 600:
           kairė patalpa (20…587,5) × (20…680) = 5,675 × 6,60 = 37,455 m²; dešinė (612,5…980) = 3,675 × 6,60 = 24,255 m²;
           etalonas du-aukstai-poslinkis: svetainė 37,455, virtuvė 11,907 m².
   Paleidimas: node tests/tikslumas-energija.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const ISO = require('./kokybe/iso13370.js');
const PDIR = path.join(__dirname, 'golden', 'projects');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = [];
const near = (a, b, tol = 0.051) => typeof a === 'number' && Math.abs(a - b) <= tol;
const rel = (a, b, r = 0.01) => typeof a === 'number' && Math.abs(a - b) <= Math.abs(b) * r;
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
const proj = (id) => JSON.parse(fs.readFileSync(path.join(PDIR, id + '.json'), 'utf8'));

const HELP = `
  var R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  var mk = (name, levels, rooms, more) => {
    const p = N.newProject(name);
    p.levels = levels.map((l) => Object.assign({ height: 280, slab: 30 }, typeof l === 'number' ? { idx: l } : l));
    rooms.forEach(([id, level, type, pts]) => p.rooms.push({ id, level, type, name: id, pts }));
    if (more) more(p);
    return N.normalize(p);
  };
  var stairs = (level, x, y) => ({ id: 'st' + level, level, cat: 'stairs-straight', x, y, rot: 0, color: '#c9a27a' });
  var load = (json) => N.normalize(JSON.parse(JSON.stringify(json)));
`;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.Norms && N.Core && N.Core.areas, null, { timeout: 60000 });

  /* ---------- TK-112: dalinis rūsys – 1 a. dalis be rūsio ant grunto ---------- */
  const t112 = await pg.evaluate(({ HELP, rus }) => {
    eval(HELP);
    const p = mk('TK-112', [{ idx: -1, height: 250 }, 0], [['s', -1, 'storage', R(0, 0, 600, 800)], ['a', 0, 'living', R(0, 0, 600, 800)], ['b', 0, 'bedroom', R(600, 0, 1000, 800)]]);
    const e = N.Norms.energy(p), r = N.Norms.energy(load(rus));
    /* nuo 4aa4a425 U – iš projekto sluoksnių (ISO 6946 / 13370): testui imami TIK sluoksniai, U skaičiuojamas tests/kokybe/iso13370.js */
    const lay = (q) => { if (!(N.Statyb && N.Statyb.uEnv)) return null; const C = N.Core.derive(q).constructions; const o = {}; for (const k of ['wall', 'roof', 'floor', 'base']) if (C[k]) o[k] = C[k].layers.map((l) => ({ name: l.name, t: l.t, lam: l.lam, frac: l.frac })); return o; };
    return { floor: e.el.floor.ua, uF: e.uFloor, fF: e.fF, len: e.el.edge.len, edge: e.el.edge.ua, floorA: e.el.floor.a, rFloor: r.el.floor.ua, rEdge: r.el.edge.ua, rHenv: r.Henv, rH: r.H, rKers: r.Kers, lay: lay(p), rLay: lay(load(rus)), rU: { wall: r.uWall, roof: r.uRoof, base: r.uBase }, w: p.settings.extWall / 100 };
  }, { HELP, rus: proj('rusys') });
  chk(near(t112.floorA, 48 + 32), 'TK-112: grindų gaubtas = rūsio 48 + 1 a. ant grunto 32 m² (ne grindys virš lauko)', t112.floorA);
  /* rūsys: aukštis 2,50 + perdanga 0,30; TK-112 rūsys 48 m², P 28 m, 1 a. ant grunto 32 m², P 16 m. rusys: rūsys 56 m² (P 30), ant grunto 40 m² (P 18) */
  const wantFloor = (L, a1, p1, a2, p2) => a1 * ISO.uFloor(L.floor, a1, p1, t112.w, ISO.depth(250, 30)) * 0.4 + a2 * ISO.uFloor(L.floor, a2, p2, t112.w, 0) * 0.6;
  const w112 = t112.lay ? wantFloor(t112.lay, 48, 28, 32, 16) : 48 * 0.12 * 0.4 + 32 * t112.uF * t112.fF;
  chk(near(t112.floor, w112, 0.01), 'TK-112: grindų U·A = rūsio 48 m² × U × 0,4 + 32 m² × U × 0,6 (U iš sluoksnių, ISO 13370)', [t112.floor, w112]);
  chk(near(t112.len, 44, 0.06), 'TK-112: pamatų mazgo ilgis = rūsio 28 + 1 a. dalies be rūsio 16 = 44 m', t112.len);
  chk(near(t112.edge, 28 * 0.08 + 16 * 0.1, 0.01), 'TK-112: pamatų Ψ·l = 28 × 0,08 + 16 × 0,10 = 3,84 W/K', t112.edge);
  /* rusys etalonas su sluoksnių U: grindys 5,18 (buvo 5,21 su lentelės U), Henv 54,58 (buvo 54,8: sienos −0,08, rūsio sienos −0,11, grindys −0,03).
     Kiekvienas U dar patikrinamas nepriklausomai iš sluoksnių. */
  const eR = t112.rLay ? { floor: wantFloor(t112.rLay, 56, 30, 40, 18), henv: 54.58 } : { floor: 5.21, henv: 54.8 };
  chk(near(t112.rFloor, eR.floor, 0.01) && near(t112.rEdge, 4.2, 0.01) && near(t112.rHenv, eR.henv, 0.05), `TK-112: etalonas rusys – grindys ${eR.floor.toFixed(2)}, Ψ·l 4,2, Henv ${eR.henv} W/K`, [t112.rFloor, t112.rEdge, t112.rHenv]);
  if (t112.rLay) {
    const L = t112.rLay, ind = { wall: ISO.uAir(L.wall, 0.13, 0.04), roof: ISO.uAir(L.roof, 0.10, 0.04), base: ISO.uBase(L.base, L.floor, t112.w, ISO.depth(250, 30)) };
    for (const k of ['wall', 'roof', 'base']) chk(rel(t112.rU[k], ind[k], 0.005), `TK-112: rusys U (${k}) = nepriklausomas skaičiavimas iš sluoksnių ±0,5 %`, [t112.rU[k], ind[k]]);
  }
  chk(rel(t112.rH, 70.12) && rel(t112.rKers, 2.11), 'TK-112: etalonas rusys – H 70,12 W/K, Kers 2,11', [t112.rH, t112.rKers]);

  /* ---------- TK-104: įstrižas kampas – stogo plotas iš daugiakampio ---------- */
  const t104 = await pg.evaluate(({ HELP, lis }) => {
    eval(HELP);
    const p = mk('TK-104', [0], [['a', 0, 'living', [[0, 0], [1000, 0], [1000, 700], [700, 1000], [0, 1000]]]]);
    const e = N.Norms.energy(p), r = N.Norms.energy(load(lis));
    const lq = N.Statyb && N.Statyb.uEnv ? N.Core.derive(load(lis)).constructions.roof.layers.map((l) => ({ name: l.name, t: l.t, lam: l.lam, frac: l.frac })) : null;
    return { roof: e.el.roof.a, pitched: !!(N.ROOF_TYPES[p.roof.type] || {}).pitched, lRoof: r.el.roof.a, lUA: r.el.roof.ua, lay: lq };
  }, { HELP, lis: proj('l-istriza') });
  chk(near(t104.roof, 95.5 * (t104.pitched ? 1.1 : 1), 0.01), 'TK-104: 10 × 10 m be 3 × 3 m kampo – stogo gaubtas 95,5 m² (× 1,1 šaltam stogui)', t104);
  const eL = t104.lay ? 99.55 * ISO.uAir(t104.lay, 0.10, 0.04) : 9.02;
  chk(near(t104.lRoof, 99.55, 0.01) && near(t104.lUA, eL, 0.01), `TK-104: etalonas l-istriza – 90,5 × 1,1 = 99,55 m², U·A ${eL.toFixed(2)} W/K (U iš sluoksnių)`, [t104.lRoof, t104.lUA]);

  /* ---------- TK-256 ir TK-257: pastogė ---------- */
  const tAt = await pg.evaluate(({ HELP, man }) => {
    eval(HELP);
    const e = N.Norms.energy(load(man));
    const two = mk('TK-257', [0, 1], [['a', 0, 'living', R(0, 0, 1000, 1000)], ['c', 1, 'bedroom', R(0, 0, 1000, 1000)]], (p) => p.items.push(stairs(0, 300, 500)));
    const e2 = N.Norms.energy(two);
    return { roof: e.el.roof.a, henv: e.Henv, Ah: e.Ah, V: e.V, naud: N.Core.areas(load(man)).naud, Ah2: e2.Ah, V2: e2.V };
  }, { HELP, man: proj('mansarda') });
  chk(rel(tAt.roof, 90.24), 'TK-256: pastogės stogo gaubtas = nuožulnos / cos 45° + sąvarų lubos plane − stoglangiai = 90,24 m² (buvo 110,95)', tAt.roof);
  chk(rel(tAt.henv, 49.09), 'TK-256: mansarda Henv = 49,09 W/K (buvo 50,97)', tAt.henv);
  chk(near(tAt.Ah, 138.24, 0.02), 'TK-257: šildomas plotas su dalimis < 1,6 m = 138,24 m² (STR 2.01.02:2016 7 priedo 3 p.)', tAt.Ah);
  chk(near(tAt.naud, 130.75, 0.02), 'TK-257: naudingasis plotas (be < 1,6 m) lieka 130,75 m²', tAt.naud);
  chk(rel(tAt.V, 360.12, 0.005), 'TK-257: šildomas tūris po nuožulnomis lubomis = 360,12 m³ (buvo 366,94)', tAt.V);
  chk(near(tAt.Ah2, 180.72, 0.02), 'TK-257: dviaukštis su laiptais – Ah = 92,16 + 88,56 = 180,72 m²', tAt.Ah2);
  chk(near(tAt.V2, 516.1, 0.05), 'TK-257: dviaukštis su laiptais – V = 2 × 92,16 × 2,8 = 516,10 m³ (anga tūrio nemažina)', tAt.V2);

  /* ---------- TK-108: grynasis kontūras prie storesnės vidinės sienos ---------- */
  const t108 = await pg.evaluate(({ HELP, du }) => {
    eval(HELP);
    const p = mk('TK-108', [0], [['a', 0, 'living', R(0, 0, 600, 700)], ['b', 0, 'bedroom', R(600, 0, 1000, 700)]], (q) => { q.wallProps = { 'w:a|b:0': { asm: 'ASM-INT-SIL175', set: { core: 220 } } }; });
    const w = N.levelGeom(p, 0).walls.find((x) => !x.ext && x.derived);
    const CA = N.Core.areas, r = (id) => CA.netArea(p, p.rooms.find((x) => x.id === id));
    const q = load(du), rr = (id) => CA.netArea(q, q.rooms.find((x) => x.id === id));
    const p12 = mk('TK-108b', [0], [['a', 0, 'living', R(0, 0, 600, 700)], ['b', 0, 'bedroom', R(600, 0, 1000, 700)]]);
    return { t: w && w.t, a: r('a'), b: r('b'), a12: CA.netArea(p12, p12.rooms[0]), du1: rr('a1'), du2: rr('a2'), du3: rr('a3') };
  }, { HELP, du: proj('du-aukstai-poslinkis') });
  chk(near(t108.t, 25, 0.01), 'TK-108: vidinės sienos storis iš wallProps = 25 cm', t108.t);
  chk(near(t108.a, 37.455, 0.002) && near(t108.b, 24.255, 0.002), 'TK-108: 25 cm siena – 5,675 × 6,60 = 37,455 m² ir 3,675 × 6,60 = 24,255 m²', [t108.a, t108.b]);
  chk(near(t108.a12, 5.74 * 6.6, 0.002), 'TK-108: be wallProps (12 cm) – 5,74 × 6,60 = 37,884 m² (nepakito)', t108.a12);
  chk(near(t108.du1, 37.455, 0.002) && near(t108.du2, 11.907, 0.002) && near(t108.du3, 11.907, 0.002), 'TK-108: etalonas du-aukstai-poslinkis – 37,455 / 11,907 / 11,907 m² (buvo 37,884 / 12,118)', [t108.du1, t108.du2, t108.du3]);

  await b.close(); srv.close();
  chk(!errs.length, 'puslapyje be klaidų', errs.slice(0, 3));
  out.forEach((r) => console.log((r.ok ? 'OK   ' : 'KLAIDA ') + r.name + (r.info ? ' — ' + r.info : '')));
  const bad = out.filter((r) => !r.ok).length;
  console.log(`\nTIKSLUMAS energija: ${out.length - bad}/${out.length} patikrų`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
