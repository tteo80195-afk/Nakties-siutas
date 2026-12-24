/* EN vertimai – sritis APDAILA (sesija A; docs/KOMANDA.md 2–3 sk.). Failą keičia tik srities savininkas.
   Įrašai: "Lietuviškas tekstas": "English text". Raktas, kurio jau yra bendrame i18n-en.js, čia perrašo jo vertimą.
   Kraunamas po i18n-en.js (app/index.html), todėl papildo N.I18N.en, o ne jį pakeičia. */
(function () {
  const N = (window.N = window.N || {});
  N.I18N = N.I18N || {};
  const d = {
    'Kampų lentos': 'Corner boards', 'Baltos kampų lentos': 'White corner boards', 'Be kampų lentų': 'No corner boards',
    'Šaltinis: {s} ({c}), {d}; gaminys {p} €/m² (be įrengimo; prielaida – tikslinama)': 'Source: {s} ({c}), {d}; product {p} €/m² (installation excluded; assumption – to be refined)',
  };
  N.I18N.en = Object.assign(N.I18N.en || {}, d);
})();
