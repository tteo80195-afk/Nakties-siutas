// P „VISKAS NAMUOSE / Architektūra“: apvalios ir įstrižos sienos – plano įrankio „Kambarys“ formos (pusapvalis erkeris, apvalus kambarys,
// aštuonkampis), plotai (daugiakampio plotas = tikslus skritulio / pusės elipsės plotas), 3D sienos (spinduliai iš centro atsimuša ties spinduliu),
// stogas (pagrindinis šlaitinis lieka, formai – atskiras plokščias), sąmata; įstrižų sienų šablonas l-istriza.
// Paleidimas: node tests/p-arch-formos.js   (paskutinė eilutė „ARCH-FORMOS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const TYPES = { 'text/javascript': ['.js'], 'text/html': ['.html'], 'text/css': ['.css'], 'application/json': ['.json'], 'image/svg+xml': ['.svg'], 'image/png': ['.png'], 'image/jpeg': ['.jpg'] };
const ctype = (p) => Object.keys(TYPES).find((k) => TYPES[k].includes(path.extname(p))) || 'application/octet-stream';
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': ctype(p) }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
const settle = async (pg) => { await pg.waitForTimeout(1200); await pg.waitForFunction(() => N.App.v3 && !N.App.v3._busy, null, { timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(300); };
/** Spinduliai iš taško (cm, aukštis z cm) k kryptimis – atstumas iki pirmos sienos / apdailos, cm. */
const RAYS = ([c, z, k]) => {
  const T = window.THREE, v = N.App.v3, out = [];
  const meshes = []; v.root.traverse((m) => { if (m.isMesh && m.visible && m.userData && /wall|finish|facade/.test(m.userData.part || '')) meshes.push(m); });
  for (let i = 0; i < k; i++) {
    const a = (2 * Math.PI * i) / k, rc = new T.Raycaster(new T.Vector3(c[0] / 100, z / 100, c[1] / 100), new T.Vector3(Math.cos(a), 0, Math.sin(a)), 0, 20);
    const h = rc.intersectObjects(meshes, false)[0];
    out.push(h ? Math.round(h.distance * 100) : -1);
  }
  return out;
};

async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
  await settle(pg);
  const c0 = await pg.evaluate(() => N.Core.derive(N.App.p).cost.total);

  // 1) įrankis „Kambarys“ → „Forma: Pusapvalis erkeris“, ištempiamas stačiakampis prie namo šono
  const r1 = await pg.evaluate(() => {
    const A = N.App, p = A.p, G = N.G;
    A.setStep && A.setStep('plan'); A.level = 0; A.setTool('room');
    const chip = document.querySelector('[data-rsh="bay"]');
    if (chip) chip.click(); else A.plan.toolOpt.shape = 'bay';
    const bb = G.bbox(p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).flatMap((r) => r.pts));
    const cy = Math.round((bb.y0 + bb.y1) / 2), x1 = bb.x1;
    const n0 = p.rooms.length, pre = A.plan.toolOpt.shape;
    A.plan.drag = { type: 'rect', a: [x1, cy - 160], b: [x1 + 140, cy + 160] };
    A.plan.up({ clientX: 0, clientY: 0 });
    const r = p.rooms[p.rooms.length - 1];
    return { chip: !!chip, pre, added: p.rooms.length === n0 + 1, id: r.id, shape: r.shape, n: r.pts.length, area: G.absArea(r.pts), exact: N.ArchShapes.exactArea('bay', 140, 320), roof: p.roof.type, parts: (p.roofs || []).filter((R) => (R.rooms || []).includes(r.id)).map((R) => R.type), c: [x1 + 40, cy] };
  });
  chk(r1.chip && r1.pre === 'bay', 'įrankio „Kambarys“ parinktyse – „Forma“ (Pusapvalis erkeris)', JSON.stringify(r1));
  chk(r1.added && r1.shape === 'bay' && r1.n >= 10, 'erkeris nubrėžtas (daugiakampis iš ≥ 10 kraštinių)', r1.n);
  chk(Math.abs(r1.area - r1.exact) / r1.exact < 0.01, 'erkerio plotas = π·a·b/2 (paklaida < 1 %)', (r1.area / 1e4).toFixed(3) + ' / ' + (r1.exact / 1e4).toFixed(3));
  chk(r1.roof === 'gable' && r1.parts.includes('flat'), 'stogas: pagrindinis šlaitinis lieka, erkeriui – atskiras plokščias', JSON.stringify({ roof: r1.roof, parts: r1.parts }));
  await settle(pg);

  // 2) 3D: erkerio sienos – spinduliai nuo plokščios pusės vidurio į išorę atsimuša ties ~ lanku (iki 150 cm)
  const r2 = await pg.evaluate(([id]) => {
    const p = N.App.p, r = p.rooms.find((q) => q.id === id), g = N.levelGeom(p, 0);
    const segs = g.walls.filter((w) => r.pts.some((q) => N.G.dist(q, w.a) < 2) && r.pts.some((q) => N.G.dist(q, w.b) < 2));
    return { segs: segs.length };
  }, [r1.id]);
  chk(r2.segs >= 10, 'plane – erkerio sienų atkarpos (levelGeom) ≥ 10', r2.segs);
  const d2 = await pg.evaluate(RAYS, [[r1.c[0] - 39, r1.c[1]], 150, 7]);
  const fwd = d2.filter((x, i) => i === 0 || i === 1 || i === 6);
  chk(fwd.every((x) => x > 60 && x < 200), '3D: erkerio lanko sienos matomos (spinduliai 0°, ±51° atsimuša 60–200 cm)', JSON.stringify(d2));

  // 3) apvalus kambarys atskirai (4 × 4 m) – plotas = π r², spinduliai iš centro į visas puses ≈ r − t/2
  const r3 = await pg.evaluate(() => {
    const A = N.App, p = A.p, G = N.G;
    A.plan.toolOpt.shape = 'round';
    const bb = G.bbox(p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).flatMap((r) => r.pts));
    const x0 = bb.x0, y0 = bb.y1 + 300; // už namo, sklypo viduje
    A.plan.drag = { type: 'rect', a: [x0, y0], b: [x0 + 400, y0 + 400] };
    A.plan.up({ clientX: 0, clientY: 0 });
    const r = p.rooms[p.rooms.length - 1];
    return { id: r.id, shape: r.shape, n: r.pts.length, area: G.absArea(r.pts) / 1e4, c: G.centroid(r.pts), net: N.Core.areas.roomNetArea ? N.Core.areas.roomNetArea(p, r) : null, roof: p.roof.type };
  });
  chk(r3.shape === 'round' && r3.n >= 32, 'apvalus kambarys nubrėžtas (≥ 32 kraštinės)', JSON.stringify(r3));
  chk(Math.abs(r3.area - Math.PI * 4) / (Math.PI * 4) < 0.005, 'apvalaus kambario plotas pagal sienų ašis = π·2² m² (< 0,5 %)', r3.area.toFixed(3));
  chk(r3.net > 0 && r3.net < r3.area, 'naudingasis plotas > 0 ir mažesnis už ašinį (sienų storis)', r3.net);
  await settle(pg);
  const d3 = await pg.evaluate(RAYS, [r3.c, 150, 12]);
  chk(d3.every((x) => x > 175 && x < 205), '3D: apvalaus kambario siena ties spinduliu visomis 12 krypčių (175–205 cm)', JSON.stringify(d3));

  // 4) sąmata: kaina didėja (sienos, perdanga, stogas); plokščias stogas dengia formą
  const r4 = await pg.evaluate(([a, b]) => {
    const p = N.App.p, D = N.Core.derive(p), L = N.Core.roofs.list(p);
    return { total: D.cost.total, parts: L.filter((R) => R.kind === 'part').map((R) => R.rooms.join(',') + ':' + R.type), main: (L.find((R) => R.kind === 'main') || {}).type };
  }, [r1.id, r3.id]);
  chk(r4.total > c0, 'sąmata padidėjo (formos sienos, grindys, stogas)', c0 + ' → ' + r4.total);
  chk(r4.parts.some((s) => s.includes(r1.id)) && r4.parts.some((s) => s.includes(r3.id)) && r4.main === 'gable', 'stogų sąraše: pagrindinis šlaitinis + 2 plokšti formoms', JSON.stringify(r4));

  // 5) įstrižos sienos: šablonas l-istriza – plotai, 3D, viršūnės tempimas keičia plotą
  const LIS = JSON.parse(fs.readFileSync(path.join(__dirname, 'golden', 'projects', 'l-istriza.json'), 'utf8'));
  await pg.evaluate((j) => { const p = N.normalize(j); p.id = N.uid('p'); N.App.setProject(p, true); }, LIS);
  await settle(pg);
  const r5 = await pg.evaluate(() => {
    const p = N.App.p, G = N.G, skew = p.rooms.filter((r) => r.pts.some((a, k) => { const b = r.pts[(k + 1) % r.pts.length]; return Math.abs(b[0] - a[0]) > 2 && Math.abs(b[1] - a[1]) > 2; }));
    const A = N.Core.areas(p), r = skew[0];
    const a0 = N.Core.areas.roomNetArea(p, r);
    // tempiame įstrižos kraštinės viršūnę 50 cm į išorę
    const k = r.pts.findIndex((a, i) => { const b = r.pts[(i + 1) % r.pts.length]; return Math.abs(b[0] - a[0]) > 2 && Math.abs(b[1] - a[1]) > 2; });
    const ax0 = G.absArea(r.pts);
    // įstrižos kraštinės abu galai 50 cm statmenai į išorę (kraštinė lygiagrečiai pasislenka)
    const a = r.pts[k], b = r.pts[(k + 1) % r.pts.length], L = G.dist(a, b), sg = G.area(r.pts) > 0 ? 1 : -1, nx = sg * (b[1] - a[1]) / L, ny = -sg * (b[0] - a[0]) / L;
    const c = G.centroid(r.pts), out = ((a[0] + b[0]) / 2 + nx - c[0]) * nx + ((a[1] + b[1]) / 2 + ny - c[1]) * ny > 0 ? 1 : -1;
    r.pts[k] = [Math.round(a[0] + out * nx * 50), Math.round(a[1] + out * ny * 50)]; r.pts[(k + 1) % r.pts.length] = [Math.round(b[0] + out * nx * 50), Math.round(b[1] + out * ny * 50)];
    N.App.commit();
    const ax1 = G.absArea(r.pts), a1 = N.Core.areas.roomNetArea(p, r);
    const walls3d = (() => { let n = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.part === 'wall') n++; }); return n; })();
    return { skew: skew.length, naud: A.naud, a0, a1, ax0, ax1, walls3d };
  });
  chk(r5.skew >= 1 && r5.naud > 0, 'l-istriza: yra įstrižų patalpų, naudingasis plotas > 0', JSON.stringify(r5));
  chk(r5.a1 > r5.a0 && r5.ax1 > r5.ax0, 'įstrižos viršūnės tempimas į išorę padidina plotą', JSON.stringify(r5));
  chk(r5.walls3d > 0, '3D: įstrižų sienų namas pastatytas', r5.walls3d);

  chk(!errs.length, '0 klaidų', errs.slice(0, 3).join(' | '));
  console.log('ARCH-FORMOS: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
}
run().catch((e) => { console.error(e); srv.close(); process.exit(1); });
