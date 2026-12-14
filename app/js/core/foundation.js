/* ARCHITEKTURA-v2 (agentas S5). Polinių pamatų (PAM-03) išdėstymas – vienas šaltinis sąmatai, pamatų planui (drawings.js) ir 3D (parts3d/b-build.js).
   N.Core.piles(p) → { li, spacing, list: [{ x, y, li }], walls: n, len (m) }:
     laikančios sienos (N.isBearingWall: išorinės, pažymėtos laikančiomis, ≥ 15 cm) žemiausiame aukšte su patalpomis, o jei jis rūsys –
     ir 1 aukšto išorinės sienos už rūsio ribų (kaip pamatų plane); kiekvienoje sienoje poliai sienos galuose ir tarpuose ne didesniais
     kaip SPACING (220 cm, „kas ~2,2 m“), sutampantys (< 60 cm – sienų kampuose ir sankirtose) sujungiami į vieną.
   Anksčiau: sąmata ⌈(perimetras + laikančios vidinės) ÷ 2,2⌉, planas – kas ≤ 2,5 m kiekvienai sienai, 3D – kas ~2,2 m tik po išorinėmis sienomis
   (tas pats namas: 19 sąmatoje, 16 plane). Kraunamas prieš model.js; N.levelGeom ir N.isBearingWall skaitomi kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  const SPACING = 220, MERGE = 60;
  const memo = new WeakMap();

  function piles(p) {
    const rev = (p && p._rev) || 0;
    const m = memo.get(p);
    if (m && m.rev === rev) return m.v;
    const G = N.G;
    const levels = p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length).sort((a, b) => a - b);
    const v = { li: levels.length ? levels[0] : 0, spacing: SPACING, list: [], walls: 0, len: 0 };
    if (levels.length) {
      const lowest = levels[0];
      const bear = (w) => (N.isBearingWall ? N.isBearingWall(w) : w.ext || (w.t || 0) >= 15);
      const walls = N.levelGeom(p, lowest).walls.filter((w) => w.kind !== 'fence' && G.dist(w.a, w.b) > 1 && bear(w)).map((w) => ({ w, li: lowest }));
      if (lowest < 0 && levels.includes(0)) {
        const base = N.levelPolys(p, lowest);
        N.levelGeom(p, 0).walls.forEach((w) => { const md = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2]; if (w.ext && !base.some((q) => G.inPoly(md, q))) walls.push({ w, li: 0 }); });
      }
      walls.forEach(({ w, li }) => {
        const Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
        const n = Math.max(1, Math.ceil(Lw / SPACING - 1e-9));
        v.walls++; v.len += Lw / 100;
        for (let i = 0; i <= n; i++) {
          const q = [w.a[0] + (u[0] * Lw * i) / n, w.a[1] + (u[1] * Lw * i) / n];
          if (!v.list.some((o) => G.dist([o.x, o.y], q) < MERGE)) v.list.push({ x: q[0], y: q[1], li });
        }
      });
    }
    memo.set(p, { rev, v });
    return v;
  }
  piles.SPACING = SPACING;
  piles.MERGE = MERGE;
  C.piles = piles;
})();
