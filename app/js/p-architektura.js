/* Namo konfigūratorius – „VISKAS NAMUOSE / Architektūra“ (P): plano ir konstrukcijos bruožai patalpos skydelyje.
   Įkeliamas po p-erdves.js (naudoja tuštumą 'void', N.voidRails, N.VOID_OPEN).

   1) Dvigubas aukštis (r – apatinio aukšto patalpa): viršutiniame aukšte virš r sukuriama tuštuma { type: 'void', dblOf: r.id }.
      Viršutinio aukšto patalpos, užeinančios ant r, apkarpomos (stačiakampės / stačiakampių sudėties – tiksliai, ląstelių metodu);
      jų baldai ir vidaus angos tuštumos viduje pašalinami. Viršutinio aukšto nėra – pridedamas (kontūras nukopijuojamas kaip neįrengta pastogė).
      Kas toliau vyksta – p-erdves.js / b5-erdves.js: perdangos virš r nėra (D.slabs, sąmata), lubų nėra (3D dvigubas aukštis, lubų apdaila
      sąmatoje be tuštumos dalies), tuštumos kraštas prie atvirų patalpų – turėklas (LAI-05), prie kitų – siena.
      Išjungus – tuštuma vėl tampa patalpa (perdanga grįžta).
   2) Antresolė (galerija dvigubo aukščio patalpoje): tuštuma padalinama – prie pasirinktos sienos (viršuje / apačioje / kairėje / dešinėje plane)
      juosta nurodyto gylio tampa patalpa { type: 'mezz', mezzOf: r.id } su grindimis ir perdanga, likusi dalis – tuštuma; atviras antresolės
      kraštas – turėklas (N.VOID_OPEN.mezz). Laiptai į antresolę – tiesūs laiptai { mezzOf: r.id } tuštumos dalyje, viršus – ties antresolės kraštu
      (turėkle ties laiptų viršumi paliekamas tarpas). Plotas – naudingasis (antresolė yra grindys).
   Laukai (schema.js nested): rooms[].dblOf, rooms[].mezzOf, rooms[].mezzSide, items[].mezzOf. Visa – pasirinktinai (šablonai nekeičiami). */
