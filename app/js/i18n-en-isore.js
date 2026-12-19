/* EN vertimai – sritis ISORE (sesija X; docs/KOMANDA.md 2–3 sk.). Failą keičia tik srities savininkas.
   Įrašai: "Lietuviškas tekstas": "English text". Raktas, kurio jau yra bendrame i18n-en.js, čia perrašo jo vertimą.
   Kraunamas po i18n-en.js (app/index.html), todėl papildo N.I18N.en, o ne jį pakeičia. */
(function () {
  const N = (window.N = window.N || {});
  N.I18N = N.I18N || {};
  const d = {
    "Dvišlaitis": "Gable",
    "Keturšlaitis (valminis)": "Hip",
    "Pusvalminis": "Half-hip (jerkinhead)",
    "Vienšlaitis": "Mono-pitch (shed)",
    "Barnhouse (be karnizų)": "Barnhouse (no eaves)",
    "Drugelio (V formos)": "Butterfly (V-shaped)",
    "Mansardinis (laužtinis)": "Mansard (gambrel)",
    "Dvišlaitis su kukulėmis": "Gable with dormers",
    "Dvišlaitis su skersiniu frontonu": "Gable with cross gable",
    "Kombinuotas (L / T planui)": "Combined (L / T plan)",
    "Plokščias (neeksploatuojamas)": "Flat (non-accessible)",
    "Plokščias eksploatuojamas (terasa)": "Flat accessible (roof terrace)",
    "Žalias plokščias": "Green flat roof",
  };
  N.I18N.en = Object.assign(N.I18N.en || {}, d);
})();
