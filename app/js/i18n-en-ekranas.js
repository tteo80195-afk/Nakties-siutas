/* EN vertimai – sritis EKRANAS (išdėstymas ir sąsaja; js/ekranas-ui.js). Failą keičia tik srities savininkas.
   Įrašai: "Lietuviškas tekstas": "English text". Kraunamas iš index.html EKRANAS eilutės (ir, jei P įrašys, per i18n.js I18N_AREAS); papildo N.I18N.en, esamų vertimų neperrašo. */
(function () {
  const N = (window.N = window.N || {});
  N.I18N = N.I18N || {};
  const d = {
    "Arba:": "Or:",
    "Daugiau": "More",
    "Daugiau 3D įrankių": "More 3D tools",
    "Daugiau 3D įrankių: dažyti, inžinerija, saulė, nuotraukos, video, 360°": "More 3D tools: paint, services, sun, photos, video, 360°",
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
    // Energija (ekranas-energija.js)
    "Energija": "Energy",
    "Energija ir saulės elektrinė": "Energy and solar power",
    "Saulės elektrinė, poreikis, energinė klasė ir metinės sąnaudos – apytiksliai": "Solar power, demand, energy class and annual costs – approximate",
    "skaičiavimas apytikslis": "approximate calculation",
    "Supaprastintas skaičiavimas pagal STR 2.01.02:2016 iš projekto duomenų – ne energinio naudingumo sertifikatas ir ne pažadas.": "Simplified calculation per STR 2.01.02:2016 from project data – not an energy performance certificate and not a promise.",
    "Saulės elektrinė": "Solar power plant",
    "Saulės elektrinės galia": "Solar plant power",
    "{k} kWp": "{k} kWp",
    "Investicija": "Investment",
    "Metinė gamyba": "Annual yield",
    "moduliai ant stogo – Išorė → Stogas → Saulės elektrinė": "roof modules – Exterior → Roof → Solar power plant",
    "stogo moduliai (Išorė): {n} vnt., {k} kWp": "roof modules (Exterior): {n} pcs, {k} kWp",
    "prielaida {y} kWh/kWp per metus; Lietuvoje orientacinis intervalas ~900–1 050 (PVGIS, EK JRC), priklauso nuo krypties ir šešėlių": "assumption {y} kWh/kWp per year; indicative range in Lithuania ~900–1,050 (PVGIS, EC JRC), depends on orientation and shading",
    "sąmatos skirtumas su elektrine ir be jos": "estimate difference with and without the plant",
    "Poreikis per metus": "Annual demand",
    "Elektra (šilumos siurblys, ventiliatoriai)": "Electricity (heat pump, fans)",
    "Iš saulės elektrinės panaudojama": "Used from solar plant",
    "Šildymo galia (projektinė)": "Heating power (design)",
    "Energinė klasė ir metinės sąnaudos": "Energy class and annual costs",
    "Be saulės elektrinės": "Without solar",
    "Energijos sąnaudos per metus": "Energy costs per year",
    "Šildymo šaltiniai: investicija ir metinės sąnaudos atskirai": "Heat sources: investment and annual costs separately",
    "Sąnaudos / m.": "Costs / yr",
    "Investicijos skirtumas – palyginti su dabartiniu šaltiniu (Kainų sąmata); sąnaudos – normų skaičiavimas.": "Investment difference compared with the current source (estimate); costs – norms calculation.",
    "Skaičiavimas apytikslis: supaprastintai pagal STR 2.01.02:2016 iš projekto duomenų. Tai ne energinio naudingumo sertifikatas ir ne pažadas – tikrosios sąnaudos priklauso nuo gyventojų įpročių, kainų, orų ir įrengimo kokybės.": "Approximate calculation: simplified per STR 2.01.02:2016 from project data. This is not an energy performance certificate and not a promise – real costs depend on occupants' habits, prices, weather and installation quality.",
    "Saulės elektrinė: {k} kWp (apytiksliai).": "Solar plant: {k} kWp (approximate).",
    "Saulės elektrinė pašalinta.": "Solar plant removed.",
    "intervalas {a}–{b}": "range {a}–{b}",
    "Išsamiai – Statybininkas": "Details – Builder",
    "Iki A++ dar netenkina: {l}": "Not yet meeting A++: {l}",
    "A++ reikalavimai pagal projekto duomenis tenkinami": "A++ requirements met according to project data",
    // Kontrolė statybvietoje (ekranas-kontrole.js)
    "Tik neatlikti": "Open only",
    "📷 Nuotraukos saugomos tik šiame įrenginyje – niekur neįkeliamos ir į PDF / CSV nepatenka.": "📷 Photos are stored on this device only – never uploaded and not included in PDF / CSV.",
    "Kada": "When",
    "Kas tikrina": "Checked by",
    "Išsaugoti": "Keep",
    "Nuotrauka": "Photo",
    "Nuotrauka {d}": "Photo {d}",
    "Tikrai ištrinti?": "Really delete?",
    "Ištrinti": "Delete",
    "tik šiame įrenginyje": "this device only",
    "Nuotrauka išsaugota šiame įrenginyje ({n}).": "Photo saved on this device ({n}).",
    "Nuotraukos išsaugoti nepavyko.": "Could not save the photo.",
  };
  if (N.LANG === 'lt') return; // lietuviškai žodyno nereikia (kraunamas ir iš index.html EKRANAS eilutės, kol nėra I18N_AREAS)
  // kitų sričių / P vertimai turi pirmenybę – papildoma tik tai, ko dar nėra
  N.I18N.en = N.I18N.en || {};
  Object.keys(d).forEach((k) => { if (!(k in N.I18N.en)) N.I18N.en[k] = d[k]; });
})();