(function () {
  const N = (window.N = window.N || {});
  if (!N.ROOM_TYPES) return;
  const G = N.G;
  N.ROOM_TYPES.mezz = { name: 'Antresolė (galerija)', c: '#f6ecd6', floor: 'fl-oak-natural', wall: 'paint-white', hint: 'Antresolė: dalinis aukštas dvigubo aukščio patalpoje, atviras kraštas – su turėklu' };
  if (N.ROOM_ORDER && !N.ROOM_ORDER.includes('mezz')) { const i = N.ROOM_ORDER.indexOf('void'); if (i >= 0) N.ROOM_ORDER.splice(i, 0, 'mezz'); else N.ROOM_ORDER.push('mezz'); }
  if (N.VOID_OPEN) N.VOID_OPEN.mezz = 1;

  const SIDES = { n: 'viršuje', s: 'apačioje', w: 'kairėje', e: 'dešinėje' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const t = (s, o) => (N.t ? N.t(s, o) : s);

  /* ---------- Stačiakampių daugiakampių atimtis (ląstelių metodu) ---------- */
  const ortho = (P) => P.length >= 4 && P.every((a, i) => { const b = P[(i + 1) % P.length]; return Math.abs(a[0] - b[0]) < 0.01 || Math.abs(a[1] - b[1]) < 0.01; });
  const uniq = (a) => [...new Set(a.map((v) => Math.round(v * 100) / 100))].sort((x, y) => x - y);
  /** A \ B (abu stačiakampiai daugiakampiai) → { loops: [[pts]], area (cm²) } arba null, jei lieka skylė (B A viduje). */
  function orthoDiff(A, B) {
    const xs = uniq(A.map((v) => v[0]).concat(B.map((v) => v[0]))), ys = uniq(A.map((v) => v[1]).concat(B.map((v) => v[1])));
    const E = new Map(), K = (a, b) => a[0] + ',' + a[1] + '>' + b[0] + ',' + b[1];
    let area = 0;
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      const c = [(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2];
      if (!G.inPoly(c, A) || G.inPoly(c, B)) continue;
      area += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]);
      const q = [[xs[i], ys[j]], [xs[i + 1], ys[j]], [xs[i + 1], ys[j + 1]], [xs[i], ys[j + 1]]];
      for (let k = 0; k < 4; k++) {
        const a = q[k], b = q[(k + 1) % 4], rk = K(b, a);
        if (E.has(rk)) E.delete(rk); else E.set(K(a, b), [a, b]);
      }
    }
    const from = new Map();
    E.forEach((e) => { const k = e[0][0] + ',' + e[0][1]; (from.get(k) || from.set(k, []).get(k)).push(e); });
    const loops = [];
    const used = new Set();
    E.forEach((e0) => {
      if (used.has(e0)) return;
      const loop = []; let e = e0, guard = 0;
      while (e && !used.has(e) && guard++ < 10000) {
        used.add(e); loop.push(e[0]);
        const nx = (from.get(e[1][0] + ',' + e[1][1]) || []).filter((q) => !used.has(q));
        e = nx[0];
      }
      // tiesėje esančios tarpinės viršūnės pašalinamos
      const s = loop.filter((v, i) => { const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length]; return !((a[0] === v[0] && v[0] === b[0]) || (a[1] === v[1] && v[1] === b[1])); });
      if (s.length >= 4) loops.push(s);
    });
    if (!loops.length) return { loops: [], area: 0 };
    const sgn = Math.sign(G.area([[xs[0], ys[0]], [xs[1], ys[0]], [xs[1], ys[1]], [xs[0], ys[1]]]));
    if (loops.some((l) => Math.sign(G.area(l)) !== sgn)) return null; // skylė
    return { loops, area };
  }
  /** Ar daugiakampiai persidengia (ne tik liečiasi). */
  function overlaps(A, B) {
    const a = G.bbox(A), b = G.bbox(B);
    if (a.x1 <= b.x0 + 1 || b.x1 <= a.x0 + 1 || a.y1 <= b.y0 + 1 || b.y1 <= a.y0 + 1) return false;
    if (ortho(A) && ortho(B)) { const d = orthoDiff(A, B); return !d || d.area < G.absArea(A) - 50; }
    const ins = (P, Q) => P.some((v) => G.inPoly(v, Q) && !Q.some((w, k) => G.proj(w, Q[(k + 1) % Q.length], v).d < 1));
    return ins(A, B) || ins(B, A) || G.inPoly(G.centroid(A), B) || G.inPoly(G.centroid(B), A);
  }
  const same = (A, B) => A.length === B.length && A.every((v) => B.some((w) => Math.abs(v[0] - w[0]) < 1 && Math.abs(v[1] - w[1]) < 1));
  const inset = (P, d) => { const c = G.centroid(P); return (q) => { const dx = c[0] - q[0], dy = c[1] - q[1], L = Math.hypot(dx, dy) || 1; return [q[0] + (dx / L) * d, q[1] + (dy / L) * d]; }; };
  const rectOf = (r) => (r.pts.length === 4 && ortho(r.pts) ? G.bbox(r.pts) : null);
  const orient = (pts, like) => (Math.sign(G.area(pts)) === Math.sign(G.area(like)) ? pts : pts.slice().reverse());

  /* ---------- Būsena ---------- */
  const A = (N.Arch = N.Arch || {});
  A.orthoDiff = orthoDiff;
  /** Tuštuma virš r (sukurta „Dvigubas aukštis“ arba nubraižyta ranka ir dengianti r). */
  A.dblVoid = (p, r) => p.rooms.find((q) => q.level === r.level + 1 && N.isVoid(q) && q.dblOf === r.id) || null;
  A.isDbl = (p, r) => !!A.dblVoid(p, r) || (N.voidOver && N.voidOver(p, r) >= G.absArea(r.pts) / 1e4 * 0.98);
  A.mezzOf = (p, r) => p.rooms.find((q) => q.level === r.level + 1 && q.type === 'mezz' && q.mezzOf === r.id) || null;
  A.mezzStair = (p, r) => (p.items || []).find((it) => it.mezzOf === r.id && (it.level || 0) === r.level) || null;

  /** Dvigubas aukštis įjungiamas / išjungiamas. Grąžina { ok } arba { err } (tekstas vartotojui). */
  A.setDbl = (app, r, on) => {
    const p = app.p, up = r.level + 1;
    if (!on) {
      p.rooms.forEach((q) => {
        if (q.level !== up) return;
        if (q.dblOf === r.id && N.isVoid(q)) { q.type = 'room'; q.name = 'Patalpa'; delete q.dblOf; }
        if (q.mezzOf === r.id) { delete q.mezzOf; delete q.mezzSide; }
      });
      p.items = (p.items || []).filter((it) => it.mezzOf !== r.id);
      // antresolė lieka patalpa (tipas „Antresolė“), buvusi tuštuma – patalpa su perdanga
      return { ok: true };
    }
    if (A.dblVoid(p, r)) return { ok: true };
    if (N.isOutdoor(r) || (N.isSpace && N.isSpace(r))) return { err: t('Dvigubas aukštis – tik vidaus patalpai.') };
    if (r.level < 0) return { err: t('Rūsio patalpai dvigubo aukščio nedarome – virš jos pirmas aukštas.') };
    let added = false;
    if (!N.getLevel(p, up)) {
      if (up > N.LEVEL_RANGE.max) return { err: t('Daugiau aukštų pridėti negalima.') };
      p.levels.push({ idx: up, height: 270, slab: 30 });
      N.sortLevels(p);
      const g = N.levelGeom(p, r.level);
      g.loops.forEach((loop, i) => {
        if (i > 0 && G.area(loop) * G.area(g.loops[0]) < 0) return;
        p.rooms.push({ id: N.uid('r'), level: up, type: 'attic', name: 'Pastogė', pts: G.ccw(loop).map((v) => [v[0], v[1]]) });
      });
      added = true;
    }
    // viršutinio aukšto patalpos virš r – apkarpomos (pirmiau patikrinama, ar visas pavyks)
    const ups = p.rooms.filter((q) => q.level === up && !N.isOutdoor(q) && q.pts.length >= 3 && overlaps(q.pts, r.pts));
    const plan = [];
    for (const q of ups) {
      if (same(q.pts, r.pts)) { plan.push({ q, del: true }); continue; }
      if (!ortho(q.pts) || !ortho(r.pts)) return { err: t('Virš patalpos esančios „{n}“ automatiškai apkarpyti nepavyko (ne stačiakampė). Nubraižykite tuštumą viršutiniame aukšte ranka.', { n: q.name || '' }) };
      const d = orthoDiff(q.pts, r.pts);
      if (!d) return { err: t('Patalpa „{n}“ viršuje apgaubia šią patalpą iš visų pusių – tuštuma liktų jos viduje. Pirmiau padalinkite ją arba nubraižykite tuštumą ranka.', { n: q.name || '' }) };
      plan.push({ q, loops: d.loops });
    }
    const delIds = new Set();
    plan.forEach(({ q, del, loops }) => {
      if (del || !loops.length) { delIds.add(q.id); return; }
      q.pts = orient(loops[0], q.pts);
      loops.slice(1).forEach((l) => p.rooms.push(Object.assign(N.clone(q), { id: N.uid('r'), pts: orient(l, q.pts) })));
    });
    if (delIds.size) p.rooms = p.rooms.filter((q) => !delIds.has(q.id));
    // baldai ir vidaus angos tuštumos viduje (išorės sienų angos lieka – jos kontūre)
    const inn = inset(r.pts, 8), core = r.pts.map(inn);
    const inside = (x, y) => G.inPoly([x, y], core);
    p.items = (p.items || []).filter((it) => !((it.level || 0) === up && inside(it.x, it.y)));
    p.openings = (p.openings || []).filter((o) => !(o.level === up && inside(o.x, o.y)));
    p.rooms.push({ id: N.uid('r'), level: up, type: 'void', name: 'Dvigubas aukštis', pts: r.pts.map((v) => [v[0], v[1]]), dblOf: r.id });
    return { ok: true, added };
  };

  /** Antresolė: side n|s|w|e (plane – viršuje, apačioje, kairėje, dešinėje), depth cm. r – stačiakampė, su dvigubu aukščiu. */
  A.setMezz = (app, r, side, depth) => {
    const p = app.p, b = rectOf(r);
    if (!b) return { err: t('Antresolė kol kas – tik stačiakampėje patalpoje.') };
    if (!A.dblVoid(p, r)) { const res = A.setDbl(app, r, true); if (res.err) return res; }
    A.clearMezz(p, r);
    const v = A.dblVoid(p, r);
    side = SIDES[side] ? side : 'n';
    const span = side === 'n' || side === 's' ? b.h : b.w;
    const dep = Math.round(N.clamp(+depth || Math.round(span / 3 / 10) * 10, 120, span - 100));
    if (span < 220) return { err: t('Patalpa per maža antresolei (reikia ≥ 2,2 m).') };
    const R = (x0, y0, x1, y1) => orient([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r.pts);
    let m, rest;
    if (side === 'n') { m = R(b.x0, b.y0, b.x1, b.y0 + dep); rest = R(b.x0, b.y0 + dep, b.x1, b.y1); }
    else if (side === 's') { m = R(b.x0, b.y1 - dep, b.x1, b.y1); rest = R(b.x0, b.y0, b.x1, b.y1 - dep); }
    else if (side === 'w') { m = R(b.x0, b.y0, b.x0 + dep, b.y1); rest = R(b.x0 + dep, b.y0, b.x1, b.y1); }
    else { m = R(b.x1 - dep, b.y0, b.x1, b.y1); rest = R(b.x0, b.y0, b.x1 - dep, b.y1); }
    v.pts = rest;
    p.rooms.push({ id: N.uid('r'), level: r.level + 1, type: 'mezz', name: 'Antresolė', pts: m, mezzOf: r.id, mezzSide: side });
    return { ok: true, depth: dep, side };
  };
  /** Antresolė pašalinama (vėl visa tuštuma). */
  A.clearMezz = (p, r) => {
    const m = A.mezzOf(p, r), v = A.dblVoid(p, r);
    if (!m) return;
    p.rooms = p.rooms.filter((q) => q !== m);
    if (v) v.pts = r.pts.map((q) => [q[0], q[1]]);
    p.items = (p.items || []).filter((it) => it.mezzOf !== r.id);
  };
  /** Tiesūs laiptai į antresolę: tuštumos dalyje, prie sienos, viršus – ties antresolės kraštu. */
  A.addMezzStair = (app, r) => {
    const p = app.p, m = A.mezzOf(p, r), b = rectOf(r), def = N.ITEMS && N.ITEMS['stairs-straight'];
    if (!m || !b || !def) return { err: t('Pirmiau pridėkite antresolę.') };
    p.items = (p.items || []).filter((it) => it.mezzOf !== r.id);
    const mb = G.bbox(m.pts), w = def.w;
    const it = { id: N.uid('i'), cat: 'stairs-straight', level: r.level, w, d: def.d, x: 0, y: 0, rot: 0, mezzOf: r.id };
    it.d = (N.stairFit ? N.stairFit(it, p).d : def.d) || def.d;
    const s = m.mezzSide;
    // atstumas nuo šoninės sienos (kairė plane; antresolei kairėje / dešinėje – viršutinė): pusė sienos storio + 3 cm
    const sa = s === 'n' || s === 's' ? [b.x0, b.y0] : [b.x0, b.y0], sb = s === 'n' || s === 's' ? [b.x0, b.y1] : [b.x1, b.y0];
    const g = 3 + N.levelGeom(p, r.level).walls.filter((wl) => wl.kind !== 'fence' && G.proj(sa, sb, wl.a).d < 2 && G.proj(sa, sb, wl.b).d < 2).reduce((mx, wl) => Math.max(mx, (wl.t || 20) / 2), 10);
    let free;
    if (s === 'n') { free = b.y1 - mb.y1; Object.assign(it, { rot: 0, x: b.x0 + g + w / 2, y: mb.y1 + it.d / 2 }); }
    else if (s === 's') { free = mb.y0 - b.y0; Object.assign(it, { rot: 180, x: b.x0 + g + w / 2, y: mb.y0 - it.d / 2 }); }
    else if (s === 'w') { free = b.x1 - mb.x1; Object.assign(it, { rot: 270, x: mb.x1 + it.d / 2, y: b.y0 + g + w / 2 }); }
    else { free = mb.x0 - b.x0; Object.assign(it, { rot: 90, x: mb.x0 - it.d / 2, y: b.y0 + g + w / 2 }); }
    if (free < it.d + 60) return { err: t('Laiptai ({d} m) netelpa po antresole – sumažinkite antresolės gylį arba rinkitės sraigtinius laiptus.', { d: N.fmtN ? N.fmtN(it.d / 100, 2) : it.d / 100 }) };
    it.x = Math.round(it.x); it.y = Math.round(it.y);
    p.items.push(it);
    return { ok: true, item: it };
  };
  /** Laiptų į antresolę viršaus atkarpa (turėkle paliekamas tarpas). */
  A.stairGaps = (p, li) => (p.items || []).filter((it) => it.mezzOf && (it.level || 0) === li - 1 && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs).map((it) => {
    const a = ((it.rot || 0) * Math.PI) / 180, w = N.itemDims ? N.itemDims(it).w : it.w, d = N.itemDims ? N.itemDims(it).d : it.d;
    const L = G.rot([-w / 2, -d / 2], a), R2 = G.rot([w / 2, -d / 2], a);
    return { a: [it.x + L[0], it.y + L[1]], b: [it.x + R2[0], it.y + R2[1]] };
  });

  // turėklai: atkarpa ties laiptų į antresolę viršumi išpjaunama (tik laiptams su mezzOf – kiti projektai nekinta)
  if (N.voidRails && !N.voidRails._arch) {
    const base = N.voidRails;
    N.voidRails = (p, li) => {
      const rs = base(p, li), gaps = A.stairGaps(p, li);
      if (!gaps.length) return rs;
      const out = [];
      rs.forEach((q) => {
        let parts = [[0, 1]];
        const L = G.dist(q.a, q.b);
        gaps.forEach((gp) => {
          if (G.proj(q.a, q.b, gp.a).d > 3 || G.proj(q.a, q.b, gp.b).d > 3) return;
          let t0 = G.proj(q.a, q.b, gp.a).tc, t1 = G.proj(q.a, q.b, gp.b).tc;
          if (t0 > t1) [t0, t1] = [t1, t0];
          parts = parts.flatMap(([u0, u1]) => (t1 <= u0 || t0 >= u1 ? [[u0, u1]] : [[u0, t0], [t1, u1]].filter(([x, y]) => (y - x) * L > 5)));
        });
        parts.forEach(([u0, u1]) => out.push(Object.assign({}, q, { a: [q.a[0] + (q.b[0] - q.a[0]) * u0, q.a[1] + (q.b[1] - q.a[1]) * u0], b: [q.a[0] + (q.b[0] - q.a[0]) * u1, q.a[1] + (q.b[1] - q.a[1]) * u1] })));
      });
      return out;
    };
    N.voidRails._arch = true;
    N.voidRailLen = (p) => p.levels.reduce((s, l) => s + N.voidRails(p, l.idx).reduce((m, q) => m + G.dist(q.a, q.b) / 100, 0), 0);
  }

  /* ---------- 3) Pusės aukšto lygiai (split-level): r.floorOff, cm ----------
     Patalpos grindys pakeltos (+) arba nuleistos (− tik pirmame aukšte / rūsyje) aukšto atžvilgiu; lubos lieka aukšto aukštyje
     (N.roomCeilH – mažesnis aukštis, normos tikrina). Durys tarp skirtingo lygio patalpų → pakopos žemesnėje patalpoje prie durų
     (n = ⌈Δ / 18 cm⌉, pakopos gylis 30 cm, plotis – durų angos). 3D – b-build.js / parts3d/b6-architektura.js, ėjimas – e-view.js _floorAt,
     planas – užrašas ir pakopų brūkšniai (plan2d.js), sąmata – žemiau (pakopos ir pakelto lygio grindų konstrukcija; prielaida – tikslinama). */
  A.STEP = { rise: 18, tread: 30 };
  A.floorOff = (p, r) => {
    // FABLE-B (KOKYBĖ 19 / BAIGTA C): 1 a. garažo grindys pagal nutylėjimą – žemės lygyje (ir šablonuose); r.floorOff – vartotojo įrašytas lygis
    const v = r && r.floorOff == null && (r.level || 0) === 0 && (N.ROOM_TYPES[r.type] || {}).garage ? A.GARAGE_DROP : Math.round(+(r && r.floorOff) || 0);
    if (!v || N.isOutdoor(r) || (N.isSpace && N.isSpace(r))) return 0;
    const L = (N.getLevel && N.getLevel(p, r.level)) || { height: 270 };
    return N.clamp(v, -200, Math.min(200, L.height - 150)); // Aruodas (01, 20): ±2 m visuose aukštuose; aukštyn – kol lieka ≥ 1,5 m (žemiau 2,0 m – normų įspėjimas)
  };
  /* FABLE-B (Aruodo testas, 1): garažo grindys žemės lygyje – pirmo aukšto garažas nuleidžiamas A.GARAGE_DROP cm (cokolis 45 cm, grindys 5 cm virš žemės);
     vartai nuleidžiami iki garažo grindų (A.garageDoorDrop), cokolis po vartais iškerpamas (b-build.js), į namą – pakopos (A.flights). */
  A.GARAGE_DROP = -43; // grindys 2 cm virš žemės (cokolis 45 cm) – KOKYBĖS riba ±5 cm
  A.isGarageDoor = (o) => !!o && o.kind === 'door' && (o.type === 'garage' || ((N.DOOR_TYPES && N.DOOR_TYPES[o.type]) || {}).style === 'garage'); // visi garažo vartų tipai
  A.garageDoorDrop = (p, o, rp, rn) => {
    if (!A.isGarageDoor(o) || (o.level || 0) !== 0 || (rp && rn) || (!rp && !rn)) return 0;
    const r = rp || rn, fo = (N.ROOM_TYPES[r.type] || {}).garage ? A.floorOff(p, r) : 0;
    return fo < 0 ? fo : 0;
  };
  A.hasSplit = (p) => p.rooms.some((r) => A.floorOff(p, r));
  /* FABLE-B (K20, Aruodas 01 – perimta iš P): PUSAUKŠČIO laiptai – laiptai, prie kurių tame pačiame aukšte yra patalpa, kurios grindys ≥ 60 cm aukščiau ar žemiau
     (split-level: jie jungia du to paties aukšto pusaukščius). Tokiems laiptams naujas aukštas nekuriamas (app.stairNewLevel) ir jie nelaikomi „vedančiais į niekur“ (core/apsaugos.js).
     Garažo 43 cm nuleidimas – ne pusaukštis (riba 60 cm). Atstumas – pusė laiptų gabarito + 45 cm nuo laiptų centro. */
  A.HALF_LEVEL_MIN = 60;
  A.halfLevelStair = (p, it) => A.halfLevelRooms(p, it).length > 1;
  /** Pusaukščio laiptų jungiamos patalpos: [laiptų patalpa, …gretimos to paties aukšto patalpos kitame grindų lygyje]; [] – ne pusaukščio laiptai (S39: normų pasiekiamumui). */
  A.halfLevelRooms = (p, it) => {
    if (!p || !it || !Array.isArray(p.rooms) || !((N.ITEMS || {})[it.cat] || {}).stairs) return [];
    const li = it.level || 0, q = [it.x, it.y], rs = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && !(N.isSpace && N.isSpace(r)) && Array.isArray(r.pts) && r.pts.length >= 3);
    const eD = (r) => r.pts.reduce((m, a, i) => Math.min(m, G.proj(a, r.pts[(i + 1) % r.pts.length], q).d), Infinity);
    const home = rs.find((r) => G.inPoly(q, r.pts)) || rs.slice().sort((a, b) => eD(a) - eD(b))[0];
    if (!home) return [];
    const d = N.itemDims ? N.itemDims(it) : { w: 100, d: 250 }, reach = Math.max(d.w || 100, d.d || 250) / 2 + 45, f0 = A.floorOff(p, home);
    const others = rs.filter((r) => r !== home && Math.abs(A.floorOff(p, r) - f0) >= A.HALF_LEVEL_MIN && eD(r) <= reach);
    return others.length ? [home].concat(others) : [];
  };
  A.roomAt = (p, li, x, y) => p.rooms.find((r) => r.level === li && !N.isOutdoor(r) && !(N.isSpace && N.isSpace(r)) && r.pts.length >= 3 && G.inPoly([x, y], r.pts)) || null;
  const FL = new WeakMap();
  /** Pakopų maršai aukšte li: [{ o (durų id), c, u (išilgai sienos), n (į žemesnę patalpą), t (sienos storis), w, steps, rise, tread, len, lo, hi (cm), loRoom, hiRoom }]. */
  A.flights = (p, li) => {
    if (!A.hasSplit(p)) return [];
    const key = (p._rev || 0) + '|' + li + '|' + p.rooms.length + '|' + p.openings.length;
    let m = FL.get(p); if (!m || m.k !== (p._rev || 0)) { m = new Map(); m.k = p._rev || 0; FL.set(p, m); }
    if (m.has(key)) return m.get(key);
    const walls = N.levelGeom(p, li).walls, out = [];
    (p.openings || []).forEach((o) => {
      if (o.level !== li || o.kind !== 'door') return;
      const wl = walls.filter((w) => G.dist(w.a, w.b) > 1).map((w) => ({ w, d: G.proj(w.a, w.b, [o.x, o.y]).d })).sort((a, b) => a.d - b.d)[0];
      if (!wl || wl.d > 5) return;
      const w = wl.w, L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], nr = [-u[1], u[0]], t = w.t || 20;
      const side = (sg) => A.roomAt(p, li, o.x + nr[0] * sg * (t / 2 + 15), o.y + nr[1] * sg * (t / 2 + 15));
      const ra = side(1), rb = side(-1);
      const oa = ra ? A.floorOff(p, ra) : 0, ob = rb ? A.floorOff(p, rb) : 0;
      if (Math.abs(oa - ob) < 5 || (!ra && !rb)) return;
      if (A.isGarageDoor(o) && (!ra || !rb)) return; // FABLE-B (Aruodo 1): garažo vartai į lauką – be pakopų, vartai nuleidžiami iki garažo grindų (b-build.js)
      const sg = oa < ob ? 1 : -1, lo = Math.min(oa, ob), hi = Math.max(oa, ob), n = Math.max(1, Math.ceil((hi - lo) / A.STEP.rise));
      out.push({ o: o.id, c: [o.x, o.y], u, n: [nr[0] * sg, nr[1] * sg], t, w: o.w, steps: n, rise: (hi - lo) / n, tread: A.STEP.tread, len: n * A.STEP.tread, lo, hi, loRoom: (sg > 0 ? ra : rb) || null, hiRoom: (sg > 0 ? rb : ra) || null });
    });
    m.set(key, out);
    return out;
  };
  /** Maršo kontūras plane (žemesnėje patalpoje nuo sienos paviršiaus). */
  A.flightPts = (f) => {
    const P = (al, ac) => [f.c[0] + f.u[0] * al + f.n[0] * ac, f.c[1] + f.u[1] * al + f.n[1] * ac];
    return [P(-f.w / 2, f.t / 2), P(f.w / 2, f.t / 2), P(f.w / 2, f.t / 2 + f.len), P(-f.w / 2, f.t / 2 + f.len)];
  };
  /** Grindų paviršiaus aukštis (cm, aukšto atžvilgiu) taške: patalpos lygis, pakopose – tolygiai (ėjimui). */
  A.floorAtCm = (p, li, x, y) => {
    if (!A.hasSplit(p)) return 0;
    for (const f of A.flights(p, li)) {
      const dx = x - f.c[0], dy = y - f.c[1], al = dx * f.u[0] + dy * f.u[1], ac = dx * f.n[0] + dy * f.n[1];
      if (Math.abs(al) > f.w / 2 || ac < -f.t / 2 || ac > f.t / 2 + f.len) continue;
      const k = N.clamp((ac + f.t / 2) / (f.len + f.t), 0, 1);
      return f.hi - (f.hi - f.lo) * k;
    }
    const r = A.roomAt(p, li, x, y);
    return r ? A.floorOff(p, r) : 0;
  };
  A.offAt = (p, li, x, y) => { if (!A.hasSplit(p)) return 0; const r = A.roomAt(p, li, x, y); return r ? A.floorOff(p, r) : 0; };
  // lubų aukštis pakeltoje patalpoje – mažesnis (normų patikra, sienų plotas)
  if (N.roomCeilH && !N.roomCeilH._arch) {
    const base = N.roomCeilH;
    N.roomCeilH = (p, r) => { const h = base(p, r), o = A.floorOff(p, r); return o > 0 ? h - o : h; };
    N.roomCeilH._arch = true;
  }
  // sąmata: pakopos (LAI-02 dalis) ir pakelto / nuleisto lygio grindų konstrukcija (GRI-01 × storis ÷ 10 cm) – prielaida, tikslinama
  if (N.Core && N.Core.takeoff && N.Core.takeoff.ext) N.Core.takeoff.ext((p, X, add) => {
    if (!A.hasSplit(p)) return;
    p.rooms.forEach((r) => {
      const o = A.floorOff(p, r);
      if (!o) return;
      if (o === A.GARAGE_DROP && r.floorOff == null) return; // garažo plokštė tiesiog žemės lygyje – papildomo darbo nėra (FABLE-B)
      const a = G.absArea(r.pts) / 1e4;
      add('interior', 'GRI-01', +a.toFixed(1), { mult: +(Math.abs(o) / 10).toFixed(2), level: r.level,
        name: (o > 0 ? 'Pakelto lygio grindų konstrukcija +' : 'Nuleisto lygio grindys (kasimas, pagrindas) −') + N.fmtN(Math.abs(o) / 100, 2) + ' m – ' + (r.name || ''),
        b: X.B('patalpos plotas ' + N.fmtN(a, 1) + ' m² × lygio skirtumas ' + Math.abs(o) + ' cm ÷ 10 cm (grindų pagrindo kaina 10 cm sluoksniui – prielaida, tikslinama)', [{ k: 'room', id: r.id }]) });
    });
    p.levels.forEach((l) => A.flights(p, l.idx).forEach((f) => {
      add('interior', 'LAI-02', 1, { mult: +((f.steps / 16) * Math.max(1, f.w / 100)).toFixed(3), level: l.idx,
        name: 'Pakopos tarp lygių: ' + f.steps + ' × ' + N.fmtN(f.rise, 1) + ' cm, plotis ' + N.fmtN(f.w / 100, 2) + ' m',
        b: X.B(f.steps + ' pakopos ÷ 16 (pilni laiptai) × plotis ' + N.fmtN(f.w / 100, 2) + ' m (gelžbetoninių laiptų dalis – prielaida, tikslinama)', [{ k: 'seg', li: l.idx, a: A.flightPts(f)[0], b: A.flightPts(f)[1], t: 5 }]) });
    }));
  });

  // ėjimas: „Dvigubo aukščio“ tuštumos turėklas – kliūtis (į tuštumą nenueinama); tik šios funkcijos tuštumoms (kiti projektai nekinta)
  (N.WALK_OBST = N.WALK_OBST || []).push((p, li) => {
    const own = new Set(p.rooms.filter((q) => q.level === li && N.isVoid(q) && q.dblOf).map((q) => q.id));
    if (!own.size || !N.voidRails) return null;
    return { segs: N.voidRails(p, li).filter((q) => (q.rooms || []).some((id) => own.has(id))).map((q) => ({ a: q.a, b: q.b, r: 4 })) };
  });

  /* ---------- 4) Atriumas (vidinis kiemas, atviras į dangų, namo pėdsako viduje) ----------
     Lauko zona { type: 'atrium' } pirmame aukšte, iš visų pusių apsupta patalpų: aukšto kontūre – skylė (N.levelGeom loops), sienos aplink –
     išorinės (fasadas, šiltinimas), stogas virš jos nestatomas (RoofGeo – pėdsakas su skyle). Čia: tipas, patikra „uždaras / neuždaras“,
     stiklinimas (panoraminiai langai sienose į atriumą), sąmatoje – lietaus vandens trapas su smėlio gaudykle (STD-23, 1 vnt. / 25 m² – prielaida). */
  N.ROOM_TYPES.atrium = { name: 'Atriumas (vidinis kiemas)', c: '#dcebd5', floor: 'out-paving', outdoor: true, atrium: true, hint: 'Vidinis kiemas namo viduje, atviras į dangų' };
  if (N.OUT_ORDER && !N.OUT_ORDER.includes('atrium')) N.OUT_ORDER.push('atrium');
  /** { enclosed, hole (kontūro skylė), area m², walls: [{ w, a, b }] – sienų atkarpos į atriumą }. */
  A.atriumInfo = (p, r) => {
    const g = N.levelGeom(p, r.level), c = G.centroid(r.pts), s0 = g.loops.length ? Math.sign(G.area(g.loops[0])) : 1;
    const hole = g.loops.find((l) => Math.sign(G.area(l)) !== s0 && G.inPoly(c, l)) || null;
    const walls = [];
    r.pts.forEach((a, i) => {
      const b = r.pts[(i + 1) % r.pts.length];
      g.walls.forEach((w) => {
        if (!w.ext || G.proj(a, b, w.a).d > 2 || G.proj(a, b, w.b).d > 2) return;
        const t0 = N.clamp(G.proj(a, b, w.a).tc, 0, 1), t1 = N.clamp(G.proj(a, b, w.b).tc, 0, 1), L = Math.abs(t1 - t0) * G.dist(a, b);
        if (L < 30) return;
        const P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        walls.push({ w, a: P(Math.min(t0, t1)), b: P(Math.max(t0, t1)), L });
      });
    });
    return { enclosed: !!hole && r.level === 0, hole, area: G.absArea(r.pts) / 1e4, walls };
  };
  /** Stiklinimas: kiekvienoje sienos atkarpoje į atriumą, kurioje dar nėra angų, – panoraminis langas (šlapiose patalpose – nedidelis aukštai). */
  A.glazeAtrium = (app, r) => {
    const p = app.p, I = A.atriumInfo(p, r);
    if (!I.walls.length) return { err: t('Aplink atriumą nėra išorės sienų – pirmiau apstatykite jį patalpomis.') };
    let n = 0;
    I.walls.forEach((q) => {
      const has = (p.openings || []).some((o) => o.level === r.level && G.proj(q.a, q.b, [o.x, o.y]).d < 3 && G.proj(q.a, q.b, [o.x, o.y]).tc > 0 && G.proj(q.a, q.b, [o.x, o.y]).tc < 1);
      if (has || q.L < 120) return;
      const m = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2], L = G.dist(q.a, q.b), u = [(q.b[0] - q.a[0]) / L, (q.b[1] - q.a[1]) / L], nr = [-u[1], u[0]];
      const room = A.roomAt(p, r.level, m[0] + nr[0] * 40, m[1] + nr[1] * 40) || A.roomAt(p, r.level, m[0] - nr[0] * 40, m[1] - nr[1] * 40);
      const wet = room && (N.ROOM_TYPES[room.type] || {}).wet;
      const w = wet ? 90 : Math.max(60, Math.min(N.WIN_MAX ? N.WIN_MAX.w : 400, Math.round((L - 80) / 10) * 10, 300));
      p.openings.push(wet ? { id: N.uid('o'), level: r.level, kind: 'window', x: Math.round(m[0]), y: Math.round(m[1]), w, h: 60, sill: 150, style: 'single', frame: 'pvc', atriumOf: r.id }
        : { id: N.uid('o'), level: r.level, kind: 'window', x: Math.round(m[0]), y: Math.round(m[1]), w, h: 220, sill: 0, style: 'corner', frame: 'alu', atriumOf: r.id });
      n++;
    });
    return n ? { ok: true, n } : { err: t('Visose sienose į atriumą jau yra angų (arba jos per trumpos).') };
  };
  if (N.Core && N.Core.takeoff && N.Core.takeoff.ext) N.Core.takeoff.ext((p, X, add) => {
    p.rooms.filter((r) => r.type === 'atrium' && r.pts.length >= 3).forEach((r) => {
      const a = G.absArea(r.pts) / 1e4, n = Math.max(1, Math.ceil(a / 25));
      add('mep', 'STD-23', n, { level: r.level, name: 'Atriumo lietaus vandens trapas su smėlio gaudykle ir prijungimu – ' + (r.name || 'atriumas'),
        b: X.B('atriumo plotas ' + N.fmtN(a, 1) + ' m² → ' + n + ' vnt. (1 trapas / 25 m² – prielaida, tikslinama)', [{ k: 'room', id: r.id }]) });
    });
  });

  /* ---------- Skydelis (app.js panelRoom) ---------- */
  A.roomPanelHTML = (app, r) => {
    const p = app.p;
    if (r.type === 'atrium') {
      const I = A.atriumInfo(p, r), gl = (p.openings || []).filter((o) => o.atriumOf === r.id).length;
      return `<div data-arch="atrium"><h2>Atriumas</h2>${I.enclosed ? `<p class="mu">Uždaras vidinis kiemas: ${N.fmtN(I.area, 1)} m², sienos į atriumą ${I.walls.length} (išorinės, su fasadu), stogo virš jo nėra; sąmatoje – lietaus vandens trapas.</p>` : `<div class="warn">${t('Atriumas turi būti iš visų pusių apsuptas namo patalpomis (pirmame aukšte). Dabar tai kiemas prie namo.')}</div>`}${!app.locked && I.walls.length ? `<div class="row"><button class="btn sm" data-arch="atrglaze">Įstiklinti sienas į atriumą</button></div>` : ''}${gl ? `<p class="mu">Langų į atriumą: ${gl}.</p>` : ''}</div>`;
    }
    if (N.isOutdoor(r)) return '';
    if (N.isVoid(r) && r.dblOf) {
      const lo = p.rooms.find((q) => q.id === r.dblOf);
      return `<div data-arch="info"><h2>Dvigubas aukštis</h2><p class="mu">Atvira erdvė virš „${esc(lo ? lo.name : '')}“: perdangos ir lubų nėra, kraštas prie atvirų patalpų – su turėklu.</p>${lo && !app.locked ? `<div class="row"><button class="btn sm" data-arch="goroom" data-room="${esc(lo.id)}">Rodyti apatinę patalpą</button></div>` : ''}</div>`;
    }
    if (r.type === 'mezz') return `<div data-arch="info"><h2>Antresolė</h2><p class="mu">Galerija dvigubo aukščio patalpoje: grindys ir perdanga yra, atviras kraštas – su turėklu (1 m). Laiptai – apatinėje patalpoje.</p></div>`;
    if (N.isSpace && N.isSpace(r)) return '';
    const fo = A.floorOff(p, r), fl = A.flights(p, r.level).filter((f) => (f.loRoom && f.loRoom.id === r.id) || (f.hiRoom && f.hiRoom.id === r.id));
    const lvl = `<div data-arch="split"><h2>Grindų lygis</h2><label class="f" title="Pusės aukšto lygiai (split-level): patalpos grindys aukščiau (+) ar žemiau (−) aukšto grindų; prie durų į kito lygio patalpą – pakopos">Grindų lygis, cm (+ aukščiau, − žemiau)<input id="f-flooroff" type="number" step="5" min="${r.level > 0 ? 0 : -150}" max="150" value="${fo || ''}" placeholder="0 (kaip aukšto)"${app.locked ? ' disabled' : ''}></label>${fo ? `<p class="mu" style="margin:6px 0 0">Lubų aukštis ${N.fmtN((N.roomCeilH(p, r)) / 100, 2)} m. ${fl.length ? fl.map((f) => f.steps + ' pakop. prie durų').join(', ') : 'Durų į kito lygio patalpą nėra – pakopos neatsiras.'}</p>` : ''}</div>`;
    if (r.level < 0) return lvl;
    const on = A.isDbl(p, r), up = N.getLevel(p, r.level + 1), own = !!A.dblVoid(p, r), mz = A.mezzOf(p, r), st = A.mezzStair(p, r), rect = !!rectOf(r);
    let h = `<div data-arch="room"><h2>Erdvė virš patalpos</h2>`;
    h += `<div class="seg"><button class="${on ? '' : 'on'}" data-arch="dbl0"${app.locked ? ' disabled' : ''}>Įprastos lubos</button><button class="${on ? 'on' : ''}" data-arch="dbl1"${app.locked ? ' disabled' : ''} title="Viršutiniame aukšte virš patalpos – tuštuma: be perdangos ir lubų, su turėklu">Dvigubas aukštis</button></div>`;
    if (!on) h += `<p class="mu" style="margin:6px 0 0">${up ? t('Virš patalpos – {l}: įjungus, perdanga virš patalpos pašalinama, viršutinės patalpos apkarpomos.', { l: N.levelName(r.level + 1).toLowerCase() }) : t('Viršutinio aukšto nėra – įjungus bus pridėtas aukštas (kontūras – neįrengta pastogė).')}</p>`;
    else if (!own) h += `<p class="mu" style="margin:6px 0 0">Tuštuma viršutiniame aukšte nubraižyta ranka.</p>`;
    if (on && own) {
      if (!rect) h += `<p class="mu" style="margin:6px 0 0">Antresolė – tik stačiakampėje patalpoje.</p>`;
      else {
        const b = G.bbox(r.pts), side = mz ? mz.mezzSide : 'n', mb = mz && G.bbox(mz.pts), dep = mb ? Math.round(side === 'n' || side === 's' ? mb.h : mb.w) : Math.round((b.h / 3) / 10) * 10;
        h += `<h3 style="margin:10px 0 4px">Antresolė</h3><div class="chips">${Object.entries(SIDES).map(([k, v]) => `<button class="chip${mz && side === k ? ' on' : ''}" data-arch="mezz" data-side="${k}">${v}</button>`).join('')}</div>`;
        h += `<div class="g2"><label class="f">Gylis, cm<input id="f-mezzd" type="number" min="120" step="10" value="${dep}"></label>${mz ? `<div class="kpi"><div><b>${N.fmtN ? N.fmtN(G.absArea(mz.pts) / 1e4, 1) : (G.absArea(mz.pts) / 1e4).toFixed(1)} m²</b><span>antresolės plotas</span></div></div>` : ''}</div>`;
        if (mz) h += `<div class="row"><button class="btn sm" data-arch="stair">${st ? 'Laiptai į antresolę ✓ (perdėti)' : 'Pridėti laiptus į antresolę'}</button><button class="btn sm" data-arch="mezz0">Be antresolės</button></div>`;
      }
    }
    return h + '</div>' + lvl;
  };
  const done = (app, res, msg) => {
    if (res && res.err) { app.toast(res.err); return true; }
    app.commit();
    if (msg) app.toast(msg);
    return true;
  };
  A.click = (app, b) => {
    const a = b.dataset && b.dataset.arch;
    if (!a || a === 'info' || a === 'room') return false;
    const r = app.selObj && app.selObj();
    if (a === 'goroom') { const q = app.p.rooms.find((x) => x.id === b.dataset.room); if (q) { app.setLevel(q.level); app.select({ kind: 'room', id: q.id }); } return true; }
    if (!r || app.locked) return true;
    if (a === 'dbl1') { const res = A.setDbl(app, r, true); return done(app, res, res.added ? t('Pridėtas {l} – virš patalpos tuštuma (dvigubas aukštis).', { l: N.levelName(r.level + 1).toLowerCase() }) : ''); }
    if (a === 'dbl0') return done(app, A.setDbl(app, r, false));
    if (a === 'mezz') { const inp = document.getElementById('f-mezzd'); return done(app, A.setMezz(app, r, b.dataset.side, inp ? +inp.value : 0)); }
    if (a === 'mezz0') { A.clearMezz(app.p, r); return done(app, { ok: true }); }
    if (a === 'stair') return done(app, A.addMezzStair(app, r));
    if (a === 'atrglaze') { const res = A.glazeAtrium(app, r); return done(app, res, res.n ? t('Pridėta langų į atriumą: {n}.', { n: res.n }) : ''); }
    return false;
  };
  /** Laukelio pakeitimas (app.js input): antresolės gylis. */
  A.input = (app, el) => {
    if (el.id === 'f-flooroff') {
      const r = app.selObj && app.selObj();
      if (!r) return true;
      const v = Math.round(+el.value || 0);
      const gar0 = (r.level || 0) === 0 && (N.ROOM_TYPES[r.type] || {}).garage; // FABLE-B: garažui 0 – įrašomas (namo grindų lygis), tuščia – žemės lygis pagal nutylėjimą
      if (!v && !gar0) delete r.floorOff; else if (!v) r.floorOff = 0; else { r.floorOff = v; const c = A.floorOff(app.p, r); if (c !== v) { app.toast(t('Grindų lygis apribotas iki {v} cm (aukštyje turi likti ≥ 1,5 m, žemyn – iki 2 m).', { v: c })); if (c) r.floorOff = c; else delete r.floorOff; } }
      return done(app, { ok: true });
    }
    if (el.id !== 'f-mezzd') return false;
    const r = app.selObj && app.selObj();
    const m = r && A.mezzOf(app.p, r);
    if (!m) return true;
    const hadStair = !!A.mezzStair(app.p, r);
    const res = A.setMezz(app, r, m.mezzSide, +el.value);
    if (!res.err && hadStair) { const s = A.addMezzStair(app, r); if (s.err) app.toast(s.err); }
    return done(app, res);
  };
})();
