
/* ================= V2-E8 aplinkos objektai 3D (core/site.js, agentas S4) =================
 * Atskiras failas (savas IIFE): po kiekvieno N.View3D.rebuild prideda laisvų aplinkos objektų (p.site.objects be ref) generatorius pagal rūšį.
 * Susieti v1 objektai (sklypo tvora, lauko zonos, lauko daiktai) jau piešiami c-roof.js / b-build.js / d-furn.js – čia nedubliuojami.
 * Augalai, šviestuvai ir baldai – tas pats d-furn.js modelis (N.item3D), todėl atrodo kaip katalogo daiktai.
 * Plokšti objektai (veja, gėlynas, danga, terasa, baseinas) – išspaustas poligonas virš reljefo; linijos (tvora, gyvatvorė, sienutė) – dėžės. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype, _rebuild = P.rebuild;
  const M = (cm) => cm / 100;
  const MATS = new Map();
  const mat = (col, o) => {
    const k = col + JSON.stringify(o || {});
    if (!MATS.has(k)) { const m = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(col), roughness: 0.85, metalness: 0 }, o || {})); m.userData.cached = true; MATS.set(k, m); }
    return MATS.get(k);
  };
  const ground = (p, x, y) => { try { const g = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, x, y) : -45; return isFinite(g) ? g : -45; } catch (e) { return -45; } };
  const COL = { lawn: '#6f9a4a', bed: '#5b4632', paving: '#b9b4aa', deck: '#a07850', pool: '#4aa3d0', wall: '#9a9a96', hedge: '#4f7a3a' };
  const matCol = (id, fb) => ((N.MAT || {})[id] || {}).color || fb;
  const tag = (o, ud) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (ud.disposable) m.userData.disposable = true; } }); Object.assign(o.userData, { stage: 'landscape', level: 0, part: 'siteobj' }, ud.pick ? { pick: ud.pick } : {}); return o; };

  /** Poligonas (plano cm) → išspaustas tinklas: viršus h0 + t (m), apačia h0. */
  function slab(pts, y0, t, m) {
    const sh = new T.Shape(pts.map((q) => new T.Vector2(M(q[0]), M(q[1]))));
    const geo = new T.ExtrudeGeometry(sh, { depth: Math.max(0.005, t), bevelEnabled: false });
    geo.rotateX(Math.PI / 2); // (x, y, z) → (x, −z, y): plano y → three z, išspaudimas žemyn
    const me = new T.Mesh(geo, m);
    me.position.y = y0 + t;
    me.userData.disposable = true;
    return me;
  }
  /** Dėžė tarp dviejų plano taškų: storis th (cm), aukštis nuo y0 iki y1 (m). */
  function bar(a, b, th, y0, y1, m) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const geo = new T.BoxGeometry(M(L), Math.max(0.01, y1 - y0), M(th));
    const me = new T.Mesh(geo, m);
    me.position.set(M((a[0] + b[0]) / 2), (y0 + y1) / 2, M((a[1] + b[1]) / 2));
    me.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    me.userData.disposable = true;
    return me;
  }
  const centroid = (pts) => [pts.reduce((s, q) => s + q[0], 0) / pts.length, pts.reduce((s, q) => s + q[1], 0) / pts.length];
  const segs = (pts, closed) => { const r = []; for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) r.push([pts[i], pts[(i + 1) % pts.length]]); return r; };

  /** Generatoriai pagal rūšį: (p, o, D) → THREE.Object3D. D – išvesti kiekiai (core/site.js derive). */
  const GEN = {
    plant: (p, o) => item(p, o, o.cfg.cat || 'tree'),
    light: (p, o) => item(p, o, o.cfg.cat || 'lamp-out'),
    furniture: (p, o) => item(p, o, o.cfg.cat || 'bench'),
    lawn: (p, o) => flat(p, o, 0.02, mat(COL.lawn)),
    bed: (p, o) => {
      const g = new T.Group(), c = centroid(o.geom.pts), y = M(ground(p, c[0], c[1]));
      g.add(slab(o.geom.pts, y, 0.08, mat(COL.bed)));
      segs(o.geom.pts, true).forEach(([a, b]) => g.add(bar(a, b, 6, y, y + 0.1, mat('#8d8a84'))));
      return g;
    },
    paving: (p, o) => flat(p, o, 0.04, mat(matCol(o.cfg.mat, COL.paving))),
    deck: (p, o) => flat(p, o, M(o.cfg.h || 30), mat(matCol(o.cfg.mat, COL.deck))),
    pool: (p, o) => {
      const g = new T.Group(), c = centroid(o.geom.pts), y = M(ground(p, c[0], c[1]));
      g.add(slab(o.geom.pts, y - 0.12, 0.02, mat(COL.pool, { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 })));
      segs(o.geom.pts, true).forEach(([a, b]) => g.add(bar(a, b, 30, y - 0.02, y + 0.04, mat('#d9d6cf'))));
      return g;
    },
    wall: (p, o) => {
      const g = new T.Group(), h = M(o.cfg.h || 60);
      segs(o.geom.pts, !!o.geom.closed).forEach(([a, b]) => { const y = M(ground(p, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); g.add(bar(a, b, 20, y - 0.1, y + h, mat(COL.wall))); });
      return g;
    },
    hedge: (p, o) => {
      const g = new T.Group(), h = M(o.cfg.h || 160), m = mat(COL.hedge, { roughness: 1 });
      segs(o.geom.pts, false).forEach(([a, b]) => { const y = M(ground(p, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); g.add(bar(a, b, 70, y, y + h, m)); });
      return g;
    },
    fence: (p, o, D) => {
      const g = new T.Group(), F = (N.FENCES || {})[o.cfg.family] || {}, h = M(o.cfg.h || 150), pm = mat(F.color || '#3b3f45', { metalness: 0.3, roughness: 0.5 });
      if (F.style === 'hedge') return GEN.hedge(p, Object.assign({}, o, { geom: { pts: o.geom.pts }, cfg: { h: o.cfg.h } }));
      const q = (D && D.q) || {}, pts = o.geom.pts, closed = !!o.geom.closed;
      (q.postsAt || []).forEach((v) => { const y = M(ground(p, v[0], v[1])); g.add(bar([v[0] - 4, v[1]], [v[0] + 4, v[1]], 8, y - 0.05, y + h + 0.05, pm)); });
      // segmentai tarp gretimų stulpų; tarpas, kurio vidurys patenka į ruožą be tvoros (vartai), – be segmento
      const S = q.postsS || [], Ltot = (q.len || 0) * 100, inRun = (m) => (q.runs || []).some(([s0, s1]) => (m >= s0 && m <= s1) || (m - Ltot >= s0 && m - Ltot <= s1));
      const panel = mat(F.color || '#3b3f45', { transparent: true, opacity: 0.55, metalness: 0.3, roughness: 0.5 });
      for (let i = 0; i < S.length - (closed ? 0 : 1); i++) {
        const s0 = S[i], s1 = i + 1 < S.length ? S[i + 1] : S[0] + Ltot, m = (s0 + s1) / 2;
        if (!inRun(m)) continue;
        const a = N.Core.site.pointAt(pts, closed, s0), b = N.Core.site.pointAt(pts, closed, s1 % Ltot);
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 5) continue;
        const y = M(ground(p, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2));
        g.add(bar(a, b, 3, y + 0.05, y + h, panel));
      }
      return g;
    },
  };
  function flat(p, o, t, m) { const c = centroid(o.geom.pts); return slab(o.geom.pts, M(ground(p, c[0], c[1])), t, m); }
  function item(p, o, cat) {
    const v = o.geom.pts[0];
    const g = N.item3D ? N.item3D({ id: o.id, cat, x: v[0], y: v[1], rot: o.cfg.rot || 0, w: o.cfg.w, d: o.cfg.d, h: o.cfg.h, color: o.cfg.color }) : null;
    if (!g) return null;
    g.position.set(M(v[0]), M(ground(p, v[0], v[1])), M(v[1]));
    g.rotation.y = -((o.cfg.rot || 0) * Math.PI) / 180;
    return g;
  }

  /** Laisvi aplinkos objektai į sceną. Grąžina sukurtų objektų skaičių (testams). */
  function buildSiteObjects(view) {
    const p = view.p;
    if (!p || !N.Core || !N.Core.site) return 0;
    const D = N.Core.site.derive(p);
    let n = 0;
    D.objs.filter((o) => !o.linked).forEach((o) => {
      const fn = GEN[o.kind];
      if (!fn) return;
      try {
        const obj = fn(p, o, o);
        if (!obj) return;
        tag(obj, { pick: null });
        obj.userData.siteId = o.id;
        view.root.add(obj);
        n++;
      } catch (e) { console.error('3D aplinkos objektas', o.id, e); }
    });
    view.siteObjCount = n;
    return n;
  }
  P.rebuild = function (...a) {
    const r = _rebuild.apply(this, a);
    try { if (buildSiteObjects(this)) { this._updateVisibility(); this.dirty = true; } } catch (e) { console.error('3D aplinka', e); }
    return r;
  };
  N.Site3D = { GEN, build: buildSiteObjects };
})();
