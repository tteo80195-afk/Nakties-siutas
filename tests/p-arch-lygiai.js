// VISKAS NAMUOSE / Architektūra (P): pusės aukšto lygiai (split-level) – r.floorOff (app/js/p-architektura.js, parts3d/b6-architektura.js).
// Projektas: 1 a. svetainė 6×5 m ir virtuvė 4×5 m, tarp jų durys 90 cm; 2 a. miegamasis.
// Tikrinama: skydelyje „Grindų lygis, cm“ (+60) → planas (užrašas „+0,60 m“, 4 pakopos prie durų virtuvėje), 3D (grindys +0,6 m, podiumas,
// pakopos ir slenkstis), ėjimas (_floorAt: svetainėje +0,6 m, virtuvėje 0, per duris tolygiai, žingsnis < 0,6 m), sąmata (pakelto lygio grindys
// GRI-01, pakopos LAI-02), lubų aukštis 2,1 m (N.roomCeilH); nuleista virtuvė −45 cm (pakopos, sienų juosta, grindys −0,45 m);
// 2 aukšte žemyn negalima (apribojama); išjungus – viskas kaip buvo (sąmata ta pati); 0 konsolės klaidų.
// Paleidimas: node tests/p-arch-lygiai.js  (paskutinė eilutė „ARCH-LYGIAI: OK n/n“)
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
    p.items = []; p.walls = []; p.roofs = []; p.supports = [];
    p.openings = [{ id: 'd1', level: 0, kind: 'door', type: 'int-flat', x: 600, y: 250, w: 90, h: 210, sill: 0, hinge: 'l', flip: false, color: '#f5f5f2', handle: 'lever' }];
    p.roof = Object.assign({}, p.roof, { type: 'gable', pitch: 35, overhang: 40 });
    p.rooms = [R('lv', 0, 'living', 0, 0, 600, 500), R('kt', 0, 'kitchen', 600, 0, 1000, 500), R('b2', 1, 'bedroom', 0, 0, 1000, 500)];
    N.App.setProject(N.normalize(p), true); N.App.setLevel(0);
  });
  await wait(500);
  const est0 = await pg.evaluate(() => N.estimate(N.App.p).total);
  const set = (id, v) => pg.evaluate(async ({ id, v }) => {
    const A = N.App, r = A.p.rooms.find((q) => q.id === id); A.setLevel(r.level); A.select({ kind: 'room', id }); await new Promise((r) => setTimeout(r, 200));
    const i = document.querySelector('#f-flooroff'); if (!i) return 'nėra';
    i.value = String(v); i.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r, 300));
    return A.p.rooms.find((q) => q.id === id).floorOff;
  }, { id, v });
  const v1 = await set('lv', 60);
  chk(v1 === 60, 'Skydelyje „Grindų lygis, cm“ – svetainei +60', v1);
  const r1 = await pg.evaluate(async () => {
    const A = N.App, p = A.p, f = N.Arch.flights(p, 0);
    A.plan.render(); await new Promise((r) => setTimeout(r, 100));
    const svg = document.querySelector('#plan svg, svg#plan, .plan svg') || document.querySelector('svg');
    const html = document.body.innerHTML;
    const est = N.estimate(p);
    const gri = est.lines.filter((l) => l.id === 'GRI-01' && /Pakelto lygio/.test(l.name)), lai = est.lines.filter((l) => l.id === 'LAI-02' && /Pakopos tarp lygių/.test(l.name));
    return { n: f.length, steps: f[0] && f[0].steps, rise: f[0] && f[0].rise, lo: f[0] && f[0].loRoom && f[0].loRoom.id, nx: f[0] && f[0].n[0],
      planSteps: document.querySelectorAll('g.arch-steps[data-steps="4"]').length, planLbl: /\+0,60 m/.test(html),
      gri: gri.map((l) => [l.qty, l.mult, Math.round(l.total || l.sum || 0)]), lai: lai.length, ceil: N.roomCeilH(p, p.rooms[0]), total: est.total };
  });
  chk(r1.n === 1 && r1.steps === 4 && Math.abs(r1.rise - 15) < 0.01 && r1.lo === 'kt' && r1.nx > 0, 'Pakopos: 4 × 15 cm, virtuvėje prie durų', JSON.stringify(r1));
  chk(r1.planSteps === 1 && r1.planLbl, 'Plane – pakopos ir užrašas „+0,60 m“', JSON.stringify(r1));
  chk(r1.gri.length === 1 && Math.abs(r1.gri[0][0] - 30) < 0.1 && Math.abs(r1.gri[0][1] - 6) < 0.01 && r1.lai === 1, 'Sąmatoje – pakelto lygio grindų konstrukcija (30 m² × 6) ir pakopos', JSON.stringify(r1.gri));
  chk(r1.total > est0, 'Sąmatos suma padidėjo', Math.round(est0) + ' → ' + Math.round(r1.total));
  chk(r1.ceil === 210, 'Lubų aukštis pakeltoje patalpoje – 2,10 m (normų patikrai)', r1.ceil);
  const t3 = await pg.evaluate(async () => {
    const A = N.App, v = A.v3; v.rebuild(); await new Promise((r) => setTimeout(r, 300));
    const ms = []; v.root.traverse((o) => { if (o.isMesh) ms.push(o); });
    const bbAt = (part, x, z) => ms.filter((o) => o.userData.part === part).map((o) => { o.geometry.computeBoundingBox(); return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); }).filter((bb) => x >= bb.min.x && x <= bb.max.x && z >= bb.min.z && z <= bb.max.z);
    const z0 = N.levelZ(A.p, 0) / 100;
    const flLv = bbAt('floor', 3, 2.5).map((bb) => +(bb.max.y - z0).toFixed(3)), flKt = bbAt('floor', 8, 2.5).map((bb) => +(bb.max.y - z0).toFixed(3));
    const fa = (x, y) => +(v._floorAt(x, y, 0).y - z0).toFixed(3);
    let maxJump = 0, prev = null, mono = true;
    for (let x = 900; x >= 300; x -= 5) { const y = fa(x, 250); if (prev != null) { maxJump = Math.max(maxJump, Math.abs(y - prev)); if (y < prev - 1e-6) mono = false; } prev = y; }
    return { flLv, flKt, podium: ms.filter((o) => o.userData.part === 'podium').length, steps: ms.filter((o) => o.userData.part === 'steps').length, wLv: fa(300, 250), wKt: fa(900, 250), wMid: fa(600 + 15 + 60, 250), maxJump, mono };
  });
  chk(t3.flLv.some((y) => Math.abs(y - 0.612) < 0.005) && t3.flKt.some((y) => Math.abs(y - 0.012) < 0.005), '3D: svetainės grindys +0,6 m, virtuvės – 0', JSON.stringify(t3));
  chk(t3.podium === 1 && t3.steps === 5, '3D: podiumas, 4 pakopos ir slenkstis', JSON.stringify(t3));
  chk(Math.abs(t3.wLv - 0.6) < 0.001 && Math.abs(t3.wKt) < 0.001 && t3.wMid > 0.05 && t3.wMid < 0.55, 'Ėjimas: svetainėje +0,6 m, virtuvėje 0, pakopose tarpinis', JSON.stringify(t3));
  chk(t3.mono && t3.maxJump < 0.1, 'Ėjimas per duris: aukštis kyla tolygiai (žingsnis < 0,1 m kas 5 cm, riba 0,6 m)', JSON.stringify(t3));

  // nuleista virtuvė
  await set('lv', 0);
  const v2 = await set('kt', -45);
  const r2 = await pg.evaluate(async () => {
    const A = N.App, v = A.v3, f = N.Arch.flights(A.p, 0); v.rebuild(); await new Promise((r) => setTimeout(r, 300));
    const ms = []; v.root.traverse((o) => { if (o.isMesh) ms.push(o); });
    const z0 = N.levelZ(A.p, 0) / 100;
    return { lvOff: A.p.rooms[0].floorOff, n: f.length, steps: f[0] && f[0].steps, lo: f[0] && f[0].lo, lr: f[0] && f[0].loRoom.id, band: ms.filter((o) => o.userData.part === 'splitband').length, wKt: +(v._floorAt(800, 250, 0).y - z0).toFixed(3),
      sum: N.estimate(A.p).lines.filter((l) => /Nuleisto lygio/.test(l.name)).length };
  });
  chk(v2 === -45 && r2.lvOff === undefined && r2.n === 1 && r2.steps === 3 && r2.lo === -45 && r2.lr === 'kt', 'Nuleista virtuvė −45 cm: 3 pakopos virtuvėje', JSON.stringify(r2));
  chk(r2.band === 4 && Math.abs(r2.wKt + 0.45) < 0.001 && r2.sum === 1, '3D sienų juosta žemyn, ėjimas −0,45 m, sąmatos eilutė', JSON.stringify(r2));

  // Aruodas (01 split-level): 2 aukšte grindis galima nuleisti (iki −2 m)
  const v3 = await set('b2', -30);
  chk(v3 === -30, '2 aukšte grindys nuleidžiamos (Aruodas: ±2 m visuose aukštuose)', v3);
  await set('b2', '');
  // išjungus – sąmata kaip pradžioje
  await set('kt', '');
  const est1 = await pg.evaluate(() => ({ t: N.estimate(N.App.p).total, f: N.Arch.flights(N.App.p, 0).length }));
  chk(Math.abs(est1.t - est0) < 0.5 && est1.f === 0, 'Išjungus – pakopų nėra, sąmata tokia pati kaip pradžioje', Math.round(est0) + ' / ' + Math.round(est1.t));

  await wait(300);
  chk(!errs.length, 'Konsolėje klaidų nėra', errs.slice(0, 5).join(' | '));
  await b.close(); srv.close();
  console.log(failN ? `ARCH-LYGIAI: KLAIDA ${failN} iš ${okN + failN}` : `ARCH-LYGIAI: OK ${okN}/${okN}`);
  process.exit(failN ? 1 : 0);
})();
