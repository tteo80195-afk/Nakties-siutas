/* APDAILA (A): grindjuostės, karnizai, vidaus palangės – kiekiai ir kainos (grynos funkcijos be DOM; skydelis ir sąmata tik kviečia).
   Duomenys: N.APDAILA.trims (gaminiai, €/m), N.APDAILA.trimLabour (montavimas €/m), N.APDAILA.sills (palangės, žr. apdaila-palangos.js).
   Kambario laukai (core/schema.js): r.skirting, r.cornice – gaminio id arba { id, h? (mm) }, „none“ – be; o.sillMat – id arba { in, out }.
   N.Apdaila.trims:
     length(p, room, kind)          → metrai (kambario perimetras, minus durų angos; grindjuostei – durys be slenksčio, karnizui – visas perimetras) × 1,05 atliekos
     product(id)                    → gaminys arba null
     of(room, kind)                 → { id, h } | null – kambario pasirinkimas (kind: 'skirting' | 'cornice')
     cost(p, room, kind, id)        → € (medžiaga × 1,1 + montavimas) × ilgis
     lines(p)                       → sąmatos eilutės [{ room, kind, id, name, qty (m), unit: 'm', price (€/m), total, src }] – K gali sumuoti į sąmatą
     quote(p, roomId, kind, id, scope) → { ok, rooms, delta } ; apply(...) – keičia p (be commit)
   Apimtis (scope): room | type | wet | all – kaip N.Apdaila.finish.scopeOf. */
