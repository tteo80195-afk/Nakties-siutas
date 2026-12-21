// ĖJIMAS 33: figūros eisenos būsenos ir inercija (e4-ejimas-figura.js, e4-ejimas-valdymas.js).
// Tikrinama (deterministiškai, fiksuotu žingsniu – _walkStep + _figPre(dt), be realaus laiko): stovint 'idle'; W → 'start' → 'walk';
// įsibėgėjimas iki ėjimo greičio per 0,15–0,3 s; paleidus – 'stop' ir sustojama per 0,15–0,3 s; C – lėtas ėjimas ('slow', ~75 cm/s);
// dukart W – risnojimas ('jog', ~260); Shift – bėgimas ('run', ~420); S iš vietos trečiu asmeniu – 'turn' (apsisukimas vietoje ≤ 0,35 s,
// kol pasisuka – nejuda); pultelis (N.Ejimas.padMock): kairė lazdelė mažai – 'slow', iki galo – 'jog', A – 'run', dešinė – suka žvilgsnį;
// kokybė Žema – be gylio paruošimo, figState().quality; figūros animacijos CPU kaina kadrui; konsolėje klaidų nėra.
// Paleidimas: node tests/ejimas-busenos.js  (paskutinė eilutė „EJIMAS-BUSENOS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 600) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || /ėjimo sluoksniai|figūrėlės animacija/.test(m.text())) && !/GPU stall|GL Driver|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  const tpl = await pg.evaluate(() => { const t = N.TEMPLATES.find((q) => q.id === 'dviaukstis-180') || N.TEMPLATES[0]; return t.id; });
  await pg.evaluate((id) => N.App.newFromTemplate(id), tpl);
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd, null, { timeout: 30000 });
  await pg.waitForTimeout(600);
  // laisva vieta 0 aukšte: į priekį ≥ 3,4 m, atgal ≥ 1,2 m, į šonus ≥ 1,1 m (be sienų ir baldų) – figūra pradeda ten, žiūri į priekį
  await pg.evaluate(() => N.App.setCamType('third'));
  await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
  const free = await pg.evaluate(() => {
    const v = N.App.v3, G = N.G;
    const cl = (x, y, a, d) => v._clearPath([x, y], [x + Math.cos(a) * d, y + Math.sin(a) * d], 0, 32);
    const ok = (x, y, a) => cl(x, y, a, 340) && cl(x, y, a + Math.PI, 120) && cl(x, y, a + Math.PI / 2, 110) && cl(x, y, a - Math.PI / 2, 110) && v._insideAt(x, y, 0);
    for (const r of N.App.p.rooms.filter((q) => (q.level || 0) === 0 && !N.isOutdoor(q)).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts))) {
      const b = G.bbox(r.pts);
      for (let x = b.x0 + 40; x < b.x1; x += 20) for (let y = b.y0 + 40; y < b.y1; y += 20) if (G.inPoly([x, y], r.pts)) for (let k = 0; k < 8; k++) if (ok(x, y, (k * Math.PI) / 4)) return [x, y, (k * Math.PI) / 4];
    }
    return null;
  });
  chk(!!free, 'rasta laisva vieta (3,4 m į priekį)', free);
  await pg.evaluate((f) => N.App.setCamType('third', [f[0], f[1]]), free);
  const Y0 = free[2];
  await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
  await pg.waitForTimeout(500);
  /** Simuliacija: klavišai keys (Set), sek s, žingsnis 1/60; grąžina būsenų seką ir greičius. */
  const sim = (keys, sec, opt) => pg.evaluate(([keys, sec, opt]) => {
    const v = N.App.v3, w = v.walk;
    v._hold = true; // įprastas ciklas nepiešia – tik mūsų žingsniai
    w.keys.clear(); w.tap = {};
    for (const k of keys) w.keys.add(k);
    const out = [], dt = 1 / 60;
    for (let i = 0; i < Math.round(sec / dt); i++) {
      if (opt && opt.release && i === Math.round(opt.release / dt)) w.keys.clear();
      if (opt && opt.pad) N.Ejimas.padMock = i < Math.round((opt.padT || sec) / dt) ? opt.pad : null;
      v._walkStep(dt); v._applyWalkCam();
      v._figPre(dt); if (v._fig) v.scene.remove(v._fig);
      const s = v.figState();
      out.push({ t: (i + 1) * dt, g: s.gait, spd: Math.round(Math.hypot(w.vx || 0, w.vy || 0)), x: w.x, y: w.y, body: w.body, yaw: w.yaw, wg: w.gait });
    }
    w.keys.clear();
    N.Ejimas.padMock = null;
    v._hold = false; v.dirty = true;
    return out;
  }, [keys, sec, opt || null]);
  const settle = () => sim([], 1.2);
  const home = await pg.evaluate((y0) => [N.App.v3.walk.x, N.App.v3.walk.y, y0], Y0);
  const reset = () => pg.evaluate((h) => { const v = N.App.v3, w = v.walk; if (w.level !== 0) v.walkStart(h[0], h[1], 0); w.x = h[0]; w.y = h[1]; w.level = 0; w.fy = v._floorAt(h[0], h[1], 0).y; w.path = null; w.yaw = w.body = h[2]; w.vx = w.vy = 0; if (v._ej) { v._ej.slow = false; v._ej.jog = false; } }, home);
  // 1) stovint – idle
  await reset(); let r = await settle();
  chk(r[r.length - 1].g === 'idle', 'stovint – idle (kvėpavimas)', r[r.length - 1]);
  // 2) W: start → walk; įsibėgėjimas 0,15–0,3 s; paleidus stop → idle per 0,15–0,3 s
  await reset();
  r = await pg.evaluate(() => { const v = N.App.v3; v._ejInit(); return 1; });
  r = await sim(['KeyW'], 1.4, { release: 1.0 });
  const tAcc = (r.find((q) => q.spd >= 150 * 0.95) || {}).t;
  chk(tAcc >= 0.12 && tAcc <= 0.3, 'įsibėgėjimas iki ėjimo greičio 0,15–0,3 s', tAcc);
  const seq = r.map((q) => q.g).filter((g, i, a) => i === 0 || a[i - 1] !== g);
  chk(seq.includes('start') && seq.includes('walk'), 'W: start → walk', seq.join(' → '));
  chk(seq.includes('stop'), 'paleidus W – stop (inercija)', seq.join(' → '));
  const iRel = Math.round(1.0 * 60), tStop = (r.slice(iRel).find((q) => q.spd < 2) || {}).t;
  chk(tStop != null && tStop - 1.0 >= 0.12 && tStop - 1.0 <= 0.3, 'sustojimas 0,15–0,3 s', tStop != null ? (tStop - 1.0).toFixed(3) : 'nesustojo');
  const mid = r[Math.round(0.8 * 60)];
  chk(Math.abs(mid.spd - 150) < 8 && mid.g === 'walk', 'ėjimas ~150 cm/s', mid);
  await settle();
  // 3) C – lėtas ėjimas
  await reset();
  await pg.evaluate(() => { N.App.v3._ej.slow = true; });
  r = await sim(['KeyW'], 1.0);
  chk(r[r.length - 1].g === 'slow' && Math.abs(r[r.length - 1].spd - 75) < 6, 'C – lėtas ėjimas ~75 cm/s', r[r.length - 1]);
  await pg.evaluate(() => { N.App.v3._ej.slow = false; });
  await settle();
  // 4) risnojimas (dukart W)
  await reset();
  await pg.evaluate(() => { N.App.v3._ej.jog = true; });
  r = await sim(['KeyW'], 1.0);
  chk(r[r.length - 1].g === 'jog' && Math.abs(r[r.length - 1].spd - 260) < 10, 'dukart W – risnojimas ~260 cm/s', r[r.length - 1]);
  await pg.evaluate(() => { N.App.v3._ej.jog = false; });
  await settle();
  // 5) Shift – bėgimas
  await reset();
  r = await sim(['KeyW', 'ShiftLeft'], 1.0);
  const tRun = (r.find((q) => q.spd >= 420 * 0.95) || {}).t;
  chk(r[r.length - 1].g === 'run' || r.some((q) => q.g === 'run'), 'Shift – bėgimas', r.map((q) => q.g).filter((g, i, a) => i === 0 || a[i - 1] !== g).join(' → '));
  chk(tRun >= 0.15 && tRun <= 0.32, 'įsibėgėjimas iki bėgimo ≤ 0,3 s', tRun);
  await settle();
  // 6) apsisukimas vietoje: S iš vietos
  await reset(); await settle();
  r = await sim(['KeyS'], 0.8);
  const tr = r.filter((q) => q.g === 'turn');
  const x0 = r[0].x, y0 = r[0].y, iTurnEnd = r.findIndex((q) => q.g !== 'turn' && q.t > 0.05);
  chk(tr.length > 0, 'S iš vietos – apsisukimas (turn)', r.slice(0, 30).map((q) => q.g).filter((g, i, a) => i === 0 || a[i - 1] !== g).join(' → '));
  const turnDur = tr.length / 60;
  chk(turnDur > 0.1 && turnDur <= 0.4, 'apsisukimas trunka 0,1–0,4 s', turnDur.toFixed(3));
  const movedInTurn = tr.length ? Math.hypot(tr[tr.length - 1].x - x0, tr[tr.length - 1].y - y0) : 99;
  chk(movedInTurn < 3, 'kol sukasi – vietoje (< 3 cm)', movedInTurn.toFixed(1));
  const last = r[r.length - 1];
  chk(Math.abs(Math.atan2(Math.sin(last.body - Y0 - Math.PI), Math.cos(last.body - Y0 - Math.PI))) < 0.3, 'po apsisukimo kūnas atgal (π)', last.body);
  await settle();
  // 6b) apsisukimas: pėdos žengia, pėdos posūkis pasaulyje ≤ 15°/kadrą (kritikas 31)
  await reset(); await settle();
  const tw = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk; v._hold = true; N.Ejimas.quality = 'med';
    w.keys.clear(); w.keys.add('KeyS');
    const prev = [null, null], q = new THREE.Quaternion(); let steps = 0, mx = 0, sw0 = [false, false];
    for (let i = 0; i < 40; i++) {
      v._walkStep(1 / 60); v._applyWalkCam(); const f = v._figPre(1 / 60); if (f) v.scene.remove(f);
      const S = v._figS, bones = v._fig.userData.parts.bones; v._fig.updateMatrixWorld(true);
      [10, 13].forEach((bi, k) => { bones[bi].getWorldQuaternion(q); if (prev[k] && i > 1) mx = Math.max(mx, prev[k].angleTo(q)); prev[k] = q.clone(); if (S.feet[k].sw && !sw0[k]) steps++; sw0[k] = S.feet[k].sw; });
    }
    w.keys.clear(); N.Ejimas.quality = null; v._hold = false; v.dirty = true;
    return { steps, mx: +mx.toFixed(3) };
  });
  chk(tw.steps >= 1, 'apsisukant pėdos žengia žingsneliais', tw);
  chk(tw.mx <= 0.262, 'apsisukant pėdos posūkis pasaulyje ≤ 15°/kadrą', tw);
  await settle();
  // 6c) sėlinimas (Ctrl paspausti ir atleisti): 70 cm/s, būsena sneak; D – žingsnis į šoną, kūnas lieka kameros kryptimi
  await reset(); await settle();
  await pg.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ControlLeft', key: 'Control' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ControlLeft', key: 'Control' })); });
  const sn = await pg.evaluate(() => !!(N.App.v3._ej && N.App.v3._ej.sneak));
  chk(sn, 'Ctrl – sėlinimas įjungtas');
  r = await sim(['KeyW'], 1.0);
  chk(r[r.length - 1].g === 'sneak' && Math.abs(r[r.length - 1].spd - 70) < 6, 'sėlinimas ~70 cm/s, būsena sneak', r[r.length - 1]);
  await settle(); await reset();
  r = await sim(['KeyD'], 0.8);
  { const L = r[r.length - 1], dx = L.x - home[0], dy = L.y - home[1], side = -dx * Math.sin(Y0) + dy * Math.cos(Y0);
    chk(Math.abs(Math.atan2(Math.sin(L.body - Y0), Math.cos(L.body - Y0))) < 0.25 && side > 25, 'sėlinant D – žingsnis į šoną, kūnas nepasisuka', { body: L.body, Y0, side: Math.round(side) }); }
  await settle();
  await pg.evaluate(() => { const ej = N.App.v3._ej; ej.sneak = false; });
  // 6d) pasvirimas į posūkį bėgant lanku
  await reset();
  const bk = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk; v._hold = true; N.Ejimas.quality = 'med'; w.keys.clear(); w.keys.add('KeyW'); w.keys.add('ShiftLeft'); let mx = 0;
    for (let i = 0; i < 50; i++) { w.yaw += 0.04; w.lookT = performance.now(); v._walkStep(1 / 60); const f = v._figPre(1 / 60); if (f) v.scene.remove(f); mx = Math.max(mx, Math.abs(v._figS.ejBank || 0)); }
    w.keys.clear(); for (let i = 0; i < 40; i++) v._walkStep(1 / 60); N.Ejimas.quality = null; v._hold = false; return +mx.toFixed(3);
  });
  chk(bk > 0.03, 'bėgant lanku – liemuo pasvyra į posūkį', bk);
  // 6e) stovint ilgiau – apsidairo (Vidutinė / Aukšta; Žemoje galvos sluoksnių nėra)
  await reset(); await pg.evaluate(() => { N.Ejimas.quality = 'med'; });
  r = await sim([], 6);
  const lk = await pg.evaluate(() => { const S = N.App.v3._figS; return +(Math.abs(S.ejLook || 0)).toFixed(3); });
  await pg.evaluate(() => { N.Ejimas.quality = null; });
  chk(lk > 0.08, 'stovint > 3 s – apsidairo (galva pasisuka)', lk);
  // 6f) ankštai (3 mažiausi kambariai) trečiu asmeniu figūra lieka matoma (permatoma pagal kameros atstumą), ne slepiama – be 1↔3 perjungimo
  const tight = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, G = N.G, rs = N.App.p.rooms.filter((r) => !N.isOutdoor(r) && G.absArea(r.pts) / 1e4 > 1.5).sort((a, b) => G.absArea(a.pts) - G.absArea(b.pts)).slice(0, 3); // mažiausi kambariai
    const out = [];
    for (const r of rs.slice(0, 4)) {
      const c = v._collide(...G.centroid(r.pts), r.level || 0); v.walkStart(c[0], c[1], r.level || 0); v._hold = true;
      for (let k = 0; k < 4; k++) { w.yaw = (k * Math.PI) / 2; for (let i = 0; i < 20; i++) { v._walkStep(1 / 30); v._applyWalkCam(); const f = v._figPre(1 / 30); if (f) v.scene.remove(f); } out.push({ room: r.type, on: !!v._figOn, fpk: +((v.third && v.third.fpk) || 0).toFixed(2), near: v._ejNear }); }
      v._hold = false;
    }
    return out;
  });
  chk(tight.length && tight.every((q) => q.on), 'ankštai trečiu asmeniu figūra nupiešta (nepaslepiama)', tight.filter((q) => !q.on).slice(0, 4));
  await reset(); await settle();
  // 6g) ramybės animacijos (> 10 s): pasitempia, rankos ant klubų, žiūri į laikrodį; kadrai prašomi ir po 15 s (ne sustingimas)
  await reset();
  const fid = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, dt = 1 / 15; v._hold = true; N.Ejimas.quality = 'med'; w.keys.clear();
    const seen = {}; let handUp = 0, busy18 = null;
    for (let i = 0; i < Math.round(32 / dt); i++) {
      v._walkStep(dt); const f = v._figPre(dt); if (f) v.scene.remove(f);
      const s = v.figState(); if (s.fidget) seen[s.fidget] = (seen[s.fidget] || 0) + 1;
      if (s.fidget === 'stretch') { const bn = v._fig.userData.parts.bones, q = new THREE.Vector3(0, -0.19, 0).applyQuaternion(bn[5].quaternion).add(bn[5].position); handUp = Math.max(handUp, q.y); }
      if (i === Math.round(18 / dt)) { v._ejFidT = 0; busy18 = v._figBusy(); }
    }
    N.Ejimas.quality = null; v._hold = false; v.dirty = true;
    return { seen, handUp: +handUp.toFixed(2), busy18 };
  });
  chk(fid.seen.stretch > 0 && fid.seen.hips > 0 && fid.seen.watch > 0, 'ramybėje (> 10 s) – pasitempia, rankos ant klubų, žiūri į laikrodį', fid);
  chk(fid.handUp > 0.95, 'pasitempiant rankos virš galvos', fid.handUp);
  chk(fid.busy18 === true, 'po 15 s figūra nesustingsta (kadrai prašomi)', fid.busy18);
  // 6h) bėgimas: kvėpavimas kas antrą žingsnį, žingsnių garsai, sustojus – alsuoja
  await reset();
  const br = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, dt = 1 / 30, E2 = N.EjimasGarsai; v._hold = true; N.Ejimas.quality = 'med';
    E2.played.length = 0; w.keys.clear(); w.keys.add('KeyW'); w.keys.add('ShiftLeft');
    for (let i = 0; i < 75; i++) { v._walkStep(dt); const f = v._figPre(dt); if (f) v.scene.remove(f); }
    const run = E2.played.map((q) => q[0]); E2.played.length = 0; const tired = v.figState().tired;
    w.keys.clear();
    for (let i = 0; i < 120; i++) { v._walkStep(dt); const f = v._figPre(dt); if (f) v.scene.remove(f); }
    const after = E2.played.map((q) => q[0]);
    N.Ejimas.quality = null; v._hold = false; v.dirty = true;
    return { run, after, tired };
  });
  const nb = br.run.filter((q) => /^breath/.test(q)).length, ns = br.run.filter((q) => /^step/.test(q)).length;
  chk(ns >= 4 && nb >= 2 && nb <= ns, 'bėgant – žingsnių garsai ir kvėpavimas (kas antrą žingsnį)', { steps: ns, breath: nb });
  chk(br.after.filter((q) => /^breath/.test(q)).length >= 2, 'sustojus po bėgimo – alsuoja', { after: br.after.slice(0, 8), tired: br.tired });
  await reset(); await settle();
  // 7) pultelis
  await reset();
  r = await sim([], 0.8, { pad: { axes: [0, -0.35, 0, 0], buttons: [] } });
  chk(r[r.length - 1].wg === 'slow', 'pultelis: lazdelė mažai – lėtas', r[r.length - 1]);
  await settle(); await reset();
  r = await sim([], 0.8, { pad: { axes: [0, -1, 0, 0], buttons: [] } });
  chk(r[r.length - 1].wg === 'jog' && r[r.length - 1].spd > 200, 'pultelis: iki galo – risnojimas', r[r.length - 1]);
  await settle(); await reset();
  r = await sim([], 0.8, { pad: { axes: [0, -1, 0, 0], buttons: [true] } });
  chk(r[r.length - 1].wg === 'run' && r[r.length - 1].spd > 380, 'pultelis: A – bėgimas', r[r.length - 1]);
  await settle(); await reset();
  r = await sim([], 0.5, { pad: { axes: [0, 0, 1, 0], buttons: [] } });
  chk(r[r.length - 1].yaw - Y0 > 0.8 && r[r.length - 1].spd === 0, 'pultelis: dešinė lazdelė suka žvilgsnį, nejuda', r[r.length - 1]);
  await settle();
  // 8) kokybė
  const q = await pg.evaluate(() => {
    const v = N.App.v3; N.Ejimas.quality = 'low'; v._figPre(1 / 60); const pr = v._fig.userData.parts; let depthVis = null;
    v._fig.traverse((o) => { if (o.material === pr.mDepth) depthVis = o.visible; }); v.scene.remove(v._fig);
    const a = v.figState().quality; N.Ejimas.quality = 'med'; v._figPre(1 / 60); let d2 = null; v._fig.traverse((o) => { if (o.material === pr.mDepth) d2 = o.visible; }); v.scene.remove(v._fig);
    const b2 = v.figState().quality; N.Ejimas.quality = null; return { a, depthVis, d2, b: b2 };
  });
  chk(q.a === 'low' && q.depthVis === false && q.d2 === true, 'Žema – be gylio paruošimo; Vidutinė/Aukšta – su juo', q);
  // 9) figūros animacijos kaina (CPU, ms kadrui) kiekvienam lygiui – einant
  await reset();
  const cost = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, out = {};
    v._hold = true;
    for (const q of ['low', 'med', 'high']) {
      N.Ejimas.quality = q; w.keys.clear(); w.keys.add('KeyW');
      let t = 0; const n = 240;
      for (let i = 0; i < n; i++) { v._walkStep(1 / 60); if (i % 60 === 0) w.yaw += 1.5; const t0 = performance.now(); const f = v._figPre(1 / 60); t += performance.now() - t0; if (f) v.scene.remove(f); }
      out[q] = +(t / n).toFixed(3);
      w.keys.clear(); for (let i = 0; i < 60; i++) v._walkStep(1 / 60);
    }
    N.Ejimas.quality = null; v._hold = false; v.dirty = true;
    return out;
  });
  chk(cost.low <= cost.high * 1.2 + 0.05 && cost.med < 1.5, 'figūros animacija pigi: < 1,5 ms kadrui (Vidutinė), Žema ≤ Aukšta', cost);
  // 10) pirmu asmeniu (figūra nepiešiama) – žingsnių garsai pagal nueitą atstumą
  await pg.evaluate(() => N.App.setCamType('first')); await pg.waitForTimeout(400);
  await reset();
  await pg.evaluate(() => { N.EjimasGarsai.played.length = 0; });
  r = await sim(['KeyW'], 1.5);
  const fp = await pg.evaluate(() => N.EjimasGarsai.played.map((q) => q[0]));
  const nStep = fp.filter((q) => /^step:/.test(q)).length;
  chk(nStep >= 2 && nStep <= 5, 'pirmu asmeniu: 1,5 s ėjimo – 2–5 žingsnių garsai', fp);
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-BUSENOS: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
