/* ================= STATYB: 3D pjūvis su konstrukcijų sluoksniais ir režimas „Tik konstrukcija“ =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype: rebuild, _updateVisibility ir _tick apgaubiami (kaip h-mep.js).
 * Matoma tik statybininko versijoje (mygtukas #v3statyb – builder-only); perjungus į paprastą versiją režimai išjungiami.
 *  - „Tik konstrukcija“: paslepiami baldai, vidaus apdaila, fasado apdaila, langai / durys ir aplinka – lieka pamatai, sienos, perdangos, stogas, atramos.
 *  - „Pjūvis su sluoksniais“: vertikali pjūvio plokštuma per namą (skersai arba išilgai, padėtis slankikliu); arčiau kameros esanti pusė nupjaunama
 *    (medžiagų clippingPlanes – dangus ir šviesos nepjaunami), o pjūvio plokštumoje nupiešiami sluoksniai tikru storiu ir medžiagos spalva:
 *    išorinės sienos (nuo vidinio paviršiaus į išorę), grindys ant grunto, perdangos, stogas (pagal tikrą stogo paviršių) ir pamatai (schema).
 * Sluoksniai – N.Statyb.get(p, rūšis) (app/js/statyb-konstrukcijos.js): tie patys, kuriuos rodo redaktorius ir iš kurių skaičiuojama U.
 * API: v.statybSet({ only, cut, axis: 'x' | 'y', pos: 0…1, kind }), v.statybState().
 */
