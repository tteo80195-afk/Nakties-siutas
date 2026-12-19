/* APDAILA (A): sienų plytelių zonos – vonios / dušo / virtuvės prijuostės išdėstymai su apvadais (listeliais) ir siūlėmis (grynos funkcijos be DOM).
   Kambario laukas `r.tileZones` = [{ preset, edge, s0, s1 (cm nuo kambario viršūnės `edge` išilgai kraštinės), y0, y1 (cm nuo grindų), mat (N.MAT plytelė),
   border?: { y (cm), h (cm), col } }] – papildomos plytelės virš / vietoj sienos dažų (kaip `r.tile`, bet bet kurioje sienos vietoje); langų ir durų angos išpjaunamos.
   Plytelių raštas / išdėstymas (tiesiai, perstumtos, eglutė, įstrižai) ir siūlių spalva (`joint`) – pačios N.MAT plytelės savybės (apdaila-grindys.js `sm-*`).
   N.Apdaila.zones:
     presets                      → [{ id, name }]   splash (virtuvės prijuosta) | shower (dušas) | surround (vonios sienos iki 120 cm) | full (iki lubų)
     make(p, room, preset, opts)  → zonos (neįrašo); opts: { mat, edges?, corner?, width?, y0?, y1?, border? }
     apply / clear(p, roomId, preset?)  → keičia p (be N.App.commit())
     rects(p, room, zone)         → stačiakampiai be angų: [{ edge, s0, s1, y0, y1 }]
     area(p, room, zone) m², lines(p) → sąmatos eilutės (plytelės m² pagal PriceBook, apvadas €/m – prielaida N.APDAILA.borderEurM) */
