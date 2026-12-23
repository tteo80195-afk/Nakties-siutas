/* Namo konfigūratorius – VIENINTELIS plotų šaltinis (ARCHITEKTURA-v2, E2 „Vienas plotas“; T32).
   N.Core.areas(p) → { naud, bendr (= bend), build (= gross, statybinis), axis, levels[…], gyv, pag, neg, excluded, terrace, footprint, … }
   N.Core.areas.netPolygon(p, r) – patalpos grynasis kontūras: kraštinės pastumtos per pusę sienos storio (levelGeom: išorinė / vidinė);
   N.Core.areas.netArea(p, r)    – grynasis plotas tarp sienų paviršių (be laiptų angos), m²;
   N.Core.areas.roomArea(p, r)   – rodomas patalpos plotas (be dalies žemiau 1,6 m, STR 2.02.01:2004 4.24 p.);
   N.Core.areas.levelArea(p, li), .table(p) (STR plotų lentelė eilutėmis), .tableHTML(A, compact, p), .lowPart, .classOf, .levelGross.
   N.Norms.areas / netArea / roomArea / levelArea / areaTable, N.areaTable, N.roomNetArea – tik ploni apvalkalai į šį failą.
   Įkeliamas PRIEŠ model.js: N.G, N.levelGeom, N.Attic ir kt. naudojami tik kviečiant (ne įkeliant). */
