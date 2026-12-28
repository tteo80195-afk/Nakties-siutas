/* Namo konfigūratorius — stogų geometrija be THREE (vienas šaltinis 3D, brėžiniams, sąmatai ir planui).
 *
 * Pagrindinis stogas (dvišlaitis / keturšlaitis / vienšlaitis) sudaromas iš kraštinių plokštumų:
 * kiekvienos stogo stačiakampio išorinės kraštinės režimas – šlaitas (plokštuma), frontonas (vertikali siena)
 * arba pusvalmis (frontonas su nusklembta viršūne) ir savas nuolydis. Stogo paviršius – žemiausia
 * plokštuma kiekviename taške (iškiliam stačiakampiui tai tikslus šlaitų „skeletas“), todėl kraigai,
 * briaunos ir slėniai gaunami tiesiogiai iš plokštumų sankirtų.
 *
 * Duomenys (cm, plano koordinatės, y žemyn):
 *   p.roof.edges = [{dir:'N'|'E'|'S'|'W', at, m, mode:'slope'|'gable'|'half', pitch}]
 *       dir – kraštinės išorinė normalė plane (N = į viršų), at – sienos ašies koordinatė,
 *       m – kraštinės vidurio koordinatė išilgai. Kraštinė atpažįstama, kol siena pajuda ne daugiau kaip 1 m.
 *   p.roof.parapet – parapeto aukštis virš dangos (cm), p.roof.fall – plokščio stogo nuolydis ('auto'|'N'|'E'|'S'|'W')
 *   p.roofs = [{id, rooms:[roomId], type:'flat'|'shed'|'gable'|'hip', pitch, overhang, dir, cover,
 *               finish:'membrane'|'green'|'terrace', parapet, fall, edges:[...]}]
 *       Atskiras stogas (priestatas, garažas) virš pasirinktų patalpų; jos išimamos iš pagrindinio stogo.
 *       T2 automatinis garažo stogas (autoGarage) – toks pat įrašas su auto: true; asm – stogo rinkinys (ASM-ROOF-*, neprivalomas).
 * V2-E9: model(p).exposed – atviros žemesnių aukštų dalys (be aukštesnio aukšto virš jų) kaip stogų įrašai: 3D (c-roof.js),
 *   sąmata (core/takeoff.js) ir covers(p, pt, li) – iš to paties įrašo. Visų stogų sąrašas – N.Core.roofs.list(p) (core/roofs.js).
 */
