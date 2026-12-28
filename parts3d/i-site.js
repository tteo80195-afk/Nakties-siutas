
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

  /** Gyvatvorės matmenys (cm): su rūšimi – pagal lapą „Augalų augimas“ ir metus (plotis 40–150), kitaip cfg.h ir 70 cm. */
  function hedgeDims(p, o) {
    const S = N.Core.site, c = o.cfg || {};
    if (c.species && S.sheetOf(c.species)) { try { const d = S.plantDims(p, o); if (d && d.h > 0) return { h: Math.max(30, Math.round(d.h)), w: Math.max(40, Math.min(150, Math.round(d.w || 70))) }; } catch (e) { /* be augimo – numatyta */ } }
    return { h: c.h || 160, w: 70 };
  }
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
  /** Juosta (siena / gyvatvorė / tvoros skydas), sekanti žemę: pjūvis kas ≤ step cm, viršus = žemė + h, apačia = žemė + yb (m).
      list: [{ a, b, th (cm), yb, h }] → vienas tinklas (be apačios; galai uždengti). */
  function strips(p, list, m, step) {
    const pos = [], st = step || 60;
    const quad = (A, B, C, D) => { pos.push(...A, ...B, ...C, ...A, ...C, ...D); };
    list.forEach((s) => {
      const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = Math.hypot(dx, dy);
      if (L < 1) return;
      const ux = dx / L, uy = dy / L, nx = -uy * s.th / 2, ny = ux * s.th / 2, n = Math.max(1, Math.ceil(L / st));
      const sec = [];
      for (let k = 0; k <= n; k++) {
        const cx = s.a[0] + ux * L * k / n, cy = s.a[1] + uy * L * k / n, g = M(ground(p, cx, cy)), y0 = g + s.yb, y1 = g + s.h;
        sec.push({ l: [M(cx + nx), M(cy + ny)], r: [M(cx - nx), M(cy - ny)], y0, y1 });
      }
      for (let k = 0; k < n; k++) {
        const A = sec[k], B = sec[k + 1], v = (q, w, y) => [q[w][0], y, q[w][1]];
        quad(v(A, 'l', A.y0), v(B, 'l', B.y0), v(B, 'l', B.y1), v(A, 'l', A.y1)); // kairė
        quad(v(B, 'r', B.y0), v(A, 'r', A.y0), v(A, 'r', A.y1), v(B, 'r', B.y1)); // dešinė
        quad(v(A, 'l', A.y1), v(B, 'l', B.y1), v(B, 'r', B.y1), v(A, 'r', A.y1)); // viršus
      }
      const E0 = sec[0], E1 = sec[n], v = (q, w, y) => [q[w][0], y, q[w][1]];
      quad(v(E0, 'r', E0.y0), v(E0, 'l', E0.y0), v(E0, 'l', E0.y1), v(E0, 'r', E0.y1));
      quad(v(E1, 'l', E1.y0), v(E1, 'r', E1.y0), v(E1, 'r', E1.y1), v(E1, 'l', E1.y1));
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const me = new T.Mesh(geo, m); me.userData.disposable = true; me.userData.followsGround = true;
    return me;
  }
  const centroid = (pts) => [pts.reduce((s, q) => s + q[0], 0) / pts.length, pts.reduce((s, q) => s + q[1], 0) / pts.length];
  const segs = (pts, closed) => { const r = []; for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) r.push([pts[i], pts[(i + 1) % pts.length]]); return r; };

  /** Generatoriai pagal rūšį: (p, o, D) → THREE.Object3D. D – išvesti kiekiai (core/site.js derive). */
  const GEN = {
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
    /** Takas: juosta virš reljefo (sekama žemė kas ≤ 60 cm), po ja – tamsesnis kraštelis; spalva – dangos (N.MAT). */
    path: (p, o) => {
      const g = new T.Group(), P = o.geom.pts, w = o.cfg.w || 100, col = matCol(o.cfg.mat, '#cfc9bd');
      const S = []; // atrama: taškai kas ≤ 60 cm
      for (let i = 0; i < P.length - 1; i++) { const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = Math.max(1, Math.ceil(L / 60)); for (let k = 0; k < n; k++) S.push([P[i][0] + ((P[i + 1][0] - P[i][0]) * k) / n, P[i][1] + ((P[i + 1][1] - P[i][1]) * k) / n]); }
      S.push(P[P.length - 1]);
      const ribbon = (half, y, m) => {
        const pos = [], idx = [];
        S.forEach((q, i) => {
          const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)];
          let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
          [[q[0] - dy * half, q[1] + dx * half], [q[0] + dy * half, q[1] - dx * half]].forEach((v) => pos.push(M(v[0]), M(ground(p, v[0], v[1])) + y, M(v[1])));
          if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
        });
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
        geo.setIndex(idx);
        const me = new T.Mesh(geo, m); me.receiveShadow = true; me.userData.disposable = true;
        return me;
      };
      const edge = ribbon(w / 2 + 4, 0.012, mat('#7b766b', { side: T.DoubleSide })), top = ribbon(w / 2, 0.026, mat(col, { side: T.DoubleSide }));
      g.add(edge, top);
      return g;
    },
    /** Lietaus nuvedimas (požeminis vamzdis): ant žemės – plona mėlyna žymė; po žeme vamzdis nerodomas. */
    raindrain: (p, o) => { const g = new T.Group(); g.add(strips(p, segs(o.geom.pts, false).map(([a, b]) => ({ a, b, th: 10, yb: 0.005, h: 0.02 })), mat('#2f7fc1', { side: T.DoubleSide }), 40)); return g; },
    /** Įkasta nuovaža: žemė koridoriuje jau yra nuovažos paviršius (N.Terrain.ground) – danga klojama kaip takas, bet 300 cm pločio. */
    ramp: (p, o) => GEN.path(p, Object.assign({}, o, { cfg: Object.assign({ w: 300 }, o.cfg) })),
    /** Tvenkinys: akmeninis kraštas (kraštinėmis juostomis) + permatomas vandens paviršius. */
    pond: (p, o) => {
      const g = new T.Group(), P = o.geom.pts, c = centroid(P);
      let lo = Infinity; P.forEach((q) => { lo = Math.min(lo, ground(p, q[0], q[1])); });
      const y = M(lo);
      g.add(slab(P, y + 0.015, 0.02, mat('#2c4a52', { roughness: 0.9 })));
      g.add(slab(P.map((q) => [c[0] + (q[0] - c[0]) * 0.97, c[1] + (q[1] - c[1]) * 0.97]), y + 0.05, 0.015, mat('#3f8db5', { roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.88 })));
      segs(P, true).forEach(([a, b]) => g.add(bar(a, b, 26, y - 0.02, y + 0.11, mat('#9a948a', { roughness: 0.95 }))));
      return g;
    },
    /** Girlianda: laisvai nusvirusi styga (parabolė tarp taškų, įlinkis ~ 3 % ilgio) su švytinčiomis lemputėmis kas ~40 cm. */
    garland: (p, o) => {
      const g = new T.Group(), P = o.geom.pts, hh = M(o.cfg.h || 250), bulb = new T.MeshStandardMaterial({ color: '#fff2c4', emissive: '#ffcf6b', emissiveIntensity: 1.4, roughness: 0.4 });
      const bg = new T.SphereGeometry(0.035, 8, 6), pos = [], bulbs = [];
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / 20)), sag = Math.min(0.9, M(L) * 0.03);
        const ya = M(ground(p, a[0], a[1])) + hh, yb = M(ground(p, b[0], b[1])) + hh;
        for (let k = 0; k <= n; k++) {
          const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = ya + (yb - ya) * t - sag * 4 * t * (1 - t);
          pos.push(M(x), y, M(z));
          if (k < n && k % 2 === 0) bulbs.push([M(x), y - 0.03, M(z)]);
        }
        pos.push(NaN, NaN, NaN); // skirtukas tarp atkarpų
      }
      const segs2 = []; for (let i = 0; i + 5 < pos.length; i += 3) { if (isNaN(pos[i]) || isNaN(pos[i + 3])) continue; segs2.push(pos[i], pos[i + 1], pos[i + 2], pos[i + 3], pos[i + 4], pos[i + 5]); }
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(segs2, 3));
      const line = new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#222222' })); line.userData.disposable = true; g.add(line);
      if (bulbs.length) { const im = new T.InstancedMesh(bg, bulb, bulbs.length), m4 = new T.Matrix4(); bulbs.forEach((b, i) => { m4.makeTranslation(b[0], b[1], b[2]); im.setMatrixAt(i, m4); }); im.userData.disposable = true; im.castShadow = false; g.add(im); g.userData.bulbs = bulbs.length; }
      return g;
    },
    wall: (p, o) => {
      const g = new T.Group(), h = M(o.cfg.h || 60);
      g.add(strips(p, segs(o.geom.pts, !!o.geom.closed).map(([a, b]) => ({ a, b, th: 20, yb: -0.1, h })), mat(COL.wall, { side: T.DoubleSide })));
      return g;
    },
    /** Gyvatvorė: aukštis ir plotis pagal rūšį ir laiko slankiklio metus (setTime perstato), sezono spalva. */
    hedge: (p, o) => {
      const g = new T.Group(), d = hedgeDims(p, o), m = new T.MeshStandardMaterial({ color: COL.hedge, roughness: 1, side: T.DoubleSide });
      g.add(strips(p, segs(o.geom.pts, false).map(([a, b]) => ({ a, b, th: d.w, yb: -0.05, h: M(d.h) })), m, 50));
      Object.assign(g.userData, { hedgeRef: o, hedgeKey: Math.round(d.h) + '|' + Math.round(d.w), hedgeMat: m });
      return g;
    },
    fence: (p, o, D) => {
      const g = new T.Group(), F = (N.FENCES || {})[o.cfg.family] || {}, h = M(o.cfg.h || 150), pr = o.cfg.product && N.Core.site.fenceProd ? N.Core.site.fenceProd.row(o.cfg.product) : null, pc = pr && (pr.colors || []).find((c) => c.hex), fcol = (pc && pc.hex) || F.color || '#3b3f45', pm = mat(fcol, { metalness: 0.3, roughness: 0.5 });
      if (F.style === 'hedge') return GEN.hedge(p, Object.assign({}, o, { geom: { pts: o.geom.pts }, cfg: { h: o.cfg.h } }));
      const q = (D && D.q) || {}, pts = o.geom.pts, closed = !!o.geom.closed;
      (q.postsAt || []).forEach((v) => { const y = M(ground(p, v[0], v[1])); g.add(bar([v[0] - 4, v[1]], [v[0] + 4, v[1]], 8, y - 0.05, y + h + 0.05, pm)); });
      // segmentai tarp gretimų stulpų; tarpas, kurio vidurys patenka į ruožą be tvoros (vartai), – be segmento
      const S = q.postsS || [], Ltot = (q.len || 0) * 100, inRun = (m) => (q.runs || []).some(([s0, s1]) => (m >= s0 && m <= s1) || (m - Ltot >= s0 && m - Ltot <= s1));
      const panel = mat(fcol, { transparent: true, opacity: 0.55, metalness: 0.3, roughness: 0.5, side: T.DoubleSide });
      const pl = [];
      for (let i = 0; i < S.length - (closed ? 0 : 1); i++) {
        const s0 = S[i], s1 = i + 1 < S.length ? S[i + 1] : S[0] + Ltot, m = (s0 + s1) / 2;
        if (!inRun(m)) continue;
        const a = N.Core.site.pointAt(pts, closed, s0), b = N.Core.site.pointAt(pts, closed, s1 % Ltot);
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 5) continue;
        pl.push({ a, b, th: 3, yb: 0.05, h });
      }
      if (pl.length) g.add(strips(p, pl, panel, 60));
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

  /* ---- Augalai: InstancedMesh pagal rūšį ir spalvą; laiko slankiklis keičia tik matricas (Modulis B: 200 augalų ≤ 100 ms) ---- */
  const LEAF = (m) => { const c = m.color; return c && c.g > c.r * 1.05 && c.g > c.b * 1.05; };
  const SEASON = { spring: 0x9ccc65, summer: null, autumn: 0xd08a2e, winter: null };
  /** Laisvų augalų grupės: viena InstancedMesh kiekvienai šablono daliai; plants[i] – { o, x, y, rot, H, W } (brandus dydis). */
  function buildPlants(view, D) {
    const p = view.p, groups = new Map(), out = [];
    D.objs.filter((o) => !o.linked && o.kind === 'plant').forEach((o) => {
      const cat = o.cfg.cat || 'tree', col = o.cfg.color || '';
      const k = cat + '|' + col;
      if (!groups.has(k)) groups.set(k, { cat, col, list: [] });
      groups.get(k).list.push(o);
    });
    groups.forEach((g) => {
      const c = (N.ITEMS || {})[g.cat] || {};
      const tw = c.w || 200, th = c.h || 300;
      const tpl = N.item3D ? N.item3D({ id: 'tpl-' + g.cat, cat: g.cat, w: tw, d: tw, h: th, color: g.col || undefined }) : null;
      if (!tpl) return;
      tpl.updateMatrixWorld(true);
      const parts = [];
      tpl.traverse((m) => { if (m.isMesh) parts.push(m); });
      const n = g.list.length;
      const meshes = parts.map((m) => {
        const mat = m.material.clone(); mat.userData.cached = true; mat.userData.leaf = LEAF(m.material); mat.userData.baseColor = m.material.color ? m.material.color.getHex() : null;
        const im = new T.InstancedMesh(m.geometry, mat, n);
        im.castShadow = true; im.receiveShadow = true;
        im.userData.local = m.matrixWorld.clone();
        Object.assign(im.userData, { stage: 'landscape', level: 0, part: 'siteobj', sitePlants: true });
        view.root.add(im);
        return im;
      });
      const plants = g.list.map((o) => ({ o, x: o.geom.pts[0][0], y: o.geom.pts[0][1], rot: o.cfg.rot || 0, deciduous: !!(N.Core.site.plantSpec(o).species || {}).deciduous, gz: M(ground(p, o.geom.pts[0][0], o.geom.pts[0][1])) }));
      out.push({ tw, th, meshes, plants });
    });
    view._sitePlants = out;
    return out.reduce((t, g) => t + g.plants.length, 0);
  }
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(), _p = new T.Vector3(), _y = new T.Vector3(0, 1, 0);
  /** Laiko slankiklis: augalų dydžiai pagal p.site.time.year (laisvi – InstancedMesh matricos, susieti v1 daiktai – mastelis) ir sezonas. */
  function setTime(view) {
    const p = view.p;
    if (!p || !N.Core || !N.Core.site) return 0;
    const S = N.Core.site, t0 = performance.now(), season = S.seasonOf(p);
    let n = 0;
    (view._sitePlants || []).forEach((g) => {
      const winterHide = season === 'winter';
      g.plants.forEach((pl, i) => {
        const d = S.plantDims(p, pl.o);
        _s.set(d.w / g.tw, d.h / g.th, d.w / g.tw);
        _p.set(M(pl.x), pl.gz, M(pl.y));
        _q.setFromAxisAngle(_y, -(pl.rot * Math.PI) / 180);
        _m.compose(_p, _q, _s);
        g.meshes.forEach((im) => { const mm = _m.clone().multiply(im.userData.local); if (winterHide && pl.deciduous && im.material.userData.leaf) mm.scale(_s.set(0, 0, 0)); im.setMatrixAt(i, mm); });
        n++;
      });
      g.meshes.forEach((im) => {
        im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere && im.computeBoundingSphere();
        const mt = im.material;
        if (mt.userData.leaf && mt.color) { const sc = SEASON[season]; mt.color.setHex(sc != null ? sc : mt.userData.baseColor); }
      });
    });
    // susieti v1 augalai (d-furn.js): grupė arba InstancedMesh matrica mastelyje (nubraižytas dydis = brandus)
    const ctx = view.ctx || {};
    view._instIdx = null; // instancijų indeksas perskaičiuojamas kaskart: kiti sluoksniai (d-furn / apdaila) gali perstatyti InstancedMesh po rebuild
    if (ctx.pick) {
      const idx = view._instIdx || (view._instIdx = (() => { const m = new Map(); view.root.children.forEach((o) => { if (o.isInstancedMesh && o.userData.instIds) o.userData.instIds.forEach((id, k) => { if (!m.has(id)) m.set(id, []); m.get(id).push([o, k]); }); }); return m; })());
      S.objects(p).filter((o) => o.linked && o.kind === 'plant' && o.item).forEach((o) => {
        const sc = S.plantDims(p, o).scale, grp = ctx.pick.get(o.item.id);
        const ims = idx.get(o.item.id);
        if (ims && ims.length) ims.forEach(([im, k]) => {
          if (!im.userData.orig) im.userData.orig = [];
          if (!im.userData.orig[k]) { const b = new T.Matrix4(); im.getMatrixAt(k, b); im.userData.orig[k] = b; }
          im.setMatrixAt(k, im.userData.orig[k].clone().multiply(_m.makeScale(sc, sc, sc)));
          im.instanceMatrix.needsUpdate = true;
        });
        else if (grp) grp.scale.setScalar(sc);
        n++;
      });
    }
    // sezonas ir v1 augalams (d-furn.js modeliai): lapų medžiagos – sezono spalva, žiemą lapuočių lapai paslepiami (tik augalų dalys)
    if (ctx.pick) {
      const idx = view._instIdx;
      const plantObjs = S.objects(p).filter((o) => o.linked && o.kind === 'plant' && o.item);
      const decid = new Set(), ever = new Set();
      const partsOf = (id) => { const out = []; const ims = idx && idx.get(id); if (ims && ims.length) ims.forEach(([im]) => out.push(im)); const grp = ctx.pick.get(id); if (grp && !(ims && ims.length)) grp.traverse((m) => { if (m.isMesh) out.push(m); }); return out; };
      const byItem = plantObjs.map((o) => { const dec = !!(S.plantSpec(o).species || {}).deciduous; const parts = partsOf(o.item.id).filter((m) => m.material && !Array.isArray(m.material) && (m.material.userData.leaf != null ? m.material.userData.leaf : LEAF(m.material))); parts.forEach((m) => (dec ? decid : ever).add(m.material)); return { dec, parts }; });
      byItem.forEach(({ dec, parts }) => parts.forEach((m) => {
        const mt = m.material;
        if (mt.userData.leaf == null) mt.userData.leaf = true;
        if (mt.userData.baseColor == null && mt.color) mt.userData.baseColor = mt.color.getHex();
        const sc = SEASON[season];
        if (mt.color && decid.has(mt) && !ever.has(mt)) mt.color.setHex(sc != null ? sc : mt.userData.baseColor); // bendra su spygliuočiais medžiaga – nespalvinama
        if (m.userData.seasonHidden == null) m.userData.seasonHidden = false;
        const hide = season === 'winter' && dec;
        if (hide !== m.userData.seasonHidden) { m.visible = !hide; m.userData.seasonHidden = hide; }
      }));
      view._seasonLinked = byItem.reduce((t, x) => t + x.parts.length, 0);
    }
    // gyvatvorės (perstatomos tik pasikeitus matmenims) ir sezono spalvos; žolė, kuokštai
    SEASON_NOW = season;
    view.root.traverse((g) => {
      const o = g.userData && g.userData.hedgeRef; if (!o) return;
      const d = hedgeDims(p, o), key = Math.round(d.h) + '|' + Math.round(d.w);
      if (key !== g.userData.hedgeKey) {
        g.children.slice().forEach((c) => { g.remove(c); if (c.geometry) c.geometry.dispose(); });
        g.add(strips(p, segs(o.geom.pts, false).map(([a, b]) => ({ a, b, th: d.w, yb: -0.05, h: M(d.h) })), g.userData.hedgeMat, 50));
        g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        g.userData.hedgeKey = key; n++;
      }
      const dec = !!((S.plantSpec(o).species || {}).deciduous), sc = dec ? { spring: 0x9ccc65, autumn: 0xd08a2e, winter: 0x7d6f55 }[season] : null;
      g.userData.hedgeMat.color.setHex(sc != null ? sc : parseInt(COL.hedge.slice(1), 16));
    });
    view.root.children.forEach((o) => { if (o.userData && o.userData.part === 'tufts') { o.material.color.setHex(TUFT_TINT[season] != null ? TUFT_TINT[season] : 0xffffff); o.visible = season !== 'winter'; } });
    view.seasonNow = season;
    view.dirty = true;
    view.siteTimeMs = performance.now() - t0;
    return n;
  }

  /** Laisvi aplinkos objektai į sceną. Grąžina sukurtų objektų skaičių (testams). */
  /** Z-kovos (nemirgėjimas): plokščių objektų sluoksniai su skirtingu polygonOffset ir 2 mm aukščio žingsniu pagal eilės numerį – dvi tos pačios rūšies persidengiančios
      dangos nebelieka vienoje plokštumoje (gylio tikslumas 20–50 m atstumu ~0,3–2 mm). */
  const FLAT_LAYER = { lawn: 1, bed: 2, paving: 3, deck: 3, path: 4, ramp: 4, raindrain: 5 };
  const OFFM = new Map();
  const offMat = (m, layer) => { const k = m.uuid + '|' + layer; let c = OFFM.get(k); if (!c) { c = m.clone(); c.polygonOffset = true; c.polygonOffsetFactor = -1; c.polygonOffsetUnits = -2 * layer; c.userData.cached = true; OFFM.set(k, c); } return c; };
  function zSeparate(obj, layer, idx) {
    obj.position.y += (idx % 6) * 0.002;
    obj.traverse((m) => { if (m.isMesh && m.material && !Array.isArray(m.material)) m.material = offMat(m.material, layer); });
  }
  function buildSiteObjects(view) {
    const p = view.p;
    view._instIdx = null; view._sitePlants = [];
    if (!p || !N.Core || !N.Core.site) return 0;
    const D = N.Core.site.derive(p);
    let n = buildPlants(view, D);
    D.objs.filter((o) => !o.linked && o.kind !== 'plant').forEach((o, oi) => {
      const fn = GEN[o.kind];
      if (!fn) return;
      try {
        const obj = fn(p, o, o);
        if (!obj) return;
        if (FLAT_LAYER[o.kind]) zSeparate(obj, FLAT_LAYER[o.kind], oi);
        tag(obj, { pick: null });
        obj.userData.siteId = o.id;
        view.root.add(obj);
        n++;
      } catch (e) { console.error('3D aplinkos objektas', o.id, e); }
    });
    view.siteObjCount = n;
    return n;
  }
  /** Oro tarpas po namu (N.Terrain.airGap): permatomi gintaro spalvos stulpeliai nuo žemės iki grindų konstrukcijos apačios (p.site.gapView === false – išjungta). */
  function buildAirGap(view) {
    const p = view.p, s = (p && p.site) || {};
    if (!p || !N.Terrain || !N.Terrain.airGap || s.gapView === false) return 0;
    const g = N.Terrain.airGap(p);
    if (!g || g.max < 15 || !g.cells.length) return 0;
    const geo = new T.BoxGeometry(1, 1, 1), m = new T.MeshBasicMaterial({ color: 0xffb300, transparent: true, opacity: 0.38, depthWrite: false });
    const im = new T.InstancedMesh(geo, m, g.cells.length), mx = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3();
    g.cells.forEach((c, i) => {
      const h = M(c.gap);
      ps.set(M(c.x), M(g.bottom) - h / 2, M(c.y)); sc.set(M(40) * 0.98, h, M(40) * 0.98);
      mx.compose(ps, q, sc); im.setMatrixAt(i, mx);
    });
    im.instanceMatrix.needsUpdate = true;
    im.userData.disposable = true; im.userData.airGap = true; im.castShadow = false; im.receiveShadow = false; im.renderOrder = 5;
    view.root.add(im);
    view.airGapCells = g.cells.length;
    return g.cells.length;
  }

  /* ================= Tikroviškas reljefas (7 užduotis): žolės spalvų lopai, šlaitų gruntas, žolės kuokštai, sienučių antdėklai, įėjimo laiptai =================
   * Ramus stilius: be vėjo animacijos, be pilnų žolės plotų – tik švelnūs pokyčiai ir smulki detalė. Viskas – po P.rebuild; X failo (c-roof.js) reljefo tinklas nekeičiamas.
   * Išjungimas: p.site.detail3d === false. Kuokštų skaičius ≤ TUFT_MAX. */
  const G = N.G;
  const TUFT_MAX = 5000, TUFT_DENS = 0.9; // kuokštų / m²
  const rng = (seed) => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash2 = (ix, iy) => { let h = (ix * 374761393 + iy * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vnoise = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
  const fbm = (x, y) => 0.6 * vnoise(x, y) + 0.3 * vnoise(x * 2.3 + 11, y * 2.3 + 5) + 0.1 * vnoise(x * 5.1 + 3, y * 5.1 + 9);
  const EARTH = new T.Color('#9a7d5c');
  const vcMats = new Map();
  const SYNC = ['map', 'normalMap', 'roughnessMap', 'aoMap', 'bumpMap', 'envMapIntensity', 'roughness', 'metalness', 'normalScale', 'bumpScale'];
  /** Sezono atspalvis žolei ir gruntui (p.site.time.season): [spalva, maišymo dalis]. */
  const GRASS_TINT = { spring: [0x8fd05a, 0.18], summer: null, autumn: [0xb89a4a, 0.5], winter: [0xe3e8ec, 0.6] };
  const TUFT_TINT = { spring: 0xe8ffd0, summer: 0xffffff, autumn: 0xe6b860, winter: 0xf0f3f5 };
  let SEASON_NOW = 'summer';
  const _tc = new T.Color(), _tt = new T.Color();
  const vcSync = (m, src) => { let ch = false; for (const k of SYNC) if (m[k] !== src[k]) { m[k] = src[k]; ch = true; } _tc.copy(src.color); const tn = GRASS_TINT[SEASON_NOW]; if (tn) _tc.lerp(_tt.setHex(tn[0]), tn[1]); if (!m.color.equals(_tc)) { m.color.copy(_tc); ch = true; } if (ch) m.needsUpdate = true; };
  const vcMat = (src) => { // žolės medžiaga su viršūnių spalvomis (viena kopija kiekvienai pagrindinei; tekstūros sinchronizuojamos – jos įkeliamos vėliau)
    if (src.vertexColors) return src;
    if (!vcMats.has(src.uuid)) {
      const m = src.clone(); m.vertexColors = true; m.userData.cached = true; m.userData.vcSrc = src;
      m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = src.customProgramCacheKey;
      vcMats.set(src.uuid, m);
    }
    const m = vcMats.get(src.uuid); vcSync(m, src);
    return m;
  };
  /** Viršūnių spalvos: lėtai kintantys žolės lopai (±10 %), stati dalis (> 22°) pereina į gruntą. Visi reljefo tinklai dalijasi tomis pačiomis viršūnėmis. */
  function terrainColors(view) {
    const ctx = view.ctx, meshes = [ctx && ctx.terrain, ctx && ctx.terrainPlot, ctx && ctx.terrainCut].filter(Boolean);
    if (!meshes.length) return 0;
    const g0 = meshes[0].geometry, pos = g0.getAttribute('position'), nor = g0.getAttribute('normal');
    if (!pos || !nor) return 0;
    const n = pos.count, col = new Float32Array(n * 3), c = new T.Color(), hv = !!(view.p.site && view.p.site.heightViz);
    let steep = 0, ymin = Infinity, ymax = -Infinity;
    if (hv) for (let i = 0; i < n; i++) { const y = pos.getY(i); if (y < ymin) ymin = y; if (y > ymax) ymax = y; }
    const hr = Math.max(0.3, ymax - ymin), hc = new T.Color();
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), z = pos.getZ(i), ny = Math.max(-1, Math.min(1, nor.getY(i)));
      const ang = Math.acos(ny) * 180 / Math.PI, fv = fbm(x * 0.35, z * 0.35), v = 0.84 + 0.3 * fv;
      const e = Math.max(0, Math.min(1, (ang - 22) / 18)); // 0 – žolė, 1 – gruntas
      if (e > 0.5) steep++;
      c.setRGB(v * (1 + 0.08 * (fv - 0.5)), v, v * (1 - 0.14 * (fv - 0.5))).lerp(EARTH, e * 0.65);
      if (hv) { hypso((pos.getY(i) - ymin) / hr, hc); c.lerp(hc, 0.85); } // aukščio spalvos (įjungiamos p.site.heightViz)
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const A = new T.BufferAttribute(col, 3);
    meshes.forEach((m) => { const src = m.material; m.geometry.setAttribute('color', A); m.material = vcMat(src); const vm = m.material; if (vm.userData.vcSrc) m.onBeforeRender = () => vcSync(vm, vm.userData.vcSrc); });
    // lengvo šlaito matomumas: apšvietimo normalės pagrąžinamos (geometrija nekeičiama) – šešėliavimas ryškesnis, kai nuolydis nedidelis
    meshes.forEach((m) => { const nn = m.geometry.getAttribute('normal'); if (!nn || m.geometry.userData.nExag) return; for (let i = 0; i < nn.count; i++) { const x = nn.getX(i) * 2.6, z = nn.getZ(i) * 2.6, y = nn.getY(i), l = Math.hypot(x, y, z) || 1; nn.setXYZ(i, x / l, y / l, z / l); } nn.needsUpdate = true; m.geometry.userData.nExag = true; });
    view.terrainSteep = steep;
    return n;
  }
  /** Hipsometrinė skalė: 0 (žemiausia) – mėlsva, žalia, geltona, oranžinė, ruda (aukščiausia). */
  const HYP = ['#3f7fbf', '#5aa860', '#c4cc5a', '#e0a23c', '#a0602f'].map((h) => new T.Color(h));
  function hypso(t, out) { const k = Math.max(0, Math.min(0.9999, t)) * (HYP.length - 1), i = Math.floor(k); return out.copy(HYP[i]).lerp(HYP[i + 1], k - i); }
  /** Horizontalės 3D: linijos ant žemės kas N.Terrain.contours žingsnį (spalva pagal aukštį) + aukščio užrašai (≤ 14). */
  function buildContours3D(view) {
    const p = view.p;
    if (!(p.site && p.site.heightViz)) return 0;
    const C = N.Terrain.contours(p);
    if (!C || !C.segs || !C.segs.length) return 0;
    const pos = [], col = [], cc = new T.Color(), zr = Math.max(1, C.zmax - C.zmin);
    C.segs.forEach(([a, b, lv]) => { hypso((lv - C.zmin) / zr, cc); cc.multiplyScalar(0.55); [a, b].forEach((q) => { pos.push(M(q[0]), M(ground(p, q[0], q[1])) + 0.045, M(q[1])); col.push(cc.r, cc.g, cc.b); }); });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const ln = new T.LineSegments(geo, new T.LineBasicMaterial({ vertexColors: true }));
    Object.assign(ln.userData, { disposable: true, stage: 'ground', part: 'contours' });
    view.root.add(ln);
    const lv = []; C.segs.forEach((sg) => { if (!lv.includes(sg[2])) lv.push(sg[2]); });
    const stepL = Math.max(1, Math.ceil(lv.length / 14)); let labels = 0;
    lv.sort((x, y) => x - y).forEach((l, i) => {
      if (i % stepL) return;
      const sgs = C.segs.filter((sg) => sg[2] === l); if (!sgs.length) return;
      const hr0 = N.Terrain.houseRect(p), hcx = hr0 ? (hr0.x0 + hr0.x1) / 2 : 0, hcy = hr0 ? (hr0.y0 + hr0.y1) / 2 : 0;
      const sg = sgs.slice().sort((a, b) => Math.hypot((b[0][0] + b[1][0]) / 2 - hcx, (b[0][1] + b[1][1]) / 2 - hcy) - Math.hypot((a[0][0] + a[1][0]) / 2 - hcx, (a[0][1] + a[1][1]) / 2 - hcy))[Math.min(sgs.length - 1, Math.floor(sgs.length * 0.15))], q = [(sg[0][0] + sg[1][0]) / 2, (sg[0][1] + sg[1][1]) / 2]; // užrašai toliau nuo namo
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 48;
      const cx = cv.getContext('2d'); cx.fillStyle = 'rgba(255,255,255,0.85)'; cx.fillRect(0, 0, 128, 48); cx.fillStyle = '#222'; cx.font = 'bold 30px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(N.Terrain.fmtZ(l), 64, 26);
      const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; const sp = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: true, transparent: true }));
      sp.scale.set(1.3, 0.49, 1); sp.position.set(M(q[0]), M(ground(p, q[0], q[1])) + 0.3, M(q[1])); sp.renderOrder = 5; sp.userData.label = true; if (view.ctx && view.ctx.ownMats) view.ctx.ownMats.push({ dispose() { tx.dispose(); sp.material.dispose(); } });
      Object.assign(sp.userData, { stage: 'ground', part: 'contours' });
      view.root.add(sp); labels++;
    });
    view.contourLabels = labels; view.contourSegs = C.segs.length;
    return C.segs.length;
  }
  const edgeNear = (pts, x, y, d) => { for (let i = 0; i < pts.length; i++) { const pr = G.proj(pts[i], pts[(i + 1) % pts.length], [x, y]); if (pr.d < d) return true; } return false; };
  /** Taškas ne žolei: namas (+60 cm), kietos dangos / baseinas / gėlynas / sienutė, lauko zonos, išskyrus veją. */
  function noGrassTest(p, D, view) {
    const polys = ((view && view.env && view.env.keep) || []).slice();
    p.levels.forEach((l) => { if (l.idx <= 0) N.levelPolys(p, l.idx).forEach((q) => polys.push({ pts: q, pad: 60 })); });
    p.rooms.forEach((r) => { if (N.isOutdoor && N.isOutdoor(r) && r.type !== 'lawn' && r.pts && r.pts.length >= 3) polys.push({ pts: r.pts, pad: 15 }); });
    ((D && D.objs) || []).forEach((o) => { if (['paving', 'deck', 'pool', 'pond', 'bed', 'wall'].includes(o.kind) && o.geom && o.geom.pts && o.geom.pts.length >= 3) polys.push({ pts: o.geom.pts, pad: 10 }); else if ((o.kind === 'path' || o.kind === 'ramp') && o.geom && o.geom.pts && o.geom.pts.length >= 2) polys.push({ pts: N.Core.site.stripPoly(o.geom.pts, ((o.cfg && o.cfg.w) || (o.kind === 'ramp' ? 300 : 100)) + 10), pad: 5 }); });
    // P nuovažos (p.ramps, nuovaza.js): įkasta juosta tarp sienučių – žolės kuokštų ten nebūna
    (p.ramps || []).forEach((r) => {
      try {
        const NV = N.Nuovaza, ax = r.pts && r.pts.length >= 2 ? r.pts : NV.path(r), h = (r.width || 300) / 2 + 30;
        polys.push({ pts: NV.offset(ax, h).concat(NV.offset(ax, -h).reverse()), pad: 30 });
      } catch (e) { /* be nuovažos */ }
    });
    const boxes = polys.map((q) => ({ b: G.bbox(q.pts), q }));
    return (x, y) => boxes.some(({ b, q }) => x >= b.x0 - q.pad && x <= b.x1 + q.pad && y >= b.y0 - q.pad && y <= b.y1 + q.pad && (G.inPoly([x, y], q.pts) || edgeNear(q.pts, x, y, q.pad)));
  }
  /** Žolės kuokštas: 5 susiaurėjantys lapeliai, spalva nuo tamsios šaknies iki šviesios viršūnės. */
  function tuftGeo() {
    const pos = [], col = [], dark = new T.Color('#4a6139'), light = new T.Color('#8ea66a');
    const blade = (ang, lean, h) => {
      const ca = Math.cos(ang), sa = Math.sin(ang), w = 0.016;
      const P = (u, y, k) => [ca * u + sa * lean * k, y, sa * u - ca * lean * k];
      pos.push(...P(-w, 0, 0), ...P(w, 0, 0), ...P(0, h, 1)); col.push(dark.r, dark.g, dark.b, dark.r, dark.g, dark.b, light.r, light.g, light.b);
    };
    [[0, 0.04, 0.22], [1.05, 0.05, 0.18], [2.1, 0.03, 0.25], [0.5, -0.04, 0.15], [1.6, -0.05, 0.2]].forEach(([a, l, h]) => blade(a, l, h));
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }
  let TUFT_M = null;
  function buildTufts(view, D) {
    const p = view.p, S = N.Terrain.siteOf(p), poly = N.siteIsPoly && N.siteIsPoly(p) ? N.sitePolygon(p) : null;
    const area = (poly ? G.absArea(poly) : S.w * S.d) / 1e4;
    const cnt = Math.min(TUFT_MAX, Math.round(area * TUFT_DENS));
    if (cnt < 5) return 0;
    const bad = noGrassTest(p, D, view), R = rng(Math.round(S.w * 7 + S.d * 13 + (p.site && p.site.points ? p.site.points.length : 0)));
    const mx = [], q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(), e = new T.Euler();
    for (let tries = 0; tries < cnt * 3 && mx.length < cnt; tries++) {
      const x = S.x + R() * S.w, y = S.y + R() * S.d, patch = fbm(x * 0.012, y * 0.012);
      if (R() > 0.25 + patch) continue; // kuokštai telkiasi lopais
      if (poly && !G.inPoly([x, y], poly)) continue;
      if (bad(x, y)) continue;
      const z = ground(p, x, y), dz = Math.abs(ground(p, x + 40, y) - z) + Math.abs(ground(p, x, y + 40) - z);
      if (dz > 55) continue; // per statu – gruntas
      const k = 1 + R() * 1.1;
      e.set((R() - 0.5) * 0.25, R() * 6.283, (R() - 0.5) * 0.25); q.setFromEuler(e);
      ps.set(M(x), M(z) - 0.01, M(y)); sc.set(k, k * (0.8 + R() * 0.7), k);
      mx.push(new T.Matrix4().compose(ps, q, sc));
    }
    if (!mx.length) return 0;
    if (!TUFT_M) { TUFT_M = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1, metalness: 0 }); TUFT_M.userData.cached = true; }
    const im = new T.InstancedMesh(tuftGeo(), TUFT_M, mx.length);
    mx.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = false; im.receiveShadow = true;
    Object.assign(im.userData, { disposable: true, stage: 'ground', part: 'tufts' });
    view.root.add(im);
    view.tuftCount = mx.length;
    return mx.length;
  }
  /** Pamato (cokolio) sienelė žemyn iki žemės ten, kur po 1 aukšto siena nėra rūsio, o žemė žemiau cokolio (rūsio namas šlaite su išėjimu į kiemą):
      b-build.js cokolį su rūsiu leidžia tik iki −45 cm, todėl dalinio rūsio namo siena kabėtų ore. Brėžiama tik šlaite, kai yra bent vienas rūsys. */
  function buildSkirt(view) {
    const p = view.p;
    if (!N.Terrain || N.Terrain.isFlat(p)) return 0;
    const bp = []; (p.levels || []).forEach((l) => { if (l.idx < 0) N.levelPolys(p, l.idx).forEach((q) => bp.push(q)); });
    if (!bp.length) return 0;
    let g0; try { g0 = N.levelGeom(p, 0); } catch (e) { return 0; }
    const covered = (q, t) => bp.some((pg) => G.inPoly(q, pg) || edgeNear(pg, q[0], q[1], t + 15));
    const seg = [];
    ((g0 && g0.walls) || []).filter((w) => w.ext && G.dist(w.a, w.b) > 1).forEach((w) => {
      const L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], nn = [-u[1], u[0]], t = w.t || 30, k = Math.max(1, Math.ceil(L / 25)), ln = L / k;
      for (let i = 0; i < k; i++) {
        const sm = (i + 0.5) * ln, c = [w.a[0] + u[0] * sm, w.a[1] + u[1] * sm];
        if (covered(c, t)) continue;
        // naujas namas 41 (kubas šlaite): 1 a. konsolė virš rūsio su išėjimu – rūsio siena 0,3–4,5 m į vidų; cokolis čia neleidžiamas iki žemės (uždengtų rūsio angas)
        { const lp = N.levelPolys(p, 0), sg = lp.some((P) => G.inPoly([c[0] + nn[0] * 30, c[1] + nn[1] * 30], P)) ? 1 : -1;
          let over = false; for (let d = t / 2 + 20; d <= 450 && !over; d += 20) if (bp.some((pg) => G.inPoly([c[0] + nn[0] * sg * d, c[1] + nn[1] * sg * d], pg))) over = true;
          if (over || bp.some((pg) => edgeNear(pg, c[0], c[1], 260))) continue; } // kritika 1330 #4: ir įstrižai prie rūsio kampo (konsolės kraštas) – be stulpų
        const o = t / 2 + 8, g = Math.min(ground(p, c[0] + nn[0] * o, c[1] + nn[1] * o), ground(p, c[0] - nn[0] * o, c[1] - nn[1] * o));
        if (g > -60) continue;
        seg.push({ c, u, ln: ln + 1, t: t * 0.98, bot: g - 5 });
      }
    });
    if (!seg.length) return 0;
    const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat((p.exterior && p.exterior.plinth) || '#55595f', { roughness: 0.85 }), seg.length);
    const q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    seg.forEach((s, i) => {
      const top = -45, h = (top - s.bot) / 100;
      q.setFromAxisAngle(up, -Math.atan2(s.u[1], s.u[0]));
      ps.set(M(s.c[0]), M((top + s.bot) / 2), M(s.c[1])); sc.set(M(s.ln), h, M(s.t));
      im.setMatrixAt(i, new T.Matrix4().compose(ps, q, sc));
    });
    im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true;
    Object.assign(im.userData, { disposable: true, stage: 'found', part: 'skirt' });
    view.root.add(im);
    return seg.length;
  }
  /** Atraminių sienučių viršaus antdėklas (28 cm, +5 cm) ir pamato juosta – ta pati geometrija kaip c-roof.js sienutė, tik papildoma detalė. */
  function buildCoping(view) {
    const p = view.p, rw = N.Terrain.retainingWalls(p);
    if (!rw.length) return 0;
    const cm = mat('#b9b5ab', { roughness: 0.9 }), fm = mat('#6f6c66', { roughness: 1 });
    let n = 0;
    for (const w of rw) {
      const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); if (L < 5) continue;
      const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], nn = [-u[1], u[0]], sg = w.n ? (w.n[0] * nn[0] + w.n[1] * nn[1] > 0 ? 1 : -1) : 1;
      const off = sg * 11, top = Math.max(...w.top), bot = Math.min(...w.bot);
      const A = [w.a[0] + nn[0] * off - u[0] * 2, w.a[1] + nn[1] * off - u[1] * 2], B = [w.b[0] + nn[0] * off + u[0] * 2, w.b[1] + nn[1] * off + u[1] * 2];
      const cap = bar(A, B, 28, M(top) + 0.08, M(top) + 0.13, cm), ft = bar(A, B, 34, M(bot) - 0.12, M(bot) + 0.02, fm);
      [cap, ft].forEach((o) => { o.castShadow = true; o.receiveShadow = true; Object.assign(o.userData, { stage: 'landscape', level: 0, part: 'retain' }); view.root.add(o); n++; });
    }
    view.copingCount = n;
    return n;
  }
  /** Įėjimo laiptai (N.Terrain.entranceStairs): aikštelė + pakopos iš betono, kiekviena – dėžė nuo žemės iki pakopos viršaus. */
  function buildStairs(view) {
    const p = view.p, S = N.Terrain.entranceStairs && N.Terrain.entranceStairs(p);
    if (!S) return 0;
    const m = mat('#aaa79f', { roughness: 0.92 }), m2 = mat('#c3c0b7', { roughness: 0.9 });
    const g = new T.Group(), n = S.n, ang = -Math.atan2(n[1], n[0]);
    const box = (d0, d1, topZ, mm) => { // d0..d1 – atstumas nuo sienos išorės į lauką (cm); topZ cm
      const cx = S.x + n[0] * (S.t + (d0 + d1) / 2), cy = S.y + n[1] * (S.t + (d0 + d1) / 2), gz = Math.min(ground(p, cx, cy), topZ - 5);
      const me = new T.Mesh(new T.BoxGeometry(M(d1 - d0), M(topZ - gz) + 0.05, M(S.w) - 0.008), mm); // e1228: 4 mm siauresni – šonas nesutampa su terasos ar fasado plokštuma
      me.position.set(M(cx), M((topZ + gz) / 2) - 0.025, M(cy)); me.rotation.y = ang;
      me.castShadow = true; me.receiveShadow = true; me.userData.disposable = true;
      g.add(me);
    };
    box(-S.t + 2, S.landing, -2, m2);
    for (let k = 1; k < S.steps; k++) box(S.landing + (k - 1) * S.tread, S.landing + k * S.tread, -k * S.riser, k % 2 ? m : m2);
    if (S.rail) { // turėklai (kritimas > 50 cm): stulpeliai ir sklandus rankenos strypas abiejose pusėse
      const rm = mat('#2f3338', { roughness: 0.5, metalness: 0.4 }), x0 = S.landing, x1 = S.landing + (S.steps - 1) * S.tread, y0 = -2, y1 = -(S.steps - 1) * S.riser;
      const L = Math.hypot(x1 - x0, y1 - y0), pitch = Math.atan2(y0 - y1, x1 - x0), hh = 90;
      [-1, 1].forEach((sd) => {
        const off = sd * (S.w / 2 - 4), at = (d) => [S.x + n[0] * (S.t + d) - n[1] * off, S.y + n[1] * (S.t + d) + n[0] * off];
        const mid = at((x0 + x1) / 2), rail = new T.Mesh(new T.BoxGeometry(M(L), 0.04, 0.04), rm);
        rail.rotation.order = 'YXZ'; rail.rotation.y = ang; rail.rotation.z = -pitch;
        rail.position.set(M(mid[0]), M((y0 + y1) / 2 + hh), M(mid[1]));
        const post = (d, z) => { const q = at(d), ph = y0 + hh + ((y1 - y0) * (d - x0)) / (x1 - x0) - z - 2, pm = new T.Mesh(new T.BoxGeometry(0.04, M(ph), 0.04), rm); pm.position.set(M(q[0]), M(z + ph / 2), M(q[1])); /* X/G3: stulpelis baigiasi ties porankiu (rankena pasvirusi, stulpelis – iki jos linijos) */ pm.castShadow = true; pm.userData.disposable = true; g.add(pm); };
        rail.castShadow = true; rail.userData.disposable = true; g.add(rail);
        post(x0, y0); post(x1, y1); for (let k = 1; k < S.steps - 1; k += 2) post(x0 + (k - 0.5) * S.tread, -k * S.riser);
      });
    }
    Object.assign(g.userData, { stage: 'landscape', level: 0, part: 'siteobj', stairs: true, pick: { kind: 'siteobj', id: '@stairs' } });
    view.root.add(g);
    view.stairsInfo = S;
    return S.steps;
  }
  function buildGroundDetail(view) {
    const p = view.p;
    view.tuftCount = 0; view.copingCount = 0; view.stairsInfo = null; view.groundDetail = null;
    if (!p || !N.Terrain || (p.site && p.site.detail3d === false)) return;
    const D = N.Core && N.Core.site ? N.Core.site.derive(p) : null;
    view.contourSegs = 0; view.contourLabels = 0;
    view.groundDetail = { contours: buildContours3D(view), colors: terrainColors(view), tufts: buildTufts(view, D), coping: buildCoping(view), stairs: buildStairs(view), skirt: buildSkirt(view) };
  }
  P.rebuild = function (...a) {
    const r = _rebuild.apply(this, a);
    try {
      const n = buildSiteObjects(this);
      buildAirGap(this);
      buildGroundDetail(this);
      setTime(this); // metai / sezonas: augalai, gyvatvorės, žolė (be objektų – pigu)
      if (n) this._updateVisibility();
      this.dirty = true;
    } catch (e) { console.error('3D aplinka', e); }
    return r;
  };
  N.Site3D = { GEN, build: buildSiteObjects, setTime, airGap: buildAirGap, detail: buildGroundDetail };
})();
