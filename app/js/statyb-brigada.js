/* STATYB 7 ratas: dokumentai statybininkui ir brigadai – be išorinių paslaugų (docs/komanda/statybininkas.md).
   1) MEDŽIAGŲ UŽSAKYMO SĄRAŠAS pagal etapą su atsargos %: medžiagos ir kiekiai – N.BOM(p) (quantities.js, KAINOS: sąmatos eilutė × sąnaudų norma, grupė = etapas);
      čia pridedama tik atsarga užsakymui (p.statyb.order = { reserve %, by: { etapas: % } }) ir apvalinimas iki pakuočių (N.Packs). Normose atraižos jau
      įskaičiuotos – atsarga yra papildomas rezervas (lūžis, brokas, pristatymo paklaida). Betonui, žemės darbams ir vienetiniams gaminiams atsarga netaikoma.
      Sąmatos atsarga NEKEIČIA.
   2) PJOVIMO SĄRAŠAS gegnėms ir sijoms: gegnės – N.RoofGeo.structure(p) (kiekvienos gegnės ilgis ir šlaito nuolydis), sijos ir kolonos – p.supports,
      plieninės sąramos – N.Core.Structure.bigOpenings. Vienodi ilgiai sugrupuojami; ruošinių skaičius – „pirmas tinkantis, nuo ilgiausio“ (FFD) į standartinio
      ilgio lentas (p.statyb.cut = { stock m, allow cm }). Ilgesnės už ruošinį detalės pažymimos „specialus ilgis“. Preliminaru – matmenis tikslina konstruktorius.
   3) DARBŲ ŽINIARAŠTIS brigadai: etapai, datos, darbo dienos, valandos ir brigados dydis – N.Schedule.simulate (KAINŲ grafikas), darbai su kiekiais ir
      valandomis – N.estimate etapų eilutės. Stulpelis „Atlikta“ – pildyti ranka.
   Eksportas: CSV (kabliataškis, dešimtainis kablelis) ir PDF (per esamą N.exportPDF su lietuvišku šriftu; N.Statyb.crewPdf).
   API: N.Statyb.orderList(p), setReserve(p, %, etapas?), cutList(p), setCut(p, { stock, allow }), workSheet(p), orderCSV / cutCSV / workCSV(p), crewPdfPages(doc, p, lt), crewPdf(p). */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const N = (root.N = root.N || {});
  const S = (N.Statyb = N.Statyb || {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 2 : d).replace('.', N.Statyb.dc));
  const csv = (rows) => '\ufeff' + rows.map((r) => r.map((c) => '"' + String(c == null ? '' : typeof c === 'string' ? N.Statyb.tr(c) : c).replace(/"/g, '""') + '"').join(';')).join('\r\n') + '\r\n';
  const bump = (p) => { p._rev = (p._rev || 0) + 1; if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p); };
  const dstr = (d) => (d instanceof Date && !isNaN(d) ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') : '');

  /* ---------- 1) medžiagų užsakymas pagal etapą ---------- */
  const NO_RES = /betonas|gruntas|grunto|kasim|išvež|plienin|klijuota mediena|sąramos|perdangos plokštės/i; // užsakoma tiksliu tūriu, paslauga arba vienetais pagal brėžinį
  const NO_RES_GROUP = 'Gaminiai ir įranga';
  const ceilTo = (x, step) => { const k = Math.ceil(x / step - 1e-6); return step === 1 ? k : Math.round(k * step * 1e6) / 1e6; };
  const reserveOf = (p, group) => { const o = (p.statyb && p.statyb.order) || {}; const g = o.by && o.by[group]; return g != null && isFinite(+g) ? +g : o.reserve != null && isFinite(+o.reserve) ? +o.reserve : 5; };
  function orderList(p) {
    if (!N.BOM || !N.estimate) return null;
    let bom;
    try { bom = N.BOM(p, N.estimate(p)); } catch (e) { return null; }
    const groups = [];
    bom.forEach((x) => {
      let g = groups.find((q) => q.name === x.group);
      if (!g) { g = { name: x.group, reserve: reserveOf(p, x.group), rows: [] }; groups.push(g); }
      const noRes = x.group === NO_RES_GROUP || NO_RES.test(x.name) || x.unit === 'kompl.';
      const pct = noRes ? 0 : g.reserve, need = x.raw != null ? x.raw : x.qty, raw = need * (1 + pct / 100);
      const pack = N.Packs && N.Packs.of ? N.Packs.of(x.name, x.unit) : null, packs = pack ? N.Packs.count(raw, pack) : null;
      const order = pack ? packs * pack.size : ceilTo(raw, x.unit === 'vnt' || raw >= 100 ? 1 : 0.1);
      g.rows.push({ name: x.name, unit: x.unit, need, pct, noRes, order, packs, pack: pack ? `${packs} ${pack.name} po ${String(pack.size).replace('.', N.Statyb.dc)} ${x.unit}` : '', from: x.from });
    });
    return { reserve: reserveOf(p, null), groups, n: bom.length };
  }
  /** Atsarga užsakymui, %: visam sąrašui arba vienam etapui (group); tuščia reikšmė etapui – grįžta prie bendros. */
  function setReserve(p, pct, group) {
    const v = typeof pct === 'string' ? parseFloat(pct.replace(',', '.')) : +pct, ok = isFinite(v) && v >= 0 && v <= 50;
    p.statyb = Object.assign({}, p.statyb);
    const o = (p.statyb.order = Object.assign({}, p.statyb.order));
    if (group) { o.by = Object.assign({}, o.by); if (ok) o.by[group] = v; else delete o.by[group]; } else if (ok) o.reserve = v; else delete o.reserve;
    bump(p);
    return orderList(p);
  }
  function orderCSV(p) {
    const O = orderList(p), rows = [['Etapas', 'Medžiaga', 'Vnt.', 'Kiekis pagal normas', 'Atsarga, %', 'Užsakyti', 'Pakuotės', 'Sąmatos eilutės']];
    if (O) O.groups.forEach((g) => g.rows.forEach((r) => rows.push([g.name, r.name, r.unit, fn(r.need, r.need >= 100 ? 0 : 2), r.noRes ? 'netaikoma' : fn(r.pct, 0), fn(r.order, r.order % 1 ? 1 : 0), r.pack, r.from])));
    if (S.gapRows) S.gapRows(p).forEach((g) => rows.push(['Neįskaičiuota – patikrinkite', g[0], '', '', '', '', '', `${g[1]}: ${g[2]}`]));
    rows.push([]);
    rows.push(['Kiekiai – iš sąmatos medžiagų žiniaraščio (normose atraižos įskaičiuotos); atsarga – papildomas rezervas užsakymui, sąmatos nekeičia. Betonui, žemės darbams ir vienetiniams gaminiams atsarga netaikoma. Preliminaru – tikslūs kiekiai darbo projekte.']);
    return csv(rows);
  }

  /* ---------- 2) pjovimo sąrašas ---------- */
  const STOCKS = [4.8, 5.4, 6.0];
  const cutOf = (p) => { const o = (p.statyb && p.statyb.cut) || {}; return { stock: STOCKS.includes(+o.stock) ? +o.stock : 6.0, allow: o.allow != null && +o.allow >= 0 && +o.allow <= 30 ? +o.allow : 5 }; };
  /** Ruošinių skaičius: detalės (ilgiai m) dedamos nuo ilgiausios į pirmą ruošinį, kuriame telpa (FFD). Grąžina ruošinius su detalėmis ir likučiu. */
  function pack1d(lens, stock) {
    const bins = [];
    lens.slice().sort((a, b) => b - a).forEach((L) => { let b = bins.find((q) => q.left >= L - 1e-9); if (!b) { b = { left: stock, pieces: [] }; bins.push(b); } b.pieces.push(L); b.left = Math.round((b.left - L) * 1e6) / 1e6; });
    return bins;
  }
  /** MEDINĖS PERDANGŲ SIJOS (PER-02): išdėstymas pagal perdangų taisyklę – prielaida. Kiekvienam laukui tarp atramų (N.Core.Structure.spanAt: laikančios
      sienos ir sijos) sijos klojamos trumpesne kryptimi kas „step“ cm; skerspjūvis 50 × h, h – mažiausias lentelės (N.STRUCT_RULES.slab.rows, PER-02)
      aukštis, kurio tarpatramis ≥ lauko tarpatramio, bet ne mažesnis už projekto perdangos konstrukcinį storį; ilgis = tarpatramis + 2 × atrama.
      → { bays: [{ li, kind, span (m), other (m), n, len (m), b, h, need (mm) | null, over, src }], step, bearing, src } */
  function joists(p) {
    const CS = N.Core && N.Core.Structure, RU = N.STRUCT_RULES || {}, out = { bays: [], step: 40, bearing: 15, b: 50, src: '' };
    if (!CS || !CS.spanAt || !CS.slabsD) return out;
    let slabs = [];
    try { slabs = CS.slabsD(p).filter((s) => s.code === 'PER-02'); } catch (e) { slabs = []; }
    const rows = ((RU.slab || {}).rows || []).filter((r) => r.type === 'PER-02').sort((a, c) => a.tMm - c.tMm);
    out.src = String((rows[0] || {}).src || '').replace(/TODO-patikrinti:?\s*/g, 'prielaida – tikslinama: ');
    const m = /kas (\d+) cm/.exec((rows[0] || {}).name || ''); if (m) out.step = +m[1];
    slabs.forEach((sl) => {
      const polys = (p.rooms || []).filter((r) => r.level === sl.li && !(N.isOutdoor && N.isOutdoor(r)) && r.pts && r.pts.length >= 3).map((r) => r.pts);
      if (!polys.length) return;
      const xs = [], ys = []; polys.forEach((q) => q.forEach((v) => { xs.push(v[0]); ys.push(v[1]); }));
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), bays = new Map(), G = N.G;
      for (let x = x0 + 50; x < x1; x += 100) for (let y = y0 + 50; y < y1; y += 100) {
        if (!polys.some((q) => G.inPoly([x, y], q))) continue;
        let g = null;
        try { g = CS.spanAt(p, sl.li, [x, y]); } catch (e) { g = null; }
        if (!g || !isFinite(g.span) || !(g.span > 30)) continue;
        const key = g.axis + '|' + ((g.lo && g.lo.s && g.lo.s.id) || '') + '|' + ((g.hi && g.hi.s && g.hi.s.id) || '') + '|' + Math.round(g.span / 10);
        const c = g.axis === 0 ? y : x, bq = bays.get(key) || { axis: g.axis, span: g.span, lo: c, hi: c, other: 0 };
        bq.span = Math.max(bq.span, g.span); bq.lo = Math.min(bq.lo, c); bq.hi = Math.max(bq.hi, c); if (isFinite(g.other)) bq.other = Math.max(bq.other, g.other); bays.set(key, bq);
      }
      [...bays.values()].forEach((bq) => {
        // lauko ilgis statmenai sijoms: laisvas atstumas tarp atramų (spanAt „other“), jei žinomas; kitaip – pagal bandymo taškus
        const other = Math.min(bq.other > 0 ? bq.other : Infinity, bq.hi - bq.lo + 100), need = rows.find((r) => bq.span <= r.maxSpanCm + 0.5) || null, top = rows[rows.length - 1];
        const h = need ? need.tMm : top ? top.tMm : sl.tMm;
        out.bays.push({ li: sl.li, kind: sl.kind, span: bq.span / 100, other: other / 100, n: Math.floor(other / out.step + 1e-6) + 1, len: (bq.span + 2 * out.bearing) / 100, b: out.b, h, need: need ? need.tMm : null, over: !need, thin: sl.tMm < h - 0.5, max: top ? top.maxSpanCm / 100 : null, projT: sl.tMm });
      });
    });
    out.bays.sort((a, c) => a.li - c.li || c.span - a.span);
    out.n = out.bays.reduce((x, q) => x + q.n, 0);
    out.m3 = out.bays.reduce((x, q) => x + (q.n * q.len * q.b * q.h) / 1e6, 0);
    return out;
  }
  /** ILGOS GEGNĖS (pjovimo ilgis > ruošinio): alternatyvos su kainos skirtumu pagal KAINŲ įkainius (N.Core.PriceBook: STK-01 stogo mediena C24, SIJ-02 klijuota
      mediena GL24h). Programa nesirenka – „pasirinkite su konstruktoriumi“. → { n, len, sec, vol, stock, alts: [{ id, name, delta (€ | null), detail }] } | null */
  function longRafters(p) {
    const C = cutList(p), L = C.timber.filter((g) => g.long && /egnė/.test(g.what));
    if (!L.length) return null;
    const PB = N.Core && N.Core.PriceBook, get = (c) => { try { return PB && PB.get ? PB.get(c) : null; } catch (e) { return null; } };
    const stk = get('STK-01'), gl = get('SIJ-02'), vol = L.reduce((s, g) => { const [b, h] = g.sec.split('×').map((x) => +x); return s + (g.n * g.len * b * h) / 1e6; }, 0), n = L.reduce((s, g) => s + g.n, 0);
    const lap = 1.0, volLap = L.reduce((s, g) => { const [b, h] = g.sec.split('×').map((x) => +x); return s + (g.n * lap * b * h) / 1e6; }, 0);
    const glM3 = gl ? gl.m / 0.0504 : null; // SIJ-02 – už 1 m GL24h 140×360 (0,0504 m³/m), medžiagų dalis
    return { n, lenMax: Math.max(...L.map((g) => g.len)), secs: [...new Set(L.map((g) => g.sec))], vol, stock: C.stock, lap,
      alts: [
        { id: 'special', name: 'Vientisa pjautinė mediena C24, specialaus ilgio', delta: 0, detail: `${n} vnt. ilgesnių nei ${fn(C.stock, 1)} m – užsakoma pagal ilgį; sąmatoje jau įskaičiuota tuo pačiu įkainiu${stk ? ` (${fn(stk.m + stk.d, 0)} €/m³)` : ''}, bet ilgos medienos kaina ir tiekimo terminas gali skirtis (prielaida – tikslinama)` },
        { id: 'splice', name: `Standartinio ilgio (≤ ${fn(C.stock, 1)} m) dalys, sujungtos virš atramos`, delta: stk ? volLap * (stk.m + stk.d) : null, detail: `kiekviena gegnė iš dviejų dalių su ~${fn(lap, 1)} m užlaida virš gulekšnio ar laikančios sienos: papildomai ${fn(volLap, 2)} m³ medienos; reikalinga tarpinė atrama – gulekšnio ir statramsčių kaina į skirtumą neįskaičiuota (įkainio nėra)` },
        { id: 'glulam', name: 'Klijuota mediena GL24h (arba LVL), to paties skerspjūvio', delta: stk && glM3 ? vol * (glM3 - stk.m) : null, detail: `${fn(vol, 2)} m³: klijuotos medienos medžiaga ~${glM3 ? fn(glM3, 0) : '—'} €/m³ vietoje ${stk ? fn(stk.m, 0) : '—'} €/m³ (darbas tas pats); LVL įkainio programoje nėra – orientuotis į klijuotos medienos kainą (prielaida – tikslinama)` },
      ], advice: 'Pasirinkite su konstruktoriumi: nuo sprendimo priklauso gegnių skerspjūvis, mazgai ir atramos.' };
  }
  function cutList(p) {
    const C = cutOf(p), out = { stock: C.stock, allow: C.allow, stocks: STOCKS, timber: [], steel: [], notes: [] };
    let st = null;
    try { st = N.RoofGeo && N.RoofGeo.structure ? N.RoofGeo.structure(p) : null; } catch (e) { st = null; }
    const add = (what, sec, lenM, angle, n) => { const L = Math.ceil((lenM * 100 + C.allow) - 1e-6) / 100; let g = out.timber.find((q) => q.what === what && q.sec === sec && Math.abs(q.len - L) < 1e-9 && q.angle === angle); if (!g) { g = { what, sec, len: L, net: Math.round(lenM * 1000) / 1000, angle, n: 0 }; out.timber.push(g); } g.n += n || 1; return g; };
    if (st) (st.roofs || []).forEach((r) => {
      (r.faces || []).forEach((f) => (f.rafters || []).forEach((q) => add('Gegnė', r.sec.name, q.len / 100, Math.round(f.pitch), 1)));
      const len3 = (sg) => Math.hypot(sg.a[0] - sg.b[0], sg.a[1] - sg.b[1], (sg.a[2] || 0) - (sg.b[2] || 0)) / 100; // briaunų ir slėnių atkarpos – 3D taškai cm
      if (r.hsec) { (r.hips.segs || []).forEach((sg) => add('Briaunos gegnė', r.hsec.name, len3(sg), null, 1)); (r.valleys.segs || []).forEach((sg) => add('Slėnio gegnė', r.hsec.name, len3(sg), null, 1)); }
    });
    const sup = p.supports || [], CS = N.Core && N.Core.Structure, bear = ((N.STRUCT_RULES || {}).beam || {}).bearingCm || 20;
    sup.filter((x) => x.kind === 'beam').forEach((x) => { const row = CS && CS.beamRow ? CS.beamRow(x) || {} : {}, L = Math.hypot(x.a[0] - x.b[0], x.a[1] - x.b[1]) / 100; if (row.mat === 'glulam' || /^GL/.test(x.product || '')) add('Klijuotos medienos sija ' + (x.product || ''), (row.bMm || '') + '×' + (row.hMm || ''), L, null, 1); else out.steel.push({ what: row.name || 'Plieninė sija ' + x.product, product: x.product, len: Math.round(L * 100) / 100, n: 1, note: `atrama kiekviename gale ≥ ${bear} cm` }); });
    sup.filter((x) => x.kind === 'column').forEach((x) => { const row = CS && CS.colRow ? CS.colRow(x) || {} : {}, lv = (N.getLevel && N.getLevel(p, x.level)) || { height: 280 }; const g = out.steel.find((q) => q.product === x.product && q.col); if (g) g.n++; else out.steel.push({ what: row.name || 'Kolona ' + x.product, product: x.product, len: Math.round(lv.height) / 100, n: 1, col: true, note: 'ilgis = aukšto aukštis; tikslinti pagal sijos apačią' }); });
    try { (CS && CS.bigOpenings ? CS.bigOpenings(p) : []).forEach((q) => { const pr = (q.own || q.heb || {}).id; if (pr) out.steel.push({ what: 'Plieninė sąrama ' + pr, product: pr, len: Math.round(q.L) / 100, n: 1, note: `angos plotis ${fn(q.o.w / 100, 2)} m` }); }); } catch (e) { /* sąramų nėra */ }
    // medinės perdangų sijos (PER-02) – išdėstymas pagal perdangų taisyklę (prielaida)
    const J = joists(p);
    out.joists = J;
    J.bays.forEach((q) => { const lv = N.levelName ? N.levelName(q.li).toLowerCase() : q.li + ' a.'; const g = add('Perdangos sija (virš ' + lv + ')', q.b + '×' + q.h, q.len, null, q.n); g.joist = true; g.over = g.over || q.over; g.thin = g.thin || q.thin; g.span = q.span; });
    out.timber.sort((a, b) => a.what.localeCompare(b.what, 'lt') || a.sec.localeCompare(b.sec) || b.len - a.len);
    out.timber.forEach((g, i) => { g.pos = i + 1; g.long = g.len > C.stock + 1e-9; });
    out.timber.filter((g) => !g.joist).forEach((g) => { g.joist = false; });
    // ruošiniai pagal skerspjūvį
    out.stockList = [];
    [...new Set(out.timber.map((g) => g.sec))].forEach((sec) => {
      const pcs = []; out.timber.filter((g) => g.sec === sec && !g.long).forEach((g) => { for (let i = 0; i < g.n; i++) pcs.push(g.len); });
      const long = out.timber.filter((g) => g.sec === sec && g.long), bins = pack1d(pcs, C.stock), used = pcs.reduce((s, x) => s + x, 0), total = bins.length * C.stock;
      const [b, h] = sec.split('×').map((x) => +x);
      out.stockList.push({ sec, stock: C.stock, n: bins.length, m: total, used, waste: total > 0 ? 1 - used / total : 0, m3: (total * b * h) / 1e6, special: long.map((g) => ({ len: g.len, n: g.n })), bins: bins.map((q) => ({ pieces: q.pieces, left: q.left })) });
    });
    out.sum = { pieces: out.timber.reduce((s, g) => s + g.n, 0), m: out.timber.reduce((s, g) => s + g.n * g.len, 0), net: out.timber.reduce((s, g) => s + g.n * g.net, 0), stockPieces: out.stockList.reduce((s, x) => s + x.n, 0), m3: out.stockList.reduce((s, x) => s + x.m3, 0), special: out.timber.filter((g) => g.long).reduce((s, g) => s + g.n, 0) };
    if (!out.timber.length) out.notes.push('Medinių gegnių ir sijų projekte nėra (plokščias stogas arba gelžbetoninės konstrukcijos).');
    if (J.bays.length) out.notes.push(`Perdangos sijos C24 kas ${J.step} cm – išdėstymas pagal perdangų taisyklę (prielaida): skerspjūvis ${J.b} × h pagal lauko tarpatramį, ilgis = tarpatramis + 2 × ${J.bearing} cm atrama; šaltinis: ${J.src.replace(/^prielaida – tikslinama: /, '')}. Reikia konstruktoriaus skaičiavimo.` + (J.bays.some((q) => q.over) ? ` Yra laukų, kurių tarpatramis viršija lentelės ribą ${fn(J.bays[0].max, 1)} m – ten reikia tarpinės atramos (žr. „Laikantys elementai“).` : ''));
    return out;
  }
  function setCut(p, o) {
    p.statyb = Object.assign({}, p.statyb);
    const c = (p.statyb.cut = Object.assign({}, p.statyb.cut));
    if (o && o.stock != null && STOCKS.includes(+o.stock)) c.stock = +o.stock;
    if (o && o.allow != null) { const v = typeof o.allow === 'string' ? parseFloat(o.allow.replace(',', '.')) : +o.allow; if (isFinite(v) && v >= 0 && v <= 30) c.allow = v; }
    bump(p);
    return cutList(p);
  }
  function cutCSV(p) {
    const C = cutList(p), rows = [['Poz.', 'Detalė', 'Skerspjūvis, mm', 'Pjovimo ilgis, m', 'Ilgis be užlaidos, m', 'Kiekis, vnt', 'Galų pjovimo kampas, °', 'Pastaba']];
    C.timber.forEach((g) => rows.push([g.pos, g.what, g.sec, fn(g.len, 2), fn(g.net, 3), g.n, g.angle != null ? g.angle : '', g.over ? 'tarpatramis viršija lentelės ribą – reikia tarpinės atramos (konstruktorius)' : g.long ? `ilgesnė už ${fn(C.stock, 1)} m ruošinį – specialus ilgis arba sudūrimas (sprendžia konstruktorius)` : g.joist ? `tarpatramis ${fn(g.span, 2)} m; išdėstymas – prielaida${g.thin ? '; aukštesnė už projekto perdangos konstrukcinį storį' : ''}` : '']));
    rows.push([]);
    rows.push(['Ruošiniai', 'Skerspjūvis, mm', 'Ruošinio ilgis, m', 'Ruošinių, vnt', 'Iš viso, m', 'Tūris, m³', 'Atraižos, %', 'Specialaus ilgio']);
    C.stockList.forEach((x) => rows.push(['Ruošiniai', x.sec, fn(x.stock, 1), x.n, fn(x.m, 1), fn(x.m3, 2), fn(x.waste * 100, 0), x.special.map((q) => `${q.n} × ${fn(q.len, 2)} m`).join(', ')]));
    const LR = longRafters(p);
    // dokumentuose brigadai kainų nėra – alternatyvos be kainos skirtumo (jis rodomas statybininko lange)
    if (LR) { rows.push([]); rows.push(['Ilgos gegnės', `Alternatyvos (${LR.n} vnt. ilgesnės už ${fn(LR.stock, 1)} m ruošinį)`]); LR.alts.forEach((x) => rows.push(['Ilgos gegnės', x.name])); rows.push(['Ilgos gegnės', LR.advice]); }
    if (C.steel.length) { rows.push([]); rows.push(['Plienas', 'Elementas', 'Profilis', 'Ilgis, m', '', 'Kiekis, vnt', '', 'Pastaba']); C.steel.forEach((x) => rows.push(['Plienas', x.what, x.product, fn(x.len, 2), '', x.n, '', x.note || ''])); }
    rows.push([]);
    rows.push([`Pjovimo ilgis = ilgis pagal stogo modelį + ${fn(C.allow, 0)} cm užlaida galams. Ruošiniai – standartinio ${fn(C.stock, 1)} m ilgio (prielaida). Preliminaru – matmenis ir mazgus tikslina konstruktorius; prieš pjaunant pamatuoti vietoje.`]);
    C.notes.forEach((n) => rows.push([n]));
    return csv(rows);
  }

  /* ---------- 3) darbų žiniaraštis brigadai ---------- */
  function workSheet(p) {
    if (!N.estimate) return null;
    let est, sim = null, start = null;
    try { est = N.estimate(p); } catch (e) { return null; }
    try { start = N.Core.Price.startOf(p); sim = N.Schedule.simulate(p, est, start, Object.assign({ events: false }, N.Core.Price.argsOf ? N.Core.Price.argsOf(p) : {})); } catch (e) { sim = null; }
    const date = (wd) => { try { return dstr(N.Schedule.wdDate(sim.startDate, Math.round(wd))); } catch (e) { return ''; } };
    const steps = sim ? (sim.stages || []).map((s) => ({ key: s.key, name: s.name, start: date(s.start), end: date(s.end), days: s.work, hours: s.hrs, crew: s.crew, stages: s.est || [] })) : [];
    const stages = (est.stages || []).map((s) => ({ key: s.key, name: s.name, crew: s.crew, hours: s.hours, days: s.days, rows: (s.lines || []).filter((l) => l.h > 0.05).map((l) => ({ code: l.id, name: l.name, qty: l.qty, unit: l.unit, h: l.h })) })).filter((s) => s.rows.length);
    return { steps, stages, hours: stages.reduce((s, x) => s + x.rows.reduce((a, r) => a + r.h, 0), 0), estHours: est.hours, total: sim ? sim.total : null, start: sim ? date(0) : '', end: sim ? date(sim.total) : '' };
  }
  function workCSV(p) {
    const W = workSheet(p), rows = [['Grafiko etapas', 'Pradžia', 'Pabaiga', 'Darbo dienos', 'Darbo valandos', 'Brigada, žm.', 'Atlikta (data, parašas)']];
    if (!W) return csv(rows);
    W.steps.forEach((s) => rows.push([s.key + ' ' + s.name, s.start, s.end, fn(s.days, 1), fn(s.hours, 0), s.crew != null ? fn(s.crew, 1) : '', '']));
    rows.push([]);
    rows.push(['Etapas', 'Kodas', 'Darbas', 'Kiekis', 'Vnt.', 'Darbo valandos', 'Atlikta (data, parašas)']);
    W.stages.forEach((s) => { s.rows.forEach((r) => rows.push([s.name, r.code, r.name, fn(r.qty, r.qty % 1 ? 2 : 0), r.unit, fn(r.h, 1), ''])); rows.push([s.name, '', 'IŠ VISO etapui', '', '', fn(s.rows.reduce((a, r) => a + r.h, 0), 0), '']); });
    rows.push([]);
    rows.push(['Valandos ir trukmės – iš sąmatos ir statybų grafiko (su rinkos atsarga); datos – planinės. Preliminaru.']);
    return csv(rows);
  }

  /* ---------- PDF lapai (A4 gulsčias; per N.exportPDF – lietuviškas šriftas) ---------- */
  function crewPdfPages(doc, p, lt0) {
    const asc = (s) => String(s).replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/·/g, ' ').replace(/→/g, '->').replace(/–/g, '-').replace(/[„“”]/g, '"').replace(/×/g, 'x').replace(/³/g, '3').replace(/[  ]/g, ' ');
    const lt = (s) => { s = String(s); let t = N.Statyb.tr(s); if (t === s) t = N.Statyb.tr(asc(s)); return (lt0 || ((x) => x))(asc(t)); }; // EN: verčiama prieš keičiant ženklus į ASCII
    const W = 297, M = 14, ink = () => doc.setTextColor(17, 19, 23), mut = () => doc.setTextColor(93, 101, 115);
    let y = 0, pages = S.stagePages ? S.stagePages(doc, p, lt0) : 0, cols = [];
    const head = (title, sub, c) => { doc.addPage(); pages++; doc.setFont('helvetica', 'bold'); doc.setFontSize(16); ink(); doc.text(lt(title), M, 16); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); mut(); doc.text(doc.splitTextToSize(lt(sub), W - 2 * M)[0], M, 22); cols = c; doc.setFont('helvetica', 'bold'); doc.setFontSize(7.6); ink(); c.forEach(([t, x]) => doc.text(lt(t), M + x, 30)); doc.setDrawColor(200, 204, 210); doc.setLineWidth(0.2); doc.line(M, 31.5, W - M, 31.5); doc.setFont('helvetica', 'normal'); y = 36; };
    const row = (title, sub, vals, bold) => { if (y > 194) head(title + ' (tęsinys)', sub, cols); doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(7.4); ink(); const solo = vals.filter((v) => v != null && v !== '').length === 1; vals.forEach((v, i) => { if (v == null || v === '') return; const w = (solo || !cols[i + 1] ? W - 2 * M : cols[i + 1][1]) - cols[i][1] - 2; doc.text(doc.splitTextToSize(lt(v), Math.max(12, w))[0], M + cols[i][1], y); }); y += 4.4; };
    // 1) užsakymas
    const O = orderList(p);
    if (O) {
      const t = 'Medžiagų užsakymo sąrašas pagal etapus', sub = `Kiekiai – iš sąmatos medžiagų žiniaraščio; atsarga užsakymui ${fn(O.reserve, 0)} % (betonui, žemės darbams ir gaminiams netaikoma). Preliminaru.`;
      head(t, sub, [['Medžiaga', 0], ['Vnt.', 112], ['Pagal normas', 128], ['Atsarga', 156], ['Užsakyti', 176], ['Pakuotės', 200]]);
      O.groups.forEach((g) => { if (y > 186) head(t + ' (tęsinys)', sub, cols); row(t, sub, [g.name], true); g.rows.forEach((r) => row(t, sub, [r.name, r.unit, fn(r.need, r.need >= 100 ? 0 : 2), r.noRes ? '-' : fn(r.pct, 0) + ' %', fn(r.order, r.order % 1 ? 1 : 0), r.pack])); y += 1.5; });
      const GR = S.gapRows ? S.gapRows(p) : []; if (GR.length) { if (y > 180) head(t + ' (tęsinys)', sub, cols); row(t, sub, ['Patikrinkite prieš užsakydami – į sąmatą ir sąrašą neįskaičiuota:'], true); GR.forEach((g) => doc.splitTextToSize(lt(`${g[0]}: ${g[1]} (${g[2]})`), 262).forEach((l) => row(t, sub, [l]))); }
    }
    // 2) pjovimas
    const C = cutList(p);
    {
      const t = 'Pjovimo sąrašas: gegnės ir sijos', sub = `Pjovimo ilgis = ilgis pagal modelį + ${fn(C.allow, 0)} cm užlaida; ruošiniai ${fn(C.stock, 1)} m. Preliminaru – matmenis tikslina konstruktorius, prieš pjaunant pamatuoti vietoje.`;
      head(t, sub, [['Poz.', 0], ['Detalė', 14], ['Skerspjūvis, mm', 92], ['Pjovimo ilgis, m', 128], ['Vnt.', 162], ['Galų kampas', 180], ['Pastaba', 206]]);
      C.timber.forEach((g) => row(t, sub, [String(g.pos), g.what, g.sec, fn(g.len, 2), String(g.n), g.angle != null ? g.angle + '°' : '', g.over ? 'per didelis tarpatramis' : g.long ? 'specialus ilgis' : g.joist ? 'išdėstymas - prielaida' : '']));
      if (!C.timber.length) row(t, sub, ['', C.notes[0] || 'Medinių detalių nėra.']);
      y += 3; row(t, sub, ['', 'Ruošiniai užsakymui'], true);
      C.stockList.forEach((x) => row(t, sub, ['', `${x.sec} mm: ` + [x.n ? `${x.n} vnt. po ${fn(x.stock, 1)} m (${fn(x.m3, 2)} m³), atraižos ${fn(x.waste * 100, 0)} %` : '', x.special.length ? 'specialaus ilgio – ' + x.special.map((q) => `${q.n} vnt. po ${fn(q.len, 2)} m`).join(', ') : ''].filter(Boolean).join('; ')]));
      const LR = longRafters(p);
      if (LR) { y += 3; row(t, sub, ['', `Ilgos gegnės (${LR.n} vnt. > ${fn(LR.stock, 1)} m) - alternatyvos; pasirinkite su konstruktoriumi`], true); LR.alts.forEach((x) => row(t, sub, ['', '- ' + x.name])); }
      C.notes.forEach((nt) => { doc.splitTextToSize(lt(nt), 265).slice(0, 3).forEach((ln2) => row(t, sub, ['', ln2])); });
      if (C.steel.length) { y += 3; row(t, sub, ['', 'Plieno elementai'], true); C.steel.forEach((x) => row(t, sub, ['', x.what, x.product, fn(x.len, 2), String(x.n), '', x.note || ''])); }
    }
    // 3) darbų žiniaraštis
    const Wk = workSheet(p);
    if (Wk) {
      const t = 'Darbų žiniaraštis brigadai', sub = `Planinė pradžia ${Wk.start}, pabaiga ${Wk.end}; valandos – iš sąmatos ir statybų grafiko. Stulpelis „Atlikta“ pildomas ranka.`;
      head(t, sub, [['Etapas / darbas', 0], ['Kiekis', 132], ['Vnt.', 152], ['Val.', 168], ['Pradžia – pabaiga', 184], ['Atlikta', 236]]);
      Wk.steps.forEach((s) => row(t, sub, [s.key + ' ' + s.name, fn(s.days, 1) + ' d. d.', s.crew != null ? fn(s.crew, 1) + ' žm.' : '', fn(s.hours, 0), `${s.start} – ${s.end}`, '________'], false));
      y += 3;
      Wk.stages.forEach((s) => { if (y > 186) head(t + ' (tęsinys)', sub, cols); row(t, sub, [s.name, '', '', fn(s.rows.reduce((a, r) => a + r.h, 0), 0)], true); s.rows.forEach((r) => row(t, sub, [r.code + ' ' + r.name, fn(r.qty, r.qty % 1 ? 2 : 0), r.unit, fn(r.h, 1), '', '[  ]'])); y += 1.5; });
    }
    return pages;
  }
  /** Atskiras PDF „Dokumentai brigadai“ (be kainų ir be komercinio pasiūlymo): ta pati programos PDF biblioteka ir lietuviškas šriftas (N._pdfLib),
      viskas kuriama naršyklėje. Grąžina Blob. */
  async function crewPdf(p) {
    const L = N._pdfLib;
    if (!L || !L.loadPdf) return null;
    await L.loadPdf();
    const { jsPDF } = root.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
    let FN = 'helvetica', lt = L.ascii || ((x) => x);
    try { const f = await L.loadFont(); doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal'); doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); FN = 'WorkSans'; lt = L.uni || ((x) => x); } catch (e) { /* be šrifto – lotyniškos raidės */ }
    const setFont = doc.setFont.bind(doc), addPage = doc.addPage.bind(doc);
    doc.setFont = (f, st, w) => setFont(f === 'helvetica' ? FN : f, st, w);
    doc.addPage = () => addPage('a4', 'landscape');
    // titulinis lapas
    const today = dstr(new Date());
    doc.setFont('helvetica', 'bold'); doc.setFontSize(24); doc.setTextColor(17, 19, 23); doc.text(lt(S.tr('Dokumentai brigadai')), 14, 40);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(13); doc.text(lt(p.name || 'Mano namas'), 14, 52);
    doc.setFontSize(10); doc.setTextColor(93, 101, 115);
    ['1. Medžiagų užsakymo sąrašas pagal etapus (su atsarga užsakymui)', '2. Pjovimo sąrašas: gegnės ir sijos', '3. Darbų žiniaraštis brigadai', '', 'Sudaryta ' + today + ' pagal projekto modelį ir sąmatą. Preliminaru: kiekius, ilgius ir terminus prieš užsakant ir pjaunant', 'patikrinkite su projektuotoju ir pamatuokite vietoje. Kainų šiame dokumente nėra.'].forEach((t, i) => doc.text(lt(S.tr(t)), 14, 70 + i * 7));
    const n = crewPdfPages(doc, p, lt);
    const total = doc.getNumberOfPages();
    for (let i = 1; i <= total; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(93, 101, 115); doc.text(lt((p.name || 'Mano namas') + ' · ' + S.tr('dokumentai brigadai') + ' · ' + today), 14, 204); doc.text(i + ' / ' + total, 283, 204, { align: 'right' }); }
    crewPdf.last = { pages: total, sections: n };
    return doc.output('blob');
  }
  Object.assign(S, { orderList, setReserve, orderCSV, cutList, setCut, cutCSV, pack1d, joists, longRafters, workSheet, workCSV, crewPdfPages, crewPdf });

  const eurS = (v) => (v == null ? '<span title="Įkainio programoje nėra – prielaida – tikslinama">neįkainota</span>' : (v >= 0 ? '+' : '−') + (N.fmtMoney ? N.fmtMoney(Math.abs(v)) : Math.round(Math.abs(v)) + ' €'));
  /** Ilgų gegnių alternatyvų lentelė (skirtukai „Brigadai“ ir „Stogas“). */
  function longHtml(LR) {
    return `<h3 data-long>Ilgos gegnės: ${LR.n} vnt. ilgesnės už ${fn(LR.stock, 1)} m ruošinį (iki ${fn(LR.lenMax, 2)} m)</h3><table data-long-alts><thead><tr><th>Alternatyva</th><th class="n">Kainos skirtumas</th><th>Paaiškinimas</th></tr></thead><tbody>${LR.alts.map((x) => `<tr data-alt="${x.id}"><td>${esc(x.name)}</td><td class="n">${x.delta === 0 ? '0 €' : eurS(x.delta)}</td><td class="mu">${esc(x.detail)}</td></tr>`).join('')}</tbody></table><p><span class="st-flag">pasirinkite su konstruktoriumi</span> <span class="mu">${esc(LR.advice)} Kainos skirtumai – pagal sąmatos įkainius (stogo mediena C24, klijuota mediena GL24h), orientaciniai.</span></p>`;
  }
  S.longHtml = longHtml;
  /* ---------- skirtukas „Brigadai“ ---------- */
  if (S.tab) S.tab({ id: 'crew', name: 'Brigadai', html(p) {
    const O = orderList(p), C = cutList(p), Wk = workSheet(p);
    let h = `<p class="mu">Dokumentai statybos aikštelei: ką ir kiek užsakyti kiekvienam etapui, kaip supjauti gegnes ir sijas, kokie darbai ir kiek valandų. Viskas sukuriama šiame kompiuteryje – be išorinių paslaugų.</p>
      <div class="st-pre"><b>Preliminarūs dokumentai.</b> Kiekiai – iš sąmatos, ilgiai – iš modelio; prieš užsakant ir pjaunant patikrinkite su projektuotoju ir pamatuokite vietoje.</div>
      <div class="st-act"><button type="button" class="btn sm" data-sx="pdf">Atsisiųsti PDF (visi)</button><button type="button" class="btn sm" data-sx="csvO">Užsakymas (CSV)</button><button type="button" class="btn sm" data-sx="csvC">Pjovimas (CSV)</button><button type="button" class="btn sm" data-sx="csvW">Darbai (CSV)</button><button type="button" class="btn sm" data-sx="eiga" title="3D namas statomas etapais pagal šį grafiką: sluoksniai pjūvyje, savaitės medžiagos, brigada ir kaina iki šiol">Statybos eiga 3D</button></div>`;
    if (S.gapsHtml) h += S.gapsHtml(p);
    if (S.stageHtml) h += S.stageHtml(p);
    if (O) {
      h += `<h3>1. Medžiagų užsakymas pagal etapą</h3><label class="f" style="max-width:360px">Atsarga užsakymui, % <span class="mu">(papildomas rezervas; normose atraižos jau įskaičiuotos)</span><input type="text" inputmode="decimal" data-sx="res" value="${fn(O.reserve, O.reserve % 1 ? 1 : 0)}" style="max-width:90px"></label>`;
      O.groups.forEach((g, i) => { h += `<details data-og="${esc(g.name)}"${i < 3 ? ' open' : ''}><summary><b>${esc(g.name)}</b> – ${g.rows.length} pozicijos <label class="mu" style="margin-left:10px">atsarga šiam etapui, % <input type="text" inputmode="decimal" data-sx="resG" data-g="${esc(g.name)}" value="${g.name === NO_RES_GROUP ? '' : fn(g.reserve, g.reserve % 1 ? 1 : 0)}" ${g.name === NO_RES_GROUP ? 'disabled placeholder="—"' : ''} style="width:48px"></label></summary>
        <table><thead><tr><th>Medžiaga</th><th class="n">Pagal normas</th><th class="n">Atsarga</th><th class="n">Užsakyti</th><th>Pakuotės</th></tr></thead><tbody>${g.rows.map((r) => `<tr><td>${esc(r.name)}</td><td class="n">${fn(r.need, r.need >= 100 ? 0 : 2)} ${esc(r.unit)}</td><td class="n">${r.noRes ? '<span class="mu" title="Užsakoma tiksliu kiekiu">—</span>' : fn(r.pct, r.pct % 1 ? 1 : 0) + ' %'}</td><td class="n"><b>${fn(r.order, r.order % 1 ? 1 : 0)} ${esc(r.unit)}</b></td><td class="mu">${esc(r.pack)}</td></tr>`).join('')}</tbody></table></details>`; });
    }
    h += `<h3>2. Pjovimo sąrašas: gegnės ir sijos</h3><div class="g2" style="max-width:520px"><label class="f">Ruošinio ilgis, m<select data-sx="stock">${C.stocks.map((x) => `<option value="${x}"${x === C.stock ? ' selected' : ''}>${fn(x, 1)}</option>`).join('')}</select></label><label class="f">Užlaida galams, cm<input type="text" inputmode="decimal" data-sx="allow" value="${fn(C.allow, 0)}"></label></div>`;
    if (C.timber.length) h += `<table data-cut><thead><tr><th>Poz.</th><th>Detalė</th><th>Skerspjūvis, mm</th><th class="n">Pjovimo ilgis, m</th><th class="n">Vnt.</th><th class="n">Galų kampas</th><th>Pastaba</th></tr></thead><tbody>${C.timber.map((g) => `<tr><td>${g.pos}</td><td>${esc(g.what)}</td><td>${esc(g.sec)}</td><td class="n">${fn(g.len, 2)}</td><td class="n">${g.n}</td><td class="n">${g.angle != null ? g.angle + '°' : '—'}</td><td>${g.over ? '<span class="st-flag bad">tarpatramis per didelis – reikia tarpinės atramos</span>' : g.long ? '<span class="st-flag bad">specialus ilgis – žr. alternatyvas</span>' : g.joist ? `<span class="mu">tarpatramis ${fn(g.span, 2)} m${g.thin ? '; aukštesnė už projekto perdangos storį' : ''}</span> <span class="st-flag">prielaida</span>` : ''}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td></td><td><b>Iš viso</b></td><td></td><td class="n">${fn(C.sum.m, 1)}</td><td class="n">${C.sum.pieces}</td><td></td><td></td></tr></tfoot></table>
      <table data-stock><thead><tr><th>Ruošiniai užsakymui</th><th class="n">Vnt.</th><th class="n">Iš viso, m</th><th class="n">Tūris, m³</th><th class="n">Atraižos</th><th>Specialaus ilgio</th></tr></thead><tbody>${C.stockList.map((x) => `<tr><td>${esc(x.sec)} mm po ${fn(x.stock, 1)} m</td><td class="n">${x.n}</td><td class="n">${fn(x.m, 1)}</td><td class="n">${fn(x.m3, 2)}</td><td class="n">${fn(x.waste * 100, 0)} %</td><td class="mu">${x.special.map((q) => `${q.n} × ${fn(q.len, 2)} m`).join(', ')}</td></tr>`).join('')}</tbody></table>`;
    const LR = longRafters(p);
    if (LR) h += longHtml(LR);
    if (C.steel.length) h += `<table data-steel><thead><tr><th>Plieno elementas</th><th>Profilis</th><th class="n">Ilgis, m</th><th class="n">Vnt.</th><th>Pastaba</th></tr></thead><tbody>${C.steel.map((x) => `<tr><td>${esc(x.what)}</td><td>${esc(x.product || '')}</td><td class="n">${fn(x.len, 2)}</td><td class="n">${x.n}</td><td class="mu">${esc(x.note || '')}</td></tr>`).join('')}</tbody></table>`;
    h += `<p class="mu">${C.notes.map(esc).join(' ')} Pjovimo ilgis = ilgis pagal stogo modelį + užlaida; ruošinių skaičius – detales dedant nuo ilgiausios. Preliminaru – reikia konstruktoriaus skaičiavimo.</p>`;
    if (Wk) {
      h += `<h3>3. Darbų žiniaraštis brigadai</h3><p class="mu">Planinė pradžia ${esc(Wk.start)}, pabaiga ${esc(Wk.end)}; iš viso ${fn(Wk.hours, 0)} darbo valandų.</p>
        <table data-work-steps><thead><tr><th>Grafiko etapas</th><th>Pradžia</th><th>Pabaiga</th><th class="n">Darbo dienos</th><th class="n">Valandos</th><th class="n">Brigada, žm.</th></tr></thead><tbody>${Wk.steps.map((s) => `<tr><td>${esc(s.key)} ${esc(s.name)}</td><td>${esc(s.start)}</td><td>${esc(s.end)}</td><td class="n">${fn(s.days, 1)}</td><td class="n">${fn(s.hours, 0)}</td><td class="n">${s.crew != null ? fn(s.crew, 1) : '—'}</td></tr>`).join('')}</tbody></table>`;
      Wk.stages.forEach((s) => { h += `<details data-ws="${esc(s.key)}"><summary><b>${esc(s.name)}</b> – ${s.rows.length} darbai, ${fn(s.rows.reduce((a, r) => a + r.h, 0), 0)} val.</summary><table><thead><tr><th>Darbas</th><th class="n">Kiekis</th><th class="n">Valandos</th></tr></thead><tbody>${s.rows.map((r) => `<tr><td><span class="mu">${esc(r.code)}</span> ${esc(r.name)}</td><td class="n">${fn(r.qty, r.qty % 1 ? 2 : 0)} ${esc(r.unit)}</td><td class="n">${fn(r.h, 1)}</td></tr>`).join('')}</tbody></table></details>`; });
    }
    return h;
  }, act(el, app, ev) {
    const a = el.dataset.sx, p = app.p, base = (app.fileBase ? app.fileBase() : (p.name || 'namas')).replace(/\s+/g, ' '), dl = S.download || (() => {});
    if (a === 'res') { if (ev !== 'change') return null; setReserve(p, el.value); return true; }
    if (a === 'resG') { if (ev !== 'change') return null; setReserve(p, el.value, el.dataset.g); return true; }
    if (a === 'stock') { if (ev !== 'change') return null; setCut(p, { stock: +el.value }); return true; }
    if (a === 'allow') { if (ev !== 'change') return null; setCut(p, { allow: el.value }); return true; }
    if (a === 'csvO') dl(base + ' – ' + S.tr('medžiagų užsakymas.csv'), orderCSV(p), 'text/csv;charset=utf-8');
    if (a === 'csvC') dl(base + ' – ' + S.tr('pjovimo sąrašas.csv'), cutCSV(p), 'text/csv;charset=utf-8');
    if (a === 'stageCsv') dl(base + ' – ' + S.tr('statybos etapai.csv'), S.stageCSV(p), 'text/csv;charset=utf-8');
    if (a === 'stagePdf') { S.savePdf(el, app, S.stagePdf(p), 'statybos etapai.pdf'); return null; }
    if (a === 'eiga' && S.eiga) return S.eiga.open(app);
    if (a === 'csvW') dl(base + ' – ' + S.tr('darbų žiniaraštis.csv'), workCSV(p), 'text/csv;charset=utf-8');
    if (a === 'pdf') { el.disabled = true; el.textContent = 'Kuriamas PDF…'; crewPdf(p).then((b) => { if (b) dl(base + ' – ' + S.tr('dokumentai brigadai.pdf'), b, 'application/pdf'); }).catch((e) => console.warn(e)).finally(() => { el.disabled = false; el.textContent = 'Atsisiųsti PDF (visi)'; }); }
    return null;
  } });
})();
