/* FABLE-B, Aruodo testas (kritikas 31, 6): sublokuotas namas – bendra siena su kaimynu.
   p.exterior.party = [{ a: [x, y], b: [x, y] }] – linijos (cm), kuriose išorinės sienos yra bendros su kaimynu (visuose aukštuose).
   Bendra siena: be langų ir durų, be fasado apdailos (core/facade.js zones – praleidžiama), 3D – neapdailinta siena ir kaimyno tūris šalia
   (parts3d/b7-fable-b-sublokuotas.js), sąmata – bendros sienos priedas ARCH-24 (KAINOS; jei kodo dar nėra – tik mažesnė fasado apdaila).
   Kuriama plane: pažymėjus išorinę sieną – mygtukas „Bendra siena su kaimynu“. */
(function () {
  'use strict';
  const N = (window.N = window.N || {}), G = () => N.G, t = (s, v) => (N.t ? N.t(s, v) : s);
  const P = (N.Party = {});
  const TOL = 12;
  const lines = (p) => (p && p.exterior && Array.isArray(p.exterior.party) ? p.exterior.party.filter((l) => l && Array.isArray(l.a) && Array.isArray(l.b) && G().dist(l.a, l.b) > 10) : []);
  const onLine = (l, q) => { const pr = G().proj(l.a, l.b, q); return pr.d <= TOL; };
  /** Ar siena w (levelGeom siena) guli ant bendros sienos linijos. */
  P.is = (p, w) => !!w && w.ext !== false && lines(p).some((l) => onLine(l, w.a) && onLine(l, w.b));
  P.has = (p) => lines(p).length > 0;
  /** Bendros sienos visuose aukštuose: [{ li, w, len (m), h (m) }]. */
  P.walls = (p) => {
    const out = [];
    if (!P.has(p)) return out;
    (p.levels || []).forEach((L) => { if (L.idx < 0) return; N.levelGeom(p, L.idx).walls.forEach((w) => { if (w.ext && P.is(p, w)) out.push({ li: L.idx, w, len: G().dist(w.a, w.b) / 100, h: (L.height + (L.slab || 0)) / 100 }); }); });
    return out;
  };
  P.area = (p) => P.walls(p).reduce((s, x) => s + x.len * x.h, 0);
  /** Langai ir durys bendroje sienoje (jų būti negali). */
  P.openings = (p) => {
    if (!P.has(p)) return [];
    const out = [];
    (p.levels || []).forEach((L) => N.levelGeom(p, L.idx).openings.forEach((at) => { if (at.wall && at.wall.ext && P.is(p, at.wall)) out.push(at.o); }));
    return out;
  };
  /** Pažymėti / atžymėti sieną kaip bendrą; pažymint – jos langai ir durys pašalinami. Grąžina { on, removed }. */
  P.toggle = (p, w) => {
    const ex = (p.exterior = p.exterior || {});
    if (P.is(p, w)) { ex.party = lines(p).filter((l) => !(onLine(l, w.a) && onLine(l, w.b))); if (!ex.party.length) delete ex.party; p._rev = (p._rev || 0) + 1; return { on: false, removed: 0 }; }
    ex.party = lines(p).concat([{ a: [Math.round(w.a[0]), Math.round(w.a[1])], b: [Math.round(w.b[0]), Math.round(w.b[1])] }]);
    p._rev = (p._rev || 0) + 1;
    const kill = new Set(P.openings(p)), n = kill.size;
    if (n) { p.openings = p.openings.filter((o) => !kill.has(o)); p._rev++; }
    return { on: true, removed: n };
  };
  /** Kaimyno tūriai: kiekvienai bendros sienos linijai – stačiakampis už sienos (plotis kaip šio namo gylis nuo sienos, ne daugiau 12 m). */
  P.neighbors = (p) => {
    const out = [];
    lines(p).forEach((l) => {
      const ws = P.walls(p).filter((x) => onLine(l, x.w.a) && onLine(l, x.w.b));
      if (!ws.length) return;
      const L = G().dist(l.a, l.b), u = [(l.b[0] - l.a[0]) / L, (l.b[1] - l.a[1]) / L];
      let n = [-u[1], u[0]];
      // n – į lauką (nuo namo): namo kambarių centrų vidurkis yra priešingoje pusėje
      const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts && r.pts.length >= 3 && r.level >= 0);
      let side = 0; rooms.forEach((r) => { const c = G().centroid(r.pts); side += (c[0] - l.a[0]) * n[0] + (c[1] - l.a[1]) * n[1]; });
      if (side > 0) n = [-n[0], -n[1]];
      let s0 = Infinity, s1 = -Infinity, depth = 0, tw = 40;
      ws.forEach((x) => { [x.w.a, x.w.b].forEach((q) => { const s = (q[0] - l.a[0]) * u[0] + (q[1] - l.a[1]) * u[1]; s0 = Math.min(s0, s); s1 = Math.max(s1, s); }); tw = x.w.t || tw; });
      rooms.forEach((r) => r.pts.forEach((q) => { depth = Math.max(depth, -((q[0] - l.a[0]) * n[0] + (q[1] - l.a[1]) * n[1])); }));
      const levels = (p.levels || []).filter((v) => v.idx >= 0), h = levels.reduce((s, v) => s + v.height + (v.slab || 0), 0);
      out.push({ a: [l.a[0] + u[0] * s0, l.a[1] + u[1] * s0], u, n, len: s1 - s0, depth: N.clamp(depth || 800, 500, 1200), off: tw / 2 + 2, h });
    });
    return out;
  };
  /** Sienos skydelio dalis (app.js panelHTML, išorinei sienai). */
  P.wallPanelHTML = (app, w) => {
    if (!w || !w.ext) return '';
    const on = P.is(app.p, w), esc = N.esc || ((s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
    return `<div class="party-ctl"><h3>${esc(t('Sublokuotas namas'))}</h3><label class="f" style="flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="f-party" data-party="1"${on ? ' checked' : ''}> ${esc(t('Bendra siena su kaimynu'))}</label><p class="mu">${esc(on ? t('Ši siena bendra su kaimyno namu: be langų, durų ir fasado apdailos; 3D rodomas kaimyno tūris. Bendros sienos plotas – {a} m².', { a: N.fmtN ? N.fmtN(P.area(app.p), 1) : P.area(app.p).toFixed(1) }) : t('Pažymėkite, jei prie šios sienos glaudžiasi kaimyno namas (sublokuotas ar dvibutis namas).'))}</p></div>`;
  };
  P.setWall = (app, w, on) => {
    if (!app || !w || app.locked) return app && app.locked && app.lockedToast && app.lockedToast();
    if (P.is(app.p, w) === !!on) return;
    const r = P.toggle(app.p, w);
    app.commit();
    if (app.toast) app.toast(r.on ? (r.removed ? t('Siena pažymėta kaip bendra su kaimynu – pašalinta langų ir durų: {n}.', { n: r.removed }) : t('Siena pažymėta kaip bendra su kaimynu.')) : t('Siena vėl paprasta išorinė – su fasado apdaila.'));
  };
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('change', (e) => {
    const el = e.target;
    if (!el || !el.dataset || !el.dataset.party) return;
    const app = N.App, s = app && app.sel;
    if (s && s.kind === 'wall' && s.wall) P.setWall(app, s.wall, el.checked);
  });
  // apsaugos: langas ar durys bendroje sienoje – nepadedami (po commit, su paaiškinimu)
  P.enforce = (p) => { const k = new Set(P.openings(p)); if (!k.size) return 0; p.openings = p.openings.filter((o) => !k.has(o)); p._rev = (p._rev || 0) + 1; return k.size; };
  // sąmata: bendros sienos priedas (garso izoliacija, priešgaisrinė siena) – ARCH-24 pagal kainos lygį, jei kainyne yra
  const hook = () => {
    if (!(N.Core && N.Core.takeoff && N.Core.takeoff.ext)) return false;
    N.Core.takeoff.ext((p, X, add) => {
      if (!P.has(p)) return;
      const a = P.area(p); if (!(a > 0)) return;
      const PB = N.Core.PriceBook, code = ['ARCH-24-O', 'ARCH-24'].find((c) => PB && PB.get && PB.get(c));
      if (!code) return;
      add('shell', code, +a.toFixed(1), { name: t('Sublokuotas namas – bendra siena su kaimynu'), b: X.B('bendros sienos plotas ' + (N.fmtN ? N.fmtN(a, 1) : a.toFixed(1)) + ' m² (ilgis × aukštų aukštis; be fasado apdailos)', [{ k: 'shell' }]) });
    });
    return true;
  };
  if (!hook() && typeof setTimeout !== 'undefined') setTimeout(hook, 0);
})();
