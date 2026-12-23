/* EKRANAS – plano įvedimas su kuo mažiau paspaudimų ir klaidų (Aruodo tikslas; sritis EKRANAS – sąsaja, P failų nekeičia).
   1) N.Clicks – paspaudimų skaitiklis (Kokybės Aruodo matuokliui): clicks (pelės / piršto paspaudimai), inputs (klaviatūra įvestos ir
      Enter / pakeitimu patvirtintos reikšmės: skydelio laukai, plano „4,5“ / „5x4“ / „4,5<37“), total = clicks + inputs; undos / redos.
      API: N.Clicks.get(), reset(), lap(vardas) → { …, d: skirtumas nuo ankstesnio lap }, laps(), log (paskutiniai 300 įvykių), show(true|false) –
      juostelė ekrane (meniu „Paspaudimų skaitiklis“; skaitiklio mygtukai neskaičiuojami).
   2) Skaičiai be tempimo (ItemPanel dalys): kambario vidaus matmenys (tarp sienų – kaip Aruodo plane; ašiniai = + pusė gretimų sienų);
      angos padėtis nuo vidinio kampo (abiem kryptimis, cm); kambario dalijimas viena linija ties
      nurodytu atstumu (| arba —); pažymėtos sienos ilgis (stačiakampiam kambariui – per P fitRoomSize, su tomis pačiomis apsaugomis).
   3) Aukšto skydelyje: „Kopijuoti aukštą aukštyn“ (kambariai, pertvaros, durys, langai), „Veidrodis“ (apversti aukštą),
      „Dvibutis / sublokuotas“ (veidrodinė kopija prie dešinės sienos – visiems aukštams; ant bendros sienos angų nekopijuoja).
   3b) Langų / durų įrankyje – „Savas dydis“: įvedus plotį × aukštį (palangę) kiekviena nauja anga iškart tokio dydžio (vienas spustelėjimas).
   4) Braižant sieną grandine (P: „4,5“ Enter, „4,5<37“): Tab – pereiti prie kampo (= „<“).
   5) Ctrl+Z / Ctrl+Y skydelio lauke po patvirtinimo (Enter) – projekto atšaukimas / pakartojimas (renkant tekstą – kaip naršyklėje).
   Visi pakeitimai – vienu N.App.commit() (vienas „Atšaukti“ žingsnis).
   API: N.EkPlanas.split(roomId, 'v'|'h', atstumasCm), splitLine(A, B, li?) (įrankis „Padalyti“ – du taškai, bet koks kampas), openingPos(oid) → { a, b, L, wall }, setOpeningPos(oid, 'a'|'b', cm),
        copyLevel(from) → naujo aukšto idx, mirror(level?), twin(), wallLen(sel, cm). */
