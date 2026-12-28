(() => {
  const G = N.G, F = window.FAST = {};
  F.view = (p) => { const v = Object.create(N.View3D.prototype); v.p = p; v.walk = null; v._openDoors = new Set(); v.wd = N.__fast.wd(p); return v; };
  F.reach = (p, opt = {}) => {
    const v = F.view(p), out = [];
    if (opt.open) for (const [, d] of v.wd) for (const s of d.segs) if (s.door) v._openDoors.add(s.door);
    const C = 60, H = new Map();
    for (const [li, d] of v.wd) {
      const h = new Map(), put = (x0, y0, x1, y1, o, k) => { for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(y0 / C); j <= Math.floor(y1 / C); j++) { const q = i + ',' + j; let b = h.get(q); if (!b) h.set(q, b = { segs: [], boxes: [] }); b[k].push(o); } };
      for (const s of d.segs) { const r = s.r + 28 + 60; put(Math.min(s.a[0], s.b[0]) - r, Math.min(s.a[1], s.b[1]) - r, Math.max(s.a[0], s.b[0]) + r, Math.max(s.a[1], s.b[1]) + r, s, 'segs'); }
      if (opt.furn) for (const b of d.boxes || []) { const r = Math.hypot(b.hw, b.hd) + 60; put(b.c[0] - r, b.c[1] - r, b.c[0] + r, b.c[1] + r, b, 'boxes'); }
      H.set(li, h);
    }
    const E0 = { segs: [], boxes: [] }, wdF = new Map();
    const col = (x, y, l) => { const h = H.get(l); if (!h) return [x, y]; const b = h.get(Math.floor(x / C) + ',' + Math.floor(y / C)) || E0; const sv = v.wd; v.wd = { get: () => b }; const r = v._collide(x, y, l); v.wd = sv; return r; };
    const starts = [];
    for (const at of N.levelGeom(p, 0).openings) {
      if (at.o.kind !== 'door' || !at.wall.ext) continue;
      const w = at.wall, L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
      for (const sg of [1, -1]) { const q = [c[0] + n[0] * sg * (w.t / 2 + 70), c[1] + n[1] * sg * (w.t / 2 + 70)]; if (!p.rooms.some((r) => r.level === 0 && !N.isOutdoor(r) && G.inPoly(q, r.pts))) starts.push(q); }
    }
    const all = p.rooms.filter((r) => r.pts.length >= 3), bb = G.bbox(all.filter((r) => !N.isOutdoor(r)).flatMap((r) => r.pts));
    const M0 = 130, X0 = bb.x0 - M0, X1 = bb.x1 + M0, Y0 = bb.y0 - M0, Y1 = bb.y1 + M0, S = 15, key = (x, y, l, h) => Math.round(x / S) + ',' + Math.round(y / S) + ',' + l + ',' + Math.round(h / 1.2);
    const seen = new Set(), Q = [], k7 = 0.7071, D = [[1, 0], [-1, 0], [0, 1], [0, -1], [k7, k7], [k7, -k7], [-k7, k7], [-k7, -k7]];
    for (const q of starts) { const f = v._floorAt(q[0], q[1], 0); Q.push([q[0], q[1], 0, f.y]); seen.add(key(q[0], q[1], 0, f.y)); }
    for (let i = 0; i < Q.length && i < 200000; i++) {
      const [x, y, l, fy] = Q[i];
      for (const d of D) {
        const tx = x + d[0] * S, ty = y + d[1] * S; if (tx < X0 || tx > X1 || ty < Y0 || ty > Y1) continue;
        const c = col(tx, ty, l); if (Math.hypot(c[0] - x, c[1] - y) < 3) continue;
        const f = v._floorAt(c[0], c[1], l, fy); if (f.y - fy >= 0.6) continue;
        const near = Math.hypot(c[0] - tx, c[1] - ty) > 0.5; const k = near ? 'f' + Math.round(c[0] / 4) + ',' + Math.round(c[1] / 4) + ',' + f.level + ',' + Math.round(f.y / 0.6) : key(c[0], c[1], f.level, f.y); if (seen.has(k)) continue; seen.add(k); Q.push([c[0], c[1], f.level, f.y]);
      }
    }
    const by = new Map(); Q.forEach((q) => { let b = by.get(q[2]); if (!b) by.set(q[2], b = []); b.push(q); });
    for (const r of all) { if (N.isOutdoor(r) || N.isSpace(r)) continue; const rb = G.bbox(r.pts); if (!(by.get(r.level) || []).some((q) => q[0] > rb.x0 && q[0] < rb.x1 && q[1] > rb.y0 && q[1] < rb.y1 && G.inPoly([q[0], q[1]], r.pts))) out.push(r); }
    return { bad: out, Q };
  };
})()
