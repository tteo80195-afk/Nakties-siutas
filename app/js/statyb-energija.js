/* STATYB: energinės klasės A+ / A++ preliminarus įvertinimas statybininkui (docs/komanda/statybininkas.md).
   NIEKO neskaičiuoja iš naujo – ima N.Norms.energy(p) (norms.js, STR 2.01.02:2016: C1, C2, n50, rekuperatorius, AEI, Henv) ir ribas N.STR_ENERGY;
   čia tik sudėliojama: kiekvienas reikalavimas → dabartinė reikšmė → riba A+ ir A++ → tenkina / ko trūksta ir ką daryti.
   U vertės – tos pačios, kurias naudoja energijos skaičiavimas (su statybininko pakeistais sluoksniais per N.Statyb.uAdj).
   PRELIMINARU: tai ne energinio naudingumo sertifikatas – sertifikatą išduoda atestuotas ekspertas pagal faktinius matavimus (sandarumo bandymą).
   API: N.Statyb.energy(p) → { cls, target, rows[], u[], missing: { 'A+': [], 'A++': [] }, improve[], note }; N.Statyb.setN50(p, v);
        N.Statyb.energyPlan(p, 'A+' | 'A++') → { ok, from, cls, steps: [{ text, detail, cost }], total, left[] }; N.Statyb.energyPlanApply(p, klasė). */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const N = (root.N = root.N || {});
  const S = (N.Statyb = N.Statyb || {});
  const TARGETS = ['A+', 'A++'];
  const f = (v, d) => (v == null || !isFinite(v) ? '—' : (N.fmtN ? N.fmtN(v, d == null ? 2 : d) : v.toFixed(d == null ? 2 : d).replace('.', N.Statyb.dc)));

  function energy(p) {
    if (!N.Norms || !N.Norms.energy) return null;
    let e;
    try { e = N.Norms.energy(p); } catch (x) { return null; }
    if (!e) return null;
    const A = N.STR_ENERGY || N.Norms.STR_ENERGY, U = p.utilities || {};
    const rows = [];
    const row = (id, name, value, txt, lim, cmp, fix, unit) => {
      const need = {}, ok = {};
      TARGETS.forEach((k) => { const L = value == null && id === 'eta' ? null : lim[k]; need[k] = L; ok[k] = L == null ? true : value == null ? false : cmp(value, L); }); // rekuperatoriaus naudingumas tikrinamas tik kai rekuperatorius yra (kaip norms.js classify); be jo – ribojama per n50
      rows.push({ id, name, value, txt, need, ok, fix, unit: unit || '' });
    };
    row('c1', 'Šildymo energija (rodiklis C1)', e.C1, f(e.C1), { 'A+': A.C1['A+'], 'A++': A.C1['A++'] }, (v, L) => v < L,
      'mažinti šilumos nuostolius: storesnis šiltinimas, šiltesni langai, sandarumas, rekuperacija; efektyvesnis šilumos šaltinis', '<');
    row('c2', 'Karšto vandens energija (rodiklis C2)', e.C2, f(e.C2), { 'A+': A.C2['A+'], 'A++': A.C2['A++'] }, (v, L) => v <= L + 1e-9,
      'karštą vandenį ruošti šilumos siurbliu arba atsinaujinančia energija (ne elektriniu boileriu ar dujomis)', '≤');
    row('n50', 'Sandarumas n50, 1/h', e.n50, (+e.n50).toFixed(2).replace('.', N.Statyb.dc).replace(/0$/, ''), { 'A+': A.n50['A+'], 'A++': A.n50['A++'] }, (v, L) => v <= L + 1e-9,
      e.recup ? 'sandarinti: langų ir durų montavimas su juostomis, garo izoliacijos sandūros, inžinerinių angų sandarinimas; tarpinis sandarumo bandymas' : 'įrengti mechaninį vėdinimą su rekuperacija ir sandarinti pastatą (be rekuperacijos laikoma n50 ≈ 1,0)', '≤');
    row('eta', 'Rekuperatoriaus naudingumas', e.etaRec, e.etaRec == null ? 'nėra rekuperacijos' : f(e.etaRec), { 'A+': A.etaRec['A+'], 'A++': A.etaRec['A++'] }, (v, L) => v >= L - 1e-9,
      'rekuperatorius su šilumokaičio naudingumu ne mažesniu už ribą', '≥');
    if (e.fanW) row('fan', 'Vėdinimo ventiliatoriai, Wh/m³', e.fanW, f(e.fanW), { 'A+': A.fanMax['A+'], 'A++': A.fanMax['A++'] }, (v, L) => v <= L + 1e-9, 'taupesni ventiliatoriai (EC varikliai), mažesni ortakių nuostoliai', '≤');
    row('aei', 'Atsinaujinanti energija (Kers)', e.Kers, f(Math.min(e.Kers, 9.99)), { 'A+': null, 'A++': A.kers }, (v, L) => v > L,
      'saulės elektrinė (~3 kW ir daugiau) arba šilumos siurblys / biokuras vietoje dujų', '>');
    row('henv', 'Atitvarų šilumos nuostoliai Henv, W/K', e.Henv, f(e.Henv, 0), { 'A+': null, 'A++': e.HenvA }, (v, L) => v <= L + 1e-6,
      'gerinti blogiausią atitvarą (žr. U lentelę): storesnis šiltinimas arba šiltesni langai', '≤');

    // U vertės (informacija prie Henv / C1): dabartinė ir atskaitinė U(A++), STR 2.01.02:2016 6 lentelė
    const avg = (x) => (x && x.a > 0.01 ? x.ua / x.a : null);
    const uA = e.uA || A.U;
    const u = [
      { id: 'wall', kind: 'wall', name: 'Išorinės sienos', U: e.uWall, ref: uA.wall, a: e.el.walls && e.el.walls.a },
      { id: 'roof', kind: 'roof', name: 'Stogas', U: Math.max(e.uRoof || 0, e.uRoofLow || 0), ref: uA.roof, a: e.el.roof && e.el.roof.a },
      { id: 'floor', kind: 'floor', name: 'Grindys ant grunto', U: e.uFloor, ref: uA.floor, a: e.el.floor && e.el.floor.a },
      { id: 'win', name: 'Langai (vidutinė Uw)', U: avg(e.el.windows), ref: uA.win, a: e.el.windows && e.el.windows.a },
      { id: 'door', name: 'Lauko durys', U: avg(e.el.doors), ref: uA.door, a: e.el.doors && e.el.doors.a },
    ].filter((x) => x.U != null && x.a > 0.01).map((x) => Object.assign(x, { ok: x.U <= x.ref + 1e-9, share: e.Henv > 0 && x.a ? (x.U * x.a) / e.Henv : null }));

    // visos atitvaros, kurias vertina energinė klasė (Σ U·A + tilteliai = Htr): sienos (ir rūsio, ir su savais sluoksniais), stogas, grindys ant grunto
    // (ir rūsio), pamato ir sienos sandūra (Ψ·l), langai, durys, siena į nešildomą garažą, šiluminiai tilteliai
    const hasBase = (p.levels || []).some((l) => l.idx < 0 && (p.rooms || []).some((r) => r.level === l.idx));
    const EN = [['walls', hasBase ? 'Išorinės sienos (su rūsio sienomis)' : 'Išorinės sienos', 'wall'], ['roof', 'Stogas', 'roof'], ['floor', hasBase ? 'Grindys ant grunto (rūsio grindys)' : 'Grindys ant grunto (su grunto įtaka)', 'floor'], ['edge', 'Pamato ir sienos sandūra (Ψ·l)', 'found'], ['windows', 'Langai', null], ['doors', 'Lauko durys', null], ['garage', 'Siena į nešildomą garažą', null]];
    const env = EN.filter(([k]) => e.el[k] && (e.el[k].ua > 1e-9 || e.el[k].a > 0.01)).map(([k, name, kind]) => ({ id: k, name, kind, a: e.el[k].a > 0.01 ? e.el[k].a : null, len: e.el[k].len || null, U: e.el[k].a > 0.01 ? e.el[k].ua / e.el[k].a : null, ua: e.el[k].ua, share: e.Htr > 0 ? e.el[k].ua / e.Htr : null }));
    env.push({ id: 'bridge', name: 'Šiluminiai tilteliai (priedas ΔU)', kind: null, a: null, U: null, ua: e.Hbridge, share: e.Htr > 0 ? e.Hbridge / e.Htr : null });
    const missing = {};
    TARGETS.forEach((k) => {
      missing[k] = rows.filter((r) => !r.ok[k]).map((r) => ({ id: r.id, name: r.name, txt: `${r.name}: dabar ${r.txt}, reikia ${r.unit} ${f(r.need[k], r.id === 'henv' ? 0 : r.id === 'n50' ? 1 : 2)}`, fix: r.fix }));
      if (missing[k].some((m) => m.id === 'henv' || m.id === 'c1')) u.filter((x) => !x.ok).forEach((x) => missing[k].push({ id: 'u-' + x.id, name: x.name, txt: `${x.name}: U = ${f(x.U, 3)} W/(m²·K), atskaitinė U(A++) ${f(x.ref, 2)}`, fix: x.kind ? 'storinti šiltinimą arba rinktis mažesnės λ medžiagą (sluoksnių redaktorius)' : 'rinktis šiltesnį gaminį' }));
    });
    let improve = [];
    try { improve = (N.Norms.improve(p) || []).slice(0, 5).map((x) => ({ key: x.key, name: x.name, cost: x.cost, from: x.from, to: x.to, dYear: x.dYear })); } catch (x) { improve = []; }
    const reach = (k) => !missing[k].length;
    return {
      cls: e.cls, color: e.color, reach: { 'A+': reach('A+'), 'A++': reach('A++') }, rows, u, env, Htr: e.Htr, missing, improve,
      n50: e.n50, n50Set: +U.n50 > 0, recup: !!e.recup, heat: e.heatName,
      note: 'Preliminarus įvertinimas pagal STR 2.01.02:2016 – ne energinio naudingumo sertifikatas. Sertifikatą išduoda atestuotas ekspertas, išmatavus pastato sandarumą.',
      noteShort: 'Skaičiuojama supaprastintai pagal STR 2.01.02:2016 iš projekto duomenų. Sertifikatą išduoda atestuotas ekspertas, išmatavus pastato sandarumą.',
    };
  }
  /** Projektinis / išmatuotas sandarumas n50 (1/h) → p.utilities.n50 (tą patį lauką skaito energijos skaičiavimas); tuščia – programos prielaida. */
  function setN50(p, v) {
    v = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : +v;
    p.utilities = Object.assign({}, p.utilities);
    if (v > 0 && v <= 10) p.utilities.n50 = Math.round(v * 100) / 100; else delete p.utilities.n50;
    p._rev = (p._rev || 0) + 1;
    if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
    return p.utilities.n50 || null;
  }
  /* ---------- Priemonių paketas iki klasės: kuri atitvara, kiek cm šiltinimo, kokie langai – ir kiek tai kainuoja ----------
     Nieko neskaičiuoja pats: kiekvienas žingsnis išbandomas projekto KOPIJOJE tuo pačiu N.Norms.energy, kaina – N.estimate skirtumas (KAINŲ įkainiai).
     Godus parinkimas: kol klasė nepasiekta, imama priemonė, kuri šalina konkretų trūkumą (sandarumas / rekuperacija → karštas vanduo → AEI → atitvaros),
     atitvaroms – ta, kuri duoda didžiausią naudą vienam eurui; pirmiausia atitvaros, kurių U viršija atskaitinę. Rezultatas preliminarus. */
  const INS = { wall: ['insWall', 'Sienų šiltinimas', [15, 20, 25, 30, 35, 40]], roof: ['insRoof', 'Stogo šiltinimas', [25, 30, 35, 40, 45, 50]], floor: ['insFloor', 'Grindų ant grunto šiltinimas', [15, 20, 25, 30, 35, 40]] };
  const rank = (c) => (N.ENERGY_CLASSES || []).findIndex((x) => x[0] === c);
  const bump = (q) => { q._rev = (q._rev || 0) + 1; if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(q); };
  const estOf = (q) => N.estimate(q, { extras: false }).total;
  const planMemo = new WeakMap();
  function plan(p, target) {
    const hit = planPeek(p, target);
    if (hit) return hit;
    const res = planCalc(p, target), rev = (p._rev || 0) + '|' + (N.PRICES_REV || 0), m = planMemo.get(p);
    planMemo.set(p, { rev, map: Object.assign({}, m && m.rev === rev ? m.map : {}, { [target]: res }) });
    return res;
  }
  /** Jau suskaičiuotas paketas šiai projekto būsenai (arba null) – skaičiavimas trunka 1–3 s, todėl lange jis daromas tik paprašius. */
  function planPeek(p, target) { const m = planMemo.get(p); return m && m.rev === (p._rev || 0) + '|' + (N.PRICES_REV || 0) && m.map[target] ? m.map[target] : null; }
  function planCalc(p, target) {
    const A = N.STR_ENERGY || N.Norms.STR_ENERGY;
    let E = energy(p);
    if (!E) return null;
    const reached = (x) => rank(x.cls) >= 0 && rank(x.cls) <= rank(target);
    if (reached(E)) return { target, ok: true, cls: E.cls, from: E.cls, steps: [], total: 0, left: [] };
    let q = N.clone(p), cost = estOf(q);
    const raw = [];
    const hasBase = (p.levels || []).some((l) => l.idx < 0 && N.levelPolys && N.levelPolys(p, l.idx).length);
    const setU = (o) => (x) => { x.utilities = Object.assign({}, x.utilities, o); };
    const trial = (fn) => { const t = N.clone(q); fn(t); bump(t); return t; };
    // po kiekvieno žingsnio – šviežia kopija: vietoje keičiamo objekto sąmata gali likti su senu inžinerijos modeliu (talpyklos pagal objektą)
    const take = (c) => { c.fn(q); q = N.clone(q); bump(q); const c1 = estOf(q); raw.push(Object.assign({}, c, { cost: c.noCost ? 0 : c1 - cost })); cost = c1; };
    for (let guard = 0; guard < 16; guard++) {
      E = energy(q);
      if (!E || reached(E)) break;
      const miss = E.missing[target].map((x) => x.id), U = Object.assign({ recup: true, solar: 0, heat: 'INZ-02' }, q.utilities || {}), e = N.Norms.energy(q), I = N.insulOf(q);
      const HS = (N.HEATING && N.HEATING[U.heat]) || {}, pv = (N.PV_SIZES || []).find((k) => k >= 3 && k > (+U.solar || 0));
      let c = null;
      if ((miss.includes('n50') || miss.includes('eta')) && !U.recup) c = { id: 'recup', what: 'Mechaninis vėdinimas su rekuperacija', detail: 'be rekuperacijos sandarumas laikomas n50 ≈ 1,0 1/h; su ja – 0,6', fn: setU({ recup: true }) };
      else if (miss.includes('n50') && +U.n50 > A.n50[target]) c = { id: 'n50', what: `Sandarinti pastatą iki n50 ≤ ${String(A.n50[target]).replace('.', N.Statyb.dc)} 1/h`, detail: `dabar įrašyta ${String(U.n50).replace('.', N.Statyb.dc)} 1/h; sandarinimo juostos, garo izoliacijos sandūros, tarpinis sandarumo bandymas`, noCost: true, fn: setU({ n50: A.n50[target] }) };
      else if (miss.includes('c2') && !HS.ambient) c = { id: 'heat', what: 'Šilumos siurblys oras–vanduo', detail: `vietoje: ${(HS.short || 'dabartinis šaltinis').toLowerCase()} – karštas vanduo ruošiamas atsinaujinančia energija`, fn: setU({ heat: 'INZ-02' }) };
      else if (miss.includes('aei') && HS.fuel === 'gas') c = { id: 'heat', what: 'Šilumos siurblys oras–vanduo', detail: 'vietoje dujinio katilo – atsinaujinančios energijos dalis', fn: setU({ heat: 'INZ-02' }) };
      else if ((miss.includes('aei') || miss.includes('c2')) && pv) c = { id: 'pv', el: 'pv', from: +U.solar || 0, to: pv, what: 'Saulės elektrinė', unit: 'kW', fn: setU({ solar: pv }) };
      else if (miss.includes('henv') || miss.includes('c1')) {
        const cands = [];
        Object.keys(INS).forEach((k) => {
          if (k === 'floor' && hasBase) return;
          const [field, name, list] = INS[k], cur = I[k], nx = list.find((t) => t > cur + 1e-6);
          if (nx) cands.push({ id: k, el: k, from: cur, to: nx, what: name, unit: 'cm', bad: !e.uOk[k], fn: (x) => { x.exterior = Object.assign({}, x.exterior, { [field]: nx }); } });
        });
        const wins = (q.openings || []).filter((o) => o.kind === 'window' && o.frame !== 'pvcA' && o.frame !== 'woodal');
        const uw = e.el.windows && e.el.windows.a > 0.01 ? e.el.windows.ua / e.el.windows.a : null;
        if (wins.length) cands.push({ id: 'win', what: `Langai: ${wins.length} vnt. keisti į PVC A++ (82 mm profilis, 3 stiklai)`, uw, bad: uw != null && uw > A.U.win + 1e-9, fn: (x) => { (x.openings || []).forEach((o) => { if (o.kind === 'window' && o.frame !== 'woodal') o.frame = 'pvcA'; }); } });
        if (miss.includes('c1') && !miss.includes('henv')) { if (U.heat !== 'INZ-31') cands.push({ id: 'geo', what: 'Geoterminis šilumos siurblys', detail: 'efektyvesnis šilumos šaltinis', fn: setU({ heat: 'INZ-31' }) }); if (pv) cands.push({ id: 'pv', el: 'pv', from: +U.solar || 0, to: pv, what: 'Saulės elektrinė', unit: 'kW', fn: setU({ solar: pv }) }); }
        const useHenv = miss.includes('henv');
        let best = null;
        cands.forEach((x) => {
          const t = trial(x.fn), et = N.Norms.energy(t);
          const gain = useHenv ? e.Henv - et.Henv : e.C1 - et.C1;
          if (!(gain > 1e-6)) return;
          const dc = Math.max(50, estOf(t) - cost), score = (gain / dc) * (x.bad ? 4 : 1); // pirmiausia – atitvaros, kurių U viršija atskaitinę
          if (!best || score > best.score) best = Object.assign({}, x, { score, uTo: x.el && et['u' + x.el[0].toUpperCase() + x.el.slice(1)], uFrom: x.el && e['u' + x.el[0].toUpperCase() + x.el.slice(1)], uwTo: et.el.windows && et.el.windows.a > 0.01 ? et.el.windows.ua / et.el.windows.a : null });
        });
        c = best;
      }
      if (!c) break;
      take(c);
    }
    E = energy(q);
    // tos pačios atitvaros žingsniai sujungiami: 20 → 25 → 30 cm = „20 → 30 cm“
    const steps = [];
    raw.forEach((r) => {
      const prev = r.el && steps.find((x) => x.el === r.el);
      if (prev) { prev.to = r.to; prev.cost += r.cost; if (r.uTo != null) prev.uTo = r.uTo; prev.fns.push(r.fn); } else steps.push(Object.assign({}, r, { fns: [r.fn] }));
    });
    const f3 = (v) => (+v).toFixed(3).replace('.', N.Statyb.dc), fc = (v) => String(+(+v).toFixed(1)).replace('.', N.Statyb.dc);
    steps.forEach((x) => {
      if (x.el && x.unit === 'cm') { x.text = `${x.what}: ${fc(x.from)} → ${fc(x.to)} cm (+${fc(x.to - x.from)} cm)`; x.detail = x.uFrom != null && x.uTo != null ? `U ${f3(x.uFrom)} → ${f3(x.uTo)} W/(m²·K), atskaitinė U(A++) ≤ ${String(A.U[x.el]).replace('.', N.Statyb.dc)}` : ''; }
      else if (x.el === 'pv') { x.text = x.from ? `Saulės elektrinė: ${fc(x.from)} → ${fc(x.to)} kW` : `Saulės elektrinė ~${fc(x.to)} kW`; x.detail = 'atsinaujinančios energijos dalis (Kers > 1)'; }
      else if (x.id === 'win') { x.text = x.what; x.detail = x.uw != null && x.uwTo != null ? `vidutinė Uw ${f3(x.uw)} → ${f3(x.uwTo)} W/(m²·K), atskaitinė ≤ ${String(A.U.win).replace('.', N.Statyb.dc)}` : ''; }
      else x.text = x.what;
    });
    const ok = !!E && reached(E);
    return { target, ok, from: energy(p).cls, cls: E ? E.cls : null, steps, total: steps.reduce((s, x) => s + x.cost, 0), left: ok || !E ? [] : E.missing[target], year: (() => { try { return N.Norms.energy(p).costYear - N.Norms.energy(q).costYear; } catch (x) { return null; } })() };
  }
  /** Pritaiko paketą projektui (tie patys pakeitimai, kurie buvo išbandyti kopijoje). Grąžina pritaikytų žingsnių skaičių. */
  function planApply(p, target) {
    const P = plan(p, target);
    if (!P || !P.steps.length) return 0;
    P.steps.forEach((s) => s.fns.forEach((fn) => fn(p)));
    bump(p);
    return P.steps.length;
  }
  S.energy = energy;
  S.energyPlan = plan;
  S.energyPlanPeek = planPeek;
  S.energyPlanApply = planApply;
  S.setN50 = setN50;
  S.ENERGY_TARGETS = TARGETS;
})();
