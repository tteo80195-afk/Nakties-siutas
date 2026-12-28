/* Namo konfigūratorius — „Statybos“ skiltis su 2 modeliu (N.Schedule.simulate / monteCarlo):
   karkasinio arba mūrinio namo etapai, sezoninės taisyklės, rizikų mažinimo priemonės, P50/P90.
   app.js nekeičiamas: šis failas apgaubia N.App metodus (panelBuild, simStart, simInfo, tick,
   simEvents_, simPatch, applyStage). Senos (1 modelio) išsaugotos simuliacijos veikia kaip anksčiau. */
(function () {
  const N = (window.N = window.N || {});
  const A = N.App;
  const S = N.Schedule;
  if (!A || !S || !S.prepare) return;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => (N.esc ? N.esc(String(s)) : String(s));
  const T = (v) => N.fmtMoney(v); // 2026-12-21 (savininkas): tererių nebėra – „Biudžeto režimas“ eurais (žr. A.budgetState)
  const Eu = (v) => N.fmtMoney(v); // kainos ir prognozės – eurais (savininko sprendimas 2026-12-14)
  const fmtD = (d) => new Date(d).toLocaleDateString(N.LOCALE, { year: 'numeric', month: 'long', day: 'numeric' });
  const fmtM = (d) => { const x = new Date(d); return `${x.getFullYear()} ${S.MONTHS[x.getMonth()]} ${x.getDate()} d.`; };
  /* ---------- Versija: paprasta / statybininkams (K → P, žr. docs/komanda/kainos.md) ----------
     Paprasta versija rodo vieną kainą ir vieną terminą (P50); rizikos, P90, intervalai ir priemonių sąrašas – tik statybininkui.
     Versijos laukas (P, E1.3): p.ui.version = 'simple' | 'builder'. Kol jo nėra – kaip iki šiol (statybininko vaizdas). */
  const isBuilder = (p) => { if (N.UIStart && N.UIStart.version) return N.UIStart.version(p) === 'builder'; const v = p && p.ui && p.ui.version; return v !== 'simple'; };
  N.Sim = N.Sim || {};
  N.Sim.isBuilder = isBuilder;
  const orig = {};
  ['panelBuild', 'simStart', 'simInfo', 'tick', 'simEvents_', 'simPatch', 'applyStage'].forEach((k) => { orig[k] = A[k]; });
  const on = () => !!(N.SCHEDULE_DATA && S.prepare);
  const isM2 = (sim) => !!(sim && sim.model === 2);
  // prielaidos žymė: duomenyse ir kode – „TODO-patikrinti“, sąsajoje – draugiškas tekstas su šaltinio pastaba
  const cleanNote = (x) => String(x || '').replace(/\s*[–-]?\s*TODO(-patikrinti)?/g, '').replace(/\(\s*\)/g, '').replace(/\s+([;,.)])/g, '$1').trim();
  const noteOf = (src, srcNote) => [cleanNote(srcNote), S.isTodo(src) ? '' : cleanNote(src)].filter(Boolean).join('; ');
  const PRL = (note) => `<span class="prl" title="${esc(t('Prielaida – tikslinama.') + (note ? ' ' + note : ''))}">${esc(t('prielaida – tikslinama'))}</span>`;
  const FIELD = { durationWorkdays: 'trukmė', paymentShare: 'mokėjimo dalis', waitAfterDays: 'laukimas po etapo', seasonRule: 'sezono taisyklė' };
  const fieldsNote = (a) => t('Dar be patikimo šaltinio:') + ' ' + a.map((f) => t(FIELD[f] || f)).join(', ') + '.';

  /* ---------- Nustatymai – PROJEKTO DUOMENYS p.schedule (B7, core/price-summary.js scheduleOf / startOf) ----------
     {start: 'YYYY-MM-DD' | null, mit, screedCm, order} saugomi su projektu; sąmata (priedai pagal grafiką), PDF, Excel ir simuliacija
     skaito tą patį. Pradžios mygtukai („Dabar“, mėnesiai) rašo p.schedule.start; sąmata pati Date.now() neskaito. */
  A.simOpts = function () {
    if (!this.p) return { mit: {}, screedCm: null, order: null };
    if (!this.p.schedule || typeof this.p.schedule !== 'object') this.p.schedule = { start: null, mit: {}, screedCm: null, order: null };
    const o = this.p.schedule;
    if (!o.mit || typeof o.mit !== 'object') o.mit = {};
    if (o.screedCm === undefined) o.screedCm = null;
    if (o.order === undefined) o.order = null;
    // 2026-12-21 (kritika 3): pradžia nepasirinkta – „Dabar“ = šiandiena (vietinė data), ne grafiko duomenų data; sąmata ir grafikas skaito tą pačią p.schedule.start
    if (!o.start) o.start = iso(new Date());
    return o;
  };
  /** Didelis „▶ Statyti“ mygtukas (P gali įdėti ir kitur: A.simBuildBtn() – tas pats data-act="simstart"). */
  A.simBuildBtn = function (cls) {
    return `<div class="row simbig"><button class="btn acc w big" data-act="simstart" aria-label="${esc(t('Statyti namą: paleisti statybų simuliaciją'))}">▶ ${esc(t('Statyti'))}</button></div>`;
  };
  A.simOptsSave = function () { this.simOpts(); if (this.save) this.save(); };
  A.simStartDate = function () { return N.Core.Price.startOf(this.p); };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // pradžios mygtukų indeksas (0 – „Dabar“, 1–8 – mėnesio pirma diena): skaičiuojamas iš p.schedule.start; rašant – nustatoma pradžia
  Object.defineProperty(A, 'simMon', {
    configurable: true,
    get() { const s = new Date(N.Core.Price.startOf(this.p)), now = new Date(); const k = (s.getFullYear() - now.getFullYear()) * 12 + s.getMonth() - now.getMonth(); return k >= 0 && k <= 8 ? k : -1; },
    set(k) {
      if (!this.p) return;
      const now = new Date();
      this.simOpts().start = iso(+k ? new Date(now.getFullYear(), now.getMonth() + +k, 1) : now);
      this.simOptsSave();
    },
  });
  const optArgs = (o) => ({ mit: o.mit, screedCm: o.screedCm == null ? undefined : o.screedCm, order: o.order || undefined });

  // grafikas ir Monte Karlo pagal projektą, pradžią ir nustatymus (talpykla – kad perpiešiant nekartotume)
  A.simModel = function (start) {
    const e = this.est();
    const o = this.simOpts();
    const key = [this.p.id, this.p._rev || 0, Math.round(e.total), N.PRICES_REV || 0, start, JSON.stringify(o.mit), o.screedCm, (o.order || []).join(',')].join('|');
    if (this._simModel && this._simModel.key === key) return this._simModel;
    const ctx = S.prepare(this.p, e, optArgs(o));
    const plan = S.simulate(this.p, e, start, { ctx, events: false });
    const mc = S.monteCarlo(ctx, start, 500, 1 + (Math.floor(start / 864e5) % 9973));
    this._simModel = { key, ctx, plan, mc };
    return this._simModel;
  };

  /* ---------- Vienas trukmės šaltinis: Monte Karlo P50 / P90 ----------
     Sąmatos skydelis, PDF viršeliai (pdf-client.js, export.js), Excel ir „Statybos“ skydelis rodo tą pačią reikšmę:
     N.buildForecast(p, est) – projekto pradžios mėnuo ir pasirinktos priemonės (A.simOpts). */
  function forecastOf(M) {
    const st = M.plan.startDate, mc = M.mc;
    const mon = (d) => (d - st) / 864e5 / 30.44;
    return { start: st, p50: mc.p50, p90: mc.p90, wd50: mc.p50.wd, wd90: mc.p90.wd, m50: mon(mc.p50.date), m90: mon(mc.p90.date), cost50: mc.p50.cost, cost90: mc.p90.cost, system: M.ctx.system };
  }
  A.simForecast = function () { this.simOpts(); return forecastOf(this.simModel(this.simStartDate())); };
  N.buildForecast = (p, est) => {
    try {
      if (!on()) return null;
      if (A.p && (!p || p === A.p)) return A.simForecast();
      // kitas projektas (pvz. variantas): jo paties p.schedule (B7)
      const start = N.Core.Price.startOf(p);
      est = est || N.estimate(p);
      const ctx = S.prepare(p, est, N.Core.Price.argsOf(p));
      const plan = S.simulate(p, est, start, { ctx, events: false });
      return forecastOf({ plan, ctx, mc: S.monteCarlo(ctx, start, 500, 1 + (Math.floor(start / 864e5) % 9973)) });
    } catch (e) { console.warn(e); return null; }
  };
  // N.fmtMonths – estimate.js (T41: viena apvalinimo taisyklė, 1 skaitmuo po kablelio)
  /** „≈ 12,4 mėn.“ ir pilnas „≈ 12,4 mėn. (P50), iki 13,5 mėn. (P90)“ */
  N.durText = (f, full) => (full ? t('≈ {a} mėn. (P50), iki {b} mėn. (P90)', { a: N.fmtMonths(f.m50), b: N.fmtMonths(f.m90) }) : t('≈ {a} mėn.', { a: N.fmtMonths(f.m50) }));
  /** Sąmatos skydelio KPI langelis (app.js panelCost). */
  N.durationKPI = (app) => {
    const f = N.buildForecast(app.p);
    if (!f) return null;
    if (!isBuilder(app.p)) return `<div class="kpi-dur" title="${esc(t('Tikėtina statybos trukmė: pusė scenarijų baigiasi anksčiau. Pradžia {d}.', { d: fmtD(f.start) }))}"><b>${N.durText(f)}</b><span>${t('statybos trukmė')}</span></div>`;
    return `<div class="kpi-dur" title="${esc(t('Tikimybinė prognozė (500 scenarijų): pradžia {d}; P50 – pusė scenarijų baigiasi anksčiau, P90 – 9 iš 10.', { d: fmtD(f.start) }))}"><b>${N.durText(f)}</b><span>${t('statybos trukmė (P50), P90 – {b} mėn.', { b: N.fmtMonths(f.m90) })}</span></div>`;
  };

  /* ---------- Skydelis ---------- */
  A.panelBuild = function () {
    const sim = this.p.sim;
    if (!on() || (sim && sim.status !== 'idle' && !isM2(sim))) return orig.panelBuild.call(this);
    const h = !sim || sim.status === 'idle' ? idlePanel(this) : runPanel(this);
    return h + (isBuilder(this.p) && N.Builder ? N.Builder.html(this) : ''); // statybininko kiekiai ir darbai – tik statybininko versijoje
  };

  /** Mėnesių lentelė: mėnuo, išlaidos, kaupiamoji suma (išskleidžiama). */
  /** E11: dabartinė fazė (etapas · fazė) – iš N.Schedule.animPlan; planas talpinamas pagal sim.stages. */
  function animOf(app, sim) {
    if (app._animFor !== sim.stages) { app._animFor = sim.stages; app._animPlan = S.animPlan(sim); }
    return app._animPlan;
  }
  function phaseNow(app, sim) {
    if (sim.status === 'done') return '';
    const pl = animOf(app, sim).filter((s) => sim.day >= s.t0 && sim.day < s.t1);
    if (!pl.length) return '';
    return pl.map((s) => { const ph = (s.phases || []).find((f) => sim.day >= f.t0 && sim.day < f.t1); return t(s.name) + (ph ? ' – ' + t(ph.label) : ''); }).join(' · ');
  }
  function monthTable(cf) {
    if (!cf.months || !cf.months.length) return '';
    return `<details class="simd cashd"><summary>${t('Išlaidos pagal mėnesius – lentelė')}</summary><div class="lines">${cf.months.map((m) => `<div><span>${m.year} ${esc(m.label)}</span><b>${Eu(m.cost)}</b><small>${t('iš viso')} ${Eu(m.cum)}</small></div>`).join('')}</div></details>`;
  }

  function mitPrice(m, ctx, plan) {
    const pr = m.price || {};
    const v = ctx.mitCost[m.id];
    if (pr.kind === 'pctStageWhenUsed') return `+${pr.min}–${pr.max} % ${t('etapo kainos')}` + (plan.winterCost ? ` (${t('šiame grafike')} ${Eu(plan.winterCost)})` : '');
    if (pr.kind === 'perHeatDayM2') return `${Eu(v)}/${t('d.')}` + (plan.heatDays ? ` (${t('šiame grafike')} ${plan.heatDays} ${t('d.')} – ${Eu(plan.heatCost)})` : '');
    if (pr.kind === 'estimateLine') return `${t('sąmatoje')} ${Eu(v)}`;
    return (v > 0 ? '+' : '') + Eu(v || 0);
  }
  const mitTodo = (m) => S.isTodo(m.source);

  /* Savininko sprendimas 2026-12-20: laikinas šildymas lieka pagal grafiką, bet vartotojas mato, kad pradėjus statybas pavasarį šios išlaidos išnyksta:
     lyginama ta pati sąmata ir tas pats grafikas su pradžia kovo–gegužės 1 d. (artimiausi 9 mėn. – tie patys mygtukai). */
  /** „2027 m. sausis“ (kritiko radinys 8: ne „saus. 27“) – pagal kalbą. */
  const monthLab = (d) => d.toLocaleDateString(N.LOCALE, { year: 'numeric', month: 'long' });
  function springNote(app, M, start) {
    try {
      const e = app.est(), sOf = (st) => { const pl = S.simulate(app.p, e, st, { ctx: M.ctx, events: false }); return { v: (pl.heatCost || 0) + (pl.winterCost || 0), pl }; };
      const cur = sOf(start);
      if (!(cur.v > 1)) return '';
      const now = new Date();
      let best = null;
      for (let k = 0; k <= 8; k++) {
        const d = new Date(now.getFullYear(), now.getMonth() + k, 1);
        if (![2, 3, 4].includes(d.getMonth())) continue;
        const r = sOf(d.getTime());
        if (!best || r.v < best.v) best = { k, d, v: r.v };
      }
      if (!best || best.v >= cur.v - 1 || best.d.getTime() === start) return '';
      const lab = monthLab(best.d);
      return `<div class="note simspring">${t('Pradėjus statybas pavasarį ({m}) laikinas šildymas ir žiemos priemonės kainuotų {a} vietoje {b} – sutaupytumėte {c}.', { m: esc(lab), a: Eu(best.v), b: Eu(cur.v), c: Eu(cur.v - best.v) })} <button class="btn sm" data-simmon="${best.k}">${t('Pradėti pavasarį')}</button></div>`;
    } catch (err) { return ''; }
  }

  function idlePanel(app) {
    const e = app.est();
    const start = app.simStartDate();
    const t0 = performance.now();
    const M = app.simModel(start);
    const { ctx, plan, mc } = M;
    const D = ctx.D;
    const o = app.simOpts();
    const end = S.wdDate(start, plan.total);
    const cf = S.cash(plan);
    const now = new Date();
    const chips = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => {
      const d = new Date(now.getFullYear(), now.getMonth() + k, 1);
      const lab = k === 0 ? t('Dabar') : monthLab(d);
      return `<button class="btn sm${(app.simMon || 0) === k ? ' pri' : ''}" data-simmon="${k}">${lab}</button>`;
    }).join('');
    const F = forecastOf(M);
    const bld = isBuilder(app.p);
    const PS = N.Price ? N.Price.summary(app.p) : null; // T33: tas pats kainos šaltinis kaip sąmata ir dokumentai
    const sysName = ctx.system === 'frame' ? t('Karkasinis namas') : t('Mūrinis namas');
    const st = plan.stages;
    const waits = st.filter((s) => s.idle > 2);
    const cold = st.filter((s) => s.cold > 0);
    let h = `<div><h2>${t('Statybų simuliacija')}</h2><h3>${t('Pastatykite savo namą')}</h3><p class="mu">${t('Laikas eina greičiau: viena darbo diena trunka sekundę ar mažiau. Išlaidos kaupiasi etapais; biudžeto likutį matote viršuje.')}</p></div>
      ${N.Levels && N.Levels.switchHtml ? N.Levels.switchHtml(app.p) : ''}
      ${A.simBuildBtn()}
      ${bqRow()}
      <div class="row"><button class="btn w" data-act="buildvideo" aria-label="${esc(t('Statybų video: kamera apskrieja namą, statybos eina nuo pirmos iki paskutinės dienos'))}">🎬 ${esc(t('Statybų video'))}</button></div>
      <p class="mu simprev">${t('Kairėje – pastatytas namas (peržiūra). Paspaudus „Statyti“ namas bus statomas nuo sklypo paruošimo iki apdailos.')}</p>
      <div class="kpi"><div class="hi"><b>${Eu(PS ? PS.total : plan.cost)}</b><span>${t('statybos kaina')}</span></div><div class="kpi-dur"><b>${N.durText(F)}</b><span>${bld ? t('statybos trukmė (P50), P90 – {b} mėn.', { b: N.fmtMonths(F.m90) }) : t('statybos trukmė')}</span></div>${budKpi(app)}<div><b>${st.length}</b><span>${t('etapai')}</span></div></div>
      <div class="f"><span>${t('Statybų pradžia')}</span><div class="chips">${chips}</div></div>
      <p class="mu simend">${bld ? t('Pradžia {a} → pabaiga apie {b} (P50; P90 – {c})', { a: fmtD(start), b: fmtD(mc.p50.date), c: fmtD(mc.p90.date) }) : t('Pradžia {a} → pabaiga apie {b}', { a: fmtD(start), b: fmtD(mc.p50.date) })}</p>
      ${bld ? `<div class="simmc" data-mc-ms="${mc.ms.toFixed(1)}">
        <div><span>P50</span><b class="mc-p50">${fmtM(mc.p50.date)}</b><em>${Eu(PS ? PS.p50 : mc.p50.cost)}</em></div>
        <div><span>P90</span><b class="mc-p90">${fmtM(mc.p90.date)}</b><em>${Eu(PS ? PS.p90 : mc.p90.cost)}</em></div>
        <p>${t('Tikimybinė prognozė: {n} scenarijų su atsitiktinėmis trukmėmis (PERT), oru (±3 °C) ir rizikomis R1–R12. P50 – pusė scenarijų baigiasi anksčiau, P90 – 9 iš 10.', { n: mc.n })} <span class="mu">${t('Skaičiuota {ms} ms.', { ms: Math.round(mc.ms) })}</span></p>
      </div>` : ''}${PS && bld ? N.Price.html(PS, { title: t('Kaina') }) : ''}
      <p class="mu">${esc(sysName)} · ${N.fmtN(ctx.area, 0)} m² · ${t('trukmės × {k} pagal plotą', { k: N.fmtN(ctx.scale, 2) })} ${PRL(t('Trukmės dauginamos iš (plotas / 130)^0,8.'))}. ${t('Konstrukciją keisite skiltyje „Išorė“ (išorinės sienos).')}</p>`;
    if (waits.length) h += `<div class="warn">${t('Šalta šlapiesiems darbams (dienos vidurkis < +5 °C): laukia')} ${waits.map((s) => `${esc(t(s.name))} (${s.idle} ${t('d.')})`).join(', ')}. ${t('Įjunkite žiemos priemones arba pradėkite pavasarį.')}</div>`;
    if (cold.length) h += `<div class="note">${t('Žiemos priemonės:')} ${cold.map((s) => esc(t(s.name))).join(', ')} – +${Eu(plan.winterCost)}, ${t('šaltomis dienomis darbai trunka 20 % ilgiau.')}</div>`;
    h += springNote(app, M, start);
    if (plan.heatDays) h += `<div class="note">${t('Laikinas šildymas:')} ${plan.heatDays} ${t('d.')} – ${Eu(plan.heatCost)}. ${t('Vidaus šlapieji darbai žiemą – tik uždarame ir šildomame name.')}</div>`;

    if (bld) {
    // priemonės
    h += `<h3>${t('Rizikų mažinimas')}</h3><div class="mitl">` + D.mitigations.map((m) => {
      const v = ctx.mit[m.id];
      return `<label class="smit"><input type="checkbox" data-simmit="${m.id}" ${v ? 'checked' : ''}><span><b>${esc(t(m.name_i18n_key))}</b> <em>${mitPrice(m, ctx, plan)}</em>${mitTodo(m) ? ' ' + PRL(noteOf(m.source, m.sourceNote)) : ''}<small>${esc(t(m.effect_i18n_key))}</small></span></label>`;
    }).join('') + '</div>';
    // lyginamasis sluoksnis
    const cm = ctx.screedCm;
    h += `<div class="f"><span>${t('Grindų lyginamasis sluoksnis')}</span><div class="chips">${[0, 4, 5, 6, 8].map((v) => `<button class="btn sm${cm === v ? ' pri' : ''}" data-simscreed="${v}">${v ? v + ' cm' : t('nėra')}</button>`).join('')}</div></div>`;
    const qs = ctx.mit.quickscreed && cm > 0;
    h += `<p class="mu">${cm > 0 ? t('Džiūsta ~{w} sav. (1 sav./cm iki 4 cm, storesnis – dvigubai), kol drėgmė ≤ 2,0 % CM.', { w: N.fmtN(S.screedDays(cm, D) / 7, 0) }) : t('Be lyginamojo sluoksnio (pvz. medinės grindys ant polių).')}${qs ? ' ' + t('Su greitai džiūstančiu mišiniu – ~{w} sav.', { w: N.fmtN(Math.min(S.screedDays(cm, D), (D.mitigations.find((m) => m.id === 'quickscreed').dryDays || {}).value || 14) / 7, 0) }) : ''}${o.screedCm == null || qs ? ' ' + PRL(qs ? t('Greitai džiūstančio mišinio kaina ir džiūvimo laikas – įvertinti.') : t('Numatytasis storis – 5 cm.')) : ''}</p>`;

    h += seqHTML(app, ctx, o);
    }
    h += `<h3>${t('Grafikas')}</h3><p class="mu">${bld ? t('Tikėtinas scenarijus be netikėtumų (baigiasi {d}); su rizikomis – P50 aukščiau.', { d: fmtD(end) }) : t('Tikėtinas scenarijus be netikėtumų (baigiasi {d}).', { d: fmtD(end) })}</p>${S.gantt(plan, null, N.Orders ? N.Orders.marks(app) : null)}${ordLegend(app)}<p class="mu glg"><span><i class="lg-b"></i>${t('darbai')}</span> <span><i class="lg-i"></i>${t('laukia (šalta, brigada, tiekėjas)')}</span> <span><i class="lg-q"></i>${t('kietėja, džiūsta')}</span> <span><i class="lg-w"></i>${t('žiema')}</span></p>`;
    h += `<h3>${t('Išlaidos pagal mėnesius')}</h3>${cf.svg}<p class="mu">${t('Daugiausia teks mokėti {m} – {v}. Stulpeliai – mėnesio išlaidos (etapo kaina paskirstyta jo darbo dienoms), oranžinė linija – kaupiamoji suma iki {s}.', { m: cf.maxLabel, v: Eu(cf.max), s: Eu(cf.total) })}</p>${monthTable(cf)}`;

    // etapai ir rizikos
    h += `<details class="simd"><summary>${t('Etapai, kainos ir šaltiniai')}</summary><div class="lines">${st.map((s) => `<div><span>${esc(s.key)} ${esc(t(s.name))}${s.assumption && s.assumption.length ? ' ' + PRL(fieldsNote(s.assumption)) : ''}</span><b>${Eu(s.cost)}</b><small>${N.fmtN(s.work, 1)} ${t('d. d. darbo')}${s.byQty ? ' · ' + (s.hrs ? s.hrs + ' ' + t('val.') + (s.crew ? ', ' + t('brigada') + ' ' + N.fmtN(s.crew, 1) : '') : '') + (s.siteRows ? ' ' + s.siteRows.map((r) => esc(r.label.split(' (')[0]) + ' ' + N.fmtN(r.qty, 0) + ' ' + esc(r.unit) + ' → ' + N.fmtN(r.days, 1) + ' ' + t('d.')).join('; ') : '') : ''}${s.notInEst ? ' · ' + t('ne sąmatoje') : ''}${s.extra ? ' · ' + t('priedai') + ' ' + Eu(s.extra) : ''}</small></div>`).join('')}</div>
      <p class="mu">${t('Kaina: sąmatos etapai padalyti statybos etapams (lyginamasis sluoksnis – pagal grindų pagrindo eilutes, likutis – pagal mokėjimo dalis). Sertifikatai, priemonės, žiemos darbai ir kainų kilimas – papildomai.')}</p></details>`;
    h += `<details class="simd"><summary>${t('Rizikos R1–R12')}</summary><div class="lines">${D.risks.map((r) => {
      const ti = r.timeImpactDays || {}, ci = r.costImpact || {};
      const pr = r.per === 'deterministic' ? t('pagal kalendorių') : Math.round(S.prob(ctx, r) * 100) + ' %';
      const time = ti.min != null ? `+${ti.min}–${ti.max} ${ti.unit === 'calendar' ? t('d.') : t('d. d.')}` : t('laukti, kol šilta');
      const cost = ci.max ? (ci.kind === 'pct' ? `+${ci.min}–${ci.max} %` : `+${Eu(ci.min)}–${Eu(ci.max)}`) : '';
      return `<div><span>${esc(r.id)} ${esc(t(r.name_i18n_key))}${S.isTodo(r.source) ? ' ' + PRL(noteOf(r.source, r.sourceNote)) : ''}</span><b>${pr}</b><small>${time}${cost ? ' · ' + cost : ''}</small></div>`;
    }).join('')}</div><p class="mu">${t('Duomenys: data/schedule/lt-vienbutis.json, tikrinta {d}. Pilka žymė „prielaida – tikslinama“ – skaičius dar be patikimo šaltinio; užvedę pelę matysite paaiškinimą.', { d: D.checkedAt })}</p></details>`;

    h += `${bld ? '' : '<div class="f" hidden>'}<label class="f"><span><input type="checkbox" id="f-simev" ${app.simEvents !== false ? 'checked' : ''}> ${t('Su netikėtumais (lietus, vėluojantys tiekėjai, kainų pokyčiai)')}</span></label>${bld ? '' : '</div>'}
      <div class="note">${t('Kol vyksta statybos, plano keisti negalima. Statybas galima sustabdyti ir atšaukti.')}</div>`;
    app._simPanelMs = performance.now() - t0;
    return h;
  }

  /* ---------- GRK-04: darbų eiliškumas ---------- */
  A.simOrder = function () {
    const M = this.simModel(this.simStartDate()), o = this.simOpts();
    const def = S.defaultOrder(M.ctx), cur = (o.order || []).filter((id) => def.includes(id));
    def.forEach((id) => { if (!cur.includes(id)) cur.push(id); });
    return { order: cur, system: M.ctx.system, violations: S.checkSequence(M.ctx.system, cur), custom: !!(o.order && o.order.length) };
  };
  A.simMove = function (arg) {
    const o = this.simOpts();
    if (arg === 'reset') o.order = null;
    else {
      const [id, d] = String(arg).split(':');
      const ord = this.simOrder().order, i = ord.indexOf(id), j = i + (+d || 0);
      if (i < 0 || j < 0 || j >= ord.length) return;
      [ord[i], ord[j]] = [ord[j], ord[i]];
      o.order = ord;
    }
    this.simOptsSave();
    this.renderPanel();
  };
  function seqWarnHTML(v, names) {
    return v.map((x) => {
      const [b, a] = x.pairs[0], r = x.rule;
      return `<div class="warn seqw" data-rule="${esc(r.id)}">${esc(t('Netinkama darbų tvarka: „{a}“ suplanuota anksčiau nei „{b}“.', { a: t(names[a] || a), b: t(names[b] || b) }))} ${esc(t(r.reason))} <a href="#seq-${esc(r.id)}" data-seqrule="${esc(r.id)}">${esc(t('Taisyklė {id}: {t}', { id: r.id, t: t(r.title) }))}</a></div>`;
    }).join('');
  }
  function seqHTML(app, ctx, o) {
    const so = app.simOrder(), D = ctx.D;
    const names = {}; D.stages.forEach((s) => { names[s.id] = s.name_i18n_key; });
    const bad = new Set(); so.violations.forEach((x) => x.pairs.forEach(([b, a]) => { bad.add(a); bad.add(b); }));
    let h = `<h3>${t('Darbų eiliškumas')}</h3>` + seqWarnHTML(so.violations, names);
    h += `<details class="simd seqd"${so.custom ? ' open' : ''}><summary>${t('Keisti darbų tvarką')}${so.violations.length ? ` · <b style="color:var(--acc)">${t('{n} perspėjimai', { n: so.violations.length })}</b>` : ''}</summary><div class="seql">` + so.order.map((id, i) => `<div class="seqi${bad.has(id) ? ' bad' : ''}"><span>${i + 1}. ${esc(t(names[id] || id))}</span><span><button class="btn sm" data-simmv="${id}:-1" ${i ? '' : 'disabled'} title="${esc(t('Anksčiau'))}">↑</button><button class="btn sm" data-simmv="${id}:1" ${i < so.order.length - 1 ? '' : 'disabled'} title="${esc(t('Vėliau'))}">↓</button></span></div>`).join('') + '</div>';
    if (so.custom) h += `<div class="row"><button class="btn sm" data-simmv="reset">${t('Atkurti numatytąją tvarką')}</button></div>`;
    const R = N.SEQUENCE_RULES;
    if (R) h += `<p class="mu" style="margin-top:8px"><b>${t('Eiliškumo taisyklės')}</b></p><div class="lines seqr">` + R.rules.filter((r) => (r.before[ctx.system] || []).length).map((r) => `<div id="seq-${esc(r.id)}"><span>${esc(r.id)} ${esc(t(r.title))}${S.isTodo(r.source) ? ' ' + PRL(noteOf(r.source)) : ''}</span><small>${esc(t(r.reason))}${S.isTodo(r.source) ? '' : ' ' + esc(t('Šaltinis:')) + ' ' + esc(r.source)}</small></div>`).join('') + '</div>';
    return h + '</details>';
  }

  /** GRK-12: užsakymų būsenų santrauka po grafiku. */
  function ordLegend(app) {
    if (!N.Orders) return '';
    const m = N.Orders.marks(app);
    app._ordMarks = m;
    if (!m.length) return '';
    const c = (k) => m.filter((x) => x.st === k).length;
    return `<p class="mu ordlg"><span><i class="ol-laukia"></i>${t('laukia užsakymo')}: ${c('laukia')}</span> <span><i class="ol-uzsakyta"></i>${t('užsakyta')}: ${c('uzsakyta')}</span> <span><i class="ol-pristatyta"></i>${t('pristatyta')}: ${c('pristatyta')}</span> <span>${t('◆ – pristatymo data (Sąmata → Užsakymai tiekėjams)')}</span></p>`;
  }

  function stageState(sim, s) {
    if (sim.status === 'done' || sim.day >= s.end) return { cls: 'done', pr: 100 };
    if (sim.day >= s.start) return { cls: 'cur', pr: Math.round(((sim.day - s.start) / Math.max(0.01, s.end - s.start)) * 100) };
    return { cls: '', pr: 0 };
  }

  /** Kodėl dabar niekas nevyksta (laukiama leidimo, šilumos, kietėjimo, brigados) – ir ką galima padaryti. */
  function waitInfo(sim) {
    const d = sim.day;
    if (sim.stages.some((s) => d >= s.start && d < s.end)) return null;
    const next = sim.stages.filter((s) => s.start > d).sort((a, b) => a.start - b.start)[0];
    if (!next) return null;
    const until = fmtD(S.wdDate(sim.startDate, next.start)), untilS = until.replace(/\.$/, ''); // untilS – sakinio gale (tašką deda sakinys, ne „… 11 d..“)
    if (sim.notice && d < sim.notice) return { k: 'permit', text: t('Laukiama leidimo: pranešimas apie statybos pradžią ir laukimas iki darbų (~10 d. d.), darbai prasidės {d}.', { d: untilS }), next };
    const curing = sim.stages.find((s) => d >= s.end && d < (s.release || 0));
    if (curing && next.ready > d) {
      const what = curing.waitKind === 'concrete' ? t('sukietės betonas') : curing.waitKind === 'screed' ? t('išdžius grindų lyginamasis sluoksnis') : t('išdžius tinkas');
      return { k: 'cure', text: t('Laukiama, kol {w} ({s}); kitas etapas – {d}.', { w: what, s: t(curing.name), d: untilS }), next };
    }
    if (next.rule === 'wet-outdoor' || next.rule === 'ground' || next.rule === 'wet-indoor') {
      return { k: 'cold', text: t('Laukiama šilumos: šlapieji darbai galimi, kai dienos vidurkis ≥ +5 °C („{s}“ – nuo {d}).', { s: t(next.name), d: until }), next, canWinter: next.rule === 'wet-outdoor' && !(sim.opts && sim.opts.mit && sim.opts.mit.winter) };
    }
    return { k: 'crew', text: t('Laukiama brigados ar tiekėjo („{s}“ – nuo {d}).', { s: t(next.name), d: until }), next };
  }
  function waitHTML(sim) {
    const w = waitInfo(sim);
    if (!w) return '';
    return `<div class="warn simwait" data-wait="${w.k}">${esc(w.text)}<div class="row" style="margin-top:6px">${w.canWinter ? `<button class="btn sm acc" data-simwinter="1">${t('Įjungti žiemos priemones')}</button>` : ''}<button class="btn sm" data-simskip="1">${t('Praleisti laukimą')}</button></div></div>`;
  }
  /** Žiemos priemonės statybų eigoje: likęs grafikas perskaičiuojamas (tie patys orai ir įvykiai), padaryta lieka. */
  A.simWinterOn = function () {
    const sim = this.p.sim;
    if (!isM2(sim)) return;
    const o = this.simOpts();
    o.mit = Object.assign({}, o.mit, { winter: true });
    this.simOptsSave();
    const e = this.est();
    const ctx = S.prepare(this.p, e, optArgs(o));
    const ns = S.simulate(this.p, e, sim.startDate, { ctx, events: this.simEvents !== false, seed: this.p.id });
    const doneEv = new Set((sim.log || []).map((l) => l.risk + '|' + l.text));
    ns.events.forEach((ev) => { if (ev.day <= sim.day || doneEv.has(ev.risk + '|' + ev.text)) ev.done = true; });
    sim.stages = ns.stages; sim.events = ns.events; sim.total = ns.total; sim.notice = ns.notice;
    sim.opts = { mit: Object.assign({}, ctx.mit), screedCm: ctx.screedCm };
    (sim.log = sim.log || []).push({ day: sim.day, text: t('Įjungtos žiemos priemonės – likę darbai perplanuoti.') });
    this._simSig = null;
    this.save();
    this.renderPanel();
  };
  /** Praleisti laukimą: laikrodis peršoka į kito etapo pradžią. */
  A.simSkipWait = function () {
    const sim = this.p.sim;
    const w = isM2(sim) && waitInfo(sim);
    if (!w) return;
    sim.day = Math.min(sim.total, w.next.start + 0.01);
    this._simSig = null;
    if (sim.status === 'running') this.tick(); else this.renderPanel();
  };

  function runPanel(app) {
    const sim = app.p.sim;
    const date = S.wdDate(sim.startDate, sim.day);
    let h = `<div><h2>${sim.status === 'done' ? t('Namas pastatytas') : t('Statybos vyksta')}</h2><div class="clock">${Math.floor(sim.day)} ${t('diena')}</div><p class="mu simdate">${date.toLocaleDateString(N.LOCALE, { year: 'numeric', month: 'long', day: 'numeric' })} · ${t('išleista')} ${T(sim.spent)}</p></div>`;
    if (sim.status !== 'done') {
      h += `<div class="row"><button class="btn ${sim.status === 'running' ? '' : 'acc'}" data-act="simtoggle">${sim.status === 'running' ? t('Pauzė') : t('Tęsti')}</button>${[1, 5, 20].map((s) => `<button class="btn sm${sim.speed === s ? ' pri' : ''}" data-simspeed="${s}">×${s}</button>`).join('')}</div>`;
      h += `<div class="row"><button class="btn sm" data-act="buildvideo">🎬 ${esc(t('Statybų video'))}</button></div>`;
      h += bqRow();
    } else {
      h += `<div class="note">${N.tp(Math.ceil(sim.day), ['Statybos baigtos per {d} darbo dieną. Pasivaikščiokite po savo namą!', 'Statybos baigtos per {d} darbo dienas. Pasivaikščiokite po savo namą!', 'Statybos baigtos per {d} darbo dienų. Pasivaikščiokite po savo namą!'], { d: Math.ceil(sim.day) })}</div><div class="row"><button class="btn acc" data-act="walk">${t('Vaikščioti po namą')}</button><button class="btn" data-act="buildvideo">🎬 ${esc(t('Statybų video'))}</button></div>`;
    }
    h += `<p class="simphase">${esc(phaseNow(app, sim))}</p>`;
    if (sim.mc) h += `<p class="mu simmcs builder-only">${t('Prognozė pradedant: P50 {a}, P90 {b}', { a: fmtM(sim.mc.p50.date), b: fmtM(sim.mc.p90.date) })}</p>`;
    if (sim.status !== 'done') h += `<div class="simwaitw">${waitHTML(sim)}</div>`;
    h += `<div class="tl">${sim.stages.map((s) => {
      const z = stageState(sim, s);
      return `<div class="st ${z.cls}" data-k="${esc(s.key)}" style="--p:${z.pr}"><span class="d"></span><span>${esc(t(s.name))}${s.winter ? ` <i class="wn" title="${esc(t('Žiema – lėčiau'))}">❄</i>` : ''}</span><em>${N.fmtN(s.days, 0)} ${t('d.')} · ${T(s.cost)}</em>${z.cls === 'cur' ? `<span class="pg"><b style="width:${z.pr}%"></b></span>` : ''}</div>`;
    }).join('')}</div>`;
    if (sim.log && sim.log.length) h += `<h3>${t('Statybų žurnalas')}</h3><div class="slog">${sim.log.slice().reverse().map((l) => `<div><b>${((d) => S.MONTHS[d.getMonth()] + ' ' + d.getDate())(S.wdDate(sim.startDate, l.day))}</b> ${esc(t(l.text))}${l.addDays ? ` <em>+${l.addDays} ${l.unit === 'calendar' ? t('d.') : t('d. d.')}</em>` : ''}${l.addCost ? ` <em class="${l.addCost > 0 ? 'neg' : 'pos'}">${l.addCost > 0 ? '+' : '−'}${T(Math.abs(l.addCost))}</em>` : ''}</div>`).join('')}</div>`;
    { const cf = S.cash(sim, sim.day); h += `<h3>${t('Išlaidos pagal mėnesius')}</h3><div class="cashw">${cf.svg}</div><p class="mu cashinfo">${t('išleista')} ${T(sim.spent)} ${t("iš")} ${T(cf.total)}</p>`; }
    h += `<h3>${t('Grafikas')}</h3><div class="ganttw">${S.gantt(sim, sim.day, N.Orders ? N.Orders.marks(app) : null)}</div>${ordLegend(app)}`;
    h += `<div class="row"><button class="btn danger sm" data-act="simreset">${sim.status === 'done' ? t('Statyti iš naujo') : t('Atšaukti statybas')}</button></div>`;
    return h;
  }

  /* ---------- Simuliacija ---------- */
  A.simStart = function () {
    if (!on()) return orig.simStart.call(this);
    const e = this.est();
    const start = this.simStartDate();
    const o = this.simOpts();
    const M = this.simModel(start);
    const sim = S.simulate(this.p, e, start, { ctx: M.ctx, events: this.simEvents !== false, seed: this.p.id });
    const pick = (x) => ({ date: x.date, cost: Math.round(x.cost), wd: x.wd });
    this.p.sim = Object.assign({ status: 'running', day: 0, speed: 1, spent: 0, paid: {}, log: [] }, sim, {
      mc: { n: M.mc.n, p50: pick(M.mc.p50), p90: pick(M.mc.p90), ms: Math.round(M.mc.ms) },
      opts: { mit: Object.assign({}, M.ctx.mit), screedCm: M.ctx.screedCm },
    });
    this.locked = true;
    this.save();
    this.applyStage();
    this.renderPanel();
    this.renderFloors();
  };

  A.simInfo = function () {
    const sim = this.p.sim;
    if (!isM2(sim)) return orig.simInfo.call(this);
    const stages = sim.stages;
    let idx = stages.findIndex((s) => sim.day < s.end);
    if (idx < 0) idx = stages.length;
    const s = stages[idx];
    const prog = s ? Math.max(0, Math.min(1, (sim.day - s.start) / Math.max(0.01, s.end - s.start))) : 1;
    return { stages, idx, prog, total: sim.total };
  };

  A.tick = function () {
    const p = this.p;
    const sim = p && p.sim;
    if (!isM2(sim)) return orig.tick.call(this);
    if (sim.status !== 'running') { this._simT = null; return; }
    // apmokami visi prasidėję etapai (lygiagretūs – kiekvienas savo pradžioje)
    for (const s of sim.stages) {
      if (s.start > sim.day + 1e-9 || sim.paid[s.key]) continue;
      // biudžeto režime statybų nestabdome: viršijimas rodomas juostoje (A.renderWallet)
      this.wallet.spent = (this.wallet.spent || 0) + s.cost;
      sim.spent += s.cost;
      sim.paid[s.key] = true;
      sim.blocked = null;
      N.Store.setWallet(this.wallet);
      this.renderWallet();
    }
    if (sim.day >= sim.total - 1e-9) {
      sim.status = 'done'; this.locked = false; this.save(); this.applyStage(); this.renderPanel(); this.renderFloors(); this.toast(t('Namas pastatytas!'));
      return;
    }
    // laikas pagal tikrą laiką, ne pagal žingsnių skaičių: ×1 – 1 darbo diena per sekundę, net kai kadrai lėti
    const now0 = performance.now();
    const dt = this._simT ? Math.min(2, (now0 - this._simT) / 1000) : 0.1;
    this._simT = now0;
    sim.day = Math.min(sim.total, sim.day + dt * sim.speed);
    if (sim.events) this.simEvents_(sim);
    // 3D atnaujinamas ne dažniau kaip kas 250 ms (programiniame GPU kadras ilgas – kitaip stabdytų laikrodį)
    if (!this._simV3 || now0 - this._simV3 > 250) { this._simV3 = now0; this.applyStage(); }
    if (this.step === 'build') {
      const now = Date.now();
      if (!this._lastPanel || now - this._lastPanel > 400) { this._lastPanel = now; this.simPatch(); }
    }
    if (!this._lastSave || Date.now() - this._lastSave > 5000) { this._lastSave = Date.now(); this.save(); }
  };

  // 2 modelio įvykiai jau įskaičiuoti į grafiką – čia tik žurnalas ir papildomos išlaidos
  A.simEvents_ = function (sim) {
    if (!isM2(sim)) return orig.simEvents_.call(this, sim);
    for (const ev of sim.events) {
      if (ev.done || sim.day < ev.day) continue;
      ev.done = true;
      if (ev.addCost) {
        this.wallet.spent = (this.wallet.spent || 0) + ev.addCost;
        sim.spent += ev.addCost;
        N.Store.setWallet(this.wallet);
        this.renderWallet();
      }
      (sim.log = sim.log || []).push({ day: ev.day, text: ev.text, addDays: ev.addDays, unit: ev.unit, addCost: ev.addCost, risk: ev.risk });
      this._simSig = null;
      this.toast(t(ev.text) + (ev.addDays ? ' (+' + ev.addDays + ' ' + (ev.unit === 'calendar' ? t('d.') : t('d. d.')) + ')' : '') + (ev.addCost ? ' (+' + T(ev.addCost) + ')' : ''));
    }
  };

  A.simPatch = function () {
    const sim = this.p.sim;
    if (!isM2(sim)) return orig.simPatch.call(this);
    const cur = sim.stages.filter((s) => sim.day >= s.start && sim.day < s.end).map((s) => s.key).join(',');
    const wi = waitInfo(sim);
    const sig = [sim.status, cur, sim.blocked || '', sim.speed, (sim.log || []).length, wi ? wi.k + wi.next.key : ''].join('|');
    const root = document.getElementById('panel');
    const clock = root && root.querySelector('.clock');
    if (sig !== this._simSig || !clock) { this._simSig = sig; return this.renderPanel(); }
    clock.textContent = Math.floor(sim.day) + ' ' + t('diena');
    const d = root.querySelector('.simdate');
    if (d) d.textContent = S.wdDate(sim.startDate, sim.day).toLocaleDateString(N.LOCALE, { year: 'numeric', month: 'long', day: 'numeric' }) + ' · ' + t('išleista') + ' ' + T(sim.spent);
    const ph = root.querySelector('.simphase');
    if (ph) { const tx = phaseNow(this, sim); if (ph.textContent !== tx) ph.textContent = tx; }
    const cw = root.querySelector('.cashw');
    if (cw && Math.floor(sim.day) !== this._cDay) { this._cDay = Math.floor(sim.day); const cf = S.cash(sim, sim.day); cw.innerHTML = cf.svg; const ci = root.querySelector('.cashinfo'); if (ci) ci.textContent = t("išleista") + " " + T(sim.spent) + " " + t("iš") + " " + T(cf.total); }
    const gw = root.querySelector('.ganttw');
    if (gw && Math.floor(sim.day) !== this._gDay) { this._gDay = Math.floor(sim.day); gw.innerHTML = S.gantt(sim, sim.day, this._ordMarks || (this._ordMarks = N.Orders ? N.Orders.marks(this) : null)); }
    root.querySelectorAll('.tl .st.cur').forEach((el) => {
      const s = sim.stages.find((x) => x.key === el.dataset.k);
      if (!s) return;
      const pr = stageState(sim, s).pr;
      el.style.setProperty('--p', pr);
      const b = el.querySelector('.pg b');
      if (b) b.style.width = pr + '%';
    });
  };

  // 3D: baigti etapai matomi, vykstantys – auga (pirmasis vykstantis – animuotas)
  A.applyStage = function () {
    const sim = this.p && this.p.sim;
    // K: kol statybos nepradėtos, „Statybų“ žingsnyje rodomas pastatytas namas (peržiūra), o ne tuščias sklypas (kritiko radinys)
    if (this.v3 && this.v3.setBuildAnim && !(this.step === 'build' && isM2(sim) && sim.status !== 'idle' && sim.status !== 'done')) this.v3.setBuildAnim(null); // animacija tik vykstant statyboms
    if (this.v3 && this.step === 'build' && (!sim || sim.status === 'idle')) { this.v3.setStage(null); return; }
    if (!isM2(sim) || !this.v3 || this.step !== 'build' || sim.status === 'idle' || sim.status === 'done') return orig.applyStage.call(this);
    // E11: etapų animacija (parts3d/g-statyba.js): technika, dirbantieji, sienos kyla eilėmis, stogas – karkasas ir danga; planas iš N.Schedule.animPlan
    if (this.v3.setBuildAnim) {
      if (this._animFor !== sim.stages) { this._animFor = sim.stages; this._animPlan = S.animPlan(sim); }
      this.v3.setBuildAnim({ plan: this._animPlan, day: sim.day, speed: sim.status === 'running' ? sim.speed : 0, total: sim.total });
      return;
    }
    const done = new Set();
    let cur = null;
    const keysOf = (s) => [].concat(...(s.view || []).map((k) => N.stageKeys(this.p, k)));
    sim.stages.forEach((s) => {
      const ks = keysOf(s);
      if (!ks.length) return;
      if (sim.day >= s.end) { ks.forEach((k) => done.add(k)); return; }
      if (sim.day < s.start) return;
      const prog = Math.max(0, Math.min(1, (sim.day - s.start) / Math.max(0.01, s.end - s.start)));
      const k = Math.min(ks.length - 1, Math.floor(prog * ks.length));
      ks.slice(0, k).forEach((x) => done.add(x));
      if (!cur) cur = { key: ks[k], progress: prog * ks.length - k };
    });
    this.v3.setStage({ done, cur });
  };

  /* ---------- Įvykiai: priemonės ir lyginamasis sluoksnis (prieš app.js tvarkykles) ---------- */
  function bind() {
    const pb = document.getElementById('pb');
    if (!pb || pb._simui) return;
    pb._simui = true;
    const mine = (e) => e.target && e.target.closest && e.target.closest('[data-simmit],[data-simscreed],[data-simwinter],[data-simskip],[data-simmv],[data-seqrule]');
    pb.addEventListener('change', (e) => {
      const el = mine(e);
      if (!el || !el.dataset.simmit) return;
      e.stopPropagation();
      const o = A.simOpts();
      o.mit = Object.assign({}, o.mit, { [el.dataset.simmit]: el.checked });
      A.simOptsSave();
      A.renderPanel();
    }, true);
    pb.addEventListener('input', (e) => { if (mine(e)) e.stopPropagation(); }, true);
    pb.addEventListener('click', (e) => {
      const el = mine(e);
      if (!el) return;
      e.stopPropagation();
      if (el.dataset.simmv) return A.simMove(el.dataset.simmv);
      if (el.dataset.seqrule) { e.preventDefault(); const d = document.querySelector('#pb details.seqd'); if (d) d.open = true; const r = document.getElementById('seq-' + el.dataset.seqrule); if (r) { r.scrollIntoView({ block: 'center' }); r.classList.add('flash'); setTimeout(() => r.classList.remove('flash'), 1500); } return; }
      if (el.dataset.simwinter) return A.simWinterOn();
      if (el.dataset.simskip) return A.simSkipWait();
      if (el.dataset.simscreed != null) {
        const o = A.simOpts();
        o.screedCm = +el.dataset.simscreed;
        A.simOptsSave();
        A.renderPanel();
      }
    }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();

  /* ---------- Stiliai (atskirai nuo app.css, kad nesikirstų su kitais pakeitimais) ---------- */
  /* ---------- S2: Biudžeto režimas (savininkas 2026-12-21: vietoj žaidimo „tererių“ – biudžetas eurais) ----------
     Vartotojas įrašo biudžetą (€); viršutinėje juostoje – likutis arba viršijimas. Likutis = biudžetas − max(namo kaina pagal sąmatą, statybose išleista).
     Laukas p. wallet.budget (N.Store.wallet); be biudžeto – „nenustatytas“. Statybų niekas nestabdo. */
  /* G4: animacijos kokybė (3 lygiai) – 0 maža (mažiau dalelių ir dirbančiųjų, be švytėjimo), 1 vidutinė, 2 aukšta; saugoma naršyklėje */
  const bqRow = () => { const q = A.v3 && A.v3._bQuality ? A.v3._bQuality() : 2; return `<div class="row bq"><span class="mu">${esc(t('Animacijos kokybė'))}</span>${[[0, 'Maža'], [1, 'Vidutinė'], [2, 'Aukšta']].map(([k, l]) => `<button class="btn sm${q === k ? ' pri' : ''}" data-bq="${k}">${esc(t(l))}</button>`).join('')}</div>`; };
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-bq]'); if (!b || !A.v3 || !A.v3.setBuildQuality) return; A.v3.setBuildQuality(+b.dataset.bq); document.querySelectorAll('[data-bq]').forEach((x) => x.classList.toggle('pri', x === b)); });
  /* Kokybės lygio jungiklis (Ekonomiškai / Optimaliai / Premium / Rinksiuosi pats) – sąmatos skydelyje ir Statybos skydelyje; N.Levels.switchHtml (sprendimu-lygiai.js) */
  if (N.Levels && N.Levels.switchHtml) {
    const pc = A.panelCost;
    if (pc) A.panelCost = function () { let ex = ''; try { ex = N.PriceUnc && N.PriceUnc.prelimHtml ? N.PriceUnc.prelimHtml(this.est()) : ''; } catch (e) { ex = ''; } return N.Levels.switchHtml(this.p) + pc.apply(this, arguments) + ex; };
    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-lvq]'); if (!b || !A.p || !N.Levels) return;
      const r = N.Levels.set(A, b.dataset.lvq);
      if (r && A.toast) A.toast(r.mode === 'own' ? t('Pasirinkimai lieka jūsų') : t('Kokybės lygis: {l} – kaina ir trukmė perskaičiuotos', { l: t(N.Levels.LABEL[r.mode]) }) + (r.skipped.length ? ' · ' + t('kai kurie mazgai netinka ir nekeisti') : ''));
    });
  }
  const budKpi = (app) => { const B = app.budgetState(); return B.budget == null ? `<div><b>${t('nenustatytas')}</b><span>${t('biudžetas (viršuje – nustatyti)')}</span></div>` : `<div><b${B.left < 0 ? ' style="color:#c92a2a"' : ''}>${Eu(Math.abs(B.left))}</b><span>${B.left < 0 ? t('biudžeto viršijimas') : t('biudžeto likutis')}</span></div>`; };
  A.budgetState = function () {
    const w = this.wallet || {}, budget = w.budget > 0 ? +w.budget : null;
    let total = null;
    try { total = N.Shell && N.Shell._price && N.Shell._price.total != null ? N.Shell._price.total : (this.p ? this.est().total : null); } catch (e) { total = null; }
    const spent = (this.p && this.p.sim && this.p.sim.spent) || 0, used = Math.max(total || 0, spent);
    return { budget, total, spent, used, left: budget == null ? null : budget - used };
  };
  A.renderWallet = function () {
    const w = document.getElementById('wallet'), b = document.getElementById('bal');
    if (!w || !b) return;
    const B = this.budgetState(), wl = w.querySelector('.wl');
    let lab, val, over = false;
    if (B.budget == null) { lab = t('Biudžetas'); val = t('nenustatytas'); }
    else if (B.left >= 0) { lab = t('Biudžeto likutis'); val = Eu(B.left); }
    else { lab = t('Biudžetas viršytas'); val = Eu(-B.left); over = true; }
    if (wl) wl.textContent = lab;
    b.textContent = val;
    b.style.color = over ? '#c92a2a' : '';
    w.classList.toggle('over', over);
    const ttl = B.budget == null ? t('Biudžeto režimas: įrašykite, kiek eurų planuojate išleisti – juostoje matysite likutį arba viršijimą.')
      : t('Biudžetas {b}; namo kaina {k}. Spustelėkite – keisti biudžetą.', { b: Eu(B.budget), k: Eu(B.used) });
    w.title = ttl; w.setAttribute('aria-label', ttl);
  };
  A.walletPop = function () { if (this._terPop) { this._terPop.remove(); this._terPop = null; } };
  A.walletClick = function () { this.walletPop(false); this.walletDialog(); };
  A.walletDialog = function () {
    const B = this.budgetState(), round = (v) => Math.ceil((v || 0) / 1000) * 1000;
    this.dialog(`<h2>${esc(t('Biudžetas'))}</h2>
      <p class="mu">${esc(t('Įrašykite, kiek eurų planuojate išleisti namui. Viršutinėje juostoje matysite biudžeto likutį arba viršijimą; sąmata, kainos ir dokumentai rodomi eurais.'))}</p>
      <label class="f">${esc(t('Biudžetas, €'))}<input id="budIn" type="number" min="0" step="any" inputmode="numeric" value="${B.budget == null ? '' : Math.round(B.budget)}" placeholder="${B.total ? round(B.total) : ''}"></label>
      <p class="mu" id="budInfo">${esc(t('Namo kaina pagal sąmatą: {k}. Statybose išleista: {s}.', { k: B.total != null ? Eu(B.total) : '–', s: Eu(B.spent) }))}${B.budget != null ? ' <b>' + esc(B.left >= 0 ? t('Likutis: {v}', { v: Eu(B.left) }) : t('Viršijimas: {v}', { v: Eu(-B.left) })) + '</b>' : ''}</p>
      <div class="row"><button class="btn pri" value="ok">${esc(t('Išsaugoti'))}</button><button class="btn" value="none">${esc(t('Be biudžeto'))}</button><button class="btn" value="cancel">${esc(t('Uždaryti'))}</button></div>`, (rv, f) => {
      if (rv === 'none') this.wallet.budget = null;
      else if (rv === 'ok') { const v = parseFloat(String((f.querySelector('#budIn') || {}).value || '').replace(/\s/g, '').replace(',', '.')); this.wallet.budget = v > 0 ? Math.round(v) : null; }
      else return;
      N.Store.setWallet(this.wallet);
      this.renderWallet();
    });
  };

  /* ---------- STATYBININKO versija (savininkas 2026-12-21): kiekiai ir darbai (tik p.ui.version = 'builder'; paprastoje – kaip buvo) ----------
     N.Builder.html(app) – skydelio blokas su 5 skiltimis (užpildomos atidarius): medžiagų žiniaraštis pagal etapus, darbo valandos ir brigados, Ganto grafikas su priklausomybėmis,
     pirkimų sąrašas pagal etapus ir datas, savikaina ir kaina klientui (N.Pro antkainis). Duomenys – tik skaitomi iš sąmatos / grafiko: projektas ir kaina nesikeičia.
     STATYB (darbas/statybininkas) API: jei yra N.Layers.quantities(p) → [{stage, element, layer, area, thickness, volume, unit}], sluoksnių kiekiai rodomi žiniaraštyje. */
  const B = (N.Builder = {});
  const stName = (k) => t((N.GROUP_NAMES || {})[k] || k);
  const fN = (v, d = 1) => (N.fmtN ? N.fmtN(v, d) : String(Math.round(v * 10 ** d) / 10 ** d));
  const dStr = (d) => d.toLocaleDateString(N.LOCALE, { year: 'numeric', month: '2-digit', day: '2-digit' });
  const prl = (r, v) => (N.PriceUnc && N.PriceUnc.badge ? N.PriceUnc.badge({ id: r.id, src: r.src || ((N.PRICES[r.id] || {}).src === 'est' ? 'est' : 'sheet') }, v) : '');
  const UNIT = (u) => String(u || '').replace('.', '');
  B.model = function (app) {
    const e = app.est(), start = app.simStartDate(), M = app.simModel(start), plan = M.plan, ctx = M.ctx;
    return { e, start, M, plan, ctx };
  };
  /** Medžiagų žiniaraštis pagal sąmatos etapus: eilutės (kodas, kiekis, vnt., medžiaga €, darbas €) ir kiekių sumos pagal vienetus (m³, m², m, vnt.). */
  B.materials = function (e) {
    return N.STAGES.filter((st) => st.key !== 'extras').map((st) => {
      const ls = e.lines.filter((l) => l.stage === st.key), by = new Map(), sums = {};
      ls.forEach((l) => { const k = l.id + '|' + l.unit; const r = by.get(k) || { id: l.id, name: l.name, unit: l.unit, qty: 0, m: 0, d: 0, h: 0, src: l.src, extra: l.tag === 'extras' }; r.qty += l.qty; r.m += l.m; r.d += l.d; r.h += l.h; by.set(k, r); if (!r.extra) sums[UNIT(l.unit)] = (sums[UNIT(l.unit)] || 0) + l.qty; });
      return { key: st.key, name: stName(st.key), rows: [...by.values()], sums, m: ls.reduce((a, l) => a + l.m, 0), d: ls.reduce((a, l) => a + l.d, 0), h: ls.reduce((a, l) => a + l.h, 0) };
    }).filter((x) => x.rows.length);
  };
  B.matHtml = function (m) {
    let h = '';
    B.materials(m.e).forEach((g) => {
      const sm = ['m³', 'm²', 'm', 'vnt', 'kg', 't'].filter((u) => g.sums[u]).map((u) => `${fN(g.sums[u], g.sums[u] < 10 ? 2 : 0)} ${u}`).join(' · ');
      h += `<h4 style="margin:10px 0 2px">${esc(g.name)} <span class="mu">${esc(sm)}</span></h4><table class="ovt"><thead><tr><th>${t('Kodas')}</th><th>${t('Pavadinimas')}</th><th style="text-align:right">${t('Kiekis')}</th><th>${t('Vnt.')}</th><th style="text-align:right">${t('Medžiaga')}</th><th style="text-align:right">${t('Darbas')}</th></tr></thead><tbody>${g.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(t(r.name))}${prl(r, r.m + r.d)}</td><td style="text-align:right">${fN(r.qty, r.qty < 10 ? 2 : 1)}</td><td>${esc(r.unit)}</td><td style="text-align:right">${Eu(r.m)}</td><td style="text-align:right">${Eu(r.d)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="4"><b>${t('Iš viso')}</b></td><td style="text-align:right"><b>${Eu(g.m)}</b></td><td style="text-align:right"><b>${Eu(g.d)}</b></td></tr></tfoot></table>`;
    });
    if (N.Layers && N.Layers.quantities) {
      try {
        const L = N.Layers.quantities(m.p) || [];
        if (L.length) h += `<h4 style="margin:12px 0 2px">${t('Konstrukcijų sluoksniai')}</h4><table class="ovt"><thead><tr><th>${t('Elementas')}</th><th>${t('Sluoksnis')}</th><th style="text-align:right">${t('Storis, mm')}</th><th style="text-align:right">${t('Plotas, m²')}</th><th style="text-align:right">${t('Tūris, m³')}</th></tr></thead><tbody>${L.map((r) => `<tr><td>${esc(r.element || '')}</td><td>${esc(r.layer || '')}</td><td style="text-align:right">${r.thickness != null ? fN(r.thickness, 0) : ''}</td><td style="text-align:right">${r.area != null ? fN(r.area, 1) : ''}</td><td style="text-align:right">${r.volume != null ? fN(r.volume, 2) : ''}</td></tr>`).join('')}</tbody></table>`;
      } catch (x) { /* sluoksnių API klaida – žiniaraštis be jų */ }
    }
    return h ? `<p><button type="button" class="btn sm" data-bpcsv="mat">CSV</button></p>` + h : `<p class="mu">${t('Sąmatos eilučių nėra')}</p>`;
  };
  /** Darbo valandos ir brigados pagal statybos etapus (iš grafiko: valandos, brigada, trukmė). */
  B.labHtml = function (m) {
    const st = m.plan.stages, eff = (m.ctx.D.productivity && m.ctx.D.productivity.efficiency && m.ctx.D.productivity.efficiency.value) || 0.85;
    const rows = st.map((s) => {
      const days = Math.max(0.1, s.end - s.start), crew = s.crew || (s.hrs > 0 ? Math.max(1, Math.round((s.hrs / (days * 8 * eff)) * 10) / 10) : 0);
      const labour = m.e.lines.filter((l) => s.est.includes(l.stage) && l.tag !== 'extras').reduce((a, l) => a + l.d, 0) / Math.max(1, st.filter((x) => x.est.some((k) => s.est.includes(k))).length);
      return { name: s.name, hrs: s.hrs || 0, crew, days: s.end - s.start, cost: labour };
    });
    const th = rows.reduce((a, r) => a + r.hrs, 0), tl = rows.reduce((a, r) => a + r.cost, 0);
    return `<table class="ovt"><thead><tr><th>${t('Etapas')}</th><th style="text-align:right">${t('Darbo val.')}</th><th style="text-align:right">${t('Brigada, žm.')}</th><th style="text-align:right">${t('Trukmė, d. d.')}</th><th style="text-align:right">${t('Darbo savikaina')}</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(t(r.name))}</td><td style="text-align:right">${fN(r.hrs, 0)}</td><td style="text-align:right">${r.crew ? fN(r.crew, 1) : '–'}</td><td style="text-align:right">${fN(r.days, 0)}</td><td style="text-align:right">${Eu(r.cost)}</td></tr>`).join('')}</tbody><tfoot><tr><td><b>${t('Iš viso')}</b></td><td style="text-align:right"><b>${fN(th, 0)}</b></td><td></td><td style="text-align:right"><b>${fN(m.plan.total, 0)}</b></td><td style="text-align:right"><b>${Eu(tl)}</b></td></tr></tfoot></table><p class="mu">${t('Valandos – iš sąmatos (kainyno h × kiekis), brigada – iš grafiko normų; trukmė su rinka +10 %.')}</p>`;
  };
  /** Ganto juosta: etapai, jų pradžia / pabaiga, priklausomybės (rodyklės), šalčio / šildymo žymos. */
  B.ganttHtml = function (m) {
    const st = m.plan.stages, cs = m.ctx.stages, W = 640, L = 190, H = 20, top = 22, tot = Math.max(1, m.plan.total, ...st.map((s) => s.end)), sx = (d) => L + ((W - L - 8) * d) / tot;
    const idx = new Map(cs.map((c, i) => [c.id, i]));
    let g = `<svg viewBox="0 0 ${W} ${top + st.length * H + 44}" width="100%" role="img" aria-label="${esc(t('Ganto grafikas'))}" style="max-width:100%">`;
    const step = tot > 400 ? 120 : tot > 200 ? 60 : 30;
    for (let d = 0; d <= tot; d += step) { const dd = S.wdDate(m.plan.startDate, d); g += `<line x1="${sx(d)}" y1="${top - 4}" x2="${sx(d)}" y2="${top + st.length * H}" stroke="#d0d4da" stroke-width=".6"/><text x="${sx(d) + 2}" y="12" font-size="9" fill="#6b7280">${dd.getFullYear()}-${String(dd.getMonth() + 1).padStart(2, '0')}</text>`; }
    st.forEach((s, i) => {
      const y = top + i * H, c = cs[i];
      g += `<text x="2" y="${y + 13}" font-size="10" fill="currentColor">${esc(t(s.name).slice(0, 30))}</text>`;
      if (s.ready < s.start) g += `<rect x="${sx(s.ready)}" y="${y + 6}" width="${Math.max(1, sx(s.start) - sx(s.ready))}" height="6" fill="#e3d3a8"><title>${esc(t('laukimas'))}</title></rect>`;
      g += `<rect x="${sx(s.start)}" y="${y + 3}" width="${Math.max(2, sx(s.end) - sx(s.start))}" height="${H - 8}" rx="3" fill="${s.heat > 0 ? '#e8590c' : s.cold > 0 ? '#5aa9e6' : '#3b6fb6'}"><title>${esc(t(s.name))}: ${Math.round(s.start)}–${Math.round(s.end)} d. d.</title></rect>`;
      if (s.crew) g += `<text x="${sx(s.end) + 3}" y="${y + 14}" font-size="8" fill="#374151">${fN(s.crew, 1)} ${esc(t('žm.'))}</text>`;
      ((c && c.deps) || []).forEach((dep) => { const j = typeof dep === 'number' ? dep : idx.get(dep); if (j == null || !st[j]) return; const e0 = st[j]; g += `<path d="M${sx(e0.end)} ${top + j * H + H / 2 - 1} L${sx(e0.end) + 4} ${top + j * H + H / 2 - 1} L${sx(s.start) - 3} ${y + H / 2 - 1}" stroke="#374151" stroke-width=".8" fill="none" marker-end="url(#ar)"/>`; });
    });
    // žiemos (gruod.–vas.) fonas ir brigadų lygiagretumas: Σ aktyvių etapų brigadų pagal darbo dieną
    const occ = []; for (let d = 0; d <= Math.ceil(tot); d += Math.max(1, Math.round(tot / 160))) occ.push([d, st.reduce((a, x) => a + (d >= x.start && d < x.end ? (x.crew || 0) : 0), 0)]);
    const mxo = Math.max(1, ...occ.map((o) => o[1])), by0 = top + st.length * H + 34;
    g += `<text x="2" y="${top + st.length * H + 16}" font-size="10" fill="currentColor">${esc(t('Brigadų užimtumas (žm.)'))} ≤ ${fN(mxo, 1)}</text><polyline fill="#cfe3f7" stroke="#3b6fb6" stroke-width=".8" points="${sx(0)},${by0} ${occ.map(([d, v]) => `${sx(d)},${by0 - (v / mxo) * 26}`).join(' ')} ${sx(occ[occ.length - 1][0])},${by0}"/>`;
    for (let d = 0; d <= tot; d++) { const dt = S.wdDate(m.plan.startDate, d), mo = dt.getMonth(); if ((mo === 11 || mo <= 1) && dt.getDate() <= 7 && (d === 0 || S.wdDate(m.plan.startDate, d - 1).getMonth() !== mo)) { const dEnd = Math.min(tot, d + 21); g += `<rect x="${sx(d)}" y="${top - 4}" width="${Math.max(1, sx(dEnd) - sx(d))}" height="${st.length * H + 4}" fill="#5aa9e6" opacity=".12"><title>${esc(t('Žiema – lėtesni lauko darbai'))}</title></rect>`; } }
    g += `<defs><marker id="ar" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L6 3L0 6z" fill="#374151"/></marker></defs></svg>`;
    return `<div style="overflow-x:auto">${g}</div><p class="mu">${t('Mėlyna – darbai, oranžinė – šildymo sezonas, šviesiai mėlyna – šaltis, smėlio – laukimas ir technologinės pertraukos (betono brandinimas, tinko / lyginamojo sluoksnio džiūvimas). Rodyklės – priklausomybės; šalia juostos – brigada; fone – žiemos mėnesiai; apačioje – brigadų lygiagretumas. Pradžia {d}.', { d: esc(dStr(new Date(m.plan.startDate))) })}</p>`;
  };
  /** Pirkimų sąrašas pagal etapus ir datas: kiekviena sąmatos medžiagų eilutė priskiriama pirmam grafiko etapui, kuris ją apima; „užsakyti iki“ = pradžia − pristatymo laikas. */
  const LEAD = { openings: 35, roof: 14, mep: 14, furniture: 28, facade: 10 };
  B.buy = function (m) {
    const st = m.plan.stages, used = new Set(), out = [];
    st.forEach((s) => {
      const start = S.wdDate(m.plan.startDate, s.start), lead = Math.max(...s.est.map((k) => LEAD[k] || 7), 7), by = s.est.map((k) => k + '');
      const ls = m.e.lines.filter((l) => by.includes(l.stage) && !used.has(l) && l.m > 0 && l.tag !== 'extras');
      ls.forEach((l) => used.add(l));
      if (!ls.length) return;
      const g = new Map(); ls.forEach((l) => { const k = l.id + '|' + l.unit; const r = g.get(k) || { id: l.id, name: l.name, unit: l.unit, qty: 0, m: 0, src: l.src }; r.qty += l.qty; r.m += l.m; g.set(k, r); });
      out.push({ stage: s.name, start, order: new Date(start.getTime() - lead * 864e5), lead, rows: [...g.values()], total: ls.reduce((a, l) => a + l.m, 0) });
    });
    return out;
  };
  B.buyHtml = function (m) {
    const B2 = B.buy(m); let tot = 0;
    return `<p><button type="button" class="btn sm" data-bpcsv="buy">CSV</button></p>` + B2.map((x) => { tot += x.total; return `<h4 style="margin:10px 0 2px">${esc(t(x.stage))} <span class="mu">${t('užsakyti iki {o} (pristatymas ≈ {l} d.), darbai prasideda {s}', { o: dStr(x.order), l: x.lead, s: dStr(x.start) })}</span></h4><table class="ovt"><tbody>${x.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(t(r.name))}${prl(r, r.m)}</td><td style="text-align:right">${fN(r.qty, r.qty < 10 ? 2 : 1)} ${esc(r.unit)}</td><td style="text-align:right">${Eu(r.m)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="3"><b>${t('Etapo pirkiniai')}</b></td><td style="text-align:right"><b>${Eu(x.total)}</b></td></tr></tfoot></table>`; }).join('') + `<p><b>${t('Pirkinių (medžiagų) suma')}: ${Eu(tot)}</b></p>`;
  };
  /** Savikaina vs kaina klientui: pagal sąmatos etapus; antkainis – N.Pro (Dokumentai → Statybininko įrankis). */
  B.costHtml = function (m) {
    const mk = N.Pro ? +N.Pro.s.markup || 0 : 0, on = !!(N.Pro && N.Pro.on);
    const rows = N.STAGES.filter((st) => st.key !== 'extras').map((st) => { const ls = m.e.lines.filter((l) => l.stage === st.key); return { name: stName(st.key), m: ls.reduce((a, l) => a + l.m, 0), d: ls.reduce((a, l) => a + l.d, 0), t: ls.reduce((a, l) => a + l.t, 0) }; }).filter((r) => r.t);
    const T = rows.reduce((a, r) => a + r.t, 0), cl = (v) => v * (1 + mk / 100);
    return `<table class="ovt"><thead><tr><th>${t('Etapas')}</th><th style="text-align:right">${t('Medžiagos')}</th><th style="text-align:right">${t('Darbai')}</th><th style="text-align:right">${t('Savikaina')}</th><th style="text-align:right">${t('Kaina klientui')}</th><th style="text-align:right">${t('Pelnas')}</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(r.name)}</td><td style="text-align:right">${Eu(r.m)}</td><td style="text-align:right">${Eu(r.d)}</td><td style="text-align:right">${Eu(r.t)}</td><td style="text-align:right">${Eu(cl(r.t))}</td><td style="text-align:right">${Eu(cl(r.t) - r.t)}</td></tr>`).join('')}</tbody><tfoot><tr><td><b>${t('Iš viso')}</b></td><td></td><td></td><td style="text-align:right"><b>${Eu(T)}</b></td><td style="text-align:right"><b>${Eu(cl(T))}</b></td><td style="text-align:right"><b>${Eu(cl(T) - T)}</b></td></tr></tfoot></table><p><button type="button" class="btn sm pri" data-bpoffer="1">${t('Pasiūlymo PDF su etapais')}</button> <span class="mu">${t('Savikaina pagal jūsų darbo įkainius')}: ${Eu(T - B.rates(m.e).reduce((a, r) => a + r.d, 0) + B.rates(m.e).reduce((a, r) => a + r.mine, 0))}</span></p><p class="mu">${t('Antkainis {k} % (Dokumentai → Statybininkas){x}. Savikaina – sąmatos suma su rinka +10 %.', { k: mk, x: on ? '' : ' – ' + t('įrankis išjungtas, rodoma pagal nustatytą antkainį') })}</p>`;
  };
  /* Pinigų srautas pagal mėnesius (savikaina ir kaina klientui). */
  B.cashHtml = function (m) {
    const c = S.cash(m.plan), mk = N.Pro ? +N.Pro.s.markup || 0 : 0;
    return `<div class="cashw">${c.svg}</div><table class="ovt"><thead><tr><th>${t('Mėnuo')}</th><th style="text-align:right">${t('Savikaina')}</th><th style="text-align:right">${t('Kaupiamoji')}</th><th style="text-align:right">${t('Kaina klientui')}</th><th style="text-align:right">${t('Kaupiamoji klientui')}</th></tr></thead><tbody>${c.months.map((r) => `<tr><td>${r.year}-${String(r.month + 1).padStart(2, '0')}</td><td style="text-align:right">${Eu(r.cost)}</td><td style="text-align:right">${Eu(r.cum)}</td><td style="text-align:right">${Eu(r.cost * (1 + mk / 100))}</td><td style="text-align:right">${Eu(r.cum * (1 + mk / 100))}</td></tr>`).join('')}</tbody></table><p class="mu">${t('Pinigų srautas – pagal etapų mokėjimo grafiką; antkainis {k} %.', { k: mk })}</p>`;
  };
  /* Mokėjimų grafikas (tipinė praktika, data/orders/mokejimai.json; ne teisinis patarimas): avansas, etapų mokėjimai po akto, sulaikyta dalis; klientui – su antkainiu. */
  const cashBase = B.cashHtml;
  B.cashHtml = function (m) {
    let h = cashBase.call(this, m), pay = null;
    try { const mk = N.Pro ? +N.Pro.s.markup || 0 : 0; pay = S.payments && N.PAY_TERMS ? S.payments(m.plan, { preset: 'tipinis', scale: 1 + mk / 100 }) : null; } catch (e) { N.reportError && N.reportError('simui.payments', e); }
    if (!pay) return h;
    const Eu = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €'), TT = N.PAY_TERMS.terms, src = [TT.advance, TT.stagePayment, TT.retention, TT.loan].map((x) => x.sources || []).reduce((a, b) => a.concat(b), []);
    h += `<h3 style="margin:10px 0 4px">${t('Mokėjimų grafikas (kliento mokėjimai)')}</h3><table class="ovt"><thead><tr><th>${t('Data')}</th><th>${t('Mokėjimas')}</th><th style="text-align:right">${t('Suma')}</th></tr></thead><tbody>${pay.events.map((e) => `<tr><td>${e.date.toLocaleDateString(N.LOCALE)}</td><td>${t(e.short)}${e.stage ? ' – ' + t(e.stage) : ''}</td><td style="text-align:right">${Eu(e.amount)}</td></tr>`).join('')}</tbody></table>`;
    h += `<p class="mu">${t('Avansas {a} %, sulaikoma {r} %, mokėjimas per {d} darbo d. po etapo akto. Rangovo didžiausia finansavimo spraga be paskolos: {g}.', { a: Math.round(pay.terms.advance * 100), r: Math.round(pay.terms.retention * 100), d: pay.terms.payDelay, g: Eu(pay.peakGap) })} <b>${t(pay.disclaimer)}</b></p><details><summary>${t('Šaltiniai')}</summary><ul class="mu">${src.map((x) => `<li><a href="${x.url}" target="_blank" rel="noopener">${t(x.t)}</a> (${x.date})</li>`).join('')}</ul></details>`;
    return h;
  };
  /* Darbo įkainių lentelė (€/val. pagal specialybę) – statybininkas gali keisti; saugoma N.Pro.s.rates (įmonės nustatymuose). Numatytasis = sąmatos įkainis (darbas € ÷ valandos). */
  const SPEC = [['found', 'Žemės ir betono darbai (betonuotojas)'], ['prep', 'Paruošiamieji, dokumentai'], ['shell', 'Mūrininkas / karkasininkas'], ['roof', 'Stogdengys'], ['openings', 'Langų ir durų montuotojas'], ['mep', 'Santechnikas / elektrikas'], ['facade', 'Fasadininkas'], ['interior', 'Apdailininkas (tinkuotojas, dažytojas)'], ['furniture', 'Baldų montuotojas'], ['landscape', 'Aplinkos darbininkas']];
  /* Darbo valandos kainos LT (€/val., kaina užsakovui su PVM) pagal darbų rūšį – intervalai su šaltiniais; naudojami „Darbo įkainių lentelėje“ palyginimui su sąmatos įkainiu (darbas ÷ valandos).
     Šaltiniai: paslaugos.lt (santechnikas į namus 15–30, vid. 22 €/val.; elektrikas nuo 10–15), dirba.lt / Sodra (statybininkų bruto atlyginimai: mūrininkai 1 600–2 200, tinkuotojai 1 500–2 100 €/mėn.),
     bobcatnuoma.eu (mini ekskavatorius su operatoriumi 40–65, ratinis 60–90, vikšrinis 70–120 €/val.), paslaugos.lt apdailos darbai. Kur šaltinis – mėnesinis bruto atlyginimas: ÷ 168 val. × 2,0–2,6 (režija, pelnas, PVM 21 %) –
     tai PRIELAIDA (preliminari), tikslinama su rangovu. */
  const TARIFF = {
    found: [19, 34, 'betonuotojas / žemės darbai (dirba.lt atlyginimai 1 600–2 200 € bruto ÷ 168 × 2,0–2,6; technika su operatoriumi 40–120 €/val. – bobcatnuoma.eu)', 'https://bobcatnuoma.eu/blog/kiek-kainuoja-zemes-darbai-lietuvoje-ekskavatoriaus-bobcat-ir-kitos-technikos-nuomos-kaina/'],
    prep: [20, 45, 'projektuotojai, geodezininkai (prielaida)', ''],
    shell: [19, 34, 'mūrininkas / karkasininkas (dirba.lt: mūrininkai 1 600–2 200 € bruto ÷ 168 × 2,0–2,6) – prielaida', 'https://www.dirba.lt/paieska/murininkams'],
    roof: [20, 35, 'stogdengys (viešų valandinių kainų nerasta; analogas mūrininkui) – prielaida', ''],
    openings: [20, 32, 'langų ir durų montuotojas (prielaida pagal montavimo paslaugas 125–295 € už langą)', 'https://paslaugos.lt/stoglangiu-montavimas'],
    mep: [15, 30, 'santechnikas 15–30 €/val. (vid. 22), elektrikas 15–30 – paslaugos.lt', 'https://paslaugos.lt/santechnikas-i-namus/vilniuje'],
    facade: [18, 32, 'tinkuotojas / fasadininkas (dirba.lt: tinkuotojai 1 500–2 100 € bruto ÷ 168 × 2,0–2,6)', 'https://www.dirba.lt/statybininkai'],
    interior: [15, 28, 'apdailininkas, plytelių klojėjas (paslaugos.lt: nuo 17 € pirmą valandą, vid. apdailos darbai ≈ 11 € senas; statybos skelbimai 10–15 €/val. neto)', 'https://paslaugos.lt/'],
    furniture: [15, 28, 'baldų montuotojas (prielaida)', ''],
    landscape: [12, 25, 'bendri statybos darbininkai 10–15 €/val. (skelbimai) → kaina užsakovui; technika su operatoriumi 40–90 €/val.', 'https://bobcatnuoma.eu/'],
  };
  B.tariff = TARIFF;
  B.rates = function (e) {
    const R = (N.Pro && N.Pro.s && N.Pro.s.rates) || {};
    return SPEC.map(([k, name]) => { const ls = e.lines.filter((l) => l.stage === k), h = ls.reduce((a, l) => a + l.h, 0), d = ls.reduce((a, l) => a + l.d, 0), imp = h > 0 ? d / h : 0, own = +R[k] > 0 ? +R[k] : null; return { k, name, h, d, imp, own, mine: own != null ? own * h : d }; }).filter((r) => r.h > 0 || r.d > 0);
  };
  B.ratesHtml = function (m) {
    const rows = B.rates(m.e), td = rows.reduce((a, r) => a + r.d, 0), tm = rows.reduce((a, r) => a + r.mine, 0);
    const hE = m.e.lines.filter((l) => l.tag !== 'extras').reduce((a, l) => a + l.h, 0), hG = m.plan.stages.reduce((a, x) => a + (x.hrs || 0), 0);
    const tf = (k) => B.tariff[k] || [0, 0, '', ''], tfCell = (r) => { const T0 = tf(r.k), v = r.own != null ? r.own : r.imp, st = v < T0[0] ? '↓' : v > T0[1] ? '↑' : '✓'; return `${T0[0]}–${T0[1]} ${st}`; };
    const prl0 = t('Rinkos tarifai – preliminarūs intervalai (kaina užsakovui su PVM); ✓ – įkainis intervale, ↑ / ↓ – virš / žemiau. Šaltiniai – užvedus pelę ant intervalo.');
    return `<table class="ovt"><thead><tr><th>${t('Specialybė / etapai')}</th><th style="text-align:right">${t('Darbo val.')}</th><th style="text-align:right">${t('Sąmatos €/val.')}</th><th style="text-align:right">${t('Rinka LT, €/val.')}</th><th style="text-align:right">${t('Jūsų €/val.')}</th><th style="text-align:right">${t('Darbas pagal sąmatą')}</th><th style="text-align:right">${t('Darbas pagal jūsų įkainį')}</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(t(r.name))}</td><td style="text-align:right">${fN(r.h, 0)}</td><td style="text-align:right">${fN(r.imp, 1)}</td><td style="text-align:right" title="${esc(tf(r.k)[2])}">${tfCell(r)}</td><td style="text-align:right"><input type="number" min="0" step="0.5" data-bprate="${r.k}" value="${r.own != null ? r.own : ''}" placeholder="${fN(r.imp, 1)}" style="width:70px;text-align:right"></td><td style="text-align:right">${Eu(r.d)}</td><td style="text-align:right">${Eu(r.mine)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="5"><b>${t('Iš viso')}</b></td><td style="text-align:right"><b>${Eu(td)}</b></td><td style="text-align:right"><b>${Eu(tm)}</b></td></tr></tfoot></table><p class="mu">${t('Valandos: sąmata {a} val. = grafikas {b} val.', { a: fN(hE, 0), b: fN(hG, 0) })}${Math.abs(hE - hG) <= Math.max(1, hE * 0.02) ? ' ✓' : ' ⚠'}. ${prl0}</p><p class="mu">${t('Palikus tuščią – naudojamas sąmatos įkainis (darbas ÷ valandos). Jūsų įkainiai keičia tik šią lentelę ir savikainą „Savikaina ir kaina klientui“ skiltyje – sąmata ir kaina vartotojui nesikeičia.')}</p>`;
  };
  document.addEventListener('change', (ev) => {
    const i = ev.target; if (!i || !i.matches || !i.matches('input[data-bprate]') || !N.Pro) return;
    N.Pro.s.rates = Object.assign({}, N.Pro.s.rates || {}); const v = parseFloat(i.value);
    if (v > 0) N.Pro.s.rates[i.dataset.bprate] = v; else delete N.Pro.s.rates[i.dataset.bprate];
    if (N.Pro.save) N.Pro.save();
    document.querySelectorAll('[data-bpb]').forEach((b) => { if (b.dataset.bpb === 'rates' || b.dataset.bpb === 'cost') b.dataset.done = ''; });
    const box = i.closest('.bpb'); if (box) { try { const m = B.model(A); m.p = A.p; box.innerHTML = B.ratesHtml(m); box.dataset.done = String(A.p._rev); } catch (e) { /* be atnaujinimo */ } }
  });
  /** Pasiūlymo PDF su etapais (kaina klientui = savikaina × (1 + antkainis); be lietuviškų diakritikų – paprastas Helvetica). */
  const ASC = (x) => String(x).replace(/[ąčęėįšųūžĄČĘĖĮŠŲŪŽ²³×–—„“…]/g, (c) => ({ ą: 'a', č: 'c', ę: 'e', ė: 'e', į: 'i', š: 's', ų: 'u', ū: 'u', ž: 'z', Ą: 'A', Č: 'C', Ę: 'E', Ė: 'E', Į: 'I', Š: 'S', Ų: 'U', Ū: 'U', Ž: 'Z', '²': '2', '³': '3', '×': 'x', '–': '-', '—': '-', '„': '"', '“': '"', '…': '...' }[c] || c));
  B.offerPdf = async function (app) {
    if (!window.jspdf) await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'vendor/jspdf.umd.min.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
    const m = B.model(app); m.p = app.p; const mk = N.Pro ? +N.Pro.s.markup || 0 : 0, s0 = N.Pro ? N.Pro.s : {}, { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' }), M = (v) => ASC(N.fmtMoney(v));
    let y = 18; doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text(ASC(s0.company || 'Statybos pasiulymas'), 14, y); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); if (s0.contacts) { doc.text(ASC(s0.contacts), 14, y); y += 5; }
    doc.text(ASC(`${app.p.name || 'Namas'} - ${new Date().toLocaleDateString(N.LOCALE)}; galioja ${s0.validity || 30} d.`), 14, y); y += 9;
    const st = m.plan.stages, rows = N.STAGES.filter((x) => x.key !== 'extras').map((x) => { const ls = m.e.lines.filter((l) => l.stage === x.key), tt0 = ls.reduce((a, l) => a + l.t, 0); const sc = st.filter((q) => q.est.includes(x.key)); return { name: stName(x.key), v: tt0 * (1 + mk / 100), from: sc.length ? S.wdDate(m.plan.startDate, Math.min(...sc.map((q) => q.start))) : null, to: sc.length ? S.wdDate(m.plan.startDate, Math.max(...sc.map((q) => q.end))) : null }; }).filter((r) => r.v > 0);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text('Etapas', 14, y); doc.text('Darbai nuo - iki', 100, y); doc.text('Kaina su PVM', 196, y, { align: 'right' }); y += 2; doc.line(14, y, 196, y); y += 5; doc.setFont('helvetica', 'normal');
    rows.forEach((r) => { doc.text(ASC(r.name), 14, y); if (r.from) doc.text(`${dStr(r.from)} - ${dStr(r.to)}`, 100, y); doc.text(M(r.v), 196, y, { align: 'right' }); y += 6; });
    const tot = rows.reduce((a, r) => a + r.v, 0); y += 1; doc.line(14, y, 196, y); y += 6; doc.setFont('helvetica', 'bold'); doc.text('Iš viso', 14, y); doc.text(M(tot), 196, y, { align: 'right' }); y += 8; doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
    const U = N.PriceUnc, pre = U ? m.e.lines.filter((l) => U.isPrelim(l)).reduce((a, l) => a + l.t, 0) / (m.e.total || 1) : 0;
    doc.text(ASC(`Statybos trukme apie ${fN(m.plan.total, 0)} darbo dienu (su rinka +10 %). Preliminarios kainos sudaro ${fN(pre * 100, 1)} % sumos (intervalas -15...+30 %) - tikslinama sudarant sutarti.`), 14, y, { maxWidth: 182 });
    doc.save('pasiulymas-su-etapais.pdf'); return { rows: rows.length, total: tot };
  };
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-bpoffer]'); if (b && A.p) B.offerPdf(A).catch((x) => { if (A.toast) A.toast(String(x.message || x)); }); });

  const SECT = [['mat', 'Medžiagų žiniaraštis pagal etapus (m³, m², vnt.)', 'matHtml'], ['lab', 'Darbo valandos ir brigados', 'labHtml'], ['gantt', 'Grafikas (Ganto juosta su priklausomybėmis)', 'ganttHtml'], ['buy', 'Pirkimų sąrašas pagal etapus ir datas', 'buyHtml'], ['cost', 'Savikaina ir kaina klientui', 'costHtml'], ['cash', 'Pinigų srautas pagal mėnesius', 'cashHtml'], ['rates', 'Darbo įkainių lentelė (€/val.)', 'ratesHtml']];
  B.html = function (app) {
    return `<div class="bpack builder-only" style="margin-top:14px"><h3>${t('Statybininko kiekiai ir darbai')}</h3><p class="mu">${t('Tik statybininko versijoje; skaičiai – iš tos pačios sąmatos ir grafiko, projektas nesikeičia.')}</p>${SECT.map(([k, l]) => `<details class="simd" data-bp="${k}"><summary>${esc(t(l))}</summary><div class="bpb" data-bpb="${k}"></div></details>`).join('')}</div>`;
  };
  /** CSV (kabliataškis, UTF-8 su BOM): žiniaraštis arba pirkimų sąrašas – data-bpcsv="mat|buy". */
  B.csv = function (app, kind) {
    const m = B.model(app); m.p = app.p; const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"', R = [];
    if (kind === 'buy') { R.push(['Etapas', 'Užsakyti iki', 'Darbai prasideda', 'Kodas', 'Pavadinimas', 'Kiekis', 'Vnt.', 'Medžiagos, €']); B.buy(m).forEach((x) => x.rows.forEach((r) => R.push([t(x.stage), dStr(x.order), dStr(x.start), r.id, t(r.name), Math.round(r.qty * 100) / 100, r.unit, Math.round(r.m * 100) / 100]))); }
    else { R.push(['Etapas', 'Kodas', 'Pavadinimas', 'Kiekis', 'Vnt.', 'Medžiaga, €', 'Darbas, €', 'Darbo val.']); B.materials(m.e).forEach((g) => g.rows.forEach((r) => R.push([g.name, r.id, t(r.name), Math.round(r.qty * 100) / 100, r.unit, Math.round(r.m * 100) / 100, Math.round(r.d * 100) / 100, Math.round(r.h * 10) / 10]))); }
    return '\ufeff' + R.map((r) => r.map(q).join(';')).join('\r\n');
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-bpcsv]'); if (!b || !A.p) return;
    const url = URL.createObjectURL(new Blob([B.csv(A, b.dataset.bpcsv)], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
    a.href = url; a.download = (b.dataset.bpcsv === 'buy' ? 'pirkimai-pagal-etapus' : 'medziagu-ziniarastis') + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
  document.addEventListener('toggle', (ev) => {
    const d0 = ev.target; if (d0 && d0.matches && d0.matches('details[data-lvdiff]') && d0.open && A.p) { const bx = d0.querySelector('.lvd'); if (bx && bx.dataset.done !== String(A.p._rev)) { try { bx.innerHTML = N.Levels.diffHtml(A.p); bx.dataset.done = String(A.p._rev); } catch (e) { bx.innerHTML = `<p class="warn">${esc(String(e.message || e))}</p>`; } } return; }
    const d = ev.target; if (!d || !d.matches || !d.matches('details[data-bp]') || !d.open) return;
    const box = d.querySelector('.bpb'); if (!box || box.dataset.done === String(A.p && A.p._rev)) return;
    try {
      const m = B.model(A); m.p = A.p; const f = SECT.find((x) => x[0] === d.dataset.bp);
      box.innerHTML = B[f[2]](m); box.dataset.done = String(A.p._rev);
    } catch (e) { box.innerHTML = `<p class="warn">${esc(String(e.message || e))}</p>`; }
  }, true);

  /* Kokybės lygis viršutinėje juostoje (visada matomas, taip pat pradžios santraukoje): <select id="lvsel"> prieš biudžetą; sinchronizuojamas su p.ui.quality per A.renderWallet */
  const lvSelSync = () => {
    const w = document.getElementById('wallet'); if (!w || !N.Levels) return;
    let sel = document.getElementById('lvsel');
    if (!sel) {
      sel = document.createElement('select'); sel.id = 'lvsel'; sel.className = 'btn sm'; sel.setAttribute('aria-label', t('Kokybės lygis')); sel.title = t('Kokybės lygis: Ekonomiškai / Optimaliai / Premium / Rinksiuosi pats');
      sel.style.cssText = 'max-width:120px;margin-right:4px;font-size:12px;padding:4px 6px';
      sel.innerHTML = N.Levels.MODES.map(([k, l]) => `<option value="${k}">${esc(t(l))}</option>`).join('');
      sel.addEventListener('change', () => { if (A.p) { const r = N.Levels.set(A, sel.value); if (r && A.toast) A.toast(r.mode === 'own' ? t('Pasirinkimai lieka jūsų') : t('Kokybės lygis: {l} – kaina ir trukmė perskaičiuotos', { l: t(N.Levels.LABEL[r.mode]) })); } });
      w.parentNode.insertBefore(sel, w);
    }
    const m = A.p ? N.Levels.mode(A.p) : 'own'; if (sel.value !== m) sel.value = m;
    sel.hidden = !A.p;
  };
  const rw0 = A.renderWallet;
  A.renderWallet = function () { const r = rw0.apply(this, arguments); try { lvSelSync(); } catch (e) { /* be juostos */ } return r; };
  const css = `
.prl{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:9px;background:#fff1d6;color:#8a5a00;font-size:11px;font-weight:600;white-space:nowrap}.prlbox{margin-top:12px}
.prl{display:inline-block;font:600 10px/1.5 Inter,sans-serif;color:light-dark(#6b7280,#9aa0aa);background:light-dark(#eceef1,#262a31);border-radius:6px;padding:0 5px;vertical-align:1px;letter-spacing:.02em}
.simmc{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.simmc div{background:var(--soft2);border-radius:12px;padding:9px 12px;border:1px solid var(--line)}
.simmc span{font:700 11px Inter,sans-serif;color:var(--mut)}
.simmc b{display:block;font:800 15px/1.25 Archivo,sans-serif;font-stretch:108%;white-space:nowrap}
.simmc em{font-style:normal;font-size:12.5px;color:var(--ink2)}
.simmc p{grid-column:1/-1;margin:0;font-size:12px;color:var(--mut)}
.mitl{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.smit{display:flex;gap:8px;align-items:flex-start;font-size:13px;cursor:pointer}
.smit input{margin-top:3px;flex:none}
.smit em{font-style:normal;font-weight:600;color:var(--ink2);font-size:12px}
.smit small{display:block;color:var(--mut);font-size:12px}
.gantt .gidl{stroke:light-dark(#9aa0aa,#6b7280);stroke-width:1.2;stroke-dasharray:1.5 2.5}
.gantt .gwt{fill:light-dark(#e3d3a8,#5a4a23)}
.gantt .gtw{fill:#5aa9e6}
.glg span{white-space:nowrap;margin-right:8px}
.seql{display:flex;flex-direction:column;gap:3px;margin-top:6px}
.seqi{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12.5px;padding:2px 4px;border-radius:6px}
.seqi.bad{background:light-dark(#fff1e8,#3a2216)}
.seqi .btn{min-height:24px;padding:0 7px}
.seqr .flash{outline:2px solid var(--acc);border-radius:6px}
.seqw a{font-weight:600}
.gantt .gord{stroke:#fff;stroke-width:.8}.gantt .gord-laukia{fill:#9aa0aa}.gantt .gord-uzsakyta{fill:#e8710a}.gantt .gord-pristatyta{fill:#1e9e5a}
.ordlg span{white-space:nowrap;margin-right:8px}.ordlg i{display:inline-block;width:8px;height:8px;transform:rotate(45deg);margin-right:4px}.ordlg .ol-laukia{background:#9aa0aa}.ordlg .ol-uzsakyta{background:#e8710a}.ordlg .ol-pristatyta{background:#1e9e5a}
.glg i{display:inline-block;width:14px;height:8px;border-radius:2px;margin:0 3px 0 0;vertical-align:0}
.glg .lg-b{background:light-dark(#c9d1ff,#2b3570)}.glg .lg-i{border-top:2px dotted #9aa0aa;height:0}.glg .lg-q{background:light-dark(#e3d3a8,#5a4a23);height:5px}.glg .lg-w{border:1.5px dashed #5aa9e6}
details.simd{margin-top:10px;font-size:13px}
.simphase{margin:2px 0 6px;font-size:13px;color:#2f5d8a;min-height:1.2em}.cashw svg{display:block}.kpi div{min-width:0}.kpi-dur b{font-size:17px}.kpi b{overflow:hidden;text-overflow:ellipsis}
.simbig{margin:8px 0 2px}.simbig .big{min-height:52px;font-size:19px;letter-spacing:.01em}
.cashd .lines div{display:grid;grid-template-columns:1fr auto auto;gap:10px}
.gantt .cc,.cash .cc{stroke:#e8590c}
details.simd summary{cursor:pointer;font-weight:600}
`;
  const st = document.createElement('style');
  st.id = 'simui-css';
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
})();
