/* EN vertimai – sritis INTERJERAS (sesija I; docs/KOMANDA.md 2–3 sk.). Failą keičia tik srities savininkas.
   Įrašai: "Lietuviškas tekstas": "English text". Raktas, kurio jau yra bendrame i18n-en.js, čia perrašo jo vertimą.
   Kraunamas po i18n-en.js (app/index.html), todėl papildo N.I18N.en, o ne jį pakeičia. */
(function () {
  const N = (window.N = window.N || {});
  N.I18N = N.I18N || {};
  const d = {
    "Pakeisti kitu": "Swap for another",
    "pigus": "budget",
    "vidutinis": "mid-range",
    "premium": "premium",
    "Kainos lygis": "Price tier",
    "Kaina apytikslė (pagal vidutines rinkos kainas) – tikslinama pasirinkus konkrečią prekę.": "Approximate price (average market prices) – refined once you pick a specific product.",
    "orientacinė kaina": "indicative price",
    "prielaida – tikslinama": "assumption – to be refined",
    "Šviestuvai": "Lighting",
    "Kita spalva": "Other colour",
    "Visi tipai": "All types",
    "Kitas dydis": "Other size",
    "Kitos prekės": "Other products",
    "Ieškoti pagal pavadinimą, medžiagą…": "Search by name or material…",
    "Bet kokia kaina": "Any price",
    "Pigiau nei dabar": "Cheaper than current",
    "Panaši kaina (±20 %)": "Similar price (±20 %)",
    "Brangiau nei dabar": "More expensive than current",
    "Bet kokia medžiaga": "Any material",
    "Visi gamintojai": "All makers",
    "Artimiausias dydis": "Closest size",
    "Pigiausi pirmi": "Cheapest first",
    "Brangiausi pirmi": "Most expensive first",
    "Pagal šiuos filtrus nieko nerasta – pakeiskite paiešką.": "Nothing matches these filters – change your search.",
    "Rodyti daugiau": "Show more",
    "su PVM": "incl. VAT",
    "Virtuvės planuotojas ↓": "Kitchen planner ↓",
    "Virtuvė suplanuota, bet: {x}": "Kitchen planned, but: {x}",
  };
  N.I18N.en = Object.assign(N.I18N.en || {}, d);
})();
