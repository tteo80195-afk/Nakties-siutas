/* E12 Apsaugos (ribotuvai). Savininkas: „apsaugos, kad žmonės negalėtų išsidirbinėti ir laužyti programos, bet fantazijos neapriboti“.
   1) sanitize(p) – tylus saugiklis (kviečiamas iš N.normalize ir prieš kiekvieną commit): pašalina tai, kas sugadintų projektą –
      NaN / Infinity / milžiniškas koordinates, dubliuotus gretimus taškus, kambarius su < 3 taškais ar be ploto, sienas be ilgio,
      daiktus be padėties; neteisingi aukščiai, storiai ir matmenys grąžinami į numatytuosius. Tvarkingas projektas nekeičiamas.
   2) check(p) – švelnios ribos (ne draudimas): kambarys ≥ 2 m² ir ≤ 150 m² (garažas ≤ 250 m², tuštuma / pastogė – be ribų); lauko zonoms ploto ribų nėra,
      tik ≥ 0,25 m² (atsitiktinis paspaudimas); viršutinių aukštų kambariai – virš apatinio aukšto kambarių (leidžiama konsolė
      iki 1,5 m); lauko zonos / balkonai ir rūsiai (gali būti didesni už namą: garažas, sandėlis po terasa) kontūro taisyklės neturi;
      kambariai, lauko zonos ir daiktai – sklype; kambario kraštinės nesusikerta. Laisvos formos ir siauri koridoriai (9 × 1 m)
      leidžiami – kraštinių santykio ribų nėra (bet keičiant dydį – 3c: santykis ≤ 8 : 1, koridorius / holas ≤ 20 m; senų neliečiame).
   3b) sklypo riba griežta (K1): kambarys negali išeiti už sklypo jokiu keliu – pakeitimas sustabdomas ties riba, naujas perkeliamas į sklypą.
   3) fix(p, issue) – protingas taisymas: sumažinti / padidinti iki ribos (mastelis apie centrą), perkelti į sklypą ar virš
      apatinio aukšto (artimiausias poslinkis), ištrinti tuščią mažą kambarį, ištiesinti susikertančią formą.
   4) afterCommit(app) – po commit: jei atsirado NAUJA problema, rodomas švelnus pranešimas su mygtuku „Pataisyti“
      (taisymas = vienas atšaukimo žingsnis, app.commit()). Esamos problemos (pvz. įkeltame projekte) neerzina kas žingsnį. */
