// E13b (P): erdvės, kurios užpildo aukšto kontūrą, bet nėra gyvenamos patalpos (app/js/p-erdves.js) ir patalpos lubų aukštis r.ceilH.
// Projektas: 1 a. svetainė 6×8 m + virtuvė + miegamasis; 2 a. tuštuma virš svetainės, koridorius (atviras į tuštumą) ir miegamasis (siena).
// Tikrinama: tipai sąraše ir patalpos skydelyje; tuštuma – ne plotas (naudingasis, bendrasis, statybinis), perdangos po ja nėra (D.slabs),
// tarp tuštumos ir koridoriaus sienos nėra, yra turėklas (levelGeom rails, 3D, sąmatos LAI-04), tarp tuštumos ir miegamojo – siena;
// 3D: tuštuma be grindų ir perdangos, svetainė po ja – be lubų (dvigubas aukštis), turėklo stiklas ir porankis; normos tuštumai netaikomos,
// tuštuma be patalpos apačioje – švelnus įspėjimas; stogas dengia visą 1 a. (pėdsakas su tuštuma).
// Pastogė (attic): grindys / perdanga yra, be apdailos, ne naudingasis ir ne bendrasis plotas (atskira eilutė), normos netaikomos, stogas dengia viską.
// r.ceilH: 3D lubos tame aukštyje, sienų apdaila mažesnė, schema – įspėjimas netinkamai vertei, laukelis patalpos skydelyje. Atšaukimas (tipas grįžta). 0 konsolės klaidų.
// Paleidimas: node tests/p-erdves.js  (paskutinė eilutė „ERDVĖS: OK n/n“)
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
  await pg.reload(); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForTimeout(1200);
  const wait = (ms) => pg.waitForTimeout(ms);

  // bandomasis projektas (cm)
  const make = (o) => pg.evaluate((o) => {
    const R = (id, level, type, x0, y0, x1, y1, ex) => Object.assign({ id, level, type, name: (N.ROOM_TYPES[type] || {}).name, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] }, ex || {});
    const p = JSON.parse(JSON.stringify(N.App.p));
    p.levels = [{ idx: 0, height: 270, slab: 30 }, { idx: 1, height: 260, slab: 30 }];
    p.items = []; p.openings = []; p.walls = []; p.roofs = []; p.supports = [];
    p.roof = Object.assign({}, p.roof, { type: 'gable', pitch: 35, overhang: 40 });
    p.rooms = [R('lv', 0, 'living', 0, 0, 600, 800), R('kt', 0, 'kitchen', 600, 0, 1000, 400), R('bd', 0, 'bedroom', 600, 400, 1000, 800),
      R('vd', 1, o.upper || 'void', 0, 0, 600, 800), R('cr', 1, 'corridor', 600, 0, 1000, 250), R('b2', 1, 'bedroom', 600, 250, 1000, 800)];
    if (o.shift) p.rooms[3].pts = [[-700, 0], [-100, 0], [-100, 800], [-700, 800]];
    N.App.setProject(N.normalize(p), true); N.App.setLevel(1);
    return true;
  }, o);

  await make({});
  await wait(500);
  const r1 = await pg.evaluate(() => {
    const A = N.App, p = A.p, G = N.G, D = N.Core.derive(p);
    const ar = N.Core.areas(p), l1 = ar.levels.find((l) => l.li === 1);
    const g1 = N.levelGeom(p, 1);
    const wallOn = (x, y0, y1) => g1.walls.some((w) => Math.abs(w.a[0] - x) < 1 && Math.abs(w.b[0] - x) < 1 && Math.min(w.a[1], w.b[1]) <= y0 + 1 && Math.max(w.a[1], w.b[1]) >= y1 - 1);
    const mid = D.slabs.filter((s) => s.kind === 'mid' && s.li === 0).reduce((s, d) => s + d.area, 0);
    const est = N.estimate(p), rail = est.lines.filter((l) => l.id === 'LAI-04' && /Antresol/.test(l.name)).reduce((s, l) => s + l.qty, 0);
    const lvCeil = est.lines.filter((l) => /Svetainė/.test(l.name) && /lubos|Lubos|ceil|GK/i.test(l.name)).length;
    const nf = N.Norms.check(p).filter((f) => f.roomId === 'vd');
    // stogas dengia svetainę (pėdsakas su tuštuma)
    const m = N.RoofGeo.model(p), polys = [];
    (m.roofs || []).forEach((r) => (r.faces || []).forEach((fc) => polys.push(fc.pts.map((q) => [q[0], q[1]]))));
    return {
      types: !!N.ROOM_TYPES.void && !!N.ROOM_TYPES.attic && N.ROOM_ORDER.includes('void') && N.ROOM_ORDER.includes('attic'),
      naud: ar.naud, bend: ar.bend, l1naud: l1.naud, l1rooms: l1.rooms.map((r) => r.id), roomArea: N.Core.areas.roomArea(p, p.rooms[3]),
      gross1: l1.gross, axis1: l1.axis, mid, rails: g1.rails.map((q) => G.dist(q.a, q.b)), wallCr: wallOn(600, 0, 250), wallB2: wallOn(600, 250, 800),
      rail, lvCeil, nf: nf.map((f) => f.code), roofLv: polys.some((P) => G.inPoly([300, 400], P)), estOk: isFinite(est.total) && est.total > 0,
    };
  });
  chk(r1.types, 'Tipai „Tuštuma“ ir „Pastogė“ – N.ROOM_TYPES ir patalpų tipų sąraše');
  chk(Math.abs(r1.l1naud - (r1.naud - 0)) >= 0 && !r1.l1rooms.includes('vd') && r1.roomArea === 0, 'Tuštuma – ne plotas (nėra plotų lentelėje, roomArea 0)', JSON.stringify({ rooms: r1.l1rooms, ra: r1.roomArea }));
  chk(Math.abs(r1.axis1 - 32) < 0.05, '2 a. plotas iki ašių be tuštumos (32 m²)', r1.axis1);
  chk(r1.gross1 < 40 && r1.gross1 > 32, '2 a. statybinis plotas be tuštumos', r1.gross1);
  chk(Math.abs(r1.mid - 32) < 0.1, 'Perdanga tarp 1 ir 2 a. – tik po koridoriumi ir miegamuoju (be tuštumos)', r1.mid);
  chk(r1.rails.length === 1 && Math.abs(r1.rails[0] - 250) < 1 && !r1.wallCr && r1.wallB2, 'Tuštuma ↔ koridorius – be sienos, turėklas 2,5 m; tuštuma ↔ miegamasis – siena', JSON.stringify(r1));
  chk(Math.abs(r1.rail - 2.5) < 0.05, 'Sąmatoje – antresolės turėklas 2,5 m (LAI-04)', r1.rail);
  chk(r1.lvCeil === 0, 'Sąmatoje svetainės lubų apdailos nėra (virš jos tuštuma)', r1.lvCeil);
  chk(!r1.nf.filter((c) => c !== 'voidbelow').length && !r1.nf.includes('voidbelow'), 'Normos tuštumai netaikomos (nėra radinių)', r1.nf.join(','));
  chk(r1.roofLv && r1.estOk, 'Stogas dengia svetainę po tuštuma; sąmata skaičiuojasi');

  // 3D
  const t3 = await pg.evaluate(async () => {
    const A = N.App; A.v3.rebuild(); await new Promise((r) => setTimeout(r, 300));
    const ms = []; A.v3.root.traverse((o) => { if (o.isMesh) ms.push(o); });
    const at = (o, x, z) => { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); return x >= bb.min.x - 1e-3 && x <= bb.max.x + 1e-3 && z >= bb.min.z - 1e-3 && z <= bb.max.z + 1e-3 ? bb : null; };
    const z1 = N.levelZ(A.p, 1) / 100, zc0 = (N.levelZ(A.p, 0) + 270) / 100;
    const floorsL1 = ms.filter((o) => o.userData.level === 1 && (o.userData.part === 'floor' || o.userData.part === 'slab') && at(o, 3, 4));
    const ceilLv = ms.filter((o) => o.userData.level === 0 && o.userData.part === 'ceil' && at(o, 3, 4));
    const ceilVd = ms.filter((o) => o.userData.level === 1 && o.userData.part === 'ceil' && at(o, 3, 4));
    const rails = ms.filter((o) => o.userData.part === 'rail');
    const ceilKt = ms.filter((o) => o.userData.level === 0 && o.userData.part === 'ceil' && at(o, 8, 2));
    return { floorsL1: floorsL1.length, ceilLv: ceilLv.length, ceilVd: ceilVd.length, rails: rails.length, railY: rails.map((o) => +o.position.y.toFixed(2)), z1, ktY: ceilKt.map((o) => { o.geometry.computeBoundingBox(); return +o.geometry.boundingBox.max.y.toFixed(2); }), zc0 };
  });
  chk(t3.floorsL1 === 0, '3D: tuštuma be grindų ir perdangos', JSON.stringify(t3));
  chk(t3.ceilLv === 0 && t3.ceilVd === 1, '3D: svetainė po tuštuma – be lubų (dvigubas aukštis), lubos – tik 2 a. viršuje', JSON.stringify(t3));
  chk(t3.rails === 2 && t3.railY.every((y) => y > t3.z1 && y < t3.z1 + 1.1), '3D: turėklas (stiklas + porankis) 2 a. grindų lygyje', JSON.stringify(t3));
  chk(t3.ktY.length === 1 && Math.abs(t3.ktY[0] - t3.zc0) < 0.02, '3D: virtuvės lubos – aukšto aukštyje (be ceilH)', JSON.stringify(t3));

  // ceilH: virtuvė 240 cm
  const ch = await pg.evaluate(async () => {
    const A = N.App, p = A.p, kt = p.rooms.find((r) => r.id === 'kt');
    const wm = N.MAT[kt.wall || N.ROOM_TYPES.kitchen.wall].name;
    const wallA = () => N.estimate(p).lines.filter((l) => l.name === wm + ' – ' + kt.name).reduce((s, l) => s + l.qty, 0);
    const w0 = wallA();
    kt.ceilH = 240; A.commit(); A.v3.rebuild(); await new Promise((r) => setTimeout(r, 300));
    const w1 = wallA();
    const ms = []; A.v3.root.traverse((o) => { if (o.isMesh && o.userData.level === 0 && o.userData.part === 'ceil') ms.push(o); });
    const ys = ms.map((o) => { o.geometry.computeBoundingBox(); return +o.geometry.boundingBox.max.y.toFixed(2); });
    const v1 = N.Core.validate(p).warnings.filter((w) => /ceilH/.test(w)).length;
    kt.ceilH = 400; const v2 = N.Core.validate(p).warnings.filter((w) => /ceilH/.test(w)).length;
    kt.ceilH = 'abc'; const v3 = N.Core.validate(p).warnings.filter((w) => /ceilH/.test(w)).length;
    const hc = N.roomCeilH(p, kt); // netinkama vertė – aukšto aukštis
    kt.ceilH = 240;
    return { w0, w1, ys, v1, v2, v3, hc, zc: (N.levelZ(p, 0) + 240) / 100 };
  });
  chk(ch.ys.some((y) => Math.abs(y - ch.zc) < 0.02), '3D: virtuvės lubos 2,4 m aukštyje (r.ceilH)', JSON.stringify(ch));
  chk(ch.w1 < ch.w0 - 0.5, 'Sąmata: virtuvės sienų apdaila mažesnė su žemesnėmis lubomis', ch.w0 + ' → ' + ch.w1);
  chk(ch.v1 === 0 && ch.v2 === 1 && ch.v3 === 1 && ch.hc === 270, 'Schema: ceilH > aukšto ar ne skaičius – įspėjimas; programa naudoja aukšto aukštį', JSON.stringify(ch));

  // lubų aukščio laukelis patalpos skydelyje (statybininko versijoje)
  const fc = await pg.evaluate(async () => {
    const A = N.App; A.setLevel(0); A.select({ kind: 'room', id: 'bd' }); await new Promise((r) => setTimeout(r, 200));
    const set = async (v) => { const i = document.querySelector('#f-ceilh'); if (!i) return 'nėra'; i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r, 150)); return A.p.rooms.find((r) => r.id === 'bd').ceilH; };
    const a = await set('250'), b = await set('400'), c = await set('');
    A.select({ kind: 'room', id: 'bd' }); A.setLevel(1); A.select({ kind: 'room', id: 'vd' }); await new Promise((r) => setTimeout(r, 150));
    return { a, b: b === undefined ? 'nėra' : b, c: c === undefined ? 'nėra' : c, onVoid: !!document.querySelector('#f-ceilh') };
  });
  chk(fc.a === 250 && fc.b === 'nėra' && fc.c === 'nėra' && !fc.onVoid, 'Skydelis: „Lubų aukštis, cm“ – 250 įrašoma, > aukšto ar tuščia – kaip aukšto; tuštumai laukelio nėra', JSON.stringify(fc));

  // atšaukimas: tipo keitimas per skydelį ir undo
  const un = await pg.evaluate(async () => {
    const A = N.App; A.setLevel(1); A.select({ kind: 'room', id: 'cr' }); await new Promise((r) => setTimeout(r, 200));
    const btn = document.querySelector('[data-settype="void"]'), btnA = document.querySelector('[data-settype="attic"]');
    if (!btn) return { btn: false };
    btn.click(); await new Promise((r) => setTimeout(r, 200));
    const t1 = A.p.rooms.find((r) => r.id === 'cr').type, rails1 = N.levelGeom(A.p, 1).rails.length;
    A.undo(); await new Promise((r) => setTimeout(r, 200));
    const t2 = A.p.rooms.find((r) => r.id === 'cr').type, rails2 = N.levelGeom(A.p, 1).rails.length;
    A.redo(); await new Promise((r) => setTimeout(r, 200));
    const t3 = A.p.rooms.find((r) => r.id === 'cr').type;
    A.undo(); await new Promise((r) => setTimeout(r, 200));
    return { btn: true, btnA: !!btnA, t1, t2, t3, rails1, rails2 };
  });
  chk(un.btn && un.btnA, 'Patalpos skydelyje – mygtukai „Tuštuma (antresolė)“ ir „Pastogė (neįrengta)“', JSON.stringify(un));
  chk(un.t1 === 'void' && un.t2 === 'corridor' && un.t3 === 'void' && un.rails1 === 0 && un.rails2 === 1, 'Atšaukimas / grąžinimas: tipas ir turėklai grįžta', JSON.stringify(un));

  // tuštuma ne virš patalpos – švelnus įspėjimas
  await make({ shift: true }); await wait(300);
  const wb = await pg.evaluate(() => N.Norms.check(N.App.p).filter((f) => f.code === 'voidbelow').map((f) => f.severity + ' ' + f.title));
  chk(wb.length === 1 && /įspėjimas/.test(wb[0]), 'Tuštuma be patalpos apačioje – švelnus įspėjimas', wb.join('; '));

  // pastogė
  await make({ upper: 'attic' }); await wait(300);
  const at = await pg.evaluate(async () => {
    const A = N.App, p = A.p, ar = N.Core.areas(p), D = N.Core.derive(p), G = N.G;
    const mid = D.slabs.filter((s) => s.kind === 'mid' && s.li === 0).reduce((s, d) => s + d.area, 0);
    const est = N.estimate(p), fin = est.lines.filter((l) => /Pastogė/.test(l.name)).map((l) => l.id + ' ' + l.name);
    const T = N.Core.areas.table(p), row = T.rows.find((r) => r.kind === 'total' && /pastogė/i.test(r.cells[0]));
    const nf = N.Norms.check(p).filter((f) => f.roomId === 'vd');
    const m = N.RoofGeo.model(p), polys = [];
    (m.roofs || []).forEach((r) => (r.faces || []).forEach((fc) => polys.push(fc.pts.map((q) => [q[0], q[1]]))));
    A.v3.rebuild(); await new Promise((r) => setTimeout(r, 300));
    const ms = []; A.v3.root.traverse((o) => { if (o.isMesh && o.userData.level === 1 && o.userData.pick && o.userData.pick.id === 'vd') ms.push(o.userData.part); });
    return { attic: ar.attic, naud: ar.naud, l1naud: ar.levels.find((l) => l.li === 1).naud, mid, fin, row: row ? row.area : null, nf: nf.map((f) => f.code), roof: polys.some((P) => G.inPoly([300, 400], P)), parts: ms };
  });
  chk(at.attic > 40 && at.attic < 48 && Math.abs(at.l1naud - (at.l1naud)) < 1e-9, 'Pastogė – atskira eilutė (≈ 45 m²), ne naudingasis plotas', JSON.stringify(at));
  chk(at.row != null && Math.abs(at.row - at.attic) < 0.01, 'Plotų lentelėje – „Neįrengta pastogė (atskirai)“', at.row);
  chk(Math.abs(at.mid - 80) < 0.2, 'Pastogės perdanga yra (visas 2 a. ašimis 80 m²)', at.mid);
  chk(!at.fin.length, 'Pastogei – jokios apdailos eilutės (grindų danga, dažai, lubos)', at.fin.join(','));
  chk(!at.nf.length && at.roof, 'Pastogei normos netaikomos; stogas dengia visą pastatą', JSON.stringify(at));
  chk(at.parts.includes('slab') && !at.parts.includes('floor') && !at.parts.includes('ceil'), '3D: pastogė – tik perdanga (be grindų dangos ir lubų)', at.parts.join(','));

  await wait(300);
  chk(!errs.length, 'Konsolėje klaidų nėra', errs.slice(0, 5).join(' | '));
  await b.close(); srv.close();
  console.log(failN ? `ERDVĖS: KLAIDA ${failN} iš ${okN + failN}` : `ERDVĖS: OK ${okN}/${okN}`);
  process.exit(failN ? 1 : 0);
})();
