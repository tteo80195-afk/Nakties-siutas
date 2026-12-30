/* Automatinis apstatymas: baldų rinkinys pagal patalpos tipą, sustatomas kambario daugiakampyje.
   Taisyklės: durų varstymo zona ir ~90 cm praėjimas lieka laisvi, prieš langus nestatomi aukšti baldai,
   lovos galvūgaliu į sieną, virtuvė prie ilgiausios sienos be langų (arba kampinė L), sofa prieš TV,
   dydžiai parenkami iš dydžių šeimų. Vartotojo sudėti baldai paliekami (perstatomi tik o.auto). */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;
  const TOL = 0.6;
  const RAD = Math.PI / 180;

  /* ---------- Geometrija ---------- */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  const norm = (v) => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };
  /** Daikto vietinis stačiakampis (x – plotis, y – gylis, nugara -y) pasaulio koordinatėmis. */
  const localRect = (o, x0, y0, x1, y1) => {
    const a = (o.rot || 0) * RAD;
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((q) => { const r = G.rot(q, a); return [r[0] + o.x, r[1] + o.y]; });
  };
  const fwdOf = (rot) => [-Math.sin(rot * RAD), Math.cos(rot * RAD)];
  const rightOf = (rot) => [Math.cos(rot * RAD), Math.sin(rot * RAD)];
  /** Pasukimas, kai daikto nugara turi žiūrėti kryptimi back. */
  const rotFromBack = (back) => { let r = Math.atan2(back[0], -back[1]) / RAD; r = Math.round(r * 10) / 10; r = ((r % 360) + 360) % 360; if (Math.abs(r - Math.round(r / 90) * 90) < 0.6) r = (Math.round(r / 90) * 90) % 360; return r; };
  const rotFromFwd = (f) => rotFromBack([-f[0], -f[1]]);

  /** Ar du iškilieji daugiakampiai persidengia (SAT) daugiau nei tol. */
  function overlap(A, B, tol = TOL) {
    for (const P of [A, B]) {
      for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length];
        const ax = [-(b[1] - a[1]), b[0] - a[0]];
        const L = Math.hypot(ax[0], ax[1]) || 1;
        let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
        for (const q of A) { const v = (q[0] * ax[0] + q[1] * ax[1]) / L; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
        for (const q of B) { const v = (q[0] * ax[0] + q[1] * ax[1]) / L; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
        if (a1 - tol <= b0 || b1 - tol <= a0) return false;
      }
    }
    return true;
  }
  const centroid = (P) => [P.reduce((s, q) => s + q[0], 0) / P.length, P.reduce((s, q) => s + q[1], 0) / P.length];
  function inConvex(pt, P, tol) {
    const sg = Math.sign(G.area(P)) || 1;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const c = cross(sub(b, a), sub(pt, a)) / (G.dist(a, b) || 1);
      if (c * sg < tol) return false;
    }
    return true;
  }
  /** Ar stačiakampis telpa kambario (vidinio kontūro) daugiakampyje. */
  function insidePoly(P, poly) {
    const c = centroid(P);
    for (const q of P) { const v = norm(sub(c, q)); if (!G.inPoly(add(q, v, TOL), poly)) return false; }
    for (const v of poly) if (inConvex(v, P, TOL)) return false;
    // kraštinių susikirtimai (įgaubtiems kambariams)
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const ab = norm(sub(b, a));
      const a2 = add(a, ab, TOL), b2 = add(b, ab, -TOL);
      for (let j = 0; j < poly.length; j++) {
        const x = G.segInter(a2, b2, poly[j], poly[(j + 1) % poly.length]);
        if (x && G.dist(x, a2) > TOL && G.dist(x, b2) > TOL) {
          const m = add(x, sub(c, x), 0.01);
          if (!G.inPoly(m, poly)) return false;
        }
      }
    }
    return true;
  }

  /* ---------- Daiktų duomenys ---------- */
  const DEF = (cat) => N.ITEMS[cat];
  const sizeOf = (cat, k) => {
    const c = DEF(cat); const s = c && c.sizes && c.sizes.find((x) => x.k === k);
    if (s || !c || !c.sizes || !c.sizes.some((x) => x.param) || !/^\d{2,3}$/.test(String(k))) return s || null;
    const b = c.sizes.find((x) => x.param); return { k, name: (k / 100).toLocaleString('lt-LT') + ' m', w: +k, d: b.d, param: true, approx: false }; // parametrinio dydžio šeima (virtuvės moduliai) – bet koks plotis
  };
  const dimsOf = (cat, k, over) => {
    const c = DEF(cat), s = k ? sizeOf(cat, k) : null;
    return { w: (over && over.w) || (s ? s.w : c.w), d: (over && over.d) || (s ? s.d : c.d), h: (over && over.h) || (s && s.h) || c.h };
  };
  const isFurniture = (it) => { const c = DEF(it.cat); return c && !c.stairs && !c.ceiling && !c.outdoor && c.grp !== 'Elektra' && c.grp !== 'Šviestuvai'; };
  const vRange = (cat, h, zz) => { const c = DEF(cat) || {}; const z = zz != null ? zz : c.z || 0; return [z, z + (h || c.h || 50)]; };
  const vOver = (a, b) => a[0] < b[1] - 1 && b[0] < a[1] - 1;

  /* ---------- Kambario kontekstas ---------- */
  function roomCtx(p, r, opt = {}) {
    const g = N.levelGeom(p, r.level);
    const S = p.settings || { extWall: 40, intWall: 12 };
    const pts = r.pts;
    const n = pts.length;
    const edges = [];
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const L = G.dist(a, b);
      const u = L > 0 ? [(b[0] - a[0]) / L, (b[1] - a[1]) / L] : [1, 0];
      let nn = [-u[1], u[0]];
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!G.inPoly(add(mid, nn, 3), pts)) nn = [-nn[0], -nn[1]];
      // sienos storis
      let t = 0;
      for (const w of g.walls) {
        if (w.kind === 'fence') continue;
        const wl = G.dist(w.a, w.b); if (wl < 1) continue;
        const wu = [(w.b[0] - w.a[0]) / wl, (w.b[1] - w.a[1]) / wl];
        if (Math.abs(cross(u, wu)) > 0.02) continue;
        if (G.lineDist(w.a, w.b, mid) > 2) continue;
        const ta = dot(sub(a, w.a), wu), tb = dot(sub(b, w.a), wu);
        if (Math.max(ta, tb) < 1 || Math.min(ta, tb) > wl - 1) continue;
        t = Math.max(t, w.t);
      }
      if (!t) t = S.intWall || 12;
      edges.push({ i, a, b, L, u, n: nn, off: t / 2 + 0.5 });
    }
    // vidinis kontūras (atėmus pusę sienų storio)
    const inner = [];
    for (let i = 0; i < n; i++) {
      const e0 = edges[(i - 1 + n) % n], e1 = edges[i];
      const p0 = add(e0.a, e0.n, e0.off), p1 = add(e1.a, e1.n, e1.off);
      const d = cross(e0.u, e1.u);
      if (Math.abs(d) < 1e-6) { inner.push(p1); continue; }
      const tt = cross(sub(p1, p0), e1.u) / d;
      inner.push(add(p0, e0.u, tt));
    }
    const ie = [];
    for (let i = 0; i < n; i++) {
      const a = inner[i], b = inner[(i + 1) % n];
      const L = G.dist(a, b);
      if (L < 20 || dot(sub(b, a), edges[i].u) <= 0) continue;
      ie.push({ i, a, b, L, u: edges[i].u, n: edges[i].n, ops: [], items: 0 });
    }
    // angos
    const doors = [], wins = [];
    for (const x of g.openings) {
      if (!x.wall) continue;
      const fr = N.openingFrame(x);
      for (const e of ie) {
        const E = edges[e.i];
        const pr = G.proj(E.a, E.b, fr.c);
        if (pr.d > fr.t / 2 + 4 || pr.t < -0.02 || pr.t > 1.02 || Math.abs(cross(E.u, fr.u)) > 0.05) continue;
        const s = dot(sub(fr.c, e.a), e.u);
        const o = x.o;
        const dt = o.kind === 'door' ? N.DOOR_TYPES[o.type] || {} : {};
        const rec = { e, s, s0: s - o.w / 2, s1: s + o.w / 2, o, c: add(e.a, e.u, s), garage: dt.style === 'garage' };
        e.ops.push(rec);
        if (o.kind === 'door' || (o.sill || 0) < 40) doors.push(rec); else wins.push(rec);
      }
    }
    const zoneRect = (e, s0, s1, depth) => [add(e.a, e.u, s0), add(e.a, e.u, s1), add(add(e.a, e.u, s1), e.n, depth), add(add(e.a, e.u, s0), e.n, depth)];
    const zones = [];
    for (const d of doors) {
      const dt = d.o.kind === 'door' ? N.DOOR_TYPES[d.o.type] || {} : {};
      const leaf = d.o.kind !== 'door' || d.o.type === 'opening' || /sliding|garage|hst|opening/.test(dt.style || '') ? 0 : /double/.test(dt.style || '') ? d.o.w / 2 : d.o.w;
      const depth = d.garage ? 120 : Math.max(Math.min(leaf, 120) + 10, 100);
      // plati stiklinė siena / platus praėjimas: praėjimui pakanka centrinės dalies (ne visa 4–5 m siena)
      const glazed = d.o.kind !== 'door', wide = !d.garage && (glazed ? d.o.w > 150 : d.o.type === 'opening' && d.o.w > 170), cap = glazed ? 130 : 160, zs0 = wide ? d.s - cap / 2 : d.s0 - 10, zs1 = wide ? d.s + cap / 2 : d.s1 + 10;
      zones.push({ kind: 'door', gate: !!d.garage, glazed, poly: zoneRect(d.e, zs0, zs1, depth), shallow: zoneRect(d.e, zs0, zs1, 35), mid: zoneRect(d.e, zs0, zs1, 65) });
      if (wide && glazed) zones.push({ kind: 'win', poly: zoneRect(d.e, d.s0 - 5, d.s1 + 5, 40), v: [d.o.sill || 0, (d.o.sill || 0) + d.o.h] }); // stiklinė siena: baldai ne arčiau kaip 40 cm nuo stiklo
    }
    for (const w of wins) zones.push({ kind: 'win', poly: zoneRect(w.e, w.s0 - 5, w.s1 + 5, 55), v: [w.o.sill || 0, (w.o.sill || 0) + w.o.h] });
    // radiatoriai (Inžinerija: emit = 'rad') stovi po langais – po palange 25 cm zonoje baldų nededame (grindinis šildymas – be apribojimo)
    if (p.utilities && p.utilities.emit === 'rad') for (const w of wins) if ((w.o.sill || 0) >= 40) zones.push({ kind: 'win', poly: zoneRect(w.e, w.s0 - 8, w.s1 + 8, 25), v: [8, Math.min(w.o.sill, 100)] });
    // kliūtys: esami daiktai (išskyrus perstatomus), laiptai ir jų angos
    const bb = G.bbox(pts);
    const near = (P) => P.some((q) => q[0] > bb.x0 - 50 && q[0] < bb.x0 + bb.w + 50 && q[1] > bb.y0 - 50 && q[1] < bb.y0 + bb.h + 50);
    const obst = [];
    for (const it of p.items) {
      const c = DEF(it.cat);
      if (!c || c.ceiling) continue;
      if (opt.skip && opt.skip.has(it.id)) continue;
      const dm = N.itemDims(it);
      if (it.level === r.level) {
        if (c.outdoor && !c.stairs) continue;
        const P = G.itemPts(it, dm.w, dm.d);
        if (!near(P)) continue;
        obst.push({ id: it.id, cat: it.cat, poly: P, v: c.stairs ? [0, 999] : vRange(it.cat, dm.h, it.z) });
        if (c.stairs) zones.push({ kind: 'stairs', poly: localRect(it, -dm.w / 2, -dm.d / 2 - 90, dm.w / 2, dm.d / 2 + 90) });
        if (c.stairs && N.stairHoleParts) for (const hp of N.stairHoleParts(it, 3)) if (near(hp)) obst.push({ id: it.id, cat: it.cat, poly: hp, v: [0, 999] }); // laiptų anga / aikštelės – iki pat krašto
      } else if (c.stairs && it.level === r.level - 1) {
        const P = G.itemPts(it, dm.w, dm.d);
        if (near(P)) obst.push({ id: it.id, cat: it.cat, poly: P, v: [0, 999] });
        // grindų anga aukštesniame lygyje (laiptų aikštelės, L / U formos) – iki pat angos krašto baldų nestatome
        if (N.stairHoleParts) for (const hp of N.stairHoleParts(it, 3)) if (near(hp)) obst.push({ id: it.id, cat: it.cat, poly: hp, v: [0, 999] });
      }
    }
    // konstrukcinės kolonos (p.supports, kind 'column') – kaip sienos: baldai jų apeina (bet kuriame aukštyje, kuris jas turi)
    for (const sc of p.supports || []) {
      if (sc.kind !== 'column' || sc.level !== r.level || sc.x == null) continue;
      const hs = N.colHalf ? N.colHalf(sc) : 7;
      const P = [[sc.x - hs, sc.y - hs], [sc.x + hs, sc.y - hs], [sc.x + hs, sc.y + hs], [sc.x - hs, sc.y + hs]];
      if (near(P)) obst.push({ id: sc.id, cat: 'column', poly: P, v: [0, 999] });
    }
    // pastogė: daiktas turi tilpti po nuožulnia lubų dalimi
    const att = N.Attic && N.Attic.info ? N.Attic.info(p) : null;
    const ceilAt = att && att.li === r.level ? (x, y) => N.Attic.ceilAt(p, x, y) : null;
    const area = N.roomNetArea ? N.roomNetArea(p, r) : G.absArea(pts) / 1e4;
    const ibb = G.bbox(inner);
    const longE = ie.slice().sort((a, b) => b.L - a.L)[0];
    const R = {
      p, r, type: r.type, area, inner, ie, doors, wins, zones, obst, placed: [], bb: ibb, longE, attic: !!ceilAt,
      minSide: Math.min(ibb.w, ibb.h), maxSide: Math.max(ibb.w, ibb.h),
      doorDist(pt) { return doors.length ? Math.min(...doors.map((d) => G.dist(d.c, pt))) : 999; },
      edgeWins(e) { return e.ops.filter((x) => x.o.kind === 'window' && (x.o.sill || 0) >= 40).length; },
      edgeDoors(e) { return e.ops.filter((x) => x.o.kind === 'door' || (x.o.sill || 0) < 40).length; },
      winUnder(e, s) { return e.ops.some((x) => x.o.kind === 'window' && (x.o.sill || 0) >= 40 && s > x.s0 + 10 && s < x.s1 - 10); },

      /** Patikrina daikto vietą. Grąžina daugiakampį arba null. */
      check(o, w, d, h, opts = {}) {
        const P = G.itemPts(o, w, d);
        const why = (k) => { if (R.why) R.why[k] = (R.why[k] || 0) + 1; return null; };
        if (!insidePoly(P, inner)) return why('inside');
        const c = DEF(o.cat);
        const v = vRange(o.cat, h, o.z);
        if (ceilAt && P.some((q) => ceilAt(q[0], q[1]) < v[1] + 2)) return why('roof');
        if (ceilAt && /^(bed|wardrobe|desk)/.test(o.cat) && !/knee/.test(o.cat)) { // pastogė: galvos / stovėjimo / sėdėjimo zona turi turėti pakankamą aukštį
          const a = ((o.rot || 0) * Math.PI) / 180, at = (x, y) => { const r = G.rot([x, y], a); return ceilAt(r[0] + o.x, r[1] + o.y); };
          if (/^bed/.test(o.cat)) { for (const sx of [-0.4, 0, 0.4]) for (const yy of [-d / 2 + 8, -d / 2 + 55]) if (at(sx * w, yy) < 160) return why('head'); } // galvūgalis – sėdint lovoje galva nesiremia į šlaitą
          else if (/^wardrobe/.test(o.cat)) { for (const sx of [-0.4, 0, 0.4]) if (at(sx * w, d / 2 + 30) < 165) return why('head'); } // prie spintos reikia stovėti
          else for (const sx of [-0.3, 0.3]) if (at(sx * w, d / 2 + 30) < 140) return why('head'); // prie stalo – kėdės vieta
        }
        const rug = c.model === 'rug';
        const allow = opts.allow || new Set();
        for (const F of [...obst, ...R.placed]) {
          if (rug) { if (opts.rugOk && opts.rugOk(F)) continue; }
          else if (allow.has(F.id) || F.rug) continue;
          if (vOver(v, F.v) && overlap(P, F.poly)) return why('item:' + F.cat);
        }
        for (const Z of zones) {
          if (Z.owner && (allow.has(Z.owner) || Z.owner === opts.parent)) continue;
          if (Z.kind === 'door' && Z.gate && opts.gateOk) continue; // automobilis stovi prie garažo vartų
          if (Z.kind === 'door' || Z.kind === 'stairs') { if (!rug && !(opts.glazedOk && Z.kind === 'door') && !(opts.glazedZoneOk && Z.glazed) && overlap(P, opts.doorShallow && Z.shallow ? Z.shallow : opts.doorMid && Z.mid ? Z.mid : Z.poly)) return why(Z.kind); }
          else if (Z.kind === 'win') { if (!rug && !opts.winOk && vOver(v, Z.v) && overlap(P, Z.poly)) return why('win'); }
          else if (!rug && !opts.useOk && v[0] < (r.type === 'tech' || r.type === 'laundry' ? 170 : 100) && overlap(P, Z.poly)) return why('zone'); // sieniniai daiktai aukščiau 1 m ir užuolaidos naudojimo zonų netrukdo (techninėje / skalbykloje – tik virš 1,7 m: skydai ir kolektoriai neužstoja priėjimo)
        }
        const own = opts.zones ? opts.zones(o, w, d) : [];
        for (const z of own) {
          if (z.must !== false && !insidePoly(z.poly, inner)) return why('own-inside');
          for (const F of [...obst, ...R.placed]) if (!F.rug && !allow.has(F.id) && F.id !== opts.parent && overlap(z.poly, F.poly)) return why('own-item:' + F.cat);
          for (const Z of zones) if ((Z.kind === 'door' || Z.kind === 'stairs') && z.door !== false && !(opts.glazedZoneOk && Z.glazed) && !(opts.doorShallow && Z.kind === 'door') && !(Z.gate && opts.gateOk) && overlap(z.poly, opts.doorMid && Z.mid ? Z.mid : Z.poly, 15)) return why('own-door');
        }
        return { P, own, v, rug };
      },
      make(cat, x, y, rot, k, over) {
        const dm = dimsOf(cat, k, over);
        const o = { id: N.uid('i'), level: r.level, cat, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, rot, auto: true };
        const c = DEF(cat);
        if (c.colors) o.color = c.colors[0][0];
        if (k) { o.size = k; o.w = dm.w; o.d = dm.d; if ((sizeOf(cat, k) || {}).h) o.h = dm.h; }
        if (over) { if (over.w) o.w = over.w; if (over.d) o.d = over.d; }
        return { o, dm };
      },
      /** Prideda patikrintą daiktą. */
      commit(c) {
        if (!c) return null;
        const { o, chk } = c;
        R.placed.push({ id: o.id, cat: o.cat, poly: chk.P, v: chk.v, rug: chk.rug, o });
        for (const z of chk.own) if (z.keep !== false) zones.push({ kind: 'use', poly: z.poly, owner: o.id });
        if (c.e) c.e.items++;
        return o;
      },
      try(cat, x, y, rot, k, opts = {}) {
        const { o, dm } = R.make(cat, x, y, rot, k, opts.over);
        const chk = R.check(o, dm.w, dm.d, dm.h, opts);
        return chk ? { o, chk, dm, score: 0 } : null;
      },
      /** Visos vietos prie sienų (nugara į sieną). */
      wallCands(cat, opts = {}) {
        const out = [];
        const keys = opts.sizes || [null];
        for (const k of keys) {
          const dm = dimsOf(cat, k, opts.over);
          for (const e of ie) {
            if (e.L < dm.w) continue;
            const rot = rotFromBack([-e.n[0], -e.n[1]]);
            const step = opts.step || 5;
            const ss = [];
            for (let s = dm.w / 2; s <= e.L - dm.w / 2 + 0.01; s += step) ss.push(s);
            ss.push(e.L - dm.w / 2);
            if (e.L / 2 - dm.w / 2 > -0.01) ss.push(e.L / 2); // siaurose patalpose – tiksliai per sienos vidurį
            for (const s of ss) {
              const pt = add(add(e.a, e.u, s), e.n, dm.d / 2 + 0.6);
              const c = R.try(cat, pt[0], pt[1], rot, k, opts);
              if (!c) continue;
              c.e = e; c.s = s; c.k = k;
              c.score = (opts.score ? opts.score(c, R) : 0) + (opts.sizeBonus ? opts.sizeBonus(k) : 0);
              out.push(c);
            }
          }
          if (out.length && !opts.allSizes) break;
        }
        return out.sort((a, b) => b.score - a.score);
      },
      /** Prie sienos; jei netelpa – pagrindiniams įrenginiams (unitazas, dušas, lova…) bandoma su sumažinta durų varstymo zona. */
      wall(cat, opts = {}) {
        let c = R.wallCands(cat, opts)[0];
        if (!c && !opts.doorShallow && /^(toilet|shower|sink|bathtub|wardrobe|kit-base|closet-system|washer|dryer|tech-shelf|hall-wardrobe|shoe)/.test(cat)) c = R.wallCands(cat, Object.assign({}, opts, { doorShallow: true }, /^bed/.test(cat) && opts.sizes ? { sizes: opts.sizes.slice().reverse() } : null))[0]; // siaura durų zona – mažesnė lova (kad durys atsidarytų)
        return c ? R.commit(c) : R.miss(cat, opts);
      },
      /** Laisvai stovintis daiktas (tinklelis visame kambaryje). */
      centerCands(cat, opts = {}) {
        const out = [];
        const base = longE ? rotFromBack([-longE.n[0], -longE.n[1]]) : 0;
        const rots = opts.rots || [base, (base + 90) % 360];
        for (const k of opts.sizes || [null]) {
          const step = opts.step || 10;
          for (let x = ibb.x0 + 20; x < ibb.x0 + ibb.w - 20; x += step) {
            for (let y = ibb.y0 + 20; y < ibb.y0 + ibb.h - 20; y += step) {
              if (opts.target && G.dist([x, y], opts.target) > (opts.radius || 1e9)) continue;
              for (const rot of rots) {
                const c = R.try(cat, x, y, rot, k, opts);
                if (!c) continue;
                c.k = k;
                c.score = opts.score ? opts.score(c, R) : opts.target ? -G.dist([x, y], opts.target) : 0;
                out.push(c);
              }
            }
          }
          if (out.length) break;
        }
        return out.sort((a, b) => b.score - a.score);
      },
      center(cat, opts = {}) { const c = R.centerCands(cat, opts)[0]; return c ? R.commit(c) : R.miss(cat, opts); },
      /** Daiktas tiksliai nurodytoje vietoje. */
      at(cat, x, y, rot, k, opts = {}) { const c = R.try(cat, x, y, rot, k, opts); return c ? R.commit(c) : R.miss(cat, opts); },
      missing: [],
      miss(cat, opts) { if (!opts.optional) R.missing.push(cat); return null; },
      remove(o) { const i = R.placed.findIndex((F) => F.id === o.id); if (i >= 0) R.placed.splice(i, 1); for (let j = zones.length - 1; j >= 0; j--) if (zones[j].owner === o.id) zones.splice(j, 1); },
    };
    return R;
  }

  /* ---------- Zonos ---------- */
  const frontZone = (depth, side = 0) => (o, w, d) => [{ poly: localRect(o, -w / 2 - side, d / 2, w / 2 + side, d / 2 + depth) }];
  const aroundZone = (m) => (o, w, d) => [{ poly: localRect(o, -w / 2 - m, -d / 2 - m, w / 2 + m, d / 2 + m) }];
  const bedZones = (double) => (o, w, d) => {
    const z = [{ poly: localRect(o, -w / 2 + (double ? 0 : 0), d / 2, w / 2, d / 2 + 60) }];
    if (double) {
      z.push({ poly: localRect(o, -w / 2 - 55, -d / 2 + 44, -w / 2, d / 2 + 60) });
      z.push({ poly: localRect(o, w / 2, -d / 2 + 44, w / 2 + 55, d / 2 + 60) });
    }
    return z;
  };
  const cornerScore = (c) => { const m = Math.min(c.s - c.dm.w / 2, c.e.L - c.s - c.dm.w / 2); return -m; };
  const centerScore = (c) => -Math.abs(c.s - c.e.L / 2);

  /* ---------- Rinkiniai ---------- */
  function areaSizes(a, list) { for (const [min, keys] of list) if (a >= min) return keys; return list[list.length - 1][1]; }

  /** Virtuvė: kampinė L arba tiesi, šaldytuvo kolona šalia, sala dideliame kambaryje. */
  function kitchenSet(R, opt = {}) {
    const runSizes = ['420', '360', '300', '240', '180'];
    const kz = frontZone(opt.front || 105);
    // naudingas stalviršio ilgis: iki tikslo vertinama pilnai, virš jo – mažiau (palieka vietos šaldytuvui, praėjimams)
    const target = opt.target || (R.type === 'kitchen' ? N.clamp(R.area * 40, 420, 700) : 480);
    const fit = (len) => Math.min(len, target) * 0.6 - Math.max(0, len - target) * 0.15;
    const base = (c) => -R.edgeDoors(c.e) * 30 + (opt.preferFar ? R.doorDist([c.o.x, c.o.y]) * 0.02 : 0);
    const distinct = (list, n) => { const out = []; for (const c of list) { if (out.some((q) => q.e === c.e && Math.abs(q.s - c.s) < 25 && q.k === c.k)) continue; out.push(c); if (out.length >= n) break; } return out; };
    let cands = [], X = {};
    // plati anga be durų: apstatymo zona saugo tik vidurį, o pasiekiamumas – visą angą; bėgimas, lendantis į ją, renkamas paskutinis
    const openZones = R.doors.filter((q) => q.o.type === 'opening' && q.o.w > 170).map((d) => { const at = (s, k) => add(add(d.e.a, d.e.u, s), d.e.n, k); return [at(d.s0 - 4, 0), at(d.s1 + 4, 0), at(d.s1 + 4, 70), at(d.s0 - 4, 70)]; });
    const inOpening = (c) => c.legs.some((l) => openZones.some((z) => overlap(G.itemPts(l.o, l.dm.w, l.dm.d), z)));
    const gen = () => {
    // tiesi su viršutinėmis spintelėmis (ne prieš langus)
    for (const c of distinct(R.wallCands('kit-base', { sizes: runSizes, allSizes: true, zones: kz, ...X, score: (c) => fit(c.dm.w) - R.edgeWins(c.e) * 40 + base(c) }), 30)) cands.push(Object.assign(c, { len: c.dm.w, legs: [c] }));
    // be viršutinių: kriauklė po langu
    for (const c of distinct(R.wallCands('kit-base-low', { sizes: ['300', '240', '180'], allSizes: true, zones: kz, ...X, score: (c) => (R.winUnder(c.e, c.s + c.dm.w / 2 - 45) ? fit(c.dm.w) + 60 + base(c) : -1e4) }), 12)) if (c.score > -1e4) cands.push(Object.assign(c, { len: c.dm.w, sinkWin: true, legs: [c] }));
    // kampinės L ir U: kampinė spintelė + tiesios dalys
    if (opt.allowL !== false) {
      for (const c of compCands(R, kz, !!opt.allowU)) {
        c.score = fit(c.len) + base(c.legs[0]) + (c.legs.some((l) => l.win && l.dm.w >= 90) ? 40 : 0);
        cands.push(c);
      }
    }
    // mažos / siauros virtuvės: trumpesnis (150 / 120 / 90 cm) modulių bėgimas, kad kambarys nelikų be virtuvės
    for (const sz of ['150', '120', '90']) {
      if (cands.some((c) => !inOpening(c))) break;
      for (const c of distinct(R.wallCands('kit-base', { sizes: [sz], allSizes: true, zones: kz, ...X, score: (c) => fit(c.dm.w) - R.edgeWins(c.e) * 40 + base(c) }), 12)) cands.push(Object.assign(c, { len: c.dm.w, legs: [c] }));
    }
    };
    gen();
    if (!cands.length) { X = { glazedZoneOk: true }; gen(); } // APDAILA K2: virtuvė su stiklinėmis sienomis – bent mažesnis bėgimas prie stiklo
    if (!cands.length) return R.miss('kit-base', {});
    const commitC = (c) => { if (c.parts) c.parts.forEach((q) => R.commit(q)); else R.commit(c); };
    const removeC = (c) => { for (const q of c.parts || [c]) { R.remove(q.o); if (q.e) q.e.items--; } };
    // šaldytuvo / orkaitės kolona prie laisvo bėgimo galo
    const tallTry = (run, dm, cat, sign) => {
      const td = dimsOf(cat), rg = rightOf(run.rot), bk = fwdOf(run.rot);
      const q = add(add([run.x, run.y], rg, sign * (dm.w / 2 + td.w / 2 + 0.6)), bk, (td.d - dm.d) / 2);
      return R.try(cat, q[0], q[1], run.rot, null, { zones: frontZone(95) });
    };
    const tallFor = (c) => {
      for (const cat of ['kit-tall', 'fridge']) {
        for (const leg of c.legs) {
          for (const sg of leg.free ? [leg.free] : [-1, 1]) { const t = tallTry(leg.o, leg.dm, cat, sg); if (t) return t; }
        }
      }
      return null;
    };
    let best = null;
    for (const c of cands) if (inOpening(c)) c.score -= 1000;
    for (const c of cands.sort((a, b) => b.score - a.score).slice(0, 60)) {
      commitC(c);
      const t = tallFor(c);
      removeC(c);
      const total = c.score + (t ? 120 : 0);
      if (!best || total > best.total) best = { c, total };
    }
    best = best.c;
    commitC(best);
    const legs = best.legs.slice().sort((a, b) => b.dm.w - a.dm.w);
    const run = legs[0].o;
    const dm = legs[0].dm;
    const out = { run, L: !!best.parts, U: !!best.U, parts: (best.parts || [best]).map((q) => q.o) };
    if (best.parts) assignFx(R, best);
    const tall = tallFor(best);
    if (tall) out.tall = R.commit(tall);
    else {
      let fr = R.wall('fridge', { zones: frontZone(75), glazedZoneOk: true, score: (c) => -R.edgeDoors(c.e) * 30 + cornerScore(c) * 0.3, optional: true }) || R.wall('fridge', { zones: frontZone(60), glazedZoneOk: true, useOk: true, optional: true }); // šaldytuvas privalomas (kritika K2)
      if (!fr) { fr = R.wall('fridge', { zones: frontZone(60), winOk: true, glazedZoneOk: true, useOk: true, optional: true }); if (fr) fr.winForced = true; }
      if (fr) out.tall = fr; else R.miss('fridge', { optional: true });
    }
    // be viršutinių spintelių – dar orkaitės kolona kitame gale
    if (best.sinkWin && out.tall) {
      const sg = dot(sub([out.tall.x, out.tall.y], [run.x, run.y]), rightOf(run.rot)) > 0 ? -1 : 1;
      const c2 = tallTry(run, dm, 'pantry', sg);
      if (c2) R.commit(c2);
    }
    // sala
    if (opt.island && !best.U) {
      const fw = fwdOf(run.rot);
      for (const k of ['l', 'm', 's']) {
        const id = dimsOf('kit-island', k);
        const tgt = add([run.x, run.y], fw, dm.d / 2 + 110 + id.d / 2);
        const c = R.centerCands('kit-island', { sizes: [k], target: tgt, radius: 80, rots: [run.rot], zones: aroundZone(90), step: 10 })[0];
        if (c) { out.island = R.commit(c); break; }
      }
    }
    return out;
  }

  /** Vidinio kontūro kampai: dvi statmenos sienos, bendras taškas, išgaubtas (vidinis 90°) kampas. */
  function cornersOf(R) {
    const out = [];
    const ie = R.ie;
    for (let i = 0; i < ie.length; i++) {
      for (let j = i + 1; j < ie.length; j++) {
        const A = ie[i], B = ie[j];
        if (Math.abs(dot(A.u, B.u)) > 0.02) continue;
        let P = null, dA = null, dB = null;
        for (const [pa, oa] of [[A.a, A.b], [A.b, A.a]]) for (const [pb, ob] of [[B.a, B.b], [B.b, B.a]]) if (G.dist(pa, pb) < 1) { P = pa; dA = norm(sub(oa, pa)); dB = norm(sub(ob, pb)); }
        if (!P) continue;
        if (dot(B.n, dA) < 0.99 || dot(A.n, dB) < 0.99) continue;
        out.push({ A, B, P, dA, dB });
      }
    }
    return out;
  }
  const CU = 92; // kampinės spintelės kraštinė
  /** Kampinė spintelė kampe P: sienos kryptimis bkA ir bkB. */
  function cornerTry(R, P, bkA, bkB) {
    const ctr = add(add(P, bkA, -(CU / 2 + 0.6)), bkB, -(CU / 2 + 0.6));
    let rot = rotFromBack(bkA);
    if (dot(rightOf(rot), bkB) < 0.99) rot = rotFromBack(bkB);
    const zones = (o) => [{ poly: localRect(o, -CU / 2 - 70, CU / 2 - 30, -CU / 2 + 30, CU / 2 + 70), door: false }];
    for (const cat of ['kit-corner-unit', 'kit-corner-unit-low']) {
      const c = R.try(cat, ctr[0], ctr[1], rot, null, { zones });
      if (c) return c;
    }
    return null;
  }
  /** Tiesios dalies variantai nuo kampo P kryptimi dir (siena – bk), pradedant atstumu off; didžiausi pirmi. */
  function legList(R, e, P, dir, bk, off, maxW, minW, kz, exact) {
    const rot = rotFromBack(bk);
    const ws = [];
    if (exact) ws.push(Math.floor(maxW));
    else { const top = Math.min(330, Math.floor(maxW / 10) * 10); for (let w = top; w >= minW; w -= 30) ws.push(w); }
    const out = [];
    for (const w of ws) {
      if (w < minW) continue;
      const ctr = add(add(P, dir, off + w / 2), bk, -(31 + 0.6));
      for (const cat of ['kit-base', 'kit-base-low']) {
        const c = R.try(cat, ctr[0], ctr[1], rot, null, { over: { w }, zones: kz });
        if (c) {
          c.e = e; c.s = dot(sub([c.o.x, c.o.y], e.a), e.u);
          c.free = dot(dir, rightOf(rot)) > 0 ? 1 : -1;
          c.win = R.winUnder(e, c.s);
          out.push(c);
          break;
        }
      }
    }
    return out;
  }
  /** L ir U virtuvių kandidatai (kampinės spintelės + tiesios dalys; dalys skirtingose sienose viena kitai netrukdo). */
  function compCands(R, kz, allowU) {
    const out = [];
    const C = cornersOf(R);
    const build = (parts) => { parts.forEach((q) => R.commit(q)); };
    const unbuild = (parts) => { for (const q of parts.slice().reverse()) { R.remove(q.o); if (q.e) q.e.items--; } };
    const off = CU + 0.6;
    const bkOf = (e) => [-e.n[0], -e.n[1]];
    // L
    for (const k of C) {
      const cu = cornerTry(R, k.P, bkOf(k.A), bkOf(k.B));
      if (!cu) continue;
      build([cu]);
      const As = legList(R, k.A, k.P, k.dA, bkOf(k.A), off, k.A.L - off, 90, kz);
      const Bs = As.length ? legList(R, k.B, k.P, k.dB, bkOf(k.B), off, k.B.L - off, 90, kz) : [];
      unbuild([cu]);
      for (const la of As) for (const lb of Bs) out.push({ parts: [cu, la, lb], legs: [la, lb], len: la.dm.w + lb.dm.w + CU + 30, e: k.A, o: la.o });
    }
    // U: kraštinė A su kampais abiejuose galuose
    if (allowU) {
      for (const A of R.ie) {
        const ks = C.filter((k) => k.A === A || k.B === A).map((k) => (k.A === A ? { P: k.P, dA: k.dA, S: k.B, dS: k.dB } : { P: k.P, dA: k.dB, S: k.A, dS: k.dA }));
        if (ks.length < 2) continue;
        const [k1, k2] = ks;
        if (G.dist(k1.P, k2.P) < 2 * CU + 90) continue;
        const bkA = bkOf(A);
        const c1 = cornerTry(R, k1.P, bkA, bkOf(k1.S));
        if (!c1) continue;
        build([c1]);
        const c2 = cornerTry(R, k2.P, bkA, bkOf(k2.S));
        const pre = [c1];
        let la = null, S1 = [], S2 = [];
        if (c2) {
          build([c2]); pre.push(c2);
          la = legList(R, A, k1.P, k1.dA, bkA, off, G.dist(k1.P, k2.P) - 2 * off - 0.6, 60, kz, true)[0];
          if (la) {
            build([la]); pre.push(la);
            S1 = legList(R, k1.S, k1.P, k1.dS, bkOf(k1.S), off, k1.S.L - off, 60, kz);
            S2 = S1.length ? legList(R, k2.S, k2.P, k2.dS, bkOf(k2.S), off, k2.S.L - off, 60, kz) : [];
          }
        }
        unbuild(pre);
        // šoninės dalys – vienoda arba artima ilgis atrodo tvarkingiau
        for (const l1 of S1) for (const l2 of S2) if (Math.abs(l1.dm.w - l2.dm.w) <= 60) out.push({ parts: [c1, c2, la, l1, l2], legs: [la, l1, l2], len: la.dm.w + l1.dm.w + l2.dm.w + 2 * (CU + 30), e: A, o: la.o, U: true });
      }
    }
    return out;
  }
  /** Plautuvė (pirmiausia po langu) ir kaitlentė skirtingose dalyse; kitos – be įrangos. */
  function assignFx(R, c) {
    const legs = c.legs.slice().sort((a, b) => b.dm.w - a.dm.w);
    const sink = legs.find((l) => l.win && l.dm.w >= 90) || legs.find((l) => l.dm.w >= 120) || legs[0];
    const hob = legs.filter((l) => l !== sink && l.dm.w >= 90).sort((a, b) => (a.o.cat === 'kit-base' ? 0 : 1) - (b.o.cat === 'kit-base' ? 0 : 1) || b.dm.w - a.dm.w)[0];
    for (const l of legs) l.o.fx = l === sink ? (hob ? 'sink' : undefined) : l === hob ? 'hob' : 'none';
    for (const l of legs) if (l.o.fx === undefined) delete l.o.fx;
    c.sinkLeg = sink;
  }

  /** Sofa, TV priešais, staliukas, kilimas, fotelis. */
  function loungeSet(R, opt = {}) {
    const sofaCat = opt.sofa || 'sofa3';
    const sizes = sofaCat === 'sofa3' ? areaSizes(opt.area || R.area, [[24, ['4', '3', '2']], [14, ['3', '2']], [0, ['2']]]) : [null];
    const tvCat = opt.tv || 'tv';
    const avoid = opt.avoid || null; // taškas (pvz., virtuvė), nuo kurio poilsio zona tolinama
    // 1) TV vieta: siena be langų, toliau nuo durų ir virtuvės
    const tvs = R.wallCands(tvCat, {
      sizes: tvCat === 'tv-wall' ? [null] : ['240', '200', '160'], allSizes: true, step: 10,
      score: (t) => -R.edgeWins(t.e) * 60 - t.e.items * 80 - (R.doorDist([t.o.x, t.o.y]) < 160 ? 80 : 0) + (avoid ? G.dist([t.o.x, t.o.y], avoid) * 0.15 : centerScore(t) * 0.1) + t.dm.w * 0.1,
    });
    let best = null;
    const tried = [];
    for (const t of tvs) {
      if (tried.some((q) => q.e === t.e && Math.abs(q.s - t.s) < 40)) continue;
      tried.push(t);
      if (tried.length > 24) break;
      R.commit(t);
      const n = t.e.n;
      const front = add([t.o.x, t.o.y], n, t.dm.d / 2);
      // atstumas iki priešingos sienos (spindulys iš TV)
      let wallD = Infinity;
      const far = add(front, n, 5000);
      for (let i = 0; i < R.inner.length; i++) { const x = G.segInter(add(front, n, 1), far, R.inner[i], R.inner[(i + 1) % R.inner.length]); if (x) wallD = Math.min(wallD, G.dist(front, x)); }
      for (const k of sizes) {
        const sd = dimsOf(sofaCat, k);
        const ds = [];
        for (let dd = 225; dd <= 400; dd += 25) ds.push([dd, false]);
        const snap = wallD - sd.d - 0.8;
        if (snap >= 220 && snap <= 480) ds.push([snap, true]);
        for (const [dd, snapped] of ds) for (const off of [0, -30, 30, -60, 60]) {
          if (dd + sd.d > wallD - 0.5) continue;
          const q = add(add(front, n, dd + sd.d / 2), t.e.u, off);
          const rot = rotFromFwd([-n[0], -n[1]]);
          const vw = Math.max(20, Math.min(sd.w, t.dm.w) / 2 - Math.abs(off));
          const vc = -dot(t.e.u, rightOf(rotFromFwd([-n[0], -n[1]]))) * off;
          const zf = (o, w, d) => [{ poly: localRect(o, -w / 2, d / 2, w / 2, d / 2 + 85) }, { poly: localRect(o, vc - vw, d / 2, vc + vw, d / 2 + dd - 1), keep: false }, ...(snapped ? [] : [{ poly: localRect(o, -w / 2 - 10, -d / 2 - 70, w / 2 + 10, -d / 2), must: false }])];
          const c = R.try(sofaCat, q[0], q[1], rot, k, { zones: zf });
          if (!c) continue;
          c.k = k; c.zf = zf;
          const total = t.score + (snapped ? 50 : 0) - Math.abs(dd - 320) * 0.3 - Math.abs(off) * 0.8 + sd.w * 0.15 + (opt.sofaScore ? opt.sofaScore(c) : 0);
          if (!best || total > best.total) best = { sofa: c, tv: t, total };
        }
      }
      if (R.dbg) { R.dbg.push({ tv: [Math.round(t.o.x), Math.round(t.o.y), t.o.rot, t.k], wallD: Math.round(wallD), why: R.why }); R.why = {}; }
      R.remove(t.o);
      if (t.e) t.e.items--;
    }
    if (best) {
      const chk = R.check(best.tv.o, best.tv.dm.w, best.tv.dm.d, best.tv.dm.h, {});
      if (chk) { best.tv.chk = chk; best.tvO = R.commit(best.tv); }
      const sc = R.check(best.sofa.o, best.sofa.dm.w, best.sofa.dm.d, best.sofa.dm.h, { zones: best.sofa.zf });
      if (sc) best.sofa.chk = sc; else best = null;
    }
    if (!best) {
      // be TV: sofa prie sienos
      const c = R.wallCands(sofaCat, { sizes, allSizes: true, zones: frontZone(90), score: (c) => c.e.L * 0.08 - c.e.items * 120 + centerScore(c) * 0.15, step: 10 })[0];
      if (!c) return R.miss(sofaCat, {});
      best = { sofa: c, tv: null };
      R.miss(tvCat, {});
    }
    const sofa = R.commit(best.sofa);
    const out = { sofa };
    if (best.tvO) out.tv = best.tvO;
    const sd = best.sofa.dm, sf = fwdOf(sofa.rot), sr = rightOf(sofa.rot);
    // vaizdo zona tarp sofos ir TV
    if (out.tv) {
      const dd = dot(sub([out.tv.x, out.tv.y], [sofa.x, sofa.y]), sf) - best.tv.dm.d / 2;
      const ww = Math.min(sd.w, best.tv.dm.w);
      R.zones.push({ kind: 'use', owner: sofa.id, poly: localRect(sofa, -ww / 2, sd.d / 2, ww / 2, dd) });
    }
    // staliukas
    for (const cat of ['coffee', 'coffee-round']) {
      const cd = dimsOf(cat);
      const q = add([sofa.x, sofa.y], sf, sd.d / 2 + 42 + cd.d / 2);
      const c = R.try(cat, q[0], q[1], sofa.rot, null, { parent: sofa.id });
      if (c) { out.coffee = R.commit(c); break; }
    }
    if (!out.coffee) R.miss('coffee', { optional: !!opt.noCoffee });
    // kilimas
    for (const k of ['m', 's']) {
      const rd = dimsOf('rug', k);
      const q = add([sofa.x, sofa.y], sf, sd.d / 2 - 25 + rd.w / 2);
      const own = new Set([sofa.id, out.coffee && out.coffee.id]);
      const c = R.try('rug', q[0], q[1], (sofa.rot + 90) % 360, k, { rugOk: (F) => own.has(F.id) || F.cat === 'armchair' || F.cat === 'side-table' || F.cat === 'lamp-floor' || F.cat === 'tv' });
      if (c) { out.rug = R.commit(c); break; }
    }
    out.sd = sd;
    if (!opt.deferExtras) loungeExtras(R, out, opt);
    return out;
  }
  /** Fotelis ir toršeras prie sofos (dedami po pagrindinių baldų, kad neužimtų vietos). */
  function loungeExtras(R, out, opt = {}) {
    if (!out || !out.sofa) return;
    const sofa = out.sofa, sd = out.sd, sf = fwdOf(sofa.rot), sr = rightOf(sofa.rot);
    if (out.coffee && opt.armchair !== false) {
      for (const sg of [1, -1]) {
        const q = add(add([out.coffee.x, out.coffee.y], sr, sg * (55 + 30 + 43)), sf, 0);
        const c = R.try('armchair', q[0], q[1], rotFromFwd([-sr[0] * sg, -sr[1] * sg]), null, { parent: sofa.id, allow: new Set(out.rug ? [out.rug.id] : []), zones: (o, w, d) => [{ poly: localRect(o, -w / 2, d / 2, w / 2, d / 2 + 25) }] });
        if (c) { out.armchair = R.commit(c); break; }
      }
    }
    for (const sg of [1, -1]) {
      const q = add(add([sofa.x, sofa.y], sr, sg * (sd.w / 2 + 25)), sf, -sd.d / 2 + 22);
      const c = R.try('lamp-floor', q[0], q[1], sofa.rot, null, { parent: sofa.id });
      if (c) { R.commit(c); break; }
    }
  }

  /**
   * S42: privalomi įrenginiai kiekvienam kambario tipui – jei plano pagrindinė dalis jų neįdėjo, bandoma vis laisvesnėmis sąlygomis
   * (siauresnė laisva zona priešais, mažesnis dydis, stumdomos durys). Dekoras – tik po šito.
   */
  function ensureRequired(R) {
    const t = R.type, has = (re) => R.placed.some((F) => re.test(F.cat));
    const REQ = {
      kitchen: [[R.area >= 7, /^(fridge|kit-tall)/, ['fridge', 'kit-tall'], null, [75, 60, 50, 40]], [R.area >= 5, /^kit-(base|corner)/, ['kit-base', 'kit-base-low'], ['150', '120', '90'], [105, 80, 65, 55]]],
      wc: [[true, /^toilet/, ['toilet'], null, [55, 45, 35]], [R.area >= 1.2, /^sink|^laundry-sink/, ['sink', 'laundry-sink', 'sink-small'], ['60', '80'], [60, 45, 35, 25]]], // APDAILA K2: 2 m² WC – paskutinė atsarga mažas praustuvas
      bath: [[R.area >= 3, /^(bathtub|shower)/, ['shower', 'shower-sq', 'bathtub'], ['90', '120', '150'], [65, 50, 40, 30]], [R.area >= 3, /^sink/, ['sink'], ['60', '80'], [60, 45, 35, 25]], [true, /^toilet/, ['toilet'], null, [55, 45, 35]]],
      bedroom: [[R.area >= 8, /^bed/, ['bed160', 'bed90'], ['140', '120', '90', '80'], [60, 45, 30]]],
      kids: [[R.area >= 2.5, /^(bed|bunk)/, ['bed90'], R.area >= 6 ? ['90', '80'] : ['90', '80', '160'], [60, 45, 30]]],
      living: [[R.area >= 14, /^sofa/, ['sofa3', 'sofa2'], ['2'], [85, 60, 40]]],
      office: [[R.area >= 6, /^desk/, ['desk'], ['120', '140'], [90, 60, 40]]],
    }[t] || [];
    for (const [need, re, cats, sizes, zs] of REQ) {
      if (!need || has(re)) continue;
      loop: for (const z of zs) for (const cat of cats) {
        if (!DEF(cat)) continue;
        const ks = sizes && (DEF(cat).sizes || []).length ? sizes.filter((k) => DEF(cat).sizes.some((q) => q.k === k)) : [null];
        if (!ks.length) continue;
        const c = R.wallCands(cat, { sizes: ks, allSizes: true, zones: frontZone(z), score: cornerScore, doorShallow: !/^(bed|bunk|sofa|desk)/.test(cat), useOk: true })[0]; // lovai / sofos / stalai – be sumažintos durų zonos (kad durys atsidarytų)
        if (c) { R.commit(c); const i = R.missing.indexOf(cat); if (i >= 0) R.missing.splice(i, 1); break loop; }
      }
    }
    // „Virtuvė su svetaine“ be virtuvės (maža patalpa su laiptais viduryje) – bent trumpas bėgimas prie sienos
    if (t === 'living' && /virtuv/i.test(R.r.name || '') && !R.placed.some((F) => /^kit-/.test(F.cat))) for (const front of [90, 70]) { if (kitchenSet(R, { allowL: false, front })) break; }
    if (/^(bedroom|kids|living|office)$/.test(t)) { // dar viena atsarginė: laisvai kambaryje (ne prie sienos) – kai prie sienų niekur netelpa
      const need = { bedroom: [R.area >= 8, /^bed/, ['bed160', 'bed90'], ['140', '120', '90']], kids: [R.area >= 6, /^(bed|bunk)/, ['bed90'], ['90', '80']], living: [R.area >= 14, /^sofa/, ['sofa3', 'sofa2'], ['2']], office: [R.area >= 6, /^desk/, ['desk'], ['120', '140']] }[t];
      if (need && need[0] && !has(need[1])) loop: for (const zones of t === 'living' ? [aroundZone(30), frontZone(50)] : [aroundZone(30)]) for (const cat of need[2]) { if (!DEF(cat)) continue; const c = R.centerCands(cat, { sizes: need[3], zones, useOk: true, winOk: true, step: 15 })[0]; if (c) { R.commit(c); break loop; } } // siauroje svetainėje sofai užtenka laisvos vietos priekyje
    }
    if (t === 'kitchen' && !R.placed.some((F) => /^(fridge|kit-tall)/.test(F.cat))) { // laisvai stovintis šaldytuvas prie bet kurios sienos
      const c = R.wallCands('fridge', { zones: frontZone(40), score: cornerScore, doorShallow: true, useOk: true })[0]; if (c) R.commit(c);
    }
  }
  function diningSet(R, opt = {}) {
    const keys = areaSizes(opt.area || R.area, [[22, ['10', '8', '6', '4']], [14, ['8', '6', '4']], [9, ['6', '4']], [0, ['4']]]);
    const tgt = opt.target || [R.bb.x0 + R.bb.w / 2, R.bb.y0 + R.bb.h / 2];
    let c = R.centerCands('dining6', { sizes: keys, target: tgt, zones: aroundZone(72), step: 10 })[0];
    if (!c) c = R.centerCands('dining-round', { sizes: ['6', '4'], target: tgt, zones: aroundZone(72), step: 10 })[0];
    // siaurose patalpose – siauresnis praėjimas aplink stalą (60, vėliau 48 cm)
    for (const m of [60, 48]) if (!c) c = R.centerCands('dining6', { sizes: ['4', '6'], target: tgt, zones: aroundZone(m), step: 10 })[0];
    return c ? R.commit(c) : R.miss('dining6', opt);
  }

  /** Lova, kai įprastos taisyklės jos nerado (APDAILA, kritika K2: 11–16 m² miegamasis su dviem stiklinėmis sienomis ir durimis; 3 m² vaikų kambarys): laipsniškai švelninama –
      galvūgalis prie stiklo (winOk), praėjimo zona stiklinėje sienoje nebūtina (glazedZoneOk), siaura šoninė zona, galiausiai – laisvai kambario viduryje galvūgaliu į ilgiausią sieną.
      Tikros durys (ne stiklinės) ir laiptai lieka neliečiami. */
  function bedFallback(R, variants) {
    let base = { glazedZoneOk: true, optional: true };
    const sc = (c) => cornerScore(c) * 0.3 - R.edgeDoors(c.e) * 60 + c.e.L * 0.02;
    const steps = [
      (cat, sizes) => R.wall(cat, Object.assign({ sizes, zones: bedZones(true), score: sc }, base)),
      (cat, sizes) => R.wall(cat, Object.assign({ sizes, zones: bedZones(false), score: sc }, base)),
      (cat, sizes) => R.wall(cat, Object.assign({ sizes, zones: (o, w, d) => [{ poly: localRect(o, -w / 2, d / 2, w / 2, d / 2 + 50) }], score: sc }, base)),
      (cat, sizes) => R.wall(cat, Object.assign({ sizes, score: sc, useOk: true }, base)), // be priėjimo zonų (tikros durų zonos lieka)
      (cat, sizes) => R.center(cat, Object.assign({ sizes, zones: bedZones(false), step: 20, score: (c) => -Math.abs(c.o.x - (R.bb.x0 + R.bb.w / 2)) - Math.abs(c.o.y - (R.bb.y0 + R.bb.h / 2)) }, base)),
      (cat, sizes) => R.center(cat, Object.assign({ sizes, step: 20, useOk: true, score: (c) => -Math.abs(c.o.x - (R.bb.x0 + R.bb.w / 2)) - Math.abs(c.o.y - (R.bb.y0 + R.bb.h / 2)) }, base)),
    ];
    if (R.area < 5) steps.push((cat, sizes) => { const b = R.wall(cat, Object.assign({ sizes, score: sc, useOk: true }, base, { glazedOk: true })); if (b) b.tight = true; return b; }); // ≈ 3 m² kambarys: lova prie sienos, durų zonos nepaisoma (durys atsidaro į kambarį – vaikui miegamasis, ne sandėlis; kitaip kambarys lieka be lovos)
    for (const wo of [false, true]) { // pirma be galvūgalio prie stiklo, tik tada – su juo (it.winForced: baldas stikliniame lange sąmoningai, žr. tests/interjeras-aruodas.js)
      base = { glazedZoneOk: true, optional: true, winOk: wo };
      for (const st of steps) for (const [cat, sizes] of variants) { const b = st(cat, sizes); if (b) { if (wo) b.winForced = true; return b; } }
    }
    return null;
  }
  const PLANS = {
    living(R, ctx, V = {}) {
      if (R.area >= 20) bayNook(R); // erkeris – pirmas (kad virtuvės spintelės neužimtų angos)
      const kitchenHere = R.area >= 22 && (/virtuv/i.test(R.r.name || '') || !ctx.hasKitchen);
      let k = null;
      if (kitchenHere) k = kitchenSet(R, { island: !!V.island && R.area >= 36, preferFar: true, allowL: V.L !== false });
      let dinTarget = null;
      if (k && k.run) {
        const fw = fwdOf(k.run.rot);
        dinTarget = add([k.run.x, k.run.y], fw, k.island ? 380 : 260);
      }
      const wantDining = kitchenHere || (!ctx.hasDining && R.area >= 26);
      let lg = null;
      const lounge = () => { lg = loungeSet(R, { area: kitchenHere ? R.area - 14 : R.area, avoid: k && k.run ? [k.run.x, k.run.y] : null, deferExtras: true }); };
      const dining = () => {
        if (V.farDining && wantDining && !dinTarget) { // didelė svetainė: valgomasis tolimiausiame nuo svetainės baldų kampe (ne centre, kur sustoja sofa + kilimas)
          const lc = R.placed.filter((F) => /^(sofa|tv|rug|coffee)/.test(F.cat)).map((F) => [F.o.x, F.o.y]);
          if (lc.length) { const cx = lc.reduce((a, q) => a + q[0], 0) / lc.length, cy = lc.reduce((a, q) => a + q[1], 0) / lc.length; let best = null;
            for (let x = R.bb.x0 + 60; x < R.bb.x0 + R.bb.w; x += 40) for (let y = R.bb.y0 + 60; y < R.bb.y0 + R.bb.h; y += 40) if (G.inPoly([x, y], R.inner)) { const d = Math.hypot(x - cx, y - cy); if (!best || d > best.d) best = { d, q: [x, y] }; }
            if (best) dinTarget = best.q; } }
        return wantDining && diningSet(R, { target: dinTarget, area: R.area - 16, optional: false });
      };
      if (V.diningFirst) { dining(); lounge(); } else { lounge(); dining(); }
      loungeExtras(R, lg, V.noArmchair ? { armchair: false } : {});
      R.wall('plant', { score: cornerScore, optional: true });
      if (R.area >= 30) R.wall('shelf', { sizes: ['160', '120', '80'], zones: frontZone(60), score: (c) => -c.e.items * 40, optional: true });
    },
    // variantai: išbandomi visi, paliekamas tas, kuriame mažiausiai netilpusių daiktų
    _variants: {
      bedroom: [{}, { smallBed: true, penalty: 60 }], // ankštas miegamasis: mažesnė lova, kad liktų vietos spintai
      living: [{}, { diningFirst: true }, { farDining: true }, { noArmchair: true }, { noArmchair: true, farDining: true }, { island: true }, { island: true, diningFirst: true }, { L: false }, { L: false, diningFirst: true }],
      kitchen: [{}, { noIsland: true }, { noU: true }, { noU: true, noIsland: true }],
      bath: [{}, { order: 1 }, { order: 2 }, { noWasher: true }, { noTub: true }, { noTub: true, noWasher: true }],
    },
    room(R) { const lg = loungeSet(R, { area: R.area, deferExtras: true }); loungeExtras(R, lg); },
    cinema(R) {
      // namų kino komplektas (ekranas prie sienos, sėdynės prieš jį): pagal plotą 2 / 4 / 6 vietų; netelpa – senasis sofos rinkinys
      const cat = R.area >= 22 && R.minSide >= 340 ? 'ik-cinema-six' : R.area >= 12 ? 'ik-cinema-four' : 'ik-cinema-two';
      if (DEF(cat) && R.wall(cat, { zones: frontZone(30), score: (c) => c.e.L * 0.05 - R.edgeDoors(c.e) * 60 - R.edgeWins(c.e) * 40, optional: true })) return;
      loungeSet(R, { sofa: R.area >= 18 ? 'sofaU' : 'sofa3', tv: 'tv-wall', armchair: false });
    },
    kitchen(R, ctx, V = {}) {
      const k = kitchenSet(R, { island: !V.noIsland && R.area >= 16 && R.minSide >= 340, allowL: true, allowU: !V.noU });
      if (!ctx.hasDining && !ctx.livingKitchen && R.area >= 9) {
        const tgt = k && k.run ? add([k.run.x, k.run.y], fwdOf(k.run.rot), 230) : null;
        diningSet(R, { target: tgt, area: R.area - 6, optional: true });
      }
    },
    dining(R) {
      diningSet(R, {});
      R.wall('sideboard', { zones: frontZone(70), score: (c) => c.e.L * 0.05 - R.edgeDoors(c.e) * 20, optional: true });
      if (R.area >= 16) R.wall('china-cabinet', { zones: frontZone(70), score: cornerScore, optional: true });
    },
    bedroom(R, ctx, V = {}) {
      if (R.area >= 14) bayNook(R); // skaitymo kampelis erkeryje
      const a = R.area;
      const keys = V.smallBed ? ['140'] : areaSizes(a, [[15, ['180', '160', '140']], [11, ['160', '140']], [8, ['140']], [0, []]]);
      const bedScore = (c) => centerScore(c) * 0.4 - R.edgeDoors(c.e) * 80 + c.e.L * 0.03 - (R.doorDist([c.o.x, c.o.y]) < 140 ? 100 : 0);
      let bed = keys.length ? R.wall('bed160', { sizes: keys, zones: bedZones(true), score: bedScore, optional: true }) : null;
      if (!bed) bed = R.wall('bed90', { sizes: ['120', '90'], zones: bedZones(false), score: (c) => cornerScore(c) * 0.3 - R.edgeDoors(c.e) * 60, optional: true });
      if (!bed) bed = bedFallback(R, keys.length ? [['bed160', keys], ['bed90', ['120', '90']]] : [['bed90', ['120', '90']]]);
      if (!bed) R.miss('bed90', {});
      if (bed) {
        const dm = N.itemDims(bed), sr = rightOf(bed.rot), bk = fwdOf(bed.rot);
        for (const sg of [-1, 1]) {
          const q = add(add([bed.x, bed.y], sr, sg * (dm.w / 2 + 27)), bk, -dm.d / 2 + 20.6);
          const c = R.try('nightstand', q[0], q[1], bed.rot, null, { parent: bed.id });
          if (c) R.commit(c);
        }
      }
      const wd = R.wall('wardrobe', { sizes: areaSizes(a, [[16, ['300', '250', '200', '150', '100']], [11, ['250', '200', '150', '100']], [0, ['200', '150', '100']]]), zones: frontZone(75), score: (c) => cornerScore(c) * 0.5 - R.edgeWins(c.e) * 30 + c.dm.w * 0.2, optional: a < 8 });
      let wd2 = wd; if (!wd2) wd2 = R.wall('wardrobe', { sizes: ['150', '100'], zones: frontZone(55), score: (c) => cornerScore(c) * 0.5 - R.edgeWins(c.e) * 30, optional: true }); // mažame miegamajame – mažesnė laisva zona priešais
      if (!wd2) wd2 = R.wall('wardrobe', { sizes: ['150', '100'], zones: frontZone(55), glazedZoneOk: true, score: (c) => cornerScore(c) * 0.5 - R.edgeWins(c.e) * 30, optional: true }); // stiklinė siena: spinta šalia, ne prieš praėjimą (K2)
      if (!wd2) wd2 = R.wall('wardrobe', { sizes: ['100'], zones: frontZone(25), useOk: true, score: (c) => cornerScore(c) * 0.5, optional: true }); // ankštas miegamasis: siaura spinta (stumdomos durys) su siauru priėjimu
      if (!wd2) wd2 = R.wall('wardrobe', { sizes: ['100'], zones: frontZone(45), glazedZoneOk: true, useOk: true, doorShallow: true, score: (c) => cornerScore(c) * 0.5, optional: true });
      if (!wd2) { wd2 = R.wall('wardrobe', { sizes: ['100'], zones: frontZone(45), glazedZoneOk: true, winOk: true, useOk: true, doorShallow: true, score: (c) => cornerScore(c) * 0.5, optional: true }); if (wd2) wd2.winForced = true; } // stiklinės sienos miegamasis (K2): bent siaura spinta
      if (wd2) { const mi = R.missing.indexOf('wardrobe'); if (mi >= 0) R.missing.splice(mi, 1); } // atsarginė spinta pastatyta – „netilpo“ nebeberodoma
      if (!wd2 && !R.attic) R.wall('dresser', { zones: frontZone(50), score: (c) => -c.e.items * 30 + cornerScore(c) * 0.2, optional: true }); // bent komoda drabužiams
      if (!wd2 && R.attic && !kneeWardrobe(R)) R.wall('dresser', { zones: frontZone(55), score: (c) => -c.e.items * 30 + cornerScore(c) * 0.2, optional: true }); // pastogėje be spintos – bent komoda drabužiams
      if (a >= 14) R.wall('dresser', { zones: frontZone(60), score: (c) => -c.e.items * 30, optional: true });
    },
    kids(R) {
      let bed = R.wall('bed90', { sizes: R.area >= 11 ? ['120', '90'] : ['90', '80'], zones: bedZones(false), score: (c) => cornerScore(c) * 0.5 - R.edgeDoors(c.e) * 60 - (R.doorDist([c.o.x, c.o.y]) < 140 ? 80 : 0), optional: true });
      if (!bed) bed = bedFallback(R, [['bed90', R.area >= 11 ? ['120', '90'] : R.area >= 5 ? ['90', '80'] : ['90', '80', '160']]]); // < 5 m²: 80×160 vaikiška lova
      if (!bed) R.miss('bed90', {});
      if (bed) {
        const dm = N.itemDims(bed), sr = rightOf(bed.rot), bk = fwdOf(bed.rot);
        for (const sg of [-1, 1]) {
          const q = add(add([bed.x, bed.y], sr, sg * (dm.w / 2 + 27)), bk, -dm.d / 2 + 20.6);
          const c = R.try('nightstand', q[0], q[1], bed.rot, null, { parent: bed.id });
          if (c) { R.commit(c); break; }
        }
      }
      deskSet(R, ['120', '140']);
      if (!R.wall('wardrobe', { sizes: ['150', '100'], zones: frontZone(70), score: (c) => cornerScore(c) * 0.5 - R.edgeWins(c.e) * 30, optional: true }) && R.attic) kneeWardrobe(R);
      R.wall('kids-shelf', { zones: frontZone(50), score: (c) => -c.e.items * 30, optional: true });
      if (R.area >= 12) R.wall('toy-box', { zones: frontZone(50), score: cornerScore, optional: true });
    },
    office(R) {
      deskSet(R, ['160', '140', '120']);
      R.wall('shelf', { sizes: ['160', '120', '80'], zones: frontZone(60), score: (c) => -R.edgeWins(c.e) * 20 - c.e.items * 30, optional: true });
      if (R.area >= 13) R.wall('office-sofa', { zones: frontZone(70), score: (c) => -c.e.items * 40, optional: true });
      if (R.area >= 10) R.wall('filing', { zones: frontZone(60), score: cornerScore, optional: true });
    },
    bath(R, ctx, V = {}) {
      const big = R.area >= 6.5 && R.minSide >= 170;
      const fixScore = (c) => cornerScore(c) * 0.8 - (R.doorDist([c.o.x, c.o.y]) < 120 ? 50 : 0);
      const toilet = () => { for (const hw of [38, 32, 28]) if (!R.placed.some((F) => F.cat === 'toilet')) R.wall('toilet', { zones: (o, w, d) => [{ poly: localRect(o, -hw, d / 2, hw, d / 2 + 55) }, { poly: localRect(o, -Math.min(hw, 36), -d / 2, Math.min(hw, 36), d / 2), door: false }], score: (c) => -c.e.items * 10 + cornerScore(c) * 0.1, optional: hw > 28 }); };
      const sink = () => R.wall('sink', { sizes: R.area >= 7 ? ['100', '80', '60'] : ['80', '60'], zones: frontZone(65), score: (c) => -c.e.items * 10 - R.edgeWins(c.e) * 15 });
      if (big) {
        const tub = V.noTub ? null : R.wall('bathtub', { sizes: ['180', '170', '150'], zones: frontZone(60), score: (c) => fixScore(c) - Math.abs(c.e.L - c.dm.w) * 0.3, optional: true });
        toilet(); sink();
        R.wall('shower', { sizes: ['120', '90'], zones: frontZone(70), score: fixScore, optional: !!tub });
      } else {
        const wet = () => { const s = R.wall('shower', { sizes: ['120', '90'], zones: frontZone(65), score: fixScore, optional: true }); if (!s) R.wall('bathtub', { sizes: ['170', '150'], zones: frontZone(60), score: fixScore, optional: true }) || R.miss('shower', {}); };
        if (V.order === 1) { toilet(); wet(); sink(); } else if (V.order === 2) { toilet(); sink(); wet(); } else { wet(); toilet(); sink(); }
      }
      if (!ctx.hasLaundry && !V.noWasher) R.wall('washer', { zones: frontZone(65), score: (c) => cornerScore(c) * 0.3, optional: true });
      R.wall('towel', { score: (c) => -c.e.items * 5, optional: true });
    },
    wc(R) {
      const tz = (hw) => (o, w, d) => [{ poly: localRect(o, -hw, d / 2, hw, d / 2 + 55) }, { poly: localRect(o, -Math.min(hw, 36), -d / 2, Math.min(hw, 36), d / 2), door: false }];
      for (const hw of [40, 34, 30]) if (!R.placed.some((F) => F.cat === 'toilet')) R.wall('toilet', { zones: tz(hw), score: (c) => -R.edgeDoors(c.e) * 20, optional: hw > 30 });
      R.wall('sink', { sizes: ['60', '80'], zones: frontZone(60), score: (c) => -c.e.items * 10, optional: true }) || R.wall('laundry-sink', { zones: frontZone(55), optional: true });
    },
    hall(R) {
      R.wall('hall-wardrobe', { sizes: ['200', '150', '100'], zones: frontZone(75), score: (c) => cornerScore(c) * 0.3 + c.dm.w * 0.2 - R.edgeWins(c.e) * 20, optional: true });
      R.wall('shoe-bench', { zones: frontZone(60), score: (c) => -R.doorDist([c.o.x, c.o.y]) * 0.05, optional: true });
      const hm = R.wall('hall-mirror', { zones: frontZone(50), score: (c) => -c.e.items * 20, optional: true });
      // prieškambaris be batų vietos – bent batų spintelė; be veidrodžio – sieninis veidrodis virš suolelio / spintelės
      if (!R.placed.some((F) => /^(hall-wardrobe|shoe-)/.test(F.cat))) for (const z of [60, 45]) if (R.wall('shoe-cabinet', { zones: frontZone(z), score: cornerScore, optional: true })) break;
      if (!hm && DEF('mirror')) { const sb = R.placed.find((F) => /^(shoe-|sideboard)/.test(F.cat)); const bw = sb && backWall(R, sb.o); if (bw) wallNear(R, ['mirror'], bw.e, bw.s, { ds: [0, 15, -15, 30, -30] }); }
    },
    corridor(R) {
      // koridorius neturi likti tuščias: batų spintelė (siauresniame – su mažesne laisva zona), komoda ir veidrodis erdvesniame
      let ok = false;
      if (R.minSide >= 170) ok = !!R.wall('shoe-cabinet', { zones: frontZone(90), score: cornerScore, optional: true });
      else if (R.minSide >= 125) ok = !!R.wall('shoe-cabinet', { zones: frontZone(65), score: cornerScore, optional: true });
      if (R.area >= 8 && R.minSide >= 150) { R.wall('sideboard', { zones: frontZone(85), score: (c) => -c.e.items * 30 + cornerScore(c) * 0.1, optional: true }); R.wall('hall-mirror', { zones: frontZone(30), score: (c) => -c.e.items * 20, optional: true }); }
      return ok;
    },
    tech(R) {
      const svc = (cat, o) => { for (const dz of [70, 62]) { const x = R.wall(cat, Object.assign({ zones: frontZone(dz), optional: true }, o)); if (x) return x; } return null; }; // siaurose patalpose – 62 cm aptarnavimo zona
      const hp = svc('heatpump-in', { score: cornerScore });
      svc('elec-panel', { score: (c) => -R.doorDist([c.o.x, c.o.y]) * 0.05 }); // skydas – anksti, kad mažoje patalpoje tikrai tilptų
      svc('recup', { score: cornerScore });
      const wh = svc('water-heater', { score: cornerScore });
      if (!hp && !wh) svc('boiler-gas', { score: cornerScore }); // labai maža patalpa – sieninis katilas (35 cm gylio)
      R.wall('tech-shelf', { zones: frontZone(60), score: (c) => -c.e.items * 20, optional: true });
      // vandens filtras, centrinis dulkių siurblys ir išmaniųjų namų valdiklių spinta – kiek telpa (techninėje patalpoje)
      if (DEF('ik-waterin-inlet')) R.wall('ik-waterin-inlet', { zones: frontZone(60), score: (c) => -R.doorDist([c.o.x, c.o.y]) * 0.04, optional: true }); // vandens įvadas su skaitikliu ir filtru
      if (R.area >= 4 && DEF('ik-heat-manifold') && !(R.p.utilities && R.p.utilities.emit === 'rad')) R.wall('ik-heat-manifold', { zones: frontZone(60), score: (c) => -c.e.items * 20, optional: true }); // grindinio šildymo kolektoriai
      if (R.area >= 5) {
        if (DEF('ik-filter-tank')) R.wall('ik-filter-tank', { zones: frontZone(60), score: cornerScore, optional: true });
        if (R.area >= 8 && DEF('ik-vacuum-unit')) R.wall('ik-vacuum-unit', { zones: frontZone(60), score: cornerScore, optional: true });
        if (DEF('ik-smart-hub')) R.wall('ik-smart-hub', { zones: frontZone(60), score: (c) => -R.doorDist([c.o.x, c.o.y]) * 0.03, optional: true });
      }
    },
    laundry(R) {
      const svc = (cat, o) => { for (const dz of [70, 62]) { const x = R.wall(cat, Object.assign({ zones: frontZone(dz), optional: true }, o)); if (x) return x; } return null; };
      // mažoje skalbykloje – džiovyklė ant skalbyklės (kolona), kitaip dvi mašinos šalia
      const tower = R.area < 4.5 && DEF('ik-laundry-tower') && svc('ik-laundry-tower', { score: cornerScore });
      if (!tower) { svc('washer', { score: cornerScore });
      svc('dryer', { score: cornerScore }); }
      R.wall('laundry-sink', { zones: frontZone(60), score: (c) => -c.e.items * 10, optional: true });
      R.wall('tech-shelf', { zones: frontZone(60), score: (c) => -c.e.items * 20, optional: true });
    },
    storage(R) { for (let i = 0; i < 2; i++) R.wall('tech-shelf', { zones: frontZone(60), score: (c) => -c.e.items * 30 + c.e.L * 0.02, optional: true }); },
    wardrobe(R) {
      let n = 0;
      for (let i = 0; i < 3; i++) if (R.wall('closet-system', { zones: frontZone(70), score: (c) => -c.e.items * 30 + cornerScore(c) * 0.2, optional: true })) n++;
      // siaura drabužinė: mažesnė laisva zona priešais (50 cm) – bent viena sistema, kad kambarys nelikų tuščias
      for (let i = 0; i < 2 && !n; i++) if (R.wall('closet-system', { zones: frontZone(50), score: (c) => -c.e.items * 30 + cornerScore(c) * 0.2, optional: true })) n++;
      // labai maža drabužinė (≈ 2 × 2 m): siauresnė sistema (150 / 120 / 90 cm), mažesnė zona priešais
      for (const w of [150, 120, 90]) for (const fz of [50, 40]) if (!n && R.wall('closet-system', { over: { w, d: 50, h: 230 }, zones: frontZone(fz), score: (c) => -c.e.items * 30 + cornerScore(c) * 0.2, optional: true })) n++;
    },
    garage(R) {
      const gd = R.doors.filter((d) => d.garage);
      let cars = 0;
      for (const d of gd) {
        const n = d.o.w >= 450 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const off = n === 2 ? (i ? 1 : -1) * d.o.w / 4 : 0;
          let done = false;
          for (const [dd, am, doorMid] of [[25, 40], [25, 22], [60, 30], [110, 25], [25, 12], [25, 6], [60, 10], [25, 12, true], [25, 6, true], [60, 6, true], [110, 6, true]]) { // paskutiniai: ankštame garaže nuo vidaus durų lieka 65 cm // automobilis – prie vartų; jei nelenda, giliau į garažą (bet vis tiek link vartų)
            for (const sh of n === 1 ? [0, -30, 30, -60, 60] : [0]) { // garaže su vidaus durimis šone automobilis pasislenka nuo jų
              for (const k of ['suv', 'sedan', 'city']) {
                const cd = dimsOf('car', k);
                const q = add(add(d.c, d.e.u, off + sh), d.e.n, dd + cd.d / 2);
                const c = R.try('car', q[0], q[1], rotFromBack([-d.e.n[0], -d.e.n[1]]), k, { zones: aroundZone(am), allow: new Set(), gateOk: true, doorMid: doorMid && !cars }); // antram automobiliui ankštinimas netaikomas
                if (c) { R.commit(c); cars++; done = true; break; }
              }
              if (done) break;
            }
            if (done) break;
          }
        }
      }
      const gdist = (c) => Math.min(...gd.map((d) => { const P = G.itemPts(c.o, c.dm.w, c.dm.d); return Math.min(...P.map((q, k) => G.proj(q, P[(k + 1) % P.length], d.c).d)); }).concat([1e9]));
      for (const am of [45, 30, 20, 12, 6, 0]) { if (cars) break; const c = R.centerCands('car', { sizes: ['sedan', 'city'], zones: aroundZone(am), gateOk: true, doorMid: am <= 12, step: am <= 12 ? 8 : 20, target: [R.bb.x0 + R.bb.w / 2, R.bb.y0 + R.bb.h / 2] }).find((q) => gdist(q) >= 35); if (c) { R.commit(c); cars++; } } // garažas be automobilio netikras – bent mažiausias (≥ 35 cm nuo vartų)
      R.wall('garage-shelf', { zones: frontZone(60), score: (c) => -R.edgeDoors(c.e) * 50 + cornerScore(c) * 0.2, optional: true });
      R.wall('workbench', { zones: frontZone(70), score: (c) => -c.e.items * 30, optional: true });
      R.wall('bikes', { zones: frontZone(40), score: cornerScore, optional: true });
      R.wall('ev-charger', { score: (c) => -c.e.items * 5, optional: true });
    },
    sauna(R) {
      R.wall('sauna-bench', { zones: frontZone(50), score: (c) => -R.edgeDoors(c.e) * 50 + c.e.L * 0.05, optional: true });
      R.wall('sauna-stove', { zones: frontZone(30), score: (c) => -R.doorDist([c.o.x, c.o.y]) * 0.1 + cornerScore(c) * 0.2, optional: true });
    },
    gym(R) {
      // sporto salės komplektai (kardio / jėga / funkcinė zona) – kiek telpa; likusį plotą užpildo senieji treniruokliai
      const sets = R.area >= 20 ? ['ik-gym-strength', 'ik-gym-cardio', 'ik-gym-functional'] : R.area >= 10 ? ['ik-gym-cardio', 'ik-gym-functional'] : ['ik-gym-functional'];
      let placed = 0;
      for (const c of sets) if (DEF(c) && R.wall(c, { zones: frontZone(40), score: (x) => -x.e.items * 30 + x.e.L * 0.03, optional: true })) placed++;
      if (placed) return;
      R.wall('treadmill', { zones: frontZone(60), score: cornerScore, optional: true });
      R.wall('weight-rack', { zones: frontZone(80), score: (c) => -c.e.items * 40, optional: true });
      R.wall('ex-bike', { zones: frontZone(50), score: (c) => -c.e.items * 30, optional: true });
      R.center('yoga-mat', { optional: true });
    },
  };
  /** Pastogėje, kur aukšta spinta netelpa, – žema spinta po nuožulnia lubų dalimi. */
  function kneeWardrobe(R) {
    let c = null;
    for (const fz of [70, 50]) { c = R.wallCands('wardrobe-knee', { sizes: ['240', '160', '100'], zones: frontZone(fz), score: (c2) => c2.dm.w * 0.3 - R.edgeWins(c2.e) * 30 + cornerScore(c2) * 0.2, optional: true })[0]; if (c) break; }
    if (!c) return null;
    R.missing = R.missing.filter((m) => m !== 'wardrobe');
    return R.commit(c);
  }
  /** Pastogėje – darbo stalas arti stogo lango (šviesa): bonusas pagal atstumą iki artimiausio stoglangio kambaryje. */
  function roofWinBonus(R, pt) {
    if (!R.attic || !N.roofWindows) return 0;
    let best = 999; for (const w of N.roofWindows(R.p)) { if (w.x == null || !G.inPoly([w.x, w.y], R.r.pts)) continue; best = Math.min(best, G.dist([w.x, w.y], pt)); }
    return best < 320 ? Math.max(0, 80 - best * 0.25) : 0;
  }
  function deskSet(R, sizes) {
    const desk = R.wall('desk', { sizes, zones: frontZone(95), score: (c) => (R.edgeWins(c.e) ? 40 : 0) + (R.winUnder(c.e, c.s) ? 30 : 0) + roofWinBonus(R, [c.o.x, c.o.y]) - R.edgeDoors(c.e) * 30 + cornerScore(c) * 0.1, optional: true });
    if (desk) {
      const dm = N.itemDims(desk);
      const q = add([desk.x, desk.y], fwdOf(desk.rot), dm.d / 2 + 22);
      const c = R.try('office-chair', q[0], q[1], (desk.rot + 180) % 360, null, { parent: desk.id });
      if (c) R.commit(c);
    }
    return desk;
  }

  const MISS_W = { toilet: 160, 'kit-base': 200, bed160: 150, bed90: 150, sofa3: 220, dining6: 110 };

  /* ---------- Viešoji sąsaja ---------- */
  N.FURNISH_TYPES = Object.keys(PLANS).filter((k) => k[0] !== '_');
  N.canFurnish = (r) => !!(r && r.type[0] !== '_' && PLANS[r.type] && !N.isOutdoor(r));
  /** Kambario daiktai: to paties aukšto, centras kambaryje. */
  N.roomItems = (p, r) => p.items.filter((it) => it.level === r.level && isFurniture(it) && G.inPoly([it.x, it.y], r.pts));
  /* ---------- Dekoras (pasirinktinai): paveikslai, augalai, kilimai, užuolaidos, pagalvėlės ---------- */
  const CURTAIN_T = new Set(['living', 'room', 'cinema', 'dining', 'bedroom', 'kids', 'office', 'gym']);
  /** Daiktas nugara į vidinę sieną e, centras – atstumu s nuo e.a. */
  function wallTry(R, cat, e, s, opts = {}) {
    const dm = dimsOf(cat, opts.k || null, opts.over);
    if (s - dm.w / 2 < -0.5 || s + dm.w / 2 > e.L + 0.5) return null;
    const pt = add(add(e.a, e.u, s), e.n, dm.d / 2 + 0.6);
    const c = R.try(cat, pt[0], pt[1], rotFromBack([-e.n[0], -e.n[1]]), opts.k || null, Object.assign({ optional: true }, opts));
    if (c) { c.e = e; c.s = s; }
    return c;
  }
  function wallNear(R, cats, e, s, opts) {
    for (const cat of cats) for (const ds of (opts && opts.ds) || [0, 15, -15, 30, -30, 50, -50]) { const c = wallTry(R, cat, e, s + ds, opts); if (c) return R.commit(c); }
    return null;
  }
  /** Siena, į kurią atremtas daiktas (nugara), ir padėtis ant jos. */
  function backWall(R, o) {
    const dm = N.itemDims(o), bk = fwdOf(o.rot);
    const bp = add([o.x, o.y], bk, -dm.d / 2);
    for (const e of R.ie) {
      if (dot(e.n, bk) < 0.99) continue;
      const pr = G.proj(e.a, e.b, bp);
      if (pr.d < 3 && pr.t > 0 && pr.t < 1) return { e, s: dot(sub(bp, e.a), e.u) };
    }
    return null;
  }
  /** Laisva sienos vieta (toliau nuo kitų dekoro daiktų, arčiau sienos vidurio). */
  function freeWall(R, cats, opts = {}) {
    const decor = () => R.placed.filter((F) => /^art|^shelf-deco|^mirror-floor/.test(F.cat)).map((F) => [F.o.x, F.o.y]);
    for (const cat of cats) {
      const ex = decor();
      const c = R.wallCands(cat, Object.assign({ step: 15, optional: true, score: (c) => -Math.abs(c.s - c.e.L / 2) * 0.3 - c.e.items * 40 + Math.min(300, ...ex.map((q) => G.dist(q, [c.o.x, c.o.y])), 300) - (opts.near ? G.dist(opts.near, [c.o.x, c.o.y]) * 0.5 : 0) }, opts))[0];
      if (c && (!opts.maxD || !opts.near || G.dist(opts.near, [c.o.x, c.o.y]) <= opts.maxD)) return R.commit(c);
    }
    return null;
  }
  const cornerPlant = (R, cats) => { for (const cat of cats) { const c = R.wallCands(cat, { step: 10, optional: true, score: cornerScore })[0]; if (c && cornerScore(c) > -25) return R.commit(c); } return null; };
  function curtains(R) {
    const lv = N.getLevel ? N.getLevel(R.p, R.r.level) : null;
    const H = (lv && lv.height) || 270;
    // grindų lygio stiklinės sienos / durys-langai (palangė < 40 cm) – taip pat uždengiami (siūlai / užuolaidos šonuose)
    for (const w of R.wins.concat(R.doors.filter((d) => d.o.kind === 'window' && !d.garage))) {
      const cw = w.o.w + 40;
      const top = Math.round(Math.min(H - 8, (w.o.sill || 0) + (w.o.h || 140) + 25));
      if (top < 120) continue;
      const { o, dm } = R.make('curtain', 0, 0, rotFromBack([-w.e.n[0], -w.e.n[1]]), null, { w: cw });
      const pt = add(add(w.e.a, w.e.u, w.s), w.e.n, dm.d / 2 + 0.6);
      o.x = Math.round(pt[0] * 10) / 10; o.y = Math.round(pt[1] * 10) / 10;
      // ilgos iki grindų; jei po langu stovi baldas – trumpos, iki palangės
      for (const z of [0, w.o.sill || 0]) {
        if (z) o.z = z; else delete o.z;
        o.h = top - z;
        const chk = R.check(o, cw, dm.d, o.h, { winOk: true, useOk: true, glazedOk: true });
        if (chk) { R.commit({ o, chk }); break; }
      }
    }
  }
  /**
   * Erkeriai (kambario kontūro iškyša: 3 kraštinės – trumpa, ilga ≥ 120 cm, trumpa; abu kampai išgaubti): centras ir kryptis iš kambario į erkerio sieną.
   */
  function bayNooks(R) {
    const pts = R.r.pts, n = pts.length, sg = pts.reduce((a, q, i) => { const z = pts[(i + 1) % n]; return a + q[0] * z[1] - z[0] * q[1]; }, 0) >= 0 ? 1 : -1, out = [];
    if (n < 6) return out;
    for (let i = 0; i < n; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % n], p2 = pts[(i + 2) % n], p3 = pts[(i + 3) % n];
      const e0 = sub(p1, p0), e1 = sub(p2, p1), e2 = sub(p3, p2), L0 = Math.hypot(...e0), L1 = Math.hypot(...e1), L2 = Math.hypot(...e2);
      if (L1 < 120 || L0 < 30 || L2 < 30 || L0 > 140 || L2 > 140 || dot(e0, e2) / (L0 * L2) > -0.9) continue;
      const cr = (a, b) => a[0] * b[1] - a[1] * b[0];
      if (cr(e0, e1) * sg <= 0 || cr(e1, e2) * sg <= 0) continue; // abu kampai turi būti išgaubti (iškyša, ne įduba)
      const mid = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2], base = [(p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2], dir = [(mid[0] - base[0]) / (Math.hypot(mid[0] - base[0], mid[1] - base[1]) || 1), (mid[1] - base[1]) / (Math.hypot(mid[0] - base[0], mid[1] - base[1]) || 1)];
      out.push({ c: [(mid[0] + base[0]) / 2, (mid[1] + base[1]) / 2], dir, w: L1, depth: (L0 + L2) / 2 });
    }
    return out;
  }
  /** Erkeryje – apvalus stalas su kėdėmis (svetainė / valgomasis) arba skaitymo kampelis: fotelis + staliukas (miegamasis, kabinetas). */
  function bayNook(R) {
    if (R._bay) return false; R._bay = true;
    const t = R.type;
    for (const b of bayNooks(R).slice(0, 1)) {
      const far = [b.c[0] + b.dir[0] * b.depth / 2, b.c[1] + b.dir[1] * b.depth / 2]; // erkerio sienos vidurys
      const at = (k) => [far[0] - b.dir[0] * k, far[1] - b.dir[1] * k];
      if (/^(living|dining|kitchen)$/.test(t) && b.w >= 180 && DEF('dining-round')) for (const k of [75, 90, 105, 120, 140]) { const q = at(k), c = R.try('dining-round', q[0], q[1], 0, '4', { optional: true, zones: aroundZone(40) }); if (c) { R.commit(c); return true; } }
      const rot = rotFromBack(b.dir);
      for (const k of [42, 55, 70, 90]) { const q = at(k), c = R.try('armchair', q[0], q[1], rot, null, { optional: true, zones: frontZone(45) }); if (c) { R.commit(c); const q2 = add(q, rightOf(rot), 75), c2 = R.try('side-table', q2[0], q2[1], 0, null, { optional: true }); if (c2) R.commit(c2); return true; } }
    }
    return false;
  }
  /** Žaliuzės / roletai vonios, WC, virtuvės, skalbyklos, techninės langams (užuolaidų ten nededame). */
  function blinds(R) {
    const kind = /^(kitchen|bath|wc|laundry)$/.test(R.type) ? 'ik-blind-venetian' : 'ik-blind-roller';
    if (!DEF(kind)) return 0;
    let n = 0;
    for (const w of R.wins) {
      if ((w.o.sill || 0) < 40) continue;
      const bw = w.o.w + 6, bh = (w.o.h || 120) + 4;
      const { o, dm } = R.make(kind, 0, 0, rotFromBack([-w.e.n[0], -w.e.n[1]]), null, { w: bw, h: bh });
      const pt = add(add(w.e.a, w.e.u, w.s), w.e.n, dm.d / 2 + 0.8);
      o.x = Math.round(pt[0] * 10) / 10; o.y = Math.round(pt[1] * 10) / 10; o.z = Math.max(0, (w.o.sill || 0) - 2); o.h = bh;
      const chk = R.check(o, bw, dm.d, bh, { winOk: true, useOk: true, allow: new Set(R.placed.filter((F) => /^(kit-|sink|faucet)/.test(F.cat)).map((F) => F.o.id)) });
      if (chk) { R.commit({ o, chk }); n++; }
    }
    return n;
  }
  /**
   * Šablonų kosmetika (kritika): (1) knygų lentyna techninėje / skalbykloje / sandėlyje / garaže / rūsyje → ūkinė (metalinė) lentyna;
   * (2) atskira biuro kėdė prie stalo, kurio modelis jau turi kėdę (dvi kėdės), ir kėdė prie darbastalio – šalinama. Grąžina pakeistų daiktų skaičių.
   */
  N.templateCosmetics = (p) => {
    let n = 0;
    const util = /^(tech|laundry|storage|garage|pantry)$/;
    for (const it of p.items) {
      if (it.cat !== 'shelf' && it.cat !== 'bookcase') continue;
      const r = p.rooms.find((q) => q.level === it.level && G.inPoly([it.x, it.y], q.pts));
      if (!r || !(util.test(r.type) || (r.level < 0 && !/^(living|bedroom|kids|office|bath|wc|kitchen|dining)$/.test(r.type)))) continue;
      const nc = r.type === 'garage' ? 'garage-shelf' : 'tech-shelf';
      if (!DEF(nc)) continue;
      const dmOld = N.itemDims(it), a = (it.rot || 0) * RAD, f = [-Math.sin(a), Math.cos(a)], nd = DEF(nc).d || 45;
      it.cat = nc; delete it.size; delete it.h; it.w = Math.round(dmOld.w); it.d = nd; delete it.color;
      it.x = Math.round((it.x + f[0] * (nd - dmOld.d) / 2) * 10) / 10; it.y = Math.round((it.y + f[1] * (nd - dmOld.d) / 2) * 10) / 10;
      // mansardoje: naujoji (200 cm) lentyna ne aukštesnė už šlaitą virš jos (g-15-1-4-3: +4 cm per stogą)
      if (N.Attic && N.Attic.info) { const A = N.Attic.info(p); if (A && A.li === it.level) { const c = Math.min(...G.itemPts(it, it.w, it.d).concat([[it.x, it.y]]).map((q) => N.Attic.ceilAt(p, q[0], q[1])).filter((v) => isFinite(v))); if (isFinite(c) && c < N.itemDims(it).h + 5) it.h = Math.max(90, Math.floor((c - 5) / 5) * 5); } }
      n++;
    }
    // (3) fotelis nugara į kambarį (žiūri į sieną iš < 90 cm, o už nugaros ≥ 160 cm laisvos vietos) – pasukamas 180°
    for (const it of p.items) {
      if (it.cat !== 'armchair') continue;
      const r = p.rooms.find((q) => q.level === it.level && G.inPoly([it.x, it.y], q.pts));
      if (!r) continue;
      const a = (it.rot || 0) * RAD, f = [-Math.sin(a), Math.cos(a)];
      const ray = (sg) => { const a0 = [it.x, it.y], a1 = [it.x + f[0] * sg * 1500, it.y + f[1] * sg * 1500]; let m = Infinity; for (let i = 0; i < r.pts.length; i++) { const x = G.segInter(a0, a1, r.pts[i], r.pts[(i + 1) % r.pts.length]); if (x) m = Math.min(m, G.dist(a0, x)); } return m; };
      if (ray(1) < 90 && ray(-1) > 160) { it.rot = ((it.rot || 0) + 180) % 360; n++; }
    }
    const desks = p.items.filter((it) => /^desk/.test(it.cat) || it.cat === 'workbench');
    const kill = p.items.filter((c) => c.cat === 'office-chair' && desks.some((d) => d.level === c.level && Math.hypot(c.x - d.x, c.y - d.y) < Math.max(90, N.itemDims(d).w / 2 + 50)));
    if (kill.length) { p.items = p.items.filter((c) => !kill.includes(c)); n += kill.length; }
    if (n) p._rev = (p._rev || 0) + 1;
    return n;
  };
  /** S23: šablono garažas be automobilio – pridedamas (tik trūkstami daiktai; automobilis – prie vartų). Grąžina pridėtų skaičių. */
  N.ensureCars = (p) => {
    let n = 0;
    for (const r of p.rooms) {
      if (r.type !== 'garage' || N.roomArea(r) < 12 || !N.canFurnish(r)) continue;
      if (N.roomItems(p, r).some((it) => it.cat === 'car')) continue;
      try { const o = N.furnishRoom(p, r, { mode: 'add', lights: false }); n += o.added.filter((it) => it.cat === 'car').length; } catch (e) { console.error('Automobilis', e); }
    }
    if (n) p._rev = (p._rev || 0) + 1;
    return n;
  };
  /**
   * S43 (kritika): šablonuose nuo sienos nutolusios lovos, spintos, lentynos, TV baldai – prie sienos, kuri yra už nugaros (40–100 cm), pristumiami (lova – kartu su naktinėmis
   * spintelėmis ir paveikslu virš galvūgalio). Perkeliama tik jei naujoje vietoje daiktas telpa pagal apstatymo patikrą.
   */
  N.snapToWall = (p) => {
    let n = 0;
    const WALLY = /^(bed(160|180|90|-)|wardrobe|hall-wardrobe|bookcase|shelf$|dresser|sideboard|tv$|kit-tall|fridge|closet-system)/, COMP = /^(nightstand|lamp-table|art|art-wide|art-set)/;
    for (const it of p.items.slice()) {
      if (!WALLY.test(it.cat) || it.parent || it.z != null) continue;
      const r = p.rooms.find((q) => q.level === it.level && G.inPoly([it.x, it.y], q.pts));
      if (!r || N.isOutdoor(r) || /^(garage|storage|tech)$/.test(r.type) && /^(bed|wardrobe)/.test(it.cat)) continue;
      const dm = N.itemDims(it), a = (it.rot || 0) * RAD, f = [-Math.sin(a), Math.cos(a)], u = [Math.cos(a), Math.sin(a)];
      const bk = [it.x - f[0] * dm.d / 2, it.y - f[1] * dm.d / 2], far = [bk[0] - f[0] * 200, bk[1] - f[1] * 200];
      let hit = Infinity;
      for (let i = 0; i < r.pts.length; i++) { const x = G.segInter(bk, far, r.pts[i], r.pts[(i + 1) % r.pts.length]); if (x) hit = Math.min(hit, G.dist(bk, x)); }
      if (!isFinite(hit)) continue;
      const g = N.levelGeom(p, it.level); let half = 6, bd = 1e9;
      const hp = [bk[0] - f[0] * hit, bk[1] - f[1] * hit];
      for (const w of g.walls) { const pr = G.proj(w.a, w.b, hp); if (pr.d < bd) { bd = pr.d; half = (w.t || 12) / 2; } }
      const gap = hit - half;
      if (gap < 35 || gap > 110) continue;
      const mv = gap - 1, moved = Object.assign({}, it, { x: it.x - f[0] * mv, y: it.y - f[1] * mv });
      const R = roomCtx(p, r, { skip: new Set([it.id]) });
      if (!R.check(moved, dm.w, dm.d, dm.h, { useOk: true, doorShallow: true, winOk: /^(bed|tv|sideboard|dresser)/.test(it.cat) })) continue;
      const comps = /^bed/.test(it.cat) ? p.items.filter((c) => c !== it && c.level === it.level && COMP.test(c.cat) && Math.abs((c.x - it.x) * u[0] + (c.y - it.y) * u[1]) <= dm.w / 2 + 70 && ((c.x - it.x) * f[0] + (c.y - it.y) * f[1]) < -dm.d / 2 + 70) : [];
      it.x = Math.round(moved.x * 10) / 10; it.y = Math.round(moved.y * 10) / 10;
      for (const c of comps) { c.x = Math.round((c.x - f[0] * mv) * 10) / 10; c.y = Math.round((c.y - f[1] * mv) * 10) / 10; }
      n++;
    }
    if (n) p._rev = (p._rev || 0) + 1;
    return n;
  };
  /** Ar už spintelių bėgimo (kit-*) yra langas – tada priešsienio plytelės nebraižomos (K25 / S12). */
  const winBehind = (p, it) => {
    const dm = N.itemDims(it), a = (it.rot || 0) * RAD, u = [Math.cos(a), Math.sin(a)], f = [-Math.sin(a), Math.cos(a)];
    return p.openings.some((o) => { if (o.kind !== 'window' || o.level !== it.level || (o.sill || 0) >= 215) return false; const rel = [o.x - it.x, o.y - it.y], su = dot(rel, u), sf = dot(rel, f); return sf <= 5 && sf >= -(dm.d / 2 + 70) && Math.abs(su) < dm.w / 2 + o.w / 2 - 10; });
  };
  /** Apatinių virtuvės modulių žyma `win` (priešsienio plytelės ten, kur už jų langas, nepiešiamos). */
  N.markKitchenWindows = (p) => { let n = 0; for (const it of p.items) if (it.cat === 'kit-base-low') { const w = winBehind(p, it); if (!!it.win !== w) { if (w) it.win = true; else delete it.win; n++; } } if (n) p._rev = (p._rev || 0) + 1; return n; };
  /**
   * K9 (kritika): virtuvės spintelės su viršutinėmis neturi stovėti prieš langą. Bėgimas, kurio gale yra langas, perpjaunamas:
   * kairė / dešinė dalis lieka su viršutinėmis, dalis po langu – apatinės (kriauklė po langu), kaitlentė su gartraukiu – didesnėje aklinoje dalyje.
   * Grąžina pataisytų bėgimų skaičius. Idempotentiška.
   */
  N.kitchenWindowFix = (p, level) => {
    let n = N.tallWindowFix(p, level);
    const kinds = new Set(['kit-base']);
    for (const it of p.items.slice()) {
      if (!kinds.has(it.cat) || (level != null && it.level !== level)) continue;
      const dm = N.itemDims(it), a = (it.rot || 0) * RAD, u = [Math.cos(a), Math.sin(a)], f = [-Math.sin(a), Math.cos(a)];
      const W = dm.w, hits = [];
      for (const o of p.openings) {
        if (o.kind !== 'window' || o.level !== it.level || (o.sill || 0) >= 215) continue;
        const rel = [o.x - it.x, o.y - it.y], su = dot(rel, u), sf = dot(rel, f);
        if (sf > 5 || sf < -(dm.d / 2 + 70)) continue; // langas – už spintelių (sienoje, kuriai jos atremtos)
        if (Math.abs(su) >= W / 2 + o.w / 2 - 10) continue;
        hits.push([su - o.w / 2 - 8, su + o.w / 2 + 8]);
      }
      if (!hits.length) continue;
      let lo = Math.min(...hits.map((h) => h[0])), hi = Math.max(...hits.map((h) => h[1]));
      lo = Math.max(lo, -W / 2); hi = Math.min(hi, W / 2);
      if (lo - -W / 2 < 40) lo = -W / 2;
      if (W / 2 - hi < 40) hi = W / 2;
      const piece = (cat, a0, a1, fx) => { const c = (a0 + a1) / 2, o = Object.assign({}, it, { id: N.uid('i'), cat, x: Math.round((it.x + u[0] * c) * 10) / 10, y: Math.round((it.y + u[1] * c) * 10) / 10, w: Math.round(a1 - a0), auto: it.auto }); if (fx) o.fx = fx; else delete o.fx; delete o.size; return o; };
      const parts = [];
      if (lo > -W / 2) parts.push(piece('kit-base', -W / 2, lo, null));
      parts.push(piece('kit-base-low', lo, hi, hi - lo >= 80 ? 'sink' : 'none')); parts[parts.length - 1].win = true;
      if (hi < W / 2) parts.push(piece('kit-base', hi, W / 2, null));
      // kaitlentė + gartraukis – plačiausioje dalyje su viršutinėmis (akla siena); kitos – be įrenginių
      const withUp = parts.filter((q) => q.cat === 'kit-base').sort((x, y) => y.w - x.w);
      withUp.forEach((q, i) => { q.fx = i === 0 && q.w >= 60 ? 'hob' : 'none'; });
      // K28: kaitlentė visada. Jei nelieka aklos dalies ≥ 60 cm su viršutinėmis: platesnė dalis po langu gauna ir kaitlentę, ir kriauklę (be gartraukio),
      // kitaip – kaitlentė didžiausioje likusioje dalyje (be gartraukio, jei siauresnė už 60), o kriauklė lieka po langu.
      if (!withUp.some((q) => q.fx === 'hob')) {
        const mid = parts.find((q) => q.cat === 'kit-base-low');
        if (mid && mid.w >= 120) delete mid.fx; // numatytasis modulis: kriauklė + kaitlentė
        else if (withUp.length) withUp[0].fx = 'hob';
        else if (mid) mid.fx = 'hob';
      }
      const i0 = p.items.indexOf(it);
      p.items.splice(i0, 1, ...parts);
      n++;
    }
    if (n) p._rev = (p._rev || 0) + 1;
    return n;
  };
  /** KV (kritikas K9): aukšta spinta su technika / viršutinės spintelės neuždengia lango. Langai dažnai pridedami jau po virtuvės
   *  (šablono pataisos – šviesai, evakuacijai), todėl kolona perkeliama į aklą sienos vietą (plotis ir kaina tie patys), o jei tokios
   *  nėra – susiaurinama iki aklos dalies (≥ 60 cm), kitaip lieka 60 cm šaldytuvas arba nuimama (viršutinės). Grąžina pataisytų skaičių. */
  N.tallWindowFix = (p, level) => {
    let n = 0;
    const geo = {}, lg = (l) => geo[l] || (geo[l] = N.levelGeom(p, l));
    const zOfIt = (it) => (it.z != null ? it.z : (N.ITEMS[it.cat] || {}).z || 0);
    // persidengimas su langu (cm) – ta pati logika, kaip kritiko teste: prie tos pačios sienos ir aukščiai persidengia
    const winHit = (it) => {
      const d = N.itemDims(it), z0 = zOfIt(it), P = G.itemPts(it, d.w, d.d);
      return lg(it.level || 0).openings.some((at) => {
        const o = at.o, w = at.wall;
        if (o.kind !== 'window' || !w) return false;
        if (z0 + d.h <= (o.sill || 0) + 5 || z0 >= (o.sill || 0) + (o.h || 0) - 5) return false;
        const L = G.dist(w.a, w.b);
        if (!L || Math.min(...P.map((q) => G.proj(w.a, w.b, q).d)) > (w.t || 20) / 2 + 16) return false;
        const al = P.map((q) => ((q[0] - w.a[0]) * (w.b[0] - w.a[0]) + (q[1] - w.a[1]) * (w.b[1] - w.a[1])) / L);
        return Math.min(Math.max(...al), at.along + o.w / 2) - Math.max(Math.min(...al), at.along - o.w / 2) > 9;
      });
    };
    for (const it of p.items.slice()) {
      if (!/^(kit-tall|kit-upper|hood|kit-hood|pantry)/.test(it.cat) || (level != null && it.level !== level) || !winHit(it)) continue;
      const li = it.level || 0, g = lg(li);
      const r = p.rooms.find((q) => q.level === li && q.pts.length >= 3 && G.inPoly([it.x, it.y], q.pts));
      if (!r) continue;
      const solid = p.items.filter((o) => { if (o === it || o.level !== li) return false; const c = N.ITEMS[o.cat]; if (!c || c.ceiling || c.outdoor || c.sym === 'rug' || /rug|curtain|mirror|picture/i.test(c.model || '')) return false; const dm = N.itemDims(o); return (o.z != null ? o.z : c.z || 0) < 210 && dm.h > 15; }).map((o) => { const dm = N.itemDims(o); return G.itemPts(o, dm.w, dm.d); });
      const walls = g.walls.filter((w) => w.kind !== 'fence' && G.dist(w.a, w.b) > 1);
      const doors = g.openings.filter((a) => a.o.kind === 'door' && a.wall).map((a) => { const L = G.dist(a.wall.a, a.wall.b), c = [a.wall.a[0] + ((a.wall.b[0] - a.wall.a[0]) * a.along) / L, a.wall.a[1] + ((a.wall.b[1] - a.wall.a[1]) * a.along) / L], h = (a.o.w || 90) / 2 + 2; return [[c[0] - h, c[1] - h], [c[0] + h, c[1] - h], [c[0] + h, c[1] + h], [c[0] - h, c[1] + h]]; });
      const start = { x: it.x, y: it.y, rot: it.rot || 0, w: it.w };
      const issues = () => (N.FurnCheck ? N.FurnCheck.compute(p, li).length : 0); // ne run(): tas kešuoja pagal p._rev
      const all0 = issues();
      const fits = () => {
        const dm = N.itemDims(it), P = G.itemPts(it, dm.w - 1, dm.d - 1);
        const Ps = G.itemPts(it, Math.max(1, dm.w - 5), Math.max(1, dm.d - 5));
        if (walls.some((w) => Ps.some((q) => { const pr = G.proj(w.a, w.b, q), L = G.dist(w.a, w.b); return pr.d < (w.t || 10) / 2 - 0.5 && pr.t * L > 1 && pr.t * L < L - 1; }))) return false;
        return insidePoly(P, r.pts) && !winHit(it) && !solid.some((Q) => overlap(P, Q, 1)) && !doors.some((Q) => overlap(P, Q, 1)) && (++checks > 8 || issues() <= all0);
      };
      let checks = 0; // brangi baldų patikra – ne daugiau 8 kartų vienam daiktui
      const place = () => {
        const dm = N.itemDims(it);
        const cand = [];
        for (const w of walls) {
          const L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
          if (L < dm.w) continue;
          let nv = [-u[1], u[0]];
          const ctr = [(w.a[0] + w.b[0]) / 2 + nv[0] * ((w.t || 10) / 2 + 8), (w.a[1] + w.b[1]) / 2 + nv[1] * ((w.t || 10) / 2 + 8)];
          if (!G.inPoly(ctr, r.pts)) nv = [-nv[0], -nv[1]];
          const rot = ((Math.round((Math.atan2(-nv[0], nv[1]) * 180) / Math.PI) % 360) + 360) % 360, gap = (w.t || 10) / 2 + dm.d / 2 + 0.5;
          for (let s = dm.w / 2; s <= L - dm.w / 2; s += 5) {
            const x = w.a[0] + u[0] * s + nv[0] * gap, y = w.a[1] + u[1] * s + nv[1] * gap;
            // arčiausiai buvusios vietos ir ta pačia kryptimi (virtuvės eilėje)
            cand.push({ x, y, rot, v: Math.hypot(x - start.x, y - start.y) + (rot === ((start.rot % 360) + 360) % 360 ? 0 : 150) });
          }
        }
        let tried = 0;
        for (const c of cand.sort((a, b) => a.v - b.v)) {
          it.x = Math.round(c.x * 10) / 10; it.y = Math.round(c.y * 10) / 10; it.rot = c.rot;
          if (!G.inPoly([it.x, it.y], r.pts)) continue;
          if (fits()) return true;
          if (++tried > 400) break;
        }
        it.x = start.x; it.y = start.y; it.rot = start.rot;
        return false;
      };
      let ok = place();
      if (!ok) {
        const W = N.itemDims(it).w, a = (start.rot * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)];
        for (let w = Math.floor((W - 5) / 5) * 5; w >= 60 && !ok; w -= 5) {
          for (const sg of [-1, 1]) {
            it.w = w; it.x = Math.round((start.x + u[0] * sg * (W - w) / 2) * 10) / 10; it.y = Math.round((start.y + u[1] * sg * (W - w) / 2) * 10) / 10;
            if (!winHit(it)) { ok = true; break; }
          }
        }
        if (!ok) { it.w = start.w; it.x = start.x; it.y = start.y; }
      }
      if (!ok) {
        if (/^(kit-tall|pantry)/.test(it.cat) && !p.items.some((o) => o.level === li && o.cat === 'fridge' && G.inPoly([o.x, o.y], r.pts))) { it.cat = 'fridge'; delete it.w; delete it.d; delete it.h; ok = place(); if (!ok) { it.cat = 'kit-base'; it.w = 60; ok = !winHit(it); } }
        else { p.items.splice(p.items.indexOf(it), 1); ok = true; }
      }
      if (ok) n++;
    }
    if (n) p._rev = (p._rev || 0) + 1;
    return n;
  };
  /* Šablonas visur tas pats (kortelė, atidarymas, patikros): kolona nuo lango patraukiama jau kuriant. p-sablonai.js įkeliamas vėliau. */
  if (typeof document !== 'undefined' && document.addEventListener) {
    const wrapBuilds = () => {
      if (!N.TplPlus || !N.TplPlus.all) return;
      for (const t of N.TplPlus.all()) {
        if (t._kv || typeof t.build !== 'function') continue;
        const b0 = t.build;
        t._kv = true;
        t.build = function (...a) { const p = b0.apply(this, a); try { N.tallWindowFix(p); } catch (e) { console.error('Kolona prie lango', e); } return p; };
      }
    };
    document.addEventListener('DOMContentLoaded', wrapBuilds);
  }
  /** Veidrodis su apšvietimu virš kiekvieno praustuvo (vonia, WC, skalbykla): tikrame name jis visada yra. */
  function mirrorsOver(R) {
    if (!DEF('mirror')) return 0;
    let n = 0;
    for (const F of R.placed.filter((q) => q.cat === 'sink' || q.cat === 'sink2')) {
      const bw = backWall(R, F.o); if (!bw) continue;
      const w2 = F.cat === 'sink2' ? [-35, 35] : [0];
      for (const d of w2) if (wallNear(R, ['mirror'], bw.e, bw.s + d, { ds: [0, 8, -8, 20, -20] })) n++;
    }
    return n;
  }
  function decorRoom(R) {
    const t = R.type;
    const P = (cat) => R.placed.filter((F) => F.cat === cat).map((F) => F.o);
    // pagalvėlės ant sofų
    for (const F of R.placed) if ((DEF(F.cat) || {}).model === 'sofa') F.o.pillows = F.cat === 'sofa2' || F.cat === 'sofa-bed' ? 2 : 3;
    if (/^(living|dining|kitchen|bedroom|office|room)$/.test(t)) { try { bayNook(R); } catch (e) { console.error('Erkeris', e); } }
    if (CURTAIN_T.has(t)) curtains(R);
    else if (/^(kitchen|bath|wc|laundry|storage)$/.test(t)) blinds(R);
    if (t === 'living' || t === 'cinema' || t === 'room') {
      for (const so of [...P('sofa3'), ...P('sofa2')]) { const bw = backWall(R, so); if (bw) wallNear(R, ['art-wide', 'art'], bw.e, bw.s, {}); }
      const din = P('dining6')[0] || P('dining-round')[0];
      if (din) freeWall(R, ['art-set', 'art'], { near: [din.x, din.y], maxD: 260 });
      if (R.area >= 18) cornerPlant(R, ['plant-big', 'plant']);
      if (R.area >= 30) cornerPlant(R, ['plant', 'plant-small']);
    } else if (t === 'dining') {
      freeWall(R, ['art-wide', 'art-set', 'art'], {});
      cornerPlant(R, ['plant', 'plant-small']);
    } else if (t === 'bedroom') {
      for (const b of [...P('bed160'), ...P('bed90')]) {
        const bw = backWall(R, b); if (bw) wallNear(R, b.cat === 'bed160' ? ['art-wide', 'art'] : ['art'], bw.e, bw.s, {});
        const dm = N.itemDims(b), fw = fwdOf(b.rot);
        for (const k of b.cat === 'bed160' ? ['m', 's'] : ['s']) {
          const rd = dimsOf('rug', k);
          const ctr = add([b.x, b.y], fw, dm.d / 2 - rd.w / 2 + 50);
          const c = R.try('rug', ctr[0], ctr[1], (b.rot + 90) % 360, k, { rugOk: (F) => F.id === b.id || F.cat === 'nightstand', optional: true });
          if (c) { R.commit(c); break; }
        }
      }
      freeWall(R, ['mirror-floor'], {});
      cornerPlant(R, ['plant', 'plant-small']);
    } else if (t === 'kids') {
      const c = R.centerCands('rug', { sizes: ['r', 's'], target: [R.bb.x0 + R.bb.w / 2, R.bb.y0 + R.bb.h / 2], step: 10, optional: true })[0];
      if (c) R.commit(c);
      for (const d of P('desk')) { const bw = backWall(R, d); if (bw) wallNear(R, ['shelf-deco'], bw.e, bw.s, {}); }
      freeWall(R, ['art-set', 'art'], {});
    } else if (t === 'office') {
      for (const d of P('desk')) { const bw = backWall(R, d); if (bw) wallNear(R, ['shelf-deco', 'art'], bw.e, bw.s, {}); }
      freeWall(R, ['art'], {});
      cornerPlant(R, ['plant', 'plant-small']);
    } else if (t === 'hall') {
      freeWall(R, ['mirror-floor', 'art'], {});
      if (R.area >= 6) cornerPlant(R, ['plant', 'plant-small']);
    } else if (t === 'corridor') {
      const n = Math.max(1, Math.min(3, Math.floor((R.longE ? R.longE.L : 0) / 300)));
      for (let i = 0; i < n; i++) freeWall(R, ['art'], {});
      const e = R.longE;
      if (e && R.minSide >= 110) {
        const rot = rotFromBack(e.u);
        const c = R.centerCands('rug-runner', { rots: [rot], target: [R.bb.x0 + R.bb.w / 2, R.bb.y0 + R.bb.h / 2], step: 10, optional: true })[0];
        if (c) R.commit(c);
      }
    } else if (t === 'bath') {
      mirrorsOver(R);
      if (R.area >= 6) cornerPlant(R, ['plant-small']);
    } else if (t === 'kitchen') {
      freeWall(R, ['art'], {});
    }
    // buities smulkmenos (interjero katalogas): laikrodis, skalbinių krepšys, šiukšliadėžė, žurnalų stovas, šaldiklis pagalbinėse patalpose
    const IKD = (id) => DEF(id) ? id : null, ok = (a) => a.filter(IKD);
    if (/^(living|dining|kitchen|office)$/.test(t) && R.area >= 9) freeWall(R, ok(['ik-clock-round', 'ik-clock-minimal']), {});
    if ((t === 'bath' && R.area >= 5) || (t === 'laundry' && R.area >= 6)) cornerPlant(R, ok(['ik-basket-hamper']));
    if (t === 'kitchen' && R.area >= 9) cornerPlant(R, ok(['ik-basket-bin']));
    if (t === 'bath' && R.area >= 6) cornerPlant(R, ok(['ik-bathacc-scale']));
    if (t === 'wc' || t === 'laundry') mirrorsOver(R);
    if (t === 'hall' && R.area >= 4) cornerPlant(R, ok(['ik-household-boottray']));
    if (/^(laundry|tech|storage)$/.test(t) && R.area >= 6) cornerPlant(R, ok(['ik-household-mop', 'ik-household-broom']));
    if (t === 'laundry' && R.area >= 5) cornerPlant(R, ok(['ik-laundry-dryrack']));
    if (t === 'living' && R.area >= 22) cornerPlant(R, ok(['ik-basket-magazine']));
    if (/^(tech|storage|laundry|garage)$/.test(t) && R.area >= 6) cornerPlant(R, ok(['ik-freezer-chest']));
  }

  function context(p, r) {
    const lv = p.rooms.filter((x) => !N.isOutdoor(x));
    return {
      hasKitchen: lv.some((x) => x.type === 'kitchen'),
      hasDining: lv.some((x) => x.type === 'dining' && x.level === r.level),
      hasLaundry: lv.some((x) => x.type === 'laundry'),
      livingKitchen: lv.some((x) => x.type === 'living' && x.level === r.level && /virtuv/i.test(x.name || '')),
    };
  }
  /**
   * Šviestuvai: naujų nededame – inžinerija (N.Eng) pati sugeneruoja šviestuvų taškus patalpoms be katalogo šviestuvų
   * (pakabinamus virš stalo ir salos), o patalpose su katalogo šviestuvais naudoja juos. Kad nebūtų neatitikimų,
   * esamus pakabinamus šviestuvus perkeliame virš perstatyto valgomojo stalo / salos. Grąžina perkeltų skaičių.
   */
  function alignPendants(p, r) {
    const inR = (it) => it.level === r.level && G.inPoly([it.x, it.y], r.pts);
    const pend = p.items.filter((it) => inR(it) && /^(pendant|chandelier|ikPendant)$/.test((DEF(it.cat) || {}).model || ''));
    if (!pend.length) return 0;
    const tables = p.items.filter((it) => inR(it) && (/^dining/.test(it.cat) || /^kit-island/.test(it.cat))).sort((a, b) => (/^dining/.test(b.cat) ? 1 : 0) - (/^dining/.test(a.cat) ? 1 : 0));
    const used = new Set();
    let n = 0;
    for (const t of tables) {
      const over = pend.find((q) => !used.has(q.id) && G.dist([q.x, q.y], [t.x, t.y]) < 60);
      if (over) { used.add(over.id); continue; }
      const free = pend.filter((q) => !used.has(q.id) && !tables.some((t2) => G.dist([q.x, q.y], [t2.x, t2.y]) < 60)).sort((a, b) => G.dist([a.x, a.y], [t.x, t.y]) - G.dist([b.x, b.y], [t.x, t.y]))[0];
      if (!free) continue;
      free.x = t.x; free.y = t.y; used.add(free.id); n++;
    }
    return n;
  }
  /* ---------- Galutinė patikra (N.FurnCheck): praėjimai, durys, priėjimas prie baldų ----------
     Kambariui apstačius, jo pastabos taisomos: pirmiausia baldas pastumiamas išilgai savo ašies,
     jei nepadeda – pašalinamas mažiau svarbus daiktas (augalai, toršerai, naktinės spintelės…). Pagrindiniai baldai nešalinami. */
  const FC_KEY = /^(bed|sofa|dining|table-|kit-|island|fridge|toilet|wc|shower|bath|basin|sink|washer|dryer|stairs)/;
  const FC_LOW = ['plant', 'plant-small', 'lamp-floor', 'shelf-deco', 'mirror-floor', 'toy-box', 'kids-shelf', 'pouf', 'side-table', 'nightstand', 'art', 'art-wide', 'art-set', 'coffee', 'armchair', 'bench', 'towel', 'garage-shelf', 'workbench', 'desk-chair', 'bookshelf', 'dresser', 'shoe', 'tv'];
  const fcRank = (it, r) => { const i = FC_LOW.findIndex((k) => it.cat === k || it.cat.startsWith(k + '-')); return i >= 0 ? i : 50; };
  /** Antriniai vonios įrenginiai: skalbyklė vonioje ir vonia, jei yra ir dušas – tankioje patalpoje išimami paskutiniai. */
  const fcSecond = (p, it, r) => it.cat === 'washer' || (it.cat === 'bathtub' && N.roomItems(p, r).some((q) => q.cat === 'shower'));
  const fcRemovable = (it, r, p) => (p && /^(bath|wc)$/.test(r.type) && fcSecond(p, it, r)) || !FC_KEY.test(it.cat) && !(it.cat.startsWith('wardrobe') && /bed/.test(r.type)) && !(/^desk/.test(it.cat) && r.type === 'office') && !(it.cat === 'car' && r.type === 'garage'); // automobilis – garažo paskirtis: jis perstumiamas, o ne išimamas
  /** Kolonos pusė (cm) su 3 cm rezervu: iš gaminio kodo (SHS100 → 10 cm skerspjūvis), kitaip 7 cm. */
  N.colHalf = (c) => { const m = /(\d{2,3})/.exec(String(c.product || '')); return (m ? +m[1] / 20 : 5) + 2; };
  /** Ar daiktas telpa po stogo nuolydžiu (pastogės aukšte): visų kampų lubų aukštis ≥ daikto viršus + 2 cm. */
  function roofOk(p, it) {
    const att = N.Attic && N.Attic.info ? N.Attic.info(p) : null;
    if (!att || att.li !== it.level || !N.Attic.ceilAt) return true;
    const dm = N.itemDims(it), top = (it.z != null ? it.z : (DEF(it.cat) || {}).z || 0) + (/^(bed|crib|bunk)/.test(it.cat) ? Math.min(dm.h, 65) : dm.h); // lovai – čiužinio aukštis (galvūgalis gali būti žemas)
    return G.itemPts(it, dm.w, dm.d).every((q) => N.Attic.ceilAt(p, q[0], q[1]) >= top + 2) && headOk(p, it);
  }
  /** Ta pati lovos galvūgalio taisyklė kaip apstatant (≥ 160 cm) – ir perkeliant: kitaip vėlesnis perstūmimas pakišdavo galvą po šlaitu (g-15-1-3-2: 152 cm). */
  function headOk(p, it) {
    if (!/^bed/.test(it.cat) || /knee/.test(it.cat)) return true;
    const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180;
    return [-0.4, 0, 0.4].every((sx) => [-dm.d / 2 + 8, -dm.d / 2 + 55].every((yy) => { const q = G.rot([sx * dm.w, yy], a); return N.Attic.ceilAt(p, q[0] + it.x, q[1] + it.y) >= 160; }));
  }
  function fcFix(p, li, roomIds, opt = {}) {
    const FC = N.FurnCheck;
    if (!FC || !FC.compute) return { moved: 0, removed: [] };
    // S23: garaže „praėjimas tarp durų“ (asmeninės durys ↔ vartai) automobilio nešalina – automobilis stovi prie vartų, vartų zona jam ne kliūtis
    const fcCompute = (pp, l) => FC.compute(pp, l).filter((x) => !(x.kind === 'pass' && (pp.rooms.find((r) => r.id === x.room) || {}).type === 'garage'));
    const out = { moved: 0, removed: [] };
    const rooms = p.rooms.filter((r) => roomIds.includes(r.id));
    const hard = (iss) => iss.filter((x) => x.kind === 'wall' || x.kind === 'item' || x.kind === 'door' || x.kind === 'roof').length;
    let iss = fcCompute(p, li);
    const fcPassOk = new Map();
    const roomOfIss = (x) => rooms.find((r) => r.id === x.room) || null;
    const inside = (it, r) => { const d = N.itemDims(it); return G.itemPts(it, d.w, d.d).every((q) => G.inPoly(q, r.pts) || G.distToPoly && G.distToPoly(q, r.pts) < 1.5); };
    // jei daiktas po stogo nuolydžiu netelpa – sumažina jo aukštį (spintos, dušas, veidrodis ...; ≥ 70 % standartinio arba ≥ 90 cm); true, jei dabar telpa
    const fitRoof = (it) => {
      if (roofOk(p, it)) return true;
      const att = N.Attic && N.Attic.info ? N.Attic.info(p) : null, dm0 = N.itemDims(it);
      if (!att || att.li !== it.level || it.h || /^(stairs|sofa|armchair|table|dining|chair|stool)/.test(it.cat)) return false;
      const lim = Math.min(...G.itemPts(it, dm0.w, dm0.d).map((q) => N.Attic.ceilAt(p, q[0], q[1]))) - 3 - (it.z != null ? it.z : (DEF(it.cat) || {}).z || 0);
      if (!(lim >= Math.min(0.7 * dm0.h, 90))) return false;
      it.h = Math.floor(lim);
      return headOk(p, it);
    };
    for (let guard = 0; guard < 14; guard++) {
      const rel = iss.filter((x) => roomOfIss(x) && !(x.kind === 'pass' && fcPassOk.get(x.room) === false));
      if (!rel.length) break;
      const cands = [];
      const push = (it, r) => { if (it && (it.auto || opt.any) && !N.ITEMS[it.cat].stairs && !cands.some((c) => c.it === it)) cands.push({ it, r }); };
      for (const x of rel) if (x.id) {
        const r0 = roomOfIss(x);
        const it0 = p.items.find((it) => it.id === x.id);
        push(it0, r0);
        // „neprieinama“: gretimi nesvarbūs daiktai (nuo artimiausio), kurie gali užstoti priėjimą
        if (it0 && r0 && x.kind === 'reach') N.roomItems(p, r0).filter((it) => it !== it0 && (it.auto || opt.any) && fcRemovable(it, r0, p) && G.dist([it.x, it.y], [it0.x, it0.y]) < 160 && !(N.ITEMS[it.cat] || {}).ceiling).sort((a, b) => G.dist([a.x, a.y], [it0.x, it0.y]) - G.dist([b.x, b.y], [it0.x, it0.y])).slice(0, 3).forEach((it) => push(it, r0));
        if (r0 && /^(bath|wc)$/.test(r0.type)) N.roomItems(p, r0).filter((it) => fcSecond(p, it, r0) && (it.auto || opt.any)).sort((a, b) => (a.cat === 'washer' ? -1 : 0) - (b.cat === 'washer' ? -1 : 0)).forEach((it) => push(it, r0));
      }
      for (const x of rel) if (x.kind === 'pass' || x.kind === 'door') {
        const r = roomOfIss(x);
        if (x.kind === 'pass') { // ar padėtų net išėmus visus kambario baldus? (laiptai, siauras holas – ne baldų kaltė)
          if (!fcPassOk.has(r.id)) {
            const keep = p.items, mine = new Set(N.roomItems(p, r).filter((it) => it.auto || opt.any));
            p.items = keep.filter((it) => !mine.has(it) || N.ITEMS[it.cat].stairs);
            fcPassOk.set(r.id, !fcCompute(p, li).some((y) => y.kind === 'pass' && y.room === r.id));
            p.items = keep;
          }
          if (!fcPassOk.get(r.id)) continue;
        }
        N.roomItems(p, r).filter((it) => (it.auto || opt.any) && !N.ITEMS[it.cat].ceiling && !(it.z >= 60)).sort((a, b) => fcRank(a, r) - fcRank(b, r)).forEach((it) => push(it, r));
      }
      let done = false;
      if (rel.every((x) => x.kind === 'pass')) cands.sort((a, b) => { const A = N.itemDims(a.it), B = N.itemDims(b.it); return B.w * B.d - A.w * A.d; }); // siauram praėjimui – pirmiausia didžiausi baldai (lova, spinta)
      for (const { it, r } of cands.slice(0, 8)) {
        const n0 = iss.length, h0 = hard(iss);
        const low = fcRank(it, r) < 50 && fcRemovable(it, r, p);
        if (low) { // smulkus daiktas – iš karto bandome be jo
          const idx = p.items.indexOf(it);
          p.items.splice(idx, 1);
          const ni = fcCompute(p, li);
          if (ni.length < n0) { iss = ni; done = true; out.removed.push(it); break; }
          p.items.splice(idx, 0, it);
          continue;
        }
        if (it.z == null && iss.some((x) => x.kind === 'roof' && x.id === it.id)) { // po stogo nuolydžiu netelpa: kita vieta ARBA pritaikytas aukštis – renkamasi, kas palieka mažiau pastabų
          const sx = it.x, sy = it.y, sr = it.rot || 0, bb = G.bbox(r.pts), cand = [];
          const wallIt = (DEF(it.cat) || {}).wall || (DEF(it.cat) || {}).z != null; // prie sienos kabantys daiktai neperkeliami į kambario vidurį
          if (!wallIt) for (let x = bb.x0 + 10; x < bb.x0 + bb.w; x += 20) for (let y = bb.y0 + 10; y < bb.y0 + bb.h; y += 20) for (const dr of [0, 180, 90, 270]) {
            it.x = x; it.y = y; it.rot = (sr + dr) % 360;
            if (inside(it, r) && roofOk(p, it)) cand.push([x, y, it.rot, Math.hypot(x - sx, y - sy) + (dr ? 25 : 0)]);
          }
          cand.sort((a, b) => a[3] - b[3]);
          let A = null, B = null;
          for (const c of cand.slice(0, 14)) {
            it.x = c[0]; it.y = c[1]; it.rot = c[2];
            const ni = fcCompute(p, li);
            if (ni.length < n0 && hard(ni) < h0) { A = { x: c[0], y: c[1], rot: c[2], ni }; break; }
          }
          it.x = sx; it.y = sy; it.rot = sr;
          if (!/^(stairs|sofa|armchair|table|dining|chair|stool)/.test(it.cat) && !it.h && fitRoof(it)) { const ni = fcCompute(p, li); if (hard(ni) < h0) B = { h: it.h, ni }; delete it.h; }
          const pick = A && (!B || A.ni.length < B.ni.length) ? A : B;
          if (pick) { if (pick === A) { it.x = A.x; it.y = A.y; it.rot = A.rot; } else it.h = B.h; iss = pick.ni; done = true; out.moved++; break; }
        }
        const x0 = it.x, y0 = it.y, a = ((it.rot || 0) * Math.PI) / 180;
        const ax = [[Math.cos(a), Math.sin(a)], [-Math.sin(a), Math.cos(a)]];
        // 1. pastūmimas išilgai baldo ašių (pirmiausia išilgai sienos)
        for (const k of [10, -10, 20, -20, 30, -30, 45, -45, 60, -60, 80, -80]) {
          for (const [ui, u] of ax.entries()) {
            if (ui === 1 && Math.abs(k) > 30) continue; // nuo sienos atitraukiama nedaug
            it.x = x0 + u[0] * k; it.y = y0 + u[1] * k;
            if (!inside(it, r)) continue;
            const h00 = it.h, okR = fitRoof(it);
            if (!okR) { it.h = h00; continue; }
            const ni = fcCompute(p, li);
            if (ni.length < n0 && hard(ni) <= h0) { iss = ni; done = true; out.moved++; break; }
            it.h = h00;
          }
          if (done) break;
        }
        if (done) break;
        it.x = x0; it.y = y0;
        // 1b. perkėlimas prie kitos sienos (įranga, spintos): pašalina visas šio daikto pastabas
        if (!/^stairs/.test(it.cat) && relocateItem(p, r, it, () => true)) { iss = fcCompute(p, li); if (iss.length < n0) { done = true; out.moved++; break; } }
        it.x = x0; it.y = y0; it.rot = Math.round(((a * 180) / Math.PI) * 1000) / 1000;
        // 2. pašalinimas (tik mažiau svarbūs daiktai)
        if (!fcRemovable(it, r, p)) continue;
        const idx = p.items.indexOf(it);
        p.items.splice(idx, 1);
        const ni = fcCompute(p, li);
        if (ni.length < n0) { iss = ni; done = true; out.removed.push(it); break; }
        p.items.splice(idx, 0, it);
      }
      if (!done) break;
    }
    return out;
  }
  N._fcFix = fcFix;
  /** Viso projekto baldų patikra ir taisymas (pvz. šablonų baldams): { any: true } – ir ne automatiškai sudėti baldai. */
  N.furnCheckFix = (p, opt = {}) => {
    const res = { moved: 0, removed: 0 };
    for (const l of p.levels || []) {
      try { const f = fcFix(p, l.idx, p.rooms.filter((r) => r.level === l.idx).map((r) => r.id), opt); res.moved += f.moved; res.removed += f.removed.length; } catch (e) { console.error('Baldų patikra', e); }
      try { for (const r of p.rooms) if (r.level === l.idx && !N.isOutdoor(r) && r.pts.length >= 3) res.removed += N.reachFix(p, r, { any: !!opt.any }).length; } catch (e) { console.error('Pasiekiamumas', e); }
      try { const f2 = fcFix(p, l.idx, p.rooms.filter((r) => r.level === l.idx).map((r) => r.id), opt); res.moved += f2.moved; res.removed += f2.removed.length; } catch (e) { console.error('Baldų patikra', e); }
    }
    try { N.fixBathrooms(p, { all: !!opt.any }); } catch (e) { console.error('Vonios', e); } // e1230: WC ir vonios – privalomi prietaisai, durys, 60 cm takas
    return res;
  };

  /* ---------- Pasiekiamumas (figūra eina per duris į kambario vidų ir tarp durų) ----------
     Modelis kaip e-view.js walkData/_collide: sienų atkarpos su durų tarpais (spindulys t/2 + 28 cm), baldai – stačiakampiai
     (z < 60 cm, h ≥ 25, w,d ≥ 15; ne kilimai, ne sieniniai) su figūros spinduliu rf (numatyta 30 cm → ≥ 60 cm takas). */
  const REACH_WALL = 28, REACH_CELL = 8;
  const reachItemBox = (it) => {
    const def = DEF(it.cat);
    if (!def || def.stairs || def.ceiling || def.outdoor || it.cat === 'rug' || /rug|kilim|lamp-wall|mirror|picture|curtain/.test(it.cat) || /^(rug|ikRug|mirror|ikMirror|ikArt|art|curtain|ikCurtain)/.test(def.model || '')) return null;
    if ((def.z || 0) >= 60 || (it.z || 0) >= 60) return null;
    const dd = N.itemDims(it);
    if (dd.h < 25 || dd.w < 15 || dd.d < 15) return null;
    const a = ((it.rot || 0) * Math.PI) / 180;
    return { c: [it.x, it.y], u: [Math.cos(a), Math.sin(a)], hw: dd.w / 2, hd: dd.d / 2, id: it.id };
  };
  const boxPoly = (b) => [[-b.hw, -b.hd], [b.hw, -b.hd], [b.hw, b.hd], [-b.hw, b.hd]].map(([x, y]) => [b.c[0] + x * b.u[0] - y * b.u[1], b.c[1] + x * b.u[1] + y * b.u[0]]);
  const polyHit = (A, B) => { // iškilų daugiakampių persidengimas (SAT), 1 cm tolerancija
    for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], ax = [-(b[1] - a[1]), b[0] - a[0]], L = Math.hypot(ax[0], ax[1]) || 1;
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (const q of A) { const v = (q[0] * ax[0] + q[1] * ax[1]) / L; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
      for (const q of B) { const v = (q[0] * ax[0] + q[1] * ax[1]) / L; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
      if (a1 - 1 <= b0 || b1 - 1 <= a0) return false;
    }
    return true;
  };
  const boxDist = (b, x, y) => { // atstumas nuo taško iki stačiakampio (0 – viduje)
    const dx = x - b.c[0], dy = y - b.c[1], lx = dx * b.u[0] + dy * b.u[1], ly = -dx * b.u[1] + dy * b.u[0];
    return Math.hypot(Math.max(0, Math.abs(lx) - b.hw), Math.max(0, Math.abs(ly) - b.hd));
  };
  /**
   * Ar iš kiekvienų kambario durų (įskaitant slaptas) laisvas takas iki visų kitų durų ir kambario vidurio.
   * Grąžina { ok, doors, blocked (durys be laisvo priėjimo), split (durys nesusijungia), empty (kambarys ir tuščias neprieinamas – baldų kaltės nėra) }.
   */
  N.reachRoom = (p, r, opt = {}) => {
    const rf = opt.rf || 30, g = N.levelGeom(p, r.level);
    const bb = G.bbox(r.pts), M = 60, x0 = bb.x0 - M, y0 = bb.y0 - M, nx = Math.ceil((bb.w + 2 * M) / REACH_CELL), ny = Math.ceil((bb.h + 2 * M) / REACH_CELL);
    if (nx * ny > 90000) return { ok: true, doors: 0, blocked: [], split: false, empty: false };
    const near = (a, b, pad) => Math.max(a[0], b[0]) > x0 - pad && Math.min(a[0], b[0]) < x0 + nx * REACH_CELL + pad && Math.max(a[1], b[1]) > y0 - pad && Math.min(a[1], b[1]) < y0 + ny * REACH_CELL + pad;
    const segs = [], doors = [], carve = [];
    for (const w of g.walls) {
      if (w.kind === 'fence' || w.kind === 'rail') continue;
      const Lw = G.dist(w.a, w.b); if (Lw < 1) continue;
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
      const dz = g.openings.filter((at) => at.wall === w && at.o.kind === 'door');
      const gaps = dz.map((at) => [at.along - at.o.w / 2 + 1, at.along + at.o.w / 2 - 1]).sort((a, b) => a[0] - b[0]);
      for (const at of dz) {
        const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along], k = (w.t || 10) / 2 + 30;
        const pa = [c[0] + n[0] * k, c[1] + n[1] * k], pb = [c[0] - n[0] * k, c[1] - n[1] * k];
        const side = G.inPoly(pa, r.pts) ? pa : G.inPoly(pb, r.pts) ? pb : null;
        if (side) {
          const dt = N.DOOR_TYPES && (N.DOOR_TYPES[at.o.cat] || N.DOOR_TYPES[at.o.type]);
          const sg = side === pa ? 1 : -1, D = dt && dt.style === 'garage' ? 5 : Math.max(/^(bath|wc|storage|laundry|tech|wardrobe|sauna)/.test(r.type) ? 45 : 70, dt && dt.secret ? at.o.w + 10 : 0); // garažo vartų zona – nereikalinga (automobilis stovi prie vartų); // slaptos durys (sukama lentyna) – spindulys laisvas
          const q = (x, y) => [c[0] + u[0] * x + n[0] * sg * y, c[1] + u[1] * x + n[1] * sg * y];
          const hw = at.o.w / 2 + 3, t2 = (w.t || 10) / 2;
          doors.push({ c, p: side, w: at.o.w, zone: [q(-hw, 0), q(hw, 0), q(hw, t2 + D), q(-hw, t2 + D)] });
        }
        carve.push({ c, u, n, hw: Math.max(10, at.o.w / 2 - 6), hd: (w.t || 10) / 2 + REACH_WALL + 2 }); // durų tarpas: veikėjas praeina ≥ 60 cm duris (tinklelis 8 cm per grubus siaurai juostai)
      }
      let s0 = 0;
      const push = (a, b) => { if (b - a > 1) { const A = [w.a[0] + u[0] * a, w.a[1] + u[1] * a], B = [w.a[0] + u[0] * b, w.a[1] + u[1] * b]; if (near(A, B, 90)) segs.push({ a: A, b: B, r: (w.t || 10) / 2 }); } };
      for (const gp of gaps) { push(s0, gp[0]); s0 = Math.max(s0, gp[1]); }
      push(s0, Lw);
    }
    if (!doors.length) return { ok: true, doors: 0, blocked: [], split: false, empty: false };
    const boxes = [];
    if (!opt.empty) for (const it of p.items) { if (it.level !== r.level || !G.inPoly([it.x, it.y], r.pts)) continue; const b = reachItemBox(it); if (b && Math.hypot(b.hw, b.hd) + 90 > 0 && b.c[0] > x0 - 90 && b.c[0] < x0 + nx * REACH_CELL + 90 && b.c[1] > y0 - 90 && b.c[1] < y0 + ny * REACH_CELL + 90) boxes.push(b); }
    const free = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * REACH_CELL, y = y0 + (j + 0.5) * REACH_CELL;
      if (!G.inPoly([x, y], r.pts) && !doors.some((d) => Math.hypot(x - d.c[0], y - d.c[1]) < 60)) continue;
      let ok = true;
      const inDoor = carve.some((d) => { const dx = x - d.c[0], dy = y - d.c[1]; return Math.abs(dx * d.u[0] + dy * d.u[1]) <= d.hw && Math.abs(dx * d.n[0] + dy * d.n[1]) <= d.hd; });
      if (!inDoor) for (const sg of segs) { if (G.proj(sg.a, sg.b, [x, y]).d < sg.r + REACH_WALL) { ok = false; break; } }
      if (ok) for (const b of boxes) if (boxDist(b, x, y) < rf) { ok = false; break; }
      free[j * nx + i] = ok ? 1 : 0;
    }
    const comp = new Int32Array(nx * ny).fill(-1); let nc = 0;
    for (let k = 0; k < nx * ny; k++) {
      if (!free[k] || comp[k] >= 0) continue;
      const st = [k]; comp[k] = nc;
      while (st.length) { const c0 = st.pop(), ci = c0 % nx, cj = (c0 - ci) / nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = ci + di, jj = cj + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const kk = jj * nx + ii; if (free[kk] && comp[kk] < 0) { comp[kk] = nc; st.push(kk); } } }
      nc++;
    }
    const seeds = doors.map((d) => { const out = new Set(); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (comp[k] < 0) continue; if (Math.hypot(x0 + (i + 0.5) * REACH_CELL - d.p[0], y0 + (j + 0.5) * REACH_CELL - d.p[1]) < 45) out.add(comp[k]); } return out; });
    const blocked = seeds.map((sd, i) => (sd.size ? -1 : i)).filter((i) => i >= 0);
    let split = false;
    if (!blocked.length && doors.length > 1) { const c0 = [...seeds[0]]; split = seeds.some((sd) => !c0.some((c) => sd.has(c))); }
    // „vidurys“: didžiausias laisvas komponentas, kuriam priklauso durys, turi turėti bent 12 langelių (~ 0,75 m²)
    let mid = true;
    if (!blocked.length && !split) { const c = [...seeds[0]][0]; let n = 0; for (let k = 0; k < nx * ny; k++) if (comp[k] === c) n++; mid = n >= 12; }
    // durų anga + zona prieš ją (70 cm; slaptoms – sukamos lentynos spindulys) – joks baldas (z < 60) neįeina, net iš dalies
    const zoneBad = [];
    const zoneBy = [];
    doors.forEach((d, i) => { const hit = boxes.filter((b) => polyHit(d.zone, boxPoly(b))); if (hit.length) { zoneBad.push(i); zoneBy.push(...hit.map((b) => b.id)); } });
    if (r.type === 'garage') split = false; // garaže (automobilis) durys tarpusavyje gali nesijungti – svarbu, kad prie kiekvienų galima prieiti
    const res = { ok: !blocked.length && !split && mid && !zoneBad.length, doors: doors.length, blocked, split: split || !mid, zone: zoneBad, zoneBy, empty: false };
    if (opt.debug) { res.dbg = { doors: doors.map((d) => ({ c: d.c.map(Math.round), p: d.p.map(Math.round), w: d.w })), nFree: free.reduce((a, b) => a + b, 0), carve: carve.length, boxes: boxes.length, segs: segs.length }; }
    if (!res.ok && !opt.empty) res.empty = !N.reachRoom(p, r, Object.assign({}, opt, { empty: true })).ok; // tuščias kambarys irgi neprieinamas – baldų kaltės nėra
    return res;
  };
  /** Visų namo kambarių pasiekiamumo taisymas (kviesti PO visų kitų pataisų, pvz. N.TplPlus.afterFurn). opt.any – ir ne automatiniai baldai. Grąžina pašalintų skaičių. */
  N.reachAll = (p, opt = {}) => {
    let n = 0;
    for (const r of p.rooms) if (!N.isOutdoor(r) && r.pts.length >= 3) n += N.reachFix(p, r, opt).length;
    if (n) p._rev = (p._rev || 0) + 1;
    return n;
  };
  /** Perkelia daiktą prie kitos sienos (nugara į sieną), kur tinka sąlyga ok(); grąžina true, jei perkėlė (kitaip grąžina senas koordinates). */
  function relocateItem(p, r, it, ok) {
    const FC = N.FurnCheck; if (!FC || it.z != null) return false;
    const sx = it.x, sy = it.y, sr = it.rot || 0, dm = N.itemDims(it), a0 = (sr * Math.PI) / 180;
    p._rev = (p._rev || 0) + 1;
    const pass0 = FC.compute(p, r.level).filter((x) => x.room === r.id && x.kind === 'pass').length;
    const clean = () => { p._rev = (p._rev || 0) + 1; const iss = FC.compute(p, r.level); return !iss.some((x) => x.id === it.id && (x.kind === 'wall' || x.kind === 'item' || x.kind === 'door' || x.kind === 'roof' || x.kind === 'reach')) && iss.filter((x) => x.room === r.id && x.kind === 'pass').length <= pass0; };
    // 1) mažas pastūmimas išilgai baldo ašių (pvz. lova 10 cm į durų zoną)
    const ax = [[Math.cos(a0), Math.sin(a0)], [-Math.sin(a0), Math.cos(a0)]];
    const RW = roomCtx(p, r, { skip: new Set([it.id]) }); // perkėlimas neturi užstoti lango (apstatymo langų zona)
    // ne ant lango zonos ir ne ant kitų daiktų / laiptų angos. Stiklinė siena iki grindų turi ir „durų“ zoną, todėl ji tikrinama atskirai (kitaip lango zona nepasiekiama)
    const noWin = () => { RW.why = {}; RW.check(it, dm.w, dm.d, dm.h, { useOk: true, doorShallow: true, glazedZoneOk: true }); const P = G.itemPts(it, dm.w, dm.d); return !RW.why.win && !Object.keys(RW.why).some((k) => k.startsWith('item:')) && !RW.zones.some((Z) => Z.glazed && overlap(P, Z.shallow)); };
    // sieninis daiktas kambario viduje tinka tik tada, kai bent vienu kraštu lieka prie sienos (≤ 45 cm nuo jos paviršiaus)
    const atWall = (o) => { const a = ((o.rot || 0) * Math.PI) / 180; return [[0, -dm.d / 2], [0, dm.d / 2], [-dm.w / 2, 0], [dm.w / 2, 0]].some(([u, v]) => { const q = [o.x + u * Math.cos(a) - v * Math.sin(a), o.y + u * Math.sin(a) + v * Math.cos(a)]; return RW.inner.some((e, i) => G.proj(e, RW.inner[(i + 1) % RW.inner.length], q).d <= 45); }); };
    for (const k of [10, -10, 20, -20, 30, -30, 45, -45, 60, -60, 80, -80, 100, -100, 130, -130]) for (const [ui, u] of ax.entries()) {
      const off = ui === 1 && Math.abs(k) > 30 && (DEF(it.cat) || {}).wall; // toli nuo savo sienos: lova ir virtuvė – ne, kiti – tik jei lieka prie kitos
      if (off && /^(bed|kit-|fridge)/.test(it.cat)) continue;
      it.x = sx + u[0] * k; it.y = sy + u[1] * k;
      if (off && !atWall(it)) continue;
      if (!G.inPoly([it.x, it.y], r.pts) || !roofOk(p, it) || !noWin()) continue;
      if (ok() && clean()) return true;
    }
    it.x = sx; it.y = sy;
    // 2) kita vieta: prie sienos (nugara į sieną), tada – kambario viduje
    const R = roomCtx(p, r, { skip: new Set([it.id]) });
    const o = { step: 20, over: { w: dm.w, d: dm.d, h: dm.h } };
    const dist = (c) => G.dist([c.o.x, c.o.y], [sx, sy]);
    const lists = [R.wallCands(it.cat, o).sort((a, b) => dist(a) - dist(b))];
    if (!/^(wardrobe|dresser|shelf|bookcase|tv|hall-wardrobe|closet|heatpump|boiler|water-heater|recup|buffer-tank|tech-shelf|bed|nightstand|sofa|kit-|fridge)/.test(it.cat)) lists.push(R.centerCands(it.cat, { step: 20, over: o.over, rots: [sr, (sr + 90) % 360] }).filter((c) => !(DEF(it.cat) || {}).wall || atWall(c.o)).sort((a, b) => dist(a) - dist(b)));
    for (const cs of lists) for (const c of cs.slice(0, 40)) {
      it.x = c.o.x; it.y = c.o.y; it.rot = c.o.rot;
      if (noWin() && ok() && clean()) return true;
    }
    it.x = sx; it.y = sy; it.rot = sr;
    return false;
  }
  /** Šalina mažiausiai svarbius baldus, kol kambarys tampa pasiekiamas. Grąžina pašalintus daiktus. */
  N.reachFix = (p, r, opt = {}) => {
    const removed = [];
    const who = (it) => (it.auto || opt.any);
    for (let guard = 0; guard < 10; guard++) {
      const c = N.reachRoom(p, r, opt);
      if (c.ok || c.empty) break;
      const KEEP = /^(heatpump|boiler|water-heater|recup|buffer-tank|elec-panel|net-rack|water-filter)/;
      const essential = (it) => (FC_KEY.test(it.cat) && !/^(sofa|kit-tall|kit-upper|kit-corner|dryer|washer|fridge|island|dining|table-)/.test(it.cat)) || KEEP.test(it.cat); // paskutinė išeitis: aukštos spintos, sofa, džiovyklė, valgomojo stalas gali būti pašalinti, kad kambarys būtų pasiekiamas // lova, virtuvė, unitazas, įranga – tik perkeliami, niekada nešalinami
      const items = N.roomItems(p, r).filter((it) => who(it) && reachItemBox(it));
      if (!items.length) break;
      const imp = (it) => (FC_KEY.test(it.cat) || (it.cat.startsWith('wardrobe') && /bed/.test(r.type)) ? 100 : fcRank(it, r));
      // 1) daiktai, kuriuos pašalinus kambarys tampa pasiekiamas – renkamas mažiausiai svarbus; 2) kitaip – mažiausiai svarbus didžiausias
      const trial = items.map((it) => { const i = p.items.indexOf(it); p.items.splice(i, 1); const ok = N.reachRoom(p, r, opt).ok; p.items.splice(i, 0, it); return { it, ok }; });
      const fix = trial.filter((t) => t.ok).map((t) => t.it);
      const pool = fix.length ? fix : items;
      pool.sort((a, b) => imp(a) - imp(b) || (N.itemDims(b).w * N.itemDims(b).d) - (N.itemDims(a).w * N.itemDims(a).d));
      let handled = false;
      for (const it of pool) {
        // spintos, įranga ir pan. – pirmiausia bandome perkelti prie kitos sienos (vietoj šalinimo)
        if (N.FurnCheck && it.z == null && !/^(stairs|island)/.test(it.cat)) {
          if (relocateItem(p, r, it, () => N.reachRoom(p, r, opt).ok)) { handled = true; break; }
        }
        if (/^bed(180|160|-cont|-canopy)$/.test(it.cat)) { // per didelė lova – bandome mažesnę (180 → 160 → 90 cm)
          const cat0 = it.cat, w0 = it.w, d0 = it.d, x0 = it.x, y0 = it.y, r0 = it.rot;
          let okB = false;
          for (const nc of cat0 === 'bed180' || cat0 === 'bed-cont' || cat0 === 'bed-canopy' ? ['bed160', 'bed90'] : ['bed90']) {
            it.cat = nc; delete it.w; delete it.d; if (it.size) delete it.size;
            if ((N.reachRoom(p, r, opt).ok) || relocateItem(p, r, it, () => N.reachRoom(p, r, opt).ok)) { okB = true; break; }
            it.x = x0; it.y = y0; it.rot = r0;
          }
          if (okB) { handled = true; break; }
          it.cat = cat0; if (w0 != null) it.w = w0; if (d0 != null) it.d = d0; it.x = x0; it.y = y0; it.rot = r0;
        }
        if (/^shower/.test(it.cat) && N.itemDims(it).w > 80) { // didelis dušas užstoja duris – bandome 80 cm prie tos pačios ar kitos sienos
          const w0 = it.w, d0 = it.d, x0 = it.x, y0 = it.y, r0 = it.rot;
          it.w = 80; it.d = 80;
          if (N.reachRoom(p, r, opt).ok || relocateItem(p, r, it, () => N.reachRoom(p, r, opt).ok)) { handled = true; break; }
          if (w0 != null) it.w = w0; else delete it.w; if (d0 != null) it.d = d0; else delete it.d; it.x = x0; it.y = y0; it.rot = r0;
        }
        if (essential(it)) continue;
        p.items.splice(p.items.indexOf(it), 1); removed.push(it); handled = true; break;
      }
      if (!handled) break;

    }
    return removed;
  };

  /* ---------- Šviestuvai: kiekvienoje patalpoje (lubų, virš stalų pakabinami, prie lovų ir stalo staliniai, prie praustuvo sieniniai) ---------- */
  const LST = {
    room: ['ik-l-ceiling-drum', 'ik-l-ceiling-dome', 'ik-l-ceiling-ring'],
    living: ['ik-l-ceiling-drum', 'ik-l-ceiling-dome', 'ik-l-ceiling-ring', 'ik-l-ceiling-square'],
    cinema: ['ik-l-recessed-round', 'ik-l-recessed-square'],
    dining: ['ik-l-ceiling-ring', 'ik-l-ceiling-square'],
    kitchen: ['ik-l-ceiling-panel', 'ik-l-ceiling-square'],
    bedroom: ['ik-l-ceiling-drum', 'ik-l-ceiling-dome', 'ik-l-ceiling-disc'],
    kids: ['ik-l-ceiling-dome', 'ik-l-ceiling-disc', 'ik-l-ceiling-drum'],
    office: ['ik-l-ceiling-panel', 'ik-l-ceiling-square'],
    hall: ['ik-l-ceiling-disc', 'ik-l-ceiling-square', 'ik-l-ceiling-dome'],
    corridor: ['ik-l-ceiling-disc', 'ik-l-ceiling-square'],
    bath: ['ik-l-ceiling-disc', 'ik-l-ceiling-dome'],
    wc: ['ik-l-ceiling-disc', 'ik-l-ceiling-dome'],
    sauna: ['spotlight'],
  };
  const LPER = { room: 16, living: 16, cinema: 7, dining: 18, kitchen: 9, bedroom: 16, kids: 14, office: 12, hall: 12, bath: 8, laundry: 12, tech: 14, garage: 18, gym: 14 };
  const PEND_T = ['ik-l-pendant-cluster3', 'ik-l-pendant-linear', 'ik-l-pendant-bowl', 'ik-l-pendant-ring'];
  const PEND_R = ['ik-l-pendant-dome', 'ik-l-pendant-globe', 'ik-l-pendant-ring', 'ik-l-pendant-bell'];
  const PEND_I = ['ik-l-pendant-cylinder', 'ik-l-pendant-dome', 'ik-l-pendant-bell', 'ik-l-pendant-globe'];
  const WALL_L = ['ik-l-wall-bar', 'ik-l-wall-half', 'ik-l-wall-dome', 'wall-light'];
  const hashS = (s) => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const pickCat = (list, seed) => { const ok = list.filter((k) => DEF(k) && Object.keys(DEF(k)).length); return ok.length ? ok[seed % ok.length] : null; };
  /** Šviestuvas / detektorius (ne baldas): lubų, sieniniai. Stalinių ir toršerų čia nėra – tai baldai. */
  const isLightItem = (it) => { const c = DEF(it.cat); return !!c && (c.price === 'ELE-04' || c.grp === 'Šviestuvai' || c.grp === 'Elektra') && !/smoke|ev-charger|elec-panel/.test(it.cat); };
  /** n tolygiai išdėstytų lubų taškų: toliausiai nuo sienų ir vienas nuo kito, ne po žema pastoge. */
  /** Laiptų angos (perdangoje virš šio aukšto), su užlaida pad cm: daugiakampių sąrašas – ten lubų nėra, šviestuvas kabotų ore. */
  // ypač: antra šviesa (tuštuma aukštesniame lygyje) – lubose virš jos angos, tad lubų šviestuvai ten kabėtų ore
  const stairHoles = (p, li, pad) => p.rooms.filter((r) => r.type === 'void' && r.level === li + 1).map((r) => r.pts).concat(p.items.filter((it) => it.level === li && (DEF(it.cat) || {}).stairs).flatMap((it) => N.stairHoleParts ? N.stairHoleParts(it, pad) : [G.itemPts(it, N.itemDims(it).w + pad, N.itemDims(it).d + pad)]));
  /**
   * Techninė / skalbykla: aptarnavimo zona (≥ 60 cm prieš įrangą) turi būti laisva. Trukdantis antraeilis daiktas (lentyna, kolektorius, skalbinių krepšys, šluota…)
   * šalinamas; jei trukdo kita pagrindinė įranga – šalinama mažiau svarbi (pagal EQ_PRIO). Grąžina pašalintų skaičių.
   */
  const SVC_EQ = /^(heatpump-in|recup|water-heater|buffer-tank|boiler-gas|water-filter|elec-panel|net-rack|washer|dryer|ik-(laundry-(set|tower|pedestal)|recup|heat|filter|vacuum))/;
  const SVC_LOW = /^(tech-shelf|ik-household|ik-basket|ik-waterin|ik-heat-manifold|ik-smart|ik-bathacc|ik-store|ik-laundry-(dryrack|ironboard|drying|ironing))/;
  const SVC_PRIO = ['heatpump-in', 'elec-panel', 'water-heater', 'washer', 'dryer', 'ik-laundry', 'recup', 'ik-heat', 'buffer-tank', 'water-filter', 'ik-filter', 'ik-vacuum', 'ik-recup'];
  N.serviceFix = (p, r) => {
    let removed = 0;
    for (let pass = 0; pass < 4; pass++) {
      const its = N.roomItems(p, r).filter((it) => it.auto && !(DEF(it.cat) || {}).ceiling); let changed = false;
      for (const it of its.filter((q) => SVC_EQ.test(q.cat))) {
        const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, rot = (x, y) => [x * Math.cos(a) - y * Math.sin(a) + it.x, x * Math.sin(a) + y * Math.cos(a) + it.y];
        const zone = [rot(-dm.w / 2 + 4, dm.d / 2 + 5), rot(dm.w / 2 - 4, dm.d / 2 + 5), rot(dm.w / 2 - 4, dm.d / 2 + 58), rot(-dm.w / 2 + 4, dm.d / 2 + 58)];
        const blk = its.find((o) => o !== it && ((o.z != null ? o.z : (DEF(o.cat) || {}).z) || 0) < 120 && (DEF(o.cat) || {}).model !== 'rug' && (() => { const d2 = N.itemDims(o), P = G.itemPts(o, d2.w, d2.d); return P.some((q) => G.inPoly(q, zone)) || zone.some((q) => G.inPoly(q, P)); })());
        if (!blk) continue;
        const rank = (c) => { const k = SVC_PRIO.findIndex((x) => c.startsWith(x)); return k < 0 ? 99 : k; };
        const victim = SVC_LOW.test(blk.cat) ? blk : SVC_LOW.test(it.cat) ? it : rank(blk.cat) >= rank(it.cat) ? blk : it;
        p.items.splice(p.items.indexOf(victim), 1); removed++; changed = true; break;
      }
      if (!changed) break;
    }
    return removed;
  };
  /** Lubų šviestuvai virš laiptų angos (kabo ore) perkeliami į artimiausią vietą kambaryje už angos arba šalinami. Grąžina pataisytų skaičių. */
  N.fixStairLights = (p) => {
    let n = 0;
    for (const li of [...new Set(p.items.map((it) => it.level || 0))]) {
      const holes = stairHoles(p, li, 50); if (!holes.length) continue;
      const inHole = (q) => holes.some((h) => G.inPoly(q, h));
      const lamps = p.items.filter((it) => (it.level || 0) === li && (DEF(it.cat) || {}).ceiling && isLightItem(it));
      for (const l of lamps) {
        if (!inHole([l.x, l.y])) continue;
        const room = p.rooms.find((r) => r.level === li && G.inPoly([l.x, l.y], r.pts));
        const others = p.items.filter((q) => q !== l && (q.level || 0) === li && (DEF(q.cat) || {}).ceiling && isLightItem(q));
        let best = null, bd = 1e9;
        const rr = room ? [room] : p.rooms.filter((r) => r.level === li);
        for (const r of rr) { const xs = r.pts.map((q) => q[0]), ys = r.pts.map((q) => q[1]);
          for (let x = Math.min(...xs) + 20; x < Math.max(...xs); x += 15) for (let y = Math.min(...ys) + 20; y < Math.max(...ys); y += 15) {
            const q = [x, y]; if (!G.inPoly(q, r.pts) || inHole(q)) continue;
            if (Math.min(...r.pts.map((a1, i) => G.proj(a1, r.pts[(i + 1) % r.pts.length], q).d)) < 25) continue;
            if (others.some((o) => G.dist([o.x, o.y], q) < 60)) continue;
            const d0 = G.dist(q, [l.x, l.y]); if (d0 < bd) { bd = d0; best = q; } } }
        if (best && bd < 400) { l.x = Math.round(best[0]); l.y = Math.round(best[1]); } else p.items.splice(p.items.indexOf(l), 1);
        n++;
      }
    }
    return n;
  };
  function ceilSpots(R, n, fixed = []) {
    const bb = R.bb;
    const hAt = R.attic && N.Attic && N.Attic.ceilAt ? (q) => N.Attic.ceilAt(R.p, q[0], q[1]) : () => 999;
    let cand = [];
    for (let x = bb.x0 + 15; x < bb.x0 + bb.w; x += 15) for (let y = bb.y0 + 15; y < bb.y0 + bb.h; y += 15) {
      const q = [x, y];
      if (!G.inPoly(q, R.inner)) continue;
      cand.push({ q, w: Math.min(...R.ie.map((e) => G.proj(e.a, e.b, q).d)), h: hAt(q) });
    }
    const holes = stairHoles(R.p, R.r.level, 50); if (holes.length) { const c2 = cand.filter((c) => !holes.some((h) => G.inPoly(c.q, h))); if (c2.length) cand = c2; }
    const hi = cand.filter((c) => c.h >= 215);
    if (hi.length) cand = hi;
    const out = [], all = fixed.slice();
    cand = cand.filter((c) => fixed.every((q) => G.dist(c.q, q) > 70));
    for (let i = 0; i < n && cand.length; i++) {
      let best = null, bs = -Infinity;
      for (const c of cand) {
        const dm = all.length ? Math.min(...all.map((q) => G.dist(q, c.q))) : 999;
        const sc = Math.min(c.w, 120) * 2 + Math.min(dm, 400) * (all.length ? 0.6 : 0);
        if (sc > bs) { bs = sc; best = c; }
      }
      out.push(best.q); all.push(best.q);
      cand = cand.filter((c) => G.dist(c.q, best.q) > 60);
    }
    return out;
  }
  function lightRoom(R, opt = {}) {
    const t = R.type, seed = hashS((R.r.id || '') + (R.r.name || '') + t);
    const put = (cat, x, y, rot, z) => {
      if (!cat) return null;
      const { o, dm } = R.make(cat, x, y, rot || 0, null);
      if (z != null) o.z = z;
      if (R.attic && !roofOk(R.p, Object.assign({}, o, { level: R.r.level }))) return null; // stalinis šviestuvas po nuožulnia pastogės lubų dalimi netelpa
      R.placed.push({ id: o.id, cat, poly: G.itemPts(o, dm.w, dm.d), v: vRange(cat, dm.h, o.z), o });
      return o;
    };
    // 1) virš valgomojo stalų ir salos – pakabinami
    for (const F of R.placed.slice()) {
      const o = F.o, dm = N.itemDims(o);
      if (/^dining/.test(F.cat) || /^kit-island/.test(F.cat)) {
        const isl = /^kit-island/.test(F.cat), round = /round/.test(F.cat);
        const long = Math.max(dm.w, dm.d), ux = dm.w >= dm.d ? rightOf(o.rot) : fwdOf(o.rot);
        const n = isl ? Math.max(2, Math.min(3, Math.round(long / 90))) : 1;
        const cat = pickCat(isl ? PEND_I : round ? PEND_R : PEND_T, seed + (isl ? 1 : 0));
        for (let i = 0; i < n; i++) { const off = n === 1 ? 0 : (i - (n - 1) / 2) * Math.min(100, (long - 50) / (n - 1)); put(cat, o.x + ux[0] * off, o.y + ux[1] * off, o.rot); }
      }
    }
    // 2) staliniai: prie lovų, ant darbo stalo
    const ns = R.placed.filter((F) => F.cat === 'nightstand').slice(0, 2);
    for (const F of ns) { const dm = N.itemDims(F.o); put('lamp-table', F.o.x, F.o.y, F.o.rot, dm.h); }
    const dk = R.placed.find((F) => F.cat === 'desk');
    if (dk) { const dm = N.itemDims(dk.o), rx = rightOf(dk.o.rot), fw = fwdOf(dk.o.rot); put('lamp-table', dk.o.x + rx[0] * (dm.w / 2 - 22) - fw[0] * (dm.d / 2 - 22), dk.o.y + rx[1] * (dm.w / 2 - 22) - fw[1] * (dm.d / 2 - 22), dk.o.rot, dm.h); }
    // 3) sieniniai: prie praustuvo ir prieškambario veidrodžio
    const sink = R.placed.find((F) => F.cat === 'sink') || R.placed.find((F) => F.cat === 'hall-mirror');
    if (sink) {
      const bw = backWall(R, sink.o);
      // prieškambario veidrodis – šviestuvas šalia, ne ant jo (3D plokštumos nesutampa)
      const hw = sink.cat === 'hall-mirror' ? N.itemDims(sink.o).w / 2 + 22 : 0;
      if (bw) wallNear(R, WALL_L.filter((k) => DEF(k) && Object.keys(DEF(k)).length).slice(0, 2), bw.e, bw.s, hw ? { ds: [hw, -hw, hw + 25, -hw - 25, hw + 60, -hw - 60] } : {});
    }
    // 4) lubų šviestuvai
    if (opt.skipCeil) return;
    let n;
    if (t === 'corridor') n = Math.max(1, Math.min(6, Math.round(R.maxSide / 300)));
    else n = Math.max(1, Math.min(6, Math.round(R.area / (LPER[t] || 14))));
    const cat = pickCat(LST[t] || ['ik-l-ceiling-panel', 'ceiling-light'], seed) || 'ceiling-light';
    const pend = R.placed.filter((F) => /pendant|chandelier/i.test((DEF(F.cat) || {}).model || '')).map((F) => [F.o.x, F.o.y]);
    ceilSpots(R, n, pend).forEach((q) => put(cat, q[0], q[1], 0));
  }
  /**
   * Apstato vieną kambarį. mode: 'auto' (pakeičia tik anksčiau automatiškai sudėtus), 'replace' (išmeta visus baldus), 'add' (papildo).
   * Grąžina { added, removed, missing }. Projektas keičiamas vietoje (commit – kviečiančiojo).
   */
  N.furnishRoom = (p, r, opt = {}) => {
    if (!N.canFurnish(r)) return { added: [], removed: [], missing: [] };
    const mode = opt.mode || 'auto';
    const inRoom = N.roomItems(p, r);
    const inR = (it) => it.level === r.level && G.inPoly([it.x, it.y], r.pts);
    const withLights = opt.lights !== false;
    const oldLights = withLights && mode !== 'add' ? p.items.filter((it) => it.auto && inR(it) && isLightItem(it)) : [];
    const drop = inRoom.filter((it) => mode === 'replace' || it.auto).concat(oldLights);
    const dropIds = new Set(drop.map((it) => it.id));
    const keepCeil = p.items.some((it) => !dropIds.has(it.id) && inR(it) && (DEF(it.cat) || {}).ceiling && (DEF(it.cat) || {}).price === 'ELE-04');
    const ctx = context(p, r);
    let R = null, bestScore = -Infinity;
    for (const V of PLANS._variants[r.type] || [{}]) {
      const R1 = roomCtx(p, r, { skip: dropIds });
      try { PLANS[r.type](R1, ctx, V); } catch (e) { console.error('Apstatymas', r.type, e); }
      let sc = -R1.missing.reduce((t, m) => t + (MISS_W[m] || 100), 0) + R1.placed.length + (R1.placed.some((F) => /island/.test(F.cat)) ? 3 : 0) - (V.penalty || 0);
      // variantų pasirinkimas atsižvelgia ir į baldų patikros pastabas (priėjimas, praėjimai, durys)
      if ((PLANS._variants[r.type] || []).length > 1 && N.FurnCheck && N.FurnCheck.compute) {
        const saved = p.items;
        try {
          p.items = saved.filter((it) => !dropIds.has(it.id)).concat(R1.placed.map((F) => F.o));
          sc -= 45 * N.FurnCheck.compute(p, r.level).filter((x) => x.room === r.id).length;
        } catch (e) { /* patikra neprieinama – lieka be pataisos */ } finally { p.items = saved; }
      }
      if (sc > bestScore) { bestScore = sc; R = R1; }
    }
    try { ensureRequired(R); } catch (e) { console.error('Privalomi daiktai', e); }
    if (opt.decor) { try { decorRoom(R); } catch (e) { console.error('Dekoras', r.type, e); } }
    if (withLights) { try { lightRoom(R, { skipCeil: keepCeil }); } catch (e) { console.error('Šviestuvai', r.type, e); } }
    let items = R.placed.map((F) => F.o);
    if (mode === 'add') {
      // papildant – nekartojame jau esančių daiktų
      const have = new Set(inRoom.filter((it) => !dropIds.has(it.id)).map((it) => it.cat));
      items = items.filter((it) => !have.has(it.cat));
    }
    p.items = p.items.filter((it) => !dropIds.has(it.id));
    if (opt.style && N.styleItem) items.forEach((it) => N.styleItem(it, opt.style));
    p.items.push(...items);
    const moved = alignPendants(p, r);
    if (/^(kitchen|living|dining)$/.test(r.type)) { N.markKitchenWindows(p); const before = new Set(p.items); if (N.kitchenWindowFix(p, r.level)) { const now = new Set(p.items); items = items.filter((it) => now.has(it)).concat(p.items.filter((it) => !before.has(it))); } } // K9: bėgimas perpjaunamas ties langu
    let fc = null;
    if (!opt.noCheck) { try { fc = fcFix(p, r.level, [r.id]); } catch (e) { console.error('Baldų patikra', e); } }
    if (fc && fc.removed.length) items = items.filter((it) => !fc.removed.includes(it));
    if (!opt.noCheck && /^(bath|wc)$/.test(r.type)) { try { N.fixBathrooms(p, { rooms: [r.id] }); items = N.roomItems(p, r).filter((it) => it.auto); } catch (e) { console.error('Vonios', e); } }
    return { added: items, removed: drop, missing: R.missing, moved, fixed: fc };
  };
  /**
   * Šablono kambariai, kuriuose trūksta pagrindinių baldų (kritika 31 b): svetainė ≥ 14 m² be sofos, virtuvė ≥ 7 m² be virtuvės modulių.
   * Tokio kambario turinys perstatomas automatiškai (visi šablono daiktai ten pakeičiami pilnu išdėstymu). Grąžina pataisytų kambarių skaičių.
   */
  N.completeRooms = (p) => {
    let n = 0; const done = [];
    for (const r of p.rooms.filter((q) => N.canFurnish(q))) {
      const items = N.roomItems(p, r), a = N.roomArea(r);
      const noSofa = r.type === 'living' && a >= 14 && !items.some((it) => /^sofa/.test(it.cat));
      const noKit = /kitchen/.test(r.type) && a >= 7 && !items.some((it) => /^kit-(base|corner|island|tall)/.test(it.cat) || it.cat === 'island');
      if (!noSofa && !noKit) continue;
      try { N.furnishRoom(p, r, { mode: 'replace', noCheck: true }); n++; done.push(r); } catch (e) { console.error('Papildymas', e); }
    }
    for (const li of [...new Set(done.map((r) => r.level))]) { try { fcFix(p, li, done.filter((r) => r.level === li).map((r) => r.id)); } catch (e) { console.error('Baldų patikra', e); } }
    return n;
  };
  /**
   * Našlaičiai: baldai, šviestuvai ir kiti daiktai, kurių centras nepatenka į jokį to paties aukšto kambarį (pvz. kambarys ištrintas, o jo šviestuvai
   * ir spintelė liko kaboti lauke). opt.all – šalinami ir vartotojo daiktai; kitaip tik sudėti automatiškai. Grąžina pašalintų sąrašą.
   * Sienos / langai / durys, laiptai ir lauko daiktai (def.outdoor) neliečiami.
   */
  N.dropOrphans = (p, opt = {}) => {
    const rooms = p.rooms.filter((r) => r.pts && r.pts.length >= 3);
    const segD = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L)) : 0; return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); };
    const near = (q, r) => G.inPoly(q, r.pts) || r.pts.some((a, i) => segD(q, a, r.pts[(i + 1) % r.pts.length]) <= 30);
    const gone = p.items.filter((it) => { const c = DEF(it.cat); if (!c || c.stairs || c.outdoor || c.wallItem || (!it.auto && !opt.all)) return false; if (it.level == null) return false; return !rooms.some((r) => r.level === it.level && near([it.x, it.y], r)); });
    if (gone.length) { const ids = new Set(gone); p.items = p.items.filter((it) => !ids.has(it)); }
    return gone;
  };
  /** Visas namas (vidaus patalpos). userItems: 'keep' – vartotojo baldai paliekami, 'replace' – pašalinami. */
  /* ---------- KAP: privalomi daiktai ---------- */
  // [kas turi būti (yra, jei tinka bet kuris), ką statyti: [kategorija, plotis, gylis] nuo patogiausio iki mažiausio]
  const ESS = {
    bedroom: [[/^bed/, [['bed160'], ['bed140'], ['bed90'], ['bed90', 90, 200], ['bed90', 80, 190]]], [/wardrobe|closet/, [['wardrobe', 150, 60], ['wardrobe', 100, 60], ['wardrobe', 80, 60], ['wardrobe', 60, 45], ['wardrobe', 50, 35], ['wardrobe', 120, 55, 140], ['wardrobe', 80, 50, 110]]]],
    kids: [[/^bed|^crib|^bunk/, [['bed90'], ['bed90', 90, 200], ['bed90', 80, 180]]]],
    living: [[/sofa/, [['sofa2'], ['sofa2', 150, 85], ['sofa2', 130, 75]]]],
    office: [[/desk/, [['desk'], ['desk', 110, 60], ['desk', 90, 50]]]],
    kitchen: [[/^kit|hob|stove|sink-kitchen/, [['kit-base-low', 180, 60], ['kit-base-low', 150, 60], ['kit-base-low', 120, 60], ['kit-base-low', 100, 55], ['kit-base-low', 90, 50]]], [/^fridge/, [['fridge'], ['fridge', 60, 60], ['fridge', 55, 55]]]],
    wc: [[/toilet/, [['toilet'], ['toilet', 36, 48]]], [/sink|vanity|basin/, [['sink', 60, 40], ['sink', 45, 30], ['sink', 36, 22]]]],
    bath: [[/toilet/, [['toilet'], ['toilet', 36, 48]]], [/shower|bathtub/, [['shower-sq'], ['shower-sq', 80, 80], ['shower-sq', 75, 75], ['shower-sq', 70, 70], ['shower-sq', 65, 65]]], [/sink|vanity|basin/, [['sink', 60, 40], ['sink', 45, 30], ['sink', 36, 22]]]],
    garage: [[/^car$/, [['car'], ['car', 175, 430], ['car', 165, 390]]]],
  };
  const ESS_SPARE = /^(plant|mirror-floor|toy-box|kids-shelf|pouf|side-table|coffee|armchair|bench|nightstand|lamp-table|bikes|workbench|garage-shelf|ev-charger|ik-freezer|shelf|bookshelf|dresser|desk-chair|towel|washer|dryer|ik-basket|ik-clock|art)/;
  N.essentials = (p, r) => {
    const li = r.level, walls = N.levelGeom(p, li).walls.filter((w) => w.kind !== 'fence' && G.dist(w.a, w.b) > 1);
    let added = 0;
    // visi patalpos daiktai, ir lubų (N.roomItems jų negrąžina)
    const inRoom = () => p.items.filter((o) => o.level === li && G.inPoly([o.x, o.y], r.pts));
    const solid = (o) => { const c = N.ITEMS[o.cat]; if (!c || c.ceiling || c.sym === 'rug' || /rug|curtain|mirror$|picture/i.test(c.model || '')) return false; const dm = N.itemDims(o); return dm && dm.h > 12 && (o.z != null ? o.z : c.z || 0) < 150; };
    const poly = (o) => { const dm = N.itemDims(o); return G.itemPts(o, dm.w, dm.d); };
    const doors = N.levelGeom(p, li).openings.filter((a) => a.o.kind === 'door' && a.wall);
    const wins = N.levelGeom(p, li).openings.filter((a) => a.o.kind === 'window' && a.wall);
    const stairs = p.items.filter((o) => (N.ITEMS[o.cat] || {}).stairs && (o.level === li || o.level === li - 1)).map(poly);
    const zone = (a, depth) => { const w = a.wall, L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], c = [w.a[0] + u[0] * a.along, w.a[1] + u[1] * a.along], h = (a.o.w || 90) / 2 - 2, n = [-u[1] * depth, u[0] * depth]; return [[c[0] - u[0] * h - n[0], c[1] - u[1] * h - n[1]], [c[0] + u[0] * h - n[0], c[1] + u[1] * h - n[1]], [c[0] + u[0] * h + n[0], c[1] + u[1] * h + n[1]], [c[0] - u[0] * h + n[0], c[1] - u[1] * h + n[1]]]; };
    const count = () => (N.FurnCheck ? N.FurnCheck.compute(p, li).length : 0); // ne run(): tas kešuoja pagal p._rev
    const place = (cat, w, d, h, depth, clean) => {
      const def = N.ITEMS[cat];
      if (!def) return false;
      const it = { id: N.uid('i'), cat, level: li, x: 0, y: 0, rot: 0, auto: true };
      if (w) it.w = w;
      if (d) it.d = d;
      if (h) it.h = h; // po pastogės nuolydžiu – žemesnė spinta
      const dm = N.itemDims(it), others = inRoom().filter(solid).map(poly).concat(stairs);
      // automobilis stovi prie vartų (jie jam ne kliūtis), o nuo vidaus durų lieka ≥ 60 cm praėjimas
      const dz = (cat === 'car' ? doors.filter((a) => (N.DOOR_TYPES[a.o.type] || {}).style !== 'garage') : doors).map((a) => zone(a, cat === 'car' ? Math.max(depth, 60) : depth));
      const tall = dm.h > 100 && cat !== 'car';
      const cand = [];
      for (let i = 0; i < r.pts.length; i++) {
        const A = r.pts[i], B = r.pts[(i + 1) % r.pts.length], L = G.dist(A, B);
        if (L < 20) continue;
        const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
        let nv = [-u[1], u[0]];
        if (!G.inPoly([(A[0] + B[0]) / 2 + nv[0] * 8, (A[1] + B[1]) / 2 + nv[1] * 8], r.pts)) nv = [-nv[0], -nv[1]];
        const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
        const wall = walls.filter((q) => G.proj(q.a, q.b, mid).d < 4).sort((x, y) => (y.t || 10) - (x.t || 10))[0];
        const half = wall ? (wall.t || 10) / 2 : 0;
        // nugara į sieną; automobilis ir lova – ir šonu (siauras galas į sieną netelpa)
        for (const turn of [0, 1]) {
          const along = turn ? dm.d : dm.w, deep = turn ? dm.w : dm.d;
          if (along > L) continue;
          const rot = (((Math.round((Math.atan2(-nv[0], nv[1]) * 180) / Math.PI) + (turn ? 90 : 0)) % 360) + 360) % 360;
          for (let s = along / 2; s <= L - along / 2 + 0.1; s += 5) cand.push({ x: A[0] + u[0] * s + nv[0] * (half + deep / 2 + 0.5), y: A[1] + u[1] * s + nv[1] * (half + deep / 2 + 0.5), rot, v: turn * 500 + Math.min(s - along / 2, L - s - along / 2) });
        }
      }
      const n0 = clean ? count() : 0;
      const failed = [];
      for (const c of cand.sort((a, b) => a.v - b.v)) {
        it.x = Math.round(c.x * 10) / 10; it.y = Math.round(c.y * 10) / 10; it.rot = c.rot;
        const P = G.itemPts(it, dm.w - 1, dm.d - 1), Ps = G.itemPts(it, Math.max(1, dm.w - 5), Math.max(1, dm.d - 5));
        if (!insidePoly(P, r.pts)) continue;
        if (others.some((Q) => overlap(P, Q, 1)) || dz.some((Q) => overlap(P, Q, 1))) continue;
        if (walls.some((q) => Ps.concat([[it.x, it.y]]).some((v) => { const pr = G.proj(q.a, q.b, v), L = G.dist(q.a, q.b); return pr.d < (q.t || 10) / 2 - 0.5 && pr.t * L > 1 && pr.t * L < L - 1; }))) continue;
        if (tall && wins.some((a) => { const q = a.wall, L = G.dist(q.a, q.b); if (Math.min(...P.map((v) => G.proj(q.a, q.b, v).d)) > (q.t || 20) / 2 + 16) return false; const al = P.map((v) => ((v[0] - q.a[0]) * (q.b[0] - q.a[0]) + (v[1] - q.a[1]) * (q.b[1] - q.a[1])) / L); return dm.h > (a.o.sill || 0) + 5 && Math.min(Math.max(...al), a.along + a.o.w / 2) - Math.max(Math.min(...al), a.along - a.o.w / 2) > 9; })) continue;
        if (!roofOk(p, it)) continue;
        p.items.push(it);
        // nekeliančios pastabų vietos ieškoma ne daugiau 12 bandymų, kas ≥ 20 cm (patikra brangi)
        if (clean && failed.some((f) => f.rot === c.rot && Math.hypot(f.x - c.x, f.y - c.y) < 20)) { p.items.pop(); continue; }
        if (clean && count() > n0) { p.items.pop(); failed.push(c); if (failed.length >= 12) break; continue; }
        if (!clean && N.FurnCheck && N.FurnCheck.compute(p, li).some((x) => x.id === it.id && x.kind === 'wall')) { p.items.pop(); continue; }
        return true;
      }
      return false;
    };
    for (const [has, variants] of ESS[r.type] || []) {
      if (inRoom().some((o) => has.test(o.cat))) continue;
      let ok = false;
      const removed = [];
      // pirma – su laisva durų varstymo zona, paskui su siauresne (ankštoje patalpoje durys atsidaro į išorę ar stumdomos)
      // pirmiausia – be naujų baldų patikros pastabų (ir mažesnis daiktas), tik tada – ankštai
      for (const clean of [true, false]) {
        for (const depth of clean ? [70, 40] : [70, 40, 12]) {
          for (const [cat, w, d, h] of variants) if ((ok = place(cat, w, d, h, depth, clean))) break;
          if (ok) break;
        }
        if (ok) break;
      }
      while (!ok) { // vietos nėra – išimamas mažiausiai svarbus daiktas ir bandoma iš naujo
        const spare = inRoom().filter((o) => o.auto && ESS_SPARE.test(o.cat) && !(ESS[r.type] || []).some(([h]) => h.test(o.cat))).sort((a, b) => { const A = N.itemDims(a), B = N.itemDims(b); return B.w * B.d - A.w * A.d; })[0];
        if (!spare) break;
        removed.push(spare); p.items.splice(p.items.indexOf(spare), 1);
        for (const depth of [70, 12]) { for (const [cat, w, d, h] of variants) if ((ok = place(cat, w, d, h, depth))) break; if (ok) break; }
      }
      if (ok) added++; else removed.forEach((o) => p.items.push(o)); // nepadėjo – daiktai grąžinami
    }
    // smulkmenos ir šviestuvai, kurie dėl naujo daikto liko neprieinami ar persidengia, – nuimami
    if (added && N.FurnCheck) {
      for (let guard = 0; guard < 6; guard++) {
        const bad = N.FurnCheck.compute(p, li).filter((x) => x.id && (x.kind === 'reach' || x.kind === 'item'));
        const o = inRoom().find((q) => q.auto && (ESS_SPARE.test(q.cat) || /^ik-l-wall/.test(q.cat)) && bad.some((x) => x.id === q.id) && !(ESS[r.type] || []).some(([h]) => h.test(q.cat)));
        if (!o) break;
        p.items.splice(p.items.indexOf(o), 1);
      }
    }
    // šviestuvas – kiekvienoje patalpoje (ir antresolėje, laiptų koridoriuje)
    if (!/void|attic/.test(r.type) && !inRoom().some((o) => /light|lamp|pendant|chandel|spot|^ik-l-/.test(o.cat))) {
      const c = (N.labelPoint && N.labelPoint(r.pts)) || r.pts.reduce((s, q) => [s[0] + q[0] / r.pts.length, s[1] + q[1] / r.pts.length], [0, 0]);
      p.items.push({ id: N.uid('i'), cat: 'ceiling-light', level: li, x: Math.round(c[0]), y: Math.round(c[1]), rot: 0, auto: true });
      added++;
    }
    if (added) p._rev = (p._rev || 0) + 1;
    return added;
  };
  N.furnishHouse = (p, opt = {}) => {
    const res = { added: 0, removed: 0, rooms: 0, missing: [] };
    try { res.removed += N.dropOrphans(p, { all: opt.userItems === 'replace' }).length; } catch (e) { console.error('Našlaičiai', e); }
    const rooms = p.rooms.filter((r) => N.canFurnish(r)).sort((a, b) => N.roomArea(b) - N.roomArea(a));
    for (const r of rooms) {
      const has = N.roomItems(p, r).some((it) => !it.auto);
      if (has && opt.userItems !== 'replace') continue;
      const x = N.furnishRoom(p, r, { mode: opt.userItems === 'replace' ? 'replace' : 'auto', style: opt.style, decor: opt.decor, noCheck: true });
      res.added += x.added.length; res.removed += x.removed.length; if (x.added.length) res.rooms++;
      x.missing.forEach((m) => res.missing.push(r.name + ': ' + ((DEF(m) || {}).name || m)));
      (res._done = res._done || []).push(r);
    }
    // galutinė patikra kiekviename aukšte (po visų kambarių – praėjimai priklauso ir nuo kaimynų)
    res.fixMoved = 0; res.fixRemoved = 0;
    for (const li of [...new Set((res._done || []).map((r) => r.level))]) {
      try {
        const f = fcFix(p, li, res._done.filter((r) => r.level === li).map((r) => r.id));
        res.fixMoved += f.moved; res.fixRemoved += f.removed.length; res.added -= f.removed.length;
      } catch (e) { console.error('Baldų patikra', e); }
    }
    // pasiekiamumas: kiekvieno kambario durys sujungtos laisvu taku (≥ 60 cm) – kitaip šalinami mažiausiai svarbūs baldai
    for (const r of res._done || []) { try { res.added -= N.reachFix(p, r, {}).length; } catch (e) { console.error('Pasiekiamumas', e); } }
    for (const li of [...new Set((res._done || []).map((r) => r.level))]) { // perstumti baldai – pakartotinė patikra (priėjimas prie smulkių daiktų)
      try { const f = fcFix(p, li, res._done.filter((r) => r.level === li).map((r) => r.id)); res.fixMoved += f.moved; res.fixRemoved += f.removed.length; res.added -= f.removed.length; } catch (e) { console.error('Baldų patikra', e); }
    }
    try { N.fixBathrooms(p, { rooms: (res._done || []).map((r) => r.id) }); } catch (e) { console.error('Vonios', e); }
    // staliniai šviestuvai, kurių atramos (naktinės spintelės / stalo) nebeliko po perstūmimo ar pašalinimo – šalinami (nekabo ore)
    for (const li of [...new Set((res._done || []).map((r) => r.level))]) {
      const lamps = p.items.filter((it) => it.auto && it.level === li && it.cat === 'lamp-table' && it.z != null);
      for (const l of lamps) {
        const sup = p.items.some((q) => q !== l && q.level === li && !q.ceiling && (DEF(q.cat) || {}).model !== 'rug' && (q.z == null) && (() => { const dm = N.itemDims(q); return Math.abs(dm.h - l.z) < 3 && G.inPoly([l.x, l.y], G.itemPts(q, dm.w + 6, dm.d + 6)); })());
        if (!sup) { p.items.splice(p.items.indexOf(l), 1); res.added -= 1; }
      }
    }
    try { N.fixStairLights(p); } catch (e) { console.error('Laiptų šviestuvai', e); }
    for (const r of p.rooms.filter((q) => q.type === 'tech' || q.type === 'laundry')) { try { N.serviceFix(p, r); } catch (e) { console.error('Aptarnavimo zona', e); } }
    // KAP: kiekvienas kambarys veikia – tai, be ko jis neapsieina, pridedama paskutiniu žingsniu
    for (const r of p.rooms) {
      if (N.isOutdoor(r) || r.pts.length < 3 || N.roomItems(p, r).some((it) => !it.auto && opt.userItems !== 'replace' && !(DEF(it.cat) || {}).stairs)) continue;
      try { res.added += N.essentials(p, r); } catch (e) { console.error('Privalomi daiktai', e); }
    }
    delete res._done;
    return res;
  };
  /**
   * Etiketės vieta 2D plane BE baldų: stačiakampis tw × th (cm) visas kambario viduje ir nepersidengiantis su baldų kontūrais.
   * Grąžina [x, y] (stačiakampio centras, arčiausiai kambario centro) arba null, jei laisvos vietos nėra (tada plano braižytojas
   * palieka įprastą N.labelPoint). Kiekvienam baldui paliekamas 4 cm tarpas. Neskaičiuojami: lubų daiktai, kilimai, sieniniai plokšti daiktai.
   */
  N.labelSpot = (p, r, tw, th) => {
    if (!p || !r || !r.pts || r.pts.length < 3) return null;
    const hw = tw / 2 + 2, hh = th / 2 + 2;
    const rects = [];
    for (const it of p.items) {
      if (it.level !== r.level || !G.inPoly([it.x, it.y], r.pts)) continue;
      const d = DEF(it.cat);
      if (!d || d.ceiling || d.model === 'rug' || d.model === 'ikRug') continue;
      const dm = N.itemDims(it);
      if (d.sym === 'thin' && dm.d < 8) continue;
      const a = ((it.rot || 0) * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a), ex = dm.w / 2 + 4, ey = dm.d / 2 + 4;
      rects.push({ x: it.x, y: it.y, c, sn, ex, ey, r: Math.hypot(ex, ey) });
    }
    // ašiai lygiagretus stačiakampis (centras q, pusės hw, hh) kertasi su pasuktu stačiakampiu (SAT)
    const hit = (q, R) => {
      if (Math.hypot(q[0] - R.x, q[1] - R.y) > R.r + Math.hypot(hw, hh)) return false;
      const dx = q[0] - R.x, dy = q[1] - R.y;
      // R ašys
      const ux = R.c, uy = R.sn, vx = -R.sn, vy = R.c;
      if (Math.abs(dx * ux + dy * uy) > R.ex + hw * Math.abs(ux) + hh * Math.abs(uy)) return false;
      if (Math.abs(dx * vx + dy * vy) > R.ey + hw * Math.abs(vx) + hh * Math.abs(vy)) return false;
      // x, y ašys
      if (Math.abs(dx) > hw + R.ex * Math.abs(ux) + R.ey * Math.abs(vx)) return false;
      if (Math.abs(dy) > hh + R.ex * Math.abs(uy) + R.ey * Math.abs(vy)) return false;
      return true;
    };
    const bb = G.bbox(r.pts), c0 = N.labelPoint ? N.labelPoint(r.pts) : G.centroid(r.pts);
    const inside = (q) => [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh], [0, -hh], [0, hh], [-hw, 0], [hw, 0]].every(([ox, oy]) => G.inPoly([q[0] + ox, q[1] + oy], r.pts));
    let best = null, bd = 1e12;
    const step = 10;
    for (let x = bb.x0 + hw; x <= bb.x0 + bb.w - hw; x += step) for (let y = bb.y0 + hh; y <= bb.y0 + bb.h - hh; y += step) {
      const q = [x, y], dd = (x - c0[0]) ** 2 + ((y - c0[1]) * 1.3) ** 2;
      if (dd >= bd || !inside(q)) continue;
      if (rects.some((R) => hit(q, R))) continue;
      best = q; bd = dd;
    }
    return best;
  };
  /* ---------- BAIGTA 6: daiktai ne sienoje ---------- */
  /* Šablono daiktai statyti 12 cm pertvarai, o šablono pataisos sieną vėliau padaro laikančią (≥ 20 cm) ar išorinę – daiktas
     atsiduria joje. Atitraukiamas statmenai iki sienos paviršiaus; prie jo pritvirtinti (veidrodis) juda kartu. */
  N.pushFromWalls = (p) => {
    let n = 0;
    const geo = {};
    for (const it of p.items || []) {
      const c = N.ITEMS[it.cat];
      if (!c || c.stairs || c.outdoor || c.ceiling || it.x == null) continue;
      const g = geo[it.level] || (geo[it.level] = N.levelGeom(p, it.level));
      const r = g.rooms.find((q) => !N.isOutdoor(q) && G.inPoly([it.x, it.y], q.pts));
      if (!r) continue;
      const dm = N.itemDims(it);
      if (!dm || !(dm.w > 0) || !(dm.d > 0)) continue;
      const start = { x: it.x, y: it.y };
      for (let pass = 0; pass < 2; pass++) {
        const P = G.itemPts(it, dm.w, dm.d), smp = [[it.x, it.y]];
        P.forEach((a, i) => { const b = P[(i + 1) % P.length]; for (let k = 0; k < 4; k++) smp.push([a[0] + ((b[0] - a[0]) * k) / 4, a[1] + ((b[1] - a[1]) * k) / 4]); });
        let mx = 0, my = 0;
        for (const w of g.walls) {
          if (w.kind === 'fence') continue;
          const L = G.dist(w.a, w.b);
          if (L < 1) continue;
          let nx = -(w.b[1] - w.a[1]) / L, ny = (w.b[0] - w.a[0]) / L;
          const side = (it.x - w.a[0]) * nx + (it.y - w.a[1]) * ny;
          if (side < 0) { nx = -nx; ny = -ny; }
          const half = (w.t || 10) / 2;
          let need = 0;
          for (const q of smp) {
            const pr = G.proj(w.a, w.b, q), t = pr.t * L;
            if (t <= 1 || t >= L - 1) continue;
            const s = (q[0] - w.a[0]) * nx + (q[1] - w.a[1]) * ny;
            if (pr.d < half - 0.5) need = Math.max(need, half - s);
          }
          // tik įlindimas iš savo pusės (ne siena kitoje daikto pusėje) ir ne daugiau kaip 20 cm
          if (need > 0 && need <= 20) { if (Math.abs(nx * need) > Math.abs(mx)) mx = nx * need; if (Math.abs(ny * need) > Math.abs(my)) my = ny * need; }
        }
        if (!mx && !my) break;
        it.x = Math.round((it.x + mx) * 10) / 10; it.y = Math.round((it.y + my) * 10) / 10;
      }
      if (it.x !== start.x || it.y !== start.y) n++;
    }
    if (n) p._rev = (p._rev || 0) + 1;
    return n;
  };

  /* ---------- 10a: baldai nuo kolonų ---------- */
  /* Kai kolonos po sija pastumti nebėra kur (N.Span.settleColumns), pasitraukia baldas: išilgai savo sienos, o jei nepavyksta –
     prie kitos tos pačios patalpos sienos. Priimama tik vieta, kurioje baldų patikra to daikto pastabų nepadaugina. */
  const CC_SOFT = /^(rug|ceilingLight|pendant|mirror|towel|wallLight|picture|curtain)$/;
  const CC_SPARE = /^(plant|tech-shelf|garage-shelf|shelf|pouf|side-table|toy-box)/;
  N.clearColumns = (p) => {
    const cols = (p.supports || []).filter((c) => c.kind === 'column' && c.x != null);
    if (!cols.length) return 0;
    let n = 0;
    const colPoly = (c) => [[c.x - 15.5, c.y - 15.5], [c.x + 15.5, c.y - 15.5], [c.x + 15.5, c.y + 15.5], [c.x - 15.5, c.y + 15.5]];
    const solid = (it) => { const c = N.ITEMS[it.cat]; if (!c || c.ceiling || c.outdoor || c.stairs || CC_SOFT.test(c.model || '') || c.sym === 'rug') return false; const dm = N.itemDims(it); return !!dm && dm.h >= 40; };
    const pts = (it) => { const dm = N.itemDims(it); return G.itemPts(it, dm.w, dm.d); };
    for (const it of p.items.filter(solid)) {
      const mine = cols.filter((c) => c.level === it.level);
      if (!mine.some((c) => overlap(pts(it), colPoly(c), 0.01))) continue;
      const r = p.rooms.find((q) => q.level === it.level && q.pts.length >= 3 && G.inPoly([it.x, it.y], q.pts));
      if (!r) continue;
      const issues = () => N.FurnCheck.compute(p, it.level); // ne run(): tas kešuoja pagal p._rev
      const before = issues(), own0 = before.filter((x) => x.id === it.id && !/kolonos/.test(x.msg)).length, all0 = before.filter((x) => !/kolonos/.test(x.msg)).length;
      const others = p.items.filter((o) => o !== it && o.level === it.level && solid(o)).map(pts);
      const doors = N.levelGeom(p, it.level).openings.filter((a) => a.o.kind === 'door' && a.wall), walls = N.levelGeom(p, it.level).walls.filter((w) => w.kind !== 'fence' && G.dist(w.a, w.b) > 1);
      const nearDoor = (P) => doors.some((a) => { const L = G.dist(a.wall.a, a.wall.b), c = [a.wall.a[0] + ((a.wall.b[0] - a.wall.a[0]) * a.along) / L, a.wall.a[1] + ((a.wall.b[1] - a.wall.a[1]) * a.along) / L], h = (a.o.w || 90) / 2; return overlap(P, [[c[0] - h, c[1] - h], [c[0] + h, c[1] - h], [c[0] + h, c[1] + h], [c[0] - h, c[1] + h]], 1); });
      const start = { x: it.x, y: it.y, rot: it.rot || 0 };
      // prie daikto pritvirtinti plokšti sieniniai (veidrodis virš praustuvo) juda kartu
      const ride = p.items.filter((o) => o !== it && o.level === it.level && /mirror/.test((N.ITEMS[o.cat] || {}).model || '') && Math.hypot(o.x - it.x, o.y - it.y) < 45).map((o) => ({ o, x: o.x, y: o.y, rot: o.rot || 0 }));
      const fits = () => {
        const P = pts(it);
        // ir ne sienos viduje (patalpos kontūras eina sienų ašimis)
        const Ps = G.itemPts(it, Math.max(1, N.itemDims(it).w - 5), Math.max(1, N.itemDims(it).d - 5));
        if (walls.some((w) => Ps.some((q) => { const pr = G.proj(w.a, w.b, q), L = G.dist(w.a, w.b); return pr.d < (w.t || 10) / 2 - 0.5 && pr.t * L > 1 && pr.t * L < L - 1; }))) return false;
        return insidePoly(P, r.pts) && !mine.some((c) => overlap(P, colPoly(c), 0.01)) && !others.some((Q) => overlap(P, Q, 1)) && !nearDoor(P) && roofOk(p, it);
      };
      const tryAt = (x, y, rot) => {
        it.x = Math.round(x); it.y = Math.round(y); it.rot = rot;
        if (!fits()) return false;
        ride.forEach((q) => { q.o.x = Math.round(q.x + it.x - start.x); q.o.y = Math.round(q.y + it.y - start.y); });
        if (++checks > 25) return false;
        const after = issues();
        return after.filter((x) => x.id === it.id).length <= own0 && after.length <= all0;
      };
      let ok = false, checks = 0;
      const a = (start.rot * Math.PI) / 180, ax = [Math.cos(a), Math.sin(a)];
      // ir truputį nuo sienos (iki 10 cm) – jei daiktas stovėjo įlindęs į ją
      const nx0 = -Math.sin(a), ny0 = Math.cos(a);
      for (let d = 5; d <= 180 && !ok; d += 5) {
        for (const g of [0, 4, -4, 8, -8]) {
          const bx = start.x + nx0 * g, by = start.y + ny0 * g;
          if ((ok = tryAt(bx + ax[0] * d, by + ax[1] * d, start.rot) || tryAt(bx - ax[0] * d, by - ax[1] * d, start.rot))) break;
        }
      }
      if (!ok && !ride.length) {
        // prie kitos sienos: nugara į sieną, slenkant išilgai jos
        const dm = N.itemDims(it), ctr = r.pts.reduce((s, q) => [s[0] + q[0] / r.pts.length, s[1] + q[1] / r.pts.length], [0, 0]);
        for (let i = 0; i < r.pts.length && !ok; i++) {
          const A = r.pts[i], B = r.pts[(i + 1) % r.pts.length], L = G.dist(A, B);
          if (L < dm.w + 4) continue;
          const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
          let nv = [-u[1], u[0]];
          if ((ctr[0] - A[0]) * nv[0] + (ctr[1] - A[1]) * nv[1] < 0) nv = [-nv[0], -nv[1]];
          const rot = Math.round((Math.atan2(-nv[0], nv[1]) * 180) / Math.PI); // daikto priekis (+y vietinėse) – nuo sienos
          for (let s = dm.w / 2 + 2; s <= L - dm.w / 2 - 2 && !ok; s += 10) {
            for (const gap of [dm.d / 2 + 2, dm.d / 2 + 8]) { if (tryAt(A[0] + u[0] * s + nv[0] * gap, A[1] + u[1] * s + nv[1] * gap, rot)) { ok = true; break; } }
          }
        }
      }
      if (ok) { n++; continue; }
      it.x = start.x; it.y = start.y; it.rot = start.rot;
      ride.forEach((q) => { q.o.x = q.x; q.o.y = q.y; });
      if (CC_SPARE.test(it.cat)) { p.items.splice(p.items.indexOf(it), 1); n++; }
    }
    if (n) p._rev = (p._rev || 0) + 1;
    return n;
  };
  /** Kolonos po šablono atidarymo ar apstatymo: kolona – nuo durų ir baldų, o jei jos judinti nėra kur – durys ar baldas nuo kolonos. */
  N.settleSupports = (p) => {
    if (!p || !N.Span || !N.Span.settleColumns || !(p.supports || []).some((c) => c.kind === 'column')) return 0;
    let n = N.Span.settleColumns(p);
    if (N.Span.slideDoors(p)) { n++; if (N.reachAll) N.reachAll(p, { any: true }); }
    if (N.FurnCheck) n += N.clearColumns(p);
    return n;
  };

  // Pasiekiamumas po šablono atidarymo: P pataisos (N.TplPlus.afterFurn) vykdomos po N.furnCheckFix ir gali vėl užstoti duris – todėl po newFromTemplate
  // dar kartą taisome (idempotentiška; kai P pats pridės N.reachAll kvietimą į afterFurn – nieko nebekeičia).
  (() => {
    const t0 = Date.now(), iv = setInterval(() => {
      const A = N.App;
      if (A && typeof A.newFromTemplate === 'function') {
        clearInterval(iv);
        if (A._reachHook) return;
        A._reachHook = true;
        const orig = A.newFromTemplate;
        A.newFromTemplate = function (id, ...a) {
          const r = orig.call(this, id, ...a);
          if (this.p) this._ikCnt = this.p.rooms.length;
          try { if (this.p && N.fixStairLights && N.fixStairLights(this.p)) { this.p._rev = (this.p._rev || 0) + 1; if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(this.p); } } catch (e) { console.error('Laiptų šviestuvai', e); } // P (vartai SV): perkėlus šviestuvus – nauja sąmata iš karto, ne po pirmo perjungimo
          try { if (this.p && N.completeRooms) N.completeRooms(this.p); } catch (e) { console.error('Papildymas', e); }
          try { if (this.p && N.kitchenWindowFix) N.kitchenWindowFix(this.p); } catch (e) { console.error('Virtuvės langas', e); }
          try { if (this.p && N.templateCosmetics) N.templateCosmetics(this.p); } catch (e) { console.error('Šablono kosmetika', e); }
          try { if (this.p && N.ensureCars) N.ensureCars(this.p); } catch (e) { console.error('Automobilis', e); }
          try { if (this.p && N.snapToWall) N.snapToWall(this.p); } catch (e) { console.error('Prie sienos', e); }
          try { if (this.p && N.markKitchenWindows) N.markKitchenWindows(this.p); } catch (e) { console.error('Priešsienis', e); }
          try { if (this.p) { this.p._rev = (this.p._rev || 0) + 1; if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(this.p); } } catch (e) { /* sąmatos talpykla */ }
          try { if (this.p && N.reachAll) N.reachAll(this.p, { any: true }); } catch (e) { console.error('Pasiekiamumas', e); }
          // sienos: daiktas, atsidūręs sienoje (pastorėjusi laikanti ar išorinė), atitraukiamas iki jos paviršiaus
          try { if (this.p && N.pushFromWalls && N.pushFromWalls(this.p) && N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(this.p); } catch (e) { console.error('Sienos', e); }
          // kolonos – paskutinės: kai baldai jau galutinėse vietose (10a: ne durų angoje, ne per baldus)
          try { if (this.p && N.settleSupports(this.p) && N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(this.p); } catch (e) { console.error('Kolonos', e); }
          // vonios ir WC – po visų perstūmimų (idempotentiška: tvarkingų neliečia)
          try { if (this.p && N.fixBathrooms(this.p, { all: true }) && N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(this.p); } catch (e) { console.error('Vonios', e); }
          return r;
        };
        // Ištrynus kambarį jo baldai ir šviestuvai nebekaba lauke: prieš istorijos įrašą pašalinami daiktai be kambario (kritika 31 a)
        if (typeof A.commit === 'function' && !A._orphanHook) {
          A._orphanHook = true;
          const oc = A.commit;
          A.commit = function (...a) {
            try {
              const p = this.p, cnt = p ? p.rooms.length : 0;
              // kambarių sumažėjo, o likusieji yra ankstesnės būsenos dalis (ne kitas projektas) – tai kambario trynimas
              if (p && (this._ikCnt == null || cnt < this._ikCnt) && this.hist && this.hist.last && N.dropOrphans) {
                const prev = new Set(JSON.parse(this.hist.last).rooms.map((r) => r.id)), cur = p.rooms.map((r) => r.id);
                if (cur.every((id) => prev.has(id)) && [...prev].some((id) => !cur.includes(id))) N.dropOrphans(p, { all: true });
              }
              this._ikCnt = cnt;
            } catch (e) { console.error('Našlaičiai', e); }
            return oc.apply(this, a);
          };
        }
      } else if (Date.now() - t0 > 30000) clearInterval(iv);
    }, 100);
  })();
  /* ---------- Vonios ir WC (e1230 VIDUS, 1 užd.): privalomi prietaisai, durys atsidaro, 60 cm takas ----------
     WC – unitazas ir praustuvas; vonia – praustuvas ir dušas ar vonia (unitazas vonioje, jei name nėra WC su unitazu).
     Veikia tik tada, kai dabartinis išdėstymas to netenkina: prietaisai perdedami prie sienų (pirmiausia – toje pačioje vietoje),
     netelpant mažinami, kraštutiniu atveju durys pasukamos varstytis į išorę. Matas toks pat kaip tests/interjeras-vonios.js. */
  const SAN_WC = /^toilet/, SAN_SINK = /^(sink|laundry-sink)/, SAN_WASH = /^(shower|bathtub|bath-free)/;
  const isSan = (c) => SAN_WC.test(c) || SAN_SINK.test(c) || SAN_WASH.test(c);
  const BR = 29.5, BC = 4; // žmogaus spindulys (≥ 60 cm takas) ir tinklelio žingsnis
  const bathBox = (o, dm) => { const a = (o.rot || 0) * RAD; return { x: o.x, y: o.y, c: Math.cos(a), s: Math.sin(a), hw: dm.w / 2, hd: dm.d / 2 }; };
  const bxLocal = (b, x, y) => [(x - b.x) * b.c + (y - b.y) * b.s, -(x - b.x) * b.s + (y - b.y) * b.c];
  const bxDist = (b, x, y) => { const [lx, ly] = bxLocal(b, x, y); return Math.hypot(Math.max(0, Math.abs(lx) - b.hw), Math.max(0, Math.abs(ly) - b.hd)); };
  const bathSolid = (it) => {
    const d = DEF(it.cat);
    if (!d || d.stairs || d.ceiling || d.outdoor || /rug|kilim|mirror|curtain|art\b|lamp-wall/.test(it.cat) || /^(rug|ikRug|mirror|ikMirror|art|ikArt|curtain|ikCurtain)/.test(d.model || '')) return false;
    if ((it.z != null ? it.z : d.z || 0) >= 60) return false;
    const dm = N.itemDims(it);
    return dm.h >= 25 && dm.w >= 15 && dm.d >= 15;
  };
  const isSwing = (o) => { const st = (N.DOOR_TYPES && N.DOOR_TYPES[o.type] && N.DOOR_TYPES[o.type].style) || ''; return o.kind === 'door' && o.type !== 'opening' && !/sliding|garage|hst|opening/.test(st); };
  /** Zonos prie durų, kuriose negali būti daiktų: varstymo kvadratas (kaip FurnCheck, tik į tą pusę, į kurią atsidaro) ir
      45 cm prieš angą iš šios pusės (kaip N.reachRoom voniai). */
  function doorZonesOf(d) {
    const { fr, o, t, sg } = d, st = (N.DOOR_TYPES && N.DOOR_TYPES[o.type] && N.DOOR_TYPES[o.type].style) || '';
    const rect = (hw, a, b, side) => { const n = [fr.n[0] * side, fr.n[1] * side]; return [[-hw, a], [hw, a], [hw, b], [-hw, b]].map(([x, y]) => [fr.c[0] + fr.u[0] * x + n[0] * y, fr.c[1] + fr.u[1] * x + n[1] * y]); };
    const out = { reach: rect(o.w / 2 + 5, 0, t / 2 + 45, sg), swing: null };
    const s = o.flip ? -1 : 1;
    if (s === sg && isSwing(o)) { const L = /double/.test(st) ? o.w / 2 : o.w; out.swing = rect(o.w / 2, t / 2 + 1, t / 2 + 1 + L, sg); }
    return out;
  }
  /** Ar daiktas (daugiakampis P, z, dm) kliūva prie durų. */
  const doorHit = (zones, P, z, dm, flat) => !flat && zones.some((Z) => (Z.swing && z < 200 && overlap(P, Z.swing, 0.5)) || (z < 100 && overlap(P, Z.reach, 1)));
  const flatItem = (it, dm) => dm.h <= 3 || dm.d <= 6 || /mirror|rug|curtain/i.test(it.cat);
  function bathCtx(p, r) {
    const g = N.levelGeom(p, r.level);
    const RC = roomCtx(p, r, { skip: new Set(N.roomItems(p, r).map((i) => i.id)) });
    const doors = [], wins = [];
    for (const at of g.openings) {
      if (!at.wall) continue;
      const fr = N.openingFrame(at), o = at.o, t = at.wall.t || 10, k = t / 2 + 30;
      for (const sg of [1, -1]) {
        const q = [fr.c[0] + fr.n[0] * sg * k, fr.c[1] + fr.n[1] * sg * k];
        if (!G.inPoly(q, r.pts)) continue;
        if (o.kind !== 'window' && (o.kind === 'door' || (o.sill || 0) < 40)) doors.push({ at, o, fr, sg, q, t });
        else { // langas: aukšti baldai jo neuždengia
          const hw = o.w / 2, n = [fr.n[0] * sg, fr.n[1] * sg];
          wins.push([[-hw, 0], [hw, 0], [hw, t / 2 + 8], [-hw, t / 2 + 8]].map(([a, b]) => [fr.c[0] + fr.u[0] * a + n[0] * b, fr.c[1] + fr.u[1] * a + n[1] * b]));
        }
      }
    }
    // tinklelis: laisva nuo sienų (durų angose – praėjimas)
    const bb = G.bbox(r.pts), M = 70, x0 = bb.x0 - M, y0 = bb.y0 - M, nx = Math.ceil((bb.w + 2 * M) / BC), ny = Math.ceil((bb.h + 2 * M) / BC);
    const segs = [];
    for (const w of g.walls) {
      if (w.kind === 'fence' || w.kind === 'rail') continue;
      const Lw = G.dist(w.a, w.b); if (Lw < 1) continue;
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
      const gaps = g.openings.filter((at) => at.wall === w && (at.o.kind !== 'window' || (at.o.sill || 0) < 40)).map((at) => [at.along - at.o.w / 2, at.along + at.o.w / 2]).sort((a, b) => a[0] - b[0]);
      let s0 = 0;
      const push = (a, b) => { if (b - a > 1) segs.push({ a: [w.a[0] + u[0] * a, w.a[1] + u[1] * a], b: [w.a[0] + u[0] * b, w.a[1] + u[1] * b], t: w.t || 10 }); };
      for (const gp of gaps) { push(s0, gp[0]); s0 = Math.max(s0, gp[1]); }
      push(s0, Lw);
    }
    const base = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * BC, y = y0 + (j + 0.5) * BC;
      const inDoor = doors.some((d) => { const dx = x - d.fr.c[0], dy = y - d.fr.c[1]; return Math.abs(dx * d.fr.u[0] + dy * d.fr.u[1]) <= Math.max(4, d.o.w / 2 - BR) && Math.abs(dx * d.fr.n[0] + dy * d.fr.n[1]) <= d.t / 2 + BR + 6; });
      if (!inDoor && (!G.inPoly([x, y], r.pts) || segs.some((s) => G.proj(s.a, s.b, [x, y]).d < s.t / 2 + BR))) continue;
      base[j * nx + i] = 1;
    }
    const cols = [];
    for (const sc of p.supports || []) {
      if (sc.kind !== 'column' || sc.level !== r.level || sc.x == null) continue;
      const hs = N.colHalf ? N.colHalf(sc) : 7;
      cols.push({ box: { x: sc.x, y: sc.y, c: 1, s: 0, hw: hs, hd: hs }, P: [[sc.x - hs, sc.y - hs], [sc.x + hs, sc.y - hs], [sc.x + hs, sc.y + hs], [sc.x - hs, sc.y + hs]] });
    }
    return { p, r, g, RC, doors, wins, x0, y0, nx, ny, base, walls: segs, cols };
  }
  /** Ar nuo kiekvienų durų prieinamas kiekvienas prietaisas (fix: [{box, cat}]; solid – visos kliūtys). Grąžina nepasiektų sąrašą. */
  function bathReach(C, fix, solid) {
    const { nx, ny, x0, y0, base } = C;
    if (!C.doors.length || !fix.length) return [];
    const free = base.slice();
    for (const b of solid) {
      const ext = Math.hypot(b.hw, b.hd) + BR + BC;
      const i0 = Math.max(0, Math.floor((b.x - ext - x0) / BC)), i1 = Math.min(nx - 1, Math.ceil((b.x + ext - x0) / BC));
      const j0 = Math.max(0, Math.floor((b.y - ext - y0) / BC)), j1 = Math.min(ny - 1, Math.ceil((b.y + ext - y0) / BC));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (free[j * nx + i] && bxDist(b, x0 + (i + 0.5) * BC, y0 + (j + 0.5) * BC) < BR) free[j * nx + i] = 0;
    }
    const miss = [];
    const st = new Int32Array(nx * ny);
    for (let di = 0; di < C.doors.length; di++) {
      const d = C.doors[di], seen = new Uint8Array(nx * ny), cells = [];
      let top = 0;
      const ci0 = Math.floor((d.q[0] - x0) / BC), cj0 = Math.floor((d.q[1] - y0) / BC);
      for (let j = cj0 - 8; j <= cj0 + 8; j++) for (let i = ci0 - 8; i <= ci0 + 8; i++) {
        if (i < 0 || j < 0 || i >= nx || j >= ny) continue;
        const k = j * nx + i;
        if (free[k] && Math.hypot(x0 + (i + 0.5) * BC - d.q[0], y0 + (j + 0.5) * BC - d.q[1]) < 30) { seen[k] = 1; st[top++] = k; }
      }
      while (top) {
        const c = st[--top], ci = c % nx, cj = (c - ci) / nx;
        cells.push(c);
        if (ci + 1 < nx && free[c + 1] && !seen[c + 1]) { seen[c + 1] = 1; st[top++] = c + 1; }
        if (ci > 0 && free[c - 1] && !seen[c - 1]) { seen[c - 1] = 1; st[top++] = c - 1; }
        if (cj + 1 < ny && free[c + nx] && !seen[c + nx]) { seen[c + nx] = 1; st[top++] = c + nx; }
        if (cj > 0 && free[c - nx] && !seen[c - nx]) { seen[c - nx] = 1; st[top++] = c - nx; }
      }
      if (!cells.length) { miss.push({ door: di, cat: '*' }); continue; }
      for (const f of fix) {
        const b = f.box, front = SAN_WC.test(f.cat) || SAN_SINK.test(f.cat);
        const ok = cells.some((c) => { const ci = c % nx, x = x0 + (ci + 0.5) * BC, y = y0 + ((c - ci) / nx + 0.5) * BC; if (!front) return bxDist(b, x, y) <= BR + 10; const [lx, ly] = bxLocal(b, x, y); return ly > b.hd && ly <= b.hd + BR + 10 && Math.abs(lx) <= b.hw + 6; });
        if (!ok) miss.push({ door: di, cat: f.cat });
      }
    }
    return miss;
  }
  /** Vonios / WC trūkumai (tušti – gerai). need – {toilet, sink, wash}. */
  function bathIssues(C, items, need) {
    const out = [];
    const fix = items.filter((it) => isSan(it.cat));
    if (need.sink && !fix.some((i) => SAN_SINK.test(i.cat))) out.push('nėra praustuvo');
    if (need.toilet && !fix.some((i) => SAN_WC.test(i.cat))) out.push('nėra unitazo');
    if (need.wash && !fix.some((i) => SAN_WASH.test(i.cat))) out.push('nėra dušo ar vonios');
    const solid = items.filter(bathSolid), boxes = solid.map((it) => bathBox(it, N.itemDims(it)));
    const zs = C.doors.map(doorZonesOf);
    for (const it of items) { const def = DEF(it.cat) || {}, dm = N.itemDims(it); if (!def.ceiling && doorHit(zs, G.itemPts(it, dm.w, dm.d), it.z != null ? it.z : def.z || 0, dm, flatItem(it, dm))) out.push('durys neatsidaro: ' + it.cat); }
    for (const it of fix) {
      const dm = N.itemDims(it), P = G.itemPts(it, dm.w - 4, dm.d - 4);
      if (P.some((q) => !G.inPoly(q, C.r.pts) || C.walls.some((w) => { const pr = G.proj(w.a, w.b, q); return pr.t > 0.001 && pr.t < 0.999 && pr.d < w.t / 2 - 1; }))) out.push('sienoje: ' + it.cat);
      else if (it.cat !== 'bath-free' && !C.walls.some((w) => G.itemPts(it, dm.w, dm.d).filter((q) => G.proj(w.a, w.b, q).d <= w.t / 2 + 6).length >= 2)) out.push('ne prie sienos: ' + it.cat);
    }
    for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
      if (!isSan(solid[i].cat) && !isSan(solid[j].cat)) continue;
      const A = solid[i], B = solid[j], a = N.itemDims(A), b = N.itemDims(B);
      if (overlap(G.itemPts(A, a.w - 3, a.d - 3), G.itemPts(B, b.w - 3, b.d - 3), 0)) out.push('persidengia: ' + A.cat + '+' + B.cat);
    }
    for (const it of fix) { const dm = N.itemDims(it), P = G.itemPts(it, dm.w, dm.d); if (C.cols.some((c) => overlap(P, c.P, 1))) out.push('kolonoje: ' + it.cat); }
    const miss = bathReach(C, fix.map((it) => ({ cat: it.cat, box: bathBox(it, N.itemDims(it)) })), boxes.concat(C.cols.map((c) => c.box)));
    miss.forEach((m) => out.push('nėra 60 cm tako: ' + m.cat));
    return out;
  }
  /** Galimos vietos prie sienų: nugara į sieną, kas 7 cm ir abiejuose galuose; atmetamos sienos, durų lankas, langas (aukštiems), kitos kliūtys. */
  function bathCands(C, spec, other, keep) {
    const { RC } = C;
    const out = [];
    for (const e of RC.ie) {
      const rot = rotFromBack([-e.n[0], -e.n[1]]);
      const lo = spec.w / 2 + 0.3, hi = e.L - spec.w / 2 - 0.3;
      if (hi < lo) continue;
      const ts = [lo, hi];
      for (let t = lo + 7; t < hi - 3; t += 7) ts.push(t);
      if (keep) { const t = dot(sub([keep.x, keep.y], e.a), e.u); if (t > lo && t < hi) ts.push(t); }
      for (const t of ts) {
        const x = e.a[0] + e.u[0] * t + e.n[0] * (spec.d / 2 + 0.3), y = e.a[1] + e.u[1] * t + e.n[1] * (spec.d / 2 + 0.3);
        const o = { x, y, rot };
        const P = G.itemPts(o, spec.w, spec.d);
        if (!insidePoly(P, RC.inner)) continue;
        const box = bathBox(o, spec);
        const def = DEF(spec.cat) || {};
        if (doorHit(C.zs, P, def.z || 0, { w: spec.w, d: spec.d, h: def.h || 50 }, false)) continue;
        const onWin = C.wins.some((W) => overlap(P, W, 1));
        if (onWin && /^(shower|towel)/.test(spec.cat)) continue;
        if (other.some((B) => overlap(P, B, 1))) continue;
        // unitazui – bent 30 cm nuo ašies iki šoninės sienos ar kito daikto
        let side = null;
        if (SAN_WC.test(spec.cat)) { side = localRect(o, -30, -spec.d / 2, 30, spec.d / 2); if (!insidePoly(side, RC.inner) || other.some((B) => overlap(side, B, 1))) continue; }
        const dd = C.doors.length ? Math.min(...C.doors.map((d) => Math.hypot(x - d.fr.c[0], y - d.fr.c[1]))) : 0;
        const end = Math.abs(t - lo) < 1 || Math.abs(t - hi) < 1;
        let sc = SAN_WASH.test(spec.cat) ? dd + (end ? 120 : 0) - (onWin ? 80 : 0)
          : SAN_WC.test(spec.cat) ? dd * 0.4 + (end ? 25 : 0) - (C.doors.some((d) => Math.abs((x - d.fr.c[0]) * d.fr.u[0] + (y - d.fr.c[1]) * d.fr.u[1]) < 25) ? 50 : 0)
          : -dd * 0.5 - (onWin ? 100 : 0) + (end ? 10 : 0);
        if (keep && Math.hypot(x - keep.x, y - keep.y) < 8 && Math.abs(((rot - (keep.rot || 0)) % 360 + 360) % 360) < 2) sc += 400;
        else if (keep) sc -= Math.hypot(x - keep.x, y - keep.y) * 0.1;
        out.push({ o, P, side, box, sc, end });
      }
    }
    return out.sort((a, b) => b.sc - a.sc);
  }
  /** Ieško išdėstymo visiems specs (atbulinė paieška; po kiekvieno prietaiso tikrinamas takas). */
  function bathSearch(C, specs, others) {
    const otherPolys = others.filter(bathSolid).map((it) => { const dm = N.itemDims(it); return G.itemPts(it, dm.w, dm.d); }).concat(C.cols.map((c) => c.P));
    const otherBoxes = others.filter(bathSolid).map((it) => bathBox(it, N.itemDims(it))).concat(C.cols.map((c) => c.box));
    const cands = specs.map((s) => bathCands(C, s, otherPolys, s.keep));
    if (cands.some((c) => !c.length)) return null;
    let best = null, leaves = 0, calls = 0;
    const chosen = [];
    const dfs = (i, score) => {
      if (leaves >= 6 || calls > 1500) return;
      if (i === specs.length) { leaves++; if (!best || score > best.score) best = { score, pick: chosen.slice() }; return; }
      let tried = 0;
      for (const c of cands[i]) {
        if (leaves >= 6 || calls > 1500 || (leaves && tried > 14)) return;
        if (chosen.some((q) => overlap(c.P, q.P, 1) || (c.side && overlap(c.side, q.P, 1)) || (q.side && overlap(q.side, c.P, 1)))) continue;
        chosen.push(c);
        calls++;
        const miss = bathReach(C, chosen.map((q, k) => ({ cat: specs[k].cat, box: q.box })), otherBoxes.concat(chosen.map((q) => q.box)));
        if (!miss.length) { tried++; dfs(i + 1, score + c.sc); }
        chosen.pop();
      }
    };
    dfs(0, 0);
    return best && best.pick;
  }
  // savi id (ne N.uid): auksiniuose vaizduose N.uid numeriai rakina kambarius – papildomi daiktai jų neturi pastumti
  const bathId = () => 'ib' + Math.random().toString(36).slice(2, 10);
  /** Vienos vonios / WC sutvarkymas. Grąžina true, jei pakeista. */
  function solveBath(p, r, need, opt = {}) {
    let C = bathCtx(p, r);
    const items = N.roomItems(p, r);
    if (!bathIssues(C, items, need).length) return false;
    if (!opt.all && items.some((i) => isSan(i.cat) && !i.auto)) return false; // vartotojo sudėtų prietaisų neliečiame
    const san = items.filter((it) => isSan(it.cat));
    const others = items.filter((it) => !isSan(it.cat));
    const byKind = (re) => san.filter((it) => re.test(it.cat));
    const washes = byKind(SAN_WASH).sort((a, b) => (/^shower/.test(a.cat) ? 0 : 1) - (/^shower/.test(b.cat) ? 0 : 1));
    const oSink = byKind(SAN_SINK)[0], oWc = byKind(SAN_WC)[0], oWash = washes[0];
    const area = N.roomArea(r);
    const specOfIt = (it) => { const dm = N.itemDims(it); return { cat: it.cat, w: dm.w, d: dm.d, keep: it, src: it }; };
    const mk = (cat, w, d, it) => ({ cat, w, d, keep: it, src: it });
    const big = r.type === 'bath' && area >= 5;
    const sink0 = oSink ? specOfIt(oSink) : r.type === 'wc' ? mk('sink', 50, 35) : mk('sink', big ? 80 : 60, 48);
    const wc0 = oWc ? specOfIt(oWc) : mk('toilet', 40, 55);
    const wash0 = oWash ? specOfIt(oWash) : mk(big ? 'shower' : 'shower-sq', big ? 120 : 90, 90);
    const bathOnly = oWash && !/^shower/.test(oWash.cat);
    const sinkSm = (w, d) => mk('sink', w, d, oSink);
    const washSm = (w) => mk('shower-sq', w, w, oWash);
    const tiers = [
      { sink: sink0, wc: wc0, wash: wash0, extra: true },
      { sink: sink0, wc: wc0, wash: wash0 },
      { sink: sinkSm(60, 48), wc: wc0, wash: bathOnly ? mk('bathtub', 150, 70, oWash) : wash0 },
      { sink: sinkSm(60, 48), wc: wc0, wash: washSm(90) },
      { sink: sinkSm(50, 35), wc: wc0, wash: washSm(90) },
      { sink: sinkSm(50, 35), wc: mk('toilet', 36, 48, oWc), wash: washSm(80) },
      { sink: sinkSm(45, 30), wc: mk('toilet', 36, 48, oWc), wash: washSm(70) },
      { sink: sinkSm(40, 22), wc: mk('toilet', 36, 48, oWc), wash: washSm(70) }, // siauram WC – rankų plovimo praustuvėlis
      { sink: sinkSm(40, 22), wc: mk('toilet', 36, 48, oWc), wash: washSm(70), bare: true },
    ];
    const flippable = () => C.doors.filter((d) => isSwing(d.o) && (d.o.flip ? -1 : 1) === d.sg);
    for (const flip of [false, true]) {
      let flipped = [];
      if (flip) { // durys į išorę – tik jei kitoje pusėje varčiai nieko nestovi
        for (const d of flippable()) {
          const Z = doorZonesOf(Object.assign({}, d, { o: Object.assign({}, d.o, { flip: !d.o.flip }), sg: -d.sg }));
          if (Z.swing && p.items.some((it) => { if (it.level !== r.level || items.includes(it) || !bathSolid(it)) return false; const dm = N.itemDims(it); return overlap(G.itemPts(it, dm.w, dm.d), Z.swing, 2); })) continue;
          d.o.flip = !d.o.flip; flipped.push(d.o);
        }
        if (!flipped.length) break;
        p._rev = (p._rev || 0) + 1;
      }
      C.zs = C.doors.map(doorZonesOf);
      for (const T of tiers) {
        const keepOthers = T.bare ? others.filter((it) => !bathSolid(it)) : others;
        const specs = [];
        if (need.wash || oWash) specs.push(T.wash);
        if (T.extra) washes.slice(1).forEach((it) => specs.push(specOfIt(it)));
        if (need.toilet || oWc) specs.push(T.wc);
        if (need.sink || oSink) specs.push(T.sink);
        const pick = bathSearch(C, specs, keepOthers);
        if (!pick) continue;
        applyBath(C, p, r, specs, pick, san, keepOthers, items);
        return true;
      }
      flipped.forEach((o) => { o.flip = !o.flip; });
    }
    return false;
  }
  /** Įrašo rastą išdėstymą: prietaisai, veidrodis virš praustuvo, sieniniai daiktai, kurie dabar užstotų. */
  function applyBath(C, p, r, specs, pick, san, others, before) {
    const used = new Set();
    const oldSink = san.find((i) => SAN_SINK.test(i.cat));
    const oldAt = oldSink && { x: oldSink.x, y: oldSink.y, rot: oldSink.rot || 0 };
    const out = specs.map((s, k) => {
      let it = s.src && !used.has(s.src.id) ? s.src : null;
      const dm = it && it.cat === s.cat ? N.itemDims(it) : null;
      if (it) used.add(it.id);
      if (!it) it = { id: bathId(), level: r.level, cat: s.cat, auto: true };
      if (it.cat !== s.cat) { it.cat = s.cat; delete it.w; delete it.d; delete it.h; delete it.size; delete it.product; }
      const def = DEF(s.cat);
      if (dm ? dm.w !== s.w || dm.d !== s.d : def.w !== s.w || def.d !== s.d) { delete it.size; it.w = s.w; it.d = s.d; }
      const o = pick[k].o;
      it.x = Math.round(o.x * 10) / 10; it.y = Math.round(o.y * 10) / 10; it.rot = o.rot;
      return it;
    });
    const drop = new Set(before.filter((i) => isSan(i.cat) && !used.has(i.id)).map((i) => i.id));
    before.forEach((i) => { if (!isSan(i.cat) && !others.includes(i)) drop.add(i.id); });
    // veidrodžiai – iš naujo virš praustuvų; kiti sieniniai, kuriuos dabar dengia prietaisas, – pašalinami
    const newSink = out.find((i) => SAN_SINK.test(i.cat));
    before.forEach((i) => {
      if (used.has(i.id) || drop.has(i.id) || isSan(i.cat) || (DEF(i.cat) || {}).ceiling) return;
      if (/^(mirror|ik-mirror)/.test(i.cat)) { drop.add(i.id); return; }
      if (bathSolid(i)) return;
      const hits = (o) => { const dm = N.itemDims(i), P = G.itemPts(o, dm.w, dm.d); return out.some((f) => { const d2 = N.itemDims(f); return d2.h > (i.z || (DEF(i.cat) || {}).z || 0) && overlap(P, G.itemPts(f, d2.w, d2.d), 1); }); };
      const def = DEF(i.cat) || {}, dmi = N.itemDims(i);
      if (!hits(i) && !doorHit(C.zs, G.itemPts(i, dmi.w, dmi.d), i.z != null ? i.z : def.z || 0, dmi, flatItem(i, dmi))) return;
      // džiovintuvas ir kiti sieniniai – į kitą laisvą sienos vietą; netelpant – šalinami
      const obst = out.concat(p.items.filter((q) => q !== i && q.level === r.level && bathSolid(q) && !isSan(q.cat) && G.inPoly([q.x, q.y], r.pts)));
      const dm = N.itemDims(i), c = bathCands(C, { cat: i.cat, w: dm.w, d: dm.d }, obst.map((f) => { const d2 = N.itemDims(f); return G.itemPts(f, d2.w, d2.d); }).concat(C.cols.map((q) => q.P)), i)[0];
      if (c) { i.x = Math.round(c.o.x * 10) / 10; i.y = Math.round(c.o.y * 10) / 10; i.rot = c.o.rot; } else drop.add(i.id);
    });
    // sieninis šviestuvas prie praustuvo juda kartu su juo
    if (oldAt && newSink) for (const i of p.items) {
      if (i.level !== r.level || !/lamp-wall|^ik-l-wall/.test(i.cat) || Math.hypot(i.x - oldAt.x, i.y - oldAt.y) >= 90 || !G.inPoly([i.x, i.y], r.pts)) continue;
      const v = G.rot([i.x - oldAt.x, i.y - oldAt.y], (newSink.rot - oldAt.rot) * RAD);
      i.x = newSink.x + v[0]; i.y = newSink.y + v[1]; i.rot = (i.rot || 0) + newSink.rot - oldAt.rot;
    }
    p.items = p.items.filter((i) => !drop.has(i.id));
    out.forEach((i) => { if (!p.items.includes(i)) p.items.push(i); });
    if (DEF('mirror')) for (const s of out.filter((i) => i.cat === 'sink' || i.cat === 'sink2')) {
      const dm = N.itemDims(s), md = DEF('mirror'), fw = fwdOf(s.rot);
      const w = Math.min(dm.w, 80), back = dm.d / 2 - md.d / 2;
      const m = { id: bathId(), level: r.level, cat: 'mirror', x: Math.round((s.x - fw[0] * back) * 10) / 10, y: Math.round((s.y - fw[1] * back) * 10) / 10, rot: s.rot, auto: true };
      if (w !== md.w) m.w = w;
      const g = N.levelGeom(p, r.level);
      const onWin = g.openings.some((at) => at.wall && at.o.kind === 'window' && Math.hypot(N.openingFrame(at).c[0] - m.x, N.openingFrame(at).c[1] - m.y) < at.o.w / 2 + w / 2 && G.lineDist(at.wall.a, at.wall.b, [m.x, m.y]) < (at.wall.t || 10) / 2 + 8);
      if (!onWin) p.items.push(m);
    }
    p._rev = (p._rev || 0) + 1;
  }
  /** Visos namo vonios ir WC. opt.all – ir vartotojo sudėti prietaisai; opt.rooms – tik šios. Grąžina sutvarkytų patalpų skaičių. */
  N.fixBathrooms = (p, opt = {}) => {
    if (!p || !p.rooms) return 0;
    const rooms = p.rooms.filter((r) => /^(bath|wc)$/.test(r.type) && !N.isOutdoor(r) && r.pts.length >= 3);
    if (!rooms.length) return 0;
    const wcHasToilet = () => p.rooms.some((r) => r.type === 'wc' && !N.isOutdoor(r) && N.roomItems(p, r).some((i) => SAN_WC.test(i.cat)));
    let n = 0;
    rooms.sort((a, b) => (a.type === 'wc' ? 0 : 1) - (b.type === 'wc' ? 0 : 1)); // pirma WC – nuo jų priklauso, ar vonioje būtinas unitazas
    for (const r of rooms) {
      if (opt.rooms && !opt.rooms.includes(r.id)) continue;
      const need = r.type === 'wc' ? { toilet: true, sink: true } : { sink: true, wash: true, toilet: !wcHasToilet() };
      try { if (solveBath(p, r, need, opt)) n++; } catch (e) { console.error('Vonia', e); }
    }
    return n;
  };
  N.bathIssues = (p, r) => bathIssues(bathCtx(p, r), N.roomItems(p, r), r.type === 'wc' ? { toilet: true, sink: true } : { sink: true, wash: true });
  N._furnishDebug = { bayNooks, bayNook, roomCtx, overlap, insidePoly, localRect, PLANS, kitchenSet, loungeSet, diningSet, context, compCands, cornersOf, cornerTry, legList, decorRoom, curtains };
})();
