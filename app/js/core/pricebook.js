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
})();
