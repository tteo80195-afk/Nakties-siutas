/* E3 (P, kritikas 2 – kaip Homestyler): kelių daiktų pažymėjimas 2D ir judinimo rankenėlės.
   - Shift + paspaudimas – prideda ar nuima daiktą (baldą, augalą, kambarį, pertvarą) iš pažymėjimo;
     Shift + tempimas tuščioje vietoje – rėmelis: pažymimi visi aukšto daiktai rėmelio viduje.
   - Keli pažymėti: kiekvienas apvestas, aplink visus – bendras rėmelis su judinimo rankenėle (keturios rodyklės);
     tempiant rankenėlę juda visi kartu (kambarys – su savo baldais ir išorės angomis); rodyklės – po 1 cm (Shift – 10 cm);
     Delete – ištrina visus; skydelyje – kiekis, pastūmimas skaičiais, „Ištrinti visus“. Vienas veiksmas = vienas atšaukimas.
   - Vienas daiktas judinimo režime (dukart paspaudus, N.MoveMode): matoma judinimo rankenėlė (baldas – centre,
     kambarys – centre, siena – viduryje statmenai); vienu paspaudimu niekas nejuda (E1.4 lieka).
   Kabliukai: N.Plan2D.prototype.downSelect / move / up / handles, N.App.select / setLevel / restore / deleteSel / panelSel /
   panelClick / panelInput / keydown. API: N.Multi { list, count(), has(sel), set(list), toggle(sel), clear() }. */
