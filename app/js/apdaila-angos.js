/* APDAILA (A): langų ir durų keitimas su kaina – grynos funkcijos be DOM, paruoštos prijungti prie P daiktų skydelio.
   Anga projekte: p.openings[] = { id, level, kind: 'window'|'door', x, y, w, h (cm), sill (cm, langams), style, frame (N.WIN_FRAMES raktas),
   type (N.DOOR_TYPES raktas), handle, color (hex) }. Kaina – tik N.Core.openingCost (core/openings.js → kainynas), niekada atskira formulė,
   todėl žiniaraštis, sąmata ir šis API rodo tą pačią sumą. Funkcijos projekto NEKEIČIA, išskyrus apply / applyMany (jos keičia p ir grąžina
   rezultatą; N.App.commit() kviečia skydelis – vienas atšaukimo žingsnis).

   N.Apdaila.openings:
     get(p, id)                       → anga arba null
     limits(o)                        → { w:[min,max], h:[min,max], sill:[min,max] } – leidžiami dydžiai (cm)
     quote(o, patch, p?)              → { ok, reason?, o: pakeista kopija, cost, before, delta, uw?, lines } – kaina prieš keičiant (anga nekeičiama)
     matrix(o, { widths, heights, frames }) → { widths, heights, frames, cells:[{frame,w,h,cost}] } – dydžių × rėmų kaina (langams / durims)
     sizes(kind, o?)                  → standartinių dydžių sąrašas { w, h, name }
     apply(p, id, patch)              → { ok, reason?, id, before, after, delta } – keičia projektą (be N.App.commit())
     applyMany(p, filter, patch)      → { ok, count, before, after, delta } – masinis keitimas (pvz. visų langų rėmas)
     wallFit(p, o, patch)             → { ok, reason? } – ar pakeistas plotis telpa sienoje (N.levelGeom)
   Leidžiami laukai: langas – w, h, sill, style, frame, color; durys – w, h, type, handle, color. Kiti laukai atmetami (anga neperkeliama – P). */
