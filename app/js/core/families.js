/* Modulis A (agentas MA), GRK-25/26: gamintojų produktų šeimos – IKEA METOD virtuvė ir IKEA PAX spinta.
   Duomenys – N.PRODUCT_FAMILIES (core/products-data.js, sugeneruota iš lapo „Produktų šeimos“: node tools/products-gen.js).
   Šeima registruojama N.Core.Products: N.Core.resolve('ikea-metod' | 'ikea-pax', cfg) → {modules, dims, parts, lines (PriceBook), price, violations}.
   N.Core.Families.variants(id, {L, ceil}) – 3–5 automatiškai sugeneruoti variantai pagal taisykles (be block pažeidimų), surikiuoti pagal kainą.
   Kainų kodai PF-… įrašomi į N.PRICES (src 'kat' – lapo kaina, 'est' – prielaida, rodoma „prielaida – tikslinama“); montavimas – atskiri PF-MONT-… (est).
   Stumdomų PAX durų kainos lape nėra (PS-04.4 „pagal užklausą“) – eilutė be kainos (PriceBook.missing, sąmatoje „Trūksta kainos“).
   cfg METOD: {L, line, wallH, depth, tall, dw, wallZ, ceil, modules?}; PAX: {L, door, depth, height, ceil, interior, frames?}.
   Kraunamas prieš model.js, po core/products.js. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  const r1 = (v) => Math.round(v * 10) / 10;
  const r2 = (v) => Math.round(v * 100) / 100;
  const D = () => N.PRODUCT_FAMILIES || {};

  /* ---------- kainų kodai ---------- */
  const PR = {};
  const code = (id, m, d, name, src, u) => {
    PR[id] = { m: r2(m), d: r2(d || 0), h: 0, u: u || 'vnt', name, src };
    const o = N.PRICES && N.PRICES[id];
    if (N.PRICES && (!o || o.m !== PR[id].m || o.d !== PR[id].d || o.src !== src)) N.PRICES[id] = Object.assign({}, PR[id]);
    return id;
  };
  function ensurePrices() {
    if (!N.PRICES) return;
    Object.keys(PR).forEach((k) => { const o = N.PRICES[k]; if (!o || o.m !== PR[k].m || o.d !== PR[k].d) N.PRICES[k] = Object.assign({}, PR[k]); });
  }
  const line = (c, qty, name, f) => C.Products.priceLine({ code: c, qty, unit: (PR[c] && PR[c].u) || 'vnt', name: name || (PR[c] && PR[c].name), f });

  /** Kaina yra (lape, katalogo ar kainų lentelėje – N.PRICES): „trūksta kainos“ rodoma tik jei PriceBook jos nerado. */
  const known = (cd) => { const b = C.PriceBook && C.PriceBook.get(cd); return !!(b && b.src !== 'missing'); };

  /** Tos pačios eilutės (kodas, pavadinimas, daugiklis) sujungiamos – kiekis sumuojamas. */
  const merge = (ls) => {
    const out = [], idx = new Map();
    ls.forEach((l) => {
      const k = l.code + '|' + l.name + '|' + l.mult;
      if (idx.has(k)) { const o = out[idx.get(k)]; out[idx.get(k)] = C.Products.priceLine({ code: o.code, qty: o.qty + l.qty, unit: o.unit, name: o.name, mult: o.mult, f: o.f }); }
      else { idx.set(k, out.length); out.push(l); }
    });
    return out;
  };

  /* ================= METOD ================= */
  const fsize = (F, ln, w, h) => {
    // fasado kaina: 60×80 – linijos kaina; lapo dydžio priedai VEDDINGE (pigios linijos) / VOXTORP (brangios) – santykinai; kitaip pagal plotą (prielaida)
    const p = F.params.fronts.values[ln], fs = F.params.frontSize;
    if (w === 60 && h === 80) return { m: p, src: 'kat' };
    const ref = fs.cheap.includes(ln) ? 'VEDDINGE' : 'VOXTORP', d = fs[ref] && fs[ref][w + 'x' + h];
    if (d != null) { const base = F.params.fronts.values[ref]; return { m: ln === ref ? base + d : p * ((base + d) / base), src: ln === ref ? 'kat' : 'est' }; }
    return { m: p * ((w * h) / 4800), src: 'est' };
  };
  function metodCfg(F, c0) {
    const c = Object.assign({ L: 300, line: 'VEDDINGE', wallH: 80, depth: 60, tall: false, dw: true, wallZ: 145, ceil: 270 }, c0 || {});
    if (!F.params.fronts.values[c.line]) c.line = 'VEDDINGE';
    return c;
  }
  /** Numatytasis išdėstymas: [aukšta] + užpildas + plautuvė + indaplovė + ≥ 60 cm darbo paviršius + kaitlentė (orkaitė) + užpildas. */
  function metodLayout(F, c) {
    const W = F.params.baseWidths.values, fill = (L) => (L <= 0.01 ? { ok: true, widths: [], filler: 0 } : C.Runs.fill(L, { widths: W, pen: { 60: 0, 80: 1, 40: 2, 30: 3, 20: 5 }, maxFill: 5 }));
    const mods = [];
    let L = c.L;
    if (c.tall) { mods.push({ t: 'tall', w: 60, d: 60 }); L -= 60; }
    const core = 60 + (c.dw ? 60 : 0) + 60;
    let rest = L - core;
    if (rest < 60) return { ok: false, mods, why: 'Linija per trumpa: reikia ≥ ' + (core + 60 + (c.tall ? 60 : 0)) + ' cm' };
    const u = Math.floor(rest / 5) * 5, fillerAll = r1(rest - u);
    const mid = u >= 120 ? 60 : u, left = Math.floor((u - mid) / 2 / 10) * 10, right = u - mid - left;
    const push = (L2) => { const f = fill(L2); if (!f.ok) return false; f.widths.forEach((w) => mods.push({ t: 'base', w, d: c.depth })); if (f.filler > 0.05) mods.push({ t: 'filler', w: f.filler, d: c.depth }); return true; };
    if (!push(left)) return { ok: false, mods, why: 'Ilgio ' + left + ' cm neįmanoma užpildyti' };
    mods.push({ t: 'sink', w: 60, d: 60 });
    if (c.dw) mods.push({ t: 'dw', w: 60, d: 60 });
    if (!push(mid)) return { ok: false, mods, why: 'Ilgio ' + mid + ' cm neįmanoma užpildyti' };
    mods.push({ t: 'hob', w: 60, d: 60 });
    if (!push(right)) return { ok: false, mods, why: 'Ilgio ' + right + ' cm neįmanoma užpildyti' };
    if (fillerAll > 0.05) mods.push({ t: 'filler', w: fillerAll, d: c.depth });
    return { ok: true, mods };
  }
  function metodResolve(c0) {
    const F = D()['ikea-metod'];
    const c = metodCfg(F, c0);
    const lay = c.modules ? { ok: true, mods: c.modules.map((m) => Object.assign({}, m)) } : metodLayout(F, c);
    const mods = lay.mods, A = F.assume, P = F.prices, ln = c.line;
    const lines = [], parts = [];
    const add = (l) => lines.push(l);
    let nB = 0, nW = 0, nT = 0;
    mods.forEach((m) => {
      if (m.t === 'filler') { parts.push({ code: 'PF-METOD-FILL', name: `Užpildo juosta ${m.w} cm`, qty: 1 }); return; }
      if (m.t === 'tall') {
        const h = (F.params.tallHeights.values.includes(c.tallH) ? c.tallH : 220);
        const pc = code('PF-METOD-T' + h, (A.tall['60x' + h] || 75), 0, `METOD aukšta spinta 60×60×${h} (korpusas)`, 'est');
        add(line(pc, 1)); nT++;
        const fr = fsize(F, ln, 60, h >= 200 ? 200 : 140);
        add(line(code(`PF-METOD-F-${ln}-60x${h}`, fr.m, 0, `${ln} fasadas aukštai spintai 60×${h}`, 'est'), 1));
        parts.push({ code: pc, name: `Aukšta spinta 60×${h}`, qty: 1 });
        return;
      }
      if (m.t === 'dw') {
        const p = P.dwFront[ln] != null ? P.dwFront[ln] : F.params.fronts.values[ln] * 1.6;
        add(line(code('PF-METOD-DW-' + ln, p, 0, `${ln} indaplovės fasadas 60 cm`, P.dwFront[ln] != null ? 'kat' : 'est'), 1));
        parts.push({ code: 'PF-METOD-DW-' + ln, name: 'Indaplovės vieta 60 cm (prietaisas – atskirai)', qty: 1 });
        nB++;
        return;
      }
      const appl = m.t === 'sink' || m.t === 'hob';
      const cc = appl ? code('PF-METOD-A' + m.w, P.appliance[m.w], 0, `METOD korpusas ${m.t === 'sink' ? 'plautuvei' : 'kaitlentei ir orkaitei'} ${m.w}×60×80`, 'kat')
        : code(`PF-METOD-B${m.w}x${m.d}`, P.carcass[m.w + 'x' + m.d] != null ? P.carcass[m.w + 'x' + m.d] : P.carcass[m.w + 'x60'], 0, `METOD grindinė spintelė ${m.w}×${m.d}×80 (korpusas)`, P.carcass[m.w + 'x' + m.d] != null ? 'kat' : 'est');
      add(line(cc, 1));
      const fr = fsize(F, ln, m.w, 80);
      add(line(code(`PF-METOD-F-${ln}-${m.w}x80`, fr.m, 0, `${ln} fasadas ${m.w}×80`, fr.src), 1));
      parts.push({ code: cc, name: `${appl ? (m.t === 'sink' ? 'Plautuvės' : 'Kaitlentės') + ' spintelė' : 'Grindinė spintelė'} ${m.w}×${m.d}`, qty: 1 });
      nB++;
      // sieninė spintelė virš (ne virš kaitlentės – gartraukio vieta)
      if (m.t !== 'hob' && c.wallH) {
        const wp = m.w === 80 && c.wallH === 80 ? P.wall['80x80'] : Math.max(20, P.wall['80x80'] * (m.w * c.wallH) / 6400);
        const wc = code(`PF-METOD-W${m.w}x${c.wallH}`, wp, 0, `METOD sieninė spintelė ${m.w}×37×${c.wallH} (korpusas)`, m.w === 80 && c.wallH === 80 ? 'kat' : 'est');
        add(line(wc, 1));
        const wf = fsize(F, ln, m.w, c.wallH);
        add(line(code(`PF-METOD-F-${ln}-${m.w}x${c.wallH}`, wf.m, 0, `${ln} fasadas ${m.w}×${c.wallH}`, wf.src), 1));
        parts.push({ code: wc, name: `Sieninė spintelė ${m.w}×${c.wallH}`, qty: 1 });
        nW++;
      }
    });
    const handles = nB + nW + nT;
    if (handles) add(line(code('PF-METOD-H', P.handlePair.value / 2, 0, 'Rankenėlė BAGGANÄS 143 mm', 'kat'), handles));
    if (nB) add(line(code('PF-MONT-METOD-B', 0, A.labor.base, 'METOD grindinės spintelės montavimas', 'est'), nB));
    if (nW) add(line(code('PF-MONT-METOD-W', 0, A.labor.wall, 'METOD sieninės spintelės montavimas', 'est'), nW));
    if (nT) add(line(code('PF-MONT-METOD-T', 0, A.labor.tall, 'METOD aukštos spintos montavimas', 'est'), nT));
    const top = mods.filter((m) => m.t !== 'tall').reduce((s, m) => s + m.w, 0) / 100;
    if (top > 0 && A.worktop) add(C.Products.priceLine({ code: A.worktop, qty: top, unit: 'm', name: 'Stalviršis', f: `ilgis ${top} m` }));
    const len = mods.reduce((s, m) => s + m.w, 0);
    const worktopZ = 90; // stalviršio viršus: korpusas 80 + kojelės ~7 + stalviršis 3 (kaip išklotinėje)
    return { sku: 'IKEA-METOD-' + ln, name: `IKEA METOD virtuvė, ${ln}`, dims: { w: len, d: 62, h: c.wallH ? c.wallZ + c.wallH : 93 }, parts, lines: merge(lines), points: [], cfg: c, modules: mods, layoutOk: lay.ok, why: lay.why,
      facts: { family: 'ikea-metod', L: c.L, len, modules: mods.filter((m) => m.t !== 'filler').map((m) => ({ t: m.t, w: m.w, d: m.d, allowed: m.t === 'sink' || m.t === 'hob' ? F.params.applianceWidths.values : m.t === 'tall' ? [60] : F.params.baseWidths.values, appliance: ['sink', 'hob', 'dw'].includes(m.t) })), wallGap: c.wallH ? c.wallZ - worktopZ : 99, ceil: c.ceil, top: c.wallH ? c.wallZ + c.wallH : 93, layoutOk: lay.ok } };
  }

  /* ================= PAX ================= */
  function paxCfg(F, c0) {
    const c = Object.assign({ L: 200, door: 'FORSAND', depth: 58, height: 236, ceil: 260, interior: 'rail' }, c0 || {});
    if (c.door !== 'sliding' && c.door !== 'open' && !F.params.doors.values[c.door]) c.door = 'FORSAND';
    return c;
  }
  function paxFrames(F, c, Lx) {
    if (c.frames && Lx == null) return c.frames.slice();
    const W = c.door === 'sliding' || c.door === 'open' ? F.params.frameWidths.values : F.params.frameWidths.values.filter((w) => w !== 75);
    const T = C.Runs.table(W, { 100: 0, 75: 1, 50: 2 }, 200);
    for (let g = Math.floor((Lx == null ? c.L : Lx) / 5); g >= 10; g--) if (T[g]) return T[g].slice();
    return [];
  }
  // PAX vidaus užpildymo tipai sekcijai (kiekiai – prielaida pagal IKEA PAX planuoklio tipinius rinkinius)
  const PAX_FILL = {
    rail: { name: 'skersinis + lentyna', rails: 1, shelves: 1 },
    rail2: { name: 'du skersiniai', rails: 2, shelves: 1 },
    shelves: { name: 'lentynos', shelves: 4 },
    drawers: { name: 'stalčiai + skersinis', drawers: 3, rails: 1 },
    baskets: { name: 'ištraukiami krepšiai', baskets: 3, shelves: 1 },
    mixed: { name: 'skersinis, lentynos, krepšiai', rails: 1, shelves: 2, baskets: 2 },
  };
  const INT_DEF = { rail: 'rail', shelves: 'shelves', baskets: 'baskets' };
  const paxSections = (c, frames) => frames.map((w, i) => (c.sections && PAX_FILL[c.sections[i]] ? c.sections[i] : INT_DEF[c.interior] || 'rail'));
  // Kampinė PAX (L): lape kampinės nėra – parametrinė: kampe karkasas 100 + kampinė jungtis (prielaida, tikslinama), abi kraštinės – PAX karkasai
  const PAX_CORNER_FIT = 40; // kampinės jungties ir užpildo kaina, € (prielaida – tikslinama)
  function paxResolve(c0) {
    const F = D()['ikea-pax'];
    const c = paxCfg(F, c0);
    const corner = c.shape === 'corner';
    const dep = c.depth + 2;
    if (corner) c.L2 = Math.max(dep + 50, +c.L2 || 200);
    const legA = corner ? paxFrames(F, c, c.L - dep) : null, legB = corner ? paxFrames(F, c, c.L2 - dep) : null;
    const frames = corner ? (c.frames ? c.frames.slice() : legA.concat(legB)) : paxFrames(F, c), A = F.assume, P = F.prices;
    const lines = [], parts = [];
    const add = (l) => lines.push(l);
    if (corner) {
      add(line(code('PF-PAX-CORNER', P.frame[100] + PAX_CORNER_FIT, 0, `PAX kampinis modulis (karkasas 100 + kampinė jungtis ${PAX_CORNER_FIT} €)`, 'est'), 1));
      parts.push({ code: 'PF-PAX-CORNER', name: 'Kampinis modulis', qty: 1 });
    }
    const fk = (w) => {
      if (c.depth === 58 && c.height === 236) return { m: P.frame[w], src: 'kat' };
      if (c.depth === 35 && c.height === 201) return { m: w === 100 ? P.frameSets['3x100x35x201'] / 3 : w === 75 ? P.frameSets['4x75x35x201'] / 4 : (P.frameSets['3x100x35x201'] / 3) * (P.frame[w] / P.frame[100]), src: w === 50 ? 'est' : 'kat' };
      const ref = (P.frameSets['3x100x35x201'] / 3) / P.frame[100];
      return { m: P.frame[w] * (c.depth === 58 ? 1 : ref) * (c.height === 236 ? 1 : 0.95), src: 'est' };
    };
    frames.forEach((w) => {
      const f = fk(w);
      const cc = code(`PF-PAX-K${w}x${c.depth}x${c.height}`, f.m, 0, `PAX karkasas ${w}×${c.depth}×${c.height}`, f.src);
      add(line(cc, 1));
      parts.push({ code: cc, name: `Karkasas ${w}×${c.depth}×${c.height}`, qty: 1 });
    });
    const nDoor = c.door === 'sliding' || c.door === 'open' ? 0 : frames.reduce((s, w) => s + (w === 100 ? 2 : w === 50 ? 1 : 0), 0) + (corner ? 1 : 0); // kampe – 1 durys (prielaida)
    if (nDoor) {
      add(line(code('PF-PAX-D-' + c.door, F.params.doors.values[c.door], 0, `PAX durys ${c.door} 50×${c.height === 236 ? 229 : 195}`, c.height === 236 ? 'kat' : 'est'), nDoor));
      add(line(code('PF-PAX-HINGE', F.params.hinge.value, 0, 'Vyriai durims (komplektas)', 'kat'), nDoor));
      parts.push({ code: 'PF-PAX-D-' + c.door, name: `Varstomos durys ${c.door}`, qty: nDoor });
    }
    if (c.door === 'sliding') {
      const len = frames.reduce((s, w) => s + w, 0);
      const sl = known('PF-PAX-SLIDE');
      add(C.Products.priceLine({ code: 'PF-PAX-SLIDE', qty: Math.max(2, Math.round(len / 100)), unit: 'vnt', name: sl ? 'Stumdomos durys' : 'Stumdomos durys – kaina pagal užklausą' }));
      parts.push({ code: 'PF-PAX-SLIDE', name: sl ? 'Stumdomos durys' : 'Stumdomos durys (pagal užklausą)', qty: Math.max(2, Math.round(len / 100)), missing: !sl });
    }
    // vidaus organizatorius kiekvienam karkasui (sekcijai): lentynos, skersiniai, stalčiai, ištraukiami krepšiai
    const secs = paxSections(c, frames);
    frames.forEach((w, i) => {
      const S = PAX_FILL[secs[i]] || PAX_FILL.rail;
      if (S.baskets) {
        if (P.basket[w] != null) add(line(code('PF-PAX-B' + w, P.basket[w], 0, `KOMPLEMENT ištraukiamas krepšys ${w}×58`, 'kat'), S.baskets));
        else add(line(code('PF-PAX-B' + w, (P.basket[50] * w) / 50, 0, `KOMPLEMENT ištraukiamas krepšys ${w}×58 (kaina pagal 50 cm)`, 'est'), S.baskets));
      }
      if (S.rails) add(line(code('PF-PAX-RAIL', A.rail.value, 0, 'KOMPLEMENT drabužių skersinis', 'est'), S.rails));
      if (S.shelves) add(line(code('PF-PAX-SH', A.shelf.value, 0, 'KOMPLEMENT lentyna', 'est'), S.shelves));
      if (S.drawers) add(C.Products.priceLine({ code: 'PF-PAX-DRAWER' + w, qty: S.drawers, unit: 'vnt', name: `KOMPLEMENT stalčius ${w}×58` + (known('PF-PAX-DRAWER' + w) ? '' : ' – trūksta kainos (lape nėra)') }));
    });
    if (frames.length) add(line(code('PF-MONT-PAX-K', 0, A.labor.frame, 'PAX karkaso surinkimas ir tvirtinimas', 'est'), frames.length));
    if (nDoor) add(line(code('PF-MONT-PAX-D', 0, A.labor.door, 'PAX durų montavimas', 'est'), nDoor));
    if (corner && frames.length) add(line(code('PF-MONT-PAX-K', 0, A.labor.frame, 'PAX karkaso surinkimas ir tvirtinimas', 'est'), 1));
    const len = frames.reduce((s, w) => s + w, 0) + (corner ? dep : 0);
    const dims = corner ? { w: legA.reduce((a, w) => a + w, 0) + dep, d: legB.reduce((a, w) => a + w, 0) + dep, h: c.height, dep } : { w: len, d: c.depth + (c.door === 'sliding' ? 8 : 2), h: c.height };
    c.sections = secs.slice();
    return { sections: frames.map((w, i) => ({ w, fill: secs[i], name: (PAX_FILL[secs[i]] || {}).name })), sku: 'IKEA-PAX-' + (corner ? 'L-' : '') + c.door, name: `IKEA PAX ${corner ? 'kampinė ' : ''}spinta, ${c.door === 'sliding' ? 'stumdomos durys' : c.door === 'open' ? 'atvira' : c.door}`, dims, parts, lines: merge(lines), points: [], cfg: c, modules: (corner ? [{ t: 'corner', w: dep }] : []).concat(frames.map((w) => ({ t: 'frame', w }))), legs: corner ? { A: legA, B: legB } : null,
      facts: { family: 'ikea-pax', L: c.L, len, door: c.door, ceil: c.ceil, height: c.height, depth: c.depth, frames: frames.map((w) => ({ w, allowed: F.params.frameWidths.values })), slidingMin: F.params.slidingCeilingMin.value } };
  }

  /* ================= Bendros virtuvės linijos (ENHET, vietinė rinka) ir kaina už metrą ================= */
  const tpl = (t, w) => String(t || '').replace('{w}', w);
  function runResolve(id, c0) {
    const F = D()[id], P = F.prices, Pa = F.params;
    const c = Object.assign({ L: 240, wall: true, tall: false, ceil: 260 }, c0 || {});
    const pre = id === 'ikea-enhet' ? 'ENHET' : 'VENTO';
    const lines = [], parts = [], mods = [];
    let L = c.L;
    if (c.tall && Pa.tallWidth) { mods.push({ t: 'tall', w: Pa.tallWidth.value }); L -= Pa.tallWidth.value; }
    const W = Pa.baseWidths.values;
    const f = c.modules ? { ok: true, widths: c.modules.filter((m) => m.t === 'base').map((m) => m.w), filler: 0 } : C.Runs.fill(Math.max(0, L), { widths: W, pen: W.reduce((o, w) => Object.assign(o, { [w]: (P.base && P.base[w] != null ? 0 : 6) + (w === 60 ? 0 : 1) }), {}), maxFill: 5 }); // pirmenybė pločiams, kurių kaina lape yra
    if (!f.ok) return { sku: 'PF-' + pre, name: F.name, dims: { w: 0, d: 60, h: 80 }, parts, lines, points: [], cfg: c, modules: [], layoutOk: false, why: f.why, facts: { family: id, L: c.L, len: 0, modules: [] } };
    f.widths.forEach((w) => mods.push({ t: 'base', w }));
    if (f.filler > 0.05) mods.push({ t: 'filler', w: f.filler });
    // T78: prietaisų vietos linijoje (inžineriniams taškams; kaina nesikeičia – spintelės tos pačios): plautuvė, greta indaplovė, kaitlentė toliau
    const bi = mods.map((m, i) => (m.t === 'base' && m.w >= 45 ? i : -1)).filter((i) => i >= 0);
    if (bi.length) {
      const si = bi[Math.min(1, bi.length - 1)];
      mods[si].role = 'sink';
      const di = bi.find((i) => i === si + 1);
      if (di != null && bi.length > 2) mods[di].role = 'dw';
      const hi = bi.slice().reverse().find((i) => Math.abs(i - si) >= 2 && !mods[i].role);
      if (hi != null) mods[hi].role = 'hob';
    }
    // kodas registruojamas tik tada, kai lape yra kaina; kitaip – PriceBook.missing (sąmatoje „Trūksta kainos“)
    const priced = (key, w, map, name, qty) => {
      const cd = 'PF-' + pre + '-' + key + w;
      const inMap = !!(map && map[w] != null), has = inMap || known(cd); // kaina gali būti ir N.PRICES (K), ne tik lape
      if (inMap) code(cd, map[w], 0, tpl(name || map.name, w), 'kat');
      lines.push(C.Products.priceLine({ code: cd, qty, unit: 'vnt', name: tpl((map && map.name) || name, w) + (has ? '' : ' – trūksta kainos') }));
      parts.push({ code: cd, name: tpl((map && map.name) || name, w), qty, missing: !has });
    };
    mods.forEach((m) => {
      if (m.t === 'tall') priced('T', m.w, P.tall, 'Aukšta spintelė {w}', 1);
      else if (m.t === 'base') {
        priced('B', m.w, P.base, pre + ' apatinė spintelė {w}', 1);
        if (c.wall && Pa.wallWidths.values.includes(m.w)) priced('W', m.w, P.wall, pre + ' pakabinama spintelė {w}', 1);
      }
    });
    const nBase = mods.filter((m) => m.t === 'base').length;
    if (P.legsPair && nBase) lines.push(line(code('PF-' + pre + '-LEGS', P.legsPair.value, 0, P.legsPair.name, 'kat'), nBase * 2, P.legsPair.name + ' (2 poros spintelei – prielaida)'));
    if (F.missing && F.missing.doors) { const n = mods.filter((m) => m.t !== 'filler').length + (c.wall ? mods.filter((m) => m.t === 'base' && Pa.wallWidths.values.includes(m.w)).length : 0); lines.push(C.Products.priceLine({ code: 'PF-' + pre + '-DOORS', qty: n, unit: 'vnt', name: known('PF-' + pre + '-DOORS') ? F.missing.doors.replace(/\s*\([^)]*\)\s*$/, '') : F.missing.doors })); }
    if (F.missing && F.missing.wall && c.wall && !mods.some((m) => m.t === 'base' && Pa.wallWidths.values.includes(m.w))) lines.push(C.Products.priceLine({ code: 'PF-' + pre + '-W', qty: 1, unit: 'kompl.', name: known('PF-' + pre + '-W') ? F.missing.wall.replace(/\s*\([^)]*\)\s*$/, '') : F.missing.wall }));
    const top = mods.filter((m) => m.t !== 'tall').reduce((a, m) => a + m.w, 0) / 100;
    if (F.worktop && top > 0) lines.push(C.Products.priceLine({ code: F.worktop, qty: top, unit: 'm', name: 'Stalviršis', f: `ilgis ${top} m` }));
    const len = mods.reduce((a, m) => a + m.w, 0);
    const bh = Pa.baseHeight.value + (Pa.legs ? Pa.legs.value : 0);
    return { sku: 'PF-' + pre, name: F.name, dims: { w: len, d: Pa.baseDepth.value + 2, h: c.wall ? bh + 55 + (Pa.wallHeight ? Pa.wallHeight.value : 72) : bh + 3 }, parts, lines: merge(lines), points: [], cfg: c, modules: mods, layoutOk: true,
      facts: { family: id, L: c.L, len, missing: lines.filter((l) => l.src === 'missing').length, modules: mods.filter((m) => m.t !== 'filler').map((m) => ({ t: m.t, w: m.w, allowed: m.t === 'tall' ? [Pa.tallWidth.value] : W })) } };
  }
  function perMeterResolve(id, c0) {
    const F = D()[id], P = F.prices;
    const c = Object.assign({ L: 300, material: 'LMDP', ceil: 260 }, c0 || {});
    const lines = [];
    const q = c.L / 100;
    lines.push(line(code('PF-UZS-M', P.perMeter.value, 0, P.perMeter.name, 'est'), q, P.perMeter.name + ' (kaina – vienas šaltinis, tikslinama)'));
    if (c.material === 'MDF') lines.push(C.Products.priceLine({ code: 'PF-UZS-MDF', qty: q, unit: 'm', name: F.missing.mdf }));
    const top = q;
    lines.push(C.Products.priceLine({ code: 'VIR-02', qty: top, unit: 'm', name: 'Stalviršis', f: `ilgis ${top} m` }));
    return { sku: 'PF-UZS', name: F.name, dims: { w: c.L, d: 62, h: 225 }, parts: [{ code: 'PF-UZS-M', name: 'Virtuvė pagal užsakymą, ' + c.material, qty: q }], lines, points: [], cfg: c, modules: [{ t: 'run', w: c.L }], layoutOk: true,
      facts: { family: id, L: c.L, len: c.L, missing: lines.filter((l) => l.src === 'missing').length, modules: [] } };
  }

  /* ================= registracija ================= */
  const famDef = (id, resolveFn) => ({ scope: 'family', facts: (r) => r.facts, resolve: resolveFn, cfgOf: (it) => Object.assign({}, it.pf || {}, { L: it.pfL || (it.pf && it.pf.L) || (N.itemDims ? N.itemDims(it).w : it.w) || 300 }) });
  function register() {
    if (!C.Products || !N.PRODUCT_FAMILIES) return;
    if (D()['ikea-metod']) C.Products.register('ikea-metod', famDef('ikea-metod', metodResolve));
    if (D()['ikea-pax']) C.Products.register('ikea-pax', famDef('ikea-pax', paxResolve));
    Object.keys(D()).forEach((id) => {
      const k = D()[id].kind;
      if (k === 'run') C.Products.register(id, famDef(id, (c) => runResolve(id, c)));
      else if (k === 'perMeter') C.Products.register(id, famDef(id, (c) => perMeterResolve(id, c)));
    });
  }
  register();

  /** 3–5 variantai pagal taisykles: be block pažeidimų, surikiuoti pagal kainą. */
  function variants(id, ctx = {}) {
    const L = ctx.L || 300, ceil = ctx.ceil || 260;
    const kind = (D()[id] || {}).kind;
    const cands = kind === 'run' ? [
      { key: 'base', label: 'Tik apatinės spintelės', cfg: { wall: false } },
      { key: 'wall', label: 'Apatinės ir pakabinamos', cfg: { wall: true } },
      { key: 'compact', label: 'Trumpesnė (vieta šaldytuvui 60 cm)', cfg: { wall: true, L: Math.max(120, L - 60) } },
    ].concat(D()[id].params.tallWidth ? [{ key: 'tall', label: 'Su aukšta spintele', cfg: { wall: true, tall: true } }] : [])
      : kind === 'perMeter' ? [
        { key: 'lmdp', label: 'LMDP, visa siena', cfg: { material: 'LMDP' } },
        { key: 'compact', label: 'LMDP, vieta šaldytuvui 60 cm', cfg: { material: 'LMDP', L: Math.max(120, L - 60) } },
        { key: 'mdf', label: 'Dažytas MDF (priedas – pagal užklausą)', cfg: { material: 'MDF' } },
      ]
      : id === 'ikea-metod' ? [
      { key: 'budget', label: 'Biudžetinė (ASKERSUND, žemos sieninės)', cfg: { line: 'ASKERSUND', wallH: 60 } },
      { key: 'white', label: 'Balta lygi (VEDDINGE)', cfg: { line: 'VEDDINGE', wallH: 80 } },
      { key: 'tall', label: 'Su aukšta spinta (STENSUND)', cfg: { line: 'STENSUND', wallH: 80, tall: true } },
      { key: 'classic', label: 'Klasikinė (BODBYN, aukštos sieninės)', cfg: { line: 'BODBYN', wallH: 100 } },
      { key: 'premium', label: 'Premium (VOXTORP, be rankenėlių)', cfg: { line: 'VOXTORP', wallH: 80 } },
    ] : [
      { key: 'budget', label: 'Biudžetinė (FORSAND, varstomos)', cfg: { door: 'FORSAND', interior: 'rail' } },
      { key: 'classic', label: 'Klasikinė (BERGSBO, lentynos)', cfg: { door: 'BERGSBO', interior: 'shelves' } },
      { key: 'baskets', label: 'Su krepšiais (GRIMO)', cfg: { door: 'GRIMO', interior: 'baskets' } },
      { key: 'mirror', label: 'Su veidrodžiu (ÅHEIM)', cfg: { door: 'ÅHEIM', interior: 'rail' } },
      { key: 'sliding', label: 'Stumdomos durys (kaina pagal užklausą)', cfg: { door: 'sliding', interior: 'rail' } },
    ].concat(ctx.L2 >= 150 ? [{ key: 'corner', label: 'Kampinė (L), FORSAND – kampas prielaida', cfg: { shape: 'corner', L2: Math.min(ctx.L2, 240), door: 'FORSAND', interior: 'rail' } }] : []);
    const out = [];
    cands.forEach((v) => {
      const cfg = Object.assign({ L, ceil }, v.cfg, id === 'ikea-pax' && ceil < 238 ? { height: 201 } : {});
      const r = C.resolve(id, cfg);
      const blk = r.violations.filter((x) => x.level === 'block');
      if (blk.length || r.layoutOk === false || !r.modules.length) return;
      out.push({ key: v.key, label: v.label, cfg: r.cfg, price: r.price, len: r.facts.len, warn: r.violations.length, missing: r.lines.some((l) => l.src === 'missing'), res: r });
    });
    out.sort((a, b) => (a.missing - b.missing) || a.price - b.price);
    // kampinė (jei tinka) visada tarp pasiūlymų – vietoj brangiausio
    const ci = out.findIndex((v) => v.key === 'corner');
    if (ci >= 5) out.splice(4, 0, out.splice(ci, 1)[0]);
    return out.slice(0, 5); // kaina pagal užklausą – gale
  }

  /** Plano daiktai: pf-metod (virtuvės linija, 3D – modelis „kitchen“) ir pf-pax (spinta, 3D – „wardrobe“); konfigūracija it.pf, ilgis – it.w. */
  function defineItems() {
    if (!N.ITEMS || N.ITEMS['pf-metod']) return;
    const F = D();
    Object.keys(F).forEach((id) => {
      const it = F[id].item;
      if (it && it.cat && !N.ITEMS[it.cat]) N.ITEMS[it.cat] = Object.assign({ name: F[id].name + ' (konfigūruojama)', price: 'VIR-02', family: id, hidden: true, noSizes: true, wall: true, colors: [['#f2f2ef', 'Balta'], ['#3b3f45', 'Grafito'], ['#c9a27a', 'Ąžuolas']] }, { grp: it.grp, w: it.w, d: it.d, h: it.h, model: it.model, sym: it.sym });
    });
    if (F['ikea-metod']) N.ITEMS['pf-metod'] = { name: 'IKEA METOD virtuvė (konfigūruojama)', grp: 'Virtuvė', w: 300, d: 62, h: 225, model: 'kitchen', sym: 'kitchen', price: 'PF-METOD-B60x60', family: 'ikea-metod', hidden: true, noSizes: true, wall: true, colors: Object.entries(F['ikea-metod'].params.frontColors).map(([k, v]) => [v, k]) };
    if (F['ikea-pax']) N.ITEMS['pf-pax-l'] = { name: 'IKEA PAX kampinė spinta (konfigūruojama)', grp: 'Miegamasis', w: 240, d: 200, h: 236, model: 'paxSystemL', sym: 'deskL', price: 'PF-PAX-K100x58x236', family: 'ikea-pax', hidden: true, noSizes: true, wall: true, colors: Object.entries(F['ikea-pax'].params.doorColors).map(([k, v]) => [v, k]) };
    if (F['ikea-pax']) N.ITEMS['pf-pax'] = { name: 'IKEA PAX spinta (konfigūruojama)', grp: 'Miegamasis', w: 200, d: 60, h: 236, model: 'paxSystem', sym: 'wardrobe', price: 'PF-PAX-K100x58x236', family: 'ikea-pax', hidden: true, noSizes: true, wall: true, colors: Object.entries(F['ikea-pax'].params.doorColors).map(([k, v]) => [v, k]) };
  }
  /** Variantas → plano daiktas (matmenys iš resolve). */
  function itemFor(id, cfg, base) {
    defineItems();
    const r = C.resolve(id, cfg);
    const F = D()[id];
    const col = id === 'ikea-metod' ? F.params.frontColors[r.cfg.line] : id === 'ikea-pax' ? F.params.doorColors[r.cfg.door] || '#f2f2ef' : (base && base.color) || '#f2f2ef';
    const cat = id === 'ikea-metod' ? 'pf-metod' : id === 'ikea-pax' ? (r.cfg.shape === 'corner' ? 'pf-pax-l' : 'pf-pax') : F.item.cat;
    const it = Object.assign(base || { id: N.uid ? N.uid('i') : 'pf' + Date.now(), level: 0, x: 0, y: 0, rot: 0 }, { cat, w: Math.max(10, r.dims.w), d: r.dims.d, h: r.dims.h, color: col });
    const keep = Object.assign({}, r.cfg); if (!(cfg && cfg.keepModules)) { delete keep.modules; delete keep.frames; } delete keep.keepModules;
    it.pf = keep; it.pfL = r.cfg.L;
    return it;
  }

  C.Families = { variants, register, ensurePrices, codes: PR, defineItems, itemFor, PAX_FILL };
})();