(function () {
  const N = window.N, G = N.G;
  const MODEL_TYPES = { gable: 1, hip: 1, shed: 1, barn: 1 }; // barn – dvišlaitis be karnizų (≥ 40°), galuose visada frontonai
  const PART_TYPES = { flat: 'Plokščias', shed: 'Vienšlaitis', gable: 'Dvišlaitis', hip: 'Keturšlaitis', barn: 'Barnhouse (be karnizų)', mansard: 'Mansardinis (laužtinis)', pyramid: 'Piramidė (daugiakampio pagrindo)', cone: 'Kūginis (daugiakampio pagrindo)' };
  const PART_ALIAS = { pyramid: 'hip', cone: 'hip' }; // piramidė / kūgis – keturšlaitis (daugiakampiui – visi šlaitai į viršūnę, polyRoof)
  const FINISHES = { membrane: 'Membrana', green: 'Žalias stogas', terrace: 'Terasa' };
  const EDGE_MODES = { slope: 'Šlaitas', gable: 'Frontonas', half: 'Pusvalmis' };
  const SIDE_DIR = ['W', 'N', 'E', 'S'];
  const DIR_K = { W: 0, N: 1, E: 2, S: 3 };
  const NOUT = [[-1, 0], [0, -1], [1, 0], [0, 1]];
  const SGN = [-1, -1, 1, 1];
  const THICK = 18, FLAT_T = 25, PARAPET_DEF = 45, FALL_PCT = 2;
  const DEG = Math.PI / 180;

  const LV = (p, li) => N.getLevel(p, li) || { idx: li, height: 280, slab: 30 };
  const topZ = (p, li) => { const L = LV(p, li); return N.levelZ(p, li) + L.height + (L.slab || 0); };
  const mainBase = (p, top) => { const I = N.Attic && N.Attic.info(p); return I && I.li === top ? N.levelZ(p, top) + I.base : topZ(p, top); };
  /* T24 / T63: nuolydžio ribos pagal stogo tipą – VIENA vieta: pagrindinio ir atskirų stogų geometrija, kraštinių savi nuolydžiai,
     effPitch (slankikliai, plano užrašai, sąmata) ir pitchWarn ima ribas tik iš čia. [min°, max°, numatytasis pagrindiniam, numatytasis atskiram stogui].
     Šaltinis – programos projektavimo ribos, ne norma (prielaida – tikslinama):
       gable/hip 5–60° – šlaitinio stogo modelio ribos (plokštumų sankirtos, karnizo aukštis); kraštinės savas nuolydis – visada 5–60°;
       shed ≤ 22° – vienšlaitis per visą pastato plotį: aukštoji siena kyla W·tg α (10 m pločiui prie 22° – 4,0 m); ta pati riba ir atskiram vienšlaičiui (T63:
         anksčiau atskiram stogui geometrija leido 60°, o effPitch rodė 22°);
       barn ≥ 40° – barnhouse forma (status dvišlaitis be karnizų); butterfly ≤ 15° – V formos stogas su vidiniu lataku (senasis kelias, c-roof.js);
       mansard 30–60° – mansardos parametras (apatinis 72° ir viršutinis 18° šlaitai – fiksuoti, c-roof.js / estimate.js).
     Mažiausias dangos nuolydis (COVER_MIN) – gamintojų duomenys, kur rasti; kitur – TODO-patikrinti (įprasta rinkos riba). */
  const PITCH_RANGE = { gable: [5, 60, 35, 30], hip: [5, 60, 30, 30], barn: [40, 60, 45, 45], shed: [5, 22, 12, 10], butterfly: [5, 15, 10, 10], mansard: [30, 60, 60, 60] };
  const COVER_MIN = { // pagal dangos kainos eilutę (N.MAT[cover].price). min – kieta riba (daugiau nei visų gamintojų minimumai be specialių priemonių), safe – gamintojų „saugus“ nuolydis be papildomų priemonių (info; blokuojama tik žemiau min)
    // 2026-12-19, X / Išorė: gamintojų instrukcijų sutikrinimas – data/isore/stogai-dangos.json (pitchTable) ir docs/komanda/isore.md
    'STD-01': { min: 16, safe: 22, src: 'Betoninės čerpės: gamintojų minimumai 7–15° (Benders 14°, Braas Frankfurter 10°, Bramac Classic 12°, Tegalit 15°; žemesni – tik su vientisu pagrindu ir papildoma hidroizoliacija), saugus nuolydis 22–25°. Riba 16° – virš visų gamintojų minimumų (Benders LT brošiūra, Bramac techninis lapas, Braas montavimo instrukcija)' },
    'STD-02': { min: 22, safe: 22, src: 'Keraminės čerpės: Benders 10°, Creaton Domino 10° (17° su įprasta plėvele), Röben 22–25°; 22° – saugus nuolydis be papildomų priemonių (Benders keraminių čerpių katalogas, Wienerberger Domino lapas)' },
    'STD-03': { min: 8, safe: 8, src: 'Plieninė falcinė skarda: Ruukki Classic 8°, Pruszyński PD510 8°, Plannja Trend 8°; aliuminio / cinko dvigubas falcas (Prefalz, Rheinzink) – 3° su sandarikliu, rekomenduojama ≥ 7° (Ruukki, Pruszyński, Plannja, PREFA)' },
    'STD-04': { min: 10, safe: 10, src: 'Profiliuota (trapecinė / klasikinė) skarda: Plannja Pannplåt 10°; Pruszyński trapecinė 6–9° (profilis < 35 mm) ir 4–6° (≥ 35 mm); pardavėjo SIMPLA-3 10°. Riba 10° – virš gamintojų minimumų' },
    'STD-11': { min: 12, safe: 18, src: 'Katepal bituminės čerpelės – 12–80°; 12–18° – su pamatine danga visame plote (Katepal montavimo instrukcija, techninis lapas); IKO – 15°' },
    'STD-12': { min: 14, safe: 14, src: 'Plieninės (modulinės) čerpės: Ruukki Finnera 14°, Plannja Royal / Regent 14°, Plannja Sinus 14°; pardavėjų modulinės čerpės (Flamenco, Tamara) 15° (Ruukki, Plannja katalogai)' },
    'STD-13': { min: 25, safe: 30, src: 'Pluoštcementis (Eternit / Cedral Dacora): 25–30° (Cedral Baltics brošiūra; lentelė PDF suvelta, priskyrimas formatams išvestas) – ankstesnė 20° riba be šaltinio pakeista' },
  };
  const pitchRange = (type, part) => { const r = PITCH_RANGE[type]; return r ? { min: r[0], max: r[1], def: part ? r[3] : r[2] } : null; };
  /** Nuolydis v, apribotas tipo ribomis (be tipo – bendros šlaitinio stogo ribos 5–60°). */
  const clampType = (type, v, d) => { const r = PITCH_RANGE[type] || [5, 60]; return Math.max(r[0], Math.min(r[1], +v || d || 35)); };
  const coverMin = (cover) => { const m = N.MAT && N.MAT[cover]; const c = m && !m.flat && COVER_MIN[m.price]; return c ? Object.assign({ name: m.name, verify: /^TODO/.test(c.src) }, c) : null; };
  /** Nuolydis, kurį iš tikrųjų naudoja stogo geometrija (ir rodo plano užrašai). */
  const effPitch = (R, part) => { const r = pitchRange(R && R.type, part); const v = +(R && R.pitch) || (r ? r.def : 35); return r ? Math.max(r.min, Math.min(r.max, v)) : v; };
  /** Keičiant stogo tipą: iš plokščio – tipo numatytasis nuolydis; visada ≥ dangos minimumo (jei telpa tipo ribose). */
  function fitPitch(R, prevType) {
    const r = pitchRange(R && R.type);
    if (!r) return R ? R.pitch : undefined;
    const wasPitched = !!(prevType && (N.ROOF_TYPES[prevType] || PART_TYPES[prevType]) && prevType !== 'flat' && !(N.ROOF_TYPES[prevType] || {}).flat);
    let v = +R.pitch;
    if (!wasPitched || !(v > 0)) v = r.def;
    const cm = coverMin(R.cover);
    if (cm && v < cm.min) v = cm.min;
    return Math.round(Math.max(r.min, Math.min(r.max, v)));
  }
  /** T62: visų sugeneruotų šlaitų patikra – kiekvienas stogas (pagrindinis ir atskiri), kiekvienas šlaitas (ir savo nuolydžio kraštinės,
      mansardos viršutinis 18° šlaitas): [{roof, label, pitch (žemiausias), n (šlaitų žemiau minimumo), all, cover, fixed (nuolydžio slankiklis nepadeda), min, name, src, verify}]. */
  function pitchWarns(p) {
    if (!p || !Array.isArray(p.rooms)) return [];
    const m = model(p), out = [];
    m.roofs.forEach((r) => {
      const R = r.R || {};
      const cover = r.id === 'main' ? (p.roof || {}).cover : R.cover || (p.roof || {}).cover;
      const cm = coverMin(cover);
      if (!cm) return;
      let pitches = [], fixed = [];
      if (r.pitched && (r.faces || []).length) pitches = r.faces.map((f) => f.pitch);
      else if (r.legacy) {
        const LG = legacyFaces(p);
        if (LG && LG.faces.length) { pitches = LG.faces.map((f) => f.pitch); fixed = LG.type === 'mansard' ? pitches : []; }
        else if (pitchRange(R.type)) pitches = [effPitch(R)];
      } else if (r.pitched && pitchRange(r.type)) pitches = [effPitch(R, r.part)];
      const low = pitches.filter((v) => v < cm.min - 0.01);
      if (!low.length) return;
      out.push(Object.assign({ roof: r.id, label: r.id === 'main' ? 'Pagrindinis stogas' : partLabel(p, R), pitch: Math.round(Math.min(...low)), n: low.length, all: pitches.length, cover, fixed: low.every((v) => fixed.includes(v)) }, cm));
    });
    return out;
  }
  /** Įspėjimas, jei nuolydis mažesnis už dangos minimumą: {pitch, min, name, src, verify} arba null.
      T62: su projektu p – tikrinami visi to stogo šlaitai (savo nuolydžio kraštinės, atskiri stogai), ne tik bendras nuolydis. */
  function pitchWarn(R, p) {
    if (!R || !pitchRange(R.type)) return null;
    if (p && Array.isArray(p.rooms)) {
      const id = R === p.roof ? 'main' : R.id, rec = model(p).roofs.find((r) => r.id === id);
      if (rec && ((rec.faces || []).length || rec.legacy)) return pitchWarns(p).find((w) => w.roof === id) || null;
    }
    const cm = coverMin(R.cover), v = effPitch(R);
    return cm && v < cm.min - 0.01 ? Object.assign({ pitch: Math.round(v) }, cm) : null;
  }
  const parapetH = (R) => (R && R.parapet != null && isFinite(+R.parapet) ? Math.max(0, Math.min(120, +R.parapet)) : PARAPET_DEF);

  /* ---------- Atskiri stogai ---------- */
  function parts(p) {
    if (!Array.isArray(p.roofs) || !p.roofs.length) return [];
    const byId = new Map(p.rooms.map((r) => [r.id, r]));
    const out = [];
    for (const R of p.roofs) {
      const rooms = (R.rooms || []).map((id) => byId.get(id)).filter((r) => r && (!N.isOutdoor(r) || r.type === 'terrace') && r.pts && r.pts.length >= 3); // terasa (veranda po stogu) gali turėti atskirą stogą
      if (!rooms.length) continue;
      const level = rooms[0].level;
      out.push({ R, level, rooms: rooms.filter((r) => r.level === level) });
    }
    return out;
  }
  function partRoomIds(p, li) {
    const s = new Set();
    parts(p).forEach((q) => { if (li == null || q.level === li) q.rooms.forEach((r) => s.add(r.id)); });
    return s;
  }
  /** Aukšto patalpos be tų, kurias dengia atskiri stogai. */
  function freePolys(p, li) {
    const s = partRoomIds(p, li);
    return p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3 && !s.has(r.id)).map((r) => r.pts);
  }
  const mainPolys = (p) => freePolys(p, N.topLevel(p));
  const inPart = (p, li, pt) => parts(p).some((q) => q.level === li && q.rooms.some((r) => G.inPoly(pt, r.pts)));

  /* ---------- Kraštinių nustatymai ---------- */
  function edgeCfg(list, e) {
    if (!Array.isArray(list)) return null;
    let best = null, bd = 1e9;
    for (const c of list) {
      if (!c || c.dir !== e.dir) continue;
      const da = Math.abs(c.at - e.at);
      if (da > 100 || c.m < e.s0 - 50 || c.m > e.s1 + 50) continue;
      const d = da + (c.m < e.s0 ? e.s0 - c.m : c.m > e.s1 ? c.m - e.s1 : 0);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }
  /** Įrašo kraštinės nustatymą (patch: {mode, pitch}; null – pašalina). */
  function setEdge(R, e, patch) {
    R.edges = Array.isArray(R.edges) ? R.edges : [];
    let c = edgeCfg(R.edges, e);
    if (patch === null) { if (c) R.edges.splice(R.edges.indexOf(c), 1); return null; }
    if (!c) { c = { dir: e.dir, at: Math.round(e.at), m: Math.round((e.s0 + e.s1) / 2) }; R.edges.push(c); }
    Object.assign(c, patch);
    c.at = Math.round(e.at); c.m = Math.round((e.s0 + e.s1) / 2);
    if (c.pitch == null) delete c.pitch;
    return c;
  }

  /* ---------- Geometrijos pagalbinės ---------- */
  const Z = (pl, q) => pl.a * q[0] + pl.b * q[1] + pl.c;
  function clipTag(P, T, f, tag) {
    const out = [], ot = [], n = P.length;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], fa = f(a), fb = f(b), ia = fa <= 1e-7, ib = fb <= 1e-7;
      if (ia) { out.push(a); ot.push(T[i]); }
      if (ia !== ib) {
        const t = fa / (fa - fb);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        ot.push(ia ? tag : T[i]);
      }
    }
    return [out, ot];
  }
  function cleanPoly(P, T) {
    const o = [], t = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.3) continue;
      o.push(a); t.push(T[i]);
    }
    return [o, t];
  }
  const polyA = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const len3 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  /** Dvi šlaitų plokštumos sutampa (tas pats nuolydis, kryptis ir aukštis ±2 cm). */
  const coplanar = (f, g) => Math.abs(f.pl.a - g.pl.a) < 1e-6 && Math.abs(f.pl.b - g.pl.b) < 1e-6 && Math.abs(f.pl.c - g.pl.c) < 2;
  /** Daugiakampio dalis, kurioje fn(q) ≤ 0 (fn – tiesinė). */
  function clipHalf(P, fn) {
    const out = [], n = P.length;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], fa = fn(a), fb = fn(b);
      if (fa <= 0) out.push(a);
      if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    // be pasikartojančių viršūnių (nulinio ilgio kraštinė duotų neapibrėžtą pusplokštumą)
    return out.filter((q, i) => { const r = out[(i + 1) % out.length]; return out.length < 2 || Math.abs(q[0] - r[0]) > 1e-9 || Math.abs(q[1] - r[1]) > 1e-9; });
  }
  /** Iškilų daugiakampių sankirta (C – iškilas, bet kokios krypties). */
  function clipConvexPoly(P, C) {
    const sg = polyA(C) >= 0 ? 1 : -1;
    for (let i = 0; i < C.length && P.length >= 3; i++) {
      const a = C[i], b = C[(i + 1) % C.length];
      P = clipHalf(P, (q) => -sg * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])));
    }
    return P;
  }
  /** Iškilų daugiakampių sąjungos plotas: kiekvienas naujas atimamas iš ankstesnių (lieka nesikertančios iškilos dalys). */
  function unionArea(list) {
    const U = [];
    for (const C of list) {
      let pieces = [C];
      for (const D of U) {
        const sg = polyA(D) >= 0 ? 1 : -1, next = [];
        for (let Q of pieces) {
          for (let i = 0; i < D.length && Q.length >= 3; i++) {
            const a = D[i], b = D[(i + 1) % D.length];
            const fn = (q) => -sg * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]));
            const outP = clipHalf(Q, (q) => -fn(q));
            if (outP.length >= 3 && Math.abs(polyA(outP)) > 1e-6) next.push(outP);
            Q = clipHalf(Q, fn);
          }
        }
        pieces = next;
        if (!pieces.length) break;
      }
      pieces.forEach((Q) => U.push(Q));
    }
    return U.reduce((s, Q) => s + Math.abs(polyA(Q)), 0);
  }
  function inConvex(P, q) {
    let sg = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const c = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
      if (Math.abs(c) < 1e-6) continue;
      const s = c > 0 ? 1 : -1;
      if (!sg) sg = s; else if (s !== sg) return false;
    }
    return true;
  }
  /** Gaubiamoji (žemiausia) linija tarp a ir b: [{t, x, y, z}]. */
  function envLine(a, b, planes, under) {
    const ts = [0, 1];
    const zf = (pl, t) => Z(pl, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) - (under ? pl.off : 0);
    for (let i = 0; i < planes.length; i++)
      for (let j = i + 1; j < planes.length; j++) {
        const d0 = zf(planes[i], 0) - zf(planes[j], 0), d1 = zf(planes[i], 1) - zf(planes[j], 1);
        if (Math.abs(d0 - d1) < 1e-9) continue;
        const t = d0 / (d0 - d1);
        if (t > 1e-4 && t < 1 - 1e-4) ts.push(t);
      }
    ts.sort((x, y) => x - y);
    const out = [];
    for (const t of ts) {
      if (out.length && t - out[out.length - 1].t < 1e-5) continue;
      let z = Infinity;
      planes.forEach((pl) => { z = Math.min(z, zf(pl, t)); });
      out.push({ t, x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z });
    }
    // tiesios atkarpos – be tarpinių taškų
    return out.filter((q, i) => {
      if (i === 0 || i === out.length - 1) return true;
      const A = out[i - 1], B = out[i + 1];
      const zl = A.z + ((B.z - A.z) * (q.t - A.t)) / (B.t - A.t || 1);
      return Math.abs(zl - q.z) > 0.2;
    });
  }

  /** Langelių tinklelis kaip N.coverRects (ortogonaliems planams). */
  function grid(inc, exc) {
    const xs = new Set(), ys = new Set();
    [...inc, ...exc].forEach((poly) => poly.forEach((v) => { xs.add(v[0]); ys.add(v[1]); }));
    const X = [...xs].sort((a, b) => a - b), Y = [...ys].sort((a, b) => a - b);
    const on = [];
    for (let j = 0; j < Y.length - 1; j++) {
      on[j] = [];
      for (let i = 0; i < X.length - 1; i++) {
        const c = [(X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2];
        on[j][i] = inc.some((q) => G.inPoly(c, q)) && !exc.some((q) => G.inPoly(c, q));
      }
    }
    return { X, Y, on };
  }
  /** Srities kontūro atkarpos su išorine normale; cls(taškas už ribos) → klasė. */
  function outline(inc, exc, cls) {
    const { X, Y, on } = grid(inc, exc);
    const segs = [];
    const ny = Y.length - 1, nx = X.length - 1;
    const isOn = (j, i) => j >= 0 && i >= 0 && j < ny && i < nx && on[j][i];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        if (!on[j][i]) continue;
        const cx = (X[i] + X[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2;
        if (!isOn(j, i - 1)) segs.push({ k: 0, a: [X[i], Y[j + 1]], b: [X[i], Y[j]], c: cls([X[i] - 20, cy]) });
        if (!isOn(j - 1, i)) segs.push({ k: 1, a: [X[i], Y[j]], b: [X[i + 1], Y[j]], c: cls([cx, Y[j] - 20]) });
        if (!isOn(j, i + 1)) segs.push({ k: 2, a: [X[i + 1], Y[j]], b: [X[i + 1], Y[j + 1]], c: cls([X[i + 1] + 20, cy]) });
        if (!isOn(j + 1, i)) segs.push({ k: 3, a: [X[i + 1], Y[j + 1]], b: [X[i], Y[j + 1]], c: cls([cx, Y[j + 1] + 20]) });
      }
    // sujungiame kolinearias gretimas atkarpas
    let merged = true;
    while (merged) {
      merged = false;
      outer: for (let i = 0; i < segs.length; i++)
        for (let j = 0; j < segs.length; j++) {
          if (i === j) continue;
          const s = segs[i], t = segs[j];
          if (s.k !== t.k || s.c !== t.c) continue;
          if (Math.abs(s.b[0] - t.a[0]) < 0.01 && Math.abs(s.b[1] - t.a[1]) < 0.01) {
            s.b = t.b; segs.splice(j, 1); merged = true; break outer;
          }
        }
    }
    return segs.map((s) => Object.assign(s, { o: NOUT[s.k], L: G.dist(s.a, s.b) }));
  }

  /* ---------- T61: įstrižas kontūras (daugiakampių sąjungos kontūras ir jo praplėtimas) ---------- */
  /** Nepersidengiančių daugiakampių (patalpų pagal ašis) sąjungos kontūras: bendros kraštinės (ir jų dalys) panaikinamos.
      Grąžina kilpas, kurių plotas teigiamas išorinėms ir neigiamas vidiniams kiemams. */
  function unionOutline(polys) {
    const P = polys.filter((q) => q.length >= 3).map((q) => (polyA(q) < 0 ? q.slice().reverse() : q));
    const V = P.flat();
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const key = (q) => Math.round(q[0] * 10) + ',' + Math.round(q[1] * 10);
    const open = new Map();
    P.forEach((q) => q.forEach((a, i) => {
      const b = q[(i + 1) % q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.01) return;
      const ts = [0, 1];
      V.forEach((v) => {
        const t = ((v[0] - a[0]) * (b[0] - a[0]) + (v[1] - a[1]) * (b[1] - a[1])) / (L * L);
        if (t > 1e-6 && t < 1 - 1e-6 && Math.abs((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])) / L < 0.5) ts.push(t);
      });
      ts.sort((x, y) => x - y);
      for (let k = 0; k < ts.length - 1; k++) {
        if ((ts[k + 1] - ts[k]) * L < 0.01) continue;
        const e = [lerp(a, b, ts[k]), lerp(a, b, ts[k + 1])], kf = key(e[0]) + '>' + key(e[1]), kr = key(e[1]) + '>' + key(e[0]);
        if (open.has(kr) && open.get(kr).length) open.get(kr).pop(); // bendra kraštinė – abi pusės panaikinamos
        else { if (!open.has(kf)) open.set(kf, []); open.get(kf).push(e); }
      }
    }));
    const from = new Map();
    for (const list of open.values()) list.forEach((e) => { const k = key(e[0]); if (!from.has(k)) from.set(k, []); from.get(k).push(e); });
    const loops = [];
    for (const list of from.values()) {
      while (list.length) {
        const loop = [];
        let e = list.pop(), guard = 0;
        const k0 = key(e[0]);
        while (e && guard++ < 10000) {
          loop.push(e[0]);
          const k = key(e[1]);
          if (k === k0) break;
          const nx = from.get(k);
          e = nx && nx.length ? nx.pop() : null;
        }
        // kolinearios tarpinės viršūnės – lauk
        const L2 = loop.filter((q, i) => { const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length]; return Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) > 1e-6 * Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])); });
        if (L2.length >= 3) loops.push(L2);
      }
    }
    return loops;
  }
  /** Kilpos praplėtimas į išorę (nuožulniais kampais – kaip sienos ir karnizai): kiekviena kraštinė pastumiama per dOf(vidurys, normalė, ilgis). */
  function offsetLoop(L, dOf) {
    const n = L.length, ed = [];
    for (let i = 0; i < n; i++) {
      const a = L[i], b = L[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nn = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len]; // teigiamo ploto kilpai – išorinė normalė
      const d = dOf([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], nn, len);
      ed.push({ a, nn, d, c: nn[0] * a[0] + nn[1] * a[1] + d });
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      const e1 = ed[(i + n - 1) % n], e2 = ed[i];
      const det = e1.nn[0] * e2.nn[1] - e1.nn[1] * e2.nn[0];
      if (Math.abs(det) < 1e-9) { out.push([e2.a[0] + e1.nn[0] * e1.d, e2.a[1] + e1.nn[1] * e1.d]); if (Math.abs(e1.d - e2.d) > 1e-6) out.push([e2.a[0] + e2.nn[0] * e2.d, e2.a[1] + e2.nn[1] * e2.d]); continue; }
      out.push([(e1.c * e2.nn[1] - e2.c * e1.nn[1]) / det, (e1.nn[0] * e2.c - e2.nn[0] * e1.c) / det]);
    }
    return out;
  }
  const perim = (P) => P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);
  /** Jei kontūre yra įstrižų kraštinių ir stačiakampiai jo nepadengia (> 0,05 m²) – plotas iš daugiakampio:
      {axis – plotas pagal ašis m², plan – praplėsto (dExt išorinėms, dAbut prie kito stogo) kontūro plotas m², perExt – išorinių kraštinių ilgis pagal ašis m,
       perOffExt – praplėsto kontūro išorinių kraštinių ilgis m}; kitaip null. */
  function approxPlan(inc, abut, dExt, dAbut) {
    const diag = inc.some((q) => q.some((a, i) => { const b = q[(i + 1) % q.length]; return Math.abs(b[0] - a[0]) > 0.5 && Math.abs(b[1] - a[1]) > 0.5; }));
    if (!diag) return null;
    const loops = unionOutline(inc);
    const A0 = loops.reduce((s, L) => s + polyA(L), 0);
    const Ar = N.coverRects(inc).reduce((s, r) => s + (r[2] - r[0]) * (r[3] - r[1]), 0);
    if (!(A0 - Ar > 500)) return null;
    const isAb = (pt) => (abut || []).some((q) => G.inPoly(pt, q));
    let perExt = 0, plan = 0, perOffExt = 0;
    loops.forEach((L) => {
      const ab = [];
      const O = offsetLoop(L, (m, nn, len) => { const a = isAb([m[0] + nn[0] * 20, m[1] + nn[1] * 20]); ab.push(a); if (!a) perExt += len; return a ? dAbut : dExt; });
      plan += polyA(O);
      if (O.length === L.length) O.forEach((a, i) => { if (!ab[i]) { const b = O[(i + 1) % O.length]; perOffExt += Math.hypot(b[0] - a[0], b[1] - a[1]); } });
      else perOffExt += perim(O) * (perExt > 0 ? 1 : 0);
    });
    return { axis: A0 / 1e4, rects: Ar / 1e4, plan: plan / 1e4, perExt: perExt / 100, perOffExt: perOffExt / 100, loops };
  }

  /** FABLE-B (kritikas 31 „lieka skylė“, p.md R7): šlaitinis stogas statomas iš stačiakampių, todėl prie įstrižos sienos (nupjauto kampo) langelis,
      kurio centras ant įstrižainės, likdavo be stogo (pvz. 3 × 3 m kampas – 4,5 m² skylė). Kiekvienai įstrižai kontūro kraštinei pridedamas jos
      gabaritų stačiakampis – stogas dengia iki stačiakampio kampo ir kabo virš nupjautos sienos (kaip tikruose namuose su nupjautu kampu).
      Tik kai priedas mažas (≤ 12 % kontūro ploto – ta pati riba kaip coverage().overshoot); dideliems įstrižiems planams (trikampis namas) nekeičiama –
      ten P (apsaugos.js enforceRoof) parenka plokščią stogą, kuris dabar tiksliai seka kontūrą. */
  function squareOff(inc) {
    const dg = (a, b) => Math.abs(b[0] - a[0]) > 0.5 && Math.abs(b[1] - a[1]) > 0.5;
    if (!inc.some((q) => q.some((a, i) => dg(a, q[(i + 1) % q.length])))) return inc;
    let loops; try { loops = unionOutline(inc); } catch (e) { return inc; }
    if (!loops.length || loops.some((L) => polyA(L) <= 0)) return inc;
    const A0 = loops.reduce((s, L) => s + polyA(L), 0), add = [];
    let extra = 0;
    loops.forEach((L) => L.forEach((a, i) => {
      const b = L[(i + 1) % L.length];
      if (!dg(a, b)) return;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), nn = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const c = [[a[0], b[1]], [b[0], a[1]]].find((q) => (q[0] - mid[0]) * nn[0] + (q[1] - mid[1]) * nn[1] > 0.5); // stačiakampio kampas išorinėje pusėje
      if (!c) return;
      const t = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
      if (inc.some((q) => G.inPoly(t, q))) return; // įgaubtas kampas – ten jau namas
      add.push(G.rectPts(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])));
      extra += Math.abs((b[0] - a[0]) * (b[1] - a[1])) / 2;
    }));
    return add.length && extra <= 0.12 * A0 ? inc.concat(add) : inc;
  }


  /* ---------- Iškilus (ne stačiakampis) planas: trapecija, rombas, šešiakampis / aštuonkampis bokštelis, trikampis ----------
     Keturšlaitis – visos kraštinės šlaitai (paviršius = žemiausia plokštuma, tikslus iškilo daugiakampio „skeletas“); dvišlaitis – kraigas išilgai ilgiausios kraštinės,
     šlaitai – kraštinės, beveik lygiagrečios kraigui (≤ 35°), kitos – frontonai. Grąžina to paties pavidalo įrašą kaip pitched() stačiakampiui (faces, walls, lines, rects, edges). */
  const hasDiag = (q) => q.some((a, i) => { const b = q[(i + 1) % q.length]; return Math.abs(b[0] - a[0]) > 0.5 && Math.abs(b[1] - a[1]) > 0.5; });
  function isConvex(q) {
    let sg = 0;
    for (let i = 0; i < q.length; i++) {
      const a = q[i], b = q[(i + 1) % q.length], c = q[(i + 2) % q.length], cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(cr) < 1e-6) continue;
      if (sg === 0) sg = Math.sign(cr); else if (Math.sign(cr) !== sg) return false;
    }
    return sg !== 0;
  }
  function polyRoof(p, o, Q, idx, res) {
    const e2 = (p.settings.extWall || 40) / 2, thick = o.thick || THICK, n = Q.length;
    const P0 = polyA(Q) < 0 ? Q.slice().reverse() : Q.slice(); // CCW (y žemyn: teigiamas plotas)
    const pitch = o.pitch, t = Math.tan(pitch * DEG), off = thick / Math.cos(pitch * DEG);
    const edges = P0.map((a, i) => { const b = P0[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, b, L, u, n: [u[1], -u[0]] }; });
    // išorinė normalė: pagal CCW (teigiamas plotas, y žemyn) – kontroliuojam centro atžvilgiu
    const cen = P0.reduce((s2, q) => [s2[0] + q[0] / n, s2[1] + q[1] / n], [0, 0]);
    edges.forEach((e) => { if ((cen[0] - e.a[0]) * e.n[0] + (cen[1] - e.a[1]) * e.n[1] > 0) e.n = [-e.n[0], -e.n[1]]; });
    // režimai
    const type = o.type === 'gable' || o.type === 'barn' ? 'gable' : o.type === 'shed' ? 'shed' : 'hip';
    let ridgeU = null;
    if (type === 'gable') { const L0 = edges.reduce((m, e) => (e.L > m.L ? e : m), edges[0]); ridgeU = L0.u; if (o.ridge === 'across') { const xs = P0.map((q) => q[0]), ys = P0.map((q) => q[1]), bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys), el = Math.max(bw, bh) / Math.max(1, Math.min(bw, bh)); if (!(o.id === 'main' && el >= 1.6 && (p.roofs || []).some((q) => !q.lowerAuto))) ridgeU = [-ridgeU[1], ridgeU[0]]; /* K3 (galutinė 1630, namas 02): pailgo pagrindinio sparno „skersai“ šalia kito namo stogo = „išilgai“ (kitaip 3 m per aukštas atviras frontonas) */ } } // kraigo kryptis: išilgai (numatyta) arba skersai ilgiausios kraštinės
    if (type === 'shed') { // vienšlaitis: žemoji pusė – pasirinkta (shedLow: W N E S) arba ilgiausia kraštinė; kitos – frontonai
      const want = o.shedLow != null ? NOUT[o.shedLow] : null;
      const low = want ? edges.reduce((m, e) => (e.n[0] * want[0] + e.n[1] * want[1] > m.d ? { e, d: e.n[0] * want[0] + e.n[1] * want[1] } : m), { e: edges[0], d: -9 }).e : edges.reduce((m, e) => (e.L > m.L ? e : m), edges[0]);
      edges.forEach((e) => { e.mode = e === low ? 'slope' : 'gable'; });
    } else edges.forEach((e) => { e.mode = type === 'hip' ? 'slope' : Math.abs(e.u[0] * ridgeU[0] + e.u[1] * ridgeU[1]) >= Math.cos(35 * DEG) ? 'slope' : 'gable'; });
    if (!edges.some((e) => e.mode === 'slope')) edges.forEach((e) => { e.mode = 'slope'; });
    edges.forEach((e) => { e.c = e.n[0] * e.a[0] + e.n[1] * e.a[1] + e.n[0] * 0 + e2; e.ovv = e.mode === 'gable' ? (o.ovRake != null ? o.ovRake : o.ov) : o.ov; });
    // plokštumos: z = yb + off + t · (c − n·q)
    const planes = [];
    edges.forEach((e, i) => { if (e.mode === 'slope') planes.push({ a: -t * e.n[0], b: -t * e.n[1], c: o.yb + off + t * e.c, k: i, pitch, t, off, e }); });
    const bb = P0.reduce((m, q) => [Math.min(m[0], q[0]), Math.min(m[1], q[1]), Math.max(m[2], q[0]), Math.max(m[3], q[1])], [1e9, 1e9, -1e9, -1e9]), PAD = 3000;
    let RR = [[bb[0] - PAD, bb[1] - PAD], [bb[2] + PAD, bb[1] - PAD], [bb[2] + PAD, bb[3] + PAD], [bb[0] - PAD, bb[3] + PAD]], RT = ['r0', 'r1', 'r2', 'r3'];
    edges.forEach((e, i) => { [RR, RT] = clipTag(RR, RT, (q) => e.n[0] * q[0] + e.n[1] * q[1] - (e.c + e.ovv), 'r' + i); });
    const rid = o.id, ri = idx;
    const rec = { ri, rr: [Math.min(...RR.map((q) => q[0])), Math.min(...RR.map((q) => q[1])), Math.max(...RR.map((q) => q[0])), Math.max(...RR.map((q) => q[1]))], wr: [bb[0] - e2, bb[1] - e2, bb[2] + e2, bb[3] + e2], kind: ['ext', 'ext', 'ext', 'ext'], mode: ['slope', 'slope', 'slope', 'slope'], axis: 'x', faces: [], poly: true };
    planes.forEach((pi, i) => {
      let P = RR, Tg = RT;
      planes.forEach((pj, j) => { if (i === j || P.length < 3) return; [P, Tg] = clipTag(P, Tg, (q) => (pi.a - pj.a) * q[0] + (pi.b - pj.b) * q[1] + (pi.c - pj.c) + (j < i ? 1e-6 : 0), 'p' + j); });
      [P, Tg] = cleanPoly(P, Tg);
      if (P.length < 3 || Math.abs(polyA(P)) < 50) return;
      if (polyA(P) < 0) { P = P.slice().reverse(); const t2 = Tg.slice(); Tg = t2.map((_, q) => t2[(t2.length * 2 - 2 - q) % t2.length]); }
      const f = { pts: P.map((q) => [q[0], q[1], Z(pi, q)]), tags: Tg, thick, pitch, dir: pi.e.n.slice(), roof: rid, rect: ri, plane: i, pl: { a: pi.a, b: pi.b, c: pi.c }, wr: rec.wr.slice(), uid: rid + ':' + ri + ':' + i };
      res.faces.push(f); rec.faces.push(f);
    });
    // frontonai
    edges.forEach((e) => {
      if (e.mode !== 'gable') return;
      const env = envLine([e.a[0] + e.n[0] * e2, e.a[1] + e.n[1] * e2], [e.b[0] + e.n[0] * e2, e.b[1] + e.n[1] * e2], planes, true);
      if (!env.length || Math.max(...env.map((q) => q.z)) < o.yb + 1) return;
      const A = [e.a[0] + e.n[0] * e2, e.a[1] + e.n[1] * e2], B = [e.b[0] + e.n[0] * e2, e.b[1] + e.n[1] * e2], pts = [[A[0], A[1], o.yb], [B[0], B[1], o.yb]];
      for (let i = env.length - 1; i >= 0; i--) pts.push([env[i].x, env[i].y, Math.max(o.yb, env[i].z)]);
      res.walls.push({ pts, k: 0, o: e.n.slice(), roof: rid, rect: ri });
    });
    // linijos
    const seen = new Set();
    rec.faces.forEach((f) => f.tags.forEach((tag, i) => {
      const a = f.pts[i], b = f.pts[(i + 1) % f.pts.length], flat = Math.abs(a[2] - b[2]) < 1;
      if (tag[0] === 'p') {
        const j = +tag.slice(1), key = Math.min(f.plane, j) + '|' + Math.max(f.plane, j) + '|' + Math.round(a[0] + b[0]) + ',' + Math.round(a[1] + b[1]);
        if (seen.has(key)) return; seen.add(key);
        (flat ? res.lines.ridge : res.lines.hip).push({ a, b, rect: ri, roof: rid });
      } else {
        const zmin = Math.min(...f.pts.map((q) => q[2]));
        if (flat) (Math.abs(a[2] - zmin) < 1 ? res.lines.eave : res.lines.top).push({ a, b, rect: ri, roof: rid }); else res.lines.rake.push({ a, b, rect: ri, roof: rid });
      }
    }));
    res.rects.push(rec);
  }

  /* ---------- Šlaitinis stogas ---------- */
  function pitched(p, o) {
    const ext = p.settings.extWall || 40, e2 = ext / 2;
    const thick = o.thick || THICK;
    const res = { faces: [], walls: [], edges: [], lines: { ridge: [], hip: [], eave: [], rake: [], top: [], flash: [] }, rects: [] };
    let inc = squareOff(o.inc); // FABLE-B: nupjauti (įstriži) kampai – šlaitinis stogas dengia iki stačiakampio kampo (iškyša virš nupjauto kampo), skylės nelieka
    // iškilūs ne stačiakampiai planai (trapecija, rombas, bokštelis), kurių squareOff nesutvarko – atskiras daugiakampio stogas
    if ((o.type === 'hip' || o.type === 'gable' || o.type === 'barn' || o.type === 'shed') && inc === o.inc && inc.some(hasDiag)) {
      // kelios patalpos sudaro vieną iškilą kontūrą (pvz. trapecinis namas) – vienas stogas visam kontūrui
      let loops = []; try { loops = unionOutline(inc); } catch (e) { loops = []; }
      if (loops.length === 1 && loops[0].length >= 3 && hasDiag(loops[0]) && isConvex(loops[0]) && polyA(loops[0]) > 0) { polyRoof(p, o, loops[0], 100, res); inc = []; }
      else {
        const dp = inc.filter((q) => hasDiag(q) && isConvex(q) && q.length >= 3);
        if (dp.length) { dp.forEach((q, k) => polyRoof(p, o, q, 100 + k, res)); inc = inc.filter((q) => !dp.includes(q)); }
      }
    }
    const rects = N.coverRects(inc, o.exc || []);
    const inside = (pt) => inc.some((q) => G.inPoly(pt, q)) && !(o.exc || []).some((q) => G.inPoly(pt, q));
    const ab = o.abut || [];
    const inAb = (pt) => ab.some((q) => G.inPoly(pt, q));
    const mainRect = rects.reduce((m, q) => ((q[2] - q[0]) * (q[3] - q[1]) > (m ? (m[2] - m[0]) * (m[3] - m[1]) : 0) ? q : m), null);
    const mainShort = mainRect ? Math.min(mainRect[2] - mainRect[0], mainRect[3] - mainRect[1]) : Infinity;
    rects.forEach((r, ri) => {
      const [x0, y0, x1, y1] = r;
      const L = [x0, y0, x1, y1];
      const span = (k) => (k === 0 || k === 2 ? [y0, y1] : [x0, x1]);
      const samp = (k, d) => [0.2, 0.5, 0.8].map((f) => (k === 0 ? [x0 - d, y0 + (y1 - y0) * f] : k === 1 ? [x0 + (x1 - x0) * f, y0 - d] : k === 2 ? [x1 + d, y0 + (y1 - y0) * f] : [x0 + (x1 - x0) * f, y1 + d]));
      // greta atskiro stogo: ≥ 2 iš 3 taškų, o pagrindiniam stogui (noov) – bet kuris tankus taškas (karnizas neuždengia atskiro stogo patalpos)
      const sampD = (k, d) => { const W = (k === 0 || k === 2 ? y1 - y0 : x1 - x0), n = Math.max(3, Math.ceil(W / 60)); return Array.from({ length: n }, (_, i) => { const f = (i + 0.5) / n; return k === 0 ? [x0 - d, y0 + (y1 - y0) * f] : k === 1 ? [x0 + (x1 - x0) * f, y0 - d] : k === 2 ? [x1 + d, y0 + (y1 - y0) * f] : [x0 + (x1 - x0) * f, y1 + d]; }); };
      // kraštinė „vidinė“ (jungiasi su kitu stogu), tik jei ≥ 85 % jos ilgio ribojasi su namo plotu; kitaip dalis kraštinės – išorinė siena (U formos planas: be to, tarp sparnų ties kraštine likdavo atvira trikampė skylė)
      const inn = [0, 1, 2, 3].map((k) => { const sm = sampD(k, 20); return sm.filter(inside).length >= 0.85 * sm.length; });
      const abK = [0, 1, 2, 3].map((k) => !inn[k] && (samp(k, 20).filter(inAb).length >= 2 || (o.abutMode === 'noov' && ab.length > 0 && sampD(k, 20).some(inAb))));
      const axI = (k) => inn[k] || (o.abutMode !== 'noov' && abK[k]);
      const iX = axI(0) || axI(2), iY = axI(1) || axI(3);
      const elong = Math.max(x1 - x0, y1 - y0) / Math.max(1, Math.min(x1 - x0, y1 - y0)); // K30 (kritika): ryškiai pailgo stačiakampio kraigas – išilgai ilgosios pusės (ne „link kaimyno“), kad pagrindinis sparnas neapsisuktų
      const bigRect = (x1 - x0) * (y1 - y0) >= 0.85 * Math.max(...rects.map((q) => (q[2] - q[0]) * (q[3] - q[1]))); // tik didžiausias stačiakampis (pagrindinis sparnas)
      // K3 (kritika galutinė 1630, namas 02): pailgo pagrindinio sparno kraigas „skersai“ (kai šalia yra kitas to namo stogas) duotų 3 m per aukštą atvirą frontoną – tokiu atveju „skersai“ elgiasi kaip „išilgai“
      const ridgeOv = o.ridge === 'across' && o.id === 'main' && rects.length > 1 && (p.roofs || []).some((q) => !q.lowerAuto) ? 'along' : o.ridge;
      let auto = elong >= 1.6 && bigRect && o.id === 'main' ? (x1 - x0 >= y1 - y0 ? 'x' : 'y') : iX && !iY ? 'x' : iY && !iX ? 'y' : x1 - x0 >= y1 - y0 ? 'x' : 'y';
      // priestato kraigas „link kaimyno“ per trumpąją kraštinę negali išeiti aukščiau už pagrindinio sparno kraigą (Aruodas 02: šiaurinis kraigas buvo perkirstas) – tada išilgai ilgosios
      if ((o.type === 'gable' || o.type === 'barn') && !bigRect && (auto === 'x' ? y1 - y0 > x1 - x0 && y1 - y0 > mainShort * 1.1 : x1 - x0 > y1 - y0 && x1 - x0 > mainShort * 1.1)) auto = auto === 'x' ? 'y' : 'x';
      const axis = ridgeAxis(ridgeOv, r, auto);
      const isEnd = (k) => (axis === 'x' ? k === 0 || k === 2 : k === 1 || k === 3);
      // tankiai per visą kraštinę (kas ≤ 60 cm), kad neliktų nepastebėtų atskiro stogo patalpų
      const dense = (k) => { const W = span(k)[1] - span(k)[0], n = Math.max(3, Math.ceil(W / 60)); return Array.from({ length: n }, (_, i) => (i + 0.5) / n); };
      const depth = (k, fn, fr = [0.5]) => {
        const s = span(k);
        return Math.min(...fr.map((f) => {
          const c = s[0] + (s[1] - s[0]) * f;
          let d = 0;
          while (d < 3000) {
            const v = L[k] + SGN[k] * (d + 10);
            if (!fn(k === 0 || k === 2 ? [v, c] : [c, v])) break;
            d += 10;
          }
          return d;
        }));
      };
      const wr = L.map((v, k) => v + SGN[k] * e2);
      const kind = [];
      for (let k = 0; k < 4; k++) {
        const W0 = span(k)[1] - span(k)[0];
        if (inn[k]) {
          // gilis – mažiausias per visą kraštinę: kampe esanti atskiro stogo patalpa neuždengiama
          if (isEnd(k)) { kind[k] = 'open'; wr[k] = L[k] + SGN[k] * Math.min(depth(k, inside, dense(k)), W0 / 2 + ext); }
          else kind[k] = 'inner';
        } else if (abK[k]) {
          if (o.abutMode === 'noov') kind[k] = 'extNoOv';
          else if (o.abutMode === 'extend') {
            // įlenda į aukštesnį stogą tiek, kiek jis dengia visą kraštinę; kitaip – vertikali siena iki stogo
            const dm = depth(k, inAb, dense(k));
            if (dm >= 60 && (isEnd(k) || o.type === 'shed')) { kind[k] = 'open'; wr[k] = L[k] + SGN[k] * Math.min(dm, W0 / 2 + ext); }
            else kind[k] = 'wallUp';
          }
          else { kind[k] = 'abut'; wr[k] = L[k] - SGN[k] * e2; }
        } else kind[k] = 'ext';
      }
      // vienšlaičio žemoji pusė
      let kLow = axis === 'x' ? 1 : 0;
      if (o.shedLow != null) kLow = o.shedLow;
      else if (o.type === 'shed' && o.abutMode !== 'noov') { const a = [0, 1, 2, 3].find((k) => abK[k]); if (a != null) kLow = (a + 2) % 4; }
      const defMode = (k) => (o.type === 'hip' || o.type === 'mansard' ? 'slope' : o.type === 'gable' || o.type === 'barn' ? (isEnd(k) ? 'gable' : 'slope') : k === kLow ? 'slope' : 'gable');
      const mode = [], pk = [], cfgs = [], desc = [];
      const build = (useCfg) => {
        for (let k = 0; k < 4; k++) {
          const s = span(k);
          desc[k] = { roof: o.id, rect: ri, k, dir: SIDE_DIR[k], at: L[k], s0: s[0], s1: s[1] };
          cfgs[k] = null;
          if (kind[k] === 'ext' || kind[k] === 'extNoOv') {
            const c = useCfg ? edgeCfg(o.edges, desc[k]) : null;
            cfgs[k] = c;
            mode[k] = (c && EDGE_MODES[c.mode] && c.mode) || defMode(k);
            pk[k] = clampType(null, c && c.pitch, o.pitch); // savas kraštinės nuolydis – sąmoningas pasirinkimas, bendros ribos 5–60° (T69: nesimetriškas vienšlaitis); dangai tikrina T62 pitchWarns
          } else if (kind[k] === 'inner') { mode[k] = 'slope'; pk[k] = o.pitch; }
          else if (kind[k] === 'wallUp') { mode[k] = o.type === 'shed' || isEnd(k) ? 'gable' : 'slope'; pk[k] = o.pitch; }
          else { mode[k] = 'none'; pk[k] = o.pitch; }
          if (o.type === 'shed' && mode[k] === 'half') mode[k] = 'gable';
          if (o.type === 'barn' && (kind[k] === 'ext' || kind[k] === 'extNoOv')) mode[k] = defMode(k);
        }
      };
      build(true);
      if (![0, 1, 2, 3].some((k) => mode[k] === 'slope')) build(false);
      // vienšlaitis, kurio žemoji pusė remiasi į gretimą stogą (nėra išorinės žemosios pusės): žemoji pusė – bet kuri išorinė (juostos tarp dviejų stogų)
      if (o.type === 'shed' && ![0, 1, 2, 3].some((k) => mode[k] === 'slope')) {
        for (const k of axis === 'x' ? [1, 3, 0, 2] : [0, 2, 1, 3]) {
          if (kind[k] !== 'ext' && kind[k] !== 'extNoOv') continue;
          kLow = k; build(true);
          if ([0, 1, 2, 3].some((q) => mode[q] === 'slope')) break;
        }
      }
      // keturšlaitis su pasuktu kraigu (kritikas 31): kraigą formuojančios plokštumos turi būti žemesnės už galinius šlaitus – galiniai šlaitai statesni (be to kraigas visada būtų išilgai ilgesnės pusės)
      if (o.type === 'hip' && (o.ridge === 'along' || o.ridge === 'across')) {
        const rw = (x1 - x0) / 2, rd = (y1 - y0) / 2, runR = axis === 'y' ? rw : rd, runE = axis === 'y' ? rd : rw;
        // Aruodo 19: kai tam reikėtų galinių šlaitų > 60° (siaura ilga dalis), jie nestatinami – išeitų 74° „adatos“ iki 8 m
        const tanE = runR > runE * 1.02 ? Math.tan(o.pitch * DEG) * (runR / runE) * 1.6 : 0;
        if (tanE && tanE <= Math.tan(60 * DEG)) {
          const pe = Math.atan(tanE) / DEG;
          (axis === 'y' ? [1, 3] : [0, 2]).forEach((k) => { if (mode[k] === 'slope' && (kind[k] === 'ext' || kind[k] === 'extNoOv')) pk[k] = pe; });
        }
      }
      if (![0, 1, 2, 3].some((k) => mode[k] === 'slope')) return;
      // karnizo (eave) ir frontono (rake) iškyšos atskirai: o.ov – karnizas, o.ovRake – frontonas (jei nurodyta, cm)
      const rr = wr.map((v, k) => (kind[k] === 'ext' ? v + SGN[k] * (mode[k] === 'gable' && o.ovRake != null ? o.ovRake : o.ov) : v));
      const mk = (k, pitch, line, z0) => {
        const t = Math.tan(pitch * DEG), s = -SGN[k];
        const off = thick / Math.cos(pitch * DEG);
        return k === 0 || k === 2 ? { a: s * t, b: 0, c: z0 - s * t * line, k, pitch, t, off } : { a: 0, b: s * t, c: z0 - s * t * line, k, pitch, t, off };
      };
      if (o.type === 'mansard') for (let k = 0; k < 4; k++) pk[k] = Math.max(55, Math.min(82, +((o.mans || {}).low) || 72));
      const planes = [];
      for (let k = 0; k < 4; k++) if (mode[k] === 'slope') { const pl = mk(k, pk[k], wr[k], 0); pl.c += o.yb + pl.off; planes.push(pl); }
      if (o.type === 'mansard') {
        // laužtas (mansardinis) stogas: kiekvienai kraštinei papildoma viršutinė (lėkštesnė) plokštuma per lūžio liniją; paviršius – žemiausia plokštuma (kaip keturšlaičiui)
        const MS = o.mans || {}, UPP = Math.max(8, Math.min(40, +MS.up || 18)), halfSpan = Math.min(x1 - x0, y1 - y0) / 2;
        const low = planes.slice();
        low.forEach((pl) => {
          const h1 = Math.max(60, Math.min(+MS.h1 > 0 ? +MS.h1 : 230, halfSpan * pl.t * 0.85)), run = h1 / pl.t, k = pl.k, s2 = -SGN[k];
          const t2 = Math.tan(UPP * DEG), line2 = wr[k] - SGN[k] * run, up = mk(k, UPP, line2, 0);
          up.c = (o.yb + pl.off + h1) - s2 * t2 * line2; up.upper = true; up.low = pl;
          planes.push(up);
        });
      }
      const corners = (k, R4) => (k === 0 ? [[R4[0], R4[3]], [R4[0], R4[1]]] : k === 1 ? [[R4[0], R4[1]], [R4[2], R4[1]]] : k === 2 ? [[R4[2], R4[1]], [R4[2], R4[3]]] : [[R4[2], R4[3]], [R4[0], R4[3]]]);
      for (let k = 0; k < 4; k++) {
        if (mode[k] !== 'half') continue;
        const [A, B] = corners(k, wr);
        const env = envLine(A, B, planes, false);
        const zpk = Math.max(...env.map((q) => q.z));
        const off = thick / Math.cos(pk[k] * DEG);
        const zb = o.yb + off;
        if (!(zpk > zb + 30)) { mode[k] = 'gable'; continue; }
        const pl = mk(k, pk[k], rr[k], zb + 0.6 * (zpk - zb));
        planes.push(pl);
      }
      const rrPoly = [[rr[0], rr[1]], [rr[2], rr[1]], [rr[2], rr[3]], [rr[0], rr[3]]];
      const rrTags = ['r1', 'r2', 'r3', 'r0'];
      const rec = { ri, rr, wr, kind, mode, axis, faces: [] };
      planes.forEach((pi, i) => {
        let P = rrPoly, Tg = rrTags;
        planes.forEach((pj, j) => {
          if (i === j || P.length < 3) return;
          const bias = j < i ? 1e-6 : 0;
          [P, Tg] = clipTag(P, Tg, (q) => (pi.a - pj.a) * q[0] + (pi.b - pj.b) * q[1] + (pi.c - pj.c) + bias, 'p' + j);
        });
        [P, Tg] = cleanPoly(P, Tg);
        if (P.length < 3 || Math.abs(polyA(P)) < 50) return;
        if (polyA(P) < 0) { P = P.slice().reverse(); const t2 = Tg.slice(); Tg = t2.map((_, q) => t2[(t2.length * 2 - 2 - q) % t2.length]); }
        const f = { pts: P.map((q) => [q[0], q[1], Z(pi, q)]), tags: Tg, thick, pitch: pi.pitch, dir: NOUT[pi.k], roof: o.id, rect: ri, plane: i, pl: { a: pi.a, b: pi.b, c: pi.c }, wr: wr.slice(), uid: o.id + ':' + ri + ':' + i };
        res.faces.push(f);
        rec.faces.push(f);
      });
      // frontonai (vertikalios sienos po stogu)
      for (let k = 0; k < 4; k++) {
        if (mode[k] !== 'gable' && mode[k] !== 'half') continue;
        const [A, B] = corners(k, wr);
        const env = envLine(A, B, planes, true);
        if (!env.length || Math.max(...env.map((q) => q.z)) < o.yb + 1) continue;
        const pts = [[A[0], A[1], o.yb], [B[0], B[1], o.yb]];
        for (let i = env.length - 1; i >= 0; i--) pts.push([env[i].x, env[i].y, Math.max(o.yb, env[i].z)]);
        res.walls.push({ pts, k, o: NOUT[k], roof: o.id, rect: ri });
      }
      // kraštinės planui (paspaudžiamos)
      for (let k = 0; k < 4; k++) {
        if (kind[k] !== 'ext' && kind[k] !== 'extNoOv') continue;
        const [A, B] = corners(k, wr);
        const n = NOUT[k], w = Math.max(30, Math.abs(rr[k] - wr[k]));
        const band = [A, B, [B[0] + n[0] * w, B[1] + n[1] * w], [A[0] + n[0] * w, A[1] + n[1] * w]];
        res.edges.push(Object.assign({}, desc[k], { a: A, b: B, o: n, band, mode: mode[k], pitch: pk[k], set: !!cfgs[k], isEnd: isEnd(k), axis, def: defMode(k) }));
      }
      // linijos pagal briaunų kilmę
      const seen = new Set();
      rec.faces.forEach((f) => {
        f.tags.forEach((tag, i) => {
          const a = f.pts[i], b = f.pts[(i + 1) % f.pts.length];
          const flat = Math.abs(a[2] - b[2]) < 1;
          if (tag[0] === 'p') {
            const j = +tag.slice(1), key = Math.min(f.plane, j) + '|' + Math.max(f.plane, j) + '|' + Math.round(a[0] + b[0]) + ',' + Math.round(a[1] + b[1]);
            if (seen.has(key)) return;
            seen.add(key);
            (flat ? res.lines.ridge : res.lines.hip).push({ a, b, rect: ri, roof: o.id });
          } else {
            const k = +tag.slice(1);
            if (kind[k] === 'open' || kind[k] === 'inner') return;
            if (kind[k] === 'abut' || kind[k] === 'wallUp') { res.lines.flash.push({ a, b, rect: ri, roof: o.id, o: [-NOUT[k][0], -NOUT[k][1]] }); return; }
            const zmin = Math.min(...f.pts.map((q) => q[2]));
            if (flat) (Math.abs(a[2] - zmin) < 1 ? res.lines.eave : res.lines.top).push({ a, b, rect: ri, roof: o.id });
            else res.lines.rake.push({ a, b, rect: ri, roof: o.id });
          }
        });
      });
      res.rects.push(rec);
    });
    return res;
  }

  /* ---------- Plokščias stogas ---------- */
  /** Paprasto (be skylių, teigiamo ploto) daugiakampio trianguliacija „ausų“ metodu; null – nepavyko. */
  function earClip(P) {
    const V = P.map((q) => [q[0], q[1]]).filter((q, i, A) => { const n = A[(i + 1) % A.length]; return Math.hypot(n[0] - q[0], n[1] - q[1]) > 0.05; });
    if (V.length < 3) return null;
    const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const inT = (q, a, b, c) => cr(a, b, q) > 1e-7 && cr(b, c, q) > 1e-7 && cr(c, a, q) > 1e-7;
    const out = [];
    let guard = V.length * V.length + 10;
    while (V.length > 3 && guard-- > 0) {
      let cut = -1;
      for (let i = 0; i < V.length; i++) {
        const a = V[(i + V.length - 1) % V.length], b = V[i], c = V[(i + 1) % V.length];
        if (cr(a, b, c) <= 1e-7) continue; // įgaubtas ar tiesus kampas
        if (V.some((q) => q !== a && q !== b && q !== c && inT(q, a, b, c))) continue;
        cut = i; out.push([a, b, c]); break;
      }
      if (cut < 0) { // tik kolinearūs taškai liko – išmetame vieną ir tęsiame
        const k = V.findIndex((b, i) => Math.abs(cr(V[(i + V.length - 1) % V.length], b, V[(i + 1) % V.length])) <= 1e-7);
        if (k < 0) return null;
        cut = k;
      }
      V.splice(cut, 1);
    }
    if (V.length === 3 && Math.abs(cr(V[0], V[1], V[2])) > 1e-7) out.push([V[0], V[1], V[2]]);
    return out.length ? out : null;
  }
  function distSeg(q, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2));
    return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy);
  }
  function flat(p, o) {
    const ext = p.settings.extWall || 40, e2 = ext / 2;
    const slabT = FLAT_T;
    const exc = o.exc || [], ab = o.abut || [];
    const inside = (pt) => o.inc.some((q) => G.inPoly(pt, q)) && !exc.some((q) => G.inPoly(pt, q));
    const isAb = (pt) => ab.some((q) => G.inPoly(pt, q)) || exc.some((q) => G.inPoly(pt, q));
    const ph = o.finish === 'terrace' ? 15 : parapetH(o);
    const res = { slabs: [], parapets: [], rails: [], drains: [], arrows: [], lines: { coping: [], flash: [], eave: [] }, finish: o.finish, ph, top: o.yb + slabT };
    const rects = N.coverRects(o.inc, exc);
    // FABLE-B (kritikas 31 „stogas dengia visą kontūrą“, p.md L1 / R7): planui su įstrižomis sienomis plokščio stogo plokštė – tikslus kontūras
    // (trikampiais), o ne stačiakampių artinys: trikampio namo stogas buvo iš 39 laiptuotų juostų, nupjauto kampo trikampis (~4,5 m²) likdavo be stogo,
    // parapetai – pagal stačiakampį tinklelį. Tik kai nėra iškirpimų (exc) ir terasos aikštelės (deck); kitaip – kaip anksčiau.
    const skewLoops = (() => {
      if (exc.length || o.deck) return null;
      if (!o.inc.some((q) => q.some((a, i) => { const b = q[(i + 1) % q.length]; return Math.abs(b[0] - a[0]) > 0.5 && Math.abs(b[1] - a[1]) > 0.5; }))) return null;
      let loops; try { loops = unionOutline(o.inc); } catch (e) { return null; }
      if (!loops.length || loops.some((L) => polyA(L) <= 0)) return null; // vidinės skylės (atriumas) – senas kelias
      const tris = [];
      for (const L of loops) { const O = offsetLoop(L, (m, nn) => (isAb([m[0] + nn[0] * 20, m[1] + nn[1] * 20]) ? -e2 : e2)), T3 = earClip(O); if (!T3) return null; tris.push(...T3); }
      return { loops, tris };
    })();
    if (skewLoops) skewLoops.tris.forEach((t) => { const c = [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3]; res.slabs.push({ pts: t, z: o.yb + slabT, thick: slabT, rect: [c[0], c[1], c[0], c[1]], poly: true }); });
    else rects.forEach((r) => {
      const [x0, y0, x1, y1] = r;
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      const side = (pt) => (inside(pt) ? 0 : isAb(pt) ? -e2 : e2);
      const ex = [side([x0 - 20, my]), side([mx, y0 - 20]), side([x1 + 20, my]), side([mx, y1 + 20])];
      res.slabs.push({ pts: G.rectPts(x0 - ex[0], y0 - ex[1], x1 - x0 + ex[0] + ex[2], y1 - y0 + ex[1] + ex[3]), z: o.yb + slabT, thick: slabT, rect: r });
    });
    const segs = skewLoops ? [].concat(...skewLoops.loops.map((L) => L.map((a, i) => { const b = L[(i + 1) % L.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nn = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len]; return { a, b, o: nn, L: len, c: isAb([(a[0] + b[0]) / 2 + nn[0] * 20, (a[1] + b[1]) / 2 + nn[1] * 20]) ? 'abut' : 'ext' }; })))
      : outline(o.inc, exc, (pt) => (isAb(pt) ? 'abut' : 'ext'));
    const zTop = o.yb + slabT;
    segs.forEach((s) => {
      if (s.L < 5) return;
      if (s.c === 'abut') {
        const sh = [-s.o[0] * e2, -s.o[1] * e2];
        res.lines.flash.push({ a: [s.a[0] + sh[0], s.a[1] + sh[1], zTop], b: [s.b[0] + sh[0], s.b[1] + sh[1], zTop], o: [-s.o[0], -s.o[1]], roof: o.id });
        return;
      }
      if (ph > 0) {
        res.parapets.push({ a: s.a, b: s.b, o: s.o, z0: o.yb, z1: zTop + ph, t: ext, L: s.L });
        res.lines.coping.push({ a: [s.a[0], s.a[1], zTop + ph], b: [s.b[0], s.b[1], zTop + ph], roof: o.id });
      } else res.lines.eave.push({ a: [s.a[0], s.a[1], zTop], b: [s.b[0], s.b[1], zTop], roof: o.id });
      if (o.finish === 'terrace') res.rails.push({ a: s.a, b: s.b, o: s.o, z0: zTop + ph, z1: zTop + 110, L: s.L });
    });
    // X / Išorė: terasos aikštelė ant žalio / membraninio stogo (o.deck = {x,y,w,h} cm) – apkarpoma iki plokštės, turėklai tik atvirose pusėse
    const dk = o.deck;
    if (dk && o.finish !== 'terrace' && dk.w > 60 && dk.h > 60) {
      const cx = dk.x + dk.w / 2, cy = dk.y + dk.h / 2, sl = res.slabs.find((s) => cx >= s.rect[0] && cx <= s.rect[2] && cy >= s.rect[1] && cy <= s.rect[3]);
      if (sl) {
        const m = e2 + 5, x0 = Math.max(dk.x, sl.rect[0] + m), y0 = Math.max(dk.y, sl.rect[1] + m), x1 = Math.min(dk.x + dk.w, sl.rect[2] - m), y1 = Math.min(dk.y + dk.h, sl.rect[3] - m);
        if (x1 - x0 > 60 && y1 - y0 > 60) {
          const near = (a, b) => segs.some((q) => q.c !== 'abut' && Math.abs(Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1])) > 0 && distSeg([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q.a, q.b) < e2 + 30);
          const edges = [[[x0, y0], [x1, y0], [0, -1]], [[x1, y0], [x1, y1], [1, 0]], [[x1, y1], [x0, y1], [0, 1]], [[x0, y1], [x0, y0], [-1, 0]]];
          res.deck = { mat: dk.mat, rail: dk.rail, color: dk.color, rect: [x0, y0, x1, y1], z: zTop, area: ((x1 - x0) * (y1 - y0)) / 1e4, rails: edges.filter((E) => !near(E[0], E[1])).map((E) => ({ a: E[0], b: E[1], o: E[2], L: Math.hypot(E[1][0] - E[0][0], E[1][1] - E[0][1]) })) };
          res.deck.railLen = res.deck.rails.reduce((a, q) => a + q.L, 0) / 100;
        }
      }
    }
    // įlajos ir nuolydžio kryptis
    const fall = DIR_K[o.fall] != null ? o.fall : 'auto';
    let area = 0;
    rects.forEach((r) => { area += ((r[2] - r[0]) * (r[3] - r[1])) / 1e4; });
    res.area = skewLoops ? skewLoops.loops.reduce((s, L) => s + polyA(L), 0) / 1e4 : area; // įstrižas planas – tikras kontūro plotas
    rects.forEach((r) => {
      const [x0, y0, x1, y1] = r;
      const ar = ((x1 - x0) * (y1 - y0)) / 1e4;
      if (ar < 2.5) return;
      const n = Math.max(1, Math.ceil(ar / 150));
      const inset = e2 + 45;
      if (fall === 'auto') {
        const lx = x1 - x0 >= y1 - y0;
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n;
          res.drains.push(lx ? [x0 + inset + (x1 - x0 - 2 * inset) * t, (y0 + y1) / 2, zTop] : [(x0 + x1) / 2, y0 + inset + (y1 - y0 - 2 * inset) * t, zTop]);
        }
        const c = [(x0 + x1) / 2, (y0 + y1) / 2], h = lx ? (y1 - y0) / 2 : (x1 - x0) / 2, q = Math.min(h * 0.55, 220);
        if (lx) { res.arrows.push({ a: [c[0], y0 + e2 + 30], b: [c[0], y0 + e2 + 30 + q] }, { a: [c[0], y1 - e2 - 30], b: [c[0], y1 - e2 - 30 - q] }); }
        else { res.arrows.push({ a: [x0 + e2 + 30, c[1]], b: [x0 + e2 + 30 + q, c[1]] }, { a: [x1 - e2 - 30, c[1]], b: [x1 - e2 - 30 - q, c[1]] }); }
      } else {
        const k = DIR_K[fall], along = k === 0 || k === 2 ? [y0, y1] : [x0, x1];
        const line = (k === 0 ? x0 : k === 1 ? y0 : k === 2 ? x1 : y1) - SGN[k] * inset;
        for (let i = 0; i < n; i++) {
          const v = along[0] + inset + (along[1] - along[0] - 2 * inset) * ((i + 0.5) / n);
          res.drains.push(k === 0 || k === 2 ? [line, v, zTop] : [v, line, zTop]);
        }
        const opp = (k === 0 ? x1 : k === 1 ? y1 : k === 2 ? x0 : y0) + SGN[k] * (e2 + 40);
        const mid = (along[0] + along[1]) / 2, len = Math.abs(line - opp), q = Math.min(len * 0.6, 400);
        const from = opp, to = opp - SGN[k] * -q;
        res.arrows.push(k === 0 || k === 2 ? { a: [from, mid], b: [to, mid] } : { a: [mid, from], b: [mid, to] });
      }
    });
    res.fall = fall;
    return res;
  }

  /* ---------- Modelis ---------- */
  const cache = new WeakMap();
  function sig(p) {
    const R = p.roof || {};
    return [p._rev || 0, R.type, R.pitch, R.overhang, R.parapet, R.fall, R.exposed, JSON.stringify(R.edges || []), JSON.stringify(p.roofs || [])].join('|');
  }
  function mainHandled(p) {
    const t = (p.roof || {}).type;
    const def = N.ROOF_TYPES[t] || {};
    return !!(MODEL_TYPES[t] || def.flat);
  }
  function model(p) {
    const s = sig(p);
    const c = cache.get(p);
    if (c && c.s === s) return c.m;
    let m;
    try { m = buildModel(p); } catch (e) { console.error('roofgeo', e); m = { roofs: [], main: null }; }
    try { m.exposed = exposedRecs(p); } catch (e) { console.error('roofgeo exposed', e); m.exposed = []; }
    cache.set(p, { s, m });
    return m;
  }
  function buildModel(p) {
    const roofs = [];
    if (!p.rooms.some((r) => !N.isOutdoor(r) && r.level >= 0)) return { roofs, main: null };
    const top = N.topLevel(p);
    const R = p.roof || {};
    const type = N.ROOF_TYPES[R.type] ? R.type : 'gable';
    const def = N.ROOF_TYPES[type];
    const P = parts(p);
    const mainInc = freePolys(p, top);
    const e2 = (p.settings.extWall || 40) / 2;
    const partTop = [];
    P.forEach((q) => { if (q.level === top) q.rooms.forEach((r) => partTop.push(r.pts)); });
    let main = null;
    if (mainInc.length) {
      main = { id: 'main', level: top, type, R, yb: mainBase(p, top), legacy: !mainHandled(p), cover: R.cover };
      if (MODEL_TYPES[type]) {
        const pitch = effPitch(R); // T63: tos pačios ribos kaip slankiklyje ir sąmatoje (PITCH_RANGE)
        const ov = type === 'barn' ? 5 : Math.max(0, +R.overhang || 0); // T46: tas pats karnizas – geometrijai ir konstrukcijai (structure)
        Object.assign(main, { pitched: true, basePitch: pitch, ov }, pitched(p, { id: 'main', inc: mainInc, exc: [], abut: partTop, abutMode: 'noov', yb: main.yb, type, pitch, ov, thick: type === 'barn' ? 10 : 0, shedLow: type === 'shed' && DIR_K[R.dir] != null ? DIR_K[R.dir] : null, ovRake: type === 'barn' || R.ovRake == null || !isFinite(+R.ovRake) ? undefined : Math.max(0, +R.ovRake), edges: R.edges, ridge: R.ridge }));
        main.approx = approxPlan(mainInc, partTop, e2 + ov, e2);
      } else if (def.flat) {
        Object.assign(main, { flat: true }, flat(p, { id: 'main', inc: mainInc, exc: [], abut: partTop, yb: main.yb, finish: type === 'green' ? 'green' : type === 'terrace' ? 'terrace' : 'membrane', parapet: R.parapet, fall: R.fall, deck: R.deck }));
        main.approx = approxPlan(mainInc, partTop, 0, 0);
      } else if (def.pitched) {
        // legacy (drugelis, mansarda): sąmata skaičiuoja pagal stačiakampius – įstrižam kontūrui plotas plane iš daugiakampio
        main.approx = approxPlan(mainInc, partTop, e2 + Math.max(0, +R.overhang || 0), e2);
        // matuokliui / skydeliui: senojo (laužtinio / drugelio) stogo šlaitų nuolydžiai ir kraigai (modelio šlaitų `faces` šiems tipams nėra)
        try { const LG = legacyFaces(p); if (LG) main.legacyInfo = { type: LG.type, pitches: [...new Set(LG.faces.map((f) => Math.round(f.pitch)))].sort((a, b) => b - a), low: Math.max(...LG.faces.map((f) => f.pitch)), up: Math.min(...LG.faces.map((f) => f.pitch)), ridges: LG.ridges.map((k) => ({ a: k.a.slice(), b: k.b.slice() })), faces: LG.faces.length }; } catch (e) { /* neprivaloma */ }
      }
      roofs.push(main);
    }
    const mainPitched = !!(main && (main.pitched || (main.legacy && def.pitched)));
    P.forEach((q, qi) => {
      const R2 = q.R, li = q.level;
      const inc = q.rooms.map((r) => r.pts);
      const upper = li < top ? N.levelPolys(p, li + 1) : [];
      const others = [];
      P.forEach((o2, j) => { if (j !== qi && o2.level === li) o2.rooms.forEach((r) => others.push(r.pts)); });
      const abut = li < top ? upper.concat(freePolys(p, li)) : mainInc;
      const t2 = PART_TYPES[PART_ALIAS[R2.type] || R2.type] ? (PART_ALIAS[R2.type] || R2.type) : 'flat';
      const rec = { id: R2.id || 'part' + qi, level: li, type: t2, R: R2, part: true, yb: topZ(p, li) + (isFinite(+R2.raise) ? +R2.raise : 0), rooms: q.rooms.map((r) => r.id), cover: R2.cover || R.cover };
      if (t2 === 'flat') {
        Object.assign(rec, { flat: true }, flat(p, { id: rec.id, inc, exc: upper, abut: abut.concat(others), yb: rec.yb, finish: FINISHES[R2.finish] ? R2.finish : 'membrane', parapet: R2.parapet, fall: R2.fall, deck: R2.deck }));
        rec.approx = approxPlan(inc, abut.concat(others), 0, 0);
      } else {
        const pitch = effPitch(R2, true); // T63: atskiram stogui – tos pačios tipo ribos (vienšlaitis ≤ 22°)
        const shedLow = t2 === 'shed' && DIR_K[R2.dir] != null ? DIR_K[R2.dir] : null;
        const ov = t2 === 'barn' ? 5 : Math.max(0, R2.overhang != null ? +R2.overhang : 30);
        const build = (pc) => pitched(p, { id: rec.id, inc, exc: upper, abut: li < top ? upper : mainInc.concat(others), abutMode: li < top || !mainPitched ? 'wall' : 'extend', yb: rec.yb, type: t2, pitch: pc, ov, thick: t2 === 'barn' ? 10 : 0, ovRake: t2 === 'barn' || R2.ovRake == null || !isFinite(+R2.ovRake) ? undefined : Math.max(0, +R2.ovRake), mans: t2 === 'mansard' ? R2.mansard : null, edges: R2.edges, shedLow, ridge: R2.ridge });
        const zTop = (r0) => Math.max(rec.yb, ...(r0.faces || []).flatMap((f) => f.pts.map((q) => q[2])));
        let res = build(pitch), pc = pitch;
        // X (kritikas 31): dalies stogo kraigas – ne aukščiau pagrindinio (−25 cm; priestato šlaitas „neiškyla kaip sparnas“) ir pagal vartotojo „kraigas žemesnis“ (R2.ridgeDrop, cm)
        const mainTopZ = li === top && mainPitched && main && main.faces && main.faces.length ? Math.max(...main.faces.flatMap((f) => f.pts.map((q) => q[2]))) : null, drop = Math.max(0, +R2.ridgeDrop || 0);
        for (let it = 0; it < (t2 === 'mansard' ? 0 : 3); it++) {
          const z0 = zTop(res); let want = z0 - (it === 0 ? drop : 0);
          // Aruodo 19: piramidė (bokštelis, aštuonkampis) gali iškilti virš pagrindinio stogo – vartotojo nuolydis nelėkštinamas
          if (mainTopZ != null && R2.type !== 'pyramid') want = Math.min(want, mainTopZ - 25);
          if (!(want < z0 - 1.5 && want > rec.yb + 20)) break;
          pc = Math.max(5, Math.atan(Math.tan(pc * DEG) * (want - rec.yb) / (z0 - rec.yb)) / DEG);
          res = build(pc);
          if (pc <= 5) break;
        }
        Object.assign(rec, { pitched: true, basePitch: pitch, ov }, res);
        if (pc < pitch - 0.05) rec.ridgeAdjusted = { from: pitch, to: +pc.toFixed(1), drop: drop || undefined };
        rec.approx = approxPlan(inc, li < top ? upper : mainInc.concat(others), e2 + ov, 0);
      }
      rec.area0 = inc.reduce((s2, pp) => s2 + G.absArea(pp), 0) / 1e4;
      roofs.push(rec);
    });
    finishModel(roofs);
    return { roofs, main, top };
  }

  /* ---------- V2-E9: atviros žemesnių aukštų dalys – stogų įrašai ----------
     Žemesnio aukšto dalis, virš kurios nėra aukštesnio aukšto (pvz., garažas prie dviaukščio namo), dengiama plokščiu stogu
     arba terasa (p.roof.exposed); rūsio dalis – lauko danga. Vienas šaltinis 3D (c-roof.js buildExposed), sąmatai
     (core/takeoff.js: STO-04 / STO-06) ir stogo dengimo patikrai (covers). Įrašas: { id: 'exp<aukštas>', level, exposed, flat,
     ground (rūsys), finish, z (cm, perdangos viršus), slab, rects: [{ r: [x0,y0,x1,y1] (ašimis), pts (praplėsta ties išorinėmis
     sienomis), edges: [{ a, b, u, nn, out }] (parapetams / turėklams) }], area (m², ašimis), per (m) }. */
  function exposedRecs(p) {
    const out = [];
    if (!p.rooms.some((r) => !N.isOutdoor(r))) return out;
    const top = N.topLevel(p);
    const ext = p.settings.extWall;
    const terr = !!(p.roof && p.roof.exposed === 'terrace');
    const ids = p.levels.map((l) => l.idx).sort((a, b) => a - b);
    for (const L of ids) {
      if (L >= top) continue;
      const polysAll = N.levelPolys(p, L);
      const polysL = freePolys(p, L);
      if (!polysL.length) continue;
      const polysU = N.levelPolys(p, L + 1);
      if (!polysU.length) continue;
      const rects = N.coverRects(polysL, polysU);
      if (!rects.length) continue;
      const inL = (pt) => polysAll.some((q) => G.inPoly(pt, q));
      const ground = L < 0;
      const rec = { id: 'exp' + L, level: L, exposed: true, flat: true, ground, terrace: terr && !ground, finish: ground ? 'paving' : terr ? 'terrace' : 'membrane', z: N.levelZ(p, L + 1), slab: LV(p, L).slab || 30, rects: [], area: 0, per: 0 };
      for (const r of rects) {
        const P = G.rectPts(r[0], r[1], r[2] - r[0], r[3] - r[1]);
        const ex = [0, 0, 0, 0]; // x0, y0, x1, y1 – praplėtimas ties išorinėmis kraštinėmis
        const mx = (r[0] + r[2]) / 2, my = (r[1] + r[3]) / 2;
        if (!inL([r[0] - 20, my])) ex[0] = ext / 2;
        if (!inL([mx, r[1] - 20])) ex[1] = ext / 2;
        if (!inL([r[2] + 20, my])) ex[2] = ext / 2;
        if (!inL([mx, r[3] + 20])) ex[3] = ext / 2;
        const pts = G.rectPts(r[0] - ex[0], r[1] - ex[1], r[2] - r[0] + ex[0] + ex[2], r[3] - r[1] + ex[1] + ex[3]);
        const edges = [];
        if (!ground) for (let i = 0; i < 4; i++) {
          const a = P[i], b = P[(i + 1) % 4];
          const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          const Lw = G.dist(a, b), u = [(b[0] - a[0]) / Lw, (b[1] - a[1]) / Lw], nn = [-u[1], u[0]];
          const o = !inL([m[0] + nn[0] * 25, m[1] + nn[1] * 25]) ? 1 : !inL([m[0] - nn[0] * 25, m[1] - nn[1] * 25]) ? -1 : 0;
          if (!o) continue;
          if (polysU.some((q) => G.inPoly([m[0] - nn[0] * o * 25, m[1] - nn[1] * o * 25], q))) continue;
          edges.push({ a, b, L: Lw, u, nn, out: o });
        }
        const w = (r[2] - r[0]) / 100, d = (r[3] - r[1]) / 100;
        rec.area += w * d; rec.per += 2 * (w + d);
        // TK-109 (TIKSLUMAS): kiekiams – išoriniais matmenimis: kraštinė prie lauko +t/2 (ex), prie aukštesnio aukšto sienos −t/2 (iki jos išorinio paviršiaus)
        const up = (q) => polysU.some((P) => G.inPoly(q, P)), hw = ext / 2;
        const sx0 = ex[0] || (up([r[0] - 5, my]) ? -hw : 0), sy0 = ex[1] || (up([mx, r[1] - 5]) ? -hw : 0);
        const sx1 = ex[2] || (up([r[2] + 5, my]) ? -hw : 0), sy1 = ex[3] || (up([mx, r[3] + 5]) ? -hw : 0);
        rec.areaOut = (rec.areaOut || 0) + (Math.max(0, r[2] - r[0] + sx0 + sx1) * Math.max(0, r[3] - r[1] + sy0 + sy1)) / 1e4;
        rec.rects.push({ r, pts, edges });
      }
      out.push(rec);
    }
    return out;
  }
  /** Kraigo kryptis (kritikas 31): R.ridge = 'auto' (numatyta – išilgai ilgesnės kraštinės) | 'along' (išilgai ilgesnės) | 'across' (skersai – pasukta 90°; frontonų pusė pasikeičia).
      rect = [x0, y0, x1, y1]; auto – automatiškai parinkta kryptis ('x' | 'y'); grąžina 'x' (kraigas lygiagretus X ašiai) arba 'y'. */
  function ridgeAxis(ov, rect, auto) {
    if (ov !== 'along' && ov !== 'across') return auto;
    const longX = rect[2] - rect[0] >= rect[3] - rect[1];
    return (ov === 'along') === longX ? 'x' : 'y';
  }
  /** Stogo dengimo kokybė pagal pastato kontūrą (viršutinio aukšto patalpos): { covered (dalis kontūro, kurią dengia šlaitai), overshoot (šlaitų plotas už kontūro + iškyšos / šlaitų plotas), skew (yra ne 90° sienų) }.
      P (apsaugos.js enforceRoof) gali palikti šlaitinį stogą, kai covered ≥ 0,97 ir overshoot ≤ 0,12 (kritikas 31). Mėginiai kas 25 cm. */
  function coverage(p) {
    const top = N.topLevel(p), polys = N.levelPolys(p, top).filter((q) => q.length >= 3), out = { covered: 1, overshoot: 0, skew: false, samples: 0 };
    if (!polys.length) return out;
    const m = model(p), faces = []; m.roofs.forEach((r) => (r.faces || []).forEach((f) => { if (f.P2) faces.push(f.P2); })); (m.roofs || []).forEach((r) => (r.slabs || []).forEach((s) => faces.push(s.pts.map((q) => [q[0], q[1]]))));
    out.skew = polys.some((P) => P.some((a, k) => { const b = P[(k + 1) % P.length], dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]); return dx > 2 && dy > 2; }));
    const all = [].concat(...polys), bx0 = Math.min(...all.map((q) => q[0])) - 150, bx1 = Math.max(...all.map((q) => q[0])) + 150, by0 = Math.min(...all.map((q) => q[1])) - 150, by1 = Math.max(...all.map((q) => q[1])) + 150, ov = (+((p.roof || {}).overhang) || 0) + (p.settings.extWall || 40) / 2 + 5;
    const near = (x, y) => polys.some((P) => G.inPoly([x, y], P) || P.some((a, k) => G.proj(a, P[(k + 1) % P.length], [x, y]).d <= ov));
    let inN = 0, inCov = 0, covN = 0, covOut = 0;
    for (let x = bx0 + 7; x < bx1; x += 25) for (let y = by0 + 7; y < by1; y += 25) {
      const inside = polys.some((P) => G.inPoly([x, y], P)), covered = faces.some((P) => G.inPoly([x, y], P));
      if (inside) { inN++; if (covered) inCov++; }
      if (covered) { covN++; if (!near(x, y)) covOut++; }
    }
    out.samples = inN; out.covered = inN ? inCov / inN : 1; out.overshoot = covN ? covOut / covN : 0;
    return out;
  }
  const exposed = (p, li) => (model(p).exposed || []).filter((e) => li == null || e.level === li);
  /** Ar plano taškas pt (cm) uždengtas stogu: šlaitai, plokšti stogai ir atviros žemesnių aukštų dalys (riba – 1 cm paklaida).
   *  li – tik to aukšto dalys (atviroms dalims) / stogai, kurių level ≤ li; be li – bet kuris. */
  function covers(p, pt, li) {
    const m = model(p);
    const near = (P) => { if (P.length < 3) return false; if (G.inPoly(pt, P)) return true; for (let i = 0; i < P.length; i++) if (G.proj(P[i], P[(i + 1) % P.length], pt).d < 1 && G.proj(P[i], P[(i + 1) % P.length], pt).t >= -0.001 && G.proj(P[i], P[(i + 1) % P.length], pt).t <= 1.001) return true; return false; };
    const P2 = (pts) => pts.map((q) => [q[0], q[1]]);
    for (const r of m.roofs) {
      if (li != null && r.level != null && r.level < li) continue;
      if ((r.faces || []).some((f) => near(P2(f.pts))) || (r.slabs || []).some((s) => near(P2(s.pts)))) return true;
      // senieji tipai (mansarda, drugelis) – 3D piešia c-roof.js tiesiai pagal tipą virš viršutinio aukšto kontūro (be modelio paviršių)
      if (r.legacy && r.id === 'main' && mainPolys(p).some((P) => near(P) || P.some((q, i) => G.proj(q, P[(i + 1) % P.length], pt).d <= (p.settings.extWall || 40) / 2 && G.proj(q, P[(i + 1) % P.length], pt).t >= 0 && G.proj(q, P[(i + 1) % P.length], pt).t <= 1))) return true;
    }
    return (m.exposed || []).some((e) => (li == null || e.level === li) && !e.ground && e.rects.some((x) => near(x.pts)));
  }

  /** Sujungia vienoje tiesėje (±1,5 cm, tas pats aukštis) esančius persidengiančius ar besiliečiančius (≤ 3 cm) atkarpų segmentus. */
  function mergeCollinear(list) {
    const L2 = list.map((l) => Object.assign({}, l, { a: l.a.slice(), b: l.b.slice() }));
    let changed = true;
    while (changed) {
      changed = false;
      outer: for (let i = 0; i < L2.length; i++) for (let j = i + 1; j < L2.length; j++) {
        const A = L2[i], B = L2[j], dx = A.b[0] - A.a[0], dy = A.b[1] - A.a[1], len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const ux = dx / len, uy = dy / len, dist = (P) => Math.abs((P[0] - A.a[0]) * -uy + (P[1] - A.a[1]) * ux);
        if (dist(B.a) > 1.5 || dist(B.b) > 1.5 || Math.abs(B.a[2] - A.a[2]) > 1.5 || Math.abs(B.b[2] - A.a[2]) > 1.5 || Math.abs(A.b[2] - A.a[2]) > 1.5) continue;
        const t = (P) => (P[0] - A.a[0]) * ux + (P[1] - A.a[1]) * uy, ta = [0, len], tb = [t(B.a), t(B.b)].sort((x, y) => x - y);
        if (tb[0] > ta[1] + 3 || tb[1] < ta[0] - 3) continue;
        const lo = Math.min(ta[0], tb[0]), hi = Math.max(ta[1], tb[1]);
        A.a = [A.a[0] + ux * lo, A.a[1] + uy * lo, A.a[2]]; A.b = [A.a[0] - ux * lo + ux * hi, A.a[1] - uy * lo + uy * hi, A.b[2]];
        L2.splice(j, 1); changed = true; break outer;
      }
    }
    return L2;
  }
  /** Slėniai tarp skirtingų stačiakampių / stogų, matomumas, plotai. */
  function finishModel(roofs) {
    const F = [];
    roofs.forEach((rf) => (rf.faces || []).forEach((f) => { f.P2 = f.pts.map((q) => [q[0], q[1]]); F.push(f); }));
    // g dengia tašką q (aukštis z), jei jis aukščiau ir q yra g stogo sienų stačiakampyje (t. y. g stogo tūrio viduje)
    const hides = (g, q, z) => q[0] > g.wr[0] + 3 && q[0] < g.wr[2] - 3 && q[1] > g.wr[1] + 3 && q[1] < g.wr[3] - 3 && inConvex(g.P2, q) && Z(g.pl, q) > z + 2;
    // slėniai
    const valleys = [];
    for (let i = 0; i < F.length; i++)
      for (let j = i + 1; j < F.length; j++) {
        const A = F[i], B = F[j];
        if (A.roof === B.roof && A.rect === B.rect) continue;
        const da = A.pl.a - B.pl.a, db = A.pl.b - B.pl.b, dc = A.pl.c - B.pl.c;
        const nn = Math.hypot(da, db);
        if (nn < 1e-5) continue;
        const dir = [-db / nn, da / nn], q0 = [(-dc * da) / (nn * nn), (-dc * db) / (nn * nn)];
        let t0 = -1e6, t1 = 1e6;
        for (const P of [A.P2, B.P2]) {
          const ar = polyA(P) > 0 ? 1 : -1;
          for (let k = 0; k < P.length && t0 < t1; k++) {
            const a = P[k], b = P[(k + 1) % P.length];
            const ni = [-(b[1] - a[1]) * ar, (b[0] - a[0]) * ar]; // vidinė normalė
            const num = ni[0] * (q0[0] - a[0]) + ni[1] * (q0[1] - a[1]), den = ni[0] * dir[0] + ni[1] * dir[1];
            if (Math.abs(den) < 1e-12) { if (num < -1e-6) t1 = -1e9; continue; }
            const t = -num / den;
            if (den > 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
          }
        }
        if (t1 - t0 < 5) continue;
        const a2 = [q0[0] + dir[0] * t0, q0[1] + dir[1] * t0], b2 = [q0[0] + dir[0] * t1, q0[1] + dir[1] * t1];
        const a = [a2[0], a2[1], Z(A.pl, a2)], b = [b2[0], b2[1], Z(A.pl, b2)];
        valleys.push({ a, b, roof: A.roof, rect: A.rect, roofB: B.roof, rectB: B.rect, fa: A, fb: B });
      }
    // matomos atkarpų dalys
    const visRuns = (L, own) => {
      const n = Math.max(2, Math.ceil(len3(L.a, L.b) / 20));
      const out = [];
      let s = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n, q = [L.a[0] + (L.b[0] - L.a[0]) * t, L.a[1] + (L.b[1] - L.a[1]) * t], z = L.a[2] + (L.b[2] - L.a[2]) * t;
        const vis = !F.some((g) => !own(g) && hides(g, q, z));
        if (vis && s == null) s = t;
        if ((!vis || i === n) && s != null) {
          const e = vis ? t : (i - 1) / n;
          if (e - s > 1e-3) out.push(Object.assign({}, L, { a: lerp3(L.a, L.b, s), b: lerp3(L.a, L.b, e) }));
          s = null;
        }
      }
      return out;
    };
    roofs.forEach((rf) => {
      if (!rf.lines) return;
      Object.keys(rf.lines).forEach((k) => {
        if (k === 'coping' || k === 'flash' && rf.flat) return;
        rf.lines[k] = rf.lines[k].flatMap((L) => visRuns(L, (g) => g.roof === L.roof && g.rect === L.rect));
        if (k === 'ridge') rf.lines[k] = mergeCollinear(rf.lines[k]); // X: persidengiančių stačiakampių kraigai – vienas kraigas (kiekiai nebesidubliuoja, vienas ilgas kraigas)
      });
      rf.lines.valley = [];
    });
    valleys.forEach((V) => {
      visRuns(V, (g) => g === V.fa || g === V.fb).forEach((L) => {
        const rf = roofs.find((r) => r.id === V.roof);
        if (rf && rf.lines) rf.lines.valley.push(L);
      });
    });
    // T72: matomi šlaitų plotai – analitiškai (buvo rastras 10 cm: 10,01 × 10,01 m dvišlaitis su 50 cm karnizu – 129,96 vietoj 130,19 m²).
    // Šlaitas f plane – iškilas daugiakampis; jį dengianti kito šlaito g dalis (ta pati sąlyga kaip hides) – irgi iškila:
    // f ∩ g ∩ (g sienų stačiakampis, 3 cm į vidų) ∩ {Z_g − Z_f > 2 cm}. Matomas plotas = |f| − |∪ dengiamų dalių|.
    // Sutampančios plokštumos (pvz. L formos namo du stačiakampiai su tuo pačiu vakariniu šlaitu) – tas pats paviršius:
    // persidengimas skaičiuojamas vieną kartą (anksčiau abu matomi – L 12×6 + 6×6 m keturšlaitis +9,2 m² plane).
    // Kito stačiakampio šlaitas dengia, kai yra aukščiau (be 2 cm leistinos paklaidos, kad slėnio juosta nebūtų skaičiuojama dukart);
    // to paties stogo – visur (vienas stogo paviršius), kito stogo – tik jo sienų stačiakampyje (kaip structure()).
    F.forEach((f, i) => { f._fi = i; });
    F.forEach((f) => {
      const bb = bbox2(f.P2);
      const H = [];
      for (const g of F) {
        if (g === f || (g.roof === f.roof && g.rect === f.rect)) continue;
        const gb = g._bb || (g._bb = bbox2(g.P2));
        if (gb[0] >= bb[2] || gb[2] <= bb[0] || gb[1] >= bb[3] || gb[3] <= bb[1]) continue;
        let P = clipConvexPoly(f.P2, g.P2);
        if (coplanar(f, g)) { if (g._fi > f._fi) continue; }
        else {
          if (g.roof !== f.roof) { // kito stogo karnizo apačioje esantis žemesnis stogas lieka matomas (kaip structure)
            P = clipHalf(P, (q) => g.wr[0] + 3 - q[0]); P = clipHalf(P, (q) => q[0] - (g.wr[2] - 3));
            P = clipHalf(P, (q) => g.wr[1] + 3 - q[1]); P = clipHalf(P, (q) => q[1] - (g.wr[3] - 3));
          }
          P = clipHalf(P, (q) => f.pl.a * q[0] + f.pl.b * q[1] + f.pl.c - (g.pl.a * q[0] + g.pl.b * q[1] + g.pl.c));
        }
        if (P.length >= 3 && Math.abs(polyA(P)) > 1e-6) H.push(P);
      }
      f.vis = Math.max(0, Math.abs(polyA(f.P2)) - unionArea(H));
    });
    roofs.forEach((rf) => {
      const sumL = (k) => ((rf.lines && rf.lines[k]) || []).reduce((s, L) => s + len3(L.a, L.b), 0) / 100;
      const q = { ridge: sumL('ridge'), hip: sumL('hip'), valley: sumL('valley'), eave: sumL('eave'), rake: sumL('rake'), top: sumL('top'), flash: sumL('flash'), coping: sumL('coping') };
      if (rf.pitched) {
        q.area = (rf.faces || []).reduce((s, f) => s + f.vis / Math.cos(f.pitch * DEG), 0) / 1e4;
        q.plan = (rf.faces || []).reduce((s, f) => s + f.vis, 0) / 1e4;
        q.gable = (rf.walls || []).reduce((s, w) => s + wallArea(w.pts), 0) / 1e4;
      } else if (rf.flat) {
        q.plan = rf.area || 0;
        q.area = q.plan;
        q.drains = (rf.drains || []).length;
        q.gable = 0;
      }
      // T61: įstrižas kontūras – stačiakampių modelis jo nepadengia; plotas ir kraštų ilgiai iš daugiakampio, kiekiai žymimi „apytiksliai“
      const A = rf.approx;
      if (A && (rf.pitched || rf.flat)) {
        if (rf.pitched) {
          q.areaFaces = q.area; // modelio (stačiakampių) šlaitų plotas – structure() perskaičiuoja gegnes pagal tikrą plotą
          q.plan = A.plan;
          q.area = A.plan / Math.cos((rf.basePitch || 35) * DEG); // visi šlaitai vieno nuolydžio: plotas = plotas plane / cos α
          q.eave = A.perOffExt * (rf.type === 'hip' ? 1 : 0.5); // prielaida: keturšlaitis – karnizai visu perimetru, kiti – pusė perimetro
        } else {
          q.plan = q.area = A.axis; // plokščias – pagal sienų ašis, kaip stačiakampiams
          if (rf.ph > 0) q.coping = A.perExt; else q.eave = A.perExt;
          q.drains = A.axis >= 2.5 ? Math.max(1, Math.ceil(A.axis / 150)) : 0;
        }
        q.approx = true;
      }
      rf.q = q;
    });
  }
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function wallArea(P) {
    // vertikalus daugiakampis: plotas plokštumoje (s išilgai, z)
    const a = P[0], b = P[1];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return Math.abs(polyA(P.map((q) => [(q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1], q[2]])));
  }

  /** Pagrindinio stogo kraštinės (planui): visų modelio stogų kraštinės. */
  const edges = (p) => model(p).roofs.flatMap((r) => r.edges || []);
  function findEdge(p, sel) {
    const list = edges(p).filter((e) => e.roof === sel.roof);
    let best = null, bd = 1e9;
    for (const e of list) {
      if (e.dir !== sel.dir) continue;
      const da = Math.abs(e.at - sel.at);
      if (da > 100 || sel.m < e.s0 - 50 || sel.m > e.s1 + 50) continue;
      if (da < bd) { bd = da; best = e; }
    }
    return best;
  }
  const roofObj = (p, id) => (id === 'main' ? p.roof : (p.roofs || []).find((r) => r.id === id));

  /** Kiekiai sąmatai: { main, parts:[...], all } (m, m², vnt). */
  function quantities(p) {
    const m = model(p);
    const out = { main: null, parts: [] };
    m.roofs.forEach((r) => {
      if (!r.q) return;
      const q = Object.assign({ id: r.id, type: r.type, flat: !!r.flat, pitched: !!r.pitched, finish: r.finish, level: r.level, legacy: !!r.legacy, R: r.R, parapetH: r.ph }, r.q);
      if (r.id === 'main') { if (!r.legacy) out.main = q; } else out.parts.push(q);
    });
    if (m.main && m.main.legacy && m.main.approx) out.legacyApprox = Object.assign({}, m.main.approx); // T61: drugelis / mansarda virš įstrižo kontūro
    return out;
  }
  /* ---------- CED-11: stogo konstrukcija ir kiekiai ----------
     Gegnės – šlaito kryptimi, žingsnis p.roof.rafterStep (60–90 cm, numatyta 80), skaičiuojamos kiekvienam šlaitui
     tik matomoje (ne kito stogo uždengtoje) dalyje. Skerspjūvis – iš lentelės pagal horizontalų tarpatramį
     (be karnizo), perskaičiuotą 80 cm žingsniui: L80 = L·√(žingsnis/80). Briaunos ir slėniai – atskiri elementai. */
  const RAFTER_TABLE = [[300, 50, 150], [400, 50, 175], [480, 50, 200], [560, 63, 200], [640, 75, 225], [Infinity, 75, 250]];
  const RAFTER_STEPS = [60, 70, 80, 90];
  const rafterStep = (p) => (RAFTER_STEPS.includes(+(p.roof || {}).rafterStep) ? +p.roof.rafterStep : 80);
  const secName = (b, h) => b + '×' + h;
  function rafterSec(span, step) {
    const L80 = span * Math.sqrt(step / 80);
    const row = RAFTER_TABLE.find((r) => L80 <= r[0]);
    return { b: row[1], h: row[2], name: secName(row[1], row[2]), L80, support: L80 > 640 };
  }
  const COVER_KIND = (id) => { const pr = (N.MAT[id] || {}).price; return pr === 'STD-01' || pr === 'STD-02' ? 'tile' : pr === 'STD-05' ? 'bitumen' : 'sheet'; };
  const bbox2 = (P) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; P.forEach((q) => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }); return [x0, y0, x1, y1]; };
  /** T64: drugelio ir mansardinio stogo šlaitai konstrukcijai (gegnėms, lotoms, plėvelei) – ta pati geometrija kaip sąmatos stogo plotas
      (core/takeoff.js): kiekvienas stogo stačiakampis praplečiamas ext/2 + karnizas visomis kryptimis.
      Mansarda: apatiniai šlaitai 72° iki lūžio aukščio h1 (≤ 1,7 m arba pastogės nustatymas), įlaida ins = h1 / tg 72°; viršuje – 18° keturšlaitis
      (kraigas ilgesnės kraštinės kryptimi). Drugelis: du vienšlaičiai (nuolydis effPitch), slėnis per vidurį ilgesnės kraštinės kryptimi.
      Grąžina { type, faces:[{P2, dir, pitch, uid, roof, rect}], lines:{hip, valley}, area m² } arba null. */
  function legacyFaces(p) {
    const R = p.roof || {}, type = R.type;
    if (type !== 'mansard' && type !== 'butterfly') return null;
    const ext = p.settings.extWall || 40, grow = ext / 2 + (+R.overhang || 0);
    const rects = N.coverRects(mainPolys(p));
    const MS = R.mansard || {}, LOW = Math.max(55, Math.min(82, +MS.low || 72)), UPP = Math.max(8, Math.min(40, +MS.up || 18)); // mansarda: apatinis / viršutinis nuolydis (p.roof.mansard = {low, up, h1 (m)})
    const T72 = Math.tan(LOW * DEG), out = { type, faces: [], lines: { hip: [], valley: [] }, ridges: [], area: 0 };
    const top = N.topLevel(p), z0 = mainBase(p, top);
    const face = (P2, dir, pitch, ri, k) => { out.faces.push({ P2, dir, pitch, uid: 'main:L' + ri + ':' + k, roof: 'main', rect: 'L' + ri }); out.area += Math.abs(polyA(P2)) / Math.cos(pitch * DEG) / 1e4; };
    rects.forEach((r, ri) => {
      const X0 = r[0] - grow, Y0 = r[1] - grow, X1 = r[2] + grow, Y1 = r[3] + grow, w = X1 - X0, d = Y1 - Y0;
      let x0 = X0, y0 = Y0, x1 = X1, y1 = Y1, zb = z0;
      if (type === 'mansard') {
        const h1 = (+MS.h1 > 0 ? +MS.h1 : ((N.Attic && N.Attic.info(p) && N.Attic.mansardH1(p, Math.min(r[2] - r[0], r[3] - r[1]) + ext)) || Math.min(1.7, (Math.min(w, d) / 200) * T72 * 0.6))) * 100;
        const i = h1 / T72;
        x0 = X0 + i; y0 = Y0 + i; x1 = X1 - i; y1 = Y1 - i; zb = z0 + h1;
        face([[X0, Y0], [X1, Y0], [x1, y0], [x0, y0]], [0, -1], LOW, ri, 'n');
        face([[X1, Y1], [X0, Y1], [x0, y1], [x1, y1]], [0, 1], LOW, ri, 's');
        face([[X0, Y1], [X0, Y0], [x0, y0], [x0, y1]], [-1, 0], LOW, ri, 'w');
        face([[X1, Y0], [X1, Y1], [x1, y1], [x1, y0]], [1, 0], LOW, ri, 'e');
        [[X0, Y0, x0, y0], [X1, Y0, x1, y0], [X1, Y1, x1, y1], [X0, Y1, x0, y1]].forEach((c) => out.lines.hip.push({ a: [c[0], c[1], z0], b: [c[2], c[3], z0 + h1] }));
        // viršutinis 18° keturšlaitis
        const t18 = Math.tan(UPP * DEG), lx = ridgeAxis(R.ridge, [x0, y0, x1, y1], x1 - x0 >= y1 - y0 ? 'x' : 'y') === 'x', b2 = (lx ? y1 - y0 : x1 - x0) / 2, zr = zb + b2 * t18;
        if (lx) {
          const ym = (y0 + y1) / 2, ra = x0 + b2, rb = x1 - b2;
          face([[x0, y0], [x1, y0], [rb, ym], [ra, ym]], [0, -1], UPP, ri, 'un');
          face([[x1, y1], [x0, y1], [ra, ym], [rb, ym]], [0, 1], UPP, ri, 'us');
          face([[x0, y1], [x0, y0], [ra, ym]], [-1, 0], UPP, ri, 'uw');
          face([[x1, y0], [x1, y1], [rb, ym]], [1, 0], UPP, ri, 'ue');
          [[x0, y0, ra], [x0, y1, ra], [x1, y0, rb], [x1, y1, rb]].forEach((c) => out.lines.hip.push({ a: [c[0], c[1], zb], b: [c[2], ym, zr] }));
          out.ridges.push({ a: [ra, ym, zr], b: [rb, ym, zr] });
        } else {
          const xm = (x0 + x1) / 2, ra = y0 + b2, rb = y1 - b2;
          face([[x0, y1], [x0, y0], [xm, ra], [xm, rb]], [-1, 0], 18, ri, 'uw');
          face([[x1, y0], [x1, y1], [xm, rb], [xm, ra]], [1, 0], 18, ri, 'ue');
          face([[x0, y0], [x1, y0], [xm, ra]], [0, -1], 18, ri, 'un');
          face([[x1, y1], [x0, y1], [xm, rb]], [0, 1], 18, ri, 'us');
          [[x0, y0, ra], [x1, y0, ra], [x0, y1, rb], [x1, y1, rb]].forEach((c) => out.lines.hip.push({ a: [c[0], c[1], zb], b: [xm, c[2], zr] }));
          out.ridges.push({ a: [xm, ra, zr], b: [xm, rb, zr] });
        }
      } else {
        // drugelis: du vienšlaičiai, slėnis per vidurį ilgesnės kraštinės kryptimi
        const pitch = effPitch(R);
        if (ridgeAxis(R.ridge, [X0, Y0, X1, Y1], w >= d ? 'x' : 'y') === 'x') {
          const ym = (Y0 + Y1) / 2;
          face([[X0, Y0], [X1, Y0], [X1, ym], [X0, ym]], [0, -1], pitch, ri, 'n');
          face([[X1, Y1], [X0, Y1], [X0, ym], [X1, ym]], [0, 1], pitch, ri, 's');
          out.lines.valley.push({ a: [X0, ym, z0], b: [X1, ym, z0] });
        } else {
          const xm = (X0 + X1) / 2;
          face([[X0, Y1], [X0, Y0], [xm, Y0], [xm, Y1]], [-1, 0], pitch, ri, 'w');
          face([[X1, Y0], [X1, Y1], [xm, Y1], [xm, Y0]], [1, 0], pitch, ri, 'e');
          out.lines.valley.push({ a: [xm, Y0, z0], b: [xm, Y1, z0] });
        }
      }
    });
    return out;
  }
  function structure(p) {
    const m = model(p);
    if (m._st && m._st.step === rafterStep(p)) return m._st;
    const step = rafterStep(p);
    const F = [];
    m.roofs.forEach((r) => (r.faces || []).forEach((f) => { if (!f.P2) f.P2 = f.pts.map((q) => [q[0], q[1]]); F.push(f); }));
    // uždengta: po kito šlaito (to paties stogo – visada; kito stogo – kai skirtumas < 50 cm arba jo sienų viduje; žemesnis stogas po karnizu lieka; sutampanti plokštuma – skaičiuojama vieną kartą)
    const hides = (g, q, z, f) => { if (!inConvex(g.P2, q)) return false; if (coplanar(f, g)) return g._fi < f._fi; const dz = Z(g.pl, q) - z; if (dz <= 2) return false; return g.roof === f.roof || dz < 50 || (q[0] > g.wr[0] + 3 && q[0] < g.wr[2] - 3 && q[1] > g.wr[1] + 3 && q[1] < g.wr[3] - 3); };
    const out = { step, roofs: [], total: null };
    m.roofs.forEach((r) => {
      // T64: drugelio ir mansardinis (senasis 3D kelias) – šlaitai iš legacyFaces (ta pati geometrija kaip sąmatos plotas)
      const LG = r.legacy && !r.approx ? legacyFaces(p) : null;
      if (LG ? !LG.faces.length : !r.pitched || r.legacy || !(r.faces || []).length) return;
      const R = r.R || {};
      // T46: karnizas – tas, kurį naudojo geometrija (barnhouse – 5 cm, ne R.overhang); tarpatramis = matoma gegnė plane − karnizas
      const ov = r.ov != null ? r.ov : R.overhang != null ? R.overhang : 50;
      const ovSpan = LG && LG.type === 'mansard' ? 0 : ov; // mansardos šlaitai remiasi į sienelę ir lūžio liniją – karnizo neatimame
      const faces = [];
      let spanMax = 0;
      (LG ? LG.faces : r.faces).forEach((f) => {
        const d = f.dir, e = [-d[1], d[0]], cs = Math.cos(f.pitch * DEG);
        const P = f.P2;
        const pe = P.map((q) => q[0] * e[0] + q[1] * e[1]);
        const s0 = Math.min(...pe), s1 = Math.max(...pe);
        const ar = polyA(P) > 0 ? 1 : -1;
        const bb = bbox2(P);
        const cand = LG ? [] : F.filter((g) => (g.roof !== f.roof || g.rect !== f.rect) && (g._bb || (g._bb = bbox2(g.P2))) && g._bb[0] < bb[2] && g._bb[2] > bb[0] && g._bb[1] < bb[3] && g._bb[3] > bb[1]);
        // gegnė padėtyje sv: matomas ilgis plane ir galai
        const at = (sv) => {
          let t0 = -1e9, t1 = 1e9;
          const q0 = [e[0] * sv, e[1] * sv];
          for (let i = 0; i < P.length; i++) {
            const a = P[i], b = P[(i + 1) % P.length];
            const ni = [-(b[1] - a[1]) * ar, (b[0] - a[0]) * ar];
            const num = ni[0] * (q0[0] - a[0]) + ni[1] * (q0[1] - a[1]), den = ni[0] * d[0] + ni[1] * d[1];
            if (Math.abs(den) < 1e-12) { if (num < 0) t1 = -1e9; continue; }
            const t = -num / den;
            if (den > 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
          }
          if (!(t1 - t0 > 1)) return null;
          const ns = Math.max(2, Math.ceil((t1 - t0) / 10));
          let vis = 0, a0 = null, b0 = null;
          for (let i = 0; i < ns; i++) {
            const t = t0 + ((i + 0.5) / ns) * (t1 - t0), q = [q0[0] + d[0] * t, q0[1] + d[1] * t];
            if (!cand.length || !cand.some((g) => hides(g, q, Z(f.pl, q), f))) { vis += (t1 - t0) / ns; if (a0 == null) a0 = t - (t1 - t0) / ns / 2; b0 = t + (t1 - t0) / ns / 2; }
          }
          return vis > 0.5 ? { vis, a: [q0[0] + d[0] * a0, q0[1] + d[1] * a0], b: [q0[0] + d[0] * b0, q0[1] + d[1] * b0] } : null;
        };
        // matoma šlaito dalis išilgai karnizo (gegnės išdėstomos tik joje: nuo krašto iki krašto, tolygiai, žingsnis ≤ step)
        let v0 = null, v1 = null;
        if (!cand.length) { v0 = s0 + 0.5; v1 = s1 - 0.5; }
        else {
          // grubiai kas 20 cm, kraštai patikslinami iki 1 cm
          let a1 = null, b1 = null;
          for (let sv = s0 + 0.5; sv <= s1 - 0.5; sv += 20) if (at(sv)) { if (a1 == null) a1 = sv; b1 = sv; }
          if (a1 != null) {
            let lo = Math.max(s0 + 0.5, a1 - 20), hi = a1; while (hi - lo > 1) { const mid = (lo + hi) / 2; if (at(mid)) hi = mid; else lo = mid; } v0 = hi;
            lo = b1; hi = Math.min(s1 - 0.5, b1 + 20); if (at(hi)) lo = hi; while (hi - lo > 1) { const mid = (lo + hi) / 2; if (at(mid)) lo = mid; else hi = mid; } v1 = lo;
          }
        }
        const raf = [];
        if (v0 != null) {
          const n = Math.max(1, Math.ceil((v1 - v0) / step - 1e-6));
          for (let k = 0; k <= n; k++) {
            const r0 = at(v0 + ((v1 - v0) * k) / n);
            if (!r0 || r0.vis < 30) continue;
            raf.push({ a: r0.a, b: r0.b, plan: r0.vis, len: r0.vis / cs });
            spanMax = Math.max(spanMax, r0.vis - ovSpan);
          }
        }
        faces.push({ uid: f.uid, pitch: f.pitch, dir: d, rafters: raf, n: raf.length, len: raf.reduce((a, q) => a + q.len, 0) });
      });
      const sec = rafterSec(Math.max(100, spanMax), step);
      const hsec = { b: sec.b + 25, h: sec.h + 25 };
      hsec.name = secName(hsec.b, hsec.h);
      const L = LG ? LG.lines : r.lines || {};
      const mem = (arr) => (arr || []).filter((q) => len3(q.a, q.b) >= 30);
      const hips = mem(L.hip), vals = mem(L.valley);
      const sumL = (arr) => arr.reduce((a, q) => a + len3(q.a, q.b), 0) / 100;
      const q = r.q || {};
      const nR = faces.reduce((a, f) => a + f.n, 0), lenR = faces.reduce((a, f) => a + f.len, 0) / 100;
      const hipL = sumL(hips), valL = sumL(vals);
      const area = LG ? LG.area : q.area || 0;
      const ck = COVER_KIND(R.cover || p.roof.cover);
      const bStep = ck === 'tile' ? 0.33 : 0.35;
      const res = {
        id: r.id, label: r.id === 'main' ? 'Pagrindinis stogas' : partLabel(p, R), step, ov, legacy: LG ? LG.type : null,
        faces, sec, hsec, spanMax,
        rafters: { n: nR, len: lenR, m3: lenR * (sec.b / 1000) * (sec.h / 1000) },
        hips: { n: hips.length, len: hipL, m3: hipL * (hsec.b / 1000) * (hsec.h / 1000), segs: hips },
        valleys: { n: vals.length, len: valL, m3: valL * (hsec.b / 1000) * (hsec.h / 1000), segs: vals },
        battens: area / bStep, battenStep: bStep, counter: lenR, membrane: area * 1.1, area,
        cover: ck, tiles: ck === 'tile' ? Math.ceil(area * 10.5) : 0, sheets: ck === 'sheet' ? area * 1.07 : 0,
        ridgeVent: (q.ridge || 0) + (q.hip || 0),
      };
      if (q.approx && q.areaFaces > 0) {
        // T61: įstrižas kontūras – modelis dengia tik stačiakampę dalį; gegnės, kontrlotos ir briaunos perskaičiuojamos proporcingai tikram plotui (prielaida – tikslinama)
        const k = area / q.areaFaces;
        res.rafters.n = Math.round(res.rafters.n * k); res.rafters.len *= k; res.rafters.m3 *= k; res.counter *= k;
        res.hips.len *= k; res.hips.m3 *= k; res.valleys.len *= k; res.valleys.m3 *= k;
        res.approx = k;
      }
      res.m3 = res.rafters.m3 + res.hips.m3 + res.valleys.m3;
      out.roofs.push(res);
    });
    const T0 = { n: 0, len: 0, m3: 0, battens: 0, counter: 0, membrane: 0, ridgeVent: 0, hips: 0, valleys: 0 };
    out.roofs.forEach((r) => { T0.n += r.rafters.n; T0.len += r.rafters.len; T0.m3 += r.m3; T0.battens += r.battens; T0.counter += r.counter; T0.membrane += r.membrane; T0.ridgeVent += r.ridgeVent; T0.hips += r.hips.n; T0.valleys += r.valleys.n; });
    out.total = T0;
    m._st = out;
    return out;
  }
  const partLabel = (p, R) => {
    const rooms = (R.rooms || []).map((id) => p.rooms.find((r) => r.id === id)).filter(Boolean);
    const nm = rooms.map((r) => r.name || (N.ROOM_TYPES[r.type] || {}).name || 'Patalpa');
    return (PART_TYPES[R.type] || 'Stogas') + (nm.length ? ' – ' + nm.slice(0, 2).join(', ') + (nm.length > 2 ? ' ir kt.' : '') : '');
  };

  /* T2 (testavimo radinys): prie vieno aukšto namo pridėtas garažas neturi perstatyti pagrindinio stogo (kraigas kildavo 2–6 m).
     Jei garažas po pagrindiniu stogu pakelia kraigą > 30 cm, garažui automatiškai sukuriamas atskiras žemesnis stogas.
     Kiekvienas garažas tikrinamas vieną kartą (p.roofAuto) – vartotojui pašalinus stogą, jis nebeatkuriamas. */
  const roofTop = (p) => {
    let hi = -Infinity;
    model(p).roofs.forEach((r) => {
      if (r.legacy) return;
      (r.faces || []).forEach((f) => f.pts.forEach((q) => { hi = Math.max(hi, q[2]); }));
      (r.slabs || []).forEach((sl) => { hi = Math.max(hi, sl.z + (sl.thick || 0)); });
      (r.parapets || []).forEach((pa) => { hi = Math.max(hi, pa.z1); });
    });
    return hi;
  };
  function autoGarage(p) {
    if (!p || !Array.isArray(p.rooms) || !p.roof || !MODEL_TYPES[p.roof.type]) return null;
    const top = N.topLevel(p);
    const taken = partRoomIds(p, null);
    const done = new Set(p.roofAuto || []);
    const gar = p.rooms.filter((r) => r.level === top && r.type === 'garage' && !taken.has(r.id) && !done.has(r.id) && r.pts && r.pts.length >= 3);
    if (!gar.length) return null;
    if (!p.rooms.some((r) => r.level === top && !N.isOutdoor(r) && r.type !== 'garage' && !taken.has(r.id))) return null;
    cache.delete(p); // modelis galėjo likti iš prieš pakeitimą (tas pats _rev)
    const h0 = roofTop(p);
    p.roofs = Array.isArray(p.roofs) ? p.roofs : [];
    const R = { id: N.uid('rf'), rooms: gar.map((r) => r.id), type: 'flat', pitch: 10, overhang: 30, finish: 'membrane', parapet: 45, fall: 'auto', auto: true };
    p.roofs.push(R);
    const hFlat = roofTop(p);
    p.roofAuto = [...done, ...gar.map((r) => r.id)];
    if (!(h0 - hFlat > 30)) { p.roofs.splice(p.roofs.indexOf(R), 1); if (!p.roofs.length) delete p.roofs; return null; } // garažas stogo nekelia – lieka po pagrindiniu
    // dvišlaitis (kaip pagrindinis, tik žemesnis), kitaip vienšlaitis 10°, kitaip plokščias
    const main = p.roof;
    const cmin = (coverMin(main.cover) || {}).min || 0; // T24: ne žemiau dangos minimumo
    for (const [t, pitch] of [['gable', Math.min(45, Math.max(20, cmin, +main.pitch || 30))], ['shed', Math.max(10, cmin)]]) {
      R.type = t; R.pitch = pitch; R.cover = main.cover; R.finish = undefined;
      if (roofTop(p) <= hFlat + 1) return R;
    }
    R.type = 'flat'; R.pitch = 10; R.finish = 'membrane'; delete R.cover;
    return R;
  }

  /* ---------- Kaminai (X / Išorė): stogo paviršiaus aukštis taške ir kamino viršaus aukštis ----------
     Taisyklė (prielaida – tikslinama pagal projektuotojo dūmtraukio sprendimą): kaminas ≤ 1,5 m nuo kraigo – bent 0,5 m virš kraigo;
     1,5–3 m – ne žemiau kraigo; toliau – ne žemiau linijos 10° žemyn nuo kraigo; plokščiame stoge ir bet kuriuo atveju – bent 0,5 m virš stogo paviršiaus. */

  /** Ar pagrindinis šlaitinis stogas (modelio tipai) dengia visą viršutinio aukšto planą (tinklelio mėginiai, ≥ 99 %): naudoja apsaugos (core/apsaugos.js), kad įstrižų sienų planui neperjungtų plokščio stogo. */
  function coverageOk(p) {
    try {
      const m = model(p), top = N.topLevel(p), r = m.main;
      if (!r || !r.pitched || r.legacy) return false;
      let n = 0, miss = 0;
      for (const room of p.rooms) {
        if (room.level !== top || N.isOutdoor(room) || !room.pts || room.pts.length < 3) continue;
        const bb = G.bbox(room.pts);
        for (let x = bb.x0 + 27; x < bb.x1 - 14; x += 47) for (let y = bb.y0 + 29; y < bb.y1 - 14; y += 53) {
          if (!G.inPoly([x, y], room.pts)) continue;
          n++;
          if (![[0, 0], [0.7, 0.4], [-0.7, 0.4], [0.4, -0.7]].some((d) => !!surfaceAt(m, x + d[0], y + d[1]) || covers(p, [x + d[0], y + d[1]], top))) miss++;
        }
      }
      return n > 0 && miss / n <= 0.01;
    } catch (e) { return false; }
  }

  function surfaceAt(m, x, y) {
    let best = null;
    m.roofs.forEach((r) => {
      if (r.pitched) (r.faces || []).forEach((f) => { if (f.pl && G.inPoly([x, y], f.pts.map((q) => [q[0], q[1]]))) { const z = f.pl.a * x + f.pl.b * y + f.pl.c; if (best == null || z > best) best = z; } });
      else if (r.flat) (r.slabs || []).forEach((s) => { if (G.inPoly([x, y], s.pts.map((q) => [q[0], q[1]])) && (best == null || s.z > best)) best = s.z; });
    });
    return best;
  }
  function chimneyTop(p, x, y) {
    const m = model(p), z0 = surfaceAt(m, x, y);
    if (z0 == null) return null;
    let rd = null, rz = null;
    m.roofs.forEach((r) => ((r.lines && r.lines.ridge) || []).forEach((L) => {
      const d = G.proj(L.a, L.b, [x, y]).d;
      if (rd == null || d < rd) { rd = d; rz = Math.max(L.a[2], L.b[2]); }
    }));
    let top = z0 + 50, rule = 'bent 0,5 m virš stogo paviršiaus';
    if (rd != null) {
      let need, why;
      if (rd <= 150) { need = rz + 50; why = '≤ 1,5 m nuo kraigo – bent 0,5 m virš kraigo'; }
      else if (rd <= 300) { need = rz; why = '1,5–3 m nuo kraigo – ne žemiau kraigo'; }
      else { need = rz - (rd - 300) * Math.tan((10 * Math.PI) / 180); why = '> 3 m nuo kraigo – ne žemiau 10° linijos nuo kraigo'; }
      if (need > top) { top = need; rule = why; }
    }
    return { z0: Math.round(z0), top: Math.round(top), height: Math.round(top - z0), ridgeDist: rd == null ? null : Math.round(rd), rule };
  }

  N.RoofGeo = {
    MODEL_TYPES, PART_TYPES, FINISHES, EDGE_MODES, DIRS: SIDE_DIR, FALL_PCT, PARAPET_DEF,
    PITCH_RANGE, COVER_MIN, pitchRange, coverMin, effPitch, fitPitch, pitchWarn, pitchWarns,
    surfaceAt, chimneyTop, coverage, coverageOk, isConvex, hasDiag, ridgeAxis, model, parts, autoGarage, exposed, exposedRecs, covers, unionOutline, offsetLoop, approxPlan, freePolys, mainPolys, inPart, partRoomIds, mainHandled, edges, findEdge, edgeCfg, setEdge, roofObj, quantities, parapetH, partLabel, envLine, structure, legacyFaces, rafterSec, RAFTER_TABLE, RAFTER_STEPS, rafterStep,
    /** Brėžiniams (drawings.js roofFaces): įrašo stogų paviršius per pateiktas funkcijas. Grąžina true, jei pagrindinis stogas nubraižytas. */
    drawInto(p, h) {
      const m = model(p);
      let mainDone = false;
      for (const r of m.roofs) {
        if (r.legacy) continue;
        const rfC = h.roofFill(r.pitched ? (N.MAT[r.cover] && !N.MAT[r.cover].flat ? r.cover : 'roof-concrete-graphite') : r.finish === 'green' ? 'roof-green' : 'roof-bitumen');
        (r.faces || []).forEach((f) => h.slab(f.pts, f.thick, rfC));
        (r.walls || []).forEach((w) => h.gab(w.pts, r.level)); // Modulis C: frontono zona pagal stogo aukštą
        (r.slabs || []).forEach((s) => h.slabs.push({ pts: s.pts.map((q) => [q[0], q[1], s.z]), thick: s.thick, kind: 'flat', cover: rfC.f }));
        (r.parapets || []).forEach((s) => {
          const sh = s.t / 2;
          const a = [s.a[0] + s.o[0] * sh, s.a[1] + s.o[1] * sh], b = [s.b[0] + s.o[0] * sh, s.b[1] + s.o[1] * sh];
          h.F.push({ P: [[a[0], a[1], s.z0], [b[0], b[1], s.z0], [b[0], b[1], s.z1], [a[0], a[1], s.z1]], n: [s.o[0], s.o[1], 0], kind: 'parapet', f: h.fm.f, pat: h.fm.pat, st: 'view', L: 'FASADAI' });
        });
        // kaip 3D (view3d.js renderRoofRec): kraigo / kampinių kraigų kepurės ir parapeto skarda
        const METAL = '#5b5f66', CAP = '#3a3d41';
        const prism = (top, t, f) => {
          // top – viršutinis daugiakampis [x, y, z]; apačia – vertikaliai žemiau per t; šonai – su išorine normale
          const e1 = [top[1][0] - top[0][0], top[1][1] - top[0][1], top[1][2] - top[0][2]], e2 = [top[2][0] - top[0][0], top[2][1] - top[0][1], top[2][2] - top[0][2]];
          const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(n[0], n[1], n[2]) || 1;
          const nn = n.map((v) => (v / nl) * (n[2] < 0 ? -1 : 1));
          h.F.push({ P: top, n: nn, kind: 'fascia', f, st: 'view', L: 'FASADAI', trim: true });
          const c = top.reduce((acc, q) => [acc[0] + q[0] / top.length, acc[1] + q[1] / top.length], [0, 0]);
          for (let i = 0; i < top.length; i++) {
            const A = top[i], B = top[(i + 1) % top.length];
            let o = [-(B[1] - A[1]), B[0] - A[0]];
            const l = Math.hypot(o[0], o[1]); if (l < 1e-6) continue;
            o = [o[0] / l, o[1] / l];
            if (((A[0] + B[0]) / 2 - c[0]) * o[0] + ((A[1] + B[1]) / 2 - c[1]) * o[1] < 0) o = [-o[0], -o[1]];
            h.F.push({ P: [A, B, [B[0], B[1], B[2] - t], [A[0], A[1], A[2] - t]], n: [o[0], o[1], 0], kind: 'fascia', f, st: 'view', L: 'FASADAI', trim: true });
          }
        };
        if (r.pitched && r.lines) {
          const hipSet = new Set(r.lines.hip || []);
          for (const L0 of (r.lines.ridge || []).concat(r.lines.hip || [])) {
            let L = L0;
            const d0 = [L.b[0] - L.a[0], L.b[1] - L.a[1]], l0 = Math.hypot(d0[0], d0[1]);
            if (l0 < 5) continue;
            if (hipSet.has(L0)) {
              const u = [d0[0] / l0, d0[1] / l0], ax = Math.abs(u[0]), ay = Math.abs(u[1]);
              const cut = Math.min(30, 12 * Math.max(ax > 0.05 ? ay / ax : 0, ay > 0.05 ? ax / ay : 0), l0 / 3);
              const lowA = L.a[2] <= L.b[2], lo = lowA ? L.a : L.b, hi = lowA ? L.b : L.a, k = cut / l0;
              const lo2 = [lo[0] + (hi[0] - lo[0]) * k, lo[1] + (hi[1] - lo[1]) * k, lo[2] + (hi[2] - lo[2]) * k];
              L = lowA ? { a: lo2, b: hi } : { a: hi, b: lo2 };
            }
            const d = [L.b[0] - L.a[0], L.b[1] - L.a[1]], l = Math.hypot(d[0], d[1]);
            const n = [(-d[1] / l) * 12, (d[0] / l) * 12];
            prism([[L.a[0] + n[0], L.a[1] + n[1], L.a[2] + 2], [L.b[0] + n[0], L.b[1] + n[1], L.b[2] + 2], [L.b[0] - n[0], L.b[1] - n[1], L.b[2] + 2], [L.a[0] - n[0], L.a[1] - n[1], L.a[2] + 2]], 6, CAP);
          }
        }
        (r.parapets || []).forEach((s) => {
          const u = [(s.b[0] - s.a[0]) / s.L, (s.b[1] - s.a[1]) / s.L], nn = [-u[1], u[0]], e2 = s.t / 2;
          const at = (su, sn) => [s.a[0] + u[0] * su + nn[0] * sn, s.a[1] + u[1] * su + nn[1] * sn, s.z1 + 4];
          prism([at(-e2 - 3, -e2 - 4), at(s.L + e2 + 3, -e2 - 4), at(s.L + e2 + 3, e2 + 4), at(-e2 - 3, e2 + 4)], 4, METAL);
        });
        (r.rails || []).forEach((s) => {
          const sh = (p.settings.extWall || 40) / 2;
          const a = [s.a[0] + s.o[0] * sh, s.a[1] + s.o[1] * sh], b = [s.b[0] + s.o[0] * sh, s.b[1] + s.o[1] * sh];
          h.F.push({ P: [[a[0], a[1], s.z0], [b[0], b[1], s.z0], [b[0], b[1], s.z1], [a[0], a[1], s.z1]], n: [s.o[0], s.o[1], 0], kind: 'rail', f: '#dce9f2', op: 0.55, st: 'view', L: 'FASADAI' });
        });
        if (r.id === 'main') mainDone = true;
      }
      return mainDone;
    },
  };
})();