(function () {
  const N = (window.N = window.N || {});
  const A = (N.Apdaila = N.Apdaila || {});
  const O = (A.openings = {});

  const FIELDS = { window: ['w', 'h', 'sill', 'style', 'frame', 'color'], door: ['w', 'h', 'type', 'handle', 'color'] };
  const kindOf = (o) => (o && o.kind === 'window' ? 'window' : 'door');
  const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);
  const money = (v) => Math.round(v * 100) / 100;
  const cost = (o) => (N.Core && N.Core.openingCost ? N.Core.openingCost(o) : 0);

  /** Leidžiami dydžiai (cm). Langai – N.WIN_MAX (600×400) ir mažiausias 30×30; durys – 50–500 × 150–300 (garažo vartams – plačiau). */
  O.limits = (o) => {
    if (kindOf(o) === 'window') {
      const mx = N.WIN_MAX || { w: 400, h: 400 };
      return { w: [30, N.winMaxW ? N.winMaxW(o) : mx.w], h: [30, mx.h], sill: [0, 450] }; // FABLE-B: vitrina iki 6 m (N.WIN_STYLES.vitrina.maxW)
    }
    const dt = (N.DOOR_TYPES || {})[o && o.type] || {};
    const garage = /^garage/.test((o && o.type) || '');
    return { w: [garage ? 200 : 50, garage ? 600 : dt.ext ? 300 : 250], h: [garage ? 180 : 150, garage ? 300 : 300], sill: [0, 0] };
  };

  /** Standartiniai dydžiai (cm) – prielaida – tikslinama pagal gamintojų lenteles (docs/komanda/apdaila.md). */
  const WIN_SIZES = [[60, 60], [60, 90], [90, 90], [90, 120], [90, 140], [120, 120], [120, 140], [120, 150], [150, 140], [150, 150], [180, 140], [180, 150],
    [200, 150], [240, 150], [300, 150], [120, 230], [150, 230], [200, 230], [300, 230], [400, 250], [300, 60], [40, 200]];
  const DOOR_SIZES = { int: [[60, 200], [70, 200], [80, 200], [90, 200], [80, 210], [90, 210], [100, 210], [140, 210]], ext: [[90, 210], [100, 210], [110, 210], [100, 220], [150, 230], [160, 210], [180, 220]],
    garage: [[250, 212], [300, 212], [500, 220]] };
  O.sizes = (kind, o) => {
    if (kind === 'window') return WIN_SIZES.map(([w, h]) => ({ w, h, name: w * 10 + '×' + h * 10 }));
    const dt = (N.DOOR_TYPES || {})[o && o.type] || {};
    const L = /^garage/.test((o && o.type) || '') ? DOOR_SIZES.garage : dt.ext ? DOOR_SIZES.ext : DOOR_SIZES.int;
    return L.map(([w, h]) => ({ w, h, name: w * 10 + '×' + h * 10 }));
  };

  /** Pakeitimo tikrinimas: laukai, ribos, žinomi raktai. Grąžina { ok, reason?, patch } (patch – tik leidžiami laukai). */
  function check(o, patch, ctx) {
    const kind = kindOf(o), allowed = FIELDS[kind], clean = {};
    for (const k of Object.keys(patch || {})) {
      if (!allowed.includes(k)) return { ok: false, reason: 'Laukas „' + k + '“ šiai angai nekeičiamas' };
      clean[k] = patch[k];
    }
    const L = O.limits(Object.assign({}, o, clean));
    for (const k of ['w', 'h', 'sill']) {
      if (clean[k] == null) continue;
      const v = num(clean[k]);
      if (v == null) return { ok: false, reason: 'Matmuo „' + k + '“ turi būti skaičius (cm)' };
      clean[k] = Math.round(v);
      if (clean[k] < L[k][0] || clean[k] > L[k][1]) return { ok: false, reason: 'Matmuo „' + k + '“ ' + clean[k] + ' cm už ribų ' + L[k][0] + '–' + L[k][1] + ' cm' };
    }
    if (clean.style != null && !(N.WIN_STYLES || {})[clean.style]) return { ok: false, reason: 'Nežinomas lango tipas „' + clean.style + '“' };
    if (clean.frame != null && !(N.WIN_FRAMES || {})[clean.frame]) return { ok: false, reason: 'Nežinomas rėmas „' + clean.frame + '“' };
    if (clean.type != null && !(N.DOOR_TYPES || {})[clean.type]) return { ok: false, reason: 'Nežinomas durų tipas „' + clean.type + '“' };
    if (clean.handle != null && !(N.HANDLES || {})[clean.handle]) return { ok: false, reason: 'Nežinoma rankena „' + clean.handle + '“' };
    if (clean.color != null && !/^#[0-9a-fA-F]{6}$/.test(clean.color)) return { ok: false, reason: 'Spalva turi būti #RRGGBB' };
    if (kind === 'window' && (clean.h != null || clean.sill != null) && ctx && ctx.levels) {
      const m = Object.assign({}, o, clean), lv = ctx.levels.find((l) => l.idx === o.level), H = lv && num(lv.height);
      if (H && m.sill + m.h > H) return { ok: false, reason: 'Lango viršus (' + (m.sill + m.h) + ' cm) aukščiau už aukšto lubas (' + H + ' cm)' };
    }
    return { ok: true, patch: clean };
  }

  /** Ar pakeistas plotis telpa sienoje (sienos ilgis − 2 × 10 cm). Be projekto ar sienos – ok (negalima patikrinti). */
  O.wallFit = (p, o, patch) => {
    const w = patch && patch.w != null ? patch.w : o.w;
    if (!p || !N.levelGeom || o.level == null) return { ok: true };
    let g;
    try { g = N.levelGeom(p, o.level); } catch (e) { return { ok: true }; }
    const hit = g && (g.openings || []).find((x) => x.o && x.o.id === o.id);
    const wl = hit && hit.wall && N.G && N.G.dist ? N.G.dist(hit.wall.a, hit.wall.b) : null;
    if (wl == null) return { ok: true };
    return w <= wl - 20 ? { ok: true } : { ok: false, reason: 'Anga ' + w + ' cm netelpa sienoje (' + Math.round(wl) + ' cm, paliekama ≥ 10 cm iš kiekvienos pusės)' };
  };

  O.get = (p, id) => (p && p.openings ? p.openings.find((o) => o.id === id) || null : null);

  O.quote = (o, patch, ctx) => {
    const c = check(o, patch, ctx);
    if (!c.ok) return { ok: false, reason: c.reason, cost: cost(o), before: cost(o), delta: 0 };
    const q = Object.assign({}, o, c.patch);
    const before = cost(o), after = cost(q);
    const out = { ok: true, o: q, cost: money(after), before: money(before), delta: money(after - before) };
    if (kindOf(o) === 'window' && N.Core && N.Core.winU) { out.uw = N.Core.winU(q); out.uwBefore = N.Core.winU(o); }
    if (N.Core && N.Core.openingLines) out.lines = N.Core.openingLines(q).map((l) => ({ id: l.id, qty: l.qty, name: l.name || null, f: l.f || null }));
    return out;
  };

  /** Dydžių × rėmų kainų matrica (langams – N.WIN_FRAMES, durims – N.DOOR_TYPES kaip „rėmų“ eilutės). Kainos – gyvos iš kainyno. */
  O.matrix = (o, opt) => {
    opt = opt || {};
    const kind = kindOf(o), sizes = O.sizes(kind, o);
    const widths = opt.widths || [...new Set(sizes.map((s) => s.w))].sort((a, b) => a - b);
    const heights = opt.heights || [...new Set(sizes.map((s) => s.h))].sort((a, b) => a - b);
    const frames = opt.frames || Object.keys(kind === 'window' ? N.WIN_FRAMES : N.DOOR_TYPES).filter((k) => kind === 'window' || !!(N.DOOR_TYPES[k].ext) === !!(N.DOOR_TYPES[o.type] || {}).ext);
    const cells = [];
    for (const f of frames) for (const w of widths) for (const h of heights) {
      const patch = kind === 'window' ? { frame: f, w, h } : { type: f, w, h };
      const L = O.limits(Object.assign({}, o, patch));
      if (w < L.w[0] || w > L.w[1] || h < L.h[0] || h > L.h[1]) continue;
      cells.push({ frame: f, w, h, cost: money(cost(Object.assign({}, o, patch))) });
    }
    return { widths, heights, frames, cells };
  };

  /** Keičia projekto angą. Nesikeičia, jei patikra nepraeina. Nekviečia N.App.commit() (tai daro skydelis). */
  O.apply = (p, id, patch) => {
    const o = O.get(p, id);
    if (!o) return { ok: false, reason: 'Anga nerasta' };
    const q = O.quote(o, patch, p);
    if (!q.ok) return q;
    const fit = patch && patch.w != null ? O.wallFit(p, o, q.o) : { ok: true };
    if (!fit.ok) return { ok: false, reason: fit.reason, before: q.before, cost: q.before, delta: 0 };
    const before = q.before;
    Object.assign(o, check(o, patch, p).patch);
    if (p._rev != null) p._rev++;
    return { ok: true, id, before, after: q.cost, delta: q.delta };
  };

  /** Masinis keitimas: filter – funkcija (o) → bool arba { kind, level, frame, type }. Visi arba nė vienas (vienas atšaukimo žingsnis). */
  O.applyMany = (p, filter, patch) => {
    const f = typeof filter === 'function' ? filter : (o) => Object.keys(filter || {}).every((k) => o[k] === filter[k]);
    const list = (p.openings || []).filter(f);
    let before = 0, after = 0;
    const plan = [];
    for (const o of list) {
      // laukai, kurių šiai angai nėra (pvz. frame durims) – praleidžiami, ne klaida
      const pp = {};
      for (const k of Object.keys(patch || {})) if (FIELDS[kindOf(o)].includes(k)) pp[k] = patch[k];
      if (!Object.keys(pp).length) continue;
      const q = O.quote(o, pp, p);
      if (!q.ok) return { ok: false, reason: q.reason, count: 0, before: 0, after: 0, delta: 0, id: o.id };
      const fit = pp.w != null ? O.wallFit(p, o, q.o) : { ok: true };
      if (!fit.ok) return { ok: false, reason: fit.reason, count: 0, before: 0, after: 0, delta: 0, id: o.id };
      before += q.before; after += q.cost; plan.push([o, pp]);
    }
    for (const [o, pp] of plan) Object.assign(o, pp);
    if (plan.length && p._rev != null) p._rev++;
    return { ok: true, count: plan.length, before: money(before), after: money(after), delta: money(after - before) };
  };
})();

/* Pakeliamas-stumdomas (HST) – tikras tipas (naujų namų spragos #14): stilius 'hst' (2 stiklai, vienas stumdomas, iki grindų), plotis iki 6 m, paruoštukas 200×250 (anksčiau tokio dydžio HST virsdavo „iki grindų“ langu). */
(function () {
  const N = (window.N = window.N || {});
  if (N.WIN_STYLES && N.WIN_STYLES.hst) { N.WIN_STYLES.hst.maxW = Math.max(N.WIN_STYLES.hst.maxW || 0, 600); N.WIN_STYLES.hst.slide = true; N.WIN_STYLES.hst.lift = true; }
  if (N.WIN_PRESETS && !N.WIN_PRESETS.some((q) => q.name === 'Terasos HST 200×250')) N.WIN_PRESETS.push({ name: 'Terasos HST 200×250', style: 'hst', w: 200, h: 250, sill: 0 });
  const en = ((N.I18N = N.I18N || {}).en = (N.I18N.en || {}));
  en['Terasos HST 200×250'] = 'Terrace HST 200×250';
})();
