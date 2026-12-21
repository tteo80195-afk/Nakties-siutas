// P (laiptų anga): L formos laiptų (stairs-l) anga perdangoje – L forma (du stačiakampiai), ne visas laiptų stačiakampis.
// Tikrinama: N.stairHoleParts / N.stairHoleOutline (model.js) – L laiptams 2 nepersidengiančios dalys, plotas = w·d − (w−fw)(d−fw),
// pasukus 90° kontūras telpa laiptų stačiakampyje; tiesiems laiptams – 1 dalis = visas stačiakampis; Trypolio etalone (L laiptai)
// 3D perdangoje virš laiptų maršų skylė yra, o L vidiniame kampe (be laiptų) perdanga lieka; perdangos patikra (N.Core.Structure.bays)
// ir pjūviai be klaidų; jokių pageerror.
// Paleidimas: node tests/p-laiptu-anga.js  (paskutinė eilutė „LAIPTŲ ANGA: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForFunction(() => window.N && N.App && N.stairHoleParts, null, { timeout: 60000 });
  await pg.waitForTimeout(800);
  const json = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'etalonai-10', '02-trypolis.json'), 'utf8'));
  const r = await pg.evaluate((json) => {
    const G = N.G, out = {};
    // 1) geometrija be projekto
    const L = { cat: 'stairs-l', x: 0, y: 0, rot: 0, level: 0 }, dm = N.itemDims(L), fw = Math.min(110, dm.w / 2);
    const parts = N.stairHoleParts(L), sum = parts.reduce((s, q) => s + G.absArea(q), 0), want = dm.w * dm.d - (dm.w - fw) * (dm.d - fw);
    out.L = { n: parts.length, sum, want, outline: G.absArea(N.stairHoleOutline(L)), full: dm.w * dm.d };
    const R90 = Object.assign({}, L, { x: 300, y: -200, rot: 90 }), bbO = G.bbox(N.stairHoleOutline(R90)), bbI = G.bbox(G.itemPts(R90, dm.w, dm.d));
    out.rot = ['x0', 'y0', 'x1', 'y1'].every((k) => Math.abs(bbO[k] - bbI[k]) < 0.01) && N.stairHoleParts(R90).every((q) => q.every((pt) => pt[0] >= bbI.x0 - 0.01 && pt[0] <= bbI.x1 + 0.01 && pt[1] >= bbI.y0 - 0.01 && pt[1] <= bbI.y1 + 0.01));
    const S = { cat: 'stairs-straight', x: 10, y: 20, rot: 0, level: 0 }, dS = N.itemDims(S), pS = N.stairHoleParts(S);
    out.S = { n: pS.length, a: G.absArea(pS[0]), want: dS.w * dS.d, same: JSON.stringify(N.stairHoleOutline(S)) === JSON.stringify(G.itemPts(S, dS.w, dS.d)) };
    out.pad = N.stairHoleParts(L, 20).length === 2 && G.absArea(N.stairHoleParts(L, 20)[1]) > G.absArea(parts[1]);
    // 2) Trypolis: L laiptai 0 aukšte, anga 1 aukšto perdangoje
    N.App.setProject(N.normalize(JSON.parse(JSON.stringify(json))), true);
    const p = N.App.p, it = p.items.find((q) => q.cat === 'stairs-l'), d = N.itemDims(it), f = Math.min(110, d.w / 2);
    const a = ((it.rot || 0) * Math.PI) / 180, W = (x, y) => { const q = G.rot([x, y], a); return [q[0] + it.x, q[1] + it.y]; };
    const ptA = W(-d.w / 2 + f / 2, -d.d / 2 + f / 2), ptB = W(d.w / 2 - 25, -d.d / 2 + f / 2), ptQ = W((-d.w / 2 + f + d.w / 2) / 2, (-d.d / 2 + f + d.d / 2) / 2), ptA2 = W(-d.w / 2 + f / 2, d.d / 2 - 30);
    const up = (pt) => p.rooms.some((q) => q.level === 1 && !N.isOutdoor(q) && G.inPoly(pt, q.pts));
    const v = N.App.v3, T = window.THREE; v.rebuild();
    const slabs = []; v.root.traverse((m) => { if (m.isMesh && m.userData.part === 'slab' && m.userData.level === 1) slabs.push(m); });
    const ray = new T.Raycaster(), hit = (pt) => { ray.set(new T.Vector3(pt[0] / 100, 50, pt[1] / 100), new T.Vector3(0, -1, 0)); return ray.intersectObjects(slabs, false).length > 0; };
    out.tr = { it: !!it, slabs: slabs.length, upA: up(ptA), upB: up(ptB), upQ: up(ptQ), upA2: up(ptA2), hA2: hit(ptA2), hA: hit(ptA), hB: hit(ptB), hQ: hit(ptQ) };
    // 3) perdangos patikra ir pjūviai be klaidų
    try { N.Core.Structure.bays(p); out.bays = true; } catch (e) { out.bays = String(e); }
    try {
      // pjūvis per laiptus (DR.stairSection) ir visi kiti – SVG su turiniu
      const secs = (N.Drawings.sectionsFor(p) || []).concat(N.Drawings.stairSection(p) || []);
      out.secN = secs.length;
      out.sec = secs.length > 0 && secs.every((sc) => { const c = N.Drawings.contentSVG(p, 'sect', sc); return c && c.svg && c.svg.length > 200; });
    } catch (e) { out.sec = String(e); }
    return out;
  }, json);
  chk(r.L.n === 2, 'L laiptai: anga iš 2 stačiakampių', r.L.n);
  chk(Math.abs(r.L.sum - r.L.want) < 0.5 && r.L.sum < r.L.full - 1, 'L angos plotas = w·d − (w−fw)(d−fw) (mažesnis už visą stačiakampį)', JSON.stringify(r.L));
  chk(Math.abs(r.L.outline - r.L.want) < 0.5, 'L kontūro (6 kampai) plotas = dalių sumai', r.L.outline);
  chk(r.rot, 'pasukus 90°: kontūras ir dalys laiptų stačiakampyje');
  chk(r.S.n === 1 && Math.abs(r.S.a - r.S.want) < 0.5 && r.S.same, 'tiesūs laiptai: anga = visas stačiakampis (kaip anksčiau)', JSON.stringify(r.S));
  chk(r.pad, 'užlaida (pad 20) didina dalis (perdangos patikra)');
  chk(r.tr.it && r.tr.slabs > 0, 'Trypolis: L laiptai ir 1 aukšto perdanga 3D', JSON.stringify(r.tr));
  chk(!r.tr.upA || !r.tr.hA, 'Trypolis 3D: virš aikštelės / pirmo maršo perdangoje skylė', JSON.stringify(r.tr));
  chk(!r.tr.upA2 || !r.tr.hA2, 'Trypolis 3D: pirmo maršo dalis kitoje 1 aukšto patalpoje (anga ant ribos) – irgi skylė', JSON.stringify(r.tr));
  chk(!r.tr.upB || !r.tr.hB, 'Trypolis 3D: virš antro maršo perdangoje skylė', JSON.stringify(r.tr));
  chk(!r.tr.upQ || r.tr.hQ, 'Trypolis 3D: L vidiniame kampe (be laiptų) perdanga yra', JSON.stringify(r.tr));
  chk(r.bays === true, 'perdangos tarpatramių patikra su L anga be klaidų', r.bays);
  chk(r.sec === true, 'pjūvis su L laiptais be klaidų', r.sec);
  chk(errs.length === 0, 'be pageerror / console klaidų', errs.slice(0, 3).join(' | '));
  await b.close(); srv.close();
  console.log('LAIPTŲ ANGA: ' + (failN ? 'KLAIDA ' + failN + ' iš ' + (okN + failN) : 'OK ' + okN + '/' + okN));
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
