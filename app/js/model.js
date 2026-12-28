/* Namo konfigūratorius — duomenų modelis ir geometrija.
   Vienetai: centimetrai. Plane x į dešinę, y žemyn. 3D: x→x, plano y→z, aukštis→y. */
(function () {
  const N = (window.N = window.N || {});

  N.uid = (p = '') => p + Math.random().toString(36).slice(2, 9);
  N.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  N.round = (v, s = 1) => Math.round(v / s) * s;

  /* ---------- Aukštai ---------- */
  N.LEVEL_RANGE = { min: -2, max: 4 }; // Aruodas (31–36): iki 5 antžeminių aukštų
  N.levelName = (idx) =>
    idx < 0 ? (idx === -1 ? 'Rūsys' : 'Rūsys −2') : idx + 1 + ' aukštas';
  N.levelShort = (idx) => (idx < 0 ? 'R' + -idx : String(idx + 1));

  /* ---------- Naujas projektas ---------- */
  N.newProject = (name = 'Mano namas') => ({
    v: 1,
    id: N.uid('p'),
    name,
    created: Date.now(),
    updated: Date.now(),
    template: null,
    settings: { extWall: 40, intWall: 12, userHeight: 180 },
    levels: [{ idx: 0, height: 280, slab: 30 }],
    rooms: [],
    walls: [],
    openings: [],
    items: [],
    roof: { type: 'gable', pitch: 35, overhang: 50, cover: 'roof-concrete-graphite', exposed: 'flat' },
    exterior: { facade: 'fac-plaster-white', accent: null, plinth: '#55595f', frame: '#2f3338', foundation: 'PAM-01' },
    site: { w: 3000, d: 2400, x: -900, y: -700, fence: 'fence-panel', ground: 'grass' },
    sim: null,
  });

  N.getLevel = (p, idx) => p.levels.find((l) => l.idx === idx);
  N.sortLevels = (p) => p.levels.sort((a, b) => a.idx - b.idx);

  /** Grindų altitudė (cm) nuo 1 aukšto grindų. */
  N.levelZ = (p, idx) => {
    N.sortLevels(p);
    let z = 0;
    if (idx >= 0) {
      for (const l of p.levels) if (l.idx >= 0 && l.idx < idx) z += l.height + l.slab;
      for (const l of p.levels) if (l.idx > 0 && l.idx <= idx && +l.dz) z += +l.dz; // Aruodas (split-level): aukšto grindų poslinkis l.dz, cm (ir visiems aukštesniems)
    } else {
      for (const l of p.levels) if (l.idx < 0 && l.idx >= idx) z -= l.height + l.slab;
      for (const l of p.levels) if (l.idx < 0 && l.idx >= idx && +l.dz) z += +l.dz; // rūsys / cokolinis: poslinkis (pvz. +60 – rūsys aukščiau)
    }
    return z;
  };

  /* ---------- Geometrija ---------- */
  const G = (N.G = {});
  G.dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  G.area = (pts) => {
    let s = 0;
    for (let i = 0, n = pts.length; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s / 2;
  };
  G.absArea = (pts) => Math.abs(G.area(pts));
  G.centroid = (pts) => {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0, n = pts.length; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      const f = p[0] * q[1] - q[0] * p[1];
      a += f; cx += (p[0] + q[0]) * f; cy += (p[1] + q[1]) * f;
    }
    if (Math.abs(a) < 1e-6) {
      const s = pts.reduce((m, p) => [m[0] + p[0], m[1] + p[1]], [0, 0]);
      return [s[0] / pts.length, s[1] / pts.length];
    }
    return [cx / (3 * a), cy / (3 * a)];
  };
  G.bbox = (pts) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) {
      if (p[0] < x0) x0 = p[0]; if (p[1] < y0) y0 = p[1];
      if (p[0] > x1) x1 = p[0]; if (p[1] > y1) y1 = p[1];
    }
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
  };
  G.inPoly = (pt, pts) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if (a[1] > pt[1] !== b[1] > pt[1] && pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  /** Parametras t ir atstumas nuo taško iki atkarpos. */
  G.proj = (a, b, p) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const L2 = dx * dx + dy * dy || 1;
    const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2;
    const tc = N.clamp(t, 0, 1);
    const q = [a[0] + dx * tc, a[1] + dy * tc];
    return { t, tc, q, d: G.dist(p, q), L: Math.sqrt(L2) };
  };
  G.lineDist = (a, b, p) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const L = Math.hypot(dx, dy) || 1;
    return Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / L;
  };
  G.angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  G.rot = (p, ang, c = [0, 0]) => {
    const s = Math.sin(ang), k = Math.cos(ang), x = p[0] - c[0], y = p[1] - c[1];
    return [c[0] + x * k - y * s, c[1] + x * s + y * k];
  };
  G.rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  G.segInter = (p1, p2, p3, p4) => {
    const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]);
    if (Math.abs(d) < 1e-9) return null;
    const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d;
    const u = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
  };
  /** Daugiakampio perimetras. */
  G.perimeter = (pts) => pts.reduce((s, p, i) => s + G.dist(p, pts[(i + 1) % pts.length]), 0);
  /** Item stačiakampio kampai (plane). */
  G.itemPts = (it, w, d) => {
    const a = ((it.rot || 0) * Math.PI) / 180;
    return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map((p) => {
      const r = G.rot(p, a);
      return [r[0] + it.x, r[1] + it.y];
    });
  };
  /** Laiptų anga perdangoje (laiptai iš šio aukšto į aukštesnį), pasaulio koord.: iškilių stačiakampių sąrašas.
   *  L laiptai (N.ITEMS[].stairs === 'L') – du stačiakampiai pagal plan2d stairsSym / stairs.js geometriją (fw = min(110, w/2)):
   *  1) pirmasis maršas su aikštele per visą gylį, 2) antrasis maršas gale; tiesūs, U ir sraigtiniai – visas stačiakampis.
   *  pad – užlaida į visas puses, cm (perdangos patikrai). Dalys nepersidengia (kai pad = 0), todėl jų plotai sumuojami. */
  /** Pusaukščio laiptai (Aruodas, split-level): it.rise – aukštis cm (mažesnis nei aukštas), it.z0 – pradžia nuo aukšto grindų; angos perdangoje nėra, aukštas nesikeičia. */
  N.stairPartial = (it) => !!(it && +it.rise > 0);
  N.stairHoleParts = (it, pad) => {
    if (N.stairPartial(it)) return [];
    const dm = N.itemDims(it), w = dm.w, d = dm.d, e = (pad || 0) / 2;
    const kind = ((N.ITEMS || {})[it.cat] || {}).stairs;
    const a = ((it.rot || 0) * Math.PI) / 180;
    const W = (x0, y0, x1, y1) => [[x0 - e, y0 - e], [x1 + e, y0 - e], [x1 + e, y1 + e], [x0 - e, y1 + e]].map((q) => { const r = G.rot(q, a); return [r[0] + it.x, r[1] + it.y]; });
    if (kind === 'L' || kind === 'Lw') { // Lw – L su pasukamomis pakopomis (stairs.js N.stairWinder): tas pats L pėdsakas
      const fw = Math.min(110, w / 2);
      if (fw < w - 0.5) return [W(-w / 2, -d / 2, -w / 2 + fw, d / 2), W(-w / 2 + fw, -d / 2, w / 2, -d / 2 + fw)];
    }
    return [W(-w / 2, -d / 2, w / 2, d / 2)];
  };
  /** Ta pati anga vienu daugiakampiu (L laiptams – 6 kampų L kontūras, kitiems – stačiakampis); 3D skylėms ir pjūviams. */
  N.stairHoleOutline = (it) => {
    if (N.stairPartial(it)) return [];
    const dm = N.itemDims(it), w = dm.w, d = dm.d;
    const kind = ((N.ITEMS || {})[it.cat] || {}).stairs, fw = Math.min(110, w / 2);
    if ((kind !== 'L' && kind !== 'Lw') || fw >= w - 0.5) return G.itemPts(it, w, d);
    const a = ((it.rot || 0) * Math.PI) / 180;
    return [[-w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, -d / 2 + fw], [-w / 2 + fw, -d / 2 + fw], [-w / 2 + fw, d / 2]]
      .map((q) => { const r = G.rot(q, a); return [r[0] + it.x, r[1] + it.y]; });
  };
  /** Daugiakampio subj ir IŠKILO daugiakampio clip sankirta (Sutherland–Hodgman; kaip core/areas.js clipPoly). */
  G.clipConvex = (subj, clip) => {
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
  };
  G.ccw = (pts) => (G.area(pts) < 0 ? pts.slice().reverse() : pts.slice());

  /* ---------- Kambarių tipai (bazė; pilnas sąrašas catalog.js) ---------- */
  N.isOutdoor = (r) => !!(N.ROOM_TYPES && N.ROOM_TYPES[r.type] && N.ROOM_TYPES[r.type].outdoor);
  /* E13b (app/js/p-erdves.js): erdvės – ne patalpos. 'void' – tuštuma / antresolė (be grindų, apatinė patalpa dvigubo aukščio),
     'attic' – neįrengta pastogė (grindys yra, be apdailos, nešildoma). Abi – aukšto kontūre (sienos ir stogas tęsiasi), bet ne plotas ir ne normos. */
  N.isVoid = (r) => !!r && r.type === 'void';
  N.isAttic = (r) => !!r && r.type === 'attic';
  N.isSpace = (r) => !!r && (r.type === 'void' || r.type === 'attic');
  /** Tuštumos kraštas prie šių tipų patalpų – atviras (be sienos, su turėklu); prie kitų (miegamasis, vonia ir pan.) – siena. */
  N.VOID_OPEN = { void: 1, corridor: 1, hall: 1, living: 1, dining: 1, kitchen: 1, room: 1, office: 1, gym: 1 };

  /* ---------- Sienų skaičiavimas iš kambarių ---------- */
  // talpykla atskira kiekvienam projekto objektui: šablonų miniatiūros nesimaišo su atidarytu projektu
  let cache = new WeakMap();
  N.invalidate = () => { cache = new WeakMap(); };

  const key2 = (p) => p[0] + ',' + p[1];
  const segKey = (a, b) => {
    const ka = key2(a), kb = key2(b);
    return ka < kb ? ka + '|' + kb : kb + '|' + ka;
  };

  /** T26: laikanti siena (po ja – juostinis pamatas): išorinė, pažymėta laikančia (w.bearing === true arba kind 'bearing')
   *  arba ne plonesnė kaip 15 cm (mūrinė vidinė siena). Lengvos pertvaros (< 15 cm, pvz. 12 cm gipso kartono) stovi ant grindų plokštės. */
  N.BEARING_T = 15;
  N.isBearingWall = (w) => !!w && w.kind !== 'fence' && (!!w.ext || w.bearing === true || w.kind === 'bearing' || (w.t || 0) >= N.BEARING_T);
  N.bearingWalls = (p, li) => N.levelGeom(p, li).walls.filter((w) => N.isBearingWall(w) && G.dist(w.a, w.b) > 1);
  /** T34: ar siena w guli ant linijos q ({a, b}) – tarpatramio pasiūlymams (laikančios sienos tąsa žemesniame aukšte) ir p.bearing migracijai: abu galai ≤ 2 cm nuo tiesės ir sutampa ≥ 50 % sienos ilgio. */
  N.onBearLine = (q, w) => {
    const L = G.dist(w.a, w.b), Lq = G.dist(q.a, q.b);
    if (L < 1 || Lq < 1 || G.lineDist(q.a, q.b, w.a) > 2 || G.lineDist(q.a, q.b, w.b) > 2) return false;
    const u = [(q.b[0] - q.a[0]) / Lq, (q.b[1] - q.a[1]) / Lq], s = (v) => (v[0] - q.a[0]) * u[0] + (v[1] - q.a[1]) * u[1];
    return Math.min(Math.max(s(w.a), s(w.b)), Lq) - Math.max(Math.min(s(w.a), s(w.b)), 0) >= 0.5 * L;
  };
  /**
   * Grąžina aukšto sienas: išorines (vienas kambarys iš vienos pusės), vidines (bendros
   * kambarių kraštinės) ir laisvai nupieštas. Taip pat išorės kontūrus.
   */
  N.levelGeom = (p, li) => {
    let pc = cache.get(p);
    if (!pc || pc.rev !== (p._rev || 0)) { pc = { rev: p._rev || 0, m: new Map() }; cache.set(p, pc); }
    const ck = li;
    if (pc.m.has(ck)) return pc.m.get(ck);
    const S = p.settings;
    const indoor = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
    const verts = [];
    indoor.forEach((r) => r.pts.forEach((v) => verts.push(v)));
    const map = new Map();
    indoor.forEach((r) => {
      const n = r.pts.length;
      for (let i = 0; i < n; i++) {
        const a = r.pts[i], b = r.pts[(i + 1) % n];
        const L = G.dist(a, b);
        if (L < 1) continue;
        const sp = [{ t: 0, v: a }, { t: 1, v: b }];
        for (const v of verts) {
          const pr = G.proj(a, b, v);
          if (pr.t > 1e-6 && pr.t < 1 - 1e-6 && pr.d < 0.75) sp.push({ t: pr.t, v });
        }
        sp.sort((x, y) => x.t - y.t);
        for (let k = 0; k < sp.length - 1; k++) {
          const p1 = sp[k].v, p2 = sp[k + 1].v;
          if (G.dist(p1, p2) < 0.5) continue;
          const kk = segKey(p1, p2);
          let e = map.get(kk);
          if (!e) { e = { a: p1, b: p2, rooms: [], at: {} }; map.set(kk, e); }
          if (!e.rooms.includes(r.id)) { e.rooms.push(r.id); e.at[r.id] = [i, sp[k].t, sp[k + 1].t]; } // V2-E3: kraštinė ir padėtis – sienos raktui
        }
      }
    });
    const raw = [...map.values()].map((e) => ({ a: e.a, b: e.b, rooms: e.rooms, ext: e.rooms.length === 1, at: e.at }));
    // V2-E3: stabilūs sienų raktai w:<A>|<B|ext>:<n> ir wallProps (core/walls.js); be jo – kaip v1
    const W = N.Core && N.Core.walls;
    if (W) { W.assignKeys(raw); raw.forEach((s) => (s.sig = W.sig(p, s.key))); }

    // Išorės kontūrai iš išorinių atkarpų
    const loops = chainLoops(raw.filter((s) => s.ext));

    // E13b: tuštumos kraštas prie atviros patalpos (koridorius, svetainė…) – be sienos; prie kitos patalpos (ne tuštumos) – turėklas
    const byId = new Map(indoor.map((r) => [r.id, r]));
    const openSeg = (s) => s.rooms.length === 2 && s.rooms.some((id) => N.isVoid(byId.get(id))) && s.rooms.every((id) => N.VOID_OPEN[(byId.get(id) || {}).type]);
    const rails = raw.filter((s) => openSeg(s) && !s.rooms.every((id) => N.isVoid(byId.get(id)))).map((s) => ({ a: s.a, b: s.b, rooms: s.rooms }));

    // Sujungiame kolinearias atkarpas tos pačios rūšies
    const merged = mergeCollinear(rails.length || indoor.some(N.isVoid) ? raw.filter((s) => !openSeg(s)) : raw);
    const walls = merged.map((s, i) => ({
      id: 'd' + li + '_' + i,
      a: s.a, b: s.b,
      t: s.ext ? S.extWall : S.intWall,
      ext: s.ext,
      derived: true,
      rooms: s.rooms,
      ...(W && s.keys ? { key: s.keys[0], keys: s.keys } : null),
    }));
    p.walls.filter((w) => w.level === li).forEach((w) =>
      walls.push({ id: w.id, a: w.a, b: w.b, t: w.t || S.intWall, ext: !!w.ext, derived: false, rooms: [], kind: w.kind || 'wall', bearing: w.bearing === true, ...(W ? { key: 'm:' + w.id } : null) })
    );
    if (W) walls.forEach((w) => W.apply(p, w)); // storis = Σ sluoksnių (numatytieji – 40 / 12 cm kaip v1), bearing iš wallProps
    const res = { walls, loops, rooms: indoor, raw, rails };
    res.openings = attachOpenings(p, li, walls);
    pc.m.set(ck, res);
    return res;
  };

  function chainLoops(segs) {
    const adj = new Map();
    const add = (k, s) => { if (!adj.has(k)) adj.set(k, []); adj.get(k).push(s); };
    segs.forEach((s) => { add(key2(s.a), s); add(key2(s.b), s); });
    const used = new Set();
    const loops = [];
    for (const s0 of segs) {
      if (used.has(s0)) continue;
      const loop = [s0.a];
      let cur = s0, end = s0.b;
      used.add(s0);
      let guard = 0;
      while (guard++ < 10000) {
        if (key2(end) === key2(loop[0])) break;
        loop.push(end);
        const nxt = (adj.get(key2(end)) || []).find((s) => !used.has(s));
        if (!nxt) break;
        used.add(nxt);
        end = key2(nxt.a) === key2(end) ? nxt.b : nxt.a;
        cur = nxt;
      }
      if (loop.length >= 3) loops.push(simplify(loop));
    }
    loops.sort((a, b) => G.absArea(b) - G.absArea(a));
    return loops;
  }

  /** Pašalina kolinearius tarpinius taškus. */
  function simplify(pts) {
    const out = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
      if (G.lineDist(a, c, b) > 0.5) out.push(b);
    }
    return out.length >= 3 ? out : pts;
  }
  N.simplify = simplify;

  function mergeCollinear(segs) {
    const groups = new Map();
    for (const s of segs) {
      let a = s.a, b = s.b;
      let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (ang < -1e-9) ang += Math.PI;
      if (ang >= Math.PI - 1e-9) ang -= Math.PI;
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const off = a[0] * -dy + a[1] * dx;
      const k = (s.ext ? 'e' : 'i') + Math.round(ang * 1000) + ':' + Math.round(off * 2) + (s.sig ? '#' + s.sig : ''); // V2-E3: skirtingi wallProps nesujungiami
      const ta = a[0] * dx + a[1] * dy, tb = b[0] * dx + b[1] * dy;
      const kk = s.key ? [s.key] : undefined;
      const item = ta <= tb ? { s0: ta, s1: tb, a, b, rooms: s.rooms, ext: s.ext, keys: kk } : { s0: tb, s1: ta, a: b, b: a, rooms: s.rooms, ext: s.ext, keys: kk };
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(item);
    }
    const out = [];
    for (const arr of groups.values()) {
      arr.sort((x, y) => x.s0 - y.s0);
      let cur = null;
      for (const it of arr) {
        if (cur && Math.abs(it.s0 - cur.s1) < 0.75) {
          cur.s1 = it.s1; cur.b = it.b;
          it.rooms.forEach((r) => { if (!cur.rooms.includes(r)) cur.rooms.push(r); });
          if (cur.keys && it.keys) it.keys.forEach((q) => { if (!cur.keys.includes(q)) cur.keys.push(q); });
        } else {
          if (cur) out.push(cur);
          cur = { ...it, rooms: it.rooms.slice(), keys: it.keys && it.keys.slice() };
        }
      }
      if (cur) out.push(cur);
    }
    return out;
  }

  /** Pririša duris ir langus prie artimiausios sienos. */
  function attachOpenings(p, li, walls) {
    const res = [];
    for (const o of p.openings) {
      if (o.level !== li) continue;
      let best = null;
      for (const w of walls) {
        if (w.kind === 'fence') continue;
        const pr = G.proj(w.a, w.b, [o.x, o.y]);
        if (pr.t < -0.02 || pr.t > 1.02) continue;
        if (pr.d > w.t / 2 + 25) continue;
        if (!best || pr.d < best.d) best = { w, pr, d: pr.d };
      }
      if (!best) { res.push({ o, wall: null }); continue; }
      const L = best.pr.L;
      const half = Math.min(o.w / 2, L / 2);
      const along = N.clamp(best.pr.t * L, half, L - half);
      res.push(best.w.key ? { o, wall: best.w, along, L, key: best.w.key } : { o, wall: best.w, along, L }); // V2-E3: sienos raktas + atstumas nuo jos pradžios
    }
    return res;
  }

  /** Grynasis patalpos plotas, m² – plonas apvalkalas į N.Core.areas (core/areas.js, V2-E2): vidiniai sienų paviršiai, be laiptų angos;
   *  lauko zonai – jos plotas. Rodomas patalpos plotas (be dalies žemiau 1,6 m) – N.Core.areas.roomArea. */
  N.roomNetArea = (p, r) => N.Core.areas.roomNetArea(p, r);
  /** Patalpos poligono plotas iki sienų ašių, m² (ne grynasis plotas – tik geometrijai ir kiekiams). */
  N.roomArea = (r) => G.absArea(r.pts) / 1e4;

  /**
   * Stačiakampių dengimas: sritis = ∪(inc) − ∪(exc). Ortogonaliems planams tikslu,
   * kitiems – artinys pagal langelių centrus.
   */
  N.coverRects = (inc, exc = []) => {
    const xs = new Set(), ys = new Set();
    [...inc, ...exc].forEach((poly) => poly.forEach((v) => { xs.add(v[0]); ys.add(v[1]); }));
    const X = [...xs].sort((a, b) => a - b), Y = [...ys].sort((a, b) => a - b);
    if (X.length < 2 || Y.length < 2) return [];
    const base = coverCells(inc, exc, X, Y);
    // Kokybė 7 (fuzz „trikampis be stogo“): įstrižų sienų planui langelių centrai gali visai nepataikyti į sritį (trikampis – 0 langelių,
    // plokščias stogas be plokštės) – tada pridedama tarpinių linijų (≤ 40 ruožų kraštinei) ir imamas laiptuotas artinys.
    // Ortogonaliems planams ir bent pusiau padengtiems (≥ 50 %, T61 tikslumas-stogai) – kaip anksčiau.
    const skew = [...inc, ...exc].some((P) => P.some((a, k) => { const b = P[(k + 1) % P.length]; return Math.abs(b[0] - a[0]) > 0.5 && Math.abs(b[1] - a[1]) > 0.5; }));
    if (!skew) return base;
    const fill = (S) => { const o = new Set(S), lo = S[0], hi = S[S.length - 1], st = Math.max(10, (hi - lo) / 40); for (let v = lo + st; v < hi - 1; v += st) o.add(Math.round(v)); return [...o].sort((a, b) => a - b); };
    const fine = coverCells(inc, exc, fill(X), fill(Y)), ar = (R) => R.reduce((s, r) => s + (r[2] - r[0]) * (r[3] - r[1]), 0);
    return ar(base) >= 0.5 * ar(fine) ? base : fine; // T61: rankiniai stogų plotai skaičiuoti su base – smulkesnis tik kai base beveik nėra (trikampis)
  };
  function coverCells(inc, exc, X, Y) {
    const nx = X.length - 1, ny = Y.length - 1;
    const on = [];
    for (let j = 0; j < ny; j++) {
      on[j] = [];
      for (let i = 0; i < nx; i++) {
        const c = [(X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2];
        on[j][i] = inc.some((q) => G.inPoly(c, q)) && !exc.some((q) => G.inPoly(c, q));
      }
    }
    const used = on.map((r) => r.map(() => false));
    const rects = [];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        if (!on[j][i] || used[j][i]) continue;
        let i2 = i;
        while (i2 + 1 < nx && on[j][i2 + 1] && !used[j][i2 + 1]) i2++;
        let j2 = j;
        outer: while (j2 + 1 < ny) {
          for (let k = i; k <= i2; k++) if (!on[j2 + 1][k] || used[j2 + 1][k]) break outer;
          j2++;
        }
        for (let jj = j; jj <= j2; jj++) for (let k = i; k <= i2; k++) used[jj][k] = true;
        rects.push([X[i], Y[j], X[i2 + 1], Y[j2 + 1]]);
      }
    return rects;
  }

  /** Aukšto vidinių patalpų daugiakampiai. */
  N.levelPolys = (p, li) => p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3).map((r) => r.pts);

  /** T40: kiek laisvai statomos pertvaros ilgio yra už namo kontūro, cm (0 – visa namo viduje).
   *  Taškas laikomas viduje, jei jis aukšto patalpoje arba ne toliau kaip pusė išorinės sienos storio + 2 cm nuo patalpos krašto
   *  (pertvara gali remtis į išorinę sieną). Lauko zonos (terasa, takai) – ne namo vidus. */
  N.partitionOutside = (p, w) => {
    if (!w || !w.a || !w.b || w.kind === 'fence' || w.kind === 'rail') return 0; // tvoros ir turėklai – lauko elementai
    const polys = N.levelPolys(p, w.level);
    const L = G.dist(w.a, w.b);
    if (L < 1) return 0;
    const tol = ((p.settings && p.settings.extWall) || 40) / 2 + 2;
    const inside = (q) => polys.some((P) => G.inPoly(q, P) || P.some((v, i) => G.proj(v, P[(i + 1) % P.length], q).d <= tol));
    const n = Math.max(2, Math.ceil(L / 5));
    let out = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n, q = [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t];
      if (!inside(q)) out += ((i === 0 || i === n ? 0.5 : 1) * L) / n;
    }
    return out;
  };

  /** Aukščiausias aukštas, turintis patalpų. */
  N.topLevel = (p) => {
    // E4 (S3): tas pats rezultatas be masyvų kūrimo (kviečiama dešimtis tūkstančių kartų: N.Attic.info → keyOf kiekviename taške)
    let best = null;
    for (const l of p.levels) {
      const i = l.idx;
      if (i >= 0 && (best == null || i > best) && p.rooms.some((r) => r.level === i && !N.isOutdoor(r) && r.pts.length >= 3)) best = i;
    }
    return best == null ? 0 : best;
  };
  N.groundLevels = (p) => !p || !p.levels ? [] : p.levels.map((l) => l.idx).filter((i) => i >= 0 && N.levelPolys(p, i).length).sort((a, b) => a - b);

  /** Namo kontūro bbox visuose aukštuose. */
  N.houseBBox = (p) => {
    const pts = [];
    p.rooms.forEach((r) => r.pts.forEach((v) => pts.push(v)));
    p.items.forEach((it) => pts.push([it.x, it.y]));
    if (!pts.length) return { x0: 0, y0: 0, x1: 1000, y1: 800, w: 1000, h: 800 };
    return G.bbox(pts);
  };

  /* ---------- Istorija (atšaukti / pakartoti) ---------- */
  N.History = class {
    constructor(onChange) { this.u = []; this.r = []; this.onChange = onChange; this.last = null; }
    reset(p) { this.u = []; this.r = []; this.last = JSON.stringify(strip(p)); }
    commit(p) {
      const s = JSON.stringify(strip(p));
      if (s === this.last) return false;
      if (this.last) this.u.push(this.last);
      if (this.u.length > 150) this.u.shift();
      this.r = [];
      this.last = s;
      return true;
    }
    undo() { if (!this.u.length) return null; this.r.push(this.last); this.last = this.u.pop(); return JSON.parse(this.last); }
    redo() { if (!this.r.length) return null; this.u.push(this.last); this.last = this.r.pop(); return JSON.parse(this.last); }
  };
  // sim ir rfi (GRK-16 pastabos) – ne modelio dalis: atšaukimas jų nekeičia
  function strip(p) { const { _rev, updated, sim, rfi, ...rest } = p; return rest; }

  /* Svetimas ar sugadintas projektas (importas, #perziura nuoroda, pastabų failas): tekstas, kuris įrašytas į HTML galėtų tapti žyma ar
     įvykio atributu, padaromas nekenksmingas. Keitimas vienodas visur, todėl id ir nuorodos į jį lieka sutampančios; paprastas tekstas
     (R<5, 3 < 4, "kabutės") nekeičiamas. */
  const TAG = /<\s*[a-z!\/?]|^\s*(javascript|vbscript)\s*:/i, QUO = /["'`]/, EVT = /\bon[a-z]+\s*=/i;
  const BAD = { test: (s) => TAG.test(s) || (QUO.test(s) && EVT.test(s)) };
  const FIX = { '<': '‹', '>': '›', '"': '”', "'": '’', '`': '’', '&': '＆' };
  const safeText = (s) => {
    if (s.startsWith('data:')) return /["'<>`]/.test(s) ? s.replace(/["'<>`]/g, (c) => '%' + c.charCodeAt(0).toString(16)) : s;
    return BAD.test(s) ? s.replace(/^\s*(javascript|vbscript)\s*:/i, '$1 ').replace(/[<>"'`&]/g, (c) => FIX[c]) : s;
  };
  N.safeData = (o) => {
    if (typeof o === 'string') return safeText(o);
    if (!o || typeof o !== 'object') return o;
    const st = [o], seen = new Set([o]);
    while (st.length) {
      const q = st.pop();
      for (const k of Object.keys(q)) {
        let v = q[k], key = k;
        if (typeof v === 'string') { const w = safeText(v); if (w !== v) q[k] = v = w; } else if (v && typeof v === 'object' && !seen.has(v)) { seen.add(v); st.push(v); }
        if (!Array.isArray(q) && (key = safeText(k)) !== k) { delete q[k]; q[key] = v; }
      }
    }
    return o;
  };

  /** Projekto migracija / taisymas įkeliant. */
  N.normalize = (p) => {
    N.safeData(p);
    const d = N.newProject(p.name || 'Mano namas');
    const out = Object.assign(d, p);
    out.settings = Object.assign(N.newProject().settings, p.settings || {});
    out.roof = Object.assign(N.newProject().roof, p.roof || {});
    out.exterior = Object.assign(N.newProject().exterior, p.exterior || {});
    out.site = Object.assign(N.newProject().site, p.site || {});
    ['rooms', 'walls', 'openings', 'items'].forEach((k) => (out[k] = Array.isArray(p[k]) ? p[k] : []));
    if (!Array.isArray(out.levels) || !out.levels.length) out.levels = [{ idx: 0, height: 280, slab: 30 }];
    out._rev = (p._rev || 0) + 1;
    // V2-E3: v1 projektas → schema 2. Jau migruotas (schema 2) – nemigruojamas dar kartą: atšaukimo / pakartojimo būsena (App.restore)
    // turi likti tiksliai tokia, kokia įrašyta istorijoje (SCN-10); įkeliant iš saugyklos storage.js migruoja visada.
    if (N.Core && N.Core.migrate && out.schema !== (N.Core.SCHEMA || 2)) N.Core.migrate(out);
    if (N.Apsaugos) N.Apsaugos.sanitize(out); // E12: sugadinti duomenys (NaN, < 3 taškai, dubliai) neįsileidžiami
    return out;
  };

  /** Kopija be laikinų laukų. */
  N.clone = (o) => JSON.parse(JSON.stringify(o));
})();
