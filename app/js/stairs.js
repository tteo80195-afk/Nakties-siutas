/* Namo konfigūratorius — laiptų geometrija, išdėstymas ir kaina.
   N.stairGeom(item[, p]) → {n, h, b, L, H, W, rule, ok, kind, fitL} (cm): pakopų skaičius n, pakopos aukštis h, gylis b,
     laiptų ilgis kelio linija L (be aikštelių), įveikiamas aukštis H = aukščių skirtumas (aukštas + perdanga, N.levelZ), plotis W,
     rule = 2h + b. Tinkama, kai 60 ≤ 2h + b ≤ 65, h ≤ 18,5 (norma ≤ 20) ir b ≥ 25.
   N.stairFit(item[, p]) → rekomenduojami matmenys {d} (tiesiems – ilgis, kad h ≈ 17,5 ir 2h + b ≈ 62).
   N.stairPlace(p, li, it, pt[, rot]) → {x, y, rot, d, clash} – laiptai išilgai laisviausios krypties, šonu prie sienos, nekertant sienų ir kitų patalpų.
   N.stairPrice(it) → {id, mult} – kainos eilutė pagal medžiagą (spalvą), daugiklis pagal formos sudėtingumą.
   stairGeom(...).rail – turėklai ir aptvarai (STR 2.02.12 35.3 p., 71.1 p.; STR 2.02.09 47.6 p.; taisyklę normose tikrina agentas B):
     {need, minSteps, h, hMin, mode, sides:[{id, name, open}], open:[id], rails:[id], guardOk, ok, len (m)} – need: laiptai turi
     ≥ minSteps pakopų (daugiau kaip 3); h: turėklo aukštis (it.rail.h, numatyta 90 cm, ≥ hMin); open: šonai, kurie nėra prie sienos
     (juose privalomas aptvaras su turėklu); rails: šonai su turėklu pagal it.rail.sides ('open' – atvirose pusėse, prie sienos tik jei
     atvirų nėra; 'both' – visose; 'none' – be turėklų); guardOk: visi atviri šonai aptverti; ok = !need || (rails ≥ 1 && h ≥ hMin && guardOk).
   Laiptai su pasukamomis pakopomis (kind 'Lw' – L, 'Uw' – U; posūkis be aikštelės): N.stairWinder(kind, w, d, n) → pakopų išdėstymas
     (vietinės koord., cm): ėjimo linija (path, maršo viduryje), pakopų ribos {s, I (vidinis galas), O (išorinis)}, pakopų daugiakampiai,
     siauriausias galas narrow. Ribos ėjimo linijoje – po vienodą žingsnį (pakopos gylis ėjimo linijoje = tiesios pakopos gylis); posūkyje
     „išlygintos“ (balansuotos) pakopos: vidinis galas tolygiai paskirstomas vidiniame krašte ± k pakopų nuo kampo, kad siauriausias
     galas būtų ≥ 10 cm (WIND.bInnerMin; DIN 18065 / EN ISO 14122-3 praktika – prielaida, tikslinama). stairGeom(...).winder = {n, narrow, ok}. */
