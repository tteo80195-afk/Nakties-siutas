/* Namo konfigūratorius — statybų grafikas: darbo dienos → kalendorius, metų laikas,
   netikėtumai, Ganto diagrama ir mokėjimai pagal mėnesius. */
(function () {
  const N = (window.N = window.N || {});
  const OUTDOOR = new Set(['prep', 'found', 'shell', 'roof', 'facade', 'landscape']);
  const MONTHS = ['saus.', 'vas.', 'kov.', 'bal.', 'geg.', 'birž.', 'liep.', 'rugp.', 'rugs.', 'spal.', 'lapkr.', 'gruod.'];
  const DAY = 864e5;

  // Darbo diena (0, 1, 2…) → data, praleidžiant šeštadienius ir sekmadienius
  function wdDate(start, wd) {
    const d = new Date(start);
    let left = Math.floor(wd);
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    while (left > 0) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0 && d.getDay() !== 6) left--;
    }
    return d;
  }
  const winter = (d) => [11, 0, 1].includes(d.getMonth());

  function rng(seed) {
    let a = seed >>> 0;
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

  /** Sveiki eurai, kurių suma = suapvalinta tikroji suma (didžiausių liekanų būdu). Apvalinant atskirai, etapų suma nuo sąmatos skirdavosi iki 2,7 €. */
  function roundSum(v) {
    const w = v.map(Math.floor);
    let left = Math.round(v.reduce((a, x) => a + x, 0)) - w.reduce((a, x) => a + x, 0);
    v.map((x, i) => [x - w[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach((q) => { if (left > 0) { w[q[1]]++; left--; } });
    return w;
  }
  /** Grafikas iš sąmatos etapų. opts: {events: bool, seed: string} */
  function plan(stages, startDate, opts = {}) {
    let wd = 0;
    const rc = roundSum(stages.map((s) => s.cost || 0));
    const out = stages.map((s, i) => {
      const st = { key: s.key, name: s.name, days: s.days, cost: rc[i], base: s.days, winter: false, extra: 0 };
      if (OUTDOOR.has(s.key) && st.days > 0 && winter(wdDate(startDate, wd))) {
        st.winter = true;
        st.days = Math.round(st.days * 1.4);
        if (s.key === 'found' || s.key === 'shell') { st.extra = Math.round(st.cost * 0.04); st.cost += st.extra; }
      }
      st.start = wd; wd += st.days; st.end = wd;
      return st;
    });
    const events = [];
    if (opts.events) {
      const r = rng(hash((opts.seed || '') + ':' + startDate));
      const pool = [
        { t: 'Lietinga savaitė – lauko darbai stabtelėjo', when: (s) => OUTDOOR.has(s.key), days: [2, 4] },
        { t: 'Vėluoja medžiagų pristatymas', when: () => true, days: [1, 3] },
        { t: 'Brigada dvi dienas dirbo kitame objekte', when: () => true, days: [2, 2] },
        { t: 'Pabrango armatūra ir betonas', when: (s) => s.key === 'found' || s.key === 'shell', cost: [0.015, 0.03] },
        { t: 'Tiekėjas suteikė nuolaidą medžiagoms', when: (s) => s.cost > 5000, cost: [-0.02, -0.01] },
        { t: 'Šalnos – betonavimas atidėtas', when: (s) => s.winter && (s.key === 'found' || s.key === 'shell'), days: [3, 5] },
        { t: 'Statinio priežiūros vadovo patikra – pastabų nėra', when: (s) => s.key === 'shell' || s.key === 'roof', days: [0, 0] },
        { t: 'Papildomi elektros darbai pagal pageidavimą', when: (s) => s.key === 'mep', cost: [0.02, 0.04] },
      ];
      out.forEach((s) => {
        if (s.days < 3 || r() > 0.55) return;
        const opts2 = pool.filter((e) => e.when(s));
        if (!opts2.length) return;
        const e = opts2[Math.floor(r() * opts2.length)];
        const add = e.days ? Math.round(e.days[0] + r() * (e.days[1] - e.days[0])) : 0;
        const cost = e.cost ? Math.round(s.cost * (e.cost[0] + r() * (e.cost[1] - e.cost[0]))) : 0;
        events.push({ day: +(s.start + s.days * (0.2 + r() * 0.6)).toFixed(1), stage: s.key, text: e.t, addDays: add, addCost: cost, done: false });
      });
    }
    return { stages: out, total: wd, events };
  }

  /** Ganto diagrama (SVG). cur – dabartinė darbo diena arba null. */
  function gantt(sim, cur, marks) {
    if (sim.model === 2) return gantt2(sim, cur, marks);
    const st = sim.stages;
    const total = st.reduce((s, x) => s + x.days, 0);
    const d0 = wdDate(sim.startDate, 0), d1 = wdDate(sim.startDate, total);
    const span = Math.max(1, (d1 - d0) / DAY);
    const W = 320, L = 108, rowH = 17, H = st.length * rowH + 22;
    const x = (wd) => L + ((wdDate(sim.startDate, wd) - d0) / DAY / span) * (W - L - 4);
    let o = `<svg class="gantt" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Statybų grafikas">`;
    // mėnesių linijos
    const m = new Date(d0.getFullYear(), d0.getMonth() + 1, 1);
    for (; m <= d1; m.setMonth(m.getMonth() + 1)) {
      const xx = L + ((m - d0) / DAY / span) * (W - L - 4);
      o += `<line x1="${xx}" y1="0" x2="${xx}" y2="${H - 16}" class="gm"/><text x="${xx + 2}" y="${H - 4}" class="gt">${MONTHS[m.getMonth()]}</text>`;
    }
    let acc = 0;
    st.forEach((s, i) => {
      const y = i * rowH + 2;
      const a = acc, b = acc + s.days;
      acc = b;
      const cls = cur == null ? 'gf' : cur >= b ? 'gd' : cur >= a ? 'gc' : 'gf';
      o += `<text x="0" y="${y + 11}" class="gl">${N.esc ? N.esc(s.name) : s.name}</text>`;
      o += `<rect x="${x(a)}" y="${y + 2}" width="${Math.max(2, x(b) - x(a))}" height="${rowH - 6}" rx="3" class="${cls}${s.winter ? ' gw' : ''}"/>`;
      if (cls === 'gc' && cur != null) o += `<rect x="${x(a)}" y="${y + 2}" width="${Math.max(1, x(Math.min(cur, b)) - x(a))}" height="${rowH - 6}" rx="3" class="gp"/>`;
    });
    if (cur != null) { const xc = x(Math.min(cur, total)); o += `<line x1="${xc}" y1="0" x2="${xc}" y2="${H - 16}" class="gn"/>`; }
    return o + '</svg>';
  }

  /** Išlaidos pagal mėnesius (K, 2026-12-19): kiekvieno etapo kaina paskirstoma tolygiai jo darbo dienoms ir priskiriama kalendoriniam mėnesiui;
      laukimo dienos (džiūvimas, kietėjimas) išlaidų nesukelia. Grąžina {months: [{k, year, month, label, cost, cum, stages: {etapas: €}}], total, max, maxK}. */
  function monthly(sim) {
    const by = new Map();
    let total = 0;
    (sim.stages || []).forEach((s, i) => {
      const a = s.start != null ? s.start : 0, b = Math.max(s.end != null ? s.end : a + (s.days || 1), a + 0.5);
      const n = Math.max(1, Math.round(b - a));
      for (let j = 0; j < n; j++) {
        const d = wdDate(sim.startDate, a + (j * (b - a)) / n);
        const k = d.getFullYear() * 12 + d.getMonth();
        const m = by.get(k) || { k, year: d.getFullYear(), month: d.getMonth(), cost: 0, stages: {} };
        const c = (s.cost || 0) / n;
        m.cost += c; m.stages[s.key || i] = (m.stages[s.key || i] || 0) + c;
        by.set(k, m); total += c;
      }
    });
    const keys = [...by.keys()].sort((a, b) => a - b);
    const months = [];
    let cum = 0;
    if (keys.length) for (let k = keys[0]; k <= keys[keys.length - 1]; k++) {
      const m = by.get(k) || { k, year: Math.floor(k / 12), month: k % 12, cost: 0, stages: {} };
      cum += m.cost; m.cum = cum; m.label = MONTHS[m.month]; months.push(m);
    }
    const top = months.reduce((a, m) => (m.cost > a.cost ? m : a), { cost: -1 });
    return { months, total, max: Math.max(0, top.cost), maxK: top.k };
  }

  /** Išlaidos pagal mėnesius (SVG): stulpeliai – mėnesio išlaidos, linija – kaupiamoji suma. */
  /** Išlaidos pagal mėnesius; cur – dabartinė darbo diena (statybų eigoje): vertikali žymė šiandienos mėnesyje ir „šiandien“ taškas kaupiamojoje linijoje. */
  function cash(sim, cur) {
    const M = monthly(sim), all = M.months;
    if (!all.length) return { svg: '', max: 0, maxLabel: '', months: [], total: 0 };
    const max = M.max;
    const W = 320, H = 110, bw = Math.min(30, (W - 4) / all.length - 3);
    let o = `<svg class="cash" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Išlaidos pagal mėnesius">`;
    const top = H - 34;
    const pts = [];
    all.forEach((m, i) => {
      const h = max ? (m.cost / max) * (H - 46) : 0;
      const xx = 2 + i * (bw + 3);
      o += `<rect x="${xx}" y="${H - 16 - h}" width="${bw}" height="${h}" rx="2" class="cb"><title>${MONTHS[m.month]} ${m.year}: ${Math.round(m.cost)} €</title></rect>`;
      if (m.cost && all.length <= 14) o += `<text x="${xx + bw / 2}" y="${H - 19 - h}" class="ct">${Math.round(m.cost / 1000)}k</text>`;
      o += `<text x="${xx + bw / 2}" y="${H - 4}" class="cm">${all.length > 14 && i % 2 ? '' : MONTHS[m.month]}</text>`;
      pts.push([xx + bw / 2, H - 16 - (M.total ? (m.cum / M.total) * (H - 46) : 0)]);
    });
    if (pts.length > 1) o += `<polyline points="${pts.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}" class="cc" fill="none" stroke="#e8590c" stroke-width="1.4"/>`;
    if (cur != null && sim.startDate) {
      const d = wdDate(sim.startDate, cur), i = all.findIndex((m) => m.year === d.getFullYear() && m.month === d.getMonth());
      if (i >= 0) {
        const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), xx = 2 + i * (bw + 3) + bw * ((d.getDate() - 1) / dim);
        o += `<line x1="${xx.toFixed(1)}" y1="4" x2="${xx.toFixed(1)}" y2="${H - 16}" class="cnow" stroke="#2f5d8a" stroke-width="1.2" stroke-dasharray="3 2"><title>${d.toLocaleDateString(N.LOCALE, { month: 'long', day: 'numeric' })}</title></line>`;
      }
    }
    const mk = all.find((x) => x.cost === max);
    return { svg: o + '</svg>', max, maxLabel: MONTHS[mk.month] + ' ' + mk.year, months: all, total: M.total };
  }

  /* ---------- Mokėjimų grafikas (K, 2026-12-21; Statybininko 10 ratas) ----------
     Tipinė praktika (data/orders/mokejimai.json → N.PAY_TERMS; „tipinė praktika, ne teisinis patarimas“): avansas pasirašant sutartį (numatytasis 15 %), etapo mokėjimas po patikros ir akto
     (stage.end + payDelay darbo d.), avansas įskaitomas proporcingai kiekvieno etapo mokėjimui, sulaikoma dalis (5 %) išmokama po galutinio akto + 22 d. d.; neprivalomi gaminių
     išankstiniai mokėjimai (langai, durys, stogo danga, baldai – užsakymo data iš žiniaraščio). Rodo pinigų srautą (užsakovo mokėjimai) ir – kai pateikta savikaina per mėnesius – rangovo finansavimo spragą.
     payments(sim, o): sim – S.simulate rezultatas (stages[{key,name,start,end,cost}], startDate); o: { preset | advance, retention, payDelay, scale (kaina klientui / savikaina), preorder: [{key, name, wd, amount}] }.
     Grąžina { events:[{date, wd, kind, label, amount, key}], months:[{year, month, pay, cost, net, cum, gap}], total, advance, retention, peakGap, terms }. */
  function payments(sim, o) {
    o = o || {};
    const T = (N.PAY_TERMS && N.PAY_TERMS.terms) || {}, P = (N.PAY_TERMS && N.PAY_TERMS.presets && N.PAY_TERMS.presets[o.preset || 'tipinis']) || {};
    const A = Math.max(0, Math.min(0.5, o.advance != null ? o.advance : P.advance != null ? P.advance : (T.advance || {}).typical || 0.15));
    const R = Math.max(0, Math.min(0.2, o.retention != null ? o.retention : P.retention != null ? P.retention : (T.retention || {}).typical || 0.05));
    const D = Math.max(0, o.payDelay != null ? o.payDelay : P.payDelay != null ? P.payDelay : (T.stagePayment || {}).afterWorkingDays || 5), RD = (T.retention || {}).releaseAfterWorkingDays || 22, sc = o.scale || 1;
    const stages = (sim.stages || []).filter((s) => (s.cost || 0) > 0), start = sim.startDate, ev = [];
    const total = stages.reduce((a, s) => a + s.cost * sc, 0), last = stages.reduce((a, s) => Math.max(a, s.end != null ? s.end : (s.start || 0) + (s.days || 1)), 0);
    const push = (wd, kind, label, amount, key, short, stage) => { if (Math.abs(amount) < 0.5) return; ev.push({ wd, date: wdDate(start, Math.max(0, wd)), kind, label, short: short || label, stage: stage || null, amount: Math.round(amount * 100) / 100, key: key || null }); };
    push(0, 'advance', 'Avansas pasirašant sutartį (' + Math.round(A * 100) + ' % sutarties kainos)', total * A, null, 'Avansas pasirašant sutartį');
    stages.forEach((s) => { const end = s.end != null ? s.end : (s.start || 0) + (s.days || 1), c = s.cost * sc; push(end + D, 'stage', 'Etapo „' + (s.name || s.key) + '“ mokėjimas po akto (be avanso dalies ir sulaikymo)', c * (1 - A - R), s.key, 'Etapo mokėjimas po akto', s.name || s.key); });
    if (R > 0) push(last + D + RD, 'retention', 'Sulaikytos dalies (' + Math.round(R * 100) + ' %) išmokėjimas po galutinio akto ir defektų pašalinimo', total * R, null, 'Sulaikytos dalies išmokėjimas po galutinio akto ir defektų pašalinimo');
    (o.preorder || []).forEach((p) => push(p.wd, 'material', p.name || 'Gaminių išankstinis mokėjimas', p.amount, p.key)); // jau įskaityti į etapo kainą – informacinė eilutė (pinigų srautas ankstesnis)
    ev.sort((a, b) => a.wd - b.wd);
    const by = new Map(); ev.forEach((e) => { if (e.kind === 'material') return; const k = e.date.getFullYear() * 12 + e.date.getMonth(), m = by.get(k) || { k, year: e.date.getFullYear(), month: e.date.getMonth(), pay: 0, cost: 0 }; m.pay += e.amount; by.set(k, m); });
    const cm = monthly(sim); cm.months.forEach((c) => { const m = by.get(c.k) || { k: c.k, year: c.year, month: c.month, pay: 0, cost: 0 }; m.cost = c.cost; by.set(c.k, m); });
    const months = [...by.values()].sort((a, b) => a.k - b.k); let cum = 0, peak = 0;
    months.forEach((m) => { m.net = m.pay - m.cost; cum += m.net; m.cum = cum; m.gap = Math.min(0, cum); peak = Math.min(peak, cum); });
    return { events: ev, months, total, advance: total * A, retention: total * R, peakGap: -peak, terms: { advance: A, retention: R, payDelay: D, retentionDelay: RD }, disclaimer: (N.PAY_TERMS && N.PAY_TERMS.disclaimer) || 'Tipinė praktika, ne teisinis patarimas.' };
  }

  N.Schedule = { plan, gantt, cash, monthly, wdDate, MONTHS, OUTDOOR, payments };

  /* =====================================================================
     2 modelis: etapai, sezoninės taisyklės, rizikos ir Monte Karlo pagal
     data/schedule/lt-vienbutis.json (įterpta app/js/schedule-data.js → N.SCHEDULE_DATA).
     Senas API (plan, gantt, cash, wdDate) nepakeistas; naujas – prepare, run, monteCarlo, simulate.

     Laikas skaičiuojamas kalendorinėmis dienomis nuo pradžios (c = 0, 1, 2…), darbas – darbo dienomis
     (šeštadieniai ir sekmadieniai praleidžiami, šventės – ne). Programos simuliacijai (sim.day) dienos
     verčiamos darbo dienomis, kad laikrodis, wdDate ir Ganto diagrama liktų tokie patys.

     Kainos (sąmata → etapai): kiekvienas sąmatos etapas (est.stages: prep, found, shell…) padalijamas
     duomenų etapams, kurių estStages jį mini. Eilutės, kurių kodas atitinka estLines (pvz. GRI-01 –
     lyginamasis sluoksnis), atitenka tam etapui; likutis dalijamas pagal paymentShare. Etapų be estStages
     (K07, K12, M13) kaina = paymentShare × sąmatos suma – jų sąmatoje nėra. Taip etapų suma = sąmatos suma
     + tai, ko sąmatoje nėra (sertifikatai, priemonės, žiemos darbai, šildymas, kainų kilimas, rizikos).
     ===================================================================== */
  const TODO = 'TODO-patikrinti';
  const isTodo = (s) => s == null || /TODO|prielaida/i.test(String(s));
  const H = 1460; // kalendoriaus horizontas – 4 metai
  const lerp = (a, b, u) => a + (b - a) * u;

  function data() { return N.SCHEDULE_DATA || null; }
  /** Karkasas (SIE-04 – medinis karkasas) ar mūras (SIE-01…03). */
  function systemOf(p) { return ((p && p.exterior) || {}).structure === 'SIE-04' ? 'frame' : 'masonry'; }
  /** Tinkuojamas fasadas (FAS-01) – šlapiasis procesas; kitaip – dailylentės / ventiliuojamas fasadas. */
  function plasterOf(p) {
    const ex = (p && p.exterior) || {};
    const pr = ((N.MAT && N.MAT[ex.facade]) || {}).price || 'FAS-01';
    return pr === 'FAS-01';
  }
  function screedDays(cm, D) {
    const sc = D.seasonRules.screed;
    if (!(cm > 0)) return 0;
    const wk = sc.weeksPerCmUpTo4.value;
    return Math.round(7 * wk * (Math.min(cm, 4) + Math.max(0, cm - 4) * sc.factorBeyond4.value));
  }
  function mitDefaults(D) { const m = {}; D.mitigations.forEach((x) => { m[x.id] = !!x.default; }); return m; }

  /* ---------- Kalendorius: savaitgaliai, mėnesiai, klimato vidurkis kiekvienai dienai ---------- */
  const calCache = new Map();
  function calendar(startMs) {
    const D = data();
    const d0 = new Date(startMs); d0.setHours(0, 0, 0, 0);
    const key = d0.getTime();
    if (calCache.has(key)) return calCache.get(key);
    const we = new Uint8Array(H), mon = new Uint8Array(H), mi = new Uint16Array(H), t = new Float32Array(H), wd = new Int32Array(H + 1);
    const cl = D.climate.monthlyMeanC;
    const y0 = d0.getFullYear(), m0 = d0.getMonth();
    for (let c = 0; c < H; c++) {
      const d = new Date(y0, m0, d0.getDate() + c);
      const dow = d.getDay(), y = d.getFullYear(), m = d.getMonth();
      we[c] = dow === 0 || dow === 6 ? 1 : 0;
      mon[c] = m;
      mi[c] = (y - y0) * 12 + m - m0;
      const dim = new Date(y, m + 1, 0).getDate();
      const pos = (d.getDate() - 0.5) / dim; // 0…1, mėnesio vidurys – 0,5
      t[c] = pos < 0.5 ? lerp(cl[(m + 11) % 12], cl[m], pos + 0.5) : lerp(cl[m], cl[(m + 1) % 12], pos - 0.5);
      wd[c + 1] = wd[c] + (we[c] ? 0 : 1);
    }
    const cal = { start: key, we, mon, mi, t, wd };
    if (calCache.size > 24) calCache.delete(calCache.keys().next().value);
    calCache.set(key, cal);
    return cal;
  }
  // kalendorinė diena, kai baigiasi n darbo dienų nuo c
  function addWd(cal, c, n) {
    while (n > 0 && c < H - 1) { if (!cal.we[c]) n--; c++; }
    return c;
  }

  /* ---------- Atsitiktiniai dydžiai ---------- */
  function tri(a, m, b, u) {
    if (!(b > a)) return m;
    const f = (m - a) / (b - a);
    return u < f ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m));
  }
  // PERT (Beta, λ = 4): Beta per dvi Gama (Marsaglia–Tsang); vietinis srautas iš vieno skaičiaus u – kad srautai nesislinktų
  function gammaS(alpha, r) {
    const d = alpha - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      let x, v;
      do { const u1 = r() || 1e-12, u2 = r(); x = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); v = 1 + c * x; } while (v <= 0);
      v = v * v * v;
      const u = r();
      if (u < 1 - 0.0331 * x * x * x * x || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  }
  function pert(a, m, b, u) {
    if (!(b > a)) return m;
    const r = rng(Math.floor(u * 4294967296));
    const al = 1 + (4 * (m - a)) / (b - a), be = 1 + (4 * (b - m)) / (b - a);
    const x = gammaS(al, r), y = gammaS(be, r);
    return a + (b - a) * (x / (x + y));
  }

  /* ---------- Paruošimas: etapų rinkinys, trukmės, kainos, priemonės ---------- */
  /** opts: {system, mit: {id: bool}, screedCm, plaster, area, startMs} */
  function prepare(p, est, opts = {}) {
    const D = data();
    if (!D) return null;
    est = est || (N.estimate ? N.estimate(p) : { total: 0, totalM: 0, totalD: 0, stages: [] });
    const ex = (p && p.exterior) || {};
    const system = opts.system || systemOf(p);
    const mit = Object.assign(mitDefaults(D), opts.mit || {});
    const screedCm = opts.screedCm != null ? +opts.screedCm : system === 'frame' && ex.foundation === 'PAM-03' ? 0 : D.seasonRules.screed.defaultCm.value;
    const plaster = opts.plaster != null ? !!opts.plaster : plasterOf(p);
    const area = Math.max(30, +opts.area || est.net || est.gross || D.area.baseM2.value);
    const scale = Math.pow(area / D.area.baseM2.value, D.area.exponent.value);
    const all = D.stages.filter((s) => s.system === system);
    const byId = {}; all.forEach((s) => { byId[s.id] = s; });
    const act = all.filter((s) => !(s.optionalMitigation && !mit[s.optionalMitigation]) && !(s.optionalScreed && !(screedCm > 0)));
    const actIdx = new Map(act.map((s, i) => [s.id, i]));
    // priklausomybės per praleistus etapus (pvz. be lyginamojo sluoksnio K10 priklauso nuo K06)
    const resolve = (ids) => {
      const out = new Set();
      const go = (id) => { if (actIdx.has(id)) out.add(actIdx.get(id)); else ((byId[id] || {}).dependsOn || []).forEach(go); };
      ids.forEach(go);
      return [...out];
    };
    const minT = D.seasonRules.minWetTempC.value;
    const stages = act.map((s) => {
      const cal = s.durationUnit === 'calendar';
      const k = s.scalesWithArea && !cal ? scale : 1;
      const dw = s.durationWorkdays;
      let rule = s.seasonRule.type;
      if (s.seasonRule.onlyIf === 'plaster' && !plaster) rule = 'any';
      let wait = null;
      const w = s.waitAfterDays;
      if (w && !(w.onlyIf === 'plaster' && !plaster)) {
        if (w.kind === 'screed') {
          let d = screedDays(screedCm, D);
          const qs = D.mitigations.find((m) => m.id === 'quickscreed');
          if (mit.quickscreed && qs && qs.dryDays) d = Math.min(d, qs.dryDays.value); // greitai džiūstantis mišinys
          wait = { min: d, mode: d, max: d, indoor: true, kind: 'screed' };
        }
        else wait = { min: w.min, mode: w.mode, max: w.max, indoor: !!w.indoor, kind: w.kind };
      }
      const fs = s.fieldSources || {};
      const assumption = ['durationWorkdays', 'paymentShare', 'waitAfterDays', 'seasonRule'].filter((f) => f in fs && isTodo(fs[f]));
      return {
        id: s.id, name: s.name_i18n_key, src: s, deps: resolve(s.dependsOn || []), cal,
        dur: { min: dw.min * k, mode: dw.mode * k, max: dw.max * k },
        rule, months: s.seasonRule.months || null, concrete: !!s.seasonRule.concrete, measures: s.seasonRule.winterMeasures !== false,
        wait, afterNotice: !!s.afterNotice, closes: !!s.closesHouse, finalTest: !!s.finalTest,
        share: s.paymentShare, est: s.estStages || [], view: s.view3d || [], assumption,
        mapped: 0, hrs: 0, base: 0, notInEst: !(s.estStages || []).length,
      };
    });

    // GRK-04: naudotojo darbų tvarka (opts.order – etapų ID). Grafikas seka ja: priklausomybės nuo vėliau perkeltų etapų
    // pakeičiamos priklausomybe nuo ankstesnio etapo naudotojo tvarkoje; netinkamą tvarką rodo checkSequence.
    if (opts.order && opts.order.length) {
      const ids = stages.map((st) => st.id), dataIdx = new Map(ids.map((id, i) => [id, i]));
      const ord = opts.order.filter((id) => dataIdx.has(id));
      ids.forEach((id) => { if (!ord.includes(id)) ord.push(id); });
      const pos = new Map(ord.map((id, i) => [id, i]));
      stages.forEach((st) => { st.depIds = st.deps.map((i) => ids[i]); });
      stages.forEach((st) => {
        const ps = pos.get(st.id), prev = ord[ps - 1];
        const d = st.depIds.filter((id) => pos.get(id) < ps);
        const inverted = prev && dataIdx.get(prev) > dataIdx.get(st.id);
        if (prev && (d.length < st.depIds.length || inverted) && !d.includes(prev)) d.push(prev);
        st.depIds = d;
      });
      stages.sort((a, b) => pos.get(a.id) - pos.get(b.id));
      const ni = new Map(stages.map((st, i) => [st.id, i]));
      stages.forEach((st, i) => { st.deps = st.depIds.map((id) => ni.get(id)).filter((j) => j < i); });
    }

    // kainos iš sąmatos – be priedų pagal grafiką (V2-E1: etapas „extras“ skaičiuojamas iš šio grafiko, todėl jo čia nėra)
    const B0 = est.base || est;
    const total = B0.total || 0;
    const matShare = total ? (B0.totalM || 0) / total : 0.5;
    const labShare = total ? (B0.totalD || 0) / total : 0.5;
    let geologyCost = 0;
    const NORMS = ((D.productivity || {}).siteNorms || []);
    (est.stages || []).forEach((es) => {
      if (es.key === 'extras') return;
      let cand = stages.filter((s) => s.est.includes(es.key));
      if (!cand.length) cand = [stages.filter((s) => s.est.length).sort((a, b) => b.share - a.share)[0]].filter(Boolean);
      if (!cand.length) return;
      let pool = 0, hpool = 0;
      (es.lines || []).forEach((l) => {
        if (l.tag === 'extras') return; // grafiko priedai (šildymas, žiemos priemonės, priemonės) – ne etapo bazė (jie skaičiuojami iš grafiko)
        if (l.id === 'PAR-02') { geologyCost += l.t; if (!mit.geology) return; }
        const t = cand.find((s) => (s.src.estLines || []).some((x) => l.id === x || String(l.id).startsWith(x + '/')));
        // K, 2026-12-19: darbo valandos (kainyno h × kiekis) skirstomos kaip kaina; sklypo darbų normos (kiekis ÷ brigados našumas) – etapui su qtyGroup
        const nm = NORMS.find((x) => x.codes.includes(l.id) && (!x.stages || x.stages.includes(es.key)));
        let lh = l.h || 0;
        if (nm) { // kiekis ÷ brigados našumas (sklypo darbai, rūsio iškasa) – valandų nebeskaičiuojama dukart
          const g = stages.find((x) => x.src.qtyGroup === nm.qtyGroup);
          if (g) { const dd = l.qty / nm.perCrewDay; g.siteDays = (g.siteDays || 0) + dd; (g.siteRows = g.siteRows || []).push({ code: l.id, qty: l.qty, unit: l.unit, days: dd, label: nm.label }); lh = 0; }
        }
        if (t) { t.mapped += l.t; t.hrs += lh; } else { pool += l.t; hpool += lh; }
      });
      let rc = cand.filter((s) => !s.src.estLinesOnly);
      if (!rc.length) rc = cand;
      const w = rc.reduce((a, s) => a + s.share, 0);
      rc.forEach((s) => { s.mapped += w > 0 ? (pool * s.share) / w : pool / rc.length; s.hrs += w > 0 ? (hpool * s.share) / w : hpool / rc.length; });
    });
    // K, 2026-12-19: trukmė pagal kiekius ir brigadų našumą: darbo valandos ÷ (brigada × 8 val. × našumo koeficientas); brigada auga su namo dydžiu (area ÷ 130)^crewGrowth.
    // Brigadų dydžiai (stage.crew) sukalibruoti taip, kad etaloniniam ~130 m² namui gautųsi tyrimo trukmė (data/schedule; tools/kainos-kalibravimas.js); min / max – tos pačios proporcijos.
    const PR = D.productivity;
    if (PR) {
      const grow = Math.pow(area / D.area.baseM2.value, PR.crewGrowth.value);
      stages.forEach((s) => {
        const sc = s.src, dw = sc.durationWorkdays;
        if (s.cal || !(dw.mode > 0)) return;
        let mode = null;
        if (sc.crew > 0 && s.hrs > 0) mode = s.hrs / (sc.crew * grow * PR.hoursPerDay * PR.efficiency.value);
        if (sc.qtyGroup) mode = (mode || 0) + (sc.fixedDays || 0) * (sc.scalesWithArea ? scale : 1) + (s.siteDays || 0) / PR.efficiency.value; // + pastovi dalis ir žemės darbų normos
        if (mode == null) return;
        mode = Math.max(0.5, mode);
        s.dur = { min: mode * (dw.min / dw.mode), mode, max: mode * (dw.max / dw.mode) };
        s.byQty = true;
      });
    }
    // savininko sprendimas 2026-12-20: kiekviena trukmė = rinkos vertė + 10 % (darbų trukmės; fizinės laukimo trukmės – betono brandinimas, lyginamojo sluoksnio džiūvimas – normatyvinės, nekeičiamos)
    const MK = N.Core.PriceBook.market;
    stages.forEach((s) => { s.dur = { min: s.dur.min * MK.dur, mode: s.dur.mode * MK.dur, max: s.dur.max * MK.dur }; });
    stages.forEach((s) => { if (s.notInEst) s.mapped = (s.share / 100) * total; s.base = s.mapped; });

    // priemonių kainos (žinomos iš anksto); žiemos priemonės ir šildymas – pagal grafiką, run()
    const M = {};
    D.mitigations.forEach((m) => { M[m.id] = m; });
    const first = stages[0];
    const find = (ids) => stages.find((s) => ids.includes(s.id));
    const mitCost = {};
    const priceOf = (m) => {
      const pr = m.price || {};
      if (pr.kind === 'eur') return pr.value * N.Core.PriceBook.market.price;
      if (pr.kind === 'pctTotal') return (pr.value / 100) * total;
      if (pr.kind === 'pctMaterials') return (pr.value / 100) * (B0.totalM || total * matShare);
      if (pr.kind === 'pctLabour') return (pr.value / 100) * (B0.totalD || total * labShare);
      if (pr.kind === 'pctStage') { const s = find(pr.stages || []); return s ? (pr.value / 100) * s.mapped : 0; }
      if (pr.kind === 'estimateLine') return geologyCost;
      if (pr.kind === 'perHeatDayM2') return pr.value * area * N.Core.PriceBook.market.price; // per dieną
      if (pr.kind === 'perM2') return find(pr.stages || []) ? pr.value * area * N.Core.PriceBook.market.price : 0; // tik jei etapas yra (pvz. be lyginamojo sluoksnio – 0)
      if (pr.kind === 'pctStageWhenUsed') return null; // priklauso nuo grafiko
      return 0;
    };
    D.mitigations.forEach((m) => { mitCost[m.id] = priceOf(m); });
    const mitAdd = {}; // N.Price.summary: kiek kiekviena priemonė iš tikrųjų pridėjo prie etapų (vienas kainos šaltinis)
    const attach = (id, s, v) => { if (s && v) { s.base += v; mitAdd[id] = (mitAdd[id] || 0) + v; } };
    if (mit.temproof) attach('temproof', find(['K03', 'M05']), mitCost.temproof);
    if (mit.earlyorder) attach('earlyorder', find(['K04', 'M06']), mitCost.earlyorder);
    if (mit.prebuy) attach('prebuy', first, mitCost.prebuy);
    if (mit.fence) attach('fence', first, mitCost.fence);
    if (mit.quickscreed && M.quickscreed) attach('quickscreed', find(M.quickscreed.price.stages || []), mitCost.quickscreed);
    if (mit.n50mid) {
      const s = find(M.n50mid.attachTo || []);
      if (s && !(s.src.optionalMitigation === 'n50mid' && s.notInEst)) attach('n50mid', s, mitCost.n50mid);
    }
    const sumMapped = stages.reduce((a, s) => a + s.mapped, 0) || 1;
    ['supervisor', 'crew'].forEach((id) => { if (mit[id] && mitCost[id]) stages.forEach((s) => { const v = (mitCost[id] * s.mapped) / sumMapped; s.base += v; mitAdd[id] = (mitAdd[id] || 0) + v; }); });

    const R = {};
    D.risks.forEach((r) => { R[r.id] = r; });
    const SR = D.seasonRules;
    return {
      D, p, est, system, mit, screedCm, plaster, area, scale, stages, R, M, mitCost, mitAdd, geologyCost,
      total, matShare, labShare, minT,
      noiseC: D.climate.noiseC.value,
      noticeWd: D.noticeWaitWorkdays.value,
      winterPct: SR.winterMeasures.costPct, winterF: SR.winterMeasures.durationFactor.value,
      groundMonths: new Set(SR.groundMonths.value.map((m) => m - 1)),
      heatPerDay: SR.temporaryHeating.eurPerM2Day.value * area * N.Core.PriceBook.market.price,
      heatMonths: (SR.temporaryHeating.heatMonths && SR.temporaryHeating.heatMonths.value) || [10, 11, 12, 1, 2, 3, 4],
    };
  }

  // tikimybė su modifikatoriais: {months, set}, {mitigation, set|multiply}, {noMitigation, set|multiply}
  function prob(ctx, r, month) {
    let pr = r.probability;
    (r.probabilityModifiers || []).forEach((m) => {
      let hit = false;
      if (m.months) hit = month != null && m.months.includes(month + 1);
      else if (m.mitigation) hit = !!ctx.mit[m.mitigation];
      else if (m.noMitigation) hit = !ctx.mit[m.noMitigation];
      if (!hit) return;
      if (m.set != null) pr = m.set;
      if (m.multiply != null) pr *= m.multiply;
    });
    return pr;
  }
  const applies = (r, id) => r.stagesApplicable.includes('*') || r.stagesApplicable.includes(id);
  const between = (o, u) => lerp(o.min, o.max, u);

  /* ---------- Vienas statybų scenarijus ----------
     o: {r: rng | null, risks, noise, sample, waitAdd: number[] (papildomos kalendorinės laukimo dienos po etapo), detail} */
  const NQ = 24, NP = 12;
  function run(ctx, startMs, o = {}) {
    const cal = o.cal || calendar(startMs);
    const S = ctx.stages, n = S.length, mit = ctx.mit, R = ctx.R, minT = ctx.minT;
    const r = o.r || null;
    const risks = !!(o.risks && r);
    // atsitiktiniai skaičiai iš anksto, fiksuota tvarka: tie patys etapai gauna tuos pačius skaičius (bendri atsitiktiniai skaičiai)
    const q = new Float64Array(n * NQ + NP).fill(0.5);
    if (r) for (let i = 0; i < q.length; i++) q[i] = r();
    const P = n * NQ;
    let noise = null;
    if (o.noise && r) { noise = new Float32Array(64); for (let i = 0; i < 64; i++) noise[i] = (r() * 2 - 1) * ctx.noiseC; }
    const T = noise ? (c) => cal.t[c] + noise[cal.mi[c] & 63] : (c) => cal.t[c];
    const fin = new Int32Array(n), rel = new Int32Array(n), stc = new Int32Array(n), rdy = new Int32Array(n);
    const extra = new Float64Array(n), cold = new Int32Array(n), heat = new Int32Array(n), idle = new Int32Array(n), workA = new Float64Array(n);
    // TIKSLUMAS (B7 priedai): laikinas šildymas – už kalendorinę dieną vieną kartą (lygiagretūs etapai ir džiūvimas tą pačią dieną šildo tą patį namą)
    const heatCal = new Uint8Array(H + 1);
    const hm = new Set(ctx.heatMonths || []); // laikinas šildymas – tik šildymo sezono mėnesiais (kainų pokalbis)
    const heatDay = (i, c) => { if (!heatCal[c] && (!hm.size || hm.has(cal.mon[c] + 1))) { heatCal[c] = 1; heat[i]++; } };
    const events = o.detail ? [] : null;
    let evCost = 0;
    const ev = (c, i, rid, addDays, addCost, unit) => {
      evCost += addCost || 0;
      if (events) events.push({ cal: c, stage: S[i] ? S[i].id : null, risk: rid, text: R[rid] ? R[rid].name_i18n_key : rid, addDays: Math.round(addDays || 0), unit: unit || 'workdays', addCost: Math.round(addCost || 0) });
    };
    let closedAt = H;
    const noticeEnd = addWd(cal, 0, ctx.noticeWd);
    // projekto rizikos
    const pR6 = risks ? prob(ctx, R.R6) : 0, hitR6 = q[P] < pR6;
    const r6days = hitR6 ? Math.round(between(R.R6.timeImpactDays, q[P] / pR6)) : 0;
    const pR11 = risks ? prob(ctx, R.R11) : 0, r11i = q[P + 2] < pR11 ? Math.floor(q[P + 3] * n) : -1;
    const r12s = S.map((s, i) => (applies(R.R12, s.id) ? i : -1)).filter((i) => i >= 0);
    const pR12 = risks ? prob(ctx, R.R12) : 0, r12i = q[P + 4] < pR12 && r12s.length ? r12s[Math.floor(q[P + 5] * r12s.length)] : -1;
    const pR4 = risks ? prob(ctx, R.R4) : 0, hitR4 = q[P + 7] < pR4;

    // darbo eiga nuo dienos c: grąžina kalendorinę dieną po paskutinės darbo dienos
    const advance = (i, c, work) => {
      const s = S[i];
      let done = 0;
      while (done < work - 1e-9 && c < H - 1) {
        if (s.cal) { done += 1; c++; continue; }
        if (cal.we[c]) { c++; continue; }
        let rate = 1;
        const rule = s.rule;
        if (rule === 'wet-outdoor') {
          const ok = T(c) >= minT && (!s.months || s.months.includes(cal.mon[c] + 1));
          if (!ok) { if (mit.winter && s.measures) { rate = 1 / ctx.winterF; cold[i]++; } else rate = 0; }
        } else if (rule === 'ground') {
          if (!ctx.groundMonths.has(cal.mon[c])) rate = 0;
        } else if (rule === 'wet-indoor') {
          if (T(c) < minT) { if (mit.heating && c >= closedAt) heatDay(i, c); else rate = 0; }
        }
        if (rate > 0) { if (done === 0 && stc[i] < 0) stc[i] = c; done += rate; } else idle[i]++;
        c++;
      }
      return c;
    };

    for (let i = 0; i < n; i++) {
      const s = S[i], b = i * NQ;
      let ready = s.afterNotice ? noticeEnd : 0;
      for (const d of s.deps) if (rel[d] > ready) ready = rel[d];
      if (s.finalTest && hitR6) { ready += r6days; ev(ready, i, 'R6', r6days, between(R.R6.costImpact, q[P + 1]), 'calendar'); }
      // prieš pradžią: brigada (R9, etapų sandūra) ir tiekėjas (R5)
      let delay = 0;
      if (risks && i > 0) { const p9 = prob(ctx, R.R9); if (q[b] < p9) { const d = Math.round(between(R.R9.timeImpactDays, q[b] / p9)); delay += d; ev(ready, i, 'R9', d, 0); } }
      if (risks && applies(R.R5, s.id)) { const p5 = prob(ctx, R.R5); if (q[b + 1] < p5) { const d = Math.round(between(R.R5.timeImpactDays, q[b + 1] / p5)); delay += d; ev(ready, i, 'R5', d, 0); } }
      ready = addWd(cal, ready, delay);
      rdy[i] = ready;
      // trukmė
      let work = o.sample ? pert(s.dur.min, s.dur.mode, s.dur.max, q[b + 2]) : s.dur.mode;
      if (risks) {
        if (applies(R.R10, s.id)) { const p = prob(ctx, R.R10); if (q[b + 3] < p) { const d = between(R.R10.timeImpactDays, q[b + 3] / p); work += d; ev(ready, i, 'R10', d, (s.mapped * between(R.R10.costImpact, q[b + 4])) / 100); } }
        { const p = prob(ctx, R.R8); if (q[b + 5] < p) { const d = between(R.R8.timeImpactDays, q[b + 5] / p); work += d; ev(ready, i, 'R8', d, (s.mapped * between(R.R8.costImpact, q[b + 6])) / 100); } }
        if (applies(R.R1, s.id)) {
          const weeks = Math.min(8, Math.ceil(work / 5));
          const m1 = (R.R1.mitigations || []).find((m) => mit[m.id] && (!m.stages || m.stages.includes(s.id)));
          let add = 0;
          for (let w = 0; w < weeks; w++) {
            const cw = Math.min(H - 1, ready + w * 7), p = prob(ctx, R.R1, cal.mon[cw]);
            if (q[b + 12 + w] < p) add += between(R.R1.timeImpactDays, q[b + 12 + w] / p) * (m1 ? m1.delayFactor : 1);
          }
          if (add > 0) { work += add; ev(ready, i, 'R1', add, 0); }
        }
        if (s.finalTest) { const p = prob(ctx, R.R7); if (q[b + 10] < p) { const d = between(R.R7.timeImpactDays, q[b + 10] / p); work += s.cal ? d * 1.4 : d; ev(ready, i, 'R7', d, between(R.R7.costImpact, q[b + 11])); } }
        if (i === r11i) { const d = between(R.R11.timeImpactDays, q[P + 2] / pR11); work += d; ev(ready, i, 'R11', d, 0); }
        if (i === r12i) { const d = between(R.R12.timeImpactDays, q[P + 4] / pR12); work += d; ev(ready, i, 'R12', d, (s.mapped * ctx.matShare * between(R.R12.costImpact, q[P + 6])) / 100); }
      }
      stc[i] = -1;
      let c = advance(i, ready, work);
      // R3: šviežias betonas be žiemos priemonių – ar per darbus ar kietėjimą buvo šalčio dienų
      if (risks && s.concrete && applies(R.R3, s.id)) {
        const p3 = prob(ctx, R.R3);
        if (p3 > 0) {
          const w = s.wait ? s.wait.mode : 7;
          let frost = false;
          for (let k = Math.max(0, stc[i]); k < Math.min(H - 1, c + w); k++) if (T(k) < minT) { frost = true; break; }
          if (frost && q[b + 7] < p3) {
            const d = between(R.R3.timeImpactDays, q[b + 7] / p3);
            ev(c, i, 'R3', d, (s.mapped * between(R.R3.costImpact, q[b + 8])) / 100);
            work += d;
            c = advance(i, c, d);
          }
        }
      }
      if (stc[i] < 0) stc[i] = ready;
      fin[i] = c;
      workA[i] = work;
      if (s.closes) closedAt = Math.min(closedAt, c);
      // laukimas po etapo (betono kietėjimas, tinko ir lyginamojo sluoksnio džiūvimas)
      let w = 0;
      if (s.wait) w = o.sample ? tri(s.wait.min, s.wait.mode, s.wait.max, q[b + 20]) : s.wait.mode;
      if (o.waitAdd && o.waitAdd[i]) w += o.waitAdd[i];
      w = Math.round(w);
      if (s.wait && s.wait.indoor) {
        // vidaus džiūvimas vyksta tik šiltomis dienomis arba šildomame name
        let c2 = c, k = 0;
        while (k < w && c2 < H - 1) {
          const warm = T(c2) >= minT;
          if (warm || (mit.heating && c2 >= closedAt)) { k++; if (!warm) heatDay(i, c2); }
          c2++;
        }
        rel[i] = c2;
      } else rel[i] = Math.min(H - 1, c + w);
      // iš anksto žinomos išlaidos
      if (cold[i] > 0) extra[i] += (s.mapped * between(ctx.winterPct, o.sample ? q[b + 9] : 0.5)) / 100;
      if (heat[i] > 0) extra[i] += heat[i] * ctx.heatPerDay;
    }
    let finish = 0;
    for (let i = 0; i < n; i++) if (fin[i] > finish) finish = fin[i];
    // 2026-12-21 (savininkas): medžiagų brangimo priedo nėra – kainos jau rinkos vertė +10 % (N.Core.PriceBook.market)
    // R4: kainų šuolis – brangsta likusios medžiagos
    if (hitR4) {
      const tau = Math.floor(q[P + 8] * finish), pct = between(R.R4.costImpact, q[P + 9]) / 100;
      let add = 0;
      for (let i = 0; i < n; i++) if (stc[i] >= tau) add += S[i].base * ctx.matShare * pct;
      if (add > 0) ev(tau, -1, 'R4', 0, add);
    }
    let cost = evCost;
    for (let i = 0; i < n; i++) cost += S[i].base + extra[i];
    const res = { finish, cost };
    if (o.keep) { res.stc = stc; res.fin = fin; }
    if (o.detail) {
      res.cal = cal;
      res.notice = noticeEnd;
      res.stages = S.map((s, i) => ({
        id: s.id, name: s.name, ready: rdy[i], start: stc[i], finish: fin[i], release: rel[i], work: workA[i],
        cold: cold[i], heat: heat[i], idle: idle[i], mapped: s.mapped, base: s.base, extra: extra[i], cost: s.base + extra[i], hrs: s.hrs, byQty: !!s.byQty, siteRows: s.siteRows || null, crew: (s.src.crew || null),
        est: s.est, view: s.view, rule: s.rule, notInEst: s.notInEst, assumption: s.assumption,
      }));
      res.events = events.sort((a, b) => a.cal - b.cal);
      res.heatDays = heat.reduce((a, x) => a + x, 0);
      res.heatCost = res.heatDays * ctx.heatPerDay;
      res.winterCost = S.reduce((a, s, i) => a + (cold[i] > 0 ? (s.mapped * between(ctx.winterPct, o.sample ? q[i * NQ + 9] : 0.5)) / 100 : 0), 0);
    }
    return res;
  }

  const quant = (arr, p) => arr[Math.min(arr.length - 1, Math.max(0, Math.ceil(p * arr.length) - 1))];
  /** Monte Karlo: n scenarijų su PERT trukmėmis, ±3 °C mėnesių nuokrypiu ir rizikomis R1–R12. */
  /** opt.stages – ir kiekvieno etapo pradžios / pabaigos P50, P90 (kalendorinės dienos). */
  function monteCarlo(ctx, startMs, n = 500, seed = 1, opt = {}) {
    const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    const cal = calendar(startMs);
    const r = rng(seed >>> 0);
    const F = new Float64Array(n), C = new Float64Array(n);
    const ns = ctx.stages.length;
    const SS = opt.stages ? ctx.stages.map(() => new Int32Array(n)) : null, SF = opt.stages ? ctx.stages.map(() => new Int32Array(n)) : null;
    for (let k = 0; k < n; k++) {
      const x = run(ctx, startMs, { cal, r, risks: true, noise: true, sample: true, keep: !!SS });
      F[k] = x.finish; C[k] = x.cost;
      if (SS) for (let i = 0; i < ns; i++) { SS[i][k] = x.stc[i]; SF[i][k] = x.fin[i]; }
    }
    F.sort(); C.sort();
    const sd = new Date(cal.start);
    const dateOf = (c) => new Date(sd.getFullYear(), sd.getMonth(), sd.getDate() + c).getTime();
    const pt = (p) => { const c = quant(F, p); return { cal: c, wd: cal.wd[Math.min(H, c)], date: dateOf(c), cost: quant(C, p) }; };
    const ms = (typeof performance !== 'undefined' ? performance : Date).now() - t0;
    let stages = null;
    if (SS) {
      stages = ctx.stages.map((s, i) => {
        SS[i].sort(); SF[i].sort();
        const q = (a, p) => quant(a, p);
        return { id: s.id, name: s.name, start50: q(SS[i], 0.5), finish50: q(SF[i], 0.5), finish90: q(SF[i], 0.9), date: (c) => dateOf(c) };
      });
      stages.forEach((s) => { s.start50Date = dateOf(s.start50); s.finish50Date = dateOf(s.finish50); s.finish90Date = dateOf(s.finish90); s.wd50 = cal.wd[Math.min(H, s.finish50)] - cal.wd[Math.min(H, s.start50)]; delete s.date; });
    }
    return { n, p10: pt(0.1), p50: pt(0.5), p90: pt(0.9), min: F[0], max: F[n - 1], meanCost: C.reduce((a, x) => a + x, 0) / n, ms, stages };
  }

  /** Programos simuliacijai: vienas scenarijus (su rizikomis, jei events) → sim objektas (darbo dienomis). */
  function simulate(p, est, startMs, opts = {}) {
    const ctx = opts.ctx || prepare(p, est, opts);
    // tie patys orai ir įvykiai nepriklausomai nuo priemonių (bendri atsitiktiniai skaičiai) – galima perplanuoti statybų eigoje
    const seed = hash((opts.seed || '') + ':' + startMs);
    const ev = opts.events !== false;
    const x = run(ctx, startMs, { r: rng(seed), risks: ev, noise: ev, sample: false, detail: true });
    const wd = (c) => x.cal.wd[Math.min(H, Math.max(0, c))];
    const rc = roundSum(x.stages.map((s) => s.cost || 0));
    const stages = x.stages.map((s, i) => ({
      key: s.id, name: s.name, est: s.est, view: s.view, ord: i,
      ready: wd(s.ready), start: wd(s.start), end: Math.max(wd(s.finish), wd(s.start) + 0.5), release: wd(s.release),
      work: +s.work.toFixed(1), cost: rc[i], extra: Math.round(s.extra), cold: s.cold, heat: s.heat, idle: s.idle, rule: s.rule, waitKind: (ctx.stages[i].wait || {}).kind || null, hrs: Math.round(s.hrs || 0), byQty: !!s.byQty, crew: s.crew || null, siteRows: s.siteRows || null,
      winter: s.cold > 0 || s.heat > 0, notInEst: s.notInEst, assumption: s.assumption,
    }));
    stages.forEach((s) => { s.days = +(s.end - s.start).toFixed(1); s.base = s.days; });
    stages.sort((a, b) => a.start - b.start || a.ord - b.ord);
    const total = Math.max(...stages.map((s) => s.end));
    const events = x.events.map((e) => ({ day: Math.min(total, wd(e.cal) + 0.3), stage: e.stage || (stages[0] && stages[0].key), risk: e.risk, text: e.text, addDays: e.addDays, unit: e.unit, addCost: e.addCost, done: false, baked: true }));
    const sim = {
      model: 2, system: ctx.system, startDate: startMs, stages, total, events, notice: wd(x.notice),
      cost: Math.round(x.cost), finishCal: x.finish, heatDays: x.heatDays, heatCost: Math.round(x.heatCost), winterCost: Math.round(x.winterCost),
    };
    Object.defineProperty(sim, 'ctx', { value: ctx, enumerable: false }); // nesaugoma
    Object.defineProperty(sim, 'detail', { value: x, enumerable: false });
    return sim;
  }

  /** GRK-04: eiliškumo taisyklių patikra (data/rules/sequence). order – etapų ID naudotojo tvarka. Grąžina pažeidimus. */
  function checkSequence(system, order) {
    const R = N.SEQUENCE_RULES;
    if (!R || !order) return [];
    const pos = new Map(order.map((id, i) => [id, i]));
    const out = [];
    R.rules.forEach((r) => {
      const B = ((r.before || {})[system] || []).filter((id) => pos.has(id)), A = ((r.after || {})[system] || []).filter((id) => pos.has(id));
      const pairs = [];
      B.forEach((b) => A.forEach((a) => { if (pos.get(b) > pos.get(a)) pairs.push([b, a]); }));
      if (pairs.length) out.push({ rule: r, pairs });
    });
    return out;
  }
  /** Numatytoji (duomenų) etapų tvarka sistemai. */
  function defaultOrder(ctx) { return (ctx.D.stages || []).filter((s) => s.system === ctx.system && ctx.stages.some((x) => x.id === s.id)).map((s) => s.id); }

  /** Animacijų duomenys (E11): sim → [{key, name, kind, t0, t1, release, winter, idle, view, machines, workers, phases: [{id, label, t0, t1}]}] darbo dienomis.
      Fazių ilgis – etapo darbo trukmės dalis (anim.phases[].share); sklypo paruošime fazių ilgis – pagal žemės darbų normas (siteRows). Kietėjimas – etapo „release“. */
  function animPlan(sim) {
    const D = data();
    return (sim.stages || []).map((s) => {
      const def = ((D && D.stages) || []).find((x) => x.id === s.key) || {}, an = def.anim || { phases: [], machines: [], workers: 2 };
      const t0 = s.start, t1 = Math.max(s.end, s.start + 0.5), len = t1 - t0;
      let sh = an.phases.map((f) => f.share);
      if (an.kind === 'prep' && s.siteRows && s.siteRows.length) { // kasimas / lyginimas / sienutės – pagal normų dienas
        const dd = (code) => s.siteRows.filter((r) => code.includes(r.code)).reduce((a, r) => a + r.days, 0), fix = 0.2 * len, rest = Math.max(0.01, len - fix);
        const w = [fix / len * 100, dd(['PAR-04', 'APL-ZEM-01']), dd(['PAR-06']), dd(['PAM-08'])], tot = w.slice(1).reduce((a, x) => a + x, 0) || 1;
        sh = [w[0], ...w.slice(1).map((x) => (x / tot) * (100 - w[0]))];
      }
      const tot = sh.reduce((a, x) => a + x, 0) || 1;
      let at = t0;
      const phases = an.phases.map((f, i) => { const a = at; at += (len * sh[i]) / tot; return { id: f.id, label: f.label, t0: +a.toFixed(2), t1: +at.toFixed(2) }; });
      return { key: s.key, name: s.name, kind: an.kind || null, t0, t1, release: s.release || t1, winter: !!s.winter, idle: s.idle || 0, view: s.view || [], machines: an.machines.slice(), workers: an.workers, phases };
    });
  }
  Object.assign(N.Schedule, { animPlan, prepare, run, monteCarlo, simulate, calendar, systemOf, plasterOf, screedDays, tri, pert, isTodo, TODO, data, prob, checkSequence, defaultOrder });

  /** Ganto diagrama 2 modeliui: lygiagretūs etapai, laukimas prieš pradžią (taškai) ir po etapo (kietėjimas, džiūvimas). */
  function gantt2(sim, cur, marks) {
    const st = sim.stages;
    const end = Math.max(sim.total, ...st.map((s) => s.release || 0));
    const d0 = wdDate(sim.startDate, 0), d1 = wdDate(sim.startDate, end);
    const span = Math.max(1, (d1 - d0) / DAY);
    const W = 320, L = 112, rowH = 15, H2 = st.length * rowH + 22;
    const x = (wd) => L + ((wdDate(sim.startDate, wd) - d0) / DAY / span) * (W - L - 4);
    const esc = N.esc || ((s) => s);
    const tr = N.t || ((s) => s);
    let o = `<svg class="gantt gantt2" viewBox="0 0 ${W} ${H2}" width="100%" role="img" aria-label="Statybų grafikas">`;
    const m = new Date(d0.getFullYear(), d0.getMonth() + 1, 1);
    const every = Math.max(1, Math.ceil(span / 30.4 / 7)); // ne daugiau ~7 mėnesių užrašų
    for (let k = 0; m <= d1; m.setMonth(m.getMonth() + 1), k++) {
      const xx = L + ((m - d0) / DAY / span) * (W - L - 4);
      const wm = [10, 11, 0, 1, 2].includes(m.getMonth());
      o += `<line x1="${xx}" y1="0" x2="${xx}" y2="${H2 - 16}" class="gm"/>`;
      if (k % every === 0) o += `<text x="${xx + 2}" y="${H2 - 4}" class="gt${wm ? ' gtw' : ''}">${MONTHS[m.getMonth()]}</text>`;
    }
    st.forEach((s, i) => {
      const y = i * rowH + 2;
      const full = tr(s.name);
      const lab = full.length > 24 ? full.slice(0, 23) + '…' : full;
      const cls = cur == null ? 'gf' : cur >= s.end ? 'gd' : cur >= s.start ? 'gc' : 'gf';
      o += `<g><title>${esc(full)}</title><text x="0" y="${y + 10}" class="gl">${esc(lab)}</text>`;
      if (s.ready < s.start - 0.5) o += `<line x1="${x(s.ready)}" y1="${y + 6.5}" x2="${x(s.start)}" y2="${y + 6.5}" class="gidl"/>`;
      o += `<rect x="${x(s.start)}" y="${y + 2}" width="${Math.max(2, x(s.end) - x(s.start))}" height="${rowH - 5}" rx="2.5" class="${cls}${s.winter ? ' gw' : ''}"/>`;
      if (cls === 'gc' && cur != null) o += `<rect x="${x(s.start)}" y="${y + 2}" width="${Math.max(1, x(Math.min(cur, s.end)) - x(s.start))}" height="${rowH - 5}" rx="2.5" class="gp"/>`;
      if (s.release > s.end + 0.5) o += `<rect x="${x(s.end)}" y="${y + 5}" width="${Math.max(1, x(s.release) - x(s.end))}" height="${rowH - 11}" rx="1.5" class="gwt"/>`;
      o += '</g>';
    });
    // GRK-12: užsakymų pristatymo datos ant etapų eilučių (◆ laukia, užsakyta, pristatyta)
    (marks || []).forEach((mk) => {
      const i = st.findIndex((s) => s.key === mk.key);
      if (i < 0) return;
      const xm = x(Math.min(mk.wd, end)), ym = i * rowH + 2 + (rowH - 5) / 2 + 2, r = 3.2;
      o += `<path class="gord gord-${mk.st}" data-ord="${mk.st}" d="M${xm} ${ym - r}L${xm + r} ${ym}L${xm} ${ym + r}L${xm - r} ${ym}Z"><title>${esc(mk.title || '')}</title></path>`;
    });
    if (cur != null) { const xc = x(Math.min(cur, end)); o += `<line x1="${xc}" y1="0" x2="${xc}" y2="${H2 - 16}" class="gn"/>`; }
    return o + '</svg>';
  }
})();
