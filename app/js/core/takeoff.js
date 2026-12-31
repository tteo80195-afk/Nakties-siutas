/* ARCHITEKTURA-v2 E4 (agentas S5). Konstrukcinių dalių kiekių ištrauka (takeoff) – perkelta iš estimate.js be pokyčių (auksiniai vaizdai identiški).
   N.Core.takeoff(p) → [{ stage, code, qty, unit, basis: {f, el}, el, name, mult, hmult, add, level, sub, tag, opts }] – visos konstrukcinės eilutės:
     found   – pamatai PAM-01/02/03 (poliai – N.Core.piles), grindų ant grunto šiltinimo priedas SIL-05/06, rūsys PAM-04…07 ir rūsio vidinės sienos SIE-06;
     shell   – išorinės sienos SIE-01…04, pertvaros SIE-05/06, laikančios vidinės sienos pagal rinkinį (N.Core.walls), perdangos PER-*,
               sijos ir kolonos (N.Core.Structure.estLines), sąramos SIE-07;
     roof    – stogas (STO/STK/STD, SIL-04/05) iš N.RoofGeo: pagrindinis, atskiri stogai, atviros žemesnių aukštų dalys;
     terrain – reljefas: iškasa APL-ZEM-01 (B8: ne rūsio PAM-04), užpylimas PAR-06, atraminės sienelės PAM-08, pamatų gilinimas PAM-01 (N.Terrain);
     facade  – fasadas FAS-*, fasado šiltinimas SIL-01…03, cokolis FAS-06 (kai atsiras core/facade.js zonos – kiekiai iš N.Core.facade).
   Atskiros dalys: N.Core.takeoff.found/shell/roof/terrain/facade(p[, X]); X = N.Core.takeoff.ctx(p) – bendri pagalbiniai dydžiai (vieną kartą sąmatai).
   Eilutės be kainų: kainą prideda estimate.js per N.Core.PriceBook (add(stage, code, qty, opts)); opts – tie patys parametrai (daugikliai, pavadinimas, pagrindimas).
   Baldai, angos ir daiktai – core/takeoff-items.js, core/openings.js (S2 / S5); aplinka – core/site.js (S4).
   Kraunamas prieš model.js; N.levelGeom, N.RoofGeo, N.Terrain, N.Attic ir kt. skaitomi kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});

  /* e1230: vienas kodas – keli sluoksnių variantai. Receptas (mats) ir medžiagų kainos skirtumas (add, €/m²) eina su sąmatos eilute, todėl
     sąmata, žiniaraštis, PDF ir CSV rodo tą patį. Kaina GRI-01 lape – su EPS 15 cm ir 7 cm išlyginamuoju sluoksniu. */
  const mk = (id) => { const PB = C.PriceBook, x = PB && PB.get(id); return !x || x.src === 'own' ? 0 : PB.market.price; }; // rinkos +10 % kaip visoms kainoms; savam meistro įkainiui priedo nėra
  const pm = (id) => { const x = C.PriceBook && C.PriceBook.get(id); return x ? x.m : 0; };
  const SCREED_M3 = 112.53; // C20/25 su PVM, betonasplius.lt, 2026-12-30
  /** GRI-01 patalpai: g – dalis ant grunto (EPS 15 cm + 7 cm), likusi – ant perdangos (garso izoliacija 16 mm + 5 cm); spp – ant šiltintos plokštės (EPS jau PAM-02; 6 cm). */
  N.GRI01 = (g, spp) => {
    if (g >= 0.999 && !spp) return {};
    const eps = spp ? 0 : 0.15 * g, snd = 0.016 * (1 - g), isl = (spp ? 0.06 : 0.07) * g + 0.05 * (1 - g), e3 = pm('SIL-05') / 0.05;
    const mats = ((N.RECIPES || {})['GRI-01'] || []).filter((x) => x[0] !== 'EPS 100 šiltinimas' && x[0] !== 'Išlyginamasis betonas');
    mats.unshift(['Išlyginamasis betonas', 'm³', isl]);
    if (snd > 0) mats.unshift(['Garso izoliacija EPS T', 'm³', snd]);
    if (eps > 0) mats.unshift(['EPS 100 šiltinimas', 'm³', eps]);
    const k = mk('GRI-01');
    return { mats, add: k ? +((eps + snd - 0.15) * e3 + (isl - 0.07) * SCREED_M3 * k).toFixed(2) : 0 };
  };
  /** SIE-06: lapo kaina – 11,5 cm; ≥ 15 cm sienoms (šerdis 17,5 cm) – storesni blokeliai: SILROC 180 − 120 mm (1,60 − 1,09 €/vnt. × 16,8 vnt./m², su PVM, lemora.lt, 2026-12-30). */
  N.SIE06 = { get thick() { return { add: +(8.57 * mk('SIE-06')).toFixed(2), mats: this.mats }; }, mats: [['Silikatiniai blokeliai 17,5 cm', 'vnt', 15.5], ['Plonasluoksniai klijai', 'kg', 3.5]] };

  /** Bendri pagalbiniai dydžiai (tie patys, kuriuos naudojo estimate.js). */
  function ctx(p) {
    const G = N.G, S = p.settings, ex = p.exterior || {};
    const ground = N.groundLevels(p);
    const basements = p.levels.map((l) => l.idx).filter((i) => i < 0 && N.levelPolys(p, i).length);
    const allLevels = [...basements, ...ground];
    const geo = {};
    allLevels.forEach((i) => (geo[i] = N.levelGeom(p, i)));
    const lvl = (i) => N.getLevel(p, i) || { height: 280, slab: 30 };
    const grossArea = (i) => N.Core.areas.levelArea(p, i).axis; // patalpų poligonai iki sienų ašių (core/areas.js)
    // T50 (TIKSLUMAS): tvoros ir turėklai (p.walls kind 'fence' / 'rail') – ne pastato sienos: į sienų, angų, pamatų ir fasado kiekius neįtraukiami
    const bldg = (w) => !!w && w.kind !== 'fence' && w.kind !== 'rail';
    const extLen = (i) => geo[i].walls.filter((w) => bldg(w) && w.ext).reduce((s, w) => s + G.dist(w.a, w.b), 0) / 100;
    /* TK-101 (TIKSLUMAS): vidinės sienos laisvas ilgis tarp kitų sienų paviršių (ne ašimis). Atimama sienos dalis kitos sienos storyje:
       T sandūroje (ši siena baigiasi kitos sienos viduryje) – pusė tos sienos storio; prie išorinės sienos kampo – pusė išorinės sienos storio;
       sankryžoje (abi kiaurai) – trumpesnė siena netenka viso ilgesniosios storio (kvadratas skaičiuojamas vieną kartą); dviejų vidinių
       sienų L kampe ašių ilgiai jau kampą skaičiuoja vieną kartą. Grąžina {len (cm), parts: [[s0, s1]] (cm nuo w.a)}. */
    const freeCache = new Map();
    const freeOf = (i, S) => {
      if (freeCache.has(S)) return freeCache.get(S);
      const W = geo[i].walls.filter(bldg), si = W.indexOf(S), Ls = G.dist(S.a, S.b), tol = 2;
      const u = Ls > 0 ? [(S.b[0] - S.a[0]) / Ls, (S.b[1] - S.a[1]) / Ls] : [1, 0], iv = [];
      if (!S.ext && Ls >= 1) W.forEach((V, vi) => {
        const Lv = G.dist(V.a, V.b);
        if (V === S || Lv < 1) return;
        const v = [(V.b[0] - V.a[0]) / Lv, (V.b[1] - V.a[1]) / Lv], cr = u[0] * v[1] - u[1] * v[0];
        if (Math.abs(cr) < 0.05) return; // lygiagrečios
        const dx = V.a[0] - S.a[0], dy = V.a[1] - S.a[1], sg = (dx * v[1] - dy * v[0]) / cr, tu = (dx * u[1] - dy * u[0]) / cr;
        const sIn = sg > tol && sg < Ls - tol, sEnd = Math.abs(sg) <= tol || Math.abs(sg - Ls) <= tol;
        let vIn = tu > tol && tu < Lv - tol, vEnd = Math.abs(tu) <= tol || Math.abs(tu - Lv) <= tol;
        // siena V gali būti padalyta toje vietoje (pvz. dalis pažymėta laikančia) – jei už galo tęsiasi kolinearė siena, laikoma kiaurine
        if (vEnd) {
          const P = Math.abs(tu) <= tol ? V.a : V.b;
          if (W.some((U) => U !== V && U !== S && G.dist(U.a, U.b) >= 1 && (G.dist(U.a, P) <= tol || G.dist(U.b, P) <= tol) && G.lineDist(V.a, V.b, G.dist(U.a, P) <= tol ? U.b : U.a) <= tol)) { vIn = true; vEnd = false; }
        }
        const shorter = Ls < Lv - 0.5 || (Math.abs(Ls - Lv) <= 0.5 && si > vi);
        const cover = (vIn && sEnd) || (vIn && sIn && (V.ext || shorter)) || (vEnd && sEnd && V.ext);
        if (!cover) return;
        const hw = (V.t || 0) / 2 / Math.abs(cr);
        const a = Math.max(0, sg - hw), c = Math.min(Ls, sg + hw);
        if (c > a) iv.push([a, c]);
      });
      iv.sort((x, y) => x[0] - y[0]);
      const parts = [];
      let cur = 0;
      iv.forEach(([a, c]) => { if (a > cur) parts.push([cur, a]); cur = Math.max(cur, c); });
      if (Ls > cur) parts.push([cur, Ls]);
      const r = { len: parts.reduce((s, q) => s + q[1] - q[0], 0), parts };
      freeCache.set(S, r);
      return r;
    };
    const freeLen = (i, w) => (w.ext ? G.dist(w.a, w.b) : freeOf(i, w).len);
    const intLen = (i) => geo[i].walls.filter((w) => bldg(w) && !w.ext).reduce((s, w) => s + freeLen(i, w), 0) / 100;
    // T26: pamatai tik po laikančiomis sienomis (išorinės + laikančios vidinės ≥ 15 cm); lengvos pertvaros – ant grindų plokštės
    const bearIntLen = (i) => geo[i].walls.filter((w) => bldg(w) && !w.ext && N.isBearingWall(w)).reduce((s, w) => s + freeLen(i, w), 0) / 100;
    const openArea = (i, ext) => geo[i].openings.filter((x) => bldg(x.wall) && !!x.wall.ext === ext).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
    const g0 = ground.length ? ground[0] : 0;
    // TK-110 (TIKSLUMAS): sienos ilgis (m), kuris remiasi į rūsio sieną (ta pati ašies linija rūsyje) – ten juostinių pamatų nereikia (PAM-05)
    const bWalls = basements.flatMap((b) => geo[b].walls.filter(bldg));
    const onBasement = (w) => {
      const L = G.dist(w.a, w.b);
      if (L < 1 || !bWalls.length) return 0;
      const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], iv = [];
      bWalls.forEach((v) => {
        const Lv = G.dist(v.a, v.b);
        if (Lv < 1 || Math.abs(u[0] * (v.b[1] - v.a[1]) - u[1] * (v.b[0] - v.a[0])) / Lv > 0.02) return;
        if (G.lineDist(w.a, w.b, v.a) > 2 || G.lineDist(w.a, w.b, v.b) > 2) return;
        const s = (q) => (q[0] - w.a[0]) * u[0] + (q[1] - w.a[1]) * u[1];
        const s0 = Math.max(0, Math.min(s(v.a), s(v.b))), s1 = Math.min(L, Math.max(s(v.a), s(v.b)));
        if (s1 > s0) iv.push([s0, s1]);
      });
      iv.sort((x, y) => x[0] - y[0]);
      let tot = 0, cur = -Infinity;
      iv.forEach(([x, y]) => { if (y <= cur) return; tot += y - Math.max(x, cur); cur = y; });
      return tot / 100;
    };
    const nf = (v, d = 2) => N.fmtN(v, d);
    const B = (f, el) => ({ f, el: el || [] }); // GRK-13: kiekio pagrindimas (formulė ir elementai)
    const foot0 = ground.length ? grossArea(g0) : 0;
    const per0 = ground.length ? extLen(g0) : 0;
    const fnd = ex.foundation || 'PAM-01';
    const totalGross = allLevels.reduce((s, i) => s + grossArea(i), 0);
    const U = Object.assign({ water: 'city', sewer: 'city', solar: 0, heat: 'INZ-02', recup: true }, p.utilities || {});
    const part = ex.partition || 'SIE-05';
    // E13b: tuštuma ir neįrengta pastogė (p-erdves.js) – be apdailos, šildymo, elektros taškų (perdangos ir sienos – iš aukšto kontūro, kaip anksčiau)
    const indoorRooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3 && !(N.isSpace && N.isSpace(r)));
    /* e1230: grindų pagrindas pagal vietą – dalis patalpos (0…1), kuri remiasi į gruntą: žemiausias rūsio aukštas – visa, pirmas aukštas – be dalies virš rūsio,
       aukštesni – 0. Nuo jos priklauso GRI-01 sluoksniai (N.GRI01), papildomas šiltinimas SIL-05, smėlio ir betono pagrindas PAM-11 / PAM-12. */
    const bPolys = basements.length ? p.rooms.filter((r) => basements.includes(r.level) && !N.isOutdoor(r) && r.pts.length >= 3).map((r) => r.pts) : [];
    const overBase = (pts) => { // ploto dalis virš rūsio (taškai kas 10 cm)
      if (!bPolys.length || !pts || pts.length < 3) return 0;
      const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x1 = Math.max(...xs), y1 = Math.max(...ys);
      let n = 0, k = 0;
      for (let x = Math.min(...xs) + 5; x < x1; x += 10) for (let y = Math.min(...ys) + 5; y < y1; y += 10) { const q = [x, y]; if (!G.inPoly(q, pts)) continue; n++; if (bPolys.some((b) => G.inPoly(q, b))) k++; }
      return n ? k / n : 0;
    };
    const lowB = basements.length ? Math.min(...basements) : null, gsCache = new Map();
    const groundShare = (r) => { if (!gsCache.has(r)) gsCache.set(r, r.level < 0 ? (r.level === lowB ? 1 : 0) : r.level === g0 ? +(1 - overBase(r.pts)).toFixed(4) : 0); return gsCache.get(r); };
    return { groundShare, overBase, G, S, ex, bldg, ground, basements, allLevels, geo, lvl, grossArea, extLen, intLen, bearIntLen, openArea, g0, nf, B, foot0, per0, fnd, totalGross, U, part, indoorRooms, onBasement, freeOf, freeLen };
  }
  /** Eilučių rinkiklis su tuo pačiu parašu kaip estimate.js add(stage, code, qty, opts); kiekis ≤ 0 – eilutės nėra (kaip sąmatoje). */
  function collector() {
    const out = [];
    const add = (stage, code, qty, opts = {}) => {
      if (!(qty > 0)) return;
      out.push({ stage, code, qty, unit: opts.unit, basis: opts.b || null, el: (opts.b && opts.b.el) || [], name: opts.name, mult: opts.mult, hmult: opts.hmult, add: opts.add, level: opts.level, sub: opts.sub, tag: opts.tag, opts });
    };
    return { out, add };
  }

  function found(p, X) {
    const { groundShare, overBase, G, ground, basements, geo, bldg, lvl, grossArea, extLen, intLen, bearIntLen, openArea, g0, nf, B, foot0, per0, fnd, onBasement } = X;
    const { out, add } = collector();
    if (ground.length) {
      const fEl = [{ k: 'walls', li: g0, ext: true }, { k: 'walls', li: g0, bear: true }];
      // TK-110: virš rūsio sienos remiasi į rūsio sienas (PAM-05) – juostiniai pamatai tik likusiai daliai
      // e1230: vidinių sienų ilgis – laisvas (bearIntLen), todėl ir virš rūsio atimama ta pati laisvo ilgio dalis, ne ašių ilgis (su-rusiu 21,9 → 22,6 m)
      const onB = basements.length ? geo[g0].walls.filter((w) => bldg(w) && (w.ext || N.isBearingWall(w))).reduce((s, w) => { const o = onBasement(w); return s + (w.ext ? o : o * (X.freeLen(g0, w) / Math.max(1, G.dist(w.a, w.b)))); }, 0) : 0;
      const spp = fnd === 'PAM-02' && basements.length ? p.rooms.filter((r) => r.level === g0 && !N.isOutdoor(r) && r.pts.length >= 3).reduce((s, r) => s + (G.absArea(r.pts) / 1e4) * (1 - overBase(r.pts)), 0) : foot0;
      if (fnd === 'PAM-01') add('found', 'PAM-01', +Math.max(0, per0 + bearIntLen(g0) - onB).toFixed(1), { name: 'Juostiniai pamatai (išorės ir laikančios sienos)', b: B(`išorinių sienų perimetras ${nf(per0)} m + laikančios vidinės sienos (≥ 15 cm) ${nf(bearIntLen(g0))} m${onB > 0 ? ` − ant rūsio sienų (rūsio pamatai) ${nf(onB)} m` : ''}`, fEl) });
      else if (fnd === 'PAM-02') add('found', 'PAM-02', +spp.toFixed(1), { b: B(`pirmo aukšto plotas iki sienų ašių ${nf(foot0)} m²${foot0 - spp > 0.05 ? ` − dalis virš rūsio ${nf(foot0 - spp)} m²` : ''}`, [{ k: 'level', li: g0 }]) });
      // S5: su rūsiu poliai neskaičiuojami (pamatai – rūsio sienos ir plokštė, PAM-05…07); N.Core.piles tada grąžina tuščią sąrašą
      else if (!basements.length) { const PL = N.Core.piles(p); add('found', 'PAM-03', PL.list.length, { name: 'Poliniai pamatai (kas ≤ 2,2 m)', b: B(`polių išdėstymas (N.Core.piles – tas pats pamatų plane ir 3D): ${PL.walls} laikančios sienos, ${nf(PL.len)} m, poliai sienų galuose ir kas ≤ ${nf(PL.spacing / 100)} m = ${PL.list.length} vnt.`, fEl) }); }
      // grindų ant grunto šiltinimas (be rūsio): ŠPP kainoje 30 cm, grindų pagrinde 15 cm
      // e1230: su rūsiu – rūsio grindys ir pirmo aukšto dalis ne virš rūsio (anksčiau papildomo šiltinimo rūsiui nebuvo, nors sluoksniuose ir U jis yra)
      const If = N.insulOf(p);
      const gr = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3 && groundShare(r) > 0), netG = (f) => gr.filter(f).reduce((s, r) => s + N.Core.areas.roomNetArea(p, r) * groundShare(r), 0);
      const fa1 = netG((r) => r.level === g0), faB = netG((r) => r.level < 0);
      if (basements.length && fnd === 'PAM-02') { if (faB > 0.05 && If.floor > 15) add('interior', 'SIL-05', +faB.toFixed(1), { b: B(`rūsio grindų plotas ${nf(faB, 1)} m² × papildomas storis (${If.floor} − 15) ÷ 5 cm`, [{ k: 'level', li: basements[0] }]), mult: (If.floor - 15) / 5, hmult: (If.floor - 15) / 5, name: `Rūsio grindų šiltinimas 15 → ${If.floor} cm`, level: basements[0] }); }
      // e1230: po grindimis ant grunto – smėlis 200 mm ir betono pagrindas 100 mm (sluoksniai N.Statyb „Grindys ant grunto“); rūsyje betono pagrindo vieta – plokštė PAM-07
      const sa = fnd === 'PAM-02' ? faB : fa1 + faB;
      if (sa > 0.05) add('found', 'PAM-11', +sa.toFixed(1), { b: B(`grindų ant grunto plotas ${nf(sa, 1)} m²${faB > 0.05 ? ` (iš jų rūsyje ${nf(faB, 1)} m²)` : ''} × 200 mm sutankinto smėlio`, [{ k: 'level', li: g0 }]) });
      if (fnd !== 'PAM-02' && fa1 > 0.05) add('found', 'PAM-12', +fa1.toFixed(1), { b: B(`pirmo aukšto grindų ant grunto plotas ${nf(fa1, 1)} m² × 100 mm betono`, [{ k: 'level', li: g0 }]) });
      if (!(basements.length && fnd === 'PAM-02') && If.floor !== If.floor0) {
        const fa = fnd === 'PAM-02' ? spp : fa1 + faB;
        add(fnd === 'PAM-02' ? 'found' : 'interior', fnd === 'PAM-02' ? 'SIL-06' : 'SIL-05', +fa.toFixed(1), { b: B(`${fnd === 'PAM-02' ? 'pirmo aukšto plotas iki sienų ašių' : faB > 0.05 ? 'grindų ant grunto plotas (rūsys ir pirmo aukšto dalis ne virš rūsio)' : 'pirmo aukšto grindų plotas'} ${nf(fa, 1)} m² × papildomas storis (${If.floor} − ${If.floor0}) ÷ 5 cm`, [{ k: 'level', li: g0 }]), mult: (If.floor - If.floor0) / 5, hmult: (If.floor - If.floor0) / 5, name: `Grindų ant grunto šiltinimas ${If.floor0} → ${If.floor} cm`, level: g0 });
      }
    }
    basements.forEach((i) => {
      const a = grossArea(i), L = lvl(i), per = extLen(i);
      const lE = [{ k: 'level', li: i }], wE = [{ k: 'walls', li: i, ext: true }], hh = (L.height + L.slab) / 100;
      // TK-111 (TIKSLUMAS): iškasa – bent rūsio išorinio kontūro (statybinio) plotas, ne ašių
      const aOut = N.Core.areas.levelGross ? N.Core.areas.levelGross(p, i) : a;
      add('found', 'PAM-04', +(aOut * ((L.height + L.slab + 40) / 100)).toFixed(1), { level: i, b: B(`rūsio išorinio kontūro plotas ${nf(aOut)} m² × gylis (aukštas + perdanga + 0,4 m pagrindas) ${nf((L.height + L.slab + 40) / 100)} m`, lE) });
      add('found', 'PAM-05', +(per * hh).toFixed(1), { level: i, b: B(`rūsio perimetras ${nf(per)} m × aukštis ${nf(hh)} m`, wE) });
      // TK-102 (TIKSLUMAS): hidroizoliacija – išoriniame rūsio sienų paviršiuje (kampuose iki paviršių sankirtos), ne ašimis
      const perO = C.facade && C.facade.faceSpan ? geo[i].walls.filter((w) => bldg(w) && w.ext).reduce((s, w) => { const f = C.facade.faceSpan(p, i, w); return s + (f ? Math.max(0, f.s1 - f.s0) : G.dist(w.a, w.b)); }, 0) / 100 : per;
      add('found', 'PAM-06', +(perO * hh).toFixed(1), { level: i, b: B(`rūsio išorinis perimetras (išorinis sienų paviršius) ${nf(perO)} m × aukštis ${nf(hh)} m`, wE) });
      add('found', 'PAM-07', +a.toFixed(1), { level: i, b: B(`rūsio grindų plokštė = rūsio plotas ${nf(a)} m²`, lE) });
      // e1230: rūsio sienų padas – tas pats skerspjūvis kaip pjūvyje ir pamatų modelyje (sienos storis + 0,3 m) × 0,3 m; tik po žemiausio aukšto sienomis
      if (i === Math.min(...basements)) {
        const we = ((p.settings && p.settings.extWall) || 40) / 100, bw = geo[i].walls.filter((w) => bldg(w) && !w.ext && N.isBearingWall(w)), Lb = bearIntLen(i);
        const vb = bw.reduce((s, w) => s + (X.freeLen(i, w) / 100) * ((w.t || 0) / 100 + 0.3) * 0.3, 0), ve = per * (we + 0.3) * 0.3;
        add('found', 'PAM-10', +(ve + vb).toFixed(2), { level: i, b: B(`rūsio išorinės sienos ${nf(per)} m × (${nf(we)} + 0,30) × 0,30 m${vb > 0 ? ` + laikančios vidinės ${nf(Lb)} m × (storis + 0,30) × 0,30 m = ${nf(vb)} m³` : ''} (matmenys – prielaida, tikslina konstruktorius)`, wE) });
      }
      // e1230: laikančios (≥ 15 cm) – 17,5 cm blokeliai, plonos pertvaros – 11,5 cm
      const iw = geo[i].walls.filter((w) => bldg(w) && !w.ext), H = L.height / 100;
      [true, false].forEach((thick) => {
        const ws = iw.filter((w) => (w.t || 0) >= 15 === thick), len = ws.reduce((s, w) => s + X.freeLen(i, w), 0) / 100, op = geo[i].openings.filter((x) => ws.includes(x.wall)).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
        add('found', 'SIE-06', +Math.max(0, len * H - op).toFixed(1), Object.assign({ name: 'Rūsio vidinės sienos' + (thick ? ' (17,5 cm)' : ' (11,5 cm)'), level: i, b: B(`vidinių sienų laisvas ilgis (tarp sienų paviršių) ${nf(len)} m × aukštis ${nf(H)} m − angos ${nf(op)} m²`, [{ k: 'walls', li: i, ext: false }]) }, thick ? N.SIE06.thick : {}));
      });
    });
    return out;
  }

  function shell(p, X) {
    const { G, ex, bldg, ground, basements, geo, lvl, grossArea, extLen, intLen, bearIntLen, openArea, nf, B, freeLen, freeOf } = X;
    const { out, add } = collector();
    const struct = ex.structure || 'SIE-01';
    const part = ex.partition || 'SIE-05';
    const slab = ex.slabType || 'PER-01';
    let extWallArea = 0, lintels = 0, lintI = 0, nLintI = 0; // T47: lintI – sąramos angoms laikančiose vidinėse sienose
    const BIGO = new Set(N.Core && N.Core.Structure && N.Core.Structure.bigOpenings ? N.Core.Structure.bigOpenings(p).map((q) => q.o.id) : []); // TK-605: angos > 2,4 m laikančiose sienose – SIJ-01, ne SIE-07
    ground.forEach((i, k) => {
      const L = lvl(i);
      const h = (L.height + (k < ground.length - 1 ? L.slab : 25)) / 100;
      // TK-251 (TIKSLUMAS): frontonai – mūras iki stogo, tas pats plotas kaip fasade. Pastogės aukštas: sienelė + pilni frontonai iki stogo
      // (Attic.extAreas, išorinio paviršiaus profilis); kitas aukštas: ilgis × aukštis + frontonų trikampiai virš jo (N.Core.facade.gableList, RoofGeo)
      const AKs = N.Attic && N.Attic.info(p);
      const atticI = !!(AKs && AKs.li === i);
      const gbl = !atticI && C.facade && C.facade.gableList ? C.facade.gableList(p).filter((g) => g.li === i).reduce((s, g) => s + g.area, 0) : 0;
      const grossE = atticI ? N.Attic.extAreas(p, 99999).wall : extLen(i) * h + gbl;
      const ea = Math.max(0, grossE - openArea(i, true));
      extWallArea += grossE - openArea(i, true);
      add('shell', struct, +ea.toFixed(1), { sub: 'shell:' + i, level: i, name: (N.STRUCTURES[struct] || 'Išorinės sienos') + ' – ' + N.levelName(i),
        b: B(atticI ? `pastogės išorinės sienos iki stogo (pusaukštė sienelė + pilni frontonai) ${nf(grossE)} m² − išorinės angos ${nf(openArea(i, true))} m²` : `išorinių sienų ilgis ${nf(extLen(i))} m × aukštis ${nf(h)} m (aukštas + perdanga)${gbl > 0 ? ` + frontonai iki stogo ${nf(gbl)} m²` : ''} = ${nf(grossE)} m² − išorinės angos ${nf(openArea(i, true))} m²`, [{ k: 'walls', li: i, ext: true }]) });
      // T34: laikančios vidinės sienos (N.isBearingWall – ≥ 15 cm arba pažymėtos laikančiomis, p.struct.bear) – mūrinės (SIE-06), likusios – pertvaros
      const bIL = bearIntLen(i), pIL = Math.max(0, intLen(i) - bIL);
      const opI = (bear) => geo[i].openings.filter((x) => bldg(x.wall) && !x.wall.ext && N.isBearingWall(x.wall) === bear).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
      // TK-252 (TIKSLUMAS): pastogėje vidinės sienos – tik iki nuožulnių lubų (lubų aukštis sienos ašies linijoje, Attic.wallProfile 'ceil')
      const wSurf = (w) => {
        const fr = freeOf(i, w);
        if (!atticI) return (fr.len / 100) * (L.height / 100);
        let a = 0;
        fr.parts.forEach(([s0, s1]) => { const pr = N.Attic.wallProfile(p, w.a, w.b, 0, L.height, s0, s1, 'ceil'); for (let k = 1; k < pr.length; k++) a += ((pr[k].top + pr[k - 1].top) / 2) * (pr[k].s - pr[k - 1].s); });
        return a / 1e4;
      };
      const pA = atticI ? geo[i].walls.filter((w) => bldg(w) && !w.ext && !N.isBearingWall(w)).reduce((s, w) => s + wSurf(w), 0) : pIL * (L.height / 100);
      const ia = Math.max(0, pA - (bIL > 0 ? opI(false) : openArea(i, false)));
      add('shell', part, +ia.toFixed(1), { sub: 'shell:' + i, level: i, name: (N.PARTITIONS[part] || 'Pertvaros') + ' – ' + N.levelName(i),
        b: B(`vidinių ${bIL > 0 ? 'nelaikančių ' : ''}sienų laisvas ilgis (tarp sienų paviršių) ${nf(pIL)} m × ${atticI ? `aukštis iki nuožulnių lubų (≤ ${nf(L.height / 100)} m)` : `aukštis ${nf(L.height / 100)} m`} = ${nf(pA)} m² − vidaus angos ${nf(bIL > 0 ? opI(false) : openArea(i, false))} m²`, [{ k: 'walls', li: i, ext: false }]) });
      // S5: laikančios vidinės sienos įkainojamos pagal sienos tipą (rinkinį, N.Core.walls): laikantis rinkinys – jo kodas (ASM-INT-SIL175 → SIE-06,
      // išorinis rinkinys vidinei sienai → SIE-01…04); nelaikantis rinkinys (GK), bet siena laikanti (≥ 15 cm ar pažymėta) – ASM-INT-SIL175 (SIE-06)
      if (bIL > 0) {
        const CW = N.Core && N.Core.walls, asmCode = (A) => (A && A.bearing ? A.partition || A.structure : null);
        const codeOf = (w) => asmCode(CW && w.asm ? CW.asm(w.asm) : null) || asmCode(CW ? CW.asm('ASM-INT-SIL175') : null) || 'SIE-06';
        const byCode = new Map();
        geo[i].walls.filter((w) => bldg(w) && !w.ext && N.isBearingWall(w)).forEach((w) => {
          const c = codeOf(w), o = byCode.get(c) || { len: 0, op: 0, a: 0 };
          o.len += freeLen(i, w) / 100; // TK-101: laisvas ilgis
          o.a += wSurf(w); // TK-252: pastogėje – iki nuožulnių lubų
          o.op += geo[i].openings.filter((x) => x.wall === w).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
          byCode.set(c, o);
        });
        byCode.forEach((o, c) => add('shell', c, +Math.max(0, o.a - o.op).toFixed(1), Object.assign(c === 'SIE-06' ? { add: N.SIE06.thick.add, mats: N.SIE06.thick.mats } : {}, { sub: 'shell:' + i, level: i,
          name: 'Vidinės laikančios sienos – ' + (c === 'SIE-06' ? 'mūrinės' : String(N.STRUCTURES[c] || c).toLowerCase()) + ' – ' + N.levelName(i),
          b: B(`laikančių vidinių sienų (${c}) laisvas ilgis ${nf(o.len)} m × ${atticI ? 'aukštis iki nuožulnių lubų' : `aukštis ${nf(L.height / 100)} m`} = ${nf(o.a)} m² − angos jose ${nf(o.op)} m² (pamatai po jomis – pamatų eilutėje)`, [{ k: 'walls', li: i, bear: true }]) })));
      }
      geo[i].openings.forEach((x) => { if (BIGO.has(x.o.id)) return; if (x.wall && x.wall.ext) lintels += (x.o.w + 50) / 100; else if (bldg(x.wall) && N.isBearingWall(x.wall)) { lintI += (x.o.w + 50) / 100; nLintI++; } });
    });
    // V2-E5 (S1): perdangos – N.Core.Structure.slabLines (D.slabs): tarpaukštinės ir virš rūsio kaip iki šiol + viršutinio aukšto lubos, plokščio stogo plokštė
    if (N.Core && N.Core.Structure && N.Core.Structure.slabLines) N.Core.Structure.slabLines(p, add, B);
    else {
      ground.forEach((i) => { if (i > 0) add('shell', slab, +grossArea(i).toFixed(1), { sub: 'slab:' + i, level: i, name: (N.SLABS[slab] || 'Perdanga') + ' po ' + N.levelName(i).toLowerCase(), b: B(`${N.levelName(i)} – plotas iki sienų ašių ${nf(grossArea(i))} m²`, [{ k: 'level', li: i }]) }); });
      basements.forEach((i) => { if (ground.length && i === -1) add('found', slab, +grossArea(i).toFixed(1), { name: 'Perdanga virš rūsio', level: i, b: B(`rūsio plotas iki sienų ašių ${nf(grossArea(i))} m²`, [{ k: 'level', li: i }]) }); });
    }
    // T34: sijos ir kolonos (tarpatramio pasiūlymai, tarpatramis.js)
    if (N.Core && N.Core.Structure && (p.supports || []).length) N.Core.Structure.estLines(p, add, B);
    if (BIGO.size) N.Core.Structure.lintelLines(p, add, B); // TK-605
    { const lo = []; ground.forEach((i) => geo[i].openings.forEach((x) => { if (x.wall && x.wall.ext && !BIGO.has(x.o.id)) lo.push({ k: 'opening', id: x.o.id }); }));
      ground.forEach((i) => geo[i].openings.forEach((x) => { if (x.wall && !x.wall.ext && bldg(x.wall) && N.isBearingWall(x.wall) && !BIGO.has(x.o.id)) lo.push({ k: 'opening', id: x.o.id }); }));
      add('shell', 'SIE-07', +(lintels + lintI).toFixed(1), { b: B(`Σ (angos plotis + 0,5 m atramoms): ${lo.length - nLintI} išorinės angos ${nf(lintels, 1)} m${nLintI ? ` + ${nLintI} angos laikančiose vidinėse sienose ${nf(lintI, 1)} m` : ''}${BIGO.size ? `; ${BIGO.size} ${BIGO.size === 1 ? 'anga' : 'angos'} > 2,4 m laikančiose sienose – plieninės sijos (SIJ-01)` : ''}`, lo) }); }
    // P (Architektūra): namų lifto šachta per kelis aukštus (N.Lift, p-architektura-formos.js) – liftas vieną kartą (daikto eilutė), šachta čia
    if (N.Lift && N.Lift.lines) N.Lift.lines(p).forEach((l) => add(l.stage, l.id, l.qty, { name: l.name, level: l.level, b: B(l.basis, l.el) }));
    return out;
  }

  function roof(p, X) {
    const { S, ground, nf, B } = X;
    const { out, add } = collector();
    const R = p.roof || {};
    const rt = N.ROOF_TYPES[R.type] || N.ROOF_TYPES.gable;
    const RQ = N.RoofGeo ? N.RoofGeo.quantities(p) : null; // roofgeo.js – tas pats stogų modelis kaip 3D ir brėžiniuose
    const MQ = RQ && RQ.main;
    // CED-11: gegnės, lotos, plėvelės – atskiromis eilutėmis; bendroje „Stogo konstrukcija“ eilutėje lieka 75 % kainos
    // (murlotai, garo izoliacija, tvirtinimai, montavimas). Prielaida: išskaidytos medžiagos ≈ 25 % STO kainos – TODO-patikrinti.
    const ST = N.RoofGeo && N.RoofGeo.structure ? N.RoofGeo.structure(p) : null;
    const STK_REM = 0.75;
    const stOf = (id) => (ST ? ST.roofs.find((r) => r.id === id) : null);
    const RB = (f) => ({ f, el: [{ k: 'roof' }] }); // GRK-13: stogo eilučių pagrindimas
    const structRows = (id, sfx) => {
      const r = stOf(id);
      if (!r || !r.rafters.n) return;
      const fm = (v, d) => N.fmtN(v, d);
      if (r.approx) sfx += ' – apytiksliai: įstrižas kontūras, kiekis pagal stogo plotą (prielaida – tikslinama)'; // T61
      const rb = RB(`stogo konstrukcijos modelis (RoofGeo.structure): ${r.rafters.n} gegnės ${r.sec.name}, bendras ilgis ${fm(r.rafters.len, 1)} m, žingsnis ${r.step} cm`);
      add('roof', 'STK-01', +r.m3.toFixed(2), { b: rb, name: `Gegnės ${r.sec.name} kas ${r.step} cm – ${r.rafters.n} vnt, ${fm(r.rafters.len, 0)} m` + (r.hips.n || r.valleys.n ? '; ' + [r.hips.n ? `briaunų ${r.hips.n}` : '', r.valleys.n ? `slėnių ${r.valleys.n}` : ''].filter(Boolean).join(' ir ') + ` sijos ${r.hsec.name}, ${fm(r.hips.len + r.valleys.len, 1)} m` : '') + sfx });
      add('roof', 'STK-02', +r.battens.toFixed(0), { b: RB(`lotos: šlaitų plotas ÷ lotų žingsnis ${Math.round(r.battenStep * 100)} cm`), name: `Lotos 25×50 kas ${Math.round(r.battenStep * 100)} cm` + sfx });
      add('roof', 'STK-03', +r.counter.toFixed(0), { b: RB('kontrlotos: ant kiekvienos gegnės per visą jos ilgį'), name: 'Kontrlotos 25×50 (ant gegnių)' + sfx });
      add('roof', 'STK-04', +r.membrane.toFixed(1), { b: RB('difuzinė plėvelė: šlaitų plotas × 1,10 (užlaidos)'), name: 'Difuzinė plėvelė (+10 % užlaidoms)' + sfx });
    };
    /* Stogo linijos: kraigai, briaunos, slėniai, apskardos, parapetų skarda, įlajos */
    const roofLines = (q, sfx) => {
      const r1 = (v) => +v.toFixed(1);
      if (q.ridge + q.hip + q.top >= 0.5) add('roof', 'STD-21', r1(q.ridge + q.hip + q.top), { b: RB('kraigų, briaunų ir viršutinių kraštų ilgis iš stogo modelio'), name: 'Kraigai ir briaunos' + sfx });
      if (q.valley >= 0.3) add('roof', 'STD-20', r1(q.valley), { b: RB('slėnių ilgis iš stogo modelio'), name: 'Slėnių latakai' + sfx });
      if (q.flash >= 0.3) add('roof', 'STD-19', r1(q.flash), { b: RB('sandūrų su aukštesne siena ilgis iš stogo modelio'), name: 'Sandūros su aukštesne siena apskarda' + sfx });
      if (q.rake >= 0.5) add('roof', 'STD-22', r1(q.rake), { b: RB('frontonų kraštų (vėjalenčių) ilgis iš stogo modelio'), name: 'Vėjalentės ir frontonų kraštų skarda' + sfx });
      if (q.coping >= 0.3) add('roof', 'STD-18', r1(q.coping), { b: RB('parapetų ilgis iš stogo modelio'), name: 'Parapeto skarda' + sfx });
      if (q.drains) { add('roof', 'STD-16', q.drains, { b: RB('įlajų skaičius pagal plokščio stogo plotą (stogo modelis)'), name: 'Plokščio stogo įlajos' + sfx }); add('roof', 'STD-17', 1, { name: 'Avarinis persipylimas per parapetą' + sfx }); }
    };
    if (ground.length) {
      const top = N.topLevel(p);
      const rects = N.coverRects(N.RoofGeo ? N.RoofGeo.mainPolys(p) : N.levelPolys(p, top));
      const grow = S.extWall / 2 + (rt.pitched && R.type !== 'barn' ? R.overhang || 0 : 0);
      let plan = 0, per = 0;
      rects.forEach((r) => {
        const w = (r[2] - r[0] + 2 * grow) / 100, d = (r[3] - r[1] + 2 * grow) / 100;
        plan += w * d; per += 2 * (w + d);
      });
      const pitch = ((N.RoofGeo && N.RoofGeo.effPitch ? N.RoofGeo.effPitch(R) : R.pitch || 35) * Math.PI) / 180; // T24: tas pats nuolydis kaip geometrijoje
      let surf = rt.pitched ? plan / Math.cos(pitch) : plan;
      if (R.type === 'mansard') {
        // kaip 3D: apatinis šlaitas 72° iki ~1,7 m, viršuje 18° keturšlaitis
        const t72 = Math.tan((72 * Math.PI) / 180), s72 = Math.sin((72 * Math.PI) / 180), c18 = Math.cos((18 * Math.PI) / 180);
        surf = 0;
        rects.forEach((r) => {
          const w = (r[2] - r[0] + 2 * grow) / 100, d = (r[3] - r[1] + 2 * grow) / 100;
          const h1 = (N.Attic && N.Attic.info(p) && N.Attic.mansardH1(p, Math.min(r[2] - r[0], r[3] - r[1]) + S.extWall)) || Math.min(1.7, (Math.min(w, d) / 2) * t72 * 0.6), ins = h1 / t72;
          surf += (2 * (w + d) - 4 * ins) * (h1 / s72) + ((w - 2 * ins) * (d - 2 * ins)) / c18;
        });
      }
      if (MQ) { plan = MQ.plan; surf = MQ.area; if (rt.flat) per = MQ.coping || per; }
      // T61: įstrižas kontūras – plotas iš daugiakampio (ne tylus 0), eilutės žymimos „apytiksliai“
      const LA = !MQ && RQ && RQ.legacyApprox;
      if (LA) {
        plan = LA.plan; per = LA.perOffExt; surf = plan / Math.cos(pitch);
        if (R.type === 'mansard') { const a = Math.sqrt(plan), h1 = Math.min(1.7, (a / 2) * Math.tan(72 * Math.PI / 180) * 0.6), ins = h1 / Math.tan(72 * Math.PI / 180); surf = (4 * a - 4 * ins) * (h1 / Math.sin(72 * Math.PI / 180)) + ((a - 2 * ins) ** 2) / Math.cos(18 * Math.PI / 180); } // prielaida: kaip to paties ploto kvadratui
      }
      const ax = (MQ && MQ.approx) || LA ? ' – apytiksliai: įstrižas kontūras, plotas iš daugiakampio (prielaida – tikslinama)' : '';
      if (plan > 0.1) {
      const stM = (MQ ? MQ.pitched : rt.pitched && !LA) && stOf('main'); // T64: ir drugelio / mansardinis (RoofGeo.legacyFaces)
      const rB = B(`stogo šlaitų plotas ${nf(surf)} m² (plane ${nf(plan)} m², nuolydis ${Math.round(((N.RoofGeo && N.RoofGeo.effPitch ? N.RoofGeo.effPitch(R) : R.pitch) || 0) * 10) / 10}°, su karnizais) – iš to paties stogo modelio kaip 3D ir brėžiniuose${ax}`, [{ k: 'roof' }]);
      add('roof', rt.price, +surf.toFixed(1), { mult: (rt.mult || 1) * (stM ? STK_REM : 1), tag: stM ? 'stk' : null, name: 'Stogo konstrukcija – ' + rt.name.toLowerCase() + (stM ? ' (murlotai, garo izoliacija, tvirtinimai, montavimas)' : '') + ax, b: rB });
      const Ir = N.insulOf(p);
      if (Ir.roof !== Ir.roof0) add('roof', rt.flat ? 'SIL-05' : 'SIL-04', +(rt.flat ? plan : surf).toFixed(1), { b: RB(`stogo plotas ${N.fmtN(rt.flat ? plan : surf, 1)} m² × papildomas storis (${Ir.roof} − ${Ir.roof0}) ÷ 5 cm sluoksniai`), mult: (Ir.roof - Ir.roof0) / 5, hmult: (Ir.roof - Ir.roof0) / 5, name: `Stogo šiltinimas ${Ir.roof0} → ${Ir.roof} cm` });
      let cover = N.MAT[R.cover] || N.MAT['roof-concrete-graphite'];
      if (rt.flat && !cover.flat) cover = N.MAT[rt.green ? 'roof-green' : 'roof-pvc-grey'];
      if (rt.green) cover = N.MAT['roof-green'];
      add('roof', cover.price, +surf.toFixed(1), { mult: cover.mult, name: 'Stogo danga – ' + cover.short.toLowerCase() + (stM && stM.tiles ? ` (~${stM.tiles} čerpių)` : stM && stM.sheets ? ` (lakštų ${N.fmtN(stM.sheets, 1)} m² su užlaidomis)` : ''), b: rB });
      if (rt.terrace) {
        add('roof', 'STD-08', +(plan * 0.85).toFixed(1), { b: RB(`stogo terasos danga: stogo plotas plane ${nf(plan)} m² × 0,85 (be parapetų ir technikos zonų – prielaida)`) });
        add('roof', 'STO-07', +per.toFixed(1), { b: RB(`turėklai: stogo perimetras ${nf(per)} m`) });
      }
      add('roof', 'STD-09', +(MQ && MQ.pitched ? MQ.eave : rt.pitched ? per * 0.6 : per * 0.3).toFixed(1), { b: RB(MQ && MQ.pitched ? `latakai: karnizų ilgis ${N.fmtN(MQ.eave, 1)} m (stogo modelis)` : 'latakai: stogo perimetras × dalis su karnizais') });
      if (MQ) roofLines(MQ, '');
      if (stM) structRows('main', '');
      }
      // Atskiri stogai (priestatas, garažas) – roofgeo.js
      (RQ ? RQ.parts : []).forEach((q) => {
        if (!(q.area > 0.3)) return;
        const nm = ' (' + N.RoofGeo.partLabel(p, q.R).toLowerCase() + ')';
        const price = q.flat ? (q.finish === 'terrace' ? 'STO-06' : 'STO-04') : q.type === 'shed' ? 'STO-03' : q.type === 'hip' ? 'STO-02' : 'STO-01';
        const stP = !q.flat && stOf(q.id);
        const axP = q.approx ? ' – apytiksliai: įstrižas kontūras, plotas iš daugiakampio (prielaida – tikslinama)' : '';
        add('roof', price, +q.area.toFixed(1), { mult: stP ? STK_REM : 1, tag: stP ? 'stk' : null, name: 'Atskiras stogas' + nm + axP, b: B(`atskiro stogo plotas ${nf(q.area)} m² (plane ${nf(q.plan)} m²) – iš stogo modelio${axP}`, [{ k: 'roof' }]) });
        const Ip = N.insulOf(p);
        if (Ip.roof !== Ip.roof0) add('roof', q.flat ? 'SIL-05' : 'SIL-04', +q.plan.toFixed(1), { b: RB(`atskiro stogo plotas plane ${N.fmtN(q.plan, 1)} m² × (${Ip.roof} − ${Ip.roof0}) ÷ 5 cm`), mult: (Ip.roof - Ip.roof0) / 5, hmult: (Ip.roof - Ip.roof0) / 5, name: `Stogo šiltinimas ${Ip.roof0} → ${Ip.roof} cm` + nm });
        if (q.flat) {
          if (q.finish === 'green') add('roof', 'STD-07', +q.area.toFixed(1), { name: 'Žalias stogas' + nm });
          else if (q.finish === 'terrace') { add('roof', 'STD-08', +(q.area * 0.85).toFixed(1), { name: 'Terasos danga ant stogo' + nm, b: RB(`atskiro stogo plotas ${N.fmtN(q.area, 1)} m² × 0,85`) }); add('roof', 'STO-07', +q.coping.toFixed(1), { b: RB(`turėklai: parapeto ilgis ${N.fmtN(q.coping, 1)} m`) }); }
          else add('roof', 'STD-06', +q.area.toFixed(1), { name: 'PVC membrana' + nm });
          add('roof', 'STD-27', +(q.coping * 0.3).toFixed(1), { name: 'Lietvamzdžiai' + nm });
        } else {
          let cv = N.MAT[(q.R && q.R.cover) || R.cover];
          if (!cv || cv.flat) cv = N.MAT['roof-concrete-graphite'];
          add('roof', cv.price, +q.area.toFixed(1), { b: RB(`atskiro stogo šlaitų plotas ${N.fmtN(q.area, 1)} m²`), mult: cv.mult, name: 'Stogo danga – ' + cv.short.toLowerCase() + nm });
          if (q.eave >= 0.5) add('roof', 'STD-09', +q.eave.toFixed(1), { b: RB(`karnizų ilgis ${N.fmtN(q.eave, 1)} m`), name: 'Latakai' + nm });
        }
        roofLines(q, nm);
        if (stP) structRows(q.id, nm);
      });
      // Atviros žemesnių aukštų dalys
      ground.forEach((i) => {
        if (i === top) return;
        // E9: atviros dalies įrašas iš stogų modelio (N.RoofGeo.exposed – tas pats kaip 3D buildExposed ir covers); be jo – senas skaičiavimas
        let a = 0, pp = 0;
        if (N.RoofGeo && N.RoofGeo.exposed) { const E = N.RoofGeo.exposed(p, i)[0]; if (E) { a = E.areaOut != null ? E.areaOut : E.area; pp = E.per; } } // TK-109: išoriniais matmenimis
        else {
          const ex2 = N.coverRects(N.RoofGeo ? N.RoofGeo.freePolys(p, i) : N.levelPolys(p, i), N.levelPolys(p, i + 1));
          // TK-109 (TIKSLUMAS): plotas išoriniais matmenimis – kraštinė prie lauko pastumiama per pusę išorinės sienos (iki išorinio paviršiaus),
          // kraštinė prie aukštesnio aukšto sienos – iki tos sienos išorinio paviršiaus (−t/2), siūlė su kita atvira dalimi – nekeičiama
          const lowP = N.levelPolys(p, i), upP = N.levelPolys(p, i + 1), hw = (S.extWall || 40) / 2;
          const sideOff = (q) => (!lowP.some((P) => N.G.inPoly(q, P)) ? hw : upP.some((P) => N.G.inPoly(q, P)) ? -hw : 0);
          ex2.forEach((r) => {
            const mx = (r[0] + r[2]) / 2, my = (r[1] + r[3]) / 2;
            const x0 = r[0] - sideOff([r[0] - 5, my]), x1 = r[2] + sideOff([r[2] + 5, my]), y0 = r[1] - sideOff([mx, r[1] - 5]), y1 = r[3] + sideOff([mx, r[3] + 5]);
            const w = Math.max(0, x1 - x0) / 100, d = Math.max(0, y1 - y0) / 100; a += w * d; pp += 2 * ((r[2] - r[0]) / 100 + (r[3] - r[1]) / 100);
          });
        }
        if (a < 0.5) return;
        const xB = B(`${N.levelName(i)}: neuždengta viršutiniu aukštu dalis išoriniais matmenimis ${nf(a)} m²`, [{ k: 'level', li: i }]);
        if (R.exposed === 'terrace') {
          add('roof', 'STO-06', +a.toFixed(1), { name: 'Terasa ant ' + N.levelName(i).toLowerCase() + ' stogo', b: xB });
          add('roof', 'STD-08', +a.toFixed(1), { b: xB });
          add('roof', 'STO-07', +(pp * 0.6).toFixed(1), { b: B(`turėklai: atviros dalies perimetras ${nf(pp)} m × 0,6 (be sienos pusės – prielaida)`, [{ k: 'level', li: i }]) });
        } else {
          add('roof', 'STO-04', +a.toFixed(1), { name: 'Plokščias stogas virš ' + N.levelName(i).toLowerCase(), b: xB });
          add('roof', 'STD-06', +a.toFixed(1), { b: xB });
        }
      });
    }
    if (C.facade && C.facade.roofLines) C.facade.roofLines(p).forEach((l) => out.push(l)); // MC: lietvamzdžių išvadai (R-GUT-DOWNPIPE)
    return out;
  }

  function terrain(p, X) {
    const { ground, basements, g0, nf, B, fnd } = X;
    const { out, add } = collector();
    if (N.Terrain && ground.length) {
      const ew = N.Terrain.earthworks(p);
      const tB = B('žemės darbų tūris iš sklypo reljefo (aukščio taškai) ir grindų altitudės – Terrain.earthworks', [{ k: 'site' }, { k: 'level', li: g0 }]);
      // TK-262: kartu su žeme po namu (grindų pagrindas −45 cm; ew.house) – ew.cutAll / ew.fillAll
      // D3 (TIKSLUMAS.md, savininko sprendimas 2026-12-20 – variantas B, sluoksnis 0,25 m): augalinį gruntą po namu jau nuima PAR-04, todėl iškasos po namu
      // tūris mažinamas pėdsakas × 0,25 m (ne daugiau nei iškasama toje vietoje). Tai jau daro Terrain.earthworks (ew.house.cut – be sluoksnio,
      // ew.house.topsoil – atmestas tūris); čia tik paaiškinimui – antrą kartą neatimama (2026-12-21: K ir L abu atėmė → iškasa po namu −2 × sluoksnis).
      // Senesnis terrain.js be house.topsoil – atimama čia, kaip anksčiau.
      const TOPSOIL_T = 0.25, inEw = !!(ew.house && ew.house.topsoil != null);
      const hTop = inEw ? ew.house.topsoil : ew.house && ew.house.cut > 0 ? Math.min(ew.house.cut, X.foot0 * TOPSOIL_T) : 0;
      const eC = (ew.cutAll != null ? ew.cutAll : ew.cut) - (inEw ? 0 : hTop), eF = ew.fillAll != null ? ew.fillAll : ew.fill;
      // B8: PAM-04 – tik rūsio iškasa (found); reljefo žemės darbai – APL-ZEM-01 (iškasa ir grunto išvežimas)
      if (eC >= 0.5) add('prep', 'APL-ZEM-01', +eC.toFixed(1), { name: 'Žemės darbai šlaite – iškasa ir išvežimas', b: hTop > 0 ? B(`žemės darbų tūris iš sklypo reljefo (aukščio taškai) ir grindų altitudės – Terrain.earthworks; atmesta augalinio grunto po namu ${nf(hTop, 1)} m³ (pėdsakas × 0,25 m – jau nuimta PAR-04)`, [{ k: 'site' }, { k: 'level', li: g0 }]) : tB });
      if (eF >= 0.5) add('prep', 'PAR-06', +eF.toFixed(1), { b: tB });
      const ws = N.Terrain.wallSummary(p);
      if (ws.A >= 0.5) add('found', 'PAM-08', +ws.A.toFixed(1), { b: B(`atraminių sienelių ilgis ${nf(ws.L, 1)} m × vid. aukštis ${nf(ws.hAvg / 100)} m`, [{ k: 'site' }]), name: `Atraminės g/b sienelės (aukščių skirtumas > ${N.Terrain.info(p).ret} cm): ${N.fmtN(ws.L, 1)} m, vid. aukštis ${N.fmtN(ws.hAvg / 100, 2)} m, iki ${N.fmtN(ws.hMax / 100, 2)} m` });
      // Aplinka, paruošimo pasiūlymas B (cokolinis aukštas): aukštesnio cokolio plotas žemoje pusėje – N.Terrain.prepOptions(p) q.plinth (aplinka.md)
      if ((p.site || {}).prep === 'B' && N.Terrain.prepOptions) {
        const po = N.Terrain.prepOptions(p), oB = po && po.options.find((o) => o.id === 'B');
        const pa = oB && oB.q ? +(oB.q.plinth || 0).toFixed(1) : 0;
        if (pa >= 0.1) add('found', 'PAM-08', pa, { b: B(`aukštesnio cokolio plotas žemoje namo pusėje ${nf(pa, 1)} m² (grunto lygis žemiau −45 cm palei išorines sienas) – sklypo paruošimas „Cokolinis aukštas“, N.Terrain.prepOptions`, [{ k: 'site' }]), name: `Aukštesnis g/b cokolis žemoje pusėje (cokolinis aukštas): ${N.fmtN(pa, 1)} m²` });
      }
      // pamatų gilinimas iki įšalo gylio / pakopiniai pamatai (CED-02)
      const FD = N.Terrain.foundation(p);
      // TK-110: dalinis rūsys – juostiniai pamatai be rūsio gilinami iki įšalo kaip namo be rūsio (Terrain.foundation strip)
      const SP = basements.length && fnd === 'PAM-01' ? FD.strip : null;
      if (SP && SP.extraAvg >= 5 && SP.L > 0) add('found', 'PAM-01', +SP.L.toFixed(1), { b: B(`juostinių pamatų (be rūsio) ilgis ${nf(SP.L, 1)} m × gilinimas ${Math.round(SP.extraAvg)} cm ÷ 130 cm (tipinis pamatų aukštis) – iki įšalo gylio ${N.fmtN(FD.Hf / 100, 1)} m žemiau gretimos žemės`, [{ k: 'walls', li: g0, ext: true }]), mult: +(SP.extraAvg / 130).toFixed(3), tag: 'strip', name: `Pamatų be rūsio gilinimas iki įšalo gylio ${N.fmtN(FD.Hf / 100, 1)} m – +${Math.round(SP.extraAvg)} cm` });
      if ((fnd === 'PAM-01' || basements.length) && FD.extraAvg >= 5 && FD.L > 0) add('found', 'PAM-01', +FD.L.toFixed(1), { b: B(`gilinamų pamatų ilgis ${nf(FD.L, 1)} m × vid. gilinimas ${Math.round(FD.extraAvg)} cm ÷ 130 cm (tipinis pamatų aukštis) – iš reljefo ir įšalo gylio`, [{ k: 'walls', li: g0, ext: true }]), mult: +(FD.extraAvg / 130).toFixed(3), name: (FD.stepped ? `Pakopiniai pamatai (${FD.steps} ${N.ltPlural(FD.steps, 'pakopa', 'pakopos', 'pakopų')})` : 'Pamatų gilinimas') + ` iki įšalo gylio ${N.fmtN(FD.Hf / 100, 1)} m – vid. +${Math.round(FD.extraAvg)} cm` });
    }
    return out;
  }

  function facade(p, X) {
    if (C.facade && C.facade.takeoff) { // Modulis C (MC): fasado zonos – core/facade.js; žemiau – atsarginis kelias
      const fl = C.facade.takeoff(p, X), fa = fl.filter((l) => l.stage === 'facade' && l.unit !== 'm' && /^(FAS-0[1-4]|FAS-0[7-9]|FAS-1[0-2])/.test(l.code) && l.qty > 0).reduce((a2, l) => a2 + l.qty, 0);
      if (fa > 0.5) { const b = X.B(`fasado apdailos plotas ${X.nf(fa)} m² – pastoliai (montavimas, nuoma ~ 3 mėn., išmontavimas; S4 KRITIKAS 2125)`, [{ k: 'facade' }]); fl.push({ stage: 'facade', code: 'PAR-09', qty: +fa.toFixed(1), unit: undefined, basis: b, el: b.el, name: 'Fasado pastoliai', opts: { b, name: 'Fasado pastoliai' } }); }
      return fl;
    }
    const { G, ex, ground, geo, lvl, extLen, openArea, g0, nf, B, per0 } = X;
    const { out, add } = collector();
    const R = p.roof || {};
    const RQ = N.RoofGeo ? N.RoofGeo.quantities(p) : null;
    const MQ = RQ && RQ.main;
    if (ground.length) {
      const top = N.topLevel(p);
      let gable = 0;
      if (RQ && (MQ || RQ.parts.length)) gable = ((MQ && MQ.gable) || 0) + RQ.parts.reduce((s2, q) => s2 + (q.gable || 0), 0);
      if (!MQ && ['gable', 'barn'].includes(R.type)) {
        const rects = N.coverRects(N.levelPolys(p, top));
        const pitch = ((N.RoofGeo && N.RoofGeo.effPitch ? N.RoofGeo.effPitch(R) : R.pitch || 35) * Math.PI) / 180;
        rects.forEach((r) => {
          const s = Math.min(r[2] - r[0], r[3] - r[1]) / 100;
          gable += 2 * ((s / 2) * (s / 2) * Math.tan(pitch));
        });
      }
      const fac = N.MAT[ex.facade] || N.MAT['fac-plaster-white'];
      const up = ex.upper && N.MAT[ex.upper];
      ground.forEach((i, k) => {
        const L = lvl(i);
        const h = (L.height + (k < ground.length - 1 ? L.slab : 25)) / 100;
        const AKf = N.Attic && N.Attic.info(p);
        let a;
        if (AKf && AKf.li === i) a = Math.max(0, N.Attic.extAreas(p, 99999).facade - openArea(i, true)); // pastogė: su frontonais iki stogo
        else {
          a = Math.max(0, extLen(i) * h - openArea(i, true));
          if (i === top) a += gable;
        }
        const m = i >= 1 && up ? up : fac;
        // atskirai nudažytos išorinės sienos (3D dažymas): jų plotas – savo medžiaga
        const own = {};
        if (ex.wallFac && ex.wallFac.length && N.wallFacade && !(AKf && AKf.li === i)) geo[i].walls.forEach((w) => {
          const id = w.ext && N.wallFacade(p, i, w.a, w.b);
          if (!id || id === m.id) return;
          const op = geo[i].openings.filter((x) => x.wall === w).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
          own[id] = (own[id] || 0) + Math.max(0, (G.dist(w.a, w.b) / 100) * h - op);
        });
        const ownA = Math.min(a, Object.values(own).reduce((s, v) => s + v, 0));
        const fcB = B(AKf && AKf.li === i ? `pastogės fasadas su frontonais iki stogo − išorinės angos ${nf(openArea(i, true))} m² = ${nf(a)} m²` : `išorinių sienų ilgis ${nf(extLen(i))} m × aukštis ${nf(h)} m − išorinės angos ${nf(openArea(i, true))} m²${i === top && gable > 0 ? ` + frontonai ${nf(gable)} m²` : ''} = ${nf(a)} m²${ownA > 0 ? ` − atskirai dažytos sienos ${nf(ownA)} m²` : ''}`, [{ k: 'walls', li: i, ext: true }]);
        add('facade', m.price, +(a - ownA).toFixed(1), { mult: m.mult, name: 'Fasadas: ' + m.name.toLowerCase() + ' – ' + N.levelName(i), level: i, b: fcB });
        Object.entries(own).forEach(([id, wa]) => { const om = N.MAT[id]; add('facade', om.price, +wa.toFixed(1), { mult: om.mult, name: 'Fasadas: ' + om.name.toLowerCase() + ' – viena siena, ' + N.levelName(i), level: i }); });
        if (m.price !== 'FAS-01') add('facade', 'FAS-05', +a.toFixed(1), { level: i, b: fcB });
        // šiltinimo storis ir rūšis: FAS-01 / FAS-05 kainose – 20 cm; skirtumas – 5 cm sluoksniais
        const I = N.insulOf(p, m.price), T = N.INSUL_TYPES;
        if (I.type === I.defType) {
          if (I.wall !== I.wall0) add('facade', T[I.type].price, +a.toFixed(1), { b: B(`fasado plotas ${nf(a, 1)} m² × papildomas storis (${I.wall} − ${I.wall0}) ÷ 5 cm`, [{ k: 'walls', li: i, ext: true }]), mult: (I.wall - I.wall0) / 5, hmult: (I.wall - I.wall0) / 5, name: `Fasado šiltinimas: ${T[I.type].name.toLowerCase()} ${I.wall0} → ${I.wall} cm – ${N.levelName(i)}`, level: i });
        } else {
          add('facade', T[I.defType].price, +a.toFixed(1), { b: fcB, mult: -I.wall0 / 5, hmult: -I.wall0 / 5, name: `Fasado šiltinimas: be ${T[I.defType].name.toLowerCase()} ${I.wall0} cm – ${N.levelName(i)}`, level: i });
          add('facade', T[I.type].price, +a.toFixed(1), { b: B(`fasado plotas ${nf(a, 1)} m² × storis ${I.wall} ÷ 5 cm`, [{ k: 'walls', li: i, ext: true }]), mult: I.wall / 5, hmult: I.wall / 5, name: `Fasado šiltinimas: ${T[I.type].name.toLowerCase()} ${I.wall} cm – ${N.levelName(i)}`, level: i });
        }
      });
      add('facade', 'FAS-06', +(per0 * 0.5).toFixed(1), { b: B(`cokolis: išorinių sienų perimetras ${nf(per0)} m × 0,5 m`, [{ k: 'walls', li: g0, ext: true }]) });
    }
    return out;
  }

  function prep(p, X) {
    const { g0, nf, B, foot0, totalGross } = X;
    const { out, add } = collector();
    if (totalGross > 0) {
      add('prep', 'PAR-01', 1);
      add('prep', 'PAR-02', 1);
      add('prep', 'PAR-03', 1);
      add('prep', 'PAR-04', Math.round(foot0 * 1.6), { b: B(`pirmo aukšto plotas iki sienų ašių ${nf(foot0)} m² × 1,6 (nuimamas plotas su darbo zona aplink namą – prielaida)`, [{ k: 'level', li: g0 }]) });
      add('prep', 'PAR-05', 1);
      // 2026-12-21: sandarumo bandymas ir baigiamieji dokumentai – tikros sąmatos eilutės savo etapuose (anksčiau grafike „darbai, kurių nėra sąmatoje“, % nuo sumos)
      add('mep', 'PAR-07', 1);
      add('prep', 'PAR-08', 1);
    }
    return out;
  }

  /** Laiptai: gaminys pagal medžiagą ir formą (N.stairPrice) ir turėklai (N.stairRail). */
  function stairs(p, X) {
    const { B } = X;
    const { out, add } = collector();
    p.items.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c || !c.stairs) return;
      const sp = N.stairPrice ? N.stairPrice(it) : { id: c.price, mult: c.mult };
      add('interior', sp.id, 1, { mult: sp.mult, name: c.name, level: it.level, b: B('1 laiptai', [{ k: 'item', id: it.id }]) });
      add('interior', 'LAI-04', N.stairRail ? N.stairRail(it, p) : 4, { name: 'Laiptų turėklai', level: it.level, b: B('turėklų ilgis atvirose laiptų pusėse ir angos aptvare (N.stairRail)', [{ k: 'item', id: it.id }]) });
    });
    return out.concat(extras(p, X)); // E3.3 / E3.4: nuovažos, slapto kambario liukas (estimate.js kviečia stairs)
  }
  /** E3.3 / E3.4: papildomų elementų eilutės – C.takeoff.ext(fn), fn(p, X, add); be kainos kodo – „Trūksta kainos“ (PriceBook.missing). */
  const EXT = [];
  function extras(p, X) {
    const { out, add } = collector();
    EXT.forEach((f) => { try { f(p, X, add); } catch (e) { console.error('takeoff ext', e); } });
    return out;
  }

  /** Stogo langai: tik tie, kuriuos 3D sutalpino stoge (N.getRoofPlanes). */
  function roofWindows(p, X) {
    const { ground } = X;
    const { out, add } = collector();
    if (N.roofWindows && ground.length) {
      const fit = N.getRoofPlanes && N.getRoofPlanes(p);
      const cnt = {};
      N.roofWindows(p).forEach((w) => {
        const pr = N.ROOF_WIN[w.preset];
        if (!pr || !N.roofWinAllowed(p, pr.kind)) return;
        if (fit && fit.fits && !fit.fits[w.id]) return; // 3D nerado vietos stoge
        (cnt[w.preset] = cnt[w.preset] || 0), cnt[w.preset]++;
      });
      Object.entries(cnt).forEach(([k, n]) => { const pr = N.ROOF_WIN[k]; add('roof', pr.price, n, { mult: pr.mult || 1, name: pr.name, b: X.B(`${n} vnt. stogo lango „${pr.name}“, įstatyta 3D stoge (N.getRoofPlanes)`, [{ k: 'roof' }]) }); }); // K: pagrindimas (kiekiu-pagrindimas)
    }
    // Kaminai (X / Išorė, p.roof.chimneys; kaina į sąmatą – K, 2026-12-20): moduliniam / plieniniam – ilgis nuo pirmo aukšto grindų iki kamino viršaus
    // (N.RoofGeo.chimneyTop, ne mažiau kaip 2 m), ventiliaciniam kaminėliui – vnt. Kainos KAM-01…03 (prices.js, gaminių duomenys data/isore/stogo-priedai.json).
    if (ground.length && p.roof && Array.isArray(p.roof.chimneys) && p.roof.chimneys.length) {
      const CH = { brick: ['KAM-01', 'Kaminas (moduliniai blokai, tinkuotas)'], steel: ['KAM-02', 'Izoliuotas plieninis dūmtraukis'], vent: ['KAM-03', 'Ventiliacinis kaminėlis'], clinker: ['KAM-01', 'Kaminas (moduliniai blokai, klinkerio apdaila)', 1.3], stone: ['KAM-01', 'Kaminas (moduliniai blokai, akmens apdaila)', 1.5], 'steel-sq': ['KAM-02', 'Nerūdijančio plieno kvadratinis dūmtraukis', 1.2], 'steel-black': ['KAM-02', 'Plieninis juodas dūmtraukis', 1.05] };
      const { B, nf } = X;
      p.roof.chimneys.forEach((c) => {
        const k = CH[c.kind] || CH.brick;
        if (c.kind === 'vent') { add('roof', k[0], 1, { name: k[1], b: B('ventiliacinis kaminėlis 1 vnt. (stogo priedas)', [{ k: 'site' }]) }); return; }
        let top = null;
        try { const t = N.RoofGeo && N.RoofGeo.chimneyTop ? N.RoofGeo.chimneyTop(p, c.x, c.y) : null; top = t && t.top; } catch (e) { top = null; }
        const len = Math.max(2, (top != null ? top : 400) / 100);
        add('roof', k[0], +len.toFixed(1), { name: k[1], mult: k[2], b: B(`kamino ilgis nuo pirmo aukšto grindų iki viršaus ${nf(len, 1)} m${top != null ? ' (aukštis pagal stogo geometriją ir kraigo taisyklę)' : ' (prielaida 4 m)'}`, [{ k: 'site' }]) });
      });
    }
    return out;
  }

  /** TK-103 / TK-255 (TIKSLUMAS): patalpos apdailos kontūras – grynasis (vidiniai sienų paviršiai, N.Core.areas.netPolygon), ne ašių perimetras.
      {NP, perAx, per (m), openings (m² angų patalpos sienose), doorW (m durų pločių), skirt (m – grindjuostės: per − durų angos)}. */
  function roomEdges(p, r, g) {
    const G = N.G;
    g = g || N.levelGeom(p, r.level);
    const NP = N.Core.areas.netPolygon(p, r);
    const perAx = G.perimeter(r.pts) / 100;
    const per = NP ? G.perimeter(NP) / 100 : perAx;
    // angos patalpos sienose (sujungtos kolinearios sienos turi kaimynų sąrašą – tikriname, ar angos centras ant šio kambario kraštinės)
    let openings = 0, doorW = 0;
    g.openings.forEach(({ o, wall, along }) => {
      if (!wall || !(wall.rooms || []).includes(r.id)) return;
      const L = G.dist(wall.a, wall.b) || 1, t = (along || 0) / L;
      const q = [wall.a[0] + (wall.b[0] - wall.a[0]) * t, wall.a[1] + (wall.b[1] - wall.a[1]) * t];
      if (r.pts.some((a, k) => G.proj(a, r.pts[(k + 1) % r.pts.length], q).d < 2)) { openings += (o.w * o.h) / 1e4; if (o.kind === 'door') doorW += o.w / 100; }
    });
    return { NP, perAx, per, openings, doorW, skirt: Math.max(0, per - doorW) };
  }

  /** Vidaus apdaila kiekvienai patalpai: grindų pagrindas, grindinis šildymas, danga, grindjuostės, sienų plytelės, hidroizoliacija, tinkas, sienų ir lubų apdaila. */
  function interior(p, X) {
    const { G, ex, bldg, geo, lvl, g0, nf, B, fnd, basements, U, part, indoorRooms } = X;
    const struct = ex.structure || 'SIE-01';
    // T71 (TIKSLUMAS): tinkuojamos sienos (N.EST_RULES.plastered) – pagal levelGeom sienas:
    // išorinė – jos rinkinio konstrukcija (numatyta exterior.structure), vidinė laikanti – jos rinkinys arba SIE-06, pertvara – exterior.partition.
    // TK-705: rūsyje išorinės sienos – monolitinis g/b PAM-05 (ne mūras, netinkuojamos), vidinės – mūrinės SIE-06 (kaip sąmatos eilutė „Rūsio vidinės sienos“)
    const CWs = N.Core && N.Core.walls;
    const wallCode = (w, li) => {
      const A = CWs && w.asm ? CWs.asm(w.asm) : null;
      if (li < 0) return w.ext ? 'PAM-05' : 'SIE-06';
      if (w.ext) return (A && A.structure) || struct;
      if (!N.isBearingWall(w)) return part;
      return (A && A.bearing && (A.partition || A.structure)) || 'SIE-06';
    };
    const plastered = (w, li) => !!w && bldg(w) && N.EST_RULES.plastered.includes(wallCode(w, li));
    /* TK-706 (TIKSLUMAS): tinkuojamas mūrinių sienų vidinis paviršius – per grynojo kontūro (vidinių sienų paviršių) kraštines:
       Σ (kraštinės dalis prie mūrinės sienos × aukštis; pastogėje – iki nuožulnių lubų, Attic.wallProfile) − angos TOSE sienose.
       Kraštinė tikrinama kas ≤ 5 cm: 1 cm už paviršiaus esanti siena (giliausiai jos storyje) – tos vietos medžiaga (ir laiptelis tarp skirtingo storio sienų).
       Anksčiau: mūrinių kraštinių ilgio dalis × visas sienų plotas be VISŲ angų – pastogėje (žemos sienelės, aukštos pertvaros) ir su vidaus durimis netikslu. */
    const plasterOf = (r, NP, AS, Hcm) => {
      const g = geo[r.level] || N.levelGeom(p, r.level), li = r.level;
      const P = NP && NP.length >= 3 ? NP : r.pts, n = P.length;
      const I = AS && N.Attic.info(p);
      const cand = g.walls.filter(bldg);
      const at = (q) => { let best = null, bs = 0.5; cand.forEach((w) => { const sc = G.proj(w.a, w.b, q).d - (w.t || 0) / 2; if (sc < bs) { bs = sc; best = w; } }); return best; };
      let area = 0, lenM = 0, lenAll = 0;
      for (let k = 0; k < n; k++) {
        const a = P[k], c = P[(k + 1) % n], Lw = G.dist(a, c);
        if (Lw < 1) continue;
        const u = [(c[0] - a[0]) / Lw, (c[1] - a[1]) / Lw];
        let nx = -u[1], ny = u[0];
        const mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
        if (G.inPoly([mid[0] + nx, mid[1] + ny], P)) { nx = -nx; ny = -ny; } // išorinė normalė (nuo patalpos)
        const pr = I ? N.Attic.wallProfile(p, a, c, 0, I.H, 0, Lw, 'ceil') : null;
        const m = Math.max(1, Math.ceil(Lw / 5)), ds = Lw / m;
        for (let j = 0; j < m; j++) {
          const s = (j + 0.5) * ds, q = [a[0] + u[0] * s + nx, a[1] + u[1] * s + ny];
          lenAll += ds;
          if (!plastered(at(q), li)) continue;
          lenM += ds;
          area += ds * (pr ? N.Attic.profAt(pr, s) : Hcm);
        }
      }
      // angos mūrinėse šios patalpos sienose (kaip roomEdges: angos centras ant patalpos kraštinės)
      let open = 0;
      g.openings.forEach(({ o, wall, along }) => {
        if (!wall || !(wall.rooms || []).includes(r.id) || !plastered(wall, li)) return;
        const L = G.dist(wall.a, wall.b) || 1, t = (along || 0) / L;
        const q = [wall.a[0] + (wall.b[0] - wall.a[0]) * t, wall.a[1] + (wall.b[1] - wall.a[1]) * t];
        if (r.pts.some((v, k) => G.proj(v, r.pts[(k + 1) % r.pts.length], q).d < 2)) open += (o.w * o.h) / 1e4;
      });
      return { face: area / 1e4, open, net: Math.max(0, area / 1e4 - open), lenM: lenM / 100, lenAll: lenAll / 100 };
    };
    const { out, add } = collector();
    indoorRooms.forEach((r) => {
      const T = N.ROOM_TYPES[r.type] || N.ROOM_TYPES.room;
      const L = lvl(r.level);
      const area = N.Core.areas.roomNetArea(p, r);
      const { NP, perAx, per, openings, doorW, skirt } = roomEdges(p, r, geo[r.level]);
      const nm = r.name || T.name;
      const cntA = N.Core.areas.roomArea(p, r);
      const rEl = [{ k: 'room', id: r.id }], flB = B(area - cntA > 0.05 ? `${nm}: grindų plotas ${nf(area)} m² = patalpos plotas ${nf(cntA)} m² (plane, plotų lentelėje ir PDF) + ${nf(area - cntA)} m² žemiau 1,6 m (grindys įrengiamos, į naudingąjį plotą neįskaičiuojama)` : `${nm}: grindų plotas ${nf(area)} m² (grynasis – tas pats plane, plotų lentelėje ir PDF)`, rEl), peB = B(`${nm}: grynasis perimetras (vidiniai sienų paviršiai) ${nf(per)} m${doorW > 0 ? ` − durų angos ${nf(doorW)} m` : ''} = ${nf(skirt)} m`, rEl);
      add('interior', 'GRI-01', +area.toFixed(1), Object.assign({ name: 'Grindų pagrindas – ' + nm, level: r.level, b: flB }, N.GRI01(X.groundShare(r), fnd === 'PAM-02' && r.level === g0)));
      // S5: šiltinta pamatų plokštė (PAM-02) jau su grindinio šildymo vamzdžiais (kainų katalogas: „Su grindinio šildymo vamzdžiais“, N.BOM PAM-02 –
      // 6,7 m/m²) – pirmo aukšto ant plokštės (be rūsio) patalpoms GRI-02 nebeskaičiuojamas (anksčiau vamzdžiai ir jų kaina – du kartus)
      const ufhInSlab = fnd === 'PAM-02' && !basements.length && r.level === g0;
      if (!ufhInSlab && !T.garage && r.type !== 'tech' && r.type !== 'storage' && !(N.HEATING[U.heat] || {}).noFloor && U.emit !== 'rad') add('mep', 'GRI-02', +area.toFixed(1), { name: 'Grindinis šildymas – ' + nm, level: r.level, b: flB });
      const fm = N.MAT[r.floor || T.floor];
      if (fm && fm.price) {
        add('interior', fm.price, +area.toFixed(1), { mult: fm.mult, name: fm.name + ' – ' + nm, level: r.level, b: flB });
        const sk = N.katSkirting && N.katSkirting(r); // pasirinktos KAT grindjuostės
        if (sk) add('interior', sk.id, +skirt.toFixed(1), { name: sk.name + ' – ' + nm, level: r.level, b: peB });
        else if (!T.wet || (fm.tex !== 'tile' && fm.tex !== 'marble' && fm.tex !== 'stone')) add('interior', 'GRI-09', +skirt.toFixed(1), { name: 'Grindjuostės – ' + nm, level: r.level, b: peB });
      }
      else if (area > 0) { // S3 (KRITIKAS 2125): „betonas“ (be dangos) – garažo / techninės / sandėliuko grindys: šlifavimas + dulkių nekeliantis impregnantas (NAM-GRB-01, 3 lygiai)
        const gc = N.Core.PriceBook.lvCode ? N.Core.PriceBook.lvCode(p, 'NAM-GRB-01', 'GRI-08') : 'GRI-08';
        add('interior', gc, +area.toFixed(1), { name: 'Betoninių grindų apdaila (šlifavimas, impregnantas) – ' + nm, level: r.level, b: B(`${nm}: grindų plotas ${nf(area)} m² – betonas be dangos: šlifavimas ir dulkių nekeliantis impregnantas (prielaida – tikslinama)`, rEl) });
      }
      // sienos
      const AS = N.Attic && N.Attic.roomSurf(p, r, NP); // pastogė: sienos iki nuožulnių lubų (vidiniu paviršiumi), lubos didesnės už grindis
      // E13b: r.ceilH – žemesnės lubos (sienų apdaila iki jų); tuštuma virš visos patalpos – sienos per du aukštus
      const vO = N.voidOver ? N.voidOver(p, r) : 0, cH = N.roomCeilH ? N.roomCeilH(p, r) : L.height;
      const L1 = vO > 0 && N.getLevel(p, r.level + 1), hW = vO >= area * 0.9 && L1 ? L.height + (L1.slab || 30) + L1.height : cH;
      let wallA = Math.max(0, (AS ? AS.wall : per * (hW / 100)) - openings);
      const wall0 = wallA;
      const wallTxt = `${AS ? `sienos iki nuožulnių lubų (vidiniu paviršiumi) ${nf(AS.wall)} m²` : `grynasis perimetras ${nf(per)} m × aukštis ${nf(hW / 100)} m${hW !== L.height ? (hW > L.height ? ' (dvigubas aukštis – virš patalpos tuštuma)' : ' (patalpos lubų aukštis)') : ''} = ${nf(per * (hW / 100))} m²`} − angos ${nf(openings)} m²`;
      if (T.wet) {
        const tile = r.tile || { mat: 'tile-white-big', h: 'full' };
        const th = tile.h === 'full' ? L.height : Number(tile.h) || 0;
        const ta = Math.min(wallA, per * (th / 100));
        const tm = N.MAT[tile.mat] || N.MAT['tile-white-big'];
        if (ta > 0) add('interior', tm.price, +ta.toFixed(1), { mult: tm.mult, name: 'Sienų plytelės: ' + tm.short.toLowerCase() + ' – ' + nm, level: r.level, b: B(`${nm}: grynasis perimetras ${nf(per)} m × plytelių aukštis ${nf(th / 100)} m, ne daugiau nei sienų plotas be angų (${wallTxt})`, rEl) });
        add('interior', 'VON-06', +(area + per * 0.3).toFixed(1), { name: 'Hidroizoliacija – ' + nm, level: r.level, b: B(`${nm}: grindų plotas ${nf(area)} m² + grynasis perimetras ${nf(per)} m × 0,3 m užlaida ant sienų`, rEl) });
        // S5 (KRITIKAS 2125): plytelės ant plikų blokelių – po plytelėmis cementinis tinkas / lyginimas (mūrinės sienos), GK pertvaroms – gruntas; hidroizoliacija dušo zonoje iki 2 m
        if (ta > 0.05) {
          const PL0 = plasterOf(r, NP, AS, L.height), mf = PL0.lenAll > 0 ? Math.min(1, PL0.lenM / PL0.lenAll) : 0, taM = ta * mf, taG = ta - taM;
          if (taM > 0.05) add('interior', 'SAP-11', +taM.toFixed(1), { name: 'Cementinis tinkas / lyginimas po plytelėmis – ' + nm, level: r.level, b: B(`${nm}: plytelėmis dengiamas plotas ${nf(ta)} m² × mūrinių sienų dalis ${nf(mf * 100, 0)} % (${nf(PL0.lenM)} m iš ${nf(PL0.lenAll)} m perimetro) – plytelės ant plikų blokelių nededamos (prielaida – tikslinama)`, rEl) });
          if (taG > 0.05) add('interior', 'SAP-12', +taG.toFixed(1), { name: 'Gruntas po plytelėmis (GK pertvaros) – ' + nm, level: r.level, b: B(`${nm}: plytelėmis dengiamas plotas ${nf(ta)} m² – GK pertvarų dalis ${nf(taG)} m² (gruntas prieš klijavimą)`, rEl) });
        }
        (p.items || []).filter((it) => (it.level || 0) === r.level && /dus|shower/i.test(it.cat) && G.inPoly([it.x, it.y], r.pts)).forEach((it) => {
          const dm = N.itemDims(it), len = (dm.w + dm.d) / 100, ha = len * (2.0 - 0.3);
          add('interior', 'VON-07', +ha.toFixed(1), { name: 'Hidroizoliacija dušo zonoje iki 2 m – ' + nm, level: r.level, b: B(`${nm}: dušo zonos dvi sienos ${nf(len)} m × (2,0 − 0,3 m jau įskaičiuota) – hidroizoliacija iki 2 m aukščio (prielaida – tikslinama)`, [{ k: 'item', id: it.id }]) });
        });
        wallA -= ta;
      }
      { const PL = plasterOf(r, NP, AS, L.height), PS = N.EST_RULES.plasterShare;
        const keep = T.wet && wall0 > 0 ? Math.max(0, wallA) / wall0 : 1; // drėgnoje patalpoje – be plytelėmis išklotos dalies
        const plA = PL.net * keep * PS;
        add('interior', 'SAP-01', +plA.toFixed(1), { name: 'Sienų tinkavimas – ' + nm, level: r.level, b: B(`${nm}: mūrinių sienų vidinis paviršius ${nf(PL.face)} m² (${nf(PL.lenM)} m iš ${nf(PL.lenAll)} m grynojo perimetro${AS ? ', iki nuožulnių lubų' : ` × ${nf(L.height / 100)} m`}) − angos tose sienose ${nf(PL.open)} m²${keep < 1 ? ` × be plytelių ${nf(keep)}` : ''} × tinkuojama dalis ${nf(PS)} (prielaida – tikslinama; GK pertvaros, medinis karkasas ir rūsio g/b sienos netinkuojami)`, rEl) }); }
      // atskirai nudažytos sienos (r.sideMat, 3D dažymas): plotas proporcingas kraštinės ilgiui
      if (r.sideMat && wallA > 0) {
        const base = wallA;
        Object.entries(r.sideMat).forEach(([i, mid]) => {
          const sm = N.MAT[mid], a = r.pts[+i], b = r.pts[(+i + 1) % r.pts.length];
          if (!sm || !a || !b) return;
          const sa = Math.min(wallA, (base * G.dist(a, b)) / 100 / (perAx || 1));
          if (sm.price && sa > 0) add('interior', sm.price, +sa.toFixed(1), { mult: sm.mult, name: sm.name + ' – ' + nm + ' (viena siena)', level: r.level, b: B(`${nm}: sienų plotas be angų × kraštinės ilgis ${nf(G.dist(a, b) / 100)} m ÷ perimetras ${nf(perAx)} m`, rEl) });
          wallA -= sa;
        });
      }
      { // S12: virtuvės priešsienis (NAM-PRI-01, 60 cm virš stalviršio) – tos sienos dalies dažyti nereikia
        const bs = (p.items || []).filter((it) => it.kg === r.id && it.km === 'top' && it.kr !== 'i').reduce((a2, it) => a2 + ((it.len || 0) / 100) * 0.6, 0);
        const bk = (p.items || []).filter((it) => /^kit-base/.test(it.cat) && (it.level || 0) === r.level && G.inPoly([it.x, it.y], r.pts)).reduce((a2, it) => a2 + (N.itemDims(it).w / 100) * 0.6, 0);
        if (bs + bk > 0) wallA = Math.max(0, wallA - bs - bk);
      }
      const wm = N.MAT[r.wall || T.wall];
      if (wm && wm.price && wallA > 0) add('interior', wm.price, +wallA.toFixed(1), { mult: wm.mult, name: (wm.price === 'SAP-02' ? 'Glaistymas ir dažymas (2 sl.): ' + String(wm.name).replace(/^Dažai\s*–\s*/i, '') : wm.name) + ' – ' + nm, level: r.level, b: B(`${nm}: ${wallTxt}${T.wet ? ' − plytelės' : ''}${r.sideMat ? ' − atskirai dažytos sienos' : ''} = ${nf(wallA)} m²`, rEl) });
      const cm = N.MAT[r.ceil || 'ceil-gk-white'];
      // TK-254 (TIKSLUMAS): laiptų anga perdangoje – viršutinio kambario GRINDYSE (jau atimta iš grindų / naudingojo ploto), ne jo lubose;
      // lubose ji yra tame kambaryje, kuriame stovi laiptai (jei virš jo yra aukštas)
      const holeIn = (lv) => (p.items || []).filter((it) => (it.level || 0) === lv && (N.ITEMS[it.cat] || {}).stairs && G.inPoly([it.x, it.y], r.pts)).reduce((s, it) => { const dm = N.itemDims(it); return s + (dm.w * dm.d) / 1e4; }, 0);
      const holeF = holeIn(r.level - 1), holeC = N.levelPolys(p, r.level + 1).length ? holeIn(r.level) : 0;
      const ceil0 = area + holeF;
      const ceilA = Math.max(0, (AS && AS.floor > 0 ? ceil0 * (AS.ceil / AS.floor) : ceil0) - holeC - vO);
      const cTxt = `${AS && AS.floor > 0 ? `${nm}: kambario plotas ${nf(ceil0)} m² × nuožulnių lubų santykis ${nf(AS.ceil / AS.floor, 3)}` : `${nm}: lubų plotas = kambario plotas ${nf(ceil0)} m²`}${holeF > 0 ? ` (laiptų anga ${nf(holeF)} m² – grindyse, ne lubose)` : ''}${holeC > 0 ? ` − laiptų anga lubose ${nf(holeC)} m²` : ''}${vO > 0 ? ` − tuštuma virš patalpos (lubos aukščiau) ${nf(vO)} m²` : ''}`;
      if (T.garage && ceilA > 0) { // S3 (KRITIKAS 2125): garažo lubos – GK EI30 (kai virš yra gyvenamas aukštas) arba glaistytos ir dažytos (NAM-LGA-01, 3 lygiai)
        const above = (p.rooms || []).some((q) => q.level === r.level + 1 && !N.isOutdoor(q) && G.inPoly(G.centroid ? G.centroid(r.pts) : r.pts[0], q.pts));
        const lc = N.Core.PriceBook.lvCode ? N.Core.PriceBook.lvCode(p, 'NAM-LGA-01', 'LUB-01') : 'LUB-01', fire = above && /-E$/.test(lc) ? lc.replace(/-E$/, '-O') : lc;
        add('interior', fire, +ceilA.toFixed(1), { name: (above ? 'Garažo lubos EI30 (GK su profiliu) – ' : 'Garažo lubos (glaistytos, dažytos) – ') + nm, level: r.level, b: B(`${nm}: lubų plotas ${nf(ceilA)} m²${above ? ' – virš garažo yra gyvenamas aukštas: reikalinga EI30 atitvara (STR 2.01.01(2))' : ''} (prielaida – tikslinama)`, rEl) });
      }
      if (cm && cm.price && !T.garage) add('interior', cm.price, +ceilA.toFixed(1), { mult: cm.mult, name: cm.name + (AS && ceilA > area * 1.02 ? ' (su nuožulniomis)' : '') + ' – ' + nm, level: r.level, b: B(cTxt, rEl) });
    });
    // S36 (KRITIKAS Nr. 6 / APDAILA): plieninės sijos po lubomis aptaisomos GK (5 cm apvalkalas) ir dažomos – perimetras (plotis + 2 × aukštis + 3 × 2 × 5 cm) × ilgis
    { const SB = N.Core.Structure, beams = (p.supports || []).filter((q) => q.kind === 'beam');
      beams.forEach((bm) => {
        const row = SB && SB.beamRow ? SB.beamRow(bm) : null; if (!row || row.mat !== 'steel') return;
        const len = G.dist(bm.a, bm.b) / 100, perim = (row.bMm || 200) / 1000 + 2 * ((row.hMm || 300) / 1000) + 0.3, ar = len * perim;
        add('interior', 'LUB-10', +ar.toFixed(1), { name: 'Plieninės sijos aptaisymas GK ir dažai – ' + (row.name || bm.product), level: bm.level || 0, b: B(`sijos ilgis ${nf(len)} m × aptaisymo perimetras ${nf(perim)} m (plotis + 2 × aukštis + 3 × 2 × 5 cm apvalkalas) = ${nf(ar)} m² (prielaida – tikslinama)`, [{ k: 'level', li: bm.level || 0 }]) });
      }); }
    // S4 (KRITIKAS 2125): langų ir išorinių durų angokraščių apdaila (tinkas, glaistas, dažai; langui ≈ 5 m), statybinių atliekų išvežimas, galutinis valymas
    { let rev = 0; const rEls = [];
      Object.keys(geo).forEach((li) => (geo[li].openings || []).forEach(({ o, wall }) => {
        if (!wall || !wall.ext || (o.kind !== 'window' && o.kind !== 'door')) return;
        rev += o.kind === 'window' ? (2 * (o.w + o.h)) / 100 : (o.w + 2 * o.h) / 100; rEls.push({ k: 'opening', id: o.id });
      }));
      add('interior', 'SAP-10', +rev.toFixed(1), { name: 'Angokraščių apdaila (tinkas, glaistas, dažai) – langai ir išorinės durys', b: B(`langų (2 × (plotis + aukštis)) ir išorinių durų (plotis + 2 × aukštis) angokraščių ilgis ${nf(rev)} m (${rEls.length} angų)`, rEls) });
      const tg = X.totalGross || 0, tgEl = (X.allLevels || []).map((i) => ({ k: 'level', li: i }));
      add('prep', 'PAR-10', +tg.toFixed(1), { name: 'Statybinių atliekų išvežimas', b: B(`visų aukštų plotas iki sienų ašių ${nf(tg)} m² × ≈ 0,5 m³/m² atliekų (konteineriai, sąvartynas)`, tgEl) });
      add('prep', 'PAR-11', +tg.toFixed(1), { name: 'Galutinis valymas po statybų', b: B(`visų aukštų plotas iki sienų ašių ${nf(tg)} m²`, tgEl) }); }
    return out;
  }

  /** Elektros taškų skaičiai vidurkių atvejui (be inžinerinių planų): tos pačios taisyklės kaip anksčiau sąmatos baldų cikle. */
  function elecCounts(p, X) {
    const { G, indoorRooms } = X;
    let sockets = 0, switches = 0, lights = 0;
    const roomsWithLight = new Set();
    p.items.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c || c.stairs) return;
      if (c.price === 'ELE-02') { sockets++; return; }
      if (c.price === 'ELE-03') { switches++; return; }
      if (c.light && c.kat) { // KAT šviestuvas: patalpai bendro šviestuvo nebereikia
        const room = p.rooms.find((r) => r.level === it.level && G.inPoly([it.x, it.y], r.pts));
        if (room) roomsWithLight.add(room.id);
      }
      if (c.price === 'ELE-04') {
        lights += c.mult || 1;
        const room = p.rooms.find((r) => r.level === it.level && G.inPoly([it.x, it.y], r.pts));
        if (room) roomsWithLight.add(room.id);
        return;
      }
      sockets += c.sockets || 0;
    });
    return { sockets, switches, lights, roomsWithLight, indoorRooms };
  }

  /** Inžinerija: kiekiai iš inžinerinių planų (N.Eng.quantities), kitaip – vidurkiai pagal plotą ir taškų skaičius; šildymo šaltinis, vanduo, nuotekos, PV. */
  function mep(p, X) {
    const { allLevels, nf, B, totalGross, U } = X;
    const { out, add } = collector();
    let { sockets, switches, lights, roomsWithLight, indoorRooms } = elecCounts(p, X);
    indoorRooms.forEach((r) => {
      switches += 1;
      sockets += r.type === 'storage' || r.type === 'wardrobe' ? 0 : 2;
      if (!roomsWithLight.has(r.id)) lights += 1;
    });
    // inžinerija: kiekiai iš sugeneruoto plano (engineering.js), kitaip – vidurkiai pagal plotą
    let EQ = null;
    if (totalGross > 0 && N.Eng && N.Eng.quantities) { try { EQ = N.Eng.quantities(p); } catch (e) { EQ = null; } }
    if (totalGross > 0 && EQ) {
      EQ.lines.forEach((l) => add(l.stage || 'mep', l.id, l.qty, { name: l.name, mult: l.mult, b: B('iš inžinerinių planų: trasų ilgiai, prietaisai ir taškai (Inžinerija)', []) }));
      add('mep', 'ELE-05', 1);
    } else if (totalGross > 0) {
      add('mep', 'ELE-01', +totalGross.toFixed(1), { b: B(`visų aukštų plotas iki sienų ašių ${nf(totalGross)} m² (vidutinis įkainis už m²)`, allLevels.map((i) => ({ k: 'level', li: i }))) });
      const iRooms = indoorRooms.map((r) => ({ k: 'room', id: r.id }));
      add('mep', 'ELE-02', sockets, { name: 'Rozetės (pagal baldus ir patalpas)', b: B(`po 2 kiekvienoje patalpoje (be sandėliukų ir drabužinių) + pagal baldus ir prietaisus = ${sockets} vnt.`, iRooms) });
      add('mep', 'ELE-03', switches, { name: 'Jungikliai', b: B(`po 1 kiekvienai patalpai = ${switches} vnt.`, iRooms) });
      add('interior', 'ELE-04', Math.round(lights), { name: 'Šviestuvai', b: B('po 1 patalpai, kurioje nėra pasirinkto šviestuvo, + plane padėti šviestuvai', iRooms) });
      add('mep', 'ELE-05', 1);
      add('mep', 'INZ-01', +totalGross.toFixed(1), { b: B(`visų aukštų plotas iki sienų ašių ${nf(totalGross)} m² (vidutinis įkainis už m²)`, allLevels.map((i) => ({ k: 'level', li: i }))) });
    }
    if (totalGross > 0) {
      const hs = N.HEATING[U.heat] || N.HEATING['INZ-02'];
      add('mep', N.HEATING[U.heat] ? U.heat : 'INZ-02', 1, { name: hs.name });
      if (hs.extra) add('mep', hs.extra, 1);
      if (U.recup && !EQ) add('mep', 'INZ-03', 1);
      if (U.water === 'well') add('mep', 'INZ-04', 1);
      if (U.sewer === 'local') add('mep', 'INZ-05', 1);
      if (U.water === 'city' || U.sewer === 'city') add('mep', 'INZ-06', 1);
      if (U.solar > 0) add('mep', (N.Core.PriceBook.lvCode ? N.Core.PriceBook.lvCode(p, 'NAM-SAE-02', 'ELE-06') : 'ELE-06'), U.solar, { name: N.t('Saulės elektrinė ant stogo (kWp, su inverteriu, konstrukcija ir montavimu)'), b: { f: `pasirinkta saulės elektrinės galia ${U.solar} kW (Išorė → Inžinerija)`, el: [{ k: 'roof' }] } });
    }
    return out;
  }

  const SECTIONS = { prep, found, shell, stairs, roof, terrain, roofWindows, facade, interior, mep };
  /** Visos eilutės sąmatos tvarka: paruošiamieji, pamatai, sienos ir perdangos, laiptai, stogas, reljefas, stogo langai, fasadas, vidaus apdaila, inžinerija.
      (Angos – core/openings.js, baldai – core/takeoff-items.js, aplinka – core/site.js, priedai – core/price-summary.js; jie įterpiami sąmatoje tarp šių dalių.) */
  const takeoff = (p, X) => { X = X || ctx(p); return [].concat(...Object.values(SECTIONS).map((f) => f(p, X))); };
  Object.keys(SECTIONS).forEach((k) => { takeoff[k] = (p, X) => SECTIONS[k](p, X || ctx(p)); });
  takeoff.ctx = ctx;
  takeoff.ext = (fn) => { if (typeof fn === 'function' && !EXT.includes(fn)) EXT.push(fn); };
  /** Takeoff eilutės kaina – ta pati formulė kaip estimate.js add(): (m + d) × daugiklis × kiekis + priedas × kiekis (N.Core.PriceBook);
      be kainos – 0 € (src 'missing'). Grąžina sąmatos formos eilutę {stage, id, code, name, qty, unit, m, d, t, h, src, level, mult, tag, b, origin}. */
  takeoff.priced = (l) => {
    const PB = C.PriceBook, o = l.opts || {};
    const pr = (PB && (PB.get(l.code) || (PB.missing && PB.missing(l.code, o.name)))) || { m: 0, d: 0, h: 0, src: 'missing' };
    const mult = o.mult == null ? 1 : o.mult;
    const m = pr.m * mult * l.qty, d = pr.d * mult * l.qty;
    const extra = pr.src === 'missing' ? 0 : (o.add || 0) * l.qty;
    return { stage: l.stage, sub: o.sub || null, id: l.code || pr.code, code: l.code || pr.code, name: o.name || pr.name, qty: l.qty, unit: o.unit || pr.u,
      m: m + extra, d, t: m + d + extra, h: (pr.h || 0) * l.qty * (o.hmult == null ? 1 : o.hmult), src: pr.src, level: o.level, mult, tag: o.tag || null, mats: o.mats || null, b: o.b || null, origin: 'takeoff' };
  };
  takeoff.roomEdges = roomEdges;
  takeoff.SECTIONS = Object.keys(SECTIONS);
  C.takeoff = takeoff;
})();
