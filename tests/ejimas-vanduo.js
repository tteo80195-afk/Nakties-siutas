// ĖJIMAS 33: baseinas, kubilas, gultas (e4-ejimas-vanduo.js, e4-ejimas-saveikos.js). Šablonas su baseinu ir gultais (su-garazu-180 / vila-220).
// Tikrinama: einant link baseino figūra sustoja prie krašto (neįeina į vandenį); užuomina „E – įlipti į baseiną“; E – įlipama (brenda prie
// krašto, toliau plaukia – kūnas gulsčias), pliūkštelėjimai; prie krašto – „E – išlipti“, išlipama; gultas – „E – atsigulti“, gulima
// (dubuo ~0,4 m, galva aukščiau dubens), W – atsikeliama; kubilas (pridėtas „Šalto vandens kubilas“) – „E – įlipti į kubilą“, sėdima,
// pliūkštelėjimas. Kadrai: docs/reports/ejimas33/po-7-*.jpg. Paleidimas: node tests/ejimas-vanduo.js („EJIMAS-VANDUO: OK n/n“)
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
  const tid = await pg.evaluate(() => (['su-garazu-180', 'vila-220'].find((id) => N.TEMPLATES.some((t) => t.id === id)) || null));
  chk(!!tid, 'šablonas su baseinu', tid);
  await pg.evaluate((id) => N.App.newFromTemplate(id), tid);
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd, null, { timeout: 30000 });
  await pg.evaluate(() => N.App.setCamType('third'));
  await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
  await pg.waitForTimeout(3000);
  await pg.addScriptTag({ content: `
    window.__sim = function (keys, sec, e) {
      const v = N.App.v3, w = v.walk, dt = 1 / 30; v._hold = true; N.Ejimas.quality = 'med';
      w.keys.clear(); keys.forEach((k) => w.keys.add(k));
      let swim = 0, maxRot = 0;
      for (let i = 0; i < Math.round(sec / dt); i++) { if (e && i === 6) v.doorToggle(); v._walkStep(dt); v._applyWalkCam(); const f = v._figPre(dt); if (f) v.scene.remove(f); const s = v.figState(); if (s.water === 'swim') swim++; if (v._fig) maxRot = Math.max(maxRot, -v._fig.userData.parts.body.rotation.z); }
      w.keys.clear(); N.Ejimas.quality = null;
      const s = v.figState(), H = v.userHeight / 100, bn = v._fig ? v._fig.userData.parts.bones : null;
      return { act: s.act, hint: s.hint, water: s.water, swim, maxRot: +maxRot.toFixed(2), x: w.x, y: w.y, body: w.body, pel: bn ? +(bn[0].position.y * H).toFixed(3) : null, head: bn ? +(bn[3].position.y * H).toFixed(3) : null };
    };
    window.__shot = function (side, back, up) {
      const v = N.App.v3, w = v.walk, bd = w.body, fx = Math.cos(bd), fz = Math.sin(bd), X = w.x / 100, Z = w.y / 100;
      v.cam.position.set(X - fz * side - fx * back, w.fy + up, Z + fx * side - fz * back); v.cam.lookAt(X + fx * 0.3, w.fy + 0.3, Z + fz * 0.3); v.cam.updateMatrixWorld();
      const f = v._figPre(1 / 30); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f);
    };
  ` });
  const shot = async (name, cam) => { await pg.evaluate((c) => window.__shot(c[0], c[1], c[2]), cam); await pg.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } }); await pg.evaluate(() => { N.App.v3._hold = false; }); };
  // --- baseinas ---
  const P0 = await pg.evaluate(() => {
    const p = N.App.p, pl = N.Ejimas.pools(p, 0)[0];
    if (!pl) return null;
    const c = N.G.centroid(pl.pts);
    // ilgiausias kraštas, taškas 150 cm už jo, veidu į centrą
    let best = null; for (let i = 0; i < pl.pts.length; i++) { const A = pl.pts[i], B = pl.pts[(i + 1) % pl.pts.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (!best || L > best.L) best = { A, B, L }; }
    const m = [(best.A[0] + best.B[0]) / 2, (best.A[1] + best.B[1]) / 2], dx = c[0] - m[0], dy = c[1] - m[1], L = Math.hypot(dx, dy) || 1;
    return { start: [m[0] - (dx / L) * 150, m[1] - (dy / L) * 150], yaw: Math.atan2(dy, dx), pts: pl.pts, c };
  });
  chk(!!P0, 'baseinas rastas', P0 && P0.pts.length);
  if (P0) {
    await pg.evaluate((P0) => { const v = N.App.v3, w = v.walk; v.walkStart(P0.start[0], P0.start[1], 0); w.yaw = w.body = P0.yaw; w.vx = w.vy = 0; }, P0);
    const r1 = await pg.evaluate(() => window.__sim(['KeyW'], 2.5));
    const inside1 = await pg.evaluate((pts) => N.G.inPoly([N.App.v3.walk.x, N.App.v3.walk.y], pts), P0.pts);
    chk(!inside1, 'einant link baseino – sustojama prie krašto (į vandenį neįeinama)', { x: Math.round(r1.x), y: Math.round(r1.y) });
    const r2 = await pg.evaluate(() => window.__sim([], 0.4));
    chk(/įlipti į baseiną/.test(r2.hint), 'užuomina „E – įlipti į baseiną“', r2.hint);
    await pg.evaluate(() => { N.EjimasGarsai.played.length = 0; });
    const r3 = await pg.evaluate(() => window.__sim([], 1.2, true));
    const inside3 = await pg.evaluate((pts) => N.G.inPoly([N.App.v3.walk.x, N.App.v3.walk.y], pts), P0.pts);
    chk(inside3 && r3.water, 'E – įlipama į vandenį (brenda)', { water: r3.water, inside3 });
    await shot('po-7-baseinas-brenda', [1.6, 1.8, 1.4]);
    const r4 = await pg.evaluate(() => window.__sim(['KeyW'], 3.0));
    const snd = await pg.evaluate(() => N.EjimasGarsai.played.map((q) => q[0]));
    chk(r4.swim > 0 && r4.maxRot > 1.0, 'toliau nuo krašto – plaukiama (kūnas gulsčias)', { swim: r4.swim, rot: r4.maxRot, water: r4.water });
    chk(snd.filter((q) => q === 'splash').length >= 2, 'pliūkštelėjimai (įlipant, plaukiant / brendant)', snd.slice(0, 12));
    await shot('po-7-baseinas-plaukia', [1.8, 1.0, 1.4]);
    // atgal prie krašto (apsisukama) ir išlipama
    const r5 = await pg.evaluate((P0) => { const v = N.App.v3, w = v.walk; w.yaw = w.body = P0.yaw + Math.PI; w.vx = w.vy = 0; return window.__sim(['KeyW'], 4.0); }, P0);
    const r6 = await pg.evaluate(() => window.__sim([], 0.4));
    chk(/išlipti iš baseino/.test(r6.hint), 'prie krašto iš vidaus – „E – išlipti iš baseino“', { hint: r6.hint, water: r5.water });
    const r7 = await pg.evaluate(() => window.__sim([], 1.4, true));
    const inside7 = await pg.evaluate((pts) => N.G.inPoly([N.App.v3.walk.x, N.App.v3.walk.y], pts), P0.pts);
    chk(!inside7 && !r7.water && r7.maxRot < 0.05, 'E – išlipama (figūra vėl stati, ne vandenyje)', { inside7, water: r7.water, rot: r7.maxRot });
  }
  // --- baseino laiptai (APLINKOS formatas stairs: { a, b, d }): įlipama tik jais ---
  if (P0) {
    const st = await pg.evaluate((P0) => {
      const p = N.App.p, r = p.rooms.find((q) => q.type === 'pool'); if (!r) return { none: true };
      const A = r.pts[0], B = r.pts[1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
      r.stairs = { a: [A[0] + u[0] * 40, A[1] + u[1] * 40], b: [A[0] + u[0] * 160, A[1] + u[1] * 160], d: 120 };
      const v = N.App.v3, w = v.walk, c = N.G.centroid(r.pts), m = [(r.stairs.a[0] + r.stairs.b[0]) / 2, (r.stairs.a[1] + r.stairs.b[1]) / 2];
      let nx = c[0] - m[0], ny = c[1] - m[1]; const l = Math.hypot(nx, ny); nx /= l; ny /= l;
      // toli nuo laiptų (kito krašto vidurys) – užuominos nėra
      const C = r.pts[2], D = r.pts[3], m2 = [(C[0] + D[0]) / 2, (C[1] + D[1]) / 2]; let n2x = c[0] - m2[0], n2y = c[1] - m2[1]; const l2 = Math.hypot(n2x, n2y); n2x /= l2; n2y /= l2;
      v.walkStart(m2[0] - n2x * 50, m2[1] - n2y * 50, 0); w.yaw = w.body = Math.atan2(n2y, n2x); v._ejWater = null; v._ejAct = null;
      const s0 = window.__sim([], 0.4);
      // prie laiptų – „įlipti laiptais“, E – vandenyje
      v.walkStart(m[0] - nx * 50, m[1] - ny * 50, 0); w.yaw = w.body = Math.atan2(ny, nx);
      const s1 = window.__sim([], 0.4), s2 = window.__sim([], 1.8, true);
      const inside = N.G.inPoly([w.x, w.y], r.pts);
      delete r.stairs; v._ejWater = null; v.walkStart(m[0] - nx * 80, m[1] - ny * 80, 0);
      return { far: s0.hint, near: s1.hint, water: s2.water, inside };
    }, P0);
    chk(!st.none && !/įlipti/.test(st.far) && /įlipti į baseiną laiptais/.test(st.near), 'baseinas su laiptais: įlipti – tik prie laiptų', st);
    chk(!st.none && st.inside && st.water, 'baseinas su laiptais: E – įlipama laiptais', st);
  }
  // --- gultas ---
  const L = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, p = N.App.p;
    for (const it of p.items.filter((q) => (N.ITEMS[q.cat] || {}).model === 'lounger')) {
      const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180;
      for (const sd of [1, -1]) {
        const lx = sd * (dd.w / 2 + 60), x = it.x + lx * Math.cos(a), y = it.y + lx * Math.sin(a), c = v._collide(x, y, 0);
        if (Math.hypot(c[0] - x, c[1] - y) > 2) continue;
        v.walkStart(x, y, 0); w.yaw = w.body = Math.atan2(it.y - y, it.x - x); w.vx = w.vy = 0; v._ejAct = null; v._ejWater = null;
        const s0 = window.__sim([], 0.4);
        if (!/atsigulti/.test(s0.hint)) continue;
        const s1 = window.__sim([], 1.0, true);
        return { hint: s0.hint, lie: s1 };
      }
    }
    return { none: true };
  });
  chk(!L.none && /^E – atsigulti ant gulto/.test(L.hint), 'gultas: užuomina „E – atsigulti ant gulto“', L.none ? L : L.hint);
  if (!L.none) {
    chk(L.lie.act && L.lie.act.phase === 'hold' && L.lie.pel > 0.3 && L.lie.pel < 0.55 && L.lie.head > L.lie.pel + 0.15, 'gultas: E – gulima (dubuo ~0,4 m, galva aukščiau)', L.lie);
    await shot('po-7-gultas', [2.2, 0.3, 1.3]);
    const s2 = await pg.evaluate(() => window.__sim(['KeyW'], 1.2));
    chk(!s2.act, 'gultas: W – atsikeliama', s2.act);
  }
  // --- kubilas (pridedamas) ---
  const K = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, p = N.App.p, G = N.G;
    // laisva vieta kieme: 3 m į pietus nuo namo
    const rs = p.rooms.filter((r) => (r.level || 0) === 0 && !N.isOutdoor(r)), bb = rs.reduce((a, q) => { const k = G.bbox(q.pts); return { x0: Math.min(a.x0, k.x0), x1: Math.max(a.x1, k.x1), y1: Math.max(a.y1, k.y1) }; }, { x0: 1e9, x1: -1e9, y1: -1e9 });
    for (let dx = -300; dx <= 300; dx += 150) {
      const x = (bb.x0 + bb.x1) / 2 + dx, y = bb.y1 + 300;
      const ok = [[0, 0], [90, 0], [-90, 0], [0, 90], [0, -90], [0, 200]].every((o) => { const c = v._collide(x + o[0], y + o[1], 0); return Math.hypot(c[0] - x - o[0], c[1] - y - o[1]) < 1; }) && !N.Ejimas.pools(p, 0).some((pl) => G.inPoly([x, y], pl.pts));
      if (!ok) continue;
      p.items.push({ id: 'ej-kubilas', cat: 'cold-plunge', x, y, level: 0, rot: 0 });
      N.App.commit();
      return [x, y];
    }
    return null;
  });
  chk(!!K, 'kubilas pridėtas kieme', K);
  if (K) {
    await pg.waitForTimeout(1500);
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 30000 });
    const r = await pg.evaluate((K) => {
      const v = N.App.v3, w = v.walk;
      if (v.mode !== 'walk') N.App.setCamType('third');
      v.walkStart(K[0], K[1] + 120, 0); w.yaw = w.body = -Math.PI / 2; w.vx = w.vy = 0; v._ejAct = null; v._ejWater = null;
      const s0 = window.__sim([], 0.4);
      N.EjimasGarsai.played.length = 0;
      const s1 = window.__sim([], 1.0, true);
      return { hint: s0.hint, sit: s1, snd: N.EjimasGarsai.played.map((q) => q[0]) };
    }, K);
    chk(/^E – įlipti į kubilą/.test(r.hint), 'kubilas: užuomina „E – įlipti į kubilą“', r.hint);
    chk(r.sit.act && r.sit.act.kind === 'sit' && r.sit.act.phase === 'hold' && Math.hypot(r.sit.x - K[0], r.sit.y - K[1]) < 40, 'kubilas: E – sėdima viduje', { act: r.sit.act, d: Math.round(Math.hypot(r.sit.x - K[0], r.sit.y - K[1])) });
    chk(r.snd.includes('splash') && !r.snd.some((q) => /^step:/.test(q)), 'kubilas: pliūkštelėjimas, be žingsnių garsų', r.snd);
    await shot('po-7-kubilas', [1.4, 1.6, 1.6]);
    const s2 = await pg.evaluate(() => window.__sim(['KeyS'], 1.2));
    chk(!s2.act, 'kubilas: judant – išlipama', s2.act);
  }
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-VANDUO: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