(function () {
  const N = (window.N = window.N || {});
  const A = (N.Apdaila = N.Apdaila || {});
  const D = (N.APDAILA = N.APDAILA || {});
  const T = (A.trims = {});
  const KINDS = ['skirting', 'cornice'];

  const prod = (id) => (D.trims || []).find((x) => x.id === id) || null;
  T.product = prod;
  T.kinds = KINDS;
  T.list = (kind) => (D.trims || []).filter((x) => x.kind === kind);

  /** Numatytoji grindjuostė (kai kambaryje nepasirinkta): balta MDF 80 mm (D11, 2,99 €/m pagal gaminio įrašą ir šaltinį).
      Visuose vidaus kambariuose grindjuostė yra (3D ir sąmatoje); „Be grindjuostės“ (r.skirting = 'none') ją išjungia. */
  const DEFAULT_SKIRTING = 'tr-mdf-grindjuoste-d11-balta-15x80x2400-d11';
  T.defaultSkirting = () => (prod(DEFAULT_SKIRTING) ? DEFAULT_SKIRTING : null);
  T.of = (r, kind) => {
    let v = r && r[kind];
    if (v === undefined || v === null || v === '') {
      if (kind !== 'skirting' || !r || !r.pts || r.pts.length < 3 || (N.isOutdoor && N.isOutdoor(r)) || (N.isVoid && N.isVoid(r)) || !T.defaultSkirting()) return null;
      const fm = N.MAT && N.MAT[r.floor || (N.ROOM_TYPES[r.type] || {}).floor], wet = (N.ROOM_TYPES[r.type] || {}).wet;
      if (wet && fm && (fm.tex === 'tile' || fm.tex === 'marble' || fm.tex === 'stone')) return null; // šlapia patalpa su plytelėmis – grindjuostės nėra (plytelės iki grindų, siūlė)
      v = T.defaultSkirting();
    }
    if (!v || v === 'none') return null;
    const id = typeof v === 'string' ? v : v.id;
    const pr = prod(id);
    return pr ? { id, h: typeof v === 'object' && v.h ? v.h : pr.h, pr } : null;
  };

  const segDist = (pt, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    const k = L2 ? Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / L2)) : 0;
    return Math.hypot(pt[0] - (a[0] + dx * k), pt[1] - (a[1] + dy * k));
  };
  /** Durų angų, kertančių kambario perimetrą, plotis (cm) – grindjuostės nėra. */
  T.doorGaps = (p, r) => {
    const out = [];
    (p.openings || []).forEach((o) => {
      if (o.kind !== 'door' || (o.level || 0) !== (r.level || 0) || o.x == null) return;
      for (let i = 0; i < r.pts.length; i++) {
        if (segDist([o.x, o.y], r.pts[i], r.pts[(i + 1) % r.pts.length]) <= 24) { out.push({ edge: i, w: o.w || 90, o }); break; }
      }
    });
    return out;
  };
  T.length = (p, r, kind) => {
    if (!r || !r.pts || r.pts.length < 3) return 0;
    let L = 0;
    for (let i = 0; i < r.pts.length; i++) { const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    if (kind === 'skirting') T.doorGaps(p, r).forEach((g) => (L -= g.w));
    return Math.round(Math.max(0, L) * 1.05) / 100;
  };
  T.cost = (p, r, kind, id) => {
    const pr = prod(id);
    return pr && D.trimCost ? D.trimCost(id, T.length(p, r, kind)) || 0 : 0;
  };
  const indoor = (p) => p.rooms.filter((r) => !(N.isOutdoor && N.isOutdoor(r)) && r.pts && r.pts.length >= 3);

  T.lines = (p) => {
    const out = [];
    for (const r of indoor(p)) for (const kind of KINDS) {
      const c = T.of(r, kind);
      if (!c) continue;
      const qty = T.length(p, r, kind), lab = (D.trimLabour && D.trimLabour[kind] && D.trimLabour[kind].eurM) || 0, price = Math.round((c.pr.eurM * 1.1 + lab) * 100) / 100;
      out.push({ room: r.id, kind, id: c.id, name: c.pr.n, qty, unit: 'm', price, total: Math.round(qty * price * 100) / 100, src: { url: c.pr.u, date: c.pr.d, maker: c.pr.g } });
    }
    return out;
  };
  const total = (p) => T.lines(p).reduce((s, l) => s + l.total, 0);

  function scoped(p, roomId, scope) {
    const F = A.finish;
    return F ? F.scopeOf(p, roomId, 'floor', scope) : p.rooms.filter((r) => r.id === roomId);
  }
  T.quote = (p, roomId, kind, id, scope) => {
    if (!KINDS.includes(kind)) return { ok: false, reason: 'Nežinomas tipas „' + kind + '“' };
    if (id && id !== 'none' && !prod(id)) return { ok: false, reason: 'Nežinomas gaminys „' + id + '“' };
    if (!p.rooms.find((r) => r.id === roomId)) return { ok: false, reason: 'Kambarys nerastas' };
    const L = scoped(p, roomId, scope || 'room');
    const before = total(p);
    const q = N.clone ? N.clone(p) : JSON.parse(JSON.stringify(p));
    const ids = new Set(L.map((r) => r.id));
    q.rooms.forEach((r) => { if (ids.has(r.id)) r[kind] = id || 'none'; });
    return { ok: true, rooms: L.map((r) => r.id), names: L.map((r) => r.name), delta: Math.round((total(q) - before) * 100) / 100, before, after: total(q) };
  };
  T.apply = (p, roomId, kind, id, scope) => {
    const r = T.quote(p, roomId, kind, id, scope);
    if (!r.ok) return r;
    const ids = new Set(r.rooms);
    p.rooms.forEach((x) => { if (ids.has(x.id)) x[kind] = id || 'none'; });
    if (p._rev != null) p._rev++;
    return r;
  };

  /* ================= palangės ================= */
  const SL = (A.sills = {});
  D.sillLabour = D.sillLabour || { in: 8, out: 8 }; // €/m montavimas – prielaida – tikslinama
  SL.list = (kind) => (D.sills || []).filter((x) => x.kind === kind);
  SL.product = (id) => (D.sills || []).find((x) => x.id === id) || null;
  SL.of = (o) => { const v = o && o.sillMat; if (!v) return { in: null, out: null }; return typeof v === 'string' ? { in: v, out: null } : { in: v.in || null, out: v.out || null }; };
  SL.cost = (o, side) => { const id = SL.of(o)[side], pr = id && SL.product(id); if (!pr) return 0; const len = ((o.w || 0) + (side === 'in' ? 8 : 6)) / 100; return Math.round(len * (pr.eurM * 1.1 + D.sillLabour[side]) * 100) / 100; };
  SL.lines = (p) => {
    const out = [];
    for (const o of p.openings || []) {
      if (o.kind !== 'window') continue;
      for (const side of ['in', 'out']) {
        const id = SL.of(o)[side], pr = id && SL.product(id);
        if (!pr) continue;
        const qty = Math.round(((o.w || 0) + (side === 'in' ? 8 : 6))) / 100;
        out.push({ opening: o.id, kind: 'sill-' + side, id, name: pr.n, qty, unit: 'm', price: Math.round((pr.eurM * 1.1 + D.sillLabour[side]) * 100) / 100, total: SL.cost(o, side), src: { url: pr.u, date: pr.dt, maker: pr.g } });
      }
    }
    return out;
  };

  /* ================= laiptų apdaila ================= */
  const ST = (A.stairs = {});
  ST.isStairs = (it) => !!(it && N.ITEMS && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs);
  ST.of = (it) => { const v = it && it.finish; if (!v) return {}; return typeof v === 'string' ? { tread: v } : { tread: v.tread || null, riser: v.riser || null, rail: v.rail || null, baluster: v.baluster || null, post: v.post || null, stringer: v.stringer || null }; };
  ST.steps = (p, it) => { try { const g = N.stairGeom ? N.stairGeom(it, p) : null; return g && g.n ? g.n : Math.max(4, Math.round(((N.getLevel && (N.getLevel(p, it.level || 0) || {}).height) || 280) / 17)); } catch (e) { return 15; } };
  ST.railLen = (p, it) => Math.round((((N.itemDims && N.itemDims(it).d) || 300) / 100) * 1.1 * 100) / 100; // prielaida: vienas turėklas išilgai
  ST.product = (id) => (D.stairFinish || []).find((x) => x.id === id) || null;
  ST.list = (kind) => (D.stairFinish || []).filter((x) => x.kind === kind);
  /** Gatavi laiptų komplektai (orientyras kainai): sraigtiniai / moduliniai – N.APDAILA.stairKits. */
  ST.kits = (kind) => (D.stairKits || []).filter((x) => !kind || x.kind === kind);
  /* ================= lauko sraigtiniai laiptai į stogo terasą (Izolda) =================
     Naujas daiktas `stairs-spiral-roof`: stovi lauke prie namo, pakyla iki stogo terasos (visų aukštų aukštis – 3D apdorojimas parts3d/apdaila-3d2.js, `def.toRoof`).
     Kaina – sraigtiniai laiptai kaip LAI-03 (metalas su medinėmis pakopomis, 1 kompl.) × aukštų skaičius iki terasos (prielaida – tikslinama);
     orientyrai – N.APDAILA.stairKits (sraigtiniai: Ø1200–1600, aukštis 2,8–3,6 m, 1 071–4 454 €; Civik Zink – cinkuotas, lauko). */
  if (N.ITEMS && !N.ITEMS['stairs-spiral-roof']) {
    N.ITEMS['stairs-spiral-roof'] = { name: 'Sraigtiniai laiptai lauke į stogo terasą', grp: 'Laiptai', w: 150, d: 150, h: 0, model: 'stairsSpiral', sym: 'stairsSpiral', price: 'LAI-03', stairs: 'spiral', toRoof: true, outdoor: true, colors: [['#3b3f45', 'Grafito'], ['#8f9296', 'Cinkuoti'], ['#f2f2ef', 'Balti']] };
    ((N.I18N = N.I18N || {}).en = N.I18N.en || {})['Sraigtiniai laiptai lauke į stogo terasą'] = 'Outdoor spiral stairs to the roof terrace';
  }
  ST.isRoofSpiral = (it) => !!(it && N.ITEMS && N.ITEMS[it.cat] && N.ITEMS[it.cat].toRoof);
  /** Aukštų skaičius, kurį apima lauko laiptai iki stogo terasos (kainai: LAI-03 × aukštai). */
  ST.storeys = (p) => Math.max(1, (N.topLevel ? N.topLevel(p) : 0) + 1);
  ST.lines = (p) => {
    const out = [];
    for (const it of p.items || []) {
      if (!ST.isStairs(it)) continue;
      if (ST.isRoofSpiral(it) && ST.storeys(p) > 1 && N.Core && N.Core.PriceBook && N.Core.PriceBook.unit) { // pagrindinė kaina (LAI-03) – 1 aukštui; likusieji aukštai – atskira eilutė
        const q = ST.storeys(p) - 1, u = N.Core.PriceBook.unit('LAI-03', 1), pr = u && u.t ? Math.round(u.t * 100) / 100 : 0;
        out.push({ item: it.id, kind: 'stair-extra-storey', id: 'LAI-03', name: 'Sraigtiniai laiptai į stogo terasą – papildomi aukštai (LAI-03; prielaida – tikslinama)', qty: q, unit: 'kompl.', price: pr, total: Math.round(q * pr * 100) / 100, src: null });
      }
      const f = ST.of(it), n = ST.steps(p, it);
      for (const [slot, id] of Object.entries(f)) {
        const pr = id && ST.product(id);
        if (!pr) continue;
        const rl = ST.railLen(p, it), piece = ((/(\d+(?:[.,]\d+)?)\s*m\b/i.exec(pr.n) || [])[1] || '2').replace(',', '.');
        // kiekiai: turėklas – m; balustrai – kas ≤ 12 cm; stulpai – kas ≤ 1,2 m + 1; kosouras – 2 vnt. (abu šonai); likusieji – pagal pakopų skaičių
        const qty = slot === 'baluster' ? Math.ceil(rl / 0.12) : slot === 'post' ? Math.ceil(rl / 1.2) + 1 : slot === 'stringer' ? 2 : pr.per === 'm' ? rl : slot === 'rail' ? Math.max(1, Math.ceil(rl / (+piece || 2))) : n;
        out.push({ item: it.id, kind: 'stair-' + slot, id, name: pr.n, qty, unit: pr.per, price: pr.eur, total: Math.round(qty * pr.eur * 100) / 100, src: { url: pr.u, date: pr.dt, maker: pr.g } });
      }
    }
    return out;
  };
  /* ================= stoglangių ir frontonėlių angokraščiai / šviesos šachtos apdaila =================
     r.rwLining = N.MAT sienų medžiagos id (dažai); tuščia – kaip kambario sienos (3D paveldi, į sąmatą atskirai nededama).
     Plotas – PRIELAIDA – tikslinama: stoglangis – perimetras × 0,35 m šachtos gylio; frontonėlis – ≈ 5,2 m² (šoninės, lubos, priekinė sienelė). */
  const RW = (A.roofWin = {});
  RW.wins = (p, r) => (N.roofWindows ? N.roofWindows(p) : []).filter((w) => w && w.x != null && r && r.pts && (r.level || 0) === N.topLevel(p) && !(N.isOutdoor && N.isOutdoor(r)) && N.G.inPoly([w.x, w.y], r.pts));
  RW.area = (w) => { const d = (N.ROOF_WIN || {})[w.preset] || {}, kind = d.kind || w.kind || 'skylight'; if (kind === 'dormer') return 5.2; const W = (+w.w || d.w || 78) / 100, H = (+w.h || d.h || 118) / 100; return Math.round(2 * (W + H) * 0.35 * 100) / 100; };
  RW.of = (r) => (r && r.rwLining) || null;
  RW.total = (p, r) => Math.round(RW.wins(p, r).reduce((a, w) => a + RW.area(w), 0) * 100) / 100;
  RW.lines = (p) => {
    const out = [];
    for (const r of p.rooms || []) {
      const id = RW.of(r), m = id && N.MAT && N.MAT[id];
      if (!m) continue;
      const q = RW.total(p, r);
      if (!(q > 0)) continue;
      const u = N.Core && N.Core.PriceBook && N.Core.PriceBook.unit ? N.Core.PriceBook.unit(m.price, m.mult) : null, price = u && u.t ? Math.round(u.t * 100) / 100 : 0;
      out.push({ room: r.id, kind: 'roofwin-lining', id, name: 'Stoglangių angokraščių apdaila: ' + m.name, qty: q, unit: 'm²', price, total: Math.round(q * price * 100) / 100, src: m.src || null });
    }
    return out;
  };
  /** Visos šio modulio sąmatos eilutės (grindjuostės, karnizai, palangės, laiptų apdaila) – K gali sumuoti į sąmatą. */
  A.finishLines = (p) => T.lines(p).concat(SL.lines(p), ST.lines(p), A.zones ? A.zones.lines(p) : [], RW.lines(p));
})();
