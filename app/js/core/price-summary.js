/* T33. Vienas kainos šaltinis (agentas S2). Failas: app/js/core/price-summary.js (kraunamas prieš model.js; viską skaito kvietimo metu).
   Bazinė kaina = sąmatos suma (N.estimate). Priedai – aiškiai pavadinti ir su suma, iš to paties statybų grafiko kaip „Statybos“ skiltis
   (N.Schedule, 2 modelis, be netikėtumų): darbai, kurių nėra sąmatoje, pasirinktos rizikų mažinimo priemonės, žiemos priemonės,
   laikinas šildymas, medžiagų brangimas statybų metu. Bazinė kaina + priedai = statybos kaina (tiek sumokama statybų žaidime be netikėtumų).
   P50 / P90 – Monte Karlo (500 scenarijų su rizikomis R1–R12) kainos; jos į statybos kainą neįskaičiuotos, rodomos kaip intervalas.
   Rezervas dėl nepatikrintų kainų (GRK-06, N.PriceUnc) – atskirai, į kainą neįskaičiuotas.
   API: N.Price.summary(p, {cp}) → {base, adds: [{key, name, amount}], addSum, total, p50, p90, n, unc, sim}
        (cp – kainos perskaičiavimas, pvz. statybininko kaina užsakovui; kiekviena suma apvalinama iki euro, base + Σ adds = total tiksliai);
        N.Price.eqText(S), rangeText(S), uncText(S), addLines(S), html(S, o), xlsxRows(S).
   Visi rodiniai (sąmatos ir „Statybos“ skydeliai, kliento PDF, pilnas PDF, XLSX, statybininko pasiūlymas) ima skaičius iš čia. */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const E = (v) => N.fmtMoney(v);
  const memo = new WeakMap();

  // tas pats grafikas kaip „Statybos“ skiltyje: projekto pradžios mėnuo ir pasirinktos priemonės (A.simOpts)
  function model(p, est) {
    const A = N.App, S = N.Schedule;
    if (!(S && S.prepare && N.SCHEDULE_DATA)) return null;
    try {
      if (A && A.p === p && A.simModel && A.simStartDate) return A.simModel(A.simStartDate());
      const o = A && A.p && A.simOpts ? A.simOpts() : { mit: {}, screedCm: null };
      const start = A && A.simStartDate ? A.simStartDate() : new Date(new Date().setHours(0, 0, 0, 0)).getTime();
      const key = [p._rev || 0, Math.round(est.total), N.PRICES_REV || 0, start, JSON.stringify(o.mit), o.screedCm, (o.order || []).join(',')].join('|');
      const c = memo.get(p);
      if (c && c.key === key) return c.M;
      const ctx = S.prepare(p, est, { mit: o.mit, screedCm: o.screedCm == null ? undefined : o.screedCm, order: o.order || undefined });
      const plan = S.simulate(p, est, start, { ctx, events: false });
      const mc = S.monteCarlo(ctx, start, 500, 1 + (Math.floor(start / 864e5) % 9973));
      const M = { ctx, plan, mc };
      memo.set(p, { key, M });
      return M;
    } catch (e) { console.warn('N.Price', e); return null; }
  }

  // priedai (nesuapvalinti) – iš etapų kainų sudėties (schedule.js prepare/run)
  function rawAdds(M, est) {
    const ctx = M.ctx, x = M.plan.detail, D = ctx.D, out = [];
    const add = (key, name, raw) => { if (Math.abs(raw) >= 0.005) out.push({ key, name, raw }); };
    const geoOut = ctx.mit.geology ? 0 : ctx.geologyCost || 0;
    const nie = ctx.stages.filter((s) => s.notInEst);
    add('notInEst', t('Darbai, kurių nėra sąmatoje: {s}', { s: nie.map((s) => t(s.name)).join(', ') }), nie.reduce((a, s) => a + s.mapped, 0));
    if (geoOut) add('geology', t('Geologiniai tyrimai neužsakyti (išbraukta iš sąmatos)'), -geoOut);
    const mappedIn = ctx.stages.filter((s) => !s.notInEst).reduce((a, s) => a + s.mapped, 0);
    add('other', t('Kiti grafiko pokyčiai'), mappedIn - (est.total - geoOut));
    const mitAdd = ctx.mitAdd || {};
    D.mitigations.forEach((m) => { if (mitAdd[m.id]) add('mit:' + m.id, t('Priemonė: {m}', { m: t(m.name_i18n_key) }), mitAdd[m.id]); });
    const extra = x.stages.reduce((a, s) => a + s.extra, 0);
    add('winter', t('Žiemos priemonės'), x.winterCost || 0);
    add('heat', t('Laikinas šildymas'), x.heatCost || 0);
    add('drift', t('Medžiagų brangimas statybų metu'), extra - (x.winterCost || 0) - (x.heatCost || 0));
    return out;
  }

  /** Viena kaina. p – projektas; o.cp – kainos perskaičiavimas (pvz. N.Pro.client), taikomas kiekvienai sumai. */
  function summary(p, o = {}) {
    const A = N.App;
    const est = o.est || (A && A.p === p && A.est ? A.est() : N.estimate(p));
    const cp = typeof o.cp === 'function' ? o.cp : (v) => v;
    const M = model(p, est);
    const base = Math.round(cp(est.total));
    let adds = [], total = base, p50 = null, p90 = null, n = 0;
    if (M) {
      const raw = rawAdds(M, est);
      adds = raw.map((a) => ({ key: a.key, name: a.name, amount: Math.round(cp(a.raw)), raw: a.raw }));
      // statybos kaina = etapų kainų suma (tiek mokama statybų žaidime be netikėtumų); apvalinimo likutis – didžiausiam priedui
      const stagesSum = M.plan.stages.reduce((a, s) => a + s.cost, 0);
      total = o.cp ? Math.round(cp(stagesSum)) : stagesSum;
      const d = total - base - adds.reduce((a, x) => a + x.amount, 0);
      if (d) {
        if (adds.length) adds.reduce((b, x) => (Math.abs(x.raw) > Math.abs(b.raw) ? x : b), adds[0]).amount += d;
        else adds.push({ key: 'round', name: t('Apvalinimas'), amount: d, raw: d });
      }
      adds = adds.filter((x) => x.amount !== 0);
      p50 = Math.round(cp(M.mc.p50.cost)); p90 = Math.round(cp(M.mc.p90.cost)); n = M.mc.n;
    }
    let unc = null;
    if (N.PriceUnc) {
      const U = N.PriceUnc.summary(est);
      unc = { reservePct: Math.round(U.reserve * 100), reserve: Math.round(cp(U.reserveSum)), lo: Math.round(cp(U.lo)), hi: Math.round(cp(U.hi)),
        missing: (U.missing || []).map((l) => ({ id: l.id, name: l.name, qty: l.qty, unit: l.unit })), loPct: est.total ? Math.round((U.lo / est.total - 1) * 100) : 0, hiPct: est.total ? Math.round((U.hi / est.total - 1) * 100) : 0, checkedPct: Math.round(U.checkedShare * 100) };
    }
    const addSum = adds.reduce((a, x) => a + x.amount, 0);
    return { base, adds: adds.map(({ key, name, amount }) => ({ key, name, amount })), addSum, total: base + addSum, p50, p90, n, unc, sim: !!M, system: M ? M.ctx.system : null };
  }

  const sign = (v) => (v < 0 ? '− ' : '+ ') + E(Math.abs(v));
  /** „Bazinė kaina 180 689 € + priedai 5 841 € = 186 530 €“ */
  const eqText = (S) => (S.adds.length
    ? t('Bazinė kaina {a} {s} priedai {b} = {c}', { a: E(S.base), s: S.addSum < 0 ? '−' : '+', b: E(Math.abs(S.addSum)), c: E(S.total) })
    : t('Bazinė kaina {a} (priedų nėra)', { a: E(S.base) }));
  /** „Su rizikomis (500 scenarijų): P50 188 639 €, P90 194 989 €“ */
  const rangeText = (S) => (S.p50 == null ? '' : t('Su rizikomis ({n} scenarijų): P50 {a}, P90 {b}', { n: S.n, a: E(S.p50), b: E(S.p90) }));
  /** GRK-06 rezervas – atskirai, į kainą neįskaičiuotas. */
  const uncText = (S) => (!S.unc ? '' : t('Nepatikrintos kainos: {lo}…+{hi} % nuo bazinės kainos; siūlomas rezervas {r} % ({v}) – į kainą neįskaičiuotas', { lo: String(S.unc.loPct).replace('-', '−'), hi: S.unc.hiPct, r: S.unc.reservePct, v: E(S.unc.reserve) })
    + (S.unc.missing && S.unc.missing.length ? '. ' + t('Trūksta kainų: {n} eil. (įtraukta 0 €)', { n: S.unc.missing.length }) : ''));
  const addLines = (S) => S.adds.map((a) => sign(a.amount) + ' ' + a.name);

  /** Skydelio blokas (sąmata, „Statybos“): bazinė kaina, priedai, statybos kaina, P50 / P90, rezervas. */
  function html(S, o = {}) {
    // sumos neskaidomos per eilutes: tarpai skaičiuose ir prieš € – nelaužiami
    const nb = (x) => esc(x).replace(/(\d) (?=\d{3}(?!\d))/g, '$1&nbsp;').replace(/ €/g, '&nbsp;€');
    const row = (cls, a, b) => `<div class="${cls}"><span>${esc(a)}</span><b>${nb(b)}</b></div>`;
    let h = `<div class="price1${o.cls ? ' ' + o.cls : ''}" data-base="${S.base}" data-total="${S.total}"${S.p50 != null ? ` data-p50="${S.p50}" data-p90="${S.p90}"` : ''}>`;
    if (o.title) h += `<p class="pr-h">${esc(o.title)}</p>`;
    h += `<p class="pr-eq">${nb(eqText(S))}</p><div class="pr-l">`;
    h += row('pr-b', t('Bazinė kaina (sąmata)'), E(S.base));
    S.adds.forEach((a) => { h += row('pr-a', (a.amount < 0 ? '− ' : '+ ') + a.name, E(Math.abs(a.amount))); });
    h += row('pr-t', t('Statybos kaina'), E(S.total)) + '</div>';
    if (S.p50 != null) h += `<p class="mu pr-r">${nb(rangeText(S))}. ${esc(t('P50 – pusė scenarijų kainuoja mažiau, P90 – 9 iš 10.'))}</p>`;
    if (S.unc && o.unc !== false) h += `<p class="mu pr-u">${nb(uncText(S))}.</p>`;
    return h + '</div>';
  }

  /** XLSX „Santrauka“ eilutės: [pavadinimas, suma]. */
  function xlsxRows(S) {
    const R = [[t('Bazinė kaina (sąmata), €'), S.base]];
    S.adds.forEach((a) => R.push([(a.amount < 0 ? '− ' : '+ ') + a.name + ', €', a.amount]));
    R.push([t('Statybos kaina (bazinė + priedai), €'), S.total]);
    if (S.p50 != null) { R.push([t('Su rizikomis P50, €'), S.p50]); R.push([t('Su rizikomis P90, €'), S.p90]); }
    if (S.unc) R.push([t('Siūlomas rezervas dėl nepatikrintų kainų ({r} %), € – neįskaičiuotas', { r: S.unc.reservePct }), S.unc.reserve]);
    return R;
  }

  // ARCHITEKTURA-v2: kainos santrauka – core sluoksnyje (N.Core.priceSummary); N.Price – tas pats objektas UI ir dokumentų kodui
  N.Core = N.Core || {};
  N.Price = N.Core.Price = { summary, eqText, rangeText, uncText, addLines, html, xlsxRows };
  N.Core.priceSummary = summary;
})();
