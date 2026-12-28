/* STATYB: konstrukcijų sluoksniai ir U vertės išvesties objekte D (N.Core.derive) – kad naujas UI, testai ir dokumentai juos skaitytų iš D, o ne skaičiuotų patys
   (CLAUDE.md „Naujas UI skaito D“; Kokybės radinys S1). Kabliukai P faile core/derive.js (2 eilutės): nauja dalis D.constructions ir N.Statyb.deriveHook.
     D.constructions – { wall, roof, floor, slab, found, base? : { kind, name, preset, custom, layers: [{ name, t (mm), lam, R, counted }], u, r, tMm },
                         walls: [{ key, level, ext, bearing, len, src, custom, u, r, tMm }], envelope: { walls, roof, floor, edge, windows, doors, garage, bridge, Htr } }
                       envelope – iš N.Norms.energy (visos atitvaros, kurias vertina energinė klasė: A, U·A; Σ = Htr).
     D.walls[k].layers – P sienų rinkinys + { u, r, tMm, thermal: [sluoksniai su λ ir R], src } (šiluminiai sluoksniai – N.Statyb.wallGet);
     D.slabs[i]        – + { layers, u, r, uKind }: tarpaukštinė – „Perdanga tarp aukštų“, lubų / plokščio stogo plokštė – stogo sluoksniai;
     D.roofs[i]        – + { layers, u, r } (stogo sluoksniai);
     D.norms.rules[i]  – + { formula, inputs, advice } (statyb-normos.js: formulė, įvesti dydžiai, „patikrinkite su projektuotoju“).
   Nieko neskaičiuoja iš naujo – N.Statyb.summary / walls / calc. Veikia abiejose versijose (duomenys tie patys; rodoma tik statybininko versijoje). */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const N = (root.N = root.N || {});
  const S = (N.Statyb = N.Statyb || {});
  if (!S.calc) return;
  const rowsOf = (rows) => rows.map((r) => ({ name: r.name, m: r.m, t: r.t, lam: ['mem', 'air', 'vent', 'gr'].includes(r.kind) ? null : r.lam, R: r.counted ? r.R : 0, counted: !!r.counted, frac: r.frac || undefined, main: r.main || undefined }));
  const memo = new WeakMap();
  const cached = (p, k, f) => { const rev = (p._rev || 0) + '|' + (N.PRICES_REV || 0); let m = memo.get(p); if (!m || m.rev !== rev) { m = { rev, v: {} }; memo.set(p, m); } if (!(k in m.v)) m.v[k] = f(); return m.v[k]; };
  const kindRec = (p, kind) => cached(p, 'k:' + kind, () => { const g = S.get(p, kind), c = S.calcP(p, g.layers, kind), P = S.presetOf(kind, g.preset); return { kind, name: S.KINDS[kind].name, preset: g.preset, presetName: P ? P.name : '', custom: !!g.custom, env: !!S.KINDS[kind].env, layers: rowsOf(c.rows), u: c.U, r: c.R, tMm: c.t }; });
  const wallList = (p) => cached(p, 'walls', () => (S.walls ? S.walls(p) : []));

  function constructions(p) {
    if (!p) return null;
    const out = {};
    (S.kindsOf ? S.kindsOf(p) : S.ORDER).forEach((k) => { out[k] = kindRec(p, k); });
    out.walls = wallList(p).map((w) => ({ key: w.key, level: w.li, ext: w.ext, bearing: w.bearing, len: w.len, src: w.src, custom: w.custom, assume: !!w.assume, u: w.U, r: w.R, tMm: w.t }));
    let env = null;
    try {
      const e = N.Norms && N.Norms.energy ? (N.Norms.cached || N.Norms).energy(p) : null;
      if (e && e.el) { env = { bridge: { ua: e.Hbridge }, Htr: e.Htr, Hve: e.Hve, cls: e.cls }; Object.keys(e.el).forEach((k) => { const x = e.el[k]; env[k] = { a: x.a, ua: x.ua, u: x.a > 0.01 ? (k === 'floor' && e.uBaseFloor == null ? x.ua / x.a / (e.fF || 1) : x.ua / x.a) : null, f: k === 'floor' && e.uBaseFloor == null ? e.fF : 1, len: x.len }; }); }
    } catch (x) { env = null; }
    out.envelope = env;
    return out;
  }
  /** core/derive.js kabliukas: papildo D dalis šiluminiais sluoksniais ir U. Grąžina (tą patį arba papildytą) reikšmės objektą. */
  function deriveHook(k, v, p) {
    try {
      if (k === 'walls' && v && S.walls) {
        Object.keys(v).forEach((key) => {
          const e = v[key], d = Object.getOwnPropertyDescriptor(e, 'layers');
          if (!e || e.kind === 'fence') return;
          Object.defineProperty(e, 'layers', { enumerable: true, configurable: true, get() {
            const base = d ? (d.get ? d.get.call(e) : d.value) : null, w = wallList(p).find((x) => x.keys.includes(key));
            if (!w) return base;
            const c = S.calcP(p, w.layers, S.wallKind(w));
            return Object.assign({}, base || {}, { u: c.U, r: c.R, tMm: c.t, src: w.src, thermal: rowsOf(c.rows).map((r, i) => Object.assign(r, w.layers[i] && w.layers[i].assume ? { assume: true } : {})) });
          } });
        });
        return v;
      }
      if (k === 'slabs' && Array.isArray(v)) return v.map((s) => { const kind = s.kind === 'mid' || s.kind === 'part' ? 'slab' : 'roof', R = kindRec(p, kind); return Object.assign({}, s, { layers: R.layers, u: R.u, r: R.r, uKind: kind }); });
      if (k === 'roofs' && Array.isArray(v)) { const R = kindRec(p, 'roof'); return v.map((r) => Object.assign({}, r, { layers: R.layers, u: R.u, r: R.r })); }
      if (k === 'norms' && v && Array.isArray(v.rules) && S.norms) { const L = S.norms(p) || []; return Object.assign({}, v, { rules: v.rules.map((r, i) => (L[i] && L[i].form ? Object.assign({}, r, { formula: L[i].form.f, inputs: L[i].form.inp, advice: L[i].advice }) : r)) }); }
    } catch (e) { /* D lieka be papildymo */ }
    return v;
  }
  S.constructions = constructions;
  S.deriveHook = deriveHook;
})();
