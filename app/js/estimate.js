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
    // sienų ilgiai, angos ir pamatų / sienų / stogo / fasado kiekiai – core/takeoff.js (N.Core.takeoff.ctx)
    const grossArea = (i) => N.Core.areas.levelArea(p, i).axis; // patalpų poligonai iki sienų ašių (core/areas.js)

    const g0 = ground.length ? ground[0] : 0;
    // GRK-13: kiekio pagrindimas (formulė ir elementai, iš kurių skaičiuota)
    const nf = (v, d = 2) => N.fmtN(v, d);
    const B = (f, el) => ({ f, el: el || [] });
    const foot0 = ground.length ? grossArea(g0) : 0;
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

    /* Pamatai, sienos ir perdangos – V2-E4: kiekiai iš core/takeoff.js (N.Core.takeoff), čia – tik kainos (N.Core.PriceBook per add) */
    const TK = N.Core.takeoff, TX = TK.ctx(p);
    const addT = (l) => add(l.stage, l.code, l.qty, l.opts);
    const fnd = TX.fnd;
    const part = ex.partition || 'SIE-05';
    TK.found(p, TX).forEach(addT);
    TK.shell(p, TX).forEach(addT);

    // Laiptai
    p.items.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c || !c.stairs) return;
      const sp = N.stairPrice ? N.stairPrice(it) : { id: c.price, mult: c.mult };
      add('interior', sp.id, 1, { mult: sp.mult, name: c.name, level: it.level, b: B('1 laiptai', [{ k: 'item', id: it.id }]) });
      add('interior', 'LAI-04', N.stairRail ? N.stairRail(it, p) : 4, { name: 'Laiptų turėklai', level: it.level, b: B('turėklų ilgis atvirose laiptų pusėse ir angos aptvare (N.stairRail)', [{ k: 'item', id: it.id }]) });
    });

    /* Stogas – V2-E4: core/takeoff.js */
    TK.roof(p, TX).forEach(addT);

    /* Reljefas (core/takeoff.js) ir stogo langai */
    TK.terrain(p, TX).forEach(addT);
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

    /* Fasadas – V2-E4: core/takeoff.js (core/facade.js zonos – kai atsiras) */
    TK.facade(p, TX).forEach(addT);

    /* Vidaus apdaila */
    const indoorRooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3);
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
      if (part === 'SIE-06' || true) add('interior', 'SAP-01', +(wallA * 0.5).toFixed(1), { name: 'Sienų tinkavimas – ' + nm, level: r.level, b: B(`${nm}: (${wallTxt}${T.wet ? ' − plytelės' : ''}) × 0,5 (tinkuojama apie pusę sienų – prielaida, tikslinama)`, rEl) });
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

    // naudingasis plotas – be garažo (negyvenamoji patalpa, kaip N.Norms.areas 'neg'); garažas – atskirai (T1)
    const isGar = (r) => !!(N.ROOM_TYPES[r.type] || {}).garage;
    const garageArea = indoorRooms.filter(isGar).reduce((s, r) => s + N.Core.areas.roomNetArea(p, r), 0);
    const heated = indoorRooms.filter((r) => !isGar(r)).reduce((s, r) => s + N.Core.areas.roomNetArea(p, r), 0);
    // naudingasis plotas – kaip normų lentelėje (be žemesnių nei 1,6 m pastogės dalių ir be garažo), kad sąmata ir normos rodytų tą patį skaičių
    let netArea = heated;
    try { const A = N.Core.areas(p); if (A && A.naud > 0) netArea = A.naud; } catch (e) {}
    // T32: gross – statybinis plotas iš N.Core.areas (vienas šaltinis); totalGross (iki sienų ašių) – tik kiekiams
    const gross = N.Core.areas(p).build;
    /* T33 / V2-E1: priedai pagal statybų grafiką – kiekio eilutės etape „extras“ (core/price-summary.js N.Core.extrasLines).
       Grafikas skaičiuojamas iš sąmatos be priedų (base), todėl ciklo nėra; sąmatos suma – viena (total), subtotal – tik tarpinė suma. */
    const sumK = (ls, k) => ls.reduce((s, l) => s + l[k], 0);
    const stagesOf = (ls) => N.STAGES.map((st) => {
      const sl = ls.filter((l) => l.stage === st.key);
      const h = sumK(sl, 'h');
      return Object.assign({}, st, { lines: sl, hours: h, cost: sumK(sl, 't'), days: sl.length ? Math.max(1, Math.ceil(h / (st.crew * 8))) : 0 });
    }).filter((s) => s.lines.length);
    const base = { lines: lines.slice(), total: sumK(lines, 't'), totalM: sumK(lines, 'm'), totalD: sumK(lines, 'd'), net: netArea, gross };
    base.stages = stagesOf(base.lines);
    if (eopts.extras !== false && N.Core.extrasLines) { try { N.Core.extrasLines(p, base).forEach((l) => lines.push(l)); } catch (e) { console.warn('extras', e); } }

    /* Sumos ir etapai */
    const total = lines.reduce((s, l) => s + l.t, 0);
    const totalM = lines.reduce((s, l) => s + l.m, 0);
    const totalD = lines.reduce((s, l) => s + l.d, 0);
    const hours = lines.reduce((s, l) => s + l.h, 0);
    const stages = stagesOf(lines);
    // preliminarių kainų dalis – viena taisyklė su GRK-06 (N.PriceUnc.status = 'est'): ne katalogo ir ne savas įkainis
    const est = lines.filter((l) => l.src !== 'sheet' && l.src !== 'own').reduce((s, l) => s + l.t, 0);
    return { lines, total, subtotal: base.total, base: { total: base.total, totalM: base.totalM, totalD: base.totalD }, totalM, totalD, hours, stages, gross, net: netArea, heated, garage: garageArea, estShare: total ? est / total : 1 };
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
