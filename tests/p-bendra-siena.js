// E3.2 (P, KELIONE 4): bendros sienos tempimas – vienas kambarys mažėja, kitas didėja.
// Judinimo režimas (E1.4): vienu paspaudimu siena nejuda, dukart paspaudus – tempiama. Tikrinama: plotai keičiasi priešingomis
// kryptimis, suma pastovi (±1 %), trečias kambarys (kampas sienos gale) nepakinta, penkiakampis (galas slysta nuožulnia siena),
// 9 m siena prie 1 m sienos – susidaro laiptelis (koridorius), „Pastumti statmenai“ skydelyje, per toli – atmetama, vienas atšaukimas.
// Paleidimas: node tests/p-bendra-siena.js  (paskutinė eilutė „BENDRA SIENA: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports', 'e3');
fs.mkdirSync(REP, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 2).join('')));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
  await pg.waitForTimeout(1200);
  const wait = (ms) => pg.waitForTimeout(ms);
  /** Pirmo aukšto kambariai pakeičiami nurodytais (be angų ir baldų). */
  const setRooms = (rooms) => pg.evaluate((rooms) => {
    const A = N.App, p = A.p;
    p.rooms = p.rooms.filter((r) => r.level !== 0).concat(rooms.map((r) => ({ id: r.id, level: 0, type: 'room', name: r.id, pts: r.pts })));
    p.openings = []; p.items = p.items.filter((i) => i.level !== 0); p.walls = [];
    A.setLevel(0); A.setTool('select'); A.select(null); N.MoveMode.off(); A.commit(); A.plan.fit();
  }, rooms);
  const areas = () => pg.evaluate(() => Object.fromEntries(N.App.p.rooms.filter((r) => r.level === 0).map((r) => [r.id, N.G.absArea(r.pts) / 1e4])));
  const pts = (id) => pg.evaluate((id) => N.App.p.rooms.find((r) => r.id === id).pts, id);
  const undoN = () => pg.evaluate(() => N.App.hist.u.length);
  const scr = (x, y) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return { x: r.left + pl.view.x + x * pl.view.s, y: r.top + pl.view.y + y * pl.view.s, s: pl.view.s }; }, [x, y]);
  const drag = async (P, dx, dy) => { await pg.mouse.move(P.x, P.y); await pg.mouse.down(); await pg.mouse.move(P.x + dx / 2, P.y + dy / 2, { steps: 4 }); await pg.mouse.move(P.x + dx, P.y + dy, { steps: 4 }); await pg.mouse.up(); await wait(400); };
  const sum = (o, ks) => ks.reduce((s, k) => s + o[k], 0);
  const near = (a, b, rel) => Math.abs(a - b) <= Math.abs(b) * rel;
  /** Paprastas savaiminio susikirtimo tikrinimas. */
  const simple = (P) => { const n = P.length, X = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; }; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (X(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n])) return false; } return true; };

  // ---------- 1. du stačiakampiai + trečias kambarys po vienu ----------
  await setRooms([
    { id: 'A', pts: [[0, 0], [500, 0], [500, 400], [0, 400]] },
    { id: 'B', pts: [[500, 0], [900, 0], [900, 400], [500, 400]] },
    { id: 'C', pts: [[0, 400], [500, 400], [500, 700], [0, 700]] },
  ]);
  await wait(400);
  let a0 = await areas(), u0 = await undoN(), c0 = await pts('C');
  let W = await scr(500, 200);
  // vienas paspaudimas + tempimas – siena nejuda
  await pg.mouse.click(W.x, W.y); await wait(500);
  const sel1 = await pg.evaluate(() => ({ sel: N.App.sel && N.App.sel.kind, mm: N.MoveMode.key }));
  await drag(W, 100 * W.s, 0);
  let a1 = await areas();
  chk(sel1.sel === 'wall' && sel1.mm == null && JSON.stringify(a0) === JSON.stringify(a1) && (await undoN()) === u0, 'vienas paspaudimas pažymi sieną, tempimas jos nejudina', JSON.stringify({ sel1, a0, a1 }));
  await pg.evaluate(() => N.App.plan.fit()); await wait(300);
  W = await scr(500, 200);
  await pg.mouse.dblclick(W.x, W.y); await wait(500);
  const mm = await pg.evaluate(() => N.MoveMode.key);
  chk(/^wall:/.test(mm || ''), 'dukart paspaudus siena – judinimo režime', mm);
  await drag(W, 100 * W.s, 0);
  a1 = await areas();
  const u1 = await undoN();
  chk(a1.A > a0.A + 3.5 && a1.B < a0.B - 3.5, 'tempiant bendrą sieną 1 m: A didėja, B mažėja (≈ 4 m²)', JSON.stringify({ a0, a1 }));
  chk(near(sum(a1, ['A', 'B']), sum(a0, ['A', 'B']), 0.01), 'A + B plotų suma nepakito (±1 %)', JSON.stringify([sum(a0, ['A', 'B']), sum(a1, ['A', 'B'])]));
  chk(JSON.stringify(await pts('C')) === JSON.stringify(c0) && a1.C === a0.C, 'trečias kambarys (kampas sienos gale) nepakito', JSON.stringify(await pts('C')));
  chk(u1 === u0 + 1, 'vienas tempimas – vienas atšaukimo žingsnis', JSON.stringify({ u0, u1 }));
  const st1 = await pg.evaluate(() => ({ mm: N.MoveMode.key, sel: N.App.sel && N.App.sel.kind, x: N.App.sel && N.App.sel.wall && N.App.sel.wall.a[0] }));
  chk(st1.sel === 'wall' && st1.mm != null && Math.abs(st1.x - 600) < 30, 'po tempimo siena lieka pažymėta judinimo režime (nauja vieta)', JSON.stringify(st1));
  await pg.screenshot({ path: path.join(REP, 'bendra-siena-1.png') });
  // 3D atsinaujina
  const w3 = await pg.evaluate(() => { const v = N.App.v3; if (!v) return null; v.setProject(N.App.p); let n = 0; v.scene.traverse((o) => { if (o.isMesh && o.userData.level === 0 && o.userData.part === 'wall') n++; }); return n; });
  chk(w3 == null || w3 > 0, '3D perstatomas be klaidų', w3);
  await pg.evaluate(() => { document.activeElement && document.activeElement.blur(); }); await pg.keyboard.press('Control+z'); await wait(400);
  const a2 = await areas();
  chk(JSON.stringify(a2) === JSON.stringify(a0), 'Ctrl+Z grąžina abu kambarius', JSON.stringify(a2));

  // ---------- 2. „Pastumti statmenai“ skydelyje ----------
  await pg.evaluate(() => { const A = N.App, g = N.levelGeom(A.p, 0), w = g.walls.find((q) => q.derived && !q.ext && Math.abs(q.a[0] - 500) < 1 && Math.abs(q.b[0] - 500) < 1 && Math.max(q.a[1], q.b[1]) <= 400); A.select({ kind: 'wall', key: N.wallKey(w), wall: w }); });
  await wait(300);
  const sgn = await pg.evaluate(() => { const w = N.App.sel.wall, L = N.G.dist(w.a, w.b); return -(w.b[1] - w.a[1]) / L; }); // n.x
  const u2 = await undoN();
  await pg.fill('#ui-push', String(Math.round(-150 * Math.sign(sgn)))); await pg.press('#ui-push', 'Tab'); await wait(600);
  const a3 = await areas();
  chk(near(a3.A, a0.A - 6, 0.01) && near(a3.B, a0.B + 6, 0.01) && a3.C === a0.C && (await undoN()) === u2 + 1, '„Pastumti statmenai“ −1,5 m: A −6 m², B +6 m², C nepakito, vienas atšaukimas', JSON.stringify(a3));
  const u3 = await undoN();
  await pg.fill('#ui-push', String(Math.round(2000 * Math.sign(sgn)))); await pg.press('#ui-push', 'Tab'); await wait(600);
  const a4 = await areas(), toast = await pg.evaluate(() => document.querySelector('#toast').textContent);
  chk(JSON.stringify(a4) === JSON.stringify(a3) && (await undoN()) === u3 && /toli/.test(toast), 'per toli (kambarys išnyktų) – atmetama su pranešimu', JSON.stringify({ a4, toast }));

  // ---------- 3. penkiakampis: galas slysta nuožulnia siena ----------
  await setRooms([
    { id: 'A', pts: [[0, 200], [300, 50], [300, 600], [0, 600]] },
    { id: 'B', pts: [[300, 50], [400, 0], [800, 200], [800, 600], [300, 600]] },
  ]);
  await wait(400);
  a0 = await areas(); u0 = await undoN();
  W = await scr(300, 350);
  await pg.mouse.dblclick(W.x, W.y); await wait(500);
  await drag(W, 60 * W.s, 0);
  a1 = await areas();
  const pa = await pts('A'), pb = await pts('B');
  const top = pa.find((v) => v[1] < 150 && v[0] > 100);
  chk(a1.A > a0.A && a1.B < a0.B && near(a1.A + a1.B, a0.A + a0.B, 0.01), 'penkiakampis: A didėja, B mažėja, suma pastovi', JSON.stringify({ a0, a1 }));
  chk(top && Math.abs(top[1] - (200 - top[0] / 2)) <= 1 && top[0] > 330 && pb.some((v) => v[0] === top[0] && v[1] === top[1]), 'penkiakampis: sienos galas nuslydo nuožulnia siena (stogo linija tiesi), abu kambariai bendrą tašką turi', JSON.stringify({ top, pb }));
  chk((await undoN()) === u0 + 1, 'penkiakampis: vienas atšaukimo žingsnis');
  await pg.screenshot({ path: path.join(REP, 'bendra-siena-penkiakampis.png') });

  // ---------- 4. 9 m siena prie 1 m sienos – koridorius ----------
  await setRooms([
    { id: 'A', pts: [[0, 0], [900, 0], [900, 400], [0, 400]] },
    { id: 'B', pts: [[300, 400], [400, 400], [400, 700], [300, 700]] },
  ]);
  await wait(400);
  a0 = await areas(); u0 = await undoN();
  W = await scr(350, 400);
  await pg.mouse.dblclick(W.x, W.y); await wait(500);
  const selW = await pg.evaluate(() => N.App.sel && N.App.sel.wall && [N.App.sel.wall.a, N.App.sel.wall.b]);
  chk(selW && Math.abs(N_len(selW) - 100) < 2, '9 m siena prie 1 m: pažymėta 1 m bendra atkarpa', JSON.stringify(selW));
  await drag(W, 0, -200 * W.s);
  a1 = await areas();
  const pa4 = await pts('A');
  chk(near(a1.A, a0.A - 2, 0.01) && near(a1.B, a0.B + 2, 0.01), 'koridorius: A −2 m², B +2 m²', JSON.stringify({ a0, a1 }));
  chk(pa4.length === 8 && simple(pa4) && pa4.some((v) => v[0] === 300 && v[1] === 200) && pa4.some((v) => v[0] === 400 && v[1] === 200), 'koridorius: A gavo išpjovą (8 kampai, be susikirtimų)', JSON.stringify(pa4));
  chk((await undoN()) === u0 + 1, 'koridorius: vienas atšaukimo žingsnis');
  await pg.screenshot({ path: path.join(REP, 'bendra-siena-koridorius.png') });
  // normos ir sąmata nekrenta
  const ok4 = await pg.evaluate(() => { try { const D = N.Core.derive(N.App.p); return D.cost.total > 0 && Array.isArray(D.norms.list); } catch (e) { return e.message; } });
  chk(ok4 === true, 'sąmata ir normos po pakeitimo be klaidų', ok4);
  await pg.keyboard.press('Control+z'); await wait(400);
  chk(JSON.stringify(await areas()) === JSON.stringify(a0) && (await pts('A')).length === 4, 'koridorius: Ctrl+Z grąžina stačiakampį');

  chk(errs.length === 0, 'naršyklėje klaidų nėra', errs.slice(0, 4).join(' | '));
  console.log(`BENDRA SIENA: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
function N_len(w) { return Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]); }
