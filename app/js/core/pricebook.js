/* ARCHITEKTURA-v2 E1 (agentas S2). Vienas kainynas.
   N.Core.PriceBook.get(code) → {code, m, d, h, u, name, src, from, checked} arba null.
   Šaltinių eilė (kaip jie sujungiami į N.PRICES): PRICES (prices.js numatytosios, src 'est') → SHEET (kainų lentelė prices-sheet.js,
   src 'sheet') → KAT (baldų / medžiagų katalogas kat-data.js, kodai „KAT-…“); statybininko savi įkainiai (pro.js) – src 'own'.
   from: 'KAT' | 'SHEET' | 'PRICES' | 'OWN' – iš kur kaina; PriceBook.missing(code, name) – trūkstamos kainos eilutė (src 'missing', 0 €). N.PRICES_REV didinamas, kai kainos keičiamos vietoje (pro.js apply).
   N.Core.PriceBook.unit(code, mult) → {m, d, h, t} – vieneto kaina su daugikliu (N.unitPrice – plonas apvalkalas).
   Rinkos +10 % (MARKET) taikoma čia (get, unit) – viena vieta; tiesiogiai N.PRICES skaitantys UI rodo lapo kainą.
   Kraunamas prieš model.js; N.PRICES skaitomas kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  /* Savininko sprendimas 2026-12-20: „statybose niekada nespės ir netilps į kainą“ – KIEKVIENA kaina ir trukmė = rinkos vertė + 10 %
     (įsiūta į skaičiavimą, ne atskira eilutė; jokio kito atskiro rezervo). price – kainų lapo / katalogo / įvertinimo kainos (savi statybininko
     įkainiai, src 'own', – ne); dur – darbų trukmės (schedule.js prepare). Keičiama tik testuose (1 = grynoji rinkos vertė). */
  const MARKET = { price: 1.1, dur: 1.1, label: 'rinka +10 %' };
  const mkOf = (pr) => (pr.src === 'own' ? 1 : MARKET.price);
  const fromOf = (code, pr) => (pr.src === 'own' ? 'OWN' : /^KAT-/.test(code) ? 'KAT' : pr.src === 'sheet' ? 'SHEET' : 'PRICES');
  const get = (code) => {
    const pr = code && N.PRICES && N.PRICES[code];
    if (!pr) return null;
    const k = mkOf(pr); return { code, m: (pr.m || 0) * k, d: (pr.d || 0) * k, h: pr.h || 0, u: pr.u, name: pr.name, src: pr.src || 'est', from: fromOf(code, pr), checked: !!pr.checked };
  };
  const unit = (code, mult = 1) => {
    const pr = code && N.PRICES && N.PRICES[code];
    if (!pr) return { m: 0, d: 0, h: 0, t: 0 };
    const k = mkOf(pr); return { m: pr.m * mult * k, d: pr.d * mult * k, h: pr.h, t: (pr.m + pr.d) * mult * k };
  };
  /** Trūkstama kaina: eilutė su kiekiu ir 0 €, src 'missing' – sąmata niekada tyliai neišmeta elemento. */
  const missing = (code, name) => ({ code: code || 'BE-KODO', m: 0, d: 0, h: 0, u: '', name: name || code || 'Be kainos kodo', src: 'missing', from: 'MISSING', checked: false });
  C.PriceBook = { get, unit, missing, market: MARKET };

  /* ---------- 2026-12-21 (savininkas): lauko elementai įkainojami komponentais ir pagal kokybės lygį ----------
     N.Core.KItems.lines(p, it) → null (daiktas nepaprastas – kaip buvo) | sąmatos eilutės: baseinas (sk-baseinas: korpusas pagal m² vandens paviršiaus + gylio priedas + begalybės kraštas +
     filtravimas + šildymo siurblys + uždanga + kasimas), kubilas (sk-kubilas, hot-tub), pergolė (m²), skėtis, sodo šviestuvas. Kodai POOL-*, NAM-PER-01, LAU-* turi -E / -O / -P galūnes:
     lygis – N.Levels.mode(p) (Ekonomiškai / Optimaliai / Premium; „Rinksiuosi pats“ ir nenustatyta = Optimaliai). Įjungus / išjungus daiktą (pridėjus / ištrynus iš p.items) sąmata keičiasi
     lygiai šių eilučių suma. Eilutės žymimos kaina „preliminari“ (src est) – žr. N.PriceUnc. Failų, kuriuos tvarko Aplinka / Apdaila, nekeičiame – tik skaitome daikto cat, w, d, color, depth. */
  const SUF = { eco: 'E', opt: 'O', prem: 'P' };
  const lvOf = (p) => SUF[(p && p.ui && p.ui.quality) || ''] || 'O';
  const nfm = (v) => (N.fmtN ? N.fmtN(v, 2) : String(Math.round(v * 100) / 100));
  const dimsOf = (it, c) => (N.itemDims ? N.itemDims(it) : { w: it.w || c.w, d: it.d || c.d });
  const isInfinity = (it, c) => {
    if (it.infinity === true) return true;
    const col = (c.colors || []).find((x) => x[0] === String(it.color || '').toLowerCase());
    return !!(col && /begal/i.test(col[1] || ''));
  };
  function row(p, it, stage, code, qty, name, f) {
    const id = /^(POOL|LAU|NAM)-/.test(code) && !/-[EOP]$/.test(code) ? code + '-' + lvOf(p) : code;
    const pr = get(id);
    if (!(qty > 0) || !pr) return null;
    return { stage, id, qty, mult: 1, name, level: it.level, unit: pr.u, b: { f, el: [{ k: 'item', id: it.id }] }, m: pr.m * qty, d: pr.d * qty, t: (pr.m + pr.d) * qty, h: pr.h * qty, src: pr.src };
  }
  const MAP1 = { parasol: ['LAU-SKE-01', 'Skėtis nuo saulės'], 'solar-lamp': ['LAU-LSV-01', 'Sodo šviestuvas'] };
  const KItems = {
    lines(p, it) {
      const c = N.ITEMS && N.ITEMS[it.cat];
      if (!c) return null;
      const dm = dimsOf(it, c), A = (dm.w * dm.d) / 1e4, nm = (N.itemName ? N.itemName(it) : c.name), L = 'landscape', out = [];
      if (it.cat === 'sk-baseinas') {
        const depth = it.depth > 0 ? +it.depth : 1.5, inf = isInfinity(it, c), extra = Math.max(0, (depth - 1.5) / 0.1);
        out.push(row(p, it, L, 'POOL-01', A, nm + ' – korpusas ir danga', `vandens paviršius ${nfm(dm.w / 100)} × ${nfm(dm.d / 100)} m = ${nfm(A)} m²`));
        if (extra > 0) out.push(row(p, it, L, 'POOL-10', A * extra, nm + ' – gylio priedas', `gylis ${nfm(depth)} m (virš 1,5 m: ${nfm(extra)} × 0,1 m) × ${nfm(A)} m²`));
        if (inf) out.push(row(p, it, L, 'POOL-02', A, nm + ' – begalybės kraštas', `begalybės kraštas, ${nfm(A)} m²`));
        out.push(row(p, it, L, 'POOL-11', A, nm + ' – filtravimas', `${nfm(A)} m² paviršiaus`));
        out.push(row(p, it, L, 'POOL-12', 1, nm + ' – šildymo siurblys', '1 kompl.'));
        out.push(row(p, it, L, 'POOL-13', A, nm + ' – uždanga', `${nfm(A)} m²`));
        const vol = A * (depth + 0.3), ex = get('APL-ZEM-01');
        if (ex) out.push({ stage: L, id: 'APL-ZEM-01', qty: vol, mult: 1, name: nm + ' – kasimas ir išvežimas', level: it.level, unit: 'm³', b: { f: `paviršius ${nfm(A)} m² × (gylis ${nfm(depth)} + 0,3 m) = ${nfm(vol)} m³`, el: [{ k: 'item', id: it.id }] }, m: ex.m * vol, d: ex.d * vol, t: (ex.m + ex.d) * vol, h: ex.h * vol, src: ex.src });
        return out.filter(Boolean);
      }
      if (it.cat === 'sk-kubilas' || it.cat === 'hot-tub') {
        out.push(row(p, it, L, 'POOL-03', A, nm + ' – kubilas', `vandens paviršius ${nfm(A)} m²`), row(p, it, L, 'POOL-14', 1, nm + ' – filtras', '1 kompl.'), row(p, it, L, 'POOL-15', 1, nm + ' – šildymas', '1 kompl.'), row(p, it, L, 'POOL-16', 1, nm + ' – dangtis', '1 vnt.'));
        return out.filter(Boolean);
      }
      if (it.cat === 'sk-pergola') { const r = row(p, it, L, 'NAM-PER-01', A, nm, `${nfm(dm.w / 100)} × ${nfm(dm.d / 100)} m = ${nfm(A)} m²`); return r ? [r] : null; }
      if (c.price && /^(LAU|NAM|POOL|KIE|EPO|ARCH)-/.test(c.price) && !/-[EOP]$/.test(c.price)) { // bet kuris katalogo daiktas su K lygių kodu (pvz. gultas LAU-GUL-01, pavėsinė LAU-PAV-01)
        const q = c.perM2 ? A : c.perM ? dm.w / 100 : 1, r = row(p, it, c.outdoor ? L : 'furniture', c.price, q, nm, c.perM2 ? `${nfm(dm.w / 100)} × ${nfm(dm.d / 100)} m = ${nfm(A)} m²` : c.perM ? `ilgis ${nfm(dm.w / 100)} m` : '1 vnt.');
        return r ? [r] : null;
      }
      if (MAP1[it.cat]) { const r = row(p, it, L, MAP1[it.cat][0], 1, nm || MAP1[it.cat][1], '1 vnt.'); return r ? [r] : null; }
      return null;
    },
  };
  C.KItems = KItems;
  C.kItemsWrap = function () { // iškviečiama iš estimate.js: apgaubia N.Core.itemLines / itemQuote
    if (!C.itemLines || C.itemLines.kWrapped) return;
    const base = C.itemLines, baseQ = C.itemQuote;
    C.itemLines = (p, it) => KItems.lines(p, it) || base(p, it);
    C.itemLines.kWrapped = true; C.itemLines.familyAware = base.familyAware;
    if (baseQ) C.itemQuote = (p, it) => { const k = KItems.lines(p, it); return k ? k.reduce((a, l) => a + l.t, 0) : baseQ(p, it); };
  };
})();
