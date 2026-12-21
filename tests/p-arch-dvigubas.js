// VISKAS NAMUOSE / Architektūra (P): dvigubas aukštis ir antresolė (app/js/p-architektura.js).
// Projektas: 1 a. svetainė 6×8 m + virtuvė + miegamasis; 2 a. miegamasis (0..10 × 0..4 m) ir koridorius (0..10 × 4..8 m) – kerta svetainę.
// Tikrinama: patalpos skydelyje „Dvigubas aukštis“ → 2 a. tuštuma virš svetainės (dblOf), viršutinės patalpos apkarpomos, perdangos ir lubų
// nėra (D.slabs, sąmata), turėklas prie koridoriaus (LAI-05), siena prie miegamojo, 3D be lubų; antresolė (2 m gylio, viršuje) – patalpa su
// perdanga ir plotu, turėklas ties kraštu; laiptai į antresolę (viršus ties kraštu, turėkle tarpas, nekerta sienų, 3D); išjungus – perdanga grįžta;
// vienaaukščiame name – pridedamas aukštas (pastogė + tuštuma), stogas ir sąmata skaičiuojasi; atšaukimas; 0 konsolės klaidų.
// Paleidimas: node tests/p-arch-dvigubas.js  (paskutinė eilutė „ARCH-DVIGUBAS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForTimeout(1200);
  const wait = (ms) => pg.waitForTimeout(ms);

  await pg.evaluate(() => {
    const R = (id, level, type, x0, y0, x1, y1) => ({ id, level, type, name: (N.ROOM_TYPES[type] || {}).name, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
    const p = JSON.parse(JSON.stringify(N.App.p));
    p.levels = [{ idx: 0, height: 270, slab: 30 }, { idx: 1, height: 260, slab: 30 }];
    p.items = [{ id: 'bed1', cat: 'bed-double', level: 1, x: 200, y: 200, rot: 0 }]; p.openings = []; p.walls = []; p.roofs = []; p.supports = [];
    p.roof = Object.assign({}, p.roof, { type: 'gable', pitch: 35, overhang: 40 });
    p.rooms = [R('lv', 0, 'living', 0, 0, 600, 800), R('kt', 0, 'kitchen', 600, 0, 1000, 400), R('bd', 0, 'bedroom', 600, 400, 1000, 800),
      R('u1', 1, 'bedroom', 0, 0, 1000, 400), R('u2', 1, 'corridor', 0, 400, 1000, 800)];
    N.App.setProject(N.normalize(p), true); N.App.setLevel(0);
  });
  await wait(500);
  const S = () => pg.evaluate(() => {
    const p = N.App.p, D = N.Core.derive(p), est = N.estimate(p);
    const mid = D.slabs.filter((s) => s.kind === 'mid' && s.li === 0).reduce((s, d) => s + d.area, 0);
    const rail = est.lines.filter((l) => l.id === 'LAI-05').reduce((s, l) => s + l.qty, 0);
    const lvCeil = est.lines.filter((l) => /Svetainė/.test(l.name) && /lubos|Lubos/i.test(l.name)).length;
    const ar = N.Core.areas(p), l1 = ar.levels.find((l) => l.li === 1);
    return { mid, rail, lvCeil, total: est.total, l1naud: l1 ? l1.naud : 0, rooms: p.rooms.map((r) => ({ id: r.id, t: r.type, l: r.level, b: N.G.bbox(r.pts), dblOf: r.dblOf, mezzOf: r.mezzOf })), items: p.items.map((i) => Object.assign({}, i)) };
  });
  const s0 = await S();

  // 1) skydelis: dvigubas aukštis
  const ui = await pg.evaluate(async () => {
    const A = N.App; A.select({ kind: 'room', id: 'lv' }); A.renderPanel && A.renderPanel(); await new Promise((r) => setTimeout(r, 200));
    const b1 = document.querySelector('[data-arch="dbl1"]');
    if (!b1) return { b1: false };
    b1.click(); await new Promise((r) => setTimeout(r, 300));
    return { b1: true, on: !!document.querySelector('[data-arch="dbl1"].on'), mezzChips: document.querySelectorAll('[data-arch="mezz"]').length };
  });
  chk(ui.b1 && ui.on, 'Patalpos skydelyje – „Dvigubas aukštis“, paspaudus pažymėtas', JSON.stringify(ui));
  const s1 = await S();
  const vd = s1.rooms.find((r) => r.t === 'void' && r.dblOf === 'lv'), u1 = s1.rooms.find((r) => r.id === 'u1'), u2 = s1.rooms.find((r) => r.id === 'u2');
  chk(vd && vd.l === 1 && vd.b.x0 === 0 && vd.b.x1 === 600 && vd.b.y1 === 800, '2 a. virš svetainės – tuštuma (dblOf)', JSON.stringify(vd));
  chk(u1 && u2 && u1.b.x0 === 600 && u1.b.x1 === 1000 && u2.b.x0 === 600 && u2.b.y0 === 400, 'Viršutinės patalpos apkarpytos (be dalies virš svetainės)', JSON.stringify([u1 && u1.b, u2 && u2.b]));
  chk(!s1.items.some((i) => i.id === 'bed1'), 'Baldas tuštumos vietoje pašalintas');
  chk(Math.abs(s0.mid - 80) < 0.2 && Math.abs(s1.mid - 32) < 0.2, 'Perdanga virš svetainės pašalinta (D.slabs 80 → 32 m²)', s0.mid + ' → ' + s1.mid);
  chk(Math.abs(s1.rail - 4) < 0.05 && s0.rail === 0, 'Sąmatoje – turėklas prie koridoriaus 4 m (LAI-05)', s1.rail);
  chk(s0.lvCeil > 0 ? s1.lvCeil === 0 : s1.lvCeil === 0, 'Sąmatoje svetainės lubų apdailos nebėra', s0.lvCeil + ' → ' + s1.lvCeil);
  chk(s1.total < s0.total && isFinite(s1.total), 'Sąmatos suma mažesnė (be perdangos ir lubų, su turėklu)', Math.round(s0.total) + ' → ' + Math.round(s1.total));
  const t3 = await pg.evaluate(async () => {
    const A = N.App; A.v3.rebuild(); await new Promise((r) => setTimeout(r, 300));
    const ms = []; A.v3.root.traverse((o) => { if (o.isMesh) ms.push(o); });
    const hit = (part, x, z) => ms.some((o) => { if (o.userData.part !== part) return false; o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); return x >= bb.min.x && x <= bb.max.x && z >= bb.min.z && z <= bb.max.z && bb.max.y < 5.5 && bb.min.y > 2.0; });
    const g1 = N.levelGeom(A.p, 1);
    const wallOn = (x, y0, y1) => g1.walls.some((w) => Math.abs(w.a[0] - x) < 1 && Math.abs(w.b[0] - x) < 1 && Math.min(w.a[1], w.b[1]) <= y0 + 1 && Math.max(w.a[1], w.b[1]) >= y1 - 1);
    return { ceilLv: hit('ceil', 3, 6), slabLv: hit('slab', 3, 6), ceilKt: hit('ceil', 8, 2), rails: ms.filter((o) => o.userData.part === 'rail').length, wallBd: wallOn(600, 0, 400), wallCr: wallOn(600, 400, 800) };
  });
  chk(!t3.ceilLv && !t3.slabLv && t3.ceilKt, '3D: virš svetainės nėra lubų ir perdangos (virš virtuvės – yra)', JSON.stringify(t3));
  chk(t3.rails >= 2 && t3.wallBd && !t3.wallCr, '3D: turėklas prie koridoriaus, siena prie miegamojo', JSON.stringify(t3));

  // 2) antresolė viršuje, 2 m
  const mz = await pg.evaluate(async () => {
    const A = N.App; A.setLevel(0); A.select({ kind: 'room', id: 'lv' }); await new Promise((r) => setTimeout(r, 200));
    const inp = document.querySelector('#f-mezzd'); if (!inp) return { inp: false };
    inp.value = '200';
    const c = document.querySelector('[data-arch="mezz"][data-side="n"]'); c.click(); await new Promise((r) => setTimeout(r, 300));
    return { inp: true, mezzType: N.ROOM_ORDER.includes('mezz'), stairBtn: !!document.querySelector('[data-arch="stair"]') };
  });
  const s2 = await S();
  const m = s2.rooms.find((r) => r.t === 'mezz' && r.mezzOf === 'lv'), vd2 = s2.rooms.find((r) => r.t === 'void' && r.dblOf === 'lv');
  chk(mz.inp && mz.mezzType && mz.stairBtn, 'Skydelyje – antresolės pusė, gylis, laiptų mygtukas; tipas „Antresolė“ sąraše', JSON.stringify(mz));
  chk(m && m.b.y0 === 0 && m.b.y1 === 200 && m.b.x1 === 600 && vd2 && vd2.b.y0 === 200, 'Antresolė 6 × 2 m viršuje, likusi dalis – tuštuma', JSON.stringify([m && m.b, vd2 && vd2.b]));
  chk(Math.abs(s2.mid - 44) < 0.2, 'Perdanga po antresole yra (32 + 12 m²)', s2.mid);
  chk(Math.abs(s2.rail - 10) < 0.05, 'Turėklas: antresolės kraštas 6 m + koridorius 4 m', s2.rail);
  chk(s2.l1naud - s1.l1naud > 9, 'Antresolė įskaičiuojama į 2 a. naudingąjį plotą', s1.l1naud + ' → ' + s2.l1naud);

  // 3) laiptai į antresolę
  const st = await pg.evaluate(async () => {
    const A = N.App; A.select({ kind: 'room', id: 'lv' }); await new Promise((r) => setTimeout(r, 150));
    const b = document.querySelector('[data-arch="stair"]'); b.click(); await new Promise((r) => setTimeout(r, 300));
    const it = A.p.items.find((i) => i.mezzOf === 'lv');
    if (!it) return { it: false };
    const top = N.G.rot([0, -it.d / 2], (it.rot * Math.PI) / 180);
    A.v3.rebuild(); await new Promise((r) => setTimeout(r, 300));
    let stair3d = false; A.v3.root.traverse((o) => { if (o.userData && (o.userData.itemId === it.id || o.userData.id === it.id || (o.userData.pick && o.userData.pick.id === it.id))) stair3d = true; });
    const est = N.estimate(A.p);
    const v = A.v3, z1 = N.levelZ(A.p, 1) / 100, nearTop = v._floorAt(it.x, it.y - it.d / 2 + 15, 0, z1 - 0.1);
    const wd1 = v.wd && v.wd.get(1), obst = wd1 ? wd1.segs.filter((q) => q.obst).length : -1;
    const walk = { lvl: nearTop.level, y: +(nearTop.y - z1).toFixed(2), obst };
    return { walk, it: true, topY: it.y + top[1], x: it.x, clash: N.stairClash ? N.stairClash(A.p, it).bad : null, geomOk: N.stairGeom(it, A.p).ok, stair3d, lai: est.lines.filter((l) => /^LAI-0[1-3]/.test(l.id)).length, rails: N.voidRails(A.p, 1).reduce((s, q) => s + N.G.dist(q.a, q.b), 0) };
  });
  chk(st.it && Math.abs(st.topY - 200) < 1, 'Laiptai į antresolę: viršus ties antresolės kraštu (y = 2 m)', JSON.stringify(st));
  chk(st.clash === 0, 'Laiptai nekerta sienų', JSON.stringify(st));
  chk(st.geomOk && st.lai > 0 && st.stair3d, 'Laiptų geometrija tinkama, sąmatoje ir 3D', JSON.stringify(st));
  chk(st.walk && st.walk.lvl === 1 && Math.abs(st.walk.y) < 0.2 && st.walk.obst >= 2, 'Ėjimas: laiptų viršuje – 2 aukštas (antresolė); turėklai – kliūtys', JSON.stringify(st.walk));
  chk(Math.abs(st.rails - 900) < 2, 'Turėkle ties laiptų viršumi – 1 m tarpas (10 → 9 m)', st.rails);

  // 4) išjungus – perdanga grįžta; atšaukimas grąžina
  const off = await pg.evaluate(async () => {
    const A = N.App; A.select({ kind: 'room', id: 'lv' }); await new Promise((r) => setTimeout(r, 150));
    document.querySelector('[data-arch="dbl0"]').click(); await new Promise((r) => setTimeout(r, 300));
    const D = N.Core.derive(A.p), mid = D.slabs.filter((s) => s.kind === 'mid' && s.li === 0).reduce((s, d) => s + d.area, 0);
    const r = { mid, voids: A.p.rooms.filter((q) => N.isVoid(q)).length, stairs: A.p.items.filter((i) => i.mezzOf).length };
    A.undo(); await new Promise((r) => setTimeout(r, 300));
    r.undoVoids = A.p.rooms.filter((q) => N.isVoid(q) && q.dblOf === 'lv').length;
    return r;
  });
  chk(Math.abs(off.mid - 80) < 0.2 && off.voids === 0 && off.stairs === 0, 'Išjungus – tuštuma tampa patalpa, perdanga 80 m²', JSON.stringify(off));
  chk(off.undoVoids === 1, 'Atšaukimas grąžina dvigubą aukštį', JSON.stringify(off));

  // 5) vienaaukštis namas – pridedamas aukštas
  const one = await pg.evaluate(async () => {
    const A = N.App; A.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 800));
    const p = A.p, n0 = p.levels.length;
    const lv = p.rooms.filter((r) => r.level === 0 && r.type === 'living').sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts))[0];
    if (!lv) return { lv: false };
    A.setLevel(0); A.select({ kind: 'room', id: lv.id }); await new Promise((r) => setTimeout(r, 200));
    const b = document.querySelector('[data-arch="dbl1"]'); if (!b) return { btn: false };
    b.click(); await new Promise((r) => setTimeout(r, 400));
    const q = A.p, est = N.estimate(q), m = N.RoofGeo.model(q);
    return { n0, n1: q.levels.length, attic: q.rooms.filter((r) => r.level === 1 && r.type === 'attic').length, vd: q.rooms.filter((r) => r.level === 1 && N.isVoid(r) && r.dblOf === lv.id).length, est: isFinite(est.total) && est.total > 0, roof: (m.roofs || []).length > 0 };
  });
  chk(one.n0 === 1 && one.n1 === 2 && one.attic >= 1 && one.vd === 1, 'Vienaaukščiame – pridedamas aukštas: pastogė + tuštuma virš svetainės', JSON.stringify(one));
  chk(one.est && one.roof, 'Stogas ir sąmata skaičiuojasi', JSON.stringify(one));

  await wait(300);
  chk(!errs.length, 'Konsolėje klaidų nėra', errs.slice(0, 5).join(' | '));
  await b.close(); srv.close();
  console.log(failN ? `ARCH-DVIGUBAS: KLAIDA ${failN} iš ${okN + failN}` : `ARCH-DVIGUBAS: OK ${okN}/${okN}`);
  process.exit(failN ? 1 : 0);
})();
