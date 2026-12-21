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
    const id = /^(POOL|LAU|NAM|KIE|EPO|ARCH)-/.test(code) && !/-[EOP]$/.test(code) ? code + '-' + lvOf(p) : code;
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
        /* Aplinkos modelis (parts3d/i-sklypas-vanduo2.js): w × d – visa aikštelė; aplink – apvadas A (0,5–1,0 m = 0,14 × min(w, d)) ir akmens kraštas 0,3 m, vanduo viduje.
           Variantas: formos stilius v[3] (0 stačiakampis, 1 apvalus, 2 begalybės, 3 natūralus) ir aikštelės tipas (indeksas % 3: 0 trinkelės, 1 keramika 60×60, 2 terasinė lenta). */
        const SKD = N.SkDaiktai, v = SKD && SKD.variantOf ? SKD.variantOf('sk-baseinas', it.color) : [null, it.color, null, 0], st = v[3] || 0, vi = SKD && SKD.VAR && SKD.VAR['sk-baseinas'] ? Math.max(0, SKD.VAR['sk-baseinas'].indexOf(v)) : 0, apT = vi % 3;
        const w = dm.w / 100, d = dm.d / 100, ap = Math.max(0.5, Math.min(1.0, 0.14 * Math.min(w, d))), ix = Math.max(0.3, w / 2 - ap - 0.3), iz = Math.max(0.3, d / 2 - ap - 0.3);
        const water = st === 1 ? Math.PI * Math.min(ix, iz) ** 2 : st === 3 ? 4 * ix * iz * 0.9 : 4 * ix * iz, apron = Math.max(0, w * d - (w - 2 * ap) * (d - 2 * ap));
        const depth = it.depth > 0 ? +it.depth : 1.5, inf = st === 2 || it.infinity === true, extra = Math.max(0, (depth - 1.5) / 0.1), shape = ['stačiakampis', 'apvalus', 'begalybės', 'natūralus'][st];
        out.push(row(p, it, L, 'POOL-01', water, nm + ' – korpusas ir danga', `${shape} baseinas: vandens paviršius ${nfm(water)} m² (aikštelė ${nfm(w)} × ${nfm(d)} m, apvadas ${nfm(ap)} m)`));
        if (extra > 0) out.push(row(p, it, L, 'POOL-10', water * extra, nm + ' – gylio priedas', `gylis ${nfm(depth)} m (virš 1,5 m: ${nfm(extra)} × 0,1 m) × ${nfm(water)} m²`));
        if (inf) out.push(row(p, it, L, 'POOL-02', water, nm + ' – begalybės kraštas', `begalybės kraštas, ${nfm(water)} m²`));
        out.push(row(p, it, L, 'POOL-11', water, nm + ' – filtravimas', `${nfm(water)} m² paviršiaus`));
        out.push(row(p, it, L, 'POOL-12', 1, nm + ' – šildymo siurblys', '1 kompl.'));
        out.push(row(p, it, L, 'POOL-13', water, nm + ' – uždanga', `${nfm(water)} m²`));
        out.push(row(p, it, L, ['KIE-01', 'KIE-02', 'KIE-03'][apT], apron, nm + ' – aikštelė aplink (' + ['trinkelės', 'keraminės plytelės', 'terasinė lenta'][apT] + ')', `aikštelė ${nfm(w)} × ${nfm(d)} m − (${nfm(w - 2 * ap)} × ${nfm(d - 2 * ap)} m) = ${nfm(apron)} m² su pagrindu`));
        out.push(row(p, it, L, 'LAU-GUL-01', 2, nm + ' – gultai', '2 vnt. (kaip 3D modelyje)'), row(p, it, L, 'LAU-SKE-01', 1, nm + ' – skėtis', '1 vnt. (kaip 3D modelyje)'));
        const vol = water * (depth + 0.3), ex = get('APL-ZEM-01');
        if (ex) out.push({ stage: L, id: 'APL-ZEM-01', qty: vol, mult: 1, name: nm + ' – kasimas ir išvežimas', level: it.level, unit: 'm³', b: { f: `vandens paviršius ${nfm(water)} m² × (gylis ${nfm(depth)} + 0,3 m) = ${nfm(vol)} m³`, el: [{ k: 'item', id: it.id }] }, m: ex.m * vol, d: ex.d * vol, t: (ex.m + ex.d) * vol, h: ex.h * vol, src: ex.src });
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
  /** Kainų intervalas kainyno kodui (3 lygiai): nuo Ekonomiškai iki Premium, tikėtina – Optimaliai; preliminari (est). Variantų katalogui: kiekvienas variantas gali rodyti „nuo X iki Y €/vnt.“. */
  KItems.range = (code, mult = 1) => { const t3 = ['E', 'O', 'P'].map((x) => get(code + '-' + x)); if (t3.some((x) => !x)) return null; const v = t3.map((x) => (x.m + x.d) * mult); return { lo: v[0], mid: v[1], hi: v[2], unit: t3[1].u, prelim: t3.every((x) => x.src === 'est'), codes: ['E', 'O', 'P'].map((x) => code + '-' + x) }; };
  /** Variantų katalogui (Variantai): kiemo dangų ir epoksido tipų kainų kodai – kiekvienam variantui rodyti `N.Core.KItems.range(kodas)` („nuo lo iki hi €/vnt., tikėtina mid“, preliminari). */
  KItems.CODES = { kiemas: { trinkelės: 'KIE-01', keramika: 'KIE-02', 'terasinė lenta': 'KIE-03', žvyras: 'KIE-04' }, epoksidas: { 'vienspalvis / grafitas': 'EPO-01', dribsniai: 'EPO-02', metalizuotas: 'EPO-03' }, 'lauko daiktai': { gultas: 'LAU-GUL-01', skėtis: 'LAU-SKE-01', šviestuvas: 'LAU-LSV-01', pavėsinė: 'LAU-PAV-01' } };
  C.KItems = KItems;
  C.kItemsWrap = function () { // iškviečiama iš estimate.js: apgaubia N.Core.itemLines / itemQuote
    if (!C.itemLines || C.itemLines.kWrapped) return;
    const base = C.itemLines, baseQ = C.itemQuote;
    C.itemLines = (p, it) => KItems.lines(p, it) || base(p, it);
    C.itemLines.kWrapped = true; C.itemLines.familyAware = base.familyAware;
    if (baseQ) C.itemQuote = (p, it) => { const k = KItems.lines(p, it); return k ? k.reduce((a, l) => a + l.t, 0) : baseQ(p, it); };
  };
})();
