/* Pastogės aukštas (pusiau aukštas su nuožulniomis lubomis).
 * level.knee – vidinis pastogės sienelės aukštis (cm), matuojamas prie išorinės sienos vidinio paviršiaus.
 * Vienas bendras geometrijos šaltinis 3D, normoms, sąmatai ir brėžiniams: stogo plokštumos kartoja
 * parts3d/c-roof.js logiką (stačiakampiai, kraigo ašis, sienų stačiakampis wr), tik pagrindas nuleistas.
 * Visi aukščiai – cm nuo pastogės aukšto grindų. */
(function () {
  const N = window.N, G = N.G;
  const TYPES = { gable: 1, hip: 1, barn: 1, mansard: 1 };
  const T72 = Math.tan((72 * Math.PI) / 180), T18 = Math.tan((18 * Math.PI) / 180);
  const cache = new WeakMap();

  function pitchOf(p) {
    const R = p.roof || {};
    let pitch = Math.max(5, Math.min(60, +R.pitch || 35));
    if (R.type === 'barn') pitch = Math.max(pitch, 40);
    return pitch;
  }
  /** Ar aukštui galima pastogė (viršutinis, ne 1-as, šlaitinis / mansardinis stogas). */
  function eligible(p, li) {
    const R = p.roof || {};
    return li >= 1 && li === N.topLevel(p) && !!TYPES[R.type];
  }
  /** Pastogės sienelės aukštis arba 0 (pilnas aukštas). */
  function kneeOf(p, li) {
    const L = N.getLevel(p, li);
    if (!L || !(L.knee > 0) || !eligible(p, li)) return 0;
    return L.knee < L.height ? +L.knee : 0;
  }

  /** Stogo stačiakampiai – kaip c-roof.js buildRoofMain. */
  function rectsOf(polys, ext) {
    const inside = (pt) => polys.some((q) => G.inPoly(pt, q));
    return N.coverRects(polys).map((r) => {
      const [x0, y0, x1, y1] = r;
      const edgeIn = (side) => {
        const s = [];
        for (const f of [0.2, 0.5, 0.8]) {
          if (side === 'x0') s.push([x0 - 20, y0 + (y1 - y0) * f]);
          if (side === 'x1') s.push([x1 + 20, y0 + (y1 - y0) * f]);
          if (side === 'y0') s.push([x0 + (x1 - x0) * f, y0 - 20]);
          if (side === 'y1') s.push([x0 + (x1 - x0) * f, y1 + 20]);
        }
        return s.filter(inside).length >= 2;
      };
      const inn = { x0: edgeIn('x0'), x1: edgeIn('x1'), y0: edgeIn('y0'), y1: edgeIn('y1') };
      let axis;
      if ((inn.x0 || inn.x1) && !(inn.y0 || inn.y1)) axis = 'x';
      else if ((inn.y0 || inn.y1) && !(inn.x0 || inn.x1)) axis = 'y';
      else axis = x1 - x0 >= y1 - y0 ? 'x' : 'y';
      const A = axis === 'x' ? { al0: x0, al1: x1, ac0: y0, ac1: y1, e0: inn.x0, e1: inn.x1, s0: inn.y0, s1: inn.y1 } : { al0: y0, al1: y1, ac0: x0, ac1: x1, e0: inn.y0, e1: inn.y1, s0: inn.x0, s1: inn.x1 };
      const W0 = A.ac1 - A.ac0;
      const depthBeyond = (dir) => {
        let d = 0;
        while (d < 3000) {
          const al = dir < 0 ? A.al0 - d - 10 : A.al1 + d + 10;
          const ac = (A.ac0 + A.ac1) / 2;
          if (!inside(axis === 'x' ? [al, ac] : [ac, al])) break;
          d += 10;
        }
        return d;
      };
      const wr = {
        al0: A.e0 ? A.al0 - Math.min(depthBeyond(-1), W0 / 2 + ext) : A.al0 - ext / 2,
        al1: A.e1 ? A.al1 + Math.min(depthBeyond(1), W0 / 2 + ext) : A.al1 + ext / 2,
        ac0: A.ac0 - ext / 2, ac1: A.ac1 + ext / 2,
      };
      return { axis, A, wr };
    });
  }

  /** Mansardos apatinio šlaito aukštis h1 (cm), kad vidinis kampas būtų knee, o viršutinė dalis prasidėtų virš lubų. */
  function mansardH1(H, g, knee, ext) {
    const f = (h1) => {
      const base = H + g + 12 - h1, dh = h1 / T72 + 15;
      return base - 5 + ((h1 + 5) * (15 + ext)) / dh - 12 - (knee + g);
    };
    let lo = 20, hi = 900;
    if (f(lo) < 0) return lo;
    for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }

  /** Visa pastogės informacija arba null. */
  function info(p) {
    const rev = p._rev || 0;
    const c = cache.get(p);
    if (c && c.rev === rev && c.key === keyOf(p)) return c.v;
    const v = compute(p);
    cache.set(p, { rev, key: keyOf(p), v });
    return v;
  }
  function keyOf(p) {
    const R = p.roof || {};
    const t = N.topLevel(p), L = N.getLevel(p, t) || {};
    return [R.type, R.pitch, t, L.knee, L.height, L.slab, p.settings.extWall, p.rooms.length].join('|');
  }
  function compute(p) {
    const li = N.topLevel(p);
    const knee = kneeOf(p, li);
    if (!knee) return null;
    const L = N.getLevel(p, li);
    const polys = N.levelPolys(p, li);
    if (!polys.length) return null;
    const type = p.roof.type, ext = p.settings.extWall || 40;
    const H = L.height, g = Math.max(15, Math.min(40, L.slab || 25));
    const pitch = pitchOf(p), tan = Math.tan((pitch * Math.PI) / 180), cosP = Math.cos((pitch * Math.PI) / 180);
    const thick = type === 'barn' ? 10 : 18;
    const uOff = type === 'mansard' ? 0 : thick * (1 / cosP - 1); // šlaito plokštės apačia virš wr linijos
    let base, h1 = 0;
    if (type === 'mansard') { h1 = mansardH1(H, g, knee, ext); base = H + g + 12 - h1; }
    else base = knee + g - ext * tan - uOff;
    return { li, knee, H, g, ext, type, pitch, tan, thick, uOff, base, h1, z0: N.levelZ(p, li), slab: L.slab || 0, rects: rectsOf(polys, ext), geom: N.levelGeom(p, li) };
  }

  /** Stogo konstrukcijos apačia (cm nuo grindų) plano taške; Infinity – ne po stogu. */
  function underI(I, x, y) {
    let best = -Infinity;
    for (const R of I.rects) {
      const al = R.axis === 'x' ? x : y, ac = R.axis === 'x' ? y : x, wr = R.wr, A = R.A;
      if (al < wr.al0 - 1 || al > wr.al1 + 1 || ac < wr.ac0 - 1 || ac > wr.ac1 + 1) continue;
      let h;
      if (I.type === 'mansard') {
        const W = wr.ac1 - wr.ac0;
        const h1 = Math.min(I.h1, Math.max(20, (W / 2 - 30) * T72));
        const dh = h1 / T72 + 15;
        const lo = { al0: wr.al0 - (A.e0 ? 0 : 15), al1: wr.al1 + (A.e1 ? 0 : 15), ac0: wr.ac0 - (A.s0 ? 0 : 15), ac1: wr.ac1 + (A.s1 ? 0 : 15) };
        const d = Math.min(A.s0 ? Infinity : ac - lo.ac0, A.s1 ? Infinity : lo.ac1 - ac, A.e0 ? Infinity : al - lo.al0, A.e1 ? Infinity : lo.al1 - al);
        if (!isFinite(d)) h = I.base + h1 - 12 + 1000;
        else if (d <= dh) h = I.base - 5 + ((h1 + 5) * d) / dh - 12;
        else h = I.base + h1 + (d - dh - 20) * T18 - 12 + 20 * T18;
      } else {
        const dac = Math.min(ac - wr.ac0, wr.ac1 - ac);
        const d = I.type === 'hip' ? Math.min(dac, A.e0 ? Infinity : al - wr.al0, A.e1 ? Infinity : wr.al1 - al) : dac;
        h = I.base + I.uOff + d * I.tan;
      }
      best = Math.max(best, h);
    }
    return best === -Infinity ? Infinity : best;
  }
  /** Stogo apačia (cm nuo pastogės grindų). */
  function under(p, x, y) { const I = info(p); return I ? underI(I, x, y) : Infinity; }
  /** Laisvas aukštis po lubomis (cm); lubos – stogo apačia − g, ne aukščiau horizontalių lubų (L.height). */
  function ceilAt(p, x, y) {
    const I = info(p);
    if (!I) return Infinity;
    return Math.min(I.H, underI(I, x, y) - I.g);
  }
  /** Ar taškas išorinės sienos storyje (pastogės aukšte). */
  function inWall(p, x, y) {
    const I = info(p);
    if (!I) return false;
    return I.geom.walls.some((w) => w.ext && G.proj(w.a, w.b, [x, y]).d < w.t / 2);
  }
  /** Sienos viršaus profilis: [{s, top}] (cm, išilgai a→b, poslinkis off skersai, plano n = kairė normalė); viršus ≤ cap. */
  function wallProfile(p, a, b, off, cap, s0, s1, mode) {
    const I = info(p);
    const Lw = G.dist(a, b), u = [(b[0] - a[0]) / Lw, (b[1] - a[1]) / Lw], n = [-u[1], u[0]];
    const f = (s) => {
      const x = a[0] + u[0] * s + n[0] * off, y = a[1] + u[1] * s + n[1] * off;
      const v = mode === 'ceil' ? Math.min(I.H, underI(I, x, y) - I.g) : underI(I, x, y);
      return Math.max(0, Math.min(cap, v));
    };
    const st = 5, pts = [];
    for (let s = s0; s < s1; s += st) pts.push({ s, top: f(s) });
    pts.push({ s: s1, top: f(s1) });
    // supaprastiname: išmetame taškus, kurie tiesėje tarp kaimynų
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const A = out[out.length - 1], B = pts[i + 1], C = pts[i];
      const k = (C.s - A.s) / (B.s - A.s || 1);
      if (Math.abs(A.top + (B.top - A.top) * k - C.top) > 0.4) out.push(C);
    }
    if (pts.length > 1) out.push(pts[pts.length - 1]);
    return out;
  }
  /** Profilio aukštis taške s (tiesinė interpoliacija). */
  function profAt(pr, s) {
    if (s <= pr[0].s) return pr[0].top;
    for (let i = 1; i < pr.length; i++) if (s <= pr[i].s) { const A = pr[i - 1], B = pr[i]; return A.top + ((B.top - A.top) * (s - A.s)) / (B.s - A.s || 1); }
    return pr[pr.length - 1].top;
  }
  const integ = (pr) => { let s = 0; for (let i = 1; i < pr.length; i++) s += ((pr[i].top + pr[i - 1].top) / 2) * (pr[i].s - pr[i - 1].s); return s; };

  /** Išorinės sienos ploto rodikliai (m²): wall – mūras iki min(cap, stogas), facade – fasadas su frontonais iki stogo. */
  function extAreas(p, cap) {
    const I = info(p);
    if (!I) return null;
    let wall = 0, facade = 0;
    for (const w of I.geom.walls) {
      if (!w.ext) continue;
      const Lw = G.dist(w.a, w.b);
      if (Lw < 2) continue;
      const mid = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
      const insideP = N.levelPolys(p, I.li).some((q) => G.inPoly([mid[0] + n[0] * (w.t / 2 + 15), mid[1] + n[1] * (w.t / 2 + 15)], q));
      const off = insideP ? -w.t / 2 : w.t / 2; // išorinis paviršius
      wall += integ(wallProfile(p, w.a, w.b, off, cap, 0, Lw, 'under'));
      facade += integ(wallProfile(p, w.a, w.b, off, 99999, 0, Lw, 'under'));
    }
    return { wall: wall / 1e4, facade: facade / 1e4 };
  }
  /** Kambario paviršiai (m²): sienų apdaila iki lubų, lubų plotas (nuožulnios – didesnis), grindys. */
  function roomSurf(p, r) {
    const I = info(p);
    if (!I || r.level !== I.li) return null;
    const b = G.bbox(r.pts), st = 20;
    let ceil = 0, floor = 0, low = 0;
    for (let x = b.x0 + st / 2; x < b.x1; x += st) for (let y = b.y0 + st / 2; y < b.y1; y += st) {
      if (!G.inPoly([x, y], r.pts)) continue;
      const h = Math.min(I.H, underI(I, x, y) - I.g);
      floor += st * st;
      // nuolydis: skaitinė gradiento norma
      const hx = Math.min(I.H, underI(I, x + 5, y) - I.g) - h, hy = Math.min(I.H, underI(I, x, y + 5) - I.g) - h;
      ceil += st * st * Math.sqrt(1 + (hx / 5) ** 2 + (hy / 5) ** 2);
      if (h < 160) low += st * st;
    }
    let wall = 0;
    const n = r.pts.length;
    for (let i = 0; i < n; i++) {
      const a = r.pts[i], c = r.pts[(i + 1) % n], Lw = G.dist(a, c);
      if (Lw < 1) continue;
      wall += integ(wallProfile(p, a, c, 0, I.H, 0, Lw, 'ceil'));
    }
    return { wall: wall / 1e4, ceil: ceil / 1e4, floor: floor / 1e4, low: low / 1e4 };
  }
  /** Langas išorinėje sienoje aukščiau pastogės sienelės (prie lubų nuožulnos): {top, ceil} arba null. */
  function windowClash(p, o) {
    const I = info(p);
    if (!I || o.level !== I.li) return null;
    const g = I.geom, at = g.openings.find((x) => x.o === o);
    if (!at || !at.wall || !at.wall.ext) return null;
    const w = at.wall, Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
    let mn = Infinity;
    for (const s of [at.along - o.w / 2 + 2, at.along, at.along + o.w / 2 - 2]) {
      for (const sg of [1, -1]) {
        const x = w.a[0] + u[0] * s + n[0] * sg * (w.t / 2 + 2), y = w.a[1] + u[1] * s + n[1] * sg * (w.t / 2 + 2);
        if (!N.levelPolys(p, I.li).some((q) => G.inPoly([x, y], q))) continue;
        mn = Math.min(mn, Math.min(I.H, underI(I, x, y) - I.g));
      }
    }
    const top = (o.sill || 0) + o.h;
    return isFinite(mn) && top > mn + 2 ? { top, ceil: Math.round(mn) } : null;
  }
  /** Pjūviui / fasadui: lubų ir stogo apačios linija skersai ties tašku – brėžiniams. */
  function section(p, a, b, step) {
    const I = info(p);
    if (!I) return null;
    const Lw = G.dist(a, b), u = [(b[0] - a[0]) / Lw, (b[1] - a[1]) / Lw], st = step || 10, out = [];
    for (let s = 0; s <= Lw + 0.1; s += st) {
      const x = a[0] + u[0] * s, y = a[1] + u[1] * s, un = underI(I, x, y);
      out.push({ s, under: isFinite(un) ? un : null, ceil: isFinite(un) ? Math.min(I.H, un - I.g) : null });
    }
    return { z0: I.z0, knee: I.knee, H: I.H, pts: out };
  }

  N.Attic = { eligible, kneeOf, info, under, ceilAt, inWall, wallProfile, profAt, extAreas, roomSurf, windowClash, section, mansardH1: (p, W) => { const I = info(p); return I ? Math.min(I.h1, Math.max(20, (W / 2 - 30) * T72)) / 100 : null; }, KNEE_MIN: 60, KNEE_MAX: 180, KNEE_DEF: 100 };
})();
