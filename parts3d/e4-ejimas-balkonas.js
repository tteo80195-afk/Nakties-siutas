
/* ================= ĖJIMAS 33: balkonai (Išorė) – figūra išeina į balkoną, turėklas – kliūtis =================
 * Balkonai: Išorės architektūros bruožai p.exterior.arch (type 'balcony', core/isore-arch.js, 3D parts3d/isore-arch.js) ir priestatai
 * p.exterior.attach (kind 'balcony', core/facade.js). Geometrija: A + u·s + n·h, s ∈ [0, w], h ∈ [0, d] (cm), grindys – aukšto lygyje (+ y).
 *  - turėklas (išorinis kraštas ir abu galai, 105 cm) – ėjimo kliūtis per P API N.WALK_OBST, todėl nuo balkono nenueinama į orą;
 *  - balkono plotas – ne „ore“: apgaubtas e-view.js walkBad (kitaip automatinis ištraukimas grąžintų figūrą į kambarį);
 *  - prie turėklo – „E – atsiremti į turėklą“ (e4-ejimas-saveikos.js, N.Ejimas.balconies).
 * Į balkoną išeinama pro duris (sienos anga – P ėjimo duomenys). Prieangis (type 'porch', pakyla 14 cm) – grindų aukštis → P. */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const E = (N.Ejimas = N.Ejimas || {});

  /** Balkonai aukšte li: [{ a, u, n, w, d, level, y, id }]. */
  function balconies(p, li) {
    const out = [];
    if (!p || !p.exterior) return out;
    const ok = (q) => q && q.a && q.u && q.n && q.w > 0 && q.d > 0;
    for (const q of p.exterior.arch || []) if (q.type === 'balcony' && (q.level || 0) === li && ok(q)) out.push({ a: q.a, u: q.u, n: q.n, w: q.w, d: q.d, level: q.level || 0, y: q.y || 0, id: 'x:' + (q.id || out.length) });
    for (const q of p.exterior.attach || []) if (q.kind === 'balcony' && (q.level || 0) === li && ok(q)) out.push({ a: q.a, u: q.u, n: q.n, w: q.w, d: q.d, level: q.level || 0, y: 0, id: 'a:' + (q.id || out.length) });
    return out;
  }
  E.balconies = balconies;
  /** Taško (cm) koordinatės balkone: { s, h } arba null, jei ne ant balkono (pad – atsarga, cm). */
  function onBalcony(b, x, y, pad) {
    const rx = x - b.a[0], ry = y - b.a[1], s = rx * b.u[0] + ry * b.u[1], h = rx * b.n[0] + ry * b.n[1], k = pad || 0;
    return s >= -k && s <= b.w + k && h >= -k && h <= b.d + k ? { s, h } : null;
  }
  E.onBalcony = onBalcony;

  // turėklas – kliūtis (išorinis kraštas ir galai); prie sienos – atvira (durys)
  N.WALK_OBST = N.WALK_OBST || [];
  N.WALK_OBST.push((p, li) => {
    const segs = [];
    for (const b of balconies(p, li)) {
      const P0 = b.a, P1 = [b.a[0] + b.u[0] * b.w, b.a[1] + b.u[1] * b.w], Q0 = [P0[0] + b.n[0] * b.d, P0[1] + b.n[1] * b.d], Q1 = [P1[0] + b.n[0] * b.d, P1[1] + b.n[1] * b.d];
      segs.push({ a: Q0, b: Q1, r: 4 }, { a: P0, b: Q0, r: 4 }, { a: P1, b: Q1, r: 4 });
    }
    return { segs };
  });

  // balkonas – ne „ore“ (walkBad 'air' → automatinis ištraukimas)
  const _wb = P.walkBad;
  if (_wb) P.walkBad = function () {
    const r = _wb.apply(this, arguments);
    if (r !== 'air') return r;
    const w = this.walk;
    return balconies(this.p, w.level).some((b) => onBalcony(b, w.x, w.y, 5)) ? '' : r;
  };
})();
