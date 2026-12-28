/* Namo konfigūratorius — virtuvės planuotojas.
   Patalpos skydelyje (virtuvė, virtuvė su svetaine): forma (tiesi, L, U, su sala, dvieilė), automatinis modulių išdėstymas
   standartiniais pločiais (30/40/45/60/80/90 cm, gylis 60 cm, stalviršis 90 cm aukštyje): plautuvė po langu, indaplovė šalia,
   kaitlentė ≥ 30 cm nuo aukštos spintos ar sienos, šaldytuvas ir aukštos spintos eilės gale, kampinė spintelė kampe,
   užpildai ≤ 5 cm. Viršutinės spintelės 72 cm (ne virš lango, anga gartraukiui), ištisinis stalviršis su išpjovomis.
   Patikros su „Pataisyti“: darbo trikampis, darbinis paviršius tarp plautuvės ir kaitlentės, durys ir langai, praėjimai.
   Duomenys: room.kitchen = { shape, e, s0, s1, la, lb, side, il, io, front, top, upper, old };
   sugeneruoti daiktai p.items turi kg: room.id, km: modulio rūšis, kr: eilė (m – pagrindinė, a / b – šonai, o – priešinga, i – sala).
   Kainos: N.PRICES['KM-…'] – modulio sudėtinė kaina iš KAT-VIR eilučių; ko KAT neturi – įvertinta (src 'est', N.Kitchen.missing). */