(function () {
  const N = (window.N = window.N || {});
  const A = (N.Apdaila = N.Apdaila || {});
  const D = (N.APDAILA = N.APDAILA || {});
  D.borderEurM = D.borderEurM || 12; // dekoratyvinis listelis €/m (prielaida – tikslinama)
  const Z = (A.zones = {});
  Z.presets = [{ id: 'splash', name: 'Virtuvės prijuostė' }, { id: 'shower', name: 'Dušo zona' }, { id: 'surround', name: 'Vonios sienos iki 120 cm' }, { id: 'full', name: 'Sienos iki lubų' }];
  Z.borders = [{ id: '', name: 'be apvado' }, { id: '#c9a227', name: 'auksinis' }, { id: '#2b2b2c', name: 'juodas' }, { id: '#f1f0ed', name: 'baltas' }, { id: '#8f9296', name: 'sidabrinis' }, { id: '#7a8c70', name: 'žalias' }];

  const edgeOf = (r, i) => { const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, L, u: L ? [(b[0] - a[0]) / L, (b[1] - a[1]) / L] : [1, 0] }; };
  const levelH = (p, r) => ((N.getLevel && N.getLevel(p, r.level || 0)) || {}).height || 280;
  const segDist = (pt, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, k = L2 ? Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / L2)) : 0; return Math.hypot(pt[0] - a[0] - dx * k, pt[1] - a[1] - dy * k); };

  /** Angos, esančios ant kambario kraštinės (s – nuo kraštinės pradžios, cm). */
  Z.openingsOn = (p, r, i) => {
    const e = edgeOf(r, i), out = [];
    for (const o of p.openings || []) {
      if ((o.level || 0) !== (r.level || 0) || o.x == null || segDist([o.x, o.y], e.a, e.b) > 24) continue;
      const s = (o.x - e.a[0]) * e.u[0] + (o.y - e.a[1]) * e.u[1];
      out.push({ s0: s - (o.w || 90) / 2, s1: s + (o.w || 90) / 2, y0: o.kind === 'window' ? o.sill || 90 : 0, y1: (o.kind === 'window' ? o.sill || 90 : 0) + (o.h || 210), o });
    }
    return out;
  };
  /** Zonos stačiakampis be angų (skaidymas pagal s). */
  Z.rects = (p, r, z) => {
    const ops = Z.openingsOn(p, r, z.edge), cuts = new Set([z.s0, z.s1]);
    ops.forEach((o) => { if (o.s0 > z.s0 && o.s0 < z.s1) cuts.add(o.s0); if (o.s1 > z.s0 && o.s1 < z.s1) cuts.add(o.s1); });
    const xs = [...cuts].sort((a, b) => a - b), out = [];
    for (let k = 0; k + 1 < xs.length; k++) {
      const a = xs[k], b = xs[k + 1];
      if (b - a < 1) continue;
      const mid = (a + b) / 2, hole = ops.filter((o) => mid > o.s0 && mid < o.s1).map((o) => [o.y0, o.y1]).sort((m, n) => m[0] - n[0]);
      let y = z.y0;
      for (const [h0, h1] of hole) { if (h0 > y) out.push({ edge: z.edge, s0: a, s1: b, y0: y, y1: Math.min(h0, z.y1) }); y = Math.max(y, h1); }
      if (y < z.y1) out.push({ edge: z.edge, s0: a, s1: b, y0: y, y1: z.y1 });
    }
    return out.filter((q) => q.y1 - q.y0 > 0.5);
  };
  Z.area = (p, r, z) => Math.round(Z.rects(p, r, z).reduce((s, q) => s + ((q.s1 - q.s0) * (q.y1 - q.y0)) / 1e4, 0) * 100) / 100;
  Z.borderLen = (p, r, z) => z.border && z.border.col ? Math.round(Z.rects(p, r, Object.assign({}, z, { y0: z.border.y, y1: z.border.y + (z.border.h || 6) })).reduce((s, q) => s + (q.s1 - q.s0), 0)) / 100 : 0;

  /** Ilgiausia kraštinė (prijuostei), kampas (dušui) – pagal nutylėjimą. */
  Z.make = (p, r, preset, o) => {
    o = o || {};
    const n = r.pts.length, H = levelH(p, r), mat = o.mat, bd = o.border ? { y: o.border.y != null ? o.border.y : 120, h: o.border.h || 6, col: o.border.col || o.border } : null;
    const full = (i, y0, y1) => ({ preset, edge: i, s0: 0, s1: Math.round(edgeOf(r, i).L * 10) / 10, y0, y1, mat, border: bd || undefined });
    if (preset === 'splash') {
      let ids = o.edges;
      if (!ids) { let bi = 0, bl = 0; for (let i = 0; i < n; i++) { const L = edgeOf(r, i).L; if (L > bl) { bl = L; bi = i; } } ids = [bi]; }
      return ids.map((i) => full(i, o.y0 != null ? o.y0 : 90, o.y1 != null ? o.y1 : 150));
    }
    if (preset === 'shower') {
      const c = o.corner != null ? o.corner : 0, w = o.width || 100, e1 = (c + n - 1) % n, e2 = c, L1 = edgeOf(r, e1).L, L2 = edgeOf(r, e2).L, top = o.y1 != null ? o.y1 : Math.min(H, 210);
      return [{ preset, edge: e1, s0: Math.max(0, L1 - w), s1: L1, y0: 0, y1: top, mat, border: bd || undefined }, { preset, edge: e2, s0: 0, s1: Math.min(L2, w), y0: 0, y1: top, mat, border: bd || undefined }];
    }
    if (preset === 'surround') return (o.edges || r.pts.map((_, i) => i)).map((i) => full(i, 0, o.y1 != null ? o.y1 : 120));
    if (preset === 'full') return (o.edges || r.pts.map((_, i) => i)).map((i) => full(i, 0, H));
    return [];
  };
  const check = (p, roomId, preset, o) => {
    const r = (p.rooms || []).find((x) => x.id === roomId);
    if (!r) return { ok: false, reason: 'Kambarys nerastas' };
    if (!Z.presets.some((x) => x.id === preset)) return { ok: false, reason: 'Nežinomas išdėstymas „' + preset + '“' };
    if (!o || !o.mat || !N.MAT[o.mat] || N.MAT[o.mat].group !== 'tile') return { ok: false, reason: 'Reikia sienų plytelės (grupė tile)' };
    return { ok: true, r };
  };
  Z.unitPrice = (matId) => { const m = N.MAT[matId], PB = N.Core && N.Core.PriceBook; return m && PB && m.price ? PB.unit(m.price, m.mult || 1).t : 0; };
  Z.lines = (p) => {
    const out = [];
    for (const r of p.rooms || []) for (const z of r.tileZones || []) {
      const m = N.MAT[z.mat];
      if (!m) continue;
      const a = Z.area(p, r, z), up = Math.round(Z.unitPrice(z.mat) * 100) / 100;
      out.push({ room: r.id, kind: 'tile-zone', id: z.mat, name: (z.preset || 'zona') + ': ' + m.name, qty: a, unit: 'm²', price: up, total: Math.round(a * up * 100) / 100, src: m.src || null });
      const bl = Z.borderLen(p, r, z);
      if (bl > 0) out.push({ room: r.id, kind: 'tile-border', id: z.border.col, name: 'Dekoratyvinis listelis', qty: bl, unit: 'm', price: D.borderEurM, total: Math.round(bl * D.borderEurM * 100) / 100, src: null });
    }
    return out;
  };
  const total = (p) => Z.lines(p).reduce((s, l) => s + l.total, 0);
  Z.quote = (p, roomId, preset, o) => {
    const c = check(p, roomId, preset, o);
    if (!c.ok) return c;
    const q = N.clone ? N.clone(p) : JSON.parse(JSON.stringify(p)), r = q.rooms.find((x) => x.id === roomId), zs = Z.make(p, c.r, preset, o);
    r.tileZones = (r.tileZones || []).filter((z) => z.preset !== preset).concat(zs);
    return { ok: true, zones: zs.length, area: zs.reduce((s, z) => s + Z.area(p, c.r, z), 0), delta: Math.round((total(q) - total(p)) * 100) / 100 };
  };
  Z.apply = (p, roomId, preset, o) => {
    const c = check(p, roomId, preset, o);
    if (!c.ok) return c;
    const q = Z.quote(p, roomId, preset, o);
    c.r.tileZones = (c.r.tileZones || []).filter((z) => z.preset !== preset).concat(Z.make(p, c.r, preset, o));
    if (p._rev != null) p._rev++;
    return q;
  };
  Z.clear = (p, roomId, preset) => {
    const r = (p.rooms || []).find((x) => x.id === roomId);
    if (!r || !r.tileZones) return { ok: false, reason: 'Nėra zonų' };
    const before = r.tileZones.length;
    r.tileZones = preset ? r.tileZones.filter((z) => z.preset !== preset) : [];
    if (!r.tileZones.length) delete r.tileZones;
    if (p._rev != null) p._rev++;
    return { ok: true, removed: before - (r.tileZones || []).length };
  };
})();
