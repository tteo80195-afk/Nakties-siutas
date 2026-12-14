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
    const R = CS.colRow(x), u = PB.unit(R.price || 'KOL-01', 1), n = CS.allCols(p).indexOf(x) + 1;
    const top = N.levelZ(p, x.level) + (N.getLevel(p, x.level) || { height: 280 }).height, bm = CS.allBeams(p).find((b) => b.id === x.beam);
    const hgt = (top - N.levelZ(p, x.level) - (bm && bm.level === x.level ? (CS.beamRow(bm).hMm || 200) / 10 : 0)) / 100;
    return { label: 'K-' + n, name: t(R.name), R, height: hgt, code: R.price || 'KOL-01', mult: 1, qty: 1, price: u.t, okSpan: true };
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
  if (N.Drawings) {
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
  N.Span = Object.assign({}, CS, { dragStart, dragTo, dragEnd, supInfo, supportPanelHTML, setProduct, removeSupport, wallPanelHTML, toggleBear, apply, planOverlay, planHook, sectHook, focus, showSection, buttonsHTML, click, hi: null });
})();
