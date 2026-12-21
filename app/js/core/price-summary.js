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