(() => {
  'use strict';
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype;
  const M = (cm) => cm / 100;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 2 : d).replace('.', N.Statyb.dc));
  const state = (v) => v._statyb || (v._statyb = { only: false, cut: false, axis: 'x', pos: 0.5, side: 1, kind: 'wall', grp: null, clip: new Map(), plane: new T.Plane(new T.Vector3(-1, 0, 0), 0), info: null });
  const isBuilder = (p) => !!(N.Statyb && N.Statyb.isBuilder && N.Statyb.isBuilder(p));

  const MATS = new Map();
  const matOf = (col) => { if (!MATS.has(col)) { const m = new T.MeshBasicMaterial({ color: col, side: T.DoubleSide }); m.userData.cached = true; MATS.set(col, m); } return MATS.get(col); };
  let LINE = null;
  const lineMat = () => LINE || (LINE = Object.assign(new T.LineBasicMaterial({ color: 0x2b2f33 }), { userData: { cached: true } }));

  /** Konstrukcijos dalys (lieka režime „Tik konstrukcija“). */
  function isStruct(ud) {
    const st = String(ud.stage || '');
    if (ud.pick && ud.pick.kind === 'support') return true;
    if (st === 'found' || st.indexOf('shell') === 0) return true;
    if (st === 'roof') return !(ud.pick && ud.pick.kind === 'facadeZone') || true;
    if (st === 'ground') return ud.part === 'terrain';
    if (st === 'prep') return true;
    return false;
  }

  /* ---------- Pjūvio geometrija ---------- */
  const lineHits = (pts, ax, U0) => { // daugiakampio ir tiesės (x = U0 arba y = U0) sankirtų v koordinatės
    const out = [], u = ax === 'x' ? 0 : 1, w = 1 - u;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[u] - U0) * (b[u] - U0) < 0 || (a[u] === U0 && b[u] !== U0)) { const t = (U0 - a[u]) / (b[u] - a[u]); out.push(a[w] + (b[w] - a[w]) * t); }
    }
    return out.sort((p, q) => p - q);
  };
  function intervals(polys, ax, U0) { // sujungti intervalai, kur pjūvio tiesė eina per patalpas
    const iv = [];
    polys.forEach((pts) => { const h = lineHits(pts, ax, U0); for (let i = 0; i + 1 < h.length; i += 2) if (h[i + 1] - h[i] > 5) iv.push([h[i], h[i + 1]]); });
    iv.sort((a, b) => a[0] - b[0]);
    const out = [];
    iv.forEach((x) => { const l = out[out.length - 1]; if (l && x[0] <= l[1] + 60) l[1] = Math.max(l[1], x[1]); else out.push(x.slice()); }); // ≤ 60 cm tarpas – pertvara / vidinė siena
    return out;
  }
  const inPoly = (q, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

  P._statybBuild = function () {
    const S = state(this), p = this.p, St = N.Statyb;
    if (S.grp) { S.grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); S.grp.clear(); }
    S.info = null; S.rafters = null;
    if (!S.cut || !p || !St) { if (S.grp) S.grp.visible = false; return; }
    if (!S.grp) { S.grp = new T.Group(); S.grp.name = 'statyb-pjuvis'; this.scene.add(S.grp); }
    S.grp.visible = true;
    const ax = S.axis === 'y' ? 'y' : 'x', b = this._bbox();
    const lo = ax === 'x' ? b.x0 : b.y0, hi = ax === 'x' ? b.x1 : b.y1;
    const U0 = lo + (hi - lo) * Math.min(0.97, Math.max(0.03, S.pos)); // cm
    S.U0 = U0;
    const E = 0.012; // pjūvio „plokštelės“ pusstoris m
    const to3 = (v, h) => (ax === 'x' ? new T.Vector3(M(U0), h, M(v)) : new T.Vector3(M(v), h, M(U0)));
    const count = { wall: 0, floor: 0, slab: 0, roof: 0, found: 0, base: 0, iwall: 0, rafter: 0 };
    /** Stačiakampis pjūvio plokštumoje: v ∈ [v1, v2] cm, aukštis ∈ [h1, h2] m. */
    const rect = (v1, v2, h1, h2, col, kind, name) => {
      if (!(Math.abs(v2 - v1) > 0.05) || !(h2 - h1 > 0.0005)) return;
      const dv = M(Math.abs(v2 - v1)), g = ax === 'x' ? new T.BoxGeometry(E * 2, h2 - h1, dv) : new T.BoxGeometry(dv, h2 - h1, E * 2);
      const m = new T.Mesh(g, matOf(col));
      m.position.copy(to3((v1 + v2) / 2, (h1 + h2) / 2));
      m.userData.statyb = { kind, name };
      m.renderOrder = 5;
      S.grp.add(m);
      const e = new T.LineSegments(new T.EdgesGeometry(g), lineMat());
      e.position.copy(m.position); e.renderOrder = 6; e.userData.statybOf = m;
      S.grp.add(e);
      count[kind]++;
    };
    const stack = (kind) => St.get(p, kind).layers.filter((l) => +l.t > 0).map((l) => { const m = St.MATS[l.m] || {}; return { t: +l.t / 10, col: m.col || '#999999', name: m.name || l.m, kind: m.kind, main: !!l.main }; }); // t – cm
    const levels = (p.levels || []).map((l) => (l.idx != null ? l.idx : l.level)).filter((x) => x != null).sort((a, c) => a - c);
    const LV = (li) => (p.levels || []).find((l) => (l.idx != null ? l.idx : l.level) === li) || { height: 280, slab: 30 };
    const zOf = (li) => N.levelZ(p, li);
    const polysOf = (li) => (p.rooms || []).filter((r) => r.level === li && !N.isOutdoor(r) && r.pts && r.pts.length >= 3).map((r) => r.pts);
    const lowest = levels.find((li) => polysOf(li).length);
    const top = levels.slice().reverse().find((li) => polysOf(li).length);
    const wallL = stack('wall'), foundL = stack('found'), baseL = St.KINDS.base ? stack('base') : foundL;
    const foundId = St.get(p, 'found').preset, foundDepth = foundId === 'juostiniai' ? 120 : foundId === 'poliniai' ? 60 : 45; // cm, schema

    // stogo paviršiaus aukštis pjūvio taške (spindulys iš viršaus) – stogo sluoksniams ir sienų viršui (mansardoje siena baigiasi ties šlaitu)
    const roofMeshes = this.root.children.filter((o) => o.userData.part === 'roof' && (!o.userData.pick || o.userData.pick.kind === 'roof'));
    const rc = new T.Raycaster(), down = new T.Vector3(0, -1, 0);
    const hitAt = (v) => { rc.set(to3(v, 80), down); const h = rc.intersectObjects(roofMeshes, true); return h.length ? h[0].point.y : null; };
    // 1) išorinės sienos ir pamatai po jomis
    levels.forEach((li) => {
      let G;
      try { G = N.levelGeom(p, li); } catch (e) { return; }
      const polys = polysOf(li);
      if (!polys.length) return;
      const z0 = M(zOf(li)), zTop = M(zOf(li) + LV(li).height + (li === top ? 0 : LV(li).slab || 0));
      (G.walls || []).filter((w) => w.kind !== 'fence').forEach((w) => {
        const u = ax === 'x' ? 0 : 1, v = 1 - u, a = w.a, c = w.b;
        if (!((a[u] - U0) * (c[u] - U0) < 0)) return;
        const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, du = (c[u] - a[u]) / L; // sienos krypties dedamoji statmenai pjūviui
        if (Math.abs(du) < 0.25) return; // siena beveik lygiagreti pjūviui – sluoksniai būtų ištempti
        const t = (U0 - a[u]) / (c[u] - a[u]), vc = a[v] + (c[v] - a[v]) * t, k = 1 / Math.abs(du); // įstrižai sienai pjūvis platesnis
        // kuri pusė – vidus: taškas šalia sienos patalpoje
        const probe = (s) => { const q = ax === 'x' ? [U0, vc + s] : [vc + s, U0]; return polys.some((pts) => inPoly(q, pts)); };
        const toStack = (ls) => ls.filter((l) => +l.t > 0).map((l) => { const m = St.MATS[l.m] || {}; return { t: +l.t / 10, col: m.col || '#999999', name: l.name || m.name || l.m }; });
        if (!w.ext) { // vidinė siena / pertvara: sluoksniai simetriškai apie ašį, per aukšto aukštį
          if (!St.wallGet) return;
          const Li = toStack(St.wallGet(p, w).layers), sum = Li.reduce((a2, l) => a2 + l.t, 0) * k;
          let si = vc - sum / 2;
          Li.forEach((l) => { const d = l.t * k; rect(si, si + d, z0, M(zOf(li) + LV(li).height), l.col, 'iwall', l.name); si += d; });
          return;
        }
        const half = ((w.t || 40) / 2) * k;
        const dir = probe(-(half + 15)) ? 1 : probe(half + 15) ? -1 : 0; // +1: išorė – didėjančio v kryptimi
        if (!dir) return;
        let s = vc - dir * half; // vidinis sienos paviršius
        const hr = li >= 0 ? hitAt(vc) : null, z1 = hr != null && hr > z0 + 0.3 && hr < zTop ? hr : zTop; // žemas šlaitas (mansarda) – siena iki stogo
        // rūsio (požeminio aukšto) sienos – rūsio sienos sluoksniai (g/b, hidroizoliacija, XPS, drenažas), antžeminės – sienos sluoksniai
        (li < 0 ? baseL : St.wallGet ? toStack(St.wallGet(p, w).layers) : wallL).forEach((l) => { const d = l.t * k; rect(s, s + dir * d, z0, z1, l.col, li < 0 ? 'base' : 'wall', l.name); s += dir * d; });
        if (li === lowest && z0 > -0.05) { // pamatai (schema): nuo grindų lygio žemyn
          let f = vc - dir * half;
          foundL.forEach((l) => { const d = l.t * k; rect(f, f + dir * d, z0 - M(foundDepth), z0, l.col, 'found', l.name); f += dir * d; });
        }
      });
    });
    // 2) grindys ant grunto (žemiausias šildomas aukštas) ir perdangos (aukštesni aukštai) – nuo grindų paviršiaus žemyn
    levels.forEach((li) => {
      const iv = intervals(polysOf(li), ax, U0);
      if (!iv.length) return;
      const kind = li === lowest ? 'floor' : 'slab', Ls = stack(kind);
      iv.forEach(([v1, v2]) => { let h = M(zOf(li)); Ls.forEach((l) => { rect(v1, v2, h - M(l.t), h, l.col, kind, l.name); h -= M(l.t); }); });
    });
    // 3) stogas – sluoksniai nuo tikro stogo paviršiaus žemyn (spindulys iš viršaus), tik virš šildomų patalpų; šalta pastogė – ant viršutinio aukšto lubų
    const roofG = St.get(p, 'roof'), roofL = stack('roof').reverse();
    if (top != null && !this.cutaway) {
      const iv = intervals(polysOf(top), ax, U0);
      if (roofG.preset === 'salta-pastoge') {
        const base = M(zOf(top) + LV(top).height), Ls = stack('roof').filter((l) => l.kind !== 'vent' && l.name !== 'Stogo danga');
        iv.forEach(([v1, v2]) => { let h = base; Ls.forEach((l) => { rect(v1, v2, h, h + M(l.t), l.col, 'roof', l.name); h += M(l.t); }); });
      } else {
        const step = 12.5;
        iv.forEach(([v1, v2]) => {
          const pts = [];
          for (let v = v1; v <= v2 + 1e-6; v += step) pts.push([Math.min(v, v2), hitAt(Math.min(v, v2))]);
          const pos = roofL.map(() => []), u0 = M(U0);
          for (let i = 0; i + 1 < pts.length; i++) {
            const A = pts[i], B = pts[i + 1];
            if (A[1] == null || B[1] == null) continue;
            const sl = (B[1] - A[1]) / M(B[0] - A[0]), kz = Math.min(3, Math.sqrt(1 + sl * sl)); // vertikalus storis = t / cos(nuolydžio)
            let off = 0;
            roofL.forEach((l, j) => {
              const d = M(l.t) * kz, a1 = A[1] - off, b1 = B[1] - off, a2 = a1 - d, b2 = b1 - d;
              const q = (v, h) => (ax === 'x' ? [u0, h, M(v)] : [M(v), h, u0]);
              pos[j].push(...q(A[0], a1), ...q(B[0], b1), ...q(B[0], b2), ...q(A[0], a1), ...q(B[0], b2), ...q(A[0], a2));
              off += d;
            });
          }
          roofL.forEach((l, j) => {
            if (!pos[j].length) return;
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(pos[j], 3));
            const m = new T.Mesh(g, matOf(l.col));
            m.userData.statyb = { kind: 'roof', name: l.name }; m.renderOrder = 5;
            S.grp.add(m);
            count.roof++;
          });
        });
      }
    }
    // 4) gegnės (N.RoofGeo.structure – tikros gegnių vietos): kertančios pjūvį – skerspjūvis b × h, einanti išilgai pjūvio (artimiausia) – juosta palei šlaitą.
    //    Gegnės viršus – po sluoksniais, esančiais virš pagrindinio šiltinimo (danga, vėdinamas tarpas, plėvelė).
    if (top != null && !this.cutaway && roofG.preset !== 'salta-pastoge' && N.RoofGeo && N.RoofGeo.structure) {
      let RS = null;
      try { RS = N.RoofGeo.structure(p); } catch (e) { RS = null; }
      const R0 = RS && (RS.roofs || [])[0];
      if (R0 && R0.sec && RS.total.n) {
        const b = R0.sec.b / 10, hh = R0.sec.h / 10, stp = RS.step, mi = roofL.findIndex((l) => l.main), off = M(roofL.slice(0, mi < 0 ? 0 : mi).reduce((s2, l) => s2 + l.t, 0));
        const wood = (() => { if (!MATS.has('raf')) { const m = new T.MeshBasicMaterial({ color: '#b8834a', side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); m.userData.cached = true; MATS.set('raf', m); } return MATS.get('raf'); })();
        const u = ax === 'x' ? 0 : 1, v = 1 - u, u0 = M(U0), q3 = (vv, h) => (ax === 'x' ? [u0, h, M(vv)] : [M(vv), h, u0]);
        const quad = (pos, A, B) => { pos.push(...q3(A[0], A[1]), ...q3(B[0], B[1]), ...q3(B[0], B[2]), ...q3(A[0], A[1]), ...q3(B[0], B[2]), ...q3(A[0], A[2])); };
        const pos = []; let nCross = 0, nAlong = 0, best = null;
        (RS.roofs || []).forEach((r) => (r.faces || []).forEach((f) => (f.rafters || []).forEach((g2) => {
          const a = g2.a, c = g2.b;
          if ((a[u] - U0) * (c[u] - U0) < 0) { // gegnė kerta pjūvį – skerspjūvis
            const t = (U0 - a[u]) / (c[u] - a[u]), vc = a[v] + (c[v] - a[v]) * t, hs = hitAt(vc);
            if (hs == null) return;
            const kz = 1 / Math.max(0.35, Math.cos(((f.pitch || 0) * Math.PI) / 180)), topY = hs - off * kz;
            quad(pos, [vc - b / 2, topY, topY - M(hh) * kz], [vc + b / 2, topY, topY - M(hh) * kz]); nCross++;
          } else if (Math.abs(a[u] - c[u]) < 1 && Math.abs(a[u] - U0) <= stp / 2 + 1) { // gegnė eina išilgai pjūvio – imama artimiausia kiekvienam šlaitui
            const d = Math.abs(a[u] - U0), key = f.uid;
            best = best || {}; if (!best[key] || d < best[key].d) best[key] = { d, a, c };
          }
        })));
        Object.values(best || {}).forEach((g2) => {
          const v1 = Math.min(g2.a[v], g2.c[v]), v2 = Math.max(g2.a[v], g2.c[v]), st2 = 12.5;
          let prev = null;
          for (let vv = v1; vv <= v2 + 1e-6; vv += st2) {
            const w2 = Math.min(vv, v2), hs = hitAt(w2);
            if (hs == null) { prev = null; continue; }
            const cur = [w2, hs];
            if (prev) { const sl = (cur[1] - prev[1]) / M(cur[0] - prev[0]), kz = Math.min(3, Math.sqrt(1 + sl * sl)); quad(pos, [prev[0], prev[1] - off * kz, prev[1] - off * kz - M(hh) * kz], [cur[0], cur[1] - off * kz, cur[1] - off * kz - M(hh) * kz]); }
            prev = cur;
          }
          nAlong++;
        });
        if (pos.length) {
          const g3 = new T.BufferGeometry();
          g3.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
          const m = new T.Mesh(g3, wood);
          m.userData.statyb = { kind: 'rafter', name: 'Gegnės ' + R0.sec.name, cross: nCross, along: nAlong }; m.renderOrder = 7;
          S.grp.add(m);
          count.rafter = nCross + nAlong;
          S.rafters = { sec: R0.sec.name, step: stp, cross: nCross, along: nAlong };
        }
      }
    }
    S.info = { axis: ax, U0, count, meshes: S.grp.children.length, rafters: S.rafters || null };
    this.dirty = true;
  };

  /** Pjūvio plokštuma medžiagoms (tik pastato ir aplinkos – this.root; dangus, šviesos ir pjūvio sluoksniai nepjaunami). */
  P._statybClip = function () {
    const S = state(this);
    if (!S.cut) {
      if (S.clip.size) { for (const [m, o] of S.clip) { m.clippingPlanes = o.c; m.clipShadows = o.s; m.needsUpdate = true; } S.clip.clear(); this.dirty = true; }
      return;
    }
    const ax = S.axis === 'y' ? 'y' : 'x', u0 = M(S.U0 || 0), s = S.side >= 0 ? 1 : -1;
    // paliekama pusė, kurioje NĖRA kameros: s = +1 – kamera didesnių koordinačių pusėje → paliekama coord ≤ u0
    S.plane.normal.set(ax === 'x' ? -s : 0, 0, ax === 'y' ? -s : 0);
    S.plane.constant = s * u0;
    this.renderer.localClippingEnabled = true;
    this.root.traverse((o) => {
      if (!o.material) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        if (!m) return;
        const cp = m.clippingPlanes;
        if (cp && cp.includes(S.plane)) return;
        if (!S.clip.has(m)) S.clip.set(m, { c: cp || null, s: !!m.clipShadows });
        // statybų animacijos (g-statyba.js) „kilimo“ plokštuma paliekama – pjūvio plokštuma pridedama šalia
        m.clippingPlanes = cp && cp.length ? cp.concat([S.plane]) : [S.plane]; m.clipShadows = true; m.needsUpdate = true;
      });
    });
    this.dirty = true;
  };
  const camSide = (v, S) => { const c = v.cam && v.cam.position; if (!c) return 1; return (S.axis === 'y' ? c.z : c.x) >= M(S.U0 || 0) ? 1 : -1; };

  P.statybState = function () { const S = state(this); return { only: S.only, cut: S.cut, axis: S.axis, pos: S.pos, side: S.side, kind: S.kind, info: S.info }; };
  function outer() {
    if (P._statybOuter) return;
    P._statybOuter = true;
    const uv = P._updateVisibility;
    P._updateVisibility = function () {
      uv.apply(this, arguments);
      const S = this._statyb;
      if (S && S.cut && this.bAnim && this.mode !== 'walk') this._statybClip(); // animacija ką tik perrašė savo medžiagų plokštumas
      if (S && typeof S.after === 'function') { try { S.after(this); } catch (e) { if (N.reportError) N.reportError('statyb.eiga.3d', e); } }
    };
  }
  P.statybSet = function (o = {}) {
    const S = state(this);
    outer();
    if (!isBuilder(this.p) && (o.only || o.cut)) return this.statybState(); // paprastoje versijoje – nieko
    if (o.only != null) S.only = !!o.only;
    if (o.cut != null) S.cut = !!o.cut;
    if (o.axis === 'x' || o.axis === 'y') S.axis = o.axis;
    if (o.pos != null && isFinite(+o.pos)) S.pos = Math.min(1, Math.max(0, +o.pos));
    if (o.kind && N.Statyb && N.Statyb.KINDS[o.kind]) S.kind = o.kind;
    if (o.open != null) S.open = !!o.open; else if (o.only || o.cut) S.open = true;
    if (S.cut && this.mode === 'walk') S.cut = false; // vaikštant pjūvis nerodomas
    this._statybBuild();
    if (S.cut) S.side = camSide(this, S);
    this._statybClip();
    this._updateVisibility();
    this._statybUI();
    const btn = document.getElementById('v3statyb');
    if (btn) { btn.classList.toggle('on', S.only || S.cut); btn.setAttribute('aria-pressed', String(S.only || S.cut)); }
    this.dirty = true;
    return this.statybState();
  };

  /* ---------- Skydelis 3D lange ---------- */
  P._statybUI = function () {
    const S = state(this), host = this.el && this.el.closest ? this.el.closest('#v3') || document.getElementById('v3') : document.getElementById('v3');
    if (!host) return;
    let pop = host.querySelector('.v3statyb');
    if (!S.open || !isBuilder(this.p)) { if (pop) pop.remove(); return; }
    if (!pop) {
      pop = document.createElement('div');
      pop.className = 'v3statyb builder-only';
      host.appendChild(pop);
      pop.addEventListener('click', (e) => {
        const b = e.target.closest('[data-sp]');
        if (!b || b.tagName === 'INPUT') return;
        const k = b.dataset.sp;
        if (k === 'close') { S.open = false; return this._statybUI(); }
        if (k === 'ax') return this.statybSet({ axis: b.dataset.v });
        if (k === 'kind') return this.statybSet({ kind: b.dataset.v });
        if (k === 'edit' && N.Statyb && N.Statyb.open) return N.Statyb.open(N.App, S.kind);
        if (k === 'eiga' && N.Statyb && N.Statyb.eiga) { S.open = false; this._statybUI(); return N.Statyb.eiga.open(N.App); }
      });
      pop.addEventListener('change', (e) => { const b = e.target.closest('input[data-sp]'); if (!b) return; if (b.dataset.sp === 'only') this.statybSet({ only: b.checked }); if (b.dataset.sp === 'cut') this.statybSet({ cut: b.checked }); });
      pop.addEventListener('input', (e) => { const b = e.target.closest('input[data-sp="pos"]'); if (b) this.statybSet({ pos: +b.value / 100 }); });
    }
    const St = N.Statyb, kinds = St ? (St.kindsOf && this.p ? St.kindsOf(this.p) : St.ORDER) : [];
    let h = `<div class="v3st-h"><b>Konstrukcija</b><button type="button" class="v3st-x" data-sp="close" title="Uždaryti" aria-label="Uždaryti">×</button></div>
      <label class="v3st-c"><input type="checkbox" data-sp="only"${S.only ? ' checked' : ''}> Tik konstrukcija <span>(be baldų, apdailos ir aplinkos)</span></label>
      <label class="v3st-c"><input type="checkbox" data-sp="cut"${S.cut ? ' checked' : ''}> Pjūvis su sluoksniais</label>`;
    if (S.cut) {
      h += `<div class="v3st-r"><button type="button" class="chip${S.axis === 'x' ? ' on' : ''}" data-sp="ax" data-v="x" aria-pressed="${S.axis === 'x'}">Skersinis</button><button type="button" class="chip${S.axis === 'y' ? ' on' : ''}" data-sp="ax" data-v="y" aria-pressed="${S.axis === 'y'}">Išilginis</button></div>
        <label class="v3st-s">Pjūvio vieta<input type="range" min="3" max="97" step="1" value="${Math.round(S.pos * 100)}" data-sp="pos" aria-label="Pjūvio vieta"></label>
        <p class="v3st-m">Sukite kamerą – nupjaunama arčiau jūsų esanti namo pusė.</p>`;
    }
    if (St && this.p) {
      const g = St.get(this.p, S.kind), c = St.calcP(this.p, g.layers, S.kind);
      h += `<div class="v3st-r">${kinds.map((k) => `<button type="button" class="chip${k === S.kind ? ' on' : ''}" data-sp="kind" data-v="${k}" aria-pressed="${k === S.kind}">${esc({ wall: 'Siena', roof: 'Stogas', floor: 'Grindys', slab: 'Perdanga', found: 'Pamatai', base: 'Rūsio siena' }[k])}</button>`).join('')}</div>
        <ol class="v3st-l">${c.rows.filter((r) => r.t > 0).map((r) => `<li><i style="background:${r.col}"></i><span>${esc(r.name)}</span><b>${fn(r.t, r.t % 1 ? 1 : 0)} mm</b></li>`).join('')}</ol>
        ${S.kind === 'roof' && S.rafters ? `<div class="v3st-m" data-sp-raf><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:#b8834a;border:1px solid rgba(0,0,0,.3);vertical-align:-1px"></i> Gegnės ${esc(S.rafters.sec)} mm kas ${S.rafters.step} cm (pjūvyje: ${S.rafters.cross} skerspjūviai, ${S.rafters.along} išilgai)</div>` : ''}<div class="v3st-u">U = <b>${fn(c.U, 3)}</b> W/(m²·K) · ${fn(c.t / 10, 1)} cm <button type="button" class="lnk" data-sp="edit">Keisti sluoksnius</button></div>`;
    }
    if (St && St.eiga) h += '<button type="button" class="btn" data-sp="eiga" title="3D namas statomas etapais pagal grafiką: sluoksniai pjūvyje, savaitės medžiagos, brigada ir kaina iki šiol">Statybos eiga 3D</button>';
    pop.innerHTML = h;
    if (N.Statyb && N.Statyb.trDom) N.Statyb.trDom(pop);
  };

  /* ---------- Apgaubiami e-view.js metodai ---------- */
  const _rebuild = P.rebuild;
  P.rebuild = function () {
    const S = state(this);
    if (S.clip.size) { for (const [m, o] of S.clip) { m.clippingPlanes = o.c; m.clipShadows = o.s; m.needsUpdate = true; } S.clip.clear(); }
    _rebuild.apply(this, arguments);
    if ((S.only || S.cut) && !isBuilder(this.p)) { S.only = false; S.cut = false; S.open = false; }
    if (S.cut) { this._statybBuild(); this._statybClip(); } else if (S.grp) S.grp.visible = false;
    if (S.only) this._updateVisibility();
    if (S.open) this._statybUI();
  };
  const _vis = P._updateVisibility;
  P._updateVisibility = function () {
    _vis.apply(this, arguments);
    const S = this._statyb;
    if (!S) return;
    if (S.only) for (const o of this.root.children) if (o.visible && !isStruct(o.userData)) o.visible = false;
    if (S.grp) S.grp.visible = S.cut && this.mode !== 'walk';
  };
  const _tick = P._tick;
  P._tick = function () {
    const S = this._statyb;
    if (S && S.cut && this.mode !== 'walk') {
      const s = camSide(this, S);
      if (s !== S.side) { S.side = s; this._statybClip(); }
      if ((S._n = (S._n || 0) + 1) % 45 === 0) this._statybClip(); // vėliau atsiradusios medžiagos (PBR, LOD) – irgi pjaunamos
    }
    return _tick.apply(this, arguments);
  };

  /* ---------- Mygtukas 3D juostoje (tik statybininko versijoje) ir stiliai ---------- */
  const css = `.v3statyb{position:absolute;right:8px;top:52px;z-index:3;width:270px;max-height:calc(100% - 64px);overflow:auto;display:flex;flex-direction:column;gap:7px;padding:10px;background:var(--card);color:var(--ink);border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.18);font-size:12.5px}
.v3st-h{display:flex;align-items:center;justify-content:space-between}.v3st-x{border:0;background:none;font-size:20px;line-height:1;cursor:pointer;color:var(--mut);padding:0 4px}
.v3st-c{display:flex;align-items:center;gap:6px;cursor:pointer;flex-wrap:wrap}.v3st-c span{color:var(--mut);font-size:11.5px}
.v3st-r{display:flex;flex-wrap:wrap;gap:4px}.v3statyb .chip{min-height:28px;padding:0 9px;font-size:12px;cursor:pointer;color:var(--ink)}.v3statyb .chip.on{border-color:var(--acc);background:var(--soft)}
.v3st-s{display:flex;flex-direction:column;gap:2px}.v3st-s input{width:100%}.v3st-m{margin:0;color:var(--mut);font-size:11.5px}
.v3st-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}.v3st-l li{display:flex;align-items:center;gap:6px}.v3st-l i{flex:none;width:14px;height:14px;border-radius:3px;border:1px solid rgba(0,0,0,.3)}.v3st-l span{flex:1;min-width:0}.v3st-l b{font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}
.v3st-u{border-top:1px solid var(--line);padding-top:6px}.v3statyb .lnk{border:0;background:none;color:var(--acc);cursor:pointer;padding:0;font:inherit;text-decoration:underline}`;
  const addBtn = () => {
    if (!document.getElementById('v3statyb-css')) { const st = document.createElement('style'); st.id = 'v3statyb-css'; st.textContent = css; document.head.appendChild(st); }
    const bar = document.querySelector('#v3 .v3bar');
    if (!bar || document.getElementById('v3statyb')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'v3statyb'; b.className = 'vb builder-only'; b.setAttribute('aria-pressed', 'false');
    b.title = 'Konstrukcija: 3D pjūvis su sluoksniais ir režimas „Tik konstrukcija“';
    b.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20V9l8-5 8 5v11"/><path d="M4 13h16M4 17h16M9 9v11M15 9v11"/></svg><span>Konstrukcija</span>';
    b.addEventListener('click', () => { const v = N.App && N.App.v3; if (!v) return; const S = state(v); v.statybSet({ open: !S.open }); });
    const fit = document.getElementById('v3fit');
    if (N.Statyb && N.Statyb.trDom) N.Statyb.trDom(b);
    bar.insertBefore(b, fit || null);
    // perjungus į paprastą versiją – režimai išjungiami (projektas nekeičiamas)
    new MutationObserver(() => { const v = N.App && N.App.v3, S = v && v._statyb; if (S && (S.only || S.cut || S.open) && document.body.classList.contains('v-simple')) { S.open = false; v.statybSet({ only: false, cut: false, open: false }); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addBtn); else addBtn();
})();
