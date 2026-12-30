/* N.Isore.roofs – stogo formos (X / Išorė). Formų duomenys: data/isore/stogai-formos.json (→ isore-data.js, N.ISORE_DATA.stogaiFormos).
   Forma = esamo geometrijos variklio (roofgeo.js) nustatymų rinkinys: tipas, nuolydis, iškyša, galų / šonų kraštų režimai (slope | gable | half).
   Nuolydžių ribos ima iš N.RoofGeo.pitchRange (nedubliuojamos). Funkcijos neturi UI – jas kviečia daikto skydelis (dukart paspaudus) ir išorės skydelis:
     N.Isore.roofs.forms()                 → formų sąrašas
     N.Isore.roofs.planShape(p)            → { shape: 'rect'|'L'|'TU'|'other', n } pagrindinio stogo plano forma
     N.Isore.roofs.suitable(p, formId, roofId) → { ok, why } (plano forma, dalinio stogo tipai)
     N.Isore.roofs.currentForm(p, roofId)  → formos id, atitinkantis dabartinį stogą (arba null)
     N.Isore.roofs.placeDormers(p, formId) → kukulių dėjimas (ir kviečiamas iš applyForm); removeIsoDormers(p) – pašalina tik šios logikos dėtas kukules
     N.Isore.roofs.applyForm(p, formId, opts) → { ok, why, changes } – keičia p (stogo tipas, nuolydis, iškyša, kraštai, danga); kviesti p._rev++ / N.App.commit() po to.
   Kraunamas po roofgeo.js ir isore-data.js. */
