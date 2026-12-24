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
    const apW = Math.max(200, ((p.site && p.site.gateW) || 440) - 20), ap = c.F.gateOk ? [[F.tg - apW / 2, F.tg + apW / 2]] : [];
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
      lamps.forEach(([q, g], i) => { qq.setFromAxisAngle(up, Math.atan2(-F.n[1], F.n[0])); /* svirtis (+x) – virš važiuojamosios dalies, išilgai n */ ps.set(M(q[0]), M(g), M(q[1])); m4.compose(ps, qq, sc); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.receiveShadow = false;
      Object.assign(im.userData, { disposable: true, stage: 'ground', part: 'env-lamps' });
      c.view.root.add(im); c.R.push(im); c.lamps = lamps.length;
      c.lampHeads = lamps.map(([q, g]) => ({ x: M(q[0] + F.n[0] * 135), y: M(g) + 6.1, z: M(q[1] + F.n[1] * 135) }));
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
  /** Vartų tarpas tvoroje – kaip c-roof.js: kraštinė, arčiausiai N.Core.site.gatePoint; tarpas gc ± 220 cm. null, jei tvoros nėra / gyvatvorė (atviras tarpas). */
  function gateEdge(p, poly) {
    let gp = null; try { gp = N.Core.site.gatePoint(p); } catch (e) { gp = null; }
    if (!gp || !poly || poly.length < 3) return null;
    let best = null;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], L = G.dist(a, b);
      if (L < 5) continue;
      const pr = G.proj(a, b, gp);
      if (!best || pr.d < best.d) best = { i, a, b, L, d: pr.d, tc: pr.tc };
    }
    if (!best) return null;
    const c0 = poly.reduce((m, q) => [m[0] + q[0] / poly.length, m[1] + q[1] / poly.length], [0, 0]);
    const u = [(best.b[0] - best.a[0]) / best.L, (best.b[1] - best.a[1]) / best.L];
    let n = [-u[1], u[0]]; if (((best.a[0] + best.b[0]) / 2 - c0[0]) * n[0] + ((best.a[1] + best.b[1]) / 2 - c0[1]) * n[1] < 0) n = [-n[0], -n[1]];
    const gc = best.tc * best.L;
    const gh = ((p.site && p.site.gateW) || 440) / 2;
    return Object.assign(best, { u, n, gc, g0: Math.max(0, gc - gh), g1: Math.min(best.L, gc + gh) });
  }
  const fenceOf = (p) => { const s = p.site || {}, FN = (N.FENCES || {})[s.fence]; return FN && FN.style ? FN : null; };
  /** Varčia: Group su vyriu (userData.doorPivot – kaip slaptos durys: atsidaro tik E, atidarius atkarpa išjungiama e-view.js _collide). Vidus = −n. */
  function leaf(c, GE, hingeT, dir, len, id, FN) {
    const { p } = c, s = p.site || {};
    const q = [GE.a[0] + GE.u[0] * hingeT, GE.a[1] + GE.u[1] * hingeT], gy = ground(p, q[0], q[1]);
    const fh = s.fenceH ? M(s.fenceH) : 1.5, hh = Math.max(1.2, fh * 0.96);
    const u = [GE.u[0] * dir, GE.u[1] * dir], acc = new Acc(), y0 = 0.12, y1 = hh;
    obox(acc, [0, 0], u, GE.n, 0, len, -3, 3, y0, y0 + 0.06); obox(acc, [0, 0], u, GE.n, 0, len, -3, 3, y1 - 0.06, y1);
    obox(acc, [0, 0], u, GE.n, 0, 5, -3, 3, y0, y1); obox(acc, [0, 0], u, GE.n, len - 5, len, -3, 3, y0, y1);
    obox(acc, [0, 0], u, GE.n, 0, len, -2.5, 2.5, y0 + (y1 - y0) * 0.45, y0 + (y1 - y0) * 0.45 + 0.05);
    const n = Math.max(3, Math.round(len / 14));
    for (let k = 0; k <= n; k++) { const sc = 8 + ((len - 16) * k) / n; obox(acc, [0, 0], u, GE.n, sc - 2.5, sc + 2.5, -2, 2, y0 + 0.06, y1 - 0.06); }
    const m = acc.mesh(plain(FN.style === 'hedge' ? '#5a4a38' : (FN.color || '#4a4d52'), FN.style === 'hedge' ? { roughness: 0.8 } : { roughness: 0.45, metalness: 0.5 }), { part: 'env-gate' });
    if (!m) return null;
    m.castShadow = true; m.receiveShadow = true; m.userData.disposable = false; delete m.userData.stage;
    const g = new T.Group(); g.position.set(M(q[0]), M(gy), M(q[1])); g.add(m);
    // atidarymo kryptis: kuri pasukimo pusė nukreipia varčią į sklypo vidų (−n)
    const rot = (th) => { const ux = u[0], uz = u[1]; return [ux * Math.cos(th) + uz * Math.sin(th), -ux * Math.sin(th) + uz * Math.cos(th)]; };
    const dd = (th) => { const r = rot(th); return -(r[0] * GE.n[0] + r[1] * GE.n[1]); };
    const sign = dd(1.45) >= dd(-1.45) ? 1 : -1;
    g.userData.doorPivot = { base: 0, dir: sign, secret: id };
    Object.assign(g.userData, { disposable: true, stage: 'ground', part: 'env-gate', level: 0, gateLeaf: id });
    c.view.root.add(g); c.R.push(g);
    return { id, a: [q[0], q[1]], b: [q[0] + u[0] * len, q[1] + u[1] * len] };
  }
  function buildGate(c) {
    const { p } = c, FN = fenceOf(p);
    if (!FN) return;
    const GE = gateEdge(p, c.poly); if (!GE) return;
    if (N.IsoreGate && N.IsoreGate.build && N.IsoreGate.build(c, GE, FN)) { // X: stumdomi vartai (parts3d/isore-tvoros.js) – kolizijai / E atidarymui (APLINKA) pridedamas „vartų taškas“
      const pt = (t) => [GE.a[0] + GE.u[0] * t, GE.a[1] + GE.u[1] * t], mid = pt((GE.g0 + GE.g1) / 2), sl = c.R[c.R.length - 1];
      c.leaves = [{ id: 'gate-S', a: pt(GE.g0), b: pt(GE.g1) }];
      const dg = new T.Group(); dg.position.set(M(mid[0]), M(ground(p, mid[0], mid[1])) + 0.8, M(mid[1])); const hit = new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.1), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); hit.raycast = () => {}; dg.add(hit);
      dg.userData.doorPivot = { base: 0, dir: 0, secret: 'gate-S' }; Object.assign(dg.userData, { disposable: true, stage: 'ground', part: 'env-gate', level: 0, gateLeaf: 'gate-S', slideOf: sl && sl.userData && sl.userData.gateType === 'sliding' ? sl : null });
      c.view.root.add(dg); c.R.push(dg); c.view._skGateS = dg;
      return;
    }
    const L1 = GE.gc - 3 - GE.g0, L2 = GE.g1 - (GE.gc + 3);
    c.leaves = [];
    if (L1 > 40) { const l = leaf(c, GE, GE.g0, 1, L1, 'gate-A', FN); if (l) c.leaves.push(l); }
    if (L2 > 40) { const l = leaf(c, GE, GE.g1, -1, L2, 'gate-B', FN); if (l) c.leaves.push(l); }
    const at = (t, d) => [GE.a[0] + GE.u[0] * t + GE.n[0] * d, GE.a[1] + GE.u[1] * t + GE.n[1] * d];
    c.keep.push({ pts: [at(GE.g0, -10), at(GE.g1, -10), at(GE.g1, 40), at(GE.g0, 40)], pad: 20 });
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
    // c) kritika 1330 #9 (40): įvažiavimo zonos nėra, bet yra garažo vartai – įvažiavimas (vartų pločio) nuo garažo vartų iki sklypo vartų
    if (!drv && N.Core && N.Core.site && N.Core.site.garageDoors) {
      let gds = []; try { gds = N.Core.site.garageDoors(p); } catch (e) { gds = []; }
      const gd = gds.sort((a, b) => Math.hypot(a.c[0] - gate[0], a.c[1] - gate[1]) - Math.hypot(b.c[0] - gate[0], b.c[1] - gate[1]))[0];
      if (gd) {
        const st = [gd.c[0] + gd.n[0] * 4, gd.c[1] + gd.n[1] * 4], P1 = [st[0] + gd.n[0] * 300, st[1] + gd.n[1] * 300];
        const v = [gate[0] - P1[0], gate[1] - P1[1]], dt = v[0] * F.u[0] + v[1] * F.u[1], dd = v[0] * F.n[0] + v[1] * F.n[1];
        const route = [st, P1];
        if (Math.abs(dt) > 40 && dd > 100) { const w1 = [P1[0] + F.n[0] * dd * 0.5, P1[1] + F.n[1] * dd * 0.5]; route.push(w1, [w1[0] + F.u[0] * dt, w1[1] + F.u[1] * dt]); }
        route.push([gate[0], gate[1]]);
        cnt += pathStrip(c, aD, route, Math.max(300, Math.min(600, gd.W || 300)), 3, blocked, 25);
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
      c.route = route;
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
    add(c, glass.mesh(plain('#2b3a44', { roughness: 0.15, metalness: 0.3, off: [-2, -4] }), { part: 'env-neighbors', gl: 'med' }));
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
    const mb = grassMat();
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
      Object.assign(im.userData, { disposable: true, stage: 'ground', part: 'env-forest', lod: lod }, lod ? {} : { gl: 'med' });
      c.view.root.add(im); c.R.push(im);
    }));
    c.forest = tr.length;
  }


  /* ---------- 6. žolė: viena medžiaga sklypui ir aplinkai (ramesnė, makro variacija, sausesnė prie takų / tvorų) ---------- */
  const GU = { tWear: { value: null }, uWear: { value: new T.Vector4(0, 0, 0, 0) }, uQ: { value: 1 } };
  let _gt = null, _gm = null;
  /** 512 px besiklojanti pilkos detalės tekstūra (vidurkis ≈ 0,85): dėmės + stiebeliai; spalvą duoda medžiaga ir šešėlis. */
  function grassTex() {
    if (_gt) return _gt;
    const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d'), r = rng(20261221);
    g.fillStyle = '#d9d9d9'; g.fillRect(0, 0, S, S);
    const wrap = (x, y, rad, fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { if (x + dx + rad < 0 || x + dx - rad > S || y + dy + rad < 0 || y + dy - rad > S) continue; fn(x + dx, y + dy); } };
    for (let i = 0; i < 220; i++) { const x = r() * S, y = r() * S, rad = 14 + r() * 46, v = r() < 0.5 ? 255 : 120, a = 0.05 + r() * 0.07; wrap(x, y, rad, (cx, cy) => { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); gr.addColorStop(0, `rgba(${v},${v},${v},${a})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }); }
    g.lineCap = 'round';
    for (let i = 0; i < 6500; i++) {
      const x = r() * S, y = r() * S, len = 3 + r() * 8, an = -Math.PI / 2 + (r() - 0.5) * 1.1, v = Math.round(140 + r() * 115);
      g.strokeStyle = `rgba(${v},${v},${v},${0.35 + r() * 0.3})`; g.lineWidth = 0.8 + r() * 1.1;
      wrap(x, y, 12, (cx, cy) => { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * len, cy + Math.sin(an) * len); g.stroke(); });
    }
    const t = new T.CanvasTexture(cv);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
    return (_gt = t);
  }
  const GLSL_NOISE = `
    float gH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float gN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gH(i), gH(i + vec2(1.0, 0.0)), f.x), mix(gH(i + vec2(0.0, 1.0)), gH(i + vec2(1.0, 1.0)), f.x), f.y); }
    float gF(vec2 p){ return gN(p) * 0.5 + gN(p * 2.1 + 7.3) * 0.3 + gN(p * 4.3 - 2.9) * 0.2; }`;
  function grassMat() {
    if (_gm) return _gm;
    const m = new T.MeshStandardMaterial({ color: new T.Color('#7e8e63'), map: grassTex(), roughness: 0.97, metalness: 0 });
    m.userData.cached = true; m.userData.grass = true;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.tWear = GU.tWear; sh.uniforms.uWear = GU.uWear; sh.uniforms.uQ = GU.uQ;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vWp;\n uniform sampler2D tWear; uniform vec4 uWear; uniform float uQ;\n' + GLSL_NOISE)
        .replace('#include <map_fragment>', `
        #ifdef USE_MAP
          vec2 wp = vWp.xz; float dc = distance(vWp, cameraPosition);
          float sel = smoothstep(0.3, 0.7, gF(wp * 0.09));
          vec3 tA = texture2D(map, wp / 2.3).rgb, tB = texture2D(map, mat2(0.8, -0.6, 0.6, 0.8) * wp / 3.1 + 0.37).rgb;
          vec3 tx = mix(tA, tB, sel);
          if (uQ > 0.5) { vec3 fine = texture2D(map, wp * 2.7 + 0.13).rgb;
          tx *= mix(vec3(1.0), fine / 0.7, (1.0 - smoothstep(3.0, 22.0, dc)) * 0.5); }
          tx = mix(vec3(0.7), tx, 0.12 + 0.88 * (1.0 - smoothstep(35.0, 140.0, dc)));
          float m1 = gF(wp * 0.028), m2 = gF(wp * 0.11 + 4.1), m3 = gF(wp * 0.45 + 9.0);
          float dry = smoothstep(0.42, 0.72, m1 * 0.65 + m2 * 0.35);
          vec3 tint = mix(vec3(0.93, 1.0, 0.9), vec3(1.15, 1.06, 0.8), dry * 0.6);
          vec3 gc = tx * tint * (0.88 + 0.22 * m2 + 0.08 * (m3 - 0.5));
          float wr = texture2D(tWear, (wp - uWear.xy) * uWear.zw).r;
          gc = mix(gc, gc * vec3(1.2, 1.1, 0.9) + 0.012, clamp(wr, 0.0, 1.0) * 0.6);
          diffuseColor.rgb *= gc / 0.7;
        #endif`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #ifdef USE_MAP
          if (uQ > 0.5) { float hh = texture2D(map, vWp.xz * 2.7 + 0.13).g; vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float dhx = dFdx(hh), dhy = dFdy(hh);
            vec3 R1 = cross(dpy, normal), R2 = cross(normal, dpx); float det = dot(dpx, R1);
            vec3 grad = sign(det) * (dhx * R1 + dhy * R2); float nf = 1.0 - smoothstep(4.0, 24.0, distance(vWp, cameraPosition));
            normal = normalize(abs(det) * normal - 0.35 * nf * grad); }
        #endif`);
    };
    m.customProgramCacheKey = () => 'lGrass1';
    return (_gm = m);
  }
  /** Sausumo / nusidėvėjimo kaukė (256 px): šviesiau prie tvoros, namo cokolio, takų, dangų ir gatvės. Koordinatės – metrai (uWear = x0, z0, 1/w, 1/d). */
  function wearMask(view, keep) {
    const p = view.p, S = N.Terrain.siteOf(p), pad = 1500, x0 = S.x - pad, y0 = S.y - pad, W = S.w + 2 * pad, H = S.d + 2 * pad, SZ = 256;
    const cv = document.createElement('canvas'); cv.width = cv.height = SZ;
    const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, SZ, SZ); g.globalCompositeOperation = 'lighter';
    const px = (q) => [(q[0] - x0) / W * SZ, (q[1] - y0) / H * SZ], sc = SZ / W;
    const stroke = (pts, closed, w, a) => { if (!pts || pts.length < 2) return; g.beginPath(); pts.forEach((q, i) => { const c = px(q); i ? g.lineTo(c[0], c[1]) : g.moveTo(c[0], c[1]); }); if (closed) g.closePath(); g.lineWidth = Math.max(1, w * sc); g.strokeStyle = `rgba(255,255,255,${a})`; g.lineJoin = 'round'; g.stroke(); };
    const soft = (pts, closed, w) => { stroke(pts, closed, w * 1.8, 0.14); stroke(pts, closed, w * 1.1, 0.2); stroke(pts, closed, w * 0.55, 0.32); };
    try { soft(N.sitePolygon(p), true, 130); } catch (e) { /* be tvoros */ }
    try { (N.levelPolys ? N.levelPolys(p, 0) : []).forEach((q) => soft(q, true, 150)); } catch (e) { /* be namo */ }
    (p.rooms || []).forEach((r) => { if (N.isOutdoor && N.isOutdoor(r) && r.type !== 'lawn' && r.pts && r.pts.length >= 3) soft(r.pts, true, 120); });
    const D = N.Core && N.Core.site ? N.Core.site.derive(p) : null;
    ((D && D.objs) || []).forEach((o) => { if (!o.geom || !o.geom.pts) return; if (['paving', 'deck', 'pool', 'pond', 'bed', 'wall'].includes(o.kind) && o.geom.pts.length >= 3) soft(o.geom.pts, true, 110); else if (o.kind === 'path' || o.kind === 'ramp') soft(o.geom.pts, false, ((o.cfg || {}).w || 120) + 60); });
    (keep || []).forEach((k) => { if (k.pts && k.pts.length >= 3 && k.pad !== 0) soft(k.pts, true, 110); });
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.NoColorSpace; tx.flipY = false; tx.wrapS = tx.wrapT = T.ClampToEdgeWrapping; tx.minFilter = T.LinearFilter; tx.magFilter = T.LinearFilter; tx.generateMipmaps = false;
    if (GU.tWear.value && GU.tWear.value.dispose) GU.tWear.value.dispose();
    GU.tWear.value = tx; GU.uWear.value.set(M(x0), M(y0), 1 / M(W), 1 / M(H));
  }
  /** Žemės tinklai (c-roof.js: sklypas, išorė, iškasa) ir pagrindo žiedas gauna tą pačią žolės medžiagą – sklypo ir aplinkos spalva sutampa. */
  function applyGrass(view, keep, extra) {
    const p = view.p;
    if (!p || (p.site && p.site.grass3d === false)) return 0;
    wearMask(view, keep);
    const gm = grassMat(), cx = view.ctx || {}; let n = 0;
    [cx.terrain, cx.terrainPlot, cx.terrainCut].concat(extra || []).forEach((m) => { if (m && m.isMesh) { m.material = gm; n++; } });
    return n;
  }


  /* ---------- 7. kolizija: tvora, vartai, gyvatvorės, atraminės sienelės, terasų kraštai su kritimu (ėjimo režimas, e-view.js wd.segs) ---------- */
  /** Į P ėjimo duomenis (view.wd, 0 aukštas) pridedamos atkarpos {a, b, r}; vartų varčios – {door: id}, atsidaro E (kaip slaptos durys). */
  function addColliders(view, c) {
    const p = view.p, wd = view.wd && view.wd.get(0);
    if (!wd || !p) return 0;
    const segs = [], add = (a, b, r, tag, door) => { if (G.dist(a, b) > 1) segs.push(Object.assign({ a, b, r, col: tag }, tag === 'fence' ? { fence: true } : {}, door ? { door } : {})); };
    let poly = null; try { poly = N.sitePolygon(p); } catch (e) { poly = null; }
    const FN = fenceOf(p), s = p.site || {}, D = N.Core && N.Core.site ? N.Core.site.derive(p) : null;
    // P (e-view.js walkData) sklypo ribai deda stačiakampio atkarpas {fence: true} be vartų – jas pakeičia šios (daugiakampis, vartų tarpas, varčios)
    wd.segs = wd.segs.filter((q) => !q.fence);
    // a0) be tvoros (arba žema < 60 cm): riba – uždara (kaip P: iš sklypo neišeinama)
    if ((!FN || (s.fenceH != null && s.fenceH < 60)) && poly && poly.length >= 3) for (let i = 0; i < poly.length; i++) add(poly[i], poly[(i + 1) % poly.length], 5, 'fence');
    // a) tvora palei sklypo ribą; vartų tarpas (c-roof.js) – vartų varčios arba (gyvatvorė / be varčių) atviras tarpas
    if (FN && poly && poly.length >= 3 && (s.fenceH == null || s.fenceH >= 60)) {
      const GE = gateEdge(p, poly), rr = FN.style === 'hedge' ? 30 : 4;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], L = G.dist(a, b); if (L < 5) continue;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], pt = (t) => [a[0] + u[0] * t, a[1] + u[1] * t];
        if (GE && GE.i === i) { if (GE.g0 > 1) add(a, pt(GE.g0), rr, 'fence'); if (GE.g1 < L - 1) add(pt(GE.g1), b, rr, 'fence'); if (!(c && c.leaves && c.leaves.length)) add(pt(GE.g0), pt(GE.g1), 4, 'fence'); /* be varčių (aplinkos sluoksnis išjungtas) tarpas uždaras */ } else add(a, b, rr, 'fence');
      }
      ((c && c.leaves) || []).forEach((l) => add(l.a, l.b, 4, 'gate', l.id));
    }
    // a2) vidinės tvoros (laisvi objektai ref ≠ 'fence'): atkarpos tik ten, kur tvora yra (o.q.runs); tarpai (vartai / varteliai, cfg.gates) – varčios, atidaromos E
    const SITE = N.Core && N.Core.site;
    ((D && D.objs) || []).forEach((o) => {
      if (o.kind !== 'fence' || o.ref === 'fence' || !o.geom || !o.geom.pts || o.geom.pts.length < 2 || (o.cfg && o.cfg.h != null && o.cfg.h < 60) || !SITE || !SITE.pointAt) return;
      const pts = o.geom.pts, closed = !!o.geom.closed, FO = (N.FENCES || {})[(o.cfg || {}).family] || {}, rr = FO.style === 'hedge' ? 30 : 4;
      let Lt = 0; for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) Lt += G.dist(pts[i], pts[(i + 1) % pts.length]);
      const runs = (o.q && o.q.runs && o.q.runs.length) ? o.q.runs : [[0, Lt]];
      const sub = (s0, s1) => { const k = Math.max(1, Math.ceil((s1 - s0) / 100)); let prev = SITE.pointAt(pts, closed, s0); for (let j = 1; j <= k; j++) { const q = SITE.pointAt(pts, closed, Math.min(Lt, s0 + (s1 - s0) * j / k) % (Lt + 1e-6)); add(prev, q, rr, 'fence-in'); prev = q; } };
      runs.forEach(([s0, s1]) => { if (s1 - s0 > 2) sub(Math.max(0, s0), Math.min(Lt, s1)); });
      // tarpai tarp ruožų: varčios
      if (c && FO.style && FO.style !== 'hedge') {
        const gaps = []; let cur = 0; runs.slice().sort((a, b) => a[0] - b[0]).forEach(([s0, s1]) => { if (s0 - cur > 40) gaps.push([cur, s0]); cur = Math.max(cur, s1); }); if (!closed && Lt - cur > 40) gaps.push([cur, Lt]);
        gaps.slice(0, 6).forEach(([g0, g1], gi) => {
          const A = SITE.pointAt(pts, closed, g0), B = SITE.pointAt(pts, closed, g1 % (Lt + 1e-6)), L = G.dist(A, B); if (L < 40) return;
          const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], GEi = { a: A, u, n: [-u[1], u[0]] }, id = 'gate-' + String(o.id).slice(-6) + '-' + gi;
          if (L > 260) { const m = L / 2; [leaf(c, GEi, 0, 1, m - 3, id + 'a', FO), leaf(c, GEi, L, -1, m - 3, id + 'b', FO)].forEach((l) => l && add(l.a, l.b, 4, 'gate', l.id)); }
          else { const l = leaf(c, GEi, 0, 1, L - 4, id, FO); if (l) add(l.a, l.b, 4, 'gate', l.id); }
        });
      }
    });
    // a3) sienutės (kind 'wall', h ≥ 50 cm)
    ((D && D.objs) || []).forEach((o) => { if (o.kind !== 'wall' || !o.geom || !o.geom.pts || o.geom.pts.length < 2 || (o.cfg && o.cfg.h != null && o.cfg.h < 50)) return; const P2 = o.geom.pts, cl = !!o.geom.closed; for (let i = 0; i < P2.length - (cl ? 0 : 1); i++) add(P2[i], P2[(i + 1) % P2.length], 12, 'wall'); });
    // b) gyvatvorės (v1 daiktai ir laisvi objektai)
    ((D && D.objs) || []).forEach((o) => { if (o.kind !== 'hedge' || !o.geom || !o.geom.pts || o.geom.pts.length < 2) return; for (let i = 0; i < o.geom.pts.length - 1; i++) add(o.geom.pts[i], o.geom.pts[i + 1], 30, 'hedge'); });
    // c) atraminės sienelės (kritimas ≥ 50 cm)
    try { (N.Terrain.retainingWalls(p) || []).forEach((w) => { if (w.h >= 50) add(w.a, w.b, 15, 'retaining'); }); } catch (e) { /* be sienučių */ }
    // d) terasų (lauko zonų) kraštai su kritimu > 60 cm į žemę; ne prie namo sienos ir ne prie įėjimo laiptų
    try {
      const houses = (N.levelPolys ? N.levelPolys(p, 0) : []), st = N.Terrain.entranceStairs ? N.Terrain.entranceStairs(p) : null, fz = N.levelZ ? N.levelZ(p, 0) : 0;
      const nearHouse = (q) => houses.some((hp) => { for (let i = 0; i < hp.length; i++) if (G.proj(hp[i], hp[(i + 1) % hp.length], q).d < 45) return true; return false; });
      const nearSt = (q) => st && Math.hypot(q[0] - st.x - st.n[0] * st.depth / 2, q[1] - st.y - st.n[1] * st.depth / 2) < st.depth / 2 + st.w / 2 + 40;
      (p.rooms || []).forEach((r) => {
        if (!N.isOutdoor(r) || (r.level || 0) !== 0 || !r.pts || r.pts.length < 3 || r.type === 'lawn' || r.type === 'driveway' || r.type === 'patio') return;
        const cen = G.centroid(r.pts);
        for (let i = 0; i < r.pts.length; i++) {
          const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], L = G.dist(a, b), k = Math.max(1, Math.ceil(L / 60));
          for (let j = 0; j < k; j++) {
            const q0 = [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k], q1 = [a[0] + (b[0] - a[0]) * (j + 1) / k, a[1] + (b[1] - a[1]) * (j + 1) / k], m = [(q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2];
            let n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; if ((m[0] - cen[0]) * n[0] + (m[1] - cen[1]) * n[1] < 0) n = [-n[0], -n[1]];
            const out = [m[0] + n[0] * 40, m[1] + n[1] * 40], drop = fz - ground(p, out[0], out[1]);
            if (drop > 60 && !nearHouse(m) && !nearSt(m)) add(q0, q1, 3, 'terrace');
          }
        }
      });
    } catch (e) { /* be terasų */ }
    wd.segs.push(...segs);
    wd.envSegs = segs.length;
    return segs.length;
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
    if (!p || !p.site || !N.Terrain || !N.Terrain.streetFrame) return 0;
    if (p.site.env === false) { applyGrass(view, []); addColliders(view, null); return 0; }
    const c = ctxOf(view); if (!c) { applyGrass(view, []); addColliders(view, null); return 0; }
    dropLegacy(view);
    [buildStreet, buildGate, buildPaths, buildNeighbours, buildHorizon, buildForest].forEach((f) => { try { f(c); } catch (e) { console.error('3D aplinka (G2): ' + f.name, e); } });
    // lauko daiktų (baseinas, pergola, virtuvė, žaidimų aikštelė …) pėdsakai – žolės kuokštų / tankios žolės išimtys (augalai – ne)
    try {
      (p.items || []).forEach((it) => {
        const def = N.ITEMS && N.ITEMS[it.cat]; if (!def || !def.outdoor || (it.level || 0) !== 0 || /^(tree|conifer|bush|hedge|flower|plant)/.test(def.sym || '') || /^(tree|conifer)/.test(def.model || '')) return;
        const dm = N.itemDims(it); if (dm.w < 40 && dm.d < 40) return;
        c.keep.push({ pts: G.itemPts(it, dm.w, dm.d), pad: 25 });
      });
    } catch (e) { /* be daiktų */ }
    view.grassMeshes = applyGrass(view, c.keep);
    const nSeg = addColliders(view, c);
    view.env = { keep: c.keep, route: c.route || null, lampHeads: c.lampHeads || [], leaves: c.leaves || [], colliders: nSeg, gates: (c.leaves || []).length, meshes: c.R.length, lamps: c.lamps || 0, paths: c.paths || 0, neighbours: c.neighbours || 0, forest: c.forest || 0, forestLod: c.forestLod || [0, 0], hills: !!c.hills, side: c.F.side, gateOk: c.F.gateOk, ms: performance.now() - t0 };
    return c.R.length;
  }
  P.rebuild = function (...a) {
    const r = _rebuild.apply(this, a);
    try { buildEnv(this); this.dirty = true; } catch (e) { console.error('3D aplinka (G2)', e); }
    return r;
  };
  /** Kitiems sluoksniams (i-sklypas.js): bendri įrankiai. */
  N.Env3D = { grassQ: (lv) => { GU.uQ.value = lv >= 1 ? 1 : 0; }, build: buildEnv, kit: { Acc, obox, plain, tm, MT, ground, blockedTest, gateEdge, mergeGeos, rng, fenceOf } };
  /** Stumdomų vartų (ISORE) E atidarymas: atidarius (view._openDoors 'gate-S') užpildo skydas nepiešiamas. */
  N.GL = N.GL || { hooks: [] }; N.GL.hooks = N.GL.hooks || [];
  N.GL.hooks.push((view) => { const dg = view._skGateS; if (!dg || !dg.userData.slideOf) return; const open = !!(view._openDoors && view._openDoors.has('gate-S')); dg.userData.slideOf.traverse((o) => { if (o.isMesh && o.material && o.material.alphaTest > 0 && o.visible === open) { o.visible = !open; view.dirty = true; } }); });
})();
