/* KOKYBĖ 2: veikėjas name (KELIONE 7; kritika V1, V2, V3, J2, J5).
   Naudoja tikrą vaikščiojimo kodą (N.App.v3._walkTry / _collide / _floorAt / _applyWalkCam / walkTo / _pathStep), be pelės.
   (1) Sienos su durimis nekiaurios: 50 cm už durų krašto bandoma eiti statmenai per sieną – veikėjas turi likti savo pusėje (V1).
   (2) Pro kiekvienas ≥ 70 cm duris praeinama (abiem kryptimis).
   (3) Trečiu asmeniu veikėjas visada ekrane: kiekvieno kambario centre 8 kryptys – galva ar liemuo kadre ir neuždengti
       nepermatomos geometrijos (spindulys kamera → veikėjas) (V2, J2).
   (4) Laiptai: kiekvienas tipas (tiesūs, L, U, sraigtiniai, į rūsį) – nuo apačios randamas kelias į kitą aukštą ir atgal
       (paieška platyn per tikrą _collide/_floorAt, kelias nueinamas _walkTry), neužstringama;
       lipant trečio asmens kamera mato veikėją.
   (5) „Spustelėk ir eik“: iš kambario į gretimą (per duris) nueinama, aukštas nepasikeičia (V3).
   Greitai: 8 šablonai + L laiptai įstatyti (~2 min). Visi: KOKYBE_VISI=1 (kas 3-ias šablonas, ~15 min). */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-vaikscioti');
const QUICK_TPL = ['jaukus-80', 'dviaukstis-180', 'klasika-mansarda', 'su-rusiu', 'miesto-3', 'inf-ma-0r-1m-02', 'su-garazu-180', 'seimos-100'];
const ONLY_STAIRS = process.env.KOKYBE_LAIPTAI === '1';
if (L.GREITAI) QUICK_TPL.splice(3);

/* (1) + (2) – sienos ir durys */
const WALLS = () => {
  const v = N.App.v3, p = N.App.p, G = N.G, w = v.walk, out = { through: [], door: [], tried: 0, doors: 0 };
  const put = (x, y, li) => { w.x = x; w.y = y; w.level = li; w.path = null; const f = v._floorAt(x, y, li); w.fy = f.y; w.tfy = f.y; };
  const walk = (to, n) => { for (let i = 0; i < n; i++) { const dx = to[0] - w.x, dy = to[1] - w.y, d = Math.hypot(dx, dy); if (d < 2) break; const s = Math.min(5, d); v._walkTry(w.x + dx / d * s, w.y + dy / d * s); w.fy = w.tfy; } };
  for (const l of p.levels) {
    const li = l.idx, g = N.levelGeom(p, li);
    for (const wl of g.walls) {
      if (wl.kind === 'fence') continue;
      const Lw = G.dist(wl.a, wl.b); if (Lw < 120) continue;
      const u = [(wl.b[0] - wl.a[0]) / Lw, (wl.b[1] - wl.a[1]) / Lw], n = [-u[1], u[0]], t = wl.t || 10;
      const ops = g.openings.filter((at) => at.wall === wl);
      const doors = ops.filter((at) => at.o.kind === 'door');
      const sd = (q) => (q[0] - wl.a[0]) * n[0] + (q[1] - wl.a[1]) * n[1];
      const at2 = (s, k) => [wl.a[0] + u[0] * s + n[0] * k, wl.a[1] + u[1] * s + n[1] * k];
      for (const dr of doors) {
        const hw = (dr.o.w || 90) / 2;
        // (1) šalia durų – 50 cm už krašto (abiejose pusėse), ne kitoje angoje
        for (const s of [dr.along - hw - 50, dr.along + hw + 50]) {
          if (s < 40 || s > Lw - 40 || ops.some((o) => Math.abs(o.along - s) < (o.o.w || 90) / 2 + 15)) continue;
          for (const side of [1, -1]) {
            const k = side * (t / 2 + 35), a = at2(s, k), b = at2(s, -k);
            const c = v._collide(a[0], a[1], li);
            if (Math.hypot(c[0] - a[0], c[1] - a[1]) > 1) continue; // pradžia prie kitos sienos (kampas, T) – praleidžiama
            put(a[0], a[1], li); out.tried++;
            walk(b, 40);
            if (Math.sign(sd([w.x, w.y])) !== Math.sign(k) && Math.abs(sd([w.x, w.y])) > t / 2) out.through.push(`${li}: siena ${Math.round(Lw)} cm, durys ${dr.o.w || 90} cm, ${Math.round(Math.abs(s - dr.along) - hw)} cm nuo durų`);
          }
        }
        // (2) pro duris
        if ((dr.o.w || 90) >= 70 && !(dr.o.secret || dr.o.type === 'secret' || /secret/.test(dr.o.type || ''))) {
          for (const side of [1, -1]) {
            const k = side * (t / 2 + 45), a = at2(dr.along, k), b = at2(dr.along, -k);
            const c = v._collide(a[0], a[1], li); if (Math.hypot(c[0] - a[0], c[1] - a[1]) > 1) continue;
            put(a[0], a[1], li); out.doors++;
            /* P fa39aec4: uždaryti garažo vartai nepraeinami – kaip žmogus, atidarome (E → v._openDoors) */ const gar = N.Arch && N.Arch.isGarageDoor && N.Arch.isGarageDoor(dr.o); if (gar) { v._openDoors = v._openDoors || new Set(); v._openDoors.add(dr.o.id); }
            walk(b, 40);
            if (gar) v._openDoors.delete(dr.o.id);
            if (Math.sign(sd([w.x, w.y])) === Math.sign(k) || w.level !== li) out.door.push(`${li}: durys ${dr.o.w || 90} cm ties ${Math.round(dr.along)} cm (${side > 0 ? 'į vieną' : 'į kitą'} pusę) – liko ${Math.round(Math.hypot(w.x - b[0], w.y - b[1]))} cm`);
          }
        }
      }
    }
  }
  return out;
};