(function () {
  const N = (window.N = window.N || {});
  const Core = (N.Core = N.Core || {});
  let G = N.G; // model.js sukuria N.G vėliau – priskiriama kiekvieno viešo kvietimo pradžioje (pub)
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f1 = (v) => N.fmtN(v, 1);
  const R = { get atticMinH() { return (N.NORM_RULES && N.NORM_RULES.atticMinH) || 160; } }; // riba – N.NORM_RULES (norms.js)
  const lvl = (p, i) => N.getLevel(p, i) || { height: 280, slab: 30 };
  const allLevels = (p) => p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length).sort((a, b) => a - b);
  const indoor = (p, li) => p.rooms.filter((r) => (li == null || r.level === li) && !N.isOutdoor(r) && r.pts.length >= 3);
  const roomName = (r) => r.name || (N.ROOM_TYPES[r.type] || {}).name || 'Patalpa';
  // E13b (p-erdves.js): tuštuma – ne plotas, neįrengta pastogė – atskira eilutė (ne naudingasis ir ne bendrasis); model.js N.isVoid / N.isAttic
  const isV = (r) => !!(N.isVoid && N.isVoid(r)), isA = (r) => !!(N.isAttic && N.isAttic(r));
  const isSp = (r) => isV(r) || isA(r);
  // atmintinė pagal projekto versiją (_rev), kaip N.Norms
  const memo = new WeakMap();
  function cached(p, key, fn) {
    let m = memo.get(p);
    if (!m || m.rev !== (p._rev || 0)) { m = { rev: p._rev || 0 }; memo.set(p, m); }
    if (!(key in m)) m[key] = fn();
    return m[key];
  }

  /* ---------- Patalpų klasifikacija (Nekilnojamojo turto kadastro ir STR sąvokos) ---------- */
  // gyvenamosios – gyventi skirti kambariai; pagalbinės – šildomos, bet ne gyvenamosios; negyvenamosios – nešildomos
  const ROOM_CLASS = {
    living: 'gyv', dining: 'gyv', bedroom: 'gyv', kids: 'gyv', office: 'gyv', cinema: 'gyv', gym: 'gyv',
    kitchen: 'pag', bath: 'pag', wc: 'pag', hall: 'pag', corridor: 'pag', wardrobe: 'pag', laundry: 'pag',
    tech: 'pag', storage: 'pag', sauna: 'pag', room: 'pag',
    garage: 'neg',
  };
  const classOf = (r) => ROOM_CLASS[r.type] || 'pag';

  /** TK-108: tikrasis sienos storis (cm) ties patalpos kraštine – levelGeom sienos t (wallProps sluoksniai, pvz. 25 cm laikanti),
      ne visada settings.intWall; išorinei – settings.extWall (kaip anksčiau). */
  function wallT(g, S, seg, mid, rid) {
    if (seg && seg.ext) return S.extWall;
    const w = g.walls.find((x) => x.derived && !x.ext && x.rooms.includes(rid) && G.proj(x.a, x.b, mid).d < 1);
    return w && w.t > 0 ? w.t : S.intWall;
  }
  /** T65: patalpos kraštinė i (A→B) dalijama į atkarpas pagal tikras sienas (levelGeom raw: kraštinė padalyta ties kitų patalpų
   *  viršūnėmis, at[rid] = [i, t0, t1]) – kiekvienai atkarpai savas sienos storis (anksčiau – vienas storis visai kraštinei pagal
   *  vidurio tašką). Gretimos to paties storio atkarpos sujungiamos. → [{ s0, s1 (cm nuo A), t (cm) }] */
  function edgeParts(g, S, r, i, A, B, len) {
    const at = (s) => s.at && s.at[r.id];
    const segs = g.raw.filter((s) => at(s) && at(s)[0] === i).sort((x, y) => at(x)[1] - at(y)[1]);
    const ux = (B[0] - A[0]) / len, uy = (B[1] - A[1]) / len;
    const pt = (s) => [A[0] + ux * s, A[1] + uy * s];
    if (!segs.length) {
      const mid = pt(len / 2);
      const seg = g.raw.find((s) => G.proj(s.a, s.b, mid).d < 1 && s.rooms.includes(r.id));
      return [{ s0: 0, s1: len, t: wallT(g, S, seg, mid, r.id) }];
    }
    const parts = [];
    segs.forEach((s) => {
      const s0 = at(s)[1] * len, s1 = at(s)[2] * len, t = wallT(g, S, s, pt((s0 + s1) / 2), r.id);
      const last = parts[parts.length - 1];
      if (last && Math.abs(last.t - t) < 0.01) last.s1 = s1; else parts.push({ s0, s1, t });
    });
    parts[0].s0 = 0; parts[parts.length - 1].s1 = len;
    for (let k = 1; k < parts.length; k++) parts[k].s0 = parts[k - 1].s1; // be tarpų (atkarpos < 0,5 cm levelGeom praleidžiamos)
    return parts;
  }
  /** T65: storesnės sienos paviršius ties atkarpų riba V tęsiasi į plonesnės pusę iki statmenos sienos paviršiaus –
   *  per pusę tos sienos (už kraštinės, ties V) storio; nerasta – per pusę storesnės sienos. */
  function stepHalf(g, V, ux, uy, tMax) {
    let t = 0;
    g.walls.forEach((w) => {
      if (!w.derived) return;
      const L = G.dist(w.a, w.b); if (L < 1) return;
      const cr = Math.abs(((w.b[0] - w.a[0]) * uy - (w.b[1] - w.a[1]) * ux) / L);
      if (cr > 0.7 && G.proj(w.a, w.b, V).d < 1) t = Math.max(t, w.t || 0);
    });
    return (t || tMax) / 2;
  }
  /** T65: laiptų angos (laiptai iš žemesnio aukšto) plotas, patenkantis į daugiakampį poly, cm² – pasukto laiptų stačiakampio ir
   *  patalpos kontūro sankirta (anga ant dviejų patalpų ribos atimama iš abiejų pagal persidengimą; anksčiau – visa iš tos,
   *  kurioje laiptų centras). Laiptų anga į patalpos plotą neįskaičiuojama (SCN-04). */
  function stairHole(p, r, poly) {
    let hole = 0;
    (p.items || []).forEach((it) => {
      if ((it.level || 0) !== r.level - 1 || !(N.ITEMS[it.cat] || {}).stairs || (N.stairPartial && N.stairPartial(it))) return;
      const dm = N.itemDims(it), c = clipPoly(poly, G.itemPts(it, dm.w, dm.d));
      if (c.length >= 3) hole += G.absArea(c);
    });
    // vidinės nuovažos (nuovaza.js, inside) anga perdangoje – kaip laiptų anga
    if (N.Nuovaza && N.Nuovaza.holes) N.Nuovaza.holes(p, r.level - 1).forEach((h) => { const c = clipPoly(poly, h); if (c.length >= 3) hole += G.absArea(c); });
    // P: lifto šachta iš žemesnio aukšto (N.Lift, p-architektura-formos.js) – anga perdangoje, ne grindų plotas
    if (N.Lift && N.Lift.holes) N.Lift.holes(p, r.level).forEach((h) => { const c = clipPoly(poly, h); if (c.length >= 3) hole += G.absArea(c); });
    return hole;
  }
  /** Kritikas A1: persidengimas su ankstesnėmis (mažesnio indekso) to paties aukšto patalpomis, cm² – kol „Pataisyti“ neperstūmė
      naujesnio kambario, persidengianti dalis į plotą ir kiekius neįskaičiuojama. Tik > 1 m² (kaip N.Apsaugos overlap), iškilios senosios. */
  function overCut(p, r, poly) {
    if (isSp(r) || !poly || poly.length < 3) return 0;
    const i0 = p.rooms.indexOf(r), bb = G.bbox(poly);
    let s = 0;
    for (let i = 0; i < i0; i++) {
      const q = p.rooms[i];
      if (!q || q.level !== r.level || N.isOutdoor(q) || isSp(q) || !q.pts || q.pts.length < 3) continue;
      const qb = G.bbox(q.pts);
      if (qb.x0 >= bb.x1 || qb.x1 <= bb.x0 || qb.y0 >= bb.y1 || qb.y1 <= bb.y0 || !isConvex(q.pts)) continue;
      const c = clipPoly(poly, q.pts);
      if (c.length >= 3) s += G.absArea(c);
    }
    return s > 1e4 ? s : 0;
  }
  /** Kambario plotas grynasis (atėmus pusę sienų storio), m² – senas apytikslis būdas (kampai atimami du kartus); tik atsarginis kelias netArea viduje (išsigimęs kontūras). */
  function roomNetAreaRaw(p, r) {
    const g = N.levelGeom(p, r.level);
    const S = p.settings;
    let a = G.absArea(r.pts);
    if (N.isOutdoor(r)) return a / 1e4;
    const n = r.pts.length;
    for (let i = 0; i < n; i++) {
      const A = r.pts[i], B = r.pts[(i + 1) % n], len = G.dist(A, B);
      if (len < 0.5) continue;
      edgeParts(g, S, r, i, A, B, len).forEach((q) => { a -= ((q.s1 - q.s0) * q.t) / 2; });
    }
    a -= stairHole(p, r, r.pts) + overCut(p, r, r.pts);
    return Math.max(0, a) / 1e4;
  }

  /** T32: STATYBINIS PLOTAS – vienintelis „ploto su sienomis“ dydis programoje (planas, sąmata, PDF, XLSX, CSV, PP).
   *  Aukšto plotas pagal išorinį sienų kontūrą: patalpų daugiakampiai (iki sienų ašių) + pusė išorinės sienos storio aplink
   *  kontūrą (+ kampai); namui – visų aukštų (ir rūsio) suma. Į jį įeina sienos, garažas ir neaukštos mansardos dalys; terasos – ne.
   *  Tai ne kadastro „bendrasis plotas“ (tas – tarp vidinių sienų paviršių, A.bend). Naudojamas kainai už m² palyginti ir tūriui.
   *  TODO-patikrinti: sąvokos „statybinis plotas“ apibrėžimo STR (STR 1.14.01:1999 „Pastatų plotų ir tūrių skaičiavimo tvarka“?)
   *  e-seime nepavyko rasti 2026-12-14 – laikoma pagal išorinį sienų kontūrą (kaip LST ISO 9836 „bendrasis grindų plotas“). */
  function levelGross(p, li) {
    const g = N.levelGeom(p, li);
    const d = (p.settings.extWall || 40) / 2;
    const all = indoor(p, li).reduce((s, r) => s + G.absArea(r.pts) - overCut(p, r, r.pts), 0); // A1: persidengimas – vieną kartą
    let a = all;
    g.loops.forEach((L, k) => {
      const hole = g.loops.some((M, j) => j !== k && G.absArea(M) > G.absArea(L) && G.inPoly(G.centroid(L), M));
      a += G.perimeter(L) * d + (hole ? -4 : 4) * d * d;
    });
    // E13b: tuštuma ir neįrengta pastogė – ne aukšto plotas; kontūro priedas mažinamas proporcingai (be erdvių – nepakinta)
    const sp = isSp ? indoor(p, li).filter(isSp).reduce((s, r) => s + G.absArea(r.pts), 0) : 0;
    if (sp > 0) a = all > sp ? a * (all - sp) / all : 0;
    return a / 1e4;
  }

  /* ---------- Tikslūs plotai: grynasis kontūras ir dalis žemiau 1,6 m ---------- */
  /** netPolygon: patalpos grynasis kontūras (vidiniai sienų paviršiai) – kiekviena kraštinė pastumta į vidų per pusę sienos storio
   *  (išorinės ar vidinės – pagal N.levelGeom). null – išsigimęs kontūras (tada netArea – senasis apytikslis būdas). */
  function netPolygon(p, r) {
    return cached(p, 'np' + r.id, () => {
      const g = N.levelGeom(p, r.level), S = p.settings;
      const pts = r.pts, n = pts.length, lines = [];
      for (let i = 0; i < n; i++) {
        const A = pts[i], B = pts[(i + 1) % n], len = G.dist(A, B);
        if (len < 0.5) continue;
        const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
        const ux = (B[0] - A[0]) / len, uy = (B[1] - A[1]) / len;
        let nx = -uy, ny = ux;
        if (!G.inPoly([mid[0] + nx, mid[1] + ny], pts)) { nx = -nx; ny = -ny; }
        // T65: kiekviena kraštinės atkarpa pastumiama per pusę SAVO sienos storio
        edgeParts(g, S, r, i, A, B, len).forEach((q) => {
          const h = q.t / 2;
          lines.push({ p: [A[0] + ux * q.s0 + nx * h, A[1] + uy * q.s0 + ny * h], u: [ux, uy], len: q.s1 - q.s0, t: q.t, V: [A[0] + ux * q.s0, A[1] + uy * q.s0] });
        });
      }
      const out = [];
      lines.forEach((b, i) => {
        const a = lines[(i + lines.length - 1) % lines.length];
        const den = a.u[0] * b.u[1] - a.u[1] * b.u[0];
        if (Math.abs(den) < 1e-6) {
          if (Math.abs(a.t - b.t) < 0.01 || a.u[0] * b.u[0] + a.u[1] * b.u[1] < 0) { out.push(b.p.slice()); return; }
          // T65: laiptelis tarp skirtingo storio atkarpų – storesnės sienos paviršius tęsiasi iki statmenos sienos paviršiaus
          const thickA = a.t > b.t, e0 = stepHalf(g, b.V, b.u[0], b.u[1], Math.max(a.t, b.t));
          const e = (thickA ? 1 : -1) * Math.min(e0, Math.max(0, (thickA ? b.len : a.len) - 1));
          const aEnd = [a.p[0] + a.u[0] * a.len, a.p[1] + a.u[1] * a.len];
          out.push([aEnd[0] + b.u[0] * e, aEnd[1] + b.u[1] * e], [b.p[0] + b.u[0] * e, b.p[1] + b.u[1] * e]);
          return;
        }
        const s = ((b.p[0] - a.p[0]) * b.u[1] - (b.p[1] - a.p[1]) * b.u[0]) / den;
        out.push([a.p[0] + a.u[0] * s, a.p[1] + a.u[1] * s]);
      });
      // apsauga nuo išsigimusių kontūrų (labai siauros ar keistos formos patalpos)
      const ar = out.length >= 3 ? G.absArea(out) : 0, ap = roomNetAreaRaw(p, r) * 1e4;
      return ar > 0 && ar <= G.absArea(pts) && ar >= ap * 0.8 ? out : null;
    });
  }
  /** Grynasis patalpos plotas pagal vidinius sienų paviršius, m². */
  function netArea(p, r) {
    const q = netPolygon(p, r);
    if (!q) return roomNetAreaRaw(p, r); // ten laiptų anga jau atimta
    // laiptų anga perdangoje (laiptai iš žemesnio aukšto) į patalpos plotą neįskaičiuojama (SCN-04); T65 – tik dalis grynajame kontūre
    return Math.max(0, G.absArea(q) - stairHole(p, r, q) - overCut(p, r, q)) / 1e4; // A1: persidengianti su senesniu dalis neįskaičiuojama
  }

  /* Lubų aukščio tinklelis mansardoje (kas 20 cm) ir „kvadratėlių“ (marching squares) metodas:
     aukštis tarp tinklelio mazgų – tiesinis (šlaitai plokšti), todėl riba h = 1,6 m randama tiksliai. */
  const CG = 20;
  function ceilGrid(p, li) {
    return cached(p, 'cg' + li, () => {
      const I = N.Attic && N.Attic.info(p);
      if (!I || I.li !== li) return null;
      const rs = indoor(p, li);
      if (!rs.length) return null;
      const b = G.bbox(rs.flatMap((r) => r.pts));
      const x0 = Math.floor(b.x0 / CG) * CG, y0 = Math.floor(b.y0 / CG) * CG;
      const nx = Math.ceil((b.x1 - x0) / CG) + 2, ny = Math.ceil((b.y1 - y0) / CG) + 2;
      const f = new Float32Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[j * nx + i] = N.Attic.ceilAt(p, x0 + i * CG, y0 + j * CG) - R.atticMinH;
      return { x0, y0, nx, ny, f };
    });
  }
  /** Sutherland–Hodgman: daugiakampis subj apkarpomas iškiliu daugiakampiu clip. */
  function clipPoly(subj, clip) {
    const s0 = G.area(clip) > 0 ? 1 : -1;
    let out = subj;
    for (let i = 0; i < clip.length && out.length; i++) {
      const A = clip[i], B = clip[(i + 1) % clip.length];
      const side = (q) => s0 * ((B[0] - A[0]) * (q[1] - A[1]) - (B[1] - A[1]) * (q[0] - A[0]));
      const inp = out; out = [];
      for (let k = 0; k < inp.length; k++) {
        const P = inp[k], Q = inp[(k + 1) % inp.length], sp = side(P), sq = side(Q);
        if (sp >= 0) out.push(P);
        if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
      }
    }
    return out;
  }
  /** Kvadratėlio žemoji dalis (h < 1,6 m) ir 1,6 m linijos atkarpos. v – aukščiai (−1,6 m) kampuose c0..c3. */
  function cellLow(c, v) {
    const poly = [], cut = [];
    for (let k = 0; k < 4; k++) {
      const a = c[k], b = c[(k + 1) % 4], va = v[k], vb = v[(k + 1) % 4];
      if (va < 0) poly.push(a);
      if ((va < 0) !== (vb < 0)) { const t = va / (va - vb); const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; poly.push(q); cut.push(q); }
    }
    const segs = [];
    for (let k = 0; k + 1 < cut.length; k += 2) segs.push([cut[k], cut[k + 1]]);
    return { poly, segs };
  }
  /** Patalpos dalis žemiau 1,6 m: {area m², polys (planui), segs (1,6 m linija)}. Be šlaitinių lubų – tuščia.
      Tinklelis kas 20 cm; kvadratėliai, kuriuos kerta 1,6 m riba, smulkinami iki 5 cm (aukštis tiesiogiai iš stogo geometrijos). */
  function lowPart(p, r) {
    return cached(p, 'lw' + r.id, () => {
      const L = lvl(p, r.level);
      const np = netPolygon(p, r) || r.pts;
      if (L.height < R.atticMinH) return { area: G.absArea(np) / 1e4, polys: [np], segs: [] };
      const cg = ceilGrid(p, r.level);
      if (!cg) return { area: 0, polys: [], segs: [] };
      const b = G.bbox(np), { x0, y0, nx, f } = cg;
      const i0 = Math.max(0, Math.floor((b.x0 - x0) / CG)), i1 = Math.min(nx - 2, Math.floor((b.x1 - x0) / CG));
      const j0 = Math.max(0, Math.floor((b.y0 - y0) / CG)), j1 = Math.min(cg.ny - 2, Math.floor((b.y1 - y0) / CG));
      const conv = isConvex(np);
      const inCell = (X, Y, w) => np.some((q) => q[0] > X && q[0] < X + w && q[1] > Y && q[1] < Y + w);
      let area = 0;
      const polys = [], segs = [];
      // vienas (pa)kvadratėlis: žemosios dalies plotas, apkarpytas patalpos kontūru
      const cell = (X, Y, w, v, inside, draw) => {
        const c = [[X, Y], [X + w, Y], [X + w, Y + w], [X, Y + w]];
        const cl = cellLow(c, v);
        if (cl.poly.length >= 3) {
          let part = null;
          if (inside) part = cl.poly;
          else if (isConvex(cl.poly)) part = clipPoly(np, cl.poly);
          else if (conv) part = clipPoly(cl.poly, np);
          else { const q = clipPoly(np, c); if (q.length >= 3) area += (G.absArea(q) * G.absArea(cl.poly)) / (w * w); } // retas balno atvejis
          if (part && part.length >= 3) { area += G.absArea(part); if (draw) polys.push(part); }
        }
        cl.segs.forEach((sg) => { const m = [(sg[0][0] + sg[1][0]) / 2, (sg[0][1] + sg[1][1]) / 2]; if (G.inPoly(m, np)) segs.push(sg); });
      };
      const SUB = 4, sw = CG / SUB;
      for (let j = j0; j <= j1; j++) {
        let run = null; // ištisai žemų vidinių kvadratėlių eilė – vienas stačiakampis planui
        const flush = () => { if (run) { polys.push([[run[0], run[2]], [run[1], run[2]], [run[1], run[2] + CG], [run[0], run[2] + CG]]); run = null; } };
        for (let i = i0; i <= i1; i++) {
          const v = [f[j * nx + i], f[j * nx + i + 1], f[(j + 1) * nx + i + 1], f[(j + 1) * nx + i]];
          const X = x0 + i * CG, Y = y0 + j * CG;
          const nLow = v.filter((q) => q < 0).length;
          if (!nLow) { flush(); continue; }
          const c = [[X, Y], [X + CG, Y], [X + CG, Y + CG], [X, Y + CG]];
          const inside = c.every((q) => G.inPoly(q, np)) && !inCell(X, Y, CG);
          if (nLow === 4) {
            if (inside) { area += CG * CG; if (run && run[1] === X) run[1] = X + CG; else { flush(); run = [X, X + CG, Y]; } continue; }
            flush(); cell(X, Y, CG, v, false, true); continue;
          }
          flush();
          // riba kerta kvadratėlį: plotui ir linijai – smulkus tinklelis, planui – stambus daugiakampis
          const cl = cellLow(c, v);
          if (cl.poly.length >= 3) { const part = inside ? cl.poly : isConvex(cl.poly) ? clipPoly(np, cl.poly) : null; if (part && part.length >= 3) polys.push(part); }
          const sv = [];
          for (let jj = 0; jj <= SUB; jj++) for (let ii = 0; ii <= SUB; ii++) {
            const k = (ii === 0 || ii === SUB) && (jj === 0 || jj === SUB) ? v[ii === 0 ? (jj === 0 ? 0 : 3) : (jj === 0 ? 1 : 2)] : null;
            sv.push(k != null ? k : N.Attic.ceilAt(p, X + ii * sw, Y + jj * sw) - R.atticMinH);
          }
          for (let jj = 0; jj < SUB; jj++) for (let ii = 0; ii < SUB; ii++) {
            const q = [sv[jj * (SUB + 1) + ii], sv[jj * (SUB + 1) + ii + 1], sv[(jj + 1) * (SUB + 1) + ii + 1], sv[(jj + 1) * (SUB + 1) + ii]];
            if (q.every((z) => z >= 0)) continue;
            const sX = X + ii * sw, sY = Y + jj * sw;
            const ins = inside || ([[sX, sY], [sX + sw, sY], [sX + sw, sY + sw], [sX, sY + sw]].every((z) => G.inPoly(z, np)) && !inCell(sX, sY, sw));
            cell(sX, sY, sw, q, ins, false);
          }
        }
        flush();
      }
      return { area: area / 1e4, polys, segs };
    });
  }
  function isConvex(q) {
    const s0 = G.area(q) > 0 ? 1 : -1;
    return q.every((v, i) => { const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length]; return ((v[0] - a[0]) * (c[1] - v[1]) - (v[1] - a[1]) * (c[0] - v[0])) * s0 >= -1e-6; });
  }
  const lowArea = (p, r) => lowPart(p, r).area;

  /* ---------- Plotai (STR) ---------- */
  function computeAreas(p) {
    const levels = allLevels(p).map((li) => {
      const L = lvl(p, li);
      const o = { li, name: N.levelName(li), gross: levelGross(p, li), axis: indoor(p, li).filter((r) => !isV(r)).reduce((s, r) => s + G.absArea(r.pts) - overCut(p, r, r.pts), 0) / 1e4, gyv: 0, pag: 0, neg: 0, excluded: 0, rooms: [] };
      indoor(p, li).forEach((r) => {
        if (isV(r)) return; // tuštuma: grindų nėra – ne plotas (axis irgi be jos – perdanga ten nestatoma)
        const a = netArea(p, r);
        if (isA(r)) { o.attic = (o.attic || 0) + a; o.rooms.push({ id: r.id, name: roomName(r), type: r.type, cls: 'pst', area: a, low: 0, net: a }); return; }
        const cls = classOf(r);
        // Patalpų dalys, žemesnės nei 1,6 m, į plotą neįskaičiuojamos (STR 2.02.01:2004 4.24 p.; mansardos pakraščiai)
        const low = Math.min(a, lowArea(p, r));
        const counted = a - low;
        o.excluded += low;
        o[cls] += counted;
        o.rooms.push({ id: r.id, name: roomName(r), type: r.type, cls, area: counted, low, net: a });
      });
      o.naud = o.gyv + o.pag;
      o.all = o.naud + o.neg;
      o.bend = o.all; // bendrasis plotas: naudingasis + negyvenamųjų patalpų (be terasų ir balkonų)
      o.terrace = p.rooms.filter((r) => r.type === 'terrace' && r.level === li).reduce((s, r) => s + G.absArea(r.pts) / 1e4, 0);
      return o;
    });
    const sum = (k) => levels.reduce((s, l) => s + l[k], 0);
    const g0 = levels.find((l) => l.li === 0);
    const terrace = p.rooms.filter((r) => r.type === 'terrace').reduce((s, r) => s + G.absArea(r.pts) / 1e4, 0);
    const terGround = p.rooms.filter((r) => r.type === 'terrace' && r.level <= 0).reduce((s, r) => s + G.absArea(r.pts) / 1e4, 0);
    let roofTer = 0;
    const rt = N.ROOF_TYPES[p.roof && p.roof.type] || {};
    const ground = N.groundLevels(p);
    if (ground.length) {
      const top = N.topLevel(p);
      if (rt.terrace) roofTer += N.levelPolys(p, top).reduce((s, q) => s + G.absArea(q), 0) / 1e4 * 0.85;
      if (p.roof.exposed === 'terrace') ground.forEach((i) => {
        if (i === top) return;
        // E3: atviros žemesnio aukšto dalies plotas – tas pats kaip 3D, takeoff STO-06 ir normų terasos patikroje (N.RoofGeo.exposed); be RoofGeo – senas kelias
        { const E = N.RoofGeo && N.RoofGeo.exposed ? N.RoofGeo.exposed(p, i)[0] : null; if (E) roofTer += E.area; else N.coverRects(N.levelPolys(p, i), N.levelPolys(p, i + 1)).forEach((q) => (roofTer += ((q[2] - q[0]) * (q[3] - q[1])) / 1e4)); }
      });
    }
    const site = p.site ? (N.siteArea ? N.siteArea(p) : (p.site.w * p.site.d) / 1e4) : 0;
    const foot = g0 ? g0.gross : 0;
    return {
      levels,
      gyv: sum('gyv'), pag: sum('pag'), naud: sum('naud'), neg: sum('neg'), all: sum('all'), bend: sum('all'), gross: sum('gross'), excluded: sum('excluded'), ...(levels.some((l) => l.attic) ? { attic: levels.reduce((s, l) => s + (l.attic || 0), 0) } : null),
      // V2-E2 vardai: bendr – bendrasis (STR), build – statybinis (išorinis kontūras), axis – patalpų poligonai iki sienų ašių (kiekiams)
      bendr: sum('all'), build: sum('gross'), axis: sum('axis'),
      terrace, terGround, balcony: terrace - terGround + roofTer, roofTerrace: roofTer, footprint: foot, site, cover: site ? foot / site : 0,
    };
  }

  /* ---------- Plotų lentelė pagal LT sąvokas (ekranui ir PDF) ---------- */
  const CLS_LT = { gyv: 'gyvenamoji', pag: 'pagalbinė', neg: 'negyvenamoji', pst: 'neįrengta pastogė' };
  const AREA_NOTES = [
    'Gyvenamasis plotas – gyvenamųjų kambarių (svetainės, valgomojo, miegamųjų, kabineto ir pan.) grindų plotų suma.',
    'Pagalbinis plotas – kitų šildomų patalpų (virtuvės, vonių, WC, koridorių, holų, sandėliukų, techninių) plotų suma.',
    'Naudingasis plotas = gyvenamasis + pagalbinis. Bendrasis plotas = naudingasis + negyvenamųjų patalpų (garažo) plotas; terasos ir balkonai į jį neįskaičiuojami – nurodomi atskirai.',
    'Patalpos plotas matuojamas tarp sienų (pertvarų) paviršių. Į patalpų plotą neįskaitomi pastogėse esančių patalpų plotai, kai aukštis nuo grindų iki lubų mažesnis kaip 1,6 m (STR 2.02.01:2004 4.24 p.; ta pati taisyklė – NT kadastrinių matavimų taisyklėse). Riba 1,6 m skaičiuojama pagal stogo geometriją kas 10 cm.',
    'Statybinis plotas – visų aukštų plotas pagal išorinį sienų kontūrą (su sienomis); naudojamas statybos kainai už m² palyginti, ne kadastrui (sąvokos šaltinis – prielaida – tikslinama).',
  ];
  /** Plotų lentelė eilutėmis: {cols, rows:[{kind:'level'|'room'|'sum'|'out'|'total', cells:[4 tekstai], ...skaičiai}], totals, notes}.
      Skirta PDF ir kitiems eksportams: cells jau suformatuoti, skaičiai – m², 2 skaitmenų tikslumu. */
  function areaRows(p) {
    const A = areasCached(p);
    const r2 = (v) => Math.round(v * 100) / 100;
    const fm = (v) => N.fmtN(v, 2);
    const rows = [];
    const ord = { gyv: 0, pag: 1, neg: 2, pst: 3 };
    A.levels.forEach((l) => {
      rows.push({ kind: 'level', level: l.li, cells: [l.name, '', '', ''] });
      l.rooms.slice().sort((a, b) => ord[a.cls] - ord[b.cls] || b.area - a.area).forEach((r) => rows.push({ kind: 'room', level: l.li, id: r.id, cls: r.cls, area: r2(r.area), low: r2(r.low), cells: [r.name, CLS_LT[r.cls], fm(r.area), r.low > 0.005 ? fm(r.low) : ''] }));
      rows.push({ kind: 'sum', level: l.li, gyv: r2(l.gyv), pag: r2(l.pag), naud: r2(l.naud), neg: r2(l.neg), bend: r2(l.bend), low: r2(l.excluded), cells: [l.name + ' iš viso', `gyv. ${fm(l.gyv)} · pag. ${fm(l.pag)}${l.neg > 0.005 ? ' · neg. ' + fm(l.neg) : ''}`, fm(l.bend), l.excluded > 0.005 ? fm(l.excluded) : ''] });
      if (l.terrace > 0.005) rows.push({ kind: 'out', level: l.li, area: r2(l.terrace), cells: [l.li <= 0 ? 'Terasos' : 'Balkonai, terasos', 'lauko', fm(l.terrace), ''] });
    });
    if (A.roofTerrace > 0.005) rows.push({ kind: 'out', level: null, area: r2(A.roofTerrace), cells: ['Terasos ant stogo', 'lauko', fm(A.roofTerrace), ''] });
    const totals = { ...(A.attic > 0.005 ? { pastoge: r2(A.attic) } : null), gyvenamasis: r2(A.gyv), pagalbinis: r2(A.pag), naudingasis: r2(A.naud), negyvenamasis: r2(A.neg), bendrasis: r2(A.bend), neiskaiciuota: r2(A.excluded), terasos: r2(A.terGround), balkonai: r2(A.balcony), statybinis: r2(A.gross) };
    [['Gyvenamasis plotas', A.gyv], ['Pagalbinis plotas', A.pag], ['Naudingasis plotas', A.naud], ...(A.neg > 0.005 ? [['Negyvenamųjų patalpų plotas', A.neg]] : []), ['Bendrasis plotas', A.bend],
      ...(A.excluded > 0.005 ? [['Neįskaičiuota (žemiau 1,6 m)', A.excluded]] : []), ...(A.attic > 0.005 ? [['Neįrengta pastogė (atskirai)', A.attic]] : []), ...(A.terGround > 0.005 ? [['Terasos (atskirai)', A.terGround]] : []), ...(A.balcony > 0.005 ? [['Balkonai ir stogo terasos (atskirai)', A.balcony]] : []),
      ['Statybinis plotas (išorinis kontūras)', A.gross]].forEach(([n, v]) => rows.push({ kind: 'total', area: r2(v), raw: v, cells: [n, '', fm(v), ''] }) /* TK-302: raw – neapvalintas (vienas apvalinimas rodant) */);
    return { cols: ['Patalpa', 'Paskirtis', 'Plotas, m²', 'Neįskaičiuota < 1,6 m, m²'], rows, totals, notes: AREA_NOTES.slice() };
  }
  /** Santrauka (sąmatos skydeliui) arba visa lentelė (normų skydeliui). */
  function areaTable(A, compact, p) {
    const row = (n, v, hint, cls = '') => `<tr class="${cls}"><td>${n}${hint ? `<small>${hint}</small>` : ''}</td><td>${f1(v)} m²</td></tr>`;
    let h = '<table class="atab">';
    h += row('Gyvenamasis plotas', A.gyv, compact ? '' : 'svetainė, valgomasis, miegamieji, kabinetai', 'hi');
    h += row('Pagalbinis plotas', A.pag, compact ? '' : 'virtuvė, vonios, koridoriai, techninė, sandėliai');
    h += row('Naudingasis plotas', A.naud, compact ? '' : 'gyvenamasis + pagalbinis (šildomos patalpos)', 'hi');
    if (A.neg > 0.05) h += row('Negyvenamosios patalpos', A.neg, compact ? '' : 'garažas');
    h += row('Bendrasis plotas', A.bend, compact ? '' : 'naudingasis + negyvenamosios, be terasų');
    if (A.excluded > 0.05) h += row('Neįskaičiuota: žemiau 1,6 m', A.excluded, compact ? '' : 'mansardos pakraščiai po šlaitu');
    if (A.attic > 0.05) h += row('Neįrengta pastogė', A.attic, compact ? '' : 'atskirai, į naudingąjį ir bendrąjį plotą neįeina');
    if (A.terGround > 0.05) h += row('Terasos', A.terGround, compact ? '' : 'atskirai, į bendrąjį plotą neįeina');
    if (A.balcony > 0.05) h += row('Balkonai ir stogo terasos', A.balcony, compact ? '' : 'atskirai');
    h += row('Statybinis plotas', A.gross, compact ? '' : 'pagal išorinį sienų kontūrą');
    if (!compact) h += row('Užstatymo plotas', A.footprint, Math.round(A.cover * 100) + ' % sklypo');
    h += '</table>';
    if (!p) return h;
    const T = areaRows(p);
    h += `<details class="arooms"><summary>Patalpų plotai pagal aukštus</summary><table class="atab sm"><tr>${T.cols.map((c, i) => `<th${i > 1 ? ' class="r"' : ''}>${c}</th>`).join('')}</tr>`;
    T.rows.filter((r) => r.kind !== 'total').forEach((r) => {
      h += `<tr class="ar-${r.kind}">${r.cells.map((c, i) => `<td${i > 1 ? ' class="r"' : ''}>${esc(c)}</td>`).join('')}</tr>`;
    });
    h += `</table><ul class="anotes">${T.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></details>`;
    return h;
  }


  const areasCached = (p) => cached(p, 'areas', () => computeAreas(p));
  /** Rodomas patalpos plotas (be žemesnių nei 1,6 m dalių) – sumos sutampa su naudinguoju / bendruoju plotu. */
  function roomArea(p, r) {
    const l = areasCached(p).levels.find((x) => x.li === r.level);
    const o = l && l.rooms.find((x) => x.id === r.id);
    return o ? o.area : isV(r) ? 0 : roomNetArea(p, r);
  }
  /** Aukšto plotai: {naud, bend, gyv, pag, neg, gross, axis, rooms}. */
  const levelArea = (p, li) => areasCached(p).levels.find((x) => x.li === li) || { li, naud: 0, bend: 0, all: 0, gyv: 0, pag: 0, neg: 0, gross: 0, axis: 0, excluded: 0, rooms: [] };
  /** Grynasis plotas rodiniams ir kiekiams (buvęs N.roomNetArea): patalpai – netArea, lauko zonai – jos plotas. */
  const roomNetArea = (p, r) => (N.isOutdoor(r) ? G.absArea(r.pts) / 1e4 : isV(r) ? 0 : netArea(p, r));

  const pub = (f) => function (...a) { G = N.G; return f.apply(this, a); };
  const A = pub(areasCached);
  Object.assign(A, {
    netPolygon: pub(netPolygon), netArea: pub(netArea), roomNetArea: pub(roomNetArea), roomArea: pub(roomArea), levelArea: pub(levelArea),
    lowPart: pub(lowPart), lowArea: pub(lowArea), ceilGrid: pub(ceilGrid), levelGross: pub(levelGross), classOf, ROOM_CLASS,
    table: pub(areaRows), tableHTML: pub(areaTable), NOTES: AREA_NOTES, cached,
  });
  Core.areas = A;
})();
