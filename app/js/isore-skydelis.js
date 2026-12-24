/* N.Isore skydelio dalys (X / Išorė): jungiamos prie daikto skydelio (dukart paspaudus) per N.ItemPanel.register (app/js/ui-item.js).
   Dalys:
     isore-stogas   (kind 'roof')       – stogo forma, danga (gaminiai), stoglangiai / kukulės, kaminai, latakai ir lietvamzdžiai, turėklai, priestatai
     isore-fasadas  (kind 'facadeZone', 'wall') – fasado zonos medžiaga (gaminiai)
     isore-vartai   (kind 'opening', garažo vartai) – plokščių tipas, stiklo juosta, spalva
     isore-tvora    (kind 'siteobj', tvora) – tvoros gaminys (šeima + aukštis; kaina – gaminio orientacinė)
   Kainos pokytis rodomas prieš patvirtinimą (N.Isore.delta.*); pakeitimas – vienas N.App.commit(). Duomenys kraunami tingiai (N.Isore.load). */
(function () {
  const N = window.N;
  if (!N || !N.ItemPanel || !N.Isore) return;
  const I = N.Isore;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = N.esc || ((s) => String(s));
  const eur = (v) => (v == null ? '–' : N.fmtN ? N.fmtN(v, 0) + ' €' : Math.round(v) + ' €');
  const sgn = (v) => (v > 0 ? '+' : '') + eur(v);
  const A = () => N.App;
  const ST = { wf: {}, arn: {}, key: '', msg: '', roof: { ckind: null, row: null, col: 0 }, fac: { fkind: null, row: null, col: 0, scope: 'zone' }, fence: { row: null }, sky: 'sky-78x118', chim: 'brick', att: { kind: 'balcony' }, eq: { kind: 'heatpump', side: 'S', var: 'balta' }, ar: { type: 'balcony', variant: null, side: 'S', corner: 'SE' } };

  /* ---------- bendri ---------- */
  const selKey = (s) => [s.kind, s.id || s.key || '', s.role || ''].join('|');
  function fresh(sel) { const k = selKey(sel); if (ST.key !== k) { ST.key = k; ST.msg = ''; ST.roof = { ckind: null, row: null, col: 0 }; ST.fac = { fkind: ST.fac.fkind, row: null, col: 0, scope: 'zone' }; ST.fence = { row: null }; } }
  const loadMemo = {};
  /** true – duomenys yra; kitaip paleidžia krovimą ir perpiešia skydelį. */
  function need(kind) {
    if (I.loaded(kind)) return true;
    if (!loadMemo[kind]) loadMemo[kind] = I.load(kind).then(() => { N.ItemPanel.refresh(); }, () => { loadMemo[kind] = null; });
    return false;
  }
  const loading = () => `<p class="mu">${esc(t('Kraunami gaminių duomenys…'))}</p>`;
  const msg = () => (ST.msg ? `<p class="note" role="status">${esc(ST.msg)}</p>` : '');
  const opt = (v, label, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(label)}</option>`;
  const sw = (hex) => (hex ? `<span style="display:inline-block;width:.9em;height:.9em;border-radius:50%;background:${esc(hex)};border:1px solid #0003;vertical-align:-.1em"></span> ` : '');
  const price = (id) => { const pr = I.products.price(id); return pr ? pr : null; };
  const done = (text) => { ST.msg = text || ''; A().commit(); return true; };

  /** Eilučių (core/facade.js roofLines formatas) kaina € pagal kainyną. */
  function linesCost(L) { const PB = N.Core && N.Core.PriceBook; if (!PB) return null; return L.reduce((a, l) => { const u = PB.get(l.code) ? PB.unit(l.code, l.mult || 1).t : 0; return a + u * l.qty; }, 0); }
  const KIND_LT = {
    plaster: 'Tinkas', clinker: 'Klinkeris / plyta', wood: 'Mediena', thermowood: 'Terminė mediena', 'fibre-cement': 'Fibrocementas', stone: 'Akmuo', metal: 'Metalo kasetės', hpl: 'HPL plokštės',
    concrete: 'Betoninės čerpės', ceramic: 'Keraminės čerpės', 'metal-tile': 'Plieninės čerpės', 'standing-seam': 'Falcinė skarda', profile: 'Profiliuota skarda', 'bitumen-shingle': 'Bituminės čerpelės', membrane: 'Membrana', green: 'Žaliasis stogas',
  };
  const kindsOf = (rows) => { const o = []; rows.forEach((r) => { if (!o.includes(r.kind)) o.push(r.kind); }); return o; };

  /** Gaminio pasirinkimo blokas: rūšis → gaminys → spalva; grąžina HTML. cfg – ST.roof arba ST.fac; set='facade'|'roof' */
  function productPicker(set, cfg, kindKey, rowKey, filter) {
    const rows = I.products.rows(set).filter((r) => (r.colors || []).length || set === 'roof').filter(filter || (() => true));
    const ks = kindsOf(rows);
    if (!cfg[kindKey] || !ks.includes(cfg[kindKey])) cfg[kindKey] = ks[0];
    const inK = rows.filter((r) => r.kind === cfg[kindKey]);
    if (!cfg[rowKey] || !inK.some((r) => r.id === cfg[rowKey])) { cfg[rowKey] = (inK.find((r) => price(r.id)) || inK[0] || {}).id; cfg.col = 0; }
    const row = inK.find((r) => r.id === cfg[rowKey]) || null;
    let h = `<label class="f">${esc(t('Rūšis'))}<select data-act="${set}-kind">${ks.map((k) => opt(k, t(KIND_LT[k] || k), k === cfg[kindKey])).join('')}</select></label>`;
    h += `<label class="f">${esc(t('Gaminys'))}<select data-act="${set}-row">${inK.map((r) => { const pr = price(r.id); return opt(r.id, (r.maker && !/nenurodytas/.test(r.maker) ? r.maker + ' ' : '') + (r.series || r.name) + ' – ' + (pr ? Math.round(pr.total) + ' €/m²' + (pr.assumed ? '*' : '') : t('be kainos')), r.id === cfg[rowKey]); }).join('')}</select></label>`;
    if (row && (row.colors || []).length) h += `<label class="f">${esc(t('Spalva'))}<select data-act="${set}-col">${row.colors.map((c, i) => opt(i, c.name, i === cfg.col)).join('')}</select></label>`;
    return { html: h, row };
  }

  /* ================= STOGAS ================= */
  function roofRec(p, id) { return N.Core && N.Core.roofs ? N.Core.roofs.list(p).find((r) => r.id === id) : null; }
  function drainage(p) {
    const g = N.Core && N.Core.facade && N.Core.facade.gutters ? N.Core.facade.gutters(p) : null;
    let valley = 0;
    try { const q = N.RoofGeo.quantities(p); valley = (q && q.main && q.main.valley) || 0; } catch (e) { /* senas tipas */ }
    return g ? { eave: g.eave, runs: g.runs.length, pipes: g.pipes, drains: g.drains, valley } : null;
  }
  function renderRoof(sel, p) {
    fresh(sel);
    const rec = roofRec(p, sel.id);
    if (!rec) return '';
    const pitched = !!(rec.rec && rec.rec.pitched) || (N.ROOF_TYPES[rec.type] || {}).pitched;
    let h = msg();
    /* atskiri stogai ir galų forma (ta pati paskirtis, kaip plano skirtuko „Stogas“ skydelyje) */
    h += `<h3>${esc(t('Atskiri stogai'))}</h3><div class="row"><button class="btn" data-act="rpadd" data-rpadd="1">${esc(t('Pridėti atskirą stogą'))}</button></div>`;
    { const RGm = N.RoofGeo, rr = RGm && RGm.model(p).roofs.find((x) => x.id === sel.id), ends = rr ? (rr.edges || []).filter((e) => e.isEnd) : [];
      if (rr && rr.pitched && (rr.type === 'gable') && ends.length) { const modes = ends.map((e) => e.mode), curm = modes.every((x) => x === modes[0]) ? modes[0] : ''; h += `<h3>${esc(t('Galų forma'))}</h3><div class="chips">` + [['gable', 'Frontonai'], ['half', 'Pusvalmiai (nupjauti frontonai)'], ['slope', 'Valmas (šlaitai)']].map(([k, n]) => `<button class="chip${curm === k ? ' on' : ''}" data-act="rends" data-id="${k}">${esc(t(n))}</button>`).join('') + '</div>'; } }
    /* forma */
    const cur = I.roofs.currentForm(p, sel.id);
    h += `<h3>${esc(t('Stogo forma'))}</h3><div class="chips">` + I.roofs.forms().map((f) => {
      const s = I.roofs.suitable(p, f.id, sel.id);
      return `<button class="chip${f.id === cur ? ' on' : ''}" data-act="form" data-id="${esc(f.id)}"${s.ok ? '' : ' disabled'} title="${esc(s.ok ? f.note || '' : s.why)}">${esc(f.name)}</button>`;
    }).join('') + '</div>';
    if (ST.pend && ST.pend.sel === selKey(sel) && ST.pend.type === 'form') {
      const d = I.delta.form(p, ST.pend.id, { roofId: sel.id });
      h += `<p class="note">${esc(t('Pasirinkta forma'))}: <b>${esc((I.roofs.form(ST.pend.id) || {}).name || '')}</b> · ${esc(t('kainos pokytis'))}: <b>${d.ok ? sgn(d.delta) : '–'}</b></p><button class="btn" data-act="form-apply">${esc(t('Taikyti formą'))}</button> <button class="btn" data-act="pend-cancel">${esc(t('Atšaukti'))}</button>`;
    }
    /* danga */
    if (pitched) {
      h += `<h3>${esc(t('Stogo danga (gaminiai)'))}</h3>`;
      if (!need('roof')) h += loading();
      else {
        const pk = productPicker('roof', ST.roof, 'ckind', 'row', (r) => !/membrane|green/.test(r.kind));
        h += pk.html;
        if (pk.row) {
          const mp = pk.row.minPitch && pk.row.minPitch.deg;
          const R = N.RoofGeo.roofObj(p, sel.id), pitch = R && N.RoofGeo.effPitch ? null : null;
          const ref = I.products.ensure(pk.row.id, ST.roof.col);
          const d = ref ? I.delta.cover(p, ref, { roofId: sel.id }) : null;
          h += `<p class="mu">${mp != null ? esc(t('Mažiausias nuolydis') + ': ' + mp + '°') : ''} ${pk.row.minPitch && pk.row.minPitch.source ? `<a href="${esc(pk.row.minPitch.source)}" target="_blank" rel="noopener">${esc(t('šaltinis'))}</a>` : ''}</p>`;
          h += d && d.ok ? `<p class="note">${esc(t('Kainos pokytis'))}: <b>${sgn(d.delta)}</b></p>` : `<p class="note">${esc(d ? d.why : t('Šiam gaminiui kainos nėra'))}</p>`;
          h += `<button class="btn" data-act="cover-apply"${ref ? '' : ' disabled'}>${esc(t('Taikyti dangą'))}</button>`;
        }
      }
    }
    /* stoglangiai / kukulės */
    if (pitched) {
      h += `<h3>${esc(t('Stoglangiai ir kukulės'))}</h3>`;
      const L = I.windows.list(p);
      h += L.length ? '<ul class="mu">' + L.map((w) => `<li>${esc(w.name)} <button class="btn sm" data-act="win-del" data-id="${esc(w.id)}">${esc(t('Šalinti'))}</button></li>`).join('') + '</ul>' : `<p class="mu">${esc(t('Nėra'))}</p>`;
      h += `<label class="f">${esc(t('Tipas'))}<select data-act="sky">${I.windows.presets().map((x) => opt(x.preset, x.name, x.preset === ST.sky)).join('')}</select></label><button class="btn" data-act="win-add">${esc(t('Pridėti'))}</button>`;
      /* skaitiniai parametrai (nebūtini): vieta plane x, y – tiksli (kukulė pastumiama šlaitu, kol telpa); kukulės ir lango matmenys – cm */
      const WF = [['x', 'Vieta plane x, cm'], ['y', 'Vieta plane y, cm'], ['w', 'Kukulės / lango plotis, cm'], ['hf', 'Priekinės sienelės aukštis, cm'], ['ww', 'Lango plotis, cm'], ['wh', 'Lango aukštis, cm'], ['wsill', 'Palangė nuo kukulės grindų, cm'], ['dp', 'Kukulės stogelio nuolydis, °']];
      h += `<details class="mu"><summary>${esc(t('Tikslūs matmenys ir vieta'))}</summary>` + WF.map(([k, n]) => `<label class="f">${esc(t(n))}<input type="number" step="5" data-act="win-f" data-k="${k}" value="${ST.wf[k] != null ? esc(ST.wf[k]) : ''}"></label>`).join('') + '</details>';
      /* kaminai */
      if (sel.id === 'main') {
      h += `<h3>${esc(t('Kaminai'))}</h3>`;
      const C = I.chimneys.list(p);
      h += C.length ? '<ul class="mu">' + C.map((c) => `<li>${esc(c.kind)} ${c.w}×${c.d} cm · ${c.info ? esc(t('virš stogo') + ' ' + c.info.height + ' cm') : ''} <button class="btn sm" data-act="chim-del" data-id="${esc(c.id)}">${esc(t('Šalinti'))}</button></li>`).join('') + '</ul>' : `<p class="mu">${esc(t('Nėra'))}</p>`;
      h += `<label class="f">${esc(t('Kamino tipas'))}<select data-act="chim">${I.chimneys.kinds().map((k) => opt(k.kind, k.name, k.kind === ST.chim)).join('')}</select></label><button class="btn" data-act="chim-add">${esc(t('Pridėti kaminą'))}</button>`;
      { const AR = N.IsoreArch, ex = p.exterior || {}, chip = (act, id, on, lab) => `<button class="chip${on ? ' on' : ''}" data-act="${act}" data-id="${esc(id)}">${esc(t(lab))}</button>`;
        const sr = ex.snowRoof || null, rl = ex.roofLadder || null, cost = (re) => linesCost((AR.lines(p) || []).filter((l) => re.test(l.code)));
        h += `<h3>${esc(t('Sniego užtvarai ant stogo'))}</h3><div class="chips">` + chip('snowroof', '', !sr, 'Nėra') + Object.keys(AR.SNOW_STYLES).map((k) => chip('snowroof', k, sr && sr.style === k, AR.SNOW_STYLES[k][0])).join('') + '</div>';
        if (sr) { const c = cost(/STD-25/); h += `<p class="mu">${esc(t('Karnizo ilgis') + ': ' + AR.eaveLength(p).toFixed(1).replace('.', ',') + ' m')}${c ? ' · ' + esc(t('Kaina') + ': ~' + eur(c) + ' (' + t('prielaida – tikslinama') + ')') : ''}</p>`; }
        h += `<h3>${esc(t('Stogo lipynė'))}</h3><div class="chips">` + chip('roofladder', '', !rl, 'Nėra') + Object.keys(AR.LADDER_STYLES).map((k) => chip('roofladder', k, rl && rl.style === k, AR.LADDER_STYLES[k][0])).join('') + '</div>';
        if (rl) { const lad = AR.roofLadder(p); h += `<p class="mu">${lad ? esc(t('Ilgis') + ': ' + lad.len.toFixed(1).replace('.', ',') + ' m (' + t('šlaite su kaminu arba nuo įėjimo nutolusiame šlaite') + ')') : esc(t('Tinkamo šlaito nėra'))}</p>`; } }
      }
    }
    /* latakai */
    if (sel.id === 'main') {
      const D = drainage(p);
      if (D) h += `<h3>${esc(t('Latakai ir lietvamzdžiai (automatiškai)'))}</h3><p class="mu">${esc(t('Karnizų latakai') + ': ' + (N.fmtN ? N.fmtN(D.eave, 1) : D.eave) + ' m · ' + t('ruožų') + ': ' + D.runs + ' · ' + t('lietvamzdžių') + ': ' + D.pipes + (D.drains ? ' · ' + t('įlajų') + ': ' + D.drains : '') + (D.valley ? ' · ' + t('slėnių latakai') + ': ' + (N.fmtN ? N.fmtN(D.valley, 1) : D.valley) + ' m' : ''))}</p><p class="mu">${esc(t('Išdėstymas pagal stogo formą: vienas lietvamzdis ne dažniau kaip kas 10 m latako, slėniai – iš stogo modelio.'))}</p>`;
    }
    /* turėklai */
    if (rec.finish === 'terrace' || (rec.rec && rec.rec.finish === 'terrace') || rec.type === 'terrace') {
      const cur2 = (p.exterior || {}).railing || 'glass';
      h += `<h3>${esc(t('Stogo terasos turėklai'))}</h3><div class="chips">` + I.railings.styles().map((s) => { const m = need('railings') ? I.railings.medianPerM(s) : null; return `<button class="chip${s === cur2 ? ' on' : ''}" data-act="rail" data-id="${s}">${esc(t(({ glass: 'Stiklas', steel: 'Plienas', wood: 'Mediena', cable: 'Kabeliai' })[s]))}${m ? ' · ~' + Math.round(m) + ' €/m' : ''}</button>`; }).join('') + '</div>';
    }
    /* stogas virš viso kontūro: apatinio aukšto dalis, kurios nedengia viršutinis aukštas */
    // #3 (nauji namai 44): pasiūlymas rodomas pažymėjus BET KURĮ stogą (ne tik „main“) – ir kai viršuje tik bokštelis (3D pažymi atskirą stogą / piramidę)
    const lowGr = I.roofs.lowerGroups ? I.roofs.lowerGroups(p) : [], lowHas = (p.roofs || []).some((q) => q.lowerAuto);
    if (lowGr.length || lowHas) {
      const KS = [['shed', 'Vienšlaitis'], ['gable', 'Dvišlaitis'], ['hip', 'Keturšlaitis'], ['flat', 'Plokščias']], curK = (p.roof || {}).lowerKind;
      h += `<h3>${esc(t('Apatinio aukšto stogas (virš viso kontūro)'))}</h3>`;
      if (lowGr.length) h += `<p class="mu">${esc(t('Viršutinis aukštas mažesnis – apatinio aukšto dalis dabar be šlaitinio stogo.'))}</p>`;
      h += `<div class="chips">` + KS.map(([k, n]) => `<button class="chip${curK === k ? ' on' : ''}" data-act="lower" data-k="${k}">${esc(t(n))}</button>`).join('') + (lowHas ? `<button class="chip" data-act="lower" data-k="x">${esc(t('Pašalinti'))}</button>` : '') + '</div>';
      h += `<label class="f">${esc(t('Šlaito nuolydis, °'))}<input type="number" min="5" max="60" step="1" data-act="lower-pitch" value="${esc((p.roof || {}).lowerPitch != null ? p.roof.lowerPitch : '')}" placeholder="25"></label>`;
    }
    /* keli vienšlaičiai skirtingomis kryptimis (viršutinio aukšto juostos) */
    if (sel.id === 'main' && I.roofs.shedBands) {
      const sb = I.roofs.shedBands(p), has = (p.roofs || []).some((q) => q.shedAuto);
      if (sb || has) h += `<h3>${esc(t('Keli vienšlaičiai skirtingomis kryptimis'))}</h3><div class="chips">` + (has
        ? `<button class="chip" data-act="sheds" data-k="x">${esc(t('Pašalinti'))}</button>`
        : `<button class="chip" data-act="sheds" data-k="add">${esc(t('Padalyti į juostas'))} (${sb.bands.length})</button>`) + '</div>';
    }
    /* terasos aikštelė ant žalio / membraninio plokščio stogo */
    if (!pitched && ((N.ROOF_TYPES[rec.type] || {}).flat) && rec.type !== 'terrace' && I.roofs.setDeck) {
      const RO = N.RoofGeo.roofObj(p, sel.id), has = RO && RO.deck;
      h += `<h3>${esc(t('Terasos aikštelė ant stogo'))}</h3><div class="chips">` + (has
        ? ['-', '+', 'x'].map((k) => `<button class="chip" data-act="deck" data-k="${k}">${esc(k === '-' ? t('Mažinti') : k === '+' ? t('Didinti') : t('Pašalinti'))}</button>`).join('')
        : `<button class="chip" data-act="deck" data-k="add">${esc(t('Pridėti'))}</button>`) + '</div>'
        + (has ? `<p class="mu">${esc(Math.round(RO.deck.w) + ' × ' + Math.round(RO.deck.h) + ' cm')}</p>` : '');
    }
    /* saulės elektrinė (FABLE „saules-elektrine“): moduliai klojami ant tinkamų šlaitų / stovų ant plokščio stogo; kainą skaičiuoja KAINOS */
    if (sel.id === 'main' && N.IsoreFable && N.Core.facade.solarModel) {
      const FB = N.IsoreFable.solar, so = (p.exterior || {}).solar, sm = so ? N.Core.facade.solarModel(p) : null;
      h += `<h3>${esc(t('Saulės elektrinė'))}</h3><div class="chips"><button class="chip${so ? '' : ' on'}" data-act="solar" data-id="">${esc(t('Nėra'))}</button>` + FB.variants.map((v) => `<button class="chip${so && so.variant === v.id ? ' on' : ''}" data-act="solar" data-id="${v.id}">${sw(v.c)}${esc(t(v.n))}</button>`).join('') + '</div>';
      if (!so && +((p.utilities || {}).solar) > 0) h += `<p class="mu">${esc(t('Moduliai rodomi pagal inžinerijos galią') + ': ' + (+p.utilities.solar) + ' kWp (' + t('numatytas variantas') + '). ' + t('Pasirinkite variantą, kad valdytumėte spalvą ir galią.'))}</p>`;
      if (so) {
        h += `<div class="f">${esc(t('Galia'))}</div><div class="chips">` + [[5, '5 kW'], [8, '8 kW'], [12, '12 kW'], [0, t('Visas tinkamas stogas')]].map(([k, n]) => `<button class="chip${(so.kW || 0) === k ? ' on' : ''}" data-act="solar-kw" data-k="${k}">${esc(n)}</button>`).join('') + '</div>';
        h += `<p class="mu">${esc(sm.n + ' ' + t('modulių') + ' · ' + sm.kW + ' kW · ' + sm.area + ' m²')}${sm.n ? '' : ' – ' + esc(t('tinkamo šlaito nėra'))}</p>`;
        if (sm.n) {
          const ON = { P: 'pietų', PR: 'pietryčių', PV: 'pietvakarių', R: 'rytų', V: 'vakarų', 'Š': 'šiaurės' };
          h += `<p class="mu">${esc(t('Orientacija') + ': ' + Object.keys(sm.orient || {}).map((k) => (sm.orient[k]) + '× ' + t(ON[k] || k)).join(', ') + ' · ' + t('metinė gamyba') + ' ≈ ' + (sm.yield || 0) + ' kWh/' + t('m.') + ' (' + t('prielaida – tikslinama') + ')')}</p>`;
          h += `<p class="mu">${esc(t('Galia perduota į Statybininko / inžinerijos skaičiavimą') + ': ' + (+((p.utilities || {}).solar) || 0) + ' kWp; ' + t('inverteris – garaže (daiktas „Saulės elektrinės inverteris“)'))}</p>`;
        }
      }
    }
    /* kraigo kryptis (kritikas 31): pasukti 90° – išilgai / skersai; frontonų pusė pasikeičia (visiems šlaitiniams tipams, pagrindiniam ir dalims) */
    if (!((N.ROOF_TYPES[rec.type] || {}).flat) && I.roofs.setRidge) {
      const RO4 = N.RoofGeo.roofObj(p, sel.id), cr = (RO4 && RO4.ridge) || 'auto';
      h += `<div class="f">${esc(t('Kraigo kryptis'))}</div><div class="chips">` + [['auto', 'Automatiškai'], ['along', 'Išilgai (ilgesnės pusės)'], ['across', 'Skersai (pasukta 90°)']].map(([k, n]) => `<button class="chip${k === cr ? ' on' : ''}" data-act="ridge-dir" data-id="${k}">${esc(t(n))}</button>`).join('') + '</div>';
    }
    /* tūrio dalies kraigo aukštis: kraigas žemesnis už įprastą (pvz. šoninis −0,6 m); taip pat kraigas niekada nebūna aukščiau pagrindinio (roofgeo) */
    if (pitched && sel.id !== 'main') {
      const RO3 = N.RoofGeo.roofObj(p, sel.id);
      h += `<label class="f">${esc(t('Kraigas žemesnis už įprastą, cm'))}<input type="number" step="10" min="0" max="300" data-act="ridge-drop" value="${RO3 && RO3.ridgeDrop ? RO3.ridgeDrop : 0}"></label>`;
      if (rec.rec && rec.rec.ridgeAdjusted) h += `<p class="mu">${esc(t('Nuolydis sumažintas iki') + ' ' + rec.rec.ridgeAdjusted.to + '° (' + t('kraigas ne aukščiau pagrindinio') + ')')}</p>`;
    }
    /* terasos variantai (≥ 10) ant plokščio stogo */
    if (!pitched && ((N.ROOF_TYPES[rec.type] || {}).flat) && rec.type !== 'terrace' && I.roofs.setDeckVariant) {
      const RO2 = N.RoofGeo.roofObj(p, sel.id), cv = RO2 && RO2.deck && RO2.deck.variant;
      h += `<div class="f">${esc(t('Terasos variantai'))} (${I.roofs.deckVariants.length})</div><div class="chips">` + I.roofs.deckVariants.map((v) => `<button class="chip${v.id === cv ? ' on' : ''}" data-act="deck-var" data-id="${v.id}">${esc(t(v.name))}</button>`).join('') + '</div>';
    }
    /* mansarda su skirtingais nuolydžiais (≥ 10 variantų) */
    if (sel.id === 'main' && I.roofs.setMansard) {
      const cm = p.roof && p.roof.type === 'mansard' ? (p.roof.mansard || {}).variant || 'klasikine' : '';
      h += `<h3>${esc(t('Mansarda su skirtingais nuolydžiais'))} (${I.roofs.mansardVariants.length})</h3><div class="chips">` + I.roofs.mansardVariants.map((v) => `<button class="chip${v.id === cm ? ' on' : ''}" data-act="mansard-var" data-id="${v.id}">${esc(t(v.name))}</button>`).join('') + '</div>';
    }
    /* karnizų apdaila (pakalės, vėjalentės) */
    if (pitched && sel.id === 'main') {
      const SO = [['', 'Numatytoji'], ['fac-wood-natural', 'Mediena'], ['fac-wood-grey', 'Pilka mediena'], ['fac-paint-white', 'Balta']], FC = [['#3a3d41', 'Grafitas'], ['#f1f0ea', 'Balta'], ['#45322e', 'Ruda'], ['#8d9094', 'Pilka']];
      const ex = p.exterior || {};
      h += `<h3>${esc(t('Karnizų apdaila'))}</h3><div class="f">${esc(t('Pakalės (po iškyša)'))}</div><div class="chips">` + SO.map(([id, n]) => { const d = null; return `<button class="chip${id === (ex.soffit || '') ? ' on' : ''}" data-act="soffit" data-id="${esc(id)}">${esc(t(n))}${d && d.ok && d.delta ? ' ' + sgn(d.delta) : ''}</button>`; }).join('') + `</div><div class="f">${esc(t('Vėjalentės ir latakai'))}</div><div class="chips">` + FC.map(([hex, n]) => `<button class="chip${hex === (ex.fasciaColor || '#3a3d41') ? ' on' : ''}" data-act="fascia" data-id="${hex}">${sw(hex)}${esc(t(n))}</button>`).join('') + '</div>';
    }
    /* priestatai */
    if (N.IsoreArch) h += archBlock(p); // ir kai main 3D nepasiekiamas (44: viršuje tik bokštelis)
    if (sel.id === 'main' && I.attach) h += attachBlock(p);
    if (sel.id === 'main' && N.Core.facade.equip) h += equipBlock(p);
    return h;
  }
  function attachBlock(p) {
    let h = `<h3>${esc(t('Balkonas, veranda, stogelis, pavėsinė'))}</h3>`;
    const L = I.attach.list(p);
    h += L.length ? '<ul class="mu">' + L.map((a) => `<li>${esc(t(I.attach.kinds()[a.kind].name))} ${a.w}×${a.d} cm${a.level ? ' · ' + esc(N.levelName ? N.levelName(a.level) : a.level + ' a.') : ''} <button class="btn sm" data-act="att-del" data-id="${esc(a.id)}">${esc(t('Šalinti'))}</button></li>`).join('') + '</ul>' : `<p class="mu">${esc(t('Nėra'))}</p>`;
    const K = I.attach.kinds();
    h += `<label class="f">${esc(t('Tipas'))}<select data-act="att-kind">${Object.keys(K).map((k) => opt(k, K[k].name, k === ST.att.kind)).join('')}</select></label>`;
    const SIDES = { S: 'Pietų', N: 'Šiaurės', E: 'Rytų', W: 'Vakarų' };
    if (ST.att.kind === 'balcony') h += `<label class="f">${esc(t('Aukštas'))}<select data-act="att-lvl"><option value="top"${!ST.att.low && ST.att.lvl == null ? ' selected' : ''}>${esc(t('Viršutinis aukštas'))}</option><option value="low"${ST.att.low ? ' selected' : ''}>${esc(t('1 aukštas (virš šlaito, ant stulpų)'))}</option>${(p.levels || []).filter((L) => L.idx >= 1).map((L) => `<option value="lvl:${L.idx}"${ST.att.lvl === L.idx ? ' selected' : ''}>${esc(L.idx + 1)} ${esc(t('aukštas'))}</option>`).join('')}</select></label>`;
    h += `<label class="f">${esc(t('Pusė'))}<select data-act="att-side">${Object.keys(SIDES).map((k) => opt(k, t(SIDES[k]), k === (ST.att.side || 'S'))).join('')}</select></label>`;
    h += `<label class="f">${esc(t('Plotis, cm'))}<input type="number" step="10" min="100" max="1200" data-act="att-w" value="${ST.att.w || K[ST.att.kind].w}"></label><label class="f">${esc(t('Gylis, cm'))}<input type="number" step="10" min="60" max="800" data-act="att-d" value="${ST.att.d || K[ST.att.kind].d}"></label>`;
    h += `<button class="btn" data-act="att-add">${esc(t('Pridėti'))}</button>`;
    return h;
  }
  /* architektūriniai priestatai (N.IsoreArch): balkonas, prancūziškas balkonas, erkeris, prieangis, pergolė, stoginė, žiemos sodas, kampinis / panoraminis langas – ≥ 10 variantų kiekvienas */
  function archBlock(p) {
    const A = N.IsoreArch, T = A.types, S = ST.ar, TY = T[S.type], vs = TY.variants, cur = vs.find((v) => v.id === S.variant) || vs[0];
    S.variant = cur.id;
    let h = `<h3>${esc(t('Architektūriniai priestatai'))}</h3>`;
    const L = A.list(p);
    h += L.length ? '<ul class="mu">' + L.map((r) => `<li>${esc(t(T[r.type].name))} – ${esc(t(A.variantOf(r.type, r.variant).name))} · ${Math.round(r.w)}×${Math.round(r.d)} cm <button class="btn sm" data-act="ar-del" data-id="${esc(r.id)}">${esc(t('Pašalinti'))}</button></li>`).join('') + '</ul>' : `<p class="mu">${esc(t('Priestatų nėra'))}</p>`;
    h += `<label class="f">${esc(t('Tipas'))}<select data-act="ar-type">${Object.keys(T).map((k) => opt(k, T[k].name, k === S.type)).join('')}</select></label>`;
    h += `<label class="f">${esc(t('Variantas'))} (${vs.length})<select data-act="ar-var">${vs.map((v) => opt(v.id, v.name, v.id === cur.id)).join('')}</select></label>`;
    if (S.type === 'cornerwin') h += `<label class="f">${esc(t('Kampas'))}<select data-act="ar-corner">${['SE', 'SW', 'NE', 'NW'].map((k) => opt(k, k, k === S.corner)).join('')}</select></label>`;
    else h += `<label class="f">${esc(t('Pusė'))}<select data-act="ar-side">${Object.entries({ S: 'Pietų', N: 'Šiaurės', E: 'Rytų', W: 'Vakarų' }).map(([k, n]) => opt(k, t(n), k === S.side)).join('')}</select></label>`;
    { const AF = [['x', 'Vieta plane x, cm'], ['py', 'Vieta plane y, cm'], ['level', 'Aukštas (0 – 1 a.)'], ['w', 'Plotis, cm'], ['d', 'Gylis, cm'], ['h', 'Aukštis, cm'], ['y', 'Aukštis nuo grindų, cm'], ['trap', 'Trapecijos įtraukimas, cm'], ['sill', 'Palangė, cm'], ['floors', 'Aukštų skaičius (erkeriui 1 / 2)'], ['cols', 'Kolonų skaičius (kolonadai / portikui)'], ['cd', 'Kolonos skersmuo, cm'], ['rise', 'Frontono aukštis, cm']];
      h += `<details class="mu"><summary>${esc(t('Tikslūs matmenys ir vieta'))}</summary>` + AF.map(([k, n]) => `<label class="f">${esc(t(n))}<input type="number" step="5" data-act="ar-n" data-k="${k}" value="${ST.arn[k] != null ? esc(ST.arn[k]) : ''}"></label>`).join('') + '</details>'; }
    if (S.type === 'balcony' || S.type === 'juliet') h += `<label class="f"><input type="checkbox" data-act="ar-nodoor"${S.noDoor ? ' checked' : ''}> ${esc(t('Be automatinių durų'))}</label>`;
    h += `<button class="btn" data-act="ar-add">${esc(t('Pridėti'))}</button>`;
    const c = L.length ? linesCost(A.lines(p)) : 0;
    if (c) h += `<p class="mu">${esc(t('Priestatų kaina'))}: ~${eur(c)} (${esc(t('prielaida – tikslinama'))})</p>`;
    return h;
  }
  /* įrenginiai ant fasado (FABLE: šilumos siurblys, kondicionierius, apsaugos kameros / sirena) */
  function equipBlock(p) {
    const F = N.Core.facade, K = F.equip.kinds(), EV = (N.IsoreFable || {}).equip, L = F.equip.list(p), SIDES = { S: 'Pietų', N: 'Šiaurės', E: 'Rytų', W: 'Vakarų' };
    let h = `<h3>${esc(t('Įrenginiai ant fasado'))}</h3>`;
    h += L.length ? '<ul class="mu">' + L.map((q) => `<li>${esc(t(K[q.kind].name))} · ${esc(t((EV && (EV.variants.find((v) => v.id === q.var) || {}).n) || ''))} <button class="btn sm" data-act="eq-del" data-id="${esc(q.id)}">${esc(t('Pašalinti'))}</button></li>`).join('') + '</ul>' : `<p class="mu">${esc(t('Įrenginių nėra'))}</p>`;
    h += `<label class="f">${esc(t('Tipas'))}<select data-act="eq-kind">${Object.keys(K).map((k) => opt(k, K[k].name, k === ST.eq.kind)).join('')}</select></label>`;
    h += `<label class="f">${esc(t('Pusė'))}<select data-act="eq-side">${Object.keys(SIDES).map((k) => opt(k, t(SIDES[k]), k === ST.eq.side)).join('')}</select></label>`;
    if (EV) h += '<div class="chips">' + EV.variants.map((v) => `<button class="chip${v.id === ST.eq.var ? ' on' : ''}" data-act="eq-var" data-id="${v.id}">${sw(v.c)}${esc(t(v.n))}</button>`).join('') + '</div>';
    return h + `<button class="btn" data-act="eq-add">${esc(t('Pridėti'))}</button>`;
  }
  function onRoofClick(e, sel, p) {
    const b = e.target.closest('[data-act]');
    if (!b) return false;
    const a = b.dataset.act;
    if (a === 'rpadd') { const A0 = N.App; if (A0 && A0.roofPartDialog) A0.roofPartDialog(null); return true; }
    if (a === 'rends') { const RGm = N.RoofGeo, rr = RGm.model(p).roofs.find((x) => x.id === sel.id), R0 = sel.id === 'main' ? p.roof : (p.roofs || []).find((x) => x.id === sel.id); if (rr && R0) { (rr.edges || []).filter((x) => x.isEnd).forEach((x) => RGm.setEdge(R0, x, b.dataset.id === (x.def || 'gable') && !x.set ? null : { mode: b.dataset.id })); p._rev = (p._rev || 0) + 1; } return done(''); }
    if (a === 'form') { ST.pend = { sel: selKey(sel), type: 'form', id: b.dataset.id }; ST.msg = ''; N.ItemPanel.refresh(); return true; }
    if (a === 'pend-cancel') { ST.pend = null; N.ItemPanel.refresh(); return true; }
    if (a === 'form-apply' && ST.pend) { const r = I.roofs.applyForm(p, ST.pend.id, { roofId: sel.id }); ST.pend = null; return done(r.ok ? t('Forma pritaikyta') + ': ' + r.changes.join('; ') : r.why); }
    if (a === 'cover-apply') {
      const ref = I.products.ensure(ST.roof.row, ST.roof.col);
      const r = I.roofs.setCover(p, ref, { roofId: sel.id });
      if (r.ok) return done(t('Danga pritaikyta'));
      ST.msg = r.reason + (r.suggest ? ' ' + t('Siūloma') + ': ' + (r.suggest.name || r.suggest.id || '') : '');
      N.ItemPanel.refresh(); return true;
    }
    if (a === 'win-add') {
      const wf = ST.wf, num = (v) => (v === '' || v == null || !isFinite(+v) ? null : +v);
      if (num(wf.x) != null && num(wf.y) != null) { const spec = { preset: ST.sky, x: num(wf.x), y: num(wf.y) }; ['w', 'hf', 'ww', 'wh', 'wsill', 'dp'].forEach((k) => { if (num(wf[k]) != null) spec[k] = num(wf[k]); }); const r0 = I.windows.addAt(p, spec); return done(r0.ok ? t('Pridėta') : r0.why); }
      const r = I.windows.add(p, ST.sky, sel.id); return done(r.ok ? t('Pridėta') : r.why);
    }
    if (a === 'win-del') { I.windows.remove(p, b.dataset.id); return done(''); }
    if (a === 'chim-add') {
      const m = N.RoofGeo.model(p), r0 = m.roofs.find((x) => x.id === 'main'), L = r0 && r0.lines && r0.lines.ridge && r0.lines.ridge[0];
      if (!L) return done(t('Kaminui reikia šlaitinio stogo su kraigu'));
      const n = (p.roof.chimneys || []).length, k = 0.3 + 0.4 * ((n % 3) / 2), x = L.a[0] + (L.b[0] - L.a[0]) * k, y = L.a[1] + (L.b[1] - L.a[1]) * k + 70;
      const r = I.chimneys.add(p, { x, y, kind: ST.chim });
      return done(r.ok ? t('Kaminas pridėtas; aukštis') + ' ' + r.info.height + ' cm (' + r.info.rule + ')' : r.why);
    }
    if (a === 'chim-del') { I.chimneys.remove(p, b.dataset.id); return done(''); }
    if (a === 'sheds') {
      if (b.dataset.k === 'x') { I.roofs.removeSheds(p); return done(''); }
      const r = I.roofs.splitSheds(p); return done(r.ok ? t('Vienšlaičiai pridėti') : t(r.why));
    }
    if (a === 'lower') {
      const k = b.dataset.k;
      if (k === 'x') { I.roofs.removeLower(p); return done(''); }
      const r = I.roofs.coverLower(p, k); return done(r.ok ? t('Apatinio aukšto stogas pridėtas') : r.why);
    }
    if (a === 'deck') {
      const k = b.dataset.k, RO = N.RoofGeo.roofObj(p, sel.id);
      if (k === 'add') { const d = I.roofs.defaultDeck(p, sel.id, { share: 0.4, corner: 'se' }); if (d) I.roofs.setDeck(p, d, sel.id); }
      else if (k === 'x') I.roofs.setDeck(p, null, sel.id);
      else if (RO && RO.deck) { const f = k === '+' ? 1.15 : 1 / 1.15, d = RO.deck, cx = d.x + d.w, cy = d.y + d.h; const w = d.w * f, h = d.h * f; I.roofs.setDeck(p, { x: cx - w, y: cy - h, w, h }, sel.id); }
      return done('');
    }
    if (a === 'snowroof' || a === 'roofladder') { p.exterior = p.exterior || {}; const key = a === 'snowroof' ? 'snowRoof' : 'roofLadder'; if (b.dataset.id) p.exterior[key] = { style: b.dataset.id }; else delete p.exterior[key]; p._rev = (p._rev || 0) + 1; return done(''); }
    if (a === 'solar') { p.exterior = p.exterior || {}; if (b.dataset.id) p.exterior.solar = Object.assign({}, p.exterior.solar, { variant: b.dataset.id, fable: 'saules-elektrine' }); else { const so0 = p.exterior.solar; if (so0 && so0.syncU && p.utilities) { if (so0.prevU > 0) p.utilities.solar = so0.prevU; else delete p.utilities.solar; } delete p.exterior.solar; } p._rev = (p._rev || 0) + 1; return done(''); }
    if (a === 'solar-kw') { p.exterior = p.exterior || {}; if (p.exterior.solar) { if (+b.dataset.k) p.exterior.solar.kW = +b.dataset.k; else delete p.exterior.solar.kW; p._rev = (p._rev || 0) + 1; } return done(''); }
    if (a === 'deck-var') { const r = I.roofs.setDeckVariant(p, b.dataset.id, sel.id); return done(r.ok ? '' : t(r.why)); }
    if (a === 'mansard-var') { const r = I.roofs.setMansard(p, b.dataset.id); return done(r.ok ? '' : t(r.why)); }
    if (a === 'ridge-dir') { const r = I.roofs.setRidge(p, I.roofs.ridgeTarget(p, b.dataset.id, sel.id), sel.id); return done(r.ok ? '' : t(r.why)); }
    if (a === 'rail') { I.railings.setStyle(p, b.dataset.id); return done(''); }
    if (a === 'att-add') { const r = I.attach.add(p, { kind: ST.att.kind, side: ST.att.side || 'S', w: ST.att.w, d: ST.att.d, level: ST.att.kind === 'balcony' ? (ST.att.low ? 0 : ST.att.lvl != null ? ST.att.lvl : Math.max(1, N.topLevel(p))) : undefined, raised: !!(ST.att.kind === 'balcony' && ST.att.low) }); return done(r.ok ? t('Pridėta') : r.why); }
    if (a === 'ar-add') {
      const n = ST.arn, num = (v) => (v === '' || v == null || !isFinite(+v) ? null : +v), spec = { type: ST.ar.type, variant: ST.ar.variant, side: ST.ar.side, corner: ST.ar.corner, noDoor: ST.ar.noDoor ? true : undefined };
      ['level', 'w', 'd', 'h', 'y', 'trap', 'sill', 'floors', 'cols', 'cd', 'rise'].forEach((k) => { if (num(n[k]) != null) spec[k] = num(n[k]); });
      if (num(n.x) != null && num(n.py) != null) spec.at = [num(n.x), num(n.py)];
      const r = N.IsoreArch.add(p, spec); return done(r.ok ? t('Priestatas pridėtas') : t(r.why));
    }
    if (a === 'ar-del') { N.IsoreArch.remove(p, b.dataset.id); return done(''); }
    if (a === 'eq-add') { const r = N.Core.facade.equip.add(p, { kind: ST.eq.kind, side: ST.eq.side, var: ST.eq.var }); return done(r.ok ? t('Įrenginys pridėtas') : t(r.why)); }
    if (a === 'eq-del') { N.Core.facade.equip.remove(p, b.dataset.id); return done(''); }
    if (a === 'eq-var') { ST.eq.var = b.dataset.id; return done(''); }
    if (a === 'att-del') { I.attach.remove(p, b.dataset.id); return done(''); }
    if (a === 'soffit') { p.exterior = p.exterior || {}; if (b.dataset.id) p.exterior.soffit = b.dataset.id; else delete p.exterior.soffit; p._rev = (p._rev || 0) + 1; return done(''); }
    if (a === 'fascia') { p.exterior = p.exterior || {}; if (b.dataset.id === '#3a3d41') delete p.exterior.fasciaColor; else p.exterior.fasciaColor = b.dataset.id; p._rev = (p._rev || 0) + 1; return done(''); }
    return false;
  }
  function onRoofInput(e, sel, p) {
    const el = e.target, a = el.dataset && el.dataset.act;
    if (!a) return false;
    if (a === 'roof-kind') { ST.roof.ckind = el.value; ST.roof.row = null; }
    else if (a === 'roof-row') { ST.roof.row = el.value; ST.roof.col = 0; }
    else if (a === 'roof-col') ST.roof.col = +el.value;
    else if (a === 'sky') ST.sky = el.value;
    else if (a === 'lower-pitch') { const v = +el.value; p.roof = p.roof || {}; if (!(v >= 5 && v <= 60)) delete p.roof.lowerPitch; else p.roof.lowerPitch = v; (p.roofs || []).forEach((q) => { if (q.lowerAuto && q.type !== 'flat') q.pitch = p.roof.lowerPitch != null ? p.roof.lowerPitch : q.pitch; }); p._rev = (p._rev || 0) + 1; return done(''); }
    else if (a === 'win-f') { ST.wf[el.dataset.k] = el.value; return true; }
    else if (a === 'ar-n') { ST.arn[el.dataset.k] = el.value; return true; }
    else if (a === 'chim') ST.chim = el.value;
    else if (a === 'att-kind') { ST.att.kind = el.value; ST.att.w = null; ST.att.d = null; }
    else if (a === 'att-side') ST.att.side = el.value;
    else if (a === 'ar-type') { ST.ar.type = el.value; ST.ar.variant = null; }
    else if (a === 'ar-var') ST.ar.variant = el.value;
    else if (a === 'ar-side') ST.ar.side = el.value;
    else if (a === 'ar-corner') ST.ar.corner = el.value;
    else if (a === 'ar-nodoor') ST.ar.noDoor = !!el.checked;
    else if (a === 'eq-kind') ST.eq.kind = el.value;
    else if (a === 'eq-side') ST.eq.side = el.value;
    else if (a === 'att-lvl') { ST.att.low = el.value === 'low'; ST.att.lvl = /^lvl:/.test(el.value) ? +el.value.slice(4) : null; }
    else if (a === 'att-w') ST.att.w = +el.value || null;
    else if (a === 'att-d') ST.att.d = +el.value || null;
    else if (a === 'ridge-drop') { const RO = N.RoofGeo.roofObj(p, sel.id); if (RO) { const v = Math.max(0, Math.min(300, +el.value || 0)); if (v) RO.ridgeDrop = v; else delete RO.ridgeDrop; p._rev = (p._rev || 0) + 1; if (N.App && N.App.commit) N.App.commit(); } }
    else return false;
    N.ItemPanel.refresh();
    return true;
  }
  N.ItemPanel.register('isore-stogas', { kinds: ['roof'], order: 10, title: '', render: renderRoof, onClick: onRoofClick, onInput: onRoofInput,
    quote: (sel, p, patch) => { patch = patch || {}; const d = patch.form ? I.delta.form(p, patch.form, { roofId: sel.id }) : patch.cover ? I.delta.cover(p, patch.cover, { roofId: sel.id }) : null; return d && d.ok ? { delta: d.delta } : null; } });

  /* ================= FASADAS ================= */
  const zoneOf = (sel) => (sel.kind === 'wall' ? 'wall:' + sel.key : sel.role === 'accent' || sel.role === 'gable' ? 'accent' : sel.role === 'plinth' ? 'plinth' : 'main');
  function renderFacade(sel, p) {
    fresh(sel);
    if (sel.kind === 'wall' && sel.wall && sel.wall.ext === false) return '';
    let h = msg();
    h += combinedBlock(sel, p);
    h += `<h3>${esc(t('Fasado medžiaga (gaminiai)'))}</h3>`;
    if (!need('facade')) return h + loading();
    const pk = productPicker('facade', ST.fac, 'fkind', 'row');
    h += pk.html;
    if (sel.kind === 'wall' || sel.kind === 'facadeZone' && sel.role === 'main') h += `<label class="f">${esc(t('Taikyti'))}<select data-act="scope">${sel.kind === 'wall' ? opt('zone', t('Tik šiai sienai'), !/^lvl:/.test(ST.fac.scope)) : opt('zone', t('Visam pagrindiniam fasadui'), ST.fac.scope === 'zone') + opt('wall', t('Tik šiai sienai'), ST.fac.scope === 'wall')}${(p.levels || []).filter((L) => L.idx >= 0).map((L) => opt('lvl:' + L.idx, t('Tik aukštui') + ' ' + (L.idx + 1) + ' a.', ST.fac.scope === 'lvl:' + L.idx)).join('')}</select></label>`;
    if (pk.row) {
      const ref = I.products.ensure(pk.row.id, ST.fac.col), zone = ST.fac.scope === 'wall' && sel.key ? 'wall:' + sel.key : /^lvl:/.test(ST.fac.scope) ? 'level:' + ST.fac.scope.slice(4) : zoneOf(sel);
      const d = ref ? I.delta.zone(p, zone, ref) : null;
      h += d && d.ok ? `<p class="note">${esc(t('Kainos pokytis'))}: <b>${sgn(d.delta)}</b></p>` : `<p class="note">${esc(t('Šiam gaminiui kainos nėra'))}</p>`;
      h += `<button class="btn" data-act="fac-apply"${ref ? '' : ' disabled'}>${esc(t('Taikyti'))}</button>`;
    }
    if (sel.kind === 'wall' || sel.kind === 'facadeZone' && sel.role === 'main') { // 3D paspaudimas pažymi sieną, ne zoną
      const tr = N.Core.facade.trimOf ? N.Core.facade.trimOf(p) : (p.exterior || {}).winTrim, cur = tr && tr.style ? (tr.mat || 'fac-paint-white') : ''; // APDAILA #6: numatyti (auto) balti apvadai rodomi kaip pasirinkti
      const TM = [['', 'Be apvadų'], ['fac-paint-white', 'Balti apvadai'], ['fac-plaster-anthracite', 'Grafito apvadai'], ['fac-wood-natural', 'Mediniai apvadai']];
      h += `<h3>${esc(t('Langų apvadai'))}</h3><div class="chips">` + TM.map(([id, n]) => `<button class="chip${id === cur ? ' on' : ''}" data-act="trim" data-id="${esc(id)}">${esc(t(n))}</button>`).join('') + '</div>';
      const c = linesCost(N.Core.facade.trimLines(p));
      if (c) h += `<p class="mu">${esc(t('Apvadų kaina'))}: ~${eur(c)} (${esc(t('prielaida – tikslinama'))})</p>`;
      { // APDAILA #7: baltos kampinės juostos mediniam fasadui – išjungiamos
        const ex0 = p.exterior || {}, isW = (id) => { const m = id && N.MAT[id]; return !!(m && /^siding/.test(m.tex)); };
        if (isW(ex0.facade) || isW(ex0.upper)) { const on = ex0.cornerBoards !== false; h += `<h3>${esc(t('Kampų lentos'))}</h3><div class="chips"><button class="chip${on ? ' on' : ''}" data-act="cornerboards" data-id="1">${esc(t('Baltos kampų lentos'))}</button><button class="chip${on ? '' : ' on'}" data-act="cornerboards" data-id="0">${esc(t('Be kampų lentų'))}</button></div>`; }
      }
      const cs = (p.exterior || {}).cornice, ccur = cs && cs.style ? cs.style : '';
      const CM = [['', 'Be karnizo'], ['simple', 'Paprastas karnizas'], ['classic', 'Klasikinis karnizas']];
      h += `<h3>${esc(t('Dekoratyvinis karnizas'))}</h3><div class="chips">` + CM.map(([id, n]) => `<button class="chip${id === ccur ? ' on' : ''}" data-act="cornice" data-id="${esc(id)}">${esc(t(n))}</button>`).join('') + '</div>';
      const cc = linesCost(N.Core.facade.corniceLines(p));
      if (cc) h += `<p class="mu">${esc(t('Karnizo kaina'))}: ~${eur(cc)} (${esc(t('prielaida – tikslinama'))})</p>`;
      const mb = !!(p.exterior || {}).mailbox;
      h += `<h3>${esc(t('Pašto dėžutė prie durų'))}</h3><div class="chips"><button class="chip${mb ? '' : ' on'}" data-act="mailbox" data-id="0">${esc(t('Nėra'))}</button><button class="chip${mb ? ' on' : ''}" data-act="mailbox" data-id="1">${esc(t('Ant sienos'))}</button></div>`;
      // Langinės ir lauko žaluzės (N.IsoreArch): stilius, režimas, spalva; kaina – NAM-LAN-01 / NAM-ZAL-01
      { const AR = N.IsoreArch, ex = p.exterior || {}, CL = [['#f1f0ea', 'Balta'], ['#3a3d41', 'Grafito'], ['#4f6b4a', 'Žalia'], ['#8a6a46', 'Medis'], ['#1f3b5c', 'Mėlyna']];
        const grp = (key, title, STY, cfg) => {
          const chip = (act, id, on, lab) => `<button class="chip${on ? ' on' : ''}" data-act="${act}" data-id="${esc(id)}">${esc(t(lab))}</button>`;
          let g = `<h3>${esc(t(title))}</h3><div class="chips">` + chip(key + '-style', '', !cfg, 'Nėra') + Object.keys(STY).map((k) => chip(key + '-style', k, cfg && cfg.style === k, STY[k][0])).join('') + '</div>';
          if (cfg) {
            g += '<div class="chips">' + Object.keys(AR.SH_MODES).map((k) => chip(key + '-mode', k, (cfg.mode || 'all') === k, AR.SH_MODES[k][0])).join('') + '</div>';
            g += '<div class="chips">' + CL.map(([c, n]) => chip(key + '-col', c, (cfg.color || (key === 'shut' ? '#f1f0ea' : '#3a3d41')) === c, n)).join('') + '</div>';
            if (key === 'shut') g += '<div class="chips">' + chip('shut-closed', '0', !cfg.closed, 'Atidarytos') + chip('shut-closed', '1', !!cfg.closed, 'Uždarytos') + '</div>';
            else g += '<div class="chips">' + [['0.2', 'Nuleista 20 %'], ['0.5', 'Nuleista 50 %'], ['1', 'Nuleista 100 %']].map(([d, n]) => chip('bl-drop', d, String(cfg.drop != null ? cfg.drop : 0.35) === d, n)).join('') + '</div>';
            const c = linesCost((AR.lines(p) || []).filter((l) => /NAM-(LAN|ZAL)-01/.test(l.code) && (key === 'shut' ? /LAN/ : /ZAL/).test(l.code)));
            if (c) g += `<p class="mu">${esc(t('Kaina'))}: ~${eur(c)} (${esc(t('prielaida – tikslinama'))})</p>`;
          }
          return g;
        };
        h += grp('shut', 'Langinės', AR.SHUTTER_STYLES, ex.shutters) + grp('bl', 'Lauko žaluzės / roletai', AR.BLIND_STYLES, ex.blinds); }
      { const hn = (p.exterior || {}).houseNumber || {}, HS = [['plate', 'Emaliuota lentelė'], ['modern', 'Juoda moderni'], ['steel', 'Nerūdijantis plienas'], ['wood', 'Mediena']];
        h += `<h3>${esc(t('Namo numeris'))}</h3><label class="f">${esc(t('Numeris'))}<input type="text" maxlength="6" data-act="hnum" value="${esc(hn.text || '')}" placeholder="12A"></label><div class="chips">` + HS.map(([id, n]) => `<button class="chip${(hn.style || 'plate') === id ? ' on' : ''}" data-act="hnum-style" data-id="${id}">${esc(t(n))}</button>`).join('') + '</div>'; }
      const sg = !!(p.exterior || {}).snowGuards;
      h += `<h3>${esc(t('Sniego užtvaros'))}</h3><div class="chips"><button class="chip${sg ? '' : ' on'}" data-act="snow" data-id="0">${esc(t('Be užtvarų'))}</button><button class="chip${sg ? ' on' : ''}" data-act="snow" data-id="1">${esc(t('Virš įėjimų'))}</button></div>`;
    }
    h += insulBlock(p);
    return h;
  }

  /** Fasado šiltinimas: storio / tipo pasirinkimas su pjūvio peržiūra (N.Layers.wall) ir U + kainos pokyčiu (laukai p.exterior.insWall / insType – bendri su Normomis). */
  const WALL_COL = { render: '#e9e4d8', wood: '#c9a26b', clinker: '#b5553a', fibro: '#9aa0a3', air: '#d8e8f2', eps: '#8d8f93', wool: '#e2c458', pir: '#ecdc8e', plaster: '#efe9dc', rc: '#9b9b98', brick: '#b98a6a', block: '#c8c1b4', gips: '#f4f4f0', mem: '#222', cer: '#c98a63', aer: '#cfd1cc', sil: '#e5e2da', str: '#c8c1b4', floor: '#b79c75', screed: '#bdbdb8', conc: '#a9a9a6', gravel: '#b8b0a2', green: '#7fa55a' };
  const INS_CACHE = { key: '', val: null };
  function insulOptions(p) {
    const key = (p._rev || 0) + '|' + JSON.stringify([p.exterior && p.exterior.insWall, p.exterior && p.exterior.insType, p.exterior && p.exterior.facade]);
    if (INS_CACHE.key === key && INS_CACHE.p === p) return INS_CACHE.val;
    const I = N.insulOf(p), res = { I, rows: [], types: [] }, D0 = N.Core.derive, base = D0(p).price.total;
    const calc = (wall, type) => {
      const q = JSON.parse(JSON.stringify(p)); q.exterior = q.exterior || {}; q.exterior.insWall = wall; q.exterior.insType = type; q._rev = (q._rev || 0) + 1;
      const e = N.Norms.energy(q);
      return { wall, type, u: e ? e.uWall : null, d: D0(q).price.total - base };
    };
    try { for (const w of N.INSUL_WALL) res.rows.push(calc(w, I.type)); for (const ty of I.types) res.types.push(Object.assign(calc(I.wall, ty), { id: ty })); } catch (err) { res.rows = []; res.types = []; }
    INS_CACHE.key = key; INS_CACHE.p = p; INS_CACHE.val = res;
    return res;
  }
  function wallSectionSVG(p) {
    const L = N.Layers.wall(p, 0).filter((x) => x.t > 0), tot = L.reduce((a, x) => a + x.t, 0) || 1, W = 300, H = 96, pad = 6, sc = (W - 2 * pad) / tot;
    let x = pad, g = `<svg class="insec" viewBox="0 0 ${W} ${H + 22}" width="100%" role="img" aria-label="${esc(t('Sienos pjūvis'))}"><rect x="0" y="0" width="${W}" height="${H + 22}" fill="none"/>`;
    g += `<text x="${pad}" y="10" font-size="8" fill="#777">${esc(t('Lauke'))}</text><text x="${W - pad}" y="10" font-size="8" fill="#777" text-anchor="end">${esc(t('Viduje'))}</text>`;
    for (const l of L) {
      const w = Math.max(l.t * sc, 1.5), ins = l.k === 'ins';
      g += `<rect x="${x.toFixed(1)}" y="14" width="${w.toFixed(1)}" height="${H - 14}" fill="${WALL_COL[l.m] || '#cfcfcf'}" stroke="${ins ? '#c0392b' : '#555'}" stroke-width="${ins ? 1.6 : 0.5}"><title>${esc(t(l.n))} – ${+l.t.toFixed(1)} cm</title></rect>`;
      if (ins) g += `<text x="${(x + w / 2).toFixed(1)}" y="${H / 2 + 14}" font-size="9" font-weight="700" fill="#222" text-anchor="middle">${+l.t.toFixed(0)}</text>`;
      x += w;
    }
    g += `<text x="${pad}" y="${H + 14}" font-size="8" fill="#555">${esc(t('Bendras storis'))} ${+tot.toFixed(1)} cm · ${esc(t('šiltinimas'))} ${(L.find((l) => l.k === 'ins') || { t: 0 }).t} cm</text></svg>`;
    return g;
  }
  function insulBlock(p) {
    const o = insulOptions(p), I = o.I; if (!o.rows.length) return '';
    const sgnE = (v) => (Math.abs(v) < 1 ? '±0' : sgn(Math.round(v)));
    let h = `<h3>${esc(t('Fasado šiltinimas'))}</h3>` + wallSectionSVG(p);
    h += '<ul class="mu" style="list-style:none;padding:0;margin:4px 0;font-size:11px">' + N.Layers.wall(p, 0).filter((x) => x.t > 0).map((l) => `<li><i style="display:inline-block;width:10px;height:10px;margin-right:5px;vertical-align:middle;background:${WALL_COL[l.m] || '#cfcfcf'};border:1px solid ${l.k === 'ins' ? '#c0392b' : '#555'}"></i>${esc(t(l.n))} – ${+l.t.toFixed(1)} cm</li>`).join('') + '</ul>';
    h += `<div class="f">${esc(t('Storis, cm'))}</div><div class="chips">` + o.rows.map((r) => `<button class="chip${r.wall === I.wall ? ' on' : ''}" data-act="insw" data-id="${r.wall}" title="U = ${r.u != null ? N.fmtN(r.u, 3) : '–'}">${r.wall} cm · U ${r.u != null ? N.fmtN(r.u, 2) : '–'}${r.wall === I.wall ? '' : ' · ' + sgnE(r.d)}</button>`).join('') + '</div>';
    h += `<div class="f">${esc(t('Medžiaga'))}</div><div class="chips">` + o.types.map((r) => `<button class="chip${r.id === I.type ? ' on' : ''}" data-act="inst" data-id="${r.id}">${esc(t(N.INSUL_TYPES[r.id].name))} · λ ${N.fmtN(N.INSUL_TYPES[r.id].lam, 3)}${r.id === I.type ? '' : ' · ' + sgnE(r.d)}</button>`).join('') + '</div>';
    const cur = o.rows.find((r) => r.wall === I.wall);
    h += `<p class="mu">${esc(t('Sienos U'))}: <b>${cur && cur.u != null ? N.fmtN(cur.u, 3) : '–'} W/(m²·K)</b> · ${esc(t('kainos pokytis lyginant su dabartine – visame name'))} · ${esc(t('A++ riba'))} 0,11</p>`;
    return h;
  }

  /* ---------- Kombinuoti fasadai: keli apdailos variantai vienam namui (zonos: pagrindinis / viršutiniai aukštai / akcentai / cokolis / atskira siena) + siūlės tarp medžiagų ---------- */
  // [id, pavadinimas, { facade, upper, accent, accentOn, plinthMat, plinthH, seam }] – medžiagos iš N.MAT (Apdailos / Variantų katalogo gaminiai); null – nenaudojama
  const COMBOS = [
    ['tinkas-mediena', 'Tinkas + medinė dailylentė 2 a.', { facade: 'fac-plaster-white', upper: 'fac-wood-natural', seam: 'metal' }],
    ['klinkeris-tinkas', 'Klinkeris 1 a. + tinkas 2 a.', { facade: 'fac-brick-red', upper: 'fac-plaster-white', seam: 'white' }],
    ['tinkas-klinkerio-cokolis', 'Tinkas + klinkerio cokolis', { facade: 'fac-plaster-cream', plinthMat: 'fac-brick-brown', plinthH: 80, seam: 'alu' }],
    ['akcentine-klinkerio-siena', 'Tinkas + klinkerio akcentinė siena prie įėjimo', { facade: 'fac-plaster-grey', accent: 'fac-brick-grey', accentOn: 'entrance', seam: 'metal' }],
    ['frontonai-mediena', 'Tinkas + medinės dailylentės frontonai', { facade: 'fac-plaster-white', accent: 'fac-wood-natural', accentOn: 'gables', seam: 'dark' }],
    ['grafitas-termo', 'Grafito tinkas + terminė mediena prie įėjimo', { facade: 'fac-plaster-anthracite', accent: 'fac-wood-thermo', accentOn: 'entrance', seam: 'dark' }],
    ['fibrocementas-mediena', 'Fibrocementas + mediena 2 a.', { facade: 'fac-fc-grey', upper: 'fac-wood-honey', seam: 'alu' }],
    ['akmuo-cokolis', 'Tinkas + akmens cokolis (100 cm)', { facade: 'fac-plaster-white', plinthMat: 'fac-stone', plinthH: 100, seam: 'metal' }],
    ['juoda-mediena-akcentas', 'Baltas tinkas + juodos mediena prie įėjimo', { facade: 'fac-plaster-white', accent: 'fac-wood-black', accentOn: 'entrance', seam: 'dark' }],
    ['skandinaviskas', 'Skandinaviška: raudona mediena + balti frontonai', { facade: 'fac-wood-red', accent: 'fac-plaster-white', accentOn: 'gables', seam: 'white' }],
    ['tinkas-mediena-klinkeris', 'Trys medžiagos: tinkas + mediena 2 a. + klinkerio cokolis', { facade: 'fac-plaster-white', upper: 'fac-wood-natural', plinthMat: 'fac-brick-red', plinthH: 60, seam: 'metal' }],
    ['plokstes-metalas', 'Šviesios plokštės + metalo akcentai frontonuose', { facade: 'fac-fc-white', accent: 'fac-metal-anth', accentOn: 'gables', seam: 'metal' }],
  ];
  function applyCombo(p, id) {
    const c = COMBOS.find((x) => x[0] === id); if (!c) return { ok: false, why: 'nėra šablono ' + id };
    const o = c[2], M = N.MAT || {}, ex = (p.exterior = p.exterior || {});
    for (const k of ['facade', 'upper', 'accent']) { if (o[k] && !M[o[k]]) return { ok: false, why: 'nėra medžiagos ' + o[k] }; }
    ex.facade = o.facade;
    ['upper', 'accent', 'accentOn', 'plinthMat', 'plinthH'].forEach((k) => { if (o[k] != null) ex[k] = o[k]; else delete ex[k]; });
    if (o.seam) ex.seam = { style: o.seam }; else delete ex.seam;
    Object.keys(p.wallProps || {}).forEach((k) => { if (p.wallProps[k] && p.wallProps[k].fac) delete p.wallProps[k].fac; });
    p._rev = (p._rev || 0) + 1;
    if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
    return { ok: true };
  }
  const facMats = () => Object.keys(N.MAT || {}).filter((k) => /^fac-/.test(k)).map((k) => [k, N.MAT[k].name || k]);
  const ZROW = [['main', 'Pagrindinis (1 a.)', 'facade'], ['upper', 'Viršutiniai aukštai', 'upper'], ['accent', 'Akcentai', 'accent'], ['plinth', 'Cokolis', 'plinthMat']];
  function combinedBlock(sel, p) {
    const F = N.Core && N.Core.facade; if (!F || !F.materialSummary) return '';
    const ex = p.exterior || {}, SUM = F.materialSummary(p), Z = F.zones(p), mats = facMats();
    const matName = (id) => (N.MAT[id] || {}).name || '';
    let h = `<h3>${esc(t('Kombinuotas fasadas'))}</h3><p class="mu">${esc(t('Keli apdailos variantai vienam namui: zonos pagal aukštą, sieną, frontonus ir cokolį; siūlė tarp medžiagų.'))}</p>`;
    // medžiagų suvestinė (plotas, kaina)
    h += '<table class="mu" style="width:100%;font-size:12px;border-collapse:collapse">' + SUM.rows.map((r) => `<tr><td><i style="display:inline-block;width:11px;height:11px;margin-right:5px;vertical-align:middle;background:${esc(r.color || '#ccc')};border:1px solid #666"></i>${esc(t(r.name))}</td><td style="text-align:right">${N.fmtN(r.area, 1)} m²</td><td style="text-align:right">~${eur(r.cost)}</td></tr>`).join('') + `<tr><td><b>${esc(t('Iš viso'))}</b></td><td style="text-align:right"><b>${N.fmtN(SUM.area, 1)} m²</b></td><td style="text-align:right"><b>~${eur(SUM.cost)}</b></td></tr></table>`;
    h += `<p class="mu" style="font-size:11px">${esc(t('Kaina – kainyno vnt. kaina × zonos plotas (+ šiltinimas ventiliuojamam fasadui); tikslus skaičius – sąmatoje.'))}</p>`;
    // zonų pasirinkimas
    h += '<div class="f">' + esc(t('Medžiaga pagal zoną')) + '</div>';
    for (const [z, lab, key] of ZROW) {
      const cur = ex[key] || '', opts = (z === 'plinth' ? `<option value=""${cur ? '' : ' selected'}>${esc(t('Dažytas cokolis'))}</option><option value="same"${cur === 'same' ? ' selected' : ''}>${esc(t('Kaip siena'))}</option>` : `<option value=""${cur ? '' : ' selected'}>${esc(z === 'main' ? t('Numatyta') : t('Kaip pagrindinis'))}</option>`) + mats.map(([id, nm]) => `<option value="${esc(id)}"${id === cur ? ' selected' : ''}>${esc(nm)}</option>`).join('');
      h += `<label class="f">${esc(t(lab))}<select data-act="czone" data-z="${z}">${opts}</select></label>`;
    }
    if (ex.accent) h += `<div class="f">${esc(t('Akcentų vieta'))}</div><div class="chips">` + [['auto', 'Automatiškai'], ['gables', 'Frontonai'], ['entrance', 'Įėjimo siena'], ['none', 'Nėra']].map(([k, n]) => `<button class="chip${(ex.accentOn || 'auto') === k ? ' on' : ''}" data-act="caccon" data-id="${k}">${esc(t(n))}</button>`).join('') + `</div><p class="mu" style="font-size:11px">${esc(t('Dabar'))}: ${esc(({ gables: t('frontonai'), entrance: t('įėjimo siena'), none: t('nėra') })[Z.accentOn] || '')}</p>`;
    if (ex.plinthMat && ex.plinthMat !== 'same') h += `<div class="f">${esc(t('Cokolio aukštis'))}</div><div class="chips">` + [45, 60, 80, 100, 120].map((v) => `<button class="chip${(+ex.plinthH || 45) === v ? ' on' : ''}" data-act="cplh" data-id="${v}">${v} cm</button>`).join('') + '</div>';
    // pasirinkta siena (planas)
    if (sel && sel.kind === 'wall' && sel.key && sel.wall && sel.wall.ext !== false) {
      const wf = ((p.wallProps || {})[sel.key] || {}).fac || '';
      h += `<label class="f">${esc(t('Ši siena'))}<select data-act="cwall"><option value=""${wf ? '' : ' selected'}>${esc(t('Kaip aukšto fasadas'))}</option>${mats.map(([id, nm]) => `<option value="${esc(id)}"${id === wf ? ' selected' : ''}>${esc(nm)}</option>`).join('')}</select></label>`;
    }
    const nw = Object.values(p.wallProps || {}).filter((w) => w && w.fac).length;
    if (nw) h += `<p class="mu">${esc(t('Atskirų sienų išimčių'))}: ${nw} <button class="btn sm" data-act="cwall-clear">${esc(t('Šalinti visas'))}</button></p>`;
    // siūlės
    const sm = ex.seam && F.SEAM_STYLES[ex.seam.style] ? ex.seam.style : '';
    h += `<h3>${esc(t('Siūlė / apvadas tarp medžiagų'))}</h3><div class="chips"><button class="chip${sm ? '' : ' on'}" data-act="cseam" data-id="">${esc(t('Be siūlių'))}</button>` + Object.keys(F.SEAM_STYLES).map((k) => `<button class="chip${sm === k ? ' on' : ''}" data-act="cseam" data-id="${k}"><i style="display:inline-block;width:10px;height:10px;margin-right:4px;background:${F.SEAM_STYLES[k][2]};border:1px solid #555"></i>${esc(t(F.SEAM_STYLES[k][0]))}</button>`).join('') + '</div>';
    if (sm) { const S = F.seams(p); h += `<p class="mu">${esc(t('Siūlės'))}: ${N.fmtN(S.len, 1)} m (${esc(t('aukštų sandūros'))} ${N.fmtN(S.band, 1)} · ${esc(t('cokolis'))} ${N.fmtN(S.plinth, 1)} · ${esc(t('kampai'))} ${N.fmtN(S.corner, 1)})${S.len < 0.3 ? ' – ' + esc(t('medžiagos nesikeičia, siūlių nereikia')) : ''}</p>`; }
    // šablonai
    h += `<h3>${esc(t('Kombinacijų šablonai'))} (${COMBOS.length})</h3><div class="chips">` + COMBOS.map(([id, nm]) => `<button class="chip" data-act="ccombo" data-id="${id}">${esc(t(nm))}${ST.fac.cd && ST.fac.cd.rev === p._rev && ST.fac.cd.v[id] != null ? ' · ' + sgn(Math.round(ST.fac.cd.v[id])) : ''}</button>`).join('') + '</div>';
    h += `<button class="btn sm" data-act="ccombo-delta">${esc(t('Rodyti kainų pokytį'))}</button>`;
    return h;
  }
  function onCombined(e, sel, p) {
    const el = e.target, F = N.Core && N.Core.facade;
    const q = (a) => (el.closest ? el.closest('[data-act="' + a + '"]') : null);
    let b;
    if ((b = q('ccombo'))) { const r = applyCombo(p, b.dataset.id); return done(r.ok ? t('Fasado kombinacija pritaikyta') : r.why); }
    if (q('ccombo-delta')) { const v = {}; COMBOS.forEach(([id]) => { const d = I.delta.fn(p, (c) => applyCombo(c, id)); v[id] = d.ok ? d.delta : null; }); ST.fac.cd = { rev: p._rev, v }; N.ItemPanel.refresh(); return true; }
    if ((b = q('cseam'))) { p.exterior = p.exterior || {}; if (b.dataset.id) p.exterior.seam = { style: b.dataset.id }; else delete p.exterior.seam; p._rev = (p._rev || 0) + 1; return done(''); }
    if ((b = q('caccon'))) { p.exterior = p.exterior || {}; p.exterior.accentOn = b.dataset.id; p._rev = (p._rev || 0) + 1; return done(''); }
    if ((b = q('cplh'))) { p.exterior = p.exterior || {}; p.exterior.plinthH = +b.dataset.id; p._rev = (p._rev || 0) + 1; return done(''); }
    if (q('cwall-clear')) { Object.keys(p.wallProps || {}).forEach((k) => { if (p.wallProps[k]) delete p.wallProps[k].fac; }); p._rev = (p._rev || 0) + 1; return done(''); }
    return false;
  }
  function onCombinedInput(e, sel, p) {
    const el = e.target, a = el.dataset && el.dataset.act;
    if (a === 'czone') {
      const z = el.dataset.z, key = (ZROW.find((r) => r[0] === z) || [])[2]; if (!key) return false;
      p.exterior = p.exterior || {};
      if (el.value) { p.exterior[key] = el.value; if (z === 'accent' && !p.exterior.accentOn) p.exterior.accentOn = 'auto'; } else delete p.exterior[key];
      p._rev = (p._rev || 0) + 1; return done('');
    }
    if (a === 'cwall' && sel && sel.key) { const r = I.facade.setZone(p, 'wall:' + sel.key, el.value || null); return done(r.ok ? '' : r.why); }
    return false;
  }
  function onFacClick(e, sel, p) {
    if (onCombined(e, sel, p)) return true;
    const tb = e.target.closest('[data-act="trim"]');
    if (tb) { p.exterior = p.exterior || {}; if (tb.dataset.id) p.exterior.winTrim = { style: 'frame', w: 12, mat: tb.dataset.id }; else p.exterior.winTrim = null; /* #6: „Be apvadų“ – aiškus išjungimas (ne delete – kitaip vėl įsijungia automatiniai balti) */ p._rev = (p._rev || 0) + 1; return done(''); }
    const kb = e.target.closest('[data-act="cornerboards"]');
    if (kb) { p.exterior = p.exterior || {}; if (kb.dataset.id === '0') p.exterior.cornerBoards = false; else delete p.exterior.cornerBoards; p._rev = (p._rev || 0) + 1; return done(''); }
    const cb = e.target.closest('[data-act="cornice"]');
    if (cb) { p.exterior = p.exterior || {}; if (cb.dataset.id) p.exterior.cornice = { style: cb.dataset.id }; else delete p.exterior.cornice; p._rev = (p._rev || 0) + 1; return done(''); }
    const mx = e.target.closest('[data-act="mailbox"]');
    if (mx) { p.exterior = p.exterior || {}; if (mx.dataset.id === '1') p.exterior.mailbox = true; else delete p.exterior.mailbox; p._rev = (p._rev || 0) + 1; return done(''); }
    { const sx = e.target.closest('[data-act^="shut-"],[data-act^="bl-"]');
      if (sx) {
        const act = sx.dataset.act, key = act.startsWith('shut-') ? 'shutters' : 'blinds', what = act.replace(/^(shut|bl)-/, ''), id = sx.dataset.id;
        p.exterior = p.exterior || {};
        if (what === 'style') { if (!id) delete p.exterior[key]; else p.exterior[key] = Object.assign({ mode: 'all' }, p.exterior[key] || {}, { style: id }); }
        else if (p.exterior[key]) { const c = p.exterior[key]; if (what === 'mode') c.mode = id; else if (what === 'col') c.color = id; else if (what === 'closed') c.closed = id === '1'; else if (what === 'drop') c.drop = +id; }
        p._rev = (p._rev || 0) + 1; return done('');
      } }
    { const ix = e.target.closest('[data-act="insw"],[data-act="inst"]'); if (ix) { p.exterior = p.exterior || {}; if (ix.dataset.act === 'insw') p.exterior.insWall = +ix.dataset.id; else p.exterior.insType = ix.dataset.id; p._rev = (p._rev || 0) + 1; return done(''); } }
    { const hx = e.target.closest('[data-act="hnum-style"]'); if (hx) { p.exterior = p.exterior || {}; p.exterior.houseNumber = Object.assign({ text: '' }, p.exterior.houseNumber, { style: hx.dataset.id }); p._rev = (p._rev || 0) + 1; return done(''); } }
    const sb = e.target.closest('[data-act="snow"]');
    if (sb) { p.exterior = p.exterior || {}; if (sb.dataset.id === '1') p.exterior.snowGuards = true; else delete p.exterior.snowGuards; p._rev = (p._rev || 0) + 1; return done(''); }
    const b = e.target.closest('[data-act="fac-apply"]');
    if (!b) return false;
    const ref = I.products.ensure(ST.fac.row, ST.fac.col), zone = ST.fac.scope === 'wall' && sel.key ? 'wall:' + sel.key : /^lvl:/.test(ST.fac.scope) ? 'level:' + ST.fac.scope.slice(4) : zoneOf(sel);
    const r = I.facade.setZone(p, zone, ref);
    return done(r.ok ? t('Fasado medžiaga pakeista') : r.why);
  }
  function onFacInput(e, sel, p) {
    if (p && onCombinedInput(e, sel, p)) return true;
    const el = e.target, a = el.dataset && el.dataset.act;
    if (a === 'facade-kind') { ST.fac.fkind = el.value; ST.fac.row = null; }
    else if (a === 'facade-row') { ST.fac.row = el.value; ST.fac.col = 0; }
    else if (a === 'facade-col') ST.fac.col = +el.value;
    else if (a === 'scope') ST.fac.scope = el.value;
    else if (a === 'hnum') { const p = N.App && N.App.p; if (!p) return false; p.exterior = p.exterior || {}; const v = String(el.value || '').trim().slice(0, 6); if (v) p.exterior.houseNumber = Object.assign({ style: 'plate' }, p.exterior.houseNumber, { text: v }); else delete p.exterior.houseNumber; p._rev = (p._rev || 0) + 1; if (N.App.commit) N.App.commit(); return true; }
    else return false;
    N.ItemPanel.refresh();
    return true;
  }
  const facadeDef = (kinds, extra) => Object.assign({ kinds, order: 10, title: '', render: renderFacade, onClick: onFacClick, onInput: onFacInput,
    quote: (sel, p, patch) => { const d = patch && patch.ref ? I.delta.zone(p, zoneOf(sel), patch.ref) : null; return d && d.ok ? { delta: d.delta } : null; } }, extra || {});
  N.ItemPanel.register('isore-fasadas', facadeDef(['facadeZone']));
  // sienos skydelio skyrius „Išorinė pusė (fasadas)“ (P: kritikas 2 (6), docs/komanda/p.md)
  N.ItemPanel.register('isore-fasadas-siena', facadeDef(['wall'], { side: 'out', title: 'Fasadas' }));

  /* ================= GARAŽO VARTAI ================= */
  const isGarage = (o) => o && /garage/.test(o.type || '');
  const GP = { ribbed: 'Rievės (M)', lribbed: 'Viena rievė (L)', flat: 'Lygūs', cassette: 'Kasetės' };
  const GV = () => ((N.IsoreFable || {}).garage || { variants: [] }).variants; // FABLE „garazo-vartai“ – 6 variantai (3 metaliniai, 2 medžio imitacija, juodi)
  function openingOf(p, sel) { return (p.openings || []).find((o) => o.id === sel.id) || null; }
  function renderGarage(sel, p) {
    const o = openingOf(p, sel);
    if (!isGarage(o)) return '';
    const gp = o.gpanel || 'ribbed';
    let h = `<div class="f">${esc(t('Plokščių raštas'))}</div><div class="chips">` + Object.keys(GP).map((k) => `<button class="chip${k === gp ? ' on' : ''}" data-act="gpanel" data-id="${k}">${esc(t(GP[k]))}</button>`).join('') + '</div>';
    h += `<label class="f"><input type="checkbox" data-act="gwin"${o.gwin ? ' checked' : ''}> ${esc(t('Stiklo juosta'))}</label><div class="f">${esc(t('Spalva'))}</div><div class="chips">` + GV().map((v) => `<button class="chip${(o.gvar || '') === v.id ? ' on' : ''}" data-act="gvar" data-id="${v.id}">${sw(v.c)}${esc(t(v.n))}</button>`).join('') + '</div>';
    if (need('garageDoors')) {
      const R = (N.ISORE_DATA.garazoVartai || {}).rows || [], v = R.filter((r) => r.price && (r.price.installed || r.price.material) && r.kind === 'garage-sectional').map((r) => r.price.installed || r.price.material).sort((a, b) => a - b);
      h += `<p class="mu">${esc(t('Orientacinės segmentinių vartų kainos „nuo“') + ': ' + (v.length ? v[0] + '–' + v[v.length - 1] + ' €' : t('duomenų nėra')) + ' (' + v.length + ' ' + t('šaltiniai') + '; ' + t('sąmatoje – pagal kainyną') + ')')}</p>`;
    }
    return h;
  }
  function onGarage(e, sel, p) {
    const o = openingOf(p, sel);
    if (!isGarage(o)) return false;
    const b = e.target.closest('[data-act]');
    if (!b) return false;
    const a = b.dataset.act;
    if (a === 'gpanel') o.gpanel = b.dataset.id;
    else if (a === 'gvar') { const v = GV().find((q) => q.id === b.dataset.id); if (v) { o.gvar = v.id; o.color = v.c.toLowerCase(); if (v.wood) o.gwood = 1; else delete o.gwood; o.fable = 'garazo-vartai'; } }
    else if (a === 'gcol') o.color = b.dataset.id;
    else if (a === 'gwin') o.gwin = b.checked ? 1 : 0;
    else return false;
    if (p._rev != null) p._rev++;
    return done('');
  }
  N.ItemPanel.register('isore-vartai', { kinds: ['opening'], order: 30, title: 'Garažo vartai', render: renderGarage, onClick: (e, s, p) => (e.target.type === 'checkbox' ? false : onGarage(e, s, p)), onInput: (e, s, p) => (e.target.type === 'checkbox' ? onGarage(e, s, p) : false) });

  /* ================= ĮĖJIMO DURYS SU STOGELIU ================= */
  const extDoor = (p, sel) => { const x = N.Core.facade.extOpenings(p).find((q) => q.o.id === sel.id && q.o.kind === 'door'); return x && !/garage/.test(x.o.type) ? x : null; };
  function renderDoor(sel, p) {
    const x = extDoor(p, sel);
    if (!x) return '';
    const cur = ((p.exterior && p.exterior.attach) || []).find((a) => a.opening === sel.id);
    const cs = cur ? (cur.style === 'glass' ? 'glass' : 'roof') : '';
    const O = [['', 'Be stogelio'], ['roof', 'Šlaitinis stogelis'], ['glass', 'Stiklinis stogelis']];
    let h = msg() + `<div class="f">${esc(t('Stogelis virš durų'))}</div><div class="chips">` + O.map(([id, n]) => `<button class="chip${id === cs ? ' on' : ''}" data-act="canopy" data-id="${id}">${esc(t(n))}</button>`).join('') + '</div>';
    if (cur) h += `<label class="f">${esc(t('Gylis, cm'))}<input type="number" min="60" max="300" step="10" data-act="canopy-d" value="${cur.d}"></label><p class="mu">${esc(t('Kaina') + ': ~' + eur(linesCost(N.Core.facade.attach.lines(Object.assign({}, p, { exterior: Object.assign({}, p.exterior, { attach: [cur] }) })))) + ' (' + t('prielaida – tikslinama') + ')')}</p>`;
    return h;
  }
  function onDoor(e, sel, p) {
    const el = e.target, b = el.closest && el.closest('[data-act]');
    if (!b || !extDoor(p, sel)) return false;
    const a = b.dataset.act;
    if (a === 'canopy') {
      if (!b.dataset.id) { const L = (p.exterior && p.exterior.attach) || []; p.exterior.attach = L.filter((q) => q.opening !== sel.id); if (!p.exterior.attach.length) delete p.exterior.attach; p._rev = (p._rev || 0) + 1; return done(''); }
      const r = I.attach.add(p, { opening: sel.id, style: b.dataset.id === 'glass' ? 'glass' : 'roof' });
      return done(r.ok ? '' : r.why);
    }
    if (a === 'canopy-d') { const cur = ((p.exterior && p.exterior.attach) || []).find((q) => q.opening === sel.id); if (cur) { cur.d = N.clamp(+el.value || 120, 60, 300); p._rev = (p._rev || 0) + 1; } return done(''); }
    return false;
  }
  N.ItemPanel.register('isore-durys', { kinds: ['opening'], order: 25, title: 'Įėjimo durys', render: renderDoor, onClick: (e, s, p) => (e.target.type === 'number' ? false : onDoor(e, s, p)), onInput: (e, s, p) => (e.target.type === 'number' ? onDoor(e, s, p) : false) });

  /* ================= TVORA ================= */
  const FAM = { 'fence-panel': 'fence-panel', 'fence-slat': 'fence-slat', 'fence-wood': 'fence-wood', 'fence-masonry': 'fence-masonry' };
  const siteRec = (p, id) => ((p.site && p.site.objects) || []).find((o) => o.id === id && !o.ref) || null;
  function renderFence(sel, p) {
    const rec = siteRec(p, sel.id);
    if (!rec || !rec.cfg || !(N.FENCES || {})[rec.cfg.family] || rec.cfg.family === 'none' || /hedge/.test(rec.cfg.family)) return '';
    if (!need('fences')) return `<h3>${esc(t('Tvoros gaminys'))}</h3>` + loading();
    const rows = ((N.ISORE_DATA.tvoros || {}).rows || []).filter((r) => FAM[r.kind] && (r.price.installed || r.price.material));
    if (!ST.fence.row || !rows.some((r) => r.id === ST.fence.row)) ST.fence.row = (rows.find((r) => FAM[r.kind] === rec.cfg.family) || rows[0] || {}).id;
    const row = rows.find((r) => r.id === ST.fence.row);
    let h = msg() + `<h3>${esc(t('Tvoros gaminys'))}</h3><label class="f">${esc(t('Gaminys'))}<select data-act="fence-row">${rows.map((r) => opt(r.id, (r.maker || '') + ' ' + (r.series || r.name) + ' – ' + (r.price.installed || r.price.material) + ' ' + r.price.unit, r.id === ST.fence.row)).join('')}</select></label>`;
    if (row) h += `<p class="mu">${esc(t('Šeima') + ': ' + (N.FENCES[FAM[row.kind]] || {}).name + (row.dims && row.dims.aukstis_mm ? ' · ' + t('aukštis') + ' ' + row.dims.aukstis_mm + ' mm' : '') + (row.price.verified ? '' : ' · ' + t('prielaida – tikslinama')))}</p><button class="btn" data-act="fence-apply">${esc(t('Taikyti (šeima ir aukštis)'))}</button><p class="mu">${esc(t('Sąmatoje tvora skaičiuojama pagal šeimos kainą; gaminio kaina – orientacinė.'))}</p>`;
    return h;
  }
  function onFence(e, sel, p) {
    const el = e.target, rec = siteRec(p, sel.id);
    if (el.dataset && el.dataset.act === 'fence-row') { ST.fence.row = el.value; N.ItemPanel.refresh(); return true; }
    if (el.closest && el.closest('[data-act="fence-apply"]') && rec) {
      const row = I.products.rowsOf ? null : ((N.ISORE_DATA.tvoros || {}).rows || []).find((r) => r.id === ST.fence.row);
      if (!row) return false;
      rec.cfg.family = FAM[row.kind];
      if (row.dims && row.dims.aukstis_mm) rec.cfg.h = Math.round(row.dims.aukstis_mm / 10);
      rec.cfg.product = row.id;
      return done(t('Tvora pakeista'));
    }
    return false;
  }
  /* Portikas / kolonada (plano daiktas iš grupės „Architektūra“): kolonų skaičius, skersmuo, frontono aukštis, balkonas virš, laiptai – skaičiais (3D ±10 cm) */
  const colItem = (p, sel) => { const it = (p.items || []).find((i) => i.id === sel.id), d = it && N.ITEMS && N.ITEMS[it.cat]; return d && d.arch && (d.arch.type === 'colonnade' || d.arch.type === 'balcony' || d.arch.type === 'juliet') ? it : null; };
  function renderColon(sel, p) {
    const it = colItem(p, sel); if (!it) return '';
    if (N.ITEMS[it.cat].arch.type !== 'colonnade') return `<h3>${esc(t('Balkonas'))}</h3><label class="f"><input type="checkbox" data-act="col-c" data-k="noDoor"${it.noDoor ? ' checked' : ''}> ${esc(t('Be automatinių durų'))}</label>`;
    const rec = N.IsoreArch.list(p).find((q) => q.itemId === it.id) || {}, pr = (N.IsoreArch.variantOf('colonnade', (N.ITEMS[it.cat].arch || {}).variant) || { p: {} }).p;
    const val = (k, d) => (it[k] != null ? it[k] : rec[k] != null ? rec[k] : d != null ? d : '');
    const num = (k, lab, d, st) => `<label class="f">${esc(t(lab))}<input type="number" step="${st || 1}" data-act="col-n" data-k="${k}" value="${esc(val(k, d))}"></label>`;
    const chk = (k, lab) => `<label class="f"><input type="checkbox" data-act="col-c" data-k="${k}"${(it[k] != null ? +it[k] : +pr[k]) ? ' checked' : ''}> ${esc(t(lab))}</label>`;
    return `<h3>${esc(t('Portikas / kolonada'))}</h3>${num('cols', 'Kolonų skaičius', pr.n || 3)}${num('cd', 'Kolonos skersmuo, cm', pr.cd || 32, 2)}${num('rise', 'Frontono aukštis, cm', '', 5)}${chk('bal', 'Balkonas virš portiko')}${chk('steps', 'Priekiniai laiptai')}<p class="mu">${esc(t('Plotis, gylis ir aukštis – daikto matmenų laukuose.'))}</p>`;
  }
  function onColon(e, sel, p) {
    const el = e.target, it = colItem(p, sel); if (!it || !el.dataset) return false;
    if (el.dataset.act === 'col-n') { const v = el.value === '' ? null : +el.value; if (v == null || !isFinite(v)) delete it[el.dataset.k]; else it[el.dataset.k] = el.dataset.k === 'cols' ? Math.max(2, Math.min(14, Math.round(v))) : v; delete it.sn; return done(''); }
    if (el.dataset.act === 'col-c') { it[el.dataset.k] = el.checked ? 1 : 0; delete it.sn; return done(''); }
    return false;
  }
  N.ItemPanel.register('isore-kolonada', { kinds: ['item'], order: 31, title: '', render: renderColon, onClick: (e, s, p) => (e.target.type === 'number' || e.target.type === 'checkbox' ? false : onColon(e, s, p)), onInput: onColon });
  N.ItemPanel.register('isore-tvora', { kinds: ['siteobj'], order: 30, title: '', render: renderFence, onClick: onFence, onInput: onFence });
  N.IsoreSkydelis = { state: ST, drainage, combos: COMBOS, applyCombo, facHTML: (p, sel) => renderFacade(sel || { kind: 'facade', wall: null }, p), combined: { click: onCombined, input: onCombinedInput } };
})();
