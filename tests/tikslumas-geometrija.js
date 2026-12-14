/* TIKSLUMAS: sąmatos kiekių geometrijos radiniai TK-101…TK-111, TK-251…TK-255 – kontroliniai projektai su rankiniu atsakymu.
   Projektai kuriami per N.newProject + N.normalize (kaip tests/tikslumas-samata.js). Matmenys – sienų ašys (cm), išorinės sienos 40 cm,
   pertvaros 12 cm, aukštas 280 cm + perdanga 30 cm; viršutinio aukšto išorinių sienų aukštis – aukštas + 25 cm (programos prielaida).
   Rankiniai atsakymai – kiekvienos patikros pavadinime ir komentaruose žemiau.
   Paleidimas: node tests/tikslumas-geometrija.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = [];
const near = (a, b, tol = 0.051) => typeof a === 'number' && Math.abs(a - b) <= tol;
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
const T35 = Math.tan((35 * Math.PI) / 180);

// pagalbinės funkcijos puslapyje
const HELP = `
  var R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  var mk = (name, levels, rooms, more) => {
    const p = N.newProject(name);
    p.levels = levels.map((l) => Object.assign({ height: 280, slab: 30 }, typeof l === 'number' ? { idx: l } : l));
    rooms.forEach(([id, level, type, pts]) => p.rooms.push({ id, level, type, name: id, pts }));
    p.roof = Object.assign({}, p.roof || {}, { type: 'gable', pitch: 35, overhang: 50, exposed: 'flat' });
    if (more) more(p);
    return N.normalize(p);
  };
  var qty = (e, id, pred) => +e.lines.filter((l) => l.id === id && (!pred || pred(l))).reduce((s, l) => s + l.qty, 0).toFixed(2);
  var line = (e, id, pred) => e.lines.find((l) => l.id === id && (!pred || pred(l)));
`;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.estimate && N.Core && N.Core.areas && N.Core.takeoff, null, { timeout: 60000 });

  /* ---------- TK-251: frontonai – išorinių sienų mūre ----------
     10 × 8 m vienaukštis, dvišlaitis 35°, kraigas išilgai 10 m: frontonai 2 × ½ × 8,4 × 4,2 × tg 35° (pagrindas – išorinis plotis 8,4 m, kaip fasade);
     SIE-01 = 36 × 3,05 + frontonai (be angų). */
  const tk251 = await pg.evaluate((HELP) => {
    eval(HELP);
    const p = mk('TK-251', [0], [['a', 0, 'living', R(0, 0, 1000, 800)]]);
    const e = N.estimate(p);
    const gb = N.Core.facade.gableList(p).reduce((s, g) => s + g.area, 0);
    const l = line(e, 'SIE-01');
    return { sie: qty(e, 'SIE-01'), gb, fas: qty(e, 'FAS-01'), f: l && l.b && l.b.f };
  }, HELP);
  const gb251 = 2 * 4.2 * 4.2 * T35;
  chk(near(tk251.gb, gb251, 0.02), `TK-251: frontonų plotas (RoofGeo, fasado) = 2 × 4,2² × tg 35° = ${gb251.toFixed(2)} m²`, tk251.gb);
  chk(near(tk251.sie, 36 * 3.05 + gb251, 0.06), `TK-251: SIE-01 = 36 × 3,05 + frontonai = ${(36 * 3.05 + gb251).toFixed(2)} m²`, tk251.sie);
  chk(/frontonai iki stogo/.test(tk251.f || ''), 'TK-251: pagrindime – „frontonai iki stogo“', tk251.f);

  // TK-101: kai dalis sienos pažymima laikančia, levelGeom ją padalija į dvi kolinearias – vidinių sienų laisvų ilgių suma nesikeičia
  const tk101s = await pg.evaluate(() => {
    N.App.newFromTemplate('seimos-100');
    const p = N.App.p, li = N.groundLevels(p)[0];
    const sum = () => { const X = N.Core.takeoff.ctx(p); return +(N.levelGeom(p, li).walls.filter((w) => !w.ext).reduce((s, w) => s + X.freeLen(li, w), 0) / 100).toFixed(3); };
    const s0 = sum();
    const w = N.levelGeom(p, li).walls.filter((x) => !x.ext && x.key && N.G.dist(x.a, x.b) > 150 && !N.isBearingWall(x)).sort((a, b) => N.G.dist(b.a, b.b) - N.G.dist(a.a, a.b))[0];
    N.Core.walls.setProps(p, w.key, { bearing: true }); N.App.commit();
    const s1 = sum(), n1 = N.levelGeom(p, li).walls.filter((x) => !x.ext).length;
    N.Core.walls.setProps(p, w.key, null); N.App.commit();
    return { s0, s1, n1 };
  });
  chk(near(tk101s.s1, tk101s.s0, 0.011), 'TK-101: siena padalyta pažymėjus dalį laikančia – vidinių sienų laisvų ilgių suma nepakito', tk101s);

  /* ---------- TK-110: dalinis rūsys – juostiniai pamatai tik be rūsio, gilinami iki įšalo ----------
     1 a. 12 × 8 m, rūsys po x 0…700 (7 × 8 m): 1 a. sienos virš rūsio remiasi į rūsio sienas (7 + 8 + 7 = 22 m) →
     PAM-01 = 40 − 22 = 18 m; žemė −45 cm, įšalas 1,2 m → padas −170 cm, gilinimas 20 cm → priedas 18 m × 20/130. */
  const tk110 = await pg.evaluate((HELP) => {
    eval(HELP);
    const p = mk('TK-110', [{ idx: -1, height: 250 }, 0], [['b', -1, 'storage', R(0, 0, 700, 800)], ['a', 0, 'living', R(0, 0, 1200, 800)]]);
    const e = N.estimate(p);
    const main = qty(e, 'PAM-01', (l) => l.mult === 1 || l.mult == null), dp = e.lines.filter((l) => l.id === 'PAM-01' && l.mult !== 1 && /be rūsio/.test(l.name));
    return { main, dp: dp.map((l) => [l.qty, l.mult]), pam05: qty(e, 'PAM-05') };
  }, HELP);
  chk(near(tk110.main, 18), 'TK-110: PAM-01 su daliniu rūsiu = 40 − 22 (ant rūsio sienų) = 18 m', tk110.main);
  chk(tk110.dp.length === 1 && near(tk110.dp[0][0], 18) && near(tk110.dp[0][1], 20 / 130, 0.002), 'TK-110: pamatai be rūsio gilinami iki įšalo – 18 m × 20/130', tk110.dp);
  chk(near(tk110.pam05, 30 * 2.8), 'TK-110: rūsio sienos PAM-05 = 30 × 2,8 = 84 m² (nepakito)', tk110.pam05);

  /* ---------- TK-101: vidinių sienų laisvas ilgis tarp sienų paviršių ----------
     12 × 9 m: pertvara y = 500 kiaurai (0…1200) → 12 − 2 × 0,2 = 11,6 m; pertvara x = 600 kiaurai (0…900), kerta y = 500 →
     9 − 0,4 − 0,12 = 8,48 m (sankryžos kvadratas – ilgesniajai); pertvara x = 400 (y 500…900) – T sandūra su y = 500 ir išorine →
     4 − 0,06 − 0,2 = 3,74 m. SIE-05 = (11,6 + 8,48 + 3,74) × 2,8 = 66,70 m². Laikanti 25 cm siena x = 900 (y 0…500, iki pertvaros y = 500):
     5 − 0,2 − 0,06 = 4,74 m → SIE-06 = 4,74 × 2,8 = 13,27 m²; jos pamatas PAM-01 = 42 + 4,74 = 46,74 m. */
  const tk101 = await pg.evaluate((HELP) => {
    eval(HELP);
    const p = mk('TK-101', [0], [['a', 0, 'living', R(0, 0, 600, 500)], ['b', 0, 'bedroom', R(600, 0, 1200, 500)], ['c', 0, 'bedroom', R(0, 500, 400, 900)],
      ['d', 0, 'kitchen', R(400, 500, 600, 900)], ['e', 0, 'bedroom', R(600, 500, 1200, 900)]], (p) => { p.walls.push({ id: 'wb', level: 0, a: [900, 0], b: [900, 500], t: 25 }); p.roof.type = 'hip'; });
    const e = N.estimate(p), X = N.Core.takeoff.ctx(p);
    const fl = N.levelGeom(p, 0).walls.filter((w) => !w.ext).map((w) => [w.a, w.b, +(X.freeLen(0, w) / 100).toFixed(3)]);
    return { sie05: qty(e, 'SIE-05'), sie06: qty(e, 'SIE-06'), pam: qty(e, 'PAM-01', (l) => l.mult === 1 || l.mult == null), fl };
  }, HELP);
  chk(near(tk101.sie05, (11.6 + 8.48 + 3.74) * 2.8), `TK-101: pertvaros SIE-05 = (11,6 + 8,48 + 3,74) × 2,8 = ${((11.6 + 8.48 + 3.74) * 2.8).toFixed(2)} m² (ašimis 25 × 2,8 = 70)`, tk101);
  chk(near(tk101.sie06, 4.74 * 2.8), 'TK-101: laikanti siena SIE-06 = 4,74 × 2,8 = 13,27 m² (ašimis 5 × 2,8 = 14)', tk101.sie06);
  chk(near(tk101.pam, 42 + 4.74), 'TK-101: pamatai PAM-01 = 42 + laikančios sienos laisvas ilgis 4,74 = 46,74 m', tk101.pam);

  /* ---------- TK-103 / TK-255: apdaila grynuoju kontūru, grindjuostės be durų ----------
     Du kambariai 5 × 4 m (ašimis x 0…500 ir 500…1000, y 0…400), pertvara x = 500 su durimis 80 × 210, lauko durys 100 × 210 kambaryje a,
     langas 150 × 150 kambaryje b; abu – parketas, dažomos sienos. Grynasis kontūras a: (500 − 20 − 6) × (400 − 40) = 4,74 × 3,60 →
     perimetras 16,68 m (ašimis 18). Dažymas a = 16,68 × 2,8 − 1,68 − 2,1 = 42,92 m²; grindjuostės a = 16,68 − 0,8 − 1,0 = 14,88 m,
     b = 16,68 − 0,8 = 15,88 m. Vonia c (atskiras projektas, 3 × 2 m ašimis, plytelės visu aukščiu, durys 80 × 210 išorinėje sienoje):
     grynasis 2,6 × 1,6, perimetras 8,4 m → plytelės 8,4 × 2,8 − 1,68 = 21,84 m²; hidroizoliacija 4,16 + 8,4 × 0,3 = 6,68 m². */
  const tk103 = await pg.evaluate((HELP) => {
    eval(HELP);
    const op = (id, kind, x, y, w, h, extra) => Object.assign({ id, level: 0, kind, x, y, w, h, sill: kind === 'door' ? 0 : 85, color: '#ffffff' }, kind === 'door' ? { type: id === 'dx' ? 'ext-classic' : 'int-flat', hinge: 'l', handle: 'minimal' } : { style: 'double', frame: 'pvcA' }, extra || {});
    const p = mk('TK-103', [0], [['a', 0, 'living', R(0, 0, 500, 400)], ['b', 0, 'bedroom', R(500, 0, 1000, 400)]], (p) => {
      p.rooms.forEach((r) => { r.floor = 'fl-oak-natural'; r.wall = 'paint-white'; });
      p.openings.push(op('di', 'door', 500, 200, 80, 210), op('dx', 'door', 250, 0, 100, 210), op('w1', 'window', 750, 400, 150, 150));
    });
    const e = N.estimate(p), rl = (id, room) => qty(e, id, (l) => l.b && l.b.el.some((x) => x.id === room));
    const pb = mk('TK-255', [0], [['c', 0, 'bath', R(0, 0, 300, 200)]], (p) => { p.rooms[0].tile = { mat: 'tile-white-big', h: 'full' }; p.openings.push(op('dc', 'door', 150, 0, 80, 210, { type: 'ext-classic' })); });
    const eb = N.estimate(pb);
    return { paintA: rl('SAP-02', 'a'), skA: rl('GRI-09', 'a'), skB: rl('GRI-09', 'b'), tiles: qty(eb, 'SAP-04'), hydro: qty(eb, 'VON-06') };
  }, HELP);
  chk(near(tk103.paintA, 16.68 * 2.8 - 1.68 - 2.1), 'TK-103: dažymas = grynasis perimetras 16,68 × 2,8 − angos 3,78 = 42,92 m² (ašimis 46,62)', tk103.paintA);
  chk(near(tk103.skA, 14.88) && near(tk103.skB, 15.88), 'TK-103: grindjuostės = 16,68 − durų pločiai (a: 0,8 + 1,0 → 14,88 m; b: 0,8 → 15,88 m)', tk103);
  chk(near(tk103.tiles, 8.4 * 2.8 - 1.68), 'TK-255: vonios plytelės = 8,4 × 2,8 − 1,68 = 21,84 m²', tk103.tiles);
  chk(near(tk103.hydro, 4.16 + 8.4 * 0.3), 'TK-255: hidroizoliacija = 2,6 × 1,6 + 8,4 × 0,3 = 6,68 m²', tk103.hydro);

  /* ---------- TK-102: fasadas, cokolis ir rūsio hidroizoliacija – išorinio paviršiaus perimetru ----------
     10 × 8 m, keturšlaitis (be frontonų), be angų: išorinis perimetras 36 + 8 × 0,2 = 37,6 m → FAS-01 = 37,6 × 3,05 = 114,68 m²,
     FAS-06 = 37,6 × 0,5 = 18,8 m²; mūras SIE-01 lieka ašimis 36 × 3,05 = 109,8 m². L forma 12 × 10 su 5 × 5 m išpjova (5 iškilūs ir 1 įgaubtas
     kampas): išorinis perimetras 44 + 2 × 0,2 × (5 − 1) = 45,6 m → FAS-01 = 139,08 m². Rūsys 10 × 8 m (2,5 + 0,3 m): PAM-06 = 37,6 × 2,8 = 105,28 m². */
  const tk102 = await pg.evaluate((HELP) => {
    eval(HELP);
    const hip = (p) => { p.roof.type = 'hip'; p.roof.pitch = 30; };
    const e1 = N.estimate(mk('TK-102', [0], [['a', 0, 'living', R(0, 0, 1000, 800)]], hip));
    const e2 = N.estimate(mk('TK-102 L', [0], [['a', 0, 'living', R(0, 0, 1200, 500)], ['b', 0, 'bedroom', R(0, 500, 700, 1000)]], hip));
    const e3 = N.estimate(mk('TK-102 rūsys', [{ idx: -1, height: 250 }, 0], [['s', -1, 'storage', R(0, 0, 1000, 800)], ['a', 0, 'living', R(0, 0, 1000, 800)]], hip));
    return { fas: qty(e1, 'FAS-01'), coc: qty(e1, 'FAS-06'), sie: qty(e1, 'SIE-01'), fasL: qty(e2, 'FAS-01'), pam06: qty(e3, 'PAM-06'), pam05: qty(e3, 'PAM-05') };
  }, HELP);
  chk(near(tk102.fas, 37.6 * 3.05) && near(tk102.coc, 18.8), 'TK-102: FAS-01 = 37,6 × 3,05 = 114,68 m², cokolis FAS-06 = 37,6 × 0,5 = 18,8 m²', tk102);
  chk(near(tk102.sie, 36 * 3.05), 'TK-102: mūras SIE-01 lieka ašimis 36 × 3,05 = 109,8 m²', tk102.sie);
  chk(near(tk102.fasL, 45.6 * 3.05, 0.06), 'TK-102: L forma su įgaubtu kampu – FAS-01 = 45,6 × 3,05 = 139,08 m²', tk102.fasL);
  chk(near(tk102.pam06, 37.6 * 2.8) && near(tk102.pam05, 36 * 2.8), 'TK-102: rūsio hidroizoliacija PAM-06 = 37,6 × 2,8 = 105,28 m² (sienos PAM-05 ašimis 100,8)', tk102);

  /* ---------- TK-109: neuždengta žemesnio aukšto dalis – išoriniais matmenimis; TK-111: rūsio iškasa – išorinio kontūro plotu ----------
     1 a. 10 × 7 m, 2 a. 6 × 7 m virš x 400…1000: plokščias stogas nuo 1 a. išorinio paviršiaus (x = −20) iki 2 a. sienos išorinio paviršiaus
     (x = 380), y −20…720 → 4,0 × 7,4 = 29,6 m² (ašimis 4 × 7 = 28). Rūsys 7 × 8 m (2,5 + 0,3 + 0,4 m): iškasa 7,4 × 8,4 × 3,2 = 198,91 m³. */
  const tk109 = await pg.evaluate((HELP) => {
    eval(HELP);
    const e = N.estimate(mk('TK-109', [0, 1], [['a', 0, 'living', R(0, 0, 1000, 700)], ['b', 1, 'bedroom', R(400, 0, 1000, 700)]]));
    const e2 = N.estimate(mk('TK-111', [{ idx: -1, height: 250 }, 0], [['s', -1, 'storage', R(0, 0, 700, 800)], ['a', 0, 'living', R(0, 0, 700, 800)]]));
    return { sto04: qty(e, 'STO-04'), std06: qty(e, 'STD-06'), pam04: qty(e2, 'PAM-04', (l) => l.stage === 'found') };
  }, HELP);
  chk(near(tk109.sto04, 29.6) && near(tk109.std06, 29.6), 'TK-109: plokščias stogas virš 1 a. = 4,0 × 7,4 = 29,6 m² (STO-04 ir STD-06; ašimis 28)', tk109);
  chk(near(tk109.pam04, 7.4 * 8.4 * 3.2, 0.06), 'TK-111: rūsio iškasa PAM-04 = 7,4 × 8,4 × 3,2 = 198,91 m³ (ašimis 179,2)', tk109.pam04);

  /* ---------- TK-252: pastogės pertvaros skersai karnizų – iki nuožulnių lubų ----------
     Etalono projektas tests/golden/projects/mansarda.json: pastogės sienelė 120 cm (prie išorinės sienos vidinio paviršiaus), 45°, lubos 250 cm.
     Pertvaros x = 400 ir x = 600 – laisvas ilgis y 20…780, lubų aukštis ašies linijoje 100 + y (≤ 250):
     2 × ∫₂₀¹⁵⁰ (100 + y) dy + 250 × 500 = 17,31 m² kiekvienai; y = 400 pertvara (x 606…980) po plokščiomis lubomis – 3,74 × 2,5;
     durys 3 × 0,8 × 2,1 → SIE-05 pastogėje = 2 × 17,31 + 9,35 − 5,04 = 38,93 m² (visu aukščiu ir ašimis būtų 45 m²). */
  const MANS = JSON.parse(fs.readFileSync(path.join(__dirname, 'golden', 'projects', 'mansarda.json'), 'utf8'));
  const tk252 = await pg.evaluate(({ HELP, json }) => {
    eval(HELP);
    const p = N.normalize(json), e = N.estimate(p);
    return { part1: qty(e, 'SIE-05', (l) => l.level === 1), part0: qty(e, 'SIE-05', (l) => l.level === 0) };
  }, { HELP, json: MANS });
  const cross = (2 * (100 * 130 + (150 * 150 - 20 * 20) / 2) + 250 * 500) / 1e4;
  chk(near(tk252.part1, 2 * cross + 3.74 * 2.5 - 3 * 0.8 * 2.1, 0.06), `TK-252: pastogės pertvaros iki nuožulnių lubų = 2 × ${cross.toFixed(2)} + 3,74 × 2,5 − 5,04 = ${(2 * cross + 3.74 * 2.5 - 5.04).toFixed(2)} m²`, tk252);

  /* ---------- TK-254: laiptų anga – viršutinio kambario grindyse, apatinio kambario lubose ----------
     Sprendimas: anga yra perdangoje; viršutinio kambario grindų (ir naudingojo) plotas be angos (STR 2.02.01 – anga nėra grindys), o jo lubos
     ištisinės; lubų apdailos neturi tas kambarys, kuriame stovi laiptai. 10 × 10 m, 2 aukštai, laiptai 1,00 × 3,60 m kambaryje a (1 a.):
     a ir c (virš a) grynasis plotas 4,74 × 9,60 = 45,504 m² → a lubos 45,504 − 3,6 = 41,904; c grindys 41,904, c lubos 45,504.
     mansarda.json: koridoriaus lubos 1,88 × 8,677 = 16,31 m² (anga – grindyse), svetainės lubos 43,624 − 3,6 = 40,02 m². */
  const tk254 = await pg.evaluate(({ HELP, json }) => {
    eval(HELP);
    const p = mk('TK-254', [0, 1], [['a', 0, 'living', R(0, 0, 500, 1000)], ['b', 0, 'kitchen', R(500, 0, 1000, 1000)], ['c', 1, 'bedroom', R(0, 0, 500, 1000)], ['d', 1, 'bedroom', R(500, 0, 1000, 1000)]],
      (p) => p.items.push({ id: 'st0', level: 0, cat: 'stairs-straight', x: 250, y: 500, rot: 0, color: '#c9a27a' }));
    const e = N.estimate(p), rl = (e, id, room) => qty(e, id, (l) => l.b && l.b.el.some((x) => x.id === room));
    const m = N.normalize(json), em = N.estimate(m);
    return { ceilA: rl(e, 'LUB-01', 'a'), floorC: rl(e, 'GRI-01', 'c'), ceilC: rl(e, 'LUB-01', 'c'), cor: rl(em, 'LUB-01', 'm1cor'), liv: rl(em, 'LUB-01', 'm0liv') };
  }, { HELP, json: MANS });
  chk(near(tk254.ceilA, 41.9) && near(tk254.floorC, 41.9) && near(tk254.ceilC, 45.5), 'TK-254: anga – a lubose (41,9) ir c grindyse (41,9), c lubos ištisinės (45,5 m²)', tk254);
  chk(near(tk254.cor, 1.88 * 8.677, 0.06) && near(tk254.liv, 43.624 - 3.6, 0.06), 'TK-254: mansarda – koridoriaus lubos 16,31 m², svetainės lubos 40,02 m²', tk254);
  // TK-253: nuožulnių lubų plotas – vidiniu paviršiumi (grynasis kontūras): miegamasis 1 – 3,74 × (2 × 1,30 × √2 + 5,0) = 32,45 m²
  const tk253 = await pg.evaluate(({ HELP, json }) => { eval(HELP); const m = N.normalize(json), em = N.estimate(m); return qty(em, 'LUB-01', (l) => l.b && l.b.el.some((x) => x.id === 'm1be1')); }, { HELP, json: MANS });
  chk(near(tk253, 3.74 * (2 * 1.3 * Math.SQRT2 + 5.0), 0.15), 'TK-253: pastogės miegamojo lubos su nuožulnomis = 3,74 × (2 × 1,30 × √2 + 5,0) = 32,45 m² (± 0,15 – tinklelis 20 cm)', tk253);

  await b.close(); srv.close();
  chk(!errs.length, 'puslapyje be klaidų', errs.slice(0, 3));
  out.forEach((r) => console.log((r.ok ? 'OK   ' : 'KLAIDA ') + r.name + (r.info ? ' — ' + r.info : '')));
  const bad = out.filter((r) => !r.ok).length;
  console.log(`\nTIKSLUMAS geometrija: ${out.length - bad}/${out.length} patikrų`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