(function () {
  const N = window.N;
  if (!N || !N.ITEMS || !N.G || !N.PRICES) return;
  const G = N.G, esc = N.esc || ((s) => String(s));
  const A = N.App, P2 = N.Plan2D && N.Plan2D.prototype;
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const f1 = (v) => (N.fmtN ? N.fmtN(v, 1) : (+v).toFixed(1));
  const tt = (s, v) => (N.t ? N.t(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  const eur = (v) => (N.fmtT ? N.fmtT(v) : Math.round(v) + ' €');
  const fl5 = (v) => Math.floor(v / 5 + 1e-6) * 5;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const ad = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
  const r1 = (v) => Math.round(v * 10) / 10;

  // Modulis A: ribos – iš taisyklių duomenų (data/rules/interior/virtuve.json → N.RULES_DATA), vienas šaltinis planuotojui ir patikroms
  const RP = (id, k, def) => { const r = N.Core && N.Core.Rules && N.Core.Rules.byId(id); const v = r && r.params ? r.params[k] : null; return v == null ? def : v; };
  const TRI = () => ({ min: RP('R-KIT-TRIANGLE', 'min', 3.6) * 100, max: RP('R-KIT-TRIANGLE', 'max', 7.9) * 100, sMin: RP('R-KIT-TRIANGLE', 'sideMin', 1.2) * 100, sMax: RP('R-KIT-TRIANGLE', 'sideMax', 2.7) * 100 });
  const DEP = 60, TOPD = 62, TOPZ = 87, TOPT = 3, BASEH = 87, TALLH = 220, UPZ = 145, UPH = 72, UPD = 35;
  const ISL_F = TOPD + 122, ISL_C = ISL_F + DEP / 2, ISL_T0 = TOPD + 120, ISL_T1 = ISL_F + DEP + 30; // salos fasadas, centras, stalviršio ribos (nuo sienos)
  const BW = [30, 40, 45, 60, 80, 90];
  // fasado stilius (3D): plokščias, rėmelinis (shaker), be rankenų (J profilis), grioveliai; 3D – parts3d/d4-kitchen.js KM.fronts
  const FSTYLES = [['', 'Plokščias'], ['shaker', 'Rėmelinis (shaker)'], ['handleless', 'Be rankenų'], ['groove', 'Grioveliai']];
  const SHAPES = [['line', 'Tiesi'], ['L', 'L forma'], ['U', 'U forma'], ['island', 'Su sala'], ['par', 'Dvieilė']];
  const SHAPE_NAME = Object.fromEntries(SHAPES);

  /* ================= Moduliai, kategorijos ir kainos ================= */
  const katRow = (n) => {
    const id = 'KAT-VIR-' + n;
    const r = (N.KAT && N.KAT.byId && N.KAT.byId[id]) || (window.KAT_DATA && window.KAT_DATA.rows.find((x) => x[0] === id));
    if (!r) return null;
    const price = Array.isArray(r) ? +r[10] : +r.price;
    return isFinite(price) ? { id, name: Array.isArray(r) ? r[3] : r.name, price } : null;
  };
  const KP = (n) => (katRow(n) || { price: 0 }).price;
  const FRONTS = () => {
    const base = (N.ITEMS['kit-base'] && N.ITEMS['kit-base'].colors) || [['#f2f2ef', 'Balti matiniai']];
    return base.some((c) => c[0] === '#9ea0a1') ? base : base.concat([['#9ea0a1', 'Pilki matiniai']]);
  };
  const MODS = {};
  const MISSING = [];
  function mod(code, o) {
    // TK-258: moduliams be KAT eilutės kaina – parametrinis įvertis o.est. „Būsimų“ KAT-VIR numerių (068–073) neberezervuojame:
    // tie numeriai kataloge jau užimti kitų prekių (pvz. KAT-VIR-068 – fasadai 450 €/m), todėl B90 kainuodavo 475 € vietoj ~154 €.
    // Kai KAT atsiras tikra modulio eilutė, ją įrašyti į o.parts (tests/tikslumas-zinarastis.js tikrina, kad dalys – tos pačios rūšies prekės).
    let m = 0;
    const ids = [], miss = [];
    (o.parts || []).forEach((n) => { const r = katRow(n); if (r) { m += r.price; ids.push(r.id); } else miss.push('KAT-VIR-' + n); });
    (o.est || []).forEach(([what, e]) => { m += e; miss.push(what); MISSING.push({ code: 'KM-' + code, what, eur: e }); });
    const M = Object.assign({ code, ids, miss, m: Math.round(m) }, o);
    MODS[code] = M;
    N.PRICES['KM-' + code] = { m: M.m, d: o.lab || 25, h: o.hrs || 0.7, u: 'vnt', name: o.name, src: miss.length ? 'est' : 'kat', parts: ids.slice(), missing: miss.slice() };
    N.ITEMS['km-' + code.toLowerCase()] = {
      name: o.name, grp: 'Virtuvė', w: o.w, d: o.d, h: o.h, z: o.z || 0, model: o.model, sym: 'km', price: 'KM-' + code,
      hidden: true, km: o.km, sub: o.sub || null, kmCode: code, colors: FRONTS(), wall: true, sockets: o.sockets || 0, ceiling: false,
    };
  }
  const B = { km: 'base', d: DEP, h: BASEH, model: 'kmBase' };
  [[30, '001'], [40, '003'], [45, '005'], [60, '007'], [80, '009']].forEach(([w, n]) => mod('B' + w, Object.assign({}, B, { w, parts: [n], name: `Apatinė spintelė ${w} cm su durelėmis` })));
  mod('B90', Object.assign({}, B, { w: 90, name: 'Apatinė spintelė 90 cm su durelėmis', est: [['Apatinė spintelė 90 cm su durelėmis (KAT nėra)', Math.round(KP('009') * 1.12)]] }));
  [[40, '011'], [60, '012'], [80, '013']].forEach(([w, n]) => mod('D' + w, Object.assign({}, B, { km: 'drawer', model: 'kmDrawer', w, parts: [n], name: `Apatinė stalčių spintelė ${w} cm` })));
  mod('S60', Object.assign({}, B, { km: 'sink', model: 'kmSink', w: 60, parts: ['014', '064', '066'], name: 'Plautuvės spintelė 60 cm su plautuve ir maišytuvu', lab: 75, hrs: 2 }));
  mod('S80', Object.assign({}, B, { km: 'sink', model: 'kmSink', w: 80, parts: ['015', '065', '066'], name: 'Plautuvės spintelė 80 cm su 1,5 dubens plautuve ir maišytuvu', lab: 75, hrs: 2 }));
  mod('W60', Object.assign({}, B, { km: 'dish', model: 'kmDish', w: 60, parts: ['019', '039'], name: 'Integruota indaplovė 60 cm su fasadu', lab: 45, hrs: 1.2, sockets: 1 }));
  mod('W45', Object.assign({}, B, { km: 'dish', model: 'kmDish', w: 45, parts: ['040'], name: 'Integruota indaplovė 45 cm su fasadu', lab: 45, hrs: 1.2, sockets: 1, est: [['Indaplovės fasadas 45 cm (KAT nėra)', Math.round(KP('019') * 0.85)]] }));
  mod('H60', Object.assign({}, B, { km: 'hob', sub: 'oven', model: 'kmHob', w: 60, parts: ['018', '049', '052'], name: 'Kaitlentė 60 cm su orkaite apatinėje spintelėje', lab: 45, hrs: 1.5, sockets: 1 }));
  mod('H60D', Object.assign({}, B, { km: 'hob', sub: 'drawer', model: 'kmHob', w: 60, parts: ['012', '049'], name: 'Kaitlentė 60 cm ant stalčių spintelės', lab: 35, hrs: 1.2, sockets: 1 }));
  mod('H80D', Object.assign({}, B, { km: 'hob', sub: 'drawer', model: 'kmHob', w: 80, parts: ['013', '050'], name: 'Kaitlentė 80 cm ant stalčių spintelės', lab: 35, hrs: 1.2, sockets: 1 }));
  mod('C90', Object.assign({}, B, { km: 'corner', model: 'kmCorner', w: 90, d: 90, parts: ['017'], name: 'Kampinė apatinė spintelė 90×90 cm su karusele' }));
  const TL = { km: 'tall', d: DEP, h: TALLH, model: 'kmTall' };
  mod('TF60', Object.assign({}, TL, { sub: 'fridge', w: 60, parts: ['026', '041'], name: 'Aukšta spintelė 60 cm su integruotu šaldytuvu 178 cm', lab: 45, hrs: 1.2, sockets: 1 }));
  mod('TO60', Object.assign({}, TL, { sub: 'oven', w: 60, parts: ['027', '052', '056'], name: 'Aukšta spintelė 60 cm su orkaite ir mikrobangų krosnele', lab: 45, hrs: 1.2, sockets: 2 }));
  mod('TS60', Object.assign({}, TL, { sub: 'store', w: 60, parts: ['028'], name: 'Aukšta sandėliavimo spintelė 60 cm' }));
  mod('TS40', Object.assign({}, TL, { sub: 'store', w: 40, parts: ['029'], name: 'Aukšta sandėliavimo spintelė 40 cm' }));
  const UP = { km: 'upper', d: UPD, h: UPH, z: UPZ, model: 'kmUpper' };
  [[40, '020'], [60, '022'], [80, '024']].forEach(([w, n]) => mod('U' + w, Object.assign({}, UP, { w, parts: [n], name: `Viršutinė spintelė ${w} cm` })));
  mod('U30', Object.assign({}, UP, { w: 30, name: 'Viršutinė spintelė 30 cm', est: [['Viršutinė spintelė 30 cm (KAT nėra)', Math.round(KP('020') * 0.85)]] }));
  mod('U45', Object.assign({}, UP, { w: 45, name: 'Viršutinė spintelė 45 cm', est: [['Viršutinė spintelė 45 cm (KAT nėra)', Math.round((KP('020') + KP('022')) / 2)]] }));
  mod('U90', Object.assign({}, UP, { w: 90, name: 'Viršutinė spintelė 90 cm', est: [['Viršutinė spintelė 90 cm (KAT nėra)', Math.round(KP('024') * 1.12)]] }));
  mod('HD60', { km: 'hood', sub: 'built', model: 'kmHood', w: 60, d: UPD, h: UPH, z: UPZ, parts: ['058', '022'], name: 'Įmontuojamas gartraukis 60 cm su viršutine spintele', lab: 40, hrs: 1, sockets: 1 });
  mod('HW90', { km: 'hood', sub: 'wall', model: 'kmHood', w: 90, d: 50, h: 100, z: 155, parts: ['060'], name: 'Sieninis gartraukis 90 cm', lab: 40, hrs: 1, sockets: 1 });
  mod('HI90', { km: 'hood', sub: 'island', model: 'kmHood', w: 90, d: 60, h: 100, z: 165, parts: ['062'], name: 'Salos gartraukis 90 cm', lab: 60, hrs: 1.5, sockets: 1 });
  mod('F', { km: 'filler', model: 'kmFiller', w: 3, d: DEP, h: BASEH, name: 'Užpildas (iki 5 cm)', lab: 10, hrs: 0.3, est: [['Užpildas iki 5 cm × 87 cm (KAT nėra)', 18]] });
  // stalviršiai: kategorija pagal medžiagą (kaina – medžiagos €/m, tikras ilgis per N.itemMult)
  const topCat = (mid) => {
    const m = mid && N.MAT[mid];
    const cat = 'km-top' + (m ? '@' + mid : '');
    if (!N.ITEMS[cat]) {
      N.ITEMS[cat] = { name: 'Stalviršis' + (m ? ' – ' + m.name : ''), grp: 'Virtuvė', w: 100, d: TOPD, h: TOPT, z: TOPZ, model: 'kmTop', sym: 'km', price: (m && m.price) || 'VIR-02', perM: true, hidden: true, km: 'top', colors: FRONTS(), sockets: 4, wall: true, topColor: m ? m.color : null };
    }
    return cat;
  };
  topCat(null);
  const worktops = () => (N.matsOf ? N.matsOf('worktop') : []);
  worktops().forEach((m) => topCat(m.id));
  const baseName = N.itemName;
  // stalviršio daugiklis (medžiaga × tikras ilgis su išpjovomis) – taisyklė vieninteliam N.itemMult (catalog-plus.js; ARCHITEKTURA-v2 E1)
  (N.itemMultRules = N.itemMultRules || []).push((o, m) => {
    const c = N.ITEMS[o.cat];
    if (c && c.km === 'top') { const mt = o.tmat && N.MAT[o.tmat]; const dm = N.itemDims(o); return (mt && mt.mult ? mt.mult : 1) * ((o.len || dm.w) / (dm.w || 1)); }
    return m;
  });
  N.itemName = (o) => {
    const c = N.ITEMS[o.cat];
    if (c && c.km) {
      if (c.km === 'top') return c.name + (o.len ? `, ${f1(o.len / 100)} m su išpjovomis` : '');
      if (c.km === 'filler') return `${c.name}, ${Math.round(N.itemDims(o).w)} cm`;
      const col = (c.colors || []).find((x) => x[0] === o.color);
      return c.name + (col && c.km !== 'hood' ? ', fasadai ' + col[1].toLowerCase() : '');
    }
    return baseName ? baseName(o) : (c && c.name) || '';
  };
  const isKm = (it) => !!(it && it.kg);
  const defOf = (it) => N.ITEMS[it.cat] || {};

  /* ================= Geometrija ================= */
  // standartinių pločių užpildymo lentelė – linijos sprendiklis (core/runs.js, ARCHITEKTURA-v2 c dalis): FILL[g] – pločiai g × 5 cm ilgiui, FILL.cost[g]
  const FILL_PEN = { 60: 0, 80: 1, 40: 2, 45: 3, 30: 4, 90: 4 };
  const FILL = N.Core && N.Core.Runs ? N.Core.Runs.table(BW, FILL_PEN, 400) : (() => { // atsarginis kelias, jei core/runs.js neįkeltas
    const cost = (a) => a.length * 10 + a.reduce((s, w) => s + FILL_PEN[w], 0);
    const best = [[]];
    for (let g = 1; g <= 400; g++) { let b = null; for (const w of BW) { const u = w / 5; if (u <= g && best[g - u]) { const c = best[g - u].concat([w]); if (!b || cost(c) < cost(b)) b = c; } } best[g] = b ? b.slice().sort((x, y) => y - x) : null; }
    best.cost = best.map((a) => (a ? cost(a) : Infinity));
    return best;
  })();

  /** Vidiniai patalpos kraštai (sienų paviršiai): A, B, u, nIn, W, t, convA/convB (90° kampas), angos. */
  function innerEdges(p, r) {
    const g = N.levelGeom(p, r.level), S = p.settings, P = r.pts, n0 = P.length;
    const raw = [];
    P.forEach((a, i) => {
      const b = P[(i + 1) % n0], L = G.dist(a, b);
      if (L < 1) return;
      const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      let nIn = [-u[1], u[0]];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!G.inPoly(ad(m, nIn, 3), P)) nIn = [-nIn[0], -nIn[1]];
      let w = null;
      for (const q of g.walls) {
        if (q.kind === 'fence' || q.kind === 'rail') continue;
        const pa = G.proj(q.a, q.b, a), pb = G.proj(q.a, q.b, b), pm = G.proj(q.a, q.b, m);
        if (pm.d < 2 && pm.t > -0.01 && pm.t < 1.01 && pa.d < 3 && pb.d < 3) { w = q; break; }
      }
      raw.push({ i, a, b, u, nIn, t: w ? w.t : S.intWall, ext: !!(w && w.ext) });
    });
    const E = [];
    raw.forEach((e) => {
      const l = E[E.length - 1];
      if (l && dot(l.u, e.u) > 0.9999 && l.t === e.t) l.b = e.b; else E.push(Object.assign({}, e));
    });
    if (E.length > 2 && dot(E[0].u, E[E.length - 1].u) > 0.9999 && E[0].t === E[E.length - 1].t) { const l = E.pop(); E[0].a = l.a; E[0].i = l.i; }
    const n = E.length;
    E.forEach((e) => { e.o = ad(e.a, e.nIn, e.t / 2); });
    const inter = (e1, e2) => {
      const d = e1.u[0] * e2.u[1] - e1.u[1] * e2.u[0];
      if (Math.abs(d) < 1e-6) return e2.o.slice();
      const dx = e2.o[0] - e1.o[0], dy = e2.o[1] - e1.o[1];
      const s = (dx * e2.u[1] - dy * e2.u[0]) / d;
      return [e1.o[0] + e1.u[0] * s, e1.o[1] + e1.u[1] * s];
    };
    E.forEach((e, k) => { e.A = inter(E[(k - 1 + n) % n], e); e.k = k; });
    E.forEach((e, k) => {
      e.prev = E[(k - 1 + n) % n]; e.next = E[(k + 1) % n]; e.B = e.next.A;
      e.W = Math.max(0, dot([e.B[0] - e.A[0], e.B[1] - e.A[1]], e.u));
      e.convA = dot(e.prev.u, e.nIn) < -0.99; e.convB = dot(e.next.u, e.nIn) > 0.99;
      e.ops = [];
    });
    g.openings.forEach((x) => {
      if (!x.wall) return;
      const fr = N.openingFrame(x), o = x.o;
      for (const e of E) {
        const pr = G.proj(e.a, e.b, fr.c);
        if (pr.d > 3 || pr.t < -0.01 || pr.t > 1.01) continue;
        const s = dot([fr.c[0] - e.A[0], fr.c[1] - e.A[1]], e.u);
        const win = o.kind === 'window';
        const sill = win ? (o.sill != null ? o.sill : 90) : 0;
        e.ops.push({ win, a: s - o.w / 2, b: s + o.w / 2, sill, top: sill + (o.h || (win ? 140 : 210)), o });
        break;
      }
    });
    return { E, g, poly: E.map((e) => e.A) };
  }
  const SP = (e, s, d = 0) => ad(ad(e.A, e.u, s), e.nIn, d); // taškas krašto koordinatėmis (s išilgai, d nuo sienos)
  const local = (e, q) => { const v = [q[0] - e.A[0], q[1] - e.A[1]]; return [dot(v, e.u), dot(v, e.nIn)]; };

  /** Durų varstymo zonos ir priėjimai abiejose pusėse (60 cm). */
  function doorZones(g) {
    const Z = [];
    g.openings.forEach((x) => {
      if (!x.wall || x.o.kind === 'window') return;
      const o = x.o, { u, n, c, t } = N.openingFrame(x);
      const dt = (N.DOOR_TYPES && N.DOOR_TYPES[o.type]) || {};
      const hw = o.w / 2, off = t / 2 + 1;
      const rect = (sv, L) => { const p0 = [c[0] - u[0] * hw + sv[0] * off, c[1] - u[1] * hw + sv[1] * off], p1 = [c[0] + u[0] * hw + sv[0] * off, c[1] + u[1] * hw + sv[1] * off]; return [p0, p1, ad(p1, sv, L), ad(p0, sv, L)]; };
      if (!dt.style || ['panel', 'classic', 'glass', 'side', 'double'].includes(dt.style)) {
        const s = o.flip ? -1 : 1;
        Z.push(rect([n[0] * s, n[1] * s], dt.style === 'double' ? hw : o.w));
      }
      Z.push(rect(n, 60), rect([-n[0], -n[1]], 60));
    });
    return Z;
  }
  const merge = (iv) => { const s = iv.filter((q) => q[1] > q[0]).sort((a, b) => a[0] - b[0]); const out = []; s.forEach((q) => { const l = out[out.length - 1]; if (l && q[0] <= l[1]) l[1] = Math.max(l[1], q[1]); else out.push(q.slice()); }); return out; };
  const freeOf = (iv, lo, hi) => { const out = []; let x = lo; merge(iv).forEach(([a, b]) => { if (b <= x) return; if (a > x) out.push([x, Math.min(a, hi)]); x = Math.max(x, b); }); if (x < hi) out.push([x, hi]); return out.filter((q) => q[1] - q[0] > 0.5); };
  const hits = (iv, a, b) => iv.some((q) => q[0] < b - 0.5 && a < q[1] - 0.5);

  /** Užblokuoti intervalai kraštui: apatinėms (base), aukštoms (tall) ir viršutinėms (up) spintelėms. */
  function blocks(ctx, e) {
    if (e.bl) return e.bl;
    const base = [], tall = [], up = [];
    e.ops.forEach((q) => {
      if (!q.win) { base.push([q.a - 10, q.b + 10]); tall.push([q.a - 10, q.b + 10]); up.push([q.a - 10, q.b + 10]); return; }
      if (q.sill < TOPZ + TOPT) base.push([q.a - 5, q.b + 5]);
      if (q.sill < TALLH) tall.push([q.a - 5, q.b + 5]);
      if (q.sill < UPZ + UPH && q.top > UPZ) up.push([q.a - 5, q.b + 5]);
    });
    ctx.zones.forEach((Zp) => {
      let s0 = Infinity, s1 = -Infinity, d0 = Infinity, d1 = -Infinity;
      Zp.forEach((q) => { const [s, d] = local(e, q); s0 = Math.min(s0, s); s1 = Math.max(s1, s); d0 = Math.min(d0, d); d1 = Math.max(d1, d); });
      if (d1 > 1 && d0 < DEP + 1 && s1 > 1 && s0 < e.W - 1) { base.push([s0, s1]); tall.push([s0, s1]); }
    });
    e.bl = { base: merge(base), tall: merge(tall.concat(base)), up: merge(up) };
    return e.bl;
  }

  /* ================= Patalpa ir esami baldai ================= */
  const KIT_OLD = /^(kit-|fridge|pantry|wine-cooler|kat-?kit)/;
  const isOldKitchen = (it) => !it.kg && (KIT_OLD.test(it.cat) || defOf(it).grp === 'Virtuvė');
  function eligible(p, r) {
    if (!r || N.isOutdoor(r)) return false;
    if (r.kitchen || r.type === 'kitchen' || /virtuv/i.test(r.name || '')) return true;
    return p.items.some((it) => it.level === r.level && /^kit-/.test(it.cat) && G.inPoly([it.x, it.y], r.pts));
  }
  function context(p, r) {
    const ie = innerEdges(p, r);
    const ctx = Object.assign(ie, { p, r, zones: doorZones(ie.g), open: r.type !== 'kitchen' });
    ctx.items = p.items.filter((it) => it.level === r.level && G.inPoly([it.x, it.y], r.pts));
    ctx.others = p.items.filter((it) => it.level === r.level && !(it.kg === r.id) && !(isOldKitchen(it) && G.inPoly([it.x, it.y], r.pts)));
    // esamos virtuvės (šablono) kraštas ir ribos
    const wallIts = ctx.items.filter((it) => (isOldKitchen(it) || it.kg === r.id) && !/island|stool/.test(it.cat) && defOf(it).km !== 'top');
    const vote = new Map();
    wallIts.forEach((it) => {
      const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, f = [-Math.sin(a), Math.cos(a)];
      const back = ad([it.x, it.y], f, -dm.d / 2);
      for (const e of ctx.E) {
        if (dot(f, e.nIn) < 0.9) continue;
        if (Math.abs(local(e, back)[1]) > 15) continue;
        const s = local(e, [it.x, it.y])[0];
        const v = vote.get(e) || { w: 0, s0: Infinity, s1: -Infinity };
        v.w += dm.w; v.s0 = Math.min(v.s0, s - dm.w / 2); v.s1 = Math.max(v.s1, s + dm.w / 2);
        vote.set(e, v);
        break;
      }
    });
    let best = null;
    vote.forEach((v, e) => { if (!best || v.w > best.v.w) best = { e, v }; });
    ctx.hint = best ? { e: best.e, s0: Math.max(0, best.v.s0), s1: Math.min(best.e.W, best.v.s1) } : null;
    const isl = ctx.items.find((it) => /^kit-island/.test(it.cat) || (it.kg === r.id && it.kr === 'i'));
    ctx.hadIsland = !!isl;
    ctx.islandAt = isl ? [isl.x, isl.y] : null;

    return ctx;
  }

  /* ================= Eilės pagal formą ================= */
  const endType = (e, s, atA) => (atA ? (s < 0.5 && e.convA ? 'wall' : 'open') : (s > e.W - 0.5 && e.convB ? 'wall' : 'open'));
  function pickRange(free, want, minL) {
    let best = null, bo = -Infinity;
    for (const [a, b] of free) {
      if (b - a < minL) continue;
      const o = Math.min(b, want[1]) - Math.max(a, want[0]);
      const sc = o > 0 ? o : -Math.min(Math.abs(a - want[1]), Math.abs(want[0] - b));
      if (sc > bo) { bo = sc; best = [a, b]; }
    }
    if (!best) return null;
    let s0 = Math.max(best[0], Math.min(want[0], best[1] - minL)), s1 = Math.min(best[1], Math.max(want[1], s0 + minL));
    if (s1 - s0 < minL) { s0 = Math.max(best[0], s1 - minL); s1 = Math.min(best[1], s0 + minL); }
    if (s1 - s0 < minL - 0.5) return null;
    if (s0 - best[0] < 70) s0 = best[0];
    if (best[1] - s1 < 70) s1 = best[1];
    return [s0, s1];
  }
  const CAP = { line: [480, 600], Lm: [400, 480], Ll: [260, 330], Um: [420, 540], Ul: [240, 300], island: [480, 560], par: [420, 520] };
  const cap = (ctx, k) => CAP[k][ctx.open ? 0 : 1];

  /** Eilės (runs) formai: { e, s0, s1, ea, eb ('wall' | 'open' | 'corner' | 'cadj'), role, isl }. */
  function buildRuns(ctx, e, shape, k, side) {
    const bl = blocks(ctx, e), free = freeOf(bl.base, 0, e.W);
    const want0 = k && k.e === e.i && k.s0 != null ? [k.s0, k.s1] : ctx.hint && ctx.hint.e === e ? [ctx.hint.s0, ctx.hint.s1] : null;
    const runs = [];
    const leg = (le, atB, len) => { // atB: kampas krašto le gale B
      const lbl = blocks(ctx, le), lf = freeOf(lbl.base, 0, le.W);
      const iv = lf.find((q) => (atB ? q[1] > le.W - 0.5 : q[0] < 0.5));
      if (!iv) return null;
      const L = Math.min(len, iv[1] - iv[0]);
      if (L < 90 + 60 - 0.5) return null;
      return atB ? { e: le, s0: le.W - L, s1: le.W - 90, ea: endType(le, le.W - L, true), eb: 'cadj' } : { e: le, s0: 90, s1: L, ea: 'cadj', eb: endType(le, L, false) };
    };
    if (shape === 'line' || shape === 'island' || shape === 'par') {
      const c = cap(ctx, shape === 'line' ? 'line' : shape);
      const want = want0 || [0, Math.min(e.W, c)];
      // Modulis A: sala ir dvieilė – kaitlentė kitoje eilėje, todėl pagrindinė eilė gali būti 240 cm (šaldytuvas + plautuvė + indaplovė);
      // trumpesnė eilė bandoma tik tada, kai 300 cm vietos nėra (esami išdėstymai nesikeičia)
      const rg = pickRange(free, [want[0], Math.min(want[1], want[0] + c)], 300) || (shape !== 'line' ? pickRange(free, [want[0], Math.min(want[1], want[0] + c)], 240) : null);
      if (!rg) return null;
      runs.push({ e, s0: rg[0], s1: rg[1], ea: endType(e, rg[0], true), eb: endType(e, rg[1], false), role: 'm' });
      if (shape === 'island') {
        const L = rg[1] - rg[0];
        let il = fl5(Math.min(k && k.il ? k.il : 240, L - 40, e.W - 190)); // Modulis A: sala trumpesnė už sieną bent 2 × 90 cm (praėjimai aplink salą)
        if (il < 120) return null;
        let io = k && k.io != null && k.e === e.i ? k.io : (rg[0] + rg[1]) / 2;
        if (!(k && k.io != null && k.e === e.i) && ctx.islandAt) io = Math.min(rg[1] - il / 2, Math.max(rg[0] + il / 2, local(e, ctx.islandAt)[0]));
        runs.push({ e, s0: io - il / 2, s1: io + il / 2, ea: 'open', eb: 'open', role: 'i', isl: true });
      }
      if (shape === 'par') {
        let best = null;
        for (const o of ctx.E) {
          if (o === e || dot(o.u, e.u) > -0.99) continue;
          const D = local(e, o.A)[1];
          if (D < TOPD * 2 + 100 - 0.5 || D > 320) continue;
          const pa = local(o, SP(e, rg[1])), pb = local(o, SP(e, rg[0]));
          const of = freeOf(blocks(ctx, o).base, 0, o.W);
          const r2 = pickRange(of, [Math.max(0, pa[0]), Math.min(o.W, pb[0])], 120);
          if (!r2) continue;
          if (!best || r2[1] - r2[0] > best.r2[1] - best.r2[0]) best = { o, r2 };
        }
        if (!best) return null;
        runs.push({ e: best.o, s0: best.r2[0], s1: best.r2[1], ea: endType(best.o, best.r2[0], true), eb: endType(best.o, best.r2[1], false), role: 'o' });
      }
      return runs;
    }
    if (shape === 'L') {
      const c = cap(ctx, 'Lm'), cl = cap(ctx, 'Ll');
      const atA = side === 'A';
      if (atA ? !e.convA : !e.convB) return null;
      const iv = free.find((q) => (atA ? q[0] < 0.5 : q[1] > e.W - 0.5));
      if (!iv) return null;
      const len = Math.min(iv[1] - iv[0], want0 ? Math.max(want0[1] - want0[0], 210) : c, c + 200);
      if (len < 210) return null;
      const m = atA ? { e, s0: 0, s1: len, ea: 'corner', eb: endType(e, len, false), role: 'm' } : { e, s0: e.W - len, s1: e.W, ea: endType(e, e.W - len, true), eb: 'corner', role: 'm' };
      const lg = atA ? leg(e.prev, true, k && k.la ? k.la : cl) : leg(e.next, false, k && k.lb ? k.lb : cl);
      if (!lg) return null;
      lg.role = atA ? 'a' : 'b';
      return [m, lg];
    }
    if (shape === 'U') {
      if (!e.convA || !e.convB) return null;
      if (!(free.length === 1 && free[0][0] < 0.5 && free[0][1] > e.W - 0.5)) return null;
      if (e.W - TOPD * 2 < 120 - 0.5 || e.W > cap(ctx, 'Um') + 0.5) return null;
      const cl = cap(ctx, 'Ul');
      const la = leg(e.prev, true, k && k.la ? k.la : cl), lb = leg(e.next, false, k && k.lb ? k.lb : cl);
      if (!la || !lb) return null;
      la.role = 'a'; lb.role = 'b';
      return [{ e, s0: 0, s1: e.W, ea: 'corner', eb: 'corner', role: 'm' }, la, lb];
    }
    return null;
  }

  /* ================= Išdėstymo paieška ================= */
  function prep(ctx, ru) {
    const e = ru.e;
    let { s0, s1, ea, eb } = ru;
    let L = s1 - s0;
    let rem = L - fl5(L);
    if (rem > 4.999) rem = 0;
    let fA = 0, fB = 0;
    if (rem > 0.05) {
      if (ea === 'open') { s0 += rem; } else if (eb === 'open') { s1 -= rem; } else if (ea === 'wall') fA = rem; else if (eb === 'wall') fB = rem; else if (ea === 'corner' || ea === 'cadj') fA = rem; else fB = rem;
    }
    L = s1 - s0;
    const cA = ea === 'corner' ? 90 : 0, cB = eb === 'corner' ? 90 : 0;
    const x0 = cA + fA, n = Math.round((L - cA - cB - fA - fB) / 5);
    if (n < 0) return null;
    const q = Object.assign({}, ru, { s0, s1, L, fA, fB, cA, cB, x0, n, o0: ru.s0, o1: ru.s1, tA: ea === 'corner' ? 'corner' : ea, tB: eb === 'corner' ? 'corner' : eb });
    q.front = ru.isl ? [-e.nIn[0], -e.nIn[1]] : e.nIn;
    q.dc = ru.isl ? ISL_C : DEP / 2;
    const bl = blocks(ctx, e);
    const loc = (iv) => iv.map(([a, b]) => [a - s0 - x0, b - s0 - x0]);
    q.tallIv = ru.isl ? [] : loc(bl.tall);
    q.upIv = ru.isl ? [] : loc(bl.up);
    q.wins = ru.isl ? [] : e.ops.filter((o) => o.win && o.sill >= TOPZ + TOPT && o.sill < UPZ + UPH).map((o) => ((o.a + o.b) / 2 - s0 - x0) / 5).filter((c) => c > 3 && c < n - 3);
    q.pt = (x) => SP(e, s0 + x0 + x, q.dc);
    return q;
  }

  function search(ctx, runs, opt = {}) {
    const R = runs.map((ru) => prep(ctx, ru));
    if (R.some((q) => !q)) return null;
    const isl = R.findIndex((q) => q.isl);
    const wallR = R.map((q, i) => i).filter((i) => !R[i].isl);
    const tallOpts = [];
    wallR.forEach((ri) => {
      const q = R[ri];
      ['A', 'B'].forEach((end) => {
        const t = end === 'A' ? q.tA : q.tB;
        if (t !== 'wall' && t !== 'open') return;
        for (const comp of [['F', 'O'], ['F']]) {
          const wu = comp.length * 12;
          if (wu > q.n) continue;
          const a = end === 'A' ? 0 : q.n - wu;
          if (hits(q.tallIv, a * 5, (a + wu) * 5)) continue;
          tallOpts.push({ ri, end, comp, a, b: a + wu });
        }
      });
    });
    if (!tallOpts.length) return { err: 'Nėra vietos aukštai spintai su šaldytuvu (eilės gale – langas arba durys).' };
    const winAny = wallR.some((i) => R[i].wins.length);
    const sinkC = (broad) => {
      const out = [];
      wallR.forEach((ri) => {
        const q = R[ri];
        if (winAny && !broad) {
          q.wins.forEach((wc) => { for (let d = -5; d <= 5; d++) { const a = Math.round(wc - 6) + d; if (a >= 0 && a + 12 <= q.n) out.push({ ri, a, w: 12, wd: Math.abs(a + 6 - wc) }); } });
        } else for (let a = 0; a + 12 <= q.n; a++) out.push({ ri, a, w: 12, wd: null });
      });
      return out;
    };
    const hobRuns = isl >= 0 ? [isl] : wallR;
    const hobPos = new Map();
    hobRuns.forEach((ri) => {
      const q = R[ri];
      [12, 16].forEach((w) => {
        const L = [];
        for (let a = 0; a + w <= q.n; a++) {
          const ha = w === 16 ? a - 1 : a, hb = w === 16 ? a + 17 : a + 12;
          if (!q.isl && hits(q.upIv, ha * 5, hb * 5)) continue; // gartraukis ne virš lango / durų
          L.push(a);
        }
        hobPos.set(ri + ':' + w, L);
      });
    });
    let best = null, evals = 0;
    const tri = (S, H, T) => {
      const sp = R[S.ri].pt((S.a + 6) * 5), hp = R[H.ri].pt((H.a + H.w / 2) * 5);
      const fa = T.end === 'A' ? T.a : T.b - 12, fp = R[T.ri].pt((fa + 6) * 5);
      const a = G.dist(sp, hp), b = G.dist(hp, fp), c = G.dist(fp, sp);
      const L = TRI();
      return { a, b, c, sum: a + b + c, ok: [a, b, c].every((v) => v >= L.sMin - 0.5 && v <= L.sMax + 0.5) && a + b + c >= L.min - 0.5 && a + b + c <= L.max + 0.5 };
    };
    const run = (broad, dws) => {
      for (const T of tallOpts) for (const S of sinkC(broad)) for (const side of [1, -1]) for (const dw of dws) {
        const sa = side < 0 ? S.a - dw : S.a, sb = side < 0 ? S.a + 12 : S.a + 12 + dw;
        const qs = R[S.ri];
        if (sa < 0 || sb > qs.n) continue;
        if (T.ri === S.ri && sa < T.b && T.a < sb) continue;
        for (const hr of hobRuns) for (const hw of T.comp.length > 1 ? [12, 16] : [12]) for (const ha of hobPos.get(hr + ':' + hw)) {
          evals++;
          const H = { ri: hr, a: ha, w: hw };
          const hb = ha + hw;
          if (hr === S.ri && ha < sb && sa < hb) continue;
          if (hr === T.ri && ha < T.b && T.a < hb) continue;
          // darbinis paviršius tarp plautuvės ir kaitlentės ≥ 60 cm (indaplovė po stalviršiu – įskaičiuojama)
          if (hr === S.ri) { const gap = ha >= sb ? ha - (S.a + 12) : S.a - hb; if (gap < 12) continue; }
          let cost = 0, ok = true;
          for (let ri = 0; ri < R.length && ok; ri++) {
            const q = R[ri], bl = [];
            if (T.ri === ri) bl.push({ k: 'T', a: T.a, b: T.b });
            if (S.ri === ri) bl.push({ k: 'S', a: sa, b: sb });
            if (hr === ri) bl.push({ k: 'H', a: ha, b: hb });
            bl.sort((x, y) => x.a - y.a);
            let prev = 0, pk = q.tA;
            for (let j = 0; j <= bl.length; j++) {
              const cur = bl[j], end = cur ? cur.a : q.n, ck = cur ? cur.k : q.tB;
              const g = end - prev;
              if (g < 0 || !FILL[g]) { ok = false; break; }
              cost += FILL.cost[g] * 0.3;
              // kaitlentė ≥ 30 cm nuo aukštos spintos, sienos ar laisvo galo
              if (pk === 'H' || ck === 'H') {
                const other = pk === 'H' ? ck : pk;
                const gcm = g * 5 + (other === 'wall' ? (pk === 'H' ? q.fB : q.fA) : 0);
                if ((other === 'T' || other === 'wall' || other === 'open') && gcm < 30 - 0.5) { ok = false; break; }
                if ((other === 'corner' || other === 'cadj') && gcm < 30) cost += 40;
              }
              if (cur) { prev = cur.b; pk = cur.k; }
            }
          }
          if (!ok) continue;
          const t = tri(S, H, T);
          if (!t.ok) continue;
          cost += S.wd != null ? S.wd * 10 : winAny ? 150 : 0;
          cost += Math.abs(t.sum - 560) * 0.08;
          if (hr === S.ri && (side > 0) !== (ha > S.a)) cost += 25; // indaplovė ne tarp plautuvės ir kaitlentės
          if (T.comp.length < 2) cost += 12;
          if (T.ri === S.ri && (sa === T.b || sb === T.a)) cost += 15;
          if (hw === 16) cost += 6;
          if (!best || cost < best.cost) best = { cost, T, S: Object.assign({ sa, sb, side, dw }, S), H, tri: t };
        }
      }
    };
    run(false, [12]);
    if (!best && winAny) run(true, [12]);
    if (!best) run(true, [9]);
    if (!best) return { err: 'Nepavyko išdėstyti plautuvės, kaitlentės ir šaldytuvo pagal darbo trikampio ir atstumų taisykles.', evals };
    best.R = R; best.evals = evals;
    return best;
  }

  /* ================= Moduliai → daiktai ================= */
  /** Pagrindinės (apatinės) eilių spintelės iš paieškos rezultato (T, S, H blokai + standartiniai užpildai). */
  function baseMods(L) {
    const { R, T, S, H } = L;
    const mods = [];
    R.forEach((q, ri) => {
      const put = (code, a, b, extra) => mods.push(Object.assign({ q, ri, code, a, b }, extra || {}));
      if (q.cA) put('C90', 0, 90);
      if (q.fA > 0.05) put('F', q.cA, q.cA + q.fA);
      const bl = [];
      if (T.ri === ri) {
        const seq = T.end === 'A' ? T.comp : T.comp.slice().reverse();
        seq.forEach((c, j) => bl.push({ code: c === 'F' ? 'TF60' : 'TO60', a: T.a + j * 12, b: T.a + j * 12 + 12, k: 'T' }));
      }
      if (S.ri === ri) {
        const dwC = S.dw === 12 ? 'W60' : 'W45';
        if (S.side < 0) { bl.push({ code: dwC, a: S.sa, b: S.a, k: 'W' }); bl.push({ code: 'S60', a: S.a, b: S.a + 12, k: 'S' }); }
        else { bl.push({ code: 'S60', a: S.a, b: S.a + 12, k: 'S' }); bl.push({ code: dwC, a: S.a + 12, b: S.sb, k: 'W' }); }
      }
      if (H.ri === ri) bl.push({ code: T.comp.length > 1 ? (H.w === 16 ? 'H80D' : 'H60D') : 'H60', a: H.a, b: H.a + H.w, k: 'H' });
      bl.sort((x, y) => x.a - y.a);
      let prev = 0, pk = null;
      const X = (u) => q.x0 + u * 5;
      for (let j = 0; j <= bl.length; j++) {
        const cur = bl[j], end = cur ? cur.a : q.n;
        const g = end - prev;
        if (g > 0) {
          let parts = FILL[g].slice();
          const nearH = (cur && cur.k === 'H') ? 'end' : pk === 'H' ? 'start' : null;
          if (nearH) { const i = parts.findIndex((w) => w === 40 || w === 60 || w === 80); if (i >= 0) { const w = parts.splice(i, 1)[0]; if (nearH === 'end') parts.push(w); else parts.unshift(w); parts.drawer = nearH; } }
          let x = X(prev);
          parts.forEach((w, pi) => {
            const dr = (parts.drawer === 'start' && pi === 0) || (parts.drawer === 'end' && pi === parts.length - 1);
            put((dr ? 'D' : 'B') + w, x, x + w);
            x += w;
          });
        }
        if (cur) { put(cur.code, X(cur.a), X(cur.b), { k: cur.k }); prev = cur.b; pk = cur.k; }
      }
      if (q.fB > 0.05) put('F', q.L - q.cB - q.fB, q.L - q.cB);
      if (q.cB) put('C90', q.L - 90, q.L);
    });
    return mods;
  }
  const KOF = { tall: 'T', hob: 'H', sink: 'S', dish: 'W' };
  /** Apatinės spintelės iš linijų sekų (k.runs[].seq, core/runs.js): moduliai išdėstomi iš eilės, suma = linijos ilgis. */
  function seqMods(R, runs) {
    const mods = [];
    R.forEach((q, ri) => {
      let x = 0;
      runs[ri].seq.forEach((e) => {
        const M = MODS[e.c];
        mods.push(Object.assign({ q, ri, code: e.c, a: x, b: x + e.w }, M && KOF[M.km] ? { k: KOF[M.km] } : {}));
        x += e.w;
      });
    });
    return mods;
  }
  /** Linijų įrašas k.runs: [{role, len, seq: [{c, w}]}] – modulių seka kiekvienai eilei (taisyklės, pločio keitimas, kaina). */
  function runsRecord(R, mods) {
    return R.map((q, ri) => {
      const own = mods.filter((m) => m.ri === ri).sort((a, b) => a.a - b.a);
      own.forEach((m, si) => { m.si = si; });
      return { role: q.role, len: r1(q.L), seq: own.map((m) => ({ c: m.code, w: r1(m.b - m.a) })) };
    });
  }
  function expand(ctx, L, k) {
    const R = L.R;
    const mods = L.mods || baseMods(L);
    // viršutinės spintelės ir gartraukis
    const ups = [];
    R.forEach((q, ri) => {
      if (q.isl) return;
      const own = mods.filter((m) => m.ri === ri);
      const hob = own.find((m) => m.k === 'H');
      const blk = q.upIv.map(([a, b]) => [a + q.x0, b + q.x0]);
      if (hob) {
        if (hob.b - hob.a <= 60 && k.upper !== false) { ups.push({ q, ri, code: 'HD60', a: hob.a, b: hob.b }); blk.push([hob.a, hob.b]); }
        else { const c = (hob.a + hob.b) / 2; ups.push({ q, ri, code: 'HW90', a: c - 45, b: c + 45 }); blk.push([c - 45, c + 45]); }
      }
      if (k.upper === false) return;
      const tall = own.filter((m) => m.k === 'T');
      const span = merge(own.filter((m) => m.k !== 'T').map((m) => [m.a, m.b]));
      const solid = (x) => x < 0.5 || x > q.L - 0.5 ? q.tA === 'wall' || q.tB === 'wall' || q.tA === 'corner' || q.tB === 'corner' : tall.some((t) => Math.abs(t.a - x) < 0.5 || Math.abs(t.b - x) < 0.5);
      span.forEach(([a0, b0]) => {
        freeOf(blk, a0, b0).forEach(([a, b]) => {
          let U = fl5(b - a + 0.01);
          while (U >= 30 && !FILL[U / 5]) U -= 5;
          if (U < 30) return;
          const parts = FILL[U / 5];
          const startA = solid(a) || !solid(b) ? a : b - U;
          let x = startA;
          parts.forEach((w) => { ups.push({ q, ri, code: 'U' + w, a: x, b: x + w }); x += w; });
        });
      });
    });
    if (R.some((q) => q.isl)) {
      const hob = mods.find((m) => m.k === 'H' && m.q.isl);
      if (hob) { const c = (hob.a + hob.b) / 2; ups.push({ q: hob.q, ri: hob.ri, code: 'HI90', a: c - 45, b: c + 45, isl: true }); }
    }
    return { mods, ups };
  }

  const rotOf = (f) => Math.round((Math.atan2(-f[0], f[1]) * 180) / Math.PI * 1000) / 1000;
  function buildItems(ctx, L, k, X) {
    const { r, p } = ctx;
    const { mods, ups } = X || expand(ctx, L, k);
    const col = k.front || FRONTS()[0][0];
    const out = [];
    const lvH = (N.getLevel(p, r.level) || { height: 270 }).height || 270;
    const item = (code, x, y, rot, extra) => {
      const M = MODS[code];
      const it = Object.assign({ id: N.uid('i'), level: r.level, cat: 'km-' + code.toLowerCase(), x: r1(x), y: r1(y), rot, color: col, kg: r.id, km: M.km }, k.fs ? { fs: k.fs } : {}, extra || {});
      out.push(it);
      return it;
    };
    mods.forEach((m) => {
      const q = m.q, e = q.e, M = MODS[m.code];
      const s = q.s0 + (m.a + m.b) / 2;
      if (m.code === 'C90') {
        const atA = m.a < 1;
        const corner = SP(e, atA ? q.s0 : q.s1);
        const u1 = atA ? e.u : [-e.u[0], -e.u[1]];
        const c = ad(ad(corner, u1, 45), e.nIn, 45);
        const rot = rotOf(e.nIn), ar = (rot * Math.PI) / 180, lx = [Math.cos(ar), Math.sin(ar)];
        item('C90', c[0], c[1], rot, Object.assign({ kr: q.role, fx: dot(lx, u1) < 0 ? 'cR' : 'cL' }, m.si != null ? { si: m.si } : {}));
        return;
      }
      const c = ad(SP(e, s), q.front, 0);
      const pos = q.isl ? SP(e, s, ISL_C) : ad(SP(e, s), e.nIn, M.d / 2);
      const extra = { kr: q.role };
      if (m.si != null) extra.si = m.si;
      if (m.code === 'F') { extra.w = r1(m.b - m.a); if (mods.some((t) => t.ri === m.ri && MODS[t.code].km === 'tall' && (Math.abs(t.a - m.b) < 1 || Math.abs(t.b - m.a) < 1))) extra.h = TALLH; }
      if (M.km === 'sink') extra.fx = 'sink';
      if (M.km === 'hob') extra.fx = 'hob';
      void c;
      item(m.code, pos[0], pos[1], rotOf(q.front), extra);
    });
    ups.forEach((m) => {
      const q = m.q, e = q.e, M = MODS[m.code];
      const s = q.s0 + (m.a + m.b) / 2;
      const pos = m.isl ? SP(e, s, ISL_C) : ad(SP(e, s), e.nIn, M.d / 2);
      const extra = { kr: q.role };
      if (m.code === 'HW90' || m.code === 'HI90') extra.h = Math.max(60, lvH - M.z);
      item(m.code, pos[0], pos[1], rotOf(q.front), extra);
    });
    // stalviršiai
    const tops = topPolys(ctx, L, mods);
    const tcat = topCat(k.top);
    tops.forEach((tp) => {
      const bb = G.bbox(tp.poly), cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
      const poly = tp.poly.map((v) => [r1(v[0] - cx), r1(v[1] - cy)]);
      const cut = [];
      out.filter((it) => it.kr && tp.roles.includes(it.kr) && (it.km === 'sink' || it.km === 'hob')).forEach((it) => {
        const a = (it.rot * Math.PI) / 180, f = [-Math.sin(a), Math.cos(a)];
        const w = N.itemDims(it).w;
        const c = ad([it.x, it.y], f, it.km === 'sink' ? 3 : 1);
        cut.push(it.km === 'sink' ? ['sink', r1(c[0] - cx), r1(c[1] - cy), w - 14, 42, it.rot] : ['hob', r1(c[0] - cx), r1(c[1] - cy), w - 4, 50, it.rot]);
      });
      const fx = 'top:' + hash(JSON.stringify([poly, cut]));
      item.call(null, 'F', 0, 0, 0); out.pop(); // (išlaiko id seką)
      out.push({ id: N.uid('i'), level: r.level, cat: tcat, x: r1(cx), y: r1(cy), rot: 0, w: r1(bb.w), d: r1(bb.h), color: col, tmat: k.top || undefined, kg: r.id, km: 'top', kr: tp.roles.join(''), poly, cut, len: r1(tp.len), fx });
    });
    // baro kėdės prie salos
    const isq = L.R.find((q) => q.isl);
    if (isq && N.ITEMS.stool) {
      const n = Math.max(1, Math.min(4, Math.floor(isq.L / 60)));
      for (let i = 0; i < n; i++) {
        const s = isq.s0 + (isq.L * (i + 0.5)) / n;
        const pos = SP(isq.e, s, ISL_F + DEP + 22);
        out.push({ id: N.uid('i'), level: r.level, cat: 'stool', x: r1(pos[0]), y: r1(pos[1]), rot: rotOf(isq.e.nIn), kg: r.id, km: 'stool', kr: 'i' });
      }
    }
    return out;
  }
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

  /** Stalviršio daugiakampiai: sujungtos sieninės eilės (L, U) – vienas daugiakampis; sala ir priešinga eilė – atskiri. */
  function topPolys(ctx, L, mods) {
    const R = L.R;
    const ext = (q, ri) => { // stalviršio ribos eilėje (be aukštų spintų)
      const own = mods.filter((m) => m.ri === ri && m.k !== 'T');
      if (!own.length) return null;
      return [Math.min(...own.map((m) => m.a)), Math.max(...own.map((m) => m.b))];
    };
    const out = [];
    const chain = (list) => { // list: [{q, ri}] iš eilės per kampus
      list = list.filter(({ q, ri }) => ext(q, ri)); // eilės tik su aukštomis spintomis (be stalviršio) – praleidžiamos (dvibutis: a – šaldytuvo spinta, m – pagrindinė)
      const pts = [], segE = [];
      let len = 0;
      list.forEach(({ q, ri }, j) => {
        const x = ext(q, ri);
        if (!x) return;
        const a = q.s0 + x[0], b = q.s0 + x[1];
        if (j === 0) pts.push(SP(q.e, q.ea === 'cadj' ? q.s0 - 90 : a));
        const endS = j < list.length - 1 ? (q.eb === 'cadj' ? q.s1 + 90 : q.e.W) : b;
        const startS = j === 0 ? (q.ea === 'cadj' ? q.s0 - 90 : a) : 0;
        pts.push(SP(q.e, j < list.length - 1 ? (q.eb === 'cadj' ? q.s1 + 90 : q.s1) : b));
        segE.push(q.e);
        len += endS - startS - (j > 0 ? TOPD : 0);
      });
      if (pts.length < 2) return;
      // poslinkis į vidų per TOPD
      const off = [];
      for (let i = 0; i < pts.length; i++) {
        const eA = segE[Math.max(0, i - 1)], eB = segE[Math.min(segE.length - 1, i)];
        if (i === 0 || i === pts.length - 1 || eA === eB) { off.push(ad(pts[i], (i === 0 ? eB : eA).nIn, TOPD)); continue; }
        off.push(ad(ad(pts[i], eA.nIn, TOPD), eB.nIn, TOPD));
      }
      out.push({ poly: pts.concat(off.reverse()), roles: list.map((x) => x.q.role), len });
    };
    const by = (role) => { const ri = R.findIndex((q) => q.role === role); return ri >= 0 ? { q: R[ri], ri } : null; };
    const m = by('m'), a = by('a'), b = by('b'), o = by('o'), i = by('i');
    if (a && b) chain([a, m, b]);
    else if (a) chain([a, m]);
    else if (b) chain([m, b]);
    else chain([m]);
    if (o) chain([o]);
    if (i) {
      const q = i.q;
      const p0 = SP(q.e, q.s0 - 2, ISL_T0), p1 = SP(q.e, q.s1 + 2, ISL_T0), p2 = SP(q.e, q.s1 + 2, ISL_T1), p3 = SP(q.e, q.s0 - 2, ISL_T1);
      out.push({ poly: [p0, p1, p2, p3], roles: ['i'], len: q.L + 4 });
    }
    return out;
  }

  /* ================= Patikros ================= */
  const sat = (A2, B2, tol = 2) => {
    for (const P of [A2, B2]) for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], ax = [-(b[1] - a[1]), b[0] - a[0]], L = Math.hypot(ax[0], ax[1]) || 1;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const q of A2) { const v = (q[0] * ax[0] + q[1] * ax[1]) / L; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
      for (const q of B2) { const v = (q[0] * ax[0] + q[1] * ax[1]) / L; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
      if (a1 - tol <= b0 || b1 - tol <= a0) return false;
    }
    return true;
  };
  const ptsOf = (it) => { const dm = N.itemDims(it); return G.itemPts(it, dm.w, dm.d); };
  const zOf = (it) => (it.z != null ? it.z : defOf(it).z || 0);
  const flat = (it) => { const dm = N.itemDims(it), c = defOf(it); return dm.h <= 3 || dm.d <= 6 || c.ceiling || c.sym === 'rug' || /rug|runner|curtain/i.test(c.model || ''); };

  /** Patikros pagal esamus daiktus: [{ code, ok, msg, fix, fixLabel }]. */
  function checks(p, r, ctx0) {
    const ctx = ctx0 || context(p, r);
    const k = r.kitchen || {};
    const its = p.items.filter((it) => it.kg === r.id);
    const out = [];
    const add = (code, ok, msg, fix, fixLabel, val) => out.push({ code, ok, msg, fix: ok ? null : fix || null, fixLabel, val }); // val – skaitinė reikšmė taisyklėms (core/rules.js)
    if (!its.length) return out;
    const sink = its.find((it) => it.km === 'sink'), hob = its.find((it) => it.km === 'hob'), fr = its.find((it) => it.cat === 'km-tf60');
    // 1. darbo trikampis
    if (!sink || !hob || !fr) add('tri', false, tt('Darbo trikampis: trūksta {x}.', { x: [!sink && tt('plautuvės'), !hob && tt('kaitlentės'), !fr && tt('šaldytuvo')].filter(Boolean).join(', ') }), 'relayout', 'Išdėstyti iš naujo');
    else {
      const P = (it) => [it.x, it.y];
      const a = G.dist(P(sink), P(hob)), b = G.dist(P(hob), P(fr)), c = G.dist(P(fr), P(sink)), s = a + b + c;
      const L = TRI();
      const okS = [a, b, c].every((v) => v >= L.sMin - 0.5 && v <= L.sMax + 0.5), okT = s >= L.min - 0.5 && s <= L.max + 0.5;
      add('tri', okS && okT, tt('Darbo trikampis {s} m (plautuvė–kaitlentė {a}, kaitlentė–šaldytuvas {b}, šaldytuvas–plautuvė {c} m); norma: suma {mn}–{mx} m, kiekviena kraštinė {smn}–{smx} m.', { s: f1(s / 100), a: f1(a / 100), b: f1(b / 100), c: f1(c / 100), mn: f1(L.min / 100), mx: f1(L.max / 100), smn: f1(L.sMin / 100), smx: f1(L.sMax / 100) }), 'relayout', 'Pataisyti', { sum: s, a, b, c });
    }
    // 2. darbinis paviršius tarp plautuvės ir kaitlentės
    if (sink && hob && sink.kr === hob.kr) {
      const a = (sink.rot * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)];
      const d = Math.abs(dot([hob.x - sink.x, hob.y - sink.y], u)) - (N.itemDims(sink).w + N.itemDims(hob).w) / 2;
      add('work', d >= 59.5, tt('Darbinis paviršius tarp plautuvės ir kaitlentės {d} cm (reikia ≥ 60 cm).', { d: Math.round(d) }), 'relayout', 'Pataisyti');
    } else if (sink && hob) add('work', true, tt('Plautuvė ir kaitlentė skirtingose eilėse – darbinio paviršiaus tarp jų pakanka.'));
    // 3. kaitlentė ≥ 30 cm nuo aukštos spintos ar sienos
    if (hob) {
      const a = (hob.rot * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], f = [-Math.sin(a), Math.cos(a)], hw = N.itemDims(hob).w / 2;
      const talls = its.filter((it) => it.km === 'tall').map(ptsOf);
      let min = 999;
      for (const sg of [-1, 1]) {
        for (let d = 0; d <= 30; d += 2.5) {
          const q = ad(ad([hob.x, hob.y], u, sg * (hw + d + 0.5)), f, 0);
          if (!G.inPoly(q, ctx.poly) || talls.some((P) => G.inPoly(q, P))) { min = Math.min(min, d); break; }
        }
      }
      add('hob', min >= 29.5, min >= 29.5 ? tt('Kaitlentė ≥ 30 cm nuo aukštos spintos ir sienos.') : tt('Kaitlentė tik {d} cm nuo aukštos spintos arba sienos (reikia ≥ 30 cm).', { d: Math.round(min) }), 'relayout', 'Pataisyti', min);
    }
    // 4. durys ir langai
    const bad = [];
    its.forEach((it) => {
      if (it.km === 'top' || it.km === 'stool') return;
      const P = ptsOf(it), z0 = zOf(it), dm = N.itemDims(it), z1 = z0 + (it.km === 'base' || it.km === 'drawer' || it.km === 'sink' || it.km === 'dish' || it.km === 'hob' || it.km === 'corner' || it.km === 'filler' ? TOPZ + TOPT : dm.h);
      if (z0 < 200 && ctx.zones.some((Z) => sat(P, Z))) { bad.push([it, tt('trukdo atsidaryti durims')]); return; }
      for (const e of ctx.E) {
        const L2 = P.map((q) => local(e, q));
        const d0 = Math.min(...L2.map((v) => v[1]));
        if (d0 > 3 || d0 < -3) continue;
        const s0 = Math.min(...L2.map((v) => v[0])), s1 = Math.max(...L2.map((v) => v[0]));
        for (const o of e.ops) {
          if (!(o.a < s1 - 1 && s0 < o.b - 1)) continue;
          if (!o.win) { bad.push([it, tt('užstoja duris')]); return; }
          if (o.sill < z1 - 1 && z0 < o.top - 1) { bad.push([it, tt('užstoja langą')]); return; }
        }
      }
    });
    out.openBad = bad.map(([it, m]) => ({ id: it.id, why: m }));
    add('open', !bad.length, bad.length ? tt('Durys ir langai: {x}.', { x: bad.slice(0, 3).map(([it, m]) => `${defOf(it).name.split(' ').slice(0, 3).join(' ')} ${m}`).join('; ') + (bad.length > 3 ? tt(' ir dar {n}', { n: bad.length - 3 }) : '') }) : tt('Durys ir langai neužstoti, varstymo zonos laisvos.'), 'relayout', 'Pataisyti');
    // 5. praėjimai
    const P0 = RP('R-KIT-PASSAGE', 'front', k.shape === 'U' || k.shape === 'island' ? 120 : 100); // praėjimas prieš spinteles (taisyklė R-KIT-PASSAGE)
    const runs = {};
    its.forEach((it) => { if (it.kr && it.kr.length === 1 && it.km !== 'top' && it.km !== 'stool' && it.km !== 'upper' && it.km !== 'hood' && it.kr !== 'i') (runs[it.kr] = runs[it.kr] || []).push(it); });
    const block = [];
    let wallHit = false;
    Object.entries(runs).forEach(([role, list]) => {
      const it0 = list[0], a = (it0.rot * Math.PI) / 180, f = [-Math.sin(a), Math.cos(a)];
      const e = ctx.E.find((x) => dot(x.nIn, f) > 0.99 && Math.abs(local(x, ad([it0.x, it0.y], f, -N.itemDims(it0).d / 2))[1]) < 4);
      if (!e) return;
      const body = list.filter((it) => it.km !== 'corner');
      if (!body.length) return;
      let s0 = Infinity, s1 = -Infinity;
      body.forEach((it) => ptsOf(it).forEach((q) => { const s = local(e, q)[0]; s0 = Math.min(s0, s); s1 = Math.max(s1, s); }));
      s0 += 1; s1 -= 1;
      const band = [SP(e, s0, TOPD + 1), SP(e, s1, TOPD + 1), SP(e, s1, TOPD + P0), SP(e, s0, TOPD + P0)];
      for (let s = s0; s <= s1 + 0.1; s += Math.max(10, (s1 - s0) / 12)) for (const d of [TOPD + 5, TOPD + P0 / 2, TOPD + P0 - 1]) if (!G.inPoly(SP(e, Math.min(s, s1), d), ctx.poly)) wallHit = true;
      p.items.forEach((it) => {
        if (it.level !== r.level || flat(it) || zOf(it) >= 90 || it.km === 'top' || it.km === 'upper' || it.km === 'hood') return;
        if (it.kg === r.id && it.kr === role) return;
        if (sat(ptsOf(it), band)) block.push({ it, e, role });
      });
    });
    const okP = !wallHit && !block.length;
    const nm = (it) => (it.kg ? (it.kr === 'i' ? tt('sala') : tt('kita virtuvės eilė')) : (defOf(it).name || it.cat).toLowerCase());
    add('pass', okP, okP ? tt('Praėjimai prieš spinteles ≥ {n} cm.', { n: P0 }) : block.length ? tt('Praėjimas prieš spinteles siauresnis nei {n} cm: trukdo {x}.', { n: P0, x: [...new Set(block.map((b) => nm(b.it)))].slice(0, 3).join(', ') }) : tt('Praėjimas prieš spinteles siauresnis nei {n} cm (per arti siena).', { n: P0 }), block.length && block.every((b) => !b.it.kg) ? 'pass' : 'shape', block.length && block.every((b) => !b.it.kg) ? 'Patraukti baldus' : 'Kita forma');
    out.pass = { block, P0 };
    return out;
  }

  /* ================= Generavimas ================= */
  function candidates(ctx, shape) {
    const list = ctx.E.filter((e) => e.W >= 150);
    const freeLen = (e) => Math.max(0, ...freeOf(blocks(ctx, e).base, 0, e.W).map((q) => q[1] - q[0]));
    return list.sort((a, b) => (ctx.hint && ctx.hint.e === b ? 1 : 0) - (ctx.hint && ctx.hint.e === a ? 1 : 0) || freeLen(b) - freeLen(a));
  }
  /** Numatyta fasadų spalva – kontrastinga sienai (audito radinys: balta virtuvė ant baltos sienos 3D beveik nematoma).
      Pirmenybė – medžio tonas, tada kitos katalogo spalvos; santykis ≥ 1,6:1 pagal santykinį skaistį. */
  const lum = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return 0.9; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0); };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  function defaultFront(p, r) {
    const wall = (N.MAT[r.wall] || {}).color || '#f4f3ef';
    const F = FRONTS().map((c) => c[0]);
    const pref = F.filter((c) => /^#(c9a27a|b8|a0|9ea0a1|3b3f45)/i.test(c)).concat(F);
    return pref.find((c) => contrast(c, wall) >= 1.6) || F[0];
  }
  /** Suplanuoja virtuvę (be pakeitimų projekte): { ok, k, items, L, checks, err }. */
  function plan(p, r, opt = {}) {
    const ctx = context(p, r);
    const k0 = Object.assign({ front: defaultFront(p, r), top: null, upper: true }, r.kitchen || {}, opt);
    if (opt.useSeq) return planSeq(p, r, ctx, k0, opt.runs || k0.runs);
    const shapes = opt.shape ? [opt.shape] : k0.shape && !opt.auto ? [k0.shape] : ctx.hadIsland ? ['island', 'L', 'line', 'U', 'par'] : ctx.open ? ['line', 'L', 'U', 'par', 'island'] : ['L', 'line', 'U', 'par', 'island'];
    let fallback = null, lastErr = null;
    for (const shape of shapes) {
      let edges = candidates(ctx, shape);
      if (k0.e != null && !opt.auto) { const ek = ctx.E.find((e) => e.i === k0.e); if (ek) edges = opt.fixed ? [ek] : [ek].concat(edges.filter((e) => e !== ek)); }
      for (const e of edges) {
        for (const side of shape === 'L' ? (k0.side === 'B' ? ['B', 'A'] : ['A', 'B']) : [null]) {
          const kk = Object.assign({}, k0, { shape });
          delete kk.auto; delete kk.old; delete kk.fixed;
          if (e.i !== k0.e || opt.auto) Object.assign(kk, { s0: null, s1: null, la: null, lb: null, io: null, il: null });
          const runs = buildRuns(ctx, e, shape, kk.s0 != null ? kk : null, side);
          if (!runs) continue;
          // sala neturi kirsti kitų baldų, durų ar sienų
          const iq = runs.find((q) => q.isl);
          if (iq && !islandFits(ctx, iq)) { lastErr = 'Salai nepakanka vietos (≥ 120 cm praėjimas ir vieta baro kėdėms).'; continue; }
          const L = search(ctx, runs);
          if (!L || L.err) { lastErr = (L && L.err) || lastErr; continue; }
          const m = L.R.find((q) => q.role === 'm');
          Object.assign(kk, { e: e.i, s0: r1(m.s0), s1: r1(m.s1), side, la: null, lb: null });
          const a = L.R.find((q) => q.role === 'a'), b = L.R.find((q) => q.role === 'b'), isq = L.R.find((q) => q.isl);
          if (a) kk.la = r1(a.e.W - a.s0); if (b) kk.lb = r1(b.s1);
          if (isq) { kk.io = r1((isq.s0 + isq.s1) / 2); kk.il = r1(isq.L); }
          const X = expand(ctx, L, kk);
          kk.runs = runsRecord(L.R, X.mods);
          delete kk.edited;
          const items = buildItems(ctx, L, kk, X);
          const res = { ok: true, k: kk, items, L, shape };
          res.checks = trial(p, r, kk, items);
          if (res.checks.every((c) => c.ok)) return res;
          if (!fallback) fallback = res;
        }
      }
    }
    if (fallback) { fallback.ok = false; fallback.err = 'Nepavyko išvengti visų pažeidimų – žr. patikras.'; return fallback; }
    return { ok: false, err: lastErr || 'Šioje patalpoje virtuvei nėra tinkamos sienos.' };
  }
  /** Išdėstymas pagal linijų sekas (pakeistas modulio plotis, perkeltas modulis, taisyklės pataisymas): ta pati siena, forma ir eilių ribos,
      moduliai – iš k.runs[].seq (core/runs.js). Jei sekos netelpa į eiles (pasikeitė sienos) – {ok: false}. */
  function planSeq(p, r, ctx, k0, runs) {
    const fail = (err) => ({ ok: false, err });
    const e = ctx.E.find((x) => x.i === k0.e);
    if (!e || !runs || !runs.length) return fail('Virtuvės linijos nerastos – išdėstykite iš naujo.');
    const kk = Object.assign({}, k0);
    delete kk.useSeq; delete kk.auto; delete kk.old; delete kk.fixed;
    const rr = buildRuns(ctx, e, kk.shape, kk.s0 != null ? kk : null, kk.side);
    if (!rr) return fail('Virtuvės linijos nerastos – išdėstykite iš naujo.');
    const R = rr.map((ru) => prep(ctx, ru));
    if (R.some((q) => !q) || R.length !== runs.length) return fail('Virtuvės linijos pasikeitė – išdėstykite iš naujo.');
    for (let i = 0; i < R.length; i++) {
      if (R[i].role !== runs[i].role) return fail('Virtuvės linijos pasikeitė – išdėstykite iš naujo.');
      const chk = (N.Core.Runs || { check: () => ({ diff: 0 }) }).check(runs[i].seq, R[i].L, { isFiller: (x) => x.c === 'F' });
      if (Math.abs(chk.diff) > 0.5) return fail(tt('Modulių suma {s} cm ≠ linijos ilgis {l} cm.', { s: chk.sum, l: r1(R[i].L) }));
    }
    const L = { R, mods: seqMods(R, runs) };
    const X = expand(ctx, L, kk);
    kk.runs = runsRecord(R, X.mods);
    kk.edited = true;
    const items = buildItems(ctx, L, kk, X);
    const res = { ok: true, k: kk, items, L, shape: kk.shape };
    res.checks = trial(p, r, kk, items);
    return res;
  }
  /** Pritaiko naujas linijų sekas (išlaikant formą ir sienas). */
  function rebuild(p, r, runs) {
    const res = plan(p, r, { useSeq: true, runs });
    if (!res.items) return res;
    apply(p, r, res);
    return res;
  }
  function islandFits(ctx, q) {
    const e = q.e;
    const rect = (s0, s1, d0, d1) => [SP(e, s0, d0), SP(e, s1, d0), SP(e, s1, d1), SP(e, s0, d1)];
    const zone = rect(q.s0 - 2, q.s1 + 2, ISL_T0, ISL_T1 + 60);
    for (let s = q.s0 - 90; s <= q.s1 + 90.1; s += 30) for (const d of [ISL_T0, ISL_T1, ISL_T1 + 100]) if (!G.inPoly(SP(e, s, d), ctx.poly)) return false;
    if (ctx.zones.some((Z) => sat(zone, Z))) return false;
    const wide = rect(q.s0 - 60, q.s1 + 60, ISL_T0 - 40, ISL_T1 + 80);
    return !ctx.others.some((it) => !flat(it) && zOf(it) < 100 && sat(ptsOf(it), wide));
  }
  // patikros su laikinai pritaikytais daiktais
  function trial(p, r, k, items) {
    const saveI = p.items, saveK = r.kitchen;
    p.items = p.items.filter((it) => it.kg !== r.id && !(it.level === r.level && isOldKitchen(it) && G.inPoly([it.x, it.y], r.pts))).concat(items);
    r.kitchen = k;
    try { return checks(p, r); } finally { p.items = saveI; r.kitchen = saveK; }
  }
  /** Pritaiko planą: pašalina senus virtuvės baldus (išsaugo k.old atstatymui) ir įdeda modulius. */
  function apply(p, r, res) {
    const k = Object.assign({}, res.k);
    const prevK = r.kitchen;
    const old = [];
    for (let i = p.items.length - 1; i >= 0; i--) {
      const it = p.items[i];
      if (it.kg === r.id) { p.items.splice(i, 1); continue; }
      if (it.level === r.level && isOldKitchen(it) && G.inPoly([it.x, it.y], r.pts)) { old.unshift(it); p.items.splice(i, 1); }
    }
    k.old = (prevK && prevK.old) || old;
    res.items.forEach((it) => p.items.push(it));
    r.kitchen = k;
    return k;
  }
  function remove(p, r) {
    for (let i = p.items.length - 1; i >= 0; i--) if (p.items[i].kg === r.id) p.items.splice(i, 1);
    const old = (r.kitchen && r.kitchen.old) || [];
    old.forEach((it) => { if (!p.items.some((x) => x.id === it.id)) p.items.push(it); });
    delete r.kitchen;
  }
  /** Generuoja ir pritaiko (naudojama UI ir testų). */
  function generate(p, r, opt) {
    const res = plan(p, r, opt);
    if (!res.items) return res;
    apply(p, r, res);
    return res;
  }
  /** Praėjimo pataisymas: patraukia trukdančius (ne virtuvės) baldus už praėjimo juostos. */
  function fixPassage(p, r) {
    const ch = checks(p, r);
    const ps = ch.pass;
    if (!ps || !ps.block.length) return false;
    const ctx = context(p, r);
    let moved = 0;
    ps.block.forEach(({ it, e }) => {
      if (it.kg) return;
      const P = ptsOf(it);
      const dmin = Math.min(...P.map((q) => local(e, q)[1]));
      const need = TOPD + ps.P0 + 2 - dmin;
      if (need <= 0) return;
      const np = ad([it.x, it.y], e.nIn, need);
      const moved2 = Object.assign({}, it, { x: r1(np[0]), y: r1(np[1]) });
      if (!ptsOf(moved2).every((q) => G.inPoly(q, ctx.poly))) return;
      it.x = moved2.x; it.y = moved2.y; moved++;
    });
    return moved > 0;
  }

  /* ================= Planas: modulių simboliai ================= */
  const PS = (pts) => pts.map((v) => `${r1(v[0])},${r1(v[1])}`).join(' ');
  function symOf(it) {
    const c = defOf(it);
    if (!c.km && it.km !== 'stool') return null;
    if (it.km === 'stool') return null;
    const dm = N.itemDims(it), w = dm.w, d = dm.d, x0 = -w / 2, y0 = -d / 2;
    const R = (cls, extra = '') => `<rect class="${cls}" x="${x0}" y="${y0}" width="${w}" height="${d}"${extra}/>`;
    const dash = ' style="fill:none;stroke-dasharray:6 4;vector-effect:non-scaling-stroke"';
    switch (c.km) {
      case 'top': {
        const cuts = (it.cut || []).map(([t, cx, cy, cw, cd, rot]) => {
          const g = `<g transform="translate(${cx} ${cy}) rotate(${rot})">`;
          if (t === 'sink') return g + `<rect class="fl2" x="${-cw / 2}" y="${-cd / 2}" width="${cw}" height="${cd}" rx="5" style="fill:none"/><circle class="fl2" cx="0" cy="0" r="3" style="fill:none"/><line class="fl2" x1="0" y1="${-cd / 2}" x2="0" y2="${-cd / 2 - 6}"/></g>`;
          return g + `<rect class="fl2" x="${-cw / 2}" y="${-cd / 2}" width="${cw}" height="${cd}" style="fill:none"/>` + [[-0.25, -0.22], [0.25, -0.22], [-0.25, 0.22], [0.25, 0.22]].map(([a, b]) => `<circle class="fl2" cx="${a * cw}" cy="${b * cd}" r="${Math.min(cw, cd) * 0.16}" style="fill:none"/>`).join('') + '</g>';
        }).join('');
        return `<polygon class="fs" points="${PS(it.poly || [])}" style="fill-opacity:.35"/>${cuts}`;
      }
      case 'upper': return R('fl2', dash);
      case 'hood': return R('fl2', dash) + `<line class="fl2" x1="${x0}" y1="${y0}" x2="${-x0}" y2="${-y0}" style="stroke-dasharray:6 4"/><line class="fl2" x1="${-x0}" y1="${y0}" x2="${x0}" y2="${-y0}" style="stroke-dasharray:6 4"/>`;
      case 'corner': {
        const s = it.fx === 'cL' ? -1 : 1, k = 60;
        const P = s > 0 ? [[x0, y0], [-x0, y0], [-x0, -y0], [-x0 - k, -y0], [-x0 - k, y0 + k], [x0, y0 + k]] : [[x0, y0], [-x0, y0], [-x0, y0 + k], [x0 + k, y0 + k], [x0 + k, -y0], [x0, -y0]];
        return `<polygon class="fs" points="${PS(P)}"/>`;
      }
      case 'tall': return R('fs') + `<line class="fl2" x1="${x0}" y1="${y0}" x2="${-x0}" y2="${-y0}"/><line class="fl2" x1="${-x0}" y1="${y0}" x2="${x0}" y2="${-y0}"/>` + (c.sub === 'fridge' ? `<text x="0" y="${d * 0.32}" text-anchor="middle" style="font-size:16px;fill:currentColor;stroke:none">Š</text>` : c.sub === 'oven' ? `<text x="0" y="${d * 0.32}" text-anchor="middle" style="font-size:16px;fill:currentColor;stroke:none">O</text>` : '');
      case 'dish': return R('fs') + `<circle class="fl2" cx="0" cy="0" r="${Math.min(w, d) * 0.3}" style="fill:none"/>`;
      case 'filler': return R('fs');
      default: return R('fs') + `<line class="fl2" x1="${x0 + 3}" y1="${-y0 - 4}" x2="${-x0 - 3}" y2="${-y0 - 4}"/>`;
    }
  }
  if (N.drawLevel) {
    wrap(N, 'drawLevel', function (orig, p, li, o) {
      const s = orig.call(this, p, li, o);
      if (!p || !p.items || !p.items.some((it) => it.kg && it.level === li)) return s;
      const map = new Map(), noPick = new Set();
      p.items.forEach((it) => {
        if (!it.kg || it.level !== li) return;
        const sv = symOf(it);
        if (sv != null) map.set(it.id, sv);
        if (it.km === 'upper' || it.km === 'hood' || it.km === 'top') noPick.add(it.id);
      });
      try {
        return s.replace(/(<g data-k="i" data-id="([^"]+)"[^>]*>)([\s\S]*?)(<\/g>)/g, (m0, g0, id, inner, g1) => {
          if (!map.has(id)) return m0;
          return (noPick.has(id) ? g0.replace('<g ', '<g style="pointer-events:none" ') : g0) + map.get(id) + g1;
        });
      } catch (e) { return s; }
    });
  }

  /* ================= Skydelis ================= */
  const KCSS = `
  .kmp .seg{display:flex;flex-wrap:nowrap}.kmp .seg button{min-width:0;flex:1 1 auto;white-space:nowrap;font-size:12px;padding-left:4px;padding-right:4px}
  .kmp .kmsw{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}
  .kmp .kmsw button{border:1px solid var(--line,#d5d8dd);background:none;border-radius:8px;padding:3px;cursor:pointer;font-size:11px;width:62px;text-align:center;color:inherit}
  .kmp .kmsw button.on{border-color:#2d7ff9;box-shadow:0 0 0 2px rgba(45,127,249,.25)}
  .kmp .kmsw i{display:block;height:24px;border-radius:5px;margin-bottom:2px;border:1px solid rgba(0,0,0,.12)}
  .kmp .kmck{display:flex;gap:8px;align-items:flex-start;margin:5px 0;font-size:12.5px;line-height:1.35}
  .kmp .kmck b{flex:none;width:18px;text-align:center}
  .kmp .kmck.ok b{color:#2f8a4f}.kmp .kmck.bad b{color:#c0392b}
  .kmp .kmck button{flex:none;margin-left:auto}
  .kmp table{width:100%;border-collapse:collapse;font-size:12px}.kmp td{padding:2px 4px;border-bottom:1px solid var(--line,#e3e5e8)}.kmp td.n{text-align:right;white-space:nowrap}
  .km-h{fill:#fff;stroke:#2d7ff9;stroke-width:2px;vector-effect:non-scaling-stroke;cursor:grab}
  .km-h.mv{fill:#2d7ff9}
  .km-band{fill:rgba(45,127,249,.14);stroke:#2d7ff9;stroke-width:1.5px;stroke-dasharray:6 4;vector-effect:non-scaling-stroke;pointer-events:none}
  `;
  if (typeof document !== 'undefined') { const st = document.createElement('style'); st.textContent = KCSS; document.head.appendChild(st); }

  function summary(p, r) {
    const its = p.items.filter((it) => it.kg === r.id && it.km !== 'stool');
    let sum = 0;
    const rows = [];
    its.forEach((it) => {
      const c = defOf(it), pr = N.PRICES[c.price];
      if (!pr) return;
      const dm = N.itemDims(it);
      const v = N.Core.itemQuote(p, it); // ARCHITEKTURA-v2 E1: ta pati kaina kaip sąmatoje ir katalogo kortelėje
      sum += v;
      rows.push({ it, name: N.itemName(it), w: c.km === 'top' ? it.len : dm.w, v, est: pr.src === 'est' });
    });
    return { rows, sum };
  }
  function panelBlock(app, r) {
    const p = app.p, k = r.kitchen;
    let h = '<div class="kmp"><h2>Virtuvės planuotojas</h2>';
    if (!k) {
      h += `<p class="mu">Spintelės sudėliojamos automatiškai standartiniais moduliais: plautuvė po langu, indaplovė šalia, kaitlentė ir šaldytuvas pagal darbo trikampį, viršutinės spintelės ir ištisinis stalviršis. Esami virtuvės baldai pakeičiami (juos galima atstatyti).</p>
        <div class="row"><button class="btn pri" data-kmgo="auto">Suplanuoti virtuvę</button></div></div>`;
      return h;
    }
    h += `<div class="seg">${SHAPES.map(([v, t]) => `<button class="${k.shape === v ? 'on' : ''}" data-kmshape="${v}">${t}</button>`).join('')}</div>`;
    const sm = summary(p, r);
    const nMod = p.items.filter((it) => it.kg === r.id && it.km !== 'top' && it.km !== 'stool' && it.km !== 'filler').length;
    const runLen = p.items.filter((it) => it.kg === r.id && it.km === 'top').reduce((s, it) => s + (it.len || 0), 0);
    h += `<div class="kpi" style="margin-top:10px"><div class="hi"><b>${eur(sm.sum)}</b><span>moduliai su montavimu</span></div><div><b>${nMod}</b><span>modulių</span></div><div><b>${f1(runLen / 100)} m</b><span>stalviršis</span></div></div>`;
    h += `<h3 style="margin-top:12px">Fasadai</h3><div class="kmsw">${FRONTS().map(([c, n]) => `<button class="${(k.front || FRONTS()[0][0]) === c ? 'on' : ''}" data-kmfront="${c}" title="${esc(n)}"><i style="background:${c}"></i>${esc(n)}</button>`).join('')}</div>`;
    h += `<h3>Fasado stilius</h3><div class="seg">${FSTYLES.map(([v, t]) => `<button class="${(k.fs || '') === v ? 'on' : ''}" data-kmfs="${v || 'flat'}">${t}</button>`).join('')}</div>`;
    const tops = worktops();
    if (tops.length) h += `<h3>Stalviršis</h3><div class="kmsw">${tops.map((m) => `<button class="${k.top === m.id ? 'on' : ''}" data-kmtop="${esc(m.id)}" title="${esc(m.name)}"><i style="background:${m.color || '#ccc'}"></i>${esc(m.short || m.name)}</button>`).join('')}</div>`;
    h += `<div class="row"><button class="btn sm${k.upper !== false ? ' on' : ''}" data-kmupper="1">Viršutinės spintelės: ${k.upper !== false ? 'yra' : 'nėra'}</button></div>`;
    const ch = checks(p, r);
    h += `<h3 style="margin-top:12px">Patikros</h3>${ch.map((c) => `<div class="kmck ${c.ok ? 'ok' : 'bad'}"><b>${c.ok ? '✓' : '✗'}</b><span>${esc(c.msg)}</span>${c.fix ? `<button class="btn sm" data-kmfix="${c.fix}">${esc(c.fixLabel || 'Pataisyti')}</button>` : ''}</div>`).join('')}`;
    if (N.Interior && N.Interior.kitchenPanel) { try { h += N.Interior.kitchenPanel(app, r); } catch (e) { console.error('kitchen rules', e); } } // Modulis A: taisyklių ženkliukai ir „Pataisyti“
    h += `<details style="margin-top:8px"><summary>${tt('Moduliai ir kainos ({n})', { n: sm.rows.length })}</summary><table>${sm.rows.map((x) => `<tr><td>${esc(x.name)}${x.est ? ' <span class="mu" title="KAT kainos nėra – įvertinta">*</span>' : ''}</td><td class="n">${Math.round(x.w)} cm</td><td class="n">${eur(x.v)}</td></tr>`).join('')}</table>${sm.rows.some((x) => x.est) ? '<p class="mu">* KAT kainyne šio modulio nėra – kaina įvertinta pagal artimiausią.</p>' : ''}</details>`;
    h += `<p class="mu">Plane tempkite baltus taškus eilės galuose, mėlynas taškas perkelia virtuvę prie kitos sienos.</p>
      <div class="row"><button class="btn" data-kmgo="redo">Išdėstyti iš naujo</button><button class="btn" data-kmgo="auto">Parinkti formą automatiškai</button></div>
      <div class="row"><button class="btn danger" data-kmdel="1">Pašalinti virtuvę</button></div></div>`;
    return h;
  }
  const roomOfItem = (p, it) => p.rooms.find((r) => r.id === it.kg);
  /** Naujokas R8: suplanavus kamera kambaryje atsisuka į virtuvę – kitaip atrodo, kad niekas neįvyko. */
  function lookAtKitchen(app, r) {
    const v = app.v3, S = N.Shell;
    if (!v || !S || !S.enterInside || app.walking) return;
    if (!(v.inside && v.inside() && S._inRoom === r.id) && !S.enterInside(app, r.id)) return;
    const its = app.p.items.filter((it) => it.kg === r.id && it.km !== 'stool');
    if (!its.length) return;
    const x = its.reduce((a, it) => a + it.x, 0) / its.length / 100, y = its.reduce((a, it) => a + it.y, 0) / its.length / 100;
    v.orbit.theta = Math.atan2(v.orbit.target.x - x, v.orbit.target.z - y);
    v._applyOrbit();
    v.dirty = true;
  }
  const scrollPanelTo = (sel) => { const e = typeof document !== 'undefined' && document.querySelector('#pb ' + sel); if (e) e.scrollIntoView({ block: 'center' }); };
  if (A) {
    wrap(A, 'panelRoom', function (orig, r) {
      let h = orig.call(this, r);
      try {
        if (!eligible(this.p, r) || this.locked) return h;
        const blk = panelBlock(this, r);
        const i = h.indexOf('<div class="types">');
        const j = i >= 0 ? h.indexOf('</div></div>', i) : -1;
        h = j >= 0 ? h.slice(0, j + 12) + blk + h.slice(j + 12) : h + blk;
        // Naujokas R7: planuotojas buvo už kelių ekranų – panelės viršuje mygtukas į jį
        h = `<div class="row">${this.p.rooms.find((q) => q.id === r.id).kitchen ? '<button class="btn" data-kmjump="1">Virtuvės planuotojas ↓</button>' : '<button class="btn pri" data-kmgo="auto">Suplanuoti virtuvę</button>'}</div>` + h;
      } catch (e) { console.error('kitchen panel', e); }
      return h;
    });
    wrap(A, 'panelSel', function (orig) {
      const s = this.sel, o = s && s.kind === 'item' ? this.selObj() : null;
      if (o && o.kg) {
        const r = roomOfItem(this.p, o), c = defOf(o), dm = N.itemDims(o);
        if (r) return `<div><h2>Virtuvės modulis</h2><h3>${esc(N.itemName(o))}</h3><p class="mu">${Math.round(c.km === 'top' ? o.len || dm.w : dm.w)} cm${c.km === 'top' ? '' : ' × ' + Math.round(dm.d) + ' cm, aukštis ' + Math.round(dm.h) + ' cm'}. Modulis sugeneruotas virtuvės planuotojo: formą, fasadus ir stalviršį keiskite patalpos skydelyje, eilės ilgį – tempdami taškus plane.</p>
          ${N.Interior && N.Interior.modulePanel ? N.Interior.modulePanel(this, o, r) : ''}<div class="row"><button class="btn pri" data-kmroom="${esc(r.id)}">Virtuvės nustatymai</button></div></div>`;
      }
      return orig.call(this);
    });
    wrap(A, 'panelClick', function (orig, e) {
      const b = e.target.closest('button');
      const d = b ? b.dataset : {};
      const mine = d.kmgo || d.kmshape || d.kmfront || d.kmfs || d.kmtop || d.kmupper || d.kmfix || d.kmdel || d.kmroom || d.kmjump;
      if (!mine) return orig.call(this, e);
      if (d.kmroom) return this.select({ kind: 'room', id: d.kmroom });
      if (d.kmjump) return scrollPanelTo('.kmp');
      if (this.locked) return this.lockedToast();
      const r = this.selObj();
      if (!r || !r.pts) return;
      const p = this.p;
      const regen = (opt, msgOk) => {
        const res = plan(p, r, opt);
        if (!res.items) { this.toast(tt(res.err || 'Nepavyko suplanuoti virtuvės.')); return false; }
        apply(p, r, res);
        this.commit();
        lookAtKitchen(this, r);
        // Naujokas R9: ne „žr. patikras“, o kas konkrečiai netelpa, ir panelė nuslenka prie patikros
        const bad = res.ok ? null : (res.checks || []).find((c) => !c.ok);
        if (bad) { this.toast(tt('Virtuvė suplanuota, bet: {x}', { x: bad.msg })); scrollPanelTo('.kmck.bad'); }
        else if (!res.ok) this.toast(tt(res.err)); else if (msgOk) this.toast(typeof msgOk === 'function' ? msgOk(res) : msgOk);
        return true;
      };
      if (d.kmgo) return regen(d.kmgo === 'auto' ? { auto: true } : {}, d.kmgo === 'auto' ? (res) => { const n = SHAPE_NAME[res.shape] || ''; return tt('Virtuvė suplanuota: {x}.', { x: /^[LU] /.test(n) ? tt(n) : tt(n).toLowerCase() }); } : null);
      if (d.kmshape) return regen({ shape: d.kmshape });
      if (d.kmfront) { r.kitchen.front = d.kmfront; p.items.forEach((it) => { if (it.kg === r.id && it.km !== 'stool' && it.km !== 'hood') it.color = d.kmfront; }); return this.commit(); }
      if (d.kmfs) { const v = d.kmfs === 'flat' ? '' : d.kmfs; r.kitchen.fs = v || undefined; p.items.forEach((it) => { if (it.kg === r.id && it.km !== 'top' && it.km !== 'stool') { if (v) it.fs = v; else delete it.fs; } }); return this.commit(); }
      if (d.kmtop) { r.kitchen.top = d.kmtop; const cat = topCat(d.kmtop); p.items.forEach((it) => { if (it.kg === r.id && it.km === 'top') { it.cat = cat; it.tmat = d.kmtop; } }); return this.commit(); }
      if (d.kmupper) { r.kitchen.upper = r.kitchen.upper === false; return regen(r.kitchen.edited ? { useSeq: true } : {}); }
      if (d.kmdel) { remove(p, r); this.commit(); return this.toast(tt('Virtuvė pašalinta, ankstesni baldai atstatyti.')); }
      if (d.kmfix) {
        if (d.kmfix === 'pass') { if (fixPassage(p, r)) { this.commit(); return this.toast(tt('Baldai patraukti nuo virtuvės.')); } return regen({ auto: true }); }
        if (d.kmfix === 'shape') return regen({ auto: true });
        return regen({});
      }
    });
  }

  /* ================= Planas: tempimo taškai ================= */
  function handles(p, r) {
    const k = r.kitchen;
    if (!k) return [];
    const ctx = context(p, r);
    const e = ctx.E.find((x) => x.i === k.e);
    if (!e) return [];
    const H = [];
    const d = DEP / 2;
    if (k.shape !== 'L' || k.side !== 'A') if (k.shape !== 'U') H.push({ h: 's0', q: SP(e, k.s0, d) });
    if (k.shape !== 'L' || k.side !== 'B') if (k.shape !== 'U') H.push({ h: 's1', q: SP(e, k.s1, d) });
    if (k.la != null) H.push({ h: 'la', q: SP(e.prev, e.prev.W - k.la, d) });
    if (k.lb != null) H.push({ h: 'lb', q: SP(e.next, k.lb, d) });
    if (k.shape === 'island' && k.io != null) { H.push({ h: 'io', q: SP(e, k.io, ISL_C) }); H.push({ h: 'il', q: SP(e, k.io + k.il / 2, ISL_C) }); }
    H.push({ h: 'mv', q: SP(e, (k.s0 + k.s1) / 2, TOPD + 25) });
    return H.map((x) => Object.assign(x, { e }));
  }
  function dragTo(p, r, h, w, k0) {
    const ctx = context(p, r);
    const k = Object.assign({}, k0);
    const e = ctx.E.find((x) => x.i === k.e);
    if (!e) return k;
    const snap = (s, W, iv) => { const cand = [0, W].concat(...iv); for (const c of cand) if (Math.abs(s - c) < 25) return c; return Math.round(s / 5) * 5; };
    const fr = (ed) => freeOf(blocks(ctx, ed).base, 0, ed.W);
    if (h === 's0' || h === 's1') {
      const s = Math.max(0, Math.min(e.W, local(e, w)[0]));
      const v = snap(s, e.W, fr(e));
      if (h === 's0') k.s0 = Math.min(v, k.s1 - 120); else k.s1 = Math.max(v, k.s0 + 120);
    } else if (h === 'la') { const s = local(e.prev, w)[0]; k.la = Math.max(150, Math.min(e.prev.W, snap(e.prev.W - s, e.prev.W, []))); }
    else if (h === 'lb') { const s = local(e.next, w)[0]; k.lb = Math.max(150, Math.min(e.next.W, snap(s, e.next.W, []))); }
    else if (h === 'io') { k.io = Math.round(local(e, w)[0] / 5) * 5; }
    else if (h === 'il') { k.il = Math.max(120, Math.min(300, Math.round((Math.abs(local(e, w)[0] - k.io) * 2) / 10) * 10)); }
    else if (h === 'mv') {
      let best = null;
      ctx.E.forEach((x) => { if (x.W < 150) return; const [s, dd] = local(x, w); if (s < -20 || s > x.W + 20 || dd < -20) return; if (!best || dd < best.dd) best = { x, s, dd }; });
      if (best) {
        const len = k.s1 - k.s0, x = best.x;
        let s0 = Math.round((best.s - len / 2) / 5) * 5;
        s0 = Math.max(0, Math.min(x.W - Math.min(len, x.W), s0));
        if (s0 < 25) s0 = 0;
        let s1 = Math.min(x.W, s0 + len);
        if (x.W - s1 < 25) { s1 = x.W; s0 = Math.max(0, s1 - len); }
        if (x.i !== k.e) { k.la = null; k.lb = null; k.io = null; }
        k.e = x.i; k.s0 = s0; k.s1 = s1;
      }
    }
    return k;
  }
  function bandSvg(p, r, k) {
    const ctx = context(p, r);
    const e = ctx.E.find((x) => x.i === k.e);
    if (!e) return '';
    const R2 = (ed, s0, s1, d0, d1) => `<polygon class="km-band" points="${PS([SP(ed, s0, d0), SP(ed, s1, d0), SP(ed, s1, d1), SP(ed, s0, d1)])}"/>`;
    let h = R2(e, k.s0, k.s1, 0, TOPD);
    if (k.la != null) h += R2(e.prev, e.prev.W - k.la, e.prev.W, 0, TOPD);
    if (k.lb != null) h += R2(e.next, 0, k.lb, 0, TOPD);
    if (k.shape === 'island' && k.io != null) h += R2(e, k.io - k.il / 2, k.io + k.il / 2, ISL_T0, ISL_T1);
    return h;
  }
  if (P2) {
    const selRoom = (pl) => { const a = pl.app; if (!a || !a.sel || a.sel.kind !== 'room' || a.locked) return null; const r = a.selObj(); return r && r.kitchen && r.level === pl.li ? r : null; };
    wrap(P2, 'hit', function (orig, e) {
      const el = e.target && e.target.closest && e.target.closest('[data-k="kmh"]');
      if (el) return { kind: 'kmh', h: el.dataset.h };
      return orig.call(this, e);
    });
    wrap(P2, 'downSelect', function (orig, e, w) {
      const h = this.hit(e);
      const r = h && h.kind === 'kmh' ? selRoom(this) : null;
      if (r) { this.drag = { type: 'kmh', h: h.h, room: r.id, k0: Object.assign({}, r.kitchen), k: null, moved: false }; return; }
      return orig.call(this, e, w);
    });
    wrap(P2, 'move', function (orig, e) {
      const d = this.drag;
      if (!d || d.type !== 'kmh') return orig.call(this, e);
      const r = this.p.rooms.find((x) => x.id === d.room);
      if (!r) return;
      d.k = dragTo(this.p, r, d.h, this.toWorld(e), d.k0);
      d.moved = true;
      this.renderSoon ? this.renderSoon() : this.render();
    });
    wrap(P2, 'up', function (orig, e) {
      const d = this.drag;
      if (!d || d.type !== 'kmh') return orig.call(this, e);
      this.drag = null;
      const r = this.p.rooms.find((x) => x.id === d.room);
      if (!r || !d.moved || !d.k) { this.render(); return; }
      const opt = Object.assign({}, d.k, { shape: d.k.shape, fixed: true });
      const res = plan(this.p, r, opt);
      if (!res.items) { this.app.toast(tt(res.err || 'Čia virtuvės išdėstyti nepavyko.')); this.render(); return; }
      apply(this.p, r, res);
      this.app.commit();
      if (!res.ok) this.app.toast(tt(res.err));
    });
    /** Modulis A: darbo trikampis plane (plautuvė–kaitlentė–šaldytuvas) su kraštinių ilgiais; žalia – normoje, raudona – ne (ribos iš taisyklės R-KIT-TRIANGLE).
        Piešiama iš esamų daiktų padėčių, todėl atsinaujina kiekvieno modulio tempimo metu. */
    const triSvg = (pl, r) => {
      const its = pl.p.items.filter((it) => it.kg === r.id && it.level === pl.li);
      const S = its.find((it) => it.km === 'sink'), H = its.find((it) => it.km === 'hob'), Fr = its.find((it) => it.cat === 'km-tf60');
      if (!S || !H || !Fr) return '';
      const L = TRI(), sc = pl.view && pl.view.s ? pl.view.s : 1, fs = 12 / sc, lw = 2 / sc;
      const P = [S, H, Fr].map((it) => [it.x, it.y]);
      const sides = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => ({ a: P[i], b: P[j], d: G.dist(P[i], P[j]) }));
      const sum = sides.reduce((x, q) => x + q.d, 0), okSum = sum >= L.min - 0.5 && sum <= L.max + 0.5;
      let h = `<g class="km-tri" pointer-events="none">`;
      h += `<polygon points="${PS(P)}" style="fill:${okSum ? 'rgba(47,138,79,.08)' : 'rgba(192,57,43,.10)'};stroke:none"/>`;
      const cen = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
      sides.forEach((q) => {
        const ok = q.d >= L.sMin - 0.5 && q.d <= L.sMax + 0.5, col = ok ? '#2f8a4f' : '#c0392b';
        const m0 = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2], ov = [m0[0] - cen[0], m0[1] - cen[1]], ol = Math.hypot(ov[0], ov[1]) || 1;
        const m = [m0[0] + (ov[0] / ol) * (16 / sc), m0[1] + (ov[1] / ol) * (16 / sc)]; // užrašas – į išorę nuo trikampio centro
        h += `<line x1="${r1(q.a[0])}" y1="${r1(q.a[1])}" x2="${r1(q.b[0])}" y2="${r1(q.b[1])}" style="stroke:${col};stroke-width:${lw};stroke-dasharray:${6 / sc} ${4 / sc}"/>`;
        h += `<text x="${r1(m[0])}" y="${r1(m[1])}" data-kmtri="${f1(q.d / 100)}" text-anchor="middle" style="font-size:${fs}px;fill:${col};stroke:#fff;stroke-width:${3 / sc}px;paint-order:stroke;font-weight:600">${f1(q.d / 100)} m</text>`;
      });
      const c = cen;
      h += `<text x="${r1(c[0])}" y="${r1(c[1])}" data-kmtrisum="${f1(sum / 100)}" text-anchor="middle" style="font-size:${fs * 1.1}px;fill:${okSum ? '#2f8a4f' : '#c0392b'};stroke:#fff;stroke-width:${3 / sc}px;paint-order:stroke;font-weight:700">Σ ${f1(sum / 100)} m</text>`;
      return h + '</g>';
    };
    const kmRoomOf = (pl) => { const a = pl.app; if (!a || !a.sel) return null; if (a.sel.kind === 'room') { const r = a.selObj(); return r && r.kitchen && r.level === pl.li ? r : null; } if (a.sel.kind === 'item') { const it = a.selObj(); const r = it && it.kg && pl.p.rooms.find((x) => x.id === it.kg); return r && r.level === pl.li ? r : null; } return null; };
    wrap(P2, 'render', function (orig) {
      orig.call(this);
      const tr = kmRoomOf(this);
      if (tr) { try { const t = triSvg(this, tr); const g0 = t && this.svg && (this.svg.querySelector('g.world') || this.svg.querySelector(':scope > g')); if (g0) g0.insertAdjacentHTML('beforeend', t); } catch (e) { console.error('kitchen triangle', e); } }
      const r = selRoom(this);
      if (!r) return;
      let h = '';
      try {
        const s = this.view && this.view.s ? this.view.s : 1, rad = 7 / s;
        const d = this.drag && this.drag.type === 'kmh' && this.drag.room === r.id ? this.drag : null;
        if (d && d.k) h += bandSvg(this.p, r, d.k);
        const rr = d && d.k ? Object.assign({}, r, { kitchen: d.k }) : r;
        handles(this.p, rr).forEach((x) => { h += `<circle class="km-h${x.h === 'mv' ? ' mv' : ''}" data-k="kmh" data-h="${x.h}" cx="${r1(x.q[0])}" cy="${r1(x.q[1])}" r="${rad}"><title>${x.h === 'mv' ? 'Perkelti virtuvę prie kitos sienos' : 'Tempti eilės galą'}</title></circle>`; });
      } catch (err) { console.error('kitchen handles', err); return; }
      const g = this.svg && (this.svg.querySelector('g.world') || this.svg.querySelector(':scope > g'));
      if (g && h) g.insertAdjacentHTML('beforeend', h);
    });
  }

  N.Kitchen = { MODS, missing: MISSING, eligible, context, innerEdges, plan, apply, generate, remove, checks, fixPassage, symOf, topCat, SHAPES, FILL, FILL_PEN, BW, summary, rebuild, local, SP }; // summary – viena kaina (tests/viena-kaina.js)
  /**
   * Virtuvės komplekto miniatiūra (SVG data URL; VARIANTAI: rec.variantai.parametrai = { layout, front, worktop, color }).
   * layout: straight | L | U | galley | island | peninsula; front: laminate | mdf-matt | acrylic-gloss | veneer | shaker | fenix | concrete-look;
   * worktop: laminate | quartz | granite | oak | steel | concrete; color – fasado spalva (hex). Izometrinis vaizdas: apatinės spintelės, stalviršis, viršutinės.
   */
  N.Kitchen.preview = (par, px) => {
    par = par || {};
    const S = px || 160, col = /^#[0-9a-f]{6}$/i.test(par.color || '') ? par.color : '#f2f1ed';
    const TOP = { laminate: '#d9d5cc', quartz: '#ebe9e4', granite: '#4b4b4e', oak: '#b88a55', steel: '#c7cace', concrete: '#9d9d9a' }[par.worktop] || '#d9d5cc';
    const mix = (c, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(c.substr(i, 2), 16) * k))).toString(16).padStart(2, '0')).join('');
    const fr = par.front || 'laminate', L = par.layout || 'straight';
    // plano stačiakampiai (m): [x, y, w, d, aukštis, viršutinės?]
    const R = [];
    const run = (x, y, w, d) => R.push([x, y, w, d, 0.9, 0]);
    const up = (x, y, w, d) => R.push([x, y, w, d, 0.7, 1]);
    if (L === 'straight') { run(0, 0, 3.6, 0.6); up(0, 0, 3.6, 0.35); }
    else if (L === 'L' || L === 'island' || L === 'peninsula') { run(0, 0, 3.6, 0.6); run(0, 0.6, 0.6, 2.2); up(0.6, 0, 3.0, 0.35); if (L === 'island') run(1.3, 1.9, 2.0, 0.9); if (L === 'peninsula') run(1.8, 1.7, 0.7, 1.1); }
    else if (L === 'U') { run(0, 0, 3.6, 0.6); run(0, 0.6, 0.6, 2.2); run(3.0, 0.6, 0.6, 2.2); up(0.6, 0, 2.4, 0.35); }
    else { run(0, 0, 3.6, 0.6); run(0, 2.2, 3.6, 0.6); up(0, 0, 3.6, 0.35); }
    // izometrija: x → (cos30, sin30), y → (−cos30, sin30), z → aukštyn
    const k = S / 8.2, cx = S * 0.56, cy = S * 0.4, c30 = 0.866;
    const P = (x, y, z) => [(cx + (x - y) * c30 * k).toFixed(1), (cy + (x + y) * 0.5 * k - z * k).toFixed(1)];
    const poly = (pts, fill, extra) => `<polygon points="${pts.map((q) => q.join(',')).join(' ')}" fill="${fill}" ${extra || ''}/>`;
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}"><rect width="${S}" height="${S}" fill="#eceae5"/>`;
    R.sort((a, b) => a[0] + a[1] + a[2] + a[3] - (b[0] + b[1] + b[2] + b[3])).sort((a, b) => a[5] - b[5] || (a[0] + a[1]) - (b[0] + b[1]));
    for (const [x, y, w, d, h, upper] of R) {
      const z0 = upper ? 1.4 : 0, z1 = z0 + (upper ? 0.7 : 0.86), zt = upper ? z1 : 0.9;
      // dešinė (x+w) šoninė ir priekis (y+d)
      const front = [P(x, y + d, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x, y + d, z1)], side = [P(x + w, y, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x + w, y, z1)];
      svg += poly(front, col) + poly(side, mix(col, 0.82));
      if (!upper) svg += poly([P(x, y, zt), P(x + w, y, zt), P(x + w, y + d, zt), P(x, y + d, zt)], TOP, 'stroke="#0002" stroke-width="0.4"'); else svg += poly([P(x, y, z1), P(x + w, y, z1), P(x + w, y + d, z1), P(x, y + d, z1)], mix(col, 1.06));
      // durelių linijos ir detalės pagal fasado tipą
      const n = Math.max(1, Math.round(w / 0.6));
      for (let i = 0; i < n; i++) {
        const xa = x + (w * i) / n, xb = x + (w * (i + 1)) / n, yf = y + d;
        svg += `<polyline points="${[P(xa, yf, z0 + 0.02), P(xa, yf, z1 - 0.02)].map((q) => q.join(',')).join(' ')}" stroke="#0003" stroke-width="0.5"/>`;
        if (fr === 'shaker') { const m = 0.07; svg += poly([P(xa + m, yf, z0 + m), P(xb - m, yf, z0 + m), P(xb - m, yf, z1 - m), P(xa + m, yf, z1 - m)], 'none', 'stroke="#0004" stroke-width="0.6"'); }
        if (fr === 'veneer') for (let g = 1; g < 5; g++) svg += `<polyline points="${[P(xa + (xb - xa) * g / 5, yf, z0 + 0.04), P(xa + (xb - xa) * g / 5, yf, z1 - 0.04)].map((q) => q.join(',')).join(' ')}" stroke="${mix(col, 0.8)}" stroke-width="0.4"/>`;
        if (fr !== 'fenix' && fr !== 'shaker' && !(par.handleless)) { const hx = (xa + xb) / 2; svg += `<polyline points="${[P(hx - 0.07, yf, z1 - 0.06), P(hx + 0.07, yf, z1 - 0.06)].map((q) => q.join(',')).join(' ')}" stroke="#222" stroke-width="1.1"/>`; }
        if (fr === 'shaker') { const hx = xb - 0.08; svg += `<circle cx="${P(hx, yf, z1 - 0.12)[0]}" cy="${P(hx, yf, z1 - 0.12)[1]}" r="1.1" fill="#222"/>`; }
      }
      if (fr === 'acrylic-gloss') svg += poly(front, '#ffffff', 'opacity="0.18"');
    }
    svg += '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };
})();
