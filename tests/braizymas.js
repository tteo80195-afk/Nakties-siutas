// 2D braižymo patogumas (agentas F): skaičiai klaviatūra (ilgis / dydis, Enter, Esc), prisitraukimas prie galų, vidurio taškų,
// statmenų su matomais žymekliais, Shift – kampas kas 15°, ir naujoko vieno aukšto plano laikas (KLM modelis, tikslas < 15 min).
// Naudojimas: node tests/braizymas.js   (serveris listen(0); OUT=katalogas ekrano kopijoms, numatyta docs/reports)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };

// KLM (Card, Moran, Newell) operatoriai; naujokui: K – 0,5 s (lėtas rinkimas), M prieš kiekvieną naują veiksmą, +25 % klaidoms
const KLM = { K: 0.5, P: 1.1, B: 0.1, H: 0.4, M: 1.35 };
const klm = { ops: {}, t: 0, add(op, n = 1) { this.ops[op] = (this.ops[op] || 0) + n; this.t += KLM[op] * n; } };
const click = () => { klm.add('P'); klm.add('B', 2); };
const typeStr = (s) => { klm.add('H'); klm.add('K', s.length + 1); klm.add('H'); }; // + Enter, rankos tarp pelės ir klaviatūros

(async () => {
  await new Promise((r) => srv.listen(0, r));
  const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${port}/`, { timeout: 90000 });
  await pg.waitForSelector('[data-act="newblank"]', { timeout: 90000 });
  await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  const T0 = Date.now();
  await pg.click('[data-act="newblank"]');
  await pg.waitForFunction(() => N.App.p && document.getElementById('start').hidden, null, { timeout: 60000 });
  await pg.waitForTimeout(800);
  // pasaulio taškas → ekrano taškas
  const scr = (x, y) => pg.evaluate(([x, y]) => { const P = N.App.plan, r = P.svg.getBoundingClientRect(); return [r.left + x * P.view.s + P.view.x, r.top + y * P.view.s + P.view.y]; }, [x, y]);
  const moveTo = async (x, y, opt) => { const [sx, sy] = await scr(x, y); await pg.mouse.move(sx, sy, opt); return [sx, sy]; };
  const tool = async (t) => { klm.add('M'); click(); await pg.click(`#dock [data-tool="${t}"]`); await pg.waitForTimeout(150); };
  // pradžios taškas – ekrano centras, suapvalintas iki metro
  // matoma plano sritis: be kairiųjų skydelių, apatinės juostos ir 3D lango; pasaulis x −100…1200, y −100…1900 cm
  const A = await pg.evaluate(() => {
    const P = N.App.plan, r = P.svg.getBoundingClientRect(), v3 = document.querySelector('#v3c');
    const vr = v3 ? v3.getBoundingClientRect() : { left: r.right };
    const L = r.left + 215, T = r.top + 50, R = Math.min(r.right, vr.left > r.left + 300 ? vr.left : r.right) - 25, B = r.bottom - 90;
    const s = Math.min((R - L) / 1300, (B - T) / 2000);
    P.view.s = s; P.view.x = L - r.left + 100 * s; P.view.y = T - r.top + 100 * s; P.render();
    return [0, 0];
  });

  console.log('1. Naujoko planas (KLM)');
  const ROOMS = [
    ['living', 0, 0, '6x5'], ['kitchen', 600, 0, '4x5'], ['bedroom', 0, 500, '3,5x5'], ['hall', 350, 500, '2x5'],
    ['bath', 550, 500, '2x2,5'], ['wc', 550, 750, '2x2,5'], ['bedroom', 750, 500, '2,5x5'],
  ];
  await tool('room');
  for (const [type, x, y, size] of ROOMS) {
    klm.add('M');
    klm.add('P'); await moveTo(A[0] + x, A[1] + y, { steps: 4 });
    typeStr(size);
    await pg.keyboard.type(size);
    if (type === 'hall') { // naujoko klaida: neteisingas skaičius – Esc ir iš naujo
      klm.add('M'); klm.add('K', 1); await pg.keyboard.press('Escape');
      typeStr(size); await pg.keyboard.type(size);
    }
    await pg.keyboard.press('Enter');
    await pg.waitForTimeout(200);
    klm.add('M'); click();
    await pg.click(`#pb [data-settype="${type}"]`);
    await pg.waitForTimeout(150);
    await pg.click(`#dock [data-tool="room"]`); click(); // grįžti į kambario įrankį
  }
  const rooms = await pg.evaluate(() => N.App.p.rooms.filter((r) => !N.isOutdoor(r)).map((r) => ({ type: r.type, a: Math.round(N.G.absArea(r.pts) / 100) / 100, bb: N.G.bbox(r.pts) })));
  const sumA = rooms.reduce((s, r) => s + r.a, 0);
  chk(rooms.length === 7 && Math.abs(sumA - 100) < 0.01, `7 kambariai įrašytais dydžiais, plotas ${sumA.toFixed(1)} m² (10 × 10 m): ${rooms.map((r) => r.type + ' ' + r.a).join(', ')}`);
  // durys ant bendrų sienų (spustelėjimas ties siena) ir langai išorinėse sienose
  const DOORS = [[450, 500], [350, 600], [550, 600], [550, 900], [600, 250], [875, 500], [450, 1000]];
  const WINS = [[200, 0], [400, 0], [0, 250], [800, 0], [1000, 250], [0, 750], [175, 1000], [1000, 750]];
  await tool('door');
  for (const [x, y] of DOORS) { klm.add('M'); click(); const [sx, sy] = await scr(A[0] + x, A[1] + y); await pg.mouse.click(sx, sy); await pg.waitForTimeout(120); }
  await tool('window');
  for (const [x, y] of WINS) { click(); const [sx, sy] = await scr(A[0] + x, A[1] + y); await pg.mouse.click(sx, sy); await pg.waitForTimeout(120); }
  klm.add('M'); klm.add('K', 1); await pg.keyboard.press('Escape');
  const ops = await pg.evaluate(() => ({ doors: N.App.p.openings.filter((o) => o.kind === 'door').length, wins: N.App.p.openings.filter((o) => o.kind === 'window').length, walls: N.levelGeom(N.App.p, 0).walls.length }));
  chk(ops.doors === DOORS.length && ops.wins === WINS.length, `durys ${ops.doors}/${DOORS.length}, langai ${ops.wins}/${WINS.length}, sienų atkarpų ${ops.walls}`);
  const sim = klm.t * 1.25;
  const wall = (Date.now() - T0) / 1000;
  chk(sim < 15 * 60, `naujoko laikas (KLM, +25 % klaidoms): ${(sim / 60).toFixed(1)} min < 15 min; operacijos ${JSON.stringify(klm.ops)}; testo laikas ${wall.toFixed(0)} s`);
  await pg.screenshot({ path: path.join(OUT, 'braizymas-planas.png') });

  console.log('2. Skaičiai klaviatūra, prisitraukimas, Shift');
  // daugiakampis: pradžia (1200, 0), „4“ Enter dešinėn → (1600, 0); „3,5“ Enter žemyn → (1600, 350); Esc atšaukia įvestį, ne piešinį
  await pg.click('#dock [data-tool="poly"]').catch(async () => { await pg.evaluate(() => N.App.setTool('poly')); });
  await pg.evaluate(() => N.App.setTool('poly'));
  const [px0, py0] = await scr(100, 1300);
  await pg.mouse.click(px0, py0);
  await moveTo(400, 1305, { steps: 3 });
  await pg.keyboard.type('4');
  const box = await pg.evaluate(() => { const el = document.querySelector('.plantype'); return el && !el.hidden ? el.textContent : null; });
  await pg.keyboard.press('Enter');
  await moveTo(505, 1600, { steps: 3 });
  await pg.keyboard.type('3,5'); await pg.keyboard.press('Enter');
  await pg.keyboard.type('9'); await pg.keyboard.press('Escape');
  const poly = await pg.evaluate(() => ({ pts: N.App.plan.draft && N.App.plan.draft.pts, typed: N.App.plan.typed, box: (document.querySelector('.plantype') || {}).hidden }));
  chk(box && /4/.test(box) && /Enter/.test(box), `įvesties langelis prie žymeklio: „${box}“`);
  chk(poly.pts && poly.pts.length === 3 && poly.pts[1][0] === 500 && poly.pts[1][1] === 1300 && poly.pts[2][0] === 500 && poly.pts[2][1] === 1650, `ilgiai klaviatūra („4“ dešinėn, „3,5“ žemyn): ${JSON.stringify(poly.pts)}`);
  chk(!poly.typed && poly.box === true && poly.pts.length === 3, 'Esc atšaukia tik įvestį (piešinys lieka)');
  // Shift: kampas kas 15° (žymeklis ~40° kryptimi → 45°)
  const ang = await pg.evaluate(() => {
    const P = N.App.plan, last = P.draft.pts[P.draft.pts.length - 1];
    const q = P.snap([last[0] + 300 * Math.cos((40 * Math.PI) / 180), last[1] - 300 * Math.sin((40 * Math.PI) / 180)], { angle: true, from: last, draw: true });
    const a = (Math.atan2(-(q[1] - last[1]), q[0] - last[0]) * 180) / Math.PI;
    return { a, k: P.snapInfo && P.snapInfo.k, deg: P.snapInfo && P.snapInfo.deg };
  });
  await pg.keyboard.down('Shift');
  const [lx, ly] = await scr(500 + 230, 1650 - 193);
  await pg.mouse.move(lx, ly, { steps: 3 });
  await pg.waitForTimeout(200);
  const angUI = await pg.evaluate(() => { const m = document.querySelector('.snapm[data-snap="angle"]'); return !!m; });
  await pg.keyboard.up('Shift');
  chk(Math.abs(ang.a - 45) < 0.6 && ang.k === 'angle' && ang.deg === 45 && angUI, `Shift: kampas ${ang.a.toFixed(1)}° (žymeklis 40°), žymeklis su laipsniais rodomas`);
  await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape');
  // žymekliai: galas, vidurys, statmuo
  const marks = {};
  await pg.evaluate(() => N.App.setTool('room'));
  await moveTo(603, 4, { steps: 2 }); await pg.waitForTimeout(150);
  marks.end = await pg.evaluate(() => (document.querySelector('.snapm') || {}).dataset ? document.querySelector('.snapm').dataset.snap : null);
  await moveTo(305, 6, { steps: 2 }); await pg.waitForTimeout(150);
  marks.mid = await pg.evaluate(() => (document.querySelector('.snapm') || {}).dataset ? document.querySelector('.snapm').dataset.snap : null);
  await pg.evaluate(() => N.App.setTool('wall'));
  // T40: pertvara – tik namo viduje (miegamasis x 0–350, y 500–1000); statmuo į sieną y = 500
  const [wx, wy] = await scr(200, 900); await pg.mouse.click(wx, wy);
  await moveTo(203, 506, { steps: 3 }); await pg.waitForTimeout(150);
  marks.perp = await pg.evaluate(() => { const m = document.querySelector('.snapm'); return m && m.dataset.snap; });
  const perpPt = await pg.evaluate(() => N.App.plan.snapInfo && N.App.plan.snapInfo.q);
  await pg.keyboard.type('2'); await pg.keyboard.press('Enter');
  const wallAdded = await pg.evaluate(() => N.App.p.walls.filter((w) => w.level === 0).map((w) => [w.a, w.b]));
  await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape');
  chk(marks.end === 'end' && marks.mid === 'mid', `žymekliai: kampas – ${marks.end}, sienos vidurys – ${marks.mid}`);
  chk(marks.perp === 'perp' && perpPt && perpPt[0] === 200 && perpPt[1] === 500, `statmuo iš sienos pradžios į esamą sieną: ${marks.perp} ${JSON.stringify(perpPt)}`);
  chk(wallAdded.some(([a, bq]) => a[0] === 200 && a[1] === 900 && bq[0] === 200 && bq[1] === 700), `laisva siena ilgiu „2“ (m) žymeklio kryptimi: ${JSON.stringify(wallAdded)}`);
  // kambario dydis tempiant: pradėjus tempti, įrašyti „3x2“ ir Enter
  await pg.evaluate(() => N.App.setTool('room'));
  const [rx, ry] = await scr(900, 1400);
  await pg.mouse.move(rx, ry); await pg.mouse.down();
  await moveTo(800, 1500, { steps: 4 });
  await pg.keyboard.type('3x2'); await pg.keyboard.press('Enter');
  await pg.mouse.up();
  const rr = await pg.evaluate(() => { const r = N.App.p.rooms[N.App.p.rooms.length - 1]; return { n: N.App.p.rooms.length, bb: N.G.bbox(r.pts) }; });
  chk(rr.n === 8 && rr.bb.x0 === 600 && rr.bb.y0 === 1400 && rr.bb.w === 300 && rr.bb.h === 200, `tempiant įrašytas dydis 3×2 m į tempimo pusę: ${JSON.stringify(rr.bb)}`);
  // mažas mastelis: prisitraukimo spindulys – ekrano taškais, ne daugiau 30 cm; tikslūs matmenys laimi
  const lowZoom = await pg.evaluate(() => {
    const P = N.App.plan, A = N.App, r = P.svg.getBoundingClientRect();
    const v0 = Object.assign({}, P.view);
    P.view.s = 0.17; P.view.x = 260; P.view.y = 120; P.render(); // ~70 cm – 12 px
    A.setTool('room');
    // orientyras: kambarys, kurio kampas (1600, 2100) – 50 cm nuo 3,5 m kambario galo
    A.addRoom(N.G.rectPts(1600, 1800, 300, 300), false);
    A.setTool('room');
    const tol = Math.min(9 / P.view.s, 30);
    const a = P.snap([1250, 1800], { draw: true });
    const bq = P.snap([1550, 2100], { draw: true }); // 3,5 m nuo x = 1200: turi likti 1550, ne prilipti prie 1600
    const res = { tol, a, b: bq, k: P.snapInfo && P.snapInfo.k };
    Object.assign(P.view, v0); P.render();
    return res;
  });
  chk(lowZoom.tol <= 30 && lowZoom.b[0] === 1550, `mažas mastelis (0,17 px/cm): spindulys ${lowZoom.tol.toFixed(0)} cm (buvo ~70), 50 cm nuo kampo – neprilimpa (${lowZoom.b[0]})`);
  const exact = await pg.evaluate(async () => {
    const P = N.App.plan, A = N.App;
    P.view.s = 0.17; P.render();
    A.setTool('room');
    P.cursor = [1250, 1800]; P.typed = '3,5x3'; P.applyTyped();
    const r = A.p.rooms[A.p.rooms.length - 1], bb = N.G.bbox(r.pts);
    return { w: bb.w, h: bb.h };
  });
  chk(exact.w === 350 && exact.h === 300, `įrašytas dydis laimi prieš prisitraukimą: ${exact.w} × ${exact.h} cm (garažas 3,5 m – ne 4 m)`);
  await pg.screenshot({ path: path.join(OUT, 'braizymas-zymekliai.png') });
  chk(!errs.length, 'konsolėje klaidų nėra ' + errs.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(OUT, 'braizymas.json'), JSON.stringify({ klm: klm.ops, tKLM: klm.t, sim, wall, rooms, ops, marks, poly, ang }, null, 1));
  await b.close();
  srv.close();
  console.log(`BRAIŽYMAS: ${ok}/${ok + bad} patikrų OK${bad ? ' – YRA KLAIDŲ' : ''} (naujoko planas ~${(sim / 60).toFixed(1)} min)`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
