/* T34. Perdangos tarpatramis – UI (agentas S1): normų sąrašo pasiūlymų mygtukai („Pataisyti: …“), laukas plane ir pjūvyje,
   sijos (punktyru) ir kolonos plane ir pjūviuose, sienos skydelyje „Padaryti laikančia siena“ / „Padaryti pertvara“.
   Skaičiavimai – app/js/core/structure.js (N.Core.Structure); kiekvienas pasiūlymas – vienas app.commit() (vienas atšaukimo žingsnis).
   API: N.Span = N.Core.Structure + { apply(app, f, k), planOverlay(p, li, s), planHook, sectHook, focus(app, f), showSection(app, f),
        buttonsHTML(p, f, list, i), click(app, d), wallPanelHTML(app, w), toggleBear(app, w), hi }. */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G, CS = N.Core.Structure;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const f1 = (v) => N.fmtN(v, 1);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const COL = '#e8590c';
  const lvls = (p) => p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length).sort((a, b) => a - b);
  const unit = (a, b) => { const L = G.dist(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  const onLine = (q, w) => (N.onBearLine ? N.onBearLine(q, w) : false);
  const rectPts = (r) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]];

  /** Pritaiko pasiūlymą: vienas app.commit() – vienas atšaukimo žingsnis. */
  function apply(app, f, k) {
    if (!app || app.locked || !f || !f.bay) return false;
    const pr = CS.proposals(app.p, f).find((x) => x.k === k);
    if (!pr) return false;
    CS.applyOps(app.p, pr.ops);
    settleColumns(app.p);
    N.Span.hi = null;
    app.commit();
    if (app.toast) app.toast(t('Pritaikyta: {l}. Atšaukti – Ctrl+Z.', { l: pr.label }));
    return true;
  }

  /* ---------- Planas (programoje) ---------- */
  /** Sijos – punktyras, kolonos – juodi kvadratai, laikančios vidinės sienos – štrichuotė; paryškintas laukas. */
  function planOverlay(p, li, s) {
    const px = (v) => (v / s).toFixed(2);
    let h = '<g class="t34" pointer-events="none">';
    N.levelGeom(p, li).walls.forEach((w) => {
      if (w.ext || w.kind === 'fence' || !N.isBearingWall(w)) return;
      h += `<line x1="${w.a[0]}" y1="${w.a[1]}" x2="${w.b[0]}" y2="${w.b[1]}" stroke="#111317" stroke-width="${((w.t || 12) * 0.55).toFixed(1)}" stroke-dasharray="${px(3)} ${px(3)}" stroke-opacity="0.85"/>`;
    });
    CS.beamsOf(p, li).forEach((b, i) => {
      const r = CS.beamRow(b), hw = (r.bMm || 200) / 20, u = unit(b.a, b.b), n = [-u[1] * hw, u[0] * hw];
      [1, -1].forEach((sg) => { h += `<line x1="${(b.a[0] + n[0] * sg).toFixed(1)}" y1="${(b.a[1] + n[1] * sg).toFixed(1)}" x2="${(b.b[0] + n[0] * sg).toFixed(1)}" y2="${(b.b[1] + n[1] * sg).toFixed(1)}" stroke="#7a2e8e" stroke-width="${px(1.6)}" stroke-dasharray="${px(7)} ${px(4)}"/>`; });
      const m = [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2], ang = (Math.atan2(u[1], u[0]) * 180) / Math.PI, a2 = ang > 90 || ang < -90 ? ang + 180 : ang;
      h += `<text x="${m[0].toFixed(1)}" y="${(m[1] - hw - 4).toFixed(1)}" font-size="${px(11)}" fill="#7a2e8e" text-anchor="middle" transform="rotate(${a2.toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)})">S-${CS.allBeams(p).indexOf(b) + 1} ${esc(r.id)}</text>`;
    });
    CS.colsOf(p, li).forEach((c) => { const hw = (CS.colRow(c).bMm || 100) / 20 + 2; h += `<rect x="${c.x - hw}" y="${c.y - hw}" width="${2 * hw}" height="${2 * hw}" fill="#111317"/>`; });
    const H = N.Span.hi;
    if (H && H.p === p && H.li === li) h += `<polygon points="${rectPts(H.rect).map((v) => v.join(',')).join(' ')}" fill="${COL}" fill-opacity="0.14" stroke="${COL}" stroke-width="${px(2.5)}" stroke-dasharray="${px(9)} ${px(5)}"/><line x1="${H.A[0]}" y1="${H.A[1]}" x2="${H.B[0]}" y2="${H.B[1]}" stroke="${COL}" stroke-width="${px(2.5)}"/>`;
    h += '</g>';
    // V2-E5: pasirenkamos sijos ir kolonos (data-k="sup" – plan2d.js hit); pažymėta – mėlynai
    const sel = N.App && N.App.sel && N.App.sel.kind === 'support' ? N.App.sel.id : null;
    let hs = '<g class="t34s">';
    CS.beamsOf(p, li).forEach((b) => {
      const hw = (CS.beamRow(b).bMm || 200) / 20, on = b.id === sel;
      hs += `<line data-k="sup" data-id="${esc(b.id)}" x1="${b.a[0]}" y1="${b.a[1]}" x2="${b.b[0]}" y2="${b.b[1]}" stroke="${on ? '#2d7ff9' : '#000'}" stroke-opacity="${on ? 0.45 : 0}" stroke-width="${Math.max(+px(12), 2 * hw + 6).toFixed(1)}" style="cursor:pointer;pointer-events:stroke"/>`;
    });
    CS.colsOf(p, li).forEach((c) => {
      const hw = (CS.colRow(c).bMm || 100) / 20 + 6, on = c.id === sel;
      hs += `<rect data-k="sup" data-id="${esc(c.id)}" x="${c.x - hw}" y="${c.y - hw}" width="${2 * hw}" height="${2 * hw}" fill="${on ? '#2d7ff9' : '#000'}" fill-opacity="${on ? 0.45 : 0}" style="cursor:pointer;pointer-events:all"/>`;
    });
    return h + hs + '</g>';
  }

  /* ---------- V2-E5: sijos ar kolonos savybės (skydelis), profilio keitimas, šalinimas ---------- */
  const supOf = (p, id) => (p.supports || []).find((x) => x.id === id) || null;
  /** Atramos kiekiai ir kaina (PriceBook): {name, label, len, clear, kg, m3, code, mult, qty, price, okSpan, maxSpan, cols} */
  function supInfo(p, x) {
    const PB = N.Core.PriceBook, beam = x.kind === 'beam';
    if (beam) {
      const R = CS.beamRow(x), L = G.dist(x.a, x.b) / 100, mult = R.price === 'SIJ-02' ? (R.m3m || 0.0504) / 0.0504 : (R.kgm || 61.3) / 61.3;
      const u = PB.unit(R.price || 'SIJ-01', mult), n = CS.allBeams(p).indexOf(x) + 1;
      // tarpatramis tarp kolonų (jei jos ant sijos) – profilio patikrai
      const nc = CS.allCols(p).filter((c) => c.beam === x.id).length, span = (x.clear || L * 100) / (nc + 1);
      return { label: 'S-' + n, name: t(R.name), R, len: L, clear: (x.clear || 0) / 100, span: span / 100, kg: R.kgm ? R.kgm * L : 0, m3: R.m3m ? R.m3m * L : 0, code: R.price || 'SIJ-01', mult, qty: L, price: u.t * L, maxSpan: R.maxSpanCm / 100, okSpan: span <= R.maxSpanCm + 0.5, cols: nc };
    }
    const R = CS.colRow(x, p), cm = +((R.kgm || 14.7) / 14.7).toFixed(3), u = PB.unit(R.price || 'KOL-01', cm), n = CS.allCols(p).indexOf(x) + 1; // TK-603: parinkta pagal apkrovą
    const top = N.levelZ(p, x.level) + (N.getLevel(p, x.level) || { height: 280 }).height, bm = CS.allBeams(p).find((b) => b.id === x.beam);
    const hgt = (top - N.levelZ(p, x.level) - (bm && bm.level === x.level ? (CS.beamRow(bm).hMm || 200) / 10 : 0)) / 100;
    return { label: 'K-' + n, name: t(R.name), R, height: hgt, code: R.price || 'KOL-01', mult: cm, qty: 1, price: u.t, okSpan: true };
  }
  function supportPanelHTML(app, id) {
    const p = app.p, x = supOf(p, id);
    if (!x) return '';
    const I = supInfo(p, x), money = (v) => (N.fmtE ? N.fmtE(Math.round(v)) : Math.round(v) + ' €'), nf = (v, d) => N.fmtN(v, d);
    const rows = x.kind === 'beam' ? ((N.STRUCT_RULES || {}).beam || {}).rows || [] : ((N.STRUCT_RULES || {}).column || {}).rows || [];
    const opts = rows.map((r) => `<option value="${esc(r.id)}"${r.id === x.product ? ' selected' : ''}>${esc(t(r.name))}${r.maxSpanCm ? ' – ' + esc(t('iki {m} m', { m: nf(r.maxSpanCm / 100, 1) })) : ''}</option>`).join('');
    let h = `<div><h2>${esc(x.kind === 'beam' ? t('Sija {n}', { n: I.label }) : t('Kolona {n}', { n: I.label }))}</h2><h3>${esc(I.name)}</h3>`;
    h += `<label class="f">${esc(t('Profilis'))}<select id="f-supprod">${opts}</select></label><div class="nroom">`;
    const kv = (k, v) => `<div class="nri"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
    if (x.kind === 'beam') {
      h += kv(t('Ilgis (tarp sienų ašių)'), nf(I.len, 2) + ' m') + kv(t('Laisvas tarpatramis'), nf(I.clear, 2) + ' m' + (I.cols ? ' · ' + t('tarp kolonų {s} m', { s: nf(I.span, 2) }) : ''));
      h += I.kg ? kv(t('Plienas'), nf(I.kg, 0) + ' kg (' + nf(I.R.kgm, 1) + ' kg/m)') : kv(t('Mediena'), nf(I.m3, 3) + ' m³');
    } else h += kv(t('Aukštis'), nf(I.height, 2) + ' m') + kv(t('Aukštas'), N.levelName(x.level));
    h += kv(t('Kaina (sąmata, {c})', { c: I.code }), money(I.price)) + '</div>';
    if (!I.okSpan) h += `<div class="note warn">${esc(t('Profilio tipinis tarpatramis {m} m mažesnis už sijos {s} m – rinkitės stipresnį profilį (patikrinti konstruktoriui).', { m: nf(I.maxSpan, 1), s: nf(I.span, 1) }))}</div>`;
    h += `<p class="mu">${esc(t('Profilis ir ribos – prielaida, tikslina konstruktorius. Keičiant profilį atsinaujina 3D, pjūviai ir sąmata.'))}</p>`;
    h += `<div class="row"><button class="btn danger" data-act="del">${esc(x.kind === 'beam' ? t('Pašalinti siją (su jos kolonomis)') : t('Pašalinti koloną'))}</button></div></div>`;
    return h;
  }
  /** Profilio keitimas: vienas app.commit(). */
  function setProduct(app, val) {
    const x = app.sel && supOf(app.p, app.sel.id);
    if (!x || app.locked) return true;
    const rows = x.kind === 'beam' ? ((N.STRUCT_RULES || {}).beam || {}).rows || [] : ((N.STRUCT_RULES || {}).column || {}).rows || [];
    const r = rows.find((q) => q.id === val);
    if (!r) return true;
    x.product = r.id; if (r.mat) x.mat = r.mat;
    app.commit();
    return true;
  }
  /** V2-E5: įrankiai „Sija“ ir „Kolona“ plane – vienas app.commit() kiekvienam spustelėjimui. */
  function toolClick(app, tool, w, flip) {
    if (app.locked) { if (app.lockedToast) app.lockedToast(); return; }
    const p = app.p, li = app.level;
    if (tool === 'beam') {
      const b = CS.manualBeam(p, li, w, flip);
      if (!b) { if (app.toast) app.toast(t('Čia sijos neatremsite į laikančias sienas – spustelėkite patalpoje tarp laikančių sienų.')); return; }
      CS.applyOps(p, { supports: [b] });
      app.sel = { kind: 'support', id: b.id };
      app.commit();
      const R = CS.beamRow(b);
      if (app.toast) app.toast(t('Pridėta sija {s}, L = {l} m. Atšaukti – Ctrl+Z.', { s: R.id, l: f1(b.clear / 100) }) + (b.clear > R.maxSpanCm + 0.5 ? ' ' + t('Profilio neužtenka – pridėkite koloną.') : ''));
      return;
    }
    const cs = CS.manualColumn(p, li, w);
    if (!cs) { if (app.toast) app.toast(t('Kolona statoma po sija – spustelėkite ant sijos (įrankis „Sija“ ją prideda).')); return; }
    CS.applyOps(p, { supports: cs });
    app.sel = { kind: 'support', id: cs[0].id };
    app.commit();
    if (app.toast) app.toast(t('Pridėta kolona{d}. Atšaukti – Ctrl+Z.', { d: cs.length > 1 ? t(' (ir {n} žemesniuose aukštuose iki pamato)', { n: cs.length - 1 }) : '' }));
  }
  /** Įrankio peržiūra po pele: būsima sija (punktyru) ar kolonos vieta ant sijos. */
  function toolPreview(p, li, w, tool, flip, s) {
    const px = (v) => (v / s).toFixed(2);
    if (tool === 'beam') {
      const b = CS.manualBeam(p, li, w, flip);
      if (!b) return '';
      const R = CS.beamRow(b), bad = b.clear > R.maxSpanCm + 0.5, col = bad ? '#d4351c' : '#7a2e8e';
      return `<g pointer-events="none"><line x1="${b.a[0]}" y1="${b.a[1]}" x2="${b.b[0]}" y2="${b.b[1]}" stroke="${col}" stroke-width="${px(3)}" stroke-dasharray="${px(8)} ${px(5)}"/><text x="${w[0]}" y="${w[1] - 14 / s}" font-size="${px(12)}" fill="${col}" text-anchor="middle">${esc(R.id)} · L = ${f1(b.clear / 100)} m</text></g>`;
    }
    const cs = CS.manualColumn(p, li, w);
    if (!cs) return '';
    const c = cs[0], hw = 8;
    return `<rect pointer-events="none" x="${c.x - hw}" y="${c.y - hw}" width="${2 * hw}" height="${2 * hw}" fill="#111317" fill-opacity="0.5"/>`;
  }
  /** T77: aukšto skydelyje (viršutinis aukštas po šlaitiniu stogu) – „Lubų tipas: g/b plokštė (numatyta) | medinės sijos su šiltinimu“
   *  su kainos pokyčiu prie kiekvieno pasirinkimo (sąmata kopijoje, kaip „Kaina dabar“). */
  const ceilCache = new WeakMap(); // E12: tas pats projektas ir _rev – sąmatos kopijoje neskaičiuojamos iš naujo (skydelis perpiešiamas kelis kartus)
  function ceilOptions(p, li) {
    const ck = ceilCache.get(p), key = (p._rev || 0) + '|' + li + '|' + (N.PRICES_REV || 0) + '|' + (N.LANG || '');
    if (ck && ck.key === key) return ck.v;
    const v = ceilOptions0(p, li);
    ceilCache.set(p, { key, v });
    return v;
  }
  function ceilOptions0(p, li) {
    const L = N.getLevel(p, li), sl = L && CS.slabsD(p).find((d) => d.li === li && d.kind === 'top');
    if (!sl) return null;
    const cur = L.ceil === 'timber' ? 'timber' : 'rc', t0 = (N.Core && N.Core.derive ? N.Core.derive(p).cost : N.estimate(p)).total; // sparta: dabartinė sąmata – iš D (jau suskaičiuota kainos juostelei)
    const alt = (v) => { const c = N.clone(p), Lc = N.getLevel(c, li); if (v === 'timber') Lc.ceil = 'timber'; else delete Lc.ceil; c._rev = (c._rev || 0) + 1; return N.estimate(c).total - t0; };
    return { cur, opts: [{ v: 'rc', label: t('G/b plokštė (numatyta)'), d: cur === 'rc' ? 0 : alt('rc') }, { v: 'timber', label: t('Medinės sijos su šiltinimu'), d: cur === 'timber' ? 0 : alt('timber') }] };
  }
  /** Sparta: kainos pokytis (sąmata projekto kopijoje) skaičiuojamas ne per commit, o fone ~600 ms po paskutinio keitimo; kol
   *  skaičiuojama – pasirinkimai be kainos, paskui skydelis perpiešiamas. Jau suskaičiuota (ta pati _rev, kainos, kalba) – iškart. */
  let ceilT = null;
  function ceilPanelHTML(app, li) {
    const p = app.p, ck = ceilCache.get(p), key = (p._rev || 0) + '|' + li + '|' + (N.PRICES_REV || 0) + '|' + (N.LANG || '');
    let O = ck && ck.key === key ? ck.v : null, wait = false;
    if (!O) {
      const L = N.getLevel(p, li), sl = L && CS.slabsD(p).find((d) => d.li === li && d.kind === 'top');
      if (!sl) return '';
      const cur = L.ceil === 'timber' ? 'timber' : 'rc';
      O = { cur, opts: [{ v: 'rc', label: t('G/b plokštė (numatyta)'), d: 0 }, { v: 'timber', label: t('Medinės sijos su šiltinimu'), d: 0 }] };
      wait = true;
      clearTimeout(ceilT);
      ceilT = setTimeout(() => {
        const go = () => {
          if (app.p !== p || !document.querySelector('#pb #f-ceiltype[data-wait]')) return; // skydelis ar projektas jau kitas
          const k2 = (p._rev || 0) + '|' + li + '|' + (N.PRICES_REV || 0) + '|' + (N.LANG || '');
          if (k2 !== key) return; // projektas pasikeitė – naujas skydelis pats suplanuos
          ceilOptions(p, li);
          app.renderPanel();
        };
        if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 1500 }); else go();
      }, 600);
    }
    const m = (d) => (Math.abs(d) < 0.5 ? '' : ' (' + (d > 0 ? '+' : '−') + (N.fmtE ? N.fmtE(Math.round(Math.abs(d))) : Math.round(Math.abs(d)) + ' €') + ')');
    return `<label class="f">${esc(t('Lubų tipas (perdanga po stogu)'))}<select id="f-ceiltype"${wait ? ' data-wait="1"' : ''}>${O.opts.map((o) => `<option value="${o.v}"${o.v === O.cur ? ' selected' : ''}>${esc(o.label + m(o.d))}</option>`).join('')}</select></label>${O.cur === 'timber' ? `<p class="mu">${esc(t('Medinės sijos C24 kas 60 cm su mineraline vata; tarpatramis tikrinamas pagal medinių sijų lentelę (kaina – prielaida, tikslinama).'))}</p>` : ''}`;
  }
  function setCeil(app, v) {
    const L = N.getLevel(app.p, app.level);
    if (!L || app.locked) return true;
    if (v === 'timber') L.ceil = 'timber'; else delete L.ceil;
    app.commit();
    return true;
  }
  /** Patalpos skydelyje: perdangos virš jos plokščių kryptis (tarpatramis skaičiuojamas ta kryptimi). */
  function roomPanelHTML(app, r) {
    const p = app.p, sl = CS.slabs(p).find((x) => x.li === r.level);
    if (!sl) return '';
    const c = G.centroid(r.pts), g = G.inPoly(c, r.pts) ? CS.spanAt(p, r.level, c) : null, cur = r.slabDir || 'auto';
    const o = (v, l) => `<option value="${v}"${cur === v ? ' selected' : ''}>${esc(l)}</option>`;
    const sp = g && isFinite(g.span) ? t('tarpatramis {s} m (riba {m} m)', { s: f1(g.span / 100), m: f1(sl.row.maxSpanCm / 100) }) : '';
    return `<div><h2>${esc(t('Perdanga virš patalpos'))}</h2><label class="f">${esc(t('Plokščių kryptis'))}<select id="f-slabdir">${o('auto', t('Automatiškai – trumpesne kryptimi'))}${o('x', t('Išilgai x (rytai–vakarai)'))}${o('y', t('Išilgai y (šiaurė–pietūs)'))}</select></label>${sp ? `<p class="mu">${esc(sp)}</p>` : ''}</div>`;
  }
  /** V2-E5: tempimas plane. Sija – slenkama (kartu su kolonomis), paleidus – galai vėl ant laikančių sienų (CS.refitBeam);
   *  kolona – slenka išilgai savo sijos (kartu su kolonomis po ja žemesniuose aukštuose). Vienas app.commit() paleidus. */
  function dragStart(p, id, w) {
    const x = supOf(p, id);
    if (!x) return null;
    return { type: 'movesup', id, start: w, orig: JSON.parse(JSON.stringify(p.supports || [])), moved: false };
  }
  function dragTo(p, d, w) {
    const dx = w[0] - d.start[0], dy = w[1] - d.start[1];
    if (!d.moved && Math.hypot(dx, dy) < 3) return false;
    d.moved = true;
    const O = new Map(d.orig.map((q) => [q.id, q])), x = supOf(p, d.id), o = O.get(d.id);
    if (!x || !o) return false;
    if (x.kind === 'beam') {
      const e = unit(o.a, o.b), n = [-e[1], e[0]], k = dx * n[0] + dy * n[1]; // tik statmenai sijai (išilgai ji vis tiek remiasi į sienas)
      x.a = [o.a[0] + n[0] * k, o.a[1] + n[1] * k]; x.b = [o.b[0] + n[0] * k, o.b[1] + n[1] * k];
      (p.supports || []).forEach((c) => { if (c.kind === 'column' && (c.beam === x.id || c.under === x.id)) { const oc = O.get(c.id); c.x = oc.x + n[0] * k; c.y = oc.y + n[1] * k; } });
    } else {
      const bm = CS.allBeams(p).find((b) => b.id === x.beam);
      let nx = o.x + dx, ny = o.y + dy;
      if (bm) { const pr = G.proj(bm.a, bm.b, [nx, ny]); const tc = Math.min(0.95, Math.max(0.05, pr.tc)); nx = bm.a[0] + (bm.b[0] - bm.a[0]) * tc; ny = bm.a[1] + (bm.b[1] - bm.a[1]) * tc; }
      nx = Math.round(nx); ny = Math.round(ny);
      (p.supports || []).forEach((c) => { const oc = O.get(c.id); if (c.kind === 'column' && c.under && c.under === x.beam && oc && oc.x === o.x && oc.y === o.y) { c.x = nx; c.y = ny; } });
      x.x = nx; x.y = ny;
    }
    return true;
  }
  /** Paleidus: sija – CS.refitBeam (nepavykus – grąžinama, kur buvo); true – reikia commit. */
  function dragEnd(app, d) {
    const p = app.p;
    if (!d || !d.moved) return false;
    const x = supOf(p, d.id);
    if (x && x.kind === 'beam') {
      const mid = [(x.a[0] + x.b[0]) / 2, (x.a[1] + x.b[1]) / 2];
      if (!CS.refitBeam(p, x, mid)) { p.supports = d.orig; if (app.toast) app.toast(t('Čia sijos neatremsite į laikančias sienas – grąžinta.')); return true; }
    }
    return true;
  }
  /** Šalinimas: sija – kartu su jos kolonomis (ir kolonomis po jomis žemesniuose aukštuose). */
  function removeSupport(app, id) {
    const p = app.p, x = supOf(p, id);
    if (!x || app.locked) return true;
    const drop = new Set([id]);
    if (x.kind === 'beam') (p.supports || []).forEach((c) => { if (c.kind === 'column' && (c.beam === id || c.under === id)) drop.add(c.id); });
    p.supports = (p.supports || []).filter((q) => !drop.has(q.id));
    app.sel = null;
    app.commit();
    if (app.toast) app.toast(t('Pašalinta. Atšaukti – Ctrl+Z.'));
    return true;
  }

  /* ---------- Brėžiniai: plano lapas ir pjūviai ---------- */
  const Yf = (q) => [q[0], -q[1]];
  function planHook(r, p, li, S) {
    const out = r.out, bm = CS.beamsOf(p, li), cs = CS.colsOf(p, li);
    if (!bm.length && !cs.length) return;
    const u = (mm) => (mm * S) / 10;
    bm.forEach((b) => {
      const R = CS.beamRow(b), hw = (R.bMm || 200) / 20, e = unit(b.a, b.b), n = [-e[1] * hw, e[0] * hw];
      const q = [[b.a[0] + n[0], b.a[1] + n[1]], [b.b[0] + n[0], b.b[1] + n[1]], [b.b[0] - n[0], b.b[1] - n[1]], [b.a[0] - n[0], b.a[1] - n[1]]].map(Yf);
      out.ln(q[0], q[1], 'hid', { L: 'KONSTRUKCIJOS', dash: true, col: '#111317' });
      out.ln(q[3], q[2], 'hid', { L: 'KONSTRUKCIJOS', dash: true, col: '#111317' });
      const m = [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2], ang = (Math.atan2(-e[1], e[0]) * 180) / Math.PI, a2 = ang > 90 || ang < -90 ? ang + 180 : ang;
      out.tx(m[0] - n[0] * 1.6, -(m[1] - n[1] * 1.6) + u(0.8), 'S-' + (CS.allBeams(p).indexOf(b) + 1) + ' ' + R.id + ', L = ' + Math.round(G.dist(b.a, b.b) * 10) + ' mm', { h: 1.9, rot: a2, L: 'KONSTRUKCIJOS', halo: true });
    });
    cs.forEach((c) => { const hw = (CS.colRow(c).bMm || 100) / 20; out.rect(c.x - hw, -(c.y - hw), c.x + hw, -(c.y + hw), 'cut', { f: '#111317', L: 'KONSTRUKCIJOS' }); out.tx(c.x + hw + u(1), -c.y - u(2.6), 'K-' + (CS.allCols(p).indexOf(c) + 1), { h: 1.8, a: 'start', L: 'KONSTRUKCIJOS', halo: true }); });
  }
  /** Pjūvis: perkirstos sijos – užpildyti stačiakampiai po perdanga, matomos – kontūras; kolonos; paryškintas laukas (tik programoje). */
  function sectHook(r, p, sec, S, o) {
    const out = r.out, D = N.Drawings, fr = D.secFrame(sec);
    const lv = lvls(p);
    const u = (mm) => (mm * S) / 10;
    const zTop = (li) => { const L = N.getLevel(p, li) || { height: 280, slab: 30 }; return N.levelZ(p, li) + L.height; };
    CS.allBeams(p).forEach((b, i) => {
      if (!lv.includes(b.level)) return;
      const R = CS.beamRow(b), z1 = zTop(b.level), z0 = z1 - (R.hMm || 200) / 10, hw = (R.bMm || 200) / 20;
      const da = fr.d(b.a[0], b.a[1]) - fr.d0, db = fr.d(b.b[0], b.b[1]) - fr.d0;
      const fill = R.mat === 'glulam' ? { f: '#e9d6a8', pat: 'wood' } : { f: '#4b505a' };
      if (da * db < 0) { // perkirsta
        const tt = da / (da - db), q = [b.a[0] + (b.b[0] - b.a[0]) * tt, b.a[1] + (b.b[1] - b.a[1]) * tt], h = fr.h(q[0], q[1]);
        const e = unit(b.a, b.b), k = Math.abs(e[0] * fr.hx[0] + e[1] * fr.hx[1]), w = k > 0.9 ? G.dist(b.a, b.b) / 2 : hw / Math.max(0.2, Math.sqrt(1 - k * k));
        out.rect(h - w, z0, h + w, z1, 'cut', Object.assign({ L: 'PJUVIAI' }, fill));
        out.tx(h, z0 - u(3), 'S-' + (i + 1) + ' ' + R.id, { h: 1.8, L: 'MATMENYS', halo: true });
      } else if (Math.max(da, db) < 0) { // už pjūvio plokštumos – matoma
        const ha = fr.h(b.a[0], b.a[1]), hb = fr.h(b.b[0], b.b[1]);
        if (Math.abs(ha - hb) < 1) out.rect(ha - hw, z0, ha + hw, z1, 'thin', { L: 'PJUVIAI', dash: true });
        else out.rect(Math.min(ha, hb), z0, Math.max(ha, hb), z1, 'hid', { L: 'PJUVIAI' });
      }
    });
    CS.allCols(p).forEach((c, i) => {
      if (!lv.includes(c.level)) return;
      const R = CS.colRow(c), hw = (R.bMm || 100) / 20, d = fr.d(c.x, c.y) - fr.d0, h = fr.h(c.x, c.y), z0 = N.levelZ(p, c.level);
      const bm = CS.allBeams(p).find((b) => b.id === c.beam || b.id === c.under), zt = c.beam && bm ? zTop(c.level) - (CS.beamRow(bm).hMm || 200) / 10 : zTop(c.level);
      if (Math.abs(d) <= hw) out.rect(h - hw, z0, h + hw, zt, 'cut', { f: '#4b505a', L: 'PJUVIAI' });
      else if (d < 0) out.rect(h - hw, z0, h + hw, zt, 'thin', { L: 'PJUVIAI' });
      else return;
      out.tx(h, z0 + u(2), 'K-' + (i + 1), { h: 1.7, L: 'MATMENYS', halo: true });
    });
    // padiniai pamatai po apatinėmis kolonomis
    CS.pads(p).forEach((q) => {
      const d = fr.d(q.x, q.y) - fr.d0, h = fr.h(q.x, q.y), hw = q.size / 2;
      if (Math.abs(d) <= hw) out.rect(h - hw, q.z0, h + hw, q.z1, 'cut', { f: '#8a8f97', pat: 'conc', L: 'PJUVIAI' });
      else if (d < 0) out.rect(h - hw, q.z0, h + hw, q.z1, 'hid', { L: 'PJUVIAI' });
    });
    const H = N.Span.hi;
    if (o && o.hi && H && H.p === p) {
      const iv = D._internal.cutInterval(rectPts(H.rect), sec);
      const L = N.getLevel(p, H.li) || { height: 280, slab: 30 }, z0 = N.levelZ(p, H.li) + L.height;
      iv.forEach(([h0, h1]) => {
        out.rect(h0, z0 - 12, h1, z0 + L.slab + 12, 'thin', { f: COL, op: 0.28, col: COL, L: 'MATMENYS' });
        out.tx((h0 + h1) / 2, z0 + L.slab + u(5), t('Tarpatramis {s} m > {m} m', { s: f1(H.span / 100), m: f1(H.lim / 100) }), { h: 2.4, b: true, col: COL, L: 'MATMENYS', halo: true });
      });
    }
  }
  /** Pamatų planas: padiniai pamatai po apatinėmis kolonomis (betonas, kolonos kontūras, žymuo PP-n su matmenimis). */
  function foundHook(r, p, S) {
    const P = CS.pads(p);
    if (!P.length) return;
    const out = r.out, u = (mm) => (mm * S) / 10;
    P.forEach((q, i) => {
      const h = q.size / 2, cw = (CS.colRow(q.col).bMm || 100) / 20;
      out.rect(q.x - h, -(q.y - h), q.x + h, -(q.y + h), 'cut', { f: '#8a8f97', pat: 'conc', L: 'SIENOS' });
      out.rect(q.x - cw, -(q.y - cw), q.x + cw, -(q.y + cw), 'cut', { f: '#111317', L: 'KONSTRUKCIJOS' });
      out.tx(q.x + h + u(1), -q.y - u(0.8), 'PP-' + (i + 1) + ' ' + q.size * 10 + '×' + q.size * 10 + '×' + (q.z1 - q.z0) * 10, { h: 1.8, a: 'start', L: 'MATMENYS', halo: true });
    });
    r.info = Object.assign({}, r.info, { pads: P.length });
  }
  /* ---------- V2-E5: konstrukcijų schema (DR.kinds.struct) – aukšto laikančios sienos, perdangos virš jo kryptis ir tarpatramiai,
     sijos, kolonos ir laukai virš ribos. Viskas – iš to paties modelio (N.isBearingWall, N.Core.Structure) kaip patikra ir sąmata. ---------- */
  function structOut(p, li, S) {
    const D = N.Drawings, Out = D.lib.Out, out = new Out(S), u = (mm) => (mm * S) / 10;
    const g = N.levelGeom(p, li), rooms = g.rooms;
    if (!rooms.length) { out.tx(0, 0, t('Plane dar nėra patalpų'), { h: 3 }); return { out, info: {} }; }
    rooms.forEach((r) => out.pl(r.pts.map(Yf), 'thin', { L: 'SIENOS', col: '#9aa0a6' }));
    let nb = 0, np = 0;
    g.walls.forEach((w) => {
      if (w.kind === 'fence') return;
      const L = G.dist(w.a, w.b); if (L < 1) return;
      const e = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-e[1], e[0]], h = (w.t || 12) / 2;
      const q = [[w.a[0] - e[0] * h + n[0] * h, w.a[1] - e[1] * h + n[1] * h], [w.b[0] + e[0] * h + n[0] * h, w.b[1] + e[1] * h + n[1] * h], [w.b[0] + e[0] * h - n[0] * h, w.b[1] + e[1] * h - n[1] * h], [w.a[0] - e[0] * h - n[0] * h, w.a[1] - e[1] * h - n[1] * h]].map(Yf);
      if (N.isBearingWall(w)) { out.pl(q, 'cut', { f: '#4b505a', L: 'SIENOS' }); nb++; } else { out.pl(q, 'thin', { L: 'SIENOS', col: '#9aa0a6', dash: true }); np++; }
    });
    planHook({ out }, p, li, S); // sijos punktyru ir kolonos
    // perdangos virš šio aukšto kryptis ir tarpatramiai (patalpos centre – trumpesne kryptimi tarp atramų paviršių)
    const sl = CS.slabs(p).find((x) => x.li === li), info = { li, bearing: nb, partitions: np, arrows: 0, over: 0, slab: sl ? sl.kind : null };
    if (sl) {
      const SP = CS.supports(p, li), lim = sl.row.maxSpanCm;
      rooms.forEach((r) => {
        const c = G.centroid(r.pts);
        if (!G.inPoly(c, r.pts) || SP.some((s2) => G.proj(s2.a, s2.b, c).d <= s2.half + 1)) return;
        const R = CS.spanAt(p, li, c); // plokščių kryptis – patalpos r.slabDir arba trumpesnė
        if (!isFinite(R.span)) return;
        const bad = R.span > lim + 0.5, col = bad ? '#d4351c' : '#1d6fb8', A = Yf(R.A), B = Yf(R.B);
        const e = [(B[0] - A[0]) / (G.dist(A, B) || 1), (B[1] - A[1]) / (G.dist(A, B) || 1)], n = [-e[1], e[0]], k = u(1.6);
        out.ln(A, B, 'thin', { L: 'MATMENYS', col });
        [[A, 1], [B, -1]].forEach(([P, sg]) => { out.ln(P, [P[0] + (e[0] * sg + n[0] * 0.5) * k, P[1] + (e[1] * sg + n[1] * 0.5) * k], 'thin', { L: 'MATMENYS', col }); out.ln(P, [P[0] + (e[0] * sg - n[0] * 0.5) * k, P[1] + (e[1] * sg - n[1] * 0.5) * k], 'thin', { L: 'MATMENYS', col }); });
        const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], ang = (Math.atan2(e[1], e[0]) * 180) / Math.PI, a2 = ang > 90 || ang < -90 ? ang + 180 : ang;
        out.tx(m[0] + n[0] * u(1.2), m[1] + n[1] * u(1.2), 'L = ' + f1(R.span / 100) + ' m' + (bad ? ' > ' + f1(lim / 100) : ''), { h: 2, rot: a2, col, b: bad, L: 'MATMENYS', halo: true });
        info.arrows++; if (bad) info.over++;
      });
      CS.bays(p).filter((b) => b.li === li).forEach((b) => out.pl(rectPts(b.rect).map(Yf), 'thin', { L: 'MATMENYS', col: '#d4351c', dash: true }));
    }
    info.notes = [
      t('Laikančios sienos – užpildytos; pertvaros (perdangos nelaiko) – punktyru; sijos – dviguba punktyrinė linija, kolonos – juodi kvadratai.'),
      sl ? t('Perdanga virš aukšto: {n} ({th} mm), tipinis tarpatramis iki {m} m; rodyklė – trumpesnė kryptis tarp atramų (plokščių kryptis), raudona – virš ribos.', { n: t(sl.row.name).toLowerCase(), th: Math.round(sl.tMm), m: f1(sl.row.maxSpanCm / 100) }) : t('Virš šio aukšto perdangos nėra (pastogė – stogo konstrukcija).'),
      t('Schema – iš modelio, ne konstrukcijų skaičiavimas; ribos – prielaida, tikslina konstruktorius.'),
    ];
    return { out, info: { struct: info } };
  }
  if (N.Drawings) {
    N.Drawings.kinds = N.Drawings.kinds || {};
    N.Drawings.kinds.struct = {
      scales: [50, 75, 100, 150, 200],
      sub: t('Matmenys metrais; laikančios sienos, perdangų kryptis ir atramos'),
      list: (p) => CS.slabs(p).map((x) => x.li).filter((li) => li >= 0 || N.levelPolys(p, li).length),
      title: (p, li) => t('Konstrukcijų schema – {lv}', { lv: N.levelName(li) }),
      num: (p, li) => 'K-1' + (li + 1),
      build: (p, li, S) => structOut(p, li == null ? 0 : li, S || 100),
      notes: (p, li, info) => ((info && info.struct && info.struct.notes) || []).slice(),
    };
    N.Drawings.foundHooks = N.Drawings.foundHooks || [];
    N.Drawings.foundHooks.push(foundHook);
    N.Drawings.planHooks = N.Drawings.planHooks || [];
    N.Drawings.planHooks.push(planHook);
    N.Drawings.sectHooks = N.Drawings.sectHooks || [];
    N.Drawings.sectHooks.push(sectHook);
  }

  /* ---------- Normų sąrašas: vieta, pjūvis, pasiūlymų mygtukai ---------- */
  function setHi(app, f) {
    const b = f.bay;
    N.Span.hi = { p: app.p, li: b.li, rect: b.rect, A: b.A, B: b.B, span: b.span, lim: b.row.maxSpanCm, axis: b.axis };
  }
  function focus(app, f) {
    setHi(app, f);
    if (N.Struct && N.Struct.focus) N.Struct.focus(app, Object.assign({}, f, { span: false }));
    else if (app.plan) app.plan.render();
  }
  /** Pjūvis per lauką tarpatramio kryptimi (A–A, jei naudotojas nenubrėžė savų pjūvio linijų) ir brėžinių langas. */
  function showSection(app, f) {
    setHi(app, f);
    const b = f.bay, D = N.Drawings, UI = N.DrawingsUI;
    if (!D || !UI) return false;
    const st = UI.state(app.p);
    const axis = b.axis ? 'y' : 'x'; // tarpatramis išilgai x → horizontali pjūvio linija (y = const)
    st.A = { axis, pos: Math.round(axis === 'x' ? b.at[1] : b.at[0]) };
    UI.sec = 'A';
    UI.open(app, 'sect');
    return true;
  }
  const LISTS = { nf: '_nf', nfr: '_nfr' };
  /** Pasiūlymų mygtukai po radiniu (norms.js findingExtra). list – 'nf' | 'nfr', i – radinio indeksas. */
  function buttonsHTML(p, f, list, i) {
    if (!f || !f.bay) return '';
    const P = CS.proposals(p, f);
    let h = `<div class="nspan"><small>${esc(t('Pasiūlymai (vienas atšaukimo žingsnis, sąmata atsinaujina):'))}</small>`;
    P.forEach((x) => { h += `<button class="btn sm nfix" data-nspan="${list}:${i}:${x.k}" title="${esc(t('Vienas atšaukimo žingsnis (Ctrl+Z)'))}">${esc(t('Pataisyti:'))} ${esc(x.label)}</button>`; });
    if (!P.length) h += `<small>${esc(t('Tinkamo automatinio pasiūlymo nėra – sprendimą parinks konstruktorius.'))}</small>`;
    h += `<button class="btn sm" data-nspansec="${list}:${i}">${esc(t('Rodyti pjūvyje'))}</button></div>`;
    return h;
  }
  function click(app, d) {
    const raw = d.nspan != null ? d.nspan : d.nspansec;
    if (raw == null) return false;
    const [list, i, k] = String(raw).split(':');
    const f = (app[LISTS[list] || '_nf'] || [])[+i];
    if (!f || !f.bay) return true;
    if (d.nspansec != null) { showSection(app, f); return true; }
    apply(app, f, k);
    return true;
  }

  /* ---------- Sienos skydelis: laikanti siena / pertvara ranka ---------- */
  function wallPanelHTML(app, w) {
    if (!w || w.ext || w.kind === 'fence') return '';
    const li = app.level, cur = N.levelGeom(app.p, li).walls.find((v) => G.dist(v.a, w.a) < 1 && G.dist(v.b, w.b) < 1) || w;
    const ov = CS.keysOf(cur).some((k) => ((app.p.wallProps || {})[k] || {}).bearing === true);
    const bear = N.isBearingWall(cur);
    if (bear && !ov) return `<p class="mu">${esc(t('Laikanti siena (storis ≥ 15 cm) – po ja juostinis pamatas.'))}</p>`;
    return `<p class="mu">${esc(bear ? t('Laikanti siena (mūrinė) – po ja juostinis pamatas; remia perdangą.') : t('Pertvara – perdangos nelaiko, stovi ant grindų plokštės.'))}</p><div class="row"><button class="btn sm" data-spanbear="1">${esc(bear ? t('Padaryti pertvara (nelaikanti)') : t('Padaryti laikančia siena'))}</button></div>`;
  }
  function toggleBear(app, w) {
    if (!w || app.locked) return true;
    const p = app.p, li = app.level, cur = N.levelGeom(p, li).walls.find((v) => G.dist(v.a, w.a) < 1 && G.dist(v.b, w.b) < 1) || w;
    const ks = CS.keysOf(cur), has = ks.some((k) => ((p.wallProps || {})[k] || {}).bearing === true);
    if (!ks.length) return true;
    CS.setBearing(p, ks, !has);
    app.commit();
    if (app.toast) app.toast(has ? t('Siena – pertvara (nelaikanti). Atšaukti – Ctrl+Z.') : t('Siena – laikanti (mūrinė, su pamatu). Atšaukti – Ctrl+Z.'));
    return true;
  }

  // N.Span – UI ir suderinamumas: branduolio funkcijos (N.Core.Structure) + plano, pjūvio ir normų sąrašo dalis
  /* ---------- BAIGTA 10a: kolonos ne durų angose, ne laiptuose ir ne per baldus ---------- */
  /* core/structure.js colPlaces parenka kolonos vietą tik pagal sienas ir laiptus – durų ir baldų nežiūri. Čia ta pati kolona (tas pats
     profilis ir kiekis – kaina nesikeičia) pastumiama išilgai savo sijos. Atkarpa tarp atramų niekada netampa ilgesnė, nei leidžia
     profilis (arba nei buvo iki šiol). Kai tokios vietos nėra – kolona lieka, kur buvo (radinys matomas testui). */
  const HC = 15; // kolonos pėdsako pusė (kaip testuose: 30 × 30 cm)
  const SOFT = /^(rug|ceilingLight|pendant|mirror|towel|wallLight|picture|curtain)$/;
  const LIVE_ROOMS = ['living', 'kitchen', 'bedroom', 'kids'];
  function colCheck(p) {
    const geo = new Map(), furn = new Map(), stairs = [];
    const lg = (l) => { if (!geo.has(l)) geo.set(l, N.levelGeom(p, l)); return geo.get(l); };
    (p.items || []).forEach((it) => {
      const def = N.ITEMS[it.cat];
      if (!def) return;
      if (def.stairs) { stairs.push({ level: it.level, parts: (N.stairHoleParts ? N.stairHoleParts(it, 30) : []).concat([G.itemPts(it, N.itemDims(it).w, N.itemDims(it).d)]) }); return; }
      if (SOFT.test(def.model || '')) return;
      const dm = N.itemDims(it);
      if (!dm || dm.h < 40) return;
      if (!furn.has(it.level)) furn.set(it.level, []);
      furn.get(it.level).push(G.itemPts(it, dm.w, dm.d));
    });
    const sq = (xy) => [[xy[0] - HC, xy[1] - HC], [xy[0] + HC, xy[1] - HC], [xy[0] + HC, xy[1] + HC], [xy[0] - HC, xy[1] + HC]];
    return {
      door: (l, xy) => lg(l).openings.some((at) => {
        if (at.o.kind !== 'door') return false;
        const L = G.dist(at.wall.a, at.wall.b), pr = G.proj(at.wall.a, at.wall.b, xy);
        return pr.d < 32 + HC && Math.abs(pr.t * L - at.along) < (at.o.w || 90) / 2 + HC + 3;
      }),
      stairs: (l, xy) => { const q = sq(xy); return stairs.some((s) => (s.level === l || s.level === l - 1) && s.parts.some((pp) => q.some((v) => G.inPoly(v, pp)) || pp.some((v) => G.inPoly(v, q)) || G.inPoly(xy, pp))); },
      furn: (l, xy) => { const q = sq(xy); return (furn.get(l) || []).filter((ip) => q.some((v) => G.inPoly(v, ip)) || ip.some((v) => G.inPoly(v, q)) || G.inPoly(xy, ip)).length; },
      mid: (l, xy) => p.rooms.some((r) => r.level === l && LIVE_ROOMS.includes(r.type) && r.pts.length >= 3 && G.inPoly(xy, r.pts)) && !lg(l).walls.some((w) => w.kind !== 'fence' && G.proj(w.a, w.b, xy).d <= (w.t || 12) / 2 + 30),
      bear: (l, xy) => N.bearingWalls(p, l).some((w) => G.proj(w.a, w.b, xy).d <= (w.t || 20) / 2 + 5),
      inside: (l, xy) => N.levelPolys(p, l).some((pp) => G.inPoly(xy, pp)),
    };
  }
  /** Pastumia sijų kolonas. Grąžina pastumtų kolonų skaičių. */
  function settleColumns(p) {
    const sup = p.supports || [];
    if (!sup.some((c) => c.kind === 'column')) return 0;
    let C = null, moved = 0;
    const levels = lvls(p);
    for (const b of sup.filter((x) => x.kind === 'beam')) {
      const L = G.dist(b.a, b.b), u = unit(b.a, b.b), off = Math.max(0, (L - (b.clear || L)) / 2), end = L - off;
      const sOf = (c) => (c.x - b.a[0]) * u[0] + (c.y - b.a[1]) * u[1];
      const tops = sup.filter((c) => c.kind === 'column' && c.beam === b.id && c.x != null).sort((x, y) => sOf(x) - sOf(y));
      if (!tops.length) continue;
      C = C || colCheck(p);
      const groups = tops.map((c) => {
        const under = sup.filter((d) => d.kind === 'column' && d.under === b.id && Math.abs(d.x - c.x) < 2 && Math.abs(d.y - c.y) < 2);
        const all = [c].concat(under);
        // kito aukšto / kitos sijos kolona toje pačioje vietoje – apkrova perduodama žemyn; pastūmus vieną, reikėtų atskiro pamato
        const fixed = sup.some((d) => d.kind === 'column' && !all.includes(d) && d.x != null && Math.hypot(d.x - c.x, d.y - c.y) < 15);
        return { c, under, all, fixed, s: sOf(c) };
      });
      const hard = (g, xy) => g.all.some((c) => C.door(c.level, xy) || C.stairs(c.level, xy));
      const cost = (g, xy) => g.all.reduce((n, c) => n + 1000 * C.furn(c.level, xy) + (C.mid(c.level, xy) ? 200 : 0), 0);
      if (!groups.some((g) => hard(g, [g.c.x, g.c.y]) || cost(g, [g.c.x, g.c.y]) >= 1000)) continue;
      const row = CS.beamRow(b), kb = Math.max(1, Math.sqrt((b.trib || 0) / (((N.STRUCT_RULES || {}).beam || {}).loadWidthM || 5)));
      const was = [off].concat(groups.map((g) => g.s), [end]), wasMax = Math.max(...was.slice(1).map((v, i) => v - was[i]));
      const maxSeg = Math.max(wasMax, ((row && row.maxSpanCm) || 0) / kb) + 0.5;
      // žemesni aukštai: naujoje vietoje kolonai ten neturi prireikti atramos, kurios šiandien nėra
      const supported = (g, xy) => levels.filter((l) => l < b.level).every((l) => !C.inside(l, xy) || g.under.some((d) => d.level === l) || C.bear(l, xy));
      const cand = groups.map((g) => {
        const list = [];
        const add = (s, cur) => {
          const xy = cur ? [g.c.x, g.c.y] : [Math.round(b.a[0] + u[0] * s), Math.round(b.a[1] + u[1] * s)];
          if (!cur && (hard(g, xy) || !supported(g, xy))) return;
          // esama vieta baudžiama tik už tai, dėl ko ji netinka; pajudinimas kainuoja – kolona, kuriai nieko netrūksta, lieka vietoje
          list.push({ s, xy, v: cur ? g.all.reduce((n, c) => n + 1000 * C.furn(c.level, xy), 0) + (hard(g, xy) ? 1e7 : 0) : cost(g, xy) + 100 + Math.abs(s - g.s) * 0.1 });
        };
        if (!g.fixed) for (let s = off + 30; s <= end - 30; s += 5) add(s, false);
        add(g.s, true); // esama vieta – atsarga, kai geresnės nėra
        return list.sort((x, y) => x.s - y.s);
      });
      // dinaminis programavimas: kolonų vietos didėjančia tvarka, atkarpos ≤ maxSeg
      let prev = cand[0].map((q) => ({ q, v: q.s - off <= maxSeg ? q.v : Infinity, back: null }));
      for (let k = 1; k < groups.length; k++) {
        prev = cand[k].map((q) => {
          let best = Infinity, back = null;
          for (const a of prev) if (a.v < best && q.s - a.q.s >= 60 && q.s - a.q.s <= maxSeg) { best = a.v; back = a; }
          return { q, v: best + q.v, back };
        });
      }
      let tail = null;
      for (const a of prev) if (end - a.q.s <= maxSeg && a.v < (tail ? tail.v : Infinity)) tail = a;
      if (!tail) continue;
      for (let k = groups.length - 1, a = tail; a; a = a.back, k--) {
        const g = groups[k], xy = a.q.xy;
        if (xy[0] === g.c.x && xy[1] === g.c.y) continue;
        g.all.forEach((c) => { c.x = xy[0]; c.y = xy[1]; moved++; });
      }
    }
    if (moved) p._rev = (p._rev || 0) + 1;
    return moved;
  }
  /** Kolonai nėra kitos vietos (profilis neleidžia ilgesnės atkarpos) – pastumiamos durys išilgai savo sienos: tos pačios
   *  patalpos abiejose pusėse, ≥ 10 cm nuo sienos galų ir kitų angų. */
  function slideDoors(p) {
    const cols = (p.supports || []).filter((c) => c.kind === 'column' && c.x != null);
    let moved = 0;
    for (const li of [...new Set(cols.map((c) => c.level))]) {
      const g = N.levelGeom(p, li), here = cols.filter((c) => c.level === li);
      const inDoor = (at, along, c) => { const L = G.dist(at.wall.a, at.wall.b), pr = G.proj(at.wall.a, at.wall.b, [c.x, c.y]); return pr.d < 32 + HC && Math.abs(pr.t * L - along) < (at.o.w || 90) / 2 + HC + 3; };
      for (const at of g.openings) {
        if (at.o.kind !== 'door' || !here.some((c) => inDoor(at, at.along, c))) continue;
        const w = at.wall, L = G.dist(w.a, w.b), u = unit(w.a, w.b), hw = (at.o.w || 90) / 2;
        const sides = (al) => [1, -1].map((sg) => { const q = [w.a[0] + u[0] * al - u[1] * sg * ((w.t || 12) / 2 + 12), w.a[1] + u[1] * al + u[0] * sg * ((w.t || 12) / 2 + 12)]; const r = p.rooms.find((x) => x.level === li && x.pts.length >= 3 && G.inPoly(q, x.pts)); return r ? r.id : null; }).join('|');
        const was = sides(at.along), others = g.openings.filter((o) => o !== at && o.wall === w);
        let done = false;
        for (let d = 5; d <= 160 && !done; d += 5) {
          for (const al of [at.along + d, at.along - d]) {
            if (al - hw < 10 || al + hw > L - 10) continue;
            if (others.some((o) => Math.abs(o.along - al) < hw + (o.o.w || 90) / 2 + 10)) continue;
            if (here.some((c) => inDoor(at, al, c))) continue;
            if (sides(al - hw + 8) !== was || sides(al + hw - 8) !== was || sides(al) !== was) continue;
            at.o.x = Math.round(w.a[0] + u[0] * al); at.o.y = Math.round(w.a[1] + u[1] * al);
            moved++; done = true;
            break;
          }
        }
      }
    }
    if (moved) p._rev = (p._rev || 0) + 1;
    return moved;
  }
  // generatorius ir šablonų pataisos kolonas gauna per CS.auto – sutvarkoma iškart, kol baldai dar nesustatyti
  const auto0 = CS.auto;
  CS.auto = CS.autoSupport = function (p, ...a) { const r = auto0.call(this, p, ...a); if (N.Span) N.Span.settleColumns(p); return r; };

  N.Span = Object.assign({}, CS, { settleColumns, slideDoors, ceilOptions, ceilPanelHTML, setCeil, toolClick, toolPreview, roomPanelHTML, dragStart, dragTo, dragEnd, supInfo, supportPanelHTML, setProduct, removeSupport, wallPanelHTML, toggleBear, apply, planOverlay, planHook, sectHook, focus, showSection, buttonsHTML, click, hi: null });
})();
