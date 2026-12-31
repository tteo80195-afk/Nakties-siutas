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
  N.SLABS = { 'PER-01': 'Gelžbetoninė perdanga', 'PER-02': 'Medinė perdanga' }; // PER-03 (T77, medinės lubų sijos) – tik viršutinio aukšto lubų pasirinkimas, ne projekto perdangos tipas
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
  // 2026-12-20 (informatoriai, data/informatoriai/eksploatacija.csv; ENA, VERT): elektra 0,272–0,285 €/kWh (2026), dujos 0,080–0,084, granulės 0,074 (VERT, didmeninė) – 0,10 (LSTA šuolis);
  // eksploatacijos kainos – ne statybos kaina, todėl be rinkos +10 % (prielaida – tikslinama)
  N.FUELS = { el: { name: 'elektra', price: 0.28, fp: 2.3 }, gas: { name: 'dujos', price: 0.082, fp: 1.1 }, pellet: { name: 'granulės', price: 0.075, fp: 0.2, ren: true } };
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
      // K 2026-12-20: kainos dalis (mult < 1, pvz. baseino vandens paviršius 0,02 × BAS-01) – ir darbo valandų dalis (be to „Aplinka“ M12 gaudavo 5 333 val. ⇒ 183 d. d.)
      lines.push({
        stage, sub: opts.sub || null, id, name: N.tLine ? N.tLine(opts.name || pr.name) : (opts.name || pr.name), qty, unit: opts.unit || pr.u,
        m: m + extra, d, t: m + d + extra, h: pr.h * qty * (opts.hmult == null ? Math.min(1, mult) : opts.hmult),  src: pr.src, level: opts.level, mult,
        origin: opts.origin || null, // S5 (E4): 'takeoff' – kiekis iš N.Core.takeoff (D.takeoff); medžiagų žiniaraštis ir užsakymai ima kiekį iš ten
        mats: opts.mats || null, // e1230: eilutės receptas (kai sluoksniai priklauso nuo vietos – N.GRI01, N.SIE06)
        tag: opts.tag || null, // S5: 'stk' – stogo konstrukcijos eilutė, kurios gegnės, lotos ir plėvelė – atskiromis STK eilutėmis (quantities.js N.BOM)
        b: opts.b || null, // GRK-13 kiekių pagrindimas: {f: formulė, el: [{k: 'room'|'opening'|'item'|'walls'|'level'|'roof'|'site', …}]}
      });
    };

    /* V2-E4: visi kiekiai, išskyrus angas (core/openings.js), baldus (core/takeoff-items.js), aplinką (core/site.js) ir priedus
       (core/price-summary.js), – core/takeoff.js (N.Core.takeoff); čia tik kainos (N.Core.PriceBook per add), eilučių tvarka ta pati */
    if (N.Core.kItemsWrap) N.Core.kItemsWrap(); // K: sodo / kiemo daiktų kodai (core/pricebook.js KItems)
    if (N.Core.archWrap) N.Core.archWrap(p); // K: architektūros bruožų ARCH-* kainos (core/pricebook.js)
    const TK = N.Core.takeoff, TX = TK.ctx(p);
    const addT = (l) => add(l.stage, l.code, l.qty, Object.assign({ origin: 'takeoff' }, l.opts));
    const { allLevels, geo, foot0, totalGross, indoorRooms } = TX; // plotai iki sienų ašių (core/areas.js), T32
    const B = (f, el) => ({ f, el: el || [] }); // GRK-13 kiekio pagrindimas

    /* Paruošiamieji */
    TK.prep(p, TX).forEach(addT);

    /* Pamatai, sienos ir perdangos – V2-E4: core/takeoff.js */
    TK.found(p, TX).forEach(addT);
    TK.shell(p, TX).forEach(addT);

    // Laiptai – core/takeoff.js
    TK.stairs(p, TX).forEach(addT);

    /* Stogas – V2-E4: core/takeoff.js */
    TK.roof(p, TX).forEach(addT);

    /* Reljefas ir stogo langai – core/takeoff.js */
    TK.terrain(p, TX).forEach(addT);
    TK.roofWindows(p, TX).forEach(addT);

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
    // V2-E4: vidaus apdaila (grindys, grindinis šildymas, sienos, plytelės, lubos) – core/takeoff.js
    TK.interior(p, TX).forEach(addT);

    /* Baldai ir įranga – eilutės iš N.Core.itemLines; elektros taškų skaičiavimas (ELE-02/03/04) – core/takeoff.js mep (V2-E4) */
    p.items.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c || c.stairs) return;
      if (c.price === 'ELE-02' || c.price === 'ELE-03' || c.price === 'ELE-04') return;
      if (!c.price) return;
      // įrenginys jau įskaičiuotas inžinerinių sistemų eilutėje (rekuperatorius, šilumos siurblys) – nedubliuojame
      // 2026-12-21 (Statybininko klausimas): rekuperatorius ir šilumos siurblio vidinis blokas plane – sistemos dalis; jų kaina VISADA sąmatoje per inžinerinių sistemų eilutes (rekuperacija INZ-70…74 / natūrali
      // ventiliacija INZ-75/76; šilumos šaltinis INZ-02 / -31 / -32 / -22 / -33 / -34). Anksčiau išjungus rekuperaciją ar pasirinkus dujinį katilą plane pastatytas daiktas buvo įkainojamas dar kartą (INZ-03 / INZ-02)
      // ir „išjungta“ sistema atrodė brangesnė.
      if (it.cat === 'recup' || it.cat === 'heatpump-in') return;
      if (c.outdoor) return; // V2-E8: lauko daiktai – aplinkos objektai (core/site.js), eilutės pridedamos skyriuje „Aplinka“
      // ARCHITEKTURA-v2 E1: viena daikto kaina – eilutės iš N.Core.itemLines (core/takeoff-items.js; tą pačią sumą rodo katalogo kortelė ir virtuvė)
      (N.Core.kItemsWrap && N.Core.kItemsWrap(), N.Core.itemLines(p, it)).forEach((l) => add(l.stage, l.id, l.qty, { mult: l.mult, name: l.name, level: l.level, unit: l.unit, b: l.b }));
    });
    // V2-E4: inžinerija (N.Eng.quantities arba vidurkiai pagal plotą, šildymo šaltinis, vanduo, PV) – core/takeoff.js
    TK.mep(p, TX).forEach(addT);

    /* Aplinka – V2-E8: visi aplinkos objektai (tvora, lauko zonos, lauko daiktai, likusi veja, laisvi objektai) ir jų kiekiai – core/site.js */
    N.Core.site.derive(p, { foot0, built: totalGross > 0 }).lines.forEach((l) => add('landscape', l.code, l.qty, { mult: l.mult, name: l.name, level: l.level, unit: l.unit, b: B(l.basis, l.el) }));

    // naudingasis plotas – be garažo (negyvenamoji patalpa, kaip N.Norms.areas 'neg'); garažas – atskirai (T1)
    const isGar = (r) => !!(N.ROOM_TYPES[r.type] || {}).garage;
    const garageArea = indoorRooms.filter(isGar).reduce((s, r) => s + N.Core.areas.roomNetArea(p, r), 0);
    const heated = indoorRooms.filter((r) => !isGar(r)).reduce((s, r) => s + N.Core.areas.roomNetArea(p, r), 0);
    // naudingasis plotas – kaip normų lentelėje (be žemesnių nei 1,6 m pastogės dalių ir be garažo), kad sąmata ir normos rodytų tą patį skaičių
    // T52: teisingas 0 m² (pvz. visos patalpos žemesnės nei 1,6 m) nepakeičiamas; plotų klaida registruojama ir grąžinama (netErr)
    let netArea = heated, netErr = null;
    try { const A = N.Core.areas(p); if (A && Number.isFinite(A.naud)) netArea = A.naud; } catch (e) { netErr = String((e && e.message) || e); console.error('Sąmata: naudingojo ploto (N.Core.areas) klaida – naudojamas šildomų patalpų plotas', e); }
    // T32: gross – statybinis plotas iš N.Core.areas (vienas šaltinis); totalGross (iki sienų ašių) – tik kiekiams
    const gross = N.Core.areas(p).build;
    /* T33 / V2-E1: priedai pagal statybų grafiką – kiekio eilutės etape „extras“ (core/price-summary.js N.Core.extrasLines).
       Grafikas skaičiuojamas iš sąmatos be priedų (base), todėl ciklo nėra; sąmatos suma – viena (total), subtotal – tik tarpinė suma. */
    const sumK = (ls, k) => ls.reduce((s, l) => s + l[k], 0);
    const stagesOf = (ls) => N.STAGES.map((st) => {
      const sl = ls.filter((l) => l.stage === st.key);
      const h = sumK(sl, 'h');
      return Object.assign({}, st, { lines: sl, hours: h, cost: sumK(sl, 't'), days: sl.length ? Math.max(1, Math.ceil((h * N.Core.PriceBook.market.dur) / (st.crew * 8))) : 0 });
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
  N.fmtTer = (v) => N.Core.money(v); // 2026-12-21: tererių nebėra (savininkas) – „Biudžeto režimas“ eurais; vardas paliktas senam kodui
  N.fmtT = (v, o) => N.fmtMoney(v, o);
  N.fmtE = (v) => N.fmtMoney(v);
  /** T41: viena trukmės apvalinimo taisyklė – mėnesiai visada su 1 skaitmeniu po kablelio („14,0 mėn.“, ne „14 mėn.“). */
  N.fmtMonths = (m) => N.Core.months(m);
  // E4 (S3): Intl.NumberFormat atsimenamas (Number.toLocaleString kiekvieną kartą kuria naują – tūkstančiai kvietimų kiekių pagrinduose); rezultatas tas pats
  const NF = new Map();
  N.fmtN = (v, d = 1) => { const k = N.LOCALE + '|' + d; let f = NF.get(k); if (!f) { f = new Intl.NumberFormat(N.LOCALE, { maximumFractionDigits: d }); NF.set(k, f); } return f.format(Number(v)).replace(/ /g, ' ');; };
  /** Lietuviška daiktavardžio forma po skaičiaus: 1, 21, 31… – one; 2–9, 22–29… – few; 0, 10–20, 30… – many. */
  N.plural = N.plural || ((n, one, few, many) => { n = Math.abs(Math.round(n)); return n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && (n % 100 < 10 || n % 100 >= 20) ? few : many; });
})();
