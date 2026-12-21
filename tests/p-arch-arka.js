// P „VISKAS NAMUOSE / Architektūra“: arka (anga be durų su lenktu viršumi) ir arkinis langas – plane (įrankis „Durys“ → „Arka“,
// brūkšninis lankas), 3D (siena virš lanko: spindulys per arkos kampą atsimuša, per vidurį – praeina), sąmata (arkos lanko eilutė, arkinio lango priedas),
// skydelis (Stačiakampė / Arka, pakilimas). Paleidimas: node tests/p-arch-arka.js   (paskutinė eilutė „ARCH-ARKA: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const TYPES = { 'text/javascript': ['.js'], 'text/html': ['.html'], 'text/css': ['.css'], 'application/json': ['.json'], 'image/svg+xml': ['.svg'], 'image/png': ['.png'], 'image/jpeg': ['.jpg'] };
const ctype = (p) => Object.keys(TYPES).find((k) => TYPES[k].includes(path.extname(p))) || 'application/octet-stream';
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': ctype(p) }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
const settle = async (pg) => { await pg.waitForTimeout(1200); await pg.waitForFunction(() => N.App.v3 && !N.App.v3._busy, null, { timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(300); };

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
  const cost0 = await pg.evaluate(() => N.Core.derive(N.App.p).cost.total);

  // 1) plane: įrankis „Durys“ → „Arka“ ir padėjimas ant vidinės sienos be angų
  const r1 = await pg.evaluate(() => {
    const A = N.App, p = A.p, G = N.G, g = N.levelGeom(p, 0);
    const used = new Set(g.openings.filter((x) => x.wall).map((x) => x.wall));
    const w = g.walls.filter((q) => !q.ext && q.kind !== 'fence' && !used.has(q) && G.dist(q.a, q.b) > 180).sort((a, b) => G.dist(b.a, b.b) - G.dist(a.a, a.b))[0];
    if (!w) return { err: 'nėra vidinės sienos' };
    A.level = 0; A.setTool && A.setTool('door');
    A.doorType = 'arka'; A.renderOpts && A.renderOpts();
    const chip = !!document.querySelector('[data-dt="arka"]');
    const c = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    A.plan.cursor = [c[0] + 30, c[1] + 30];
    const n0 = p.openings.length;
    A.addOpening('door', c, w);
    const o = p.openings[p.openings.length - 1];
    A.plan.render();
    return { chip, added: p.openings.length === n0 + 1, o: { id: o.id, type: o.type, arch: o.arch, w: o.w, h: o.h }, svg: document.querySelectorAll('#plan .arka, svg .arka').length, wall: { a: w.a, b: w.b, t: w.t } };
  });
  chk(!r1.err && r1.chip, 'įrankio „Durys“ parinktyse yra „Arka“', JSON.stringify(r1));
  chk(r1.added && r1.o.type === 'opening' && r1.o.arch === true, 'arka padėta: anga be durų su o.arch', JSON.stringify(r1.o));
  chk(r1.svg >= 1, 'plane – brūkšninis arkos lankas (.arka)', r1.svg);
  await pg.evaluate(() => N.App.setTool && N.App.setTool('select'));
  await settle(pg);

  // 2) sąmata: arkos lanko eilutė, susieta su anga; kaina didėja
  const r2 = await pg.evaluate((id) => {
    const D = N.Core.derive(N.App.p), L = D.cost.lines.filter((l) => l.b && (l.b.el || []).some((e) => e.k === 'opening' && e.id === id));
    const o = N.App.p.openings.find((q) => q.id === id);
    const tot = D.cost.total; o.arch = false; N.Core.derive.invalidate(N.App.p); const plain = N.Core.derive(N.App.p).cost.total; o.arch = true; N.Core.derive.invalidate(N.App.p);
    return { names: L.map((l) => l.name + ' ' + l.qty + ' ' + l.unit), total: tot, plain, len: N.Arch.len(o), rise: N.Arch.rise(o) };
  }, r1.o.id);
  chk(r2.names.some((n) => /Arkos lanko/.test(n)), 'sąmatoje – „Arkos lanko įrengimas“ (susieta su anga)', JSON.stringify(r2));
  chk(Math.abs(r2.rise - 50) < 0.01 && Math.abs(r2.len - Math.PI * 50) < 0.5, 'pusapvalė arka 100 cm: pakilimas 50, lanko ilgis π·50', r2.rise + ' / ' + r2.len);
  chk(r2.total > r2.plain, 'arka brangesnė nei tokio pat dydžio anga be durų', r2.plain + ' → ' + r2.total);

  // 3) 3D: spindulys statmenai sienai per arkos kampą (virš lanko pradžios) – atsimuša į sieną; per vidurį žemiau viršūnės – kiaurai
  const ray = (id, dx, dy) => pg.evaluate(([id, dx, dy]) => {
    const T = window.THREE, A = N.App, p = A.p, v = A.v3, o = p.openings.find((q) => q.id === id), G = N.G;
    const at = N.levelGeom(p, o.level).openings.find((x) => x.o.id === id), w = at.wall, Lw = G.dist(w.a, w.b);
    const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
    const s = at.along + dx, z = N.levelZ(p, o.level) + (o.sill || 0) + dy;
    const c = [w.a[0] + u[0] * s, w.a[1] + u[1] * s];
    const from = new T.Vector3((c[0] + n[0] * 60) / 100, z / 100, (c[1] + n[1] * 60) / 100), dir = new T.Vector3(-n[0], 0, -n[1]);
    const rc = new T.Raycaster(from, dir, 0, 1.2);
    const meshes = []; v.root.traverse((m) => { if (m.isMesh && m.visible && !(m.userData && m.userData.pick && m.userData.pick.kind === 'item')) meshes.push(m); });
    const hit = rc.intersectObjects(meshes, false).filter((h) => !(h.object.userData && /furn|item|light/.test(h.object.userData.part || '')))[0];
    return hit ? { d: +hit.distance.toFixed(3), part: hit.object.userData.part || '' } : null;
  }, [id, dx, dy]);
  const corner = await ray(r1.o.id, -45, 225), mid = await ray(r1.o.id, 0, 200), above = await ray(r1.o.id, 0, 240);
  chk(corner && corner.d < 0.62, '3D: arkos kampe (x −45, h 225) – siena (užpildas virš lanko)', JSON.stringify(corner));
  chk(!mid || mid.d > 0.62 + r1.wall.t / 100, '3D: arkos viduryje (h 200 < viršūnė 230) – kiaurai', JSON.stringify(mid));
  chk(above && above.d < 0.62, '3D: virš arkos (h 240) – siena', JSON.stringify(above));

  // 4) skydelis: pažymėjus – „Arka“ ir pakilimas; pakeitus pakilimą į 30 – kinta lanko ilgis
  const r4 = await pg.evaluate((id) => {
    const A = N.App; A.select({ kind: 'opening', id }); A.renderPanel();
    const html = document.body.innerHTML, inp = document.querySelector('[data-arch-rise]');
    const has = /Arka \(lenktas viršus\)/.test(html) && !!inp;
    if (inp) { inp.value = '30'; inp.dispatchEvent(new Event('change', { bubbles: true })); }
    const o = A.p.openings.find((q) => q.id === id);
    return { has, rise: N.Arch.rise(o), arch: o.arch };
  }, r1.o.id);
  chk(r4.has, 'skydelyje – „Arka (lenktas viršus)“ ir pakilimo laukas', JSON.stringify(r4));
  chk(Math.abs(r4.rise - 30) < 0.01, 'pakilimas pakeistas į 30 cm (segmentinė arka)', JSON.stringify(r4));

  // 5) arkinis langas: o.arch langui – 3D užpildas ir sąmatos priedas
  const r5 = await pg.evaluate(() => {
    const A = N.App, p = A.p, o = p.openings.find((q) => q.kind === 'window' && q.level === 0 && q.w >= 80);
    if (!o) return { err: 'nėra lango' };
    const c0 = N.Core.openingCost(o); o.arch = true; const c1 = N.Core.openingCost(o); A.commit();
    const D = N.Core.derive(p), L = D.cost.lines.filter((l) => l.b && (l.b.el || []).some((e) => e.k === 'opening' && e.id === o.id));
    return { id: o.id, w: o.w, h: o.h, c0, c1, names: L.map((l) => l.name) };
  });
  chk(!r5.err && r5.c1 > r5.c0 && r5.names.some((n) => /Arkinio lango/.test(n)), 'arkinis langas: sąmatoje lenkto viršaus priedas', JSON.stringify(r5));
  await settle(pg);
  const wc = await ray(r5.id, -r5.w / 2 + 4, r5.h - 3);
  chk(wc && wc.d < 0.62, '3D: arkinio lango kampas uždengtas siena', JSON.stringify(wc));

  // 6) be o.arch projektas nesikeičia (opt-in): nuėmus arką – kaina kaip pradžioje
  const r6 = await pg.evaluate(([id1, id2]) => { const p = N.App.p; p.openings = p.openings.filter((q) => q.id !== id1); delete p.openings.find((q) => q.id === id2).arch; N.App.commit(); return N.Core.derive(p).cost.total; }, [r1.o.id, r5.id]);
  chk(Math.abs(r6 - cost0) < 0.01, 'nuėmus arkas – sąmata kaip pradžioje', cost0 + ' / ' + r6);

  chk(!errs.length, '0 klaidų', errs.slice(0, 3).join(' | '));
  console.log('ARCH-ARKA: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
}
run().catch((e) => { console.error(e); srv.close(); process.exit(1); });