/* (3) matomumas trečiu asmeniu; grąžina { bad: [...], n } – kviečiama po to, kai kamera pastatyta kambaryje */
const VIS = () => {
  const v = N.App.v3, T = THREE, w = v.walk, H = v.userHeight / 100;
  const vis = (o) => { for (let x = o; x; x = x.parent) if (x.visible === false) return false; return true; };
  const objs = [];
  v.root.traverse((m) => { if (m.isMesh && vis(m) && !m.userData.fig) { const mt = Array.isArray(m.material) ? m.material[0] : m.material; if (mt && !(mt.transparent && mt.opacity < 0.5) && mt.visible !== false) objs.push(m); } });
  const rc = new T.Raycaster(), bad = [];
  for (let k = 0; k < 8; k++) {
    w.yaw = (k * Math.PI) / 4; w.pitch = -0.05;
    for (let s = 0; s < 40; s++) v._applyWalkCam(); /* kamera nusistovi (atsitraukia pamažu) – kaip vartotojui pasisukus ir palaukus */ v.cam.updateMatrixWorld(true);
    const cp = v.cam.position.clone();
    let seen = false;
    for (const hh of [0.88, 0.55]) {
      const q = new T.Vector3(w.x / 100, w.fy + H * hh, w.y / 100);
      const ndc = q.clone().project(v.cam);
      if (ndc.z > 1 || Math.abs(ndc.x) > 0.95 || Math.abs(ndc.y) > 0.95) continue;
      const dir = q.clone().sub(cp), d = dir.length();
      if (d < 0.05) continue;
      rc.set(cp, dir.normalize()); rc.far = d - 0.12; rc.near = 0.02;
      const h = rc.intersectObjects(objs, false).find((x) => vis(x.object));
      if (!h) { seen = true; break; }
    }
    if (!seen) bad.push(k * 45);
  }
  return bad;
};

