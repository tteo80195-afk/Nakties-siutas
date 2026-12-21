/* T33 / V2-E1. Viena kaina (agentas S2). Failas: app/js/core/price-summary.js (kraunamas prieš model.js; viską skaito kvietimo metu).
   Priedai pagal statybų grafiką – KIEKIO EILUTĖS sąmatos etape „extras“ (N.Core.extrasLines → estimate.js): darbai, kurių nėra sąmatoje,
   pasirinktos rizikų mažinimo priemonės, žiemos priemonės, laikinas šildymas (m²·d × €/m²·d);
   kiekvienos – kiekis, vieneto kaina ir pagrindimas iš grafiko (N.Schedule, 2 modelis, be netikėtumų, projekto pradžia ir priemonės).
   Grafikas skaičiuojamas iš sąmatos be priedų (est.base / est.subtotal), todėl ciklo nėra. Sąmatos suma est.total – VIENAS skaičius;
   sąmata be priedų rodoma tik kaip tarpinė suma. P50 / P90 – Monte Karlo (500 scenarijų su rizikomis R1–R12), rodomi kaip intervalas.
   Rezervo nėra (savininko sprendimas 2026-12-20): kiekviena kaina ir trukmė – rinkos vertė + 10 % (core/pricebook.js MARKET). N.PriceUnc – tik intervalas.
   Apvalinama tik rodant (N.Core.money); čia visos sumos – pilnu tikslumu.
   API: N.Core.Price.summary(p, {cp, est}) → {base (tarpinė suma), adds: [{key, name, amount}], addSum, total (= est.total), p50, p90, n, unc, sim}
        (cp – kainos perskaičiavimas, pvz. statybininko kaina užsakovui); eqText, rangeText, uncText, addLines, html, xlsxRows;
        N.Core.extrasLines(p, base) – priedų eilutės; N.Core.Price.optsKey(p) – grafiko nustatymų raktas (sąmatos talpykla); scheduleOf / startOf / argsOf – p.schedule (B7).
   N.Price – tas pats objektas (senam UI kodui). */
