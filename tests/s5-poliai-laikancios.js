/* S5: „vienas kiekis plane ir sąmatoje“ – du testuotojo radiniai (savininko prioritetas).
   1) Vidinė LAIKANTI siena (N.isBearingWall: ≥ 15 cm arba pažymėta laikančia) sąmatoje įkainojama pagal sienos tipą, ne kaip GK pertvara:
      pažymėta laikančia (wallProps.bearing) arba laikantis vidinis rinkinys ASM-INT-SIL175 → SIE-06 (mūrinė); išorinis rinkinys vidinei sienai
      (ASM-EXT-SIE03) → SIE-03. Eilutės kiekis = sienos ilgis × aukšto aukštis − angos joje; GK pertvarų plotas sumažėja tiek pat.
   2) Poliniai pamatai (PAM-03): vienas išdėstymas N.Core.piles (core/foundation.js) – polių skaičius sąmatoje = pamatų plane (brėžinys)
      = 3D, 3 šablonai, perjungti į PAM-03 (anksčiau sąmata 19, planas 16).
   Paleidimas: node tests/s5-poliai-laikancios.js   (serveris listen(0)) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 900)); } };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1000);
  await pg.waitForFunction(() => window.N && N.App && N.Core && N.Core.piles && N.Core.walls && N.Drawings, null, { timeout: 60000 });
  await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  const open = (id) => pg.evaluate(async (id) => { N.App.newFromTemplate(id); await new Promise((r) => setTimeout(r, 500)); return N.App.p.name; }, id);

  console.log('1. Vidinės laikančios sienos sąmatoje');
  for (const id of ['seimos-100', 'dviaukstis-180']) {
    await open(id);
    const r = await pg.evaluate(() => {
      const A = N.App, p = A.p, li = N.groundLevels(p)[0], L = N.getLevel(p, li);
      const intW = () => N.levelGeom(p, li).walls.filter((w) => !w.ext && w.kind !== 'fence' && w.key && N.G.dist(w.a, w.b) > 150);
      const lineOf = (e, code) => e.lines.filter((l) => l.id === code && l.level === li && l.stage === 'shell').reduce((s, l) => s + l.qty, 0);
      const part = p.exterior.partition || 'SIE-05';
      const e0 = N.estimate(p), gk0 = lineOf(e0, part), sie06_0 = lineOf(e0, 'SIE-06'), sie03_0 = lineOf(e0, 'SIE-03');
      const ws = intW().filter((w) => !N.isBearingWall(w)).sort((a, b) => N.G.dist(b.a, b.b) - N.G.dist(a.a, a.b));
      if (ws.length < 2) return { skip: true };
      const k1 = ws[0].key, k2 = ws[1].key;
      // a) pažymėta laikančia (storis nesikeičia)
      N.Core.walls.setProps(p, k1, { bearing: true }); A.commit();
      const w1 = N.Core.walls.byKey(p, k1, li);
      const fl = (w) => N.Core.takeoff.ctx(p).freeLen(li, w) / 100; // TK-101 (TIKSLUMAS): laisvas ilgis tarp sienų paviršių
      const exp1 = fl(w1) * (L.height / 100) - N.levelGeom(p, li).openings.filter((x) => x.wall === w1).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
      const e1 = N.estimate(p);
      const a = { bearing: N.isBearingWall(w1), sie06: lineOf(e1, 'SIE-06') - sie06_0, exp: exp1, gkDrop: gk0 - lineOf(e1, part), name: (e1.lines.find((l) => l.id === 'SIE-06' && l.level === li && /laikanč/.test(l.name)) || {}).name };
      // b) išorinis rinkinys vidinei sienai – silikatas 17,5 (SIE-03)
      N.Core.walls.setProps(p, k2, { asm: 'ASM-EXT-SIE03' }); A.commit();
      const w2 = N.Core.walls.byKey(p, k2, li);
      const exp2 = fl(w2) * (L.height / 100) - N.levelGeom(p, li).openings.filter((x) => x.wall === w2).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
      const e2 = N.estimate(p);
      const c = { asm: w2.asm, t: w2.t, bearing: N.isBearingWall(w2), sie03: lineOf(e2, 'SIE-03') - sie03_0, exp: exp2 };
      // c) atšaukimas – pradinė sąmata
      N.Core.walls.setProps(p, k1, null); N.Core.walls.setProps(p, k2, null); A.commit();
      const e3 = N.estimate(p);
      return { a, c, back: Math.abs(e3.total - e0.total) < 0.01, gk0 };
    });
    if (r.skip) { chk(false, `${id}: nerasta 2 vidinių nelaikančių sienų`); continue; }
    // K3 (2026-12-21): šablonuose jau yra laikančių vidinių sienų – SIE-06 skirtumas tarp dviejų (po 0,1 m² apvalintų) eilučių, paklaida iki 0,1 m²
    chk(r.a.bearing && Math.abs(r.a.sie06 - r.a.exp) <= 0.101 && Math.abs(r.a.gkDrop - r.a.exp) <= 0.11 && /laikanč/.test(r.a.name || ''), `${id}: pažymėta laikančia siena – SIE-06 „${r.a.name}“ +${r.a.sie06.toFixed(1)} m² = laisvas ilgis × aukštis − angos ${r.a.exp.toFixed(2)} m²; GK pertvarų −${r.a.gkDrop.toFixed(1)} m²`, r.a);
    chk(r.c.asm === 'ASM-EXT-SIE03' && r.c.bearing && Math.abs(r.c.sie03 - r.c.exp) <= 0.051, `${id}: vidinė siena su rinkiniu ASM-EXT-SIE03 (${r.c.t} cm) – SIE-03 +${r.c.sie03.toFixed(1)} m² = ${r.c.exp.toFixed(2)} m²`, r.c);
    chk(r.back, `${id}: pašalinus sienos savybes – sąmata kaip pradžioje`);
  }

  console.log('2. Poliniai pamatai: sąmata = pamatų planas = 3D');
  for (const id of ['seimos-100', 'keturslaitis-140', 'dviaukstis-180']) {
    await open(id);
    const r = await pg.evaluate(async () => {
      const A = N.App, p = A.p;
      p.exterior.foundation = 'PAM-03'; N.Core.piles.last3d = null; A.commit();
      await new Promise((res) => setTimeout(res, 1500));
      const e = N.estimate(p), est = e.lines.filter((l) => l.id === 'PAM-03').reduce((s, l) => s + l.qty, 0);
      const dr = N.Drawings.contentSVG(p, 'found', 0).info;
      const PL = N.Core.piles(p);
      // atstumas tarp gretimų polių sienoje ≤ 2,2 m; visi poliai – ant laikančių sienų
      const has3d = !!A.v3;
      return { est, plan: dr.piles, core: PL.list.length, v3: N.Core.piles.last3d, has3d, walls: PL.walls, len: PL.len };
    });
    chk(r.est > 4 && r.est === r.plan && r.est === r.core && (!r.has3d || r.v3 === r.est), `${id} (PAM-03): sąmata ${r.est} vnt. = pamatų planas ${r.plan} = 3D ${r.has3d ? r.v3 : '(3D nepaleistas)'}; ${r.walls} laikančios sienos, ${r.len.toFixed(1)} m`, r);
  }

  chk(!errs.length, 'be JS klaidų', errs.slice(0, 5));
  await b.close(); srv.close();
  console.log(`S5 POLIAI IR LAIKANČIOS SIENOS: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
