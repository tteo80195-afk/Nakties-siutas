/* ARCHITEKTURA-v2 Modulis C – Išorė ir fasadai (agentas MC). N.Core.facade – vienas fasado zonų, latakų, palangių, dangų nuolydžio ribų
   ir išorės palečių šaltinis sąmatai (core/takeoff.js), fasadų brėžiniams (drawings.js), 3D (parts3d/b-build.js, c-roof.js) ir Moduliui B (vanduo).

   Duomenys (projekto p.exterior, papildomai prie v1 laukų; visi neprivalomi):
     facade   – pagrindinė fasado medžiaga (N.MAT, grupė facade);  upper – viršutinių aukštų (li ≥ 1) medžiaga (kaip iki šiol);
     accent   – akcentų medžiaga; accentOn – 'auto' (numatyta: frontonai, jei jų yra, kitaip įėjimo siena) | 'gables' | 'entrance' | 'none';
     plinth   – cokolio spalva (kaip iki šiol); plinthMat – cokolio medžiaga (null – dažytas / dekoratyvinis FAS-06, N.MAT id – pvz. klinkeris,
                'same' – fasadas iki žemės); plinthH – matomas cokolio aukštis, cm (45 … 120; žemė −45 cm, aukščiau 45 cm cokolis užeina ant sienos).
     p.wallProps[sienos raktas].fac – vienos sienos akcentinė medžiaga (išimtis, core/walls.js raktai); senasis p.exterior.wallFac (3D dažymas) – irgi akcentas.
   Zonos (vaidmenys): main (aukšto medžiaga), accent, gable (frontonas), plinth (cokolis). Kiekviena išorinė siena (N.levelGeom ext) ir frontonas:
     bendrasis plotas = ilgis × aukštis (+ cokolio juosta 0,5 m pirmame aukšte; pastogėje – sienos profilis iki stogo), zonų suma = bendrasis − angos.
   API:
     cfg(p), levelMat(p, li), wallMat(p, li, w) → {mat, role}, gableMat(p, li) → {mat, role}, plinthInfo(p) → {mat, code, color, h, ext},
     edgeSegs(p, li, e) – fasado kraštinės dalys pagal sienų medžiagas (brėžiniams), zones(p) → {walls, gables, levels, plinth, shelf, accentOn},
     takeoff(p, X) – fasado sąmatos eilutės (core/takeoff.js facade), roofLines(p) – lietvamzdžių eilutė (core/takeoff.js roof),
     gutters(p) → {eave, runs, pipes, drains, points}, downpipes(p) – taškai Modulio B vandens žemėlapiui (N.Core.site),
     sills(p) → {len, n}, coverRange(id), coverOk(p, id, R), suggestCover(p, R), pitchOf(R),
     palette(key), applyPalette(p, key), paletteDelta(p, key), massWindows(p, patch), windowsU(p), check(p) – taisyklių radiniai.
   Taisyklių skaičiai – prielaida, tikslinama pagal gamintojų instrukcijas ir STR. Kraunamas prieš model.js; N.MAT, N.RoofGeo, N.levelGeom,
   N.Attic, N.STYLES ir kt. skaitomi kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  const nf = (v, d = 2) => (N.fmtN ? N.fmtN(v, d) : String(+(+v).toFixed(d)));

  const PL_VIS = 45; // matomas cokolis: žemė −45 cm (drawings.js TER, 3D TERRAIN_Y)
  const PL_BASE = 50; // cokolio juosta: 45 cm virš žemės + 5 cm žemiau (3D dėžė iki TERRAIN_Y − 5 cm; ankstesnė FAS-06 formulė „× 0,5 m“)
  const PL_MAX = 120;
  const SILL_ADD = 10; // R-WIN-SILL: išorinė palangė = angos plotis + 2 × 5 cm
  const PIPE_MAX = 10; // R-GUT-DOWNPIPE: vienas lietvamzdis ≤ 10 m latako (prielaida)
  const COMPLEX = { 'FAS-01': 1, 'FAS-12': 1 }; // kompleksinės eilutės – su šiltinimu (FAS-05 nereikia)
  const ACCENT_ON = ['auto', 'gables', 'entrance', 'none'];
  const ROLE_NAME = { main: 'pagrindinė dalis', accent: 'akcentai', gable: 'frontonai', plinth: 'cokolis' };
  // R-ROOF-PITCH: dangų nuolydžio ribos (prielaida). Mažiausias nuolydis – N.RoofGeo.coverMin (T24, su šaltiniais), didžiausias – Modulio C lentelė.
  const COVER_MAX = { 'STD-01': 60, 'STD-02': 60, 'STD-03': 90, 'STD-04': 60, 'STD-12': 60, 'STD-11': 85, 'STD-13': 60, 'STD-05': 5, 'STD-06': 5, 'STD-07': 30 };
  const COVER_MIN_X = { 'STD-05': 1, 'STD-06': 1, 'STD-07': 1 };
  const DEG = Math.PI / 180;

  const MAT = (id) => (id && N.MAT && N.MAT[id]) || null;
  const isClinker = (id) => { const m = MAT(id); return !!m && m.price === 'FAS-03' && m.tex === 'brick'; };
  const isWood = (id) => { const m = MAT(id); return !!m && (/^FAS-0[289]$/.test(m.price || '') || /^(sidingH|sidingV|wood)$/.test(m.tex || '')); };
  const memo = new WeakMap();
  const cached = (p, k, fn) => {
    const rev = (p && p._rev) || 0;
    let m = memo.get(p);
    if (!m || m.rev !== rev) { m = { rev }; memo.set(p, m); }
    if (!(k in m)) m[k] = fn();
    return m[k];
  };

  /* ---------- Konfigūracija ---------- */
  function cfg(p) {
    const ex = (p && p.exterior) || {};
    const main = MAT(ex.facade) ? ex.facade : 'fac-plaster-white';
    const h = +ex.plinthH;
    return {
      main,
      upper: MAT(ex.upper) ? ex.upper : null,
      accent: MAT(ex.accent) ? ex.accent : null,
      accentOn: ACCENT_ON.includes(ex.accentOn) ? ex.accentOn : 'auto',
      plinthMat: ex.plinthMat === 'same' ? 'same' : MAT(ex.plinthMat) ? ex.plinthMat : null,
      plinthH: isFinite(h) && h > 0 ? Math.max(PL_VIS, Math.min(PL_MAX, h)) : PL_VIS,
      plinthColor: ex.plinth || '#55595f',
    };
  }
  // nauji namai 37: fasadas kiekvienam aukštui atskirai – p.exterior.levels = { '1': 'fac-…', '2': … } (aukšto indeksas); be jo – „1 a.“ (main) ir „visi viršutiniai“ (upper)
  const levelMat = (p, li) => { const c = cfg(p), lv = (p.exterior || {}).levels, o = lv && lv[li]; return o && MAT(o) ? o : li >= 1 && c.upper ? c.upper : c.main; };
  const dirOf = (o) => (Math.abs(o[0]) > Math.abs(o[1]) ? (o[0] > 0 ? 'E' : 'W') : o[1] > 0 ? 'S' : 'N');
  const polyA = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  /** Vertikalaus daugiakampio plotas (cm²) – kaip roofgeo.js wallArea (frontonų plotas sąmatoje). */
  function vArea(P) {
    const a = P[0], b = P[1];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return Math.abs(polyA(P.map((q) => [(q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1], q[2]])));
  }
  /** Išorinė sienos normalė plane. */
  function outward(p, li, w) {
    const G = N.G, L = G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]];
    const mid = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], off = (w.t || 40) / 2 + 15;
    const inside = N.levelPolys(p, li).some((q) => G.inPoly([mid[0] + n[0] * off, mid[1] + n[1] * off], q));
    return inside ? [-n[0], -n[1]] : n;
  }
  const sameSeg = (w, v) => !!w && !!v && ((N.G.dist(w.a, v.a) < 1 && N.G.dist(w.b, v.b) < 1) || (N.G.dist(w.a, v.b) < 1 && N.G.dist(w.b, v.a) < 1));

  /* ---------- Frontonai (tas pats stogų modelis ir ta pati formulė kaip sąmatoje) ---------- */
  function gableList(p) {
    return cached(p, 'gables', () => {
      const out = [];
      if (!N.groundLevels(p).length) return out;
      const top = N.topLevel(p), R = p.roof || {};
      const RQ = N.RoofGeo ? N.RoofGeo.quantities(p) : null;
      const MQ = RQ && RQ.main;
      if (RQ && (MQ || RQ.parts.length)) {
        N.RoofGeo.model(p).roofs.forEach((r) => {
          if (!r.q || !r.pitched || (r.id === 'main' && r.legacy)) return;
          (r.walls || []).forEach((w, i) => out.push({ li: top, rlevel: r.level == null ? top : r.level, roof: r.id, idx: i, area: vArea(w.pts) / 1e4, dir: w.o ? dirOf(w.o) : null, pts: w.pts }));
        });
      }
      if (!MQ && ['gable', 'barn'].includes(R.type)) {
        const pitch = ((N.RoofGeo && N.RoofGeo.effPitch ? N.RoofGeo.effPitch(R) : R.pitch || 35) * Math.PI) / 180;
        N.coverRects(N.levelPolys(p, top)).forEach((r) => {
          const sx = r[2] - r[0], sy = r[3] - r[1], s = Math.min(sx, sy) / 100;
          const a = (s / 2) * (s / 2) * Math.tan(pitch);
          (sx <= sy ? ['N', 'S'] : ['W', 'E']).forEach((d, i) => out.push({ li: top, rlevel: top, roof: 'legacy', idx: i, area: a, dir: d, pts: null }));
        });
      }
      return out;
    });
  }

  /* ---------- Akcentų vieta ---------- */
  function entrance(p) {
    const ground = N.groundLevels(p);
    if (!ground.length) return null;
    const g0 = ground[0], g = N.levelGeom(p, g0);
    const isEnt = (o) => o.kind === 'door' && (N.DOOR_TYPES[o.type] || {}).ext && (N.DOOR_TYPES[o.type] || {}).style !== 'garage';
    const order = new Map((p.openings || []).map((o, i) => [o, i]));
    const c = g.openings.filter((x) => x.wall && x.wall.ext && isEnt(x.o)).sort((a, b) => (order.get(a.o) || 0) - (order.get(b.o) || 0));
    return c.length ? { li: g0, wall: c[0].wall, key: c[0].wall.key || null, door: c[0].o.id } : null;
  }
  function placement(p) {
    return cached(p, 'place', () => {
      const c = cfg(p);
      if (!c.accent) return { on: 'none', ent: null };
      const on = c.accentOn === 'auto' ? (gableList(p).reduce((s, g) => s + g.area, 0) > 0.05 ? 'gables' : 'entrance') : c.accentOn;
      return { on, ent: on === 'entrance' ? entrance(p) : null };
    });
  }

  /** Sienos fasado medžiaga ir zonos vaidmuo: {mat, role}. Tą pačią funkciją naudoja 3D (b-build.js), brėžiniai ir sąmata. */
  function wallMat(p, li, w) {
    const c = cfg(p), lm = levelMat(p, li);
    const AK = N.Attic && N.Attic.info(p);
    if (!w || !w.ext || (AK && AK.li === li)) return { mat: lm, role: 'main' };
    const wp = p.wallProps || {};
    for (const k of w.keys || (w.key ? [w.key] : [])) { const f = wp[k] && wp[k].fac; if (MAT(f)) return { mat: f, role: 'accent' }; }
    const wf = N.wallFacade ? N.wallFacade(p, li, w.a, w.b) : null;
    if (wf && wf !== lm) return { mat: wf, role: 'accent' };
    const pl = placement(p);
    if (pl.on === 'entrance' && pl.ent && pl.ent.li === li && sameSeg(pl.ent.wall, w)) return { mat: c.accent, role: 'accent' };
    return { mat: lm, role: 'main' };
  }
  /** Frontono medžiaga (aukštas li – stogo aukštas). */
  function gableMat(p, li) {
    const c = cfg(p);
    return placement(p).on === 'gables' && c.accent ? { mat: c.accent, role: 'gable' } : { mat: levelMat(p, li), role: 'gable' };
  }
  /** Cokolis: medžiaga (null – dažytas FAS-06), kainos kodas, spalva, matomas aukštis h ir dalis virš grindų ext (cm). */
  function plinthInfo(p, wm) {
    const c = cfg(p);
    const mat = c.plinthMat === 'same' ? wm || c.main : c.plinthMat;
    const m = MAT(mat);
    return { mat: m ? mat : null, code: m ? m.price : 'FAS-06', mult: m ? m.mult : 1, color: m ? m.color : c.plinthColor, tex: m ? m.tex : null, h: c.plinthH, ext: c.plinthH - PL_VIS, same: c.plinthMat === 'same' };
  }

  /** Fasado kraštinės (drawings.js outerEdges, sienų ašimis) dalys pagal sienų medžiagas: [{s0, s1, mat, role}] (cm nuo e.a). */
  function edgeSegs(p, li, e) {
    const G = N.G, g = N.levelGeom(p, li), lm = levelMat(p, li);
    const out = [];
    g.walls.forEach((w) => {
      if (!w.ext) return;
      const pa = G.proj(e.a, e.b, w.a), pb = G.proj(e.a, e.b, w.b);
      if (pa.d > 2 || pb.d > 2) return;
      const s0 = Math.max(0, Math.min(pa.t, pb.t) * e.L), s1 = Math.min(e.L, Math.max(pa.t, pb.t) * e.L);
      if (s1 - s0 < 1) return;
      const wm = wallMat(p, li, w);
      out.push({ s0, s1, mat: wm.mat, role: wm.role });
    });
    out.sort((a, b) => a.s0 - b.s0);
    const res = [];
    let cur = 0;
    for (const s of out) {
      if (s.s0 > cur + 1) res.push({ s0: cur, s1: s.s0, mat: lm, role: 'main' });
      const last = res[res.length - 1];
      if (last && last.mat === s.mat && last.role === s.role) last.s1 = Math.max(last.s1, s.s1);
      else res.push({ s0: Math.max(cur, s.s0), s1: s.s1, mat: s.mat, role: s.role });
      cur = Math.max(cur, s.s1);
    }
    if (cur < e.L - 1) res.push({ s0: cur, s1: e.L, mat: lm, role: 'main' });
    if (res.length) { res[0].s0 = 0; res[res.length - 1].s1 = e.L; }
    return res.length ? res : [{ s0: 0, s1: e.L, mat: lm, role: 'main' }];
  }

  /** Išorės kontūrų kraštinės su išoriniu poslinkiu t/2 (kaip drawings.js outerEdges): [{a, b, u, o, L, a2, b2, sA, sB}]. */
  function edgesOf(p, li) {
    return cached(p, 'edges' + li, () => {
      const G = N.G, g = N.levelGeom(p, li), t = (p.settings && p.settings.extWall) || 40;
      const inRoom = (pt) => g.rooms.some((r) => G.inPoly(pt, r.pts));
      const isect = (p1, d1, p2, d2) => { const den = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(den) < 1e-6) return null; const s = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den; return [p1[0] + d1[0] * s, p1[1] + d1[1] * s]; };
      const res = [];
      for (const loop of g.loops || []) {
        const E = [];
        for (let i = 0; i < loop.length; i++) {
          const a = loop[i], b = loop[(i + 1) % loop.length], L = G.dist(a, b);
          if (L < 0.5) continue;
          const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [-u[1], u[0]], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          E.push({ a, b, u, L, o: inRoom([mid[0] + nn[0] * 12, mid[1] + nn[1] * 12]) ? [-nn[0], -nn[1]] : nn });
        }
        const off = (e) => [e.a[0] + (e.o[0] * t) / 2, e.a[1] + (e.o[1] * t) / 2];
        const V = E.map((e, i) => { const pv = E[(i - 1 + E.length) % E.length]; return isect(off(pv), pv.u, off(e), e.u) || off(e); });
        E.forEach((e, i) => {
          const a2 = V[i], b2 = V[(i + 1) % E.length];
          res.push(Object.assign(e, { a2, b2, sA: (a2[0] - e.a[0]) * e.u[0] + (a2[1] - e.a[1]) * e.u[1], sB: (b2[0] - e.a[0]) * e.u[0] + (b2[1] - e.a[1]) * e.u[1] }));
        });
      }
      return res;
    });
  }
  /** Matoma fasado dalis išilgai sienos (cm nuo w.a): kontūro kampuose – iki išorinių paviršių sankirtos, kraštinės viduryje – iki sienos galo.
      3D (b-build.js) fasado apdailą karpo pagal ją, kad zona neužeitų ant gretimos sienos (kaip fasadų brėžinyje). null – nežinoma. */
  function faceSpan(p, li, w) {
    const G = N.G, Lw = G.dist(w.a, w.b);
    if (Lw < 1) return null;
    for (const e of edgesOf(p, li)) {
      const pa = G.proj(e.a, e.b, w.a), pb = G.proj(e.a, e.b, w.b);
      if (pa.d > 2 || pb.d > 2) continue;
      const ta = pa.t * e.L, tb = pb.t * e.L; // sienos galų padėtis kraštinėje
      if (Math.max(ta, tb) < 1 || Math.min(ta, tb) > e.L - 1) continue;
      const map = (te) => (te < 1 ? e.sA : te > e.L - 1 ? e.sB : te); // kraštinės koordinatė
      const fa = map(ta), fb = map(tb);
      const dirSame = ta <= tb;
      // atgal į sienos koordinatę s (nuo w.a)
      return dirSame ? { s0: fa - ta, s1: Lw + (fb - tb) } : { s0: ta - fa, s1: Lw + (tb - fb) };
    }
    return null;
  }

  /* ---------- Zonos ---------- */
  function atticGross(p, AK, w) {
    const G = N.G, Lw = G.dist(w.a, w.b);
    if (Lw < 2) return 0;
    const mid = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
    const insideP = N.levelPolys(p, AK.li).some((q) => G.inPoly([mid[0] + n[0] * (w.t / 2 + 15), mid[1] + n[1] * (w.t / 2 + 15)], q));
    const sp = faceSpan(p, AK.li, w) || { s0: 0, s1: Lw }; // TK-102: išorinio paviršiaus ilgis (kampuose – iki paviršių sankirtos)
    const pr = N.Attic.wallProfile(p, w.a, w.b, insideP ? -w.t / 2 : w.t / 2, 99999, sp.s0, sp.s1, 'under');
    let s = 0; for (let i = 1; i < pr.length; i++) s += ((pr[i].top + pr[i - 1].top) / 2) * (pr[i].s - pr[i - 1].s);
    return s / 1e4;
  }
  const zoneOf = (role, mat, area, pl) => {
    const m = MAT(mat);
    return { role, mat: m ? mat : null, code: m ? m.price : pl ? pl.code : 'FAS-06', mult: m ? m.mult || 1 : 1, area };
  };

  /** Fasado zonos: { walls: [{li, key, a, b, len, h, dir, kind, gross, open, zones: [{role, mat, code, mult, area}], net}], gables, levels, plinth, shelf, accentOn }. */
  function zones(p) {
    return cached(p, 'zones', () => {
      const G = N.G, c = cfg(p);
      const res = { cfg: c, walls: [], gables: [], levels: {}, plinth: { len: 0, area: 0 }, shelf: { len: 0, walls: 0 }, accentOn: 'none', entrance: null };
      const ground = N.groundLevels(p);
      if (!ground.length) return res;
      const top = N.topLevel(p), g0 = ground[0];
      const AK = N.Attic && N.Attic.info(p);
      const pl = placement(p);
      res.accentOn = pl.on;
      res.entrance = pl.ent ? { li: pl.ent.li, key: pl.ent.key, door: pl.ent.door } : null;
      const P0 = plinthInfo(p);
      const ext = P0.ext;
      ground.forEach((li, k) => {
        const L = N.getLevel(p, li) || { height: 280, slab: 30 };
        const h = (L.height + (k < ground.length - 1 ? L.slab : 25)) / 100;
        const g = N.levelGeom(p, li);
        const attic = !!(AK && AK.li === li);
        const lv = (res.levels[li] = { li, h, attic, gross: 0, open: 0, net: 0, gable: 0, plinth: 0 });
        g.walls.forEach((w) => {
          if (!w.ext) return;
          if (N.Party && N.Party.is(p, w)) return; // FABLE-B (Aruodo 6): bendra siena su kaimynu – be fasado apdailos
          const len = G.dist(w.a, w.b) / 100;
          // TK-102 (TIKSLUMAS): fasadas ir cokolis – išorinio paviršiaus ilgiu (faceSpan: kampuose iki išorinių paviršių sankirtos), ne ašimis
          const fs = faceSpan(p, li, w), span = fs ? Math.max(0, fs.s1 - fs.s0) / 100 : len;
          const ops = g.openings.filter((x) => x.wall === w);
          const open = ops.reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
          const wm = wallMat(p, li, w);
          const zs = [];
          let gross;
          if (attic) {
            gross = atticGross(p, AK, w);
            zs.push(zoneOf(wm.role, wm.mat, gross - open));
          } else {
            gross = span * h;
            let mainA = gross - open;
            if (li === g0) {
              // cokolis: 0,5 m juosta + dalis virš grindų (plinthH > 45 cm), atėmus angas toje dalyje
              const ov = ext > 0 ? ops.reduce((s, x) => { const y0 = Math.max(0, x.o.sill || 0); return s + (x.o.w * Math.max(0, Math.min(ext, y0 + x.o.h) - y0)) / 1e4; }, 0) : 0;
              const up = (span * Math.max(0, ext)) / 100 - ov;
              const plA = (span * PL_BASE) / 100 + up;
              mainA -= up;
              gross += (span * PL_BASE) / 100;
              const P = plinthInfo(p, wm.mat);
              zs.push(zoneOf('plinth', P.mat, plA, P));
              res.plinth.len += span; res.plinth.area += plA; lv.plinth += plA;
              if (isClinker(wm.mat) || isClinker(P.mat)) { res.shelf.len += len; res.shelf.walls++; }
            }
            zs.unshift(zoneOf(wm.role, wm.mat, mainA));
          }
          const net = zs.reduce((s, z) => s + z.area, 0);
          lv.gross += gross; lv.open += open; lv.net += net;
          res.walls.push({ li, key: w.key || null, keys: w.keys || null, a: w.a, b: w.b, len, span, h, dir: dirOf(outward(p, li, w)), kind: attic ? 'attic' : 'wall', gross, open, zones: zs, net });
        });
      });
      gableList(p).forEach((gb) => {
        const gm = gableMat(p, gb.rlevel);
        const z = zoneOf('gable', gm.mat, gb.area);
        res.gables.push(Object.assign({}, gb, { kind: 'gable', gross: gb.area, open: 0, zones: [z], net: gb.area }));
        const lv = res.levels[gb.li];
        if (lv && !lv.attic) { lv.gable += gb.area; lv.gross += gb.area; lv.net += gb.area; }
      });
      res.plinth.mat = P0.mat; res.plinth.code = P0.code; res.plinth.h = P0.h;
      return res;
    });
  }

  /* ---------- Sąmata: fasado eilutės (core/takeoff.js facade) ---------- */
  /** Kiekis iki 0,1 (pusė – aukštyn), prieš tai nuėmus slankiojo kablelio sumavimo triukšmą (1e-6): Σ zonų plotų priklauso nuo sienų
      eilės (p.rooms tvarka), pvz. 158,925 ir 158,92499999999998 neturi duoti skirtingų kiekių (TK-303). */
  const q1 = (v) => Math.round(Math.round(v * 1e6) / 1e5) / 10;
  function takeoff(p, X) {
    const out = [];
    const add = (stage, code, qty, opts = {}) => { if (!(qty > 0)) return; out.push({ stage, code, qty, unit: opts.unit, basis: opts.b || null, el: (opts.b && opts.b.el) || [], name: opts.name, mult: opts.mult, hmult: opts.hmult, add: opts.add, level: opts.level, sub: opts.sub, tag: opts.tag, opts }); };
    const Z = zones(p);
    const ground = N.groundLevels(p);
    if (!ground.length) return out;
    const B = (f, el) => ({ f, el: el || [] });
    const top = N.topLevel(p), g0 = ground[0];
    const plDesc = (r) => (r === 'gable' ? t('frontonai') : Z.accentOn === 'entrance' ? t('įėjimo siena') : t('akcentai'));
    ground.forEach((i) => {
      const lv = Z.levels[i];
      if (!lv) return;
      const lm = MAT(levelMat(p, i)) || MAT('fac-plaster-white');
      const ws = Z.walls.filter((w) => w.li === i);
      const extLen = ws.reduce((s, w) => s + (w.span != null ? w.span : w.len), 0);
      const zl = ws.flatMap((w) => w.zones.filter((z) => z.role !== 'plinth')).concat(lv.attic ? [] : Z.gables.filter((g) => g.li === i).map((g) => g.zones[0]));
      const a = Math.max(0, zl.reduce((s, z) => s + z.area, 0));
      const byMat = new Map();
      zl.forEach((z) => { const k = z.mat || '-'; const o = byMat.get(k) || { mat: z.mat, code: z.code, mult: z.mult, area: 0, roles: new Set() }; o.area += z.area; o.roles.add(z.role); byMat.set(k, o); });
      const own = [...byMat.values()].filter((o) => o.mat !== lm.id);
      const ownA = own.reduce((s, o) => s + o.area, 0);
      const wEl = [{ k: 'walls', li: i, ext: true }];
      const fcB = B(lv.attic ? `pastogės fasadas su frontonais iki stogo − išorinės angos ${nf(lv.open)} m² = ${nf(a)} m²`
        : `išorinių sienų ilgis išoriniu paviršiumi ${nf(extLen)} m × aukštis ${nf(lv.h)} m − išorinės angos ${nf(lv.open)} m²${lv.gable > 0 ? ` + frontonai ${nf(lv.gable)} m²` : ''} = ${nf(a)} m²${ownA > 0 ? ` − kitos zonų medžiagos ${nf(ownA)} m²` : ''}${i === g0 && Z.plinth.area - (Z.plinth.len * PL_BASE) / 100 > 0.005 ? ` − cokolis virš grindų ${nf(Z.plinth.area - (Z.plinth.len * PL_BASE) / 100)} m²` : ''} (fasado zonos, N.Core.facade)`, wEl);
      add('facade', lm.price, q1(a - ownA), { mult: lm.mult, name: 'Fasadas: ' + lm.name.toLowerCase() + ' – ' + N.levelName(i), level: i, b: fcB });
      own.forEach((o) => {
        const om = MAT(o.mat);
        if (!om) return;
        const what = [...o.roles].map((r) => (r === 'main' ? t('pagrindinė dalis') : plDesc(r))).join(', ');
        add('facade', om.price, q1(o.area), { mult: om.mult, name: 'Fasadas: ' + om.name.toLowerCase() + ' – ' + what + ', ' + N.levelName(i), level: i, b: B(`${what}: zonų plotas ${nf(o.area)} m² (fasado zonos, N.Core.facade)`, wEl) });
      });
      // šiltinimas ventiliuojamam fasadui: zonos, kurių apdaila be šiltinimo (FAS-01 / FAS-12 – kompleksinės, su šiltinimu)
      const vent = [...byMat.values()].filter((o) => !COMPLEX[o.code]).reduce((s, o) => s + o.area, 0);
      add('facade', 'FAS-05', q1(vent), { level: i, b: vent < a - 0.05 ? B(`zonos be šiltinimo kainoje (ne FAS-01 / FAS-12): ${nf(vent)} m² iš ${nf(a)} m²`, wEl) : fcB });
      // šiltinimo storis ir rūšis: FAS-01 / FAS-05 kainose – 20 cm; skirtumas – 5 cm sluoksniais
      const I = N.insulOf(p, lm.price), T = N.INSUL_TYPES;
      if (I.type === I.defType) {
        if (I.wall !== I.wall0) add('facade', T[I.type].price, q1(a), { b: B(`fasado plotas ${nf(a, 1)} m² × papildomas storis (${I.wall} − ${I.wall0}) ÷ 5 cm`, wEl), mult: (I.wall - I.wall0) / 5, hmult: (I.wall - I.wall0) / 5, name: `Fasado šiltinimas: ${T[I.type].name.toLowerCase()} ${I.wall0} → ${I.wall} cm – ${N.levelName(i)}`, level: i });
      } else {
        add('facade', T[I.defType].price, q1(a), { b: fcB, mult: -I.wall0 / 5, hmult: -I.wall0 / 5, name: `Fasado šiltinimas: be ${T[I.defType].name.toLowerCase()} ${I.wall0} cm – ${N.levelName(i)}`, level: i });
        add('facade', T[I.type].price, q1(a), { b: B(`fasado plotas ${nf(a, 1)} m² × storis ${I.wall} ÷ 5 cm`, wEl), mult: I.wall / 5, hmult: I.wall / 5, name: `Fasado šiltinimas: ${T[I.type].name.toLowerCase()} ${I.wall} cm – ${N.levelName(i)}`, level: i });
      }
    });
    // cokolis (zonos) – pagal medžiagą
    const pz = new Map();
    Z.walls.forEach((w) => w.zones.forEach((z) => { if (z.role !== 'plinth') return; const k = z.code + '|' + (z.mat || ''); const o = pz.get(k) || { code: z.code, mat: z.mat, mult: z.mult, area: 0 }; o.area += z.area; pz.set(k, o); }));
    const pEl = [{ k: 'walls', li: g0, ext: true }];
    const ext = Z.cfg.plinthH - PL_VIS;
    pz.forEach((o) => {
      const m = MAT(o.mat);
      add('facade', o.code, q1(o.area), { mult: m ? m.mult : undefined, name: m ? 'Cokolis: ' + m.name.toLowerCase() : undefined, b: B(`cokolis: išorinių sienų perimetras išoriniu paviršiumi ${nf(Z.plinth.len)} m × ${nf((PL_BASE + Math.max(0, ext)) / 100)} m${ext > 0 ? ` (matomas ${Z.cfg.plinthH} cm, iš jų ${ext} cm virš grindų − angos)` : ''}`, pEl) });
    });
    // R-FAC-CLINKER-SHELF: klinkerio apdailai – atrama pamate
    if (Z.shelf.len > 0.05) add('found', 'PAM-09', q1(Z.shelf.len), { name: t('Pamato atrama klinkerio apdailai (pamato praplatinimas / atraminis kampuotis)'), b: B(`R-FAC-CLINKER-SHELF: pirmo aukšto sienų su klinkerio apdaila ar klinkerio cokoliu ilgis ${nf(Z.shelf.len)} m (${Z.shelf.walls} sienos)`, pEl) });
    return out;
  }

  /* ---------- Latakai ir lietvamzdžiai ---------- */
  const len3 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0));
  /** Sujungia karnizo atkarpas į ištisinius latakų ruožus (galai ≤ 5 cm plane, aukščių skirtumas ≤ 3 cm). */
  function chains(lines) {
    const segs = lines.map((L) => ({ a: L.a, b: L.b, used: false }));
    const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 5 && Math.abs((p[2] || 0) - (q[2] || 0)) < 3;
    const runs = [];
    for (const s of segs) {
      if (s.used) continue;
      s.used = true;
      const pts = [s.a, s.b];
      let grew = true;
      while (grew) {
        grew = false;
        for (const o of segs) {
          if (o.used) continue;
          const head = pts[0], tail = pts[pts.length - 1];
          if (near(tail, o.a)) { pts.push(o.b); o.used = grew = true; }
          else if (near(tail, o.b)) { pts.push(o.a); o.used = grew = true; }
          else if (near(head, o.b)) { pts.unshift(o.a); o.used = grew = true; }
          else if (near(head, o.a)) { pts.unshift(o.b); o.used = grew = true; }
        }
      }
      let len = 0; for (let i = 1; i < pts.length; i++) len += len3(pts[i - 1], pts[i]);
      const closed = pts.length > 2 && near(pts[0], pts[pts.length - 1]);
      runs.push({ pts, len: len / 100, closed });
    }
    return runs;
  }
  /** Taškas ruože atstumu s (cm) nuo pradžios. */
  function atLen(pts, s) {
    for (let i = 1; i < pts.length; i++) {
      const l = len3(pts[i - 1], pts[i]);
      if (s <= l + 1e-6 || i === pts.length - 1) { const k = l > 0 ? Math.min(1, s / l) : 0; return pts[i - 1].map((v, j) => v + ((pts[i][j] || 0) - v) * k); }
      s -= l;
    }
    return pts[0];
  }
  /** TK-701: taškas uždaro karnizo atkarpų sekoje atstumu s (cm) – tik ant karnizo atkarpų (tarpai tarp jų praleidžiami). */
  function atParts(parts, s) {
    for (let i = 0; i < parts.length; i++) {
      const l = parts[i].len * 100;
      if (s <= l + 1e-6 || i === parts.length - 1) return atLen(parts[i].pts, Math.min(s, l));
      s -= l;
    }
    return parts[0].pts[0];
  }
  /** Latakai (= karnizų ilgis, tie patys stogo modelio karnizai kaip STD-09) ir lietvamzdžiai pagal R-GUT-DOWNPIPE; plokščių stogų įlajos – taškai 'drain'. */
  function gutters(p) {
    return cached(p, 'gutters', () => {
      const res = { eave: 0, runs: [], pipes: 0, drains: 0, points: [], legacy: false };
      if (!N.groundLevels(p).length || !N.RoofGeo) return res;
      const RQ = N.RoofGeo.quantities(p);
      const MQ = RQ && RQ.main;
      const m = N.RoofGeo.model(p);
      const R = p.roof || {};
      m.roofs.forEach((r) => {
        if (!r.q || (r.id === 'main' && (r.legacy || !MQ))) return;
        const plan = r.q.plan || 0;
        const li = r.level == null ? N.topLevel(p) : r.level;
        if (r.pitched) {
          let rr = chains((r.lines && r.lines.eave) || []).filter((x) => x.len > 0.05);
          // TK-701 (TIKSLUMAS): stogas be frontonų, viršutinių kraštų ir sandūrų su siena (keturšlaitis) – karnizas uždaras kontūras, vienas latako
          // ruožas, kurio ilgis = karnizų ilgis (tas pats kaip latakų STD-09). Stogo modelio karnizų atkarpos ties L kampais ir įstrižomis
          // kraštinėmis ne visada susijungia (l-istriza: 47,6 m → 3 ruožai 15,8 + 8 + 23,4 m → 2 + 1 + 3 = 6 lietvamzdžiai vietoj ⌈47,6 ÷ 10⌉ = 5)
          const q = r.q, loop = q && (q.eave || 0) > 0.05 && (q.rake || 0) < 0.05 && (q.top || 0) < 0.05 && (q.flash || 0) < 0.05;
          if (loop && rr.length && !(rr.length === 1 && rr[0].closed && Math.abs(rr[0].len - q.eave) < 0.05)) {
            const parts = rr.slice();
            rr = [{ pts: parts.flatMap((x) => x.pts), len: q.eave, closed: true, parts }];
          }
          const pts = [];
          rr.forEach((run) => {
            const n = Math.max(1, Math.ceil(run.len / PIPE_MAX - 1e-9));
            run.n = n; run.roof = r.id;
            const L = run.len * 100;
            for (let i = 0; i < n; i++) {
              const s = run.closed ? (L * i) / n : n === 1 ? L : (L * i) / (n - 1);
              const q = run.parts ? atParts(run.parts, (s * run.parts.reduce((a, x) => a + x.len, 0)) / run.len) : atLen(run.pts, s);
              pts.push({ x: q[0], y: q[1], z: q[2] || 0, kind: 'pipe', roof: r.id, li, run: res.runs.length });
            }
            res.runs.push(run);
            res.eave += run.len;
            res.pipes += n;
          });
          pts.forEach((q) => { q.area = pts.length ? plan / pts.length : 0; res.points.push(q); });
        } else if (r.flat) {
          const dr = r.drains || [];
          dr.forEach((d) => { res.points.push({ x: d[0], y: d[1], z: d[2] || 0, kind: 'drain', roof: r.id, li, area: dr.length ? plan / dr.length : 0 }); res.drains++; });
        }
      });
      // senieji pagrindinio stogo tipai be modelio (mansarda, drugelis): karnizai pagal stačiakampius (apytiksliai)
      const rt = N.ROOF_TYPES[R.type] || {};
      if (!MQ && rt.pitched) {
        res.legacy = true;
        const top = N.topLevel(p), S = p.settings || {};
        const grow = (S.extWall || 40) / 2 + (R.type !== 'barn' ? R.overhang || 0 : 0);
        const zE = (N.levelZ ? N.levelZ(p, top) : 0) + ((N.getLevel(p, top) || {}).height || 280) + ((N.getLevel(p, top) || {}).slab || 30);
        N.coverRects(N.RoofGeo.mainPolys ? N.RoofGeo.mainPolys(p) : N.levelPolys(p, top)).forEach((q) => {
          const x0 = q[0] - grow, y0 = q[1] - grow, x1 = q[2] + grow, y1 = q[3] + grow;
          const plan = ((x1 - x0) * (y1 - y0)) / 1e4;
          let pts = [];
          if (R.type === 'butterfly') {
            // vanduo – į vidurinį slėnį, išleidžiamas abiejuose jo galuose
            const alongX = x1 - x0 >= y1 - y0, my = (y0 + y1) / 2, mx = (x0 + x1) / 2;
            pts = alongX ? [[x0, my], [x1, my]] : [[mx, y0], [mx, y1]];
          } else {
            const run = { pts: [[x0, y0, zE], [x1, y0, zE], [x1, y1, zE], [x0, y1, zE], [x0, y0, zE]], len: (2 * (x1 - x0 + y1 - y0)) / 100, closed: true, roof: 'main' };
            run.n = Math.max(1, Math.ceil(run.len / PIPE_MAX - 1e-9));
            for (let i = 0; i < run.n; i++) pts.push(atLen(run.pts, (run.len * 100 * i) / run.n));
            res.runs.push(run); res.eave += run.len;
          }
          pts.forEach((v) => res.points.push({ x: v[0], y: v[1], z: zE, kind: 'pipe', roof: 'main', li: top, area: plan / pts.length, legacy: true }));
          res.pipes += pts.length;
        });
      }
      try { clearPipesFromOpenings(p, res); } catch (e) { /* lietvamzdžių stumdymas neprivalomas */ }
      // kritika 13:30 (#2): lietvamzdis niekada ne patalpoje – taškai, patenkantys į to paties aukšto patalpų kontūrą (karnizas virš vidinės ribos tarp žemesnio stogo ir viršutinio tūrio), šalinami
      try {
        const G = N.G, tw = ((p.settings || {}).extWall || 40) / 2 + 8; let dropped = 0;
        res.points = res.points.filter((q) => {
          if (q.kind !== 'pipe' || q.legacy || q.li == null) return true;
          const part = (p.roofs || []).find((x) => x.id === q.roof), rl = part && (part.rooms || []).length ? Math.max(...(part.rooms || []).map((id) => { const rm = p.rooms.find((r) => r.id === id); return rm ? rm.level || 0 : 0; })) : q.li;
          const inside = N.levelPolys(p, rl).some((Pp) => G.inPoly([q.x, q.y], Pp)) && !(N.levelGeom(p, rl).walls || []).some((w) => w.ext && G.proj(w.a, w.b, [q.x, q.y]).d <= tw);
          if (inside) dropped++;
          return !inside;
        });
        if (dropped) res.pipes = Math.max(0, res.pipes - dropped);
      } catch (e) { /* neprivaloma */ }
      return res;
    });
  }
  /** K16 (kritika 21:55): lietvamzdis neina per langus ir duris – taškas stumiamas išilgai karnizo / sienos tiek, kad būtų ≥ 15 cm nuo angos krašto (ir ne arčiau kaip 12 cm iki sienos kampo).
      Atsižvelgiama į visų aukštų angas po tuo karnizu, kuriuos vamzdis kerta leisdamasis (iki 1,3 m už sienos). */
  function clearPipesFromOpenings(p, res) {
    const G = N.G, GAP = 15, walls = [];
    (p.levels || []).forEach((Lv) => {
      if (Lv.idx < 0) return;
      const g = N.levelGeom(p, Lv.idx);
      (g.openings || []).forEach((x) => {
        const w = x.wall, o = x.o; if (!w || !w.ext || (o.kind !== 'window' && o.kind !== 'door')) return;
        const Lw = G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], on = outward(p, Lv.idx, w);
        walls.push({ a: w.a, u, on, Lw, t: w.t || 40, s0: x.along - o.w / 2 - GAP, s1: x.along + o.w / 2 + GAP, li: Lv.idx });
      });
    });
    if (!walls.length) return;
    const hits = (q) => walls.some((W) => { const dx = q.x - W.a[0], dy = q.y - W.a[1], al = dx * W.u[0] + dy * W.u[1], out = dx * W.on[0] + dy * W.on[1]; return !(out < W.t / 2 - 6 || out > W.t / 2 + 130 || al < -1 || al > W.Lw + 1 || al <= W.s0 || al >= W.s1); });
    res.points.forEach((q) => {
      if (q.kind !== 'pipe') return;
      for (let it = 0; it < 6; it++) {
        let moved = false;
        for (const W of walls) {
          const dx = q.x - W.a[0], dy = q.y - W.a[1], al = dx * W.u[0] + dy * W.u[1], out = dx * W.on[0] + dy * W.on[1];
          if (out < W.t / 2 - 6 || out > W.t / 2 + 130 || al < -1 || al > W.Lw + 1 || al <= W.s0 || al >= W.s1) continue;
          // artimesnė laisva pusė (dešinėn / kairėn); sienos kraštas – 12 cm atstumas
          const cand = [W.s0 - 0.5, W.s1 + 0.5].filter((v) => v > 12 && v < W.Lw - 12).sort((a, b) => Math.abs(a - al) - Math.abs(b - al));
          if (!cand.length) continue;
          const d = cand[0] - al; q.x += W.u[0] * d; q.y += W.u[1] * d; moved = true; q.moved = (q.moved || 0) + Math.abs(d);
        }
        if (!moved) break;
      }
      // liko susikirtimas (įstrižos / trumpos sienos, erkeris): ieškoma artimiausios laisvos vietos pačioje karnizo linijoje (kas 10 cm)
      if (hits(q) && q.run != null && res.runs[q.run]) {
        const run = res.runs[q.run], pts = run.pts, Lr = run.len * 100; let best = null;
        for (let sOff = 0; sOff <= Lr + 1; sOff += 10) { const c = atLen(pts, Math.min(sOff, Lr)); const t = { x: c[0], y: c[1] }; if (hits(t)) continue; const d = Math.hypot(t.x - q.x, t.y - q.y); if (!best || d < best.d) best = { d, c }; }
        if (best && best.d < 600) { q.x = best.c[0]; q.y = best.c[1]; q.z = best.c[2] || q.z; q.moved = (q.moved || 0) + best.d; }
      }
      // be karnizo linijos (laužtinis „drugelis“) arba jos nepakako: artimiausia laisva vieta išilgai tos pačios sienos (kas 5 cm, iki 6 m)
      if (hits(q)) {
        const W = walls.find((w) => { const dx = q.x - w.a[0], dy = q.y - w.a[1], al = dx * w.u[0] + dy * w.u[1], out = dx * w.on[0] + dy * w.on[1]; return out >= w.t / 2 - 6 && out <= w.t / 2 + 130 && al > w.s0 && al < w.s1; });
        const al0 = W ? (q.x - W.a[0]) * W.u[0] + (q.y - W.a[1]) * W.u[1] : 0;
        for (let d = 5; W && d <= 600; d += 5) {
          const t = [d, -d].map((k) => ({ k, al: al0 + k, x: q.x + W.u[0] * k, y: q.y + W.u[1] * k })).find((t) => t.al > 12 && t.al < W.Lw - 12 && !hits(t));
          if (t) { q.x = t.x; q.y = t.y; q.moved = (q.moved || 0) + d; break; }
        }
      }
    });
  }
  /** Moduliui B (vandens žemėlapis, N.Core.site): lietvamzdžių ir įlajų taškai {x, y, z (cm), kind: 'pipe'|'drain', roof, li, area (m² stogo plane)}. */
  const downpipes = (p) => gutters(p).points.map((q) => Object.assign({}, q));
  /** Stogo sąmatos priedas (core/takeoff.js roof): lietvamzdžių išvadai pagal R-GUT-DOWNPIPE. */
  function roofLines(p) {
    const g = gutters(p);
    const ex = attach.lines(p).concat(trimLines(p), corniceLines(p), fableLines(p), rampLines(p), gableWinLines(p), cornerBoardLines(p), N.IsoreArch ? N.IsoreArch.lines(p) : []);
    // karnizų apdaila (pakalės): p.exterior.soffit = N.MAT id (mediena / dažyta) – plotas = karnizų ilgis × iškyša (prielaida – tikslinama)
    const sf = (p.exterior || {}).soffit;
    if (sf && g.eave > 0.5) {
      const ov = Math.max(10, +((p.roof || {}).overhang) || 50) / 100, area = g.eave * ov, wood = /wood|larch|thermo/.test(sf);
      const bs = { f: `pakalės: karnizų ilgis ${nf(g.eave, 1)} m × iškyša ${nf(ov, 2)} m (prielaida – tikslinama)`, el: [{ k: 'roof' }] };
      if (!C.PriceBook || !C.PriceBook.get || C.PriceBook.get('FAS-02')) ex.push({ stage: 'roof', code: 'FAS-02', qty: +area.toFixed(1), unit: 'm²', basis: bs, el: bs.el, name: t('Karnizų pakalės'), mult: wood ? 1 : 0.7, opts: { b: bs, name: t('Karnizų pakalės'), mult: wood ? 1 : 0.7 } });
    }
    // terasos aikštelė ant žalio / membraninio stogo (p.roof.deck / p.roofs[i].deck): danga STD-08, turėklai STO-07, žalio stogo plotas po aikštele atimamas
    if (N.RoofGeo) N.RoofGeo.model(p).roofs.forEach((r) => {
      if (!r.flat || !r.deck) return;
      const d = r.deck, nm = r.id === 'main' ? '' : ' (' + r.id + ')', A = d.area, mk = (code, qty, unit, name, f, mult) => { const b = { f, el: [{ k: 'roof' }] }; return { stage: 'roof', code, qty: +qty.toFixed(2), unit, basis: b, el: b.el, name, mult, opts: { b, name, mult } }; };
      ex.push(mk('STD-08', A * 0.85, 'm²', t('Terasos aikštelė ant stogo') + nm, `aikštelė ${nf(A, 1)} m² × 0,85 (prielaida – tikslinama)`));
      if (d.railLen > 0.05) ex.push(mk('STO-07', d.railLen, 'm', t('Aikštelės turėklai') + nm, `atviros aikštelės pusės ${nf(d.railLen, 1)} m`));
      if (r.finish === 'green') ex.push(mk('STD-07', -A, 'm²', t('Žalio stogo plotas po aikštele (atimama)') + nm, `${nf(A, 1)} m² žalio stogo uždengta aikštele`));
    });
    if (!g.pipes) return ex;
    const f = g.legacy && !g.runs.length
      ? `drugelio stogas: vanduo išleidžiamas slėnio galuose – ${g.pipes} lietvamzdžiai`
      : `R-GUT-DOWNPIPE: ${g.runs.length} latakų ruožai, karnizų ilgis ${nf(g.eave, 1)} m; kiekvienam ruožui ⌈ilgis ÷ ${PIPE_MAX} m⌉ lietvamzdžių = ${g.pipes} vnt.${g.legacy ? ' (senasis stogo tipas – karnizai pagal stogo stačiakampius, apytiksliai)' : ''}`;
    const b = { f, el: [{ k: 'roof' }] };
    const out = [{ stage: 'roof', code: 'STD-23', qty: g.pipes, unit: 'vnt', basis: b, el: b.el, name: t('Lietvamzdžių išvadai (alkūnės, trapas su smėlio gaudykle, prijungimas)'), opts: { b, name: t('Lietvamzdžių išvadai (alkūnės, trapas su smėlio gaudykle, prijungimas)') } }];
    // S9 (KRITIKAS 2125): lietvamzdžių METRAI atskirai nuo latako (K: STD-27) – kiekvienas lietvamzdis nuo karnizo iki žemės: viršutinio aukšto sienų aukštis + 0,3 m
    { const topL = N.topLevel(p), hE = (((N.levelZ ? N.levelZ(p, topL) : 0) + ((N.getLevel(p, topL) || {}).height || 280)) / 100) + 0.3, len = g.pipes * hE;
      const b3 = { f: `lietvamzdžiai: ${g.pipes} vnt. × ${nf(hE, 1)} m (karnizo aukštis nuo žemės + 0,3 m) = ${nf(len, 1)} m (latakai – atskirai, STD-09)`, el: [{ k: 'roof' }] };
      out.push({ stage: 'roof', code: 'STD-27', qty: +len.toFixed(1), unit: 'm', basis: b3, el: b3.el, name: t('Lietvamzdžiai'), opts: { b: b3, name: t('Lietvamzdžiai') } }); }
    // R-ROOF-SNOW: sniego užtvarai virš įėjimų (tik kai pasirinkta – p.exterior.snowGuards)
    const sg = snowGuards(p);
    if (sg.on && sg.len > 0.05) { const b2 = { f: `R-ROOF-SNOW: stogo kraštas virš ${sg.list.length} įėjimų / įvažiavimų, po angos plotį + 2 × 1 m = ${nf(sg.len, 1)} m`, el: [{ k: 'roof' }] }; out.push({ stage: 'roof', code: 'STD-25', qty: +sg.len.toFixed(1), unit: 'm', basis: b2, el: b2.el, name: t('Sniego užtvarai virš įėjimų'), opts: { b: b2, name: t('Sniego užtvarai virš įėjimų') } }); }
    return out.concat(ex);
  }

  /* ---------- R-ROOF-SNOW: įėjimai po šlaitinio stogo karnizu ---------- */
  function snowGuards(p) {
    return cached(p, 'snow', () => {
      const res = { on: !!(p.exterior && p.exterior.snowGuards), list: [], len: 0 };
      const ground = N.groundLevels(p);
      if (!ground.length || !N.RoofGeo) return res;
      const G = N.G, g0 = ground[0], g = N.levelGeom(p, g0);
      const eaves = [];
      N.RoofGeo.model(p).roofs.forEach((r) => { if (r.pitched && r.lines) (r.lines.eave || []).forEach((L) => eaves.push(L)); });
      if (!eaves.length) return res;
      const t = (p.settings && p.settings.extWall) || 40;
      g.openings.forEach((x) => {
        const o = x.o, dt = N.DOOR_TYPES[o.type] || {};
        if (o.kind !== 'door' || !dt.ext || !x.wall || !x.wall.ext) return;
        const w = x.wall, Lw = G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
        const c = [w.a[0] + u[0] * (x.along || 0), w.a[1] + u[1] * (x.along || 0)];
        const on = outward(p, g0, w);
        // karnizas virš durų: lygiagretus sienai, plane – už sienos per ≤ 1,5 m, aukščiau durų viršaus
        const top = (N.levelZ ? N.levelZ(p, g0) : 0) + (o.sill || 0) + o.h;
        const hit = eaves.find((L) => {
          const d = [L.b[0] - L.a[0], L.b[1] - L.a[1]], l = Math.hypot(d[0], d[1]) || 1;
          if (Math.abs((d[0] * u[1] - d[1] * u[0]) / l) > 0.05) return false; // ne lygiagretus
          const pr = G.proj([L.a[0], L.a[1]], [L.b[0], L.b[1]], c);
          const side = (pr.x != null ? 0 : 0);
          void side;
          const q = [L.a[0] + d[0] * pr.t, L.a[1] + d[1] * pr.t];
          const off = (q[0] - c[0]) * on[0] + (q[1] - c[1]) * on[1];
          return pr.t > 0 && pr.t < 1 && off > t / 2 - 5 && off < t / 2 + 150 && Math.min(L.a[2], L.b[2]) > top;
        });
        const len = (o.w + 200) / 100;
        res.list.push({ door: o.id, kind: dt.style === 'garage' ? 'garage' : 'door', name: (dt.style === 'garage' ? t_('Garažo vartai') : t_('Lauko durys')) + ' ' + o.w + '×' + o.h, eave: !!hit, guard: !!hit && res.on, len, c: [Math.round(c[0]), Math.round(c[1])], line: hit ? { a: hit.a, b: hit.b } : null }); // line / c – 3D sniego užtvaroms (c-roof.js)
        if (hit && res.on) res.len += len;
      });
      return res;
    });
  }
  const t_ = (s) => t(s);

  /* ---------- R-WIN-HST-WALL: pakeliamas-stumdomas langas ---------- */
  const HST_SUPPORT = 25; // cm sąramos atrama kiekvienoje pusėje (kaip SIE-07: plotis + 0,5 m)
  const hstNeed = (w) => Math.max(25, Math.round(w / 10)); // sąramos aukštis ≥ 1/10 angos pločio, ne mažiau 25 cm (prielaida)
  function hstFacts(p) {
    const out = [];
    const G = N.G;
    const ground = N.groundLevels(p);
    const base = p.levels.map((l) => l.idx).filter((i) => i < 0 && N.levelPolys(p, i).length);
    [...base, ...ground].forEach((li) => {
      const L = N.getLevel(p, li) || { height: 280, slab: 30 };
      N.levelGeom(p, li).openings.forEach((x) => {
        const o = x.o, st = N.WIN_STYLES && N.WIN_STYLES[o.style];
        if (o.kind !== 'window' || !st || st.price !== 'LAN-05' || !x.wall) return;
        const Lw = G.dist(x.wall.a, x.wall.b), at = x.along || 0;
        const sideA = at - o.w / 2, sideB = Lw - (at + o.w / 2);
        const above = L.height + (L.slab || 0) - ((o.sill || 0) + o.h);
        const need = hstNeed(o.w);
        const okS = sideA >= HST_SUPPORT - 0.5 && sideB >= HST_SUPPORT - 0.5, okH = above >= need - 0.5;
        out.push({ id: o.id, li, name: t('HST langas') + ' ' + o.w + '×' + o.h, w: o.w, h: o.h, need, above: Math.round(above), sideA: Math.round(sideA), sideB: Math.round(sideB), ok: okS && okH,
          reason: !okH ? t('virš angos {a} cm sienos, sąramai reikia ≥ {n} cm', { a: Math.round(above), n: need }) : !okS ? t('sąramos atramai reikia ≥ {s} cm sienos abiejose angos pusėse (dabar {a} ir {b} cm)', { s: HST_SUPPORT, a: Math.round(sideA), b: Math.round(sideB) }) : '' });
      });
    });
    return out;
  }
  /** Ar langui o galima pasirinkti stilių style (R-WIN-HST-WALL, block). */
  function winStyleOk(p, o, style) {
    const st = N.WIN_STYLES && N.WIN_STYLES[style];
    if (!st || st.price !== 'LAN-05') return { ok: true };
    const q = N.clone(p); q._rev = (p._rev || 0) + 777777;
    const qo = q.openings.find((x) => x.id === o.id);
    if (!qo) return { ok: true };
    qo.style = style; if (st.floor) { qo.sill = 0; if (qo.h < 200) qo.h = 230; }
    const f = hstFacts(q).find((x) => x.id === o.id);
    return f ? { ok: f.ok, reason: f.reason } : { ok: true };
  }

  /* ---------- R-FAC-COMBO: spalvų poros ---------- */
  const hexRgb = (c) => { const v = parseInt(String(c || '#888888').replace('#', '').slice(0, 6), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
  const hsl = (c) => {
    const [r, g, b] = hexRgb(c).map((x) => x / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0; const s2 = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s: s2, l };
  };
  /** Dviejų spalvų nederėjimas (prielaida, kaip vidaus N.colorClash): null arba priežastis. */
  function clashOf(ca, cb, roles) {
    const A = hsl(ca), B = hsl(cb), dh = Math.min(Math.abs(A.h - B.h), 360 - Math.abs(A.h - B.h));
    if (A.s > 0.35 && B.s > 0.35 && A.l > 0.15 && B.l > 0.15 && dh > 40 && dh < 150) return t('abi spalvos ryškios ir skirtingų atspalvių – fasadas atrodys margas');
    if (roles === 'plinth' && B.l > 0.72 && B.l > A.l + 0.1) return t('cokolis šviesesnis už fasadą – greitai tepsis nuo purslų');
    const ra = hexRgb(ca), rb = hexRgb(cb);
    if (roles === 'accent' && Math.hypot(ra[0] - rb[0], ra[1] - rb[1], ra[2] - rb[2]) < 18) return t('akcentas beveik tos pačios spalvos – jo nesimatys');
    return null;
  }
  function comboPairs(p) {
    const Z = zones(p), c = Z.cfg, lm = MAT(c.main) || {};
    const out = [];
    const acc = new Set();
    Z.walls.concat(Z.gables).forEach((w) => w.zones.forEach((z) => { if ((z.role === 'accent' || z.role === 'gable') && z.mat && z.mat !== c.main) acc.add(z.mat); }));
    if (c.upper && c.upper !== c.main) acc.add(c.upper);
    const pi = plinthInfo(p);
    const push = (a, b, roles, bName) => { const why = clashOf(a.color, b.color || b, roles); out.push({ a: a.id, b: b.id || 'plinth', aName: a.name, bName: bName || b.name, roles, clash: !!why, why: why || '' }); };
    acc.forEach((id) => { const m = MAT(id); if (m) push(lm, m, 'accent'); });
    if (!pi.same) push(lm, pi.mat ? MAT(pi.mat) : { id: 'plinth', color: pi.color, name: t('cokolis') }, 'plinth', pi.mat ? undefined : t('cokolis') + ' ' + pi.color);
    const rc = MAT((p.roof || {}).cover);
    if (rc && !(N.ROOF_TYPES[(p.roof || {}).type] || {}).flat) push(lm, rc, 'roof');
    return out;
  }
  /** „Pataisyti“ R-FAC-COMBO: derantis akcentas (nesipjauna su pagrindine ir cokoliu, matomas). */
  function comboFix(p) {
    const c = cfg(p), lm = MAT(c.main) || {};
    const pi = plinthInfo(p);
    const cand = ['fac-wood-natural', 'fac-larch-grey', 'fac-fc-dark', 'fac-plaster-anthracite', 'fac-wood-black', 'fac-thermowood', 'fac-fc-grey', 'fac-plaster-white'].filter((id) => MAT(id) && id !== c.main);
    const ok = cand.find((id) => !clashOf(lm.color, MAT(id).color, 'accent') && !clashOf(MAT(id).color, pi.color, 'plinth'));
    const ex = p.exterior;
    let ch = false;
    if (ok) { if (ex.accent && ex.accent !== ok) { ex.accent = ok; ch = true; } if (ex.upper && ex.upper !== c.main && clashOf(lm.color, (MAT(ex.upper) || {}).color, 'accent')) { ex.upper = ok; ch = true; } }
    if (!pi.same && clashOf(lm.color, pi.color, 'plinth') && !pi.mat) { ex.plinth = '#55595f'; ch = true; }
    const rc = MAT((p.roof || {}).cover);
    if (rc && clashOf(lm.color, rc.color, 'roof')) { const R = p.roof; const alt = (N.matsOf ? N.matsOf('roof') : []).find((m) => !m.flat && coverOk(p, m.id, R).ok && !clashOf(lm.color, m.color, 'roof') && hsl(m.color).s < 0.3); if (alt) { R.cover = alt.id; ch = true; } }
    return ch;
  }

  /* ---------- Išorės konfigūratorius: stilius → variantai su kainos pokyčiu ---------- */
  const FAMILY_REP = [['plaster', 'fac-plaster-white', 'Tinkas'], ['wood', 'fac-wood-natural', 'Medinė dailylentė'], ['brick', 'fac-brick-red', 'Klinkeris'], ['panel', 'fac-fc-grey', 'Fibrocementas']];
  const famOf = (id) => { const m = MAT(id) || {}; return m.price === 'FAS-03' && m.tex === 'brick' ? 'brick' : /^(sidingH|sidingV|wood)$/.test(m.tex || '') ? 'wood' : m.tex === 'panel' ? 'panel' : m.tex === 'plaster' ? 'plaster' : null; };
  const WIN_VARIANTS = ['pvc2', 'pvc', 'pvcA', 'woodal'];
  const PLINTH_VARIANTS = [[null, 'Dažytas / dekoratyvinis'], ['fac-brick-red', 'Klinkeris'], ['fac-stone', 'Akmuo'], ['same', 'Fasadas iki žemės']];
  /** Variantų grupės (fasadas, stogas, langai, cokolis – po 3–4) su funkcija, kuri pritaiko variantą projekto kopijai. */
  function variantGroups(p) {
    const c = cfg(p), R = p.roof || {};
    const fac = FAMILY_REP.map(([fam, id, nm]) => { const pick = famOf(c.main) === fam ? c.main : id; return { id: pick, label: t(nm) + ': ' + ((MAT(pick) || {}).short || pick), apply: (q) => { q.exterior.facade = pick; } }; });
    const roofs = [];
    if (!(N.ROOF_TYPES[R.type] || {}).flat) {
      const seen = new Set();
      const cur = MAT(R.cover);
      if (cur && coverOk(p, cur.id, R).ok) { roofs.push(cur); seen.add(cur.price); }
      (N.matsOf ? N.matsOf('roof') : []).filter((m) => !m.flat && coverOk(p, m.id, R).ok).forEach((m) => { if (roofs.length < 4 && !seen.has(m.price)) { seen.add(m.price); roofs.push(m); } });
    }
    const frames = (p.openings || []).some((o) => o.kind === 'window') ? WIN_VARIANTS.filter((k) => N.WIN_FRAMES && N.WIN_FRAMES[k]) : [];
    return [
      { key: 'facade', title: t('Fasadas'), cur: c.main, options: fac },
      { key: 'roof', title: t('Stogo danga'), cur: R.cover, options: roofs.map((m) => ({ id: m.id, label: m.short || m.name, apply: (q) => { q.roof.cover = m.id; } })) },
      { key: 'windows', title: t('Langai'), cur: ((p.openings || []).find((o) => o.kind === 'window') || {}).frame || 'pvc', options: frames.map((k) => ({ id: k, label: t(N.WIN_FRAMES[k].name), apply: (q) => { (q.openings || []).forEach((o) => { if (o.kind === 'window') o.frame = k; }); } })) },
      { key: 'plinth', title: t('Cokolis'), cur: c.plinthMat, options: PLINTH_VARIANTS.filter(([id]) => !id || id === 'same' || MAT(id)).map(([id, nm]) => ({ id, label: t(nm), apply: (q) => { if (id) q.exterior.plinthMat = id; else delete q.exterior.plinthMat; } })) },
    ].filter((g) => g.options.length);
  }
  /** Variantai su kainos pokyčiu (€) prieš dabartinę sąmatą: tas pats skaičiavimas, kaip pritaikius (klonas + N.estimate). */
  function variants(p, opt = {}) {
    const base = opt.base != null ? opt.base : estOf(p).total;
    let k = 0;
    return variantGroups(p).map((g) => Object.assign({}, g, { options: g.options.map((o) => {
      const q = N.clone(p); q._rev = (p._rev || 0) + 500000 + ++k;
      o.apply(q);
      return { id: o.id, label: o.label, on: o.id === g.cur || (o.id == null && g.cur == null), delta: N.estimate(q).total - base };
    }) }));
  }
  /** Variantą pritaiko projektui (tas pats apply kaip peržiūroje). */
  function applyVariant(p, key, id) {
    const g = variantGroups(p).find((x) => x.key === key);
    const o = g && g.options.find((x) => String(x.id) === String(id));
    if (!o) return false;
    o.apply(p);
    p._rev = (p._rev || 0) + 1;
    return true;
  }
  /** Stilių paletės su kainos pokyčiu (išorės konfigūratoriaus 1 žingsnis). */
  const styleOptions = (p, opt = {}) => { const base = opt.base != null ? opt.base : estOf(p).total; return Object.keys(N.STYLES || {}).map((k) => ({ key: k, name: N.STYLES[k].name, on: p.style === k, delta: paletteDelta(p, k, base) })); };

  /* ---------- Taisyklės N.Core.Rules formatu (scope 'facade') ---------- */
  const RULES = [
    { id: 'R-FAC-COMBO', level: 'warn', scope: 'facade', title: t('Fasado spalvų derinys'), text: t('Nederančios spalvų poros (pagrindinė dalis, akcentai, cokolis, stogas)'), params: {}, each: { var: 'pairs' }, assert: { '!': { var: 'clash' } }, msg: '{aName} + {bName}: {why}.', fix: { action: 'fac.comboFix', label: t('Parinkti derantį') }, assumption: true, source: t('Spalvų harmonijos taisyklė, kaip vidaus N.colorClash (prielaida – tikslinama)') },
    { id: 'R-ROOF-SNOW', level: 'warn', scope: 'facade', title: t('Sniego užtvarai virš įėjimų'), text: t('Ties įėjimu ir įvažiavimu stogo krašte – sniego užtvarai'), params: {}, each: { var: 'entrances' }, assert: { or: [{ '!': { var: 'eave' } }, { var: 'guard' }] }, msg: t('{name}: virš jų šlaitinio stogo karnizas – nuo stogo slenkantis sniegas; reikia sniego užtvarų ({len} m).'), fix: { action: 'fac.snowGuards', label: t('Pridėti sniego užtvarus') }, assumption: true, source: t('Gera statybos praktika; ilgis – angos plotis + 2 × 1 m (prielaida)') },
    { id: 'R-WIN-HST-WALL', level: 'block', scope: 'facade', title: t('HST langas tik su pakankama sąrama'), text: t('Pakeliamas-stumdomas langas tik sienoje su pakankama sąrama'), params: { support: HST_SUPPORT }, each: { var: 'hst' }, assert: { var: 'ok' }, msg: '{name}: {reason}.', fix: { action: 'fac.hstFit', label: t('Pritaikyti angą') }, assumption: true, source: t('Sąramos aukštis ≥ 1/10 angos pločio (≥ 25 cm), atrama ≥ 25 cm abiejose pusėse (prielaida – tikslinama pagal konstruktorių)') },
  ];
  N.RULES_DATA = N.RULES_DATA || {};
  N.RULES_DATA.facade = RULES;
  /** Faktai taisyklėms: target – projektas p arba {p}. */
  const factsOf = (T) => { const p = T && T.p ? T.p : T; return { pairs: comboPairs(p), entrances: snowGuards(p).list, hst: hstFacts(p) }; };
  if (C.Rules) {
    C.Rules.facts.facade = factsOf;
    C.Rules.fixes['fac.comboFix'] = (T) => comboFix(T && T.p ? T.p : T);
    C.Rules.fixes['fac.snowGuards'] = (T) => { const p = T && T.p ? T.p : T; p.exterior = p.exterior || {}; if (p.exterior.snowGuards) return false; p.exterior.snowGuards = true; p._rev = (p._rev || 0) + 1; return true; };
    C.Rules.fixes['fac.hstFit'] = (T, v) => {
      const p = T && T.p ? T.p : T, f = v && v.el, o = f && (p.openings || []).find((x) => x.id === f.id);
      if (!o) return false;
      const L = N.getLevel(p, f.li) || { height: 280, slab: 30 };
      let w = o.w;
      if (f.sideA < HST_SUPPORT || f.sideB < HST_SUPPORT) w = Math.max(100, w - 2 * Math.max(0, HST_SUPPORT - Math.min(f.sideA, f.sideB)));
      w = Math.floor(w / 5) * 5;
      const h = Math.min(o.h, Math.floor((L.height + (L.slab || 0) - (o.sill || 0) - hstNeed(w)) / 5) * 5);
      if (w === o.w && h === o.h) return false;
      o.w = w; o.h = h; p._rev = (p._rev || 0) + 1;
      return true;
    };
  }
  /** Fasado taisyklių patikra (N.Core.Rules, scope 'facade'). */
  const rules = (p, opt) => (C.Rules ? C.Rules.check('facade', { p }, opt) : { violations: [], log: [] });

  /* ---------- Palangės ---------- */
  /** Išorinės palangės: Σ (angos plotis + 10 cm) langams su palange (kaip core/openings.js LAN-08). */
  function sills(p) {
    let len = 0, n = 0;
    const ground = N.groundLevels(p);
    const base = p.levels.map((l) => l.idx).filter((i) => i < 0 && N.levelPolys(p, i).length);
    [...base, ...ground].forEach((li) => N.levelGeom(p, li).openings.forEach(({ o }) => { if (o.kind === 'window' && o.sill > 0) { len += (o.w + SILL_ADD) / 100; n++; } }));
    return { len, n, add: SILL_ADD };
  }

  /* ---------- Stogo dangos nuolydžio ribos (R-ROOF-PITCH) ---------- */
  function coverRange(id) {
    const m = MAT(id);
    if (!m || m.group !== 'roof') return null;
    const cm = N.RoofGeo && N.RoofGeo.coverMin ? N.RoofGeo.coverMin(id) : null;
    const min = cm ? cm.min : COVER_MIN_X[m.price] != null ? COVER_MIN_X[m.price] : 0;
    const max = COVER_MAX[m.price] != null ? COVER_MAX[m.price] : 90;
    return { id, code: m.price, name: m.name, flat: !!m.flat, min, max, verify: cm ? !!cm.verify : true };
  }
  /** Stogo nuolydis, kuriam tikrinama danga (°): šlaitiniam – geometrijos nuolydis (N.RoofGeo.effPitch), plokščiam – 2 % (≈ 1,1°). */
  function pitchOf(R) {
    const rt = (R && (N.ROOF_TYPES[R.type] || (N.RoofGeo && N.RoofGeo.PART_TYPES[R.type] && { pitched: R.type !== 'flat', flat: R.type === 'flat' }))) || {};
    if (rt.flat || (R && R.type === 'flat')) return Math.atan(((N.RoofGeo && N.RoofGeo.FALL_PCT) || 2) / 100) / DEG;
    return N.RoofGeo && N.RoofGeo.effPitch ? N.RoofGeo.effPitch(R) : +(R && R.pitch) || 35;
  }
  /** Ar danga leidžiama stogui R (numatytasis – pagrindinis): {ok, pitch, min, max, reason}. */
  function coverOk(p, id, R) {
    R = R || p.roof || {};
    const cr = coverRange(id);
    if (!cr) return { ok: false, reason: t('nežinoma danga') };
    const rt = N.ROOF_TYPES[R.type] || {};
    const flatRoof = rt.flat || R.type === 'flat';
    if (!flatRoof && cr.flat) return { ok: false, pitch: pitchOf(R), min: cr.min, max: cr.max, reason: t('plokščio stogo danga netinka šlaitiniam stogui') };
    if (flatRoof && !cr.flat) return { ok: false, pitch: pitchOf(R), min: cr.min, max: cr.max, reason: t('šlaitinio stogo danga netinka plokščiam stogui') };
    const v = pitchOf(R);
    const ok = v >= cr.min - 0.01 && v <= cr.max + 0.01;
    return { ok, pitch: v, min: cr.min, max: cr.max, verify: cr.verify, reason: ok ? '' : t('nuolydis {v}° už dangos ribų {a}–{b}°', { v: Math.round(v), a: cr.min, b: cr.max }) };
  }
  /** Tinkama danga stogui R: ta pati spalva / raštas, kuo artimesnė kaina; null, jei nėra. */
  function suggestCover(p, R, from) {
    R = R || p.roof || {};
    const cur = MAT(from || R.cover) || {};
    const hex = (c) => { const v = parseInt(String(c || '#888888').slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
    const cc = hex(cur.color);
    const pr = (m) => { const q = N.Core.PriceBook ? N.Core.PriceBook.unit(m.price, m.mult || 1).t : 0; return q; };
    const p0 = cur.price ? pr(cur) : 0;
    const cand = (N.matsOf ? N.matsOf('roof') : []).filter((m) => m.id !== cur.id && coverOk(p, m.id, R).ok);
    if (!cand.length) return null;
    const score = (m) => { const c2 = hex(m.color); return Math.hypot(c2[0] - cc[0], c2[1] - cc[1], c2[2] - cc[2]) / 4 + (m.tex === cur.tex ? 0 : 40) + Math.abs(pr(m) - p0) / 2; };
    return cand.sort((a, b) => score(a) - score(b))[0].id;
  }

  /* ---------- Išorės paletės (15 stilių) ---------- */
  /** Stiliaus išorės paletė pagal vaidmenis (ARCHITEKTURA-v2 d dalis). */
  function palette(key) {
    const S = N.STYLES && N.STYLES[key];
    if (!S) return null;
    const acc = S.accentFac || S.upper || null;
    return { key, 'facade.main': S.facade, 'facade.accent': MAT(acc) ? acc : null, plinth: S.plinth, 'roof.cover': { pitched: S.roofPitched, flat: S.roofFlat }, 'frame.out': S.frame };
  }
  /** Pritaiko paletę per zonas: pagrindinė medžiaga, akcentai (viršutiniai aukštai ir akcentų zona), cokolis, stogo danga (tik leidžiama nuolydžiui), rėmai. Grąžina pakeitimų skaičių. */
  function applyPalette(p, key) {
    const P = palette(key);
    if (!P) return 0;
    const ex = (p.exterior = p.exterior || {});
    let n = 0;
    const set = (o, k, v) => { if (o[k] !== v) { o[k] = v; n++; } };
    set(ex, 'frame', P['frame.out']);
    if (MAT(P['facade.main'])) set(ex, 'facade', P['facade.main']);
    set(ex, 'upper', P['facade.accent']);
    set(ex, 'accent', P['facade.accent']);
    set(ex, 'plinth', P.plinth);
    const R = p.roof || {};
    const rt = N.ROOF_TYPES[R.type] || {};
    let cover = rt.flat ? P['roof.cover'].flat : P['roof.cover'].pitched;
    if (MAT(cover) && !(rt.green && cover !== 'roof-green')) {
      if (!coverOk(p, cover, R).ok) cover = coverOk(p, R.cover, R).ok ? R.cover : suggestCover(p, R, cover); // R-ROOF-PITCH: danga tik savo ribose
      if (cover) set(R, 'cover', cover);
    }
    return n;
  }
  /** Iš anksto rodomas išorės paletės kainos pokytis (€) – tas pats skaičiavimas kaip pritaikius (klonas + sąmata). */
  function paletteDelta(p, key, base) {
    const q = N.clone ? N.clone(p) : JSON.parse(JSON.stringify(p));
    q._rev = (p._rev || 0) + 200000 + Math.floor(Math.random() * 1e6);
    applyPalette(q, key);
    return N.estimate(q).total - (base != null ? base : N.estimate(p).total);
  }

  /* ---------- Langai: masinis keitimas ---------- */
  function windowsU(p) {
    let A = 0, UA = 0, n = 0;
    (p.openings || []).forEach((o) => { if (o.kind !== 'window') return; const a = (o.w * o.h) / 1e4; A += a; UA += C.winU(o) * a; n++; });
    return { n, area: A, avg: A > 0 ? UA / A : null };
  }
  /** Dabartinės revizijos sąmata (tą rodo programa; kešuojama pagal _rev). */
  const estOf = (p) => cached(p, 'est', () => N.estimate(p));
  /** Angos eilutės su kaina – kaip estimate.js add() (vienas kainynas, trūkstama kaina – 0 €, src 'missing'). */
  function pricedOpening(o, level) {
    return C.openingLines(o).filter((x) => x.qty > 0).map((x) => {
      const pr = C.PriceBook.get(x.id) || C.PriceBook.missing(x.id, x.name);
      const mult = x.mult == null ? 1 : x.mult, m = pr.m * mult * x.qty, d = pr.d * mult * x.qty;
      const extra = pr.src === 'missing' ? 0 : (x.add || 0) * x.qty;
      return { stage: x.stage, sub: null, id: x.id || pr.code, name: x.name || pr.name, qty: x.qty, unit: x.unit || pr.u, m: m + extra, d, t: m + d + extra, h: pr.h * x.qty, src: pr.src, level, mult, tag: null, b: { f: x.f, el: [{ k: 'opening', id: o.id }] } };
    });
  }
  /** Masinis visų langų keitimas (profilis frame, stilius style, spalva color): pakeičia ir atnaujina kainą, Uw ir energinę klasę.
      Kaina – be pilno perskaičiavimo: dabartinės sąmatos eilutės, kuriose pakeistų langų eilutės pakeistos naujomis (N.Core.openingLines,
      tos pačios kaip sąmatoje), ir iš naujo – priedai pagal grafiką (N.Core.extrasLines, priklauso nuo sumos).
      ms – atnaujinimo laikas (dabartinę sąmatą programa jau turi). Grąžina {n, total, delta, Uw, cls, ms, lines}. */
  function massWindows(p, patch, opts = {}) {
    const est0 = opts.est || estOf(p);
    const t0 = performance.now();
    const changed = new Map();
    (p.openings || []).forEach((o) => {
      if (o.kind !== 'window') return;
      let ch = false;
      const old = C.openingLines(o).map((x) => x.stage + '|' + x.id); // senos šios angos sąmatos eilutės (ne sąramos ir kt.)
      Object.keys(patch || {}).forEach((k) => { const v = patch[k]; if (v === undefined) return; if (v === null) { if (k in o) { delete o[k]; ch = true; } } else if (o[k] !== v) { o[k] = v; ch = true; } });
      if (ch) changed.set(o.id, { o, old: new Set(old) });
    });
    p._rev = (p._rev || 0) + 1;
    const isCh = (l) => l.b && (l.b.el || []).some((e) => e.k === 'opening' && changed.has(e.id) && changed.get(e.id).old.has(l.stage + '|' + l.id));
    const lines = est0.lines.filter((l) => l.tag !== 'extras' && !isCh(l));
    const lvOf = new Map(est0.lines.filter(isCh).map((l) => [l.b.el.find((e) => e.k === 'opening').id, l.level]));
    changed.forEach(({ o }, id) => pricedOpening(o, lvOf.has(id) ? lvOf.get(id) : o.level).forEach((l) => lines.push(l)));
    const sum = (ls, k) => ls.reduce((s, l) => s + l[k], 0);
    const base = { lines: lines.slice(), total: sum(lines, 't'), totalM: sum(lines, 'm'), totalD: sum(lines, 'd'), net: est0.net, gross: est0.gross };
    base.stages = N.STAGES.map((st) => { const sl = lines.filter((l) => l.stage === st.key); const h = sum(sl, 'h'); return Object.assign({}, st, { lines: sl, hours: h, cost: sum(sl, 't'), days: sl.length ? Math.max(1, Math.ceil(h / (st.crew * 8))) : 0 }); }).filter((x) => x.lines.length);
    let ex = [];
    if (N.Core.extrasLines) { try { ex = N.Core.extrasLines(p, base); } catch (e) { ex = []; } }
    const total = base.total + sum(ex, 't');
    const U = windowsU(p);
    const en = N.Norms && N.Norms.energy ? N.Norms.energy(p) : null;
    return { n: changed.size, total, delta: total - est0.total, Uw: U.avg, cls: en ? en.cls : null, ms: performance.now() - t0, lines: lines.concat(ex) };
  }

  /** Aukšto išorinių sienų U pagal fasado zonų dalis (W/(m²·K)): Σ zonos dalis × U(zonos apdailos kodas) – akcentų zonos su kita
      apdaila (pvz. ventiliuojama mediena ant tinkuoto namo) turi kitą šiltinimo rūšį (N.insulOf). uOf(code) – norms.js uWallOf. */
  function uLevel(p, li, uOf, fallback) {
    const by = new Map();
    let A = 0;
    zones(p).walls.forEach((w) => { if (w.li !== li) return; w.zones.forEach((z) => { if (z.role === 'plinth' || !(z.area > 0)) return; by.set(z.code, (by.get(z.code) || 0) + z.area); A += z.area; }); });
    if (!(A > 0) || by.size < 2) return uOf(by.size ? [...by.keys()][0] : fallback);
    let u = 0;
    by.forEach((a, code) => { u += (a / A) * uOf(code); });
    return u;
  }
  /** Zonų dalys aukšte pagal apdailos kodą (energijos ataskaitai): [{code, share}]. */
  const uShares = (p, li) => { const by = new Map(); let A = 0; zones(p).walls.forEach((w) => { if (w.li !== li) return; w.zones.forEach((z) => { if (z.role === 'plinth' || !(z.area > 0)) return; by.set(z.code, (by.get(z.code) || 0) + z.area); A += z.area; }); }); return [...by].map(([code, a]) => ({ code, share: A > 0 ? a / A : 0 })); };

  /* ---------- Taisyklės (radiniai) ---------- */
  function check(p) {
    const out = [];
    if (!N.groundLevels(p).length) return out;
    const Z = zones(p), c = Z.cfg;
    const P = plinthInfo(p);
    const g0 = N.groundLevels(p)[0];
    // R-FAC-WOOD-PLINTH: medinė dailylentė ne žemiau kaip 30 cm nuo žemės – reikia cokolio zonos
    const woodLow = Z.walls.some((w) => w.li === g0 && w.zones.some((z) => z.role === 'plinth' && isWood(z.mat)));
    if (woodLow) out.push({ id: 'R-FAC-WOOD-PLINTH', level: 'warn', text: t('Medinė dailylentė leidžiasi iki žemės: reikia ne mažesnio kaip 30 cm cokolio iš nedegios, drėgmei atsparios medžiagos (prielaida – tikslinama).'), fix: { plinthMat: null } });
    // R-FAC-MAX-MATS: fasade ≤ 3 skirtingos medžiagos
    const mats = new Set();
    Z.walls.concat(Z.gables).forEach((w) => w.zones.forEach((z) => z.mat && mats.add(z.mat)));
    if (mats.size > 3) out.push({ id: 'R-FAC-MAX-MATS', level: 'warn', text: t('Fasade {n} skirtingos medžiagos – rekomenduojama ne daugiau kaip 3 (estetika, prielaida).', { n: mats.size }) });
    // R-FAC-CLINKER-SHELF: automatinė pamato eilutė
    if (Z.shelf.len > 0.05) out.push({ id: 'R-FAC-CLINKER-SHELF', level: 'auto', text: t('Klinkerio apdailai sąmatoje pridėta pamato atrama: {l} m.', { l: nf(Z.shelf.len, 1) }) });
    // R-ROOF-PITCH: danga tik savo nuolydžio ribose
    const roofs = [p.roof || {}].concat((p.roofs || []).filter((r) => r && r.type !== 'flat'));
    roofs.forEach((R, i) => {
      const id = R.cover || (p.roof || {}).cover;
      if (!id || !MAT(id)) return;
      const ok = coverOk(p, id, R);
      if (!ok.ok && !(i === 0 && (N.ROOF_TYPES[R.type] || {}).flat && !MAT(id).flat)) out.push({ id: 'R-ROOF-PITCH', level: 'block', text: t('Danga „{d}“ netinka: {r}.', { d: MAT(id).name, r: ok.reason }), suggest: suggestCover(p, R, id), roof: i ? R.id : 'main' });
    });
    // R-GUT-DOWNPIPE, R-WIN-SILL: automatiniai kiekiai
    const g = gutters(p);
    if (g.pipes) out.push({ id: 'R-GUT-DOWNPIPE', level: 'auto', text: t('Lietvamzdžių: {n} (vienas ≤ {m} m latako).', { n: g.pipes, m: PIPE_MAX }) });
    const s = sills(p);
    if (s.n) out.push({ id: 'R-WIN-SILL', level: 'auto', text: t('Išorinės palangės: {n} vnt., {l} m (angos plotis + 2 × 5 cm).', { n: s.n, l: nf(s.len, 1) }) });
    void c; void P;
    return out;
  }

  /* ---------- Išorinės angos (langai, durys) su išorės normale – langų apvadams ir stogeliams virš durų (X / Išorė) ----------
     [{ o, li, c:[x,y] (angos centras sienos ašyje), u (išilgai sienos), n (į išorę), t (sienos storis), wall }] */
  function extOpenings(p) {
    return cached(p, 'extOpenings', () => {
      const out = [];
      (p.levels || []).forEach((L) => {
        const li = L.idx, g = N.levelGeom(p, li);
        if (!g || !g.openings) return;
        g.openings.forEach((at) => {
          if (!at.wall) return;
          const w = at.wall, o = at.o, Lw = N.G.dist(w.a, w.b);
          if (!Lw) return;
          const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]], c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along], off = w.t / 2 + 15;
          const inR = (pt) => g.rooms.some((r) => N.G.inPoly(pt, r.pts));
          const rp = inR([c[0] + n[0] * off, c[1] + n[1] * off]), rn = inR([c[0] - n[0] * off, c[1] - n[1] * off]);
          const side = !rp && rn ? 1 : !rn && rp ? -1 : 0;
          if (!side) return;
          out.push({ o, li, c, u: [u[0] * side, u[1] * side].map((v) => v * 1), n: [n[0] * side, n[1] * side], t: w.t, wall: w, flip: side });
        });
      });
      return out;
    });
  }
  /** Langų apvadai: p.exterior.winTrim = { style: 'frame', w (cm, numatyta 12), mat: N.MAT id (numatyta fac-paint-white) }. Kaina – m² × medžiagos kaina. */
  function trimLines(p) {
    const T0 = trimOf(p);
    if (!T0 || !T0.style || T0.style === 'none') return [];
    const tw = T0.w || 12, mid = T0.mat || 'fac-paint-white', m = (N.MAT || {})[mid];
    if (!m || !m.price) return [];
    let area = 0, n = 0;
    extOpenings(p).forEach((x) => { if (x.o.kind !== 'window') return; area += (2 * (x.o.h + tw) + 2 * x.o.w + 2 * tw) * (tw / 100) / 100 * 1; n++; });
    if (area < 0.05) return [];
    const b = { f: `langų apvadai: ${n} langų, juosta ${tw} cm (prielaida – tikslinama)`, el: [{ k: 'facade' }] };
    const name = t('Langų apvadai');
    return [{ stage: 'facade', code: m.price, qty: +area.toFixed(2), unit: 'm²', basis: b, el: b.el, name, mult: m.mult, opts: { b, name, mult: m.mult } }];
  }

  /** Dekoratyvinis karnizas (S2/S1): p.exterior.cornice = { style: 'simple' | 'classic', mat?: N.MAT id (numatyta fac-paint-white) } – juosta po stogo karnizu aplink viršutinio aukšto sienas.
      Kaina – plotas (perimetras × (aukštis + išsikišimas)) × medžiagos kaina (prielaida – tikslinama). */
  const CORN = { simple: { h: 14, proj: 6 }, classic: { h: 24, proj: 11 } };
  function corniceOf(p) {
    const c = (p.exterior || {}).cornice;
    if (!c || !CORN[c.style]) return null;
    const m = (N.MAT || {})[c.mat || 'fac-paint-white'];
    return Object.assign({ mat: c.mat || 'fac-paint-white', m }, CORN[c.style], { style: c.style });
  }
  function cornicePerim(p) {
    const top = N.topLevel(p);
    let len = 0;
    N.levelGeom(p, top).loops.forEach((L) => { for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; len += N.G.dist(a, b); } });
    return len;
  }
  function corniceLines(p) {
    const c = corniceOf(p);
    if (!c || !c.m || !c.m.price) return [];
    const len = cornicePerim(p) / 100, area = len * (c.h + c.proj) / 100;
    if (area < 0.05) return [];
    const b = { f: `dekoratyvinis karnizas (${c.style === 'classic' ? 'klasikinis' : 'paprastas'}): perimetras ${len.toFixed(1)} m × ${c.h + c.proj} cm (prielaida – tikslinama)`, el: [{ k: 'facade' }] };
    const name = t('Dekoratyvinis karnizas');
    return [{ stage: 'facade', code: c.m.price, qty: +area.toFixed(2), unit: 'm²', basis: b, el: b.el, name, mult: c.m.mult, opts: { b, name, mult: c.m.mult } }];
  }

  /* ---------- Saulės elektrinė (S5): p.exterior.solar = { variant (FABLE „saules-elektrine“ variantas: full-black | juodi-sidabro-remas | melyni | stiklas-stiklas | integruoti | terakota),
       faces?: 'south' (numatyta – šlaitai, atsukti ±70° nuo pietų) | 'all' }. Moduliai (172 × 113 cm, 0,45 kW) klojami eilėmis ant kiekvieno tinkamo šlaito plokštumos
       (pl: z = a·x + b·y + c): 35 cm nuo šlaito kraštų, aplink stoglangius / kaminus laisva juosta. Kainą skaičiuoja KAINOS (čia – kiekis: moduliai, kW, plotas). ---------- */
  const SOL = { W: 113, Lm: 172, gap: 2, margin: 35, kW: 0.45 };
  function solarModel(p) {
    return cached(p, 'solar', () => {
      // S2 (kritikas): šablonai / sąmata / Statybininkas galią laiko p.utilities.solar – 3D rodo modulius ir be p.exterior.solar (numanomas; kaina skaičiuojama tik pagal inžineriją, dubliavimo nėra)
      const S1 = (p.exterior || {}).solar, S0 = S1 || (+(p.utilities || {}).solar > 0 ? { variant: 'full-black', kW: +p.utilities.solar, implied: true } : null), res = { on: !!S0, implied: !!(S0 && S0.implied), variant: S0 && S0.variant || 'full-black', modules: [], n: 0, kW: 0, area: 0, faces: 0 };
      if (!S0 || !N.RoofGeo) return res;
      const G = N.G, nd = (p.daylight && p.daylight.north != null) ? p.daylight.north : (N.Terrain && N.Terrain.defaultNorth ? N.Terrain.defaultNorth(p) : 180), th = nd * Math.PI / 180, south = [-Math.sin(th), Math.cos(th)];
      const blocks = [];
      ((p.roof && p.roof.windows) || []).forEach((w) => { if (w && w.x != null) { const d = (N.ROOF_WIN || {})[w.preset] || {}; blocks.push([w.x, w.y, Math.max(+w.w || d.w || 78, +w.h || d.h || 118) / 2 + (d.kind === 'dormer' ? 90 : 35)]); } });
      ((p.roof && p.roof.chimneys) || []).forEach((c) => blocks.push([c.x, c.y, Math.max(c.w || 51, c.d || 51) / 2 + 45]));
      N.RoofGeo.model(p).roofs.forEach((r) => {
        if (!r.pitched) return;
        (r.faces || []).forEach((f) => {
          if (!f.pl || !f.P2) return;
          const gx = f.pl.a, gy = f.pl.b, gl = Math.hypot(gx, gy);
          if (gl < 0.14) return;
          const up = [gx / gl, gy / gl], face = [-up[0], -up[1]];
          if (S0.faces !== 'all' && face[0] * south[0] + face[1] * south[1] < 0.34) return;
          const u = [-up[1], up[0]], cosT = 1 / Math.sqrt(1 + gl * gl), run = SOL.Lm * cosT;
          const ss = f.P2.map((q) => q[0] * u[0] + q[1] * u[1]), ts = f.P2.map((q) => q[0] * up[0] + q[1] * up[1]);
          const s0 = Math.min(...ss), s1 = Math.max(...ss), t0 = Math.min(...ts), t1 = Math.max(...ts);
          const P = (s, t) => [s * u[0] + t * up[0], s * u[1] + t * up[1]];
          const okPt = (q) => G.inPoly(q, f.P2) && f.P2.every((a, i) => G.proj(a, f.P2[(i + 1) % f.P2.length], q).d >= SOL.margin - 0.5);
          const nz = Math.sqrt(1 + gl * gl);
          const mods = [];
          for (let t = t0 + SOL.margin; t + run <= t1 - SOL.margin + 0.5; t += run + SOL.gap) {
            for (let s = s0 + SOL.margin; s + SOL.W <= s1 - SOL.margin + 0.5; s += SOL.W + SOL.gap) {
              const c4 = [P(s, t), P(s + SOL.W, t), P(s + SOL.W, t + run), P(s, t + run)], mid = P(s + SOL.W / 2, t + run / 2);
              if (!c4.every(okPt) || !okPt(mid)) continue;
              if (blocks.some(([bx, by, br]) => [...c4, mid].some((q) => Math.hypot(q[0] - bx, q[1] - by) < br) || Math.hypot(mid[0] - bx, mid[1] - by) < br + 60)) continue;
              mods.push({ pts: c4.map((q) => [q[0], q[1], f.pl.a * q[0] + f.pl.b * q[1] + f.pl.c]), roof: r.id, level: r.level });
            }
          }
          if (mods.length) {
            res.faces++;
            const east = [-(-south[1]), -south[0]].map((v, i) => (i === 0 ? Math.cos(th) : Math.sin(th))), azd = Math.atan2(face[0] * east[0] + face[1] * east[1], face[0] * south[0] + face[1] * south[1]) * 180 / Math.PI, aa = Math.abs(azd);
            const o = aa <= 22.5 ? 'P' : aa <= 67.5 ? (azd > 0 ? 'PR' : 'PV') : aa <= 112.5 ? (azd > 0 ? 'R' : 'V') : 'Š', fq = aa <= 22.5 ? 1 : aa <= 67.5 ? 0.95 : aa <= 112.5 ? 0.82 : 0.55;
            mods.forEach((m) => { m.n = [-gx / nz, -gy / nz, 1 / nz]; m.o = o; m.fq = fq; res.modules.push(m); });
          }
        });
      });
      // plokšti stogai: 12° pasvirę stovai (rack) eilėmis pietų link, 70 cm nuo parapetų, eilių žingsnis 3,6 m
      if (S0.faces !== 'pitched') {
        const flat = N.RoofGeo.model(p).roofs.filter((r) => r.flat && r.slabs && r.slabs.length);
        const ax = Math.abs(south[1]) >= Math.abs(south[0]) ? 1 : 0, sg = south[ax] >= 0 ? 1 : -1, tilt = 12 * Math.PI / 180, run = SOL.Lm * Math.cos(tilt), rise = SOL.Lm * Math.sin(tilt), pitch = run + 190;
        flat.forEach((r) => r.slabs.forEach((sl) => {
          if (r.deck || r.finish === 'terrace') return; // terasos nedengiame
          const [x0, y0, x1, y1] = sl.rect.map((v, i) => v + (i < 2 ? 70 : -70));
          const lo = ax === 1 ? x0 : y0, hi = ax === 1 ? x1 : y1, a0 = ax === 1 ? y0 : x0, a1 = ax === 1 ? y1 : x1, zb = sl.z;
          for (let t = a0; t + run <= a1; t += pitch) for (let q = lo; q + SOL.W <= hi; q += SOL.W + SOL.gap) {
            const c = (qq, tt, z) => (ax === 1 ? [qq, tt, z] : [tt, qq, z]);
            // pietinė briauna žemai, šiaurinė – aukštai
            const tS = sg > 0 ? t + run : t, tN = sg > 0 ? t : t + run;
            const pts = [c(q, tS, zb + 12), c(q + SOL.W, tS, zb + 12), c(q + SOL.W, tN, zb + 12 + rise), c(q, tN, zb + 12 + rise)];
            const nn = ax === 1 ? [0, sg * Math.sin(tilt), Math.cos(tilt)] : [sg * Math.sin(tilt), 0, Math.cos(tilt)];
            if (blocks.some(([bx, by, br]) => Math.hypot(q + SOL.W / 2 - (ax === 1 ? bx : by), t + run / 2 - (ax === 1 ? by : bx)) < br + 100)) continue;
            res.modules.push({ pts, n: nn, roof: r.id, level: r.level, rack: true, zb });
          }
        }));
      }
      res.modules.forEach((m) => { if (m.fq == null) { m.fq = 0.94; m.o = 'P'; } });
      if (S0.kW > 0) { res.modules = res.modules.map((m, i) => [m, i]).sort((x, y) => y[0].fq - x[0].fq || x[1] - y[1]).map((x) => x[0]); res.modules = res.modules.slice(0, Math.max(1, Math.ceil(S0.kW / SOL.kW))); } // kai kW ribojama – pirmiausia geriausios orientacijos (pietų) moduliai
      res.n = res.modules.length; res.kW = +(res.n * SOL.kW).toFixed(2); res.area = +(res.n * SOL.W * SOL.Lm / 1e4).toFixed(1);
      res.orient = {}; res.modules.forEach((m) => { res.orient[m.o] = (res.orient[m.o] || 0) + 1; });
      res.yield = Math.round(res.modules.reduce((sum, m) => sum + SOL.kW * 950 * m.fq, 0)); // kWh / metus (950 kWh / kW – kaip norms.js; orientacijos koeficientai prielaida – tikslinama)
      return res;
    });
  }

  /* ---------- Įrenginiai ant fasado (S5, FABLE „Viskas namuose“): p.exterior.equip = [{ id, kind: 'heatpump' | 'ac' | 'camera' | 'siren', level, a:[x,y] (taškas ant sienos išorinio paviršiaus),
       n (į išorę), u (išilgai sienos), z (cm virš grindų / žemės – žr. ground), ground?: true (stovi ant žemės), var: spalvos id, fable: katalogo id }].
       Kaina – KAINOS (čia tik kiekiai: N.Core.facade.equip.summary). ---------- */
  const EQ = {
    heatpump: { name: 'Šilumos siurblio lauko blokas', fable: 'silumos-siurblys', size: [110, 45, 100], ground: true, pref: 0.82 },
    ac: { name: 'Kondicionieriaus lauko blokas', fable: 'kondicionierius', size: [80, 30, 55], z: 45, ground: true, pref: 0.18 },
    camera: { name: 'Vaizdo kamera', fable: 'apsauga-kameros', size: [10, 25, 10], z: 285, pref: 0.04 },
    siren: { name: 'Signalizacijos sirena', fable: 'apsauga-kameros', size: [28, 10, 20], z: 250, pref: 0.88 },
  };
  const SIDEV = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] };
  const equip = {
    kinds: () => EQ,
    list: (p) => ((p.exterior && p.exterior.equip) || []).slice(),
    add(p, spec) {
      spec = spec || {};
      const K = EQ[spec.kind];
      if (!K) return { ok: false, why: 'nežinomas įrenginys ' + spec.kind };
      const li = spec.level != null ? spec.level : (spec.kind === 'camera' || spec.kind === 'siren') ? 0 : 0, G = N.G, D = SIDEV[spec.side] || SIDEV.S;
      const g = N.levelGeom(p, li), W = K.size[0], t0 = (p.settings && p.settings.extWall) || 40;
      const cand = g.walls.filter((w) => w.ext).map((w) => { const L = G.dist(w.a, w.b) || 1, n = outward(p, li, w); return { w, L, n, u: [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], dot: n[0] * D[0] + n[1] * D[1] }; }).filter((c) => c.dot > 0.7 && c.L > W + 2 * t0).sort((a, b) => b.L - a.L);
      if (!cand.length) return { ok: false, why: 'toje pusėje nėra išorinės sienos' };
      const ops = g.openings;
      for (const c of cand) {
        const free = (s) => s - W / 2 - 25 > 0 && s + W / 2 + 25 < c.L && !ops.some((q) => q.wall && sameSeg(q.wall, c.w) && Math.abs((G.dist(q.wall.a, c.w.a) < 1 ? q.along : c.L - q.along) - s) < q.o.w / 2 + W / 2 + 30);
        const prefs = [spec.along != null ? spec.along : K.pref, 0.15, 0.85, 0.5, 0.3, 0.7, 0.05, 0.95];
        for (const f of prefs) {
          const s = Math.max(W / 2 + 30, Math.min(c.L - W / 2 - 30, f * c.L));
          if (!free(s)) continue;
          const t = c.w.t || t0, A = [c.w.a[0] + c.u[0] * s + c.n[0] * (c.n[0] * -0 + 0) , c.w.a[1] + c.u[1] * s];
          // sienos juosta – išorinis paviršius: centras + n · t/2
          const rec = { id: N.uid('eq'), kind: spec.kind, level: li, a: [Math.round(A[0] + c.n[0] * t / 2), Math.round(A[1] + c.n[1] * t / 2)], n: c.n, u: c.u, z: spec.z != null ? spec.z : (K.z || 0), ground: !!K.ground && li === 0, var: spec.var || 'balta', fable: K.fable };
          p.exterior = p.exterior || {};
          (p.exterior.equip = p.exterior.equip || []).push(rec);
          p._rev = (p._rev || 0) + 1;
          return { ok: true, rec };
        }
      }
      return { ok: false, why: 'sienoje nėra laisvos vietos' };
    },
    remove(p, id) { const e = p.exterior; if (!e || !e.equip) return false; const n = e.equip.length; e.equip = e.equip.filter((q) => q.id !== id); if (!e.equip.length) delete e.equip; p._rev = (p._rev || 0) + 1; return e.equip ? e.equip.length !== n : true; },
    summary(p) { const by = {}; equip.list(p).forEach((q) => { const k = q.fable + (q.kind === 'siren' ? ':sirena' : q.kind === 'camera' ? ':kamera' : ''); by[k] = (by[k] || 0) + 1; }); return { count: equip.list(p).length, by }; },
  };

  /** FABLE „ant namo“ įrenginių sąmata (KAINOS kodai NAM-*): saulės elektrinė NAM-SAE-01 (€/kW), šilumos siurblys NAM-SIL-01, kondicionierius NAM-KON-01, apsauga NAM-APS-01 (komplektas – kameros / sirena).
      Kainos pakopa: p.exterior.tier = 'E' | 'O' (numatyta) | 'P'. Garažo vartai skaičiuojami esamoje eilutėje DUR-08 (kodas NAM-GAR-01 – FABLE katalogui). */
  function fableLines(p) {
    const ex = p.exterior || {}, T = /^[EOP]$/.test(ex.tier) ? ex.tier : 'O', out = [], PB = N.Core && N.Core.PriceBook;
    const mk = (stage, code, qty, unit, name, f) => {
      if (!(qty > 0) || (PB && PB.get && !PB.get(code))) return;
      const b = { f, el: [{ k: stage }] };
      out.push({ stage, code, qty: +qty.toFixed(2), unit, basis: b, el: b.el, name: t(name), opts: { b, name: t(name) } });
    };
    const U = Object.assign({ solar: 0, heat: 'INZ-02' }, p.utilities || {});
    // be dvigubo skaičiavimo: inžinerijoje (Išorė → Inžinerija) jau nurodyta saulės elektrinės galia ir šildymo būdas apskaičiuojami esamomis eilutėmis (ELE-06, INZ-02)
    if (ex.solar) { const m = solarModel(p), extra = Math.max(0, m.kW - (+U.solar || 0)); mk('roof', 'NAM-SAE-01-' + T, extra, 'kW', 'Saulės elektrinė', `saulės elektrinė: ${m.n} modulių × 0,45 kW = ${m.kW} kW${U.solar > 0 ? ', iš jų ' + U.solar + ' kW jau įskaičiuota inžinerijoje (ELE-06)' : ''} (kaina – KAINOS NAM-SAE-01, hibridinė su baterija; prielaida – tikslinama)`); }
    const hpAlready = !!((N.HEATING || {})[U.heat] || {}).ambient;
    const L = equip.list(p), cnt = (k) => L.filter((q) => q.kind === k).length;
    mk('facade', 'NAM-SIL-01-' + T, hpAlready ? 0 : cnt('heatpump'), 'kompl.', 'Šilumos siurblys oras–vanduo', 'šilumos siurblio lauko blokas (NAM-SIL-01, komplektas su boileriu – prielaida)');
    mk('facade', 'NAM-KON-01-' + T, cnt('ac'), 'vnt', 'Kondicionierius (lauko blokas)', 'kondicionieriaus lauko blokas (NAM-KON-01)');
    mk('facade', 'NAM-APS-01-' + T, cnt('camera') + cnt('siren') > 0 ? 1 : 0, 'kompl.', 'Apsaugos sistema (kameros, sirena)', `apsaugos komplektas: ${cnt('camera')} kameros, ${cnt('siren')} sirena (NAM-APS-01 – vienas komplektas)`);
    return out;
  }

  /** Nuovažos prie garažo vartų (kritikas 31): garažo grindys yra pirmo aukšto grindų lygyje (~45 cm virš žemės), todėl prieš kiekvienus garažo vartus – betoninė nuovaža
      iki žemės (nuolydis ≤ 12 %). Grąžina [{ door, a:[x,y] (vartų centras ant sienos išorinio paviršiaus), u, n, W, L (cm), z0, zEnd, drop }]. Grindų nuleidimas garaže – P (→ P: kambario grindų aukštis). */
  const RAMP_SLOPE = 0.12;
  function garageRamps(p) {
    return cached(p, 'ramps', () => {
      const out = [], G = N.G;
      if (!N.levelGeom || !(p.levels || []).length) return out;
      const g = N.levelGeom(p, 0), ee = ((p.settings && p.settings.extWall) || 40) / 2;
      const ground = (x, y) => { try { const v = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, x, y) : -45; return isFinite(v) ? v : -45; } catch (e) { return -45; } };
      g.openings.forEach((at) => {
        const o = at.o, dt = N.DOOR_TYPES && N.DOOR_TYPES[o.type];
        if (!at.wall || o.kind !== 'door' || !dt || dt.style !== 'garage') return;
        const w = at.wall, Lw = G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = outward(p, 0, w), t0 = (w.t || 40) / 2;
        const c = [w.a[0] + u[0] * at.along + n[0] * t0, w.a[1] + u[1] * at.along + n[1] * t0];
        // FABLE-B (Aruodo 1): nuleistų garažo grindų (N.Arch.garageDoorDrop) atveju nuovaža prasideda nuo garažo grindų – lygiame sklype jos nebereikia
        const rIn = N.Arch && N.Arch.roomAt ? N.Arch.roomAt(p, 0, c[0] - n[0] * (2 * t0 + 15), c[1] - n[1] * (2 * t0 + 15)) : null;
        const z0 = (o.sill || 0) + (rIn && N.Arch.garageDoorDrop ? N.Arch.garageDoorDrop(p, o, rIn, null) : 0) - 0.5;
        let L = 160, zEnd = z0;
        for (let k = 0; k < 4; k++) { zEnd = ground(c[0] + n[0] * L, c[1] + n[1] * L) + 0.5; L = Math.max(120, Math.min(700, (z0 - zEnd) / RAMP_SLOPE)); }
        zEnd = ground(c[0] + n[0] * L, c[1] + n[1] * L) + 0.5;
        const drop = z0 - zEnd;
        if (drop < 6) return;
        out.push({ door: o.id, a: [Math.round(c[0]), Math.round(c[1])], u, n, W: Math.round(o.w + 30), L: Math.round(L), z0, zEnd, drop: Math.round(drop), steep: drop / L > RAMP_SLOPE + 0.015 });
      });
      return out;
    });
  }
  function rampLines(p) {
    const PB = N.Core && N.Core.PriceBook, rs = garageRamps(p);
    if (!rs.length || (PB && PB.get && !PB.get('APL-03'))) return [];
    const area = rs.reduce((s, r) => s + (r.W * r.L) / 1e4, 0), b = { f: `nuovaža prie garažo vartų: ${rs.length} × ~${Math.round(area / rs.length * 10) / 10} m² (nuolydis ≤ 12 %, monolitinis betonas – prielaida, tikslinama)${rs.some((r) => r.steep) ? '; ĮSPĖJIMAS: šlaitas status – nuovaža ilgesnė nei 7 m neišeina, nuolydis > 12 %, rekomenduojama pakelti / nuleisti garažo grindis' : ''}`, el: [{ k: 'landscape' }] };
    return [{ stage: 'landscape', code: 'APL-03', qty: +area.toFixed(1), unit: 'm²', basis: b, el: b.el, name: t('Nuovaža prie garažo vartų'), mult: 1.6, opts: { b, name: t('Nuovaža prie garažo vartų'), mult: 1.6 } }];
  }

  /* ---------- Frontono langelis palėpei, baltos kampų lentos ir apvadai mediniam namui (X, kritikas 31) ----------
     p.exterior.gableWin = 'square' (numatyta dvišlaičiams / barnhouse) | 'round' | 'none'; p.exterior.cornerBoards = false – išjungti (numatyta mediniam fasadui);
     langų apvadai mediniam namui – balti (numatyta), jei p.exterior.winTrim nenustatytas. */
  /** Šiuolaikinis kubas (plokščias pagrindinis stogas): savaime baltų langų apvadų ir kampinių lentų nededame (kritika galutinė 1630, 37). */
  function flatMain(p) { const rt = (N.ROOF_TYPES || {})[(p.roof || {}).type]; return !!(rt && rt.flat); }
  function trimOf(p) {
    const ex = p.exterior || {};
    if (ex.winTrim) return ex.winTrim;
    if (ex.winTrim === undefined && !flatMain(p) && (isWood(ex.facade) || (ex.upper && isWood(ex.upper)))) return { style: 'frame', w: 10, mat: 'fac-paint-white', auto: true };
    return null;
  }
  function gableWindows(p) {
    return cached(p, 'gableWin', () => {
      const ex = p.exterior || {}, gw = ex.gableWin && typeof ex.gableWin === 'object' ? ex.gableWin : { mode: ex.gableWin }, mode = gw.mode || 'square', out = [];
      if (mode === 'none' || !N.RoofGeo) return out;
      N.RoofGeo.model(p).roofs.forEach((r) => {
        if (!r.pitched || !(r.type === 'gable' || r.type === 'barn' || r.type === 'hip')) return;
        (r.walls || []).forEach((w) => {
          if (r.type === 'hip' && !(w.pts && w.pts.length >= 3)) return;
          const pts = w.pts; if (!pts || pts.length < 3) return;
          const o = w.o, t = [-o[1], o[0]], zs = pts.map((q) => q[2]), z0 = Math.min(...zs), z1 = Math.max(...zs), ss = pts.map((q) => q[0] * t[0] + q[1] * t[1]);
          const wd = Math.max(...ss) - Math.min(...ss), ht = z1 - z0;
          if (wd < 220 || ht < 110) return;
          // kritika 21:55: kai frontone jau yra tikras langas / durys (Aruodo kopija, savininko langai) – savaime atsirandančio palėpės langelio nededame (jei nenurodyta aiškiai p.exterior.gableWin)
          if (!ex.gableWin && (p.openings || []).some((q) => (q.kind === 'window' || q.kind === 'door') && (() => { const t2 = (p.settings && p.settings.extWall) || 40, dn = (q.x - pts[0][0]) * o[0] + (q.y - pts[0][1]) * o[1], sq = q.x * t[0] + q.y * t[1], zq = (N.levelZ ? N.levelZ(p, q.level || 0) : 0) + (q.sill || 0); return dn <= 12 && dn >= -(t2 + 12) && sq + q.w / 2 > Math.min(...ss) && sq - q.w / 2 < Math.max(...ss) && zq + (q.h || 0) > z0 + 1 && zq < z1 - 1; })())) return;
          const sc = (Math.max(...ss) + Math.min(...ss)) / 2, ap = pts.reduce((a, q) => (q[2] > a[2] ? q : a), pts[0]), ac = ap[0] * t[0] + ap[1] * t[1];
          const s = Math.abs(ac - sc) < wd * 0.3 ? ac : sc, zc = z0 + ht * 0.52, cx = (pts[0][0] - (pts[0][0] * t[0] + pts[0][1] * t[1]) * t[0]) , _ = cx;
          const base = pts[0], pb = base[0] * o[0] + base[1] * o[1]; // vieta plokštumoje: taškas = t·s + o·pb
          // gableWin = { mode, size | w × h (cm), n (langų skaičius, iki 4), z (centro aukštis dalimi nuo frontono, 0,2–0,8) }
          const size0 = +gw.size > 0 ? +gw.size : ht > 190 && wd > 400 ? 70 : 55, sw = +gw.w > 0 ? +gw.w : size0, sh = +gw.h > 0 ? +gw.h : size0, nn = Math.max(1, Math.min(4, Math.round(+gw.n || 1))), zz = +gw.z > 0 ? z0 + ht * Math.max(0.2, Math.min(0.8, +gw.z)) : zc, step = Math.min(wd / (nn + 1), sw + 40);
          for (let k = 0; k < nn; k++) { const sk = s + (k - (nn - 1) / 2) * step; out.push({ roof: r.id, c: [t[0] * sk + o[0] * pb, t[1] * sk + o[1] * pb], z: Math.round(zz), o, t, round: mode === 'round', size: size0, sw, sh }); }
        });
      });
      return out;
    });
  }
  /** S22 (kritika 22:40): stiklinto frontono „langas“ – frontono daugiakampio dalis virš ~10 % aukščio, 10 cm nuo kraštų: [{roof, a:[x,y] (daugiakampio pirmas taškas), o (išorinė normalė), u, rect:[s0,s1,z0,z1], poly:[[s,z]…] (visas frontonas)}].
      Naudoja 3D: frontono plokštuma šioje dalyje iškerpama (c-roof.js), aukšto siena irgi (b-build.js) – stiklas matomas ir iš vidaus. */
  function gableGlazing(p) {
    return cached(p, 'gableGlazing', () => {
      const out = [];
      if (!(p.exterior && p.exterior.gableGlass) || !N.RoofGeo) return out;
      N.RoofGeo.model(p).roofs.forEach((r) => {
        if (!r.pitched || !(r.type === 'gable' || r.type === 'barn' || r.type === 'hip')) return;
        (r.walls || []).forEach((w) => {
          const pts = w.pts; if (!pts || pts.length < 3) return;
          if (!gableGlassOn(p, w.o, r.id)) return;
          const o = w.o, u = [-o[1], o[0]], A0 = pts[0], poly = pts.map((q) => [(q[0] - A0[0]) * u[0] + (q[1] - A0[1]) * u[1], q[2]]);
          const zmin = Math.min(...poly.map((q) => q[1])), zmax = Math.max(...poly.map((q) => q[1])), H = zmax - zmin; if (H < 80) return;
          const z0 = zmin + Math.max(30, 0.1 * H);
          // frontono plotis ties z0 (susikirtimas su horizontale)
          const xs = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if ((a[1] - z0) * (b[1] - z0) <= 0 && a[1] !== b[1]) xs.push(a[0] + (b[0] - a[0]) * (z0 - a[1]) / (b[1] - a[1])); }
          if (xs.length < 2) return;
          const s0 = Math.min(...xs) + 10, s1 = Math.max(...xs) - 10; if (s1 - s0 < 60) return;
          out.push({ roof: r.id, a: [A0[0], A0[1]], o: o.slice(), u, rect: [s0, s1, z0, zmax], poly });
        });
      });
      return out;
    });
  }
  /** Stiklinti frontonai (p.exterior.gableGlass): stiklo plotas m² (frontono daugiakampis × 0,77 – stiklas be apvado), kaina LAN-10 × 1,6 (prielaida – tikslinama). */
  /** p.exterior.gableGlass: true (visi frontonai) arba { N, S, E, W } (tik pažymėti pagal išorinės normalės pasaulio šalį). */
  /** 43 (nauji namai B): raktas gali būti ir 'N@roofId' – konkretaus stogo frontonas (viršija šalies raktą). */
  function gableGlassOn(p, o, rid) { const g = (p.exterior || {}).gableGlass; if (g === true) return true; if (!g || typeof g !== 'object') return false; const d = dirOf(o), k = rid != null ? d + '@' + rid : null; return k && g[k] !== undefined ? !!g[k] : !!g[d]; }
  function gableGlassArea(p) {
    if (!(p.exterior && p.exterior.gableGlass) || !N.RoofGeo) return 0;
    let a = 0;
    N.RoofGeo.model(p).roofs.forEach((r) => { if (!r.pitched || !(r.type === 'gable' || r.type === 'barn' || r.type === 'hip')) return; (r.walls || []).forEach((w) => { if (w.pts && w.pts.length >= 3 && gableGlassOn(p, w.o, r.id)) a += vArea(w.pts) / 1e4; }); });
    return a * 0.77;
  }
  function gableWinLines(p) {
    const gg = gableGlassArea(p), PB0 = N.Core && N.Core.PriceBook;
    if (gg > 0.5 && (!PB0 || !PB0.get || PB0.get('LAN-10'))) { const b0 = { f: `stiklinti frontonai: ${nf(gg, 1)} m² stiklo (prielaida – tikslinama)`, el: [{ k: 'roof' }] }; return [{ stage: 'roof', code: 'LAN-10', qty: +gg.toFixed(2), unit: 'm²', basis: b0, el: b0.el, name: t('Stiklinti frontonai'), mult: 1.6, opts: { b: b0, name: t('Stiklinti frontonai'), mult: 1.6 } }].concat(gableWinLinesBase(p)); }
    return gableWinLinesBase(p);
  }
  function gableWinLinesBase(p) {
    const g = gableWindows(p), PB = N.Core && N.Core.PriceBook;
    if (!g.length || (PB && PB.get && !PB.get('LAN-10'))) return [];
    const area = g.reduce((s2, q) => s2 + (q.round ? Math.PI * (q.size / 200) ** 2 : ((q.sw || q.size) / 100) * ((q.sh || q.size) / 100)), 0), b = { f: `frontono langeliai palėpei: ${g.length} vnt. (~${qR(g[0].size)} cm, prielaida – tikslinama)`, el: [{ k: 'roof' }] };
    return [{ stage: 'roof', code: 'LAN-10', qty: +area.toFixed(2), unit: 'm²', basis: b, el: b.el, name: t('Frontono langeliai palėpei'), mult: 1.4, opts: { b, name: t('Frontono langeliai palėpei'), mult: 1.4 } }];
  }
  const qR = (v) => Math.round(v);
  /** Baltos kampų lentos (mediniam fasadui): [{ li, a:[x,y] (išorinis kampas), n1, n2, y0, y1 }] */
  function cornerBoards(p) {
    return cached(p, 'cornerBoards', () => {
      const ex = p.exterior || {}, out = [];
      if (ex.cornerBoards === false || (ex.cornerBoards === undefined && flatMain(p)) || !(isWood(ex.facade) || (ex.upper && isWood(ex.upper)))) return out;
      const G = N.G, ee = ((p.settings && p.settings.extWall) || 40) / 2;
      (p.levels || []).forEach((L) => {
        if (L.idx < 0 || !N.levelGeom) return;
        const mat = L.idx >= 1 && ex.upper ? ex.upper : ex.facade;
        if (!isWood(mat)) return;
        const polys = N.levelPolys(p, L.idx), z0 = N.levelZ(p, L.idx);
        const kn = N.Attic && N.Attic.kneeOf ? N.Attic.kneeOf(p, L.idx) : 0; // K11: pastogės (mansardos) aukšte siena – tik pusaukštė sienelė, lenta nepralenda per stogą
        N.levelGeom(p, L.idx).loops.forEach((loop) => {
          const n = loop.length;
          for (let i = 0; i < n; i++) {
            const a = loop[(i - 1 + n) % n], v = loop[i], b = loop[(i + 1) % n], d1 = G.dist(a, v) || 1, d2 = G.dist(v, b) || 1;
            const u1 = [(v[0] - a[0]) / d1, (v[1] - a[1]) / d1], u2 = [(b[0] - v[0]) / d2, (b[1] - v[1]) / d2];
            if (Math.abs(u1[0] * u2[0] + u1[1] * u2[1]) > 0.2) continue; // tik ~90°
            const out1 = [-u1[1], u1[0]], out2 = [-u2[1], u2[0]];
            const o1 = polys.some((q) => G.inPoly([(a[0] + v[0]) / 2 + out1[0] * (ee + 8), (a[1] + v[1]) / 2 + out1[1] * (ee + 8)], q)) ? [-out1[0], -out1[1]] : out1, o2 = polys.some((q) => G.inPoly([(v[0] + b[0]) / 2 + out2[0] * (ee + 8), (v[1] + b[1]) / 2 + out2[1] * (ee + 8)], q)) ? [-out2[0], -out2[1]] : out2;
            const diag = [v[0] + (o1[0] + o2[0]) * (ee + 6), v[1] + (o1[1] + o2[1]) * (ee + 6)];
            if (polys.some((q) => G.inPoly(diag, q))) continue; // įgaubtas kampas
            out.push({ li: L.idx, a: [v[0] + (o1[0] + o2[0]) * ee, v[1] + (o1[1] + o2[1]) * ee], n1: o1, n2: o2, u1: [-u1[0], -u1[1]], u2, y0: z0, y1: z0 + (kn > 0 ? kn + 6 : L.height + (L.slab || 0)) });
          }
        });
      });
      return out;
    });
  }
  function cornerBoardLines(p) {
    const cb = cornerBoards(p), m = (N.MAT || {})['fac-paint-white'], PB = N.Core && N.Core.PriceBook;
    if (!cb.length || !m || !m.price || (PB && PB.get && !PB.get(m.price))) return [];
    const area = cb.reduce((s2, q) => s2 + 2 * 0.14 * (q.y1 - q.y0) / 100, 0), b = { f: `kampų lentos: ${cb.length} kampų × 2 × 14 cm (prielaida – tikslinama)`, el: [{ k: 'facade' }] };
    return [{ stage: 'facade', code: m.price, qty: +area.toFixed(2), unit: 'm²', basis: b, el: b.el, name: t('Baltos kampų lentos'), mult: m.mult, opts: { b, name: t('Baltos kampų lentos'), mult: m.mult } }];
  }

  /* ---------- Priestatai (X / Išorė): balkonas, veranda, stogelis virš įėjimo, carport, pavėsinė – p.exterior.attach[] ----------
     { id, kind, level, a:[x,y] (kairysis kampas prie sienos išorinio paviršiaus), u:[ux,uy] (išilgai sienos), n:[nx,ny] (į išorę),
       w, d (cm), rail?: 'glass'|'steel'|'wood'|'cable', h? (cm, stogo viršus virš grindų), free?: true (be sienos) }.
     Kaina (prielaida – tikslinama, sudaryta iš esamų kainyno kodų): plokštė STO-06, danga STD-08, turėklai STO-07, stogas STO-03 + danga, atramos SIJ-02. */
  const ATT = {
    balcony: { name: 'Balkonas', w: 300, d: 120, level: 1, rail: true },
    veranda: { name: 'Veranda (dengta terasa)', w: 400, d: 300, level: 0, roof: 'shed', posts: true, h: 270 },
    canopy: { name: 'Stogelis virš įėjimo', w: 200, d: 100, level: 0, roof: 'shed', h: 250 },
    carport: { name: 'Automobilio stoginė (carport)', w: 300, d: 550, level: 0, roof: 'flat', posts: true, free: true, h: 250 },
    pergola: { name: 'Pavėsinė', w: 360, d: 360, level: 0, roof: 'slats', posts: true, free: true, h: 250 },
  };
  /** Žemės nuokrypis po balkono išorine briauna: grindų aukštis − reljefas (cm); 1 aukšto balkonas virš šlaito remiasi į stulpus. */
  function attDrop(p, a) {
    const z0 = N.levelZ ? N.levelZ(p, a.level) : 0, cx = a.a[0] + a.u[0] * a.w / 2 + a.n[0] * a.d, cy = a.a[1] + a.u[1] * a.w / 2 + a.n[1] * a.d;
    let g = -45; try { const v = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, cx, cy) : -45; if (isFinite(v)) g = v; } catch (e) { /* be reljefo */ }
    return Math.max(0, z0 - g);
  }
  const attList = (p) => ((p.exterior && p.exterior.attach) || []).slice();
  function attPlace(p, kind, level, side, w) {
    const polys = N.levelPolys(p, level);
    if (!polys.length) return null;
    const bb = N.G.bbox([].concat(...polys)), e2 = ((p.settings && p.settings.extWall) || 40) / 2;
    const near = (x, y) => polys.some((P) => N.G.inPoly([x, y], P) || P.some((v, i) => N.G.proj(v, P[(i + 1) % P.length], [x, y]).d <= e2 + 1));
    const D = { S: { n: [0, 1], u: [1, 0] }, N: { n: [0, -1], u: [-1, 0] }, E: { n: [1, 0], u: [0, 1] }, W: { n: [-1, 0], u: [0, -1] } }[side] || { n: [0, 1], u: [1, 0] };
    const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
    // viduriniame taške paieška iš išorės į vidų, kol pasiekiamas sienos išorinis paviršius
    let mid = side === 'N' || side === 'S' ? [cx, cy] : [cx, cy];
    const start = [mid[0] + D.n[0] * 2000, mid[1] + D.n[1] * 2000];
    let q = start, hit = null;
    for (let s = 0; s < 4000; s += 5) { q = [start[0] - D.n[0] * s, start[1] - D.n[1] * s]; if (near(q[0], q[1])) { hit = q; break; } }
    if (!hit) return null;
    const a = [hit[0] - D.u[0] * (w / 2), hit[1] - D.u[1] * (w / 2)];
    return { a: [Math.round(a[0]), Math.round(a[1])], u: D.u, n: D.n };
  }
  const attach = {
    kinds: () => ATT,
    list: attList,
    add(p, spec) {
      spec = spec || {};
      if (spec.opening && !spec.kind) spec = Object.assign({}, spec, { kind: 'canopy' });
      const K = ATT[spec.kind];
      if (!K) return { ok: false, why: 'nežinomas priestato tipas ' + spec.kind };
      if (spec.opening) { // stogelis virš konkrečių išorinių durų
        const x = extOpenings(p).find((q) => q.o.id === spec.opening);
        if (!x || x.o.kind !== 'door') return { ok: false, why: 'nėra išorinių durų ' + spec.opening };
        p.exterior = p.exterior || {};
        p.exterior.attach = (p.exterior.attach || []).filter((q) => q.opening !== spec.opening);
        const w = Math.round(x.o.w + 60), d = N.clamp(+spec.d || 120, 60, 300);
        const rec = { id: N.uid('at'), kind: 'canopy', level: x.li, a: [Math.round(x.c[0] + x.n[0] * x.t / 2 - x.u[0] * w / 2), Math.round(x.c[1] + x.n[1] * x.t / 2 - x.u[1] * w / 2)], u: x.u, n: x.n, w, d, h: Math.round((x.o.sill || 0) + x.o.h + 35), opening: spec.opening };
        if (spec.style === 'glass') rec.style = 'glass';
        p.exterior.attach.push(rec);
        if (!p.exterior.attach.length) delete p.exterior.attach;
        if (p._rev != null) p._rev++;
        if (C.derive && C.derive.invalidate) C.derive.invalidate(p);
        return { ok: true, id: rec.id, attach: rec };
      }
      const top = N.topLevel(p);
      const level = spec.level != null ? spec.level : K.level;
      if (level > top) return { ok: false, why: 'tokio aukšto nėra' };
      // balkonas 1 aukšte (level 0) – tik virš šlaito (žemė po išorine briauna ≥ 60 cm žemiau grindų) arba kai aiškiai prašoma (spec.raised)
      const raisedWanted = spec.kind === 'balcony' && level < 1;
      const w = N.clamp(+spec.w || K.w, 100, 1200), d = N.clamp(+spec.d || K.d, 60, 800);
      const pl = attPlace(p, spec.kind, level, spec.side || 'S', w);
      if (!pl) return { ok: false, why: 'nepavyko rasti sienos' };
      let a = pl.a;
      if (K.free) a = [pl.a[0] + pl.n[0] * 120, pl.a[1] + pl.n[1] * 120];
      p.exterior = p.exterior || {};
      p.exterior.attach = p.exterior.attach || [];
      const rec = { id: N.uid('at'), kind: spec.kind, level, a, u: pl.u, n: pl.n, w, d };
      if (raisedWanted) {
        const drop = attDrop(p, rec);
        if (!spec.raised && drop < 60) return { ok: false, why: 'balkonui 1 aukšte reikia šlaito (žemė ≥ 60 cm žemiau grindų) arba antro aukšto; kai norite vis tiek – raised: true' };
        rec.raised = true;
      }
      if (spec.rail) rec.rail = spec.rail;
      if (K.free) rec.free = true;
      p.exterior.attach.push(rec);
      if (p._rev != null) p._rev++;
      if (C.derive && C.derive.invalidate) C.derive.invalidate(p);
      return { ok: true, id: rec.id, attach: rec };
    },
    update(p, id, patch) {
      const r = attList(p).find((x) => x.id === id);
      if (!r) return { ok: false, why: 'nėra priestato ' + id };
      ['w', 'd'].forEach((k) => { if (patch[k] != null) r[k] = N.clamp(+patch[k], k === 'w' ? 100 : 60, k === 'w' ? 1200 : 800); });
      if (patch.rail !== undefined) { if (patch.rail) r.rail = patch.rail; else delete r.rail; }
      if (p._rev != null) p._rev++;
      if (C.derive && C.derive.invalidate) C.derive.invalidate(p);
      return { ok: true };
    },
    remove(p, id) {
      const L = (p.exterior && p.exterior.attach) || [], i = L.findIndex((x) => x.id === id);
      if (i < 0) return { ok: false, why: 'nėra priestato ' + id };
      L.splice(i, 1);
      if (!L.length) delete p.exterior.attach;
      if (p._rev != null) p._rev++;
      if (C.derive && C.derive.invalidate) C.derive.invalidate(p);
      return { ok: true };
    },
    /** Sąmatos eilutės (formatas kaip roofLines). */
    lines(p) {
      const out = [], PB = C.PriceBook;
      const has = (c) => !PB || !PB.get || !!PB.get(c);
      const cov = (N.MAT || {})[(p.roof || {}).cover] || null, covCode = cov && cov.price && has(cov.price) ? cov.price : 'STD-01', covMult = cov && cov.mult ? cov.mult : 1;
      attList(p).forEach((a) => {
        const K = ATT[a.kind];
        if (!K) return;
        const A = (a.w * a.d) / 1e4, per = (a.w + 2 * a.d) / 100, nm = t(K.name);
        const push = (code, qty, unit, name, f, mult) => {
          if (!has(code) || !(qty > 0)) return;
          const b = { f: nm + ': ' + f + ' (prielaida – tikslinama)', el: [{ k: 'roof' }] };
          const opts = { b, name: nm + ' – ' + name };
          if (mult && mult !== 1) opts.mult = mult;
          out.push({ stage: 'roof', code, qty: +qty.toFixed(2), unit, basis: b, el: b.el, name: opts.name, mult: opts.mult, opts });
        };
        if (a.kind === 'balcony') {
          push('STO-06', A, 'm²', t('plokštė'), `${nf(a.w / 100, 1)} × ${nf(a.d / 100, 1)} m`);
          push('STD-08', A, 'm²', t('grindų danga'), `${nf(A, 1)} m²`);
          push('STO-07', per, 'm', t('turėklai'), `${nf(a.w / 100, 1)} + 2 × ${nf(a.d / 100, 1)} m`);
          if (a.raised || a.level < 1) { const dr = attDrop(p, a), np = Math.max(2, Math.ceil(a.w / 250) + 1); push('SIJ-02', np * (dr + 22) / 100, 'm', t('stulpai virš šlaito'), `${np} stulpai × ${nf((dr + 22) / 100, 1)} m (žemė ${nf(dr / 100, 1)} m žemiau grindų)`); }
        } else if (a.kind === 'canopy' && a.style === 'glass') {
          push('STD-10', Math.max(1, Math.ceil(A / 0.92)), 'vnt', t('stiklinis stogelis'), `${nf(A, 1)} m² ÷ 0,92 m² (78×118 stoglangio analogas)`);
          push('SIJ-02', 2.0, 'm', t('kronšteinai'), '2 plieniniai kronšteinai po ~1 m');
        } else if (a.kind === 'veranda' || a.kind === 'canopy') {
          if (a.kind === 'veranda') { push('STD-08', A, 'm²', t('grindys'), `${nf(A, 1)} m²`); }
          push('STO-03', A * 1.1, 'm²', t('stogo konstrukcija'), `${nf(A, 1)} m² × 1,1 (nuolydis)`);
          push(covCode, A * 1.1, 'm²', t('stogo danga'), `${nf(A, 1)} m² × 1,1`, covMult);
          const posts = a.kind === 'veranda' ? Math.max(2, Math.ceil(a.w / 250) + 1) : 0;
          push('SIJ-02', posts * (a.h || K.h) / 100 + a.w / 100, 'm', t('atramos ir sija'), `${posts} stulpai × ${nf((a.h || K.h) / 100, 1)} m + sija ${nf(a.w / 100, 1)} m`);
        } else if (a.kind === 'carport') {
          push('STO-04', A, 'm²', t('plokščias stogas'), `${nf(A, 1)} m²`);
          push('SIJ-02', 4 * (a.h || K.h) / 100 + 2 * a.d / 100, 'm', t('atramos ir sijos'), '4 stulpai + 2 išilginės sijos');
        } else if (a.kind === 'pergola') {
          push('SIJ-02', 4 * (a.h || K.h) / 100 + (2 * a.w + 2 * a.d) / 100 + (a.w / 25) * a.d / 100, 'm', t('stulpai, sijos ir lataka'), '4 stulpai, perimetro sijos, skersinės kas 25 cm');
        }
      });
      return out;
    },
  };

  /* ---------- Kombinuoti fasadai (X): medžiagų suvestinė ir siūlės / apvadai tarp medžiagų ---------- */
  /** Siūlių / apvadų stiliai: [LT, EN, spalva, juostos aukštis cm, išsikišimas cm, kainos koeficientas (prielaida)]. */
  const SEAM_STYLES = {
    metal: ['Metalinis profilis (grafitas)', 'Metal profile (graphite)', '#3d4146', 6, 2.2, 1.0],
    alu: ['Aliuminio profilis (natūralus)', 'Aluminium profile (natural)', '#b9bcc0', 5, 2, 1.1],
    white: ['Baltas apvadas', 'White trim board', '#f1f1ee', 10, 2.5, 1.35],
    dark: ['Juodas apvadas', 'Black trim board', '#1f2124', 10, 2.5, 1.35],
    wood: ['Medinė juosta', 'Timber band', '#8a6a45', 12, 2.5, 1.5],
  };
  const seamOn = (p) => { const s = p && p.exterior && p.exterior.seam; return s && SEAM_STYLES[s.style] ? s : null; };
  /** Medžiagų suvestinė: pagal fasado zonas (visos zonos, ir cokolis, ir frontonai) – kiekvienai medžiagai plotas, kaina (PriceBook vnt. kaina × plotas, ventiliuojamam fasadui + FAS-05), kur naudojama. */
  function materialSummary(p) {
    return cached(p, 'matSummary', () => {
      const Z = zones(p), PB = C.PriceBook, by = new Map(), unit = (code, mult) => (PB && PB.get && PB.get(code) ? PB.unit(code, mult || 1).t : 0);
      const add = (z, li, key) => {
        if (!(z.area > 0.001)) return;
        const k = (z.mat || ('plinth:' + z.code));
        const o = by.get(k) || { mat: z.mat, code: z.code, mult: z.mult, area: 0, roles: new Set(), levels: new Set(), walls: 0 };
        o.area += z.area; o.roles.add(z.role); if (li != null) o.levels.add(li); o.walls++; by.set(k, o);
      };
      Z.walls.forEach((w) => w.zones.forEach((z) => add(z, w.li)));
      Z.gables.forEach((g) => g.zones.forEach((z) => add(z, g.li)));
      const rows = [...by.values()].map((o) => {
        const m = MAT(o.mat), unitP = unit(o.code, o.mult) + (COMPLEX[o.code] || [...o.roles].every((r) => r === 'plinth') ? 0 : unit('FAS-05', 1));
        return { mat: o.mat, name: m ? m.name : t('Dažytas cokolis'), color: m ? m.color : cfg(p).plinthColor, code: o.code, area: o.area, unitPrice: unitP, cost: unitP * o.area, roles: [...o.roles], levels: [...o.levels].sort((a, b) => a - b), isMain: o.mat === cfg(p).main };
      }).sort((a, b) => b.area - a.area);
      return { rows, area: rows.reduce((s, r) => s + r.area, 0), cost: rows.reduce((s, r) => s + r.cost, 0), n: rows.filter((r) => r.mat).length };
    });
  }
  /** Siūlės: p.exterior.seam = { style } – horizontali juosta aukštų sandūroje (kai viršutinio ir apatinio aukšto medžiagos skiriasi), cokolio juosta (kai cokolio medžiaga kita),
      vertikalus kampo profilis, kur greta esančių sienų medžiagos skiriasi (akcentinė siena). Grąžina { style, items:[{type, li, a, b, t, n, s0, s1, z, h, pt}], len } (cm; z – cm nuo 1 aukšto grindų). */
  function seams(p) {
    return cached(p, 'seams', () => {
      const res = { on: false, style: null, items: [], len: 0, band: 0, corner: 0, plinth: 0 };
      const sm = seamOn(p), G = N.G, ground = N.groundLevels(p);
      if (!sm || !ground.length) return res;
      res.on = true; res.style = sm.style;
      const AK = N.Attic && N.Attic.info(p), g0 = ground[0], c = cfg(p), P0 = plinthInfo(p), extPl = P0.ext;
      const geom = {}; ground.forEach((li) => { geom[li] = N.levelGeom(p, li); });
      // juosta nutraukiama ties angomis (durys / langai), kertančiomis juostos aukštį: zlo..zhi – cm nuo aukšto grindų
      const pieces = (li, w, s0, s1, zlo, zhi) => {
        const cuts = (geom[li] ? geom[li].openings : []).filter((x) => x.wall === w && (x.o.sill || 0) <= zhi && (x.o.sill || 0) + x.o.h >= zlo).map((x) => [x.along - x.o.w / 2 - 2, x.along + x.o.w / 2 + 2]).sort((a, b) => a[0] - b[0]);
        const out = []; let cur = s0;
        cuts.forEach(([c0, c1]) => { if (c0 > cur + 6) out.push([cur, Math.min(c0, s1)]); cur = Math.max(cur, c1); });
        if (s1 > cur + 6) out.push([cur, s1]);
        return out.filter(([a, b]) => b - a > 6);
      };
      const extWalls = (li) => (geom[li] ? geom[li].walls.filter((w) => w.ext && !(N.Party && N.Party.is(p, w))) : []);
      ground.forEach((li, k) => {
        if (AK && AK.li === li) return;
        const L = N.getLevel(p, li) || { height: 280, slab: 30 }, ws = extWalls(li);
        const mats = ws.map((w) => wallMat(p, li, w));
        ws.forEach((w, i) => {
          const fs = faceSpan(p, li, w), Lw = G.dist(w.a, w.b); if (!fs || Lw < 20) return;
          const n = outward(p, li, w), base = { li, a: w.a, b: w.b, t: w.t || 40, n, s0: fs.s0, s1: fs.s1 };
          if (k > 0) { // aukštų sandūra: apatinio aukšto sienos, gulinčios po šia siena, – atkarpomis pagal jų medžiagą
            const pv = ground[k - 1], u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], nrm = [-u[1], u[0]];
            let cover = [];
            extWalls(pv).forEach((lw) => {
              const d1 = (lw.a[0] - w.a[0]) * nrm[0] + (lw.a[1] - w.a[1]) * nrm[1], d2 = (lw.b[0] - w.a[0]) * nrm[0] + (lw.b[1] - w.a[1]) * nrm[1];
              if (Math.abs(d1) > 12 || Math.abs(d2) > 12) return;
              const t1 = (lw.a[0] - w.a[0]) * u[0] + (lw.a[1] - w.a[1]) * u[1], t2 = (lw.b[0] - w.a[0]) * u[0] + (lw.b[1] - w.a[1]) * u[1];
              const x0 = Math.max(fs.s0, Math.min(t1, t2)), x1 = Math.min(fs.s1, Math.max(t1, t2));
              if (x1 - x0 > 5) cover.push({ x0, x1, mat: wallMat(p, pv, lw).mat });
            });
            if (!cover.length) cover = [{ x0: fs.s0, x1: fs.s1, mat: levelMat(p, pv) }];
            const bh = SEAM_STYLES[sm.style][3];
            cover.forEach((cv) => { if (cv.mat !== mats[i].mat) pieces(li, w, cv.x0, cv.x1, -bh / 2, bh / 2).forEach(([a0, a1]) => res.items.push(Object.assign({ type: 'band', z: N.levelZ(p, li), h: bh }, base, { s0: a0, s1: a1 }))); });
          } else if (P0.mat && P0.mat !== mats[i].mat) { // cokolio viršus
            const bh = SEAM_STYLES[sm.style][3], zc = Math.max(0, extPl) + 1;
            pieces(li, w, fs.s0, fs.s1, zc - bh / 2, zc + bh / 2).forEach(([a0, a1]) => res.items.push(Object.assign({ type: 'plinth', z: Math.max(0, extPl), h: bh }, base, { s0: a0, s1: a1 })));
          }
        });
        // kampai: greta esančių sienų medžiagos skiriasi
        const top = k === ground.length - 1, z0 = N.levelZ(p, li), zA = z0 + (li === g0 ? Math.max(0, extPl) : 0), zB = z0 + L.height + (top ? 0 : L.slab || 0);
        const seen = [];
        ws.forEach((w1, i) => ws.forEach((w2, j) => {
          if (j <= i || mats[i].mat === mats[j].mat) return;
          for (const e1 of [w1.a, w1.b]) for (const e2 of [w2.a, w2.b]) {
            if (G.dist(e1, e2) > 3) continue;
            const n1 = outward(p, li, w1), n2 = outward(p, li, w2), t1 = (w1.t || 40) / 2, t2 = (w2.t || 40) / 2;
            // išorinių paviršių sankirta (lygiagrečios sienos – ašies taškas)
            const u1 = (() => { const l = G.dist(w1.a, w1.b); return [(w1.b[0] - w1.a[0]) / l, (w1.b[1] - w1.a[1]) / l]; })(), u2 = (() => { const l = G.dist(w2.a, w2.b); return [(w2.b[0] - w2.a[0]) / l, (w2.b[1] - w2.a[1]) / l]; })();
            const cr = u1[0] * u2[1] - u1[1] * u2[0]; if (Math.abs(cr) < 0.2) continue;
            const q1 = [e1[0] + n1[0] * t1, e1[1] + n1[1] * t1], q2 = [e2[0] + n2[0] * t2, e2[1] + n2[1] * t2];
            const s = ((q2[0] - q1[0]) * u2[1] - (q2[1] - q1[1]) * u2[0]) / cr, pt = [q1[0] + u1[0] * s, q1[1] + u1[1] * s];
            if (seen.some((q) => G.dist(q, pt) < 4)) continue;
            seen.push(pt);
            res.items.push({ type: 'corner', li, a: w1.a, b: w1.b, t: w1.t || 40, n: n1, pt, u: u1, z: zA, h: Math.max(10, zB - zA) });
          }
        }));
      });
      res.items.forEach((it) => { const len = (it.type === 'corner' ? it.h : it.s1 - it.s0) / 100; res.len += len; res[it.type === 'corner' ? 'corner' : it.type] += len; });
      return res;
    });
  }

  C.facade = {
    PL_VIS, PL_BASE, PL_MAX, SILL_ADD, PIPE_MAX, COMPLEX, ACCENT_ON, ROLE_NAME, COVER_MAX,
    cfg, levelMat, wallMat, gableMat, plinthInfo, edgeSegs, edgesOf, faceSpan, outward, zones, gableList, entrance, placement, isClinker, isWood,
    attach, extOpenings, trimLines, corniceOf, corniceLines, solarModel, equip, fableLines, garageRamps, rampLines, trimOf, gableWindows, gableGlazing, cornerBoards, gableWinLines, cornerBoardLines, takeoff, roofLines, gutters, downpipes, sills, coverRange, coverOk, pitchOf, suggestCover,
    palette, applyPalette, paletteDelta, windowsU, massWindows, check, uLevel, uShares,
    variantGroups, variants, applyVariant, styleOptions, materialSummary, seams, SEAM_STYLES,
    RULES, rules, factsOf, comboPairs, comboFix, clashOf, snowGuards, hstFacts, winStyleOk, hstNeed,
    /** N.Core.derive(p).facade (core/derive.js): zonos, latakai, lietvamzdžiai, palangės, taisyklių radiniai. */
    derive: (p) => { const g = gutters(p); return { zones: zones(p), gutters: { eave: g.eave, runs: g.runs.length, pipes: g.pipes, drains: g.drains }, downpipes: downpipes(p), sills: sills(p), findings: check(p) }; },
  };
})();
