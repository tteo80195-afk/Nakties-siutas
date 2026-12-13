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

  /** Grafikas iš sąmatos etapų. opts: {events: bool, seed: string} */
  function plan(stages, startDate, opts = {}) {
    let wd = 0;
    const out = stages.map((s) => {
      const st = { key: s.key, name: s.name, days: s.days, cost: Math.round(s.cost), base: s.days, winter: false, extra: 0 };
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
  function gantt(sim, cur) {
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

  /** Mokėjimai pagal mėnesius: kiekvienas etapas apmokamas jo pradžioje. */
  function cash(sim) {
    const by = new Map();
    let acc = 0;
    sim.stages.forEach((s) => {
      const d = wdDate(sim.startDate, acc);
      acc += s.days;
      const k = d.getFullYear() * 12 + d.getMonth();
      by.set(k, (by.get(k) || 0) + s.cost);
    });
    const keys = [...by.keys()].sort((a, b) => a - b);
    if (!keys.length) return { svg: '', max: 0, maxLabel: '' };
    const all = [];
    for (let k = keys[0]; k <= keys[keys.length - 1]; k++) all.push([k, by.get(k) || 0]);
    const max = Math.max(...all.map((x) => x[1]));
    const W = 320, H = 92, bw = Math.min(30, (W - 4) / all.length - 3);
    let o = `<svg class="cash" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Mokėjimai pagal mėnesius">`;
    all.forEach(([k, v], i) => {
      const h = max ? (v / max) * (H - 30) : 0;
      const xx = 2 + i * (bw + 3);
      o += `<rect x="${xx}" y="${H - 16 - h}" width="${bw}" height="${h}" rx="2" class="cb"/>`;
      if (v && all.length <= 14) o += `<text x="${xx + bw / 2}" y="${H - 19 - h}" class="ct">${Math.round(v / 1000)}k</text>`;
      o += `<text x="${xx + bw / 2}" y="${H - 4}" class="cm">${MONTHS[k % 12]}</text>`;
    });
    const mk = all.find((x) => x[1] === max)[0];
    return { svg: o + '</svg>', max, maxLabel: MONTHS[mk % 12] + ' ' + Math.floor(mk / 12) };
  }

  N.Schedule = { plan, gantt, cash, wdDate, MONTHS, OUTDOOR };
})();