(function () {
  const N = (window.N = window.N || {});
  const G = () => N.G;
  const tr = (s, v) => (N.t ? N.t(s, v) : String(s).replace(/\{(\w+)\}/g, (x, k) => (v && v[k] != null ? v[k] : x)));
  const num = (v) => typeof v === 'number' && isFinite(v);
  const BIG = 1e6; // 10 km (cm) – toliau koordinatė laikoma sugadinta
  const ok = (v) => num(v) && Math.abs(v) < BIG;
  const fmt = (v, d) => (N.fmtN ? N.fmtN(v, d) : String(Math.round(v * 10 ** d) / 10 ** d).replace('.', ','));

  const LIM = { roomMin: 2e4, roomMax: 150e4, garageMax: 250e4, outMin: 0.25e4, cantilever: 150, siteTol: 5, ratio: 8, corLen: 2000, sideMin: 60 };
  // kritikas P2: keičiant dydį (laukeliu, tempimu) kraštinių santykis ne didesnis kaip 8 : 1; koridorius / holas – be santykio ribos, bet ilgis iki 20 m
  // (šablonuose ilgiausias stačiakampis koridorius – 19 m). Jau esantys (šablonai, seni projektai) – neliečiami, riba taikoma tik didinant.

  /* ---------- 1. Saugiklis ---------- */
  const cleanPts = (pts) => {
    if (!Array.isArray(pts)) return [];
    const o = [];
    pts.forEach((v) => {
      if (!Array.isArray(v) || !ok(v[0]) || !ok(v[1])) return;
      const q = o[o.length - 1];
      if (q && Math.abs(q[0] - v[0]) < 0.5 && Math.abs(q[1] - v[1]) < 0.5) return;
      o.push(v);
    });
    while (o.length > 1 && Math.abs(o[0][0] - o[o.length - 1][0]) < 0.5 && Math.abs(o[0][1] - o[o.length - 1][1]) < 0.5) o.pop();
    return o;
  };
  const posOr = (v, d, lo, hi) => (num(v) && v >= lo && v <= hi ? v : d);
  function sanitize(p) {
    if (!p || typeof p !== 'object') return 0;
    let n = 0;
    if (Array.isArray(p.levels)) {
      const seen = new Set();
      p.levels = p.levels.filter((l) => {
        if (!l || !num(l.idx) || seen.has(l.idx)) { n++; return false; }
        seen.add(l.idx);
        const h = posOr(l.height, l.idx < 0 ? 250 : 270, 100, 1000), s = posOr(l.slab, 30, 0, 200);
        if (h !== l.height) { l.height = h; n++; }
        if (l.slab != null && s !== l.slab) { l.slab = s; n++; }
        return true;
      });
      if (!p.levels.length) { p.levels.push({ idx: 0, height: 280, slab: 30 }); n++; }
    }
    if (Array.isArray(p.rooms)) {
      p.rooms = p.rooms.filter((r) => {
        if (!r || typeof r !== 'object') { n++; return false; }
        if (r.pts === undefined && r.poly) return true; // kitokia schema – neliečiama
        const c = cleanPts(r.pts);
        if (c.length !== (r.pts || []).length) { r.pts = c; n++; }
        if (c.length < 3 || G().absArea(c) < 1) { n++; return false; }
        if (!num(r.level)) { r.level = 0; n++; }
        if (r.ceilH != null && !(num(r.ceilH) && r.ceilH > 0 && r.ceilH < 2000)) { delete r.ceilH; n++; } // E13b lubų aukštis
        return true;
      });
    }
    if (Array.isArray(p.walls)) {
      p.walls = p.walls.filter((w) => {
        if (!w || !Array.isArray(w.a) || !Array.isArray(w.b)) return true; // ne mūsų formatas – neliečiama
        const good = ok(w.a[0]) && ok(w.a[1]) && ok(w.b[0]) && ok(w.b[1]) && G().dist(w.a, w.b) >= 0.5;
        if (!good) n++;
        return good;
      });
    }
    if (Array.isArray(p.items)) {
      p.items = p.items.filter((it) => {
        if (!it || typeof it !== 'object') { n++; return false; }
        if (it.x === undefined && it.y === undefined) return true;
        if (!ok(it.x) || !ok(it.y)) { n++; return false; }
        ['w', 'd', 'h'].forEach((k) => { if (it[k] != null && !(num(it[k]) && it[k] > 0 && it[k] < 1e5)) { delete it[k]; n++; } });
        if (it.rot != null && !num(it.rot)) { it.rot = 0; n++; }
        if (it.z != null && !(num(it.z) && Math.abs(it.z) < 1e4)) { it.z = 0; n++; }
        return true;
      });
    }
    if (Array.isArray(p.openings)) {
      p.openings = p.openings.filter((o) => {
        if (!o || typeof o !== 'object') { n++; return false; }
        if (o.x !== undefined && (!ok(o.x) || !ok(o.y))) { n++; return false; }
        [['w', 90, 10, 2000], ['h', 210, 10, 1000], ['sill', 0, 0, 1000]].forEach(([k, d, lo, hi]) => { if (o[k] != null && !(num(o[k]) && o[k] >= lo && o[k] <= hi)) { o[k] = d; n++; } });
        return true;
      });
    }
    const s = p.site;
    if (s && typeof s === 'object') {
      [['w', 3000], ['d', 2400]].forEach(([k, d]) => { if (s[k] != null && !(num(s[k]) && s[k] > 0 && s[k] < BIG)) { s[k] = d; n++; } });
      [['x', -900], ['y', -700]].forEach(([k, d]) => { if (s[k] != null && !ok(s[k])) { s[k] = d; n++; } });
      if (s.poly != null && (!Array.isArray(s.poly) || cleanPts(s.poly).length !== s.poly.length || s.poly.length < 3)) {
        const c = cleanPts(s.poly);
        if (c.length >= 3 && G().absArea(c) > 1e4) s.poly = c; else delete s.poly;
        n++;
      }
    }
    if (p.roof && typeof p.roof === 'object' && p.roof.pitch != null && !(num(p.roof.pitch) && p.roof.pitch >= 0 && p.roof.pitch <= 75)) { p.roof.pitch = 35; n++; }
    return n;
  }

  /* ---------- 2. Ribos ---------- */
  const isOut = (r) => (N.isOutdoor ? N.isOutdoor(r) : false);
  const isGarage = (r) => !!(N.ROOM_TYPES && N.ROOM_TYPES[r.type] && N.ROOM_TYPES[r.type].garage);
  const rName = (r) => r.name || (N.ROOM_TYPES && N.ROOM_TYPES[r.type] ? N.ROOM_TYPES[r.type].name : tr('Kambarys'));
  const sitePoly = (p) => {
    if (!p.site) return null;
    const P = N.sitePolygon ? N.sitePolygon(p) : G().rectPts(p.site.x, p.site.y, p.site.w, p.site.d);
    return P && P.length >= 3 && P.every((v) => ok(v[0]) && ok(v[1])) ? P : null;
  };
  /** Atstumas nuo taško iki daugiakampio krašto. */
  const edgeDist = (pt, P) => { let m = Infinity; for (let i = 0; i < P.length; i++) { const d = G().proj(P[i], P[(i + 1) % P.length], pt).d; if (d < m) m = d; } return m; };
  /** Taškas „palaikomas“: daugiakampio viduje arba ne toliau kaip tol nuo jo krašto. */
  const inAny = (pt, polys, tol) => polys.some((P) => G().inPoly(pt, P) || (tol > 0 && edgeDist(pt, P) <= tol));
  /** Mėginių taškai: viršūnės, kraštinių taškai kas ≤ step, vidaus tinklelis. */
  function samples(pts, fine) {
    const o = [], bb = G().bbox(pts), step = Math.max(fine ? 40 : 80, Math.max(bb.w, bb.h) / (fine ? 14 : 6));
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], L = G().dist(a, b), k = Math.max(1, Math.ceil(L / step));
      for (let j = 0; j < k; j++) o.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
    });
    for (let x = bb.x + step / 2; x < bb.x + bb.w; x += step) for (let y = bb.y + step / 2; y < bb.y + bb.h; y += step) if (G().inPoly([x, y], pts)) o.push([x, y]);
    return o;
  }
  /** Ar kraštinės susikerta (ne gretimos). */
  function selfCross(pts) {
    const n = pts.length;
    if (n < 4 || n > 400) return false;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const c = pts[j], d = pts[(j + 1) % n];
        const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
        if (Math.abs(den) < 1e-9) continue;
        const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den;
        const u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den;
        if (t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6) return true;
      }
    }
    return false;
  }
  /** Apatinio aukšto „pėdsakas“ – patalpos (be lauko zonų) aukštu žemiau. */
  const supportOf = (p, lv) => p.rooms.filter((q) => q.level === lv - 1 && !isOut(q) && q.pts && q.pts.length >= 3).map((q) => q.pts);
  const hasStuff = (p, r) => {
    const g = (p.items || []).some((it) => it.level === r.level && num(it.x) && G().inPoly([it.x, it.y], r.pts));
    return g || (p.openings || []).some((o) => o && o.level === r.level && num(o.x) && edgeDist([o.x, o.y], r.pts) < 25);
  };

  /** Persidengimo plotas (cm², apytiksliai tinkleliu) su kita to paties aukšto vidaus patalpa; grąžina tą patalpą, jei > 1 m². */
  function overlapWith(p, r) {
    const bb = G().bbox(r.pts), A = G().absArea(r.pts);
    if (A < 2e4) return null;
    for (const q of sameLevel(p, r)) {
      const qb = G().bbox(q.pts);
      if (qb.x0 >= bb.x1 || qb.x1 <= bb.x0 || qb.y0 >= bb.y1 || qb.y1 <= bb.y0) continue;
      const x0 = Math.max(bb.x0, qb.x0), x1 = Math.min(bb.x1, qb.x1), y0 = Math.max(bb.y0, qb.y0), y1 = Math.min(bb.y1, qb.y1), st = Math.max(10, Math.min(x1 - x0, y1 - y0) / 12);
      let n = 0;
      for (let x = x0 + st / 2; x < x1; x += st) for (let y = y0 + st / 2; y < y1; y += st) if (G().inPoly([x, y], r.pts) && G().inPoly([x, y], q.pts)) n++;
      if (n * st * st > 1e4) return q;
    }
    return null;
  }
  /** Kritikas A1: kurį iš dviejų persidengiančių kambarių judinti – ką tik pakeistą / pridėtą (recent), kitaip naujesnį (didesnis indeksas).
      Senieji kambariai niekada nestumdomi dėl naujo. */
  let recent = null;
  function mover(p, a, b) {
    if (recent && recent.id === p.id) { const ra = recent.ids.has(a.id), rb = recent.ids.has(b.id); if (ra !== rb) return ra ? a : b; }
    return p.rooms.indexOf(a) > p.rooms.indexOf(b) ? a : b;
  }
  /** Kitos to paties aukšto vidaus patalpos. */
  const sameLevel = (p, r) => p.rooms.filter((q) => q !== r && q.level === r.level && !isOut(q) && q.pts && q.pts.length >= 3);
  /** Mažiausias atstumas tarp dviejų daugiakampių (cm) ir artimiausių taškų pora [iš A, iš B]. */
  function nearest(A, B) {
    let best = { d: Infinity, a: null, b: null };
    const scan = (P, Q, flip) => P.forEach((v) => { for (let i = 0; i < Q.length; i++) { const pr = G().proj(Q[i], Q[(i + 1) % Q.length], v); if (pr.d < best.d) best = flip ? { d: pr.d, a: pr.q || pr.p, b: v } : { d: pr.d, a: v, b: pr.q || pr.p }; } });
    scan(A, B, false); scan(B, A, true);
    return best;
  }
  /** Patalpa neliečia nė vienos kitos to paties aukšto patalpos (> 60 cm), o aukšte yra kitų patalpų. Rūsiai ir viršutiniai aukštai – taip pat. */
  function detached(p, r) {
    const others = sameLevel(p, r);
    if (!others.length) return false;
    const A = G().absArea(r.pts), big = others.reduce((m, q) => Math.max(m, G().absArea(q.pts)), 0);
    if (others.length === 1 && A > big) return false; // dviejų patalpų aukšte – žymima mažesnė
    return others.every((q) => nearest(r.pts, q.pts).d > 60);
  }
  /** Pritraukti patalpą prie artimiausios to paties aukšto (ar apatinio aukšto) patalpos – poslinkis, kad kraštai susiliestų. */
  function attach(p, r, targets) {
    let best = null;
    targets.forEach((q) => { const n = nearest(r.pts, q); if (n.a && n.b && (!best || n.d < best.d)) best = n; });
    if (!best || !isFinite(best.d)) return false;
    const dx = best.b[0] - best.a[0], dy = best.b[1] - best.a[1];
    r.pts = shift(r.pts, dx, dy);
    return true;
  }
  function check(p) {
    const out = [];
    if (!p || !Array.isArray(p.rooms)) return out;
    const site = sitePoly(p), lvIds = new Set((p.levels || []).map((l) => l.idx));
    p.rooms.forEach((r) => {
      if (!r || !Array.isArray(r.pts) || r.pts.length < 3) return;
      const A = G().absArea(r.pts), o = isOut(r), nm = rName(r);
      const base = { kind: 'room', id: r.id };
      if (selfCross(r.pts)) out.push(Object.assign({ code: 'cross', msg: tr('„{n}“: kambario sienos susikerta. Galima ištiesinti formą.', { n: nm }) }, base));
      if (!o) {
        const max = isGarage(r) ? LIM.garageMax : LIM.roomMax, sp = N.ROOM_TYPES && N.ROOM_TYPES[r.type] && N.ROOM_TYPES[r.type].space; // E13: tuštuma / pastogė – be ploto ribų
        if (sp) { /* tuštuma (antresolė) ir neįrengta pastogė gali būti bet kokio dydžio */ }
        else if (A > max + 1) out.push(Object.assign({ code: 'big', lim: max, msg: tr('„{n}“ labai didelis – {a} m². Didžiausias kambarys – {m} m² (garažas – {g} m²).', { n: nm, a: fmt(A / 1e4, 0), m: LIM.roomMax / 1e4, g: LIM.garageMax / 1e4 }) }, base));
        else if (A < LIM.roomMin - 1) out.push(Object.assign({ code: 'small', lim: LIM.roomMin, msg: tr('„{n}“ labai mažas – {a} m². Mažiausias kambarys – {m} m².', { n: nm, a: fmt(A / 1e4, 1), m: LIM.roomMin / 1e4 }) }, base));
        // kritikas b5a1 (1): kambarys uždėtas ant kito to paties aukšto kambario – persidengti negali; „Pataisyti“ perstumia šalia
        const ov = overlapWith(p, r);
        if (ov && mover(p, r, ov) === r) out.push(Object.assign({ code: 'overlap', msg: tr('„{n}“ uždėtas ant „{m}“ – kambariai negali persidengti. „Pataisyti“ perstums jį šalia.', { n: nm, m: rName(ov) }) }, base));
        // kritikas 4 (3): kambarys atskirtas nuo namo (to paties aukšto) – įspėjimas, „Pataisyti“ pritraukia prie namo
        if (detached(p, r)) out.push(Object.assign({ code: 'apart', msg: tr('„{n}“ atskirtas nuo namo – nesiliečia su kitais kambariais.', { n: nm }) }, base));
        if (r.level > 0 && lvIds.has(r.level - 1)) {
          const sup = supportOf(p, r.level);
          const bad = !sup.length || samples(r.pts).some((q) => !inAny(q, sup, LIM.cantilever));
          if (bad) out.push(Object.assign({ code: 'float', msg: tr('„{n}“ kabo ore – išeina už apatinio aukšto sienų (leidžiama iškišti iki {c} m).', { n: nm, c: fmt(LIM.cantilever / 100, 1) }) }, base));
        }
      } else if (A < LIM.outMin - 1) out.push(Object.assign({ code: 'small', lim: LIM.outMin, msg: tr('„{n}“ labai maža – {a} m².', { n: nm, a: fmt(A / 1e4, 2) }) }, base));
      if (site && r.pts.some((q) => !inAny(q, [site], LIM.siteTol))) out.push(Object.assign({ code: 'site', msg: tr('„{n}“ išeina už sklypo ribų.', { n: nm }) }, base));
    });
    if (site) (p.items || []).forEach((it) => {
      if (!it || !num(it.x) || !num(it.y)) return;
      const d = N.itemDims ? N.itemDims(it) : { w: it.w || 50, d: it.d || 50 };
      const pts = G().itemPts(it, d.w, d.d);
      if (pts.some((q) => !inAny(q, [site], LIM.siteTol))) {
        const nm = (N.itemName && N.itemName(it)) || it.name || tr('Daiktas');
        out.push({ kind: 'item', id: it.id, code: 'site', msg: tr('„{n}“ išeina už sklypo ribų.', { n: nm }) });
      }
    });
    out.forEach((i) => (i.key = i.kind + ':' + i.id + ':' + i.code));
    return out;
  }

  /* ---------- 3. Taisymas ---------- */
  const shift = (pts, dx, dy) => pts.map((v) => [Math.round(v[0] + dx), Math.round(v[1] + dy)]);
  const scaleAbout = (pts, k, c) => pts.map((v) => [Math.round(c[0] + (v[0] - c[0]) * k), Math.round(c[1] + (v[1] - c[1]) * k)]);
  /** Artimiausias poslinkis, kuriuo visi mėginiai tenkina okFn (spiralinė paieška tinkleliu). */
  function findShift(smp, okFn, size, rings) {
    const step = Math.max(10, Math.round(size / 24)), R = rings || 48;
    if (smp.every(okFn)) return [0, 0];
    let best = null;
    for (let ring = 1; ring <= R; ring++) {
      for (let i = -ring; i <= ring; i++) for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
        const dx = i * step, dy = j * step, d2 = dx * dx + dy * dy;
        if (best && d2 >= best.d2) continue;
        if (smp.every((q) => okFn([q[0] + dx, q[1] + dy]))) best = { dx, dy, d2 };
      }
      if (best && ring * step > Math.sqrt(best.d2) * 1.01) break;
    }
    return best ? [best.dx, best.dy] : null;
  }
  /** Perkelti (prireikus – sumažinti) daugiakampį taip, kad tilptų į polys. */
  function fitInto(pts, polys, tol) {
    const okFn = (q) => inAny(q, polys, tol);
    const all = polys.flat(), fb = G().bbox(all);
    let cur = pts;
    for (let k = 0; k < 8; k++) {
      const bb = G().bbox(cur), size = Math.max(bb.w, bb.h, fb.w, fb.h);
      const sh = findShift(samples(cur, true), okFn, size);
      if (sh) return shift(cur, sh[0], sh[1]);
      // netelpa – mažinama ir centruojama pėdsako gaubtinėje
      const f = Math.min(0.85, (fb.w + 2 * tol) / Math.max(1, bb.w), (fb.h + 2 * tol) / Math.max(1, bb.h));
      const c = G().centroid(cur), fc = [fb.x + fb.w / 2, fb.y + fb.h / 2];
      cur = shift(scaleAbout(cur, Math.max(0.2, f), c), fc[0] - c[0], fc[1] - c[1]);
      if (G().absArea(cur) < 1e4) return null;
    }
    return null;
  }
  /** Sklypas neturi laisvos formos ribos – padidinamas, kad tilptų taškai (+3 m paraštė). */
  function growSite(p, pts) {
    const S = p.site;
    if (!S || (S.poly && S.poly.length >= 3) || !pts.length) return false;
    const b = G().bbox(pts.concat([[S.x, S.y], [S.x + S.w, S.y + S.d]])), m = 300;
    const x0 = Math.min(S.x, b.x0 - m), y0 = Math.min(S.y, b.y0 - m), x1 = Math.max(S.x + S.w, b.x1 + m), y1 = Math.max(S.y + S.d, b.y1 + m);
    Object.assign(S, { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), d: Math.round(y1 - y0) });
    return true;
  }
  const shiftXY = (o, dx, dy) => { if (o && num(o.x) && num(o.y)) { o.x = Math.round(o.x + dx); o.y = Math.round(o.y + dy); } };
  /** Visas namas (visų aukštų patalpos, angos, daiktai patalpose, laisvos sienos, nuovažos, inžinerijos taškai) – vienu poslinkiu į sklypą. */
  function fixHouse(p) {
    const site = sitePoly(p), ins = p.rooms.filter((r) => !isOut(r) && r.pts && r.pts.length >= 3);
    if (!site || !ins.length) return false;
    const all = ins.flatMap((r) => r.pts), fb = G().bbox(site), hb = G().bbox(all);
    const sh = hb.w <= fb.w && hb.h <= fb.h ? findShift(all, (q) => inAny(q, [site], 0), Math.max(fb.w, fb.h)) : null;
    if (!sh) return growSite(p, all);
    const [dx, dy] = sh, inside = (it) => ins.some((r) => r.level === it.level && G().inPoly([it.x, it.y], r.pts));
    (p.items || []).filter((it) => num(it.x) && inside(it)).forEach((it) => shiftXY(it, dx, dy));
    ins.forEach((r) => (r.pts = shift(r.pts, dx, dy)));
    (p.openings || []).forEach((o) => shiftXY(o, dx, dy));
    (p.walls || []).forEach((w) => { if (Array.isArray(w.a) && Array.isArray(w.b)) { w.a = shift([w.a], dx, dy)[0]; w.b = shift([w.b], dx, dy)[0]; } });
    (p.ramps || []).forEach((R) => { shiftXY(R, dx, dy); if (Array.isArray(R.pts)) R.pts = shift(R.pts.filter((v) => Array.isArray(v)), dx, dy); });
    if (p.eng && typeof p.eng === 'object') ['elec', 'plumb', 'vent', 'heat'].forEach((k) => (Array.isArray(p.eng[k]) ? p.eng[k] : []).forEach((q) => shiftXY(q, dx, dy)));
    return true;
  }
  const fixLabel = (i) => (i.code === 'small' && i.kind === 'room' ? tr('Pataisyti') : tr('Pataisyti'));
  function fix(p, iss) {
    if (!iss) return false;
    if (iss.kind === 'house') return fixHouse(p);
    if (iss.kind === 'item') {
      const it = (p.items || []).find((x) => x.id === iss.id), site = sitePoly(p);
      if (!it || !site) return false;
      const d = N.itemDims ? N.itemDims(it) : { w: 50, d: 50 };
      const pts = G().itemPts(it, d.w, d.d);
      const fb = G().bbox(site), sh = findShift(pts, (q) => inAny(q, [site], 0), Math.max(fb.w, fb.h));
      if (!sh) { const c = G().centroid(site); it.x = Math.round(c[0]); it.y = Math.round(c[1]); return true; }
      it.x = Math.round(it.x + sh[0]); it.y = Math.round(it.y + sh[1]);
      return true;
    }
    const r = (p.rooms || []).find((x) => x.id === iss.id);
    if (!r || !Array.isArray(r.pts) || r.pts.length < 3) return false;
    const A = G().absArea(r.pts), c = G().centroid(r.pts);
    if (iss.code === 'big' || iss.code === 'small') {
      if (iss.code === 'small' && !isOut(r) && !hasStuff(p, r)) { p.rooms = p.rooms.filter((x) => x !== r); return true; }
      const k = Math.sqrt((iss.lim * (iss.code === 'big' ? 0.995 : 1.01)) / Math.max(1, A));
      r.pts = scaleAbout(r.pts, k, c);
      return true;
    }
    if (iss.code === 'cross') {
      const pts = r.pts.slice().sort((a, b) => Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0]));
      r.pts = cleanPts(pts);
      return r.pts.length >= 3;
    }
    if (iss.code === 'apart') return attach(p, r, sameLevel(p, r).map((q) => q.pts));
    if (iss.code === 'overlap') { // artimiausia vieta, kur kambarys nesidengia su kitais (liečiasi kraštu – bendra siena)
      const others = sameLevel(p, r).map((q) => q.pts), bb = G().bbox(r.pts);
      const inner = samples(r.pts, true).filter((q) => G().inPoly(q, r.pts) && edgeDist(q, r.pts) > 15);
      const sh = findShift(inner.length ? inner : samples(r.pts, true), (q) => !others.some((P) => G().inPoly(q, P) && edgeDist(q, P) > 5), Math.max(bb.w, bb.h) * 2);
      if (!sh) return false;
      r.pts = shift(r.pts, sh[0], sh[1]);
      return true;
    }
    if (iss.code === 'float') {
      const sup = supportOf(p, r.level);
      if (!sup.length) return false;
      let np = fitInto(r.pts, sup, LIM.cantilever - 5);
      if (!np) { // toli nuo namo – pirma pritraukiama prie apatinio aukšto, tada įtalpinama (kritikas 4 (3))
        const keep = r.pts;
        if (attach(p, r, sup)) np = fitInto(r.pts, sup, LIM.cantilever - 5);
        if (!np) { r.pts = keep; return false; }
      }
      r.pts = np;
      return true;
    }
    if (iss.code === 'site') {
      const site = sitePoly(p);
      if (!site) return false;
      const fb = G().bbox(site), bb = G().bbox(r.pts);
      const np = bb.w <= fb.w && bb.h <= fb.h ? fitInto(r.pts, [site], 0) : null;
      if (np) { r.pts = np; return true; }
      return growSite(p, r.pts); // netelpa – sklypas padidinamas (fantazijos neribojame)
    }
    return false;
  }

  /* ---------- 3a. Griežta 150 m² riba (savininko sprendimas po kritiko 4 (2)) ----------
     Naujas ar padidintas kambarys > 150 m² (garažas > 250 m²) prieš įrašant į istoriją sumažinamas iki ribos (mastelis apie centrą);
     pranešime – „Padalinti“: grąžinama pradinė forma, padalinta į tiek dalių, kad kiekviena ≤ ribos. Jau buvę per dideli (senas projektas) – tik įspėjimas. */
  let enforced = [];
  /** Daugiakampio dalis pusplokštumėje: ašis 0 (x) / 1 (y), pusė −1 (≤ t) / +1 (≥ t) – Sutherland–Hodgman. */
  function clipHalf(pts, ax, t, side) {
    const out = [], inside = (v) => side < 0 ? v[ax] <= t : v[ax] >= t;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], ia = inside(a), ib = inside(b);
      if (ia) out.push(a);
      if (ia !== ib) { const k = (t - a[ax]) / (b[ax] - a[ax]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    }
    return out;
  }
  /** Padalinti į n dalių vienodais plotais ilgesnės kraštinės kryptimi. */
  function splitN(pts, n) {
    const bb = G().bbox(pts), ax = bb.w >= bb.h ? 0 : 1, lo = ax ? bb.y0 : bb.x0, hi = ax ? bb.y1 : bb.x1, A = G().absArea(pts);
    const cuts = [];
    for (let i = 1; i < n; i++) {
      let a = lo, b = hi;
      for (let k = 0; k < 40; k++) { const m = (a + b) / 2, part = clipHalf(pts, ax, m, -1); if ((part.length >= 3 ? G().absArea(part) : 0) < (A * i) / n) a = m; else b = m; }
      cuts.push(Math.round((a + b) / 2));
    }
    const parts = [];
    let rest = pts;
    cuts.forEach((c) => { parts.push(clipHalf(rest, ax, c, -1)); rest = clipHalf(rest, ax, c, 1); });
    parts.push(rest);
    return parts.map((q) => cleanPts(q.map((v) => [Math.round(v[0]), Math.round(v[1])]))).filter((q) => q.length >= 3);
  }
  function enforce(app) {
    enforced = [];
    const p = app && app.p;
    if (!p || !Array.isArray(p.rooms)) return enforced;
    p.rooms.forEach((r) => {
      if (!r || isOut(r) || !Array.isArray(r.pts) || r.pts.length < 3) return;
      if (N.ROOM_TYPES && N.ROOM_TYPES[r.type] && N.ROOM_TYPES[r.type].space) return; // tuštuma / pastogė – be ribos
      const max = isGarage(r) ? LIM.garageMax : LIM.roomMax, A = G().absArea(r.pts);
      if (A <= max + 1) return;
      if (prev && prevId === p.id && prev.has('room:' + r.id + ':big')) return; // jau buvo per didelis – tik įspėjimas
      const orig = r.pts.map((v) => [v[0], v[1]]);
      r.pts = scaleAbout(r.pts, Math.sqrt((max * 0.995) / A), G().centroid(r.pts));
      enforced.push({ id: r.id, name: rName(r), a: A, max, orig });
    });
    const r0 = JSON.stringify(p.rooms.map((r) => r && r.pts));
    try { enforceSite(p); } catch (e) { console.warn('sklypo riba', e); siteStops = []; }
    if (enforced.length || JSON.stringify(p.rooms.map((r) => r && r.pts)) !== r0) p._rev = (p._rev || 0) + 1; // geometrija pakeista po _rev++ – atmintinės iš naujo
    try { enforceOpenings(p); } catch (e) { console.warn('angos', e); openStops = []; }
    if (snap && snap.id === p.id) recent = { id: p.id, ids: new Set(p.rooms.filter((r) => r && Array.isArray(r.pts) && !samePts(snap.R.get(r.id), r.pts)).map((r) => r.id)) };
    else recent = null;
    takeSnap(p);
    return enforced;
  }
  /** „Padalinti“: kambario pradinė forma padalinama į ⌈plotas / riba⌉ dalių (pirmoji – tas pats kambarys, kitos – nauji to paties tipo). */
  function splitEnforced(p, e) {
    const r = (p.rooms || []).find((x) => x.id === e.id);
    if (!r) return false;
    const n = Math.max(2, Math.ceil(e.a / (e.max * 0.98)));
    const parts = splitN(e.orig, n);
    if (parts.length < 2 || parts.some((q) => G().absArea(q) > e.max + 1)) return false;
    r.pts = parts[0];
    parts.slice(1).forEach((q, i) => p.rooms.push(Object.assign(JSON.parse(JSON.stringify(r)), { id: N.uid ? N.uid('r') : r.id + '-' + (i + 2), pts: q, name: rName(r) + ' ' + (i + 2) })));
    return true;
  }

  /* ---------- 3b. Sklypo riba – griežta (kritikas K1) ----------
     Jokiu būdu (laukeliu, tempimu, pridėjimu, įklijavimu, kopijavimu) kambario ar lauko zonos siena neišeina už sklypo ribos:
     pakeisti kambariai grąžinami iki ribos (visiems pakeistiems kambariams, angoms ir daiktams – ta pati pakeitimo dalis t, kad bendros sienos
     liktų bendros), naujas kambarys perkeliamas į sklypą (fitInto). Jau buvę už ribos (senas projektas, sumažintas sklypas) – tik įspėjimas
     su „Pataisyti“. Palyginama su paskutine įrašyta būsena (snap: kambarių taškai, angų ir daiktų padėtys). */
  const inSite = (p, pts, site) => { site = site === undefined ? sitePoly(p) : site; return !site || !Array.isArray(pts) || pts.every((q) => inAny(q, [site], LIM.siteTol)); };
  let snap = null, siteStops = [];
  function takeSnap(p) {
    if (!p || !Array.isArray(p.rooms)) { snap = null; return; }
    const R = new Map(), O = new Map(), I = new Map();
    p.rooms.forEach((r) => { if (r && r.id != null && Array.isArray(r.pts)) R.set(r.id, r.pts.map((v) => [v[0], v[1]])); });
    (p.openings || []).forEach((o) => { if (o && o.id != null && num(o.x) && num(o.y)) O.set(o.id, [o.x, o.y]); });
    (p.items || []).forEach((o) => { if (o && o.id != null && num(o.x) && num(o.y)) I.set(o.id, [o.x, o.y]); });
    snap = { id: p.id, R, O, I };
  }
  const samePts = (a, b) => a && b && a.length === b.length && a.every((v, i) => v[0] === b[i][0] && v[1] === b[i][1]);
  function enforceSite(p) {
    siteStops = [];
    const site = sitePoly(p);
    if (!site || !snap || snap.id !== p.id) return siteStops;
    const S = snap.R, rooms = p.rooms.filter((r) => r && Array.isArray(r.pts) && r.pts.length >= 3);
    const changed = rooms.filter((r) => S.has(r.id) && !samePts(S.get(r.id), r.pts));
    const bad = changed.filter((r) => !inSite(p, r.pts, site) && inSite(p, S.get(r.id), site));
    if (bad.length) {
      if (changed.every((r) => S.get(r.id).length === r.pts.length)) {
        const cur = new Map(changed.map((r) => [r.id, r.pts]));
        const at = (r, t) => { const a = S.get(r.id); return cur.get(r.id).map((v, i) => [Math.round(a[i][0] + (v[0] - a[i][0]) * t), Math.round(a[i][1] + (v[1] - a[i][1]) * t)]); };
        let lo = 0, hi = 1;
        for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (bad.every((r) => inSite(p, at(r, m), site))) lo = m; else hi = m; }
        changed.forEach((r) => { const q = at(r, lo); if (q.every((v) => ok(v[0]) && ok(v[1]))) r.pts = q; });
        const lp = (arr, M) => (arr || []).forEach((o) => { const a = o && M.get(o.id); if (a && num(o.x) && num(o.y) && (a[0] !== o.x || a[1] !== o.y)) { o.x = Math.round(a[0] + (o.x - a[0]) * lo); o.y = Math.round(a[1] + (o.y - a[1]) * lo); } });
        lp(p.openings, snap.O); lp(p.items, snap.I);
      } else bad.forEach((r) => (r.pts = S.get(r.id).map((v) => v.slice())));
      bad.forEach((r) => siteStops.push({ id: r.id, name: rName(r), how: 'stop' }));
    }
    rooms.forEach((r) => {
      if (S.has(r.id) || inSite(p, r.pts, site) || selfCross(r.pts)) return; // susikertantis – pirma „Pataisyti“ (ištiesinti), tada į sklypą
      // naujas kambarys – artimiausia vieta sklype, kur jis neuždengia kitų to paties aukšto patalpų; jei tokios nėra – tiesiog į sklypą
      const others = isOut(r) ? [] : sameLevel(p, r).map((q) => q.pts), fb = G().bbox(site);
      const sh = others.length && others.length < 60 ? findShift(samples(r.pts), (q) => inAny(q, [site], 0) && !others.some((P) => G().inPoly(q, P) && edgeDist(q, P) > 5), Math.max(fb.w, fb.h), 24) : null; // ribotas darbas (≤ 49² poslinkių)
      const np = sh ? shift(r.pts, sh[0], sh[1]) : fitInto(r.pts, [site], 0);
      if (np && np.length >= 3 && np.every((v) => ok(v[0]) && ok(v[1]))) { r.pts = np; siteStops.push({ id: r.id, name: rName(r), how: 'move' }); }
    });
    return siteStops;
  }
  /* ---------- 3b2. Angos neužlipa viena ant kitos (kritikas A3) ----------
     Nauja ar perkelta anga (langas, durys), uždėta ant kitos tos pačios sienos angos, perstumiama į artimiausią laisvą vietą toje sienoje;
     jei vietos nėra – nepadedama (pašalinama) su paaiškinimu. Kartu pajudėjusios (perkeltas visas kambarys) ir senos – neliečiamos. */
  let openStops = [];
  function enforceOpenings(p) {
    openStops = [];
    if (!snap || snap.id !== p.id || !Array.isArray(p.openings) || !N.levelGeom) return 0;
    const O = snap.O, moved = (o) => { const a = O.get(o.id); return !a ? [Infinity, Infinity] : [o.x - a[0], o.y - a[1]]; };
    const ch = p.openings.filter((o) => o && num(o.x) && num(o.y) && (!O.has(o.id) || O.get(o.id)[0] !== o.x || O.get(o.id)[1] !== o.y));
    if (!ch.length) return 0;
    let n = 0;
    const kill = new Set();
    ch.forEach((o) => {
      const g = N.levelGeom(p, o.level), x = (g.openings || []).find((q) => q.o === o);
      if (!x || !x.wall) return;
      const mo = moved(o), gap = 5;
      const others = g.openings.filter((y) => y.o !== o && y.wall === x.wall && !kill.has(y.o) && !(isFinite(mo[0]) && (() => { const m = moved(y.o); return Math.abs(m[0] - mo[0]) < 1 && Math.abs(m[1] - mo[1]) < 1; })()));
      const hw = (o.w || 90) / 2, clash = (t) => others.some((y) => Math.abs(t - y.along) < hw + (y.o.w || 90) / 2 + gap);
      if (!clash(x.along)) return;
      const L = x.L, lo = Math.min(hw, L / 2), hi = Math.max(lo, L - hw);
      let best = null;
      for (let d = 0; d <= L; d += 5) for (const t of [x.along + d, x.along - d]) if (t >= lo && t <= hi && !clash(t) && best == null) best = t;
      const dr = o.kind === 'door';
      if (best == null) { kill.add(o); openStops.push(dr ? tr('Durys nepadėtos: šioje sienoje vietos nėra – ten jau yra kita anga.') : tr('Langas nepadėtas: šioje sienoje vietos nėra – ten jau yra kita anga.')); n++; return; }
      const fr = N.openingFrame ? N.openingFrame(Object.assign({}, x, { along: best })) : null;
      if (!fr || !ok(fr.c[0]) || !ok(fr.c[1])) return;
      o.x = Math.round(fr.c[0]); o.y = Math.round(fr.c[1]);
      const dd = { d: fmt(Math.abs(best - x.along) / 100, 2) };
      openStops.push(dr ? tr('Durys perstumtos {d} m – ant kitos angos dėti negalima.', dd) : tr('Langas perstumtas {d} m – ant kitos angos dėti negalima.', dd));
      n++;
      p._rev = (p._rev || 0) + 1; // levelGeom atmintinė – iš naujo
    });
    if (kill.size) { p.openings = p.openings.filter((o) => !kill.has(o)); p._rev = (p._rev || 0) + 1; }
    return n;
  }
  /* ---------- 3c. Dydžio ribos keičiant (kritikas P2, K1) – laukeliai ir tempimas ---------- */
  const longType = (r) => r.type === 'corridor' || r.type === 'hall';
  const noShape = (r) => isOut(r) || !!(N.ROOM_TYPES && N.ROOM_TYPES[r.type] && N.ROOM_TYPES[r.type].space);
  const dims = (pts) => { const b = G().bbox(pts); return { L: Math.max(b.w, b.h), S: Math.max(1, Math.min(b.w, b.h)) }; };
  /** Leistinas kraštinės ilgis (cm), kai kita kraštinė – other: { lo, hi, why, whyLo } (stačiakampiam kambariui). */
  function sideRange(r, other) {
    let hi = N.SIZE_MAX ? N.SIZE_MAX.side : 5000, why = 'side', lo = LIM.sideMin, whyLo = 'min';
    if (!noShape(r)) {
      const a = Math.floor((isGarage(r) ? LIM.garageMax : LIM.roomMax) / Math.max(1, other));
      if (a < hi) { hi = a; why = 'area'; }
      if (longType(r)) { if (LIM.corLen < hi) { hi = LIM.corLen; why = 'len'; } }
      else {
        const q = Math.floor(other * LIM.ratio), ql = Math.ceil(other / LIM.ratio);
        if (q < hi) { hi = q; why = 'ratio'; }
        if (ql > lo) { lo = ql; whyLo = 'ratio'; }
      }
    }
    if (lo > hi) lo = hi;
    return { lo, hi, why, whyLo };
  }
  /** Ribos priežastis žmogui: „toliau – sklypo riba“, „didžiausias kambarys – 150 m²“ ir t. t. */
  function whyText(why, r) {
    if (why === 'site') return tr('toliau – sklypo riba');
    if (why === 'area') return isGarage(r) ? tr('didžiausias garažas – {g} m²', { g: LIM.garageMax / 1e4 }) : tr('didžiausias kambarys – {m} m² (garažas – {g} m²)', { m: LIM.roomMax / 1e4, g: LIM.garageMax / 1e4 });
    if (why === 'ratio') return tr('kraštinių santykis – ne daugiau kaip {k} : 1 (koridoriui ir holui – iki {c} m ilgio)', { k: LIM.ratio, c: LIM.corLen / 100 });
    if (why === 'len') return tr('koridorius ar holas – iki {c} m ilgio', { c: LIM.corLen / 100 });
    if (why === 'side') return tr('didžiausia kraštinė – {s} m', { s: (N.SIZE_MAX ? N.SIZE_MAX.side : 5000) / 100 });
    if (why === 'min') return tr('mažiausia kraštinė – {s} m', { s: fmt(LIM.sideMin / 100, 1) });
    if (why === 'stuck') return tr('gretimas kambarys taptų per mažas (< {m} m²)', { m: LIM.roomMin / 1e4 });
    return '';
  }
  /** Tempimo / dydžio keitimo pradžios būsena: kurie aukšto kambariai sklype, jų kraštinės. */
  function shapeInfo(p, li) {
    const site = sitePoly(p), m = new Map();
    p.rooms.forEach((r) => { if (r && r.level === li && Array.isArray(r.pts) && r.pts.length >= 3) m.set(r.id, Object.assign({ inS: inSite(p, r.pts, site), A: G().absArea(r.pts) }, dims(r.pts))); });
    return m;
  }
  /** Ar pakeitimas peržengė ribą: kambarys, buvęs sklype, išėjo; ar santykis / koridoriaus ilgis išaugo virš ribos. null – gerai. */
  function shapeBad(p, li, info, minA) {
    const site = sitePoly(p);
    for (const r of p.rooms) {
      const b = r && r.level === li && info.get(r.id);
      if (!b || !Array.isArray(r.pts) || r.pts.length < 3) continue;
      if (b.inS && !inSite(p, r.pts, site)) return { why: 'site', r };
      if (noShape(r)) continue;
      if (minA && b.A >= LIM.roomMin && G().absArea(r.pts) < LIM.roomMin) return { why: 'stuck', r }; // laukeliu gretimas nesuspaudžiamas iki < 2 m²
      const d = dims(r.pts);
      if (longType(r)) { if (d.L > LIM.corLen && d.L > b.L + 1) return { why: 'len', r }; }
      else if (d.L / d.S > LIM.ratio && d.L / d.S > b.L / b.S + 0.01) return { why: 'ratio', r };
    }
    return null;
  }

  /* ---------- 4. Po commit – švelnus pranešimas ---------- */
  let prev = null, prevId = null;
  function afterCommit(app) {
    if (!app || !app.p) return [];
    let list;
    try { list = check(app.p); } catch (e) { console.warn(e); return []; }
    let sNew = [];
    try {
      // tik kai šiame žingsnyje pasikeitė aukštai ar laiptai (pridėtas aukštas / rūsys, įdėti ar ištrinti laiptai) – ne braižant kambarius
      const si = stairIssues(app.p), sk = new Set(si.map((x) => x.key)), sig = stairSig(app.p);
      if (stairKnown && stairKnown.id === app.p.id && stairKnown.sig !== sig) sNew = si.filter((x) => !stairKnown.keys.has(x.key));
      stairKnown = { id: app.p.id, keys: sk, sig };
    } catch (e) { console.warn('laiptai', e); }
    const keys = new Set(list.map((i) => i.key));
    let fresh = prev && prevId === app.p.id ? list.filter((i) => !prev.has(i.key)) : [];
    fresh = groupHouse(app.p, fresh).sort((a, b) => (a.code === 'apart') - (b.code === 'apart')); // „atskirtas“ – po svarbesnių (sklypas, dydis, ore)
    prev = keys; prevId = app.p.id;
    if (enforced.length && app.toast) { // griežta riba: jau sumažinta – pranešimas ir „Padalinti“
      const e = enforced[0], n = Math.max(2, Math.ceil(e.a / (e.max * 0.98)));
      const list = enforced.slice();
      enforced = [];
      app.toast(tr('„{n}“ buvo {a} m² – sumažintas iki {m} m² (didžiausias kambarys; garažas – iki {g} m²).', { n: e.name, a: fmt(e.a / 1e4, 0), m: e.max / 1e4, g: LIM.garageMax / 1e4 }), n === 2 ? tr('Padalinti į du') : tr('Padalinti į {k}', { k: n }), () => {
        let k = 0;
        list.forEach((x) => { try { if (splitEnforced(app.p, x)) k++; } catch (er) { console.warn(er); } });
        if (k) app.commit(); else app.toast(tr('Padalinti nepavyko – nubraižykite kelis kambarius.'));
      });
      return fresh;
    }
    const st = siteStops;
    siteStops = [];
    if (openStops.length && app.toast) { const m = openStops[0]; openStops = []; if (!fresh.length && !st.length) { app.toast(m, tr('Gerai'), () => {}); return fresh; } }
    const stopMsg = st.length ? (st[0].how === 'move' ? tr('„{n}“ perkeltas į sklypą – toliau sklypo riba.', { n: st[0].name }) : tr('„{n}“ sustabdytas ties sklypo riba – už sklypo statyti negalima.', { n: st[0].name })) + ' ' : '';
    if (stopMsg && !fresh.length && app.toast) { app.toast(stopMsg.trim(), tr('Gerai'), () => {}); return fresh; }
    if (fresh.length && app.toast) {
      const more = fresh.length > 1 ? ' ' + tr('(ir dar {k})', { k: fresh.length - 1 }) : '';
      app.toast(stopMsg + fresh[0].msg + more, tr('Pataisyti'), () => {
        let n = 0;
        fresh.forEach((i) => { try { if (fix(app.p, i)) n++; } catch (e) { console.warn(e); } });
        if (n) app.commit();
        else app.toast(tr('Automatiškai pataisyti nepavyko – pakeiskite formą ar padėtį ranka.'));
      });
    } else if (sNew.length && app.toast) stairToast(app, sNew[0]);
    return fresh;
  }
  /* ---------- 4b. Laiptai (kritikas A6, A7) ----------
     Aukštas su patalpomis, į kurį nėra laiptų – „… nepasiekiamas – nėra laiptų“ ir „Pridėti laiptus“ (N.autoStair);
     laiptai viršutiniame aukšte, virš kurio nieko nėra (ir stogas ne terasa) – „Laiptai veda į niekur“ ir „Pridėti aukštą“.
     Rodoma vieną kartą (kai atsiranda); normų skiltyje klaida „Aukštas nepasiekiamas“ lieka, kol laiptų nėra. */
  let stairKnown = null;
  function stairIssues(p) {
    const out = [];
    if (!p || !Array.isArray(p.levels) || !Array.isArray(p.rooms)) return out;
    const lv = p.levels.map((l) => l.idx), has = (li) => p.rooms.some((r) => r && r.level === li && !isOut(r) && Array.isArray(r.pts) && r.pts.length >= 3);
    const stairs = (p.items || []).filter((it) => it && N.ITEMS && (N.ITEMS[it.cat] || {}).stairs);
    lv.forEach((a) => { if (lv.includes(a + 1) && has(a) && has(a + 1) && !stairs.some((s) => (s.level || 0) === a)) out.push({ key: 'nostair:' + a, kind: 'nostair', a }); });
    const rt = (N.ROOF_TYPES && p.roof && N.ROOF_TYPES[p.roof.type]) || {}, terr = rt.terrace || (p.roof && p.roof.exposed === 'terrace');
    if (!terr) stairs.forEach((s) => { const li = s.level || 0; if (!lv.includes(li + 1)) out.push({ key: 'nowhere:' + s.id, kind: 'nowhere', id: s.id, a: li }); });
    return out;
  }
  const stairSig = (p) => (p.levels || []).map((l) => l.idx).join(',') + '|' + (p.items || []).filter((it) => it && N.ITEMS && (N.ITEMS[it.cat] || {}).stairs).map((it) => it.id + '@' + (it.level || 0)).join(',');
  function stairToast(app, s) {
    const p = app.p, ln = (li) => (N.levelName ? N.levelName(li) : String(li));
    if (s.kind === 'nostair') {
      const un = s.a >= 0 ? s.a + 1 : s.a, it = N.autoStair ? N.autoStair(p, s.a) : null;
      const msg = tr('{l} nepasiekiamas – nėra laiptų.', { l: ln(un) });
      if (it) return app.toast(msg, tr('Pridėti laiptus'), () => { const q = N.autoStair(app.p, s.a); if (!q) return; app.p.items.push(q); app.commit(); });
      return app.toast(msg + ' ' + tr('Nubraižykite holą ar koridorių ({l}) ir įdėkite laiptus: „Baldai“ → „Laiptai“.', { l: ln(s.a).toLowerCase() }));
    }
    return app.toast(tr('Laiptai veda į niekur – virš „{l}“ nėra aukšto.', { l: ln(s.a) }), tr('Pridėti aukštą'), () => { if (app.addLevel) app.addLevel(true); });
  }
  /** Daug namo patalpų už sklypo (pvz. sumažinus sklypą) – viena problema „namas“, taisoma vienu poslinkiu, ne kiekviena patalpa atskirai. */
  function groupHouse(p, list) {
    const out = list.filter((i) => i.code === 'site' && i.kind === 'room' && (p.rooms.find((r) => r.id === i.id) || {}).type && !isOut(p.rooms.find((r) => r.id === i.id)));
    const nIn = p.rooms.filter((r) => !isOut(r)).length;
    if (out.length < 2 || out.length < nIn / 2) return list;
    const ids = new Set(out.map((i) => i.key));
    return [{ kind: 'house', id: 'house', code: 'site', key: 'house', msg: tr('Namas išeina už sklypo ribų.') }].concat(list.filter((i) => !ids.has(i.key)));
  }
  /** Po įkėlimo / atšaukimo – esamos problemos tampa „žinomos“ (nerodomos iš naujo). */
  function remember(p) { try { prev = new Set(check(p).map((i) => i.key)); prevId = p && p.id; } catch (e) { prev = null; } takeSnap(p); try { stairKnown = { id: p && p.id, keys: new Set(stairIssues(p).map((x) => x.key)), sig: stairSig(p) }; } catch (e) { stairKnown = null; } }

  N.Apsaugos = { stairIssues, stairToast, LIM, sanitize, check, fix, afterCommit, remember, selfCross, fixLabel, enforce, splitN, detached, attach, inSite, sideRange, whyText, shapeInfo, shapeBad, sitePoly };
})();