(function () {
  const N = window.N, A = N && N.App, G = N && N.G, PL = N && N.Plan2D && N.Plan2D.prototype;
  if (!A || !G || !PL) return;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = N.esc || ((s) => String(s));
  const MM = N.MoveMode;
  const wrap = (obj, name, fn) => { const o = obj[name]; if (typeof o !== 'function') return; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const ARR = { item: 'items', room: 'rooms', fwall: 'walls' };
  const key = (s) => s.kind + ':' + s.id;
  const objOf = (p, s) => (ARR[s.kind] ? p[ARR[s.kind]].find((q) => q.id === s.id) : null);

  const M = (N.Multi = {
    list: [],
    count() { return this.list.length; },
    has(s) { return !!s && this.list.some((q) => key(q) === key(s)); },
    clear() { this.list = []; },
    /** Gyvi pažymėti daiktai: [{ s, o }]. */
    objs(p) { return this.list.map((s) => ({ s, o: objOf(p, s) })).filter((x) => x.o); },
    set(list) {
      const seen = new Set();
      this.list = list.filter((s) => s && ARR[s.kind] && s.id && !seen.has(key(s)) && seen.add(key(s))).map((s) => ({ kind: s.kind, id: s.id }));
      sel(this.list.length ? this.list[this.list.length - 1] : null);
    },
    toggle(s) {
      const base = this.list.length ? this.list.slice() : A.sel && ARR[A.sel.kind] && A.sel.id ? [{ kind: A.sel.kind, id: A.sel.id }] : [];
      this.set(this.has(s) || base.some((q) => key(q) === key(s)) ? base.filter((q) => key(q) !== key(s)) : base.concat([s]));
    },
  });
  let keep = false;
  /** Pagrindinis pažymėjimas (skydelis, 3D) – paskutinis pridėtas; kelių pažymėjimas išlieka. */
  function sel(s) { keep = true; try { A.select(s); } finally { keep = false; } }

  /* ---------- perkėlimas ---------- */
  /** Ką judina pažymėjimas: daiktai, kambariai (su vidiniais baldais ir savo išorės angomis), pertvaros – pradinės kopijos. */
  function moveSet(p) {
    const X = M.objs(p), items = new Map(), rooms = new Map(), walls = new Map(), ops = new Map();
    X.forEach(({ s, o }) => {
      if (s.kind === 'item') items.set(o.id, { o, x: o.x, y: o.y });
      if (s.kind === 'fwall') walls.set(o.id, { o, a: o.a.slice(), b: o.b.slice() });
      if (s.kind === 'room') {
        rooms.set(o.id, { o, pts: o.pts.map((v) => v.slice()) });
        p.items.forEach((it) => { if (it.level === o.level && G.inPoly([it.x, it.y], o.pts) && !items.has(it.id)) items.set(it.id, { o: it, x: it.x, y: it.y }); });
        N.levelGeom(p, o.level).openings.forEach((x) => { if (x.wall && x.wall.rooms && x.wall.rooms.length === 1 && x.wall.rooms[0] === o.id) ops.set(x.o.id, { o: x.o, x: x.o.x, y: x.o.y }); });
      }
    });
    return { items, rooms, walls, ops };
  }
  function applyMove(S, dx, dy) {
    S.items.forEach((q) => { q.o.x = q.x + dx; q.o.y = q.y + dy; });
    S.ops.forEach((q) => { q.o.x = q.x + dx; q.o.y = q.y + dy; });
    S.rooms.forEach((q) => { q.o.pts = q.pts.map((v) => [Math.round(v[0] + dx), Math.round(v[1] + dy)]); });
    S.walls.forEach((q) => { q.o.a = [q.a[0] + dx, q.a[1] + dy]; q.o.b = [q.b[0] + dx, q.b[1] + dy]; });
  }
  function moveAll(dx, dy) {
    if (A.locked) { if (A.lockedToast) A.lockedToast(); return; }
    applyMove(moveSet(A.p), dx, dy);
    A.commit();
  }
  function deleteAll() {
    if (A.locked) { if (A.lockedToast) A.lockedToast(); return; }
    const p = A.p, ids = {};
    M.objs(p).forEach(({ s }) => { (ids[ARR[s.kind]] = ids[ARR[s.kind]] || new Set()).add(s.id); });
    Object.entries(ids).forEach(([k, set]) => { p[k] = p[k].filter((x) => !set.has(x.id)); });
    const n = M.count();
    M.clear();
    A.sel = null;
    if (MM) MM.off();
    A.commit();
    if (A.renderMini) A.renderMini();
    A.toast(t('Ištrinta: {n}. Ctrl+Z – grąžinti.', { n }));
  }

  /* ---------- 2D įvykiai ---------- */
  wrap(PL, 'downSelect', function (orig, e, w) {
    const p = this.p;
    if (this.app.engPlace) return orig.call(this, e, w);
    const h = this.hit(e);
    if (h && h.kind === 'handle' && h.h === 'mm') { // kelių daiktų rankenėlė
      this.drag = { type: 'multimove', start: w, S: moveSet(p), moved: false };
      return;
    }
    if (h && h.kind === 'handle' && h.h === 'mv') { // vieno daikto judinimo rankenėlė (judinimo režime)
      const s = this.app.sel;
      if (s && s.kind === 'item') { const it = p.items.find((q) => q.id === s.id); if (it) this.drag = { type: 'moveitem', id: it.id, start: w, orig: N.clone(it) }; return; }
      const el = s && (s.kind === 'room' ? this.svg.querySelector(`[data-k="r"][data-id="${s.id}"]`) : s.kind === 'wall' ? this.svg.querySelector(`[data-k="w"][data-key="${s.key}"]`) : null);
      if (el) return orig.call(this, { target: el, clientX: e.clientX, clientY: e.clientY, shiftKey: false, altKey: true, button: 0, pointerId: e.pointerId }, w);
      return;
    }
    if (!e.shiftKey && M.count() >= 2 && h && ARR[h.kind] && M.has({ kind: h.kind, id: h.id })) {
      // paspaudus pažymėtą: tempimas stumdo planą (pažymėjimas lieka), paspaudimas be tempimo – pažymimas tik jis
      this.drag = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: this.view.x, vy: this.view.y, click: true, member: { kind: h.kind, id: h.id } };
      return;
    }
    if (!e.shiftKey) return orig.call(this, e, w);
    if (h && ARR[h.kind] && h.id) { M.toggle({ kind: h.kind, id: h.id }); return; }
    if (h && h.kind === 'wall') { // Shift ant sienos – kambarys, kurio pusėje paspausta
      const r = p.rooms.find((q) => q.level === this.li && G.inPoly(w, q.pts));
      if (r) M.toggle({ kind: 'room', id: r.id });
      return;
    }
    if (!h) { this.drag = { type: 'box', a: w, b: w, sx: e.clientX, sy: e.clientY }; return; }
    return orig.call(this, e, w);
  });
  wrap(PL, 'move', function (orig, e) {
    const d = this.drag;
    if (d && (d.type === 'box' || d.type === 'multimove')) {
      const w = this.toWorld(e);
      this.cursor = w;
      if (d.type === 'box') d.b = w;
      else {
        let dx = w[0] - d.start[0], dy = w[1] - d.start[1];
        if (!e.altKey) { dx = N.round(dx, this.grid || 1); dy = N.round(dy, this.grid || 1); }
        if (!d.moved && Math.abs(dx) + Math.abs(dy) < 1) return;
        d.moved = true;
        applyMove(d.S, dx, dy);
        this.app.changed(true);
      }
      this.renderSoon();
      return;
    }
    return orig.call(this, e);
  });
  wrap(PL, 'up', function (orig, e) {
    const d = this.drag;
    if (d && d.type === 'box') {
      this.drag = null;
      const x0 = Math.min(d.a[0], d.b[0]), x1 = Math.max(d.a[0], d.b[0]), y0 = Math.min(d.a[1], d.b[1]), y1 = Math.max(d.a[1], d.b[1]);
      if ((x1 - x0) * this.view.s < 4 && (y1 - y0) * this.view.s < 4) { this.render(); return; }
      const inR = (v) => v[0] >= x0 && v[0] <= x1 && v[1] >= y0 && v[1] <= y1, p = this.p, li = this.li, add = [];
      p.rooms.forEach((r) => { if (r.level === li && r.pts.length && r.pts.every(inR)) add.push({ kind: 'room', id: r.id }); });
      p.items.forEach((it) => { if (it.level === li && inR([it.x, it.y])) add.push({ kind: 'item', id: it.id }); });
      p.walls.forEach((wl) => { if (wl.level === li && inR(wl.a) && inR(wl.b)) add.push({ kind: 'fwall', id: wl.id }); });
      const base = M.count() ? M.list : A.sel && ARR[A.sel.kind] && A.sel.id ? [A.sel] : [];
      if (add.length) M.set(base.concat(add));
      this.render();
      return;
    }
    if (d && d.type === 'pan' && d.member) {
      this.drag = null;
      if (d.click) { M.clear(); this.app.select(d.member); } else if (this.viewOnly) this.viewOnly(); else this.render();
      return;
    }
    if (d && d.type === 'multimove') {
      this.drag = null;
      if (d.moved) this.app.commit();
      this.render();
      return;
    }
    return orig.call(this, e);
  });
  /* ---------- 2D piešimas ---------- */
  /** Judinimo rankenėlė: apskritimas su keturiomis rodyklėmis. */
  const mvIcon = (c, s, h, extra) => {
    const r = 11 / s, a = 4 / s, k = r - a;
    const ar = `M${c[0] - r} ${c[1]}H${c[0] + r}M${c[0]} ${c[1] - r}V${c[1] + r}` +
      `M${c[0] + k} ${c[1] - a}L${c[0] + r} ${c[1]}L${c[0] + k} ${c[1] + a}M${c[0] - k} ${c[1] - a}L${c[0] - r} ${c[1]}L${c[0] - k} ${c[1] + a}` +
      `M${c[0] - a} ${c[1] - k}L${c[0]} ${c[1] - r}L${c[0] + a} ${c[1] - k}M${c[0] - a} ${c[1] + k}L${c[0]} ${c[1] + r}L${c[0] + a} ${c[1] + k}`;
    return `<g data-k="h" data-h="${h}" data-i="0" class="hmv" style="cursor:move"${extra || ''}><circle class="hd" cx="${c[0]}" cy="${c[1]}" r="${(r + 5 / s).toFixed(2)}"/><path d="${ar}" fill="none" stroke="var(--acc)" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linecap="round"/></g>`;
  };
  /** Sienos rankenėlė: dvipusė rodyklė statmenai sienai. */
  const wallIcon = (c, n, s) => {
    const r = 13 / s, a = 4 / s, u = [-n[1], n[0]];
    const P = (k, q) => `${c[0] + n[0] * k + u[0] * q} ${c[1] + n[1] * k + u[1] * q}`;
    const ar = `M${P(-r, 0)}L${P(r, 0)}M${P(r - a, -a)}L${P(r, 0)}L${P(r - a, a)}M${P(-r + a, -a)}L${P(-r, 0)}L${P(-r + a, a)}`;
    return `<g data-k="h" data-h="mv" data-i="0" class="hmv" style="cursor:move"><circle class="hd" cx="${c[0]}" cy="${c[1]}" r="${(9 / s).toFixed(2)}"/><path d="${ar}" fill="none" stroke="var(--acc)" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linecap="round"/></g>`;
  };
  const P2 = (pts) => pts.map((v) => v[0] + ',' + v[1]).join(' ');
  wrap(PL, 'handles', function (orig) {
    let o = orig.call(this);
    if (this.tool !== 'select') return o;
    const p = this.p, s = this.view.s, d = this.drag;
    if (d && d.type === 'box') {
      const x0 = Math.min(d.a[0], d.b[0]), y0 = Math.min(d.a[1], d.b[1]);
      o += `<rect class="mbox" x="${x0}" y="${y0}" width="${Math.abs(d.b[0] - d.a[0])}" height="${Math.abs(d.b[1] - d.a[1])}" style="fill:rgba(35,64,255,.08);stroke:var(--acc);stroke-dasharray:5 3;stroke-width:1px;vector-effect:non-scaling-stroke;pointer-events:none"/>`;
    }
    if (M.count() >= 2) {
      const X = M.objs(p), all = [];
      X.forEach(({ s: q, o: ob }) => {
        let pts = null;
        if (q.kind === 'item') { const dm = N.itemDims(ob); pts = G.itemPts(ob, dm.w, dm.d); }
        else if (q.kind === 'room') pts = ob.pts;
        else if (q.kind === 'fwall') pts = [ob.a, ob.b];
        if (!pts || !pts.length) return;
        pts.forEach((v) => all.push(v));
        o += q.kind === 'fwall' ? `<polyline class="selbox msel" points="${P2(pts)}" style="stroke-width:3px"/>` : `<polygon class="selbox msel" points="${P2(pts)}" style="stroke-dasharray:none;stroke-width:2px"/>`;
      });
      if (all.length) {
        const bb = G.bbox(all), pad = 8 / s;
        o += `<rect class="selbox mbb" x="${bb.x0 - pad}" y="${bb.y0 - pad}" width="${bb.w + 2 * pad}" height="${bb.h + 2 * pad}"/>`;
        o += mvIcon([(bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2], s, 'mm');
      }
      return o;
    }
    const sl = this.app.sel;
    if (!sl || !MM || !MM.is(sl) || (d && d.type !== 'pan')) return o;
    if (sl.kind === 'item') { const it = p.items.find((q) => q.id === sl.id); if (it) o += mvIcon([it.x, it.y], s, 'mv'); }
    else if (sl.kind === 'room') { const r = p.rooms.find((q) => q.id === sl.id); if (r && r.pts.length >= 3) { const bb = G.bbox(r.pts); o += mvIcon([(bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2 + 30 / s], s, 'mv'); } }
    else if (sl.kind === 'wall' && sl.wall) {
      const w = sl.wall, L = G.dist(w.a, w.b) || 1;
      o += wallIcon([(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], [-(w.b[1] - w.a[1]) / L, (w.b[0] - w.a[0]) / L], s);
    }
    return o;
  });

  /* ---------- programa ---------- */
  wrap(A, 'select', function (orig, s) {
    if (!keep) M.clear();
    return orig.call(this, s);
  });
  wrap(A, 'setLevel', function (orig, ...a) { M.clear(); return orig.apply(this, a); });
  wrap(A, 'restore', function (orig, ...a) { M.clear(); return orig.apply(this, a); });
  wrap(A, 'deleteSel', function (orig) {
    if (M.count() >= 2) return deleteAll();
    return orig.call(this);
  });
  wrap(A, 'keydown', function (orig, e) {
    const tag = ((e.target && e.target.tagName) || '').toLowerCase();
    if (M.count() >= 2 && e.key && e.key.startsWith('Arrow') && tag !== 'input' && tag !== 'select' && tag !== 'textarea' && !e.ctrlKey && !e.metaKey && !($('#dlg') && $('#dlg').open)) {
      const st = e.shiftKey ? 10 : 1, k = e.key;
      e.preventDefault();
      return moveAll(k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0, k === 'ArrowUp' ? -st : k === 'ArrowDown' ? st : 0);
    }
    return orig.call(this, e);
  });
  function $(q) { return document.querySelector(q); }
  const KN = { item: 'daiktai', room: 'kambariai', fwall: 'pertvaros' };
  wrap(A, 'panelSel', function (orig) {
    if (M.count() < 2) return orig.call(this);
    const X = M.objs(this.p), c = {};
    X.forEach(({ s }) => (c[s.kind] = (c[s.kind] || 0) + 1));
    const parts = Object.entries(c).map(([k, n]) => `${t(KN[k])}: ${n}`).join(', ');
    return `<div class="mk-multi"><h2>${esc(t('Pažymėta: {n}', { n: X.length }))}</h2><p class="mu">${esc(parts)}</p>
      <p class="mu">${esc(t('Tempkite rankenėlę rėmelio centre – juda visi kartu. Rodyklės – po 1 cm (Shift – 10 cm). Shift + paspaudimas – pridėti ar nuimti, Shift + tempimas – rėmelis.'))}</p>
      <div class="g2"><label class="f">${esc(t('Pastumti X, cm'))}<input id="mk-dx" type="number" step="5" value="0" inputmode="decimal"></label><label class="f">${esc(t('Pastumti Y, cm'))}<input id="mk-dy" type="number" step="5" value="0" inputmode="decimal"></label></div>
      <div class="row" style="margin-top:8px"><button class="btn sm danger" data-mk="del">${esc(t('Ištrinti visus'))}</button><button class="btn sm" data-mk="clear">${esc(t('Nuimti pažymėjimą'))}</button></div></div>`;
  });
  wrap(A, 'panelClick', function (orig, e) {
    const b = e && e.target && e.target.closest && e.target.closest('[data-mk]');
    if (b) { if (b.dataset.mk === 'del') deleteAll(); else { M.clear(); this.select(null); } return; }
    return orig.call(this, e);
  });
  wrap(A, 'panelInput', function (orig, e, live) {
    const el = e && e.target;
    if (el && (el.id === 'mk-dx' || el.id === 'mk-dy')) {
      if (live) return;
      const v = parseFloat(String(el.value).replace(',', '.'));
      if (!isFinite(v) || !v || Math.abs(v) > 20000) { if (v) this.toast(t('Netinkama reikšmė.')); return; }
      moveAll(el.id === 'mk-dx' ? v : 0, el.id === 'mk-dy' ? v : 0);
      return;
    }
    return orig.call(this, e, live);
  });

  N.UIKelios = { moveSet, applyMove, moveAll, deleteAll };
})();