(function () {
  const N = (window.N = window.N || {});
  N.Core = N.Core || {};
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const E = (v) => N.Core.money(v, 'doc');
  const nf = (v, d = 2) => (N.fmtN ? N.fmtN(v, d) : String(+(+v).toFixed(d)));
  const memo = new WeakMap(), xmemo = new WeakMap();
  const on = () => !!(N.Schedule && N.Schedule.prepare && N.SCHEDULE_DATA);

  /* B7: grafiko nustatymai – PROJEKTO DUOMENYS p.schedule = {start: 'YYYY-MM-DD' | null, mit: {id: bool}, screedCm, order}
     (nustatomi „Statybos“ skiltyje, saugomi su projektu). Sąmata neskaito Date.now() ir UI būsenos: kai pradžia nenurodyta –
     numatytoji = grafiko duomenų data (N.SCHEDULE_DATA.checkedAt), todėl tas pats projektas duoda tą pačią sumą bet kurią dieną. */
  const scheduleOf = (p) => Object.assign({ start: null, mit: {}, screedCm: null, order: null }, (p && p.schedule) || {});
  const ymd = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : null; };
  const startOf = (p) => ymd(scheduleOf(p).start) || ymd(N.SCHEDULE_DATA && N.SCHEDULE_DATA.checkedAt) || new Date(2026, 11, 13).getTime();
  const argsOf = (p) => { const o = scheduleOf(p); return { mit: o.mit || {}, screedCm: o.screedCm == null ? undefined : o.screedCm, order: o.order || undefined }; };
  function opts(p) { return { o: scheduleOf(p), start: startOf(p), args: argsOf(p) }; }
  const optsKey = (p) => { if (!on()) return ''; const o = scheduleOf(p); return [startOf(p), JSON.stringify(o.mit || {}), o.screedCm, (o.order || []).join(',')].join('|'); };

  /** Priedų eilutės etapui „extras“. base – sąmata be priedų ({lines, total, totalM, totalD, stages}). */
  function extrasLines(p, base) {
    if (!on() || !(base.total > 0)) return [];
    const key = [p._rev || 0, base.total, N.PRICES_REV || 0, optsKey(p)].join('|');
    const c = xmemo.get(p);
    if (c && c.key === key) return c.lines.map((l) => Object.assign({}, l));
    const S = N.Schedule, { start, args } = opts(p);
    const ctx = S.prepare(p, base, args);
    const x = S.simulate(p, base, start, { ctx, events: false }).detail;
    const D = ctx.D, out = [];
    /* 2026-12-21 (kritika S1): jokių atskirų „priedų“ – eilutė rašoma į atitinkamą sąmatos etapą (stage), o žyma tag: 'extras' tik atpažįsta grafiko priedą
       (schedule.js jų netraukia į etapų kainą). Etapas: grafiko etapo sąmatos etapas, priemonės – pagal MSTAGE, kita – paruošiamieji. */
    const MSTAGE = { temproof: 'roof', earlyorder: 'openings', quickscreed: 'interior', n50mid: 'mep', eso: 'mep', heating: 'shell', winter: 'shell', crew: 'shell' };
    const STG = (s) => (s && s.est && s.est[0]) || 'prep';
    const L = (kind, id, name, qty, unit, price, f, stg) => {
      const tt = qty * price;
      if (!(qty > 0) || Math.abs(tt) < 0.005) return;
      out.push({ stage: stg || MSTAGE[String(kind).replace(/^mit:/, '')] || 'prep', sub: kind, id, name, qty, unit, m: 0, d: tt, t: tt, h: 0, src: 'est', level: null, mult: 1, tag: 'extras', unitPrice: price, b: { f, el: [] } });
    };
    const sn = (s) => t(s.name);
    ctx.stages.forEach((s) => { if (s.notInEst && s.mapped) L('notInEst', 'GRF-NIE', t('Darbai, kurių nėra sąmatoje') + ' – ' + sn(s), 1, 'kompl.', s.mapped, t('grafiko etapas {s}: {k} % × sąmata be priedų {v}', { s: s.id, k: nf(s.share, 1), v: E(base.total) }), STG(s)); });
    const geoOut = ctx.mit.geology ? 0 : ctx.geologyCost || 0;
    if (geoOut) L('geology', 'GRF-GEO', t('Geologiniai tyrimai neužsakyti (išbraukta iš sąmatos)'), 1, 'kompl.', -geoOut, t('priemonė „geologiniai tyrimai“ išjungta'), 'prep');
    const mappedIn = ctx.stages.filter((s) => !s.notInEst).reduce((a, s) => a + s.mapped, 0), other = mappedIn - (base.total - geoOut);
    if (Math.abs(other) >= 0.005) L('other', 'GRF-KIT', t('Kiti grafiko pokyčiai'), 1, 'kompl.', other, t('sąmatos eilutės be grafiko etapo'), 'prep');
    const mitAdd = ctx.mitAdd || {};
    D.mitigations.forEach((m) => {
      const v = mitAdd[m.id]; if (!v) return;
      const pr = m.price || {};
      if (pr.kind === 'perM2' && ctx.area > 0) L('mit:' + m.id, 'GRF-MIT', t('Priemonė: {m}', { m: t(m.name_i18n_key) }), ctx.area, 'm²', v / ctx.area, t('plotas {a} m² × {k} €/m²', { a: nf(ctx.area, 1), k: nf(v / ctx.area, 2) }));
      else L('mit:' + m.id, 'GRF-MIT', t('Priemonė: {m}', { m: t(m.name_i18n_key) }), 1, 'kompl.', v, pr.kind === 'eur' ? t('priemonės kaina') : t('{k} % × {w}', { k: nf(pr.value, 1), w: t({ pctTotal: 'sąmata be priedų', pctMaterials: 'medžiagos', pctLabour: 'darbai', pctStage: 'etapo kaina' }[pr.kind] || 'kaina') }));
    });
    const wp = ctx.winterPct ? (ctx.winterPct.min + ctx.winterPct.max) / 2 / 100 : 0;
    x.stages.forEach((s, i) => {
      const st = ctx.stages[i];
      const w = s.cold > 0 ? st.mapped * wp : 0, h = s.heat > 0 ? s.heat * ctx.heatPerDay : 0;
      if (w) L('winter', 'GRF-ZIE', t('Žiemos priemonės') + ' – ' + sn(st), 1, 'kompl.', w, t('{c} šaltų d. (< +5 °C): {k} % × etapo kaina {v}', { c: s.cold, k: nf(wp * 100, 1), v: E(st.mapped) }), STG(st));
      if (h) L('heat', 'GRF-SIL', t('Laikinas šildymas') + ' – ' + sn(st), s.heat * ctx.area, 'm²·d', ctx.heatPerDay / ctx.area, t('{d} šildymo sezono d. × {a} m² × ≈ {k} €/m²·d – prielaida, tikslinama', { d: s.heat, a: nf(ctx.area, 1), k: nf(ctx.heatPerDay / ctx.area, 2) }), STG(st));
    });
    xmemo.set(p, { key, lines: out });
    return out.map((l) => Object.assign({}, l));
  }

  // tas pats grafikas ir Monte Karlo kaip „Statybos“ skiltyje (tie patys p.schedule nustatymai ir startOf(p)).
  // C5 (architekto peržiūra 11:05): atidarytam projektui nebekviečiamas A.simModel (UI kelias: App sąmatos talpykla, simOpts kuria
  // p.schedule) – rezultatas priklauso tik nuo p ir est, todėl atidarytas ir neatidarytas projektas duoda tuos pačius P50 / P90.
  function model(p, est) {
    if (!on()) return null;
    try {
      const S = N.Schedule, { start, args } = opts(p);
      const key = [p._rev || 0, est.total, N.PRICES_REV || 0, optsKey(p)].join('|');
      const c = memo.get(p);
      if (c && c.key === key) return c.M;
      const ctx = S.prepare(p, est, args);
      const plan = S.simulate(p, est, start, { ctx, events: false });
      const mc = S.monteCarlo(ctx, start, 500, 1 + (Math.floor(start / 864e5) % 9973));
      const M = { ctx, plan, mc };
      memo.set(p, { key, M });
      return M;
    } catch (e) { console.warn('N.Core.Price', e); return null; }
  }

  const KIND = { notInEst: 'Darbai, kurių nėra sąmatoje', geology: 'Geologiniai tyrimai neužsakyti (išbraukta iš sąmatos)', other: 'Kiti grafiko pokyčiai', winter: 'Žiemos priemonės', heat: 'Laikinas šildymas' };
  /** Viena kaina iš sąmatos: tarpinė suma (be priedų) + priedų eilutės (sugrupuotos pagal rūšį) = est.total. */
  function summary(p, o = {}) {
    const A = N.App;
    const est = o.est || (A && A.p === p && A.est ? A.est() : N.estimate(p));
    const cp = typeof o.cp === 'function' ? o.cp : (v) => v;
    const xl = est.lines.filter((l) => l.tag === 'extras');
    const sub = est.subtotal != null ? est.subtotal : est.total - xl.reduce((a, l) => a + l.t, 0);
    const g = new Map();
    xl.forEach((l) => {
      const k = l.sub || l.id;
      if (!g.has(k)) g.set(k, { key: k, name: KIND[k] ? t(KIND[k]) : l.name, amount: 0 });
      g.get(k).amount += cp(l.t);
    });
    const adds = [...g.values()].filter((a) => Math.abs(a.amount) >= 0.005);
    const M = model(p, est);
    let unc = null;
    if (N.PriceUnc) {
      const U = N.PriceUnc.summary(est);
      unc = { lo: cp(U.lo), hi: cp(U.hi),
        missing: (U.missing || []).map((l) => ({ id: l.id, name: l.name, qty: l.qty, unit: l.unit })), loPct: est.total ? Math.round((U.lo / est.total - 1) * 100) : 0, hiPct: est.total ? Math.round((U.hi / est.total - 1) * 100) : 0, checkedPct: Math.round(U.checkedShare * 100) };
    }
    const addSum = adds.reduce((a, x) => a + x.amount, 0);
    // 2026-12-21: priedai jau sąmatos etapuose – viena suma, atskirų „priedų“ eilučių nėra (parts – tik informacijai: kas iš grafiko įtraukta)
    return { base: cp(est.total), adds: [], addSum: 0, parts: adds, partsSum: addSum, total: cp(est.total), p50: M ? cp(M.mc.p50.cost) : null, p90: M ? cp(M.mc.p90.cost) : null, n: M ? M.mc.n : 0, unc, sim: !!M, system: M ? M.ctx.system : null, lines: xl.length };
  }

  const sign = (v) => (v < 0 ? '− ' : '+ ') + E(Math.abs(v));
  /** „Sąmata be priedų 180 689 € + priedai pagal grafiką 5 842 € = 186 531 €“ (rodomos sumos suapvalintos, skaičiuojama pilnu tikslumu) */
  const eqText = (S) => (S.adds.length
    ? t('Sąmata be priedų {a} {s} priedai pagal grafiką {b} = {c}', { a: E(S.base), s: S.addSum < 0 ? '−' : '+', b: E(Math.abs(S.addSum)), c: E(S.total) })
    : t('Sąmata {a}', { a: E(S.total) }));
  /** „Su rizikomis (500 scenarijų): P50 188 639 €, P90 194 989 €“ */
  const rangeText = (S) => (S.p50 == null ? '' : t('Su rizikomis ({n} scenarijų): P50 {a}, P90 {b}', { n: S.n, a: E(S.p50), b: E(S.p90) }));
  /** GRK-06 intervalas (rezervo nėra – savininko sprendimas 2026-12-20). */
  const uncText = (S) => (!S.unc ? '' : t('Nepatikrintos kainos: {lo}…+{hi} % nuo sumos', { lo: String(S.unc.loPct).replace('-', '−'), hi: S.unc.hiPct })
    + (S.unc.missing && S.unc.missing.length ? '. ' + t('Trūksta kainų: {n} eil. (įtraukta 0 €)', { n: S.unc.missing.length }) : ''));
  const addLines = (S) => S.adds.map((a) => sign(a.amount) + ' ' + a.name);

  /** Skydelio blokas (sąmata, „Statybos“): tarpinė suma, priedai pagal grafiką, sąmatos suma, P50 / P90. */
  function html(S, o = {}) {
    // sumos neskaidomos per eilutes: tarpai skaičiuose ir prieš € – nelaužiami
    const nb = (x) => esc(x).replace(/(\d) (?=\d{3}(?!\d))/g, '$1&nbsp;').replace(/ €/g, '&nbsp;€');
    const row = (cls, a, b) => `<div class="${cls}"><span>${esc(a)}</span><b>${nb(b)}</b></div>`;
    let h = `<div class="price1${o.cls ? ' ' + o.cls : ''}" data-base="${S.base}" data-total="${S.total}"${S.p50 != null ? ` data-p50="${S.p50}" data-p90="${S.p90}"` : ''}>`;
    if (o.title) h += `<p class="pr-h">${esc(o.title)}</p>`;
    h += `<p class="pr-eq">${nb(eqText(S))}</p><div class="pr-l">`;
    if (S.adds.length) h += row('pr-b', t('Tarpinė suma (sąmata be priedų)'), E(S.base));
    S.adds.forEach((a) => { h += row('pr-a', (a.amount < 0 ? '− ' : '+ ') + a.name, E(Math.abs(a.amount))); });
    // kritiko radinys (a): kai kaina jau rodoma dideliu skaičiumi (app.js „Namo kaina“) – o.total === false praleidžia pasikartojančią „Iš viso“ eilutę
    if (o.total !== false) h += row('pr-t', t('Iš viso (statybos kaina)'), E(S.total));
    h += '</div>';
    h += `<p class="mu pr-m builder-only">${esc(t('Kainos ir trukmės – rinka +10 %: statybose niekada nespėjama ir netelpama į kainą, todėl atskiro rezervo nėra.'))}</p>`;
    if (S.p50 != null) h += `<p class="mu pr-r builder-only">${nb(rangeText(S))}. ${esc(t('P50 – pusė scenarijų kainuoja mažiau, P90 – 9 iš 10.'))}</p>`;
    if (S.unc && o.unc !== false) h += `<p class="mu pr-u builder-only">${nb(uncText(S))}.</p>`;
    return h + '</div>';
  }

  /** XLSX „Santrauka“ eilutės: [pavadinimas, suma]. */
  function xlsxRows(S) {
    const R = [[t('Tarpinė suma (sąmata be priedų), €'), S.base]];
    S.adds.forEach((a) => R.push([(a.amount < 0 ? '− ' : '+ ') + a.name + ', €', a.amount]));
    R.push([t('Iš viso (statybos kaina), €'), S.total]);
    if (S.p50 != null) { R.push([t('Su rizikomis P50, €'), S.p50]); R.push([t('Su rizikomis P90, €'), S.p90]); }
    return R;
  }

  // ARCHITEKTURA-v2: N.Core.Price; N.Price – tas pats objektas senam UI ir dokumentų kodui
  N.Price = N.Core.Price = { summary, eqText, rangeText, uncText, addLines, html, xlsxRows, optsKey, extrasLines, scheduleOf, startOf, argsOf };
  N.Core.priceSummary = summary;
  N.Core.extrasLines = extrasLines;
})();

