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

  const LIM = { roomMin: 1e4, roomMinSmall: 0.25e4, roomWarn: 150e4, garageWarn: 250e4, roomMax: 1000e4, garageMax: 1000e4, outMin: 0.25e4, cantilever: 150, cantileverMax: 400, siteTol: 1, ratio: 8, corLen: 2500, sideMin: 60, overhang: 150, slabMin: 15, slabMax: 60 };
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
  /** Kritika 31 (L17, fuzz lubos-40): saugiklio pataisymai, kuriuos verta paaiškinti (rodomi po commit). */
  let sanNotes = { p: null, list: [] };
  const note = (p, text) => { if (sanNotes.p !== p) sanNotes = { p, list: [] }; if (!sanNotes.list.some((x) => x.text === text)) sanNotes.list.push({ text }); };
  function sanitize(p) {
    if (!p || typeof p !== 'object') return 0;
    let n = 0;
    if (Array.isArray(p.levels)) {
      const seen = new Set();
      p.levels = p.levels.filter((l) => {
        if (!l || !num(l.idx) || seen.has(l.idx)) { n++; return false; }
        seen.add(l.idx);
        const h = posOr(l.height, l.idx < 0 ? 250 : 270, 100, 1000), s = posOr(l.slab, 30, 0, 200);
        if (h !== l.height) { if (num(l.height)) note(p, tr('Aukšto aukštis {a} m negalimas (leidžiama {b}–{c} m) – grąžintas {d} m.', { a: fmt(l.height / 100, 2), b: 1, c: 10, d: fmt(h / 100, 1) })); l.height = h; n++; }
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
        if (c.length < 3 || G().absArea(c) < 1) { n++; if (c.length >= 3) note(p, tr('Kambarys be ploto (jo sienos susikerta ar sutampa) pašalintas.')); return false; }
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
  /* Aruodo testas (kritikas 31, 4): techninė patalpa, sandėliukas, drabužinė, WC, skalbykla – nuo 1 m² (katilinės niša, sandėliukas po laiptais); kiti kambariai – nuo 2 m². */
  const SMALL_TYPES = { tech: 1, storage: 1, wardrobe: 1, wc: 1, laundry: 1 };
  const roomMinOf = (r) => (r && SMALL_TYPES[typeof r === 'string' ? r : r.type] ? LIM.roomMinSmall : LIM.roomMin);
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
    // vidaus tinklelis (G.bbox grąžina x0 / y0 – anksčiau bb.x buvo undefined ir vidaus taškų nebuvo: du sutampantys kambariai „nesidengė“)
    for (let x = bb.x0 + step / 2; x < bb.x1; x += step) for (let y = bb.y0 + step / 2; y < bb.y1; y += step) if (G().inPoly([x, y], pts)) o.push([x, y]);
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
  /** Dviejų daugiakampių persidengimo plotas (cm², atrankos tinkleliu). */
  function stackArea(A, B) {
    const a = G().bbox(A), b = G().bbox(B), x0 = Math.max(a.x0, b.x0), x1 = Math.min(a.x1, b.x1), y0 = Math.max(a.y0, b.y0), y1 = Math.min(a.y1, b.y1);
    if (x1 - x0 < 5 || y1 - y0 < 5) return 0;
    const st = Math.max(5, Math.min(x1 - x0, y1 - y0) / 16); let n = 0;
    for (let x = x0 + st / 2; x < x1; x += st) for (let y = y0 + st / 2; y < y1; y += st) if (G().inPoly([x, y], A) && G().inPoly([x, y], B)) n++;
    return n * st * st;
  }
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
        const max = isGarage(r) ? LIM.garageWarn : LIM.roomWarn, sp = N.ROOM_TYPES && N.ROOM_TYPES[r.type] && N.ROOM_TYPES[r.type].space; // Aruodas (31–36): virš 150 m² – tik įspėjimas, riba – techninis 1 000 m² saugiklis // E13: tuštuma / pastogė – be ploto ribų
        if (sp) { /* tuštuma (antresolė) ir neįrengta pastogė gali būti bet kokio dydžio */ }
        else if (A > max + 1) out.push(Object.assign({ code: 'big', lim: max, msg: tr('„{n}“ labai didelis – {a} m² (įprastai kambarys iki {m} m², garažas – iki {g} m²). Patikrinkite, ar nereikia jo padalyti.', { n: nm, a: fmt(A / 1e4, 0), m: LIM.roomWarn / 1e4, g: LIM.garageWarn / 1e4 }) }, base));
        else if (A < roomMinOf(r) - 1) out.push(Object.assign({ code: 'small', lim: roomMinOf(r), msg: tr('„{n}“ labai mažas – {a} m². Mažiausias kambarys – {m} m².', { n: nm, a: fmt(A / 1e4, 1), m: roomMinOf(r) / 1e4 }) }, base));
        // kritikas b5a1 (1): kambarys uždėtas ant kito to paties aukšto kambario – persidengti negali; „Pataisyti“ perstumia šalia
        const ov = overlapWith(p, r);
        if (ov && mover(p, r, ov) === r) out.push(Object.assign({ code: 'overlap', msg: tr('„{n}“ uždėtas ant „{m}“ – kambariai negali persidengti. „Pataisyti“ perstums jį šalia.', { n: nm, m: rName(ov) }) }, base));
        // kritikas 4 (3): kambarys atskirtas nuo namo (to paties aukšto) – įspėjimas, „Pataisyti“ pritraukia prie namo
        if (detached(p, r)) out.push(Object.assign({ code: 'apart', msg: tr('„{n}“ atskirtas nuo namo – nesiliečia su kitais kambariais.', { n: nm }) }, base));
        if (r.level > 0 && lvIds.has(r.level - 1)) {
          const sup = supportOf(p, r.level);
          // koordinatorius (konsolė): klaida – tik tai, ko kūrimas neleidžia (be atramos toli nuo namo); konsolė iki 4 m ir kambarys ant kolonų prie namo – ne klaida
          const oth = sameLevel(p, r).map((q) => q.pts);
          const bad = !sup.length || (floats(p, r) && !samples(r.pts).some((q) => sup.some((P) => G().inPoly(q, P))) && !oth.some((P) => nearest(r.pts, P).d <= 30));
          if (bad) out.push(Object.assign({ code: 'float', msg: tr('„{n}“ kabo ore – išeina už apatinio aukšto sienų (leidžiama iškišti iki {c} m).', { n: nm, c: fmt(LIM.cantileverMax / 100, 0) }) }, base));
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
    // Aruodo testas (kritikas 31, 10): dvi to paties tipo lauko zonos viena ant kitos (terasa ant terasos, trinkelės ant trinkelių) – įspėjimas
    try {
      const outs = p.rooms.filter((r) => r && Array.isArray(r.pts) && r.pts.length >= 3 && isOut(r));
      outs.forEach((r, i) => {
        for (let j = 0; j < i; j++) {
          const q = outs[j]; if (q.type !== r.type || r.link || q.link) continue; // garažo jungties įvažiavimas (core/site.js, link) – sujungiamas su įvažiavimu, ne dubliuojamas
          const a = stackArea(r.pts, q.pts);
          if (a > 0.5e4) { out.push({ kind: 'room', id: r.id, code: 'stack', msg: tr('„{n}“ uždėta ant „{m}“ – {a} m² dengiasi ir būtų skaičiuojama du kartus. „Pataisyti“ perstums ją šalia.', { n: rName(r), m: rName(q), a: fmt(a / 1e4, 1) }) }); break; }
        }
      });
    } catch (e) { console.warn('lauko zonų persidengimas', e); }
    // Aruodo testas (1): šlaite garažo vartai pakibę virš žemės ar įkasti – aiškus įspėjimas; „Pataisyti“ – garažo grindys pagal žemę prie vartų
    try {
      garageDoorGaps(p).forEach((x) => {
        if (x.flat || (x.gap <= 90 && x.gap >= -25)) return; // iki ~85 cm – nuovaža prie vartų (N.Core.facade.garageRamps, ≤ 12 %, iki 7 m)
        const d = fmt(Math.abs(x.gap), 0);
        out.push({ kind: 'garage', id: x.o.id, code: 'gap', gap: x.gap, msg: x.gap > 0 ? tr('Garažo vartai {d} cm virš žemės (šlaitas) – nuovaža būtų per stati (daugiau kaip 12 %). Galima nuleisti garažo grindis iki žemės arba pakelti žemę prie vartų.', { d }) : tr('Garažo vartai {d} cm žemiau žemės (šlaitas) – vartai įkasti. Galima pakelti garažo grindis iki žemės arba nukasti žemę prie vartų.', { d }) });
      });
    } catch (e) { console.warn('garažo vartai', e); }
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
    if (iss.kind === 'garage') { // garažo grindys – 5 cm virš žemės prie vartų (ribos – N.Arch.floorOff)
      const x = garageDoorGaps(p).find((q) => q.o.id === iss.id);
      if (!x || !N.Arch) return false;
      x.r.floorOff = Math.round(x.ground + 5);
      const c = N.Arch.floorOff(p, x.r);
      if (c) x.r.floorOff = c; else delete x.r.floorOff;
      return c !== x.fo;
    }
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
      if (iss.code === 'big' && splitEnforced(p, { id: r.id, a: A, max: iss.lim, orig: r.pts.map((v) => [v[0], v[1]]) })) return true; // savininkas 2026-12-23: per didelis – „Pataisyti“ padalina (ne sumažina)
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
    if (iss.code === 'stack') { // lauko zona perstumiama šalia to paties tipo zonų (liečiasi kraštu): ne ant namo, sklype
      const others = p.rooms.filter((q) => q !== r && q && Array.isArray(q.pts) && q.pts.length >= 3 && isOut(q) && q.type === r.type).map((q) => q.pts);
      const house = p.rooms.filter((q) => q && Array.isArray(q.pts) && q.pts.length >= 3 && !isOut(q) && (q.level || 0) === 0).map((q) => q.pts), site = sitePoly(p), rb = G().bbox(r.pts);
      const okAt = (dx, dy) => { const P = shift(r.pts, dx, dy); return !others.some((Q) => stackArea(P, Q) > 100) && !house.some((Q) => stackArea(P, Q) > 100) && (!site || P.every((q) => inAny(q, [site], LIM.siteTol))); };
      const cand = [];
      others.concat(house).forEach((Q) => { const qb = G().bbox(Q); cand.push([qb.x1 - rb.x0, 0], [qb.x0 - rb.x1, 0], [0, qb.y1 - rb.y0], [0, qb.y0 - rb.y1]); });
      cand.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
      const sh = cand.find((c) => okAt(c[0], c[1]));
      if (!sh) return false;
      r.pts = shift(r.pts, Math.round(sh[0]), Math.round(sh[1]));
      return true;
    }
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
    roomMsgs = [];
    try { freshOf(p).forEach((r) => sizeNew(p, r)); } catch (e) { console.warn('naujo kambario dydis', e); }
    try { enforceSite(p); } catch (e) { console.warn('sklypo riba', e); siteStops = []; }
    try { enforceRooms(app); } catch (e) { console.warn('kambariai', e); roomMsgs = []; }
    try { enforceGone(p); } catch (e) { console.warn('ištrinto kambario daiktai', e); }
    try { enforceGarageFloor(p); } catch (e) { console.warn('garažo grindys', e); }
    if (enforced.length || JSON.stringify(p.rooms.map((r) => r && r.pts)) !== r0) p._rev = (p._rev || 0) + 1; // geometrija pakeista po _rev++ – atmintinės iš naujo
    try { enforceOpenings(p); } catch (e) { console.warn('angos', e); openStops = []; }
    try { const k = N.Party && N.Party.enforce ? N.Party.enforce(p) : 0; if (k) roomMsgs.push({ text: tr('Bendroje sienoje su kaimynu langų ir durų būti negali – nepadėta: {n}.', { n: k }) }); } catch (e) { console.warn('bendra siena', e); }
    try { enforceStairs(p); } catch (e) { console.warn('laiptai', e); stairMsgs = []; }
    try { enforceRamps(p); } catch (e) { console.warn('nuovaža', e); }
    try { enforceItems(p); } catch (e) { console.warn('baldai', e); }
    try { enforceRoof(p); } catch (e) { console.warn('stogas', e); }
    try { enforceAccess(p); } catch (e) { console.warn('pasiekiamumas', e); }
    try { enforceAbsurd(p); } catch (e) { console.warn('absurdai', e); }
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
    // e1228 (kritikas b5a1 2): dalijama ten, kur kambarys DABAR matomas. Po sumažinimo jis galėjo būti perstumtas (nuo namo, į sklypą) – nubraižytoje
    // vietoje dalys atsidurdavo ant namo ir būdavo išsklaidomos. Nubraižytas dydis grąžinamas tik jei ten telpa (sklype, ant nieko neužlipa).
    const site = sitePoly(p), others = isOut(r) ? [] : sameLevel(p, r).map((q) => q.pts), c0 = G().centroid(e.orig), c1 = G().centroid(r.pts);
    const full = shift(e.orig, Math.round(c1[0] - c0[0]), Math.round(c1[1] - c0[1]));
    const fits = [e.orig, full].find((P) => inSite(p, P, site) && samples(P).every(freeOf(others)) && !others.some((Q) => samples(Q).some((q) => G().inPoly(q, P) && edgeDist(q, P) > 1)) && nearest(P, r.pts).d < 1 && G().inPoly(c1, P));
    const parts = splitN(fits || r.pts, n);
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
    const RM = new Map();
    (p.ramps || []).forEach((r) => { if (r && r.id != null) RM.set(r.id, JSON.stringify(r)); });
    const T = new Map(), LV = new Map(), RL = new Map();
    p.rooms.forEach((r) => { if (r && r.id != null) { T.set(r.id, r.type); RL.set(r.id, { level: r.level || 0, name: rName(r) }); } });
    (p.levels || []).forEach((l) => { if (l && num(l.idx)) LV.set(l.idx, l.slab); });
    snap = { id: p.id, R, O, I, RM, T, LV, RL, OH: p.roof && typeof p.roof === 'object' ? p.roof.overhang : undefined, F: null, OV: null };
    try { if (!heavy(p)) { snap.F = floatIds(p); snap.OV = overIds(p); } } catch (e) { console.warn('atrama', e); }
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
      // Aruodas (13): sklypas – paprastas stačiakampis (ne kadastro riba), visas namas į jį telpa, o naujas kambarys išsikiša ≤ 1 m – slenkamas SKLYPAS, ne nubraižytas kambarys (toliau – K1: kambarys perkeliamas)
      if (!(N.siteIsPoly && N.siteIsPoly(p)) && p.site && !p.site.fixed) {
        const pts = [];
        p.rooms.forEach((q) => { if (q && Array.isArray(q.pts)) q.pts.forEach((v) => pts.push(v)); });
        (p.items || []).forEach((o) => { if (o && num(o.x) && num(o.y)) pts.push([o.x, o.y]); });
        const hb = G().bbox(pts), sb = G().bbox(site);
        if (hb.w <= sb.w && hb.h <= sb.h) {
          const dx = hb.x0 < sb.x0 ? hb.x0 - sb.x0 : hb.x1 > sb.x1 ? hb.x1 - sb.x1 : 0, dy = hb.y0 < sb.y0 ? hb.y0 - sb.y0 : hb.y1 > sb.y1 ? hb.y1 - sb.y1 : 0;
          const ov = Math.max(Math.abs(dx), Math.abs(dy)), touch = sameLevel(p, r).some((q) => nearest(r.pts, q.pts).d <= 30); // naujas 38: oficina prie namo – už sklypo 4,5 m
          if ((dx || dy) && (ov <= 100 || (touch && ov <= 800))) { p.site.x = Math.round(sb.x0 + dx); p.site.y = Math.round(sb.y0 + dy); siteStops.push({ id: r.id, name: rName(r), how: 'site' }); return; }
        }
      }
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
      // kritika 31 (fuzz durys-5m): anga platesnė už sieną – sumažinama iki sienos ilgio (be 10 cm iš abiejų pusių), per trumpa siena – nepadedama
      if (num(o.w) && num(x.L) && o.w > x.L - 20) {
        const dr0 = o.kind === 'door', w2 = Math.floor((x.L - 20) / 5) * 5;
        if (w2 < (dr0 ? 60 : 30)) { kill.add(o); openStops.push(dr0 ? tr('Durys nepadėtos – siena per trumpa.') : tr('Langas nepadėtas – siena per trumpa.')); n++; return; }
        openStops.push(tr('{k} per plati šiai sienai ({a} m) – sumažinta iki {b} m.', { k: dr0 ? tr('Anga durims') : tr('Anga langui'), a: fmt(o.w / 100, 2), b: fmt(w2 / 100, 2) }));
        o.w = w2; n++; p._rev = (p._rev || 0) + 1;
        const fr0 = N.openingFrame ? N.openingFrame(Object.assign({}, x, { along: Math.min(Math.max(x.along, w2 / 2 + 10), x.L - w2 / 2 - 10) })) : null;
        if (fr0 && ok(fr0.c[0]) && ok(fr0.c[1])) { o.x = Math.round(fr0.c[0]); o.y = Math.round(fr0.c[1]); }
      }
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
  /* ---------- 3d. Nauji ir pakeisti kambariai: dydis, atrama, persidengimas (kritika 31: L2, L4, L6, L5) ----------
     Naujas kambarys (ne daugiau kaip 3 vienu žingsniu – generatorius, šablonas, aukšto kopija neliečiami):
       < 2 m² (lauko zona < 0,25 m²) – nesukuriamas; kraštinė > 20 m – sutrumpinama; uždėtas ant kito to paties aukšto kambario –
       perstumiamas šalia (artimiausia laisva vieta sklype); viršutinio aukšto – perkeliamas virš apatinio aukšto (konsolė ≤ 1,5 m),
       jei negalima – nesukuriamas. Pakeistas (tempiamas, perkeliamas) kambarys sustabdomas ten, kur dar nebuvo naujo persidengimo
       ir nė vienas viršutinio aukšto kambarys neliko be atramos. Ištrynus apatinį kambarį, ant kurio stovi viršutinis, –
       trynimas grąžinamas ir klausiama, ar trinti abu (mygtukas „Ištrinti abu“). Esamos (seno projekto) problemos – tik įspėjimai. */
  let roomMsgs = [];
  const isSpace = (r) => !!(N.ROOM_TYPES && N.ROOM_TYPES[r.type] && N.ROOM_TYPES[r.type].space);
  const lvExists = (p, li) => (p.levels || []).some((l) => l.idx === li);
  const okRoom = (r) => r && Array.isArray(r.pts) && r.pts.length >= 3;
  /** Viršutinio aukšto kambarys be atramos (išeina už apatinio aukšto patalpų daugiau kaip 1,5 m arba apačioje patalpų nėra). */
  function floats(p, r, T0) {
    if (!okRoom(r) || isOut(r) || !(r.level > 0) || !lvExists(p, r.level - 1)) return false;
    const sup = supportOf(p, r.level), T = T0 || LIM.cantileverMax; // Aruodas (06): konsolė iki 4 m – automatiškai nestumiama (> 1,5 m – tik įspėjimas check())
    if (!sup.length) return true;
    const sb = sup.map((P) => { const b = G().bbox(P); return [b.x0 - T, b.y0 - T, b.x1 + T, b.y1 + T]; }); // greitis: tik daugiakampiai, kurių rėmas apima tašką
    return samples(r.pts).some((q) => !sup.some((P, i) => { const b = sb[i]; return q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3] && (G().inPoly(q, P) || edgeDist(q, P) <= T); }));
  }
  /** Sudėtingas projektas (daug kambarių ar viršūnių) – pakeitimų atrama / persidengimas netikrinami (tik įspėjimai), kad redagavimas nestrigtų. */
  const heavy = (p) => p.rooms.length > 60 || p.rooms.reduce((s, r) => s + ((r && r.pts && r.pts.length) || 0), 0) > 1200 || p.rooms.some((r) => r && r.pts && r.pts.length > 80);
  const floatIds = (p) => new Set(p.rooms.filter((r) => floats(p, r)).map((r) => r.id));
  const overIds = (p) => new Set(p.rooms.filter((r) => okRoom(r) && !isOut(r) && overlapWith(p, r)).map((r) => r.id));
  /** Ar taškas laisvas: ne kitos to paties aukšto patalpos viduje (bendras kraštas – leidžiamas). */
  const freeOf = (others) => (q) => !others.some((P) => G().inPoly(q, P) && edgeDist(q, P) > 1);
  /** Artimiausias poslinkis (5 cm tikslumu), kuriuo visi taškai tenkina okFn; po paieškos priartinama atgal, kol dar tinka.
      Ribotas darbas: ≤ 32 žiedai ir ≤ 120 ms (chaoso testas – sudėtingi daugiakampiai); nepavyko – null (lieka įspėjimas). */
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  function nearShift(pts, okFn, size, budget) {
    const t0 = now(), lim = budget || 120, all = samples(pts);
    const smp = all.length > 160 ? all.filter((q, i) => i % Math.ceil(all.length / 160) === 0) : all; // ribotas darbas
    let out = false;
    const fits = (dx, dy) => smp.every((q) => okFn([q[0] + dx, q[1] + dy]));
    if (fits(0, 0)) return [0, 0];
    const step = Math.max(10, Math.round(size / 24 / 5) * 5);
    let sh = null;
    for (let ring = 1; ring <= 32 && !sh; ring++) {
      let best = null;
      for (let i = -ring; i <= ring; i++) for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
        const d2 = i * i + j * j;
        if (best && d2 >= best.d2) continue;
        if (now() - t0 > lim) { out = true; break; }
        if (fits(i * step, j * step)) best = { dx: i * step, dy: j * step, d2 };
      }
      if (best) sh = [best.dx, best.dy];
      else if (out || now() - t0 > lim) return null;
    }
    if (!sh) return null;
    let lo = 0, hi = 1; // lo – netinka (pradžia), hi – tinka
    for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; if (fits(sh[0] * m, sh[1] * m)) hi = m; else lo = m; }
    for (const r5 of [5, 1]) {
      const d = [Math.round((sh[0] * hi) / r5) * r5, Math.round((sh[1] * hi) / r5) * r5];
      if (fits(d[0], d[1])) return d;
    }
    return sh;
  }
  /** Naujų kambarių dydis (prieš sklypo ribą – kad sutrumpintas tilptų į sklypą): < 2 m² – nesukuriamas, per ilgas – sutrumpinamas. */
  function sizeNew(p, r) {
    const nm = rName(r), A = G().absArea(r.pts), drop = (msg) => { p.rooms = p.rooms.filter((x) => x !== r); roomMsgs.push({ text: msg }); };
    if (isGarage(r) && r.level >= 1) return drop(tr('„{n}“ nesukurtas – garažas statomas tik 1 aukšte ar rūsyje (su nuovaža), aukščiau automobilis neįvažiuotų.', { n: nm }));
    if (isOut(r)) { if (A < LIM.outMin - 1) drop(tr('Lauko zona per maža – {a} m², todėl nesukurta.', { a: fmt(A / 1e4, 2) })); return; }
    if (!isSpace(r) && A < roomMinOf(r) - 1) return drop(tr('Kambarys per mažas – {a} m², todėl nesukurtas. Mažiausias kambarys – {m} m².', { a: fmt(A / 1e4, 2), m: roomMinOf(r) / 1e4 }));
    if (!isSpace(r)) {
      const bb = G().bbox(r.pts), c = G().centroid(r.pts);
      // koridorius / holas – iki 20 m; kiti – kraštinių santykis iki 8 : 1 (kaip keičiant dydį, 3c)
      const Lx = Math.max(bb.w, bb.h), Sx = Math.max(1, Math.min(bb.w, bb.h)), maxL = longType(r) ? LIM.corLen : Math.max(Sx * LIM.ratio, 300);
      if (Lx > maxL + 1) {
        const ax = bb.w >= bb.h ? 0 : 1, k = maxL / Lx;
        r.pts = r.pts.map((v) => { const o = v.slice(); o[ax] = Math.round(c[ax] + (v[ax] - c[ax]) * k); return o; });
        roomMsgs.push({ text: longType(r) ? tr('„{n}“ sutrumpintas iki {c} m – ilgesnio koridoriaus ar holo statyti negalima.', { n: nm, c: LIM.corLen / 100 }) : tr('„{n}“ sutrumpintas iki {c} m – kraštinių santykis ne daugiau kaip {k} : 1.', { n: nm, c: fmt(maxL / 100, 1), k: LIM.ratio }) });
      }
    }
  }
  const freshOf = (p) => { const S = snap && snap.id === p.id ? snap.R : null; if (!S) return []; const f = p.rooms.filter((r) => okRoom(r) && !S.has(r.id)); return f.length <= 3 ? f : []; };
  function newRoom(p, r, site) {
    const nm = rName(r), drop = (msg) => { p.rooms = p.rooms.filter((x) => x !== r); roomMsgs.push({ text: msg }); };
    if (isOut(r)) return;
    const others = sameLevel(p, r).map((q) => q.pts), inS = (q) => !site || inAny(q, [site], 0);
    const sup = r.level > 0 && lvExists(p, r.level - 1) ? supportOf(p, r.level) : null;
    if (sup) {
      if (!sup.length) return drop(tr('„{n}“ nesukurtas – apatiniame aukšte dar nėra kambarių, o kambarys negali kabėti ore.', { n: nm }));
      if (floats(p, r) && !samples(r.pts).some((q) => sup.some((P) => G().inPoly(q, P))) && !others.some((P) => nearest(r.pts, P).d <= 30)) {
        // visiškai virš nieko ir nesiliečia su to aukšto kambariais (toli nuo namo) – kaip anksčiau: pritraukiama / perkeliama virš apatinio aukšto
        const fb = G().bbox(sup.flat()), bb = G().bbox(r.pts);
        if (bb.w > fb.w + 2 * LIM.cantilever || bb.h > fb.h + 2 * LIM.cantilever) return drop(tr('„{n}“ nesukurtas – didesnis už apatinį aukštą, o kambarys negali kabėti ore.', { n: nm }));
        const keep = r.pts;
        if (!sup.some((P) => nearest(r.pts, P).d < 50)) attach(p, r, sup);
        const okFn = (q) => inAny(q, sup, LIM.cantilever - 5) && freeOf(others)(q) && inS(q);
        const sh = nearShift(r.pts, okFn, Math.max(fb.w, fb.h));
        if (!sh) { r.pts = keep; return drop(tr('„{n}“ nesukurtas – virš apatinio aukšto jam nėra vietos, o kambarys negali kabėti ore.', { n: nm })); }
        r.pts = shift(r.pts, sh[0], sh[1]);
        roomMsgs.push({ text: tr('„{n}“ perkeltas virš apatinio aukšto – kambarys be atramos kabėtų ore (iškišti leidžiama iki {c} m).', { n: nm, c: fmt(LIM.cantilever / 100, 1) }) });
        return;
      }
      if (floats(p, r)) { // Aruodas (31–36): dalis kambario remiasi į apatinį aukštą, kita – ant kolonų (iškišta > 4 m) – paliekamas ten, kur nubraižytas, tik paaiškinimas
        roomMsgs.push({ text: tr('„{n}“ stovi ant kolonų (iškištas daugiau nei {c} m) – paliktas, reikės kolonų ir sijų (konstruktoriaus sprendimas).', { n: nm, c: fmt(LIM.cantileverMax / 100, 0) }) });
        return;
      }
      if (floats(p, r, LIM.cantilever)) roomMsgs.push({ text: tr('„{n}“ iškištas daugiau nei {c} m (konsolė) – paliktas, bet reikia konstruktoriaus sprendimo (sijos, gembės).', { n: nm, c: fmt(LIM.cantilever / 100, 1) }) }); // Aruodas (06): ne stumiama, tik paaiškinimas
    }
    const ov = overlapWith(p, r);
    if (ov) {
      const bb = G().bbox(r.pts), okFn = (q) => freeOf(others)(q) && inS(q) && (!sup || inAny(q, sup, LIM.cantilever - 5));
      const sh = nearShift(r.pts, okFn, Math.max(bb.w, bb.h) * 2);
      if (sh) { r.pts = shift(r.pts, sh[0], sh[1]); roomMsgs.push({ text: tr('„{n}“ perstumtas šalia „{m}“ – kambariai negali persidengti.', { n: nm, m: rName(ov) }) }); }
    }
  }
  /** Kambariai, kurie liktų be atramos, ištrynus „gone“ (apatinio aukšto patalpas). */
  function dependents(p, gone) {
    const ids = new Set(gone.map((r) => r.id)), q = Object.assign({}, p, { rooms: p.rooms.filter((r) => !ids.has(r.id)) });
    const before = floatIds(p);
    return q.rooms.filter((r) => !before.has(r.id) && floats(q, r));
  }
  function enforceRooms(app) {
    const p = app.p;
    if (!snap || snap.id !== p.id || !Array.isArray(p.rooms)) return roomMsgs;
    const S = snap.R, site = sitePoly(p);
    const fresh = p.rooms.filter((r) => okRoom(r) && !S.has(r.id));
    if (fresh.length && fresh.length <= 3) fresh.forEach((r) => { try { newRoom(p, r, site); } catch (e) { console.warn('naujas kambarys', e); } });
    const freshIds = new Set(fresh.map((r) => r.id));
    // ištrinti apatiniai kambariai, ant kurių stovėjo viršutiniai – trynimas grąžinamas, klausiama
    const ids = new Set(p.rooms.map((r) => r && r.id)), goneIds = [...S.keys()].filter((id) => !ids.has(id));
    if (goneIds.length && snap.F) {
      const nowF = floatIds(p), newF = [...nowF].filter((id) => !snap.F.has(id) && !freshIds.has(id));
      if (newF.length && app.hist && app.hist.last) {
        let old = null;
        try { old = JSON.parse(app.hist.last); } catch (e) { old = null; }
        if (old && Array.isArray(old.rooms)) {
          const back = old.rooms.filter((r) => r && goneIds.includes(r.id) && !isOut(r));
          const levels = new Set(newF.map((id) => (p.rooms.find((r) => r.id === id) || {}).level - 1));
          const rb = back.filter((r) => levels.has(r.level));
          if (rb.length) {
            const oIds = new Set((p.openings || []).map((o) => o.id)), iIds = new Set((p.items || []).map((o) => o.id)), near = (x, r) => x && x.level === r.level && num(x.x) && num(x.y) && (G().inPoly([x.x, x.y], r.pts) || edgeDist([x.x, x.y], r.pts) < 25);
            rb.forEach((r) => {
              p.rooms.push(r);
              (old.openings || []).forEach((o) => { if (o && !oIds.has(o.id) && near(o, r)) { p.openings.push(o); oIds.add(o.id); } });
              (old.items || []).forEach((o) => { if (o && !iIds.has(o.id) && near(o, r)) { p.items.push(o); iIds.add(o.id); } });
            });
            const up = newF.map((id) => p.rooms.find((r) => r.id === id)).filter(Boolean);
            const gone = rb.map((r) => r.id), upIds = up.map((r) => r.id);
            roomMsgs.push({
              text: tr('„{n}“ neištrintas – ant jo stovi „{m}“ ({l}). Ištrinti ir jį?', { n: rName(rb[0]), m: up.map(rName).slice(0, 3).join('“, „'), l: N.levelName ? N.levelName(up[0].level).toLowerCase() : '' }),
              btn: tr('Ištrinti abu'),
              fn: () => { const P = app.p, kill = new Set(gone.concat(upIds)); P.rooms = P.rooms.filter((r) => !kill.has(r.id)); app.sel = null; app.commit(); },
            });
          }
        }
      }
    }
    // pakeisti kambariai: sustabdoma ten, kur dar nėra naujo persidengimo ir kabančio kambario
    const changed = p.rooms.filter((r) => okRoom(r) && S.has(r.id) && !samePts(S.get(r.id), r.pts));
    if (changed.length && snap.F && snap.OV) {
      const chIds = new Set(changed.map((r) => r.id));
      const badNow = () => {
        const f = [...floatIds(p)].some((id) => !snap.F.has(id) && !freshIds.has(id));
        if (f) return 'float';
        return changed.some((r) => !isOut(r) && !snap.OV.has(r.id) && (() => { const q = overlapWith(p, r); return q && !freshIds.has(q.id) && (!chIds.has(q.id) || !snap.OV.has(q.id)); })()) ? 'overlap' : null;
      };
      const why = badNow();
      if (why) {
        const cur = new Map(changed.map((r) => [r.id, r.pts]));
        const same = changed.every((r) => S.get(r.id).length === r.pts.length);
        const at = (r, t) => { const a = S.get(r.id); return cur.get(r.id).map((v, i) => [Math.round(a[i][0] + (v[0] - a[i][0]) * t), Math.round(a[i][1] + (v[1] - a[i][1]) * t)]); };
        let lo = 0;
        if (same) {
          let hi = 1;
          const t0 = now();
          for (let k = 0; k < 14 && now() - t0 < 250; k++) { const m = (lo + hi) / 2; changed.forEach((r) => (r.pts = at(r, m))); if (badNow()) hi = m; else lo = m; }
          changed.forEach((r) => (r.pts = at(r, lo)));
        } else changed.forEach((r) => (r.pts = S.get(r.id).map((v) => v.slice())));
        if (badNow()) changed.forEach((r) => (r.pts = S.get(r.id).map((v) => v.slice()))); // saugiai – pradinė padėtis
        const lp = (arr, M) => (arr || []).forEach((o) => { const a = o && M.get(o.id); if (a && num(o.x) && num(o.y) && (a[0] !== o.x || a[1] !== o.y)) { o.x = Math.round(a[0] + (o.x - a[0]) * lo); o.y = Math.round(a[1] + (o.y - a[1]) * lo); } });
        lp(p.openings, snap.O); lp(p.items, snap.I);
        const nm = rName(changed[0]);
        roomMsgs.push({ text: why === 'float' ? tr('„{n}“ sustabdytas – viršutinio aukšto kambarys negali likti be atramos (iškišti leidžiama iki {c} m).', { n: nm, c: fmt(LIM.cantilever / 100, 1) }) : tr('„{n}“ sustabdytas ties kitu kambariu – kambariai negali persidengti.', { n: nm }) });
      }
    }
    return roomMsgs;
  }

  /* ---------- 3e. Laiptai (kritika 31: L3, L9) ----------
     Nauji ar perkelti laiptai: tik name (kambaryje) – pievoje nepadedami (perkelti – grąžinami); viršutiniame aukšte, virš kurio nėra
     aukšto (ir stogas ne terasa), – nepadedami, siūloma „Pridėti aukštą“. Seni (šablonai, įkelti projektai) – tik normų įspėjimas. */
  let stairMsgs = [];
  function enforceStairs(p) {
    stairMsgs = [];
    if (!snap || snap.id !== p.id || !Array.isArray(p.items) || !N.ITEMS) return stairMsgs;
    const I = snap.I, kill = new Set();
    const rt = (N.ROOF_TYPES && p.roof && N.ROOF_TYPES[p.roof.type]) || {}, terr = rt.terrace || (p.roof && p.roof.exposed === 'terrace');
    const inRoom = (it, x, y) => p.rooms.some((r) => okRoom(r) && r.level === (it.level || 0) && !isOut(r) && (G().inPoly([x, y], r.pts) || edgeDist([x, y], r.pts) <= 30)); // Aruodas: centras ant sienos tarp kambarių (pusaukščio laiptai pro angą) – name
    p.items.forEach((it) => {
      if (!it || !num(it.x) || !num(it.y) || !(N.ITEMS[it.cat] || {}).stairs) return;
      const a = I.get(it.id), moved = a && (a[0] !== it.x || a[1] !== it.y);
      if (a && !moved) return;
      const li = it.level || 0, nm = (N.ITEMS[it.cat] || {}).name || tr('Laiptai');
      if (!inRoom(it, it.x, it.y)) {
        if (moved && inRoom(it, a[0], a[1])) { it.x = a[0]; it.y = a[1]; stairMsgs.push({ text: tr('Laiptai grąžinti – juos galima statyti tik name (kambaryje), ne lauke.') }); }
        else if (!moved) { kill.add(it); stairMsgs.push({ text: tr('„{n}“ nepadėti – laiptai statomi tik name, kambaryje (ne lauke).', { n: nm }) }); }
        return;
      }
      if (!moved && !terr && !lvExists(p, li + 1) && !(N.Arch && N.Arch.halfLevelStair && N.Arch.halfLevelStair(p, it))) { // FABLE-B (K20): pusaukščio laiptai aukšto virš savęs nereikalauja
        kill.add(it);
        stairMsgs.push({ text: tr('„{n}“ nepadėti – virš „{l}“ nėra aukšto, laiptai vestų į niekur.', { n: nm, l: N.levelName ? N.levelName(li) : String(li) }), btn: tr('Pridėti aukštą'), fn: (app) => app.addLevel && app.addLevel(li >= 0) });
      }
    });
    if (kill.size) { p.items = p.items.filter((x) => !kill.has(x)); p._rev = (p._rev || 0) + 1; }
    return stairMsgs;
  }
  /** Kokybė 7 (fuzz „sofa per sieną“): naujas ar perkeltas baldas, kurio centras kambaryje, bet pėdsakas kerta jo sieną – pastumiamas
      į kambario vidų (artimiausia vieta iki 2,5 m); netelpa – perkeltas grąžinamas, naujas nepadedamas. Visada su paaiškinimu.
      Laiptai, lauko daiktai (centras ne vidaus kambaryje) ir nepakeisti baldai nekeičiami. */
  /** Aruodo testas (kritikas 31, 7): ištrynus kambarį jo baldai ir šviestuvai ištrinami kartu (anksčiau likdavo kaboti lauke ir kainoje).
      Tik daiktai, kurie stovėjo ištrintame kambaryje ir po trynimo nebėra jokiame to aukšto kambaryje; laiptai ir lauko daiktai lieka.
      Atšaukus (Ctrl+Z) grįžta ir kambarys, ir daiktai – vienas istorijos žingsnis. */
  function enforceGone(p) {
    if (!snap || snap.id !== p.id || !snap.RL || !Array.isArray(p.items) || !p.items.length) return 0;
    const ids = new Set(p.rooms.map((r) => r && r.id)), gone = [];
    snap.R.forEach((pts, id) => { const t = snap.T.get(id), m = snap.RL.get(id); if (!ids.has(id) && m && pts.length >= 3 && !(N.ROOM_TYPES && N.ROOM_TYPES[t] && N.ROOM_TYPES[t].outdoor)) gone.push({ pts, level: m.level, name: m.name }); });
    if (!gone.length) return 0;
    const kill = new Set(), names = new Set();
    p.items.forEach((it) => {
      if (!it || !num(it.x) || !num(it.y) || !snap.I.has(it.id)) return;
      const def = N.ITEMS && N.ITEMS[it.cat]; if (def && (def.stairs || def.outdoor)) return;
      const li = it.level || 0, q = [it.x, it.y], g = gone.find((x) => x.level === li && inAny(q, [x.pts], 15));
      if (!g) return;
      if (p.rooms.some((r) => okRoom(r) && (r.level || 0) === li && !isOut(r) && G().inPoly(q, r.pts))) return; // kambarys padalintas / pakeistas kitu – daiktas lieka
      kill.add(it); names.add(g.name);
    });
    if (!kill.size) return 0;
    p.items = p.items.filter((x) => !kill.has(x));
    roomMsgs.push({ text: tr('Kartu su kambariu „{n}“ ištrinti jo baldai ir šviestuvai ({k} vnt.).', { n: [...names].slice(0, 3).join('“, „'), k: kill.size }) });
    return kill.size;
  }
  /** Aruodo testas (kritikas 31, 1): naujo (ar ką tik garažu paversto) pirmo aukšto garažo grindys – žemės lygyje, ne ant 45 cm cokolio kaip namo:
      r.floorOff = N.Arch.GARAGE_DROP (−40 cm; vartai nuleidžiami, cokolis po jais iškerpamas, į namą – pakopos). Šablonai ir seni projektai neliečiami;
      vartotojo įrašytas lygis (kambario skydelis „Grindų lygis“) paliekamas. Pakeitus garažą į kitą patalpą – grindys grąžinamos į namo lygį. */
  function enforceGarageFloor(p) {
    if (!snap || snap.id !== p.id || !N.Arch || !(N.Arch.GARAGE_DROP < 0)) return;
    const D = N.Arch.GARAGE_DROP;
    p.rooms.forEach((r) => {
      if (!okRoom(r) || isOut(r) || (r.level || 0) !== 0) return;
      const was = snap.T.get(r.id), fresh = !snap.R.has(r.id);
      if (isGarage(r)) return; // garažo grindys žemės lygyje – pagal nutylėjimą (N.Arch.floorOff), įrašo nereikia
      else if (!isGarage(r) && was && was !== r.type && N.ROOM_TYPES[was] && N.ROOM_TYPES[was].garage && r.floorOff === D) { delete r.floorOff; p._rev = (p._rev || 0) + 1; }
    });
  }
  /** Garažo vartų ir žemės aukščių skirtumas (cm; + vartai virš žemės, − įkasti); flat – žemė ties vartais kaip lygiame sklype (−45 cm). */
  function garageDoorGaps(p) {
    const out = [];
    if (!N.Terrain || !N.Terrain.ground || !Array.isArray(p.openings) || !N.levelGeom) return out;
    const ops = p.openings.filter((o) => o && (N.Arch && N.Arch.isGarageDoor ? N.Arch.isGarageDoor(o) : o.kind === 'door' && o.type === 'garage') && (o.level || 0) === 0);
    if (!ops.length) return out;
    const g = N.levelGeom(p, 0);
    (g.openings || []).forEach((at) => {
      if (!at.wall || !ops.includes(at.o)) return;
      const w = at.wall, L = G().dist(w.a, w.b); if (L < 1) return;
      const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along], off = (w.t || 30) / 2 + 15;
      const room = (sg) => p.rooms.find((r) => okRoom(r) && (r.level || 0) === 0 && !isOut(r) && G().inPoly([c[0] + n[0] * sg * off, c[1] + n[1] * sg * off], r.pts));
      const rp = room(1), rn = room(-1); if ((rp && rn) || (!rp && !rn)) return;
      const sg = rp ? -1 : 1, r = rp || rn, fo = N.Arch && N.Arch.floorOff ? N.Arch.floorOff(p, r) : 0;
      const gr = N.Terrain.ground(p, c[0] + n[0] * sg * (off + 60), c[1] + n[1] * sg * (off + 60));
      if (!num(gr)) return;
      out.push({ o: at.o, r, fo, ground: gr, gap: fo - gr, flat: Math.abs(gr + 45) < 8 });
    });
    return out;
  }
  function enforceItems(p) {
    if (!snap || snap.id !== p.id || !Array.isArray(p.items) || !N.ITEMS || !G().itemPts || !N.itemDims) return;
    const I = snap.I, kill = new Set();
    p.items.forEach((it) => {
      if (!it || !num(it.x) || !num(it.y)) return;
      const def = N.ITEMS[it.cat]; if (!def || def.stairs) return;
      const a = I.get(it.id), moved = false; // tik nauji baldai: perkeliamas (tempiant, įrašius X / Y) – vartotojo / AI valia, ne stumdoma (p-ui-pasirinkimas „X +50 cm“)
      if (a) return;
      const li = it.level || 0, r = p.rooms.find((q) => okRoom(q) && q.level === li && !isOut(q) && G().inPoly([it.x, it.y], q.pts));
      if (!r) return;
      const dm = N.itemDims(it), w = Math.max(1, dm.w - 6), d = Math.max(1, dm.d - 6); // 3 cm užlaida – prie sienos priglaustas baldas tinka
      const fits = (x, y) => G().itemPts(Object.assign({}, it, { x, y }), w, d).every((q) => G().inPoly(q, r.pts));
      if (fits(it.x, it.y)) return;
      const nm = def.name || tr('Baldas');
      let best = null;
      for (let dist = 5; dist <= 250 && !best; dist += 5) for (let k = 0; k < 24; k++) { const ang = (k / 24) * Math.PI * 2, x = Math.round(it.x + Math.cos(ang) * dist), y = Math.round(it.y + Math.sin(ang) * dist); if (fits(x, y)) { best = [x, y]; break; } }
      if (best) { it.x = best[0]; it.y = best[1]; stairMsgs.push({ text: tr('„{n}“ pastumtas į kambario „{r}“ vidų – baldas negali kirsti sienos.', { n: nm, r: rName(r) }) }); }
      else if (moved) { it.x = a[0]; it.y = a[1]; stairMsgs.push({ text: tr('„{n}“ grąžintas – ten jis kirstų sieną, o kambaryje „{r}“ jam vietos nėra.', { n: nm, r: rName(r) }) }); }
      else { kill.add(it); stairMsgs.push({ text: tr('„{n}“ nepadėtas – jis kirstų sieną, o kambaryje „{r}“ jam vietos nėra.', { n: nm, r: rName(r) }) }); }
    });
    if (kill.size) p.items = p.items.filter((x) => !kill.has(x));
  }
  /** Kokybė 7 BAIGTA („durni dizainai“, kritiko rankiniai): absurdiški pakeitimai atmetami ar pataisomi automatiškai, visada su paaiškinimu.
      Tik tai, kas šiame žingsnyje pakeista ar nauja (šablonai, seni projektai – neliečiami):
        karnizas > 1,5 m (ar < 0) → 1,5 m; perdanga < 15 / > 60 cm → buvusi (ar artimiausia riba, kaip laukelyje);
        kambario tipas pakeistas į garažą 2 aukšte ar aukščiau → grąžinamas; nauji garažo vartai 2 aukšte ar aukščiau → nepadedami;
        naujas rūsio langas po žeme (viršus žemiau žemės + 30 cm) → pakeliamas, jei telpa, kitaip nepadedamas (rūsio išėjimo kiemas,
        nuolydis – pagal N.Terrain.ground); nauji vidaus baldai (miegamojo, vonios, virtuvės, prieškambario, kabineto, vaikų) ne name
        (pievoje, terasoje) → nepadedami; nauja lova ant kitos lovos → pastumiama į laisvą vietą kambaryje, netelpa – nepadedama. */
  const INDOOR = new Set(['Miegamasis', 'Vonia', 'Virtuvė', 'Prieškambaris', 'Kabinetas', 'Vaikų kambarys']);
  const isBed = (cat, def) => /(^|-)bed|bunk|crib/.test(cat) && !/nightstand|bedside|bench|table/.test(cat) && !(def && (def.stairs || def.outdoor));
  /** Iškilieji daugiakampiai persidengia (SAT); tol – kiek galima įlįsti (cm). */
  function convexHit(A, B, tol) {
    for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], n = [b[1] - a[1], a[0] - b[0]], l = Math.hypot(n[0], n[1]) || 1;
      const pr = (Q) => Q.map((q) => (q[0] * n[0] + q[1] * n[1]) / l);
      const pa = pr(A), pb = pr(B);
      if (Math.max(...pa) - tol <= Math.min(...pb) || Math.max(...pb) - tol <= Math.min(...pa)) return false;
    }
    return true;
  }
  function enforceAbsurd(p) {
    if (!snap || snap.id !== p.id) return;
    const say = (text) => stairMsgs.push({ text });
    // karnizas
    const R = p.roof;
    if (R && typeof R === 'object' && num(R.overhang) && R.overhang !== snap.OH && (R.overhang > LIM.overhang || R.overhang < 0)) {
      const was = R.overhang;
      R.overhang = was < 0 ? 0 : LIM.overhang;
      p._rev = (p._rev || 0) + 1;
      say(tr('Stogo karnizas {a} m negalimas – sumažintas iki {b} m (didžiausia iškyša be atramų – {c} m).', { a: fmt(was / 100, 2), b: fmt(R.overhang / 100, 1), c: fmt(LIM.overhang / 100, 1) }));
    }
    // perdangos storis
    (p.levels || []).forEach((l) => {
      if (!l || !num(l.slab) || l.slab === snap.LV.get(l.idx) || (l.slab >= LIM.slabMin && l.slab <= LIM.slabMax)) return;
      const old = snap.LV.get(l.idx), was = l.slab;
      l.slab = num(old) && old >= LIM.slabMin && old <= LIM.slabMax ? old : Math.min(LIM.slabMax, Math.max(LIM.slabMin, was));
      p._rev = (p._rev || 0) + 1;
      say(tr('Perdangos storis {a} cm negalimas (leidžiama {b}–{c} cm: plokštė, apšiltinimas, grindys) – nustatyta {d} cm.', { a: fmt(was, 0), b: LIM.slabMin, c: LIM.slabMax, d: fmt(l.slab, 0) }));
    });
    // garažas aukščiau 1 aukšto
    p.rooms.forEach((r) => {
      if (!okRoom(r) || !(r.level >= 1) || !isGarage(r) || !snap.T.has(r.id)) return;
      const old = snap.T.get(r.id);
      if (old === r.type || (N.ROOM_TYPES && N.ROOM_TYPES[old] && N.ROOM_TYPES[old].garage)) return;
      r.type = old || 'storage';
      say(tr('„{n}“ negali būti garažas – garažas statomas tik 1 aukšte ar rūsyje (su nuovaža), aukščiau automobilis neįvažiuotų.', { n: rName(r) }));
    });
    const O = snap.O, I = snap.I, killO = new Set();
    (p.openings || []).forEach((o) => {
      if (!o || O.has(o.id) || !num(o.level)) return;
      // KRITIKAS S31: naujas langas pastogės sienoje negali kyšoti virš stogo – nuleidžiamas / sumažinamas, o jei netelpa – nepadedamas
      if (o.kind === 'window' && o.level > 0 && N.Attic && N.Attic.windowRoofTop) {
        let mx = null; try { mx = N.Attic.windowRoofTop(p, o); } catch (e) { mx = null; }
        const h0 = num(o.h) ? o.h : 120, s0 = num(o.sill) ? o.sill : 0;
        if (mx != null && s0 + h0 > mx - 5) {
          const lim = mx - 10;
          if (lim - h0 >= 30) { o.sill = Math.round(lim - h0); say(tr('Langas nuleistas – jis kyšotų virš stogo (palangė dabar {a} m).', { a: fmt(o.sill / 100, 2) })); }
          else if (lim - Math.min(s0, 60) >= 40) { o.sill = Math.min(s0, 60); o.h = Math.round(lim - o.sill); say(tr('Langas sumažintas iki {h} cm aukščio – kitaip kyšotų virš stogo.', { h: o.h })); }
          else { killO.add(o); say(tr('Langas nepadėtas – čia stogas per žemas (stogo apačia {m} cm nuo grindų). Tinka stogo langas.', { m: mx })); return; }
        }
      }
      if (o.kind === 'door' && o.type === 'garage' && o.level >= 1) {
        killO.add(o);
        say(tr('Garažo vartai nepadėti – {l} automobilis neįvažiuotų (vartai – tik 1 aukšte ar rūsyje su nuovaža).', { l: N.levelName ? N.levelName(o.level) : String(o.level) }));
        return;
      }
      if (o.kind !== 'window' || o.level >= 0 || !num(o.x) || !num(o.y) || !N.levelZ) return;
      const L = N.getLevel ? N.getLevel(p, o.level) : null, z0 = N.levelZ(p, o.level), h = num(o.h) ? o.h : 120, sill = num(o.sill) ? o.sill : 0;
      let g = -45;
      try { if (N.Terrain && N.Terrain.ground) { const v = [[60, 0], [-60, 0], [0, 60], [0, -60]].map((d) => N.Terrain.ground(p, o.x + d[0], o.y + d[1])).filter(num); if (v.length) g = Math.min(...v); }
        // Aruodas (08 šlaitas): natūralus reljefas toje vietoje (2 m nuo sienos) žemiau – langas leidžiamas (aikštelė / išėjimas bus pritaikyti)
        if (N.Terrain && N.Terrain.natural) { const v = [[200, 0], [-200, 0], [0, 200], [0, -200]].map((d) => N.Terrain.natural(p, o.x + d[0], o.y + d[1])).filter(num); if (v.length) g = Math.min(g, ...v); } } catch (e) { /* lygus sklypas */ }
      const need = g + Math.max(30, h / 2); // virš žemės – bent 30 cm ar pusė lango
      if (z0 + sill + h >= need) return;
      // Aruodas (20 pusrūsis): langas, kurio viršus bent 5 cm virš žemės, paliekamas kaip nubraižytas – apatinė dalis su šviesduobe (prielaida – tikslinama)
      if (z0 + sill + h >= g + 5) { say(tr('Rūsio lango apačia žemiau žemės paviršiaus – prie jo reikės šviesduobės (prielaida – tikslinama).')); return; }
      const s2 = Math.ceil(need - z0 - h), top = L && num(L.height) ? L.height : 250;
      if (s2 + h <= top - 10) { o.sill = s2; say(tr('Rūsio langas pakeltas – jis buvo po žeme (palangė dabar {a} m nuo rūsio grindų).', { a: fmt(s2 / 100, 2) })); return; }
      killO.add(o);
      say(tr('Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo kiemas).'));
    });
    if (killO.size) { p.openings = p.openings.filter((o) => !killO.has(o)); p._rev = (p._rev || 0) + 1; }
    if (!Array.isArray(p.items) || !N.ITEMS) return;
    const killI = new Set();
    const inHouse = (li, x, y) => p.rooms.some((r) => okRoom(r) && r.level === li && !isOut(r) && (G().inPoly([x, y], r.pts) || edgeDist([x, y], r.pts) <= 30));
    const fresh = p.items.filter((it) => it && it.id != null && !I.has(it.id) && num(it.x) && num(it.y) && N.ITEMS[it.cat]);
    fresh.forEach((it) => {
      const def = N.ITEMS[it.cat];
      if (def.outdoor || def.stairs || !INDOOR.has(def.grp)) return;
      if (inHouse(it.level || 0, it.x, it.y)) return;
      if (!inSite(p, [[it.x, it.y]])) return; // už sklypo – sklypo įspėjimas su „Pataisyti“ (perkelia į sklypą)
      killI.add(it);
      say(tr('Baldas „{n}“ nepadėtas – tai vidaus baldas, jis statomas tik name (kambaryje), ne lauke. Lauke – „Aplinka“ baldai.', { n: def.name || tr('Baldas') }));
    });
    // lovos viena ant kitos
    if (G().itemPts && N.itemDims) {
      const foot = (it, x, y) => { const dm = N.itemDims(it); return G().itemPts(Object.assign({}, it, { x, y }), Math.max(1, dm.w - 6), Math.max(1, dm.d - 6)); };
      const beds = () => p.items.filter((q) => q && !killI.has(q) && num(q.x) && num(q.y) && isBed(q.cat, N.ITEMS[q.cat]));
      fresh.forEach((it) => {
        if (killI.has(it) || !isBed(it.cat, N.ITEMS[it.cat])) return;
        const li = it.level || 0, others = beds().filter((q) => q !== it && (q.level || 0) === li);
        const free = (x, y) => { const F = foot(it, x, y); return !others.some((q) => convexHit(F, foot(q, q.x, q.y), 4)); };
        if (free(it.x, it.y)) return;
        const r = p.rooms.find((q) => okRoom(q) && q.level === li && !isOut(q) && G().inPoly([it.x, it.y], q.pts));
        const nm = N.ITEMS[it.cat].name || tr('Lova');
        const fits = (x, y) => !r || foot(it, x, y).every((q) => G().inPoly(q, r.pts));
        let best = null;
        for (let dist = 10; dist <= 600 && !best; dist += 10) for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, x = Math.round(it.x + Math.cos(a) * dist), y = Math.round(it.y + Math.sin(a) * dist); if (fits(x, y) && free(x, y)) { best = [x, y]; break; } }
        if (best) { it.x = best[0]; it.y = best[1]; say(tr('Baldas „{n}“ pastumtas į laisvą vietą – lovos viena ant kitos statyti negalima.', { n: nm })); }
        else { killI.add(it); say(r ? tr('Baldas „{n}“ nepadėtas – kambaryje „{r}“ daugiau lovų netelpa.', { n: nm, r: rName(r) }) : tr('Baldas „{n}“ nepadėtas – toje vietoje jau stovi kita lova.', { n: nm })); }
      });
    }
    if (killI.size) p.items = p.items.filter((x) => !killI.has(x));
  }
  /** Kritika 31 L1 (kritinė): įstrižų sienų (ne 90°) namui šlaitinis stogas dengia tik dalį (trikampis – ~48 %), likusi dalis be stogo, o kaina
      skaičiuojama – automatiškai parenkamas plokščias stogas visam kontūrui, su paaiškinimu (vartotojas gali keisti, kai stogo braižyklė išmoks). */
  /** X (kritikas 31, Aruodas): automatiškai nustatytas plokščias stogas grąžinamas, kai įstrižos sienos pašalintos (p.roof.autoFlat = { type, pitch, cover }). */
  function restoreRoof(p) {
    const af = p.roof && p.roof.autoFlat;
    if (!af) return;
    if (p.roof.type !== 'flat') { delete p.roof.autoFlat; return; } // vartotojas jau pakeitė stogą
    const top = Math.max(...p.levels.map((l) => l.idx));
    const polys = p.rooms.filter((r) => okRoom(r) && !isOut(r) && r.level === top).map((r) => r.pts);
    if (!polys.length || polys.some((P) => P.some((a, k) => { const b = P[(k + 1) % P.length], dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]); return dx > 2 && dy > 2; }))) return;
    p.roof.type = af.type;
    if (af.pitch != null) p.roof.pitch = af.pitch;
    if (af.cover) p.roof.cover = af.cover;
    delete p.roof.autoFlat;
    p._rev = (p._rev || 0) + 1;
    stairMsgs.push({ text: tr('Įstrižų sienų nebėra – grąžinta ankstesnė stogo forma.') });
  }
  function enforceRoof(p) {
    try { restoreRoof(p); } catch (e) { console.warn('stogo grąžinimas', e); }
    const RT = N.ROOF_TYPES || {}, rt = p.roof && RT[p.roof.type];
    if (!rt || rt.flat || !Array.isArray(p.levels) || !p.levels.length) return;
    if (!snap || snap.id !== p.id || !p.rooms.some((r) => okRoom(r) && (!snap.R.has(r.id) || !samePts(snap.R.get(r.id), r.pts)))) return; // tik vartotojui keičiant formą (šablonai nekeičiami)
    const top = Math.max(...p.levels.map((l) => l.idx));
    const tops = p.rooms.filter((r) => okRoom(r) && !isOut(r) && r.level === top);
    const skewP = (P) => P.some((a, k) => { const b = P[(k + 1) % P.length], dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]); return dx > 2 && dy > 2; });
    const sk = tops.filter((r) => skewP(r.pts));
    if (!sk.length) return;
    // X (Aruodas): iškilūs įstrižų sienų planai dabar dengiami šlaitiniu stogu (N.RoofGeo polyRoof) – plokščio stogo nebereikia, jei stogas dengia visą planą
    if (N.RoofGeo && N.RoofGeo.coverageOk && N.RoofGeo.coverageOk(p)) return;
    // P (Architektūra): formos įrankiu nubrėžtos patalpos (r.shape – apvalus kambarys, erkeris…) gauna atskirą plokščią stogą,
    // pagrindinis šlaitinis stogas lieka likusiai (stačiakampei) namo daliai
    if (sk.every((r) => r.shape) && sk.length < tops.length) {
      if (!Array.isArray(p.roofs)) p.roofs = [];
      const have = new Set(p.roofs.flatMap((R) => (R && R.rooms) || []));
      const add = sk.filter((r) => !have.has(r.id));
      if (!add.length) return;
      add.forEach((r) => p.roofs.push({ id: N.uid ? N.uid('rf') : 'rf-' + r.id, rooms: [r.id], type: 'flat', pitch: 3, overhang: 20, finish: 'membrane', parapet: 30, fall: 'auto', auto: true, shape: true }));
      p._rev = (p._rev || 0) + 1;
      stairMsgs.push({ text: tr('Apvaliai ar įstrižai patalpai – atskiras plokščias stogas; pagrindinis stogas lieka likusiai namo daliai.') });
      return;
    }
    p.roof.autoFlat = { type: p.roof.type, pitch: p.roof.pitch, cover: p.roof.cover }; // X: grąžinimui (restoreRoof)
    p.roof.type = 'flat';
    if (RT.flat && N.MAT && p.roof.cover && N.MAT[p.roof.cover] && !N.MAT[p.roof.cover].flat) { const fc = Object.keys(N.MAT).find((k) => N.MAT[k].group === 'roof' && N.MAT[k].flat); if (fc) p.roof.cover = fc; }
    p._rev = (p._rev || 0) + 1;
    stairMsgs.push({ text: tr('Namas su įstrižomis sienomis – šlaitinis stogas dengtų tik dalį namo, todėl parinktas plokščias stogas visam kontūrui.') });
  }
  /** Kokybė 7 (fuzz „rūsys be laiptų“): atsiradus kambariui rūsyje, į kurį nėra laiptų (stairIssues 'nostair'), laiptai pridedami
      automatiškai (N.autoStair – kaip mygtukas „Pridėti laiptus“). Vietos nėra, antžeminis aukštas ar tuščias aukštas – A6 įspėjimas. */
  function enforceAccess(p) {
    if (!snap || snap.id !== p.id || !N.autoStair) return;
    let fresh = p.rooms.filter((r) => okRoom(r) && !isOut(r) && !snap.R.has(r.id));
    if (!fresh.length) return;
    // rūsio kambarys – tik po namu (po aukštesnio aukšto patalpomis, ±0,3 m): kitaip nepadedamas
    const kill = new Set();
    fresh.forEach((r) => {
      if (!(r.level < 0)) return;
      const sup = p.rooms.filter((q) => okRoom(q) && !isOut(q) && q.level > r.level && q.level <= 0 && !kill.has(q.id)).map((q) => q.pts); // po bet kuriuo aukštesniu požeminiu ar 1 aukštu
      if (sup.length && samples(r.pts).every((q) => sup.some((P) => G().inPoly(q, P) || edgeDist(q, P) <= 30))) return;
      stairMsgs.push({ text: tr('„{n}“ – rūsys ne po namu (po kiemu): virš jo bus žemė ar terasa, reikės hidroizoliacijos ir perdangos apkrovai (prielaida – tikslinama).', { n: rName(r) }) }); // Aruodas (31–36): įspėjimas vietoj draudimo
    });
    if (kill.size) { p.rooms = p.rooms.filter((r) => !kill.has(r.id)); p._rev = (p._rev || 0) + 1; fresh = fresh.filter((r) => !kill.has(r.id)); if (!fresh.length) return; }
    for (const iss of stairIssues(p)) {
      if (iss.kind !== 'nostair' || iss.a >= 0 || !fresh.some((r) => r.level === iss.a)) continue; // tik rūsys (antžeminiai aukštai – A6 įspėjimas su „Pridėti laiptus“)
      const lvName = (li) => (N.levelName ? N.levelName(li) : String(li));
      const up = iss.a >= 0 ? iss.a + 1 : iss.a; // nepasiekiamas aukštas: virš 0 – viršutinis, rūsys – apatinis
      const it = N.autoStair(p, iss.a);
      if (it) { p.items.push(it); p._rev = (p._rev || 0) + 1; stairMsgs.push({ text: tr('{l} pasiekiamas tik laiptais – laiptai pridėti automatiškai (galite juos perkelti).', { l: lvName(up) }) }); }
      // vietos nėra – lieka A6 įspėjimas sąmatoje ir normose
    }
  }
  /** Kritika 31 L7: nauja lauko nuovaža – tik prie namo ir sklype (N.Nuovaza.placeErr); pakeista taip, kad išeitų – grąžinama. */
  function enforceRamps(p) {
    if (!snap || snap.id !== p.id || !Array.isArray(p.ramps) || !snap.RM || !(N.Nuovaza && N.Nuovaza.placeErr)) return;
    const kill = new Set();
    p.ramps.forEach((r, i) => {
      if (!r || r.inside) return;
      const old = snap.RM.get(r.id), cur = JSON.stringify(r);
      if (old === cur) return;
      const er = N.Nuovaza.placeErr(p, r);
      if (!er) return;
      if (!old) { kill.add(r); stairMsgs.push({ text: tr('Nuovaža nepadėta.') + ' ' + er }); return; }
      const o = JSON.parse(old);
      if (N.Nuovaza.placeErr(p, o)) return; // ir anksčiau buvo netinkama – tik įspėjimas
      p.ramps[i] = o;
      stairMsgs.push({ text: tr('Nuovažos pakeitimas grąžintas.') + ' ' + er });
    });
    if (kill.size) p.ramps = p.ramps.filter((r) => !kill.has(r));
  }
  /** Laiptai – aukštų jungtis tik tada, kai stovi name (kambaryje) ir viršuje patenkama į aukštesnio aukšto patalpą (L3). */
  function stairLinks(p, s) {
    if (!s || !num(s.x) || !num(s.y)) return false;
    const li = s.level || 0, rooms = (lv) => p.rooms.filter((r) => okRoom(r) && r.level === lv && !isOut(r)).map((r) => r.pts);
    const here = rooms(li), up = rooms(li + 1);
    if (!here.some((P) => G().inPoly([s.x, s.y], P) || edgeDist([s.x, s.y], P) < 30)) return false;
    if (!up.length) return false;
    const d = N.itemDims ? N.itemDims(s) : { w: s.w || 100, d: s.d || 300 };
    const pts = [[s.x, s.y]].concat(G().itemPts(s, d.w, d.d));
    return pts.some((q) => up.some((P) => G().inPoly(q, P) || edgeDist(q, P) < 30));
  }
  N.stairLinks = stairLinks;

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
    if (why === 'zone') return tr('toliau siena užlįstų ant lauko zonos (terasos, trinkelių), o lauko zona negali dengti namo');
    if (why === 'stuck') return tr('gretimas kambarys taptų per mažas (< {m} m²)', { m: roomMinOf(r) / 1e4 });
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
      if (minA && b.A >= roomMinOf(r) && G().absArea(r.pts) < roomMinOf(r)) return { why: 'stuck', r }; // laukeliu gretimas nesuspaudžiamas iki < 2 m²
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
    const rm = roomMsgs.concat(stairMsgs, sanNotes.p === app.p ? sanNotes.list : []);
    roomMsgs = []; stairMsgs = []; sanNotes = { p: null, list: [] };
    if (rm.length && app.toast) { // kritika 31: atmesta / pataisyta automatiškai – paaiškinimas (su klausimu, jei jis yra)
      const m = rm.find((x) => x.btn) || rm[0], more = fresh.length ? ' ' + fresh[0].msg : '';
      if (m.btn) app.toast(m.text + more, m.btn, () => m.fn(app)); else app.toast(m.text + more, tr('Gerai'), () => {});
      return fresh;
    }
    if (openStops.length && app.toast) { const m = openStops[0]; openStops = []; if (!fresh.length && !st.length) { app.toast(m, tr('Gerai'), () => {}); return fresh; } }
    const stopMsg = st.length ? (st[0].how === 'site' ? tr('Sklypas paslinktas, kad „{n}“ tilptų į jį (kambarys liko ten, kur nubraižytas).', { n: st[0].name }) : st[0].how === 'move' ? tr('„{n}“ perkeltas į sklypą – toliau sklypo riba.', { n: st[0].name }) : tr('„{n}“ sustabdytas ties sklypo riba – už sklypo statyti negalima.', { n: st[0].name })) + ' ' : '';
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
    lv.forEach((a) => { if (lv.includes(a + 1) && has(a) && has(a + 1) && !stairs.some((s) => (s.level || 0) === a && stairLinks(p, s))) out.push({ key: 'nostair:' + a, kind: 'nostair', a }); });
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

  N.Apsaugos = { dependents, floats, stairLinks, stairIssues, stairToast, LIM, roomMinOf, sanitize, check, fix, afterCommit, remember, selfCross, fixLabel, enforce, splitN, detached, attach, inSite, sideRange, whyText, shapeInfo, shapeBad, sitePoly };
})();
