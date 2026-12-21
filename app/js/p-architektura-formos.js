/* Namo konfigūratorius – P „VISKAS NAMUOSE / Architektūra“ (plano ir konstrukcijos pusė).
   Įkeliamas po catalog.js ir core/openings.js; viskas neprivaloma (opt-in) – be naujų laukų projektas ir sąmata nesikeičia.

   1) ARKA – o.arch: true | { rise } (cm) angai be durų (durys type 'opening') ir langui. Viršus – apskritimo lankas:
      pakilimas numatytai min(plotis / 2, aukštis × 0,35) (plotis / 2 – pusapvalė arka), ne daugiau nei aukštis − 30 cm.
      N.Arch.on(o), .rise(o), .curve(o, n) → [[x, y]] (x nuo angos vidurio, y nuo angos apačios), .len(o) – lanko ilgis, cm.
      Plane – brūkšninis lankas virš angos (plan2d.js); 3D – sienos tarpatramio dalis virš lanko (b-build.js archFill);
      sąmata – N.Core.openingLines papildoma (arkos lanko įrengimas / arkinio lango priedas; prielaida – tikslinama).
   2) FORMOS – plano įrankio „Kambarys“ formos (toolOpt.shape): rect | round (apvalus kambarys) | bay (pusapvalis erkeris) |
      oct (aštuonkampis) | cut (nusklembtas kampas). N.ArchShapes.pts(shape, x0, y0, x1, y1, p, li) → daugiakampis cm.
      Apvalių formų viršūnės ant apskritimo, spindulys pataisytas taip, kad daugiakampio plotas = tikslus skritulio plotas.
   3) LIFTAS – N.Lift: namų liftas (FABLE katalogo daiktas „namu-liftas“, N.ITEMS fable-namu-liftas-*) kaip konstrukcija per kelis
      aukštus: it.liftTo = viršutinis aukštas (it.level – apatinė stotelė). Šachta – tas pats x / y kiekviename aukšte, anga perdangose
      (N.Lift.holes(p, li) – grindų angos aukšte li; core/areas.js, b-build.js), 3D – šachta kiekviename aukšte (b2-struct.js nėra:
      parts3d/b-build.js buildLiftShafts), kaina – liftas vieną kartą (daikto eilutė) + šachta (N.Lift.lines). */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const nf = (v, d) => (N.fmtN ? N.fmtN(v, d == null ? 2 : d) : String(+(+v).toFixed(d == null ? 2 : d)));

  /* ---------------- 1) Arka ---------------- */
  const doorStyle = (o) => ((N.DOOR_TYPES || {})[o.type] || {}).style;
  const Arch = (N.Arch = Object.assign(N.Arch || {}, { // bendra vardų erdvė su p-architektura.js (antresolė, lygiai)
    /** Ar anga turi arkinį viršų (tik anga be durų ir langas). */
    on(o) { return !!(o && (o.arch || (o.kind === 'window' && ((N.WIN_STYLES || {})[o.style] || {}).arch)) && (o.kind === 'window' || (o.kind === 'door' && doorStyle(o) === 'opening'))); }, // FABLE-B: lango tipas „Arkinis“ (N.WIN_STYLES.arch)
    rise(o) {
      const w = +o.w || 90, h = +o.h || 210;
      const want = o.arch && typeof o.arch === 'object' && +o.arch.rise > 0 ? +o.arch.rise : Math.min(w / 2, h * 0.35);
      return Math.max(5, Math.min(want, w / 2, h - 30));
    },
    /** Lanko taškai nuo kairės iki dešinės: x – nuo angos vidurio, y – nuo angos apačios (sill), cm. */
    curve(o, n) {
      const w = +o.w || 90, h = +o.h || 210, a = w / 2, r = Arch.rise(o);
      const R = (a * a + r * r) / (2 * r), yc = h - R; // apskritimo centras (y nuo angos apačios)
      const th = Math.asin(Math.min(1, a / R)), k = Math.max(4, n || 16), out = [];
      for (let i = 0; i <= k; i++) { const q = -th + (2 * th * i) / k; out.push([R * Math.sin(q), yc + R * Math.cos(q)]); }
      out[0] = [-a, h - r]; out[k] = [a, h - r];
      return out;
    },
    center(o) { const a = (+o.w || 90) / 2, r = Arch.rise(o), R = (a * a + r * r) / (2 * r); return [0, (+o.h || 210) - R, R]; },
    len(o) { const a = (+o.w || 90) / 2, r = Arch.rise(o), R = (a * a + r * r) / (2 * r); return 2 * R * Math.asin(Math.min(1, a / R)); },
    spring(o) { return (+o.h || 210) - Arch.rise(o); },
  }));

  // sąmata: N.Core.openingLines papildymas (core/openings.js – A gaminių duomenys; čia tik arkos priedas, P geometrija)
  const C = N.Core || {};
  if (C.openingLines && !C.openingLines.__arch) {
    const base = C.openingLines;
    C.openingLines = function (o) {
      const out = base.apply(this, arguments);
      if (!Arch.on(o)) return out;
      const Lm = +(Arch.len(o) / 100).toFixed(2), r = Math.round(Arch.rise(o));
      if (o.kind === 'window') {
        const st = (N.WIN_STYLES || {})[o.style] || (N.WIN_STYLES || {}).single || {}, fr = (N.WIN_FRAMES || {})[o.frame] || (N.WIN_FRAMES || {}).pvc || {};
        const a = +((o.w * o.h) / 1e4 * 0.35).toFixed(2);
        out.push({ stage: 'openings', id: st.price || fr.price || 'LAN-01', qty: a, name: t('Arkinio lango lenkto viršaus priedas (lenktas rėmas, stiklo paketas) – prielaida – tikslinama'),
          f: t('lango plotas {w} × {h} m × 0,35 lenkto rėmo priedas (pakilimas {r} cm; prielaida – tikslinama)', { w: nf(o.w / 100), h: nf(o.h / 100), r }) });
      } else {
        out.push({ stage: 'interior', id: 'LUB-01', qty: Lm, mult: 2, unit: 'm', name: t('Arkos lanko įrengimas: GK lankas, kampuočiai, glaistymas – prielaida – tikslinama'),
          f: t('arkos lanko ilgis {l} m (plotis {w} cm, pakilimas {r} cm); kaina – GK darbai × 2 lenktai daliai (prielaida – tikslinama)', { l: nf(Lm), w: o.w, r }) });
      }
      return out;
    };
    C.openingLines.__arch = true;
    N.openingLines = C.openingLines;
  }

  /** Plano simbolis: brūkšninis lankas (virš pjūvio plokštumos esanti arka) – iš angos vieno krašto į kitą. */
  Arch.planSvg = (a, b, n, w) => {
    const c = [(a[0] + b[0]) / 2 + n[0] * w * 0.7, (a[1] + b[1]) / 2 + n[1] * w * 0.7]; // kvadratinė kreivė: viršūnė ~0,35 pločio nuo sienos
    return `<path class="oa arka" d="M${a[0]} ${a[1]}Q${c[0]} ${c[1]} ${b[0]} ${b[1]}" style="fill:none;stroke-dasharray:6 4"/>`;
  };

  /* ---------------- 2) Formos (apvalus kambarys, pusapvalis erkeris…) ---------------- */
  const SHAPES = {
    rect: 'Stačiakampis',
    round: 'Apvalus kambarys',
    bay: 'Pusapvalis erkeris',
    oct: 'Aštuonkampis',
    cut: 'Nusklembtas kampas',
  };
  /** Segmentų skaičius apskritimui: ~ 35 cm lanko, 16 … 48. */
  const segN = (r, full) => Math.max(full ? 16 : 8, Math.min(full ? 48 : 24, Math.round(((full ? 2 : 1) * Math.PI * r) / 35)));
  /** Taisyklingojo n-kampio „lygaus ploto“ spindulio daugiklis: n/2 · R² · sin(2π/n) = π r² → R = r · √(2π / (n sin(2π/n))). */
  const kEq = (n) => Math.sqrt((2 * Math.PI) / (n * Math.sin((2 * Math.PI) / n)));
  N.ArchShapes = {
    SHAPES,
    segN,
    /** Formos daugiakampis stačiakampyje x0..x1 × y0..y1 (cm). bay – plokščia pusė prie namo (artimiausia namo centrui), lankas į išorę. */
    pts(shape, x0, y0, x1, y1, p, li) {
      const out = this._pts(shape, x0, y0, x1, y1, p, li);
      if (shape && shape !== 'rect') out.shape = shape;
      return out;
    },
    _pts(shape, x0, y0, x1, y1, p, li) {
      const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const R2 = (q) => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10];
      if (shape === 'round') {
        const n = segN(Math.min(w, h) / 2, true), k = kEq(n), out = [];
        for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n; out.push(R2([cx + (w / 2) * k * Math.cos(a), cy + (h / 2) * k * Math.sin(a)])); }
        return out;
      }
      if (shape === 'oct') {
        const c = Math.min(w, h) * 0.2929; // taisyklingas, kai kvadratas
        return [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]].map(R2);
      }
      if (shape === 'cut') {
        const c = Math.min(w, h) * 0.4;
        return [[x0, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1], [x0, y1]].map(R2);
      }
      if (shape === 'bay') {
        // plokščia pusė – ta, kuri arčiausiai esamų aukšto patalpų centro (erkeris išsikiša iš namo)
        let side = 'top';
        const rooms = p ? p.rooms.filter((r) => r.level === li && !(N.isOutdoor && N.isOutdoor(r)) && r.pts.length >= 3) : [];
        if (rooms.length && N.G && N.G.centroid) {
          const cs = rooms.map((r) => N.G.centroid(r.pts)), hc = [cs.reduce((s, q) => s + q[0], 0) / cs.length, cs.reduce((s, q) => s + q[1], 0) / cs.length];
          const dx = hc[0] - cx, dy = hc[1] - cy;
          side = Math.abs(dx) / Math.max(1, w) > Math.abs(dy) / Math.max(1, h) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'bottom' : 'top';
        }
        const along = side === 'top' || side === 'bottom' ? w : h, depth = side === 'top' || side === 'bottom' ? h : w;
        const n = segN(along / 2, false), k = Math.sqrt((Math.PI / 2) / ((n / 2) * Math.sin(Math.PI / n))), out = [];
        // pusės elipsė: ašys along/2 ir depth; ploto pataisa k (pusė n-kampio su n segmentų)
        for (let i = 0; i <= n; i++) {
          const a = (Math.PI * i) / n, u = -Math.cos(a) * (along / 2), v = Math.sin(a) * depth;
          const uu = i === 0 || i === n ? u : u * k, vv = i === 0 || i === n ? 0 : v * k;
          if (side === 'top') out.push([cx + uu, y0 + vv]);
          else if (side === 'bottom') out.push([cx - uu, y1 - vv]);
          else if (side === 'left') out.push([x0 + vv, cy - uu]);
          else out.push([x1 - vv, cy + uu]);
        }
        return out.map(R2);
      }
      return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    },
    /** Tikslus formos plotas, cm² (patikrai). */
    exactArea(shape, w, h) {
      if (shape === 'round') return (Math.PI * w * h) / 4;
      if (shape === 'bay') return (Math.PI * w * h) / 4; // pusė elipsės su pusašimis w/2 ir h → π·(w/2)·h/2
      if (shape === 'oct') { const c = Math.min(w, h) * 0.2929; return w * h - 2 * c * c; }
      if (shape === 'cut') { const c = Math.min(w, h) * 0.4; return w * h - (c * c) / 2; }
      return w * h;
    },
  };

  /* ---------------- 3) Liftas per kelis aukštus ---------------- */
  const isLift = (it) => !!(it && /^fable-namu-liftas-|^namu-liftas/.test(it.cat || ''));
  const Lift = (N.Lift = {
    isLift,
    /** Liftai su šachta (it.liftTo > it.level). */
    list(p) { return (p.items || []).filter((it) => isLift(it) && +it.liftTo > (it.level || 0)); },
    /** Šachtos kontūras (cm): kabina + 10 cm sienelės / tarpai į kiekvieną pusę. */
    foot(it, pad) { const dm = N.itemDims(it), e = pad == null ? 10 : pad; return N.G.itemPts(it, dm.w + 2 * e, dm.d + 2 * e); },
    /** Aukštai, kuriuos aptarnauja liftas: [it.level … it.liftTo] (tik esami). */
    levels(p, it) { const out = []; for (let l = it.level || 0; l <= +it.liftTo; l++) if (N.getLevel(p, l)) out.push(l); return out; },
    /** Grindų / perdangos angos aukšte li (šachta iš žemesnio aukšto eina kiaurai). */
    holes(p, li) { return Lift.list(p).filter((it) => li > (it.level || 0) && li <= +it.liftTo).map((it) => Lift.foot(it)); },
    /** Sąmatos eilutės: šachtos sienos (perimetras × aukštis visiems aukštams) ir perdangos angų apdirbimas. Liftas – daikto eilutė (vieną kartą). */
    lines(p) {
      const out = [];
      Lift.list(p).forEach((it) => {
        const lv = Lift.levels(p, it); if (lv.length < 2) return;
        const pts = Lift.foot(it), per = pts.reduce((s, q, i) => s + N.G.dist(q, pts[(i + 1) % pts.length]), 0) / 100;
        const H = lv.reduce((s, l) => s + (N.getLevel(p, l).height || 280) + (l < lv[lv.length - 1] ? N.getLevel(p, l).slab || 30 : 0), 0) / 100;
        const a = +(per * H).toFixed(2), nH = lv.length - 1;
        out.push({ stage: 'shell', id: 'SIE-06', qty: a, name: t('Lifto šachtos sienos ({n} aukštai) – prielaida – tikslinama', { n: lv.length }), level: it.level || 0,
          basis: t('šachtos perimetras {p} m × aukštis {h} m (aukštai {a}–{b})', { p: nf(per), h: nf(H), a: lv[0], b: lv[lv.length - 1] }), el: [{ k: 'item', id: it.id }] });
        out.push({ stage: 'shell', id: 'SIE-07', qty: +(per * nH).toFixed(2), name: t('Lifto angos perdangose – kraštų sąramos ({n} vnt.) – prielaida – tikslinama', { n: nH }), level: it.level || 0,
          basis: t('angos perimetras {p} m × {n} perdangos', { p: nf(per), n: nH }), el: [{ k: 'item', id: it.id }] });
        out.push({ stage: 'shell', id: 'PAM-04', qty: +(N.G.absArea(pts) / 1e4 * 0.3).toFixed(2), name: t('Lifto duobė (iškasa 30 cm) – prielaida – tikslinama'), level: it.level || 0,
          basis: t('šachtos plotas {a} m² × 0,3 m', { a: nf(N.G.absArea(pts) / 1e4) }), el: [{ k: 'item', id: it.id }] });
      });
      return out;
    },
  });

  // ėjimas: šachta – kliūtis kiekviename aptarnaujamame aukšte (e-view.js N.WALK_OBST)
  N.WALK_OBST = N.WALK_OBST || [];
  N.WALK_OBST.push((p, li) => ({ boxes: Lift.list(p).filter((it) => li >= (it.level || 0) && li <= +it.liftTo).map((it) => {
    const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180;
    return { c: [it.x, it.y], u: [Math.cos(a), Math.sin(a)], hw: dm.w / 2 + 8, hd: dm.d / 2 + 8, id: it.id };
  }) }));

  /* ---------------- Skydelis (pažymėta anga / liftas) ---------------- */
  function panels() {
    if (!N.ItemPanel || panels.done) return; panels.done = true;
    const A = () => N.App;
    N.ItemPanel.register('p-arka', {
      kinds: ['opening'], order: 26, title: '',
      render(s, p) {
        const o = p.openings.find((q) => q.id === s.id);
        if (!o || !(o.kind === 'window' || doorStyle(o) === 'opening')) return '';
        const on = Arch.on(o);
        let h = `<h2>${esc(o.kind === 'window' ? t('Arkinis langas') : t('Arka'))}</h2><div class="chips"><button class="chip${on ? '' : ' on'}" data-arch="0">${esc(t('Stačiakampė'))}</button><button class="chip${on ? ' on' : ''}" data-arch="1">${esc(o.kind === 'window' ? t('Arkinis viršus') : t('Arka (lenktas viršus)'))}</button></div>`;
        if (on) h += `<label class="f">${esc(t('Arkos pakilimas, cm'))}<input id="p-arch-rise" data-arch-rise="1" type="number" min="5" max="${Math.round(o.w / 2)}" step="5" value="${Math.round(Arch.rise(o))}"></label><p class="mu">${esc(t('Lanko ilgis {l} m; pusapvalė arka – pakilimas lygus pusei pločio.', { l: nf(Arch.len(o) / 100) }))}</p>`;
        return h;
      },
      onClick(e, s, p) {
        const b = e.target.closest('[data-arch]'); if (!b) return false;
        const o = p.openings.find((q) => q.id === s.id); if (!o) return false;
        if (b.dataset.arch === '1') o.arch = o.arch || true; else delete o.arch;
        A().commit(); return true;
      },
      onInput(e, s, p) {
        if (!e.target.dataset || !e.target.dataset.archRise) return false;
        const o = p.openings.find((q) => q.id === s.id), v = +e.target.value; if (!o || !(v > 0)) return false;
        o.arch = { rise: Math.min(v, o.w / 2) }; A().commit(); return true;
      },
    });
    N.ItemPanel.register('p-liftas', {
      kinds: ['item'], order: 26, title: '',
      render(s, p) {
        const it = p.items.find((q) => q.id === s.id);
        if (!isLift(it)) return '';
        const top = Math.max(...p.levels.map((l) => l.idx)), on = +it.liftTo > (it.level || 0);
        let h = `<h2>${esc(t('Lifto šachta'))}</h2>`;
        h += `<div class="chips"><button class="chip${on ? '' : ' on'}" data-lift="off">${esc(t('Tik šiame aukšte'))}</button><button class="chip${on && +it.liftTo === top ? ' on' : ''}" data-lift="all"${top > (it.level || 0) ? '' : ' disabled'}>${esc(t('Per visus aukštus'))}</button></div>`;
        if (on) h += `<p class="mu">${esc(t('Liftas aptarnauja aukštus {a}–{b}: šachta toje pačioje vietoje, perdangose – angos. Liftas kainuoja vieną kartą, šachta – atskira eilutė.', { a: N.levelName ? N.levelName(it.level || 0) : it.level, b: N.levelName ? N.levelName(+it.liftTo) : it.liftTo }))}</p>`;
        else if (top > (it.level || 0)) h += `<p class="mu">${esc(t('Pasirinkite „Per visus aukštus“ – šachta ir angos perdangose bus padarytos automatiškai.'))}</p>`;
        return h;
      },
      onClick(e, s, p) {
        const b = e.target.closest('[data-lift]'); if (!b) return false;
        const it = p.items.find((q) => q.id === s.id); if (!it) return false;
        if (b.dataset.lift === 'all') it.liftTo = Math.max(...p.levels.map((l) => l.idx)); else delete it.liftTo;
        A().commit(); return true;
      },
    });
  }
  panels();
  if (!panels.done && typeof window.addEventListener === 'function') window.addEventListener('DOMContentLoaded', panels);
})();
