/* Sugeneruota iš data/schedule/lt-vienbutis.json (node tools/schedule-data.js) – rankomis neredaguoti. */
(function () {
  const N = (window.N = window.N || {});
  N.SCHEDULE_DATA = {
 "id": "lt-vienbutis",
 "version": 1,
 "title": "Vieno buto gyvenamojo namo statybos etapai, sezoninės taisyklės, rizikos ir klimatas (Lietuva)",
 "preparedBy": "TYRĖJAS (komandos tyrimas)",
 "checkedAt": "2026-12-13",
 "notes": [
  "Trukmės – darbo dienomis (d.d.) ~130 m² vieno aukšto namui, jei durationUnit = workdays; calendar – kalendorinės dienos.",
  "Kur šaltinio nėra, laukas source = TODO-patikrinti (prielaida); sąsajoje rodoma pilka žyme „prielaida“.",
  "paymentShare – procentai; kiekvienos sistemos (frame, masonry) suma = 100.",
  "Kaina simuliatoriuje imama iš sąmatos etapų (estStages), o paymentShare naudojamas kaip dalijimo svoris, kai keli etapai dalijasi tą patį sąmatos etapą. Etapų be estStages kaina = paymentShare × sąmatos suma (ne sąmatoje)."
 ],
 "units": {
  "durationWorkdays": "d.d. (arba kalendorinės d., žr. durationUnit)",
  "waitAfterDays": "kalendorinės dienos",
  "paymentShare": "%",
  "temperature": "°C",
  "money": "€ (1 T = 1 €)"
 },
 "area": {
  "baseM2": {
   "value": 130,
   "source": "tyrimo prielaida: trukmės pateiktos ~130 m² namui",
   "fieldSource": "TODO-patikrinti"
  },
  "exponent": {
   "value": 0.8,
   "source": "TODO-patikrinti"
  },
  "note": "Darbo trukmė dauginama iš (plotas / 130)^0,8 tiems etapams, kurių scalesWithArea = true."
 },
 "noticeWaitWorkdays": {
  "value": 10,
  "source": "Statybos įstatymo 27² str. (infolex.lt/ta/77961:str27-2): statybos darbus galima pradėti ne anksčiau kaip po 10 darbo dienų nuo pranešimo apie statybos pradžią užregistravimo Infostatyboje; įstatymo redakcija keičiasi 2027-05-01 – patikrinti e-tar.lt (2026-12-19)",
  "note": "Pranešimas apie statybos pradžią ir laukimas iki darbų pradžios (10 darbo dienų)."
 },
 "climate": {
  "station": "Vilnius",
  "normal": "SKN 1991–2020",
  "monthlyMeanC": [
   -3.7,
   -3.1,
   0.7,
   7.4,
   12.9,
   16.3,
   18.5,
   17.6,
   12.6,
   6.8,
   1.9,
   -2
  ],
  "source": "meteo.lt (LHMT klimato normos 1991–2020)",
  "checkedAt": "2026-12-13",
  "noiseC": {
   "value": 3,
   "source": "TODO-patikrinti",
   "note": "Atsitiktinis kiekvieno mėnesio nuokrypis ±3 °C (tolygusis skirstinys)."
  },
  "interpolation": {
   "value": "linear-mid-month",
   "source": "TODO-patikrinti",
   "note": "Dienos vidurkis – tiesinė interpoliacija tarp mėnesių vidurių."
  }
 },
 "seasonRules": {
  "minWetTempC": {
   "value": 5,
   "source": "Sika, Murator (skiediniai, klijai, tinkai, lyginamieji mišiniai ≥ +5 °C); EN 13670 (šviežias betonas neturi užšalti iki 5 MPa)"
  },
  "winterMeasures": {
   "costPct": {
    "min": 5,
    "max": 10,
    "source": "TODO-patikrinti: paieška 2026-12-19 – viešo LT šaltinio su procentu nerasta (finonamai.lt Cramo straipsnis: šildymas lyginamas su prastovų nuostoliais); 5–10 % – prielaida, tikslinti rangovo pasiūlyme"
   },
   "durationFactor": {
    "value": 1.2,
    "source": "TODO-patikrinti"
   },
   "note": "Žiemos priemonės (šildymas, uždangos, priedai): šaltomis dienomis šlapieji lauko darbai vyksta 1/1,2 greičiu, etapas brangsta 5–10 %."
  },
  "groundMonths": {
   "value": [
    4,
    5,
    6,
    7,
    8,
    9,
    10
   ],
   "source": "tyrimas: žemės ir betono aplinkos darbai bal.–spal.",
   "fieldSource": "TODO-patikrinti"
  },
  "temporaryHeating": {
   "eurPerM2Day": {
    "value": 0.3,
    "source": "TODO-patikrinti: skaičiavimas, ne rinkos šaltinis (2026-12-19): ~130 m² namas, ~350 m³, ΔT ≈ 15 K, nesandarus apvalkalas ~2 oro keitimai/val. ≈ 3,5–6 kW elektros šildytuvais × 24 val. × ~0,2 €/kWh ≈ 17–29 €/parą ≈ 0,13–0,22 €/m²/d.; 0,3 – su atsarga (šlapių darbų džiovinimas)"
   },
   "note": "Vidaus šlapieji procesai žiemą galimi, kai namas uždarytas (langai sumontuoti) ir šildomas; laikinas šildymas – papildoma eilutė.",
   "heatMonths": {
    "value": [
     10,
     11,
     12,
     1,
     2,
     3,
     4
    ],
    "source": "kainų pokalbis 2026-12-14: laikinas šildymas tik šildymo sezono mėnesiais (spalis–balandis), kitais mėnesiais 0 € (≈, prielaida – tikslinama)"
   }
  },
  "screed": {
   "weeksPerCmUpTo4": {
    "value": 1,
    "source": "Quick-Step DUK; Weitzer pagal ÖNORM B5236"
   },
   "factorBeyond4": {
    "value": 2,
    "source": "Quick-Step DUK; Weitzer pagal ÖNORM B5236 (6 cm ≈ 8 sav.)"
   },
   "maxMoistureCM": {
    "value": 2,
    "heatedFloorValue": 1.8,
    "source": "Quick-Step DUK; Weitzer pagal ÖNORM B5236"
   },
   "defaultCm": {
    "value": 5,
    "source": "finonamai.lt (2026): grindų betonas kietėja 7–28 d., šildomas – pirmas kaitinimas po 21 d.; 5 cm – prielaida (vidutinis storis su grindiniu šildymu)",
    "note": "Numatytasis storis, kai yra grindinis šildymas; karkasiniam namui ant polių – be lyginamojo sluoksnio."
   }
  },
  "indoorTempFromOutdoor": {
   "value": "uždarame nešildomame name vidaus temperatūra ≈ lauko",
   "source": "TODO-patikrinti"
  }
 },
 "priceDrift": {
  "annualPct": {
   "value": 3.5,
   "min": 2,
   "max": 5,
   "source": "kainų pokalbis 2026-12-14: ≈ 3,5 %/m. (2–5 %); palyginimui 2025 m. statybos kainų augimas: EE +1,6 % (stat.ee, IV k. / metai), LV +2,1 % (stat.gov.lv, 2025-07), FI +0,9 % (stat.fi), PL +3,8–6,2 %; LT indeksas (statistika.gov.lt) paieškoje nepasiekiamas – TODO-patikrinti. Gali būti per didelis (2,5 % realiau), bet palikta pokalbio verte"
  },
  "monthlyPct": {
   "value": 0.3,
   "source": "kaimynų statybos kainų indeksai 2025–2026 (PL +3,8–6,2 %, LV +1,9–2 %, EE +1,5 % per metus); LT indeksas – TODO (VDA)"
  },
  "materialsShare": {
   "value": "pagal sąmatą (medžiagos / visa suma)",
   "source": "app/js/estimate.js"
  }
 },
 "stages": [
  {
   "id": "K01",
   "system": "frame",
   "name_i18n_key": "Sklypo paruošimas: nužymėjimas, kasimas, lyginimas, atraminės sienutės, laikina elektra",
   "durationWorkdays": {
    "min": 2,
    "mode": 3,
    "max": 5
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [],
   "afterNotice": true,
   "seasonRule": {
    "type": "any"
   },
   "waitAfterDays": null,
   "paymentShare": 2,
   "estStages": [
    "prep",
    "found"
   ],
   "view3d": [
    "prep"
   ],
   "source": "finonamai.lt (etapai), prielaida d.d.",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "finonamai.lt"
   },
   "checkedAt": "2026-12-13",
   "qtyGroup": "site",
   "fixedDays": 2.8,
   "estLines": [
    "PAM-08"
   ],
   "estLinesOnly": true,
   "anim": {
    "phases": [
     {
      "id": "setout",
      "label": "Nužymėjimas",
      "share": 10
     },
     {
      "id": "dig",
      "label": "Kasimas ir nuimamas augalinis gruntas",
      "share": 35
     },
     {
      "id": "level",
      "label": "Lyginimas ir užpylimas",
      "share": 30
     },
     {
      "id": "walls",
      "label": "Atraminės sienutės",
      "share": 25
     }
    ],
    "machines": [
     "ekskavatorius",
     "savivartis"
    ],
    "workers": 2,
    "kind": "prep"
   }
  },
  {
   "id": "K02",
   "system": "frame",
   "name_i18n_key": "Žemės darbai ir pamatai (poliai su rostverku arba plokštė)",
   "durationWorkdays": {
    "min": 6,
    "mode": 8,
    "max": 12
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "K01"
   ],
   "seasonRule": {
    "type": "wet-outdoor",
    "concrete": true,
    "winterMeasures": true
   },
   "waitAfterDays": {
    "min": 7,
    "mode": 7,
    "max": 7,
    "kind": "concrete"
   },
   "paymentShare": 10,
   "estStages": [
    "found"
   ],
   "view3d": [
    "found"
   ],
   "source": "finonamai.lt, EN 13670",
   "fieldSources": {
    "durationWorkdays": "finonamai.lt",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "EN 13670; Sika, Murator",
    "waitAfterDays": "finonamai.lt (betonas kietėja 7–28 d.)"
   },
   "checkedAt": "2026-12-13",
   "qtyGroup": "cellar",
   "fixedDays": 0,
   "crew": 3.1,
   "crewSource": "kalibruota etaloniniam 129 m² namui (karkasas): 148 val. ÷ tyrimo trukmė 7.9 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "dig",
      "label": "Kasimas",
      "share": 25
     },
     {
      "id": "form",
      "label": "Klojiniai ir armatūra",
      "share": 40
     },
     {
      "id": "pour",
      "label": "Betonavimas",
      "share": 20
     },
     {
      "id": "cure",
      "label": "Kietėjimas (laukimas)",
      "share": 15
     }
    ],
    "machines": [
     "betono maišyklė",
     "ekskavatorius"
    ],
    "workers": 5,
    "kind": "found"
   }
  },
  {
   "id": "K03",
   "system": "frame",
   "name_i18n_key": "Karkasas, stogo konstrukcija ir danga",
   "durationWorkdays": {
    "min": 8,
    "mode": 10,
    "max": 15
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "K02"
   ],
   "seasonRule": {
    "type": "dry"
   },
   "waitAfterDays": null,
   "paymentShare": 25,
   "estStages": [
    "shell",
    "roof"
   ],
   "view3d": [
    "shell",
    "roof"
   ],
   "source": "finonamai.lt (~2 sav.)",
   "fieldSources": {
    "durationWorkdays": "finonamai.lt (karkasas, stogo konstrukcija ir danga ~2 sav.)",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "finonamai.lt „Medinio namo kėlimo technologija“ (sausasis būdas, galima žiemą)"
   },
   "checkedAt": "2026-12-13",
   "crew": 12.7,
   "crewSource": "kalibruota etaloniniam 129 m² namui (karkasas): 754 val. ÷ tyrimo trukmė 9.9 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "walls",
      "label": "Karkaso sienos",
      "share": 45
     },
     {
      "id": "slab",
      "label": "Perdangos",
      "share": 20
     },
     {
      "id": "roof",
      "label": "Stogo konstrukcija ir danga",
      "share": 35
     }
    ],
    "machines": [
     "kranas"
    ],
    "workers": 6,
    "kind": "frame"
   }
  },
  {
   "id": "K04",
   "system": "frame",
   "name_i18n_key": "Langai ir lauko durys",
   "durationWorkdays": {
    "min": 2,
    "mode": 3,
    "max": 5
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "K03"
   ],
   "closesHouse": true,
   "leadTimeWeeks": {
    "min": 6,
    "max": 10,
    "source": "TODO-patikrinti"
   },
   "seasonRule": {
    "type": "any"
   },
   "waitAfterDays": null,
   "paymentShare": 12,
   "estStages": [
    "openings"
   ],
   "view3d": [
    "openings"
   ],
   "source": "finonamai.lt; gamybos laikas – prielaida",
   "fieldSources": {
    "durationWorkdays": "finonamai.lt (nuo kelių dienų iki savaitės)",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "finonamai.lt"
   },
   "checkedAt": "2026-12-13",
   "crew": 2.2,
   "crewSource": "kalibruota etaloniniam 129 m² namui (karkasas): 39 val. ÷ tyrimo trukmė 3 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "windows",
      "label": "Langai",
      "share": 70
     },
     {
      "id": "doors",
      "label": "Lauko durys",
      "share": 30
     }
    ],
    "machines": [],
    "workers": 3,
    "kind": "openings"
   }
  },
  {
   "id": "K05",
   "system": "frame",
   "name_i18n_key": "Šiltinimas, vėjo ir garo izoliacija",
   "durationWorkdays": {
    "min": 5,
    "mode": 7,
    "max": 10
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "K04"
   ],
   "seasonRule": {
    "type": "any"
   },
   "waitAfterDays": null,
   "paymentShare": 6,
   "estStages": [
    "shell"
   ],
   "view3d": [],
   "source": "prielaida",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "TODO-patikrinti"
   },
   "checkedAt": "2026-12-13",
   "crew": 1.6,
   "crewSource": "kalibruota etaloniniam 129 m² namui (karkasas): 67 val. ÷ tyrimo trukmė 6.9 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "wind",
      "label": "Vėjo izoliacija",
      "share": 30
     },
     {
      "id": "wool",
      "label": "Šiltinimas",
      "share": 50
     },
     {
      "id": "vapor",
      "label": "Garo izoliacija",
      "share": 20
     }
    ],
    "machines": [],
    "workers": 3,
    "kind": "insul"
   }
  },
  {
   "id": "K06",
   "system": "frame",
   "name_i18n_key": "Inžineriniai tinklai ir sistemos (elektra, VN, ŠVOK, rekuperacija)",
   "durationWorkdays": {
    "min": 8,
    "mode": 12,
    "max": 18
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "K05"
   ],
   "seasonRule": {
    "type": "any"
   },
   "waitAfterDays": null,
   "paymentShare": 12,
   "estStages": [
    "mep"
   ],
   "view3d": [
    "mep"
   ],
   "source": "prielaida",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "TODO-patikrinti"
   },
   "checkedAt": "2026-12-13",
   "crew": 3.6,
   "crewSource": "kalibruota etaloniniam 129 m² namui (karkasas): 253 val. ÷ tyrimo trukmė 11.9 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "rough",
      "label": "Vamzdžiai ir kabeliai",
      "share": 55
     },
     {
      "id": "equipment",
      "label": "Įranga (šildymas, rekuperacija)",
      "share": 45
     }
    ],
    "machines": [],
    "workers": 3,
    "kind": "mep"
   }
  },
  {
   "id": "K07",
   "system": "frame",
   "name_i18n_key": "Sandarumo bandymas n50 (tarpinis)",
   "durationWorkdays": {
    "min": 1,
    "mode": 1,
    "max": 2
   },
   "durationUnit": "workdays",
   "scalesWithArea": false,
   "dependsOn": [
    "K05",
    "K06"
   ],
   "optionalMitigation": "n50mid",
   "seasonRule": {
    "type": "any"
   },
   "waitAfterDays": null,
   "paymentShare": 0.5,
   "estStages": [
    "mep"
   ],
   "estLines": [
    "PAR-07"
   ],
   "estLinesOnly": true,
   "view3d": [],
   "source": "STR 2.01.02 (privalomas A++)",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "requirement": "STR 2.01.02:2016 (A++ – sandarumo bandymas privalomas)"
   },
   "checkedAt": "2026-12-13",
   "anim": {
    "phases": [
     {
      "id": "test",
      "label": "Sandarumo bandymas",
      "share": 100
     }
    ],
    "machines": [],
    "workers": 2,
    "kind": "test"
   }
  },
  {
   "id": "K08",
   "system": "frame",
   "name_i18n_key": "Fasadas: dailylentės arba tinkas",
   "durationWorkdays": {
    "min": 6,
    "mode": 10,
    "max": 15
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "K04"
   ],
   "seasonRule": {
    "type": "wet-outdoor",
    "onlyIf": "plaster",
    "months": [
     4,
     5,
     6,
     7,
     8,
     9,
     10
    ],
    "winterMeasures": true
   },
   "waitAfterDays": {
    "min": 2,
    "mode": 4,
    "max": 7,
    "kind": "plaster",
    "onlyIf": "plaster"
   },
   "paymentShare": 8,
   "estStages": [
    "facade"
   ],
   "view3d": [
    "facade"
   ],
   "source": "Sika, Murator; prielaida d.d.",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "Sika, Murator (tinkas ≥ +5 °C); dailylentės – bet kada",
    "waitAfterDays": "TODO-patikrinti"
   },
   "checkedAt": "2026-12-13",
   "crew": 4,
   "crewSource": "kalibruota etaloniniam 129 m² namui (karkasas): 239 val. ÷ tyrimo trukmė 9.9 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "insul",
      "label": "Fasado šiltinimas ir armavimas",
      "share": 55
     },
     {
      "id": "finish",
      "label": "Tinkas / dailylentės",
      "share": 45
     }
    ],
    "machines": [
     "pastoliai"
    ],
    "workers": 4,
    "kind": "facade"
   }
  },
  {
   "id": "K09",
   "system": "frame",
   "name_i18n_key": "Grindų lyginamasis sluoksnis",
   "durationWorkdays": {
    "min": 1,
    "mode": 2,
    "max": 3
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "K06"
   ],
   "optionalScreed": true,
   "seasonRule": {
    "type": "wet-indoor"
   },
   "waitAfterDays": {
    "kind": "screed"
   },
   "paymentShare": 3,
   "estStages": [
    "interior"
   ],
   "estLines": [
    "GRI-01"
   ],
   "estLinesOnly": true,
   "view3d": [],
   "source": "Quick-Step, ÖNORM B5236",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "Sika, Murator (≥ +5 °C)",
    "waitAfterDays": "Quick-Step DUK; Weitzer pagal ÖNORM B5236"
   },
   "checkedAt": "2026-12-13",
   "crew": 4.3,
   "crewSource": "kalibruota etaloniniam 129 m² namui (karkasas): 52 val. ÷ tyrimo trukmė 2 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "screed",
      "label": "Lyginamasis sluoksnis",
      "share": 100
     }
    ],
    "machines": [
     "maišyklė-siurblys"
    ],
    "workers": 3,
    "kind": "screed"
   }
  },
  {
   "id": "K10",
   "system": "frame",
   "name_i18n_key": "Vidaus apdaila: GK, glaistas, dažai, plytelės, grindys, durys",
   "durationWorkdays": {
    "min": 20,
    "mode": 30,
    "max": 40
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "K06",
    "K09"
   ],
   "seasonRule": {
    "type": "wet-indoor"
   },
   "waitAfterDays": null,
   "paymentShare": 17,
   "estStages": [
    "interior",
    "furniture"
   ],
   "view3d": [
    "interior",
    "furniture"
   ],
   "source": "prielaida",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "Sika, Murator (≥ +5 °C); drėgmė ≤ 2,0 % CM – Quick-Step"
   },
   "checkedAt": "2026-12-13",
   "crew": 2.9,
   "crewSource": "kalibruota etaloniniam 129 m² namui (karkasas): 522 val. ÷ tyrimo trukmė 29.8 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "gk",
      "label": "Gipso kartonas ir tinkas",
      "share": 30
     },
     {
      "id": "paint",
      "label": "Glaistymas ir dažymas",
      "share": 25
     },
     {
      "id": "floor",
      "label": "Grindys ir plytelės",
      "share": 30
     },
     {
      "id": "doors",
      "label": "Durys, baldai",
      "share": 15
     }
    ],
    "machines": [],
    "workers": 4,
    "kind": "interior"
   }
  },
  {
   "id": "K11",
   "system": "frame",
   "name_i18n_key": "Aplinka: nuogrinda, takai, lietaus vanduo",
   "durationWorkdays": {
    "min": 4,
    "mode": 6,
    "max": 10
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "K08"
   ],
   "seasonRule": {
    "type": "ground"
   },
   "waitAfterDays": null,
   "paymentShare": 4,
   "estStages": [
    "landscape"
   ],
   "view3d": [
    "landscape"
   ],
   "source": "prielaida",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "TODO-patikrinti"
   },
   "checkedAt": "2026-12-13",
   "crew": 5.1,
   "crewSource": "kalibruota etaloniniam 129 m² namui (karkasas): 181 val. ÷ tyrimo trukmė 6 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "drain",
      "label": "Nuogrinda ir lietaus vanduo",
      "share": 30
     },
     {
      "id": "paths",
      "label": "Takai ir dangos",
      "share": 45
     },
     {
      "id": "green",
      "label": "Veja ir sodinimas",
      "share": 25
     }
    ],
    "machines": [
     "savivartis",
     "volelis"
    ],
    "workers": 3,
    "kind": "landscape"
   }
  },
  {
   "id": "K12",
   "system": "frame",
   "name_i18n_key": "Galutinis n50, energinis sertifikatas, kadastriniai matavimai, deklaracija",
   "durationWorkdays": {
    "min": 15,
    "mode": 25,
    "max": 40
   },
   "durationUnit": "calendar",
   "scalesWithArea": false,
   "dependsOn": [
    "K10",
    "K11"
   ],
   "finalTest": true,
   "seasonRule": {
    "type": "any"
   },
   "waitAfterDays": null,
   "paymentShare": 0.5,
   "estStages": [
    "prep"
   ],
   "estLines": [
    "PAR-08"
   ],
   "estLinesOnly": true,
   "view3d": [],
   "source": "straipsnis TODO-patikrinti; trukmė – prielaida",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti"
   },
   "checkedAt": "2026-12-13",
   "anim": {
    "phases": [
     {
      "id": "cert",
      "label": "Sertifikatai, matavimai, deklaracija",
      "share": 100
     }
    ],
    "machines": [],
    "workers": 1,
    "kind": "final"
   }
  },
  {
   "id": "M01",
   "system": "masonry",
   "name_i18n_key": "Sklypo paruošimas: nužymėjimas, kasimas, lyginimas, atraminės sienutės",
   "durationWorkdays": {
    "min": 2,
    "mode": 3,
    "max": 5
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [],
   "afterNotice": true,
   "seasonRule": {
    "type": "any"
   },
   "waitAfterDays": null,
   "paymentShare": 2,
   "estStages": [
    "prep",
    "found"
   ],
   "view3d": [
    "prep"
   ],
   "source": "prielaida",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "TODO-patikrinti"
   },
   "checkedAt": "2026-12-13",
   "qtyGroup": "site",
   "fixedDays": 2.8,
   "estLines": [
    "PAM-08"
   ],
   "estLinesOnly": true,
   "anim": {
    "phases": [
     {
      "id": "setout",
      "label": "Nužymėjimas",
      "share": 10
     },
     {
      "id": "dig",
      "label": "Kasimas ir nuimamas augalinis gruntas",
      "share": 35
     },
     {
      "id": "level",
      "label": "Lyginimas ir užpylimas",
      "share": 30
     },
     {
      "id": "walls",
      "label": "Atraminės sienutės",
      "share": 25
     }
    ],
    "machines": [
     "ekskavatorius",
     "savivartis"
    ],
    "workers": 2,
    "kind": "prep"
   }
  },
  {
   "id": "M02",
   "system": "masonry",
   "name_i18n_key": "Juostiniai pamatai ir cokolis",
   "durationWorkdays": {
    "min": 10,
    "mode": 14,
    "max": 20
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "M01"
   ],
   "seasonRule": {
    "type": "wet-outdoor",
    "concrete": true,
    "winterMeasures": true
   },
   "waitAfterDays": {
    "min": 7,
    "mode": 10,
    "max": 14,
    "kind": "concrete"
   },
   "paymentShare": 12,
   "estStages": [
    "found"
   ],
   "view3d": [
    "found"
   ],
   "source": "finonamai.lt (kietėjimas 7–28 d.)",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "EN 13670; Sika, Murator",
    "waitAfterDays": "finonamai.lt (betonas kietėja 7–28 d.)"
   },
   "checkedAt": "2026-12-13",
   "qtyGroup": "cellar",
   "fixedDays": 0,
   "crew": 1.8,
   "crewSource": "kalibruota etaloniniam 129 m² namui (mūras): 148 val. ÷ tyrimo trukmė 13.9 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "dig",
      "label": "Kasimas",
      "share": 25
     },
     {
      "id": "form",
      "label": "Klojiniai ir armatūra",
      "share": 40
     },
     {
      "id": "pour",
      "label": "Betonavimas",
      "share": 20
     },
     {
      "id": "cure",
      "label": "Kietėjimas (laukimas)",
      "share": 15
     }
    ],
    "machines": [
     "betono maišyklė",
     "ekskavatorius"
    ],
    "workers": 5,
    "kind": "found"
   }
  },
  {
   "id": "M03",
   "system": "masonry",
   "name_i18n_key": "Mūras (sienos, pertvaros, sąramos)",
   "durationWorkdays": {
    "min": 12,
    "mode": 18,
    "max": 25
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "M02"
   ],
   "seasonRule": {
    "type": "wet-outdoor",
    "winterMeasures": true
   },
   "waitAfterDays": null,
   "paymentShare": 18,
   "estStages": [
    "shell"
   ],
   "view3d": [
    "shell"
   ],
   "source": "Sika, Murator",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "Sika, Murator (mūro skiedinys ≥ +5 °C)"
   },
   "checkedAt": "2026-12-13",
   "crew": 2.1,
   "crewSource": "kalibruota etaloniniam 129 m² namui (mūras): 226 val. ÷ tyrimo trukmė 17.9 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "walls",
      "label": "Sienų mūrijimas",
      "share": 75
     },
     {
      "id": "lintels",
      "label": "Sąramos ir pertvaros",
      "share": 25
     }
    ],
    "machines": [
     "kranas"
    ],
    "workers": 3,
    "kind": "walls"
   }
  },
  {
   "id": "M04",
   "system": "masonry",
   "name_i18n_key": "Monolitinis žiedas arba perdanga",
   "durationWorkdays": {
    "min": 3,
    "mode": 5,
    "max": 8
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "M03"
   ],
   "seasonRule": {
    "type": "wet-outdoor",
    "concrete": true,
    "winterMeasures": true
   },
   "waitAfterDays": {
    "min": 14,
    "mode": 21,
    "max": 28,
    "kind": "concrete"
   },
   "paymentShare": 6,
   "estStages": [
    "shell"
   ],
   "view3d": [],
   "source": "finonamai.lt",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "EN 13670",
    "waitAfterDays": "finonamai.lt (14–28 d. iki pilnos apkrovos)"
   },
   "checkedAt": "2026-12-13",
   "crew": 2.5,
   "crewSource": "kalibruota etaloniniam 129 m² namui (mūras): 75 val. ÷ tyrimo trukmė 5 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "form",
      "label": "Klojiniai",
      "share": 40
     },
     {
      "id": "pour",
      "label": "Žiedas / perdanga",
      "share": 60
     }
    ],
    "machines": [
     "betono siurblys"
    ],
    "workers": 4,
    "kind": "ring"
   }
  },
  {
   "id": "M05",
   "system": "masonry",
   "name_i18n_key": "Stogas su danga",
   "durationWorkdays": {
    "min": 10,
    "mode": 12,
    "max": 18
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "M04"
   ],
   "seasonRule": {
    "type": "dry"
   },
   "waitAfterDays": null,
   "paymentShare": 18,
   "estStages": [
    "roof"
   ],
   "view3d": [
    "roof"
   ],
   "source": "prielaida",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "TODO-patikrinti"
   },
   "checkedAt": "2026-12-13",
   "crew": 6.6,
   "crewSource": "kalibruota etaloniniam 129 m² namui (mūras): 473 val. ÷ tyrimo trukmė 11.9 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "truss",
      "label": "Gegnės ir apkalimas",
      "share": 50
     },
     {
      "id": "cover",
      "label": "Stogo danga",
      "share": 50
     }
    ],
    "machines": [
     "kranas"
    ],
    "workers": 4,
    "kind": "roof"
   }
  },
  {
   "id": "M06",
   "system": "masonry",
   "name_i18n_key": "Langai ir lauko durys",
   "durationWorkdays": {
    "min": 2,
    "mode": 3,
    "max": 5
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "M05"
   ],
   "closesHouse": true,
   "leadTimeWeeks": {
    "min": 6,
    "max": 10,
    "source": "TODO-patikrinti"
   },
   "seasonRule": {
    "type": "any"
   },
   "waitAfterDays": null,
   "paymentShare": 10,
   "estStages": [
    "openings"
   ],
   "view3d": [
    "openings"
   ],
   "source": "finonamai.lt",
   "fieldSources": {
    "durationWorkdays": "finonamai.lt (nuo kelių dienų iki savaitės)",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "finonamai.lt"
   },
   "checkedAt": "2026-12-13",
   "crew": 2.2,
   "crewSource": "kalibruota etaloniniam 129 m² namui (mūras): 39 val. ÷ tyrimo trukmė 3 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "windows",
      "label": "Langai",
      "share": 70
     },
     {
      "id": "doors",
      "label": "Lauko durys",
      "share": 30
     }
    ],
    "machines": [],
    "workers": 3,
    "kind": "openings"
   }
  },
  {
   "id": "M07",
   "system": "masonry",
   "name_i18n_key": "Inžineriniai tinklai ir sistemos",
   "durationWorkdays": {
    "min": 8,
    "mode": 12,
    "max": 18
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "M06"
   ],
   "seasonRule": {
    "type": "any"
   },
   "waitAfterDays": null,
   "paymentShare": 10,
   "estStages": [
    "mep"
   ],
   "view3d": [
    "mep"
   ],
   "source": "prielaida",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "TODO-patikrinti"
   },
   "checkedAt": "2026-12-13",
   "crew": 3.6,
   "crewSource": "kalibruota etaloniniam 129 m² namui (mūras): 253 val. ÷ tyrimo trukmė 11.9 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "rough",
      "label": "Vamzdžiai ir kabeliai",
      "share": 55
     },
     {
      "id": "equipment",
      "label": "Įranga (šildymas, rekuperacija)",
      "share": 45
     }
    ],
    "machines": [],
    "workers": 3,
    "kind": "mep"
   }
  },
  {
   "id": "M08",
   "system": "masonry",
   "name_i18n_key": "Vidaus tinkavimas",
   "durationWorkdays": {
    "min": 6,
    "mode": 9,
    "max": 12
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "M07"
   ],
   "seasonRule": {
    "type": "wet-indoor"
   },
   "waitAfterDays": {
    "min": 14,
    "mode": 21,
    "max": 28,
    "kind": "plaster",
    "indoor": true
   },
   "paymentShare": 5,
   "estStages": [
    "interior"
   ],
   "view3d": [],
   "source": "prielaida",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "Sika, Murator (≥ +5 °C)",
    "waitAfterDays": "TODO-patikrinti"
   },
   "checkedAt": "2026-12-13",
   "crew": 4.2,
   "crewSource": "kalibruota etaloniniam 129 m² namui (mūras): 223 val. ÷ tyrimo trukmė 8.9 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "plaster",
      "label": "Vidaus tinkas",
      "share": 100
     }
    ],
    "machines": [
     "tinko mašina"
    ],
    "workers": 3,
    "kind": "plaster"
   },
   "estLines": [
    "SAP-10",
    "SAP-11"
   ]
  },
  {
   "id": "M09",
   "system": "masonry",
   "name_i18n_key": "Grindų lyginamasis sluoksnis",
   "durationWorkdays": {
    "min": 1,
    "mode": 2,
    "max": 3
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "M08"
   ],
   "optionalScreed": true,
   "seasonRule": {
    "type": "wet-indoor"
   },
   "waitAfterDays": {
    "kind": "screed"
   },
   "paymentShare": 3,
   "estStages": [
    "interior"
   ],
   "estLines": [
    "GRI-01"
   ],
   "estLinesOnly": true,
   "view3d": [],
   "source": "Quick-Step",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "Sika, Murator (≥ +5 °C)",
    "waitAfterDays": "Quick-Step DUK; Weitzer pagal ÖNORM B5236"
   },
   "checkedAt": "2026-12-13",
   "crew": 4.3,
   "crewSource": "kalibruota etaloniniam 129 m² namui (mūras): 52 val. ÷ tyrimo trukmė 2 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "screed",
      "label": "Lyginamasis sluoksnis",
      "share": 100
     }
    ],
    "machines": [
     "maišyklė-siurblys"
    ],
    "workers": 3,
    "kind": "screed"
   }
  },
  {
   "id": "M10",
   "system": "masonry",
   "name_i18n_key": "Fasado šiltinimas ir tinkas",
   "durationWorkdays": {
    "min": 10,
    "mode": 14,
    "max": 20
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "M06"
   ],
   "seasonRule": {
    "type": "wet-outdoor",
    "onlyIf": "plaster",
    "months": [
     4,
     5,
     6,
     7,
     8,
     9,
     10
    ],
    "winterMeasures": true
   },
   "waitAfterDays": null,
   "paymentShare": 6,
   "estStages": [
    "facade"
   ],
   "view3d": [
    "facade"
   ],
   "source": "Sika, Murator",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "Sika, Murator (tinkas ≥ +5 °C); ventiliuojamas fasadas be tinko – bet kada (TODO-patikrinti)"
   },
   "checkedAt": "2026-12-13",
   "crew": 2.9,
   "crewSource": "kalibruota etaloniniam 129 m² namui (mūras): 244 val. ÷ tyrimo trukmė 13.9 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "insul",
      "label": "Fasado šiltinimas ir armavimas",
      "share": 55
     },
     {
      "id": "finish",
      "label": "Tinkas / dailylentės",
      "share": 45
     }
    ],
    "machines": [
     "pastoliai"
    ],
    "workers": 4,
    "kind": "facade"
   }
  },
  {
   "id": "M11",
   "system": "masonry",
   "name_i18n_key": "Vidaus apdaila",
   "durationWorkdays": {
    "min": 20,
    "mode": 30,
    "max": 40
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "M09"
   ],
   "seasonRule": {
    "type": "wet-indoor"
   },
   "waitAfterDays": null,
   "paymentShare": 6,
   "paymentShareCheck": {
    "status": "TODO-patikrinti",
    "note": "Mūro vidaus apdaila 6 %, o karkaso (K10) – 17 %: atrodo per maža; laukiama kainų patvirtinimo. Kol kas paliekama kaip tyrime."
   },
   "estStages": [
    "interior",
    "furniture"
   ],
   "view3d": [
    "interior",
    "furniture"
   ],
   "source": "prielaida",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "Sika, Murator (≥ +5 °C); drėgmė ≤ 2,0 % CM – Quick-Step"
   },
   "checkedAt": "2026-12-13",
   "crew": 1.8,
   "crewSource": "kalibruota etaloniniam 129 m² namui (mūras): 324 val. ÷ tyrimo trukmė 29.8 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "gk",
      "label": "Gipso kartonas ir tinkas",
      "share": 30
     },
     {
      "id": "paint",
      "label": "Glaistymas ir dažymas",
      "share": 25
     },
     {
      "id": "floor",
      "label": "Grindys ir plytelės",
      "share": 30
     },
     {
      "id": "doors",
      "label": "Durys, baldai",
      "share": 15
     }
    ],
    "machines": [],
    "workers": 4,
    "kind": "interior"
   },
   "estLines": [
    "SAP-12",
    "VON-07",
    "NAM-GRB-01-E",
    "NAM-GRB-01-O",
    "NAM-GRB-01-P",
    "NAM-LGA-01-E",
    "NAM-LGA-01-O",
    "NAM-LGA-01-P",
    "NAM-PRI-01-E",
    "NAM-PRI-01-O",
    "NAM-PRI-01-P"
   ]
  },
  {
   "id": "M12",
   "system": "masonry",
   "name_i18n_key": "Aplinka",
   "durationWorkdays": {
    "min": 4,
    "mode": 6,
    "max": 10
   },
   "durationUnit": "workdays",
   "scalesWithArea": true,
   "dependsOn": [
    "M10"
   ],
   "seasonRule": {
    "type": "ground"
   },
   "waitAfterDays": null,
   "paymentShare": 3,
   "estStages": [
    "landscape"
   ],
   "view3d": [
    "landscape"
   ],
   "source": "prielaida",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti",
    "seasonRule": "TODO-patikrinti"
   },
   "checkedAt": "2026-12-13",
   "crew": 5.1,
   "crewSource": "kalibruota etaloniniam 129 m² namui (mūras): 181 val. ÷ tyrimo trukmė 6 d. – prielaida, tikslinama",
   "anim": {
    "phases": [
     {
      "id": "drain",
      "label": "Nuogrinda ir lietaus vanduo",
      "share": 30
     },
     {
      "id": "paths",
      "label": "Takai ir dangos",
      "share": 45
     },
     {
      "id": "green",
      "label": "Veja ir sodinimas",
      "share": 25
     }
    ],
    "machines": [
     "savivartis",
     "volelis"
    ],
    "workers": 3,
    "kind": "landscape"
   }
  },
  {
   "id": "M13",
   "system": "masonry",
   "name_i18n_key": "Sandarumas, sertifikatas, deklaracija",
   "durationWorkdays": {
    "min": 15,
    "mode": 25,
    "max": 40
   },
   "durationUnit": "calendar",
   "scalesWithArea": false,
   "dependsOn": [
    "M11",
    "M12"
   ],
   "finalTest": true,
   "seasonRule": {
    "type": "any"
   },
   "waitAfterDays": null,
   "paymentShare": 1,
   "estStages": [
    "prep"
   ],
   "estLines": [
    "PAR-08",
    "PAR-10",
    "PAR-11"
   ],
   "estLinesOnly": true,
   "view3d": [],
   "source": "prielaida",
   "fieldSources": {
    "durationWorkdays": "TODO-patikrinti",
    "paymentShare": "TODO-patikrinti"
   },
   "checkedAt": "2026-12-13",
   "anim": {
    "phases": [
     {
      "id": "cert",
      "label": "Sertifikatai, matavimai, deklaracija",
      "share": 100
     }
    ],
    "machines": [],
    "workers": 1,
    "kind": "final"
   }
  }
 ],
 "risks": [
  {
   "id": "R1",
   "name_i18n_key": "Lietinga savaitė – stogo ir karkaso darbai stabtelėjo",
   "stagesApplicable": [
    "K03",
    "M05",
    "K11",
    "M12"
   ],
   "per": "week",
   "probability": 0.2,
   "probabilityModifiers": [
    {
     "months": [
      11,
      12,
      1,
      2,
      3
     ],
     "set": 0.3
    }
   ],
   "timeImpactDays": {
    "min": 2,
    "max": 3,
    "unit": "workdays"
   },
   "costImpact": {
    "kind": "eur",
    "min": 0,
    "max": 0
   },
   "mitigations": [
    {
     "id": "temproof",
     "delayFactor": 0.5,
     "stages": [
      "K03",
      "M05"
     ]
    }
   ],
   "source": "TODO-patikrinti",
   "sourceNote": "prielaida (meteo.lt kritulių dienų normos – TODO)"
  },
  {
   "id": "R2",
   "name_i18n_key": "Šaltis šlapiesiems procesams",
   "stagesApplicable": [
    "K02",
    "K08",
    "K09",
    "K10",
    "M02",
    "M03",
    "M04",
    "M08",
    "M09",
    "M10",
    "M11"
   ],
   "per": "deterministic",
   "probability": 1,
   "probabilityModifiers": [],
   "timeImpactDays": {
    "rule": "laukti, kol dienos vidurkis ≥ +5 °C"
   },
   "costImpact": {
    "kind": "pct",
    "min": 0,
    "max": 0,
    "note": "arba žiemos priemonės +5–10 %"
   },
   "mitigations": [
    {
     "id": "winter"
    },
    {
     "id": "heating"
    }
   ],
   "source": "Sika, Murator, meteo.lt"
  },
  {
   "id": "R3",
   "name_i18n_key": "Užšalo šviežias betonas – perdaryti",
   "stagesApplicable": [
    "K02",
    "M02",
    "M04"
   ],
   "per": "stage",
   "condition": "coldWithoutWinterMeasures",
   "probability": 0.3,
   "probabilityModifiers": [
    {
     "mitigation": "winter",
     "set": 0
    }
   ],
   "timeImpactDays": {
    "min": 5,
    "max": 10,
    "unit": "workdays"
   },
   "costImpact": {
    "kind": "pct",
    "of": "stage",
    "min": 60,
    "max": 100
   },
   "mitigations": [
    {
     "id": "winter"
    }
   ],
   "source": "TODO-patikrinti",
   "sourceNote": "EN 13670 (5 MPa riba); tikimybė – prielaida"
  },
  {
   "id": "R4",
   "name_i18n_key": "Medžiagų kainų šuolis",
   "stagesApplicable": [],
   "per": "project",
   "probability": 0.1,
   "probabilityModifiers": [
    {
     "mitigation": "prebuy",
     "set": 0
    }
   ],
   "timeImpactDays": {
    "min": 0,
    "max": 0,
    "unit": "workdays"
   },
   "costImpact": {
    "kind": "pct",
    "of": "remainingMaterials",
    "min": 5,
    "max": 10
   },
   "mitigations": [
    {
     "id": "prebuy"
    }
   ],
   "source": "TODO-patikrinti",
   "sourceNote": "kaimynų indeksai +1,5–6,2 % per metus (dreifas, žr. priceDrift); šuolis – prielaida"
  },
  {
   "id": "R5",
   "name_i18n_key": "Vėluoja langų tiekėjas",
   "stagesApplicable": [
    "K04",
    "M06"
   ],
   "per": "stage",
   "timing": "beforeStart",
   "probability": 0.25,
   "probabilityModifiers": [
    {
     "mitigation": "earlyorder",
     "set": 0.05,
     "source": "TODO-patikrinti"
    }
   ],
   "timeImpactDays": {
    "min": 5,
    "max": 15,
    "unit": "workdays"
   },
   "costImpact": {
    "kind": "eur",
    "min": 0,
    "max": 0
   },
   "mitigations": [
    {
     "id": "earlyorder"
    }
   ],
   "source": "TODO-patikrinti",
   "sourceNote": "pristatymo laikas ir tikimybė – prielaida"
  },
  {
   "id": "R6",
   "name_i18n_key": "Vėluoja ESO prijungimas – reikia generatoriaus",
   "stagesApplicable": [
    "K06",
    "K07",
    "K08",
    "K09",
    "K10",
    "K11",
    "K12",
    "M07",
    "M08",
    "M09",
    "M10",
    "M11",
    "M12",
    "M13"
   ],
   "per": "project",
   "timing": "beforeFinal",
   "probability": 0.3,
   "probabilityModifiers": [
    {
     "mitigation": "eso",
     "set": 0.1,
     "source": "TODO-patikrinti"
    }
   ],
   "timeImpactDays": {
    "min": 20,
    "max": 40,
    "unit": "calendar"
   },
   "costImpact": {
    "kind": "eur",
    "min": 300,
    "max": 600
   },
   "mitigations": [
    {
     "id": "eso"
    }
   ],
   "source": "TODO-patikrinti",
   "sourceNote": "prielaida"
  },
  {
   "id": "R7",
   "name_i18n_key": "Nepraėjo sandarumo bandymas (n50 > 0,6)",
   "stagesApplicable": [
    "K07",
    "K12",
    "M13"
   ],
   "per": "finalTest",
   "probability": 0.15,
   "probabilityModifiers": [
    {
     "mitigation": "n50mid",
     "set": 0.05
    }
   ],
   "timeImpactDays": {
    "min": 2,
    "max": 5,
    "unit": "workdays"
   },
   "costImpact": {
    "kind": "eur",
    "min": 300,
    "max": 800
   },
   "mitigations": [
    {
     "id": "n50mid"
    }
   ],
   "source": "TODO-patikrinti",
   "sourceNote": "STR 2.01.02 10 lent. (n50 ≤ 0,6 A++); tikimybė – prielaida"
  },
  {
   "id": "R8",
   "name_i18n_key": "Meistro klaida (angos, nuolydžiai, sandarinimas)",
   "stagesApplicable": [
    "*"
   ],
   "per": "stage",
   "probability": 0.08,
   "probabilityModifiers": [
    {
     "mitigation": "supervisor",
     "multiply": 0.5
    }
   ],
   "timeImpactDays": {
    "min": 2,
    "max": 5,
    "unit": "workdays"
   },
   "costImpact": {
    "kind": "pct",
    "of": "stage",
    "min": 1,
    "max": 3
   },
   "mitigations": [
    {
     "id": "supervisor"
    }
   ],
   "source": "TODO-patikrinti",
   "sourceNote": "prielaida"
  },
  {
   "id": "R9",
   "name_i18n_key": "Brigada neatvyko arba užimta kitame objekte",
   "stagesApplicable": [
    "*"
   ],
   "per": "junction",
   "timing": "beforeStart",
   "probability": 0.2,
   "probabilityModifiers": [
    {
     "mitigation": "crew",
     "multiply": 0.5,
     "source": "TODO-patikrinti"
    }
   ],
   "timeImpactDays": {
    "min": 3,
    "max": 10,
    "unit": "workdays"
   },
   "costImpact": {
    "kind": "eur",
    "min": 0,
    "max": 0
   },
   "mitigations": [
    {
     "id": "crew"
    }
   ],
   "source": "TODO-patikrinti",
   "sourceNote": "prielaida"
  },
  {
   "id": "R10",
   "name_i18n_key": "Silpnas gruntas arba gruntinis vanduo",
   "stagesApplicable": [
    "K02",
    "M02"
   ],
   "per": "stage",
   "probability": 0.1,
   "probabilityModifiers": [
    {
     "noMitigation": "geology",
     "set": 0.25
    }
   ],
   "timeImpactDays": {
    "min": 3,
    "max": 8,
    "unit": "workdays"
   },
   "costImpact": {
    "kind": "pct",
    "of": "stage",
    "min": 10,
    "max": 25
   },
   "mitigations": [
    {
     "id": "geology"
    }
   ],
   "source": "TODO-patikrinti",
   "sourceNote": "prielaida"
  },
  {
   "id": "R11",
   "name_i18n_key": "Statybos inspekcijos patikra rado pažeidimų",
   "stagesApplicable": [
    "*"
   ],
   "per": "project",
   "probability": 0.05,
   "probabilityModifiers": [],
   "timeImpactDays": {
    "min": 0,
    "max": 5,
    "unit": "workdays"
   },
   "costImpact": {
    "kind": "eur",
    "min": 0,
    "max": 0,
    "note": "galima nuobauda – TODO-patikrinti"
   },
   "mitigations": [],
   "source": "TODO-patikrinti",
   "sourceNote": "prielaida; žaidėjo pasirinkimas – laikytis projekto"
  },
  {
   "id": "R12",
   "name_i18n_key": "Vagystė aikštelėje",
   "stagesApplicable": [
    "K02",
    "K03",
    "K04",
    "K06",
    "M02",
    "M03",
    "M05",
    "M06",
    "M07"
   ],
   "per": "project",
   "probability": 0.05,
   "probabilityModifiers": [
    {
     "mitigation": "fence",
     "multiply": 0.2,
     "source": "TODO-patikrinti"
    }
   ],
   "timeImpactDays": {
    "min": 1,
    "max": 3,
    "unit": "workdays"
   },
   "costImpact": {
    "kind": "pct",
    "of": "stageMaterials",
    "min": 1,
    "max": 2
   },
   "mitigations": [
    {
     "id": "fence"
    }
   ],
   "source": "TODO-patikrinti",
   "sourceNote": "prielaida"
  }
 ],
 "mitigations": [
  {
   "id": "winter",
   "name_i18n_key": "Žiemos priemonės",
   "effect_i18n_key": "Šaltomis dienomis šlapieji lauko darbai vyksta (+20 % trukmės), nėra betono užšalimo rizikos",
   "price": {
    "kind": "pctStageWhenUsed",
    "min": 5,
    "max": 10
   },
   "default": false,
   "source": "TODO-patikrinti: LT žiemos betonavimo priedų procentų viešai nerasta (paieška 2026-12-19); EN 13670 – betonas neturi užšalti iki 5 MPa; palikta 5–10 % prielaida"
  },
  {
   "id": "heating",
   "name_i18n_key": "Laikinas šildymas žiemą",
   "effect_i18n_key": "Uždarame name vidaus šlapieji darbai ir džiūvimas vyksta ir šaltuoju metu",
   "price": {
    "kind": "perHeatDayM2",
    "value": 0.3
   },
   "default": true,
   "source": "TODO-patikrinti"
  },
  {
   "id": "temproof",
   "name_i18n_key": "Laikinas stogas (uždanga)",
   "effect_i18n_key": "Lietus stabdo stogo ir karkaso darbus perpus trumpiau",
   "price": {
    "kind": "eur",
    "value": 300
   },
   "default": false,
   "source": "TODO-patikrinti",
   "sourceNote": "tyrimo rizikų lentelė R1 (prielaida)"
  },
  {
   "id": "earlyorder",
   "name_i18n_key": "Langus užsakyti anksčiau (patikimas tiekėjas)",
   "effect_i18n_key": "Langų vėlavimo tikimybė 25 % → 5 %",
   "price": {
    "kind": "pctStage",
    "stages": [
     "K04",
     "M06"
    ],
    "value": 5
   },
   "default": false,
   "source": "TODO-patikrinti",
   "sourceNote": "R5: užsakyti anksčiau / kitas tiekėjas +5 %; tikimybės sumažėjimas – prielaida"
  },
  {
   "id": "prebuy",
   "name_i18n_key": "Medžiagas įsigyti iš anksto",
   "effect_i18n_key": "Nėra kainų kilimo ir šuolio; sandėliavimas +1 % medžiagų",
   "price": {
    "kind": "pctMaterials",
    "value": 1
   },
   "default": false,
   "source": "TODO-patikrinti",
   "sourceNote": "R4 (prielaida)"
  },
  {
   "id": "eso",
   "name_i18n_key": "Anksti pateikti ESO prašymą",
   "effect_i18n_key": "Prijungimo vėlavimo tikimybė 30 % → 10 %",
   "price": {
    "kind": "eur",
    "value": 0
   },
   "default": false,
   "source": "TODO-patikrinti"
  },
  {
   "id": "n50mid",
   "name_i18n_key": "Tarpinis sandarumo bandymas n50",
   "effect_i18n_key": "Galutinio bandymo nesėkmės tikimybė 15 % → 5 %",
   "price": {
    "kind": "pctTotal",
    "value": 0.5
   },
   "default": true,
   "attachTo": [
    "K07",
    "M08"
   ],
   "source": "TODO-patikrinti",
   "sourceNote": "kaina – K07 mokėjimo dalis 0,5 %; R7: tarpinis testas sumažina tikimybę iki 0,05 (prielaida)"
  },
  {
   "id": "supervisor",
   "name_i18n_key": "Techninis prižiūrėtojas",
   "effect_i18n_key": "Meistrų klaidų tikimybė perpus mažesnė",
   "price": {
    "kind": "pctTotal",
    "value": 1.5
   },
   "default": false,
   "source": "paslaugos.lt (2026-12-19): techninė priežiūra individualiam namui nuo 600 € / projektą arba nuo 300 € / mėn. (≈ 12–14 mėn. ⇒ 3 600–4 200 € ≈ 1,5 % 250 tūkst. € namo); procentas – prielaida",
   "sourceNote": "R8 (prielaida)"
  },
  {
   "id": "crew",
   "name_i18n_key": "Rezervinė brigada",
   "effect_i18n_key": "Brigados neatvykimo tikimybė perpus mažesnė",
   "price": {
    "kind": "pctLabour",
    "value": 10
   },
   "default": false,
   "source": "TODO-patikrinti",
   "sourceNote": "R9 (+10 % darbo – prielaida)"
  },
  {
   "id": "geology",
   "name_i18n_key": "Geologiniai tyrimai",
   "effect_i18n_key": "Silpno grunto rizika 25 % → 10 %",
   "price": {
    "kind": "estimateLine",
    "line": "PAR-02"
   },
   "default": true,
   "source": "TODO-patikrinti",
   "sourceNote": "R10 (prielaida); kaina – sąmatos eilutė PAR-02"
  },
  {
   "id": "quickscreed",
   "name_i18n_key": "Greitai džiūstantis išlyginamasis sluoksnis",
   "effect_i18n_key": "Lyginamasis sluoksnis paruoštas dangai per ~2 sav., nepriklausomai nuo storio",
   "price": {
    "kind": "perM2",
    "value": 5,
    "stages": [
     "K09",
     "M09"
    ]
   },
   "dryDays": {
    "value": 14,
    "source": "TODO-patikrinti"
   },
   "default": false,
   "source": "TODO-patikrinti",
   "sourceNote": "kaina (~5 €/m² priedų ir greito mišinio) ir džiūvimo laikas – prielaida; tikrinti pagal gamintojų duomenis"
  },
  {
   "id": "fence",
   "name_i18n_key": "Tvora ir kamera aikštelėje",
   "effect_i18n_key": "Vagystės tikimybė 5 % → 1 %",
   "price": {
    "kind": "eur",
    "value": 400
   },
   "default": false,
   "source": "TODO-patikrinti",
   "sourceNote": "R12 (prielaida)"
  }
 ],
 "productivity": {
  "note": "K, 2026-12-19. Etapo trukmė = darbo valandos (kainyno h × sąmatos kiekis) ÷ (brigada × 8 val. × našumo koeficientas); brigada auga su namo dydžiu (plotas ÷ 130)^crewGrowth. Brigadų dydžiai (etapo laukas crew) sukalibruoti: etaloniniam ~130 m² namui (seimos-100 – mūras, tas pats su SIE-04 – karkasas) trukmė = tyrimo trukmė (durationWorkdays.mode); skriptas data/schedule/kalibravimas.js. Sklypo paruošimas ir rūsio iškasa – kiekis ÷ brigados našumas (siteNorms). min / max – tos pačios proporcijos kaip durationWorkdays.",
  "hoursPerDay": 8,
  "efficiency": {
   "value": 0.75,
   "source": "TODO-patikrinti: prielaida – efektyvus darbo laikas ~75 % (tiekimas, pertraukos, derinimas); vidutinė statybų praktika 65–80 %"
  },
  "crewGrowth": {
   "value": 0.2,
   "source": "TODO-patikrinti: prielaida – didesniame name dirba didesnė brigada; (plotas ÷ 130)^0,2 su (plotas ÷ 130)^0,8 trukmės eksponente (area.exponent) sutampa"
  },
  "siteNorms": [
   {
    "id": "N-PAR04",
    "codes": [
     "PAR-04"
    ],
    "stages": [
     "prep"
    ],
    "qtyGroup": "site",
    "perCrewDay": 1500,
    "unit": "m²",
    "label": "Augalinio grunto nukasimas (ekskavatorius / buldozeris)",
    "source": "TODO-patikrinti: prielaida – 1 000–2 000 m² per dieną, ~0,3 m sluoksnis"
   },
   {
    "id": "N-ZEM01",
    "codes": [
     "APL-ZEM-01"
    ],
    "stages": [
     "prep"
    ],
    "qtyGroup": "site",
    "perCrewDay": 100,
    "unit": "m³",
    "label": "Iškasa ir grunto išvežimas (ekskavatorius + savivarčiai)",
    "source": "paslaugos.lt 2026-12-19: mini ekskavatorius 35–55 €/h, ~15–25 m³/h su pakrovimu; ~100 m³ per 8 val. dieną su išvežimu – prielaida"
   },
   {
    "id": "N-PAR06",
    "codes": [
     "PAR-06"
    ],
    "stages": [
     "prep"
    ],
    "qtyGroup": "site",
    "perCrewDay": 120,
    "unit": "m³",
    "label": "Grunto užpylimas ir sutankinimas (ekskavatorius, volelis)",
    "source": "TODO-patikrinti: prielaida – 100–150 m³ per dieną sluoksniais po 30 cm"
   },
   {
    "id": "N-PAM08",
    "codes": [
     "PAM-08"
    ],
    "stages": [
     "found"
    ],
    "qtyGroup": "site",
    "perCrewDay": 8,
    "unit": "m²",
    "label": "Atraminė gelžbetonio sienutė (klojiniai, armatūra, betonas; 4 žm. brigada)",
    "source": "TODO-patikrinti: prielaida – 6–10 m² sienutės per dieną; betono kietėjimas (7 d.) – etapo laukimas"
   },
   {
    "id": "N-PAM04",
    "codes": [
     "PAM-04"
    ],
    "stages": [
     "found"
    ],
    "qtyGroup": "cellar",
    "perCrewDay": 150,
    "unit": "m³",
    "label": "Rūsio iškasa (ekskavatorius + savivarčiai)",
    "source": "TODO-patikrinti: prielaida – 100–200 m³ per dieną"
   },
   {
    "id": "N-ZEM02",
    "codes": [
     "APL-ZEM-02"
    ],
    "stages": [
     "prep"
    ],
    "qtyGroup": "site",
    "perCrewDay": 150,
    "unit": "m³",
    "label": "Grunto kasimas ir sukrovimas (ekskavatorius)",
    "source": "TODO-patikrinti: prielaida – ~15–20 m³/val. be išvežimo (paslaugos.lt ekskavatoriai 25–45 €/val.)"
   },
   {
    "id": "N-ZEM03",
    "codes": [
     "APL-ZEM-03"
    ],
    "stages": [
     "prep"
    ],
    "qtyGroup": "site",
    "perCrewDay": 300,
    "unit": "m³",
    "label": "Grunto išvežimas savivarčiais (vyksta lygiagrečiai su kasimu)",
    "source": "TODO-patikrinti: prielaida – 2–3 savivarčiai, ~30 reisų per dieną po 10 m³; dalis laiko sutampa su kasimu"
   },
   {
    "id": "N-LYG01",
    "codes": [
     "APL-LYG-01"
    ],
    "stages": [
     "prep"
    ],
    "qtyGroup": "site",
    "perCrewDay": 1500,
    "unit": "m²",
    "label": "Aikštelės lyginimas (greideris / buldozeris)",
    "source": "TODO-patikrinti: prielaida – 1 000–2 000 m² per dieną"
   },
   {
    "id": "N-COK01",
    "codes": [
     "APL-COK-01"
    ],
    "stages": [
     "found"
    ],
    "qtyGroup": "site",
    "perCrewDay": 8,
    "unit": "m²",
    "label": "Cokolio / atraminė monolitinė juosta (klojiniai, armatūra, betonas)",
    "source": "TODO-patikrinti: prielaida – kaip atraminė sienutė PAM-08 (6–10 m² per dieną)"
   }
  ]
 },
 "animation": {
  "note": "K, 2026-12-19. Duomenų struktūra etapų animacijoms (E11): kiekvienas etapas – fazės (dalis % etapo darbo trukmės), technika ir dirbančiųjų skaičius vaizdui; N.Schedule.animPlan(sim) sudeda juos į laiko juostą (darbo dienos). 3D rodiniai – etapo view3d. Animacijos kodas dar nerašytas.",
  "version": 1
 }
};
})();
