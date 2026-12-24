/* EKRANAS – angų kopijavimas (Aruodo namai 37–44: daugiausia veiksmų – angų dydžiai po vieną).
   1) Kelios angos: Shift + spustelėjimas ant lango / durų prideda ar nuima ją iš pažymėjimo (pasirinkimo įrankyje).
      Skydelyje (pažymėtos ≥ 2): „Pritaikyti šios angos dydį ir tipą visiems pažymėtiems“, vienas dydžio laukas („140×150/90“)
      ir tipas visiems. Vienas veiksmas = vienas commit = vienas „Atšaukti“.
   2) Kartoti angą: „Kartoti šią angą“ (ar „Kartoti paskutinę“ lango / durų įrankyje) – kiekvienas spustelėjimas ant sienos
      padeda tokią pat angą (visi parametrai, ne tik dydis); Esc ar kitas įrankis – baigti.
   P failai nekeičiami: kabliukai – N.Plan2D.prototype.downSelect / placeOpening, N.App.select / setTool, N.ItemPanel, N.PlanExt.layer.
   API: N.EkAngos { sel(), toggle(id), clear(), applyAll(patch), copyFrom(id), repeat(id|null), repeating(), last() } */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const A = () => N.App;
  const E = (N.EkAngos = N.EkAngos || {});
  let OSEL = [];           // pažymėtų angų id
  let KEEP = false;        // select() iš šio modulio – pažymėjimo nevalyti
  let REP = null;          // kartojamos angos kopija (be id / x / y / level)
  let LAST = null;         // paskutinė pažymėta ar padėta anga (kopija) – „Kartoti paskutinę“
  const SKIP = { id: 1, x: 1, y: 1, level: 1 };
  const snap = (o) => { const c = {}; Object.keys(o).forEach((k) => { if (!SKIP[k]) c[k] = N.clone ? N.clone(o[k]) : JSON.parse(JSON.stringify(o[k])); }); return c; };
  const ops = () => (A() && A().p ? A().p.openings : []);
  const find = (id) => ops().find((o) => o.id === id);
  const live = () => (OSEL = OSEL.filter((id) => find(id)));
  const fmtSz = (o) => o.w + '×' + (o.h || '–') + (o.kind === 'window' && o.sill != null ? '/' + o.sill : '');
  const kindName = (o) => (o.kind === 'window' ? t('Langas') : t('Durys'));

  function selOne(id) { KEEP = true; try { A().select(id ? { kind: 'opening', id } : null); } finally { KEEP = false; } }
  E.sel = () => live().slice();
  E.clear = () => { OSEL = []; };
  E.toggle = (id) => {
    const a = A(); live();
    if (!OSEL.length && a.sel && a.sel.kind === 'opening' && a.sel.id !== id && find(a.sel.id)) OSEL = [a.sel.id];
    OSEL = OSEL.includes(id) ? OSEL.filter((x) => x !== id) : OSEL.concat([id]);
    selOne(OSEL.length ? OSEL[OSEL.length - 1] : null);
    if (a.plan) a.plan.render();
  };

  /** Pakeisti visas pažymėtas angas (tos pačios rūšies kaip pirmoji arba nurodyta kind) vienu commit. Grąžina { n, lost }. */
  E.applyAll = (patch, kind) => {
    const a = A(), L = live().map(find).filter((o) => o && (!kind || o.kind === kind));
    if (!L.length) return { n: 0, lost: 0 };
    L.forEach((o) => Object.assign(o, N.clone ? N.clone(patch) : JSON.parse(JSON.stringify(patch))));
    a.commit();
    const lost = L.filter((o) => !a.p.openings.includes(o)).length; // N.Apsaugos: nebetilpusi anga pašalinama
    live();
    if (a.toast) a.toast(lost ? t('Pakeista angų: {n}; {l} netilpo sienoje ir pašalinta. Atšaukti – Ctrl+Z.', { n: L.length - lost, l: lost }) : t('Pakeista angų: {n}. Atšaukti – Ctrl+Z.', { n: L.length }));
    if (a.plan) a.plan.render();
    return { n: L.length - lost, lost };
  };
  /** Šios angos dydis, tipas ir kiti parametrai – visoms pažymėtoms tos pačios rūšies angoms. */
  E.copyFrom = (id) => { const o = find(id); if (!o) return { n: 0, lost: 0 }; const c = snap(o); delete c.kind; return E.applyAll(c, o.kind); };

  /* ---------- kartoti angą ---------- */
  E.last = () => LAST;
  E.repeating = () => REP;
  E.repeat = (id) => {
    const a = A(); if (!a) return;
    if (id === null) { REP = null; return; }
    const o = id ? find(id) : null, src = o ? snap(o) : LAST;
    if (!src) return;
    REP = src;
    if (a.plan && a.plan.tool !== src.kind) a.setTool(src.kind); else if (a.renderPanel) a.renderPanel();
  };
  function placeRep(plan, w) {
    const a = A(), sn = plan.nearestWall(w, REP.w || 90);
    if (!sn) { a.toast(t('Durys ir langai dedami ant sienos. Spustelėkite ant sienos.')); return; }
    const o = Object.assign(N.clone ? N.clone(REP) : JSON.parse(JSON.stringify(REP)), { id: N.uid('o'), level: a.level, x: sn.c[0], y: sn.c[1] });
    a.p.openings.push(o);
    a.commit();
    if (!a.p.openings.includes(o)) return; // N.Apsaugos jau pranešė (užlipa ant kitos angos)
    a.select({ kind: 'opening', id: o.id });
  }

  /* ---------- kabliukai ---------- */
  function hook() {
    const a = A(), PL = N.Plan2D && N.Plan2D.prototype;
    if (!a || !PL || !a.select || E._hooked) return !!E._hooked;
    E._hooked = true;
    const ds = PL.downSelect;
    PL.downSelect = function (e, w) {
      if (e && e.shiftKey && !this.app.engPlace) {
        const h = this.hit(e);
        if (h && h.kind === 'opening' && h.id) { E.toggle(h.id); return; }
      }
      if (e && !e.shiftKey && OSEL.length) { OSEL = []; this.render(); } // spustelėjimas be Shift – lieka tik spustelėtas (kaip P kelių daiktų pažymėjime)
      return ds.apply(this, arguments);
    };
    const po = PL.placeOpening;
    PL.placeOpening = function (w) { if (REP && this.tool === REP.kind) return placeRep(this, w); return po.apply(this, arguments); };
    const sl = a.select;
    a.select = function (s) {
      if (!KEEP && !(s && s.kind === 'opening' && OSEL.includes(s.id))) OSEL = [];
      const r = sl.apply(this, arguments);
      const o = s && s.kind === 'opening' ? find(s.id) : null; if (o) LAST = snap(o);
      return r;
    };
    const st = a.setTool;
    a.setTool = function (tl) { if (REP && tl !== REP.kind) REP = null; return st.apply(this, arguments); };
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && REP) { REP = null; } }, true);
    // pažymėtos angos plane – punktyrinis apvadas
    if (N.PlanExt && N.PlanExt.layer) N.PlanExt.layer('ek-angos', (plan, p, li, s) => {
      if (live().length < 2) return '';
      return OSEL.map(find).filter((o) => o && o.level === li).map((o) => `<circle cx="${o.x}" cy="${o.y}" r="${(o.w || 90) / 2 + 12}" fill="#2340ff" fill-opacity="0.08" stroke="#2340ff" stroke-width="${(2 / s).toFixed(2)}" stroke-dasharray="${(6 / s).toFixed(2)} ${(4 / s).toFixed(2)}" pointer-events="none" class="ek-osel"/>`).join('');
    });
    // įrankio skydelis: kartojama anga
    const pt = a.panelTool;
    if (typeof pt === 'function') a.panelTool = function () {
      const h = pt.apply(this, arguments), tl = this.plan && this.plan.tool;
      if (tl !== 'window' && tl !== 'door') return h;
      if (REP && REP.kind === tl) return `<div class="ek-rep on" data-ekrep-box="1"><h2>${esc(t('Kartojama anga'))}</h2><p>${esc(t('{k} {s} – kiekvienas spustelėjimas ant sienos padeda tokią pat. Esc – baigti.', { k: kindName(REP), s: fmtSz(REP) }))}</p><button type="button" class="btn" data-ekrepoff="1">${esc(t('Baigti kartoti'))}</button></div>` + h;
      if (LAST && LAST.kind === tl) return `<div class="ek-rep" data-ekrep-box="1"><button type="button" class="btn" data-ekreplast="1">${esc(t('Kartoti paskutinę: {k} {s}', { k: kindName(LAST), s: fmtSz(LAST) }))}</button></div>` + h;
      return h;
    };
    document.addEventListener('click', (e) => {
      const x = e.target.closest && e.target.closest('[data-ekrepoff],[data-ekreplast]'); if (!x) return;
      if (x.dataset.ekrepoff) REP = null; else E.repeat();
      A().renderPanel();
    });
    // skydelis
    const IP = N.ItemPanel;
    if (IP && IP.register) {
      IP.register('ekranas-angos-kelios', { kinds: ['opening'], order: 1, title: t('Kelios angos'),
        render(s) {
          const o = find(s.id); if (!o) return '';
          const L = live().map(find).filter(Boolean), same = L.filter((q) => q.kind === o.kind);
          const rep = `<button type="button" class="btn" data-ekorep="1">${esc(t('Kartoti šią angą'))}</button>`;
          if (L.length < 2) return `<div class="ek-angos"><div class="row">${rep}</div><p class="mu">${esc(t('Kartoti – kiekvienas spustelėjimas ant sienos padeda tokią pat angą. Shift + spustelėjimas ant kitos angos – pažymėti kelias.'))}</p></div>`;
          const win = o.kind === 'window', styles = win ? N.WIN_STYLES || {} : N.DOOR_TYPES || {}, cur = win ? o.style : o.type;
          const opts = Object.keys(styles).map((k) => `<option value="${esc(k)}"${k === cur ? ' selected' : ''}>${esc(t(styles[k].name || k))}</option>`).join('');
          return `<div class="ek-angos on"><p><b>${esc(t('Pažymėta angų: {n}', { n: L.length }))}</b>${same.length < L.length ? ' ' + esc(t('(keičiamos tik tos pačios rūšies – {k}: {m})', { k: kindName(o).toLowerCase(), m: same.length })) : ''}</p>
            <button type="button" class="btn pri" data-ekoall="1">${esc(t('Pritaikyti šios angos dydį ir tipą visiems pažymėtiems'))}</button>
            <label class="f">${esc(win ? t('Dydis visiems: plotis × aukštis / palangė, cm') : t('Dydis visiems: plotis × aukštis, cm'))}<input id="f-ekomsz" data-ekomsz="1" type="text" autocomplete="off" value="${esc(fmtSz(o))}"></label>
            <label class="f">${esc(t('Tipas visiems'))}<select id="f-ekomt" data-ekomt="1">${opts}</select></label>
            <div class="row">${rep}<button type="button" class="btn" data-ekoclr="1">${esc(t('Atžymėti kitas'))}</button></div>
            <p class="mu">${esc(t('Shift + spustelėjimas ant angos – pridėti ar nuimti. Vienas pakeitimas – vienas „Atšaukti“.'))}</p></div>`;
        },
        onClick(e, s) {
          const b = e.target.closest('[data-ekoall],[data-ekorep],[data-ekoclr]'); if (!b) return false;
          if (b.dataset.ekoall) E.copyFrom(s.id);
          else if (b.dataset.ekorep) E.repeat(s.id);
          else { OSEL = []; A().plan.render(); }
          A().renderPanel();
          return true;
        },
        onInput(e, s) {
          const o = find(s.id); if (!o) return false;
          const z = e.target.closest('[data-ekomsz]');
          if (z) {
            const v = N.EkPlanas && N.EkPlanas.parseSize ? N.EkPlanas.parseSize(z.value, o.kind === 'window') : null;
            if (!v) { A().toast(t('Įveskite, pvz., 140×150/90')); A().renderPanel(); return true; }
            const patch = { w: v.w }; if (v.h) patch.h = v.h; if (o.kind === 'window' && v.sill != null) patch.sill = v.sill;
            E.applyAll(patch, o.kind); A().renderPanel(); return true;
          }
          const ty = e.target.closest('[data-ekomt]');
          if (ty) { E.applyAll(o.kind === 'window' ? { style: ty.value } : { type: ty.value }, o.kind); A().renderPanel(); return true; }
          return false;
        },
      });
    }
    return true;
  }
  function init() { if (!hook()) setTimeout(init, 300); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