/* ---------- Namo kaina per 30 metų (TCO), K 2026-12-21 ----------
   N.Tco(p, { metai: 30, escalation: { el, gas, pellet, water, maint } (realus metinis augimas, numatytasis 0), household (kWh/m.), start }) → metai po metų.
   Sudėtis: statyba (sąmata, 0 metai) + šildymas ir karštas vanduo (N.Norms.energy(p).costYear: energinė klasė, šilumos šaltinis, rekuperacija; kuro kainos – N.FUELS pagal
   data/informatoriai/eksploatacija.csv) + buitinė elektra su saulės elektrine (pertekliaus pardavimas) + vanduo ir nuotekos + priežiūros ciklai ir įrangos keitimas (N.TCO_DATA –
   data/orders/tco.json; kiekviena eilutė su šaltiniu arba „patikrinta: ne“). KAINOS BE INFLIACIJOS: 2026-12 pastoviosios kainos, nediskontuotos – tai palyginimo įrankis, ne prognozė.
   Grąžina { years: [{ y, invest, heat, elec, pvSale, water, maint, replace, total, cum }], total, invest, running, perYear, parts, events, assumptions, unverified, note, sources }.
   N.Tco.compare(p, o) – šilumos šaltinių ir rekuperacijos variantai (investicija, metinės sąnaudos, 30 m. suma). */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  function tco(p, o) {
    o = o || {};
    const D = N.TCO_DATA || {}, Y = Math.max(1, Math.min(60, Math.round(o.metai || 30))), esc = o.escalation || {};
    const est = N.estimate(p, { extras: true }), En = N.Norms.energy(p), U = Object.assign({ water: 'city', sewer: 'city', solar: 0, heat: 'INZ-02', recup: true }, p.utilities || {});
    const H = N.HEATING && N.HEATING[En.heat] || {}, fk = H.fuel || 'el', F = N.FUELS || { el: { price: 0.28 } };
    const fuelCost0 = fk === 'el' ? 0 : (En.fuel || 0) * ((F[fk] || {}).price || 0);
    const grow = (k, y) => Math.pow(1 + (+esc[k] || 0), y), E = D.energy || {}, pEl = F.el.price, fee = 0.6 * 0.065, pExp = (E.pvExport || {}).price || 0.09;
    const hh = o.household != null ? o.household : (D.household || {}).kwh || 3500, degr = (D.pv || {}).degradation || 0.005;
    const persons = Math.max(2, Math.round((En.Qdhw || 1600) / 800)), W = D.water || {};
    const tariff = U.water === 'well' ? 0 : (W.tariff || 2.9) * (U.sewer === 'local' ? 0.44 : 1), m3 = persons * (W.litresPerPersonDay || 100) * 365 / 1000;
    // kiekiai priežiūrai iš sąmatos eilučių
    const qty = (codes) => est.lines.filter((l) => codes.some((c) => l.id === c || l.id.indexOf(c + '-') === 0)).reduce((a, l) => a + (l.qty || 0), 0);
    const lineT = (codes) => est.lines.filter((l) => codes.some((c) => l.id === c || l.id.indexOf(c + '-') === 0)).reduce((a, l) => a + (l.t || 0), 0);
    const nWin = (p.openings || []).filter((x) => x.kind === 'window').length;
    const events = [], unverified = [], pvT = lineT(['NAM-SAE-02', 'ELE-06']);
    (D.maintenance || []).forEach((m) => {
      let n = 1;
      if (m.heat) { if (m.heat.indexOf(En.heat) < 0) return; } else if (m.cond === 'recup') { if (!U.recup) return; } else if (m.cond === 'septic') { if (U.sewer !== 'local') return; } else if (m.codes) { n = qty(m.codes); if (!(n > 0.5)) return; } else if (m.per === 'window') { n = nWin; if (!n) return; }
      const c = m.cost * n; for (let y = m.every; y <= Y; y += m.every) events.push({ y, id: m.id, name: m.name, amount: c, kind: 'maint', n: Math.round(n * 10) / 10, unit: m.unit, verified: m.verified });
      if (m.verified === 'ne' || !m.source) unverified.push({ id: m.id, name: m.name, what: 'kaina ir / ar periodas' });
    });
    (D.replacement || []).forEach((r) => {
      if (r.id === 'heat-source') { const life = r.life[En.heat], c = lineT([En.heat]); if (life && c > 0) for (let y = life; y <= Y; y += life) events.push({ y, id: r.id, name: r.name + ' (' + (H.short || En.heat) + ')', amount: c, kind: 'replace', verified: r.verified }); }
      else if (r.id === 'recuperator') { const c = lineT(r.codes); if (U.recup && c > 0) for (let y = r.life; y <= Y; y += r.life) events.push({ y, id: r.id, name: r.name, amount: c, kind: 'replace', verified: r.verified }); }
      else if (r.id === 'pv-inverter') { if (pvT > 0) for (let y = r.life; y <= Y; y += r.life) events.push({ y, id: r.id, name: r.name, amount: pvT * r.share, kind: 'replace', verified: r.verified }); }
      if (r.verified === 'ne') unverified.push({ id: r.id, name: r.name, what: 'tarnavimo trukmė' });
    });
    const years = [{ y: 0, invest: est.total, heat: 0, elec: 0, pvSale: 0, water: 0, maint: 0, replace: 0, total: est.total, cum: est.total }];
    let cum = est.total; const parts = { invest: est.total, heat: 0, elec: 0, pvSale: 0, water: 0, maint: 0, replace: 0 };
    for (let y = 1; y <= Y; y++) {
      const pvY = (En.pv || 0) * Math.pow(1 - degr, y - 1), pvUsed = Math.min(pvY, En.elec || 0);
      // šildymas ir karštas vanduo: Norms costYear (el. dalis perskaičiuojama pagal saulės elektrinės nusidėvėjimą)
      const elecHeat = Math.max(0, ((En.elec || 0) - pvUsed) * pEl + pvUsed * fee);
      const heat = elecHeat * grow('el', y) + (fk === 'el' ? 0 : fuelCost0 * grow(fk, y)), R = Math.max(0, pvY - pvUsed), off = Math.min(hh, R), sur = Math.max(0, R - hh);
      const elec = ((hh - off) * pEl + off * fee) * grow('el', y), pvSale = -sur * pExp * grow('el', y), water = m3 * tariff * grow('water', y);
      const ev = events.filter((e) => e.y === y), maint = ev.filter((e) => e.kind === 'maint').reduce((a, e) => a + e.amount, 0) * grow('maint', y), replace = ev.filter((e) => e.kind === 'replace').reduce((a, e) => a + e.amount, 0);
      const total = heat + elec + pvSale + water + maint + replace; cum += total;
      years.push({ y, invest: 0, heat, elec, pvSale, water, maint, replace, total, cum });
      parts.heat += heat; parts.elec += elec; parts.pvSale += pvSale; parts.water += water; parts.maint += maint; parts.replace += replace;
    }
    const fuelTxt = fk === 'el' ? '' : t(fk === 'gas' ? 'dujos' : 'granulės') + ' ' + (F[fk] || {}).price + ' €/kWh, ';
    const running = cum - est.total, assumptions = [
      t('Statyba: sąmata {a} € (0 metai, dabartinis kainų lygis).', { a: Math.round(est.total) }),
      t('Šildymas ir karštas vanduo: energinė klasė {c}, {h}, {v}; kuro kainos – elektra {e} €/kWh, {f}ENA / VERT (eksploatacija.csv, 2026-01).', { c: En.cls, h: t(H.short || En.heat), v: t(U.recup ? 'rekuperacija' : 'natūrali ventiliacija'), e: pEl, f: fuelTxt }),
      t('Buitinė elektra {h} kWh/m. (patikrinta: ne); saulės elektrinė {s} kWp: gamyba {g} kWh/m. (−{d} %/m.), perteklius superkamas po {x} €/kWh (patikrinta: ne).', { h: hh, s: U.solar || 0, g: Math.round(En.pv || 0), d: degr * 100, x: pExp }),
      t('Vanduo: {n} asm. × {l} l/d. = {m} m³/m. × {c} €/m³ (VERT tarifai 2,04–3,78; patikrinta: dalinai).', { n: persons, l: W.litresPerPersonDay || 100, m: Math.round(m3), c: Math.round(tariff * 100) / 100 }),
      t(D.note || 'Kainos be infliacijos.')];
    events.forEach((e) => { e.name = t(e.name); });
    return { years, total: cum, invest: est.total, running, perYear: running / Y, parts, events: events.sort((a, b) => a.y - b.y), assumptions, unverified, note: t(D.note || 'Kainos be infliacijos.'), metai: Y, cls: En.cls, heat: En.heat, sources: { energy: D.energy, household: D.household, water: D.water, maintenance: D.maintenance, replacement: D.replacement } };
  }
  /** Variantų palyginimas: šilumos šaltiniai ir rekuperacija (dabartinis projektas su tik šiuo pakeitimu). */
  tco.compare = function (p, o) {
    const one = (u) => { const q = clone(p); q.utilities = Object.assign({}, q.utilities, u); q._rev = (q._rev || 0) + 1; return tco(q, o); }, base = one({}), rows = [];
    Object.keys(N.HEATING || {}).forEach((id) => { const r = one({ heat: id }); rows.push({ kind: 'heat', id, name: N.HEATING[id].name, invest: r.invest, annual: r.perYear, total: r.total, dTotal: r.total - base.total, cls: r.cls }); });
    [[true, 'Rekuperacija (šilumos grąžinimas)'], [false, 'Natūrali ventiliacija']].forEach(([v, name]) => { const r = one({ recup: v }); rows.push({ kind: 'vent', id: v ? 'recup' : 'natural', name, invest: r.invest, annual: r.perYear, total: r.total, dTotal: r.total - base.total, cls: r.cls }); });
    return { base, rows };
  };
  N.Tco = tco;
  N.Core = N.Core || {}; N.Core.tco = tco;
})();
