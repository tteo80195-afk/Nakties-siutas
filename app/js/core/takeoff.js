/* ARCHITEKTURA-v2 E4 (agentas S5). Konstrukcinių dalių kiekių ištrauka (takeoff) – perkelta iš estimate.js be pokyčių (auksiniai vaizdai identiški).
   N.Core.takeoff(p) → [{ stage, code, qty, unit, basis: {f, el}, el, name, mult, hmult, add, level, sub, tag, opts }] – visos konstrukcinės eilutės:
     found   – pamatai PAM-01/02/03 (poliai – N.Core.piles), grindų ant grunto šiltinimo priedas SIL-05/06, rūsys PAM-04…07 ir rūsio vidinės sienos SIE-06;
     shell   – išorinės sienos SIE-01…04, pertvaros SIE-05/06, laikančios vidinės sienos pagal rinkinį (N.Core.walls), perdangos PER-*,
               sijos ir kolonos (N.Core.Structure.estLines), sąramos SIE-07;
     roof    – stogas (STO/STK/STD, SIL-04/05) iš N.RoofGeo: pagrindinis, atskiri stogai, atviros žemesnių aukštų dalys;
     terrain – reljefas: iškasa PAM-04, užpylimas PAR-06, atraminės sienelės PAM-08, pamatų gilinimas PAM-01 (N.Terrain);
     facade  – fasadas FAS-*, fasado šiltinimas SIL-01…03, cokolis FAS-06 (kai atsiras core/facade.js zonos – kiekiai iš N.Core.facade).
   Atskiros dalys: N.Core.takeoff.found/shell/roof/terrain/facade(p[, X]); X = N.Core.takeoff.ctx(p) – bendri pagalbiniai dydžiai (vieną kartą sąmatai).
   Eilutės be kainų: kainą prideda estimate.js per N.Core.PriceBook (add(stage, code, qty, opts)); opts – tie patys parametrai (daugikliai, pavadinimas, pagrindimas).
   Baldai, angos ir daiktai – core/takeoff-items.js, core/openings.js (S2 / S5); aplinka – core/site.js (S4).
   Kraunamas prieš model.js; N.levelGeom, N.RoofGeo, N.Terrain, N.Attic ir kt. skaitomi kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});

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
    const extLen = (i) => geo[i].walls.filter((w) => w.ext).reduce((s, w) => s + G.dist(w.a, w.b), 0) / 100;
    const intLen = (i) => geo[i].walls.filter((w) => !w.ext).reduce((s, w) => s + G.dist(w.a, w.b), 0) / 100;
    // T26: pamatai tik po laikančiomis sienomis (išorinės + laikančios vidinės ≥ 15 cm); lengvos pertvaros – ant grindų plokštės
    const bearIntLen = (i) => geo[i].walls.filter((w) => !w.ext && N.isBearingWall(w)).reduce((s, w) => s + G.dist(w.a, w.b), 0) / 100;
    const openArea = (i, ext) => geo[i].openings.filter((x) => x.wall && !!x.wall.ext === ext).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
    const g0 = ground.length ? ground[0] : 0;
    const nf = (v, d = 2) => N.fmtN(v, d);
    const B = (f, el) => ({ f, el: el || [] }); // GRK-13: kiekio pagrindimas (formulė ir elementai)
    const foot0 = ground.length ? grossArea(g0) : 0;
    const per0 = ground.length ? extLen(g0) : 0;
    const fnd = ex.foundation || 'PAM-01';
    return { G, S, ex, ground, basements, allLevels, geo, lvl, grossArea, extLen, intLen, bearIntLen, openArea, g0, nf, B, foot0, per0, fnd };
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
    const { ground, basements, lvl, grossArea, extLen, intLen, bearIntLen, openArea, g0, nf, B, foot0, per0, fnd } = X;
    const { out, add } = collector();
    if (ground.length) {
      const fEl = [{ k: 'walls', li: g0, ext: true }, { k: 'walls', li: g0, bear: true }];
      if (fnd === 'PAM-01') add('found', 'PAM-01', +(per0 + bearIntLen(g0)).toFixed(1), { name: 'Juostiniai pamatai (išorės ir laikančios sienos)', b: B(`išorinių sienų perimetras ${nf(per0)} m + laikančios vidinės sienos (≥ 15 cm) ${nf(bearIntLen(g0))} m`, fEl) });
      else if (fnd === 'PAM-02') add('found', 'PAM-02', +foot0.toFixed(1), { b: B(`pirmo aukšto plotas iki sienų ašių ${nf(foot0)} m²`, [{ k: 'level', li: g0 }]) });
      // S5: su rūsiu poliai neskaičiuojami (pamatai – rūsio sienos ir plokštė, PAM-05…07); N.Core.piles tada grąžina tuščią sąrašą
      else if (!basements.length) { const PL = N.Core.piles(p); add('found', 'PAM-03', PL.list.length, { name: 'Poliniai pamatai (kas ≤ 2,2 m)', b: B(`polių išdėstymas (N.Core.piles – tas pats pamatų plane ir 3D): ${PL.walls} laikančios sienos, ${nf(PL.len)} m, poliai sienų galuose ir kas ≤ ${nf(PL.spacing / 100)} m = ${PL.list.length} vnt.`, fEl) }); }
      // grindų ant grunto šiltinimas (be rūsio): ŠPP kainoje 30 cm, grindų pagrinde 15 cm
      const If = N.insulOf(p);
      if (!basements.length && If.floor !== If.floor0) {
        const fa = fnd === 'PAM-02' ? foot0 : p.rooms.filter((r) => r.level === g0 && !N.isOutdoor(r) && r.pts.length >= 3).reduce((s, r) => s + N.Core.areas.roomNetArea(p, r), 0);
        add(fnd === 'PAM-02' ? 'found' : 'interior', fnd === 'PAM-02' ? 'SIL-06' : 'SIL-05', +fa.toFixed(1), { b: B(`${fnd === 'PAM-02' ? 'pirmo aukšto plotas iki sienų ašių' : 'pirmo aukšto grindų plotas'} ${nf(fa, 1)} m² × papildomas storis (${If.floor} − ${If.floor0}) ÷ 5 cm`, [{ k: 'level', li: g0 }]), mult: (If.floor - If.floor0) / 5, hmult: (If.floor - If.floor0) / 5, name: `Grindų ant grunto šiltinimas ${If.floor0} → ${If.floor} cm`, level: g0 });
      }
    }
    basements.forEach((i) => {
      const a = grossArea(i), L = lvl(i), per = extLen(i);
      const lE = [{ k: 'level', li: i }], wE = [{ k: 'walls', li: i, ext: true }], hh = (L.height + L.slab) / 100;
      add('found', 'PAM-04', +(a * ((L.height + L.slab + 40) / 100)).toFixed(1), { level: i, b: B(`rūsio plotas ${nf(a)} m² × gylis (aukštas + perdanga + 0,4 m pagrindas) ${nf((L.height + L.slab + 40) / 100)} m`, lE) });
      add('found', 'PAM-05', +(per * hh).toFixed(1), { level: i, b: B(`rūsio perimetras ${nf(per)} m × aukštis ${nf(hh)} m`, wE) });
      add('found', 'PAM-06', +(per * hh).toFixed(1), { level: i, b: B(`rūsio perimetras ${nf(per)} m × aukštis ${nf(hh)} m`, wE) });
      add('found', 'PAM-07', +a.toFixed(1), { level: i, b: B(`rūsio grindų plokštė = rūsio plotas ${nf(a)} m²`, lE) });
      add('found', 'SIE-06', +Math.max(0, intLen(i) * (L.height / 100) - openArea(i, false)).toFixed(1), { name: 'Rūsio vidinės sienos', level: i, b: B(`vidinių sienų ilgis ${nf(intLen(i))} m × aukštis ${nf(L.height / 100)} m − angos ${nf(openArea(i, false))} m²`, [{ k: 'walls', li: i, ext: false }]) });
    });
    return out;
  }

  function shell(p, X) {
    const { G, ex, ground, basements, geo, lvl, grossArea, extLen, intLen, bearIntLen, openArea, nf, B } = X;
    const { out, add } = collector();
    const struct = ex.structure || 'SIE-01';
    const part = ex.partition || 'SIE-05';
    const slab = ex.slabType || 'PER-01';
    let extWallArea = 0, lintels = 0;
    ground.forEach((i, k) => {
      const L = lvl(i);
      const h = (L.height + (k < ground.length - 1 ? L.slab : 25)) / 100;
      // pastogės aukštas: išorinės sienos tik iki stogo (pusaukštė sienelė + frontono dalis iki h) – attic.js
      const AKs = N.Attic && N.Attic.info(p);
      const grossE = AKs && AKs.li === i ? N.Attic.extAreas(p, h * 100).wall : extLen(i) * h;
      const ea = Math.max(0, grossE - openArea(i, true));
      extWallArea += grossE - openArea(i, true);
      add('shell', struct, +ea.toFixed(1), { sub: 'shell:' + i, level: i, name: (N.STRUCTURES[struct] || 'Išorinės sienos') + ' – ' + N.levelName(i),
        b: B(AKs && AKs.li === i ? `pastogės išorinės sienos iki stogo (pusaukštė sienelė + frontonai) ${nf(grossE)} m² − išorinės angos ${nf(openArea(i, true))} m²` : `išorinių sienų ilgis ${nf(extLen(i))} m × aukštis ${nf(h)} m (aukštas + perdanga) = ${nf(grossE)} m² − išorinės angos ${nf(openArea(i, true))} m²`, [{ k: 'walls', li: i, ext: true }]) });
      // T34: laikančios vidinės sienos (N.isBearingWall – ≥ 15 cm arba pažymėtos laikančiomis, p.struct.bear) – mūrinės (SIE-06), likusios – pertvaros
      const bIL = bearIntLen(i), pIL = Math.max(0, intLen(i) - bIL);
      const opI = (bear) => geo[i].openings.filter((x) => x.wall && !x.wall.ext && N.isBearingWall(x.wall) === bear).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
      const ia = Math.max(0, pIL * (L.height / 100) - (bIL > 0 ? opI(false) : openArea(i, false)));
      add('shell', part, +ia.toFixed(1), { sub: 'shell:' + i, level: i, name: (N.PARTITIONS[part] || 'Pertvaros') + ' – ' + N.levelName(i),
        b: B(`vidinių ${bIL > 0 ? 'nelaikančių ' : ''}sienų ilgis ${nf(pIL)} m × aukštis ${nf(L.height / 100)} m = ${nf(pIL * (L.height / 100))} m² − vidaus angos ${nf(bIL > 0 ? opI(false) : openArea(i, false))} m²`, [{ k: 'walls', li: i, ext: false }]) });
      // S5: laikančios vidinės sienos įkainojamos pagal sienos tipą (rinkinį, N.Core.walls): laikantis rinkinys – jo kodas (ASM-INT-SIL175 → SIE-06,
      // išorinis rinkinys vidinei sienai → SIE-01…04); nelaikantis rinkinys (GK), bet siena laikanti (≥ 15 cm ar pažymėta) – ASM-INT-SIL175 (SIE-06)
      if (bIL > 0) {
        const CW = N.Core && N.Core.walls, asmCode = (A) => (A && A.bearing ? A.partition || A.structure : null);
        const codeOf = (w) => asmCode(CW && w.asm ? CW.asm(w.asm) : null) || asmCode(CW ? CW.asm('ASM-INT-SIL175') : null) || 'SIE-06';
        const byCode = new Map();
        geo[i].walls.filter((w) => !w.ext && N.isBearingWall(w)).forEach((w) => {
          const c = codeOf(w), o = byCode.get(c) || { len: 0, op: 0 };
          o.len += G.dist(w.a, w.b) / 100;
          o.op += geo[i].openings.filter((x) => x.wall === w).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
          byCode.set(c, o);
        });
        byCode.forEach((o, c) => add('shell', c, +Math.max(0, o.len * (L.height / 100) - o.op).toFixed(1), { sub: 'shell:' + i, level: i,
          name: 'Vidinės laikančios sienos – ' + (c === 'SIE-06' ? 'mūrinės' : String(N.STRUCTURES[c] || c).toLowerCase()) + ' – ' + N.levelName(i),
          b: B(`laikančių vidinių sienų (${c}) ilgis ${nf(o.len)} m × aukštis ${nf(L.height / 100)} m − angos jose ${nf(o.op)} m² (pamatai po jomis – pamatų eilutėje)`, [{ k: 'walls', li: i, bear: true }]) }));
      }
      geo[i].openings.forEach((x) => { if (x.wall && x.wall.ext) lintels += (x.o.w + 50) / 100; });
      if (i > 0) add('shell', slab, +grossArea(i).toFixed(1), { sub: 'slab:' + i, level: i, name: (N.SLABS[slab] || 'Perdanga') + ' po ' + N.levelName(i).toLowerCase(), b: B(`${N.levelName(i)} – plotas iki sienų ašių ${nf(grossArea(i))} m²`, [{ k: 'level', li: i }]) });
    });
    basements.forEach((i) => { if (ground.length && i === -1) add('found', slab, +grossArea(i).toFixed(1), { name: 'Perdanga virš rūsio', level: i, b: B(`rūsio plotas iki sienų ašių ${nf(grossArea(i))} m²`, [{ k: 'level', li: i }]) }); });
    // T34: sijos ir kolonos (tarpatramio pasiūlymai, tarpatramis.js)
    if (N.Core && N.Core.Structure && (p.supports || []).length) N.Core.Structure.estLines(p, add, B);
    { const lo = []; ground.forEach((i) => geo[i].openings.forEach((x) => { if (x.wall && x.wall.ext) lo.push({ k: 'opening', id: x.o.id }); }));
      add('shell', 'SIE-07', +lintels.toFixed(1), { b: B(`Σ (angos plotis + 0,5 m atramoms) per ${lo.length} išorines angas`, lo) }); }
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
      if (plan > 0.1) {
      const stM = MQ && MQ.pitched && stOf('main');
      const rB = B(`stogo šlaitų plotas ${nf(surf)} m² (plane ${nf(plan)} m², nuolydis ${Math.round(((N.RoofGeo && N.RoofGeo.effPitch ? N.RoofGeo.effPitch(R) : R.pitch) || 0) * 10) / 10}°, su karnizais) – iš to paties stogo modelio kaip 3D ir brėžiniuose`, [{ k: 'roof' }]);
      add('roof', rt.price, +surf.toFixed(1), { mult: (rt.mult || 1) * (stM ? STK_REM : 1), tag: stM ? 'stk' : null, name: 'Stogo konstrukcija – ' + rt.name.toLowerCase() + (stM ? ' (murlotai, garo izoliacija, tvirtinimai, montavimas)' : ''), b: rB });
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
        add('roof', price, +q.area.toFixed(1), { mult: stP ? STK_REM : 1, tag: stP ? 'stk' : null, name: 'Atskiras stogas' + nm, b: B(`atskiro stogo plotas ${nf(q.area)} m² (plane ${nf(q.plan)} m²) – iš stogo modelio`, [{ k: 'roof' }]) });
        const Ip = N.insulOf(p);
        if (Ip.roof !== Ip.roof0) add('roof', q.flat ? 'SIL-05' : 'SIL-04', +q.plan.toFixed(1), { b: RB(`atskiro stogo plotas plane ${N.fmtN(q.plan, 1)} m² × (${Ip.roof} − ${Ip.roof0}) ÷ 5 cm`), mult: (Ip.roof - Ip.roof0) / 5, hmult: (Ip.roof - Ip.roof0) / 5, name: `Stogo šiltinimas ${Ip.roof0} → ${Ip.roof} cm` + nm });
        if (q.flat) {
          if (q.finish === 'green') add('roof', 'STD-07', +q.area.toFixed(1), { name: 'Žalias stogas' + nm });
          else if (q.finish === 'terrace') { add('roof', 'STD-08', +(q.area * 0.85).toFixed(1), { name: 'Terasos danga ant stogo' + nm, b: RB(`atskiro stogo plotas ${N.fmtN(q.area, 1)} m² × 0,85`) }); add('roof', 'STO-07', +q.coping.toFixed(1), { b: RB(`turėklai: parapeto ilgis ${N.fmtN(q.coping, 1)} m`) }); }
          else add('roof', 'STD-06', +q.area.toFixed(1), { name: 'PVC membrana' + nm });
          add('roof', 'STD-09', +(q.coping * 0.3).toFixed(1), { name: 'Lietvamzdžiai' + nm });
        } else {
          let cv = N.MAT[(q.R && q.R.cover) || R.cover];
          if (!cv || cv.flat) cv = N.MAT['roof-concrete-graphite'];
          add('roof', cv.price, +q.area.toFixed(1), { b: RB(`atskiro stogo šlaitų plotas ${N.fmtN(q.area, 1)} m²`), mult: cv.mult, name: 'Stogo danga – ' + cv.short.toLowerCase() + nm });
          if (q.eave >= 0.5) add('roof', 'STD-09', +q.eave.toFixed(1), { b: RB(`karnizų ilgis ${N.fmtN(q.eave, 1)} m`), name: 'Latakai ir lietvamzdžiai' + nm });
        }
        roofLines(q, nm);
        if (stP) structRows(q.id, nm);
      });
      // Atviros žemesnių aukštų dalys
      ground.forEach((i) => {
        if (i === top) return;
        const ex2 = N.coverRects(N.RoofGeo ? N.RoofGeo.freePolys(p, i) : N.levelPolys(p, i), N.levelPolys(p, i + 1));
        let a = 0, pp = 0;
        ex2.forEach((r) => { const w = (r[2] - r[0]) / 100, d = (r[3] - r[1]) / 100; a += w * d; pp += 2 * (w + d); });
        if (a < 0.5) return;
        const xB = B(`${N.levelName(i)}: neuždengta viršutiniu aukštu dalis ${nf(a)} m²`, [{ k: 'level', li: i }]);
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
    return out;
  }

  function terrain(p, X) {
    const { ground, basements, g0, nf, B, fnd } = X;
    const { out, add } = collector();
    if (N.Terrain && ground.length) {
      const ew = N.Terrain.earthworks(p);
      const tB = B('žemės darbų tūris iš sklypo reljefo (aukščio taškai) ir grindų altitudės – Terrain.earthworks', [{ k: 'site' }, { k: 'level', li: g0 }]);
      if (ew.cut >= 0.5) add('prep', 'PAM-04', +ew.cut.toFixed(1), { name: 'Žemės darbai šlaite – iškasa ir išvežimas', b: tB });
      if (ew.fill >= 0.5) add('prep', 'PAR-06', +ew.fill.toFixed(1), { b: tB });
      const ws = N.Terrain.wallSummary(p);
      if (ws.A >= 0.5) add('found', 'PAM-08', +ws.A.toFixed(1), { b: B(`atraminių sienelių ilgis ${nf(ws.L, 1)} m × vid. aukštis ${nf(ws.hAvg / 100)} m`, [{ k: 'site' }]), name: `Atraminės g/b sienelės (aukščių skirtumas > ${N.Terrain.info(p).ret} cm): ${N.fmtN(ws.L, 1)} m, vid. aukštis ${N.fmtN(ws.hAvg / 100, 2)} m, iki ${N.fmtN(ws.hMax / 100, 2)} m` });
      // pamatų gilinimas iki įšalo gylio / pakopiniai pamatai (CED-02)
      const FD = N.Terrain.foundation(p);
      if ((fnd === 'PAM-01' || basements.length) && FD.extraAvg >= 5 && FD.L > 0) add('found', 'PAM-01', +FD.L.toFixed(1), { b: B(`gilinamų pamatų ilgis ${nf(FD.L, 1)} m × vid. gilinimas ${Math.round(FD.extraAvg)} cm ÷ 130 cm (tipinis pamatų aukštis) – iš reljefo ir įšalo gylio`, [{ k: 'walls', li: g0, ext: true }]), mult: +(FD.extraAvg / 130).toFixed(3), name: (FD.stepped ? `Pakopiniai pamatai (${FD.steps} ${N.ltPlural(FD.steps, 'pakopa', 'pakopos', 'pakopų')})` : 'Pamatų gilinimas') + ` iki įšalo gylio ${N.fmtN(FD.Hf / 100, 1)} m – vid. +${Math.round(FD.extraAvg)} cm` });
    }
    return out;
  }

  function facade(p, X) {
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

  const SECTIONS = { found, shell, roof, terrain, facade };
  /** Visos konstrukcinės eilutės sąmatos tvarka (pamatai, sienos ir perdangos, stogas, reljefas, fasadas). */
  const takeoff = (p, X) => { X = X || ctx(p); return [].concat(found(p, X), shell(p, X), roof(p, X), terrain(p, X), facade(p, X)); };
  Object.keys(SECTIONS).forEach((k) => { takeoff[k] = (p, X) => SECTIONS[k](p, X || ctx(p)); });
  takeoff.ctx = ctx;
  takeoff.SECTIONS = Object.keys(SECTIONS);
  C.takeoff = takeoff;
})();
