/* Namo konfigūratorius — Modulis A „Interjero konfigūratorius“ (ARCHITEKTURA-v2-moduliai.txt; agentas MA).
   Jungia variklį (core/runs.js, core/rules.js, core/products.js, core/live-price.js) su esamu UI:
   – taisyklių faktai ir „Pataisyti“ veiksmai: N.Core.Rules.facts.kitchen / wardrobe / room, N.Core.Rules.fixes['kit.*' | 'wr.*' | 'int.*'];
   – virtuvė: modulio pločio keitimas (kaimynai persiskirsto, suma = linijos ilgis), taisyklių ženkliukai virtuvės skydelyje,
     kainos pokytis šalia kiekvieno varianto („+38 €“, tas pats resolve);
   – spinta: 3 formos, 6 vidaus užpildymo tipai, stumdomos / varstomos durys (product family 'wardrobe'), skydelis su kaina ir taisyklėmis;
   – patalpos paletė: iš anksto rodomas sąmatos pokytis = tikras pokytis (N.Core.Live.roomFinish).
   API: N.Interior = { kitchenFacts, kitchenRules, resizeModule, widthOptions, placeWardrobe, setWardrobe, wardrobeOptions, palettes, paletteFor,
                       applyPalette, kitchenPanel, modulePanel, wardrobePanel, paletteBlock, runOpts }.
   Kraunamas po kitchen.js, furncheck.js ir engineering.js. */
