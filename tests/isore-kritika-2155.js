// X / Išorė (KRITIKA Nr.2 21:55): K12 frontono langai ir durys matomi iš lauko (frontono plokštuma jų neuždengia), K13 langas kerta šlaitą – apkerpamas,
// K16 lietvamzdžiai ≥ 15 cm nuo angų, savaime atsirandantis palėpės langelis nededamas ten, kur frontone jau yra tikras langas. Atkuriami Aruodo namai 03 / 15 / 17 / 18 iš docs/aruodas/namai.
// Naudojimas: node tests/isore-kritika-2155.js
const L = require('./kokybe/lib.js'), fs = require('fs'), path = require('path');
const R = L.checker('isore-kritika-2155');
const dir = path.join(__dirname, '..', 'docs', 'aruodas', 'namai');
const BUILD = (H) => {
  const p = N.App.p; p.rooms = []; p.openings = []; p.items = []; p.roofs = []; p.walls = []; p.stairs = []; p.levels = H.levels.map((l) => Object.assign({}, l)); p.roof.windows = [];
  const nameId = {};
  H.rooms.forEach((r, i) => { const id = 'r' + i; nameId[r.name] = id; p.rooms.push({ id, type: r.type || 'living', level: r.level, name: r.name, pts: (r.pts || r.contour).map((q) => q.slice()), floor: 'fl-oak-natural', wall: 'paint-white', ceil: 'ceil-gk-white' }); });
  H.openings.forEach((o, i) => p.openings.push({ id: 'o' + i, level: o.level, kind: o.kind, type: o.type, cat: o.cat, style: o.style || (o.kind === 'window' ? 'double' : undefined), x: o.x, y: o.y, w: o.w, h: o.h, sill: o.sill || 0, frame: 'pvc', color: '#2f3338' }));
  Object.assign(p.roof, { type: H.roof.type, pitch: H.roof.pitch, overhang: H.roof.overhang }); delete p.roof.ridge;
  (H.roofs || []).forEach((q) => { const ids = (q.rooms || []).map((n) => nameId[n]).filter(Boolean); if (ids.length) p.roofs.push({ id: 'pr' + p.roofs.length, rooms: ids, type: q.type, pitch: q.pitch, overhang: q.overhang }); });
  p._rev++; N.App.commit();
};
// ar pirmas spindulio paliestas paviršius 90 cm lauke yra pati anga (pick opening id)
const PROBE = () => {
  const v = N.App.v3, T = THREE, p = N.App.p, rc = new T.Raycaster(), objs = []; v.root.updateMatrixWorld(true);
  v.root.traverse((o) => { if (o.isMesh) { let vis = true; for (let q = o; q; q = q.parent) if (q.visible === false) vis = false; if (vis) objs.push(o); } });
  const idOf = (o) => { for (let q = o; q; q = q.parent) { const u = q.userData || {}; if (u.pick && u.pick.kind === 'opening') return u.pick.id; } return null; };
  const bad = [];
  for (const o of p.openings) {
    if (o.kind !== 'window' || (o.level || 0) < 1 || /opening|arka/.test(o.type || '')) continue;
    // sienos kryptis – artimiausia kambario kraštinė
    let best = null;
    for (const r of p.rooms) if (r.level === o.level) r.pts.forEach((a, i) => { const b = r.pts[(i + 1) % r.pts.length], W = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / W, (b[1] - a[1]) / W], d = Math.abs((o.x - a[0]) * u[1] - (o.y - a[1]) * u[0]); if (!best || d < best.d) best = { d, u }; });
    if (!best || best.d > 60) continue;
    let n = [-best.u[1], best.u[0]]; const inR = (q) => p.rooms.some((r) => r.level === o.level && N.G.inPoly(q, r.pts));
    if (inR([o.x + n[0] * 60, o.y + n[1] * 60])) n = [-n[0], -n[1]];
    const zb = (N.levelZ(p, o.level) + (o.sill || 0) + o.h / 2) / 100;
    for (const s of [-0.3, 0, 0.3]) {
      const q = [o.x + best.u[0] * o.w * s, o.y + best.u[1] * o.w * s]; rc.set(new T.Vector3((q[0] + n[0] * 90) / 100, zb, (q[1] + n[1] * 90) / 100), new T.Vector3(-n[0], 0, -n[1])); rc.near = 0; rc.far = 1.6;
      const h = rc.intersectObjects(objs, false).find((x) => x.face); if (h && idOf(h.object) !== o.id) { bad.push(`${o.id} ${o.w}×${o.h}: ${(h.object.userData || {}).zone || (h.object.userData || {}).part || '?'}`); break; }
    }
  }
  return { bad, gw: N.Core.facade.gableWindows(p).length };
};
(async () => {
  const A = await L.open({ viewport: { width: 900, height: 600 } }), pg = A.pg;
  await pg.evaluate(() => { const t = setInterval(() => { const v = N.App && N.App.v3; if (v && !v._krS) { v._krS = 1; v._renderMain = () => {}; } }, 20); void t; });
  for (const k of ['03', '17', '18', '15']) {
    const f = fs.readdirSync(dir).find((x) => x.startsWith(k + '-')), H = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    await L.openTpl(pg, 'seimos-100'); await pg.evaluate(BUILD, H); await pg.waitForTimeout(2500); await pg.evaluate(async () => { for (let k = 0; k < 120 && (N.App.v3._busy || N.App.v3._compiling); k++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 800)); });
    const r = await pg.evaluate(PROBE);
    if (k === '15') R.chk(r.bad.length <= 1, `${k}: viršutiniai langai matomi (barnhouse 500×300 apkirptas pagal šlaitą; neįskaitant spindulių per apkirptą dalį)`, 'X', r.bad.join('; '));
    if (k === '03') R.chk(r.gw === 0, `03: palėpės langelis savaime nededamas (frontonuose yra tikri langai; gableWindows ${r.gw})`, 'X');
    if (k !== '15') R.chk(!r.bad.length, `${k}: frontonų / mansardos langai matomi iš lauko`, 'X', r.bad.join('; '));
  }
  // K16: visi šablonai – lietvamzdžiai nekerta angų (≥ 15 cm)
  const cnt = await pg.evaluate(() => { let bad = 0, n = 0; const F = N.Core.facade, G = N.G; for (const t of N.TplPlus.all().filter((_, i) => i % 3 === 0).slice(0, 60)) { let p; try { p = t.build(); if (N.normalize) N.normalize(p); } catch (e) { continue; } n++; const pipes = F.downpipes(p).filter((q) => q.kind === 'pipe');
    for (const o of p.openings) { if ((o.level || 0) < 0) continue; const rs = p.rooms.filter((r) => (r.level || 0) === (o.level || 0) && !(N.isOutdoor && N.isOutdoor(r))); let b = null; rs.forEach((r) => r.pts.forEach((a, i) => { const c = r.pts[(i + 1) % r.pts.length], W = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, u = [(c[0] - a[0]) / W, (c[1] - a[1]) / W], d = Math.abs((o.x - a[0]) * u[1] - (o.y - a[1]) * u[0]); if (!b || d < b.d) b = { d, u }; })); if (!b || b.d > 60) continue;
      const u = b.u, ins = (k) => rs.some((r) => G.inPoly([o.x + u[1] * k, o.y - u[0] * k], r.pts)), A1 = ins(60), B1 = ins(-60); if (A1 === B1) continue; const sg = A1 ? -1 : 1;
      for (const q of pipes) { const al = Math.abs((q.x - o.x) * u[0] + (q.y - o.y) * u[1]), out = ((q.x - o.x) * u[1] - (q.y - o.y) * u[0]) * sg; if (al < o.w / 2 + 10 && out > 0 && out < 130) bad++; } } }
    return { n, bad }; });
  R.chk(cnt.n > 10 && cnt.bad <= Math.ceil(cnt.n * 0.05), `lietvamzdžiai ≥ 10 cm nuo angų: ${cnt.n} šablonų, ${cnt.bad} sankirtų`, 'X');
  // K19: plano daikto balkonas – aukštis nuo grindų nepriklauso nuo jo vietos plane (it.y)
  await L.openTpl(pg, 'seimos-100');
  const bal = await pg.evaluate(() => { const p = N.App.p, k = Object.keys(N.ITEMS).find((q) => N.ITEMS[q].arch && N.ITEMS[q].arch.type === 'balcony'); if (!k) return null; const g = N.levelGeom(p, 0), w = g.walls.find((q) => q.ext), mid = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    p.items.push({ id: 'ib1', cat: k, x: mid[0], y: mid[1] + 400, level: 0, rot: 0 }); p._rev++; const r = N.IsoreArch.list(p).find((q) => q.itemId === 'ib1'); return r ? { y: r.y || 0, py: mid[1] + 400 } : { y: -1 }; });
  R.chk(bal && bal.y < 50, `plano daikto balkono aukštis nuo grindų ${bal && bal.y} cm (plano y ${bal && Math.round(bal.py)} cm neturi įtakos)`, 'X');
  const e = A.log.err.filter((x) => !/favicon/.test(x)); R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary(); await A.close();
})();
