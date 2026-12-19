// E3 (P, kritikas 2): kelių daiktų pažymėjimas 2D (Shift + paspaudimas, Shift + rėmelis) ir judinimo rankenėlės.
// Tikrinama: Shift prideda / nuima, rankenėlė juda visus kartu (vienas atšaukimas), rodyklės ir skaičiai skydelyje,
// Delete ištrina visus (vienas atšaukimas), rėmelis pažymi daiktus viduje, paprastas paspaudimas nuima pažymėjimą,
// vieno daikto ir sienos judinimo rankenėlė judinimo režime (dukart paspaudus), be judinimo režimo rankenėlės nėra.
// Paleidimas: node tests/p-kelios-pazymos.js  (paskutinė eilutė „KELIOS PAZYMOS: OK n/n“)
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
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { N.App.setTool('select'); N.App.plan.fit(); });
  await pg.waitForTimeout(400);
  const wait = (ms) => pg.waitForTimeout(ms);
  const shot = (n) => pg.screenshot({ path: path.join(REP, n + '.png') });
  const undoN = () => pg.evaluate(() => N.App.hist.u.length);
  const st = () => pg.evaluate(() => ({ n: N.Multi.count(), sel: N.App.sel ? N.App.sel.kind + ':' + (N.App.sel.id || N.App.sel.key) : null, msel: document.querySelectorAll('#svg .msel').length, mm: document.querySelectorAll('#svg [data-h="mm"]').length, mv: document.querySelectorAll('#svg [data-h="mv"]').length, h2: (document.querySelector('#pb h2') || {}).textContent || '' }));
  const pos = (ids) => pg.evaluate((ids) => ids.map((id) => { const it = N.App.p.items.find((q) => q.id === id); return it ? [it.x, it.y] : null; }), ids);
  /** Ekrane matomi (paspaudžiami) baldai – centre dengia pats baldas. */
  const items = await pg.evaluate(() => {
    const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect(), out = [];
    const S = (x, y) => [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s];
    A.p.items.filter((it) => it.level === A.level && N.ITEMS[it.cat] && !N.ITEMS[it.cat].wall && !N.ITEMS[it.cat].ceiling && N.itemDims(it).w >= 60).forEach((it) => {
      const [x, y] = S(it.x, it.y), el = document.elementFromPoint(x, y), k = el && el.closest && el.closest('[data-k]');
      if (k && k.dataset.k === 'i' && k.dataset.id === it.id) out.push({ id: it.id, x, y });
    });
    return out.slice(0, 3);
  });
  chk(items.length === 3, 'rasti 3 paspaudžiami baldai', items.length);
  const ids = items.map((i) => i.id);
  const rooms0 = await pg.evaluate(() => JSON.stringify(N.App.p.rooms.map((r) => r.pts)));

  // ---------- 1. Shift + paspaudimas ----------
  await pg.mouse.click(items[0].x, items[0].y); await wait(300);
  await pg.keyboard.down('Shift');
  await pg.mouse.click(items[1].x, items[1].y); await wait(300);
  await pg.mouse.click(items[2].x, items[2].y); await wait(300);
  await pg.keyboard.up('Shift');
  let s = await st();
  chk(s.n === 3 && s.msel === 3 && s.mm === 1, 'Shift + paspaudimas: pažymėti 3 baldai, kiekvienas apvestas, viena bendra rankenėlė', JSON.stringify(s));
  chk(/Pažymėta: 3/.test(s.h2), 'skydelyje – „Pažymėta: 3“', s.h2);
  await shot('kelios-pazymos');
  // nuimti vieną ir vėl pridėti
  await pg.keyboard.down('Shift'); await pg.mouse.click(items[1].x, items[1].y); await wait(300); await pg.keyboard.up('Shift');
  s = await st();
  chk(s.n === 2, 'Shift + paspaudimas ant pažymėto – nuimamas', JSON.stringify(s));
  await pg.keyboard.down('Shift'); await pg.mouse.click(items[1].x, items[1].y); await wait(300); await pg.keyboard.up('Shift');
  chk((await st()).n === 3, 'Shift + paspaudimas – vėl pridėtas');

  // ---------- 2. rankenėlė – juda visi ----------
  const p0 = await pos(ids), u0 = await undoN();
  const H = await pg.evaluate(() => { const r = document.querySelector('#svg [data-h="mm"] circle').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await pg.mouse.move(H.x, H.y); await pg.mouse.down(); await pg.mouse.move(H.x + 40, H.y + 20, { steps: 4 }); await pg.mouse.move(H.x + 80, H.y + 40, { steps: 4 }); await pg.mouse.up(); await wait(500);
  const p1 = await pos(ids), u1 = await undoN();
  const dd = p1.map((v, i) => [v[0] - p0[i][0], v[1] - p0[i][1]]);
  chk(dd[0][0] > 20 && dd[0][1] > 10 && dd.every((v) => v[0] === dd[0][0] && v[1] === dd[0][1]), 'tempiant rankenėlę visi 3 baldai pasislenka vienodai', JSON.stringify(dd));
  chk(u1 === u0 + 1 && (await st()).n === 3, 'vienas tempimas – vienas atšaukimas, pažymėjimas lieka', JSON.stringify({ u0, u1 }));
  chk((await pg.evaluate(() => JSON.stringify(N.App.p.rooms.map((r) => r.pts)))) === rooms0, 'kambariai nepajudėjo');
  // tempimas ne ant rankenėlės (ant baldo) – stumdomas planas, baldai nejuda (E1.4)
  const b1 = await pg.evaluate((id) => { const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect(), o = A.p.items.find((q) => q.id === id); return { x: r.left + pl.view.x + o.x * pl.view.s, y: r.top + pl.view.y + o.y * pl.view.s }; }, ids[0]);
  await pg.mouse.move(b1.x + 3, b1.y + 3); await pg.mouse.down(); await pg.mouse.move(b1.x + 60, b1.y + 30, { steps: 5 }); await pg.mouse.up(); await wait(400);
  chk(JSON.stringify(await pos(ids)) === JSON.stringify(p1), 'tempiant baldą (ne rankenėlę) niekas nejuda', JSON.stringify(await pos(ids)));
  s = await st();
  // ---------- 3. rodyklės ir skaičiai ----------
  await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  if (s.n === 3) {
    await pg.keyboard.press('ArrowRight'); await wait(300);
    const p2 = await pos(ids);
    chk(p2.every((v, i) => v[0] === p1[i][0] + 1 && v[1] === p1[i][1]) && (await undoN()) === u1 + 1, 'rodyklė → – visi +1 cm, vienas atšaukimas', JSON.stringify(p2));
    await pg.fill('#mk-dy', '50'); await pg.press('#mk-dy', 'Tab'); await wait(500);
    const p3 = await pos(ids);
    chk(p3.every((v, i) => v[1] === p2[i][1] + 50 && v[0] === p2[i][0]) && (await undoN()) === u1 + 2, 'skydelis „Pastumti Y“ 50 – visi +50 cm', JSON.stringify(p3));
  } else chk(false, 'pažymėjimas išliko po plano stumdymo', JSON.stringify(s));

  // ---------- 4. Delete – ištrina visus ----------
  await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const u4 = await undoN(), n4 = await pg.evaluate(() => N.App.p.items.length);
  await pg.keyboard.press('Delete'); await wait(400);
  const n5 = await pg.evaluate(() => N.App.p.items.length);
  chk(n5 === n4 - 3 && (await undoN()) === u4 + 1 && (await st()).n === 0, 'Delete – ištrinti visi 3, vienas atšaukimas', JSON.stringify({ n4, n5 }));
  await pg.keyboard.press('Control+z'); await wait(400);
  chk((await pg.evaluate(() => N.App.p.items.length)) === n4 && (await pos(ids)).every(Boolean), 'Ctrl+Z grąžina visus 3');

  // ---------- 5. rėmelis (Shift + tempimas tuščioje vietoje) ----------
  await pg.evaluate(() => { N.App.select(null); N.App.plan.fit(); }); await wait(400);
  const box = await pg.evaluate(() => {
    const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect(), S = (x, y) => [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s];
    const bb = N.G.bbox(A.p.rooms.filter((q) => q.level === A.level && !N.isOutdoor(q)).flatMap((q) => q.pts));
    // tuščias taškas į kairę viršų nuo namo
    for (let k = 40; k < 400; k += 20) {
      const [x, y] = S(bb.x0 - k, bb.y0 - k), el = document.elementFromPoint(x, y);
      if (el && pl.svg.contains(el) && !(el.closest && el.closest('[data-k]'))) {
        // rėmelio galas – už kairiausio viršutinio kambario apatinio dešinio kampo (jis visas rėmelio viduje)
        const rs = A.p.rooms.filter((q) => q.level === A.level && !N.isOutdoor(q)).map((q) => N.G.bbox(q.pts)).sort((a, b) => a.x0 + a.y0 - b.x0 - b.y0);
        const ex = rs[0].x1 + 10, ey = rs[0].y1 + 10, [x2, y2] = S(ex, ey);
        return { x, y, x2, y2, w: [bb.x0 - k, bb.y0 - k, ex, ey] };
      }
    }
    return null;
  });
  chk(!!box, 'rasta tuščia vieta rėmeliui pradėti');
  if (box) {
    const v0 = await pg.evaluate(() => [N.App.plan.view.x, N.App.plan.view.y]);
    await pg.keyboard.down('Shift');
    await pg.mouse.move(box.x, box.y); await pg.mouse.down(); await pg.mouse.move((box.x + box.x2) / 2, (box.y + box.y2) / 2, { steps: 5 });
    const mid = await pg.evaluate(() => document.querySelectorAll('#svg .mbox').length);
    await pg.mouse.move(box.x2, box.y2, { steps: 5 }); await pg.mouse.up(); await wait(400);
    await pg.keyboard.up('Shift');
    const r = await pg.evaluate((w) => {
      const A = N.App, inR = (v) => v[0] >= w[0] && v[0] <= w[2] && v[1] >= w[1] && v[1] <= w[3];
      const L = N.Multi.list.map((s) => ({ s, o: s.kind === 'room' ? A.p.rooms.find((q) => q.id === s.id) : A.p.items.find((q) => q.id === s.id) }));
      return { n: L.length, kinds: [...new Set(L.map((x) => x.s.kind))], inside: L.every((x) => x.s.kind === 'room' ? x.o.pts.every((v) => inR(v)) : inR([x.o.x, x.o.y])), view: [A.plan.view.x, A.plan.view.y] };
    }, box.w);
    chk(mid === 1, 'tempiant matomas rėmelis', mid);
    chk(r.n >= 2 && r.inside && r.kinds.includes('room'), 'rėmelis pažymėjo kambarius ir daiktus jo viduje (tik viduje esančius)', JSON.stringify(r));
    chk(r.view[0] === v0[0] && r.view[1] === v0[1], 'Shift + tempimas planų nestumdo', JSON.stringify({ v0, v1: r.view }));
    await shot('kelios-pazymos-remelis');
    // paprastas paspaudimas tuščioje vietoje – nuima
    const E = await pg.evaluate(() => {
      const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect();
      for (let y = r.top + 20; y < r.bottom - 20; y += 15) for (let x = r.left + 20; x < r.right - 20; x += 15) { const el = document.elementFromPoint(x, y); if (el && pl.svg.contains(el) && !(el.closest && el.closest('[data-k]'))) return { x, y }; }
      return null;
    });
    if (E) { await pg.mouse.click(E.x, E.y); await wait(300); }
    chk(E && (await st()).n === 0, 'paspaudus tuščią vietą kelių daiktų pažymėjimas nuimamas', JSON.stringify(E));
  }

  // ---------- 6. vieno daikto ir sienos judinimo rankenėlė ----------
  await pg.evaluate(() => N.App.plan.fit()); await wait(300);
  const f = await pg.evaluate((id) => { const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect(), o = A.p.items.find((q) => q.id === id); return { x: r.left + pl.view.x + o.x * pl.view.s, y: r.top + pl.view.y + o.y * pl.view.s }; }, ids[0]);
  await pg.mouse.click(f.x, f.y); await wait(500);
  chk((await st()).mv === 0, 'vienas paspaudimas – judinimo rankenėlės nėra');
  await pg.mouse.dblclick(f.x, f.y); await wait(500);
  s = await st();
  chk(s.mv === 1 && s.sel === 'item:' + ids[0], 'dukart paspaudus baldą – judinimo rankenėlė jo centre', JSON.stringify(s));
  const q0 = (await pos([ids[0]]))[0], uq = await undoN();
  await pg.mouse.move(f.x, f.y); await pg.mouse.down(); await pg.mouse.move(f.x + 30, f.y, { steps: 4 }); await pg.mouse.move(f.x + 60, f.y, { steps: 4 }); await pg.mouse.up(); await wait(400);
  const q1 = (await pos([ids[0]]))[0];
  chk(q1[0] > q0[0] + 20 && (await undoN()) === uq + 1, 'tempiant rankenėlę baldas pasislenka, vienas atšaukimas', JSON.stringify({ q0, q1 }));
  // siena
  await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape'); await wait(200);
  const W = await pg.evaluate(() => {
    const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect(), g = N.levelGeom(A.p, A.level);
    const ws = g.walls.filter((q) => q.derived && !q.ext && N.G.dist(q.a, q.b) > 250);
    for (const w of ws) {
      const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], x = r.left + pl.view.x + m[0] * pl.view.s, y = r.top + pl.view.y + m[1] * pl.view.s;
      const el = document.elementFromPoint(x, y), k = el && el.closest && el.closest('[data-k]');
      if (k && (k.dataset.k === 'w' || k.dataset.k === 'r')) return { x, y };
    }
    return null;
  });
  if (W) {
    await pg.mouse.dblclick(W.x, W.y); await wait(500);
    s = await st();
    chk(s.mv === 1 && /^wall:/.test(s.sel || ''), 'dukart paspaudus sieną – statmena judinimo rankenėlė', JSON.stringify(s));
    const a0 = await pg.evaluate(() => N.App.p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).map((r) => Math.round(N.G.absArea(r.pts))).join(','));
    const Hm = await pg.evaluate(() => { const r = document.querySelector('#svg [data-h="mv"] circle').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const dir = await pg.evaluate(() => { const w = N.App.sel.wall, L = N.G.dist(w.a, w.b); return [-(w.b[1] - w.a[1]) / L, (w.b[0] - w.a[0]) / L]; });
    await pg.mouse.move(Hm.x, Hm.y); await pg.mouse.down(); await pg.mouse.move(Hm.x + dir[0] * 25, Hm.y + dir[1] * 25, { steps: 4 }); await pg.mouse.move(Hm.x + dir[0] * 50, Hm.y + dir[1] * 50, { steps: 4 }); await pg.mouse.up(); await wait(400);
    const a1 = await pg.evaluate(() => N.App.p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).map((r) => Math.round(N.G.absArea(r.pts))).join(','));
    chk(a0 !== a1, 'tempiant sienos rankenėlę kambarių plotai pasikeičia', JSON.stringify({ a0, a1 }));
  } else chk(false, 'rasta vidinė siena');

  // ---------- 7. 3D judinimo rankenėlė (baldui judinimo režime) ----------
  await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape'); await wait(200);
  const id3 = ids[1];
  const g0 = await pg.evaluate((id) => {
    const A = N.App, v = A.v3; if (!v) return null;
    const c = v.renderer.domElement.getBoundingClientRect(); if (c.width < 600 || document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2) !== v.renderer.domElement) A.toggleBig();
    A.select({ kind: 'item', id });
    return { vis: !!(v._gz && v._gz.visible) };
  }, id3);
  await wait(600);
  chk(g0 && !g0.vis, '3D: pažymėtas (ne judinimo režime) baldas – rankenėlės nėra', JSON.stringify(g0));
  const g1 = await pg.evaluate((id) => {
    const A = N.App, v = A.v3, it = A.p.items.find((q) => q.id === id);
    N.MoveMode.on(A.sel);
    v.orbit.target.set(it.x / 100, 0, it.y / 100); v.orbit.radius = 9; v.orbit.phi = 0.8; v.orbit.theta = 0.5; v._applyOrbit(); v.dirty = true;
    v._gzUpdate();
    const g = v._gz; if (!g || !g.visible) return { vis: false };
    g.updateMatrixWorld(true); v.cam.updateMatrixWorld(true);
    const r = v.renderer.domElement.getBoundingClientRect();
    const fo = (v.frame && v.frame()) || { dx: 0, dy: 0 }; // kritikas 2 (16): 2D langelio poslinkis
    const S = (p) => { const q = p.clone().project(v.cam); return [r.left + (q.x + 1) / 2 * r.width + fo.dx, r.top + (1 - q.y) / 2 * r.height + fo.dy]; };
    const c = g.position.clone(), sc = g.scale.x, a = S(c.clone().add(new THREE.Vector3(0.45 * sc, 0, 0))), b = S(c.clone().add(new THREE.Vector3(0.75 * sc, 0, 0)));
    const el = document.elementFromPoint(a[0], a[1]);
    return { vis: true, a, b, on: el === v.renderer.domElement, el: el && (el.tagName + '#' + el.id + ' ' + (el.closest('[id]') || {}).id), cv: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], x: it.x, y: it.y, hit: v._gzHit({ clientX: a[0], clientY: a[1] }) };
  }, id3);
  chk(g1.vis && g1.on && g1.hit && g1.hit.axis === 'x', '3D: judinimo režime – rankenėlė (rodyklė X paspaudžiama)', JSON.stringify(g1));
  if (g1.vis && g1.on) {
    const u7 = await undoN(), dx = g1.b[0] - g1.a[0], dy = g1.b[1] - g1.a[1];
    await pg.mouse.move(g1.a[0], g1.a[1]); await pg.mouse.down();
    await pg.mouse.move(g1.a[0] + dx, g1.a[1] + dy, { steps: 5 }); await pg.mouse.move(g1.a[0] + dx * 2, g1.a[1] + dy * 2, { steps: 5 }); await pg.mouse.up(); await wait(600);
    const q = (await pos([id3]))[0];
    chk(q[0] > g1.x + 20 && q[1] === g1.y && (await undoN()) === u7 + 1, '3D: tempiant X rodyklę baldas juda tik X kryptimi, vienas atšaukimas', JSON.stringify({ was: [g1.x, g1.y], now: q }));
    const vis2 = await pg.evaluate(() => !!(N.App.v3._gz && N.App.v3._gz.visible));
    chk(vis2, '3D: po tempimo rankenėlė lieka (judinimo režimas tęsiasi)');
    await pg.screenshot({ path: path.join(REP, 'kelios-pazymos-3d-rankenele.png') });
    await pg.keyboard.press('Escape'); await wait(300);
    chk(!(await pg.evaluate(() => !!(N.App.v3._gz && N.App.v3._gz.visible))), '3D: Esc – rankenėlė dingsta');
  }

  chk(errs.length === 0, 'naršyklėje klaidų nėra', errs.slice(0, 4).join(' | '));
  console.log(`KELIOS PAZYMOS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