(function () {
  const N = window.N;
  const G = N.G;
  const RULE = { min: 60, max: 65, target: 62, hMax: 18.5, hMin: 15, hTarget: 17.5, bMin: 25 };
  N.STAIR_RULE = RULE;
  // Turėklai: privalomi laiptams, turintiems daugiau kaip 3 pakopas; aukštis ≥ 0,9 m; atvirose pusėse – aptvaras (STR 2.02.12 35.3 p., 71.1 p.; STR 2.02.09 47.6 p.)
  const RAIL = { minSteps: 4, hMin: 90, hDef: 90 };
  N.STAIR_RAIL = RAIL;
  const SIDE_NAME = { left: 'kairėje', right: 'dešinėje', back: 'gale', inner: 'viduryje (laiptų akis)', outer: 'išorėje' };
  /** Laiptų šonai vietinėmis koordinatėmis (cm): kraštinės su išorine normale. Kairė / dešinė – lipant aukštyn (kelias eina −y kryptimi). */
  function sideEdges(kind, w, d) {
    const E = (id, a, b, n) => ({ id, a, b, n });
    if (kind === 'L') { const fw = Math.min(110, w / 2); return [E('left', [-w / 2, d / 2], [-w / 2, -d / 2], [-1, 0]), E('back', [-w / 2, -d / 2], [w / 2, -d / 2], [0, -1]), E('inner', [-w / 2 + fw, d / 2], [-w / 2 + fw, -d / 2 + fw], [1, 0]), E('inner', [-w / 2 + fw, -d / 2 + fw], [w / 2, -d / 2 + fw], [0, 1])]; }
    if (kind === 'U') { const fw = (w - 10) / 2, ld = Math.min(100, d * 0.35); return [E('left', [-w / 2, d / 2], [-w / 2, -d / 2], [-1, 0]), E('right', [w / 2, d / 2], [w / 2, -d / 2], [1, 0]), E('back', [-w / 2, -d / 2], [w / 2, -d / 2], [0, -1]), E('inner', [-w / 2 + fw, d / 2], [-w / 2 + fw, -d / 2 + ld], [1, 0]), E('inner', [w / 2 - fw, d / 2], [w / 2 - fw, -d / 2 + ld], [-1, 0])]; }
    if (kind === 'Lw' || kind === 'Uw') { const W0 = winderShape(kind, w, d), o = W0.outer, q = W0.inner, out = []; for (let i = 0; i + 1 < o.length; i++) { const A = o[i], B = o[i + 1], L = G.dist(A, B) || 1, nn = [(B[1] - A[1]) / L, -(B[0] - A[0]) / L]; out.push(E(i === 0 ? 'left' : i === o.length - 2 && kind === 'Uw' ? 'right' : 'back', A, B, nn)); } for (let i = 0; i + 1 < q.length; i++) { const A = q[i], B = q[i + 1], L = G.dist(A, B) || 1, nn = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L]; if (L > 1) out.push(E('inner', A, B, nn)); } return out; }
    if (kind === 'spiral') { const R = Math.min(w, d) / 2, out = []; for (let i = 0; i < 12; i++) { const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2, am = (a0 + a1) / 2; out.push(E('outer', [Math.cos(a0) * R, Math.sin(a0) * R], [Math.cos(a1) * R, Math.sin(a1) * R], [Math.cos(am), Math.sin(am)])); } return out; }
    return [E('left', [-w / 2, d / 2], [-w / 2, -d / 2], [-1, 0]), E('right', [w / 2, d / 2], [w / 2, -d / 2], [1, 0])];
  }
  /** Kurie šonai atviri (ne prie sienos): taškai 6 cm už kraštinės, ≥ 60 % jų prie sienos – šonas prie sienos. */
  function railInfo(p, it, kind, dm, g) {
    const walls = N.levelGeom(p, it.level || 0).walls.filter((wl) => wl.kind !== 'fence');
    const a = ((it.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const W = (q) => [it.x + q[0] * ca - q[1] * sa, it.y + q[0] * sa + q[1] * ca];
    const acc = {};
    sideEdges(kind, dm.w, dm.d).forEach((e) => {
      const L = G.dist(e.a, e.b), k = Math.max(2, Math.ceil(L / 25));
      const s = acc[e.id] || (acc[e.id] = { tot: 0, wall: 0 });
      for (let i = 0; i <= k; i++) {
        const f = 0.1 + (0.8 * i) / k;
        const q = W([e.a[0] + (e.b[0] - e.a[0]) * f + e.n[0] * 6, e.a[1] + (e.b[1] - e.a[1]) * f + e.n[1] * 6]);
        s.tot++;
        if (walls.some((wl) => G.proj(wl.a, wl.b, q).d < (wl.t || 20) / 2 + 15)) s.wall++;
      }
    });
    const sides = Object.entries(acc).map(([id, s]) => ({ id, name: SIDE_NAME[id] || id, open: s.wall / s.tot < 0.6 }));
    const R = Object.assign({ sides: 'open' }, it.rail || {});
    const h = R.h != null ? +R.h : RAIL.hDef;
    const open = sides.filter((x) => x.open).map((x) => x.id);
    let rails = R.sides === 'none' ? [] : R.sides === 'both' ? sides.map((x) => x.id) : open.slice();
    if (R.sides === 'open' && !rails.length && sides.length) rails = [sides[0].id]; // visi šonai prie sienų – turėklas prie sienos
    const need = g.n >= RAIL.minSteps;
    const guardOk = open.every((x) => rails.includes(x));
    return { need, minSteps: RAIL.minSteps, h, hMin: RAIL.hMin, mode: R.sides, sides, open, rails, guardOk, ok: !need || (rails.length >= 1 && h >= RAIL.hMin - 0.5 && guardOk), len: Math.round((Math.hypot(g.L, g.H) / 100) * Math.max(1, rails.length) * 10) / 10 };
  }
  const r1 = (v) => Math.round(v * 10) / 10;

  /* ---------- Laiptai su pasukamomis pakopomis (Lw, Uw) ---------- */
  const WIND = { bInnerMin: 10, kMin: 1, kMax: 4 };
  N.STAIR_WINDER = WIND;
  N.isWinder = (kind) => kind === 'Lw' || kind === 'Uw';
  /** Forma (vietinės koord., cm; lipama −y kryptimi, kaip L / U): ėjimo linija, vidinis ir išorinis kraštai, posūkio zona ėjimo linijoje
      [įėjimas į kampą, išėjimas], du – kiek vidinis kraštas trumpesnis už ėjimo liniją po posūkio. */
  function winderShape(kind, w, d) {
    if (kind === 'Lw') {
      const fw = Math.min(110, w / 2), px = -w / 2 + fw, py = -d / 2 + fw;
      return { kind, fw, gap: 0, path: [[-w / 2 + fw / 2, d / 2], [-w / 2 + fw / 2, -d / 2 + fw / 2], [w / 2, -d / 2 + fw / 2]], inner: [[px, d / 2], [px, py], [w / 2, py]], outer: [[-w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2]], turn: [d - fw, d], du: fw };
    }
    const fw = (w - 10) / 2, gap = w - 2 * fw, py = -d / 2 + fw;
    return { kind, fw, gap, path: [[-w / 2 + fw / 2, d / 2], [-w / 2 + fw / 2, -d / 2 + fw / 2], [w / 2 - fw / 2, -d / 2 + fw / 2], [w / 2 - fw / 2, d / 2]], inner: [[-gap / 2, d / 2], [-gap / 2, py], [gap / 2, py], [gap / 2, d / 2]], outer: [[-w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2]], turn: [d - fw, d + fw + gap], du: 2 * fw };
  }
  const cumOf = (P) => { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + G.dist(P[i - 1], P[i])); return c; };
  const atLen = (P, c, s) => { for (let i = 1; i < P.length; i++) if (s <= c[i] + 1e-9 || i === P.length - 1) { const L = c[i] - c[i - 1] || 1, f = Math.max(0, Math.min(1, (s - c[i - 1]) / L)); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f]; } return P[P.length - 1].slice(); };
  /** Spindulio iš q kryptimi v sankirta su laužte P: {pt, s (ilgis laužte)} arčiausiai q. */
  function rayHit(q, v, P, c) {
    let best = null;
    for (let i = 1; i < P.length; i++) {
      const A = P[i - 1], B = P[i], ex = B[0] - A[0], ey = B[1] - A[1], den = v[0] * ey - v[1] * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((A[0] - q[0]) * ey - (A[1] - q[1]) * ex) / den, u = ((A[0] - q[0]) * v[1] - (A[1] - q[1]) * v[0]) / den;
      if (t < -1e-6 || u < -1e-6 || u > 1 + 1e-6) continue;
      if (!best || t < best.t) best = { t, pt: [q[0] + v[0] * t, q[1] + v[1] * t], s: c[i - 1] + Math.max(0, Math.min(1, u)) * (c[i] - c[i - 1]) };
    }
    return best;
  }
  const WCACHE = new Map();
  /** Pakopų išdėstymas: n pakopų ėjimo linijoje po go = tot / n (kaip 3D: pakopa i – atkarpoje [i/n, (i+1)/n], aukštyje (i+1)·h).
      Grąžina {kind, fw, path, inner, outer, tot, go, bnd: [{s, I, O, u, o}], treads: [daugiakampis], narrow, wide, winders, k, ok}. */
  N.stairWinder = (kind, w, d, n) => {
    n = Math.max(3, Math.round(n || 16));
    const key = kind + '|' + r1(w) + '|' + r1(d) + '|' + n;
    if (WCACHE.has(key)) return WCACHE.get(key);
    const S = winderShape(kind, w, d), pc = cumOf(S.path), ic = cumOf(S.inner), oc = cumOf(S.outer);
    const tot = pc[pc.length - 1], go = tot / n, [sE, sX] = S.turn, iL = ic[ic.length - 1];
    const lay = (k) => {
      // vidinio galo padėtis u(s): tiesiose dalyse – statmenai ėjimo linijai; posūkio zonoje [sa, sb] – tolygiai (išlygintos pakopos)
      const sa = Math.max(0, sE - k * go), sb = Math.min(tot, sX + k * go), ua = sa, ub = Math.min(iL, sb - S.du);
      const um = (s) => (s <= sa ? s : s >= sb ? Math.min(iL, s - S.du) : ua + ((s - sa) / (sb - sa || 1)) * (ub - ua));
      const bnd = [];
      let ok = true;
      for (let j = 0; j <= n; j++) {
        const s = j * go, P = atLen(S.path, pc, s), u = um(s), I = atLen(S.inner, ic, u);
        let v = [P[0] - I[0], P[1] - I[1]];
        const L = Math.hypot(v[0], v[1]);
        if (L < 1e-6) { ok = false; v = [-1, 0]; } else v = [v[0] / L, v[1] / L];
        const h = rayHit(P, v, S.outer, oc);
        if (!h) { ok = false; bnd.push({ s, I, O: P, u, o: j ? bnd[j - 1].o : 0 }); continue; }
        bnd.push({ s, I, O: h.pt, u, o: h.s });
      }
      let narrow = Infinity, wide = 0, winders = 0;
      for (let j = 0; j < n; j++) {
        const a = bnd[j], b = bnd[j + 1], di = b.u - a.u, dO = b.o - a.o;
        if (dO <= 0.5 || di <= 0) ok = false;
        narrow = Math.min(narrow, di); wide = Math.max(wide, dO);
        if (Math.abs(di - go) > 1 || Math.abs(dO - go) > 1) winders++;
      }
      return { bnd, narrow, wide, winders, ok, k, sa, sb };
    };
    let best = null;
    for (let k = WIND.kMin; k <= WIND.kMax + 1e-9; k += 0.5) {
      const r = lay(k);
      if (!best || (r.ok && !best.ok) || (r.ok === best.ok && best.narrow < WIND.bInnerMin + 2 && r.narrow > best.narrow)) best = r;
      if (best.ok && best.narrow >= WIND.bInnerMin + 2) break;
    }
    const treads = [];
    for (let j = 0; j < n; j++) {
      const a = best.bnd[j], b = best.bnd[j + 1], poly = [a.I];
      for (let i = 1; i < S.inner.length - 1; i++) if (ic[i] > a.u + 0.01 && ic[i] < b.u - 0.01) poly.push(S.inner[i]);
      poly.push(b.I, b.O);
      for (let i = S.outer.length - 2; i >= 1; i--) if (oc[i] > a.o + 0.01 && oc[i] < b.o - 0.01) poly.push(S.outer[i]);
      poly.push(a.O);
      treads.push(poly);
    }
    const out = { kind, fw: S.fw, gap: S.gap, path: S.path, inner: S.inner, outer: S.outer, outline: S.outer.concat(S.inner.slice().reverse()), tot, go, n, bnd: best.bnd, treads,
      narrow: best.narrow, wide: best.wide, winders: best.winders, k: best.k, ok: best.ok };
    if (WCACHE.size > 200) WCACHE.clear();
    WCACHE.set(key, out);
    return out;
  };
  /** Pakopų skaičius laiptams (pigiai, be turėklų ir sienų – kaip N.stairGeom(...).n). */
  N.stairN = (it, p) => {
    p = p || (N.App && N.App.p);
    const def = N.ITEMS[it.cat] || {}, dm = N.itemDims(it);
    const H = p ? riseIt(p, it) : 310, ru = runOf(def.stairs, dm.w, dm.d);
    return (bestN(H, ru.run, ru.land) || { n: Math.max(3, Math.round(H / 17.5)) }).n;
  };
  /** Pasukamų laiptų išdėstymas daiktui (vietinės koord., cm) arba null. */
  N.stairWinderOf = (it, p) => {
    const def = N.ITEMS[it.cat] || {};
    if (!N.isWinder(def.stairs)) return null;
    const dm = N.itemDims(it);
    return N.stairWinder(def.stairs, dm.w, dm.d, N.stairN(it, p));
  };
  /** Pažanga 0..1 pasukamais laiptais (pakopa, kurioje taškas: t ∈ (j/n, (j+1)/n)) arba null – ne laiptuose (pvz. tuščias L kampas). pt – pasaulio cm. */
  N.stairWinderT = (it, pt, p) => {
    const Wl = N.stairWinderOf(it, p);
    if (!Wl) return null;
    const a = ((it.rot || 0) * Math.PI) / 180, l = G.rot([pt[0] - it.x, pt[1] - it.y], -a), dm = N.itemDims(it);
    if (Math.abs(l[0]) > dm.w / 2 + 5 || Math.abs(l[1]) > dm.d / 2 + 5) return null;
    let j = Wl.treads.findIndex((P) => G.inPoly(l, P));
    if (j < 0) {
      // ≤ 5 cm už kontūro – artimiausia pakopa (įlipimas / išlipimas), kitaip – ne laiptai
      const O = Wl.outline;
      let dmin = Infinity;
      for (let i = 0; i < O.length; i++) dmin = Math.min(dmin, G.proj(O[i], O[(i + 1) % O.length], l).d);
      if (dmin > 5) return null;
      let bd = Infinity;
      Wl.treads.forEach((P, k) => { for (let i = 0; i < P.length; i++) { const dd = G.proj(P[i], P[(i + 1) % P.length], l).d; if (dd < bd) { bd = dd; j = k; } } });
      if (j < 0) return null;
    }
    // padėtis pakopoje – pagal projekciją į ėjimo liniją (ribojama pakopos ribomis)
    const pc = cumOf(Wl.path);
    let bs = 0, bdd = Infinity;
    for (let i = 1; i < Wl.path.length; i++) { const pr = G.proj(Wl.path[i - 1], Wl.path[i], l); if (pr.d < bdd) { bdd = pr.d; bs = pc[i - 1] + pr.tc * (pc[i] - pc[i - 1]); } }
    const n = Wl.n;
    return Math.max((j + 0.02) / n, Math.min((j + 0.98) / n, bs / Wl.tot));
  };

  /** Aukštis, kurį laiptai įveikia: nuo šio aukšto grindų iki aukšto virš jo grindų. */
  /** Laiptų aukštis: pusaukščio – it.rise, kitaip – iki kito aukšto. */
  const riseIt = (p, it) => Math.max(20, +it.rise > 0 ? +it.rise : riseOf(p, it.level || 0)); // ≥ 20 cm (aukštų poslinkiai – levels[].dz)
  function riseOf(p, li) {
    const L = N.getLevel(p, li) || { height: 280, slab: 30 };
    const up = N.getLevel(p, li + 1);
    return up ? N.levelZ(p, li + 1) - N.levelZ(p, li) : L.height + (L.slab || 30);
  }
  /** Laiptų eiga (cm) kelio linija be aikštelių ir aikštelių skaičius pagal formą. */
  function runOf(kind, w, d) {
    if (kind === 'L') { const fw = Math.min(110, w / 2); return { run: (d - fw) + (w - fw), land: 1, fw }; }
    if (kind === 'U') { const fw = (w - 10) / 2, ld = Math.min(100, d * 0.35); return { run: 2 * (d - ld), land: 1, fw }; }
    if (kind === 'spiral') { const R = Math.min(w, d) / 2; return { run: Math.PI * 2 * 0.85 * R * 0.6, land: 0, fw: R }; }
    if (kind === 'Lw' || kind === 'Uw') { const S = winderShape(kind, w, d), c = cumOf(S.path); return { run: c[c.length - 1], land: 0, fw: S.fw }; }
    return { run: d, land: 0, fw: w };
  }
  /** Pakopų skaičius: tas, kuriam 2h + b arčiausiai 62 cm, o h – 15…18,5 cm. */
  function bestN(H, run, land) {
    let best = null;
    for (let n = Math.max(3, Math.ceil(H / 21)); n <= Math.ceil(H / 14); n++) {
      const h = H / n, treads = n - 1 - land;
      if (treads < 1) continue;
      const b = run / treads, rule = 2 * h + b;
      const pen = Math.abs(rule - RULE.target) + (h > RULE.hMax ? (h - RULE.hMax) * 6 : 0) + (h < RULE.hMin ? (RULE.hMin - h) * 6 : 0) + (b < RULE.bMin ? (RULE.bMin - b) * 6 : 0);
      if (!best || pen < best.pen) best = { n, h, b, rule, pen };
    }
    return best;
  }
  N.stairGeom = (it, p) => {
    p = p || (N.App && N.App.p);
    const def = N.ITEMS[it.cat] || {};
    if (!def.stairs || !p) return null;
    const dm = N.itemDims(it);
    const H = riseIt(p, it);
    const kind = def.stairs;
    const ru = runOf(kind, dm.w, dm.d);
    const bn = bestN(H, ru.run, ru.land) || (() => { const n = Math.max(1, Math.round(H / 17.5)), h = H / n, b = ru.run / Math.max(1, n - 1 + ru.land); return { n, h, b, rule: 2 * h + b }; })(); // trumpas aukštis ilgiems laiptams
    const fit = N.stairFit(it, p);
    const g = {
      kind, n: bn.n, h: r1(bn.h), b: r1(bn.b), rule: r1(bn.rule), L: Math.round(ru.run), H: Math.round(H), W: Math.round(kind === 'spiral' ? Math.min(dm.w, dm.d) / 2 : ru.fw),
      ok: bn.rule >= RULE.min - 0.05 && bn.rule <= RULE.max + 0.05 && bn.h <= RULE.hMax + 0.05 && bn.b >= RULE.bMin - 0.05,
      fitD: fit.d, upper: !!N.getLevel(p, (it.level || 0) + 1),
    };
    if (N.isWinder(kind)) {
      // pasukamos pakopos: gylis ėjimo linijoje (maršo viduryje) = tiesios pakopos gylis; siauriausias galas ≥ 10 cm
      const Wl = N.stairWinder(kind, dm.w, dm.d, bn.n);
      g.winder = { n: Wl.winders, narrow: r1(Wl.narrow), wide: r1(Wl.wide), walk: r1(bn.b), bMin: WIND.bInnerMin, ok: Wl.ok && Wl.narrow >= WIND.bInnerMin - 0.05 };
      g.ok = g.ok && g.winder.ok;
    }
    try { g.rail = railInfo(p, it, kind, dm, g); } catch (e) { g.rail = null; }
    return g;
  };
  /** Trumpiausi tieseji laiptai (cm), kuriems 2h + b = 60–65, h ≤ 18,5, b ≥ 25 (kai patogiems – N.stairFit – neužtenka vietos). */
  N.stairMinLen = (it, p) => {
    p = p || (N.App && N.App.p);
    const H = p ? riseIt(p, it) : 310;
    for (let n = Math.max(3, Math.ceil(H / RULE.hMax)); n < 40; n++) {
      const h = H / n, b = Math.max(RULE.bMin, RULE.min - 2 * h + 0.5);
      if (2 * h + b <= RULE.max) return Math.ceil(((n - 1) * b) / 5) * 5;
    }
    return N.stairFit(it, p).d;
  };
  N.stairFit = (it, p) => {
    p = p || (N.App && N.App.p);
    const def = N.ITEMS[it.cat] || {};
    const dm = N.itemDims(it);
    const H = p ? riseIt(p, it) : 310;
    const n = Math.max(3, Math.round(H / RULE.hTarget));
    const h = H / n;
    const b = Math.max(RULE.bMin, RULE.target - 2 * h);
    if (def.stairs === 'straight') return { d: Math.ceil(((n - 1) * b) / 5) * 5, w: dm.w, n, h: r1(h), b: r1(b) };
    if (def.stairs === 'L') { const fw = Math.min(110, dm.w / 2); const need = (n - 2) * b; return { d: Math.max(dm.d, Math.ceil((need - (dm.w - fw) + fw) / 5) * 5), w: dm.w, n, h: r1(h), b: r1(b) }; }
    if (def.stairs === 'U') { const need = (n - 2) * b; const d = Math.ceil((need / 2 / 0.65) / 5) * 5; return { d: Math.max(dm.d, d), w: dm.w, n, h: r1(h), b: r1(b) }; }
    // pasukamos pakopos: be aikštelės – visos n − 1 pakopos ėjimo linijoje (L: d + w − fw; U: 2d + tarpas); ilgis gali ir sumažėti (kompaktiški)
    if (def.stairs === 'Lw') { const fw = Math.min(110, dm.w / 2), need = (n - 1) * b; return { d: Math.max(fw + 60, Math.ceil((need - dm.w + fw) / 5) * 5), w: dm.w, n, h: r1(h), b: r1(b) }; }
    if (def.stairs === 'Uw') { const fw = (dm.w - 10) / 2, need = (n - 1) * b; return { d: Math.max(fw + 60, Math.ceil((need - dm.w + 2 * fw) / 2 / 5) * 5), w: dm.w, n, h: r1(h), b: r1(b) }; }
    return { d: dm.d, w: dm.w, n, h: r1(h), b: r1(b) };
  };

  /* ---------- Išdėstymas ---------- */
  /** Kiek blogų taškų (sienose, už patalpos, ant kitų baldų) laiptų pėdsake; taip pat atstumas iki sienos šonu.
      cap – daugiau blogų taškų nebeskaičiuojama (vieta vis tiek netinka): grąžinama bad = cap (e1228: „Kopijuoti kontūrą“ dėl to strigdavo ~15 s). */
  function footScore(p, li, room, others, x, y, rot, w, d, walls, cap = Infinity) {
    const a = (rot * Math.PI) / 180, ux = [Math.cos(a), Math.sin(a)], uy = [-Math.sin(a), Math.cos(a)];
    walls = walls || N.levelGeom(p, li).walls.filter((wl) => wl.kind !== 'fence');
    let bad = 0, tot = 0;
    const st = 20;
    const nx = Math.max(2, Math.ceil(w / st)), ny = Math.max(2, Math.ceil(d / st));
    const R = Math.hypot(w, d) / 2 + 40;
    const near = walls.filter((wl) => G.proj(wl.a, wl.b, [x, y]).d < R + wl.t);
    const nearO = others.filter((o) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const v of o) { if (v[0] < x0) x0 = v[0]; if (v[0] > x1) x1 = v[0]; if (v[1] < y0) y0 = v[1]; if (v[1] > y1) y1 = v[1]; } return x0 < x + R && x1 > x - R && y0 < y + R && y1 > y - R; });
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const lx = -w / 2 + (w * i) / nx, ly = -d / 2 + (d * j) / ny;
      const q = [x + ux[0] * lx + uy[0] * ly, y + ux[1] * lx + uy[1] * ly];
      if (bad >= cap) return { bad, tot: cap };
      tot++;
      if (!G.inPoly(q, room.pts)) { bad++; continue; }
      let inWall = false;
      for (const wl of near) if (G.proj(wl.a, wl.b, q).d < wl.t / 2 + 0.5) { inWall = true; break; }
      if (inWall) { bad++; continue; }
      for (const o of nearO) if (G.inPoly(q, o)) { bad++; break; }
    }
    return { bad, tot };
  }
  /** Trumpiausias ilgis (žingsnis 5 cm, ne daugiau d), kuriam laiptai dar tinkami (N.stairGeom(...).ok). */
  const MINLEN = new Map();
  function minOkLen(p, it, w, d) {
    const k = [it.cat, w, d, Math.round(riseIt(p, it))].join('|');
    if (MINLEN.has(k)) return MINLEN.get(k);
    let r = d;
    for (let L = d - 5; L >= 100; L -= 5) { const g = N.stairGeom(Object.assign({}, it, { w, d: L }), p); if (!g || !g.ok) break; r = L; }
    if (MINLEN.size > 200) MINLEN.clear();
    MINLEN.set(k, r); return r;
  }
  let MEMO = { k: null, v: null };
  N.stairPlace = (p, li, it, pt, rot0, cache) => { // cache (Map) – tik autoStair: tos pačios vietos paieška keturioms kryptims atliekama kartą
    const def = N.ITEMS[it.cat] || {};
    const room = p.rooms.find((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3 && G.inPoly(pt, r.pts));
    const dm = N.itemDims(it);
    const fit = N.stairFit(Object.assign({}, it, { level: li }), p);
    // naujiems laiptams ilgis – pagal aukštį (2h + b); jau esamų (tempiant) – nekeičiamas
    const w = dm.w;
    let d = it.id || def.stairs === 'spiral' ? dm.d : fit.d;
    const mk = [li, it.cat, it.id || '', Math.round(pt[0] / 10), Math.round(pt[1] / 10), rot0, w, d, p._rev, p.items.length].join('|');
    if (MEMO.k === mk && MEMO.p === p) return Object.assign({}, MEMO.v);
    if (!room) return { x: Math.round(pt[0]), y: Math.round(pt[1]), rot: rot0 || 0, d, clash: true };
    const others = p.items.filter((o) => o !== it && o.id !== it.id && (o.level || 0) === li && N.ITEMS[o.cat] && !N.ITEMS[o.cat].ceiling && o.cat !== 'rug' && !N.ITEMS[o.cat].z)
      .map((o) => { const od = N.itemDims(o); return G.itemPts(o, od.w, od.d); });
    // Aruodas (37, 41: laiptų pataisa): jau padėti laiptai tempiami / stumiami rodyklėmis – lieka tiksliai ten, kur žmogus juos padėjo (kryptis – jo);
    // jei kerta sieną ar kitą daiktą – pažymima (clash), bet neperkeliama į „artimiausią laisvą vietą“ (anksčiau grąžindavo 20–30 cm atgal)
    if (it.id && rot0 != null && isFinite(+rot0) && isFinite(+it.x) && Math.hypot(pt[0] - it.x, pt[1] - it.y) > 1) { // tik tikrai patemptus (ne keičiant tipą vietoje)
      const wl = N.levelGeom(p, li).walls.filter((wl) => wl.kind !== 'fence'), sc = footScore(p, li, room, others, pt[0], pt[1], +rot0, w, d, wl);
      const r0 = { x: Math.round(pt[0]), y: Math.round(pt[1]), rot: Math.round(+rot0 * 100) / 100, d, clash: sc.bad > 0, room: room.id };
      MEMO = { k: mk, v: r0, p }; return Object.assign({}, r0);
    }
    // kryptys – pagal kambario kraštines (dažniausiai stačiakampis: 0°/90°/180°/270°)
    const angs = new Set();
    for (let k = 0; k < room.pts.length; k++) {
      const A = room.pts[k], B = room.pts[(k + 1) % room.pts.length];
      if (G.dist(A, B) < 40) continue;
      const base = (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI;
      for (let q = 0; q < 4; q++) angs.add(Math.round((((base + q * 90) % 360) + 360) % 360 * 100) / 100);
    }
    if (!angs.size) [0, 90, 180, 270].forEach((v) => angs.add(v));
    // Aruodas (10, 25): jau padėti laiptai tempiami – kryptis tokia, kokią nustatė žmogus (anksčiau tempiant galėdavo „atsisukti“ į 0°)
    if (it.id && rot0 != null && isFinite(+rot0)) { angs.clear(); angs.add(Math.round((((+rot0 % 360) + 360) % 360) * 100) / 100); }
    const b = G.bbox(room.pts);
    let walls = N.levelGeom(p, li).walls.filter((wl) => wl.kind !== 'fence');
    if (!cache && !it.id) walls = walls.map((wl) => Object.assign({}, wl, { t: Math.max(1, wl.t - 2) })); // žmogaus dedami – glaudžiai prie sienos (0,5 cm atsarga virto 1 cm per dideliu poslinkiu)
    const search = (d) => {
      let best = null;
      for (const rot of angs) {
        const a = (rot * Math.PI) / 180, ux = [Math.cos(a), Math.sin(a)], uy = [-Math.sin(a), Math.cos(a)];
        const ck = cache ? pt[0] + '|' + pt[1] + '|' + rot + '|' + d : '';
        let hit = cache && cache.get(ck);
        if (!hit) {
        // pradinė vieta: spustelėtas taškas; šonas prie artimiausios sienos, lygiagrečios ilgiui
        const tries = [];
        const span = Math.max(b.w, b.h);
        for (let sv = -span; sv <= span; sv += 20) for (let su = -w; su <= w; su += 20) tries.push([su, sv]);
        tries.sort((A, B) => Math.hypot(A[0], A[1] * 0.5) - Math.hypot(B[0], B[1] * 0.5));
        let found = null, cnt = 0;
        for (const [su, sv] of tries) {
          const x = pt[0] + ux[0] * su + uy[0] * sv, y = pt[1] + ux[1] * su + uy[1] * sv;
          if (++cnt > 400) break;
          const s = footScore(p, li, room, others, x, y, rot, w, d, walls, found ? found.bad : Infinity);
          if (s.bad === 0) { found = { x, y, sv, su }; break; }
          if (!found || s.bad < found.bad) found = { x, y, sv, su, bad: s.bad, tot: s.tot };
        }
        if (!found) { if (cache) cache.set(ck, { none: true }); continue; }
        // prispaudžiame šonu prie sienos (plotis – skersai), jei ji ≤ 30 cm
        if (!found.bad) { // paieškos žingsnis 20 cm – radus vietą, pristumiama atgal link paspausto taško po 1 cm (kitaip iki sienos lieka 15–20 cm tarpas)
          for (const [k, ax] of [['sv', uy], ['su', ux]]) for (let i = 0; i < 20 && Math.abs(found[k]) >= 1; i++) { const st = -Math.sign(found[k]), nx = found.x + ax[0] * st, ny = found.y + ax[1] * st; if (footScore(p, li, room, others, nx, ny, rot, w, d, walls, 1).bad) break; found.x = nx; found.y = ny; found[k] += st; }
        }
        let { x, y } = found;
        if (!found.bad) {
          for (const sg of [-1, 1]) {
            let lo = 0, hi = 0;
            for (let s = 5; s <= Math.max(b.w, b.h); s += 5) { if (footScore(p, li, room, others, x + ux[0] * sg * s, y + ux[1] * sg * s, rot, w, d, walls, 1).bad) break; hi = s; }
            found['g' + sg] = hi;
          }
          const sg = found['g-1'] <= found['g1'] ? -1 : 1;
          const g = found['g' + sg];
          if (g <= 10) { x += ux[0] * sg * g; y += ux[1] * sg * g; } // Aruodas (±10 cm): prie sienos prilimpa tik arti (≤ 10 cm), kitaip – ten, kur spustelėta
        }
        hit = { x, y, bad: found.bad || 0, su: found.su, sv: found.sv };
        if (cache) cache.set(ck, hit);
        }
        if (hit.none) continue;
        const { x, y, bad } = hit;
        // laisvumas išilgai: kiek dar galima pastumti ilgio kryptimi (ilgesnė laisva kryptis – geriau)
        const score = bad * 1000 + Math.hypot(hit.su, hit.sv) * 0.5 + (rot0 != null && Math.abs(((rot - rot0) % 360 + 360) % 360) < 1 ? -15 : 0);
        if (!best || score < best.score) best = { x, y, rot, score, bad };
      }
      return best;
    };
    // ilgis: patogus (h ≈ 17,5), jei netelpa – trumpesnis, bet dar tinkamas (h ≤ 18,5, b ≥ 25, 2h + b ≥ 60)
    const lens = [d]; let dLast = 0;
    if (!it.id && def.stairs === 'straight') {
      const H = riseIt(p, Object.assign({}, it, { level: li })), n = Math.ceil(H / RULE.hMax), h = H / n;
      const dMin = Math.ceil(((n - 1) * Math.max(RULE.bMin, RULE.min - 2 * h)) / 5) * 5;
      if (dMin < d) lens.push(Math.round((d + dMin) / 10) * 5, dMin);
      if (!cache) { const n20 = Math.ceil(H / 20), dNorm = Math.ceil(((n20 - 1) * RULE.bMin) / 5) * 5; if (2 * (H / n20) + RULE.bMin <= RULE.max && dNorm < Math.min(d, dMin)) dLast = dNorm; } // e1228: normų riba (h ≤ 20, b ≥ 25; norms.js) – tik jei patogesni netelpa ten, kur spustelėta
    }
    // L, U ir pasukami: taip pat trumpiausias dar tinkamas ilgis (e1228: L pasukami 310 cm aukštyje – 370 ir 300 cm; anksčiau bandyta tik 370, laiptai nustumiami iki 85 cm)
    if (!it.id && def.stairs !== 'straight' && def.stairs !== 'spiral') {
      const dMin = minOkLen(p, Object.assign({}, it, { level: li }), w, d);
      if (dMin < d) lens.push(Math.round((d + dMin) / 10) * 5, dMin);
    }
    let best = null, dUsed = d;
    // Aruodas (laiptai ±10 cm): pirmiausia – bet kuris leistinas ilgis (ilgiausias), kuriam laiptai telpa ten, kur spustelėta (≤ 10 cm);
    // tik jei nė vienas netelpa – kaip anksčiau (patogiausias ilgis, artimiausia laisva vieta)
    const res0 = lens.map((L) => ({ L, r: search(L) }));
    const isNear = (q) => q.r && !q.r.bad && Math.hypot(q.r.x - pt[0], q.r.y - pt[1]) <= 10;
    let near = res0.find(isNear);
    if (!near && dLast) { const q = { L: dLast, r: search(dLast) }; if (isNear(q)) near = q; }
    if (near) { best = near.r; dUsed = near.L; }
    else for (const q of res0) { const r = q.r; if (r && (!best || r.bad < best.bad)) { best = r; dUsed = q.L; } if (best && !best.bad) break; }
    if (!near && !cache && !it.id && best) { // e1228: žmogus spustelėjo – iš tinkamų ilgių imamas tas, kuriam laiptus reikia pastumti mažiausiai
      const off = (r) => Math.hypot(r.x - pt[0], r.y - pt[1]);
      for (const q of res0) if (q.r && !q.r.bad && off(q.r) <= 60 && (best.bad || off(q.r) < off(best) - 1)) { best = q.r; dUsed = q.L; }
      if (best.bad) best = { x: pt[0], y: pt[1], rot: rot0 != null ? rot0 : best.rot, bad: best.bad }; // laisvos vietos nėra visame kambaryje – lieka ten, kur spustelėta (su perspėjimu), ne kitoje netinkamoje vietoje
    }
    d = dUsed;
    // Aruodas (01 split-level: laiptai pro sienos angą tarp lygių): artimiausia laisva vieta toliau nei 1 m – laiptai paliekami ten, kur spustelėta
    // (su perspėjimu „kerta sieną“), o ne nunešami už kelių metrų
    if (best && Math.hypot(best.x - pt[0], best.y - pt[1]) > 100) best = { x: pt[0], y: pt[1], rot: rot0 != null ? rot0 : best.rot, bad: 1 };
    // sraigtiniai: naudotojo dedamų posūkis nekeičiamas (R suka po 90°; KOKYBĖ: Aruodo 22 / 28 / 35 krito), laisvą posūkį N.spiralRot parenka tik šablonui ir vedliui
    const res = best ? { x: Math.round(best.x), y: Math.round(best.y), rot: Math.round(best.rot * 100) / 100, d, clash: best.bad > 0, room: room.id }
      : { x: Math.round(pt[0]), y: Math.round(pt[1]), rot: rot0 || 0, d, clash: true };
    MEMO = { k: mk, p, v: res };
    return Object.assign({}, res);
  };
  /** Sraigtiniai laiptai (BAIGTA 9): apačia ir viršus – konkrečiose apskritimo vietose (pradžia ir pradžia + 306°), o ne visame krašte. Tikrinama, ar abi
      vietos laisvos (≥ 28 cm nuo sienų – ėjimo atstumas, ne balde) ir ar iš jų yra kur eiti (≥ 1 m² laisvų grindų, ne kišenė tarp laiptų ir sienos). */
  const SPIRAL_TURN = Math.PI * 2 * 0.85;
  function spiralEndFree(p, li, it, R, ang) {
    const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts && r.pts.length >= 3);
    if (!rooms.length) return true; // aukštas dar nenubraižytas
    const walls = N.levelGeom(p, li).walls.filter((w) => w.kind !== 'fence'), furn = p.items.filter((o) => o !== it && o.id !== it.id && (o.level || 0) === li && N.ITEMS[o.cat] && !N.ITEMS[o.cat].stairs && !N.ITEMS[o.cat].ceiling && o.cat !== 'rug' && !(N.ITEMS[o.cat].z >= 60)).map((o) => { const d = N.itemDims(o); return G.itemPts(o, d.w + 36, d.d + 36); });
    const ok = (x, y) => Math.hypot(x - it.x, y - it.y) > R + 5 && rooms.some((r) => G.inPoly([x, y], r.pts)) && !walls.some((w) => G.proj(w.a, w.b, [x, y]).d < (w.t || 12) / 2 + 28) && !furn.some((F) => G.inPoly([x, y], F));
    const e = [it.x + Math.cos(ang) * (R + 8), it.y + Math.sin(ang) * (R + 8)], st = 15, Q = [[0, 0]], S = new Set(['0,0']);
    if (!ok(e[0], e[1])) return false;
    for (let i = 0; i < Q.length; i++) {
      if ((i + 1) * st * st >= 1e4) return true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = Q[i][0] + dx, b = Q[i][1] + dy, k = a + ',' + b; if (S.has(k)) continue; S.add(k); if (ok(e[0] + a * st, e[1] + b * st)) Q.push([a, b]); }
    }
    return false;
  }
  /** Ar sraigtiniais galima užlipti ir nulipti su posūkiu rot (°). */
  N.spiralOk = (p, it, rot = it.rot || 0) => {
    const dm = N.itemDims(it), R = Math.min(dm.w, dm.d) / 2, a = Math.PI / 2 + (rot * Math.PI) / 180, li = it.level || 0;
    // pirmos dvi pakopos (≤ 25°) ir viršutinė aikštelė (paskutiniai 45°) – užtenka vienos laisvos vietos
    const any = (l, b, degs) => degs.some((q) => spiralEndFree(p, l, it, R, b + (q * Math.PI) / 180));
    return any(li, a, [0, 12, 25]) && (!N.getLevel(p, li + 1) || any(li + 1, a + SPIRAL_TURN, [0, -15, -30, -45]));
  };
  /** Posūkis, su kuriuo apačia ir viršus laisvi: esamas, jei tinka, kitaip artimiausias (kas 45°); netinka nė vienas – esamas. */
  N.spiralRot = (p, it) => {
    const r0 = it.rot || 0;
    for (const k of [0, 45, -45, 90, -90, 135, -135, 180]) { const r = (((r0 + k) % 360) + 360) % 360; if (N.spiralOk(p, it, r)) return r; }
    return r0;
  };
  /** Kritikas A6: tinkami laiptai iš aukšto li į li + 1 – patalpoje (holas, koridorius, svetainė…), be susikirtimų su sienomis ir baldais,
      po viršutinio aukšto patalpa (jei ji jau nubraižyta). Grąžina naują daiktą (dar neįdėtą) arba null. */
  // paieška brangi (iki 160 vietų kambariui) – skydelis klausia kiekvieno piešimo metu: rezultatas įsimenamas pagal projekto versiją
  const AUTO = new WeakMap();
  N.autoStair = (p, li) => {
    const k = li + '|' + (p._rev || 0) + '|' + p.rooms.length + '|' + (p.items || []).length;
    let m = AUTO.get(p); if (!m || m.k0 !== (p._rev || 0)) { m = new Map(); m.k0 = p._rev || 0; AUTO.set(p, m); }
    if (!m.has(k)) m.set(k, autoStair0(p, li));
    const r = m.get(k);
    return r ? Object.assign({}, r, { id: N.uid ? N.uid('i') : r.id }) : null;
  };
  const autoStair0 = (p, li) => {
    const PREF = ['hall', 'corridor', 'living', 'room', 'dining', 'storage', 'tech', 'office'];
    const rank = (r) => { const i = PREF.indexOf(r.type); return (i < 0 ? 50 : i) * 1e7 - G.absArea(r.pts); };
    const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts && r.pts.length >= 3 && !(N.ROOM_TYPES[r.type] || {}).space && G.absArea(r.pts) > 6e4).sort((a, b) => rank(a) - rank(b));
    const up = p.rooms.filter((r) => r.level === li + 1 && !N.isOutdoor(r) && r.pts && r.pts.length >= 3).map((r) => r.pts);
    const def = N.ITEMS['stairs-straight'];
    if (!def) return null;
    const near = (q, P) => P.some((A, k) => G.proj(A, P[(k + 1) % P.length], q).d < 3);
    // viršuje laiptai (ir anga) turi būti VIENAME kambaryje – ne per sieną (pirmiausia centras, tada tinklelis ~0,9 m ir kryptys 0/90/180/270; ≤ 48 bandymai kambariui)
    const upOk = (c) => !up.length || up.some((P) => G.itemPts(c, c.w, c.d).every((q) => G.inPoly(q, P) || near(q, P)));
    for (const r of rooms) {
      const it = { cat: 'stairs-straight', level: li, w: def.w, d: def.d }, b = G.bbox(r.pts), pts = [G.centroid(r.pts)];
      for (let y = b.y0 + 60; y < b.y1 - 30; y += 90) for (let x = b.x0 + 60; x < b.x1 - 30; x += 90) if (G.inPoly([x, y], r.pts)) pts.push([x, y]);
      let tries = 0;
      const cache = new Map();
      for (const pt of pts) for (const rot of [0, 90, 180, 270]) {
        if (++tries > 48) break;
        const pl = N.stairPlace(p, li, it, pt, rot, cache);
        if (!pl || pl.clash) continue;
        const cand = { id: N.uid ? N.uid('i') : 'st' + Date.now(), cat: 'stairs-straight', level: li, x: pl.x, y: pl.y, rot: pl.rot, w: def.w, d: pl.d };
        if (upOk(cand)) return cand;
      }
    }
    return null;
  };
  /** Ar laiptų pėdsakas kerta sienas / išeina iš patalpos (patikrai ir testams). */
  N.stairClash = (p, it) => {
    const li = it.level || 0, dm = N.itemDims(it);
    const room = p.rooms.find((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3 && G.inPoly([it.x, it.y], r.pts));
    if (!room) return { bad: 1, tot: 1, room: null };
    const others = p.items.filter((o) => o !== it && (o.level || 0) === li && N.ITEMS[o.cat] && !N.ITEMS[o.cat].ceiling && o.cat !== 'rug' && !N.ITEMS[o.cat].z)
      .map((o) => { const od = N.itemDims(o); return G.itemPts(o, od.w, od.d); });
    return Object.assign(footScore(p, li, room, others, it.x, it.y, it.rot || 0, dm.w, dm.d), { room: room.id });
  };

  /* ---------- Kaina ---------- */
  // eilutė pagal medžiagą: mediniai (LAI-01), gelžbetoniniai su apdaila (LAI-02), metaliniai su medinėmis pakopomis (LAI-03)
  const MAT_ROW = { '#c9a27a': 'LAI-01', '#f2f2ef': 'LAI-01', '#8f8c88': 'LAI-02', '#3b3f45': 'LAI-03' };
  // formos sudėtingumas: tiesūs < L (posūkio aikštelė) < U (du maršai + aikštelė); sraigtiniai – gamyklinis rinkinys
  N.STAIR_SHAPE_MULT = { straight: 1, L: 1.2, U: 1.35, spiral: 1, Lw: 1.3, Uw: 1.45 }; // pasukamos pakopos – kiekviena pakopa kitokios formos (brangesnė gamyba)
  N.stairPrice = (it) => {
    const c = N.ITEMS[it.cat] || {};
    const col = it.color || (c.colors && c.colors[0][0]);
    const id = MAT_ROW[col] || c.price || 'LAI-01';
    return { id, mult: N.STAIR_SHAPE_MULT[c.stairs] || 1 };
  };
  const fmt = (v) => String(v).replace('.', ',');
  const plural = (n, a, b, c) => { const t = n % 10, h = n % 100; return t === 1 && h !== 11 ? a : t >= 2 && t <= 9 && (h < 12 || h > 19) ? b : c; };
  /** Daikto skydelio blokas: pakopų skaičius, h, b, 2h + b ir ilgio pritaikymas. */
  N.stairBlock = (g) => {
    const okTxt = g.ok ? '<b style="color:var(--ok,#2b8a3e)">✓ patogu</b>' : '<b style="color:var(--bad,#c92a2a)">netinka</b>';
    let h = `<div><h2>Pakopos</h2><p class="mu" style="margin:0 0 4px"><b>${g.n} ${plural(g.n, 'pakopa', 'pakopos', 'pakopų')}</b> · aukštis h = ${fmt(g.h)} cm · gylis b = ${fmt(g.b)} cm</p>`;
    h += `<p class="mu" style="margin:0">2h + b = ${fmt(g.rule)} cm ${okTxt} (rekomenduojama 60–65 cm, h ≈ 17–18,5 cm, b ≥ 25 cm). Įveikiamas aukštis ${g.H} cm${g.upper ? ' – aukštas ir perdanga' : ' – virš šio aukšto aukšto dar nėra'}.</p>`;
    if (g.winder) h += `<p class="mu" style="margin:4px 0 0">Pasukamos pakopos: ${g.winder.n} · gylis ėjimo linijoje ${fmt(g.winder.walk)} cm · siauriausias galas ${fmt(g.winder.narrow)} cm ${g.winder.narrow >= g.winder.bMin - 0.05 ? '<b style="color:var(--ok,#2b8a3e)">✓</b>' : `<b style="color:var(--bad,#c92a2a)">< ${g.winder.bMin} cm</b>`}, plačiausias ${fmt(g.winder.wide)} cm.</p>`;
    if (g.kind !== 'spiral' && (!g.ok || Math.abs(g.fitD - (g.kind === 'straight' ? g.L : g.fitD)) > 10)) h += `<div class="row" style="margin-top:6px"><button class="btn sm" data-act="stairfit">Pritaikyti ilgį pagal aukštį (${g.fitD} cm)</button></div>`;
    h += '</div>';
    const R = g.rail;
    if (R) {
      const nm = (ids) => ids.map((id) => (R.sides.find((x) => x.id === id) || {}).name || id).join(', ');
      const wall = R.sides.filter((x) => !x.open).map((x) => x.id);
      h += `<div><h2>Turėklai</h2><p class="mu" style="margin:0 0 6px">${R.rails.length ? 'Turėklas ' + nm(R.rails) : 'Be turėklų'}${R.open.length ? ` · atvira ${nm(R.open)}` : ''}${wall.length ? ` · prie sienos ${nm(wall)}` : ''}. ${R.ok ? '<b style="color:var(--ok,#2b8a3e)">✓ atitinka</b>' : '<b style="color:var(--bad,#c92a2a)">neatitinka</b>'}</p>`;
      if (!R.ok) h += `<p class="mu" style="margin:0 0 6px">${R.need ? `Laiptams, turintiems daugiau kaip ${R.minSteps - 1} pakopas, reikia turėklų ne žemesnių kaip ${fmt(R.hMin / 100)} m, o atvirose pusėse – aptvaro.` : ''}${R.h < R.hMin ? ` Dabar turėklo aukštis ${R.h} cm.` : ''}${!R.guardOk ? ` Neaptverta: ${nm(R.open.filter((x) => !R.rails.includes(x)))}.` : ''}</p>`;
      h += `<div class="chips">${[['open', 'Atvirose pusėse'], ['both', 'Abiejose pusėse'], ['none', 'Be turėklų']].map(([k, t]) => `<button class="chip${R.mode === k ? ' on' : ''}" data-railsides="${k}">${t}</button>`).join('')}</div>`;
      h += `<label class="f" style="margin-top:6px">Turėklo aukštis, cm<input id="f-railh" type="number" min="70" max="120" step="5" value="${R.h}"></label></div>`;
    }
    return h;
  };
  /** Turėklų ilgis (m) pagal laiptų nuolydį. */
  N.stairRail = (it, p) => {
    const g = N.stairGeom(it, p);
    if (!g) return 4;
    if (g.rail) return g.rail.rails.length ? Math.max(1, g.rail.len) : 0; // kiekvienam šonui su turėklu
    const len = Math.hypot(g.L, g.H) / 100;
    return Math.max(1, Math.round(len * 10) / 10);
  };
  /** Aruodas 3–5: ar namas turi stogo terasą (plokščias stogas-terasa arba atviros žemesnių aukštų dalys – terasa). */
  N.hasRoofTerrace = (p) => { const R = (p && p.roof) || {}; return !!((N.ROOF_TYPES && N.ROOF_TYPES[R.type] || {}).terrace || R.exposed === 'terrace' || (Array.isArray(p.roofs) && p.roofs.some((q) => q && q.finish === 'terrace'))); };
  /** Aruodas 3–5: laiptų katalogo eilė – vidaus laiptai pirmi; lauko laiptai į stogo terasą (def.toRoof) – tik kai namas su stogo terasa
      ir visada gale. get – iš sąrašo elemento gauna N.ITEMS aprašą (numatytasis – pats elementas). Stabilu (kita eilė nekeičiama). */
  N.stairsOffer = (list, p, get) => {
    get = get || ((x) => x);
    const terr = N.hasRoofTerrace(p), rank = (x) => { const d = get(x) || {}; return d.toRoof || d.outdoor ? 1 : 0; };
    return list.filter((x) => terr || !(get(x) || {}).toRoof).map((x, i) => [x, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  };

  /* Aruodas (split-level): pusaukščio laiptai – laiptų skydelyje aukštis ir pradžia (it.rise, it.z0). Be angos perdangoje, aukštas nesikeičia. */
  (function () {
    const reg = () => {
      if (!N.ItemPanel || !N.ItemPanel.register || N.__pusaukstis) return !!N.__pusaukstis;
      N.__pusaukstis = true;
      const tt = (x, v) => (N.t ? N.t(x, v) : x);
      N.ItemPanel.register('p-pusaukstis', { kinds: ['item'], order: 22, title: tt('Pusaukščio laiptai'),
        render(sel, p) {
          const it = p.items.find((x) => x.id === sel.id), def = it && N.ITEMS[it.cat];
          if (!def || !def.stairs || def.stairs === 'spiral') return '';
          const r = +it.rise > 0 ? +it.rise : '', z = +it.z0 || 0;
          return `<div><h2>${tt('Pusaukščio laiptai (split-level)')}</h2><div class="g2"><label class="f">${tt('Aukštis, cm (tuščia – iki kito aukšto)')}<input type="number" min="0" max="400" step="5" data-pz="rise" value="${r}"></label>`
            + `<label class="f">${tt('Pradžia nuo aukšto grindų, cm')}<input type="number" min="-200" max="300" step="5" data-pz="z0" value="${z}"></label></div>`
            + `<p class="mu">${tt('Pvz. 140 ir −140 – laiptai žemyn į nuleistą pusaukštį; 140 ir 0 – aukštyn į pakeltą. Perdangoje angos nėra.')}</p></div>`;
        },
        onInput(e, sel, p) {
          const k = e.target && e.target.dataset && e.target.dataset.pz; if (!k) return false;
          const it = p.items.find((x) => x.id === sel.id); if (!it) return false;
          const v = parseFloat(String(e.target.value).replace(',', '.'));
          if (k === 'rise') { if (v > 0) it.rise = Math.round(Math.min(400, v)); else { delete it.rise; delete it.z0; } }
          if (k === 'z0') { if (isFinite(v) && v !== 0) it.z0 = Math.round(Math.max(-200, Math.min(300, v))); else delete it.z0; }
          N.App.commit(); return true;
        } });
      return true;
    };
    if (!reg()) { const iv = setInterval(() => { if (reg()) clearInterval(iv); }, 300); setTimeout(() => clearInterval(iv), 20000); }
  })();
})();
