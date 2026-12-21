// P „VISKAS NAMUOSE / Architektūra“: namų liftas kaip konstrukcija per kelis aukštus – FABLE daiktas „Namų liftas“ (fable-namu-liftas-2),
// skydelyje „Per visus aukštus“ (it.liftTo), angos perdangose (N.Lift.holes; plotas mažėja), 3D šachta kiekviename aukšte ir kiaurymė perdangose,
// sąmata (liftas vieną kartą + šachtos eilutės), ėjimas (šachta – kliūtis visuose aukštuose), plane – šachtos kontūras viršutiniuose aukštuose.
// Paleidimas: node tests/p-arch-liftas.js   (paskutinė eilutė „ARCH-LIFTAS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const TYPES = { 'text/javascript': ['.js'], 'text/html': ['.html'], 'text/css': ['.css'], 'application/json': ['.json'], 'image/svg+xml': ['.svg'], 'image/png': ['.png'], 'image/jpeg': ['.jpg'] };
const ctype = (p) => Object.keys(TYPES).find((k) => TYPES[k].includes(path.extname(p))) || 'application/octet-stream';
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': ctype(p) }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
const settle = async (pg) => { await pg.waitForTimeout(1200); await pg.waitForFunction(() => N.App.v3 && !N.App.v3._busy, null, { timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(300); };

async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('miesto-3'));
  await settle(pg);

  // 1) vieta: taškas, kuris visuose aukštuose patalpoje ir ≥ 110 cm nuo sienų, ne laiptuose; liftas dedamas 1 aukšte
  const r1 = await pg.evaluate(() => {
    const A = N.App, p = A.p, G = N.G, lv = p.levels.map((l) => l.idx).filter((i) => i >= 0).sort((a, b) => a - b);
    const all = lv.flatMap((li) => p.rooms.filter((r) => r.level === li && !N.isOutdoor(r)).flatMap((r) => r.pts)), bb = G.bbox(all);
    const st = p.items.filter((it) => N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs).map((it) => { const d = N.itemDims(it); return G.itemPts(it, d.w + 60, d.d + 60); });
    let best = null;
    for (let x = bb.x0 + 100; x < bb.x1 - 100; x += 20) for (let y = bb.y0 + 100; y < bb.y1 - 100; y += 20) {
      const q = [x, y];
      if (st.some((s) => G.inPoly(q, s))) continue;
      let m = 1e9, ok = true;
      for (const li of lv) {
        const g = N.levelGeom(p, li);
        if (!g.rooms.some((r) => !N.isOutdoor(r) && !(N.isVoid && N.isVoid(r)) && G.inPoly(q, r.pts))) { ok = false; break; }
        for (const w of g.walls) m = Math.min(m, G.proj(w.a, w.b, q).d);
        if (p.items.some((it) => it.level === li && !N.ITEMS[it.cat]?.stairs && G.dist([it.x, it.y], q) < 120)) { ok = false; break; }
      }
      if (ok && m > 115 && (!best || m > best.m)) best = { q, m };
    }
    if (!best) return { err: 'nėra vietos' };
    const room1 = p.rooms.find((r) => r.level === 1 && !N.isOutdoor(r) && G.inPoly(best.q, r.pts));
    const a1 = N.Core.areas.roomNetArea(p, room1), c0 = N.Core.derive(p).cost.total;
    const it = { id: N.uid('i'), level: 0, cat: 'fable-namu-liftas-2', x: best.q[0], y: best.q[1], rot: 0, color: '#b9bdc2' };
    p.items.push(it); A.commit();
    A.select({ kind: 'item', id: it.id }); A.renderPanel();
    const btn = document.querySelector('[data-lift="all"]');
    const offer = !!btn && /Per visus aukštus/.test(btn.textContent);
    if (btn) btn.click();
    return { id: it.id, q: best.q, m: best.m, levels: lv, offer, liftTo: it.liftTo, room1: room1.id, a1, c0 };
  });
  chk(!r1.err && r1.offer, 'padėjus liftą skydelyje siūloma „Per visus aukštus“', JSON.stringify(r1));
  chk(r1.liftTo === Math.max(...r1.levels), 'paspaudus – liftas aptarnauja visus aukštus (liftTo = viršutinis)', r1.liftTo);
  await settle(pg);

  // 2) angos perdangose ir plotas
  const r2 = await pg.evaluate(([id, room1, a1]) => {
    const p = N.App.p, it = p.items.find((q) => q.id === id);
    const holes = p.levels.map((l) => [l.idx, N.Lift.holes(p, l.idx).length]);
    const r = p.rooms.find((q) => q.id === room1), a1b = N.Core.areas.roomNetArea(p, r), dm = N.itemDims(it);
    return { holes, a1, a1b, foot: ((dm.w + 20) * (dm.d + 20)) / 1e4 };
  }, [r1.id, r1.room1, r1.a1]);
  chk(r2.holes.filter((h) => h[0] > 0).every((h) => h[1] === 1) && r2.holes.filter((h) => h[0] <= 0).every((h) => h[1] === 0), 'perdangose virš 1 a. – po vieną lifto angą', JSON.stringify(r2.holes));
  chk(Math.abs(r2.a1 - r2.a1b - r2.foot) < 0.05, '2 a. patalpos plotas sumažėjo šachtos plotu', JSON.stringify(r2));

  // 3) sąmata: liftas vieną kartą, šachtos eilutės
  const r3 = await pg.evaluate(([id]) => {
    const D = N.Core.derive(N.App.p), L = D.cost.lines;
    const lift = L.filter((l) => /^NAM-LIF/.test(l.id));
    const shaft = L.filter((l) => /Lifto/.test(l.name || '') && l.b && (l.b.el || []).some((e) => e.k === 'item' && e.id === id));
    return { lift: lift.map((l) => l.id + '×' + l.qty), shaft: shaft.map((l) => l.id + ' ' + l.name + ' ' + l.qty), total: D.cost.total };
  }, [r1.id]);
  chk(r3.lift.length === 1 && /×1$/.test(r3.lift[0]), 'sąmatoje liftas – vieną kartą (1 vnt.)', JSON.stringify(r3.lift));
  chk(r3.shaft.length >= 2 && r3.shaft.some((s) => /šachtos sienos/.test(s)), 'sąmatoje – lifto šachtos sienos ir angos perdangose', JSON.stringify(r3.shaft));
  chk(r3.total > r1.c0, 'kaina padidėjo', r1.c0 + ' → ' + r3.total);

  // 4) 3D: šachta kiekviename aukšte; vertikalus spindulys per lifto centrą pereina perdangas, šalia – ne
  const r4 = await pg.evaluate(([id, q]) => {
    const T = window.THREE, v = N.App.v3, p = N.App.p;
    let shafts = 0; v.root.traverse((m) => { if (m.userData && m.userData.part === 'liftshaft') shafts++; });
    const slabs = []; v.root.traverse((m) => { if (m.isMesh && m.userData && /^(slab|floor)$/.test(m.userData.part || '')) slabs.push(m); });
    const top = Math.max(...p.levels.map((l) => l.idx)), z = (N.levelZ(p, top) + 150) / 100;
    const down = (x, y) => { const h = new T.Raycaster(new T.Vector3(x / 100, z, y / 100), new T.Vector3(0, -1, 0), 0, 30).intersectObjects(slabs, false)[0]; return h ? +(z - h.distance).toFixed(2) : null; };
    return { shafts, zTop: N.levelZ(p, top) / 100, z1: N.levelZ(p, 1) / 100, at: down(q[0], q[1]), near: down(q[0] + 150, q[1]) };
  }, [r1.id, r1.q]);
  chk(r4.shafts === r1.levels.length, '3D: šachta kiekviename aukšte (' + r1.levels.length + ')', JSON.stringify(r4));
  chk(r4.at != null && r4.at < r4.z1 - 0.1, '3D: per lifto centrą spindulys žemyn praeina visas perdangas', JSON.stringify(r4));
  chk(r4.near != null && Math.abs(r4.near - r4.zTop) < 0.05, '3D: šalia šachtos – viršutinio aukšto grindys', JSON.stringify(r4));

  // 5) ėjimas: šachta – kliūtis kiekviename aukšte
  const r5 = await pg.evaluate(([q, lv]) => { const v = N.App.v3; return lv.map((li) => { const c = v._collide(q[0] + 5, q[1] + 5, li); return Math.round(Math.hypot(c[0] - q[0] - 5, c[1] - q[1] - 5)); }); }, [r1.q, r1.levels]);
  chk(r5.every((d) => d > 40), 'ėjimas: į šachtą neįeinama nė viename aukšte (išstumiama > 40 cm)', JSON.stringify(r5));

  // 6) plane – šachtos kontūras 2 aukšte; „Tik šiame aukšte“ – angos dingsta
  const r6 = await pg.evaluate(([id]) => {
    const A = N.App, p = A.p; A.setLevel ? A.setLevel(1) : (A.level = 1); A.plan.li = 1; A.plan.render();
    const sym = document.querySelectorAll('.liftshaft').length;
    const it = p.items.find((q) => q.id === id); delete it.liftTo; A.commit();
    return { sym, holes: N.Lift.holes(p, 1).length };
  }, [r1.id]);
  chk(r6.sym >= 1, 'plane (2 a.) – lifto šachtos kontūras', r6.sym);
  chk(r6.holes === 0, '„Tik šiame aukšte“ – angų perdangose nebėra', r6.holes);

  chk(!errs.length, '0 klaidų', errs.slice(0, 3).join(' | '));
  console.log('ARCH-LIFTAS: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
}
run().catch((e) => { console.error(e); srv.close(); process.exit(1); });
