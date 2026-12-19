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

  T.of = (r, kind) => {
    const v = r && r[kind];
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
})();
