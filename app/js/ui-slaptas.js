/* E3.3 (P, KELIONE 4): „Slaptas kambarys“ – abiejose versijose (plano įrankis ir kambario skydelis).
   Duomenys: r.secret = true, r.secretKind = 'bookcase' | 'wall' | 'mirror' | 'hatch'.
   Įėjimas: durys su N.DOOR_TYPES['secret-<kind>'] (Apdaila, apdaila-durys.js: style 'hidden', secret: kind, kaina DUR-06 × daugiklis – prielaida);
   grindų liukas – r.hatch = { x, y, w, d } cm (liukas perdangoje virš kambario, kambaryje – kopėčios); kambario vidaus durys pašalinamos.
   2D – N.PlanExt sluoksnis (užbrūkšniuotas kambarys, maskuotės ženklai, liukas); 3D – parts3d/b4-slaptas.js; sąmata – liukas DUR-06 ×
   daugiklis ir kopėčios SLP-01 (kainos dar nėra – „Trūksta kainos“) per N.Core.takeoff.ext; durų eilutės – kaip visų angų (core/openings.js). */
(function () {
  const N = window.N;
  if (!N || !N.G) return;
  const G = N.G;
  const t = (s, v) => (N.t ? N.t(s, v) : s.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  const esc = N.esc || ((s) => String(s));
  const f1 = (v, d = 1) => (N.fmtN ? N.fmtN(v, d) : String(Math.round(v * 10) / 10).replace('.', ','));
  const KINDS = { bookcase: 'Knygų lentyna', wall: 'Sienos plokštė', mirror: 'Veidrodis', hatch: 'Grindų liukas' };
  // Apdailos slaptų durų tipai; jei jų nėra (senas rinkinys) – tik P naudojimui tie patys 4 (kaina – prielaida, DUR-06 × daugiklis)
  const DT = N.DOOR_TYPES || (N.DOOR_TYPES = {});
  [['wall', 'Slaptos durys – sienos plokštė (apdaila kaip siena)', 1.6], ['bookcase', 'Slaptos durys – knygų lentyna', 2.4], ['mirror', 'Slaptos durys – veidrodis', 1.9], ['hatch', 'Slaptas grindų liukas', 1.3]].forEach(([k, nm, m]) => {
    if (!DT['secret-' + k]) DT['secret-' + k] = { name: nm, ext: false, price: 'DUR-06', mult: m, w: k === 'hatch' ? 80 : 90, h: k === 'hatch' ? 80 : 210, style: 'hidden', secret: k, assumed: true, pOnly: true };
  });
  const typeOf = (k) => 'secret-' + (k === 'hatch' ? 'wall' : k);
  const room = (p, id) => p.rooms.find((r) => r.id === id) || null;
  /** Kambario durys (angos jo sienose). */
  /** N1: sienos atkarpa [lo, hi] (cm nuo a), kurią liečia kambario q kraštinės (ištisinė siena gali eiti pro kelis kambarius). */
  const spanOf = (w, q) => {
    const L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], tol = (w.t || 12) / 2 + 3;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < q.pts.length; i++) {
      const A = q.pts[i], B = q.pts[(i + 1) % q.pts.length];
      const off = (P) => Math.abs((P[0] - w.a[0]) * u[1] - (P[1] - w.a[1]) * u[0]), at = (P) => (P[0] - w.a[0]) * u[0] + (P[1] - w.a[1]) * u[1];
      if (off(A) > tol || off(B) > tol) continue;
      lo = Math.min(lo, at(A), at(B)); hi = Math.max(hi, at(A), at(B));
    }
    return [Math.max(0, lo), Math.min(L, hi)];
  };
  /** Kambario q kaimynas ištisinės sienos w vietoje „along“ (vidaus kambarys kitoje pusėje) arba null. */
  const sideRoom = (p, w, q, along) => {
    const ids = (w.rooms || []).filter((id) => id !== q.id);
    for (const id of ids) { const o = room(p, id); if (!o || N.isOutdoor(o)) continue; const sp = spanOf(w, o); if (along >= sp[0] - 1 && along <= sp[1] + 1) return o; }
    return null;
  };
  // N1: kambario durys – tik tos, kurios yra JO sienos atkarpoje (ne bet kur ištisinėje sienoje, kurią jis liečia)
  const doorsOf = (p, r) => N.levelGeom(p, r.level).openings.filter((x) => { if (x.o.kind !== 'door' || !x.wall || !(x.wall.rooms || []).includes(r.id)) return false; const sp = spanOf(x.wall, r); return x.along >= sp[0] - 1 && x.along <= sp[1] + 1; });
  const indoor = (p, id) => { const q = room(p, id); return q && !N.isOutdoor(q); };
  /** Vidinis taškas liukui: centras arba artimas viršūnei taškas kambario viduje. */
  function inner(r) {
    const c = G.centroid(r.pts);
    if (G.inPoly(c, r.pts)) return c;
    for (const v of r.pts) for (const k of [0.3, 0.5]) { const q = [v[0] + (c[0] - v[0]) * k, v[1] + (c[1] - v[1]) * k]; if (G.inPoly(q, r.pts)) return q; }
    return r.pts[0];
  }
  const kindOf = (p, r) => (r && r.secret ? r.secretKind || (r.hatch ? 'hatch' : 'bookcase') : null);

  /** Padaro kambarį slaptu: { ok, msgs, door? }. */
  function apply(p, rid, kind) {
    const r = room(p, rid);
    if (!r || N.isOutdoor(r)) return { ok: false, msgs: [t('Slaptu gali būti tik vidaus kambarys.')] };
    if (!KINDS[kind]) kind = 'bookcase';
    const msgs = [];
    p._rev = (p._rev || 0) + 1; // levelGeom – su ankstesniais pakeitimais (kelios apply prieš commit)
    const was = { secret: r.secret, secretKind: r.secretKind, hatch: r.hatch };
    r.secret = true; r.secretKind = kind;
    const ds = doorsOf(p, r), mine = (x) => x.o.secretOf === r.id, free = (x) => !x.o.secretOf || mine(x); // secretOf – kurio slapto kambario įėjimas
    if (kind === 'hatch') {
      const c = inner(r);
      r.hatch = r.hatch && G.inPoly([r.hatch.x, r.hatch.y], r.pts) ? r.hatch : { x: Math.round(c[0]), y: Math.round(c[1]), w: 80, d: 80 };
      const rm = ds.filter((x) => free(x) && !!sideRoom(p, x.wall, r, x.along));
      if (rm.length) { const ids = new Set(rm.map((x) => x.o.id)); p.openings = p.openings.filter((o) => !ids.has(o.id)); msgs.push(t('pašalintos vidaus durys: {n} – įėjimas per grindų liuką', { n: rm.length })); }
      if (!p.levels.some((l) => l.idx === r.level + 1)) msgs.push(t('virš kambario nėra aukšto – liukas bus lubose'));
      return { ok: true, msgs };
    }
    delete r.hatch;
    const ty = typeOf(kind), dt = DT[ty];
    const other = (x) => sideRoom(p, x.wall, r, x.along); // N1: kaimynas šios durų vietos atkarpoje
    const owned = ds.filter(mine);
    const inn = owned.length ? owned : ds.filter((x) => free(x) && !!other(x) && !other(x).secret); // durys į kitą slaptą kambarį – lieka jo
    /** 2a: kitos (paprastos) šio kambario durys – kitaip uždarius slaptas duris į kambarį įeinama pro jas. Visos tampa slaptomis;
        grąžinama, kokios buvo (vartotojas gali palikti paprastas – „Palikti paprastas“). Durys į kitą slaptą kambarį – to kambario reikalas. */
    const rest = (res) => {
      const ent = new Set([res.door]);
      const rs = doorsOf(p, r).filter((x) => !ent.has(x.o.id) && !(DT[x.o.type] || {}).secret && !(x.o.secretOf && x.o.secretOf !== r.id) && !(other(x) && other(x).secret));
      if (!rs.length) return res;
      res.others = rs.map((x) => ({ id: x.o.id, type: x.o.type, w: x.o.w, h: x.o.h }));
      rs.forEach((x) => { x.o.type = ty; x.o.secretOf = r.id; x.o.w = Math.min(Math.max(x.o.w, 70), 120); x.o.h = dt.h; });
      res.msgs.push(t('kitos kambario durys ({n}) taip pat tapo slaptomis – kitaip į jį būtų įeinama paprastomis durimis', { n: rs.length }));
      return res;
    };
    if (inn.length) {
      inn.forEach((x) => { x.o.type = ty; x.o.secretOf = r.id; x.o.w = Math.min(Math.max(x.o.w, 70), 120); x.o.h = dt.h; });
      return rest({ ok: true, msgs, door: inn[0].o.id });
    }
    // durų nėra – nauja sienoje prie kito vidaus kambario (pirmiausia ne slapto, tada slapto), tik paskui – išorinėje; vieta be kitų angų
    const g = N.levelGeom(p, r.level);
    const own = g.walls.filter((w) => (w.rooms || []).includes(r.id) && w.kind !== 'fence' && G.dist(w.a, w.b) >= 90);
    // N1: siena „vidinė“, jei JOS ATKARPOJE prie slapto kambario kitoje pusėje yra vidaus kambarys (ištisinė siena gali liesti 3+ kambarius)
    const inR = (w) => { const sp = spanOf(w, r); return !!sideRoom(p, w, r, (sp[0] + sp[1]) / 2) || (w.rooms || []).filter((id) => id !== r.id).some((id) => indoor(p, id) && (() => { const o2 = spanOf(w, room(p, id)); return Math.min(sp[1], o2[1]) - Math.max(sp[0], o2[0]) > 60; })()); };
    // kritika 31 L10: slaptas kambarys be jokio kaimyno (vienintelis, atskirtas, visas rūsys) – įėjimas būtų tik iš lauko: neleidžiama
    if (!g.walls.some((w) => (w.rooms || []).includes(r.id) && inR(w))) {
      Object.keys(was).forEach((k) => { if (was[k] === undefined) delete r[k]; else r[k] = was[k]; });
      return { ok: false, msgs: [t('Slaptam kambariui reikia bent vieno paprasto kambario šalia – per jį bus slaptas įėjimas. „{n}“ su kitais kambariais bendros sienos neturi.', { n: r.name || '' })] };
    }
    const rank = (w) => (inR(w) ? (w.rooms.every((id) => id === r.id || !room(p, id).secret) ? 0 : 1) : 2);
    const W0 = Math.min(dt.w, 90);
    /** Laisva vieta sienoje (cm nuo a) plotiui ow – arčiausiai vidurio, ne ant kitų angų (±10 cm). */
    const span = spanOf;
    const spot = (w, ow) => {
      const L = G.dist(w.a, w.b), busy = g.openings.filter((x) => x.wall === w).map((x) => [x.along - x.o.w / 2 - 10, x.along + x.o.w / 2 + 10]);
      // N1: vieta – tik ten, kur siena liečia IR slaptą kambarį, IR kitą (vidaus) kambarį; išorinėje – kur liečia slaptą
      let [lo, hi] = span(w, r);
      if (inR(w)) { // atkarpa, kur liečia ir slaptą, ir bent vieną kitą vidaus kambarį (imamas ilgiausias bendras ruožas)
        let bl = null;
        for (const id of (w.rooms || []).filter((x) => x !== r.id)) { const q = room(p, id); if (!q || N.isOutdoor(q)) continue; const o2 = span(w, q), a2 = Math.max(lo, o2[0]), b2 = Math.min(hi, o2[1]); if (b2 - a2 > (bl ? bl[1] - bl[0] : 0)) bl = [a2, b2]; }
        if (bl) { lo = bl[0]; hi = bl[1]; }
      }
      if (!(hi - lo >= ow + 30)) return null;
      for (let d = 0; d <= L / 2; d += 10) for (const s of [(lo + hi) / 2 - d, (lo + hi) / 2 + d]) {
        if (s - ow / 2 < lo + 15 || s + ow / 2 > hi - 15) continue;
        if (!busy.some(([a, b]) => s + ow / 2 > a && s - ow / 2 < b)) return s;
      }
      return null;
    };
    const cand = own.map((w) => ({ w, rk: rank(w), s: spot(w, W0) })).filter((c) => c.s != null).sort((a, b) => a.rk - b.rk || G.dist(b.w.a, b.w.b) - G.dist(a.w.a, a.w.b))[0];
    if (!cand) return { ok: true, msgs: msgs.concat(t('durims nerasta laisvos vietos sienoje (≥ 0,9 m)')) };
    if (cand.rk === 2) msgs.push(t('kambarys neturi bendros sienos su kitu – slaptas įėjimas iš lauko'));
    const wl = cand.w, L = G.dist(wl.a, wl.b), m = [wl.a[0] + ((wl.b[0] - wl.a[0]) * cand.s) / L, wl.a[1] + ((wl.b[1] - wl.a[1]) * cand.s) / L];
    const o = { id: N.uid('o'), level: r.level, kind: 'door', type: ty, secretOf: r.id, x: Math.round(m[0]), y: Math.round(m[1]), w: W0, h: dt.h, sill: 0, hinge: 'l', flip: false, color: '#f5f5f2', handle: 'minimal' };
    p.openings.push(o);
    msgs.push(t('sukurtos slaptos durys'));
    return rest({ ok: true, msgs, door: o.id });
  }
  /** Kambarys nebe slaptas: slaptos durys → paprastos vidaus durys, liukas pašalinamas. */
  function clear(p, rid) {
    const r = room(p, rid);
    if (!r) return;
    doorsOf(p, r).forEach((x) => { if (x.o.secretOf === r.id || (!x.o.secretOf && (DT[x.o.type] || {}).secret)) { x.o.type = 'int-flat'; delete x.o.secretOf; } });
    delete r.secret; delete r.secretKind; delete r.hatch;
  }

  /* ---------- sąmata: liukas ir kopėčios (core/takeoff.js ext) ---------- */
  function takeoffLines(p, X, add) {
    p.rooms.forEach((r) => {
      if (!r.secret || !r.hatch) return;
      const dt = DT['secret-hatch'] || {}, el = [{ k: 'room', id: r.id }];
      add('interior', dt.price || 'DUR-06', 1, { mult: dt.mult || 1, name: t('Slaptas grindų liukas') + ` ${r.hatch.w || 80}×${r.hatch.d || 80}` + (dt.assumed ? ' (' + t('kaina – prielaida, tikslinama') + ')' : ''), unit: 'vnt', level: r.level, b: { f: '1 liukas perdangoje virš slapto kambario', el } });
      add('interior', 'SLP-01', 1, { name: t('Kopėčios į slaptą kambarį (sulankstomos)'), unit: 'vnt', level: r.level, b: { f: '1 kopėčios po liuku', el } });
    });
  }
  if (N.Core && N.Core.takeoff && N.Core.takeoff.ext) N.Core.takeoff.ext(takeoffLines);

  /* ---------- kritikas 4 (7): sąsajos žymos – kambario name projekte nekeičiamas (sąmata, ataskaitos) ---------- */
  const HOW = {
    bookcase: 'Įėjimas – už knygų lentynos kambaryje {e}: lentyna atsidaro kaip durys.',
    wall: 'Įėjimas – sienos plokštė kambaryje {e}: durys be staktos ir rankenos, apdailintos kaip siena.',
    mirror: 'Įėjimas – didelis veidrodis kambaryje {e}: veidrodis atsidaro kaip durys.',
    hatch: 'Įėjimas – grindų liukas iš viršaus ({e}), žemyn – sulankstomos kopėčios.',
  };
  const linkCache = new WeakMap();
  /** Slaptų kambarių ryšiai: { entry: Map(įėjimo kambario id → [slapto kambario id]), via: Map(slapto id → [įėjimo kambario id]) }. */
  function links(p) {
    const c = linkCache.get(p);
    if (c && c.rev === (p._rev || 0)) return c;
    const entry = new Map(), via = new Map();
    const add = (eid, sid) => { if (!eid || eid === sid) return; if (!entry.has(eid)) entry.set(eid, []); if (!entry.get(eid).includes(sid)) entry.get(eid).push(sid); if (!via.has(sid)) via.set(sid, []); if (!via.get(sid).includes(eid)) via.get(sid).push(eid); };
    const sec = p.rooms.filter((r) => r.secret);
    if (sec.length) {
      const lvls = new Set(sec.map((r) => r.level));
      lvls.forEach((li) => N.levelGeom(p, li).openings.forEach((x) => {
        const dt = DT[x.o.type] || {};
        if (x.o.kind !== 'door' || !dt.secret || !x.wall) return;
        const rs = (x.wall.rooms || []).map((id) => room(p, id)).filter((r) => r && !N.isOutdoor(r));
        const sr = (x.o.secretOf && room(p, x.o.secretOf)) || rs.find((r) => r.secret);
        if (!sr) return;
        // kritikas 31: tik kambarys KITOJE durų pusėje (ištisinė siena liečia daug kambarių – anksčiau žymėti visi)
        const other = sideRoom(p, x.wall, sr, x.along);
        if (other && other.id !== sr.id && !other.secret) add(other.id, sr.id);
      }));
      sec.filter((r) => r.hatch).forEach((r) => { const up = p.rooms.find((q) => q.level === r.level + 1 && !N.isOutdoor(q) && q.pts && q.pts.length >= 3 && G.inPoly([r.hatch.x, r.hatch.y], q.pts)); if (up) add(up.id, r.id); });
    }
    const out = { rev: p._rev || 0, entry, via };
    linkCache.set(p, out);
    return out;
  }
  /** Žyma sąsajai: 'slaptas kambarys' | 'slaptas įėjimas' | ''. */
  function tag(p, r) {
    if (!p || !r) return '';
    if (r.secret) return t('slaptas kambarys');
    return links(p).entry.has(r.id) ? t('slaptas įėjimas') : '';
  }
  /** Kambario pavadinimas sąsajoje: „Svetainė (slaptas įėjimas)“, „Sandėlis (slaptas kambarys)“. */
  function label(r, p) {
    p = p || (N.App && N.App.p);
    const nm = (r && r.name) || ((N.ROOM_TYPES[r && r.type] || {}).name) || t('Kambarys');
    const tg = tag(p, r);
    return tg && !new RegExp(tg, 'i').test(nm) ? `${nm} (${tg})` : nm;
  }
  /** Kaip patekti į slaptą kambarį (vienas sakinys skydeliui). */
  function how(p, r) {
    const k = kindOf(p, r), ids = links(p).via.get(r.id) || [];
    const e = ids.map((id) => room(p, id)).filter(Boolean).map((q) => '„' + (q.name || '') + '“').join(', ');
    return t(HOW[k] || HOW.bookcase, { e: e || (k === 'hatch' ? t('aukštu aukščiau') : t('šalia')) });
  }
  N.roomLabel = label;

  const API = (N.Slaptas = { KINDS, typeOf, apply, clear, kindOf, doorsOf, takeoffLines, links, tag, label, how });

  /* ================= Sąsaja ================= */
  const A = N.App;
  if (!A || !N.PlanExt || !N.PlanExt.tool) return;
  const opt = (API.opt = { kind: 'bookcase' });
  const P = (v) => v.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');

  /** 2D: slapti kambariai, maskuotės ženklai, liukai. */
  N.PlanExt.layer('slaptas', (plan, p, li, s) => {
    const px = (v) => (v / s).toFixed(2);
    let o = '';
    const sec = p.rooms.filter((r) => r.secret && r.pts && r.pts.length >= 3);
    if (!sec.length && !p.openings.some((q) => (DT[q.type] || {}).secret)) return '';
    o += `<defs><pattern id="slp-hatch" patternUnits="userSpaceOnUse" width="30" height="30" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="30" stroke="#6b4fa0" stroke-width="2.5" stroke-opacity="0.35"/></pattern></defs>`;
    sec.filter((r) => r.level === li).forEach((r) => {
      const c = inner(r), k = kindOf(p, r);
      o += `<g class="slp-room" data-id="${esc(r.id)}" style="pointer-events:none"><polygon points="${P(r.pts)}" fill="url(#slp-hatch)" stroke="#6b4fa0" stroke-width="${px(1.5)}" stroke-dasharray="${px(7)} ${px(4)}"/>`;
      o += `<text x="${c[0].toFixed(1)}" y="${(c[1] + 34 / s).toFixed(1)}" font-size="${px(11)}" text-anchor="middle" fill="#4b3577" stroke="#fff" stroke-width="${px(3)}" paint-order="stroke">${esc(t('slaptas') + ' · ' + t(KINDS[k]).toLowerCase())}</text></g>`;
    });
    // kritikas 4 (7): kambarys, per kurį patenkama į slaptą – žyma „(slaptas įėjimas)“ po pavadinimu (name projekte nekeičiamas)
    const L = links(p);
    p.rooms.filter((r) => r.level === li && L.entry.has(r.id) && r.pts && r.pts.length >= 3).forEach((r) => {
      const c = N.labelPoint ? N.labelPoint(r.pts) : inner(r);
      o += `<text class="slp-entry" data-id="${esc(r.id)}" x="${c[0].toFixed(1)}" y="${(c[1] + 34 / s).toFixed(1)}" font-size="${px(11)}" text-anchor="middle" fill="#4b3577" stroke="#fff" stroke-width="${px(3)}" paint-order="stroke" style="pointer-events:none">(${esc(t('slaptas įėjimas'))})</text>`;
    });
    // liukai: kambario aukšte – kopėčios, aukštu aukščiau – dangtis
    sec.filter((r) => r.hatch && (r.level === li || r.level + 1 === li)).forEach((r) => {
      const H = r.hatch, w = H.w || 80, d = H.d || 80, x0 = H.x - w / 2, y0 = H.y - d / 2, own = r.level === li;
      o += `<g class="slp-hatch" data-id="${esc(r.id)}" style="pointer-events:none"><rect x="${x0}" y="${y0}" width="${w}" height="${d}" fill="${own ? 'none' : '#e9e3d6'}" stroke="#4b3577" stroke-width="${px(1.6)}"${own ? ` stroke-dasharray="${px(5)} ${px(3)}"` : ''}/>`;
      if (own) for (let k = 1; k < 5; k++) o += `<line x1="${x0 + w * 0.25}" y1="${y0 + (d * k) / 5}" x2="${x0 + w * 0.75}" y2="${y0 + (d * k) / 5}" stroke="#4b3577" stroke-width="${px(1)}"/>`;
      else o += `<line x1="${x0}" y1="${y0}" x2="${x0 + w}" y2="${y0 + d}" stroke="#4b3577" stroke-width="${px(0.8)}"/><line x1="${x0 + w}" y1="${y0}" x2="${x0}" y2="${y0 + d}" stroke="#4b3577" stroke-width="${px(0.8)}"/>`;
      o += `<text x="${H.x}" y="${(y0 - 6 / s).toFixed(1)}" font-size="${px(10)}" text-anchor="middle" fill="#4b3577">${esc(own ? t('kopėčios į liuką') : t('liukas'))}</text></g>`;
    });
    // maskuotės ženklai ant durų
    N.levelGeom(p, li).openings.forEach((x) => {
      const dt = DT[x.o.type] || {};
      if (x.o.kind !== 'door' || !dt.secret || !x.wall) return;
      const { u, n, c, t: wt } = N.openingFrame(x), ow = x.o.w;
      const off = wt / 2 + 15, rp = p.rooms.find((r) => r.level === li && G.inPoly([c[0] + n[0] * off, c[1] + n[1] * off], r.pts));
      const sg = rp && rp.secret ? -1 : 1; // viešoji pusė
      const P2 = (s0, h0) => [c[0] + u[0] * s0 + n[0] * h0 * sg, c[1] + u[1] * s0 + n[1] * h0 * sg];
      // kritika 31 N9: ženklas (lentyna, veidrodis) – tų durų dalis: spustelėjus pažymimos durys (data-k="o"), ne kambarys po ženklu
      let g = `<g class="slp-door" data-k="o" data-id="${esc(x.o.id)}" data-secret="${dt.secret}" style="cursor:pointer"><title>${esc(t(dt.name || ''))}</title>`;
      if (dt.secret === 'bookcase') {
        g += `<polygon points="${P([P2(-ow / 2, wt / 2), P2(ow / 2, wt / 2), P2(ow / 2, wt / 2 + 32), P2(-ow / 2, wt / 2 + 32)])}" fill="#b08d63" stroke="#5b4026" stroke-width="${px(1.2)}"/>`;
        for (let k = -ow / 2 + 8; k < ow / 2 - 4; k += 8) { const a = P2(k, wt / 2 + 4), b = P2(k, wt / 2 + 28); g += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#5b4026" stroke-width="${px(0.8)}"/>`; }
      } else if (dt.secret === 'mirror') {
        const a = P2(-ow / 2 + 5, wt / 2 + 3), b = P2(ow / 2 - 5, wt / 2 + 3);
        g += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#5aa0c8" stroke-width="${px(4)}"/>`;
        for (const k of [-0.2, 0.15]) { const q1 = P2(ow * k, wt / 2 + 6), q2 = P2(ow * k + 10, wt / 2 + 14); g += `<line x1="${q1[0].toFixed(1)}" y1="${q1[1].toFixed(1)}" x2="${q2[0].toFixed(1)}" y2="${q2[1].toFixed(1)}" stroke="#5aa0c8" stroke-width="${px(1)}"/>`; }
      } else {
        for (const h0 of [wt / 2, -wt / 2]) { const a = P2(-ow / 2, h0), b = P2(ow / 2, h0); g += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#6b4fa0" stroke-width="${px(1.6)}" stroke-dasharray="${px(4)} ${px(3)}"/>`; }
      }
      o += g + '</g>';
    });
    return o;
  });

  const IC = '<path d="M5 3h14v18H5z"/><path d="M5 8h14M5 13h14M5 18h14"/><path d="M8 3v5M11 8v5M15 13v5" />';
  N.PlanExt.tool('secret', {
    name: t('Slaptas kambarys'), ic: IC, after: 'wall',
    panel(app) {
      const p = app.p, list = p.rooms.filter((r) => r.secret);
      return `<div><h2>${esc(t('Įrankis'))}</h2><h3>${esc(t('Slaptas kambarys'))}</h3><p class="mu">${esc(t('Pasirinkite maskuotę ir spustelėkite kambarį plane: jis taps slaptu, o jo įėjimas – užmaskuotas. Jei durų nėra, jos sukuriamos sienoje prie kito kambario.'))}</p></div>` +
        `<div><h2>${esc(t('Maskuotė'))}</h2><div class="chips">${Object.keys(KINDS).map((k) => `<button class="chip${opt.kind === k ? ' on' : ''}" data-sk="${k}">${esc(t(KINDS[k]))}</button>`).join('')}</div></div>` +
        (list.length ? `<div><h2>${esc(t('Slapti kambariai'))}</h2><div class="list">${list.map((r) => `<button data-sr="${esc(r.id)}"><b style="font-weight:500">${esc(r.name || '')}</b><span>${esc(N.levelName ? N.levelName(r.level) : '')} · ${esc(t(KINDS[kindOf(p, r)]))}</span></button>`).join('')}</div></div>` : '') +
        `<div class="row"><button class="btn" data-act="tool-select">${esc(t('Baigti (Esc)'))}</button></div>`;
    },
    down(plan, w) {
      const app = plan.app, p = app.p;
      if (app.locked) return app.lockedToast();
      const r = p.rooms.filter((q) => q.level === plan.li && !N.isOutdoor(q) && q.pts.length >= 3 && G.inPoly(w, q.pts)).sort((a, b) => G.absArea(a.pts) - G.absArea(b.pts))[0];
      if (!r) { app.toast(t('Spustelėkite kambario vidų – jis taps slaptu.')); return; }
      const res = apply(p, r.id, opt.kind);
      if (!res.ok) { app.toast(res.msgs.join(' ')); return; }
      app.commit();
      app.setTool('select');
      app.select({ kind: 'room', id: r.id });
      app.toast(t('„{n}“ – slaptas kambarys ({k})', { n: r.name || '', k: t(KINDS[opt.kind]).toLowerCase() }) + (res.msgs.length ? ': ' + res.msgs.join('; ') : '') + '.');
    },
  });

  const wrap = (obj, name, fn) => { const o = obj[name]; if (typeof o !== 'function') return; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  wrap(A, 'panelClick', function (orig, e) {
    if (this.plan.tool === 'secret' && e && e.target && e.target.closest) {
      const b = e.target.closest('[data-sk]'), s = e.target.closest('[data-sr]');
      if (b) { opt.kind = b.dataset.sk; this.renderPanel(); return; }
      if (s) { const r = room(this.p, s.dataset.sr); this.setTool('select'); if (r) { if (r.level !== this.level) this.setLevel(r.level); this.select({ kind: 'room', id: r.id }); } return; }
    }
    return orig.call(this, e);
  });

  /* ---------- kambario ir durų skydelio dalis (N.ItemPanel) ---------- */
  if (!N.ItemPanel) return;
  const parseM = (v) => { const x = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(x) ? x : null; };
  const chips = (cur, list) => `<div class="chips">${list.map((k) => `<button class="chip${cur === k ? ' on' : ''}" data-sk="${k}">${esc(t(KINDS[k]))}</button>`).join('')}</div>`;
  const estOf = (D, f) => ((D && D.cost && D.cost.lines) || []).filter(f).map((l) => `<div class="slp-line" data-code="${esc(l.id)}" style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;padding:2px 0"><span>${esc(l.name)}</span><b>${l.src === 'missing' ? `<span class="slp-miss" style="color:#a5281b">${esc(t('Trūksta kainos'))}</span>` : esc(N.fmtE ? N.fmtE(l.t) : Math.round(l.t) + ' €')}</b></div>`).join('');
  N.ItemPanel.register('p-slaptas', {
    kinds: ['room', 'opening'], order: 30, title: '',
    render(s, p, D) {
      if (s.kind === 'opening') {
        const o = p.openings.find((q) => q.id === s.id), dt = o && DT[o.type];
        if (!dt || !dt.secret) return '';
        return `<h2>${esc(t('Slapto kambario įėjimas'))}</h2><p class="mu">${esc(t(dt.name))}</p>` + chips(dt.secret, ['bookcase', 'wall', 'mirror']);
      }
      const r = room(p, s.id);
      if (!r || N.isOutdoor(r)) return '';
      if (!r.secret) {
        // kritikas 4 (7): iš šio kambario – įėjimas į slaptą kambarį
        const to = (links(p).entry.get(r.id) || []).map((id) => room(p, id)).filter(Boolean);
        const ent = to.length ? `<div class="slp-entryinfo"><h2>${esc(label(r, p))}</h2><p class="mu">${esc(t('Iš šio kambario – slaptas įėjimas į {n}.', { n: to.map((q) => '„' + (q.name || '') + '“ (' + t(KINDS[kindOf(p, q)]).toLowerCase() + ')').join(', ') }))}</p></div>` : '';
        return ent + `<div class="row"><button class="btn" data-k="on">${esc(t('Padaryti slaptu kambariu'))}</button></div>`;
      }
      const k = kindOf(p, r);
      let h = `<h2>${esc(t('Slaptas kambarys'))}</h2><p class="slp-how">${esc(how(p, r))}</p><p class="mu">${esc(t('Maskuotė – kaip įeinama:'))}</p>` + chips(k, Object.keys(KINDS));
      if (r.hatch) {
        h += `<label class="f">${esc(t('Liuko centras X, m'))}<input data-f="hx" id="slp-hx" type="text" inputmode="decimal" value="${f1(r.hatch.x / 100, 2)}"></label><label class="f">${esc(t('Liuko centras Y, m'))}<input data-f="hy" id="slp-hy" type="text" inputmode="decimal" value="${f1(r.hatch.y / 100, 2)}"></label><label class="f">${esc(t('Liuko dydis, m'))}<input data-f="hw" id="slp-hw" type="text" inputmode="decimal" value="${f1((r.hatch.w || 80) / 100, 2)}"></label>`;
        h += estOf(D, (l) => l.b && (l.b.el || []).some((e) => e.k === 'room' && e.id === r.id) && (l.id === 'SLP-01' || /liuk/i.test(l.name || '')));
      } else {
        const ids = new Set(API.doorsOf(p, r).filter((x) => (DT[x.o.type] || {}).secret).map((x) => x.o.id));
        h += estOf(D, (l) => l.b && (l.b.el || []).some((e) => e.k === 'opening' && ids.has(e.id)));
      }
      return h + `<div class="row"><button class="btn" data-k="off">${esc(t('Nebe slaptas'))}</button></div>`;
    },
    onClick(e, s, p) {
      const b = e.target.closest('[data-sk],[data-k]');
      if (!b) return false;
      if (s.kind === 'opening') {
        const o = p.openings.find((q) => q.id === s.id);
        if (!o || !b.dataset.sk) return false;
        o.type = typeOf(b.dataset.sk); A.commit(); return true;
      }
      const r = room(p, s.id);
      if (!r) return false;
      if (b.dataset.k === 'off') { clear(p, r.id); A.commit(); return true; }
      const k = b.dataset.sk || (b.dataset.k === 'on' ? opt.kind : null);
      if (!k) return false;
      const res = apply(p, r.id, k);
      A.commit();
      if (res.others && res.others.length) { // 2a: įspėjimas su pasirinkimu – palikti kitas duris paprastas (tada į kambarį įeinama ir be slapto įėjimo)
        A.toast(res.msgs.join('; ') + '.', t('Palikti paprastas'), () => {
          res.others.forEach((q) => { const o = A.p.openings.find((x) => x.id === q.id); if (o) { o.type = q.type; o.w = q.w; o.h = q.h; delete o.secretOf; } });
          A.commit(); A.toast(t('Kitos durys paliktos paprastos – į kambarį galima įeiti ir ne pro slaptą įėjimą.'));
        });
      } else if (res.msgs.length) A.toast(res.msgs.join('; ') + '.');
      return true;
    },
    onInput(e, s, p) {
      const r = s.kind === 'room' && room(p, s.id), f = e.target && e.target.dataset.f;
      if (!r || !r.hatch || !f) return false;
      const v = parseM(e.target.value);
      if (v == null) { A.toast(t('Netinkama reikšmė.')); A.renderPanel(); return true; }
      if (f === 'hw') { if (v < 0.5 || v > 1.5) { A.toast(t('Liuko dydis – nuo 0,5 iki 1,5 m.')); A.renderPanel(); return true; } r.hatch.w = r.hatch.d = Math.round(v * 100); }
      else {
        const q = f === 'hx' ? [Math.round(v * 100), r.hatch.y] : [r.hatch.x, Math.round(v * 100)];
        if (!G.inPoly(q, r.pts)) { A.toast(t('Liukas turi būti kambario viduje.')); A.renderPanel(); return true; }
        r.hatch.x = q[0]; r.hatch.y = q[1];
      }
      A.commit();
      return true;
    },
  });
})();
