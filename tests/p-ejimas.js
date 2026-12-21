// Judėjimas ir kamera (P, kritiko J1–J7 + savininko a, d, e). Tikrina naršyklėje (Playwright, programinis WebGL):
//  J1 – nuo 2 aukšto laiptų angos matomos apatinio aukšto pakopos (kiekvienam laiptų tipui: tiesūs, L, U, sraigtiniai);
//  J2 / d – trečiu asmeniu einant per kambarius ir duris veikėjas visada ekrane ir jo neuždengia siena (spindulys kamera → galva);
//           WC ir vonioje sukant kamerą 360° – veikėjas matomas;
//  J3 – „Ištrauk mane“ ir automatinis ištraukimas įstrigus sienoje;  J4 – mini plano antraštėje – aukštas;
//  J5 – užlipus laiptais priekyje laisva vieta (žvilgsnis ne į sieną);  J6 – paspaudimas mini plane = eiti, ne žymėti;
//  J7 – įėjus į ėjimo režimą žymėjimas nuimamas;  e – inercija (pagreitis, stabdymas), kūnas sukasi į judėjimo kryptį, trumpas paspaudimas – žingsnis;
//  a – kilimai nemirga: grindų apdaila su polygonOffset, artimas planas ≥ 0,1 m.
// Paleidimas: node tests/p-ejimas.js  (paskutinė eilutė „EJIMAS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports', 'ejimas');
fs.mkdirSync(REP, { recursive: true });
const TYPES = { 'text/javascript': ['.js'], 'text/html': ['.html'], 'text/css': ['.css'], 'application/json': ['.json'], 'image/svg+xml': ['.svg'], 'image/png': ['.png'], 'image/jpeg': ['.jpg'] };
const ctype = (p) => Object.keys(TYPES).find((k) => TYPES[k].includes(path.extname(p))) || 'application/octet-stream';
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': ctype(p) }); s.end(d); }); }).listen(0, run);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: true })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  const wait = (ms) => pg.waitForTimeout(ms);
  const tpl = async (id) => { await pg.evaluate((id) => N.App.newFromTemplate(id), id); await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && N.App.v3.wd.get(0), null, { timeout: 30000 }); await wait(500); };
  const shot = async (n) => { await pg.waitForFunction(() => !N.App.v3._compiling && !N.App.v3._tw, null, { timeout: 20000 }).catch(() => {}); await wait(150); await pg.screenshot({ path: path.join(REP, n + '.png') }); };
  // pagalbinės funkcijos puslapyje
  await pg.addScriptTag({ content: `
    window.__vis = function () {
      const v = N.App.v3, c = v.cam.position, w = v.walk, rc = new THREE.Raycaster(); v.cam.updateMatrixWorld(true);
      const res = [];
      const k = v.userHeight / 180, b = w.body != null ? w.body : w.yaw, sx = -Math.sin(b) * 0.18, sz = Math.cos(b) * 0.18;
      for (const q of [[0, 1.6], [0, 1.2], [sx, 1.3], [-sx, 1.3], [0, 0.6]]) {
        const P = new THREE.Vector3(w.x / 100 + q[0], w.fy + q[1] * k, w.y / 100 + (q[0] ? (q[0] === sx ? sz : -sz) : 0)), d = P.clone().sub(c), L = d.length();
        rc.set(c, d.normalize()); rc.far = Math.max(0.01, L - 0.3);
        const hit = rc.intersectObjects(v.root.children, true).find((h) => { let o = h.object; while (o && o !== v.root) { if (!o.visible) return false; o = o.parent; } const m = h.object.material; return !(m && m.transparent && m.opacity < 0.6) && !(h.object.isLine || h.object.isLineSegments || h.object.isPoints); });
        const n = P.clone().project(v.cam);
        res.push({ on: Math.abs(n.x) < 1.08 && Math.abs(n.y) < 1.08 && n.z < 1, blk: hit ? (hit.object.userData.part || hit.object.name || hit.object.parent && hit.object.parent.userData.part || '?') : '' });
      }
      return { ok: res.some((r) => r.on && !r.blk) || !!v.third.fp, fp: !!v.third.fp, res, x: Math.round(w.x), y: Math.round(w.y), lvl: w.level, cur: +v.third.cur.toFixed(2) };
    };
    window.__stairOf = function (h) { let o = h && h.object; while (o) { const pk = o.userData && o.userData.pick; if (pk && pk.kind === 'item') { const it = N.App.p.items.find((i) => i.id === pk.id); return it ? it.cat : '?'; } o = o.parent; } return ''; };
  ` });
  const walkTo = (x, y) => pg.evaluate(([x, y]) => N.App.v3.walkTo(x, y), [x, y]);
  const waitWalk = (ms = 25000) => pg.evaluate(async (ms) => { const v = N.App.v3, t0 = performance.now(); let last = [v.walk.x, v.walk.y], still = 0; while (performance.now() - t0 < ms) { await new Promise((r) => setTimeout(r, 100)); const q = [v.walk.x, v.walk.y]; still = Math.hypot(q[0] - last[0], q[1] - last[1]) < 0.5 ? still + 100 : 0; last = q; if (!v.walk.path && still >= 500) return true; } return false; }, ms);

  // ---------- J2 / d: trečiu asmeniu per visus 1 aukšto kambarius ----------
  await tpl('dviaukstis-terasa');
  await pg.evaluate(() => { N.App.setCamType('third'); N.App.v3.walkStart(820, 458, 0); N.App.v3.walk.yaw = Math.PI; });
  await wait(800);
  const rooms = await pg.evaluate(() => N.App.p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r) && r.pts.length >= 3).map((r) => { let c = N.G.centroid(r.pts); if (!N.G.inPoly(c, r.pts)) { const b = N.G.bbox(r.pts); c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; } return { name: r.name, c }; }));
  const bad = [];
  let samples = 0;
  for (const r of rooms) {
    await walkTo(r.c[0], r.c[1]);
    const t0 = Date.now();
    while (Date.now() - t0 < 20000) {
      await wait(350);
      const s = await pg.evaluate(() => Object.assign(window.__vis(), { busy: !!N.App.v3.walk.path }));
      samples++;
      if (!s.ok) bad.push(r.name + ' ' + JSON.stringify(s));
      if (!s.busy) break;
    }
  }
  chk(samples > 15 && !bad.length, 'J2: trečiu asmeniu einant per ' + rooms.length + ' kambarius (' + samples + ' kadrų) veikėjas visada ekrane, neuždengtas sienos', bad.slice(0, 3).join(' | '));
  // d: WC ir vonioje sukant kamerą
  const rot = [];
  for (const nm of ['WC', 'Vonia']) {
    const r = rooms.find((q) => q.name === nm);
    if (!r) { rot.push(nm + ' nerastas'); continue; }
    await pg.evaluate((c) => N.App.v3.walkStart(c[0], c[1], 0), r.c); await wait(500);
    for (let k = 0; k < 12; k++) {
      await pg.evaluate((k) => { const w = N.App.v3.walk; w.yaw = (k * Math.PI) / 6; w.lookT = performance.now(); w.pitch = k % 3 === 0 ? -0.6 : 0; N.App.v3.dirty = true; }, k);
      await wait(450);
      const s = await pg.evaluate(() => window.__vis());
      if (!s.ok) rot.push(nm + ' ' + k * 30 + '° ' + JSON.stringify(s.res));
    }
    if (nm === 'WC') await shot('wc-treciu');
  }
  chk(!rot.length, 'd: WC ir vonioje sukant kamerą 360° (kas 30°) veikėjas matomas, kamera ne už sienos', rot.slice(0, 3).join(' | '));

  // ---------- e: inercija, kūno posūkis, trumpas paspaudimas (modelio žingsniais po 50 ms – nepriklauso nuo kadrų dažnio) ----------
  await pg.evaluate(() => N.App.setCamType('third')); await wait(400);
  const sp = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, out = {};
    // laisva vieta: ≥ 2,2 m į visas puses (be sienų ir baldų)
    const free = (x, y) => [[1, 0, 140], [-1, 0, 60], [0, 1, 140]].every((d) => v._clearPath([x, y], [x + d[0] * d[2], y + d[1] * d[2]], 0, 30));
    let P = null;
    for (const r of N.App.p.rooms.filter((q) => q.level === 0 && !N.isOutdoor(q))) { const b = N.G.bbox(r.pts); for (let x = b.x0 + 60; x < b.x1 && !P; x += 20) for (let y = b.y0 + 60; y < b.y1 && !P; y += 20) if (N.G.inPoly([x, y], r.pts) && free(x, y)) P = [x, y]; if (P) break; }
    if (!P) return { noSpace: true };
    const place = () => { w.x = P[0]; w.y = P[1]; w.vx = w.vy = 0; w.spd = 0; w.path = null; w.keys.clear(); w.tap = {}; w.yaw = 0; w.body = 0; w.lookT = performance.now(); };
    const steps = (n) => { const a = []; for (let i = 0; i < n; i++) { v._walkStep(0.05); a.push(Math.round(w.spd)); } return a; };
    place(); w.keys.add('KeyW');
    const acc = steps(12); out.acc = acc;
    w.keys.delete('KeyW'); const x0 = w.x; const dec = steps(10); out.dec = dec; out.coast = Math.round(w.x - x0);
    place(); w.keys.add('KeyD'); steps(16); w.keys.delete('KeyD'); out.body = +w.body.toFixed(2); out.yaw = +w.yaw.toFixed(2); out.dy = Math.round(w.y - P[1]); out.dx = Math.round(w.x - P[0]);
    place(); v._h.kd({ code: 'KeyS', target: {}, preventDefault() {} }); v._h.ku({ code: 'KeyS' }); steps(20); out.tap = Math.round(Math.hypot(w.x - P[0], w.y - P[1]));
    return out;
  });
  chk(sp.acc && sp.acc[0] < 70 && sp.acc[3] > sp.acc[0] && sp.acc[11] >= 140 && sp.acc[11] <= 160 && sp.dec[0] < sp.acc[11] && sp.dec[1] > 20 && sp.dec[9] === 0 && sp.coast > 5, 'e: inercija – greitis per ~0,2 s auga iki 150 cm/s, atleidus per ~0,2 s sustoja (paslysta ' + sp.coast + ' cm)', JSON.stringify(sp));
  chk(Math.abs(sp.body - Math.PI / 2) < 0.35 && sp.dy > 40 && sp.dy > 3 * Math.abs(sp.dx) && Math.abs(sp.yaw) < 0.6, 'e: trečiu asmeniu einant į šoną kūnas pasisuka į judėjimo kryptį, kamera lieka', JSON.stringify(sp));
  chk(sp.tap >= 12, 'e / U6: trumpas klavišo paspaudimas – vis tiek žingsnis (≥ 12 cm)', JSON.stringify(sp));

  // ---------- J7 / J6 / J4 ----------
  await pg.evaluate(() => N.App.setCamType('top')); await wait(500);
  await pg.evaluate(() => { const r = N.App.p.rooms.find((q) => q.name === 'Holas'); N.App.select({ kind: 'room', id: r.id }); });
  await pg.click('#v3cam [data-cam="first"]'); await wait(900);
  const j7 = await pg.evaluate(() => ({ sel: N.App.sel, walking: N.App.walking }));
  chk(j7.walking && !j7.sel, 'J7: įėjus į ėjimo režimą žymėjimas nuimamas', JSON.stringify(j7));
  // J6: paspaudimas mini plane
  const tgt = await pg.evaluate(() => { const r = N.App.p.rooms.find((q) => q.name === 'Svečių kambarys'); return N.G.centroid(r.pts); });
  const scr = await pg.evaluate((q) => { const P = N.App.plan, s = P.svg.getBoundingClientRect(); const pt = P.svg.createSVGPoint(); const g = P.svg.querySelector(':scope > g'); pt.x = q[0]; pt.y = q[1]; const m = g.getScreenCTM(); const r = pt.matrixTransform(m); return [r.x, r.y, s.left, s.top, s.width]; }, tgt);
  await pg.mouse.click(scr[0], scr[1]); await wait(300);
  const j6a = await pg.evaluate(() => ({ sel: N.App.sel, path: N.App.v3.walk.path, dims: document.querySelectorAll('#cv .dim, #cv .dimtxt').length }));
  await waitWalk();
  // tikslas – laisva vieta prie paspausto taško (kambario centre gali stovėti lova – ten neįeinama)
  const j6 = await pg.evaluate((q) => { const v = N.App.v3, w = v.walk, f = v._collide(q[0], q[1], w.level); return { d: Math.hypot(w.x - f[0], w.y - f[1]) }; }, tgt);
  chk(!j6a.sel && (j6a.path || j6.d < 80) && j6.d < 80, 'J6: paspaudimas mini plane – figūrėlė nueina į tą vietą, kambarys nepažymimas', JSON.stringify({ j6a: { sel: j6a.sel, path: !!j6a.path }, j6 }));
  const t1 = await pg.evaluate(() => document.getElementById('inTitle').textContent);
  chk(/1 aukštas/.test(t1), 'J4: mini plano antraštė – „2D planas · 1 aukštas“', t1);

  // ---------- J5 + J4: užlipus laiptais ----------
  const st = await pg.evaluate(() => { const it = N.App.p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs); return N.stairWorldPath(it); });
  const a0 = st[0], a1 = st[st.length - 1];
  await pg.evaluate(([a, b]) => { const v = N.App.v3; v.walkStart(a[0] + (a[0] - b[0]) * 0.25, a[1] + (a[1] - b[1]) * 0.25, 0); v.walk.yaw = Math.atan2(b[1] - a[1], b[0] - a[0]); }, [a0, a1]);
  await wait(400);
  const up = await pg.evaluate(async () => {
    const v = N.App.v3, w = v.walk, ev = (t, code) => window.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true }));
    ev('keydown', 'KeyW');
    // laukiama, kol užlips (lėtame programiniame WebGL – ilgai), bet ne ilgiau nei 4 s be pažangos
    let t0 = performance.now(), lx = w.x;
    while (performance.now() - t0 < 4000 && w.level === 0) { await new Promise((r) => setTimeout(r, 200)); if (Math.abs(w.x - lx) > 2 || Math.abs(w.fy) > 0 && Math.abs(w.x - lx) > 0.5) { lx = w.x; t0 = performance.now(); } }
    ev('keyup', 'KeyW'); w.keys.clear(); w.vx = w.vy = 0; // užlipus – sustojama, žiūrima, kur nukreiptas žvilgsnis
    await new Promise((r) => setTimeout(r, 1500));
    const free = v._clearPath([w.x, w.y], [w.x + Math.cos(w.yaw) * 120, w.y + Math.sin(w.yaw) * 120], w.level, 20);
    return { level: w.level, free, yaw: w.yaw, x: Math.round(w.x), y: Math.round(w.y), fy: w.fy, mode: v.mode, keys: [...w.keys] };
  });
  await shot('j5-virsus');
  chk(up.level === 1 && up.free, 'J5: užlipus laiptais – priekyje ≥ 1,2 m laisvos vietos (žvilgsnis ne į sieną)', JSON.stringify(up));
  await wait(400);
  const t2 = await pg.evaluate(() => document.getElementById('inTitle').textContent);
  chk(/2 aukštas/.test(t2), 'J4: 2 aukšte mini plano antraštė – „2 aukštas“, planas – 2 aukšto', t2 + ' / plan li=' + (await pg.evaluate(() => N.App.plan.li)));

  // ---------- J3: įstrigimas ----------
  const wall = await pg.evaluate(() => { const s = N.App.v3.wd.get(1).segs.find((q) => N.G.dist(q.a, q.b) > 200); return [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]; });
  await pg.evaluate((q) => { const w = N.App.v3.walk; w.x = q[0]; w.y = q[1]; w.path = null; N.App.v3.dirty = true; }, wall);
  const bad0 = await pg.evaluate(() => N.App.v3.walkBad());
  await wait(1500);
  const j3a = await pg.evaluate(() => ({ bad: N.App.v3.walkBad(), x: N.App.v3.walk.x, y: N.App.v3.walk.y }));
  chk(bad0 === 'wall' && !j3a.bad, 'J3: atsidūrus sienoje – automatiškai ištraukiama į laisvą vietą (≤ 1,5 s)', JSON.stringify({ bad0, j3a }));
  const vis3 = await pg.evaluate(() => !document.getElementById('v3free').hidden);
  await pg.evaluate((q) => { const w = N.App.v3.walk; w.x = q[0] + 3; w.y = q[1] + 3; }, wall);
  await pg.click('#v3free'); await wait(300);
  const j3b = await pg.evaluate(() => N.App.v3.walkBad());
  chk(vis3 && !j3b, 'J3: mygtukas „Ištrauk mane“ matomas vaikštant ir vienu paspaudimu perkelia į laisvą vietą', JSON.stringify({ vis3, j3b }));

  // ---------- J1: laiptai matomi iš viršaus (kiekvienas tipas) ----------
  for (const cat of ['stairs-straight', 'stairs-l', 'stairs-u', 'stairs-spiral']) {
    await tpl('dviaukstis-terasa');
    const r = await pg.evaluate(async (cat) => {
      const A = N.App, it = A.p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs);
      if (it.cat !== cat) { it.cat = cat; const d = N.ITEMS[cat]; it.w = d.w; it.d = d.d; A.commit ? A.commit('laiptai') : A.refresh(); }
      await new Promise((r) => setTimeout(r, 1500));
      const v = A.v3, path = N.stairWorldPath(A.p.items.find((i) => i.id === it.id));
      const top = path[path.length - 1], it1 = A.p.items.find((i) => i.id === it.id), dd = N.itemDims(it1);
      let dx = top[0] - it1.x, dy = top[1] - it1.y, L = Math.hypot(dx, dy);
      if (L < 1) { const pre = path[path.length - 2]; dx = top[0] - pre[0]; dy = top[1] - pre[1]; L = Math.hypot(dx, dy) || 1; }
      const off = Math.max(dd.w, dd.d) / 2 + 45;
      A.setCamType('first');
      v.walkStart(it1.x + (dx / L) * off, it1.y + (dy / L) * off, 1);
      const it2 = A.p.items.find((i) => i.id === it.id), aim = () => { const w = v.walk, e = (N.levelZ(A.p, 1) - N.levelZ(A.p, 0)) / 200; w.turn = null; w.yaw = Math.atan2(it2.y - w.y, it2.x - w.x); w.pitch = -Math.atan2(v.userHeight / 100 + e, Math.max(60, Math.hypot(it2.x - w.x, it2.y - w.y)) / 100); };
      aim(); v.dirty = true;
      await new Promise((r) => setTimeout(r, 700));
      aim(); v._applyWalkCam(); v.dirty = true;
      await new Promise((r) => setTimeout(r, 300));
      // pakopų taškai palei laiptų liniją – spindulys nuo kameros pirmiausia turi pataikyti į laiptus (ne į 1 aukšto grindis ar perdangą)
      const z0 = N.levelZ(A.p, 0) / 100, z1 = N.levelZ(A.p, 1) / 100, rc = new THREE.Raycaster(), c = v.cam.position;
      let tot = 0; const segL = []; for (let i = 0; i < path.length - 1; i++) { const l = N.G.dist(path[i], path[i + 1]); segL.push(l); tot += l; }
      const at = (t) => { let s = t * tot; for (let i = 0; i < segL.length; i++) { if (s <= segL[i] || i === segL.length - 1) { const k = segL[i] ? s / segL[i] : 0; return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k]; } s -= segL[i]; } };
      let inView = 0, seen = 0; const miss = [];
      for (let k = 1; k <= 9; k++) {
        const t = k / 10, q = at(t), P = new THREE.Vector3(q[0] / 100, z0 + t * (z1 - z0) + 0.02, q[1] / 100);
        const n = P.clone().project(v.cam);
        if (!(Math.abs(n.x) < 1 && Math.abs(n.y) < 1 && n.z < 1)) continue;
        // po viršutinio aukšto perdanga (ne angoje) – iš viršaus ir neturi matytis
        rc.set(new THREE.Vector3(P.x, z1 + 0.6, P.z), new THREE.Vector3(0, -1, 0)); rc.far = 0.9;
        if (rc.intersectObjects(v.root.children, true).some((h) => { let o = h.object; while (o && o !== v.root) { if (!o.visible) return false; o = o.parent; } return ['floor', 'slab', 'finish'].includes(h.object.userData.part) && !window.__stairOf(h); })) continue;
        inView++;
        const d = P.clone().sub(c); rc.set(c, d.clone().normalize()); rc.far = d.length() + 0.2;
        const h = rc.intersectObjects(v.root.children, true).find((h) => { let o = h.object; while (o && o !== v.root) { if (!o.visible) return false; o = o.parent; } const m = h.object.material; return !(m && m.transparent && m.opacity < 0.6) && !(h.object.isLine || h.object.isLineSegments); });
        const s = window.__stairOf(h);
        if (s && N.ITEMS[s] && N.ITEMS[s].stairs) seen++; else miss.push(t + ':' + (h ? (h.object.userData.part || h.object.name || '?') + '@' + h.distance.toFixed(2) : 'nieko'));
      }
      return { cat: A.p.items.find((i) => i.id === it.id).cat, inView, seen, miss };
    }, cat);
    await shot('j1-' + cat);
    chk(r.cat === cat && r.inView >= 3 && r.seen >= Math.max(3, Math.ceil(r.inView * 0.75)), 'J1: ' + cat + ' – iš 2 aukšto žiūrint į laiptų angą matomos pakopos iki apačios (' + r.seen + '/' + r.inView + ')', JSON.stringify(r));
  }

  // ---------- V2: kiekvieno kambario centras × 8 kryptys (3 šablonai) – veikėjas matomas ----------
  {
    const miss = []; let n = 0;
    for (const id of ['seimos-100', 'dviaukstis-terasa', 'klasika-mansarda']) {
      await tpl(id);
      await pg.evaluate(() => N.App.setCamType('third')); await wait(300);
      const pts = await pg.evaluate(() => N.App.p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3 && N.getLevel(N.App.p, r.level)).map((r) => { let c = N.G.centroid(r.pts); if (!N.G.inPoly(c, r.pts)) { const b = N.G.bbox(r.pts); c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; } return { c, li: r.level, name: r.name }; }));
      for (const r of pts) {
        await pg.evaluate((r) => { const v = N.App.v3; v.walkStart(r.c[0], r.c[1], r.li); }, r);
        for (let k = 0; k < 8; k++) {
          // kamera nusistovi modelio žingsniais (be laukimo kadrų): 20 × 0,1 s
          const s = await pg.evaluate((k) => { const v = N.App.v3, w = v.walk; w.yaw = (k * Math.PI) / 4; w.lookT = performance.now(); v._dt = 0.1; for (let i = 0; i < 20; i++) v._applyWalkCam(); v.root.updateMatrixWorld(true); v.cam.updateMatrixWorld(true); if (v._fade) v._fade.t = 0; v._occFade(performance.now()); return window.__vis(); }, k); n++;
          if (!s.ok) miss.push(id + '/' + r.name + ' ' + k * 45 + '°');
        }
      }
    }
    chk(n > 100 && miss.length <= Math.floor(n * 0.01), 'V2: 3 šablonai, kambarių centrai × 8 kryptys – veikėjas nematomas ' + miss.length + ' iš ' + n + ' (≤ 1 %)', miss.slice(0, 4).join(' | '));
  }
  // ---------- V1: sienos su durimis nebekiauros (kiekvienos sienos su durimis bandymai šalia durų) ----------
  for (const id of ['dviaukstis-terasa', 'seimos-100']) {
    await tpl(id);
    const v1 = await pg.evaluate(() => {
      const v = N.App.v3, p = N.App.p, out = { tries: 0, through: 0, ex: [] };
      N.App.setCamType('first');
      for (const L of p.levels) {
        const li = L.idx, g = N.levelGeom(p, li);
        for (const at of g.openings.filter((q) => q.o.kind === 'door')) {
          const w = at.wall, len = N.G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / len, (w.b[1] - w.a[1]) / len], n = [-u[1], u[0]];
          for (const off of [at.o.w / 2 + 40, at.o.w / 2 + 90, -(at.o.w / 2 + 40), -(at.o.w / 2 + 90)]) {
            const s = at.along + off; if (s < 30 || s > len - 30) continue;
            // taškas kitų tos pačios sienos durų angoje (durys arti viena kitos) – ten praeiti galima, tai ne siena
            if (g.openings.some((q) => q !== at && q.wall === w && q.o.kind === 'door' && Math.abs(q.along - s) < q.o.w / 2 + 30)) continue;
            const c = [w.a[0] + u[0] * s, w.a[1] + u[1] * s];
            const A = [c[0] + n[0] * 45, c[1] + n[1] * 45], B = [c[0] - n[0] * 45, c[1] - n[1] * 45];
            const wk = v.walk; wk.level = li; wk.x = A[0]; wk.y = A[1]; wk.path = null; wk.fy = N.levelZ(p, li) / 100;
            for (let k = 0; k < 30; k++) v._walkTry(wk.x + (B[0] - A[0]) / 15, wk.y + (B[1] - A[1]) / 15);
            const side = (q) => Math.sign((q[0] - c[0]) * n[0] + (q[1] - c[1]) * n[1]);
            out.tries++;
            if (side([wk.x, wk.y]) !== side(A)) { out.through++; if (out.ex.length < 3) out.ex.push(li + ':' + Math.round(c[0]) + ',' + Math.round(c[1])); }
          }
        }
      }
      return out;
    });
    chk(v1.tries >= 8 && v1.through === 0, 'V1: ' + id + ' – pro sieną šalia durų nepraeinama (' + v1.through + ' iš ' + v1.tries + ' bandymų)', JSON.stringify(v1));
  }
  // ---------- V4: baldai – kliūtys; V3: maršrutas neužlipa laiptais; V9: lėti kadrai; V10: pradžia prie lauko durų ----------
  await tpl('dviaukstis-terasa');
  const v4 = await pg.evaluate(() => {
    const v = N.App.v3, p = N.App.p; N.App.setCamType('first');
    const wd = v.wd.get(0), b = wd.boxes.slice().sort((x, y) => y.hw * y.hd - x.hw * x.hd)[0];
    const w = v.walk; w.level = 0; w.path = null;
    w.x = b.c[0] - b.u[0] * (b.hw + 80); w.y = b.c[1] - b.u[1] * (b.hw + 80);
    for (let k = 0; k < 40; k++) v._walkTry(w.x + b.u[0] * 10, w.y + b.u[1] * 10);
    const dx = w.x - b.c[0], dy = w.y - b.c[1], lx = dx * b.u[0] + dy * b.u[1], ly = -dx * b.u[1] + dy * b.u[0];
    const inside = Math.abs(lx) < b.hw && Math.abs(ly) < b.hd;
    const it = p.items.find((i) => i.id === b.id);
    return { n: wd.boxes.length, cat: it && it.cat, inside, lx: Math.round(lx), hw: b.hw };
  });
  chk(v4.n > 3 && !v4.inside, 'V4: per baldą („' + v4.cat + '“) kiaurai nepraeinama, baldų kliūčių aukšte: ' + v4.n, JSON.stringify(v4));
  const v3 = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, st = N.App.p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs), sp = N.stairWorldPath(st);
    // nuo laiptų apačios į tašką už laiptų viršaus tame pačiame (1) aukšte
    const a = sp[0], b = sp[sp.length - 1], d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]);
    v.walkStart(a[0] - (d[0] / L) * 70, a[1] - (d[1] / L) * 70, 0);
    const path = v.walkTo(b[0] + (d[0] / L) * 60, b[1] + (d[1] / L) * 60) || [];
    return { pts: path.length, onStair: path.some((q) => v._onStairs(q[0], q[1], 0)) };
  });
  const v3b = await pg.evaluate(async () => { const v = N.App.v3, w = v.walk, t0 = performance.now(); let lv = w.level; while (performance.now() - t0 < 20000 && w.path) { await new Promise((r) => setTimeout(r, 200)); if (w.level !== 0) lv = w.level; } return { level: lv, end: w.level }; });
  chk(v3.pts >= 1 && !v3.onStair && v3b.level === 0, 'V3: „spustelėk ir eik“ tame pačiame aukšte laiptų neužlipa (maršrutas aplenkia laiptus)', JSON.stringify({ v3, v3b }));
  const v9 = await pg.evaluate(async () => {
    const v = N.App.v3, w = v.walk;
    let c = null; // vieta, iš kurios 3,4 m į šiaurę (−y) laisva
    for (const r of N.App.p.rooms.filter((q) => q.level === 0 && !N.isOutdoor(q))) { const b = N.G.bbox(r.pts); for (let x = b.x0 + 40; x < b.x1 && !c; x += 20) for (let y = b.y1 - 40; y > b.y0 && !c; y -= 20) if (v._clearPath([x, y], [x, y - 340], 0, 30) && N.G.inPoly([x, y], r.pts)) c = [x, y]; if (c) break; }
    if (!c) return { d: -1, noSpace: true };
    v.walkStart(c[0], c[1], 0); w.yaw = -Math.PI / 2; v._slowMs = 150; // ~4–5 kadrai/s
    const ev = (t, code) => window.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true }));
    const y0 = w.y; ev('keydown', 'KeyW'); await new Promise((q) => setTimeout(q, 2000)); ev('keyup', 'KeyW');
    await new Promise((q) => setTimeout(q, 600)); v._slowMs = 0;
    return { d: Math.round(y0 - w.y) };
  });
  chk(v9.d >= 180, 'V9: lėtuose kadruose (~4 k/s) per 2 s laikant W nueinama ≥ 1,8 m (judėjimas nepriklauso nuo kadrų)', JSON.stringify(v9));
  const v10 = await pg.evaluate(() => {
    const v = N.App.v3, p = N.App.p; N.App.setCamType('top'); v.walk.placed = false; N.App.setCamType('first');
    const g = N.levelGeom(p, 0), w = v.walk;
    const cs = g.openings.filter((at) => at.o.kind === 'door' && at.wall.ext).map((d) => { const wl = d.wall, L = N.G.dist(wl.a, wl.b); return [wl.a[0] + (wl.b[0] - wl.a[0]) * d.along / L, wl.a[1] + (wl.b[1] - wl.a[1]) * d.along / L]; });
    const c = cs.sort((a, b) => N.G.dist([w.x, w.y], a) - N.G.dist([w.x, w.y], b))[0];
    const free = v._clearPath([w.x, w.y], [w.x + Math.cos(w.yaw) * 150, w.y + Math.sin(w.yaw) * 150], 0, 26);
    return { dist: Math.round(N.G.dist([w.x, w.y], c)), free, stairs: v._onStairs(w.x, w.y, 0) };
  });
  chk(v10.dist < 150 && v10.free && !v10.stairs, 'V10: ėjimas prasideda prie lauko durų (~0,9 m), žiūrint į kambarį (priekyje laisva)', JSON.stringify(v10));

  // ---------- a: z-fighting ----------
  const zf = await pg.evaluate(() => {
    const v = N.App.v3; let fl = null;
    v.root.traverse((o) => { if (!fl && o.isMesh && o.userData.part === 'floor') fl = o; });
    return { near: v.cam.near, po: fl && fl.material.polygonOffset, pu: fl && fl.material.polygonOffsetUnits };
  });
  chk(zf.near >= 0.1 && zf.po && zf.pu > 0, 'a: ėjimo režime artimas planas ≥ 0,1 m, grindų apdaila su polygonOffset (kilimai nemirga)', JSON.stringify(zf));

  chk(!errs.length, 'be klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log(`EJIMAS: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
}