(async () => {
  const t0 = Date.now();
  const A = await L.open();
  const all = await A.pg.evaluate(() => [...new Set(N.TEMPLATES.concat(N.TplPlus.all()).map((t) => t.id))]);
  const list = ONLY_STAIRS ? [] : L.VISI ? all.filter((_, i) => i % 3 === 0) : QUICK_TPL.filter((id) => all.includes(id));
  const agg = { through: [], door: [], vis: [], visN: 0, visB: 0, route: [], routeN: 0, routeB: 0, err: [], thrB: 0, doorB: 0 };
  let tried = 0, doors = 0;
  for (const id of list) {
    A.log.ctx = id; const e0 = A.log.err.length;
    await L.openTpl(A.pg, id);
    await A.pg.evaluate(() => N.App.setCamType('third')); await A.pg.waitForTimeout(300);
    const r = await A.pg.evaluate(WALLS);
    tried += r.tried; doors += r.doors; agg.thrB += r.through.length; agg.doorB += r.door.length;
    if (r.through.length) agg.through.push(`${id}: ${r.through.length}/${r.tried} (${r.through.slice(0, 2).join('; ')})`);
    if (r.door.length) agg.door.push(`${id}: ${r.door.length} (${r.door.slice(0, 2).join('; ')})`);
    // (3) matomumas kiekviename kambaryje
    const rooms = await A.pg.evaluate(() => N.App.p.rooms.filter((r) => !N.isOutdoor(r) && !N.isSpace(r) && r.pts.length >= 3 && N.G.absArea(r.pts) > 2e4).map((r) => { let c = N.G.centroid(r.pts); if (!N.G.inPoly(c, r.pts)) return null; c = N.App.v3._collide(c[0], c[1], r.level); return { id: r.id, n: r.name || r.type, li: r.level, c }; }).filter(Boolean));
    const bads = [];
    for (const rm of rooms) {
      await A.pg.evaluate((rm) => { const v = N.App.v3, w = v.walk; w.x = rm.c[0]; w.y = rm.c[1]; w.level = rm.li; w.path = null; const f = v._floorAt(w.x, w.y, rm.li); w.fy = f.y; w.tfy = f.y; v.dirty = true; }, rm);
      await A.pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const b = await A.pg.evaluate(VIS);
      agg.visN += 8;
      agg.visB += b.length;
      if (b.length) bads.push(`„${rm.n}“ (${rm.li}) ${b.length}/8`);
    }
    if (bads.length) agg.vis.push(`${id}: ${bads.slice(0, 4).join(', ')}${bads.length > 4 ? ' +' + (bads.length - 4) : ''}`);
    // (5) spustelėk ir eik – iš didžiausio kambario į kitus to paties aukšto kambarius (iki 4)
    const rt = await A.pg.evaluate(async (rooms) => {
      const v = N.App.v3, w = v.walk, out = [];
      const byL = {}; rooms.forEach((r) => (byL[r.li] = byL[r.li] || []).push(r));
      let n = 0;
      for (const li in byL) {
        const R = byL[li]; if (R.length < 2) continue;
        for (const to of R.slice(1, 5)) {
          const fr = R[0];
          w.x = fr.c[0]; w.y = fr.c[1]; w.level = +li; const f = v._floorAt(w.x, w.y, +li); w.fy = f.y; w.tfy = f.y;
          v.walkTo(to.c[0], to.c[1]); n++;
          for (let i = 0; i < 1200 && w.path; i++) { v._pathStep(0.05); w.fy = w.tfy; }
          const d = Math.hypot(w.x - to.c[0], w.y - to.c[1]);
          if (d > 40 || w.level !== +li) out.push(`${fr.n} → ${to.n} (${li}): liko ${Math.round(d)} cm${w.level !== +li ? ', aukštas ' + w.level : ''}`);
        }
      }
      return { n, out };
    }, rooms);
    agg.routeN += rt.n; agg.routeB += rt.out.length;
    if (rt.out.length) agg.route.push(`${id}: ${rt.out.length}/${rt.n} (${rt.out.slice(0, 2).join('; ')})`);
    A.log.err.slice(e0).forEach((x) => agg.err.push(x));
  }
  R.chk(!agg.through.length, `(1) sienos šalia durų nekiaurios: kiaurai ${agg.thrB}/${tried} (${(agg.thrB / Math.max(1, tried) * 100).toFixed(1)} %), ${agg.through.length} šablonuose`, 'P', agg.through.slice(0, 4).join(' | '));
  R.chk(!agg.door.length, `(2) pro duris praeinama: nepraeita ${agg.doorB}/${doors} (${(agg.doorB / Math.max(1, doors) * 100).toFixed(1)} %), ${agg.door.length} šablonuose`, 'P', agg.door.slice(0, 4).join(' | '));
  R.chk(!agg.vis.length, `(3) trečiu asmeniu veikėjas ekrane: nematomas ${agg.visB}/${agg.visN} kadrų (${(agg.visB / Math.max(1, agg.visN) * 100).toFixed(1)} %), ${agg.vis.length} šablonuose`, 'P', agg.vis.slice(0, 4).join(' | '));
  R.chk(!agg.route.length, `(5) „spustelėk ir eik“ į gretimą kambarį: nepavyko ${agg.routeB}/${agg.routeN} (${(agg.routeB / Math.max(1, agg.routeN) * 100).toFixed(1)} %), ${agg.route.length} šablonuose`, 'P', agg.route.slice(0, 4).join(' | '));

  // (4) laiptai: kiekvienas tipas
  const STAIRS = [['stairs-straight', 'dviaukstis-180'], ['stairs-l', 'dviaukstis-180'], ['stairs-u', 'miesto-3'], ['stairs-spiral', 'inf-ma-0r-1m-02'], ['stairs-straight', 'su-rusiu']];
  for (const [cat, tpl] of STAIRS) {
    A.log.ctx = cat + '@' + tpl; const e0 = A.log.err.length;
    await L.openTpl(A.pg, tpl);
    const ok = await A.pg.evaluate((cat) => {
      const p = N.App.p, it = p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && N.getLevel(p, i.level + 1));
      if (!it) return 'nėra laiptų tarp aukštų';
      if (it.cat !== cat) { it.cat = cat; N.App.commit(); }
      return '';
    }, cat);
    if (ok) { R.chk(false, `(4) ${cat} (${tpl}): ${ok}`, 'P'); continue; }
    await A.pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 30000 }).catch(() => {});
    await A.pg.evaluate(() => N.App.setCamType('third')); await A.pg.waitForTimeout(300);
    const r = await A.pg.evaluate((VIS_SRC) => {
      const VISf = eval('(' + VIS_SRC + ')');
      const v = N.App.v3, p = N.App.p, G = N.G, w = v.walk;
      const it = p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && N.getLevel(p, i.level + 1));
      const li = it.level, z0 = N.levelZ(p, li) / 100, z1 = N.levelZ(p, li + 1) / 100;
      const dm = N.itemDims(it), pts = G.itemPts(it, dm.w, dm.d), bb = G.bbox(pts);
      // apačia: žemiausias laiptų taškas, į kurį galima atsistoti
      let start = null;
      for (let x = bb.x0 + 10; x <= bb.x1 - 10; x += 8) for (let y = bb.y0 + 10; y <= bb.y1 - 10; y += 8) {
        if (!G.inPoly([x, y], pts) || !v._onStairs(x, y, li)) continue;
        const c = v._collide(x, y, li); if (Math.hypot(c[0] - x, c[1] - y) > 1) continue;
        const f = v._floorAt(x, y, li); if (f.level !== li) continue;
        if (!start || f.y < start.y - 1e-4) start = { x, y, y0: f.y };
      }
      if (!start) return { err: 'nerasta laiptų apačia' };
      const put = (x, y, l) => { w.x = x; w.y = y; w.level = l; w.path = null; const f = v._floorAt(x, y, l); w.fy = f.y; w.tfy = f.y; };
      // paieška platyn (8 cm žingsniai, 16 krypčių) per tikrą _collide / _floorAt su ta pačia 0,6 m pakopos taisykle;
      // rastas kelias po to nueinamas _walkTry – tikrinama, kad veikėjas tikrai atsiduria tikslo aukšte
      const reg = { x0: bb.x0 - 160, x1: bb.x1 + 160, y0: bb.y0 - 160, y1: bb.y1 + 160 };
      const search = (from, goalL, goalZ) => {
        const key = (s) => Math.round(s.x / 8) + ',' + Math.round(s.y / 8) + ',' + s.l;
        const Q = [from], prev = new Map([[key(from), null]]);
        for (let qi = 0; qi < Q.length && qi < 40000; qi++) {
          const s = Q[qi];
          if (s.l === goalL && Math.abs(s.fy - goalZ) < 0.02 && !v._onStairs(s.x, s.y, s.l)) { const path = []; for (let k = key(s); k; k = prev.get(k) && key(prev.get(k))) { const st = k === key(s) ? s : null; path.unshift(st || k); } return { s, prev, key }; }
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2, nx = s.x + Math.cos(a) * 8, ny = s.y + Math.sin(a) * 8;
            if (nx < reg.x0 || nx > reg.x1 || ny < reg.y0 || ny > reg.y1) continue;
            const c = v._collide(nx, ny, s.l), f = v._floorAt(c[0], c[1], s.l, s.fy); // ref = dabartinis aukštis, kaip _walkTry
            if (f.y - s.fy >= 0.6 || Math.hypot(c[0] - s.x, c[1] - s.y) < 2) continue;
            const t = { x: c[0], y: c[1], l: f.level, fy: f.y }, kk = key(t);
            if (prev.has(kk)) continue;
            prev.set(kk, s); Q.push(t);
          }
        }
        return null;
      };
      const play = (res) => { const pts = []; for (let s = res.s; s; s = res.prev.get(res.key(s))) pts.unshift(s); let vis = 0, visBad = 0; pts.forEach((q, i) => { if (i) { v._walkTry(q.x, q.y); w.fy = w.tfy; } if (i % 12 === 6) { vis++; if (VISf().length > 4) visBad++; } }); return { steps: pts.length, vis, visBad }; };
      const go = (goalL, goalZ) => {
        const res = search({ x: w.x, y: w.y, l: w.level, fy: w.fy }, goalL, goalZ);
        if (!res) return { ok: false, why: 'kelio nėra (įstringama)', at: [Math.round(w.x), Math.round(w.y), w.level, +w.fy.toFixed(2)] };
        const pl = play(res);
        const ok = w.level === goalL && Math.abs(w.fy - goalZ) < 0.03;
        return Object.assign({ ok, at: [Math.round(w.x), Math.round(w.y), w.level, +w.fy.toFixed(2)] }, pl, ok ? {} : { why: '_walkTry nesutapo su paieška' });
      };
      put(start.x, start.y, li);
      const upR = go(li + 1, z1);
      const dnR = upR.ok ? go(li, z0) : { ok: false, skip: true };
      return { up: upR, dn: dnR, cat: it.cat, li };
    }, VIS.toString());
    if (r.err) { R.chk(false, `(4) ${cat} (${tpl}): ${r.err}`, 'P'); continue; }
    R.chk(r.up.ok, `(4) ${cat} (${tpl}, ${r.li}→${r.li + 1}): užlipama aukštyn`, 'P', r.up);
    R.chk(r.dn.ok, `(4) ${cat} (${tpl}, ${r.li + 1}→${r.li}): nulipama žemyn`, 'P', r.dn);
    const vb = (r.up.visBad || 0) + (r.dn.visBad || 0), vn = (r.up.vis || 0) + (r.dn.vis || 0);
    R.chk(!vb, `(4) ${cat}: lipant trečiu asmeniu veikėjas matomas (${vn - vb}/${vn} taškų)`, 'P');
    A.log.err.slice(e0).forEach((x) => agg.err.push(x));
  }
  R.chk(!agg.err.length, `vaikščiojant – 0 konsolės klaidų (yra ${agg.err.length})`, 'P', [...new Set(agg.err)].slice(0, 3).join(' | '));
  console.log(`šablonų ${list.length}${L.VISI ? ' (kas 3-ias)' : ' (greitai)'}, ${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-VAIKSCIOTI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
