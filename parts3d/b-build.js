
  /* ================= Pastato statyba iš modelio ================= */
  const LVL = (p, idx) => N.getLevel(p, idx) || { idx, height: 280, slab: 30 };
  const zOf = (p, idx) => N.levelZ(p, idx); // cm

  function roomAt(rooms, pt) {
    for (const r of rooms) if (G.inPoly(pt, r.pts)) return r;
    return null;
  }
  function defaultTile(r) {
    const t = N.ROOM_TYPES[r.type] || {};
    if (!t.wet || r.type === 'sauna') return null;
    if (r.type === 'bath') return { mat: 'tile-white-big', h: 'full' };
    return { mat: 'tile-white-big', h: 120 };
  }
  /** Sienos pusės atkarpos [s0, s1] padalijimas pagal gretimą kambarį (žingsnis 20 cm, ribos tikslinamos iki 0,5 cm). */
  function finishSegs(rooms, w, u, n, sg, t, s0, s1, room0) {
    const off = t / 2 + 15;
    const at = (s) => roomAt(rooms, [w.a[0] + u[0] * s + n[0] * sg * off, w.a[1] + u[1] * s + n[1] * sg * off]);
    const a = s0 + 1, b = s1 - 1;
    if (b - a < 40) { // kritika 1500 #6 (37): trumpas sienos gabalas (tarp durų) – patalpa pagal paties gabalo vidurį prie sienos paviršiaus, ne pagal sienos vidurį (buvo vonios plytelės miegamajame)
      const sm = (s0 + s1) / 2, o2 = t / 2 + 4, r2 = roomAt(rooms, [w.a[0] + u[0] * sm + n[0] * sg * o2, w.a[1] + u[1] * sm + n[1] * sg * o2]);
      return [{ s0, s1, room: r2 || room0 }];
    }
    const out = [];
    let cs = s0, cr = at(a), prevS = a;
    const step = 20;
    for (let s = a + step; ; s += step) {
      const ss = Math.min(s, b);
      const r = at(ss);
      if (r !== cr) {
        let lo = prevS, hi = ss;
        while (hi - lo > 0.5) { const m = (lo + hi) / 2; if (at(m) === cr) lo = m; else hi = m; }
        out.push({ s0: cs, s1: (lo + hi) / 2, room: cr });
        cs = (lo + hi) / 2; cr = r;
      }
      prevS = ss;
      if (ss >= b) break;
    }
    out.push({ s0: cs, s1, room: cr });
    return out;
  }
  function wallMatId(r) {
    if (r.wall) return r.wall;
    if (r.type === 'sauna') return 'ceil-wood-light';
    return (N.ROOM_TYPES[r.type] || {}).wall || 'paint-white';
  }
  function floorMatId(r) { return r.floor || (N.ROOM_TYPES[r.type] || {}).floor || 'fl-oak-natural'; }

  function stairsItems(p, li) {
    return p.items.filter((it) => it.level === li && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs && !(N.stairPartial && N.stairPartial(it))); // pusaukščio laiptai – be angos
  }
  function itemFoot(it) { const d = N.itemDims(it); return G.itemPts(it, d.w, d.d); }

  /* ---------- Reljefas (terrain.js) ---------- */
  const groundCm = (p, x, y) => (N.Terrain ? N.Terrain.ground(p, x, y) : TERRAIN_Y * 100);
  const GY = (p, x, y) => M(groundCm(p, x, y));
  /** Terasos viršus (cm): aukščiausias žemės taškas po ja + 16 cm. */
  function terraceTopCm(p, r) {
    let z = -Infinity;
    r.pts.forEach((q) => (z = Math.max(z, groundCm(p, q[0], q[1]))));
    const c = G.centroid(r.pts);
    return Math.max(z, groundCm(p, c[0], c[1])) + 16;
  }
  /** Daugiakampis, uždėtas ant reljefo (trikampiai smulkinami iki ~1,2 m). */
  function drapeGeo(p, pts, lift) {
    const faces = T.ShapeUtils.triangulateShape(pts.map((q) => new T.Vector2(q[0], q[1])), []);
    const tris = [];
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const sub = (a, b, c, k) => {
      const l = Math.max(G.dist(a, b), G.dist(b, c), G.dist(c, a));
      if (l > 120 && k < 7) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); sub(a, ab, ca, k + 1); sub(ab, b, bc, k + 1); sub(ca, bc, c, k + 1); sub(ab, bc, ca, k + 1); }
      else tris.push(a, b, c);
    };
    faces.forEach((f) => sub(pts[f[0]], pts[f[1]], pts[f[2]], 0));
    const hc = new Map();
    const h = (q) => { const k = q[0].toFixed(1) + ',' + q[1].toFixed(1); if (!hc.has(k)) hc.set(k, GY(p, q[0], q[1]) + lift); return hc.get(k); };
    const pos = [], uv = [];
    for (let i = 0; i < tris.length; i += 3) {
      let a = tris[i], b = tris[i + 1], c = tris[i + 2];
      if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) { const t = b; b = c; c = t; }
      for (const q of [a, b, c]) { pos.push(M(q[0]), h(q), M(q[1])); uv.push(M(q[0]), -M(q[1])); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }

  /* ---------- Sienos ---------- */
  function buildWalls(ctx, li) {
    const { p, batch } = ctx;
    const L = LVL(p, li);
    const g = N.levelGeom(p, li);
    const z0 = zOf(p, li);
    const rooms = g.rooms;
    const byWall = new Map();
    for (const at of g.openings) {
      if (!at.wall) continue;
      if (!byWall.has(at.wall)) byWall.set(at.wall, []);
      byWall.get(at.wall).push(at);
    }
    const walls = g.walls.filter((w) => w.kind !== 'fence');
    const basement = li < 0;
    let pileCtx = null; // S5: poliai (PAM-03)
    const facadeId = N.Core && N.Core.facade ? N.Core.facade.levelMat(p, li) : li >= 1 && p.exterior.upper ? p.exterior.upper : p.exterior.facade;
    const facM0 = matOf(facadeId, { overlay: true });
    const reveal = finMat(N.MAT && N.MAT['paint-white'] ? 'paint-white' : 'reveal'); // KRITIKAS K32: angokraštis glaistytas ir dažytas (sienos dažai), ne pilkas šiurkštus tinkas

    const touches = (w, end) => {
      let best = 0;
      const u = [(w.b[0] - w.a[0]), (w.b[1] - w.a[1])];
      const lu = Math.hypot(u[0], u[1]) || 1;
      for (const o of walls) {
        if (o === w) continue;
        for (const q of [o.a, o.b]) {
          if (G.dist(q, end) < 1.5) {
            const v = [o.b[0] - o.a[0], o.b[1] - o.a[1]];
            const lv = Math.hypot(v[0], v[1]) || 1;
            const c = Math.abs((u[0] * v[0] + u[1] * v[1]) / (lu * lv));
            if (c < 0.995) best = Math.max(best, c < 0.7072 ? 1 : Math.tan(Math.acos(c) / 2)); // P (apvalios sienos): beveik tiesioje sandūroje – nuožambos ilgis (t/2)·tan(φ/2), ne t/2 (kitaip briaunos kyšo)
          }
        }
      }
      return best;
    };

    // akcentinė siena (r.accent): ilgiausia kambario siena, pirmenybė be angų
    const accentW = new Map();
    if (rooms.some((r) => r.accent)) for (const w of walls) {
      const Lw = G.dist(w.a, w.b);
      if (Lw < 2) continue;
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
      const mid = [w.a[0] + u[0] * Lw / 2, w.a[1] + u[1] * Lw / 2], off = w.t / 2 + 15;
      const sc = Lw * ((byWall.get(w) || []).length ? 0.3 : 1);
      for (const rm of [roomAt(rooms, [mid[0] + n[0] * off, mid[1] + n[1] * off]), roomAt(rooms, [mid[0] - n[0] * off, mid[1] - n[1] * off])]) {
        if (rm && rm.accent && N.MAT[rm.accent] && (!accentW.has(rm) || accentW.get(rm).s < sc)) accentW.set(rm, { w, s: sc });
      }
    }
    const wallMatFor = (room, w) => (room.sideMat && N.roomSideMat && N.roomSideMat(room, w.a, w.b)) || (room.accent && accentW.has(room) && accentW.get(room).w === w ? room.accent : wallMatId(room)); // r.sideMat – atskirai nudažyta pusė

    // KRITIKAS S11: patalpose po laiptų anga (ir dvigubo aukščio) lubų nėra – sienos apdaila iki perdangos viršaus, ne plikas blokelis virš lubų linijos
    const stIt = N.getLevel(p, li + 1) ? stairsItems(p, li) : [], holeRoom = new Set(rooms.filter((r) => stIt.some((it) => G.inPoly([it.x, it.y], r.pts))));
    for (const w of walls) {
      const Lw = G.dist(w.a, w.b);
      if (Lw < 2) continue;
      // Modulis C: sienos fasado zona (N.Core.facade.wallMat – akcentai, wallProps.fac, 3D dažymas ex.wallFac); be modulio – kaip anksčiau
      const FZ = N.Core && N.Core.facade;
      const fz = w.ext && FZ ? FZ.wallMat(p, li, w) : null;
      const facW = fz ? (fz.mat !== facadeId ? fz.mat : null) : w.ext && N.wallFacade ? N.wallFacade(p, li, w.a, w.b) : null; // atskirai nudažyta išorinė siena (3D dažymas)
      const partyW = w.ext && N.Party && N.Party.is(p, w); // FABLE-B (Aruodo 6): bendra siena su kaimynu – be fasado apdailos
      const facM = partyW ? matOf('raw-block') : facW ? matOf(facW, { overlay: true }) : facM0;
      const zRole = fz ? fz.role : 'main';
      const fSpan = w.ext && FZ && li >= 0 ? FZ.faceSpan(p, li, w) : null;
      const PZ = FZ && li === 0 && w.ext ? FZ.plinthInfo(p, fz ? fz.mat : facadeId) : null;
      const plExt = PZ && PZ.ext > 0 ? PZ.ext : 0; // cokolis virš grindų (cm)
      const plM = PZ ? (PZ.mat ? matOf(PZ.mat, { overlay: true }) : plain(PZ.color, { roughness: 0.85 })) : null;
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
      const n = [-u[1], u[0]];
      const oN = fSpan ? FZ.outward(p, li, w) : null, sgOut = oN ? (oN[0] * n[0] + oN[1] * n[1] > 0 ? 1 : -1) : 0; // išorinė pusė
      const t = w.t;
      const hcm = w.ext ? L.height + L.slab : L.height;
      const hasUp = !!N.getLevel(p, li + 1);
      const mid = [w.a[0] + u[0] * Lw / 2, w.a[1] + u[1] * Lw / 2];
      const off = t / 2 + 15;
      const rPos = roomAt(rooms, [mid[0] + n[0] * off, mid[1] + n[1] * off]);
      const rNeg = roomAt(rooms, [mid[0] - n[0] * off, mid[1] - n[1] * off]);
      const e0 = (t / 2) * touches(w, w.a), e1 = (t / 2) * touches(w, w.b);
      const stage = basement ? 'found' : 'shell:' + li;
      const meta = { stage, level: li, part: 'wall', baseY: M(z0), pick: { kind: 'wallbatch', level: li } };
      const rawId = basement ? 'raw-concrete' : w.ext ? 'raw-block' : 'raw-gk';
      const raw = matOf(rawId);

      // angos
      const ops = (byWall.get(w) || []).map((at) => {
        const o = at.o;
        const op = { s0: at.along - o.w / 2, s1: at.along + o.w / 2, y0: Math.max(0, o.sill || 0), y1: Math.min(hcm, (o.sill || 0) + o.h), o };
        if (N.Arch && N.Arch.on(o)) { op.arch = true; op.ys = Math.min(op.y1, (o.sill || 0) + N.Arch.spring(o)); op.at = at.along; } // P: arka – angokraštis iki lanko pradžios
        return op;
      });
      // KRITIKAS K22: vitrina per du aukštus – apatinio aukšto anga, siekianti aukščiau jo perdangos, tęsiasi ir šio aukšto sienoje (be stiklo – jį piešia apatinis aukštas)
      if (li > 0 && w.ext) {
        const Lb = N.getLevel(p, li - 1);
        if (Lb) for (const o of p.openings || []) {
          if ((o.level || 0) !== li - 1 || o.kind !== 'window' || !((o.sill || 0) + o.h > Lb.height + (Lb.slab || 0) + 1)) continue;
          const pr = G.proj(w.a, w.b, [o.x, o.y]);
          if (!pr || pr.d > t / 2 + 5) continue;
          const al = (o.x - w.a[0]) * u[0] + (o.y - w.a[1]) * u[1];
          if (al < -1 || al > Lw + 1) continue;
          const top = Math.min(hcm, (o.sill || 0) + o.h - Lb.height - (Lb.slab || 0));
          if (top > 5) ops.push({ s0: al - o.w / 2, s1: al + o.w / 2, y0: 0, y1: top, o: { id: o.id + '~', kind: 'window', w: o.w, h: top, sill: 0, carry: true } });
        }
      }
      // S22: stiklintas frontonas – aukšto siena po juo iškerpama (stiklas matomas ir iš vidaus; frontono plokštuma – c-roof.js)
      if (w.ext && N.Core && N.Core.facade && N.Core.facade.gableGlazing) {
        for (const e of N.Core.facade.gableGlazing(p)) {
          if (Math.abs(u[0] * e.o[0] + u[1] * e.o[1]) > 0.05 || Math.abs((w.a[0] - e.a[0]) * e.o[0] + (w.a[1] - e.a[1]) * e.o[1] + t / 2) > 9) continue;
          const [gs0, gs1, gz0, gz1] = e.rect, y0 = Math.max(0, gz0 - z0), y1 = Math.min(hcm, gz1 - z0); if (y1 - y0 < 8) continue;
          const a0 = (e.a[0] + e.u[0] * gs0 - w.a[0]) * u[0] + (e.a[1] + e.u[1] * gs0 - w.a[1]) * u[1], a1 = (e.a[0] + e.u[0] * gs1 - w.a[0]) * u[0] + (e.a[1] + e.u[1] * gs1 - w.a[1]) * u[1];
          const s0 = Math.min(a0, a1), s1 = Math.max(a0, a1); if (s1 < -1 || s0 > Lw + 1) continue;
          ops.push({ s0: Math.max(0, s0), s1: Math.min(Lw, s1), y0, y1, o: { id: 'gg~', kind: 'window', w: s1 - s0, h: y1 - y0, sill: y0, carry: true } });
        }
      }
      ops.sort((a, b) => a.s0 - b.s0);

      const pieces = [];
      let cur = -e0;
      for (const op of ops) {
        if (op.s0 > cur + 0.5) pieces.push({ s0: cur, s1: op.s0, y0: 0, y1: hcm, kind: 'solid' });
        if (op.y0 > 0.5) pieces.push({ s0: Math.max(cur, op.s0), s1: op.s1, y0: 0, y1: op.y0, kind: 'below' });
        if (op.y1 < hcm - 0.5) pieces.push({ s0: Math.max(cur, op.s0), s1: op.s1, y0: op.y1, y1: hcm, kind: 'above' });
        cur = Math.max(cur, op.s1);
      }
      if (Lw + e1 > cur + 0.5) pieces.push({ s0: cur, s1: Lw + e1, y0: 0, y1: hcm, kind: 'solid' });
      const ATI = N.Attic && N.Attic.info(p);
      if (ATI && ATI.li === li) { atticWall(ctx, li, { w, u, n, t, Lw, e0, e1, pieces, rPos, rNeg, meta, raw, reveal, facM, z0, L, wallMatFor, rooms }); continue; }

      for (const pc of pieces) {
        const y0 = M(z0 + pc.y0), y1 = M(z0 + pc.y1);
        const in0 = pc.s0 > -e0 + 0.5, in1 = pc.s1 < Lw + e1 - 0.5; // galas ne sienos gale (prie angos) – vidinis, nematomas
        const j0 = pc.kind === 'solid' && in0, j1 = pc.kind === 'solid' && in1;
        batch.obox(meta, w.a, u, n, pc.s0, pc.s1, -t / 2, t / 2, y0, y1, {
          pn: raw, nn: raw,
          end0: in0 ? null : raw,
          end1: in1 ? null : raw,
          // Kokybė 10: sienos viršus po aukštesnio aukšto perdanga (išorinė siena iki perdangos viršaus, rūsio – iki 1 a. grindų) nematomas
          // ir sutaptų su perdangos viršumi (z-fighting) – nebraižomas
          top: pc.kind === 'below' ? reveal : hasUp && pc.y1 >= hcm - 0.5 && (w.ext || basement) ? null : raw,
          bot: pc.kind === 'above' ? reveal : null,
        });
        // angokraštis tik angos aukštyje – kitaip iš toli fasade matosi plona balta linija per visą sienos aukštį
        for (const [on, sAt, sg] of [[j0, pc.s0, 1], [j1, pc.s1, -1]]) {
          if (!on) continue;
          const op = ops.find((q) => Math.abs((sg > 0 ? q.s1 : q.s0) - sAt) < 0.6) || { y0: 0, y1: pc.y1 };
          const ya = M(z0 + op.y0), yb = M(z0 + (op.ys != null ? op.ys : op.y1));
          const Q = (k, y) => new T.Vector3(M(w.a[0] + u[0] * sAt + n[0] * k), y, M(w.a[1] + u[1] * sAt + n[1] * k));
          const k0 = -t / 2 - 0.25, k1 = t / 2 + 0.25; // iki apdailos plokštumų – be plyšių kampuose
          // KRITIKAS K32: kiekviena angokraščio pusė – savo pusės apdaila: kambario sienos dažai, lauke – fasadas
          const side = (room) => (room ? finMat(wallMatFor(room, w)) : w.ext && !basement ? facM : reveal);
          const nrmJ = new T.Vector3(-u[0] * sg, 0, -u[1] * sg);
          batch.poly(meta, side(rNeg), [Q(k0, ya), Q(0, ya), Q(0, yb), Q(k0, yb)], nrmJ);
          batch.poly(meta, side(rPos), [Q(0, ya), Q(k1, ya), Q(k1, yb), Q(0, yb)], nrmJ);
        }
        // apdailos sluoksniai (abi pusės)
        for (const sg of [1, -1]) {
          const room = sg > 0 ? rPos : rNeg;
          const hh = sg * (t / 2 + 0.25);
          const quad = (yy0, yy1, mat, m2) => {
            if (yy1 - yy0 < 0.3) return;
            const P = (s, y) => new T.Vector3(M(w.a[0] + u[0] * s + n[0] * hh), M(z0 + y), M(w.a[1] + u[1] * s + n[1] * hh));
            // fasado gabalai šiek tiek užeina vienas ant kito – kitaip T formos sandūrose prasišviečia balta mūro plona linija
            const g = m2.part === 'facade' ? 0.6 : 0;
            batch.poly(m2, mat, [P(pc.s0 - g, yy0), P(pc.s1 + g, yy0), P(pc.s1 + g, yy1), P(pc.s0 - g, yy1)], new T.Vector3(n[0] * sg, 0, n[1] * sg)); // G4 (X): užlaida tik horizontaliai – aukštų sandūroje koplanarūs sluoksniai nemirga
          };
          // Modulis C: fasado zona; pirmame aukšte cokolis gali užeiti ant sienos (plinthH > 45 cm)
          const facQ = (qf, y0, y1, sa, sb) => {
            // matoma fasado dalis (N.Core.facade.faceSpan): zona neužeina ant gretimos sienos ir į vidinius kampus
            const s0 = pc.s0, s1 = pc.s1;
            if (sa != null) { pc.s0 = sa; pc.s1 = sb; }
            const sp = fSpan && (sg === sgOut ? fSpan : { s0: 0, s1: Lw }); // vidinė pusė be patalpos (niša, terasa) – tik iki sienos galų
            if (sp) { pc.s0 = Math.max(pc.s0, sp.s0); pc.s1 = Math.min(pc.s1, sp.s1); }
            if (pc.s1 - pc.s0 > 0.3) {
              if (plExt > 0) { qf(y0, Math.min(y1, plExt), plM, { stage: 'found', level: 0, part: 'plinth', baseY: M(z0), zone: 'plinth' }); y0 = Math.max(y0, plExt); }
              if (y1 > y0) qf(y0, y1, facM, { stage: 'facade', level: li, part: 'facade', baseY: M(z0), zone: zRole });
            }
            pc.s0 = s0; pc.s1 = s1;
          };
          if (room) {
            const top = Math.min(pc.y1, (room && N.voidOver && N.voidOver(p, room) > 0) ? pc.y1 : L.height); // APDAILA (kritika S21): kambaryje su tuštuma (dvigubas aukštis) apdaila ir per perdangos storį
            const m2 = { stage: 'interior', level: li, part: 'finish', baseY: M(z0), shadow: false };
            // ilga siena gali ribotis su keliais kambariais – apdaila dalijama pagal kambarį kiekvienoje atkarpoje
            for (const sgm of finishSegs(rooms, w, u, n, sg, t, pc.s0, pc.s1, room)) {
              const rm = sgm.room;
              const qd = (yy0, yy1, mat, mm) => { const s0 = pc.s0, s1 = pc.s1; pc.s0 = sgm.s0; pc.s1 = sgm.s1; quad(yy0, yy1, mat, mm || m2); pc.s0 = s0; pc.s1 = s1; };
              if (!rm) { if (w.ext && !basement) facQ(quad, pc.y0, pc.y1, sgm.s0, sgm.s1); continue; }
              const tile = r_tile(rm), topR = holeRoom.has(rm) ? pc.y1 : top;
              if (tile) {
                const th = tileTopH(tile, L.height);
                qd(pc.y0, Math.min(top, th), finMat(tile.mat));
                qd(Math.max(pc.y0, th), topR, finMat(wallMatFor(rm, w)));
              } else qd(pc.y0, topR, finMat(wallMatFor(rm, w)));
            }
          } else if (w.ext && !basement) {
            facQ(quad, pc.y0, pc.y1);
          } else if (w.ext && basement) {
            // cokolinis aukštas: atidengta rūsio siena šlaite
            const bm = p.site && p.site.walkout ? facM : matOf({ id: 'plinth-' + (p.exterior.plinth || '#55595f'), tex: 'concrete', color: p.exterior.plinth || '#55595f' }); // X (grafikos kartelė): cokolis su PBR (normalės + šiurkštumas), ne vienspalvis
            quad(pc.y0, Math.min(pc.y1 + (pc.y1 >= L.height - 1 ? (L.slab || 0) : 0), li < 0 ? -z0 : Infinity), bm, { stage: 'facade', level: li, part: 'facade', baseY: M(z0) }); // kritika 1500 #2 (41): rūsio fasadas baigiasi ties 1 a. grindimis (nekyšo į kambarius)
          }
        }
      }
      // P: arkos – sienos dalis tarp lanko ir angos viršaus (p-architektura-formos.js)
      for (const op of ops) if (op.arch) archFill({ batch, meta, w, u, n, t, z0, op, raw, reveal, sides: [[1, rPos], [-1, rNeg]], matFor: (room) => (room ? finMat(wallMatFor(room, w)) : w.ext && !basement ? facM : raw) });
      // cokolis (iki žemės – šlaite žemoje pusėje matosi aukštesnis)
      if (li === 0 && w.ext) {
        const outSg = rPos ? -1 : 1;
        const pm = { stage: 'found', level: 0, part: 'plinth', baseY: 0, zone: 'plinth' };
        const pl = plM || matOf({ id: 'plinth-' + (p.exterior.plinth || '#55595f'), tex: 'concrete', color: p.exterior.plinth || '#55595f' }); // X (grafikos kartelė): cokolis su PBR (normalės + šiurkštumas), ne vienspalvis // Modulis C: cokolio medžiaga (N.Core.facade.plinthInfo)
        const hasBase = p.levels.some((l) => l.idx < 0 && N.levelPolys(p, l.idx).length);
        let gmin = TERRAIN_Y;
        const samples = [];
        for (let sx = -e0; sx <= Lw + e1 + 0.1; sx += Math.max(20, (Lw + e0 + e1) / 12)) {
          const q = [w.a[0] + u[0] * sx + n[0] * outSg * (t / 2 + 8), w.a[1] + u[1] * sx + n[1] * outSg * (t / 2 + 8)];
          const gy = GY(p, q[0], q[1]);
          samples.push([sx, gy]);
          gmin = Math.min(gmin, gy);
        }
        const piles = !hasBase && p.exterior.foundation === 'PAM-03';
        const yBot = hasBase ? TERRAIN_Y - 0.055 : piles ? -0.3 : Math.min(TERRAIN_Y, gmin) - 0.055; // 5 mm žemiau grindų plokštės apačios – plokštumos nesutampa (BAIGTA 10)
        const tp = hasBase ? t / 2 + 0.8 : t / 2; // Kokybė 10: su rūsiu cokolis 8 mm storesnis už rūsio sieną ir fasadą (kitaip plokštumos sutampa)
        // KRITIKAS K3: vidinė cokolio plokštuma – sienos viduje (t/2 − 1), ne 8 mm prieš rūsio sienos apdailą (buvo plika betono juosta po rūsio lubomis)
        const tIn = hasBase ? t / 2 - 1 : t / 2 - 0.3, tLo = outSg > 0 ? -tIn : -tp, tHi = outSg > 0 ? tp : tIn;
        // KRITIKAS K4: vidinė cokolio pusė nuleistame garaže (grindys < 0) – kambario sienos apdaila, ne pliki blokeliai
        let inLow = null; // vidinė pusė: patalpa išilgai sienos (ne tik viduryje – garažo ir namo siena gali būti viena)
        if (N.Arch && N.Arch.floorOff) for (let k = 1; k < 8 && !inLow; k++) { const q = [w.a[0] + u[0] * Lw * k / 8 - n[0] * outSg * off, w.a[1] + u[1] * Lw * k / 8 - n[1] * outSg * off], rr = roomAt(rooms, q); if (rr && N.Arch.floorOff(p, rr) < 0) inLow = rr; }
        const rawIn = inLow ? finMat(wallMatFor(inLow, w)) : raw;
        // FABLE-B (Aruodo 1): po nuleisto garažo vartais cokolis iškerpamas iki garažo grindų (N.Arch.garageDoorDrop); K4: kambarys – pagal ANGOS vietą (ne sienos vidurį: garažo ir namo fasadas gali būti viena siena)
        const opRooms = (op) => { const c = [w.a[0] + u[0] * (op.s0 + op.s1) / 2, w.a[1] + u[1] * (op.s0 + op.s1) / 2]; return [roomAt(rooms, [c[0] + n[0] * off, c[1] + n[1] * off]), roomAt(rooms, [c[0] - n[0] * off, c[1] - n[1] * off])]; };
        const gcut = N.Arch && N.Arch.garageDoorDrop ? ops.map((op) => { const rr = opRooms(op); return { s0: op.s0, s1: op.s1, d: N.Arch.garageDoorDrop(p, op.o, rr[0], rr[1]) }; }).filter((c) => c.d < 0) : [];
        const pS0 = -e0 + (e0 > 0 ? 0 : 0.5), pS1 = Lw + e1 - (e1 > 0 ? 0 : 0.5);
        // K12 (20 pusrūsis): virš rūsio lango, siekiančio aukščiau cokolio apačios, cokolis prasideda nuo lango viršaus (langas nebeuždengtas)
        if (hasBase) (p.openings || []).forEach((o) => {
          if (!(o.level < 0) || o.kind !== 'window') return;
          const top = M(zOf(p, o.level) + (o.sill || 0) + (o.h || 0)) + 0.02; if (!(top > yBot)) return;
          const pr = G.proj(w.a, w.b, [o.x, o.y]); if (!pr || pr.d > t / 2 + 15) return;
          const al = (o.x - w.a[0]) * u[0] + (o.y - w.a[1]) * u[1]; if (al < -o.w / 2 || al > Lw + o.w / 2) return;
          gcut.push({ s0: Math.max(pS0, al - o.w / 2 - 2), s1: Math.min(pS1, al + o.w / 2 + 2), bot: Math.min(top, -0.06) });
        });
        // kritika 1330 #4 (41): 1 a. konsolė virš šlaito, po kuria nėra rūsio – cokolio čia nėra (konsolė kabo; perdangos briauna ir apačia – fasadas, slabSoffit)
        if (hasBase && N.Terrain && !N.Terrain.isFlat(p)) {
          const bpl = []; p.levels.forEach((l) => { if (l.idx < 0) N.levelPolys(p, l.idx).forEach((q) => bpl.push(q)); });
          const k = Math.max(1, Math.ceil((pS1 - pS0) / 25)), ln = (pS1 - pS0) / k; let run = null;
          for (let i = 0; i <= k; i++) {
            let free = false;
            if (i < k) {
              const sm = pS0 + (i + 0.5) * ln, c = [w.a[0] + u[0] * sm, w.a[1] + u[1] * sm];
              const inB = bpl.some((P) => G.inPoly([c[0] - n[0] * outSg * (t / 2 + 15), c[1] - n[1] * outSg * (t / 2 + 15)], P) || G.inPoly(c, P));
              const g = GY(p, c[0] + n[0] * outSg * (t / 2 + 8), c[1] + n[1] * outSg * (t / 2 + 8));
              free = !inB && g < -0.9;
            }
            if (free && !run) run = { s0: pS0 + i * ln };
            if (!free && run) { run.s1 = pS0 + i * ln; run.none = true; gcut.push(run); run = null; }
          }
        }
        gcut.sort((a, b) => a.s0 - b.s0);
        const pbox = (a0, a1, yTop, f0, f1, yB) => { if (a1 - a0 > 0.5) batch.obox(pm, w.a, u, n, a0, a1, tLo, tHi, yB != null ? yB : Math.min(yBot, yTop - 0.05), yTop, { pn: outSg > 0 ? pl : rawIn, nn: outSg < 0 ? pl : rawIn, end0: f0, end1: f1, bot: piles ? raw : null, top: yTop < -0.001 ? raw : undefined }); };
        if (!gcut.length) batch.obox(pm, w.a, u, n, pS0, pS1, tLo, tHi, yBot, -0.0, { // X/G4: galas 0,5 cm į vidų – T sandūroje nesutampa su gretimos sienos cokolio plokštuma
          pn: outSg > 0 ? pl : rawIn, nn: outSg < 0 ? pl : rawIn, end0: e0 > 0 ? null : pl, end1: e1 > 0 ? null : pl, bot: piles ? raw : null, // kampe galas kitame cokolyje
        });
        else {
          let sA = pS0, first = true;
          gcut.forEach((c) => { if (c.s0 < sA) return; pbox(sA, c.s0, -0.0, first ? (e0 > 0 ? null : pl) : pl, pl); if (c.none) { /* konsolė – be cokolio */ } else if (c.bot != null) pbox(c.s0, c.s1, -0.0, pl, pl, c.bot); else pbox(c.s0, c.s1, M(c.d) - 0.004, null, null); sA = c.s1; first = false; });
          pbox(sA, pS1, -0.0, pl, e1 > 0 ? null : pl);
        }
        if (piles && !pileCtx) pileCtx = { pm }; // poliai – po ciklo, pagal N.Core.piles (S5)
      }
    }
    // S5: poliai (PAM-03) – tas pats išdėstymas kaip sąmatoje ir pamatų plane (core/foundation.js N.Core.piles); matosi ten, kur žemė žemiau rostverko
    if (pileCtx) {
      const pr = matOf('raw-concrete'), PL = N.Core.piles(p).list.filter((q) => q.li === li);
      PL.forEach((q) => {
        const gy = GY(p, q.x, q.y);
        batch.obox(pileCtx.pm, [q.x, q.y], [1, 0], [0, 1], -13, 13, -13, 13, Math.min(gy, -0.3) - 0.3, -0.3, { pn: pr, nn: pr, end0: pr, end1: pr });
      });
      N.Core.piles.last3d = PL.length;
    }
  }
  /** P: lifto šachta (N.Lift, p-architektura-formos.js) – kiekviename aptarnaujamame aukšte stiklinė šachta su plieniniais statramsčiais
   *  nuo grindų iki perdangos viršaus (viršutiniame – iki lubų); kabina – FABLE daiktas apatinėje stotelėje. */
  function buildLiftShafts(ctx, li) {
    const { p, root } = ctx;
    if (!N.Lift) return;
    const L = LVL(p, li), z0 = zOf(p, li);
    N.Lift.list(p).forEach((it) => {
      if (li < (it.level || 0) || li > +it.liftTo) return;
      const top = li < +it.liftTo ? L.height + (L.slab || 0) : L.height - 1;
      const dm = N.itemDims(it), w = M(dm.w + 16), d = M(dm.d + 16), h = M(top), e = 0.05;
      const grp = new T.Group(), met = plain('#5b6066', { roughness: 0.4, metalness: 0.8 }), gl = MATS.glass();
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bxLocal(grp, met, a * w / 2 - e / 2, 0, b * d / 2 - e / 2, a * w / 2 + e / 2, h, b * d / 2 + e / 2));
      if (li > (it.level || 0)) {
        bxLocal(grp, gl, -w / 2 + e, 0.02, -d / 2 - 0.004, w / 2 - e, h - 0.02, -d / 2 + 0.004);
        bxLocal(grp, gl, -w / 2 - 0.004, 0.02, -d / 2 + e, -w / 2 + 0.004, h - 0.02, d / 2 - e);
        bxLocal(grp, gl, w / 2 - 0.004, 0.02, -d / 2 + e, w / 2 + 0.004, h - 0.02, d / 2 - e);
        bxLocal(grp, gl, -w / 2 + e, 0.02, d / 2 - 0.004, w / 2 - e, h - 0.02, d / 2 + 0.004); // durų pusė – stiklinės stumdomos durys
        bxLocal(grp, met, -0.012, 0.02, d / 2 - 0.01, 0.012, M(215), d / 2 + 0.012);
        bxLocal(grp, met, -w / 2 + e, M(215), d / 2 - 0.01, w / 2 - e, M(220), d / 2 + 0.012);
        bxLocal(grp, plain('#1c1d1f', { roughness: 0.5 }), w / 2 + 0.01, M(100), d / 2 - 0.1, w / 2 + 0.03, M(115), d / 2 - 0.02); // iškvietimo mygtukas
      }
      grp.position.set(M(it.x), M(z0), M(it.y));
      grp.rotation.y = -((it.rot || 0) * Math.PI) / 180;
      grp.traverse((m) => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true; m.userData.disposable = true; } });
      Object.assign(grp.userData, { stage: 'shell:' + li, level: li, part: 'liftshaft', pick: { kind: 'item', id: it.id } });
      root.add(grp);
    });
  }
  /** P: arkos užpildas – kiekvienam lanko segmentui priekinė / galinė trapecija (apdaila arba fasadas) ir apatinė angokraščio juosta. */
  function archFill(A) {
    const { batch, meta, w, u, n, t, z0, op, reveal } = A, o = op.o, sill = o.sill || 0, top = op.y1;
    const cv = N.Arch.curve(o, Math.max(10, Math.min(32, Math.round(N.Arch.len(o) / 12)))), cc = N.Arch.center(o);
    const P = (s, k, y) => new T.Vector3(M(w.a[0] + u[0] * s + n[0] * k), M(z0 + y), M(w.a[1] + u[1] * s + n[1] * k));
    for (let i = 0; i < cv.length - 1; i++) {
      const sa = op.at + cv[i][0], sb = op.at + cv[i + 1][0], ya = Math.min(top, sill + cv[i][1]), yb = Math.min(top, sill + cv[i + 1][1]);
      if (top - Math.min(ya, yb) > 0.05) for (const [sg, room] of A.sides) {
        const k = sg * (t / 2 + 0.25);
        batch.poly(meta, A.matFor(room), [P(sa, k, ya), P(sb, k, yb), P(sb, k, top), P(sa, k, top)], new T.Vector3(n[0] * sg, 0, n[1] * sg));
      }
      // angokraštis (lanko apačia) – normalė į lanko centrą
      const sm = (sa + sb) / 2 - op.at, ym = (ya + yb) / 2 - sill, dx = cc[0] - sm, dy = cc[1] - ym, dl = Math.hypot(dx, dy) || 1;
      const k0 = -t / 2 - 0.25, k1 = t / 2 + 0.25;
      batch.poly(meta, reveal, [P(sa, k0, ya), P(sb, k0, yb), P(sb, k1, yb), P(sa, k1, ya)], new T.Vector3(u[0] * dx / dl, dy / dl, u[1] * dx / dl));
    }
  }
  const FIN_CACHE = new Map();
  /** Vidaus apdailos medžiaga: polygonOffset tik pastoviu dydžiu (be nuolydžio daugiklio). Su daugikliu į sieną briauna
   *  žiūrinti apdailos plokštuma (vidinė siena prie išorinės) prasišviečia per fasadą plona balta vertikalia linija. */
  function finMat(id) {
    const base = matOf(id, { overlay: true });
    let m = FIN_CACHE.get(base);
    if (!m) { m = base.clone(); m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -4; m.userData.cached = true; FIN_CACHE.set(base, m); }
    return m;
  }
  const FLOOR_CACHE = new Map();
  /** Grindų apdailos medžiaga su polygonOffset +4 (tik pastoviu dydžiu): ant jos gulintys daiktai (kilimai, slenksčiai) nemirga. */
  function floorMat(id) {
    const base = matOf(id);
    let m = FLOOR_CACHE.get(base);
    if (!m) { m = base.clone(); m.polygonOffset = true; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = 4; m.userData.cached = true; FLOOR_CACHE.set(base, m); }
    return m;
  }
  /** Plytelių viršaus aukštis (cm): sveikas plytelių eilių skaičius (kritika S13) – siūlės nekyšo virš ribos, paskutinė eilė nepjaunama. */
  function tileTopH(tile, Hfull) {
    if (!tile || tile.h === 'full') return Hfull;
    const th = Math.min(Hfull, +tile.h || 120), m = N.MAT[tile.mat];
    let td = m && tileDims(m);
    if (!td && m) { const nm = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(m.name || ''); if (nm) td = [parseFloat(nm[1].replace(',', '.')), parseFloat(nm[2].replace(',', '.'))]; }
    const row = td ? td[1] : 0;
    if (!(row >= 5 && row <= 130)) return th;
    return Math.min(Hfull, Math.max(row, Math.round(th / row) * row));
  }
  function r_tile(r) { return r.tile === null ? null : r.tile || defaultTile(r); }

  /* ---------- Pastogė: sienos ir lubos po stogo nuožulna (N.Attic) ---------- */
  /** Daugiakampio (s, y) apkarpymas juosta lo ≤ y ≤ hi. */
  function clipYBand(poly, lo, hi) {
    const clip = (pts, keep, yv) => {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const A = pts[i], B = pts[(i + 1) % pts.length], ia = keep(A[1]), ib = keep(B[1]);
        if (ia) out.push(A);
        if (ia !== ib) { const k = (yv - A[1]) / (B[1] - A[1]); out.push([A[0] + (B[0] - A[0]) * k, yv]); }
      }
      return out;
    };
    let r = clip(poly, (y) => y >= lo - 1e-6, lo);
    if (r.length >= 3) r = clip(r, (y) => y <= hi + 1e-6, hi);
    return r.length >= 3 ? r : null;
  }
  /** Sienos gabalai pastogės aukšte: viršus seka stogo apačią (išorinės) arba lubas (vidinės). */
  function atticWall(ctx, li, o) {
    const { p, batch } = ctx;
    const { w, u, n, t, Lw, e0, e1, pieces, rPos, rNeg, meta, raw, reveal, facM, z0, L, wallMatFor, rooms } = o;
    const AT = N.Attic;
    const mode = w.ext ? 'under' : 'ceil';
    const P = (s, h, y) => new T.Vector3(M(w.a[0] + u[0] * s + n[0] * h), M(z0 + y), M(w.a[1] + u[1] * s + n[1] * h));
    const U3 = new T.Vector3(u[0], 0, u[1]), N3 = new T.Vector3(n[0], 0, n[1]);
    for (const pc of pieces) {
      const prA = AT.wallProfile(p, w.a, w.b, -t / 2, pc.y1, pc.s0, pc.s1, mode);
      const prB = AT.wallProfile(p, w.a, w.b, t / 2, pc.y1, pc.s0, pc.s1, mode);
      const ss = [...new Set([...prA, ...prB].map((q) => +q.s.toFixed(2)))].sort((x, y) => x - y);
      const hA = (s) => Math.max(pc.y0, AT.profAt(prA, s)), hB = (s) => Math.max(pc.y0, AT.profAt(prB, s));
      if (ss.every((s) => hA(s) <= pc.y0 + 0.3 && hB(s) <= pc.y0 + 0.3)) continue;
      // mūro dėžė su nuožulniu viršumi
      for (let i = 1; i < ss.length; i++) {
        const sa = ss[i - 1], sb = ss[i];
        const a0 = hA(sa), a1 = hA(sb), b0 = hB(sa), b1 = hB(sb);
        if (Math.max(a0, a1) > pc.y0 + 0.1) batch.poly(meta, raw, [P(sa, -t / 2, pc.y0), P(sb, -t / 2, pc.y0), P(sb, -t / 2, a1), P(sa, -t / 2, a0)].filter((q, k, arr) => k < 2 || arr[k].y > arr[0].y + 1e-5), N3.clone().negate());
        if (Math.max(b0, b1) > pc.y0 + 0.1) batch.poly(meta, raw, [P(sa, t / 2, pc.y0), P(sb, t / 2, pc.y0), P(sb, t / 2, b1), P(sa, t / 2, b0)].filter((q, k, arr) => k < 2 || arr[k].y > arr[0].y + 1e-5), N3);
        const topM = pc.kind === 'below' ? reveal : raw;
        batch.poly(meta, topM, [P(sa, -t / 2, a0), P(sb, -t / 2, a1), P(sb, t / 2, b1)], UP);
        batch.poly(meta, topM, [P(sa, -t / 2, a0), P(sb, t / 2, b1), P(sa, t / 2, b0)], UP);
        if (pc.kind === 'above') batch.poly(meta, reveal, [P(sa, -t / 2, pc.y0), P(sb, -t / 2, pc.y0), P(sb, t / 2, pc.y0), P(sa, t / 2, pc.y0)], DOWN);
      }
      const end = (s, mat, dir) => {
        const ha = hA(s), hb = hB(s);
        if (Math.max(ha, hb) <= pc.y0 + 0.1) return;
        batch.poly(meta, mat, [P(s, -t / 2, pc.y0), P(s, t / 2, pc.y0), P(s, t / 2, hb), P(s, -t / 2, ha)].filter((q, k, arr) => k < 2 || arr[k].y > arr[0].y + 1e-5), dir);
      };
      end(pc.s0, pc.kind === 'solid' && pc.s0 > -e0 + 0.5 ? reveal : raw, U3.clone().negate());
      end(pc.s1, pc.kind === 'solid' && pc.s1 < Lw + e1 - 0.5 ? reveal : raw, U3);
      // apdaila (abi pusės)
      for (const sg of [1, -1]) {
        const room = sg > 0 ? rPos : rNeg;
        const hh = sg * (t / 2 + 0.25);
        const nrm = new T.Vector3(n[0] * sg, 0, n[1] * sg);
        const band = (pr, lo, hi, mat, m2) => {
          const gg = m2.part === 'facade' ? 0.6 : 0;
          for (let i = 1; i < pr.length; i++) {
            const A = pr[i - 1], B = pr[i];
            const poly = clipYBand([[A.s - gg, pc.y0 - gg], [B.s + gg, pc.y0 - gg], [B.s + gg, B.top + gg], [A.s - gg, A.top + gg]], lo - gg, hi + gg);
            if (!poly) continue;
            const pts = poly.map(([s, y]) => P(s, hh, y));
            if (pts.length >= 3) batch.poly(m2, mat, pts, nrm);
          }
        };
        if (room) {
          const m2 = { stage: 'interior', level: li, part: 'finish', baseY: M(z0), shadow: false };
          // KRITIKAS K15: ilga pastogės siena ribojasi su keliais kambariais – apdaila pagal kambarį kiekvienoje atkarpoje (kaip paprastos sienos finishSegs), ne vieno (sienos vidurio) kambario
          const segs = rooms ? finishSegs(rooms, w, u, n, sg, t, pc.s0, pc.s1, room) : [{ s0: pc.s0, s1: pc.s1, room }];
          for (const sgm of segs) {
            const rm = sgm.room; if (!rm || sgm.s1 - sgm.s0 < 0.3) continue;
            const pr = AT.wallProfile(p, w.a, w.b, hh, Math.min(pc.y1, L.height), sgm.s0, sgm.s1, w.ext ? 'under' : 'ceil'); // KRITIKAS K6: išorinės (žemos) sienos apdaila iki stogo apačios – nuožulnios lubos ją dengia, plikų blokelių juostos nebelieka
            const tile = r_tile(rm);
            if (tile) {
              const th = tileTopH(tile, L.height);
              band(pr, pc.y0, th, finMat(tile.mat), m2);
              band(pr, Math.max(pc.y0, th), L.height, finMat(wallMatFor(rm, w)), m2);
            } else band(pr, pc.y0, L.height, finMat(wallMatFor(rm, w)), m2);
          }
        } else if (w.ext) {
          const pr = AT.wallProfile(p, w.a, w.b, hh, pc.y1, pc.s0, pc.s1, 'under');
          band(pr, pc.y0, pc.y1, facM, { stage: 'facade', level: li, part: 'facade', baseY: M(z0) });
        }
      }
    }
  }
  /** Pastogės kambario lubos: nuožulnios po stogu, horizontalios (sąvaros) ties L.height. */
  function atticCeil(ctx, li, r, mesh) {
    const p = ctx.p, I = N.Attic && N.Attic.info(p);
    if (!I || I.li !== li) return;
    const ce = ctx.ceils[ctx.ceils.length - 1];
    const z0 = zOf(p, li), yMax = M(z0 + I.H) - 0.003;
    const yAt = (x, z) => Math.min(yMax, M(z0 + Math.max(0, N.Attic.ceilAt(p, x * 100, z * 100))) - 0.003);
    ce.yAt = yAt;
    ce.geo = (holes) => atticCeilGeo(r.pts, holes, yAt, yMax);
    mesh.geometry.dispose();
    mesh.geometry = ce.geo(ce.holes);
  }
  function atticCeilGeo(pts, holes, yAt, yMax) {
    const g0 = flatGeo(pts, 0, holes);
    const src = g0.index ? g0.toNonIndexed() : g0;
    const A = src.attributes.position.array;
    const out = [];
    const flatP = (q) => yAt(q[0], q[1]) >= yMax - 0.002;
    const rec = (a, b, c, d) => {
      const lab = Math.hypot(a[0] - b[0], a[1] - b[1]), lbc = Math.hypot(b[0] - c[0], b[1] - c[1]), lca = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const mx = Math.max(lab, lbc, lca);
      const ab = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], bc = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], ca = [(c[0] + a[0]) / 2, (c[1] + a[1]) / 2];
      const flat = [a, b, c, ab, bc, ca].every(flatP);
      if (d < 9 && (mx > 1.2 || (mx > 0.15 && !flat))) {
        rec(a, ab, ca, d + 1); rec(ab, b, bc, d + 1); rec(ca, bc, c, d + 1); rec(ab, bc, ca, d + 1);
      } else out.push(a, b, c);
    };
    for (let i = 0; i < A.length; i += 9) rec([A[i], A[i + 2]], [A[i + 3], A[i + 5]], [A[i + 6], A[i + 8]], 0);
    g0.dispose(); if (src !== g0) src.dispose();
    const pos = new Float32Array(out.length * 3), uv = new Float32Array(out.length * 2);
    out.forEach((q, k) => { pos[k * 3] = q[0]; pos[k * 3 + 1] = yAt(q[0], q[1]); pos[k * 3 + 2] = q[1]; uv[k * 2] = q[0]; uv[k * 2 + 1] = -q[1]; });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }

  /* ---------- Grindys, perdangos, lubos ---------- */
  /** Koordinatorius (konsolė, „kabantis kubas“): viršutinio aukšto perdanga, išsikišusi už apatinio aukšto – apačia (sofitas) ir briauna
      apdailinamos fasado medžiaga (tinkas / termomediena), ne plikas betonas. Virš apatinių patalpų sofitas – virš jų lubų (nematomas). */
  function slabSoffit(ctx, li, r, y0, y1, holes) {
    const { p, root } = ctx;
    const low = N.levelPolys(p, li - 1);
    const inLow = (q) => low.some((P) => G.inPoly(q, P));
    const ext = (q) => !inLow(q) && !p.rooms.some((o) => o !== r && (o.level || 0) === li && !N.isOutdoor(o) && G.inPoly(q, o.pts));
    const pts = r.pts, n = pts.length;
    const c0 = G.centroid(pts);
    let over = false; // kambario kraštas (5 cm į vidų) virš apatinio aukšto nėra – konsolė
    for (let i = 0; i < n && !over; i++) { const a = pts[i], b = pts[(i + 1) % n]; for (const k of [0.25, 0.5, 0.75]) { const q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], d = Math.hypot(c0[0] - q[0], c0[1] - q[1]) || 1; if (!inLow([q[0] + (c0[0] - q[0]) / d * 5, q[1] + (c0[1] - q[1]) / d * 5])) over = true; } }
    if (!over) return;
    const fid = N.Core && N.Core.facade && N.Core.facade.levelMat ? N.Core.facade.levelMat(p, li) : (p.exterior.upper || p.exterior.facade);
    // kritika 1330 #10 (37): sofitas – tik ten, kur apačioje nėra apatinio aukšto (kitaip 1 mm po apatinių patalpų lubomis – dviejų spalvų lubos);
    // langeliai tarp kambario ir apatinio aukšto kampų koordinačių – stačiakampiams namams kraštai tikslūs
    { const bb = G.bbox(pts), xs = new Set([bb.x0, bb.x1]), ys = new Set([bb.y0, bb.y1]);
      low.forEach((P) => P.forEach((v) => { if (v[0] > bb.x0 && v[0] < bb.x1) xs.add(v[0]); if (v[1] > bb.y0 && v[1] < bb.y1) ys.add(v[1]); }));
      pts.forEach((v) => { xs.add(v[0]); ys.add(v[1]); });
      const sub = (set, a, b) => { const arr = [...set].filter((x) => x >= a && x <= b).sort((m, q) => m - q), out = [arr[0]]; for (let i = 1; i < arr.length; i++) { const d = arr[i] - out[out.length - 1]; if (d < 0.5) continue; const k = Math.ceil(d / 50); for (let j = 1; j <= k; j++) out.push(out[out.length - 1] + d / k * 1); } return out; };
      const X = sub(xs, bb.x0, bb.x1), Y = sub(ys, bb.y0, bb.y1), yS = y0 - 0.004, sp = [];
      const inHole = (q) => (holes || []).some((H) => G.inPoly(q, H));
      for (let i = 1; i < X.length; i++) for (let j = 1; j < Y.length; j++) {
        const c = [(X[i - 1] + X[i]) / 2, (Y[j - 1] + Y[j]) / 2];
        if (!G.inPoly(c, pts) || inLow(c) || inHole(c)) continue;
        const a = [M(X[i - 1]), yS, M(Y[j - 1])], b = [M(X[i]), yS, M(Y[j - 1])], cc = [M(X[i]), yS, M(Y[j])], d = [M(X[i - 1]), yS, M(Y[j])];
        sp.push(...a, ...cc, ...b, ...a, ...d, ...cc); // žemyn atsuktas
      }
      if (sp.length) {
        const g0 = new T.BufferGeometry(); g0.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); g0.computeVertexNormals();
        const uv0 = []; for (let i = 0; i < sp.length; i += 3) uv0.push(sp[i], sp[i + 2]); g0.setAttribute('uv', new T.Float32BufferAttribute(uv0, 2));
        const so = new T.Mesh(g0, matOf(fid, { side: T.DoubleSide })); so.receiveShadow = true;
        Object.assign(so.userData, { stage: 'facade', level: li, part: 'soffit', disposable: true });
        root.add(so);
      } }
    const t = (p.settings && p.settings.extWall) || 40, pos = [];
    const quad = (A, B, C, D) => pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], L = G.dist(a, b); if (L < 5) continue;
      const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let nn = [-u[1], u[0]];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (G.inPoly([m[0] + nn[0] * 5, m[1] + nn[1] * 5], pts)) nn = [-nn[0], -nn[1]];
      if (!ext([m[0] + nn[0] * (t / 2 + 20), m[1] + nn[1] * (t / 2 + 20)])) continue;
      const o = t / 2 + 0.6, A0 = [M(a[0] + nn[0] * o), y0 - 0.004, M(a[1] + nn[1] * o)], B0 = [M(b[0] + nn[0] * o), y0 - 0.004, M(b[1] + nn[1] * o)];
      const A1 = [A0[0], y1, A0[2]], B1 = [B0[0], y1, B0[2]], Ai = [M(a[0]), y0 - 0.004, M(a[1])], Bi = [M(b[0]), y0 - 0.004, M(b[1])];
      quad(A0, B0, B1, A1); // briauna (išorinis sienos paviršius)
      quad(Ai, Bi, B0, A0); // apačia po siena (nuo ašies iki išorinio paviršiaus)
    }
    if (!pos.length) return;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] + pos[i + 2], pos[i + 1]); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const fmD = matOf(fid, { side: T.DoubleSide });
    const ed = new T.Mesh(g, fmD); ed.receiveShadow = true;
    Object.assign(ed.userData, { stage: 'facade', level: li, part: 'soffit', disposable: true });
    root.add(ed);
  }
  function buildFloors(ctx, li) {
    const { p, root, dispose } = ctx;
    const L = LVL(p, li);
    const z0 = zOf(p, li);
    const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
    // laiptų anga – N.stairHoleOutline (L laiptams L kontūras, model.js). Visa patalpoje – kaip anksčiau (pagal laiptų centrą);
    // anga ant kelių patalpų ribos – kiekvienai patalpai jos dalis (N.stairHoleParts ∩ patalpa), kad skylė neišeitų už kontūro
    const holeOf = (it) => ({ c: G.centroid(itemFoot(it)), h: N.stairHoleOutline ? N.stairHoleOutline(it) : itemFoot(it), parts: N.stairHoleParts ? N.stairHoleParts(it) : [itemFoot(it)] });
    const liftHole = (h) => ({ c: G.centroid(h), h, parts: [h] }); // P: lifto šachta per kelis aukštus (p-architektura-formos.js N.Lift)
    const below = stairsItems(p, li - 1).map(holeOf).concat(N.Lift ? N.Lift.holes(p, li).map(liftHole) : []);
    const here = stairsItems(p, li).map(holeOf).concat(N.Lift ? N.Lift.holes(p, li + 1).map(liftHole) : []);
    const prev = LVL(p, li - 1);
    const holesIn = (r, list) => {
      const res = [];
      list.forEach((o) => {
        if (o.h.every((q) => G.inPoly(q, r.pts))) { if (G.inPoly(o.c, r.pts)) res.push(o.h); return; }
        if (!G.clipConvex) { if (G.inPoly(o.c, r.pts)) res.push(o.h); return; }
        o.parts.forEach((q) => { const c = G.clipConvex(r.pts, q); if (c.length >= 3 && G.absArea(c) > 25) res.push(c); });
      });
      return res;
    };
    for (const r of rooms) {
      const rh = N.Nuovaza && N.Nuovaza.holesIn ? N.Nuovaza.holesIn(p, li - 1, r.pts) : []; // vidinės nuovažos anga
      const hb = holesIn(r, below).concat(rh);
      const pick = { kind: 'room', id: r.id };
      // E13b (b5-erdves.js): tuštuma – be grindų ir perdangos (lieka tik lubos aukščiau); neįrengta pastogė – tik perdanga, be apdailos ir lubų
      const isV = N.isVoid && N.isVoid(r), isA = N.isAttic && N.isAttic(r);
      if (isV) { buildVoidCeil(ctx, li, r, L, z0, pick); continue; }
      const fo = N.Arch && N.Arch.floorOff ? N.Arch.floorOff(p, r) : 0; // pusės aukšto lygiai (p-architektura.js): grindys +/− fo cm
      // apdaila
      if (!isA) {
        // (a) z-fighting: kilimai ir kiti daiktai guli tame pačiame aukštyje (+12 mm) – grindų apdaila pastumiama gilyn keliais gylio žingsniais
        const fin = new T.Mesh(flatGeo(r.pts, M(z0 + fo) + 0.012, hb), floorMat(floorMatId(r)));
        fin.receiveShadow = true;
        Object.assign(fin.userData, { stage: 'interior', level: li, part: 'floor', pick, disposable: true });
        root.add(fin); ctx.pick.set(r.id, fin);
      }
      // konstrukcija
      let y0, y1, st;
      if (li === 0) { y0 = -0.3; y1 = 0.0; st = 'found'; }
      else if (li < 0) { y0 = M(z0) - 0.25; y1 = M(z0); st = 'found'; }
      else { y0 = M(z0 - (prev.slab || 30)); y1 = M(z0); st = 'slab:' + li; }
      if (fo < 0) { y0 += M(fo); y1 += M(fo); } // nuleistos grindys – pagrindas žemiau (podiumas / sienų juosta – b6-architektura.js)
      const sl = new T.Mesh(slabGeo(r.pts, y0, y1, li >= 0 ? hb : rh), matOf('raw-slab')); // kritika 1500 #1: ir 1 a. perdangoje – anga virš rūsio laiptų
      sl.receiveShadow = true; sl.castShadow = li > 0;
      Object.assign(sl.userData, { stage: st, level: li, part: 'slab', pick, disposable: true });
      root.add(sl);
      if (li > 0 || (li === 0 && p.levels.some((l) => l.idx < 0) && N.Terrain && !N.Terrain.isFlat(p))) safe(() => slabSoffit(ctx, li, r, y0, y1, hb), 'konsolės apačia'); // + 1 a. konsolė virš rūsio šlaite (namas 41)
      if (isA) { ctx.pick.set(r.id, sl); continue; }
      // lubos (E13b: r.ceilH – žemesnės lubos; tuštuma virš patalpos – lubų toje vietoje nėra, patalpa dvigubo aukščio)
      const VC = voidCeilOf(p, r);
      if (VC.skip) continue;
      const hc = holesIn(r, here).concat(VC.holes);
      const cH = N.roomCeilH ? N.roomCeilH(p, r) : L.height;
      const cm = matOf(r.ceil || 'ceil-gk-white', { side: T.BackSide });
      const ce = new T.Mesh(flatGeo(r.pts, M(z0 + cH) - 0.003, hc), cm);
      (ctx.ceils || (ctx.ceils = [])).push({ mesh: ce, room: r, level: li, y: M(z0 + cH) - 0.003, holes: hc });
      atticCeil(ctx, li, r, ce);
      ce.receiveShadow = true;
      Object.assign(ce.userData, { stage: 'interior', level: li, part: 'ceil', disposable: true });
      root.add(ce);
    }
    if (N.Arch && N.Arch.hasSplit && N.Arch.hasSplit(p)) safe(() => buildSplit(ctx, li), 'pusės aukšto lygiai ' + li); // b6-architektura.js
  }

  /* ---------- Lauko zonos ---------- */
  function buildOutdoor(ctx) {
    safe(() => buildVoidRails(ctx), 'antresolės turėklai'); // E13b (b5-erdves.js)
    safe(() => buildRamps(ctx), 'nuovažos'); safe(() => buildPartyNeighbors(ctx), 'sublokuoto namo kaimynas'); // FABLE-B (b7-fable-b-sublokuotas.js)
    safe(() => buildSecretHatches(ctx), 'slapti liukai'); // E3.4 / E3.3 (b3-nuovaza.js, b4-slaptas.js)
    const { p, root } = ctx;
    for (const r of p.rooms) {
      if (!N.isOutdoor(r) || r.pts.length < 3) continue;
      const li = r.level || 0;
      const cz = G.centroid(r.pts);
      const base = li === 0 ? GY(p, cz[0], cz[1]) : M(zOf(p, li));
      const mat = matOf(r.floor || (N.ROOM_TYPES[r.type] || {}).floor || 'out-paving');
      const pick = { kind: 'room', id: r.id };
      let mesh;
      if (r.type === 'terrace') {
        if (li === 0) {
          let lo = Infinity;
          r.pts.forEach((q) => (lo = Math.min(lo, GY(p, q[0], q[1]))));
          const top = M(terraceTopCm(p, r));
          mesh = new T.Mesh(slabGeo(r.pts, Math.min(lo, top - 0.16) - 0.03, top), [mat, matOf('raw-concrete')]);
        } else mesh = new T.Mesh(slabGeo(r.pts, base, base + 0.16), [mat, matOf('raw-concrete')]);
      } else if (r.type === 'pool') {
        const grp = new T.Group();
        // baseinas lieka virš reljefo plokštumos (sklype nėra iškasos): dugnas + vanduo
        grp.add(new T.Mesh(flatGeo(r.pts, base + 0.008), plain('#2a7da6', { roughness: 0.6 })));
        grp.add(new T.Mesh(flatGeo(r.pts, base + 0.022), matOf('out-water')));
        // apvadas
        const n = r.pts.length;
        const b = new Batch();
        const meta = { stage: 'landscape', level: li, part: 'zone' };
        const cop = matOf('out-slabs');
        for (let i = 0; i < n; i++) {
          const a = r.pts[i], c = r.pts[(i + 1) % n];
          const Lw = G.dist(a, c); if (Lw < 1) continue;
          const u = [(c[0] - a[0]) / Lw, (c[1] - a[1]) / Lw];
          const nn = [-u[1], u[0]];
          const out = G.inPoly([a[0] + u[0] * Lw / 2 + nn[0] * 5, a[1] + u[1] * Lw / 2 + nn[1] * 5], r.pts) ? -1 : 1;
          b.obox(meta, a, u, nn, -30, Lw + 30, 0, out * 35, base, base + 0.06, { pn: cop, nn: cop, top: cop, end0: cop, end1: cop });
        }
        b.build(grp);
        mesh = grp;
      } else {
        const lift = r.type === 'lawn' ? 0.022 : r.type === 'gravel' ? 0.018 : 0.03;
        mesh = new T.Mesh(li === 0 ? drapeGeo(p, r.pts, lift) : flatGeo(r.pts, base + lift), mat);
      }
      mesh.traverse((m) => { if (m.isMesh) { m.receiveShadow = true; m.userData.disposable = true; } });
      Object.assign(mesh.userData, { stage: 'landscape', level: li, part: 'zone', pick, disposable: true });
      root.add(mesh); ctx.pick.set(r.id, mesh);
    }
  }

  /* ---------- Langai ir durys ---------- */
  function buildOpenings(ctx, li) {
    const { p, root } = ctx;
    const g = N.levelGeom(p, li);
    const z0 = zOf(p, li);
    for (const at of g.openings) {
      if (!at.wall) continue;
      const o = at.o, w = at.wall;
      const Lw = G.dist(w.a, w.b);
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
      const n = [-u[1], u[0]];
      const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
      const off = w.t / 2 + 15;
      const rp = roomAt(g.rooms, [c[0] + n[0] * off, c[1] + n[1] * off]);
      const rn = roomAt(g.rooms, [c[0] - n[0] * off, c[1] - n[1] * off]);
      const extSide = !rp && rn ? 1 : !rn && rp ? -1 : 0;
      const grp = new T.Group();
      const gdrop = li === 0 && N.Arch && N.Arch.garageDoorDrop ? N.Arch.garageDoorDrop(p, o, rp, rn) : 0; // FABLE-B (Aruodo 1): garažo vartai iki nuleistų garažo grindų
      grp.position.set(M(c[0]), M(z0 + (o.sill || 0) + gdrop), M(c[1]));
      grp.rotation.y = Math.atan2(-u[1], u[0]);
      const dims = { w: M(o.w), h: M(o.h - gdrop), t: M(w.t), ext: extSide, rp, rn }; // rp / rn – kambariai +n / −n pusėje (E3.3 slaptos durys)
      try {
        if (o.kind === 'window') buildWindow(grp, o, dims, p);
        else buildDoor(grp, o, dims, p);
      } catch (e) { console.error('Anga', e); }
      // Kokybė 10 (z-fighting): rėmas / stakta neturi sutapti su sienos angokraščiais – visa anga 3 mm siauresnė ir žemesnė iš kiekvienos pusės
      if (dims.w > 0.05 && dims.h > 0.05) { grp.scale.set((dims.w - 0.006) / dims.w, (dims.h - 0.006) / dims.h, 1); grp.position.y += 0.003; }
      // sujungiame pagal medžiagą – mažiau piešimo kvietimų
      try {
        // V8 / N2: durų varčios (doorPivot) sujungiamos atskirai ir lieka ant vyrių – ėjimo režime jos atsidaro (e-view.js _doorsTick)
        const pivots = grp.children.filter((c) => c.userData && c.userData.doorPivot);
        pivots.forEach((pv) => grp.remove(pv));
        const parts = mergeByMaterial(grp);
        grp.traverse((m) => { if (m.isMesh && !m.userData.shared) m.geometry.dispose(); });
        grp.clear();
        for (const pt of parts) grp.add(new T.Mesh(pt.geo, pt.mat));
        for (const pv of pivots) {
          const pp = mergeByMaterial(pv);
          pv.traverse((m) => { if (m.isMesh && !m.userData.shared) m.geometry.dispose(); });
          pv.clear();
          for (const pt of pp) pv.add(new T.Mesh(pt.geo, pt.mat));
          grp.add(pv);
        }
      } catch (e) { console.error('Angos sujungimas', e); }
      try { if (o.kind === 'window' && N.RoofGeo) clipOpeningToRoof(grp, o, c, u, n, extSide, p, li, z0); } catch (e) { console.error('Lango apkirpimas pagal šlaitą', e); }
      grp.traverse((m) => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true; m.userData.disposable = !m.userData.shared; } });
      Object.assign(grp.userData, { stage: 'openings', level: li, part: 'opening', pick: { kind: 'opening', id: o.id } });
      root.add(grp); ctx.pick.set(o.id, grp);
    }
  }
  function bxLocal(grp, mat, x0, y0, z0, x1, y1, z1) {
    const m = new T.Mesh(new T.BoxGeometry(Math.max(1e-3, x1 - x0), Math.max(1e-3, y1 - y0), Math.max(1e-3, z1 - z0)), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    grp.add(m);
    return m;
  }
  /** Palangės pleištas: x0…x1 išilgai, z A→B (nuo rėmo į išorę), viršus aukštyje yA→yB (nuolydis), apačia yBot. */
  function wedgeLocal(grp, mat, x0, x1, zA, zB, yA, yB, yBot) {
    const V = (x, z, y) => [x, y, z], top = [V(x0, zA, yA), V(x1, zA, yA), V(x1, zB, yB), V(x0, zB, yB)], bot = [V(x0, zA, yBot), V(x1, zA, yBot), V(x1, zB, yBot), V(x0, zB, yBot)];
    const quads = [[top[0], top[1], top[2], top[3]], [bot[3], bot[2], bot[1], bot[0]], [bot[0], bot[1], top[1], top[0]], [bot[2], bot[3], top[3], top[2]], [bot[1], bot[2], top[2], top[1]], [bot[3], bot[0], top[0], top[3]]];
    const pos = []; quads.forEach((q) => [0, 1, 2, 0, 2, 3].forEach((i) => pos.push(...q[i])));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    // žiūrime, kad normalės būtų į išorę: jei vidutinė normalė į vidų (priklauso nuo z krypties) – apverčiame trikampių eiliškumą
    const c = new T.Vector3((x0 + x1) / 2, (yA + yBot) / 2, (zA + zB) / 2), n = g.attributes.normal, p = g.attributes.position; let flip = 0;
    for (let i = 0; i < p.count; i += 3) { const m = new T.Vector3((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3).sub(c); if (m.dot(new T.Vector3(n.getX(i), n.getY(i), n.getZ(i))) < 0) flip++; }
    if (flip > p.count / 6) { for (let i = 0; i < p.count; i += 3) { for (const a of ['position', 'normal']) { const at = g.attributes[a]; const x1_ = at.getX(i + 1), y1_ = at.getY(i + 1), z1_ = at.getZ(i + 1); at.setXYZ(i + 1, at.getX(i + 2), at.getY(i + 2), at.getZ(i + 2)); at.setXYZ(i + 2, x1_, y1_, z1_); } } g.computeVertexNormals(); }
    const m = new T.Mesh(g, mat); m.castShadow = true; grp.add(m); return m;
  }
  /** Trikampių apkirpimas pusplokštumomis (dist ≥ 0 lieka): pozicijos, normalės, UV interpoliuojami. Grąžina naują geometriją (arba null, jei nieko nepakito). */
  function clipGeoByPlanes(geo, planes) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, Nn = g.attributes.normal, Uv = g.attributes.uv, nT = P.count / 3;
    const getV = (i) => ({ p: [P.getX(i), P.getY(i), P.getZ(i)], n: Nn ? [Nn.getX(i), Nn.getY(i), Nn.getZ(i)] : null, u: Uv ? [Uv.getX(i), Uv.getY(i)] : null });
    const lerpV = (a, b, t) => ({ p: a.p.map((x, k) => x + (b.p[k] - x) * t), n: a.n ? a.n.map((x, k) => x + (b.n[k] - x) * t) : null, u: a.u ? a.u.map((x, k) => x + (b.u[k] - x) * t) : null });
    const dist = (pl, v) => pl.normal.x * v.p[0] + pl.normal.y * v.p[1] + pl.normal.z * v.p[2] + pl.constant;
    const out = []; let changed = false;
    for (let t = 0; t < nT; t++) {
      let poly = [getV(3 * t), getV(3 * t + 1), getV(3 * t + 2)];
      for (const pl of planes) {
        const nx = [];
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length], da = dist(pl, a), db = dist(pl, b);
          if (da >= 0) nx.push(a);
          if ((da >= 0) !== (db >= 0)) nx.push(lerpV(a, b, da / (da - db)));
        }
        poly = nx; if (poly.length < 3) break;
      }
      if (poly.length < 3) { changed = true; continue; }
      if (poly.length !== 3) changed = true;
      for (let k = 1; k + 1 < poly.length; k++) out.push(poly[0], poly[k], poly[k + 1]);
    }
    if (!changed) { if (g !== geo) g.dispose(); return null; }
    const pos = new Float32Array(out.length * 3), nor = Nn ? new Float32Array(out.length * 3) : null, uv = Uv ? new Float32Array(out.length * 2) : null;
    out.forEach((v, i) => { pos.set(v.p, i * 3); if (nor) nor.set(v.n, i * 3); if (uv) uv.set(v.u, i * 2); });
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(pos, 3)); if (nor) r.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (uv) r.setAttribute('uv', new T.BufferAttribute(uv, 2));
    if (g !== geo) g.dispose(); r.computeBoundingSphere(); return r;
  }
  /** K13 (kritika 21:55): langas, kurio viršus kyla virš stogo šlaito (frontone / mansardoje) – apkerpamas pagal šlaito plokštumas (trikampė / trapecinė vitrina).
      Plokštumos – šlaitai, kurių daugiakampiai dengia tašką 20–60 cm į vidų nuo angos krašto ir vidurio; medžiagos klonuojamos (bendros nekeičiamos). */
  function clipOpeningToRoof(grp, o, c, u, n, ext, p, li, z0) {
    if (!ext) return;
    const RG = N.RoofGeo, G = N.G, m = RG.model(p), top = z0 + (o.sill || 0) + o.h, planes = [], seen = new Set(), out = [-n[0] * ext, -n[1] * ext].map((v) => -v);
    let need = false;
    for (const s of [-o.w / 2 + 6, 0, o.w / 2 - 6]) for (const dep of [15, 35, 60]) {
      const q = [c[0] + u[0] * s - out[0] * dep, c[1] + u[1] * s - out[1] * dep];
      let hit = false;
      for (const r of m.roofs) { if (!r.pitched || r.level < li) continue; /* e1228: žemesnio priestato stogas viršutinio aukšto lango nekerpa (Aruodo 06) */ for (const f of r.faces || []) { if (!f.pl || !G.inPoly(q, f.pts.map((a) => [a[0], a[1]]))) continue; hit = true; const key = [f.pl.a, f.pl.b, f.pl.c].map((v) => v.toFixed(4)).join(); if (!seen.has(key)) { seen.add(key); planes.push(f.pl); } if (f.pl.a * q[0] + f.pl.b * q[1] + f.pl.c < top - 0.5) need = true; } }
      if (hit) break;
    }
    if (!need || !planes.length) return;
    // z ≤ a·x + b·y + c  (cm)  →  three: Y ≤ a·X + b·Z + c/100  ⇒  a·X − Y + b·Z + c/100 ≥ 0
    const cp = planes.map((pl) => { const l = Math.hypot(pl.a, 1, pl.b); return new T.Plane(new T.Vector3(pl.a / l, -1 / l, pl.b / l), pl.c / 100 / l); });
    grp.updateMatrix(); const inv = grp.matrix.clone().invert(), lp = cp.map((q) => q.clone().applyMatrix4(inv)); // plokštumos – į grupės vietines koordinates
    grp.traverse((mm) => { if (mm.isMesh && mm.geometry) { const g2 = clipGeoByPlanes(mm.geometry, lp); if (g2) { if (!mm.userData.shared) mm.geometry.dispose(); mm.geometry = g2; } } });
  }
  function buildWindow(grp, o, D, p) {
    const st = N.WIN_STYLES[o.style] || N.WIN_STYLES[o.cat] || N.WIN_STYLES.single;
    const fc = o.color || p.exterior.frame || '#2f3338';
    const fm = plain(fc, { roughness: 0.45 });
    const inner = plain(o.colorIn || (o.frame === 'woodal' ? '#c9a27a' : fc === '#2f3338' || fc === '#111214' ? '#f4f4f2' : fc), { roughness: 0.45 });
    const glass = MATS.glass();
    const w = D.w, h = D.h, ft = 0.065, fd = 0.085;
    const zc = D.ext * (D.t / 2 - 0.11);
    const z0 = zc - fd / 2, z1 = zc + fd / 2;
    const fz = (zz) => zz; // vietinė
    // rėmas
    const frame = (x0, y0, x1, y1) => {
      bxLocal(grp, fm, x0, y0, z0, x1, y1, z1);
    };
    frame(-w / 2, 0, w / 2, ft); frame(-w / 2, h - ft, w / 2, h);
    frame(-w / 2, 0, -w / 2 + ft, h); frame(w / 2 - ft, 0, w / 2, h);
    // P: arkinis langas – lenkta rėmo dalis išilgai lanko (stačiakampio kampai lieka mūre, užpildas – b-build.js archFill)
    if (N.Arch && N.Arch.on(o)) {
      const cv = N.Arch.curve(o, 16);
      for (let i = 0; i < cv.length - 1; i++) {
        const ax = cv[i][0] / 100, ay = cv[i][1] / 100, bxx = cv[i + 1][0] / 100, by = cv[i + 1][1] / 100, L = Math.hypot(bxx - ax, by - ay);
        const m = bxLocal(grp, fm, -L / 2 - 0.004, -ft, z0, L / 2 + 0.004, 0, z1);
        m.position.set((ax + bxx) / 2, (ay + by) / 2, (z0 + z1) / 2);
        m.geometry.translate(0, -ft / 2, 0); // rėmas po lanku (į angos vidų)
        m.rotation.z = Math.atan2(by - ay, bxx - ax);
      }
    }
    const cols = st.cols || 1, rows = st.rows || 1;
    const iw = w - 2 * ft, ih = h - 2 * ft;
    const rowH = rows === 2 ? [ih * 0.7, ih * 0.3] : [ih];
    let yy = ft;
    for (let r = 0; r < rows; r++) {
      const rh = rowH[r];
      for (let c2 = 0; c2 < cols; c2++) {
        const cx0 = -w / 2 + ft + (iw * c2) / cols, cx1 = cx0 + iw / cols;
        if (c2 > 0) bxLocal(grp, fm, cx0 - 0.03, yy, z0 + 0.005, cx0 + 0.03, yy + rh, z1 - 0.005);
        // varčia (atidaromos)
        const opens = st.opens && (c2 < st.opens || st.opens >= cols) && r === 0 && o.style !== 'fixed';
        const sash = opens ? 0.045 : 0;
        if (sash) {
          const sx0 = cx0 + 0.01, sx1 = cx1 - 0.01, sy0 = yy + 0.01, sy1 = yy + rh - 0.01;
          bxLocal(grp, fm, sx0, sy0, z0 + 0.01, sx1, sy0 + sash, z1 + 0.005);
          bxLocal(grp, fm, sx0, sy1 - sash, z0 + 0.01, sx1, sy1, z1 + 0.005);
          bxLocal(grp, fm, sx0, sy0, z0 + 0.01, sx0 + sash, sy1, z1 + 0.005);
          bxLocal(grp, fm, sx1 - sash, sy0, z0 + 0.01, sx1, sy1, z1 + 0.005);
          // rankena vidinėje pusėje
          const hz = D.ext >= 0 ? z0 - 0.02 : z1 + 0.02;
          bxLocal(grp, MATS.chrome(), sx1 - sash / 2 - 0.012, sy0 + (sy1 - sy0) * 0.5, hz - 0.01, sx1 - sash / 2 + 0.012, sy0 + (sy1 - sy0) * 0.5 + 0.12, hz + 0.01);
        }
        const gm = bxLocal(grp, glass, cx0 + sash, yy + sash, zc - 0.006, cx1 - sash, yy + rh - sash, zc + 0.006);
        gm.castShadow = false;
      }
      if (r > 0) bxLocal(grp, fm, -w / 2 + ft, yy - 0.03, z0, w / 2 - ft, yy + 0.03, z1);
      yy += rh;
    }
    // vidinės pusės apvadas (vidinis spalvos sluoksnis)
    if (inner !== fm) {
      const zi = D.ext >= 0 ? z0 - 0.002 : z1 + 0.002;
      bxLocal(grp, inner, -w / 2, 0, zi - 0.001, w / 2, ft, zi + 0.001);
      bxLocal(grp, inner, -w / 2, h - ft, zi - 0.001, w / 2, h, zi + 0.001);
    }
    // palangės
    // Kokybė 6: kai palanges stato apdaila (o.sillMat, apdaila-3d.js) – P palangių nestato (dvigubos plokštumos mirgėjo);
    // savoji vidaus palangė 2 mm aukščiau už angos apačią (nebe toje pačioje plokštumoje)
    if ((o.sill || 0) > 5 && D.ext !== 0 && !o.sillMat) {
      const inSide = -D.ext;
      const zin0 = zc + inSide * fd / 2, zin1 = inSide * (D.t / 2 + 0.04);
      const sillM = plain('#f4f3ef', { roughness: 0.4 });
      bxLocal(grp, sillM, -w / 2 - 0.03, -0.028, Math.min(zin0, zin1), w / 2 + 0.03, 0.002, Math.max(zin0, zin1));
      bxLocal(grp, sillM, -w / 2 - 0.045, -0.012, inSide > 0 ? zin1 : zin1 - 0.015, w / 2 + 0.045, 0.002, inSide > 0 ? zin1 + 0.015 : zin1); // palangės priekinė nosis (profilis, ne plokščia lenta)
      const zo0 = zc + D.ext * fd / 2, zo1 = D.ext * (D.t / 2 + 0.05);
      // išorinė palangė (kritikas): skardos profilis prigludęs prie rėmo, ~3 cm iškyša už sienos plokštumos, viršus 8° nuolydžiu į išorę (vanduo nubėga), apačioje lašo briauna
      const zn = D.ext * (D.t / 2 + 0.03);
      wedgeLocal(grp, plain('#767b83', { roughness: 0.35, metalness: 0.6 }), -w / 2 - 0.025, w / 2 + 0.025, zo0, zn, 0.003, -0.012 - Math.abs(zn - zo0) * 0.05, -0.03);
    }
  }

  function handleMats(o) {
    const hk = o.handle || 'lever';
    return hk === 'minimal' ? MATS.black() : hk === 'brass' ? plain('#c9a35a', { roughness: 0.25, metalness: 1 }) : MATS.chrome();
  }
  function buildDoor(grp, o, D, p) {
    const dt = N.DOOR_TYPES[o.cat] || N.DOOR_TYPES[o.type] || N.DOOR_TYPES['int-flat'];
    if (dt.secret && typeof buildSecretDoor === 'function' && buildSecretDoor(grp, o, D, p, dt)) return; // E3.3: slapto kambario maskuotė (b4-slaptas.js)
    const style = dt.style;
    if (style === 'opening') return;
    const w = D.w, h = D.h, t = D.t;
    const col = o.color || (dt.ext ? '#2f3338' : '#f5f5f2');
    const leafM = plain(col, { roughness: 0.5 });
    const frameM = style === 'hidden' ? matOf('reveal') : plain(dt.ext ? col : o.frameColor || col, { roughness: 0.5 });
    const hm = handleMats(o);
    const jt = style === 'hidden' ? 0.01 : 0.045; // staktos plotis
    const fd = dt.ext ? Math.min(t, 0.12) : Math.min(t + 0.02, 0.2);
    const zc = dt.ext ? D.ext * (t / 2 - 0.14) : 0;
    if (style === 'garage') {
      // S27 (kritika 22:40): vartai užeina už sąramos ≥ 5 cm – virš angos viršaus slėpsninė juosta (sienos viduje), kad tarp vartų ir sąramos nebūtų plyšio su dangumi
      const lintelStrip = () => bxLocal(grp, plain(col, { roughness: 0.55, metalness: 0.15 }), -w / 2 + 0.005, h - 0.02, zc - 0.015, w / 2 - 0.005, h + 0.07, zc + 0.015);
      if (typeof isoGarageDoor === 'function' && isoGarageDoor(grp, o, D, col, zc)) { lintelStrip(); return; } // X / Išorė: realesni segmentiniai vartai (c-roof.js)
      const gm = plain(col, { roughness: 0.5, metalness: 0.2 });
      const z = zc;
      const n = Math.max(3, Math.round(h / 0.5));
      for (let i = 0; i < n; i++) {
        const y0 = (h * i) / n, y1 = (h * (i + 1)) / n - 0.01;
        bxLocal(grp, gm, -w / 2, y0, z - 0.02, w / 2, y1, z + 0.02);
      }
      bxLocal(grp, plain('#2a2b2d'), -w / 2 - 0.05, 0, z - 0.03, -w / 2, h + 0.05, z + 0.03);
      bxLocal(grp, plain('#2a2b2d'), w / 2, 0, z - 0.03, w / 2 + 0.05, h + 0.05, z + 0.03);
      bxLocal(grp, plain('#2a2b2d'), -w / 2 - 0.05, h, z - 0.03, w / 2 + 0.05, h + 0.05, z + 0.03);
      lintelStrip();
      return;
    }
    // stakta
    bxLocal(grp, frameM, -w / 2, 0, zc - fd / 2, -w / 2 + jt, h, zc + fd / 2);
    bxLocal(grp, frameM, w / 2 - jt, 0, zc - fd / 2, w / 2, h, zc + fd / 2);
    bxLocal(grp, frameM, -w / 2, h - jt, zc - fd / 2, w / 2, h, zc + fd / 2);
    if (dt.ext) bxLocal(grp, plain('#3a3b3d'), -w / 2, 0, zc - fd / 2, w / 2, 0.02, zc + fd / 2);

    const sw = o.flip ? -1 : 1; // varstymo pusė (+n)
    const hingeLeft = (o.hinge || 'l') === 'l' ? sw > 0 : sw < 0; // vyriai ties −x (a galu)?
    const lt = 0.045;
    const openAng = dt.ext || style === 'pivot' ? 0 : (o.open != null ? o.open : 80) * Math.PI / 180;

    const leaf = (lw, lh, withGlass, sideSign) => {
      // lapas vietinėje sistemoje: nuo x=0 iki x=lw (sideSign=+1) arba nuo 0 iki −lw
      const lg = new T.Group();
      const x0 = sideSign > 0 ? 0 : -lw, x1 = sideSign > 0 ? lw : 0;
      if (withGlass) {
        const fr = 0.11;
        bxLocal(lg, leafM, x0, 0, -lt / 2, x1, fr, lt / 2);
        bxLocal(lg, leafM, x0, lh - fr, -lt / 2, x1, lh, lt / 2);
        bxLocal(lg, leafM, x0, 0, -lt / 2, x0 + fr, lh, lt / 2);
        bxLocal(lg, leafM, x1 - fr, 0, -lt / 2, x1, lh, lt / 2);
        const gl = bxLocal(lg, MATS.glass(), x0 + fr, fr, -0.006, x1 - fr, lh - fr, 0.006);
        gl.castShadow = false;
      } else {
        bxLocal(lg, leafM, x0, 0, -lt / 2, x1, lh, lt / 2);
        const pm = plain(col, { roughness: 0.42 });
        const dk = plain(lum(col) > 0.5 ? '#c9c9c4' : '#1a1b1d', { roughness: 0.6 });
        if (style === 'panel' || style === 'classic') {
          const rowsN = style === 'classic' ? 3 : 2;
          const pw = (x1 - x0) - 0.24;
          const ph = (lh - 0.12 * (rowsN + 1)) / rowsN;
          for (let r = 0; r < rowsN; r++) {
            const y0 = 0.12 + r * (ph + 0.12);
            for (const sz of [-1, 1]) {
              if (style === 'classic') {
                const hw = (pw - 0.1) / 2;
                bxLocal(lg, pm, x0 + 0.12, y0, sz * lt / 2 - 0.006, x0 + 0.12 + hw, y0 + ph, sz * lt / 2 + 0.006);
                bxLocal(lg, pm, x1 - 0.12 - hw, y0, sz * lt / 2 - 0.006, x1 - 0.12, y0 + ph, sz * lt / 2 + 0.006);
              } else bxLocal(lg, pm, x0 + 0.12, y0, sz * lt / 2 - 0.006, x0 + 0.12 + pw, y0 + ph, sz * lt / 2 + 0.006);
            }
          }
        } else if (style === 'groove') {
          for (let k = 1; k <= 4; k++) for (const sz of [-1, 1]) bxLocal(lg, dk, x0 + 0.06, (lh * k) / 5 - 0.004, sz * lt / 2 - 0.003, x1 - 0.06, (lh * k) / 5 + 0.004, sz * lt / 2 + 0.003);
        }
      }
      // rankena prie laisvojo krašto
      const hx = sideSign > 0 ? lw - 0.07 : -lw + 0.07;
      if (o.handle === 'long' || style === 'pivot') {
        for (const sz of [-1, 1]) {
          bxLocal(lg, hm, hx - 0.015, 0.45, sz * (lt / 2 + 0.05) - 0.012, hx + 0.015, 1.65, sz * (lt / 2 + 0.05) + 0.012);
          bxLocal(lg, hm, hx - 0.01, 0.6, sz * lt / 2, hx + 0.01, 0.64, sz * (lt / 2 + 0.05));
          bxLocal(lg, hm, hx - 0.01, 1.46, sz * lt / 2, hx + 0.01, 1.5, sz * (lt / 2 + 0.05));
        }
      } else if (style !== 'hidden' || true) {
        for (const sz of [-1, 1]) {
          const z = sz * (lt / 2 + 0.03);
          const m1 = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.06, 10), hm);
          m1.rotation.x = Math.PI / 2; m1.position.set(hx, 1.0, sz * (lt / 2 + 0.015)); lg.add(m1);
          bxLocal(lg, hm, sideSign > 0 ? hx - 0.13 : hx, 0.99, z - 0.01, sideSign > 0 ? hx : hx + 0.13, 1.01 + 0.012, z + 0.01);
        }
      }
      return lg;
    };

    const iw = w - 2 * jt, ih = h - jt;
    if (style === 'sliding') {
      const lw = iw + 0.06;
      const lg = leaf(lw, ih, false, 1);
      lg.position.set(-w / 2 + jt - 0.03 + lw * 0.45, 0, sw * (t / 2 + 0.04));
      grp.add(lg);
      bxLocal(grp, MATS.metal('#3a3b3d'), -w / 2, ih + 0.02, sw * (t / 2 + 0.02), w / 2 + lw * 0.9, ih + 0.06, sw * (t / 2 + 0.07));
      return;
    }
    if (style === 'double') {
      const lw = iw / 2;
      for (const s of [-1, 1]) {
        const lg = leaf(lw, ih, !dt.ext || true, s > 0 ? -1 : 1);
        const pg = new T.Group();
        pg.position.set(s * (w / 2 - jt), 0, zc);
        pg.add(lg);
        pg.rotation.y = openAng ? -sw * openAng * (s > 0 ? -1 : 1) : 0;
        pg.userData.doorPivot = { base: pg.rotation.y, dir: -sw * (s > 0 ? -1 : 1) }; // V8: ėjimo režime atsidaro priėjus
        grp.add(pg);
      }
      return;
    }
    let lw = iw;
    if (style === 'side') {
      lw = iw * 0.66;
      const gx0 = hingeLeft ? -w / 2 + jt + lw + 0.04 : -w / 2 + jt, gx1 = hingeLeft ? w / 2 - jt : -w / 2 + jt + iw - lw - 0.04;
      bxLocal(grp, frameM, hingeLeft ? gx0 - 0.04 : gx1, 0, zc - fd / 2, hingeLeft ? gx0 : gx1 + 0.04, h, zc + fd / 2);
      const gl = bxLocal(grp, MATS.glass(), gx0, 0.02, zc - 0.006, gx1, ih, zc + 0.006); gl.castShadow = false;
    }
    const glassLeaf = style === 'glass';
    const lg = leaf(lw, ih, glassLeaf, hingeLeft ? 1 : -1);
    const pg = new T.Group();
    pg.position.set(hingeLeft ? -w / 2 + jt : w / 2 - jt, 0, zc);
    pg.add(lg);
    // pasukimas į varstymo pusę
    pg.rotation.y = hingeLeft ? -sw * openAng : sw * openAng;
    pg.userData.doorPivot = { base: pg.rotation.y, dir: hingeLeft ? -sw : sw }; // V8: ėjimo režime atsidaro priėjus
    grp.add(pg);
  }
