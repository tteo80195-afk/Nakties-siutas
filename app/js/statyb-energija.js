/* STATYB: energinės klasės A+ / A++ preliminarus įvertinimas statybininkui (docs/komanda/statybininkas.md).
   NIEKO neskaičiuoja iš naujo – ima N.Norms.energy(p) (norms.js, STR 2.01.02:2016: C1, C2, n50, rekuperatorius, AEI, Henv) ir ribas N.STR_ENERGY;
   čia tik sudėliojama: kiekvienas reikalavimas → dabartinė reikšmė → riba A+ ir A++ → tenkina / ko trūksta ir ką daryti.
   U vertės – tos pačios, kurias naudoja energijos skaičiavimas (su statybininko pakeistais sluoksniais per N.Statyb.uAdj).
   PRELIMINARU: tai ne energinio naudingumo sertifikatas – sertifikatą išduoda atestuotas ekspertas pagal faktinius matavimus (sandarumo bandymą).
   API: N.Statyb.energy(p) → { cls, target, rows[], u[], missing: { 'A+': [], 'A++': [] }, improve[], note }; N.Statyb.setN50(p, v). */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const N = (root.N = root.N || {});
  const S = (N.Statyb = N.Statyb || {});
  const TARGETS = ['A+', 'A++'];
  const f = (v, d) => (v == null || !isFinite(v) ? '—' : (N.fmtN ? N.fmtN(v, d == null ? 2 : d) : v.toFixed(d == null ? 2 : d).replace('.', ',')));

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
    row('n50', 'Sandarumas n50, 1/h', e.n50, (+e.n50).toFixed(2).replace('.', ',').replace(/0$/, ''), { 'A+': A.n50['A+'], 'A++': A.n50['A++'] }, (v, L) => v <= L + 1e-9,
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

    const missing = {};
    TARGETS.forEach((k) => {
      missing[k] = rows.filter((r) => !r.ok[k]).map((r) => ({ id: r.id, name: r.name, txt: `${r.name}: dabar ${r.txt}, reikia ${r.unit} ${f(r.need[k], r.id === 'henv' ? 0 : r.id === 'n50' ? 1 : 2)}`, fix: r.fix }));
      if (missing[k].some((m) => m.id === 'henv' || m.id === 'c1')) u.filter((x) => !x.ok).forEach((x) => missing[k].push({ id: 'u-' + x.id, name: x.name, txt: `${x.name}: U = ${f(x.U, 3)} W/(m²·K), atskaitinė U(A++) ${f(x.ref, 2)}`, fix: x.kind ? 'storinti šiltinimą arba rinktis mažesnės λ medžiagą (sluoksnių redaktorius)' : 'rinktis šiltesnį gaminį' }));
    });
    let improve = [];
    try { improve = (N.Norms.improve(p) || []).slice(0, 5).map((x) => ({ key: x.key, name: x.name, cost: x.cost, from: x.from, to: x.to, dYear: x.dYear })); } catch (x) { improve = []; }
    const reach = (k) => !missing[k].length;
    return {
      cls: e.cls, color: e.color, reach: { 'A+': reach('A+'), 'A++': reach('A++') }, rows, u, missing, improve,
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
  S.energy = energy;
  S.setN50 = setN50;
  S.ENERGY_TARGETS = TARGETS;
})();