(function () {
  'use strict';
  const N = (window.N = window.N || {});
  const $ = (s) => document.querySelector(s);
  const t = (s, v) => (N.t ? N.t(s, v) : v ? s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const A = () => N.App;
  const G = () => N.G;
  const E = (N.EkPlanas = {});
  const fm = (cm) => (N.fmtN ? N.fmtN(cm / 100, 2) : (cm / 100).toFixed(2).replace('.', ','));
  /** „3,2“ → 320 cm (metrai, jei < 30 ir su kableliu ar be); „320“ → 320 cm. Kambarių / sienų laukams – metrais (kaip P). */
  const parseM = (s) => { const v = parseFloat(String(s || '').replace(',', '.').replace(/[^\d.-]/g, '')); return isFinite(v) ? Math.round(v * 100) : null; };
  const parseCm = (s) => { const v = parseFloat(String(s || '').replace(',', '.').replace(/[^\d.-]/g, '')); return isFinite(v) ? Math.round(v) : null; };

  /* =================== 1) N.Clicks =================== */
  const C = (N.Clicks = {});
  let n = { clicks: 0, inputs: 0, keys: 0, undos: 0, redos: 0 }, t0 = Date.now(), log = [], laps = [];
  const push = (k, what) => { log.push({ t: Date.now() - t0, k, what }); if (log.length > 300) log.shift(); };
  const desc = (el) => {
    if (!el || !el.closest) return '';
    const b = el.closest('button,[role=button],a,label,input,select,textarea,[data-act],[data-tool],[data-cat]');
    if (!b && el.closest('#cv svg, svg#plan, .plan svg')) return 'plan'; // paspaudimas plane
    const x = b || el, d = x.dataset || {}, k = d.act || d.tool || d.cat || d.ekm || d.m || '';
    if (x.tagName && x.tagName.toLowerCase() === 'svg' && x.closest('#cv')) return 'plan' + (k ? '[' + k + ']' : '');
    return (x.id ? '#' + x.id : x.tagName.toLowerCase()) + (k ? '[' + k + ']' : '') + (b && (x.textContent || '').trim() ? ' ' + x.textContent.trim().replace(/\s+/g, ' ').slice(0, 30) : '');
  };
  C.get = () => Object.assign({ total: n.clicks + n.inputs }, n, { ms: Date.now() - t0 });
  C.reset = () => { n = { clicks: 0, inputs: 0, keys: 0, undos: 0, redos: 0 }; t0 = Date.now(); log = []; laps = []; return C.get(); };
  C.lap = (name) => { const g = C.get(), prev = laps.length ? laps[laps.length - 1] : { total: 0, clicks: 0, inputs: 0, undos: 0 }; const r = Object.assign({ name: name || 'lap ' + (laps.length + 1) }, g, { d: { total: g.total - prev.total, clicks: g.clicks - prev.clicks, inputs: g.inputs - prev.inputs, undos: g.undos - prev.undos } }); laps.push(r); return r; };
  C.laps = () => laps.slice();
  Object.defineProperty(C, 'log', { get: () => log.slice() });
  const isField = (el) => el && el.matches && el.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]):not([type=button]),textarea');
  document.addEventListener('pointerdown', (e) => { if (e.isPrimary === false || e.button !== 0 || (e.target.closest && e.target.closest('#ekClicks'))) return; n.clicks++; push('click', desc(e.target)); }, true);
  document.addEventListener('change', (e) => { if (isField(e.target)) { n.inputs++; push('input', desc(e.target) + ' = ' + String(e.target.value).slice(0, 20)); } }, true);
  document.addEventListener('keydown', (e) => {
    if (/^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key)) return;
    n.keys++;
    const pl = A() && A().plan;
    if (e.key === 'Enter' && pl && pl.typed && !isField(e.target)) { n.inputs++; push('input', 'plan ' + pl.typed); } // plano skaičiai (P typeKey)
  }, true);
  /* skaitiklio juostelė (savininkui, kai pats kopijuoja namus): meniu „Paspaudimų skaitiklis“, išsaugoma localStorage nk-ek-clicks */
  const HUDK = 'nk-ek-clicks';
  let hud = null;
  function hudSync() {
    const on = localStorage.getItem(HUDK) === '1';
    if (!on) { if (hud) hud.hidden = true; return; }
    if (!hud) {
      hud = document.createElement('div'); hud.id = 'ekClicks'; hud.setAttribute('role', 'status'); hud.setAttribute('aria-live', 'off');
      hud.addEventListener('click', (e) => { if (e.target.closest('[data-ekcr]')) { C.reset(); hudSync(); } else if (e.target.closest('[data-ekcx]')) { localStorage.setItem(HUDK, '0'); hudSync(); } });
      document.body.appendChild(hud);
    }
    hud.hidden = false;
    const g = C.get();
    hud.innerHTML = `<b>${g.total}</b><span>${esc(t('paspaudimai {c} · įvedimai {i} · atšaukimai {u}', { c: g.clicks, i: g.inputs, u: g.undos }))}</span><button type="button" data-ekcr="1">${esc(t('Iš naujo'))}</button><button type="button" data-ekcx="1" aria-label="${esc(t('Slėpti skaitiklį'))}">×</button>`;
  }
  C.show = (on) => { localStorage.setItem(HUDK, on === false ? '0' : '1'); hudSync(); };
  setInterval(() => { if (hud && !hud.hidden) hudSync(); }, 500);
  function hudMenu() {
    const m = $('#menu'); if (!m || m.querySelector('[data-ekm="clicks"]')) return;
    const b = document.createElement('button'); b.type = 'button'; b.dataset.ekm = 'clicks'; b.textContent = t('Paspaudimų skaitiklis');
    b.addEventListener('click', (e) => { e.stopPropagation(); m.hidden = true; const mb = $('#mbtn'); if (mb) mb.setAttribute('aria-expanded', 'false'); C.show(localStorage.getItem(HUDK) !== '1'); });
    m.appendChild(b);
  }
  function wrapUndo() {
    const a = A(); if (!a || a._ekUndoW) return !!(a && a._ekUndoW);
    a._ekUndoW = true;
    const u = a.undo, r = a.redo;
    if (typeof u === 'function') a.undo = function () { n.undos++; push('undo', ''); return u.apply(this, arguments); };
    if (typeof r === 'function') a.redo = function () { n.redos++; push('redo', ''); return r.apply(this, arguments); };
    return true;
  }

  /* =================== geometrija =================== */
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  function wallOf(p, o) {
    let g; try { g = N.levelGeom(p, o.level || 0); } catch (e) { return null; }
    let best = null, bd = 1e9;
    (g.walls || []).forEach((w) => {
      const L = dist(w.a, w.b); if (L < 1) return;
      const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], tt = (o.x - w.a[0]) * u[0] + (o.y - w.a[1]) * u[1];
      if (tt < -1 || tt > L + 1) return;
      const d = Math.abs((o.x - w.a[0]) * -u[1] + (o.y - w.a[1]) * u[0]);
      if (d < bd && d <= (w.t || 20) / 2 + 6) { bd = d; best = w; }
    });
    if (!best) return null;
    // kairysis / viršutinis galas – pirmas (kaip skaito plane)
    let a = best.a, b = best.b;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    if (Math.abs(dx) >= Math.abs(dy) ? dx < 0 : dy < 0) { a = best.b; b = best.a; }
    const L = dist(a, b), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    // vidinio kampo atitraukimas: storiausios prie galo prisijungiančios (ne kolinearios) sienos pusė
    const off = (end) => {
      let m = 0;
      g.walls.forEach((w) => { if (w === best) return; const Lw = dist(w.a, w.b); if (Lw < 1) return; const uw = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw]; if (Math.abs(uw[0] * u[1] - uw[1] * u[0]) < 0.05) return; if (dist(w.a, end) < 2 || dist(w.b, end) < 2) m = Math.max(m, (w.t || 0) / 2); });
      return m;
    };
    // stotelės: sienos galai ir T sandūros (pertvara, prisijungianti prie šios sienos) – „kampas“ = artimiausia sandūra (kambario kampas)
    const stops = [{ at: 0, off: off(a) }, { at: L, off: off(b) }];
    g.walls.forEach((w) => {
      if (w === best) return; const Lw = dist(w.a, w.b); if (Lw < 1) return;
      const uw = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw]; if (Math.abs(uw[0] * u[1] - uw[1] * u[0]) < 0.05) return;
      [w.a, w.b].forEach((v) => { const tt = (v[0] - a[0]) * u[0] + (v[1] - a[1]) * u[1], d = Math.abs((v[0] - a[0]) * -u[1] + (v[1] - a[1]) * u[0]); if (tt > 2 && tt < L - 2 && d <= (best.t || 20) / 2 + 2) stops.push({ at: tt, off: (w.t || 0) / 2 }); });
    });
    return { w: best, a, b, L, u, offA: off(a), offB: off(b), stops, horiz: Math.abs(dx) >= Math.abs(dy) };
  }
  /** Artimiausios sandūros kairėje ir dešinėje nuo taško (sienos koordinatėje tt). */
  const around = (W, tt) => { let l = W.stops[0], r = W.stops[1]; W.stops.forEach((s) => { if (s.at <= tt && s.at >= l.at) l = s; if (s.at >= tt && s.at <= r.at) r = s; }); return { lo: l.at + l.off, hi: r.at - r.off }; };
  E.openingPos = function (oid) {
    const p = A() && A().p, o = p && (p.openings || []).find((x) => x.id === oid); if (!o) return null;
    const W = wallOf(p, o); if (!W) return null;
    const tt = (o.x - W.a[0]) * W.u[0] + (o.y - W.a[1]) * W.u[1], R = around(W, tt);
    return { a: Math.round(tt - o.w / 2 - R.lo), b: Math.round(R.hi - tt - o.w / 2), L: Math.round(R.hi - R.lo), horiz: W.horiz, W, R, tt };
  };
  E.setOpeningPos = function (oid, side, cm) {
    const a = A(), p = a && a.p, o = p && (p.openings || []).find((x) => x.id === oid); if (!o || !(cm >= 0)) return false;
    const P = E.openingPos(oid); if (!P) return false;
    const W = P.W, lo = P.R.lo + o.w / 2, hi = P.R.hi - o.w / 2;
    if (hi < lo) return false;
    let tt = side === 'a' ? P.R.lo + cm + o.w / 2 : P.R.hi - cm - o.w / 2;
    const clamped = tt < lo - 0.5 || tt > hi + 0.5;
    tt = Math.max(lo, Math.min(hi, tt));
    o.x = Math.round(W.a[0] + W.u[0] * tt); o.y = Math.round(W.a[1] + W.u[1] * tt);
    a.commit();
    if (clamped && a.toast) a.toast(t('Anga netilpo – padėta prie pat kampo (kambario sienos vidaus ilgis {l} m).', { l: fm(P.R.hi - P.R.lo) }));
    return true;
  };

  /** Daugiakampio dalijimas tiese x = c (ax 'v') ar y = c (ax 'h'); tik kai tiesė kerta kraštą lygiai dvi vietos. */
  function splitPoly(pts, ax, c) {
    const k = ax === 'v' ? 0 : 1, sd = (v) => (v[k] < c - 0.5 ? -1 : v[k] > c + 0.5 ? 1 : 0);
    const S = pts.map(sd);
    if (!S.some((s) => s < 0) || !S.some((s) => s > 0)) return null;
    // perėjimų skaičius (nuliai praleidžiami)
    const nz = S.filter((s) => s !== 0); let ch = 0;
    for (let i = 0; i < nz.length; i++) if (nz[i] !== nz[(i + 1) % nz.length]) ch++;
    if (ch !== 2) return null;
    const clip = (keep) => {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const P = pts[i], Q = pts[(i + 1) % pts.length], sp = sd(P), sq = sd(Q);
        if (sp === keep || sp === 0) out.push([P[0], P[1]]);
        if (sp !== 0 && sq !== 0 && sp !== sq) { const f = (c - P[k]) / (Q[k] - P[k]), X = [P[0] + (Q[0] - P[0]) * f, P[1] + (Q[1] - P[1]) * f]; X[k] = c; out.push([Math.round(X[0]), Math.round(X[1])]); }
      }
      // pasikartojantys ir kolinearūs taškai
      const r = out.filter((v, i) => dist(v, out[(i + 1) % out.length]) > 0.5);
      return r.filter((v, i) => { const a = r[(i - 1 + r.length) % r.length], b = r[(i + 1) % r.length]; return Math.abs((v[0] - a[0]) * (b[1] - v[1]) - (v[1] - a[1]) * (b[0] - v[0])) > 0.5; });
    };
    const L = clip(-1), R = clip(1);
    return L.length >= 3 && R.length >= 3 ? [L, R] : null;
  }
  E.splitPoly = splitPoly;
  /** Daugiakampio dalijimas bet kokio kampo tiese per A ir B (tik kai kerta kraštą lygiai dvi vietos). */
  function splitByLine(pts, A0, B0) {
    const L = dist(A0, B0); if (L < 1) return null;
    const sv = (v) => ((B0[0] - A0[0]) * (v[1] - A0[1]) - (B0[1] - A0[1]) * (v[0] - A0[0])) / L, sd = (v) => { const d = sv(v); return d < -0.5 ? -1 : d > 0.5 ? 1 : 0; };
    const S = pts.map(sd);
    if (!S.some((x) => x < 0) || !S.some((x) => x > 0)) return null;
    const nz = S.filter((x) => x !== 0); let ch = 0;
    for (let i = 0; i < nz.length; i++) if (nz[i] !== nz[(i + 1) % nz.length]) ch++;
    if (ch !== 2) return null;
    const clip = (keep) => {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const P = pts[i], Q = pts[(i + 1) % pts.length], sp = sd(P), sq = sd(Q);
        if (sp === keep || sp === 0) out.push([P[0], P[1]]);
        if (sp !== 0 && sq !== 0 && sp !== sq) { const dp = sv(P), dq = sv(Q), f = dp / (dp - dq); out.push([Math.round(P[0] + (Q[0] - P[0]) * f), Math.round(P[1] + (Q[1] - P[1]) * f)]); }
      }
      const r = out.filter((v, i) => dist(v, out[(i + 1) % out.length]) > 0.5);
      return r.filter((v, i) => { const a = r[(i - 1 + r.length) % r.length], b = r[(i + 1) % r.length]; return Math.abs((v[0] - a[0]) * (b[1] - v[1]) - (v[1] - a[1]) * (b[0] - v[0])) > 0.5; });
    };
    const Lp = clip(-1), Rp = clip(1);
    return Lp.length >= 3 && Rp.length >= 3 ? [Lp, Rp] : null;
  }
  E.splitByLine = splitByLine;
  /** Bendras dalijimas: kambarys rid dalinamas dviem daugiakampiais (P1 lieka kambariui, P2 – naujas). */
  function applySplit(a, r, parts) {
    const p = a.p, g = G(), tp = r.type, min = N.Apsaugos && N.Apsaugos.roomMinOf ? N.Apsaugos.roomMinOf(tp) : 2e4;
    const tiny = parts.find((q) => g.absArea(q) < Math.min(min, 1e4) - 1);
    if (tiny) { a.toast(t('Viena dalis būtų per maža ({s} m²).', { s: N.fmtN ? N.fmtN(g.absArea(tiny) / 1e4, 2) : (g.absArea(tiny) / 1e4).toFixed(2) })); return false; }
    const [P1, P2] = parts.map((q) => (g.ccw ? g.ccw(q) : q));
    r.pts = P1;
    const nr = Object.assign(N.clone ? N.clone(r) : JSON.parse(JSON.stringify(r)), { id: N.uid('r'), pts: P2, name: a.uniqueName ? a.uniqueName((N.ROOM_TYPES[tp] || {}).name || r.name, r.level) : r.name + ' 2' });
    delete nr.shape;
    p.rooms.push(nr);
    a.sel = { kind: 'room', id: r.id };
    a.commit();
    if (!a.p.rooms.some((q) => q.id === nr.id)) { a.toast(t('Padalyti nepavyko – pakeitimą atmetė plano apsaugos.')); return false; }
    a.toast(t('Kambarys padalytas: {a} ir {b}. Tarp jų įdėkite duris (Durys) arba angą.', { a: r.name, b: nr.name }));
    return nr.id;
  }
  /** Kambario dalijimas: ax 'v' – vertikali linija atstumu cm nuo kairio krašto (ašies), 'h' – horizontali nuo viršaus. */
  E.split = function (rid, ax, cm) {
    const a = A(), p = a && a.p, r = p && p.rooms.find((x) => x.id === rid); if (!r || !(cm > 0)) return false;
    if (a.locked) { if (a.lockedToast) a.lockedToast(); return false; }
    const g = G(), bb = g.bbox(r.pts), c = (ax === 'v' ? bb.x0 : bb.y0) + cm, span = ax === 'v' ? bb.w : bb.h;
    if (cm >= span - 1) { a.toast(t('Atstumas {d} m – ne mažesnis už kambario {s} ({l} m).', { d: fm(cm), s: ax === 'v' ? t('plotį') : t('ilgį'), l: fm(span) })); return false; }
    const parts = splitPoly(r.pts, ax, c);
    if (!parts) { a.toast(t('Ši linija kerta kambarį daugiau nei dviejose vietose – padalykite kitur arba braižykite pertvarą.')); return false; }
    return applySplit(a, r, parts);
  };
  /** Dalijimas linija per du plano taškus (bet koks kampas): kambarys, kuriame linijos vidurys. */
  E.splitLine = function (A0, B0, li) {
    const a = A(), p = a && a.p; if (!p) return false;
    if (a.locked) { if (a.lockedToast) a.lockedToast(); return false; }
    li = li == null ? a.level : li;
    const m = [(A0[0] + B0[0]) / 2, (A0[1] + B0[1]) / 2], g = G();
    const r = p.rooms.find((q) => q.level === li && !(N.isOutdoor && N.isOutdoor(q)) && g.inPoly(m, q.pts));
    if (!r) { a.toast(t('Linijos vidurys turi būti kambaryje.')); return false; }
    const parts = splitByLine(r.pts, A0, B0);
    if (!parts) { a.toast(t('Ši linija kerta kambarį daugiau nei dviejose vietose arba jo nekerta – braižykite per visą kambarį.')); return false; }
    return applySplit(a, r, parts);
  };

  /** Stačiakampio kambario sienų storiai kraštuose { l, r, t, b } (cm) – iš levelGeom sienų, dengiančių kraštą. */
  function edgeT(p, r) {
    let g; try { g = N.levelGeom(p, r.level || 0); } catch (e) { return null; }
    const bb = G().bbox(r.pts), out = {};
    const on = (vert, at, lo, hi) => { let m = 0; (g.walls || []).forEach((w) => { if (vert ? (Math.abs(w.a[0] - at) < 1 && Math.abs(w.b[0] - at) < 1) : (Math.abs(w.a[1] - at) < 1 && Math.abs(w.b[1] - at) < 1)) { const k = vert ? 1 : 0, a = Math.min(w.a[k], w.b[k]), b = Math.max(w.a[k], w.b[k]); if (Math.min(b, hi) - Math.max(a, lo) > 10) m = Math.max(m, w.t || 0); } }); return m; };
    out.l = on(true, bb.x0, bb.y0, bb.y1); out.r = on(true, bb.x1, bb.y0, bb.y1); out.t = on(false, bb.y0, bb.x0, bb.x1); out.b = on(false, bb.y1, bb.x0, bb.x1);
    return out;
  }
  /** Vidaus matmenys (tarp sienų paviršių): { w, h } cm; stačiakampiam kambariui. */
  E.innerSize = function (rid) {
    const a = A(), p = a && a.p, r = p && p.rooms.find((x) => x.id === rid); if (!r || !a.rectRoom || !a.rectRoom(r)) return null;
    const T = edgeT(p, r); if (!T) return null;
    const bb = G().bbox(r.pts);
    return { w: Math.round(bb.w - T.l / 2 - T.r / 2), h: Math.round(bb.h - T.t / 2 - T.b / 2), T };
  };
  /** Vidaus plotis ('w') ar ilgis ('h') → ašinis per P fitRoomSize (tos pačios apsaugos ir gretimų kambarių prisitaikymas). */
  E.setInner = function (rid, ax, cm) {
    const a = A(), p = a && a.p, r = p && p.rooms.find((x) => x.id === rid), I = E.innerSize(rid);
    if (!r || !I || !(cm > 0) || !a.fitRoomSize) return false;
    const add = ax === 'w' ? I.T.l / 2 + I.T.r / 2 : I.T.t / 2 + I.T.b / 2;
    a.fitRoomSize(r, ax, Math.round(cm + add), ax === 'w' ? 'f-ekiw' : 'f-ekih');
    return true;
  };
  /** Stačiakampis kambarys, kurio visa kraštinė – ši siena (tada sienos ilgis = kambario plotis / ilgis). */
  function wallRoom(p, w) {
    const a = A(), horiz = Math.abs(w.b[0] - w.a[0]) >= Math.abs(w.b[1] - w.a[1]);
    return (w.rooms || []).map((id) => p.rooms.find((r) => r.id === id)).filter((r) => r && a.rectRoom && a.rectRoom(r) && !(N.isOutdoor && N.isOutdoor(r)))
      .find((q) => { const b = G().bbox(q.pts); return Math.abs((horiz ? b.w : b.h) - dist(w.a, w.b)) < 2; }) || null;
  }
  E.wallRoom = wallRoom;
  /** Pažymėtos sienos ilgis: siena – stačiakampio kambario kraštas → kambario plotis / ilgis (P fitRoomSize); pertvara – galas b. */
  E.wallLen = function (sel, cm) {
    const a = A(), p = a && a.p; if (!p || !sel || !(cm > 0)) return false;
    if (sel.kind === 'fwall') { const w = p.walls.find((x) => x.id === sel.id); if (!w) return false; const L = dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L]; w.b = [Math.round(w.a[0] + u[0] * cm), Math.round(w.a[1] + u[1] * cm)]; a.commit(); return true; }
    const w = sel.wall; if (!w) return false;
    const horiz = Math.abs(w.b[0] - w.a[0]) >= Math.abs(w.b[1] - w.a[1]), r = wallRoom(p, w);
    if (!r || !a.fitRoomSize) { a.toast(t('Šios sienos ilgį keiskite kambario pločiu / ilgiu arba tempdami – ji ne viso stačiakampio kambario kraštas.')); return false; }
    a.fitRoomSize(r, horiz ? 'w' : 'h', cm, 'f-ekwl');
    return true;
  };

  /** Pertvaros kampas laipsniais (0° – į dešinę, prieš laikrodžio rodyklę, kaip „ilgis<kampas“): sukama apie pradžios tašką. */
  E.wallAng = function (sel, deg) {
    const a = A(), p = a && a.p; if (!p || !sel || sel.kind !== 'fwall') return false;
    const w = p.walls.find((x) => x.id === sel.id); if (!w) return false;
    const L = dist(w.a, w.b), r = (deg * Math.PI) / 180;
    w.b = [Math.round(w.a[0] + Math.cos(r) * L), Math.round(w.a[1] - Math.sin(r) * L)];
    a.commit();
    return true;
  };

  /* =================== aukštas: kopija, veidrodis, dvibutis =================== */
  const LKEYS = ['rooms', 'walls', 'openings'];
  /** Kambarių, pertvarų ir angų kopija iš aukšto „from“ į esamą aukštą „idx“ (lauko durys → langai). Grąžina { rooms, open, doors2win }. */
  function copyInto(p, from, idx) {
    const cl = (x) => JSON.parse(JSON.stringify(x));
    let nr = 0, no = 0, nd = 0;
    p.rooms.filter((r) => r.level === from && !(N.isOutdoor && N.isOutdoor(r))).forEach((r) => { p.rooms.push(Object.assign(cl(r), { id: N.uid('r'), level: idx })); nr++; });
    (p.walls || []).filter((w) => w.level === from).forEach((w) => p.walls.push(Object.assign(cl(w), { id: N.uid('w'), level: idx })));
    let g = null; try { g = N.levelGeom(p, from); } catch (e) { g = null; }
    const extDoor = (o) => { if (o.kind !== 'door' || !g) return false; const w = (g.walls || []).find((x) => { const L = dist(x.a, x.b); if (L < 1) return false; const u = [(x.b[0] - x.a[0]) / L, (x.b[1] - x.a[1]) / L], tt = (o.x - x.a[0]) * u[0] + (o.y - x.a[1]) * u[1], d = Math.abs((o.x - x.a[0]) * -u[1] + (o.y - x.a[1]) * u[0]); return tt > -1 && tt < L + 1 && d <= (x.t || 20) / 2 + 6; }); return !!(w && w.ext); };
    (p.openings || []).filter((o) => o.level === from).forEach((o) => {
      no++;
      if (extDoor(o)) { nd++; const pr = (N.WIN_PRESETS || [])[1] || { w: 120, h: 150, sill: 90, style: 'single' }; p.openings.push({ id: N.uid('o'), level: idx, kind: 'window', x: o.x, y: o.y, w: Math.min(o.w, 150), h: pr.h, sill: pr.sill, style: pr.style, frame: 'pvc' }); return; }
      p.openings.push(Object.assign(cl(o), { id: N.uid('o'), level: idx }));
    });
    return { rooms: nr, open: no, doors2win: nd };
  }
  E.copyLevel = function (from) {
    const a = A(), p = a && a.p; if (!p) return null;
    if (a.locked) { if (a.lockedToast) a.lockedToast(); return null; }
    from = from == null ? a.level : from;
    const ids = p.levels.map((l) => l.idx), idx = Math.max(...ids) + 1, src = N.getLevel(p, from) || { height: 270, slab: 30 };
    if (N.LEVEL_RANGE && idx > N.LEVEL_RANGE.max) { a.toast(t('Daugiau aukštų pridėti negalima.')); return null; }
    p.levels.push({ idx, height: src.height, slab: src.slab });
    if (N.sortLevels) N.sortLevels(p);
    const R = copyInto(p, from, idx);
    if (a.setLevel) a.setLevel(idx); else a.level = idx;
    a.commit();
    a.toast(t('{l}: nukopijuoti kambariai, pertvaros, durys ir langai{d}.', { l: N.levelName ? N.levelName(idx) : idx, d: R.doors2win ? t(' (lauko durys – langais)') : '' }));
    return idx;
  };
  /** P „+ aukštas“ dialogas („Kopijuoti kontūrą“ / „Pradėti tuščią“) – trečias pasirinkimas: visas aukštas (kopija atliekama prieš P commit – vienas atšaukimas). */
  function addLevelChoice() {
    const d = document.getElementById('dlg'); if (!d || !d.open) return;
    const cp = d.querySelector('button[value="copy"]'); if (!cp || d.querySelector('button[value="ekfull"]')) return;
    const a = A(), p = a && a.p; if (!p) return;
    const from = a.level, idx = p.levels.map((l) => l.idx).find((i) => Math.abs(i - from) === 1 && !p.rooms.some((r) => r.level === i) && !(p.openings || []).some((o) => o.level === i));
    if (idx == null) return;
    // įsimintas pasirinkimas – taikomas iš karto (dialogas užsidaro tame pačiame kadre)
    const mem = localStorage.getItem(LVK);
    if (mem && ['copy', 'no', 'ekfull'].includes(mem) && !d.dataset.ekAuto) {
      d.dataset.ekAuto = '1';
      requestAnimationFrame(() => { const btn = mem === 'ekfull' ? d.querySelector('button[value="ekfull"]') : d.querySelector(`button[value="${mem}"]`); if (btn) btn.click(); delete d.dataset.ekAuto; });
    }
    const b = document.createElement('button');
    b.className = 'btn'; b.value = 'ekfull'; b.textContent = t('Kopijuoti visą aukštą (sienos, durys, langai)');
    b.addEventListener('click', () => {
      const src = N.getLevel(p, from), dst = N.getLevel(p, idx);
      if (src && dst && idx > 0) { dst.height = src.height; dst.slab = src.slab; }
      const R = copyInto(p, from, idx);
      setTimeout(() => { if (a.toast) a.toast(t('{l}: nukopijuoti kambariai, pertvaros, durys ir langai{d}.', { l: N.levelName ? N.levelName(idx) : idx, d: R.doors2win ? t(' (lauko durys – langais)') : '' })); }, 50);
    }, true);
    cp.after(b);
    const lb = document.createElement('label');
    lb.className = 'ek-lvmem'; lb.innerHTML = `<input type="checkbox" data-eklvmem="1" checked> ${esc(t('Prisiminti pasirinkimą (kitą kartą neklausti)'))}`; // numatyta – įsiminti (aukšto skydelyje „Vėl klausti“)
    const row = b.parentElement; if (row) row.after(lb);
    d.querySelectorAll('button[value]').forEach((x) => x.addEventListener('click', () => { const c = d.querySelector('[data-eklvmem]'); if (c && c.checked && ['copy', 'no', 'ekfull'].includes(x.value)) localStorage.setItem(LVK, x.value); }, true));
  }
  const LVK = 'nk-ek-addlevel';
  E.addLevelMemory = (v) => { if (v === null) localStorage.removeItem(LVK); else if (v) localStorage.setItem(LVK, v); return localStorage.getItem(LVK); };
  /** Taškų sąrašas – veidrodis per x = X (kryptis apverčiama, kad daugiakampis liktų teisingos orientacijos). */
  const mx = (pts, X) => pts.map((v) => [Math.round(2 * X - v[0]), v[1]]).reverse();
  function mirrorObj(k, o, X) {
    if (k === 'rooms') { o.pts = mx(o.pts, X); }
    else if (k === 'walls') { o.a = [Math.round(2 * X - o.a[0]), o.a[1]]; o.b = [Math.round(2 * X - o.b[0]), o.b[1]]; }
    else { o.x = Math.round(2 * X - o.x); if (o.hinge != null && typeof o.hinge === 'string') o.hinge = o.hinge === 'l' ? 'r' : o.hinge === 'r' ? 'l' : o.hinge; if (o.flip != null) o.flip = !o.flip; if (o.side != null && typeof o.side === 'number') o.side = -o.side; }
    if (k === 'items' && o.rot != null) o.rot = (360 - o.rot) % 360;
    return o;
  }
  const houseBB = (p) => { const g = G(); let b = null; p.rooms.filter((r) => !(N.isOutdoor && N.isOutdoor(r))).forEach((r) => { const q = g.bbox(r.pts); b = b ? { x0: Math.min(b.x0, q.x0), x1: Math.max(b.x1, q.x1), y0: Math.min(b.y0, q.y0), y1: Math.max(b.y1, q.y1) } : { x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1 }; }); return b; };
  /** Veidrodis: apverčiamas visas namas (visi aukštai kartu – kad sutaptų), per namo vidurį. */
  E.mirror = function () {
    const a = A(), p = a && a.p; if (!p) return false;
    if (a.locked) { if (a.lockedToast) a.lockedToast(); return false; }
    const bb = houseBB(p); if (!bb) return false;
    const X = (bb.x0 + bb.x1) / 2;
    ['rooms', 'walls', 'openings', 'items'].forEach((k) => (p[k] || []).forEach((o) => mirrorObj(k, o, X))); // ir lauko zonos (terasa) – kartu su baldais
    a.commit();
    a.toast(t('Planas apverstas (veidrodis) – visi aukštai.'));
    return true;
  };
  /** Dvibutis / sublokuotas: veidrodinė kopija per dešinę namo sieną (bendra siena), visiems aukštams; angos ant bendros sienos nekopijuojamos. */
  E.twin = function () {
    const a = A(), p = a && a.p; if (!p) return false;
    if (a.locked) { if (a.lockedToast) a.lockedToast(); return false; }
    const bb = houseBB(p); if (!bb) return false;
    // bandoma dešinėje, tada kairėje; jei P apsaugos kurią nors kopiją perstūmė (netelpa sklype / užlipa) – bandymas atšaukiamas
    for (const X of [bb.x1, bb.x0]) {
      const r = twinAt(a, X);
      if (r > 0) { a.toast(t('Pridėta veidrodinė antra namo pusė (dvibutis / sublokuotas): {n} kambariai, bendra siena – {s}.', { n: r, s: X === bb.x1 ? t('dešinėje') : t('kairėje') })); return true; }
    }
    a.toast(t('Antra namo pusė netelpa sklype – reikia apie {w} m pločio užstatymo zonos. Padidinkite sklypą (Aplinka) ir bandykite dar kartą.', { w: N.fmtN ? N.fmtN((2 * (bb.x1 - bb.x0)) / 100, 1) : (2 * (bb.x1 - bb.x0)) / 100 }));
    return false;
  };
  function twinAt(a, X) {
    const p = a.p, cl = (x) => JSON.parse(JSON.stringify(x)), outd = p.rooms.filter((r) => N.isOutdoor && N.isOutdoor(r));
    const add = [];
    ['rooms', 'walls', 'openings', 'items'].forEach((k) => (p[k] || []).forEach((o) => {
      if (k === 'rooms' && N.isOutdoor && N.isOutdoor(o)) return; // lauko zonos (terasa) – ne (sklype užliptų ant esamų)
      if (k === 'items' && outd.some((z) => G().inPoly && G().inPoly([o.x, o.y], z.pts))) return; // terasos baldai – kartu su terasa
      if (k === 'openings' && Math.abs(o.x - X) < 20) return; // ant bendros sienos
      const c = mirrorObj(k, cl(o), X); c.id = N.uid(k === 'rooms' ? 'r' : k === 'walls' ? 'w' : k === 'openings' ? 'o' : 'i');
      if (k === 'rooms') c.name = c.name + ' (2)';
      add.push([k, c]);
    }));
    const want = new Map(add.filter(([k]) => k === 'rooms').map(([, c]) => [c.id, JSON.stringify(c.pts)]));
    add.forEach(([k, c]) => p[k].push(c));
    a.commit();
    const ok = [...want].every(([id, pts]) => { const r = a.p.rooms.find((q) => q.id === id); return r && JSON.stringify(r.pts) === pts; });
    if (ok) return want.size;
    n.undos--; a.undo(); // vidinis atšaukimas (skaitiklyje neskaičiuojamas)
    return 0;
  }

  /* =================== ItemPanel dalys =================== */
  function regParts() {
    const IP = N.ItemPanel; if (!IP || !IP.register || E._reg) return !!E._reg;
    E._reg = true;
    // angos padėtis nuo kampo
    IP.register('ekranas-angos-padetis', { kinds: ['opening'], order: 5, title: t('Padėtis sienoje'),
      render(s) {
        const P = E.openingPos(s.id); if (!P) return '';
        const la = P.horiz ? t('Nuo kairio kampo, cm') : t('Nuo viršutinio kampo, cm'), lb = P.horiz ? t('Nuo dešinio kampo, cm') : t('Nuo apatinio kampo, cm');
        return `<div class="ek-op"><div class="g2"><label class="f">${esc(la)}<input id="f-ekoa" data-ekop="a" type="number" inputmode="numeric" step="1" value="${P.a}"></label><label class="f">${esc(lb)}<input id="f-ekob" data-ekop="b" type="number" inputmode="numeric" step="1" value="${P.b}"></label></div><p class="mu">${esc(t('Nuo kambario vidinio kampo iki angos krašto. Kambario sienos vidaus ilgis {l} m. Įveskite ir spauskite Enter.', { l: fm(P.L) }))}</p></div>`;
      },
      onInput(e, s) { const el = e.target.closest('[data-ekop]'); if (!el) return false; const v = parseCm(el.value); if (v == null || v < 0) { A().renderPanel(); return true; } E.setOpeningPos(s.id, el.dataset.ekop, v); return true; },
    });
    // vidaus matmenys (kaip Aruodo plane – tarp sienų)
    IP.register('ekranas-vidaus-matmenys', { kinds: ['room'], order: 22, title: t('Vidaus matmenys'),
      render(s, p) {
        const r = p.rooms.find((x) => x.id === s.id); if (!r || (N.isOutdoor && N.isOutdoor(r))) return '';
        const I = E.innerSize(s.id); if (!I) return '';
        return `<div class="ek-in"><div class="g2"><label class="f">${esc(t('Plotis tarp sienų, m'))}<input id="f-ekiw" data-ekin="w" type="text" inputmode="decimal" value="${esc(fm(I.w))}"></label><label class="f">${esc(t('Ilgis tarp sienų, m'))}<input id="f-ekih" data-ekin="h" type="text" inputmode="decimal" value="${esc(fm(I.h))}"></label></div><p class="mu">${esc(t('Kaip plane (matmenys tarp sienų paviršių). Ašiniai matmenys didesni per pusę gretimų sienų storio: kairė {l}, dešinė {r}, viršus {t}, apačia {b} cm.', { l: I.T.l, r: I.T.r, t: I.T.t, b: I.T.b }))}</p></div>`;
      },
      onInput(e, s) { const el = e.target.closest('[data-ekin]'); if (!el) return false; const v = parseM(el.value); if (v) E.setInner(s.id, el.dataset.ekin, v); return true; },
    });
    // kambario dalijimas
    IP.register('ekranas-kambario-dalijimas', { kinds: ['room'], order: 24, title: t('Padalyti kambarį'),
      render(s, p) {
        const r = p.rooms.find((x) => x.id === s.id); if (!r || (N.isOutdoor && N.isOutdoor(r))) return '';
        const bb = G().bbox(r.pts), ax = E._ax || 'v';
        return `<div class="ek-split"><div class="chips" role="group" aria-label="${esc(t('Linijos kryptis'))}"><button type="button" class="chip${ax === 'v' ? ' on' : ''}" data-eksax="v">${esc(t('│ kairė / dešinė'))}</button><button type="button" class="chip${ax === 'h' ? ' on' : ''}" data-eksax="h">${esc(t('— viršus / apačia'))}</button></div>
          <div class="g2"><label class="f">${esc(ax === 'v' ? t('Ties, m nuo kairės') : t('Ties, m nuo viršaus'))}<input id="f-eksp" data-eksp="1" type="text" inputmode="decimal" placeholder="${esc(fm(Math.round((ax === 'v' ? bb.w : bb.h) / 2)))}"></label><button type="button" class="btn" data-eksgo="1" style="align-self:end">${esc(t('Padalyti'))}</button></div>
          <p class="mu">${esc(t('Viena linija – du kambariai su pertvara tarp jų (plotis {w} m, ilgis {h} m, matuojama pagal sienų ašis).', { w: fm(bb.w), h: fm(bb.h) }))}</p></div>`;
      },
      onClick(e, s) {
        const ax = e.target.closest('[data-eksax]'); if (ax) { E._ax = ax.dataset.eksax; A().renderPanel(); return true; }
        if (e.target.closest('[data-eksgo]')) { const el = $('#f-eksp'); const v = parseM(el && (el.value || el.placeholder)); if (v) E.split(s.id, E._ax || 'v', v); return true; }
        return false;
      },
      onInput(e, s) { const el = e.target.closest('[data-eksp]'); if (!el) return false; const v = parseM(el.value); if (v) E.split(s.id, E._ax || 'v', v); return true; },
    });
    // sienos ilgis (P „Padėtis ir matmenys“ rodo jį tik skaityti) – keičiamas, kai siena yra visa stačiakampio kambario kraštinė;
    // pertvaros ilgį ir pradžią keičia P laukai – čia tik kampas laipsniais
    IP.register('ekranas-sienos-ilgis', { kinds: ['wall', 'fwall'], order: 3, title: t('Sienos ilgis ir kampas'),
      render(s, p) {
        const w = s.kind === 'fwall' ? (p.walls || []).find((x) => x.id === s.id) : s.wall; if (!w) return '';
        const ang = ((Math.round((-Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]) * 180) / Math.PI) % 360) + 360) % 360;
        if (s.kind === 'fwall') return `<div class="ek-wl"><label class="f">${esc(t('Kampas, ° (0 – į dešinę, 90 – į viršų)'))}<input id="f-ekwa" data-ekwa="1" type="text" inputmode="decimal" value="${ang}"></label></div>`;
        const r = wallRoom(p, w); if (!r) return '';
        return `<div class="ek-wl"><label class="f">${esc(t('Ilgis (ašimi), m – keičia kambario „{n}“ dydį', { n: r.name }))}<input id="f-ekwl" data-ekwl="1" type="text" inputmode="decimal" value="${esc(fm(Math.round(dist(w.a, w.b))))}"></label></div>`;
      },
      onInput(e, s) {
        const ea = e.target.closest('[data-ekwa]');
        if (ea) { const d = parseFloat(String(ea.value).replace(',', '.')); if (isFinite(d)) E.wallAng(s, d); return true; }
        const el = e.target.closest('[data-ekwl]'); if (!el) return false; const v = parseM(el.value); if (v) E.wallLen(s, v); return true;
      },
    });
    return true;
  }

  /* =================== plano įrankis „Padalyti“ (linija per du taškus) =================== */
  let splitA = null;
  function regTool() {
    const X = N.PlanExt; if (!X || !X.tool || E._tool) return !!E._tool;
    E._tool = true;
    X.tool('eksplit', {
      name: t('Padalyti'), ic: '<path d="M4 4h16v16H4z"/><path d="M12 2v20" stroke-dasharray="3 2"/>', after: 'wall',
      panel() { return `<div><h2>${esc(t('Įrankis'))}</h2><h3>${esc(t('Padalyti kambarį linija'))}</h3><p class="mu">${esc(t('Spustelėkite du taškus per kambarį – jis taps dviem kambariais su pertvara. Shift – bet koks kampas. Esc – baigti. Tiksliai skaičiais: pažymėkite kambarį → „Padalyti kambarį“.'))}</p></div>`; },
      down(plan, w, e) {
        const q = plan.snap(w, splitA ? { ortho: !(e && e.shiftKey), angle: !!(e && e.shiftKey), from: splitA, draw: true } : { draw: true });
        if (!splitA) { splitA = q; plan.renderSoon && plan.renderSoon(); return; }
        const A0 = splitA; splitA = null;
        if (dist(A0, q) < 10) return;
        E.splitLine(A0, q, plan.li);
      },
      preview(plan, p, li, s) {
        if (!splitA) return '';
        const q = plan.snap(plan.cursor, { ortho: !plan.shift, angle: !!plan.shift, from: splitA, draw: true });
        return `<line x1="${splitA[0]}" y1="${splitA[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#2f5fd0" stroke-width="${3 / s}" stroke-dasharray="${8 / s} ${5 / s}"/><circle cx="${splitA[0]}" cy="${splitA[1]}" r="${5 / s}" fill="#2f5fd0"/>`;
      },
    });
    return true;
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && splitA) splitA = null; }, true);

  /* =================== savas angos dydis įrankiui (kiekviena nauja anga – iškart tokio dydžio) =================== */
  // Aruodo planuose daug vienodų nestandartinių langų: dydis įvedamas vieną kartą, toliau – tik spustelėjimas sienoje.
  // P addOpening gauna dydį iš ruošinio (N.WIN_PRESETS[winPreset]) / durų tipo (N.DOOR_TYPES, doorW) – kvietimo metu laikinai pakeičiama
  // ir iškart grąžinama, todėl viena anga = vienas commit = vienas „Atšaukti“.
  const CU = { window: null, door: null };
  const RECENT = { window: [], door: [] };
  /** „140×150/90“, „140x150“, „140*150 / 90“, „140“ → { w, h, sill } (cm); langui palangė neprivaloma. */
  function parseSize(str, win) {
    const m = /^\s*(\d{2,4})\s*(?:[x×*X]\s*(\d{2,4}))?\s*(?:\/\s*(\d{1,4}))?\s*$/.exec(String(str || ''));
    if (!m) return null;
    const lim = win ? N.WIN_MAX || { w: 600, h: 300 } : { w: 600, h: 300 };
    const w = Math.max(30, Math.min(lim.w, +m[1])), h = m[2] ? Math.max(30, Math.min(lim.h, +m[2])) : null, sill = win && m[3] != null ? Math.min(1000, +m[3]) : null; // aukšti viršlangiai (juosta 3 m aukštyje) – kaip P (palangė iki 1000 cm)
    return { w, h, sill };
  }
  E.parseSize = parseSize;
  function setCU(k, v) { CU[k] = v; }
  /** „Neseniai“ – tik tikrai panaudoti dydžiai (įrašoma padėjus angą). */
  function useCU(k, st) {
    const v = CU[k]; if (!v) return;
    const c = Object.assign({}, v, { st: st || null });
    RECENT[k] = [c].concat((RECENT[k] || []).filter((x) => recKey(x) !== recKey(c))).slice(0, 8);
  }
  /** „Neseniai“ raktas: tipas (lango stilius / durų tipas) | plotis | aukštis | palangė. */
  const recKey = (c) => (c.st || '') + '|' + c.w + '|' + (c.h || '') + '|' + (c.sill == null ? '' : c.sill);
  E.recKey = recKey;
  E.custom = (kind, v) => { if (v !== undefined) { if (v) setCU(kind, v); else CU[kind] = null; const pb = $('#pb'); const old = pb && pb.querySelector('.ek-cu'); if (old) old.remove(); cuBlock(); } return CU[kind]; };
  function wrapAdd() {
    const a = A(); if (!a || a._ekAddW || typeof a.addOpening !== 'function') return !!(a && a._ekAddW);
    a._ekAddW = true;
    const orig = a.addOpening;
    a.addOpening = function (kind, c, wall) {
      const cu = CU[kind]; if (!cu) return orig.apply(this, arguments);
      if (kind === 'window') {
        const i = N.WIN_PRESETS[this.winPreset] ? this.winPreset : 1, save = N.WIN_PRESETS[i], picked = this.winPicked;
        N.WIN_PRESETS[i] = Object.assign({}, save, { w: cu.w, h: cu.h || save.h, sill: cu.sill != null ? cu.sill : save.sill });
        this.winPicked = true;
        try { return orig.apply(this, arguments); } finally { N.WIN_PRESETS[i] = save; this.winPicked = picked; useCU('window', save.style); }
      }
      let tt = this.doorType; if (tt === 'arka') tt = 'opening'; if (tt === 'auto' || !tt) tt = wall && wall.ext ? 'ext-classic' : 'int-flat';
      const dt = N.DOOR_TYPES[tt]; if (!dt) return orig.apply(this, arguments);
      const sw = dt.w, sh = dt.h, sd = this.doorW;
      dt.w = cu.w; if (cu.h) dt.h = cu.h; this.doorW = cu.w;
      try { return orig.apply(this, arguments); } finally { dt.w = sw; dt.h = sh; this.doorW = sd; useCU('door', tt); }
    };
    return true;
  }
  function cuBlock() {
    const pb = $('#pb'), a = A(), pl = a && a.plan;
    if (!pb || !pl || (pl.tool !== 'window' && pl.tool !== 'door') || pb.querySelector('.ek-cu')) return;
    const k = pl.tool, cu = CU[k], win = k === 'window';
    const el = document.createElement('div');
    el.className = 'ek-cu' + (cu ? ' on' : '');
    const fmtSz = (c) => c.w + (c.h ? '×' + c.h : '') + (win && c.sill != null ? '/' + c.sill : '');
    const curSt = win ? ((N.WIN_PRESETS[a.winPreset] || N.WIN_PRESETS[1] || {}).style || null) : (a.doorType && a.doorType !== 'auto' ? a.doorType : null);
    const stName = (st) => { const T = win ? (N.WIN_STYLES || {})[st] : (N.DOOR_TYPES || {})[st]; const n = T && T.name ? t(T.name) : ''; return n.length > 16 ? n.slice(0, 15) + '…' : n; };
    const rec = (RECENT[k] || []).filter((c) => !cu || recKey(c) !== recKey(Object.assign({}, cu, { st: curSt }))).slice(0, 6);
    el.innerHTML = `<h2>${esc(win ? t('Savas lango dydis') : t('Savas durų dydis'))}</h2>
      <label class="f ek-csz">${esc(win ? t('Plotis × aukštis / palangė, cm (vienu lauku)') : t('Plotis × aukštis, cm (vienu lauku)'))}<input id="f-ekcsz" data-ekcsz="1" type="text" inputmode="text" autocomplete="off" value="${cu ? esc(fmtSz(cu)) : ''}" placeholder="${win ? '140×150/90' : '90×210'}"></label>
      ${rec.length ? `<div class="chips ek-crec" role="group" aria-label="${esc(t('Neseniai naudoti dydžiai'))}"><span class="mu">${esc(t('Neseniai:'))}</span>${rec.map((c, i) => `<button type="button" class="chip" data-ekcrec="${i}" data-ekcreck="${esc(recKey(c))}">${c.st ? `<small>${esc(stName(c.st))}</small> ` : ''}${esc(fmtSz(c))}</button>`).join('')}</div>` : ''}
      <div class="${win ? 'g3' : 'g2'}"><label class="f">${esc(t('Plotis, cm'))}<input id="f-ekcw" data-ekcu="w" type="number" inputmode="numeric" step="1" value="${cu ? cu.w : ''}" placeholder="${win ? '140' : '90'}"></label><label class="f">${esc(t('Aukštis, cm'))}<input id="f-ekch" data-ekcu="h" type="number" inputmode="numeric" step="1" value="${cu && cu.h ? cu.h : ''}" placeholder="${win ? '150' : '210'}"></label>${win ? `<label class="f">${esc(t('Palangė, cm'))}<input id="f-ekcs" data-ekcu="sill" type="number" inputmode="numeric" step="1" value="${cu && cu.sill != null ? cu.sill : ''}" placeholder="90"></label>` : ''}</div>
      <p class="mu">${cu ? esc(t('Įjungta: kiekvienas naujas {k} – {w} × {h} cm{s}. Spustelėkite sieną.', { k: win ? t('langas') : t('durys'), w: cu.w, h: cu.h || '–', s: win && cu.sill != null ? t(', palangė {s} cm', { s: cu.sill }) : '' })) : esc(t('Įveskite plotį (ir aukštį) – visi toliau dedami {k} bus tokio dydžio. Kai dydžiai skiriasi – keiskite pažymėtos angos laukus.', { k: win ? t('langai') : t('durys') }))}</p>
      ${cu ? `<button type="button" class="btn" data-ekcuoff="1">${esc(t('Išjungti savą dydį'))}</button>` : ''}`;
    el.addEventListener('change', (e) => {
      const z = e.target.closest('[data-ekcsz]');
      if (z) {
        e.stopPropagation();
        const v = parseSize(z.value, win);
        if (!v) { if (!String(z.value).trim()) { CU[k] = null; el.remove(); cuBlock(); } return; }
        setCU(k, v); el.remove(); cuBlock();
        const nb = $('#pb .ek-cu #f-ekcsz'); if (nb) { nb.focus({ preventScroll: true }); nb.select(); }
        return;
      }
      const f = e.target.closest('[data-ekcu]'); if (!f) return;
      e.stopPropagation();
      const g = (id) => { const x = el.querySelector(id); const v = x ? parseCm(x.value) : null; return v > 0 || (id === '#f-ekcs' && v === 0) ? v : null; };
      const w = g('#f-ekcw'), h = g('#f-ekch'), sill = win ? g('#f-ekcs') : null;
      if (!w) { CU[k] = null; return; }
      const lim = win ? N.WIN_MAX || { w: 600, h: 300 } : { w: 600, h: 300 };
      setCU(k, { w: Math.max(30, Math.min(lim.w, w)), h: h ? Math.max(30, Math.min(lim.h, h)) : null, sill: win ? sill : null });
      el.remove(); cuBlock();
      const nb = $('#pb .ek-cu ' + (f.id === 'f-ekcw' && !h ? '#f-ekch' : '#' + f.id)); if (nb) nb.focus({ preventScroll: true });
    }, true);
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-ekcuoff]')) { CU[k] = null; el.remove(); cuBlock(); return; }
      const r = e.target.closest('[data-ekcrec]');
      if (r) {
        const c = rec[+r.dataset.ekcrec]; if (!c) return;
        // tipas + dydis vienu paspaudimu (kaip P ruošinio / durų tipo mygtukai)
        if (c.st && win) { const i = N.WIN_PRESETS.findIndex((x) => x.style === c.st); if (i >= 0) { a.winPreset = i; a.winPicked = true; if (a.winOpt) Object.assign(a.plan.toolOpt, a.winOpt()); } }
        if (c.st && !win && N.DOOR_TYPES[c.st]) { a.doorType = c.st; if (a.doorOpt) Object.assign(a.plan.toolOpt, a.doorOpt()); }
        const v = { w: c.w, h: c.h, sill: c.sill };
        if (a.renderPanel) a.renderPanel();
        setCU(k, v); const o2 = $('#pb .ek-cu'); if (o2) o2.remove(); cuBlock();
      }
    });
    pb.prepend(el);
  }
  // P ruošinio / durų pločio pasirinkimas – savas dydis išjungiamas (žmogus aiškiai pasirinko kitą)
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#pb [data-wp]')) CU.window = null; if (e.target.closest && e.target.closest('#pb [data-dw]')) CU.door = null; }, true);

  /* =================== įrankio parinktys lieka matomos (Aruodo kopijuotojas: 15 % – įrankio perjungimas, 6 % – kambario tipas) =================== */
  // P: padėjus langą / duris ar nubraižius kambarį naujas objektas pažymimas ir skydelyje lieka tik jo laukai – kitam reikėdavo vėl spausti įrankį.
  // Kol įrankis aktyvus, viršuje rodomos jo parinktys (ruošiniai, durų tipas ir plotis, kambario tipas kitam), žemiau – ką tik sukurto objekto laukai.
  const TOOLSEL = { window: 'opening', door: 'opening', room: 'room', poly: 'room' };
  function wrapPanel() {
    const a = A(); if (!a || a._ekPanW || typeof a.panelSel !== 'function' || typeof a.panelTool !== 'function') return !!(a && a._ekPanW);
    a._ekPanW = true;
    const orig = a.panelSel;
    a.panelSel = function () {
      const h = orig.apply(this, arguments), tl = this.plan && this.plan.tool, s = this.sel;
      if (!tl || !TOOLSEL[tl] || !s || s.kind !== TOOLSEL[tl] || this.step !== 'plan' && this.step !== 'finish' && this.step !== 'ext') return h;
      let th = '';
      try { th = this.panelTool(); } catch (e) { return h; }
      const lab = tl === 'window' ? t('Kitam langui') : tl === 'door' ? t('Kitoms durims') : t('Kitam kambariui');
      return `<details class="ek-tp" open><summary>${esc(lab)} <small>${esc(t('– įrankis aktyvus, Esc – baigti'))}</small></summary>${th}</details><div class="ek-tps">${esc(t('Ką tik sukurtas'))}</div>` + h;
    };
    return true;
  }

  /* =================== pritraukimas: tikslūs taškai neperstumiami (Aruodo kopija: kampų nuokrypis lygiai 25 cm) =================== */
  // P plan2d snap(): spindulys 9 px, bet ≤ 30 cm – mažame mastelyje (0,2 px/cm) tiksliai į (1100; 400) nuvestas kampas pritraukiamas prie
  // gretimos sienos vidurio (1075; 400) → kambarys 25 cm siauresnis. EKRANAS apgaubia snap(): spindulio riba 12 cm (įprastas), tinklelis 5 cm;
  // „Tik kampai“ – tik esami kampai (≤ 12 cm); „Išjungtas“ – tik 5 cm apvalinimas. Pasirinkimas – localStorage nk-ek-snap.
  const SNK = 'nk-ek-snap', CAP = 12, GRID = 5;
  E.snapMode = (m) => { if (m) { localStorage.setItem(SNK, m); const pb = $('#pb'), o = pb && pb.querySelector('.ek-snap'); if (o) o.remove(); snapBlock(); } return localStorage.getItem(SNK) || 'normal'; };
  function wrapSnap() {
    const a = A(), pl = a && a.plan; if (!pl || pl._ekSnapW || typeof pl.snap !== 'function') return !!(pl && pl._ekSnapW);
    pl._ekSnapW = true;
    pl.grid = GRID;
    const orig = pl.snap;
    pl.snap = function (pt, opts) {
      opts = opts || {};
      const m = E.snapMode(), r5 = (v) => Math.round(v / GRID) * GRID;
      if (opts.free || opts.angle) return orig.call(this, pt, opts);
      if (m === 'off') { this.guides = []; this.snapInfo = { q: [r5(pt[0]), r5(pt[1])], k: 'grid' }; return [r5(pt[0]), r5(pt[1])]; }
      const s0 = this.view.s, capS = 9 / CAP;
      if (s0 < capS) this.view.s = capS; // tol = min(9 / s, 30) → ≤ 12 cm
      let q;
      try { q = orig.call(this, pt, m === 'corners' ? Object.assign({}, opts, { noEdge: true }) : opts); } finally { this.view.s = s0; }
      if (m === 'corners' && this.snapInfo && this.snapInfo.k !== 'end') { q = [r5(pt[0]), r5(pt[1])]; this.guides = []; this.snapInfo = { q, k: 'grid' }; }
      return q;
    };
    return true;
  }
  function snapBlock() {
    const pb = $('#pb'), a = A(), pl = a && a.plan;
    if (!pb || !pl || !['room', 'poly', 'wall', 'zone', 'zonepoly'].includes(pl.tool) || pb.querySelector('.ek-snap')) return;
    const m = E.snapMode(), ch = (k, n) => `<button type="button" class="chip${m === k ? ' on' : ''}" data-eksnap="${k}" aria-pressed="${m === k}">${esc(n)}</button>`;
    const el = document.createElement('div');
    el.className = 'ek-snap';
    // aukšto lubų aukštis – ir braižant (nereikia Esc į aukšto skydelį); tas pats P laukas #f-lh (app.js panelInput)
    const Lv = N.getLevel && N.getLevel(a.p, a.level), lh = ['room', 'poly'].includes(pl.tool) && Lv && !pb.querySelector('#f-lh') ? `<div class="g2"><label class="f">${esc(t('Šio aukšto lubų aukštis, cm'))}<input id="f-lh" type="number" min="200" max="700" step="5" value="${Lv.height}"></label><label class="f">${esc(t('Perdangos storis, cm'))}<input id="f-ls" type="number" min="15" max="60" step="1" value="${Lv.slab}"></label></div>` : '';
    el.innerHTML = `${lh}<h2>${esc(t('Pritraukimas'))}</h2><div class="chips">${ch('normal', t('Įprastas'))}${ch('corners', t('Tik kampai'))}${ch('off', t('Išjungtas'))}</div><p class="mu">${esc(m === 'off' ? t('Taškai – tiksliai ten, kur spustelėta (5 cm tinklelis).') : m === 'corners' ? t('Tik prie esamų kampų (iki 12 cm), kitur – 5 cm tinklelis.') : t('Prie kampų, sienų ir jų vidurio – iki 12 cm; tinklelis 5 cm. Skaičiais įvesti matmenys – tikslūs.'))}</p>`;
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-eksnap]'); if (b) E.snapMode(b.dataset.eksnap); });
    pb.appendChild(el);
  }

  /* =================== skydelio „details“ lieka atverti (pvz. IŠORĖ „Tikslūs matmenys ir vieta“) =================== */
  // P / sričių skydelis perpiešiamas po kiekvieno pakeitimo ir atverti skyriai vėl suskleidžiami (+1 paspaudimas elementui).
  // Atverti skyriai įsimenami pagal antraštės tekstą (šioje sesijoje) ir atveriami perpiešus; suskleidus – pamirštama.
  const OPENED = new Set(), sumKey = (d) => { const s = d.querySelector(':scope > summary'); return s ? s.textContent.replace(/\s+/g, ' ').trim().slice(0, 80) : ''; };
  document.addEventListener('toggle', (e) => {
    const d = e.target; if (!d || d.tagName !== 'DETAILS' || !d.closest || !d.closest('#pb') || d.classList.contains('ek-tp')) return;
    const k = sumKey(d); if (!k || d._ekAuto) { d._ekAuto = false; return; }
    if (d.open) OPENED.add(k); else OPENED.delete(k);
  }, true);
  function reopen() { const pb = $('#pb'); if (!pb || !OPENED.size) return; pb.querySelectorAll('details:not([open])').forEach((d) => { if (OPENED.has(sumKey(d))) { d._ekAuto = true; d.open = true; } }); }
  E.openedDetails = () => [...OPENED];

  /* =================== Esc po padėjimo: baigia įrankį ir atžymi ką tik sukurtą (vienas Esc, ne du) =================== */
  // P: pirmas Esc – įrankis → žymėjimas (ką tik padėtas langas lieka pažymėtas su mažąja juosta, kuri uždengia kitus spustelėjimus), antras – atžymi.
  // Jei pažymėtas būtent šiuo įrankiu ką tik sukurtas objektas – vienu Esc baigiama ir atžymima (kitais atvejais P elgsena nekinta).
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || isField(e.target)) return;
    const a = A(), pl = a && a.plan, s = a && a.sel; if (!pl || !s) return;
    const tl = pl.tool; if (!TOOLSEL[tl] || s.kind !== TOOLSEL[tl] || pl.draft || pl.typed) return;
    const id = s.id;
    requestAnimationFrame(() => { const b = A(); if (b && b.plan && b.plan.tool === 'select' && b.sel && b.sel.id === id) b.select(null); });
  }, true);

  /* =================== aukšto skydelis =================== */
  function levelBlock() {
    const pb = $('#pb'), a = A();
    if (!pb || !a || !a.p || a.sel || !pb.querySelector('#f-lh') || pb.querySelector('.ek-lv')) return;
    const p = a.p, has = p.rooms.some((r) => r.level === a.level && !(N.isOutdoor && N.isOutdoor(r)));
    if (!has) return;
    const el = document.createElement('div');
    el.className = 'ek-lv';
    el.innerHTML = `<h2>${esc(t('Greitai'))}</h2><div class="ek-lvb"><button type="button" class="btn" data-eklv="copy">${esc(t('Kopijuoti aukštą aukštyn'))}</button><button type="button" class="btn" data-eklv="mirror">${esc(t('Veidrodis ⇋'))}</button><button type="button" class="btn" data-eklv="twin">${esc(t('Dvibutis / sublokuotas'))}</button></div><p class="mu">${esc(t('Kopija – kambariai, pertvaros, durys ir langai (lauko durys – langais). Veidrodis apverčia visą namą; dvibutis – prideda veidrodinę antrą pusę prie dešinės sienos. Kiekvieną – vienas „Atšaukti“.'))}</p>`;
    const mem = localStorage.getItem(LVK);
    if (mem) { const MN = { copy: t('Kopijuoti kontūrą'), no: t('Pradėti tuščią'), ekfull: t('Kopijuoti visą aukštą') }; el.insertAdjacentHTML('beforeend', `<p class="mu">${esc(t('„+ aukštas“ – įsiminta: {v}.', { v: MN[mem] || mem }))} <button type="button" class="btn sm" data-eklv="forget">${esc(t('Vėl klausti'))}</button></p>`); }
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-eklv]'); if (!b) return; const k = b.dataset.eklv; if (k === 'copy') E.copyLevel(); else if (k === 'mirror') E.mirror(); else if (k === 'forget') { localStorage.removeItem(LVK); el.remove(); levelBlock(); } else E.twin(); });
    const lh = pb.querySelector('#f-lh'), host = lh.closest('div.g2') || lh.closest('div');
    const sec = host && host.parentElement && host.parentElement !== pb ? host.parentElement : host;
    if (sec && sec.parentElement) sec.after(el); else pb.appendChild(el);
  }

  /* =================== Ctrl+Z / Ctrl+Y skydelio lauke =================== */
  // Įvedus reikšmę (Enter) žymeklis lieka lauke, o naršyklė Ctrl+Z ten atšaukia tik teksto rinkimą – namas nepasikeisdavo.
  // Jei lauke nebėra nepatvirtinto teksto (paskutinis „change“ po „input“), Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z – projekto atšaukimas / pakartojimas.
  document.addEventListener('input', (e) => { if (isField(e.target)) e.target._ekDirty = true; }, true);
  document.addEventListener('change', (e) => { if (isField(e.target)) e.target._ekDirty = false; }, true);
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase(); if (k !== 'z' && k !== 'y') return;
    const el = e.target, a = A();
    if (!a || !isField(el) || !el.closest || !el.closest('#pb') || el._ekDirty) return;
    e.preventDefault(); e.stopPropagation();
    if (k === 'y' || e.shiftKey) { if (a.redo) a.redo(); } else if (a.undo) a.undo();
  }, true);

  /* =================== Tab braižant grandine =================== */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey) return;
    const pl = A() && A().plan; if (!pl || !pl.typeMode || isField(e.target)) return;
    if (pl.typeMode() !== 'len' || !pl.typed) return;
    e.preventDefault(); e.stopPropagation();
    if (!/</.test(pl.typed)) pl.typed += '<';
    if (pl.renderType) pl.renderType();
    if (pl.renderSoon) pl.renderSoon();
  }, true);

  function init() {
    wrapUndo(); wrapAdd(); wrapPanel(); wrapSnap(); regParts();
    if (!A() || !A().plan || !A().plan._ekSnapW) setTimeout(wrapSnap, 500); regTool(); hudMenu(); hudSync();
    if (!A() || !A()._ekAddW) setTimeout(wrapAdd, 500);
    if (!A() || !A()._ekPanW) setTimeout(wrapPanel, 500);
    { const d = document.getElementById('dlg'); if (d) new MutationObserver(addLevelChoice).observe(d, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] }); }
    if (!E._reg) setTimeout(() => regParts(), 500);
    if (!E._tool) setTimeout(() => regTool(), 500);
    if (!A() || !A()._ekUndoW) setTimeout(wrapUndo, 500);
    const pb = $('#pb');
    if (pb) { let q = false; new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; levelBlock(); cuBlock(); snapBlock(); reopen(); }); }).observe(pb, { childList: true }); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
})();
