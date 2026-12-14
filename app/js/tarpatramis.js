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
    return h + '</g>';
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
    const ov = (app.p.bearing || []).some((q) => q.level === li && onLine(q, cur));
    const bear = N.isBearingWall(cur);
    if (bear && !ov) return `<p class="mu">${esc(t('Laikanti siena (storis ≥ 15 cm) – po ja juostinis pamatas.'))}</p>`;
    return `<p class="mu">${esc(bear ? t('Laikanti siena (mūrinė) – po ja juostinis pamatas; remia perdangą.') : t('Pertvara – perdangos nelaiko, stovi ant grindų plokštės.'))}</p><div class="row"><button class="btn sm" data-spanbear="1">${esc(bear ? t('Padaryti pertvara (nelaikanti)') : t('Padaryti laikančia siena'))}</button></div>`;
  }
  function toggleBear(app, w) {
    if (!w || app.locked) return true;
    const p = app.p, li = app.level, cur = N.levelGeom(p, li).walls.find((v) => G.dist(v.a, w.a) < 1 && G.dist(v.b, w.b) < 1) || w;
    const has = (p.bearing || []).filter((q) => q.level === li && onLine(q, cur));
    if (has.length) p.bearing = p.bearing.filter((q) => !has.includes(q));
    else p.bearing = (p.bearing || []).concat([{ level: li, a: cur.a.slice(), b: cur.b.slice() }]);
    app.commit();
    if (app.toast) app.toast(has.length ? t('Siena – pertvara (nelaikanti). Atšaukti – Ctrl+Z.') : t('Siena – laikanti (mūrinė, su pamatu). Atšaukti – Ctrl+Z.'));
    return true;
  }

  // N.Span – UI ir suderinamumas: branduolio funkcijos (N.Core.Structure) + plano, pjūvio ir normų sąrašo dalis
  N.Span = Object.assign({}, CS, { wallPanelHTML, toggleBear, apply, planOverlay, planHook, sectHook, focus, showSection, buttonsHTML, click, hi: null });
})();
