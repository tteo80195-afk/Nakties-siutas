// E2 (P, KELIONE 7): kamera ir figūrėlė – trys kameros tipai (Iš viršaus / Trečiu asmeniu / Pirmu asmeniu), išsaugoti vaizdai,
// susidūrimai su sienomis (figūrėlė ir trečio asmens kamera sienų nepereina), įėjimas pro lauko duris (Lauke → Viduje, be šuolių),
// „spustelėk grindis – eik ten“, ūgis 1,0–2,3 m (akys = 0,93 × ūgis), figūrėlės spalvos, 2D ↔ 3D apkeitimas.
// Ekrano nuotraukos – docs/reports/e2/. Paleidimas: node tests/p-kamera.js  (paskutinė eilutė „KAMERA: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports', 'e2');
fs.mkdirSync(REP, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 2).join('')));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  const url = 'http://localhost:' + srv.address().port + '/';
  await pg.goto(url);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && N.App.v3.wd.get(0), null, { timeout: 30000 });
  await pg.waitForTimeout(800);
  const wait = (ms) => pg.waitForTimeout(ms);
  const shot = async (n) => { await pg.waitForFunction(() => !N.App.v3._compiling && !N.App.v3._tw, null, { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(150); await pg.screenshot({ path: path.join(REP, n + '.png') }); };
  const cam = () => pg.evaluate(() => { const v = N.App.v3, c = v.cam.position, w = v.walk; return { type: v.camType, mode: v.mode, x: c.x * 100, y: c.z * 100, h: c.y * 100, fx: w.x, fy: w.y, floor: w.fy * 100, level: w.level, walk: document.getElementById('main').classList.contains('walk'), fig: v.figState(), pressed: [...document.querySelectorAll('#v3cam [data-cam]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.cam).join(','), io: document.getElementById('whereIO').textContent }; });
  const settle = async (ms = 900) => { await wait(ms); await pg.waitForFunction(() => !N.App.v3._tw, null, { timeout: 15000 }).catch(() => {}); await wait(100); };
  const openPop = async () => { if (await pg.evaluate(() => document.getElementById('v3pop').hidden)) { await pg.click('#v3views'); await wait(200); } };
  /** Programinis WebGL lėtas (žingsnis ≤ 0,1 s per kadrą) – laukiama, kol figūrėlė baigia eiti (maršrutas baigtas ir nejuda). */
  const waitWalk = (ms = 30000) => pg.evaluate(async (ms) => {
    const v = N.App.v3, t0 = performance.now();
    let last = [v.walk.x, v.walk.y], still = 0;
    while (performance.now() - t0 < ms) {
      await new Promise((r) => setTimeout(r, 100));
      const q = [v.walk.x, v.walk.y];
      still = Math.hypot(q[0] - last[0], q[1] - last[1]) < 0.5 ? still + 100 : 0; last = q;
      if (!v.walk.path && still >= 600) return true;
    }
    return false;
  }, ms);

  // ---------- 1. Trys kameros tipai ----------
  const lbl = await pg.evaluate(() => [...document.querySelectorAll('#v3cam [data-cam]')].map((b) => b.textContent.trim()));
  chk(lbl.join('|') === 'Iš viršaus|Trečiu asmeniu|Pirmu asmeniu', '3D juostoje – trys aiškiai pavadinti kameros tipai', lbl.join('|'));
  let c0 = await cam();
  chk(c0.type === 'top' && c0.mode === 'orbit' && c0.pressed === 'top' && !c0.fig.shown, 'pradžioje – „Iš viršaus“ (figūrėlės dar nėra)', JSON.stringify(c0));
  await pg.click('#v3cam [data-cam="third"]'); await settle();
  let c1 = await cam();
  const d3 = Math.hypot(c1.x - c1.fx, c1.y - c1.fy);
  chk(c1.type === 'third' && c1.mode === 'walk' && c1.walk && c1.pressed === 'third' && c1.fig.shown && d3 > 30 && c1.h > c1.floor + 100, '„Trečiu asmeniu“: kamera už figūrėlės ir virš jos, figūrėlė matoma', JSON.stringify({ c1, d3 }));
  await shot('kamera-treciu-asmeniu');
  await pg.click('#v3cam [data-cam="first"]'); await settle();
  let c2 = await cam();
  chk(c2.type === 'first' && c2.mode === 'walk' && c2.pressed === 'first' && !c2.fig.shown && Math.hypot(c2.x - c2.fx, c2.y - c2.fy) < 1 && Math.abs(c2.fx - c1.fx) < 1, '„Pirmu asmeniu“: kamera figūrėlės akyse, ta pati vieta, figūrėlė nematoma', JSON.stringify(c2));
  await pg.click('#v3cam [data-cam="top"]'); await settle();
  let c3 = await cam();
  chk(c3.type === 'top' && c3.mode === 'orbit' && !c3.walk && c3.pressed === 'top' && c3.fig.shown, '„Iš viršaus“: orbitinė kamera, figūrėlė matoma ten, kur stovėjo', JSON.stringify(c3));
  await shot('kamera-is-virsaus-figura');
  // lauke: trečiu asmeniu sklype
  const outPt = await pg.evaluate(() => { const s = N.App.p.site, b = N.houseBBox(N.App.p); return [Math.max(s.x + 150, b.x0 - 400), (b.y0 + b.y1) / 2]; });
  await pg.evaluate((q) => N.App.setCamType('third', q), outPt); await settle();
  let c4 = await cam();
  chk(c4.type === 'third' && c4.io === 'Lauke' && c4.fig.shown, 'trečiu asmeniu veikia ir lauke („Lauke“)', JSON.stringify(c4));
  await shot('kamera-treciu-lauke');

  // ---------- 2. Išsaugoti vaizdai ----------
  await pg.evaluate(() => N.App.setCamType('top')); await settle();
  await pg.evaluate(() => { const v = N.App.v3; v.fitView(); v.orbit.theta = 1.1; v.orbit.phi = 0.9; v._applyOrbit(); v.dirty = true; });
  await settle(300);
  const u0 = await pg.evaluate(() => N.App.hist.u.length);
  await openPop();
  await pg.click('#v3save'); await wait(300);
  const sv = await pg.evaluate(() => ({ views: N.App.p.views, u: N.App.hist.u.length, warn: N.Core.validate(N.App.p).warnings.filter((w) => /views/.test(w)), li: document.querySelectorAll('#v3pop [data-vgo]').length }));
  const v0 = sv.views && sv.views[0];
  chk(v0 && v0.type === 'top' && v0.pos.length === 3 && v0.target.length === 3 && sv.u === u0 + 1 && !sv.warn.length && sv.li === 1, '„Išsaugoti vaizdą“: p.views = [{ name, type, pos, target }], sąraše – 1, vienas atšaukimas, schema be įspėjimų', JSON.stringify(sv));
  const p0 = await cam();
  await pg.evaluate(() => { const v = N.App.v3; v.orbit.theta += 1.3; v.orbit.radius *= 0.6; v._applyOrbit(); v.dirty = true; });
  await settle(300);
  const pMoved = await cam();
  // pirmu asmeniu vaizdas
  const roomC = await pg.evaluate(() => { const A = N.App, r = A.p.rooms.filter((q) => q.level === 0 && !N.isOutdoor(q)).sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts))[0]; const c = N.labelPoint ? N.labelPoint(r.pts) : N.G.centroid(r.pts); return { x: c[0], y: c[1], name: r.name }; });
  await pg.evaluate((c) => { N.App.setCamType('first', [c.x, c.y]); }, roomC); await settle();
  await pg.evaluate(() => { const w = N.App.v3.walk; w.yaw = 0.7; w.pitch = -0.2; N.App.v3.dirty = true; }); await settle(300);
  const pf = await cam();
  await openPop();
  await pg.click('#v3save'); await wait(300);
  await pg.evaluate(() => N.App.setCamType('top')); await settle();
  await openPop();
  await pg.click('#v3pop [data-vgo="0"]'); await settle(1300);
  const pb = await cam();
  chk(pb.type === 'top' && Math.hypot(pb.x - p0.x, pb.y - p0.y, pb.h - p0.h) < 5 && Math.hypot(pMoved.x - p0.x, pMoved.y - p0.y) > 100, 'išsaugotas vaizdas „Iš viršaus“ atkuriamas (kameros padėtis ± 5 cm)', JSON.stringify({ p0, pMoved, pb }));
  await openPop();
  await pg.click('#v3pop [data-vgo="1"]'); await settle(1300);
  const pb2 = await cam();
  chk(pb2.type === 'first' && pb2.walk && Math.hypot(pb2.x - pf.x, pb2.y - pf.y, pb2.h - pf.h) < 5, 'išsaugotas vaizdas „Pirmu asmeniu“ atkuriamas (figūrėlė ten pat, ta pati kryptis)', JSON.stringify({ pf, pb2 }));
  const nv = await pg.evaluate(() => N.App.p.views.map((v) => v.type).join(','));
  chk(nv === 'top,first', 'du vaizdai projekte: top, first', nv);

  // ---------- 3. Į sieną – sustoja prie sienos ----------
  const wallT = await pg.evaluate((c) => {
    const v = N.App.v3, wd = v.wd.get(0), q = [c.x, c.y];
    let best = null;
    for (const s of wd.segs) { const pr = N.G.proj(s.a, s.b, q); if (pr.tc > 0.2 && pr.tc < 0.8 && (!best || pr.d < best.d)) best = { d: pr.d, s, q: pr.q }; }
    return { a: best.s.a, b: best.s.b, r: best.s.r, yaw: Math.atan2(best.q[1] - c.y, best.q[0] - c.x), d: best.d };
  }, roomC);
  await pg.evaluate(({ c, y }) => { N.App.setCamType('first', [c.x, c.y]); const w = N.App.v3.walk; w.yaw = y; w.pitch = 0; }, { c: roomC, y: wallT.yaw }); await settle(400);
  await pg.focus('#v3c canvas'); await pg.keyboard.down('KeyW');
  await pg.evaluate(async (d) => { const v = N.App.v3, x0 = v.walk.x, y0 = v.walk.y, t0 = performance.now(); let last = -1, still = 0;
    while (performance.now() - t0 < 30000) { await new Promise((r) => setTimeout(r, 100)); const m = Math.hypot(v.walk.x - x0, v.walk.y - y0); still = Math.abs(m - last) < 0.3 ? still + 100 : 0; last = m; if (m > d - 60 && still >= 500) break; } }, wallT.d);
  await pg.keyboard.up('KeyW'); await settle(300);
  const sideOf = (a, b, q) => Math.sign((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]));
  const cw = await cam();
  const dw = await pg.evaluate(({ a, b, q }) => N.G.proj(a, b, q).d, { a: wallT.a, b: wallT.b, q: [cw.x, cw.y] });
  chk(dw >= wallT.r + 15 && dw < wallT.r + 40 && sideOf(wallT.a, wallT.b, [cw.x, cw.y]) === sideOf(wallT.a, wallT.b, [roomC.x, roomC.y]), 'pirmu asmeniu einant į sieną – sustoja prie jos (kamera už sienos storio ribų, tame pačiame šone)', JSON.stringify({ dw: Math.round(dw), r: wallT.r, start: Math.round(wallT.d) }));
  // trečiu asmeniu: nugara į sieną – kamera priartėja, bet už sienos nepereina
  await pg.evaluate(() => N.App.setCamType('third')); await settle(400);
  await pg.evaluate((y) => { const w = N.App.v3.walk; w.yaw = y + Math.PI; w.pitch = 0.1; N.App.v3.dirty = true; }, wallT.yaw); await settle(1200);
  const ct = await cam();
  const dct = await pg.evaluate(({ a, b, q }) => N.G.proj(a, b, q).d, { a: wallT.a, b: wallT.b, q: [ct.x, ct.y] });
  chk(ct.type === 'third' && sideOf(wallT.a, wallT.b, [ct.x, ct.y]) === sideOf(wallT.a, wallT.b, [roomC.x, roomC.y]) && dct >= wallT.r + 15, 'trečiu asmeniu nugara į sieną – kamera priartėja prie figūrėlės, už sienos nepereina', JSON.stringify({ dct: Math.round(dct), r: wallT.r, cam: [Math.round(ct.x), Math.round(ct.y)], fig: [Math.round(ct.fx), Math.round(ct.fy)] }));
  const ceil = await pg.evaluate(() => { const p = N.App.p, l = N.getLevel(p, 0); return (N.levelZ(p, 0) + l.height); });
  chk(ct.h < ceil - 10, 'trečiu asmeniu viduje – kamera po lubomis (neperlenda pro perdangą)', JSON.stringify({ h: Math.round(ct.h), ceil }));
  await shot('kamera-treciu-prie-sienos');

  // ---------- 4. Pro lauko duris: Lauke → Viduje, be šuolių ----------
  const door = await pg.evaluate(() => {
    const v = N.App.v3, wd = v.wd.get(0);
    for (const d of wd.doors) {
      const ins = d.p.map((q) => v._insideAt(q[0], q[1], 0));
      if (ins[0] !== ins[1] && d.hw * 2 >= 60) {
        const o = ins[0] ? d.p[1] : d.p[0], i = ins[0] ? d.p[0] : d.p[1];
        const ux = (o[0] - i[0]) / Math.hypot(o[0] - i[0], o[1] - i[1]), uy = (o[1] - i[1]) / Math.hypot(o[0] - i[0], o[1] - i[1]);
        return { out: [o[0] + ux * 150, o[1] + uy * 150], inn: [i[0] - ux * 120, i[1] - uy * 120], c: d.c };
      }
    }
    return null;
  });
  chk(!!door, 'rastos lauko durys');
  if (door) {
    await pg.evaluate((q) => N.App.setCamType('third', q), door.out); await settle(700);
    const before = await cam();
    const track = await pg.evaluate(async (inn) => {
      const v = N.App.v3, tr = [];
      v.walkTo(inn[0], inn[1]);
      let maxStep = 0, prev = [v.walk.x, v.walk.y], prevC = v.cam.position.clone(), maxCam = 0;
      const t0 = performance.now();
      while (performance.now() - t0 < 30000 && v.walk.path) {
        const tp = performance.now();
        await new Promise((r) => setTimeout(r, 50));
        // V9 (2026-12-21): judėjimas nepriklauso nuo kadrų – lėtame programiniame WebGL vienas kadras gali trukti iki 1 s, todėl šuolis
        // vertinamas greičiu (cm per 50 ms realaus laiko): ėjimas 150 cm/s → ≤ 40 cm / 50 ms atitinka ≤ 800 cm/s
        const k = 50 / Math.max(50, performance.now() - tp);
        const q = [v.walk.x, v.walk.y];
        maxStep = Math.max(maxStep, Math.hypot(q[0] - prev[0], q[1] - prev[1]) * k); prev = q;
        maxCam = Math.max(maxCam, v.cam.position.distanceTo(prevC) * 100 * k); prevC = v.cam.position.clone();
        tr.push(document.getElementById('whereIO').textContent);
      }
      await new Promise((r) => setTimeout(r, 400));
      return { maxStep, maxCam, labels: [...new Set(tr)], left: !!v.walk.path, end: [v.walk.x, v.walk.y] };
    }, door.inn);
    const after = await cam();
    chk(before.io === 'Lauke' && after.io === 'Viduje' && !track.left && Math.hypot(track.end[0] - door.inn[0], track.end[1] - door.inn[1]) < 40, 'einant pro lauko duris užrašas „Lauke“ → „Viduje“, figūrėlė pasiekia tikslą', JSON.stringify({ before: before.io, after: after.io, track }));
    chk(track.maxStep < 40 && track.maxCam < 80, 'įėjimas sklandus – be šuolių (figūrėlė ≤ 40 cm, kamera ≤ 80 cm per 50 ms)', JSON.stringify({ maxStep: Math.round(track.maxStep), maxCam: Math.round(track.maxCam) }));
    await shot('kamera-pro-duris-viduje');
    // atgal į lauką
    const back = await pg.evaluate(async (out) => { const v = N.App.v3; v.walkTo(out[0], out[1]); const t0 = performance.now(); while (performance.now() - t0 < 30000 && v.walk.path) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 400)); return document.getElementById('whereIO').textContent; }, door.out);
    chk(back === 'Lauke', 'išeinant pro duris – vėl „Lauke“', back);
  }

  // ---------- 5. Spustelėk grindis – eik ten ----------
  await pg.evaluate((c) => { N.App.setCamType('first', [c.x, c.y]); const w = N.App.v3.walk; w.pitch = -0.75; N.App.v3.dirty = true; }, roomC); await settle(900);
  const clk = await pg.evaluate(() => {
    const v = N.App.v3, r = v.renderer.domElement.getBoundingClientRect();
    for (const [fx, fy] of [[0.5, 0.62], [0.4, 0.7], [0.6, 0.7], [0.5, 0.8]]) {
      const e = { clientX: r.left + r.width * fx, clientY: r.top + r.height * fy };
      const h = v._ray(e, true);
      if (h && h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.7) return { x: e.clientX, y: e.clientY, tx: h.point.x * 100, ty: h.point.z * 100, fx: v.walk.x, fy: v.walk.y };
    }
    return null;
  });
  chk(!!clk, 'pirmu asmeniu – po žymekliu grindys', JSON.stringify(clk));
  if (clk) {
    const d0 = Math.hypot(clk.tx - clk.fx, clk.ty - clk.fy);
    await pg.mouse.click(clk.x, clk.y); // hasPath imamas iškart: po 200 ms artimą tašką figūrėlė jau būna pasiekusi
    const hasPath = await pg.evaluate(() => !!N.App.v3.walk.path);
    await waitWalk();
    const ca = await cam();
    const d1 = Math.hypot(clk.tx - ca.fx, clk.ty - ca.fy);
    chk(hasPath && d1 < 30 && d0 > 50, 'spustelėjus grindis – figūrėlė nueina į tą vietą', JSON.stringify({ d0: Math.round(d0), d1: Math.round(d1), hasPath }));
    // tempiant – dairomasi (figūrėlė nejuda)
    const y0 = await pg.evaluate(() => N.App.v3.walk.yaw), q0 = await cam();
    await pg.mouse.move(800, 500); await pg.mouse.down(); await pg.mouse.move(900, 480, { steps: 5 }); await pg.mouse.up(); await wait(300);
    const y1 = await pg.evaluate(() => ({ yaw: N.App.v3.walk.yaw, path: !!N.App.v3.walk.path })), q1 = await cam();
    chk(Math.abs(y1.yaw - y0) > 0.2 && !y1.path && Math.hypot(q1.fx - q0.fx, q1.fy - q0.fy) < 1, 'tempiant pele – dairomasi, figūrėlė niekur neina', JSON.stringify({ y0, y1 }));
  }

  // ---------- 6. Ūgis 1,0 ir 2,3 m ----------
  await pg.evaluate((c) => { N.App.setCamType('first', [c.x, c.y]); }, roomC); await settle(500);
  await openPop();
  const setH = async (val) => { await pg.fill('#v3h', val); await pg.press('#v3h', 'Tab'); await settle(400); return cam(); };
  const h10 = await setH('1.0');
  const s10 = await pg.evaluate(() => N.App.p.settings.userHeight);
  chk(s10 === 100 && Math.abs(h10.h - h10.floor - 93) < 2, 'ūgis 1,0 m – akys 0,93 m virš grindų', JSON.stringify({ s10, eye: Math.round(h10.h - h10.floor) }));
  await openPop();
  const h23 = await setH('2.3');
  const s23 = await pg.evaluate(() => N.App.p.settings.userHeight);
  chk(s23 === 230 && Math.abs(h23.h - h23.floor - 214) < 2, 'ūgis 2,3 m – akys 2,14 m virš grindų', JSON.stringify({ s23, eye: Math.round(h23.h - h23.floor) }));
  await openPop();
  await setH('3');
  const s3 = await pg.evaluate(() => ({ s: N.App.p.settings.userHeight, inp: document.getElementById('v3h') && document.getElementById('v3h').value }));
  chk(s3.s === 230, 'per didelis ūgis (3 m) apribojamas iki 2,3 m', JSON.stringify(s3));
  await pg.evaluate(() => N.Shell.setFigHeight(1.8));

  // ---------- 7. Figūrėlės spalvos ----------
  await pg.evaluate(() => N.App.setCamType('third')); await settle(500);
  const cols = {};
  for (const k of ['white', 'black', 'yellow']) {
    await openPop();
    await pg.click(`#v3pop [data-figc="${k}"]`); await settle(400);
    cols[k] = await pg.evaluate(() => { const v = N.App.v3, f = v._fig; return { c: v.figColor, s: N.App.p.settings.figColor, body: f ? '#' + f.userData.parts.mBody.color.getHexString() : null, on: v._figOn, pressed: (document.querySelector('#v3pop [data-figc].on') || {}).dataset }; });
    if (k !== 'yellow') await shot('figura-' + k);
  }
  const okc = ['white', 'black', 'yellow'].every((k) => cols[k].c === k && cols[k].s === k && cols[k].on && cols[k].body === (k === 'white' ? '#f4f6fa' : k === 'black' ? '#17191e' : '#ffd23f'));
  chk(okc, 'figūrėlės spalvos: geltona / balta / juoda (projekte, 3D ir mygtukuose)', JSON.stringify(cols));
  const lab = await pg.evaluate(() => [...document.querySelectorAll('#v3pop [data-figc]')].map((b) => b.textContent).join('|'));
  chk(lab === 'Geltona|Balta|Juoda', 'spalvų mygtukai pavadinti', lab);
  const figSz = await pg.evaluate(() => { const v = N.App.v3; v.setUserHeight(100); v._figPre(); v.scene.remove(v._fig); const a = new THREE.Box3().setFromObject(v._fig.userData.parts.body); v.setUserHeight(230); v._figPre(); v.scene.remove(v._fig); const b2 = new THREE.Box3().setFromObject(v._fig.userData.parts.body); v.setUserHeight(180); return [a.max.y - a.min.y, b2.max.y - b2.min.y]; });
  chk(Math.abs(figSz[0] - 1.0) < 0.06 && Math.abs(figSz[1] - 2.3) < 0.12, 'figūrėlės aukštis atitinka ūgį (1,0 ir 2,3 m)', JSON.stringify(figSz));
  await pg.keyboard.press('Escape'); await settle(600);
  const esc = await cam();
  chk(esc.type === 'top' && !esc.walk, 'Esc – grįžtama į „Iš viršaus“', JSON.stringify({ type: esc.type, walk: esc.walk }));

  // ---------- 7b. Laiptai: akys visada ūgio aukštyje virš pakopos (lubų riba laiptuose netaikoma) ----------
  const stTpl = await pg.evaluate(() => { for (const t of N.TEMPLATES) { N.App.newFromTemplate(t.id); if (N.App.p.items.some((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && i.level === 0)) return t.id; } return null; });
  await pg.waitForFunction(() => N.App.v3.ctx && N.App.v3.wd && N.App.v3.wd.get(1) && N.App.p.items.some((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs), null, { timeout: 30000 }).catch(() => {});
  await wait(600);
  const st = await pg.evaluate(() => {
    const A = N.App, v = A.v3, p = A.p, it = p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && i.level === 0);
    if (!it) return null;
    A.setCamType('first', [it.x, it.y]);
    const w = v.walk, bad = []; let n = 0, top = 0;
    for (let dx = -300; dx <= 300; dx += 15) for (let dy = -300; dy <= 300; dy += 15) {
      const x = it.x + dx, y = it.y + dy;
      if (!v._onStairs(x, y, 0)) continue;
      const fl = v._floorAt(x, y, 0);
      w.x = x; w.y = y; w.level = fl.level; w.fy = fl.y; w.tfy = fl.y;
      v._applyWalkCam();
      const eye = v.cam.position.y - w.fy; n++; top = Math.max(top, w.fy);
      if (Math.abs(eye - v.userHeight * 0.0093) > 0.02) bad.push([Math.round(dx), Math.round(dy), +eye.toFixed(2), +w.fy.toFixed(2)]);
    }
    return { n, bad: bad.slice(0, 5), nb: bad.length, top: +top.toFixed(2) };
  });
  chk(st && st.n > 5 && st.nb === 0 && st.top > 1.5, stTpl + ': laiptuose akys visada 0,93 × ūgio virš pakopos (kylant į 2 aukštą kamera nepralenda pro perdangą)', JSON.stringify(st));
  await pg.evaluate(() => N.App.setCamType('top')); await settle(400);

  // ---------- 8. 2D ↔ 3D apkeitimas ----------
  const rect = (s) => pg.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { w: r.width, h: r.height, x: r.left, y: r.top }; }, s);
  const r0 = { v3: await rect('#v3'), cv: await rect('#cv') };
  await pg.click('#inSwap'); await settle(600);
  const r1 = { v3: await rect('#v3'), cv: await rect('#cv'), ls: await pg.evaluate(() => localStorage.getItem('nk-swap')), pr: await pg.getAttribute('#inSwap', 'aria-pressed') };
  chk(r0.v3.w > r0.cv.w && r1.cv.w > r1.v3.w && r1.cv.w >= r0.v3.w - 2 && Math.abs(r1.v3.w - r0.cv.w) < 4 && r1.ls === '1' && r1.pr === 'true', '„Apkeisti 2D ir 3D“: 2D – didelis vaizdas, 3D – langelyje (būsena išsaugota)', JSON.stringify({ r0, r1 }));
  await shot('apkeista-2d-3d');
  await pg.reload(); await wait(1500);
  await pg.click('#start .us-contb'); await wait(800); // kritikas 4 (1): perkrovus pradžia lieka – „Tęsti projektą …“
  const r2 = await pg.evaluate(() => document.getElementById('main').classList.contains('swap'));
  chk(r2, 'perkrovus puslapį – apkeitimas išlieka');
  await pg.click('#inSwap'); await settle(600);
  const r3 = { v3: await rect('#v3'), cv: await rect('#cv'), ls: await pg.evaluate(() => localStorage.getItem('nk-swap')) };
  chk(r3.v3.w > r3.cv.w && r3.ls === '0', 'paspaudus dar kartą – 3D vėl didelis', JSON.stringify(r3));

  chk(!errs.length, 'be klaidų konsolėje', errs.join(' | '));
  console.log(`KAMERA: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
