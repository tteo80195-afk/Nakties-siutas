// E1.4 (P, KELIONE 6 ir 1): pasirinkimas – vienu paspaudimu niekas nejuda (nei 2D, nei 3D; sukant kamerą medis nepasislenka);
// dukart paspaudus – daikto skydelis ir galimybė judinti; skydelyje padėtis ir matmenys skaičiais (2D ir 3D atsinaujina iškart,
// vienas pakeitimas = vienas atšaukimas). Ekrano nuotraukos – docs/reports/e1/.
// Paleidimas: node tests/p-ui-pasirinkimas.js  (paskutinė eilutė „PASIRINKIMAS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports', 'e1');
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
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { N.App.setTool('select'); N.App.plan.fit(); });
  await pg.waitForTimeout(400);
  const shot = (n) => pg.screenshot({ path: path.join(REP, n + '.png') });
  const wait = (ms) => pg.waitForTimeout(ms);
  const itemPos = (id) => pg.evaluate((id) => { const it = N.App.p.items.find((q) => q.id === id); return it ? { x: it.x, y: it.y, rot: it.rot || 0, w: it.w, level: it.level } : null; }, id);
  const st = () => pg.evaluate(() => ({ sel: N.App.sel ? N.App.sel.kind + ':' + (N.App.sel.id || N.App.sel.key) : null, mm: N.MoveMode.key, u: N.App.hist.u.length, view: [Math.round(N.App.plan.view.x), Math.round(N.App.plan.view.y)], hd: document.querySelectorAll('#svg [data-k="h"]').length, ui: !!document.querySelector('#pb .ui-item'), uiOn: !!document.querySelector('#pb .ui-item.on') }));
  /** 2D: ekrano taškas daikto centre, kurį tikrai dengia pats daiktas (ne užrašas ar kitas daiktas). */
  const findItem2D = (filter) => pg.evaluate((filter) => {
    const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect();
    const S = (x, y) => [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s];
    const its = A.p.items.filter((it) => it.level === A.level && (filter === 'tree' ? N.ITEMS[it.cat] && N.ITEMS[it.cat].model === 'tree' : N.ITEMS[it.cat] && !N.ITEMS[it.cat].wall && !N.ITEMS[it.cat].outdoor && N.itemDims(it).w >= 60));
    its.sort((a, b) => { const da = N.itemDims(a), db = N.itemDims(b); return db.w * db.d - da.w * da.d; });
    for (const it of its) {
      const [x, y] = S(it.x, it.y);
      const el = document.elementFromPoint(x, y), k = el && el.closest && el.closest('[data-k]');
      if (k && k.dataset.k === 'i' && k.dataset.id === it.id) return { id: it.id, x, y, cat: it.cat };
    }
    return null;
  }, filter);
  const scr2 = (id) => pg.evaluate((id) => { const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect(), o = A.p.items.find((q) => q.id === id); return { id, x: r.left + pl.view.x + o.x * pl.view.s, y: r.top + pl.view.y + o.y * pl.view.s }; }, id);
  const drag = async (x, y, dx, dy) => { await wait(700); await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 }); await pg.mouse.move(x + dx, y + dy, { steps: 4 }); await pg.mouse.up(); await wait(350); };

  // ---------- 1. 2D baldas ----------
  const f = await findItem2D('furn');
  chk(!!f, '2D: rastas baldas plane, kurį galima paspausti', f && f.cat);
  if (f) {
    const p0 = await itemPos(f.id);
    await pg.mouse.click(f.x, f.y); await wait(350);
    let s = await st(), p1 = await itemPos(f.id);
    chk(s.sel === 'item:' + f.id && s.mm == null && s.hd === 0 && JSON.stringify(p0) === JSON.stringify(p1), '2D: vienas paspaudimas pažymi baldą, bet jo nejudina (be rankenėlių)', JSON.stringify({ s, p0, p1 }));
    chk(s.ui && !s.uiOn, '2D: skydelyje – blokas „Padėtis ir matmenys“ (judinimo režimas neįjungtas)');
    const u0 = s.u, v0 = s.view;
    await drag(f.x, f.y, 90, 40);
    s = await st(); const p2 = await itemPos(f.id);
    chk(JSON.stringify(p0) === JSON.stringify(p2) && s.u === u0 && (s.view[0] !== v0[0] || s.view[1] !== v0[1]), '2D: paspaudus ir tempiant baldą jis nejuda – stumdomas planas, atšaukimų nepadaugėja', JSON.stringify({ p0, p2, v0, v1: s.view, u0, u1: s.u }));
    await pg.evaluate(() => N.App.plan.fit()); await wait(300);
    const g = await findItem2D('furn'); const it = g && g.id === f.id ? g : await pg.evaluate((id) => { const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect(), o = A.p.items.find((q) => q.id === id); return { id, x: r.left + pl.view.x + o.x * pl.view.s, y: r.top + pl.view.y + o.y * pl.view.s }; }, f.id);
    await pg.mouse.dblclick(it.x, it.y); await wait(400);
    s = await st();
    const panel = await pg.evaluate(() => ({ h: (document.querySelector('#pb h3') || {}).textContent || '', labels: [...document.querySelectorAll('#pb .ui-item label')].map((l) => l.textContent.trim()), inputs: [...document.querySelectorAll('#pb input[type=number]')].map((i) => i.id) }));
    chk(s.mm === 'item:' + f.id && s.hd > 0 && s.uiOn, '2D: dukart paspaudus – judinimo režimas, rankenėlės ir skydelis', JSON.stringify(s));
    chk(['ui-x', 'ui-y', 'ui-rot', 'f-iw', 'f-id', 'f-ih'].every((k) => panel.inputs.includes(k)) && panel.labels.some((l) => /Padėtis X, cm/.test(l)) && panel.labels.some((l) => /Pasukimas, °/.test(l)) && panel.h.length > 0, '2D: skydelyje pavadinimas ir skaičių laukai su vienetais: plotis, gylis, aukštis, X, Y, pasukimas', JSON.stringify(panel));
    await shot('pasirinkimas-2d-dukart');
    // Esc – režimas baigiasi (pažymėjimas lieka), tempimas vėl nebejudina
    await pg.keyboard.press('Escape'); await wait(300);
    s = await st();
    chk(s.mm == null && s.sel === 'item:' + f.id && s.hd === 0, '2D: Esc baigia judinimo režimą (pažymėjimas lieka)', JSON.stringify(s));
    const pe = await itemPos(f.id);
    await drag(it.x, it.y, 50, 30);
    const p6 = await itemPos(f.id);
    chk(p6.x === pe.x && p6.y === pe.y, '2D: po Esc tempiant baldas vėl nejuda', JSON.stringify(p6));
    const it2 = await scr2(f.id);
    await wait(700); await pg.mouse.dblclick(it2.x, it2.y); await wait(400);
    s = await st();
    const p3 = await itemPos(f.id), u3 = s.u;
    await drag(it2.x, it2.y, 60, 0);
    s = await st(); const p4 = await itemPos(f.id);
    chk(s.mm === 'item:' + f.id && Math.hypot(p4.x - p3.x, p4.y - p3.y) > 30 && s.u === u3 + 1, '2D: po dvigubo paspaudimo tempiant baldas juda, vienas atšaukimo žingsnis', JSON.stringify({ p3, p4, u3, s }));
    await pg.keyboard.press('Control+z'); await wait(400);
    const p5 = await itemPos(f.id);
    chk(p5.x === p3.x && p5.y === p3.y, '2D: Ctrl+Z grąžina baldą', JSON.stringify(p5));

    // ---------- 2. skaičiai skydelyje ----------
    await pg.evaluate((id) => { N.App.plan.fit(); N.App.select({ kind: 'item', id }); }, f.id); await wait(300);
    const g3 = () => pg.evaluate((id) => { const v = N.App.v3, o = v && v.ctx && v.ctx.pick.get(id); if (!o) return null; o.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(o), c = bx.getCenter(new THREE.Vector3()), z = bx.getSize(new THREE.Vector3()); return { x: Math.round(c.x * 100), z: Math.round(c.z * 100), w: Math.round(Math.max(z.x, z.z) * 100) }; }, f.id);
    const svgPos = () => pg.evaluate((id) => { const el = document.querySelector(`#svg [data-k="i"][data-id="${id}"]`); if (!el) return null; const r = el.getBoundingClientRect(), s = N.App.plan.view.s; return [Math.round((r.left + r.width / 2) / s), Math.round((r.top + r.height / 2) / s)]; }, f.id);
    const before = { p: await itemPos(f.id), g: await g3(), sv: await svgPos(), u: (await st()).u };
    await pg.fill('#ui-x', String(Math.round(before.p.x + 50))); await pg.press('#ui-x', 'Tab'); await wait(600);
    const after = { p: await itemPos(f.id), g: await g3(), sv: await svgPos(), u: (await st()).u };
    chk(after.p.x === Math.round(before.p.x + 50) && after.u === before.u + 1, 'Skaičiai: X +50 cm – baldas pasislenka, vienas atšaukimo žingsnis', JSON.stringify({ b: before.p, a: after.p, u: [before.u, after.u] }));
    chk(before.g && after.g && Math.abs(after.g.x - before.g.x - 50) <= 3 && before.sv && after.sv && Math.abs(after.sv[0] - before.sv[0] - 50) <= 3, 'Skaičiai: 2D planas ir 3D atsinaujina iškart (+50 cm)', JSON.stringify({ g: [before.g, after.g], sv: [before.sv, after.sv] }));
    await pg.fill('#ui-rot', '90'); await pg.press('#ui-rot', 'Tab'); await wait(500);
    const pr = await itemPos(f.id);
    chk(pr.rot === 90, 'Skaičiai: pasukimas 90°', JSON.stringify(pr));
    const wb = (await g3()) || {};
    const u6 = (await st()).u;
    await pg.fill('#f-iw', String(Math.round(await pg.evaluate((id) => N.itemDims(N.App.p.items.find((q) => q.id === id)).w, f.id) + 40))); await pg.press('#f-iw', 'Tab'); await wait(600);
    const wa = (await g3()) || {}, u7 = (await st()).u;
    chk(wa.w - wb.w >= 30 && u7 === u6 + 1, 'Skaičiai: plotis +40 cm – 3D daiktas platesnis, vienas atšaukimas', JSON.stringify({ wb, wa, u6, u7 }));
    await pg.evaluate(() => document.activeElement && document.activeElement.blur()); await pg.keyboard.press('Control+z'); await wait(400);
    const pz = await itemPos(f.id);
    chk(pz.rot === 90 && pz.x === after.p.x, 'Skaičiai: Ctrl+Z atšaukia tik paskutinį pakeitimą (plotį)', JSON.stringify(pz));
  }
  function N_w(p) { return p.w || 100; }

  // ---------- 3. siena ir kambarys skaičiais ----------
  {
    const r = await pg.evaluate(() => {
      const A = N.App, g = N.levelGeom(A.p, A.level), w = g.walls.find((q) => q.derived && !q.ext && N.G.dist(q.a, q.b) > 250);
      A.select({ kind: 'wall', key: N.wallKey(w), wall: w });
      return { key: N.wallKey(w), a: w.a, b: w.b };
    });
    await wait(300);
    const lab = await pg.evaluate(() => [...document.querySelectorAll('#pb .ui-item label')].map((l) => l.textContent.trim()));
    chk(['Ilgis, m', 'Storis, cm', 'Aukštis (viso aukšto), cm', 'Pastumti statmenai, cm'].every((t) => lab.includes(t)), 'Siena: skydelyje ilgis, storis, aukštis ir pastūmimas skaičiais', lab.join(' | '));
    const u0 = (await st()).u, area0 = await pg.evaluate(() => N.App.p.rooms.filter((q) => q.level === N.App.level).map((q) => Math.round(N.G.area(q.pts))).join(','));
    await pg.fill('#ui-push', '20'); await pg.press('#ui-push', 'Tab'); await wait(600);
    const u1 = (await st()).u, area1 = await pg.evaluate(() => N.App.p.rooms.filter((q) => q.level === N.App.level).map((q) => Math.round(N.G.area(q.pts))).join(','));
    chk(area0 !== area1 && u1 === u0 + 1, 'Siena: „Pastumti statmenai“ 20 cm – kambariai pasikeičia, vienas atšaukimas', JSON.stringify({ u0, u1 }));
    await pg.evaluate(() => document.activeElement && document.activeElement.blur()); await pg.keyboard.press('Control+z'); await wait(400);
    const area2 = await pg.evaluate(() => N.App.p.rooms.filter((q) => q.level === N.App.level).map((q) => Math.round(N.G.area(q.pts))).join(','));
    chk(area2 === area0, 'Siena: Ctrl+Z grąžina');
    // kambarys: plotas (tik skaitomas) ir padėtis
    await pg.evaluate(() => { const A = N.App, r = A.p.rooms.find((q) => q.level === A.level && !N.isOutdoor(q)); A.select({ kind: 'room', id: r.id }); }); await wait(300);
    const rp = await pg.evaluate(() => ({ kpi: (document.querySelector('#pb .kpi .hi b') || {}).textContent || '', lab: [...document.querySelectorAll('#pb .ui-item label')].map((l) => l.textContent.trim()) }));
    chk(/m²/.test(rp.kpi) && rp.lab.some((l) => /X, m$/.test(l)) && rp.lab.some((l) => /Y, m$/.test(l)), 'Kambarys: plotas rodomas, padėtis X / Y skaičiais', JSON.stringify(rp));
  }

  // ---------- 4. 3D: paspaudimas ir kameros sukimas nejudina, dukart – galima tempti ----------
  {
    // 3D – pagrindinis vaizdas (E1.2); senajame išdėstyme (mažas 3D) – padidinamas
    const toggled = await pg.evaluate(() => { N.App.select(null); const c = N.App.v3.renderer.domElement.getBoundingClientRect(); if (c.width < 600) { N.App.toggleBig(); return true; } return false; });
    await wait(1200);
    // medis kieme (3D) – tiesiai sklype prie namo
    const tree = await pg.evaluate(() => {
      const A = N.App, bb = N.G.bbox(A.p.rooms.filter((q) => !N.isOutdoor(q)).flatMap((q) => q.pts));
      A.addItem({ cat: 'tree', x: bb.x1 + 500, y: (bb.y0 + bb.y1) / 2 }, false);
      return A.p.items[A.p.items.length - 1].id;
    });
    await wait(1200);
    const scr3 = (id) => pg.evaluate((id) => {
      const v = N.App.v3, o = v.ctx.pick.get(id); if (!o) return null;
      o.updateMatrixWorld(true);
      const bx = new THREE.Box3().setFromObject(o), r = v.renderer.domElement.getBoundingClientRect();
      const fo = (v.frame && v.frame()) || { dx: 0, dy: 0 }; // kritikas 2 (16): 2D langelio poslinkis
      const S = (x, y, z) => { const q = new THREE.Vector3(x, y, z).project(v.cam); return [r.left + (q.x + 1) / 2 * r.width + fo.dx, r.top + (1 - q.y) / 2 * r.height + fo.dy]; };
      const c = bx.getCenter(new THREE.Vector3()), sc = S(c.x, c.y, c.z);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const X of [bx.min.x, bx.max.x]) for (const Y of [bx.min.y, bx.max.y]) for (const Z of [bx.min.z, bx.max.z]) { const q = S(X, Y, Z); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      const cand = [];
      for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) cand.push([x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * j / 10]);
      cand.sort((a, b) => Math.hypot(a[0] - sc[0], a[1] - sc[1]) - Math.hypot(b[0] - sc[0], b[1] - sc[1]));
      let any = null;
      for (const [x, y] of cand) {
        const top = document.elementFromPoint(x, y), on = top === v.renderer.domElement, hit = v._pickAt({ clientX: x, clientY: y }), hs = hit ? hit.kind + ':' + hit.id : null;
        if (on && hs === 'item:' + id) return { x, y, onCanvas: true, hit: hs };
        if (!any) any = { x, y, onCanvas: on, hit: hs, top: top && top.tagName };
      }
      return any;
    }, id);
    // kamera žiūri į medį
    // kamera žiūri į medį; jei jį dengia 2D langelis ar kita juosta – vaizdas pastumiamas, kol medis matomas
    const aim = async (id) => {
      await pg.evaluate((id) => { const v = N.App.v3, o = v.ctx.pick.get(id), bx = new THREE.Box3().setFromObject(o), c = bx.getCenter(new THREE.Vector3()); v.orbit.target.copy(c); v.orbit.theta = 0.62; v.orbit.radius = 14; v.orbit.phi = 1.15; v._applyOrbit(); v.dirty = true; }, id);
      await wait(500);
      let T = await scr3(id);
      for (let k = 0; k < 10 && T && !T.onCanvas; k++) {
        await pg.evaluate(() => { const v = N.App.v3, rt = new THREE.Vector3().setFromMatrixColumn(v.cam.matrix, 0), up = new THREE.Vector3().setFromMatrixColumn(v.cam.matrix, 1); v.orbit.target.addScaledVector(rt, -1.2).addScaledVector(up, -0.6); v._applyOrbit(); v.dirty = true; });
        await wait(300); T = await scr3(id);
      }
      return T;
    };
    let T = await aim(tree);
    chk(T && T.onCanvas && T.hit === 'item:' + tree, '3D: medis matomas ir paspaudžiamas', JSON.stringify(T));
    if (T && T.onCanvas) {
      const t0 = await itemPos(tree);
      await pg.mouse.click(T.x, T.y); await wait(500);
      let s = await st(); const t1 = await itemPos(tree);
      chk(s.sel == null && s.mm == null && t1.x === t0.x && t1.y === t0.y, '3D: vienas paspaudimas medžio nepažymi ir nejudina (kritikas 8: nieko atsitiktinai nepažymi)', JSON.stringify({ s, t0, t1 }));
      const th0 = await pg.evaluate(() => N.App.v3.orbit.theta), u0 = s.u;
      await drag(T.x, T.y, 160, 30); await wait(300);
      const th1 = await pg.evaluate(() => N.App.v3.orbit.theta), t2 = await itemPos(tree);
      s = await st();
      chk(Math.abs(th1 - th0) > 0.2 && t2.x === t0.x && t2.y === t0.y && s.u === u0, '3D: tempiant nuo medžio sukasi kamera, medis nepasislenka', JSON.stringify({ th0, th1, t0, t2, u0, u1: s.u }));
      await shot('pasirinkimas-3d-sukimas');
      // atgal į medį ir dukart
      T = await aim(tree);
      await pg.mouse.dblclick(T.x, T.y); await wait(600);
      s = await st();
      chk(s.mm === 'item:' + tree && s.sel === 'item:' + tree && s.uiOn, '3D: dukart paspaudus medį – judinimo režimas ir skydelis', JSON.stringify(s));
      await shot('pasirinkimas-3d-dukart');
      const t3 = await itemPos(tree), u3 = s.u;
      await drag(T.x, T.y, 120, 0); await wait(500);
      const t4 = await itemPos(tree); s = await st();
      chk(Math.hypot(t4.x - t3.x, t4.y - t3.y) > 20 && s.u === u3 + 1, '3D: judinimo režime tempiant medis pasislenka, vienas atšaukimas', JSON.stringify({ t3, t4, u3, u4: s.u }));
      // kitas daiktas – režimas baigiasi
      await pg.evaluate(() => { const A = N.App, it = A.p.items.find((q) => q.level === A.level && !N.ITEMS[q.cat].outdoor); A.pick3d({ kind: 'item', id: it.id }); }); await wait(300);
      s = await st();
      chk(s.mm == null, '3D: pažymėjus kitą daiktą judinimo režimas baigiasi', JSON.stringify(s));
      // kritikas 19: ramesnis kameros sukimas – 200 px ≈ 45–60°
      await pg.evaluate(() => N.App.select(null)); await wait(200);
      const cv = await pg.evaluate(() => { const r = N.App.v3.renderer.domElement.getBoundingClientRect(); return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.35 }; });
      const a0 = await pg.evaluate(() => N.App.v3.orbit.theta);
      await drag(cv.x - 100, cv.y, 200, 0);
      const a1 = await pg.evaluate(() => N.App.v3.orbit.theta), deg = Math.abs(a1 - a0) * 180 / Math.PI;
      chk(deg >= 40 && deg <= 62, `3D: kamera sukasi ramiau – 200 px ≈ ${Math.round(deg)}° (kritikas 19)`);
      // kritikas 7: dukart paspaudus 3D sieną pažymima pati siena savo aukšte, skydelis su antrašte ir nuo viršaus
      await pg.evaluate(() => { const A = N.App; if (A.level !== 0) A.setLevel(0); }); await wait(300);
      const W = await pg.evaluate(() => {
        const A = N.App, v = A.v3, g = N.levelGeom(A.p, 0), bb = N.G.bbox(A.p.rooms.filter((q) => q.level === 0 && !N.isOutdoor(q)).flatMap((q) => q.pts));
        const w = g.walls.filter((q) => q.derived && q.ext).sort((a, b) => N.G.dist(b.a, b.b) - N.G.dist(a.a, a.b))[0];
        const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], c = [(bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2], L = Math.hypot(m[0] - c[0], m[1] - c[1]) || 1, n = [(m[0] - c[0]) / L, (m[1] - c[1]) / L];
        // taškas sienoje toliausiai nuo angų, 40 cm virš grindų (po langais)
        const Lw = N.G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
        const cuts = [0, Lw].concat(g.openings.filter((x) => x.wall === w || (x.wall && N.wallKey(x.wall) === N.wallKey(w))).flatMap((x) => { const t = N.G.proj(w.a, w.b, [x.o.x, x.o.y]).t * Lw; return [t - x.o.w / 2, t + x.o.w / 2]; })).sort((a, b) => a - b);
        let best = [0, Lw]; for (let i = 0; i + 1 < cuts.length; i++) if (cuts[i + 1] - cuts[i] > best[1] - best[0]) best = [cuts[i], cuts[i + 1]];
        const tm = (best[0] + best[1]) / 2; m[0] = w.a[0] + u[0] * tm; m[1] = w.a[1] + u[1] * tm;
        const z0 = N.levelZ(A.p, 0) / 100, P = new THREE.Vector3((m[0] + n[0] * (w.t / 2 + 1)) / 100, z0 + 0.4, (m[1] + n[1] * (w.t / 2 + 1)) / 100);
        v.orbit.target.copy(P); v.orbit.theta = Math.atan2(n[0], n[1]); v.orbit.phi = 1.35; v.orbit.radius = 9; v._applyOrbit(); v.dirty = true;
        A.p.levels.forEach((l) => l.idx);
        return { key: N.wallKey(w), P: [P.x, P.y, P.z] };
      });
      await wait(700);
      const wpt = () => pg.evaluate((P) => { const v = N.App.v3, q = new THREE.Vector3(...P).project(v.cam), r = v.renderer.domElement.getBoundingClientRect(), fo = (v.frame && v.frame()) || { dx: 0, dy: 0 }, x = r.left + (q.x + 1) / 2 * r.width + fo.dx, y = r.top + (1 - q.y) / 2 * r.height + fo.dy; return { x, y, on: document.elementFromPoint(x, y) === v.renderer.domElement }; }, W.P);
      let WP = await wpt();
      for (let k = 0; k < 10 && !WP.on; k++) { await pg.evaluate(() => { const v = N.App.v3, rt = new THREE.Vector3().setFromMatrixColumn(v.cam.matrix, 0), up = new THREE.Vector3().setFromMatrixColumn(v.cam.matrix, 1); v.orbit.target.addScaledVector(rt, -1).addScaledVector(up, -0.5); v._applyOrbit(); v.dirty = true; }); await wait(300); WP = await wpt(); }
      await pg.evaluate(() => { const pb = document.getElementById('pb'); pb.scrollTop = 400; });
      await pg.mouse.dblclick(WP.x, WP.y); await wait(700);
      const ws = await pg.evaluate(() => ({ kind: N.App.sel && N.App.sel.kind, key: N.App.sel && N.App.sel.key, level: N.App.level, h2: (document.querySelector('#pb h2') || {}).textContent || '', top: document.getElementById('pb').scrollTop, ui: !!document.querySelector('#pb .ui-item') }));
      chk(ws.kind === 'wall' && ws.key === W.key && ws.level === 0 && /siena/i.test(ws.h2) && ws.top === 0 && ws.ui, '3D: dukart paspaudus sieną pažymima ta siena (savo aukšte), skydelis su antrašte nuo viršaus (kritikas 7, 18)', JSON.stringify(ws));
      await shot('pasirinkimas-3d-siena');
    }
    if (toggled) { await pg.evaluate(() => N.App.toggleBig()); await wait(500); }
  }

  // ---------- 5. Aplinkos objektas (augalas, site2d) plane ----------
  {
    const base = await pg.evaluate(async () => {
      const A = N.App, S = N.Core.site, p = A.p, sb = N.G.bbox(N.sitePolygon(p)), x = sb.x0 + 300, y = sb.y1 - 400;
      const pl = S.add(p, { kind: 'plant', geom: { t: 'point', pts: [[x, y]] }, cfg: { species: 'AUG-K01' } });
      A.commit();
      return { x, y, id: pl.id };
    });
    await pg.click('#steps [data-step="ext"]').catch(() => pg.evaluate(() => N.App.setStep('ext'))); await wait(600);
    // planas centruojamas ties augalu (matomoje plano dalyje)
    for (let k = 0; k < 4; k++) {
      await wait(800);
      const okv = await pg.evaluate((b) => { const A = N.App, pl = A.plan; A.setTool('select'); const r = pl.svg.getBoundingClientRect(), W = Math.min(r.right, innerWidth) - Math.max(r.left, 0), H = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); pl.view.s = 0.4; pl.view.x = Math.max(r.left, 0) - r.left + W * 0.4 - b.x * pl.view.s; pl.view.y = Math.max(r.top, 0) - r.top + H * 0.55 - b.y * pl.view.s; pl.render(); const x = r.left + pl.view.x + b.x * pl.view.s, y = r.top + pl.view.y + b.y * pl.view.s, e = document.elementFromPoint(x, y); return !!(e && e.closest && e.closest('#svg')); }, base);
      await wait(300);
      const still = await pg.evaluate((b) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(), x = r.left + pl.view.x + b.x * pl.view.s, y = r.top + pl.view.y + b.y * pl.view.s, e = document.elementFromPoint(x, y); return !!(e && e.closest && e.closest('#svg')); }, base);
      if (okv && still) break;
    }
    const sp = () => pg.evaluate((b) => { const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect(), rec = A.p.site.objects.find((o) => o.id === b.id); const q = rec.geom.pts[0]; return { x: r.left + pl.view.x + q[0] * pl.view.s, y: r.top + pl.view.y + q[1] * pl.view.s, q: q.slice() }; }, base);
    let P = await sp();
    const topEl = await pg.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? e.tagName + '#' + e.id + '.' + String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).slice(0, 40) : null; }, [P.x, P.y]);
    await pg.mouse.click(P.x, P.y); await wait(400);
    let s = await st();
    const q0 = P.q;
    await drag(P.x, P.y, 70, 20);
    P = await sp(); s = await st();
    chk(s.sel === 'siteobj:' + base.id && P.q[0] === q0[0] && P.q[1] === q0[1] && s.mm == null, 'Aplinka: augalas plane paspaudus ir tempiant nejuda (stumdomas planas)', JSON.stringify({ s, q0, q1: P.q, topEl, P }));
    await pg.mouse.dblclick(P.x, P.y); await wait(400);
    s = await st();
    const lab = await pg.evaluate(() => [...document.querySelectorAll('#pb .ui-item label')].map((l) => l.textContent.trim()));
    chk(s.mm === 'siteobj:' + base.id && lab.includes('Padėtis X, cm'), 'Aplinka: dukart – judinimo režimas, padėtis X / Y skaičiais', JSON.stringify({ s, lab }));
    const u0 = s.u;
    await drag(P.x, P.y, 60, 0);
    const P2 = await sp(); s = await st();
    chk(Math.abs(P2.q[0] - q0[0]) >= 30 && s.u === u0 + 1, 'Aplinka: po dvigubo paspaudimo augalas tempiamas, vienas atšaukimas', JSON.stringify({ q0, q2: P2.q, u0, u1: s.u }));
    await pg.fill('#ui-y', String(P2.q[1] + 100)); await pg.press('#ui-y', 'Tab'); await wait(500);
    const P3 = await sp();
    chk(P3.q[1] === P2.q[1] + 100, 'Aplinka: Y +100 cm skaičiumi', JSON.stringify(P3.q));
    await shot('pasirinkimas-aplinka');
  }

  // ---------- 6. Kritikas 1, 2, 8: dydžiai metrais, nerealūs dydžiai atmetami, lubinis šviestuvas vienu paspaudimu nepažymimas ----------
  {
    await pg.evaluate(() => { const A = N.App; A.setStep('plan'); if (A.level !== 0) A.setLevel(0); A.setTool('select'); A.select(null); A.plan.fit(); A._toasts = []; const t0 = A.toast; A.toast = function (m) { A._toasts.push(String(m)); return t0.apply(this, arguments); }; });
    await wait(800);
    const typeRoom = async (txt) => {
      await pg.evaluate(() => { const A = N.App, pl = A.plan, bb = N.G.bbox(A.p.rooms.filter((q) => q.level === 0).flatMap((q) => q.pts)); A.setTool('room'); pl.cursor = [bb.x1 + 600, bb.y0]; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
      await pg.keyboard.type(txt); const t0 = Date.now(); await pg.keyboard.press('Enter'); await wait(300);
      return { ms: Date.now() - t0, r: await pg.evaluate(() => { const A = N.App, r = A.p.rooms[A.p.rooms.length - 1], bb = N.G.bbox(r.pts); return { n: A.p.rooms.length, w: bb.w, h: bb.h, toast: A._toasts.slice(-1)[0] || '' }; }) };
    };
    const n0 = await pg.evaluate(() => N.App.p.rooms.length);
    const big = await typeRoom('50x40');
    chk(big.r.n === n0 && /Per didelis kambarys/.test(big.r.toast) && big.ms < 3000, `„50x40“ (metrais) – nerealus kambarys atmestas su pranešimu, programa neužstringa (${big.ms} ms) (kritikas 1, 2)`, JSON.stringify(big));
    const ok54 = await typeRoom('5x4');
    chk(ok54.r.n === n0 + 1 && ok54.r.w === 500 && ok54.r.h === 400, '„5x4“ – kambarys 5 × 4 m (metrais, kaip pagalboje) (kritikas 2)', JSON.stringify(ok54));
    const ok45 = await typeRoom('4,5x3');
    chk(ok45.r.n === n0 + 2 && ok45.r.w === 450 && ok45.r.h === 300, '„4,5x3“ – kambarys 4,5 × 3 m', JSON.stringify(ok45));
    const hint = await pg.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /metrais \(pvz\. 5x4/.test(e.textContent)).length);
    chk(hint > 0, 'Pagalba rašo „dydį metrais (pvz. 5x4 …)“', hint);
    await pg.keyboard.press('Escape'); await wait(200);
    // skydelio laukai metrais
    await pg.evaluate(() => { const A = N.App; A.setTool('select'); A.select({ kind: 'room', id: A.p.rooms[A.p.rooms.length - 1].id }); }); await wait(400);
    const lab = await pg.evaluate(() => { const e = document.querySelector('#f-rw'); return e ? { lab: e.closest('label').textContent.trim(), v: e.value } : null; });
    chk(lab && /Plotis, m/.test(lab.lab) && lab.v === '4,5', 'Kambario skydelis: „Plotis, m“ = 4,5 (metrai su kableliu)', JSON.stringify(lab));
    // K1 (2026-12-21): kambarys niekada neišeina už sklypo – kad matmenų įvedimą tikrintume be ribos įtakos, kambarys perkeliamas į laisvą sklypo kampą
    await pg.evaluate(() => { const A = N.App, r = A.selObj(), s = A.p.site, b = N.G.bbox(r.pts), dx = s.x + 200 - b.x0, dy = s.y + 200 - b.y0; r.pts = r.pts.map((q) => [q[0] + dx, q[1] + dy]); A.commit(); A.select({ kind: 'room', id: r.id }); }); await wait(400);
    await pg.fill('#f-rw', '5,2'); await pg.press('#f-rw', 'Tab'); await wait(500);
    const w52 = await pg.evaluate(() => N.G.bbox(N.App.selObj().pts).w);
    chk(w52 === 520, 'Kambario plotis įvestas „5,2“ → 520 cm', w52);
    await pg.fill('#f-rw', '600'); await pg.press('#f-rw', 'Tab'); await wait(500);
    const w600 = await pg.evaluate(() => ({ w: N.G.bbox(N.App.selObj().pts).w, t: N.App._toasts.slice(-1)[0] }));
    // P3 (2026-12-21): per didelė reikšmė apkerpama iki didžiausios leistinos, priežastis – prie lauko (.fnote), ne dingstantis pranešimas
    const w600b = await pg.evaluate(() => ({ note: (document.querySelector('#pb .fnote, .fnote') || {}).textContent || '' }));
    chk(w600.w >= 520 && w600.w <= 2401 && /apribotas/.test(w600b.note), 'Kambario plotis „600“ (m) – apribotas iki leistino (kraštinių santykis ≤ 8:1, t. y. ≤ 24 m), priežastis prie lauko', JSON.stringify(Object.assign(w600, w600b)));
    // lubinis šviestuvas
    await pg.evaluate(() => { const A = N.App; A.select(null); A.plan.fit(); }); await wait(400);
    const L = await pg.evaluate(() => {
      const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect();
      for (const it of A.p.items.filter((q) => q.level === A.level && (N.ITEMS[q.cat] || {}).ceiling)) {
        const x = r.left + pl.view.x + it.x * pl.view.s, y = r.top + pl.view.y + it.y * pl.view.s, e = document.elementFromPoint(x, y), k = e && e.closest && e.closest('[data-k]');
        if (k && k.dataset.id === it.id) return { id: it.id, x, y };
      }
      // šablone lubinio šviestuvo nėra – pridedame kambario viduryje
      const rm = A.p.rooms.find((q) => q.level === A.level && !N.isOutdoor(q) && N.G.absArea(q.pts) > 8e4), c = N.G.centroid(rm.pts);
      A.p.items.push({ id: 'iCeilT', level: A.level, cat: 'ceiling-light', x: c[0], y: c[1], rot: 0 }); A.commit();
      return { id: 'iCeilT', x: r.left + pl.view.x + c[0] * pl.view.s, y: r.top + pl.view.y + c[1] * pl.view.s, added: true };
    });
    await wait(400);
    await pg.mouse.click(L.x, L.y); await wait(400);
    let s = await st();
    chk(s.sel !== 'item:' + L.id, '2D: vienas paspaudimas ant lubinio šviestuvo jo nepažymi (pažymima tai, kas po juo) (kritikas 8)', JSON.stringify({ s, L }));
    await wait(700); await pg.mouse.dblclick(L.x, L.y); await wait(500);
    s = await st();
    const dbg = await pg.evaluate((L) => { const e = document.elementFromPoint(L.x, L.y), k = e && e.closest && e.closest('[data-k]'); return { top: k && k.dataset.k + ':' + k.dataset.id, cat: k && (N.App.p.items.find((q) => q.id === k.dataset.id) || {}).cat, selcat: (N.App.selObj() || {}).cat, all: document.elementsFromPoint(L.x, L.y).map((x) => x.closest && x.closest('[data-k]')).filter(Boolean).map((k) => k.dataset.k + ':' + k.dataset.id).slice(0, 5) }; }, L);
    chk(s.sel === 'item:' + L.id && s.mm === 'item:' + L.id, '2D: dukart paspaudus lubinį šviestuvą – pažymimas jis', JSON.stringify({ s, L, dbg }));
  }

  chk(!errs.length, 'Naršyklės klaidų nėra', errs.slice(0, 3).join(' | '));
  console.log(`PASIRINKIMAS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
