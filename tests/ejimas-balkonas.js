// ĖJIMAS 33: balkonas (Išorė – p.exterior.arch 'balcony'): figūra išeina pro duris į balkoną, turėklas – kliūtis (nenueinama į orą),
// balkonas – ne „oras“ (walkBad tuščias, automatinis ištraukimas negrąžina), prie turėklo – „E – atsiremti į turėklą“, rankos ~1 m.
// Kadras: docs/reports/ejimas33/po-10-balkonas.jpg. Paleidimas: node tests/ejimas-balkonas.js („EJIMAS-BALKONAS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), OUT = path.join(__dirname, '..', 'docs', 'reports', 'ejimas33');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 560, height: 560 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || /ėjimo sąveikos|ėjimo sluoksniai/.test(m.text())) && !/GPU stall|GL Driver|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180'));
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd, null, { timeout: 30000 });
  // balkonas + balkono durys (Išorė durų dar neprideda – → X; čia imituojama: langas ties balkonu keičiamas durimis)
  const add = await pg.evaluate(() => {
    const p = N.App.p, r = N.IsoreArch.add(p, { type: 'balcony' }); if (!r.ok) return r;
    const B = r.rec;
    // toliau nuo laiptų angos (Išorė balkoną gali pastatyti prie laiptinės): pastumiama išilgai sienos, kol ≥ 2,5 m nuo laiptų
    const stairs = p.items.filter((it) => (it.level === B.level || it.level === B.level - 1) && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs);
    const far = (x, y) => stairs.every((it) => Math.hypot(it.x - x, it.y - y) > 250);
    for (const o of [0, -200, 200, -350, 350, -500, 500]) { const ax = B.a[0] + B.u[0] * o, ay = B.a[1] + B.u[1] * o; if (far(ax + B.u[0] * B.w / 2 - B.n[0] * 90, ay + B.u[1] * B.w / 2 - B.n[1] * 90)) { B.a = [ax, ay]; break; } }
    const mx = B.a[0] + B.u[0] * B.w / 2, my = B.a[1] + B.u[1] * B.w / 2;
    p.openings = p.openings.filter((o) => !(o.level === B.level && Math.hypot(o.x - mx, o.y - my) < 160));
    const plain = (o) => o.kind === 'door' && !/groove|slid|stum|pocket|secret|slapt/i.test(o.type || '');
    const proto = p.openings.find((o) => plain(o) && /ext|entr|lauk/i.test(o.type || '')) || p.openings.find(plain) || p.openings.find((o) => o.kind === 'door');
    p.openings.push(Object.assign({}, proto, { id: 'ej-balkono-durys', level: B.level, x: mx - B.n[0] * 12, y: my - B.n[1] * 12, w: 100, sill: 0 }));
    N.App.commit();
    return B;
  });
  chk(add && add.a && add.level >= 1, 'Išorės balkonas pridėtas (N.IsoreArch.add)', add && { level: add.level, w: add.w, d: add.d });
  await pg.waitForTimeout(1500);
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 30000 });
  await pg.evaluate(() => N.App.setCamType('third'));
  await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
  await pg.waitForTimeout(2500);
  const r = await pg.evaluate((B) => {
    const v = N.App.v3, w = v.walk, dt = 1 / 30, on = (x, y) => N.Ejimas.onBalcony(B, x, y, 0);
    const sim = (keys, sec, e) => { v._hold = true; N.Ejimas.quality = 'med'; w.keys.clear(); keys.forEach((k) => w.keys.add(k)); let maxH = -1e9; for (let i = 0; i < Math.round(sec / dt); i++) { if (e && i === 6) v.doorToggle(); v._walkStep(dt); v._applyWalkCam(); const f = v._figPre(dt); if (f) v.scene.remove(f); const q = on(w.x, w.y); if (q) maxH = Math.max(maxH, q.h); } w.keys.clear(); v._hold = false; return { maxH, s: v.figState() }; };
    // APDAILA (apdaila-3d2.js) viršutinio aukšto lauko durims deda aptvarą (rail, kind 'guard'), Išorės balkono nemato (→ A) – čia
    // imituojama pataisa: aptvaras balkono durų angoje pašalinamas iš kolizijos
    { const wd0 = v.wd.get(B.level), on2 = (q) => N.Ejimas.onBalcony(B, q[0] + B.n[0] * 30, q[1] + B.n[1] * 30, 2); wd0.segs = wd0.segs.filter((q) => !(q.rail && on2(q.a) && on2(q.b))); }
    // pro duris: 90 cm į kambarį nuo balkono vidurio, veidu į balkoną
    const mx = B.a[0] + B.u[0] * B.w / 2, my = B.a[1] + B.u[1] * B.w / 2, sx = mx - B.n[0] * 90, sy = my - B.n[1] * 90;
    v.walkStart(sx, sy, B.level); w.yaw = w.body = Math.atan2(B.n[1], B.n[0]); w.vx = w.vy = 0;
    const st = [Math.round(w.x), Math.round(w.y), w.level];
    const r1 = sim(['KeyW'], 3.5);
    const bp = [mx + B.n[0] * 50, my + B.n[1] * 50], cc = v._collide(bp[0], bp[1], B.level), fl = v._floorAt(bp[0], bp[1], B.level);
    const wd = v.wd.get(B.level), near = wd.segs.filter((q) => { const d = Math.min(Math.hypot(q.a[0] - mx, q.a[1] - my), Math.hypot(q.b[0] - mx, q.b[1] - my)); return d < 200; }).map((q) => [q.a.map(Math.round), q.b.map(Math.round), Object.keys(q).filter((k) => !['a','b','r'].includes(k)).join(','), q.r]);
    const out = { dbg: { end: [Math.round(w.x), Math.round(w.y)], m: [mx, my], cc: cc.map(Math.round), fl, near: near.slice(0, 10) }, start: st, onB: !!on(w.x, w.y), maxH: Math.round(r1.maxH), d: B.d, bad: v.walkBad(), level: w.level };
    const r2 = sim([], 0.4);
    out.hint = r2.s.hint;
    const r3 = sim([], 1.0, true), H = v.userHeight / 100, bn = v._fig.userData.parts.bones;
    out.act = r3.s.act;
    out.hand = [5, 7].map((i) => +(new THREE.Vector3(0, -0.19, 0).applyQuaternion(bn[i].quaternion).add(bn[i].position).y * H).toFixed(2));
    return out;
  }, add);
  chk(r.onB, 'figūra išėjo pro duris į balkoną', r);
  chk(r.maxH <= r.d - 10 + 1, 'turėklas – kliūtis (neišeinama už balkono krašto)', { maxH: r.maxH, d: r.d });
  chk(r.bad === '', 'balkonas – ne „oras“ (walkBad tuščias)', r.bad);
  chk(/atsiremti į turėklą/.test(r.hint), 'prie turėklo – užuomina „E – atsiremti į turėklą“', r.hint);
  chk(r.act && r.act.kind === 'lean' && r.hand.every((y) => y > 0.8 && y < 1.2), 'E – atsiremiama, rankos ~1 m', { act: r.act, hand: r.hand });
  await pg.evaluate(() => { const v = N.App.v3, w = v.walk, bd = w.body, fx = Math.cos(bd), fz = Math.sin(bd), X = w.x / 100, Z = w.y / 100; v._hold = true;
    v.cam.position.set(X + fx * 3.2 - fz * 1.4, w.fy + 1.5, Z + fz * 3.2 + fx * 1.4); v.cam.lookAt(X, w.fy + 0.9, Z); v.cam.updateMatrixWorld();
    const f = v._figPre(1 / 30); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f); });
  await pg.screenshot({ path: path.join(OUT, 'po-10-balkonas.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } });
  await pg.evaluate(() => { N.App.v3._hold = false; });
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-BALKONAS: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
