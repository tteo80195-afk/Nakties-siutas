/* Sąmata: kiekiai iš plano × kainos. Grąžina eilutes, sumas ir statybos etapus. */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;

  N.STRUCTURES = {
    'SIE-01': 'Keraminiai blokeliai',
    'SIE-02': 'Akytasis betonas',
    'SIE-03': 'Silikatiniai blokeliai',
    'SIE-04': 'Medinis karkasas',
  };
  N.PARTITIONS = { 'SIE-05': 'Gipso kartono pertvaros', 'SIE-06': 'Mūrinės pertvaros' };
  N.FOUNDATIONS = { 'PAM-01': 'Juostiniai pamatai', 'PAM-02': 'Šiltinta pamatų plokštė', 'PAM-03': 'Poliniai pamatai' };
  N.SLABS = { 'PER-01': 'Gelžbetoninė perdanga', 'PER-02': 'Medinė perdanga' };
  /* T71: sąmatos prielaidos – vienoje vietoje. */
  N.EST_RULES = {
    // tinkuojama mūrinių sienų vidinio paviršiaus dalis – prielaida – tikslinama (buvo įrašyta formulėje „× 0,5“)
    plasterShare: 0.5,
    // vidinis paviršius tinkuojamas: mūrinės išorinės sienos (SIE-01…03) ir mūrinės pertvaros (SIE-06). GK pertvaros (SIE-05) ir medinis
    // karkasas (SIE-04) netinkuojami – glaistomi; glaistymas jau sienų apdailos eilutėje (SAP-02 „Glaistymas ir dažymas“)
    plastered: ['SIE-01', 'SIE-02', 'SIE-03', 'SIE-06'],
  };

  /* Šiltinimas ir šildymas (agentas B). Numatytosios reikšmės = ankstesnis elgesys:
     FAS-01 – EPS 20 cm, kiti fasadai – akmens vata 20 cm (FAS-05), stogas 30 cm, grindys 15 cm (ŠPP – 30 cm). */
  N.INSUL_TYPES = {
    eps: { name: 'Grafitinis EPS', lam: 0.031, price: 'SIL-01' },
    wool: { name: 'Akmens vata', lam: 0.035, price: 'SIL-02' },
    pir: { name: 'PIR plokštės', lam: 0.022, price: 'SIL-03' },
  };
  N.INSUL_WALL = [15, 20, 25, 30];
  N.INSUL_ROOF = [25, 30, 35, 40];
  N.INSUL_FLOOR = [15, 20, 25, 30];
  /** Šiltinimas: {wall, type, defType, types (leidžiami), roof, floor, *0 – numatytieji}. facPrice – lygio fasado kainos ID. */
  N.insulOf = (p, facPrice) => {
    const ex = p.exterior || {};
    if (!facPrice) facPrice = (N.MAT[ex.facade] || {}).price || 'FAS-01';
    const plaster = facPrice === 'FAS-01';
    const types = plaster ? ['eps', 'wool', 'pir'] : ['wool', 'pir']; // ventiliuojamam fasadui EPS netinka (degumas)
    if (ex.structure === 'SIE-04') types.splice(types.indexOf('pir'), 1); // karkasui – garams laidus šiltinimas
    const defType = plaster ? 'eps' : 'wool';
    const type = types.includes(ex.insType) ? ex.insType : defType;
    const floor0 = (ex.foundation || 'PAM-01') === 'PAM-02' ? 30 : 15;
    const I = { wall: +ex.insWall || 20, wall0: 20, type, defType, types, plaster, roof: +ex.insRoof || 30, roof0: 30, floor: +ex.insFloor || floor0, floor0 };
    // numatytasis storis – mažiausias standartinis, kuriam U ≤ U(A++) (STR 2.01.02:2016 6 lentelė; norms.js insulAuto)
    const A = N.Norms && N.Norms.insulAuto && N.Norms.insulAuto(p, I);
    if (A) { if (!+ex.insWall) I.wall = A.wall; if (!+ex.insRoof) I.roof = A.roof; if (!+ex.insFloor) I.floor = A.floor; }
    return I;
  };
  /** Šildymo sistemos (raktas – kainos ID). eff – sezoninis naudingumas šildymui, effW – karštam vandeniui. */
  N.HEATING = {
    'INZ-02': { name: 'Šilumos siurblys oras–vanduo', short: 'Oras–vanduo', eff: 3.3, effW: 2.6, fuel: 'el', ambient: true },
    'INZ-31': { name: 'Geoterminis šilumos siurblys', short: 'Geoterminis', eff: 4.5, effW: 3.2, fuel: 'el', ambient: true },
    'INZ-32': { name: 'Šilumos siurbliai oras–oras', short: 'Oras–oras', eff: 3.0, effW: 0.95, fuel: 'el', ambient: true, noFloor: true, extra: 'INZ-23', note: 'karštas vanduo – elektrinis boileris, be grindinio šildymo' },
    'INZ-33': { name: 'Granulių katilas', short: 'Granulių katilas', eff: 0.85, effW: 0.8, fuel: 'pellet' },
    'INZ-22': { name: 'Dujinis kondensacinis katilas', short: 'Dujinis katilas', eff: 0.97, effW: 0.9, fuel: 'gas', extra: 'INZ-35' },
    'INZ-34': { name: 'Elektrinis katilas', short: 'Elektrinis', eff: 1, effW: 0.95, fuel: 'el' },
  };
  // kuro kaina €/kWh ir neatsinaujinančios pirminės energijos faktorius fPRn (STR 2.01.02:2016 2 priedo 2.18 lentelė)
  N.FUELS = { el: { name: 'elektra', price: 0.25, fp: 2.3 }, gas: { name: 'dujos', price: 0.08, fp: 1.1 }, pellet: { name: 'granulės', price: 0.065, fp: 0.2, ren: true } };
  N.PV_SIZES = [0, 3, 5, 8, 10];

  N.STAGES = [
    { key: 'prep', name: 'Paruošiamieji darbai', crew: 2 },
    { key: 'found', name: 'Pamatai ir rūsys', crew: 5 },
    { key: 'shell', name: 'Sienos ir perdangos', crew: 4 },
    { key: 'roof', name: 'Stogas', crew: 4 },
    { key: 'openings', name: 'Langai ir lauko durys', crew: 3 },
    { key: 'mep', name: 'Inžinerinės sistemos', crew: 3 },
    { key: 'facade', name: 'Fasadas', crew: 4 },
    { key: 'interior', name: 'Vidaus apdaila', crew: 4 },
    { key: 'furniture', name: 'Baldai ir įranga', crew: 2 },
    { key: 'landscape', name: 'Aplinka', crew: 3 },
    { key: 'extras', name: 'Priedai pagal statybų grafiką', crew: 1 }, // T33 / V2-E1: core/price-summary.js
  ];

  const GROUP_NAMES = {
    prep: 'Paruošiamieji darbai', found: 'Pamatai ir rūsys', shell: 'Sienos ir perdangos', roof: 'Stogas',
    openings: 'Langai ir durys', mep: 'Inžinerija', facade: 'Fasadas', interior: 'Vidaus apdaila',
    furniture: 'Baldai ir įranga', landscape: 'Aplinka', extras: 'Priedai pagal statybų grafiką',
  };
  N.GROUP_NAMES = GROUP_NAMES;

  // S5: angos eilutės ir kaina – core/openings.js (N.Core.openingLines / openingCost; senieji vardai N.openingLines / N.openingCost)

  N.estimate = (p, eopts = {}) => {
    const lines = [];
    const S = p.settings;
    const ex = p.exterior || {};
    const U = Object.assign({ water: 'city', sewer: 'city', solar: 0, heat: 'INZ-02', recup: true }, p.utilities || {});
    const add = (stage, id, qty, opts = {}) => {
      if (!(qty > 0)) return;
      // ARCHITEKTURA-v2 E1: vienas kainynas (PRICES → SHEET → KAT). Kainos nėra – eilutė NEDINGSTA: kiekis lieka, kaina 0, src 'missing'
      // (perspėjimas „Trūksta kainos“ sąmatoje, GRK-06 nepatikrintų sąraše ir statybininko PDF prielaidose)
      const pr = N.Core.PriceBook.get(id) || N.Core.PriceBook.missing(id, opts.name);
      if (!id) id = pr.code;
      const mult = opts.mult == null ? 1 : opts.mult;
      const m = pr.m * mult * qty, d = pr.d * mult * qty;
      const extra = pr.src === 'missing' ? 0 : (opts.add || 0) * qty; // trūkstamos kainos eilutė – 0 € (suma nesikeičia, perspėjama)
      lines.push({
        stage, sub: opts.sub || null, id, name: opts.name || pr.name, qty, unit: opts.unit || pr.u,
        m: m + extra, d, t: m + d + extra, h: pr.h * qty * (opts.hmult == null ? 1 : opts.hmult), src: pr.src, level: opts.level, mult,
        tag: opts.tag || null, // S5: 'stk' – stogo konstrukcijos eilutė, kurios gegnės, lotos ir plėvelė – atskiromis STK eilutėmis (quantities.js N.BOM)
        b: opts.b || null, // GRK-13 kiekių pagrindimas: {f: formulė, el: [{k: 'room'|'opening'|'item'|'walls'|'level'|'roof'|'site', …}]}
      });
    };

    const ground = N.groundLevels(p);
    const basements = p.levels.map((l) => l.idx).filter((i) => i < 0 && N.levelPolys(p, i).length);
    const allLevels = [...basements, ...ground];
    const geo = {};
    allLevels.forEach((i) => (geo[i] = N.levelGeom(p, i)));
    const lvl = (i) => N.getLevel(p, i) || { height: 280, slab: 30 };
    const grossArea = (i) => N.Core.areas.levelArea(p, i).axis; // patalpų poligonai iki sienų ašių (core/areas.js)
    // T50: tvoros ir turėklai (p.walls kind 'fence' / 'rail') – ne pastato sienos: į sienų, angų ir fasado kiekius neįtraukiami
    const bldg = (w) => !!w && w.kind !== 'fence' && w.kind !== 'rail';
    const extLen = (i) => geo[i].walls.filter((w) => bldg(w) && w.ext).reduce((s, w) => s + G.dist(w.a, w.b), 0) / 100;
    const intLen = (i) => geo[i].walls.filter((w) => bldg(w) && !w.ext).reduce((s, w) => s + G.dist(w.a, w.b), 0) / 100;
    // T26: pamatai tik po laikančiomis sienomis (išorinės + laikančios vidinės ≥ 15 cm); lengvos pertvaros – ant grindų plokštės
    const bearIntLen = (i) => geo[i].walls.filter((w) => bldg(w) && !w.ext && N.isBearingWall(w)).reduce((s, w) => s + G.dist(w.a, w.b), 0) / 100;
    // T48: laiptų anga perdangoje virš aukšto i − 1 (laiptai aukšte i − 1, centras aukšto i patalpoje) – kaip core/areas.js netArea, m²
    const stairHole = (i) => p.items.filter((it) => (it.level || 0) === i - 1 && (N.ITEMS[it.cat] || {}).stairs && N.levelPolys(p, i).some((P) => G.inPoly([it.x, it.y], P)))
      .reduce((s, it) => { const dm = N.itemDims(it); return s + (dm.w * dm.d) / 1e4; }, 0);
    const holeTxt = (h) => (h > 0 ? ` − laiptų anga ${nf(h)} m²` : '');
    const openArea = (i, ext) =>
      geo[i].openings.filter((x) => bldg(x.wall) && !!x.wall.ext === ext).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);

    const g0 = ground.length ? ground[0] : 0;
    // GRK-13: kiekio pagrindimas (formulė ir elementai, iš kurių skaičiuota)
    const nf = (v, d = 2) => N.fmtN(v, d);
    const B = (f, el) => ({ f, el: el || [] });
    const foot0 = ground.length ? grossArea(g0) : 0;
    const per0 = ground.length ? extLen(g0) : 0;
    const totalGross = allLevels.reduce((s, i) => s + grossArea(i), 0);
    // T32: kiekių pagrindai (sprendimas – docs/reports/t32-plotai.md): grossArea/foot0/totalGross – plotas iki sienų ašių
    // (PAR-04, PAM-02, SIL-06, perdangos, ELE-01/INZ-01, APL-05); pagrinduose rašoma „iki sienų ašių“, ne „užstatymo“ /
    // „bendrasis“ / „statybinis“ plotas – tie rodomi tik iš N.Core.areas (footprint, bend, build).

    /* Paruošiamieji */
    if (totalGross > 0) {
      add('prep', 'PAR-01', 1);
      add('prep', 'PAR-02', 1);
      add('prep', 'PAR-03', 1);
      add('prep', 'PAR-04', Math.round(foot0 * 1.6), { b: B(`pirmo aukšto plotas iki sienų ašių ${nf(foot0)} m² × 1,6 (nuimamas plotas su darbo zona aplink namą – prielaida)`, [{ k: 'level', li: g0 }]) });
      add('prep', 'PAR-05', 1);
    }

    /* Pamatai */
    const fnd = ex.foundation || 'PAM-01';
    if (ground.length) {
      const fEl = [{ k: 'walls', li: g0, ext: true }, { k: 'walls', li: g0, bear: true }];
      if (fnd === 'PAM-01') add('found', 'PAM-01', +(per0 + bearIntLen(g0)).toFixed(1), { name: 'Juostiniai pamatai (išorės ir laikančios sienos)', b: B(`išorinių sienų perimetras ${nf(per0)} m + laikančios vidinės sienos (≥ 15 cm) ${nf(bearIntLen(g0))} m`, fEl) });
      else if (fnd === 'PAM-02') add('found', 'PAM-02', +foot0.toFixed(1), { b: B(`pirmo aukšto plotas iki sienų ašių ${nf(foot0)} m²`, [{ k: 'level', li: g0 }]) });
      else { const PL = N.Core.piles(p); add('found', 'PAM-03', PL.list.length, { name: 'Poliniai pamatai (kas ≤ 2,2 m)', b: B(`polių išdėstymas (N.Core.piles – tas pats pamatų plane ir 3D): ${PL.walls} laikančios sienos, ${nf(PL.len)} m, poliai sienų galuose ir kas ≤ ${nf(PL.spacing / 100)} m = ${PL.list.length} vnt.`, fEl) }); }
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

    /* Sienos ir perdangos */
    const struct = ex.structure || 'SIE-01';
    const part = ex.partition || 'SIE-05';
    const slab = ex.slabType || 'PER-01';
    let extWallArea = 0, lintels = 0, lintI = 0, nLintI = 0; // T47: lintI – sąramos angoms laikančiose vidinėse sienose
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
      const opI = (bear) => geo[i].openings.filter((x) => bldg(x.wall) && !x.wall.ext && N.isBearingWall(x.wall) === bear).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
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
      geo[i].openings.forEach((x) => { if (x.wall && x.wall.ext) lintels += (x.o.w + 50) / 100; else if (bldg(x.wall) && N.isBearingWall(x.wall)) { lintI += (x.o.w + 50) / 100; nLintI++; } });
      if (i > 0) add('shell', slab, +Math.max(0, grossArea(i) - stairHole(i)).toFixed(1), { sub: 'slab:' + i, level: i, name: (N.SLABS[slab] || 'Perdanga') + ' po ' + N.levelName(i).toLowerCase(), b: B(`${N.levelName(i)} – plotas iki sienų ašių ${nf(grossArea(i))} m²${holeTxt(stairHole(i))}`, [{ k: 'level', li: i }]) });
    });
    basements.forEach((i) => { if (ground.length && i === -1) add('found', slab, +Math.max(0, grossArea(i) - stairHole(0)).toFixed(1), { name: 'Perdanga virš rūsio', level: i, b: B(`rūsio plotas iki sienų ašių ${nf(grossArea(i))} m²${holeTxt(stairHole(0))}`, [{ k: 'level', li: i }]) }); });
    // T34: sijos ir kolonos (tarpatramio pasiūlymai, tarpatramis.js)
    if (N.Core && N.Core.Structure && (p.supports || []).length) N.Core.Structure.estLines(p, add, B);
    { const lo = []; ground.forEach((i) => geo[i].openings.forEach((x) => { if (x.wall && x.wall.ext) lo.push({ k: 'opening', id: x.o.id }); }));
      ground.forEach((i) => geo[i].openings.forEach((x) => { if (x.wall && !x.wall.ext && bldg(x.wall) && N.isBearingWall(x.wall)) lo.push({ k: 'opening', id: x.o.id }); }));
      add('shell', 'SIE-07', +(lintels + lintI).toFixed(1), { b: B(`Σ (angos plotis + 0,5 m atramoms): ${lo.length - nLintI} išorinės angos ${nf(lintels, 1)} m${nLintI ? ` + ${nLintI} angos laikančiose vidinėse sienose ${nf(lintI, 1)} m` : ''}`, lo) }); }

    // Laiptai
    p.items.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c || !c.stairs) return;
      const sp = N.stairPrice ? N.stairPrice(it) : { id: c.price, mult: c.mult };
      add('interior', sp.id, 1, { mult: sp.mult, name: c.name, level: it.level, b: B('1 laiptai', [{ k: 'item', id: it.id }]) });
      add('interior', 'LAI-04', N.stairRail ? N.stairRail(it, p) : 4, { name: 'Laiptų turėklai', level: it.level, b: B('turėklų ilgis atvirose laiptų pusėse ir angos aptvare (N.stairRail)', [{ k: 'item', id: it.id }]) });
    });

    /* Stogas */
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

    /* Reljefas ir stogo langai (terrain.js) */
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
    if (N.roofWindows && ground.length) {
      const fit = N.getRoofPlanes && N.getRoofPlanes(p);
      const cnt = {};
      N.roofWindows(p).forEach((w) => {
        const pr = N.ROOF_WIN[w.preset];
        if (!pr || !N.roofWinAllowed(p, pr.kind)) return;
        if (fit && fit.fits && !fit.fits[w.id]) return; // 3D nerado vietos stoge
        (cnt[w.preset] = cnt[w.preset] || 0), cnt[w.preset]++;
      });
      Object.entries(cnt).forEach(([k, n]) => { const pr = N.ROOF_WIN[k]; add('roof', pr.price, n, { mult: pr.mult || 1, name: pr.name }); });
    }

    /* Langai ir durys */
    allLevels.forEach((i) => {
      // S5: eilutės – N.Core.openingLines (core/openings.js; tas pats šaltinis kaip angų žiniaraštis, opening-sched.js)
      geo[i].openings.forEach(({ o }) => {
        const oEl = [{ k: 'opening', id: o.id }];
        N.Core.openingLines(o).forEach((x) => add(x.stage, x.id, x.qty, { mult: x.mult, add: x.add, name: x.name, unit: x.unit, level: i, b: B(x.f, oEl) }));
      });
    });

    /* Fasadas */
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

    /* Vidaus apdaila */
    const indoorRooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3);
    // T71: kambario kraštinių ilgis, kurio siena tinkuojama (N.EST_RULES.plastered) – pagal levelGeom sienas su šiuo kambariu (rooms):
    // išorinė – jos rinkinio konstrukcija (numatyta exterior.structure), vidinė laikanti – jos rinkinys arba SIE-06, pertvara – exterior.partition
    const CWs = N.Core && N.Core.walls;
    const wallCode = (w) => {
      const A = CWs && w.asm ? CWs.asm(w.asm) : null;
      if (w.ext) return (A && A.structure) || struct;
      if (!N.isBearingWall(w)) return part;
      return (A && A.bearing && (A.partition || A.structure)) || 'SIE-06';
    };
    const plasterOf = (r) => {
      const n = r.pts.length, g = geo[r.level] || N.levelGeom(p, r.level);
      let pl = 0, all = 0;
      g.walls.forEach((w) => {
        if (!bldg(w) || !(w.rooms || []).includes(r.id)) return;
        const ok = N.EST_RULES.plastered.includes(wallCode(w));
        for (let k = 0; k < n; k++) {
          const A = r.pts[k], Bp = r.pts[(k + 1) % n], L = G.dist(A, Bp);
          if (L < 1 || G.lineDist(A, Bp, w.a) > 1 || G.lineDist(A, Bp, w.b) > 1) continue;
          const u = [(Bp[0] - A[0]) / L, (Bp[1] - A[1]) / L], sv = (v) => (v[0] - A[0]) * u[0] + (v[1] - A[1]) * u[1];
          const ov = Math.min(Math.max(sv(w.a), sv(w.b)), L) - Math.max(Math.min(sv(w.a), sv(w.b)), 0);
          if (ov > 0) { all += ov; if (ok) pl += ov; }
        }
      });
      return { pl: pl / 100, all: all / 100, frac: all > 0 ? Math.min(1, pl / all) : 0 };
    };
    indoorRooms.forEach((r) => {
      const T = N.ROOM_TYPES[r.type] || N.ROOM_TYPES.room;
      const L = lvl(r.level);
      const area = N.Core.areas.roomNetArea(p, r);
      const per = G.perimeter(r.pts) / 100;
      const nm = r.name || T.name;
      const cntA = N.Core.areas.roomArea(p, r);
      const rEl = [{ k: 'room', id: r.id }], flB = B(area - cntA > 0.05 ? `${nm}: grindų plotas ${nf(area)} m² = patalpos plotas ${nf(cntA)} m² (plane, plotų lentelėje ir PDF) + ${nf(area - cntA)} m² žemiau 1,6 m (grindys įrengiamos, į naudingąjį plotą neįskaičiuojama)` : `${nm}: grindų plotas ${nf(area)} m² (grynasis – tas pats plane, plotų lentelėje ir PDF)`, rEl), peB = B(`${nm}: perimetras ${nf(per)} m`, rEl);
      add('interior', 'GRI-01', +area.toFixed(1), { name: 'Grindų pagrindas – ' + nm, level: r.level, b: flB });
      // S5: šiltinta pamatų plokštė (PAM-02) jau su grindinio šildymo vamzdžiais (kainų katalogas: „Su grindinio šildymo vamzdžiais“, N.BOM PAM-02 –
      // 6,7 m/m²) – pirmo aukšto ant plokštės (be rūsio) patalpoms GRI-02 nebeskaičiuojamas (anksčiau vamzdžiai ir jų kaina – du kartus)
      const ufhInSlab = fnd === 'PAM-02' && !basements.length && r.level === g0;
      if (!ufhInSlab && !T.garage && r.type !== 'tech' && r.type !== 'storage' && !(N.HEATING[U.heat] || {}).noFloor && U.emit !== 'rad') add('mep', 'GRI-02', +area.toFixed(1), { name: 'Grindinis šildymas – ' + nm, level: r.level, b: flB });
      const fm = N.MAT[r.floor || T.floor];
      if (fm && fm.price) {
        add('interior', fm.price, +area.toFixed(1), { mult: fm.mult, name: fm.name + ' – ' + nm, level: r.level, b: flB });
        const sk = N.katSkirting && N.katSkirting(r); // pasirinktos KAT grindjuostės
        if (sk) add('interior', sk.id, +per.toFixed(1), { name: sk.name + ' – ' + nm, level: r.level, b: peB });
        else if (fm.tex !== 'tile' && fm.tex !== 'marble' && fm.tex !== 'stone') add('interior', 'GRI-09', +per.toFixed(1), { name: 'Grindjuostės – ' + nm, level: r.level, b: peB });
      }
      // sienos
      let openings = 0;
      // sujungtos kolinearios sienos turi kaimynų sąrašą – tikriname, ar angos centras ant šio kambario kraštinės
      geo[r.level].openings.forEach(({ o, wall, along }) => {
        if (!wall || !(wall.rooms || []).includes(r.id)) return;
        const L = G.dist(wall.a, wall.b) || 1, t = (along || 0) / L;
        const q = [wall.a[0] + (wall.b[0] - wall.a[0]) * t, wall.a[1] + (wall.b[1] - wall.a[1]) * t];
        if (r.pts.some((a, k) => G.proj(a, r.pts[(k + 1) % r.pts.length], q).d < 2)) openings += (o.w * o.h) / 1e4;
      });
      const AS = N.Attic && N.Attic.roomSurf(p, r); // pastogė: sienos iki nuožulnių lubų, lubos didesnės už grindis
      let wallA = Math.max(0, (AS ? AS.wall : per * (L.height / 100)) - openings);
      const wallTxt = `${AS ? `sienos iki nuožulnių lubų ${nf(AS.wall)} m²` : `perimetras ${nf(per)} m × aukštis ${nf(L.height / 100)} m = ${nf(per * (L.height / 100))} m²`} − angos ${nf(openings)} m²`;
      if (T.wet) {
        const tile = r.tile || { mat: 'tile-white-big', h: 'full' };
        const th = tile.h === 'full' ? L.height : Number(tile.h) || 0;
        const ta = Math.min(wallA, per * (th / 100));
        const tm = N.MAT[tile.mat] || N.MAT['tile-white-big'];
        if (ta > 0) add('interior', tm.price, +ta.toFixed(1), { mult: tm.mult, name: 'Sienų plytelės: ' + tm.short.toLowerCase() + ' – ' + nm, level: r.level, b: B(`${nm}: perimetras ${nf(per)} m × plytelių aukštis ${nf(th / 100)} m, ne daugiau nei sienų plotas be angų (${wallTxt})`, rEl) });
        add('interior', 'VON-06', +(area + per * 0.3).toFixed(1), { name: 'Hidroizoliacija – ' + nm, level: r.level, b: B(`${nm}: grindų plotas ${nf(area)} m² + perimetras ${nf(per)} m × 0,3 m užlaida ant sienų`, rEl) });
        wallA -= ta;
      }
      { const PL = plasterOf(r), PS = N.EST_RULES.plasterShare;
        add('interior', 'SAP-01', +(wallA * PL.frac * PS).toFixed(1), { name: 'Sienų tinkavimas – ' + nm, level: r.level, b: B(`${nm}: (${wallTxt}${T.wet ? ' − plytelės' : ''}) × mūrinių sienų dalis ${nf(PL.frac)} (mūrinės ${nf(PL.pl)} m iš ${nf(PL.all)} m kraštinių; GK pertvaros ir medinis karkasas netinkuojami) × tinkuojama dalis ${nf(PS)} (prielaida – tikslinama)`, rEl) }); }
      // atskirai nudažytos sienos (r.sideMat, 3D dažymas): plotas proporcingas kraštinės ilgiui
      if (r.sideMat && wallA > 0) {
        const base = wallA;
        Object.entries(r.sideMat).forEach(([i, mid]) => {
          const sm = N.MAT[mid], a = r.pts[+i], b = r.pts[(+i + 1) % r.pts.length];
          if (!sm || !a || !b) return;
          const sa = Math.min(wallA, (base * G.dist(a, b)) / 100 / (per || 1));
          if (sm.price && sa > 0) add('interior', sm.price, +sa.toFixed(1), { mult: sm.mult, name: sm.name + ' – ' + nm + ' (viena siena)', level: r.level, b: B(`${nm}: sienų plotas be angų × kraštinės ilgis ${nf(G.dist(a, b) / 100)} m ÷ perimetras ${nf(per)} m`, rEl) });
          wallA -= sa;
        });
      }
      const wm = N.MAT[r.wall || T.wall];
      if (wm && wm.price && wallA > 0) add('interior', wm.price, +wallA.toFixed(1), { mult: wm.mult, name: wm.name + ' – ' + nm, level: r.level, b: B(`${nm}: ${wallTxt}${T.wet ? ' − plytelės' : ''}${r.sideMat ? ' − atskirai dažytos sienos' : ''} = ${nf(wallA)} m²`, rEl) });
      const cm = N.MAT[r.ceil || 'ceil-gk-white'];
      const ceilA = AS && AS.floor > 0 ? area * (AS.ceil / AS.floor) : area;
      if (cm && cm.price && !T.garage) add('interior', cm.price, +ceilA.toFixed(1), { mult: cm.mult, name: cm.name + (AS && ceilA > area * 1.02 ? ' (su nuožulniomis)' : '') + ' – ' + nm, level: r.level, b: B(AS && AS.floor > 0 ? `${nm}: grindų plotas ${nf(area)} m² × nuožulnių lubų santykis ${nf(AS.ceil / AS.floor, 3)}` : `${nm}: lubų plotas = grindų plotas ${nf(area)} m²`, rEl) });
    });

    /* Baldai, įranga, elektra */
    let sockets = 0, switches = 0, lights = 0;
    const roomsWithLight = new Set();
    p.items.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c || c.stairs) return;
      const dm = N.itemDims(it);
      if (c.price === 'ELE-02') { sockets++; return; }
      if (c.price === 'ELE-03') { switches++; return; }
      if (c.light && c.kat) { // KAT šviestuvas: kaina – baldų eilutėje, patalpai bendro šviestuvo nebereikia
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
      if (!c.price) return;
      // įrenginys jau įskaičiuotas inžinerinių sistemų eilutėje (rekuperatorius, šilumos siurblys) – nedubliuojame
      if ((it.cat === 'recup' && U.recup) || (it.cat === 'heatpump-in' && (!U.heat || U.heat === 'INZ-02' || U.heat === 'INZ-31'))) return;
      if (c.outdoor) return; // V2-E8: lauko daiktai – aplinkos objektai (core/site.js), eilutės pridedamos skyriuje „Aplinka“
      // ARCHITEKTURA-v2 E1: viena daikto kaina – eilutės iš N.Core.itemLines (core/takeoff-items.js; tą pačią sumą rodo katalogo kortelė ir virtuvė)
      N.Core.itemLines(p, it).forEach((l) => add(l.stage, l.id, l.qty, { mult: l.mult, name: l.name, level: l.level, unit: l.unit, b: l.b }));
    });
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
      if (U.solar > 0) add('mep', 'ELE-06', U.solar, { b: { f: `pasirinkta saulės elektrinės galia ${U.solar} kW (Išorė → Inžinerija)`, el: [{ k: 'roof' }] } });
    }

    /* Aplinka – V2-E8: visi aplinkos objektai (tvora, lauko zonos, lauko daiktai, likusi veja, laisvi objektai) ir jų kiekiai – core/site.js */
    N.Core.site.derive(p, { foot0, built: totalGross > 0 }).lines.forEach((l) => add('landscape', l.code, l.qty, { mult: l.mult, name: l.name, level: l.level, unit: l.unit, b: B(l.basis, l.el) }));

    /* T33 / V2-E1: priedai pagal statybų grafiką – kiekio eilutės etape „extras“ (core/price-summary.js N.Core.extrasLines).
       Grafikas skaičiuojamas iš sąmatos be priedų (base), todėl ciklo nėra; sąmatos suma – viena (total), subtotal – tik tarpinė suma. */
    const sumK = (ls, k) => ls.reduce((s, l) => s + l[k], 0);
    const stagesOf = (ls) => N.STAGES.map((st) => {
      const sl = ls.filter((l) => l.stage === st.key);
      const h = sumK(sl, 'h');
      return Object.assign({}, st, { lines: sl, hours: h, cost: sumK(sl, 't'), days: sl.length ? Math.max(1, Math.ceil(h / (st.crew * 8))) : 0 });
    }).filter((s) => s.lines.length);
    const base = { lines: lines.slice(), total: sumK(lines, 't'), totalM: sumK(lines, 'm'), totalD: sumK(lines, 'd') };
    base.stages = stagesOf(base.lines);
    if (eopts.extras !== false && N.Core.extrasLines) { try { N.Core.extrasLines(p, base).forEach((l) => lines.push(l)); } catch (e) { console.warn('extras', e); } }

    /* Sumos ir etapai */
    const total = lines.reduce((s, l) => s + l.t, 0);
    const totalM = lines.reduce((s, l) => s + l.m, 0);
    const totalD = lines.reduce((s, l) => s + l.d, 0);
    const hours = lines.reduce((s, l) => s + l.h, 0);
    const stages = stagesOf(lines);
    // naudingasis plotas – be garažo (negyvenamoji patalpa, kaip N.Norms.areas 'neg'); garažas – atskirai (T1)
    const isGar = (r) => !!(N.ROOM_TYPES[r.type] || {}).garage;
    const garageArea = indoorRooms.filter(isGar).reduce((s, r) => s + N.Core.areas.roomNetArea(p, r), 0);
    const heated = indoorRooms.filter((r) => !isGar(r)).reduce((s, r) => s + N.Core.areas.roomNetArea(p, r), 0);
    // naudingasis plotas – kaip normų lentelėje (be žemesnių nei 1,6 m pastogės dalių ir be garažo), kad sąmata ir normos rodytų tą patį skaičių
    // T52: teisingas 0 m² (pvz. visos patalpos žemesnės nei 1,6 m) nepakeičiamas; plotų klaida registruojama ir grąžinama (netErr)
    let netArea = heated, netErr = null;
    try { const A = N.Core.areas(p); if (A && Number.isFinite(A.naud)) netArea = A.naud; } catch (e) { netErr = String((e && e.message) || e); console.error('Sąmata: naudingojo ploto (N.Core.areas) klaida – naudojamas šildomų patalpų plotas', e); }
    // preliminarių kainų dalis – viena taisyklė su GRK-06 (N.PriceUnc.status = 'est'): ne katalogo ir ne savas įkainis
    const est = lines.filter((l) => l.src !== 'sheet' && l.src !== 'own').reduce((s, l) => s + l.t, 0);
    // T32: gross – statybinis plotas iš N.Core.areas (vienas šaltinis); totalGross (iki sienų ašių) – tik kiekiams
    const gross = N.Core.areas(p).build;
    return { lines, total, subtotal: base.total, base: { total: base.total, totalM: base.totalM, totalD: base.totalD }, totalM, totalD, hours, stages, gross, net: netArea, netErr, heated, garage: garageArea, estShare: total ? est / total : 1 };
  };

  /** Simuliacijos etapų raktai 3D vaizdui. */
  N.stageKeys = (p, stageKey) => {
    if (stageKey !== 'shell') return [stageKey];
    const ks = [];
    N.groundLevels(p).forEach((i) => { if (i > 0) ks.push('slab:' + i); ks.push('shell:' + i); });
    return ks;
  };

  /* ---------- Pinigai ir tereriai ----------
     Savininko sprendimas (2026-12-14): sąmata, kainos ir visi dokumentai (PDF, XLSX, pasiūlymai) – eurais (N.fmtMoney);
     tereriai (T) – tik žaidimo balansui: piniginė ir mokėjimai statybų žaidime (N.fmtTer).
     N.fmtT – istorinis vardas, kurį naudoja daug modulių: dabar tai N.fmtMoney (€). Piniginei – N.fmtTer. */
  N.TER = { start: 1000000, per10eur: 1000000 };
  // viena funkcija – N.Core.money(v, ctx) (core/format.js); čia – ploni apvalkalai senam kodui
  /** o.markup – antkainis % (statybininko kaina užsakovui), perduodamas aiškiai; globalių formatuotojų dokumentuose nekeičiame. */
  N.fmtMoney = (v, o) => N.Core.money(v, Object.assign({ ctx: 'doc' }, o));
  N.fmtTer = (v) => N.Core.money(v, 'game');
  N.fmtT = (v, o) => N.fmtMoney(v, o);
  N.fmtE = (v) => N.fmtMoney(v);
  /** T41: viena trukmės apvalinimo taisyklė – mėnesiai visada su 1 skaitmeniu po kablelio („14,0 mėn.“, ne „14 mėn.“). */
  N.fmtMonths = (m) => N.Core.months(m);
  N.fmtN = (v, d = 1) => Number(v).toLocaleString(N.LOCALE, { maximumFractionDigits: d }).replace(/ /g, ' ');
  /** Lietuviška daiktavardžio forma po skaičiaus: 1, 21, 31… – one; 2–9, 22–29… – few; 0, 10–20, 30… – many. */
  N.plural = N.plural || ((n, one, few, many) => { n = Math.abs(Math.round(n)); return n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && (n % 100 < 10 || n % 100 >= 20) ? few : many; });
})();
