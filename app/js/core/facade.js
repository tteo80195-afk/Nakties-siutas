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
  const levelMat = (p, li) => { const c = cfg(p); return li >= 1 && c.upper ? c.upper : c.main; };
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
      return res;
    });
  }
  /** Moduliui B (vandens žemėlapis, N.Core.site): lietvamzdžių ir įlajų taškai {x, y, z (cm), kind: 'pipe'|'drain', roof, li, area (m² stogo plane)}. */
  const downpipes = (p) => gutters(p).points.map((q) => Object.assign({}, q));
  /** Stogo sąmatos priedas (core/takeoff.js roof): lietvamzdžių išvadai pagal R-GUT-DOWNPIPE. */
  function roofLines(p) {
    const g = gutters(p);
    if (!g.pipes) return [];
    const f = g.legacy && !g.runs.length
      ? `drugelio stogas: vanduo išleidžiamas slėnio galuose – ${g.pipes} lietvamzdžiai`
      : `R-GUT-DOWNPIPE: ${g.runs.length} latakų ruožai, karnizų ilgis ${nf(g.eave, 1)} m; kiekvienam ruožui ⌈ilgis ÷ ${PIPE_MAX} m⌉ lietvamzdžių = ${g.pipes} vnt.${g.legacy ? ' (senasis stogo tipas – karnizai pagal stogo stačiakampius, apytiksliai)' : ''}`;
    const b = { f, el: [{ k: 'roof' }] };
    return [{ stage: 'roof', code: 'STD-23', qty: g.pipes, unit: 'vnt', basis: b, el: b.el, name: t('Lietvamzdžių išvadai (alkūnės, trapas su smėlio gaudykle, prijungimas)'), opts: { b, name: t('Lietvamzdžių išvadai (alkūnės, trapas su smėlio gaudykle, prijungimas)') } }];
  }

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
    const lines = est0.lines.filter((l) => l.stage !== 'extras' && !isCh(l));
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

  C.facade = {
    PL_VIS, PL_BASE, PL_MAX, SILL_ADD, PIPE_MAX, COMPLEX, ACCENT_ON, ROLE_NAME, COVER_MAX,
    cfg, levelMat, wallMat, gableMat, plinthInfo, edgeSegs, edgesOf, faceSpan, outward, zones, gableList, entrance, placement, isClinker, isWood,
    takeoff, roofLines, gutters, downpipes, sills, coverRange, coverOk, pitchOf, suggestCover,
    palette, applyPalette, paletteDelta, windowsU, massWindows, check,
    /** N.Core.derive(p).facade (core/derive.js): zonos, latakai, lietvamzdžiai, palangės, taisyklių radiniai. */
    derive: (p) => { const g = gutters(p); return { zones: zones(p), gutters: { eave: g.eave, runs: g.runs.length, pipes: g.pipes, drains: g.drains }, downpipes: downpipes(p), sills: sills(p), findings: check(p) }; },
  };
})();
