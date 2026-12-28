(() => {
  const G = N.G, T = N.TplPlus, F = window.FAST, SV = window.SOLVE = {};
  const sd = (i) => (N.ITEMS[i.cat] || {}).stairs, clone = (o) => JSON.parse(JSON.stringify(o));
  const hit = (P, Q) => { const a = P.bb || (P.bb = G.bbox(P)), b = Q.bb || (Q.bb = G.bbox(Q)); return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1 && T._hit(P, Q); };
  SV.build = (id) => { const t = N.TEMPLATES.concat(T.all()).find((t) => t.id === id), p = N.normalize(t.build()); if (T.slopeFor) T.slopeFor(p, t); return p; };
  const norms = (p) => { const o = {}; N.Norms.check(p).forEach((x) => { const k = (x.sev || x.level || x.s || '') + ':' + x.code; o[k] = (o[k] || 0) + 1; }); return o; };
  const bbS = (i) => { const d = N.itemDims(i); return G.bbox(G.itemPts(i, d.w, d.d)); };
  const ov = (a, b, m = 1) => a.x0 < b.x1 - m && b.x0 < a.x1 - m && a.y0 < b.y1 - m && b.y0 < a.y1 - m;
  /** aikštelė prieš pirmą (ka = 0) ar už paskutinės pakopos */
  const land = (i, top, L) => { const P = N.stairWorldPath(i), a = top ? P[P.length - 1] : P[0], b = top ? P[P.length - 2] : P[1], d = G.dist(a, b) || 1, u = [(a[0] - b[0]) / d, (a[1] - b[1]) / d], dm = N.itemDims(i), k = sd(i), h = (k === 'straight' ? dm.w : k === 'L' || k === 'Lw' ? Math.min(110, dm.w / 2) : k === 'spiral' ? 80 : (dm.w - 10) / 2) / 2 - 2, n = [-u[1], u[0]]; const Q = [[a[0] + n[0] * h, a[1] + n[1] * h], [a[0] - n[0] * h, a[1] - n[1] * h], [a[0] + u[0] * L + n[0] * h, a[1] + u[1] * L + n[1] * h], [a[0] + u[0] * L - n[0] * h, a[1] + u[1] * L - n[1] * h]]; return G.bbox(Q); };
  const roomAt = (p, li, x, y) => p.rooms.find((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3 && G.inPoly([x, y], r.pts));
  const inside = (b, r, m = 0) => r && b.x0 >= r.x0 - m && b.x1 <= r.x1 + m && b.y0 >= r.y0 - m && b.y1 <= r.y1 + m;
  /** mažiausias aukštis (cm) nuo pakopos / viršutinės aikštelės iki stogo apačios (mansarda) */
  SV.clr = (p, it) => {
    const I = N.Attic && N.Attic.info(p); if (!I || I.li !== it.level + 1) return 999;
    const P = N.stairWorldPath(it), rise = N.levelZ(p, I.li) - N.levelZ(p, it.level), S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + G.dist(P[i], P[i - 1]));
    let m = 999; const tot = S[S.length - 1], at = (q, h, n) => { for (const o of [-30, 0, 30]) m = Math.min(m, N.Attic.under(p, q[0] + n[0] * o, q[1] + n[1] * o) - I.g - h); };
    for (let i = 1; i < P.length; i++) { const L = S[i] - S[i - 1]; if (L < 1) continue; const u = [(P[i][0] - P[i - 1][0]) / L, (P[i][1] - P[i - 1][1]) / L], n = [-u[1], u[0]], last = i === P.length - 1 ? 50 : 0; for (let d = 0; d <= L + last; d += 10) at([P[i - 1][0] + u[0] * d, P[i - 1][1] + u[1] * d], -rise * Math.max(0, 1 - (S[i - 1] + d) / tot), n); }
    return Math.round(m);
  };
  const HALL = /hall|corridor|living|stair/;
  /** kandidatai vieniems laiptams: holas apačioje H, viršuje U */
  SV.cands = (p, it) => {
    const H = roomAt(p, it.level, it.x, it.y), top = N.stairWorldPath(it), e = top[top.length - 1], U = roomAt(p, it.level + 1, e[0], e[1]) || roomAt(p, it.level + 1, it.x, it.y);
    if (!H || !U) return [];
    const box = (q) => { const b = G.bbox(q.pts); return (b.x1 - b.x0) * (b.y1 - b.y0) - Math.abs(G.area ? G.area(q.pts) : (b.x1 - b.x0) * (b.y1 - b.y0)) < 500; };
    const hs = [H].concat(p.rooms.filter((q) => q !== H && q.level === it.level && /^(living|kitchen|hall|corridor)$/.test(q.type) && q.pts.length >= 3 && box(q))), us = [U].concat(p.rooms.filter((q) => q !== U && q.level === it.level + 1 && /^(hall|corridor)$/.test(q.type) && q.pts.length >= 3 && box(q)));
    const all = []; hs.forEach((a) => us.forEach((b) => { const l = SV.cands1(p, it, a, b, a === H && b === U); const pen = (a === H ? 0 : a.type === 'living' ? 45 : a.type === 'kitchen' ? 90 : 20) + (b === U ? 0 : 20); l.forEach((c) => { c.sc += pen; all.push(c); }); }));
    return all.sort((a, b) => a.sc - b.sc);
  };
  SV.cands1 = (p, it, H, U, own) => {
    const h = G.bbox(H.pts), u = G.bbox(U.pts), A = { x0: Math.max(h.x0, u.x0), x1: Math.min(h.x1, u.x1), y0: Math.max(h.y0, u.y0), y1: Math.min(h.y1, u.y1) }, out = [];
    const probe = (cat, w) => ({ cat, level: it.level, x: it.x, y: it.y, rot: 0, w, d: 0 });
    const cols = (p.supports || []).filter((c) => c.kind === 'column' && (c.level === it.level || c.level === it.level + 1));
    const WR = []; for (const li of [it.level, it.level + 1]) { if (!N.levelPolys(p, li).length) continue; for (const w of N.levelGeom(p, li).walls) { if (w.kind === 'fence' || w.kind === 'rail') continue; const L = G.dist(w.a, w.b); if (L < 1) continue; const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], h = (w.t || 12) / 2; WR.push([[w.a[0] + n[0] * h, w.a[1] + n[1] * h], [w.b[0] + n[0] * h, w.b[1] + n[1] * h], [w.b[0] - n[0] * h, w.b[1] - n[1] * h], [w.a[0] - n[0] * h, w.a[1] - n[1] * h]]); } }
    const C0 = SV.clr(p, it), WIN = [it.level, it.level + 1].flatMap((li) => p.openings.filter((o) => o.level === li && o.kind === 'window').map((o) => [o.x, o.y]));
    const add = (c, pref) => {
      const q = Object.assign({}, it, c), b = bbS(q);
      if (!c.orig && !inside(b, A, -4)) return;
      const HP = N.stairHoleParts(q, -1); if (!c.orig && HP.some((pp) => WR.some((R) => hit(pp, R)))) return;
      const f = land(q, false, 90), t = land(q, true, 90);
      const cut = (z, r) => { const w0 = (z.x1 - z.x0) * (z.y1 - z.y0), w1 = Math.max(0, Math.min(z.x1, r.x1 - 6) - Math.max(z.x0, r.x0 + 6)) * Math.max(0, Math.min(z.y1, r.y1 - 6) - Math.max(z.y0, r.y0 + 6)); return 90 * w1 / w0; };
      const lf = cut(f, h), lt = cut(t, u);
      if (!c.orig && sd(q) !== 'spiral' && (lf < 64 || lt < 64)) return;
      if (!c.orig && cols.some((s) => s.x > b.x0 - 14 && s.x < b.x1 + 14 && s.y > b.y0 - 14 && s.y < b.y1 + 14)) return;
      const sl = Math.min(A.x1 - A.x0 - (b.x1 - b.x0), 1e9), sw = A.y1 - A.y0 - (b.y1 - b.y0), nar = !c.orig && Math.min(sl, sw) < 80 ? 60 : 0;
      if (!c.orig && SV.clr(p, q) < Math.min(197, C0 - 2)) return;
      out.push({ c, q, b, f: land(q, false, 72), t: land(q, true, 72), sc: pref + nar + (c.orig ? 0 : WIN.filter((w) => w[0] > b.x0 - 35 && w[0] < b.x1 + 35 && w[1] > b.y0 - 35 && w[1] < b.y1 + 35).length * 25) + Math.max(0, 90 - lf) * 2 + Math.max(0, 90 - lt) * 2 + G.dist([q.x, q.y], [it.x, it.y]) * 0.05 + (c.rot === it.rot ? 0 : 4) });
    };
    const d0 = N.itemDims(it);
    if (A.x1 - A.x0 < 170 || A.y1 - A.y0 < 110) return [];
    if (own) add({ orig: 1, cat: it.cat, x: it.x, y: it.y, rot: it.rot || 0 }, -15);
    const S0 = probe('stairs-straight', 100), ls = [...new Set([sd(it) === 'straight' ? d0.d : 0, N.stairFit(S0, p).d, N.stairMinLen(S0, p)].filter((v) => v > 200))].sort((a, b) => b - a), W0 = sd(it) === 'straight' ? 0 : 25;
    for (const len of ls) for (const w of [100, 90]) for (const hor of [true, false]) {
      const [a0, a1, c0, c1] = hor ? [A.x0, A.x1, A.y0, A.y1] : [A.y0, A.y1, A.x0, A.x1];
      if (a1 - a0 < len + 60 || c1 - c0 < w + 12) continue;
      const lat = [...new Set([c0 + w / 2 + 8, c1 - w / 2 - 8, c0 + w / 2 + 16, c1 - w / 2 - 16].map(Math.round))];
      for (const v of lat) for (let s = Math.ceil(a0 + len / 2 + 6); s <= a1 - len / 2 - 6; s += 5) for (const rot of hor ? [90, 270] : [180, 0]) add({ cat: 'stairs-straight', x: hor ? s : v, y: hor ? v : s, rot, w: w === 100 ? 0 : w, d: len }, W0 + (w < 100 ? 12 : 0) + (len < N.stairFit(S0, p).d ? 6 : 0));
    }
    for (const hor of [true, false]) {
      const [a0, a1, c0, c1] = hor ? [A.x0, A.x1, A.y0, A.y1] : [A.y0, A.y1, A.x0, A.x1];
      for (const w of [220, 210, 200]) {
        if (w > c1 - c0 - 14) continue; const len = Math.max(N.ITEMS['stairs-u'].d, N.stairFit(probe('stairs-u', w), p).d);
        for (const v of [...new Set([Math.round((c0 + c1) / 2), Math.round(c0 + w / 2 + 8), Math.round(c1 - w / 2 - 8)])]) for (let s = Math.ceil(a0 + len / 2 + 6); s <= a1 - len / 2 - 6; s += 10) for (const rot of hor ? [90, 270] : [180, 0]) add({ cat: 'stairs-u', x: hor ? s : v, y: hor ? v : s, rot, w: w === 220 ? 0 : w, d: len }, (sd(it) === 'U' ? 0 : 30) + (w < 220 ? 5 : 0));
        break;
      }
    }
    for (const [cat, ws, pn] of [['stairs-u-winder', [200, 220], 35], ['stairs-l', [220, 260, 300], 40], ['stairs-l-winder', [200, 240, 280], 42], ['stairs-spiral', [220, 200, 180], 120]]) for (const w of ws) {
      const pr = probe(cat, w); pr.d = cat === 'stairs-spiral' ? w : 0; const len = cat === 'stairs-spiral' ? w : N.stairFit(Object.assign({}, pr, { d: cat === 'stairs-l' ? 200 : 0 }), p).d;
      for (const rot of cat === 'stairs-spiral' ? [0, 90, 180, 270] : [0, 90, 180, 270]) { const bw = rot % 180 ? len : w, bh = rot % 180 ? w : len; if (A.x1 - A.x0 < bw + 12 || A.y1 - A.y0 < bh + 12) continue;
        const xs = new Set(), ys = new Set(); for (let x = A.x0 + bw / 2 + 6; x <= A.x1 - bw / 2 - 6; x += 20) xs.add(Math.round(x)); xs.add(Math.round(A.x1 - bw / 2 - 8)); for (let y = A.y0 + bh / 2 + 6; y <= A.y1 - bh / 2 - 6; y += 20) ys.add(Math.round(y)); ys.add(Math.round(A.y1 - bh / 2 - 8));
        for (const x of xs) for (const y of ys) add({ cat, x, y, rot, w, d: len }, sd(it) === (N.ITEMS[cat] || {}).stairs ? 0 : pn); }
    }
    return out.sort((a, b) => a.sc - b.sc);
  };
  /** Durų galimos vietos (tos pačios dvi patalpos): D[i] = { o, li, opts: [{ s, c, dd, Z }] }, opts[0] – dabartinė. */
  SV.doors = (p) => {
    const D = [], lvS = new Set(p.items.filter(sd).flatMap((i) => [i.level, i.level + 1]));
    for (const li of lvS) { if (!p.levels.some((l) => l.idx === li)) continue; const g = N.levelGeom(p, li), cols = (p.supports || []).filter((c) => c.kind === 'column' && c.level === li);
      const tight = (w, u, c, hw) => g.walls.some((q) => q !== w && q.kind !== 'fence' && q.kind !== 'rail' && Math.abs((q.b[0] - q.a[0]) * u[0] + (q.b[1] - q.a[1]) * u[1]) < 0.2 * G.dist(q.a, q.b) && [1, -1].some((k) => G.proj(q.a, q.b, [c[0] + u[0] * hw * k, c[1] + u[1] * hw * k]).d < (q.t || 12) / 2 + 2));
      for (const x of g.openings) { if (x.o.kind !== 'door' || !x.wall || x.wall.kind === 'fence' || x.wall.kind === 'rail') continue;
        const w = x.wall, L = G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], hw = x.o.w / 2;
        const zones = (s) => T.doorZones({ o: x.o, wall: w, along: s }).filter((Z) => !w.ext || N.levelPolys(p, li).some((pp) => G.inPoly([(Z[2][0] + Z[3][0]) / 2, (Z[2][1] + Z[3][1]) / 2], pp)));
        const opts = [{ cur: 1, s: x.along, c: [x.o.x, x.o.y], dd: 0, Z: zones(x.along) }];
        if (!w.ext) { const S0 = T.doorSides(p, li, x).map((r) => r && r.id), oth = g.openings.filter((q) => q.wall === w && q.o !== x.o);
          for (let s = hw + 10; s <= L - hw - 10; s += 6) { if (Math.abs(s - x.along) < 5) continue; if (oth.some((q) => q.o.kind !== 'door' && Math.abs(q.along - s) < q.o.w / 2 + hw + 10)) continue;
            if ([s - hw - 8, s, s + hw + 8].some((v) => { const q = T.doorSides(p, li, x, v).map((r) => r && r.id); return q[0] !== S0[0] || q[1] !== S0[1]; })) continue;
            const c = [w.a[0] + u[0] * s, w.a[1] + u[1] * s]; if (cols.some((q) => G.dist([q.x, q.y], c) < hw + 22) || tight(w, u, c, hw)) continue; opts.push({ s, c, dd: Math.abs(s - x.along), Z: zones(s) }); } }
        opts.forEach((o) => { o.w = w; });
        if (!w.ext) { // kita siena: ta pati patalpa B, kitoje pusėje – holas / koridorius (ūkinėms – ir virtuvė, skalbykla)
          const pr = T.doorSides(p, li, x), isH = (r) => r && /^(hall|corridor)$/.test(r.type); let A0 = pr[0], B0 = pr[1]; if (!isH(A0)) { const t = A0; A0 = B0; B0 = t; }
          if (isH(A0) && B0) { const util = /^(laundry|tech|storage|wardrobe|garage)$/.test(B0.type), into = pr[x.o.flip ? 1 : 0] === B0;
            for (const w2 of g.walls) { if (w2.ext || w2.kind === 'fence' || w2.kind === 'rail') continue; const L2 = G.dist(w2.a, w2.b); if (L2 < x.o.w + 24) continue; const X2 = (s) => ({ o: x.o, wall: w2, along: s }), oth2 = g.openings.filter((q) => q.wall === w2 && q.o !== x.o);
              const u2 = [(w2.b[0] - w2.a[0]) / L2, (w2.b[1] - w2.a[1]) / L2]; let any = 0;
              for (let s = hw + 10; s <= L2 - hw - 10; s += 15) { const q = T.doorSides(p, li, X2(s), s); const iB = q.indexOf(B0); if (iB < 0) continue; const C = q[1 - iB]; if (!C) continue; const same = C === A0; if (same && w2 === w) continue;
                if (!(same || isH(C) || (util && /^(laundry|tech|kitchen)$/.test(C.type)))) continue;
                if ([s - hw - 8, s + hw + 8].some((v) => { const z = T.doorSides(p, li, X2(v), v); return z[0] !== q[0] || z[1] !== q[1]; })) continue;
                if (oth2.some((z) => z.o.kind !== 'door' && Math.abs(z.along - s) < z.o.w / 2 + hw + 10)) continue;
                const c = [w2.a[0] + u2[0] * s, w2.a[1] + u2[1] * s]; if (cols.some((z) => G.dist([z.x, z.y], c) < hw + 22) || tight(w2, u2, c, hw)) continue;
                opts.push({ s, c, w: w2, dd: same ? 400 : isH(C) ? 700 : 1100, flip: (into ? iB : 1 - iB) === 1, Z: T.doorZones(X2(s)) }); any++; } } } }
        opts.sort((a, b) => a.dd - b.dd); { const S1 = T.doorSides(p, li, x).map((r) => r && r.id); if (!w.ext && opts.length > 1 && (tight(w, u, [x.o.x, x.o.y], hw) || [x.along - hw + 4, x.along + hw - 4].some((v) => { const q = T.doorSides(p, li, x, v).map((r) => r && r.id); return q[0] !== S1[0] || q[1] !== S1[1]; }))) opts.shift(); /* durys ant pertvaros */ } D.push({ o: x.o, w, li, opts, hw }); } }
    return D;
  };
  const mask = (D, c, li0, mdb) => { const P = N.stairHoleParts(c.q, 0); c.m = D.map((d) => d.li !== li0 && d.li !== li0 + 1 ? null : d.opts.map((o) => !o.Z.some((Z) => P.some((pp) => hit(Z, pp))))); c.nb = c.m.filter((m) => m && !m.some(Boolean)).length; return c.nb <= mdb; };
  /** parinkti durų vietas visiems laiptams; null – netelpa */
  const place = (D, cs, mdb) => {
    const R = []; let nb = 0; for (let i = 0; i < D.length; i++) { const d = D[i], ok = d.opts.map((o, k) => cs.every((c) => !c.m[i] || c.m[i][k])); R.push({ d, ok, n: ok.filter(Boolean).length }); if (!R[i].n) { if (++nb > mdb) return null; ok[0] = true; R[i].n = 1; } }
    const ord = R.map((r, i) => i).sort((a, b) => (R[a].ok[0] ? 1 : 0) - (R[b].ok[0] ? 1 : 0) || R[a].n - R[b].n), got = [], mv = []; let cost = nb * 160;
    for (const i of ord.sort((a, b) => (R[b].ok[0] ? 1 : 0) - (R[a].ok[0] ? 1 : 0) || R[a].n - R[b].n)) { const { d, ok } = R[i]; const k = d.opts.findIndex((o, j) => ok[j] && !(j && got.some((g) => g.w === o.w && Math.abs(g.s - o.s) < g.hw + d.hw + 10))); if (k < 0) return null; got.push({ w: d.opts[k].w, s: d.opts[k].s, hw: d.hw }); if (!d.opts[k].cur) { mv.push([d.o.id, d.opts[k].c, d.opts[k].flip]); cost += 6 + d.opts[k].dd * 0.03; } }
    return { mv, cost };
  };
  /** a – žemesnio aukšto laiptai, b – aukštesnio: ar dera */
  const pair = (a, b) => {
    if (a.c.orig && b.c.orig) return 0;
    if (!ov(a.b, b.b, 1)) return ov(a.t, b.b, 4) || ov(b.f, a.b, 4) ? -1 : 0;
    if (a.c.cat === 'stairs-u' && b.c.cat === 'stairs-u') return a.c.x === b.c.x && a.c.y === b.c.y && a.c.rot === b.c.rot && Math.abs(a.c.d - b.c.d) < 30 ? 0 : -1;
    if (a.c.cat !== 'stairs-straight' || b.c.cat !== 'stairs-straight' || a.c.rot !== b.c.rot) return -1;
    const hor = a.c.rot % 180 === 90, l = hor ? 'y' : 'x'; if (Math.abs(a.c[l] - b.c[l]) > 3) return -1;
    const Pa = N.stairWorldPath(a.q), Pb = N.stairWorldPath(b.q), k = hor ? 0 : 1, s = Math.sign(Pa[1][k] - Pa[0][k]);
    const a0 = Pa[0][k] * s, a1 = Pa[Pa.length - 1][k] * s, b0 = Pb[0][k] * s, b1 = Pb[Pb.length - 1][k] * s;
    return a1 >= b1 - 1 && a1 <= b1 + 60 && a0 >= b0 - 6 ? 0 : -1;
  };
  /** Durys, kurių zona ant laiptų / angos, pastumiamos išilgai sienos (tos pačios dvi patalpos). null – netelpa. */
  SV.slide = (p, extra) => {
    const moves = [];
    for (let k = 0; k < 12; k++) {
      const D = T.doorBlock(p).filter((q) => !q.x.wall.ext || true); const bad = D[0]; if (!bad) return moves;
      const x = bad.x, li = bad.li; if (x.wall.ext) return null;
      const w = x.wall, L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
      const S0 = T.doorSides(p, li, x).map((r) => r && r.id), parts = p.items.filter((i) => sd(i) && (i.level === li || i.level === li - 1)).flatMap((i) => N.stairHoleParts(i, 0));
      const oth = N.levelGeom(p, li).openings.filter((q) => q.wall === w && q.o !== x.o), hw = x.o.w / 2;
      const cols = (p.supports || []).filter((c) => c.kind === 'column' && c.level === li);
      let best = null;
      for (let s = hw + 12; s <= L - hw - 12; s += 5) {
        if (oth.some((q) => Math.abs(q.along - s) < q.o.w / 2 + hw + 10)) continue;
        if ([s - hw - 9, s, s + hw + 9].some((v) => { const q = T.doorSides(p, li, x, v).map((r) => r && r.id); return q[0] !== S0[0] || q[1] !== S0[1]; })) continue;
        const X = { o: x.o, wall: w, along: s }; if (T.doorZones(X).some((Z) => parts.some((P) => T._hit(Z, P)))) continue;
        const c = [w.a[0] + u[0] * s, w.a[1] + u[1] * s]; if (cols.some((q) => G.dist([q.x, q.y], c) < hw + 22)) continue;
        const dd = Math.abs(s - x.along); if (!best || dd < best.dd) best = { dd, c };
      }
      if (!best) return null;
      moves.push({ id: x.o.id, li, from: [x.o.x, x.o.y] }); x.o.x = Math.round(best.c[0]); x.o.y = Math.round(best.c[1]); p._rev = (p._rev || 0) + 1;
    }
    return null;
  };
  const W = (r) => (r.name || r.type) + r.level;
  SV.test = (p, B) => {
    if (T.stairWallHit(p).length > B.wh) return { why: 'siena' };
    if (T.doorBlock(p).length > 0) return { why: 'durų zona' };
    const n = norms(p), more = Object.keys(n).filter((k) => n[k] > (B.n[k] || 0)); if (more.length) return { why: 'norma ' + more[0] };
    const r = F.reach(p, { open: 1 }); return { bad: r.bad.map(W) };
  };
  SV.solve = (id, ms = 60000) => {
    const t0 = performance.now(), p0 = SV.build(id), st = p0.items.filter(sd).sort((a, b) => a.level - b.level), B = { wh: T.stairWallHit(p0).length, n: norms(p0), db: T.doorBlock(p0).length };
    const r0 = F.reach(p0, { open: 1 }).bad.map(W), R = { id, r0, db: B.db, wh: B.wh, st0: st.map((s) => [s.level, s.cat, s.x, s.y, s.rot]) }; if (!r0.length && !B.db) return Object.assign(R, { ok: true, same: true }); 
    const D = SV.doors(p0), C = st.map((s) => SV.cands(p0, s)); R.nc = C.map((c) => c.length);
    C.forEach((c, i) => { C[i] = c.filter((q) => mask(D, q, st[i].level, 0)); }); R.nd = C.map((c) => c.length);
    const run = (v, mv) => {
      const p = clone(p0); v.forEach((c, i) => { if (!c.c.orig) Object.assign(p.items.find((q) => q.id === st[i].id), c.c); });
      mv.forEach(([oid, c, fl]) => { const o = p.openings.find((q) => q.id === oid); o.x = Math.round(c[0]); o.y = Math.round(c[1]); if (fl != null) o.flip = fl; }); p._rev = (p._rev || 0) + 1000 + Math.floor(Math.random() * 1e6);
      const q = SV.test(p, B); if (q.why) return q;
      return { bad: q.bad, st: v.map((c, i) => c.c.orig ? null : [st[i].level, st[i].x, st[i].y, st[i].cat, c.c]).filter(Boolean), mv: mv.map(([oid, c, fl]) => { const a = p0.openings.find((o) => o.id === oid); return [a.level, a.x, a.y, Object.assign({ x: Math.round(c[0]), y: Math.round(c[1]) }, fl != null ? { flip: fl } : {})]; }) };
    };
    const thin = (c) => { const seen = {}, a = [], b = []; for (const q of c) { const k = q.c.cat + q.c.rot + q.c.w + '|' + Math.round((q.c.rot % 180 ? q.c.y : q.c.x) / 40) + '/' + Math.round((q.c.rot % 180 ? q.c.x : q.c.y) / 60); seen[k] = (seen[k] || 0) + 1; (seen[k] <= 4 ? a : b).push(q); } return a.slice(0, 900); };
    let combos = [{ v: [], sc: 0 }];
    for (let i = 0; i < C.length; i++) { const nx = [], ci = thin(C[i]); for (const a of combos) for (const b of ci) { if (a.v.some((q, k) => st[k].level === st[i].level ? ov(q.b, b.b) : st[k].level === st[i].level - 1 ? pair(q, b) < 0 : false)) continue; nx.push({ v: a.v.concat(b), sc: a.sc + b.sc }); } nx.sort((a, b) => a.sc - b.sc); combos = nx.slice(0, 20000); }
    R.combos = combos.length; const fin = [], t1 = performance.now(); let kk = 0; for (const c of combos) { if (kk++ > 12000 || performance.now() - t1 > ms * 0.3) break; const q = place(D, c.v, 0); if (q) fin.push({ v: c.v, mv: q.mv, sc: c.sc + q.cost }); } fin.sort((a, b) => a.sc - b.sc); R.fin = fin.length;
    const seen = {}, ord = [], late = []; for (const c of fin) { const k = c.v.map((q) => q.c.cat + q.c.rot + '|' + Math.round((q.c.rot % 180 ? q.c.y : q.c.x) / 30)).join('/'); seen[k] = (seen[k] || 0) + 1; (seen[k] % 3 === 1 ? ord : late).push(c); }
    const hist = {}, t2 = performance.now(); R.tp = [t1 - t0, t2 - t1].map(Math.round); let best = null, n = 0; for (const c of ord.concat(late)) { if (performance.now() - t2 > ms || n >= 250) break; n++; const q = run(c.v, c.mv); const k = q.why || 'blogų ' + q.bad.length; hist[k] = (hist[k] || 0) + 1; if (!q.why && (!best || q.bad.length < best.bad.length)) { best = q; if (!q.bad.length) break; } }
    R.n = n; R.hist = hist; R.ms = Math.round(performance.now() - t0);
    if (best && (!best.bad.length || best.bad.length < r0.length)) Object.assign(R, { ok: !best.bad.length, bad: best.bad, st: best.st, mv: best.mv });
    return R;
  };
})()
