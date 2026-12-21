/* ================= G2: sklypo aplinka 3D – gatvė, vartai, įvažiavimas, takas, kaimynai, horizontas (agentas L) =================
 * Atskiras failas (savas IIFE): po kiekvieno N.View3D.rebuild prideda aplinką už sklypo ribos ir sklypo jungtis:
 *  – gatvė su šaligatviu, bordiūrais, ženklinimu ir šviestuvais (kraštinė – N.Terrain.streetFrame: p.site.street arba arčiausiai vartų);
 *  – vartų varčios tvoros tarpe ir nuovaža per šaligatvį (nuleistas bordiūras);
 *  – įvažiavimo jungtis nuo įvažiavimo zonos iki vartų ir takas nuo lauko durų iki vartų (automatiškai; praleidžia jau esančias dangas);
 *  – kaimynų tūriai (paprasti, vienas tinklas vienai medžiagai; langai tik arti), horizonte – kalvų žiedas, miško juosta (vienas InstancedMesh).
 * Išjungti: p.site.env === false (tik šis sluoksnis). Aukščiai – N.Terrain.ground (už sklypo – tęsinys). Visi plokšti paviršiai su polygonOffset,
 * skirtingais aukščiais (kad nemirgėtų). c-roof.js gatvė / kaimynai (p.site.street / p.site.neighbors) pakeičiami šiais, kad nedubliuotųsi. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype, _rebuild = P.rebuild;
  const G = N.G, M = (cm) => cm / 100, UP = [0, 1, 0];
  const ground = (p, x, y) => { try { const g = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, x, y) : -45; return isFinite(g) ? g : -45; } catch (e) { return -45; } };
  const PM = new Map();
  /** Paprasta medžiaga (talpykloje); o.off – polygonOffset (plokštiems ženklinimams). */
  const plain = (col, o) => {
    const k = col + JSON.stringify(o || {});
    if (!PM.has(k)) {
      const oo = Object.assign({}, o || {}), off = oo.off; delete oo.off;
      const m = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(col), roughness: 0.85, metalness: 0 }, oo));
      if (off) { m.polygonOffset = true; m.polygonOffsetFactor = off[0]; m.polygonOffsetUnits = off[1]; }
      m.userData.cached = true; PM.set(k, m);
    }
    return PM.get(k);
  };
  /** Medžiaga su tekstūra iš a-core.js (procedūrinė / PBR rinkinys), plokščiems paviršiams – su polygonOffset. */
  const tm = (m, overlay, fb) => { try { return N._matOf ? N._matOf(m, { overlay: !!overlay }) : plain(fb || m.color || '#888'); } catch (e) { return plain(fb || m.color || '#888'); } };
  const MT = {
    asphalt: () => tm({ tex: 'concrete', color: '#3e4044', id: 'env-asphalt' }, true, '#3e4044'),
    walk: () => tm({ tex: 'paving', color: '#a8a59e', id: 'env-walk' }, true, '#a8a59e'),
    path: () => tm({ tex: 'paving', color: '#b7ae9f', id: 'env-path' }, true, '#b7ae9f'),
    apron: () => tm({ tex: 'paving', color: '#6f6c68', id: 'env-apron' }, true, '#6f6c68'),
    kerb: () => tm({ tex: 'concrete', color: '#b9b6ae', id: 'env-kerb' }, false, '#b9b6ae'),
    mark: () => plain('#f1efe6', { roughness: 0.6, off: [-3, -6] }),
    markY: () => plain('#d9b23a', { roughness: 0.6, off: [-3, -6] }),
    verge: () => tm({ tex: 'grass', color: '#7b9a58', id: 'env-verge' }, true, '#7b9a58')
  };
  let _hm = null, _tm = null;
  const HILLM = () => _hm || (_hm = Object.assign(new T.MeshLambertMaterial({ vertexColors: true }), { userData: { cached: true } }));
  const TREEM = () => _tm || (_tm = Object.assign(new T.MeshLambertMaterial({ color: '#ffffff' }), { userData: { cached: true } }));
  /* ---------- geometrijos kaupiklis ---------- */
  function Acc() { this.pos = []; this.nor = []; this.uv = []; this.idx = []; }
  Acc.prototype.quad = function (a, b, c, d, n) {
    const o = this.pos.length / 3;
    [a, b, c, d].forEach((v) => { this.pos.push(v[0], v[1], v[2]); this.uv.push(v[3], v[4]); this.nor.push(n[0], n[1], n[2]); });
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0) this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); else this.idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
  };
  Acc.prototype.tri = function (a, b, c, n) {
    const o = this.pos.length / 3;
    [a, b, c].forEach((v) => { this.pos.push(v[0], v[1], v[2]); this.uv.push(v[3], v[4]); this.nor.push(n[0], n[1], n[2]); });
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0) this.idx.push(o, o + 1, o + 2); else this.idx.push(o, o + 2, o + 1);
  };
  Acc.prototype.mesh = function (mat, ud) {
    if (!this.idx.length) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.uv), 2));
    g.setIndex(this.pos.length / 3 > 65000 ? new T.Uint32BufferAttribute(this.idx, 1) : new T.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    const m = new T.Mesh(g, mat);
    Object.assign(m.userData, { disposable: true, stage: 'ground' }, ud || {});
    return m;
  };
  /** Dėžė rėme (a, u, nn): s0..s1 išilgai u, o0..o1 skersai nn (cm), y0..y1 (m). */
  function obox(acc, a, u, nn, s0, s1, o0, o1, y0, y1, top) {
    const Pp = (s, o, y) => [M(a[0] + u[0] * s + nn[0] * o), y, M(a[1] + u[1] * s + nn[1] * o)];
    const q = (p0, p1, p2, p3, n, uv) => acc.quad(p0.concat(uv[0]), p1.concat(uv[1]), p2.concat(uv[2]), p3.concat(uv[3]), n);
    const nU = [u[0], 0, u[1]], nN = [nn[0], 0, nn[1]];
    const L = (s1 - s0) / 100, W = (o1 - o0) / 100, H = y1 - y0;
    q(Pp(s0, o1, y0), Pp(s1, o1, y0), Pp(s1, o1, y1), Pp(s0, o1, y1), nN, [[0, 0], [L, 0], [L, H], [0, H]]);
    q(Pp(s0, o0, y0), Pp(s1, o0, y0), Pp(s1, o0, y1), Pp(s0, o0, y1), [-nN[0], 0, -nN[2]], [[0, 0], [L, 0], [L, H], [0, H]]);
    q(Pp(s1, o0, y0), Pp(s1, o1, y0), Pp(s1, o1, y1), Pp(s1, o0, y1), nU, [[0, 0], [W, 0], [W, H], [0, H]]);
    q(Pp(s0, o0, y0), Pp(s0, o1, y0), Pp(s0, o1, y1), Pp(s0, o0, y1), [-nU[0], 0, -nU[2]], [[0, 0], [W, 0], [W, H], [0, H]]);
    if (top !== false) q(Pp(s0, o0, y1), Pp(s1, o0, y1), Pp(s1, o1, y1), Pp(s0, o1, y1), UP, [[0, 0], [L, 0], [L, W], [0, W]]);
  }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hash2 = (x, y) => { let h = (Math.imul(Math.round(x) | 0, 374761393) + Math.imul(Math.round(y) | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
  const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 7, y * 2.1 - 3) * 0.3 + vnoise(x * 4.3 - 5, y * 4.3 + 11) * 0.15;

  /* ---------- kontekstas ---------- */
  function ctxOf(view) {
    const p = view.p, F = N.Terrain.streetFrame(p);
    if (!F) return null;
    const poly = N.sitePolygon(p);
    // sklypo ribos rėme (t išilgai gatvės, d – į sklypo vidų neigiamas)
    let tmin = 1e9, tmax = -1e9, dmin = 0;
    poly.forEach((q) => { const t = (q[0] - F.o[0]) * F.u[0] + (q[1] - F.o[1]) * F.u[1], d = (q[0] - F.o[0]) * F.n[0] + (q[1] - F.o[1]) * F.n[1]; tmin = Math.min(tmin, t); tmax = Math.max(tmax, t); dmin = Math.min(dmin, d); });
    const S = N.Terrain.siteOf(p);
    const D = N.Core && N.Core.site ? N.Core.site.derive(p) : null;
    return { view, p, F, poly, tmin, tmax, depth: -dmin, S, D, keep: [], at: (t, d) => [F.o[0] + F.u[0] * t + F.n[0] * d, F.o[1] + F.u[1] * t + F.n[1] * d], R: [] };
  }
  const add = (c, mesh) => { if (mesh) { c.view.root.add(mesh); c.R.push(mesh); } return mesh; };
  /** Juosta rėme: t0..t1 išilgai gatvės, d0..d1 nuo sklypo ribos į išorę, aukštis = reljefas + lift (cm). */
  function fstrip(c, acc, t0, t1, d0, d1, lift, step, uvOff) {
    const { p, at } = c;
    for (let t = t0; t < t1 - 0.01; t += step) {
      const tb = Math.min(t1, t + step);
      const V = (tt, d) => { const q = at(tt, d); return [M(q[0]), M(ground(p, q[0], q[1]) + lift), M(q[1]), (tt + (uvOff || 0)) / 100, d / 100]; };
      acc.quad(V(t, d0), V(tb, d0), V(tb, d1), V(t, d1), UP);
    }
  }
  /** Stačias paviršius rėme (bordiūro briauna): d pastovus, nuo lift0 iki lift1 (cm); nrm = +1 į išorę, −1 į sklypą. */
  function fwall(c, acc, t0, t1, d, lift0, lift1, nrm, step) {
    const { p, at, F } = c;
    const n3 = [F.n[0] * nrm, 0, F.n[1] * nrm];
    for (let t = t0; t < t1 - 0.01; t += step) {
      const tb = Math.min(t1, t + step), qa = at(t, d), qb = at(tb, d), ga = ground(p, qa[0], qa[1]), gb = ground(p, qb[0], qb[1]);
      acc.quad([M(qa[0]), M(ga + lift0), M(qa[1]), t / 100, 0], [M(qb[0]), M(gb + lift0), M(qb[1]), tb / 100, 0], [M(qb[0]), M(gb + lift1), M(qb[1]), tb / 100, (lift1 - lift0) / 100], [M(qa[0]), M(ga + lift1), M(qa[1]), t / 100, (lift1 - lift0) / 100], n3);
    }
  }
  const keepQuad = (c, t0, t1, d0, d1, pad) => c.keep.push({ pts: [c.at(t0, d0), c.at(t1, d0), c.at(t1, d1), c.at(t0, d1)], pad: pad == null ? 20 : pad });
  /** Segmentų sąrašas intervalams [a,b] be skylių: iš intervalų atimami „skylių“ intervalai. */
  const minus = (a, b, holes) => { let out = [[a, b]]; holes.forEach(([h0, h1]) => { const nx = []; out.forEach(([x0, x1]) => { if (h1 <= x0 || h0 >= x1) nx.push([x0, x1]); else { if (h0 > x0) nx.push([x0, h0]); if (h1 < x1) nx.push([h1, x1]); } }); out = nx; }); return out; };

  /* ---------- 1. gatvė ---------- */
  function buildStreet(c) {
    const { F, p, S } = c, ST = 300;
    // gatvė iki žolės kvadrato krašto (20 km nuo sklypo): rėmo t ribos iš žolės kvadrato kampų
    const gx0 = S.x - 19800, gx1 = S.x + S.w + 19800, gy0 = S.y - 19800, gy1 = S.y + S.d + 19800;
    const ts = [[gx0, gy0], [gx1, gy0], [gx1, gy1], [gx0, gy1]].map((q) => (q[0] - F.o[0]) * F.u[0] + (q[1] - F.o[1]) * F.u[1]);
    const T0 = Math.min(...ts), T1 = Math.max(...ts);
    const apW = 420, ap = c.F.gateOk ? [[F.tg - apW / 2, F.tg + apW / 2]] : [];
    const w0 = 30, w1 = 230, k0 = 230, k1 = 245, r0 = 245, r1 = 925, k2 = 925, k3 = 940, w2 = 940, w3 = 1140;
    const aW = new Acc(), aA = new Acc(), aK = new Acc(), aV = new Acc(), aM = new Acc(), aY = new Acc(), aR = new Acc();
    // šaligatvis ir bordiūras – su pertrauka nuovažoje
    minus(T0, T1, ap).forEach(([a, b]) => { fstrip(c, aW, a, b, w0, w1, 10, ST); fstrip(c, aK, a, b, k0, k1, 13, ST); fwall(c, aK, a, b, k0 + 0.01, 2, 13, -1, ST); fwall(c, aK, a, b, k1, 2, 13, 1, ST); fwall(c, aK, a, b, w0, 0, 10, -1, ST); });
    // nuovaža: plokščia per šaligatvį, nuolydis į važiuojamąją dalį
    ap.forEach(([a, b]) => {
      fstrip(c, aA, a, b, 0, w1, 10.5, 100);
      const { at } = c;
      for (let t = a; t < b - 0.01; t += 100) {
        const tb = Math.min(b, t + 100);
        const V = (tt, d, l) => { const q = at(tt, d); return [M(q[0]), M(ground(p, q[0], q[1]) + l), M(q[1]), tt / 100, d / 100]; };
        aA.quad(V(t, w1, 10.5), V(tb, w1, 10.5), V(tb, 262, 3), V(t, 262, 3), UP);
      }
      fwall(c, aK, a - 1, a, 0, 0, 10, 1, 1); // šoninės briaunos užpildomos šaligatvio galu
    });
    // šonai prie nuovažos (šaligatvio šoninės briaunos)
    ap.forEach(([a, b]) => [a, b].forEach((tt, i) => { const q0 = c.at(tt, w0), q1 = c.at(tt, w1), s = i ? 1 : -1, n3 = [c.F.u[0] * s, 0, c.F.u[1] * s], g0 = ground(p, q0[0], q0[1]), g1 = ground(p, q1[0], q1[1]); aK.quad([M(q0[0]), M(g0), M(q0[1]), 0, 0], [M(q1[0]), M(g1), M(q1[1]), 2, 0], [M(q1[0]), M(g1 + 10), M(q1[1]), 2, 0.1], [M(q0[0]), M(g0 + 10), M(q0[1]), 0, 0.1], n3); }));
    // važiuojamoji dalis
    fstrip(c, aR, T0, T1, r0, r1, 2, ST);
    // ženklinimas: ašinė punktyrinė, kraštinės
    for (let t = T0; t < T1; t += 800) fstrip(c, aM, t, t + 400, 585 - 6, 585 + 6, 3.2, 400);
    fstrip(c, aM, T0, T1, r0 + 25, r0 + 37, 3.2, ST); fstrip(c, aM, T0, T1, r1 - 37, r1 - 25, 3.2, ST);
    // priešingas šaligatvis ir bordiūras, vejos juosta
    fstrip(c, aK, T0, T1, k2, k3, 13, ST); fwall(c, aK, T0, T1, k2, 2, 13, -1, ST); fwall(c, aK, T0, T1, k3, 0, 13, 1, ST);
    fstrip(c, aW, T0, T1, w2, w3, 10, ST);
    fwall(c, aK, T0, T1, w3, 0, 10, 1, ST);
    // viduriniai nulenktieji bordiūrai uždengia tarpą tarp važiuojamosios ir bordiūro (tarpų nėra – bordiūras nuo 2 cm)
    add(c, aW.mesh(MT.walk(), { part: 'env-street' })); add(c, aK.mesh(MT.kerb(), { part: 'env-street' }));
    add(c, aA.mesh(MT.apron(), { part: 'env-street' })); add(c, aR.mesh(MT.asphalt(), { part: 'env-street' }));
    const mk = add(c, aM.mesh(MT.mark(), { part: 'env-street' })); if (mk) mk.renderOrder = 1;
    c.streetD = [w0, w3];
    // šviestuvai: stulpas + lenta, vienas InstancedMesh
    const lamps = [];
    for (let t = T0 + 600; t < T1 - 600; t += 3600) { const q = c.at(t, 218), g = ground(p, q[0], q[1]); lamps.push([q, g]); }
    if (lamps.length) {
      const pole = new T.CylinderGeometry(0.06, 0.08, 6.2, 6); pole.translate(0, 3.1, 0);
      const arm = new T.BoxGeometry(1.5, 0.08, 0.1); arm.translate(F.n[0] * 0 + 0.7, 6.2, 0);
      const head = new T.BoxGeometry(0.55, 0.12, 0.3); head.translate(1.35, 6.14, 0);
      const geos = [pole, arm, head].map((g) => g.toNonIndexed());
      const gm = mergeGeos(geos);
      const im = new T.InstancedMesh(gm, plain('#4c5157', { roughness: 0.5, metalness: 0.6 }), lamps.length);
      const m4 = new T.Matrix4(), qq = new T.Quaternion(), up = new T.Vector3(0, 1, 0), sc = new T.Vector3(1, 1, 1), ps = new T.Vector3();
      lamps.forEach(([q, g], i) => { qq.setFromAxisAngle(up, Math.atan2(-F.n[1], -F.n[0])); /* svirtis į +x → į sklypą */ ps.set(M(q[0]), M(g), M(q[1])); m4.compose(ps, qq, sc); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.receiveShadow = false;
      Object.assign(im.userData, { disposable: true, stage: 'ground', part: 'env-lamps' });
      c.view.root.add(im); c.R.push(im); c.lamps = lamps.length;
    }
    // žolės šoninė juosta po šaligatviu: pastumiama (fiksuota) – c-roof.js žemė po šaligatviu jau yra
    c.keep.push({ pts: [c.at(T0, -2), c.at(T1, -2), c.at(T1, 2000), c.at(T0, 2000)], pad: 0 });
  }
  function mergeGeos(list) {
    const pos = [], nor = [], uv = [];
    list.forEach((g) => { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2))); });
    const o = new T.BufferGeometry();
    o.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); o.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); o.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    return o;
  }

  /* ---------- 2. vartai ---------- */
  function buildGate(c) {
    const { p, F } = c, s = p.site || {};
    if (!F.gateOk) return;
    const FN = (N.FENCES || {})[s.fence];
    if (!FN || !FN.style) return;
    const fh = s.fenceH ? M(s.fenceH) : 1.5, hh = Math.max(1.2, fh * 0.96), col = FN.color || '#4a4d52';
    const aF = new Acc(), a = c.at(0, 0), u = F.u, nn = F.n;
    const t0 = F.tg - 218, t1 = F.tg + 218, gy = (t) => { const q = c.at(t, 0); return M(ground(p, q[0], q[1])); };
    const base = c.at(0, 0), A = [base[0], base[1]];
    [[t0, F.tg - 3], [F.tg + 3, t1]].forEach(([s0, s1]) => {
      const y0 = Math.min(gy(s0), gy(s1)) + 0.12, y1 = y0 + hh - 0.12;
      const rel = (s) => s;
      // rėmas
      obox(aF, c.at(0, 0), u, nn, s0, s1, -3, 3, y0, y0 + 0.06);
      obox(aF, c.at(0, 0), u, nn, s0, s1, -3, 3, y1 - 0.06, y1);
      obox(aF, c.at(0, 0), u, nn, s0, s0 + 5, -3, 3, y0, y1);
      obox(aF, c.at(0, 0), u, nn, s1 - 5, s1, -3, 3, y0, y1);
      obox(aF, c.at(0, 0), u, nn, s0, s1, -2.5, 2.5, y0 + (y1 - y0) * 0.45, y0 + (y1 - y0) * 0.45 + 0.05);
      // lentos
      const n = Math.max(3, Math.round((s1 - s0) / 14));
      for (let k = 0; k <= n; k++) { const sc = s0 + 8 + ((s1 - s0 - 16) * k) / n; obox(aF, c.at(0, 0), u, nn, sc - 2.5, sc + 2.5, -2, 2, y0 + 0.06, y1 - 0.06); }
    });
    // varčių stulpai ir antdėklai ant stulpų jau yra c-roof.js (tvora); pridedamas tik užraktas
    const m = add(c, aF.mesh(plain(col, { roughness: 0.45, metalness: 0.5 }), { part: 'env-gate' }));
    if (m) { m.castShadow = true; m.receiveShadow = true; }
    c.keep.push({ pts: [c.at(t0, -10), c.at(t1, -10), c.at(t1, 40), c.at(t0, 40)], pad: 20 });
  }

  /* ---------- 3. takai (įvažiavimo jungtis ir takas iki durų) ---------- */
  function blockedTest(c) {
    const { p, D } = c;
    const outs = (p.rooms || []).filter((r) => N.isOutdoor && N.isOutdoor(r) && r.type !== 'lawn' && (r.level || 0) === 0 && r.pts && r.pts.length >= 3).map((r) => ({ pts: r.pts, b: G.bbox(r.pts) }));
    const hs = (N.levelPolys ? N.levelPolys(p, 0) : []).map((q) => ({ pts: q, b: G.bbox(q) }));
    const lines = [];
    ((D && D.objs) || []).forEach((o) => {
      if (['paving', 'deck', 'pool', 'pond', 'bed', 'wall'].includes(o.kind) && o.geom && o.geom.pts && o.geom.pts.length >= 3) outs.push({ pts: o.geom.pts, b: G.bbox(o.geom.pts) });
      else if ((o.kind === 'path' || o.kind === 'ramp') && o.geom && o.geom.pts && o.geom.pts.length >= 2) lines.push({ pts: o.geom.pts, w: ((o.cfg || {}).w || 120) / 2 + 20 });
    });
    const inB = (b, q, pad) => q[0] >= b.x0 - pad && q[0] <= b.x1 + pad && q[1] >= b.y0 - pad && q[1] <= b.y1 + pad;
    const near = (pts, q, r) => { for (let i = 0; i < pts.length - 1; i++) if (G.proj(pts[i], pts[i + 1], q).d < r) return true; return false; };
    return (q) => outs.some((o) => inB(o.b, q, 25) && (G.inPoly(q, o.pts) || near(o.pts.concat([o.pts[0]]), q, 25))) || hs.some((o) => inB(o.b, q, 30) && (G.inPoly(q, o.pts) || near(o.pts.concat([o.pts[0]]), q, 30))) || lines.some((l) => near(l.pts, q, l.w));
  }
  /** Juosta palei laužtę (plano taškai): plotis w, aukštis = reljefas + lift (cm); dalys, kurių vidurys užblokuotas, praleidžiamos. */
  function pathStrip(c, acc, pts, w, lift, blocked, pad) {
    const { p } = c;
    // sutankinti kas ~40 cm
    const S = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 40)); for (let k = 0; k < n; k++) S.push([[a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n]]); }
    let len = 0, used = 0;
    S.forEach(([a, b]) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [-u[1], u[0]], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const t0 = len; len += L;
      if (blocked && blocked(mid)) return;
      const ov = 1.5; // persidengimas siūlėms
      const A0 = [a[0] - u[0] * ov, a[1] - u[1] * ov], B0 = [b[0] + u[0] * ov, b[1] + u[1] * ov];
      const V = (q, o, tt) => { const x = q[0] + nn[0] * o, y = q[1] + nn[1] * o; return [M(x), M(ground(p, x, y) + lift), M(y), (tt + t0) / 100, o / 100]; };
      acc.quad(V(A0, -w / 2, -ov), V(B0, -w / 2, L + ov), V(B0, w / 2, L + ov), V(A0, w / 2, -ov), UP);
      c.keep.push({ pts: [[a[0] - nn[0] * w / 2, a[1] - nn[1] * w / 2], [b[0] - nn[0] * w / 2, b[1] - nn[1] * w / 2], [b[0] + nn[0] * w / 2, b[1] + nn[1] * w / 2], [a[0] + nn[0] * w / 2, a[1] + nn[1] * w / 2]], pad: pad == null ? 12 : pad });
      used++;
    });
    return used;
  }
  function buildPaths(c) {
    const { p, F } = c, s = p.site || {};
    if (s.autoPaths === false || !F.gateOk) return;
    const blocked = blockedTest(c), aP = new Acc(), aD = new Acc();
    let cnt = 0;
    // a) įvažiavimo zona → vartai
    const drv = (p.rooms || []).find((r) => r.type === 'driveway' && (r.level || 0) === 0 && r.pts && r.pts.length >= 3);
    const gate = F.gate;
    if (drv && !G.inPoly(gate, drv.pts)) {
      let best = null;
      for (let i = 0; i < drv.pts.length; i++) { const pr = G.proj(drv.pts[i], drv.pts[(i + 1) % drv.pts.length], gate); if (!best || pr.d < best.d) best = { d: pr.d, q: pr.q }; }
      if (best && best.d > 8 && best.d < 4000) {
        const dx = best.q[0] - gate[0], dy = best.q[1] - gate[1], L = Math.hypot(dx, dy);
        const q1 = [best.q[0] - (best.q[0] - gate[0]) / L * 6, best.q[1] - (best.q[1] - gate[1]) / L * 6];
        cnt += pathStrip(c, aD, [q1, [gate[0] - F.n[0] * 0, gate[1] - F.n[1] * 0]], 380, 3, blocked, 25);
      }
    }
    // b) lauko durys → vartai
    const E = N.Terrain.entranceInfo ? N.Terrain.entranceInfo(p) : null;
    if (E && E.n[0] * F.n[0] + E.n[1] * F.n[1] > -0.3) {
      const t = ((E.wall && E.wall.t) || 30) / 2;
      const st = [E.c[0] + E.n[0] * (t + 2), E.c[1] + E.n[1] * (t + 2)], P1 = [st[0] + E.n[0] * 130, st[1] + E.n[1] * 130];
      const v = [gate[0] - P1[0], gate[1] - P1[1]], dt = v[0] * F.u[0] + v[1] * F.u[1], dd = v[0] * F.n[0] + v[1] * F.n[1];
      const route = [st, P1];
      if (Math.abs(dt) > 40 && dd > 100) { const w1 = [P1[0] + F.n[0] * dd * 0.5, P1[1] + F.n[1] * dd * 0.5]; route.push(w1, [w1[0] + F.u[0] * dt, w1[1] + F.u[1] * dt]); }
      route.push([gate[0] - F.n[0] * 0, gate[1] - F.n[1] * 0]);
      cnt += pathStrip(c, aP, route, 120, 2.6, blocked, 12);
    }
    add(c, aD.mesh(MT.apron(), { part: 'env-path' })); add(c, aP.mesh(MT.path(), { part: 'env-path' }));
    c.paths = cnt;
  }

  /* ---------- 4. kaimynai ---------- */
  const WALLS = ['#e8dfcf', '#d3d9db', '#d9c9b0', '#bcc7b4', '#ebe6de', '#a79c90', '#f0ebe0'];
  const ROOFS = [['#7a3f31', 'rooftile'], ['#4a4d52', 'seam'], ['#5b4a42', 'rooftile'], ['#6b6e72', 'rooftile']];
  function buildNeighbours(c) {
    const { p, F } = c, s = p.site || {};
    if (s.neighbors === false) return;
    const rnd = rng(Math.round(c.S.w * 7 + c.S.d * 13 + c.tmin));
    const wallA = WALLS.map(() => new Acc()), roofA = ROOFS.map(() => new Acc()), glass = new Acc(), trim = new Acc();
    const list = [];
    const gap = () => 700 + rnd() * 400, near = [];
    // vietos: kairėje, dešinėje (išilgai gatvės), už sklypo ir per gatvę
    const sideT = (side) => (side < 0 ? c.tmin - gap() : c.tmax + gap());
    const dep = c.depth;
    const mk = (tc, dc, face, near2) => { // tc – centras išilgai, dc – centras (d), face: +1 į gatvę (n), −1 nuo gatvės
      const w = 900 + Math.round(rnd() * 500), d = 800 + Math.round(rnd() * 250), floors = rnd() < 0.35 ? 2 : 1, hip = rnd() < 0.35;
      list.push({ tc, dc, w, d, floors, hip, face, wi: Math.floor(rnd() * WALLS.length), ri: Math.floor(rnd() * ROOFS.length), gar: rnd() < 0.5, near: near2 });
    };
    [-1, 1].forEach((sd) => {
      const wd = 1000;
      const t0 = sideT(sd), tc = t0 + sd * wd / 2;
      mk(tc, -Math.min(dep * 0.4, 1500) - 450, 1, true);
      if (dep > 3200) mk(sd < 0 ? c.tmin - gap() - 700 : c.tmax + gap() + 700, -dep + 800 + rnd() * 400, 1, false);
    });
    mk((c.tmin + c.tmax) / 2 + (rnd() - 0.5) * 600, -dep - 1400 - rnd() * 600, 1, false);
    // per gatvę (d: 1140 + 1500 …)
    mk(F.tg - 1700 - rnd() * 500, 1140 + 1700, -1, true);
    mk(F.tg + 1500 + rnd() * 700, 1140 + 1800 + rnd() * 400, -1, true);
    mk(F.tg - 5200 - rnd() * 800, 1140 + 1700, -1, false);
    mk(F.tg + 5000 + rnd() * 800, 1140 + 1700, -1, false);
    const ctr = c.at((c.tmin + c.tmax) / 2, -dep / 2);
    let nn = 0;
    list.forEach((h) => {
      const C0 = c.at(h.tc, h.dc), gc = ground(p, C0[0], C0[1]);
      const u = F.u, nv = [F.n[0] * h.face, F.n[1] * h.face];
      // namo rėmas: ilgoji ašis išilgai u
      const y0 = M(gc) - 0.25, wallH = h.floors === 2 ? 5.4 : 2.9, y1 = y0 + wallH, W = h.w, Dd = h.d;
      const wa = wallA[h.wi];
      const cA = c.at(h.tc - W / 2, h.dc); // pradžia
      obox(wa, [C0[0] - u[0] * W / 2, C0[1] - u[1] * W / 2], u, F.n, 0, W, -Dd / 2, Dd / 2, y0, y1, false);
      const ra = roofA[h.ri], hh = Math.tan(0.6) * Dd / 200, o = 40; // iškyša
      const Pq = (s, od, y) => { const q = [C0[0] + u[0] * s + F.n[0] * od, C0[1] + u[1] * s + F.n[1] * od]; return [M(q[0]), y, M(q[1]), s / 100, od / 100]; };
      const yr = y1 + hh;
      if (!h.hip) {
        ra.quad(Pq(-W / 2 - o, -Dd / 2 - o, y1 - 0.2), Pq(W / 2 + o, -Dd / 2 - o, y1 - 0.2), Pq(W / 2 + o, 0, yr), Pq(-W / 2 - o, 0, yr), [0, 1, 0]);
        ra.quad(Pq(-W / 2 - o, Dd / 2 + o, y1 - 0.2), Pq(W / 2 + o, Dd / 2 + o, y1 - 0.2), Pq(W / 2 + o, 0, yr), Pq(-W / 2 - o, 0, yr), [0, 1, 0]);
        [-1, 1].forEach((sg) => wa.tri(Pq(sg * W / 2, -Dd / 2, y1), Pq(sg * W / 2, Dd / 2, y1), Pq(sg * W / 2, 0, yr - 0.1), [u[0] * sg, 0, u[1] * sg]));
      } else {
        const rl = Math.max(0, W / 2 - Dd / 2) , R0 = [-rl, 0], R1 = [rl, 0];
        ra.quad(Pq(-W / 2 - o, -Dd / 2 - o, y1 - 0.2), Pq(W / 2 + o, -Dd / 2 - o, y1 - 0.2), Pq(R1[0], 0, yr), Pq(R0[0], 0, yr), [0, 1, 0]);
        ra.quad(Pq(-W / 2 - o, Dd / 2 + o, y1 - 0.2), Pq(W / 2 + o, Dd / 2 + o, y1 - 0.2), Pq(R1[0], 0, yr), Pq(R0[0], 0, yr), [0, 1, 0]);
        ra.tri(Pq(W / 2 + o, -Dd / 2 - o, y1 - 0.2), Pq(W / 2 + o, Dd / 2 + o, y1 - 0.2), Pq(R1[0], 0, yr), [0, 1, 0]);
        ra.tri(Pq(-W / 2 - o, -Dd / 2 - o, y1 - 0.2), Pq(-W / 2 - o, Dd / 2 + o, y1 - 0.2), Pq(R0[0], 0, yr), [0, 1, 0]);
      }
      // kaminas
      obox(trim, [C0[0] + u[0] * W * 0.2, C0[1] + u[1] * W * 0.2], u, F.n, -25, 25, -25, 25, y1, yr + 0.9);
      // garažo priestatas
      if (h.gar && h.floors === 1) { const gw = 380, gd = Dd - 120, s0 = h.face > 0 ? W / 2 : -W / 2 - gw; obox(wa, [C0[0] + u[0] * (h.face > 0 ? 0 : 0), C0[1]], u, F.n, s0, s0 + gw, -gd / 2, gd / 2, y0, y0 + 2.5, true); }
      // langai (tik arti): fasadas į gatvę ir priešingas
      if (h.near) {
        const nw = Math.max(2, Math.round(W / 300));
        [-1, 1].forEach((sd2) => {
          const od = sd2 * (Dd / 2 + 1.2);
          for (let k = 0; k < nw; k++) for (let fl = 0; fl < h.floors; fl++) {
            const s0 = -W / 2 + (W * (k + 0.5)) / nw - 55, s1 = s0 + 110, yy0 = y0 + 0.9 + fl * 2.5, yy1 = yy0 + 1.2;
            glass.quad(Pq(s0, od, yy0), Pq(s1, od, yy0), Pq(s1, od, yy1), Pq(s0, od, yy1), [F.n[0] * sd2, 0, F.n[1] * sd2]);
          }
        });
      }
      c.keep.push({ pts: [c.at(h.tc - W / 2 - 80, h.dc - Dd / 2 - 80), c.at(h.tc + W / 2 + 80, h.dc - Dd / 2 - 80), c.at(h.tc + W / 2 + 80, h.dc + Dd / 2 + 80), c.at(h.tc - W / 2 - 80, h.dc + Dd / 2 + 80)], pad: 0, noTree: true });
      nn++;
    });
    wallA.forEach((a, i) => { const m = add(c, a.mesh(tm({ tex: 'plaster', color: WALLS[i], id: 'env-wall' + i }, false, WALLS[i]), { part: 'env-neighbors' })); if (m) { m.castShadow = true; m.receiveShadow = true; } });
    roofA.forEach((a, i) => { const m = add(c, a.mesh(tm({ tex: ROOFS[i][1], color: ROOFS[i][0], id: 'env-roof' + i }, false, ROOFS[i][0]), { part: 'env-neighbors' })); if (m) { m.castShadow = true; m.receiveShadow = true; } });
    add(c, glass.mesh(plain('#2b3a44', { roughness: 0.15, metalness: 0.3, off: [-2, -4] }), { part: 'env-neighbors' }));
    add(c, trim.mesh(plain('#6b625a', { roughness: 0.9 }), { part: 'env-neighbors' }));
    c.neighbours = nn;
  }

  /* ---------- 5. horizontas: pagrindo žiedas, kalvos, miško juosta ---------- */
  function buildHorizon(c) {
    const { p, S } = c, cx = S.x + S.w / 2, cy = S.y + S.d / 2;
    const half = Math.max(S.w, S.d) / 2 + 20000, Rg = Math.hypot(S.w / 2 + 20000, S.d / 2 + 20000);
    const R_in = Math.min(S.w, S.d) / 2 + 19000;
    const NA = 96;
    // a) pagrindo žiedas (po veja: 12 cm žemiau), kad už žolės kvadrato nebūtų „tuštumos“
    const aB = new Acc(), aH = new T.BufferGeometry();
    const rings = [R_in, Rg + 500, Rg + 5000, 90000];
    const posB = [], uvB = [], idxB = [], norB = [];
    for (let r = 0; r < rings.length; r++) for (let k = 0; k <= NA; k++) {
      const th = (k / NA) * Math.PI * 2, x = cx + Math.cos(th) * rings[r], y = cy + Math.sin(th) * rings[r];
      posB.push(M(x), M(ground(p, x, y)) - 0.12 - (r > 1 ? 0.05 * r : 0), M(y)); uvB.push(x / 300, y / 300); norB.push(0, 1, 0);
    }
    for (let r = 0; r < rings.length - 1; r++) for (let k = 0; k < NA; k++) { const a = r * (NA + 1) + k, b = a + 1, d = a + NA + 1, e = d + 1; idxB.push(a, b, d, b, e, d); }
    const gb = new T.BufferGeometry();
    gb.setAttribute('position', new T.BufferAttribute(new Float32Array(posB), 3)); gb.setAttribute('normal', new T.BufferAttribute(new Float32Array(norB), 3)); gb.setAttribute('uv', new T.BufferAttribute(new Float32Array(uvB), 2)); gb.setIndex(idxB); gb.computeBoundingSphere();
    const mb = tm({ tex: 'grass', color: '#6c8c4e', id: 'env-far-grass' }, false, '#6c8c4e');
    const meshB = new T.Mesh(gb, mb); meshB.receiveShadow = false; Object.assign(meshB.userData, { disposable: true, stage: 'ground', part: 'env-horizon' });
    c.view.root.add(meshB); c.R.push(meshB);
    // b) kalvų žiedas (vertex colors, rūkas)
    const NR = 7, Rs = [Rg + 1500, Rg + 4500, Rg + 9000, Rg + 14000, Rg + 20000, Rg + 26000, Rg + 34000];
    const pos = [], col = [], idx = [], nor = [];
    const c1 = new T.Color('#6f8d52'), c2 = new T.Color('#587a54'), c3 = new T.Color('#4b6a5d'), tmp = new T.Color();
    const seed = Math.round(cx * 0.13 + cy * 0.07);
    for (let r = 0; r < NR; r++) for (let k = 0; k <= NA; k++) {
      const th = (k % NA / NA) * Math.PI * 2, x = cx + Math.cos(th) * Rs[r], y = cy + Math.sin(th) * Rs[r];
      const f = r / (NR - 1), amp = 800 + 3200 * Math.min(1, f * 1.4);
      const n = fbm(Math.cos(th) * 1.6 + 3 + seed * 0.01, Math.sin(th) * 1.6 + 5) * 1.3 - 0.35;
      const hgt = r === 0 ? -20 : Math.max(0, n) * amp * (0.35 + f);
      pos.push(M(x), M(ground(p, x, y)) + M(hgt) - 0.2, M(y)); nor.push(0, 1, 0);
      tmp.copy(c1).lerp(c2, Math.min(1, f * 1.5)).lerp(c3, Math.max(0, f - 0.5) * 1.4);
      const v = 0.92 + vnoise(x / 1500, y / 1500) * 0.16; col.push(tmp.r * v, tmp.g * v, tmp.b * v);
    }
    for (let r = 0; r < NR - 1; r++) for (let k = 0; k < NA; k++) { const a = r * (NA + 1) + k, b = a + 1, d = a + NA + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
    const gh = new T.BufferGeometry();
    gh.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); gh.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); gh.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); gh.setIndex(idx); gh.computeVertexNormals(); gh.computeBoundingSphere();
    const mh = new T.Mesh(gh, HILLM());
    Object.assign(mh.userData, { disposable: true, stage: 'ground', part: 'env-horizon' });
    c.view.root.add(mh); c.R.push(mh);
    c.hills = true;
  }
  function buildForest(c) {
    const { p, S, F } = c, cx = S.x + S.w / 2, cy = S.y + S.d / 2;
    const rnd = rng(Math.round(cx * 3 + cy * 5) + 11);
    const tr = [], cm = Math.max(S.w, S.d);
    // medžių vietos: kvadratas aplink sklypą (ne arčiau kaip 55 m nuo sklypo ir 30 m nuo gatvės juostos), spiečiais pagal triukšmą
    const bad = (x, y) => {
      const t = (x - F.o[0]) * F.u[0] + (y - F.o[1]) * F.u[1], d = (x - F.o[0]) * F.n[0] + (y - F.o[1]) * F.n[1];
      if (d > -300 - 1500 && d < 1140 + 400) { if (d < 3500 && d > -5500 && t > c.tmin - 5500 && t < c.tmax + 5500) return true; }
      if (x > S.x - 8500 && x < S.x + S.w + 8500 && y > S.y - 8500 && y < S.y + S.d + 8500) return true;
      if (d > -300 && d < 1500) return true; // gatvė
      return c.keep.some((k) => k.noTree && G.inPoly([x, y], k.pts));
    };
    const tries = 3200, half = 19000;
    for (let i = 0; i < tries && tr.length < 700; i++) {
      const x = cx + (rnd() - 0.5) * 2 * (S.w / 2 + half), y = cy + (rnd() - 0.5) * 2 * (S.d / 2 + half);
      const nz = fbm(x / 6000 + 3, y / 6000 - 7);
      if (nz < 0.52 + rnd() * 0.12) continue;
      if (bad(x, y)) continue;
      tr.push({ x, y, s: 0.75 + rnd() * 0.9, k: rnd() < 0.45 ? 0 : 1, c: rnd() });
    }
    if (!tr.length) return;
    // LOD: arti (< 140 m nuo sklypo centro) – kamienas + išsamesnė vainikas; toliau – tik supaprastinta vainikas (be kamieno, mažiau briaunų)
    const mkG = (kind, lod) => {
      if (lod) {
        const crown = kind === 0 ? new T.ConeGeometry(1.8, 9, 5) : new T.OctahedronGeometry(2.7, 0);
        crown.translate(0, kind === 0 ? 4.5 : 4.2, 0);
        return crown.index ? crown.toNonIndexed() : crown;
      }
      const trunk = new T.CylinderGeometry(0.18, 0.28, 2.6, 5); trunk.translate(0, 1.3, 0);
      const crown = kind === 0 ? new T.ConeGeometry(1.8, 8.5, 7) : new T.IcosahedronGeometry(2.7, 0);
      crown.translate(0, kind === 0 ? 6.0 : 5.0, 0);
      return mergeGeos([trunk.toNonIndexed(), crown.index ? crown.toNonIndexed() : crown]);
    };
    tr.forEach((t) => { t.lod = Math.hypot(t.x - cx, t.y - cy) > 14000 ? 1 : 0; });
    c.forestLod = [0, 0];
    [0, 1].forEach((kind) => [0, 1].forEach((lod) => {
      const L = tr.filter((t) => t.k === kind && t.lod === lod); if (!L.length) return;
      c.forestLod[lod] += L.length;
      const g = mkG(kind, lod), im = new T.InstancedMesh(g, TREEM(), L.length);
      const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), sc = new T.Vector3(), ps = new T.Vector3(), col = new T.Color();
      L.forEach((t, i) => {
        q.setFromAxisAngle(up, t.c * 6.28); sc.set(t.s, t.s * (0.9 + t.c * 0.4), t.s); ps.set(M(t.x), M(ground(p, t.x, t.y)) - 0.1, M(t.y)); m4.compose(ps, q, sc); im.setMatrixAt(i, m4);
        col.set(kind === 0 ? '#2f5a3a' : '#5e8a3e').offsetHSL((t.c - 0.5) * 0.05, 0, (t.c - 0.5) * 0.12); im.setColorAt(i, col);
      });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = false; im.receiveShadow = false; im.frustumCulled = true;
      Object.assign(im.userData, { disposable: true, stage: 'ground', part: 'env-forest', lod: lod });
      c.view.root.add(im); c.R.push(im);
    }));
    c.forest = tr.length;
  }

  /* ---------- derinimas ---------- */
  /** c-roof.js gatvė ir kaimynai (kai nustatyta p.site.street / p.site.neighbors) – pašalinami, nes aplinka piešiama čia. */
  function dropLegacy(view) {
    const del = view.root.children.filter((o) => o.userData && (o.userData.part === 'street' || o.userData.part === 'neighbors'));
    del.forEach((o) => { view.root.remove(o); if (o.geometry) o.geometry.dispose(); });
    return del.length;
  }
  function buildEnv(view) {
    const t0 = performance.now(), p = view.p;
    view.env = null;
    if (!p || !p.site || p.site.env === false || !N.Terrain || !N.Terrain.streetFrame) return 0;
    const c = ctxOf(view); if (!c) return 0;
    dropLegacy(view);
    [buildStreet, buildGate, buildPaths, buildNeighbours, buildHorizon, buildForest].forEach((f) => { try { f(c); } catch (e) { console.error('3D aplinka (G2): ' + f.name, e); } });
    view.env = { keep: c.keep, meshes: c.R.length, lamps: c.lamps || 0, paths: c.paths || 0, neighbours: c.neighbours || 0, forest: c.forest || 0, forestLod: c.forestLod || [0, 0], hills: !!c.hills, side: c.F.side, gateOk: c.F.gateOk, ms: performance.now() - t0 };
    return c.R.length;
  }
  P.rebuild = function (...a) {
    const r = _rebuild.apply(this, a);
    try { buildEnv(this); this.dirty = true; } catch (e) { console.error('3D aplinka (G2)', e); }
    return r;
  };
  N.Env3D = { build: buildEnv };
})();
