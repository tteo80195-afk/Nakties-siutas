/* EN vertimai – sritis INTERJERAS (sesija I; docs/KOMANDA.md 2–3 sk.). Failą keičia tik srities savininkas.
   Įrašai: "Lietuviškas tekstas": "English text". Raktas, kurio jau yra bendrame i18n-en.js, čia perrašo jo vertimą.
   Kraunamas po i18n-en.js (app/index.html), todėl papildo N.I18N.en, o ne jį pakeičia. */
(function () {
  const N = (window.N = window.N || {});
  N.I18N = N.I18N || {};
  const d = {
    "Pakeisti kitu": "Swap for another",
    "Kaina apytikslė (pagal vidutines rinkos kainas) – tikslinama pasirinkus konkrečią prekę.": "Approximate price (average market prices) – refined once you pick a specific product.",
    "orientacinė kaina": "indicative price",
    "prielaida – tikslinama": "assumption – to be refined",
    "Šviestuvai": "Lighting",
    "su PVM": "incl. VAT",
  };
  N.I18N.en = Object.assign(N.I18N.en || {}, d);
})();
