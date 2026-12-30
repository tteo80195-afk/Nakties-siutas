/* KOKYBĖ: pasiekiamumo paieška platyn – vienas matuoklis kokybe-pasiekiamumas ir greitų vartų praėjimui.
   Vykdoma naršyklėje (pg.evaluate(REACH, o)); o.noFurn – be baldų, o.open – atidarytos slaptos durys, o.coarse – be 4 cm langelio. */
const REACH = (o) => {
  const v = N.App.v3, p = N.App.p, G = N.G, out = { rooms: [], start: 0 };
  const saved = new Map();
  if (o.noFurn) for (const [li, d] of v.wd) { saved.set(li, d.boxes); d.boxes = []; }
  const prevOpen = v._openDoors; v._openDoors = new Set(o.open || []);
  try {
    // įėjimai: durys išorinėje 0 a. sienoje
    const g0 = N.levelGeom(p, 0), starts = [];
    for (const at of g0.openings) {
      if (at.o.kind !== 'door' || !at.wall.ext) continue;
      const w = at.wall, Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
      const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
      for (const sg of [1, -1]) { const q = [c[0] + n[0] * sg * (w.t / 2 + 70), c[1] + n[1] * sg * (w.t / 2 + 70)]; if (!p.rooms.some((r) => r.level === 0 && !N.isOutdoor(r) && G.inPoly(q, r.pts))) starts.push(q); }
    }
    out.start = starts.length;
    const all = p.rooms.filter((r) => r.pts.length >= 3);
    const bb = G.bbox(all.filter((r) => !N.isOutdoor(r)).flatMap((r) => r.pts));
    const X0 = bb.x0 - 300, X1 = bb.x1 + 300, Y0 = bb.y0 - 300, Y1 = bb.y1 + 300, S = 15;
    // aukštis – 0,25 m tikslumu: apvalinant iki 1 m sukrautų laiptų kelias aukštyn (+0,4) ir žemyn (−0,4) susiliedavo, ir rezultatas priklausė nuo eilės
    const key = (x, y, l, h) => Math.round(x / S) + ',' + Math.round(y / S) + ',' + l + ',' + Math.round(h * 4);
    const seen = new Set(), Q = [];
    for (const q of starts) { const f = v._floorAt(q[0], q[1], 0); Q.push([q[0], q[1], 0, f.y]); seen.add(key(q[0], q[1], 0, f.y)); }
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, 0.7071], [-0.7071, -0.7071]];
    for (let qi = 0; qi < Q.length && qi < 1500000; qi++) {
      const [x, y, l, fy] = Q[qi];
      for (const d of D) {
        const tx = x + d[0] * S, ty = y + d[1] * S;
        if (tx < X0 || tx > X1 || ty < Y0 || ty > Y1) continue;
        const c = v._collide(tx, ty, l);
        if (Math.hypot(c[0] - x, c[1] - y) < 3) continue;
        const f = v._floorAt(c[0], c[1], l, fy); // ref = dabartinis aukštis, kaip _walkTry
        if (f.y - fy >= 0.6) continue;
        // prie sienos (_collide pastūmė) – 4 cm langelis: 80 cm duryse centrui lieka ~12 cm juosta, ir 15 cm tinklelis ją praleisdavo (PAGRINDINIO radinys, įrodyta ėjimu pro duris)
        const near = !o.coarse && Math.hypot(c[0] - tx, c[1] - ty) > 0.5;
        const k = near ? 'f' + Math.round(c[0] / 4) + ',' + Math.round(c[1] / 4) + ',' + f.level + ',' + Math.round(f.y * 4) : key(c[0], c[1], f.level, f.y);
        if (seen.has(k)) continue;
        seen.add(k); Q.push([c[0], c[1], f.level, f.y]);
      }
    }
    // kambarys pasiekiamas, jei bent vienas aplankytas taškas jame
    const pts = Q;
    for (const r of all) {
      if (N.isOutdoor(r) || N.isSpace(r)) continue;
      const rb = G.bbox(r.pts);
      const ok = pts.some((q) => q[2] === r.level && q[0] > rb.x0 && q[0] < rb.x1 && q[1] > rb.y0 && q[1] < rb.y1 && G.inPoly([q[0], q[1]], r.pts));
      out.rooms.push({ id: r.id, n: r.name || r.type, t: r.type, l: r.level, ok, secret: !!r.secret, lvl: pts.some((q) => q[2] === r.level) });
    }
    out.nodes = Q.length;
  } finally {
    if (o.noFurn) for (const [li, b] of saved) v.wd.get(li).boxes = b;
    v._openDoors = prevOpen;
  }
  return out;
};
module.exports = REACH;
