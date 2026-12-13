/* Namo konfigūratorius — naudotojo pjūvio linijos plane (įrankis „Pjūvio linija“).
   Modelis: p.sections = [{id, a:[x,y], b:[x,y], dir: 1|-1, name:'A'}]; brėžiniai – drawings.js (secFrame).
   Įkeliama po app.js ir plan2d.js; praplečia N.App ir N.Plan2D metodus (kaip siteui.js). */
(function () {
  const N = window.N, A = N.App, P2 = N.Plan2D && N.Plan2D.prototype, G = N.G;
  if (!A || !P2 || !N.Drawings) return;
  const D = N.Drawings;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const list = (p) => (p.sections = Array.isArray(p.sections) ? p.sections : []);
  const RED = '#d4351c';

  const st = document.createElement('style');
  st.textContent = `
  .sl-line{fill:none;stroke:${RED};stroke-width:2px;vector-effect:non-scaling-stroke;stroke-dasharray:12 4 2 4;pointer-events:none}
  .sl-hit{fill:none;stroke:transparent;stroke-width:16px;vector-effect:non-scaling-stroke;cursor:move}
  .sl-arr{fill:${RED};pointer-events:none}
  .sl-tick{stroke:${RED};stroke-width:3px;vector-effect:non-scaling-stroke;pointer-events:none}
  .sl-lab{fill:${RED};font-weight:800;paint-order:stroke;stroke:light-dark(#fff,#1d1f22);stroke-width:3px;stroke-linejoin:round;pointer-events:none}
  .sl.on .sl-line{stroke-width:3.5px;stroke-dasharray:none}
  .sl.ghost{opacity:.6}
  `;
  document.head.appendChild(st);

  // kampas pririšamas prie 15° žingsnio (Alt – laisvai)
  function snapB(a, b, free) {
    if (free) return b;
    const L = G.dist(a, b);
    const ang = Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 12)) * (Math.PI / 12);
    return [a[0] + Math.cos(ang) * L, a[1] + Math.sin(ang) * L];
  }
  const rnd = (q) => [Math.round(q[0]), Math.round(q[1])];

  /* ---------- App ---------- */
  wrap(A, 'selObj', function (orig) {
    const s = this.sel;
    if (s && s.kind === 'secline') return list(this.p).find((q) => q.id === s.id) || null;
    return orig.call(this);
  });
  wrap(A, 'deleteSel', function (orig) {
    const s = this.sel;
    if (!s || s.kind !== 'secline') return orig.call(this);
    if (this.locked) return this.lockedToast();
    this.p.sections = list(this.p).filter((q) => q.id !== s.id);
    this.sel = null;
    this.commit();
  });
  wrap(A, 'duplicateSel', function (orig) {
    if (!this.sel || this.sel.kind !== 'secline') return orig.call(this);
  });
  wrap(A, 'setTool', function (orig, t, opt) {
    if (this.plan) this.plan.slDraft = null;
    if (t === 'secline' && this.sel) { this.sel = null; if (this.v3) this.v3.select(null); }
    return orig.call(this, t, opt);
  });
  function panelLine(app, o) {
    const name = o.name || '?';
    let h = `<div><h2>Pjūvio linija</h2><h3>Pjūvis ${esc(name)}–${esc(name)}</h3><p class="mu">${esc(D.lookName(o))[0].toUpperCase() + esc(D.lookName(o)).slice(1)}. Ilgis ${N.fmtN(G.dist(o.a, o.b) / 100, 2)} m. Pjūvis kerta visus aukštus.</p>
      <label class="f">Pavadinimas<input id="f-slname" type="text" maxlength="3" value="${esc(name)}"></label></div>
      <div class="row"><button class="btn" data-slflip="1">Apversti žiūrėjimo kryptį</button><button class="btn pri" data-slopen="1">Rodyti pjūvį</button></div>
      <div class="row"><button class="btn danger" data-act="del">Ištrinti</button></div>
      <p class="mu">Liniją galima tempti pele. Delete – ištrinti.</p>`;
    return h;
  }
  function panelTool(app) {
    const us = D.userSections(app.p);
    let h = `<div><h2>Įrankis</h2><h3>Pjūvio linija</h3><p class="mu">Spustelėkite pradžios ir pabaigos tašką. Kampas pririšamas kas 15° (Alt – laisvai). Rodyklės rodo, į kurią pusę žiūrima – kryptį galima apversti.</p></div>`;
    if (us.length) h += `<div><h2>Pjūviai</h2><div class="list">${us.map((s) => `<button data-slsel="${esc(s.id)}"><b style="font-weight:500">${esc(s.name)}–${esc(s.name)}</b><span>${esc(D.lookName(s))}</span></button>`).join('')}</div></div>`;
    else h += `<div class="note">Kol nėra jūsų linijų, brėžiniuose rodomi du automatiniai pjūviai: per laiptus ir skersai namo.</div>`;
    return h;
  }
  wrap(A, 'panelSel', function (orig) {
    const s = this.sel;
    if (s && s.kind === 'secline') { const o = this.selObj(); if (o) return panelLine(this, o); this.sel = null; }
    return orig.call(this);
  });
  wrap(A, 'panelLevel', function (orig) {
    if (this.plan && this.plan.tool === 'secline') return panelTool(this);
    return orig.call(this);
  });
  wrap(A, 'panelClick', function (orig, e) {
    const b = e.target.closest('button');
    const d = b ? b.dataset : {};
    if (!d.slflip && !d.slopen && !d.slsel) return orig.call(this, e);
    if (d.slsel) { this.setTool('select'); return this.select({ kind: 'secline', id: d.slsel }); }
    const o = this.selObj();
    if (!o) return;
    if (d.slflip) { if (this.locked) return this.lockedToast(); o.dir = (o.dir || 1) > 0 ? -1 : 1; return this.commit(); }
    if (d.slopen && N.DrawingsUI) { N.DrawingsUI.sec = o.name; N.DrawingsUI.open(this, 'sect'); }
  });
  wrap(A, 'panelInput', function (orig, e, live) {
    const el = e.target;
    if (el.id !== 'f-slname') return orig.call(this, e, live);
    if (live) return;
    const o = this.selObj();
    const v = String(el.value || '').trim().toUpperCase().slice(0, 3);
    if (!o || !v) return;
    if (list(this.p).some((q) => q !== o && q.name === v)) { this.toast('Toks pjūvio pavadinimas jau yra.'); return this.renderPanel(); }
    o.name = v;
    this.commit();
  });

  /* ---------- Planas ---------- */
  wrap(P2, 'hit', function (orig, e) {
    const el = e.target.closest && e.target.closest('[data-k="sl"]');
    if (el) return { kind: 'secline', id: el.dataset.id };
    return orig.call(this, e);
  });
  wrap(P2, 'down', function (orig, e) {
    if (this.tool !== 'secline' || this.app.locked || e.button === 1 || e.button === 2 || this.spaceDown) return orig.call(this, e);
    this.svg.setPointerCapture(e.pointerId);
    const w = this.snap(this.toWorld(e), { free: e.altKey });
    this.cursor = w;
    if (!this.slDraft) { this.slDraft = { a: w }; this.render(); return; }
    const a = this.slDraft.a, b = snapB(a, w, e.altKey);
    this.slDraft = null;
    if (G.dist(a, b) < 50) { this.render(); return; }
    const p = this.p;
    const o = { id: N.uid('s'), a: rnd(a), b: rnd(b), dir: 1, name: D.nextSectionName(p) };
    list(p).push(o);
    this.app.setTool('select');
    this.app.commit();
    this.app.select({ kind: 'secline', id: o.id });
    this.app.toast('Pjūvis ' + o.name + '–' + o.name + ' pridėtas. Jį rasite „Brėžiniai → Pjūviai“.');
  });
  wrap(P2, 'downSelect', function (orig, e, w) {
    const h = this.hit(e);
    if (h && h.kind === 'secline') {
      this.app.select(h);
      const o = this.app.selObj();
      if (o) this.drag = { type: 'movesl', id: h.id, start: w, orig: { a: o.a.slice(), b: o.b.slice() }, moved: false };
      return;
    }
    return orig.call(this, e, w);
  });
  wrap(P2, 'move', function (orig, e) {
    const d = this.drag;
    if (!d || d.type !== 'movesl') {
      const r = orig.call(this, e);
      if (!d && this.tool === 'secline' && this.slDraft) this.renderSoon();
      return r;
    }
    const w = this.toWorld(e);
    this.cursor = w;
    const o = this.app.selObj();
    if (!o) return;
    const dx = Math.round(w[0] - d.start[0]), dy = Math.round(w[1] - d.start[1]);
    o.a = [d.orig.a[0] + dx, d.orig.a[1] + dy]; o.b = [d.orig.b[0] + dx, d.orig.b[1] + dy];
    d.moved = true;
    this.app.changed(true);
  });
  wrap(P2, 'up', function (orig, e) {
    const d = this.drag;
    if (!d || d.type !== 'movesl') return orig.call(this, e);
    this.drag = null;
    if (d.moved) this.app.commit();
    this.render();
  });
  wrap(P2, 'key', function (orig, e) {
    if (e.key === 'Escape' && this.slDraft) { this.slDraft = null; this.render(); return true; }
    return orig.call(this, e);
  });

  function lineSvg(pl, o, cls) {
    const s = pl.view.s, k = (px) => px / s;
    const fr = D.secFrame(o), lk = fr.look;
    const f = (q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
    let g = `<path class="sl-line" d="M${f(o.a)}L${f(o.b)}"/>`;
    [o.a, o.b].forEach((q) => {
      const t1 = [q[0] + lk[0] * k(22), q[1] + lk[1] * k(22)];
      const tip = [q[0] + lk[0] * k(34), q[1] + lk[1] * k(34)];
      const sd = [-lk[1] * k(7), lk[0] * k(7)];
      g += `<path class="sl-tick" d="M${f(q)}L${f(t1)}"/>`;
      g += `<path class="sl-arr" d="M${f([t1[0] + sd[0], t1[1] + sd[1]])}L${f(tip)}L${f([t1[0] - sd[0], t1[1] - sd[1]])}Z"/>`;
      const lp = [q[0] - lk[0] * k(16), q[1] - lk[1] * k(16) + k(6)];
      g += `<text class="sl-lab" x="${lp[0].toFixed(1)}" y="${lp[1].toFixed(1)}" text-anchor="middle" style="font-size:${k(17).toFixed(2)}px">${esc(o.name || '?')}</text>`;
    });
    const hit = o.id ? `<path class="sl-hit" data-k="sl" data-id="${esc(o.id)}" d="M${f(o.a)}L${f(o.b)}"/>` : '';
    return `<g class="sl ${cls || ''}">${g}${hit}</g>`;
  }
  wrap(P2, 'render', function (orig) {
    orig.call(this);
    if (!this.p || !this.app || this.app.step !== 'plan' && this.tool !== 'secline' && !(this.app.sel && this.app.sel.kind === 'secline')) return;
    const p = this.p;
    let h = '';
    try {
      list(p).forEach((o) => { if (o && o.a && o.b) h += lineSvg(this, o, this.app.sel && this.app.sel.kind === 'secline' && this.app.sel.id === o.id ? 'on' : ''); });
      if (this.tool === 'secline' && this.slDraft && this.cursor) {
        const a = this.slDraft.a, b = snapB(a, this.cursor, false);
        if (G.dist(a, b) > 5) h += lineSvg(this, { a, b, dir: 1, name: D.nextSectionName(p) }, 'ghost');
      }
    } catch (e) { console.error('seclines', e); return; }
    if (!h) return;
    const g = this.svg.querySelector(':scope > g');
    if (g) g.insertAdjacentHTML('beforeend', h);
  });
})();
