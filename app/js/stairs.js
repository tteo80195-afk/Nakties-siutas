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
     atvirų nėra; 'both' – visose; 'none' – be turėklų); guardOk: visi atviri šonai aptverti; ok = !need || (rails ≥ 1 && h ≥ hMin && guardOk). */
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

  /** Aukštis, kurį laiptai įveikia: nuo šio aukšto grindų iki aukšto virš jo grindų. */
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
    const H = riseOf(p, it.level || 0);
    const kind = def.stairs;
    const ru = runOf(kind, dm.w, dm.d);
    const bn = bestN(H, ru.run, ru.land);
    const fit = N.stairFit(it, p);
    const g = {
      kind, n: bn.n, h: r1(bn.h), b: r1(bn.b), rule: r1(bn.rule), L: Math.round(ru.run), H: Math.round(H), W: Math.round(kind === 'spiral' ? Math.min(dm.w, dm.d) / 2 : ru.fw),
      ok: bn.rule >= RULE.min - 0.05 && bn.rule <= RULE.max + 0.05 && bn.h <= RULE.hMax + 0.05 && bn.b >= RULE.bMin - 0.05,
      fitD: fit.d, upper: !!N.getLevel(p, (it.level || 0) + 1),
    };
    try { g.rail = railInfo(p, it, kind, dm, g); } catch (e) { g.rail = null; }
    return g;
  };
  /** Trumpiausi tieseji laiptai (cm), kuriems 2h + b = 60–65, h ≤ 18,5, b ≥ 25 (kai patogiems – N.stairFit – neužtenka vietos). */
  N.stairMinLen = (it, p) => {
    p = p || (N.App && N.App.p);
    const H = p ? riseOf(p, it.level || 0) : 310;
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
    const H = p ? riseOf(p, it.level || 0) : 310;
    const n = Math.max(3, Math.round(H / RULE.hTarget));
    const h = H / n;
    const b = Math.max(RULE.bMin, RULE.target - 2 * h);
    if (def.stairs === 'straight') return { d: Math.ceil(((n - 1) * b) / 5) * 5, w: dm.w, n, h: r1(h), b: r1(b) };
    if (def.stairs === 'L') { const fw = Math.min(110, dm.w / 2); const need = (n - 2) * b; return { d: Math.max(dm.d, Math.ceil((need - (dm.w - fw) + fw) / 5) * 5), w: dm.w, n, h: r1(h), b: r1(b) }; }
    if (def.stairs === 'U') { const need = (n - 2) * b; const d = Math.ceil((need / 2 / 0.65) / 5) * 5; return { d: Math.max(dm.d, d), w: dm.w, n, h: r1(h), b: r1(b) }; }
    return { d: dm.d, w: dm.w, n, h: r1(h), b: r1(b) };
  };

  /* ---------- Išdėstymas ---------- */
  /** Kiek blogų taškų (sienose, už patalpos, ant kitų baldų) laiptų pėdsake; taip pat atstumas iki sienos šonu. */
  function footScore(p, li, room, others, x, y, rot, w, d, walls) {
    const a = (rot * Math.PI) / 180, ux = [Math.cos(a), Math.sin(a)], uy = [-Math.sin(a), Math.cos(a)];
    walls = walls || N.levelGeom(p, li).walls.filter((wl) => wl.kind !== 'fence');
    let bad = 0, tot = 0;
    const st = 20;
    const nx = Math.max(2, Math.ceil(w / st)), ny = Math.max(2, Math.ceil(d / st));
    const R = Math.hypot(w, d) / 2 + 40;
    const near = walls.filter((wl) => G.proj(wl.a, wl.b, [x, y]).d < R + wl.t);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const lx = -w / 2 + (w * i) / nx, ly = -d / 2 + (d * j) / ny;
      const q = [x + ux[0] * lx + uy[0] * ly, y + ux[1] * lx + uy[1] * ly];
      tot++;
      if (!G.inPoly(q, room.pts)) { bad++; continue; }
      let inWall = false;
      for (const wl of near) if (G.proj(wl.a, wl.b, q).d < wl.t / 2 + 0.5) { inWall = true; break; }
      if (inWall) { bad++; continue; }
      for (const o of others) if (G.inPoly(q, o)) { bad++; break; }
    }
    return { bad, tot };
  }
  let MEMO = { k: null, v: null };
  N.stairPlace = (p, li, it, pt, rot0) => {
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
    // kryptys – pagal kambario kraštines (dažniausiai stačiakampis: 0°/90°/180°/270°)
    const angs = new Set();
    for (let k = 0; k < room.pts.length; k++) {
      const A = room.pts[k], B = room.pts[(k + 1) % room.pts.length];
      if (G.dist(A, B) < 40) continue;
      const base = (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI;
      for (let q = 0; q < 4; q++) angs.add(Math.round((((base + q * 90) % 360) + 360) % 360 * 100) / 100);
    }
    if (!angs.size) [0, 90, 180, 270].forEach((v) => angs.add(v));
    const b = G.bbox(room.pts);
    const walls = N.levelGeom(p, li).walls.filter((wl) => wl.kind !== 'fence');
    const search = (d) => {
      let best = null;
      for (const rot of angs) {
        const a = (rot * Math.PI) / 180, ux = [Math.cos(a), Math.sin(a)], uy = [-Math.sin(a), Math.cos(a)];
        // pradinė vieta: spustelėtas taškas; šonas prie artimiausios sienos, lygiagrečios ilgiui
        const tries = [];
        const span = Math.max(b.w, b.h);
        for (let sv = -span; sv <= span; sv += 20) for (let su = -w; su <= w; su += 20) tries.push([su, sv]);
        tries.sort((A, B) => Math.hypot(A[0], A[1] * 0.5) - Math.hypot(B[0], B[1] * 0.5));
        let found = null, cnt = 0;
        for (const [su, sv] of tries) {
          const x = pt[0] + ux[0] * su + uy[0] * sv, y = pt[1] + ux[1] * su + uy[1] * sv;
          const s = footScore(p, li, room, others, x, y, rot, w, d, walls);
          if (++cnt > 400) break;
          if (s.bad === 0) { found = { x, y, sv, su }; break; }
          if (!found || s.bad < found.bad) found = { x, y, sv, su, bad: s.bad, tot: s.tot };
        }
        if (!found) continue;
        // prispaudžiame šonu prie sienos (plotis – skersai)
        let { x, y } = found;
        if (!found.bad) {
          for (const sg of [-1, 1]) {
            let lo = 0, hi = 0;
            for (let s = 5; s <= Math.max(b.w, b.h); s += 5) { if (footScore(p, li, room, others, x + ux[0] * sg * s, y + ux[1] * sg * s, rot, w, d, walls).bad) break; hi = s; }
            found['g' + sg] = hi;
          }
          const sg = found['g-1'] <= found['g1'] ? -1 : 1;
          const g = found['g' + sg];
          if (g < 200) { x += ux[0] * sg * g; y += ux[1] * sg * g; }
        }
        const bad = found.bad || 0;
        // laisvumas išilgai: kiek dar galima pastumti ilgio kryptimi (ilgesnė laisva kryptis – geriau)
        const score = bad * 1000 + Math.hypot(found.su, found.sv) * 0.5 + (rot0 != null && Math.abs(((rot - rot0) % 360 + 360) % 360) < 1 ? -15 : 0);
        if (!best || score < best.score) best = { x, y, rot, score, bad };
      }
      return best;
    };
    // ilgis: patogus (h ≈ 17,5), jei netelpa – trumpesnis, bet dar tinkamas (h ≤ 18,5, b ≥ 25, 2h + b ≥ 60)
    const lens = [d];
    if (!it.id && def.stairs === 'straight') {
      const H = riseOf(p, li), n = Math.ceil(H / RULE.hMax), h = H / n;
      const dMin = Math.ceil(((n - 1) * Math.max(RULE.bMin, RULE.min - 2 * h)) / 5) * 5;
      if (dMin < d) lens.push(Math.round((d + dMin) / 10) * 5, dMin);
    }
    let best = null, dUsed = d;
    for (const L of lens) { const r = search(L); if (r && (!best || r.bad < best.bad)) { best = r; dUsed = L; } if (best && !best.bad) break; }
    d = dUsed;
    const res = best ? { x: Math.round(best.x), y: Math.round(best.y), rot: Math.round(best.rot * 100) / 100, d, clash: best.bad > 0, room: room.id }
      : { x: Math.round(pt[0]), y: Math.round(pt[1]), rot: rot0 || 0, d, clash: true };
    MEMO = { k: mk, p, v: res };
    return Object.assign({}, res);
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
      for (const pt of pts) for (const rot of [0, 90, 180, 270]) {
        if (++tries > 48) break;
        const pl = N.stairPlace(p, li, it, pt, rot);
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
  N.STAIR_SHAPE_MULT = { straight: 1, L: 1.2, U: 1.35, spiral: 1 };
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
})();
