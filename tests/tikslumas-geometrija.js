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

  await b.close(); srv.close();
  chk(!errs.length, 'puslapyje be klaidų', errs.slice(0, 3));
  out.forEach((r) => console.log((r.ok ? 'OK   ' : 'KLAIDA ') + r.name + (r.info ? ' — ' + r.info : '')));
  const bad = out.filter((r) => !r.ok).length;
  console.log(`\nTIKSLUMAS geometrija: ${out.length - bad}/${out.length} patikrų`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
