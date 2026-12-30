/* Namo konfigūratorius — inžinerinės sistemos.
   Elektra, vandentiekis ir kanalizacija, vėdinimas, šildymas: automatinis pasiūlymas iš plano ir baldų,
   redaguojami taškai (p.eng), kiekiai sąmatai, plano sluoksnis ir PDF lapai.
   Vienetai: cm. Taisyklės supaprastintos – tai projektavimo pasiūlymas, ne darbo projektas. */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;
  const Eng = (N.Eng = {});
  const esc = (s) => (N.esc ? N.esc(s) : String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));

  Eng.LAYERS = { elec: 'Elektra', plumb: 'Vanduo ir kanalizacija', vent: 'Vėdinimas', heat: 'Šildymas' };
  const COL = { elec: '#e0561b', cold: '#1f78d1', hot: '#d93025', sewer: '#8a5a2b', sup: '#0f9d58', ext: '#c08a12', heat: '#e8710a', ink: '#111317' };
  Eng.COL = COL;

  /* ---------- Pagalbinės ---------- */
  const uid = (p) => p + Math.random().toString(36).slice(2, 9);
  /** Lietuviška daugiskaita: 1 (21, 31…) – a, 2–9 – b, 10–20 ir kt. – c. */
  const pl = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
  Eng.pl = pl;
  const r1 = (v) => Math.round(v);
  const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mulv = (a, k) => [a[0] * k, a[1] * k];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const RT = (r) => N.ROOM_TYPES[r.type] || N.ROOM_TYPES.room;
  const lvl = (p, i) => N.getLevel(p, i) || { height: 280, slab: 30 };
  const indoor = (p, li) => p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
  const itemsIn = (p, r) => p.items.filter((it) => it.level === r.level && G.inPoly([it.x, it.y], r.pts));
  const roomAt = (p, li, pt) => indoor(p, li).find((r) => G.inPoly(pt, r.pts));
  const utilities = (p) => Object.assign({ water: 'city', sewer: 'city', solar: 0, heat: 'INZ-02', recup: true, emit: 'ufh' }, p.utilities || {});

  /** Sieninio taško vieta išilgai kraštinės: dėžutė telpa sienoje (≥ 8 cm nuo gretimos sienos paviršiaus) ir nepatenka į duris ar langą (z – aukštis, cm; h – pusė dėžutės). */
  function wallSpot(e, s, ops, z, busy, m = 8, pad = 10) {
    const lo = e.s0 + m, hi = e.s1 - m; if (hi <= lo) return e.len / 2;
    const bl = (ops || []).filter((q) => q.e === e && (q.o.kind === 'door' || (z != null && z > (q.o.sill || 0) - 5 && z < (q.o.sill || 0) + (q.o.h || 140) + 5))).map((q) => [q.s - q.o.w / 2 - pad, q.s + q.o.w / 2 + pad]);
    const near = (busy || []).filter((v) => v > lo - 20 && v < hi + 20), apart = (v) => !near.some((b) => Math.abs(b - v) < 8); // kita dėžutė tame pačiame aukštyje
    const free = (v) => v >= lo - 0.01 && v <= hi + 0.01 && !bl.some((b) => v > b[0] + 0.01 && v < b[1] - 0.01);
    s = N.clamp(s, lo, hi); if (free(s) && apart(s)) return s;
    const c = [s].concat(bl.flat(), near.flatMap((b) => [b - 14, b + 14, b - 28, b + 28])).filter(free).sort((a, b) => Math.abs(a - s) - Math.abs(b - s)); return c.find(apart) != null ? c.find(apart) : c.length ? c[0] : s;
  }
  /** Kambario kraštinės (prieš laikrodžio rodyklę), su sienos storiu ir normale į vidų. */
  function roomEdges(p, g, r) {
    const pts = G.ccw(r.pts);
    const S = p.settings;
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const len = G.dist(a, b);
      if (len < 5) continue;
      const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      const n = [-u[1], u[0]];
      // kraštinė gali būti iš kelių atkarpų: tikriname kelis taškus
      let ext = false;
      for (const f of [0.25, 0.5, 0.75]) {
        const m = lerp(a, b, f);
        const seg = g.raw.find((s) => G.proj(s.a, s.b, m).d < 1 && s.rooms.includes(r.id));
        if (!seg || seg.ext) ext = true;
      }
      out.push({ a, b, len, u, n, t: ext ? S.extWall : S.intWall, ext, i, s0: 0, s1: len });
    }
    // sienos paviršiaus pradžia ir pabaiga: vidiniame kampe gretima siena užima pusę savo storio (kraštinės – sienų ašys)
    out.forEach((e, k) => {
      const q = out[(k - 1 + out.length) % out.length], w = out[(k + 1) % out.length], cr = (m, z) => m.u[0] * z.u[1] - m.u[1] * z.u[0];
      if (cr(q, e) > 0.2) e.s0 = q.t / 2; if (cr(e, w) > 0.2) e.s1 = e.len - w.t / 2;
    });
    return out;
  }
  const ePt = (e, s, off = 4) => [e.a[0] + e.u[0] * s + e.n[0] * (e.t / 2 + off), e.a[1] + e.u[1] * s + e.n[1] * (e.t / 2 + off)];
  const eAng = (e) => Math.round((Math.atan2(e.n[1], e.n[0]) * 180) / Math.PI);

  /** Angos kambario kraštinėse. */
  function roomOpenings(g, edges) {
    const res = [];
    g.openings.forEach((x) => {
      if (!x.wall) return;
      const fr = N.openingFrame(x);
      let best = null;
      edges.forEach((e) => {
        const pr = G.proj(e.a, e.b, fr.c);
        if (pr.d < e.t / 2 + 6 && pr.t > -0.01 && pr.t < 1.01 && (!best || pr.d < best.d)) best = { e, s: pr.t * e.len, d: pr.d };
      });
      if (best) res.push({ x, o: x.o, e: best.e, s: best.s, fr });
    });
    return res;
  }

  /** Baldų užstatytos sienų atkarpos (už spintos rozetės nededame). */
  const NOBLOCK = new Set(['rug', 'plant', 'chair', 'stool', 'floorLamp', 'socket', 'officeChair', 'ceilingLight', 'pendant', 'mirror', 'towel']);
  function itemBlocks(its, edges) {
    const bl = new Map(edges.map((e) => [e, []]));
    its.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c || c.ceiling || NOBLOCK.has(c.model)) return;
      const dm = N.itemDims(it);
      const fp = G.itemPts(it, dm.w, dm.d);
      edges.forEach((e) => {
        let near = false, s0 = Infinity, s1 = -Infinity;
        fp.forEach((q) => {
          const pr = G.proj(e.a, e.b, q);
          if (G.lineDist(e.a, e.b, q) - e.t / 2 < 30) near = true;
          s0 = Math.min(s0, pr.t * e.len); s1 = Math.max(s1, pr.t * e.len);
        });
        if (near && s1 > 0 && s0 < e.len) bl.get(e).push([s0 - 5, s1 + 5]);
      });
    });
    return bl;
  }
  function freeSpots(e, ops, blocks, margin = 30, step = 20) {
    const bl = [[-1e9, margin], [e.len - margin, 1e9], ...(blocks || [])];
    ops.forEach((q) => {
      if (q.e !== e) return;
      if (q.o.kind === 'door') bl.push([q.s - q.o.w / 2 - 20, q.s + q.o.w / 2 + 20]);
      else if ((q.o.sill || 0) < 45) bl.push([q.s - q.o.w / 2 - 5, q.s + q.o.w / 2 + 5]);
    });
    const out = [];
    for (let s = margin; s <= e.len - margin + 0.1; s += step) if (!bl.some((b) => s > b[0] && s < b[1])) out.push(s);
    return out;
  }
  function onWall(R, pt) {
    let best = null;
    R.edges.forEach((e) => {
      const pr = G.proj(e.a, e.b, pt);
      if (!best || pr.d < best.d) best = { e, s: N.clamp(pr.t * e.len, 12, e.len - 12), d: pr.d };
    });
    return best;
  }
  /** virtuvės planuotojo modulio rūšis (kitchen.js: km-* daiktai su km) arba null */
  const kmOf = (it) => (/^km-/.test(it.cat) && (it.km || (N.ITEMS[it.cat] || {}).km)) || null;
  function itemBack(it) {
    const dm = N.itemDims(it);
    const a = ((it.rot || 0) * Math.PI) / 180;
    const v = G.rot([0, -dm.d / 2], a);
    return { p: [it.x + v[0], it.y + v[1]], dir: G.rot([1, 0], a), dm };
  }
  function doorSides(x) {
    const { n, c } = N.openingFrame(x);
    const o = x.o;
    const sg = o.flip ? -1 : 1;
    const f = [-n[0] * sg, -n[1] * sg];
    const right = [-f[1], f[0]], left = [f[1], -f[0]];
    const hv = o.hinge === 'r' ? right : left;
    return { c, hinge: add2(c, mulv(hv, o.w / 2)), lock: add2(c, mulv(hv, -o.w / 2)) };
  }

  /* ---------- Stabili tvarka (TK-303) ----------
     Inžinerinis pasiūlymas neturi priklausyti nuo p.rooms / p.items tvarkos masyve (patalpų ir daiktų id – atsitiktiniai,
     tvarka – piešimo eilė). Prieš generuojant masyvai surikiuojami pagal geometriją:
       patalpos – aukštas ↑, kontūro (sienų ašių) plotas ↓ (didžiausia to paties tipo patalpa – pagrindinė: pagrindinis koridorius,
                  didžiausia techninė patalpa), centroidas y ↑, x ↑, tipas, kontūro taškai;
       daiktai  – aukštas ↑, x ↑, y ↑, katalogo kodas, posūkis, plotis, gylis;
     lygybės – pagal geometrinį raktą, ne pagal id. Plotai apvalinami iki 1 cm², koordinatės – iki 0,1 cm (slankiojo kablelio triukšmas
     nekeičia tvarkos). Tos pačios geometrijos ir tipo patalpos (daiktai) – tarpusavyje sukeičiamos be pasekmių kiekiams. */
  const rKey = (r) => {
    const pts = r.pts || [];
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) { const u = pts[i], v = pts[(i + 1) % pts.length], c = u[0] * v[1] - v[0] * u[1]; a += c; cx += (u[0] + v[0]) * c; cy += (u[1] + v[1]) * c; }
    const A = Math.abs(a) / 2;
    const c = Math.abs(a) > 1e-9 ? [cx / (3 * a), cy / (3 * a)] : pts.length ? [pts.reduce((s, v) => s + v[0], 0) / pts.length, pts.reduce((s, v) => s + v[1], 0) / pts.length] : [0, 0];
    return { lv: r.level || 0, A: Math.round(A), cx: Math.round(c[0] * 10) / 10, cy: Math.round(c[1] * 10) / 10, s: (r.type || '') + '|' + JSON.stringify(pts) };
  };
  const cmpRoomKey = (a, b) => a.lv - b.lv || b.A - a.A || a.cy - b.cy || a.cx - b.cx || (a.s < b.s ? -1 : a.s > b.s ? 1 : 0);
  /** Patalpos stabilia (geometrine) tvarka; li – tik to aukšto. */
  Eng.stableRooms = (p, li) => (p.rooms || []).filter((r) => li == null || r.level === li).map((r) => ({ r, k: rKey(r) })).sort((x, y) => cmpRoomKey(x.k, y.k)).map((x) => x.r);
  const r01 = (v) => Math.round((+v || 0) * 10) / 10;
  const iKey = (it) => ({ lv: it.level || 0, x: r01(it.x), y: r01(it.y), s: [it.cat || '', r01(it.rot), r01(it.w), r01(it.d), it.type || '', it.v || ''].join('|') });
  /** Daiktai stabilia tvarka: (aukštas, x, y, kodas…). */
  Eng.stableItems = (p) => (p.items || []).map((it) => ({ it, k: iKey(it) })).sort((a, b) => a.k.lv - b.k.lv || a.k.x - b.k.x || a.k.y - b.k.y || (a.k.s < b.k.s ? -1 : a.k.s > b.k.s ? 1 : 0)).map((x) => x.it);
  /** Paviršinė projekto kopija su surikiuotais p.rooms ir p.items (tie patys objektai – id ir nuorodos išlieka).
      Kopija įsimenama (kol nepasikeitė plano parašas ir visi p laukai – tie patys objektai), kad jos levelGeom ir plotų podėliai
      būtų naudojami pakartotinai (generavimas ir tranšėjos – ta pati kopija). */
  const canonCache = new WeakMap();
  function canon(p) {
    if (!p || p._canon) return p;
    const sig = Eng.sig(p), keys = Object.keys(p);
    const c = canonCache.get(p);
    if (c && c.sig === sig && c.n === keys.length && c.rooms === p.rooms && c.nr === p.rooms.length && c.items === p.items && c.ni === p.items.length
      && keys.every((k) => k === 'rooms' || k === 'items' || c.q[k] === p[k])) return c.q;
    const q = Object.assign({}, p, { rooms: Eng.stableRooms(p), items: Eng.stableItems(p), _canon: true });
    canonCache.set(p, { sig, n: keys.length, rooms: p.rooms, nr: p.rooms.length, items: p.items, ni: p.items.length, q });
    return q;
  }
  Eng.canon = canon;

  /* ---------- Kontekstas ---------- */
  function context(p0) {
    const p = canon(p0); // TK-303: visi inžinerijos skaičiavimai (generavimas, grandinės, šildymas, tranšėjos) – stabilia tvarka
    const levels = p.levels.map((l) => l.idx).filter((i) => indoor(p, i).length).sort((a, b) => a - b);
    const L = {};
    levels.forEach((li) => {
      const g = N.levelGeom(p, li);
      const rooms = indoor(p, li).map((r) => {
        const edges = roomEdges(p, g, r);
        const its = itemsIn(p, r);
        return { r, li, type: r.type, T: RT(r), edges, ops: roomOpenings(g, edges), its, area: N.roomNetArea(p, r), lp: N.labelPoint(r.pts), blocks: itemBlocks(its, edges) };
      });
      L[li] = { li, g, rooms, H: lvl(p, li).height, z: N.levelZ(p, li) };
    });
    const g0 = levels.includes(0) ? 0 : levels.find((i) => i >= 0) != null ? levels.find((i) => i >= 0) : levels[0];
    const order = [0, -1, 1, -2, 2].filter((i) => levels.includes(i));
    const inside = (li, q) => (L[li] ? L[li].rooms.some((R) => G.inPoly(q, R.r.pts)) : false);
    const inExtWall = (li, q) => (L[li] ? L[li].g.raw.some((sg) => sg.ext && G.proj(sg.a, sg.b, q).d < p.settings.extWall / 2 - 1) : false);
    return { p, levels, L, U: utilities(p), g0, order, inside, inExtWall, outdoor: p.rooms.filter((r) => N.isOutdoor(r) && r.level === 0), street: streetSide(p).side };
  }
  /** TK-303: pirmas pagal pageidaujamą tipą ir aukštą (0, −1, 1, …); kai tame aukšte kelios to paties tipo patalpos – arčiausiai
      įvadų pusės (gatvės pusė kaip lauko tinklų trasoms, streetSide: p.site.street, įvažiavimas, kitaip pietūs), kad įvadiniai kabeliai ir
      vamzdžiai iki skydo, šilumos šaltinio ir rekuperatoriaus būtų trumpiausi; skirtumas ≤ 50 cm – stabili tvarka (didesnė patalpa, centroidas). */
  function pickRoom(C, prefs) {
    const ax = { S: (c) => c[1], N: (c) => -c[1], E: (c) => c[0], W: (c) => -c[0] }[C.street] || ((c) => c[1]);
    for (const t of prefs) for (const li of C.order) {
      let best = null, bv = -Infinity;
      C.L[li].rooms.forEach((R) => { if (R.type !== t) return; const k = rKey(R.r), v = ax([k.cx, k.cy]); if (!best || v > bv + 50) { best = R; bv = v; } });
      if (best) return best;
    }
    return null;
  }
  function interiorSpot(R, near) {
    let best = null;
    const edges = R.edges.filter((e) => !e.ext).length ? R.edges.filter((e) => !e.ext) : R.edges;
    edges.forEach((e) => freeSpots(e, R.ops, R.blocks.get(e), 40).forEach((s) => {
      const q = ePt(e, s, 4);
      const d = near ? G.dist(q, near) : s;
      if (!best || d < best.d) best = { e, s, q, d };
    }));
    if (!best) { const e = edges[0]; best = { e, s: e.len / 2, q: ePt(e, e.len / 2, 4) }; }
    return best;
  }
  /** Artimiausias išorinės sienos taškas (lauko pusė). */
  function extFace(C, li, pt) {
    let best = null;
    (C.L[li] ? C.L[li].rooms : []).forEach((R) => R.edges.filter((e) => e.ext).forEach((e) => {
      const pr = G.proj(e.a, e.b, pt);
      const s = N.clamp(pr.t * e.len, 40, e.len - 40);
      const q = ePt(e, s, 0);
      const d = G.dist(q, pt);
      if (!best || d < best.d) best = { R, e, s, d, inside: ePt(e, s, 4), outside: ePt(e, s, -e.t - 12), wall: [e.a[0] + e.u[0] * s, e.a[1] + e.u[1] * s] };
    }));
    return best;
  }

  /* ---------- Kelių grafas sienomis ---------- */
  /** Kirtimai per koridorius ir holus (nuotekoms grunte po grindimis): nuo sienų mazgų ir prietaisų statmenai iki priešingos sienos, iki 4 m. */
  function addCross(segs, rooms) {
    const pts = segs.flatMap((s) => [s.a, s.b, ...s.cuts.map((c) => c.q)]), out = [], seen = new Set(), key = (a, b) => [a, b].map((q) => Math.round(q[0]) + ',' + Math.round(q[1])).sort().join('|');
    const cut = (q) => segs.forEach((s) => { const pr = G.proj(s.a, s.b, q); if (pr.d < 2 && pr.t > 0 && pr.t < 1) s.cuts.push({ t: pr.t, q }); });
    rooms.forEach((R) => R.edges.forEach((e) => pts.forEach((q) => {
      const pr = G.proj(e.a, e.b, q); if (pr.d > 2) return;
      let h = null;
      R.edges.forEach((f) => { // priešinga lygiagreti siena
        const v = [f.a[0] - q[0], f.a[1] - q[1]], d = v[0] * e.n[0] + v[1] * e.n[1]; if (f === e || Math.abs(f.u[0] * e.n[0] + f.u[1] * e.n[1]) > 0.01 || d < 60 || d > 400) return;
        const x = [q[0] + e.n[0] * d, q[1] + e.n[1] * d]; if (G.proj(f.a, f.b, x).d < 1 && (!h || d < h.d)) h = { d, x };
      });
      if (!h || !G.inPoly([q[0] + e.n[0] * h.d / 2, q[1] + e.n[1] * h.d / 2], R.r.pts)) return;
      const k = key(q, h.x); if (seen.has(k)) return; seen.add(k); out.push([q, h.x]);
    })));
    out.forEach(([a, b]) => { cut(a); cut(b); });
    out.forEach(([a, b]) => segs.push({ a, b, ext: false, cuts: [], add: 50 })); // 50 cm atsarga – palei sieną, jei beveik tiek pat
  }
  const crossRooms = (C, li) => (li === C.g0 && !C.levels.some((x) => x < li) ? C.L[li].rooms.filter((R) => R.type === 'corridor' || R.type === 'hall') : null);
  function buildGraph(g, attach, extW = 2.5, cross = null) { // extW – lauko sienos „kaina“: vandeniui ir ortakiams 2,5, nuotekoms grindyse 1,2
    const segs = g.raw.map((s) => ({ a: s.a, b: s.b, ext: s.ext, cuts: [] }));
    const at = {};
    attach.forEach((A) => {
      let best = null;
      segs.forEach((s) => { const pr = G.proj(s.a, s.b, A.pt); if (!best || pr.d < best.pr.d) best = { s, pr }; });
      if (!best) return;
      const t = N.clamp(best.pr.t, 0, 1);
      const q = lerp(best.s.a, best.s.b, t);
      best.s.cuts.push({ t, q });
      at[A.key] = { q, d: best.pr.d, pt: A.pt, ext: best.s.ext };
    });
    if (cross) addCross(segs, cross);
    const nodes = new Map();
    const node = (q) => {
      const k = Math.round(q[0]) + ',' + Math.round(q[1]);
      let n = nodes.get(k);
      if (!n) { n = { k, q, adj: [] }; nodes.set(k, n); }
      return n;
    };
    segs.forEach((s) => {
      const list = [{ t: 0, q: s.a }, ...s.cuts.sort((x, y) => x.t - y.t), { t: 1, q: s.b }];
      for (let i = 0; i < list.length - 1; i++) {
        const A = node(list[i].q), B = node(list[i + 1].q);
        if (A === B) continue;
        const len = G.dist(A.q, B.q);
        const w = len * (s.ext ? extW : 1) + (s.add || 0);
        A.adj.push({ n: B, len, w, ext: s.ext }); B.adj.push({ n: A, len, w, ext: s.ext });
      }
    });
    Object.keys(at).forEach((k) => (at[k].node = node(at[k].q)));
    return { nodes, at };
  }
  function dijkstra(src, init) {
    const dist = init ? new Map(init) : new Map([[src, 0]]), prev = new Map(), done = new Set();
    const Q = [...dist.keys()];
    while (Q.length) {
      let bi = 0;
      for (let i = 1; i < Q.length; i++) if (dist.get(Q[i]) < dist.get(Q[bi])) bi = i;
      const u = Q.splice(bi, 1)[0];
      if (done.has(u)) continue;
      done.add(u);
      for (const { n, w, len, ext } of u.adj) {
        const nd = dist.get(u) + w;
        if (!dist.has(n) || nd < dist.get(n)) { dist.set(n, nd); prev.set(n, { u, len, ext }); Q.push(n); }
      }
    }
    return { dist, prev };
  }
  /** Trumpiausių kelių medis nuo šaltinio iki taikinių. Grąžina briaunas ir kiekvieno taikinio kelio ilgį. */
  function routeTree(gr, srcKey, targets) {
    const S = gr.at[srcKey];
    if (!S) return { edges: [], plen: {} };
    const src = S.node;
    const D = dijkstra(src);
    const edges = new Map();
    const plen = {};
    targets.forEach((T0) => {
      const a = gr.at[T0.key];
      if (!a) return;
      let n = a.node, L = 0, guard = 0;
      if (!D.dist.has(n)) { T0.direct = true; plen[T0.key] = Math.abs(a.q[0] - S.q[0]) + Math.abs(a.q[1] - S.q[1]); return; }
      while (n !== src && guard++ < 5000) {
        const pv = D.prev.get(n);
        if (!pv) break;
        const k = pv.u.k < n.k ? pv.u.k + '|' + n.k : n.k + '|' + pv.u.k;
        let E = edges.get(k);
        if (!E) { E = { a: pv.u.q, b: n.q, len: pv.len, ext: pv.ext, tg: [] }; edges.set(k, E); }
        E.tg.push(T0);
        L += pv.len;
        n = pv.u;
      }
      plen[T0.key] = L;
    });
    return { edges: [...edges.values()], plen, src: S };
  }
  /** Nuotekų medis: unitazai – trumpiausiu keliu nuo stovo, kiti prietaisai jungiami į jau esantį vamzdį, jei taip trumpiau, o ne atskira linija aplink. */
  function drainTree(gr, srcKey, targets, outKey) { // outKey – išvado vieta išorinėje sienoje: į po grindimis einantį išvadą galima įsijungti ir ten
    const S = gr.at[srcKey]; if (!S) return { edges: [], plen: {} };
    const src = S.node, at = new Map([[src, { L: 0, path: [] }]]); if (outKey && gr.at[outKey] && gr.at[outKey].node !== src) at.set(gr.at[outKey].node, { L: G.dist(S.q, gr.at[outKey].q), path: [] });
    const edges = [], plen = {}, m = (a) => Math.abs(a.q[0] - S.q[0]) + Math.abs(a.q[1] - S.q[1]);
    targets.filter((x) => gr.at[x.key]).sort((a, b) => (b.wc ? 1 : 0) - (a.wc ? 1 : 0) || m(gr.at[a.key]) - m(gr.at[b.key])).forEach((T0) => {
      const a = gr.at[T0.key], D = dijkstra(null, [...at].map(([n, v]) => [n, v.L * 0.35]));
      if (!D.dist.has(a.node)) { T0.direct = true; plen[T0.key] = m(a); return; }
      const add = []; let n = a.node, guard = 0;
      while (D.prev.has(n) && guard++ < 5000) { const pv = D.prev.get(n); add.unshift([pv, n]); n = pv.u; }
      let cur = at.get(n); if (!cur) return;
      add.forEach(([pv, to]) => { const E = { a: pv.u.q, b: to.q, len: pv.len, ext: pv.ext, tg: [] }; edges.push(E); cur = { L: cur.L + pv.len, path: cur.path.concat(E) }; if (!at.has(to)) at.set(to, cur); });
      cur.path.forEach((E) => E.tg.push(T0)); plen[T0.key] = cur.L;
    });
    return { edges, plen, src: S };
  }
  function offSeg(a, b, off) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const L = Math.hypot(dx, dy) || 1;
    let ux = dx / L, uy = dy / L;
    if (ux < -1e-6 || (Math.abs(ux) < 1e-6 && uy < 0)) { ux = -ux; uy = -uy; }
    return [[a[0] - uy * off, a[1] + ux * off], [b[0] - uy * off, b[1] + ux * off]];
  }
  /** Linija šalia sienos: vidinėse sienose – nurodytoje pusėje, išorinėse – visada patalpos pusėje. */
  function lane(C, li, E, base, sign) {
    if (E.b[0] - E.a[0] < -1e-6 || (Math.abs(E.b[0] - E.a[0]) <= 1e-6 && E.b[1] < E.a[1])) E = { a: E.b, b: E.a, ext: E.ext }; // kryptis žemiau visada „pirmyn“ – galai turi sekti ją, kitaip vamzdis patrumpėja iš abiejų pusių
    const S = C.p.settings;
    const t = E.ext ? S.extWall : S.intWall;
    const dx = E.b[0] - E.a[0], dy = E.b[1] - E.a[1];
    const L = Math.hypot(dx, dy) || 1;
    let ux = dx / L, uy = dy / L;
    if (ux < -1e-6 || (Math.abs(ux) < 1e-6 && uy < 0)) { ux = -ux; uy = -uy; }
    let nx = -uy, ny = ux;
    if (E.ext) {
      const m = [(E.a[0] + E.b[0]) / 2 + nx * (t / 2 + 10), (E.a[1] + E.b[1]) / 2 + ny * (t / 2 + 10)];
      if (!C.inside(li, m)) { nx = -nx; ny = -ny; }
      sign = 1;
    }
    const off = (t / 2 + base) * sign;
    const ext = Math.abs(off);
    const a = [E.a[0] - ux * ext + nx * off, E.a[1] - uy * ext + ny * off], b = [E.b[0] + ux * ext + nx * off, E.b[1] + uy * ext + ny * off];
    // jei pratęsta į išorinę sieną ar už pastato – nepratęsiame
    const ok = (q) => C.inside(li, q) && !C.inExtWall(li, q);
    return [ok(a) ? a : [E.a[0] + nx * off, E.a[1] + ny * off], ok(b) ? b : [E.b[0] + nx * off, E.b[1] + ny * off]];
  }
  /** Atšaka nuo sienos paviršiaus iki taško (ne nuo sienos ašies); shift – poslinkis šonu. */
  function stub(C, a, end, base, shift = 0) {
    const S = C.p.settings;
    const t = a.ext ? S.extWall : S.intWall;
    const d = G.dist(a.q, end);
    if (d < 1) return [a.q, end];
    const dir = mulv(sub(end, a.q), 1 / d);
    const sh = mulv([-dir[1], dir[0]], shift);
    const k = Math.min(d, t / 2 + base);
    return [add2(add2(a.q, mulv(dir, k)), sh), add2(end, sh)];
  }
  /** Nuotekų tinklas: atkarpos [{a, b, dd, id}] skaidomos ties T sandūromis, mazgai sujungiami (4 cm),
   *  Dijkstra nuo šaknų (išvadas / stovas). Bendras planui (skersmenys) ir 3D (aukščiai, nuolydis). */
  function sewNet(raw, rootPts, slopeOf) {
    const near = (pts, q, tol) => { let bi = -1, bd = tol; pts.forEach((v, i) => { const dv = Math.hypot(v[0] - q[0], v[1] - q[1]); if (dv <= bd) { bd = dv; bi = i; } }); return bi; };
    const ends = []; raw.forEach((s) => ends.push(s.a, s.b));
    const parts = [];
    // X sankirtos (atkarpos kertasi ne galuose) – irgi mazgai
    const xcut = raw.map(() => []);
    raw.forEach((s, i) => raw.forEach((q, j) => {
      if (j <= i) return;
      const rx = q.b[0] - q.a[0], ry = q.b[1] - q.a[1], sx = s.b[0] - s.a[0], sy = s.b[1] - s.a[1];
      const den = sx * ry - sy * rx;
      if (Math.abs(den) < 1e-9) return;
      const t = ((q.a[0] - s.a[0]) * ry - (q.a[1] - s.a[1]) * rx) / den, u = ((q.a[0] - s.a[0]) * sy - (q.a[1] - s.a[1]) * sx) / den;
      if (t > 0.01 && t < 0.99 && u > 0.01 && u < 0.99) { xcut[i].push(t); xcut[j].push(u); }
    }));
    raw.forEach((s, si) => {
      const cut = xcut[si].slice();
      ends.forEach((v) => { const pr = G.proj(s.a, s.b, v); if (pr.d < 4 && pr.t > 0.01 && pr.t < 0.99) cut.push(pr.t); });
      cut.sort((x, y) => x - y);
      let prev = s.a;
      cut.forEach((t) => { const q = lerp(s.a, s.b, t); if (G.dist(prev, q) > 1) { parts.push(Object.assign({}, s, { a: prev, b: q })); prev = q; } });
      if (G.dist(prev, s.b) > 0.5) parts.push(Object.assign({}, s, { a: prev, b: s.b }));
    });
    const nodes = [];
    const nodeOf = (q) => { let i = near(nodes, q, 4); if (i < 0) { nodes.push(q); i = nodes.length - 1; } return i; };
    parts.forEach((s) => { s.i = nodeOf(s.a); s.j = nodeOf(s.b); s.len = G.dist(s.a, s.b); });
    const adj = nodes.map(() => []);
    parts.forEach((s) => { if (s.i !== s.j) { adj[s.i].push(s); adj[s.j].push(s); } });
    const dist = nodes.map(() => Infinity), rise = nodes.map(() => 0), pre = nodes.map(() => null);
    rootPts.forEach((q) => { let bi = -1, bd = 1e9; nodes.forEach((v, i) => { const dv = G.dist(v, q); if (dv < bd) { bd = dv; bi = i; } }); if (bi >= 0) dist[bi] = 0; });
    if (!rootPts.length && nodes.length) dist[0] = 0;
    const run = () => {
      const done = new Set();
      for (;;) {
        let u = -1, bd = Infinity;
        dist.forEach((v, i) => { if (!done.has(i) && v < bd) { bd = v; u = i; } });
        if (u < 0) break;
        done.add(u);
        adj[u].forEach((s) => { const v = s.i === u ? s.j : s.i; const nd = dist[u] + s.len; if (nd < dist[v] - 1e-6) { dist[v] = nd; rise[v] = rise[u] + s.len * slopeOf(s.dd); pre[v] = s; } });
      }
    };
    run();
    // atskiros dalys be ryšio su šaknimi – nuo artimiausio prie šaknies mazgo
    for (let guard = 0; guard < 20 && dist.some((v) => v === Infinity); guard++) {
      let bi = -1, bd = Infinity;
      nodes.forEach((v, i) => { if (dist[i] !== Infinity) return; const dv = rootPts.length ? Math.min(...rootPts.map((q) => G.dist(v, q))) : 0; if (dv < bd) { bd = dv; bi = i; } });
      dist[bi] = bd; rise[bi] = bd * slopeOf(50);
      run();
    }
    return { parts, nodes, adj, dist, rise, pre, near: (q, tol) => near(nodes, q, tol) };
  }
  /** Nevėdinama Ø50 atšaka – ne ilgesnė kaip SEW50_MAX (LST EN 12056-2, I sistema: ≤ 4 m); toliau vamzdis Ø110.
   *  raw – vieno aukšto nuotekų linijos, fx – prietaisų taškai, roots – išvadas / stovai. Grąžina naujas linijas. */
  const SEW50_MAX = 350;
  function sizeSewers(lines, fx, roots) {
    const raw = [];
    lines.forEach((l) => { for (let i = 1; i < l.pts.length; i++) raw.push({ a: l.pts[i - 1], b: l.pts[i], dd: l.d, level: l.level }); });
    const net = sewNet(raw, roots, (dd) => (dd >= 110 ? 0.01 : 0.02));
    const { parts, nodes, pre } = net;
    const cutAt = new Map(); // part -> atstumas nuo jo „aukštutinio“ galo, nuo kurio Ø110
    fx.forEach((f) => {
      let k = net.near([f.x, f.y], 40), acc = 0, guard = 0;
      if (k < 0) return;
      while (pre[k] && guard++ < 500) {
        const s = pre[k];
        if (s.dd >= 110) break;
        if (acc + s.len > SEW50_MAX) {
          const from = Math.max(0, SEW50_MAX - acc); // nuo mazgo k
          const up = s.i === k ? 'a' : 'b';
          const prev = cutAt.get(s);
          if (!prev || from < prev.from) cutAt.set(s, { from, up });
          // visa likusi atkarpa iki šaknies – Ø110
          let kk = s.i === k ? s.j : s.i, g2 = 0;
          while (pre[kk] && g2++ < 500) { const q = pre[kk]; if (q.dd >= 110) break; cutAt.set(q, { from: 0, up: q.i === kk ? 'a' : 'b' }); kk = q.i === kk ? q.j : q.i; }
          break;
        }
        acc += s.len;
        k = s.i === k ? s.j : s.i;
      }
    });
    const out = [];
    parts.forEach((s) => {
      const c = cutAt.get(s);
      const L0 = { t: 'sewer', level: s.level };
      if (!c) { out.push(Object.assign({}, L0, { d: s.dd, pts: [s.a, s.b] })); return; }
      if (c.from < 1) { out.push(Object.assign({}, L0, { d: 110, pts: [s.a, s.b] })); return; }
      const A = c.up === 'a' ? s.a : s.b, Bq = c.up === 'a' ? s.b : s.a;
      const m = lerp(A, Bq, c.from / s.len);
      out.push(Object.assign({}, L0, { d: s.dd, pts: [A, [r1(m[0]), r1(m[1])]] }), Object.assign({}, L0, { d: 110, pts: [[r1(m[0]), r1(m[1])], Bq] }));
    });
    out.changed = cutAt.size;
    return out;
  }
  /** Trasos kampas už pastato ar išorinėje sienoje (vidinis kampas prie L formos namo): kampas perkeliamas į vidų. */
  function fixOutside(C, lines, types) {
    const ok = (li, q) => C.inside(li, q) && !C.inExtWall(li, q);
    const add = [];
    const ends = [];
    lines.forEach((l) => { if (types.includes(l.t) && l.pts.length === 2) [0, 1].forEach((k) => ends.push({ l, k })); });
    const done = new Set();
    ends.forEach((x) => {
      const X = x.l.pts[x.k];
      if (done.has(x) || ok(x.l.level, X)) return;
      const grp = ends.filter((y) => y.l.t === x.l.t && y.l.level === x.l.level && G.dist(y.l.pts[y.k], X) < 1);
      grp.forEach((y) => done.add(y));
      const pull = (y) => {
        const l = y.l, O = l.pts[1 - y.k], E = l.pts[y.k], L = G.dist(O, E);
        for (let k = 1; k < L - 1; k++) { const q = lerp(E, O, k / L); if (ok(l.level, q)) { l.pts[y.k] = [r1(q[0]), r1(q[1])]; return l.pts[y.k]; } }
        return null;
      };
      if (grp.length !== 2) { grp.forEach(pull); return; }
      const A = pull(grp[0]), B = pull(grp[1]);
      if (!A || !B) return;
      const li = x.l.level;
      const c1 = [A[0], B[1]], c2 = [B[0], A[1]];
      const Cq = [c1, c2].find((c) => ok(li, c) && G.dist(c, X) > 1) || (ok(li, c1) ? c1 : null);
      const mk = (a, b) => ({ id: uid('l'), k: 'ln', t: x.l.t, d: x.l.d, level: li, pts: [a, b], len: r1(G.dist(a, b)) });
      if (Cq) { if (G.dist(A, Cq) > 0.5) add.push(mk(A, Cq)); if (G.dist(Cq, B) > 0.5) add.push(mk(Cq, B)); }
      else add.push(mk(A, B));
    });
    lines.forEach((l) => { if (l.len != null && l.pts.length === 2) l.len = r1(G.dist(l.pts[0], l.pts[1])); });
    return lines.concat(add);
  }
  /** Sujungia kolinearias to paties tipo linijas į vientisas atkarpas. */
  function mergeLines(lines) {
    const groups = new Map(), out = [];
    lines.forEach((l) => {
      const [a, b] = l.pts;
      if (l.pts.length !== 2 || G.dist(a, b) < 0.5) return;
      let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (ang < -1e-9) ang += Math.PI;
      if (ang >= Math.PI - 1e-9) ang -= Math.PI;
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const off = a[0] * -dy + a[1] * dx;
      const k = [l.t, l.d, l.level, Math.round(ang * 1000), Math.round(off)].join('|');
      const ta = a[0] * dx + a[1] * dy, tb = b[0] * dx + b[1] * dy;
      if (!groups.has(k)) groups.set(k, { l, dx, dy, off, list: [] });
      groups.get(k).list.push([Math.min(ta, tb), Math.max(ta, tb)]);
    });
    groups.forEach(({ l, dx, dy, off, list }) => {
      list.sort((x, y) => x[0] - y[0]);
      let cur = null;
      const flush = () => {
        if (!cur) return;
        const A = [cur[0] * dx - off * dy, cur[0] * dy + off * dx], B = [cur[1] * dx - off * dy, cur[1] * dy + off * dx];
        out.push({ id: uid('l'), k: 'ln', t: l.t, d: l.d, level: l.level, pts: [[r1(A[0]), r1(A[1])], [r1(B[0]), r1(B[1])]], len: r1(cur[1] - cur[0]) });
      };
      list.forEach((iv) => { if (cur && iv[0] <= cur[1] + 1) cur[1] = Math.max(cur[1], iv[1]); else { flush(); cur = iv.slice(); } });
      flush();
    });
    lines.filter((l) => l.pts.length > 2).forEach((l) => out.push(Object.assign({ id: uid('l'), k: 'ln' }, l)));
    joinEnds(out);
    out.forEach((l) => { l.len = r1(polyLen(l.pts)); }); // ilgis – nubraižytos trasos (po galų sujungimo kampuose), taip pat ir lūžtančios linijos (įvadas, išvadas, lauko oras)
    return out;
  }
  /** Sujungia linijų galus kampuose ir sankryžose, kad vamzdis ar ortakis būtų vientisas. */
  function joinEnds(out) {
    const R = 34;
    const segs = out.filter((l) => l.pts.length === 2);
    const touches = (q, self) => segs.some((o) => o !== self && o.t === self.t && o.level === self.level && G.proj(o.pts[0], o.pts[1], q).d < 2 && G.proj(o.pts[0], o.pts[1], q).t > -0.01 && G.proj(o.pts[0], o.pts[1], q).t < 1.01);
    segs.forEach((A) => {
      [0, 1].forEach((ei) => {
        const e = A.pts[ei];
        if (touches(e, A)) return;
        const ua = sub(A.pts[1], A.pts[0]), La = Math.hypot(ua[0], ua[1]) || 1;
        let best = null;
        segs.forEach((B) => {
          if (B === A || B.t !== A.t || B.level !== A.level) return;
          const ub = sub(B.pts[1], B.pts[0]), Lb = Math.hypot(ub[0], ub[1]) || 1;
          const dot = (ua[0] * ub[0] + ua[1] * ub[1]) / La / Lb;
          if (Math.abs(dot) < 0.1) {
            const den = ua[0] * ub[1] - ua[1] * ub[0];
            const t = ((B.pts[0][0] - A.pts[0][0]) * ub[1] - (B.pts[0][1] - A.pts[0][1]) * ub[0]) / den;
            const X = [A.pts[0][0] + ua[0] * t, A.pts[0][1] + ua[1] * t];
            const dA = G.dist(X, e);
            const pb = G.proj(B.pts[0], B.pts[1], X);
            // trumpos atkarpos kitas galas jau gali būti šioje sankryžoje – abu galai į vieną tašką netraukiami (vamzdis dingtų)
            const over = pb.t < 0 ? -pb.t * Lb : pb.t > 1 ? (pb.t - 1) * Lb : 0;
            if (dA < R && over < R && G.dist(X, A.pts[1 - ei]) > 2 && (!best || dA + over < best.sc)) best = { X, B, sc: dA + over, bi: pb.t < 0 ? 0 : pb.t > 1 ? 1 : -1 };
          } else if (Math.abs(dot) > 0.99) {
            [0, 1].forEach((bj) => {
              const f = B.pts[bj];
              const d = G.dist(e, f);
              if (d > 1 && d < R && !touches(f, B) && (!best || d < best.sc)) best = { jog: f, B, sc: d };
            });
          }
        });
        if (!best) return;
        if (best.jog) { out.push({ id: uid('l'), k: 'ln', t: A.t, d: A.d, level: A.level, pts: [e.slice(), best.jog.slice()], len: 0 }); return; }
        A.pts[ei] = [r1(best.X[0]), r1(best.X[1])];
        if (best.bi >= 0) best.B.pts[best.bi] = [r1(best.X[0]), r1(best.X[1])];
      });
    });
  }
  /** Vientisas tinklas: tos pačios rūšies trasos ir jų taškai (prietaisai, stovai, kolektorius) aukšte sujungiami trumpiausiomis jungtimis (pvz. per sieną,
   *  kai atšaka kitoje sienos pusėje). Du atskiri stovai tarpusavyje nejungiami. src – šaltiniai, terms – prietaisai: [{x, y, level}]. Grąžina papildytą sąrašą. */
  function linkNets(C, lines, types, srcOf, termOf, tol = 0.5, max = 150) {
    const out = lines.slice();
    const near2 = (a, b, q) => { const pr = G.proj(a, b, q); return { d: pr.d, p: lerp(a, b, N.clamp(pr.t, 0, 1)), q }; };
    const segsOf = (l) => l.pts.slice(1).map((v, i) => [l.pts[i], v]);
    const cross = (a, b, c, e) => { const T = (o, u, v) => (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0]); return T(a, b, c) * T(a, b, e) < 0 && T(c, e, a) * T(c, e, b) < 0; };
    const gap = (A, B) => { // artimiausi taškai: p – A, q – B
      let m = { d: Infinity };
      A.s.forEach(([a, b]) => B.s.forEach(([c, e]) => {
        if (cross(a, b, c, e)) { m = { d: 0, p: a, q: a }; return; }
        [c, e].forEach((q) => { const n = near2(a, b, q); if (n.d < m.d) m = n; });
        [a, b].forEach((q) => { const n = near2(c, e, q); if (n.d < m.d) m = { d: n.d, p: q, q: n.p }; });
      }));
      return m;
    };
    types.forEach((t) => [...new Set(lines.filter((l) => l.t === t).concat(termOf(t)).map((l) => l.level))].forEach((li) => {
      const own = lines.filter((l) => l.t === t && l.level === li), pt = (q) => ({ s: [[[q.x, q.y], [q.x, q.y]]], d: 0 });
      const V = own.map((l) => ({ s: segsOf(l), d: l.d })).concat(srcOf(t).filter((q) => q.level === li).map((q) => Object.assign(pt(q), { src: true })), termOf(t).filter((q) => q.level === li).map((q) => Object.assign(pt(q), { fd: t === 'sewer' ? (q.ft === 'wc' ? 110 : 50) : t === 'sup' || t === 'ext' ? 125 : 16 })));
      const root = V.map((v, i) => i), has = V.map((v) => !!v.src), find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
      const E = []; for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (V[i].d || V[j].d || !!V[i].src !== !!V[j].src) { const m = gap(V[i], V[j]); if (m.d <= max) E.push({ i, j, m }); }
      E.sort((a, b) => a.m.d - b.m.d).forEach(({ i, j, m }) => {
        const a = find(i), b = find(j); if (a === b || (m.d > tol && has[a] && has[b])) return;
        root[a] = b; has[b] = has[b] || has[a];
        if (m.d <= tol) return;
        const d = V[i].d && V[j].d ? Math.min(V[i].d, V[j].d) : V[i].d || V[j].d || V[i].fd || V[j].fd, p = m.p.map(r1), q = m.q.map(r1), skew = Math.abs(p[0] - q[0]) > 3 && Math.abs(p[1] - q[1]) > 3, cs = [[q[0], p[1]], [p[0], q[1]]], K = skew ? [p, cs.find((v) => C.inside(li, v) && !C.inExtWall(li, v)) || cs[0], q] : [p, q]; // kampas – patalpos pusėje
        for (let k = 1; k < K.length; k++) out.push({ id: uid('l'), k: 'ln', t, d, level: li, pts: [K[k - 1], K[k]], len: r1(G.dist(K[k - 1], K[k])) });
      });
    }));
    return out;
  }
  /** Akli galai (vamzdis, prasikišęs už kampo į sieną) nukerpami iki kraštinės sandūros: kitos trasos galo, sankirtos ar prietaiso. Atkarpa su viena sandūra – atliekama. */
  function trimEnds(lines, types, terms) {
    /** Ar dvi atkarpos guli toje pačioje tiesėje ir persidengia (> 1,5 cm). */
    const over = (l, m) => { if (m.pts.length !== 2) return false; const [a, b] = l.pts, L = G.dist(a, b) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], k = m.pts.map((q) => ({ s: (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1], d: Math.abs((q[1] - a[1]) * u[0] - (q[0] - a[0]) * u[1]) })); return k.every((x) => x.d < 1.5) && Math.min(L, Math.max(k[0].s, k[1].s)) - Math.max(0, Math.min(k[0].s, k[1].s)) > 1.5; };
    let out = lines.map((l) => (types.includes(l.t) && l.pts.length === 2 ? Object.assign({}, l, { pts: l.pts.slice() }) : l));
    for (let pass = 0, ch = true; ch && pass < 6; pass++) {
      ch = false;
      out = out.filter((l) => {
        if (!types.includes(l.t) || l.pts.length !== 2) return true;
        const [a, b] = l.pts, L = G.dist(a, b), T = [];
        if (L < 0.5) { ch = true; return false; }
        const at = (q) => { const pr = G.proj(a, b, q); if (pr.d < 1.5) T.push(N.clamp(pr.t, 0, 1)); };
        terms.forEach((q) => { if (q.level === l.level) at([q.x, q.y]); });
        out.forEach((m) => { if (m === l || m.t !== l.t || m.level !== l.level) return; m.pts.forEach(at); m.pts.slice(1).forEach((v, i) => { // sankirta arba šios atkarpos galas ant kitos
          const c = m.pts[i], den = (b[0] - a[0]) * (v[1] - c[1]) - (b[1] - a[1]) * (v[0] - c[0]);
          if (Math.abs(den) > 1e-6) { const k = ((c[0] - a[0]) * (v[1] - c[1]) - (c[1] - a[1]) * (v[0] - c[0])) / den, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den, e = 1.5 / Math.max(1, G.dist(c, v)); if (k > -1.5 / L && k < 1 + 1.5 / L && u > -e && u < 1 + e) T.push(N.clamp(k, 0, 1)); }
          else if (m.d >= l.d || !over(l, m)) { if (G.proj(c, v, a).d < 1.5) T.push(0); if (G.proj(c, v, b).d < 1.5) T.push(1); }
        }); });
        if (!T.length) return true; // atskira trasa – nenaikinama
        let lo = Math.min(...T), hi = Math.max(...T);
        // plonesnė trasa tame pačiame ruože kaip storesnė – paliekama tik jos tąsa (kitaip metrai skaičiuotųsi du kartus)
        if (pass) out.forEach((m) => { if (m === l || m.t !== l.t || m.level !== l.level || m.pts.length !== 2 || !(m.d > l.d) || !over(l, m)) return; const k = m.pts.map((q) => ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / L / L).sort((x, y) => x - y); if (k[0] <= lo + 1.5 / L) lo = Math.max(lo, Math.min(hi, k[1])); else if (k[1] >= hi - 1.5 / L) hi = Math.min(hi, Math.max(lo, k[0])); });
        if ((hi - lo) * L < 0.5) { ch = true; return false; }
        if (lo * L > 1 || (1 - hi) * L > 1) { ch = true; l.pts[0] = lerp(a, b, lo).map(r1); l.pts[1] = lerp(a, b, hi).map(r1); l.len = r1(G.dist(l.pts[0], l.pts[1])); }
        return true;
      });
    }
    return out;
  }
  function polyLen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += G.dist(pts[i - 1], pts[i]); return s; }

  /* ================= ELEKTRA ================= */
  // rozečių vietų skaičius pagal patalpą (įskaitant vietas prie baldų); viengubos – koridoriuose, sandėliukuose
  const SOCK = { living: 4, kitchen: 1, dining: 2, bedroom: 3, kids: 3, office: 3, bath: 1, wc: 0, hall: 1, corridor: 1, wardrobe: 0, laundry: 2, tech: 2, storage: 1, sauna: 0, gym: 3, cinema: 3, garage: 3, room: 2 };
  const SINGLE = new Set(['hall', 'corridor', 'storage', 'wardrobe']);
  const DED = {
    hob: { l: 'K', name: 'Kaitlentė', ph: 3, a: 16, cab: '5x2.5' },
    oven: { l: 'O', name: 'Orkaitė', ph: 1, a: 16, cab: '3x2.5' },
    dw: { l: 'IM', name: 'Indaplovė', ph: 1, a: 16, cab: '3x2.5' },
    washer: { l: 'SM', name: 'Skalbimo mašina', ph: 1, a: 16, cab: '3x2.5', rcdA: true },
    dryer: { l: 'DŽ', name: 'Džiovyklė', ph: 1, a: 16, cab: '3x2.5', rcdA: true },
    hp: { l: 'ŠS', name: 'Šilumos siurblys', ph: 3, a: 16, cab: '5x2.5', rcdA: true },
    recup: { l: 'R', name: 'Rekuperatorius', ph: 1, a: 10, cab: '3x1.5' },
    sauna: { l: 'P', name: 'Pirties krosnelė', ph: 3, a: 16, cab: '5x2.5' },
    ev: { l: 'EV', name: 'Elektromobilio įkrovimas 11 kW', ph: 3, a: 16, cab: '5x6', rcdA: true },
  };
  Eng.DED = DED;
  const CABLE = { '3x1.5': { id: 'ELE-40', name: 'Kabelis 3×1,5 mm²' }, '3x2.5': { id: 'ELE-41', name: 'Kabelis 3×2,5 mm²' }, '5x2.5': { id: 'ELE-42', name: 'Kabelis 5×2,5 mm²' }, '5x6': { id: 'ELE-43', name: 'Kabelis 5×6 mm²' } };

  /* ---------- Simbolių biblioteka (rankinis įdėjimas) ---------- */
  // at: ceil – lubos kambaryje, wall – prilimpa prie sienos, floor – grindyse, ext – išorinės sienos lauko pusė, out – lauke
  const SYM = [
    { g: 'Šviestuvai', items: [
      { k: 'light', name: 'Lubinis šviestuvas', o: { t: 'light' }, at: 'ceil' },
      { k: 'pendant', name: 'Pakabinamas šviestuvas', o: { t: 'pendant' }, at: 'ceil' },
      { k: 'spot', name: 'Įleidžiamas taškinis', o: { t: 'spot' }, at: 'ceil' },
      { k: 'strip', name: 'LED juosta, 3 m', o: { t: 'strip', len: 300, z: 240 }, at: 'wall' },
      { k: 'lwall', name: 'Sieninis šviestuvas', o: { t: 'lwall', z: 180 }, at: 'wall' },
      { k: 'light-out', name: 'Lauko sieninis IP44', o: { t: 'light-out', ip: true, z: 200 }, at: 'ext' },
      { k: 'bollard', name: 'Sodo stulpelinis', o: { t: 'bollard', ip: true }, at: 'out' },
    ] },
    { g: 'Jungikliai', items: [
      { k: 'switch', name: 'Viengubas jungiklis', o: { t: 'switch', z: 110 }, at: 'wall' },
      { k: 'switchd', name: 'Dvigubas jungiklis', o: { t: 'switchd', z: 110 }, at: 'wall' },
      { k: 'switch2', name: 'Perjungiamas (iš dviejų vietų)', o: { t: 'switch2', z: 110 }, at: 'wall' },
      { k: 'dimmer', name: 'Šviesos reguliatorius', o: { t: 'dimmer', z: 110 }, at: 'wall' },
      { k: 'pir', name: 'Judesio jutiklis', o: { t: 'pir', z: 220 }, at: 'wall' },
    ] },
    { g: 'Rozetės', items: [
      { k: 'socket1', name: 'Vienguba rozetė', o: { t: 'socket', n: 1, z: 30 }, at: 'wall' },
      { k: 'socket2', name: 'Dviguba rozetė', o: { t: 'socket', n: 2, z: 30 }, at: 'wall' },
      { k: 'usb', name: 'Rozetė su USB', o: { t: 'socket', n: 1, usb: true, z: 30 }, at: 'wall' },
      { k: 'fbox', name: 'Grindų rozečių dėžutė', o: { t: 'socket', n: 2, fbox: true, z: 0 }, at: 'floor' },
      { k: 'socket-out', name: 'Lauko rozetė IP44', o: { t: 'socket', n: 2, ip: true, z: 40 }, at: 'ext' },
      { k: 's400', name: 'Trifazė rozetė 400 V', o: { t: 's400', z: 110 }, at: 'wall' },
    ] },
    { g: 'Silpnos srovės ir sauga', items: [
      { k: 'data', name: 'Duomenų lizdas RJ45', o: { t: 'data', z: 30 }, at: 'wall' },
      { k: 'tv', name: 'TV lizdas', o: { t: 'tv', z: 30 }, at: 'wall' },
      { k: 'bell', name: 'Durų skambutis', o: { t: 'bell', z: 130 }, at: 'ext' },
      { k: 'intercom', name: 'Vaizdo telefonspynė', o: { t: 'intercom', z: 150 }, at: 'wall' },
      { k: 'alarm', name: 'Signalizacijos jutiklis', o: { t: 'alarm', z: 230 }, at: 'wall' },
      { k: 'smoke', name: 'Dūmų detektorius', o: { t: 'smoke' }, at: 'ceil' },
      { k: 'smokeco', name: 'Dūmų ir CO detektorius', o: { t: 'smokeco' }, at: 'ceil' },
      { k: 'thermo', name: 'Kambario termostatas', o: { t: 'thermo', z: 150 }, at: 'wall' },
      { k: 'speaker', name: 'Lubinis garsiakalbis', o: { t: 'speaker' }, at: 'ceil' },
    ] },
  ];
  const SYMK = {};
  SYM.forEach((g) => g.items.forEach((s) => (SYMK[s.k] = s)));
  Eng.SYM = SYM;
  const LIGHTT = new Set(['light', 'pendant', 'spot', 'strip', 'lwall', 'light-out', 'bollard']);
  const SWT = new Set(['switch', 'switchd', 'switch2', 'dimmer', 'pir']);
  const LVT = new Set(['data', 'tv', 'bell', 'intercom', 'alarm', 'smoke', 'smokeco', 'thermo', 'speaker']);
  const CEILT = new Set(['light', 'pendant', 'spot', 'smoke', 'smokeco', 'speaker']);
  Eng.isLight = (q) => LIGHTT.has(q.t);
  Eng.isSwitch = (q) => SWT.has(q.t);
  /** Taško kaina sąmatai: [kainos ID, daugiklis, kiekis, eilutės pavadinimas, etapas]. */
  function priceOf(q) {
    const t = q.t;
    if (t === 'socket') {
      if (q.fbox) return ['ELE-58', 1, 1, 'Grindų rozečių dėžutės'];
      if (q.usb) return ['ELE-57', 1, 1, 'Rozetės su USB lizdais'];
      // vienas plano simbolis = vienas sąmatos vienetas; dviguba IP44 – daugikliu 3,6 (kaina ta pati kaip anksčiau – dvi viengubos)
      if (q.ip || q.out) return (q.n || 1) >= 2 ? ['ELE-02', 3.6, 1, 'Rozetės IP44 dvigubos (drėgnos patalpos, lauke)'] : ['ELE-02', 1.8, 1, 'Rozetės IP44 viengubos (drėgnos patalpos, lauke)'];
      return null; // paprastos rozetės skaičiuojamos atskirai (viengubos / dvigubos)
    }
    const M = {
      switch: ['ELE-03', 1, 'Jungikliai'], switchd: ['ELE-03', 1.4, 'Dvigubi jungikliai'], switch2: ['ELE-03', 1.6, 'Perjungiami jungikliai (iš dviejų vietų)'],
      dimmer: ['ELE-55', 1, 'Šviesos reguliatoriai'], pir: ['ELE-56', 1, 'Judesio jutikliai'],
      light: ['ELE-04', 1, 'Šviestuvai', 'interior'], pendant: ['ELE-04', 1.6, 'Pakabinami šviestuvai', 'interior'], spot: ['ELE-50', 1, 'Įleidžiami taškiniai šviestuvai', 'interior'],
      lwall: ['ELE-52', 1, 'Sieniniai šviestuvai', 'interior'], 'light-out': ['ELE-53', 1, 'Lauko sieniniai šviestuvai IP44', 'interior'], bollard: ['ELE-54', 1, 'Sodo stulpeliniai šviestuvai', 'interior'],
      s400: ['ELE-59', 1, 'Trifazės rozetės 400 V'], data: ['ELE-60', 1, 'Duomenų lizdai RJ45'], tv: ['ELE-61', 1, 'TV lizdai'], bell: ['ELE-62', 1, 'Durų skambutis'],
      intercom: ['ELE-63', 1, 'Vaizdo telefonspynė'], alarm: ['ELE-64', 1, 'Apsaugos signalizacijos jutikliai'], smoke: ['ELE-23', 1, 'Dūmų detektoriai'], smokeco: ['ELE-65', 1, 'Dūmų ir CO detektoriai'], thermo: ['INZ-78', 1, 'Papildomi kambarių termostatai'], speaker: ['ELE-68', 1, 'Lubiniai garsiakalbiai', 'interior'],
    };
    if (t === 'strip') return ['ELE-51', 1, Math.max(0.5, (q.len || 300) / 100), 'LED juostos', 'interior'];
    const m = M[t];
    return m ? [m[0], m[1], 1, m[2], m[3]] : null;
  }
  Eng.priceOf = priceOf;

  /* ---------- Apšvietimo patikra (šviesos srauto metodas) ---------- */
  Eng.LUX = {
    src: 'STR 2.02.01:2004 „Gyvenamieji pastatai“ 15 lentelė ir 216.1 p. (suvestinė redakcija nuo 2024-06-18)',
    // minimali vidutinė apšvieta, lx (lentelės intervalo apatinė riba); * – pagal analogiją
    req: { living: 150, bedroom: 100, kids: 100, kitchen: 100, dining: 100, office: 300, hall: 50, corridor: 50, laundry: 100, bath: 75, wc: 75, wardrobe: 100, storage: 50, sauna: 100, gym: 150, cinema: 100, tech: 100, room: 100 },
    analog: { kids: 'miegamasis', cinema: 'miegamasis', tech: 'skalbykla', room: 'miegamasis' },
    floor: new Set(['hall', 'corridor', 'wardrobe', 'storage', 'sauna', 'gym']), // normuojama grindų plokštumoje (H 0,0)
    work: 0.8, maxDist: 400, MF: 0.8,
    // naudingumo koeficientas pagal patalpos indeksą k (atspindžiai lubos 0,7 / sienos 0,5 / grindys 0,2; tiesioginė–išsklaidyta šviesa) – TODO-patikrinti
    UF: [[0.6, 0.35], [0.8, 0.42], [1.0, 0.48], [1.25, 0.53], [1.5, 0.57], [2, 0.62], [2.5, 0.66], [3, 0.69], [4, 0.72], [5, 0.74]],
    lm: { light: 1600, pendant: 1000, spot: 450, lwall: 500, strip: 800 },
    steps: [800, 1100, 1600, 2000, 2500, 3000, 3500, 4000], lmMax: 4000, lmAdd: 2500,
  };
  const LUXT = new Set(['light', 'pendant', 'spot', 'strip', 'lwall']);
  function ufOf(k) {
    const T = Eng.LUX.UF;
    if (k <= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++) if (k <= T[i][0]) { const [k0, u0] = T[i - 1], [k1, u1] = T[i]; return u0 + ((u1 - u0) * (k - k0)) / (k1 - k0); }
    return T[T.length - 1][1];
  }
  /** Patalpos rodikliai šviesos srauto metodui: reikalinga apšvieta, UF, reikalingas srautas. */
  function luxNeed(type, A, perim, Hcm) {
    const X = Eng.LUX, req = X.req[type];
    if (!req || A < 0.5) return null;
    const plane = X.floor.has(type) ? 0 : X.work;
    const hm = Math.max(0.5, Hcm / 100 - plane);
    const k = A / (hm * Math.max(0.5, perim / 2));
    const UF = ufOf(k);
    return { req, plane, hm, k, UF, need: (req * A) / (UF * X.MF) };
  }
  const lmOf = (q) => q.lm || Eng.LUX.lm[q.t] || 800;
  const lmStep = (v) => Eng.LUX.steps.find((x) => x >= v - 1e-6) || Eng.LUX.lmMax;
  /** Lubiniams šviestuvams (automatiniams ir katalogo) parenkamas srautas (lm), kad patalpa atitiktų normą; ne daugiau 4000 lm vienam. Grąžina parinktą katalogo lubinio šviestuvo srautą. */
  function setAutoLm(p, R, lights, catLi, Hcm) {
    // plotas ir perimetras – kaip patikroje (Eng.lux): grynasis plotas pagal N.Norms.netArea, perimetras sienų ašimis
    const per = R.r.pts.reduce((s, v, i) => s + G.dist(v, R.r.pts[(i + 1) % R.r.pts.length]), 0) / 100;
    const A = N.Norms && N.Norms.netArea ? N.Norms.netArea(p, R.r) : R.area;
    const nd = luxNeed(R.type, A, per, Hcm);
    const L1 = lights.filter((q) => q.t === 'light');
    const nCat = catLi.filter((it) => it.cat !== 'pendant').length;
    lights.forEach((q) => { if (q.t !== 'light' && !q.lm) q.lm = Eng.LUX.lm[q.t] || 800; });
    const n = L1.length + nCat;
    if (!n) return 0;
    let v = Eng.LUX.lm.light;
    if (nd) {
      const other = lights.filter((q) => q.t !== 'light').reduce((s, q) => s + lmOf(q), 0) + catLi.filter((it) => it.cat === 'pendant').length * Eng.LUX.lm.pendant;
      v = Math.max(Eng.LUX.steps[0], lmStep(Math.max(0, nd.need - other) / n));
    }
    L1.forEach((q) => (q.lm = v));
    return nCat ? v : 0;
  }
  /** Apšvietimo patikra visoms patalpoms: vidutinė apšvieta ir atstumas iki artimiausio šviestuvo (≤ 4 m). */
  Eng.lux = (p, d) => {
    d = d || Eng.view(p);
    if (!d) return [];
    const out = [];
    p.levels.map((l) => l.idx).forEach((li) => indoor(p, li).forEach((r) => { const o = luxOne(p, d, li, r); if (o) out.push(o); }));
    return out;
  };
  /** E4 (S3): vienos patalpos apšvieta (tas pats kaip Eng.lux elementas) – „Pataisyti“ ciklui nereikia skaičiuoti visų patalpų. */
  function luxOne(p, d, li, r) {
    const X = Eng.LUX;
    {
      // grynasis plotas – kaip plotų lentelėje ir energiniame naudingume (vidiniai sienų paviršiai)
      const A = N.Norms && N.Norms.netArea ? N.Norms.netArea(p, r) : N.roomNetArea ? N.roomNetArea(p, r) : G.absArea(r.pts) / 1e4;
      const per = r.pts.reduce((s, v, i) => s + G.dist(v, r.pts[(i + 1) % r.pts.length]), 0) / 100;
      const nd = luxNeed(r.type, A, per, lvl(p, li).height);
      if (!nd) return null;
      const pts = (d.elec || []).filter((q) => q.level === li && q.room === r.id && LUXT.has(q.t) && !q.out).map((q) => ({ x: q.x, y: q.y, lm: lmOf(q), t: q.t, id: q.id }));
      const cat = (d.sum && d.sum.elec && d.sum.elec.luxCat) || {};
      itemsIn(p, r).filter((it) => (N.ITEMS[it.cat] || {}).price === 'ELE-04').forEach((it) => pts.push({ x: it.x, y: it.y, lm: it.cat === 'pendant' ? X.lm.pendant : cat[r.id] || X.lm.light, t: 'cat', id: it.id }));
      const flux = pts.reduce((s, q) => s + q.lm, 0);
      const E = (flux * nd.UF * X.MF) / A;
      const bb = G.bbox(r.pts);
      let dmax = 0, far = null;
      const stL = 25 * Math.max(1, Math.sqrt(Math.max(1, bb.w * bb.h) / 625 / 3000)); // E1: labai didelėje patalpoje (> ~190 m²) – retesnis tinklelis (apsauga nuo užstrigimo)
      for (let x = bb.x0 + 12.5; x < bb.x1; x += stL) for (let y = bb.y0 + 12.5; y < bb.y1; y += stL) {
        if (!G.inPoly([x, y], r.pts)) continue;
        const dd = pts.length ? Math.min(...pts.map((q) => Math.hypot(q.x - x, q.y - y))) : Infinity;
        if (dd > dmax) { dmax = dd; far = [x, y]; }
      }
      const dark = E < nd.req - 0.5, farOk = dmax <= X.maxDist;
      return { room: r.id, level: li, name: r.name || RT(r).name, type: r.type, A, req: nd.req, plane: nd.plane, k: nd.k, UF: nd.UF, need: nd.need, n: pts.length, flux, E, dmax, far, ok: !dark && farOk, dark, farBad: !farOk, ids: pts.map((q) => q.id), eids: pts.filter((q) => q.t !== 'cat').map((q) => q.id) };
    }
  }
  function lightSpots(R) {
    const pts = R.r.pts, bb = G.bbox(pts), a = R.area;
    const Lg = Math.max(bb.w, bb.h), Sh = Math.max(1, Math.min(bb.w, bb.h));
    let n = a <= 16 ? 1 : a <= 32 ? 2 : a <= 50 ? 3 : 4;
    if ((R.type === 'corridor' || R.type === 'hall') && Lg / Sh > 2) n = Math.max(1, Math.round(Lg / 320));
    if (n === 1) return [R.lp];
    const out = [];
    if (n === 4 && Lg / Sh < 1.8) {
      [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].forEach(([fx, fy]) => out.push([bb.x0 + bb.w * fx, bb.y0 + bb.h * fy]));
    } else {
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n;
        out.push(bb.w >= bb.h ? [bb.x0 + bb.w * f, bb.y0 + bb.h / 2] : [bb.x0 + bb.w / 2, bb.y0 + bb.h * f]);
      }
    }
    const res = [];
    out.map((q) => (G.inPoly(q, pts) ? q : R.lp)).forEach((q) => { if (!res.some((x) => G.dist(x, q) < 80)) res.push(q); });
    return res;
  }
  function pickSwitchDoors(C, R, doors) {
    if (!doors.length) return [];
    const sc = doors.map((q) => {
      const other = roomAt(C.p, R.li, add2(q.fr.c, mulv(q.e.n, -(q.e.t / 2 + 30))));
      let v = 2;
      if (!other) v = ['hall', 'corridor', 'living'].includes(R.type) ? 5 : 1;
      else if (['hall', 'corridor'].includes(other.type)) v = 4;
      else if (other.type === 'living') v = 3;
      return { q, v };
    }).sort((a, b) => b.v - a.v);
    if (!(['corridor', 'hall', 'living'].includes(R.type) && doors.length >= 2)) return [sc[0].q];
    let best = null;
    for (let i = 0; i < doors.length; i++) for (let j = i + 1; j < doors.length; j++) {
      const d = G.dist(doors[i].fr.c, doors[j].fr.c);
      if (!best || d > best.d) best = { d, a: doors[i], b: doors[j] };
    }
    return best && best.d > 250 ? [best.a, best.b] : [sc[0].q];
  }
  function switchSpot(q) {
    const e = q.e;
    const ds = doorSides(q.x);
    const sl = G.proj(e.a, e.b, ds.lock).t * e.len, sh = G.proj(e.a, e.b, ds.hinge).t * e.len;
    const dir = sl >= sh ? 1 : -1;
    let s = sl + dir * 15;
    if (s < 10 || s > e.len - 10) s = sh - dir * 15;
    return N.clamp(s, 10, e.len - 10);
  }

  function genElec(C, ctx) {
    const { p, levels, L, U } = C;
    const pts = [];
    const add = (o) => { const q = Object.assign({ id: uid('e'), k: 'pt' }, o); pts.push(q); return q; };
    const wallPt = (R, e, s, o) => { const busy = pts.filter((q) => q.wall && q.k === 'pt' && q.level === R.li && q.room === R.r.id && q.ang === eAng(e) && q.z != null && o.z != null && Math.abs(q.z - o.z) < 8).map((q) => (q.x - e.a[0]) * e.u[0] + (q.y - e.a[1]) * e.u[1]), xy = ePt(e, wallSpot(e, s, R.ops, o.z, busy), 4); return add(Object.assign({ level: R.li, x: r1(xy[0]), y: r1(xy[1]), ang: eAng(e), room: R.r.id, wall: true }, o)); };
    const atNearest = (R, pt, o, maxD = 90) => {
      const w = onWall(R, pt);
      if (w && w.d - w.e.t / 2 < maxD) return wallPt(R, w.e, w.s, o);
      return add(Object.assign({ level: R.li, x: r1(pt[0]), y: r1(pt[1]), ang: 0, room: R.r.id, floor: true }, o));
    };
    const ded = (R, pt, key, o = {}) => atNearest(R, pt, Object.assign({ t: 'ded', key, z: 30 }, o), 120);
    const has = (key) => pts.some((q) => q.t === 'ded' && q.key === key);
    const ulights = [];
    const luxCat = {}; // katalogo lubinių šviestuvų parinktas srautas pagal patalpą, lm

    levels.forEach((li) => {
      L[li].rooms.forEach((R) => {
        const { r, type, its, edges, ops } = R;
        const userS = its.filter((i) => i.cat === 'socket');
        const userW = its.filter((i) => i.cat === 'switch').length;
        const userLi = its.filter((i) => (N.ITEMS[i.cat] || {}).price === 'ELE-04');
        const userL = userLi.length;
        userLi.forEach((i) => ulights.push({ id: i.id, x: i.x, y: i.y, level: li, t: 'light' }));
        const wet = !!R.T.wet;
        /* šviestuvai */
        const lights = [];
        if (!userL) {
          const tbl = its.find((i) => /^dining/.test(i.cat));
          const isl = its.find((i) => i.cat === 'kit-island');
          if (tbl) lights.push(add({ t: 'pendant', level: li, x: r1(tbl.x), y: r1(tbl.y), room: r.id }));
          if (isl) {
            const dm = N.itemDims(isl), dir = G.rot([1, 0], ((isl.rot || 0) * Math.PI) / 180);
            [-0.25, 0.25].forEach((f) => lights.push(add({ t: 'pendant', level: li, x: r1(isl.x + dir[0] * dm.w * f), y: r1(isl.y + dir[1] * dm.w * f), room: r.id })));
          }
          if (!(lights.length && R.area < 22)) {
            lightSpots(R).forEach((q) => { if (!lights.some((l) => G.dist([l.x, l.y], q) < 90)) lights.push(add({ t: 'light', level: li, x: r1(q[0]), y: r1(q[1]), room: r.id, ip: wet || undefined })); });
          }
        }
        const vCat = setAutoLm(p, R, lights, userLi, L[li].H);
        if (vCat) luxCat[r.id] = vCat;
        /* jungikliai */
        if (!userW && (lights.length || userL)) {
          const ctrl = lights.map((l) => l.id).concat(userLi.map((i) => i.id));
          const doors = ops.filter((q) => q.o.kind === 'door' && q.o.type !== 'garage');
          const chosen = pickSwitchDoors(C, R, doors);
          chosen.forEach((q) => wallPt(R, q.e, switchSpot(q), { t: chosen.length > 1 ? 'switch2' : 'switch', z: 110, ctrl: ctrl.slice() }));
          if (!chosen.length) {
            const e = edges.find((x) => !x.ext) || edges[0];
            const fs = freeSpots(e, ops, R.blocks.get(e));
            wallPt(R, e, fs.length ? fs[0] : e.len / 2, { t: 'switch', z: 110, ctrl: ctrl.slice() });
          }
        }
        /* rozetės */
        const S = [];
        const sock = (pt, o, maxD) => { const q = atNearest(R, pt, Object.assign({ t: 'socket', n: 2, z: 30, grp: wet ? 'wet' : 'gen' }, o), maxD); S.push(q); return q; };
        let hob = false;
        const kb = its.filter((i) => i.cat === 'kit-base' || i.cat === 'kit-base-low').sort((a, b) => (a.fx === 'sink' || a.fx === 'none') - (b.fx === 'sink' || b.fx === 'none') || N.itemDims(b).w - N.itemDims(a).w); // kaitlentė – ant „hob“ dalies (fx)
        kb.forEach((it, idx) => {
          const b = itemBack(it);
          const n = Math.max(1, Math.round(b.dm.w / 120));
          for (let k = 0; k < n; k++) sock(add2(b.p, mulv(b.dir, ((k + 0.5) / n - 0.5) * b.dm.w)), { z: 110, grp: 'kitchen' });
          if (idx === 0) {
            hob = true;
            ded(R, add2(b.p, mulv(b.dir, 0.12 * b.dm.w)), 'hob', { z: 50 });
            ded(R, add2(b.p, mulv(b.dir, -0.3 * b.dm.w)), 'dw');
            if (it.cat === 'kit-base') sock(add2(b.p, mulv(b.dir, 0.12 * b.dm.w)), { n: 1, z: 200, grp: 'kitchen', lab: 'GT' });
          }
        });
        its.filter((i) => i.cat === 'kit-tall').forEach((it) => ded(R, itemBack(it).p, 'oven', { z: 50 }));
        its.filter((i) => i.cat === 'kit-island').forEach((it) => {
          S.push(add({ t: 'socket', n: 2, z: 30, grp: 'kitchen', level: li, x: r1(it.x), y: r1(it.y), ang: 0, room: r.id, floor: true }));
          if (!hob) { hob = true; add({ t: 'ded', key: 'hob', z: 50, level: li, x: r1(it.x + 30), y: r1(it.y), ang: 0, room: r.id, floor: true }); }
        });
        its.filter((i) => i.cat === 'fridge').forEach((it) => sock(itemBack(it).p, { n: 1, grp: 'kitchen' }));
        /* virtuvės planuotojo moduliai (kitchen.js, km-*): galios išvadai prie prietaisų, rozetės virš stalviršio */
        const kms = its.filter((i) => kmOf(i)).concat(N.Core && N.Core.Points && N.Core.Points.virtualModules ? N.Core.Points.virtualModules(its) : []); // T78: gamintojų virtuvių moduliai
        if (kms.length && N.Core && N.Core.Points) {
          // Modulis A: taškai iš produktų (N.Core.Points.room – D.points): prietaisų išvadai ir rozetės, stalviršio rozetės (2 lizdai kas 120 cm,
          // ≥ 60 cm nuo plautuvės krašto arba IP44), salos grindų rozetė. Ištrynus modulį – jo taškų nebėra.
          N.Core.Points.room(p, r, kms).forEach((q) => {
            if (q.t === 'ded') {
              if (q.key === 'hob') hob = true;
              if (q.isl) atNearest(R, [q.x, q.y], { t: 'ded', key: q.key, z: q.z }, -1e9);
              else ded(R, [q.x, q.y], q.key, { z: q.z });
            } else if (q.t === 'socket') {
              const o = { n: q.n, z: q.z, grp: 'kitchen' };
              if (q.lab) o.lab = q.lab;
              if (q.ip) o.ip = true;
              if (q.floor) S.push(add(Object.assign({ t: 'socket', level: li, x: r1(q.x), y: r1(q.y), ang: 0, room: r.id, floor: true }, o)));
              else sock([q.x, q.y], o, q.maxD);
            }
          });
        } else if (kms.length) {
          const isl = (it) => it.kr === 'i';
          const at = (it, f = 0) => { const b = itemBack(it); return add2(b.p, mulv(b.dir, f * b.dm.w)); };
          const kded = (it, key, o, f) => (isl(it) ? atNearest(R, [it.x, it.y], Object.assign({ t: 'ded', key, z: 30 }, o), -1e9) : ded(R, at(it, f), key, o));
          kms.forEach((it) => {
            const k = kmOf(it), sub = (N.ITEMS[it.cat] || {}).sub;
            if (k === 'hob') { hob = true; kded(it, 'hob', { z: 50 }, 0.3); if (sub === 'oven') kded(it, 'oven', { z: 50 }, -0.3); } // centre – gartraukio rozetė
            else if (k === 'dish') kded(it, 'dw', { z: 30 });
            else if (k === 'tall' && sub === 'oven') { kded(it, 'oven', { z: 50 }); sock(at(it), { n: 1, z: 200, grp: 'kitchen', lab: 'MB' }, 120); }
            else if (k === 'tall' && sub === 'fridge') sock(at(it), { n: 1, z: 200, grp: 'kitchen', lab: 'ŠD' }, 120);
            else if (k === 'hood' && isl(it)) S.push(add({ t: 'socket', n: 1, z: 230, grp: 'kitchen', lab: 'GT', level: li, x: r1(it.x), y: r1(it.y), ang: 0, room: r.id, floor: true }));
            else if (k === 'hood') sock(at(it), { n: 1, z: 200, grp: 'kitchen', lab: 'GT' }, 120);
          });
          // rozetės virš stalviršio (z 110): kas ~1 m palei sieninę eilę, ne arčiau kaip 30 cm nuo plautuvės ir kaitlentės ašies
          const wet = kms.filter((it) => ['sink', 'hob'].includes(kmOf(it))).map((it) => at(it));
          const top = [];
          kms.filter((it) => !isl(it) && ['base', 'drawer', 'corner'].includes(kmOf(it))).forEach((it) => {
            const b = itemBack(it);
            [-0.25, 0.25].forEach((f) => {
              const q = add2(b.p, mulv(b.dir, f * b.dm.w));
              if (wet.some((w) => G.dist(w, q) < 30) || top.some((x) => G.dist(x, q) < 100)) return;
              top.push(q);
              sock(q, { z: 110, grp: 'kitchen' });
            });
          });
          const ii = kms.filter(isl);
          if (ii.length) S.push(add({ t: 'socket', n: 2, z: 30, grp: 'kitchen', level: li, x: r1(ii.reduce((a, it) => a + it.x, 0) / ii.length), y: r1(ii.reduce((a, it) => a + it.y, 0) / ii.length), ang: 0, room: r.id, floor: true }));
        }
        if (type === 'kitchen' && !hob) {
          const e = edges.slice().sort((a, b) => b.len - a.len)[0];
          const fs = freeSpots(e, ops, null, 40);
          if (fs.length) {
            const mid = fs[Math.floor(fs.length / 2)];
            wallPt(R, e, mid, { t: 'ded', key: 'hob', z: 50 });
            wallPt(R, e, N.clamp(mid - 70, 30, e.len - 30), { t: 'ded', key: 'dw', z: 30 });
            wallPt(R, e, N.clamp(mid + 90, 30, e.len - 30), { t: 'ded', key: 'oven', z: 50 });
            [mid - 140, mid + 160].forEach((s2) => { if (s2 > 30 && s2 < e.len - 30) S.push(wallPt(R, e, s2, { t: 'socket', n: 2, z: 110, grp: 'kitchen' })); });
          }
        }
        its.forEach((it) => {
          const c = N.ITEMS[it.cat];
          if (!c || c.km || ['kit-base', 'kit-base-low', 'kit-tall', 'kit-island', 'fridge', 'socket', 'switch'].includes(it.cat)) return;
          const b = itemBack(it);
          if (it.cat === 'washer') return ded(R, b.p, 'washer', { z: 110 });
          if (it.cat === 'dryer') return ded(R, b.p, 'dryer', { z: 110 });
          if (it.cat === 'heatpump-in') return ded(R, b.p, 'hp', { z: 150 });
          if (it.cat === 'recup') return ded(R, b.p, 'recup', { z: 150 });
          if (it.cat === 'sauna-stove') return ded(R, b.p, 'sauna', { z: 50 });
          if (!c.sockets) return;
          if (c.model === 'bed' || c.model === 'bunk') { (c.model === 'bunk' ? [1] : [-1, 1]).forEach((sg) => {
            // lova prie šoninės sienos: naktinio stalelio pusėje vietos nėra – rozetė virš čiužinio (70 cm), kitaip liktų sienų sandūroje
            const q = add2(b.p, mulv(b.dir, sg * (b.dm.w / 2 + 28))), w = onWall(R, q), sp = w ? G.proj(w.e.a, w.e.b, q).t * w.e.len : 0;
            sock(q, w && w.d - w.e.t / 2 < 90 && (sp < w.e.s0 + 8 || sp > w.e.s1 - 8) ? { n: 2, z: 70 } : { n: 2 });
          }); return; }
          if (it.cat === 'towel') return sock(b.p, { n: 1, lab: 'RD', ip: true });
          if (it.cat === 'mirror') return sock(b.p, { n: 1, ip: true, z: 120 });
          sock(b.p, { n: Math.min(4, c.sockets), ip: wet || undefined }, c.wall ? 90 : 120);
        });
        // likusios vietos tolygiai palei sienas
        let target = SOCK[type] != null ? SOCK[type] : 2;
        if (['living', 'dining', 'kitchen', 'gym', 'garage'].includes(type)) target = Math.max(target, Math.min(40, Math.round(R.area / (type === 'kitchen' ? 12 : 9)))); // E1: ne daugiau 40 (apsauga nuo užstrigimo labai didelėje patalpoje)
        const have = S.filter((q) => !(type === 'kitchen' && q.grp === 'kitchen')).length + userS.length;
        const need = Math.max(0, target - have);
        if (need) {
          const rep = S.map((q) => [q.x, q.y]).concat(userS.map((i) => [i.x, i.y])).concat(ops.filter((q) => q.o.kind === 'door').map((q) => q.fr.c));
          const cand = [];
          edges.forEach((e) => freeSpots(e, ops, R.blocks.get(e)).forEach((s2) => cand.push({ e, s: s2, q: ePt(e, s2, 4) })));
          for (let k = 0; k < need && cand.length; k++) {
            let best = null;
            cand.forEach((c) => {
              const dmin = rep.length ? Math.min(...rep.map((x) => G.dist(x, c.q))) : c.s;
              if (!best || dmin > best.dmin) best = { c, dmin };
            });
            if (!best || (rep.length && best.dmin < 60)) break;
            rep.push(best.c.q);
            S.push(wallPt(R, best.c.e, best.c.s, { t: 'socket', n: SINGLE.has(type) ? 1 : 2, z: 30, grp: wet ? 'wet' : 'gen', ip: wet || undefined }));
          }
        }
      });
    });

    /* drėgnose patalpose rozetes atitraukiame ≥ 60 cm nuo dušo ir vonios (HD 60364-7-701) */
    levels.forEach((li) => L[li].rooms.filter((R) => R.T.wet).forEach((R) => {
      const boxes = R.its.filter((it) => /^(shower|bath)/.test(it.cat)).map((it) => { const dm = N.itemDims(it); return G.itemPts(it, dm.w, dm.d); });
      if (!boxes.length) return;
      const near = (q) => boxes.some((b) => G.inPoly(q, b) || b.some((v, i) => G.proj(v, b[(i + 1) % b.length], q).d < 60));
      pts.filter((q) => q.room === R.r.id && q.t === 'socket' && q.lab !== 'RD' && near([q.x, q.y])).forEach((q) => {
        let best = null;
        R.edges.forEach((e) => freeSpots(e, R.ops, null, 20, 10).forEach((s2) => {
          const xy = ePt(e, s2, 4);
          if (near(xy) || pts.some((x) => x !== q && x.level === li && G.dist([x.x, x.y], xy) < 30)) return;
          const d = G.dist(xy, [q.x, q.y]);
          if (!best || d < best.d) best = { e, xy, d };
        }));
        if (best && best.d < 300) { q.x = r1(best.xy[0]); q.y = r1(best.xy[1]); q.ang = eAng(best.e); q.floor = undefined; q.wall = true; }
      });
    }));
    /* lauko šviestuvai ir rozetės prie išorės durų */
    const extDoors = [];
    levels.filter((li) => li >= 0).forEach((li) => L[li].rooms.forEach((R) => R.ops.forEach((q) => {
      if (q.o.kind !== 'door' || !q.e.ext) return;
      if (roomAt(p, li, add2(q.fr.c, mulv(q.e.n, -(q.e.t / 2 + 30))))) return;
      extDoors.push({ R, q, li });
    })));
    extDoors.forEach(({ R, q }) => {
      const e = q.e;
      const ds = doorSides(q.x);
      const sl = G.proj(e.a, e.b, ds.lock).t * e.len, sh = G.proj(e.a, e.b, ds.hinge).t * e.len;
      const dir = sl >= sh ? 1 : -1;
      const s = N.clamp(sl + dir * 35, 15, e.len - 15);
      const o = ePt(e, s, -e.t - 6);
      const lo = add({ t: 'light-out', level: R.li, x: r1(o[0]), y: r1(o[1]), ang: (eAng(e) + 180) % 360, room: R.r.id, wall: true, out: true });
      let sw = pts.filter((x) => (x.t === 'switch' || x.t === 'switch2') && x.room === R.r.id).sort((a, b) => G.dist([a.x, a.y], q.fr.c) - G.dist([b.x, b.y], q.fr.c))[0];
      if (!sw || G.dist([sw.x, sw.y], q.fr.c) > 220) sw = wallPt(R, e, switchSpot(q), { t: 'switch', z: 110, ctrl: [] });
      sw.ctrl = (sw.ctrl || []).concat(lo.id);
    });
    const zones = C.outdoor.filter((z) => z.type === 'terrace' || z.type === 'patio').slice(0, 2);
    zones.forEach((z) => {
      const c = G.centroid(z.pts);
      let best = null;
      extDoors.filter((d) => d.li === 0).forEach((d) => { const dd = G.dist(d.q.fr.c, c); if (!best || dd < best.dd) best = { d, dd }; });
      if (best && best.dd < 900) {
        const e = best.d.q.e;
        const ds = doorSides(best.d.q.x);
        const sl = G.proj(e.a, e.b, ds.lock).t * e.len, sh = G.proj(e.a, e.b, ds.hinge).t * e.len;
        const dir = sl >= sh ? 1 : -1;
        const s = N.clamp(sh - dir * 40, 15, e.len - 15);
        const o = ePt(e, s, -e.t - 6);
        add({ t: 'socket', n: 2, z: 40, grp: 'out', ip: true, out: true, level: 0, x: r1(o[0]), y: r1(o[1]), ang: (eAng(e) + 180) % 360, room: best.d.R.r.id, wall: true });
      } else {
        const f = extFace(C, 0, c);
        if (f) add({ t: 'socket', n: 2, z: 40, grp: 'out', ip: true, out: true, level: 0, x: r1(f.outside[0]), y: r1(f.outside[1]), ang: (eAng(f.e) + 180) % 360, room: f.R.r.id, wall: true });
      }
    });
    /* elektromobilis */
    const gar = C.L[C.g0] && C.L[C.g0].rooms.find((R) => R.type === 'garage');
    if (gar) {
      const car = gar.its.find((i) => i.cat === 'car');
      const sp = interiorSpot(gar, car ? [car.x, car.y] : null);
      wallPt(gar, sp.e, sp.s, { t: 'ded', key: 'ev', z: 120 });
    } else {
      const dw = C.outdoor.find((z) => z.type === 'driveway');
      if (dw) {
        const f = extFace(C, 0, G.centroid(dw.pts));
        if (f) add({ t: 'ded', key: 'ev', z: 120, out: true, level: 0, x: r1(f.outside[0]), y: r1(f.outside[1]), ang: (eAng(f.e) + 180) % 360, room: f.R.r.id, wall: true });
      }
    }
    /* šilumos siurblys ir rekuperatorius, jei nėra baldo */
    if (U.heat && !has('hp') && ctx.src) { const sp = ctx.src; add({ t: 'ded', key: 'hp', z: 150, level: sp.li, x: r1(sp.dhw[0]), y: r1(sp.dhw[1] ), ang: sp.ang, room: sp.room, wall: true }); }
    if (U.recup && !has('recup') && ctx.unit) add({ t: 'ded', key: 'recup', z: 150, level: ctx.unit.li, x: r1(ctx.unit.pt[0]), y: r1(ctx.unit.pt[1]), ang: ctx.unit.ang, room: ctx.unit.room, wall: true });
    /* laiptai: perjungiami jungikliai apačioje ir viršuje, šviestuvas virš laiptų */
    levels.forEach((li) => {
      if (!levels.includes(li + 1)) return;
      p.items.filter((it) => it.level === li && (N.ITEMS[it.cat] || {}).stairs).forEach((it) => {
        const c = [it.x, it.y];
        const R0 = L[li].rooms.find((R) => G.inPoly(c, R.r.pts));
        let R1 = L[li + 1].rooms.find((R) => G.inPoly(c, R.r.pts));
        if (!R1) { let bd = 400; L[li + 1].rooms.forEach((R) => { const w = onWall(R, c); if (w && w.d < bd) { bd = w.d; R1 = R; } }); }
        if (!R0 || !R1) return;
        const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180;
        const ax = G.rot([0, 1], a);
        const bot = add2(c, mulv(ax, dm.d / 2)), top = add2(c, mulv(ax, -dm.d / 2));
        let lamp;
        if (G.inPoly(c, R1.r.pts)) lamp = add({ t: 'light', level: li + 1, x: r1(c[0]), y: r1(c[1]), room: R1.r.id, lab: 'L' });
        const ctrl = lamp ? [lamp.id] : pts.filter((q) => q.level === li + 1 && q.room === R1.r.id && LIGHTT.has(q.t)).map((q) => q.id);
        if (!ctrl.length) return;
        [[R0, bot], [R1, top]].forEach(([R, end]) => {
          const w = onWall(R, end);
          if (!w) return;
          const xy = ePt(w.e, w.s, 4);
          if (pts.some((q) => q.level === R.li && SWT.has(q.t) && G.dist([q.x, q.y], xy) < 45)) {
            const s0 = pts.find((q) => q.level === R.li && SWT.has(q.t) && G.dist([q.x, q.y], xy) < 45);
            s0.t = 'switch2'; s0.ctrl = (s0.ctrl || []).concat(ctrl);
            return;
          }
          wallPt(R, w.e, w.s, { t: 'switch2', z: 110, ctrl: ctrl.slice(), stair: true });
        });
      });
    });
    /* dūmų detektoriai: kiekviename miegamajame ir koridoriuje prieš miegamuosius (PAGD 1-66 52 p.; e1228 – miegamųjų anksčiau trūko), kituose aukštuose – bent vienas; CO – prie kuro katilo ar židinio */
    const keepU = (ctx.keep && ctx.keep.user) || [];
    const hasDet = new Set(p.items.filter((it) => it.cat === 'smoke').map((it) => { const r = roomAt(p, it.level, [it.x, it.y]); return r ? r.id : ''; }).concat(keepU.filter((q) => q.t === 'smoke' || q.t === 'smokeco').map((q) => q.room)));
    const ceilSpot = (R) => {
      const st = p.items.filter((it) => (it.level === R.li || it.level === R.li - 1) && (N.ITEMS[it.cat] || {}).stairs).map((it) => { const dm = N.itemDims(it); return G.itemPts(it, dm.w, dm.d); });
      const free = (q) => G.inPoly(q, R.r.pts) && !st.some((poly) => G.inPoly(q, poly) || poly.some((v, i) => G.proj(v, poly[(i + 1) % poly.length], q).d < 45)) && !pts.some((x) => x.level === R.li && (LIGHTT.has(x.t) || x.t === 'smoke') && G.dist([x.x, x.y], q) < 60);
      const c = R.lp;
      for (const d of [[0, -70], [0, 85], [150, 0], [-150, 0], [200, -50], [-200, -50], [0, 0]]) { const q = add2(c, d); if (free(q)) return q; }
      return c;
    };
    const det = (R, t) => { if (hasDet.has(R.r.id)) return; hasDet.add(R.r.id); const q = ceilSpot(R); add({ t, level: R.li, x: r1(q[0]), y: r1(q[1]), room: R.r.id, ang: 0 }); };
    const fuel = ((N.HEATING || {})[U.heat] || {}).fuel;
    levels.forEach((li) => {
      const rooms = L[li].rooms;
      if (fuel === 'gas' || fuel === 'pellet') { const T = rooms.find((R) => R.r.id === (ctx.src && ctx.src.room)) || rooms.find((R) => R.type === 'tech'); if (T && T.li === li) det(T, 'smokeco'); }
      rooms.filter((R) => R.its.some((i) => (N.ITEMS[i.cat] || {}).sym === 'fireplace' && i.cat !== 'fireplace-bio')).forEach((R) => det(R, 'smokeco'));
      const circ = rooms.filter((R) => R.type === 'corridor' || R.type === 'hall').sort((a, b) => b.area - a.area);
      if (rooms.some((R) => R.type === 'bedroom' || R.type === 'kids')) { rooms.filter((R) => R.type === 'bedroom' || R.type === 'kids').forEach((R) => det(R, 'smoke')); circ.forEach((R) => det(R, 'smoke')); }
      if (!rooms.some((R) => hasDet.has(R.r.id))) {
        const R = circ[0] || rooms.find((x) => x.type === 'living') || rooms.slice().sort((a, b) => b.area - a.area)[0];
        if (R) det(R, 'smoke');
      }
    });
    /* TV ir duomenų lizdai prie TV baldo ir darbo stalo */
    levels.forEach((li) => L[li].rooms.forEach((R) => R.its.forEach((it) => {
      const tv = it.cat === 'tv' || it.cat === 'tv-wall', desk = /^desk/.test(it.cat);
      if (!tv && !desk) return;
      const b = itemBack(it);
      const sh = Math.min(45, b.dm.w / 2 - 10);
      atNearest(R, add2(b.p, mulv(b.dir, sh)), { t: 'data', z: 30 }, 120);
      if (tv) atNearest(R, add2(b.p, mulv(b.dir, -sh)), { t: 'tv', z: 30 }, 120);
    })));
    /* durų skambutis prie pagrindinio įėjimo */
    const main = extDoors.filter((d) => d.li === C.g0).sort((a, b) => (['hall', 'corridor'].includes(b.R.type) ? 1 : 0) - (['hall', 'corridor'].includes(a.R.type) ? 1 : 0))[0];
    if (main) {
      const e = main.q.e, ds = doorSides(main.q.x);
      const sl = G.proj(e.a, e.b, ds.lock).t * e.len, sh = G.proj(e.a, e.b, ds.hinge).t * e.len;
      const dir = sl >= sh ? 1 : -1;
      const s = N.clamp(sl + dir * 70, 15, e.len - 15);
      const o = ePt(e, s, -e.t - 6);
      add({ t: 'bell', level: main.R.li, x: r1(o[0]), y: r1(o[1]), ang: (eAng(e) + 180) % 360, room: main.R.r.id, wall: true, out: true, z: 130 });
    }
    /* skydas */
    const PR = pickRoom(C, ['tech', 'hall', 'corridor', 'garage', 'laundry', 'storage']) || (C.L[C.g0] && C.L[C.g0].rooms[0]);
    let panel = null;
    if (PR) {
      const door = PR.ops.find((q) => q.o.kind === 'door');
      const sp = interiorSpot(PR, door ? door.fr.c : null);
      panel = wallPt(PR, sp.e, sp.s, { t: 'panel', z: 150 });
      // jei skydas užgulė jungiklį – pasislenkame
      const clash = pts.find((q) => q !== panel && q.level === panel.level && G.dist([q.x, q.y], [panel.x, panel.y]) < 40);
      if (clash) { const xy = ePt(sp.e, N.clamp(sp.s + 60, 20, sp.e.len - 20), 4); panel.x = r1(xy[0]); panel.y = r1(xy[1]); }
    }
    // apšvieta pagal normą jau sugeneruotame plane: kur trūksta, didinamas srautas ir pridedami šviestuvai (kaip „Pataisyti“),
    // nauji šviestuvai – automatiniai (su raktu), valdomi to kambario jungikliu
    {
      const uKeep = ((ctx.keep || {}).user || []).filter((q) => L[q.level]).map((q) => Object.assign({}, q));
      const tmp = { elec: pts.concat(uKeep), sum: { elec: { luxCat } }, vent: ctx.vent || [] };
      Eng.lux(p, tmp).filter((x) => !x.ok).forEach((x) => {
        const r = p.rooms.find((q) => q.id === x.room);
        if (!r) return;
        luxRoomFix(p, tmp, r, { mk: (q) => { pts.push(q); pts.filter((w) => SWT.has(w.t) && w.level === q.level && w.room === q.room && w.ctrl).forEach((w) => w.ctrl.push(q.id)); } });
      });
    }
    // automatinių taškų raktai: pagal juos sugeneravus iš naujo atkuriami rankiniai pakeitimai
    const seen = {};
    pts.forEach((q) => {
      let k = [q.t, q.key || q.grp || '', q.room || '', Math.round(q.x / 20), Math.round(q.y / 20)].join('|');
      seen[k] = (seen[k] || 0) + 1;
      if (seen[k] > 1) k += '#' + seen[k];
      q.key0 = k;
    });
    ceilCoord(pts, ctx.vent || [], L);
    const keep = ctx.keep || {};
    let all = pts;
    const mods = keep.mods;
    if (mods) {
      const rm = new Set(mods.removed || []);
      const gone = new Set(all.filter((q) => rm.has(q.key0)).map((q) => q.id));
      all = all.filter((q) => !gone.has(q.id));
      all.forEach((q) => {
        if (q.ctrl) q.ctrl = q.ctrl.filter((id) => !gone.has(id));
        const m = mods.set && mods.set[q.key0];
        if (m) Object.assign(q, m);
      });
      if (panel && gone.has(panel.id)) panel = null;
    }
    const user = (keep.user || []).filter((q) => L[q.level]).map((q) => { const o = Object.assign({}, q); delete o.c; if (o.ctrl) o.ctrl = o.ctrl.slice(); return o; });
    all = all.concat(user);
    wireUser(all, ulights);
    const circuits = makeCircuits(C, all, panel, ulights);
    return { pts: all, circuits, panelRoom: PR ? PR.r.name || PR.T.name : '', luxCat };
  }
  /** Rankiniai jungikliai valdo savo kambario šviestuvus; rankiniai šviestuvai prijungiami prie kambario jungiklio. */
  function wireUser(all, ulights = []) {
    const ids = new Set(all.map((q) => q.id).concat(ulights.map((q) => q.id)));
    all.filter((q) => q.user && SWT.has(q.t)).forEach((s) => {
      s.ctrl = (s.ctrl || []).filter((id) => ids.has(id));
      if (!s.ctrl.length && s.t !== 'pir') s.ctrl = all.filter((l) => l.level === s.level && l.room === s.room && LIGHTT.has(l.t) && (!!l.out === !!s.out || l.t === 'light-out')).map((l) => l.id);
    });
    all.filter((q) => q.user && LIGHTT.has(q.t) && q.t !== 'bollard').forEach((l) => {
      if (all.some((s) => s.ctrl && s.ctrl.includes(l.id))) return;
      const sw = all.filter((s) => SWT.has(s.t) && s.level === l.level && s.room === l.room).sort((a, b) => G.dist([a.x, a.y], [l.x, l.y]) - G.dist([b.x, b.y], [l.x, l.y]))[0];
      if (sw) sw.ctrl = (sw.ctrl || []).concat(l.id);
    });
  }

  /** Grandinės: apšvietimas, rozetės pagal aukštus ir zonas, atskiros linijos galingiems prietaisams. */
  function makeCircuits(C, pts, panel, ulights = []) {
    const list = [];
    const mk = (o) => { const c = Object.assign({ id: uid('c'), n: list.length + 1, pts: [] }, o); list.push(c); return c; };
    const chunk = (arr, k, f) => { for (let i = 0; i < arr.length; i += k) f(arr.slice(i, i + k), Math.floor(i / k)); };
    const inLight = (q) => (LIGHTT.has(q.t) && q.t !== 'light-out' && q.t !== 'bollard') || SWT.has(q.t);
    C.levels.forEach((li) => {
      const ln = N.levelName(li);
      const lt = pts.filter((q) => q.level === li && inLight(q));
      const ul = ulights.filter((q) => q.level === li);
      const nl = lt.filter((q) => LIGHTT.has(q.t)).length + ul.length;
      const all = lt.concat(ul);
      // kambariai sudedami į grandines po ≤ 10 šviestuvų (kambarys neskaidomas)
      const rid = (q) => q.room || (roomAt(C.p, li, [q.x, q.y]) || {}).id || '_';
      const byRoom = new Map();
      all.forEach((q) => { const k = rid(q); if (!byRoom.has(k)) byRoom.set(k, []); byRoom.get(k).push(q); });
      const packs = [];
      const nLights = (a) => a.filter((q) => LIGHTT.has(q.t) || ul.includes(q)).length;
      [...byRoom.values()].forEach((a) => {
        const k = nLights(a);
        const pk = nl > 10 ? packs.find((x) => x.n + k <= 10) : packs[0];
        if (pk) { pk.a.push(...a); pk.n += k; } else packs.push({ a: a.slice(), n: k });
      });
      packs.forEach(({ a }, i) => mk({ name: 'Apšvietimas – ' + ln + (i ? ' (' + (i + 1) + ')' : ''), kind: 'light', grp: 'light', level: li, a: 10, cab: '3x1.5', ph: 1, rcd: true, pts: a.filter((q) => !ul.includes(q)).map((q) => q.id), extra: a.filter((q) => ul.includes(q)).map((q) => ({ x: q.x, y: q.y, level: q.level, t: 'light' })) }));
      const kit = pts.filter((q) => q.level === li && q.t === 'socket' && q.grp === 'kitchen');
      chunk(kit, 4, (a, i) => mk({ name: 'Virtuvės rozetės – ' + ln + (i ? ' (' + (i + 1) + ')' : ''), kind: 'socket', grp: 'kitchen', level: li, a: 16, cab: '3x2.5', ph: 1, rcd: true, pts: a.map((q) => q.id) }));
      const wet = pts.filter((q) => q.level === li && q.t === 'socket' && q.grp === 'wet');
      chunk(wet, 8, (a, i) => mk({ name: 'Drėgnų patalpų rozetės (IP44) – ' + ln + (i ? ' (' + (i + 1) + ')' : ''), kind: 'socket', grp: 'wet', level: li, a: 16, cab: '3x2.5', ph: 1, rcd: true, pts: a.map((q) => q.id) }));
      const gen = pts.filter((q) => q.level === li && q.t === 'socket' && (q.grp === 'gen' || !q.grp));
      chunk(gen, 8, (a, i) => mk({ name: 'Rozetės – ' + ln + (i ? ' (' + (i + 1) + ')' : ''), kind: 'socket', grp: 'gen', level: li, a: 16, cab: '3x2.5', ph: 1, rcd: true, pts: a.map((q) => q.id) }));
    });
    const lo = pts.filter((q) => q.t === 'light-out' || q.t === 'bollard');
    if (lo.length) mk({ name: 'Lauko apšvietimas', kind: 'light', grp: 'outl', a: 10, cab: '3x1.5', ph: 1, rcd: true, pts: lo.map((q) => q.id) });
    const so = pts.filter((q) => q.t === 'socket' && q.grp === 'out');
    if (so.length) mk({ name: 'Lauko rozetės (IP44)', kind: 'socket', grp: 'out', a: 16, cab: '3x2.5', ph: 1, rcd: true, pts: so.map((q) => q.id) });
    pts.filter((q) => q.t === 'ded').forEach((q) => { const D = DED[q.key] || DED.oven; mk({ name: D.name, kind: 'ded', grp: 'ded', level: q.level, key: q.key, a: D.a, cab: D.cab, ph: D.ph, rcd: true, rcdA: !!D.rcdA, pts: [q.id] }); });
    pts.filter((q) => q.t === 's400').forEach((q) => mk({ name: 'Trifazė rozetė 400 V', kind: 'ded', grp: 'ded', level: q.level, key: 's400', a: 16, cab: '5x2.5', ph: 3, rcd: true, pts: [q.id] }));
    const byId = new Map(pts.map((q) => [q.id, q]));
    list.forEach((c) => c.pts.forEach((id) => { const q = byId.get(id); if (q) q.c = c.n; }));
    list.forEach((c) => (c.len = cLen(C.p, c, byId, panel)));
    return list;
  }
  /** Kabelio trasa plane tarp dviejų taškų: stačiu kampu, visa po stogu (L ar U formos name – ne per kiemą); į lauko tašką išeinama tik per jo sieną. */
  const cabC = { p: null, r: null, rev: -1, m: null, L: null };
  function cabPath(p, a, b) {
    if (cabC.p !== p || cabC.r !== p.rooms || cabC.rev !== (p._rev || 0)) Object.assign(cabC, { p, r: p.rooms, rev: p._rev || 0, m: new Map(), L: new Map() });
    const A = [a.x, a.y], B = [b.x, b.y], key = [a.level, b.level, a.x, a.y, b.x, b.y].join('|'), had = cabC.m.get(key); if (had) return had;
    const base = [A, [b.x, a.y], B];
    const at = (li) => { let v = cabC.L.get(li); if (!v) { const R = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3).map((r) => r.pts), E = R.flatMap((q) => q.map((u, i) => [u, q[(i + 1) % q.length]])); v = { R, E, xs: [...new Set(R.flat().flatMap((q) => [q[0] - 20, q[0] + 20]))], ys: [...new Set(R.flat().flatMap((q) => [q[1] - 20, q[1] + 20]))] }; cabC.L.set(li, v); } return v; };
    const solve = (li) => {
      const V = at(li); if (!V.R.length) return null;
      const inn = (q) => V.R.some((r) => G.inPoly(q, r)) || V.E.some((e) => G.proj(e[0], e[1], q).d < 3);
      const seg = (u, v) => { const n = Math.max(1, Math.ceil(G.dist(u, v) / 12)); for (let i = 0; i <= n; i++) if (!inn(lerp(u, v, i / n))) return false; return true; };
      const enter = (q) => { if (inn(q)) return q; let h = null; V.E.forEach((e) => { const pr = G.proj(e[0], e[1], q); if (h && pr.d >= h.d) return; const w = lerp(e[0], e[1], N.clamp(pr.t, 0, 1)), k = 20 / (G.dist(w, q) || 1); h = { d: pr.d, q: [w[0] + (w[0] - q[0]) * k, w[1] + (w[1] - q[1]) * k] }; }); return h && inn(h.q) ? h.q : null; };
      const a1 = enter(A), b1 = enter(B); if (!a1 || !b1) return null;
      let best = null;
      const ok = (P) => { const L = polyLen(P); if ((!best || L < best.L - 0.5) && P.every((v, i) => !i || seg(P[i - 1], v))) best = { L, P }; };
      ok([a1, [b1[0], a1[1]], b1]); ok([a1, [a1[0], b1[1]], b1]);
      if (!best) { V.xs.forEach((x) => ok([a1, [x, a1[1]], [x, b1[1]], b1])); V.ys.forEach((y) => ok([a1, [a1[0], y], [b1[0], y], b1])); }
      return best && (a1 === A ? [] : [A]).concat(best.P, b1 === B ? [] : [B]).filter((q, i, Q) => !i || i === Q.length - 1 || G.dist(q, Q[i - 1]) > 0.01);
    };
    const out = solve(b.level) || (a.level !== b.level && solve(a.level)) || base;
    cabC.m.set(key, out); return out;
  }
  const cabMore = (p, a, b) => Math.max(0, polyLen(cabPath(p, a, b)) - Math.abs(a.x - b.x) - Math.abs(a.y - b.y)); // apėjimas aplink kiemą
  /** Kabelio ilgis: artimiausio kaimyno grandinė nuo skydo, kabeliai lubose, +15 % atsargai. */
  function cLen(p, c, byId, panel) {
    const lz = (li) => (N.getLevel(p, li) ? N.levelZ(p, li) : 0);
    const ceilAbs = (li) => lz(li) + lvl(p, li).height;
    const zAbs = (q) => lz(q.level) + (CEILT.has(q.t) ? lvl(p, q.level).height : q.z != null ? q.z : q.t === 'light-out' || q.t === 'lwall' ? 200 : 30);
    const seg = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(zAbs(a) - ceilAbs(a.level)) + Math.abs(zAbs(b) - ceilAbs(b.level)) + Math.abs(ceilAbs(a.level) - ceilAbs(b.level));
    const ch = cableChain(c, byId, panel, seg);
    if (!ch) return 0;
    let total = 150;
    for (let i = 1; i < ch.length; i++) total += seg(ch[i - 1], ch[i]) + cabMore(p, ch[i - 1], ch[i]);
    return Math.round((total * 1.15) / 100);
  }
  /** Grandinės trasa planui ir schemoms: [{a, b, pts, len}] – ta pati taškų eilė ir tas pats kelias (lubomis, stačiu kampu) kaip kabelio ilgiui (cLen) ir 3D. */
  Eng.circuitRoute = (p, d, c) => {
    const byId = new Map((d.elec || []).map((q) => [q.id, q])), panel = (d.elec || []).find((q) => q.t === 'panel');
    const lz = (li) => (N.getLevel(p, li) ? N.levelZ(p, li) : 0), ceilAbs = (li) => lz(li) + lvl(p, li).height;
    const zAbs = (q) => lz(q.level) + (CEILT.has(q.t) ? lvl(p, q.level).height : q.z != null ? q.z : q.t === 'light-out' || q.t === 'lwall' ? 200 : 30);
    const seg = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(zAbs(a) - ceilAbs(a.level)) + Math.abs(zAbs(b) - ceilAbs(b.level)) + Math.abs(ceilAbs(a.level) - ceilAbs(b.level));
    const ch = cableChain(c, byId, panel, seg) || [], out = [];
    for (let i = 1; i < ch.length; i++) out.push({ a: ch[i - 1], b: ch[i], pts: cabPath(p, ch[i - 1], ch[i]), len: seg(ch[i - 1], ch[i]) + cabMore(p, ch[i - 1], ch[i]) });
    return out;
  };
  /** Kabelio taškų eilė: nuo skydo kaskart prie artimiausio dar nepajungto taško (ta pati eilė – ilgiui ir 3D trasai). */
  function cableChain(c, byId, panel, seg) {
    let cur = panel || byId.get(c.pts[0]);
    if (!cur) return null;
    const rest = c.pts.map((id) => byId.get(id)).filter(Boolean).concat(c.extra || []);
    const out = [cur];
    while (rest.length) {
      let bi = 0, bd = Infinity;
      rest.forEach((q, i) => { const d = seg(cur, q); if (d < bd) { bd = d; bi = i; } });
      cur = rest.splice(bi, 1)[0];
      out.push(cur);
    }
    return out;
  }

  /* ================= VANDENTIEKIS IR KANALIZACIJA ================= */
  const FIX = {
    toilet: { t: 'wc', hot: false, dr: 110 }, sink: { t: 'sink', hot: true, dr: 50 }, sink2: { t: 'sink', hot: true, dr: 50, n: 2 },
    shower: { t: 'shower', hot: true, dr: 50 }, 'shower-sq': { t: 'shower', hot: true, dr: 50 }, bathtub: { t: 'bath', hot: true, dr: 50 }, 'bath-free': { t: 'bath', hot: true, dr: 50 },
    washer: { t: 'washer', hot: false, dr: 50 },
  };
  const FIXNAME = { wc: 'Unitazas', sink: 'Praustuvas', shower: 'Dušas', bath: 'Vonia', washer: 'Skalbimo mašina', ksink: 'Virtuvės plautuvė', dw: 'Indaplovė', tap: 'Lauko čiaupas' };
  const FIXSHORT = { wc: 'WC', sink: 'Pr', shower: 'Dš', bath: 'V', washer: 'SM', ksink: 'Pl', dw: 'IM', tap: 'LČ' };
  Eng.FIXNAME = FIXNAME;

  /* ---------- Automatinių taškų raktai ir rankiniai pakeitimai (p.eng.mods) ---------- */
  // raktas skaičiuojamas iš pradinės (sugeneruotos) vietos, todėl perkeltas taškas atpažįstamas ir kitą kartą
  /** Lubų koordinavimas: automatinius šviestuvus ir detektorius patraukiame nuo difuzorių (≥ 30 / 50 cm) ir detektorius nuo sienų (≥ 50 cm). Raktai (key0) jau priskirti, todėl rankiniai pakeitimai išlieka. */
  function ceilCoord(pts, vent, L) {
    const RR = Eng.CEIL_RULES;
    const isDet = (q) => q.t === 'smoke' || q.t === 'smokeco';
    pts.filter((q) => CEILT.has(q.t) && q.t !== 'speaker').forEach((q) => {
      const R = L[q.level] && L[q.level].rooms.find((x) => x.r.id === q.room);
      if (!R) return;
      const df = vent.filter((v) => v.level === q.level && v.k !== 'ln' && (v.t === 'sup' || v.t === 'ext'));
      const need = isDet(q) ? RR.detDiff + 5 : RR.lightDiff + 5;
      const wNeed = isDet(q) ? RR.detWall + 3 : 20;
      const wd = (pt) => Math.min(...R.edges.map((e) => G.proj(e.a, e.b, pt).d - (e.t || 0) / 2));
      const ok = (pt) => G.inPoly(pt, R.r.pts) && wd(pt) >= wNeed && df.every((v) => G.dist(pt, [v.x, v.y]) >= need) && !pts.some((x) => x !== q && x.level === q.level && CEILT.has(x.t) && G.dist([x.x, x.y], pt) < 30);
      const o = [q.x, q.y];
      const bad = df.some((v) => G.dist(o, [v.x, v.y]) < need - 5) || (isDet(q) && wd(o) < wNeed - 3);
      if (!bad) return;
      for (let rad = 10; rad <= 160; rad += 10) {
        let best = null;
        for (let a = 0; a < 16; a++) {
          const pt = [o[0] + Math.cos((a * Math.PI) / 8) * rad, o[1] + Math.sin((a * Math.PI) / 8) * rad];
          if (ok(pt)) { const sc = wd(pt); if (!best || sc > best.sc) best = { pt, sc }; }
        }
        if (best) { q.x = Math.round(best.pt[0]); q.y = Math.round(best.pt[1]); return; }
      }
    });
  }
  function modKey(C, lay, q) {
    const base = [lay, q.t, q.ft || q.key || q.grp || '', q.room || '', Math.round(q.x / 20), Math.round(q.y / 20)].join('|');
    const S = (C._seen = C._seen || {});
    S[base] = (S[base] || 0) + 1;
    return S[base] > 1 ? base + '#' + S[base] : base;
  }
  function modApply(C, lay, q) {
    q.key0 = modKey(C, lay, q);
    const m = C.mods;
    if (!m) return q;
    if ((m.removed || []).includes(q.key0)) q._rm = true;
    else if (m.set && m.set[q.key0]) Object.assign(q, m.set[q.key0]);
    return q;
  }
  const mdel = (q) => { delete q._rm; return q; };
  function fixtures(C) {
    const out = [];
    const F = (R, t, pt, o = {}) => out.push(Object.assign({ id: uid('f'), k: 'pt', t: 'fix', ft: t, hot: ['sink', 'shower', 'bath', 'ksink'].includes(t), dr: t === 'wc' ? 110 : 50, level: R.li, x: r1(pt[0]), y: r1(pt[1]), room: R.r.id }, o));
    C.levels.forEach((li) => C.L[li].rooms.forEach((R) => {
      const before = out.length;
      R.its.forEach((it) => {
        const f = FIX[it.cat];
        if (!f) return;
        const b = itemBack(it);
        const pt = f.t === 'shower' || f.t === 'bath' ? lerp(b.p, [it.x, it.y], 0.35) : add2(b.p, mulv(G.rot([0, 1], ((it.rot || 0) * Math.PI) / 180), 6));
        F(R, f.t, pt, { n: f.n || 1 });
      });
      const kb = R.its.filter((i) => i.cat === 'kit-base' || i.cat === 'kit-base-low').sort((a, b) => (a.fx === 'hob' || a.fx === 'none') - (b.fx === 'hob' || b.fx === 'none') || N.itemDims(b).w - N.itemDims(a).w)[0]; // plautuvė – ant „sink“ dalies (fx)
      const isl = R.its.find((i) => i.cat === 'kit-island');
      const vMods = N.Core && N.Core.Points && N.Core.Points.virtualModules ? N.Core.Points.virtualModules(R.its) : []; // T78: gamintojų virtuvės (pf-*)
      const kmS = R.its.filter((i) => kmOf(i) === 'sink').concat(vMods.filter((i) => i.km === 'sink')), kmD = R.its.filter((i) => kmOf(i) === 'dish').concat(vMods.filter((i) => i.km === 'dish'));
      if ((kmS.length || kmD.length) && N.Core && N.Core.Points) {
        // Modulis A: vandens taškai iš produktų (plautuvė – šaltas, karštas vanduo, nuotekos DN50; indaplovė – šaltas vanduo, nuotekos)
        N.Core.Points.fixtures(N.Core.Points.room(C.p, R.r, kmS.concat(kmD))).forEach((f) => F(R, f.fix, [f.x, f.y]));
      } else if (kmS.length || kmD.length) {
        // virtuvės planuotojo moduliai: plautuvė ir indaplovė – prie modulio galinės sienelės (sala – modulio centre)
        const kpt = (it) => (it.kr === 'i' ? [it.x, it.y] : add2(itemBack(it).p, mulv(G.rot([0, 1], ((it.rot || 0) * Math.PI) / 180), 6)));
        kmS.forEach((it) => F(R, 'ksink', kpt(it)));
        kmD.forEach((it) => F(R, 'dw', kpt(it)));
      } else if (kb) {
        const b = itemBack(kb);
        F(R, 'ksink', add2(b.p, mulv(b.dir, -0.12 * b.dm.w)));
        F(R, 'dw', add2(b.p, mulv(b.dir, -0.3 * b.dm.w)));
      } else if (isl) {
        F(R, 'ksink', [isl.x - 30, isl.y]);
        F(R, 'dw', [isl.x + 30, isl.y]);
      }
      if (out.length > before) return;
      // drėgna patalpa be baldų – tipiniai taškai palei ilgiausią vidinę sieną
      const plan = { bath: ['wc', 'sink', 'shower'], wc: ['wc', 'sink'], laundry: ['washer', 'sink'], kitchen: ['ksink', 'dw'] }[R.type];
      if (!plan) return;
      const e = (R.edges.filter((x) => !x.ext).length ? R.edges.filter((x) => !x.ext) : R.edges).slice().sort((a, b) => b.len - a.len)[0];
      const fs = freeSpots(e, R.ops, R.blocks.get(e), 35);
      plan.forEach((t, i) => { if (!fs.length) return; const s = fs[Math.min(fs.length - 1, Math.round(((i + 0.5) / plan.length) * (fs.length - 1)))]; F(R, t, ePt(e, s, 8)); });
    }));
    return out;
  }
  function sourceSpot(C) {
    const hpIt = C.p.items.find((i) => i.cat === 'heatpump-in' && C.L[i.level]);
    if (hpIt) {
      const R = C.L[hpIt.level].rooms.find((q) => G.inPoly([hpIt.x, hpIt.y], q.r.pts));
      if (R) {
        const b = itemBack(hpIt);
        const fit = [90, -90].map((v) => add2(b.p, mulv(b.dir, v))).map((q) => ({ q, w: onWall(R, q) })), sOf = (x) => G.proj(x.w.e.a, x.w.e.b, x.q).t * x.w.e.len, w = (fit.find((x) => sOf(x) >= x.w.e.s0 + 20 && sOf(x) <= x.w.e.s1 - 20) || fit[0]).w; // kolektorius telpa sienoje: jei vienoje šilumos siurblio pusėje nėra vietos – kitoje
        const man = ePt(w.e, wallSpot(w.e, w.s, R.ops, 105, null, 25, 28), 6);
        return { li: hpIt.level, room: R.r.id, R, man, dhw: [hpIt.x, hpIt.y], ang: eAng(w.e), e: w.e };
      }
    }
    const R = pickRoom(C, ['tech', 'laundry', 'garage', 'storage', 'bath', 'wc', 'hall', 'corridor']) || (C.L[C.g0] && C.L[C.g0].rooms[0]);
    if (!R) return null;
    const sp = interiorSpot(R);
    const s2 = sp.s + 75 <= sp.e.len - 30 ? sp.s + 75 : sp.s - 75;
    return { li: R.li, room: R.r.id, R, man: ePt(sp.e, wallSpot(sp.e, sp.s, R.ops, 105, null, 25, 28), 6), dhw: ePt(sp.e, N.clamp(s2, 30, sp.e.len - 30), 30), ang: eAng(sp.e), e: sp.e };
  }
  /** Stovo vieta: drėgnos patalpos kampas virš/po šaltiniu, kuris yra pastato viduje visuose aukštuose. */
  /** Vidiniai patalpų kampai (15 cm nuo sienų paviršių) – stovams ir šachtoms. */
  function corners(R, off = 12) {
    const out = [], E = R.edges, n = E.length;
    for (let i = 0; i < n; i++) {
      const e = E[i], e2 = E[(i + 1) % n];
      if (G.dist(e.b, e2.a) > 2) continue;
      const cr = e.u[0] * e2.u[1] - e.u[1] * e2.u[0];
      if (cr <= 0.1) continue; // tik išgaubti kampai
      out.push(add2(add2(e.b, mulv(e.n, e.t / 2 + off)), mulv(e2.n, e2.t / 2 + off)));
    }
    return out;
  }
  const insideStrict = (C, li, q) => indoor(C.p, li).some((r) => G.inPoly(q, r.pts));
  /** Vertikalios trasos (stovo, šachtos) vietos bauda visuose aukštuose, per kuriuos ji eina: Infinity – ne patalpoje;
      3000 – prieš langą ar duris; 800 – kambario viduryje (toliau kaip 35 cm nuo sienos); 400 – pačioje sienoje. m – pusė pločio su atsarga, cm. */
  /** Baldai ir įranga, kurių vietoje stovas ar šachta trukdytų (dušas, vonia, lova, spinta, stalas…). Unitazas, augalas, kilimas ir sieniniai daiktai netrukdo: stovas eina už unitazo rėmo. */
  function blockers(C, li) {
    const M = C.blk || (C.blk = {}); if (M[li]) return M[li];
    return (M[li] = (C.p.items || []).filter((i) => i.level === li && !/^(toilet|bidet|plant|rug|carpet|towel|recup|boiler|tech)/.test(i.cat) && (i.z || 0) < 120).map((i) => {
      const c = N.ITEMS[i.cat] || {}; if (c.ceiling || c.outdoor || c.flat) return null;
      const q = N.itemDims(i), a = (-(i.rot || 0) * Math.PI) / 180; return q && q.w >= 30 && q.d >= 20 ? { x: i.x, y: i.y, c: Math.cos(a), s: Math.sin(a), w: q.w / 2, d: q.d / 2 } : null;
    }).filter(Boolean));
  }
  const inBlocker = (C, li, q, m) => blockers(C, li).some((b) => { const dx = q[0] - b.x, dy = q[1] - b.y; return Math.abs(dx * b.c - dy * b.s) < b.w + m && Math.abs(dx * b.s + dy * b.c) < b.d + m; });
  function spotPen(C, span, q, m) {
    let pen = 0;
    for (const li of span) {
      const R = C.L[li] && C.L[li].rooms.find((x) => G.inPoly(q, x.r.pts)); if (!R) return Infinity;
      if (R.ops.some((x) => { const pr = G.proj(x.e.a, x.e.b, q); return pr.d < x.e.t / 2 + 45 && Math.abs(pr.t * x.e.len - x.s) < x.o.w / 2 + m; })) pen += 3000;
      else if (R.ops.some((x) => { if (x.o.kind !== 'door') return false; const pr = G.proj(x.e.a, x.e.b, q); return pr.d < x.e.t / 2 + 110 && Math.abs(pr.t * x.e.len - x.s) < x.o.w / 2; })) pen += 1500; // praėjimas ir varčios lankas prieš duris
      const wd = Math.min(...R.edges.map((e) => G.proj(e.a, e.b, q).d - e.t / 2));
      if (wd > 35) pen += 2500; // laisvai stovintis patalpos viduryje – beveik kaip prieš langą
      else if (wd < 5) pen += 400;
      if (inBlocker(C, li, q, m - 11)) pen += 350; // geriau 3 m ilgesnis vamzdis nei stovas duše ar spintoje
    }
    return pen;
  }
  /** Taškai palei patalpos sienas kas step cm, off cm nuo paviršiaus. */
  const alongWalls = (R, off, step = 20) => R.edges.flatMap((e) => { const o = []; for (let v = (e.s0 || 0) + off; v <= (e.s1 || e.len) - off; v += step) o.push(ePt(e, v, off)); return o; });
  /** Nuotekų atšakos ilgis (cm) palei sienas nuo stovo vietos q iki prietaiso f – tas pats kelias, + 40 cm perėjimui per sieną ir posūkiams. */
  function drainRun(C, li, q, f) {
    const x = { key: 't', pt: [f.x, f.y] }, gr = buildGraph(C.L[li].g, [{ key: 'root', pt: q }, x], 1.2, crossRooms(C, li)), T = routeTree(gr, 'root', [x]), a = gr.at.t;
    if (!a) return Infinity;
    const st = x.direct ? [T.src.q, [x.pt[0], T.src.q[1]], x.pt] : stub(C, a, x.pt, 5);
    return T.edges.reduce((s, E) => s + E.len, 0) + (T.edges.length ? 40 : 0) + polyLen(st) + (T.src ? G.dist(T.src.q, q) : 0);
  }
  /** Visų stovo prietaisų nuotekų vamzdžių ilgis (cm), jei stovas būtų vietoje q. */
  function drainAll(C, q, fx) {
    let sum = 0;
    [...new Set(fx.map((f) => f.level))].forEach((li) => {
      const x = fx.filter((f) => f.level === li).map((f, i) => ({ key: 'd' + i, pt: [f.x, f.y], wc: f.ft === 'wc' })), T = drainTree(buildGraph(C.L[li].g, [{ key: 'root', pt: q }, ...x], 1.2, crossRooms(C, li)), 'root', x);
      sum += T.edges.reduce((s, E) => s + E.len, 0);
    });
    return sum;
  }
  /** Vieta, iš kurios visų unitazų atšakos ≤ 3,8 m, o vamzdžių ir kliūčių (langai, baldai) suma mažiausia; jei tokios nėra – mažiausia kliūčių ir viršyto ilgio suma. */
  function pickByRun(C, sorted, wcs, base, fx) {
    let best = null, good = null;
    const near = (q) => wcs.every((f) => Math.abs(q[0] - f.x) + Math.abs(q[1] - f.y) <= 420); // toliau tiesiai – trasa tikrai per ilga
    for (const x of sorted.filter((v) => v.sc < base + 4500 && v.sc < 1e9 && (!wcs.length || near(v.q)))) {
      if (good && x.pen >= good.c) continue;
      const run = Math.max(0, ...wcs.map((f) => drainRun(C, f.level, x.q, f)));
      if (run <= 380) { const c = x.pen + drainAll(C, x.q, fx); if (!good || c < good.c) good = { q: x.q, c }; }
      const w = x.pen + 6 * Math.max(0, run - 380); if (!best || w < best.w) best = { q: x.q, w }; // per ilga atšaka rodoma patikroje; stovas prieš langą – blogiau
    }
    return good ? good.q : best ? best.q : sorted.length ? sorted[0].q : null;
  }
  /** Nuotekų stovas gyvenamajame ar miegamajame – triukšmas ir apmūrijimas; geriau pagalbinėje patalpoje. */
  const quietPen = (C, span, q) => span.reduce((a, li) => { const R = C.L[li] && C.L[li].rooms.find((x) => G.inPoly(q, x.r.pts)); return a + (R && !R.T.wet && !['kitchen', 'hall', 'corridor', 'wardrobe', 'storage', 'tech', 'laundry', 'garage', 'stairs'].includes(R.type) ? 150 : 0); }, 0);
  function stackSpot(C, from, lvls, near, fx) {
    const cand = [], wall = new Set();
    lvls.forEach((li) => C.L[li].rooms.filter((R) => R.T.wet || R.type === 'kitchen').forEach((R) => { corners(R).forEach((v) => cand.push(v)); alongWalls(R, 12, 10).forEach((v) => { wall.add(v); cand.push(v); });
      R.edges.filter((e) => !e.ext).forEach((e) => { for (let v = 0; v <= e.len; v += 10) { const q = ePt(e, v, -e.t - 12); wall.add(q); cand.push(q); } }); })); // ir kitoje drėgnos patalpos sienos pusėje
    if (!cand.length) return null;
    const inside = (li, q) => insideStrict(C, li, q);
    const span = [];
    const lo = Math.min(from, ...lvls), hi = Math.max(from, ...lvls);
    C.levels.forEach((li) => { if (li >= lo && li <= hi) span.push(li); });
    const all = [];
    cand.forEach((q) => {
      if (!span.every((li) => inside(li, q))) return;
      const fxd = fx.length ? fx.reduce((s, f) => s + G.dist(q, [f.x, f.y]), 0) / fx.length : 0;
      // unitazai toliau kaip 4 m nuo stovo reikalautų antro stovo – baudžiame
      const far = fx.filter((f) => f.ft === 'wc' && Math.abs(q[0] - f.x) + Math.abs(q[1] - f.y) > 400).length;
      const pen = spotPen(C, span, q, 14) + quietPen(C, span, q) + (wall.has(q) ? 150 : 0), sc = G.dist(q, near) + 0.6 * fxd + 1500 * far + pen; // kampas geriau nei sienos vidurys
      all.push({ q, sc, pen: pen + 0.3 * G.dist(q, near) + 1500 * far });
    });
    if (!all.length) return cand[0];
    all.sort((x, y) => x.sc - y.sc);
    const top = all[0], wcs = fx.filter((f) => f.ft === 'wc' && Math.abs(top.q[0] - f.x) + Math.abs(top.q[1] - f.y) <= 400); // tolimesniems bus atskiras stovas
    return pickByRun(C, all, wcs, top.sc, fx.filter((f) => f.ft !== 'tap' && (!wcs.length || wcs.some((w) => Math.abs(w.x - f.x) + Math.abs(w.y - f.y) <= 700))));
  }

  function genPlumb(C, src) {
    const { p, L, U } = C;
    const fx = fixtures(C).map((f) => modApply(C, 'p', f)).filter((f) => !f._rm);
    const items = [], raw = [], notes = [];
    if (!fx.length || !src) return { items, sum: { fixtures: 0 }, notes };
    const add = (o) => { const q = Object.assign({ id: uid('w'), k: 'pt' }, o); items.push(q); return q; };
    fx.forEach((f) => items.push(f));
    // kolektorius ir talpykla: perkelti – vamzdynai eina iki naujos vietos (ištrinti negalima – grįžta)
    const wm = mdel(modApply(C, 'p', { t: 'wman', level: src.li, x: r1(src.man[0]), y: r1(src.man[1]), ang: src.ang, room: src.room, wall: true }));
    const dh = mdel(modApply(C, 'p', { t: 'dhw', level: src.li, x: r1(src.dhw[0]), y: r1(src.dhw[1]), room: src.room }));
    src.man = [wm.x, wm.y]; src.dhw = [dh.x, dh.y];
    add(wm); add(dh);
    // įvadas
    // kolektorius antrame aukšte ar aukščiau: įvadas – pirmame aukšte po grindimis, iki kolektoriaus – vertikalus Ø32
    const inLi = Math.min(src.li, Math.max(Math.min(...C.levels), Math.min(...C.levels.filter((li) => li >= 0))));
    const inl = extFace(C, inLi, src.man);
    if (inl) {
      if (inLi < src.li) for (let li = inLi; li <= src.li; li++) add({ t: 'riser', main: true, level: li, x: r1(src.man[0]), y: r1(src.man[1]), lab: 'St' });
      raw.push({ t: 'cold', d: 32, level: inLi, pts: [[r1(src.man[0]), r1(src.man[1])], [r1(inl.wall[0]), r1(inl.wall[1])], [r1(inl.outside[0]), r1(inl.outside[1])]] });
      add({ t: 'inlet', level: inLi, x: r1(inl.outside[0]), y: r1(inl.outside[1]), ang: (eAng(inl.e) + 180) % 360, lab: U.water === 'well' ? 'Iš gręžinio' : 'Vandentiekio įvadas' });
    }
    // lauko čiaupas
    const garden = C.outdoor.find((z) => ['terrace', 'lawn', 'patio'].includes(z.type));
    if (garden && L[0]) {
      const gc = G.centroid(garden.pts); let f = extFace(C, 0, gc), bt = null;
      // čiaupas – ant sienos, ne prieš duris ar žemą langą (≥ 20 cm nuo angos krašto), arčiausiai kiemo
      L[0].rooms.forEach((R) => R.edges.filter((e) => e.ext).forEach((e) => { for (let v = 40; v <= e.len - 40; v += 5) { if (R.ops.some((x) => x.e === e && Math.abs(v - x.s) < x.o.w / 2 + 20)) continue; const d = G.dist(ePt(e, v, 0), gc) + (R.T.garage || R.type === 'garage' ? 200 : 0); if (!bt || d < bt.d) bt = { R, e, s: v, d, inside: ePt(e, v, 4), outside: ePt(e, v, -e.t - 12) }; } }));
      f = bt || f;
      const tq = f && modApply(C, 'p', { t: 'fix', ft: 'tap', hot: false, dr: 0, level: 0, x: r1(f.outside[0]), y: r1(f.outside[1]), room: f.R.r.id, out: true, wallIn: f.inside });
      if (tq && !tq._rm) { if (tq.x !== r1(f.outside[0]) || tq.y !== r1(f.outside[1])) tq.wallIn = null; fx.push(add(tq)); }
    }
    const upL = [...new Set(fx.filter((f) => f.level > src.li).map((f) => f.level))];
    const dnL = [...new Set(fx.filter((f) => f.level < src.li).map((f) => f.level))];
    const up = upL.length ? stackSpot(C, src.li, upL, src.man, fx.filter((f) => f.level > src.li)) : null;
    const dn = dnL.length ? stackSpot(C, src.li, dnL, src.man, fx.filter((f) => f.level < src.li)) : null;
    const g0 = C.g0;
    // vandens stovas – greta nuotekų stovo (15 cm), ne tame pačiame taške
    const beside = (q, lv) => { if (!q) return q; const span = C.levels.filter((li) => li >= Math.min(src.li, ...lv) && li <= Math.max(src.li, ...lv)); return [[15, 0], [-15, 0], [0, 15], [0, -15]].map((v) => add2(q, v)).map((v) => ({ v, d: spotPen(C, span, v, 8) + G.dist(v, src.man) / 1000 })).sort((a, b) => a.d - b.d).filter((x) => x.d < Infinity).map((x) => x.v)[0] || q; };
    const upW = beside(up, upL), dnW = beside(dn && src.li > g0 ? src.man : dn, dnL); // kolektorius antrame aukšte – vanduo žemyn leidžiasi šalia jo, kur kyla ir įvadas
    const groundFx = fx.filter((f) => f.level === g0 && f.ft !== 'tap');
    const wcG = groundFx.find((f) => f.ft === 'wc');
    // pagrindinis nuotekų stovas
    const nearWallPt = (li, q) => { const R = C.L[li] && C.L[li].rooms.find((x) => G.inPoly(q, x.r.pts)); if (!R) return q; const w = onWall(R, q); if (!w) return q; const q0 = ePt(w.e, w.s, 14); if (!spotPen(C, [li], q0, 12)) return q0;
      return alongWalls(R, 14, 10).concat([q0]).map((v) => ({ v, d: G.dist(v, q0) + spotPen(C, [li], v, 12) })).sort((a, b) => a.d - b.d)[0].v; }; // stovas kyla per visą aukštį – ne prieš langą
    let main = up && src.li <= g0 ? up : wcG ? nearWallPt(g0, [wcG.x, wcG.y]) : groundFx.length ? nearWallPt(g0, [groundFx[0].x, groundFx[0].y]) : up;
    const topLv = Math.max(...C.levels);
    const fxCount = (lvls) => fx.filter((f) => lvls.includes(f.level)).reduce((s, f) => s + (f.n || 1), 0);
    // papildomi stovai: viršutinio aukšto unitazas toliau kaip ~4 m nuo pagrindinio stovo (Ø110 su nuolydžiu per toli – per žemos lubos)
    const extra = [];
    const mainUp = up || main;
    if (mainUp) fx.filter((f) => f.ft === 'wc' && f.level > g0).forEach((f) => {
      const roots = [mainUp].concat(extra.filter((x) => x.top >= f.level).map((x) => x.q));
      if (roots.some((q) => Math.abs(q[0] - f.x) + Math.abs(q[1] - f.y) <= 400 && drainRun(C, f.level, q, f) <= 400)) return; // trasa palei sienas, ne tiesus atstumas
      // žemesnio aukšto papildomas stovas tinka, jei jį galima pratęsti iki šio aukšto – ne antras stovas toje pačioje vietoje
      const ex = extra.find((x) => { const sp = C.levels.filter((li) => li >= g0 && li <= f.level); return x.top < f.level && G.dist(x.q, [f.x, f.y]) <= 400 && spotPen(C, sp, x.q, 14) < 3000 && drainRun(C, f.level, x.q, f) <= 400; });
      if (ex) { ex.top = f.level; return; }
      const R = L[f.level].rooms.find((x) => G.inPoly([f.x, f.y], x.r.pts));
      if (!R) return;
      const span = C.levels.filter((li) => li >= g0 && li <= f.level);
      const wl = new Set(), sc = (q) => G.dist(q, [f.x, f.y]) + spotPen(C, span, q, 14) + (wl.has(q) ? 80 : 0);
      const cand = corners(R).concat(alongWalls(R, 12).map((q) => { wl.add(q); return q; })).filter((q) => span.every((li) => insideStrict(C, li, q))).map((q) => ({ q, sc: sc(q), pen: spotPen(C, span, q, 14) + quietPen(C, span, q) + (wl.has(q) ? 150 : 0) })).sort((a, b) => a.sc - b.sc);
      if (!cand.length) { notes.push(`${R.r.name || R.T.name}: unitazas toli nuo stovo, o antram stovui po juo nėra vietos – reikia sprendimo (perkelti unitazą ar stovą).`); return; }
      extra.push({ q: pickByRun(C, cand, [f], cand[0].sc, fx.filter((x) => x.ft !== 'tap' && x.level <= f.level && x.level >= g0 && roots.every((q) => G.dist(q, [x.x, x.y]) > G.dist([f.x, f.y], [x.x, x.y])))), top: f.level, lab: 'S' + (extra.length + 2), room: R.r.name || R.T.name });
    });
    const rootsAt = (li) => [{ q: li === g0 ? main : mainUp, lab: null }].concat(li >= g0 ? extra.filter((x) => x.top >= li) : []); // papildomas stovas turi savo išvadą, todėl jam tinka ir pirmo aukšto prietaisai

    C.levels.forEach((li) => {
      const here = fx.filter((f) => f.level === li);
      const isSrc = li === src.li;
      const tg = here.map((f) => ({ key: f.id, pt: f.wallIn || [f.x, f.y], f, n: f.n || 1, hot: f.hot, wc: f.ft === 'wc' }));
      if (isSrc && up) tg.push({ key: 'up', pt: upW, n: fxCount(upL), hot: fx.some((f) => f.level > li && f.hot) });
      if (isSrc && dn) tg.push({ key: 'dn', pt: dnW, n: fxCount(dnL), hot: fx.some((f) => f.level < li && f.hot) });
      if (!tg.length) return;
      let srcPt = null;
      if (isSrc) srcPt = src.man;
      else if (li > src.li && up) srcPt = upW;
      else if (li < src.li && dn) srcPt = dnW;
      if (!srcPt) return;
      const gr = buildGraph(L[li].g, [{ key: 'src', pt: srcPt }, ...tg]);
      const T0 = routeTree(gr, 'src', tg);
      T0.edges.forEach((E) => {
        const n = E.tg.reduce((s, x) => s + x.n, 0);
        raw.push({ t: 'cold', d: n > 1 ? 20 : 16, level: li, pts: lane(C, li, E, 3, 1) });
        if (E.tg.some((x) => x.hot)) {
          const nh = E.tg.filter((x) => x.hot).reduce((s, x) => s + x.n, 0);
          raw.push({ t: 'hot', d: nh > 1 ? 20 : 16, level: li, pts: lane(C, li, E, 9, 1) });
        }
      });
      tg.forEach((x) => {
        const a = gr.at[x.key];
        if (!a) return;
        const end = x.f ? [x.f.x, x.f.y] : x.pt;
        if (x.direct) {
          const from = T0.src.q, path = [from, [end[0], from[1]], end];
          raw.push({ t: 'cold', d: x.n > 1 ? 20 : 16, level: li, pts: path });
          if (x.hot) raw.push({ t: 'hot', d: 16, level: li, pts: path.map((q) => add2(q, [6, 6])) });
          return;
        }
        raw.push({ t: 'cold', d: x.n > 1 ? 20 : 16, level: li, pts: stub(C, a, end, 3, x.hot ? -4 : 0) });
        if (x.hot) raw.push({ t: 'hot', d: 16, level: li, pts: stub(C, a, end, 9, 4) });
      });
      if (!isSrc && (li > src.li ? up : dn)) add({ t: 'riser', level: li, x: r1(srcPt[0]), y: r1(srcPt[1]), lab: 'St' });
      if (isSrc && up) add({ t: 'riser', level: li, x: r1(upW[0]), y: r1(upW[1]), lab: 'St' });
      if (isSrc && dn) add({ t: 'riser', level: li, x: r1(dnW[0]), y: r1(dnW[1]), lab: 'St' });

      // nuotekos
      const dtg = here.filter((f) => f.ft !== 'tap').map((f) => ({ key: 'd' + f.id, pt: [f.x, f.y], f, wc: f.ft === 'wc' }));
      if (!dtg.length) return;
      let RT0 = [];
      if (li >= g0) RT0 = rootsAt(li).filter((x) => x.q);
      else { const b = (dtg.find((x) => x.wc) || dtg[0]).f; RT0 = [{ q: dn || nearWallPt(li, [b.x, b.y]), lab: null }]; } // rūsyje – prie sienos už unitazo, ne praustuvo vietoje
      if (!RT0.length) return;
      const root = RT0[0].q;
      // prietaisai jungiami prie artimiausio stovo
      const grpD = RT0.map(() => []);
      dtg.forEach((x) => { let bi = 0; RT0.forEach((r, i) => { if (G.dist(r.q, x.pt) < G.dist(RT0[bi].q, x.pt)) bi = i; }); grpD[bi].push(x); });
      RT0.forEach((rt, ri) => {
        const dt = grpD[ri]; dt.forEach((x) => { x.f.st = [r1(rt.q[0]), r1(rt.q[1])]; }); // prie kurio stovo prijungtas – schemai
        if (dt.length) {
          const fo = li === g0 ? extFace(C, li, rt.q) : null;
          const gd = buildGraph(L[li].g, [{ key: 'root', pt: rt.q }, ...(fo ? [{ key: 'out', pt: fo.wall }] : []), ...dt], 1.2, crossRooms(C, li));
          const TD = drainTree(gd, 'root', dt, 'out');
          TD.edges.forEach((E) => raw.push({ t: 'sewer', d: E.tg.some((x) => x.wc) ? 110 : 50, level: li, pts: lane(C, li, E, E.ext ? 15 : 5, -1) }));
          // jungtis nuo sienos iki paties stovo – kiekvienam stovui sava (kaimyninio stovo tinklas jos neatstoja)
          const own = (q) => TD.src && G.dist(q, TD.src.q) < 1;
          if (TD.src && G.dist(TD.src.q, rt.q) > 1 && (TD.edges.some((E) => own(E.a) || own(E.b)) || dt.some((x) => gd.at[x.key] && own(gd.at[x.key].q)))) raw.push({ t: 'sewer', d: dt.some((x) => x.wc) ? 110 : 50, level: li, pts: stub(C, TD.src, rt.q, 5) });
          dt.forEach((x) => {
            const a = gd.at[x.key];
            if (!a) return;
            const path = x.direct ? [TD.src.q, [x.pt[0], TD.src.q[1]], x.pt] : stub(C, a, x.pt, 5);
            raw.push({ t: 'sewer', d: x.wc ? 110 : 50, level: li, pts: path });
          });
        }
        if (ri) add({ t: 'stack', level: li, x: r1(rt.q[0]), y: r1(rt.q[1]), lab: rt.lab });
      });
      if (li < g0) { // siurblinė – toje pačioje patalpoje prie sienos, šalia stovo
        const R = L[li].rooms.find((x) => G.inPoly(root, x.r.pts)), w = R && onWall(R, root), q = w ? [45, -45, 60, -60].map((v) => ePt(w.e, w.s + v, 28)).find((v) => G.inPoly(v, R.r.pts) && R.edges.every((e) => G.proj(e.a, e.b, v).d > e.t / 2 + 24)) : null;
        add({ t: 'pump', level: li, x: r1(q ? q[0] : root[0] - 22), y: r1(q ? q[1] : root[1] - 22) });
      }
      add({ t: 'stack', level: li, x: r1(root[0]), y: r1(root[1]) });
      if (li === g0) {
        const f = extFace(C, li, root);
        if (f) {
          raw.push({ t: 'sewer', d: 110, level: li, pts: [[r1(root[0]), r1(root[1])], [r1(f.wall[0]), r1(f.wall[1])], [r1(f.outside[0]), r1(f.outside[1])]] });
          add({ t: 'sewer-out', level: li, x: r1(f.outside[0]), y: r1(f.outside[1]), ang: (eAng(f.e) + 180) % 360, lab: U.sewer === 'local' ? 'Į valymo įrenginius' : 'Į miesto tinklus' });
        }
      }
    });
    // stovas eina per aukštus be prietaisų – pažymime
    if (up) C.levels.filter((li) => li > src.li && li <= Math.max(...upL) && !items.some((q) => q.t === 'stack' && !q.lab && q.level === li)).forEach((li) => add({ t: 'stack', level: li, x: r1(up[0]), y: r1(up[1]) }));
    extra.forEach((x) => {
      C.levels.filter((li) => li >= g0 && li <= x.top && !items.some((q) => q.t === 'stack' && q.lab === x.lab && q.level === li)).forEach((li) => add({ t: 'stack', level: li, x: r1(x.q[0]), y: r1(x.q[1]), lab: x.lab }));
      const f = extFace(C, g0, x.q);
      if (f) {
        raw.push({ t: 'sewer', d: 110, level: g0, pts: [[r1(x.q[0]), r1(x.q[1])], [r1(f.wall[0]), r1(f.wall[1])], [r1(f.outside[0]), r1(f.outside[1])]] });
        add({ t: 'sewer-out', level: g0, x: r1(f.outside[0]), y: r1(f.outside[1]), ang: (eAng(f.e) + 180) % 360, lab: 'Išvadas ' + x.lab });
      }
      notes.push(`Papildomas nuotekų stovas ${x.lab} (${x.room}) – unitazas toliau kaip 4 m nuo pagrindinio stovo.`);
    });
    // vandens įvadas – ne toje pačioje vietoje kaip nuotekų išvadas (≥ 1 m greta palei sieną)
    const inQ = inl && items.find((q) => q.t === 'inlet'), outQ = items.filter((q) => q.t === 'sewer-out');
    const inGap = (q) => Math.min(1e9, ...outQ.map((o) => G.dist([o.x, o.y], q)));
    if (inQ && inGap([inQ.x, inQ.y]) < 100) {
      const c = [];
      for (let v = 40; v <= inl.e.len - 40; v += 10) { const q = ePt(inl.e, v, -inl.e.t - 12); if (inGap(q) >= 100) c.push([Math.abs(v - inl.s), v, q, inl.e]); }
      // siena per trumpa 1 m tarpui – artimiausia kita lauko siena (vamzdis Ø32 eina gruntu po grindimis)
      if (!c.length) L[inQ.level].rooms.forEach((R) => R.edges.filter((e) => e.ext && e !== inl.e).forEach((e) => { for (let v = 40; v <= e.len - 40; v += 10) { const q = ePt(e, v, -e.t - 12); if (inGap(q) >= 100) c.push([G.dist(ePt(e, v, 0), src.man), v, q, e]); } }));
      c.sort((a, b) => a[0] - b[0]);
      const w = c[0], l = w && raw.find((x) => x.t === 'cold' && x.d === 32 && x.level === inQ.level && x.pts.length === 3 && G.dist(x.pts[2], [inQ.x, inQ.y]) < 1);
      if (l) { const e = w[3]; inQ.ang = (eAng(e) + 180) % 360; l.pts[1] = [r1(e.a[0] + e.u[0] * w[1]), r1(e.a[1] + e.u[1] * w[1])]; l.pts[2] = [r1(w[2][0]), r1(w[2][1])]; inQ.x = l.pts[2][0]; inQ.y = l.pts[2][1]; }
    }
    // šaltinis kolektoriaus aukšte – pats kolektorius, o stovai čia – vartotojai (nuo jų maitinami kiti aukštai); kitur šaltinis – stovas
    const wmL = src.li, upHot = fx.some((f) => f.level > wmL && f.hot), dnHot = fx.some((f) => f.level < wmL && f.hot);
    const isSrc = (t) => items.filter((q) => (t === 'sewer' ? q.t === 'stack' : q.t === 'wman' || (q.t === 'riser' && q.level !== wmL) || (t === 'hot' && q.t === 'dhw')));
    const isFx = (t) => fx.filter((q) => (t === 'cold' || q.ft !== 'tap') && (t !== 'hot' || q.hot)).concat(t === 'sewer' ? [] : items.filter((q) => q.t === 'riser' && !q.main && q.level === wmL && (t === 'cold' || (up && q.x === r1(upW[0]) && q.y === r1(upW[1]) ? upHot : dnHot))));
    // jungtys, tada nukerpami akli galai (už kampo prasikišęs vamzdis) ir dar kartą patikrinama, ar niekas neatsiskyrė
    const link = (ls) => { const go = (x) => linkNets(C, x, ['cold', 'hot', 'sewer'], isSrc, isFx); return go(trimEnds(go(ls), ['cold', 'hot', 'sewer'], items.filter((q) => q.k !== 'ln'))); };
    let lines = link(mergeLines(raw));
    // ilgos Ø50 atšakos: po SEW50_MAX vamzdis tęsiamas Ø110 (nevėdinamos atšakos riba)
    let resized = 0;
    [...new Set(lines.filter((l) => l.t === 'sewer').map((l) => l.level))].forEach((li) => {
      const mine = lines.filter((l) => l.t === 'sewer' && l.level === li);
      const outs = items.filter((q) => q.level === li && q.t === 'sewer-out'), sts = items.filter((q) => q.level === li && q.t === 'stack');
      const roots = (outs.length ? outs : sts).map((q) => [q.x, q.y]);
      const nl = sizeSewers(mine, fx.filter((f) => f.level === li && f.ft !== 'tap'), roots);
      resized += nl.changed;
      if (!nl.changed) return;
      lines = lines.filter((l) => !(l.t === 'sewer' && l.level === li)).concat(mergeLines(nl));
    });
    if (resized) lines = link(lines);
    if (resized) notes.push(`Nevėdinamos Ø50 atšakos ne ilgesnės kaip ${N.fmtN(SEW50_MAX / 100, 1)} m (LST EN 12056-2), toliau – Ø110.`);
    // vertikalūs ilgiai
    const zTop = (L[topLv] ? L[topLv].z + L[topLv].H : 280) + 100;
    const zBot = Math.min(...fx.map((f) => (L[f.level] ? L[f.level].z : 0)));
    const stackV = Math.max(0, zTop - zBot) + extra.reduce((s2, x) => s2 + Math.max(0, zTop - (L[g0] ? L[g0].z : 0)) + 300, 0);
    let riserV = inl && inLi < src.li ? L[src.li].z - L[inLi].z : 0;
    if (up) riserV += (L[Math.max(...upL)].z - L[src.li].z + 60) * (fx.some((f) => f.level > src.li && f.hot) ? 2 : 1);
    if (dn) riserV += (L[src.li].z - L[Math.min(...dnL)].z + 60) * (fx.some((f) => f.level < src.li && f.hot) ? 2 : 1);
    notes.push('Nuotekų vamzdžių nuolydis: Ø50 – ne mažiau 2 %, Ø110 – perdangoje 1 %, grunte (po grindimis) 2 % (STR 2.07.01:2003 281 p.). Stovas Ø110 vėdinamas per stogą.');
    if (dnL.length) notes.push('Rūsio nuotekoms numatyta perpumpavimo stotelė (NS), nes jos yra žemiau lauko tinklų.');
    if (fx.some((f) => f.ft === 'wc' && f.level > g0) && !up) notes.push('Viršutinio aukšto unitazui reikalingas atskiras stovas.');
    const sum = {
      fixtures: fx.filter((f) => f.ft !== 'tap').reduce((s, f) => s + (f.n || 1), 0), tap: fx.some((f) => f.ft === 'tap'),
      stackV: Math.round(stackV), riserV: Math.round(riserV), pump: dnL.length > 0, stacks: 1 + extra.length, srcRoom: src.R.r.name || src.R.T.name,
    };
    return { items: items.concat(lines), sum, notes };
  }

  /* ================= VĖDINIMAS ================= */
  const SUP = { living: 'living', bedroom: 'bed', kids: 'bed', office: 30, dining: 30, gym: 50, cinema: 50, room: 30 };
  const EXT = { kitchen: 60, bath: 50, wc: 25, laundry: 30, wardrobe: 15, storage: 10, tech: 15, sauna: 30 };
  function ventUnit(C) {
    const it = C.p.items.find((i) => i.cat === 'recup' && C.L[i.level]);
    if (it) {
      const R = C.L[it.level].rooms.find((q) => G.inPoly([it.x, it.y], q.r.pts));
      if (R) { const w = onWall(R, [it.x, it.y]); return { li: it.level, R, room: R.r.id, pt: [it.x, it.y], ang: eAng(w.e), e: w.e, s: w.s }; }
    }
    const R = pickRoom(C, ['tech', 'laundry', 'storage', 'wardrobe', 'garage', 'hall', 'corridor']) || (C.L[C.g0] && C.L[C.g0].rooms[0]);
    if (!R) return null;
    const sp = interiorSpot(R);
    let s2 = N.clamp(sp.s + 160, 40, sp.e.len - 40);
    // įrenginys (60 cm pločio) – ne prieš duris ar langą: artimiausia laisva sienos vieta
    const hits = (v) => R.ops.some((x) => { const q = ePt(sp.e, v, 35), pr = G.proj(x.e.a, x.e.b, q); return pr.d < x.e.t / 2 + 45 && Math.abs(pr.t * x.e.len - x.s) < x.o.w / 2 + (x.e === sp.e ? 32 : 20); });
    if (hits(s2)) { let b = null; for (let v = 40; v <= sp.e.len - 40; v += 5) if (!hits(v) && (b == null || Math.abs(v - s2) < Math.abs(b - s2))) b = v; if (b != null) s2 = b; }
    return { li: R.li, R, room: R.r.id, pt: ePt(sp.e, s2, 35), ang: eAng(sp.e), e: sp.e, s: s2 };
  }
  /** Vėdinimo normos (gyvenamieji pastatai). m³/h; 1 l/s = 3,6 m³/h. */
  Eng.VENT_NORM = {
    src: 'STR 2.09.02:2005 „Šildymas, vėdinimas ir oro kondicionavimas“ 11 priedas, B kategorija; 36.3.2 p. – lauko oro paėmimas ir išmetimas ne arčiau kaip 1,5 m',
    supM2: 0.28 * 3.6, // ≥ 0,28 l/s vienam m² patalpos ploto (11 priedas, B kategorija)
    person: 7 * 3.6, // 7 l/s žmogui – EN 16798-1 II kategorija (TODO-patikrinti)
    // 11 priedas, B kategorija: virtuvė 10 l/s, vonia ir tualetas 8 l/s; skalbykla – kaip vonia (TODO-patikrinti), virtuvės niša – kaip virtuvė
    ext: { kitchen: 10 * 3.6, niche: 10 * 3.6, bathWin: 8 * 3.6, bath: 8 * 3.6, wc: 8 * 3.6, laundry: 8 * 3.6 },
    airGap: 150, // 36.3.2 p.: tarp lauko oro paėmimo ir oro išmetimo angų ≥ 1,5 m
  };
  /** Ortakių skaičiavimo prielaidos (supaprastintai; tikslinti pagal gamintojo duomenis). */
  Eng.VENT_DUCT = {
    sizes: [100, 125, 160, 200, 250], vBranch: 3, vMain: 5, rho: 1.2, nu: 1.5e-5, eps: 0.00015,
    zBend: 0.4, zTee: 1.0, term: { sup: 30, ext: 25 }, grille: 20, silencer: 10,
    units: [150, 200, 250, 300, 350, 400, 500, 600, 800], reserve: 1.25,
  };
  const persons = (R) => (R.type === 'bedroom' ? (R.area >= 11 ? 2 : 1) : R.type === 'kids' || R.type === 'office' ? 1 : 0);
  const r5 = (v) => Math.ceil(v / 5 - 1e-9) * 5;
  /** Kiekvienos patalpos reikalavimas pagal normą ir projektinis kiekis (≥ normos, ≥ komforto taisyklės). */
  function ventReq(C) {
    const { L } = C;
    const VN = Eng.VENT_NORM;
    const rows = [];
    let vol = 0;
    C.levels.forEach((li) => L[li].rooms.forEach((R) => {
      const H = L[li].H / 100;
      if (!R.T.garage) vol += R.area * H;
      const v05 = Math.round(0.5 * R.area * H);
      const row = { R, li, id: R.r.id, name: R.r.name || R.T.name, type: R.type, A: R.area, pers: 0, t: null, reqS: 0, reqE: 0, desS: 0, desE: 0, rule: '' };
      if (SUP[R.type] != null) {
        row.t = 'sup';
        row.pers = persons(R);
        const byA = VN.supM2 * R.area, byP = row.pers * VN.person;
        row.reqS = Math.max(byA, byP);
        row.rule = byP > byA ? `${row.pers} ${pl(row.pers, 'žmogus', 'žmonės', 'žmonių')} × 7 l/s` : '0,28 l/(s·m²)';
        const rule = SUP[R.type];
        const comfort = rule === 'living' ? Math.max(40, v05) : rule === 'bed' ? Math.max(R.area >= 11 ? 50 : 25, v05) : Math.max(rule, v05);
        row.desS = r5(Math.max(row.reqS, comfort));
      } else if (EXT[R.type] != null) {
        row.t = 'ext';
        const win = R.ops.some((x) => x.o.kind === 'window' && ((N.WIN_STYLES || {})[x.o.style] || {}).opens !== 0);
        const k = R.type === 'kitchen' ? 'kitchen' : R.type === 'bath' ? (win ? 'bathWin' : 'bath') : R.type === 'wc' ? 'wc' : R.type === 'laundry' ? 'laundry' : null;
        row.reqE = k ? VN.ext[k] : 0;
        row.rule = k ? { kitchen: 'virtuvė 10 l/s', bathWin: 'vonia 8 l/s', bath: 'vonia 8 l/s', wc: 'tualetas 8 l/s', laundry: 'skalbykla 8 l/s' }[k] : 'norma nenustato';
        row.desE = r5(Math.max(row.reqE, EXT[R.type]));
      }
      // virtuvė svetainėje (virtuvės niša): papildomas šalinimas virtuvės zonoje
      if (row.t === 'sup' && R.type !== 'kitchen' && R.its.some((i) => /^(kit|km)-/.test(i.cat))) {
        const kit = R.its.filter((i) => /^(kit|km)-/.test(i.cat)).sort((a, b) => N.itemDims(b).w - N.itemDims(a).w)[0];
        let kp = lerp(R.lp, [kit.x, kit.y], 0.7);
        if (!G.inPoly(kp, R.r.pts)) kp = R.lp;
        row.reqE = VN.ext.niche;
        row.kit = { q: r5(Math.max(VN.ext.niche, EXT.kitchen)), pt: kp };
        row.desE = row.kit.q;
        row.rule += '; virtuvės niša 10 l/s';
      }
      if (row.t) rows.push(row);
    }));
    const S = rows.reduce((s, r) => s + r.desS, 0), E = rows.reduce((s, r) => s + r.desE, 0);
    return { rows, vol, S0: S, E0: E, S, E, k: 1, side: null };
  }
  /** Balansas: mažesnės pusės kiekius proporcingai didiname iki didesnės sumos; apvaliname po 5 m³/h didžiausių liekanų metodu, kad sumos sutaptų tiksliai. */
  function ventBalance(B) {
    const { rows } = B;
    if (!B.S0 || !B.E0 || Math.abs(B.S0 - B.E0) < 1) return B;
    const side = B.S0 < B.E0 ? 'sup' : 'ext';
    const T = Math.max(B.S0, B.E0), k = side === 'sup' ? B.E0 / B.S0 : B.S0 / B.E0;
    // dalys: tiekimas – patalpos; šalinimas – patalpos ir virtuvės nišos (atskiras difuzorius)
    const parts = [];
    rows.forEach((r) => {
      if (side === 'sup' && r.desS) parts.push({ get: () => r.desS, set: (v) => (r.desS = v) });
      if (side === 'ext' && r.desE) {
        if (r.kit) {
          const own = r.desE - r.kit.q;
          parts.push({ get: () => r.kit.q, set: (v) => { r.desE += v - r.kit.q; r.kit.q = v; } });
          if (own > 0) parts.push({ get: () => r.desE - r.kit.q, set: (v) => (r.desE = r.kit.q + v) });
        } else parts.push({ get: () => r.desE, set: (v) => (r.desE = v) });
      }
    });
    const tgt = parts.map((x) => { const v = (x.get() * k) / 5; return { x, f: Math.floor(v + 1e-9), rem: v - Math.floor(v + 1e-9) }; });
    let left = Math.round(T / 5) - tgt.reduce((s, t) => s + t.f, 0);
    tgt.slice().sort((a, b) => b.rem - a.rem).forEach((t) => { if (left > 0) { t.f++; left--; } });
    tgt.forEach((t) => t.x.set(t.f * 5));
    B.side = side; B.k = k;
    B.S = rows.reduce((s, r) => s + r.desS, 0); B.E = rows.reduce((s, r) => s + r.desE, 0);
    return B;
  }
  /** Rekuperatoriaus dydis: projektinis kiekis su 25 % atsarga, artimiausias standartinis. */
  function unitOf(q) {
    const D = Eng.VENT_DUCT, need = q * D.reserve;
    return D.units.find((u) => u >= need) || Math.ceil(need / 100) * 100;
  }
  /** Ortakio skersmuo pagal greitį (atšakos ≤ 3 m/s, magistralės ≤ 5 m/s). */
  function ductD(q, main) {
    const D = Eng.VENT_DUCT, vmax = main ? D.vMain : D.vBranch;
    return D.sizes.find((d) => q / 3600 / ((Math.PI * (d / 1000) ** 2) / 4) <= vmax + 1e-9) || D.sizes[D.sizes.length - 1];
  }
  Eng.ductD = ductD;
  /** Slėgio nuostoliai ortakyje: trintis (Altšulio λ) ir vietiniai (ζ), Pa. */
  function ductDP(q, d, len, zeta) {
    const D = Eng.VENT_DUCT, dm = d / 1000;
    const v = q / 3600 / ((Math.PI * dm * dm) / 4);
    const pd = (D.rho * v * v) / 2;
    const Re = (v * dm) / D.nu;
    const lam = Re > 0 ? 0.11 * Math.pow(D.eps / dm + 68 / Re, 0.25) : 0;
    const R = (lam / dm) * pd;
    return { v, pd, R, fr: R * len, loc: zeta * pd };
  }
  Eng.ductDP = ductDP;
  /** Slėgio nuostoliai iki kiekvieno difuzoriaus; grąžina toliausius (didžiausio nuostolio) abiem kryptimis ir išorinį slėgį. */
  function ventPressure(items, segs, unit) {
    const DU = Eng.VENT_DUCT;
    // kiekviena atkarpa baigiasi jungtimi (posūkiu ar trišakiu) – ζ = 0,4, plius vidiniai posūkiai
    const one = (s) => ductDP(s.q, s.d, s.len, (s.bends + 1) * DU.zBend);
    const paths = items.filter((q) => q.t === 'sup' || q.t === 'ext').map((dq) => {
      const t = dq.t, li = dq.level;
      let list = segs.filter((s) => s.t === t && s.li === li && s.shaft == null && s.keys.includes(dq.id));
      if (li !== unit.li) {
        const k = li > unit.li ? 'up' : 'dn';
        list = list.concat(segs.filter((s) => s.t === t && s.shaft === li), segs.filter((s) => s.t === t && s.li === unit.li && s.shaft == null && s.keys.includes(k)));
      }
      let fr = 0, loc = 0, Lp = 0;
      list.forEach((s) => { const r = one(s); fr += r.fr; loc += r.loc; Lp += s.len; });
      const br = list.find((s) => s.keys.length === 1 && s.keys[0] === dq.id);
      if (br) loc += DU.zTee * ductDP(br.q, br.d, 0, 0).pd;
      const vmax = Math.max(0, ...list.map((s) => one(s).v));
      return { id: dq.id, t, room: dq.room, level: li, q: dq.q, L: Lp, fr, loc, term: DU.term[t], dp: fr + loc + DU.term[t], vmax, n: list.length };
    });
    const far = (t) => paths.filter((x) => x.t === t).sort((a, b) => b.dp - a.dp)[0] || null;
    const outside = (t) => { const s = segs.find((x) => x.t === t); if (!s) return null; const r = one(s); return { L: s.len, d: s.d, q: s.q, fr: r.fr, loc: r.loc, grille: DU.grille, dp: r.fr + r.loc + DU.grille }; };
    const fs = far('sup'), fe = far('ext'), fi = outside('fresh'), fo = outside('exh');
    const ps = (fs ? fs.dp : 0) + (fi ? fi.dp : 0) + DU.silencer, pe = (fe ? fe.dp : 0) + (fo ? fo.dp : 0) + DU.silencer;
    return { paths, far: { sup: fs, ext: fe }, fresh: fi, exh: fo, pSup: ps, pExt: pe, pUnit: Math.max(ps, pe) };
  }
  /** Saugoma santrauka (be geometrijos nuorodų – p.eng išsaugomas projekte). */
  function balSum(B, o) {
    const rn = (x) => Math.round(x * 10) / 10;
    const rows = B.rows.map((r) => ({ id: r.id, li: r.li, name: r.name, type: r.type, A: rn(r.A), pers: r.pers, t: r.t, rule: r.rule, reqS: Math.round(r.reqS), reqE: Math.round(r.reqE), desS: r.desS, desE: r.desE }));
    const out = { rows, S0: B.S0, E0: B.E0, S: B.S, E: B.E, k: Math.round(B.k * 1000) / 1000, side: B.side, reqS: rows.reduce((s, r) => s + r.reqS, 0), reqE: rows.reduce((s, r) => s + r.reqE, 0), recup: o.recup, unit: o.unitSize || 0, ach: o.ach, src: Eng.VENT_NORM.src };
    if (o.press) {
      const P = o.press, rp = (x) => (x ? { room: x.room, level: x.level, q: x.q, L: rn(x.L), fr: rn(x.fr), loc: rn(x.loc), term: x.term, dp: Math.round(x.dp), vmax: rn(x.vmax) } : null);
      const ro = (x) => (x ? { L: rn(x.L), d: x.d, q: x.q, fr: rn(x.fr), loc: rn(x.loc), grille: x.grille, dp: Math.round(x.dp) } : null);
      out.press = { sup: rp(P.far.sup), ext: rp(P.far.ext), fresh: ro(P.fresh), exh: ro(P.exh), pSup: Math.round(P.pSup), pExt: Math.round(P.pExt), pUnit: Math.round(P.pUnit) };
      const dl = {};
      o.segs.filter((s) => s.shaft == null).forEach((s) => { dl[s.d] = (dl[s.d] || 0) + s.len; });
      out.ducts = Object.keys(dl).map((d) => ({ d: +d, L: rn(dl[d]) })).sort((a, b) => a.d - b.d);
      const vm = Math.max(0, ...o.segs.map((s) => ductDP(s.q, s.d, 0, 0).v));
      out.vmax = rn(vm);
    }
    return out;
  }
  /** Pastogėje – laisvas tarpas virš horizontalių (sąvarų) lubų iki šlaito apdailos, cm (≤ 0 – tarpo nėra). */
  const atticVoid = (p, AI, q) => { const u = N.Attic.under(p, q[0], q[1]); return isFinite(u) ? u - AI.g - AI.H - 3 : -1; };
  /** Pastogės ortakiai virš sąvarų lubų: maršrutas 10 cm tinkleliu ten, kur tarpas iki šlaito ≥ need (pertvaros ten nekliudo);
   *  žemiau – tik jei kitaip neįmanoma (12× brangiau). Posūkis – 4 langeliai. Medis auginamas nuo šaltinio; grąžina atkarpas
   *  [{ pts, keys, q, main }] nuo šaltinio tolyn, kur srautas pastovus. */
  function atticTree(C, li, src, tgs, need, used, avoid) {
    const p = C.p, AI = N.Attic.info(p), ST = 10;
    const rooms = indoor(p, li);
    const iw = ((N.levelGeom(p, li) || {}).walls || []).filter((w) => !w.ext);
    const all = []; rooms.forEach((r) => r.pts.forEach((v) => all.push(v)));
    const bb = G.bbox(all);
    const nx = Math.ceil(bb.w / ST) + 1, ny = Math.ceil(bb.h / ST) + 1, N4 = nx * ny;
    const X = (c) => bb.x0 + (c % nx) * ST, Y = (c) => bb.y0 + Math.floor(c / nx) * ST;
    // E4 (S3): bazinis kainų tinklelis (patalpos, pertvaros, tarpas iki šlaito) priklauso tik nuo aukšto ir need – vieną kartą
    // vienam generavimui (tiekiamo ir šalinamo oro medžiams tas pats); kitų trasų („used“) priedai – kopijai
    const gk = li + '|' + need, GC = (C._attGrid = C._attGrid || {});
    if (!GC[gk]) {
      const base = new Float32Array(N4);
      for (let c = 0; c < N4; c++) {
        const q = [X(c), Y(c)];
        const inside = rooms.some((r) => G.inPoly(q, r.pts)) || iw.some((w) => G.proj(w.a, w.b, q).d <= w.t / 2 + 1);
        base[c] = !inside ? Infinity : atticVoid(p, AI, q) >= need ? 1 : 12;
      }
      GC[gk] = base;
    }
    const cost = GC[gk].slice();
    // e1228: per kitos sistemos difuzorių trasa neina (≥ 25 cm nuo jo) – kitaip ortakis jį apeitų iš apačios, žemiau lubų (pusantro-160)
    (avoid || []).forEach((q) => { const i0 = Math.round((q[0] - bb.x0) / ST), j0 = Math.round((q[1] - bb.y0) / ST); for (let j = j0 - 3; j <= j0 + 3; j++) for (let i = i0 - 3; i <= i0 + 3; i++) { if (i < 0 || j < 0 || i >= nx || j >= ny) continue; const c = j * nx + i; if (Math.hypot(X(c) - q[0], Y(c) - q[1]) < 25) cost[c] += 40; } });
    // kitos sistemos (tiekiamo / šalinamo oro) ortakiai – šalia jų brangiau, kad trasos eitų lygiagrečiai ≥ 20 cm, o ne viena virš kitos
    // kirsti kitą trasą galima tik ten, kur virš lubų telpa abu ortakiai vienas virš kito (tarpas ≥ 2·need), išskyrus prie šaltinio
    if (used && used.size) used.forEach((q) => { const i0 = Math.round((q[0] - bb.x0) / ST), j0 = Math.round((q[1] - bb.y0) / ST); for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) { if (i < 0 || j < 0 || i >= nx || j >= ny) continue; const c = j * nx + i; if (!isFinite(cost[c])) continue; const dd = Math.abs(i - i0) + Math.abs(j - j0); if (dd === 0 && atticVoid(p, AI, [X(c), Y(c)]) < 2 * need + 4 && G.dist([X(c), Y(c)], src) > 40) cost[c] = Infinity; else cost[c] += dd <= 1 ? 4 : 1.5; } });
    const cellOf = (q) => {
      let best = -1, bd = Infinity;
      const i0 = Math.round((q[0] - bb.x0) / ST), j0 = Math.round((q[1] - bb.y0) / ST);
      for (let r = 0; r <= 6 && best < 0; r++) for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) {
        if (i < 0 || j < 0 || i >= nx || j >= ny) continue;
        const c = j * nx + i; if (!isFinite(cost[c])) continue;
        const d = Math.hypot(X(c) - q[0], Y(c) - q[1]); if (d < bd) { bd = d; best = c; }
      }
      return best;
    };
    const s0 = cellOf(src);
    if (s0 < 0) return [];
    const par = new Map([[s0, -1]]), tree = new Set([s0]);
    const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], TURN = 4;
    const order = tgs.map((t) => ({ t, c: cellOf(t.pt) })).filter((x) => x.c >= 0).sort((a, b) => G.dist(a.t.pt, src) - G.dist(b.t.pt, src));
    order.forEach(({ c: tc }) => {
      if (tree.has(tc)) return;
      // Dijkstra nuo tikslo iki artimiausio medžio langelio (būsena – langelis × kryptis)
      const dist = new Float32Array(N4 * 4).fill(Infinity), prev = new Int32Array(N4 * 4).fill(-1);
      const H = [];
      const push = (k, d) => { H.push([d, k]); let i = H.length - 1; while (i > 0) { const pi = (i - 1) >> 1; if (H[pi][0] <= H[i][0]) break; [H[pi], H[i]] = [H[i], H[pi]]; i = pi; } };
      const pop = () => { const top = H[0], last = H.pop(); if (H.length) { H[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return top; };
      for (let d = 0; d < 4; d++) { dist[tc * 4 + d] = 0; push(tc * 4 + d, 0); }
      let hit = -1;
      while (H.length) {
        const [dd, k] = pop();
        if (dd > dist[k]) continue;
        const c = k >> 2, dir = k & 3;
        if (tree.has(c)) { hit = k; break; }
        const i = c % nx, j = Math.floor(c / nx);
        for (let nd = 0; nd < 4; nd++) {
          const ii = i + DX[nd], jj = j + DY[nd];
          if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
          const c2 = jj * nx + ii; if (!isFinite(cost[c2])) continue;
          const w = dd + (cost[c] + cost[c2]) / 2 + (nd !== dir ? TURN : 0) - (tree.has(c2) ? 0.5 : 0);
          const k2 = c2 * 4 + nd;
          if (w < dist[k2]) { dist[k2] = w; prev[k2] = k; push(k2, w); }
        }
      }
      if (hit < 0) return;
      // kelias: medžio langelis ← … ← tikslas; tėvai rodo į šaltinį
      let k = hit, nxt = hit >> 2;
      for (k = prev[k]; k >= 0; k = prev[k]) { const c = k >> 2; if (!par.has(c)) par.set(c, nxt); tree.add(c); nxt = c; }
    });
    // srautai ir aptarnaujami tikslai kiekvienam langeliui
    const flow = new Map(), keysOf = new Map(), kids = new Map();
    order.forEach(({ t, c }) => { for (let x = c; x >= 0 && par.has(x); x = par.get(x)) { flow.set(x, (flow.get(x) || 0) + (t.q || 0)); if (!keysOf.has(x)) keysOf.set(x, []); keysOf.get(x).push(t.key); } });
    par.forEach((pp, c) => { if (pp >= 0) { if (!kids.has(pp)) kids.set(pp, []); kids.get(pp).push(c); } });
    const tAt = new Map(order.map((x) => [x.c, x.t]));
    const out = [];
    const walk = (start, first) => {
      (kids.get(start) || []).forEach((c0) => {
        const chain = [start, c0];
        let c = c0;
        while ((kids.get(c) || []).length === 1 && !tAt.has(c) && flow.get(kids.get(c)[0]) === flow.get(c)) { c = kids.get(c)[0]; chain.push(c); }
        let pts = chain.map((x) => [X(x), Y(x)]);
        if (first) pts[0] = [src[0], src[1]];
        if (tAt.has(c)) { const tp = tAt.get(c).pt; if (G.dist(tp, pts[pts.length - 1]) > 0.5) pts.push([tp[0], tp[1]]); }
        // tiesūs ruožai: įstrižą jungtį su tikslu ar šaltiniu paverčiame L
        const orto = [pts[0]];
        for (let i = 1; i < pts.length; i++) { const a = orto[orto.length - 1], b = pts[i]; if (Math.abs(a[0] - b[0]) > 0.5 && Math.abs(a[1] - b[1]) > 0.5) orto.push([b[0], a[1]]); orto.push(b); }
        const simp = [orto[0]];
        for (let i = 1; i < orto.length - 1; i++) { const a = simp[simp.length - 1], b = orto[i], d = orto[i + 1]; if ((Math.abs(a[0] - b[0]) < 0.5 && Math.abs(b[0] - d[0]) < 0.5) || (Math.abs(a[1] - b[1]) < 0.5 && Math.abs(b[1] - d[1]) < 0.5) || G.dist(a, b) < 0.5) continue; simp.push(b); }
        simp.push(orto[orto.length - 1]);
        out.push({ pts: simp.map((v) => [r1(v[0]), r1(v[1])]), keys: (keysOf.get(c0) || []).slice(), q: flow.get(c0) || 0, main: first });
        walk(c, false);
      });
    };
    walk(s0, true);
    if (used) tree.forEach((c) => used.add([X(c), Y(c)]));
    return out;
  }
  function genVent(C, unit, plumbItems) {
    const { p, L, U } = C;
    // stovai ir vandentiekio stovai – vertikalūs vamzdžiai, kurių šachtos ir difuzoriai neturi liesti (3D kolizijos)
    const pipeV = (plumbItems || []).filter((q) => q.t === 'stack' || q.t === 'riser').map((q) => [q.x, q.y]);
    const farPipe = (pt, dmin) => pipeV.every((v) => G.dist(v, pt) >= dmin);
    const pipeL = (plumbItems || []).filter((q) => q.k === 'ln' && ['cold', 'hot', 'sewer'].includes(q.t));
    const farLine = (pt, dmin) => pipeL.every((l) => l.pts.every((v, i) => i === 0 || G.proj(l.pts[i - 1], v, pt).d >= dmin));
    const items = [], raw = [], notes = [];
    const add = (o) => { const q = Object.assign({ id: uid('v'), k: 'pt' }, o); items.push(q); return q; };
    let sup = 0, ext = 0, vol = 0;
    const diff = [];
    // 1) poreikis kiekvienai patalpai (STR 2.09.02 11 priedas, B kategorija) ir projektinis kiekis
    const BAL = ventReq(C);
    vol = BAL.vol;
    // 2) balansas: mažesnę pusę proporcingai padidiname iki didesnės (subalansuota sistema su rekuperatoriumi)
    if (U.recup) ventBalance(BAL);
    BAL.rows.forEach((b) => {
      const R = b.R;
      if (b.kit) {
        ext += b.kit.q;
        if (U.recup) diff.push({ R, t: 'ext', q: b.kit.q, pt: b.kit.pt });
        else diff.push({ R, t: 'ext', q: b.kit.q });
      }
      const t = b.t, q = t === 'sup' ? b.desS : b.desE - (b.kit ? b.kit.q : 0);
      if (!t || q <= 0) return;
      if (t === 'sup') sup += q; else ext += q;
      if (!U.recup) { diff.push({ R, t, q }); return; }
      let pos = R.lp;
      if (t === 'sup') {
        const win = R.ops.filter((x) => x.o.kind === 'window').sort((a, b) => b.o.w - a.o.w)[0];
        if (win) pos = lerp(R.lp, ePt(win.e, win.s, 60), 0.55);
      } else {
        const wet = R.its.find((i) => ['toilet', 'shower', 'shower-sq', 'bathtub', 'kit-base', 'kit-base-low', 'washer'].includes(i.cat) || kmOf(i) === 'sink');
        if (wet) pos = lerp(R.lp, [wet.x, wet.y], R.type === 'kitchen' ? 0.35 : 0.55);
      }
      if (!G.inPoly(pos, R.r.pts)) pos = R.lp;
      const split = q > 80 && R.area > 30;
      const bb = G.bbox(R.r.pts);
      const ps = split ? (bb.w >= bb.h ? [[bb.x0 + bb.w * 0.28, pos[1]], [bb.x0 + bb.w * 0.72, pos[1]]] : [[pos[0], bb.y0 + bb.h * 0.28], [pos[0], bb.y0 + bb.h * 0.72]]).map((x) => (G.inPoly(x, R.r.pts) ? x : pos)) : [pos];
      // padalijus kiekį tarp difuzorių suma išlieka tokia pati (paskutinis gauna likutį)
      const per = Math.round(q / ps.length / 5) * 5;
      ps.forEach((x, k) => diff.push({ R, t, q: k === ps.length - 1 ? q - per * (ps.length - 1) : per, pt: x }));
    });
    const design = Math.max(sup, ext);
    const ach = Math.round(vol * 0.5);
    const unitSize = unitOf(Math.max(design, ach));
    if (!U.recup) {
      // natūrali ventiliacija: kanalai drėgnose patalpose, tiekimo vožtuvai languose
      let shaftV = 0, inlets = 0;
      const topZ = L[Math.max(...C.levels)].z + L[Math.max(...C.levels)].H + 150;
      diff.forEach(({ R, t }) => {
        if (t === 'ext') {
          let best = null;
          const n = R.edges.length;
          R.edges.forEach((e, i) => {
            const e2 = R.edges[(i + 1) % n];
            const sc = (e.ext ? 1 : 0) + (e2.ext ? 1 : 0);
            if (!best || sc < best.sc) best = { e, e2, sc };
          });
          const v = best.e.b;
          const q = add2(add2(v, mulv(best.e.n, best.e.t / 2 + 14)), mulv(best.e2.n, best.e2.t / 2 + 14));
          const sq = modApply(C, 'v', { t: 'shaft', level: R.li, x: r1(q[0]), y: r1(q[1]), room: R.r.id });
          if (!sq._rm) { add(sq); shaftV += Math.max(200, topZ - L[R.li].z); }
        } else {
          const win = R.ops.filter((x) => x.o.kind === 'window').sort((a, b) => b.o.w - a.o.w)[0];
          if (win) { const q = ePt(win.e, win.s, 10); const iq = modApply(C, 'v', { t: 'inlet', level: R.li, x: r1(q[0]), y: r1(q[1]), ang: eAng(win.e), room: R.r.id, wall: true }); if (!iq._rm) { add(iq); inlets++; } }
        }
      });
      notes.push('Be rekuperacijos naujam namui sunku pasiekti A++ klasę: vėdinimo nuostoliai sudaro iki trečdalio šilumos poreikio.');
      return { items, sum: { recup: false, sup, ext, design, ach, shaftV: Math.round(shaftV), shafts: items.filter((q) => q.t === 'shaft').length, inlets, bal: balSum(BAL, { recup: false, design, ach }) }, notes };
    }
    if (!unit) return { items, sum: { recup: true, sup, ext, design, ach, unitSize, bal: balSum(BAL, { recup: true, unitSize, design, ach }) }, notes };
    const uq = mdel(modApply(C, 'v', { t: 'unit', level: unit.li, x: r1(unit.pt[0]), y: r1(unit.pt[1]), ang: unit.ang, room: unit.room }));
    unit.pt = [uq.x, uq.y];
    add(uq);
    // lubų koordinavimas: difuzorius patraukiame nuo katalogo lubinių šviestuvų (≥ 30 cm) ir dūmų detektorių (≥ 50 cm)
    const fixedCeil = p.items.map((it) => { const c = N.ITEMS[it.cat] || {}; return c.price === 'ELE-04' && c.ceiling ? { it, need: Eng.CEIL_RULES.lightDiff + 8 } : it.cat === 'smoke' ? { it, need: Eng.CEIL_RULES.detDiff + 8 } : null; }).filter(Boolean);
    const placed = [];
    // pastogė: ortakiai – virš sąvarų lubų, todėl difuzorius dedame ten, kur virš lubų yra tarpas ortakiui (ne po šlaitu)
    const AI = N.Attic && N.Attic.info(p), AL = AI && C.levels.includes(AI.li) ? AI.li : null, ATT_NEED = 18;
    const attOk = (li, pt) => li !== AL || atticVoid(p, AI, pt) >= ATT_NEED;
    const dodge = (d, xy) => {
      const R = d.R;
      const fx = fixedCeil.filter((f) => f.it.level === R.li && G.inPoly([f.it.x, f.it.y], R.r.pts));
      const wd = (pt) => Math.min(...R.edges.map((e) => G.proj(e.a, e.b, pt).d - e.t / 2));
      const ok = (pt) => G.inPoly(pt, R.r.pts) && wd(pt) >= 25 && attOk(R.li, pt) && fx.every((f) => G.dist(pt, [f.it.x, f.it.y]) >= f.need) && placed.every((q) => q.level !== R.li || G.dist(pt, [q.x, q.y]) >= 40) && farPipe(pt, 35);
      if (!fx.some((f) => G.dist(xy, [f.it.x, f.it.y]) < f.need - 8) && farPipe(xy, 30) && attOk(R.li, xy)) return xy;
      for (let rad = 10; rad <= (R.li === AL ? 400 : 200); rad += 10) for (let a = 0; a < 16; a++) { const pt = [xy[0] + Math.cos((a * Math.PI) / 8) * rad, xy[1] + Math.sin((a * Math.PI) / 8) * rad]; if (ok(pt)) return pt; }
      return xy;
    };
    diff.forEach((d) => {
      const dq = modApply(C, 'v', { t: d.t, q: d.q, level: d.R.li, x: r1(d.pt[0]), y: r1(d.pt[1]), room: d.R.r.id });
      if (dq._rm) return;
      if (!(C.mods && C.mods.set && C.mods.set[dq.key0])) { const xy = dodge(d, [dq.x, dq.y]); dq.x = r1(xy[0]); dq.y = r1(xy[1]); }
      placed.push(dq);
      add(dq);
    });
    // vertikalios šachtos
    const others = C.levels.filter((li) => li !== unit.li && items.some((q) => (q.t === 'sup' || q.t === 'ext') && q.level === li));
    const pickShaft = (lv) => {
      if (!lv.length) return null;
      const cand = [];
      lv.forEach((li) => L[li].rooms.filter((R) => ['storage', 'wardrobe', 'tech', 'wc', 'bath', 'laundry', 'corridor', 'hall'].includes(R.type)).forEach((R) => corners(R, 15).forEach((v) => cand.push(v))));
      const lo = Math.min(unit.li, ...lv), hi = Math.max(unit.li, ...lv);
      const span = C.levels.filter((li) => li >= lo && li <= hi);
      const inside = (li, q) => insideStrict(C, li, q);
      const bedPen = (q) => (span.some((li) => inBlocker(C, li, q, 10)) ? 700 : 0); // šachta (≈ 40 cm) lovos ar spintos vietoje – tik jei kitur nėra
      let best = null;
      // per pastogę šachta turi išeiti virš sąvarų lubų (ten eina ortakiai), todėl kampai po šlaitu – tik jei kitų nėra
      cand.forEach((q) => { if (!span.every((li) => inside(li, q)) || !farPipe(q, 45) || !farLine(q, 35)) return; const d = G.dist(q, unit.pt) + spotPen(C, span, q, 21) + bedPen(q) + (span.includes(AL) && atticVoid(p, AI, q) < ATT_NEED + 10 ? 5000 : 0); if (!best || d < best.d) best = { q, d }; });
      if (span.includes(AL) && (!best || best.d >= 5000)) {
        // pastogėje nėra tinkamo kampo – šachta prie vidinės sienos ten, kur virš lubų yra tarpas
        L[AL].rooms.forEach((R) => R.edges.filter((e) => !e.ext).forEach((e) => { for (let s2 = 25; s2 <= e.len - 25; s2 += 20) { const q = ePt(e, s2, 15); if (!span.every((li) => inside(li, q)) || !farPipe(q, 45) || !farLine(q, 35) || atticVoid(p, AI, q) < ATT_NEED + 10) continue; const d = G.dist(q, unit.pt) + 1000 + spotPen(C, span, q, 21) + bedPen(q); if (!best || d < best.d) best = { q, d }; } }));
      }
      // laisvo tinkamo kampo nėra (langas, durys, vamzdžiai) – vieta palei bet kurios patalpos sieną; be šachtos aukštas liktų be ortakių
      const busy = () => !!best && span.some((li) => inBlocker(C, li, best.q, 10)); // lova, stalas, spinta
      if (!best || best.d >= 3000 || busy()) [[35, 45], [18, 30], [0, 0]].some(([fl, fp], k) => {
        lv.concat([unit.li]).forEach((li) => L[li].rooms.filter((R) => R.type !== 'garage').forEach((R) => { const sv = ['storage', 'wardrobe', 'tech', 'wc', 'bath', 'laundry', 'corridor', 'hall'].includes(R.type); corners(R, 15).concat(alongWalls(R, 15)).forEach((q) => {
          if (!span.every((x) => inside(x, q)) || !farPipe(q, fp) || !farLine(q, fl)) return;
          const d = G.dist(q, unit.pt) + spotPen(C, span, q, 21) + bedPen(q) + (sv ? 100 : 400) + k * 200 + (span.includes(AL) && atticVoid(p, AI, q) < ATT_NEED + 10 ? 5000 : 0); if (!best || d < best.d) best = { q, d }; }); }));
        return best && best.d < 3000; // kitų baldų vieta – ne priežastis eiti arčiau vamzdžių
      });
      if (!best) notes.push('Ortakių šachtai tarp aukštų vietos nerasta – kitas aukštas liko be ortakių, reikia sprendimo.');
      return best ? best.q : null;
    };
    const upS = pickShaft(others.filter((li) => li > unit.li));
    const dnS = pickShaft(others.filter((li) => li < unit.li));
    let shaftV = 0, atticAbove = null;
    const attUsed = new Set();
    // ortakių atkarpos slėgio skaičiavimui: srautas, skersmuo, ilgis, posūkiai ir kuriuos difuzorius aptarnauja
    const DU = Eng.VENT_DUCT, segs = [];
    const seg = (t, li, q, main, pts, keys, o = {}) => { const d = ductD(q, main); segs.push(Object.assign({ t, li, q, d, len: polyLen(pts) / 100, bends: Math.max(0, pts.length - 2), keys }, o)); return d; };
    C.levels.forEach((li) => {
      const ds = items.filter((q) => (q.t === 'sup' || q.t === 'ext') && q.level === li);
      const isU = li === unit.li;
      const srcPt = isU ? unit.pt : li > unit.li ? upS : dnS;
      if (!srcPt || (!ds.length && !isU)) return;
      const flow = (lvls, t) => items.filter((q) => q.t === t && lvls(q.level)).reduce((s, q) => s + q.q, 0);
      ['sup', 'ext'].forEach((t) => {
        const tg = ds.filter((q) => q.t === t).map((q) => ({ key: q.id, pt: [q.x, q.y], q: q.q }));
        if (isU && upS) tg.push({ key: 'up', pt: upS, q: flow((l) => l > li, t) });
        if (isU && dnS) tg.push({ key: 'dn', pt: dnS, q: flow((l) => l < li, t) });
        if (!tg.length) return;
        if (li === AL) {
          const ET = atticTree(C, li, isU ? unit.pt : srcPt, tg, ATT_NEED, attUsed, ds.filter((q) => q.t !== t).map((q) => [q.x, q.y]));
          if (ET.length) {
            ET.forEach((E) => raw.push({ t, d: seg(t, li, E.q, E.main || E.keys.length > 1 || E.keys.some((k) => k === 'up' || k === 'dn'), E.pts, E.keys), level: li, pts: E.pts }));
            if (!isU) { const f2 = tg.reduce((s2, x) => s2 + x.q, 0); seg(t, li, f2, true, [], [], { shaft: li, len: Math.abs(L[li].z - L[unit.li].z) / 100 }); }
            atticAbove = li;
            return;
          }
        }
        const gr = buildGraph(L[li].g, [{ key: 'src', pt: srcPt }, ...tg]);
        const T0 = routeTree(gr, 'src', tg);
        T0.edges.forEach((E) => {
          const f = E.tg.reduce((s, x) => s + x.q, 0), keys = E.tg.map((x) => x.key);
          const pts = t === 'sup' ? lane(C, li, E, 8, 1) : lane(C, li, E, E.ext ? 20 : 8, -1);
          raw.push({ t, d: seg(t, li, f, keys.length > 1 || keys.some((k) => k === 'up' || k === 'dn'), pts, keys), level: li, pts });
        });
        tg.forEach((x) => {
          const a = gr.at[x.key];
          if (!a || x.key === 'up' || x.key === 'dn') return;
          const path = x.direct ? [T0.src.q, [x.pt[0], T0.src.q[1]], x.pt] : stub(C, a, x.pt, 8);
          raw.push({ t, d: seg(t, li, x.q, false, path, [x.key]), level: li, pts: path });
        });
        if (T0.src) {
          const pts = stub(C, T0.src, isU ? unit.pt : srcPt, t === 'sup' ? 8 : 20), f = tg.reduce((s, x) => s + x.q, 0);
          raw.push({ t, d: seg(t, li, f, true, pts, tg.map((x) => x.key)), level: li, pts });
        }
        if (!isU && tg.length) { const f = tg.reduce((s, x) => s + x.q, 0); seg(t, li, f, true, [], [], { shaft: li, len: Math.abs(L[li].z - L[unit.li].z) / 100 }); }
      });
      if (!isU) { add({ t: 'vshaft', level: li, x: r1(srcPt[0]), y: r1(srcPt[1]) }); shaftV += 2 * Math.abs(L[li].z - L[unit.li].z); }
      else { if (upS) add({ t: 'vshaft', level: li, x: r1(upS[0]), y: r1(upS[1]) }); if (dnS) add({ t: 'vshaft', level: li, x: r1(dnS[0]), y: r1(dnS[1]) }); }
    });
    // lauko oras ir išmetimas
    const f = extFace(C, unit.li, unit.pt);
    if (f) {
      // STR 2.09.02 36.3.2 p.: paėmimas ir išmetimas ne arčiau kaip 1,5 m (imame 1,6 m). Toje pačioje sienoje, jei telpa;
      // kitaip išmetimas – kitoje išorinėje sienoje (už kampo), arčiausiai įrenginio, bet ne arčiau 1,6 m nuo paėmimo
      const gap = Eng.VENT_NORM.airGap + 10, half = gap / 2;
      const c = f.e.len - 60 >= gap ? N.clamp(f.s, 30 + half, f.e.len - 30 - half) : f.e.len / 2;
      const s1 = N.clamp(c - half, 30, f.e.len - 30);
      const oIn = ePt(f.e, s1, -f.e.t - 14);
      let out2 = null;
      if (f.e.len - 60 >= gap) out2 = { e: f.e, s: N.clamp(c + half, 30, f.e.len - 30) };
      else {
        let best = null;
        C.L[unit.li].rooms.forEach((R) => R.edges.filter((e) => e.ext).forEach((e) => {
          for (let s3 = 30; s3 <= e.len - 30; s3 += 10) {
            const o3 = ePt(e, s3, -e.t - 14);
            if (G.dist(o3, oIn) < gap) continue;
            const w3 = [e.a[0] + e.u[0] * s3, e.a[1] + e.u[1] * s3], dd = G.dist(w3, unit.pt);
            if (!best || dd < best.dd) best = { e, s: s3, dd };
          }
        }));
        out2 = best || { e: f.e, s: N.clamp(c + half, 30, f.e.len - 30) };
      }
      [[f.e, s1, 'sup', 'airin', 'Lauko oras'], [out2.e, out2.s, 'ext', 'airout', 'Išmetamas oras']].forEach(([e, s, t, tt, lab]) => {
        const w = [e.a[0] + e.u[0] * s, e.a[1] + e.u[1] * s], o = ePt(e, s, -e.t - 14);
        const pts = [[r1(unit.pt[0]), r1(unit.pt[1])], [r1(w[0]), r1(w[1])], [r1(o[0]), r1(o[1])]];
        raw.push({ t: t === 'sup' ? 'fresh' : 'exh', d: seg(t === 'sup' ? 'fresh' : 'exh', unit.li, t === 'sup' ? sup : ext, true, pts, [], { bends: 2 }), level: unit.li, pts });
        add({ t: tt, level: unit.li, x: r1(o[0]), y: r1(o[1]), ang: (eAng(e) + 180) % 360, lab });
      });
    }
    const press = ventPressure(items, segs, unit);
    if (Eng.debug) Eng.debug.vent = { segs, press }; // tik testams (ataskaitos rankinis patikrinimas)
    notes.push(`Tiekiama ${sup} m³/h, šalinama ${ext} m³/h. Pagal 0,5 karto per valandą oro kaitą reikia ~${ach} m³/h.`);
    if (Math.abs(sup - ext) > 0.15 * design) notes.push('Tiekiamo ir šalinamo oro kiekiai skiriasi – įrenginys subalansuos srautus, persiskirstymui palikite tarpus po durimis.');
    const link = (ls) => linkNets(C, ls, ['sup', 'ext'], () => items.filter((q) => q.t === 'unit' || (q.t === 'vshaft' && q.level !== unit.li)), (t) => items.filter((q) => q.t === t || (q.t === 'vshaft' && q.level === unit.li && items.some((x) => x.t === t && x.k !== 'ln' && (upS && q.x === r1(upS[0]) && q.y === r1(upS[1]) ? x.level > unit.li : x.level < unit.li)))));
    const lines = link(trimEnds(link(fixOutside(C, link(mergeLines(raw)), ['sup', 'ext'])), ['sup', 'ext'], items.filter((q) => ['sup', 'ext', 'unit', 'vshaft', 'airin', 'airout'].includes(q.t))));
    const bal = balSum(BAL, { recup: true, unitSize, design, ach, press, segs });
    if (atticAbove != null) notes.push('Pastogėje ortakiai vedami virš horizontalių (sąvarų) lubų, kur iki šlaito yra ne mažiau kaip ' + ATT_NEED + ' cm; difuzoriai – horizontaliose lubose. Jei virš lubų šalta pastogė, ortakius šiltinti.');
    return { items: items.concat(lines), sum: { recup: true, sup, ext, design, ach, unitSize, atticAbove: atticAbove != null ? atticAbove : undefined, shaftV: Math.round(shaftV), diffusers: items.filter((q) => q.t === 'sup' || q.t === 'ext').length, unitRoom: unit.R.r.name || unit.R.T.name, bal }, notes };
  }

  /* ================= ŠILDYMAS ================= */
  const NOHEAT = new Set(['garage', 'tech', 'storage']);
  function insetPoly(R, d) {
    const E = R.edges;
    const n = E.length;
    const lines = E.map((e) => { const o = e.t / 2 + d; return [add2(e.a, mulv(e.n, o)), add2(e.b, mulv(e.n, o))]; });
    const out = [];
    for (let i = 0; i < n; i++) {
      const [p1, p2] = lines[(i - 1 + n) % n], [p3, p4] = lines[i];
      const den = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]);
      if (Math.abs(den) < 1e-9) { out.push(p3); continue; }
      const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / den;
      out.push([r1(p1[0] + t * (p2[0] - p1[0])), r1(p1[1] + t * (p2[1] - p1[1]))]);
    }
    return out.length >= 3 && G.area(out) > 0 ? out : null;
  }
  /* ================= ŠILUMOS NUOSTOLIAI PAGAL PATALPAS (EN 12831, supaprastintai) ================= */
  // Projektinė lauko temperatūra: šalčiausių 5 parų vidurkis. TODO-patikrinti: RSN 156-94 „Statybinė klimatologija“ / STR 2.09.04:2008 (Vilnius ~−23 °C, Kaunas ~−22 °C, pajūris ~−18 °C).
  Eng.HEAT_DESIGN = {
    te: -23, teSrc: 'RSN 156-94 / STR 2.09.04:2008 (prielaida – tikslinama)',
    ti: { bath: 24, sauna: 24, tech: 15, storage: 15, garage: 5 }, // kitur 20 °C
    tiDef: 20,
    uInt: 1.0, // vidinė pertvara tarp skirtingos temperatūros patalpų, W/(m²·K) – TODO-patikrinti pagal konstrukciją
    uGarage: 0.3, // šiltinta siena į garažą (kaip energiniame naudingume)
    qMax: 100, // didžiausias grindų šilumos srautas, W/m² (gyv. patalpos 29 °C, vonia 33 °C paviršius; EN 1264)
    dT: 5, // tiekimo ir grąžos skirtumas, K
    flows: [35, 38, 40, 45],
    // grindinio šildymo charakteristika K_H, W/(m²·K) (PE-RT 16 mm, 45 mm išlyginamasis sluoksnis) – TODO-patikrinti pagal gamintojo EN 1264 lenteles
    KH: { tile: { 10: 6.7, 15: 5.8, 20: 5.0 }, wood: { 10: 4.9, 15: 4.4, 20: 3.9 } },
    hpSizes: [4, 5, 6, 8, 10, 12, 14, 16, 20, 25, 30],
    hpBase: 8, // kW, įskaičiuota į šildymo įrenginio kainą
    reserve: 1.1, dhwPer: 0.25, // kW žmogui karštam vandeniui
  };
  const tiOf = (R) => { const H = Eng.HEAT_DESIGN; return R.T.garage ? H.ti.garage : H.ti[R.type] != null ? H.ti[R.type] : H.tiDef; };
  const lmtd = (tv, tr, ti) => (tv - ti <= 0.1 || tr - ti <= 0.1 ? 0 : (tv - tr) / Math.log((tv - ti) / (tr - ti)));
  const covOf = (R) => { const m = N.MAT[R.r.floor || R.T.floor] || {}; return /tile|marble|stone|concrete/.test(m.tex || '') || R.T.wet ? 'tile' : 'wood'; };
  /** Patalpų šilumos nuostoliai: perdavimas per sienas, langus, duris, stogą ir grindis, šiluminiai tilteliai, vėdinimas. */
  function heatLoss(C, vent) {
    const { p, L, U } = C;
    const H = Eng.HEAT_DESIGN;
    const te = p.utilities && isFinite(+p.utilities.te) && p.utilities.te !== '' ? +p.utilities.te : H.te;
    const E = N.Norms && N.Norms.energy ? N.Norms.energy(p) : null;
    const T = (N.Norms && N.Norms.U) || {};
    const ex = p.exterior || {};
    const fnd = ex.foundation || 'PAM-01';
    const uWall = E ? E.uWall : 0.125, uRoof = E ? E.uRoof : 0.12, uRoofLow = E ? E.uRoofLow || E.uRoof : 0.12, uFloorEq = E ? E.uFloor * (E.fF || 0.6) : 0.09;
    const uBaseEq = E && E.uBase ? E.uBase * E.fBase : 0.12 * 0.6, uBaseFloorEq = E && E.uBaseFloor ? E.uBaseFloor * E.fBaseFloor : 0.12 * 0.4; // rūsys: tie patys U ir temperatūros pataisos kaip energinėje klasėje
    const dtb = T.bridge != null ? T.bridge : 0.02;
    const eta = U.recup ? (T.eta != null ? T.eta : 0.8) : 0;
    const nInf = T.nInf ? T.nInf(!!U.recup) : U.recup ? 0.03 : 0.15;
    const levels = C.levels;
    const low = Math.min(...levels);
    const top = N.topLevel(p);
    const rt = N.ROOF_TYPES[p.roof && p.roof.type] || {};
    const AK = N.Attic && N.Attic.info ? N.Attic.info(p) : null;
    const heatedPolys = (li) => (L[li] ? L[li].rooms.filter((R) => !R.T.garage).map((R) => R.r.pts) : []);
    const VV = (vent || []).filter((q) => q.k !== 'ln');
    const tiById = {};
    levels.forEach((li) => L[li].rooms.forEach((R) => (tiById[R.r.id] = tiOf(R))));
    const rws = N.roofWindows ? N.roofWindows(p) : [];
    const out = [];
    levels.forEach((li) => {
      const Lv = L[li];
      const lvObj = N.getLevel ? N.getLevel(p, li) : p.levels.find((l) => l.idx === li);
      const h = ((lvObj.height || 270) + (lvObj.slab || 0)) / 100;
      const hRoom = (lvObj.height || 270) / 100;
      const below = li < 0;
      let kAtt = 1;
      if (AK && AK.li === li && N.Attic.extAreas) {
        const extLenAll = Lv.g.walls.filter((w) => w.ext).reduce((s2, w) => s2 + G.dist(w.a, w.b) / 100, 0);
        if (extLenAll > 0) kAtt = Math.min(1, N.Attic.extAreas(p, lvObj.height + lvObj.slab).wall / (extLenAll * h));
      }
      Lv.rooms.forEach((R) => {
        if (R.T.garage) return;
        const ti = tiById[R.r.id];
        const dT = ti - te;
        const parts = { wall: 0, win: 0, door: 0, roof: 0, floor: 0, tb: 0, adj: 0 };
        const area = { wall: 0, win: 0, door: 0, roof: 0, floor: 0 };
        let extLen = 0;
        const uW = below ? uBaseEq : uWall;
        // išorinės sienos ir angos
        R.edges.filter((e) => e.ext).forEach((e) => { extLen += e.len / 100; area.wall += (e.len / 100) * h * kAtt; });
        R.ops.forEach(({ x, o, e }) => {
          if (!(x.ext || e.ext)) return;
          const a = (o.w * o.h) / 1e4;
          area.wall -= a;
          if (o.kind === 'window') { const u = N.Core.winU(o); /* S5: viena Uw formulė (core/openings.js) */ area.win += a; parts.win += a * u * dT; }
          else { const u = T.door ? T.door(o.type) : 1.0; area.door += a; parts.door += a * u * dT; }
        });
        area.wall = Math.max(0, area.wall);
        parts.wall = area.wall * uW * dT;
        // grindys
        if (li === low) {
          area.floor = G.absArea(R.r.pts) / 1e4; // ašimis, kaip energiniame naudingume
          parts.floor = area.floor * (below ? uBaseFloorEq : uFloorEq) * dT;
          const psi = below ? (T.psiFound && T.psiFound.basement) || 0.08 : (T.psiFound && T.psiFound[fnd]) || 0.1;
          parts.tb += extLen * psi * dT;
        } else {
          const outR = N.coverRects([R.r.pts], heatedPolys(li - 1));
          const a = outR.reduce((s, r) => s + ((r[2] - r[0]) * (r[3] - r[1])) / 1e4, 0);
          if (a > 0.3) { area.floor = a; parts.floor = a * 0.15 * dT; }
        }
        // stogas / perdanga
        if (li >= 0) {
          const up = levels.includes(li + 1) ? heatedPolys(li + 1) : [];
          const expR = N.coverRects([R.r.pts], up);
          let a = expR.reduce((s, r) => s + ((r[2] - r[0]) * (r[3] - r[1])) / 1e4, 0);
          if (a > 0.3) {
            const pitched = rt.pitched && li === top;
            const fRoof = AK && AK.li === li ? Math.min(1.6, 1 / Math.cos(((p.roof.type === 'mansard' ? 45 : AK.pitch) * Math.PI) / 180)) : 1.1;
            a *= pitched ? fRoof : 1;
            const ur = pitched ? uRoof : uRoofLow;
            if (pitched) rws.filter((w) => G.inPoly([w.x, w.y], R.r.pts)).forEach((w) => { const d = N.ROOF_WIN[w.preset] || {}; const aw = ((+w.w || d.w || 78) * (+w.h || d.h || 118)) / 1e4; a -= aw; area.win += aw; parts.win += aw * 1.1 * dT; });
            area.roof = Math.max(0, a);
            parts.roof = area.roof * ur * dT;
          }
        }
        // šiluminiai tilteliai (ΔU visam apvalkalui) ir pertvaros į vėsesnes patalpas
        const Aenv = area.wall + area.win + area.door + area.roof + area.floor;
        parts.tb += Aenv * dtb * dT;
        R.edges.filter((e) => !e.ext).forEach((e) => {
          const m = lerp(e.a, e.b, 0.5);
          const nb = Lv.rooms.find((Q) => Q !== R && G.inPoly(add2(m, mulv(e.n, -(e.t / 2 + 10))), Q.r.pts));
          if (!nb) return;
          const tn = nb.T.garage ? H.ti.garage : tiById[nb.r.id];
          if (tn >= ti - 0.5) return; // šiltesnė kaimynystė nuostolių nedidina (atsarga)
          const u = nb.T.garage ? H.uGarage : H.uInt;
          parts.adj += (e.len / 100) * hRoom * u * (ti - tn);
        });
        // vėdinimas
        const V = R.area * hRoom;
        const qs = VV.filter((q) => q.room === R.r.id && q.t === 'sup').reduce((s, q) => s + (+q.q || 0), 0);
        const qe = VV.filter((q) => q.room === R.r.id && q.t === 'ext').reduce((s, q) => s + (+q.q || 0), 0);
        let PhiV;
        if (U.recup) PhiV = 0.34 * (qs * (1 - eta) * dT + qe * Math.max(0, ti - H.tiDef) + nInf * V * dT);
        else PhiV = 0.34 * (Math.max(0.5 * V, qe) + nInf * V) * dT;
        const PhiT = Object.values(parts).reduce((s, v) => s + v, 0);
        out.push({ id: R.r.id, name: R.r.name || R.T.name, level: li, type: R.type, R, ti, te, A: R.area, V, area, parts, qs, qe, PhiT, PhiV, Phi: PhiT + PhiV, heated: !NOHEAT.has(R.type) });
      });
    });
    const hr = out.filter((r) => r.heated); // nešildomos (techninė, sandėliukas) – tik per pertvaras iš šildomų
    const total = hr.reduce((s, r) => s + r.Phi, 0);
    return { te, rooms: out, PhiT: hr.reduce((s, r) => s + r.PhiT, 0), PhiV: hr.reduce((s, r) => s + r.PhiV, 0), total, kW: total / 1000, eta, nInf, u: { wall: uWall, roof: uRoof, roofLow: uRoofLow, floor: E ? E.uFloor : uFloorEq / 0.6, fF: E ? E.fF : 0.6, base: E ? E.uBase : null, baseFloor: E ? E.uBaseFloor : null, bridge: dtb } };
  }
  /** Grindinio šildymo parinkimas: tiekimo temperatūra, žingsnis kiekvienai patalpai, trūkumas. */
  function sizeUFH(HL, Lrooms) {
    const H = Eng.HEAT_DESIGN;
    const act = (r) => {
      const R = r.R;
      let fixed = 0;
      R.its.forEach((it) => { if (/^(kit-|bath|shower|wardrobe|toilet|sauna|stairs)/.test(it.cat) || (N.ITEMS[it.cat] || {}).stairs) { const dm = N.itemDims(it); fixed += (dm.w * dm.d) / 1e4; } });
      return Math.max(r.A * 0.5, r.A - fixed);
    };
    const rs = HL.rooms.filter((r) => r.heated && r.A > 1.5);
    rs.forEach((r) => { r.Aact = act(r); r.cov = covOf(r.R); r.qNeed = r.Phi / Math.max(0.5, r.Aact); });
    const cap = (r, tv) => Math.min(H.qMax, H.KH[r.cov][10] * lmtd(tv, tv - H.dT, r.ti));
    // žemiausia tiekimo temperatūra, kuria patenkinamos visos patalpos, kurias apskritai įmanoma patenkinti grindimis
    const can = rs.filter((r) => r.qNeed <= H.qMax);
    let flow = H.flows[H.flows.length - 1];
    for (const tv of H.flows) if (can.every((r) => cap(r, tv) >= r.qNeed - 0.5)) { flow = tv; break; }
    rs.forEach((r) => {
      const d = lmtd(flow, flow - H.dT, r.ti);
      r.sp = 10;
      for (const sp of [20, 15, 10]) if (Math.min(H.qMax, H.KH[r.cov][sp] * d) >= r.qNeed - 0.5) { r.sp = sp; break; }
      r.qCap = cap(r, flow);
      r.PhiFloor = Math.min(r.Phi, r.qCap * r.Aact);
      r.short = Math.max(0, r.Phi - r.qCap * r.Aact);
      r.glass = r.area.win / Math.max(1, r.A);
    });
    return flow;
  }
  /** Šilumos šaltinio galia: nuostoliai + karštas vanduo, su atsarga, suapvalinta iki standartinio dydžio. */
  function sizeSource(HL, C) {
    const H = Eng.HEAT_DESIGN;
    const persons = Math.max(2, C.p.rooms.filter((r) => !N.isOutdoor(r) && ['bedroom', 'kids'].includes(r.type)).length + 1);
    const need = (HL.kW + persons * H.dhwPer) * H.reserve;
    const size = H.hpSizes.find((s) => s >= need) || Math.ceil(need);
    return { persons, need, size, extra: Math.max(0, size - H.hpBase) };
  }

  /** Saugoma santrauka (be nuorodų į geometriją). */
  function lossSum(HL, flow, src) {
    const f1 = (v) => Math.round(v * 10) / 10;
    const rooms = HL.rooms.map((r) => ({ id: r.id, name: r.name, level: r.level, type: r.type, ti: r.ti, A: f1(r.A), V: f1(r.V), heated: r.heated, area: Object.fromEntries(Object.entries(r.area).map(([k, v]) => [k, Math.round(v * 100) / 100])), parts: Object.fromEntries(Object.entries(r.parts).map(([k, v]) => [k, Math.round(v)])), qs: r.qs, qe: r.qe, PhiT: Math.round(r.PhiT), PhiV: Math.round(r.PhiV), Phi: Math.round(r.Phi), Aact: r.Aact != null ? f1(r.Aact) : undefined, sp: r.sp, cov: r.cov, qNeed: r.qNeed != null ? Math.round(r.qNeed) : undefined, qCap: r.qCap != null ? Math.round(r.qCap) : undefined, short: r.short != null ? Math.round(r.short) : 0 }));
    const warn = [];
    if (flow != null) rooms.filter((r) => r.short > 50).forEach((r) => warn.push({ room: r.id, level: r.level, W: r.short, msg: `${r.name}: grindinis šildymas atiduoda tik ~${Math.round(r.qCap * (r.Aact || r.A))} W iš ${r.Phi} W (reikia ${r.qNeed} W/m², grindys duoda ≤ ${r.qCap} W/m²) – daug stiklo ar mažas grindų plotas. Reikia papildomo radiatoriaus ~${Math.ceil(r.short / 50) * 50} W arba šiltesnių langų.` }));
    return { te: HL.te, kW: f1(HL.kW), PhiT: Math.round(HL.PhiT), PhiV: Math.round(HL.PhiV), eta: HL.eta, nInf: HL.nInf, u: HL.u, flow, src, rooms, warn, extraRads: warn.length };
  }
  function genHeat(C) {
    const { L, U } = C;
    const items = [], raw = [], notes = [];
    const add = (o) => { const q = Object.assign({ id: uid('h'), k: 'pt' }, o); items.push(q); return q; };
    if (((N.HEATING || {})[U.heat] || {}).noFloor) {
      notes.push('Pasirinkti šilumos siurbliai oras–oras: grindinio šildymo ir radiatorių nėra, karštam vandeniui – elektrinis vandens šildytuvas.');
      const HLa = heatLoss(C, C.ventItems);
      const srcA = sizeSource(HLa, C);
      return { items, sum: { emit: 'air', loops: 0, manifolds: 0, rads: 0, thermo: 0, kW: Math.round(HLa.kW * 10) / 10, loss: lossSum(HLa, null, srcA) }, notes };
    }
    const emit = U.emit === 'rad' ? 'rad' : 'ufh';
    const HL = heatLoss(C, C.ventItems);
    const byRoom = new Map(HL.rooms.map((x) => [x.id, x]));
    const flow = emit === 'ufh' ? sizeUFH(HL) : 45;
    const src = sizeSource(HL, C);
    let loops = 0, loopLen = 0, heated = 0, mans = 0, rads = 0, radPipe = 0, thermo = 0, kn = 0;
    C.levels.forEach((li) => {
      const rooms = L[li].rooms.filter((R) => !NOHEAT.has(R.type) && R.area > 1.5);
      if (!rooms.length) return;
      const tot = rooms.reduce((s, R) => s + R.area, 0);
      const cen = rooms.reduce((s, R) => add2(s, mulv(R.lp, R.area / tot)), [0, 0]);
      let best = null;
      const pref = { corridor: 0, hall: 1, tech: 2, storage: 2, wardrobe: 3, laundry: 3 };
      L[li].rooms.forEach((R) => {
        const pr = pref[R.type] != null ? pref[R.type] : 6;
        const sp = interiorSpot(R, cen);
        const sc = G.dist(sp.q, cen) + pr * 150;
        if (!best || sc < best.sc) best = { R, sp, sc };
      });
      if (!best) return;
      const hm = add(mdel(modApply(C, 'h', { t: 'hman', level: li, x: r1(best.sp.q[0]), y: r1(best.sp.q[1]), ang: eAng(best.sp.e), room: best.R.r.id, wall: true, emit })));
      const man = [hm.x, hm.y];
      mans++;
      const tg = [];
      rooms.forEach((R) => {
        heated += R.area;
        if (emit === 'ufh') {
          thermo++;
          const doors = R.ops.filter((q) => q.o.kind === 'door');
          const entry = R === best.R ? man : doors.length ? doors.slice().sort((a, b) => G.dist(a.fr.c, man) - G.dist(b.fr.c, man))[0].fr.c : R.lp;
          tg.push({ key: R.r.id, pt: entry, R });
        } else {
          const wins = R.ops.filter((q) => q.o.kind === 'window' && q.e.ext).sort((a, b) => b.o.w - a.o.w).slice(0, R.area > 25 ? 2 : 1);
          const W = Math.max(150, Math.round((byRoom.get(R.r.id) || {}).Phi || R.area * 50));
          const spots = wins.length ? wins.map((w) => ({ e: w.e, s: w.s })) : (() => { const e = (R.edges.filter((x) => x.ext).length ? R.edges.filter((x) => x.ext) : R.edges).slice().sort((a, b) => b.len - a.len)[0]; return [{ e, s: e.len / 2 }]; })();
          spots.forEach((sp, i) => {
            const len = N.clamp(Math.round(W / spots.length / 4.5 / 10) * 10, 40, 200);
            const q0 = ePt(sp.e, sp.s, 6);
            const mq = modApply(C, 'h', { t: 'rad', level: li, x: r1(q0[0]), y: r1(q0[1]), ang: eAng(sp.e), len, w: Math.round(W / spots.length), room: R.r.id, wall: true });
            if (mq._rm) return;
            const rq = add(mq);
            tg.push({ key: rq.id, pt: [rq.x, rq.y], R });
            rads++;
          });
        }
      });
      const gr = buildGraph(L[li].g, [{ key: 'src', pt: man }, ...tg]);
      const T0 = routeTree(gr, 'src', tg);
      T0.edges.forEach((E) => raw.push({ t: 'heat', d: 16, level: li, pts: lane(C, li, E, 6, -1) }));
      tg.forEach((x) => { const a = gr.at[x.key]; if (a && G.dist(a.q, x.pt) > 2) raw.push({ t: 'heat', d: 16, level: li, pts: stub(C, a, x.pt, 6) }); });
      if (emit === 'ufh') {
        let nl = 0;
        rooms.forEach((R) => {
          const hr = byRoom.get(R.r.id) || {};
          const sp = (hr.sp || (R.T.wet ? 10 : 15)) / 100;
          const path = (T0.plen[R.r.id] || 0) / 100;
          const len = (hr.Aact || R.area) / sp + 2 * path;
          const n = Math.max(1, Math.ceil(len / 100));
          const ring = insetPoly(R, 18);
          const first = kn + 1;
          kn += n;
          nl += n;
          loops += n;
          loopLen += len;
          add({ t: 'loop', level: li, room: R.r.id, x: r1(R.lp[0]), y: r1(R.lp[1]), pts: ring, inner: insetPoly(R, 18 + Math.min(60, Math.sqrt(R.area) * 9)), len: Math.round(len), n, k0: first, sp: Math.round(sp * 100) });
        });
        hm.loops = nl;
      } else {
        hm.loops = tg.length;
        radPipe += T0.edges.reduce((s, E) => s + E.len, 0) * 2 / 100;
      }
    });
    const lines = mergeLines(raw);
    if (emit === 'ufh') radPipe = 0;
    const kW = Math.round(HL.kW * 10) / 10;
    const LS = lossSum(HL, emit === 'ufh' ? flow : null, src);
    notes.push(emit === 'ufh' ? `Grindinio šildymo žiedas – ne ilgesnis kaip 100 m, vamzdžių žingsnis 10–20 cm pagal patalpos nuostolius, tiekimo temperatūra ${flow}/${flow - Eng.HEAT_DESIGN.dT} °C. Kiekvienam kambariui – termostatas.` : 'Radiatoriai po langais, termostatinės galvos kiekviename radiatoriuje. Galia – pagal patalpos šilumos nuostolius, žemos temperatūros (45/35 °C) šilumos siurbliui.');
    notes.push(`Šilumos nuostoliai pagal EN 12831 (supaprastintai): ${N.fmtN(kW, 1)} kW, kai lauke ${HL.te} °C. Šilumos šaltinis – ${src.size} kW (su karštu vandeniu ir 10 % atsarga).`);
    LS.warn.forEach((w) => notes.push(w.msg));
    return { items: items.concat(lines), sum: { emit, loops, loopLen: Math.round(loopLen), heated: Math.round(heated), manifolds: mans, rads, radPipe: Math.round(radPipe), thermo, kW, loss: LS }, notes };
  }

  /* ================= GENERAVIMAS ================= */
  function hash(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  const sigCache = new WeakMap();
  /** Plano parašas: pasikeitus kambariams, angoms, baldams ar inžinerijos pasirinkimams – pasikeičia. */
  Eng.sig = (p) => {
    const c = sigCache.get(p);
    if (c && c.rev === (p._rev || 0)) return c.sig;
    const s = JSON.stringify([
      p.rooms.map((r) => [r.id, r.type, r.level, r.pts]),
      p.openings.map((o) => [o.id, o.kind, o.level, Math.round(o.x), Math.round(o.y), o.w, o.type, o.hinge, o.flip]),
      p.items.filter((it) => { const ci = N.ITEMS[it.cat]; return ci && !ci.outdoor; }).map((it) => [it.id, it.cat, it.level, Math.round(it.x), Math.round(it.y), it.rot || 0, it.w || 0].concat(it.pf ? [JSON.stringify(it.pf)] : [])), // T78: gamintojų virtuvės konfigūracija (prietaisų vietos)
      p.levels.map((l) => [l.idx, l.height, l.slab]), p.settings, utilities(p),
    ].concat(p.rooms.some((r) => r.kitchen && r.kitchen.pov) ? [p.rooms.map((r) => (r.kitchen && r.kitchen.pov ? r.kitchen.pov : 0))] : [])); // virtuvės taškų perkėlimai (tik jei yra – kitų projektų parašas nesikeičia)
    const sig = hash(s);
    sigCache.set(p, { rev: p._rev || 0, sig });
    return sig;
  };
  /** keep: { user – rankiniai elektros taškai, mods – automatinių taškų pakeitimai } */
  Eng.generate = (p0, keep) => {
    const p = canon(p0); // TK-303: stabili patalpų ir daiktų tvarka
    const C = context(p);
    if (!C.levels.length) return null;
    C.mods = (keep && keep.mods) || null;
    const src = sourceSpot(C);
    const unit = C.U.recup ? ventUnit(C) : null;
    const plumb = genPlumb(C, src);
    const vent = genVent(C, unit, plumb.items);
    C.ventItems = vent.items;
    const heat = genHeat(C);
    const elec = genElec(C, { src, unit, keep, vent: vent.items });
    return {
      v: 1, sig: Eng.sig(p0), usig: Eng.usig(p0), auto: true, edited: !!(keep && ((keep.user || []).length || keep.mods)), mods: (keep && keep.mods) || undefined,
      elec: elec.pts, circuits: elec.circuits, plumb: plumb.items, vent: vent.items, heat: heat.items,
      sum: { elec: { panelRoom: elec.panelRoom, luxCat: elec.luxCat }, plumb: plumb.sum, vent: vent.sum, heat: heat.sum },
      notes: {
        elec: ['Rozetės drėgnose patalpose – IP44, ne arčiau kaip 60 cm nuo dušo ar vonios (HD 60364-7-701 2 zona).', 'Visos rozečių grandinės – per 30 mA nuotėkio relę; skalbimo mašinai, šilumos siurbliui ir elektromobiliui – A tipo.', 'Jungikliai – 110 cm aukštyje spynos pusėje, rozetės – 30 cm, virtuvės darbo zonoje – 110 cm.'].concat(p.items.some((i) => kmOf(i)) ? ['Virtuvės moduliams: kaitlentei, orkaitei ir indaplovei – atskiri galios išvadai; GT – gartraukio, ŠD – šaldytuvo, MB – mikrobangų krosnelės rozetė 200 cm aukštyje.'] : []),
        plumb: plumb.notes, vent: vent.notes, heat: heat.notes,
      },
    };
  };
  /** Sugeneruoti iš naujo, išlaikant rankinius taškus ir automatinių taškų pakeitimus. */
  Eng.regen = (p, fresh) => {
    const o = p.eng && p.eng.v && !fresh ? p.eng : null;
    const keep = o ? { user: (o.elec || []).filter((q) => q.user), mods: o.mods && ((o.mods.removed || []).length || Object.keys(o.mods.set || {}).length) ? o.mods : null } : null;
    return Eng.generate(p, keep);
  };
  /** Įsimename automatinio taško pakeitimą, kad jis išliktų sugeneravus iš naujo. */
  function remember(p, q) {
    if (!p.eng || !q || q.user || !q.key0 || q.k === 'ln' || !Eng.layerOf(p, q.id)) return;
    const m = (p.eng.mods = p.eng.mods || { set: {}, removed: [] });
    m.set = m.set || {};
    const o = {};
    ['x', 'y', 'ang', 'room', 'floor', 'wall', 'z', 'n', 'ip', 't', 'q', 'lm'].forEach((k) => { if (q[k] !== undefined) o[k] = q[k]; });
    m.set[q.key0] = o;
  }
  /** Atitvarų (šiltinimo, konstrukcijos, statybininko sluoksnių) parašas: U vertės, kurias naudoja genHeat (STATYB d). Atskirai nuo Eng.sig,
      kad pakeitus šiltinimą rankiniai inžinerijos taškai nepasentų – perskaičiuojamas tik šildymas. */
  const uCache = new WeakMap();
  Eng.usig = (p) => {
    const c = uCache.get(p);
    if (c && c.rev === (p._rev || 0)) return c.s;
    let E = null; try { E = N.Norms && N.Norms.energy ? N.Norms.energy(p) : null; } catch (e) { E = null; }
    const r3 = (v) => (v == null || !isFinite(+v) ? null : Math.round(+v * 1000) / 1000);
    const s = E ? hash(JSON.stringify([r3(E.uWall), r3(E.uRoof), r3(E.uRoofLow), r3(E.uFloor), r3(E.fF), (p.exterior || {}).foundation || null, p.roof && p.roof.type])) : '';
    uCache.set(p, { rev: p._rev || 0, s });
    return s;
  };
  /** Išsaugotame modelyje šildymas perskaičiuojamas, jei pasikeitė atitvarų U (kiti taškai ir rankiniai pakeitimai lieka). */
  const freshHeat = (p) => {
    const u = Eng.usig(p);
    if (!p.eng || p.eng.usig === u) return p.eng;
    try { const h2 = genHeat(context(canon(p))); p.eng.heat = h2.items; p.eng.sum = p.eng.sum || {}; p.eng.sum.heat = h2.sum; p.eng.notes = p.eng.notes || {}; p.eng.notes.heat = h2.notes; p.eng.usig = u; } catch (e) { console.warn('Šildymo perskaičiavimas nepavyko', e); }
    return p.eng;
  };
  const tCache = new WeakMap();
  function transient(p) {
    const c = tCache.get(p);
    const s = Eng.sig(p) + '|' + Eng.usig(p);
    if (c && c.sig === s) return c.d;
    let d = null;
    try { d = Eng.generate(p); } catch (e) { console.warn('Inžinerijos generavimas nepavyko', e); }
    if (d) d._transient = true;
    tCache.set(p, { sig: s, d });
    return d;
  }
  /** Ką rodyti plane: išsaugotą (net jei pasenusi) arba automatinį pasiūlymą. */
  Eng.view = (p) => (p.eng && p.eng.v ? freshHeat(p) : transient(p));
  /** Ką skaičiuoti sąmatoje: išsaugotą, jei atitinka planą, kitaip – naujai sugeneruotą. */
  Eng.forEstimate = (p) => (p.eng && p.eng.v && p.eng.sig === Eng.sig(p) ? freshHeat(p) : transient(p));
  Eng.stale = (p) => !!(p.eng && p.eng.v && p.eng.sig !== Eng.sig(p));

  /* ================= KIEKIAI SĄMATAI ================= */
  Eng.quantities = (p) => {
    const d = Eng.forEstimate(p);
    if (!d) return null;
    const lines = [];
    const L = (id, qty, name, o = {}) => { if (qty > 0) lines.push(Object.assign({ stage: 'mep', id, qty: +(+qty).toFixed(1), name }, o)); };
    const E = d.elec || [];
    // vartotojo įdėti elektros baldai (katalogas) skaičiuojami kartu
    let uS = 0, uW = 0, uL = 0;
    const uLi = [];
    p.items.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c) return;
      if (c.price === 'ELE-02') uS++;
      else if (c.price === 'ELE-03') uW++;
      else if (c.price === 'ELE-04') { uL++; uLi.push(c); }
    });
    let s1 = uS, s2 = 0, nSock = uS;
    const agg = new Map();
    const put = (pr) => { const k = pr[0] + '|' + pr[1] + '|' + pr[3]; const a = agg.get(k) || { id: pr[0], mult: pr[1], qty: 0, name: pr[3], stage: pr[4] }; a.qty += pr[2]; agg.set(k, a); };
    if (uW) put(['ELE-03', 1, uW, 'Jungikliai']);
    E.forEach((q) => {
      if (q.t === 'panel' || q.t === 'ded') return;
      if (q.t === 'socket') nSock += q.n >= 2 && (q.ip || q.out) ? 2 : q.n || 1;
      const pr = priceOf(q);
      if (pr) return put(pr);
      if (q.t !== 'socket') return;
      // vienas plano simbolis = vienas sąmatos vienetas (anksčiau ×3 / ×4 blokas buvo skaičiuojamas kaip kelios rozetės)
      if ((q.n || 1) === 1) s1++;
      else if (q.n === 2) s2++;
      else put(['ELE-02', 0.75 * q.n, 1, `Rozetės: blokai po ${q.n} lizdus`]);
    });
    uLi.forEach((c) => put(['ELE-04', c.mult || 1, 1, (c.mult || 1) === 1 ? 'Šviestuvai' : 'Šviestuvai: ' + c.name.toLowerCase(), 'interior']));
    const sw = E.filter((q) => SWT.has(q.t)).length + uW;
    const lights = E.filter((q) => LIGHTT.has(q.t)).length + uL;
    const dedN = E.filter((q) => q.t === 'ded').length;
    L('ELE-02', s1, 'Rozetės viengubos');
    L('ELE-02', s2, 'Rozetės dvigubos', { mult: 1.5 });
    const all = [...agg.values()];
    all.filter((a) => !a.stage).forEach((a) => L(a.id, a.qty, a.name, { mult: a.mult }));
    L('ELE-47', dedN, 'Galios išvadai prietaisams (kaitlentė, orkaitė, SM ir kt.)');
    L('ELE-48', E.filter((q) => !['panel', 'smoke', 'smokeco'].includes(q.t)).length + uS + uW + uL, 'Elektros taškų montavimas (dėžutės, gofra, frezavimas)');
    const cab = {};
    (d.circuits || []).forEach((c) => (cab[c.cab] = (cab[c.cab] || 0) + (c.len || 0)));
    Object.keys(cab).forEach((k) => CABLE[k] && L(CABLE[k].id, Math.round(cab[k]), CABLE[k].name + ' (su montavimu)'));
    // silpnos srovės: kabelis nuo skydo / tinklo spintos iki kiekvieno lizdo
    const panel = E.find((q) => q.t === 'panel');
    const lv = E.filter((q) => ['data', 'tv', 'bell', 'intercom', 'alarm'].includes(q.t));
    if (lv.length) {
      const hz = (q) => (N.getLevel(p, q.level) ? N.levelZ(p, q.level) : 0);
      const m = lv.reduce((s, q) => s + (panel ? Math.abs(q.x - panel.x) + Math.abs(q.y - panel.y) + Math.abs(hz(q) - hz(panel)) + 450 : 1200), 0);
      L('ELE-66', Math.round((m * 1.15) / 100), 'Silpnų srovių kabeliai (Cat6, TV, signalizacija)');
      if (lv.some((q) => q.t === 'data' || q.t === 'tv') && !p.items.some((it) => it.cat === 'net-rack')) L('ELE-21', 1, 'Tinklo (multimedijos) spinta');
      if (lv.some((q) => q.t === 'alarm')) L('ELE-67', 1, 'Apsaugos signalizacijos centralė su klaviatūra');
    }
    const nc = (d.circuits || []).length;
    L('ELE-44', nc, 'Automatiniai jungikliai (grandinės)');
    const B = Eng.board(p, d);
    L('ELE-45', B ? B.groups.length : 0, 'Nuotėkio srovės relės 30 mA');
    if (panel) L('ELE-46', 1, 'Elektros skydas, įžeminimas, viršįtampių apsauga');
    // vandentiekis ir nuotekos
    const P = (d.plumb || []).filter((q) => q.k === 'ln');
    const len = (f) => P.filter(f).reduce((s, l) => s + (l.len || polyLen(l.pts)), 0) / 100;
    const ps = (d.sum && d.sum.plumb) || {};
    L('INZ-60', len((l) => (l.t === 'cold' || l.t === 'hot') && l.d === 16), 'PEX 16 vandentiekio vamzdžiai su izoliacija');
    L('INZ-61', len((l) => (l.t === 'cold' || l.t === 'hot') && l.d === 20) + (ps.riserV || 0) / 100, 'PEX 20 magistralės ir stovai');
    L('INZ-62', len((l) => l.t === 'sewer' && l.d === 50), 'Nuotekų vamzdžiai Ø50');
    L('INZ-63', len((l) => l.t === 'sewer' && l.d === 110) + (ps.stackV || 0) / 100, 'Nuotekų vamzdžiai Ø110 ir stovas');
    if (ps.fixtures) {
      L('INZ-64', 1, 'Vandens įvadas, skaitiklis ir kolektorius');
      L('INZ-65', ps.fixtures, 'Vandens ir nuotekų taškai prietaisams');
      L('INZ-66', ps.stacks || 1, 'Stovo vėdinimo išvadas per stogą');
    }
    if (ps.tap) L('INZ-67', 1, 'Lauko neužšąlantis čiaupas');
    if (ps.pump) L('INZ-68', 1, 'Nuotekų perpumpavimo stotelė');
    // vėdinimas
    const vs = (d.sum && d.sum.vent) || {};
    const V = (d.vent || []).filter((q) => q.k === 'ln');
    const vlen = (f) => V.filter(f).reduce((s, l) => s + (l.len || polyLen(l.pts)), 0) / 100;
    if (vs.recup) {
      L('INZ-70', 1, `Rekuperatorius su automatika (≥ ${vs.unitSize || 250} m³/h)`, { mult: (vs.unitSize || 250) <= 300 ? 1 : (vs.unitSize || 250) <= 400 ? 1.2 : 1.45 });
      // skersmenys parinkti pagal greitį (vėdinimo balansas): Ø160 ir didesni – INZ-71, Ø100–125 – INZ-72
      const big = V.some((l) => l.d > 160);
      L('INZ-71', vlen((l) => (l.t === 'sup' || l.t === 'ext' || l.t === 'fresh' || l.t === 'exh') && l.d >= 160) + (vs.shaftV || 0) / 100, big ? 'Ortakiai Ø160–200 su izoliacija' : 'Ortakiai Ø160 su izoliacija');
      L('INZ-72', vlen((l) => (l.t === 'sup' || l.t === 'ext') && l.d < 160), 'Ortakiai Ø100–125');
      L('INZ-73', vs.diffusers || 0, 'Difuzoriai su reguliavimo vožtuvais');
      L('INZ-74', 1, 'Lauko grotelės, paskirstymo dėžės, triukšmo slopintuvai');
    } else {
      L('INZ-75', (vs.shaftV || 0) / 100, 'Natūralios ventiliacijos kanalai');
      L('INZ-76', vs.inlets || 0, 'Tiekimo vožtuvai languose');
    }
    // šildymas (grindinio šildymo vamzdžiai m² – sąmatoje pagal kambarius, GRI-02)
    const hs = (d.sum && d.sum.heat) || {};
    if (hs.emit === 'air') {
      // oras–oras: šildymo prietaisai įskaičiuoti šilumos šaltinio eilutėje
    } else if (hs.emit === 'rad') {
      L('INZ-21', hs.rads || 0, 'Radiatoriai su termostatinėmis galvomis');
      L('INZ-60', hs.radPipe || 0, 'PEX 16 radiatorių vamzdžiai');
      L('INZ-77', hs.manifolds || 0, 'Radiatorių kolektorius', { mult: 0.6 });
    } else {
      L('INZ-77', hs.manifolds || 0, 'Grindinio šildymo kolektoriai su siurblio grupe');
      L('INZ-78', hs.thermo || 0, 'Kambarių termostatai su pavaromis');
    }
    // pagal šilumos nuostolius: tankesnis grindinio šildymo žingsnis, papildomi radiatoriai, didesnis šilumos siurblys
    const LS = hs.loss;
    if (LS) {
      if (hs.emit === 'ufh') {
        const ext10 = LS.rooms.filter((r) => r.sp === 10).reduce((s2, r) => s2 + (r.Aact || r.A) * (1 / 0.1 - 1 / 0.15), 0);
        L('INZ-85', ext10, 'Grindinio šildymo vamzdis – tankesnis žingsnis 10 cm (priedas)');
        L('INZ-21', LS.extraRads || 0, 'Papildomi radiatoriai (grindys nepadengia nuostolių)');
      }
      const HSd = N.HEATING[utilities(p).heat] || {};
      if (HSd.ambient && !HSd.noFloor && LS.src && LS.src.extra > 0) L('INZ-86', LS.src.extra, `Šilumos siurblio galios priedas (${LS.src.size} kW vietoj ${Eng.HEAT_DESIGN.hpBase} kW)`);
    }
    all.filter((a) => a.stage).forEach((a) => L(a.id, a.qty, a.name, { mult: a.mult, stage: a.stage }));
    // lauko tinklų tranšėjos (sklypas)
    const TR = Eng.trenches(p, d);
    if (TR && TR.routes.length) {
      L('APL-ZEM-01', TR.V, 'Lauko tinklų tranšėjų kasimas ir grunto išvežimas'); // B8: tranšėjų kodo lape nėra; PAM-04 – tik rūsio iškasa
      L('INZ-84', TR.sand, 'Smėlio pagrindas ir apsauginis sluoksnis tranšėjose');
      L('PAR-06', TR.back, 'Tranšėjų užpylimas gruntu ir sutankinimas');
      L('INZ-80', TR.len.water, 'Lauko vandentiekis PE Ø32 su signaline juosta');
      L('INZ-81', TR.len.sewer, 'Lauko nuotekų vamzdynas PVC Ø160');
      L('INZ-82', TR.wells, 'Nuotekų apžiūros šuliniai Ø400');
      L('ELE-70', TR.len.elec, 'Įvado kabelis apsauginiame vamzdyje');
      L('INZ-83', TR.len.gas, 'Lauko dujotiekis PE Ø32');
    }
    return { lines, lights, sockets: nSock, switches: sw, circuits: nc, emit: hs.emit || 'ufh', data: d, trenches: TR };
  };

  /* ================= REDAGAVIMAS ================= */
  const ARR = ['elec', 'plumb', 'vent', 'heat'];
  Eng.find = (p, id) => {
    if (!p.eng) return null;
    for (const k of ARR) { const q = (p.eng[k] || []).find((x) => x.id === id); if (q) return q; }
    return null;
  };
  Eng.layerOf = (p, id) => { if (!p.eng) return null; for (const k of ARR) if ((p.eng[k] || []).some((x) => x.id === id)) return k; return null; };
  Eng.remove = (p, id) => {
    if (!p.eng) return;
    const q0 = Eng.find(p, id);
    if (q0 && !q0.user && q0.key0) {
      const m = (p.eng.mods = p.eng.mods || { set: {}, removed: [] });
      m.removed = (m.removed || []).concat(q0.key0);
      if (m.set) delete m.set[q0.key0];
    }
    ARR.forEach((k) => (p.eng[k] = (p.eng[k] || []).filter((x) => x.id !== id)));
    (p.eng.elec || []).forEach((q) => { if (q.ctrl) q.ctrl = q.ctrl.filter((x) => x !== id); });
    (p.eng.circuits || []).forEach((c) => (c.pts = c.pts.filter((x) => x !== id)));
    p.eng.circuits = (p.eng.circuits || []).filter((c) => c.pts.length || (c.extra && c.extra.length));
    const vs = p.eng.sum && p.eng.sum.vent;
    if (vs && vs.recup) vs.diffusers = (p.eng.vent || []).filter((q) => q.k === 'pt' && (q.t === 'sup' || q.t === 'ext')).length; // STATYB c: tik taškai (ne ortakių atkarpos), kaip generate
    const ps = p.eng.sum && p.eng.sum.plumb;
    if (ps) ps.fixtures = (p.eng.plumb || []).filter((q) => q.t === 'fix' && q.ft !== 'tap').reduce((s, f) => s + (f.n || 1), 0);
    p.eng.edited = true;
  };
  const WALLT = new Set(['socket', 'switch', 'switch2', 'switchd', 'dimmer', 'pir', 'lwall', 'strip', 's400', 'data', 'tv', 'intercom', 'alarm', 'thermo', 'ded', 'panel', 'light-out', 'inlet', 'rad', 'hman', 'wman']);
  /** Taško tempimas: sieniniai taškai prilimpa prie artimiausios sienos vidinio paviršiaus. */
  Eng.dragTo = (p, drag, w, free) => {
    const q = Eng.find(p, drag.id);
    if (!q) return;
    const tgt = [drag.orig[0] + w[0] - drag.start[0], drag.orig[1] + w[1] - drag.start[1]];
    if (WALLT.has(q.t) && !q.floor && !q.out && !free) {
      const g = N.levelGeom(p, q.level);
      const r = roomAt(p, q.level, tgt) || (q.room && p.rooms.find((x) => x.id === q.room));
      if (r) {
        const edges = roomEdges(p, g, r);
        let best = null;
        edges.forEach((e) => { const pr = G.proj(e.a, e.b, tgt); if (!best || pr.d < best.d) best = { e, s: N.clamp(pr.t * e.len, 10, e.len - 10), d: pr.d }; });
        if (best && best.d < 120) {
          const xy = ePt(best.e, best.s, q.t === 'rad' ? 6 : 4);
          q.x = r1(xy[0]); q.y = r1(xy[1]); q.ang = eAng(best.e); q.room = r.id; q.floor = false;
          p.eng.edited = true;
          remember(p, q);
          return;
        }
      }
    }
    q.x = r1(tgt[0]); q.y = r1(tgt[1]);
    if (WALLT.has(q.t) && !q.out && (q.t === 'socket' || q.t === 'ded')) { q.floor = true; q.ang = 0; }
    if (!q.out) { const r = roomAt(p, q.level, tgt); if (r) q.room = r.id; }
    p.eng.edited = true;
    remember(p, q);
  };

  /* ---------- Rankinis simbolių įdėjimas ---------- */
  const userLights = (p) => p.items.filter((it) => (N.ITEMS[it.cat] || {}).price === 'ELE-04').map((it) => ({ id: it.id, x: it.x, y: it.y, level: it.level, t: 'light' }));
  /** Kur atsidurs simbolis: sieniniai prilimpa prie sienos, lauko – prie išorinės sienos lauko pusės. */
  Eng.snapPlace = (p, li, w, k, free) => {
    const S = SYMK[k];
    if (!S) return null;
    const r = roomAt(p, li, w);
    if (S.at === 'out') return r ? { err: 'Sodo šviestuvą dėkite lauke, ne pastato viduje.' } : { x: r1(w[0]), y: r1(w[1]), ang: 0, out: true, room: null };
    const g = N.levelGeom(p, li);
    if (S.at === 'ext') {
      let best = null;
      indoor(p, li).forEach((rr) => roomEdges(p, g, rr).filter((e) => e.ext).forEach((e) => {
        const pr = G.proj(e.a, e.b, w);
        if (!best || pr.d < best.d) best = { e, r: rr, s: N.clamp(pr.t * e.len, 15, e.len - 15), d: pr.d };
      }));
      if (!best || best.d > 160) return { err: 'Spustelėkite prie išorinės sienos.' };
      const xy = ePt(best.e, best.s, -best.e.t - 6);
      return { x: r1(xy[0]), y: r1(xy[1]), ang: (eAng(best.e) + 180) % 360, room: best.r.id, wall: true, out: true };
    }
    if (!r) return { err: 'Spustelėkite kambario viduje.' };
    if (S.at === 'ceil') return { x: r1(w[0]), y: r1(w[1]), ang: 0, room: r.id };
    if (S.at === 'floor' || free) return { x: r1(w[0]), y: r1(w[1]), ang: 0, room: r.id, floor: S.at === 'floor' || undefined };
    let best = null;
    roomEdges(p, g, r).forEach((e) => { const pr = G.proj(e.a, e.b, w); if (!best || pr.d < best.d) best = { e, s: N.clamp(pr.t * e.len, 10, e.len - 10), d: pr.d }; });
    if (!best) return { err: 'Čia padėti negalima.' };
    const xy = ePt(best.e, best.s, 4);
    return { x: r1(xy[0]), y: r1(xy[1]), ang: eAng(best.e), room: r.id, wall: true };
  };
  const CTPL = {
    light: (li) => ({ name: 'Apšvietimas – ' + N.levelName(li), kind: 'light', a: 10, cab: '3x1.5', ph: 1, rcd: true }),
    outl: () => ({ name: 'Lauko apšvietimas', kind: 'light', a: 10, cab: '3x1.5', ph: 1, rcd: true }),
    kitchen: (li) => ({ name: 'Virtuvės rozetės – ' + N.levelName(li), kind: 'socket', a: 16, cab: '3x2.5', ph: 1, rcd: true }),
    wet: (li) => ({ name: 'Drėgnų patalpų rozetės (IP44) – ' + N.levelName(li), kind: 'socket', a: 16, cab: '3x2.5', ph: 1, rcd: true }),
    gen: (li) => ({ name: 'Rozetės – ' + N.levelName(li), kind: 'socket', a: 16, cab: '3x2.5', ph: 1, rcd: true }),
    out: () => ({ name: 'Lauko rozetės (IP44)', kind: 'socket', a: 16, cab: '3x2.5', ph: 1, rcd: true }),
  };
  const grpOf = (c) => c.grp || (c.kind === 'light' ? (/^Lauko/.test(c.name) ? 'outl' : 'light') : c.kind === 'socket' ? (/^Virtuvės/.test(c.name) ? 'kitchen' : /^Drėgnų/.test(c.name) ? 'wet' : /^Lauko/.test(c.name) ? 'out' : 'gen') : 'ded');
  Eng.grpOf = grpOf;
  /** Rankinį tašką prijungiame prie artimiausios to paties tipo grandinės (perpildytą – nauja grandinė). */
  function attach(p, q) {
    const d = p.eng;
    d.circuits = d.circuits || [];
    if (LVT.has(q.t)) return;
    const byId = new Map(d.elec.map((x) => [x.id, x]));
    const panel = d.elec.find((x) => x.t === 'panel');
    const nextN = () => d.circuits.reduce((m, c) => Math.max(m, c.n), 0) + 1;
    if (q.t === 's400' || q.t === 'ded') {
      const D = q.t === 's400' ? { name: 'Trifazė rozetė 400 V', a: 16, cab: '5x2.5', ph: 3 } : DED[q.key] || DED.oven;
      const c = { id: uid('c'), n: nextN(), name: D.name, kind: 'ded', grp: 'ded', level: q.level, key: q.key || 's400', a: D.a, cab: D.cab, ph: D.ph, rcd: true, rcdA: !!D.rcdA, pts: [q.id] };
      d.circuits.push(c); q.c = c.n; c.len = cLen(p, c, byId, panel);
      return;
    }
    const grp = LIGHTT.has(q.t) || SWT.has(q.t) ? (q.t === 'light-out' || q.t === 'bollard' ? 'outl' : 'light') : q.t === 'socket' ? q.grp || 'gen' : null;
    if (!grp) return;
    const lvOf = (c) => (c.level != null ? c.level : (byId.get(c.pts[0]) || {}).level);
    const outdoorG = grp === 'outl' || grp === 'out';
    let best = null;
    d.circuits.forEach((c) => {
      if (grpOf(c) !== grp || (!outdoorG && lvOf(c) !== q.level)) return;
      const ds = c.pts.map((id) => byId.get(id)).filter((x) => x && x.id !== q.id).map((x) => G.dist([x.x, x.y], [q.x, q.y]));
      const dd = ds.length ? Math.min(...ds) : 1e9;
      const cap = grp === 'light' || grp === 'outl' ? c.pts.filter((id) => LIGHTT.has((byId.get(id) || {}).t)).length + (c.extra || []).length < 12 : c.pts.length < (grp === 'kitchen' ? 4 : 8);
      if (cap && (!best || dd < best.dd)) best = { c, dd };
    });
    let c = best && best.c;
    if (!c) {
      c = Object.assign({ id: uid('c'), n: nextN(), grp, level: outdoorG ? undefined : q.level, pts: [] }, CTPL[grp](q.level));
      const same = d.circuits.filter((x) => x.name === c.name || x.name.indexOf(c.name + ' (') === 0).length;
      if (same) c.name += ' (' + (same + 1) + ')';
      d.circuits.push(c);
    }
    c.pts.push(q.id);
    q.c = c.n;
    c.len = cLen(p, c, byId, panel);
  }
  /** Įdėti pasirinktą simbolį spustelėtoje vietoje (įrankis lieka aktyvus, Esc – baigti). */
  Eng.placeAt = (app, w, free) => {
    const p = app.p, li = app.level, k = app.engPlace, S = SYMK[k];
    if (!S) return false;
    const pos = Eng.snapPlace(p, li, w, k, free);
    if (!pos || pos.err) { app.toast(pos ? pos.err : 'Čia padėti negalima.'); return false; }
    if (!p.eng || !p.eng.v) {
      const g = Eng.generate(p);
      if (!g) { app.toast('Pirmiausia nubraižykite kambarius.'); return false; }
      p.eng = g;
    }
    const q = Object.assign({ id: uid('e'), k: 'pt', level: li, user: true }, S.o, pos);
    if (S.o.ctrl) q.ctrl = [];
    const r = p.rooms.find((x) => x.id === q.room);
    const wet = !!(r && !q.out && RT(r).wet);
    if (q.t === 'socket') {
      q.grp = q.out ? 'out' : wet ? 'wet' : r && r.type === 'kitchen' && q.z >= 90 ? 'kitchen' : 'gen';
      if (wet) q.ip = true;
    }
    if (LIGHTT.has(q.t) && wet) q.ip = true;
    p.eng.elec.push(q);
    wireUser(p.eng.elec, userLights(p));
    attach(p, q);
    p.eng.edited = true;
    app.commit();
    return true;
  };
  /** Perskirstyti visas grandines iš naujo (pagal dabartinius taškus). */
  Eng.recircuit = (p) => {
    if (!p.eng || !p.eng.v) return;
    const C = context(p);
    const pts = p.eng.elec || [];
    pts.forEach((q) => delete q.c);
    p.eng.circuits = makeCircuits(C, pts, pts.find((q) => q.t === 'panel'), userLights(p));
    p.eng.edited = true;
  };

  /** „Pataisyti“ apšvietimą: pirmiausia didinamas lubinių šviestuvų srautas (iki 4000 lm), tada pridedami šviestuvai toliausiose vietose, kol patalpa atitinka normą ir 4 m taisyklę. */
  /** Patalpos apšvietimo taisymas (bendras „Pataisyti“ ir automatinio generavimo): lubinių šviestuvų srautas didinamas iki 4000 lm,
   *  tada pridedami šviestuvai toliausiose vietose, kol patalpa atitinka normą ir 4 m taisyklę. d – inžinerijos duomenys (elec, sum, vent);
   *  o.mk(q) – naujo šviestuvo įtraukimas, o.raise(q) – po srauto padidinimo. Grąžina { added, raised, ok }. */
  function luxRoomFix(p, d, r, o = {}) {
    const X = Eng.LUX, li = r.level, roomId = r.id;
    // E4 (S3): tik šios patalpos apšvieta (buvo Eng.lux visoms patalpoms ir find) – rezultatas tas pats
    const cur = () => { if (!p.levels.some((l) => l.idx === li)) return undefined; const r0 = indoor(p, li).find((q) => q.id === roomId); return (r0 && luxOne(p, d, li, r0)) || undefined; };
    let st = cur();
    if (!st || st.ok) return st ? { added: 0, raised: 0, ok: true } : null;
    const L1 = () => d.elec.filter((q) => q.level === li && q.room === roomId && q.t === 'light' && !q.out);
    const relm = () => {
      // vienodas lubinių šviestuvų srautas, kad būtų pasiekta norma (ne daugiau kaip 4000 lm)
      const ls = L1();
      const sumE = (d.sum = d.sum || {}), se = (sumE.elec = sumE.elec || {}), cat = (se.luxCat = se.luxCat || {});
      const nCat = itemsIn(p, r).filter((it) => (N.ITEMS[it.cat] || {}).price === 'ELE-04' && it.cat !== 'pendant').length;
      if (!ls.length && !nCat) return 0;
      const s0 = cur(), other = s0.flux - ls.reduce((s2, q) => s2 + lmOf(q), 0) - nCat * (cat[roomId] || X.lm.light);
      const v = Math.min(X.lmMax, lmStep(Math.max(0, s0.need - other) / (ls.length + nCat)));
      let n = 0;
      ls.forEach((q) => { if (lmOf(q) < v) { q.lm = v; n++; if (o.raise) o.raise(q); } });
      if (nCat && (cat[roomId] || X.lm.light) < v) { cat[roomId] = v; n += nCat; }
      return n;
    };
    let raised = relm(), added = 0;
    st = cur();
    const vent = (d.vent || []).filter((v) => v.level === li && v.k !== 'ln' && (v.t === 'sup' || v.t === 'ext'));
    const det = d.elec.filter((q) => q.level === li && (q.t === 'smoke' || q.t === 'smokeco'));
    const wet = !!RT(r).wet;
    // E12: labai didelis kambarys (gaubiantis stačiakampis > 300 m², virš kambario ir garažo ribų) – šviestuvų vietų paieška neatliekama
    // (lieka srauto didinimas), kitaip keli milžiniški kambariai kiekvieną žingsnį (ir normų patarimus) užkabintų sekundėms
    const bbR = G.bbox(r.pts), maxAdd = bbR.w * bbR.h > 300e4 ? 0 : 8;
    while (st && !st.ok && added < maxAdd) {
      // nauja vieta – ta, kuri labiausiai sumažina didžiausią atstumą iki artimiausio šviestuvo (tolygus išdėstymas);
      // ne arčiau 40 cm nuo difuzorių, 55 cm nuo detektorių, 80 cm nuo sienų ašių ir 60 cm nuo esamų šviestuvų
      const bb = G.bbox(r.pts);
      const lp = d.elec.filter((q) => q.level === li && q.room === roomId && LUXT.has(q.t)).map((q) => [q.x, q.y]).concat(itemsIn(p, r).filter((it) => (N.ITEMS[it.cat] || {}).price === 'ELE-04').map((it) => [it.x, it.y]));
      const wd = (pt) => Math.min(...r.pts.map((v, i) => G.proj(v, r.pts[(i + 1) % r.pts.length], pt).d));
      const samp = [];
      // E1 (kritikas, T-užstrigimas): labai didelėje patalpoje (pvz. 50 × 40 m) tinklelis retinamas, kad paieška neužkabintų programos;
      // iki ~190 m² (vertinimo taškai) ir ~135 m² (kandidatai) žingsnis nepakitęs – rezultatas toks pat kaip anksčiau
      const ar = Math.max(1, bb.w * bb.h), big = ar > 100e4; // E12: > 100 m² (šablonuose didžiausias ~84 m²) – ≤ ~500 taškų / kandidatų, kitaip 100–250 m² kambarys stabdo kiekvieną žingsnį
      const stS = Math.max(40 * Math.max(1, Math.sqrt(ar / 1600 / 1200)), big ? Math.sqrt(ar / 500) : 0), stP = Math.max(30 * Math.max(1, Math.sqrt(ar / 900 / 1500)), big ? Math.sqrt(ar / 500) : 0);
      for (let x = bb.x0 + 20; x < bb.x1; x += stS) for (let y = bb.y0 + 20; y < bb.y1; y += stS) if (G.inPoly([x, y], r.pts)) samp.push([x, y, lp.length ? Math.min(...lp.map((v) => Math.hypot(v[0] - x, v[1] - y))) : 1e9]);
      // pirmiausia griežti atstumai (80 cm nuo sienų ašių, 60 cm tarp šviestuvų), nepavykus – sušvelninti (50 / 40 cm)
      const pick = (wMin, gMin) => {
        let best = null;
        for (let x = bb.x0 + 15; x < bb.x1; x += stP) for (let y = bb.y0 + 15; y < bb.y1; y += stP) {
          const pt = [x, y];
          if (!G.inPoly(pt, r.pts) || wd(pt) < wMin) continue;
          if (vent.some((v) => G.dist(pt, [v.x, v.y]) < 40) || det.some((q) => G.dist(pt, [q.x, q.y]) < 55)) continue;
          const dd = lp.length ? Math.min(...lp.map((v) => G.dist(v, pt))) : 1e9;
          if (dd < gMin) continue;
          let worst = 0, cut = false;
          // E4 (S3): ribojimas – worst tik didėja, o likusi įvertinimo dalis ≥ −402, todėl kai Math.round(worst / 20) · 1e4 − 402 > best.sc,
          // vieta laimėti nebegali (rezultatas tas pats, tik be nereikalingų atstumų)
          const lim = best ? best.sc + 402 : Infinity;
          for (const sm of samp) { const m = Math.min(sm[2], Math.hypot(sm[0] - x, sm[1] - y)); if (m > worst) { worst = m; if (Math.round(worst / 20) * 1e4 > lim) { cut = true; break; } } }
          if (cut) continue;
          // pirmiausia – mažiausias didžiausias atstumas (20 cm tikslumu), tada – kuo toliau nuo esamų šviestuvų ir sienų
          const sc = Math.round(worst / 20) * 1e4 - Math.min(dd, 400) - 0.01 * Math.min(wd(pt), 200);
          if (!best || sc < best.sc) best = { pt, dd, sc };
        }
        return best;
      };
      const best = pick(80, 60) || pick(50, 40);
      if (!best) break;
      const q = { id: uid('e'), k: 'pt', t: 'light', level: li, x: r1(best.pt[0]), y: r1(best.pt[1]), room: roomId, lm: X.lmAdd };
      if (wet) q.ip = true;
      d.elec.push(q);
      if (o.mk) o.mk(q);
      added++;
      raised += relm();
      st = cur();
    }
    return { added, raised, ok: !!(st && st.ok) };
  }
  Eng.fixLux = (p, roomId) => {
    const r = p.rooms.find((x) => x.id === roomId);
    if (!r) return null;
    if (!p.eng || !p.eng.v) { const g = Eng.generate(p); if (!g) return null; p.eng = g; }
    const d = p.eng;
    const res = luxRoomFix(p, d, r, {
      raise: (q) => remember(p, q),
      mk: (q) => { q.user = true; wireUser(d.elec, userLights(p)); attach(p, q); },
    });
    if (!res) return null;
    if (res.added || res.raised) d.edited = true;
    return res;
  };

  /* ================= BRAIŽYMAS ================= */
  const TNAME = {
    socket: 'Rozetė', switch: 'Jungiklis', switch2: 'Perjungiamas jungiklis', switchd: 'Dvigubas jungiklis', dimmer: 'Šviesos reguliatorius', pir: 'Judesio jutiklis', light: 'Lubinis šviestuvas', pendant: 'Pakabinamas šviestuvas', 'light-out': 'Lauko sieninis šviestuvas', spot: 'Įleidžiamas taškinis šviestuvas', strip: 'LED juosta', lwall: 'Sieninis šviestuvas', bollard: 'Sodo stulpelinis šviestuvas', panel: 'Elektros skydas', ded: 'Galios išvadas', s400: 'Trifazė rozetė 400 V',
    data: 'Duomenų lizdas RJ45', tv: 'TV lizdas', bell: 'Durų skambutis', intercom: 'Vaizdo telefonspynė', alarm: 'Signalizacijos jutiklis', smoke: 'Dūmų detektorius', smokeco: 'Dūmų ir CO detektorius', thermo: 'Kambario termostatas', speaker: 'Lubinis garsiakalbis',
    fix: 'Vandens taškas', wman: 'Vandens įvadas ir kolektorius', dhw: 'Karšto vandens talpykla', stack: 'Nuotekų stovas Ø110', riser: 'Vandentiekio stovas', inlet: 'Įvadas', 'sewer-out': 'Nuotekų išvadas', pump: 'Perpumpavimo stotelė',
    unit: 'Rekuperatorius', sup: 'Tiekimo difuzorius', ext: 'Šalinimo difuzorius', shaft: 'Ventiliacijos kanalas', vshaft: 'Ortakių šachta', airin: 'Lauko oro paėmimas', airout: 'Oro išmetimas',
    hman: 'Šildymo kolektorius', loop: 'Grindinio šildymo žiedas', rad: 'Radiatorius',
  };
  Eng.TNAME = TNAME;
  const LINECOL = { cold: COL.cold, hot: COL.hot, sewer: COL.sewer, sup: COL.sup, ext: COL.ext, fresh: COL.sup, exh: COL.ext, heat: COL.heat };

  /** 3D trasų derinimo apėjimai plane: ortakio linijos id → suderintos XY polilinijos (be vertikalių; apvadai žemyn plane nesimato).
   *  null – suderinta geometrija šiam modelio variantui dar neskaičiuota. */
  function routedXY(p, d) {
    const ck = d && mepCache.get(d);
    if (!ck || ck.rev !== (p._rev || 0) || ck.slab !== (p.exterior || {}).slabType) return null;
    if (ck.xy) return ck.xy;
    const m = new Map();
    ck.v.segs.forEach((sg) => {
      if (!sg.duct || sg.conn || sg.vert || sg.shaft || !sg.id) return;
      const a = [sg.a[0], sg.a[1]], b = [sg.b[0], sg.b[1]];
      if (G.dist(a, b) < 0.3) return;
      if (!m.has(sg.id)) m.set(sg.id, [[a]]);
      const L = m.get(sg.id), cur = L[L.length - 1], last = cur[cur.length - 1];
      if (G.dist(last, a) > 0.5) L.push([a, b]); else cur.push(b);
    });
    ck.xy = m;
    return m;
  }
  Eng.routedXY = routedXY;
  Eng.drawSVG = (p, li, layers, o = {}) => {
    const d = o.data || Eng.view(p);
    if (!d) return '';
    layers = layers || { elec: true, plumb: true, vent: true, heat: true };
    const s = o.scale || 0.5;
    const px = (v) => +(v / s).toFixed(2);
    const R = Math.max(12, 9.5 / s);
    const fz = Math.max(10, 12 / s);
    const live = !!o.interactive && !d._transient;
    const sel = o.sel && o.sel.kind === 'eng' ? o.sel.id : null;
    const halo = `stroke="#fff" stroke-width="${px(3)}" paint-order="stroke" stroke-linejoin="round"`;
    const f1 = (v) => (+v).toFixed(1);
    const txt = (x, y, t, col = COL.ink, size = fz, anchor = 'middle', w = 600) => `<text x="${f1(x)}" y="${f1(y)}" font-size="${f1(size)}" font-family="Inter,Arial,sans-serif" font-weight="${w}" fill="${col}" text-anchor="${anchor}" dominant-baseline="central" ${halo}>${esc(t)}</text>`;
    const pl = (pts, col, w, dash) => `<polyline points="${pts.map((q) => f1(q[0]) + ',' + f1(q[1])).join(' ')}" fill="none" stroke="${col}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
    const grp = (q, inner, rot = true) => {
      const a = live ? ` data-k="e" data-id="${q.id}" style="cursor:move"` : '';
      const hl = q.id === sel ? `<circle r="${f1(R * 1.8)}" fill="rgba(35,64,255,.14)" stroke="#2340ff" stroke-width="${px(1.6)}"/>` : '';
      const hit = live ? `<circle r="${f1(R * 1.3)}" fill="transparent"/>` : '';
      return `<g transform="translate(${q.x} ${q.y})${rot && q.ang ? ` rotate(${q.ang})` : ''}"${a}>${hit}${hl}${inner}</g>`;
    };
    const away = (q, k) => { const a = ((q.ang || 0) * Math.PI) / 180; return [q.x + Math.cos(a) * k, q.y + Math.sin(a) * k]; };
    const on = (arr) => (arr || []).filter((q) => q.level === li);
    const sw = px(1.5);
    const showC = o.circuits || s > 0.7;
    if (o.icon) return drawPt(o.icon, true, true);
    let out = `<g class="engov" style="pointer-events:${live ? 'auto' : 'none'}"${d._transient && o.interactive ? ' opacity=".8"' : ''}>`;

    /* šildymas */
    if (layers.heat) {
      const H = on(d.heat);
      H.filter((q) => q.t === 'loop').forEach((q) => {
        if (q.pts) out += `<polygon points="${q.pts.map((v) => v.join(',')).join(' ')}" fill="rgba(232,113,10,.05)" stroke="${COL.heat}" stroke-width="${px(1.1)}" stroke-dasharray="${px(7)} ${px(4)}"/>`;
        if (q.inner) out += `<polygon points="${q.inner.map((v) => v.join(',')).join(' ')}" fill="none" stroke="${COL.heat}" stroke-width="${px(0.9)}" stroke-dasharray="${px(7)} ${px(4)}" opacity=".7"/>`;
        out += txt(q.x, q.y + fz * 1.9, (q.n > 1 ? `K${q.k0}–K${q.k0 + q.n - 1}` : `K${q.k0}`) + ` · ${q.len} m`, COL.heat, fz * 0.82);
      });
      H.filter((q) => q.k === 'ln').forEach((l) => (out += pl(l.pts, COL.heat, px(1.6))));
      H.filter((q) => q.t === 'rad').forEach((q) => {
        out += grp(q, `<rect x="0" y="${-q.len / 2}" width="${f1(Math.max(8, R * 0.7))}" height="${q.len}" fill="#fde3cc" stroke="${COL.heat}" stroke-width="${sw}"/>`);
        const t = away(q, R * 1.8);
        out += txt(t[0], t[1], `${q.len} cm`, COL.heat, fz * 0.75);
      });
      H.filter((q) => q.t === 'hman').forEach((q) => {
        out += grp(q, `<rect x="${f1(-R * 0.2)}" y="${f1(-R * 1.4)}" width="${f1(R * 1.3)}" height="${f1(R * 2.8)}" rx="${f1(R * 0.15)}" fill="${COL.heat}"/>`);
        const t = away(q, R * 0.45);
        out += txt(t[0], t[1], 'ŠK', '#fff', fz * 0.8, 'middle', 700).replace(halo, '');
        const t2 = away(q, R * 2.6);
        out += txt(t2[0], t2[1], `${q.loops || 0} ${q.emit === 'rad' ? 'rad.' : 'žied.'}`, COL.heat, fz * 0.75);
      });
    }
    /* vanduo ir kanalizacija */
    if (layers.plumb) {
      const P = on(d.plumb);
      P.filter((q) => q.k === 'ln').sort((a, b) => (a.t === 'sewer' ? -1 : 1) - (b.t === 'sewer' ? -1 : 1)).forEach((l) => {
        const w = l.t === 'sewer' ? px(l.d >= 110 ? 3 : 2) : px(l.d >= 20 ? 2 : 1.5);
        out += pl(l.pts, LINECOL[l.t], w, l.t === 'sewer' ? `${px(7)} ${px(4)}` : '');
      });
      P.filter((q) => q.k === 'pt').forEach((q) => {
        if (q.t === 'fix') {
          let inner = `<circle r="${f1(R * 0.55)}" fill="#fff" stroke="${q.ft === 'tap' ? COL.cold : COL.sewer}" stroke-width="${sw}"/>`;
          inner += `<circle cx="${f1(q.hot ? -R * 0.2 : 0)}" r="${f1(R * 0.18)}" fill="${COL.cold}"/>`;
          if (q.hot) inner += `<circle cx="${f1(R * 0.2)}" r="${f1(R * 0.18)}" fill="${COL.hot}"/>`;
          out += grp(q, inner, false);
          out += txt(q.x, q.y - R * 1.15, (FIXSHORT[q.ft] || '') + (q.n > 1 ? '×' + q.n : ''), COL.ink, fz * 0.72);
        } else if (q.t === 'wman') {
          out += grp(q, `<rect x="${f1(-R * 0.2)}" y="${f1(-R * 1.3)}" width="${f1(R * 1.4)}" height="${f1(R * 2.6)}" rx="${f1(R * 0.15)}" fill="${COL.cold}"/>`);
          const t = away(q, R * 0.5);
          out += txt(t[0], t[1], 'VK', '#fff', fz * 0.8, 'middle', 700).replace(halo, '');
        } else if (q.t === 'dhw') {
          out += grp(q, `<circle r="${f1(R)}" fill="${COL.hot}"/>`, false) + txt(q.x, q.y, 'KV', '#fff', fz * 0.8, 'middle', 700).replace(halo, '');
        } else if (q.t === 'stack') {
          out += grp(q, `<circle r="${f1(R * 0.75)}" fill="${COL.sewer}"/>`, false) + txt(q.x, q.y, q.lab || 'S', '#fff', fz * (q.lab ? 0.68 : 0.8), 'middle', 700).replace(halo, '') + txt(q.x + R * 1.1, q.y + R * 1.1, 'Ø110', COL.sewer, fz * 0.7, 'start');
        } else if (q.t === 'riser') {
          const rq = Object.assign({}, q, { x: q.x + R * 1.5 });
          out += grp(rq, `<circle r="${f1(R * 0.6)}" fill="#fff" stroke="${COL.cold}" stroke-width="${sw}"/>`, false) + txt(rq.x, rq.y, 'St', COL.cold, fz * 0.62, 'middle', 700).replace(halo, '');
        } else if (q.t === 'pump') {
          out += grp(q, `<rect x="${f1(-R * 0.8)}" y="${f1(-R * 0.6)}" width="${f1(R * 1.6)}" height="${f1(R * 1.2)}" fill="${COL.sewer}"/>`, false) + txt(q.x, q.y, 'NS', '#fff', fz * 0.62, 'middle', 700).replace(halo, '');
        } else if (q.t === 'inlet' || q.t === 'sewer-out') {
          const col = q.t === 'inlet' ? COL.cold : COL.sewer;
          out += grp(q, `<path d="M0 ${f1(-R * 0.6)}L${f1(R * 1.1)} 0L0 ${f1(R * 0.6)}Z" fill="${col}"/>`);
          // įvado ir išvado užrašai – į skirtingas puses, kad nesusilietų
          const a0 = ((q.ang || 0) * Math.PI) / 180, sg = q.t === 'inlet' ? -1 : 1;
          const k = (q.lab || '').length * fz * 0.75 * 0.3 + R * 0.4;
          const t = away(q, R * 2.2);
          out += txt(t[0] - Math.sin(a0) * k * sg, t[1] + Math.cos(a0) * k * sg, q.lab || '', col, fz * 0.75);
        }
      });
    }
    /* vėdinimas */
    if (layers.vent) {
      const V = on(d.vent);
      // ortakiai – kaip suderinti 3D (su apėjimais aplink stovus); PDF skaičiuoja iš karto, plane – kai tik geometrija paruošta
      if (o.routed) Eng.mep3d(p, d);
      const RX = o.routed || !d._transient ? routedXY(p, d) : null;
      if (!RX && o.interactive && !d._transient && V.some((q) => q.k === 'ln') && typeof setTimeout !== 'undefined') {
        // vienas laukiantis skaičiavimas (planas persipiešia dažnai – laikmačio nenaikiname)
        if (!Eng._rxT) Eng._rxT = setTimeout(() => { Eng._rxT = null; try { const dd = Eng.view(N.App.p); Eng.mep3d(N.App.p, dd); if (routedXY(N.App.p, dd) && N.App.plan) N.App.plan.render(); } catch (e) { /* plane lieka tiesios linijos */ } }, 500);
      }
      V.filter((q) => q.k === 'ln').forEach((l) => {
        const dash = l.t === 'fresh' || l.t === 'exh' ? `${px(6)} ${px(3)}` : '';
        const rp = RX && RX.get(l.id);
        (rp && rp.length ? rp : [l.pts]).forEach((pts) => (out += pl(pts, LINECOL[l.t], px(l.d >= 160 ? 3.2 : 2.1), dash)));
      });
      V.filter((q) => q.k === 'pt').forEach((q) => {
        if (q.t === 'sup' || q.t === 'ext') {
          const col = q.t === 'sup' ? COL.sup : COL.ext;
          const bg = q.t === 'sup' ? '#e3f5ea' : '#fbf0d9';
          let inner = `<circle r="${f1(R * 0.75)}" fill="${bg}" stroke="${col}" stroke-width="${sw}"/><path d="M${f1(-R * 0.4)} 0H${f1(R * 0.4)}${q.t === 'sup' ? `M0 ${f1(-R * 0.4)}V${f1(R * 0.4)}` : ''}" stroke="${col}" stroke-width="${sw}"/>`;
          out += grp(q, inner, false);
          out += txt(q.x, q.y + R * 1.35, `${q.t === 'sup' ? 'T' : 'Š'} ${q.q}`, col, fz * 0.72);
        } else if (q.t === 'unit') {
          out += grp(q, `<rect x="${f1(-R * 1.5)}" y="${f1(-R)}" width="${f1(R * 3)}" height="${f1(R * 2)}" rx="${f1(R * 0.2)}" fill="#2d6a4f"/>`, false) + txt(q.x, q.y, 'REK', '#fff', fz * 0.78, 'middle', 700).replace(halo, '');
        } else if (q.t === 'vshaft') {
          out += grp(q, `<rect x="${f1(-R * 0.7)}" y="${f1(-R * 0.7)}" width="${f1(R * 1.4)}" height="${f1(R * 1.4)}" fill="#fff" stroke="${COL.sup}" stroke-width="${sw}"/><path d="M${f1(-R * 0.7)} ${f1(-R * 0.7)}L${f1(R * 0.7)} ${f1(R * 0.7)}M${f1(R * 0.7)} ${f1(-R * 0.7)}L${f1(-R * 0.7)} ${f1(R * 0.7)}" stroke="${COL.sup}" stroke-width="${px(1)}"/>`, false);
        } else if (q.t === 'shaft') {
          out += grp(q, `<rect x="${f1(-R * 0.75)}" y="${f1(-R * 0.75)}" width="${f1(R * 1.5)}" height="${f1(R * 1.5)}" fill="#fbf0d9" stroke="${COL.ext}" stroke-width="${sw}"/><path d="M${f1(-R * 0.75)} ${f1(R * 0.75)}L${f1(R * 0.75)} ${f1(-R * 0.75)}" stroke="${COL.ext}" stroke-width="${px(1)}"/>`, false) + txt(q.x, q.y + R * 1.4, 'VŠ', COL.ext, fz * 0.7);
        } else if (q.t === 'inlet') {
          out += grp(q, `<path d="M0 ${f1(-R * 0.5)}L${f1(R * 0.9)} 0L0 ${f1(R * 0.5)}Z" fill="${COL.sup}"/>`);
          const t = away(q, R * 1.7);
          out += txt(t[0], t[1], 'TV', COL.sup, fz * 0.7);
        } else if (q.t === 'airin' || q.t === 'airout') {
          const col = q.t === 'airin' ? COL.sup : COL.ext;
          out += grp(q, q.t === 'airin' ? `<path d="M${f1(R * 1.1)} ${f1(-R * 0.6)}L0 0L${f1(R * 1.1)} ${f1(R * 0.6)}Z" fill="${col}"/>` : `<path d="M0 ${f1(-R * 0.6)}L${f1(R * 1.1)} 0L0 ${f1(R * 0.6)}Z" fill="${col}"/>`);
          const t = away(q, R * 2.4);
          out += txt(t[0], t[1], q.lab || '', col, fz * 0.72);
        }
      });
    }
    /* elektra */
    if (layers.elec) {
      const E = on(d.elec);
      const byId = new Map((d.elec || []).map((q) => [q.id, q]));
      const arc = (q, l) => {
        const mx = (q.x + l.x) / 2, my = (q.y + l.y) / 2, dx = l.x - q.x, dy = l.y - q.y;
        return `<path d="M${q.x} ${q.y}Q${f1(mx - dy * 0.15)} ${f1(my + dx * 0.15)} ${l.x} ${l.y}" fill="none" stroke="${COL.elec}" stroke-width="${px(1)}" stroke-dasharray="${px(4)} ${px(3)}" opacity=".8"/>`;
      };
      const drawn = new Set();
      // jungiklis → artimiausias šviestuvas → kitas artimiausias (kaip įprasta brėžiniuose)
      E.filter((q) => q.ctrl && q.ctrl.length).forEach((q) => {
        const rest = q.ctrl.map((id) => byId.get(id) || p.items.find((it) => it.id === id)).filter((l) => l && l.level === li);
        let cur = q;
        while (rest.length) {
          let bi = 0;
          rest.forEach((l, i) => { if (G.dist([l.x, l.y], [cur.x, cur.y]) < G.dist([rest[bi].x, rest[bi].y], [cur.x, cur.y])) bi = i; });
          const l = rest.splice(bi, 1)[0];
          const k = [cur.id, l.id].sort().join('|');
          if (!drawn.has(k)) { drawn.add(k); out += arc(cur, l); }
          cur = l;
        }
      });
      // PDF lape baldai nerodomi – vartotojo įdėtus šviestuvus ir rozetes pažymime patys
      const EE = o.userItems ? E.concat(p.items.filter((it) => it.level === li && ['ELE-02', 'ELE-03', 'ELE-04'].includes((N.ITEMS[it.cat] || {}).price)).map((it) => {
        const pr = N.ITEMS[it.cat].price;
        return { id: it.id, x: it.x, y: it.y, ang: ((it.rot || 0) + 90) % 360, t: pr === 'ELE-04' ? (N.ITEMS[it.cat].model === 'pendant' ? 'pendant' : 'light') : pr === 'ELE-03' ? 'switch' : 'socket', n: 1 };
      })) : E;
      EE.forEach((q) => { out += drawPt(q); });
    }
    if (o.ghost && o.ghost.k && SYMK[o.ghost.k]) {
      const S = SYMK[o.ghost.k];
      const gp = Eng.snapPlace(p, li, o.ghost.w, o.ghost.k, o.ghost.free);
      if (gp && !gp.err) out += `<g opacity=".6" style="pointer-events:none">${drawPt(Object.assign({ id: '_ghost', level: li }, S.o, gp), true)}</g>`;
      else out += `<g opacity=".45" style="pointer-events:none"><circle cx="${f1(o.ghost.w[0])}" cy="${f1(o.ghost.w[1])}" r="${f1(R * 0.8)}" fill="none" stroke="#d4351c" stroke-width="${px(1.5)}" stroke-dasharray="${px(3)} ${px(2)}"/></g>`;
    }
    return out + '</g>';

    function drawPt(q, ghost, icon) {
      let o2 = '';
      const tx = icon ? () => '' : txt;
      const G2 = ghost ? (qq, inner, rot = true) => `<g transform="translate(${qq.x} ${qq.y})${rot && qq.ang ? ` rotate(${qq.ang})` : ''}">${inner}</g>` : grp;
      const lvc = '#6b4fbb';
      const t = q.t;
      if (t === 'socket' || t === 'ded' || t === 's400') {
        const r = R * 0.62;
        const fl = q.floor || q.fbox;
        const Dp = (rr) => `M${f1(-R * 0.1)} ${f1(-rr)}A${f1(rr)} ${f1(rr)} 0 0 1 ${f1(-R * 0.1)} ${f1(rr)}`;
        let inner = fl ? `<rect x="${f1(-R * 0.85)}" y="${f1(-R * 0.85)}" width="${f1(R * 1.7)}" height="${f1(R * 1.7)}" fill="#fff" stroke="${COL.elec}" stroke-width="${px(1)}"/>` : '';
        inner += `<path d="${Dp(r)}Z" fill="${t !== 'socket' ? COL.elec : '#fff'}" stroke="${COL.elec}" stroke-width="${sw}"/>`;
        if (t === 'socket' && q.n >= 2) inner += `<path d="${Dp(r * 1.5)}" fill="none" stroke="${COL.elec}" stroke-width="${sw}"/>`;
        if (t === 's400') inner += `<path d="M${f1(R * 0.15)} ${f1(-R * 0.3)}v${f1(R * 0.6)}M${f1(R * 0.32)} ${f1(-R * 0.22)}v${f1(R * 0.44)}" stroke="#fff" stroke-width="${sw}"/>`;
        if (!fl) inner += `<path d="M${f1(-R * 0.75)} 0H${f1(-R * 0.1)}" stroke="${COL.elec}" stroke-width="${sw}"/>`;
        o2 += G2(q, inner);
        const lab = t === 'ded' ? (DED[q.key] || {}).l : t === 's400' ? '400 V' : q.n > 2 ? '×' + q.n : q.lab || (q.usb ? 'USB' : q.ip ? 'IP44' : '');
        if (lab) { const tt = away(q, R * (t !== 'socket' ? 1.75 : 1.85)); o2 += tx(tt[0], tt[1], lab, COL.elec, fz * (lab.length > 3 ? 0.62 : 0.78)); }
      } else if (SWT.has(t) && t !== 'pir') {
        const c = R * 0.35, e2 = [c + R * 0.72, -R * 0.72];
        let inner = `<path d="M${f1(c)} 0L${f1(e2[0])} ${f1(e2[1])}l${f1(R * 0.26)} ${f1(R * 0.26)}" fill="none" stroke="${COL.elec}" stroke-width="${sw}"/>`;
        if (t === 'switch2') inner += `<path d="M${f1(c)} 0L${f1(c + R * 0.72)} ${f1(R * 0.72)}l${f1(R * 0.26)} ${f1(-R * 0.26)}" fill="none" stroke="${COL.elec}" stroke-width="${sw}"/>`;
        if (t === 'switchd') inner += `<path d="M${f1(c + R * 0.3)} ${f1(-R * 0.3)}l${f1(R * 0.26)} ${f1(R * 0.26)}" fill="none" stroke="${COL.elec}" stroke-width="${sw}"/>`;
        inner += `<circle cx="${f1(c)}" r="${f1(R * 0.36)}" fill="#fff" stroke="${COL.elec}" stroke-width="${sw}"/>`;
        if (t === 'dimmer') inner += `<path d="M${f1(c - R * 0.5)} ${f1(R * 0.5)}L${f1(c + R * 0.5)} ${f1(-R * 0.5)}" stroke="${COL.elec}" stroke-width="${sw}"/><path d="M${f1(c + R * 0.5)} ${f1(-R * 0.5)}l${f1(-R * 0.32)} ${f1(R * 0.06)}l${f1(R * 0.26)} ${f1(R * 0.26)}Z" fill="${COL.elec}"/>`;
        o2 += G2(q, inner);
      } else if (t === 'pir') {
        const r = R * 0.6;
        o2 += G2(q, `<path d="M0 ${f1(-r)}A${f1(r)} ${f1(r)} 0 0 1 0 ${f1(r)}Z" fill="#fff" stroke="${COL.elec}" stroke-width="${sw}"/><path d="M${f1(r * 0.6)} ${f1(-r * 1.25)}A${f1(r * 1.4)} ${f1(r * 1.4)} 0 0 1 ${f1(r * 0.6)} ${f1(r * 1.25)}" fill="none" stroke="${COL.elec}" stroke-width="${px(1)}"/>`);
        const tt = away(q, R * 1.85); o2 += tx(tt[0], tt[1], 'JJ', COL.elec, fz * 0.62);
      } else if (t === 'light' || t === 'pendant' || t === 'light-out' || t === 'bollard') {
        const r = R * (t === 'bollard' ? 0.62 : 0.85), k = r * 0.7;
        let inner = `<circle r="${f1(r)}" fill="#fff" stroke="${COL.elec}" stroke-width="${sw}"${t === 'light-out' ? ` stroke-dasharray="${px(3)} ${px(2)}"` : ''}/><path d="M${f1(-k)} ${f1(-k)}L${f1(k)} ${f1(k)}M${f1(k)} ${f1(-k)}L${f1(-k)} ${f1(k)}" stroke="${COL.elec}" stroke-width="${sw}"/>`;
        if (t === 'pendant') inner += `<circle r="${f1(R * 0.24)}" fill="${COL.elec}"/>`;
        if (t === 'bollard') inner = `<circle r="${f1(R * 0.95)}" fill="none" stroke="${COL.elec}" stroke-width="${px(1)}"/>` + inner;
        o2 += G2(q, inner, false);
        if (q.ip && t !== 'light-out' && t !== 'bollard') o2 += tx(q.x, q.y + R * 1.4, 'IP44', COL.elec, fz * 0.6);
      } else if (t === 'spot') {
        o2 += G2(q, `<circle r="${f1(R * 0.45)}" fill="#fff" stroke="${COL.elec}" stroke-width="${sw}"/><circle r="${f1(R * 0.16)}" fill="${COL.elec}"/>`, false);
      } else if (t === 'lwall') {
        const r = R * 0.7;
        o2 += G2(q, `<path d="M${f1(-R * 0.15)} ${f1(-r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(-R * 0.15)} ${f1(r)}Z" fill="#fff" stroke="${COL.elec}" stroke-width="${sw}"/><path d="M${f1(-R * 0.15)} ${f1(-r * 0.55)}L${f1(r * 0.45)} ${f1(r * 0.4)}M${f1(-R * 0.15)} ${f1(r * 0.55)}L${f1(r * 0.45)} ${f1(-r * 0.4)}" stroke="${COL.elec}" stroke-width="${sw}"/>`);
      } else if (t === 'strip') {
        const hl = (q.len || 300) / 2;
        o2 += G2(q, `<rect x="${f1(-px(2))}" y="${f1(-hl)}" width="${f1(px(4))}" height="${f1(hl * 2)}" fill="${COL.elec}" opacity=".85"/><path d="M${f1(px(5))} ${f1(-hl)}V${f1(hl)}" stroke="${COL.elec}" stroke-width="${px(1)}" stroke-dasharray="${px(2)} ${px(3)}"/>`);
        const tt = away(q, R * 1.2); o2 += tx(tt[0], tt[1], 'LED ' + N.fmtN((q.len || 300) / 100, 1) + ' m', COL.elec, fz * 0.62);
      } else if (t === 'smoke' || t === 'smokeco') {
        o2 += G2(q, `<circle r="${f1(R * 0.75)}" fill="#fff" stroke="#c62828" stroke-width="${sw}"/>`, false);
        o2 += txt(q.x, q.y, t === 'smoke' ? 'D' : 'CO', '#c62828', fz * (t === 'smoke' ? 0.8 : 0.6), 'middle', 700).replace(halo, '');
      } else if (t === 'speaker') {
        o2 += G2(q, `<circle r="${f1(R * 0.8)}" fill="#fff" stroke="#6a3fb5" stroke-width="${sw}"/><circle r="${f1(R * 0.38)}" fill="none" stroke="#6a3fb5" stroke-width="${sw}"/><circle r="${f1(R * 0.1)}" fill="#6a3fb5"/>`, false);
      } else if (LVT.has(t)) {
        const c = ghost || q.floor ? [q.x, q.y] : away(q, R * 0.55);
        const lab = { data: 'RJ', tv: 'TV', bell: 'SK', intercom: 'VT', alarm: 'AP', thermo: 'T' }[t] || '?';
        const w2 = R * (lab.length > 1 ? 1.8 : 1.3), h2 = R * 1.15;
        const a = live && !ghost ? ` data-k="e" data-id="${q.id}" style="cursor:move"` : '';
        const hl = q.id === sel ? `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(R * 1.6)}" fill="rgba(35,64,255,.14)" stroke="#2340ff" stroke-width="${px(1.6)}"/>` : '';
        o2 += `<g${a}>${hl}<rect x="${f1(c[0] - w2 / 2)}" y="${f1(c[1] - h2 / 2)}" width="${f1(w2)}" height="${f1(h2)}" rx="${f1(R * 0.25)}" fill="#fff" stroke="${lvc}" stroke-width="${sw}"/>${txt(c[0], c[1], lab, lvc, fz * 0.62, 'middle', 700).replace(halo, '')}</g>`;
      } else if (t === 'panel') {
        o2 += G2(q, `<rect x="${f1(-R * 0.2)}" y="${f1(-R * 1.4)}" width="${f1(R * 1.3)}" height="${f1(R * 2.8)}" rx="${f1(R * 0.12)}" fill="#1f2329"/>`);
        const tt = away(q, R * 0.45);
        o2 += txt(tt[0], tt[1], 'ES', '#fff', fz * 0.8, 'middle', 700).replace(halo, '');
      }
      if (!ghost && showC && q.c && t !== 'panel') o2 += tx(q.x - R * 1.05, q.y - R * 1.05, 'C' + q.c, '#8a8f98', fz * 0.55, 'middle', 500);
      return o2;
    }
  };

  /* ================= LUBŲ KOORDINAVIMO PLANAS ================= */
  const CEIL_LIGHT = new Set(['light', 'pendant', 'spot']);
  /** Lubų elementai aukšte: šviestuvai, detektoriai, garsiakalbiai, difuzoriai, stoglangių angos. */
  function ceilingItems(p, li, d) {
    d = d || Eng.view(p);
    const E = (d && d.elec) || [];
    const lights = E.filter((q) => q.level === li && (CEIL_LIGHT.has(q.t) || (q.t === 'strip' && (q.z || 0) >= 200))).map((q) => ({ id: q.id, t: q.t, x: q.x, y: q.y, ang: q.ang, len: q.len, ip: q.ip }));
    const dets = E.filter((q) => q.level === li && (q.t === 'smoke' || q.t === 'smokeco')).map((q) => ({ id: q.id, t: q.t, x: q.x, y: q.y }));
    const spk = E.filter((q) => q.level === li && q.t === 'speaker').map((q) => ({ id: q.id, t: 'speaker', x: q.x, y: q.y }));
    p.items.filter((it) => it.level === li).forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c) return;
      if (c.price === 'ELE-04' && c.ceiling) lights.push({ id: it.id, t: c.model === 'pendant' || c.model === 'chandelier' ? 'pendant' : c.model === 'spot' ? 'spot' : 'light', x: it.x, y: it.y, cat: true });
      if (it.cat === 'smoke') dets.push({ id: it.id, t: 'smoke', x: it.x, y: it.y, cat: true });
    });
    const V = ((d && d.vent) || []).filter((q) => q.level === li);
    const diffs = V.filter((q) => q.k !== 'ln' && (q.t === 'sup' || q.t === 'ext'));
    // stoglangiai – viršutinio aukšto lubose
    const top = Math.max(...p.levels.map((l) => l.idx).filter((i) => indoor(p, i).length));
    const sky = li === top ? N.roofWindows ? N.roofWindows(p).filter((o) => { const k = (N.ROOF_WIN[o.preset] || {}).kind; return k === 'skylight' || k === 'flat-dome'; }).map((o) => ({ id: o.id, o, foot: skyFoot(p, o) })) : [] : [];
    return { lights, dets, spk, diffs, ducts: V.filter((q) => q.k === 'ln'), shafts: V.filter((q) => q.k !== 'ln' && (q.t === 'vshaft' || q.t === 'shaft' || q.t === 'unit')), sky };
  }
  function skyFoot(p, o) {
    const fit = N.getRoofPlanes && N.getRoofPlanes(p);
    if (fit && fit.fits && fit.fits[o.id] && fit.fits[o.id].foot) return fit.fits[o.id].foot;
    const dd = N.ROOF_WIN[o.preset] || {};
    const W = +o.w || dd.w || 78, H = +o.h || dd.h || 118;
    const dir = dd.kind === 'flat-dome' ? null : N.roofSlopeDir && N.roofSlopeDir(p, o.x, o.y);
    const v = dir || [0, 1], u = [-v[1], v[0]];
    const hh = dd.kind === 'flat-dome' ? H / 2 : (H * 0.8) / 2, ww = W / 2;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [o.x + u[0] * a * ww + v[0] * b * hh, o.y + u[1] * a * ww + v[1] * b * hh]);
  }
  Eng.CEIL_RULES = { lightDiff: 30, detDiff: 50, detWall: 50 };
  /** Lubų konfliktai: šviestuvas ir difuzorius < 30 cm, detektorius < 50 cm nuo difuzoriaus ar sienos (atstumai tarp centrų; iki sienos – iki jos paviršiaus). */
  Eng.ceilingConflicts = (p, li, d) => {
    const I = ceilingItems(p, li, d);
    const out = [];
    const RR = Eng.CEIL_RULES;
    const g = N.levelGeom(p, li);
    const rn = (pt) => { const r = roomAt(p, li, pt); return r ? r.name || RT(r).name : ''; };
    I.lights.forEach((l) => I.diffs.forEach((v) => {
      const dd = G.dist([l.x, l.y], [v.x, v.y]);
      if (dd < RR.lightDiff) out.push({ lvl: 'warn', id: l.cat ? null : l.id, x: (l.x + v.x) / 2, y: (l.y + v.y) / 2, msg: `${rn([l.x, l.y])}: šviestuvas ${Math.round(dd)} cm nuo ${v.t === 'sup' ? 'tiekimo' : 'šalinimo'} difuzoriaus (reikia ≥ ${RR.lightDiff} cm).` });
    }));
    I.dets.forEach((s) => {
      I.diffs.forEach((v) => {
        const dd = G.dist([s.x, s.y], [v.x, v.y]);
        if (dd < RR.detDiff) out.push({ lvl: 'warn', id: s.cat ? null : s.id, x: (s.x + v.x) / 2, y: (s.y + v.y) / 2, msg: `${rn([s.x, s.y])}: dūmų detektorius ${Math.round(dd)} cm nuo difuzoriaus (reikia ≥ ${RR.detDiff} cm) – oro srautas nuneša dūmus.` });
      });
      const r = roomAt(p, li, [s.x, s.y]);
      if (r) {
        let best = Infinity;
        roomEdges(p, g, r).forEach((e) => { best = Math.min(best, G.proj(e.a, e.b, [s.x, s.y]).d - e.t / 2); });
        if (best < RR.detWall) out.push({ lvl: 'warn', id: s.cat ? null : s.id, x: s.x, y: s.y, msg: `${rn([s.x, s.y])}: dūmų detektorius ${Math.max(0, Math.round(best))} cm nuo sienos (reikia ≥ ${RR.detWall} cm).` });
      }
    });
    return out;
  };
  /** Lubų koordinavimo planas (atskiras SVG): kambariai be baldų, lubų šviestuvai, detektoriai, garsiakalbiai, difuzoriai ir ortakiai, stoglangių angos, sąlyginiai ženklai, konfliktai. */
  Eng.ceilingPlan = (p, li, o = {}) => {
    const d = o.data || Eng.view(p);
    const rooms = indoor(p, li);
    if (!rooms.length) return '';
    const pts = [];
    rooms.forEach((r) => r.pts.forEach((v) => pts.push(v)));
    const bb = G.bbox(pts);
    const pad = 160, legH = 260;
    const vbW = bb.w + 2 * pad, vbH = bb.h + 2 * pad;
    const W = o.width || 1400, sc = W / vbW, H = Math.round(vbH * sc);
    const I = ceilingItems(p, li, d);
    const CF = Eng.ceilingConflicts(p, li, d);
    const s = sc;
    const elecD = { elec: I.lights.concat(I.dets, I.spk).map((q) => Object.assign({ level: li, k: 'pt' }, q, { ang: q.t === 'strip' ? q.ang : 0 })), vent: [], circuits: [] };
    const ventD = { vent: I.diffs.concat(I.ducts, I.shafts), elec: [] };
    let ov = Eng.drawSVG(p, li, { vent: true }, { scale: s, data: ventD }) + Eng.drawSVG(p, li, { elec: true }, { scale: s, data: elecD });
    const px = (v) => +(v / s).toFixed(2);
    I.sky.forEach((k) => {
      const f = k.foot;
      ov += `<polygon points="${f.map((v) => v[0].toFixed(1) + ',' + v[1].toFixed(1)).join(' ')}" fill="rgba(143,184,224,.18)" stroke="#2f6fb0" stroke-width="${px(1.6)}" stroke-dasharray="${px(6)} ${px(3)}"/><path d="M${f[0][0]} ${f[0][1]}L${f[2][0]} ${f[2][1]}M${f[1][0]} ${f[1][1]}L${f[3][0]} ${f[3][1]}" stroke="#2f6fb0" stroke-width="${px(1)}"/>`;
    });
    CF.forEach((c) => { ov += `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${px(22)}" fill="rgba(212,53,28,.08)" stroke="#d4351c" stroke-width="${px(2)}" stroke-dasharray="${px(4)} ${px(3)}"/>`; });
    // sąlyginiai ženklai
    const LG = [
      ['light', 'Lubinis šviestuvas'], ['pendant', 'Pakabinamas šviestuvas'], ['spot', 'Įleidžiamas taškinis'], ['smoke', 'Dūmų detektorius (D), dūmų ir CO (CO)'],
      ['speaker', 'Lubinis garsiakalbis'], ['sup', 'Tiekimo difuzorius, m³/h'], ['ext', 'Šalinimo difuzorius, m³/h'], ['duct', 'Ortakis (storas – Ø160)'], ['sky', 'Stoglangio anga'], ['cf', 'Konfliktas'],
    ];
    const lgS = 1.6;
    const icon = (k) => {
      if (k === 'sup' || k === 'ext') return Eng.drawSVG(p, li, { vent: true }, { scale: lgS, data: { vent: [{ id: '_l', k: 'pt', t: k, q: '', level: li, x: 0, y: 0 }] } }).replace(/<text[^>]*>[^<]*<\/text>/g, '');
      if (k === 'duct') return `<path d="M-14 -3H14" stroke="${COL.sup}" stroke-width="3"/><path d="M-14 4H14" stroke="${COL.ext}" stroke-width="2"/>`;
      if (k === 'sky') return `<rect x="-12" y="-9" width="24" height="18" fill="rgba(143,184,224,.18)" stroke="#2f6fb0" stroke-width="1.4" stroke-dasharray="4 2"/><path d="M-12 -9L12 9M12 -9L-12 9" stroke="#2f6fb0" stroke-width=".8"/>`;
      if (k === 'cf') return `<circle r="11" fill="rgba(212,53,28,.08)" stroke="#d4351c" stroke-width="1.6" stroke-dasharray="3 2"/>`;
      return Eng.symIcon({ o: { t: k } }).replace(/^<g[^>]*>/, '<g>');
    };
    const cols = 2, cw = (W - 40) / cols;
    if (o.noLegend) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="background:#fff"><style>${PCSS}</style><g transform="scale(${sc}) translate(${-(bb.x0 - pad)} ${-(bb.y0 - pad)})">${N.drawLevel(p, li, { scale: sc * 0.9, noFurniture: true })}${ov}</g></svg>`;
    let lg = `<g transform="translate(0 ${H})"><rect width="${W}" height="${legH}" fill="#fff"/><text x="20" y="28" font-family="Inter,Arial,sans-serif" font-size="15" font-weight="700" fill="#111317">Sąlyginiai ženklai</text>`;
    LG.forEach(([k, name], i) => {
      const x = 20 + (i % cols) * cw, y = 56 + Math.floor(i / cols) * 34;
      lg += `<g transform="translate(${x + 16} ${y})">${icon(k)}</g><text x="${x + 42}" y="${y + 5}" font-family="Inter,Arial,sans-serif" font-size="13" fill="#3c4048">${esc(name)}</text>`;
    });
    lg += `<text x="20" y="${legH - 18}" font-family="Inter,Arial,sans-serif" font-size="12" fill="${CF.length ? '#d4351c' : '#2d7a46'}">${CF.length ? `Konfliktų: ${CF.length}. Atstumai: šviestuvas–difuzorius ≥ ${Eng.CEIL_RULES.lightDiff} cm, detektorius–difuzorius ir siena ≥ ${Eng.CEIL_RULES.detDiff} cm.` : 'Konfliktų nerasta: šviestuvai, detektoriai ir difuzoriai nesikerta.'}</text></g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H + legH}" width="${W}" height="${H + legH}" style="background:#fff"><style>${PCSS}</style><g transform="scale(${sc}) translate(${-(bb.x0 - pad)} ${-(bb.y0 - pad)})">${N.drawLevel(p, li, { scale: sc * 0.9, noFurniture: true })}${ov}</g>${lg}</svg>`;
  };
  Eng.showCeiling = (app) => {
    const p = app.p, li = app.level;
    const svg = Eng.ceilingPlan(p, li, { width: 1400 });
    if (!svg) { app.toast('Šiame aukšte nėra patalpų.'); return; }
    const CF = Eng.ceilingConflicts(p, li);
    app.dialog(`<h2>Lubų koordinavimo planas – ${esc(N.levelName(li))}</h2><p class="mu">Šviestuvai, detektoriai, garsiakalbiai, vėdinimo difuzoriai ir ortakiai, stoglangių angos – viename brėžinyje, kad lubose niekas nesikirstų.</p>${CF.length ? `<div class="engchk">${CF.map((c) => `<div class="warn">${esc(c.msg)}</div>`).join('')}</div>` : ''}<div class="engsld fitall" style="margin-top:8px">${svg}</div><div class="row" style="margin-top:12px"><button class="btn" value="svg">Atsisiųsti SVG</button><button class="btn pri" value="no">Uždaryti</button></div>`, (v) => {
      if (v !== 'svg') return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      a.download = 'lubu-planas-' + li + '.svg';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
  };

  /* ================= LAUKO TINKLŲ TRANŠĖJOS ================= */
  /** Tranšėjų parametrai: gylis (m), plotis (m). Nuotekoms gylis didėja nuolydžiu 2 %. */
  Eng.TRENCH = {
    water: { name: 'Vandentiekis', short: 'Vanduo', depth: 1.8, w: 0.6, col: COL.cold, why: 'žemiau įšalo gylio' },
    sewer: { name: 'Nuotekos', short: 'Nuotekos', depth: 1.0, slope: 0.02, w: 0.6, col: COL.sewer, why: 'pradžioje 1,0 m, toliau nuolydis 2 %' },
    elec: { name: 'Elektros įvadas', short: 'Elektra', depth: 0.8, w: 0.4, col: COL.elec, why: 'kabelis vamzdyje 0,8 m gylyje' },
    gas: { name: 'Dujotiekis', short: 'Dujos', depth: 1.0, w: 0.5, col: '#b8860b', why: 'PE vamzdis, užpylimas ≥ 0,8 m' },
  };
  Eng.TRENCH_SAND = 0.3; // smėlio pagrindas ir apsauginis sluoksnis, m
  /** Bendra vandentiekio ir elektros tranšėja (numatyta): kabelis apsauginiame vamzdyje 0,8 m gylyje ant užpilto grunto, ne arčiau kaip 0,25 m horizontaliai nuo vandentiekio (be vamzdžio – 0,5 m). TODO-patikrinti: Elektros įrenginių įrengimo bendrosios taisyklės (kabelių linijos, atstumai iki vandentiekio). */
  Eng.TRENCH_SEP = 0.25;
  Eng.TRENCH_SHARED = (p) => !(p.site && p.site.trenchShared === false);
  /** Gatvės pusė: p.site.street; jei nenurodyta – pagal įvažiavimą (artimiausias sklypo kraštas), kitaip – apačia (S). */
  function streetSide(p) {
    const s = p.site && p.site.street;
    if (s && 'SNEW'.includes(s)) return { side: s, guessed: false };
    const S = N.Terrain ? N.Terrain.siteOf(p) : { x: -900, y: -700, w: 3000, d: 2400 };
    const dr = p.rooms.find((r) => r.level === 0 && r.type === 'driveway' && r.pts.length >= 3);
    if (dr) {
      let best = null;
      (dr.path && dr.path.length ? [dr.path[0], dr.path[dr.path.length - 1]] : dr.pts).forEach((v) => {
        [['N', v[1] - S.y], ['S', S.y + S.d - v[1]], ['W', v[0] - S.x], ['E', S.x + S.w - v[0]]].forEach(([k, dd]) => { if (!best || dd < best.d) best = { k, d: dd }; });
      });
      if (best) return { side: best.k, guessed: true };
    }
    return { side: 'S', guessed: true };
  }
  const trCache = new WeakMap();
  /** Lauko tinklų trasos nuo namo įvadų iki gatvės (ar gręžinio / valymo įrenginių), ilgiai ir tūriai. */
  Eng.trenches = (p, d) => {
    d = d || Eng.forEstimate(p);
    if (!d || !d.plumb) return null;
    const ck = trCache.get(p);
    const key = (p._rev || 0) + '|' + JSON.stringify([p.site || null, p.utilities || null]);
    if (ck && ck.key === key && ck.d === d) return ck.res;
    const res = trenchCalc(p, d);
    trCache.set(p, { key, d, res });
    return res;
  };
  function trenchCalc(p, d) {
    p = canon(p); // TK-303 (pėdsakas ir gatvės pusė – ta pačia tvarka kaip context)
    const C = context(p);
    if (!C.levels.length) return null;
    const U = C.U;
    const S = N.Terrain ? N.Terrain.siteOf(p) : { x: -900, y: -700, w: 3000, d: 2400 };
    const st = streetSide(p);
    const side = st.side;
    // a – kryptis į gatvę, b – skersai
    const toAB = (v) => (side === 'S' ? [v[1], v[0]] : side === 'N' ? [-v[1], v[0]] : side === 'E' ? [v[0], v[1]] : [-v[0], v[1]]);
    const fromAB = (a, b) => (side === 'S' ? [b, a] : side === 'N' ? [b, -a] : side === 'E' ? [a, b] : [-a, b]);
    const sc = toAB([S.x, S.y]), sc2 = toAB([S.x + S.w, S.y + S.d]);
    const aMin = Math.min(sc[0], sc2[0]), aSt = Math.max(sc[0], sc2[0]);
    const bMin = Math.min(sc[1], sc2[1]), bMax = Math.max(sc[1], sc2[1]);
    // namo pėdsakas (0 ir požeminiai aukštai)
    const foot = p.rooms.filter((r) => r.level <= 0 && !N.isOutdoor(r) && r.pts.length >= 3).map((r) => r.pts);
    const fab = [];
    foot.forEach((q) => q.forEach((v) => fab.push(toAB(v))));
    if (!fab.length) return null;
    const A0 = Math.min(...fab.map((v) => v[0])), A1 = Math.max(...fab.map((v) => v[0]));
    const B0 = Math.min(...fab.map((v) => v[1])), B1 = Math.max(...fab.map((v) => v[1]));
    const ext = (p.settings && p.settings.extWall) || 40;
    const blocked = (pa, pb) => {
      const a = fromAB(pa[0], pa[1]), b = fromAB(pb[0], pb[1]);
      const n = Math.max(2, Math.ceil(G.dist(a, b) / 20));
      for (let i = 1; i < n; i++) {
        const q = lerp(a, b, i / n);
        if (foot.some((poly) => G.inPoly(q, poly) || poly.some((v, j) => G.proj(v, poly[(j + 1) % poly.length], q).d < ext / 2 + 5))) return true;
      }
      return false;
    };
    const plen = (P) => P.reduce((s, v, i) => (i ? s + Math.abs(v[0] - P[i - 1][0]) + Math.abs(v[1] - P[i - 1][1]) : 0), 0);
    const clean = (P) => P.filter((v, i) => !i || Math.abs(v[0] - P[i - 1][0]) + Math.abs(v[1] - P[i - 1][1]) > 1);
    const clampB = (b) => N.clamp(b, bMin + 60, bMax - 60);
    /** Stačiakampė trasa nuo P (a,b) iki taško T arba iki gatvės linijos (T = null). */
    const route = (P, T, off = 0) => {
      const bt = [B0 - 100 - off, B1 + 100 + off].map(clampB);
      const back = Math.max(aMin + 60, A0 - 100 - off);
      const cands = [];
      if (!T) {
        const b = clampB(P[1] + (P[1] >= (B0 + B1) / 2 ? off : -off));
        cands.push([P, [P[0], b], [aSt, b]]);
        bt.forEach((x) => { cands.push([P, [P[0], x], [aSt, x]]); cands.push([P, [back, P[1]], [back, x], [aSt, x]]); });
      } else {
        cands.push([P, [P[0], T[1]], T], [P, [T[0], P[1]], T]);
        bt.forEach((x) => { cands.push([P, [P[0], x], [T[0], x], T], [P, [back, P[1]], [back, x], [T[0], x], T]); });
      }
      const ok = cands.map(clean).filter((c) => !c.some((v, i) => i && blocked(c[i - 1], v)));
      const pick = (ok.length ? ok : cands.map(clean)).sort((x, y) => plen(x) - plen(y))[0];
      return pick.map((v) => fromAB(v[0], v[1]).map((x) => Math.round(x)));
    };
    const routes = [];
    const LANE = { water: 0, elec: 50, sewer: 100, gas: 200 }; // lygiagrečios trasos aplink namą – atskiromis juostomis
    const mk = (t, P, T, from, to, end) => {
      const pts = route(toAB(P), T ? toAB(T) : null, LANE[t]);
      const L = plen(pts.map(toAB)) / 100;
      const D = Eng.TRENCH[t];
      const depth = t === 'sewer' ? D.depth + (D.slope * L) / 2 : D.depth;
      const depthEnd = t === 'sewer' ? D.depth + D.slope * L : D.depth;
      const V = L * D.w * depth;
      const sand = L * D.w * Eng.TRENCH_SAND;
      const last = pts[pts.length - 1];
      routes.push({ t, name: D.name, pts, L, w: D.w, depth, depthEnd, V, sand, from, to, end: Object.assign({ x: last[0], y: last[1] }, end) });
    };
    const P = d.plumb || [];
    const inl = P.find((q) => q.t === 'inlet');
    const houseA = [A0, A1];
    // vanduo
    if (inl) {
      if (U.water === 'well') {
        const wa = Math.max(aMin + 300, Math.min(houseA[0] - 600, aSt - 300));
        const wb = clampB(toAB([inl.x, inl.y])[1]);
        mk('water', [inl.x, inl.y], fromAB(wa, wb), 'Vandentiekio įvadas', 'Gręžinys', { kind: 'well' });
      } else mk('water', [inl.x, inl.y], null, 'Vandentiekio įvadas', 'Gatvės vandentiekis (sklypo riba)', { kind: 'street' });
    }
    // nuotekos – kiekvienas išvadas
    const outs = P.filter((q) => q.t === 'sewer-out');
    if (U.sewer === 'local') {
      const o0 = outs[0];
      if (o0) {
        const pa = Math.min(aSt - 250, houseA[1] + 600);
        const pb = clampB(toAB([o0.x, o0.y])[1]);
        const plant = fromAB(Math.max(pa, houseA[1] + 300), pb);
        outs.forEach((o, i) => mk('sewer', [o.x, o.y], plant, i ? o.lab || 'Nuotekų išvadas' : 'Nuotekų išvadas', 'Valymo įrenginiai', { kind: 'plant' }));
      }
    } else outs.forEach((o, i) => {
      if (!i) { mk('sewer', [o.x, o.y], null, 'Nuotekų išvadas', 'Gatvės nuotekų tinklas (prisijungimo šulinys)', { kind: 'street' }); return; }
      // papildomas išvadas: jungiamės prie pagrindinės linijos, jei taip trumpiau
      const main = routes.find((r) => r.t === 'sewer');
      const own = plen(route(toAB([o.x, o.y]), null).map(toAB));
      let best = null;
      if (main) for (let j = 1; j < main.pts.length; j++) {
        const pr = G.proj(main.pts[j - 1], main.pts[j], [o.x, o.y]);
        const q = lerp(main.pts[j - 1], main.pts[j], N.clamp(pr.t, 0, 1));
        const L2 = plen(route(toAB([o.x, o.y]), toAB(q)).map(toAB));
        if (!best || L2 < best.L) best = { q, L: L2 };
      }
      if (best && best.L < own) mk('sewer', [o.x, o.y], best.q, o.lab || 'Nuotekų išvadas', 'Pagrindinė nuotekų linija (šulinys sujungime)', { kind: 'join' });
      else mk('sewer', [o.x, o.y], null, o.lab || 'Nuotekų išvadas', 'Gatvės nuotekų tinklas (prisijungimo šulinys)', { kind: 'street' });
    });
    // elektra – nuo skydo artimiausios išorinės sienos iki apskaitos spintos sklypo riboje
    const panel = (d.elec || []).find((q) => q.t === 'panel');
    if (panel) {
      const li = C.L[panel.level] ? panel.level : C.levels.includes(0) ? 0 : C.levels[0];
      const f = extFace(C, li, [panel.x, panel.y]);
      const wr = routes.find((x) => x.t === 'water' && x.end.kind === 'street');
      let done = false;
      if (f && wr && Eng.TRENCH_SHARED(p)) {
        // bendra tranšėja su vandentiekiu: atšaka iki vandentiekio trasos, toliau – ta pačia tranšėja
        let best = null;
        for (let j = 1; j < wr.pts.length; j++) {
          const pr = G.proj(wr.pts[j - 1], wr.pts[j], f.outside);
          const q = lerp(wr.pts[j - 1], wr.pts[j], N.clamp(pr.t, 0, 1));
          const stubPts = route(toAB(f.outside), toAB(q), 0);
          const Ls = plen(stubPts.map(toAB));
          if (!best || Ls < best.Ls) best = { j, q, stubPts, Ls };
        }
        const common = best ? [best.q.map(Math.round)].concat(wr.pts.slice(best.j)) : [];
        const Lc = plen(common.map(toAB)) / 100;
        const own = plen(route(toAB(f.outside), null, LANE.elec).map(toAB)) / 100;
        // pigiau? – lyginame iškasą, smėlį ir kabelį
        const up = (id, dflt) => { try { const u = N.unitPrice(id, 1); return u && isFinite(u.t) ? u.t : dflt; } catch (e) { return dflt; } };
        const cV = up('APL-ZEM-01', 20) + up('PAR-06', 16), cS = up('INZ-84', 24), cC = up('ELE-70', 17);
        const De = Eng.TRENCH.elec;
        const costSh = best ? (best.Ls / 100) * De.w * (De.depth * cV + Eng.TRENCH_SAND * cS) + Lc * 0.09 * cS + (best.Ls / 100 + Lc) * cC : Infinity;
        const costOwn = own * De.w * (De.depth * cV + Eng.TRENCH_SAND * cS) + own * cC;
        if (best && Lc > 1 && costSh < costOwn) {
          const D = Eng.TRENCH.elec;
          const Ls = best.Ls / 100;
          const sh = Eng.TRENCH_SEP;
          const vis = common.map((v) => [v[0] + sh * 100, v[1] + sh * 100]); // brėžinyje – greta vandentiekio
          { const ab = toAB(vis[vis.length - 1]); vis[vis.length - 1] = fromAB(aSt, ab[1]); } // spinta – sklypo riboje
          const last = vis[vis.length - 1];
          routes.push({ t: 'elec', name: D.name, pts: best.stubPts.concat(vis), stub: best.stubPts, common: vis, L: Ls, cab: Ls + Lc, Lshared: Lc, shared: 'water', w: D.w, depth: D.depth, depthEnd: D.depth, V: Ls * D.w * D.depth, sand: Ls * D.w * Eng.TRENCH_SAND + Lc * 0.3 * 0.3, from: 'Elektros skydas', to: 'Apskaitos spinta sklypo riboje (kartu su vandentiekiu)', end: { x: last[0], y: last[1], kind: 'meter' } });
          done = true;
        }
      }
      if (f && !done) mk('elec', f.outside, null, 'Elektros skydas', 'Apskaitos spinta sklypo riboje', { kind: 'meter' });
    }
    // dujos – jei kūrenama dujomis
    const fuel = ((N.HEATING || {})[U.heat] || {}).fuel;
    const wman = P.find((q) => q.t === 'wman');
    if (fuel === 'gas' && wman) {
      const li = C.L[wman.level] ? wman.level : C.levels[0];
      const f = extFace(C, li, [wman.x, wman.y]);
      if (f) { const s2 = N.clamp(f.s + 100 <= f.e.len - 40 ? f.s + 100 : f.s - 100, 40, f.e.len - 40); mk('gas', ePt(f.e, s2, -f.e.t - 12), null, 'Dujų įvadas', 'Dujų skirstymo spintelė sklypo riboje', { kind: 'gasbox' }); }
    }
    const sum = (k) => routes.reduce((s, r) => s + r[k], 0);
    const len = {};
    Object.keys(Eng.TRENCH).forEach((t) => (len[t] = routes.filter((r) => r.t === t).reduce((s, r) => s + (r.cab != null ? r.cab : r.L), 0)));
    const V = sum('V'), sand = sum('sand');
    const wells = routes.filter((r) => r.t === 'sewer').reduce((s, r) => s + 1 + Math.floor(r.L / 30), 0);
    const shared = routes.find((r) => r.shared);
    return { side, guessed: st.guessed, routes, len, V, sand, back: Math.max(0, V - sand), wells, shared: shared ? { L: shared.Lshared, saved: shared.Lshared * Eng.TRENCH.elec.w * Eng.TRENCH.elec.depth } : null };
  }
  /** Tranšėjų sluoksnis sklypo planui (pasaulio koordinatės, cm). */
  Eng.trenchSVG = (p, s, o = {}) => {
    const T = Eng.trenches(p, o.data || Eng.view(p));
    if (!T || !T.routes.length) return '';
    const px = (v) => +(v / s).toFixed(2);
    const fz = px(o.fz || 11);
    const tx = (x, y, t, c, f = fz, anc = 'middle', wgt = 600) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="Inter,Arial,sans-serif" font-size="${f}" font-weight="${wgt}" fill="${c}" text-anchor="${anc}" paint-order="stroke" stroke="#fff" stroke-width="${px(3)}" stroke-linejoin="round">${esc(t)}</text>`;
    let h = '<g class="eng-trench" style="pointer-events:none">';
    if (T.guessed && !o.noStreet) {
      // gatvės pusė nenurodyta – parodome numanomą kraštą
      const S = N.Terrain ? N.Terrain.siteOf(p) : null;
      if (S) {
        const sd = T.side, ln = sd === 'S' ? [S.x, S.y + S.d, S.x + S.w, S.y + S.d] : sd === 'N' ? [S.x, S.y, S.x + S.w, S.y] : sd === 'E' ? [S.x + S.w, S.y, S.x + S.w, S.y + S.d] : [S.x, S.y, S.x, S.y + S.d];
        const nv = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }[sd];
        const m = [(ln[0] + ln[2]) / 2 + nv[0] * px(16), (ln[1] + ln[3]) / 2 + nv[1] * px(16)];
        h += `<line x1="${ln[0]}" y1="${ln[1]}" x2="${ln[2]}" y2="${ln[3]}" stroke="#8a8f98" stroke-width="${px(5)}" stroke-opacity=".35"/>`;
        const lab = 'Gatvės pusė numanoma – pasirinkite sklypo skiltyje „Gatvė“';
        h += sd === 'E' || sd === 'W' ? `<g transform="translate(${m[0].toFixed(1)} ${m[1].toFixed(1)}) rotate(-90)">${tx(0, fz * 0.35, lab, '#6b707a', fz * 0.9, 'middle', 500)}</g>` : tx(m[0], m[1] + fz * 0.35, lab, '#6b707a', fz * 0.9, 'middle', 500);
      }
    }
    const ends = new Map();
    T.routes.forEach((r) => {
      const D = Eng.TRENCH[r.t];
      const pl = r.pts.map((v) => v.join(',')).join(' ');
      const plB = (r.stub || r.pts).map((v) => v.join(',')).join(' ');
      h += `<polyline points="${plB}" fill="none" stroke="${D.col}" stroke-opacity=".16" stroke-width="${(r.w * 100).toFixed(0)}" stroke-linejoin="round"/>`;
      h += `<polyline points="${pl}" fill="none" stroke="${D.col}" stroke-width="${px(2.4)}" stroke-dasharray="${px(9)} ${px(4)}" stroke-linejoin="round"/>`;
      h += `<circle cx="${r.pts[0][0]}" cy="${r.pts[0][1]}" r="${px(4)}" fill="${D.col}"/>`;
      // užrašas ant ilgiausios atkarpos
      let bi = 1, bl = 0;
      for (let i = 1; i < r.pts.length; i++) { const l = G.dist(r.pts[i - 1], r.pts[i]); if (l > bl) { bl = l; bi = i; } }
      const a = r.pts[bi - 1], b = r.pts[bi], m = lerp(a, b, 0.5);
      const vert = Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1]);
      const lab = r.shared ? `${D.short} ${N.fmtN(r.cab, 1)} m (bendra tranšėja ${N.fmtN(r.Lshared, 1)} m)` : `${D.short} ${N.fmtN(r.L, 1)} m · ${N.fmtN(r.depth, 1)} m`;
      // bendros tranšėjos kabelio užrašas – kitoje linijos pusėje, kad nesidengtų su vandentiekio užrašu
      const dy = r.shared ? px(5) + fz : -px(5);
      // užrašas neišlenda už sklypo ribos (ten – gatvės užrašas): centras pastumiamas išilgai linijos į vidų
      const SS = N.Terrain ? N.Terrain.siteOf(p) : null, tl = lab.length * fz * 0.56 / 2 + px(8);
      if (SS) {
        const k2 = vert ? 1 : 0, lo2 = (vert ? SS.y : SS.x) + tl, hi2 = (vert ? SS.y + SS.d : SS.x + SS.w) - tl;
        if (lo2 < hi2) m[k2] = N.clamp(m[k2], lo2, hi2);
      }
      h += vert ? `<g transform="translate(${m[0].toFixed(1)} ${m[1].toFixed(1)}) rotate(-90)">${tx(0, dy, lab, D.col)}</g>` : tx(m[0], m[1] + dy, lab, D.col);
      const k = r.end.kind + Math.round(r.end.x / 50) + ':' + Math.round(r.end.y / 50);
      if (!ends.has(k)) ends.set(k, r);
    });
    ends.forEach((r) => {
      const e = r.end, D = Eng.TRENCH[r.t];
      const sym = { meter: 'ES', gasbox: 'DS', well: 'Gr', plant: 'VĮ', join: 'Š', street: r.t === 'sewer' ? 'Š' : '' }[e.kind];
      if (e.kind === 'street' && r.t !== 'sewer') { h += `<circle cx="${e.x}" cy="${e.y}" r="${px(5)}" fill="#fff" stroke="${D.col}" stroke-width="${px(2)}"/>`; return; }
      const R = px(e.kind === 'plant' ? 13 : e.kind === 'well' ? 11 : 9);
      h += e.kind === 'meter' || e.kind === 'gasbox' ? `<rect x="${(e.x - R).toFixed(1)}" y="${(e.y - R * 0.75).toFixed(1)}" width="${(2 * R).toFixed(1)}" height="${(1.5 * R).toFixed(1)}" rx="${px(2)}" fill="#fff" stroke="${D.col}" stroke-width="${px(2)}"/>` : `<circle cx="${e.x}" cy="${e.y}" r="${R.toFixed(1)}" fill="#fff" stroke="${D.col}" stroke-width="${px(2)}"/>`;
      h += tx(e.x, e.y + fz * 0.36, sym, D.col, fz * 0.85, 'middle', 700).replace(/ stroke="#fff"[^>]*?stroke-linejoin="round"/, '');
    });
    if (o.legend !== false && o.legendAt) {
      const [lx, ly] = o.legendAt;
      let y = ly;
      h += tx(lx, y, 'Lauko tinklai', '#111317', fz, 'start', 700); y += fz * 1.5;
      Object.keys(Eng.TRENCH).filter((t) => T.len[t] > 0).forEach((t) => { const D = Eng.TRENCH[t]; h += `<path d="M${lx} ${y - fz * 0.35}h${px(26)}" stroke="${D.col}" stroke-width="${px(2.4)}" stroke-dasharray="${px(6)} ${px(3)}"/>` + tx(lx + px(32), y, `${D.name}: ${N.fmtN(T.len[t], 1)} m, gylis ${N.fmtN(D.depth, 1)} m`, '#3c4048', fz * 0.9, 'start', 400); y += fz * 1.4; });
    }
    return h + '</g>';
  };
  /** Skydelio santrauka. */
  /** Šilumos nuostolių lentelė skydelyje (dabartinis aukštas). */
  /* ================= INŽINERIJA 3D IR KOLIZIJŲ PATIKRA =================
     Eng.mep3d – erdvinė inžinerinių sistemų geometrija iš to paties p.eng (plano linijos + aukščiai pagal sistemą),
     Eng.clashes – susikirtimų patikra (BIM principu): vamzdis × ortakis, ortakis × ortakis, ortakis / stovas × gegnė,
     stogo šlaitas ir medinės sijos, nuotekų nuolydis ir atšakų ilgis, ortakis per laikančią sieną.
     Koordinatės – cm: [x, y plane, z aukštis nuo 1 aukšto grindų]. 3D vaizdas (parts3d/h-mep.js) tik piešia šiuos duomenis. */
  /** Nuotekų vamzdžio nuolydis (dalimis): dd – skersmuo, ground – guli grunte (žemiausias aukštas). Tas pats 3D trasai, planams ir schemoms. */
  Eng.sewerSlope = (dd, ground) => { const M = Eng.MEP3D, v = M.slope[dd >= 110 ? 110 : 50]; return ground ? Math.max(v, M.slopeGround) : v; };
  Eng.MEP3D = {
    src: 'Aukščiai – tipiniai individualaus namo sprendimai (prielaida – tikslinama su projektuotoju). Nuotekų nuolydžiai: Ø50 ≥ 2 %, Ø110 1–2 % (imta 1 %; Ø50 atšakos – iki 3,5 m, toliau Ø110). Nevėdinamos atšakos ilgis ≤ 4 m – LST EN 12056-2, 5 lentelė (I sistema; prielaida – tikslinama pagal standarto tekstą). Kiaurymė medinėje sijoje ≤ 0,25·h – supaprastinta taisyklė (prielaida – tikslinama pagal LST EN 1995-1-1 ir sijų gamintoją).',
    slope: { 50: 0.02, 110: 0.01 },
    slopeGround: 0.02, // grunte ir po žemiausio aukšto grindimis – ne mažiau 0,02 (STR 2.07.01:2003 281 p.; e1228 – anksčiau ir čia buvo 1 %)
    branchMax: 400,
    voidMax: 25,
    clear: 1,
    joist: { b: 5, h: 20, step: 60, hole: 0.25 },
    bearingT: 20,
    cab: { '3x1.5': 0.85, '3x2.5': 1.0, '3x4': 1.15, '3x6': 1.3, '5x1.5': 1.0, '5x2.5': 1.2, '5x4': 1.4, '5x6': 1.6, '5x10': 2.0, '5x16': 2.4 },
    fixZ: { wc: 18, sink: 55, ksink: 55, shower: 100, bath: 60, washer: 80, dw: 40, tap: 50 },
    drainZ: { wc: 10, sink: 45, ksink: 45, shower: 0, bath: 5, washer: 40, dw: 40 },
    unit: { w: 70, d: 55, h: 75, top: 25 },
  };
  /** Sluoksniai 3D vaizde (sub → sluoksnis). */
  Eng.MEP_LAYERS = { water: 'Vanduo', sewer: 'Kanalizacija', vent: 'Vėdinimas', heat: 'Šildymas', cable: 'Elektros kabeliai' };
  Eng.MEP_SUB = {
    cold: { L: 'water', col: COL.cold, name: 'šalto vandens vamzdis' }, hot: { L: 'water', col: COL.hot, name: 'karšto vandens vamzdis' },
    wman: { L: 'water', col: COL.cold, name: 'vandens kolektorius' }, dhw: { L: 'water', col: COL.hot, name: 'karšto vandens talpykla' },
    sewer: { L: 'sewer', col: '#7d848c', name: 'nuotekų vamzdis' }, stack: { L: 'sewer', col: '#5f666e', name: 'nuotekų stovas' },
    sup: { L: 'vent', col: COL.sup, name: 'tiekiamo oro ortakis', acc: 'tiekiamo oro ortakį', ins: 'tiekiamo oro ortakiu' }, ext: { L: 'vent', col: COL.ext, name: 'šalinamo oro ortakis', acc: 'šalinamo oro ortakį', ins: 'šalinamo oro ortakiu' },
    fresh: { L: 'vent', col: '#4fb3d9', name: 'lauko oro ortakis', acc: 'lauko oro ortakį', ins: 'lauko oro ortakiu' }, exh: { L: 'vent', col: '#8d6e63', name: 'išmetamo oro ortakis', acc: 'išmetamo oro ortakį', ins: 'išmetamo oro ortakiu' },
    vshaft: { L: 'vent', col: COL.sup, name: 'vėdinimo šachta' }, nat: { L: 'vent', col: COL.ext, name: 'natūralios ventiliacijos kanalas', acc: 'natūralios ventiliacijos kanalą', ins: 'natūralios ventiliacijos kanalu' },
    unit: { L: 'vent', col: '#2d6a4f', name: 'rekuperatorius' }, diff: { L: 'vent', col: '#e9edf1', name: 'difuzorius' },
    loop: { L: 'heat', col: COL.heat, name: 'grindinio šildymo vamzdis' }, heat: { L: 'heat', col: '#c4540a', name: 'šildymo vamzdis' },
    rad: { L: 'heat', col: '#f3f1ec', name: 'radiatorius' }, hman: { L: 'heat', col: COL.heat, name: 'šildymo kolektorius' },
    cable: { L: 'cable', col: COL.elec, name: 'kabelis' }, panel: { L: 'cable', col: '#3b4048', name: 'elektros skydas' },
    joist: { L: 'struct', col: '#c9a477', name: 'medinė perdangos sija' },
    pen: { L: 'vent', col: '#f2c94c', name: 'anga su įvore laikančioje sienoje' },
  };
  /** Kabelių spalvos pagal grandinių grupę (6 grupės). */
  Eng.CABLE_COL = { light: '#e8a33d', outl: '#b8862c', kitchen: '#d84a3a', wet: '#2f8fc9', gen: '#7a5bc4', out: '#4c8c4a', ded: '#3b4048' };

  const mepCache = new WeakMap();
  const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  /** Trumpiausias atstumas tarp atkarpų 3D (cm) ir artimiausi taškai. */
  function segSeg(p1, q1, p2, q2) {
    const d1 = [q1[0] - p1[0], q1[1] - p1[1], q1[2] - p1[2]], d2 = [q2[0] - p2[0], q2[1] - p2[1], q2[2] - p2[2]], r = [p1[0] - p2[0], p1[1] - p2[1], p1[2] - p2[2]];
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
    let s, t;
    if (a < 1e-9 && e < 1e-9) { s = t = 0; }
    else if (a < 1e-9) { s = 0; t = N.clamp(f / e, 0, 1); }
    else {
      const c = dot(d1, r);
      if (e < 1e-9) { t = 0; s = N.clamp(-c / a, 0, 1); }
      else {
        const b = dot(d1, d2), den = a * e - b * b;
        s = den > 1e-9 ? N.clamp((b * f - c * e) / den, 0, 1) : 0;
        t = (b * s + f) / e;
        if (t < 0) { t = 0; s = N.clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = N.clamp((b - c) / a, 0, 1); }
      }
    }
    const c1 = [p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s], c2 = [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t];
    return { d: d3(c1, c2), c1, c2 };
  }
  /** 2D atkarpų sankirta (be galų): taškas arba null. */
  function segX2(a, b, c, d, endTol = 0.5) {
    const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]];
    const den = r[0] * s[1] - r[1] * s[0];
    if (Math.abs(den) < 1e-9) return null;
    const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
    const La = Math.hypot(r[0], r[1]) || 1, Lc = Math.hypot(s[0], s[1]) || 1;
    if (t * La < endTol || (1 - t) * La < endTol || u * Lc < -endTol || (1 - u) * Lc < -endTol) return null;
    return [a[0] + r[0] * t, a[1] + r[1] * t];
  }

  /** Aukštų duomenys erdvinei geometrijai. */
  function mepLevels(p) {
    const lv = p.levels.map((l) => l.idx).sort((a, b) => a - b);
    const I = N.insulOf ? N.insulOf(p) : { floor: 20 };
    const wood = (p.exterior || {}).slabType === 'PER-02';
    const out = {};
    lv.forEach((li, k) => {
      const l = lvl(p, li), below = k > 0 ? lvl(p, lv[k - 1]) : null;
      const z0 = N.levelZ(p, li);
      const ground = !below;
      // virš rūsio: nuotekos kabinamos po perdanga atvirai (rūsyje pakabinamų lubų nėra), išvadas – per rūsio sieną
      const bsmt = !ground && N.levelZ(p, lv[k - 1]) < 0;
      const fd = ground ? 1.5 + 6.5 + (+I.floor || 20) + 10 : 0;
      out[li] = {
        li, z0, H: l.height, S: l.slab || 30, Sb: below ? below.slab || 30 : 0, ground, bsmt, wood: wood && !ground, fd,
        top: li === lv[lv.length - 1],
        water: ground ? z0 - 12 : wood ? z0 - 7 : z0 - 8,
        heat: z0 - 4,
        // medinėje perdangoje nuotekos – ne per sijas (Ø110 > 0,25·h), o pakabinamose lubose po sijomis, kaip ir po gelžbetonine
        sewTop: ground ? z0 - fd - 5 : z0 - (below.slab || 30),
        sewMin: ground || bsmt ? -Infinity : z0 - (below.slab || 30) - Eng.MEP3D.voidMax,
        cable: z0 + l.height - 3,
      };
    });
    return out;
  }
  /** Stogo viršus taške (cm) ir gegnės (plane) – stovams per stogą. */
  function roofInfo(p) {
    const res = { faces: [], rafters: [] };
    if (!N.RoofGeo) return res;
    try {
      const m = N.RoofGeo.model(p);
      m.roofs.forEach((r) => (r.faces || []).forEach((f) => res.faces.push({ P2: f.pts.map((q) => [q[0], q[1]]), pl: f.pl, thick: f.thick || 25 })));
      const st = N.RoofGeo.structure(p);
      st.roofs.forEach((r) => r.faces.forEach((f) => f.rafters.forEach((q) => res.rafters.push({ a: q.a, b: q.b, bw: r.sec.b / 10, h: r.sec.h / 10, name: r.sec.name }))));
    } catch (e) { /* stogo modelio nėra – stovai baigiasi virš viršutinio aukšto */ }
    return res;
  }
  const roofTopAt = (RI, q) => { let z = -Infinity; RI.faces.forEach((f) => { if (G.inPoly(q, f.P2)) z = Math.max(z, f.pl.a * q[0] + f.pl.b * q[1] + f.pl.c); }); return z; };

  /* ---------- 3D trasų derinimas ----------
   * Lanksčios trasos (ortakiai; vandentiekis grindyse) derinamos prie jau padėtų elementų:
   *  – prie vertikalių (stovų, šachtų, pajungimų) – šoninis apėjimas plane;
   *  – po horizontaliais vamzdžiais ir kitų sistemų ortakiais – apvadas žemyn (trumpas nuleidimas po kliūtimi);
   *  – pastogėje – nuleidimas po nuožulniomis lubomis.
   * Tikrinama ta pačia 3D atstumo taisykle (r₁ + r₂ + tarpas) kaip ir kolizijos. */
  function obstOf(q) {
    const dz = Math.abs(q.b[2] - q.a[2]), dh = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]);
    q._v = dz > dh;
    q._bb = [Math.min(q.a[0], q.b[0]) - q.r, Math.min(q.a[1], q.b[1]) - q.r, Math.max(q.a[0], q.b[0]) + q.r, Math.max(q.a[1], q.b[1]) + q.r];
    q._z = [Math.min(q.a[2], q.b[2]) - q.r, Math.max(q.a[2], q.b[2]) + q.r];
    return q;
  }
  const crossCount = (P, walls) => { let n = 0; for (let i = 1; i < P.length; i++) walls.forEach((w) => { if (segX2(P[i - 1], P[i], w.a, w.b)) n++; }); return n; };
  /** path: { s, r, z, pts }; obst – kliūtys (obstOf); o: { skip(q, ob), walls, ceil(q) → max viršaus z, dips } */
  function mepRoute(path, obst, o = {}) {
    const res = mepRoute1(path, obst, o, path.z);
    const lo = Math.min(...res.pts.map((v) => v[2]));
    if (lo < path.z - 0.5) {
      // apvadas nusileido – šoniniai apėjimai tikrinami visame aukščio ruože nuo apvado iki pradinio aukščio
      const r2 = mepRoute1(path, obst, o, lo);
      r2.jogs = Math.max(r2.jogs, res.jogs);
      return r2;
    }
    return res;
  }
  function mepRoute1(path, obst, o, zMin) {
    const MZ = Eng.MEP3D, r = path.r, z = path.z, M = 0.5;
    const R = (q) => r + q.r + MZ.clear + M;
    const skip = o.skip || (() => false);
    const V = obst.filter((q) => q._v && z + r + MZ.clear > q._z[0] && zMin - r - MZ.clear < q._z[1]);
    const H = o.dips === false ? [] : obst.filter((q) => !q._v);
    let P = path.pts.map((v) => [v[0], v[1]]);
    const vHits = (Q) => {
      const out = [];
      for (let i = 0; i + 1 < Q.length; i++) {
        const A = Q[i], B = Q[i + 1];
        if (G.dist(A, B) < 0.3) continue;
        V.forEach((q) => { const c = [q.a[0], q.a[1]]; if (skip(c, q)) return; const pr = G.proj(A, B, c); if (pr.d < R(q)) out.push({ i, q, pr }); });
      }
      return out;
    };
    // 1) šoniniai apėjimai aplink vertikalias kliūtis
    let jogs = 0;
    for (let it = 0; it < 12; it++) {
      const hs = vHits(P);
      if (!hs.length) break;
      const { i, pr } = hs[0];
      const A = P[i], B = P[i + 1], Ls = pr.L;
      const u = [(B[0] - A[0]) / Ls, (B[1] - A[1]) / Ls], n = [-u[1], u[0]];
      // kliūčių sankaupa (pvz. stovas ir du vandentiekio stovai kampe) apeinama kartu
      const cl = [];
      const grow = (q0) => V.forEach((q) => {
        if (cl.includes(q) || skip([q.a[0], q.a[1]], q)) return;
        if (cl.length && !cl.some((x) => Math.hypot(x.a[0] - q.a[0], x.a[1] - q.a[1]) < R(x) + R(q) + 2)) return;
        if (!cl.length && q !== q0) return;
        cl.push(q); grow(q0);
      });
      grow(hs[0].q);
      const es = cl.map((q) => ({ q, e: (q.a[0] - A[0]) * n[0] + (q.a[1] - A[1]) * n[1], s: (q.a[0] - A[0]) * u[0] + (q.a[1] - A[1]) * u[1], W: R(q) + 1 }));
      const e = es[0].e, W = Math.max(...es.map((x) => x.W));
      const s1 = Math.min(...es.map((x) => x.s - x.W)), s2 = Math.max(...es.map((x) => x.s + x.W));
      const Lpos = Math.max(...es.map((x) => x.e + x.W)), Lneg = Math.min(...es.map((x) => x.e - x.W));
      const pt = (s, l) => [A[0] + u[0] * s + n[0] * l, A[1] + u[1] * s + n[1] * l];
      const mk = (Lp) => {
        const out = P.slice(0, i + 1).map((v) => v.slice());
        if (s1 > 0.5) out.push(pt(s1, 0), pt(s1, Lp));
        else if (i > 0) out[out.length - 1] = pt(0, Lp);
        else out.push(pt(0, Lp));
        if (s2 < Ls - 0.5) out.push(pt(s2, Lp), pt(s2, 0), B.slice());
        else if (i + 1 < P.length - 1) out.push(pt(Ls, Lp));
        else out.push(pt(Ls, Lp), B.slice());
        return out.concat(P.slice(i + 2).map((v) => v.slice()));
      };
      const w0 = o.walls ? crossCount(P, o.walls) : 0;
      const cand = [Lpos, Lneg, Lpos + W, Lneg - W, e + W, e - W].map((Lp) => {
        const Q = mk(Lp);
        return { Q, sc: vHits(Q).length * 10 + (o.walls ? Math.max(0, crossCount(Q, o.walls) - w0) * 4 : 0) + Math.abs(Lp) / 100 };
      }).sort((a, b) => a.sc - b.sc);
      P = cand[0].Q;
      jogs++;
    }
    // 2) apvadai žemyn: po horizontaliomis kliūtimis ir po nuožulniomis lubomis
    const seg = []; let tot = 0;
    for (let i = 0; i + 1 < P.length; i++) { const L = G.dist(P[i], P[i + 1]); seg.push({ A: P[i], B: P[i + 1], L, s: tot }); tot += L; }
    const at = (s) => { const g = seg.find((x) => s <= x.s + x.L + 1e-6) || seg[seg.length - 1]; if (!g) return P[0]; const t = g.L > 0 ? N.clamp((s - g.s) / g.L, 0, 1) : 0; return lerp(g.A, g.B, t); };
    const bbP = G.bbox(P);
    const Hn = H.filter((q) => q._bb[0] <= bbP.x1 + r + 3 && q._bb[2] >= bbP.x0 - r - 3 && q._bb[1] <= bbP.y1 + r + 3 && q._bb[3] >= bbP.y0 - r - 3);
    let iv = [];
    const zAt = (s) => { let zz = z; iv.forEach((x) => { if (s >= x.a - 1e-6 && s <= x.b + 1e-6) zz = Math.min(zz, x.z); }); return zz; };
    let zLow = z;
    // galų aukštis nurodytas (šaka jungiasi prie nuleistos magistralės)
    if (o.endZ) [['s', 0], ['e', 1]].forEach(([k, w]) => { const zz = o.endZ[k]; if (zz == null || zz >= z - 0.5 || !(tot > 0)) return; const ln = Math.min(tot, r + 3); iv.push(w ? { a: tot - ln, b: tot, z: zz, c: !!path.above } : { a: 0, b: ln, z: zz, c: !!path.above }); }); // e1228: pastogėje nuleistas tik galas, visa trasa lieka virš lubų
    if (iv.length) zLow = Math.min(z, ...iv.filter((x) => !x.c).map((x) => x.z));
    const ns = Math.max(1, Math.ceil(tot / 4));
    for (let pass = 0; pass < 5 && tot > 0; pass++) {
      const need = [], byCeil = [];
      for (let k = 0; k <= ns; k++) {
        const s = (k * tot) / ns, q = at(s), zz = zAt(s);
        let nd = Infinity;
        let ndC = Infinity;
        if (o.ceil) { const c = o.ceil(q); if (zz + r > c + 0.01) ndC = c - r - M; }
        (o.pins || []).forEach((pn) => { if (G.dist(q, pn.q) <= r + 3 && zz > pn.z + 0.5) nd = Math.min(nd, pn.z); });
        Hn.forEach((h) => {
          if (skip(q, h)) return;
          const pr = G.proj([h.a[0], h.a[1]], [h.b[0], h.b[1]], q);
          if (pr.d >= R(h)) return;
          const zo = h.a[2] + (h.b[2] - h.a[2]) * pr.tc;
          // kliūtis bet kur tarp nuleistos trasos ir pradinio aukščio – kad apvado vertikalės ją aplenktų
          if (zo - h.r >= z + r + MZ.clear || zo + h.r <= Math.min(zz, zLow) - r - MZ.clear) return;
          nd = Math.min(nd, zo - h.r - r - MZ.clear - M);
        });
        byCeil.push(ndC < Infinity && !(nd < Infinity));
        need.push(Math.min(nd, ndC));
      }
      if (need.every((v) => v === Infinity)) break;
      const add = [];
      let k = 0;
      while (k <= ns) {
        if (need[k] === Infinity) { k++; continue; }
        let k1 = k, zz = need[k], cOnly = byCeil[k];
        while (k1 + 1 <= ns && need[k1 + 1] !== Infinity) { k1++; zz = Math.min(zz, need[k1]); cOnly = cOnly && byCeil[k1]; }
        const ext = o.ceil && !Hn.length ? 0 : r + 2;
        add.push({ a: Math.max(0, (k * tot) / ns - ext - tot / ns), b: Math.min(tot, (k1 * tot) / ns + ext + tot / ns), z: zz, c: cOnly });
        k = k1 + 1;
      }
      // sujungiami persidengiantys
      iv = iv.concat(add).sort((x, y) => x.a - y.a);
      const mg = [];
      iv.forEach((x) => { const m = mg[mg.length - 1]; if (m && x.a <= m.b + 2 * r) { m.b = Math.max(m.b, x.b); m.z = Math.min(m.z, x.z); m.c = m.c && x.c; } else mg.push(Object.assign({}, x)); });
      iv = mg;
      // žemiausias apvadas po kliūtimi (nuleidimai po nuožulniomis lubomis nesiskaito – kitur trasa lieka aukštai)
      zLow = Math.min(z, ...iv.filter((x) => !x.c).map((x) => x.z));
    }
    // 3D taškai
    const br = new Set([0, tot]);
    seg.forEach((x) => br.add(x.s));
    iv.forEach((x) => { br.add(x.a); br.add(x.b); });
    const S = [...br].sort((a, b) => a - b).filter((s, i, A) => i === 0 || s - A[i - 1] > 0.05);
    const out = [];
    for (let j = 0; j + 1 < S.length; j++) {
      const zz = zAt((S[j] + S[j + 1]) / 2), a = at(S[j]), b = at(S[j + 1]);
      const last = out[out.length - 1];
      if (!last) out.push([a[0], a[1], zz]);
      else if (Math.abs(last[2] - zz) > 0.05) out.push([a[0], a[1], zz]);
      out.push([b[0], b[1], zz]);
    }
    if (!out.length) out.push([P[0][0], P[0][1], z]);
    return { pts: out, jogs, dips: iv.length };
  }
  /** o.raw – be trasų derinimo (generatoriaus trasos tiesiai, kaip plane): testams, kad kolizijų paieška matytų tikrus susikirtimus. */
  Eng.mep3d = (p, d, o = {}) => {
    d = d || Eng.view(p);
    if (!d) return null;
    const RAW = !!o.raw;
    const ck = mepCache.get(d);
    if (!RAW && ck && ck.rev === (p._rev || 0) && ck.slab === (p.exterior || {}).slabType) return ck.v;
    const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    const LV = mepLevels(p), MZ = Eng.MEP3D;
    const segs = [], boxes = [], sewerInfo = [];
    const S = (s, a, b, r, o = {}) => { if (d3(a, b) > 0.3) segs.push(Object.assign({ s, a, b, r }, o)); };
    const B = (s, c, w, h, dp, ang, o = {}) => boxes.push(Object.assign({ s, c, w, h, d: dp, ang: ang || 0 }, o));
    const on = (arr, li) => (arr || []).filter((q) => q.level === li);
    const lns = (arr, t) => (arr || []).filter((q) => q.k === 'ln' && (!t || t.includes(q.t)));
    const RI = roofInfo(p);
    const topLi = Math.max(...Object.keys(LV).map(Number));
    const roofZ = (q) => { const z = roofTopAt(RI, q); return z > -Infinity ? z : LV[topLi].z0 + LV[topLi].H + LV[topLi].S; };
    const near = (pts, q, tol) => { let bi = -1, bd = tol; pts.forEach((v, i) => { const dv = Math.hypot(v[0] - q[0], v[1] - q[1]); if (dv <= bd) { bd = dv; bi = i; } }); return bi; };

    const wPaths = [], dPaths = [], pens = [], trims = [], route = { jogs: 0, dips: 0, deep: 0, roofMoves: 0 };
    /** Stovas / kanalas per stogą: jei kerta gegnę – 45° alkūnėmis perkeliamas į tarpą tarp gegnių. */
    const roofPass = (s, x, y, r, z0, zTop, o) => {
      const hitAt = (q, m) => RI.rafters.find((rf) => { const pr = G.proj(rf.a, rf.b, q); return pr.t >= 0 && pr.t <= 1 && pr.d < r + rf.bw / 2 + m; });
      let q = [x, y];
      const hit = hitAt(q, MZ.clear + 0.5);
      // gegnių tarpas: naujoji vieta – ≥ 5 cm nuo gegnės krašto (ir ne mažiau kaip MZ.clear); po stogu – stogo plokštuma, o jei stogo
      // modelis plokštumų neturi (pvz. mansardos legacy stogas – gegnės yra, plokštumų nėra) – viršutinio aukšto kontūras, kaip ir pradinė vieta
      const BAY = Math.max(5, MZ.clear + 0.5);
      const noFaces = roofTopAt(RI, q) === -Infinity;
      const underRoof = (c) => roofTopAt(RI, c) > -Infinity || (noFaces && N.levelPolys(p, topLi).some((P) => G.inPoly(c, P)));
      if (hit && !RAW) {
        const L = G.dist(hit.a, hit.b) || 1, n = [-(hit.b[1] - hit.a[1]) / L, (hit.b[0] - hit.a[0]) / L];
        let best = null;
        for (let dl = 2; dl <= 90 && !best; dl += 2) [1, -1].forEach((sg) => { const c = [x + n[0] * dl * sg, y + n[1] * dl * sg]; if (!best && !hitAt(c, BAY) && underRoof(c)) best = { c, dl }; });
        if (best) {
          const zb = z0 + 10;
          S(s, [x, y, z0], [x, y, zb], r, Object.assign({ vert: true }, o));
          S(s, [x, y, zb], [best.c[0], best.c[1], zb + best.dl], r, Object.assign({ vert: true, bend: true }, o));
          q = best.c; z0 = zb + best.dl;
          route.roofMoves++;
        }
      }
      S(s, [q[0], q[1], z0], [q[0], q[1], zTop(q)], r, Object.assign({ vert: true, roof: true }, o));
    };
    /* --- vanduo --- */
    const fixAll = (d.plumb || []).filter((q) => q.t === 'fix');
    lns(d.plumb, ['cold', 'hot']).forEach((l) => {
      const L = LV[l.level]; if (!L) return;
      const z = L.water + (l.t === 'hot' ? 0 : 0);
      const r = (l.d || 16) / 20;
      wPaths.push({ s: l.t, r, z, pts: l.pts, id: l.id, li: l.level });
      [l.pts[0], l.pts[l.pts.length - 1]].forEach((e) => {
        const f = fixAll.find((q) => q.level === l.level && Math.hypot(q.x - e[0], q.y - e[1]) <= 30 && (l.t === 'cold' || q.hot));
        if (f) S(l.t, [e[0], e[1], z], [e[0], e[1], L.z0 + (MZ.fixZ[f.ft] || 50)], r, { id: l.id, li: l.level, conn: true });
        const inl = (d.plumb || []).find((q) => q.t === 'inlet' && q.level === l.level && Math.hypot(q.x - e[0], q.y - e[1]) <= 30);
        if (inl && l.t === 'cold') S('cold', [e[0], e[1], z], [e[0], e[1], -100 * ((Eng.TRENCH.water || {}).depth || 1.6)], r, { id: l.id, li: l.level, conn: true });
      });
    });
    const grpXY = (arr) => { const g = new Map(); arr.forEach((q) => { const k = Math.round(q.x) + ',' + Math.round(q.y) + ',' + (q.lab || ''); if (!g.has(k)) g.set(k, []); g.get(k).push(q); }); return [...g.values()]; };
    grpXY((d.plumb || []).filter((q) => q.t === 'riser')).forEach((g) => {
      const ls = g.map((q) => q.level).filter((li) => LV[li]);
      if (ls.length < 2) return;
      const z0 = Math.min(...ls.map((li) => LV[li].water)), z1 = Math.max(...ls.map((li) => LV[li].water));
      const q = g[0];
      S('cold', [q.x, q.y, z0], [q.x, q.y, z1], 1, { id: q.id, li: q.level, vert: true });
      if (lns(d.plumb, ['hot']).some((l) => ls.includes(l.level) && l.pts.some((v) => Math.hypot(v[0] - q.x, v[1] - q.y) < 40))) S('hot', [q.x + 6, q.y, z0], [q.x + 6, q.y, z1], 1, { id: q.id, li: q.level, vert: true });
    });
    (d.plumb || []).filter((q) => q.t === 'wman' && LV[q.level]).forEach((q) => B('wman', [q.x, q.y, LV[q.level].z0 + 75], 50, 70, 12, q.ang, { id: q.id, li: q.level }));
    (d.plumb || []).filter((q) => q.t === 'dhw' && LV[q.level]).forEach((q) => S('dhw', [q.x, q.y, LV[q.level].z0], [q.x, q.y, LV[q.level].z0 + 150], 27, { id: q.id, li: q.level, vert: true }));

    /* --- nuotekos: nuolydis link stovo / išvado --- */
    Object.values(LV).forEach((L) => {
      const li = L.li;
      const SL = lns(d.plumb, ['sewer']).filter((l) => l.level === li);
      if (!SL.length) return;
      const raw0 = [];
      SL.forEach((l) => { for (let i = 1; i < l.pts.length; i++) raw0.push({ a: l.pts[i - 1], b: l.pts[i], dd: l.d || 50, id: l.id }); });
      // vamzdynas po perdanga apeina plane vėdinimo šachtas, kanalus ir žemiau esantį rekuperatorių (ilgis – su apėjimu, nuolydis išlieka)
      const lvKeys = Object.keys(LV).map(Number).sort((a, b) => a - b), below = lvKeys[lvKeys.indexOf(li) - 1];
      const keep = [];
      (d.vent || []).forEach((q) => {
        if (q.t === 'vshaft') [-1, 1].forEach((sg) => keep.push({ c: [q.x + sg * 10, q.y], R: 10 }));
        else if (q.t === 'shaft' && q.level === below) keep.push({ c: [q.x, q.y], R: 8 });
        else if (q.t === 'unit' && q.level === below && !L.ground) keep.push({ c: [q.x, q.y], R: Math.hypot(MZ.unit.w, MZ.unit.d) / 2 });
      });
      const KO = keep.map((k) => obstOf({ a: [k.c[0], k.c[1], -1e5], b: [k.c[0], k.c[1], 1e5], r: k.R, s: 'keep' }));
      const raw = [];
      raw0.forEach((sg) => {
        if (RAW || !KO.length || L.ground) { raw.push(sg); return; }
        const rr = mepRoute({ r: sg.dd / 20, z: 0, pts: [sg.a, sg.b] }, KO, { dips: false });
        for (let i = 1; i < rr.pts.length; i++) raw.push(Object.assign({}, sg, { a: [rr.pts[i - 1][0], rr.pts[i - 1][1]], b: [rr.pts[i][0], rr.pts[i][1]] }));
      });
      // šaknys: pirmame aukšte – išvadai į lauką, kitur – stovai
      const outs = (d.plumb || []).filter((q) => q.level === li && q.t === 'sewer-out');
      const stacks = (d.plumb || []).filter((q) => q.level === li && q.t === 'stack');
      const rootPts = (outs.length ? outs : stacks).map((q) => [q.x, q.y]);
      const { parts, nodes, rise, pre, dist } = sewNet(raw, rootPts, (dd) => Eng.sewerSlope(dd, L.ground));
      const rMax = Math.max(...rise), dMax = Math.max(...parts.map((s) => s.dd)) / 10;
      const zc = (i, dd) => L.sewTop - dd / 20 - (rMax - rise[i]);
      parts.forEach((s) => S('sewer', [s.a[0], s.a[1], zc(s.i, s.dd)], [s.b[0], s.b[1], zc(s.j, s.dd)], s.dd / 20, { id: s.id, li }));
      const fxs = fixAll.filter((f) => f.level === li && f.ft !== 'tap' && f.dr);
      const runs = [];
      fxs.forEach((f) => {
        const i = near(nodes, [f.x, f.y], 40);
        if (i < 0) return;
        S('sewer', [f.x, f.y, L.z0 + (MZ.drainZ[f.ft] || 0)], [nodes[i][0], nodes[i][1], zc(i, f.dr)], f.dr / 20, { id: f.id, li, conn: true });
        // nevėdinamos Ø50 atšakos ilgis: iki Ø110 vamzdžio arba šaknies
        let k = i, l50 = 0, guard = 0;
        while (pre[k] && guard++ < 500) { const s = pre[k]; if (s.dd >= 110) break; l50 += s.len; k = s.i === k ? s.j : s.i; }
        runs.push({ f, len: dist[i], l50, node: nodes[i], z: zc(i, f.dr) });
      });
      const far = nodes[rise.indexOf(rMax)];
      sewerInfo.push({ li, rMax, need: rMax + dMax, avail: L.ground || L.bsmt ? Infinity : L.sewTop - L.sewMin, far: far && [far[0], far[1], L.sewTop - dMax / 2], runs, ground: L.ground || L.bsmt, wood: L.wood });
      L._sewZ = (q) => { const i = near(nodes, q, 60); return i >= 0 ? zc(i, 110) : L.sewTop - 5.5; };
    });
    grpXY((d.plumb || []).filter((q) => q.t === 'stack')).forEach((g) => {
      const ls = g.map((q) => q.level).filter((li) => LV[li]);
      if (!ls.length) return;
      const q = g[0], lo = Math.min(...ls);
      const zb = LV[lo]._sewZ ? LV[lo]._sewZ([q.x, q.y]) : LV[lo].sewTop - 5.5;
      // stovas vėdinamas per stogą tik iš viršutinio aukšto su prietaisais
      const hiL = Math.max(...ls);
      const zTopFloor = LV[hiL].z0 + LV[hiL].H;
      S('stack', [q.x, q.y, zb], [q.x, q.y, zTopFloor], 5.5, { id: q.id, li: lo, vert: true });
      roofPass('stack', q.x, q.y, 5.5, zTopFloor, (v) => Math.max(zTopFloor + 30, roofZ(v) + 50), { id: q.id, li: hiL, lab: q.lab || 'S' });
    });

    /* --- vėdinimas --- */
    const VL = lns(d.vent);
    const unit = (d.vent || []).find((q) => q.t === 'unit');
    const band = (li, r) => LV[li].z0 + LV[li].H - r;
    const ATTA = d.sum && d.sum.vent && d.sum.vent.atticAbove; // pastogės ortakiai virš sąvarų lubų
    const aboveZ = (li, r, t) => LV[li].z0 + LV[li].H + 3 + r + (t === 'sup' || t === 'fresh' ? 15 : 0); // tiekiamas – aukščiau, šalinamas – ant lubų: susikirtimai be apvadų (kur tarpas mažesnis, nuleidžia ceil)
    VL.forEach((l) => {
      const L = LV[l.level]; if (!L) return;
      const above = ATTA != null && l.level === ATTA;
      const r = (l.d || 125) / 20, z = above ? aboveZ(l.level, r, l.t) : band(l.level, r);
      dPaths.push({ s: l.t, r, z, pts: l.pts, id: l.id, li: l.level, above });
      if (unit && unit.level === l.level) [l.pts[0], l.pts[l.pts.length - 1]].forEach((e) => {
        if (Math.hypot(e[0] - unit.x, e[1] - unit.y) <= 25) S(l.t, [e[0], e[1], L.z0 + L.H - MZ.unit.top], [e[0], e[1], z], r, { id: l.id, li: l.level, duct: true, conn: true });
      });
    });
    if (unit && LV[unit.level]) B('unit', [unit.x, unit.y, LV[unit.level].z0 + LV[unit.level].H - MZ.unit.top - MZ.unit.h / 2], MZ.unit.w, MZ.unit.h, MZ.unit.d, unit.ang, { id: unit.id, li: unit.level });
    (d.vent || []).filter((q) => (q.t === 'sup' || q.t === 'ext') && q.k === 'pt' && LV[q.level]).forEach((q) => {
      const l = VL.find((x) => x.level === q.level && x.t === q.t && x.pts.some((v) => Math.hypot(v[0] - q.x, v[1] - q.y) < 3));
      const r = ((l && l.d) || 100) / 20;
      if (ATTA != null && q.level === ATTA) {
        // difuzorius horizontaliose lubose, ortakis – virš jų: vertikali jungtis per lubas
        const zc = LV[q.level].z0 + LV[q.level].H;
        S('diff', [q.x, q.y, zc - 3], [q.x, q.y, zc], 10, { id: q.id, li: q.level, vert: true });
        S(q.t, [q.x, q.y, zc], [q.x, q.y, aboveZ(q.level, r, q.t)], r, { id: q.id, li: q.level, duct: true, conn: true, vert: true });
        return;
      }
      const z = LV[q.level].z0 + LV[q.level].H - 2 * r - 1;
      S('diff', [q.x, q.y, z - 1.5], [q.x, q.y, z + 1.5], 10, { id: q.id, li: q.level, vert: true });
    });
    grpXY((d.vent || []).filter((q) => q.t === 'vshaft')).forEach((g) => {
      const ls = g.map((q) => q.level).filter((li) => LV[li]);
      if (ls.length < 2 && !(unit && ls.length && ls[0] !== unit.level)) return;
      const all = unit ? [...new Set(ls.concat([unit.level]))] : ls;
      const q = g[0];
      ['sup', 'ext'].forEach((t, k) => {
        const ds = VL.filter((l) => l.t === t && all.includes(l.level) && l.pts.some((v) => Math.hypot(v[0] - q.x, v[1] - q.y) < 30)).map((l) => l.d || 125);
        const r = (ds.length ? Math.max(...ds) : 125) / 20;
        const zs = all.map((li) => (ATTA != null && li === ATTA ? aboveZ(li, r, t) : band(li, r)));
        const off = (k ? 1 : -1) * (r + 2);
        S(t, [q.x + off, q.y, Math.min(...zs)], [q.x + off, q.y, Math.max(...zs)], r, { id: q.id, li: Math.min(...all), vert: true, duct: true, shaft: true });
      });
    });
    (d.vent || []).filter((q) => q.t === 'shaft' && LV[q.level]).forEach((q) => {
      const L = LV[q.level];
      S('nat', [q.x, q.y, L.z0 + L.H - 30], [q.x, q.y, L.z0 + L.H], 8, { id: q.id, li: q.level, vert: true, duct: true });
      roofPass('nat', q.x, q.y, 8, L.z0 + L.H, (v) => Math.max(L.z0 + L.H + 30, roofZ(v) + 50), { id: q.id, li: q.level, duct: true });
    });

    /* --- trasų derinimas: ortakiai apeina vamzdžius ir kitų sistemų ortakius, vandentiekis – šachtas --- */
    {
      const PIPE = new Set(['cold', 'hot', 'sewer', 'stack']), DUCT = new Set(['sup', 'ext', 'fresh', 'exh', 'nat']);
      const shafts = (d.vent || []).filter((q) => q.t === 'vshaft');
      const nearU = (q) => (unit && Math.hypot(q[0] - unit.x, q[1] - unit.y) < 90) || shafts.some((v) => Math.hypot(q[0] - v.x, q[1] - v.y) < 45);
      const AI = N.Attic && N.Attic.info(p);
      const ORD = { fresh: 0, exh: 1, sup: 2, ext: 3 };
      const walls = {};
      const wallsOf = (li) => walls[li] || (walls[li] = bearingWalls(p, li));
      const emit = (P, pts) => {
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          S(P.s, a, b, P.r, { id: P.id, li: P.li, duct: DUCT.has(P.s) || undefined, vert: Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05 || undefined, above: P.above || undefined });
        }
      };
      // trasų mazgai (šakų sandūros) ant stovo ar vandentiekio stovo – visas mazgas pastumiamas nuo vamzdžio
      if (!RAW) {
        const pV = segs.filter((q) => PIPE.has(q.s)).map(obstOf).filter((q) => q._v);
        const groups = new Map();
        dPaths.forEach((P) => [0, P.pts.length - 1].forEach((k) => {
          const e = P.pts[k], key = P.li + '|' + P.s + '|' + Math.round(e[0] / 3) + ',' + Math.round(e[1] / 3);
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push({ P, k });
        }));
        groups.forEach((g) => {
          const P0 = g[0].P, e = P0.pts[g[0].k];
          const hit = pV.find((q) => q._z[0] < P0.z + P0.r + MZ.clear && q._z[1] > P0.z - P0.r - MZ.clear && G.dist([q.a[0], q.a[1]], e) < P0.r + q.r + MZ.clear + 0.5);
          if (!hit) return;
          const c = [hit.a[0], hit.a[1]], need = Math.max(...g.map((x) => x.P.r)) + hit.r + MZ.clear + 1.5;
          // kryptis: tolyn nuo vamzdžio, statmenai pirmos šakos krypčiai
          const nb = P0.pts[g[0].k === 0 ? 1 : P0.pts.length - 2];
          const u = G.dist(nb, e) > 0.1 ? [(nb[0] - e[0]) / G.dist(nb, e), (nb[1] - e[1]) / G.dist(nb, e)] : [1, 0];
          const n = [-u[1], u[0]], side = ((e[0] - c[0]) * n[0] + (e[1] - c[1]) * n[1]) >= 0 ? 1 : -1;
          const along = (e[0] - c[0]) * n[0] + (e[1] - c[1]) * n[1];
          let sh = side * need - along;
          // keli stovai greta (šaltas ir karštas vanduo): mažiausias poslinkis, kuriuo mazgas atsitraukia nuo visų
          const rMax = Math.max(...g.map((x) => x.P.r));
          const zHit = pV.filter((q) => q._z[0] < P0.z + P0.r + MZ.clear && q._z[1] > P0.z - P0.r - MZ.clear && G.dist([q.a[0], q.a[1]], e) < 80);
          const clearAt = (v) => { const q2 = [e[0] + n[0] * v, e[1] + n[1] * v]; return zHit.every((q) => G.dist([q.a[0], q.a[1]], q2) >= rMax + q.r + MZ.clear + 1.5); };
          if (zHit.length > 1 && !clearAt(sh)) {
            const b1 = sh, b2 = -side * need - along;
            for (let v = 1; v <= 80; v++) { if (clearAt(b1 + side * v)) { sh = b1 + side * v; break; } if (clearAt(b2 - side * (v - 1))) { sh = b2 - side * (v - 1); break; } }
          }
          const e2 = [e[0] + n[0] * sh, e[1] + n[1] * sh];
          g.forEach(({ P, k }) => {
            const pts = P.pts.map((v) => v.slice());
            const nb2 = pts[k === 0 ? 1 : pts.length - 2];
            const horiz = Math.abs(nb2[1] - pts[k][1]) < 0.5, vertl = Math.abs(nb2[0] - pts[k][0]) < 0.5;
            let ins = null;
            if (horiz && Math.abs(e2[1] - nb2[1]) > 0.5) ins = [e2[0], nb2[1]];
            else if (vertl && Math.abs(e2[0] - nb2[0]) > 0.5) ins = [nb2[0], e2[1]];
            pts[k] = e2;
            if (ins && G.dist(ins, e2) > 0.5) { if (k === 0) pts.splice(1, 0, ins); else pts.splice(pts.length - 1, 0, ins); }
            P.pts = pts;
          });
          route.nodes = (route.nodes || 0) + 1;
        });
      }
      dPaths.sort((a, b) => b.r - a.r || (ORD[a.s] || 0) - (ORD[b.s] || 0));
      const fixedO = segs.filter((q) => PIPE.has(q.s) || DUCT.has(q.s)).map(obstOf);
      const ceilMemo = new Map(); // pastogės lubų aukštis (2 cm tinklelis) – kad derinimas nekviestų Attic.ceilAt tūkstančius kartų
      const skip = (q, ob) => DUCT.has(ob.s) && nearU(q);
      // šakos galo aukštis: kita tos pačios sistemos trasa, prie kurios jungiamasi
      const endOn = (P, E) => {
        const c = [];
        dPaths.forEach((Q) => {
          if (Q === P || Q.s !== P.s || Q.li !== P.li || !Q.out) return;
          for (let i = 1; i < Q.out.length; i++) {
            const a = Q.out[i - 1], b = Q.out[i];
            if (Math.abs(a[2] - b[2]) > 0.05) continue;
            const pr = G.proj(a, b, E);
            if (pr.d <= 3) c.push({ z: a[2], inner: pr.t > 0.02 && pr.t < 0.98 });
          }
        });
        if (!c.length) return null;
        // jei magistralė čia keičia aukštį – imamas jos aukštis, kurio atkarpos viduryje yra sandūra
        const pick = c.filter((x) => x.inner).length ? c.filter((x) => x.inner) : c;
        return Math.min(...pick.map((x) => x.z));
      };
      // 3 kartai: magistralės ir šakos derinasi tarpusavyje (šaka nusileidžia ten, kur nuleista magistralė)
      for (let round = 0, sig0 = ''; round < (RAW ? 1 : 6); round++) {
        dPaths.forEach((P) => {
          const L = LV[P.li];
          const endZ = round ? { s: endOn(P, P.pts[0]), e: endOn(P, P.pts[P.pts.length - 1]) } : null;
          // kitos šakos galas šios trasos viduryje nuleistas – ir ši trasa ten nusileidžia
          const pins = [];
          if (round) dPaths.forEach((Q) => {
            if (Q === P || Q.s !== P.s || Q.li !== P.li || !Q.out) return;
            [Q.out[0], Q.out[Q.out.length - 1]].forEach((E) => {
              if (E[2] >= P.z - 0.5) return;
              for (let i = 1; i < P.pts.length; i++) { const pr = G.proj(P.pts[i - 1], P.pts[i], E); if (pr.d <= 3) { pins.push({ q: [E[0], E[1]], z: E[2] }); return; } }
            });
          });
          const obst = fixedO.filter((q) => !(DUCT.has(q.s) && q.s === P.s)).concat(...dPaths.filter((Q) => Q !== P && Q.s !== P.s && Q.pc).map((Q) => Q.pc));
          const ceil = AI && AI.li === P.li && P.above ? (q) => { const k = 'u' + Math.round(q[0] / 2) + ',' + Math.round(q[1] / 2); let c = ceilMemo.get(k); if (c === undefined) { c = N.Attic.under(p, q[0], q[1]) - AI.g; ceilMemo.set(k, c); } return isFinite(c) ? L.z0 + c : Infinity; } : AI && AI.li === P.li ? (q) => { const k = Math.round(q[0] / 2) + ',' + Math.round(q[1] / 2); let c = ceilMemo.get(k); if (c === undefined) { c = N.Attic.ceilAt(p, q[0], q[1]); ceilMemo.set(k, c); } return isFinite(c) ? L.z0 + c : Infinity; } : null;
          const res = RAW ? { pts: P.pts.map((v) => [v[0], v[1], P.z]), jogs: 0, dips: 0 } : mepRoute(P, obst, { skip, walls: wallsOf(P.li), ceil, endZ, pins });
          P.out = res.pts; P.res = res;
          P.pc = [];
          for (let i = 1; i < res.pts.length; i++) P.pc.push(obstOf({ s: P.s, a: res.pts[i - 1], b: res.pts[i], r: P.r, li: P.li }));
        });
        const sig = dPaths.map((P) => P.out.map((v) => v.map(Math.round).join(',')).join(';')).join('|');
        if (round && sig === sig0) break;
        sig0 = sig;
      }
      dPaths.forEach((P) => {
        const L = LV[P.li];
        route.jogs += P.res.jogs; route.dips += P.res.dips;
        if (!(AI && AI.li === P.li) && P.out.some((v) => v[2] + P.r < L.z0 + L.H - MZ.voidMax - 0.5)) route.deep++;
        emit(P, P.out);
      });
      // likusios sandūros (jei šaka nesuderinta) – vertikalus jungtukas
      const hz = (q) => !q.vert && Math.abs(q.a[2] - q.b[2]) <= 0.05;
      dPaths.forEach((P) => [P.out[0], P.out[P.out.length - 1]].forEach((E) => {
        // jau sujungta: tos pačios sistemos trasa šiame taške tame pačiame aukštyje
        if (segs.some((q) => q.s === P.s && q.id !== P.id && q.li === P.li && hz(q) && Math.abs(q.a[2] - E[2]) < 2 && G.proj([q.a[0], q.a[1]], [q.b[0], q.b[1]], E).d <= 3)) return;
        segs.forEach((q) => {
          if (q.s !== P.s || q.id === P.id || q.li !== P.li || q.vert || Math.abs(q.a[2] - q.b[2]) > 0.05) return;
          const pr = G.proj([q.a[0], q.a[1]], [q.b[0], q.b[1]], E);
          if (pr.d > 3 || Math.abs(q.a[2] - E[2]) < 2) return;
          route.conns = (route.conns || 0) + 1;
          S(P.s, [E[0], E[1], Math.max(E[2], q.a[2])], [E[0], E[1], Math.min(E[2], q.a[2])], P.r, { id: P.id, li: P.li, duct: true, vert: true, conn: true });
        });
      }));
      // angos su įvorėmis: ortakis kerta laikančią sieną – anga numatoma (sąraše, PDF ir 3D); išorinė siena – tik ties lauko / išmetamo oro grotelėmis
      const terms = (d.vent || []).filter((q) => q.t === 'airin' || q.t === 'airout');
      if (!RAW) segs.filter((q) => DUCT.has(q.s) && q.s !== 'nat' && !q.vert && Math.abs(q.a[2] - q.b[2]) < 0.05).forEach((q) => {
        wallsOf(q.li).forEach((w) => {
          const x = segX2([q.a[0], q.a[1]], [q.b[0], q.b[1]], w.a, w.b);
          if (!x) return;
          const atTerm = (q.s === 'fresh' || q.s === 'exh') && terms.some((t) => Math.hypot(t.x - x[0], t.y - x[1]) < 60);
          if (w.ext && !atTerm) return; // per išorinę sieną ne prie grotelių – trasos klaida (kolizija)
          const D = Math.round(q.r * 20), ang = (Math.atan2(q.b[1] - q.a[1], q.b[0] - q.a[0]) * 180) / Math.PI;
          if (pens.some((o) => o.li === q.li && o.s === q.s && Math.hypot(o.x - x[0], o.y - x[1]) < 5)) return;
          pens.push({ li: q.li, s: q.s, x: x[0], y: x[1], z: q.a[2], D, size: D + 50, ext: !!w.ext, up: !!w.up, t: w.t || 12, wid: w.id, ang });
          B('pen', [x[0], x[1], q.a[2]], (w.t || 12) + 2, q.r * 2 + 5, q.r * 2 + 5, ang, { li: q.li, id: q.id });
        });
      });
      const dV = segs.filter((q) => DUCT.has(q.s)).map(obstOf).filter((q) => q._v);
      wPaths.forEach((P) => {
        const res = RAW ? { pts: P.pts.map((v) => [v[0], v[1], P.z]), jogs: 0 } : mepRoute(P, dV, { dips: false });
        route.jogs += res.jogs;
        emit(P, res.pts);
      });
    }

    /* --- šildymas --- */
    (d.heat || []).forEach((q) => {
      const L = LV[q.level]; if (!L) return;
      if (q.t === 'loop' && q.pts && q.pts.length >= 3) {
        const P = q.pts, sp = Math.max(10, q.sp || 20);
        const bb = G.bbox(P), alongX = bb.w >= bb.h;
        const n = Math.floor((alongX ? bb.h : bb.w) / sp);
        let prev = null;
        for (let k = 1; k <= n; k++) {
          const c = (alongX ? bb.y0 : bb.x0) + k * sp - sp / 2;
          const xs = [];
          for (let i = 0; i < P.length; i++) {
            const a = P[i], b = P[(i + 1) % P.length];
            const A = alongX ? a[1] : a[0], Bv = alongX ? b[1] : b[0];
            if ((A <= c && Bv > c) || (Bv <= c && A > c)) { const t = (c - A) / (Bv - A); xs.push(alongX ? a[0] + (b[0] - a[0]) * t : a[1] + (b[1] - a[1]) * t); }
          }
          if (xs.length < 2) continue;
          xs.sort((u, v) => u - v);
          const s0 = xs[0] + 8, s1 = xs[xs.length - 1] - 8;
          if (s1 - s0 < 10) continue;
          const pa = k % 2 ? [s0, s1] : [s1, s0];
          const A3 = alongX ? [pa[0], c, L.heat] : [c, pa[0], L.heat], B3 = alongX ? [pa[1], c, L.heat] : [c, pa[1], L.heat];
          if (prev) S('loop', prev, A3, 0.8, { id: q.id, li: q.level });
          S('loop', A3, B3, 0.8, { id: q.id, li: q.level });
          prev = B3;
        }
      } else if (q.k === 'ln' && q.t === 'heat') {
        for (let i = 1; i < q.pts.length; i++) S('heat', [q.pts[i - 1][0], q.pts[i - 1][1], L.heat], [q.pts[i][0], q.pts[i][1], L.heat], (q.d || 16) / 20, { id: q.id, li: q.level });
      } else if (q.t === 'rad') {
        const a = ((q.ang || 0) * Math.PI) / 180;
        B('rad', [q.x - Math.cos(a) * 6, q.y - Math.sin(a) * 6, L.z0 + 45], q.len || 80, 60, 10, (q.ang || 0) + 90, { id: q.id, li: q.level });
      } else if (q.t === 'hman') B('hman', [q.x, q.y, L.z0 + 70], 60, 80, 12, (q.ang || 0) + 90, { id: q.id, li: q.level });
    });

    /* --- elektros kabeliai: ta pati eilė kaip kabelio ilgiui, trasa lubose --- */
    const E = d.elec || [];
    const byId = new Map(E.map((q) => [q.id, q]));
    const panel = E.find((q) => q.t === 'panel');
    const zOf = (q) => { const L = LV[q.level] || LV[topLi]; return L.z0 + (CEILT.has(q.t) ? L.H : q.z != null ? q.z : q.t === 'light-out' || q.t === 'lwall' ? 200 : 30); };
    const zc = (q) => (LV[q.level] || LV[0] || LV[topLi]).cable;
    const sg = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(zOf(a) - zc(a)) + Math.abs(zOf(b) - zc(b)) + Math.abs(zc(a) - zc(b));
    if (panel) B('panel', [panel.x, panel.y, zOf(panel)], 40, 60, 12, (panel.ang || 0) + 90, { id: panel.id, li: panel.level });
    (d.circuits || []).forEach((c) => {
      const ch = cableChain(c, byId, panel, sg);
      if (!ch || ch.length < 2) return;
      const r = (MZ.cab[c.cab] || 1) / 2, g = grpOf(c);
      for (let i = 1; i < ch.length; i++) {
        const a = ch[i - 1], b = ch[i];
        const za = zc(a), zb = zc(b);
        const P = [[a.x, a.y, zOf(a)], [a.x, a.y, za]];
        if (Math.abs(za - zb) > 1) P.push([a.x, a.y, zb]);
        cabPath(p, a, b).slice(1).forEach((q) => P.push([q[0], q[1], zb])); P.push([b.x, b.y, zOf(b)]);
        for (let k = 1; k < P.length; k++) S('cable', P[k - 1], P[k], r, { id: c.id, li: a.level, g, c: c.n });
      }
    });

    /* --- medinės perdangos sijos (tik PER-02) – kad būtų matyti, ką kerta vamzdžiai --- */
    Object.values(LV).forEach((L) => {
      const J = joistsOf(p, LV, L.li, segs);
      if (!J) return;
      const pts = []; J.rooms.forEach((r) => r.pts.forEach((q) => pts.push(q)));
      const bb = G.bbox(pts), JJ = MZ.joist;
      const zc = (J.z[0] + J.z[1]) / 2, A = J.alongY ? 0 : 1, Bx = 1 - A; // A – sijų žingsnio ašis, Bx – sijos kryptis
      const lo = J.alongY ? bb.y0 : bb.x0, hi = J.alongY ? bb.y1 : bb.x1;
      const P = (a, b) => (A === 0 ? [a, b, zc] : [b, a, zc]);
      // stovai ar ortakiai, kurių nepavyko išvesti tarp sijų: sija nutraukiama, angą įrėmina du pakaitai (angos rėmas)
      const V = joistVerts(segs, J, L.li);
      for (let x = J.o; x <= (J.alongY ? bb.x1 : bb.y1) + 0.1; x += J.step) {
        const cut = V.filter((q) => Math.abs(q.a[A] - x) < q.r + JJ.b / 2 + MZ.clear).map((q) => ({ q, g0: q.a[Bx] - q.r - MZ.clear - JJ.b, g1: q.a[Bx] + q.r + MZ.clear + JJ.b })).sort((u, w) => u.g0 - w.g0);
        let from = lo;
        cut.forEach(({ q, g0, g1 }) => {
          if (g0 > from + 1) B('joist', P(x, (from + g0) / 2), g0 - from, JJ.h, JJ.b, J.alongY ? 90 : 0, { li: L.li });
          from = Math.max(from, g1);
          [g0 + JJ.b / 2, g1 - JJ.b / 2].forEach((b2) => B('joist', P(x, b2), 2 * J.step, JJ.h, JJ.b, J.alongY ? 0 : 90, { li: L.li, trim: true }));
          if (!trims.some((t) => t.id === q.id)) trims.push({ li: L.li, s: q.s, id: q.id, drop: !!q.drop, x: q.a[0], y: q.a[1], z: zc, D: Math.round((q.r0 || q.r) * 20), w: Math.round(2 * (q.r + MZ.clear) + 2) });
        });
        if (hi > from + 1) B('joist', P(x, (from + hi) / 2), hi - from, JJ.h, JJ.b, J.alongY ? 90 : 0, { li: L.li });
      }
    });
    route.trims = trims.length;
    const v = { segs, boxes, LV, RI, sewer: sewerInfo, route, pens, trims, ms: (typeof performance !== 'undefined' ? performance : Date).now() - t0 };
    if (!RAW) mepCache.set(d, { rev: p._rev || 0, slab: (p.exterior || {}).slabType, v });
    return v;
  };

  /** Laikančios sienos: išorinės, storos (≥ bearingT) ir vidinės, ant kurių remiasi aukštesnio aukšto išorinė siena. */
  function bearingWalls(p, li) {
    const g = N.levelGeom(p, li);
    const lv = p.levels.map((l) => l.idx).sort((a, b) => a - b);
    const up = lv[lv.indexOf(li) + 1];
    const upExt = up != null ? N.levelGeom(p, up).walls.filter((w) => w.ext) : [];
    return g.walls.filter((w) => {
      if (w.ext || (w.t || 0) >= Eng.MEP3D.bearingT) return true;
      return upExt.some((u) => { const a = G.proj(u.a, u.b, w.a), b = G.proj(u.a, u.b, w.b); return a.d < 6 && b.d < 6 && Math.min(a.t, b.t) < 1 && Math.max(a.t, b.t) > 0; });
    }).map((w) => Object.assign({}, w, { up: !w.ext && (w.t || 0) < Eng.MEP3D.bearingT }));
  }
  /** Medinių sijų išdėstymas (tik PER-02): kas joist.step trumpesne aukščiau esančio aukšto kryptimi. Sijų žingsnio pradžia
   *  (numanoma) parenkama taip, kad stovai, vandentiekio stovai ir ortakiai, einantys per perdangą, patektų tarp sijų. */
  const JV = new Set(['stack', 'cold', 'hot', 'sup', 'ext']);
  const joistVerts = (segs, J, li) => {
    const inUp = (q) => J.rooms.some((r) => G.inPoly(q, r.pts));
    const out = (segs || []).filter((s) => s.vert && !s.conn && JV.has(s.s) && Math.min(s.a[2], s.b[2]) < J.z[0] && Math.max(s.a[2], s.b[2]) > J.z[1] && inUp([s.a[0], s.a[1]]));
    // prietaisų Ø110 nuleidimai per perdangą (unitazas): vieta sijų zonos viduryje, spindulys + poslinkis per sijų aukštį
    (segs || []).forEach((s) => {
      if (s.s !== 'sewer' || !s.conn || s.li !== li || s.r * 2 <= Eng.MEP3D.joist.hole * Eng.MEP3D.joist.h) return;
      const zl = Math.min(s.a[2], s.b[2]), zh = Math.max(s.a[2], s.b[2]);
      if (!(zl < J.z[0] && zh > J.z[1])) return;
      const at = (z) => { const t = (z - s.a[2]) / (s.b[2] - s.a[2]); return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]; };
      const q0 = at(J.z[0]), q1 = at(J.z[1]), c = [(q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2];
      if (!inUp(c)) return;
      const k = J.alongY ? 0 : 1;
      out.push({ s: 'sewer', id: s.id + '@' + Math.round(c[0]) + ',' + Math.round(c[1]), a: [c[0], c[1], (J.z[0] + J.z[1]) / 2], r: s.r + Math.abs(q1[k] - q0[k]) / 2, r0: s.r, sid: s.id, drop: true });
    });
    return out;
  };
  function joistsOf(p, LV, li, segs) {
    const L = LV[li];
    if (!L || !L.wood) return null;
    const rooms = indoor(p, li);
    if (!rooms.length) return null;
    const pts = []; rooms.forEach((r) => r.pts.forEach((v) => pts.push(v)));
    const bb = G.bbox(pts), J = Eng.MEP3D.joist;
    const alongY = bb.w >= bb.h; // sijos eina trumpesne kryptimi (y), dedamos išilgai x
    const out = { alongY, o: alongY ? bb.x0 : bb.y0, step: J.step, rooms, z: [L.z0 - 4.2 - J.h, L.z0 - 4.2] };
    const V = joistVerts(segs, out, li);
    if (V.length) {
      const x0 = out.o, MZc = Eng.MEP3D.clear;
      let best = null;
      for (let k = 0; k < J.step; k++) {
        const o = x0 + k;
        const m = V.map((s) => { const c = alongY ? s.a[0] : s.a[1], off = (((c - o) % J.step) + J.step) % J.step; return Math.min(off, J.step - off) - (s.r + J.b / 2 + MZc); });
        const bad = m.filter((x) => x < 0).length, sc = Math.min(...m); // pirmiausia – kuo mažiau pakaitų, tada – didžiausias tarpas
        if (!best || bad < best.bad || (bad === best.bad && sc > best.sc + 1e-6)) best = { o, sc, bad };
      }
      out.o = best.o;
    }
    return out;
  }

  const KIND = { pipe: 'Vamzdis × ortakis', duct: 'Ortakis × ortakis', rafter: 'Gegnė', roof: 'Stogo šlaitas', joist: 'Medinė sija', sewlen: 'Nuotekų atšaka', sewdep: 'Nuotekų nuolydis', wall: 'Laikanti siena' };
  Eng.CLASH_KIND = KIND;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const subName = (s, f = 'name') => (Eng.MEP_SUB[s] || {})[f] || (Eng.MEP_SUB[s] || {}).name || s;
  const dia = (sg) => 'Ø' + Math.round(sg.r * 20);

  Eng.clashes = (p, d, geo) => {
    d = d || Eng.view(p);
    geo = geo || Eng.mep3d(p, d);
    if (!geo) return { list: [], ms: 0 };
    const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    const MZ = Eng.MEP3D, LV = geo.LV;
    const list = [];
    const keys = new Set();
    const add = (k, li, at, msg, o = {}) => {
      const key = k + '|' + (o.key || '') + '|' + Math.round(at[0] / 50) + ',' + Math.round(at[1] / 50) + ',' + Math.round(at[2] / 50);
      if (keys.has(key)) return;
      keys.add(key);
      list.push(Object.assign({ id: 'k' + list.length, k, kind: KIND[k], li, at: at.map((v) => Math.round(v)), msg, r: 30 }, o));
    };
    const box = (s) => [Math.min(s.a[0], s.b[0]) - s.r, Math.min(s.a[1], s.b[1]) - s.r, Math.min(s.a[2], s.b[2]) - s.r, Math.max(s.a[0], s.b[0]) + s.r, Math.max(s.a[1], s.b[1]) + s.r, Math.max(s.a[2], s.b[2]) + s.r];
    const ov = (A, Bx, m) => A[0] - m <= Bx[3] && Bx[0] - m <= A[3] && A[1] - m <= Bx[4] && Bx[1] - m <= A[4] && A[2] - m <= Bx[5] && Bx[2] - m <= A[5];
    const PIPE = new Set(['cold', 'hot', 'sewer', 'stack']), DUCT = new Set(['sup', 'ext', 'fresh', 'exh', 'nat']);
    const pipes = geo.segs.filter((s) => PIPE.has(s.s)), ducts = geo.segs.filter((s) => DUCT.has(s.s));
    pipes.forEach((s) => (s.bb = box(s))); ducts.forEach((s) => (s.bb = box(s)));
    const unit = (d.vent || []).find((q) => q.t === 'unit');
    const shafts = (d.vent || []).filter((q) => q.t === 'vshaft');
    const nearU = (q) => (unit && Math.hypot(q[0] - unit.x, q[1] - unit.y) < 90) || shafts.some((v) => Math.hypot(q[0] - v.x, q[1] - v.y) < 45);
    const hlvl = (z) => { let best = Object.values(LV)[0].li; Object.values(LV).forEach((L) => { if (z >= L.z0 - L.Sb - 1) best = L.li; }); return best; };
    // 1) vamzdis × ortakis
    pipes.forEach((a) => ducts.forEach((b) => {
      if (!ov(a.bb, b.bb, MZ.clear)) return;
      const c = segSeg(a.a, a.b, b.a, b.b);
      if (c.d >= a.r + b.r + MZ.clear) return;
      const at = [(c.c1[0] + c.c2[0]) / 2, (c.c1[1] + c.c2[1]) / 2, (c.c1[2] + c.c2[2]) / 2];
      add('pipe', hlvl(at[2]), at, `${cap(subName(a.s))} ${dia(a)} kerta ${subName(b.s, 'acc')} ${dia(b)}`, { key: a.id + b.id, ids: [a.id, b.id], r: Math.max(20, b.r * 2 + 10) });
    }));
    // 2) ortakis × ortakis (skirtingos sistemos), išskyrus prie rekuperatoriaus ir šachtose
    for (let i = 0; i < ducts.length; i++) for (let j = i + 1; j < ducts.length; j++) {
      const a = ducts[i], b = ducts[j];
      if (a.s === b.s || !ov(a.bb, b.bb, MZ.clear)) continue;
      const c = segSeg(a.a, a.b, b.a, b.b);
      if (c.d >= a.r + b.r + MZ.clear) continue;
      const at = [(c.c1[0] + c.c2[0]) / 2, (c.c1[1] + c.c2[1]) / 2, (c.c1[2] + c.c2[2]) / 2];
      if (nearU(at)) continue;
      add('duct', hlvl(at[2]), at, `${cap(subName(a.s))} ${dia(a)} kryžiuojasi su ${subName(b.s, 'ins')} ${dia(b)} – reikia apvado (lubų erdvė ≥ ${Math.round((a.r + b.r) * 2 + 5)} cm)`, { key: [a.id, b.id].sort().join(''), ids: [a.id, b.id], r: Math.max(25, (a.r + b.r) * 1.6) });
    }
    // 3) stovai ir kanalai per stogą × gegnės
    geo.segs.filter((s) => s.roof).forEach((s) => {
      const q = [s.a[0], s.a[1]];
      const hit = geo.RI.rafters.find((rf) => { const pr = G.proj(rf.a, rf.b, q); return pr.t >= 0 && pr.t <= 1 && pr.d < s.r + rf.bw / 2 + MZ.clear; });
      if (!hit) return;
      const zt = roofTopAt(geo.RI, q);
      const need = Math.ceil(s.r + hit.bw / 2 + MZ.clear - G.proj(hit.a, hit.b, q).d);
      add('rafter', s.li, [q[0], q[1], zt > -Infinity ? zt : s.b[2] - 50], `${cap(subName(s.s))} ${dia(s)} per stogą kerta gegnę ${hit.name} – perkelti ~${need} cm arba įrengti pakaitą`, { key: s.id, ids: [s.id], r: 35 });
    });
    // 4) pastogė: ortakis aukščiau nuožulnių lubų (kerta šlaitą ir gegnes)
    const AI = N.Attic && N.Attic.info(p);
    if (AI) {
      const L = LV[AI.li];
      ducts.filter((s) => s.li === AI.li && !s.vert).forEach((s) => {
        const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), n = Math.max(1, Math.ceil(len / 20));
        for (let k = 0; k <= n; k++) {
          const t = k / n, q = [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
          const top = s.a[2] + (s.b[2] - s.a[2]) * t + s.r - L.z0;
          // virš sąvarų lubų einantis ortakis ribojamas šlaito apdaila; nusileidęs į patalpą (visas žemiau lubų) – nuožulniomis lubomis
          const ceil = s.above && top > L.H + 0.5 ? N.Attic.under(p, q[0], q[1]) - AI.g : N.Attic.ceilAt(p, q[0], q[1]);
          if (isFinite(ceil) && top > ceil + 0.5) {
            add('roof', AI.li, [q[0], q[1], L.z0 + ceil], `${cap(subName(s.s))} ${dia(s)} kerta stogo šlaitą ir gegnes – lubos čia ${Math.round(ceil)} cm, ortakio viršus ${Math.round(top)} cm`, { key: s.id, ids: [s.id], r: 40 });
            break;
          }
        }
      });
    }
    // 5) medinės sijos (PER-02)
    Object.values(LV).forEach((L) => {
      const J = joistsOf(p, LV, L.li, geo.segs);
      if (!J) return;
      const JJ = MZ.joist;
      const inUp = (q) => J.rooms.some((r) => G.inPoly(q, r.pts));
      const coord = (q) => (J.alongY ? q[0] : q[1]);
      // horizontalūs vamzdžiai sijų zonoje, kertantys sijas
      geo.segs.filter((s) => (s.s === 'sewer') && s.li === L.li && !s.conn && Math.abs(s.a[2] - s.b[2]) < 20).forEach((s) => {
        const D = s.r * 2;
        if (D <= JJ.hole * JJ.h) return;
        if (Math.max(s.a[2], s.b[2]) + s.r <= J.z[0] || Math.min(s.a[2], s.b[2]) - s.r >= J.z[1]) return; // po sijomis arba virš jų – sijų nekerta
        const c0 = coord(s.a), c1 = coord(s.b);
        if (Math.abs(c1 - c0) < 1) return;
        const lo = Math.min(c0, c1), hi = Math.max(c0, c1);
        let n = 0, first = null;
        for (let k = Math.ceil((lo - J.o) / J.step); J.o + k * J.step <= hi; k++) {
          const c = J.o + k * J.step, t = (c - c0) / (c1 - c0), q = [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
          if (!inUp(q)) continue;
          n++; if (!first) first = [q[0], q[1], s.a[2] + (s.b[2] - s.a[2]) * t];
        }
        if (n) add('joist', L.li, first, `Nuotekų vamzdis ${dia(s)} kerta ${n} ${pl(n, 'medinę siją', 'medines sijas', 'medinių sijų')} ${JJ.b * 10}×${JJ.h * 10} – kiaurymė didesnė nei ${JJ.hole}·h; vesti lygiagrečiai sijoms arba pakabinamose lubose`, { key: s.id, ids: [s.id], r: 30 });
      });
      // vertikalūs elementai per medinę perdangą
      joistVerts(geo.segs, J, L.li).forEach((s) => {
        const q = [s.a[0], s.a[1]];
        const off = ((coord(q) - J.o) % J.step + J.step) % J.step, dj = Math.min(off, J.step - off);
        if (dj >= s.r + JJ.b / 2 + MZ.clear) return;
        if ((geo.trims || []).some((t) => t.id === s.id && t.li === L.li)) return; // anga su pakaitais numatyta
        add('joist', L.li, [q[0], q[1], (J.z[0] + J.z[1]) / 2], `${s.drop ? 'Prietaiso nuotekų nuleidimas' : cap(subName(s.s))} ${dia({ r: s.r0 || s.r })} kerta medinę siją – reikia pakaito (angos rėmo) perdangoje`, { key: s.id + s.s, ids: [s.sid || s.id], r: 30 });
      });
    });
    // 6) nuotekos: nuolydis ir atšakų ilgis
    (geo.sewer || []).forEach((W) => {
      if (W.need > W.avail + 0.5) add('sewdep', W.li, W.far, `Nuotekoms su nuolydžiu reikia ${Math.round(W.need)} cm aukščio, o ${W.wood ? 'pakabinamose lubose po medine perdanga' : 'pakabinamose lubose po perdanga'} yra ${Math.round(W.avail)} cm – trumpinti vamzdyną arba pridėti stovą`, { key: 'dep' + W.li, r: 45 });
      W.runs.forEach((x) => {
        const nm = FIXNAME[x.f.ft] || 'Prietaisas';
        if (x.l50 > MZ.branchMax) add('sewlen', W.li, [x.f.x, x.f.y, x.z], `${nm}: nevėdinama Ø50 atšaka ${N.fmtN(x.l50 / 100, 1)} m – daugiau nei ${MZ.branchMax / 100} m (reikia oro vožtuvo arba Ø110)`, { key: x.f.id, ids: [x.f.id], r: 30 });
        else if (x.f.ft === 'wc' && !W.ground && x.len > MZ.branchMax) add('sewlen', W.li, [x.f.x, x.f.y, x.z], `${nm}: Ø110 atšaka iki stovo ${N.fmtN(x.len / 100, 1)} m – daugiau nei ${MZ.branchMax / 100} m`, { key: x.f.id, ids: [x.f.id], r: 30 });
      });
    });
    // 7) ortakis per laikančią sieną be numatytos angos
    const terms = (d.vent || []).filter((q) => q.t === 'airin' || q.t === 'airout');
    Object.values(LV).forEach((L) => {
      const BW = bearingWalls(p, L.li);
      ducts.filter((s) => s.li === L.li && !s.vert).forEach((s) => {
        BW.forEach((w) => {
          const x = segX2([s.a[0], s.a[1]], [s.b[0], s.b[1]], w.a, w.b);
          if (!x) return;
          if ((s.s === 'fresh' || s.s === 'exh') && w.ext && terms.some((q) => Math.hypot(q.x - x[0], q.y - x[1]) < 60)) return;
          if ((geo.pens || []).some((o) => o.li === L.li && Math.hypot(o.x - x[0], o.y - x[1]) < 3)) return; // anga numatyta
          add('wall', L.li, [x[0], x[1], s.a[2]], `${cap(subName(s.s))} ${dia(s)} eina per ${w.ext ? 'išorinę' : 'laikančią vidinę'} sieną be numatytos angos – numatyti angą su įvore${w.up ? ' (ant sienos remiasi viršutinio aukšto siena)' : ''}`, { key: s.id + w.id, ids: [s.id], r: 35 });
        });
      });
    });
    // grupavimas: tos pačios rūšies susikirtimai iki 1,5 m vienas nuo kito, turintys bendrą elementą, – viena kolizija
    const out = [];
    list.forEach((c) => {
      const m = out.find((x) => x.k === c.k && x.li === c.li && (c.k === 'roof' ? d3(x.at, c.at) < 400 : d3(x.at, c.at) < 150 && (x.ids || []).some((i) => (c.ids || []).includes(i))));
      if (m) { m.n = (m.n || 1) + 1; m.ids = [...new Set(m.ids.concat(c.ids || []))]; if (c.k !== 'roof') m.r = Math.max(m.r, Math.min(90, d3(m.at, c.at) / 2 + c.r)); }
      else out.push(Object.assign({}, c, { ids: (c.ids || []).slice() }));
    });
    out.forEach((c, i) => { c.id = 'k' + i; if (c.n > 1) c.msg += c.k === 'roof' ? ` (${c.n} ${pl(c.n, 'vieta', 'vietos', 'vietų')} iki 4 m spinduliu)` : ` (${c.n} ${pl(c.n, 'vieta', 'vietos', 'vietų')} šalia)`; });
    return { list: out, raw: list.length, ms: (typeof performance !== 'undefined' ? performance : Date).now() - t0, geoMs: geo.ms, segs: geo.segs.length, boxes: geo.boxes.length };
  };
  /** Kolizija 3D vaizde: aukštas, pjūvis (išskyrus stogo kolizijas), sluoksnis, kamera ir paryškinimas. */
  Eng.focusClash = (app, c) => {
    const v = app.v3;
    if (!v || !v.mepFocus) { app.toast('3D vaizdas dar kraunasi.'); return; }
    if (app.level !== c.li && app.setLevel) app.setLevel(c.li);
    const cut = c.k !== 'rafter';
    if (app.cutaway !== cut) { app.cutaway = cut; v.setCutaway(cut); const b = document.getElementById('v3cut'); if (b) b.classList.toggle('on', cut); }
    v.mepFocus(c);
  };
  /** Kolizijų santrauka pagal tipą. */
  Eng.clashCount = (list) => { const o = {}; Object.keys(KIND).forEach((k) => (o[k] = 0)); list.forEach((c) => (o[c.k] = (o[c.k] || 0) + 1)); return o; };

  function clashHTML(app, d) {
    let R;
    try { R = Eng.clashes(app.p, d); } catch (e) { console.error('kolizijos', e); return ''; }
    const L = R.list;
    const sortL = L.slice().sort((a, b) => a.li - b.li);
    let h = `<details class="engdet"${L.length ? ' open' : ''}><summary>Kolizijos 3D – ${L.length ? L.length + ' ' + pl(L.length, 'susikirtimas', 'susikirtimai', 'susikirtimų') : 'nerasta'}</summary>`;
    h += `<p class="mu" style="font-size:12px">Tikrinama erdvėje: vamzdžiai × ortakiai, ortakiai tarpusavyje, stovai per stogą × gegnės, ortakiai po nuožulniomis lubomis, medinės sijos, nuotekų nuolydis ir atšakų ilgis, ortakiai per laikančias sienas. Paspaudus – 3D vaizdas nuskrenda į vietą.</p>`;
    if (L.length) h += `<div class="engchk">${sortL.map((c) => `<div class="warn"><button class="lnk" data-engclash="${c.id}">${esc(N.levelName(c.li))} · ${esc(c.kind)}: ${esc(c.msg)}</button></div>`).join('')}</div>`;
    const g = Eng.mep3d(app.p, d), RT = (g && g.route) || {}, np = ((g && g.pens) || []).length, nt = ((g && g.trims) || []).length;
    if (g) h += `<p class="mu" style="font-size:12px">Trasos suderintos automatiškai: ${RT.dips || 0} ${pl(RT.dips || 0, 'apvadas', 'apvadai', 'apvadų')} po kliūtimis, ${RT.jogs || 0} ${pl(RT.jogs || 0, 'apėjimas', 'apėjimai', 'apėjimų')} aplink stovus, ${np} ${pl(np, 'anga', 'angos', 'angų')} su įvorėmis laikančiose sienose${nt ? `, ${nt} ${pl(nt, 'anga', 'angos', 'angų')} su pakaitais medinėje perdangoje` : ''} (sąrašas – PDF).${RT.deep ? ` ${RT.deep} ${pl(RT.deep, 'trasoje', 'trasose', 'trasų')} apvadas žemiau ${Eng.MEP3D.voidMax} cm lubų tarpo – ten reikės nuleistų lubų ruožo.` : ''}</p>`;
    h += `<div class="row" style="margin-top:8px"><button class="btn sm" data-eng="mep3d">Rodyti 3D</button></div></details>`;
    return h;
  }

  function lossHTML(app, hs) {
    const LS = hs && hs.loss;
    if (!LS) return '';
    const HD = Eng.HEAT_DESIGN;
    const src = LS.src || {};
    const isHP = (N.HEATING[utilities(app.p).heat] || {}).ambient;
    let h = `<details class="engdet" open><summary>Šilumos nuostoliai (EN 12831, supaprastintai)</summary>`;
    h += `<div class="kpi"><div class="hi"><b>${N.fmtN(LS.kW, 1)} kW</b><span>nuostoliai, kai lauke ${LS.te} °C</span></div><div><b>${src.size || '—'} kW</b><span>${isHP ? 'šilumos siurblys' : 'šilumos šaltinis'}</span></div>${LS.flow ? `<div><b>${LS.flow}/${LS.flow - HD.dT} °C</b><span>grindinio tiekimas</span></div>` : ''}</div>`;
    const rs = LS.rooms.filter((r) => r.level === app.level);
    if (rs.length) {
      h += `<table class="engtbl"><tr><th>Patalpa</th><th title="Vidaus temperatūra">°C</th><th title="Perdavimas per atitvaras">Perd.</th><th title="Vėdinimas ir infiltracija">Vėd.</th><th>W</th><th>W/m²</th>${LS.flow ? '<th title="Grindinio šildymo vamzdžių žingsnis">Žingsn.</th>' : ''}</tr>`;
      rs.forEach((r) => { h += `<tr${r.short > 50 ? ' style="color:#c62828"' : ''}><td>${esc(r.name)}${r.heated ? '' : ' <span class="mu">(nešild.)</span>'}</td><td>${r.ti}</td><td>${r.PhiT}</td><td>${r.PhiV}</td><td><b>${r.Phi}</b></td><td>${Math.round(r.Phi / Math.max(0.5, r.A))}</td>${LS.flow ? `<td>${r.sp ? r.sp + ' cm' : ''}</td>` : ''}</tr>`; });
      h += '</table>';
    }
    LS.warn.forEach((w) => { h += `<div class="warn" style="margin-top:6px">${esc(w.msg)}</div>`; });
    h += `<p class="mu" style="font-size:12px">Perdavimas: sienos U ${N.fmtN(LS.u.wall, 3)}, stogas ${N.fmtN(LS.u.roof, 3)}, grindys ant grunto ${N.fmtN(LS.u.floor, 3)} W/(m²·K) (iš projekto sluoksnių, kaip energiniame naudingume; grindims – temperatūros pataisa ${N.fmtN(LS.u.fF, 2)}), langai pagal rėmą, šiluminiai tilteliai +${N.fmtN(LS.u.bridge, 2)} W/(m²·K). Vėdinimas ${LS.eta ? `su rekuperacija ${Math.round(LS.eta * 100)} %` : 'natūralus 0,5 1/h'}, infiltracija ${N.fmtN(LS.nInf, 2)} 1/h. Vidaus 20 °C, vonioje 24 °C. ${isHP ? 'Šilumos siurblio' : 'Šaltinio'} galia – nuostoliai ir karštas vanduo (${src.persons} žm. × ${N.fmtN(HD.dhwPer, 2)} kW) su 10 % atsarga.</p></details>`;
    return h;
  }
  /** Apšvietimo patikra (dabartinis aukštas): norma, apskaičiuota apšvieta, šviestuvai ir atstumas iki artimiausio. */
  function luxHTML(app, d) {
    const LX = Eng.lux(app.p, d).filter((x) => x.level === app.level);
    if (!LX.length) return '';
    const nb = LX.filter((x) => !x.ok).length;
    let h = `<details class="engdet"${nb ? ' open' : ''}><summary>Apšvietimas – ${nb ? nb + ' ' + pl(nb, 'patalpa per tamsi', 'patalpos per tamsios', 'patalpų per tamsių') : 'atitinka normą'}</summary>`;
    h += `<table class="engtbl"><tr><th>Patalpa</th><th title="Normuojama apšvieta, lx">Norma</th><th title="Vidutinė apšvieta, lx (šviesos srauto metodas)">lx</th><th title="Šviestuvų skaičius ir bendras srautas, klm">Šviest.</th><th title="Toliausias patalpos taškas iki artimiausio šviestuvo, m (≤ 4 m)">m</th></tr>`;
    LX.forEach((x) => {
      h += `<tr${x.ok ? '' : ' style="color:#c62828"'}><td>${esc(x.name)}</td><td>${x.req}</td><td><b>${Math.round(x.E)}</b></td><td>${x.n} · ${N.fmtN(x.flux / 1000, 1)}</td><td>${x.n ? N.fmtN(x.dmax / 100, 1) : '—'}</td></tr>`;
    });
    h += '</table>';
    LX.filter((x) => !x.ok).forEach((x) => {
      const why = [x.dark ? `${Math.round(x.E)} lx < ${x.req} lx` : '', x.farBad ? `iki šviestuvo ${x.n ? N.fmtN(x.dmax / 100, 1) + ' m' : '–'} > 4 m` : ''].filter(Boolean).join(', ');
      h += `<div class="warn" style="margin-top:6px">${esc(x.name)}: ${esc(why)}. <button class="btn sm" data-engfix="lux:${x.room}" title="Padidinamas srautas ir, jei reikia, pridedami šviestuvai (vienas atšaukimo žingsnis)">Pataisyti</button></div>`;
    });
    const X = Eng.LUX;
    h += `<p class="mu" style="font-size:12px">Šviesos srauto metodas: E = Φ · UF · MF / A, MF ${N.fmtN(X.MF, 2)}, UF pagal patalpos indeksą (lubos 0,7, sienos 0,5, grindys 0,2; prielaida – tikslinama). Lubinių šviestuvų srautas parinktas iki ${X.lmMax} lm; pakabinamas – ${X.lm.pendant} lm. Norma: ${esc(X.src)} – apatinė intervalo riba; atstumas iki artimiausio šviestuvo ≤ 4 m. „Pataisyti“ pirmiausia padidina srautą, tada prideda šviestuvų.</p></details>`;
    return h;
  }
  /** Vėdinimo oro balansas (dabartinis aukštas), rekuperatoriaus darbo taškas ir slėgis iki toliausio difuzoriaus. */
  function balHTML(app, vs) {
    const B = vs && vs.bal;
    if (!B) return '';
    const p = app.p, f1 = (v) => N.fmtN(v, 1);
    const rn = (id) => { const r = p.rooms.find((x) => x.id === id); return r ? r.name || RT(r).name : '—'; };
    let h = `<details class="engdet"><summary>Oro balansas – ${B.recup ? `tiekiama ${B.S}, šalinama ${B.E} m³/h` : `reikia ${B.reqS} / ${B.reqE} m³/h`}</summary>`;
    const rs = B.rows.filter((r) => r.li === app.level);
    if (rs.length) {
      h += `<table class="engtbl"><tr><th>Patalpa</th><th title="Norma (STR 2.09.02 11 priedas), m³/h: tiekimas / šalinimas">Norma</th><th title="Projektinis tiekimas, m³/h">T</th><th title="Projektinis šalinimas, m³/h">Š</th></tr>`;
      rs.forEach((r) => { h += `<tr title="${esc(r.rule)}"><td>${esc(r.name)}</td><td>${r.reqS ? 'T ' + r.reqS : ''}${r.reqS && r.reqE ? ' / ' : ''}${r.reqE ? 'Š ' + r.reqE : ''}${!r.reqS && !r.reqE ? '—' : ''}</td><td>${r.desS || ''}</td><td>${r.desE || ''}</td></tr>`; });
      h += '</table>';
    }
    h += `<p class="mu" style="margin-top:6px">Visas namas: norma – tiekti ≥ ${B.reqS}, šalinti ≥ ${B.reqE} m³/h; komforto kiekiai ${B.S0} / ${B.E0} m³/h.`;
    if (B.recup && B.side) h += ` Subalansuota: ${B.side === 'sup' ? 'tiekimas padidintas' : 'šalinimas padidintas'} ×${N.fmtN(B.k, 2)} iki ${B.S} m³/h.`;
    h += ` 0,5 karto per valandą – ${B.ach} m³/h.</p>`;
    const P = B.press;
    if (B.recup && P) {
      h += `<div class="kpi"><div class="hi"><b>${B.unit} m³/h</b><span>rekuperatorius</span></div><div><b>${B.S} m³/h</b><span>projektinis srautas</span></div><div><b>${P.pUnit} Pa</b><span>išorinis slėgis</span></div></div>`;
      const row = (lab, x) => (x ? `<tr><td>${lab}<br><span class="mu">${esc(rn(x.room))}</span></td><td>${f1(x.L)}</td><td>${Math.round(x.fr + x.loc)}</td><td>${x.term}</td><td><b>${x.dp}</b></td></tr>` : '');
      h += `<table class="engtbl"><tr><th>Toliausias difuzorius</th><th title="Kelias nuo rekuperatoriaus, m">m</th><th title="Ortakių trintis ir vietiniai nuostoliai, Pa">Ortak.</th><th title="Difuzorius, Pa">Dif.</th><th>Pa</th></tr>${row('Tiekimas', P.sup)}${row('Šalinimas', P.ext)}</table>`;
      h += `<p class="mu" style="font-size:12px">Išorinis slėgis: tiekimo pusė ${P.pSup} Pa (su lauko oro ortakiu ${P.fresh ? P.fresh.dp : 0} Pa ir slopintuvu ${Eng.VENT_DUCT.silencer} Pa), šalinimo – ${P.pExt} Pa. Ortakiai: ${(B.ducts || []).map((d) => `Ø${d.d} – ${f1(d.L)} m`).join(', ')}. Skersmuo parinktas pagal greitį: atšakos ≤ ${Eng.VENT_DUCT.vBranch} m/s, magistralės ≤ ${Eng.VENT_DUCT.vMain} m/s (didžiausias ${f1(B.vmax)} m/s). Rekuperatorius parinktas su 25 % atsarga.</p>`;
    }
    h += `<p class="mu" style="font-size:12px">Norma: ${esc(B.src)} – tiekti ≥ 0,28 l/s m², šalinti: virtuvė ir virtuvės niša 10 l/s, vonia, tualetas ir skalbykla 8 l/s; lauko oro paėmimas ir išmetimas – ne arčiau kaip 1,5 m. Miegamiesiems – 7 l/s žmogui (EN 16798-1, prielaida – tikslinama).</p></details>`;
    return h;
  }
  function trenchHTML(app) {
    const T = Eng.trenches(app.p);
    if (!T || !T.routes.length) return '';
    let h = `<div><h3>Lauko tinklai ir tranšėjos</h3><p class="mu">Nuo namo įvadų iki ${T.guessed ? 'gatvės (pusė numanoma – pasirinkite sklypo skiltyje „Gatvė“)' : 'gatvės'}. Rodoma sklypo plane (žingsnis „Aplinka“).</p><table class="engq">`;
    T.routes.forEach((r) => { h += `<tr><td><b style="color:${Eng.TRENCH[r.t].col}">${esc(r.name)}</b><br><span class="mu">${esc(r.from)} → ${esc(r.to)}${r.shared ? `; ${N.fmtN(r.Lshared, 1)} m – vandentiekio tranšėjoje` : ''}</span></td><td style="text-align:right;white-space:nowrap">${N.fmtN(r.cab != null ? r.cab : r.L, 1)} m<br><span class="mu">${N.fmtN(r.t === 'sewer' ? r.depthEnd : r.depth, 1)} m · ${N.fmtN(r.V, 1)} m³</span></td></tr>`; });
    h += `<tr><td><b>Iš viso iškasti</b></td><td style="text-align:right"><b>${N.fmtN(T.V, 1)} m³</b></td></tr></table>`;
    if (T.shared) h += `<p class="mu" style="font-size:12px">Vandentiekis ir elektros kabelis – vienoje tranšėjoje (kabelis vamzdyje 0,8 m gylyje, ≥ ${N.fmtN(Eng.TRENCH_SEP, 2)} m nuo vandentiekio): iškasama ~${N.fmtN(T.shared.saved, 1)} m³ mažiau.</p>`;
    h += `<div class="chips"><button class="chip${app.trenchOn === false ? '' : ' on'}" data-eng="trtog">Rodyti sklypo plane</button><button class="chip${Eng.TRENCH_SHARED(app.p) ? ' on' : ''}" data-eng="trshare" title="Elektros kabelis klojamas vandentiekio tranšėjoje">Vanduo ir elektra – viena tranšėja</button></div></div>`;
    return h;
  }
  Eng.trenchHTML = trenchHTML;
  // sklypo plane (žingsnis „Aplinka“, 0 aukštas) – tranšėjų sluoksnis
  if (N.Plan2D && N.Plan2D.prototype.render) {
    const P2 = N.Plan2D.prototype, o0 = P2.render;
    P2.render = function (...a) {
      const r = o0.apply(this, a);
      try {
        if (this.p && this.li === 0 && this.app && this.app.step === 'ext' && this.app.trenchOn !== false) {
          const g = this.svg && this.svg.querySelector(':scope > g');
          const h = g && Eng.trenchSVG(this.p, this.view.s);
          if (h) g.insertAdjacentHTML('beforeend', h);
        }
      } catch (e) { console.warn('Tranšėjų sluoksnis', e); }
      return r;
    };
  }

  /* ================= SKYDO SCHEMA ================= */
  const LOADK = { hob: 7.4, oven: 3.5, dw: 2.2, washer: 2.3, dryer: 2.5, hp: 5, recup: 0.3, sauna: 9, ev: 11, s400: 6 };
  const DEMK = { hob: 0.6, oven: 0.5, dw: 0.6, washer: 0.6, dryer: 0.6, hp: 1, recup: 1, sauna: 1, ev: 1, s400: 0.4 };
  const LW = { light: 0.06, pendant: 0.08, spot: 0.01, lwall: 0.04, 'light-out': 0.03, bollard: 0.02 };
  const MAINS = [16, 20, 25, 32, 40, 50, 63];
  /** Grandinės apkrova (kW) ir skaičiuojamoji (su vienalaikiškumo koeficientu). */
  function cLoad(c, byId) {
    const P = c.pts.map((id) => byId.get(id)).filter(Boolean);
    if (c.kind === 'ded') { const k = LOADK[c.key] || 3; return [k, k * (DEMK[c.key] || 0.6)]; }
    if (c.kind === 'light') {
      const k = P.reduce((s, q) => s + (q.t === 'strip' ? 0.01 * (q.len || 300) / 100 : LW[q.t] || 0), 0) + (c.extra || []).length * 0.06;
      return [Math.max(0.05, k), Math.max(0.05, k) * 0.9];
    }
    const g = grpOf(c);
    const per = { kitchen: 0.9, wet: 0.6, out: 1, gen: 0.3 }[g] || 0.3;
    const k = Math.min(3.6, P.length * per);
    return [k, k * ({ kitchen: 0.5, wet: 0.4, out: 0.3, gen: 0.35 }[g] || 0.35)];
  }
  /** Skydo sandara: nuotėkio relių grupės, automatiniai jungikliai, fazės, įvado galia. */
  Eng.board = (p, d) => {
    d = d || Eng.view(p);
    if (!d || !(d.circuits || []).length) return null;
    const byId = new Map((d.elec || []).map((q) => [q.id, q]));
    const rn = (id) => { const r = p.rooms.find((x) => x.id === id); return r ? r.name || RT(r).name : ''; };
    const C = d.circuits.map((c) => {
      const [load, dem] = cLoad(c, byId);
      const rooms = [...new Set(c.pts.map((id) => byId.get(id) || {}).filter((q) => !q.out).map((q) => q.room).filter(Boolean).map(rn).filter(Boolean))];
      const out = c.pts.some((id) => (byId.get(id) || {}).out);
      const curve = ['hp', 'recup', 'ev'].includes(c.key) ? 'C' : 'B';
      return { c, load, dem, rooms: rooms.join(', ') + (out ? (rooms.length ? ', lauke' : 'Lauke') : ''), brk: (c.ph === 3 ? '3×' : '') + curve + c.a };
    });
    // fazių balansas: trifazės – po trečdalį, vienfazės – į mažiausiai apkrautą fazę
    const ph = [0, 0, 0];
    C.filter((x) => x.c.ph === 3).forEach((x) => { x.phase = 'L1–L3'; ph.forEach((v, i) => (ph[i] += x.dem / 3)); });
    C.filter((x) => x.c.ph !== 3).sort((a, b) => b.dem - a.dem).forEach((x) => { const i = ph.indexOf(Math.min(...ph)); ph[i] += x.dem; x.phase = 'L' + (i + 1); });
    // nuotėkio relės: EV ir šilumos siurblys – atskiros A tipo; skalbimo, džiovinimo ir indaplovė – bendra A tipo; kitos – po 4
    const groups = [];
    const take = (f) => C.filter((x) => !x.g && f(x));
    const grp = (list, o) => { if (!list.length) return; list.forEach((x) => (x.g = true)); groups.push(Object.assign({ list }, o)); };
    take((x) => x.c.key === 'ev').forEach((x) => grp([x], { type: 'A', note: 'elektromobiliui' }));
    take((x) => x.c.key === 'hp').forEach((x) => grp([x], { type: 'A', note: 'šilumos siurbliui' }));
    grp(take((x) => ['washer', 'dryer', 'dw'].includes(x.c.key)), { type: 'A', note: 'buitinei technikai' });
    const t3 = take((x) => x.c.ph === 3);
    for (let i = 0; i < t3.length; i += 2) grp(t3.slice(i, i + 2), { type: 'A' });
    // apšvietimą ir rozetes paskirstome per skirtingas reles, kad suveikus vienai neliktų tamsu visame aukšte
    const lt = take((x) => x.c.kind === 'light'), so = take((x) => x.c.kind !== 'light');
    const nG = Math.max(1, Math.ceil((lt.length + so.length) / 4));
    const bins = Array.from({ length: nG }, () => []);
    lt.forEach((x, i) => bins[i % nG].push(x));
    so.forEach((x) => { const b = bins.filter((q) => q.length < 4).sort((a, b2) => a.length - b2.length)[0] || bins[bins.length - 1]; b.push(x); });
    bins.forEach((b) => grp(b, { type: 'A' }));
    groups.forEach((g, i) => {
      g.id = 'Q' + (i + 1);
      g.poles = g.list.some((x) => x.c.ph === 3) ? 4 : 2;
      const I = g.list.reduce((s, x) => s + (x.c.ph === 3 ? x.dem / 0.69 : x.dem / 0.23), 0);
      g.a = I > 32 ? 63 : g.list.length >= 2 || I > 20 ? 40 : 25;
    });
    // bendras vienalaikiškumo koeficientas namui (ne visi galingi prietaisai veikia kartu; EV – su apkrovos valdymu)
    const KS = 0.6;
    const total = C.reduce((s, x) => s + x.load, 0), demand = ph.reduce((s, v) => s + v, 0) * KS;
    const Imax = (Math.max(...ph) * KS) / 0.23;
    const main = MAINS.find((a) => a >= Imax * 1.05) || 63;
    return { list: C, groups, ph, total, demand, main, mainKW: Math.round(0.69 * main * 10) / 10 };
  };
  /** Vienlinijinė skydo schema (SVG). */
  Eng.boardSVG = (p, d, B) => {
    B = B || Eng.board(p, d);
    if (!B) return null;
    const CW = 62, GAP = 18, X0 = 190, MAXW = 1300;
    const ink = '#1f2329', mu = '#5d6573';
    const PHC = { L1: '#8a5a2b', L2: '#111317', L3: '#7d838c', 'L1–L3': '#2340ff' };
    const T = (x, y, s, o = {}) => `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" font-family="Inter,Arial,sans-serif" font-size="${o.fz || 11}" font-weight="${o.w || 400}" fill="${o.c || ink}" text-anchor="${o.a || 'middle'}"${o.rot ? ` transform="rotate(${o.rot} ${(+x).toFixed(1)} ${(+y).toFixed(1)})"` : ''}>${esc(s)}</text>`;
    // eilutės
    const rows = [[]];
    let cx = X0;
    B.groups.forEach((g) => {
      const w = g.list.length * CW;
      if (cx + w > MAXW && rows[rows.length - 1].length) { rows.push([]); cx = 60; }
      rows[rows.length - 1].push({ g, x: cx, w });
      cx += w + GAP;
    });
    const RH = 560, TOP = 40;
    const width = Math.max(...rows.map((r) => r.reduce((m, q) => Math.max(m, q.x + q.w), 0))) + 30;
    const height = TOP + rows.length * RH + 70;
    let s = '';
    // įvadas
    const BY0 = TOP + 40;
    s += `<path d="M30 ${TOP - 20}V${BY0}" stroke="${ink}" stroke-width="2.4"/>`;
    s += `<rect x="18" y="${TOP + 2}" width="24" height="26" fill="#fff" stroke="${ink}" stroke-width="1.6"/><path d="M24 ${TOP + 24}L36 ${TOP + 6}" stroke="${ink}" stroke-width="1.6"/>`;
    s += T(50, TOP - 6, 'Įvadas 3×400 V', { a: 'start', w: 700 }) + T(50, TOP + 10, `Įvadinis jungiklis 3×${B.main} A`, { a: 'start' }) + T(50, TOP + 24, 'Viršįtampių ribotuvas T1+T2', { a: 'start', c: mu, fz: 10 });
    s += `<path d="M30 ${BY0 + 18}h-10l10 12l10 -12z" fill="none" stroke="${mu}" stroke-width="1"/>` + T(30, BY0 + 44, 'PE', { c: mu, fz: 9 });
    rows.forEach((row, ri) => {
      const BY = TOP + 40 + ri * RH;
      const x1 = row[row.length - 1].x + row[row.length - 1].w;
      const xs = ri === 0 ? 30 : 40;
      s += `<path d="M${xs} ${BY}H${x1}" stroke="${ink}" stroke-width="3.2"/>`;
      if (ri > 0) s += T(44, BY - 8, 'Tęsinys', { a: 'start', c: mu, fz: 10 });
      row.forEach(({ g, x, w }) => {
        const mid = x + w / 2;
        // nuotėkio relė
        s += `<path d="M${mid} ${BY}V${BY + 22}" stroke="${ink}" stroke-width="1.6"/>`;
        s += `<rect x="${x + 4}" y="${BY + 22}" width="${w - 8}" height="40" rx="4" fill="#f4f6fb" stroke="#2340ff" stroke-width="1.4"/>`;
        s += T(mid, BY + 38, w > 70 ? `${g.id} · ${g.a} A ${g.poles}P` : `${g.id} ${g.a} A`, { w: 700, fz: w > 70 ? 11 : 10 });
        s += T(mid, BY + 53, w > 70 ? `30 mA, ${g.type} tipo${g.note && w > 190 ? ' – ' + g.note : ''}` : `${g.poles}P 30 mA`, { c: mu, fz: 9.5 });
        const sb = BY + 76;
        s += `<path d="M${mid} ${BY + 62}V${sb}M${x + CW / 2} ${sb}H${x + w - CW / 2}" stroke="${ink}" stroke-width="1.6"/>`;
        g.list.forEach((it, i) => {
          const c = it.c, X = x + CW / 2 + i * CW;
          const y0 = sb, yb = sb + 22;
          s += `<path d="M${X} ${y0}V${yb}" stroke="${ink}" stroke-width="1.4"/>`;
          s += `<rect x="${X - 7}" y="${yb}" width="14" height="22" fill="#fff" stroke="${ink}" stroke-width="1.4"/><path d="M${X - 4} ${yb + 18}L${X + 4} ${yb + 4}" stroke="${ink}" stroke-width="1.4"/>`;
          s += `<path d="M${X} ${yb + 22}V${yb + 120}" stroke="${PHC[it.phase] || ink}" stroke-width="1.4"/>`;
          s += `<path d="M${X - 4} ${yb + 114}L${X} ${yb + 122}L${X + 4} ${yb + 114}" fill="none" stroke="${PHC[it.phase] || ink}" stroke-width="1.4"/>`;
          s += `<rect x="${X - 25}" y="${yb + 29}" width="50" height="75" fill="#fff"/>`; // numeris ir duomenys – ne ant laido linijos
          s += T(X, yb + 40, 'C' + c.n, { w: 700, fz: 11.5 });
          s += T(X, yb + 58, it.brk, { fz: 10 });
          s += T(X, yb + 72, it.phase, { fz: 10, w: 700, c: PHC[it.phase] || ink });
          s += T(X, yb + 86, N.fmtN(it.load, it.load < 1 ? 2 : 1) + ' kW', { fz: 10, c: mu });
          s += T(X, yb + 100, c.cab.replace('x', '×').replace('.', ','), { fz: 9.5, c: mu });
          const ty = yb + 130;
          const name = c.name.length > 58 ? c.name.slice(0, 57) + '…' : c.name;
          const rooms = it.rooms.length > 66 ? it.rooms.slice(0, 65) + '…' : it.rooms; // RH 560: po rodykle lieka ~330 px
          s += T(X - 9, ty, name, { a: 'start', rot: 90, w: 700, fz: 10.5 });
          if (rooms) s += T(X + 4, ty, rooms, { a: 'start', rot: 90, fz: 9.5, c: mu });
          s += T(X + 16, ty, `${c.len || 0} m`, { a: 'start', rot: 90, fz: 9.5, c: mu });
        });
      });
    });
    const fy = TOP + rows.length * RH + 20;
    s += T(30, fy, `Įrengtoji galia ${N.fmtN(B.total, 1)} kW · skaičiuojamoji ${N.fmtN(B.demand, 1)} kW · fazės L1 ${N.fmtN(B.ph[0], 1)} / L2 ${N.fmtN(B.ph[1], 1)} / L3 ${N.fmtN(B.ph[2], 1)} kW`, { a: 'start', w: 700, fz: 12 });
    s += T(30, fy + 20, `Rekomenduojamas įvadas 3×${B.main} A (leistinoji galia ≈ ${N.fmtN(B.mainKW, 1)} kW). ${B.groups.length} ${pl(B.groups.length, 'nuotėkio relė', 'nuotėkio relės', 'nuotėkio relių')}, ${B.list.length} ${pl(B.list.length, 'automatinis jungiklis', 'automatiniai jungikliai', 'automatinių jungiklių')}.`, { a: 'start', fz: 11, c: mu });
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="background:#fff">${s}</svg>`, w: width, h: height };
  };

  Eng.showBoard = (app) => {
    const p = app.p;
    const d = Eng.view(p);
    const B = d && Eng.board(p, d);
    const S = B && Eng.boardSVG(p, d, B);
    if (!S) { app.toast('Nėra grandinių – pirmiausia nubraižykite kambarius.'); return; }
    app.dialog(`<h2>Skydo schema</h2><p class="mu">Vienlinijinė elektros skydo schema: nuotėkio srovės relės (30 mA), automatiniai jungikliai, kabeliai, fazės ir apkrovos. Automatinis pasiūlymas – ne darbo projektas.</p><div class="engsld fit">${S.svg}</div><div class="row" style="margin-top:12px"><button class="btn" type="button" data-engfit="1">Tikras dydis</button><button class="btn" value="svg">Atsisiųsti SVG</button><button class="btn pri" value="no">Uždaryti</button></div>`, (v) => {
      if (v !== 'svg') return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([S.svg], { type: 'image/svg+xml' }));
      a.download = 'skydo-schema.svg';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
    // numatytai schema telpa į langą; „Tikras dydis“ – stambiau, slenkama horizontaliai
    const box = document.querySelector('#dlgf .engsld'), bt = document.querySelector('#dlgf [data-engfit]');
    if (box && bt) bt.onclick = () => { const fit = box.classList.toggle('fit'); bt.textContent = fit ? 'Tikras dydis' : 'Sutalpinti į langą'; };
  };
  /* ================= ELEKTROS PATIKRA ================= */
  /** Įspėjimai pagal HD 60364 ir įprastą LT praktiką: { lvl: 'warn'|'info', msg, id?, fix? } */
  Eng.checks = (p, d) => {
    d = d || Eng.view(p);
    if (!d) return [];
    const out = [];
    const E = d.elec || [];
    const byId = new Map(E.map((q) => [q.id, q]));
    const room = (id) => p.rooms.find((r) => r.id === id);
    const rn = (r) => (r ? r.name || RT(r).name : '');
    const wetBox = p.items.filter((it) => /^(shower|bath)/.test(it.cat)).map((it) => { const dm = N.itemDims(it); return { it, poly: G.itemPts(it, dm.w, dm.d) }; });
    E.forEach((q) => {
      const r = room(q.room);
      if (!r || q.out) return;
      const wet = !!RT(r).wet;
      if (q.t === 'socket' && q.lab !== 'RD') {
        if (wet && !q.ip) out.push({ lvl: 'warn', id: q.id, fix: 'ip', msg: `${rn(r)}: rozetė be IP44 drėgnoje patalpoje.` });
        const near = wetBox.find((b) => b.it.level === q.level && G.inPoly([b.it.x, b.it.y], r.pts) && (G.inPoly([q.x, q.y], b.poly) || b.poly.some((v, i) => G.proj(v, b.poly[(i + 1) % b.poly.length], [q.x, q.y]).d < 60)));
        if (near) out.push({ lvl: 'warn', id: q.id, msg: `${rn(r)}: rozetė arčiau kaip 60 cm nuo ${/^bath/.test(near.it.cat) ? 'vonios' : 'dušo'} (1–2 zona) – perkelkite toliau.` });
      }
      if (LIGHTT.has(q.t) && wet && !q.ip && q.t !== 'strip') out.push({ lvl: 'warn', id: q.id, fix: 'ip', msg: `${rn(r)}: šviestuvas be IP44 drėgnoje patalpoje.` });
    });
    const B = Eng.board(p, d);
    (d.circuits || []).forEach((c) => {
      const P = c.pts.map((id) => byId.get(id)).filter(Boolean);
      const nS = P.filter((q) => q.t === 'socket').length, nL = P.filter((q) => LIGHTT.has(q.t)).length + (c.extra || []).length;
      if (c.kind === 'socket' && nS > 8) out.push({ lvl: 'warn', id: P[0] && P[0].id, msg: `C${c.n} ${c.name}: ${nS} ${pl(nS, 'rozetės vieta', 'rozečių vietos', 'rozečių vietų')} vienoje grandinėje (rekomenduojama ≤ 8) – spauskite „Perskirstyti grandines“.` });
      if (c.kind === 'light' && nL > 12) out.push({ lvl: 'warn', id: P[0] && P[0].id, msg: `C${c.n} ${c.name}: ${nL} ${pl(nL, 'šviestuvas', 'šviestuvai', 'šviestuvų')} vienoje grandinėje (rekomenduojama ≤ 12).` });
      const it = B && B.list.find((x) => x.c === c);
      if (it && it.load / (c.ph === 3 ? 0.69 : 0.23) > c.a * 1.0) out.push({ lvl: 'warn', id: P[0] && P[0].id, msg: `C${c.n} ${c.name}: apkrova ${N.fmtN(it.load, 1)} kW viršija ${c.a} A jungiklį.` });
    });
    // dūmų detektoriai kiekviename aukšte
    const levels = p.levels.map((l) => l.idx).filter((i) => indoor(p, i).length);
    levels.forEach((li) => {
      const has = E.some((q) => q.level === li && (q.t === 'smoke' || q.t === 'smokeco')) || p.items.some((it) => it.level === li && it.cat === 'smoke');
      if (!has) out.push({ lvl: 'warn', msg: `${N.levelName(li)}: nėra dūmų detektoriaus (privalomas kiekviename aukšte).` });
      indoor(p, li).filter((r) => r.type === 'bedroom' || r.type === 'kids').forEach((r) => { if (!E.some((q) => q.room === r.id && (q.t === 'smoke' || q.t === 'smokeco')) && !p.items.some((it) => it.cat === 'smoke' && it.level === li && G.inPoly([it.x, it.y], r.pts))) out.push({ lvl: 'warn', msg: `${rn(r)}: nėra dūmų detektoriaus (reikia kiekviename miegamajame).` }); });
    });
    // kambariai su šviestuvais, bet be jungiklio
    levels.forEach((li) => indoor(p, li).forEach((r) => {
      const ls = E.filter((q) => q.room === r.id && q.level === li && LIGHTT.has(q.t) && !q.out);
      if (!ls.length) return;
      const ctl = new Set(E.filter((q) => q.ctrl).flatMap((q) => q.ctrl));
      const free = ls.filter((l) => !ctl.has(l.id));
      if (free.length && !E.some((q) => q.room === r.id && q.level === li && SWT.has(q.t))) out.push({ lvl: 'warn', id: free[0].id, msg: `${rn(r)}: šviestuvas be jungiklio.` });
      if (r.type === 'corridor' || r.type === 'hall') {
        const bb = G.bbox(r.pts);
        if (Math.max(bb.w, bb.h) > 450 && !E.some((q) => q.room === r.id && q.t === 'switch2')) out.push({ lvl: 'info', id: ls[0].id, msg: `${rn(r)}: ilgas koridorius – patogu valdyti šviesą iš dviejų vietų (perjungiami jungikliai).` });
      }
    }));
    // virtuvės darbo zona
    levels.forEach((li) => indoor(p, li).forEach((r) => {
      const kit = p.items.some((it) => it.level === li && (/^kit-base/.test(it.cat) || ['sink', 'base', 'drawer'].includes(kmOf(it))) && G.inPoly([it.x, it.y], r.pts));
      if (!kit) return;
      const n = E.filter((q) => q.room === r.id && q.t === 'socket' && (q.z || 0) >= 90).reduce((s2, q) => s2 + (q.n || 1), 0);
      if (n < 4) out.push({ lvl: 'warn', msg: `${rn(r)}: virš stalviršio tik ${n} ${pl(n, 'lizdas', 'lizdai', 'lizdų')} (rekomenduojama ≥ 4).` });
    }));
    // šildymas: grindys nepadengia nuostolių
    const LSc = d.sum && d.sum.heat && d.sum.heat.loss;
    if (LSc) LSc.warn.forEach((w) => out.push({ lvl: 'warn', msg: w.msg }));
    // apšvieta (šviesos srauto metodas) ir atstumas iki artimiausio šviestuvo
    Eng.lux(p, d).filter((x) => !x.ok).forEach((x) => {
      const m = [];
      if (x.dark) m.push(`apšvieta ~${Math.round(x.E)} lx, reikia ≥ ${x.req} lx (STR 2.02.01 15 lentelė)`);
      if (x.farBad) m.push(`iki artimiausio šviestuvo ${x.n ? N.fmtN(x.dmax / 100, 1) + ' m' : '– šviestuvų nėra'} (≤ 4 m, 216.1 p.)`);
      out.push({ lvl: 'warn', id: x.eids[0], fix: 'lux', room: x.room, msg: `${x.name}: per tamsu – ${m.join('; ')}.` });
    });
    // lubų koordinavimas: šviestuvai, detektoriai ir difuzoriai
    levels.forEach((li) => Eng.ceilingConflicts(p, li, d).forEach((c) => out.push(c)));
    // lauko oro paėmimas ir išmetimas – ne arčiau kaip 1,5 m (STR 2.09.02 36.3.2 p.)
    const ain = (d.vent || []).filter((q) => q.t === 'airin'), aout = (d.vent || []).filter((q) => q.t === 'airout');
    ain.forEach((a) => aout.forEach((b) => { const g = G.dist([a.x, a.y], [b.x, b.y]); if (a.level === b.level && g < Eng.VENT_NORM.airGap - 0.5) out.push({ lvl: 'err', id: b.id, msg: `Lauko oro paėmimas ir oro išmetimas tik ${N.fmtN(g / 100, 2)} m vienas nuo kito – reikia ne mažiau kaip ${N.fmtN(Eng.VENT_NORM.airGap / 100, 1)} m (STR 2.09.02 36.3.2 p.).` }); }));
    if (B) out.push({ lvl: 'info', msg: `Rekomenduojamas įvadas 3×${B.main} A (≈ ${N.fmtN(B.mainKW, 1)} kW), skaičiuojamoji galia ${N.fmtN(B.demand, 1)} kW.` });
    return out;
  };

  /* ================= MĖNESINIS ENERGIJOS BALANSAS (EN ISO 13790 / 52016-1, supaprastintai) ================= */
  /* Klimatas – vienas šaltinis su norms.js (N.STR_ENERGY): STR 2.01.02:2016 2 priedo 2.6 lentelė (D1-209, 2025-12-23) – mėnesio
     temperatūros ir dienos, θiH 20 °C (2.4 lentelė); saulė – 2.33–2.35 lentelės (a·γ² + b·γ + c, W/m²); vidiniai išsiskyrimai – 2.4 lentelė;
     η = (1 − γ^a) / (1 − γ^(a+1)), a = 1 + τ/15, τ = Cm / H. Čia tik rodymas – skaičiai tie patys kaip energijos skydelio. */
  const STRC = () => (N.STR_ENERGY && N.STR_ENERGY.climate) || { T: [], days: [], ti: 20 };
  Eng.CLIMATE = {
    src: 'STR 2.01.02:2016 2 priedo 2.6 lentelė (D1-209, 2025-12-23), visai Lietuvai',
    solSrc: 'STR 2.01.02:2016 2 priedo 2.33–2.35 lentelės',
    get T() { return STRC().T; },
    get days() { return STRC().days; },
    get ti() { return STRC().ti; },
    names: ['Sausis', 'Vasaris', 'Kovas', 'Balandis', 'Gegužė', 'Birželis', 'Liepa', 'Rugpjūtis', 'Rugsėjis', 'Spalis', 'Lapkritis', 'Gruodis'],
    short: ['Sau', 'Vas', 'Kov', 'Bal', 'Geg', 'Bir', 'Lie', 'Rgp', 'Rgs', 'Spa', 'Lap', 'Grd'],
  };
  /** Mėnesio saulės energija plotui (kWh/m²) pagal azimutą ir pasvirimą – STR 2.33–2.35 lentelės, kaip norms.js. */
  function solMonth(S, az, tilt, m) {
    az = ((az % 360) + 360) % 360;
    const k = Math.floor(az / 45) % 8, t = (az - k * 45) / 45;
    const I = (d) => { const c = S.sol[m][d]; return Math.max(0, c[0] * tilt * tilt + c[1] * tilt + c[2]); };
    return ((I(k) * (1 - t) + I((k + 1) % 8) * t) * 24 * S.climate.days[m]) / 1000;
  }
  /** Mėnesinis šildymo poreikis: Q = Qnuost − η·(Qvid + Qsaulės); H, plotai, langai ir konstantos – iš N.Norms.energy ir N.STR_ENERGY. */
  Eng.monthly = (p, e) => {
    e = e || (N.Norms && N.Norms.energy(p));
    const S = N.STR_ENERGY;
    if (!e || !e.solW || !S || !S.climate || !S.sol) return null;
    const K = S.climate;
    const qIntW = (S.people.w * S.people.h) / 24 / S.people.area + (S.psiE * S.fE * 1000) / 8760; // W/m²
    const a = e.aGain || 1 + (S.Cm * e.Ah) / 3.6 / Math.max(1e-6, e.H) / 15;
    let DD = 0;
    const months = K.T.map((Te, m) => {
      const h = K.days[m] * 24;
      if (Te < K.ti) DD += (K.ti - Te) * K.days[m];
      const Qht = Math.max(0, (e.H * (K.ti - Te) * h) / 1000);
      const Qint = (qIntW * e.Ah * h) / 1000;
      const Qsol = e.solW.reduce((s2, w) => s2 + w[1] * solMonth(S, w[0], w[2] == null ? 90 : w[2], m), 0);
      const Qgn = Qint + Qsol;
      const gam = Qht > 0 ? Qgn / Qht : Infinity;
      const eta = Qht <= 0 ? 0 : Math.abs(gam - 1) < 1e-6 ? a / (a + 1) : (1 - Math.pow(gam, a)) / (1 - Math.pow(gam, a + 1));
      const Q = Math.max(0, Qht - eta * Qgn);
      return { m, Te, h, Qht, Qint, Qsol, gam, eta, Q };
    });
    const Q = months.reduce((s2, x) => s2 + x.Q, 0);
    return { months, Q, qh: Q / e.Ah, annual: e.Qh, qhA: e.qh, diff: e.Qh > 0 ? (Q - e.Qh) / e.Qh : 0, DD, a, Ah: e.Ah, H: e.H, src: Eng.CLIMATE.src, solSrc: Eng.CLIMATE.solSrc };
  };
  /** Nedidelė mėnesinio šildymo poreikio stulpelinė diagrama (energijos skydeliui) su lentele. */
  Eng.monthlyHTML = (p, e) => {
    const M = Eng.monthly(p, e);
    if (!M) return '';
    const K = Eng.CLIMATE, W0 = 300, H0 = 112, top = 14, base = 92, bw = (W0 - 4) / 12;
    const mx = Math.max(1, ...M.months.map((x) => x.Q));
    const imax = M.months.reduce((b, x, i) => (x.Q > M.months[b].Q ? i : b), 0);
    let bars = '';
    M.months.forEach((x, i) => {
      const hh = ((base - top) * x.Q) / mx, x0 = 2 + i * bw + 1, w = bw - 2, y0 = base - hh;
      const r = Math.min(4, w / 2, hh);
      const d = hh < 0.5 ? '' : `M${x0.toFixed(1)} ${base}V${(y0 + r).toFixed(1)}Q${x0.toFixed(1)} ${y0.toFixed(1)} ${(x0 + r).toFixed(1)} ${y0.toFixed(1)}H${(x0 + w - r).toFixed(1)}Q${(x0 + w).toFixed(1)} ${y0.toFixed(1)} ${(x0 + w).toFixed(1)} ${(y0 + r).toFixed(1)}V${base}Z`;
      const tip = `${K.names[i]}: ${Math.round(x.Q)} kWh (lauke ${N.fmtN(x.Te, 1)} °C)`;
      // pataikymo zona – visas stulpelio plotis ir aukštis
      bars += `<g><title>${esc(tip)}</title><rect x="${(2 + i * bw).toFixed(1)}" y="${top}" width="${bw.toFixed(1)}" height="${base - top + 16}" fill="transparent"/>${d ? `<path d="${d}" class="emb"/>` : ''}<text x="${(x0 + w / 2).toFixed(1)}" y="${base + 12}" class="eml">${K.short[i]}</text></g>`;
    });
    const xm = N.clamp(2 + imax * bw + bw / 2, 24, W0 - 24), ym = base - ((base - top) * M.months[imax].Q) / mx - 4;
    bars += `<text x="${xm.toFixed(1)}" y="${ym.toFixed(1)}" class="emv">${Math.round(M.months[imax].Q)} kWh</text>`;
    const svg = `<svg class="emon" viewBox="0 0 ${W0} ${H0}" style="width:100%;height:auto;display:block;max-width:420px" role="img" aria-label="Šildymo poreikis pagal mėnesius, kWh"><style>.emb{fill:light-dark(#e8710a,#e76624)}.eml,.emv{font:9px Inter,system-ui,sans-serif;text-anchor:middle;fill:currentColor}.eml{opacity:.65}.emv{font-weight:600}</style><line x1="2" y1="${base}" x2="${W0 - 2}" y2="${base}" stroke="currentColor" stroke-opacity=".25" stroke-width="1"/>${bars}</svg>`;
    const dif = Math.round(M.diff * 100);
    let h = `<p class="mu" style="margin-top:10px">Šildymo poreikis pagal mėnesius (mėnesinis metodas):</p>${svg}`;
    h += `<p class="mu" style="font-size:12px">Per metus ${Math.round(M.Q)} kWh (${Math.round(M.qh)} kWh/m²) – ${dif === 0 ? 'tiek pat, kiek' : `${dif > 0 ? 'daugiau' : 'mažiau'} ${Math.abs(dif)} %, nei`} energinės klasės skaičiavimas (${Math.round(M.qhA)} kWh/m²). Klimatas – STR 2.6 lentelė: ${Math.round(M.DD)} ${pl(Math.round(M.DD), "laipsniadienis", "laipsniadieniai", "laipsniadienių")} (20 °C).</p>`;
    h += `<details class="engdet"><summary>Mėnesių lentelė</summary><table class="engtbl"><tr><th>Mėnuo</th><th title="Vidutinė lauko temperatūra">°C</th><th title="Šilumos nuostoliai, kWh">Nuost.</th><th title="Vidaus ir saulės pritekėjimas, kWh">Pritek.</th><th title="Pritekėjimo panaudojimo koeficientas">η</th><th>kWh</th></tr>${M.months.map((x) => `<tr><td>${K.names[x.m]}</td><td>${N.fmtN(x.Te, 1)}</td><td>${Math.round(x.Qht)}</td><td>${Math.round(x.Qint + x.Qsol)}</td><td>${N.fmtN(x.eta, 2)}</td><td><b>${Math.round(x.Q)}</b></td></tr>`).join('')}</table><p class="mu" style="font-size:12px">Temperatūros – ${esc(K.src)}; saulės spinduliuotė – ${esc(K.solSrc)}. Q = Qnuost − η · (Qvidaus + Qsaulės), η = (1 − γ^a) / (1 − γ^(a+1)), a = ${N.fmtN(M.a, 1)} (STR 2 priedas).</p></details>`;
    return h;
  };

  /* ================= SKYDELIS ================= */
  Eng.layersDefault = () => ({ elec: true, plumb: false, vent: false, heat: false });
  Eng.legendHTML = (layers) => {
    const it = (sw, name) => `<span>${sw}${esc(name)}</span>`;
    const ln = (c, dash) => `<i style="border-top:3px ${dash ? 'dashed' : 'solid'} ${c}"></i>`;
    const dot = (c, sq) => `<b style="background:${c};border-radius:${sq ? '3px' : '50%'}"></b>`;
    let h = '';
    if (layers.elec) h += it(dot('#fff;border:2px solid ' + COL.elec), 'Rozetė (dviguba – dvigubas lankas)') + it(dot(COL.elec), 'Galios išvadas prietaisui') + it(dot('#fff;border:2px solid ' + COL.elec), 'Šviestuvas (×)') + it(ln(COL.elec, true), 'Jungiklis → šviestuvas') + it(dot('#1f2329', 1), 'Elektros skydas (ES)') + it(dot('#fff;border:2px solid #c62828'), 'Dūmų detektorius (D), dūmų ir CO (CO)') + it(dot('#fff;border:2px solid #6b4fbb', 1), 'Silpnos srovės: RJ – duomenys, TV, SK – skambutis, VT – telefonspynė');
    if (layers.plumb) h += it(ln(COL.cold), 'Šaltas vanduo') + it(ln(COL.hot), 'Karštas vanduo') + it(ln(COL.sewer, true), 'Nuotekos Ø50 / Ø110') + it(dot(COL.sewer), 'Stovas (S), įvadas (VK)');
    if (layers.vent) h += it(ln(COL.sup), 'Tiekiamas oras (T)') + it(ln(COL.ext), 'Šalinamas oras (Š)') + it(dot('#2d6a4f', 1), 'Rekuperatorius');
    if (layers.heat) h += it(ln(COL.heat, true), 'Grindinio šildymo žiedas') + it(ln(COL.heat), 'Tiekimas iš kolektoriaus (ŠK)');
    return h ? `<div class="englg">${h}</div>` : '';
  };
  const symPrice = (S) => { const pr = priceOf(Object.assign({}, S.o)) || ['ELE-02', S.o.n >= 2 ? 1.5 : 1, 1]; return { t: N.unitPrice(pr[0], pr[1]).t, u: S.o.t === 'strip' ? '/m' : '' }; };
  Eng.paletteHTML = (app) => {
    const cur = app.engPlace;
    let h = `<details class="engdet engpal"${cur ? ' open' : ''}><summary>Simbolių biblioteka – dėti rankiniu būdu</summary>`;
    SYM.forEach((g) => {
      h += `<h4>${esc(g.g)}</h4><div class="engsyms">${g.items.map((S) => { const pr = symPrice(S); return `<button class="${cur === S.k ? 'on' : ''}" data-engsym="${S.k}" title="${esc(S.name)} – ${esc(N.fmtT(pr.t))}${pr.u}"><svg viewBox="-17 -17 34 34" width="30" height="30">${Eng.symIcon(S)}</svg><span>${esc(S.name)}</span><em>${esc(N.fmtT(pr.t))}${pr.u}</em></button>`; }).join('')}</div>`;
    });
    h += `<p class="mu" style="font-size:12px">${cur ? 'Spustelėkite plane – sieniniai simboliai prilimpa prie sienos (Alt – laisvai). Esc – baigti.' : 'Pasirinkite simbolį ir spustelėkite plane. Rankiniai taškai išlieka sugeneravus iš naujo.'}</p></details>`;
    return h;
  };
  /** Simbolio piktograma paletei (tas pats piešinys kaip plane). */
  Eng.symIcon = (S) => {
    const q = Object.assign({ id: '_ic', x: 0, y: 0, ang: 0, level: 0 }, S.o);
    if (q.t === 'strip') q.len = 36;
    const svg = Eng.drawSVG({ items: [], rooms: [], levels: [] }, 0, { elec: true }, { scale: 1.25, data: { elec: [] }, ghost: null, icon: q });
    return svg;
  };
  Eng.panelHTML = (app) => {
    const p = app.p;
    app.engLayers = app.engLayers || Eng.layersDefault();
    const Ly = app.engLayers;
    const stored = !!(p.eng && p.eng.v);
    const d = Eng.view(p);
    const U = utilities(p);
    let h = `<div><h2>Inžinerija</h2><h3>Elektra, vanduo, vėdinimas, šildymas</h3><p class="mu">Automatinis pasiūlymas pagal planą ir baldus: rozetės, jungikliai, šviestuvai, vamzdynai, ortakiai ir šildymas su kiekiais sąmatoje.</p></div>`;
    if (Eng.stale(p)) h += `<div class="warn">Planas pasikeitė – atnaujinti inžineriją?<div class="row" style="margin-top:8px"><button class="btn sm acc" data-eng="gen">Atnaujinti</button></div></div>`;
    else if (!stored) h += `<div class="note">Rodomas automatinis pasiūlymas. Paspauskite „Generuoti elektros, vandens ir vėdinimo planus“ – tada taškus galėsite tempti ir trinti.</div>`;
    const nUser = stored ? (p.eng.elec || []).filter((q) => q.user).length : 0;
    const nMod = stored && p.eng.mods ? (p.eng.mods.removed || []).length + Object.keys(p.eng.mods.set || {}).length : 0;
    h += `<div class="row"><button class="btn acc w" data-eng="gen" title="Elektros (rozetės, jungikliai, šviestuvai, grandinės), vandentiekio, nuotekų, vėdinimo ir šildymo planai pagal planą ir baldus">${stored ? 'Sugeneruoti iš naujo' : 'Generuoti elektros, vandens ir vėdinimo planus'}</button>${stored ? '<button class="btn" data-eng="clear" title="Pašalinti išsaugotą inžineriją">Išvalyti</button>' : ''}</div>`;
    if (nUser || nMod) h += `<p class="mu" style="font-size:12px">Sugeneravus iš naujo išliks ${nUser} ${pl(nUser, 'rankinis taškas', 'rankiniai taškai', 'rankinių taškų')} ir ${nMod} ${pl(nMod, 'pakeitimas', 'pakeitimai', 'pakeitimų')}. <button class="lnk" data-eng="genfresh">Atkurti visiškai automatinį</button></p>`;
    h += `<div><h2>Sluoksniai</h2><div class="chips">${Object.entries(Eng.LAYERS).map(([k, v]) => `<button class="chip${Ly[k] ? ' on' : ''}" data-englayer="${k}"><i class="engdot" style="background:${{ elec: COL.elec, plumb: COL.cold, vent: COL.sup, heat: COL.heat }[k]}"></i>${v}</button>`).join('')}<button class="chip" data-englayer="all">Visi</button></div>${Eng.legendHTML(Ly)}</div>`;
    if (!((N.HEATING || {})[U.heat] || {}).noFloor) h += `<div><h2>Šildymo prietaisai</h2><div class="seg"><button class="${U.emit !== 'rad' ? 'on' : ''}" data-engemit="ufh">Grindinis šildymas</button><button class="${U.emit === 'rad' ? 'on' : ''}" data-engemit="rad">Radiatoriai</button></div></div>`;
    if (!d) return h + '<p class="mu">Nubraižykite kambarius – inžinerija bus pasiūlyta automatiškai.</p>';
    const E = d.elec || [];
    const cnt = (arr, f) => arr.filter(f).length;
    const S = d.sum || {};
    const cable = (d.circuits || []).reduce((s, c) => s + (c.len || 0), 0);
    const nC = (d.circuits || []).length, nS = cnt(E, (q) => q.t === 'socket' || q.t === 's400'), nW = cnt(E, (q) => SWT.has(q.t));
    const nL = cnt(E, (q) => LIGHTT.has(q.t)) + p.items.filter((it) => (N.ITEMS[it.cat] || {}).price === 'ELE-04').length;
    h += `<div><h2>Elektra</h2><div class="kpi"><div class="hi"><b>${nC}</b><span>${pl(nC, 'grandinė', 'grandinės', 'grandinių')}</span></div><div><b>${nS}</b><span>${pl(nS, 'rozetė', 'rozetės', 'rozečių')}</span></div><div><b>${nW}</b><span>${pl(nW, 'jungiklis', 'jungikliai', 'jungiklių')}</span></div><div><b>${nL}</b><span>${pl(nL, 'šviestuvas', 'šviestuvai', 'šviestuvų')}</span></div></div>
      <p class="mu">Kabelių ~${N.fmtN(cable, 0)} m, galios išvadų ${cnt(E, (q) => q.t === 'ded')}. Skydas: ${esc((S.elec && S.elec.panelRoom) || '—')}.</p>`;
    const nLV = cnt(E, (q) => LVT.has(q.t));
    if (nLV) h += `<p class="mu">Silpnų srovių ir saugos taškų: ${nLV} (duomenys, TV, skambutis, detektoriai).</p>`;
    h += `<div class="row"><button class="btn w" data-eng="board">Skydo schema</button><button class="btn" data-eng="ceil" title="Šviestuvai, detektoriai, difuzoriai ir stoglangiai viename brėžinyje">Lubų planas</button>${stored ? '<button class="btn" data-eng="recirc" title="Iš naujo suskirstyti visus taškus į grandines">Perskirstyti grandines</button>' : ''}</div>`;
    const brk = {}; if ((d.circuits || []).length) { const BD = Eng.board(p, d); ((BD && BD.list) || []).forEach((x) => { brk[x.c.n] = x.brk; }); } // tas pats jungiklis kaip skydo schemoje
    if ((d.circuits || []).length) h += `<details class="engdet"><summary>Grandinių sąrašas</summary><table class="engtbl c">${d.circuits.map((c) => `<tr><td>C${c.n}</td><td>${esc(c.name)}</td><td>${brk[c.n] || 'B' + c.a}</td><td>${c.cab.replace('x', '×').replace('.', ',')}</td><td>${c.len || 0} m</td></tr>`).join('')}</table></details>`;
    h += '</div>';
    h += Eng.paletteHTML(app);
    const CH = Eng.checks(p, d);
    const nW2 = CH.filter((c) => c.lvl === 'warn').length;
    h += `<details class="engdet"${nW2 ? ' open' : ''}><summary>Elektros patikra – ${nW2 ? nW2 + ' ' + pl(nW2, 'įspėjimas', 'įspėjimai', 'įspėjimų') : 'pažeidimų nerasta'}</summary><div class="engchk">${CH.map((c) => `<div class="${c.lvl}">${c.id ? `<button class="lnk" data-engsel="${c.id}">${esc(c.msg)}</button>` : esc(c.msg)}${c.fix === 'ip' && stored ? ` <button class="btn sm" data-engfix="ip:${c.id}">Pakeisti į IP44</button>` : ''}${c.fix === 'lux' ? ` <button class="btn sm" data-engfix="lux:${c.room}" title="Padidinamas šviestuvų srautas ir, jei reikia, pridedami šviestuvai (vienas atšaukimo žingsnis)">Pataisyti</button>` : ''}</div>`).join('')}</div></details>`;
    h += luxHTML(app, d);
    const ps = S.plumb || {}, vs = S.vent || {}, hs = S.heat || {};
    const P = (d.plumb || []).filter((q) => q.k === 'ln');
    const plen = (f) => Math.round(P.filter(f).reduce((s2, l) => s2 + (l.len || polyLen(l.pts)), 0) / 100);
    h += `<div><h2>Vanduo ir kanalizacija</h2><div class="kpi"><div class="hi"><b>${ps.fixtures || 0}</b><span>${pl(ps.fixtures || 0, 'vandens taškas', 'vandens taškai', 'vandens taškų')}</span></div><div><b>${plen((l) => l.t === 'cold' || l.t === 'hot')} m</b><span>vandentiekis</span></div><div><b>${plen((l) => l.t === 'sewer') + Math.round((ps.stackV || 0) / 100)} m</b><span>nuotekos</span></div></div>
      <p class="mu">Įvadas ir kolektorius: ${esc(ps.srcRoom || '—')}.${ps.pump ? ' Rūsiui – perpumpavimo stotelė.' : ''}</p></div>`;
    if (vs.recup) h += `<div><h2>Vėdinimas su rekuperacija</h2><div class="kpi"><div class="hi"><b>${vs.unitSize || 0}</b><span>įrenginys, m³/h</span></div><div><b>${vs.sup || 0}</b><span>tiekiama, m³/h</span></div><div><b>${vs.ext || 0}</b><span>šalinama, m³/h</span></div><div><b>${vs.diffusers || 0}</b><span>${pl(vs.diffusers || 0, 'difuzorius', 'difuzoriai', 'difuzorių')}</span></div></div><p class="mu">Rekuperatorius: ${esc(vs.unitRoom || '—')}. 0,5 karto per valandą oro kaita – ${vs.ach || 0} m³/h.</p></div>`;
    else h += `<div><h2>Natūrali ventiliacija</h2><p class="mu">Ventiliacijos kanalų drėgnose patalpose: ${vs.shafts || 0}, tiekimo vožtuvų languose: ${vs.inlets || 0}.</p><div class="warn">Be rekuperacijos sunku pasiekti A++. Įjunkite ją žingsnyje „Išorė ir aplinka“.</div></div>`;
    h += balHTML(app, vs);
    h += clashHTML(app, d);
    if (hs.emit === 'air') h += `<div><h2>Šildymas</h2><p class="mu">Šilumos siurbliai oras–oras šildo patalpas tiesiogiai – vamzdynų nėra. Šilumos poreikis ~${N.fmtN(hs.kW || 0, 1)} kW.</p></div>`;
    else h += `<div><h2>Šildymas</h2><div class="kpi"><div class="hi"><b>${hs.emit === 'rad' ? hs.rads || 0 : hs.loops || 0}</b><span>${hs.emit === 'rad' ? pl(hs.rads || 0, 'radiatorius', 'radiatoriai', 'radiatorių') : pl(hs.loops || 0, 'žiedas', 'žiedai', 'žiedų')}</span></div><div><b>${hs.manifolds || 0}</b><span>${pl(hs.manifolds || 0, 'kolektorius', 'kolektoriai', 'kolektorių')}</span></div><div><b>${N.fmtN(hs.kW || 0, 1)} kW</b><span>šilumos poreikis</span></div></div></div>`;
    h += lossHTML(app, hs);
    // kambariai šiame aukšte
    const rooms = indoor(p, app.level);
    if (rooms.length) {
      const pr = (arr, id, f) => (arr || []).filter((q) => q.room === id && f(q)).length;
      h += `<details class="engdet" open><summary>Patalpos – ${esc(N.levelName(app.level))}</summary><table class="engtbl"><tr><th></th><th title="Rozečių vietos">Roz.</th><th title="Jungikliai">Jung.</th><th title="Šviestuvai">Šv.</th><th title="Vandens taškai">Vand.</th><th title="Difuzoriai">Vėd.</th></tr>${rooms.map((r) => `<tr><td>${esc(r.name || RT(r).name)}</td><td>${pr(d.elec, r.id, (q) => q.t === 'socket') || ''}</td><td>${pr(d.elec, r.id, (q) => SWT.has(q.t)) || ''}</td><td>${pr(d.elec, r.id, (q) => LIGHTT.has(q.t) && !q.out) || ''}</td><td>${pr(d.plumb, r.id, (q) => q.t === 'fix') || ''}</td><td>${pr(d.vent, r.id, (q) => q.t === 'sup' || q.t === 'ext' || q.t === 'shaft') || ''}</td></tr>`).join('')}</table></details>`;
    }
    h += trenchHTML(app);
    const est = app.est ? app.est() : null;
    if (est) {
      const mep = est.lines.filter((l) => l.stage === 'mep').reduce((s2, l) => s2 + l.t, 0);
      h += `<div><h2>Inžinerija sąmatoje</h2><div class="big"><b>${N.fmtT(mep)}</b></div><p class="mu">Kiekiai paimti iš šio plano: kabeliai, vamzdžiai, ortakiai, taškai. Išsamiai – žingsnyje „Sąmata“.</p></div>`;
    }
    const notes = d.notes || {};
    const nn = Object.keys(Eng.LAYERS).filter((k) => Ly[k]).flatMap((k) => notes[k] || []);
    if (nn.length) h += `<div class="note">${nn.map((x) => esc(x)).join('<br>')}</div>`;
    h += `<p class="mu" style="font-size:12px">Tai projektavimo pasiūlymas ir kiekių įvertinimas, ne elektros ar vandentiekio darbo projektas. Galutinius sprendimus turi patvirtinti atestuotas projektuotojas.</p>`;
    return h;
  };
  Eng.pointPanelHTML = (app, id) => {
    const p = app.p;
    const q = Eng.find(p, id);
    if (!q) return Eng.panelHTML(app);
    const lay = Eng.layerOf(p, id);
    const room = p.rooms.find((r) => r.id === q.room);
    const c = q.c && p.eng.circuits ? p.eng.circuits.find((x) => x.n === q.c) : null;
    let name = TNAME[q.t] || 'Taškas';
    if (q.t === 'ded') name = (DED[q.key] || {}).name ? 'Galios išvadas – ' + DED[q.key].name.toLowerCase() : name;
    if (q.t === 'fix') name = FIXNAME[q.ft] || name;
    if (q.t === 'socket') name = q.fbox ? 'Grindų rozečių dėžutė' : q.usb ? 'Rozetė su USB' : q.n >= 2 ? (q.n > 2 ? `Rozečių blokas ×${q.n}` : 'Dviguba rozetė') : 'Rozetė';
    if (q.ip && (q.t === 'socket' || LIGHTT.has(q.t)) && !/IP44/.test(name)) name += ' IP44';
    let h = `<div><h2>${esc(Eng.LAYERS[lay] || 'Inžinerija')}</h2><h3>${esc(name)}</h3><p class="mu">${room ? esc(room.name || RT(room).name) + ', ' : ''}${esc(N.levelName(q.level))}${c ? ` · grandinė C${c.n} – ${esc(c.name)}` : ''}</p></div>`;
    if (q.t === 'socket') h += `<div><h2>Lizdų skaičius</h2><div class="chips">${[1, 2, 3, 4].map((n) => `<button class="chip${(q.n || 1) === n ? ' on' : ''}" data-engn="${n}">${n}</button>`).join('')}</div></div>`;
    if (q.z != null && !q.fbox) h += `<label class="f">Aukštis nuo grindų, cm<input id="f-engz" type="number" min="0" max="250" step="5" value="${q.z}"></label>`;
    if (q.t === 'strip') h += `<label class="f">Juostos ilgis, m<input id="f-englen" type="number" min="0.5" max="30" step="0.5" value="${(q.len || 300) / 100}"></label>`;
    const pr = Eng.layerOf(p, id) === 'elec' ? priceOf(q) : null;
    if (pr) h += `<p class="mu">Kaina sąmatoje: ${esc(N.fmtT(N.unitPrice(pr[0], pr[1]).t * pr[2]))} (${esc(pr[3].toLowerCase())}).</p>`;
    if (q.user) h += '<p class="mu">Rankinis taškas – išliks sugeneravus iš naujo.</p>';
    else if (q.key0) h += `<p class="mu">Automatinis taškas – jo ${['wman', 'dhw', 'unit', 'hman'].includes(q.t) ? 'perkėlimas' : 'perkėlimas ar ištrynimas'} išliks sugeneravus iš naujo${lay !== 'elec' ? ', vamzdynai ir ortakiai bus nutiesti iki naujos vietos' : ''}.</p>`;
    if (q.t === 'sup' || q.t === 'ext') h += `<label class="f">Oro kiekis, m³/h<input id="f-engq" type="number" min="5" max="400" step="5" value="${q.q}"></label>`;
    if (q.t === 'rad') h += `<p class="mu">Radiatorius ~${q.w || 0} W, ilgis ${q.len} cm (22 tipas, 60 cm aukščio).</p>`;
    if (q.t === 'loop') h += `<p class="mu">Žiedų: ${q.n}, bendras ilgis ~${q.len} m.</p>`;
    h += `<div class="row"><button class="btn danger" data-act="del">Ištrinti</button><button class="btn" data-eng="back">Atgal</button></div>`;
    h += `<div class="note">Tempkite tašką plane. Sieniniai taškai prilimpa prie sienos (Alt – laisvai).${lay === 'elec' ? '' : ' Perkėlus tašką, linijos persitvarkys paspaudus „Sugeneruoti iš naujo“.'}</div>`;
    return h;
  };
  Eng.panelClick = (app, b) => {
    const dd = b.dataset;
    const p = app.p;
    if (dd.eng) {
      if (dd.eng === 'gen' || dd.eng === 'genfresh') {
        const g = Eng.regen(p, dd.eng === 'genfresh');
        if (!g) { app.toast('Pirmiausia nubraižykite kambarius.'); return true; }
        p.eng = g;
        app.sel = null;
        app.commit();
        const nu = g.elec.filter((q) => q.user).length;
        app.toast(`Inžinerija sugeneruota: ${g.elec.length} ${pl(g.elec.length, 'elektros taškas', 'elektros taškai', 'elektros taškų')}, ${g.circuits.length} ${pl(g.circuits.length, 'grandinė', 'grandinės', 'grandinių')}${nu ? `, išlaikyta rankinių: ${nu}` : ''}.`);
        return true;
      }
      if (dd.eng === 'recirc') {
        Eng.recircuit(p);
        app.commit();
        app.toast(`Grandinės perskirstytos: ${p.eng.circuits.length}.`);
        return true;
      }
      if (dd.eng === 'board') { Eng.showBoard(app); return true; }
      if (dd.eng === 'ceil') { Eng.showCeiling(app); return true; }
      if (dd.eng === 'trshare') { const st = (app.p.site = app.p.site || {}); st.trenchShared = !Eng.TRENCH_SHARED(app.p); app.commit(); return true; }
      if (dd.eng === 'trtog') { app.trenchOn = app.trenchOn === false; app.renderPanel(); if (app.plan) app.plan.render(); return true; }
      if (dd.eng === 'clear') { p.eng = null; app.sel = null; app.commit(); return true; }
      if (dd.eng === 'back') { app.select(null); return true; }
      if (dd.eng === 'mep3d') { const v = app.v3; if (v && v.mepSet) { v.mepSet({ on: true }); v.fitView(); } else app.toast('3D vaizdas dar kraunasi.'); return true; }
    }
    if (dd.engclash) {
      const c = Eng.clashes(p).list.find((x) => x.id === dd.engclash);
      if (c) Eng.focusClash(app, c);
      return true;
    }
    if (dd.engsym) {
      app.engPlace = app.engPlace === dd.engsym ? null : dd.engsym;
      app.engLayers = app.engLayers || Eng.layersDefault();
      if (app.engPlace) app.engLayers.elec = true;
      app.sel = null;
      app.plan.render();
      app.renderPanel();
      return true;
    }
    if (dd.engsel) {
      const q = Eng.find(p, dd.engsel) || (Eng.view(p).elec || []).find((x) => x.id === dd.engsel);
      if (q && q.level !== app.level) app.setLevel(q.level);
      if (q && p.eng && p.eng.v) app.select({ kind: 'eng', id: q.id });
      else if (q) { app.plan.render(); app.toast('Paspauskite „Generuoti elektros, vandens ir vėdinimo planus“, kad galėtumėte taisyti taškus.'); }
      return true;
    }
    if (dd.engfix) {
      const [k, id] = dd.engfix.split(':');
      const q = Eng.find(p, id);
      if (k === 'lux') {
        const r = Eng.fixLux(p, id);
        if (r) { app.commit(); app.toast(r.added ? `Pridėta ${r.added} ${pl(r.added, 'šviestuvas', 'šviestuvai', 'šviestuvų')}${r.raised ? ', padidintas šviestuvų srautas' : ''}.` : 'Padidintas šviestuvų šviesos srautas.'); }
        else app.toast('Pataisyti nepavyko – patikrinkite patalpą.');
        return true;
      }
      if (q && k === 'ip') { q.ip = true; if (q.t === 'socket' && q.grp !== 'out') q.grp = q.grp === 'kitchen' ? 'kitchen' : 'wet'; p.eng.edited = true; remember(p, q); app.commit(); app.toast('Pakeista į IP44.'); }
      return true;
    }
    if (dd.englayer) {
      app.engLayers = app.engLayers || Eng.layersDefault();
      if (dd.englayer === 'all') { const allOn = Object.keys(Eng.LAYERS).every((k) => app.engLayers[k]); Object.keys(Eng.LAYERS).forEach((k) => (app.engLayers[k] = !allOn)); }
      else app.engLayers[dd.englayer] = !app.engLayers[dd.englayer];
      app.plan.render();
      app.renderPanel();
      return true;
    }
    if (dd.engemit) {
      p.utilities = Object.assign(utilities(p), p.utilities || {}, { emit: dd.engemit });
      if (p.eng && p.eng.v) {
        const C = context(p);
        const h2 = genHeat(C);
        p.eng.heat = h2.items; p.eng.sum.heat = h2.sum; p.eng.notes.heat = h2.notes;
        p.eng.sig = null;
        p._rev = (p._rev || 0) + 1;
        p.eng.sig = Eng.sig(p); p.eng.usig = Eng.usig(p);
      }
      app.engLayers = app.engLayers || Eng.layersDefault();
      app.engLayers.heat = true;
      app.commit();
      return true;
    }
    if (dd.engn && app.sel && app.sel.kind === 'eng') {
      const q = Eng.find(p, app.sel.id);
      if (q) { q.n = +dd.engn; p.eng.edited = true; remember(p, q); app.commit(); }
      return true;
    }
    return false;
  };
  Eng.panelInput = (app, el, live) => {
    if (!app.sel || app.sel.kind !== 'eng') return false;
    const q = Eng.find(app.p, app.sel.id);
    if (!q) return false;
    if (el.id === 'f-engz') { if (!live) { q.z = N.clamp(+el.value || 30, 0, 250); app.p.eng.edited = true; remember(app.p, q); app.commit(); } return true; }
    if (el.id === 'f-englen') { if (!live) { q.len = N.clamp(Math.round(+el.value * 100) || 300, 50, 3000); app.p.eng.edited = true; app.commit(); } return true; }
    if (el.id === 'f-engq') { if (!live) { q.q = N.clamp(Math.round(+el.value || 30), 5, 400); app.p.eng.edited = true; remember(app.p, q); app.commit(); } return true; }
    return false;
  };

  /* ================= PDF ================= */
  const PCSS = `.room{stroke:none;opacity:.35}.zone{opacity:.25}.we{fill:#6b707a}.wi{fill:#9aa0a8}.cut{fill:#fff}.ol{fill:none;stroke:#9aa0a8;stroke-width:1}.lf{stroke-width:1.6}.oa{fill:none;stroke:#b8bcc4;stroke-width:.8;stroke-dasharray:4 3}.og2{stroke:#8fb8e0;stroke-width:1.2}.fs{fill:#fff;stroke:#b8bcc4;stroke-width:.8}.fl2{fill:none;stroke:#b8bcc4;stroke-width:.6}.gl2{stroke:#8fb8e0;stroke-width:1.6}.rug{display:none}.tree,.tree2,.tl{display:none}.roofs{fill:none;stroke:#c8ccd2}.el{fill:#fff;stroke:#e0561b}.elw{stroke:#e0561b}.lt{fill:none;stroke:#c99a1c}.arr{fill:none;stroke:#777;stroke-width:1}.void rect{fill:none;stroke:#b8bcc4;stroke-dasharray:6 4}.void line{stroke:#b8bcc4;stroke-dasharray:6 4}.lb{text-anchor:middle;font-family:Helvetica,Arial,sans-serif;fill:#555a63}.mu2{fill:#8a8f98}.ghost{display:none}.orph{fill:#d4351c}`;
  function svgToJpeg(svgStr, w, h) {
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
        x.drawImage(img, 0, 0, w, h);
        res(c.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => res(null);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
    });
  }
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  /** PDF lapai: kiekvienam aukštui elektros, vandentiekio ir vėdinimo/šildymo planai, gale – kiekių lentelė. */
  Eng.pdfPages = async (doc, p, lt, o) => {
    const money = (o && o.money) || N.fmtMoney; // T33: kainų formatas (su antkainiu – export.js perduoda o.money)
    const lt0 = lt || ((s) => s);
    lt = (s) => lt0(String(s).replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/³/g, '3').replace(/·/g, '-').replace(/→/g, '->').replace(/–/g, '-').replace(/λ/g, 'lambda').replace(/ζ/g, 'dzeta').replace(/Φ/g, 'F').replace(/η/g, 'eta'));
    const d = Eng.forEstimate(p);
    if (!d) return;
    const W = 297, BOT = 199; // R23: žemiausia teksto eilutė (poraštės linija – 201 mm)
    const contPage = (title) => { doc.addPage(); doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23); doc.text(lt(title + ' (tęsinys)'), 14, 16); doc.setFont('helvetica', 'normal'); };
    /** Pastabų blokas per visą lapą: netelpa – visas keliamas į tęsinio lapą (anksčiau eilutės tyliai dingdavo). Grąžina y po bloko. */
    const noteBlock = (title, list, y, sz, lh) => {
      doc.setFontSize(sz); const lines = []; list.forEach((t) => lines.push(...doc.splitTextToSize(lt(t), W - 28)));
      if (y + (lines.length - 1) * lh > BOT) { contPage(title); y = 28; }
      doc.setFont('helvetica', 'normal'); doc.setFontSize(sz); doc.setTextColor(93, 101, 115);
      lines.forEach((ln) => { if (y > BOT) { contPage(title); y = 28; doc.setFontSize(sz); doc.setTextColor(93, 101, 115); } doc.text(ln, 14, y); y += lh; });
      return y;
    };
    /** Siaurasis stulpelis dešinėje (66 mm): netelpančios eilutės tęsiamos kitame lape. */
    const sideText = (title, list, y, sz, lh, x = 220) => {
      list.forEach((t) => { doc.setFontSize(sz); doc.splitTextToSize(lt(t), 66).forEach((ln) => { if (y > BOT) { const c = doc.getTextColor(); contPage(title); doc.setFontSize(sz); doc.setTextColor(c); x = 14; y = 28; } doc.text(ln, x, y); y += lh; }); });
      return { x, y };
    };
    const sheets = [
      { title: 'Elektros planas', layers: { elec: true }, noFurniture: true },
      { title: 'Vandentiekis ir kanalizacija', layers: { plumb: true }, noFurniture: false },
      { title: 'Vėdinimas ir šildymas', layers: { vent: true, heat: true }, noFurniture: true },
    ];
    const levels = p.levels.map((l) => l.idx).filter((i) => indoor(p, i).length).sort((a, b) => a - b);
    const legend = (y, layers) => {
      const rows = [];
      if (layers.elec) rows.push([COL.elec, 'Rozetė, šviestuvas (x), jungiklis', 0], [COL.elec, 'Jungiklis → šviestuvas', 1], ['#1f2329', 'ES – elektros skydas', 2], ['#c62828', 'D / CO – dūmų (ir CO) detektorius', 2], ['#6b4fbb', 'RJ, TV, SK, VT – silpnosios srovės', 2]);
      if (layers.plumb) rows.push([COL.cold, 'Šaltas vanduo', 0], [COL.hot, 'Karštas vanduo', 0], [COL.sewer, 'Nuotekos (S – stovas)', 1], [COL.cold, 'VK – įvadas ir kolektorius', 2]);
      if (layers.vent) rows.push([COL.sup, 'Tiekiamas oras (T, m³/h)', 0], [COL.ext, 'Šalinamas oras (Š, m³/h)', 0]);
      if (layers.heat) rows.push([COL.heat, 'Grindinio šildymo žiedas', 1], [COL.heat, 'ŠK – šildymo kolektorius', 2]);
      doc.setFontSize(8.5);
      rows.forEach(([c, t, k]) => {
        const [r, g, b] = hex(c);
        doc.setDrawColor(r, g, b); doc.setFillColor(r, g, b); doc.setLineWidth(0.7);
        if (k === 2) doc.rect(222, y - 2.2, 4, 3, 'F');
        else if (k === 1) { doc.setLineDashPattern([1.2, 0.8], 0); doc.line(220, y - 0.8, 228, y - 0.8); doc.setLineDashPattern([], 0); }
        else doc.line(220, y - 0.8, 228, y - 0.8);
        doc.setTextColor(60, 64, 72); doc.text(lt(t), 231, y);
        y += 5;
      });
      return y;
    };
    // statybininko versijoje (e1228) – vektoriniai tikslaus mastelio lapai su trasomis, ženklais, žiniaraščiais ir schemomis (statyb-inzinerija.js); paprastoje – schemos kaip iki šiol
    const MS = N.Statyb && N.Statyb.sheetPages && N.Statyb.mepSheets(p).length ? N.Statyb.sheetPages(doc, p, lt0, { a4: true }) : null;
    Eng.pdfPages.sheets = MS;
    if (!MS || !MS.length) for (const li of levels) {
      for (const sh of sheets) {
        if (sh.layers.vent && !sh.layers.heat) continue;
        doc.addPage();
        doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
        doc.text(lt(sh.title + ' – ' + N.levelName(li)), 14, 16);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(93, 101, 115);
        doc.text(lt('Automatinis pasiūlymas pagal planą. Ne darbo projektas.'), 14, 22);
        const pts = [];
        indoor(p, li).forEach((r) => r.pts.forEach((v) => pts.push(v)));
        const bb = G.bbox(pts);
        const pad = 220;
        const vbW = bb.w + 2 * pad, vbH = bb.h + 2 * pad;
        const k = Math.min(200 / vbW, 172 / vbH);
        const pxW = Math.round(vbW * k * 6), pxH = Math.round(vbH * k * 6);
        const sc = pxW / vbW;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bb.x0 - pad} ${bb.y0 - pad} ${vbW} ${vbH}" width="${pxW}" height="${pxH}"><style>${PCSS}</style><g>${N.drawLevel(p, li, { scale: sc * 0.9, noFurniture: sh.noFurniture })}</g>${Eng.drawSVG(p, li, sh.layers, { scale: sc, data: d, circuits: !!sh.layers.elec, userItems: true, routed: true })}</svg>`;
        const img = await svgToJpeg(svg, pxW, pxH);
        if (img) doc.addImage(img, 'JPEG', 14, 28, vbW * k, vbH * k, undefined, 'FAST');
        let y = legend(34, sh.layers) + 4;
        doc.setFontSize(9); doc.setTextColor(17, 19, 23);
        let sx = 218, sxr = W - 14;
        const st = sh.title + ' – ' + N.levelName(li);
        const row = (a, b) => { if (y > BOT) { const fs = doc.getFontSize(); contPage(st); doc.setFontSize(fs); sx = 14; sxr = 81; y = 28; } const fs0 = doc.getFontSize(), room = sxr - sx - (b ? doc.getTextWidth(lt(b)) + 2 : 0); let fs1 = fs0; while (fs1 > 5 && doc.getTextWidth(lt(a)) > room) { fs1 -= 0.2; doc.setFontSize(fs1); } doc.text(lt(a), sx, y); doc.setFontSize(fs0); doc.text(lt(b), sxr, y, { align: 'right' }); y += 4.8; };
        if (sh.layers.elec) {
          // jungiklis – iš tos pačios skydo schemos (Eng.board): anksčiau sąraše visada rašyta „B“, nors skyde C16 (3 taisyklė: vienas skaičius visur)
          const BD = Eng.board(p, d), brk = {}; ((BD && BD.list) || []).forEach((x) => { brk[x.c.n] = x.brk; });
          const brkOf = (c) => brk[c.n] || 'B' + c.a;
          doc.setFont('helvetica', 'bold'); row('Grandinės', ''); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6);
          (d.circuits || []).forEach((c) => {
            const here = (d.elec || []).some((q) => q.c === c.n && q.level === li);
            if (here) row(`C${c.n} ${c.name.replace(' – ' + N.levelName(li), '')}`, `${brkOf(c)} · ${c.cab.replace('x', '×').replace('.', ',')} · ${c.len || 0} m`);
          });
        }
        if (sh.layers.plumb) {
          const ps = (d.sum && d.sum.plumb) || {};
          (d.plumb || []).filter((q) => q.t === 'fix' && q.level === li).forEach((f) => row((FIXNAME[f.ft] || '') + (f.n > 1 ? ' x' + f.n : ''), (f.hot ? 'Š + K' : 'Š') + (f.dr ? ' / Ø' + f.dr : '')));
          { const q = sideText(st, (d.notes.plumb || []).slice(0, 2), y, 7.2, 3.6, sx); y = q.y; if (q.x !== sx) { sx = 14; sxr = 81; } }
          if (ps.srcRoom) row('Įvadas', ps.srcRoom);
        }
        if (sh.layers.vent) {
          const vs = (d.sum && d.sum.vent) || {};
          const hs = (d.sum && d.sum.heat) || {};
          if (vs.recup) { row('Rekuperatorius', `>= ${vs.unitSize} m3/h`); row('Tiekiama / šalinama', `${vs.sup} / ${vs.ext} m3/h`); }
          else row('Natūrali ventiliacija', `${vs.shafts || 0} kanalai`);
          (d.heat || []).filter((q) => q.t === 'loop' && q.level === li).forEach((q) => { const r = p.rooms.find((x) => x.id === q.room); row(`K${q.k0}${q.n > 1 ? '-K' + (q.k0 + q.n - 1) : ''} ${r ? r.name : ''}`.slice(0, 40), q.len + ' m'); });
          if (hs.kW) row('Šilumos poreikis', N.fmtN(hs.kW, 1) + ' kW');
        }
      }
    }
    // šilumos nuostoliai pagal patalpas
    const LSp = d.sum && d.sum.heat && d.sum.heat.loss;
    if (LSp && LSp.rooms.length) {
      const HD = Eng.HEAT_DESIGN;
      const cols = [['Patalpa', 14, 'l'], ['°C', 74], ['A, m²', 88], ['Sienos', 106], ['Langai', 124], ['Durys', 140], ['Stogas', 158], ['Grindys', 176], ['Tilteliai', 194], ['Pertvaros', 214], ['Vėdin.', 232], ['Iš viso, W', 254], ['W/m²', 268], ['Žingsn.', W - 14]];
      let y = 0;
      const head = (cont) => {
        doc.addPage();
        doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
        doc.text(lt('Šilumos nuostoliai pagal patalpas' + (cont ? ' (tęsinys)' : '')), 14, 16);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(93, 101, 115);
        doc.text(lt(`EN 12831, supaprastintai. Lauke ${LSp.te} °C, viduje 20 °C (vonioje 24 °C). Nuostoliai vatais (W).`), 14, 22);
        y = 31;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(93, 101, 115);
        cols.forEach(([t, x, al]) => doc.text(lt(t), x, y, al === 'l' ? undefined : { align: 'right' }));
        doc.setDrawColor(200, 204, 210); doc.setLineWidth(0.3); doc.line(14, y + 1.8, W - 14, y + 1.8);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8.4); doc.setTextColor(17, 19, 23);
        y += 7;
      };
      head(false);
      let lastL = null;
      const sorted = LSp.rooms.slice().sort((a, b) => a.level - b.level);
      sorted.forEach((r) => {
        if (y > 186) head(true);
        if (r.level !== lastL) { doc.setFont('helvetica', 'bold'); doc.text(lt(N.levelName(r.level)), 14, y); doc.setFont('helvetica', 'normal'); y += 5; lastL = r.level; }
        const P = r.parts;
        const v = [r.name.slice(0, 30) + (r.heated ? '' : ' (nešild.)'), r.ti, N.fmtN(r.A, 1), P.wall, P.win, P.door, P.roof, P.floor, P.tb, P.adj, r.PhiV, r.Phi, Math.round(r.Phi / Math.max(0.5, r.A)), r.sp ? r.sp + ' cm' : ''];
        if (r.short > 50) doc.setTextColor(198, 40, 40);
        cols.forEach(([, x, al], i) => doc.text(lt(String(v[i])), x, y, al === 'l' ? undefined : { align: 'right' }));
        doc.setTextColor(17, 19, 23);
        y += 4.6;
      });
      if (y > 170) head(true);
      y += 2;
      doc.setDrawColor(200, 204, 210); doc.line(14, y - 3, W - 14, y - 3);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5);
      doc.text(lt(`Iš viso: ${N.fmtN(LSp.kW, 2)} kW (perdavimas ${N.fmtN(LSp.PhiT / 1000, 2)} kW, vėdinimas ${N.fmtN(LSp.PhiV / 1000, 2)} kW)`), 14, y);
      const src = LSp.src || {};
      doc.text(lt(`Šilumos šaltinis: ${src.size} kW${LSp.flow ? ` · grindinio šildymo tiekimas ${LSp.flow}/${LSp.flow - HD.dT} °C` : ''}`), W - 14, y, { align: 'right' });
      y += 6;
      noteBlock('Šilumos nuostoliai pagal patalpas', [`U, W/(m²·K): sienos ${N.fmtN(LSp.u.wall, 3)}, stogas ${N.fmtN(LSp.u.roof, 3)}, grindys ant grunto ${N.fmtN(LSp.u.floor, 3)} (su grunto įtaka; temperatūros pataisa ${N.fmtN(LSp.u.fF, 2)}), langai pagal rėmą; šiluminiai tilteliai +${N.fmtN(LSp.u.bridge, 2)} W/(m²·K) ir pamatų mazgas; pertvaros į vėsesnes patalpas U ${N.fmtN(HD.uInt, 1)}, į garažą ${N.fmtN(HD.uGarage, 1)}.`,
        `Vėdinimas: ${LSp.eta ? `tiekiamas oras po rekuperatoriaus (${Math.round(LSp.eta * 100)} %), šalinimo patalpose – perteka iš kitų patalpų (20 °C)` : 'natūralus, 0,5 1/h'}; infiltracija ${N.fmtN(LSp.nInf, 2)} 1/h. Šaltinio galia = (nuostoliai + karštas vanduo ${src.persons} žm. × ${N.fmtN(HD.dhwPer, 2)} kW) × 1,1.`,
        `Projektinė lauko temperatūra – ${HD.teSrc}. Grindinio šildymo galia pagal EN 1264 charakteristiką (paviršius ≤ 29 °C, vonioje ≤ 33 °C, ≤ ${HD.qMax} W/m²).`,
      ].concat(LSp.warn.map((w) => '! ' + w.msg)), y, 7.6, 3.5);
    }
    // bendras lentelės lapas: antraštė, stulpeliai, eilutės (su aukštų antraštėmis), suvestinė ir pastabos
    const tablePage = (title, sub, cols, rows, sumLines, notes) => {
      let y = 0;
      const head = (cont) => {
        doc.addPage();
        doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
        doc.text(lt(title + (cont ? ' (tęsinys)' : '')), 14, 16);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(93, 101, 115);
        doc.text(lt(sub), 14, 22);
        y = 31;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(93, 101, 115);
        cols.forEach(([t, x, al]) => doc.text(lt(t), x, y, al === 'l' ? undefined : { align: 'right' }));
        doc.setDrawColor(200, 204, 210); doc.setLineWidth(0.3); doc.line(14, y + 1.8, W - 14, y + 1.8);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8.4); doc.setTextColor(17, 19, 23);
        y += 7;
      };
      head(false);
      rows.forEach((r) => {
        if (y > 186) head(true);
        if (r.group) { doc.setFont('helvetica', 'bold'); doc.text(lt(r.group), 14, y); doc.setFont('helvetica', 'normal'); y += 5; return; }
        if (r.red) doc.setTextColor(198, 40, 40);
        let nl = 1;
        cols.forEach(([, x, al, wmax], i) => {
          const tx = lt(String(r.v[i] == null ? '' : r.v[i]));
          if (wmax) { const ls = doc.splitTextToSize(tx, wmax); nl = Math.max(nl, ls.length); ls.forEach((ln, k) => doc.text(ln, x, y + k * 3.9)); }
          else doc.text(tx, x, y, al === 'l' ? undefined : { align: 'right' });
        });
        doc.setTextColor(17, 19, 23);
        y += 4.6 + (nl - 1) * 3.9;
      });
      if (y > 170) head(true);
      y += 2;
      doc.setDrawColor(200, 204, 210); doc.line(14, y - 3, W - 14, y - 3);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5);
      sumLines.forEach((t) => doc.splitTextToSize(lt(t), W - 28).forEach((ln) => { doc.text(ln, 14, y); y += 5; })); // R23: ilga suvestinė laužoma lapo ribose
      y += 1;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6); doc.setTextColor(93, 101, 115);
      noteBlock(title, notes, y, 7.6, 3.5);
    };
    // vėdinimo balansas
    const VB = d.sum && d.sum.vent && d.sum.vent.bal;
    if (VB && VB.rows.length) {
      const rows = [];
      let lastL = null;
      VB.rows.slice().sort((a, b) => a.li - b.li).forEach((r) => {
        if (r.li !== lastL) { rows.push({ group: N.levelName(r.li) }); lastL = r.li; }
        rows.push({ v: [r.name.slice(0, 30), N.fmtN(r.A, 1), r.pers || '', r.rule, r.reqS || '', r.reqE || '', r.desS || '', r.desE || ''] });
      });
      const P = VB.press, f1 = (v) => N.fmtN(v, 1);
      const rn = (id) => { const r = p.rooms.find((x) => x.id === id); return r ? r.name || RT(r).name : '-'; };
      const sum = [`Iš viso: norma tiekti ${VB.reqS} / šalinti ${VB.reqE} m³/h; projektas ${VB.S} / ${VB.E} m³/h${VB.side ? ` (subalansuota, ${VB.side === 'sup' ? 'tiekimas' : 'šalinimas'} ×${N.fmtN(VB.k, 2)})` : ''}; 0,5 1/h – ${VB.ach} m³/h.`];
      if (VB.recup && P) sum.push(`Rekuperatorius ${VB.unit} m³/h; darbo taškas ${VB.S} m³/h prie ${P.pUnit} Pa išorinio slėgio.`);
      const notes = [];
      if (VB.recup && P) {
        const pr = (lab, x) => (x ? `${lab}: toliausias difuzorius – ${rn(x.room)} (${N.levelName(x.level)}), ${x.q} m³/h, kelias ${f1(x.L)} m: trintis ${f1(x.fr)} Pa + vietiniai ${f1(x.loc)} Pa + difuzorius ${x.term} Pa = ${x.dp} Pa.` : '');
        notes.push(pr('Tiekimas', P.sup), pr('Šalinimas', P.ext));
        if (P.fresh) notes.push(`Lauko oro ortakis Ø${P.fresh.d}, ${f1(P.fresh.L)} m: ${P.fresh.dp} Pa (su grotelėmis ${P.fresh.grille} Pa); išmetimo – ${P.exh ? P.exh.dp : 0} Pa; slopintuvas ${Eng.VENT_DUCT.silencer} Pa kiekvienoje pusėje. Išorinis slėgis: tiekimo ${P.pSup} Pa, šalinimo ${P.pExt} Pa.`);
        notes.push(`Ortakiai: ${(VB.ducts || []).map((x) => `Ø${x.d} – ${f1(x.L)} m`).join(', ')}. Skersmuo pagal greitį: atšakos <= ${Eng.VENT_DUCT.vBranch} m/s, magistralės <= ${Eng.VENT_DUCT.vMain} m/s (didžiausias ${f1(VB.vmax)} m/s). Trintis – Altšulio λ (cinkuota skarda, k = 0,15 mm); kiekviena atkarpa baigiasi jungtimi (posūkis ar trišakis), ζ = ${Eng.VENT_DUCT.zBend}; atšakos į difuzorių atsišakojimas ζ = ${Eng.VENT_DUCT.zTee}.`);
      }
      notes.push(`Norma: ${VB.src}: tiekti >= 0,28 l/s m²; šalinti – virtuvė ir virtuvės niša 10 l/s, vonia, tualetas ir skalbykla 8 l/s; lauko oro paėmimas ir išmetimas – ne arčiau kaip 1,5 m. Miegamiesiems – 7 l/s žmogui (EN 16798-1, prielaida – tikslinama). Projektiniai kiekiai ne mažesni už normą ir komforto taisykles.`);
      tablePage('Vėdinimo balansas', `${VB.recup ? 'Mechaninis vėdinimas su rekuperacija' : 'Natūrali ventiliacija'}. Kiekiai m³/h (1 l/s = 3,6 m³/h).`,
        [['Patalpa', 14, 'l'], ['A, m²', 84], ['Žm.', 96], ['Norma', 104, 'l', 92], ['Reikia T', 214], ['Reikia Š', 232], ['Projektas T', 256], ['Projektas Š', W - 14]], rows, sum, notes);
    }
    // apšvietimo patikra
    const LXp = Eng.lux(p, d);
    if (LXp.length) {
      const rows = [];
      let lastL = null;
      LXp.slice().sort((a, b) => a.level - b.level).forEach((x) => {
        if (x.level !== lastL) { rows.push({ group: N.levelName(x.level) }); lastL = x.level; }
        rows.push({ red: !x.ok, v: [x.name.slice(0, 30), N.fmtN(x.A, 1), x.plane ? '0,8' : '0,0', N.fmtN(x.k, 2), N.fmtN(x.UF, 2), x.req, Math.round(x.need), x.n, Math.round(x.flux), Math.round(x.E), x.n ? N.fmtN(x.dmax / 100, 1) : '-', x.ok ? 'atitinka' : x.dark && x.farBad ? 'per tamsu, > 4 m' : x.dark ? 'per tamsu' : '> 4 m'] });
      });
      const nb = LXp.filter((x) => !x.ok).length, X = Eng.LUX;
      tablePage('Apšvietimo patikra', 'Šviesos srauto metodas (EN 12464-1 principu, supaprastintai): E = Φ × UF × MF / A. Normos – STR 2.02.01:2004 15 lentelė.',
        [['Patalpa', 14, 'l'], ['A, m²', 84], ['Plokšt., m', 102], ['k', 116], ['UF', 130], ['Norma, lx', 152], ['Reikia, lm', 174], ['Šv.', 186], ['Yra, lm', 206], ['E, lx', 222], ['Iki šv., m', 244], ['Išvada', 250, 'l']], rows,
        [nb ? `Per tamsios ar per toli nuo šviestuvo: ${nb} ${pl(nb, 'patalpa', 'patalpos', 'patalpų')} – plane spauskite „Pataisyti“.` : 'Visos patalpos atitinka normą.'],
        [`Normuojama apšvieta – lentelės intervalo apatinė riba (svetainė 150–300, miegamasis ir virtuvė 100–200 lx); vaikų kambarys, kino kambarys – kaip miegamasis, techninė patalpa – kaip skalbykla. Vonia ir tualetas – 75 lx (norma – vertikali plokštuma virš praustuvo; čia supaprastintai horizontali 0,8 m).`,
          `UF – pagal patalpos indeksą k = A / (hm × (a + b)), atspindžiai lubos 0,7, sienos 0,5, grindys 0,2 (prielaida – tikslinama pagal šviestuvo gamintojo lentelę); MF ${N.fmtN(X.MF, 2)}. Lubinių šviestuvų srautas parinktas iš eilės ${X.steps.join(', ')} lm (ne daugiau ${X.lmMax} lm vienam); pakabinamas ${X.lm.pendant} lm, taškinis ${X.lm.spot} lm.`,
          `216.1 p.: atstumas nuo bet kurio patalpos taško iki artimiausio šviestuvo – ne daugiau kaip 4 m (tikrinama 25 cm tinkleliu).`]);
    }
    // inžinerinių sistemų kolizijos (3D patikra)
    {
      let CR = null;
      try { CR = Eng.clashes(p, d); } catch (e) { console.error('kolizijos', e); }
      if (CR) {
        const rows2 = [];
        const f2 = (v) => N.fmtN(v / 100, 2).replace('−', '-');
        let no = 0;
        [...new Set(CR.list.map((c) => c.li))].sort((a, b) => a - b).forEach((li) => {
          rows2.push({ group: N.levelName(li) });
          CR.list.filter((c) => c.li === li).forEach((c) => rows2.push({ v: [++no, c.kind, c.msg, `${f2(c.at[0])}; ${f2(c.at[1])}; ${f2(c.at[2])}`], red: true }));
        });
        // numatytos angos laikančiose sienose (trasų derinimo rezultatas)
        const geo = Eng.mep3d(p, d), pens = (geo && geo.pens) || [], RT = (geo && geo.route) || {};
        [...new Set(pens.map((o) => o.li))].sort((a, b) => a - b).forEach((li) => {
          rows2.push({ group: N.levelName(li) + ' – angos laikančiose sienose' });
          pens.filter((o) => o.li === li).forEach((o) => rows2.push({ v: [++no, 'Anga', `${cap(subName(o.s))} Ø${o.D} – anga Ø${o.size} su įvore ${o.ext ? 'išorinėje sienoje (prie grotelių)' : 'vidinėje laikančioje sienoje'} (${o.t} cm)${o.up ? ', ant sienos remiasi viršutinio aukšto siena' : ''}`, `${f2(o.x)}; ${f2(o.y)}; ${f2(o.z)}`] }));
        });
        // stovai per medinę perdangą, kurių nepavyko išvesti tarp sijų – anga su pakaitais
        const trims = (geo && geo.trims) || [];
        [...new Set(trims.map((o) => o.li))].sort((a, b) => a - b).forEach((li) => {
          rows2.push({ group: N.levelName(li) + ' – angos su pakaitais medinėje perdangoje' });
          trims.filter((o) => o.li === li).forEach((o) => rows2.push({ v: [++no, 'Pakaitas', `${o.drop ? 'Prietaiso nuotekų nuleidimas' : cap(subName(o.s))} Ø${o.D} – sija nutraukiama, anga ${o.w} cm įrėminama dviem pakaitais ${Eng.MEP3D.joist.b * 10}×${Eng.MEP3D.joist.h * 10}`, `${f2(o.x)}; ${f2(o.y)}; ${f2(o.z)}`] }));
        });
        const cnt = Eng.clashCount(CR.list);
        const MZ = Eng.MEP3D;
        tablePage('Inžinerinių sistemų kolizijos', 'Erdvinė patikra (BIM principu) iš to paties inžinerijos modelio: vamzdžiai, ortakiai, stovai, konstrukcijos. Vieta – plano x; y ir aukštis z nuo 1 aukšto grindų, m.',
          [['Nr.', 14, 'l'], ['Tipas', 22, 'l'], ['Aprašymas', 58, 'l', 190], ['Vieta x; y; z, m', 283]], rows2.length ? rows2 : [{ v: ['', '', 'Kolizijų nerasta.', ''] }],
          [(CR.list.length ? `Iš viso ${CR.list.length} ${pl(CR.list.length, 'kolizija', 'kolizijos', 'kolizijų')}: ` + Object.entries(cnt).filter(([, n]) => n).map(([k, n]) => `${KIND[k].toLowerCase()} ${n}`).join(', ') + '.' : 'Kolizijų nerasta.')
            + ` Trasų derinimas: ${RT.dips || 0} ${pl(RT.dips || 0, 'apvadas', 'apvadai', 'apvadų')} po kliūtimis, ${RT.jogs || 0} ${pl(RT.jogs || 0, 'apėjimas', 'apėjimai', 'apėjimų')} aplink stovus, ${pens.length} ${pl(pens.length, 'anga', 'angos', 'angų')} laikančiose sienose${trims.length ? `, ${trims.length} ${pl(trims.length, 'anga', 'angos', 'angų')} su pakaitais medinėje perdangoje` : ''}${RT.deep ? `; ${RT.deep} ${pl(RT.deep, 'trasoje', 'trasose', 'trasų')} apvadas žemiau ${MZ.voidMax} cm lubų tarpo, ten reikės nuleistų lubų ruožo` : ''}.`],
          [`Aukščiai: ortakiai – po lubomis (viršus lubų lygyje), viršutinio aukšto nuotekos – pakabinamose lubose po perdanga (iki ${MZ.voidMax} cm; medinėje perdangoje – po sijomis, ne per jas), pirmo aukšto nuotekos – po grindų plokšte, vandentiekis – grindų šiltinimo sluoksnyje, grindinis šildymas – išlyginamajame sluoksnyje, kabeliai – lubose.`,
            `Nuolydžiai: Ø50 – ${MZ.slope[50] * 100} %, Ø110 – ${N.fmtN(MZ.slope[110] * 100, 1)} % (grunte – ${N.fmtN(MZ.slopeGround * 100, 1)} %, STR 2.07.01:2003 281 p.). Nevėdinama Ø50 atšaka – ne ilgesnė kaip ${MZ.branchMax / 100} m. Laikančios sienos – išorinės, ne plonesnės kaip ${MZ.bearingT} cm ir vidinės, ant kurių remiasi viršutinio aukšto išorinė siena. Medinės sijos ${MZ.joist.b * 10}×${MZ.joist.h * 10} kas ${MZ.joist.step} cm (numanomas išdėstymas).`,
            MZ.src]);
      }
    }
    // lubų koordinavimo planai
    for (const li of levels) {
      const pxW = 1500;
      const svg = Eng.ceilingPlan(p, li, { data: d, width: pxW, noLegend: true });
      if (!svg) continue;
      const m = svg.match(/height="(\d+)"/);
      const pxH = m ? +m[1] : pxW;
      doc.addPage();
      doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
      doc.text(lt('Lubų koordinavimo planas – ' + N.levelName(li)), 14, 16);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(93, 101, 115);
      doc.text(lt('Šviestuvai, detektoriai, garsiakalbiai, vėdinimo difuzoriai ir ortakiai, stoglangių angos. Automatinis pasiūlymas, ne darbo projektas.'), 14, 22);
      const k = Math.min(200 / pxW, 172 / pxH);
      const img = await svgToJpeg(svg, pxW, pxH);
      if (img) doc.addImage(img, 'JPEG', 14, 28, pxW * k, pxH * k, undefined, 'FAST');
      let y = 34;
      const sw = (c, k2) => { const [r2, g2, b2] = hex(c); doc.setDrawColor(r2, g2, b2); doc.setFillColor(r2, g2, b2); doc.setLineWidth(0.6); if (k2 === 'c') doc.circle(224, y - 1.2, 1.6, 'S'); else if (k2 === 'd') { doc.setLineDashPattern([1.2, 0.8], 0); doc.rect(221.5, y - 3, 5, 3.6, 'S'); doc.setLineDashPattern([], 0); } else doc.line(220, y - 0.8, 228, y - 0.8); };
      doc.setFontSize(8.5);
      [[COL.elec, 'c', 'Lubinis, pakabinamas, taškinis šviestuvas'], ['#c62828', 'c', 'D / CO – dūmų (ir CO) detektorius'], ['#6a3fb5', 'c', 'GS – lubinis garsiakalbis'], [COL.sup, 'c', 'T – tiekimo difuzorius, m³/h'], [COL.ext, 'c', 'Š – šalinimo difuzorius, m³/h'], [COL.sup, 'l', 'Ortakiai'], ['#2f6fb0', 'd', 'Stoglangio anga'], ['#d4351c', 'c', 'Konfliktas']].forEach(([c, k2, t]) => { sw(c, k2); doc.setTextColor(60, 64, 72); doc.text(lt(t), 231, y); y += 5; });
      const CF = Eng.ceilingConflicts(p, li, d);
      y += 3;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(17, 19, 23);
      doc.text(lt(CF.length ? 'Konfliktai (' + CF.length + ')' : 'Konfliktų nerasta'), 220, y); y += 5;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.4); doc.setTextColor(60, 64, 72);
      { const ct = 'Lubų koordinavimo planas – ' + N.levelName(li), q = sideText(ct, CF.map((c) => c.msg), y, 7.4, 3.6); sideText(ct, [`Taisyklės: šviestuvas–difuzorius >= ${Eng.CEIL_RULES.lightDiff} cm; detektorius–difuzorius ir siena >= ${Eng.CEIL_RULES.detDiff} cm.`], q.y + 2, 7.4, 3.6, q.x); }
    }
    // lauko tinklai sklype
    const TR = Eng.trenches(p, d);
    if (TR && TR.routes.length) {
      const S = N.Terrain ? N.Terrain.siteOf(p) : { x: -900, y: -700, w: 3000, d: 2400 };
      const pad = 450;
      const vb = [S.x - pad, S.y - pad, S.w + 2 * pad, S.d + 2 * pad];
      const k = Math.min(200 / vb[2], 172 / vb[3]);
      const pxW = Math.round(vb[2] * k * 6), pxH = Math.round(vb[3] * k * 6);
      const sc = pxW / vb[2];
      const sd = TR.side, far = 400;
      const band = sd === 'S' ? [S.x - pad, S.y + S.d + 10, S.w + 2 * pad, far] : sd === 'N' ? [S.x - pad, S.y - 10 - far, S.w + 2 * pad, far] : sd === 'E' ? [S.x + S.w + 10, S.y - pad, far, S.d + 2 * pad] : [S.x - 10 - far, S.y - pad, far, S.d + 2 * pad];
      const bc = [band[0] + band[2] / 2, band[1] + band[3] / 2];
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${pxW}" height="${pxH}"><style>${PCSS}</style><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#fff"/><rect x="${band[0]}" y="${band[1]}" width="${band[2]}" height="${band[3]}" fill="#e6e7ea"/><text x="${bc[0]}" y="${bc[1]}" font-family="Arial" font-size="${(13 / sc).toFixed(1)}" fill="#6b707a" text-anchor="middle" dominant-baseline="middle"${sd === 'E' || sd === 'W' ? ` transform="rotate(-90 ${bc[0]} ${bc[1]})"` : ''}>GATVĖ</text><polygon points="${N.sitePolygon(p).map((v) => v.join(',')).join(' ')}" fill="#f6f8f3" stroke="#5b8a3c" stroke-width="${(1.6 / sc).toFixed(1)}" stroke-dasharray="${(8 / sc).toFixed(1)} ${(4 / sc).toFixed(1)}"/><g>${N.drawLevel(p, 0, { scale: sc * 0.9, noFurniture: true })}</g>${Eng.trenchSVG(p, sc, { data: d, fz: 10 })}</svg>`;
      doc.addPage();
      doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
      doc.text(lt('Lauko inžineriniai tinklai ir tranšėjos'), 14, 16);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(93, 101, 115);
      doc.text(lt('Trasos nuo namo įvadų iki gatvės, tranšėjų ilgiai, gyliai ir tūriai. Automatinis pasiūlymas, ne darbo projektas.'), 14, 22);
      const img = await svgToJpeg(svg, pxW, pxH);
      if (img) doc.addImage(img, 'JPEG', 14, 28, vb[2] * k, vb[3] * k, undefined, 'FAST');
      let y = 34;
      doc.setFontSize(9);
      TR.routes.forEach((r) => {
        const D = Eng.TRENCH[r.t];
        const [r2, g2, b2] = hex(D.col);
        doc.setDrawColor(r2, g2, b2); doc.setLineWidth(0.8); doc.setLineDashPattern([1.6, 0.8], 0); doc.line(220, y - 1, 228, y - 1); doc.setLineDashPattern([], 0);
        // KRITIKA S50: tekstas – stulpelio ribose (iki lapo paraštės): pavadinimas mažinamas, paskirtis laužoma į ≤ 2 eilutes
        doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
        { const nm = lt(r.name); let fs = 9; while (fs > 6.5 && doc.getTextWidth(nm) > W - 12 - 231 - 13) { fs -= 0.25; doc.setFontSize(fs); } doc.text(nm, 231, y); doc.setFontSize(9); }
        doc.setFont('helvetica', 'normal'); doc.text(lt(N.fmtN(r.cab != null ? r.cab : r.L, 1) + ' m'), W - 12, y, { align: 'right' }); y += 4.2;
        doc.setFontSize(7.6); doc.setTextColor(93, 101, 115);
        doc.splitTextToSize(lt(`${r.to}`), W - 12 - 231).slice(0, 2).forEach((ln) => { doc.text(ln, 231, y); y += 3.6; });
        if (r.shared) doc.splitTextToSize(lt(`${N.fmtN(r.Lshared, 1)} m – vandentiekio tranšėjoje, atšaka ${N.fmtN(r.L, 1)} m`), W - 12 - 231).forEach((ln) => { doc.text(ln, 231, y); y += 3.6; });
        doc.text(lt(`gylis ${r.t === 'sewer' ? N.fmtN(Eng.TRENCH.sewer.depth, 1) + '–' + N.fmtN(r.depthEnd, 2) : N.fmtN(r.depth, 1)} m, plotis ${N.fmtN(r.w, 1)} m, ${N.fmtN(r.V, 2)} m³`), 231, y); y += 5.4;
        doc.setFontSize(9);
      });
      doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
      doc.text(lt('Iškasti iš viso'), 220, y); doc.text(lt(N.fmtN(TR.V, 1) + ' m³'), W - 12, y, { align: 'right' }); y += 4.6;
      doc.setFont('helvetica', 'normal');
      doc.text(lt('Smėlio pagrindas'), 220, y); doc.text(lt(N.fmtN(TR.sand, 1) + ' m³'), W - 12, y, { align: 'right' }); y += 4.6;
      doc.text(lt('Užpylimas gruntu'), 220, y); doc.text(lt(N.fmtN(TR.back, 1) + ' m³'), W - 12, y, { align: 'right' }); y += 4.6;
      if (TR.wells) { doc.text(lt('Apžiūros šuliniai'), 220, y); doc.text(lt(TR.wells + ' vnt.'), W - 12, y, { align: 'right' }); y += 4.6; }
      y += 2; doc.setFontSize(7.2); doc.setTextColor(93, 101, 115);
      sideText('Lauko inžineriniai tinklai ir tranšėjos', [`Gyliai: vandentiekis ${N.fmtN(Eng.TRENCH.water.depth, 1)} m (žemiau įšalo), nuotekos nuo ${N.fmtN(Eng.TRENCH.sewer.depth, 1)} m su 2 % nuolydžiu, elektros kabelis ${N.fmtN(Eng.TRENCH.elec.depth, 1)} m, dujotiekis ${N.fmtN(Eng.TRENCH.gas.depth, 1)} m.`, TR.guessed ? 'Gatvės pusė nenurodyta – numanoma pagal įvažiavimą arba plano apačia. Pasirinkite ją sklypo skiltyje „Gatvė“.' : ''].filter(Boolean), y, 7.2, 3.4);
    }
    // skydo schema
    const B = Eng.board(p, d);
    const BS = B && Eng.boardSVG(p, d, B);
    if (BS) {
      doc.addPage();
      doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
      doc.text(lt('Elektros skydo schema'), 14, 16);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(93, 101, 115);
      doc.text(lt('Vienlinijinė schema: nuotėkio relės 30 mA, automatiniai jungikliai, kabeliai, fazės. Automatinis pasiūlymas, ne darbo projektas.'), 14, 22);
      const kk = Math.min(269 / BS.w, 176 / BS.h);
      const img = await svgToJpeg(BS.svg, Math.round(BS.w * 2), Math.round(BS.h * 2));
      if (img) doc.addImage(img, 'JPEG', 14, 27, BS.w * kk, BS.h * kk, undefined, 'FAST');
    }
    // elektros grupių lentelė
    if (B) {
      const cols = [['Relė', 14, 'l'], ['Gr.', 51, 'l'], ['Pavadinimas', 62, 'l'], ['Patalpos', 134, 'l'], ['Jungiklis', 196, 'r'], ['Kabelis', 216, 'r'], ['Ilgis, m', 234, 'r'], ['Fazė', 250, 'r'], ['Galia, kW', 268, 'r'], ['Taškai', W - 14, 'r']];
      let y = 0;
      const head = (cont) => {
        doc.addPage();
        doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
        doc.text(lt('Elektros grupių lentelė' + (cont ? ' (tęsinys)' : '')), 14, 16);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(93, 101, 115);
        doc.text(lt(`Įvadas 3×${B.main} A (~${N.fmtN(B.mainKW, 1)} kW), skaičiuojamoji galia ${N.fmtN(B.demand, 1)} kW. Visos grandinės – per 30 mA nuotėkio srovės reles.`), 14, 22);
        y = 31;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(93, 101, 115);
        cols.forEach(([t, x, al]) => doc.text(lt(t), x, y, al === 'l' ? undefined : { align: 'right' }));
        doc.setDrawColor(200, 204, 210); doc.setLineWidth(0.3); doc.line(14, y + 1.8, W - 14, y + 1.8);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8.2); doc.setTextColor(17, 19, 23);
        y += 7;
      };
      head(false);
      let sumLen = 0;
      B.groups.forEach((g) => {
        if (y > 190) head(true);
        g.list.forEach((x, i) => {
          const c = x.c;
          if (y + (Math.max(doc.splitTextToSize(lt(c.name), 69).length, doc.splitTextToSize(lt(x.rooms || ''), 46).length) - 1) * 3.5 > BOT - 2) head(true);
          sumLen += c.len || 0;
          const v = [i ? '' : `${g.id} ${g.poles}P ${g.a} A, ${g.type} tipo`, 'C' + c.n, c.name, '', x.brk, c.cab.replace('.', ','), String(c.len || 0), x.phase, N.fmtN(x.load, 1), String(c.pts.length + (c.extra || []).length)];
          cols.forEach(([, xx, al], k) => { if (k !== 2 && k !== 3) doc.text(lt(v[k]), xx, y, al === 'l' ? undefined : { align: 'right' }); });
          const nm = doc.splitTextToSize(lt(c.name), 69), rm = doc.splitTextToSize(lt(x.rooms || ''), 46); // visas pavadinimas ir visos patalpos (buvo nukerpama)
          nm.forEach((t, j) => doc.text(t, 62, y + j * 3.5)); rm.forEach((t, j) => doc.text(t, 134, y + j * 3.5));
          y += 4.4 + (Math.max(nm.length, rm.length) - 1) * 3.5;
        });
        doc.setDrawColor(230, 232, 236); doc.line(14, y - 2.6, W - 14, y - 2.6);
        y += 1.2;
      });
      if (y > 192) head(true);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
      doc.text(lt(`Grandinių: ${B.list.length}, nuotėkio relių: ${B.groups.length}, kabelių iš viso: ${Math.round(sumLen)} m`), 14, y + 2);
      y += 7;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.4); doc.setTextColor(93, 101, 115);
      noteBlock('Elektros grupių lentelė', ['Kabelio ilgis: nuo skydo iki artimiausio taško ir toliau iki kito artimiausio (stačiakampiai atstumai plane), su nuleidimais nuo lubų iki taško aukščio ir pakilimais tarp aukštų, + 1,5 m skyde, × 1,15 atsarga.',
        'Vonios ir kitų drėgnų patalpų grandinės – per 30 mA nuotėkio srovės relę (HD 60364-7-701; punktas – prielaida, tikslinamas). Rozečių grandinės iki 32 A – per 30 mA relę (HD 60364-4-41).'], y, 7.4, 3.4);
    }
    // kiekių lentelė
    const Q = Eng.quantities(p);
    if (!Q) return;
    doc.addPage();
    doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
    doc.text(lt('Inžinerinių sistemų kiekiai'), 14, 16);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(93, 101, 115);
    doc.text(lt('Kiekiai suskaičiuoti iš plano. Kainos – eurais (rinkos kainos su PVM).'), 14, 22);
    let y = 32, tot = 0;
    const head = () => {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(93, 101, 115);
      doc.text(lt('Pozicija'), 14, y); doc.text(lt('Kiekis'), 200, y, { align: 'right' }); doc.text(lt('Kaina'), W - 14, y, { align: 'right' });
      doc.setDrawColor(200, 204, 210); doc.setLineWidth(0.3); doc.line(14, y + 2, W - 14, y + 2);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(17, 19, 23);
      y += 8;
    };
    head();
    Q.lines.forEach((l) => {
      if (y > 198) {
        doc.addPage(); y = 16;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(17, 19, 23);
        doc.text(lt('Inžinerinių sistemų kiekiai (tęsinys)'), 14, y); y += 9;
        head();
      }
      const pr = N.unitPrice(l.id, l.mult || 1);
      const t = pr.t * l.qty;
      tot += t;
      const u = (N.PRICES[l.id] || {}).u || '';
      doc.text(lt(l.name), 14, y);
      doc.text(lt(N.fmtN(l.qty, 1) + ' ' + u), 200, y, { align: 'right' });
      doc.text(lt(money(t)), W - 14, y, { align: 'right' });
      y += 6;
    });
    if (y > BOT - 2) { doc.addPage(); y = 18; }
    doc.setFont('helvetica', 'bold');
    doc.text(lt('Iš viso'), 14, y + 2); doc.text(lt(money(tot)), W - 14, y + 2, { align: 'right' });
    doc.setFont('helvetica', 'normal');
  };
})();
