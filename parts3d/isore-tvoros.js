/* ISORE (X): tvoros ir vartai 3D – kiekviena šeima (segmentinė 3D, medinė, metalinių lamelių, žaliuzinė, tinklinė, mūrinė) piešiama savo išvaizda (anksčiau visos – vienas permatomas skydas),
   o sklypo vartai – stumdomi (vienas ilgas skydas ant bėgio + automatikos dėžė, fotoelementai) arba varstomi (originalas, i-env.js). Failas po i-site.js / i-env.js:
   N.Site3D.GEN.fence perrašomas, N.IsoreGate.build kviečiamas iš i-env.js buildGate (1 eilutė, → L). Tekstūros – procedūrinės (kanvasas), be išorinių failų. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.Site3D || !N.Site3D.GEN) return;
  const GEN = N.Site3D.GEN, orig = GEN.fence, M = (cm) => cm / 100;
  const ground = (p, x, y) => { try { const g = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, x, y) : -45; return isFinite(g) ? g : -45; } catch (e) { return -45; } };
  const MATC = new Map();
  const mkTex = (kind) => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    x.clearRect(0, 0, 128, 128);
    if (kind === 'wood') { for (let i = 0; i < 8; i++) { const g = 150 + Math.floor(rnd() * 90); x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect(i * 16 + 1, 0, 14, 128); x.fillStyle = 'rgba(0,0,0,0.12)'; for (let k = 0; k < 6; k++) x.fillRect(i * 16 + 2 + rnd() * 10, rnd() * 120, 1, 8 + rnd() * 24); } }
    else if (kind === 'slat') { for (let i = 0; i < 8; i++) { x.fillStyle = '#e8e8e8'; x.fillRect(i * 16 + 1, 0, 11, 128); x.fillStyle = '#b4b4b4'; x.fillRect(i * 16 + 1, 0, 2, 128); } }
    else if (kind === 'louver') { for (let i = 0; i < 8; i++) { const gr = x.createLinearGradient(0, i * 16, 0, i * 16 + 11); gr.addColorStop(0, '#f2f2f2'); gr.addColorStop(1, '#a8a8a8'); x.fillStyle = gr; x.fillRect(0, i * 16 + 1, 128, 11); } }
    else { x.strokeStyle = '#f0f0f0'; x.lineWidth = kind === 'panel' ? 3 : 2; for (let i = 0; i <= 10; i++) { x.beginPath(); x.moveTo(i * 12.8, 0); x.lineTo(i * 12.8, 128); x.stroke(); } for (let j = 0; j <= 5; j++) { x.beginPath(); x.moveTo(0, j * 25.6); x.lineTo(128, j * 25.6); x.stroke(); } }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.userData = { cached: true };
    return t;
  };
  const TILE = { wood: [0.8, 1.0], slat: [0.4, 1.0], louver: [1.0, 0.64], mesh: [0.5, 1.0], panel: [0.5, 1.0] }; // [u, v] m / tekstūros plytelė
  const alphaMat = (kind, col) => {
    const k = kind + '|' + col;
    if (!MATC.has(k)) {
      const t = mkTex(kind), m = new T.MeshStandardMaterial({ map: t, color: new T.Color(col), alphaTest: 0.4, side: T.DoubleSide, roughness: kind === 'wood' ? 0.8 : 0.45, metalness: kind === 'wood' ? 0 : 0.55 });
      m.userData.cached = true; MATC.set(k, m);
    }
    return MATC.get(k);
  };
  const solid = (col, o) => { const k = 's|' + col + JSON.stringify(o || {}); if (!MATC.has(k)) { const m = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(col), roughness: 0.7 }, o || {})); m.userData.cached = true; MATC.set(k, m); } return MATC.get(k); };
  class Acc { // geometrijos kaupiklis pagal medžiagą
    constructor() { this.m = new Map(); }
    get(mat) { if (!this.m.has(mat)) this.m.set(mat, { pos: [], uv: [], nor: [] }); return this.m.get(mat); }
    quad(mat, A, B, C, D, uvs, nrm) { const g = this.get(mat); [[A, 0], [B, 1], [C, 2], [A, 0], [C, 2], [D, 3]].forEach(([q, i]) => { g.pos.push(q[0], q[1], q[2]); g.uv.push(uvs[i][0], uvs[i][1]); g.nor.push(nrm[0], nrm[1], nrm[2]); }); }
    meshes(group) {
      this.m.forEach((g, mat) => {
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(g.pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(g.uv, 2)); geo.setAttribute('normal', new T.Float32BufferAttribute(g.nor, 3));
        const me = new T.Mesh(geo, mat); me.castShadow = true; me.receiveShadow = true; me.userData.disposable = true; me.userData.followsGround = true; group.add(me);
      });
    }
  }
  /** Vertikali plokštė / dėžė tarp plano taškų a, b (cm): apačia y0, viršus y1 (m, absoliutūs), storis th (cm); thin=true – tik viena dvipusė plokštuma. */
  function span(acc, mat, a, b, y0a, y1a, y0b, y1b, th, uT, vT, thin, edgeMat) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1) return;
    const ux = dx / L, uy = dy / L, nx = -uy, ny = ux, h = th / 2, Lm = M(L);
    const P = (s, side, y) => [M(a[0] + ux * s + nx * side), y, M(a[1] + uy * s + ny * side)];
    const yb0 = Math.min(y0a, y0b), uv = (s, y) => [M(s) / uT, (y - yb0) / vT];
    const sides = thin ? [0] : [h, -h];
    sides.forEach((sd, k) => {
      const A = P(0, sd, y0a), B = P(L, sd, y0b), C = P(L, sd, y1b), D = P(0, sd, y1a), nr = thin ? [nx, 0, ny] : (k === 0 ? [nx, 0, ny] : [-nx, 0, -ny]);
      acc.quad(mat, A, B, C, D, [uv(0, y0a), uv(L, y0b), uv(L, y1b), uv(0, y1a)], nr);
    });
    if (!thin) {
      const em = edgeMat || mat;
      acc.quad(em, P(0, h, y1a), P(L, h, y1b), P(L, -h, y1b), P(0, -h, y1a), [[0, 0], [Lm / uT, 0], [Lm / uT, M(th) / vT], [0, M(th) / vT]], [0, 1, 0]);
      acc.quad(em, P(0, -h, y0a), P(0, -h, y1a), P(0, h, y1a), P(0, h, y0a), [[0, 0], [1, 0], [1, 1], [0, 1]], [-ux, 0, -uy]);
      acc.quad(em, P(L, h, y0b), P(L, h, y1b), P(L, -h, y1b), P(L, -h, y0b), [[0, 0], [1, 0], [1, 1], [0, 1]], [ux, 0, uy]);
    }
  }
  const brickMat = () => (N.IsoreKit && N.IsoreKit.matOf ? N.IsoreKit.matOf('fac-brick-red') : solid('#9a4a34'));
  const fcolOf = (p, o, F) => { let pr = null; try { pr = o.cfg.product && N.Core.site.fenceProd ? N.Core.site.fenceProd.row(o.cfg.product) : null; } catch (e) { pr = null; } const pc = pr && (pr.colors || []).find((c) => c.hex); return (pc && pc.hex) || F.color || '#3b3f45'; };

  GEN.fence = function (p, o, D) {
    const F = (N.FENCES || {})[o.cfg.family] || {};
    if (!F.style || F.style === 'hedge' || !['wood', 'slat', 'louver', 'mesh', 'panel', 'brick'].includes(F.style)) return orig.call(this, p, o, D);
    try {
      const g = new T.Group(), q = (D && D.q) || {}, pts = o.geom.pts, closed = !!o.geom.closed, h = M(o.cfg.h || 150), fcol = fcolOf(p, o, F), acc = new Acc(), st = F.style;
      const S = q.postsS || [], Ltot = (q.len || 0) * 100, inRun = (m) => (q.runs || []).some(([s0, s1]) => (m >= s0 && m <= s1) || (m - Ltot >= s0 && m - Ltot <= s1));
      const brick = st === 'brick', steel = solid(brick ? '#bdbab3' : '#2f3338', { metalness: brick ? 0 : 0.5, roughness: brick ? 0.85 : 0.45 }), wood = solid(st === 'wood' ? fcol : '#6e5238', { roughness: 0.85 }), conc = solid('#a9a7a1', { roughness: 0.9 });
      const bm = brick ? brickMat() : null, am = !brick ? alphaMat(st, st === 'wood' ? '#ffffff' : fcol) : null;
      if (am && st === 'wood') am.color.set(fcol);
      const tile = TILE[st] || [0.5, 1];
      const gy = (pt) => M(ground(p, pt[0], pt[1]));
      for (let i = 0; i < S.length - (closed ? 0 : 1); i++) {
        const s0 = S[i], s1 = i + 1 < S.length ? S[i + 1] : S[0] + Ltot, m = (s0 + s1) / 2;
        if (!inRun(m)) continue;
        const a = N.Core.site.pointAt(pts, closed, s0), b = N.Core.site.pointAt(pts, closed, s1 % Ltot);
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 5) continue;
        const ga = gy(a), gb = gy(b);
        if (brick) { span(acc, bm, a, b, ga - 0.1, ga + h, gb - 0.1, gb + h, 24, 1, 1, false); span(acc, conc, a, b, ga + h, ga + h + 0.06, gb + h, gb + h + 0.06, 30, 1, 1, false); }
        else {
          const pl = 0.18; // pamatėlis
          if (st !== 'mesh' && st !== 'panel') span(acc, conc, a, b, ga - 0.05, ga + pl, gb - 0.05, gb + pl, 10, 1, 1, false);
          span(acc, am, a, b, ga + (st === 'mesh' || st === 'panel' ? 0.04 : pl), ga + h - 0.04, gb + (st === 'mesh' || st === 'panel' ? 0.04 : pl), gb + h - 0.04, 3, tile[0], tile[1], true);
          span(acc, steel, a, b, ga + h - 0.05, ga + h, gb + h - 0.05, gb + h, 4, 1, 1, false);                   // viršutinė sija
          if (st === 'wood') { span(acc, wood, a, b, ga + 0.32, ga + 0.36, gb + 0.32, gb + 0.36, 5, 1, 1, false); span(acc, wood, a, b, ga + h - 0.38, ga + h - 0.34, gb + h - 0.38, gb + h - 0.34, 5, 1, 1, false); }
        }
      }
      // stulpai
      const dirAt = (s) => { const A = N.Core.site.pointAt(pts, closed, Math.max(0, s - 20)), B = N.Core.site.pointAt(pts, closed, Math.min(Ltot, s + 20)); const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };
      (q.postsAt || []).forEach((v, k) => {
        const s = S[k] != null ? S[k] : 0, d = dirAt(s), gv = gy(v), w = brick ? 19 : st === 'wood' ? 5 : 4, a2 = [v[0] - d[0] * w, v[1] - d[1] * w], b2 = [v[0] + d[0] * w, v[1] + d[1] * w];
        if (brick) { span(acc, bm, a2, b2, gv - 0.1, gv + h + 0.12, gv - 0.1, gv + h + 0.12, 38, 1, 1, false); span(acc, conc, [v[0] - d[0] * 23, v[1] - d[1] * 23], [v[0] + d[0] * 23, v[1] + d[1] * 23], gv + h + 0.12, gv + h + 0.19, gv + h + 0.12, gv + h + 0.19, 46, 1, 1, false); }
        else span(acc, st === 'wood' ? wood : steel, a2, b2, gv - 0.05, gv + h + 0.06, gv - 0.05, gv + h + 0.06, 2 * w, 1, 1, false);
      });
      acc.meshes(g);
      return g;
    } catch (e) { console.warn('isore-tvoros', e); return orig.call(this, p, o, D); }
  };

  /* ---------- Vartai: stumdomi (vienas ilgas skydas ant bėgio + automatika); varstomus piešia i-env.js ---------- */
  N.IsoreGate = {
    build(c, GE, FN) {
      const p = c.p, s = p.site || {};
      if (s.fenceGate === 'swing' || !FN || !FN.style || FN.style === 'hedge') return false;
      const st = FN.style, h = M(s.fenceH || 150) * 0.96, acc = new Acc(), g = new T.Group();
      const col = FN.color || '#3b3f45', len = GE.g1 - GE.g0, off = -14; // už linijos – sklypo viduje
      const at = (t, d) => [GE.a[0] + GE.u[0] * t + GE.n[0] * d, GE.a[1] + GE.u[1] * t + GE.n[1] * d];
      const gy = (pt) => M(ground(p, pt[0], pt[1])), a = at(GE.g0, off), b = at(GE.g1, off), ga = gy(a), gb = gy(b), steel = solid('#2b2d30', { metalness: 0.55, roughness: 0.4 });
      const kind = st === 'brick' ? 'louver' : st;
      const am = kind === 'mesh' || kind === 'panel' ? alphaMat('slat', col) : alphaMat(kind === 'wood' ? 'wood' : kind, kind === 'wood' ? (FN.color || '#8b6142') : col);
      if (kind === 'wood') am.color.set(FN.color || '#8b6142');
      const tile = TILE[kind === 'mesh' || kind === 'panel' ? 'slat' : kind] || [0.5, 1];
      const y0a = ga + 0.14, y0b = gb + 0.14, y1a = ga + 0.14 + h - 0.14, y1b = gb + 0.14 + h - 0.14;
      span(acc, am, a, b, y0a + 0.05, y1a - 0.05, y0b + 0.05, y1b - 0.05, 3, tile[0], tile[1], true);                          // užpildas
      span(acc, steel, a, b, y0a, y0a + 0.06, y0b, y0b + 0.06, 5, 1, 1, false); span(acc, steel, a, b, y1a - 0.06, y1a, y1b - 0.06, y1b, 5, 1, 1, false); // apatinė / viršutinė sija
      const aE = at(GE.g0 + 6, off), bE = at(GE.g1 - 6, off);
      span(acc, steel, a, aE, y0a, y1a, y0a, y1a, 5, 1, 1, false); span(acc, steel, bE, b, y0b, y1b, y0b, y1b, 5, 1, 1, false);
      // bėgis ir atrama: leidžiasi už angos (ilgis = skydo ilgis), vedimo stulpai
      const r0 = at(GE.g0 - 10, off + 2), r1 = at(GE.g1 + 10, off + 2);
      span(acc, steel, r0, r1, ga + 0.02, ga + 0.07, gb + 0.02, gb + 0.07, 6, 1, 1, false);
      for (const t of [GE.g0 - 40, GE.g1 + 40]) { const q = at(t, off - 6), v = gy(q); span(acc, steel, [q[0] - GE.u[0] * 5, q[1] - GE.u[1] * 5], [q[0] + GE.u[0] * 5, q[1] + GE.u[1] * 5], v, v + h + 0.1, v, v + h + 0.1, 10, 1, 1, false); }
      // vartų stulpai (angos kraštuose): mūrinė tvora – mūriniai, kitaip – plieniniai
      for (const t of [GE.g0 - 12, GE.g1 + 12]) { const q = at(t, 0), v = gy(q), br = st === 'brick'; span(acc, br ? brickMat() : steel, [q[0] - GE.u[0] * (br ? 19 : 7), q[1] - GE.u[1] * (br ? 19 : 7)], [q[0] + GE.u[0] * (br ? 19 : 7), q[1] + GE.u[1] * (br ? 19 : 7)], v - 0.05, v + h + 0.22, v - 0.05, v + h + 0.22, br ? 38 : 14, 1, 1, false); }
      if (s.fenceAuto !== false) { // automatika: pavara (dėžė ant pamato), fotoelementai ties anga, signalinė lemputė
        const mq = at(GE.g1 + 22, off - 18), mv = gy(mq);
        span(acc, steel, [mq[0] - GE.u[0] * 22, mq[1] - GE.u[1] * 22], [mq[0] + GE.u[0] * 22, mq[1] + GE.u[1] * 22], mv, mv + 0.42, mv, mv + 0.42, 22, 1, 1, false);
        span(acc, solid('#d8d8d4', { roughness: 0.4 }), [mq[0] - GE.u[0] * 22, mq[1] - GE.u[1] * 22], [mq[0] + GE.u[0] * 22, mq[1] + GE.u[1] * 22], mv + 0.42, mv + 0.46, mv + 0.42, mv + 0.46, 24, 1, 1, false);
        for (const t of [GE.g0 - 8, GE.g1 + 8]) { const q = at(t, off + 12), v = gy(q); span(acc, solid('#e8e6df', { roughness: 0.5 }), [q[0] - 2, q[1] - 2], [q[0] + 2, q[1] + 2], v + 0.55, v + 0.67, v + 0.55, v + 0.67, 4, 1, 1, false); }
        const lq = at(GE.g1 + 12, 0), lv = gy(lq);
        span(acc, solid('#ffb347', { emissive: '#ff8a00', emissiveIntensity: 0.8, roughness: 0.3 }), [lq[0] - 3, lq[1] - 3], [lq[0] + 3, lq[1] + 3], lv + h + 0.22, lv + h + 0.32, lv + h + 0.22, lv + h + 0.32, 6, 1, 1, false);
      }
      acc.meshes(g);
      Object.assign(g.userData, { disposable: true, stage: 'ground', part: 'env-gate', level: 0, gateType: 'sliding' });
      c.view.root.add(g); c.R.push(g); c.leaves = [];
      c.keep.push({ pts: [at(GE.g0, -10), at(GE.g1, -10), at(GE.g1, 40), at(GE.g0, 40)], pad: 20 });
      return true;
    },
  };
})();
