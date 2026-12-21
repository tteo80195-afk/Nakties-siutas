// P (regresija 2026-12-21, sraigtiniai „įstrigdavo“ 1,94 m): kiekvieno tipo laiptais (tiesūs, L, U, sraigtiniai) – paieška platyn
// per tikrą ėjimo kodą (_collide, _floorAt su ref = dabartinis aukštis – kaip _walkTry) nuo laiptų apačios iki kito aukšto grindų ir atgal.
// Šablonai: dviaukstis-180 (tiesūs, sraigtiniai), miesto-3 (sukrauti U ir sraigtiniai per 3 aukštus), su-rusiu (į rūsį). L – Kokybės kokybe-vaikscioti (4).
// Pasukamos pakopos (2026-12-21): L ir U su pasukamomis pakopomis (stairs-l-winder, stairs-u-winder) – dviaukstis-180 laiptai pakeičiami,
// ilgis pagal aukštį (N.stairFit), vieta – N.stairPlace; tikrinama: išdėstymas (siauriausias galas ≥ 10 cm), anga viršutinėje perdangoje
// (3D: spindulys žemyn per pakopas nekerta perdangos), tuščias L kampas – ne laiptai, 3D pakopų aukščiai = ėjimo aukščiai, užlipama ir nulipama.
// Paleidimas: node tests/p-laiptai-tipai.js   (paskutinė eilutė „LAIPTAI-TIPAI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const TYPES = { 'text/javascript': ['.js'], 'text/html': ['.html'], 'text/css': ['.css'], 'application/json': ['.json'], 'image/svg+xml': ['.svg'], 'image/png': ['.png'], 'image/jpeg': ['.jpg'] };
const ctype = (p) => Object.keys(TYPES).find((k) => TYPES[k].includes(path.extname(p))) || 'application/octet-stream';
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': ctype(p) }); s.end(d); }); }).listen(0, run);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
const PAGE = () => {
  const v = N.App.v3, p = N.App.p, G = N.G, w = v.walk;
  const it = p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && N.getLevel(p, i.level + 1));
  if (!it) return { err: 'nėra laiptų' };
  const li = it.level, z1 = N.levelZ(p, li + 1) / 100, z0 = N.levelZ(p, li) / 100;
  w.x = -9999; w.y = -9999; // figūra toli – paieška nepriklauso nuo jos (pasenusio) aukščio
  const dm = N.itemDims(it), pts = G.itemPts(it, dm.w, dm.d), bb = G.bbox(pts);
  let start = null;
  for (let x = bb.x0 + 10; x <= bb.x1 - 10; x += 8) for (let y = bb.y0 + 10; y <= bb.y1 - 10; y += 8) { if (!G.inPoly([x, y], pts) || !v._onStairs(x, y, li)) continue; const c = v._collide(x, y, li); if (Math.hypot(c[0] - x, c[1] - y) > 1) continue; const f = v._floorAt(x, y, li); if (f.level !== li) continue; if (!start || f.y < start.y0 - 1e-4) start = { x, y, y0: f.y }; }
  if (!start) return { err: 'nerasta laiptų apačia' };
  const reg = { x0: bb.x0 - 160, x1: bb.x1 + 160, y0: bb.y0 - 160, y1: bb.y1 + 160 };
  const search = (from, goalL, goalZ) => {
    const key = (s) => Math.round(s.x / 8) + ',' + Math.round(s.y / 8) + ',' + s.l; const Q = [from], seen = new Set([key(from)]); let maxY = -9, minY = 99;
    for (let qi = 0; qi < Q.length && qi < 40000; qi++) {
      const s = Q[qi]; maxY = Math.max(maxY, s.fy); minY = Math.min(minY, s.fy);
      if (s.l === goalL && Math.abs(s.fy - goalZ) < 0.02 && !v._onStairs(s.x, s.y, s.l)) return { ok: true, end: s };
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, nx = s.x + Math.cos(a) * 8, ny = s.y + Math.sin(a) * 8; if (nx < reg.x0 || nx > reg.x1 || ny < reg.y0 || ny > reg.y1) continue; const c = v._collide(nx, ny, s.l), f = v._floorAt(c[0], c[1], s.l, s.fy); /* kaip judant: ref = dabartinis aukštis */ if (f.y - s.fy >= 0.6 || Math.hypot(c[0] - s.x, c[1] - s.y) < 2) continue; const t = { x: c[0], y: c[1], l: f.level, fy: f.y }, kk = key(t); if (seen.has(kk)) continue; seen.add(kk); Q.push(t); }
    }
    return { ok: false, maxY: +maxY.toFixed(2), minY: +minY.toFixed(2), n: Q.length };
  };
  const up = search({ x: start.x, y: start.y, l: li, fy: start.y0 }, li + 1, z1);
  const dn = up.ok ? search(up.end, li, z0) : { ok: false, skip: true };
  return { up: { ok: up.ok, maxY: up.maxY }, dn: { ok: dn.ok, minY: dn.minY }, cat: it.cat, start: [Math.round(start.x), Math.round(start.y), +start.y0.toFixed(2)] };
};
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  for (const [tpl, cat] of [['dviaukstis-180', 'stairs-straight'], ['dviaukstis-180', 'stairs-spiral'], ['su-rusiu', null], ['miesto-3', null], ['miesto-3', 'stairs-spiral'], ['g-15-0-1-2', null]]) {
    await pg.evaluate((id) => N.App.newFromTemplate(id), tpl);
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && N.App.v3.wd.get(0) && !N.App.v3._busy, null, { timeout: 60000 }).catch(() => {});
    if (cat) { await pg.evaluate((cat) => { const p = N.App.p; p.items.filter((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs).forEach((i) => { i.cat = cat; }); N.App.commit(); }, cat); await pg.waitForTimeout(1500); await pg.waitForFunction(() => !N.App.v3._busy, null, { timeout: 60000 }).catch(() => {}); }
    await pg.evaluate(() => N.App.setCamType('third')); await pg.waitForTimeout(400);
    const r = await pg.evaluate(PAGE);
    chk(!r.err && r.up.ok && r.dn.ok, `${tpl} ${r.cat || cat}: užlipama aukštyn ir nulipama žemyn`, JSON.stringify(r));
  }
  // pasukamos pakopos: L ir U
  for (const cat of ['stairs-l-winder', 'stairs-u-winder']) {
    await pg.evaluate(() => N.App.setCamType('orbit')).catch(() => {});
    await pg.evaluate((id) => N.App.newFromTemplate(id), 'dviaukstis-180');
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && N.App.v3.wd.get(0) && !N.App.v3._busy, null, { timeout: 60000 }).catch(() => {});
    const pl = await pg.evaluate((cat) => {
      const p = N.App.p, it = p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && N.getLevel(p, i.level + 1));
      const d0 = N.itemDims(it).d;
      it.cat = cat; it.w = N.ITEMS[cat].w; it.d = N.stairFit(it, p).d;
      const r = N.stairPlace(p, it.level, it, [it.x, it.y], it.rot);
      Object.assign(it, { x: r.x, y: r.y, rot: r.rot, d: r.d });
      N.App.commit();
      const g = N.stairGeom(it, p);
      return { d0, d: it.d, w: it.w, clash: N.stairClash(p, it).bad, g: { n: g.n, h: g.h, b: g.b, ok: g.ok, winder: g.winder } };
    }, cat);
    chk(pl.clash === 0 && pl.g.ok && pl.g.winder && pl.g.winder.ok && pl.g.winder.narrow >= 10 && pl.d < pl.d0, `${cat}: telpa (be susikirtimų), normos tenkinamos, siauriausias galas ≥ 10 cm, trumpesni už tiesius`, JSON.stringify(pl));
    await pg.waitForTimeout(1500); await pg.waitForFunction(() => !N.App.v3._busy, null, { timeout: 60000 }).catch(() => {});
    const geo = await pg.evaluate(() => {
      const p = N.App.p, v = N.App.v3, G = N.G, T = window.THREE, it = p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs), li = it.level;
      const Wl = N.stairWinderOf(it, p), a = ((it.rot || 0) * Math.PI) / 180, W = (q) => { const r = G.rot(q, a); return [r[0] + it.x, r[1] + it.y]; };
      const z0 = N.levelZ(p, li) / 100, z1 = N.levelZ(p, li + 1) / 100, n = Wl.n, rise = z1 - z0;
      // anga: spindulys žemyn per kiekvienos pakopos vidurį nekerta viršutinės perdangos / grindų
      const slabs = []; v.ctx.root.traverse((o) => { if (o.isMesh && o.userData && o.userData.level === li + 1 && (o.userData.part === 'slab' || o.userData.part === 'floor')) slabs.push(o); });
      const rc = new T.Raycaster(); let holeBad = 0, tested = 0, hBad = [];
      Wl.treads.forEach((P, j) => {
        const c = G.centroid(P), q = W(c);
        if (j < n - 2) { rc.set(new T.Vector3(q[0] / 100, z1 + 1, q[1] / 100), new T.Vector3(0, -1, 0)); rc.far = 1.2; tested++; if (rc.intersectObjects(slabs, false).length) holeBad++; }
        // ėjimo aukštis pakopoje = 3D pakopos viršus ((j + 1)·h)
        const y = v.treadY(q[0], q[1], li), want = z0 + ((j + 1) * rise) / n;
        if (Math.abs(y - want) > 0.005) hBad.push([j, +y.toFixed(3), +want.toFixed(3)]);
      });
      // L: tuščias kampas (už vidinio kampo) – ne laiptai
      let notch = null;
      if (Wl.kind === 'Lw') { const c = Wl.inner[1], q = W([c[0] + 30, c[1] + 30]); notch = v._onStairs(q[0], q[1], li); }
      // 3D pakopų tinkleliai: tiek, kiek pakopų
      let meshes = 0; v.ctx.root.traverse((o) => { if (o.isMesh && o.userData && o.userData.pick && o.userData.pick.id === it.id) meshes++; });
      return { tested, holeBad, hBad: hBad.slice(0, 4), notch, n, slabs: slabs.length, meshes };
    });
    chk(geo.slabs > 0 && geo.tested > 5 && geo.holeBad === 0, `${cat}: anga viršutinėje perdangoje atitinka pėdsaką`, JSON.stringify(geo));
    chk(!geo.hBad.length && geo.notch !== true, `${cat}: ėjimo aukštis = pakopos aukštis kiekvienoje pakopoje${geo.notch === false ? ', tuščias L kampas – ne laiptai' : ''}`, JSON.stringify(geo));
    await pg.evaluate(() => N.App.setCamType('third')); await pg.waitForTimeout(400);
    const r = await pg.evaluate(PAGE);
    chk(!r.err && r.up.ok && r.dn.ok, `dviaukstis-180 ${cat}: užlipama aukštyn (0→1) ir nulipama žemyn (1→0)`, JSON.stringify(r));
  }
  chk(!errs.length, '0 klaidų', errs.slice(0, 3).join(' | '));
  console.log('LAIPTAI-TIPAI: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
}
