// J8 + (c) (P): figūrėlė trečiu asmeniu – sudalintas kūnas su procedūriniu skeletu ir eisena (e2-figura.js).
// Tikrinama: figūrėlė iš dalių (14 kaulų, 3 piešimo kvietimai, geometrija nekuriama per kadrą); figState().anim keičiasi
// idle → walk (tikrame kadrų cikle); bėgant (Shift) – run; pėdos ant grindų (|pėda − paviršius| < 3 cm), atraminė pėda neslysta;
// lipant laiptais pėdos ant pakopų – lyginama su tikru 3D pakopos paviršiumi (spindulys žemyn) ir _figTread, pėdų aukščiai skiriasi
// pakopos aukščio kartotiniu (ne nuožulniai), anim = 'stairs', užlipama į 2 aukštą; užstotos figūrėlės aura matoma per sienas
// (_figOcc); konsolėje klaidų nėra. Ekrano nuotraukos peržiūrai – docs/reports/figura-*.png (stovint, einant, laiptuose).
// Paleidimas: node tests/p-figura.js  (paskutinė eilutė „FIGURA: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports');
fs.mkdirSync(REP, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 600) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 2).join('')));
  pg.on('console', (m) => { if ((m.type() === 'error' || /figūrėlės animacija/.test(m.text())) && !/GPU stall|GL Driver|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const wait = (ms) => pg.waitForTimeout(ms);
  // dviaukštis šablonas su tiesiais laiptais 1 aukšte
  const tpl = await pg.evaluate(() => {
    const ok = (p) => p.items.some((i) => i.level === 0 && N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs === 'straight') && p.levels && p.levels.length > 1;
    const ids = ['dviaukstis-180', ...N.TEMPLATES.map((t) => t.id)];
    for (const id of ids) { const t = N.TEMPLATES.find((q) => q.id === id); try { if (t && ok(t.build())) return id; } catch (e) { /* kitas */ } }
    return null;
  });
  chk(!!tpl, 'rastas dviaukštis šablonas su tiesiais laiptais', tpl);
  await pg.evaluate((id) => N.App.newFromTemplate(id), tpl);
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && N.App.v3.wd.get(1), null, { timeout: 30000 });
  await wait(800);
  const ready = () => pg.waitForFunction(() => !N.App.v3._compiling && !N.App.v3._tw && !N.App.v3._busy, null, { timeout: 30000 }).catch(() => {});
  /** Nuotrauka su kamera iš šono (side – į dešinę nuo figūrėlės, back – už jos, up – aukštis virš grindų, m): kadras piešiamas
      vieną kartą, įprastas ciklas tuo metu sulaikytas (_hold). */
  const sideShot = async (n, side, back, up) => {
    await ready();
    await pg.evaluate(([side, back, up]) => {
      const v = N.App.v3, w = v.walk, b = v.figState().body, x = w.x / 100, z = w.y / 100, fx = Math.cos(b), fz = Math.sin(b);
      v._hold = true;
      v.cam.position.set(x - fz * side - fx * back, w.fy + up, z + fx * side - fz * back);
      v.cam.lookAt(x + fx * 0.15, w.fy + 0.8, z + fz * 0.15); v.cam.updateMatrixWorld();
      const f = v._figPre(); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f);
    }, [side, back, up]);
    await pg.screenshot({ path: path.join(REP, 'figura-' + n + '.png') });
    await pg.evaluate(() => { const v = N.App.v3; v._hold = false; v.dirty = true; });
  };
  // laiptų pradžia: 1,3 m prieš pirmą pakopą, veidu į laiptus
  const S0 = await pg.evaluate(() => {
    const p = N.App.p, it = p.items.find((i) => i.level === 0 && N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs === 'straight');
    const pa = N.stairWorldPath(it), A = pa[0], B = pa[pa.length - 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
    const g = N.stairGeom(it, p);
    return { start: [A[0] - d[0] * 130, A[1] - d[1] * 130], yaw: Math.atan2(d[1], d[0]), A, B, n: g.n, h: g.h / 100, z0: N.levelZ(p, 0) / 100 };
  });
  await pg.evaluate((S0) => { N.App.setCamType('third', S0.start); const v = N.App.v3; v.walk.yaw = S0.yaw; v.walk.pitch = 0.1; v.dirty = true; }, S0);
  await ready(); await wait(1200);
  await pg.waitForFunction(() => N.App.v3.figState().ball, null, { timeout: 20000 }).catch(() => {});
  // ---------- 1. Sandara ----------
  const k1 = await pg.evaluate(() => {
    const v = N.App.v3, f = v._fig, pr = f && f.userData.parts;
    const sk = []; if (f) f.traverse((o) => { if (o.isSkinnedMesh) sk.push(o); });
    return { bones: pr ? pr.bones.length : 0, sk: sk.length, geo: sk.length ? sk[0].geometry.uuid : null, same: sk.every((o) => o.geometry === sk[0].geometry), tris: sk.length ? sk[0].geometry.index.count / 3 : 0, cast: sk.some((o) => o.castShadow) };
  });
  chk(k1.bones === 14 && k1.sk === 3 && k1.same && k1.tris > 1500 && k1.tris < 12000 && !k1.cast, 'figūrėlė iš dalių: 14 kaulų, viena geometrija, 3 piešimo kvietimai (gylis, kūnas, aura), be šešėlio', JSON.stringify(k1));
  // ---------- 2. Stovint: pėdos ant grindų ----------
  const fs0 = await pg.evaluate(() => { const v = N.App.v3, s = v.figState(); return { s, tr: s.ball.map((q) => v._figTread(q[0], q[1], v.walk.level)), ty: s.ball.map((q) => v.treadY ? v.treadY(q[0], q[1], v.walk.level) : null), fy: v.walk.fy }; });
  chk(fs0.s.anim === 'idle' && fs0.s.stance[0] && fs0.s.stance[1], 'stovint: anim = idle, abi pėdos atrama', JSON.stringify(fs0.s));
  chk(fs0.s.feet.every((y, i) => Math.abs(y - fs0.tr[i]) < 0.03 && (fs0.ty[i] == null || Math.abs(y - fs0.ty[i]) < 0.03)), 'stovint: pėdos ant grindų (|pėda − paviršius| < 3 cm, ir pagal treadY)', JSON.stringify(fs0));
  await sideShot('stovint', 0.9, -1.9, 1.35);
  // ---------- 3. Tikras kadrų ciklas: idle → walk (lauke, šalia namo – atvira vieta) ----------
  await pg.evaluate(() => {
    const A = N.App, v = A.v3, w = v.walk, s = A.p.site, hb = N.houseBBox(A.p);
    A.setCamType('third', [Math.max(s.x + 150, hb.x0 - 300), hb.y0 + 100]);
    w.yaw = Math.PI / 2; w.pitch = 0.05; v.dirty = true;
  });
  await ready(); await wait(600);
  await pg.evaluate(() => N.App.v3.walk.keys.add('KeyW'));
  const seen = await pg.evaluate(async () => {
    const v = N.App.v3, t0 = performance.now(), an = new Set();
    while (performance.now() - t0 < 6000) { await new Promise((r) => setTimeout(r, 60)); an.add(v.figState().anim); if (an.has('walk')) break; }
    return [...an];
  });
  chk(seen.includes('walk'), 'paspaudus W – anim pereina idle → walk', seen.join(','));
  await wait(150);
  await sideShot('einant', -2.0, 0.5, 1.1);
  await pg.evaluate(() => N.App.v3.walk.keys.delete('KeyW'));
  await wait(300);

  // ---------- 4. Imitacija fiksuotu žingsniu (1/30 s): laiptais į 2 aukštą ir atgal žemyn ----------
  const simStairs = (down) => pg.evaluate(([S0, down]) => {
    const v = N.App.v3, w = v.walk, T = THREE, rc = new T.Raycaster(), DN = new T.Vector3(0, -1, 0), o = new T.Vector3();
    const L = Math.hypot(S0.B[0] - S0.A[0], S0.B[1] - S0.A[1]), d = [(S0.B[0] - S0.A[0]) / L, (S0.B[1] - S0.A[1]) / L];
    if (down) { w.x = S0.B[0] + d[0] * 30; w.y = S0.B[1] + d[1] * 30; w.level = 1; w.yaw = S0.yaw + Math.PI; } else { w.x = S0.start[0]; w.y = S0.start[1]; w.level = 0; w.yaw = S0.yaw; }
    w.fy = v._floorAt(w.x, w.y, w.level).y; w.tfy = null; w.path = null; v._figS = null;
    const surf = (x, y, top) => { o.set(x / 100, top + 0.3, y / 100); rc.set(o, DN); rc.far = 0.8; const h = rc.intersectObjects(v.root.children, true).find((q) => q.object.visible && !q.object.userData.fig); return h ? h.point.y : null; };
    const dt = 1 / 30, out = { n: 0, floorBad: [], treadBad: [], rayBad: [], slide: [], stairFrames: 0, multi: 0, diffRiser: 0, nonInt: [], anims: {}, maxLevel: -9, minLevel: 9, rayN: 0 };
    let prev = null;
    w.keys.clear(); w.keys.add('KeyW');
    for (let k = 0; k < 260 && !(down ? w.level === 0 && Math.hypot(w.x - S0.A[0], w.y - S0.A[1]) > 70 : w.level === 1 && Math.hypot(w.x - S0.B[0], w.y - S0.B[1]) > 60 && k > 20); k++) {
      v._walkStep(dt);
      const f = v._figPre(dt); if (f) v.scene.remove(f);
      const s = v.figState(); out.n++;
      out.anims[s.anim] = (out.anims[s.anim] || 0) + 1;
      out.maxLevel = Math.max(out.maxLevel, w.level); out.minLevel = Math.min(out.minLevel, w.level);
      const onSt = s.anim === 'stairs';
      for (let i = 0; i < 2; i++) {
        if (!s.stance[i]) continue;
        const q = s.ball[i], tr = v._figTread(q[0], q[1], w.level);
        if (Math.abs(s.feet[i] - tr) >= 0.03) out.treadBad.push([k, i, s.feet[i], +tr.toFixed(3)]);
        if (onSt && k % 2 === 0) { const r = surf(q[0], q[1], s.feet[i]); out.rayN++; if (r == null || Math.abs(r - s.feet[i]) >= 0.03) out.rayBad.push([k, i, s.feet[i], r == null ? null : +r.toFixed(3)]); }
        if (!onSt && w.level === 0) { const fl = v._floorAt(q[0], q[1], 0).y; if (Math.abs(fl - s.feet[i]) >= 0.03 && Math.abs(tr - s.feet[i]) >= 0.03) out.floorBad.push([k, i, s.feet[i], fl]); }
        if (prev && prev.stance[i] && Math.hypot(q[0] - prev.ball[i][0], q[1] - prev.ball[i][1]) > 1.5) out.slide.push([k, i, q, prev.ball[i]]);
      }
      if (onSt && s.stance[0] && s.stance[1]) {
        out.stairFrames++;
        const r = (s.feet[0] - s.feet[1]) / S0.h;
        if (Math.abs(r - Math.round(r)) > 0.15) out.nonInt.push([k, s.feet]);
        if (Math.abs(Math.round(r)) >= 1) out.diffRiser++;
      }
      for (let i = 0; i < 2; i++) if (onSt && s.stance[i]) { const m = (s.feet[i] - S0.z0) / S0.h; if (Math.abs(m - Math.round(m)) > 0.15) out.nonInt.push([k, i, s.feet[i]]); else out.multi++; }
      prev = s;
    }
    w.keys.clear();
    for (let k = 0; k < 40; k++) { v._walkStep(dt); const f = v._figPre(dt); if (f) v.scene.remove(f); }
    out.end = v.figState(); out.level = w.level;
    return out;
  }, [S0, down]);
  for (const down of [false, true]) {
    const sim = await simStairs(down), D = down ? ' (žemyn)' : '';
    chk(sim.anims.walk > 0 && sim.anims.stairs > 0, 'eisena: walk lygiomis grindimis, stairs laiptuose' + D, JSON.stringify(sim.anims));
    if (down) chk(sim.minLevel === 0 && sim.level === 0, 'figūrėlė nulipa laiptais į 1 aukštą', JSON.stringify({ minLevel: sim.minLevel, level: sim.level, n: sim.n }));
    else chk(sim.maxLevel === 1 && sim.level === 1, 'figūrėlė užlipa laiptais į 2 aukštą', JSON.stringify({ maxLevel: sim.maxLevel, level: sim.level, n: sim.n }));
    chk(!sim.floorBad.length, 'einant grindimis atraminės pėdos ant grindų (< 3 cm)' + D, JSON.stringify(sim.floorBad.slice(0, 5)));
    chk(!sim.treadBad.length, 'atraminės pėdos aukštis = _figTread pėdos taške (< 3 cm) visą kelią' + D, JSON.stringify(sim.treadBad.slice(0, 5)));
    chk(sim.rayN > 10 && !sim.rayBad.length, 'laiptuose atraminės pėdos ant tikro 3D pakopos paviršiaus (< 3 cm, spindulys žemyn)' + D, JSON.stringify({ n: sim.rayN, bad: sim.rayBad.slice(0, 6) }));
    chk(sim.multi > 10 && !sim.nonInt.length && sim.diffRiser > 0, 'laiptuose pėdos ant pakopų: aukščiai – pakopos aukščio kartotiniai, pėdos skiriasi pakopa (ne nuožulniai)' + D, JSON.stringify({ multi: sim.multi, diffRiser: sim.diffRiser, stairFrames: sim.stairFrames, nonInt: sim.nonInt.slice(0, 5) }));
    chk(!sim.slide.length, 'atraminė pėda neslysta (pėdos taškas nejuda, kol ji atrama)' + D, JSON.stringify(sim.slide.slice(0, 4)));
    chk(sim.end.anim === 'idle' && sim.end.stance[0] && sim.end.stance[1], 'sustojus – anim = idle, abi pėdos pristatytos' + D, JSON.stringify(sim.end));
  }

  // ---------- 5. Laiptų vidurys: nuotrauka (trečiu asmeniu, kamera iš šono – iš holo) ----------
  await pg.evaluate((S0) => {
    const v = N.App.v3, w = v.walk, dt = 1 / 30;
    N.App.setCamType('third', S0.start); w.yaw = S0.yaw;
    w.keys.clear(); w.keys.add('KeyW');
    for (let k = 0; k < 200; k++) { v._walkStep(dt); const f = v._figPre(dt); if (f) v.scene.remove(f); const t = Math.hypot(w.x - S0.A[0], w.y - S0.A[1]) / Math.hypot(S0.B[0] - S0.A[0], S0.B[1] - S0.A[1]); if (t > 0.4) break; }
    w.keys.clear();
  }, S0);
  await wait(900);
  await sideShot('laiptuose', 0.95, 2.1, 1.2);

  // ---------- 6. Bėgimas (Shift) ----------
  const run = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, A = N.App, p = A.p, dt = 1 / 30;
    const r = p.rooms.filter((q) => q.level === 0 && !N.isOutdoor(q)).sort((a, b) => N.G.area(b.pts) - N.G.area(a.pts))[0];
    const bb = N.G.bbox(r.pts), long = bb.x1 - bb.x0 > bb.y1 - bb.y0;
    A.setCamType('third', long ? [bb.x0 + 80, (bb.y0 + bb.y1) / 2] : [(bb.x0 + bb.x1) / 2, bb.y0 + 80]);
    w.yaw = long ? 0 : Math.PI / 2;
    // V4 (2026-12-21): baldai – kliūtys; bėgimui parenkama juosta be baldų (4,5 m laisvai)
    for (let k = 0; k < 40; k++) { const o = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 20, s0 = long ? [bb.x0 + 80, (bb.y0 + bb.y1) / 2 + o] : [(bb.x0 + bb.x1) / 2 + o, bb.y0 + 80], s1 = long ? [s0[0] + 450, s0[1]] : [s0[0], s0[1] + 450]; if (N.G.inPoly(s0, r.pts) && v._clearPath(s0, s1, 0, 30)) { w.x = s0[0]; w.y = s0[1]; break; } }
    w.keys.clear(); w.keys.add('KeyW'); w.keys.add('ShiftLeft');
    const an = {};
    for (let k = 0; k < 45; k++) { v._walkStep(dt); const f = v._figPre(dt); if (f) v.scene.remove(f); const s = v.figState(); an[s.anim] = (an[s.anim] || 0) + 1; }
    w.keys.clear();
    return { room: r.name, an };
  });
  chk(run.an.run > 0, 'su Shift – anim = run (sklandus perėjimas ėjimas → bėgimas)', JSON.stringify(run));

  // ---------- 7. Užstota figūrėlė: aura per sienas ----------
  const xr = await pg.evaluate(() => {
    const v = N.App.v3, o = [];
    v._figOcc = true; const f1 = v._figPre(); if (f1) v.scene.remove(f1); o.push(v.figState().xray);
    v._figOcc = false; const f2 = v._figPre(); if (f2) v.scene.remove(f2); o.push(v.figState().xray);
    return o;
  });
  chk(xr[0] === true && xr[1] === false, 'užstota (_figOcc) – aura matoma per sienas (depthTest išjungtas), neužstota – įprastai', JSON.stringify(xr));
  // geometrija nekuriama iš naujo
  const g2 = await pg.evaluate(() => { let id = null; N.App.v3._fig.traverse((o) => { if (o.isSkinnedMesh && !id) id = o.geometry.uuid; }); return id; });
  chk(g2 === k1.geo, 'geometrija sukurta vieną kartą (po ėjimo – ta pati)', g2);
  chk(!errs.length, 'konsolėje klaidų nėra', errs.slice(0, 5).join(' | '));
  await b.close(); srv.close();
  console.log(`FIGURA: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(1); });