(function () {
  const N = window.N;
  if (!N || !N.Core || !N.Core.Rules || !N.Core.Products || !N.Kitchen || !N.G) return;
  const C = N.Core, K = N.Kitchen, Rules = C.Rules, Runs = C.Runs, P = C.Products, G = N.G;
  const tt = (s, v) => (N.t ? N.t(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  const esc = N.esc || ((s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
  const eur = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  const dEur = (v) => (Math.abs(v) < 0.5 ? '±0 €' : (v > 0 ? '+' : '−') + eur(Math.abs(v)).replace(/^[-−]/, ''));
  const r1 = (v) => Math.round(v * 10) / 10;
  const r2 = (v) => Math.round(v * 100) / 100;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const clone = (o) => JSON.parse(JSON.stringify(o));

  P.defineWardrobeItems();

  /* ================= Virtuvės linijos ================= */
  const isFlexC = (c) => /^[BD]\d+$/.test(c || '');
  const runOpts = {
    widths: K.BW, pen: K.FILL_PEN, maxFill: 5,
    isFlex: (e) => isFlexC(e.c), make: (w) => ({ c: 'B' + w, w }),
    isFiller: (e) => e.c === 'F', makeFiller: (w) => ({ c: 'F', w: r1(w) }), isCorner: (e) => e.c === 'C90',
  };
  const runsOf = (r) => clone((r.kitchen && r.kitchen.runs) || []);
  const kmOf = (it) => it.km || ((N.ITEMS && N.ITEMS[it.cat]) || {}).km;
  const MOD = (c) => K.MODS[c] || {};
  /** Laikinai pritaiko plano rezultatą (daiktai, k), įvykdo fn ir atstato. */
  function withState(p, r, res, fn) {
    const sI = p.items, sK = r.kitchen;
    p.items = sI.filter((it) => it.kg !== r.id).concat(res.items);
    r.kitchen = res.k;
    try { return fn(); } finally { p.items = sI; r.kitchen = sK; }
  }
  const backOf = (it) => {
    const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180;
    const v = G.rot([0, -dm.d / 2], a);
    return { p: [it.x + v[0], it.y + v[1]], dir: G.rot([1, 0], a), f: G.rot([0, 1], a), dm };
  };
  const backSeg = (it) => { const b = backOf(it), h = b.dm.w / 2; return [[b.p[0] - b.dir[0] * h, b.p[1] - b.dir[1] * h], [b.p[0] + b.dir[0] * h, b.p[1] + b.dir[1] * h]]; };
  const sinkDist = (sinks, q) => (sinks.length ? Math.min(...sinks.map((s) => { const [a, b] = backSeg(s); return G.proj(a, b, q).d; })) : 999);

  /** Virtuvės faktai taisyklėms (data/rules/interior/virtuve.json). */
  function kitchenFacts(T) {
    const { p, r } = T;
    const k = r.kitchen || {};
    const its = p.items.filter((it) => it.kg === r.id);
    const ctx = its.length ? K.context(p, r) : null;
    const ch = its.length ? K.checks(p, r, ctx) : [];
    const by = {};
    ch.forEach((c) => (by[c.code] = c));
    const runs = (k.runs || []).map((ru) => { const c = Runs.check(ru.seq, ru.len, runOpts); return { role: ru.role, len: c.len, sum: c.sum, diff: c.diff, maxFiller: c.maxFiller }; });
    const cKm = (c) => MOD(c).km, cSub = (c) => MOD(c).sub;
    const isOven = (c) => (cKm(c) === 'tall' || cKm(c) === 'hob') && cSub(c) === 'oven';
    const isFridge = (c) => cKm(c) === 'tall' && cSub(c) === 'fridge';
    let between = 99, adj = 0;
    (k.runs || []).forEach((ru) => {
      const seq = ru.seq.filter((e) => e.c !== 'F'); // užpildas ≤ 5 cm – kaimynai lieka greta
      const S = [], W = [];
      seq.forEach((e, i) => { if (cKm(e.c) === 'sink') S.push(i); if (cKm(e.c) === 'dish') W.push(i); });
      S.forEach((i) => W.forEach((j) => (between = Math.min(between, Math.abs(i - j) - 1))));
      for (let i = 0; i + 1 < seq.length; i++) {
        const a = seq[i].c, b = seq[i + 1].c;
        const hot = (c) => isOven(c) || cKm(c) === 'hob';
        if ((isFridge(a) && hot(b)) || (isFridge(b) && hot(a))) { if (!(cKm(a) === 'tall' && cKm(b) === 'tall')) adj++; }
      }
    });
    // kaitlentė po langu: lango anga virš kaitlentės pločio žemiau gartraukio viršaus
    let hobWin = false;
    if (ctx) its.filter((it) => kmOf(it) === 'hob' && it.kr !== 'i').forEach((it) => {
      const b = backOf(it);
      const e = ctx.E.find((x) => dot(x.nIn, b.f) > 0.99 && Math.abs(K.local(x, b.p)[1]) < 4);
      if (!e) return;
      const s = K.local(e, [it.x, it.y])[0], hw = b.dm.w / 2;
      if (e.ops.some((o) => o.win && o.a < s + hw - 1 && s - hw < o.b - 1 && o.sill < 217 && o.top > 145)) hobWin = true;
    });
    const sinks = its.filter((it) => kmOf(it) === 'sink');
    const wet = its.length ? C.Points.room(p, r).filter((q) => q.top).map((q) => ({ key: q.pid, role: q.role, x: q.x, y: q.y, ip: !!q.ip, dist: r1(sinkDist(sinks, [q.x, q.y])) })) : [];
    const shape = k.shape || null;
    // stalviršis šalia plautuvės (kairėje / dešinėje iki aukštos spintos, kaitlentės ar eilės galo)
    let sinkSide = 0;
    (k.runs || []).forEach((ru) => {
      const seq = ru.seq, i = seq.findIndex((e) => cKm(e.c) === 'sink');
      if (i < 0) return;
      const OK = new Set(['base', 'drawer', 'dish', 'corner', 'filler']);
      const side = (dir) => { let w = 0; for (let j = i + dir; j >= 0 && j < seq.length && OK.has(cKm(seq[j].c)); j += dir) w += seq[j].w; return w; };
      sinkSide = Math.max(sinkSide, side(-1), side(1));
    });
    // plautuvė – iki artimiausios drėgnos patalpos (vonia, WC, skalbykla: nuotekų stovas) horizontaliai (prielaida)
    let sinkDrain = null;
    const wetR = (p.rooms || []).filter((q) => q.id !== r.id && ['bath', 'wc', 'laundry'].includes(q.type) && q.pts && q.pts.length >= 3);
    if (sinks.length && wetR.length) {
      sinkDrain = Math.min(...sinks.map((sk) => Math.min(...wetR.map((q) => (G.inPoly([sk.x, sk.y], q.pts) ? 0 : Math.min(...q.pts.map((a, i2) => G.proj(a, q.pts[(i2 + 1) % q.pts.length], [sk.x, sk.y]).d)))))));
      sinkDrain = Math.round(sinkDrain);
    }
    // gartraukis virš kaitlentės ir kaitlentės galios išvadas (D.points)
    const hobs = its.filter((it) => kmOf(it) === 'hob'), hoods = its.filter((it) => kmOf(it) === 'hood');
    const hobNoHood = hobs.filter((h) => !hoods.some((x) => G.dist([x.x, x.y], [h.x, h.y]) <= 45)).length;
    const pts = its.length ? C.Points.room(p, r) : [];
    const hobPower = hobs.length ? Math.round(Math.max(...hobs.map((h) => { const d = pts.filter((q) => q.t === 'ded' && q.key === 'hob' && q.item === h.id).map((q) => G.dist([q.x, q.y], [h.x, h.y])); return d.length ? Math.min(...d) : 9999; }))) : 0;
    // tarpas tarp priešingų eilių (dvieilė, sala): atstumas tarp spintelių fasadų (sala – nuo sienos eilės fasado iki salos nugaros)
    let betweenMin = null;
    const byRole = {};
    its.forEach((it) => { if (it.kr && ['base', 'drawer', 'sink', 'dish', 'hob', 'corner'].includes(kmOf(it)) && kmOf(it) !== 'corner') (byRole[it.kr] = byRole[it.kr] || []).push(it); });
    const roles = Object.keys(byRole);
    roles.forEach((ra, ia) => roles.slice(ia + 1).forEach((rb) => {
      const A0 = byRole[ra][0], B0 = byRole[rb][0], fa = backOf(A0).f, fb = backOf(B0).f;
      const face = (it, f, sg) => [it.x + f[0] * sg * N.itemDims(it).d / 2, it.y + f[1] * sg * N.itemDims(it).d / 2];
      if (dot(fa, fb) < -0.99) { // fasadai vienas prieš kitą (dvieilė)
        const dd = Math.abs(dot([face(B0, fb, 1)[0] - face(A0, fa, 1)[0], face(B0, fb, 1)[1] - face(A0, fa, 1)[1]], fa));
        betweenMin = betweenMin == null ? dd : Math.min(betweenMin, dd);
      } else if (dot(fa, fb) > 0.99 && (ra === 'i' || rb === 'i')) { // sala: nugara į sienos eilės fasadą
        const W0 = ra === 'i' ? B0 : A0, I0 = ra === 'i' ? A0 : B0, fw = backOf(W0).f;
        const dd = Math.abs(dot([face(I0, backOf(I0).f, -1)[0] - face(W0, fw, 1)[0], face(I0, backOf(I0).f, -1)[1] - face(W0, fw, 1)[1]], fw));
        betweenMin = betweenMin == null ? dd : Math.min(betweenMin, dd);
      }
    }));
    const tv = by.tri && by.tri.val;
    return {
      hasRuns: !!its.length, passOk: by.pass ? !!by.pass.ok : true, hasOpposite: betweenMin != null, betweenMin: betweenMin == null ? null : Math.round(betweenMin),
      sinkSide, sinkDrain, hobNoHood, hobPower,
      triSides: tv ? [tv.a, tv.b, tv.c].map((v) => r2(v / 100)) : [], triText: tv ? [tv.a, tv.b, tv.c].map((v) => (Math.round(v / 10) / 10).toString().replace('.', ',')).join(' / ') : '',
      shape, cornersNeeded: shape === 'L' ? 1 : shape === 'U' ? 2 : 0, runs,
      has: {
        sink: !!sinks.length, dish: its.some((it) => kmOf(it) === 'dish'), hob: its.some((it) => kmOf(it) === 'hob'),
        fridge: its.some((it) => it.cat === 'km-tf60'), oven: its.some((it) => (kmOf(it) === 'tall' || kmOf(it) === 'hob') && (N.ITEMS[it.cat] || {}).sub === 'oven'),
        corner: its.filter((it) => kmOf(it) === 'corner').length,
      },
      dishSinkBetween: between, fridgeOvenAdj: adj, hobUnderWindow: hobWin,
      hobClear: by.hob ? r1(by.hob.val) : 999,
      triSum: by.tri && by.tri.val ? r2(by.tri.val.sum / 100) : null,
      swingHits: by.open && !by.open.ok ? (ch.openBad || []).length : 0,
      wetSockets: wet,
    };
  }
  Rules.facts.kitchen = kitchenFacts;
  const kitchenRules = (p, r, opt) => Rules.check('kitchen', { p, r }, opt);

  /** Pirmas sekų variantas, kuris pašalina taisyklės pažeidimą ir nesukuria block pažeidimų – pritaikomas. */
  function applyFirst(p, r, ruleId, cands, el) {
    // 1 kartas: pažeidimas dingsta ir kitų perspėjimų nepadaugėja; 2 kartas: tik dingsta ir nėra block
    const n0 = Rules.evaluate(Rules.list('kitchen'), kitchenFacts({ p, r })).filter((x) => x.id !== ruleId).length;
    const tried = [];
    for (const runs of cands.slice(0, 40)) {
      const res = K.plan(p, r, { useSeq: true, runs });
      if (!res.items) continue;
      const V = withState(p, r, res, () => Rules.evaluate(Rules.list('kitchen'), kitchenFacts({ p, r })));
      if (V.some((x) => x.id === ruleId) || V.some((x) => x.level === 'block')) continue;
      if (V.length <= n0) { K.apply(p, r, res); return true; }
      tried.push({ res, n: V.length });
    }
    if (tried.length) { tried.sort((a, b) => a.n - b.n); K.apply(p, r, tried[0].res); return true; }
    return false;
  }
  const seqIdx = (runs, pred) => { for (let ri = 0; ri < runs.length; ri++) { const i = runs[ri].seq.findIndex(pred); if (i >= 0) return { ri, i }; } return null; };
  /** Modulio perkėlimo variantai toje pačioje eilėje (artimiausi pirmi). */
  function moveCands(runs, at) {
    const out = [];
    const n = runs[at.ri].seq.length;
    const js = [];
    for (let j = 0; j < n; j++) if (j !== at.i) js.push(j);
    js.sort((a, b) => Math.abs(a - at.i) - Math.abs(b - at.i));
    js.forEach((j) => {
      const R = clone(runs);
      const seq = R[at.ri].seq;
      if (seq[j].c === 'C90' || seq[j].c === 'F') return;
      R[at.ri].seq = Runs.move(seq, at.i, j);
      out.push(R);
    });
    return out;
  }
  const F = Rules.fixes;
  F['kit.redistribute'] = ({ p, r }) => {
    const runs = runsOf(r);
    let changed = false;
    runs.forEach((ru) => {
      if (Runs.check(ru.seq, ru.len, runOpts).ok) return;
      const n = Runs.normalize(ru.seq, ru.len, runOpts);
      if (n.ok) { ru.seq = n.seq; changed = true; }
    });
    if (!changed) return false;
    const res = K.rebuild(p, r, runs);
    return !!res.items;
  };
  const relayout = ({ p, r }, v) => {
    const tries = [{}, { auto: true }];
    for (const o of tries) {
      const res = K.plan(p, r, o);
      if (!res.items) continue;
      const ok = withState(p, r, res, () => !Rules.evaluate(Rules.list('kitchen'), kitchenFacts({ p, r })).some((x) => x.id === v.id));
      if (ok) { K.apply(p, r, res); return true; }
    }
    return false;
  };
  F['kit.addCorner'] = relayout;
  F['kit.relayout'] = relayout;
  F['kit.moveDishNearSink'] = ({ p, r }, v) => {
    const runs = runsOf(r);
    const S = seqIdx(runs, (e) => MOD(e.c).km === 'sink'), W = seqIdx(runs, (e) => MOD(e.c).km === 'dish');
    if (!S || !W) return false;
    const cands = [];
    if (S.ri === W.ri) {
      [S.i + (W.i < S.i ? 0 : 1), S.i + (W.i < S.i ? -1 : 0)].forEach((to) => { const R = clone(runs); R[W.ri].seq = Runs.move(R[W.ri].seq, W.i, to); cands.push(R); });
      moveCands(runs, W).forEach((R) => cands.push(R));
    } else {
      // kita eilė: sukeičiama su to paties pločio lanksčiu moduliu šalia plautuvės
      const seq = runs[S.ri].seq, w = runs[W.ri].seq[W.i].w;
      [S.i - 1, S.i + 1, S.i - 2, S.i + 2].forEach((j) => {
        if (j < 0 || j >= seq.length || !isFlexC(seq[j].c) || Math.abs(seq[j].w - w) > 0.1) return;
        const R = clone(runs);
        const tmp = R[S.ri].seq[j];
        R[S.ri].seq[j] = R[W.ri].seq[W.i];
        R[W.ri].seq[W.i] = tmp;
        cands.push(R);
      });
    }
    return applyFirst(p, r, v.id, cands);
  };
  const moveHobFix = ({ p, r }, v) => {
    const runs = runsOf(r);
    const H = seqIdx(runs, (e) => MOD(e.c).km === 'hob');
    if (!H) return false;
    return applyFirst(p, r, v.id, moveCands(runs, H));
  };
  F['kit.swapHob'] = moveHobFix;
  F['kit.moveHob'] = moveHobFix;
  F['kit.separateFridgeOven'] = ({ p, r }, v) => {
    const runs = runsOf(r);
    const cands = [];
    runs.forEach((ru, ri) => {
      const seq = ru.seq;
      for (let i = 0; i + 1 < seq.length; i++) {
        const a = MOD(seq[i].c), b = MOD(seq[i + 1].c);
        const pair = (a.sub === 'fridge' && b.sub === 'oven') || (a.sub === 'oven' && b.sub === 'fridge');
        if (!pair) continue;
        // įterpiamas lankstus modulis iš tos pačios eilės (artimiausias pirmas), arba orkaitė perkeliama
        const flex = seq.map((e, j) => j).filter((j) => isFlexC(seq[j].c)).sort((x, y) => Math.abs(x - i) - Math.abs(y - i));
        flex.forEach((j) => { const R = clone(runs); R[ri].seq = Runs.move(seq, j, j < i ? i : i + 1); cands.push(R); });
        const ov = a.sub === 'oven' ? i : i + 1;
        moveCands(runs, { ri, i: ov }).forEach((R) => cands.push(R));
      }
    });
    return applyFirst(p, r, v.id, cands);
  };
  F['kit.passage'] = ({ p, r }, v) => {
    if (K.fixPassage(p, r) && !Rules.evaluate(Rules.list('kitchen'), kitchenFacts({ p, r })).some((x) => x.id === v.id)) return true;
    return relayout({ p, r }, v);
  };
  const moveSinkFix = ({ p, r }, v) => {
    const runs = runsOf(r);
    const S = seqIdx(runs, (e) => MOD(e.c).km === 'sink');
    if (!S) return false;
    // plautuvė perkeliama kartu su indaplove (jei ji greta), artimiausi variantai pirmi
    return applyFirst(p, r, v.id, moveCands(runs, S)) || relayout({ p, r }, v);
  };
  F['kit.moveSink'] = moveSinkFix;
  F['kit.sinkToDrain'] = moveSinkFix;
  F['kit.hood'] = ({ p, r }, v) => {
    if (r.kitchen.upper === false) { r.kitchen.upper = true; const res = K.plan(p, r, { useSeq: true }); if (res.items) { K.apply(p, r, res); return true; } }
    return relayout({ p, r }, v);
  };
  F['kit.hobPower'] = ({ p, r }) => {
    const pov = Object.assign({}, r.kitchen.pov || {});
    const hobs = new Set(p.items.filter((it) => it.kg === r.id && kmOf(it) === 'hob').map((it) => it.id));
    let n = 0;
    Object.keys(pov).forEach((key) => { if (hobs.has(key.split(':')[0])) { delete pov[key]; n++; } });
    r.kitchen.pov = pov;
    return n > 0;
  };
  F['kit.movePoint'] = ({ p, r }, v) => {
    const q = v.el;
    if (!q || !r.kitchen) return false;
    const its = p.items.filter((it) => it.kg === r.id);
    const sinks = its.filter((it) => kmOf(it) === 'sink');
    const others = C.Points.room(p, r).filter((x) => x.top && x.pid !== q.key);
    const cand = [];
    its.filter((it) => ['base', 'drawer', 'corner', 'dish'].includes(kmOf(it)) && it.kr === q.role).forEach((it) => {
      const b = backOf(it);
      [-0.25, 0, 0.25].forEach((f) => {
        const pt = [b.p[0] + b.dir[0] * f * b.dm.w, b.p[1] + b.dir[1] * f * b.dm.w];
        if (sinkDist(sinks, pt) < C.Points.WET_MIN) return;
        if (others.some((o) => G.dist([o.x, o.y], pt) < 60)) return;
        cand.push({ pt, d: G.dist(pt, [q.x, q.y]) });
      });
    });
    cand.sort((a, b) => a.d - b.d);
    const pov = Object.assign({}, r.kitchen.pov || {});
    pov[q.key] = cand.length ? { x: r1(cand[0].pt[0]), y: r1(cand[0].pt[1]) } : { ip: true }; // nėra vietos – IP44 rozetė
    r.kitchen.pov = pov;
    return true;
  };

  /** Modulio keitimas kitu (kitas plotis ar tipas): kaimynai persiskirsto, block taisyklės neleidžia. → {ok, why, res} */
  function resizeModule(p, r, it, code, opt = {}) {
    const runs = runsOf(r);
    const ri = runs.findIndex((ru) => ru.role === it.kr);
    if (ri < 0 || it.si == null) return { ok: false, why: tt('Modulis nepriklauso virtuvės linijai.') };
    const M = K.MODS[code];
    if (!M) return { ok: false, why: tt('Nežinomas modulis.') };
    const rs = Runs.resize(runs[ri].seq, it.si, { c: code, w: M.w }, runOpts);
    if (!rs.ok) return { ok: false, why: tt(rs.why) };
    runs[ri].seq = rs.seq;
    const res = K.plan(p, r, { useSeq: true, runs });
    if (!res.items) return { ok: false, why: tt(res.err || 'Nepavyko išdėstyti.') };
    const V = withState(p, r, res, () => Rules.evaluate(Rules.list('kitchen'), kitchenFacts({ p, r })));
    const blk = V.filter((x) => x.level === 'block');
    if (blk.length) return { ok: false, why: tt('Negalima: {m}', { m: blk.map((x) => x.msg).join(' ') }), block: blk };
    if (opt.dry) return { ok: true, res, violations: V };
    K.apply(p, r, res);
    const A = kitchenRules(p, r, { auto: true });
    if (A.log.length) r.kitchen.log = (r.kitchen.log || []).concat(A.log).slice(-20);
    return { ok: true, res, violations: A.violations };
  }
  // pločio / tipo variantai pagal modulio paskirtį
  const ALT = {
    base: ['B30', 'B40', 'B45', 'B60', 'B80', 'B90', 'D40', 'D60', 'D80'], drawer: ['D40', 'D60', 'D80', 'B40', 'B60', 'B80'],
    sink: ['S60', 'S80'], dish: ['W45', 'W60'],
  };
  const altOf = (it) => {
    const c = N.ITEMS[it.cat] || {};
    if (c.km === 'hob') return c.sub === 'oven' ? [] : ['H60D', 'H80D'];
    return ALT[c.km] || [];
  };
  /** Modulio variantai su kainos pokyčiu (tas pats resolve): [{code, name, w, delta, ok, why, on}] */
  function widthOptions(p, r, it) {
    const runs = (r.kitchen && r.kitchen.runs) || [];
    const ru = runs.find((x) => x.role === it.kr);
    const cur = (N.ITEMS[it.cat] || {}).kmCode;
    if (!ru || it.si == null || !cur) return [];
    const price = (seq) => seq.reduce((s, e) => s + (e.c === 'F' ? C.resolve('kitchen-module', { code: 'F', w: e.w }).price : C.resolve('kitchen-module', { code: e.c }).price), 0);
    const p0 = price(ru.seq);
    return altOf(it).map((code) => {
      const M = K.MODS[code];
      if (!M) return null;
      if (code === cur) return { code, name: M.name, w: M.w, delta: 0, ok: true, on: true };
      const rs = Runs.resize(ru.seq, it.si, { c: code, w: M.w }, runOpts);
      return { code, name: M.name, w: M.w, delta: rs.ok ? price(rs.seq) - p0 : null, ok: !!rs.ok, why: rs.ok ? null : tt(rs.why) };
    }).filter(Boolean);
  }

  /* ================= Spinta ================= */
  Rules.facts.wardrobe = (T) => { const cfg = T && T.cat ? P.wardrobeCfg(T) : T; return P.families.wardrobe.facts(C.resolve('wardrobe', cfg)); };
  F['wr.depth'] = (T) => {
    const min = (Rules.byId('R-WR-DEPTH').params || {}).min || 60;
    if (T && T.cat) { if ((N.ITEMS[T.cat] || {}).wrShape === 'corner') T.wr = Object.assign({}, T.wr, { dep: min }); else T.d = min; } else T.d = min;
    return true;
  };
  F['wr.rail'] = (T) => {
    const cfg = T && T.cat ? P.wardrobeCfg(T) : T;
    const res = C.resolve('wardrobe', cfg);
    const real = res.modules.filter((m) => !m.filler);
    if (!real.length) return false;
    const best = real.slice().sort((a, b) => b.w - a.w)[0];
    const fills = real.map((m) => m.fill);
    fills[best.i] = 'rail';
    if (T.cat) T.wr = Object.assign({}, T.wr, { fills }); else T.fills = fills;
    return true;
  };
  const fl5 = (v) => Math.floor(v / 5 + 1e-6) * 5;
  /** Įdeda spintą prie ilgiausios patalpos sienos. */
  function placeWardrobe(p, r, cfg0) {
    const ie = K.innerEdges(p, r);
    const e = ie.E.slice().sort((a, b) => b.W - a.W)[0];
    const cfg = Object.assign({}, cfg0 || {});
    const c = P.wrCfg(cfg);
    if (!cfg0 || cfg0.w == null) c.w = Math.max(80, Math.min(240, fl5(e.W - 20)));
    const it = P.wardrobeItem(c, { id: N.uid('i'), level: r.level, x: 0, y: 0, rot: 0 });
    const dm = N.itemDims(it);
    const dep = c.shape === 'corner' ? dm.d : dm.d;
    const s = c.shape === 'corner' ? dm.w / 2 : e.W / 2;
    const pos = K.SP(e, s, dep / 2);
    it.x = r1(pos[0]); it.y = r1(pos[1]);
    it.rot = Math.round((Math.atan2(-e.nIn[0], e.nIn[1]) * 180) / Math.PI * 1000) / 1000;
    p.items.push(it);
    return it;
  }
  /** Spintos parametro keitimas (daiktas atnaujinamas vietoje). */
  function setWardrobe(it, patch) {
    const cfg = Object.assign(P.wardrobeCfg(it), patch);
    if (patch.fill) cfg.fills = null;
    const keep = { id: it.id, level: it.level, x: it.x, y: it.y, rot: it.rot };
    Object.keys(it).forEach((k) => delete it[k]);
    P.wardrobeItem(cfg, Object.assign(it, keep));
    return it;
  }
  /** Spintos variantai su kainos pokyčiu ir block draudimais: {shape:[…], door:[…], fill:[…], d:[…]} */
  function wardrobeOptions(it) {
    const cfg = P.wardrobeCfg(it);
    const p0 = C.resolve('wardrobe', cfg).price;
    const opt = (patch) => {
      const c2 = Object.assign({}, cfg, patch, patch.fill ? { fills: null } : {});
      const res = C.resolve('wardrobe', c2);
      const blk = res.violations.filter((v) => v.level === 'block');
      return { delta: res.price - p0, ok: !blk.length, why: blk.map((v) => v.msg).join(' ') };
    };
    const W = P.WR;
    return {
      cfg, price: p0,
      shape: Object.keys(W.shapes).map((k) => Object.assign({ k, name: W.shapes[k], on: cfg.shape === k }, opt({ shape: k, w2: cfg.w2 || 180 }))),
      door: Object.keys(W.doors).map((k) => Object.assign({ k, name: W.doors[k].name, on: cfg.door === k }, opt({ door: k }))),
      fill: Object.keys(W.fills).map((k) => Object.assign({ k, name: W.fills[k].name, on: cfg.fill === k && !cfg.fills }, opt({ fill: k }))),
      d: [55, 60, 65].map((k) => Object.assign({ k, name: k + ' cm', on: Math.round(cfg.d) === k }, opt({ d: k }))),
    };
  }

  /* ================= Gamintojų šeimos (IKEA METOD, PAX; GRK-25/26) ================= */
  const FAMS = C.Families;
  if (FAMS) FAMS.defineItems();
  const famCfg = (T) => (T && T.cat ? Object.assign({ family: N.ITEMS[T.cat].family }, P.families[N.ITEMS[T.cat].family].cfgOf(T)) : T);
  Rules.facts.family = (T) => { const c = famCfg(T); return C.resolve(c.family, c).facts; };
  // pataisymas keičia konfigūraciją; plano daiktui – perskaičiuojami matmenys (id ir vieta lieka)
  const famPatch = (T, fn) => {
    const c = famCfg(T);
    fn(c);
    if (T && T.cat) { const keep = { id: T.id, level: T.level, x: T.x, y: T.y, rot: T.rot }; FAMS.itemFor(c.family, c, Object.assign(T, keep)); }
    else Object.assign(T, c);
    return true;
  };
  F['fam.snapWidths'] = (T) => famPatch(T, (c) => { delete c.modules; delete c.frames; });
  F['fam.depth60'] = (T) => famPatch(T, (c) => { if (c.modules) c.modules.forEach((m) => { if (['sink', 'hob', 'dw'].includes(m.t)) m.d = 60; }); c.depth = c.depth === 37 && !c.modules ? 60 : c.depth; });
  F['fam.wallGap'] = (T) => famPatch(T, (c) => { const min = (Rules.byId('R-METOD-WALLGAP').params || {}).min || 50; c.wallZ = 90 + min; });
  F['fam.hinged'] = (T) => famPatch(T, (c) => { c.door = 'FORSAND'; delete c.frames; });
  F['fam.no75'] = (T) => famPatch(T, (c) => { delete c.frames; });
  F['fam.lowFrame'] = (T) => famPatch(T, (c) => { c.height = 201; });
  /** Šeimos variantai patalpai: sienos ilgis – ilgiausia vidinė siena, lubos – aukšto aukštis. */
  function familyContext(p, r) {
    const ie = K.innerEdges(p, r);
    const e = ie.E.slice().sort((a, b) => b.W - a.W)[0];
    const lv = (N.getLevel(p, r.level) || { height: 270 }).height || 270;
    return { e, L: Math.floor(e.W / 5) * 5, ceil: lv, L2: e.convB && e.next ? Math.floor(e.next.W / 5) * 5 : 0 };
  }
  // siūlomas ilgis: virtuvė ≤ 480 cm, spinta ≤ 300 cm (ilgiausia siena gali būti visa svetainės siena); keičiama ±10 cm skydelyje
  const famLen = (id, L) => Math.min(L, KITCHEN_FAM(id) ? 480 : 300);
  function familyVariants(p, r, id) { if (serOf(id)) return seriesVariants(serOf(id)); const X = familyContext(p, r); return FAMS.variants(id, { L: famLen(id, X.L), ceil: X.ceil, L2: X.L2 }); }
  /** Įdeda šeimos variantą prie ilgiausios sienos. */
  function placeFamily(p, r, id, cfg) {
    const X = familyContext(p, r);
    const it = FAMS.itemFor(id, Object.assign({ L: famLen(id, X.L), ceil: X.ceil }, cfg), { id: N.uid('i'), level: r.level, x: 0, y: 0, rot: 0 });
    // kampinė (L) – į sienos B galą (kampas su kita siena); kitaip – sienos viduryje
    const corner = it.pf && it.pf.shape === 'corner';
    const pos = corner ? K.SP(X.e, X.e.W - it.w / 2, it.d / 2) : K.SP(X.e, Math.min(X.e.W, it.w) / 2 + Math.max(0, (X.e.W - it.w) / 2), it.d / 2);
    it.x = r1(pos[0]); it.y = r1(pos[1]);
    it.rot = Math.round((Math.atan2(-X.e.nIn[0], X.e.nIn[1]) * 180) / Math.PI * 1000) / 1000;
    p.items.push(it);
    return it;
  }
  const FAM_ROOMS = { 'ikea-metod': new Set(['kitchen', 'living', 'dining']), 'ikea-pax': WR_ROOMS0() };
  function WR_ROOMS0() { return new Set(['bedroom', 'kids', 'wardrobe', 'hall', 'corridor', 'office', 'room']); }
  const famRooms = (id) => FAM_ROOMS[id] || new Set((N.PRODUCT_FAMILIES[id] && N.PRODUCT_FAMILIES[id].rooms) || []);
  const KITCHEN_FAM = (id) => ['kitchen', 'run', 'perMeter'].includes((N.PRODUCT_FAMILIES[id] || {}).kind);
  const LAYOUT_KEYS = new Set(['tall', 'L', 'wall', 'depth', 'height', 'door', 'material']);
  /** Gyva peržiūra: tas pats 3D modelis ir parametrai kaip plane (parts3d N.itemPreview). */
  // peržiūros daiktai: pirmasis skydelyje rodomas sukamame 3D (N.itemViewer, vienas bendras WebGL kontekstas), kiti – paveikslėliai
  const VIEW = new Map();
  let viewSeq = 0;
  const previewImg = (it0, px) => {
    const it = it0 && (it0.cat === 'pf-pax' || it0.cat === 'pf-pax-l') ? Object.assign({}, it0, { __open: true }) : it0; // spinta – atidaryta, kad matytųsi vidus
    const url = N.itemPreview ? N.itemPreview(it, px || 240) : null;
    if (!url) return '';
    const k = String(++viewSeq);
    VIEW.set(k, { it, px: px || 240 });
    if (VIEW.size > 20) VIEW.delete(VIEW.keys().next().value);
    return `<div class="ma-viewer" data-maview="${k}" title="${esc(tt('Tempkite – sukti, ratukas – artinti'))}" style="max-width:${px || 240}px;border:1px solid var(--line,#e3e5e8);border-radius:8px;background:#fafaf8;margin:4px 0 8px"><img class="ma-prev" alt="" src="${url}" style="display:block;width:100%;border-radius:8px"></div>`;
  };
  /** Po skydelio perpiešimo: pirmas peržiūros langas – sukamas 3D; nėra – peržiūra uždaroma (WebGL kontekstas atlaisvinamas). */
  function mountViewer() {
    if (!N.itemViewer || typeof document === 'undefined') return;
    const host = document.querySelector('#pb .ma-viewer');
    const V = host && VIEW.get(host.dataset.maview);
    if (!V) { N.itemViewer.close(); return; }
    if (N.itemViewer.mount(host, V.it, V.px)) { const im = host.querySelector('img.ma-prev'); if (im) im.style.display = 'none'; }
  }
  /* ---------- PAX 3D: karkasai, vidaus organizatorius pagal sekcijas, durys (atidaryta peržiūroje) ---------- */
  const MATC = new Map();
  const T3 = () => window.THREE;
  const mat3 = (hex, o) => { const k = hex + JSON.stringify(o || {}); if (!MATC.has(k)) MATC.set(k, new (T3().MeshStandardMaterial)(Object.assign({ color: hex, roughness: 0.7, metalness: 0 }, o || {}))); return MATC.get(k); };
  const box3 = (g, m, x0, y0, z0, x1, y1, z1) => { const T = T3(); const me = new T.Mesh(new T.BoxGeometry(Math.max(0.002, x1 - x0), Math.max(0.002, y1 - y0), Math.max(0.002, z1 - z0)), m); me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); me.castShadow = true; me.receiveShadow = true; g.add(me); return me; };
  N.FURN_EXT = N.FURN_EXT || {};
  /** PAX karkasų eilė 3D: frames [{w (cm), fill}], w – visas plotis (m); open – be durų (peržiūroje matosi vidus). */
  function paxRun3d(g, frames, w, d, h, col, open) {
    const tot = frames.reduce((a, f) => a + f.w, 0) || 1, k = w / (tot / 100);
    const body = mat3('#f2f1ec'), inner = mat3('#e8e5de'), metal = mat3('#a7abb0', { metalness: 0.6, roughness: 0.35 }), wire = mat3('#8d9196', { metalness: 0.5, roughness: 0.4 }), dr = mat3('#f6f5f1');
    const t = 0.018, z0 = -d / 2, z1 = d / 2 - 0.02;
    box3(g, inner, -w / 2, 0, z0, w / 2, h, z0 + 0.008); // nugara
    let x = -w / 2;
    frames.forEach((f) => {
      const fw = (f.w / 100) * k, xa = x, xb = x + fw;
      box3(g, body, xa, 0, z0, xa + t, h, z1); box3(g, body, xb - t, 0, z0, xb, h, z1); // šonai
      box3(g, body, xa, 0, z0, xb, 0.1, z1); box3(g, body, xa, h - t, z0, xb, h, z1); // cokolis, viršus
      const S = (N.Core.Families.PAX_FILL || {})[f.fill] || {};
      const ia = xa + t, ib = xb - t;
      const yTop = h - t;
      let yBot = 0.1;
      // stalčiai ir krepšiai – apačioje, lentynos – viršuje, skersiniai – tarp jų
      for (let i = 0; i < (S.drawers || 0); i++) { const y = yBot + i * 0.2; box3(g, dr, ia + 0.004, y + 0.01, z1 - 0.03, ib - 0.004, y + 0.19, z1 - 0.012); box3(g, metal, (ia + ib) / 2 - 0.06, y + 0.12, z1 - 0.012, (ia + ib) / 2 + 0.06, y + 0.13, z1); }
      yBot += (S.drawers || 0) * 0.2;
      for (let i = 0; i < (S.baskets || 0); i++) { const y = yBot + i * 0.22 + 0.02; box3(g, wire, ia + 0.01, y, z0 + 0.04, ib - 0.01, y + 0.012, z1 - 0.03); box3(g, wire, ia + 0.01, y, z1 - 0.04, ib - 0.01, y + 0.14, z1 - 0.03); }
      yBot += (S.baskets || 0) * 0.22;
      const nSh = S.shelves || 0;
      for (let i = 0; i < nSh; i++) { const y = yTop - 0.32 - i * (nSh > 2 ? 0.34 : 0.4); if (y > yBot + 0.05) box3(g, body, ia, y, z0 + 0.01, ib, y + t, z1 - 0.01); }
      const nR = S.rails || 0;
      for (let i = 0; i < nR; i++) { const y = nR > 1 ? (i ? h - 0.42 : 1.0) : h - 0.42; if (y > yBot + 0.05) box3(g, metal, ia, y - 0.012, -0.012, ib, y + 0.012, 0.012); }
      x = xb;
    });
    // durys: plane uždarytos, peržiūroje (open) – nerodomos, kad matytųsi vidus
    if (!open) {
      const doorM = mat3(col || '#f4f3ef');
      const n = Math.max(1, Math.round((tot / 100) / 0.5));
      for (let i = 0; i < n; i++) { const xa = -w / 2 + (w * i) / n, xb = -w / 2 + (w * (i + 1)) / n; box3(g, doorM, xa + 0.002, 0.02, d / 2 - 0.02, xb - 0.002, h - 0.01, d / 2); box3(g, metal, (i % 2 ? xa + 0.04 : xb - 0.05), h * 0.45, d / 2, (i % 2 ? xa + 0.05 : xb - 0.04), h * 0.6, d / 2 + 0.02); }
    }
  }
  const paxRes = (it, cat) => C.resolve('ikea-pax', it && it.pf ? famCfg(Object.assign({}, it, { cat })) : { family: 'ikea-pax' });
  N.FURN_EXT.paxSystem = (g, w, d, h, col, def, it) => {
    const r = paxRes(it, 'pf-pax');
    const frames = r.sections && r.sections.length ? r.sections : [{ w: w * 100, fill: 'rail' }];
    paxRun3d(g, frames, w, d, h, col, (it && it.__open) || r.cfg.door === 'open');
  };
  /** Kampinė PAX (L) 3D: kraštinė A palei galinę sieną (su kampiniu moduliu), kraštinė B – dešinėje, pasukta (kaip „wardrobeL“). */
  N.FURN_EXT.paxSystemL = (g, w, d, h, col, def, it) => {
    const r = paxRes(it, 'pf-pax-l');
    const T = T3(), dep = ((r.cfg.depth || 58) + 2) / 100;
    const nA = (r.legs && r.legs.A.length) || 0, S = r.sections || [];
    const fa = [{ w: dep * 100, fill: 'shelves' }].concat(S.slice(0, nA)), fb = S.slice(nA);
    const open = (it && it.__open) || r.cfg.door === 'open';
    const ga = new T.Group(); paxRun3d(ga, fa, w, dep, h, col, open); ga.position.z = -d / 2 + dep / 2; g.add(ga);
    if (fb.length) { const lb = d - dep; const gb = new T.Group(); paxRun3d(gb, fb, lb, dep, h, col, open); gb.rotation.y = -Math.PI / 2; gb.position.set(w / 2 - dep / 2, 0, -d / 2 + dep + lb / 2); g.add(gb); }
  };
  /* ---------- KAT serijų konfigūratorius (S5 katalogo eilutės, be antros kainų kopijos): forma × audinys ---------- */
  const SERIES = [
    { id: 'kat:KIVIK', name: 'Sofa – IKEA KIVIK (forma × audinys)', re: /IKEA KIVIK/, rooms: ['living', 'office', 'room', 'bedroom', 'kids'] },
    { id: 'kat:VIMLE', name: 'Sofa – IKEA VIMLE (forma × audinys)', re: /IKEA VIMLE/, rooms: ['living', 'office', 'room'] },
  ];
  const serOf = (id) => SERIES.find((x) => x.id === id) || null;
  const serOfItem = (it) => { const c = it && N.ITEMS[it.cat]; return c && c.kat && c.kat.vars ? SERIES.find((S) => S.re.test(c.name)) || null : null; };
  /** Serijos formos (katalogo daiktai) ir audiniai (jų KAT variantai su kainomis) – tiesiai iš N.ITEMS / N.KAT. */
  function seriesForms(S) {
    return Object.keys(N.ITEMS).filter((cat) => { const c = N.ITEMS[cat]; return /^KAT-/.test(cat) && c.kat && c.kat.vars && S.re.test(c.name); }).map((cat) => {
      const c = N.ITEMS[cat], tail = c.name.replace(/^.*IKEA (KIVIK|VIMLE)/, '').replace(/^[ ,]+/, '').trim();
      return { cat, name: c.name, form: (/^Kampinė/.test(c.name) ? tt('kampinė (L)') + (tail ? ', ' : '') : '') + (tail || tt('be priedų')), fabrics: c.kat.vars.map((v) => ({ hex: v.hex, label: v.color, id: v.id })) };
    });
  }
  const serPrice = (cat, hex) => (N.catalogQuote ? N.catalogQuote(cat, { color: hex }) : C.itemQuote(null, { id: '§', cat, color: hex }));
  function seriesVariants(S) {
    const F = seriesForms(S), out = [];
    F.forEach((f) => {
      const fb = f.fabrics.map((x) => Object.assign({ price: serPrice(f.cat, x.hex) }, x)).sort((a, b) => a.price - b.price);
      if (fb[0]) out.push({ key: f.cat + '|' + fb[0].hex, label: f.form + ' – ' + fb[0].label, cfg: { cat: f.cat, color: fb[0].hex }, price: fb[0].price, len: N.ITEMS[f.cat].w, missing: false });
    });
    if (F[0] && F[0].fabrics.length > 1) { const x = F[0].fabrics[F[0].fabrics.length - 1]; out.push({ key: F[0].cat + '|' + x.hex, label: F[0].form + ' – ' + x.label, cfg: { cat: F[0].cat, color: x.hex }, price: serPrice(F[0].cat, x.hex), len: N.ITEMS[F[0].cat].w, missing: false }); }
    return out.sort((a, b) => a.price - b.price).slice(0, 5);
  }
  function placeSeries(p, r, cfg) {
    const X = familyContext(p, r), dm = N.itemDims({ cat: cfg.cat });
    const it = { id: N.uid('i'), level: r.level, cat: cfg.cat, color: cfg.color, x: 0, y: 0, rot: 0 };
    const pos = K.SP(X.e, X.e.W / 2, dm.d / 2 + 5);
    it.x = r1(pos[0]); it.y = r1(pos[1]);
    it.rot = Math.round((Math.atan2(-X.e.nIn[0], X.e.nIn[1]) * 180) / Math.PI * 1000) / 1000;
    p.items.push(it);
    return it;
  }
  /** Konfigūratorius pasirinktam serijos daiktui: forma ir audinys su kainos pokyčiu ir gyva peržiūra. */
  function seriesPanel(app, it) {
    const S = serOfItem(it);
    if (!S) return '';
    const F = seriesForms(S), cur = F.find((f) => f.cat === it.cat), p0 = serPrice(it.cat, it.color);
    const curFab = cur && (cur.fabrics.find((x) => x.hex === it.color) || cur.fabrics[0]);
    let h = `<div class="ma-ser"><h3>${esc(tt('Konfigūratorius: {n}', { n: S.name.replace(/ \(.*$/, '') }))}</h3>${previewImg(it, 240)}<h3>${esc(tt('Forma'))}</h3><div class="ma-opts">${F.map((f) => { const fab = f.fabrics.find((x) => curFab && x.label === curFab.label) || f.fabrics[0]; const pr = serPrice(f.cat, fab.hex); return `<button class="btn sm${f.cat === it.cat ? ' on' : ''}" data-maser="form" data-v="${esc(f.cat)}" data-c="${esc(fab.hex)}">${esc(f.form)}<small>${f.cat === it.cat ? esc(tt('dabar')) : esc(dEur(pr - p0))}</small></button>`; }).join('')}</div>`;
    if (cur) h += `<h3>${esc(tt('Audinys'))}</h3><div class="ma-opts">${cur.fabrics.map((x) => { const pr = serPrice(it.cat, x.hex), on = x.hex === it.color; return `<button class="btn sm${on ? ' on' : ''}" data-maser="fabric" data-v="${esc(x.hex)}"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${esc(x.hex)};border:1px solid #0003"></i> ${esc(x.label)}<small>${on ? esc(tt('dabar')) : esc(dEur(pr - p0))}</small></button>`; }).join('')}</div>`;
    return h + `<p class="mu" style="font-size:11px">${esc(tt('Kainos – katalogo eilutės ({id}); ta pati kaina sąmatoje.', { id: (curFab && curFab.id) || it.cat }))}</p></div>`;
  }

  function familyBlock(app, r) {
    const p = app.p, ids = Object.keys(N.PRODUCT_FAMILIES || {}).filter((id) => famRooms(id).has(r.type) || (KITCHEN_FAM(id) && K.eligible(p, r)))
      .concat(SERIES.filter((S) => S.rooms.includes(r.type) && seriesForms(S).length).map((S) => S.id));
    const famName = (id) => (serOf(id) ? serOf(id).name : N.PRODUCT_FAMILIES[id].name);
    if (!ids.length) return '';
    const S = app._maFam && app._maFam.room === r.id ? app._maFam : null, open = S ? S.id : null;
    let h = `<div class="ma-fam"><h3>${esc(tt('Gamintojų šeimos'))}</h3><div class="ma-opts">${ids.map((id) => `<button class="btn sm${open === id ? ' on' : ''}" data-mafam="${esc(id)}">${esc(tt(famName(id)))}</button>`).join('')}</div>`;
    if (open) {
      const V = familyVariants(p, r, open);
      if (!V.length) h += `<p class="mu">${esc(tt('Šioje patalpoje variantų pagal šeimos taisykles nėra (per trumpa siena arba per žemos lubos).'))}</p>`;
      const sel = V.find((v) => v.key === S.prev) || V[0];
      if (sel) h += `<div class="ma-prevbox" data-maprevof="${esc(sel.key)}">${previewImg(serOf(open) ? { id: '§prev', cat: sel.cfg.cat, color: sel.cfg.color } : FAMS.itemFor(open, sel.cfg), 260)}<p class="mu" style="font-size:11px;margin:-4px 0 6px">${esc(tt('Peržiūra: {v}', { v: tt(sel.label) }))}</p></div>`;
      h += V.map((v, i) => `<div class="ma-rule warn" style="align-items:center"><span><b style="background:#2d7ff9">${i + 1}</b> ${esc(tt(v.label))} · ${Math.round(v.len)} cm · <b style="background:none;color:inherit;padding:0">${eur(v.price)}</b>${v.missing ? ` <span class="mu">(${esc(tt('dalis – trūksta kainos'))})</span>` : ''}</span><button class="btn sm${sel && sel.key === v.key ? ' on' : ''}" data-maprev="${esc(v.key)}">${esc(tt('Peržiūra'))}</button><button class="btn sm" data-mafamadd="${esc(open)}|${esc(v.key)}">${esc(tt('Dėti'))}</button></div>`).join('');
      const M = N.PRODUCT_FAMILIES_META || {};
      h += `<p class="mu" style="font-size:11px">${esc(tt('Kainos – lapas „Produktų šeimos“ (rev {r}, {d}); prietaisai neįskaičiuoti; kurių kainos lape nėra – „Trūksta kainos“.', { r: M.revision, d: M.read }))}</p>`;
    }
    return h + '</div>';
  }
  /** METOD modulių eilė ranka: modulis perkeliamas, suma nesikeičia (core/runs.js move). */
  function reorderFamily(it, from, to) {
    const c = famCfg(it), r = C.resolve(c.family, c);
    const mods = r.modules.map((m) => Object.assign({}, m));
    if (from < 0 || from >= mods.length || to < 0 || to >= mods.length || from === to) return false;
    const before = Runs.sum(mods);
    c.modules = Runs.move(mods, from, to);
    if (Math.abs(Runs.sum(c.modules) - before) > 0.01) return false;
    c.keepModules = true;
    const keep = { id: it.id, level: it.level, x: it.x, y: it.y, rot: it.rot };
    FAMS.itemFor(c.family, c, Object.assign(it, keep));
    return true;
  }
  const MOD_NAME = { base: 'spintelė', sink: 'plautuvė', hob: 'kaitlentė', dw: 'indaplovė', tall: 'aukšta', filler: 'užpildas' };
  function moduleStrip(r) {
    const tot = r.modules.reduce((a, m) => a + m.w, 0) || 1;
    return `<h3>${esc(tt('Modulių eilė'))}</h3><p class="mu" style="font-size:11.5px">${esc(tt('Tempkite modulį arba spauskite ◀ ▶ – linijos ilgis nesikeičia.'))}</p><div class="ma-strip" style="display:flex;gap:2px;margin:4px 0 8px">${r.modules.map((m, i) => `<div draggable="true" data-mastrip="${i}" title="${esc(tt(MOD_NAME[m.t] || m.t))} ${m.w} cm" style="flex:${m.w / tot} 1 0;min-width:22px;border:1px solid #9aa0a6;border-radius:4px;padding:2px 1px;text-align:center;font-size:10px;cursor:grab;background:${m.t === 'sink' ? '#dcebf7' : m.t === 'hob' ? '#f7e1d6' : m.t === 'dw' ? '#e3f1e2' : m.t === 'tall' ? '#ecebf6' : '#f6f6f3'}">${esc(tt(MOD_NAME[m.t] || m.t))}<br>${m.w}<br><button class="btn sm" style="padding:0 3px;font-size:10px" data-mamv="${i}|-1" ${i ? '' : 'disabled'}>◀</button><button class="btn sm" style="padding:0 3px;font-size:10px" data-mamv="${i}|1" ${i < r.modules.length - 1 ? '' : 'disabled'}>▶</button></div>`).join('')}</div>`;
  }
  function familyPanel(app, it) {
    const c = famCfg(it), r = C.resolve(c.family, c), F0 = N.PRODUCT_FAMILIES[c.family];
    const opt = (key, vals, names) => `<div class="ma-opts">${vals.map((v, i) => { const c2 = Object.assign({}, c, { [key]: v }); if (LAYOUT_KEYS.has(key)) { delete c2.modules; delete c2.frames; } const r2 = C.resolve(c.family, c2); const blk = r2.violations.filter((x) => x.level === 'block'); const on = c[key] === v; return `<button class="btn sm${on ? ' on' : ''}" data-mapf="${esc(key)}" data-v="${esc(String(v))}" ${blk.length ? `disabled title="${esc(blk.map((x) => x.msg).join(' '))}"` : ''}>${esc(names ? names[i] : String(v))}<small>${on ? esc(tt('dabar')) : esc(dEur(r2.price - r.price))}</small></button>`; }).join('')}</div>`;
    let h = `<div><h2>${esc(tt(F0.name))}</h2>${previewImg(it, 260)}<div class="kpi"><div class="hi"><b>${eur(r.price)}</b><span>${esc(tt('su montavimu'))}</span></div><div><b>${r.modules.filter((m) => m.t !== 'filler').length}</b><span>${esc(tt('modulių'))}</span></div><div><b>${r1(r.facts.len / 100).toString().replace('.', ',')} m</b><span>${esc(tt('ilgis'))}</span></div></div>`;
    const len = (vals) => `<div class="row"><button class="btn sm" data-mapf="L" data-v="${Math.max(60, (c.L || r.facts.len) - 10)}">−10 cm</button><button class="btn sm" data-mapf="L" data-v="${(c.L || r.facts.len) + 10}">+10 cm</button></div>`;
    if (c.family === 'ikea-metod') {
      const fr = Object.keys(F0.params.fronts.values);
      h += moduleStrip(r);
      h += `<h3>${esc(tt('Fasadai'))}</h3>${opt('line', fr)}<h3>${esc(tt('Sieninių spintelių aukštis'))}</h3>${opt('wallH', F0.params.wallHeights.values.concat([0]), F0.params.wallHeights.values.map((x) => x + ' cm').concat([tt('be sieninių')]))}<h3>${esc(tt('Aukšta spinta'))}</h3>${opt('tall', [false, true], [tt('nėra'), tt('yra')])}`;
    } else if (c.family === 'ikea-pax') {
      const dr = Object.keys(F0.params.doors.values).concat(['sliding', 'open']);
      h += `<h3>${esc(tt('Durys'))}</h3>${opt('door', dr, dr.map((x) => (x === 'sliding' ? tt('stumdomos') : x === 'open' ? tt('atvira') : x)))}<h3>${esc(tt('Karkaso aukštis ir gylis'))}</h3>${opt('height', F0.params.frameHeights.values, F0.params.frameHeights.values.map((x) => x + ' cm'))}${opt('depth', F0.params.frameDepths.values, F0.params.frameDepths.values.map((x) => x + ' cm'))}<h3>${esc(tt('Vidus'))}</h3>${opt('interior', ['rail', 'shelves', 'baskets'], [tt('skersiniai'), tt('lentynos'), tt('krepšiai')])}`;
      // vidaus organizatorius kiekvienai sekcijai (karkasui): kaina šalia kiekvieno varianto
      const PF = FAMS.PAX_FILL || {};
      h += `<h3>${esc(tt('Sekcijų vidus'))}</h3>` + (r.sections || []).map((sec, i) => `<div class="ma-opts" data-masec="${i}"><span class="mu" style="font-size:11.5px;align-self:center;min-width:64px">${i + 1}. ${sec.w} cm</span>${Object.keys(PF).map((f) => { const c2 = Object.assign({}, c, { sections: r.sections.map((x) => x.fill) }); c2.sections[i] = f; const r2 = C.resolve(c.family, c2); const on = sec.fill === f; return `<button class="btn sm${on ? ' on' : ''}" data-mapsec="${i}|${esc(f)}">${esc(tt(PF[f].name))}<small>${on ? esc(tt('dabar')) : esc(dEur(r2.price - r.price))}</small></button>`; }).join('')}</div>`).join('');
    } else if (F0.kind === 'run') {
      h += `<h3>${esc(tt('Spintelės'))}</h3>${opt('wall', [false, true], [tt('tik apatinės'), tt('su pakabinamomis')])}${F0.params.tallWidth ? opt('tall', [false, true], [tt('be aukštos'), tt('su aukšta')]) : ''}<h3>${esc(tt('Ilgis'))}</h3>${len()}`;
    } else if (F0.kind === 'perMeter') {
      h += `<h3>${esc(tt('Medžiaga'))}</h3>${opt('material', F0.params.material.values)}<h3>${esc(tt('Ilgis'))}</h3>${len()}`;
    }
    h += rulesHTML(r.violations, 'family', Rules.list('family').length);
    h += `<details><summary>${esc(tt('Kainos eilutės ({n})', { n: r.lines.length }))}</summary><table style="width:100%;font-size:12px">${r.lines.map((l) => `<tr><td>${esc(l.name)}${l.qty !== 1 ? ' × ' + r2(l.qty) : ''}${l.src === 'est' ? ` <span class="mu">(${esc(tt('prielaida – tikslinama'))})</span>` : l.src === 'missing' ? ` <span class="mu">(${esc(tt('trūksta kainos'))})</span>` : ''}</td><td style="text-align:right">${l.src === 'missing' ? '—' : eur(l.t)}</td></tr>`).join('')}</table></details></div>`;
    return h;
  }
  // tempimas modulių eilėje (HTML5 drag & drop) → reorderFamily
  if (typeof document !== 'undefined') {
    let dragFrom = null;
    document.addEventListener('dragstart', (e) => { const el = e.target.closest && e.target.closest('[data-mastrip]'); if (!el) return; dragFrom = +el.dataset.mastrip; try { e.dataTransfer.setData('text/plain', String(dragFrom)); } catch (er) { /* naršyklė gali neleisti dataTransfer – tempimas veikia ir be jo */ } });
    document.addEventListener('dragover', (e) => { if (dragFrom != null && e.target.closest && e.target.closest('[data-mastrip]')) e.preventDefault(); });
    document.addEventListener('drop', (e) => {
      const el = e.target.closest && e.target.closest('[data-mastrip]');
      if (!el || dragFrom == null) return;
      e.preventDefault();
      const to = +el.dataset.mastrip, A0 = N.App, it = A0 && A0.sel && A0.sel.kind === 'item' ? A0.selObj() : null;
      const from = dragFrom; dragFrom = null;
      if (it && !A0.locked && reorderFamily(it, from, to)) A0.commit();
    });
  }

  /** Išklotinė (drawings.js): gamintojų virtuvės daiktas → atskiri moduliai (kitchen.js modulių fasadų piešimas, matmenų grandinės).
      a–b – daikto intervalas sienos išklotinėje; right – išklotinės x kryptis plane. Grąžina [{it, c, a, b}] arba null. */
  function elevModules(it, a, b, right) {
    const c0 = N.ITEMS[it.cat];
    if (!c0 || !c0.family || !P.families[c0.family]) return null;
    const kind = (N.PRODUCT_FAMILIES[c0.family] || {}).kind;
    if (kind !== 'kitchen' && kind !== 'run') return null;
    const c = famCfg(it), r = C.resolve(c.family, c);
    const mods = r.modules.filter((m) => m.w > 0);
    const len = mods.reduce((s2, m) => s2 + m.w, 0);
    if (!len) return null;
    const dir = G.rot([1, 0], ((it.rot || 0) * Math.PI) / 180), rev = dot(dir, right) < 0;
    const seq = rev ? mods.slice().reverse() : mods.slice();
    const k = (b - a) / len, wallZ = c.wallZ || 145, wallH = c.wallH === 0 ? 0 : c.wallH || (c.wall ? 72 : 0);
    const out = [];
    const mk = (km, sub, x0, x1, z, h, model) => ({ it: { id: it.id + '§' + out.length, cat: it.cat, w: x1 - x0, d: 60, h, z, color: it.color, level: it.level }, c: { model: model || 'kmBase', km, sub, z, name: c0.name }, a: x0, b: x1 });
    let x = a, top0 = null, top1 = null;
    seq.forEach((m) => {
      const x0 = x, x1 = x + m.w * k; x = x1;
      const KM = { base: 'base', sink: 'sink', hob: 'hob', dw: 'dish', filler: 'filler', tall: 'tall' }[m.t] || 'base';
      out.push(mk(KM, m.t === 'hob' ? 'oven' : m.t === 'tall' ? 'store' : null, x0, x1, 0, m.t === 'tall' ? (c.tallH || 220) : 87));
      if (m.t !== 'tall') { top0 = top0 == null ? x0 : Math.min(top0, x0); top1 = top1 == null ? x1 : Math.max(top1, x1); }
      if (wallH && m.t === 'hob') out.push(mk('hood', 'wall', x0, x1, wallZ + 10, Math.max(40, wallH - 10), 'kmHood'));
      else if (wallH && m.t !== 'tall' && m.t !== 'filler') out.push(mk('upper', null, x0, x1, wallZ, wallH, 'kmUpper'));
    });
    if (top0 != null) out.push(mk('top', null, top0, top1, 87, 3, 'kmTop'));
    return out;
  }

  /* ================= Patalpa: praėjimai ================= */
  Rules.facts.room = ({ p, r }) => {
    const iss = N.FurnCheck ? N.FurnCheck.compute(p, r.level).filter((x) => x.room === r.id && (x.kind === 'pass' || x.kind === 'reach')) : [];
    return { passIssues: iss.length, passMsg: iss.map((x) => x.msg).join('; '), issues: iss };
  };
  F['int.moveFurniture'] = ({ p, r }) => {
    const cnt = () => Rules.facts.room({ p, r }).passIssues;
    if (!cnt()) return false;
    // durų taškai patalpoje; arčiausiai durų stovintys baldai perkeliami pirmiausia
    const g = N.levelGeom(p, r.level);
    const doors = g.openings.filter((x) => x.wall && x.o.kind !== 'window' && (x.wall.rooms || []).includes(r.id)).map((x) => N.openingFrame(x).c);
    const dDoor = (it) => (doors.length ? Math.min(...doors.map((c) => G.dist(c, [it.x, it.y]))) : 0);
    const reach = N.FurnCheck.compute(p, r.level).filter((x) => x.room === r.id && x.kind === 'reach').map((x) => x.id);
    const cands = p.items.filter((it) => {
      if (it.level !== r.level || !G.inPoly([it.x, it.y], r.pts) || it.kg) return false;
      const c = N.ITEMS[it.cat] || {}, dm = N.itemDims(it);
      return !c.ceiling && !c.outdoor && dm.h > 15 && (it.z || c.z || 0) < 60 && dm.d > 6;
    }).sort((a, b) => (reach.includes(b.id) - reach.includes(a.id)) || dDoor(a) - dDoor(b)).slice(0, 4);
    const bb = G.bbox(r.pts);
    for (const it of cands) {
      const x0 = it.x, y0 = it.y, rot0 = it.rot || 0;
      // vietų tinklelis 20 cm žingsniu (artimiausios pirmos), du pasukimai
      const spots = [];
      for (let x = bb.x0 + 10; x < bb.x1; x += 20) for (let y = bb.y0 + 10; y < bb.y1; y += 20) spots.push([x, y, Math.hypot(x - x0, y - y0)]);
      spots.sort((a, b) => a[2] - b[2]);
      for (const [x, y] of spots) for (const rot of [rot0, (rot0 + 90) % 360]) {
        it.x = r1(x); it.y = r1(y); it.rot = rot;
        const dm = N.itemDims(it);
        if (!G.itemPts(it, dm.w, dm.d).every((q) => G.inPoly(q, r.pts))) continue;
        const iss = N.FurnCheck.compute(p, r.level);
        if (iss.some((q) => q.id === it.id && (q.kind === 'wall' || q.kind === 'item' || q.kind === 'door'))) continue;
        if (!iss.some((q) => q.room === r.id && (q.kind === 'pass' || q.kind === 'reach'))) return true;
      }
      it.x = x0; it.y = y0; it.rot = rot0;
    }
    return false;
  };

  /* ================= Paletės (patalpos apdaila) ================= */
  /** Paletė patalpai pagal stilių (tos pačios taisyklės kaip N.applyStyle: grindys pagal paskirtį, sienos, lubos). */
  const palCache = new Map();
  let stub = null;
  function paletteFor(p, r, key) {
    if (!N.STYLES || !N.STYLES[key] || !N.applyStyle) return null;
    const ck = key + '|' + r.type;
    if (!palCache.has(ck)) {
      // stiliaus taisyklės priklauso tik nuo patalpos paskirties – skaičiuojama vieną kartą mažame projekte (be vartotojo projekto kopijos)
      if (!stub) stub = JSON.stringify(N.normalize(N.TEMPLATES[0].build()));
      const q = JSON.parse(stub);
      q.rooms = [{ id: 'pal', level: 0, type: r.type, name: 'pal', pts: [[0, 0], [300, 0], [300, 300], [0, 300]] }];
      q.items = []; q.openings = [];
      try { N.applyStyle(q, key, { accent: false }); } catch (e) { console.warn('palette', e); }
      const x = q.rooms[0], v = {};
      ['floor', 'wall', 'ceil'].forEach((k) => { if (x[k]) v[k] = x[k]; });
      palCache.set(ck, v);
    }
    const v = palCache.get(ck), pal = {};
    Object.keys(v).forEach((k) => { if (v[k] !== r[k]) pal[k] = v[k]; });
    return pal;
  }
  /** Visos paletės su iš anksto apskaičiuotu sąmatos pokyčiu: [{key, name, pal, delta, swatch}] */
  function palettes(p, r) {
    return Object.keys(N.STYLES || {}).map((key) => {
      const pal = paletteFor(p, r, key);
      if (!pal) return null;
      const delta = Object.keys(pal).length ? C.Live.roomFinish(p, r, pal) : 0;
      return { key, name: N.STYLES[key].name, pal, delta, swatch: ['floor', 'wall', 'ceil'].map((k) => ((N.MAT[pal[k] || r[k]] || {}).color) || '#ddd') };
    }).filter(Boolean);
  }
  function applyPalette(p, r, key) {
    const pal = paletteFor(p, r, key);
    if (!pal) return null;
    Object.assign(r, pal);
    return pal;
  }

  /* ================= Skydeliai ================= */
  const CSS = `.ma-rules{margin:8px 0}.ma-rule{display:flex;gap:6px;align-items:flex-start;font-size:12.5px;margin:4px 0;line-height:1.35}
  .ma-rule b{flex:none;font-size:10.5px;padding:1px 5px;border-radius:8px;color:#fff;background:#c0392b}.ma-rule.warn b{background:#d98a00}.ma-rule.auto b{background:#2d7ff9}
  .ma-rule button{flex:none;margin-left:auto}.ma-opts{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 8px}.ma-opts button{font-size:11.5px;padding:3px 6px}
  .ma-opts button small{display:block;opacity:.75;font-size:10.5px}.ma-opts button.on{border-color:#2d7ff9;box-shadow:0 0 0 2px rgba(45,127,249,.25)}
  .ma-pal i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:2px;border:1px solid rgba(0,0,0,.15);vertical-align:-2px}`;
  if (typeof document !== 'undefined') { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  const LV = { block: 'draudžiama', warn: 'perspėjimas', auto: 'pataisyta' };
  function rulesHTML(V, kind, total) {
    const ok = total - new Set(V.map((v) => v.id)).size;
    let h = `<div class="ma-rules"><h3>${esc(tt('Taisyklės'))} <span class="mu">${ok}/${total}</span></h3>`;
    if (!V.length) h += `<p class="mu">${esc(tt('Visos taisyklės tenkinamos.'))}</p>`;
    V.forEach((v, i) => {
      const rule = Rules.byId(v.id) || {};
      h += `<div class="ma-rule ${v.level}"><b>${esc(tt(LV[v.level]))}</b><span>${esc(tt(v.msg))}${rule.assumption ? ` <span class="mu">(${esc(tt('prielaida – tikslinama'))})</span>` : ''}</span>${v.fix ? `<button class="btn sm" data-mafix="${esc(kind)}|${esc(v.id)}|${i}">${esc(tt(v.fix.label || 'Pataisyti'))}</button>` : ''}</div>`;
    });
    return h + '</div>';
  }
  function kitchenPanel(app, r) {
    const R = kitchenRules(app.p, r);
    let h = rulesHTML(R.violations, 'kitchen', Rules.list('kitchen').length);
    const log = (r.kitchen && r.kitchen.log) || [];
    if (log.length) h += `<p class="mu" style="font-size:11.5px">${esc(tt('Automatiškai pataisyta'))}: ${log.slice(-3).map((x) => esc(tt(x.label || x.rule))).join(', ')}</p>`;
    return h;
  }
  function modulePanel(app, it, r) {
    const opts = widthOptions(app.p, r, it);
    if (!opts.length) return '';
    return `<h3>${esc(tt('Modulio plotis ir tipas'))}</h3><p class="mu" style="font-size:11.5px">${esc(tt('Pakeitus plotį, gretimi moduliai persiskirsto – linijos ilgis nesikeičia.'))}</p><div class="ma-opts">${opts.map((o) => `<button class="btn sm${o.on ? ' on' : ''}" data-mamod="${esc(o.code)}" ${o.ok ? '' : `disabled title="${esc(o.why || '')}"`}>${esc(o.code)} · ${o.w} cm<small>${o.on ? esc(tt('dabar')) : o.delta == null ? '—' : esc(dEur(o.delta))}</small></button>`).join('')}</div>`;
  }
  function wardrobePanel(app, it) {
    const O = wardrobeOptions(it);
    const res = C.resolve('wardrobe', O.cfg);
    const btns = (key, list) => `<div class="ma-opts">${list.map((o) => `<button class="btn sm${o.on ? ' on' : ''}" data-mawr="${key}" data-v="${esc(String(o.k))}" ${o.ok ? '' : `disabled title="${esc(o.why)}"`}>${esc(tt(o.name))}<small>${o.on ? esc(tt('dabar')) : esc(dEur(o.delta))}</small></button>`).join('')}</div>`;
    let h = `<div><h2>${esc(tt('Spinta'))}</h2><div class="kpi"><div class="hi"><b>${eur(res.price)}</b><span>${esc(tt('su montavimu'))}</span></div><div><b>${res.modules.filter((m) => !m.filler).length}</b><span>${esc(tt('modulių'))}</span></div><div><b>${r1(O.cfg.w / 100).toString().replace('.', ',')} m</b><span>${esc(tt('ilgis'))}</span></div></div>`;
    h += `<h3>${esc(tt('Forma'))}</h3>${btns('shape', O.shape)}<h3>${esc(tt('Durys'))}</h3>${btns('door', O.door)}<h3>${esc(tt('Gylis'))}</h3>${btns('d', O.d)}<h3>${esc(tt('Vidaus užpildymas'))}</h3>${btns('fill', O.fill)}`;
    h += `<div class="row"><button class="btn sm" data-mawr="w" data-v="-10">−10 cm</button><button class="btn sm" data-mawr="w" data-v="10">+10 cm</button></div>`;
    h += rulesHTML(res.violations, 'wardrobe', Rules.list('wardrobe').length);
    h += `<details><summary>${esc(tt('Kainos eilutės ({n})', { n: res.lines.length }))}</summary><table style="width:100%;font-size:12px">${res.lines.map((l) => `<tr><td>${esc(l.name)}</td><td style="text-align:right">${eur(l.t)}</td></tr>`).join('')}</table></details></div>`;
    return h;
  }
  function paletteBlock(app, r) {
    if (N.isOutdoor && N.isOutdoor(r)) return '';
    const L = palettes(app.p, r).filter((x) => Object.keys(x.pal).length);
    if (!L.length) return '';
    return `<div class="ma-pal"><h3>${esc(tt('Paletė'))}</h3><p class="mu" style="font-size:11.5px">${esc(tt('Grindys, sienos ir lubos pagal stilių. Prie kiekvienos – sąmatos pokytis (tie patys kiekiai kaip sąmatoje).'))}</p><div class="ma-opts">${L.map((x) => `<button class="btn sm" data-mapal="${esc(x.key)}">${x.swatch.map((c) => `<i style="background:${esc(c)}"></i>`).join('')} ${esc(tt(x.name))}<small>${x.delta == null ? '—' : esc(dEur(x.delta))}</small></button>`).join('')}</div></div>`;
  }
  const WR_ROOMS = new Set(['bedroom', 'kids', 'wardrobe', 'hall', 'corridor', 'office', 'room']);

  const A = N.App;
  if (A) {
    const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
    if (A.renderPanel) wrap(A, 'renderPanel', function (orig, ...a) { const res = orig.apply(this, a); try { mountViewer(); } catch (e) { console.warn('viewer', e); } return res; });
    wrap(A, 'panelRoom', function (orig, r) {
      let h = orig.call(this, r);
      try {
        if (this.locked || !r || !r.pts) return h;
        h += paletteBlock(this, r);
        h += familyBlock(this, r);
        if (WR_ROOMS.has(r.type)) h += `<div class="row"><button class="btn" data-mawradd="${esc(r.id)}">${esc(tt('Dėti spintą (konfigūruojamą)'))}</button></div>`;
      } catch (e) { console.error('interior room panel', e); }
      return h;
    });
    wrap(A, 'panelSel', function (orig) {
      const s = this.sel, o = s && s.kind === 'item' ? this.selObj() : null;
      if (o && (N.ITEMS[o.cat] || {}).family && (N.ITEMS[o.cat] || {}).family !== 'wardrobe' && P.families[N.ITEMS[o.cat].family]) { try { return familyPanel(this, o) + `<div class="row"><button class="btn danger" data-act="del">${esc(tt('Ištrinti'))}</button></div>`; } catch (e) { console.error('family panel', e); } }
      if (o && (N.ITEMS[o.cat] || {}).family === 'wardrobe') { try { return wardrobePanel(this, o) + `<div class="row"><button class="btn danger" data-act="del">${esc(tt('Ištrinti'))}</button></div>`; } catch (e) { console.error('wardrobe panel', e); } }
      const h0 = orig.call(this);
      if (o && serOfItem(o)) { try { return h0 + seriesPanel(this, o); } catch (e) { console.error('series panel', e); } }
      return h0;
    });
    wrap(A, 'panelClick', function (orig, e) {
      const b = e.target.closest && e.target.closest('button');
      const d = b ? b.dataset : {};
      if (!(d.mafix || d.mamod || d.mawr || d.mapal || d.mawradd || d.mafam || d.mafamadd || d.mapf || d.maprev || d.mamv || d.maser || d.mapsec)) return orig.call(this, e);
      if (d.maser) {
        const it = this.selObj();
        if (!it || !serOfItem(it)) return;
        if (d.maser === 'form') { it.cat = d.v; it.color = d.c || it.color; delete it.w; delete it.d; delete it.h; } else it.color = d.v;
        return this.commit();
      }
      if (d.mapsec) {
        const it = this.selObj();
        if (!it || !it.pf) return;
        const [i, f] = d.mapsec.split('|');
        const c = famCfg(it), r = C.resolve(c.family, c);
        c.sections = r.sections.map((x) => x.fill); c.sections[+i] = f;
        const keep = { id: it.id, level: it.level, x: it.x, y: it.y, rot: it.rot };
        FAMS.itemFor(c.family, c, Object.assign(it, keep));
        return this.commit();
      }
      if (d.maprev) { if (this._maFam) this._maFam.prev = d.maprev; return this.renderPanel ? this.renderPanel() : null; }
      if (d.mamv) { const it = this.selObj(); const [i, dir] = d.mamv.split('|').map(Number); if (it && reorderFamily(it, i, i + dir)) return this.commit(); return; }
      if (d.mafam) { const r = this.selObj(); this._maFam = this._maFam && this._maFam.room === r.id && this._maFam.id === d.mafam ? null : { room: r.id, id: d.mafam }; return this.renderPanel ? this.renderPanel() : this.commit(); }
      if (this.locked) return this.lockedToast();
      const p = this.p;
      if (d.mawradd) {
        const r = p.rooms.find((x) => x.id === d.mawradd);
        if (!r) return;
        const it = placeWardrobe(p, r, {});
        this.commit();
        return this.select({ kind: 'item', id: it.id });
      }
      if (d.mafamadd) {
        const r = this.selObj();
        if (!r || !r.pts) return;
        const k0 = d.mafamadd.indexOf('|'), id = d.mafamadd.slice(0, k0), key = d.mafamadd.slice(k0 + 1);
        const v = familyVariants(p, r, id).find((x) => x.key === key);
        if (!v) return this.toast(tt('Variantas nebetinka.'));
        const it = serOf(id) ? placeSeries(p, r, v.cfg) : placeFamily(p, r, id, v.cfg);
        this.commit();
        return this.select({ kind: 'item', id: it.id });
      }
      if (d.mapf) {
        const it = this.selObj();
        if (!it) return;
        const c = famCfg(it);
        let v = d.v;
        if (v === 'true' || v === 'false') v = v === 'true'; else if (/^\d+$/.test(v)) v = +v;
        c[d.mapf] = v;
        if (LAYOUT_KEYS.has(d.mapf)) { delete c.modules; delete c.frames; } else if (c.modules) c.keepModules = true;
        const keep = { id: it.id, level: it.level, x: it.x, y: it.y, rot: it.rot };
        FAMS.itemFor(c.family, c, Object.assign(it, keep));
        return this.commit();
      }
      if (d.mapal) {
        const r = this.selObj();
        if (!r || !r.pts) return;
        const before = C.Live.base(p).subtotal;
        applyPalette(p, r, d.mapal);
        this.commit();
        const after = this.est();
        return this.toast(tt('Paletė „{n}“ pritaikyta: sąmata {d}.', { n: tt(N.STYLES[d.mapal].name), d: dEur((after.subtotal != null ? after.subtotal : after.total) - before) }));
      }
      if (d.mawr) {
        const it = this.selObj();
        if (!it) return;
        const v = d.v;
        if (d.mawr === 'w') setWardrobe(it, { w: Math.max(40, P.wardrobeCfg(it).w + +v) });
        else if (d.mawr === 'd') setWardrobe(it, { d: +v });
        else setWardrobe(it, { [d.mawr]: v });
        return this.commit();
      }
      if (d.mamod) {
        const it = this.selObj();
        const r = it && p.rooms.find((x) => x.id === it.kg);
        if (!r) return;
        const role = it.kr, si = it.si;
        const res = resizeModule(p, r, it, d.mamod);
        if (!res.ok) return this.toast(res.why);
        this.commit();
        const nw = p.items.find((x) => x.kg === r.id && x.kr === role && x.si === si);
        if (nw) this.select({ kind: 'item', id: nw.id });
        return;
      }
      if (d.mafix) {
        const [kind, id, idx] = d.mafix.split('|');
        let ok = false;
        if (kind === 'kitchen') {
          const r = this.sel && this.sel.kind === 'room' ? this.selObj() : null;
          if (!r) return;
          const v = kitchenRules(p, r).violations.filter((x) => x.id === id)[0];
          const all = kitchenRules(p, r).violations;
          ok = Rules.fix(all[+idx] && all[+idx].id === id ? all[+idx] : v, { p, r });
        } else if (kind === 'family') {
          const it = this.selObj();
          const c = famCfg(it);
          const res = C.resolve(c.family, c);
          const v = res.violations[+idx] && res.violations[+idx].id === id ? res.violations[+idx] : res.violations.find((x) => x.id === id);
          ok = Rules.fix(v, it);
        } else if (kind === 'wardrobe') {
          const it = this.selObj();
          const res = C.resolve('wardrobe', P.wardrobeCfg(it));
          const v = res.violations[+idx] && res.violations[+idx].id === id ? res.violations[+idx] : res.violations.find((x) => x.id === id);
          ok = Rules.fix(v, it);
        }
        if (ok) { this.commit(); this.toast(tt('Pataisyta.')); } else this.toast(tt('Automatiškai pataisyti nepavyko – pakeiskite ranka.'));
      }
    });
  }

  N.Interior = { elevModules, mountViewer, SERIES, seriesForms, seriesVariants, placeSeries, seriesPanel, reorderFamily, familyVariants, placeFamily, familyContext, familyPanel, familyBlock, famCfg, kitchenFacts, kitchenRules, resizeModule, widthOptions, placeWardrobe, setWardrobe, wardrobeOptions, palettes, paletteFor, applyPalette, kitchenPanel, modulePanel, wardrobePanel, paletteBlock, runOpts, withState };
})();
