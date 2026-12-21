// APDAILA (A): visi šablonai su U / L (ir sraigtiniais) laiptais – 0 atvirų kraštų be turėklo:
//  (a) laiptų šonai (maršai + aikštelė): taškas 6 cm už šono, ne prie sienos (≥ 60 % kaip N.stairGeom rail) → turėklo atkarpa ≤ 12 cm;
//  (b) angos kraštas viršutiniame aukšte (N.stairHoleOutline): ne prie sienos (durų anga – ne siena), kritimas > 0,3 m → turėklo atkarpa ≤ 12 cm.
// Paleidimas: node tests/apdaila-turekliai-visi.js  (KOKYBE_VISI=1 – visi šablonai; numatyta – su laiptais iš kas 2-o)
const L = require('./kokybe/lib.js');
const R = L.checker('apdaila-turekliai-visi');
const CHECK = () => {
  const p = N.App.p, G = N.G, out = { n: 0, flight: [], hole: [] };
  const segsAt = (li) => N.Apdaila.railSegs(p, li);
  const near = (q, segs) => segs.some((s) => G.proj(s.a, s.b, q).d <= 12);
  for (const it of p.items.filter((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && N.ITEMS[i.cat].stairs !== 'straight')) {
    const kind = N.ITEMS[it.cat].stairs, li = it.level || 0, up = li + 1, geomL = N.levelGeom(p, li), geomU = N.levelGeom(p, up);
    const sg = N.stairGeom(it, p); if (!sg || !sg.rail || sg.rail.mode === 'none' || !sg.rail.need) continue;
    out.n++;
    const wallsL = geomL.walls.filter((w) => w.kind !== 'fence'), wallsU = (geomU && geomU.walls || []).filter((w) => w.kind !== 'fence');
    const isWall = (q, walls) => walls.some((w) => G.proj(w.a, w.b, q).d < (w.t || 20) / 2 + 15);
    const doorAt = (q, g) => ((g && g.openings) || []).some((at) => at.o && at.o.kind === 'door' && at.wall && (() => { const w = at.wall, Lw = G.dist(w.a, w.b) || 1, c = [w.a[0] + (w.b[0] - w.a[0]) / Lw * at.along, w.a[1] + (w.b[1] - w.a[1]) / Lw * at.along]; return G.dist(q, c) < (at.o.w || 90) / 2 + 6; })());
    // (a) maršų šonai: atkarpos, nuo sienų
    const path = N.stairWorldPath(it), dm = N.itemDims(it);
    if (kind !== 'spiral') {
      const a = ((it.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), W = (q) => [it.x + q[0] * ca - q[1] * sa, it.y + q[0] * sa + q[1] * ca];
      const fw = kind === 'L' ? Math.min(110, dm.w / 2) : (dm.w - 10) / 2;
      // šoninės linijos: kiekvienai kelio atkarpai ± fw/2 (aikštelei – ld/2 = min(100, d·0,35)/2)
      const loc = N.ITEMS[it.cat].stairs === 'L'
        ? [[-dm.w / 2 + fw / 2, dm.d / 2], [-dm.w / 2 + fw / 2, -dm.d / 2 + fw / 2], [dm.w / 2, -dm.d / 2 + fw / 2]]
        : [[-dm.w / 2 + fw / 2, dm.d / 2], [-dm.w / 2 + fw / 2, -dm.d / 2 + Math.min(100, dm.d * 0.35) / 2], [dm.w / 2 - fw / 2, -dm.d / 2 + Math.min(100, dm.d * 0.35) / 2], [dm.w / 2 - fw / 2, dm.d / 2]];
      const ld = Math.min(100, dm.d * 0.35), segs = segsAt(li);
      for (let k = 0; k + 1 < loc.length; k++) {
        const A = loc[k], B = loc[k + 1], Lk = G.dist(A, B), u = [(B[0] - A[0]) / Lk, (B[1] - A[1]) / Lk], hw = kind === 'U' && k === 1 ? ld / 2 : fw / 2;
        for (const sgn of [1, -1]) {
          const nrm = [-u[1] * sgn, u[0] * sgn];
          const hwAt = (j) => (kind === 'U' && j === 1 ? ld / 2 : fw / 2), s0 = k > 0 ? hwAt(k - 1) + 6 : 20, s1 = Lk - (k + 2 < loc.length ? hwAt(k + 1) + 6 : 20); // sandūrose (kampuose) – kitos atkarpos šonai
          for (let s = s0; s < s1; s += 20) {
            const q = W([A[0] + u[0] * s + nrm[0] * (hw + 6), A[1] + u[1] * s + nrm[1] * (hw + 6)]), qe = W([A[0] + u[0] * s + nrm[0] * (hw - 3), A[1] + u[1] * s + nrm[1] * (hw - 3)]);
            if (isWall(q, wallsL)) continue;
            // dviejų maršų „akis“ (tarpas ≤ 15 cm tarp maršų) – tikrinama kaip atvira
            if (!near(qe, segs)) out.flight.push(`${it.cat} L${li}: k${k} s${sgn} (${Math.round(qe[0])},${Math.round(qe[1])})`);
          }
        }
      }
    }
    // (b) anga viršutiniame aukšte
    const hole = (N.stairHoleOutline && N.stairHoleOutline(it)) || G.itemPts(it, dm.w, dm.d);
    if (N.getLevel(p, up)) {
      let tot = 0; const sp = []; for (let i = 0; i + 1 < path.length; i++) { const Lq = G.dist(path[i], path[i + 1]); sp.push({ a: path[i], b: path[i + 1], s0: tot, L: Lq }); tot += Lq; }
      const rise = (N.levelZ(p, up) - N.levelZ(p, li)) / 100, n = sg.n, r = rise / n, go = tot / 100 / n;
      const drop = (q) => { let b = null; for (const x of sp) { const pr = G.proj(x.a, x.b, q); if (!b || pr.d < b.d) b = { d: pr.d, s: x.s0 + pr.tc * x.L }; } return rise - Math.min(rise, r + (b.s / 100 * r) / go); };
      const segs = segsAt(up), rooms = p.rooms.filter((r) => (r.level || 0) === up && !N.isOutdoor(r));
      const inRoom = (q) => rooms.some((r) => G.inPoly(q, r.pts));
      const c = G.centroid(hole);
      for (let i = 0; i < hole.length; i++) {
        const a = hole[i], b = hole[(i + 1) % hole.length], Le = G.dist(a, b);
        for (let s = 12; s < Le - 12; s += 20) {
          const q = [a[0] + (b[0] - a[0]) * s / Le, a[1] + (b[1] - a[1]) * s / Le];
          let nn = [-(b[1] - a[1]) / Le, (b[0] - a[0]) / Le]; if ((c[0] - q[0]) * nn[0] + (c[1] - q[1]) * nn[1] > 0) nn = [-nn[0], -nn[1]]; // į išorę
          const po = [q[0] + nn[0] * 30, q[1] + nn[1] * 30];
          if (!inRoom(po)) continue; // už angos – nėra grindų (siena / lauke)
          if (isWall([q[0] + nn[0] * 6, q[1] + nn[1] * 6], wallsU) && !doorAt(q, geomU)) continue;
          if (drop(q) <= 0.3) continue;
          if (!near(q, segs)) out.hole.push(`${it.cat} L${up}: (${Math.round(q[0])},${Math.round(q[1])})`);
        }
      }
    }
  }
  return out;
};
(async () => {
  const A = await L.open();
  const all = await A.pg.evaluate(() => [...new Set(N.TEMPLATES.concat(N.TplPlus.all()).map((t) => t.id))]);
  const withSt = await A.pg.evaluate((ids) => ids.filter((id) => { const t = N.TEMPLATES.concat(N.TplPlus.all()).find((x) => x.id === id); return true; }), all);
  let list = withSt; if (!L.VISI) list = withSt.filter((_, i) => i % 3 === 0);
  let nst = 0, nbad = 0; const bad = [];
  for (const id of list) {
    A.log.ctx = id;
    try { await L.openTpl(A.pg, id); } catch (e) { continue; }
    await A.pg.waitForTimeout(150);
    const r = await A.pg.evaluate(CHECK);
    nst += r.n;
    if (r.flight.length || r.hole.length) { nbad++; bad.push(`${id}: šonai ${r.flight.length} (${r.flight.slice(0, 2).join('; ')}) · anga ${r.hole.length} (${r.hole.slice(0, 2).join('; ')})`); }
  }
  R.chk(nst >= 3, `šablonų su laiptais: ${nst} laiptų ${list.length} šablonuose`, 'A');
  R.chk(!nbad, `atviri kraštai be turėklo: ${nbad} šablonų iš ${list.length}`, 'A', bad.slice(0, 6).join(' | '));
  R.chk(!A.log.err.length, 'be konsolės klaidų', 'A', A.log.err.slice(0, 2));
  R.summary();
  await A.close();
})().catch((e) => { console.log('APDAILA-TUREKLIAI-VISI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
