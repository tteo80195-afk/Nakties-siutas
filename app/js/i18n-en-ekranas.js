/* EN vertimai – sritis EKRANAS (išdėstymas ir sąsaja; js/ekranas-ui.js). Failą keičia tik srities savininkas.
   Įrašai: "Lietuviškas tekstas": "English text". Kraunamas po i18n-en.js (i18n.js I18N_AREAS – prašymas P), papildo N.I18N.en. */
(function () {
  const N = (window.N = window.N || {});
  N.I18N = N.I18N || {};
  const d = {
    "Rinktis šabloną": "Choose a template",
    "Arba:": "Or:",
    "Daugiau": "More",
    "Daugiau 3D įrankių": "More 3D tools",
    "Daugiau 3D įrankių: dažyti, inžinerija, saulė, nuotraukos, video, 360°, vaizdai": "More 3D tools: paint, services, sun, photos, video, 360°, views",
    "Daugiau įrankių nėra": "No more tools",
    "įjungta": "on",
    "Rezultato santrauka": "Result summary",
    "Namo vaizdas": "House view",
    "Jūsų namo santrauka": "Your house at a glance",
    "tikėtinas intervalas su rizikomis": "likely range including risks",
    "{a}–{b} mėn.": "{a}–{b} months",
    "mėn.": "months",
    "miegamieji": "bedrooms",
    "a": "a",
    "Atsisiųsti": "Download",
    "PDF, brėžiniai, sąmata Excel, pirkinių sąrašas, 3D modeliai": "PDF, drawings, Excel estimate, shopping list, 3D models",
  };
  N.I18N.en = Object.assign(N.I18N.en || {}, d);
})();