(function () {
  const N = (window.N = window.N || {});
  const I = (N.Isore = N.Isore || {});
  const DATA = () => (N.ISORE_DATA && N.ISORE_DATA.stogaiFormos) || { formos: [] };
  const forms = () => DATA().formos;
  const form = (id) => forms().find((f) => f.id === id) || null;
  const RG = () => N.RoofGeo;
  const PART_OK = { flat: 1, shed: 1, gable: 1, hip: 1, barn: 1, mansard: 1, pyramid: 1, cone: 1 }; // atskiro stogo tipai (roofgeo.js PART_TYPES)

  function planShape(p) {
    const polys = RG().mainPolys ? RG().mainPolys(p) : [];
    if (!polys.length) return { shape: 'other', n: 0 };
    const out = RG().unionOutline ? RG().unionOutline(polys) : null;
    const loops = out && out.length ? (Array.isArray(out[0][0]) ? out : [out]) : polys;
    const loop = loops.slice().sort((a, b) => b.length - a.length)[0];
    // sujungiame kolinearinius taškus
    const P = loop.map((q) => [q[0], q[1]]);
    let n = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length];
      if (Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-3 * (1 + Math.hypot(b[0] - a[0], b[1] - a[1]))) n++;
    }
    return { shape: n === 4 ? 'rect' : n === 6 ? 'L' : n === 8 ? 'TU' : 'other', n, loops: loops.length };
  }
  const planOk = (f, shape) => (f.plan || []).includes('any') || (f.plan || []).some((x) => x === shape || (shape === 'TU' && (x === 'T' || x === 'U')));

  function suitable(p, formId, roofId) {
    const f = form(formId);
    if (!f) return { ok: false, why: 'nežinoma forma' };
    const id = roofId || 'main';
    if (id !== 'main' && !PART_OK[f.engine.type]) return { ok: false, why: 'atskiram stogui (priestatas, garažas) tinka tik plokščias, vienšlaitis, dvišlaitis ir keturšlaitis' };
    if (id === 'main') {
      const sh = planShape(p);
      if (!planOk(f, sh.shape)) return { ok: false, why: 'forma netinka šiam planui (' + sh.shape + '): ' + (f.plan || []).join(', ') };
    }
    return { ok: true, why: '' };
  }

  /** Dabartinį stogą atitinkanti forma pagal tipą ir kraštų režimus (pirma tinkanti). */
  function currentForm(p, roofId) {
    const id = roofId || 'main', R = RG().roofObj(p, id);
    if (!R) return null;
    const type = id === 'main' ? (p.roof || {}).type : R.type;
    const cand = forms().filter((f) => f.engine.type === type);
    if (!cand.length) return null;
    const half = (R.edges || []).some((e) => e.mode === 'half');
    return (cand.find((f) => (f.ends && f.ends.mode === 'half') === half && !f.dormers && !/SKERSINIS|KOMBINUOTAS/.test(f.id)) || cand[0]).id;
  }


  /** Kukulių (frontonėlių) išdėstymas: didžiausias į pietus (y žemyn → +y) nukreiptas šlaitas, k vienodais tarpais išilgai karnizo ~40 % šlaito aukščio.
      Prielaida (tikslinama): kukulė – N.ROOF_WIN preset (numatytasis dormer-gable); pažymimos iso:true, kad pakeitus formą būtų pašalintos. */
  function removeIsoDormers(p) {
    if (p.roof && Array.isArray(p.roof.windows)) p.roof.windows = p.roof.windows.filter((w) => !w.iso);
  }
  function placeDormers(p, formId, opts) {
    opts = opts || {};
    const f = form(formId);
    const spec = (f && f.dormers) || null;
    if (!spec) return { ok: false, why: 'forma be kukulių', n: 0 };
    const preset = opts.preset || spec.preset || 'dormer-gable', def = (N.ROOF_WIN || {})[preset];
    if (!def) return { ok: false, why: 'nežinomas stogo lango tipas ' + preset, n: 0 };
    const m = RG().model(p), r = (m.roofs || []).find((x) => x.id === 'main');
    if (!r || !r.faces || !r.faces.length) return { ok: false, why: 'stogas be šlaitų (ne šlaitinis arba senasis tipas)', n: 0 };
    removeIsoDormers(p);
    const G = N.G;
    // tinkami šlaitai: pakankamai statūs (fitDormer: tg ≥ 0,27)
    const cand = r.faces.filter((fc) => fc.pl && Math.hypot(fc.pl.a, fc.pl.b) >= 0.27 && fc.pts && fc.pts.length >= 3);
    if (!cand.length) return { ok: false, why: 'šlaitai per lėkšti kukulėms (nuolydis < 15°)', n: 0 };
    const area = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const q = P[i], w = P[(i + 1) % P.length]; a += q[0] * w[1] - w[0] * q[1]; } return Math.abs(a) / 2; };
    const score = (fc) => { const g = Math.hypot(fc.pl.a, fc.pl.b), dy = -fc.pl.b / g; return area(fc.pts) * (dy > 0.5 ? 1.6 : 1); }; // žemyn (nuo kraigo) į +y = pietai
    cand.sort((a, b) => score(b) - score(a));
    const fc = cand[0], P2 = fc.pts.map((q) => [q[0], q[1]]);
    const g = Math.hypot(fc.pl.a, fc.pl.b), gx = fc.pl.a / g, gy = fc.pl.b / g, ux = -gy, uy = gx; // g – į viršų, u – išilgai karnizo
    const proj = (q, ax, ay) => q[0] * ax + q[1] * ay;
    const u0 = Math.min(...P2.map((q) => proj(q, ux, uy))), u1 = Math.max(...P2.map((q) => proj(q, ux, uy)));
    const g0 = Math.min(...P2.map((q) => proj(q, gx, gy))), g1 = Math.max(...P2.map((q) => proj(q, gx, gy)));
    const L = u1 - u0, n = Math.max(1, Math.min((spec.perSide || 1) * 3, Math.floor((L - 100) / (def.w + 150))));
    const wins = [];
    for (let i = 0; i < n; i++) {
      const uu = u0 + ((i + 0.5) / n) * L, gg = g0 + 0.4 * (g1 - g0);
      const x = Math.round(ux * uu + gx * gg), y = Math.round(uy * uu + gy * gg);
      if (G.inPoly([x, y], P2)) wins.push({ id: N.uid('w'), x, y, preset, kind: def.kind, w: def.w, iso: true });
    }
    if (!wins.length) return { ok: false, why: 'nepavyko rasti vietos kukulėms', n: 0 };
    p.roof.windows = (Array.isArray(p.roof.windows) ? p.roof.windows : []).concat(wins);
    return { ok: true, why: '', n: wins.length, windows: wins };
  }

  /** Numatyta terasos aikštelė plokščiam stogui: share – dalis plokštės ploto, corner – ne|nv|se|sv (rytų/pietų... plano kampas: y didėja į pietus). */
  function defaultDeck(p, id, spec) {
    if (p._rev != null) p._rev++;
    const m = RG().model(p), r = m.roofs.find((q) => q.id === id);
    if (!r || !r.flat || !r.slabs || !r.slabs.length) return null;
    const sl = r.slabs.slice().sort((a, b) => (b.rect[2] - b.rect[0]) * (b.rect[3] - b.rect[1]) - (a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1]))[0];
    const [x0, y0, x1, y1] = sl.rect, W = x1 - x0, H = y1 - y0, k = Math.sqrt(Math.max(0.1, Math.min(0.8, spec.share || 0.4)));
    const w = Math.round(W * k), h = Math.round(H * k), c = spec.corner || 'se';
    return { x: Math.round(c[1] === 'e' ? x1 - w : x0), y: Math.round(c[0] === 's' ? y1 - h : y0), w, h };
  }
  /** Pakeičia / pašalina (rect = null) terasos aikštelę: { x, y, w, h } cm. */
  function setDeck(p, rect, roofId) {
    const R = RG().roofObj(p, roofId || 'main');
    if (!R) return { ok: false, why: 'stogo nėra' };
    if (!rect) delete R.deck; else { const o = R.deck || {}; R.deck = { x: +rect.x, y: +rect.y, w: +rect.w, h: +rect.h }; ['mat', 'rail', 'variant'].forEach((k) => { const v = rect[k] != null ? rect[k] : o[k]; if (v != null) R.deck[k] = v; }); }
    if (p._rev != null) p._rev++;
    return { ok: true };
  }
  /* ---------- Stogas virš viso pastato kontūro (viršutinis aukštas mažesnis) ----------
     Apatinio aukšto patalpos, kurių nedengia viršutinis aukštas ir joks atskiras stogas, gauna savo šlaitinį stogą,
     besiremiantį į viršutinio aukšto sieną (vienšlaitis) arba atskirą dvišlaitį / keturšlaitį / plokščią. */
  /** Kambario dalis (0–1), esanti po viršutinio aukšto daugiakampiais (10 × 10 mėginių). */
  function coveredShare(pts, upper) {
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); let n = 0, c = 0;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const q = [x0 + (x1 - x0) * (i + 0.5) / 12, y0 + (y1 - y0) * (j + 0.5) / 12]; if (!N.G.inPoly(q, pts)) continue; n++; if (upper.some((u) => N.G.inPoly(q, u))) c++; }
    return n ? c / n : 1;
  }
  function lowerGroups(p, ignoreAuto) {
    const top = N.topLevel(p), RGm = RG(), out = [];
    const inPart = new Set(); (p.roofs || []).filter((q) => !(ignoreAuto && q.lowerAuto)).forEach((q) => (q.rooms || []).forEach((id) => inPart.add(id)));
    for (const L of (p.levels || []).map((l) => l.idx).sort((a, b) => a - b)) {
      if (L < 0 || L >= top) continue;
      const upper = N.levelPolys(p, L + 1); if (!upper.length) continue;
      const free = p.rooms.filter((r) => r.level === L && !N.isOutdoor(r) && r.pts && r.pts.length >= 3 && !inPart.has(r.id) && coveredShare(r.pts, upper) < 0.7); // #3 (44): dalinai po bokšteliu / mažesniu viršutiniu aukštu esantis kambarys – irgi gauna stogą (viršutinė dalis iškerpama)
      if (free.length) out.push({ level: L, rooms: free.map((r) => r.id) });
    }
    void RGm; return out;
  }
  const LOWER_KINDS = { shed: { type: 'shed', pitch: 15, overhang: 30 }, gable: { type: 'gable', pitch: 25, overhang: 40 }, hip: { type: 'hip', pitch: 25, overhang: 40 }, flat: { type: 'flat', finish: 'membrane', parapet: 45, fall: 'auto' } };
  /** Numatytas apatinio aukšto stogas: tas pats tipas; nuolydis – naudotojo (lowerPitch) arba pagrindinio stogo (15–60°), ne fiksuoti 25°. */
  function lowerSpec(p, kind) {
    const s0 = LOWER_KINDS[kind]; if (!s0) return null; if (s0.type === 'flat') return s0;
    const mp = +((p.roof || {}).pitch), pitch = (p.roof || {}).lowerPitch > 0 ? p.roof.lowerPitch : (kind !== 'shed' && mp >= 15 && mp <= 60 ? mp : s0.pitch);
    return Object.assign({}, s0, { pitch });
  }
  /** Ranka pakeista automatinė dalis (tipas / nuolydis / karnizas ≠ sukurtam) tampa paprasta dalimi – jos nebekeičia nei coverLower, nei syncLower. */
  function lowId(p, lv) { let id = 'rf-low' + lv, n = 1; while ((p.roofs || []).some((q) => q.id === id)) id = 'rf-low' + lv + 'b' + n++; return id; }
  function freezeTouched(p) { (p.roofs || []).forEach((q) => { if (q.lowerAuto && q.la && (q.type !== q.la[0] || q.pitch !== q.la[1] || q.overhang !== q.la[2])) { delete q.lowerAuto; delete q.la; } }); }
  function coverLower(p, kind) {
    const spec = lowerSpec(p, kind || 'shed');
    if (!spec) return { ok: false, why: 'nežinomas stogo tipas: ' + kind, n: 0 };
    freezeTouched(p); // 44 (nauji namai A): ranka pakeistos automatinio stogo dalys nebeperrašomos
    removeLower(p);
    const G = lowerGroups(p);
    if (!G.length) return { ok: false, why: 'apatinio aukšto patalpų be stogo nėra (viršutinis aukštas dengia visą kontūrą)', n: 0 };
    p.roofs = (p.roofs || []).concat(G.map((g) => Object.assign({ id: lowId(p, g.level), rooms: g.rooms, lowerAuto: true, la: [spec.type, spec.pitch, spec.overhang] }, spec)));
    p.roof = p.roof || {}; p.roof.lowerKind = kind || 'shed'; delete p.roof.lowerOff;
    if (p._rev != null) p._rev++;
    return { ok: true, why: '', n: G.length };
  }
  /** N1 (savininko etapas): apatinio aukšto dalys, kurių nedengia mažesnis viršutinis aukštas, gauna šlaitinį stogą PATYS (tik naudotojo braižytam projektui – be šablono; nebent jis pats pašalino).
      Pridėtas stogas sinchronizuojamas su patalpomis (viršutiniam aukštui augant). Šablonai ir plokščios ekspozicijos neliečiami. */
  function lowerKindFor(p) { const t = (p.roof || {}).type; return t === 'hip' || t === 'mansard' || t === 'pyramid' || t === 'cone' ? 'hip' : t === 'gable' || t === 'barn' ? 'gable' : t === 'shed' ? 'shed' : null; }
  function syncLower(p) {
    if (!p || !p.roof) return false;
    freezeTouched(p);
    let has = (p.roofs || []).some((q) => q.lowerAuto);
    const kind0 = lowerKindFor(p);
    // pati uždėtas stogas seka pagrindinio tipą (nauji namai pleistras): pakeitus tipą – nuimamas ir uždedamas iš naujo (arba nebededamas)
    if (has && p.roof.lowerBy === 'auto' && kind0 && kind0 !== p.roof.lowerKind) { removeLowerRaw(p); has = false; }
    // plokščias / terasa / kiti nešlaitiniai pagrindiniai stogai – apatinio aukšto šlaitinio stogo NIEKADA be prašymo; anksčiau pridėtas automatinis nuimamas
    if (!kind0) {
      if ((p.roofs || []).some((q) => q.lowerAuto && q.type !== 'flat')) { p.roofs = (p.roofs || []).filter((q) => !q.lowerAuto || q.type === 'flat'); if (!p.roofs.length) delete p.roofs; delete p.roof.lowerKind; delete p.roof.lowerBy; if (p._rev != null) p._rev++; return true; }
      if (has) return false; // naudotojo aiškiai pasirinktas plokščias apatinio aukšto stogas lieka
      if (p.roof.lowerKind) delete p.roof.lowerKind;
      return false;
    }
    // automatiškai – tik braižytam projektui (be šablono), kai naudotojas PATS pasirinko pagrindinio stogo tipą, ir jei jis nepašalino
    if (!has && (p.template || p.roof.lowerOff)) return false;
    const kind = p.roof.lowerKind || kind0;
    const G = lowerGroups(p, true);
    if (!has) {
      const area = G.reduce((s2, g) => s2 + g.rooms.reduce((a, id) => a + N.roomArea(p.rooms.find((r) => r.id === id)), 0), 0);
      if (!G.length || area < 8) return false;
      const r = coverLower(p, kind); if (r.ok) p.roof.lowerBy = 'auto'; return r.ok;
    }
    // sinchronizacija: patalpų sąrašai pagal dabartinį planą; dalys be patalpų šalinamos, naujiems lygiams – pridedamos
    let ch = false; const spec = lowerSpec(p, kind);
    const keep = [];
    (p.roofs || []).forEach((q) => { if (!q.lowerAuto) { keep.push(q); return; } const g = G.find((x) => q.id === 'rf-low' + x.level || q.id.indexOf('rf-low' + x.level + 'b') === 0); if (!g) { ch = true; return; } if (JSON.stringify(g.rooms) !== JSON.stringify(q.rooms)) { q.rooms = g.rooms; ch = true; } if (q.la && spec.type !== 'flat' && q.type === q.la[0] && q.pitch === q.la[1] && q.overhang === q.la[2] && spec.pitch !== q.pitch) { q.pitch = q.la[1] = spec.pitch; ch = true; } /* nepaliestas stogas seka pagrindinio nuolydį */ keep.push(q); });
    G.forEach((g) => { if (!keep.some((q) => q.lowerAuto && q.id === 'rf-low' + g.level)) { keep.push(Object.assign({ id: lowId({ roofs: keep }, g.level), rooms: g.rooms, lowerAuto: true, la: [spec.type, spec.pitch, spec.overhang] }, spec)); ch = true; } });
    if (ch) { p.roofs = keep; if (!p.roofs.length) delete p.roofs; if (p._rev != null) p._rev++; }
    return ch;
  }
  function removeLowerRaw(p) { p.roofs = (p.roofs || []).filter((q) => !q.lowerAuto); if (!p.roofs.length) delete p.roofs; delete p.roof.lowerKind; delete p.roof.lowerBy; }
  function removeLower(p) {
    const n0 = (p.roofs || []).length;
    p.roofs = (p.roofs || []).filter((q) => !q.lowerAuto);
    if (!p.roofs.length) delete p.roofs;
    if (p.roof) { delete p.roof.lowerKind; delete p.roof.lowerBy; p.roof.lowerOff = true; } // naudotojas pašalino – automatiškai nebededame
    if (p._rev != null) p._rev++;
    return n0 - (p.roofs || []).length;
  }
  /* ---------- Keli vienšlaičiai skirtingomis kryptimis ----------
     Viršutinio aukšto patalpos grupuojamos į stačiakampes juostas (eilės pagal y arba stulpeliai pagal x); kiekviena juosta –
     atskiras vienšlaitis, gretimų juostų žemosios pusės priešingos (aukštosios sueina viduryje). */
  function shedBands(p) {
    const top = N.topLevel(p), G = N.G;
    const inPart = new Set(); (p.roofs || []).forEach((q) => (q.rooms || []).forEach((id) => inPart.add(id)));
    const rs = p.rooms.filter((r) => r.level === top && !N.isOutdoor(r) && r.pts && r.pts.length >= 3 && !inPart.has(r.id));
    if (rs.length < 2) return null;
    const bb = (r) => { const xs = r.pts.map((q) => q[0]), ys = r.pts.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const area = (r) => Math.abs(G.area ? G.area(r.pts) : r.pts.reduce((a, q, i) => { const w = r.pts[(i + 1) % r.pts.length]; return a + q[0] * w[1] - w[0] * q[1]; }, 0) / 2);
    for (const axis of ['y', 'x']) {
      const k0 = axis === 'y' ? 1 : 0, k1 = k0 + 2, B = rs.map((r) => ({ r, b: bb(r) })).sort((a, b) => a.b[k0] - b.b[k0]);
      const bands = [];
      for (const it of B) { const last = bands[bands.length - 1]; if (last && it.b[k0] < last.hi - 20) { last.items.push(it); last.hi = Math.max(last.hi, it.b[k1]); } else bands.push({ items: [it], lo: it.b[k0], hi: it.b[k1] }); }
      if (bands.length < 2) continue;
      // juosta turi būti stačiakampis: patalpų plotų suma = apgaubiančio stačiakampio plotas
      const okBands = bands.every((bd) => { const x0 = Math.min(...bd.items.map((i) => i.b[0])), y0 = Math.min(...bd.items.map((i) => i.b[1])), x1 = Math.max(...bd.items.map((i) => i.b[2])), y1 = Math.max(...bd.items.map((i) => i.b[3])); return Math.abs(bd.items.reduce((a, i) => a + area(i.r), 0) - (x1 - x0) * (y1 - y0)) < 0.02 * (x1 - x0) * (y1 - y0); });
      if (okBands) return { axis, bands: bands.map((bd) => bd.items.map((i) => i.r.id)) };
    }
    return null;
  }
  function splitSheds(p, opts) {
    opts = opts || {};
    const sb = shedBands(p);
    if (!sb) return { ok: false, why: 'viršutinio aukšto patalpos nesidėsto į stačiakampes juostas', n: 0 };
    removeSheds(p);
    const DIRS = sb.axis === 'y' ? ['N', 'S'] : ['W', 'E'], pitch = opts.pitch || 10;
    p.roofs = (p.roofs || []).concat(sb.bands.map((ids, i) => ({ id: 'rf-shed' + (i + 1), rooms: ids, type: 'shed', dir: (opts.dirs || [])[i] || DIRS[i % 2], pitch, overhang: opts.overhang != null ? opts.overhang : 30, shedAuto: true })));
    if (p._rev != null) p._rev++;
    return { ok: true, why: '', n: sb.bands.length, axis: sb.axis };
  }
  function removeSheds(p) {
    const n0 = (p.roofs || []).length;
    p.roofs = (p.roofs || []).filter((q) => !q.shedAuto);
    if (!p.roofs.length) delete p.roofs;
    if (p._rev != null) p._rev++;
    return n0 - (p.roofs || []).length;
  }
  function applyForm(p, formId, opts) {
    opts = opts || {};
    const f = form(formId), changes = [];
    if (!f) return { ok: false, why: 'nežinoma forma', changes };
    const id = opts.roofId || 'main';
    const s = suitable(p, formId, id);
    if (!s.ok && !opts.force) return { ok: false, why: s.why, changes };
    const R = RG().roofObj(p, id);
    if (!R) return { ok: false, why: 'stogo nėra: ' + id, changes };
    const prev = id === 'main' ? R.type : R.type;
    const ty = f.engine.type, rt = N.ROOF_TYPES[ty] || {};
    R.type = ty; changes.push('tipas ' + prev + ' → ' + ty);
    if (id !== 'main') { if (f.engine.finish && ty === 'flat') R.finish = f.engine.finish; }
    // danga: plokščiam – plokščia, šlaitiniam – šlaitinė (kaip app.js perjungiant tipą)
    const cv = N.MAT && N.MAT[R.cover || (p.roof || {}).cover];
    if (id === 'main') {
      if (rt.flat && !(cv && cv.flat)) { p.roof.cover = rt.green ? 'roof-green' : 'roof-pvc-grey'; changes.push('danga ' + p.roof.cover); }
      if (rt.pitched && cv && cv.flat) { p.roof.cover = 'roof-concrete-graphite'; changes.push('danga ' + p.roof.cover); }
    }
    // nuolydis: forma → variklio ribos → dangos minimumas
    if (rt.pitched || (id !== 'main' && ty !== 'flat')) {
      const pr = RG().pitchRange(ty, id !== 'main');
      let v = f.pitch.def;
      const cm = RG().coverMin(R.cover || (p.roof || {}).cover); // dangos minimumas (jei telpa tipo ribose)
      if (cm && v < cm.min) v = cm.min;
      R.pitch = pr ? Math.round(Math.max(pr.min, Math.min(pr.max, v))) : v;
      changes.push('nuolydis ' + R.pitch + '°');
    }
    const ov = f.overhang || {};
    R.overhang = Math.max(ov.min || 0, Math.min(ov.max == null ? 80 : ov.max, ov.def == null ? 60 : ov.def));
    // kraštai: galai (isEnd) ir šonai
    if (MODEL_EDGE(ty)) {
      R.edges = [];
      const E = RG().edges(p).filter((e) => e.roof === id);
      E.forEach((e) => {
        const spec = e.isEnd ? f.ends : f.sides;
        if (!spec || spec.mode === (e.def || (e.isEnd ? 'gable' : 'slope'))) return;
        RG().setEdge(R, e, { mode: spec.mode, pitch: spec.pitch != null ? spec.pitch : undefined });
      });
      if (R.edges.length) changes.push('kraštai: ' + R.edges.map((e) => e.dir + ':' + e.mode).join(' '));
      else delete R.edges;
    }
    // terasos aikštelė ant žalio stogo (forma.deck) – kitoms formoms pašalinama
    if (f.deck && rt.flat) { const dk = defaultDeck(p, id, f.deck); if (dk) { R.deck = dk; changes.push('terasos aikštelė ' + Math.round(dk.w) + '×' + Math.round(dk.h) + ' cm'); } }
    else if (R.deck) delete R.deck;
    if (id === 'main') {
      removeIsoDormers(p);
      if (f.dormers && opts.dormers !== false) { const d = placeDormers(p, formId, opts); changes.push(d.ok ? 'kukulės ' + d.n : 'kukulių nėra: ' + d.why); }
    }
    if (p._rev != null) p._rev++;
    if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
    return { ok: true, why: '', changes, form: f.id };
  }
  const MODEL_EDGE = (ty) => ty === 'gable' || ty === 'hip' || ty === 'shed' || ty === 'barn';

  /* ---------- Kaminai (p.roof.chimneys) ---------- */
  const CHIM = {
    brick: { name: 'Mūrinis / moduliniai blokai, tinkuotas', w: 51, d: 51, note: 'prielaida: 51×51 cm (kamino blokai Schiedel Isokern/Rondo + apdaila); vidinis skerspjūvis pagal katilą' },
    steel: { name: 'Izoliuotas plieninis dūmtraukis (Ø150 vidinis, dvisienis)', w: 25, d: 25, note: 'Jeremias DW13 Ø150: išorinis ≈ 20–25 cm (duomenys: stogo-priedai.json, chimney)' },
    vent: { name: 'Ventiliacinis kaminėlis', w: 30, d: 30, note: 'prielaida' },
    clinker: { name: 'Mūrinis, klinkerio plytų apdaila', w: 51, d: 51, note: 'KAM-01 × 1,3 (apdailos priedas – prielaida, tikslinama)' },
    stone: { name: 'Mūrinis, akmens apdaila', w: 55, d: 55, note: 'KAM-01 × 1,5 (apdailos priedas – prielaida, tikslinama)' },
    'steel-sq': { name: 'Nerūdijančio plieno kvadratinis (dvisienis)', w: 34, d: 34, note: 'KAM-02 × 1,2 (prielaida, tikslinama)' },
    'steel-black': { name: 'Plieninis juodas (dažytas, dvisienis)', w: 25, d: 25, note: 'KAM-02 × 1,05 (prielaida, tikslinama)' },
  };
  const chimneys = {
    kinds: () => Object.keys(CHIM).map((k) => Object.assign({ kind: k }, CHIM[k])),
    list: (p) => ((p.roof && p.roof.chimneys) || []).map((c) => Object.assign({}, c, { info: RG().chimneyTop(p, c.x, c.y) })),
    /** Aukštis ir taisyklė taške (cm) – prieš dedant. */
    info: (p, x, y) => RG().chimneyTop(p, x, y),
    add(p, spec) {
      spec = spec || {};
      const kind = CHIM[spec.kind] ? spec.kind : 'brick', K = CHIM[kind];
      const t = RG().chimneyTop(p, spec.x, spec.y);
      if (!t) return { ok: false, why: 'taškas už stogo kontūro' };
      p.roof = p.roof || {};
      p.roof.chimneys = p.roof.chimneys || [];
      const id = spec.id || 'ch' + (1 + p.roof.chimneys.reduce((m, c) => Math.max(m, +String(c.id).replace(/\D/g, '') || 0), 0));
      const c = { id, x: Math.round(spec.x), y: Math.round(spec.y), w: spec.w || K.w, d: spec.d || spec.w || K.d, kind };
      if (spec.mat) c.mat = spec.mat;
      p.roof.chimneys.push(c);
      if (p._rev != null) p._rev++;
      if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
      return { ok: true, id, chimney: c, info: t };
    },
    remove(p, id) {
      const L = (p.roof && p.roof.chimneys) || [], i = L.findIndex((c) => c.id === id);
      if (i < 0) return { ok: false, why: 'nėra kamino ' + id };
      L.splice(i, 1);
      if (!L.length) delete p.roof.chimneys;
      if (p._rev != null) p._rev++;
      if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
      return { ok: true };
    },
  };
  I.chimneys = chimneys;

  /* ---------- Stoglangių dydžiai (Velux / Fakro standartiniai kodai, cm) → N.ROOF_WIN presetai ---------- */
  const SKY = [['CK02', 55, 78], ['CK04', 55, 98], ['MK04', 78, 98], ['MK06', 78, 118], ['MK08', 78, 140], ['PK06', 94, 118], ['PK08', 94, 140], ['SK06', 114, 118], ['SK08', 114, 140], ['UK04', 134, 98]];
  const EXIST = { 'sky-78x118': 1, 'sky-78x140': 1, 'sky-114x118': 1 };
  function registerSkylights() {
    if (!N.ROOF_WIN) return 0;
    let n = 0;
    SKY.forEach(([code, w, h]) => {
      const id = 'sky-' + w + 'x' + h;
      if (EXIST[id] || N.ROOF_WIN[id]) return;
      // kaina: bazinis STD-10 (78×118) × ploto santykis (prielaida – tikslinama; Velux/Fakro kainos pagal dydį žr. data/isore/stogo-priedai.json)
      N.ROOF_WIN[id] = { kind: 'skylight', name: 'Stoglangis ' + w + '×' + h + ' (Velux ' + code + ')', short: w + '×' + h, w, h, price: 'STD-10', mult: Math.round(((w * h) / (78 * 118)) * 100) / 100, iso: true };
      n++;
    });
    return n;
  }
  I.skylights = { sizes: SKY.map(([code, w, h]) => ({ code, w, h, preset: 'sky-' + w + 'x' + h })), register: registerSkylights };
  registerSkylights();

  /* ---------- Stogo langai / kukulės: vieno dėjimas, sąrašas, šalinimas (skydeliui) ---------- */
  function registerDormerPresets() {
    if (!N.ROOF_WIN) return;
    if (!N.ROOF_WIN['dormer-box']) N.ROOF_WIN['dormer-box'] = { kind: 'dormer', style: 'box', name: 'Kukulė „bakselis“ (plokščias stogelis)', short: 'Bakselis', w: 220, price: 'STO-08', mult: 1.1, iso: true };
    // ≥ 10 kukulių / frontonėlių variantų: forma (dvišlaitis, vienšlaitis, „bakselis“) × plotis
    const FORMS = { gable: ['Frontonėlis su dvišlaičiu stogeliu', 'Dvišlaitis', 'STO-08', 1, [150, 180, 260, 320]], shed: ['Frontonėlis su vienšlaičiu stogeliu', 'Vienšlaitis', 'STO-08', 1.15, [200, 340]], hip: ['Kukulė „vilkiukas“ (keturšlaitis stogelis)', 'Vilkiukas', 'STO-08', 1.2, [150, 200, 260, 340]], box: ['Kukulė „bakselis“ (plokščias stogelis)', 'Bakselis', 'STO-08', 1.1, [180, 300, 380]] };
    Object.keys(FORMS).forEach((st) => FORMS[st][4].forEach((w) => { const id = 'dormer-' + st + '-' + w; if (!N.ROOF_WIN[id]) N.ROOF_WIN[id] = { kind: 'dormer', style: st, name: FORMS[st][0] + ' ' + (w / 100).toFixed(1).replace('.', ',') + ' m', short: FORMS[st][1] + ' ' + w, w, price: FORMS[st][2], mult: +(FORMS[st][3] * (0.75 + w / 800)).toFixed(2), iso: true }; }));
  }
  registerDormerPresets();
  // laisvo pločio kukulių ruošiniai („dormer-<stilius>-<plotis>“) sukuriami pagal poreikį – ir įkėlus išsaugotą projektą
  if (N.ROOF_WIN && !N.ROOF_WIN.__free) {
    N.ROOF_WIN = new Proxy(N.ROOF_WIN, { get(tg, k) { if (k === '__free') return true; if (!(k in tg) && typeof k === 'string') { const m = /^dormer-(gable|shed|box|hip)-(\d{3})$/.exec(k); const b = m && (tg['dormer-' + m[1]] || tg['dormer-' + m[1] + '-200'] || tg['dormer-' + m[1] + '-180']); if (m && b) { const w = +m[2]; tg[k] = Object.assign({}, b, { w, name: (b.name || '').replace(/\s+\d+(,\d+)?\s*m$/, '') + ' ' + (w / 100).toFixed(2).replace(/0$/, '').replace('.', ',') + ' m', short: (b.short || '') + ' ' + w, free: true }); } } return tg[k]; } });
  }
  /** Stogo langas / kukulė tiksliai nurodytoje vietoje (plano x, y, cm) su skaitiniais parametrais: w – kukulės plotis, hf – priekinės sienelės aukštis, ww × wh – lango dydis,
      wsill – palangė nuo kukulės grindų, dp – kukulės stogelio nuolydis °. Šlaitą parenka 3D pagal tašką. Grąžina { ok, win }. */
  function addWindowAt(p, spec) {
    spec = spec || {};
    const def = (N.ROOF_WIN || {})[spec.preset];
    if (!def) return { ok: false, why: 'nežinomas stogo lango tipas ' + spec.preset };
    if (!(spec.x != null && spec.y != null)) return { ok: false, why: 'nurodykite x, y' };
    const win = { id: N.uid('w'), x: Math.round(spec.x), y: Math.round(spec.y), preset: spec.preset, kind: def.kind };
    ['w', 'h', 'hf', 'ww', 'wh', 'wsill', 'dp'].forEach((k) => { if (spec[k] != null && isFinite(+spec[k])) win[k] = +spec[k]; });
    p.roof.windows = (Array.isArray(p.roof.windows) ? p.roof.windows : []).concat([win]);
    if (p._rev != null) p._rev++;
    if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
    return { ok: true, win };
  }
  /** Kukulės ruošinys bet kokiam pločiui (100–500 cm): id 'dormer-<stilius>-<plotis>' – sukuriamas pagal esamo ruošinio stilių / kainą. */
  function ensureDormerPreset(base, w) {
    const b = (N.ROOF_WIN || {})[base];
    if (!b || b.kind !== 'dormer') return null;
    w = Math.max(100, Math.min(500, Math.round(+w / 5) * 5 || b.w));
    const id = 'dormer-' + b.style + '-' + w;
    if (!N.ROOF_WIN[id]) N.ROOF_WIN[id] = Object.assign({}, b, { w, name: b.name.replace(/\s+\d+(,\d+)?\s*m$/, '') + ' ' + (w / 100).toFixed(2).replace(/0$/, '').replace('.', ',') + ' m', short: (b.short || '').replace(/\s*\d+$/, '') + ' ' + w, free: true });
    return id;
  }
  /** HTML laukelis „Plotis, cm“ kukulės įrankio skydeliui (siteui.js): rodomas, kai pasirinktas ruošinys – kukulė. */
  function widthField(p, cur) {
    const d = (N.ROOF_WIN || {})[cur];
    if (!d || d.kind !== 'dormer') return '';
    return `<label class="f">Kukulės plotis, cm<input id="f-rww" type="number" min="100" max="500" step="5" value="${d.w}"></label>`;
  }
  /** Sąrašas: { id, preset, kind, name, x, y, w }. */
  const windows = (p) => ((p.roof && p.roof.windows) || []).map((w) => { const d = (N.ROOF_WIN || {})[w.preset] || {}; return { id: w.id, preset: w.preset, kind: d.kind || w.kind, name: d.name || w.preset, x: w.x, y: w.y, w: w.w || d.w, iso: !!w.iso }; });
  /** Prideda vieną stogo langą / kukulę ant tinkamiausio šlaito laisvoje vietoje. Grąžina { ok, why, win }. */
  function addWindow(p, preset, roofId) {
    const def = (N.ROOF_WIN || {})[preset];
    if (!def) return { ok: false, why: 'nežinomas stogo lango tipas ' + preset };
    const m = RG().model(p), r = (m.roofs || []).find((x) => x.id === (roofId || 'main'));
    if ((!r || !r.faces || !r.faces.length) && (roofId || 'main') === 'main' && (p.roof || {}).type === 'mansard' && def.kind === 'dormer') {
      // senasis mansardos tipas be šlaitų modelio: kukulė – prie artimiausios (pietinės) sienos ant statesnio šlaito (c-roof.js ją pritraukia prie sienos linijos)
      const tp = []; N.levelPolys(p, N.topLevel(p)).forEach((q) => q.forEach((v) => tp.push(v)));
      if (!tp.length) return { ok: false, why: 'nėra aukšto plano' };
      const bb = N.G.bbox(tp), ex2 = (p.roof.windows || []).filter((w) => w && w.x != null), L = bb.x1 - bb.x0;
      for (let k = 0; k < 12; k++) {
        const x = Math.round(bb.x0 + (((k % 2 ? 1 : 0) + (k >> 1) * 2 + 1) / 14) * L), y = Math.round(bb.y1 - 20);
        if (ex2.some((w) => Math.hypot(w.x - x, w.y - y) < (def.w || 200) + 40)) continue;
        const win = { id: N.uid('w'), x, y, preset, kind: 'dormer', w: def.w || 200 };
        p.roof.windows = (Array.isArray(p.roof.windows) ? p.roof.windows : []).concat([win]);
        if (p._rev != null) p._rev++;
        if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
        return { ok: true, why: '', win };
      }
      return { ok: false, why: 'nepavyko rasti laisvos vietos' };
    }
    if (!r || !r.faces || !r.faces.length) return { ok: false, why: 'stogas be šlaitų (ne šlaitinis arba senasis tipas)' };
    const need = def.kind === 'dormer' ? 0.27 : 0.12;
    const cand = r.faces.filter((fc) => fc.pl && Math.hypot(fc.pl.a, fc.pl.b) >= need && fc.pts && fc.pts.length >= 3);
    if (!cand.length) return { ok: false, why: 'šlaitai per lėkšti šiam langui' };
    const G = N.G, ex = (p.roof.windows || []).filter((w) => w && w.x != null);
    const area = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const q = P[i], w = P[(i + 1) % P.length]; a += q[0] * w[1] - w[0] * q[1]; } return Math.abs(a) / 2; };
    cand.sort((a, b) => area(b.pts) - area(a.pts));
    const w0 = def.w || 78, h0 = def.h || 118;
    for (const fc of cand) {
      const P2 = fc.pts.map((q) => [q[0], q[1]]), g = Math.hypot(fc.pl.a, fc.pl.b), gx = fc.pl.a / g, gy = fc.pl.b / g, ux = -gy, uy = gx;
      const pr = (q, ax, ay) => q[0] * ax + q[1] * ay;
      const u0 = Math.min(...P2.map((q) => pr(q, ux, uy))), u1 = Math.max(...P2.map((q) => pr(q, ux, uy)));
      const g0 = Math.min(...P2.map((q) => pr(q, gx, gy))), g1 = Math.max(...P2.map((q) => pr(q, gx, gy)));
      const fr = def.kind === 'dormer' ? 0.4 : 0.55;
      for (let k = 0; k < 24; k++) {
        const uu = u0 + (((k % 2 ? 1 : 0) + (k >> 1) * 2 + 1) / 26) * (u1 - u0), gg = g0 + fr * (g1 - g0);
        const x = Math.round(ux * uu + gx * gg), y = Math.round(uy * uu + gy * gg);
        if (!G.inPoly([x, y], P2)) continue;
        const gap = (def.kind === 'dormer' ? def.w : w0) / 2 + 90;
        if (ex.some((w) => Math.hypot(w.x - x, w.y - y) < gap + ((w.w || 78) / 2))) continue;
        const win = { id: N.uid('w'), x, y, preset, kind: def.kind, w: def.w || w0 };
        if (def.kind !== 'dormer') win.h = h0;
        p.roof.windows = (Array.isArray(p.roof.windows) ? p.roof.windows : []).concat([win]);
        if (p._rev != null) p._rev++;
        if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
        return { ok: true, why: '', win };
      }
    }
    return { ok: false, why: 'nepavyko rasti laisvos vietos' };
  }
  function removeWindow(p, id) {
    const L = (p.roof && p.roof.windows) || [], i = L.findIndex((w) => w.id === id);
    if (i < 0) return { ok: false, why: 'nėra lango ' + id };
    L.splice(i, 1);
    if (p._rev != null) p._rev++;
    if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
    return { ok: true };
  }
  I.windows = { list: windows, add: addWindow, addAt: addWindowAt, ensurePreset: ensureDormerPreset, widthField, remove: removeWindow, presets: () => Object.keys(N.ROOF_WIN || {}).filter((k) => /^(sky|dormer)-/.test(k)).map((k) => Object.assign({ preset: k }, N.ROOF_WIN[k])) };

  if (N.Core && N.Core.facade && N.Core.facade.attach) I.attach = N.Core.facade.attach; // priestatai (balkonas, veranda…) – core/facade.js
  /* ---------- Stogo terasos variantai (≥ 10): vieta, dydis, danga, turėklai ---------- */
  const DECK_VARIANTS = [
    ['pietryciai-wpc', 'Pietryčių kampas, pilkos WPC lentos, stiklo turėklai', 0.4, 'se', 'out-deck-grey', 'glass'],
    ['pietvakariai-mediena', 'Pietvakarių kampas, mediena, plieno turėklai', 0.4, 'sw', 'out-deck', 'steel'],
    ['dideli-80', 'Didelė terasa (80 % stogo), bekraštis stiklas', 0.8, 'c', 'out-deck-grey', 'frameless'],
    ['siaurytai-plokstes', 'Šiaurės rytų kampas, betono plokštės, trosai', 0.3, 'ne', 'out-slabs', 'cable'],
    ['pietu-juosta', 'Pietų juosta (50 %), mediena, mediniai turėklai', 0.5, 's', 'out-deck-larch', 'wood'],
    ['maza-20', 'Maža aikštelė (20 %), stiklo turėklai', 0.2, 'se', 'out-deck-grey', 'glass'],
    ['antracitas-60', 'Didelė (60 %), antracito WPC, plieno turėklai', 0.6, 'sw', 'out-deck-fb3', 'steel'],
    ['vakaru-puse', 'Vakarų pusė (45 %), akmens plokštės, stiklas', 0.45, 'w', 'out-granite', 'glass'],
    ['rytu-puse', 'Rytų pusė (45 %), termomediena, trosai', 0.45, 'e', 'out-deck-thermo', 'cable'],
    ['siaurvakariai-grindinys', 'Šiaurės vakarų kampas, grindinys, plienas', 0.35, 'nw', 'out-paving', 'steel'],
    ['centras-35', 'Centrinė aikštelė (35 %), ruda WPC, stiklas', 0.35, 'c', 'out-deck-fb5', 'glass'],
    ['siaures-juosta', 'Šiaurės juosta (40 %), maumedis, bekraštis stiklas', 0.4, 'n', 'out-deck-larch', 'frameless'],
  ].map(([id, name, share, corner, mat, rail]) => ({ id, name, share, corner, mat, rail }));
  function deckRect(p, roofId, share, corner) {
    const m = RG().model(p), r = m.roofs.find((q) => q.id === roofId);
    if (!r || !r.flat || !r.slabs || !r.slabs.length) return null;
    const sl = r.slabs.slice().sort((a, b) => (b.rect[2] - b.rect[0]) * (b.rect[3] - b.rect[1]) - (a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1]))[0];
    const [x0, y0, x1, y1] = sl.rect, W = x1 - x0, H = y1 - y0, c = corner || 'se', mg = 70;
    const k = Math.sqrt(Math.max(0.1, Math.min(0.8, share))), sh = Math.max(0.1, Math.min(0.8, share));
    if (c === 'c') { const w = Math.round(W * k), h = Math.round(H * k); return { x: Math.round(x0 + (W - w) / 2), y: Math.round(y0 + (H - h) / 2), w, h }; }
    if (c === 's' || c === 'n') { const h = Math.round(H * sh), w = Math.round(W - 2 * mg); return { x: Math.round(x0 + mg), y: Math.round(c === 's' ? y1 - h : y0), w, h }; }
    if (c === 'e' || c === 'w') { const w = Math.round(W * sh), h = Math.round(H - 2 * mg); return { x: Math.round(c === 'e' ? x1 - w : x0), y: Math.round(y0 + mg), w, h }; }
    const w = Math.round(W * k), h = Math.round(H * k);
    return { x: Math.round(c[1] === 'e' ? x1 - w : x0), y: Math.round(c[0] === 's' ? y1 - h : y0), w, h };
  }
  function setDeckVariant(p, variantId, roofId) {
    const v = DECK_VARIANTS.find((q) => q.id === variantId);
    if (!v) return { ok: false, why: 'nežinomas terasos variantas' };
    const rect = deckRect(p, roofId || 'main', v.share, v.corner);
    if (!rect) return { ok: false, why: 'terasą galima dėti tik ant plokščio stogo' };
    const R = RG().roofObj(p, roofId || 'main');
    if (!R) return { ok: false, why: 'stogo nėra' };
    R.deck = Object.assign(rect, { mat: v.mat, rail: v.rail, variant: v.id });
    if (p._rev != null) p._rev++;
    return { ok: true, rect };
  }
  /* ---------- Mansardos variantai (≥ 10): apatinis / viršutinis nuolydis, lūžio aukštis ---------- */
  const MANSARD_VARIANTS = [
    ['klasikine', 'Klasikinė 72° / 18°', 72, 18, 0],
    ['stati-78', 'Statesnė 78° / 15°', 78, 15, 1.9],
    ['svelni-62', 'Švelnesnė 62° / 22°', 62, 22, 1.5],
    ['zema-70', 'Žema (lūžis 1,2 m) 70° / 12°', 70, 12, 1.2],
    ['aukšta-75', 'Aukšta 75° / 25°', 75, 25, 2.0],
    ['beveik-plokscias', 'Beveik plokščias viršus 70° / 8°', 70, 8, 1.7],
    ['prancuziska-80', 'Prancūziška 80° / 10°', 80, 10, 1.8],
    ['gambrel-60', 'Gambrel tipo 60° / 30°', 60, 30, 1.6],
    ['plati-65', 'Plati 65° / 20°, lūžis 1,3 m', 65, 20, 1.3],
    ['stati-viršus-55', 'Plokščias lūžis 55° / 35°', 55, 35, 1.4],
    ['kukli-68', 'Kukli 68° / 16°, lūžis 1,1 m', 68, 16, 1.1],
    ['labai-stati-82', 'Labai stati 82° / 18°', 82, 18, 2.2],
  ].map(([id, name, low, up, h1]) => ({ id: id.replace('š', 's'), name, low, up, h1 }));
  /** Kraigo kryptis: 'auto' | 'along' | 'across' (kritikas 31) – pagrindiniam (id 'main') ar atskirai stogo daliai. */
  function setRidge(p, dir, roofId) {
    const R = RG().roofObj(p, roofId || 'main');
    if (!R) return { ok: false, why: 'stogo nėra' };
    if (dir === 'along' || dir === 'across') R.ridge = dir; else delete R.ridge;
    if (p._rev != null) p._rev++;
    return { ok: true };
  }
  /** Kraigo krypties mygtukas skydelyje: spustelėjus jau galiojančią kryptį (nustatytą arba – kai „auto“ – efektyvią ilgiausio kraigo stačiakampiui) mygtukas PERJUNGIA į priešingą,
      kad vienas spustelėjimas visada pakeistų kryptį (API setRidge lieka absoliutus). */
  function ridgeTarget(p, id, roofId) {
    if (id !== 'along' && id !== 'across') return id;
    const R = RG().roofObj(p, roofId || 'main'); if (!R) return id;
    const opp = id === 'along' ? 'across' : 'along';
    // abi kryptys išbandomos ant kopijos: imama ta, kuri ilgiausią kraigą tikrai pasuka (Aruodas 36: L formos namui „Skersai“ iš „auto“ kraigo nepasukdavo)
    const longDir = (val) => {
      const c = JSON.parse(JSON.stringify(p)), o = RG().roofObj(c, roofId || 'main');
      if (!o) return null;
      if (val) o.ridge = val; else delete o.ridge;
      const rec = RG().model(c).roofs.find((r) => r.id === (roofId || 'main')), L = ((rec && rec.lines) || {}).ridge || [];
      const k = L.reduce((m, x) => (!m || Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]) > Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]) ? x : m), null);
      return k ? (Math.abs(k.b[0] - k.a[0]) >= Math.abs(k.b[1] - k.a[1]) ? 'x' : 'y') : null;
    };
    const cur = longDir(R.ridge);
    if (cur) {
      if (R.ridge !== id && longDir(id) !== cur) return id;
      if (longDir(opp) !== cur) return opp;
    }
    if (R.ridge === id) return opp;
    if (!R.ridge) {
      const rec = RG().model(p).roofs.find((r) => r.id === (roofId || 'main')), rs = (rec && rec.rects) || [];
      if (rs.length) {
        const len = (q) => (q.axis === 'x' ? q.rr[2] - q.rr[0] : q.rr[3] - q.rr[1]), q = rs.reduce((m, x) => (len(x) > len(m) ? x : m), rs[0]);
        const long = q.rr[2] - q.rr[0] >= q.rr[3] - q.rr[1] ? 'x' : 'y';
        if ((q.axis === long ? 'along' : 'across') === id) return opp;
      }
    }
    return id;
  }
  function setMansard(p, variantId) {
    const v = MANSARD_VARIANTS.find((q) => q.id === variantId);
    if (!v) return { ok: false, why: 'nežinomas mansardos variantas' };
    p.roof = p.roof || {};
    p.roof.type = 'mansard';
    p.roof.mansard = { low: v.low, up: v.up, variant: v.id };
    const tl = N.getLevel ? N.getLevel(p, N.topLevel(p)) : null; // 39 (nauji namai D): sienelė 0 – lūžio aukštis skaičiuojamas (h1 nenustatomas), kitaip lieka balta juosta
    if (v.h1 && !(tl && !(+tl.knee > 0))) p.roof.mansard.h1 = v.h1;
    if (p._rev != null) p._rev++;
    return { ok: true };
  }
  I.roofs = Object.assign(I.roofs || {}, { deckVariants: DECK_VARIANTS, setDeckVariant, setRidge, ridgeTarget, syncLower, mansardVariants: MANSARD_VARIANTS, setMansard, forms, form, planShape, suitable, currentForm, applyForm, defaultDeck, setDeck, lowerGroups, coverLower, removeLower, shedBands, splitSheds, removeSheds, placeDormers, removeIsoDormers });
})();
