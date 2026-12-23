/* Sugeneruota iš data/rules/sequence/lt-eiliskumas.json, data/selections/lt-pasirinkimai.json, data/orders/lt-uzsakymai.json, data/orders/tco.json, data/orders/mokejimai.json (node tools/schedule-data.js) – rankomis neredaguoti. */
(function () {
  const N = (window.N = window.N || {});
  N.SEQUENCE_RULES = {
   "id": "lt-eiliskumas",
   "version": 1,
   "title": "Statybos darbų eiliškumo taisyklės (vieno buto namas)",
   "checkedAt": "2026-12-14",
   "notes": [
    "Taisyklė: visi „before“ etapai turi būti grafike anksčiau už visus „after“ etapus (pagal etapų ID iš data/schedule/lt-vienbutis.json).",
    "Kur šaltinio nėra – source = TODO-patikrinti (sąsajoje „prielaida – tikslinama“)."
   ],
   "rules": [
    {
     "id": "S01",
     "title": "Pamatai prieš sienas ir karkasą",
     "reason": "Sienos ir karkasas remiasi į pamatus; betonas turi pasiekti stiprį.",
     "before": {
      "frame": [
       "K02"
      ],
      "masonry": [
       "M02"
      ]
     },
     "after": {
      "frame": [
       "K03"
      ],
      "masonry": [
       "M03"
      ]
     },
     "source": "EN 13670 (betono kietėjimas iki apkrovos); finonamai.lt (etapai)"
    },
    {
     "id": "S02",
     "title": "Mūras ir žiedas prieš stogą",
     "reason": "Stogo konstrukcija remiasi į monolitinį žiedą ant mūro.",
     "before": {
      "masonry": [
       "M03",
       "M04"
      ]
     },
     "after": {
      "masonry": [
       "M05"
      ]
     },
     "source": "finonamai.lt (14–28 d. iki pilnos apkrovos)"
    },
    {
     "id": "S03",
     "title": "Stogas uždengtas prieš vidaus apdailą",
     "reason": "Lietus ir sniegas sugadintų apdailą, gipso kartoną ir grindis.",
     "before": {
      "frame": [
       "K03"
      ],
      "masonry": [
       "M05"
      ]
     },
     "after": {
      "frame": [
       "K10"
      ],
      "masonry": [
       "M11"
      ]
     },
     "source": "TODO-patikrinti"
    },
    {
     "id": "S04",
     "title": "Langai prieš vidaus tinką",
     "reason": "Tinkuojant angokraščiai užtaisomi prie sumontuotų langų; be langų patalpa neuždaryta ir nešildoma.",
     "before": {
      "masonry": [
       "M06"
      ]
     },
     "after": {
      "masonry": [
       "M08"
      ]
     },
     "source": "TODO-patikrinti"
    },
    {
     "id": "S05",
     "title": "Langai prieš šiltinimą ir garo izoliaciją",
     "reason": "Garo ir vėjo izoliacija sandarinama prie langų rėmų (sandarumas n50).",
     "before": {
      "frame": [
       "K04"
      ]
     },
     "after": {
      "frame": [
       "K05"
      ]
     },
     "source": "STR 2.01.02 (sandarumas A++); sandarinimo technologija – TODO-patikrinti"
    },
    {
     "id": "S06",
     "title": "Grindinis šildymas prieš išlyginamąjį sluoksnį",
     "reason": "Grindinio šildymo vamzdžiai užliejami išlyginamuoju sluoksniu.",
     "before": {
      "frame": [
       "K06"
      ],
      "masonry": [
       "M07"
      ]
     },
     "after": {
      "frame": [
       "K09"
      ],
      "masonry": [
       "M09"
      ]
     },
     "source": "TODO-patikrinti"
    },
    {
     "id": "S07",
     "title": "Elektros vagos ir vamzdynai prieš tinką ir glaistą",
     "reason": "Vagos frezuojamos ir užtaisomos prieš tinkavimą; vėliau tektų ardyti apdailą.",
     "before": {
      "frame": [
       "K06"
      ],
      "masonry": [
       "M07"
      ]
     },
     "after": {
      "frame": [
       "K10"
      ],
      "masonry": [
       "M08"
      ]
     },
     "source": "TODO-patikrinti"
    },
    {
     "id": "S08",
     "title": "Vidaus tinkas prieš išlyginamąjį sluoksnį",
     "reason": "Tinkuojant teršiamos grindys; drėgmė iš tinko pailgina lyginamojo sluoksnio džiūvimą.",
     "before": {
      "masonry": [
       "M08"
      ]
     },
     "after": {
      "masonry": [
       "M09"
      ]
     },
     "source": "TODO-patikrinti"
    },
    {
     "id": "S09",
     "title": "Išlyginamasis sluoksnis išdžiūvęs prieš grindų dangą",
     "reason": "Danga klojama, kai drėgmė ≤ 2,0 % CM (su grindiniu šildymu ≤ 1,8 % CM).",
     "before": {
      "frame": [
       "K09"
      ],
      "masonry": [
       "M09"
      ]
     },
     "after": {
      "frame": [
       "K10"
      ],
      "masonry": [
       "M11"
      ]
     },
     "source": "Quick-Step DUK; Weitzer pagal ÖNORM B5236"
    },
    {
     "id": "S10",
     "title": "Vidaus apdaila prieš galutinį sandarumo bandymą ir deklaraciją",
     "reason": "Galutinis n50 bandymas ir energinis sertifikatas daromi baigtam pastatui.",
     "before": {
      "frame": [
       "K10"
      ],
      "masonry": [
       "M11"
      ]
     },
     "after": {
      "frame": [
       "K12"
      ],
      "masonry": [
       "M13"
      ]
     },
     "source": "STR 2.01.02 (n50 bandymas baigtam pastatui); deklaracija – TODO-patikrinti"
    }
   ]
  };
  N.SELECTIONS_DATA = {
   "id": "lt-pasirinkimai",
   "version": 1,
   "title": "Kliento pasirinkimai: kategorijos, etapas ir tiekimo laikas",
   "checkedAt": "2026-12-14",
   "notes": [
    "„Pasirinkti iki“ = kategorijos etapo pradžia (statybų simuliacija) − tiekimo laikas (darbo dienos)."
   ],
   "categories": [
    {
     "id": "grindys",
     "name": "Grindų danga",
     "stages": {
      "frame": "K10",
      "masonry": "M11"
     },
     "leadWorkdays": 15,
     "source": "TODO-patikrinti"
    },
    {
     "id": "plyteles",
     "name": "Sienų plytelės",
     "stages": {
      "frame": "K10",
      "masonry": "M11"
     },
     "leadWorkdays": 15,
     "source": "TODO-patikrinti"
    },
    {
     "id": "santechnika",
     "name": "Santechnika",
     "stages": {
      "frame": "K10",
      "masonry": "M11"
     },
     "leadWorkdays": 10,
     "source": "TODO-patikrinti"
    },
    {
     "id": "langai",
     "name": "Langai",
     "stages": {
      "frame": "K04",
      "masonry": "M06"
     },
     "leadWorkdays": 40,
     "source": "tyrimas (data/schedule/lt-vienbutis.json, K04): langai užsakomi prieš 6–10 sav.; reikšmė – TODO-patikrinti"
    },
    {
     "id": "durys",
     "name": "Vidaus durys",
     "stages": {
      "frame": "K10",
      "masonry": "M11"
     },
     "leadWorkdays": 20,
     "source": "TODO-patikrinti"
    },
    {
     "id": "fasadas",
     "name": "Fasado apdaila",
     "stages": {
      "frame": "K08",
      "masonry": "M10"
     },
     "leadWorkdays": 15,
     "source": "TODO-patikrinti"
    }
   ],
   "sanitaryItems": [
    "toilet",
    "sink",
    "sink2",
    "shower",
    "bathtub",
    "bathtubOval",
    "bathCorner",
    "washer"
   ]
  };
  N.ORDERS_DATA = {
   "id": "lt-uzsakymai",
   "version": 1,
   "title": "Užsakymai tiekėjams: prekių grupės, pakuotės, pristatymas",
   "checkedAt": "2026-12-14",
   "deliveryBeforeWorkdays": {
    "value": 3,
    "source": "užduotis GRK-12 (keičiama reikšmė)"
   },
   "groups": [
    {
     "id": "betonas",
     "name": "Betonas, armatūra, žemės darbai",
     "prefixes": [
      "PAM",
      "PAR-04",
      "PAR-06"
     ]
    },
    {
     "id": "muras",
     "name": "Mūro ir sienų medžiagos",
     "prefixes": [
      "SIE",
      "PER"
     ]
    },
    {
     "id": "stogas",
     "name": "Stogo medžiagos",
     "prefixes": [
      "STK",
      "STD",
      "STO"
     ]
    },
    {
     "id": "siltinimas",
     "name": "Šiltinimas ir fasadas",
     "prefixes": [
      "SIL",
      "FAS"
     ]
    },
    {
     "id": "langai",
     "name": "Langai ir lauko durys",
     "prefixes": [
      "LAN",
      "GAR"
     ]
    },
    {
     "id": "durys",
     "name": "Vidaus durys",
     "prefixes": [
      "DUR"
     ],
     "stagePick": "last"
    },
    {
     "id": "grindys",
     "name": "Grindys ir plytelės",
     "prefixes": [
      "GRI",
      "PLY"
     ],
     "stagePick": "last"
    },
    {
     "id": "apdaila",
     "name": "Vidaus apdaila (tinkas, glaistas, dažai, lubos)",
     "prefixes": [
      "SAP",
      "LUB"
     ]
    },
    {
     "id": "santechnika",
     "name": "Santechnika ir hidroizoliacija",
     "prefixes": [
      "VON"
     ],
     "stagePick": "last"
    },
    {
     "id": "inzinerija",
     "name": "Šildymas, vėdinimas, vandentiekis",
     "prefixes": [
      "INZ"
     ]
    },
    {
     "id": "elektra",
     "name": "Elektra ir apšvietimas",
     "prefixes": [
      "ELE"
     ]
    },
    {
     "id": "baldai",
     "name": "Baldai ir įranga",
     "prefixes": [
      "BAL",
      "VIR",
      "LAI",
      "KAT"
     ],
     "stagePick": "last"
    },
    {
     "id": "aplinka",
     "name": "Aplinka ir tvora",
     "prefixes": [
      "APL",
      "TVO"
     ]
    },
    {
     "id": "kita",
     "name": "Kitos medžiagos",
     "prefixes": []
    }
   ],
   "packs": {
    "Laminatas": {
     "size": 2.2,
     "unit": "m²",
     "name": "pak.",
     "source": "TODO-patikrinti"
    },
    "Vinilinės grindys": {
     "size": 2,
     "unit": "m²",
     "name": "pak.",
     "source": "TODO-patikrinti (anksčiau quantities.js – 2,2 m²; paliktas užsakymų lentelės dydis)"
    },
    "Parketlentės": {
     "size": 1.9,
     "unit": "m²",
     "name": "pak.",
     "source": "TODO-patikrinti (anksčiau quantities.js – 2,1 m²; paliktas užsakymų lentelės dydis)"
    },
    "Ąžuolinis parketas": {
     "size": 1.5,
     "unit": "m²",
     "name": "pak.",
     "source": "TODO-patikrinti"
    },
    "Grindų plytelės": {
     "size": 1.44,
     "unit": "m²",
     "name": "dėž.",
     "source": "TODO-patikrinti"
    },
    "Grindjuostės": {
     "size": 2.4,
     "unit": "m",
     "name": "juosta",
     "source": "TODO-patikrinti"
    },
    "Fasadinis polistirenas EPS (grafitinis)": {
     "size": 0.15,
     "unit": "m³",
     "name": "pak.",
     "source": "TODO-patikrinti (pakuotė 3 m² × 5 cm)"
    },
    "Fasadinė akmens vata": {
     "size": 0.12,
     "unit": "m³",
     "name": "pak.",
     "source": "TODO-patikrinti (pakuotė 2,4 m² × 5 cm)"
    },
    "PIR plokštės": {
     "size": 0.144,
     "unit": "m³",
     "name": "pak.",
     "source": "TODO-patikrinti (pakuotė 2,88 m² × 5 cm)"
    },
    "Gipsinis tinkas": {
     "size": 30,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti (30 kg maišas; sąnaudos 13 kg/m² – quantities.js; anksčiau užsakymuose 3 m² maišui)"
    },
    "Difuzinė plėvelė": {
     "size": 75,
     "unit": "m²",
     "name": "rit.",
     "source": "TODO-patikrinti"
    },
    "Hidroizoliacinė mastika": {
     "size": 6,
     "unit": "kg",
     "name": "kib.",
     "source": "TODO-patikrinti (kibiras ~4 m² po 1,5 kg/m²)"
    },
    "Keraminiai blokeliai 25 cm": {
     "size": 60,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Mūro skiedinys": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Akytojo betono blokeliai 30×20×60": {
     "size": 40,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Plonasluoksniai klijai": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Silikatiniai blokeliai 17,5 cm": {
     "size": 64,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Glaistas siūlėms": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Silikatiniai blokeliai 11,5 cm": {
     "size": 96,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Betoninės čerpės": {
     "size": 240,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Keraminės čerpės": {
     "size": 240,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Prilydoma bituminė danga (2 sluoksniai)": {
     "size": 10,
     "unit": "m²",
     "name": "rit.",
     "source": "TODO-patikrinti"
    },
    "Bituminės čerpelės": {
     "size": 3,
     "unit": "m²",
     "name": "pak.",
     "source": "TODO-patikrinti"
    },
    "Klijai šiltinimui": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Armavimo mišinys": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Dekoratyvinis tinkas": {
     "size": 25,
     "unit": "kg",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Dekoratyvinis vidaus tinkas": {
     "size": 15,
     "unit": "kg",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Klinkerio plytos": {
     "size": 400,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Gruntas": {
     "size": 10,
     "unit": "l",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Fasado dažai": {
     "size": 10,
     "unit": "l",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Parketo klijai": {
     "size": 16,
     "unit": "kg",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Plytelių klijai": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Siūlių glaistas": {
     "size": 5,
     "unit": "kg",
     "name": "pak.",
     "source": "TODO-patikrinti"
    },
    "Glaistas": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Vidaus dažai (2 sl.)": {
     "size": 10,
     "unit": "l",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Tapetai": {
     "size": 5.3,
     "unit": "m²",
     "name": "rit.",
     "source": "TODO-patikrinti"
    },
    "Sienų plytelės": {
     "size": 1.44,
     "unit": "m²",
     "name": "dėž.",
     "source": "TODO-patikrinti"
    },
    "Lubų dažai": {
     "size": 10,
     "unit": "l",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Kabelis 3×1,5 (apšvietimas)": {
     "size": 100,
     "unit": "m",
     "name": "rit.",
     "source": "TODO-patikrinti"
    },
    "Kabelis 3×2,5 (rozetės)": {
     "size": 100,
     "unit": "m",
     "name": "rit.",
     "source": "TODO-patikrinti"
    }
   },
   "notes": [
    "Pristatymo etapas: sąmatos eilutės etapas → grafiko etapas, kuriame ta medžiaga naudojama (estLines atitikmuo, kitaip stagePick: first – pirmas, last – paskutinis to sąmatos etapo darbas, pvz. grindų danga – vidaus apdailoje, ne tinkavime).",
    "Pakuotės (S5): viena lentelė visai programai – raktas yra medžiagos pavadinimas iš medžiagų sąnaudų lentelės (app/js/quantities.js R), dydis – medžiagos vienetais. Medžiagų žiniaraštis (N.BOM, CSV) ir užsakymai tiekėjams (N.Orders) pakuotes skaičiuoja ta pačia funkcija N.Packs (sąmatos kiekis × sąnaudos 1 vienetui ÷ pakuotės dydis, suapvalinta į viršų)."
   ]
  };
  N.TCO_DATA = {
   "_apie": "Namo kaina per 30 metų (TCO): prielaidos ir eksploatacijos kainos – N.Tco(p, {metai: 30}) (app/js/core/price-summary.js), duomenys → N.TCO_DATA (node tools/schedule-data.js). Energijos kainos – data/informatoriai/eksploatacija.csv (ENA, VERT, euenergy.live; 'patikrinta: dalinai'); eilutės be šaltinio – 'patikrinta: ne' (prielaida, tikslinama). K, 2026-12-21.",
   "data": "2026-12-21",
   "note": "KAINOS BE INFLIACIJOS: visos sumos – 2026-12 kainomis (pastoviosios), nediskontuotos. Realūs energijos ir paslaugų kainų pokyčiai per 30 metų nežinomi (2025–2026 elektra +16 % per metus, dujos +5 %, šiluma +5 % – ENA), todėl jų neprognozuojame; palyginimui tarp variantų svarbus skirtumas, ne absoliuti suma. Parametras escalation {el, gas, pellet, ...} leidžia išbandyti realų metinį kainų augimą (numatytasis 0).",
   "energy": {
    "el": {
     "price": 0.284,
     "unit": "€/kWh",
     "note": "galutinė elektros kaina gyventojams 2026-01 (ENA); 2025 vid. 0,255; tiekėjų vid. 2026-05 0,285",
     "source": "https://www.ena.lt/uploads/elk-palyginimas/2026/Elektros-kainos-Europoje-2026-01.pdf",
     "verified": "dalinai"
    },
    "gas": {
     "price": 0.082,
     "unit": "€/kWh",
     "note": "gamtinių dujų vid. kaina 2026-01 0,0797, 2026-02 0,084 (ENA)",
     "source": "https://www.ena.lt/uploads/2026-EDAC/MEDzhvalga/2026-ii-energetikos-duomenu-apzvalga.pdf",
     "verified": "dalinai"
    },
    "pellet": {
     "price": 0.075,
     "unit": "€/kWh",
     "note": "medienos granulės 73,84 €/MWh (VERT 2026-01), Baltpool birža 100 €/MWh (2026-02)",
     "source": "https://www.vert.lt/siluma/SiteAssets/2026-03/Kuro%20kainos%202026%2002.pdf",
     "verified": "dalinai"
    },
    "district": {
     "price": 0.0779,
     "unit": "€/kWh",
     "note": "centralizuotos šilumos vid. kaina 2025–2026 sezone (ENA) – informacinė (namo sąmatoje nenaudojama)",
     "source": "https://www.ena.lt/uploads/shz-apzvalgos/2025-2026-shildos-sezonas-2026-04-16.pdf",
     "verified": "dalinai"
    },
    "pvExport": {
     "price": 0.09,
     "unit": "€/kWh",
     "note": "perteklinės saulės elektros pardavimas ≈ biržos kaina (LT paskutinių 30 d. ≈ 0,092 €/kWh, euenergy.live 2026-12-20) – gaminančio vartotojo atsiskaitymo tvarka nepatikrinta",
     "source": "https://euenergy.live/lt/irankiai/heat-pump?zone=LT",
     "verified": "ne"
    }
   },
   "household": {
    "kwh": 3500,
    "min": 1800,
    "max": 6000,
    "note": "buitinė elektra (prietaisai, apšvietimas, virtuvė), be šildymo ir karšto vandens: ENA tiekėjų palyginimas – 150 kWh/mėn. (1 800 kWh/m.) tipiniam būstui; finonamai.lt – privačiam namui 4 000–6 000, butui 2 500–3 500 kWh/m. (neoficialu); imta 3 500",
    "source": "https://finonamai.lt/informacija/kiek-suvartoja-elektros-vienas-butas/",
    "verified": "ne"
   },
   "pv": {
    "degradation": 0.005,
    "note": "modulių našumo kritimas 0,5 %/m. (tipinė gamintojų garantija; patikrinta: ne)",
    "verified": "ne"
   },
   "water": {
    "litresPerPersonDay": 100,
    "tariff": 2.9,
    "tariffLow": 2.04,
    "tariffHigh": 3.78,
    "unit": "€/m³ (vanduo + nuotekos)",
    "septic": 150,
    "note": "tarifas – vidurys tarp Kauno vandenų 2,04 (vanduo 0,90 + nuotekos 1,14) ir Širvintų vandenų 3,78 (1,59 + 2,19) €/m³ (VERT, 2026); Vilniaus tarifo viešai nerasta. 100 l/asm./d. ir 150 €/m. nuotekų įrenginio priežiūrai – prielaidos (patikrinta: ne). Savas šulinys – vanduo 0 €, el. siurblys įskaičiuotas į buitinę elektrą.",
    "source": "https://www.vert.lt/Docs/D%c4%96L%20U%c5%bdDAROSIOS%20AKCIN%c4%96S%20BENDROV%c4%96S%20%e2%80%9eKAUNO%20VANDENYS%e2%80%9c%20PERSKAI%c4%8cIUOT%c5%b2%20GERIAMOJO%20VANDENS%20TIEKIMO%20IR%20NUOTEK%c5%b2%20TVARKYMO%20BEI%20PAVIR%c5%a0INI%c5%b2%20NUOTEK%c5%b2%20TVARKYMO%20PASLAUG%c5%b2%20BAZINI%c5%b2%20KAIN%c5%b2%20NUSTATYMO.pdf",
    "verified": "dalinai"
   },
   "maintenance": [
    {
     "id": "hp-service",
     "name": "Šilumos siurblio metinė priežiūra",
     "heat": [
      "INZ-02",
      "INZ-31",
      "INZ-32"
     ],
     "every": 1,
     "cost": 250,
     "unit": "€/kompl.",
     "note": "oras–vanduo aptarnavimas nuo 250 €/m. (išorinio bloko valymas, slėgio, vožtuvų, jungčių patikra); diagnostika nuo 50–65 €/val.",
     "source": "https://paslaugos.lt/olgierd-zykowicz-os184",
     "verified": "dalinai"
    },
    {
     "id": "gas-service",
     "name": "Dujinio katilo metinė patikra",
     "heat": [
      "INZ-22"
     ],
     "every": 1,
     "cost": 120,
     "unit": "€/kompl.",
     "note": "viešų kainų nerasta – prielaida",
     "source": "",
     "verified": "ne"
    },
    {
     "id": "pellet-service",
     "name": "Granulių katilo priežiūra ir kaminas",
     "heat": [
      "INZ-33"
     ],
     "every": 1,
     "cost": 200,
     "unit": "€/kompl.",
     "note": "viešų kainų nerasta – prielaida",
     "source": "",
     "verified": "ne"
    },
    {
     "id": "recup-filters",
     "name": "Rekuperatoriaus filtrai ir patikra",
     "cond": "recup",
     "every": 1,
     "cost": 60,
     "unit": "€/kompl.",
     "note": "filtrų kainos nenurodytos (tik darbas nuo 30 €/val.) – prielaida",
     "source": "https://paslaugos.lt/olgierd-zykowicz-os184",
     "verified": "ne"
    },
    {
     "id": "facade-plaster",
     "name": "Tinkuoto fasado dažymas",
     "codes": [
      "FAS-01",
      "FAS-12",
      "FAS-10"
     ],
     "every": 12,
     "cost": 7,
     "unit": "€/m²",
     "note": "paslaugos.lt: fasado dažymas 5–10 €/m², vidutiniškai 7; dažymo periodas 12 m. – prielaida",
     "source": "https://paslaugos.lt/fasado-dazymas",
     "verified": "ne"
    },
    {
     "id": "facade-wood",
     "name": "Medinio fasado aliejavimas / dažymas",
     "codes": [
      "FAS-02",
      "FAS-08",
      "FAS-09"
     ],
     "every": 5,
     "cost": 10,
     "unit": "€/m²",
     "note": "fasado dažymas nuo 8 €/m² (paslaugos.lt, Kaunas; vienetas nenurodytas); periodas 5 m. – prielaida",
     "source": "https://paslaugos.lt/fasado-dazymas/kaune",
     "verified": "ne"
    },
    {
     "id": "terrace-oil",
     "name": "Medinės terasos aliejavimas",
     "codes": [
      "TER-01",
      "TER-02"
     ],
     "every": 2,
     "cost": 10,
     "unit": "€/m²",
     "note": "terasų dažymas / impregnavimas nuo 10 € (vienetas nenurodytas); periodas 2 m. – prielaida",
     "source": "https://paslaugos.lt/fasado-dazymas",
     "verified": "ne"
    },
    {
     "id": "roof-care",
     "name": "Stogo dangos valymas / dažymas",
     "codes": [
      "STD-01",
      "STD-02",
      "STD-03",
      "STD-04",
      "STD-05",
      "STD-06"
     ],
     "every": 15,
     "cost": 8,
     "unit": "€/m²",
     "note": "stogo dažymas nuo 8 € (paslaugos.lt, Kaunas; vienetas nenurodytas); periodas 15 m. – prielaida",
     "source": "https://paslaugos.lt/fasado-dazymas/kaune",
     "verified": "ne"
    },
    {
     "id": "windows",
     "name": "Langų reguliavimas ir sandarinimo tarpinių keitimas",
     "per": "window",
     "every": 8,
     "cost": 40,
     "unit": "€/langas",
     "note": "Kauno teikėjas: tarpinių keitimas ~40 € už langą su reguliavimu ir sutepimu; minimalus mokestis 30 €; periodas 8 m. – prielaida (neilgaamžės tarpinės 2–3 m.)",
     "source": "https://paslaugos.lt/langu-remontas/kaune",
     "verified": "ne"
    },
    {
     "id": "septic",
     "name": "Nuotekų įrenginio priežiūra",
     "cond": "septic",
     "every": 1,
     "cost": 150,
     "unit": "€/kompl.",
     "note": "prielaida",
     "source": "",
     "verified": "ne"
    }
   ],
   "replacement": [
    {
     "id": "heat-source",
     "name": "Šilumos šaltinio keitimas",
     "life": {
      "INZ-02": 18,
      "INZ-31": 25,
      "INZ-32": 15,
      "INZ-33": 18,
      "INZ-22": 18,
      "INZ-34": 20
     },
     "codes": [
      "INZ-02",
      "INZ-31",
      "INZ-32",
      "INZ-33",
      "INZ-22",
      "INZ-34"
     ],
     "note": "tarnavimo trukmė – tipinė gamintojų / patirties (patikrinta: ne); kaina – dabartinė sąmatos eilutė",
     "verified": "ne"
    },
    {
     "id": "recuperator",
     "name": "Rekuperatoriaus keitimas",
     "life": 20,
     "codes": [
      "INZ-70",
      "INZ-71"
     ],
     "note": "tarnavimo trukmė 20 m. – prielaida; kaina – sąmatos eilutė",
     "verified": "ne"
    },
    {
     "id": "pv-inverter",
     "name": "Saulės elektrinės inverterio keitimas",
     "life": 13,
     "share": 0.15,
     "note": "inverteris ≈ 15 % elektrinės kainos, tarnauja ~ 12–15 m. – prielaida",
     "verified": "ne"
    }
   ]
  };
  N.PAY_TERMS = {
   "_apie": "Tipinė mokėjimų praktika privataus namo statybos rangoje Lietuvoje – informacinė, NE teisinis patarimas. Procentai – pavyzdžiai iš viešų pasiūlymų ir pavyzdinių sutarčių; konkrečią tvarką nustato sutartis. K, 2026-12-21; naudoja N.Schedule.payments (app/js/schedule.js), Statybininko 10 ratas (→ STATYB).",
   "data": "2026-12-21",
   "disclaimer": "Tipinė praktika, ne teisinis patarimas. Prieš pasirašydami sutartį pasitarkite su teisininku; sutartyje aiškiai nurodykite etapus, patikros aktą, mokėjimo terminą ir avanso grąžinimo sąlygas.",
   "terms": {
    "advance": {
     "min": 0.1,
     "typical": 0.15,
     "max": 0.3,
     "warn": 0.3,
     "note": "Avansas pasirašant sutartį. Dažniausiai 10–20 %, pavyzdžiai iki 30 %; 50 % laikoma per dideliu (rizika – paslaugos.lt „Klausk profesionalų“).",
     "sources": [
      {
       "t": "UAB Plote (individualių namų statyba): „su 15 % avansu“",
       "url": "https://paslaugos.lt/uab-plote-us1302",
       "date": "2026-12-21"
      },
      {
       "t": "paslaugos.lt Klausk profesionalų: „Meistrai su sutarties pasirašymu prašo sumokėti avansą 50 %“ – patarimas dalinti avansą / mažinti iki ~20 %",
       "url": "https://paslaugos.lt/klausk-profesionalu/meistrai-su-sutarties-pasirasymu-praso-sumoketi-avansa-50-qid18171",
       "date": "2026-12-21"
      },
      {
       "t": "finonamai.lt: ką sutartyje reiškia „avansas“, „išankstinis mokėjimas“, „užstatas“ (teismas traktuoja kaip avansą; avansas nėra užtikrinimas)",
       "url": "https://finonamai.lt/informacija/patikeje-namo-statybos-mums/",
       "date": "2026-12-21"
      }
     ]
    },
    "stagePayment": {
     "afterWorkingDays": 5,
     "min": 3,
     "max": 10,
     "note": "Etapo mokėjimas – po etapo patikros ir darbų priėmimo–perdavimo akto; terminas sutartyje (prielaida 5 darbo dienos).",
     "sources": [
      {
       "t": "VPT statybos rangos sutarties bendrosios sąlygos (2021-12-15): atskiri skyriai – išankstinis mokėjimas (avansas), tarpiniai mokėjimai, galutinis atsiskaitymas (procentai ir terminai – sutarties specialiosiose sąlygose)",
       "url": "https://vpt.lrv.lt/uploads/vpt/documents/files/1_Statybos_rangos_sut_Bendrosios_salygos_20211215.docx",
       "date": "2026-12-21"
      }
     ]
    },
    "retention": {
     "typical": 0.05,
     "releaseAfterWorkingDays": 22,
     "note": "Sulaikoma dalis (garantinis įsipareigojimų užtikrinimas) – 5 % sutarties kainos; mokama po galutinio akto ir defektų pašalinimo (prielaida 30 d.). Pavyzdinėse viešojo sektoriaus sutartyse garantinio laikotarpio užtikrinimas ≥ 5 % ir ≥ 3 m.; privačioje praktikoje – 0–5 %, derama.",
     "sources": [
      {
       "t": "Pavyzdinė sutarties sąlyga: garantinio laikotarpio prievolių įvykdymo užtikrinimas ≥ 5 % sutarties kainos, galioja ≥ 3 m. nuo galutinio priėmimo–perdavimo akto (lawinsider.com, pavyzdys, ne įstatymas)",
       "url": "https://lawinsider.com/lt/clause/garantijos",
       "date": "2026-12-21"
      }
     ]
    },
    "loan": {
     "note": "Statybos paskola bankuose išmokama dalimis pagal statybos eigą (sklypas, pamatai, sienos / stogas ir t. t.); procentai – kiekvieno banko sąlygose. Pinigų srautas – pagal etapų mokėjimus.",
     "sources": [
      {
       "t": "finonamai.lt: paskola namo statybai išmokama etapais pagal statybos eigą; trys variantai (etapais / vienkartinė / kombinuota)",
       "url": "https://finonamai.lt/informacija/skoliname-pinigus-namo-statybai/",
       "date": "2026-12-21"
      }
     ]
    },
    "materials": {
     "prepay": {
      "openings": 0.3,
      "roof": 0.3,
      "furniture": 0.3,
      "facade": 0.2,
      "default": 0
     },
     "note": "Užsakomų gaminių (langai, durys, stogo danga, baldai) gamintojai paprastai prašo išankstinio mokėjimo ≈ 30–50 % užsakant, likusią dalį – prieš pristatymą; standartinės medžiagos – mokama pristatymo dieną. Procentai – PRIELAIDA, tikslinama pagal tiekėją.",
     "sources": []
    }
   },
   "presets": {
    "saugus": {
     "name": "Saugus užsakovui (mažesnis avansas)",
     "advance": 0.1,
     "retention": 0.05,
     "payDelay": 5
    },
    "tipinis": {
     "name": "Tipinis",
     "advance": 0.15,
     "retention": 0.05,
     "payDelay": 5
    },
    "rangovui": {
     "name": "Palankus rangovui (didesnis avansas)",
     "advance": 0.3,
     "retention": 0,
     "payDelay": 3
    }
   }
  };
})();
