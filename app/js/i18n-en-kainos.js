/* EN vertimai – sritis KAINOS (sesija K; docs/KOMANDA.md 2–3 sk.). Failą keičia tik srities savininkas.
   Įrašai: "Lietuviškas tekstas": "English text". Raktas, kurio jau yra bendrame i18n-en.js, čia perrašo jo vertimą.
   Kraunamas po i18n-en.js (app/index.html), todėl papildo N.I18N.en, o ne jį pakeičia. */
(function () {
  const N = (window.N = window.N || {});
  N.I18N = N.I18N || {};
  const d = {
    "Statyti": "Build",
    "statybos trukmė": "construction time",
    "val.": "h",
    "brigada": "crew",
    "Statyti namą: paleisti statybų simuliaciją": "Build the house: start the construction simulation",
    "Kairėje – pastatytas namas (peržiūra). Paspaudus „Statyti“ namas bus statomas nuo sklypo paruošimo iki apdailos.": "On the left – the finished house (preview). Pressing “Build” builds it from site preparation to finishing.",
    "Išlaidos pagal mėnesius": "Spending by month",
    "Išlaidos pagal mėnesius – lentelė": "Spending by month – table",
    "Daugiausia teks mokėti {m} – {v}. Stulpeliai – mėnesio išlaidos (etapo kaina paskirstyta jo darbo dienoms), oranžinė linija – kaupiamoji suma iki {s}.": "The largest spend falls in {m} – {v}. Bars – monthly spending (each stage's cost spread over its working days), orange line – cumulative total up to {s}.",
    "Tikėtina statybos trukmė (P50): pusė scenarijų baigiasi anksčiau. Pradžia {d}.": "Expected construction time (P50): half of the scenarios finish earlier. Start {d}.",
    "Sklypo paruošimas: nužymėjimas, kasimas, lyginimas, atraminės sienutės, laikina elektra": "Site preparation: setting out, excavation, levelling, retaining walls, temporary power",
    "Sklypo paruošimas: nužymėjimas, kasimas, lyginimas, atraminės sienutės": "Site preparation: setting out, excavation, levelling, retaining walls",
  };
  N.I18N.en = Object.assign(N.I18N.en || {}, d);
})();
