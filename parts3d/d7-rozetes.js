  /* ================= INTERJERAS (S1 kritika): rozetės ir jungikliai – visada matomi (ne tik ėjimo režime) =================
     Duomenys: N.Eng.view(p) taškai (t 'socket' | 'switch' | 'switch2', x / y – ant sienos, z – aukštis nuo grindų, ang – į kambarį, n – modulių skaičius,
     grp 'wet' | 'out' – IP44 (tos pačios plokštelės; skirtumas – tik sąmatoje)). Aukštas = 2 InstancedMesh (rozetės, jungikliai); plokštelė 8 × 8 cm, dvigubos – du moduliai, rozetė – lizdas su dviem kaiščių angomis,
     jungiklis – su pakeliamu klavišu. Kiekvienas taškas prilipdomas prie tikro sienos paviršiaus (storis – iš N.levelGeom). Jokių išorinių išteklių. */
  const rzCache = new WeakMap();
  function rzPoints(p) {
    const c = rzCache.get(p), key = (p._rev || 0) + ':' + p.items.length + ':' + p.openings.length + ':' + p.rooms.length;
    if (c && c.key === key) return c.pts;
    let pts = [];
    try {
      const v = N.Eng && N.Eng.view ? N.Eng.view(p) : null;
      if (v) for (const k of Object.keys(v)) if (Array.isArray(v[k])) for (const q of v[k]) if (q && q.wall && (q.t === 'socket' || q.t === 'switch' || q.t === 'switch2') && isFinite(q.x) && isFinite(q.y)) pts.push(q);
      pts = rzOutOfOpenings(p, pts);
    } catch (e) { console.error('3D: rozetės', e); pts = []; }
    rzCache.set(p, { key, pts });
    return pts;
  }
  /** KVP: taškas durų ar lango angoje perkeliamas išilgai sienos už angos krašto (14 cm), į tą pusę, kuri arčiau ir laisva; kai abi
   *  pusės užimtos – ant artimiausios laisvos vietos kitoje sienoje toje pačioje patalpoje. Grąžina naują sąrašą (N.Eng taškai nekeičiami). */
  function rzOutOfOpenings(p, pts) {
    const geo = {}, G = N.G;
    const lg = (l) => { if (!(l in geo)) { try { geo[l] = N.levelGeom(p, l); } catch (e) { geo[l] = null; } } return geo[l]; };
    const inOpening = (l, x, y, z, m) => p.openings.some((a) => {
      if ((a.level || 0) !== l || (a.kind !== 'window' && a.kind !== 'door')) return false;
      const s = a.sill || 0;
      return z > s - 4 && z < s + (a.h || 210) + 4 && Math.hypot(a.x - x, a.y - y) < a.w / 2 + m;
    });
    return pts.map((q) => {
      const l = q.level || 0, z = q.z || 30;
      if (!inOpening(l, q.x, q.y, z, 2)) return q;
      const g = lg(l);
      if (!g) return q;
      const a = (q.ang || 0) * Math.PI / 180, nx = Math.cos(a), ny = Math.sin(a);
      const room = p.rooms.find((r) => (r.level || 0) === l && r.pts && G.inPoly([q.x + nx * 15, q.y + ny * 15], r.pts));
      let best = null;
      for (const w of g.walls) {
        const L = G.dist(w.a, w.b);
        if (L < 20 || w.kind === 'fence') continue;
        const ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L;
        for (let s = 8; s <= L - 8; s += 4) {
          const x = w.a[0] + ux * s, y = w.a[1] + uy * s, d = Math.hypot(x - q.x, y - q.y);
          if (best && d >= best.d) continue;
          // pusė į patalpą: ta pati patalpa kaip pradinio taško
          const half = (w.t || 12) / 2;
          let sx = -uy, sy = ux;
          const inR = (k) => !room || G.inPoly([x + sx * k * (half + 6), y + sy * k * (half + 6)], room.pts);
          if (!inR(1)) { if (!inR(-1)) continue; sx = -sx; sy = -sy; } else if (!room && sx * nx + sy * ny < 0) { sx = -sx; sy = -sy; }
          const px = x + sx * half, py = y + sy * half;
          if (inOpening(l, px, py, z, 10)) continue;
          best = { d, x: px, y: py, ang: Math.round((Math.atan2(sy, sx) * 180) / Math.PI) };
        }
      }
      return best && best.d < 260 ? Object.assign({}, q, { x: Math.round(best.x), y: Math.round(best.y), ang: best.ang }) : q;
    });
  }
  /** Prilipdo tašką prie artimiausios sienos paviršiaus: grąžina { x, y } (cm) tikrame sienos paviršiuje. */
  function rzSnap(g, q, nx, ny) {
    let best = null;
    for (const w of g.walls) {
      const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((q.x - w.a[0]) * dx + (q.y - w.a[1]) * dy) / L2));
      const d = Math.hypot(q.x - w.a[0] - t * dx, q.y - w.a[1] - t * dy);
      if (!best || d < best.d) best = { d, half: (w.t || 12) / 2 };
    }
    if (!best || best.d > 60) return { x: q.x, y: q.y };
    const shift = best.d - best.half; // > 0: taškas „ore“ prieš sieną
    return { x: q.x - nx * shift, y: q.y - ny * shift };
  }
  function rzGeo(kind) {
    const parts = [], add = (geo, col, x, y, z) => { geo = geo.toNonIndexed(); geo.translate(x, y, z); const n = geo.attributes.position.count, c = new Float32Array(n * 3), cc = new T.Color(col); for (let i = 0; i < n; i++) { c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; } geo.setAttribute('color', new T.BufferAttribute(c, 3)); parts.push(geo); };
    add(new T.BoxGeometry(0.08, 0.08, 0.01), '#f5f5f2', 0, 0, 0.005);
    if (kind === 'socket') {
      const ring = new T.CylinderGeometry(0.026, 0.026, 0.004, 20); ring.rotateX(Math.PI / 2); add(ring, '#e4e4e0', 0, 0, 0.012);
      for (const sx of [-0.011, 0.011]) { const h = new T.CylinderGeometry(0.0033, 0.0033, 0.003, 8); h.rotateX(Math.PI / 2); add(h, '#2a2a2c', sx, 0, 0.0135); }
      for (const sy of [-0.019, 0.019]) add(new T.BoxGeometry(0.008, 0.002, 0.003), '#9a9a96', 0, sy, 0.0135);
    } else add(new T.BoxGeometry(0.052, 0.052, 0.004), '#ececE8', 0, 0, 0.012);
    const pos = [], nor = [], col = [];
    for (const g of parts) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); col.push(...g.attributes.color.array); }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    parts.forEach((g) => g.dispose());
    return geo;
  }
  function buildSockets(ctx, li) {
    const p = ctx.p, pts = rzPoints(p).filter((q) => (q.level || 0) === li);
    if (!pts.length) return;
    let g = null; try { g = N.levelGeom(p, li); } catch (e) { g = null; }
    if (!g) return;
    const z0 = zOf(p, li), list = { socket: [], switch: [] };
    // sieniniai veidrodžiai: rozetė / jungiklis už veidrodžio nebraižomas (plokštumos nesutaptų – z-kova)
    const mir = p.items.filter((it) => (it.level || 0) === li && /^(mirror|hall-mirror|mirror-cab|ik-mirror)/.test(it.cat)).map((it) => { const dm = N.itemDims(it), def = (N.ITEMS || {})[it.cat] || {}, zb = it.z != null ? it.z : (def.z || 0); return { P: N.G.itemPts(it, dm.w + 6, dm.d + 14), z0: zb - 4, z1: zb + dm.h + 4 }; });
    for (const q of pts) {
      if (mir.some((m) => (q.z || 30) >= m.z0 && (q.z || 30) <= m.z1 && N.G.inPoly([q.x, q.y], m.P))) continue;
      const a = (q.ang || 0) * Math.PI / 180, nx = Math.cos(a), ny = Math.sin(a), s = rzSnap(g, q, nx, ny);
      // S45: taškas, patekęs ant lango stiklo / rėmo (pagal aukštį ir ilgį sienoje), pastumiamas į šoną nuo rėmo; po palange (z < palangė − 6) paliekamas
      const tx0 = -ny, ty0 = nx;
      for (let pass = 0; pass < 2; pass++) for (const o of p.openings) {
        if (o.kind !== 'window' || (o.level || 0) !== li) continue;
        const zq = q.z || 30, sill = o.sill || 0;
        if (zq < sill - 6 || zq > sill + (o.h || 120) + 6) continue;
        const dx = s.x - o.x, dy = s.y - o.y, along = dx * tx0 + dy * ty0, off = dx * nx + dy * ny;
        if (Math.abs(off) > 30 || Math.abs(along) > o.w / 2 + 6) continue;
        const sg = along >= 0 ? 1 : -1, need = o.w / 2 + 12 - Math.abs(along);
        s.x += tx0 * sg * need; s.y += ty0 * sg * need;
      }
      const n = q.t === 'switch2' ? 2 : q.t === 'socket' ? Math.max(1, Math.min(3, q.n || 1)) : 1, kind = q.t === 'socket' ? 'socket' : 'switch', tx = -ny, ty = nx; // tx, ty – išilgai sienos
      for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 8.2; list[kind].push({ x: s.x + tx * o + nx * 0.05, y: s.y + ty * o + ny * 0.05, z: q.z || 30, a }); }
    }
    for (const kind of ['socket', 'switch']) {
      const L = list[kind]; if (!L.length) continue;
      const m = new T.InstancedMesh(rzGeo(kind), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0 }), L.length), o = new T.Object3D();
      L.forEach((s, i) => { o.position.set(M(s.x), z0 + M(s.z), M(s.y)); o.rotation.set(0, Math.atan2(Math.cos(s.a), Math.sin(s.a)), 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix);  });
      m.instanceMatrix.needsUpdate = true;
      m.castShadow = false; m.receiveShadow = false; m.name = 'rozetes-' + kind;
      Object.assign(m.userData, { stage: 'interior', level: li, part: 'sockets', disposable: true });
      ctx.root.add(m);
    }
  }
  (function () {
    const orig = buildOpenings;
    buildOpenings = function (ctx, li) {
      orig.apply(this, arguments);
      const k = (ctx.rzDone = ctx.rzDone || {});
      if (k[li]) return;
      k[li] = true;
      try { buildSockets(ctx, li); } catch (e) { console.error('3D: rozetės ' + li, e); }
    };
  })();
  N.Rozetes = { points: rzPoints, build: buildSockets };
